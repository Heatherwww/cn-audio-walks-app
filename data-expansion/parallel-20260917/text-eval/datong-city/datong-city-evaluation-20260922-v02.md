# 大同古城 v07 复审（text-eval 通道，第二轮）

评估日期：2026-09-22。评估通道：text-eval（独立评估，未修改被评稿，不代表父代理验收；finding 关闭权在父代理）。复审对象：v07（相对 v06 改 4 个播读单元＋2 处章节表＋非播读记录区）。

## 中文结论（≤200字）

决策：**pass**（指示性 93.75，附 1 条 minor）。v06→v07 diff 全量复核：改动与声明一致，仅开场/5.2/5.4/5.5 四个播读单元，无声明外变更。上轮 8 条 minor 中 7 条 fixed_verified——《元史》卷十三原文本轮独立重开逐字相符（至元二十二年"是歲"条），金碑删计数、开场年代换算、标题计数、单章自足、章表对齐、路径修正均落实。F006 部分落实：标签已改单引 [S1]，但本轮重开 S1 见"明英宗赐名善化寺"不含"取教化向善"取义，该细节仍无源（F009）。核验边界：未试听音频、未现场核验；route_pending 外部阻断不变。

## 输入绑定

| 输入 | sha256 |
| --- | --- |
| data-expansion/parallel-20260917/writing/datong-city/datong-city-full-guide-20260922-v07.md（送评稿，writing checkpoint latest_complete 且 hash 匹配） | 81737827adacc88a1f3c176f0145c5ad42b8c033bf5ec133df2ae45408655586 |
| data-expansion/parallel-20260917/writing/datong-city/datong-city-full-guide-20260917-v06.md（diff 比对用） | f12617443a99f15893b9b5655f2e8936835f7d5135162cc1b7c0ab40760777e9 |
| data-expansion/parallel-20260917/text-eval/datong-city/datong-city-evaluation-20260922-v01.md（上轮评估） | c85c24d8b4132ee7325d608c40a050e3cf9db60ccd9dfbca688ee72c8e0689e8 |
| data-expansion/longrun-20260915/datong-city/parent-review-20260917-v11.md（本地点最新父代理，无 v12+） | a1892590210de8119699a17ea6ddca9c9d9549214f569afb81a60075acc9d099 |
| data-expansion/editorial/narration-guidance-20260917-v11.md | 1fd4560b766df6490dd8897a623c7fdb4b4ec21453c9777ca19ba2041015fbb3 |
| data-expansion/editorial/narration-evaluator-20260917-v11.md | 39dba551aaedb85f9cdee7d02220b882939e495d8da6625fe3fd418afbb238ce |

## review_scope

- scope_read：v06↔v07 全量 diff（20 个 hunk，52 行变更，逐一核对）；v07 开场、5.2、5.4、5.5 改动单元及各自前后两段全文（一致性检查）；v07 状态段、章节表、资料与核对记录（S1/S3 条目注、新增 P4 条）、关键断言核对记录（C108–C111）、未决项、v07 定点修订记录、发音表增量、制作边界、Changelog v07 条。
- scope_not_read：v07 未变单元（0.2、1.1–1.3、2.1–2.5、3.1–3.5、4.1–4.5、5.1、5.3、5.6、5.7、6.1）正文本轮未逐字重读——diff 证明与 v06 逐字一致，v06 结论（v01 评估）仍有效；sources.json 台账全文未逐条重读；地图与页面层不属本评估。
- 本轮实际重开来源（2026-09-22）：P4《元史》卷十三世祖本纪十（维基文库）全文——至元二十二年"是歲"条见"集諸路僧四萬於西京普恩寺，作資戒會七日夜"，与 v07 引文逐字相符；至元二十二年=1285 换算独立复核无误。S1 平城区政府善化寺页——"正統十年（1445）明英宗賜名善化寺，一直沿用至今"支持赐名与年份；**不含"取教化向善"取义**（→F009）；同页"金碑２通"为全寺清点口径（与 S3"三圣殿殿内两侧金碑 4 通"冲突成立，C109 记录正确）。
- 路径存在性核验（F007）：`data-expansion/longrun-20260915/datong-city/sources.json`、`…/audio/20260915-full-v01/`（含 intro/closing.mp3 等）、`data-expansion/parallel-20260917/writing/datong-city/sources-ledger-reference-20260921-v01.md` 均实际存在。

## parent_findings_status

- 上轮本通道 finding：F001–F008 处置见下节逐项；7 条 fixed_verified、F006 部分落实（残留转 F009）。关闭权在父代理。
- 父代理 P 系列状态不因本轮改变：v01 评估已列（P001 closed_by_parent；P009 route_pending open；P007 fixed_pending_review；P016–P029 地图/页面层不在文稿范围）。本地点无 v12+ 新父代理反馈。
- writing 通道在册：FR-01（元史转引）随 F003 由本通道独立验证原文存在，fixed_verified；DOC-REF-01 随 F007 fixed_verified。关闭权均在父代理。

## new_regression_checks（v08/v10/v11 对改动单元执行）

1. 新增句抽查（v08）：v07 全部新增/改写播读句均在开场/5.2/5.4/5.5 四处，逐句核源——"至元二十二年，也就是1285年，朝廷召集……"有 P4 直引支撑（主语由"元世祖忽必烈曾下令"降"朝廷"，符合本纪无"命"字原文，C108 记录一致）；"最老的一座已经站了将近一千年"按稿内 1038 题记换算 988 年成立；"两侧立着的金代石碑"有 S3"殿内两侧"支撑；"在这条线上已经出现过两次"为路线内容陈述不预设经历。**例外：5.2"取教化向善的意思"仍无源（F009）。**
2. 修改句前后两段一致性：5.2 前段（金代大普恩寺规模）与后段（四万僧人同聚一寺）衔接不变；5.4/5.5 改动句上下文通读无断裂；开场三处地方年代框架不变。
3. 未变单元声明核验：diff 20 hunk 全部对应已声明改动点（4 播读单元＋章节表 2 处＋非播读记录区），无声明外正文变更；v07 制作边界段"累计变更 19 单元/未变 9 单元"计数与 v06 一致且 v07 新增 4 单元均在已变更集合内，声明属实。
4. 年号/公元换算：至元二十二=1285 ✓（1264+21）；开元 713–741、天会六=1128、皇统三=1143、保大二=1122、大定十六=1176、正统十=1445 沿用 v06 已核值，本轮抽核前四者无误。
5. "未核"后确定指认：5.2 未补"普恩寺即大普恩寺省称"（修订记录明示无来源不补），仅并置呈现；5.5 碑名《大金西京大普恩寺重修大殿记》提供"西京＋普恩寺"字面衔接。不新增 finding，列观察项。
6. 来源算术/范围：S1"金碑 2 通"（全寺清点）与 S3"（三圣殿）殿内两侧金碑 4 通"冲突真实存在，删计数并记录差异的处置符合 v11 保守表述要求；"四万"直引原文"四萬"相符。
7. 动态/现状信息：改动单元不含开放/票务/里程类动态断言；route_pending 声明在稿未变。
8. 口播扫描（改动单元）：无编辑元评论、无口号、无全称保证；"可以想象它当年的体量"为克制推断句式，允许。

## 结构化结果

```json
{
  "schema_version": "1.0",
  "route_id": "datong-city",
  "manuscript": {"path": "data-expansion/parallel-20260917/writing/datong-city/datong-city-full-guide-20260922-v07.md", "version": "v07", "sha256": "81737827adacc88a1f3c176f0145c5ad42b8c033bf5ec133df2ae45408655586"},
  "guidance_version": "20260917-v11",
  "evaluator_version": "20260917-v11",
  "decision": "pass",
  "total_score": 93.75,
  "hard_gates": [
    {"id": "G1", "status": "pass", "finding_ids": [], "note": "改动单元新增断言均有源（P4 直引本轮独立核实）；F009 为无源取义细节，非已证伪，按 minor 处理"},
    {"id": "G2", "status": "pass", "finding_ids": [], "note": "改动单元无路线/通行类指令；route_pending 外部阻断不变（非文本失败）"},
    {"id": "G3", "status": "pass", "finding_ids": [], "note": "无新增传说/假说伪装"},
    {"id": "G4", "status": "not_checked", "finding_ids": [], "note": "本轮纯文字；稿明示既有音频绑定 v03 且 text_revision_pending，v07 不声称匹配 → audio_pending"},
    {"id": "G5", "status": "pass", "finding_ids": [], "note": "无凑时长；改动均为定点修订"},
    {"id": "G6", "status": "pass", "finding_ids": [], "note": "改动单元关键断言可核对（P4/S1 本轮重开）"}
  ],
  "dimensions": [
    {"id": "A", "weight": 25, "level": 3, "weighted_score": 18.75, "evidence": ["P4《元史》卷13 直引本轮独立重开逐字相符；S1 重开确认赐名年份与'金碑2通'口径", "扣分：F009 '取教化向善'取义无源且 C111/S1 条注释误记 S1 支持范围"]},
    {"id": "B", "weight": 20, "level": 4, "weighted_score": 20, "evidence": ["改动单元现场对应不变；5.4 不再预设经历；route_pending 如实"]},
    {"id": "C", "weight": 20, "level": 4, "weighted_score": 20, "evidence": ["资戒会句由转引升直引并补年号，实质信息增强；其余与 v06 同"]},
    {"id": "D", "weight": 15, "level": 4, "weighted_score": 15, "evidence": ["改动句口语自然：'可以按名字记''四万僧人同聚一寺，可以想象它当年的体量'"]},
    {"id": "E", "weight": 10, "level": 4, "weighted_score": 10, "evidence": ["F001/F008 修复后标题计数与章表问题均与正文一致"]},
    {"id": "F", "weight": 5, "level": 4, "weighted_score": 5, "evidence": ["F005 修复后 5.4 随机入章可独立成立；发音表补'至元'"]},
    {"id": "H", "weight": 5, "level": 4, "weighted_score": 5, "evidence": ["F007 修复后台账/音频/对照表路径均可对应实际文件；C108–C111 修订记录完整"]}
  ],
  "coverage": {
    "chapters_total": 28,
    "chapters_read": ["开场","5.2","5.4","5.5（改动单元全文+前后两段）","其余 24 单元经 diff 证明与 v06 逐字一致，沿用 v01 评估结论"],
    "key_claims_total": 6,
    "key_claims_verified": 5,
    "unverified_claim_ids": ["F009 '取教化向善'取义（S1/S3 均无）"],
    "sources_opened": ["P4 元史卷13（维基文库 2026-09-22）","S1 平城区政府善化寺页（2026-09-22）"],
    "sources_unavailable": [],
    "random_entry_chapters": ["5.2","5.4（跨章指代修复验证）"],
    "audio_reviewed": false,
    "field_verified": false
  },
  "chapters": [
    {"id": "开场", "object": "路线与三处国保", "core_question": "这条路线怎么走、会讲到什么", "status": "pass", "finding_ids": []},
    {"id": "5.2", "object": "寺院历史", "core_question": "一座寺的三个名字", "status": "revise", "finding_ids": ["F009"]},
    {"id": "5.4", "object": "三圣殿建筑", "core_question": "檐下那朵'花'是什么构件", "status": "pass", "finding_ids": []},
    {"id": "5.5", "object": "华严三圣与朱弁碑", "core_question": "一个南宋使臣的十七年", "status": "pass", "finding_ids": []},
    {"id": "其余24单元", "object": "见 v01 评估", "core_question": "见 v01 评估", "status": "pass", "finding_ids": []}
  ],
  "findings": "见下节（F001–F008 处置＋F009）",
  "keep": ["5.2 资戒会句由转引升级为直引并补年号公元，主语降'朝廷'贴合本纪体例，是 F003/FR-01 的教科书式处置", "5.5 金碑删计数改'两侧立着的金代石碑'，两源冲突如实入 C109 不拼合解释", "开场'最老的一座已经站了将近一千年'换算准确且比旧句更有现场感"],
  "revision_order": ["F009（删取义或补源，并同步修正 C111/S1 条注释）"],
  "unresolved": ["route_pending 步行连通证据待补（外部阻断，非文本失败）", "F009 待修订", "旧音频 20260915-full-v01 继续 text_revision_pending，文本批准前不重制"]
}
```

## F001–F008 逐项处置（对新稿原文，关闭权在父代理）

| ID | 处置 | 新稿证据 |
| --- | --- | --- |
| F001（5.2 标题计数） | **fixed_verified** | 播读标题与章节表均改"一座寺的三个名字"；正文改名链三环（开元寺→大普恩寺→善化寺）一致 |
| F002（金碑计数冲突） | **fixed_verified** | 5.5 改"两侧立着的金代石碑。[S1][S3]"（S3"殿内两侧"支持位置，不计数）；C109＋S1/S3 条目注记录两源口径冲突；本轮重开 S1 确认"金碑２通"为全寺清点，冲突成立，删计数为正确保守处置 |
| F003（元史转引） | **fixed_verified** | 补开《元史》卷十三原文升级直引 [P4]：至元二十二年"是歲"条"集諸路僧四萬於西京普恩寺，作資戒會七日夜"本轮独立重开逐字相符；补"至元二十二年，也就是1285年"换算无误；主语降"朝廷"符合原文；C108 记录一致。FR-01 同项关闭验证 |
| F004（开场年代概括） | **fixed_verified** | 改"最老的一座已经站了将近一千年"；2026−1038=988 与句意一致 |
| F005（5.4 预设经历） | **fixed_verified** | 改"斗栱在这条线上已经出现过两次"；随机入章测试 5.4 首段可独立成立 |
| F006（赐名句标签范围） | **部分落实 → F009** | 标签已改单引 [S1]，S3 不再超范围引用；但本轮重开 S1 仅见"明英宗赐名善化寺，一直沿用至今"，不含"取教化向善"取义——见 F009 |
| F007（相对路径失效） | **fixed_verified** | 状态段/资料与核对记录/关键断言核对记录三处台账路径与两处音频路径均改明确路径；对照表文件实际存在（5053 字节）；DOC-REF-01 同项关闭验证 |
| F008（1.3 章表问题） | **fixed_verified** | 章节表核心问题改"上寺下寺怎么分、各看什么"，与正文回答范围一致 |

## F009（minor / source / 5.2 第2段）

- 引文："明正统十年，1445年，明英宗赐名'善化寺'，取教化向善的意思，这个名字一直用到今天。[S1]"
- 问题："取教化向善的意思"取义细节无源：本轮重开 S1 全文仅"正統十年（1445）明英宗賜名善化寺，一直沿用至今"，不含取义；S3 亦无（v01 已核）。且 v07 台账 C111/S1 条目注记"赐名细节'明英宗赐名、取教化向善'仅由本条支持"——该注释对"取教化向善"部分不成立，属台账记录误差（v11：来源实际支持内容须与记录一致）。
- 依据：verified_fact（S1 原文 2026-09-22 重开逐句核对）。
- 影响：单独点播 5.2 的听者得到一个无来源的名称释义；取义本身符合常训、风险低，故为 minor。
- 最小修订：删"取教化向善的意思"（句意仍完整），或补可核来源后保留；同步修正 C111 与 S1 条目注中"取义由本条支持"的记录。
- 验收：修订句与 S1 原文对照；台账注释与来源实际支持一致。影响音频章节：5.2（未制作）。

## 外部未核项与边界声明

- route_pending：华严寺→九龙壁→善化寺步行衔接连通证据未补（外部阻断，文本侧已回避承诺）；解除前不制作正式音频、不接入。
- 本轮未重开 H1–H11/S2–S7/J1–J5 其余来源（v06 未变部分沿用 v01 评估的抽样核验结论，其未核清单不变）。
- 旧音频 20260915-full-v01 继续 text_revision_pending；v07 不声称与任何音频匹配（audio_pending）。
- 本评估为文字评估意见，待父代理审定；v06 的 pass（88.75）与 v07 的 pass（93.75）分别绑定各自 hash，不互相覆盖。
