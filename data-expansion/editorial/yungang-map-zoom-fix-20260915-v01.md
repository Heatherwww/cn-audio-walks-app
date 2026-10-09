# 云冈地图缩放缺陷修复 · 2026-09-15 v01（父代理终审驳回项）

任务来源：父代理 FINAL 视觉复审驳回原生缩放态截图 `temp/qa/native-approx-20260915-v01-375x812-panzoom-stop3.png`——选中 3 号盘在缩放后放大并几乎完全盖住 2 号盘；75 条断言全过但未覆盖"缩放后盘-盘重叠"。本轮只修此具体缺陷及其直接关联项，不做广泛重设计。前序上下文见 `yungang-longrun-handoff-20260915-v01.md`（长程收尾）与 `yungang-map-parent-review-20260915-v01.md`（审查链）。本文不含自我验收；结论待父代理独立复审。

## 1. 范围与授权（仅云冈，未扩大）

改动文件（4 个代码文件 + 1 个再生成产物）：
- `miniprogram/miniprogram/pages/route/index.js`：仅 geoFit 分支（云冈专属路径；其余 95 条路线走原有路径，行为不变，由回退回归断言证明）。
- `temp/qa/gen-route-review-20260914-v03.mjs` → 重新生成 `temp/qa/route-review-20260914-v03.html`（URL 不变）。
- `temp/qa/qa-native-geo-20260915-v01.mjs`、`temp/qa/qa-route-review-map-20260915-v02.mjs`：新增父代理要求的断言（收紧，未放松任何既有断言）。

零改动：`miniprogram-data/yungang.json`、`data/route-layout.json`、`data/geo-source/yungang-geo-20260915.json`（几何与 layout 未动，哈希见 §6）；文稿 v04、音频 v02 八文件字节不变（QA 冻结基线守卫 100/101，唯一偏差仍为前序授权的 layout-only）。无 git 提交、无发布、无可见窗口、无并发编辑（supervisor 已退出 ready_for_parent_review 后才启动）。

## 2. 缺陷确认与根因

**缺陷 1（驳回项）：原生缩放后选中盘盖住邻盘。** 截图实证：旧 `…-375x812-panzoom-stop3.png` 中选中 3 号盘（含外环）几乎完全覆盖 2 号盘。根因：`renderGeoLayoutMap` 的盘半径（12/9/选中 13/环 16.5）是 fit 空间常量，经 `ctx.scale(mv.scale)` 随世界缩放（zoom 3 时盘 36px、环 49.5px），而盘间散开约束固定在屏幕 30px，未计入缩放后的半径与选中外环；环+盘所需中心距 66px ≫ 30px，必然重叠。附带不一致：命中测试半径一直是屏幕常量 14px（`14/mv.scale`），与绘制尺寸在缩放后脱节。

**缺陷 2（同场截图自查发现，属同一缩放态正确性范围）：zoom 3 下站名标签互相重叠。** 新增 zoom3 截图时首次暴露：站名文字随世界缩放（11px fit ≈ 33px 屏），在 375px 宽、zoom 3 的可视窗口里几条大标签几何上无法摆开，槽位搜索 pass1 容忍标签-标签重叠，导致"第 20 窟/第 9-13 窟/第 6 窟"字形互压。根因与缺陷 1 同源：导航符号层随世界缩放。浏览器评审渲染器本来就是屏幕空间常量（标签 11px、盘 10px 不随缩放），原生注释亦写明"镜像评审渲染器"——缩放符号层属保真偏差。

**缺陷 3（父代理条目：浏览器缩放控件覆盖开场标记）** 截图实证：旧 `route-review-map-20260915-v02-{375,390}-zoom-pan-stop3.png` 中"开"字开场盘被右上 ⟲ 复位按钮压住大半（不可见亦不可点）。根因：评审页控件列（`W-48,0,48×116`）只对标签避让，不作为标记符号本身的障碍物。

## 3. 修复内容

### 3.1 原生渲染器（index.js，geoFit 分支）

- **标记符号 CSS 屏幕像素恒定**：`R_STOP=12/scale`、`R_INTRO=9/scale`、选中盘 `13/scale`、选中外环 `16.5/scale`；描边 2·2.5·1.6/2.2 与数字字形 11px、开场"起"10px 均按 1/scale 折算。世界几何照常缩放，符号层不缩放——缩放后选中盘+环不可能再覆盖邻盘。zoom 1（k=1）下与已验收渲染逐值相同。
- **散开约束按对外缘计算**：逐对 `minSep = outerA + outerB + 6`（屏幕 px；选中侧按外环 16.5 计），取代固定 30px；等价于父代理备选方案"重算位移并计入选中外环"，与屏幕恒定尺寸叠加后任意缩放级别都成立。位移盘仍有虚线引线回真实位置（引线宽度/虚线亦屏幕恒定 1px/3px）。
- **标签避让计入外环**：`markers[]` 碰撞半径用 `rOuter + 3/scale`，站名/地名/窟号都不会落进选中环。
- **站名标签屏幕恒定**（缺陷 2）：`geoStationLabel` 全部槽位几何（字号 11px、dys/xos 候选、钳位、引线阈值、兜底位）统一乘 `k=1/scale`；碰撞搜索结构、pass0/1 语义、地名/窟号避让不变。zoom 1 布局与已验收版本一致。地名与窟号等内容标签仍随世界缩放（纸图放大语义），且让位规则不变。
- **命中目标一致**：drawn 盘屏幕 12px / 命中 14px（原有 `14/mv.scale` 不变），位移后的盘位即命中位（stopPoints 存位移后坐标），选中环为装饰不扩大命中。
- `geoDebug.discs` 增 `rOuter`/`sel` 字段（`r` 语义不变），供 QA 做环感知重叠检查。

### 3.2 浏览器评审页（gen-route-review-20260914-v03.mjs → HTML 重生成）

- `spreadMarkers()` 把缩放控件命中列（`W-48..W` × `0..120`，含边距）设为标记符号的障碍物：落入列内的盘按较短出口（左出/下出）推出，并计入位移（dx/dy），渲染时自动画引线回真实地理位置——"开"盘现在完整可见可点，引线指向真实开场点。与既有的标签避让矩形（仅标签用）并存。
- `state()` 增 `ctl` 矩形与 `discs[].displaced`，供 QA 断言。

## 4. 验证证据（全部重跑，headless，无可见窗口）

- `temp/qa/qa-native-geo-20260915-v01.mjs` → `native-geo-20260915-v01-qa-report.json`：**133/133 通过**（原 75 + 新增 58）。新增覆盖（父代理点名）：选中 2/3/4 × zoom 1/1.6/2/3 × 375/390 的**选中环感知盘-盘间隙断言**（30 条，实测最小外缘间隙 4.73px ≥ 4 阈值；算法目标 6px，弛豫余量后实测 4.97–5.39）；每个 zoom3 状态再以"平移至选中盘居中"复测并截图；zoom 3 panzoom 后对 2/4 号盘的**真实 CDP 点击**（页面自身 touch 平移 + 逆变换命中，绑定正确音频 stop-02/stop-04）；1/3/6 的 zoom2 后点击等既有断言原样保留。回归：datong-city 旧真实地理路径、xuankong-temple 示意路径行为不变。
- `temp/qa/qa-route-review-map-20260915-v02.mjs` → `route-review-map-20260915-v02-qa-report.json`：**121/121 通过**（原 113 + 新增 8）。新增：默认/缩放后/缩放+平移后/刷新后四态 × 375/390 的"无标记符号落入缩放控件命中列"断言（修复前 zoom+pan 态开场盘在 ⟲ 下，会失败；修复后全 0）。
- `temp/qa/qa-route-20260914-v03.mjs` → **50/50 通过**（评审页文稿/章节/元信息回归，HTML 重生成后补跑）。
- 冻结基线：101 文件 100 不变，唯一偏差 yungang.json 为前序授权的 layout-only（本轮未再变化）；v02 音频 8 文件哈希与集成记录一致。
- 未放松任何既有断言；新增阈值（≥4px）低于实测最小值 4.73px，实测值已在报告留档。

## 5. 截图清单（本轮重生成，逐张人工目检通过）

原生近似（最终代码重跑产出）：
- `native-approx-20260915-v01-{375x812,390x844}-default.png`（默认视图与已验收版式一致）
- `…-{375x812,390x844}-stop3.png`（zoom1 选中态）
- `…-{375x812,390x844}-panzoom-stop3.png`（**被驳回同名产物**：3 号盘+环与 1/起/2 全部清晰分离，数字可读）
- `…-{375x812,390x844}-zoom3-stop{2,3,4}.png`（6 张新增：zoom3 居中选中盘，邻盘与标签无重叠）
- `…-375x812-fallback-{datong-city,xuankong-temple}.png`（回退路径渲染不变）

评审页：
- `route-review-map-20260915-v02-{375x812,390x844}-{refreshed,stop1,stop3,stop6}.png`、`…-zoom-pan-stop3.png`（**控件修复证据**：开场盘完整露出 ⟲ 按钮下方，引线回真实位置）

## 6. 关键哈希（本轮最终态）

- `miniprogram/miniprogram/pages/route/index.js` = `ab828902aa6b222477e5161d75e6c3c809c11f9e438edeb4179a5359d4a1d323`（本轮修改）
- `temp/qa/gen-route-review-20260914-v03.mjs` = `d4de504f56818e677b5bb5566ebd1e6fdda7befb2e479939fae3513d017580b9`（本轮修改）
- `temp/qa/route-review-20260914-v03.html` = `a62c4d9732d0be3085eed15747ffcbc714d4a8129c39f213641cb11414fc8e7e`（本轮重生成，URL 不变）
- `temp/qa/qa-native-geo-20260915-v01.mjs` = `731828d2f7919923c2c58a4f4bf075f7a4dfbfff546094006d626d7894571e6f`；`temp/qa/qa-route-review-map-20260915-v02.mjs` = `ea6d9b25f119f74428952081bf478b7eb9d89f18811fb5782e4ea42aedb5ff38`（断言收紧）
- 未变：`miniprogram-data/yungang.json` `c208f742…60861b8`、`data/route-layout.json` `de3b66f9…a8c54c`、`data/geo-source/yungang-geo-20260915.json` `0fd020bf…422148`、`miniprogram/miniprogram/data/routes.js` `4447377c…675befe`、音频 v02 八文件（与长程记录 §5 一致）。

## 7. 同 URL 复验方法

- 原生近似：`node temp/qa/qa-native-geo-20260915-v01.mjs`（自动检测/拉起 dev server，产出报告 JSON 与全部截图）。
- 评审页：`node temp/qa/qa-route-review-map-20260915-v02.mjs`，或 dev server 下访问 `http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html`（与全部测试同 URL，刷新即当前态）。

## 8. 边界与剩余声明（如实）

- 原生验证仍为无头浏览器中的代码级近似（真实页面 JS + 真实数据，wx/Page 为桩、canvas 2d 为真）；微信开发者工具/真机验证仍是发布前待办，本轮未以此为理由搁置近似层可完成的工作。
- 地名/窟号内容标签按设计随世界缩放（纸图放大语义）；导航符号层（盘、数字、站名、引线）屏幕恒定——与评审渲染器一致。
- 深层缩放态下屏外盘的站名标签仍按既有规则跳过（屏外盘不挂标签）；屏上盘的数字始终可读可点。
- 未做：git 提交/发布；其他 95 条路线地理核对（按指令不做）；评审页为候选可视化而非生产 UI。
