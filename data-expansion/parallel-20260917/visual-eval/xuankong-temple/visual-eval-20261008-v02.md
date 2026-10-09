# 悬空寺地图成图提案 v02（修订批）：visual-eval 独立评估 v02

- 日期：2026-10-08
- 通道：visual-eval（独立评估，只评不改；本意见待父代理审定，不自称正式验收）
- 单元性质：research 专线 v02 修订批（处置父代理 major XK-M001/002/003 与本通道前序 VE-XK-01..06 后的四态真实渲染重出）独立评审；research checkpoint 单元 `map-revision-v02-xk-m001-m003-ve-xk-fixes-four-state-render`（done-pending-parent-review）
- 适用主审：longrun xuankong-temple parent-review-20260923-v01（文本域 XK-P006/P010-013 等）、20260923-v02（地图域 XK-M001..M003 及对 VE-XK-02/06 核验口径的评估纠错）、20260924-v01（照片域 XK-PH001..004），本轮均实读全文
- 依据规则：任务包内嵌 evaluator v15 规则全文 + v11 既有口径（route_unverified 独立硬门槛、图例用户口径、四态证据、绑定输入 hash）
- 前序评估：visual-eval-20260922-v01.md（v01 批，VE-XK-01..06 出处）；同 hash 不重评，本轮全部输入 hash 与 v01 不同，按新批全量评

## 0. 输入与 hash 绑定（全部实算；随包 sha256-20261008.txt 10 项与本通道计算逐一吻合；research checkpoint 登记的 13 项输出 hash 亦全部吻合）

| 输入 | sha256 |
| --- | --- |
| map-20260922/map-proposal-xuankong-20261008-v02.md | 53d1a89e5a2f6e4461c2b99e869641e133e902f6142a979e1331aae97530b8f1 |
| map-data-xuankong-20261008-v02.md | 0d585e4ed29f1dc55a567c69977f12a4f431068122b59bb65f6ab50107efa222 |
| map-20260922/route-layout-proposal-xuankong-20261008-v02.json | b908d2ec6c50672196b576a5c0c66e31466d740774a1362ec6f9f51220f426ed |
| build-layout v02.py / map-harness v02.mjs / map-shot v02.mjs | d88d149e346ef076…/1cfea1b8bcb90179…/0725398da661ff8c…（前16） |
| overlay-preview-20261008/harness.html | bfd1fefb437f5384f1a7690f6f68864a35c22834327fbc572924351b2ad30031 |
| overlay-preview-20261008/overlay-capture-20261008.json | e8d15cf0f673db4c56b93679f725a3355b7d0375cea6d78b09ddb42a315eef28 |
| proposal-v02-390-default.png / .json(QA) | ec001d61cf22eb51…/ed79e86b8b9370c3…（前16） |
| proposal-v02-375-default.png / .json(QA) | cc8b86a87afa6ec9…/8734cd546a75a90d…（前16） |
| proposal-v02-390-zoom2-cluster.png / .json(QA) | 36373c6c5a4f1a69…/44acd99ced27c444…（前16） |
| proposal-v02-375-zoom2-cluster.png / .json(QA) | 51bd34435397a017…/4ca0cbd5cd87f8bf…（前16） |
| claims-20261008-v11.md | 041fa9fbf178a2a986d1d2c6d736506c9d9bf599d408e4731a22fb57a85f816c |
| gaps-20261008-v08.md | 60862497b54bcb715ae324de7d8c9c3efe9bb8e97a51e71cb277910e27ae35c5 |
| outline-20261008-v06.md（章节数核验用） | 2e489c640dc54797c55b863a4f4fc06fb7e1dfb424f15d84e02df0b2321dc43c |
| 主审三份（实读）：parent-review-20260923-v01 / v02 / 20260924-v01 | 83c6be18f84ac824…/126bf91efc893e80…/a774b45bcbecaed4…（前16） |
| 页面源码基线：miniprogram/miniprogram/pages/route/index.js | 6e011e99…（前16，与 2026-09-21 记录一致，未改动） |

## 1. 实际查看记录（四张 PNG 全部实际打开）

- 尺寸核验：390 态 PNG 780 宽、375 态 750 宽 = cssW×2，证实 deviceScaleFactor=2。
- **390 默认**：编号层为盘 1（金龙峡谷底，红选中环）与盘 3（悬空寺）；站 2 登临入口、站 4 寺下·终点已移出编号层，以灰色虚线圈 + 中性注记「登临入口（以现场为准）」「寺下·终点（以现场为准）」细引线呈现；页内置指北针 + 100m 比例尺在位（P1 允许条件 scale≤1.02）；崖壁标注可见；图例三行完整无溢出；无步行连线（route_unverified 诚实空载维持）；v01 的红虚线穿 4 号盘与红终标记均已不存在；全部标签可读、无压叠、无裁切。
- **375 默认**：与 390 一致，无新增裁切/压叠。
- **390 zoom2-cluster**：仅屏定指北针 + 50m 比例尺唯一一对在位；**v01 左下漂移深色横线（VE-XK-03）已消除**；寺簇散开清晰；登临入口注记出视口（缩放子视图聚焦寺簇的正常行为，记录在案非问题）；无压叠无裁切。
- **375 zoom2-cluster**：与 390 zoom 一致，同无漂移横线；无新增问题。

## 2. 补丁双层核实（P1/P2 仅注入 harness 预览，未落共享源码）

- 真实页面源码 miniprogram/miniprogram/pages/route/index.js 实读：无 P1/P2 标记，sha256 与 2026-09-21 记录一致，共享源码未改动。
- harness 注入副本 __PAGESRC__ 与真实文件 difflib 全文比对仅 2 处差异：P1 在 compass 块前插 `if ((this.mapView||{scale:1}).scale <= 1.02) {` 及对应闭合 `}`（各命中 1 次——世界坐标指北针/比例尺仅默认态显示）；P2 把 markers 构建的 `});` 改为 `}).filter((m) => !(layout.pendingStopIndices||[]).includes(m.i));`（命中 1 次——待核站移出编号层）。无其他注入差异。
- harness.html 内嵌 __LAYOUT__ 与 route-layout-proposal-xuankong-20261008-v02.json 逐字节全等。

## 3. 独立复算（非引用自报；复算脚本 verify-xk-v02-20261008.py 随本评估落盘于本目录）

**投影与站点**：stopsXy 四站复算与 layout 差 ≤0.005 layout 单位（等距圆柱投影 m/deg lat=111195.0、lon=85603.3，layout=m×0.625）。

**数据层距离断言**：崖线最近线段 22.4m（QA nearestSegDistLayout=14 吻合，map-data「约 22 m」成立）；恒山隧道 5 条 geometry 条目（首末点相同）平均质心 (39.65956294, 113.71192122) 与 map-data 逐位吻合 → 336.8m≈「约 337 m」，bbox-center 算法 366.6m 作另一算法注明、不并列——主审对 VE-XK-02 的纠错口径已正确落实；谷底 footway 中心 22.2m 吻合；toll_booth 205.1 / 停车场① 281.1 / 寺东厕所 144.3 / 水库 894.5 / Wikidata 35.4 / 维基条目 728.9 / 崖线质心 24.9 全部吻合。

**比例尺**：390 默认 fit scale=1.37212（高约束边）、375=1.32415 复算吻合；zoom2 50m → 85.76px(390)/82.76px(375)，与 QA 85.8/82.8 吻合。

**碰撞**：四态独立全对复算（标签×标签、标签×盘含 rOuter、盘×盘 + 引线重建 + chrome 区 + 视口裁切；注记/图例字宽按 10px/全角字估算）全部 0 碰撞 0 裁切，与 QA pairsChecked 28/28/15/15、collisions=[] 一致；pairsChecked 语义已从 harness 源码确认 = C(labels,2)+labels×discs+C(discs,2)（引线与 chrome 检查另计）——即主审就 VE-XK-06 确立的「渲染后坐标含引线」核验标准已正确实施，并经本通道独立复算。

**图例**：maxX1=332.6 < 373 无溢出、行间无重叠；「4 站·12 章」经 outline-20261008-v06 章节表核实（ch00-ch11 共 12 章：ch01-03 谷底 / ch04 登临 / ch05-09 寺内 / ch10-11 寺下）成立。

## 4. 父代理 major 与前序 findings 处置（逐条）

| 条目 | 处置 | 本通道核验证据 |
| --- | --- | --- |
| XK-M001（删世界坐标比例尺、只留屏定） | fixed_pending_parent | P1 补丁 scale≤1.02 守卫（§2）；默认态页内指北针+100m 比例尺在位，zoom 两态仅屏定指北针+50m 比例尺唯一一对，漂移横线不再出现（§1） |
| XK-M002（图例「站点编号=章节顺序」错（4 站 12 章）+ 红虚线穿 4 号盘须删） | fixed_pending_parent | 图例改「4 站·12 章」并经 outline v06 核实 12 章成立（§3）；四态无红虚线、无红终标记（§1） |
| XK-M003（待核点移出可导航层 + 补崖壁关系） | fixed_pending_parent | P2 filter + pendingStopIndices=[1,3] 移出编号层，改灰虚线圈+中性注记（§1/§2）；崖壁标注已在图（§1）。充分性定夺权在父代理 |
| VE-XK-01（谷底 12m 口径混写） | fixed_pending_parent | v02 文档 §3/§4.3 已分清「中心约 22 m／步道最近点约 12 m」两口径，复算 22.2m 吻合（§3）；「最近点」措辞的残留精度问题另立 VE-XK-07，不阻断本条关闭 |
| VE-XK-02（恒山隧道「约 370 m」） | fixed_pending_parent | **接受主审纠错**：本通道原「366.5≠约 370」舍入异议经指正不成立；问题本质是同一 way 1316287390 两套质心取法差约 30 m 需统一口径，而非强制改 337。v02 采平均质心 336.8≈约 337 m、bbox-center 366.6 m 注明为另一算法不并列（§3），纠错口径落实，按主审框架关闭并记录本通道原异议被指正 |
| VE-XK-03（zoom 左下漂移深色横线） | fixed_pending_parent | zoom 两态实测无漂移线段，P1 屏定化生效（§1） |
| VE-XK-04（「待核」验证状态词入用户标签） | fixed_pending_parent | 用户可见措辞改「登临入口（以现场为准）」「寺下·终点（以现场为准）」（QA pendingAnnotations 实录），验证状态留文档层（§1/§3） |
| VE-XK-05（QA dpr 字段口径矛盾） | fixed_pending_parent | QA 改 dpr=2 并附 dprNote「canvas backing scale; equals CDP deviceScaleFactor=2 (PNG pixel size = cssW*2)」，与 PNG 实测尺寸一致（§1） |
| VE-XK-06（zoom  discs 模型/可见不分；零碰撞核验口径） | fixed_pending_parent | 按主审确立的核验标准执行：未变换模型值的零碰撞不算数，必须用渲染后坐标含引线。v02 QA 以渲染后坐标输出并含引线检查；本通道独立复算（含引线重建 + chrome 区 + 视口裁切）四态 0 碰撞成立（§3） |

## 5. 新发现

| ID | 严重度 | 类型 | 位置 | 问题与证据 | 最小修订 | 验收方法 |
| --- | --- | --- | --- | --- | --- | --- |
| VE-XK-07 | info | fact/口径 | map-data v02 §3 谷底行、§4.3 表、§6 修订记录共三处「（步道）最近点约 12 m」 | 复算：12 m 实为步道**最近节点**距离（decoded minDistToTemple=12.2 m）；逐段最近点（点到线段）复算 9.1 m。严格几何口径下「最近点」应为 9 m 级；现写法高估约 3 m，不影响方向级结论 | 措辞改「步道最近节点约 12 m」，或数值改约 9 m | 新版口径与节点/逐段算法对应一致，haversine+点到线段复算 |
| VE-XK-08 | info | on_site/visual | 四态注记引线端点；默认态登临入口注记 | 注记引线端点止于文字中心（由文字晕圈遮盖，四态均不影响可读性，记录备查）；默认态登临入口注记与虚线圈余量按 10px/全角字估算约 1 px 偏紧，真实字宽下可能相触 | 接入页面层按真实字宽复测余量；必要时注记外移 2-4 px | 页面层真实字宽渲染下注记与图形无接触 |

## 6. 硬门槛与外部未核项

- **route_unverified：维持**（独立硬门槛，不因渲染质量洗消）；全稿 pendingGeo 项维持未核实；pendingStopIndices=[1,3] 的灰虚线圈+「以现场为准」注记本身即该门槛的诚实表达。
- **微信 L4 / 小程序 250px 真实容器：未验证**（本环境禁用可见 GUI，与既有通道一致）。
- 证据层级：提案预览（harness 注入补丁渲染）≠ 小程序运行；P1/P2 为提案层补丁，接入决策与落源码权在父代理。
- overpass 对外重查本环境仍 HTTP 406（2026-09-22 复测记录沿用）；崖线几何为 2026-05-06 镜像快照已如实标注。

## 7. 结论

三项父代理 major（XK-M001/002/003）与前序六项 findings（VE-XK-01..06）修复全部成立 → fixed_pending_parent；其中 VE-XK-02 按主审纠错框架关闭，本通道原舍入异议被指正处已如实记录。新增两条 info（VE-XK-07 口径精度、VE-XK-08 字宽余量）。渲染质量与诚实空载纪律维持：四态零碰撞零裁切、比例尺/投影/距离复算精确、全部 hash 属实、P1/P2 未越权落源码。意见：提案层处置完成，达父代理复核候选；不自称验收，关闭权在父代理。

## 8. 边界声明

本轮仅写本文件、复算脚本 verify-xk-v02-20261008.py 与 visual-eval 通道 checkpoint/activity；被评图片与 research 目录、共享小程序源码均未改动；未发布/提交/推送；无头只读截图未开可见 GUI；云冈冻结未动；未派子代理。
