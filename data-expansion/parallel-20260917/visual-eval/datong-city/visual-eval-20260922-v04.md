# visual-eval：datong-city 地图提案 v03（VE-CT-07 修正版）独立评估 · 2026-09-22 v04

日期：2026-09-22。评估通道：visual-eval（独立图片评估，只评不改）。
性质：**仅意见，待父代理审定**；不构成正式验收，不关闭任何父代理问题。
评估对象：`parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20260922/`（writing 专线针对本通道 VE-CT-07 的修正版）：4 状态图 + 6 张局部图 + 侧车 JSON + 提案文档 + 两个 v03 脚本。
针对：本通道 v03 意见 VE-CT-07（zoom 态屏定指北针压"钟楼"标签）、连带 VE-CT-04；文档 VE-CT-08 处置声明。
规则截止：narration-guidance-20260917-v11（1fd4560b766df649）、narration-evaluator-20260917-v11（39dba551aaedb85f）；父代理截止 datong-city parent-review-20260917-v11（a1892590210de811，无更新）。

## 一、输入与绑定 hash（2026-09-22 逐一复算，与 sha256-20260922.txt 全 17 项一致）

| 输入 | sha256 |
|---|---|
| proposal-v03-390-default.png | f01e5c594bf25a1a84b179ec1642507b1a61db210db46ebb252975bcedc249fe |
| proposal-v03-375-default.png | c1965a384da0eaa3ec851d5750c64a007e164cf8b304f7899cb80dae77437243 |
| proposal-v03-390-zoom2-sel2.png | 16ff67e52d70cae3ffe2c8365651da6933019f7655736b94786b6f0bddc0edcb |
| proposal-v03-375-zoom2-sel2.png | 8aed4f4889889a46926411d0e4f3b1152f620ca91bc0298bf1aaec8dedb9302c |
| _crop-v03-compass-390-zoom.png / _crop-v03-compass-375-zoom.png | fbd2a2365e386603…/2b66d2363b472c87…（前16） |
| _crop-v03-end-default.png / _crop-v03-tick0..3.png | 5374103555ddad4e…/43b7f8361ad57b3c…/3ba8d35167a39b3f…/64ad146a069a2983…/d49f3715d05c14b9…（前16） |
| proposal-v03-390-zoom2-sel2.json | 02baa332c6c6d1b206a4abc3fa2b12f4e09d58abefce28194e0455078a529fc6 |
| proposal-v03-375-zoom2-sel2.json | 716136dac9813557c4cdf997a1aba39c58d7961b38d5d1b31c3069fac2fa0e08 |
| proposal-v03-390-default.json / proposal-v03-375-default.json | 9ebb60e9b8f6d70e…/66d9bd31d0295b1e…（前16） |
| overlay-capture-20260922.json / sha256-20260922.txt / harness.html | cff2a4dea5c77e58…/…（txt 自身内容已与实算核对）/3947d8ef7795d417…（前16） |
| map-ve-ct-07-proposal-20260922-v03.md | e7636d51408ce6b65d7ee8c3581e02c5f12017240d2dd235fbd1837ba5f779fe |
| map-overlay-harness-20260922-v03.mjs / map-overlay-shot-20260922-v03.mjs | 7ed3e3b7e4a2286d…/9beb444b0f4fd2ba…（前16，未逐行审脚本） |

**默认态与 v02 逐字节相同已核实**：v03 两默认态 PNG hash 与 v02 绑定值（f01e5c59…/c1965a38…，见本通道 v03 评估）完全一致——同一批字节，本通道上一轮已逐张目检，本轮不重复查看，引用上一轮结论。

## 二、本轮实际覆盖

- 实际查看图片 8/11：zoom 两态全图、compass-390/375-zoom 两特写、end-default、tick0–3 五张特写中的全部 6 张（end+tick0–3）、另对 390-zoom 的 1 号盘区域做原图局部放大（region x420,y145,150×125）；默认两态全图为 v02 同字节文件（上轮已看）。
- JSON：390-zoom 全字段解析；375-zoom 与 390-zoom 的 screenFixed 核对；v02↔v03 两 zoom JSON 全键 diff；v02↔v03 两 default JSON 的 qa 全键 diff。
- 像素级 diff：PIL 逐像素比对 v02 vs v03 两 zoom PNG（780×616 / 750×616）。
- 未验证（保持）：微信 L4 运行层；现场入口/通行；页面层接入后真实行为（本批仍为 overlay harness 提案预览，index.js 未接入）；.mjs 脚本未逐行审。

## 三、VE-CT-07 修正核实：已修，图、数据、像素三层一致

- **数据**：390-zoom screenFixed.compass=(280,30)、375-zoom=(265,30)，均 displaced=true、forced=false，与提案文档 §2 声明逐字一致；scaleBarPx=48.1（=2×24.04）不变；skipped 仅 gap2 缺段标签（出视野，如实跳过）；图例 maxX1=332 无溢出。
- **图像**：两 zoom 全图 + 两 compass 特写显示指北针圆与"钟楼"标签完全分离——390 态间隙约 32 CSS px（指北针右缘≈295 vs 钟楼左缘≈327），375 态约 40 CSS px；新位置在上方道路空白区，与红色路线、其他标签、编号盘均无接触，未引入新压叠。
- **像素 diff（独立回归）**：v02→v03 两 zoom PNG 差异均为 7396 像素，bbox 分别 (526,26)-(753,93) 与 (496,26)-(723,93)（图像 px），即顶部"指北针旧位/新位+钟楼标签"一条带；**画面其余部分（含 1 号盘区域）逐像素未变**，"zoom 态除指北针外无变化"声明成立。
- **JSON diff（独立回归）**：mapView/8 枚箭头/gapTicks(true/drawn 双坐标)/gapLabels/endMarker(null)/skipped/legend/geoDebug 全部键值 v02↔v03 一致；default 两 JSON 的 qa 块全等（文件 hash 差异仅来自 state 名称/注释）。
- 连带 **VE-CT-04**（375 zoom 钟楼标签余量）：指北针已移出钟楼标签区，同区余量问题解决。
- 结论：VE-CT-07、VE-CT-04 → **fixed_pending_parent**（父代理复核关闭）；处置方式（碰撞搜索+chrome 矩形纳入避让）与效果相符，充分性由父代理判定。

## 四、VE-CT-08 更正：本通道撤回该 finding（实测无压叠）

- 本通道 v03 评估登记 VE-CT-08（"zoom 态'华严寺山门'标签白底框压 1 号盘左缘，'1'形似 L"），依据为当时对 v02 zoom 全图（缩略视图）的目检；writing 提案文档 §2 亦称"v03 图中该压叠仍可见"。
- **本轮实测推翻该观察**：①v03 390-zoom JSON：1 号盘 (145.46,46.31) r=6，"华严寺山门"标签矩形 y1=37.31，盘顶=40.31，**纵向余量 3.0 图坐标 px（≈6 CSS px），无接触**；②390/375 两 zoom 原图局部放大：标签白底框下缘与盘缘有约 10–12 图像 px（≈5–6 CSS px）间隙；③0916 v01 真实渲染 real-390-zoom2-sel2.png 重看：同样无接触、"1"字形完整；④v02↔v03 zoom 像素 diff 证明该区域自 v02 起逐像素未变。
- 结论：缩放态"1"看似"L"系该字形在小尺寸下的渲染观感，并非遮挡；**VE-CT-08 系本通道误读缩略图所致，予以撤回（retracted_by_eval）**。由此带来的记录污染向制作通道致歉；页面层接入时按常规 all-pairs 碰撞复测即可，无需专项处置。
- 另：v01 默认态开场/山门标签引线拥挤（VE-CT-01）是不同区域（默认态、引线与标签间），不受本撤回影响，保持 open。

## 五、新发现 VE-CT-09（minor，source）

- **问题**：writing 提案文档 §2 称"v03 图中该压叠仍可见，如实记录"——与实测不符（见第四节三层证据），把一个不存在的压叠继续列入待办（"随页面层接入授权一并处理"）。
- **影响**：文档声明须与图一致（P024 同类纪律）； phantom finding 会占用页面层接入时的处置清单。
- **最小建议**：修订文档该句为"经复测 v03 图中 1 号盘与山门标签无接触（标签矩形与盘缘余量≈6 CSS px），VE-CT-08 依 visual-eval 更正关闭"；如制作通道另有证据请附图定位。
- **验收**：文档修订版新 hash，本通道复看该句。

## 六、维持项（不变）

- VE-CT-06（info，默认态寺内 leg1/leg2 无箭头，宁缺不压）：v03 维持，skipped 清单一致；若接受现状文案勿暗示全程有箭头。
- P029 充分性（断口刻度默认态大小）：v02 起 pending 父代理判定，本通道维持上一轮"已达可懂候选"意见；本轮 tick0–3 特写与 v02 同字节内容一致，无新输入。
- route_unverified（入口/通行未现场核实）与微信 L4 未验证：不因本批预览通过而解除；本批仍为提案预览，非当前页面行为。

## 七、应予保留的做法（keep）

1. 修正只动目标元素：像素 diff 7396 px 全部落在指北针/钟楼条带，其余逐像素未变——定点修订的教科书式证据。
2. 屏定图元纳入碰撞搜索并暴露 displaced/forced 标志与坐标，机器可审计（延续 v02 true/drawn 双坐标纪律）。
3. 默认态零回归以同字节文件交付，hash 即证据，评估零成本核对。
4. 对未修项（VE-CT-08、页面层）如实声明不动共享源码，不夹带改动。

## 八、结论（200字内）

VE-CT-07 修正经图、JSON、像素 diff 三层核实成立，连带 VE-CT-04 解决，均 fixed_pending_parent；回归声明（默认同字节、zoom 仅指北针变动）全部属实。VE-CT-08 经实测推翻，本通道撤回并致歉；新增 VE-CT-09（文档"压叠仍可见"与图不符，minor）。VE-CT-06 维持；P029 充分性待父代理；route_unverified 与 L4 未验证保持。本通道意见：v03 提案可交父代理复核，不自称验收、不支持接入或发布。
