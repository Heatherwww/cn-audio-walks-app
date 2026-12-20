import pathlib, subprocess, sys, time, json, os, ctypes
ROOT=pathlib.Path(__file__).resolve().parent
PHASE='all-sites-longrun-20260915'
STATUS=ROOT/'all-sites-supervisor-state.json'
def save(status, **extra):
    STATUS.write_text(json.dumps(dict(status=status,pid=os.getpid(),updated_at=time.time(),**extra)),encoding='utf-8')
def alive(pid):
    k=ctypes.windll.kernel32
    k.OpenProcess.restype=ctypes.c_void_p
    h=k.OpenProcess(0x1000,False,int(pid))
    if not h:return False
    code=ctypes.c_ulong()
    ok=k.GetExitCodeProcess(ctypes.c_void_p(h),ctypes.byref(code))
    k.CloseHandle(ctypes.c_void_p(h))
    return bool(ok and code.value==259)
def read(p):
    try:return json.loads(p.read_text(encoding='utf-8'))
    except (OSError,ValueError):return {}
# Wait for the existing authorized integrate runner; never overlap editors.
prior=ROOT/'yungang-map-integrate-20260915-retry-state.json'
while True:
    s=read(prior)
    if s.get('status')!='running' or not alive(s.get('runner_pid',0)):break
    save('waiting_for_integrate');time.sleep(20)
for attempt in range(1,501):
    result=read(ROOT/'all-sites-longrun-result.json')
    if result.get('status') in ('ready_for_parent_review','blocked'):
        save(result['status'],result=result);sys.exit(0)
    state=read(ROOT/(PHASE+'-retry-state.json'))
    if state.get('status')=='needs_review':
        save('needs_review',reason='Non-429 CLI failure; no blind retry');sys.exit(1)
    if state.get('status')=='cooldown':
        remaining=state.get('next_attempt_at',0)-time.time()
        while remaining>0:
            save('cooldown',next_attempt_at=state['next_attempt_at']);time.sleep(min(30,remaining));remaining=state['next_attempt_at']-time.time()
    save('running',attempt=attempt)
    with (ROOT/'all-sites-supervisor-output.txt').open('a',encoding='utf-8') as out:
        p=subprocess.run([sys.executable,'-X','utf8',str(ROOT/'run-k3.py'),PHASE],cwd=ROOT,stdout=out,stderr=subprocess.STDOUT)
    result=read(ROOT/'all-sites-longrun-result.json')
    if result.get('status') in ('ready_for_parent_review','blocked'):
        save(result['status'],result=result);sys.exit(0)
    state=read(ROOT/(PHASE+'-retry-state.json'))
    if state.get('status') not in ('completed','cooldown'):
        save('needs_review',exit_code=p.returncode);sys.exit(1)
    time.sleep(10)
save('needs_review',reason='500 continuation limit reached; preserve progress for review')

