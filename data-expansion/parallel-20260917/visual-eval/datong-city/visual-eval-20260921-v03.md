# visual-eval：datong-city 地图提案 v02（map-proposal-20260921）独立评估 v03

日期：2026-09-21。评估通道：visual-eval（独立图片评估，只评不改）。
评估对象：`parallel-20260917/writing/datong-city/map-proposal-20260921/`（writing 专线承接地图后的修正版）：4 状态图 + 7 张局部放大图 + 侧车 JSON + 两个生成脚本。
针对父代理问题：P026/P027/P028/P029（parent-review-20260917-v11，sha256前16=a1892590210de811）及本通道 v02 意见 VE-CT-03/05/06。
规则截止：narration-guidance-20260917-v11（1fd4560b766df649）、narration-evaluator-20260917-v11（39dba551aaedb85f）。本意见供父代理审定，不构成正式验收，不关闭任何父代理问题。

## 一、输入与绑定 hash（逐一复算；与 sha256-20260921.txt 一致）

| 输入 | sha256 |
|---|---|
| proposal-v02-375-default.png | c1965a384da0eaa3ec851d5750c64a007e164cf8b304f7899cb80dae77437243 |
| proposal-v02-390-default.png | f01e5c594bf25a1a84b179ec1642507b1a61db210db46ebb252975bcedc249fe |
| proposal-v02-375-zoom2-sel2.png | 869d637cff8dafb3d8e4a98dde073608508eb8040fae2bf2075f2b4c4a8ee69f |
| proposal-v02-390-zoom2-sel2.png | 5b11f52e017d6df646694bdb6b5ec90c6bf3491017947df93d2057de6ea4b1a5 |
| _crop-v02-compass-zoom.png | d7cfdc6622a49038ea16fe9e0a9589b37d6ab02a9fd63e2b8e5344607eda8af7 |
| _crop-v02-end-default.png | 3994ab30fe831cfa4184117df073bcbef9401dcb06593f14bcfba58fc4e50ddb |
| _crop-v02-temple-default.png | b7808863ff43a95703aca4a5e91024ddf1b6a6e67b3ead4aa3d8cce481b59ebf |
| _crop-v02-tick0..3.png | c84493f009a02bb36f…/34ad02dfa286ed…/db1eaabe87c1a1…/e42e5ece0babf8…（前16，全四张已查看） |
| proposal-v02-390-default.json | ce4f467e1bc8f604e72ba7a9590fc27d0594432a051ceeb98b05ab94c434766e |
| proposal-v02-390-zoom2-sel2.json | d303cdadc571313d31a3988e83edcfe9a5d68a1dbff29043932cc47c8a26191a |
| proposal-v02-375-zoom2-sel2.json | 2c00f316d0e2869ab427abe5b696c9991b70682dabe8996cee22425ba076cf2a |
| proposal-v02-375-default.json | 6dcd5d9776fcb1ce6370991d0d05f6afcab2cd6062bbe8fc9d36734f734d5d48 |
| overlay-capture-20260921.json | d758dd0760725833abebb211140feec5bf010b5aae9b3e7a0cb891772b630ca0 |
| sha256-20260921.txt | 665ddb8fd9de2d5621fff591f21c9ca46db9f18dfd173642a1db66907869add7 |
| map-overlay-harness-20260921-v02.mjs / map-overlay-shot-20260921-v02.mjs | 85e71978789fa32e…/ad88407493c0b0…（前16，未逐行审脚本） |

底图 geo JSON 与页面 index.js 未变（沿用 v01/v02 已核输入），地理相对方位结论沿用：华严寺西、钟楼东北、九龙壁东、鼓楼转角、善化寺南，与真实地理一致。本批无配套说明文档（writing 目录未新增提案 md），评估以图与 JSON 为准。

## 二、本轮实际覆盖

- 实际查看图片 11/11：四态全图 + compass-zoom/end-default/temple-default/tick0–3 共 7 张局部放大图。
- JSON 解析：390-default、390-zoom、375-zoom 三份全字段（图例 rects、箭头、断口刻度、终点标记、screenFixed、skipped）；375-default JSON 未逐字段解析（对应 PNG 已目检，布局与 390 一致）。
- 未验证（保持）：微信 L4 运行层；现场入口/步道通行；提案接入页面后的真实行为（本批仍为 overlay harness 预览，页面 index.js 未接入）；脚本 .mjs 未逐行审。

## 三、父代理 P026–P029 复核：四条修正全部在图与数据中属实

- **P026（图例①站压叠）→ 已修，图+数据一致**：四态图例行1 现为"① 站点顺序"，符号与四字同一基线、同为文本字形，无压叠；行2"起 开场 / 终 善化寺 / ⊣⊢ 断口＝回返段未绘制，按现场标识"全部清晰。数据：图例 rect 宽度已含符号位（站点顺序 182–252 宽 70、开场 10–60 宽 50、善化寺 76–136 宽 60），符号并入测量排版，不再是 v01 的"文字从符号原点起排"。
- **P027（zoom 指北针/比例尺）→ 已修，比例尺重算正确**：两 zoom 态指北针屏幕固定于右上（screenFixed.compass=true），比例尺在场且 screenFixed.scaleBarPx=48.1（375/390 一致）。复算：默认态 100m=24.04 CSS px（本通道 v01 实测核过），zoom2 应为 48.08≈48.1——精确匹配，确按当前比例重算，不是固定线长。
- **P028（图例审核语言）→ 已修**：行3 现为"底图 © OpenStreetMap contributors · 站点位置约示 · 步行以现场标识为准"，即父代理指定用户口径；rect x1=303<375，两宽均不溢出。
- **P029（断口默认态难读）→ 实质改善，留父代理判定充分性**：刻度改绘为线端帽式小刻度并外移（数据给出 trueX/trueY 与绘制 x/y 两坐标，外移约 4px 可审计）；tick0–3 四张特写显示刻度与编号盘缘分离、不再相贴；图例行2 给出 ⊣⊢ 符号释义；zoom 缺段标签 gap1 放置干净（375/390 同位），gap2 因出视野如实 skipped 不硬放。默认态刻度仍小、需对照图例理解——是否足够由父代理判定，本通道认为已达"可懂"候选。

## 四、本通道 v02 意见的处理情况

- **VE-CT-03（无终点标记）→ 已修**：新增"终"标记于路线终点（善化寺方向街口转角），图例行2 有"终 善化寺"条目；数据 endMarker.displaced=true（真值在 5 号盘锚点、东移 28px 防压盘），处理透明。附带说明：终落位为街口转角而非寺门，与"站点位置约示"口径一致，合理。
- **VE-CT-05（自报距离口径不可复算）→ 已修**：v02 数据直接输出刻度 true/drawn 坐标与 displaced 标志，机器可核，无需目测估计。
- **VE-CT-06（默认态寺内无箭头）→ 未变**：leg1/leg2 箭头仍按"宁缺不压"跳过（skipped 有记录），寺内顺序仅靠编号 1→2→3。维持 v02 意见：若接受现状，文案勿暗示全程有箭头。
- **v02 报告中的"双线反向箭头部分未验证"→ 本轮已验证**：_crop-v02-tick3 可见和阳街平行双线上层去程、下层回程左向箭头，反向可辨。

## 五、新发现问题

- **VE-CT-07（minor，on_site/碰撞）**：zoom 态屏幕固定指北针与"钟楼"标签压叠——_crop-v02-compass-zoom 可见指北针圆下缘压"钟"字顶部（375/390 zoom 均同，指北针固定位相同）。标签仍可读、指北针清晰，属轻微碰撞；建议指北针固定位下移数 px 或把屏幕固定层纳入碰撞检查（当前 harness 只查地图层）。验收：修正后重拍两 zoom 态，指北针与任何标签无相交。
- **VE-CT-08（minor，既有页面层）**：zoom 态"华严寺山门"标签白底框仍压 1 号盘左缘，数字"1"部分被遮、形似"L"（v01 已存在，页面放置器行为，overlay 未改）。与 VE-CT-01/P021 族同源，接入页面层时一并处理。

## 六、沿用未关项（保持 open）

- VE-CT-01 开场/山门标签引线拥挤（页面未改）；VE-CT-04 375 zoom 钟楼标签余量（与 VE-CT-07 同区，一并修正）；VE-WA-01/02/03（datong-wall，本轮不涉及）。
- 硬门槛：route_unverified（入口/通行未现场核实）与微信 L4 未验证，不因本批预览图通过而解除；提案仍非当前页面行为。

## 七、应予保留的做法（keep）

1. 比例尺按 zoom 实际比例重算（48.1px 精确对应 2×24.04），并在数据中暴露 scaleBarMeters/scaleBarPx。
2. 终点标记 displaced=true、刻度 true/drawn 双坐标——所有位移均可机器审计，不写目测估计。
3. gap2 缺段标签出视野即 skipped，不硬放；宁缺不压策略一致。
4. 图例文案按父代理指定用户口径逐字落实，技术定义未混入。
5. 7 张局部放大图主动覆盖刻度、终点、指北针等风险点，便于独立复核。

## 八、结论

P026–P029 四条修正经逐图目检与 JSON 复算全部属实；VE-CT-03/05 已修，VE-CT-06 维持意见；新增 VE-CT-07（zoom 指北针压钟楼标签）、VE-CT-08（zoom 山门标签压 1 号盘，既有）两条 minor。本通道意见：v02 已达到交父代理复核的候选状态，建议父代理重点判定 P029 充分性与 VE-CT-07 处置；route_unverified 与 L4 未验证保持，不以本评估判可发布。仅意见，待父代理审定。
