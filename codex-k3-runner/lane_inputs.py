"""Skip unchanged idle lanes before resolving credentials or starting Kimi."""
from pathlib import Path
import hashlib
import json

OWNERS = {
    'research': 'xuankong-temple', 'site-pingyao': 'pingyao',
    'site-shuanglin': 'shuanglin-temple', 'site-jinci': 'jinci',
    'writing': 'datong-city', 'site-wall': 'datong-wall',
}


def load_state(path):
    if not path.exists():
        return {}
    raw = path.read_bytes()
    if not raw.strip(b'\0 \r\n\t'):
        backup = path.with_suffix('.corrupt.json')
        if not backup.exists():
            backup.write_bytes(raw)
        return {'status': 'waiting_inputs', 'recovered': True}
    return json.loads(raw.decode('utf-8-sig'))


def fingerprint(root, lane):
    data = root.parent / 'data-expansion'
    work = data / 'parallel-20260917'
    route = OWNERS.get(lane)
    paths = [root / 'parallel-dispatch-policy-20260917.md', root / 'controller-control.json',
             root / ('parallel-' + lane + '-live-guidance.txt')]
    for base in [data / 'editorial', work / 'guidance']:
        paths.extend(base.glob('*.md'))
    paths.extend((data / 'longrun-20260915').glob((route or '*') + '/parent-review-*.md'))
    if route:
        paths.extend([root.parent / 'miniprogram-data' / (route + '.json'),
                      root.parent / 'data' / 'route-layout.json'])
        for role in ['text-eval', 'visual-eval']:
            paths.extend((work / role / route).glob('*.md'))
    else:
        for owner, site in OWNERS.items():
            paths.extend((work / owner / site).glob('*.*'))
    h = hashlib.sha256()
    for path in sorted(set(paths)):
        if path.is_file() and not path.name.startswith('_'):
            h.update(str(path.relative_to(root.parent)).encode())
            h.update(hashlib.sha256(path.read_bytes()).digest())
    return h.hexdigest()


def idle_checkpoint(checkpoint, *, unchanged=False):
    if checkpoint.get('in_progress') not in (None, '', '无中断草稿'):
        return False
    if unchanged and checkpoint.get('waiting_inputs'):
        return True
    units = checkpoint.get('completed_units') or []
    last = str(units[-1].get('unit', '')) if units and isinstance(units[-1], dict) else ''
    return checkpoint.get('status') == 'waiting_inputs' or last.startswith(
        ('feedback-watch-', 'feedback-hash-recheck-', 'py_feedback_scan_no_new_inputs_', 'py_parent_review_response_'))
