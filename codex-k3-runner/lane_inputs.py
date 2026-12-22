"""Skip unchanged idle lanes before resolving credentials or starting Kimi."""
from pathlib import Path
import hashlib
import json
import re
import os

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


# Only finished work crosses lanes. An acknowledgement is an audit record,
# not another guide. New findings in such a record must be submitted separately.
ADMIN = re.compile(r'(?:^|[-_.])(ack|receipt|checkpoint|feedback-watch|hash-recheck|eval-ack|readback|intake)(?:[-_.]|$)', re.I)
IMAGES = {'.png', '.jpg', '.jpeg', '.webp', '.svg'}


def deliverable(path, visual):
    if path.name.startswith(('_', '.')) or ADMIN.search(path.name):
        return False
    if visual:
        return path.suffix.lower() in IMAGES or path.name in ('route-layout.json', 'MANIFEST.json')
    return (path.suffix.lower() in {'.md', '.txt', '.json', '.csv'} and
            path.name not in ('route-layout.json', 'MANIFEST.json') and
            not path.name.startswith(('map-', 'visual-', 'geometry-', 'live-verify-')))


def review_for_owner(path):
    with path.open(encoding='utf-8-sig', errors='replace') as f:
        header = f.read(900)
    if re.search(r'^ACTION_REQUIRED:\s*\S', header, re.M):
        return True
    if re.search(r'^NO_ACTION\b', header, re.M):
        return False
    return not ADMIN.search(path.name) and not re.search(
        r'research-eval-ack|读收对账|回执复核', header, re.I)


def submissions(directory, visual):
    for folder, dirs, files in os.walk(directory):
        dirs[:] = [d for d in dirs if not d.startswith(('.', '_', 'research-assets', 'probe-'))
                   and (visual or not d.startswith(('map-', 'overlay-', 'visual-')))]
        for name in files:
            p = Path(folder) / name
            if deliverable(p, visual):
                yield p


def outputs(work, lane):
    if lane in OWNERS:
        for visual in (False, True):
            yield from submissions(work / lane / OWNERS[lane], visual)
    else:
        for p in (work / lane).glob('*/*.md'):
            if not p.name.startswith('_') and not ADMIN.search(p.name):
                with p.open(encoding='utf-8-sig', errors='replace') as f:
                    if not re.search(r'research-eval-ack|读收对账|回执复核', f.read(900), re.I):
                        yield p


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def output_hashes(work, lane):
    # Same payload under another version number is not a new work unit.
    return {digest(p) for p in outputs(work, lane)}


def inputs(root, lane):
    data = root.parent / 'data-expansion'
    work = data / 'parallel-20260917'
    route = OWNERS.get(lane)
    paths = [root / ('parallel-' + lane + '-live-guidance.txt')]
    paths.extend((data / 'longrun-20260915').glob((route or '*') + '/parent-review-*.md'))
    if route:
        paths.append(root.parent / 'miniprogram-data' / (route + '.json'))
        for role in ('text-eval', 'visual-eval'):
            paths.extend(p for p in (work / role / route).glob('*.md')
                         if not p.name.startswith('_') and review_for_owner(p))
    else:
        visual = lane == 'visual-eval'
        for owner, site in OWNERS.items():
            paths.extend(submissions(work / owner / site, visual))
        if visual:
            paths.extend((work / '山河听路-agent交付/routemap').glob('*/*/MANIFEST.json'))
            paths.extend((work / 'visual/_当前地图').glob('*.png'))
        # Only the relevant part of a published route wakes the reviewer.
        for p in (root.parent / 'miniprogram-data').glob('*.json'):
            detail = json.loads(p.read_bytes())
            layout = detail.pop('layout', None)
            payload = layout if visual else detail
            if payload:
                yield p, hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    for p in paths:
        if p.is_file():
            yield p, digest(p)


def input_snapshot(root, lane):
    return {str(p.relative_to(root.parent).as_posix()): h for p, h in inputs(root, lane)}


def snapshot_hash(snapshot):
    return hashlib.sha256(json.dumps(snapshot, sort_keys=True).encode()).hexdigest()


def fingerprint(root, lane):
    return snapshot_hash(input_snapshot(root, lane))


def changed_inputs(previous, current):
    # Ignore renames, deletions and copies; do not deduplicate across sites.
    seen = {(Path(k).parent, h) for k, h in previous.items()}
    return sorted(k for k, h in current.items() if (Path(k).parent, h) not in seen)


def record_progress(state, checkpoint, *, changed, produced, handover):
    if handover:
        state['idle_rounds'] = 0
        return
    state['idle_rounds'] = 0 if produced else state.get('idle_rounds', 0) + 1
    if idle_checkpoint(checkpoint, unchanged=not changed and not produced):
        state.update(status='waiting_inputs', idle_reason='waiting_inputs')
    elif state['idle_rounds'] >= 2:
        state.update(status='waiting_inputs', idle_reason='no_new_deliverable')


def compact_prompt(prompt, changes):
    # The running controller can still generate old full-history packets.
    # Keep the task, permissions and safety instructions, link the bulky rules.
    head, sep, tail = prompt.partition('全路线队列：')
    if not sep:
        return prompt + '\n变更文件：' + json.dumps(changes, ensure_ascii=False)
    rules = [line for line in tail.splitlines() if line.startswith('RULE ')]
    head = head.replace('至少5路K3并发', '按有效任务并发').replace('至少5路 Kimi 并发', '按有效任务并发')
    head = head.replace('每次开始新工具步骤前查看下面规则和适用parent-review最新文件', '开工时查看本地点变更的规则和主审意见')
    head = head.replace('每个工具步骤前执行', '每个工作单元开始时执行')
    head = head.replace('无需再派子代理；并发由外部5路提供。', '不得另派子代理。')
    return (head + '\n优先处理这些变更（相对项目根目录）：' +
            json.dumps(changes, ensure_ascii=False) +
            '\n只处理未冻结路线。按需查 codex-k3-runner/all-sites-progress-20260915.json 和'
            ' data-expansion/longrun-20260915/<route-id>/parent-review-*.md。'
            '以下为适用规则文件，首次或版本变化时读取，勿重复抄写。\n' + '\n'.join(rules))


def idle_checkpoint(checkpoint, *, unchanged=False):
    if checkpoint.get('in_progress') not in (None, '', '无中断草稿'):
        return False
    if unchanged and checkpoint.get('waiting_inputs'):
        return True
    units = checkpoint.get('completed_units') or []
    last = str(units[-1].get('unit', '')) if units and isinstance(units[-1], dict) else ''
    return checkpoint.get('status') == 'waiting_inputs' or last.startswith(
        ('feedback-watch-', 'feedback-hash-recheck-', 'py_feedback_scan_no_new_inputs_', 'py_parent_review_response_'))
