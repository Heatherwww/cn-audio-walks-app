# 晋祠成图提案文档 v02（VE-JC-06..10 补记版）：visual-eval 独立复核 v04

- 日期：2026-09-22
- 通道：visual-eval（独立评估，只评不改；本意见待父代理审定，不自称正式验收）
- 单元性质：文档修订复核（纯文档变更，渲染产物未变，不重新评分整包）
- 依据规则：guidance/evaluator 20260917-v11（绑定输入 hash、复审逐条关闭或保留）；jinci parent-review v01/v02（本轮无新版主审）

## 0. 输入与 hash 绑定

| 输入 | sha256 | 说明 |
| --- | --- | --- |
| site-jinci/jinci/map-20260922/map-proposal-jinci-20260922-v02.md | 10a7cf5a26491250f1f02d0aec19b1630450eecdb8d649c256a750b42bb521bb | 本轮实评对象 |
| 对照 v01 文档 | 34d8260f21ceba06ad30a52c2abad96b3386eabae0fa79789e90fbf38ee04c40 | 本通道 v02 轮已评 |
| 渲染产物 11 项（四 PNG/四 QA/capture/harness/layout v02） | 7332733e…/8a5aa2f3…/0e3ebef3…/e1d40810…（PNG 前16）；cf92286c…/edbf3f20…/37af9515…/101b60d6…（QA 前16）；d156f834…/a2b7906a…/e3e74589… | 2026-09-22 重算与本通道 v02 评估绑定值逐一一致：「渲染产物零变化」声明**属实** |

## 1. 变更范围（v01↔v02 全量 diff）

仅 6 处：标题/版本行；头部新增 v02 版本说明；§3 表四行（默认态指北针口径、zoom 态盘计数口径、终标记位移值）+表后口径注；§4 补 dpr 字段口径；§6 补共点分离位移披露+终标记改两态值；§9 结尾补吸收记录。无其他改动，无夹带新事实断言。

## 2. VE-JC-06..10 逐条对账

| Finding | v02 处置 | 本通道复核 | 结论 |
| --- | --- | --- | --- |
| VE-JC-06（minor，共点分离位移未披露） | §6 新增专条：开场盘 drawn (312.79,192.48)、第1站盘 (312.79,223.98)、锚点真位 (312.79,≈208.23)、纯垂直 ±15.75 CSS px；机制未完全定位如实记录 | 与本通道 v02 实测（192.48/223.98、真位 208.24、±15.76）一致（0.01px 舍入差）；「机制未完全定位」与本通道结论相同，未冒充已定位 | fixed_pending_parent |
| VE-JC-07（minor，§3 默认态指北针口径矛盾） | §3 默认行改「页面自绘指北针+100m比例尺（见下注）」+表后口径注（页面无条件自绘 vs 叠层 screenFixed 仅 zoom，capture null 仅指叠层） | 与本通道查实的根因（harness 叠层 mv.scale>1.05 才画、页面 renderGeoLayoutMap 无条件自绘）一致；语句与 capture 字段口径现已自洽 | fixed_pending_parent |
| VE-JC-08（info，终标记只写 zoom 14px） | §6 改「默认态 28 CSS px、zoom 态 14 CSS px」并引 capture 两态实测（101.05/73.05、87.05/73.05） | 与 capture 两态值一致（本通道 v02 已核 capture）；§3 表默认行同步改 28px | fixed_pending_parent |
| VE-JC-09（info，qa.dpr=3 与 dsf=2 矛盾） | §4 新增字段口径注：dpr=3 为页面 devicePixelRatio 探测值，dsf=2 为截图驱动声明，PNG 尺寸证实 dsf=2 | 与本通道 v02 的实证（780/750×616=cssW×2×(250+58)×2）一致 | fixed_pending_parent |
| VE-JC-10（info，zoom discs=7 模型/可见不分） | §3 zoom 行改「7（模型）/4（可见）」+注列可见 4 盘（献殿/鱼沼飞梁/圣母殿/难老泉）+终标记 | 与本通道 v02 目检/复算（模型 7 含视口外 3 盘、可见 4+终）一致 | fixed_pending_parent |

## 3. 新发现问题

| ID | 严重度 | 类型 | 位置 | 问题与证据 | 最小修订 | 验收 |
| --- | --- | --- | --- | --- | --- | --- |
| VE-JC-11 | minor | production/引用 | v02 文档头部版本说明 | 「吸收 visual-eval-20260922-**v01**.md（hash 3cdb7577…99a2）的 VE-JC-06..10」引错文件：VE-JC-06..10 出自 visual-eval-20260922-**v02**.md（cac151005aa1…acc7）；3cdb7577 是数据层评估（产 VE-JC-01..05）。结尾 §9 写「visual-eval v02」正确，前后不一致 | 版本说明改引 v02 文件与其 hash | 文档新 hash 后引用与 finding 出处一致 |

## 4. 硬门槛与结论

- route_unverified、微信 L4/真实容器未验证：维持不变（本单元纯文档）。
- K1 叠标（26.0×9.5px 两标签均可读）定夺权仍在父代理，本文档未改动该处。
- 决策：VE-JC-06..10 五条补记**全部属实、精确、无夹带**，建议 fixed_pending_parent（关闭权在父代理）；新增 VE-JC-11（minor 引用勘误）。修订 VE-JC-11 后文档达父代理复核候选。渲染产物 hash 未变声明独立核实成立，本通道 v02 成图评估结论继续有效。

## 5. 边界声明

本轮仅写本文件与 visual-eval 通道 checkpoint/activity；被评文档与 site-jinci 目录未改动；未发布/提交/推送；未开 GUI。
