# datong-wall 独立评估 · 2026-09-17 v01（text-eval 通道，评估者 k3/max）

**决策：revise。** 总分 83.8，未触发硬门槛；最主要原因是 1.3 把仅见于市政府网页转述的"屠城/削城五尺"标注为"地方文献"，证据形态被抬高（F001，major），另有 9 条局部 minor。本轮核验边界：全 12 章逐章审读；1.3 关键史实已独立重开《清史稿》卷4 全文逐条对应；其余断言为正文↔台账一致性核对与年代换算复核，未逐页重开全部外部来源；未试听音频（无音频），未做现场核验。评估意见待父代理审定，不构成本路线正式验收。

```json
{
  "schema_version": "1.0",
  "route_id": "datong-wall",
  "manuscript": {
    "path": "data-expansion/longrun-20260915/datong-wall/datong-wall-full-guide-20260916-v09.md",
    "version": "v09",
    "sha256": "f446d58fe6a179df1b77d984705f9efb6d82a6733fe5248bbc7b2b30f54c357b"
  },
  "guidance_version": "20260916-v07",
  "evaluator_version": "20260916-v07",
  "decision": "revise",
  "total_score": 83.8,
  "review_scope": "full_manuscript_12_chapters",
  "scope_read": [
    "v09 全文（章节表/正文 12 章/断言对照表 55 行/缺口与禁区/三轮处置记录/发音备注/自评记录/Changelog）",
    "sources.json 20260916-v04（24 来源/48 断言/6 冲突/待办清单）",
    "wp005-sourcecheck-20260916-v02.md",
    "parent-review-20260916-v01/v02/v03/v04",
    "datong-wall-evaluation-20260916-v01.md（作者自检，仅作输入边界，不作评分依据）"
  ],
  "scope_not_read": [
    "外部来源原页（除《清史稿》卷4 本轮重开全文外，其余未重开；卷218 用台账摘录+卷4 互证）",
    "音频（未制作）",
    "现场（未核验）"
  ],
  "artifact_sha256": {
    "manuscript_v09": "f446d58fe6a179df1b77d984705f9efb6d82a6733fe5248bbc7b2b30f54c357b",
    "sources_json": "017169ab42b7aa2417d620e6028c9bab1fcbe344dbbccc0eebbdc47e2c047a9b",
    "wp005_sourcecheck_v02": "a37d5f26cf224b4747d6ec6dd3b8c3a69687f3cc6f8030c372b3d94f4637fba5"
  },
  "hard_gates": [
    {"id": "G1", "status": "pass", "finding_ids": [], "note": "未发现虚构引语/出处/人物行为；1.3 屠城削城有归属句且未写成确定史实，但归属词形态失准记 F001（major，按修订项处理，不构成 G1 的'伪装成确定事实'）"},
    {"id": "G2", "status": "pass", "finding_ids": [], "note": "登城/下城/移动指令均为'按现场标识'级，route_pending 如实；无危险动作、无虚构方向"},
    {"id": "G3", "status": "pass", "finding_ids": [], "note": "瓮中捉鳖=老话、垛数对村庄数=地方记忆、雁塔垂虹=据说/传说、角楼沿革无专源明说，性质标注到位"},
    {"id": "G4", "status": "pass", "finding_ids": [], "note": "本轮纯文字，稿内如实标 audio_pending，旧 v36 代际音频声明待重制，未宣称匹配"},
    {"id": "G5", "status": "pass", "finding_ids": [], "note": "无重复段落/无关扩写凑时长；时长口径为'以实测为准'"},
    {"id": "G6", "status": "pass", "finding_ids": [], "note": "核心断言均有台账来源；已识别缺口全部列入'缺口与禁区'，未绕过"}
  ],
  "dimensions": [
    {"id": "A", "weight": 25, "level": 3, "weighted_score": 18.8, "evidence": ["1.3 八项断言与《清史稿》卷4 全文逐条对应成立（本轮独立重开）", "约 24 条关键断言与台账摘录一致，年代换算全核无误", "F001 归属形态失准（major）", "F002/F003/F010 归属精度 minor"]},
    {"id": "B", "weight": 20, "level": 3, "weighted_score": 15.0, "evidence": ["对象可辨认、指令保守可执行、封闭替代听法完整", "3.1/4.1 开头跨章软回指（F004）", "'以现场…为准'句式约 8 处，功能各异但语感重复（观察项）"]},
    {"id": "C", "weight": 20, "level": 4, "weighted_score": 20.0, "evidence": ["每章有实质解释：瓮城防线层次/九边与府志出处/墙体结构与配置账/庚戌→封贡全过程/修复史与通报/两塔新旧/城垣叠压五层", "3.1 本楼无专源偏薄但如实交代并以城圈视角补足，换景点测试通过"]},
    {"id": "D", "weight": 15, "level": 3, "weighted_score": 11.3, "evidence": ["整体自然克制，无通用赞叹/无对比骨架/无替游客规定感受", "F005 工作日志式自白 2 处（5.2）", "F006 元叙述框架 4 处（3.1/3.2/5.1）"]},
    {"id": "E", "weight": 10, "level": 4, "weighted_score": 10.0, "evidence": ["每章任务单一明确；延伸章标注清楚；开场只做定位；相邻章有区别；1.2 结尾只给结论级伏笔不预讲 2.2"]},
    {"id": "F", "weight": 5, "level": 4, "weighted_score": 5.0, "evidence": ["汉字数字、年号+公元换算、发音表齐备；2.2 人名密度高但由故事线牵引；'顺治六年八月'纪年原貌系父代理口径，章题已给 1649 锚点"]},
    {"id": "H", "weight": 5, "level": 3, "weighted_score": 3.8, "evidence": ["章节 ID 稳定、播读/非播读分区清楚、断言表可映射、时长状态真实", "F007 4.2 混入来源 ID 标记 [W16]，破坏断言 ID 标记体系"]}
  ],
  "coverage": {
    "chapters_total": 12,
    "chapters_read": ["0.1", "1.1", "1.2", "1.3", "2.1", "2.2", "3.1", "3.2", "4.1", "4.2", "5.1", "5.2"],
    "key_claims_total": 55,
    "key_claims_verified": 24,
    "unverified_claim_ids": ["W14（'考证严谨、修复有据'八字原文在台账四源摘录中未定位到，见 F010）", "W23（卷218 摘录未本轮重开，与卷4 互证一致）"],
    "sources_opened": ["https://zh.wikisource.org/wiki/清史稿/卷4（2026-09-17 本轮重开全文）"],
    "sources_unavailable": [],
    "random_entry_chapters": ["0.1", "1.1", "2.2", "3.2", "5.2", "3.1", "4.1"],
    "audio_reviewed": false,
    "field_verified": false
  },
  "chapters": [
    {"id": "0.1", "object": "登城口与城墙身份", "core_question": "这条线看什么、怎么听", "status": "pass", "finding_ids": []},
    {"id": "1.1", "object": "瓮城院内空间", "core_question": "这个院子是干什么的", "status": "pass", "finding_ids": []},
    {"id": "1.2", "object": "瓮城与墙体", "core_question": "这堵墙为什么修这么厚", "status": "pass", "finding_ids": []},
    {"id": "1.3", "object": "瓮城墙体与 1649 城破", "core_question": "'削城五尺'的说法从哪来", "status": "revise", "finding_ids": ["F001", "F009"]},
    {"id": "2.1", "object": "墙顶、垛口、望楼", "core_question": "墙的结构与配置怎么看", "status": "pass", "finding_ids": []},
    {"id": "2.2", "object": "墙顶步道（延伸故事）", "core_question": "防的是谁，后来怎样不打了", "status": "pass", "finding_ids": []},
    {"id": "3.1", "object": "东南角楼与转角", "core_question": "角楼是干什么的、这里看什么", "status": "revise", "finding_ids": ["F004", "F006"]},
    {"id": "3.2", "object": "角楼与身边新砖", "core_question": "这段墙是哪年的、怎么看待", "status": "revise", "finding_ids": ["F002", "F003", "F006", "F010"]},
    {"id": "4.1", "object": "城墙上雁塔现状", "core_question": "这塔是哪年的", "status": "pass", "finding_ids": []},
    {"id": "4.2", "object": "雁塔与碑碣", "core_question": "原来的雁塔在哪、经历了什么", "status": "revise", "finding_ids": ["F007"]},
    {"id": "5.1", "object": "和阳门与城圈", "core_question": "这段墙叠着多少层旧城", "status": "pass", "finding_ids": []},
    {"id": "5.2", "object": "下城口", "core_question": "怎么下去、还能看什么", "status": "revise", "finding_ids": ["F005", "F008"]}
  ],
  "findings": [
    {"id": "F001", "chapter_id": "1.3", "paragraph": 3, "quote": "城破之后的事，地方文献的记载更惨烈……这段说法出自地方文献的转述", "severity": "major", "type": "source", "basis": "verified_fact", "problem": "实际已核来源是大同市政府门户网站介绍页（W2，2018），属现代官方介绍；'地方文献'让听者理解为府志等旧志书依据，而《大同府志》原文恰恰仍在 pendingFacts 未核到——最敏感的一条断言被安上了比实际更高的证据形态", "evidence": "sources.json W13（sourceIds W2/W22/W23）与 pendingFacts'削城五尺史料原文待查《大同府志》'；本轮重开《清史稿》卷4 全文亦无此事", "action": "降精度：归属句改为实际来源（如'大同市政府的古城介绍里记着：……'），或按父代理 v04 待定项用'地方上的说法'口径；是否整句删除待地方志原文由父代理定", "suggested_text": "城破之后的事，市政府的古城介绍里记着更惨烈的一段：多尔衮入城以后下令屠城，并把城墙削低五尺。", "verification": "对照 W2 页面性质与 pendingFacts；父代理 v04 问题 2 仍开放", "audio_chapter_ids": ["1.3"]},
    {"id": "F002", "chapter_id": "3.2", "paragraph": 2, "quote": "市里 2019 年的报道说，这样的包砖修复覆盖了约百分之七十的遗存墙体", "severity": "minor", "type": "source", "basis": "verified_fact", "problem": "'市里的报道'指向不明：W12 是澎湃新闻 2019-04 报道（内引大同日报与黄河新闻网资料），并非大同市媒体本身的页面；归属粒度影响可信度判断", "evidence": "sources.json W12 来源条目（澎湃新闻，引大同日报/黄河新闻网资料）", "action": "改为'2019 年媒体报道里的大同资料显示'或点名'澎湃新闻 2019 年引述的资料'", "suggested_text": "2019 年媒体引述的大同资料说，这样的包砖修复覆盖了约百分之七十的遗存墙体。", "verification": "对照 W12 条目", "audio_chapter_ids": ["3.2"]},
    {"id": "F003", "chapter_id": "3.2", "paragraph": 4, "quote": "2024 年人民日报的报道，仍称大同为首批国家历史文化名城", "severity": "minor", "type": "source", "basis": "verified_fact", "problem": "W10 实为《人民日报海外版》2024-12-25（人民网山西频道转载），少'海外版'三字，归属不够精确", "evidence": "sources.json W10 来源条目", "action": "补'海外版'，或写'2024 年人民日报海外版的报道'", "suggested_text": null, "verification": "对照 W10 条目", "audio_chapter_ids": ["3.2"]},
    {"id": "F004", "chapter_id": "3.1", "paragraph": 1, "quote": "在墙顶上走的时候说过，到了转角要停下来细看", "severity": "minor", "type": "structure", "basis": "editorial_judgment", "problem": "跨章软回指未点名（实际指 2.1）；直接跳入 3.1 的用户虽能靠下一句'你眼前这座立在城墙转角上的楼'接上，但不符合本路线其余章节'第一站讲过/第二站'式点名口径", "evidence": "对照 3.2'先回答第二站留下的问题'、5.1'第一站讲过'的点名写法", "action": "改为'第二站在墙顶上走的时候说过'", "suggested_text": null, "verification": "随机入章测试复测 3.1", "audio_chapter_ids": ["3.1"]},
    {"id": "F005", "chapter_id": "5.2", "paragraph": 2, "quote": "具体位置和今天是否开放，我没有查到官方的统一说明……它今天的开放状态我没有核实", "severity": "minor", "type": "tone", "basis": "editorial_judgment", "problem": "'我没有查到/我没有核实'是把查证工作日志播给游客（v06 规则禁止的形态）；同稿其余位置已用'以现场公告为准'式简短归属正确处理", "evidence": "guidance v06 现场前提与章节独立性；对照 1.1'开不开门，以现场公告为准'", "action": "删'我'的查证自白，留不确定性归属：'和阳门一带的下城口没有官方统一说明——沿城墙找现场标识，按指引下城'；'它今天的开放状态以现场为准'", "suggested_text": null, "verification": "脱屏首听复测 5.2", "audio_chapter_ids": ["5.2"]},
    {"id": "F006", "chapter_id": "3.1", "paragraph": 4, "quote": "要跟你交代一句实话／要把话说准确（3.2）／这一点我只能讲到这儿（3.2）／要把边界说清楚（5.1）", "severity": "minor", "type": "tone", "basis": "editorial_judgment", "problem": "元叙述框架单看自然，四处累计成口播癖；都是在正式讲不确定性之前先播一段'我要说清楚了'", "evidence": "3.1 第 4 段、3.2 第 3/5 段、5.1 第 7 段", "action": "保留最必要的 1 处（建议留 3.1 角楼无专源那句），其余删框架直陈事实", "suggested_text": null, "verification": "D 维复扫同类框架", "audio_chapter_ids": ["3.1", "3.2", "5.1"]},
    {"id": "F007", "chapter_id": "4.2", "paragraph": 4, "quote": "最出名的一位是李殿林……[W24][W16]", "severity": "minor", "type": "production", "basis": "verified_fact", "problem": "全文角标为断言 ID 体系，此处混入来源 ID W16（断言 W16 是'投资 50 多亿元'，与本句无关），破坏标记一致性，音频提取与审核映射会误读", "evidence": "sources.json 断言 W16 vs 来源 W16（大同日报散文）；4.2 其余角标 [W21]–[W27] 均为断言 ID", "action": "删 [W16]，保留 [W24]（散文归属已在句内'大同日报的一篇散文里'交代）", "suggested_text": null, "verification": "全文角标体系一致性复查", "audio_chapter_ids": []},
    {"id": "F008", "chapter_id": "5.2", "paragraph": 3, "quote": "夜间下午五点到晚上十点，北城墙全域和东、西城墙的北段免费", "severity": "minor", "type": "fact", "basis": "verified_fact", "problem": "公告原文为'东、西城墙北段部分区域免费'，正文丢了'部分区域'，免费范围被放大；票务属动态信息，精度直接影响游客", "evidence": "sources.json W44/W13 公告引文'北城墙全域及东、西城墙北段部分区域免费开放'", "action": "补'部分区域'：'东、西城墙北段的部分区域免费'", "suggested_text": null, "verification": "对照 W13 公告原文", "audio_chapter_ids": ["5.2"]},
    {"id": "F009", "chapter_id": "1.3", "paragraph": 2, "quote": "摄政王多尔衮两次亲自领兵来，都半途折返", "severity": "minor", "type": "fact", "basis": "verified_fact", "problem": "第一次亲征（顺治六年二月—三月）拔浑源州、受降应州山阴后才旋师，'半途折返'更贴合第二次（至阿鲁席巴尔台校猎而还）；压缩后听者会以为两次都是走到半路就回去", "evidence": "《清史稿》卷4：'癸亥，多爾袞拔渾源州……己巳，應州、山陰降，多爾袞旋師，留阿濟格於大同'（本轮重开）；作者自列风险①同域", "action": "改为'两次亲自领兵来，都没能围到最后'或'都中途撤回'", "suggested_text": "摄政王多尔衮两次亲自领兵来，都没能围到最后；一直围在城下的，主要是阿济格的部队。", "verification": "对照卷4 六年二月/三月/七月纪事", "audio_chapter_ids": ["1.3"]},
    {"id": "F010", "chapter_id": "3.2", "paragraph": 1, "quote": "官方介绍里对这项工程的自我评价是'考证严谨、修复有据'", "severity": "minor", "type": "source", "basis": "unverified_claim", "problem": "八字直引在台账 W14 所列四源（W1/W2/W6/W12）的摘录中定位不到原文；非判其伪，但直引必须有精确 locator 才能留引号", "evidence": "sources.json W14 locator 仅给'2008 年开始…'与'同口径'，未指该八字出处页段", "action": "台账补精确出处（页+段）；若补不到，正文去引号改转述（'官方介绍里对这项工程有正面自我评价'）", "suggested_text": null, "verification": "在台账补 locator 后复核；未补前直引按待核实处理", "audio_chapter_ids": ["3.2"]}
  ],
  "keep": [
    "1.3 '顺治六年八月'纪年原貌+异文不口播+《清史稿》归属句，完整落地父代理 v04 口径，不要再动",
    "2.1/3.2/5.1 三处'没有公开的分段交代'口径前后一致且互不重复（伏笔—收口—点名回顾），3.2 结尾父代理建议句落地准确",
    "4.1/4.2 新旧两塔对照结构：身份一句话说死（'这座塔很新'），迁移史有节点有归属，结尾评价权交还游客",
    "0.1 身份收窄（省保+时代标注+六处国保不含城墙）与建城史一句挂 W01，是开场克制的好范例",
    "5.1 五层叠压线索全部挂 W02–W06 并明示'城圈尺度交代'，不指向脚下墙段"
  ],
  "revision_order": ["F001", "F008", "F009", "F002", "F003", "F010", "F005", "F006", "F004", "F007"],
  "unresolved": [
    "W-P005 维持 fixed_pending_review：v09 正文与证据逐条对应本轮已核（卷4 重开），但 1.3 归属词（F001）与压缩表述（F009）需先定点修订；关闭权在父代理",
    "父代理 v04 问题 2（屠城/削城保留地方记载口径 vs 整句删除待地方志原文）仍开放，F001 修订方案受其约束",
    "《清史稿》卷218 本轮未重开（台账摘录与卷4 互证一致）；点校本与《大同府志》原文未核"
  ],
  "open_parent_findings": [
    {"id": "W-P001", "status": "fixed_pending_review", "verified_in_v09": "1.1 首段两种听法，不承诺视野等价——与 v06 处置一致"},
    {"id": "W-P002", "status": "fixed_pending_review", "verified_in_v09": "1.1 仅写'2025 年大同古都灯会的实施方案里……仍然使用这些名称'，无现状推广"},
    {"id": "W-P003", "status": "fixed_pending_review", "verified_in_v09": "2.1 开场绑定开放步道+东南角楼+现场标识，无音频长度当边界"},
    {"id": "W-P004", "status": "fixed_pending_review", "verified_in_v09": "1.2 无'口径问题'工作日志与'九边之首'辩解"},
    {"id": "W-P005", "status": "fixed_pending_review", "verified_in_v09": "1.3 八项与卷4 逐条对应成立；遗留 F001/F009 两条修订项；不自闭"},
    {"id": "W-P006", "status": "fixed_pending_review", "verified_in_v09": "2.1 无墙段指向，3.2 结尾为父代理建议句"},
    {"id": "W-P007", "status": "closed_by_parent", "verified_in_v09": "3.2 无'批评与自辩'框架，通报与工程口径分述（维持关闭）"},
    {"id": "W-P008", "status": "fixed_pending_review", "verified_in_v09": "仅'2024 年报道仍称'日期限定，无'一直'推广"},
    {"id": "W-P009", "status": "fixed_pending_review", "verified_in_v09": "4.1 为'注意这句话'；全文计数修辞复查无残留"},
    {"id": "W-P010", "status": "fixed_pending_review", "verified_in_v09": "4.2 结尾事实对照，无人格化评价"},
    {"id": "W-P011", "status": "fixed_pending_review", "verified_in_v09": "4.1 无'构件都是那时候新做的'句"}
  ],
  "new_regression_checks": [
    "年代换算全核（洪武五年/正德十年/顺治元年/五年/六年/嘉靖二十九/三十/隆庆四/五年/天启四年/天兴元年/开元二十九年/汉高祖六年）无误",
    "指代扫描：无'前两处'式模糊回指；3.1 软回指记 F004",
    "观察动作全为'看/数'，无接触暗示（P008）",
    "排名类表述：'九边之首'已去正文，'当时最高古建'挂报道+时点（P012–P015）",
    "v07 边界一致性：'无分段交代'口径全稿一致，建成年未扩为构件年，报道称谓仅日期限定，无人格评价残留",
    "换景点测试：1.1/3.1 通识解释均锚定本站对象；删除测试：无纯重复段；脱屏首听：除 F004/F005 外指代可还原",
    "全文'这八个字/三个原因'类计数修辞：无残留"
  ],
  "guidance_updates_proposed": []
}
```

## Findings 明细（按修订顺序）

1. **F001（major，1.3）**：见 JSON。这是最优先修订项。当前归属词"地方文献"与已核来源（市政府网页）形态不符；父代理 v04 已就该句保留与否留了开放问题，本评估不越权定案，但归属词必须先降到与实际来源一致。
2. **F008（minor，5.2）**：票务范围丢"部分区域"，动态信息精度问题，一处改。
3. **F009（minor，1.3）**："都半途折返"压缩过度，卷4 纪事不支持两次同等表述；备选句已给。
4. **F002（minor，3.2）**："市里的报道"→ 点名媒体/资料链。
5. **F003（minor，3.2）**：补"海外版"。
6. **F010（minor，3.2）**：直引 locator 待补，否则去引号。
7. **F005（minor，5.2）**：删查证自白，留归属。
8. **F006（minor，3.1/3.2/5.1）**：元叙述框架减至 1 处。
9. **F004（minor，3.1）**：回指点名"第二站"。
10. **F007（minor，4.2）**：删混入的来源 ID 角标。

## 复核边界声明

本评估只对 v09（sha256 f446d58f…）负责；后续任何文本修改须重绑 hash 复审改动章节及关联章节。未试听音频、未现场核验、未重开除《清史稿》卷4 外的外部原页；F010 与卷218 项已如实标待核实。作者自检记录（datong-wall-evaluation-20260916-v01.md）仅用于输入边界确认，未作为评分依据。本意见交父代理审定，评估通道不自行关闭任何父代理问题。
