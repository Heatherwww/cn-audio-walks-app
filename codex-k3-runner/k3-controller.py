"""Local durable K3 dispatcher. Standard library only; no Codex API required."""
import ctypes
import hashlib
import json
import msvcrt
import os
import secrets
import subprocess
import sys
import threading
import time
import webbrowser
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import importlib.util
_parallel_spec = importlib.util.spec_from_file_location("parallel_k3", Path(__file__).with_name("parallel-k3.py"))
parallel_k3 = importlib.util.module_from_spec(_parallel_spec)
_parallel_spec.loader.exec_module(parallel_k3)

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
PHASE = 'all-sites-longrun-20260915'
PORT = 8780
STATE = ROOT / (PHASE + '-retry-state.json')
CONTROL = ROOT / 'controller-control.json'
RUNTIME = ROOT / 'controller-runtime.json'
SHOPEE = Path.home() / '.kimi-code' / 'skills' / 'shopee-data'
GDRIVE_LAST = SHOPEE / '.secrets' / 'gdrive-last-round.json'
GDRIVE_INBOX = SHOPEE / '.secrets' / 'gdrive-inbox.json'
GDRIVE_LOCK = SHOPEE / '.secrets' / 'gdrive-sync.lock'
GDRIVE_TRIGGER = SHOPEE / '.secrets' / 'gdrive-sync-now'
GDRIVE_PY = SHOPEE / '.venv' / 'Scripts' / 'pythonw.exe'
PUBLISH_STATE = ROOT / 'publish-state.json'
PUBLISH_LOG = ROOT / 'publish-output.log'
TOKEN = secrets.token_urlsafe(32)
MUTEX = threading.RLock()

def read(path):
    try:
        return json.loads(path.read_text(encoding='utf-8-sig'))
    except (OSError, ValueError):
        return {}

def write(path, value):
    tmp = path.with_name(path.name + '.' + str(os.getpid()) + '.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')
    os.replace(tmp, path)

def alive(pid):
    if not pid:
        return False
    k = ctypes.windll.kernel32
    k.OpenProcess.restype = ctypes.c_void_p
    h = k.OpenProcess(0x1000, False, int(pid))
    if not h:
        return False
    code = ctypes.c_ulong()
    try:
        return bool(k.GetExitCodeProcess(ctypes.c_void_p(h), ctypes.byref(code))) and code.value == 259
    finally:
        k.CloseHandle(ctypes.c_void_p(h))

def acquire(path):
    f = path.open('a+b')
    if path.stat().st_size == 0:
        f.write(b'0'); f.flush()
    f.seek(0)
    try:
        msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        return f
    except OSError:
        f.close()
        return None

def held(path):
    f = acquire(path)
    if f is None:
        return True
    f.close()
    return False

def active():
    s = read(STATE)
    return held(ROOT / (PHASE + '.lock')) or alive(s.get('child_pid'))

def decide(control, state, busy, old_supervisor, result, now):
    if busy:
        return 'running'
    if old_supervisor:
        return 'legacy_supervisor'
    if control.get('mode') != 'run':
        return 'paused'
    if result.get('status') in ('completed', 'all_work_exhausted') or (result.get('status') == 'blocked' and result.get('global_blocker') is True):
        return 'review_required'
    if state.get('status') == 'cooldown' and now < state.get('next_attempt_at', 0):
        return 'cooldown'
    if state.get('status') == 'needs_review' and not control.get('ack_error'):
        return 'needs_review'
    return 'launch'

def make_packet():
    editorial = PROJECT / 'data-expansion/editorial'
    files = []
    for kind in ('guidance', 'evaluator'):
        candidates = sorted(editorial.glob('narration-' + kind + '-*.md'))
        if not candidates:
            raise RuntimeError('Missing ' + kind)
        files.append(candidates[-1])
    reviews = sorted((PROJECT / 'data-expansion/longrun-20260915').glob('*/parent-review-*.md'))
    content = [
        'CONTROLLER CHECKPOINT CONTRACT (latest instruction): Read this packet before working.',
        'Read current on-disk progress/result; never redo completed research or unchanged audio.',
        'CONTINUOUS QUEUE: awaiting_parent_review and a blocked single site NEVER stop the global queue. Continue other safe research/drafts/map validation under latest rules. Only all_work_exhausted with per-route reasons, completed, or a genuine global_blocker may stop. Never repeatedly polish unchanged pending work to fill time.',
        'PRIORITY: before every new tool/work unit, check current on-disk narration-guidance/evaluator filenames and parent-review mtimes. New parent feedback takes priority at the next safe checkpoint: read it, record acknowledgement, address actionable findings before normal queue work. Do not interrupt a file write or overwrite concurrent work.',
        'LIVE STATUS REQUIRED: before each work unit run python codex-k3-runner/report-k3-activity.py --route ROUTE_ID --action "short Chinese description of actual next action" --stage working . At unit completion use --stage checkpoint. Refresh at each tool boundary; do not emit fictitious heartbeats while idle. Read controller-live-policy.txt first if present.',
        'At every stage start and finish, update all-sites-progress-20260915.json for the actual route with current status, updatedAt and nextAction. Never leave awaiting_parent_review while actively revising; use drafting/map/audio as appropriate. Preserve accepted_frozen routes.',
        'Do one bounded stage per invocation: one station draft/revision, map validation, or audio sample. Then save checkpoint and exit normally so the controller can reload new feedback.',
        'Before expensive audio generation, reopen the latest parent-review files and guidance/evaluator. Open parent findings block production audio/integration; continue safe independent work.',
        'Write codex-k3-runner/controller-guidance-ack.json with packet_sha256, files actually read, findings addressed and checkpoint. Do not claim to have read files not read.',
        'Self evaluation is not parent approval. Never close parent findings yourself, publish, commit, or merge. No subagents. All desktop audio muted.',
        'If parent review is pending, continue another independent chapter/site without releasing unresolved material. Do not mark the entire project complete after one site.',
    ]
    manifest = []
    for path in files:
        raw = path.read_text(encoding='utf-8-sig')
        content += ['\nFILE: ' + str(path), raw]
        manifest.append({'file': str(path), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()})
    content.append('\nPARENT REVIEW FILES (read applicable files, oldest to newest; unresolved findings remain open):')
    for path in reviews:
        content.append(str(path))
        manifest.append({'file': str(path), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()})
    # Include the latest parent notes directly, not only a filename that can be overlooked.
    for path in reviews[-6:]:
        content += ['\nREVIEW: ' + str(path), path.read_text(encoding='utf-8-sig')]
    text = '\n'.join(content)
    digest = hashlib.sha256(text.encode()).hexdigest()
    packet = ROOT / (PHASE + '-live-guidance.txt')
    packet.write_text('packet_sha256: ' + digest + '\n' + text, encoding='utf-8')
    write(ROOT / 'controller-guidance-packet.json', {'sha256': digest, 'generated_at': time.time(), 'files': manifest})

def site_activity(site, busy, now):
    folder = PROJECT / 'data-expansion/longrun-20260915' / site.get('routeId', '')
    candidates = []
    if folder.is_dir():
        candidates = [p for p in folder.rglob('*') if p.is_file() and not p.name.startswith(('parent-review', 'review-ack'))]
    latest = max(candidates, key=lambda p: p.stat().st_mtime, default=None)
    if latest is None:
        return {'label': '尚无交付记录', 'age': None, 'file': ''}
    age = max(0, int(now - latest.stat().st_mtime))
    name = latest.name
    stage = '更新资料'
    if 'full-guide' in name: stage = '修改文稿'
    elif 'map-source' in latest.parts: stage = '制作地图'
    elif 'audio' in latest.parts: stage = '制作音频'
    elif 'evaluat' in name: stage = '自查文稿'
    elif 'research' in name or 'sources' in name: stage = '查阅资料'
    return {'label': ('近期文件更新：' if busy and age < 600 else '上次文件更新：') + stage,
            'age': age, 'file': name}

def live_activity(busy, state):
    a = read(ROOT / 'current-activity.json')
    age = max(0, int(time.time() - a.get('updated_at', 0)))
    current_round = a.get('updated_at', 0) >= state.get('started_at', 0)
    fresh = bool(busy and current_round and age < 300 and a.get('stage') == 'working')
    return {'confirmed': fresh, 'route': a.get('route', ''), 'action': a.get('action', ''),
            'age': age if a else None, 'started_at': a.get('started_at'),
            'label': 'K3 报告正在执行' if fresh else '当前动作待确认（报告缺失、过期或已结束）'}

def drive_snapshot():
    try:
        inbox = json.loads(GDRIVE_INBOX.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        inbox = []
    tail = ''
    try:
        tail = '\n'.join(PUBLISH_LOG.read_text(encoding='utf-8', errors='replace').splitlines()[-15:])
    except OSError:
        pass
    return {'daemon': held(GDRIVE_LOCK), 'last': read(GDRIVE_LAST), 'inbox_count': len(inbox),
            'inbox': inbox[-50:], 'publish': read(PUBLISH_STATE), 'publish_tail': tail}

def watch_publish(child):
    code = child.wait()
    pub = read(PUBLISH_STATE)
    pub.update(status='done' if code == 0 else 'failed', exit=code, ended_at=time.time())
    write(PUBLISH_STATE, pub)

def launch_publish(args):
    pub = read(PUBLISH_STATE)
    if pub.get('status') == 'running' and alive(pub.get('pid')):
        return '已有发布任务在运行'
    import shutil
    node = shutil.which('node') or 'node'
    out = PUBLISH_LOG.open('a', encoding='utf-8')
    out.write('\n===== %s: publish %s =====\n' % (time.strftime('%Y-%m-%d %H:%M:%S'), ' '.join(args) or '(checks only)'))
    out.flush()
    child = subprocess.Popen([node, str(PROJECT / 'scripts' / 'publish-app.mjs')] + args, cwd=str(PROJECT),
                             stdout=out, stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW)
    write(PUBLISH_STATE, {'pid': child.pid, 'started_at': time.time(), 'args': args, 'status': 'running'})
    threading.Thread(target=watch_publish, args=(child,), daemon=True).start()
    return None

def drive_action(payload):
    action = payload.get('action')
    if action == 'sync_now':
        if held(GDRIVE_LOCK):
            GDRIVE_TRIGGER.parent.mkdir(parents=True, exist_ok=True)
            GDRIVE_TRIGGER.write_text('now', encoding='utf-8')
            return None  # daemon picks it up within 5s
        out = (SHOPEE / 'logs' / 'gdrive-sync.log').open('a', encoding='utf-8')
        subprocess.Popen([str(GDRIVE_PY), 'bin/sync-gdrive.py'], cwd=str(SHOPEE),
                         stdout=out, stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW)
        return None
    if action == 'mark_reviewed':
        try:
            GDRIVE_INBOX.unlink()
        except OSError:
            pass
        return None
    if action in ('publish_check', 'publish_mirror', 'publish_upload'):
        args = []
        if action != 'publish_check':
            args.append('--mirror')
        if action == 'publish_upload':
            import re
            version = str(payload.get('version', ''))
            note = str(payload.get('note', 'content update'))[:120]
            if not re.fullmatch(r'\d+\.\d+\.\d+', version):
                return '版本号格式应为 x.y.z'
            args += ['--upload', version, '--note', note]
        return launch_publish(args)
    return '未知动作'

def collaboration_status():
    states = sorted(ROOT.glob('collab-*-retry-state.json'), key=lambda p: p.stat().st_mtime, reverse=True)
    items = []
    for path in states[:3]:
        phase = path.name.removesuffix('-retry-state.json')
        state = read(path)
        output = ROOT / (phase + '-output.txt')
        status = state.get('status', 'unknown')
        if status == 'running' and not (alive(state.get('runner_pid')) and alive(state.get('child_pid') or state.get('runner_pid'))):
            status = 'interrupted'
        items.append({'phase': phase, 'status': status,
                      'age': int(max(0, time.time() - output.stat().st_mtime)) if output.exists() else None})
    return items

def snapshot():
    s = read(STATE)
    runtime = read(RUNTIME)
    c = read(CONTROL)
    p = ROOT / (PHASE + '-output.txt')
    age = max(0, time.time() - p.stat().st_mtime) if p.exists() else None
    progress = read(ROOT / 'all-sites-progress-20260915.json')
    busy = active()
    for site in progress.get('sites', []):
        site['activity'] = site_activity(site, busy, time.time())
    ack = read(ROOT / 'controller-guidance-ack.json')
    packet = read(ROOT / 'controller-guidance-packet.json')
    lanes = parallel_k3.snapshot(sys.modules[__name__]) if __name__ in sys.modules else []
    # The workbench headline must reflect the parallel lanes too, not only the
    # legacy single queue — lanes that are busy or produced output within the
    # last 3 minutes count as active work.
    lane_active = any(l.get('busy') or (l.get('output_age') is not None and l.get('output_age') < 180) for l in lanes)
    return {'collaboration': collaboration_status(), 'lanes': lanes, 'now': time.time(), 'controller_alive': alive(runtime.get('pid')), 'runtime': runtime, 'drive': drive_snapshot(),
            'activity': live_activity(busy, s), 'mode': c.get('mode', 'pause'), 'worker_active': active() or lane_active, 'runner_pid': s.get('runner_pid'),
            'state': s.get('status'), 'last_output_age': age,
            'cooldown_seconds': max(0, int(s.get('next_attempt_at', 0) - time.time())) if s.get('status') == 'cooldown' else 0,
            'guidance_ack': bool(packet.get('sha256')) and ack.get('packet_sha256') == packet.get('sha256'),
            'rules': packet.get('files', [])[:2], 'sites': progress.get('sites', []),
            'checkpoint': read(ROOT / 'all-sites-longrun-result.json').get('next_action', '')}

def worker():
    while True:
        try:
            with MUTEX:
                c, s = read(CONTROL), read(STATE)
                old = read(ROOT / 'all-sites-supervisor-state.json')
                action = decide(c, s, active(), alive(old.get('pid')), read(ROOT / 'all-sites-longrun-result.json'), time.time())
                write(RUNTIME, {'pid': os.getpid(), 'updated_at': time.time(), 'action': action})
                if action == 'launch':
                    make_packet()
                    c['ack_error'] = False
                    write(CONTROL, c)
                    # run-k3 owns the cross-process phase lock; no duplicate writers.
                    with (ROOT / 'controller-runner-output.txt').open('a', encoding='utf-8') as out:
                        child = subprocess.Popen([sys.executable, '-X', 'utf8', str(ROOT / 'run-k3.py'), PHASE], cwd=ROOT,
                                                 stdout=out, stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW)
                else:
                    child = None
            if child is not None:
                while child.poll() is None:
                    write(RUNTIME, {'pid': os.getpid(), 'updated_at': time.time(), 'action': 'running', 'runner_pid': child.pid})
                    time.sleep(2)
                s = read(STATE)
                if s.get('status') == 'running' or (child.returncode != 0 and s.get('status') not in ('cooldown', 'needs_review')):
                    # Abnormal wrapper exit is not presumed to be a 429.
                    s.update(status='needs_review', last_exit=child.returncode)
                    write(STATE, s)
                time.sleep(5)
        except Exception as e:
            # Preserve user run/pause intent. Transient controller errors must not
            # silently turn a continuous task into a permanent pause.
            error = {'pid': os.getpid(), 'updated_at': time.time(),
                     'action': 'controller_error', 'error': str(e), 'retry_at': time.time() + 30}
            with (ROOT / 'controller-errors.log').open('a', encoding='utf-8') as log:
                log.write(time.strftime('%Y-%m-%d %H:%M:%S') + '\n' + traceback.format_exc() + '\n')
            try:
                write(ROOT / 'controller-last-error.json', error)
                write(RUNTIME, error)
            except OSError:
                pass
            time.sleep(30)
        time.sleep(2)

PAGE = r'''<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>K3 工作台</title><style>
body{margin:0;background:#f4f2ec;color:#25332e;font:16px/1.65 system-ui}main{max-width:960px;margin:36px auto;padding:20px}h1{font-size:32px;font-weight:550;margin:0}small{color:#6c7871}section{background:#fff;border:1px solid #dedfd7;border-radius:16px;padding:24px;margin:20px 0}button{font:inherit;border:1px solid #bac7bd;border-radius:8px;padding:10px 20px;background:white;cursor:pointer;margin:4px}button:first-child{background:#245d46;color:white}#headline{font-size:24px}dl{display:grid;grid-template-columns:1fr 1fr;gap:10px}dt{color:#65746b}dd{margin:0}table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;border-bottom:1px solid #eee;padding:9px}#notice{color:#9b5721}code{overflow-wrap:anywhere} @media(max-width:600px){dl{grid-template-columns:1fr}section{padding:16px}}
</style><main><small>山河入耳 / 独立后台任务</small><h1>K3 工作台</h1><p id="connection">正在连接…</p><section><div id="headline">读取状态</div><p id="notice"></p><div><button onclick="act('run')">开始 / 继续</button><button onclick="act('pause')">本轮结束后暂停</button></div><small>继续会重试已停下的任务；若是认证或余额错误，请先解决错误。暂停不会打断正在写入的文件。</small><dl><div><dt>最近一次输出</dt><dd id="age">—</dd></div><div><dt>429 冷却</dt><dd id="cool">—</dd></div><div><dt>工作进程</dt><dd id="process">—</dd></div><div><dt>最新规则读取确认</dt><dd id="ack">—</dd></div></dl></section><section><h2>Codex 与 Kimi 协作</h2><div id="collab"></div><small>独立派工，生产队列的暂停与继续按钮不控制本区。完成后由 Codex 验收。</small></section><section><h2>8 路 K3 · 多景点推进</h2><div id="lanes"></div><small>各路独立会话、独立输出；待审继续其他任务。动作超过5分钟未报告显示待确认，日志活动单独计时。</small></section><section><h2>Drive · GPT 协作</h2><div id="driveSync">读取中…</div><div><button onclick="driveAct('sync_now')">立即同步</button><button onclick="driveAct('mark_reviewed')">收件箱标记已审阅</button></div><div id="driveInbox"></div><h3>发布流水线</h3><div><button onclick="driveAct('publish_check')">发布检查</button><button onclick="driveAct('publish_mirror')">发布 + 推送镜像上线</button></div><div style="margin-top:8px"><input id="pubVer" placeholder="版本 如 0.1.8" style="width:110px;font:inherit;padding:6px"><input id="pubNote" placeholder="发布说明" style="width:200px;font:inherit;padding:6px"><button onclick="publishUpload()">推送镜像 + 传小程序</button></div><div id="pubState"></div><pre id="pubOut" style="max-height:180px;overflow:auto;background:#f7f5ef;border-radius:8px;padding:10px;font-size:12px;white-space:pre-wrap"></pre><small>每小时自动双向同步；GPT 在 Drive 的改动会进收件箱。文稿集成（GPT 文档 → app 内容库）在 Kimi 会话里完成，这里管同步与发布的机械步骤。「传小程序」走微信开发者工具 CLI 上传体验版，需本机装有开发者工具。</small></section><section><h2>原单队列（过渡中）</h2><p id="currentAction">等待状态</p><small id="activityAge"></small><p><small>由 K3 每个工作步骤主动报告；超过 5 分钟未更新或进程结束，会标为待确认。日志输出时间单独显示，不用文件更新时间冒充当前动作。</small></p></section><p id="checkpoint"></p><small>电脑需开机联网，使用 Kimi 额度。控制器每 2 秒检查；没有新输出不代表一定卡住。自评不等于独立审核，待审核成果不自动发布。</small><section><h2>地点进度</h2><p><small>成果阶段是上次保存的记录。右栏依据文件更新时间，只证明最近有修改，不等于此刻仍在处理该地点。无新文件时，当前具体动作无法确认。</small></p><table><thead><tr><th>地点</th><th>成果阶段（上次记录）</th><th>最近工作证据</th></tr></thead><tbody id="sites"></tbody></table></section><details><summary>本轮规则文件</summary><div id="rules"></div></details></main><script>
const token='__TOKEN__',$=id=>document.getElementById(id);let pending=false;
const stages={pending:'尚未开始',researching:'资料研究中',drafting:'文稿制作中',evaluating:'自查中',map:'地图制作中',audio:'音频制作中',awaiting_parent_review:'已提交 · 等待主审',blocked:'遇到阻碍',accepted_frozen:'已验收 · 冻结'};
const names={parallel:'多景点并发调度',running:'正在运行',paused:'已暂停',cooldown:'429 冷却等待',needs_review:'任务异常 · 等待处理',legacy_supervisor:'现有监督程序仍在运行',review_required:'等待审核 / 外部条件',launch:'准备下一阶段',controller_error:'控制器异常'};
async function act(action){try{let auth=await fetch('/control-token',{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!auth.ok)throw Error('工作台连接失败，请刷新后重试');let key=(await auth.json()).token;let r=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Control-Token':key},body:JSON.stringify({action}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(r.status===403?'页面校验已失效，请刷新后重试':'操作未生效（'+r.status+'），请重试');await refresh()}catch(e){$('notice').textContent=e.name==='TimeoutError'?'服务响应超时，操作结果未确认，请刷新查看状态':e.message}}
async function driveAct(action,extra){try{let auth=await fetch('/control-token',{cache:'no-store',signal:AbortSignal.timeout(8000)});let key=(await auth.json()).token;let r=await fetch('/drive-action',{method:'POST',headers:{'Content-Type':'application/json','X-Control-Token':key},body:JSON.stringify(Object.assign({action},extra||{})),signal:AbortSignal.timeout(8000)});let j=await r.json();if(!j.ok)throw Error(j.error||'操作未生效');await refresh()}catch(e){alert(e.message)}}
function publishUpload(){let v=$('pubVer').value.trim();if(!/^\d+\.\d+\.\d+$/.test(v)){alert('版本号格式应为 x.y.z');return}if(!confirm('确认推送镜像并上传小程序 v'+v+' ？'))return;driveAct('publish_upload',{version:v,note:$('pubNote').value.trim()||'content update'})}
async function refresh(){if(pending)return;pending=true;try{let r=await fetch('/status',{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error();let s=await r.json();$('connection').textContent='实时连接正常 · '+new Date(s.now*1000).toLocaleTimeString();$('headline').textContent=names[s.runtime.action]||s.runtime.action||'等待控制器';$('notice').textContent=s.runtime.error|| (s.mode==='pause'&&s.worker_active?'已设置：当前一轮结束后暂停。':'');$('age').textContent=s.last_output_age===null?'暂无输出':Math.round(s.last_output_age)+' 秒前';$('cool').textContent=s.cooldown_seconds?s.cooldown_seconds+' 秒后可重试':'无';$('process').textContent=s.worker_active?'任务已启动（防重复运行保护生效）':'生产队列当前空闲';$('ack').textContent=s.guidance_ack?'K3 已记录读取当前规则（仍需内容复核）':'尚未收到当前规则的读取确认';$('checkpoint').textContent=s.checkpoint;$('collab').replaceChildren();for(let t of s.collaboration||[]){let row=document.createElement('p');row.textContent=t.phase+' · '+({running:'执行中',completed:'已返回',needs_review:'待复核',interrupted:'进程中断',cooldown:'冷却中'}[t.status]||t.status)+' · '+(t.age===null?'暂无输出':'最近输出 '+t.age+' 秒前');$('collab').append(row)}$('lanes').replaceChildren();for(let l of s.lanes||[]){let d=document.createElement('p');d.textContent=l.role+' · '+l.status+' · '+(l.fresh?'正在：':'动作待确认；上次报告：')+(l.route?l.route+' / ':'')+(l.action||'尚未报告')+' · 最近输出 '+(l.output_age===null?'暂无':l.output_age+'秒前');$('lanes').append(d)}let a=s.activity;let route=s.sites.find(p=>p.routeId===a.route);$('currentAction').textContent=a.label+(a.action?' · '+(route?route.title:a.route)+' · '+a.action:'');$('activityAge').textContent=a.age===null?'尚未收到本机制的工作报告；下一工作回合开始启用。':'报告更新于 '+a.age+' 秒前'+(a.started_at?' · 此动作开始于 '+new Date(a.started_at*1000).toLocaleTimeString():'');$('sites').replaceChildren();for(let p of s.sites){let tr=document.createElement('tr');for(let t of [p.name||p.title||p.routeId||p.id, (stages[p.status]||'状态待确认')+(p.updatedAt?' · '+new Date(p.updatedAt).toLocaleString():''), p.activity.label+(p.activity.age===null?'':' · '+Math.round(p.activity.age/60)+' 分钟前')]){let td=document.createElement('td');td.textContent=t||'—';tr.append(td)}$('sites').append(tr)}$('rules').replaceChildren();for(let p of s.rules){let d=document.createElement('p');d.textContent=p.file;$('rules').append(d)}let dr=s.drive||{};let st=dr.last&&dr.last.stats?dr.last.stats:{};let lt=dr.last&&dr.last.ts?new Date(dr.last.ts*1000).toLocaleString():'暂无记录';$('driveSync').textContent=(dr.daemon?'同步守护运行中':'同步守护未运行（立即同步会单次跑一轮）')+' · 上轮 '+lt+' · 上行 '+((st.up_new||0)+(st.up_mod||0))+' 个 · 下行 '+((st.down_new||0)+(st.down_mod||0))+' 个 · 冲突 '+(st.conflict||0)+' · 失败 '+(st.fail||0);let ib=$('driveInbox');ib.replaceChildren();let ih=document.createElement('p');ih.textContent=dr.inbox_count?'收件箱：'+dr.inbox_count+' 个云端改动待审阅':'收件箱为空';ib.append(ih);for(let it of (dr.inbox||[]).slice(-8).reverse()){let ip=document.createElement('p');ip.style.margin='2px 0';ip.textContent='· '+it.rel+'（'+new Date(it.ts*1000).toLocaleString()+'）';ib.append(ip)}let ps=dr.publish||{};let pmap={running:'正在运行',done:'已完成',failed:'失败'};$('pubState').textContent=ps.status?('发布流水线：'+(pmap[ps.status]||ps.status)+' · '+(ps.args||[]).join(' ')+' · 开始于 '+new Date(ps.started_at*1000).toLocaleTimeString()):'';$('pubOut').textContent=dr.publish_tail||''}catch(e){$('connection').textContent='连接中断 · 无法确认实时状态';$('headline').textContent='请双击启动文件重新打开工作台';$('process').textContent='未知';$('ack').textContent='未知'}finally{pending=false}}
refresh();setInterval(refresh,2000);
</script></html>'''

class Handler(BaseHTTPRequestHandler):
    def local(self):
        return self.headers.get('Host') in (f'127.0.0.1:{PORT}', f'localhost:{PORT}')
    def send(self, data, kind='application/json'):
        body = data.encode('utf-8')
        self.send_response(200); self.send_header('Content-Type', kind+'; charset=utf-8')
        self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        if not self.local(): self.send_error(403); return
        if self.path == '/': self.send(PAGE.replace('__TOKEN__', TOKEN), 'text/html')
        elif self.path == '/control-token': self.send(json.dumps({'token': TOKEN}))
        elif self.path == '/status': self.send(json.dumps(snapshot(), ensure_ascii=False))
        else: self.send_error(404)
    def do_POST(self):
        if not self.local() or self.headers.get('X-Control-Token') != TOKEN:
            self.send_error(403); return
        if self.path not in ('/control', '/drive-action'): self.send_error(404); return
        try:
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size < 4096: raise ValueError()
            payload = json.loads(self.rfile.read(size))
            action = payload['action']
            if self.path == '/drive-action':
                err = drive_action(payload)
                if err: self.send(json.dumps({'ok': False, 'error': err}, ensure_ascii=False)); return
                self.send('{"ok":true}'); return
            if action not in ('run', 'pause'): raise ValueError()
            with MUTEX: write(CONTROL, {'mode': action, 'ack_error': action == 'run', 'updated_at': time.time(), 'source': 'workbench_user'})
            self.send('{"ok":true}')
        except (ValueError, KeyError): self.send_error(400)
    def log_message(self, *args): pass

def main():
    if '--launch' in sys.argv:
        if not held(ROOT / 'controller.lock'):
            with (ROOT / 'controller-service.log').open('a', encoding='utf-8') as out:
                subprocess.Popen([sys.executable, '-X', 'utf8', str(Path(__file__).resolve()), '--serve'], cwd=ROOT,
                                 stdin=subprocess.DEVNULL, stdout=out, stderr=subprocess.STDOUT,
                                 creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP)
        if '--no-browser' not in sys.argv:
            webbrowser.open(f'http://127.0.0.1:{PORT}/')
        return
    lock = acquire(ROOT / 'controller.lock')
    if lock is None: return
    server = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    if not CONTROL.exists(): write(CONTROL, {'mode': 'pause', 'ack_error': False})
    threading.Thread(target=parallel_k3.supervise, args=(sys.modules[__name__],), daemon=True).start()
    server.serve_forever()

if __name__ == '__main__': main()
