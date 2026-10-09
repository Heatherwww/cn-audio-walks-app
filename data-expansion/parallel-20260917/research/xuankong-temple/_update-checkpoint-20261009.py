# -*- coding: utf-8 -*-
import json
p = 'data-expansion/parallel-20260917/research/checkpoint.json'
cp = json.load(open(p, encoding='utf-8'))
cp['updated'] = '2026-10-09'
cp['in_progress'] = '无中断草稿'
cp['latest_complete'] = ('开场+11章全部成稿（现行版本 station1 v07／station2 v03／station3 v03／station4 v03／station5 v03）；大纲 outline-20261009-v07；'
 '台账 sources v08/claims v11/gaps v09（2026-10-06 动态票务快照复核：S4仅调预约时段与配额、7日预售期不变 XK-42；两道票+0元票口径 XK-43；郝维和题录 S22 经维普核实、全文受限）；'
 'text-eval 20261008-v02 修订版（pass／指示性95.0／无 major）F010/F011 已定点修订进 station1 v07 与 outline v07（ch03工作过程句式改游客主语、时长说明补含标点口径声明；'
 '字数复算 ch03 423→420、合计 4242→4239 含标点／3680→3677 纯汉字，约17.0分钟不变）；'
 '地图数据层 map-data v03（visual-eval-20261008-v02 两条 info 处置：VE-XK-07 谷底距离三口径分列 9/12/22m、VE-XK-08 提案层证据记录+接入层复测项）；'
 '地图成图提案 v02 四态真实渲染（visual-eval 20261008-v02：XK-M001~003 与 VE-XK-01~06 全部 fixed_pending_parent、四态零碰撞经独立复算、route_unverified 维持、意见=达父代理复核候选）；'
 'text-eval 20261008-v02 修订版复审 pass 已落盘并登记（评估意见不自称验收）；全部待父代理审定')
cp['completed_units'].append({
 "route_id": "xuankong-temple",
 "unit": "visual-eval-20261008-v02-processing-map-data-v03-ve-xk-07-08",
 "date": "2026-10-09",
 "inputs": [
  "data-expansion/parallel-20260917/visual-eval/xuankong-temple/visual-eval-20261008-v02.md#99455508d2d1f32dd38c07e275e764bb1499725af9861cea3ca6c209058a2f6c",
  "data-expansion/parallel-20260917/research/xuankong-temple/map-data-xuankong-20261008-v02.md#0d585e4ed29f1dc55a567c69977f12a4f431068122b59bb65f6ab50107efa222",
  "data-expansion/parallel-20260917/research/xuankong-temple/geo-20260922/overpass-footways-800m.json（way 587459638 全几何 10 节点逐段复算）",
  "data-expansion/parallel-20260917/research/xuankong-temple/map-20260922/overlay-preview-20261008/（harness.html 与四态 QA JSON 抽查）"
 ],
 "outputs": [
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/map-data-xuankong-20261008-v03.md", "sha256": "3dbac0e3cd3ec8b63f2e301de2a5880b5d0a0843f9519d46242c3886b37e85a7"}
 ],
 "status": "done-pending-parent-review",
 "note": ("中断单元恢复登记（续写不重做）：2026-10-08 23:07 checkpoint 落盘后发现 visual-eval-20261008-v02（23:07 写入），前一轮已处置其两条 info 并落盘 map-data v03（23:20）但未及登记即中断。"
  "本轮核验：v03 diff 与 §13 变更记录相符（VE-XK-07 三口径分列：逐段最近点约9m/最近节点约12m/中心约22m，本通道复算 9.1/12.2/22.2m 与评估一致；VE-XK-08 提案层证据记录+接入层复测项入 §10 第5项）；"
  "§13 所述 harness 证据抽查属实（四态 QA pairsChecked 28/28/15/15、collisions 全空；harness.html 使用 10px sans-serif measureText 真实字形与 rectDisc≥2px 阈值，源码确认）。"
  "visual-eval-20261008-v02 结论：XK-M001~003 与 VE-XK-01~06 全部 fixed_pending_parent（VE-XK-02 按主审纠错框架关闭并记录原异议被指正）；route_unverified 维持；微信 L4/真机未验证；意见=提案层处置完成、达父代理复核候选，关闭权在父代理。v02 文件保留不覆盖。")
})
cp['completed_units'].append({
 "route_id": "xuankong-temple",
 "unit": "text-eval-20261008v02-revised-f010-f011-station1v07-outlinev07",
 "date": "2026-10-09",
 "inputs": [
  "data-expansion/parallel-20260917/text-eval/xuankong-temple/xuankong-temple-evaluation-20261008-v02.md（修订版）#ee422ff32a399188ca987c4ce2600bc6a7432da7a1aabf011001d379b0f4f624",
  "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station1-20261008-v06.md#4dd197490a9993faa02fdeb160b9b28faf61acde9980ad6a8c10f30159d8b42f",
  "data-expansion/parallel-20260917/research/xuankong-temple/outline-20261008-v06.md#2e489c640dc54797c55b863a4f4fc06fb7e1dfb424f15d84e02df0b2321dc43c"
 ],
 "outputs": [
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station1-20261009-v07.md", "sha256": "6160651dcb48b08007cbee7f96264ff001e90862782ab743249f5d0d0a401343"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/outline-20261009-v07.md", "sha256": "b75cfee717c277c6b8afb1b6651c7308b84e1dedb1a0537b7b34e54f47a03624"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/_duration-count-20261009.json", "sha256": "092d983e9eed5944afce89715bb63a102685691a1c3de9f0c3b9c873b6075bb0"}
 ],
 "status": "done-pending-parent-review",
 "note": ("text-eval 20261008-v02 文件于 2026-10-08 22:57 被评估方修订（登记 hash eddc4974→现行 ee422ff3）：决策 pass 维持，指示性总分 100→95.0（D/H 降 3 档），新增 minor F010/F011，回归检查 8→10 项，ch03 标 revise；本轮按现行版处理。"
  "F010（minor/tone，ch03 第5段）：'我们没有核实过……要以现场为准'以制作方核查过程为主语进播读（v12 条款范围；评估注明该句经两次主审未要求删除、是否改写由父代理定）——按 v12 通用条款定点改游客主语：'留给您在现场留意。两侧崖壁都可以看一看；……以现场为准'，不确定性/观察邀请/现场边界保留、未新增事实，父代理如倾向原句可回退（v06 保留）。"
  "F011（minor/production，outline 时长说明）：补'字数口径含标点'声明并给纯汉字口径对照。"
  "字数经脚本复算（口径同 v06：剔除来源标记与章节信息）：脚本先在 v06 稿组精确复现登记值 4242/3680 再用于 v07——ch03 423→420（含标点）/365→362（纯汉字），合计 4242→4239/3680→3677，估计 17.0 分钟不变。"
  "station2–5 v03 无 finding 未改；其余台账（claims/sources/gaps）无需变更（本轮无新增/加强断言，仅措辞改写与口径声明）。"
  "修订版评估的 guidance 建议（v12 时长口径模板补'含标点'明示）维持转父代理与规则维护者，本通道不改规则文件。")
})
cp['next_action'] = ('1) 全部已落盘成果待父代理审定：五站稿（station1 v07／station2–5 v03）+大纲v07+台账sources v08/claims v11/gaps v09、地图数据层map-data v03、成图提案v02四态截图；'
 'text-eval 20261008-v02 修订版（pass／指示性95.0，F010/F011 已修）与 visual-eval 20261008-v02（提案层处置完成、达父代理复核候选）均已登记，评估意见不自称验收；'
 '2) F010 处置（ch03 工作过程句式改游客主语）评估注明是否改写由父代理定——父代理可确认或回退（v06 保留）；'
 '3) 纯讲解约17分钟是否扩章（须有新增实质内容与来源）待父代理决定；'
 '4) route_unverified（寺内动线/检票口/可停驻处未核）解除前不制作正式音频、不接入页面；routes.js旧条目接入口径与两处页面提案补丁（P1比例尺缩放门控/P2待核站过滤，含VE-XK-08接入层真实字宽复测）是否并入共享源码，均待父代理接入决策；'
 '5) 动态票务页临近交付前再核（上次快照2026-10-06，text-eval 2026-10-08在线重开S3/S4/S5/S7未见变化）；'
 '6) 郝维和文全文若经机构渠道取得可继续关闭缺口#2（其余缺口均外部阻断）；不为持续运行编造研究或重复评估。')
cp['waiting_inputs'] = [
 '父代理对五站稿（station1 v07／station2–5 v03）+大纲v07的审定（2026-10-09单元：F010处置确认或回退；2026-10-08单元 XK-P006~P013/XK-PH001~004处置复核；text-eval 20261008-v02修订版 pass/指示性95.0 可供参考）',
 '父代理对地图数据层v03与成图提案v02的审定（XK-M001~003/VE-XK-01~08处置复核；visual-eval 20261008-v02：提案层处置完成、达父代理复核候选）',
 '父代理决定：是否扩章（约17分钟纯讲解）、routes.js接入口径、页面提案补丁P1/P2是否并入共享源码（含VE-XK-08接入层真实字宽复测）、guidance时长口径是否补"含标点"明示（text-eval 20261008-v02修订版建议，与jinci通道同类，转规则维护者）',
 '外部核验（本通道远程不可完成）：寺内动线/检票口/可停驻处、XK-22坐标冲突、寺下题刻近行路线、游客中心/摆渡车下车点——需官方导览图或现场核验'
]
cp['parent_review_read'] = ('已读本地点父代理全部版本：parent-review-20260917-v01（6c2db577…，XK-P001~P005＋待验证项）、v02（bbc6819a…，XK-P006~P009）、'
 'parent-review-20260923-v01（83c6be18…，全部12章主审needs_revision：XK-P006/P010/P011/P012/P007反复/P004+P008/P013＋评估反馈）、'
 'parent-review-20260923-v02（126bf91e…，四态地图needs_revision：XK-M001~M003＋对VE-XK-02/06的评估纠错——2026-10-08地图修订单元已处置完，fixed_pending_review）、'
 'parent-review-20260924-v01（a774b45b…，照片与claim复审：XK-PH001~PH004）。'
 '另已读text-eval 20260922-v01（F001~F009已修）、visual-eval 20260922-v01（VE-XK-01~06）。'
 '2026-10-08 已读：text-eval xuankong-temple-evaluation-20261008-v02。'
 '2026-10-09 本轮新读：visual-eval-20261008-v02（99455508…，v02修订批独立评审：XK-M001~003与VE-XK-01~06全部fixed_pending_parent＋新增info VE-XK-07/08——已处置进map-data v03；route_unverified维持；提案预览层、微信L4未验证）；'
 'text-eval 20261008-v02 现行版 ee422ff3（评估方2026-10-08 22:57修订，替代先前登记的 eddc4974：决策pass维持、指示性总分100→95.0、D/H降3档、新增minor F010/F011、回归检查8→10项、ch03标revise）——F010/F011已定点修订进station1 v07/outline v07。'
 '本轮复核：prompt/policy/guidance v15/evaluator v15 规则四件与 parent-review 五件 hash 均无变化（2026-10-09 实算）。其他路线反馈归各自专线，未逐份读取。')
of = cp['open_findings']
of.extend([
 {"id": "VE-XK-07", "chapter": "地图数据层", "issue": "（visual-eval-20261008-v02，info）map-data v02 三处'（步道）最近点约12m'实为最近节点口径（12.2m）；严格逐段最近点（点到线段）复算 9.1m，'最近点'写法高估约3m，不影响方向级结论", "fix": "map-data v03 §3/§4.3/§6/§13 改三口径分列：中心约22m／最近节点约12m／逐段最近点约9m；本通道以 way 587459638 全几何独立复算 9.1/12.2/22.2m 与评估一致", "status": "fixed_pending_review"},
 {"id": "VE-XK-08", "chapter": "地图成图/注记", "issue": "（visual-eval-20261008-v02，info）(a)注记引线端点止于文字中心（晕圈遮盖，四态不影响可读性，记录备查）；(b)默认态登临入口注记与虚线圈余量按10px/全角字估算约1px偏紧，真实字宽下可能相触", "fix": "map-data v03 §13 记录提案层实测证据（Edge真实字形 measureText 10px sans-serif＋rectDisc≥2px 阈值、四态0碰撞含该注记×虚线圈对、双方目检未见相触）；(a)不改动；(b)接入页面层按目标容器真实字宽复测余量、必要时注记外移2–4px，列 §10 第5项随 P1/P2 并入决策一并处理；提案层不因 info 级余项重渲染", "status": "proposal_layer_recorded_integration_recheck_pending"},
 {"id": "F010", "chapter": "ch03", "issue": "（text-eval 20261008-v02修订版，minor/tone）第5段'我们没有核实过……要以现场为准'以制作方核查过程为主语进播读，属v12口播不朗读审稿过程范围；评估注明该句经0917-v01/0923-v01两次主审未要求删除、是否改写由父代理定", "fix": "station1 v07 改游客主语：'今天，这面峡壁上还能不能找到当年的石坎，留给您在现场留意。两侧崖壁都可以看一看；对不对得上游记里的描述，以现场为准。'不确定性/观察邀请/现场边界保留、未新增事实；父代理如倾向原句可回退（v06 保留）。ch03 播读字数 423→420（含标点）", "status": "fixed_pending_review（处置方案待父代理确认，可回退）"},
 {"id": "F011", "chapter": "outline 时长与取舍说明", "issue": "（text-eval 20261008-v02修订版，minor/production）时长口径实际含标点（纯汉字口径3680/约14.7分钟）但稿面方法说明未声明，复核者需反推", "fix": "outline v07 时长说明补'字数口径含标点'声明并给纯汉字口径对照（v07稿组合计 3677 字/约14.7 分钟，两口径结论方向一致）；字数经脚本复算（v06 复现 4242/3680 后用于 v07：合计 4239/3677，约17.0分钟不变）", "status": "fixed_pending_review"}
])
json.dump(cp, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('checkpoint updated, units:', len(cp['completed_units']), 'findings:', len(cp['open_findings']))
