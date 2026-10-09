# datong-city 地图提案 v03：visual-eval v03（VE-CT-07）整改

日期：2026-09-22。通道：writing（古城专线，承接旧 visual 成果）。
状态：proposal / awaiting_parent_review；待 visual-eval 按新 hash 独立评估。本文件不是正式验收，不关闭任何父代理问题。

## 1. 本轮输入（hash 逐一复算）

| 输入 | sha256 |
|---|---|
| visual-eval/datong-city/visual-eval-20260921-v03.md | 93ce0fd70958eb3944e21dfd9d7a077c4aa0a8002e036b299b433520cb50bfbf |
| parent-review-20260917-v11.md（沿用） | a1892590210de8119699a17ea6ddca9c9d9549214f569afb81a60075acc9d099 |
| narration-guidance-20260917-v11.md（规则截止） | 1fd4560b766df6490dd8897a623c7fdb4b4ec21453c9777ca19ba2041015fbb3 |
| narration-evaluator-20260917-v11.md（规则截止） | 39dba551aaedb85f9cdee7d02220b882939e495d8da6625fe3fd418afbb238ce |
| v02 harness/shot 脚本（基线，只读另存） | 85e71978789fa32e44980604742e0149175fc591c33700ac8d9fa369132b5eb1 / ad88407493c0b00f823fa7b173511d21dc0ef141e976b2b01d739be9168adc75 |

底图 geo JSON、页面 index.js、routes.js 未变（共享源码只读），与 v02 相同输入。

## 2. visual-eval v03 意见处置

- **VE-CT-07（minor，zoom 态屏定指北针压"钟楼"标签）→ 已修**：
  - 处置采用 eval 建议两法并用：①指北针屏幕固定位改为碰撞搜索——候选位留在顶行先向左步进（0/−40/−80），再向下步进（+22/+44/+66），对页面标签与编号盘的**屏幕坐标**矩形逐一避让；②屏定指北针与比例尺的矩形换算回世界坐标纳入 chromeRects，缺段标签、终标记等 overlay 元素在缩放态也不会再被放到屏定图层下面。
  - 结果（数据）：390-zoom 指北针位移至 (280,30)、375-zoom 至 (265,30)，均 `displaced=true, forced=false`；两态目检与"钟楼"标签无相交（见 `_crop-v03-compass-390-zoom.png` / `_crop-v03-compass-375-zoom.png`）。
  - 连带覆盖 VE-CT-04（375 zoom 钟楼标签余量，同区）。
- **VE-CT-08（minor，zoom 态"华严寺山门"白底框压 1 号盘）→ 保持 open**：页面 index.js 放置器行为，overlay 未改、不能改（共享源码只读）；随页面层接入授权一并处理。v03 图中该压叠仍可见，如实记录。
- VE-CT-06（寺内无箭头，宁缺不压）维持 v02 处置与 eval 意见：现状接受，文案不暗示全程有箭头。

## 3. 回归核验

- **默认态零变化**：`proposal-v03-390-default.png` / `proposal-v03-375-default.png` 与 v02 对应文件 sha256 **逐字节相同**（f01e5c59… / c1965a38…）；默认态 skipped 清单与 v02 一致（leg1/leg2 箭头与两个缺段短标签均按"宁缺不压"跳过，图例行2常驻解释）。
- **zoom 态除指北针外无变化**：比例尺仍为 100 m = 48.1 px（=默认 24.04×2，重算口径不变）；gap1 标签照常放置、gap2 出视野如实 skipped；箭头 8 枚与 v02 同位。
- 图例条未动：maxX1=332，375/390 均无溢出；行2/行3 文案沿用父代理指定口径。
- 证据作物：`overlay-capture-20260922.json` 记录全部四态 mapView/endMarker/screenFixed/skipped；新增 `_crop-v03-end-default.png`、`_crop-v03-tick0..3.png`（390 默认态断口刻度与终标记回归证据，与 v02 一致）。

## 4. 证据层级与边界（不变）

- 本批为 **proposal 预览**：真实页面渲染（index.js 逐字运行）+ 清晰分离的提案图层，桌面 Chromium 无头静音截图；**不是当前页面行为，不是微信 L4 层**（IDE/真机未验证，外部阻塞保持）。
- 硬门槛保持：**route_unverified**（入口/通行未现场核实）不解除；不新增任何地理/史实断言；未画任何虚构连接。
- P022/P023 页面层不关闭；P026–P029+终点标识维持 fixed_pending_review，由父代理复核。

## 5. 产物清单（sha256 见 overlay-preview-20260922/sha256-20260922.txt）

- `map-overlay-harness-20260922-v03.mjs`、`map-overlay-shot-20260922-v03.mjs`（本目录另存；v02 文件未动）
- `overlay-preview-20260922/harness.html`
- 四态：`proposal-v03-{390,375}-{default,zoom2-sel2}.png/.json`
- 局部图：`_crop-v03-compass-{390,375}-zoom.png`、`_crop-v03-end-default.png`、`_crop-v03-tick0..3.png`
- `overlay-capture-20260922.json`、`sha256-20260922.txt`

## 6. 待父代理判定

1. VE-CT-07 处置是否充分（指北针位移后的位置是否可接受）。
2. P029 充分性（v02 起 pending）维持原判待审。
3. 页面层接入（§VE-CT-08、1号/开场引线拥挤、图例条、屏定指北针比例尺、终标记）是否授权；授权前共享 miniprogram 源码保持只读。
