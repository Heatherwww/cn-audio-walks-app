# datong-wall 独立评估 · 2026-09-22 v04（v12 新 hash 复审；v11 内容首轮评估）

**决策：pass（文字评估意见，91.3）。** v12 已进 site-wall checkpoint 且 hash 匹配（84eef290…），受理为送评稿；v11 内容本通道此前从未评估，本轮按 v12 全稿首轮全量处理。v03 判 reject 的三项 G2 具体文本行为（行走顺序承诺、"四分之一城圈"算术、两处具体墙段保证）经逐句对稿均已删除或改写为有界指令，G2 转 pass；F001–F008、F010、F011 全部复核为已修，F010 八字直引经本轮重开 W1 原页定位页末段证实。新增 2 条 minor（F012/F013）。route_unverified 作为外部事实阻断（雁塔站位/墙顶连通/和阳门下城口未核实）仍然存在，与父代理未关闭 major 一起阻断音频与接入；本 pass 仅为文字评估意见，待父代理审定，不构成本路线正式验收。核验边界：v12 全 12 章逐章重读＋v11↔v12 diff 复核（正文逐字相同确认）；外部核验本轮重开 W1 省文物局名录页 1 项（覆盖约 13 个断言簇），票务动态沿用 2026-09-21/22 已记录交叉核验；未试听音频、未现场核验。

```json
{
  "schema_version": "1.0",
  "route_id": "datong-wall",
  "manuscript": {
    "path": "data-expansion/parallel-20260917/site-wall/datong-wall/datong-wall-full-guide-20260921-v12.md",
    "version": "v12",
    "sha256": "84eef2907049c5c8828df1680e4f314178a1aac3e57cef701a7f5455f2855f90",
    "submission_check": "已进 site-wall checkpoint completed_units/latest_complete 且 hash 匹配（v11 交付完整性门槛通过）；v12 正文各章与 v11（f8cea1fb…）diff 复核逐字相同，v12 增量仅限稿头动态复核注/实用信息卡/断言表 W44–W45 行/缺口区票务行/处置记录"
  },
  "guidance_version": "20260917-v11",
  "evaluator_version": "20260917-v11",
  "evaluation_date": "2026-09-22",
  "decision": "pass",
  "total_score": 91.3,
  "score_note": "文字评估意见；v03 评估（28fd3b85…）对 v10 的 reject 与父代理 v04 的 revise 之门槛归类差异仍交父代理裁定；本分数对应 v12 文本，不追溯适用于 v10/v11，不作接入或音频依据",
  "parent_review_read_at_cutoff": [
    {"path": "data-expansion/longrun-20260915/datong-wall/parent-review-20260917-v04.md", "sha256": "9d149cd8f1344a08019786586e487b0cd22694c0e247a4f843e49408cb8e380d", "note": "评估截止时本地点最新父代理版本（目录无 v05+）；v01–v03 及 20260916-v01–v04 已于前轮实读，hash 见本通道 checkpoint rules_read"}
  ],
  "rules_read": [
    {"path": "data-expansion/editorial/narration-guidance-20260917-v11.md", "sha256": "1fd4560b766df6490dd8897a623c7fdb4b4ec21453c9777ca19ba2041015fbb3"},
    {"path": "data-expansion/editorial/narration-evaluator-20260917-v11.md", "sha256": "39dba551aaedb85f9cdee7d02220b882939e495d8da6625fe3fd418afbb238ce"},
    {"path": "codex-k3-runner/parallel-dispatch-policy-20260917.md", "sha256": "f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0"},
    {"path": "codex-k3-runner/parallel-text-eval-prompt.txt", "note": "本轮开卷全读 611 行"}
  ],
  "hard_gates": [
    {"id": "G1", "status": "pass", "finding_ids": [], "note": "无虚构引语/出处/人物行为；1.3 屠城削城归属已改真实载体'市政府的古城介绍里记着'（F001 fixed_verified）；'考证严谨、修复有据'八字直引本轮重开 W1 原页定位于页末段，属实（F010 fixed_verified）"},
    {"id": "G2", "status": "pass", "finding_ids": ["F013"], "note": "v03 fail 的三项具体文本行为全部解除：①0.1/1.1 行走顺序承诺改'讲解顺序'口径并统一'上下城口以现场标识和当天公告为准'（0.1 第1段、1.1 末段逐句确认）；②'四分之一个城圈'算术估计 0.1/3.1 两处已删（全文扫描无残留）；③0.1'砖面是新修的'、1.3'二十年前…不存在'两处具体墙段保证已删（W-P018）。现存指令均为有界形态（'沿着开放的墙顶步道往东走……遇上哪段临时封闭，以现场标识为准，不要翻越'），无危险动作、无虚构精确方向、无指错对象。route_unverified 外部阻断（pendingGeo：雁塔站位/墙顶连通/和阳门下城口）仍然存在，稿头与缺口区如实保留，列入 unresolved 阻断音频/接入；文本层面不再承诺未验证路线，故 G2 转 pass，残留顺序风险记 minor F013"},
    {"id": "G3", "status": "pass", "finding_ids": [], "note": "'瓮中捉鳖'=老话、垛数对村庄数=介绍页说法降格地方记忆、'雁塔垂虹'=据说/当传说听；分级维持，无新增伪装史实"},
    {"id": "G4", "status": "pass", "finding_ids": [], "note": "纯文字交付，稿内如实标 audio_pending；旧 v36 代际音频声明全部待重制，未宣称匹配"},
    {"id": "G5", "status": "pass", "finding_ids": [], "note": "无重复段落/无关扩写凑时长；票务压缩为'以景区最新公告为准'一句提示+不播读信息卡；时长口径'以实测为准'"},
    {"id": "G6", "status": "pass", "finding_ids": [], "note": "核心历史断言均有台账来源且本轮 W1 集群复核相符；缺口全部列入'缺口与禁区'并以 W-P012 批准口径表述"}
  ],
  "dimensions": [
    {"id": "A", "weight": 25, "level": 4, "weighted_score": 25.0, "evidence": ["本轮重开 W1 原页：0.1 时代标注'北魏、辽金、明、清'/2200 余年建城史/国保 6 处不含城墙口径、1.2 徐达 1372 增筑据 1515《大同府志》/'首都之门户，三晋之屏藩'、3.2'除西城墙 185 米外'页面一度记载（'一度'措辞准确）与'考证严谨、修复有据'页末段、5.1 全部六节点（前 300/前 201 操场城/398 外城/741/辽西京凸字形金元沿用/明代拆城天顺小城）与北小城南小城残墙米数均逐句相符", "F001 归属改真实载体、F002'媒体引述的大同资料'、F003'人民日报海外版'、F011 票务三处一致（稿头/信息卡/断言表 W44–W45）均复核确认", "保留边界：《大同府志》原文与卷218 点校本未核（台账如实 pending），1.3 维持核源记录 v02 表述，不作扩张"]},
    {"id": "B", "weight": 20, "level": 3, "weighted_score": 15.0, "evidence": ["G2 转 pass（见门槛注）；各章开场点名对象，3.1/4.1/4.2 开场自足（W-P019/F004 修复确认）；下城指令纯指令形态", "扣 1 档：0.1/1.1'经过东南角楼和雁塔'的讲解顺序仍预设站点先后，而雁塔与东南角楼空间次序 pendingGeo（F013）；3.1 转角双方向观察句的角楼视野未经现场核验（作者自列风险，本轮认同保留待核）"]},
    {"id": "C", "weight": 20, "level": 4, "weighted_score": 20.0, "evidence": ["每章实质解释维持：瓮城防线层次/九边与府志出处/墙体结构与配置账/庚戌→封贡全过程/修复史与通报/两塔新旧/城圈五节点；5.1 改平面城圈后内容仍由 W02–W06 支撑且本轮逐句对源相符"]},
    {"id": "D", "weight": 15, "level": 3, "weighted_score": 11.3, "evidence": ["W-P019 六处工作日志口吻与 F005/F006 元叙述框架全部删除（全文扫描'这次查阅/我没有查到/不给你指方向/不编它的年代/要跟你交代一句实话/要把话说准确/这一点我只能讲到这儿/要把边界说清楚'均无残留）", "无通用赞叹、无替游客规定感受", "扣 1 档：5.1'站在这段墙上要记一句'为残留轻度框架（随 F012 一并处理）；0.1 用法说明段属必要功能但略长"]},
    {"id": "E", "weight": 10, "level": 4, "weighted_score": 10.0, "evidence": ["每章任务单一；延伸章标注清楚；相邻章有区别；选听成立；概述只承担定位"]},
    {"id": "F", "weight": 5, "level": 4, "weighted_score": 5.0, "evidence": ["汉字数字、年号+公元换算齐备且本轮抽查相符（前 201/398/741/1624/1372）；发音表覆盖新增'人民日报海外版'连读等；跨章引用均点名式（'第二站留下的问题''第四站讲过的原雁塔''第一站说过'）"]},
    {"id": "H", "weight": 5, "level": 4, "weighted_score": 5.0, "evidence": ["v12 在 checkpoint 且 hash 匹配；章节 ID 稳定；播读/非播读分区清楚；F007 混入角标已删；动态信息三处口径一致并标查阅日期与来源形态；sources.json 未同步差异按 v11 规则以断言对照表差异口径披露、待父代理处置（不扣）"]}
  ],
  "coverage": {
    "chapters_total": 12,
    "chapters_read": ["0.1", "1.1", "1.2", "1.3", "2.1", "2.2", "3.1", "3.2", "4.1", "4.2", "5.1", "5.2"],
    "chapters_read_note": "v12 全 12 章逐字重读；另完成 v11↔v12 正文 diff 复核（逐字相同）与 v03 findings 全部逐条对稿",
    "key_claims_total": 55,
    "key_claims_verified": 32,
    "key_claims_note": "本轮新增核验＝W1 原页重开覆盖约 13 断言簇（0.1×3、1.2×2、3.2×2、5.1×6）＋F011 票务动态（2026-09-21/22 已记录双源交叉，未重复打开）；此前轮次已核 19 条沿用记录；其余沿用台账在册口径",
    "unverified_claim_ids": ["W23（《清史稿》卷218 摘录沿用 v01 互证，点校本未核）", "W48（陈列馆详情页未打开，正文只作可选提示）", "pendingGeo（雁塔位置、墙顶连通、和阳门下城口）", "第五批省保确切公布文号（pendingFacts，正文未写文号，处理正确）", "2026-06-12 公告官方原页/景区公众号（经检索未定位可直开地址，转载全文+党媒报道交叉，如实标注）"],
    "sources_opened": [
      "山西省文物局《大同古城墙（第五批省保）》名录页（wwj.shanxi.gov.cn …/t20210908_1994156.shtml，2026-09-22 本轮重开全文）"
    ],
    "sources_unavailable": ["2026-06-12 公告官方原页（未定位；双源转载交叉记录沿用）"],
    "random_entry_chapters": ["0.1", "1.1", "2.2", "3.2", "4.2", "5.1", "5.2"],
    "audio_reviewed": false,
    "field_verified": false
  },
  "chapters": [
    {"id": "0.1", "object": "登城口与城墙身份", "core_question": "这条线看什么、怎么听", "status": "pass", "finding_ids": ["F013"]},
    {"id": "1.1", "object": "瓮城院内空间", "core_question": "这个院子是干什么的", "status": "pass", "finding_ids": ["F013"]},
    {"id": "1.2", "object": "瓮城与墙体", "core_question": "这堵墙为什么修这么厚", "status": "pass", "finding_ids": []},
    {"id": "1.3", "object": "瓮城墙体与 1649 城破", "core_question": "'削城五尺'的说法从哪来", "status": "pass", "finding_ids": []},
    {"id": "2.1", "object": "墙顶、垛口、望楼", "core_question": "墙的结构与配置怎么看", "status": "pass", "finding_ids": []},
    {"id": "2.2", "object": "墙顶步道（延伸故事）", "core_question": "防的是谁，后来怎样不打了", "status": "pass", "finding_ids": []},
    {"id": "3.1", "object": "东南角楼与转角", "core_question": "角楼是干什么的、这里看什么", "status": "pass", "finding_ids": []},
    {"id": "3.2", "object": "角楼与身边新砖", "core_question": "这段墙是哪年的、怎么看待", "status": "pass", "finding_ids": []},
    {"id": "4.1", "object": "城墙上雁塔现状", "core_question": "这塔是哪年的", "status": "pass", "finding_ids": []},
    {"id": "4.2", "object": "雁塔与碑碣", "core_question": "原来的雁塔在哪、经历了什么", "status": "pass", "finding_ids": []},
    {"id": "5.1", "object": "和阳门与城圈", "core_question": "城的范围历代怎样变到今天", "status": "pass", "finding_ids": ["F012"]},
    {"id": "5.2", "object": "下城口", "core_question": "怎么下去、还能看什么", "status": "pass", "finding_ids": []}
  ],
  "findings": [
    {"id": "F012", "chapter_id": "5.1", "paragraph": 2, "quote": "在这里停下来，是因为这道墙的年纪比看上去大得多", "severity": "minor", "type": "fact", "basis": "editorial_judgment", "status_in_v12": "open（v03 已登记为 W-P014 同类残留，v11 未处理）", "problem": "'这道墙的年纪'仍以可见墙体为主语承接城圈深度：按本稿 3.2 自身口径，眼前砖面大多是 2008 年后修复，墙'年纪比看上去大'严格说并不成立；大的是这座城/城圈的来历。紧接的两句虽然把话题引到'旧土城'，但首句易让游客把城圈历史误贴回眼前墙体，与 v11 已删除的层位措辞属同族问题（程度轻）", "evidence": "v12 5.1 第2段原文；3.2'眼前砖面的修复年代，和大同城墙的历史不是一回事'为同稿对照口径", "action": "主语换成城/城圈，墙体只作引子", "suggested_text": "在这里停下来，是因为这道墙所在的这座城，来历比墙面老得多。", "verification": "对照 3.2 口径做一致性复读", "audio_chapter_ids": ["5.1"]},
    {"id": "F013", "chapter_id": "0.1", "paragraph": 1, "quote": "这条导览的讲解顺序是：从永泰门开始，沿墙顶一路向东，经过东南角楼和雁塔，最后在东门和阳门附近收尾（1.1 末段同款）", "severity": "minor", "type": "on_site", "basis": "unverified_claim", "status_in_v12": "open（v03 unresolved 登记，本轮转为 minor finding）", "problem": "'经过东南角楼和雁塔'以先后次序出现，而断言表 0.1 行自承'雁塔与东南角楼空间次序未核实（pendingGeo）'；若地图阶段证实次序相反，实际行走的游客会对'经过 A 和 B'的顺序产生预期错位。现行表述已限定为'讲解顺序'、各章又点名对象可独立点播，故影响为 minor 而非门槛", "evidence": "v12 0.1 第1段/1.1 末段原文；断言表 0.1 行 pendingGeo 记录；各章开场均为对象辨认式", "action": "地图阶段核实雁塔与角楼次序后定稿此句；核实前若父代理要求，可把先后词去掉（'东南角楼和雁塔两站'）", "suggested_text": null, "verification": "pendingGeo 解除后对稿；或按无次序枚举复读 0.1/1.1", "audio_chapter_ids": ["0.1", "1.1"]},
    {"id": "F001", "chapter_id": "1.3", "paragraph": 3, "quote": "城破之后的事，市政府的古城介绍里记着更惨烈的一段", "severity": "major→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v12": "fixed_verified", "problem": "（原问题：'地方文献'证据形态抬高）归属词已改真实载体，断言表 W13 行与缺口区同步改'市政府古城介绍页转述'，《大同府志》原文仍 pendingFacts 且正文未扩张", "evidence": "v12 1.3 第3段、断言表 W13 行、缺口区第2条；W2 页面性质沿用 v02 轮重开记录", "action": "无需动作；关闭权在父代理", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["1.3"]},
    {"id": "F002", "chapter_id": "3.2", "paragraph": 1, "quote": "2019 年媒体引述的大同资料说", "severity": "minor→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v12": "fixed_verified", "problem": "（原问题：'市里的报道'指向不明）已改转引链归属", "evidence": "v12 3.2 第1段；sources.json W12 条目", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["3.2"]},
    {"id": "F003", "chapter_id": "3.2", "paragraph": 5, "quote": "2024 年人民日报海外版的报道，仍称大同为首批国家历史文化名城", "severity": "minor→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v12": "fixed_verified", "problem": "（原问题：少'海外版'）已补；发音表已加连读备注", "evidence": "v12 3.2 第5段；sources.json W10 条目", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["3.2"]},
    {"id": "F004", "chapter_id": "3.1", "paragraph": 1, "quote": "这一站停下来，看城墙东南转角上的这座楼——角楼", "severity": "minor→fixed_verified", "type": "structure", "basis": "editorial_judgment", "status_in_v12": "fixed_verified", "problem": "（原问题：'在墙顶上走的时候说过'软回指未点名）开场改自足句", "evidence": "v12 3.1 第1段", "action": "无需动作", "suggested_text": null, "verification": "随机入章复测 3.1 通过", "audio_chapter_ids": ["3.1"]},
    {"id": "F005", "chapter_id": "5.2", "paragraph": 2, "quote": "从哪个口下城、下城口今天开不开，以现场标识和当天公告为准——沿着城墙找标识，按指引走；遇上临时封闭，听现场工作人员的", "severity": "minor→fixed_verified", "type": "tone", "basis": "editorial_judgment", "status_in_v12": "fixed_verified", "problem": "（原问题：'我没有查到/我没有核实'查证自白）改纯指令；'没有官方统一说明'检索结论留断言表未进口播，处理正确", "evidence": "v12 5.2 第2/4段与断言表 5.2 行", "action": "无需动作", "suggested_text": null, "verification": "脱屏首听复测 5.2 通过", "audio_chapter_ids": ["5.2"]},
    {"id": "F006", "chapter_id": "3.1", "paragraph": 4, "quote": "（原四处框架均已删）", "severity": "minor→fixed_verified", "type": "tone", "basis": "editorial_judgment", "status_in_v12": "fixed_verified（残留轻度框架'要记一句'另列 F012 同段处理，不单列）", "problem": "（原问题：元叙述框架四处）3.1/3.2 两处/5.1 框架均删，直陈事实", "evidence": "v12 3.1 第4段、3.2 第2/4段、5.1 第6段对稿；全文框架词扫描", "action": "无需动作", "suggested_text": null, "verification": "D 维复扫通过", "audio_chapter_ids": ["3.1", "3.2", "5.1"]},
    {"id": "F007", "chapter_id": "4.2", "paragraph": 3, "quote": "最出名的一位是李殿林……[W24]", "severity": "minor→fixed_verified", "type": "production", "basis": "verified_fact", "status_in_v12": "fixed_verified", "problem": "（原问题：混入来源角标[W16]）已删，断言 ID 体系一致", "evidence": "v12 4.2 第3段角标复核；全文角标扫描无其他混入", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": []},
    {"id": "F008", "chapter_id": "5.2", "paragraph": 3, "quote": "（票务已移实用信息卡；W44 历史行保留'部分区域'）", "severity": "minor→fixed_verified", "type": "fact", "basis": "verified_fact", "status_in_v12": "fixed_verified", "problem": "（原问题：'部分区域'限定三处不一）v11 起票务不进口播；v12 稿头/信息卡/断言表三处同写 6 月公告口径，5 月'部分区域'限定保留在 W44 历史行，无处放大", "evidence": "v12 稿头第7行、实用信息卡、断言表 W44/W45 行逐处比对", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["5.2"]},
    {"id": "F009", "chapter_id": "1.3", "paragraph": 2, "quote": "第一次攻下浑源州以后就回师了……第二次走到半路，没有到城下", "severity": "minor→fixed_verified", "type": "fact", "basis": "verified_fact", "status_in_v12": "fixed_verified（维持，逐字未变）", "problem": "（原问题已修）v12 维持 v10 分别表述", "evidence": "v11↔v12 diff 逐字相同；v01 轮卷4 核验记录沿用", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["1.3"]},
    {"id": "F010", "chapter_id": "3.2", "paragraph": 1, "quote": "省文物局的名录页对这项工程的评价，是'考证严谨、修复有据'", "severity": "minor→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v12": "fixed_verified（本轮重开 W1 原页证实）", "problem": "（原问题：八字直引定位不到）2026-09-22 本通道重开 W1 名录页，'该工程考证严谨、修复有据'定位于页末段，与正文归属（名录页评价）相符；引号使用成立", "evidence": "W1 原页末段原文：'该工程考证严谨、修复有据，并构建了完整的古城墙历史遗存展示陈列体系。'（2026-09-22 查阅）", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["3.2"]},
    {"id": "F011", "chapter_id": "5.2", "paragraph": 3, "quote": "（稿头/信息卡/断言表：2026-06-12 公告，2026-06-13 起全域全时段 7:00—22:00 免费）", "severity": "major→fixed_verified", "type": "fact", "basis": "verified_fact", "status_in_v12": "fixed_verified", "problem": "（原问题：5 月口径已被 6 月公告取代且三处不一）v12 三处同步为 6 月公告口径，标查阅日期与来源形态（转载全文+党媒报道交叉，官方原页未直开如实标注），正文只留'以景区最新公告为准'；核查方式教训已写入稿头", "evidence": "v12 稿头第7行/信息卡/W44–W45 行对稿；2026-09-21 本通道交叉核验记录与 2026-09-22 制作通道直开复核记录沿用", "action": "无需动作；后续修订前再核一次的规则已被稿头采纳", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["5.2"]}
  ],
  "keep": [
    "1.3 两次亲征分别表述与'市政府的古城介绍里记着'归属：与卷4 核验记录和 W2 载体性质一致，不要再动",
    "5.1 平面城圈改写整体结构（五节点+边界句'说的是平面上的范围，不是墙体剖面'）：W-P014 的正确解法，本轮对源逐句相符，只按 F012 调一句主语",
    "4.1/4.2 两塔对照与'一新一旧，各在各的位置；这样安排好不好，留给你自己看'：父代理肯定过的收尾，保持",
    "5.2 纯指令+'实用信息卡（不播读）'模式：动态信息的正确处置范例，三处一致性已建立",
    "2.2 延伸故事（庚戌→马市→封贡→三娘子）自 v02 起逐字未变且一直被肯定，保持"
  ],
  "revision_order": ["F012（5.1 主语一句）", "F013（0.1/1.1 次序词，可随地图阶段一并定稿）"],
  "unresolved": [
    "route_unverified 外部阻断维持：雁塔站位、墙顶连通、和阳门下城口未核实（pendingGeo），解除前不制作正式音频、不接入；稿头与缺口区如实保留，本评估 G2 pass 仅指文本不再承诺未验证路线",
    "父代理未关闭项全部显式列出（见 parent_findings_status）：关闭权在父代理；存在未关闭父代理 major 期间，本 pass 不得被引用为'可接入/可合成正式音频'",
    "《清史稿》卷218 点校本与《大同府志》原文未核（pendingFacts）；W48 陈列馆详情页未打开；2026-06-12 公告官方原页未直开",
    "v03 reject 与父代理 v04 revise 的门槛归类差异，仍交父代理裁定",
    "sources.json 未同步（旧目录只读），差异以 v12 断言对照表为准，待父代理处置"
  ],
  "review_scope": "v12 全稿 12 章逐章重读＋v11↔v12 diff 复核＋v03 findings（F001–F011）逐条对稿＋父代理 W-P013/014/015/018/019 定点复核＋v10/v11 规则回归扫描＋W1 原页重开核验",
  "scope_read": ["v12 全稿（章节表/正文/实用信息卡/断言对照表/缺口与禁区/处置记录/发音备注/自评/Changelog）", "v11 同区 diff", "parent-review-20260917-v04（前轮实读，本轮核对无更新版）", "narration-guidance/evaluator v11", "parallel-text-eval-prompt.txt 全 611 行", "site-wall checkpoint.json", "本通道 v01/v02/v03 评估", "W1 省文物局名录页（本轮重开）"],
  "scope_not_read": ["xuankong-temple/jinci/shuanglin-temple 等其他地点材料（本轮单元为 datong-wall）", "外部来源原页（除 W1 本轮重开外均沿用前轮已记录核验）", "音频（无新音频）", "现场（未核验）"],
  "parent_findings_status": [
    {"id": "W-P005", "status": "fixed_pending_review", "verified_in_v12": "归属词改'市政府的古城介绍'落实（F001 fixed_verified）；两次亲征分别表述维持；关闭权在父代理"},
    {"id": "W-P012", "status": "fixed_pending_review", "verified_in_v12": "检索边界表述维持 W-P012 批准口径（'还没有核实到专门的记载'/'目前还没有核实到'），无全称化回潮"},
    {"id": "W-P013", "status": "fixed_pending_review", "verified_in_v12": "出口承诺全稿无残留；行走顺序改'讲解顺序'+现场标识口径；'四分之一城圈'算术全删；残留次序词风险另列 minor F013"},
    {"id": "W-P014", "status": "fixed_pending_review", "verified_in_v12": "'一层压一层/这一层/这些层位'全部删除，5.1 彻底按平面城圈讲；残留同类句'这道墙的年纪比看上去大得多'另列 minor F012"},
    {"id": "W-P015", "status": "fixed_pending_review", "verified_in_v12": "历史票务不进口播；过期封闭期已删；现行口径收信息卡并标查阅日期；v12 按 F011 同步 6 月公告"},
    {"id": "W-P016", "status": "fixed_pending_review", "verified_in_v12": "残墙米数不进口播、统计时点注明维持"},
    {"id": "W-P017", "status": "fixed_pending_review", "verified_in_v12": "v12 已进 checkpoint 且 hash 匹配，中断草稿问题解除"},
    {"id": "W-P018", "status": "fixed_pending_review", "verified_in_v12": "两处具体墙段保证句均已删，无同类回潮（全文扫描）"},
    {"id": "W-P019", "status": "fixed_pending_review", "verified_in_v12": "六处工作日志口吻全部删除；3.1/4.1/4.2 开场自足；跨章引用均点名式"},
    {"id": "W-P002/W-P006/W-P007", "status": "closed_by_parent", "verified_in_v12": "登记沿用；无指定关闭句复活"}
  ],
  "new_regression_checks": [
    "未核→确定指认扫描（v10 必查）：3.1'还没有核实到专门的记载'后无年代断言；3.2'目前还没有核实到'后无分段结论；5.1 边界句后无墙芯年代指认——通过",
    "先后比较两端年代证据：5.1 六节点与 W1 原页逐句相符；4.1/4.2 新旧塔年代各有来源；0.1'大体重合'为 W03/W04 支持的平面关系概括，无边际外推——通过",
    "口播元评论扫描：v03 登记的 10 处全部删除；新增仅 5.1'要记一句'轻度框架（F012 同段）——基本通过",
    "来源算术/限定词（v11 硬门槛）：'部分区域'保留在 W44 历史行，现行口径为全域无此限定需求；无'43 尊≠43 位'式扩张——通过",
    "动态信息当前核查：票务 2026-09-21/22 双通道核验记录有效（同日，未重复打开）；稿头已采纳'新公告检索'规则——通过",
    "交付完整性（v11）：v12 在 checkpoint 且 hash 匹配→受理；v11↔v12 diff 证实正文零改动、增量仅限动态区——通过",
    "单章点播：12 章开场均点名对象或点名式回指——通过",
    "换景点/删除测试：无通用赞叹新增；各章实质内容具体——通过",
    "计数修辞与'都/一直/全部'：4.1'注意这句话'维持正确；'金、元两代都沿用'有 W1 原文；'一直围在城下的，主要是阿济格的部队'在册口径维持——通过",
    "同 hash 去重：本评估对象 hash（84eef290…）本通道从未评估；v11 内容系首次覆盖，非重复评估"
  ],
  "guidance_updates_proposed": []
}
```

## Findings 明细（按修订顺序）

1. **F012（minor，5.1 第2段）**：「这道墙的年纪比看上去大得多」主语仍是可见墙体，与 3.2「眼前砖面的修复年代，和大同城墙的历史不是一回事」同稿口径相碰。最小修订：主语换成城/城圈（如「这道墙所在的这座城，来历比墙面老得多」），不动其后五节点内容。验收：与 3.2 口径一致性复读。
2. **F013（minor，0.1 第1段/1.1 末段）**：「经过东南角楼和雁塔」的先后次序建立在 pendingGeo 之上。已限定为「讲解顺序」且各章对象可独立辨认，故为 minor。最稳妥处置是随地图阶段核实次序后定稿；若父代理要求立即处理，去掉先后词即可。验收：pendingGeo 解除后对稿，或无次序枚举复读。

## 已修复核（fixed_verified，关闭权在父代理）

F001（1.3 归属真实载体）、F002（媒体引述的大同资料）、F003（人民日报海外版）、F004（3.1 开场自足）、F005（5.2 纯指令）、F006（元叙述框架）、F007（角标体系）、F008（三处一致）、F009（维持）、F010（八字直引本轮重开 W1 页末段证实）、F011（6 月公告三处同步+核查方式教训入稿头）。父代理 W-P005/012/013/014/015/016/017/018/019 均核为 fixed_pending_review；W-P002/W-P006/W-P007 维持 closed_by_parent 登记。

## 复核边界声明

本评估只对 v12（sha256 84eef290…）与截至 parent-review-20260917-v04（sha256 9d149cd8…）的反馈负责。外部核验：W1 省文物局名录页本轮重开全文（覆盖 0.1/1.2/3.2/5.1 约 13 断言簇，含 F010 八字直引页末段定位）；票务动态沿用 2026-09-21/22 双通道已记录交叉核验（同日有效，未重复打开）；其余外部来源沿用前轮已记录核验，未重开。v11↔v12 diff 复核正文逐字相同。未试听音频、未现场核验。route_unverified 外部阻断与父代理未关闭 major 仍阻断音频/接入；本评估 pass 为文字评估意见，待父代理审定，不构成本路线正式验收，本通道不关闭任何父代理问题。
