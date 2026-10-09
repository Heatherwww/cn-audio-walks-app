# datong-city 地图提案 v04：visual-eval v04（VE-CT-09）文档更正

日期：2026-09-22。通道：writing（古城专线，承接旧 visual 成果）。
状态：proposal / awaiting_parent_review；VE-CT-09 更正待 visual-eval 按本版新 hash 复看该句。visual-eval v04（对象：v03，hash e7636d51…）结论：VE-CT-07/VE-CT-04 fixed_pending_parent，VE-CT-08 由 eval 撤回（retracted_by_eval）。本文件不是正式验收，不关闭任何父代理问题。

## 1. 本轮输入（hash 逐一复算）

| 输入 | sha256 |
|---|---|
| visual-eval/datong-city/visual-eval-20260921-v03.md | 93ce0fd70958eb3944e21dfd9d7a077c4aa0a8002e036b299b433520cb50bfbf |
| visual-eval/datong-city/visual-eval-20260922-v04.md | 52b9d3eaaac23466fb8705fc54f0537411f48d54c0fd9fcab04095ae6068759c |
| parent-review-20260917-v11.md（沿用） | a1892590210de8119699a17ea6ddca9c9d9549214f569afb81a60075acc9d099 |
| narration-guidance-20260917-v11.md（规则截止） | 1fd4560b766df6490dd8897a623c7fdb4b4ec21453c9777ca19ba2041015fbb3 |
| narration-evaluator-20260917-v11.md（规则截止） | 39dba551aaedb85f9cdee7d02220b882939e495d8da6625fe3fd418afbb238ce |
| v02 harness/shot 脚本（基线，只读另存） | 85e71978789fa32e44980604742e0149175fc591c33700ac8d9fa369132b5eb1 / ad88407493c0b00f823fa7b173511d21dc0ef141e976b2b01d739be9168adc75 |
| v03 提案文档（本版修订对象） | e7636d51408ce6b65d7ee8c3581e02c5f12017240d2dd235fbd1837ba5f779fe |

底图 geo JSON、页面 index.js、routes.js 未变（共享源码只读），与 v02/v03 相同输入。

## 2. visual-eval v03/v04 意见处置

- **VE-CT-07（minor，zoom 态屏定指北针压"钟楼"标签）→ 已修**：
  - 处置采用 eval 建议两法并用：①指北针屏幕固定位改为碰撞搜索——候选位留在顶行先向左步进（0/−40/−80），再向下步进（+22/+44/+66），对页面标签与编号盘的**屏幕坐标**矩形逐一避让；②屏定指北针与比例尺的矩形换算回世界坐标纳入 chromeRects，缺段标签、终标记等 overlay 元素在缩放态也不会再被放到屏定图层下面。
  - 结果（数据）：390-zoom 指北针位移至 (280,30)、375-zoom 至 (265,30)，均 `displaced=true, forced=false`；两态目检与"钟楼"标签无相交（见 `_crop-v03-compass-390-zoom.png` / `_crop-v03-compass-375-zoom.png`）。
  - 连带覆盖 VE-CT-04（375 zoom 钟楼标签余量，同区）。
  - visual-eval v04 核实结论：图像、JSON、像素 diff（7396 px 全部落在指北针/钟楼条带，其余逐像素未变）三层一致，VE-CT-07 与 VE-CT-04 → fixed_pending_parent，处置充分性由父代理判定。
- **VE-CT-08（minor，zoom 态"华严寺山门"白底框压 1 号盘）→ 依 visual-eval v04 撤回更正（retracted_by_eval）**：visual-eval v04 实测推翻其 v03 观察——①v03 390-zoom JSON：1 号盘 (145.46,46.31) r=6，"华严寺山门"标签矩形 y1=37.31，盘顶=40.31，纵向余量 3.0 图坐标 px（≈6 CSS px），无接触；②390/375 两 zoom 原图局部放大：标签白底框下缘与盘缘约 10–12 图像 px（≈5–6 CSS px）间隙；③0916 v01 真实渲染 real-390-zoom2-sel2.png 重看同样无接触、"1"字形完整；④v02↔v03 zoom 像素 diff 证明该区域自 v02 起逐像素未变。"1"形似"L"系小尺寸下字形渲染观感，并非遮挡。v03 文档"图中该压叠仍可见，如实记录"一句与图不符，本版更正；该项不再列入页面层接入待办（eval：页面层接入时按常规 all-pairs 碰撞复测即可，无需专项处置）。
- **VE-CT-09（minor，source：v03 文档 §2"压叠仍可见"声明与图不符）→ 已修（本版）**：按 eval 最小建议更正 VE-CT-08 条目（见上），§6 待判清单同步移出。本次修订仅文档更正：§3/§5 所列全部产物（四态 PNG/JSON、六张局部图、两个 v03 脚本、harness.html、overlay-capture-20260922.json、sha256-20260922.txt）字节未动，hash 沿用 20260922 批，visual-eval 按本版新 hash 复看更正句即可。
- VE-CT-06（寺内无箭头，宁缺不压）维持 v02 处置与 eval 意见：现状接受，文案不暗示全程有箭头（visual-eval v04 维持）。

## 3. 回归核验

- **默认态零变化**：`proposal-v03-390-default.png` / `proposal-v03-375-default.png` 与 v02 对应文件 sha256 **逐字节相同**（f01e5c59… / c1965a38…）；默认态 skipped 清单与 v02 一致（leg1/leg2 箭头与两个缺段短标签均按"宁缺不压"跳过，图例行2常驻解释）。
- **zoom 态除指北针外无变化**：比例尺仍为 100 m = 48.1 px（=默认 24.04×2，重算口径不变）；gap1 标签照常放置、gap2 出视野如实 skipped；箭头 8 枚与 v02 同位。visual-eval v04 独立回归证实：v02→v03 两 zoom PNG 差异仅 7396 像素，bbox 为顶部指北针旧位/新位+钟楼标签条带，画面其余部分（含 1 号盘区域）逐像素未变；JSON 全键 diff 一致。
- 图例条未动：maxX1=332，375/390 均无溢出；行2/行3 文案沿用父代理指定口径。
- 证据作物：`overlay-capture-20260922.json` 记录全部四态 mapView/endMarker/screenFixed/skipped；`_crop-v03-end-default.png`、`_crop-v03-tick0..3.png`（390 默认态断口刻度与终标记回归证据，与 v02 一致）。

## 4. 证据层级与边界（不变）

- 本批为 **proposal 预览**：真实页面渲染（index.js 逐字运行）+ 清晰分离的提案图层，桌面 Chromium 无头静音截图；**不是当前页面行为，不是微信 L4 层**（IDE/真机未验证，外部阻塞保持）。
- 硬门槛保持：**route_unverified**（入口/通行未现场核实）不解除；不新增任何地理/史实断言；未画任何虚构连接。
- P022/P023 页面层不关闭；P026–P029+终点标识维持 fixed_pending_review，由父代理复核。

## 5. 产物清单（sha256 见 overlay-preview-20260922/sha256-20260922.txt；v04 仅文档更正，以下全部沿用 v03 批，字节未动）

- `map-overlay-harness-20260922-v03.mjs`、`map-overlay-shot-20260922-v03.mjs`（本目录另存；v02 文件未动）
- `overlay-preview-20260922/harness.html`
- 四态：`proposal-v03-{390,375}-{default,zoom2-sel2}.png/.json`
- 局部图：`_crop-v03-compass-{390,375}-zoom.png`、`_crop-v03-end-default.png`、`_crop-v03-tick0..3.png`
- `overlay-capture-20260922.json`、`sha256-20260922.txt`

## 6. 待父代理判定

1. VE-CT-07 处置是否充分（指北针位移后的位置是否可接受；visual-eval v04 意见为 fixed_pending_parent）。
2. P029 充分性（v02 起 pending）维持原判待审。
3. 页面层接入（1号/开场引线拥挤、图例条、屏定指北针比例尺、终标记；原列的 VE-CT-08 已经 visual-eval v04 撤回，移出清单）是否授权；授权前共享 miniprogram 源码保持只读。

## 7. 修订记录

- v03（2026-09-22，sha256 e7636d51…）：VE-CT-07 整改版，四态重拍＋逐张目检＋回归核验。
- v04（2026-09-22，本版）：visual-eval v04 的 VE-CT-09 文档更正——VE-CT-08 条目按 eval 实测更正为撤回（retracted_by_eval）、§6 待判清单同步移出、登记 VE-CT-09 处置；地图产物零改动，§5 清单与 overlay-preview-20260922/sha256-20260922.txt 全部沿用，hash 不变。默认态/zoom 态图与 v03 完全相同，无需重拍。
