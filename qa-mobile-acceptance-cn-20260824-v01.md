# 中国耳游手机人工验收清单

Date: 2026-08-24

Last updated: 2026-08-25

## 使用方式

Status: pending human acceptance.

这份清单用于发布前最后一轮手机体验验收。目标不是证明代码能跑，而是判断它是否已经像一个可以给别人试用的现场导览 App。

建议先验收 2 条路线：

- 山西优先线：大同 -> 云冈石窟半日线 -> 第 3 站「第 9-13 窟」
- Top 10 抽样线：广州 -> 越秀山到纪念堂线 -> 第 5 站「纪念堂侧看点」

如果这两条都能接受，继续使用公开 Web 预览作为共享验收源；下一道关口是用云冈整线真实音频确认声音/节奏，再批量生成其他路线。

## 测试入口

本机预览：

```text
http://127.0.0.1:5173/
```

公开预览（国内网络用 GitHub Pages 镜像，海外/代理用 Cloudflare 主站）：

```text
https://heatherwww.github.io/cn-audio-walks/
https://cn-audio-walks.chinaaudioguide.workers.dev/
```

深链入口：

```text
http://127.0.0.1:5173/?city=datong&route=yungang&stop=2&tab=script
http://127.0.0.1:5173/?city=guangzhou&route=guangzhou-yuexiu&stop=4&tab=map
https://cn-audio-walks.chinaaudioguide.workers.dev/?city=datong&route=yungang&stop=2&tab=script
https://cn-audio-walks.chinaaudioguide.workers.dev/?city=guangzhou&route=guangzhou-yuexiu&stop=4&tab=map
```

页面内验收入口：

```text
http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script
https://cn-audio-walks.chinaaudioguide.workers.dev/?review=1&city=datong&route=yungang&stop=2&tab=script
```

页面内的 8 项勾选清单会按当前城市和路线保存在浏览器本地，用来辅助判断是否可以进入公开 Web 预览阶段。

同一页面还有「导出全库制作包」按钮，用于下载 27 条路线的音频制作文本包，给后续配音、录音或专业 TTS 使用。

云冈路线已有完整 MP3：路线开场约 3 分钟，5 个点位各约 12 分钟，总计约 63 分钟。手机验收时需要确认播放器显示「真实音频样例」，并实际点播放复听。

真手机如果不能打开 `127.0.0.1`，优先使用公开预览 URL 验收。公开预览已部署，但仍需要这份清单判断是否进入手机端封装。

## Pass Criteria

一条测试路线通过，需要同时满足：

- 城市选择清楚：用户能先看到城市，再看到该城市可听的景点/片区。
- 景点卡清楚：当前路线排在第一张，显示起终点、语音覆盖、点位数和距离。
- 质检摘要清楚：`review=1` 里能看到时长覆盖、驻足留白、锚点覆盖、路线开场、手绘地图和点位链路。
- 制作包可导出：`review=1` 里能看到「导出全库制作包」，点击后能拿到全库路线脚本包。
- 真实音频可用：云冈整线已有 MP3，播放器显示「真实音频样例」；没有 MP3 的其他路线仍可回退到浏览器语音。
- 路线开场清楚：正式点位前能先看到起点站位、路线走法、节奏和第一站提示；点击「开始整线」后先进入路线开场播放状态。
- 地图能定位：用户知道自己当前在第几站，地图有路线线、编号点位和「你在这里」。
- 点位卡能导览：点位卡显示站位、朝向、现场锚点、听完怎么走、播放按钮和下一站。
- 文字稿像音频：不是百科条目，读起来像有人站在现场陪你看。
- 语音节奏可用：包含驻足浏览和拍照空档，不需要一路手动暂停。
- 整线导览可用：点击「开始整线」后，先播放路线开场，再从当前站连续播放，并在进入下一站时保留整线状态；听完后有路线完成状态。
- 路线引导可用：每段结束能告诉用户下一步往哪里走。
- 手机不裁切：按钮、标题、正文、点位卡、横向景点卡没有明显被截断。

## 山西路线验收

Route: 大同 -> 云冈石窟半日线

Deep link:

```text
http://127.0.0.1:5173/?city=datong&route=yungang&stop=2&tab=script
```

Checklist:

- [ ] 首页是城市网格，能看到「大同」卡片（2 → 进入大同路线列表）。
- [ ] 大同路线列表有 6 条路线，点「云冈石窟半日线」进入地图页。
- [ ] 发布前手机验收里显示「路线质检」，且「时长覆盖」「锚点覆盖」「驻足留白」没有待补警告。
- [ ] 发布前手机验收里显示「导出全库制作包」，点击后下载文件名为 `中国耳游-全库音频制作包-20260824-v01.txt`。
- [ ] 路线页以大号手绘地图为中心：山体、路线线、编号点位、绿色「起」点、你在这里。
- [ ] 当前站显示「第 3 站 · 第 9-13 窟」，讲解卡显示站位、朝向、留白、现场锚点（提到云冈与南亚、中亚佛教象征艺术和中国传统融合）。
- [ ] 播放器显示「真实音频样例」和 MP3 时长；能听到 Yunxi 真实人声，不是浏览器朗读。
- [ ] 进度条点击可跳转；「0:00 到站」等章节点点击可跳听；倍速 0.75x-1.5x 可切换；背景音可开关且默认开。
- [ ] 点「查看文字稿」展开带时间码的逐字稿，文字稿开头不像机器人报幕。
- [ ] 点击「开始整线」后先进入路线开场播放（约 3 分钟），按钮变为「停止整线」。
- [ ] 整线模式下点击讲解卡底部「到达下一站：第 20 窟」后，当前站变成第 4 站并继续保持整线播放。
- [ ] 回到第 1 站后，播放器同样显示「真实音频样例」，证明不是只有第 3 站有音频。
- [ ] 整线听完后出现「路线听完」，显示覆盖点位、语音时长、重听整线和导出脚本。
- [ ] 留白空档（每站合计不超过 4 分钟）里有背景音垫底，不会误以为停了。

Subjective checks:

- [ ] 听感像现场导览，不像百科朗读；每站开头不像同一个人念同一句报幕。
- [ ] 云冈这种大景点的语音覆盖和停顿设计，感觉能撑起 60 分钟游览。
- [ ] Yunxi 人声 + 背景音的音量比例合适，长时间听不累。
- [ ] 地图有方位感，能判断从入口、5-6窟、9-13窟、第20窟到博物馆的走向。

## Top 10 路线验收

Route: 广州 -> 越秀山到纪念堂线

Deep link:

```text
http://127.0.0.1:5173/?city=guangzhou&route=guangzhou-yuexiu&stop=4&tab=map
```

Checklist:

- [ ] 广州路线列表有 6 条路线（含陈家祠、光孝六榕双寺、南越王墓到北京路等新线）。
- [ ] 点「越秀山到纪念堂线」进入地图页，地图上有越秀山体/纪念堂语境，不是通用直线图。
- [ ] 发布前手机验收里显示「导出全库制作包」，证明非山西内容也被纳入同一个制作包。
- [ ] 当前站显示「第 5 站 · 纪念堂侧看点」。
- [ ] 讲解卡底部按钮显示「路线完成」，不是错误的下一站。
- [ ] 从终点点击播放，页面直接播放本点收束，不误导用户继续走错方向。
- [ ] 讲解卡显示站位、朝向、现场锚点和资料来源；「查看文字稿」可展开可收起。
- [ ] 讲解内容有具体人物和故事（如吕彦直设计纪念堂），不是景点百科腔。
- [ ] 点地图编号点直接播放该站，不从头放起。

Subjective checks:

- [ ] 作为非山西内容，信息量够厚，不显得空。
- [ ] 现场锚点有帮助，但没有压过导览语气。
- [ ] 手机上不需要横向拖动才能知道自己正在听哪条路线。

## Decision

Fill this after review:

```text
Result: pass / needs changes
Reviewer:
Date:
Required changes before public preview:
```

## If Passed

Move to the next milestone:

1. Keep the public preview URL as the shared review source.
2. Start the phone wrapper milestone with the shared web source.
3. Validate iOS and Android wrapper behavior against this same checklist.
4. Update `README-HANDOFF.md` with wrapper install/run instructions.

## Change Log

- 2026-08-31 v12: Rewrote the acceptance walkthrough for the progressive map-first UI (city grid -> route list -> route map), the 96-route library, tap-to-play map points, seekable progress bar and chapter marks, playback rate control, ambient bed toggle, compressed dwell windows, and the sheet-bottom next-stop action.
- 2026-08-25 v11: Upgraded phone acceptance from a single Yungang MP3 sample to full Yungang-route MP3 listening checks.
- 2026-08-24 v10: Added real MP3 sample checks for the Yungang route intro and stop 3 phone listening pass.
- 2026-08-24 v09: Added full-library production package checks to the phone acceptance flow.
- 2026-08-24 v08: Added public preview URLs and shifted the post-pass milestone from web publishing to phone wrapper packaging.
- 2026-08-24 v07: Added review-mode route quality audit checks to the phone acceptance flow.
- 2026-08-24 v06: Added phone acceptance checks for intro-first full-route playback and final-stop direct playback behavior.
- 2026-08-24 v05: Added route intro acceptance checks for start position, route pacing, and first-stop setup.
- 2026-08-24 v04: Added route-complete acceptance checks for covered stops, audio duration, replay, and script export.
- 2026-08-24 v03: Added full-route tour acceptance checks for start, stop, and next-stop continuity.
- 2026-08-24 v02: Added the `review=1` in-page acceptance entry and clarified that its checklist is locally stored per route.
- 2026-08-24 v01: Created phone-oriented human acceptance checklist for one Shanxi route and one Top 10 route.
