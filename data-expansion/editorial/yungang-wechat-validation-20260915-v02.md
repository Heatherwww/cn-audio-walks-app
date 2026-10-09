# 云冈微信开发者工具实测验证 · 2026-09-15 v02

任务：仅云冈；k3/max；IDE 已由用户在 screen1 打开后，经支持 CLI + miniprogram-automator 在**真实 IDE 模拟器**内完成验证；发现一处具体缺陷并已修复复测；不提交不发布；文稿 v04 与音频 v02 冻结。前序：`yungang-wechat-validation-20260915-v01.md`（编译器层证据 + 模拟器阻塞说明）。本轮解除 v01 §6 的唯一硬阻塞（IDE 未运行），三层矩阵中"IDE 模拟器"列从**阻塞**变为**已实测**。真机仍不做（未发布）。

## 1. 环境独立核实（本轮实测，未沿用 v01 结论）

| 项 | 状态 | 证据 |
| --- | --- | --- |
| IDE 进程 | 运行中 | PID 11064 `微信开发者工具.exe` |
| 服务端口 | 64161 LISTENING | netstat（与父代理核实一致） |
| 登录态 | **已登录** | `cli.bat islogin` → `{"login":true}` |
| 当前项目风险 | 无他项目 | IDE projectList 仅含本项目（appid wx5fc91a46bdb35b52），`auto --project` 不会挤掉他人工作 |
| 自动化模式 | **已启用** | `auto --project "…\cn rivers\miniprogram" --auto-port 9420` → `√ auto`，9420 LISTENING |
| 模拟器画像 | iPhone 12/13 (Pro)，dpr 3，基础库 **3.8.0**（与 project.config.json libVersion 一致） | automator `systemInfo()` |
| 回环内容服务 | 8777 LISTENING（既有 dev-local-server，非本轮启动） | netstat |

CLI 调用方式备注：`cli.bat` 经 Git Bash 传含空格路径参数会触发批处理引号问题（`'C:\Program' 不是…`），改用 cli.bat 内同款 Electron run-as-node 引导直接调 `resources/app.asar.unpacked/js/common/cli/index.js`（v01 已核实该机制）。全程未新起任何 GUI 窗口、未截整屏；`miniprogram-automator` 0.12.1 装于既有测试区 `temp/qa/wechat-sim-20260915/`。未读任何凭证存储（设置仅读 `security` 标志位；`allowGetTicket=false`/`trustWhenAuto=false` 均未改动，本轮自动化不需要 ticket）。脚本只调 `disconnect()`，**不调 `close()`**（会关 IDE）。

## 2. 模拟器实测结果（miniprogram-automator 连 ws://127.0.0.1:9420）

套件：`temp/qa/wechat-sim-20260915/sim-qa-20260915-v01.cjs`；报告 JSON：`sim-qa-20260915-report.json`；运行日志 `run-v01.log`（修复前 40/49）/ `run-v02.log`（修复后 44/49，5 个 FAIL 全为截图超时，后补齐，见 §4）。

**修复后功能项 44/44 全过：**

- **加载**：reLaunch `/pages/route/index?route=yungang` → 详情经 devtools 回环 `127.0.0.1:8777` 加载，`detailStatus=ready`；route=yungang、6 站；`mapGeoFit=true`（真实地理版式生效）。
- **canvas dpr**：css 390.4×230，位图 1171×690 = css×3，页面 `canvasDpr=3` = 窗口 pixelRatio 3 —— dpr 处理正确。
- **缩放/拖动/复位**：合成双指触摸 pinch → scale 4.00、`mapZoomed=true`；单指拖动 → ox=-60/oy=-30；点"复位地图"按钮 → scale=1、mapZoomed=false。
- **真实点选**：按 `stopPoints` 实测屏坐标对 canvas 派发 tap → stop-2（idx1）、stop-4（idx3）均选中并起播。
- **音频（模拟器内实测，回环）**：`narration.src = http://127.0.0.1:8777/audio-assets/yungang/20260914-full-v02/stop-02.mp3`；canplay 到达（sourceReady=true）；播放 2.6s 后 currentTime=2.9 实际推进。
- **章节 1/3/6 站**：站1（3 章）点第 2/3 章 → activeChapterSec=87/165.888 且播放时间跟随；站3（6 章）点第 2/4/6 章 → 70.704（v01 浏览器层验证过的关键章节，本轮模拟器实测）/307.56/491.616；站6（4 章）点第 2/3 章 → 132.864/228.552。全部高亮+跳转+播放中。
- **开场独立**：点开场标记 → `introSelected=true`、`playingMode=intro`、src=intro.mp3、stopIndex 不变；canplay 到达；"跳过开场"回第 1 站。
- **转写折叠**：开场稿与站点文字稿各自展开（`.transcript` 出现、高 332px）/收起均正常。
- **固定播放器**：`.player-dock` computed `position=fixed`；页面滚动 0→292.8 后视口内 top 恒为 654.5（文档坐标随滚动等量增加，视口位置不变）；播放键在。
- **控制台**：全程 `console` 事件 0 条、`exception` 0 条。

## 3. 发现并修复的具体缺陷（本轮唯一代码改动）

**现象（修复前模拟器实测）**：选中 2/3/4 号站时标记外缘最小间隙仅 4.97–5.39px（zoom1 与 zoom3 均如此），低于代码自声明的"6px 可见间隙、任意缩放有效"不变量（`renderGeoLayoutMap` 注释）。不重叠，但未达设计值；最紧密处为 5/6 窟簇（s2-s3）与 intro-s1。

**根因**：散布松弛迭代上限 24 次不够收敛。Node 逐行同构复现（`repro-spread.cjs`，用真实 layout 坐标 + 模拟器实测画布 390.4×230）：24 次全部未收敛（worst 4.97–5.39px）；上限 60 多数收敛、最差情形（sel4@zoom1）需 **113 次**；240 次全部收敛到 6.00–6.01px。

**修复**：`miniprogram/miniprogram/pages/route/index.js` 迭代上限 24→240（1 行 + 2 行注释说明）。每次渲染 240×21 对，开销可忽略。

**复测（修复后模拟器实测）**：zoom1 三个选中态 worst gap = 6.00/6.00/6.00px；zoom3 = 6.00/6.00/6.01px。截图 `02-zoom3-sel2/3/4` 可见选中环与邻盘分离。浏览器近似层三套 QA 修复后复跑全绿：133/133、121/121、50/50（含 yungang.json layout-only 守卫与音频 v02 哈希守卫）；`node --check` 通过。JS-only 改动，WXML/WXSS 未动，v01 wcc/wcsc 编译证据仍有效。

## 4. 模拟器截图（支持自动化 `App.captureScreenshot` 实拍，非浏览器近似层）

IDE 截图操作耗时 ~9.9s，恰压在 IDE 自动化 ~10s 响应超时上，单次约半数超时；套件内重试 + 补拍脚本（`sim-shots-mopup.cjs`，6 次耐心重试）后 **8/8 全部取得**：

`temp/qa/wechat-sim-20260915/sim-yungang-20260915-*.png`：01-initial-zoom1（geo 全图、6 盘+开场标记）、02-zoom3-sel2/3/4（缩放选中环、复位按钮、章节目录+当前章高亮）、05-chapters-stop1、06-intro-playing（开场模式 0:06/0:59 播放中）、07-transcript-open（文字稿展开、当前章红条高亮）、08-player-scrolled（滚动后播放器仍固定可见）。

## 5. 音频边界（如实）

- **模拟器回环**：devtools 平台按 app.js 设计走 `http://127.0.0.1:8777/`，canplay + 播放推进已实测（§2）。
- **真机 CDN**：未发布，不做也不声称；jsDelivr 三镜像在真机的可达性仍未验证（需发布后在真机层补）。
- 8777 服务为既有进程（PID 20020，非本轮启动），未动。

## 6. 冻结复核

- 修复文件：`pages/route/index.js` sha256 `ab828902…`（v01 冻结态）→ `462fa13a…`（本轮授权缺陷修复，diff 为 3 行）。这是 v01 之后唯一代码变更。
- 未变（与 v01 §5 逐值一致）：`data/routes.js`=4447377c…、`miniprogram-data/yungang.json`=c208f742…、`data/route-layout.json`=de3b66f9…、`data/geo-source/yungang-geo-20260915.json`=0fd020bf…；音频 v02 七 mp3 哈希本轮重算不变（intro c9f2426d…/stop-01 9f4186f6…/stop-02 fc61c896…/stop-03 1d4fdc4d…/stop-04 593f7418…/stop-05 a63af984…/stop-06 ac4e38c6…）；文稿 v04 未动。
- 其他 95 条路线未动；无 git 提交、无上传、无发布。

## 7. 三层验证矩阵（本轮收口）

| 能力 | 原生编译器 | IDE 模拟器（本轮） | 真机 |
| --- | --- | --- | --- |
| WXML/WXSS/JS 编译 | 通过（v01） | 页面在基础库 3.8.0 内加载运行、0 控制台错误 | 未做（未发布） |
| route 加载 / canvas·dpr / 捏合·拖动·复位 / 2·3·4 选中环间隙 / 1·3·6 章节 / 开场独立 / 转写折叠·固定播放器 | 不适用 | **全部实测通过**（44/44 功能项；环间隙缺陷已修复复测） | 未做 |
| 模拟器截图 / 控制台 | 编译零错误零告警 | **8/8 实拍截图；console 0 条、exception 0 条** | 未做 |
| 音频 | — | 回环 8777 canplay+播放推进已实测 | CDN 未发布，未验证 |

## 8. 变更文件清单（本轮）

- **代码**：`miniprogram/miniprogram/pages/route/index.js`（§3 缺陷修复，3 行）。
- **测试区新增**（`temp/qa/wechat-sim-20260915/`，既有 temp/qa 区域）：`sim-qa-20260915-v01.cjs`、`repro-spread.cjs`、`sim-shots-mopup.cjs`、`run-auto.bat`、`run-v01.log`、`run-v02.log`、`sim-qa-20260915-report.json`、8 张 `sim-yungang-20260915-*.png`、`node_modules/`（miniprogram-automator 0.12.1）、`package.json/package-lock.json`。
- **重生成（同名覆盖）**：三套浏览器 QA 报告 JSON 与其截图（修复后复跑）。
- 本报告：`data-expansion/editorial/yungang-wechat-validation-20260915-v02.md`。

## 9. 剩余阻塞与边界

- **功能阻塞：无。** 唯一非功能瑕疵：IDE 截图操作 ~10s 压在自动化响应超时上，需重试（已用耐心重试解决，不影响功能结论）。
- **真机层**仍开放：需发布后在真实 iOS/Android 验证 CDN 镜像可达性与播放；本轮不做、不声称。
- IDE（PID 11064）与 8777 dev server 保持运行未动；未关任何用户窗口；未改任何安全设置（`trustWhenAuto`/`allowGetTicket` 仍为 false）；未启动新 GUI；未截 screen2；自动化全程后台。
