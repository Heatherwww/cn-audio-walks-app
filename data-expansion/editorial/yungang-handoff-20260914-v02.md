# 云冈任务交接记录 v02（集成完成，K3 → 父代理）

日期：2026-09-14。版本：v02。范围：仅云冈，未提交 git，未发布，未触碰其他 95 条路线数据。本轮性质：**父代理授权的本地集成**——供用户评估，不是用户验收，也不是发布批准。

## 本轮做了什么

将冻结稿 `yungang-full-guide-20260914-v04.md`（SHA-256 `2e3756d2…06ed0`）与音频 `20260914-full-v02`（实测 2791.418s = 46:31，28 章，7 个 MP3）接入 Web 与小程序共用数据链：

- `scripts/sync-yungang-full-guide.mjs` 改指 v04/v02，并支持"站点标题并入各站首章播读"的文本结构（首章 = 站题。章题。正文，有防错校验）；重新生成 `data-expansion/datong.js` 的 fullGuide 块。
- `data-expansion/datong.js`：六站 editorial（入口山崖 / 第5窟 / 第6窟 / 第9至13窟 / 第20窟 / 云冈博物馆），cue/next 对应稿件转场；每站 `duration` 改为 manifest 实测值；`routeSourceNotes` 换成 v04 台账的诚实状态；删除被覆盖的旧台账数组。
- `app.js`：基础路线改六站（示意图坐标手绘近似，无虚构精确定位）；地图标签"第5-6窟"拆为"第5窟""第6窟"；内联兜底音频清单换成 v02 真实文件/时长；`audioMinutes`/`routeIntroDurationMinutes`/`stopAudioMinutes` 对 fullGuide 路线改用实测秒数，总时长显示 floor(46:31)=**46 分钟**；验收 focus 文案"60分钟"改 46；`sightAudioMinutes.yungang` 60→46。
- `scripts/activate-yungang-full-audio.mjs` 指向 v02 并执行：`audio-assets/yungang/current.json` → 20260914-full-v02；`audio-assets/manifest.json` yungang 记录换成 7 个 v02 资产（含 sha256/assetVersion 绑定）。旧版 `20260910-full-v01/` 及 v01–v03 稿件全部原地保留未动。
- `scripts/merge-expansion.mjs` + `scripts/build-miniprogram-data.mjs` 重建：16 城 96 线 **483 站**（云冈 5→6）。构建器 fail-closed 校验（文稿存在+hash、每个 MP3 大小+hash）全部通过。
- 小程序侧：`pages/route/index.js` audioMinutes 改 floor（46）；构建脚本同步 floor。
- 用户可见处不再有 51 分钟/5 站残留（截图断言覆盖）。

## 测试（全部通过）

- `node qa-smoke.mjs`：新增六站映射断言（站名/文件/stopIndex 连续）、28 章、退役 ID 2.6/5.2 不出现、第6窟独立资产 stop-03.mp3 六章从 0 起、"46 分钟"、detail/routes.js 六站与博物馆资产指向 v02；原有的逐资产 sha256/ffprobe/时间轴/文本绑定校验对 v02 全部通过。
- `miniprogram/tests/`（app-runtime、route-runtime、route-source-readiness）、`scripts/verify-versioned-audio.test.mjs`、`scripts/dev-local-server-range.test.mjs`、`temp/qa/parent-{build-guard,runtime-audit,loading-chapter-audit}*.mjs`：更新 30→28 章等正当硬编码后全绿。
- `node scripts/check-template-coverage.mjs` OK。微信官方编译器本机不可用，以模板覆盖检查代替。

## 截图与评审页（近似声明：无头 Chromium，非微信真机渲染）

- 生成器 `temp/qa/gen-route-preview-20260914-v03.mjs`（真实 routes.js + yungang.json + 真实页面逻辑），输出 stop2（第5窟）、stop3（第6窟）两页。
- `temp/qa/qa-route-20260914-v03.mjs`：26 张截图，全部断言通过——路线列表 375/390（46 分钟语音、6 点，无 51/5）、两站的 collapsed/open-full/open-scrolled/settings/error/active-chapter、章节行 ≥44px、章节列表无 2.x 编号、头部 meta 恰为 ["46 分钟讲解","6 站"]。报告 `temp/qa/route-20260914-v03-qa-report.json`。
- 浏览器评审页（真实 HTML audio + 站点/章节选择 + 文字稿，非假 mock）：`temp/qa/route-review-20260914-v03.html`，由 `temp/qa/gen-route-review-20260914-v03.mjs` 生成。
- 本地服务：`scripts/dev-local-server.mjs` 已在后台运行（仅 127.0.0.1，Range 已验证 206）。评审 URL：**http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html**（音频 /audio-assets/...、detail JSON 均实测 200/206）。标注：浏览器评审版，非微信渲染。

## 不变性证据

- 集成前后 hash 快照：`temp/qa/hashes-before-20260914-integration.txt` / `-after-…txt`。96 个 detail JSON 中仅 `miniprogram-data/yungang.json` 变化；其余 95 条路线字节级不变。
- 父代理基线 `temp/qa/parent-full-integration-baseline-20260910.json`（95 个其他路线 detail + 冻结 v01 manifest + v02 稿件）重新核对：**97 项全部一致**。
- v04 稿件与 v02 全部 7 个 MP3 的 sha256 经 `verify-versioned-audio` 与 qa-smoke 双向核验通过；本轮未改其字节、未重新生成 TTS。

## 核验覆盖口径更正（以评估器为准）

旧交接 v01 写"24 项直接核实"，评估报告 v02 第一轮写"21 项直接 + 3 项旁证"。以评估器第二轮（最终）为准：**25 项关键断言中 24 项由评估者亲自打开来源直接核实**（C01/C02/C23 在第二轮由旁证升级为直接核实：S1 经 Wayback、S13 经澎湃新闻），**唯一未核实项 C18**（Getty S10 死链，存档 PDF 无法解析；正文为保守表述）。S2/S3/S8/S11/S12/S14/S16 本轮未重新核实，沿用往轮记录。

## 仍未做 / 限制

- 未做人工试听、现场路线核验、微信真机测试；C18 未直接核实（Getty 死链）。
- 截图为近似渲染；浏览器评审页为评审辅助，非小程序实机。
- 遗留观察：`audio-assets/yungang/.staging-20260910-full-v01/` 与 `.staging-20260914-full-v02/` 两个中间产物目录仍在盘上（未跟踪文件，不属于冻结资产；上轮交接称已清理，与实际不符，此处更正）。是否删除留待父代理决定。
- 头部 meta 保持"时长+站数"两项，不加"景点" pill（站名已在标题与地图）；上轮记录的该开放问题按父代理指示关闭。
- 后台：仅 8777 本地评审服务器在运行（loopback，供父代理/用户打开评审页）；无 cron、无其他后台任务。
