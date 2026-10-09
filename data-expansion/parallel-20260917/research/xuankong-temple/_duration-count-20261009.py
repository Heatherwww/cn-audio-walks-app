# -*- coding: utf-8 -*-
import re, io, sys, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

def chapters(path):
    text = open(path, encoding='utf-8').read()
    parts = re.split(r'\n## (ch\d+)', text)
    result = {}
    for i in range(1, len(parts), 2):
        cid, body = parts[i], parts[i+1]
        m = re.search(r'播读正文：\n(.*?)(?=\n---|\n## )', body, re.S)
        if m:
            t = re.sub(r'【[^】]*】', '', m.group(1))
            t = re.sub(r'\s+', '', t)
            result[cid] = t
    return result

sets = {
 'v06': ['manuscript-station1-20261008-v06.md','manuscript-station2-20261008-v03.md','manuscript-station3-20261008-v03.md','manuscript-station4-20261008-v03.md','manuscript-station5-20261008-v03.md'],
 'v07': ['manuscript-station1-20261009-v07.md','manuscript-station2-20261008-v03.md','manuscript-station3-20261008-v03.md','manuscript-station4-20261008-v03.md','manuscript-station5-20261008-v03.md'],
}
for name, fs in sets.items():
    allc = {}
    for f in fs:
        allc.update(chapters(f))
    tot_p = sum(len(t) for t in allc.values())
    tot_h = sum(len(re.findall(r'[\u4e00-\u9fff]', t)) for t in allc.values())
    print(name, 'chapters:', len(allc))
    for cid in sorted(allc):
        t = allc[cid]
        print(f'  {cid}: incl_punct={len(t)} hanzi={len(re.findall(chr(92)+"u4e00-"+chr(92)+"u9fff", t)) if False else len(re.findall(r"[\u4e00-\u9fff]", t))}')
    print(f'  TOTAL incl_punct={tot_p} hanzi={tot_h} min={tot_p/250:.1f} min_hanzi={tot_h/250:.1f}')
