import ctypes, json, os, re, time, msvcrt
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
ROOT = Path(__file__).resolve().parent
PHASE = 'all-sites-longrun-20260915'
PAGE = '''<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>K3 实时工作状态</title><style>body{margin:0;background:#f5f3ee;color:#272d2b;font:16px/1.6 system-ui,sans-serif}main{max-width:850px;margin:60px auto;padding:24px}small{color:#747c76}h1{font-size:30px;font-weight:550}#status{font-size:25px;color:#256953}section{background:white;border:1px solid #dedfd7;border-radius:16px;padding:24px;margin:20px 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}b{display:block;font-size:19px;font-weight:500}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.7 Consolas,monospace;max-height:310px;overflow:auto;color:#59605b}a{color:#256953}</style><main><small>全地点制作 · Kimi K3 / max</small><h1>实时工作状态</h1><p id="connection">正在连接…</p><section><div id="status">读取进程…</div><p id="note"></p><div class="grid"><div><small>最近输出</small><b id="activity">—</b></div><div><small>本次运行</small><b id="elapsed">—</b></div><div><small>进程检测</small><b id="process">—</b></div><div><small>状态核验时间</small><b id="checked">—</b></div></div></section><p>当前任务：制作其余所有地点的文稿、地图与音频；城市介绍链接和背景音乐另有 K3 优先修复。</p><small>每 2 秒直接检查本机进程和输出文件。进程存活不代表任务一定在推进；长时间没有输出时会单独标明。K3 完成后仍需 Codex 验收。</small><details><summary>查看最近输出（原文）</summary><pre id="log"></pre></details></main><script>const $=id=>document.getElementById(id);let busy=false;async function update(){if(busy)return;busy=true;try{const r=await fetch('/status',{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error();const s=await r.json();$('connection').textContent='实时连接正常 · 每 2 秒更新';$('status').textContent=s.label;$('note').textContent=s.note;$('activity').textContent=s.age===null?'尚无输出':Math.round(s.age)+' 秒前';$('elapsed').textContent=Math.floor(s.elapsed/60)+' 分钟';$('process').textContent=s.alive?'存活 · PID '+s.pid:'未检测到运行进程';$('checked').textContent=new Date(s.now*1000).toLocaleTimeString();$('log').textContent=s.tail;}catch(e){$('connection').textContent='连接中断 · 当前状态无法确认';$('status').textContent='状态未知';$('note').textContent='监控服务未响应，不能把上次结果当作实时状态。';$('process').textContent='无法确认';}finally{busy=false}}update();setInterval(update,2000);</script></html>'''
def alive(pid):
    if not pid: return False
    k=ctypes.windll.kernel32
    k.OpenProcess.restype=ctypes.c_void_p
    h=k.OpenProcess(0x1000,False,int(pid))
    if not h:return False
    code=ctypes.c_ulong()
    try:return bool(k.GetExitCodeProcess(ctypes.c_void_p(h),ctypes.byref(code))) and code.value==259
    finally:k.CloseHandle(ctypes.c_void_p(h))
def locked():
    try:
        with (ROOT/(PHASE+'.lock')).open('r+b') as f:
            try:msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
            except OSError:return True
            msvcrt.locking(f.fileno(),msvcrt.LK_UNLCK,1)
    except FileNotFoundError:pass
    return False
def snapshot():
    now=time.time();state=json.loads((ROOT/(PHASE+'-retry-state.json')).read_text(encoding='utf-8-sig'))
    log=ROOT/(PHASE+'-output.txt');age=None;tail=''
    if log.exists():
        age=max(0,now-log.stat().st_mtime)
        with log.open('rb') as f:
            f.seek(max(0,log.stat().st_size-6000));tail=f.read().decode('utf-8','replace')
        tail=re.sub(r'sk-[A-Za-z0-9_-]+','[已隐藏凭证]',tail)
        tail='\n'.join(tail.splitlines()[-22:])
    live=alive(state.get('runner_pid')) and locked();status=state.get('status')
    if live:
        label='运行中 · 最近有输出' if age is not None and age<120 else '进程存活 · 暂无新输出'
        note='K3 正在执行；最终产出尚待验收。' if age is not None and age<120 else '可能正在思考、等待工具或网络；仅凭进程存活无法确认推进。'
    elif status=='completed':label='K3 已完成 · 待 Codex 验收';note='完成状态来自任务退出记录，不等同于项目验收通过。'
    elif status=='cooldown':label='429 冷却等待';note='距离可重试约 '+str(max(0,int(state.get('next_attempt_at',now)-now)))+' 秒；由心跳调度重试。'
    else:label='未运行 · 需要检查';note='任务没有存活的运行进程，即使状态文件仍写着 running，也不视为正在工作。'
    asset=json.loads((ROOT/'city-intro-music-fix-20260915-retry-state.json').read_text(encoding='utf-8-sig'))
    note += ' 城市介绍与音乐修复：' + ('进程存活' if alive(asset.get('runner_pid')) else ('已结束' if asset.get('status')=='completed' else '未运行，请核查')) + '。'
    return dict(now=now,pid=state.get('runner_pid'),alive=live,label=label,note=note,age=age,elapsed=max(0,now-state.get('started_at',now)),tail=tail)
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            if self.path=='/status':data=json.dumps(snapshot(),ensure_ascii=False).encode();kind='application/json'
            elif self.path=='/':data=PAGE.encode();kind='text/html'
            else:self.send_error(404);return
            self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8');self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
        except Exception:self.send_error(503)
    def log_message(self,*args):pass
if __name__=='__main__':
    print('K3 live monitor: http://127.0.0.1:8778',flush=True)
    ThreadingHTTPServer(('127.0.0.1',8778),Handler).serve_forever()


