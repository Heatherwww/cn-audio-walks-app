# datong-city 地图提案 v05：父代理 20260923-v02 地图意见（DT-C-MAP-P01/P02/P03）整改

日期：2026-10-08。通道：writing（古城专线，承接旧 visual 成果）。
状态：proposal / awaiting_parent_review；待 visual-eval 按本版新 hash 独立评估。本文件不是正式验收，不关闭任何父代理问题。
前置结论登记：visual-eval-20261006-v05（对象：提案文档 v04，hash 6dc8e3cb…）确认 VE-CT-09 更正成立（建议 fixed_pending_parent），并把父代理 20260923-v02 地图段三条新要求登记为 DT-C-MAP-P01/P02/P03；text-eval-20261008-v03（对象：文稿 v08）的 F010–F017 与 DT-C-P030–P037 一一对应，文稿侧已在 v09（hash 30b9fb6d…）全部定点处置，本单元无文稿改动。

## 1. 本轮输入（hash 逐一复算）

| 输入 | sha256 |
|---|---|
| parent-review-20260923-v01.md | fa77d4321f25b849d1a6086446ad7e07f20461cc26a220a4651bad5128b9162b |
| parent-review-20260923-v02.md（地图段，本版整改对象） | 3e00d3e4762da3dcf5d6e8525c6cc04aa3a352b09b0e6f50de59d072f0d6c07d |
| visual-eval/datong-city/visual-eval-20261006-v05.md | 556189439eb16f62b1d71985c1f1e767ff939041e86cec1fb1957cdd1695d583 |
| text-eval/datong-city/datong-city-evaluation-20261008-v03.md（知悉，文稿域） | 654c1e53f0c3d3b3788144e2a7a1c5e7c890d26718109bc76371ac194ae192a0 |
| v04 提案文档（基线） | 6dc8e3cb16a19c9c3f79e002e8f72d2e9b7cc1d8422a01d3eeb2065282e46ebf |
| v03 harness/shot 脚本（基线，只读未动） | 7ed3e3b7e4a2286d606541e98511bc6279bc55e9a537cc7d0f330f717aeaa4ee / 9beb444b0f4fd2bac1a4ea37946a627a1d1328c567aea2f08ac071bf34bf2a4d |
| route-layout-proposal-20260916.json（原 layout，只读） | 1cc59532bc10791ec479d6055d7143b02f31cc98482f85834248c6d7a3f7cee9 |
| datong-city-geo-20260916.json（底图，只读） | fea94a7db1cb83f75921c5fb7fe284ca3a699bc1d82c5c77b09b5f079b51d4d3 |
| miniprogram/pages/route/index.js（共享源码，只读，未变） | 6e011e99efb5338e6fb5acb9d8be13eaa1e64770161cee2ac311ae947f0a3639 |
| miniprogram/data/routes.js（共享源码，只读，未变） | 4447377c239ef9b2d9c8a12e14e0b949f13d2d2efb7616e023dcf3175675befe |

规则截止：narration-guidance-20260924-v15（2d4b8ec7…）、narration-evaluator-20260924-v15（ba0aac90…），本轮已实读（内嵌于 parallel-writing-prompt.txt 727 行全量重读）。

## 2. DT-C-MAP-P01/P02/P03 处置

### P01（编号盘加不透明盘底并检查绘制顺序；"不要把可读性问题完全归因于字形"）

- 问题实测（v03 390 默认态 JSON 复核）：overlay 断口刻度 gap1/a 距 3 号盘心 6.6px、gap2/a 距 4 号盘心 3.8px，均小于盘半径 rOuter=12——v03 两枚刻度确实画在位移后的盘内；1 号盘"1 像 L"除字形状外，还有选中盘 r13–r16.5 环形带透明、页面"开场"标签引线与 leg 线从环带透出的因素。父代理指正成立：可读性不能只归因字形。
- 处置一（绘制顺序+不透明盘底）：overlay 在全部地图空间元素之后，按页面 geoDebug 原位置逐个重绘编号盘——先以 rOuter 为半径铺**不透明白底**（盖住环带与任何先绘入盘内的线条），再按页面符号规格复原选中环/盘体/数字（页面规格见 index.js:543–573 与 geoDebug 常量；选中盘 R_SEL=13、环 R_RING=16.5）。四态各 6 盘（起/1/2/3/4/5）全部重绘并记入 `discRepaint` 机器可审计。
- 处置二（刻度避让）：断口刻度从"首段直线回拉 4px"改为**沿所在 leg 折线行走**的回拉阶梯 4→32px，刻度垂直于行走点局部切线；落点矩形与任一编盘矩形相交则逐级回拉，仍相交按"宁缺不压"跳过并记 `skipped`，图例行2常驻"断口＝回返段未绘制"解释。结果：四态仅 gap2/b（pull=4，距 4 号盘约 27px）放置；gap1 a/b 与 gap2/a 在四态全部跳过（diag-tick-walk-20261008.mjs 只读诊断逐梯级记录碰撞对象，证实跳过合理）。
- 目检证据：`_crop-v05-disc1-{390,375}-default.png`（"1"数字完整、环带无透出细线）、`_crop-v05-disc3-*`（盘内无杂线，寺内虚线段在盘外通过）、`_crop-v05-disc4-*`（盘内无杂线，gap2/b 刻度在盘外）。

### P02（默认态起点/开场/华严寺山门密集，仍需简化）

- 处置（仅默认态提案预览）：遮盖页面"开场"文字标签及其引线——"起"符号盘保留，图例行3"起 开场"已承载该含义；遮盖区以页面自身背景渐变回补，涉及的道路线按页面原样式（#b0a89a/0.9）逐条回补（`simplification.roadsRestored=1`）。zoom 态保持页面原样（"开场"标签照常显示）。
- 目检证据：`_crop-v05-cluster-{390,375}-default.png`——起点/开场/山门密集区在默认态只剩"起"盘与 1 号盘，无文字标签堆叠，道路线连续无白洞。
- 边界：此为页面层简化提案的预览演示；VE-CT-01（开场/山门引线拥挤）维持 open，页面接入仍需父代理明确授权，共享 miniprogram 源码本轮只读未动。

### P03（图例区分已核可走段与未核参考；未核连接不得用相同实线）

- 派生 layout 副本（`route-layout-derived-20261008-v05.json`）：原 4 条 routeLegs 按连通证据层级拆分为 routeLegs=[leg3,leg4]（街道段：OSM 共节点连通链在册，含已测绘人行横道/人行道链）与 referenceLegs=[leg1,leg2]（寺内段：仅 OSM 寺内步道几何，leg1 起点锚距例外在册，均未现场核验）。**几何逐点未改**（机器核验：四段与原件 JSON 逐字节相等；features 其余键、geoFit、stopsXy 均一致；原 route-layout-proposal-20260916.json hash 复算未变）。
- 绘制：页面只画街道段实线（2.6 实芯）；寺内参考段由 overlay 以页面自身 connector 惯用语绘制（casing rgba(255,252,244,0.85)/4.8 + 红芯 #a83d31 1.6 + setLineDash([4,4])，与 index.js:560–573 joinLegIndex 样式逐项一致），不再与街道段共用相同实线。
- 图例（高度 58→74，四行）：行1"街道段"实线样符／行走方向／站点顺序；行2"寺内参考段·按现场标识"虚线样符／"断口＝回返段未绘制"；行3"起 开场／终 善化寺"；行4 OSM 署名＋"站点位置约示 · 步行以现场标识为准"。**不用"已核"字样**：route_unverified 未解除，全部四段均无现场核验，图面区分依据仅为连通证据层级。
- 目检证据：四态整图＋`_crop-v05-temple-legs-390-zoom.png`（寺内段红虚线与街道段实线一眼可辨）、`_crop-v05-legend-{390,375}-default.png`（四行无碰撞无溢出，legendMaxX1=303.1，rowOverflow=false）。

## 3. 回归核验

- **VE-CT-07 不回退**：两 zoom 态屏定指北针维持碰撞搜索位（390:(280,30)、375:(265,30)，displaced=true、forced=false），`_crop-v05-compass-{390,375}-zoom.png` 目检与"钟楼"标签无相交；比例尺仍 100m=48.1px（重算口径不变）。
- **终标记**：390 默认态位移 28px＋虚线引线（坐标与 v03 一致），`_crop-v05-end-default.png` 目检与 5 号盘、"善化寺"标签无碰撞；zoom 态按视区跳过（同 v03 口径）。
- **箭头**：默认态 6 枚（leg1/leg2 frac0.55 两枚宁缺不压跳过，与 v03 相同）、zoom 态 8 枚与 v03 同位。
- **缺段短标签**：默认态两枚仍碰撞搜索未放置（宁缺不压，图例行2常驻解释）；zoom 态 gap1 标签照常 1 枚、gap2 出视野 skipped——与 v03 口径一致。
- **几何/输入零改动**：原 layout、geo JSON、index.js、routes.js hash 复算全部未变；派生副本仅分组不改动点。
- **产物清单自洽**：`sha256sum -c sha256-20261008.txt` 27 项全部 OK。
- **v03↔v05 差异边界**：图例条加高（58→74）致整图高度变化，不做整图像素 diff；差异按元素级核验如上（盘体重绘、默认态"开场"遮盖、寺内段虚线化、图例四行为全部有意改动点；其余元素坐标与 v03 逐项一致）。
- **诊断件**：`diag-tick-walk-20261008.mjs`（只读，不写文件）记录四态×两断口×各侧在 4→48px 梯级下的碰撞对象，佐证 gap1 各侧与 gap2/a 跳过属必然而非缺陷。

## 4. 证据层级与边界（不变）

- 本批为 **proposal 预览**：真实页面渲染（index.js 逐字运行）＋清晰分离的提案图层，桌面 Chromium 无头静音截图；**不是当前页面行为，不是微信 L4 层**（IDE/真机未验证，外部阻塞保持）。
- 硬门槛保持：**route_unverified**（入口/通行未现场核实）不解除；不新增任何地理/史实断言；未画任何虚构连接（几何逐点沿用）。
- P022/P023 页面层不关闭；P026–P029+终点标识维持 fixed_pending_review；VE-CT-01 维持 open（关联 P02）；VE-CT-06 维持；VE-CT-07/04 fixed_pending_parent；VE-CT-08 retracted_by_eval（父代理已接受撤回，可读性归因按 P01 补正）；VE-CT-09 经 visual-eval v05 核实更正成立。均由父代理复核关闭。

## 5. 产物清单（sha256 见 overlay-preview-20261008/sha256-20261008.txt，27 项）

- `map-overlay-harness-20261008-v05.mjs`（fc07bfad…）、`map-overlay-shot-20261008-v05.mjs`（eff0b1f7…）、`diag-tick-walk-20261008.mjs`（c3b79c3b…，只读诊断）（本目录另存；v02/v03 文件未动）
- `overlay-preview-20261008/harness.html`、`route-layout-derived-20261008-v05.json`
- 四态：`proposal-v05-{390,375}-{default,zoom2-sel2}.png/.json`
- 局部图 16 张：`_crop-v05-disc{1,3,4}-{390,375}-default.png`、`_crop-v05-cluster-{390,375}-default.png`、`_crop-v05-legend-{390,375}-default.png`、`_crop-v05-temple-legs-390-zoom.png`、`_crop-v05-legend-390-zoom.png`、`_crop-v05-compass-{390,375}-zoom.png`、`_crop-v05-end-default.png`、`_crop-v05-tick0.png`
- `overlay-capture-20261008.json`、`sha256-20261008.txt`

## 6. 待父代理判定

1. DT-C-MAP-P01 处置是否充分（不透明盘底+末位重绘+刻度避让/跳过；父代理"不要完全归因字形"已落实为实测+双层修复）。
2. DT-C-MAP-P02 默认态遮盖"开场"标签的简化是否可接受（zoom 态不动；VE-CT-01 关联）。
3. DT-C-MAP-P03 街道段/寺内参考段的图面区分与图例措辞（"寺内参考段·按现场标识"，不用"已核"）是否可接受。
4. 页面层接入（不透明盘底+绘制顺序、默认态"开场"标签简化、虚线参考段与图例条、屏定指北针比例尺、终标记、1号/开场引线拥挤）是否授权；授权前共享 miniprogram 源码保持只读。
5. P029 充分性维持原判待审；route_unverified 与 L4 微信层未验证不解除。

## 7. 修订记录

- v03（2026-09-22，e7636d51…）：VE-CT-07 整改版。
- v04（2026-09-22，6dc8e3cb…）：VE-CT-09 文档更正，产物零改动；visual-eval v05（2026-10-06）核实更正成立。
- v05（2026-10-08，本版）：父代理 20260923-v02 地图意见 DT-C-MAP-P01/P02/P03 整改——不透明盘底+末位重绘、刻度折线行走避让阶梯、默认态"开场"标签遮盖+道路回补、街道/寺内参考段拆分与虚线化、图例四行；四态重拍＋16 张局部图逐张目检＋元素级回归核验；几何与原 layout 逐点一致，共享源码与旧版本未动。
