# 云冈微信开发者工具实测验证 · 2026-09-15 v03（截图证据修复）

任务：仅云冈；k3/max；**限定范围的证据修复**——父代理驳回 v02 的两处截图证据（initial-zoom1 页面滚动、地图被裁；zoom3-sel3 底座时间 1:27/5:20 与该站真实时长 653.856s 不符）。本轮查明根因、用生产路径重拍并校验，**未改任何产品代码**；v02 报告与图片全部保留未动；文稿 v04 / 音频 v02 / 其他 95 条路线冻结；无提交、无上传、无发布；未使用子代理；全程后台，未截 screen2，未新起 GUI，未改安全设置，未关 IDE（脚本只 `disconnect()`）。

## 1. 根因调查结论：两处均为 QA 夹具缺陷，非产品缺陷

### 1.1 v02 `01-initial-zoom1` 滚动/裁切

v02 套件 T10 把页面 `pageScrollTo(600)`（钳制到 scrollTop=292.8）验证固定播放器后**从未回顶**；补拍脚本 `sim-shots-mopup.cjs` 也没有 `pageScrollTo`。因此 mopup 拍下的 "01-initial-zoom1" 实为滚动 292.8 后的残影：hero 与地图说明出视口、画布上缘被裁（盘 6 半出画面）。页面本身无任何缺陷。

### 1.2 v02 `02-zoom3-sel3` 底座 1:27/5:20（不可能状态）

`sim-shots-mopup.cjs:34` 用 `page.setData({ stopIndex: idx })` 冒充"选中"。这只改 WXML 绑定（底座标题、now-bar、章节列表都读 `stopIndex`），**不经过** `selectStopAndPlay → playAsset`（`pages/route/index.js:1119`），因此 `narration.src / durationSec / progressLabel / durationLabel / playing` 全部保持上一音频的残留：

- 底座时长 **5:20** = 站 1 资产 320.4s（`data/routes.js:161`），进度 **1:27** = 87s = 站 1 第 2 章偏移——run-v02 套件收尾 `skipToFirstStop()` 起播站 1 后，截图重试期间播放约 87s 被 `narration.stop()` 冻结，且未复位 `data.playing`（故按钮显示"暂停"）。
- 同批 `02-zoom3-sel2` 底座标题为"第 5 窟"却显示**完全相同**的 1:27/5:20——标题跟随 setData、时间/时长冻结不变，直接证明该状态是夹具拼装出来的。
- 生产路径不可能产生此状态：真实选中在同一处理器内同步重置 `progressLabel="0:00"`、`durationLabel=formatClock(653.856)="10:53"` 并换绑 `stop-03.mp3`。讽刺的是该图 now-bar 已正确显示"本点语音 10:53"，与底座 5:20 自相矛盾——内部不一致正是伪造痕迹。

### 1.3 本轮新发现：模拟器合成器画布错位（IDE 侧怪癖，已绕过）

reLaunch 后原生 canvas 层会停在陈旧的视口偏移上：`scrollTop=0` 时 `pageScrollTo(0)` 是空操作，不触发重定位；**空闲数分钟也不自愈**（证据：`sim-yungang-20260915-v03-idle-check.png`——scrollTop=0 而截图像素中画布错位、其 DOM 槽位留白）。解法：截图前做一次真实滚动往返（`pageScrollTo(300) → pageScrollTo(0)`），合成器即重定位（对照：`sim-yungang-20260915-v03-scroll-resync.png`，同一会话同一页面，滚动往返后画布与 DOM 完全对齐）。这是 IDE 模拟器的合成器行为，产品页面的 DOM/数据始终正确，**不属于产品缺陷，未为此改产品代码**。

## 2. 环境独立核实（本轮实测）

| 项 | 状态 | 证据 |
| --- | --- | --- |
| 自动化对端身份 | 本项目 + 云冈页 | 门禁读回：appid `wx5fc91a46bdb35b52`、`pages/route/index?route=yungang`、6 站（不符则脚本中止退出码 3） |
| 模拟器 | devtools iPhone 12/13 (Pro)，dpr 3，基础库 3.8.0 | `sim-probe-v03.cjs` 读回 |
| 9420 自动化端口 | LISTENING（既有，未重开） | netstat |
| 8777 回环内容服务 | **本轮发现已停止，已后台重启** `scripts/dev-local-server.mjs` | 重启后 `yungang.json` 200、`stop-03.mp3` Range 206 |
| 音频/页面哈希 | 与 v02 冻结态逐值一致 | `index.js`=462fa13a…（=v02 修复后）、`routes.js`=4447377c…、`yungang.json`=c208f742… |

## 3. v03 补拍方法（全部满足父代理约束）

套件：`temp/qa/wechat-sim-20260915/sim-shots-v03.cjs`；日志 `run-v03.log`；机器可读报告 `sim-yungang-20260915-v03-report.json`。**35/35 通过。**

- 选中只走生产路径：按 `stopPoints` 实测屏坐标调用页面真实 `onMapTap` 命中检测（v02 套件 T6 同款"真实点选"，父代理已接受过的方式）；暂停用真实 `.dock-play` 元素 tap（生产 `togglePlay`）；复位用真实 `.map-reset-btn` 元素 tap。**全脚本无一处 `setData(stopIndex)`。**
- 每次截图前：真实滚动往返强制合成器重同步并显式回顶（`scrollTop=0` 经读回确认）；等 `sourceReady`（canplay）；再等 `progressSec ≥ 1`（见 §6 瞬态说明）；然后 `.dock-play` 暂停（选中态保留）才截图。
- `mapView` 内部写仅用于 zoom3 定位（脚本内明确标注 ZOOM-POSITIONING-ONLY），且发生在生产选中之后，选中态/音频/章节不受其影响。
- 每张截图配同基名 readback JSON：页面数据 + 屏幕 DOM 文本（`.dock-title`/`.now-kicker`/`.now-title`/`.dock-play`/`.progress-row`）+ 几何（mapView、stopPoints、scrollTop、canvas 尺寸）+ 拍摄方法说明。

## 4. v03 验收截图（新独立版本化文件名，v02 图片保留未动）

1. `temp/qa/wechat-sim-20260915/sim-yungang-20260915-v03-01-initial-zoom1.png`（+ 同名 `.json`）
   真实初始态（reLaunch 后未经任何选择/播放）：hero 完整（标题/起终点/46 分钟·6 站）、OSM 声明、**完整 geo 全图**（6 盘 + 开场标记 + 罗盘 + 比例尺 + 步行段，无任何裁切）、章节列表无高亮、底座 `入口山崖 0:00 /（空时长） 播放`。读回断言：scrollTop=0、scale=1、`playing=false`、`activeChapterSec=null`、6 盘齐全。
2. `temp/qa/wechat-sim-20260915/sim-yungang-20260915-v03-02-zoom3-sel3.png`（+ 同名 `.json`）
   生产 onMapTap 选中 3 号站（第 6 窟）后定位 zoom3：**盘 3 选中红环**位于画布视口内 (184.5, 90.1)/390.4×230、"复位地图"按钮在、章节第 1 章红条高亮、底座 `第 6 窟 0:03/10:53 播放`（已暂停保选中）。**地图选中环 / now-bar / 章节高亮 / 底座标题与时间四处完全同步**——正是 v02 被驳回图未能证明的事。

两张图均已由本轮逐像素目检确认（非仅读回断言）。

## 5. 站 1/3/6 生产路径选中校验（标题·时长·音源·当前章 四处一致）

| 站 | 选中方式 | 标题（数据=now-bar=底座） | 时长（资产=底座=DOM） | narration src | 当前章 | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | onMapTap @ (275.2, 117.0) | 入口山崖 | 320.4s = 5:20（DOM `0:03/5:20`） | stop-01.mp3（currentPath 一致） | active=0 ∈ [0, 87, 165.888] | 一致 |
| 3 | onMapTap @ (183.7, 103.0) | 第 6 窟 | **653.856s = 10:53**（DOM `0:03/10:53`） | stop-03.mp3（一致） | active=0 ∈ [0, 70.704, 148.416, 307.56, 386.376, 491.616] | 一致 |
| 6 | onMapTap @ (61.8, 136.4) | 云冈博物馆 | 329.544s = 5:29（DOM `0:04/5:29`） | stop-06-museum.mp3（一致） | active=0 ∈ [0, 132.864, 228.552, 288.864] | 一致 |

每次选中均确认 `playing=true`、`sourceReady=true`、播放进度从 0 起走；读回 JSON：`sim-yungang-20260915-v03-validate-stop1.json` / `-stop3.json` / `-stop6.json`。

## 6. 生产路径是否复现真实缺陷：否

- v02 两处异常在生产路径下均不复现：真实选中 3 号站后底座立即显示 0:00→0:03/10:53、标题/章节/音源同步（§4、§5）；页面在 scrollTop=0 时完整渲染（§4.1）。
- 观察到一个**生产瞬态**（非缺陷，如实记录）：选中后 `updateActiveChapter` 由 `onTick` 驱动，`progressSec < 1s` 时 `activeChapterSec` 暂为 null（无高亮），首个整秒 tick 自愈为第 1 章高亮；任何章节点按（seek）也会立即刷新。不误标、不残留、不影响 v02 已验收的章节跳转功能。按"限定范围修复"原则未动产品代码。
- 因**本轮零产品代码改动**，按约束不复跑无关回归；v02 的 44/44 功能结论由生产路径测试得出，不受本次截图证据撤回影响。

## 7. v02 截图证据的诚实处置

| v02 图 | 处置 | 理由 |
| --- | --- | --- |
| 01-initial-zoom1 | **作废**（由 v03-01 替代） | 滚动 292.8 残影 + 底座站1残留态，非初始态 |
| 02-zoom3-sel2 / 02-zoom3-sel3 | **作废**（由 v03-02 替代） | setData 伪造选中，底座 1:27/5:20 为站1残留，生产不可能态 |
| 02-zoom3-sel4 | **作为"选中态"证据作废** | 同为 setData 伪造（当时底座恰为空白初始态，仍非生产可达的选中态）；环间隙数值结论另有程序化复测与 v03-02 视觉证据支撑，不受影响 |
| 05-chapters-stop1 | 仍有效 | 套件内经生产 selectStopAndPlay + 真实章节点按拍摄，状态一致、scrollTop=0 |
| 06-intro-playing / 07-transcript-open | 部分有效 | 选中/播放走生产路径（playIntro/skipToFirstStop），状态一致；但页面处于滚动 292.8，地图区不完整——只可作为滚动视图下的底座/转写证据 |
| 08-player-scrolled | 仍有效 | 本身就是滚动态固定播放器测试 |

v02 报告 `yungang-wechat-validation-20260915-v02.md` 及全部 v02 图片保留在原路径未动；其 §4 的"8/8 截图"结论应以上表为准修正理解。

## 8. 本轮变更文件清单（全部为测试区 QA 资产，无产品代码）

新增于 `temp/qa/wechat-sim-20260915/`：`sim-shots-v03.cjs`（补拍套件）、`sim-probe-v03.cjs`（对端身份门禁探测）、`sim-idle-shot.cjs` / `sim-scroll-resync.cjs`（合成器错位调查对照）、`run-v03.log`、`sim-yungang-20260915-v03-report.json`、两张 v03 验收 PNG + 各自 readback JSON、三份 validate-stop{1,3,6} JSON、`sim-yungang-20260915-v03-idle-check.png` / `-scroll-resync.png`（错位/修复对照证据）、`dev-server-v03.log`（8777 重启日志）。
未变：产品代码（`index.js`=462fa13a… 与 v02 修复后一致）、`routes.js`、`yungang.json`、layout/geo-source、音频七 mp3、文稿 v04、其他 95 条路线；v02 报告与图片原样保留。无 git 提交/上传/发布。

## 9. 剩余阻塞与边界（如实）

- IDE 截图操作 ~9-10s 仍压在自动化响应超时上：本轮 3 次截图中 1 次首试超时、耐心重试后取得（非功能问题，仍未根治也不需要根治）。
- 模拟器合成器 reLaunch 后画布错位为 IDE 侧怪癖：QA 截图须以真实滚动往返重同步（已固化进 `sim-shots-v03.cjs` 的 `scrollResync`），供后续 QA 复用；不影响产品。
- 8777 回环服务本轮重启后保持后台运行（评测工作流依赖）；IDE（PID 11064）未动未关。
- 结束时模拟器状态已核实无播放残留（`playing=false`、`narration.paused=true`），页面停在 scrollTop=0 / zoom1。
- 真机层仍开放（与 v02 相同）：未发布，CDN 镜像可达性与真机播放未验证，不做也不声称。
