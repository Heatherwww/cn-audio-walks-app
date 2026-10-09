# 云冈评审页地图修复报告 · 20260914-v01

2026-09-14。对象：本地浏览器评审页 `temp/qa/route-review-20260914-v03.html`（云冈石窟半日线，音频 20260914-full-v02，文稿 v04 冻结）及其生成器 `temp/qa/gen-route-review-20260914-v03.mjs`。

## 问题

评审页有站点按钮、章节、文字稿与真实音频，但缺少路线地图。生成器从未输出地图标记。

## 修复方式

不改文稿、不改音频、不改冻结数据、不改其他 95 条路线、不改小程序本身；只改评审页生成器并重新生成同 URL 页面。

- 生成器现在把**真实的小程序地图代码** `miniprogram/miniprogram/pages/route/index.js` 原样内嵌进评审页，用 wx 桩在真实 `<canvas>` 上执行 `onLoad → loadDetail → renderMapCanvas` 绘制（与 `gen-route-preview-20260914-v03.mjs` 同一套已被验证的做法）。
- 云冈 `miniprogram-data/yungang.json` 的 layout 为 anchorOnly（`stopsXy: null`），所以渲染的是当前小程序实际使用的**六站示意图**：纸色底、红色路线与方向箭头、6 个编号圆点、按小程序自带防碰撞算法摆放的 6 个站名标签。未重新设计地图。
- 地图位于音频播放器上方（页面流内、停靠播放条之上），上方标注与小程序一致的「路线示意 · 以现场标识为准」。
- 点击地图编号沿用小程序自身的命中判定（`onMapTap`/`stopPoints`），选中后驱动评审页播放器：切换站点按钮态、加载对应 MP3、渲染该站章节与文字稿；选中站点在地图上以红外圈+实心标记显示（与小程序一致）。站点按钮点击也会反向同步地图高亮。
- 开场保持独立入口（站点按钮行第一个），示意图上不放开场标记——与小程序示意图行为一致（`introPoint = null`）。
- 渲染失败时「路线示意」行会显示错误信息并记录 `window.__mapError`，不再静默缺图。

## 测试（全部无头后台执行，无可见窗口）

脚本 `temp/qa/qa-route-review-map-20260914-v01.mjs`：headless Edge（`--headless=new`）CDP，走评审入口同一 URL `http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html`（复用已在运行的本地服务器，未重启）。375×812 与 390×844 两种视口，共 **86 条断言全部通过**，明细见 `temp/qa/route-review-map-20260914-v01-qa-report.json`。

- 初始状态：地图已绘制（位图含路线红/标记深绿像素）、示意图模式、6 个站点坐标、提示标签文字正确、提示在地图上方且地图在音频停靠条上方、初始选中为开场（intro.mp3）。
- 地图点击第 1 站（入口山崖）/ 第 3 站（第 6 窟）/ 第 6 站（云冈博物馆）：站点按钮、音频 src（stop-01 / stop-03 / stop-06-museum.mp3）、音频元数据 readyState=4 且实测时长与 manifest 一致（5:20 / 10:53 / 5:29）、章节数（3 / 6 / 4）、文字稿首段、停靠标题、选中标记像素全对；未选中标记保持空心。三次点击后音频均实际开始播放（paused=false）。
- 章节点击从实测位置起播：第 6 窟第 2 章落在 70.7s（实测 70.704s），章节高亮 1:10。
- 站点按钮反向同步：点「4. 第 9-13 窟」按钮后地图 4 号标记变红、音频切到 stop-04-009-013-caves.mp3。
- 同一 URL 刷新：地图完整重绘、6 站点恢复、选中回到开场、无渲染错误。

截图（近似渲染，非微信真机）：

- `temp/qa/route-review-map-20260914-v01-375x812-{stop1,stop3,stop6,refreshed}.png`
- `temp/qa/route-review-map-20260914-v01-390x844-{stop1,stop3,stop6,refreshed}.png`

## 改动清单

- 改：`temp/qa/gen-route-review-20260914-v03.mjs`（内嵌真实小程序地图绘制 + 点击联动 + 示意标签）
- 重新生成：`temp/qa/route-review-20260914-v03.html`（同文件名、同 URL）
- 新增：`temp/qa/qa-route-review-map-20260914-v01.mjs`、8 张截图、QA JSON 报告、本报告

未触碰：`miniprogram/`、`miniprogram-data/`、`data-expansion/` 稿件、`audio-assets/`、其他 95 条路线的任何数据。未提交、未发布、未开可见窗口。

## 边界

浏览器无头截图只是近似渲染，不等于微信真机；页面音频路径为服务器根绝对路径，需经 loopback 服务器（`scripts/dev-local-server.mjs`，8777）访问，该服务器保持运行未动。人工试听、现场核验、真机验收仍按既有边界未完成。
