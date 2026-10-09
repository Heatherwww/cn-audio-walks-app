# 悬空寺线全稿独立评估 v02（text-eval 通道）

评估日期：2026-10-08。评估通道：text-eval（独立文稿评估，K3/max）。性质：评估意见，待父代理审定；不自称正式验收，不关闭任何父代理问题，不修改被评稿。本轮为第二轮复审（复审规则：逐项关闭或保留旧 finding，并检查修改是否引入新问题）。

## 中文结论（≤200字）

决策：**pass**（指示性总分 95.0，不作验收依据）。12 章逐章全读，v04/v02/v01/v01/v01→v06/v03/v03/v03/v03 全量 diff 逐行账户化，与更新记录一致、无未声明新增。上轮 2 条 major（F001/F002）与 7 条 minor 全部 fixed_verified；父代理 0923-v01 七项与 0924-v01 四项对稿属实，fixed_pending_review；S3/S4/S7 今日重开逐字相符。新增 2 条 minor（F010/F011）。route_unverified 外部阻断维持，解除前不制作正式音频、不接入。

## 输入绑定（送评稿均已在 research checkpoint completed_units 登记，hash 本轮复算匹配）

| 输入 | sha256 |
| --- | --- |
| data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station1-20261008-v06.md（ch00–ch03） | 4dd197490a9993faa02fdeb160b9b28faf61acde9980ad6a8c10f30159d8b42f |
| data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station2-20261008-v03.md（ch04–ch05） | 88c81ed742eecd5b29d5c77a882a5f80b97370579c7109c376f94a6924637fe2 |
| data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station3-20261008-v03.md（ch06–ch07） | f0e7b298022a37fb8867c9c5fecec3b6fa943b40eda48feaf58856cf56eeb956 |
| data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station4-20261008-v03.md（ch08–ch09） | 103d20222947828a6e5cf263b316bab033d571726bbea8db2139df6253319606 |
| data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station5-20261008-v03.md（ch10–ch11） | e7701452be5ae111f9a9c496b17b9a3d5e843eda0307e3e18ec82f26d47306c0 |
| data-expansion/parallel-20260917/research/xuankong-temple/outline-20261008-v06.md（章节表） | 2e489c640dc54797c55b863a4f4fc06fb7e1dfb424f15d84e02df0b2321dc43c |
| claims-20261008-v10.md（正文绑定台账） | 3993b8f5cca02c21b50d636a96e8b0f5976a365a653bc481b3e8d893781c25da |
| claims-20261008-v11.md（地图单元增量，无正文断言变化） | 041fa9fbf178a2a986d1d2c6d736506c9d9bf599d408e4731a22fb57a85f816c |
| sources-20261008-v07.md | 554ada435486c948a23f49a747c1354fb5a90ff4de37fb7ad04fba7a166d17df |
| gaps-20261008-v07.md / gaps-20261008-v08.md（v08 为地图增量） | c8060696918d835c390540e95426765da0225211203420341fb82050cb09ed9f / 60862497b54bcb715ae324de7d8c9c3efe9bb8e97a51e71cb277910e27ae35c5 |
| data-expansion/longrun-20260915/xuankong-temple/parent-review-20260917-v01.md | 6c2db577c07478f57ba658407331f21c3bf71f729c8a205e42a4586426ac51f9 |
| data-expansion/longrun-20260915/xuankong-temple/parent-review-20260917-v02.md | bbc6819add526eb6fcc5a5a9cfdd20187173b72c13fd28557dc39d33712a6240 |
| data-expansion/longrun-20260915/xuankong-temple/parent-review-20260923-v01.md（本轮实读；正文主审 needs_revision） | 83c6be18f84ac8240fd93763bdd37c8e5e3afb3bbfdd6ec74074350ea459b107（research checkpoint 记录；本通道复算一致） |
| data-expansion/longrun-20260915/xuankong-temple/parent-review-20260923-v02.md（地图域 XK-M001–003，登记不评） | 126bf91efc893e807f552c23f08dfe15887372202d7243c2bfcf16c1d0c9a46c（同上） |
| data-expansion/longrun-20260915/xuankong-temple/parent-review-20260924-v01.md（本轮实读；XK-PH001–004） | a774b45bcbecaed445407f6328faef024f3a0d76a0733ff4d0bfaa0f47c5e759（同上） |
| data-expansion/editorial/narration-guidance-20260924-v15.md | 2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023 |
| data-expansion/editorial/narration-evaluator-20260924-v15.md | ba0aac90e063472d80cccc0b0ec4d7987db2a7716a7556c1f180332217fc1746 |
| 上轮评估 text-eval xuankong-temple-evaluation-20260922-v01.md | b8d6ccfebc7a13209169b2b2ed91b54fadaeebc3c7fa0706360c5fffde2faca9 |

评估截止时本地点父代理最新版为 20260924-v01（文本域）；0923-v02 为地图域。中间稿组 station1 v05／station2 v02／station3 v02／station4 v02／station5 v02＋outline v05（处置本通道 F001–F009 的版本）本通道未单独评估即被 2026-10-08 稿组取代，按先例（datong-wall v13、jinci v02/v03）不补评；其全部改动经 diff 链核验已并入当前稿组账户。

## review_scope

- scope_read：五站稿 v06/v03/v03/v03/v03 全部 12 章正文＋章节信息＋发音表＋制作备注全量；outline v06 全表；claims v10/v11、sources v07、gaps v07/v08 全读；parent-review 0917-v01/v02、0923-v01/v02、0924-v01 全读；双规则 v15（任务书内嵌全文 727 行本轮开卷重读，acfce41d…）；上轮评估 v01 重读。旧稿 diff：v04→v06（station1）、v02→v03（station2）、v01→v03（station3/4/5）、outline v04→v06，全部 hunk 逐行核对。
- scope_not_read：dynamic-20261006/ 快照原件（研究通道证据层；本通道以今日独立重开原页代替复核）；claims v01–v09 全文（增量链，以 v10/v11 与正文标记交叉核对）；地图提案 v02 与四态截图（属 visual-eval 复核范围，本通道仅登记）；geo-20260922/ 原始查询文件。
- 本轮无音频，audio_reviewed=false；field_verified=false。

## 本轮实际重开的来源（2026-10-08，均全文）

- S3 购票须知（byhs.net.cn/culture_detial/204.html）：今日重开。逐字核验："每日登临票控制在2475张以内"（2026-04-01 起）、"今后将逐年减量供给"、"悬空寺为纯木质悬挑结构古建筑""为加强文物保护"、第四条"登临需同时购买入园票、登临票"、第二条线上 1200 张含免费票 150（60 周岁以上）／线下 1275 含免费票 200（免费票计入配额）、第六条"北岳云游"小程序与实名制、健康提示整段（70 周岁以上／100 公斤以上／心脑血管疾病如高血压冠心病脑卒中／中重度呼吸系统疾病／不宜登高剧烈运动／恐高晕眩）——ch00/ch04/ch11 全部相关句相符，XK-43 成立。
- S4 预约规则调整公告（byhs.net.cn/culture_detial/264.html）：今日重开。逐字核验："线上仍可预定7日内登临票，且登临票总量为1200张不变"＋两时段（当天 7:20–18:00 配额 600／前一天 20:00–23:00 配额 600，票种含 60 周岁以上免费票）——XK-42 成立：6 月调整的是预约时段与配额，7 日预售期未变；ch04"可以约七天以内的票"与现行规则一致。父代理 0923-v01 所记"S4 已记当天/前一天放票"经原文核对确为时段与配额调整，新旧政策对照结论本通道独立复核成立（仍待父代理确认关闭）。
- S7 门票信息（byhs.net.cn/Travel_Guide/1.html）：今日重开。逐字核验：2025-01-01 起统一游客中心购票/停车/摆渡车、景区禁止携带宠物、登临票线上每天 7:20 开始、预售 7 天内、限购规则（每单两张成人一张半价两张免费；一周 1 次一月 2 次登临票）、第（6）条"60 周岁以上游客……悬空寺登临须购买 0 元票"——ch00"票可以免费，但不能少"与 ch04"零元的免费票……票包含在每天的限量配额里"均相符（配额依据 S3 第二条＋S4 配额票种）。
- S1/S2/S8 本轮未重开：其支撑的引文与断言簇在 diff 中逐字未变（"碗口粗的木柱支承""三组""危楼耸起、对峙而立""最高层的三教殿内……共居一室""恒山文化传承"、徐霞客四处引文），沿用 2026-09-22 本轮重开逐字核验记录（见 v01 coverage）；变更句全部落在票务域，已由 S3/S4/S7 今日重开覆盖。

## parent_findings_status（逐条对新稿原文，关闭权在父代理）

0923-v01 文本项（审的是中间稿组 v05/v02…，本轮对当前稿组复核）：

- XK-P006【0923 仍未关闭】ch02 天沟句：v06 已整句删除（diff 确认正文、outline v06 章表、发音表"天沟"条目同步移除；播读区检索"天沟/据现代资料"零命中，仅存于制作备注修订记录）。研究区保留（gaps v07 第 2 条）。fixed_pending_review。
- XK-P010【必须修改】ch09 比高句：v03 已删"但三教殿的位置比它们都高"；现文"全寺位置最高的一座建筑，是三教殿【S1】……和南北两座高楼是同一种屋顶形制【S1/S2】"——只保留 S1/S2 各自支持的"位置最高"与"同为歇山顶"两个独立事实，未重建相互高度关系或第三座独立楼拓扑。ch01 回廊句证据层级在 claims v10 XK-44 分层记录。fixed_pending_review。
- XK-P011【必须修改】ch05"不是硬钉在石头上"、ch08"飞"字引申"不贴崖壁/架在半空"：两句均已删（diff 确认；播读区检索零命中）。ch05 保留"依岩结构，而不为岩石累"引文＋平实释义；ch08 只保留 S2 引文。fixed_pending_review。
- XK-P012【必须修改】票务口径：ch00 与 ch04 统一为"两道票＋60 周岁以上等免费但不能少/0 元票占配额"（S3 第四条＋S7(6)＋S3 第二条，今日三源重开逐字成立）；"可约七天以内的票"经 S4 原文核对保留成立；"偶尔调整"含混句已删，统一"以小程序当天公示为准"。fixed_pending_review（新旧政策对照结论待父代理确认，本通道独立复核相符）。
- XK-P007【0923 指反复】ch10：审稿式说明句与"同一面崖壁上的同一座寺"均已删；现文仅"相传就是李白写下的""传说归传说"自然归属，无共同见证表述。fixed_pending_review。
- XK-P004/P008【0923 仍未关闭】停驻指令：ch05"找不挡人位置/站在梁下"、ch06"先在边上站一站"、ch09"一个一个看过去"全部删除（diff 确认）；ch05–ch09 一律"行走中听"，观看改条件式（"走到殿阁底下的时候，抬头看一眼""殿门开着的话"），章节信息注明不设停驻要求。残余指令均为条件触发的行走短提示，符合 0923-v01"行走时只留短提示"口径。fixed_pending_review。
- XK-P013【深度与估时】：时长全部改按清洗后播读字数重算并标"估计"（每分钟约 250 字、未实测，旧区间作废）；本通道独立复算：12 章字数与"合计 4242 字／约 17.0 分钟"逐章全符（详见 F011 口径说明）。ch00（规则＋官方动机）/ch04（操作细节）/ch11（只点规则）分工落实，S3 四句全文仅在 ch00 播读一次，跨章无同义解释复现。fixed_pending_review（是否扩章留父代理决定，本通道不代答）。
- 0923-v01 评估反馈（殿门开着≠可进入/看见全部；审核须含隐含站位与跨章复现）：ch07 现文"如果经过雷音殿、殿门开着，可以对照……看一看望得见的塑像"，观察范围已限"望得见"✓；本通道本轮已做播读区全稿检索（天沟/硬钉/同一面崖壁/可以进去/北楼那一章/见方/整整齐齐/比它们都高/一个一个看过去/不挡人的位置/站在梁下/据现代资料等 16 模式零命中播读区）落实跨章复现扫描。fixed_pending_review。

0924-v01 图版与台账项：

- XK-PH001：ch10 标题改"寺下题刻"、正文改"寺下岩石上的两个大字"；ch09 末句同步"寺下的岩石上"；播读区"峭壁/崖壁上的两个大字"零命中。claims XK-41 已修订。fixed_pending_review（近行路线与观景点仍待核，gaps v07 第 12 条，正文未写行进指引✓）。
- XK-PH002：ch05 停驻指令全清（见 XK-P004/P008 条）。fixed_pending_review。
- XK-PH003：claims v10 XK-44 已建"图像形态证据 vs 文献结构说明"分层；正文结构/身份/方位断言仅依 S1/S2；ch01 回廊升为照片形态佐证、方位归属维持开放。fixed_pending_review。
- XK-PH004：sources v07"公开渠道已尽"已改为已查渠道清单（Bing/DuckDuckGo/archive.org/知网读秀权限），并明示"无果不表示资料不存在"。fixed_pending_review。

0917-v01/v02 旧项维持（本轮逐条对新稿复核，处置仍成立）：XK-P001（ch03 未核后无确定指认✓）、XK-P002（全稿无栈道/寺先后断言✓）、XK-P003（ch02 无都城句，大道仅说明代行程✓）、XK-P005（ch00 无峡谷视线预设✓）、XK-P009（2010 排名与保护年表未进正文✓）——fixed_pending_review 维持；v01 待验证四项维持 verified_and_restored_pending_review。

地图域（0923-v02，XK-M001–003 及 VE-XK-01–06）：属 visual-eval 复核范围，本通道仅登记——research checkpoint 报成图提案 v02 四态渲染已处置，是否成立由 visual-eval 按输入 hash 复核，本评不为其背书。

## F001–F009 复核（上轮 finding，逐条对新稿原文）

- F001（major，ch02"金、"无源）：已删，现文"后经历代重修，今天看到的殿阁，主要是明清时期重建、重修留下来的。【S1】"贴 S1 原文；全稿无金代重修断言。fixed_verified。
- F002（major，ch07"后面北楼那一章"）：已改"后面全寺最高处那一章专门讲"；播读区"北楼"仅剩 ch01 南北并陈（S2 支撑）一处。fixed_verified。
- F003（minor，outline ch09 核心问题）：outline v06 已改"三教殿里供的是谁、'三教合一'说的是什么"。fixed_verified。
- F004（minor，ch09 谷底视角）：已改回忆式"从谷底看时"。fixed_verified。
- F005（minor，ch11×ch00 逐字重复）：ch11 已压缩为指代式"购票须知里那条每天限量的安排"，跨章逐字重复清零；取舍曾注明交父代理，父代理 0923-v01 XK-P013 进一步要求分工，现处置与该要求一致。fixed_verified。
- F006（minor，间数三口径）：ch01/ch06 统一"四十来间"（ch06 两处），ch07"全寺四十间殿阁"保留县政府归属。fixed_verified。
- F007（minor，ch03 石坎释读添加）：现文"大小四五尺，一丈来深，上下排列在崖壁上"与 S8 逐字对应。fixed_verified。
- F008（minor，ch00 规定感受）："不必觉得遗憾"已删，保留 S3 支撑陈述。fixed_verified。
- F009（minor，ch07 进入承诺）：已改"如果经过雷音殿、殿门开着……望得见的塑像"，并经 0923-v01 评估反馈再收紧。fixed_verified。

## new_regression_checks（v08–v15 必查项执行记录）

1. v08 新增句审查：本轮新增/加强断言仅票务域（ch00 第一件、ch04 第一道票段与免票句），全部由 S3/S4/S7 今日重开逐字支持；其余变更为删除或措辞降级，无新增史实。修改句前后两段一致性：ch00/ch02/ch04/ch05/ch06/ch09/ch10/ch11 改动点上下文重读，无断裂、无遗留指代悬空。
2. v10 不确定性贯彻扫描："未核/不确定"之后无确定指认——ch03 石坎、ch10 刻制年代、ch09 方位归属、ch07 殿名楼座均保持开放口径；播读区检索 16 个被删表述模式零命中（见 parent_findings_status 末条）。
3. v10 先后比较两端年代：ch10"隔了将近一千年"共同见证句已删；现存先后表述（李白唐→徐霞客明、"三百多年前"、"近四百年前"）两端年代各自有据。
4. v10 逐章地点元数据×观察条件：ch00 到达前无现场预设✓；ch01/02/03 谷底✓；ch04 上寺前任意位置✓；ch05–ch09 行走中听＋条件式观看✓（ch09"从谷底看时"为回忆式✓）；ch10/11 寺下✓。随机入章测试：ch00、ch01、ch05、ch06、ch09、ch11 跳入均自足；跨章指代（ch07→ch09、ch10→ch11、ch11→ch00 限量规则）均可还原。
5. v12 口播审稿腔扫描：播读区"没有核实到/官网没写/不作定论/不替它编/出处"类检索——ch03"我们没有核实过……要以现场为准"为唯一命中（见 F010）；其余"以小程序当天公示/当天公告为准"为面向游客的实用指引，不计。
6. v12 时长口径：逐章独立复算（脚本剔除来源标记与章节信息）——各章"播读约 N 字"与复算值逐章全符，合计 4242、4242/250≈17.0 分钟全符；口径实际含标点（纯汉字 3680），稿面方法说明未声明这一点（F011）。语速假设 250 字/分钟已注明、未实测已声明✓。
7. v13 跨章回归：被删内容（天沟、比高、硬钉、飞字引申、同一面崖壁、进入承诺、停驻指令）未在他章复现✓；新旧票务政策按 S3/S4/S7 生效范围对照后统一✓。
8. v13 算术/范围/限定词：2475＝线上 1200＋线下 1275（S3）✓；"两千四百七十五张以内"✓；11＋5＋1 殿阁统计保留"县政府的介绍还数过一遍"归属✓；"这八个字"（形体丰满、神态感人）计数复核＝8✓；"一千四百多年前"对 S1（约六世纪）/S2（471–523）均保守成立✓；"四十来间"兼容 S1"四十余间"/S2"40间"✓。
9. v15 图版边界：正文无照片级细节断言（面容衣纹不写）；照片证据仅存在于台账层（XK-40/XK-44）且分层口径与 0924-v01 一致✓；"寺下岩石"表述与主审逐张复核结论一致✓。
10. 同 hash 去重：本评对象 hash 组系首次评估；被取代中间稿组不补评，改动经 diff 链账户化✓。

## guidance_updates_proposed

- 建议 v12 时长口径补一条：字数统计须声明是否含标点（或统一口径）。本稿"播读字数"实际含标点（4242），纯汉字口径为 3680（约 14.7 分钟）；两口径时长结论方向一致，但方法说明应让复核者无需反推。

## 结构化结果

```json
{
  "schema_version": "1.0",
  "route_id": "xuankong-temple",
  "manuscript": {"path": "research/xuankong-temple/ 五站稿（station1 v06／station2–5 v03）＋outline v06", "version": "20261008 稿组", "sha256": "见输入绑定表（六份，本轮复算与 research checkpoint 一致）"},
  "guidance_version": "20260924-v15",
  "evaluator_version": "20260924-v15",
  "decision": "pass",
  "total_score": 95.0,
  "hard_gates": [
    {"id": "G1", "status": "pass", "finding_ids": [], "note": "票务域新增断言今日三源重开逐字相符；S1/S2/S8 支撑句 diff 逐字未变沿用 0922 核验；无已证实关键事实错误；F001 无源断言已删"},
    {"id": "G2", "status": "pass", "finding_ids": [], "note": "文本层：未核停驻/进入/通行指令已清零，残余均为条件触发短提示；无虚构方向；外部阻断 route_unverified（寺内动线/检票口/可停驻处）单列维持，解除前不制作正式音频、不接入"},
    {"id": "G3", "status": "pass", "finding_ids": [], "note": "李白题刻'相传'自然归属、徐霞客猜想明说推测、始建双说并陈、三教合一形成时点留白；天沟转引已出正文"},
    {"id": "G4", "status": "not_checked", "finding_ids": [], "note": "本轮纯文字、无音频，标 audio_pending；不判 fail"},
    {"id": "G5", "status": "pass", "finding_ids": [], "note": "时长按清洗后播读字数重算并标估计，旧人工区间作废；无凑时长段落；约 17 分钟短于一小时方向值已如实说明并留父代理决定"},
    {"id": "G6", "status": "pass", "finding_ids": [], "note": "主线关键断言均可追溯至官方/原始来源；承重分工、天沟等缺口留研究区未动摇主线"}
  ],
  "dimensions": [
    {"id": "A", "weight": 25, "level": 4, "weighted_score": 25, "evidence": ["S3/S4/S7 今日重开逐字相符（XK-42/XK-43 独立复核成立）", "78vs80 冲突不计数、造像面容不写、间数兼容口径带归属"]},
    {"id": "B", "weight": 20, "level": 4, "weighted_score": 20, "evidence": ["12 章按可辨认对象组织，停驻/进入指令全部清除或条件化", "ch05–ch09 行走中听，ch09 回忆式视角修复", "route_pending 声明在章节信息层不进口播"]},
    {"id": "C", "weight": 20, "level": 4, "weighted_score": 20, "evidence": ["选址/结构（官方层级）/分区/三教合一/徐霞客语境均给到证据允许的实质解释", "删天沟后 ch02 仍有凹崖选址＋双说并陈实质内容"]},
    {"id": "D", "weight": 15, "level": 3, "weighted_score": 11.25, "evidence": ["'传说归传说'式自然归属替代审稿说明，无模板开场与升华", "F010：ch03 播读区残留一处工作过程句式"]},
    {"id": "E", "weight": 10, "level": 4, "weighted_score": 10, "evidence": ["限票信息 ch00/ch04/ch11 三章分工无逐字重复", "章表问题均被各章实质内容回答（ch09 问题已改可答）"]},
    {"id": "F", "weight": 5, "level": 4, "weighted_score": 5, "evidence": ["发音表齐备（倒马关两读已标待确认），数字全按读法规范化", "'这八个字'计数复核无误"]},
    {"id": "H", "weight": 5, "level": 3, "weighted_score": 3.75, "evidence": ["播读/不播读边界清楚、ID 稳定、时长可复现", "F011：字数口径含标点未在方法说明中声明"]}
  ],
  "coverage": {
    "chapters_total": 12,
    "chapters_read": ["ch00","ch01","ch02","ch03","ch04","ch05","ch06","ch07","ch08","ch09","ch10","ch11"],
    "key_claims_total": 36,
    "key_claims_verified": 34,
    "unverified_claim_ids": ["ch01 南北楼方位归属（低优先开放，正文未依赖）", "ch10 题刻载体精确表述（独立巨石或崖脚石壁，低优先开放，正文'岩石'兼容两说）"],
    "sources_opened": ["S3","S4","S7"],
    "sources_unavailable": ["S1/S2/S8 本轮未重开（支撑句 diff 逐字未变，沿用 2026-09-22 核验记录）", "S5/S6/S9/S15–S17（未进现行播读或研究区）"],
    "random_entry_chapters": ["ch00","ch01","ch05","ch06","ch09","ch11","ch03(跨章)","ch07(跨章)","ch10(跨章)"],
    "audio_reviewed": false,
    "field_verified": false
  },
  "chapters": [
    {"id": "ch00", "object": "到达前任何位置", "core_question": "这条线怎么走、票怎么办", "status": "pass", "finding_ids": []},
    {"id": "ch01", "object": "峡谷与全寺远观", "core_question": "这座寺长什么样、为什么看起来悬着", "status": "pass", "finding_ids": []},
    {"id": "ch02", "object": "内凹崖壁与寺顶山体", "core_question": "选址怎样帮木寺活到今天", "status": "pass", "finding_ids": []},
    {"id": "ch03", "object": "峡壁（石坎今存未核）", "core_question": "徐霞客进峡时还看到了什么", "status": "revise", "finding_ids": ["F010"]},
    {"id": "ch04", "object": "无特定对象（上寺前）", "core_question": "登寺前要做哪些准备", "status": "pass", "finding_ids": []},
    {"id": "ch05", "object": "殿阁底部横梁与支承木柱", "core_question": "木头怎样把寺挑在崖上", "status": "pass", "finding_ids": []},
    {"id": "ch06", "object": "山门内全寺物理格局", "core_question": "先看哪里、格局怎样排布", "status": "pass", "finding_ids": []},
    {"id": "ch07", "object": "南楼外观与殿内塑像", "core_question": "一座寺里怎么容下道与佛", "status": "pass", "finding_ids": []},
    {"id": "ch08", "object": "连接南北楼的栈道", "core_question": "人怎样在崖壁上移动", "status": "pass", "finding_ids": []},
    {"id": "ch09", "object": "三教殿及三尊像", "core_question": "三教殿里供的是谁、'三教合一'说的是什么", "status": "pass", "finding_ids": []},
    {"id": "ch10", "object": "寺下岩石上的'壮观'题刻", "core_question": "这两个大字是谁留下的", "status": "pass", "finding_ids": []},
    {"id": "ch11", "object": "回望全寺", "core_question": "'天下巨观'说的是什么、今天的寺怎样被保护", "status": "pass", "finding_ids": []}
  ],
  "findings": "见下节 F010/F011（本轮新增）；F001–F009 全部 fixed_verified",
  "keep": ["ch11 先崖后寺语境还原并落回现场观察顺序（维持，勿动）", "ch05 碗口粗官方描述转现场寻找任务且不越界承重（维持，勿动）", "ch07 雷音殿条件式观看＋'望得见的塑像'范围限定（0923 评估反馈的范例处置）", "ch10 '相传/传说归传说'自然归属替代审稿式说明"],
  "revision_order": ["F010","F011"],
  "unresolved": ["route_unverified 外部阻断：寺内动线/检票口/可停驻处/单行未核实（gaps v08 第 1 条），解除前不制作正式音频、不接入", "XK-22 坐标冲突未决（地图域）", "题刻近行路线与观景点未核（gaps 第 12 条）", "承重力学/27根/1978换梁/1991重镌/天沟留研究区（gaps 第 2/5 条）", "造像总数 78vs80 未决（稿内不计数）", "纯讲解约 17 分钟是否扩章留父代理决定"]
}
```

## Findings 明细（本轮新增）

### F010（minor / tone / ch03 第5段）

- 引文："今天，这面峡壁上还能不能找到当年的石坎，我们没有核实过。您在现场可以留意两侧崖壁，但对不对得上游记里的描述，要以现场为准。"
- 问题："我们没有核实过……要以现场为准"是工作过程陈述进播读（v06"不把工作日志播给游客"、v12"口播不朗读审稿过程"条款范围）。句子的现场功能（邀请观察、不确定边界）本身是必要的，问题在于以制作方核查过程为主语的表达方式。
- 依据：editorial_judgment。说明：该句在 0917-v01 与 0923-v01 两次主审中均未被要求删除（XK-P001 的定点是删确定指认，已执行），本条是按 v12 通用条款的提示性 finding，是否改写由父代理定。
- 最小修订：如需改，可改为以游客为主语的不确定性表达，如"今天还能不能找到这些石坎，留给您在现场留意"——不引入新事实。
- 验收：改写后 ch03 不确定性仍保留、无确定指认复现。影响音频章节：ch03（未制作）。

### F011（minor / production / outline v06 时长与取舍说明 × 各站章节信息）

- 引文："各章时长按清洗后播读文本逐章字数计算（剔除来源标记与章节信息；数字已按读法规范化为汉字读法）"。
- 问题：本通道独立复算确认各章字数与合计 4242 逐章全符，但该口径实际计入标点（纯汉字口径为 3680，对应约 14.7 分钟）；稿面方法说明未声明标点是否计入，复核者需反推才能重现。
- 依据：verified_fact（本通道脚本复算：含标点 4242 全符；纯汉字 3680）。
- 影响：不影响时长结论方向（约 15–17 分钟区间、未实测声明均成立），仅口径透明度。
- 最小修订：在 outline 时长说明处补一句口径声明（是否含标点），或改标两口径。
- 验收：下一版时长说明可让第三方不依赖反推复现字数。影响音频章节：无（文字口径）。

## Keep（写得好的地方，勿再动）

1. ch11"天下巨观"按 S8 原文语境还原（先崖后寺），并落回"先看崖的陡，再看寺怎样收进崖的凹陷里"的现场动作（自上轮保持）。
2. ch05 把官方"碗口粗"描述转成行走中的寻找任务，结构表述停在官方层级，不越界承重分工（XK-P006 口径稳定）。
3. ch07 雷音殿句"如果经过雷音殿、殿门开着……看一看望得见的塑像"——条件式＋观察范围限定，是 0923-v01 评估反馈的范例处置。
4. ch10"相传""传说归传说"自然归属替代审稿式说明（XK-P007 反复问题的正确解法），且未以词汇替换冒充修复。

## 外部未核项与边界声明

- route_unverified（外部阻断，非文本失败）：寺内游览顺序、检票口、是否单行、可停驻处均未核实（gaps v08 第 1 条）；正文已按可辨认对象＋条件式短提示组织。解除前不制作正式音频、不接入页面。
- 地图域（XK-M001–003/VE-XK-01–06 处置、成图提案 v02 四态截图）属 visual-eval 复核范围，本通道仅登记不背书。
- 本评估为文字评估意见；音频未试听（audio_pending）；评估意见待父代理审定，finding 关闭权在父代理。指示性总分 95.0 不作验收依据。
