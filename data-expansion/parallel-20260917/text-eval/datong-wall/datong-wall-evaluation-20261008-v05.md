# datong-wall 独立评估 · 2026-10-08 v05（v14 首轮复审：父代理 0923-v01 六条定点修订核验）

**决策：pass（文字评估意见，95.0）。** v14 已进 site-wall checkpoint latest_complete 且 hash 匹配（3d9e53e1…），受理为送评稿；v13（079345db…）被取代、本通道从未评估，按规则不补评。v13↔v14 全量 diff（105 行）与稿头声明一致：0.1/1.1/1.2/1.3/2.1/3.1/3.2/5.1 定点修订，2.2/4.1/4.2/5.2 逐字未变。父代理 0923-v01 六条（W-P020/W-P018 残留/W-P013 仍未关闭/W-P019 部分修复/W-P021/W-P022）逐条对稿属实；本通道 F012/F013 fixed_verified；播读区"没有核实到/没有交代/没有查到"经全文检索证实清零（命中全在台账区）；W45 票务双源本轮重开（2026-10-08），口径与台账一致。新增 1 条 minor（F014：2.1"右手边"方向依赖残留）。route_unverified 外部阻断维持，与待父代理审定项一起阻断音频与接入；本 pass 仅为文字评估意见，不构成本路线正式验收。核验边界：v14 全 12 章逐章重读＋diff 复核；外部核验本轮重开 10100 大数跨境转载 2026-06-12 公告全文与搜狐转载大同广播电视台 2026-06-14 报道 2 源；未试听音频、未现场核验。

```json
{
  "schema_version": "1.0",
  "route_id": "datong-wall",
  "manuscript": {
    "path": "data-expansion/parallel-20260917/site-wall/datong-wall/datong-wall-full-guide-20261006-v14.md",
    "version": "v14",
    "sha256": "3d9e53e18ad341e5e9d6bc495b53f7745f462af90c49b5823e1bd1873fb01edb",
    "submission_check": "已进 site-wall checkpoint latest_complete 且 hash 匹配；v13↔v14 全量 diff（105 行）复核与稿头声明一致（0.1/1.1/1.2/1.3/2.1/3.1/3.2/5.1 定点修订；2.2/4.1/4.2/5.2 正文逐字相同）；v13（079345dbb6af9da9fba60f865bb65d76e0e1421660e1855a7e1f97740e154170）为被取代稿、本通道从未评估，不补评"
  },
  "guidance_version": "20260924-v15",
  "evaluator_version": "20260924-v15",
  "evaluation_date": "2026-10-08",
  "decision": "pass",
  "total_score": 95.0,
  "score_note": "文字评估意见；本 95.0 仅绑 v14 hash（3d9e53e1…）；v04 评估的 91.3 仅绑 v12 hash（84eef290…），不追溯适用于 v13/v14；父代理未把 91.3 当验收，本分同样不作接入或音频依据",
  "parent_review_read_at_cutoff": [
    {"path": "data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v01.md", "sha256": "d116c11f7cb15693dbd3cf32914238c0dc9ecf1ac3a40cfb5ea6141d75f91b79", "note": "v13 全文复审 needs_revision：W-P020/W-P021/W-P022 新增，W-P013/W-P018/W-P019 未关闭项；本轮实读"},
    {"path": "data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v02.md", "sha256": "a2b1368d398bd08c5532d2d761235c2e35132757ebb2e210bf1f69e9e68bae1c", "note": "地图八态复审 needs_revision：W-M001/W-M002，属 visual-eval/制作通道范围，本通道仅登记；本轮实读"}
  ],
  "rules_read": [
    {"path": "data-expansion/editorial/narration-guidance-20260924-v15.md", "sha256": "2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023"},
    {"path": "data-expansion/editorial/narration-evaluator-20260924-v15.md", "sha256": "ba0aac90e063472d80cccc0b0ec4d7987db2a7716a7556c1f180332217fc1746"},
    {"path": "codex-k3-runner/parallel-dispatch-policy-20260917.md", "sha256": "f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0"},
    {"path": "codex-k3-runner/parallel-text-eval-prompt.txt", "note": "本轮开卷全读 727 行"}
  ],
  "hard_gates": [
    {"id": "G1", "status": "pass", "finding_ids": [], "note": "无虚构引语/出处/人物行为；W-P022 处置后通报范围句为原文写法直引（'点名的写法是古城或历史文化街区，没有单独点名城墙修复工程'），对 3.2 第3段原稿逐字确认；'考证严谨、修复有据'沿用 v04 轮 W1 原页页末段核验记录；0.1 四朝代标注改直述（W32），无新增解释"},
    {"id": "G2", "status": "pass", "finding_ids": ["F014"], "note": "W-P013 处置落实：全稿行走顺序与导航指令已删——0.1/1.1 改对象枚举+'你在哪一处，就点开对应那一章'，2.1 删'沿着开放的墙顶步道往东走，这一站走到东南角楼停下来'与'等下到了东南角，会看到'，1.3/2.1'走到东南角楼那一站'改'东南角楼那一章'；全文检索'往东/沿墙顶'播读区无残留（命中均在稿头/断言表/缺口区/处置记录）；现存指令均为有界形态（'以现场标识和当天公告为准……遇上临时封闭，听现场工作人员的'），无危险动作。route_unverified 外部阻断（pendingGeo：雁塔站位/墙顶连通/和阳门下城口）仍然存在，稿头与缺口区如实保留，列入 unresolved 阻断音频/接入；文本层面不再承诺未验证路线，G2 维持 pass，残留方向依赖句记 minor F014"},
    {"id": "G3", "status": "pass", "finding_ids": [], "note": "分级维持：'瓮中捉鳖'=老话、垛数对村庄数=介绍页说法降格地方记忆（'介绍里没有给出处，当作一种地方记忆来听就好'）、'雁塔垂虹'=据说/当传说听；W-P020 处置删去四朝代标注的因果解释改直述+预告，无伪装史实新增"},
    {"id": "G4", "status": "pass", "finding_ids": [], "note": "纯文字交付，稿内如实标 audio_pending；无新音频；未宣称任何音频匹配"},
    {"id": "G5", "status": "pass", "finding_ids": [], "note": "无重复段落/无关扩写凑时长；票务压缩为'以景区最新公告为准'级提示+不播读信息卡；时长口径'以实测为准'"},
    {"id": "G6", "status": "pass", "finding_ids": [], "note": "核心历史断言均有台账来源；W-P019 处置删四处检索过程口播后，未知项（角楼沿革 C6、分段交代、整改验收结论、原数恢复）全部保留在断言表/缺口区（删除测试自核与本通道抽核一致），无全称化回潮"}
  ],
  "dimensions": [
    {"id": "A", "weight": 25, "level": 4, "weighted_score": 25.0, "evidence": ["v14 新增/加强带源断言逐条对稿对源：0.1'一圈墙，标了四个朝代'（W32 名录标注直述）、1.2'明代的大同府城，是洪武五年，也就是 1372 年，由大将军徐达在更早的唐、辽、金旧土城的基础上增筑起来的——说的是明代那次增筑工程'（W07 同一史实口径收窄，5.1 回指句同步）、3.2'通报点名的写法是古城或历史文化街区，没有单独点名城墙修复工程'（W40 通报原文写法直引）、3.2 各日期工程报告并列（W15：2016-11-18 合拢/2018 介绍/一度记载除西墙 185 米外/2024 全面完工），均与台账来源行一致", "W45 票务动态本轮重开双源（2026-10-08）：10100 大数跨境转载 2026-06-12 公告全文（落款大同古城文化旅游发展有限公司，来源标注'大同古城墙景区'）与搜狐转载大同广播电视台 2026-06-14 报道均在线，'6 月 13 日起 7 时至 22 时全时段全域免费'与灯组拆除/亮化分期分批口径两源一致、与台账/信息卡/稿头四处一致", "保留边界：《大同府志》原文与卷218 点校本未核（台账如实 pending）；v04 轮已核 32 断言簇记录沿用"]},
    {"id": "B", "weight": 20, "level": 3, "weighted_score": 15.0, "evidence": ["G2 维持 pass（见门槛注）；各章开场点名对象或自足句，单章点播成立；W-P013 处置后 0.1/1.1/2.1 不再预设站间行走顺序", "扣 1 档：2.1'沿着墙顶走，留意右手边城墙外沿那一排高高低低的垛口'预设行走方向（外沿左右随行走方向互换），属方向依赖指令残留（F014）；3.1 转角双方向观察句的角楼视野未经现场核验（作者自列风险沿存，本轮认同保留待核）"]},
    {"id": "C", "weight": 20, "level": 4, "weighted_score": 20.0, "evidence": ["每章实质解释维持：瓮城防线层次/九边与府志出处/墙体结构与配置账/庚戌→封贡全过程/修复史与通报/两塔新旧/城圈五节点；W-P020/W-P021/W-P022 三处删改均为收窄不补新事实，章节信息量未减；3.2 通报段'但这场通报值得讲给你听——因为它回答的正是站在新墙前自然会想的问题'动机归属清楚"]},
    {"id": "D", "weight": 15, "level": 4, "weighted_score": 15.0, "evidence": ["升 1 档：W-P019 四处'没有核实到/没有交代'检索过程口播全删（3.1 角楼沿革句、3.2 分段交代句、3.2 整改验收句、2.1 原数恢复句），全文检索播读区清零；3.2 开场'先回答第二站留下的问题'改自足句'先看新砖里面的墙芯：哪些是明代原物？'；F012 残留轻度框架'要记一句'随 v13 删除、5.1 首句主语已换城/城圈（'这道墙所在的这座城，来历比墙面老得多'）", "无通用赞叹、无替游客规定感受；现存边界表述均为纯观察形态（'站在墙顶看不出来/用眼睛分不出来'）"]},
    {"id": "E", "weight": 10, "level": 4, "weighted_score": 10.0, "evidence": ["每章任务单一；延伸章标注清楚；相邻章有区别；W-P013 处置后'每一章都能单独点开听，你在哪一处，就点开对应那一章'选听成立且不再绑定顺序；概述只承担定位"]},
    {"id": "F", "weight": 5, "level": 4, "weighted_score": 5.0, "evidence": ["汉字数字、年号+公元换算齐备（洪武五年=1372、正德十年=1515、天启四年=1624 等本轮抽查相符）；跨章引用均点名式（'第一站讲过''东南角楼那一章''讲修复的那一章''东门那一站''第四站讲过的原雁塔'），'第二站留下的问题'已去，无'刚才/上一章'无名回指"]},
    {"id": "H", "weight": 5, "level": 4, "weighted_score": 5.0, "evidence": ["v14 在 checkpoint 且 hash 匹配；章节 ID 稳定；播读/非播读分区清楚；动态信息稿头/信息卡/断言表/缺口区四处口径一致并标查阅日期（2026-10-06 制作通道复核+2026-10-08 本通道重开一致）；v13↔v14 diff 与 Changelog/稿头声明一致；sources.json 未同步差异按断言对照表差异口径披露、待父代理处置（不扣）"]}
  ],
  "coverage": {
    "chapters_total": 12,
    "chapters_read": ["0.1", "1.1", "1.2", "1.3", "2.1", "2.2", "3.1", "3.2", "4.1", "4.2", "5.1", "5.2"],
    "chapters_read_note": "v14 全 12 章逐字重读（含台账/缺口区/处置记录/自评/Changelog）；v13↔v14 全量 diff 复核；父代理 0923-v01 六条与本通道 F012/F013 逐条对稿",
    "key_claims_total": 55,
    "key_claims_verified": 36,
    "key_claims_note": "前轮 32 条已核记录沿用；本轮新增核验＝v14 修订带源断言 4 条（W32 四朝代标注直述、W07 明代增筑口径收窄、W40 通报写法直引、W15 各日期报告并列）逐条对稿对源＋W45 票务双源重开（2026-10-08 两源一致）；其余新增句均为编辑组织/衔接句无新事实",
    "unverified_claim_ids": ["W23（《清史稿》卷218 摘录沿用 v01 互证，点校本未核）", "W48（陈列馆详情页未打开，正文只作可选提示）", "pendingGeo（雁塔位置、墙顶连通、和阳门下城口）", "第五批省保确切公布文号（pendingFacts，正文未写文号，处理正确）", "2026-06-12 公告官方原页/景区公众号（经检索未定位可直开地址，转载全文+党媒报道交叉，如实标注）"],
    "sources_opened": [
      "10100 大数跨境转载《大同古城墙免费开放！6月13日起，登城览胜不限时！》（www.10100.com/article/147962717，2026-06-12 公告全文，落款大同古城文化旅游发展有限公司、来源标注'大同古城墙景区'，2026-10-08 本轮重开）",
      "搜狐转载大同广播电视台 2026-06-14 报道（2026-10-08 本轮重开：'6 月 13 日起 7 时至 22 时全时段全域免费'与分段施工排期口径未变）"
    ],
    "sources_unavailable": ["2026-06-12 公告官方原页/景区公众号（经检索未定位可直开地址；双源转载交叉维持）"],
    "random_entry_chapters": ["0.1", "1.1", "3.1", "2.2", "5.2", "3.2", "5.1"],
    "audio_reviewed": false,
    "field_verified": false
  },
  "chapters": [
    {"id": "0.1", "object": "登城口与城墙身份", "core_question": "这条线看什么、怎么听", "status": "pass", "finding_ids": []},
    {"id": "1.1", "object": "瓮城院内空间", "core_question": "这个院子是干什么的", "status": "pass", "finding_ids": []},
    {"id": "1.2", "object": "九边与明代增筑", "core_question": "这堵墙为什么修这么厚", "status": "pass", "finding_ids": []},
    {"id": "1.3", "object": "瓮城墙体与 1649 城破", "core_question": "'削城五尺'的说法从哪来", "status": "pass", "finding_ids": []},
    {"id": "2.1", "object": "墙顶、垛口、望楼", "core_question": "墙的结构与配置怎么看", "status": "pass", "finding_ids": ["F014"]},
    {"id": "2.2", "object": "墙顶步道（延伸故事）", "core_question": "防的是谁，后来怎样不打了", "status": "pass", "finding_ids": []},
    {"id": "3.1", "object": "东南角楼与转角", "core_question": "角楼是干什么的、这里看什么", "status": "pass", "finding_ids": []},
    {"id": "3.2", "object": "角楼与身边新砖", "core_question": "这段墙是哪年的、怎么看待", "status": "pass", "finding_ids": []},
    {"id": "4.1", "object": "城墙上雁塔现状", "core_question": "这塔是哪年的", "status": "pass", "finding_ids": []},
    {"id": "4.2", "object": "雁塔与碑碣", "core_question": "原来的雁塔在哪、经历了什么", "status": "pass", "finding_ids": []},
    {"id": "5.1", "object": "和阳门与城圈", "core_question": "城的范围历代怎样变到今天", "status": "pass", "finding_ids": []},
    {"id": "5.2", "object": "下城口", "core_question": "怎么下去、还能看什么", "status": "pass", "finding_ids": []}
  ],
  "findings": [
    {"id": "F014", "chapter_id": "2.1", "paragraph": 4, "quote": "沿着墙顶走，留意右手边城墙外沿那一排高高低低的垛口", "severity": "minor", "type": "on_site", "basis": "unverified_claim", "status_in_v14": "open（新增）", "problem": "'右手边城墙外沿'预设行走方向：南墙东行时外沿（垛口朝外一侧）在右，西行时在左，东西墙上同理随向互换；v14 已改全稿对象自由点播、不再安排经验证的行走顺序（W-P013 处置），行走方向不再被指定，此句成为方向依赖指令残留。该句为旧句、v14 未动，父代理 0923-v01 对 W-P013 的处置口径为定点句、不扩展关闭其他同类句，故不属漏改，登记为新 minor；外沿在哪一侧属现场可自纠信息，无安全风险，不定门槛", "evidence": "v14 2.1 第4段原文（第 84 行）；稿头与缺口区'各章按对象独立点播、不安排经验证的行走顺序'口径；断言表 0.1 行 pendingGeo 记录", "action": "改方向中立表述，如'靠城外一侧'或直接'城墙外沿那一排'；可随下一修订单元一并处理", "suggested_text": "沿着墙顶走，留意靠城外一侧那一排高高低低的垛口", "verification": "方向中立化后按南墙东行/西行两种走法各复读一遍", "audio_chapter_ids": ["2.1"]},
    {"id": "F012", "chapter_id": "5.1", "paragraph": 2, "quote": "在这里停下来，是因为这道墙所在的这座城，来历比墙面老得多", "severity": "minor→fixed_verified", "type": "fact", "basis": "verified_fact", "status_in_v14": "fixed_verified（v13 修，v14 维持）", "problem": "（原问题：'这道墙的年纪比看上去大得多'主语误贴可见墙体）首句主语已换城/城圈；同段残留轻度框架'要记一句'已删；1.2/5.1 明代增筑口径（W-P018）同步后与本句无冲突", "evidence": "v14 5.1 第2段原文；与 3.2'眼前砖面的修复年代，和大同城墙的历史不是一回事'一致性复读通过", "action": "无需动作；关闭权在父代理", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["5.1"]},
    {"id": "F013", "chapter_id": "0.1", "paragraph": 1, "quote": "这条导览讲的对象，都在这道城墙一线：永泰门、墙顶上的步道、东南角楼、雁塔，还有东门和阳门", "severity": "minor→fixed_verified", "type": "on_site", "basis": "verified_fact", "status_in_v14": "fixed_verified（随 W-P013 处置）", "problem": "（原问题：'经过东南角楼和雁塔'先后次序建立在 pendingGeo 之上）0.1/1.1 已改无次序对象枚举+'每一章都能单独点开听'，先后词全删；雁塔与角楼空间次序仍 pendingGeo 但正文不再作次序断言", "evidence": "v14 0.1 第1段、1.1 末段原文；全文检索'经过/顺序/收尾'播读区无次序残留", "action": "无需动作；关闭权在父代理", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["0.1", "1.1"]},
    {"id": "F001", "chapter_id": "1.3", "paragraph": 3, "quote": "城破之后的事，市政府的古城介绍里记着更惨烈的一段", "severity": "minor→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持，v14 未动 1.3 该句）", "problem": "（原问题已修）归属真实载体维持；《大同府志》原文仍 pendingFacts 且正文未扩张", "evidence": "v14 1.3 第3段；v13↔v14 diff 该句逐字未变", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["1.3"]},
    {"id": "F002", "chapter_id": "3.2", "paragraph": 1, "quote": "2019 年媒体引述的大同资料说", "severity": "minor→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持）", "problem": "（原问题已修）转引链归属维持", "evidence": "v14 3.2 第2段；diff 复核该句逐字未变", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["3.2"]},
    {"id": "F003", "chapter_id": "3.2", "paragraph": 5, "quote": "2024 年人民日报海外版的报道，仍称大同为首批国家历史文化名城", "severity": "minor→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持）", "problem": "（原问题已修）'海外版'维持", "evidence": "v14 3.2 第5段；diff 复核逐字未变", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["3.2"]},
    {"id": "F004", "chapter_id": "3.1", "paragraph": 1, "quote": "这一站停下来，看城墙东南转角上的这座楼——角楼", "severity": "minor→fixed_verified", "type": "structure", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持）", "problem": "（原问题已修）开场自足句维持；随机入章复测 3.1 通过", "evidence": "v14 3.1 第1段", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["3.1"]},
    {"id": "F005", "chapter_id": "5.2", "paragraph": 2, "quote": "从哪个口下城、下城口今天开不开，以现场标识和当天公告为准——沿着城墙找标识，按指引走；遇上临时封闭，听现场工作人员的", "severity": "minor→fixed_verified", "type": "tone", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持，5.2 与 v13 逐字相同）", "problem": "（原问题已修）纯指令形态维持；检索结论留断言表未进口播", "evidence": "v14 5.2 第2段；diff 复核 5.2 全章逐字未变", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["5.2"]},
    {"id": "F006", "chapter_id": "3.1", "paragraph": 4, "quote": "（原四处框架均已删）", "severity": "minor→fixed_verified", "type": "tone", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持；F012 同段残留框架亦已删）", "problem": "（原问题已修）元叙述框架无回潮；v14 新句扫描无新增框架", "evidence": "全文框架词扫描（'要把话说准确/这一点我只能讲到这儿/要记一句'等播读区均无残留）", "action": "无需动作", "suggested_text": null, "verification": "D 维复扫通过", "audio_chapter_ids": ["3.1", "3.2", "5.1"]},
    {"id": "F007", "chapter_id": "4.2", "paragraph": 3, "quote": "最出名的一位是李殿林……[W24]", "severity": "minor→fixed_verified", "type": "production", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持，4.2 逐字未变）", "problem": "（原问题已修）角标体系一致", "evidence": "v14 4.2 第3段；全文角标扫描无混入", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": []},
    {"id": "F008", "chapter_id": "5.2", "paragraph": 3, "quote": "（票务收实用信息卡；W44 历史行保留'部分区域'）", "severity": "minor→fixed_verified", "type": "fact", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持）", "problem": "（原问题已修）三处一致维持；v14 稿头/信息卡/断言表/缺口区四处同步 2026-10-06 查阅日期，本轮重开复核口径未变", "evidence": "v14 稿头第7行、信息卡、W44/W45 行、缺口区票务行逐处比对", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["5.2"]},
    {"id": "F009", "chapter_id": "1.3", "paragraph": 2, "quote": "第一次攻下浑源州以后就回师了……第二次走到半路，没有到城下", "severity": "minor→fixed_verified", "type": "fact", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持）", "problem": "（原问题已修）两次亲征分别表述维持", "evidence": "v14 1.3 第2段；diff 复核逐字未变；v01 轮卷4 核验记录沿用", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["1.3"]},
    {"id": "F010", "chapter_id": "3.2", "paragraph": 1, "quote": "省文物局的名录页对这项工程的评价，是'考证严谨、修复有据'", "severity": "minor→fixed_verified", "type": "source", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持）", "problem": "（原问题已修，v04 轮 W1 原页页末段定位证实）直引维持", "evidence": "v14 3.2 第2段；diff 复核该句逐字未变", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["3.2"]},
    {"id": "F011", "chapter_id": "5.2", "paragraph": 3, "quote": "（稿头/信息卡/断言表/缺口区：2026-06-12 公告，2026-06-13 起全域全时段 7:00—22:00 免费）", "severity": "major→fixed_verified", "type": "fact", "basis": "verified_fact", "status_in_v14": "fixed_verified（维持；本轮重开双源复核）", "problem": "（原问题已修）四处口径一致；2026-10-08 本通道重开 10100 转载公告全文与搜狐转载大同广播电视台报道，两源在线、口径未变；'新公告检索'规则稿头维持", "evidence": "本轮两源重开记录；v14 四处对稿一致", "action": "无需动作", "suggested_text": null, "verification": "已核", "audio_chapter_ids": ["5.2"]}
  ],
  "keep": [
    "1.2 口径收窄写法：'明代的大同府城……增筑起来的——说的是明代那次增筑工程；你现在看到的这层砖面是哪年修的，角楼那一章专门讲'——同一史实的边界切分干净，5.1 回指句同步，不要再动",
    "3.2 通报段动机归属：'但这场通报值得讲给你听——因为它回答的正是站在新墙前自然会想的问题：这座看起来这么新的古城，新到什么程度，又新得合不合适'——W-P022 收窄后通报留在稿内的理由交代清楚，保持",
    "4.1/4.2 两塔对照与'一新一旧，各在各的位置；这样安排好不好，留给你自己看'：父代理肯定过的收尾，v14 逐字未变，保持",
    "0.1 对象枚举+'你在哪一处，就点开对应那一章'：W-P013 的正确解法，与章节表/缺口区口径三处一致，保持",
    "W-P019 处置模式：检索过程口播删除、未知事实留断言表/缺口区（删除测试自核通过）——同类问题的处置范例，后续路线可参照"
  ],
  "revision_order": ["F014（2.1 方向中立化一句，可随下一修订单元一并处理）"],
  "unresolved": [
    "route_unverified 外部阻断维持：雁塔站位、墙顶连通、和阳门下城口未核实（pendingGeo），解除前不制作正式音频、不接入；稿头与缺口区如实保留，本评估 G2 pass 仅指文本不再承诺未验证路线",
    "父代理未关闭项全部显式列出（见 parent_findings_status）：关闭权在父代理；存在未关闭项期间，本 pass 不得被引用为'可接入/可合成正式音频'",
    "W-M001（东南角楼锚点与底图转角不自洽）/W-M002（示意图非地形地图）：父代理 0923-v02 地图复审结论，属 visual-eval/制作通道范围，本通道仅登记不处置",
    "《清史稿》卷218 点校本与《大同府志》原文未核（pendingFacts）；W48 陈列馆详情页未打开；2026-06-12 公告官方原页未直开（双源转载交叉维持）",
    "sources.json 未同步（旧目录只读），差异以 v14 断言对照表为准，待父代理处置"
  ],
  "review_scope": "v14 全稿 12 章逐章重读＋v13↔v14 全量 diff 复核＋父代理 0923-v01 六条定点核验＋0923-v02 地图条登记＋F012/F013 复核＋v10–v15 规则回归扫描＋W45 票务双源重开",
  "scope_read": ["v14 全稿（章节表/正文/实用信息卡/断言对照表/缺口与禁区/处置记录/发音备注/自评/Changelog）", "v13↔v14 全量 diff", "parent-review-20260923-v01/v02（本轮实读）", "narration-guidance/evaluator v15", "parallel-text-eval-prompt.txt 全 727 行", "site-wall checkpoint.json", "本通道 v01–v04 评估", "10100 转载公告全文与搜狐转载大同广播电视台报道（本轮重开）"],
  "scope_not_read": ["xuankong-temple/jinci/shuanglin-temple/datong-city 等其他地点材料（本轮单元为 datong-wall）", "外部来源原页（除票务双源本轮重开外均沿用前轮已记录核验）", "音频（无新音频）", "现场（未核验）"],
  "parent_findings_status": [
    {"id": "W-P020", "status": "fixed_pending_review", "verified_in_v14": "处置属实：0.1 删四朝代标注因果解释，改直述（'名录里给它的时代标注是北魏、辽金、明、清——一圈墙，标了四个朝代'）+预告（'这座城的范围历代怎样变过来，到东门那一站细讲'）；无新增解释"},
    {"id": "W-P018", "status": "fixed_pending_review", "verified_in_v14": "残留处置属实：1.2 改'明代的大同府城……增筑起来的——说的是明代那次增筑工程'（明代增筑历史口径，不指现存材料定年），5.1 回指句同步（'明代的大同府城，是 1372 年徐达在旧土城的基础上增筑的'）；全文扫描无现存材料定年回潮"},
    {"id": "W-P013", "status": "fixed_pending_review", "verified_in_v14": "仍未关闭项处置属实：按'改对象自由点播'路径落实——0.1/1.1 对象枚举无次序词、0.1 用法段'每一章都能单独点开听，你在哪一处，就点开对应那一章'、2.1 删'往东走/走到东南角楼停下来/等下到了东南角'、1.3/2.1'那一站'改'那一章'；全文检索'往东/沿墙顶'播读区无残留；稿头与缺口区'不安排经验证的行走顺序'与 route_unverified 阻断说明维持；残留方向依赖句另列 minor F014"},
    {"id": "W-P019", "status": "fixed_pending_review", "verified_in_v14": "部分修复完成：四处检索过程口播全删（3.1'还没有核实到专门的记载'、3.2'分段的具体交代，目前还没有核实到'、3.2'整改最后是怎样验收的，目前还没有核实到公开的结论'、2.1'介绍里没有逐一交代'），未知事实留断言表 C6/W11 等行与缺口区；3.2 开场去'第二站留下的问题'改自足句；全文检索播读区'没有核实到/没有交代/没有查到'清零；W-P012 批准口径（保留该句）随父代理新要求取代，台账已如实记录"},
    {"id": "W-P021", "status": "fixed_pending_review", "verified_in_v14": "处置属实：3.2 删'这一小段后来也补齐了'，185 米句只并列各日期工程报告（2016 合拢/2018 介绍/一度记载/2024 全面完工），无该段结局断言"},
    {"id": "W-P022", "status": "fixed_pending_review", "verified_in_v14": "处置属实：3.2 通报范围句改'通报点名的写法是古城或历史文化街区，没有单独点名城墙修复工程'——原文写法直引，不扩大为已证明不涉及城墙；后接动机归属句保留"},
    {"id": "W-P017", "status": "closed_by_parent", "verified_in_v14": "父代理 0923-v01 已确认对 v13 关闭；v14 在 checkpoint 且 hash 匹配，中断草稿问题无回潮"},
    {"id": "W-P005/W-P012/W-P014/W-P015/W-P016", "status": "fixed_pending_review", "verified_in_v14": "沿用 v04 登记复核无回潮：归属真实载体维持；检索边界无全称化（W-P012 批准保留句随 W-P019 新要求删除，台账记录取代关系）；5.1 平面城圈口径维持且 F012 残留已清；历史票务不进口播、现行口径收信息卡并标查阅日期；残墙米数不进口播"},
    {"id": "W-P002/W-P006/W-P007", "status": "closed_by_parent", "verified_in_v14": "登记沿用；无指定关闭句复活"},
    {"id": "W-M001/W-M002", "status": "registered_other_lane", "verified_in_v14": "地图复审结论（0923-v02），属 visual-eval/制作通道范围；本稿不含地图改动，本通道仅登记"}
  ],
  "new_regression_checks": [
    "播读区检索口播扫描：全文检索'没有核实到/没有交代/没有查到/尚未核实'，命中全部在稿头/章节表/断言表/缺口区/处置记录/自评/Changelog（非播读区），播读区清零——证实 v14 自扫描声明，通过",
    "行走指令扫描：全文检索'往东/沿墙顶'，播读区无残留；'走到转角时可以点开细看'为条件式点播指针非顺序指令；'这一站边走边听'为章内动作不预设站间方向——通过（残留方向词'右手边'另列 F014）",
    "未核→确定指认扫描（v10 必查）：W-P021 处置后 185 米段无结局断言；W-P022 处置后通报范围无排除性解释；缺口区未知项后文均无确定指认——通过",
    "删除测试：被删五句的独有信息（角楼沿革未知、分段交代未获、整改验收结论未获、原数恢复未交代）均在断言表/缺口区对应行——通过",
    "修改句前后两段一致性：0.1 三段（枚举/用法/身份）衔接、1.2↔5.1 明代增筑口径回指一致、3.1 删句后首尾衔接（角楼功能→双方向观察→来历衔接句）、3.2 开场自足句与本章修复主题一致——复读通过",
    "跨章指代：现存回指均点名式，'第二站留下的问题'已去，无'刚才/上一章'无名回指——通过",
    "动态信息当前核查：2026-10-08 本通道重开票务双源（10100 转载公告全文+搜狐转载大同广播电视台报道），在线且口径与台账/信息卡/稿头/缺口区四处一致；未定位官方原页与更新公告，如实标注——通过",
    "同 hash 去重：v14（3d9e53e1…）本通道首次评估；v13 被取代且从未评估，不补评；与 v04 对象 hash（84eef290…）不同——通过",
    "diff 复核：v13↔v14 全量 diff 105 行与稿头声明定点范围一致，2.2/4.1/4.2/5.2 逐字未变——通过",
    "计数修辞与'都/一直/全部'：v14 新句无全称承诺；'金、元两代都沿用'有 W1 原文沿用——通过",
    "先后比较两端年代证据：1.2 明代增筑（W07/1515 府志）与 5.1 城圈节点（W02–W06）分属不同来源层，回指句不混层——通过"
  ],
  "guidance_updates_proposed": []
}
```

## Findings 明细（按修订顺序）

1. **F014（minor，2.1 第4段）**：「沿着墙顶走，留意右手边城墙外沿那一排高高低低的垛口」——「右手边」预设行走方向；v14 已改全稿自由点播、不指定行走方向后，此句成为方向依赖残留（旧句，父代理定点处置口径未覆盖，不属漏改）。最小修订：改「靠城外一侧」或删「右手边」。验收：方向中立化后按南墙东行/西行两种走法各复读一遍。

## 已修复核（fixed_verified，关闭权在父代理）

F012（5.1 主语换城/城圈，v13 修、v14 维持）、F013（次序词随 W-P013 处置删除）。F001–F011 维持 v04 已核结论，diff 复核相关句逐字未变或按定点修订演进、无回潮。

## 父代理 0923-v01 六条处置核验（fixed_pending_review，关闭权在父代理）

W-P020（0.1 删因果改直述+预告）、W-P018 残留（1.2 明代增筑口径+5.1 同步）、W-P013 仍未关闭（对象枚举+自由点播，行走指令清零）、W-P019 部分修复（四处检索口播删除+3.2 开场自足）、W-P021（185 米句只并列日期）、W-P022（通报写法直引不扩大）——逐条对稿属实。W-P017 父代理已关闭；W-M001/W-M002 登记 visual-eval/制作通道。

## 复核边界声明

本评估只对 v14（sha256 3d9e53e1…）与截至 parent-review-20260923-v01/v02（sha256 d116c11f…/a2b1368d…）的反馈负责。外部核验：票务 W45 双源本轮重开（2026-10-08，10100 转载公告全文+搜狐转载大同广播电视台报道，口径一致）；其余外部来源沿用前轮已记录核验，未重开。v13↔v14 全量 diff 复核与声明一致。未试听音频、未现场核验。route_unverified 外部阻断与父代理未关闭项仍阻断音频/接入；本评估 pass 为文字评估意见，待父代理审定，不构成本路线正式验收，本通道不关闭任何父代理问题。v04 的 91.3 仅绑 v12 hash，父代理未将其当验收；本 95.0 仅绑 v14 hash，性质相同。
