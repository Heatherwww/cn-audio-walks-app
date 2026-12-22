import argparse, json, os, pathlib, re, subprocess, sys, time, msvcrt
from model_policy import FLASH, PRO, RESERVE, EFFORT, ROUTING, migrate_session, sampled, select
p=argparse.ArgumentParser(); p.add_argument('phase'); p.add_argument('--session')
p.add_argument('--model', choices=[FLASH,PRO,RESERVE])
p.add_argument('--task', choices=sorted(ROUTING))
p.add_argument('--plan', action='store_true', help='Show routing without starting Kimi')
p.add_argument('--blind-ready', action='store_true', help='Allow sampling a self-contained, read-only collab task')
p.add_argument('--trial-dir', type=pathlib.Path)
args=p.parse_args()
root=pathlib.Path(__file__).resolve().parent

# API key pool with automatic failover. api-keys.json holds named profiles;
# api-keys-state.json records per-key blocked-until timestamps (429/quota/auth
# failures) so the next launch switches to a different key without human help.
def load_key_pool():
    pool_path=root/'api-keys.json'
    if pool_path.exists():
        try: return json.loads(pool_path.read_text(encoding='utf-8-sig')).get('keys',[])
        except (OSError,ValueError): return []
    return []

def key_blocked_until(name):
    sp=root/'api-keys-state.json'
    if not sp.exists(): return 0
    try: return float(json.loads(sp.read_text(encoding='utf-8')).get(name,{}).get('blocked_until',0))
    except (OSError,ValueError): return 0

def mark_key_blocked(name, seconds, reason):
    sp=root/'api-keys-state.json'
    state={}
    if sp.exists():
        try: state=json.loads(sp.read_text(encoding='utf-8'))
        except (OSError,ValueError): state={}
    state[name]={'blocked_until':time.time()+seconds,'reason':reason,'marked_at':time.time()}
    tmp=sp.with_suffix('.tmp'); tmp.write_text(json.dumps(state,indent=2),encoding='utf-8'); os.replace(tmp,sp)

def resolve_key():
    env_key=os.environ.get('KIMI_MODEL_API_KEY')
    if env_key:
        return {'name':'env','key':env_key,'base_url':'https://api.kimi.com/coding/v1'}
    pool=load_key_pool()
    if not pool: pool=[{'name':'kimi-backup','base_url':'https://api.kimi.com/coding/v1'}]
    cfg_key=None
    cfg=pathlib.Path.home()/'.kimi-code'/'config.toml'
    m=re.search(r'(?ms)^\[providers\.kimi-backup\].*?^api_key = "([^"]+)"',cfg.read_text(encoding='utf-8')) if cfg.exists() else None
    if m: cfg_key=m.group(1)
    def key_for(entry):
        if entry.get('oauth_file'):
            try: return json.loads(pathlib.Path(entry['oauth_file']).read_text(encoding='utf-8')).get('access_token')
            except (OSError,ValueError): return None
        return entry.get('key') or (cfg_key if entry.get('name')=='kimi-backup' else None)
    for entry in pool:
        if entry.get('enabled') is False: continue
        name=entry.get('name','unnamed')
        if key_blocked_until(name)>time.time(): continue
        key=key_for(entry)
        if key: return {'name':name,'key':key,'base_url':entry.get('base_url') or 'https://api.kimi.com/coding/v1'}
    # Do not make a model request with a profile already known to be exhausted.
    blocked=[key_blocked_until(e.get('name','unnamed')) for e in pool
             if e.get('enabled') is not False and key_for(e)]
    if blocked and min(blocked)>time.time():
        state.update(status='cooldown',next_attempt_at=min(blocked))
        save_state()
        raise SystemExit('All configured profiles cooling down; waiting for reset.')
    raise SystemExit('No kimi api_key: set KIMI_MODEL_API_KEY, configure [providers.kimi-backup] in ~/.kimi-code/config.toml, or fill codex-k3-runner/api-keys.json.')

shared=args.phase.startswith('collab-')
parallel=args.phase.startswith('parallel-')
if not re.fullmatch(r'[\w-]+',args.phase): p.error('Invalid phase name')
if args.blind_ready and (not shared or args.model or args.session or args.trial_dir):
    p.error('Sampling requires a fresh collab- phase without a forced model')
if parallel:
    lane=args.phase.removeprefix('parallel-')
    checkpoint=root.parent/'data-expansion'/'parallel-20260917'/lane/'checkpoint.json'
    if not args.task and checkpoint.is_file():
        hint=json.loads(checkpoint.read_text(encoding='utf-8-sig')).get('next_task_type')
        if hint in ROUTING and lane not in ('text-eval','visual-eval'): args.task=hint
model=select(args.phase,args.task,args.model)
if args.plan:
    print(json.dumps(dict(model=model,effort=EFFORT,blind=bool(args.blind_ready and sampled(args.phase)))))
    sys.exit(0)
if args.blind_ready and sampled(args.phase):
    from blind_review import compare
    sys.exit(compare(root,args.phase))
if args.trial_dir and (not shared or not args.model or args.session): p.error('Use a fresh collab- phase with --model')
workspace=args.trial_dir.resolve() if args.trial_dir else root.parent
if args.trial_dir and not workspace.is_relative_to((root.parent/'temp'/'qa').resolve()):
    p.error('Trial directory must be under temp/qa')
prompt_path=root/(args.phase+'-prompt.txt')
if args.trial_dir:
    prompt_path=root/(args.phase.rsplit('-',1)[0]+'-prompt.txt')
env=os.environ.copy()
if shared:
    key_name='local-cli'
    env['PYTHONUTF8']='1'
    sys.stdout.reconfigure(encoding='utf-8')
    import tomllib
    cfg=tomllib.loads((pathlib.Path.home()/'.kimi-code/config.toml').read_text(encoding='utf-8-sig'))
    alias='kimi-code/'+model
    profile=cfg.get('models',{}).get(alias,{})
    thinking=cfg.get('thinking',{})
    if (profile.get('model') != model or EFFORT not in profile.get('support_efforts',[])
            or thinking.get('effort') != EFFORT or not thinking.get('enabled')):
        raise SystemExit('Model or high effort unavailable')
    env['KIMI_MODEL_THINKING_EFFORT']=EFFORT
    handoff=workspace/'codex-k3-runner'/'collaboration'
    for name in ('PROJECT-CONTEXT','CURRENT-STATUS','DECISIONS','TASKS','KIMI-FEEDBACK','REVIEW-LOG'):
        (handoff/(name+'.md')).stat()
    feedback=handoff/'KIMI-FEEDBACK.md'
    prompt_path.stat()
state_path=root/(args.phase+'-retry-state.json')
def save_json(path, value):
    tmp=path.with_suffix('.json.tmp')
    tmp.write_text(json.dumps(value),encoding='utf-8')
    # The workbench may briefly hold an open handle during a Windows rename.
    for attempt in range(6):
        try:
            os.replace(tmp,path)
            return
        except PermissionError:
            if attempt==5: raise
            time.sleep(0.05*(attempt+1))

def save_state():
    save_json(state_path,state)
lock=(root/('collab-feedback.lock' if shared and not args.trial_dir else args.phase+'.lock')).open('a+b'); lock.seek(0); lock.write(b'0'); lock.flush(); lock.seek(0)
try: msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
except OSError: raise SystemExit('This phase is already running; no duplicate started.')
from lane_inputs import (load_state, input_snapshot, snapshot_hash, changed_inputs,
                         output_hashes, record_progress, compact_prompt)
state=load_state(state_path)
migrate_session(state,model,args.session)
if state.get('status')=='cooldown' and time.time()<state.get('next_attempt_at',0):
    raise SystemExit('Cooldown still active; retry when due.')
if parallel:
    snapshot=input_snapshot(root,lane)
    baseline=snapshot_hash(snapshot)
    # Store paths separately: the workbench polls the small retry file every 3 s.
    snapshot_file=root/('runtime-'+args.phase)/'dispatch-inputs.json'
    previous_inputs=load_state(snapshot_file)
    changes=changed_inputs(previous_inputs,snapshot) if previous_inputs else []
    if state.get('status')=='waiting_inputs' and not state.get('pending_inputs') and (
            state.get('input_hash')==baseline or
            (previous_inputs and not changes) or
            (not previous_inputs and 'input_hash' not in state)):
        if state.get('input_hash')!=baseline:
            state.update(input_hash=baseline)
            save_state()
        print('Waiting for changed inputs:',lane)
        sys.exit(0)
    if changes:
        state.pop('idle_reason',None)
        state['idle_rounds']=0
        state['failures']=0
    changes=sorted(set(changes).union(state.get('pending_inputs',[])))
    state['pending_inputs']=changes
    # Persist pending work before updating the snapshot, even if credentials are unavailable.
    save_state()
    snapshot_file.parent.mkdir(exist_ok=True)
    save_json(snapshot_file,snapshot)
    checkpoint_before=checkpoint.read_bytes() if checkpoint.exists() else None
    before_outputs=output_hashes(checkpoint.parent.parent,lane)
if shared: previous=feedback.read_text(encoding='utf-8-sig')
else:
    chosen=resolve_key()
    key=chosen['key']
    key_name=chosen['name']
    env.update({'KIMI_CODE_HOME':str(root/('runtime-'+args.phase) if args.phase.startswith('parallel-') else root/'runtime'), 'KIMI_MODEL_NAME':model, 'KIMI_MODEL_API_KEY':key, 'KIMI_MODEL_BASE_URL':chosen.get('base_url') or 'https://api.kimi.com/coding/v1', 'KIMI_MODEL_PROVIDER_TYPE':'kimi', 'KIMI_MODEL_MAX_CONTEXT_SIZE':'262144', 'KIMI_MODEL_THINKING_EFFORT':EFFORT, 'KIMI_DISABLE_TELEMETRY':'1', 'KIMI_CODE_BACKGROUND_MAX_RUNNING_TASKS':'1'})

state.update(status='running',runner_pid=os.getpid(),model=model,thinking_effort=EFFORT,started_at=time.time())
state.pop('child_pid',None)
save_state()
if not args.session and not args.trial_dir and state.get('session_id'): args.session=state['session_id']
prompt=prompt_path.read_text(encoding='utf-8-sig')
if parallel:
    prompt=compact_prompt(prompt,changes)
guidance=root/'k3-execution-guidance-20260914.txt'
if guidance.exists() and not shared and not args.phase.startswith('parallel-'): prompt=guidance.read_text(encoding='utf-8')+'\n\n'+prompt
live_guidance=root/(args.phase+'-live-guidance.txt')
if live_guidance.exists(): prompt+='\n\n'+live_guidance.read_text(encoding='utf-8-sig')
saw_429=False
saw_session_lost=False
saw_quota=False
saw_auth_invalid=False
retry_after=0
cmd=[r'C:\Users\heather.wang\.kimi-code\bin\kimi.exe','--output-format','text']
# Prompt mode manages its own noninteractive permission mode.
if shared: cmd+=['--model',alias]
if args.session: cmd+=['--session',args.session]
# Windows CreateProcess argv limit is 32767 chars; big phase prompts must be
# read from their files inside the session instead of passed on the command
# line (WinError 206 otherwise).
if len(prompt) > 20000:
    if parallel:
        prompt_path=snapshot_file.with_name('current-task.txt')
        prompt_path.write_text(prompt,encoding='utf-8')
    live_path=root/(args.phase+'-live-guidance.txt')
    prompt=(
        f'你的完整任务说明写在文件里。第一步：用 Read 工具读完 {prompt_path} 的全部内容（很长，分多次读完），把它当作你的任务逐条执行。'
        + (f'第二步：再读 {live_path} 并同样遵循。' if live_path.exists() and not parallel else '')
        + '读完任务说明后再开始干活，不要凭记忆猜任务内容。'
    )
if shared:
    prompt=('先阅读 codex-k3-runner/collaboration/ 下六份 Markdown 交接文件。只执行本轮任务，遵守写入边界，'
            '将结论按任务编号追加到 KIMI-FEEDBACK.md，禁止发布、提交、修改凭据或启动其他任务。\n'
            +args.phase+'\n'+prompt)
if args.trial_dir:
    prompt+='\n仅使用当前目录的交接副本和题面，只追加当前副本的反馈。禁止访问上级目录、联网、改业务文件或透露模型。'
if parallel:
    prompt+='\n执行最新派工规则。跳过所有回执、读收对账、状态复验及其评估，即使旧 checkpoint 将其列为下一单元。'
    prompt+=' 有正式稿、资料包、地图或独立待评队列才继续。无可执行任务只写 status=waiting_inputs 并退出。'
    prompt+=' 有实质改动要求时，评估在首行写 ACTION_REQUIRED: 问题编号与具体修改；否则首行写 NO_ACTION。不可为确认收件而生成新文件。'
    prompt+=f'\n实际模型由派工器指定为 {model}/{EFFORT}，忽略旧任务书中的模型名称。'
    prompt+=' 如需转交下一单元，在 checkpoint 顶层写 next_task_type（research、draft、cleanup、dedup、fact-check、source-review、map、route、safety、editorial）。完成后清除。'
    if model==FLASH:
        prompt+=' 遇到史实争议、可信度裁定、地图坐标、动线、安全或精品精修，先整理证据，写明下一单元类型并交给 Pro，勿自行定稿。'
cmd+=['--prompt',prompt]
with (root/(args.phase+'-output.txt')).open('a',encoding='utf-8') as log:
    proc=subprocess.Popen(cmd,cwd=workspace,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8',errors='replace',creationflags=subprocess.CREATE_NO_WINDOW)
    state['child_pid']=proc.pid
    save_state()
    print('Kimi phase started:',state['model'],args.phase,'pid:',proc.pid,'key:',key_name,flush=True)
    for line in proc.stdout:
        safe=re.sub(r'sk-[A-Za-z0-9-]{10,}','[REDACTED]',line)
        if re.search(r'Session\s+"session_[0-9a-f-]+"\s+not found',safe,re.I): saw_session_lost=True
        if (re.search(r'usage limit|quota|额度',safe,re.I) and re.search(r'403|auth_error|APIProviderQuotaExhaustedError',safe,re.I)):
            saw_quota=True
        if re.search(r'401|invalid|expired',safe,re.I) and re.search(r'auth_error|API Key',safe,re.I): saw_auth_invalid=True
        if re.search(r'(?:HTTP(?:Error)?[^\n]{0,40}|status(?:_code| code)?[^\n]{0,15}|APIError[^\n]{0,40})\b429\b|429 (?:Too Many Requests|rate|too many)',safe,re.I): saw_429=True
        wait=re.search(r'Retry-After[\s:=]+(\d+)',safe,re.I)
        if wait: retry_after=max(retry_after,int(wait.group(1)))
        sid=re.search(r'To resume this session:.*?(session_[0-9a-f-]+)',safe)
        if sid:
            state['session_id']=sid.group(1)
            save_state()
        log.write(safe); log.flush(); print(safe,end='',flush=True)
    code=proc.wait()
    if shared and not code:
        current=feedback.read_text(encoding='utf-8-sig') if feedback.is_file() else ''
        if not current.startswith(previous.rstrip()) or not current[len(previous.rstrip()):].strip():
            print('Missing append-only Kimi feedback; review required.')
            code=2
    print('Kimi phase exit:',code,'(key profile:',key_name+')',flush=True)
    # A lost session (e.g. after a kimi CLI upgrade wiped old sessions) must not
    # be retried forever: drop it so the next launch starts fresh and rereads
    # the prompt file + checkpoints instead of resuming a nonexistent session.
    if saw_session_lost:
        state.pop('session_id',None)
    # A 403 quota error on a RESUMED session usually means the session still
    # carries the previous (exhausted) key's account binding — drop the session
    # and retry fresh instead of blocking the healthy key.
    if saw_quota and args.session:
        state.pop('session_id',None)
        saw_quota=False
    # Key-level failures block this key profile so the next launch fails over
    # to the next entry in api-keys.json instead of hammering the same key.
    if shared:
        pass  # CLI credentials and quotas are independent of the runner pool.
    elif saw_auth_invalid and code != 0:
        mark_key_blocked(key_name, 24*3600, 'auth invalid/expired (401)')
    elif saw_quota and code != 0:
        mark_key_blocked(key_name, max(retry_after, 5.5*3600), 'quota/usage limit')
    elif saw_429 and code != 0:
        mark_key_blocked(key_name, max(retry_after, 1800), '429 rate limit')
    if saw_429 and code != 0:
        count=state.get('retry_count',0)+1
        delay=max(retry_after,min(1800,300*(2**min(count-1,3))))
        state.update(status='cooldown',retry_count=count,next_attempt_at=time.time()+delay,last_exit=code)
    else:
        state.update(status='needs_review' if code else 'completed',last_exit=code)
    if parallel:
        state['input_hash']=baseline
        if code:
            state['failures']=state.get('failures',0)+1
            if state['failures']>=2 and not saw_429:
                state.update(status='cooldown',next_attempt_at=time.time()+max(retry_after,1800))
        else:
            state['failures']=0
            state.pop('pending_inputs',None)
            state.pop('idle_reason',None)
            after=checkpoint.read_bytes() if checkpoint.exists() else None
            progress=json.loads(after.decode('utf-8-sig')) if after else {}
            next_task=progress.get('next_task_type')
            handover=next_task in ROUTING and next_task!=args.task and lane not in ('text-eval','visual-eval')
            produced=bool(output_hashes(checkpoint.parent.parent,lane)-before_outputs)
            record_progress(state,progress,changed=after!=checkpoint_before,produced=produced,handover=handover)
    state.pop('child_pid',None)
    save_state()
    sys.exit(code)




