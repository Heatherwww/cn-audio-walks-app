"""Five isolated K3 lanes, supervised by the existing local workbench."""
import json
import os
import subprocess
import sys
import time
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
OUTPUT = PROJECT / 'data-expansion/parallel-20260917'
ROLES = {
    'site-pingyao': ('平遥专线', '唯一负责pingyao平遥古城票号线，从官方资料小包开始，随后大纲、逐站稿、地图资料。不要转去古城/城墙重复修订。'),
    'site-jinci': ('晋祠专线', '唯一负责jinci晋祠水源木构线，从官方资料小包开始，随后大纲、逐站稿、地图资料。不要等待其他景点。'),
    'site-shuanglin': ('双林寺专线', '唯一负责shuanglin-temple双林寺彩塑线，从官方资料小包开始，随后大纲、逐站稿、地图资料。不要等待其他景点。'),
    'research': ('悬空寺专线', '唯一负责xuankong-temple，端到端推进资料、大纲、逐站稿、地图及待审交付；只写本通道目录。'),
    'writing': ('古城专线', '唯一负责datong-city，承接已有稿件与visual通道成果，端到端推进文稿和地图。其他通道只读；修订另存本目录。'),
    'site-wall': ('城墙专线', '唯一负责datong-wall，承接旧longrun成果，端到端推进史料、文稿与地图；旧文件只读，修改另存本目录。'),
    'text-eval': ('文稿评估', '独立审核已提交且hash有变化的文稿，事实/指代/口播/章节/现场定位逐项评估。只写意见，不改被评稿，不替父代理关闭问题。可评旧队列和新写作通道。'),
    'visual-eval': ('图片评估', '独立实际查看新提交地图图片，对照真实地理、标签、比例、路径及375/390容器检查。只写意见，不改被评图片。无法实际查看就标未验证。可评旧队列和新绘图通道。'),
}

def read(path):
    try: return json.loads(path.read_text(encoding='utf-8-sig'))
    except (OSError, ValueError): return {}

def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + '.' + uuid.uuid4().hex + '.tmp')
    try:
        tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')
        for attempt in range(6):
            try:
                os.replace(tmp, path)
                return
            except PermissionError:
                if attempt == 5: raise
                time.sleep(0.05 * (attempt + 1))
    finally:
        try: tmp.unlink(missing_ok=True)
        except OSError: pass

def report(path, value):
    # A locked status file must never stop dispatching other lanes.
    try:
        write(path, value)
    except OSError as error:
        print(f'Status write failed: {path.name}: {error}', file=sys.stderr, flush=True)

def phase(role): return 'parallel-' + role

def packet(role):
    dest = OUTPUT / role
    dest.mkdir(parents=True, exist_ok=True)
    sites = read(ROOT / 'all-sites-progress-20260915.json').get('sites', [])
    routes = [{'id': s['routeId'], 'title': s.get('title'), 'status': s.get('status')} for s in sites if s.get('status') != 'accepted_frozen']
    rules = []
    for kind in ('guidance', 'evaluator'):
        paths = sorted((PROJECT / 'data-expansion/editorial').glob('narration-' + kind + '-*.md'))
        if paths: rules.append(paths[-1])
    reviews = sorted((PROJECT / 'data-expansion/longrun-20260915').glob('*/parent-review-*.md'))
    prompt = f'''用户授权2026-09-17：至少5路 Kimi 并发，多地点同时推进；不等待父代理审核才工作。你是独立通道 {role}（{ROLES[role][0]}），本轮模型由派工器选择，推理强度 high。
任务：{ROLES[role][1]}
阅读最新 codex-k3-runner/parallel-dispatch-policy-20260917.md。每轮只读本地点适用反馈；不要重读所有其他地点完整历史。新反馈只抢占其负责地点，不把全部通道赶回同一地点。制作通道按景点独占，独立完成资料/文稿/地图；text-eval与visual-eval跨地点取最新未评hash，只评不改。旧visual通道本轮结束后退休，其成果由古城专线承接。
唯一允许写入成果的目录：{dest}，按 route-id 子目录组织。其他通道、旧longrun、共享小程序源码和全局progress只读，避免并发覆盖。另允许更新自己的 {ROOT / (phase(role)+'-activity.json')} 与 {dest / 'checkpoint.json'}。不得更改调度器、凭证、控制文件或其他运行进程。
工作清单来自下面全部未冻结路线；多个地点可推进。不动云冈。先读本通道checkpoint和其他通道已完成成果，禁止重复做输入hash未变化的评估。没有适合本职责的工作则列具体依赖并保存waiting_inputs，不能为了持续运行编造研究或重复评估。
每轮完成一个有边界单元后保存checkpoint正常退出，调度器会自动续跑，不需要Codex。待主审转其他可做地点。新父代理反馈/最新guidance优先：每次开始新工具步骤前查看下面规则和适用parent-review最新文件，读到新意见先处理，完成后写实际读过的文件hash到checkpoint。不要把写了ack当已修复。
当前动作：每个工具步骤前执行 python codex-k3-runner/report-k3-activity.py --lane {role} --route 实际route-id --action "中文具体动作" --stage working；完成后stage checkpoint。不要伪造活动。
checkpoint.json记录 completed_units（输入/输出路径和sha256）、next_action、waiting_inputs（若有）、rules_read、open_findings。评估意见仍待父代理审定，不得自称正式验收。
禁止发布、提交、推送、正式批量TTS；始终后台静音、不打开可见GUI、不动屏幕2。无需再派子代理；并发由外部5路提供。不要读取密钥或会话日志来获取凭证。
来源不足如实留空；时间敏感资料需当前核查；事实与推论分开。先做可验证小单元，不要数小时只思考不落盘。
全路线队列：{json.dumps(routes, ensure_ascii=False)}
适用父代理文件（读当前地点全部版本；最新覆盖旧状态）：
''' + '\n'.join(str(p) for p in reviews)
    for p in rules: prompt += '\n\nRULE ' + str(p) + '\n' + p.read_text(encoding='utf-8-sig')
    (ROOT / (phase(role)+'-prompt.txt')).write_text(prompt, encoding='utf-8')

def snapshot(api):
    rows = []
    for role, (title, _) in ROLES.items():
        name = phase(role)
        s = read(ROOT / (name+'-retry-state.json'))
        a = read(ROOT / (name+'-activity.json'))
        rt = read(ROOT / (name+'-supervisor.json'))
        log = ROOT / (name+'-output.txt')
        busy = api.held(ROOT / (name+'.lock')) or api.alive(s.get('child_pid'))
        age = int(time.time()-a.get('updated_at', 0)) if a else None
        fresh = busy and a.get('stage') == 'working' and age is not None and age < 300 and a.get('updated_at', 0) >= s.get('started_at', 0)
        if not busy and s.get('status') == 'waiting_inputs' and rt.get('status') == '自动重试等待':
            rt = {'status': '等待新输入'}
        rows.append({'role': title, 'id': role, 'busy': busy, 'status': rt.get('status', '准备启动'),
                     'route': a.get('route', ''), 'action': a.get('action', ''), 'fresh': fresh,
                     'age': age, 'retry_at': rt.get('retry_at'),
                     'output_age': int(time.time()-log.stat().st_mtime) if log.exists() else None})
    return rows

def supervise(api):
    children = {}
    retries = {}
    while True:
        for role in ROLES:
            name = phase(role)
            rtpath = ROOT / (name+'-supervisor.json')
            try:
                child = children.get(role)
                if child is not None and child.poll() is not None:
                    s = read(ROOT / (name+'-retry-state.json'))
                    delay = 15 if child.returncode == 0 else 120
                    if read(OUTPUT / role / 'checkpoint.json').get('waiting_inputs'): delay = max(delay, 120)
                    retries[role] = max(time.time()+delay, s.get('next_attempt_at', 0) if s.get('status') == 'cooldown' else 0)
                    del children[role]
                s = read(ROOT / (name+'-retry-state.json'))
                busy = api.held(ROOT / (name+'.lock')) or api.alive(s.get('child_pid')) or (children.get(role) is not None and children[role].poll() is None)
                if busy:
                    write(rtpath, {'status': '运行中', 'updated_at': time.time()})
                    continue
                if read(api.CONTROL).get('mode') != 'run':
                    write(rtpath, {'status': '用户暂停', 'updated_at': time.time()})
                    continue
                until = max(retries.get(role, 0), s.get('next_attempt_at', 0) if s.get('status') == 'cooldown' else 0)
                if time.time() < until:
                    write(rtpath, {'status': '429 冷却' if s.get('status') == 'cooldown' else '自动重试等待', 'retry_at': until})
                    continue
                predecessors = {'writing': ['parallel-visual'], 'site-wall': ['all-sites-longrun-20260915']}.get(role, [])
                if any(api.held(ROOT / (p+'.lock')) or api.alive(read(ROOT/(p+'-retry-state.json')).get('child_pid')) for p in predecessors):
                    write(rtpath, {'status': '等待旧景点进程完成当前单元后接管', 'updated_at': time.time()})
                    continue
                packet(role)
                with (ROOT / (name+'-launcher.log')).open('a', encoding='utf-8') as out:
                    children[role] = subprocess.Popen([sys.executable, '-X', 'utf8', str(ROOT/'run-k3.py'), name], cwd=ROOT,
                        stdout=out, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, creationflags=subprocess.CREATE_NO_WINDOW)
                # Guard the short interval before run-k3 acquires its phase lock.
                retries[role] = time.time()+30
                write(rtpath, {'status': '启动中', 'pid': children[role].pid, 'updated_at': time.time()})
            except Exception as e:
                retries[role] = time.time()+120
                report(rtpath, {'status': '异常后自动重试', 'error': str(e), 'retry_at': retries[role]})
        report(api.RUNTIME, {'pid': os.getpid(), 'updated_at': time.time(), 'action': 'parallel', 'lanes': len(ROLES)})
        time.sleep(3)
