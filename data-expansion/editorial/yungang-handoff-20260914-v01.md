# 云冈任务交接记录（K3 → 父代理）

日期：2026-09-14。版本：v01。范围：仅云冈。本轮未切换 current.json / 根 manifest / miniprogram-data / 线上页面文案；未提交 git；未发布。用户尚未验收，全 app 未宣称完成。

## 各阶段状态

### 1. 文稿候选 v04 —— 内部就绪，待父代理终审

- 新候选：`data-expansion/yungang-full-guide-20260914-v04.md`，SHA-256 `2e3756d2ee3c6755959f999db9b8b874e8188f0f30c6952d19eba61423406ed0`。开场 + 27 章（28 个播读单元），稳定 ID 合并已记录：2.6→2.5、5.2→5.1（永久，不再复用这两个 ID）。
- 冻结不动：`yungang-full-guide-20260910-v02.md`、`yungang-full-guide-20260911-v03.md`、`audio-assets/yungang/20260910-full-v01/`。
- 独立评审（独立上下文，按 evaluator 20260911-v01）：`data-expansion/editorial/yungang-evaluation-20260914-v02.md` / `.json`。决策 **pass，92.5/100**（A4/B3/C4/D4/E4/F3/H3 = 25+15+20+15+10+3.75+3.75，已复核算术）。G1–G6 全部实际核过，无 not_checked 放行。
- 核验覆盖：25 项关键断言 24 项本轮直接核实（评估者亲自打开来源）；唯一未核实项 C18（第6窟彩绘材料层次，Getty S10 链接 404，存档 PDF 无法解析为文本）——见 F009（minor，保留）。
- 第二轮复审：F010（S1 经 Wayback 核实）、F011（2.5 首句自足化）、F012（S13 换澎湃新闻/大同日报一手来源）已关闭；F009 保留。
- 3D 打印佛头**未**写成当前展品；旧照片例子改为条件式方法表述，不虚构当前展陈。
- 时长：v02 音频实测 51:26 仅属旧版；v04 新音频实测 46:31（见下），非凑时长，是合并与删减的真实结果。

### 2. 音频 20260914-full-v02 —— 已 staging，未接入

- 路径：`audio-assets/yungang/20260914-full-v02/`（7 个 MP3 + 7 个 .txt + manifest.json）。实测总时长 **2791.4 秒 = 46:31**，zh-CN-YunxiNeural，-5%，无填充。
- 28 个播读单元：4 个与 v01 字节级一致经核验后复用（开场、2.9、4.2、5.5），24 个重新生成；复用出处记录在 manifest `audioSource`。
- 播读边界：章节表/来源台账/断言核对记录/发音表/Changelog 及 [S]/[P] 标记均未进入语音；标题只读一次；未追加重复 next。站点标题并入各站首章播读（判断点，已记录在 manifest note）。
- 管线脚本：`scripts/export-yungang-full-v02.mjs`（解析实际章节，断言 28 个，不再硬编码 30）；日志 `scripts/export-edge-yungang-v02.log`。
- 审核产物：`temp/qa/yungang-full-guide-20260914-full-v02-review.json`、`-transcript.txt`、`-reuse-diff.json`；staging 时间轴预览 `temp/yungang-route-data-20260914-full-v02.preview.json`（未接线）。
- 语速合理性：全稿 4.73 字/秒 vs v01 基线 4.75，无越界章节。ffprobe 全部实测。**未做人工试听**。
- 工作暂存目录已清理（生成后无残留 `.staging-*`）。

### 3. 播放修复与构建防线 —— 完成，测试全绿

- `miniprogram/miniprogram/pages/route/index.js`：新增 `sourceReady` / `pendingSeekSec` 状态机。加载中选章保留目标、canplay 后应用；快速连选只应用最后目标；同源暂停选章直接 seek 不依赖再次 canplay；换源/出错/切站重置；pending 只在未就绪时设置，杜绝普通 seek 后被旧 canplay 回跳。
- 新测试 `miniprogram/tests/route-source-readiness-regression.mjs`（6 场景全过，mock 模拟平台未就绪丢 seek 的真实行为）。
- 构建防线：`scripts/verify-versioned-audio.mjs` + `scripts/build-miniprogram-data.mjs`：写入前 fail-closed 校验文稿文件存在且 SHA-256 匹配、每个 MP3 存在/大小/hash 匹配。测试 `scripts/verify-versioned-audio.test.mjs`（临时夹具模拟缺失/损坏，不动真实资产）。
- 实测通过：parent-loading-chapter-audit-20260911.mjs、route-runtime-regression、app-runtime-regression、verify-versioned-audio.test、dev-local-server-range.test、parent-build-guard、parent-runtime-audit、真实 build（16 城 96 线 482 站；yungang.json 字节一致已还原）。
- 预览 HTML `temp/qa/route-preview-20260911-v02.html` 已按生成脚本重新生成，内联修复后逻辑。

### 4. 375/390 无头截图 QA —— 完成

- 脚本 `temp/qa/qa-route-20260914.mjs`（无头 Edge CDP，file://，无可见窗口）。12 张截图 `temp/qa/route-20260914-{375x812,390x844}-{collapsed,open-full,open-scrolled,settings,error,active-chapter}.png` + `route-20260914-qa-report.json`。
- open 与 collapsed 的 12 个 md5 全不同（修复上轮"两张一样不算证据"的问题）；文字稿实测高 7252px@375，延伸到首屏以下；章节行高 44px；章节列表不显示 2.1 编号；settings/error/active 状态均有图有断言。
- 发现（未改源，待父代理定夺）：头部 meta 只有「51 分钟讲解」「5 站」两项，**没有"景点"项**；生成脚本 `temp/qa/gen-route-preview-20260911-v02.mjs:103` 与 HTML 一致。若"景点"指景点名则已在标题，若指数量需补。
- 注意：截图中的 transcript 内容仍是现行 v02 数据（未切换），transcript 时间戳行内仍带 2.x 编号（现行设计如此；章节列表已去编号）。
- 近似声明：无头 Chromium 非微信真机，字体/安全区可能有差异。

### 5. 源缺口与未决项

- C18 未核实（Getty S10/S15 404）；S2、S3、S8、S11、S12、S14、S16 本轮未重新核实（沿用保守表述+往轮核实记录）。
- 未做：音频人工试听、现场路线核验、微信真机测试。
- 待父代理：v04 文稿终审；接受后决定是否切换 current.json/根 manifest/页面数据与重发；头部 meta"景点"项取舍；用户批准云冈后才扩展其他路线。

## 后台进程状态

本轮全部子任务（播放修复、v04 写作、两轮评审、音频生成、截图 QA）均已正常完成，无仍在运行的后台任务、无 cron 任务。无残留服务器进程（截图走 file://，dev server 未长驻）。
