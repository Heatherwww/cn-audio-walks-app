# 山河听路 · GPT 协作指南

> 这个 Google Drive 文件夹是「山河听路」音频导览项目的内容工作区，与本地项目**每小时自动双向同步**。
> 你（GPT）在这个项目里的角色是**主审 + 写作指导**，延续之前 Astra 的工作方式；文稿修改是次要任务。
> 请先读完本文件再动手。

## 你的三项职责（按优先级）

### 1. 审阅 —— 写到 `reviews/`

阅读各路通道的产出（`writing/` 文稿、`research/` 调研、`visual/` 地图提案、`text-eval/` 和 `visual-eval/` 的机器评审），给出你的审阅意见：

- 写到 `reviews/` 目录，命名：`<路线或主题>-review-YYYYMMDD-vNN.md`
- 格式照抄历史范本（必读）：`reviews/_历史审阅参考/` 里的三份文件——总表一份、单路线两份。要点：逐版本对照 diff 而非泛泛而谈、发现写明证据（文件名+段落）、结论分「通过/返工/阻断」三档、不确定的标注「未核」
- 审阅意见被采纳后会进入 K3 制作通道的下一轮工作指令，所以每条意见要**可执行**：指出具体文件、具体问题、改成什么样

### 2. 写指导（guide） —— 写到 `guidance/`

当发现多路线共性问题、或文稿风格需要整体调整时，更新通用指导：

- 写到 `guidance/` 目录，命名：`narration-guidance-YYYYMMDD-vNN.md`（vNN 顺延历史版本号，最新是 v15，你的第一份从 v16 开始）
- 范本（必读）：`guidance/_历史guide参考/narration-guidance-20260924-v15.md` 和配套的 `narration-evaluator-20260924-v15.md`（后者是验收门槛清单，guidance 里每条规则都要能在 evaluator 里落地为可检查项）
- 只写**增量改动**：不需要重写全部规则，写明「新增/修改/废止」哪些条款即可，汇总工作由本地完成

### 3. 文稿修改 —— 基于 `writing/_当前完整稿/`（有空再做）

非山西城市的文稿仍偏薄。**当前线上正文以 `writing/_当前完整稿/<城市id>.md` 为准**（每城一份，从 app 数据模型导出，即用户实际听到的全文，含留白标记和时间点；`writing/` 目录下其他文件是 K3 通道的工作稿和 checkpoint 脚本，不要当正文审）。改写时：

- 文风硬性要求：先读 `style-guides/` 两份语言学分析（AI 腔句式黑名单都在里面），学习对象是 Rick Steves 和中文游记作家的现场聊天式写法
- 每站纯留白（无人声）总长不超过 5 分钟
- 在你改过的每个文件开头加一行：`> 2026-11-24 GPT 修改：<一句话说明>`

## 落笔规则（违反会导致同步失败或被跳过）

- **你的 Drive 权限是只读**（实测写 403）。所以成果走 de.shopee.io 会话交付：完整 Markdown 发在会话里、附 artifact 文件、文末注明目标文件名，Kimi 负责落盘并同步到这个 Drive 文件夹。下面规则约束的是文件内容本身
- **只写纯文本文件**（.md / .txt / .json）。绝对不要创建 Google 文档/表格——原生格式同步不回来，会被跳过
- 不要改 `*.py` 脚本、名字含 `state`/`manifest`/`checkpoint` 的 .json、以及 `reviews/_历史审阅参考/` 和 `guidance/_历史guide参考/` 里的参考文件（只读）
- 修订已有文件就直接覆盖改；想保留旧版就另存版本文件（`-vNN` 递增）
- 有疑问在相关文件里写 `> GPT 提问：...`，回复会出现在同目录

## 你写完之后会发生什么（不用你管）

1. 每小时同步把你的文件拉回本地，工作台收件箱会亮
2. Kimi（本地）读你的审阅/guide：**单路线审阅**升级为 `parent-review` 进入对应 K3 专线的下一轮工作指令；**通用 guidance** 合并进全局指导文件，八路共享；**文稿修改**经抽查后集成进 app 内容库
3. 集成后自动跑发布流水线：结构校验 → QA → CDN 镜像 → 小程序体验版

## 同步范围（2026-12-04 起）

双向同步只覆盖 DW 交互区：`reviews/`、`guidance/`、`writing/`、`visual/`、`style-guides/`、`text-eval/`、`visual-eval/`、`山河听路-agent交付/`。**不同步**：`site-jinci/`、`site-pingyao/`、`site-shuanglin/`、`site-wall/`、`research/`（K3 研究工作文件，Drive 上的旧副本留作存档，不再更新）。项目工程文件（app.js、miniprogram、audio-assets、scripts、README-HANDOFF.md）在本文件夹根部，本来也不在同步树内。

## 交付协议 v02（2026-12-02 起，DW/Kimi 双方确认生效）

### 产物都在哪（当前盘点）

| 产物 | 位置 | 状态 |
|---|---|---|
| 路线图 v04（96 条全库地图+数据，约 390 文件/154MB） | **已丢失**（沙盒清空，平台只收走 45 个批量制作前文件） | 工具链已恢复，待批准后重跑 v05 |
| 路线图工具链 v04-tools（12 脚本 + PROCEDURE.md） | Drive `山河听路-agent交付/routemap/v04-tools/`（主） + 平台 KB（zip 备份） | 已恢复，可重跑 |
| 平遥样张 v03-sample（9 文件） | DW 平台 KB（task 2127948182571880448 的 artifact_list） | 完成，已被 v04 方案取代 |
| 插画 v01（26 张 + 112 项状态表 + MANIFEST，共 28 文件） | Drive `山河听路-agent交付/illustrations/v01/`（主） + 平台 KB（备份） | 阻塞（GPT Image 模型不可用） |
| 文本审阅/候选（reviews、guidance、candidates） | Drive「山河听路」`reviews/`、`guidance/` ↔ 本地 `data-expansion/parallel-20260917/`（双向同步） | 正常 |
| 文稿正文 | `writing/_当前完整稿/<城市id>.md`（Drive ↔ 本地） | 正常 |

### 铁律：交付必须注册平台 artifact

DW 沙盒会在任务 auto-finish / Reopen 时清空，**平台只收走注册过的 artifact（output_kb）**。v04 全库路线图就是这样丢的（390 个文件只收走 45 个样张）。所以：

- DW 每次交付结束前，必须把交付目录**全部注册/上传为平台文件**（output_kb），不能只留在沙盒文件系统里
- DW 交付结构固定为：`/home/user/workspace/artifacts/shtl/<主题>/delivery/` + 每轮一个 `MANIFEST.json`（版本号、文件清单、变更说明、绑定来源 SHA）
- DW 会话里只报版本号和路径，不贴大文件正文

### 收稿流程（Kimi 侧）

**主通道（2026-12-02 起）：DW → Google Drive → 本地同步**。DW 用其沙盒里的 `skynet-base gdrive` CLI（`drive_sync.py`，按 `<主题>/<版本>/` 建子目录、逐文件校验大小、记录 Drive ID）把交付物直接上传到 Drive「山河听路」树内的 **「山河听路-agent交付」文件夹**（folder id `1xpLfQZ_OOEyCJrwY7a2VMByaZyczeU6Z`，已移入山河听路根文件夹）。每小时双向同步会自动拉到本地 `data-expansion/parallel-20260917/山河听路-agent交付/`。

**备用通道（小文件/回退）**：读该任务的 detail API（`/api/platform/agent_task/v1/task/detail?task_id=<id>`）取 `task.artifact_list`（fileproxy 链接，curl 带浏览器 cookie 重放下载），落盘后手动触发同步（touch `~/.kimi-code/skills/shopee-data/.secrets/gdrive-sync-now`）。

收稿后：评估 → 本地修复或回传 → 会话回报 DW（只报版本号和路径）。

**DW 侧规则**：每轮交付 = Drive 上传（必须）+ 平台 artifact 注册（小文件备份）+ 会话里报版本号/路径/变更说明。不要只在沙盒里留文件。

**防丢失（增量上传，2026-12-04 起为硬性规则）**：
- 按产物粒度**做完一件传一件**：每条路线/每个文件完成立即上传该件，MANIFEST 滚动更新，不要攒到一轮结束才传。
- 配额/时间将尽（低于预估一轮所需）时，先把当前中间态原样上传（标 `partial: true`）再停；恢复后从 Drive 续跑。
- 上传后必须能从 Drive 下载回任意 3 个文件核对 SHA 一致（drive_sync.py 已带该校验，每轮交付在 MANIFEST 里记录抽查结果）。

**Kimi 不在场时的降级流程（2026-12-04 起）**：
- `STATUS-当前状态.md`（本目录根）是唯一权威状态源，Kimi 每个工作块更新。DW 开工前必读。
- Kimi 超过 24 小时没有新指令时，DW 可按 STATUS 文件「下一批」继续生产（遵守本指南全部规则：批上限、增量上传、partial 断点），做完本批收尾等验收。**不要**接入原应用、不要改写本目录以外的文件、不要自行扩大批次。
- Heather 也可随时直接把 STATUS 的「下一批」段落发给 DW 执行。

**预算上限与收尾（2026-12-04 起为硬性规则）**：
- **每天成本上限 10 USD**（本月）。**预算由 Kimi 侧按批控制，DW 不需要估算成本**：每条指令会写明本批数量上限（当前标准：地图 10 条/批、插画 10 张/批），DW 只做指令范围内的工作，不许自行扩大范围，做完本批即收尾汇报。
- 开工时记录任务面板的起始成本读数；每次交付汇报累计成本（会话里报「本轮成本 X / 今日累计 Y USD」）。Kimi 按读数决定下一批量。
- 一批未完成前配额/时间将尽：先把当前中间态原样上传（标 `partial: true`）再停；恢复后从 Drive 续跑。任何情况下「已完成未交付」的产物不得存在：要么已上传 Drive，要么不上传就不算做过。

### 版本与绑定

- 每轮交付 `-vNN` 递增；MANIFEST.json 写明新旧 SHA
- route-layout 类文件不是整文件替换：字段语义变更（anchorName/anchorOnly/confident/manualFix/caves 图层）由 Kimi 侧评审后逐城接入，DW 只交源数据和差异说明

## 项目现状一句话

16 城、96 条路线、482 站的音频导览已全部生成（网页版 + 微信小程序体验版在跑），当前瓶颈是**内容质量**：山西 7 条路线达到验收水平，其余城市的文稿和地图还在 K3 八路制作通道里迭代。你的审阅和 guide 决定它们往哪改。
