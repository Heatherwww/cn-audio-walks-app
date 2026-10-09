# -*- coding: utf-8 -*-
# visual-eval checkpoint 更新脚本（2026-10-06 本轮）：补登记 shuanglin v03 单元 + datong-wall v04 单元 + findings/规则/等待项更新
import hashlib, json, io, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
h = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()

v04 = 'data-expansion/parallel-20260917/visual-eval/datong-wall/visual-eval-20261006-v04.md'
v04_hash = h(v04)
print('v04 eval doc sha256:', v04_hash)

cp_path = 'data-expansion/parallel-20260917/visual-eval/checkpoint.json'
cp = json.load(open(cp_path, encoding='utf-8'))
cp['updated'] = '2026-10-06'

cp['completed_units'].append({
  "unit": "shuanglin-temple 成图v02（图例VE-SL-04措辞修订版，四张v02图）独立视觉评估 v03【2026-09-22完成落盘，本轮补登记：输出在盘、输入hash 2026-10-06重算逐一吻合】",
  "inputs": {
    "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/map-render-shuanglin-20260922-v02.md": "d493a7288c86cfd909de85a629fef47248110eb18f33ea861f4d012063726f6e",
    "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/map-preview/shot-390-overview-v02.png": "1fc50cc0c5bf68e5edb553bbe8ea26da761d11230e524f249bf88f562968896d",
    "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/map-preview/shot-390-temple-v02.png": "f67a854cac86ab23cafee201c2efef56c285ad22bee667a4855d6f45a4998406",
    "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/map-preview/shot-375-overview-v02.png": "ffdbc994dfa74b31b08b33d77a2336a6bd25ff1ee66d765b3566ad0709449b43",
    "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/map-preview/shot-375-temple-v02.png": "4c3b1b5d1b91a38ca0883bd0201ed955efbffe0debf35668563cbe445218e3ae",
    "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/map-preview/map.html": "cdad0cbded815b87590f6d7fbbc5acd0606fa0bf85e0f1d87d5dce576b3cbaf4",
    "数据层未变（v02单元已复算）：osm-data.js 2e7384f8… / osm-base-20260922.json c82c5b68…": "2026-10-06重算与v03评估文档§一绑定值一致"
  },
  "output": {
    "data-expansion/parallel-20260917/visual-eval/shuanglin-temple/visual-eval-20260922-v03.md": "9b6577caed53144069cfd6a2dd945438eb80a2a2dfa0f9397eb4b5491fb6e33f"
  },
  "summary": "四张v02图全目检+v01↔v02四组对照+PIL像素diff+map.html源码核对：VE-SL-04措辞已改'停车场与公交站（以现场为准）'用户口径且两宽度无溢出，建议fixed_pending_parent；VE-SL-01/02未破坏维持fixed_pending_parent；VE-SL-03保持open(overpass 406)；像素差异经核对仅为重渲染抗锯齿；route_unverified/微信L4/250px真实容器未验证保持。仅意见待父代理审定。"
})

cp['completed_units'].append({
  "unit": "datong-wall map-validation-20260922-v02文档复核（VE-WA-05更正核验）+主审20260923-v01/v02处置登记 v04",
  "inputs": {
    "data-expansion/parallel-20260917/site-wall/datong-wall/map-source-20260922/map-validation-20260922-v02.md": "3976ea394e66a2b3ef64cd231f369dc400e89f2a6bccc8476e20d59ae82cdf86",
    "data-expansion/parallel-20260917/site-wall/datong-wall/map-source-20260922/map-validation-20260922-v01.md（diff对照）": "87063b97048737d3498229a34d0548a63c3bac445986585c3a65a1b79e85aed7",
    "data-expansion/parallel-20260917/site-wall/datong-wall/map-source-20260922/render-shots-20260922/render-capture-20260922.json（更正句字段级复核）": "28b7225ff5e34624d4aa93212cf883f5719e02ead74b86de440339254d14e2c8",
    "data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v01.md": "d116c11f7cb15693dbd3cf32914238c0dc9ecf1ac3a40cfb5ea6141d75f91b79",
    "data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v02.md": "a2b1368d398bd08c5532d2d761235c2e35132757ebb2e210bf1f69e9e68bae1c",
    "文档自报产物11项hash": "2026-10-06重算全部吻合：debug×4 87aa6216…/3995f931…/8965b08c…/95d3a3a2…、page×4 12222aad…/6ba5a3f1…/c4f9d67b…/a50448ce…、capture 28b7225f…、longrun proposal-20260916 534aae2b…、geo-20260916 4a95e892…（八图v03已目检，同字节未重看）"
  },
  "output": {
    "data-expansion/parallel-20260917/visual-eval/datong-wall/visual-eval-20261006-v04.md": v04_hash
  },
  "summary": "v01↔v02全量diff(43行)证实仅声明范围更正无夹带；VE-WA-05更正句经capture字段级复核全精确（nudge[0,-20]、中心298.8/291.3对齐、间隙2.0CSS px、默认态三nudge逐值吻合）→fixed_pending_parent；§1 hash表交叉核对一致(v03评估8e15e919…/文稿v13 079345db…与主审v01录入全值一致)；主审20260923-v01/v02实读：VE-WA-01/04转closed_by_parent(有限关闭)、VE-WA-02保留获认可维持open、VE-WA-03维持open；父代理major W-M001(3号盘锚与底图转角不自洽须重核拓扑)/W-M002(page-proposed纯示意缺2/4非完整导览图)登记跟踪，本通道此前锚点地理有效性接受按主审口径撤回；route_unverified与L4未验证保持。仅意见待父代理审定。"
})

rr = cp['rules_read']
rr['codex-k3-runner/parallel-visual-eval-prompt.txt'] = "sha256前16=80e03fc26a8b4594（2026-10-06本轮全量重读；文件已更新：内嵌v15规则全文+主审清单至20260924）"
rr['codex-k3-runner/parallel-dispatch-policy-20260917.md'] = "sha256前16=f77b3f78682f0005（2026-10-06重读，hash未变）"
rr['data-expansion/editorial/narration-guidance-20260924-v15.md'] = "sha256前16=2d4b8ec70b3d8f3b（2026-10-06经任务提示内嵌全文实读：v12口播不朗读审稿过程/时长口径/推断桥梁；v13冲突判定/展品身份/跨章回归；v14地图最低内容门槛/两问复算/zoom碰撞/四证据分层；v15图版逐条匹配/遮挡不证/矛盾同步修订）"
rr['data-expansion/editorial/narration-evaluator-20260924-v15.md'] = "sha256前16=ba0aac90e063472d（2026-10-06经任务提示内嵌全文实读，同上增量）"
rr['data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v01.md'] = "sha256前16=d116c11f7cb15693（2026-10-06实读：v13正文needs_revision，W-P013/018/019/020/021/022，route_unverified继续阻断）"
rr['data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v02.md'] = "sha256前16=a2b1368d398bd08c（2026-10-06实读：W-M001/W-M002两major；VE-WA-01/04有限关闭；本通道2px保留获认可；底图/锚点地理有效性判断不获认可须重核）"
rr['data-expansion/parallel-20260917/site-wall/datong-wall/map-source-20260922/map-validation-20260922-v02.md'] = "sha256=3976ea394e66…（2026-10-06本轮已评，见datong-wall/visual-eval-20261006-v04.md）"

for f in cp['open_findings']:
    if f['id'] == 'VE-WA-01':
        f['status'] = 'closed_by_parent'
        f['note'] += "【2026-10-06登记：父代理20260923-v02有限关闭'debug缩放标签不再覆盖3号盘'】"
    elif f['id'] == 'VE-WA-04':
        f['status'] = 'closed_by_parent'
        f['note'] += "【2026-10-06登记：父代理20260923-v02有限关闭'proposed去掉下城字样两宽均可读'；current仍旧标题保留未接入状态，routes.js接入与接入后L3重截图属既有决策项】"
    elif f['id'] == 'VE-WA-05':
        f['status'] = 'fixed_pending_parent'
        f['note'] += "【2026-10-06本通道v04复核：v02文档diff仅声明范围、更正句capture字段级精确吻合，待父代理复核关闭】"
    elif f['id'] == 'VE-WA-02':
        f['note'] += "【2026-10-06登记：父代理20260923-v02明确本通道2px偏紧保留合理，维持open】"
    elif f['id'] == 'VE-WA-03':
        f['note'] += "【2026-10-06登记：父代理20260923-v02'路线、雁塔位置、出口继续未核'；同份主审W-M001进一步要求重核东南角楼(区域)3号盘锚与底图转角拓扑，本通道此前几何对应接受层级撤回，重核产物按新hash再评】"

cp['open_findings'].append({
  "id": "W-M001", "route": "datong-wall", "severity": "major", "status": "open", "origin": "parent-review-20260923-v02",
  "note": "父代理major（非本通道finding，登记跟踪）：debug图'东南角楼(区域)'3号点落在永泰门东侧较近处、底图南边水平段附近，而护城河/墙线转向北方的角在更东处，图面锚点与底图转角不自洽；须核真实角楼/城墙/护城河拓扑，haversine只能验算术不能验选点；主审明确本通道此前底图/锚点地理有效性判断不获认可。site-wall重核产物落盘后按新hash评估。"
})
cp['open_findings'].append({
  "id": "W-M002", "route": "datong-wall", "severity": "major", "status": "open", "origin": "parent-review-20260923-v02",
  "note": "父代理major（登记跟踪）：page-proposed仍是5圆点+红箭头纯示意，与用户地形地图需求不符；改'和阳门下城'为'和阳门'只修标题不能当地图接入完成；debug只显示1/3/5缺2/4，不能代替完整导览图。"
})

cp['waiting_inputs'] = [
  {"route": "datong-city", "need": "ready：writing 2026-09-22落盘map-ve-ct-07-proposal-20260922-v04.md（VE-CT-09要求修订v03文档§2'压叠仍可见'句，疑已处理）；下轮先读datong-city parent-review-20260923-v01/v02再按新hash复看文档句并核对VE-CT-09处置；另原有监控项：父代理对提案v02/v03复核结论（含P029充分性）", "status": "ready"},
  {"route": "datong-wall", "need": "本轮v04已评map-validation-v02：VE-WA-05建议fixed_pending_parent；等site-wall对父代理major W-M001(东南角楼拓扑重核)/W-M002(完整导览图)的重核产物与routes.js 9项接入后新L3截图，按新hash再评；geo成图(雁塔/墙顶连通来源)仍外部阻塞；出现v03+主审或新图再评", "status": "monitoring"},
  {"route": "shuanglin-temple", "need": "成图v02四图已评并补登记（v03，VE-SL-04建议fixed_pending_parent）；等父代理对VE-SL-01/02/04的审定；后续若出小程序250px真实容器四态截图或微信L4验证，按新hash再评", "status": "monitoring"},
  {"route": "jinci", "need": "提案文档v02复核完成（visual-eval-20260922-v04.md）：VE-JC-06..10建议fixed_pending_parent、VE-JC-11引用勘误(minor)待site-jinci修订后按新hash复看；jinci parent-review-20260923-v01已存在但尚无对应新地图输入，出现新图/新文档时先读该主审；K1叠标定夺与微信L4截图按新hash再评", "status": "monitoring"},
  {"route": "xuankong-temple", "need": "首轮成图包已评（VE-XK-01..06 open）；xuankong parent-review-20260923-v01/v02+20260924-v01已存在但research专线尚无新地图产物；新图/修订落盘时先读对应主审再按新hash复看；微信L4层pending", "status": "monitoring"},
  {"route": "datong-axis", "need": "地图渲染图片未提交：map-source/仍仅osm-raw json；主审v01确认pendingGeo、六制作专线无owner、待分配返工、禁止抢改；等制图产出后再评（届时实读该线全部主审版本）", "status": "waiting"},
  {"route": "pingyao", "need": "site-pingyao目前仅有research/outline/manuscript文本产物（2026-09-22有文本更新但无图），无地图图片或地图数据可评；出图时先读pingyao parent-review-20260917-v01/v02+20260923-v01再评", "status": "waiting"},
  {"route": "其他93条pending路线", "need": "均无地图产物目录/图片，无输入可评", "status": "waiting"}
]

cp['next_action'] = "本轮完成datong-wall map-validation-20260922-v02文档复核（visual-eval-20261006-v04.md：VE-WA-05更正属实精确→fixed_pending_parent；主审20260923-v01/v02处置登记，VE-WA-01/04转closed_by_parent，W-M001/W-M002跟踪）+补登记shuanglin-temple成图v02评估单元（2026-09-22已完成落盘）。下一轮ready：datong-city map-ve-ct-07-proposal-20260922-v04.md文档复看（先读datong-city parent-review-20260923-v01/v02，核对VE-CT-09处置）。输入hash未变不重复评估。"
cp['boundaries'] = "仅写visual-eval目录与本checkpoint及本通道activity文件；被评图片、共享小程序源码、调度器、其他通道均未改动；未发布/提交/推送；未开GUI；未动云冈（冻结）。评估意见待父代理审定，不自称正式验收。"

json.dump(cp, open(cp_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('checkpoint updated, completed_units =', len(cp['completed_units']))
print('open_findings =', len(cp['open_findings']))
