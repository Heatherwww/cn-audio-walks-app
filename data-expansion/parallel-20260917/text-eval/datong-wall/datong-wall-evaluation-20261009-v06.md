# datong-wall 独立评估 · 2026-10-09 v06（v15 定点复审：F014 处置核验）

**决策：pass（文字评估意见，指示性 95.0 维持）。** v15（72598d5e…）已进 site-wall checkpoint latest_complete 且 hash 本轮实算匹配，受理为送评稿。v14↔v15 全量 diff 26 行逐段核对，与稿头声明完全一致：唯一正文改动为 2.1 第四段垛口句"右手边城墙外沿"改"靠城外一侧"（采用上轮评估给出的替代句逐字），其余为稿头/章节表 2.1 行/断言表 W11 行/缺口区/十轮处置表/自评记录/Changelog 同步区，无夹带改动。F014 核为 fixed_verified；F001–F013 维持 fixed_verified（正文相应区逐字未变）；父代理 0923-v01 六条维持 fixed_pending_review。新增/加强断言仅一处方向中立化编辑修订，无新增外部事实；修改句前后两段与同章开场"外沿的垛口"对象提示口径一致，按南墙东行/西行两种走法复读均成立。播读区"右手边/左手边/右手/左手"全文检索改后清零；"没有核实到/没有交代/没有查到/本次查阅"播读区维持清零（命中均在台账区）；3.1 平面方位句（南墙向西/东墙向北）为 v11 起保留的既定口径，未变。无新 finding。route_unverified 外部阻断（雁塔站位/墙顶连通/和阳门下城口 pendingGeo）维持，与待父代理审定项一起继续阻断音频与接入；本 pass 仅为文字评估意见，不构成本路线正式验收。核验边界：v15 修订区与 2.1 全章逐字重读＋全稿 diff 复核＋两区检索；外部来源本轮未重开（本单元不涉动态信息句，票务口径沿用 2026-10-08 双源重开记录）；未试听音频、未现场核验。

```json
{
  "schema_version": "1.0",
  "route_id": "datong-wall",
  "manuscript": {
    "path": "data-expansion/parallel-20260917/site-wall/datong-wall/datong-wall-full-guide-20261008-v15.md",
    "version": "v15",
    "sha256": "72598d5e37ed80274545cb4449cdd3e3eb5e9cc20e65a22486deae61a811daee",
    "submission_check": "已进 site-wall checkpoint latest_complete 且 hash 本轮实算匹配；v14↔v15 全量 diff 26 行复核与稿头声明一致（正文仅 2.1 第四段一句方向词中立化；其余为稿头/章节表/断言表 W11 行/缺口区/处置记录十轮表/自评/Changelog 同步）；v14（3d9e53e1…）为上一轮已评基线"
  },
  "guidance_version": "20260924-v15",
  "evaluator_version": "20260924-v15",
  "evaluation_date": "2026-10-09",
  "decision": "pass",
  "total_score": 95.0,
  "score_note": "文字评估意见，指示性；仅绑 v15 hash（72598d5e…）。F014 修复后 B 维仍维持 3 档：唯一扣分依据收缩为 3.1 转角双方向观察句的角楼视野未经现场核验（作者自列风险、本通道前轮认同保留待核的既定项，非新缺陷）；route_unverified 为独立外部阻断不计入总分。不作接入或音频依据",
  "parent_review_read_at_cutoff": [
    {"path": "data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v01.md", "sha256": "d116c11f7cb15693dbd3cf32914238c0dc9ecf1ac3a40cfb5ea6141d75f91b79", "note": "文本域最新（无 v03+，本轮目录复核）；六条定点修订前轮已逐条核属实"},
    {"path": "data-expansion/longrun-20260915/datong-wall/parent-review-20260923-v02.md", "sha256": "a2b1368d398bd08c5532d2d761235c2e35132757ebb2e210bf1f69e9e68bae1c", "note": "地图域 W-M001/W-M002，登记 visual-eval/制作通道，本通道仅登记不评"}
  ],
  "rules_read": [
    {"path": "data-expansion/editorial/narration-guidance-20260924-v15.md", "sha256": "2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023", "note": "editorial 目录本轮复核无 v16+"},
    {"path": "data-expansion/editorial/narration-evaluator-20260924-v15.md", "sha256": "ba0aac90e063472d80cccc0b0ec4d7987db2a7716a7556c1f180332217fc1746"},
    {"path": "codex-k3-runner/parallel-dispatch-policy-20260917.md", "sha256": "f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0"},
    {"path": "codex-k3-runner/parallel-text-eval-prompt.txt", "note": "本轮开卷全读 727 行"}
  ],
  "hard_gates": [
    {"id": "G1", "status": "pass", "finding_ids": [], "note": "修订句无新增外部事实；'靠城外一侧'与原句'城墙外沿'同指垛口朝外一侧，同句'从缺口向外放箭放铳'自证朝外"},
    {"id": "G2", "status": "pass", "finding_ids": [], "note": "F014 处置后播读区方向依赖清零（全文检索'右手边/左手边/右手/左手'零命中）；'往东/沿墙顶'顺序指令无残留（v14 口径维持）；3.1 平面方位句为既定保留口径。route_unverified 外部阻断维持（pendingGeo：雁塔站位/墙顶连通/和阳门下城口），稿头与缺口区如实保留，列入 unresolved 阻断音频/接入"},
    {"id": "G3", "status": "pass", "finding_ids": [], "note": "分级表述区逐字未变（v14 已核）"},
    {"id": "G4", "status": "pass", "finding_ids": [], "note": "纯文字交付，稿内如实标 audio_pending；未宣称任何音频匹配"},
    {"id": "G5", "status": "pass", "finding_ids": [], "note": "无凑时长改动；时长口径'以实测为准'维持"},
    {"id": "G6", "status": "pass", "finding_ids": [], "note": "修订句不涉来源；核心断言台账与缺口区逐字未变"}
  ],
  "dimensions": [
    {"id": "A", "weight": 25, "level": 4, "weighted_score": 25.0, "evidence": ["修订句为方向中立化编辑修订，无新增/加强外部断言；断言表 W11 行登记与正文一致"]},
    {"id": "B", "weight": 20, "level": 3, "weighted_score": 15.0, "evidence": ["F014 修复成立：'靠城外一侧'方向中立，南墙东行/西行两走法复读均成立，与同章开场'外沿的垛口'对象提示口径一致；单章点播与自由点播前提不受损", "维持 3 档的唯一依据：3.1'南墙向西伸过去，永泰门就在那个方向；东墙向北排过去'为平面方位描述，角楼视野未经现场核验（作者自列风险，前轮认同保留待核，pendingGeo 解除前维持）"]},
    {"id": "C", "weight": 20, "level": 4, "weighted_score": 20.0, "evidence": ["实质内容与 v14 逐字相同（v05 轮已评 4 档），修订未减信息量"]},
    {"id": "D", "weight": 15, "level": 4, "weighted_score": 15.0, "evidence": ["播读区审稿腔/检索过程口播维持清零（本轮复核命中全在台账区）；改后句口语自然度与邻句一致"]},
    {"id": "E", "weight": 10, "level": 4, "weighted_score": 10.0, "evidence": ["章节结构与任务分配未变"]},
    {"id": "F", "weight": 5, "level": 4, "weighted_score": 5.0, "evidence": ["改后句首听可理解：'靠城外一侧'不依赖行走方向；无新增专名/数字"]},
    {"id": "H", "weight": 5, "level": 4, "weighted_score": 5.0, "evidence": ["v15 在 checkpoint 且 hash 实算匹配；十轮处置表/自评/Changelog 登记齐备；v14↔v15 diff 与声明一致"]}
  ],
  "coverage": {
    "chapters_total": 12,
    "chapters_read": ["2.1（全章逐字）", "0.1/1.1/1.2/1.3/2.2/3.1/3.2/4.1/4.2/5.1/5.2（经全量 diff 复核确认与 v14 逐字相同，v05 轮已逐章全读）"],
    "chapters_read_note": "增量复审口径：v14↔v15 全量 diff 26 行逐段核对＋2.1 全章与修订句前后两段逐字重读＋方向词/审稿腔两区全文检索；未变章节沿用 v05 轮（2026-10-08）逐章全读记录，不重读充数",
    "key_claims_total": 55,
    "key_claims_verified": 36,
    "key_claims_note": "本轮无新增带源断言；v05 轮核验记录沿用（含 W45 票务双源 2026-10-08 重开一致）；修订句为无事实增量的编辑修订",
    "unverified_claim_ids": ["W23（《清史稿》卷218 点校本未核）", "W48（陈列馆详情页未打开）", "pendingGeo（雁塔位置、墙顶连通、和阳门下城口）", "第五批省保确切公布文号", "2026-06-12 公告官方原页（转载双源交叉维持）"],
    "sources_opened": [],
    "sources_unavailable": [],
    "sources_note": "本单元不涉动态信息句，未重开外部来源；票务口径沿用 2026-10-08 本通道双源重开记录（时效 1 日，在有效窗口内）",
    "random_entry_chapters": ["2.1"],
    "audio_reviewed": false,
    "field_verified": false
  },
  "chapters": [
    {"id": "0.1", "status": "pass", "finding_ids": []},
    {"id": "1.1", "status": "pass", "finding_ids": []},
    {"id": "1.2", "status": "pass", "finding_ids": []},
    {"id": "1.3", "status": "pass", "finding_ids": []},
    {"id": "2.1", "status": "pass", "finding_ids": ["F014 fixed_verified"]},
    {"id": "2.2", "status": "pass", "finding_ids": []},
    {"id": "3.1", "status": "pass", "finding_ids": []},
    {"id": "3.2", "status": "pass", "finding_ids": []},
    {"id": "4.1", "status": "pass", "finding_ids": []},
    {"id": "4.2", "status": "pass", "finding_ids": []},
    {"id": "5.1", "status": "pass", "finding_ids": []},
    {"id": "5.2", "status": "pass", "finding_ids": []}
  ],
  "findings": [
    {"id": "F014", "chapter_id": "2.1", "paragraph": 4, "quote": "沿着墙顶走，留意靠城外一侧那一排高高低低的垛口", "severity": "minor", "type": "on_site", "basis": "verified_fact", "problem": "（原问题）'右手边城墙外沿'预设行走方向，全稿改对象自由点播后成方向依赖残留", "evidence": "v15 已按上轮评估替代句逐字改正；两种走法复读均成立；同章开场'外沿的垛口'口径一致；全文检索方向依赖词清零", "action": "无需再改", "suggested_text": null, "verification": "fixed_verified（本轮），关闭权在父代理", "audio_chapter_ids": ["2.1"]}
  ],
  "parent_findings_status": "W-P005/W-P012/W-P013/W-P014/W-P015/W-P016/W-P018/W-P019/W-P020/W-P021/W-P022 维持 fixed_pending_review（0923-v01 六条前轮逐条核属实，本轮正文相应区逐字未变）；W-P017 经父代理确认关闭；W-P002/W-P006/W-P007 closed_by_parent；W-M001/W-M002 地图域登记 visual-eval",
  "new_regression_checks": ["方向依赖词全文检索（右手边/左手边/右手/左手）：播读区清零", "审稿腔模式（没有核实到/没有交代/没有查到/本次查阅/官网没写/不作定论/不替它编）：播读区清零，命中全在台账区", "'都/一直/全部'无新增全称承诺（diff 范围核查）"],
  "guidance_updates_proposed": [],
  "keep": ["2.1 改后句'靠城外一侧'方向中立表述（本伦验收方式确立，不应再动）", "v05 轮 keep 项维持：1.2 口径收窄写法、3.2 通报段动机归属、4.1/4.2 两塔对照收尾、0.1 对象枚举+自由点播、W-P019 处置模式"],
  "revision_order": [],
  "unresolved": ["route_unverified 外部阻断维持：雁塔站位、墙顶连通、和阳门下城口未核实（pendingGeo），解除前不制作正式音频、不接入", "父代理 0923-v01 六条与 F001–F014 的正式关闭权在父代理", "v03 评估对 v10 的 reject（G2）与父代理 v04 revise 的门槛归类差异仍交父代理裁定", "sources.json（20260916-v04，旧目录只读）与 v10 起断言对照表的差异待父代理处置"]
}
```

## 复核记录（复审规则 §8）

- hash 绑定：v15 72598d5e…本轮实算与 site-wall checkpoint latest_complete 一致；v14 3d9e53e1…为已评基线。
- 变更章节：仅 2.1；v14↔v15 diff 26 行全部账户化（稿头 2、章节表 1、正文 1、断言表 1、缺口区 1、处置记录+10、自评+2、Changelog+2 等同步区）。
- 旧 finding 处置：F014 → fixed_verified；F001–F013 维持 fixed_verified（正文相应区逐字未变，不重核充数）。
- 新增句核查（v08 规则）：唯一新句无外部事实增量；前后两段一致性成立。
- 关联章节检查（动线/术语类修改要求）：2.1 开场对象枚举、末段转角预告、3.1 平面方位句均不受本次改动影响。
- 不重复打分原则：本评估仅绑 v15 hash；95.0 为指示性分数延续口径（B 维扣分依据已收缩为单一既定待核项），不作验收依据。

评估意见待父代理审定；findings 关闭权在父代理。
