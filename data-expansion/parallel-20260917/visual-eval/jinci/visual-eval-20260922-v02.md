# 晋祠地图成图提案 v01（map-render-v01，overlay-preview-20260922 四态）独立视觉评估 v02

- 评估通道：visual-eval（独立评估，只评不改）
- 评估日期：2026-09-22
- 决策：**revise（minor 修订级）——四态渲染（375/390 × default/zoom2-cluster）经逐图目检与 QA/布局数据独立复算全部属实：投影逐位吻合、K1 叠标自报值精确、v01→v02 窗口修正定量成立、比例尺与终标记位移复算吻合、routeLegs=[] 诚实空载、无裁切无新压叠。3 条文档披露类修订（VE-JC-06/07/08，均 minor/info）+2 条口径 info（VE-JC-09/10）建议吸收后，本单元达父代理复核候选；不自称验收。** 本意见待父代理审定。
- 核验边界：渲染层证据（四 PNG 目检含两处裁剪放大）+ 四态 QA JSON/布局 JSON/capture 独立复算 + harness 源码核对；未改任何输入文件。K1（开场×晋祠胜境标签叠放）site-jinci 已自报并提交父代理定夺，本通道仅独立确认其测量准确，不重复立项、不代定夺。

## 1. 输入绑定（sha256 实算）

| 输入 | sha256 |
| --- | --- |
| site-jinci/jinci/map-20260922/map-proposal-jinci-20260922-v01.md | 34d8260f21ceba06ad30a52c2abad96b3386eabae0fa79789e90fbf38ee04c40 |
| map-20260922/route-layout-proposal-jinci-20260922-v01.json | 47b4d6df17655eb3dc1457c05d9daebe52fb7249107123027043826807af8647 |
| map-20260922/route-layout-proposal-jinci-20260922-v02.json | e3e745894ccf53eddc9335d7ae37ca1e548b98f3f83e352dbd3254cf53d8aec8 |
| map-20260922/build-layout-20260922-v01.py | 86883450ec85a1a73d132b5c841b471079d861a507a6b1480f0d6f99f69635f2 |
| map-20260922/map-harness-jinci-20260922-v01.mjs | f5001ac1a71e1bac01e5e95b69d66945584fe706b92f99bf2944cc0911c2b757 |
| map-20260922/map-shot-jinci-20260922-v01.mjs | 6adbf6c862a73c4a54be5a8f9efef36cc1b496bd8ec5cad29f35cac5abbd77e7 |
| map-20260922/map-shot-jinci-20260922-v02.mjs | ba32fc2b78e2e5a1d749a0310a59564325cb949636cb68f78390530893d48cc7 |
| overlay-preview-20260922/harness.html | a2b7906a16cfeab790ac15a80b9bf26a1073a5ad9ad645e3fe2091000762d307 |
| overlay-preview-20260922/overlay-capture-20260922.json | d156f8347e86571c0f69625989a14cde6835126e07116b39b9b4db128dd036c4 |
| overlay-preview-20260922/sha256-20260922.txt | 3164bf9d44729517b649a8821f111d9abc3ae35be054d6df14ebd071c290f88d |
| overlay-preview-20260922/proposal-v02-390-default.png | 7332733eb6d8fa6220214ac18faf8e0ae7e8e0004708bb8b37fea8e6ca551e1d |
| overlay-preview-20260922/proposal-v02-375-default.png | 8a5aa2f3d5a5dfb28e65a2aac0582f3c9e34b682a4cbc9221410d489456387e6 |
| overlay-preview-20260922/proposal-v02-390-zoom2-cluster.png | 0e3ebef3db86e1713c33c8cd35ee9c04f2dfaa1b24f6bdc0eb2d28149dcb253c |
| overlay-preview-20260922/proposal-v02-375-zoom2-cluster.png | e1d40810f5a857e7d152d56476232868b5b5d693ebdb3c849e78467b4bc3fb32 |
| overlay-preview-20260922/proposal-v02-390-default.json | cf92286c6091a64274f8890ea0f7480d36980a32bb65c7e9914048213e416119 |
| overlay-preview-20260922/proposal-v02-375-default.json | edbf3f2098b23dc2aab52b1dcfb335f41b2f5287120824278300791898b33daf |
| overlay-preview-20260922/proposal-v02-390-zoom2-cluster.json | 37af95153e5a099af1e2cbd3b9760dc6d720a0556e5633b1d77ba125094e6bfa |
| overlay-preview-20260922/proposal-v02-375-zoom2-cluster.json | 101b60d6de6f82a23ba8a5acbf4e898980366c7e45c69aba777f4f9a307d6f16 |
| 基线对照（v01 已评，未成图输入）：map-data-jinci-20260922-v01.md / jinci-geo-20260922-v01.json | 538293a8…（前16）/ 5bd00018…（前16） |
| 规则：narration-guidance-20260917-v11.md / narration-evaluator-20260917-v11.md | 1fd4560b…/39dba551…（前16，本轮复核未变） |
| 主审：jinci/parent-review-20260917-v01.md / v02.md | 69b06f80…/19769f11…（前16，本轮复核未变，无更新版） |

说明：以上 18 项产物 hash 与 overlay-preview-20260922/sha256-20260922.txt 及 site-jinci checkpoint 自报值逐项一致（本通道实算）；本单元输入未曾评过（hash 去重检查通过）。2026-09-22 16:23 site-jinci 新落 map-data-jinci-20260922-v02.md（3ab40a45…，纯勘误吸收 VE-JC-01..04、几何不变，晚于本单元全部渲染输入 13:47），不属本单元输入，已登记为下一评估单元。

## 2. 实际覆盖

- 四态 PNG 逐张 ReadMediaFile 目检：390/375 × default/zoom2-cluster；另对 K1 叠标区与 zoom 簇区做两处裁剪放大复核。
- 四态 QA JSON 全字段核对 + 独立复算：标签矩形交集、盘心距、画布变换双向线性拟合、投影逐位重算、比例尺像素链。
- layout v01↔v02 diff（bbox/scale/geoFit/stopsXy/features 逐键）；capture JSON 两态（终标记位移、screenFixed、skipped、dsf）。
- harness.html 源码核对（__PAGESRC__ 页面渲染逻辑与叠层逻辑的指北针/比例尺归属、intro 放置逻辑）。
- 未覆盖：微信 IDE/小程序真实容器 L4 渲染（site-jinci 已声明 pending，本通道同样未验证）；页面层接入后的生产截图（接入权在父代理）；OSM 要素与真实现状一致性（v01 数据层已述，远程不可核部分维持待核）。

## 3. 独立复算结果（全部自算，非转述）

### 3.1 K1 叠标（开场×晋祠胜境）：自报值精确，两标签均可读
390-default QA 矩形独立求交：开场 [299.79,158.48]~[325.79,174.48] × 晋祠胜境 [288.79,151.98]~[336.79,167.98]，交集恰 26.0×9.5 CSS px，与提案自报值一致。该区域裁剪放大目检：两标签字形均完整可读（横向错位排列，纵向条带重叠）。K1 的处置定夺权在父代理；本通道确认其测量准确、无扩大无缩小。

### 3.2 disc4×5 碰撞告警：确认系误报
献殿—鱼沼飞梁圆心距复算 30.35 CSS px > 两盘 rOuter 之和 24（AABB 层面仅 0.07 px 接触），提案判定为误报成立。簇间距：献殿—鱼沼 31.5 px、鱼沼—圣母殿 30.35 px，均 ≥30 px 自设阈值。

### 3.3 v01→v02 布局窗口修正：定量属实
layout 两版逐键 diff：bbox lat_min 37.70725→37.70745、geoFit Y range 137.0→123.1、scale 1.8248→2.0309；v01 簇距 27.3/28.3 px（<30 触发修正）复算成立；两版 stopsXy 完全相同、仅 features/窗口不同——修正只动视野不动点位，属实。

### 3.4 投影逐位吻合
stopsXy 与已验证数据层锚点（v01 单元 12/12 吻合过的 OSM 坐标）经声明投影链独立重算：equirectangular @ lat0=37.7081653, lon0=112.4349977，lat 111195 m/deg、lon 87970.4 m/deg，layout=m×0.625，y 南正——抽验 stop1/2/3/6 逐位精确吻合。

### 3.5 画布变换与比例尺
stop2–stop6 双方向线性拟合 sx=sy=2.031 CSS px/layout-unit（390 态 x 向 pad 16.9、y 向截距 143.99），缩放各向同性成立。比例尺链：1.2695 CSS px/m（default）→ zoom2 2.539 px/m → 50 m=126.97 px，与自报 126.9 吻合。375 态相对 390 态仅 x 向 −7.5 px 平移，无缩放差异。

### 3.6 终标记位移与引线
capture 两态：默认态「终」标记绘制位与投影真位相差 28 CSS px（绘 101.05/真 73.05），zoom 态 14 px；PNG 目检虚线引线在场、指向真位。位移方向与量级均属实（披露口径见 VE-JC-08）。

### 3.7 图例、溢出与空载纪律
图例 5 项用户口径（编号顺序/起/终/区域/步行以现场为准），文案经 v11 图规核查无验证状态泄漏；图例 maxX1=321.1<371 无溢出，三行四图完整。routeLegs=[] 四态诚实空载（route_unverified 路线的正确形态），图中无任何站点间实线/步行连线；skipped=[] 四态。

### 3.8 设备像素与 PNG 尺寸
PNG 实际尺寸 780/750×616 = cssW(390/375)×2 × (250+58)×2，证实 deviceScaleFactor=2 声明属实（qa.dpr 字段口径见 VE-JC-09）。

### 3.9 zoom 态视口与标签
zoom2-cluster 态可见 6 标签：献殿/鱼沼飞梁/圣母殿/难老泉+周柏（卧龙柏）/八角莲池（zoomOnly 标签按声明仅在 zoom 态出现）；入口/开场/水镜台盘渲染坐标经复算确在视口外（非漏画）。四图目检（含簇区裁剪放大）：无裁切、无新压叠；地理相对方位与真实晋祠布局一致（中轴东→西、难老泉/水母楼在圣母殿西南——与 v01 数据层 §3.5 结论互证）。

## 4. 诚实性与规则合规检查（v11 图规、P016–P020、JC-P001/P008）

- route_unverified 形态正确：routeLegs=[]、无步行连线、图例含「步行以现场为准」用户提示——JC-P001（内容顺序≠通行承诺）在渲染层保持。
- approx/未核实纪律：未把任何锚点标 precise；八角莲池 zoomOnly 标签有来源分级；晋祠胜境牌坊标签在场（OSM 无要素≠不存在的处置与数据层一致）。
- 证据层级标注正确：四图及文档均标明「提案预览/overlay」，未冒充生产截图或 L4 验证；微信 IDE 层 pending 如实声明。
- 图例用户口径、验证状态留审核区（VE-SL-04 同类意见已被吸收）。
- G1–G6 无触发：未发现虚构坐标、虚构要素、把示意当验证、把预览当生产等情形。

## 5. Findings（新增，均不阻断渲染证据本身成立；前两条建议提案文档补记后交父代理复核）

| ID | 严重度 | 类型 | 位置 | 问题与证据 | 最小修订与验收 |
| --- | --- | --- | --- | --- | --- |
| VE-JC-06 | minor | 披露缺口 | 提案 §6 vs QA/capture | 开场（起）与第 1 站两盘共用东入口锚点，绘制时垂直拉开 ±15.76 CSS px（QA：intro y=192.48、stop1 y=223.98，投影真位 y=208.24；其余 5 盘双向 2.031 拟合一致无位移）。§6 只披露 K1 与终标记两处位移，未披露该共点分离。源码侧：harness.html __PAGESRC__ 内有 intro 偏移放置逻辑（[first+(−dy/len)*70, first+(dx/len)*70] 模型单位），但与观测到的纯垂直 31.5 px 分裂对不上，机制本通道未完全定位 | §6 按终标记同口径补记该位移（displaced=true + true/drawn 双坐标）；验收：提案新 hash 后核对 §6 文本与 QA 坐标一致 |
| VE-JC-07 | minor | 文档口径 | 提案 §3 表 vs §5/四 PNG | §3 表称默认态「屏定指北针/比例尺：无（未缩放不显示）」，与 §5 目检及四张 PNG 实际矛盾（默认态有指北针+100 m 比例尺）。根因已查实：叠层仅在 mv.scale>1.05 画 screenFixed（harness.html 行 93–94），默认态指北针/比例尺由页面代码 renderGeoLayoutMap 无条件自绘；capture 的 screenFixed=null 仅指叠层。渲染正确，属文档口径问题 | §3 表改为「默认态：页面自绘指北针+100 m 比例尺；叠层屏定件仅 zoom 态」；验收：文档新 hash 后语句与 capture 字段口径一致 |
| VE-JC-08 | info | 披露口径 | 提案 §6 | 「终标记东移约 14 px」只覆盖 zoom 态；capture 两态数据为默认 28/zoom 14 CSS px | §6 改「默认 28/zoom 14」；验收：文档与 capture 两态值一致 |
| VE-JC-09 | info | 字段口径 | 四态 QA JSON | qa.dpr=3 与 dsf=2 声明不一致；PNG 尺寸（780/750×616=cssW×2×(250+58)×2）证实实际 dsf=2，dpr 字段疑为另一口径（如页面 devicePixelRatio 探测值） | 提案或 QA 注明 dpr 字段口径；验收：字段含义有文可循 |
| VE-JC-10 | info | 计数口径 | 提案 §3 表 zoom 行 | zoom 态 QA discs=7 为模型计数（含视口外 3 盘：入口/开场/水镜台，渲染坐标复算出界），非可见计数（可见 4 盘+终标记），§3 表未区分易误读 | §3 表注明「模型 7 盘/可见 4 盘」；验收：文档新 hash 后口径行存在 |

K1 本身（开场×晋祠胜境 26.0×9.5 px 叠放、两标签均可读）：site-jinci 已自报并提交父代理定夺，本通道确认测量准确，不重复立项。

## 6. 硬门槛与状态维持

- **route_unverified：维持**（渲染层形态正确，见 §4；路线步行层真实证据状态未变）。
- **微信 IDE/小程序真实容器 L4 渲染：未验证**——site-jinci 已声明 pending，本通道同样未验证；四态图为 390/375 宽提案预览，不等于 250 px 真实容器。
- **页面层接入：未授权**——接入与生产截图复核权在父代理；接入后需按新 hash 重评。
- 评估绑定：输入 hash 见 §1；规则/主审截止版本 = guidance/evaluator v11 + jinci parent-review v01/v02（2026-09-17，当前最新）。

## 7. 给父代理与 site-jinci 的意见

1. 四态渲染证据（投影/几何/比例尺/位移/空载纪律）经独立复算与目检全部成立；K1 叠标自报值精确，其「均可读」本通道复核成立，处置定夺权在父代理。
2. 建议提案文档吸收 VE-JC-06/07/08（补记开场/1 号盘共点分离位移、修正 §3 表默认态指北针口径、终标记位移写两态值），VE-JC-09/10 顺带注明；均为文字口径类，不需重出图。吸收后本单元达父代理复核候选。
3. 父代理若裁定 K1 需改（如标签错位/引线方案），按新 hash 出图后本通道复评；若裁定维持，本通道无追加意见。
4. site-jinci 16:23 新落 map-data-jinci-20260922-v02.md（纯勘误吸收 VE-JC-01..04，几何不变，明确不影响成图），本通道登记为下一评估单元（勘误行逐条对账），本单元输入不受其影响。
5. 本评估为独立意见，待父代理审定；同 hash 不重复评估，新 hash（提案 v02、K1 修订图、data v02、L4 截图）再评。
