# visual-eval checkpoint 更新：悬空寺 v02 地图修订批评估收尾（2026-10-08 晚轮）
import json, hashlib

P = 'data-expansion/parallel-20260917/visual-eval/checkpoint.json'
raw = open(P, 'rb').read()
print('pre :', hashlib.sha256(raw).hexdigest())
d = json.loads(raw.decode('utf-8'))

# 1) completed_units 追加本单元
d['completed_units'].append({
  "unit": "悬空寺 map-revision-v02（XK-M001/002/003 + VE-XK-01..06 处置·四态重渲染）独立评估 v02",
  "inputs": {
    "data-expansion/parallel-20260917/research/xuankong-temple/map-20260922/map-proposal-xuankong-20261008-v02.md": "53d1a89e5a2f6e4461c2b99e869641e133e902f6142a979e1331aae97530b8f1",
    "data-expansion/parallel-20260917/research/xuankong-temple/map-data-xuankong-20261008-v02.md": "0d585e4ed29f1dc55a567c69977f12a4f431068122b59bb65f6ab50107efa222",
    "data-expansion/parallel-20260917/research/xuankong-temple/map-20260922/route-layout-proposal-xuankong-20261008-v02.json": "b908d2ec6c50672196b576a5c0c66e31466d740774a1362ec6f9f51220f426ed",
    "build-layout v02.py / map-harness v02.mjs / map-shot v02.mjs": "d88d149e346ef076…/1cfea1b8bcb90179…/0725398da661ff8c…（前16）",
    "overlay-preview-20261008/harness.html": "bfd1fefb437f5384f1a7690f6f68864a35c22834327fbc572924351b2ad30031",
    "overlay-preview-20261008/overlay-capture-20261008.json": "e8d15cf0f673db4c56b93679f725a3355b7d0375cea6d78b09ddb42a315eef28",
    "proposal-v02-390-default.png/.json(QA)": "ec001d61cf22eb51…/ed79e86b8b9370c3…（前16）",
    "proposal-v02-375-default.png/.json(QA)": "cc8b86a87afa6ec9…/8734cd546a75a90d…（前16）",
    "proposal-v02-390-zoom2-cluster.png/.json(QA)": "36373c6c5a4f1a69…/44acd99ced27c444…（前16）",
    "proposal-v02-375-zoom2-cluster.png/.json(QA)": "51bd34435397a017…/4ca0cbd5cd87f8bf…（前16）",
    "claims-20261008-v11.md / gaps-20261008-v08.md / outline-20261008-v06.md": "041fa9fbf178a2a9…/60862497b54bcb71…/2e489c640dc54797…（前16）",
    "主审：longrun xuankong parent-review-20260923-v01/v02 + 20260924-v01": "83c6be18f84ac824…/126bf91efc893e80…/a774b45bcbecaed4…（前16，本轮实读全文）",
    "页面源码基线 miniprogram/miniprogram/pages/route/index.js": "6e011e99…（前16，与2026-09-21记录一致，未改动）"
  },
  "output": {
    "data-expansion/parallel-20260917/visual-eval/xuankong-temple/visual-eval-20261008-v02.md": "99455508d2d1f32dd38c07e275e764bb1499725af9861cea3ca6c209058a2f6c",
    "data-expansion/parallel-20260917/visual-eval/xuankong-temple/verify-xk-v02-20261008.py": "17135cb68c50eb63ee020c352635d64199507bc87eeb293fb66b6dc07a199059"
  },
  "summary": "输入hash全部实算核实（随包sha256-20261008.txt 10项+research checkpoint登记13项均吻合）；四PNG实际查看（390/375默认+zoom2-cluster，780/750宽证实dsf=2）；P1/P2补丁双层difflib核实仅2处注入差异、共享页面源码未动、harness内嵌__LAYOUT__与layout v02逐字节全等；独立复算：投影stopsXy≤0.005吻合、隧道平均质心336.8≈约337m（主审纠错口径落实、bbox-center 366.6m注明不并列）、崖线22.4m、footway中心22.2m、toll_booth/停车场①/寺东厕所/水库/Wikidata/维基条目/崖线质心7项距离断言全吻合、zoom2比例尺85.76/82.76px vs QA 85.8/82.8、四态碰撞（含引线重建+chrome区+视口裁切）复算0碰撞0裁切与QA pairsChecked 28/28/15/15一致、图例maxX1=332.6无溢出、'4站·12章'经outline v06核实12章成立；结论：XK-M001/002/003+VE-XK-01..06全部fixed_pending_parent（VE-XK-02按主审纠错框架关闭并记录本通道原舍入异议被指正），新增VE-XK-07(info，'最近点约12m'实为最近节点12.2m、逐段最近点9.1m)/VE-XK-08(info，引线端点止于文字中心+默认态登临入口注记余量约1px偏紧按真实字宽复测)；route_unverified与微信L4/真机维持未验证，证据层级=提案预览；达父代理复核候选，意见待父代理审定。"
})

# 2) open_findings：VE-XK-01..06 → fixed_pending_parent
fix_notes = {
 "VE-XK-01": "v02文档§3/§4.3已分清'中心约22m／步道最近点约12m'两口径，复算22.2m吻合（visual-eval-20261008-v02 §3）；'最近点'措辞残留精度问题另立VE-XK-07不阻断本条；待父代理复核关闭",
 "VE-XK-02": "按主审20260923-v02纠错框架关闭：本通道原'366.5≠约370'舍入异议经指正不成立，问题本质为同一way1316287390两套质心取法差约30m需统一口径而非强制改337；v02采平均质心336.8≈约337m（复算逐位吻合）、bbox-center 366.6m注明另一算法不并列；待父代理复核关闭",
 "VE-XK-03": "P1补丁compass块scale≤1.02守卫，zoom两态实测左下漂移深色横线已消除（v02四PNG实际查看）；待父代理复核关闭",
 "VE-XK-04": "用户可见措辞改'登临入口（以现场为准）'/'寺下·终点（以现场为准）'（QA pendingAnnotations实录），验证状态词不再进用户标签、留文档层；待父代理复核关闭",
 "VE-XK-05": "QA改dpr=2并附dprNote口径说明（canvas backing scale=CDP deviceScaleFactor=2，PNG=cssW×2），与PNG实测780/750宽一致；待父代理复核关闭",
 "VE-XK-06": "按主审确立的核验标准执行（未变换模型值的零碰撞不算数，须渲染后坐标含引线）：v02 QA以渲染后坐标输出并含引线检查，本通道独立复算（引线重建+chrome区+视口裁切）四态0碰撞0裁切与QA pairsChecked 28/28/15/15一致；待父代理复核关闭",
}
for f in d['open_findings']:
    if f.get('id') in fix_notes:
        f['status'] = 'fixed_pending_parent'
        f['note'] = fix_notes[f['id']]

# 2b) 登记父代理 major 跟踪项 + 新增两条 info
d['open_findings'].extend([
 {"id":"XK-M001","route":"xuankong-temple","severity":"major","status":"fixed_pending_parent","origin":"parent-review-20260923-v02",
  "note":"父代理major（非本通道finding，登记跟踪）：删世界坐标比例尺只留屏定。v02经P1补丁（compass块scale≤1.02守卫）实现：默认态页内指北针+100m比例尺在位，zoom两态仅屏定指北针+50m比例尺唯一一对，漂移横线消除；补丁仅注入harness未落共享源码（difflib核实仅2处差异）；待父代理复核关闭"},
 {"id":"XK-M002","route":"xuankong-temple","severity":"major","status":"fixed_pending_parent","origin":"parent-review-20260923-v02",
  "note":"父代理major（登记跟踪）：图例'站点编号=章节顺序'错（4站12章）+红虚线穿4号盘须删。v02图例改'4站·12章'并经outline-20261008-v06章节表核实12章成立，四态无红虚线、无红终标记；待父代理复核关闭"},
 {"id":"XK-M003","route":"xuankong-temple","severity":"major","status":"fixed_pending_parent","origin":"parent-review-20260923-v02",
  "note":"父代理major（登记跟踪）：待核点移出可导航层+补崖壁关系。v02经P2 filter+pendingStopIndices=[1,3]移出编号层，改灰虚线圈+中性注记'（以现场为准）'，崖壁标注已在图；充分性定夺权在父代理"},
 {"id":"VE-XK-07","route":"xuankong-temple","severity":"info","status":"open",
  "note":"map-data v02三处'（步道）最近点约12m'实为步道最近节点距离（decoded minDistToTemple=12.2m）；逐段最近点（点到线段）复算9.1m，严格几何口径应为9m级。建议措辞改'最近节点约12m'或数值改约9m；验收：口径与节点/逐段算法对应一致"},
 {"id":"VE-XK-08","route":"xuankong-temple","severity":"info","status":"open",
  "note":"四态注记引线端点止于文字中心（晕圈遮盖、均可读，记录备查）；默认态登临入口注记与虚线圈余量按10px/全角字估算约1px偏紧，真实字宽下可能相触。建议接入页面层按真实字宽复测、必要时注记外移2-4px"},
])

# 3) rules_read 补记三份新读主审
d['rules_read']['data-expansion/longrun-20260915/xuankong-temple/parent-review-20260923-v01.md'] = "sha256前16=83c6be18f84ac824（2026-10-08实读，文本域XK-P006/P010-013等）"
d['rules_read']['data-expansion/longrun-20260915/xuankong-temple/parent-review-20260923-v02.md'] = "sha256前16=126bf91efc893e80（2026-10-08实读，地图域XK-M001/002/003+对VE-XK-02/06核验口径的评估纠错）"
d['rules_read']['data-expansion/longrun-20260915/xuankong-temple/parent-review-20260924-v01.md'] = "sha256前16=a774b45bcbecaed4（2026-10-08实读，照片域XK-PH001..004）"

# 4) waiting_inputs 更新三条路线
for w in d['waiting_inputs']:
    if w['route'] == 'xuankong-temple':
        w['need'] = "2026-10-08晚轮：v02地图修订批已评（visual-eval-20261008-v02+复算脚本verify-xk-v02-20261008.py），XK-M001/002/003+VE-XK-01..06全部fixed_pending_parent（VE-XK-02按主审纠错关闭），新增VE-XK-07/08(info)，达父代理复核候选；等父代理审定结论，或v03批落盘按新hash再评；route_unverified与微信L4真机维持外部未验证"
        w['status'] = 'monitoring'
    elif w['route'] == 'datong-city':
        w['need'] = "2026-10-08扫描：v05地图批（overlay-preview-20261008：proposal-v05四态+15特写+harness/capture/sha256清单）在盘但未入writing checkpoint completed_units、无提案文档v05，按v11视为在写草稿不绑定评估；登记（或提案文档v05落盘）后即按新hash全量评：DT-C-MAP-P01不透明盘底+绘制顺序/P02默认态密集简化/P03图例区分已核未核段+VE-CT-01/06为硬核对项"
        w['status'] = 'ready_pending_registration'
    elif w['route'] == 'datong-wall':
        w['need'] = "2026-10-08扫描：overpass-corner-20261008-r2.json（12:35，sha256前16=31ca99a0…）与overpass-corner-20261008-result.json（22:46，695字节）未登记，site-wall转角区全要素扫描进行中（即VE-WA-06建议的补查）；登记后核VE-WA-06（POST+UA通路实测与角区全要素闭合）/VE-WA-07，W-M001处置随重出图按新hash再评"
        w['status'] = 'monitoring'

# 5) next_action
d['next_action'] = "2026-10-08晚轮：完成悬空寺v02地图修订批评估（visual-eval-20261008-v02.md+verify-xk-v02-20261008.py），XK-M001/002/003与VE-XK-01..06全部fixed_pending_parent（VE-XK-02按主审纠错框架关闭并记录原异议被指正），新增VE-XK-07（'最近点约12m'实为最近节点12.2m、逐段9.1m）/VE-XK-08（默认态注记余量约1px偏紧按真实字宽复测）两条info，达父代理复核候选。下一轮：①datong-city v05批一经writing checkpoint登记（或提案文档v05落盘）即按新hash全量评（DT-C-MAP-P01/P02/P03+VE-CT-01/06硬核对项）；②jinci v03批同待登记（JC-M001/M002硬核对项）；③datong-wall转角区全要素扫描结果（overpass-corner-r2/result）登记后核VE-WA-06/07；④xuankong转monitoring等父代理审定。"

out = json.dumps(d, ensure_ascii=False, indent=2) + '\n'
open(P, 'wb').write(out.encode('utf-8'))
print('post:', hashlib.sha256(out.encode('utf-8')).hexdigest())
print('completed_units:', len(d['completed_units']), '| open_findings:', len(d['open_findings']))
