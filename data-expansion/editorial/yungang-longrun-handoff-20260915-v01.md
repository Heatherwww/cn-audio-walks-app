# 云冈长程任务交付报告 · 2026-09-15 v01

任务：云冈持续交付（只做云冈；k3/max；文稿 v04 与 7 段音频字节不变；不提交不发布；无可见窗口）。
审查链：父代理首轮审查 `yungang-map-parent-review-20260915-v01.md`（含 00:37 追加、独立地理核对补充、03:49 几何溯源复核）→ 前序集成记录 `yungang-map-integration-20260915-v01.md`（折返修正、OSM 署名、昙曜广场删除、标签避让、原生 geoFit 接入）→ 本文记录长程收尾：审美打磨、两个截图自查发现的缺陷修复、全量复验。数据来源与站点核对台账见 `yungang-real-map-20260914-v01.md` / `yungang-real-map-20260915-v01.md`。本文不含自我验收；结论待父代理复审。

## 1. 范围与授权（本轮未扩大）

- 本轮改动仅两个渲染实现文件：`miniprogram/miniprogram/pages/route/index.js`（原生页面，geo 分支内）与 `temp/qa/gen-route-review-20260914-v03.mjs`（评审页生成器，重新生成 `temp/qa/route-review-20260914-v03.html`，URL 不变）；以及两个 QA 脚本的探针/断言同步（§4 说明理由）。
- 零改动：`miniprogram-data/yungang.json`、`data/route-layout.json`、`data/geo-source/yungang-geo-20260915.json`（几何与 layout 本轮未动，哈希见 §5）；文稿 v04、音频 v02 八文件、其余 95 条路线数据与行为。
- 无 git 提交、无发布、无可见窗口、无并发编辑（前序 integrate 任务退出后才启动本任务）。

## 2. 本轮变更清单

### 2.1 地图审美打磨（父代理条目 5 收口方向）

双渲染器（原生 `drawGeoScene`/`renderGeoLayoutMap`/`geoStationLabel` 与评审页 canvas 绘制）同步修改，配色完全统一。原则：真实几何不动，只加符号层；不虚构地形、轮廓或高程；不为手绘纹理牺牲定位。

- **崖线强化**：真实崖线北侧（上坡）加固定世界宽度的低透明度砂岩 wash 带（三层 0–4 / 4–8.5 / 8.5–14 米，alpha 0.10/0.06/0.035，rgba(168,130,88)）；上坡短刻线加确定性长度变化（`4 + 2.6·(|sin((i·31+k·7)·12.9898)·43758.5453 % 1)` 米，无随机数，逐帧稳定）。全部锚定已有崖线坐标，不新增任何地理点。
- **洞窟带辨识**：窟点改为南向半圆龛符号（半径 2.4 米，深色 #6f5b45），沿崖成排即洞窟带；窟号仍仅放大后显示。
- **路线可读性**：朱砂路线（#a83d31，不变）下加纸色宽衬边（评审页 4.6px / 原生 4.8 fit 单位），把路线从步道网中托出。
- **配色统一**：纸底渐变 #f7f4ec→#f1ede3；水系 #b3c4cd + 岸线 #8ea7b3；绿地 #dfe5d3；建筑 #dfd8c6/#c8bfa9；步道 #b0a89a；崖 #b08a5e + 刻线 #c4a37e。署名措辞 "approximate" → "约略"；评审页地名标签加纸色 halo；站名色统一 #33413d、引线 #b0a896。
- 说明文案保持简洁中文，不向用户暴露内部术语（geoFit、slot 等词不出现在任何用户可见文案中）。

### 2.2 截图自查发现的两个真实缺陷（均已修复并复验）

**缺陷 A：缩放/平移后原生站名标签越出画布被切**（390 panzoom 截图中"入口山崖"右半被裁）。
根因：`geoStationLabel` 在 fit 空间用 css 像素边界裁剪，缩放后 fit 坐标与 css 边界不再对应。
修复：改为以可见 fit 窗口裁剪（`vx0 = -mv.ox/mv.scale` 等四边换算）；屏外盘直接跳过站名标签；fallback 槽位增加翻侧与窗口钳位；地名标签与窟号同样加可见窗口判定。评审页（屏幕空间）同步补 fallback 翻侧钳位与出界跳过。

**缺陷 B：站名与窟群标签"鬼影"重叠**（390 缩放截图中"中 5-13窟"与"第 9-13 窟"几乎重叠，排查链：probe 脚本 `temp/qa/probe-label-rects-20260915.mjs` 复现 → toDataURL 原始位图确认 → fillText 插桩定位两串文字坐标仅差约 3px）。
根因：地名/窟群标签先绘制先占位，站名槽位搜索的 pass1 又容忍与已占位矩形重叠，导致两个标签同处落笔。
修复：两个渲染器统一改为**站名槽位先于地名标签预留**——原生 `geoStationLabel` 加 `dry` 参数先干跑存 `m.slot`；评审页 `markerScr` 第一遍算槽存 `m.lab` 预留 rect；地名/窟号随后避让已预留槽位；最后统一绘制盘、引线与文字。另把原生 halo 线宽改为 `3/mv.scale`（原 fit 单位固定 3，在 2× 缩放下变成 6 css px，淹没细笔画）。

### 2.3 QA 脚本同步调整（有意为之，非绕过断言）

- 像素探针常量更新到新配色：原生 QA water (179,196,205) / ivory (247,244,236) / green (223,229,211) / building (223,216,198)；评审页 QA water (179,196,205)。
- 原生 QA "zoom reveals gated labels" 断言由纯计数改为语义断言：因屏外盘标签现在会被正确跳过，标签总数不再是有效代理；现断言放大后出现 东/中/西/云冈堡 或默认视图没有的纯数字窟号。配套：`geoDebug.labels` 增加 `t` 文本字段（三处 `labelRects.push` 加 `rr.t=`），NSTATE 增加 `dbgLabelTexts`。

## 3. 父代理审查意见处理状态（全部落实）

| 条目 | 状态 |
| --- | --- |
| 1 标签重叠 / 次级仅放大显示 / 375·390 默认·选中·缩放 | 前序已修（描边字+候选位避让+引线，窟群分区与窟号仅放大显示）；本轮缺陷 B 修复后再次复验通过 |
| 2 删"OSM 实测"改"地理数据 © OpenStreetMap contributors" | 前序已改；本轮把英文 "approximate" 一并本地化为"约略"；QA 断言全文无"实测"字样 |
| 3 删"昙曜广场"合成标签 | 前序已删（冻结快照中昙曜实体仅为昙曜五窟 relation，无广场独立证据，维持不标注）；莲花大道保留 |
| 4 南侧空白偏大 | 前序已调（评审页中心北偏 55m、图高 296；原生南缘裁至 40.1058） |
| 5 审美不以断言通过充数 | 本轮收口：§2.1 打磨 + 截图逐张人工目检（§6 清单）；自评为"克制砂岩/纸色/灰蓝的清晰真实地理底图"，不自称父代理验收 |
| 6 缩放平移后点 1/3/6 与音频章节绑定；原生接入 | 两套 QA 均覆盖并通过（真实 CDP 鼠标事件、缩放+平移后命中、章节 70.704s 起播） |
| 追加：第 9-13 窟白底字压编号 | 前序已修；QA 像素+矩形双重断言无覆盖 |
| 追加：第 20 窟标签引线 | 前序已修；引线不穿任何编号圆 |
| 地理补充：18m 无意义折返 | 前序已修（leg1 止于 113.1227709,40.1100878 交点，routeLegs 3 段全实线）；本轮哈希复核 layout 未再变动 |
| 地理补充：站 1 note "实测点"→"OSM 标注点" | 前序已改 |
| 03:49 几何溯源（868 点全部可溯源） | 本轮未动几何，结论继续成立 |

## 4. 验证证据（本轮修复后全部重跑）

- `temp/qa/qa-native-geo-20260915-v01.mjs` → `native-geo-20260915-v01-qa-report.json`：**75/75 通过**（375×812 与 390×844）。覆盖：geoFit 激活且非示意；6 盘+开场盘默认全在画面内；无标签矩形压盘、盘间最小间距约束；图层像素证据；真实 CDP 点击 1/3/6 → stop-01/stop-03/stop-06-museum 与章节绑定；章节 70.704s 起播；捏合放大/拖动平移/复位；缩放平移后点击命中；放大后次级窟群标签出现（语义断言）；同 URL 刷新状态干净。**回归**：datong-city 仍走旧真实地理路径、xuankong-temple 仍走示意图路径，行为不变。
- `temp/qa/qa-route-review-map-20260915-v02.mjs` → `route-review-map-20260915-v02-qa-report.json`：**113/113 通过**。署名无"实测"、无昙曜广场、莲花大道在；默认无次级标签、缩放后出现；点 1/3/6（含缩放+平移后）绑定音频与章节；站点按钮→地图反向同步；刷新同 URL 正常。
- `temp/qa/qa-route-20260914-v03.mjs` → `route-20260914-v03-qa-report.json`：**50/50 通过**（标签重排后于本报告撰写前补跑确认；文稿/章节/元信息回归）。
- 冻结复核：101 文件基线 100/101 不变，唯一偏离 yungang.json 为前序授权的 layout-only 差异（本轮未再变化）；v02 音频 8 文件哈希与集成记录 §5 一致。

## 5. 关键哈希（2026-09-15 最终态）

- `miniprogram/miniprogram/pages/route/index.js` = `e32a1bb88f726854ff8442630d6270f63383244f2b1b6bdbada41ad4a70824e3`（本轮修改）
- `temp/qa/gen-route-review-20260914-v03.mjs` = `3f2044f4629d87f01ac3e910a52f02f37043eb2d66bf2657d8fea1c274cea102`（本轮修改）
- `temp/qa/route-review-20260914-v03.html` = `495a6a5ebb2ba9914bc126a6e62b8765ea5cc75087325f7e0d6f14dc914cd0f9`（本轮重生成）
- `miniprogram/miniprogram/data/routes.js` = `4447377c239ef9b2d9c8a12e14e0b949f13d2d2efb7616e023dcf3175675befe`（=冻结基线，未变）
- `miniprogram-data/yungang.json` = `c208f742a92f1714d58bc4d55ab50e6952d9d639ae6c06fb95f4eb9de60861b8`（本轮未动）
- `data/route-layout.json` = `de3b66f9fe7c1a888dff2d9dafb20949a3c569c8aab1a94934aec3584ca8c54c`（未变）
- `data/geo-source/yungang-geo-20260915.json` = `0fd020bf2ff0bde4a1fd018043ed78fb4ade5df09d36a8abee9abbc0df422148`（未变）
- 音频 v02（字节不变）：intro c9f2426d…495a、stop-01 9f4186f6…01d81、stop-02 fc61c896…46df、stop-03 1d4fdc4d…d229、stop-04-009-013-caves 593f7418…ca61、stop-05 a63af984…f90f、stop-06-museum ac4e38c6…8770、manifest f272a1d9…b3923。

## 6. 截图清单（全部逐张人工目检通过）

原生近似（最终代码 03:56 之后重新生成）：
- `temp/qa/native-approx-20260915-v01-{375x812,390x844}-default.png`（默认视图：六盘+开场齐全、无标签压盘）
- `temp/qa/native-approx-20260915-v01-{375x812,390x844}-stop3.png`（选中 3 号：朱砂填充、邻盘白底）
- `temp/qa/native-approx-20260915-v01-{375x812,390x844}-panzoom-stop3.png`（缩放+平移：缺陷 A 修复证据，"入口山崖"完整在画布内）
- `temp/qa/native-approx-20260915-v01-375x812-fallback-{datong-city,xuankong-temple}.png`（两条回归路线渲染路径不变）

评审页（04:00 重新生成页面后截取）：
- `temp/qa/route-review-map-20260915-v02-{375x812,390x844}-{refreshed,stop1,stop3,stop6,zoom-pan-stop3}.png`（10 张；zoom-pan-stop3 为缺陷 B 修复证据，站名与窟群标签无重叠）

另保留快速快照 `temp/qa/geo-map-quickshot-{375,390}-{default,zoom3}.png` 与排障产物 `temp/qa/probe-*.png`、`temp/qa/probe-label-rects-20260915.mjs`（缺陷 B 的复现工具，temp/qa 为测试区，随报告留存备查）。

## 7. 同 URL 访问方法

- 评审页：`node scripts/dev-local-server.mjs`（或 QA 脚本自动拉起）后访问 `http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html` —— 与本轮全部测试所用 URL 相同，刷新即当前最终态。
- 原生近似复验：`node temp/qa/qa-native-geo-20260915-v01.mjs`（自动检测/拉起 dev server，产出报告 JSON 与截图）。

## 8. 剩余风险与验证边界（如实声明）

- 原生验证是无头浏览器中的**代码级近似**：真实页面 JS + 真实数据经回环 dev server 加载，wx/Page 为桩、canvas 2d 为真；wxml/wxss 未经微信渲染器执行，捏合/拖动经页面自身 touch handler 触发。**微信开发者工具与真机验证仍待做**，是发布前必经步骤；本轮未以此为理由搁置任何可在近似层完成的工作。
- 评审页为候选可视化，非生产 UI。
- 昙曜广场位置无独立证据，维持不标注（与父代理条目 3 一致）。
- 审美结论为自评收口，最终视觉验收权属父代理。
- 未做：git 提交/发布；其他 95 条路线的地理核对（按指令不做额外研究）。
