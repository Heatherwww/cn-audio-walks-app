# datong-wall W-M001 拓扑重核与 proposal 20261008（数据/文档层，无新图）独立评估 v05

评估通道：visual-eval（独立评审，只写意见，不改被评产物）。评估日期：2026-10-08。
规则/反馈截止版本：narration-guidance/evaluator 20260924-v15；datong-wall parent-review 20260923-v01/v02（W-M001/W-M002 出处，2026-10-06 已实读全文，本轮复核其处置）；dispatch-policy 20260917。
层级声明：**本轮无新渲染截图**（site-wall 如实声明 20260922 八态仍绑旧锚点几何、列下一轮单元）；本评估对象为拓扑重核文档与 layout 提案 JSON 的数据层，不涉图像目检；route_unverified 维持；L3/L4 页面与真机证据层级不变。

## 一、输入与 hash 绑定（本通道 2026-10-08 实算，与 site-wall checkpoint 登记一致）

| 输入 | sha256（前16） |
| --- | --- |
| topology-recheck-wm001-20261008-v01.md | 427ef21950ae9323 ✓ |
| route-layout-proposal-20261008.json | aed52e5c958f7447 ✓ |
| build-proposal-20261008.mjs | eb655eeae3556fd3 ✓ |
| osm-way-866579420.json | a17380b806dedf3a ✓ |
| overpass-query-20261008.txt | 64b8cd42ee4c7b7e ✓（查询文本与所述 bbox/要素类型一致） |
| overpass-corner-20261008.error.html | 37b2ff87b09dfe5a ✓（确为 500 错误页正文） |
| 对照：route-layout-proposal-20260922.json | 3907c3ff66044deb ✓（diff 基线） |
| 只读输入：datong-wall-geo-20260916.json | 4a95e892ab5b0d8c（旧记录沿用） |

## 二、W-M001 复算确认（旧锚弃用的算术）

以只读 geo JSON 独立复算：
- 底图护城河 waterLines[0].pts **逐字节包含所述拐点 (113.3061037, 40.0838959)**——拐点真实存在于提取数据，非新造。
- 旧锚 (113.2996, 40.0836) → 拐点：**554.3 m，与文档逐位吻合**（正西偏）。
- 旧锚 → 护城河角区（waterAreas[0] 西缘近 lat 40.0847 处 113.306068,40.0846983）：本通道算得 563.7 m，文档称 563.4 m——角区取点差异 0.3 m 级，结论一致。waterAreas[0] bbox（lon 113.3061–113.3072 / lat 40.0847–40.1008）与文档"西/南边缘 ≈(113.3061–113.3063, 40.0847)"吻合。
- 旧锚选点片段 way/1313852568 的"两端点距角区 563–621 m"：该 way 几何不在 geo JSON 要素内（全文仅 station note 引用 1 次），**此一项未能从工件独立复算**；与已证实的 554.3/563.7 m 量级自洽，不判错，登记为外部未核余项。
- 结论成立：旧锚与底图自身转角几何不自洽，弃用有据。本通道 v03 轮曾对锚点地理有效性的接受已按主审口径撤回，本轮复算支持 W-M001 原判。

## 三、osm.org 单要素验证复核（way/866579420）

对留档载荷 osm-way-866579420.json 复算：tags 仅 `tourism=attraction`（无名称，属实）；8 节点引用（7 唯一，闭合环）；lat 40.0845355–40.0848876 / lon 113.3051962–113.3054392 逐位吻合；NS 39.2 m × EW 20.7 m 与"约 39×21 m 建筑尺度足迹"吻合。
- 均值中心：按 7 个唯一节点复算 (40.0847252, 113.3053139)，与文档值 (40.0847343, 113.3052992) 差约 1.2 m（疑为含闭合重复点的 8 点均值口径）；据此中心→拐点 114.1 m（文档 115.7 m）、→旧锚 502.0 m（文档 501.0 m）。差异 ≤1.6 m，不影响"转角区几何佐证"结论；登记为 VE-WA-07（info，均值口径未注明）。
- 文档"未命名不证明身份，不升级为角楼确认"的边界与载荷一致，无越界断言。

## 四、proposal 20261008 diff 与投影复算

新旧 proposal 递归 diff 共 21 处叶子变更，全部落在文档§4 声明范围内：anchorCandidates[2] 的 lon/lat/xy/note/recheck 五项；proposedRouteText basis/items[4]（与文稿 v14 对象枚举+自由点播口径同步，84eef290→3d9e53e1 引用更新）；unplacedStations[1]（雁塔）locatingEvidence/evidenceAccessDate/reason（维持不设点，附来源）；meta 六项（revision/supersedes/generated/routeUnverifiedNote/wmFindingsDisposition/geometryUnchangedFrom 改指 20260922）。**features/geoFit/bbox/stopsXy(null)/anchorOnly(true)/labels/其余锚点零变化声明经 diff 证实**；无夹带。
- 锚点投影：由两未动锚点仿射拟合（永泰门瓮城 (113.295311,40.0843383)→(283.6,523.9)；和阳门 (113.3055519,40.0920583)→(828.8,-9.6)），新锚 (113.3053,40.08473) 复算 (815.39, 496.83) 与文档 (815.4, 496.8) 吻合；旧锚回代 (511.9, 574.9) vs 旧值 (511.9, 575)，误差 ≤0.1 px 属实。
- 新锚 (=多边形中心取整) 距护城河拐点约 115 m，落于转角区——图面锚点与底图转角拓扑自洽，W-M001 的几何不自洽消除。身份仍为**角区估计**（anchor_kind=area_estimate、approx、visitor_stop=false 维持），文档已声明若父代理要求更严口径可移入 unplaced。
- 一处记录类观察：meta.geometryUnchangedFrom 的 geo_sha256/geometryCheck_sha256 两机器可核字段本轮被移除、改为 prose 说明；建议保留字段级绑定（并入 VE-WA-06 记录项）。

## 五、环境与通路观察（新 finding VE-WA-06，info）

文档§2"Overpass 本网络不可达（三端点 406/500、nchc DNS 不可解析）"按其环境如实留档；但本通道今日实测：**overpass-api.de POST+显式 User-Agent 可得 HTTP 200**（GET 默认头 406 复现一致；shuanglin 专线同法成功重查，见 visual-eval/shuanglin-temple/visual-eval-20261008-v04.md §六）。即"转角区无其他命名要素"的全要素扫描缺口**无需新凭证即可闭合**（查询文本已留档可直接复跑）。建议 site-wall 下一轮以 POST+UA 补该扫描；本通道不代为产生其数据。

## 六、findings 处置汇总

| ID | 严重度 | 本轮状态建议 | 依据 |
| --- | --- | --- | --- |
| W-M001（父代理 major，登记跟踪） | major | fixed_pending_parent（算术层已确认+新锚几何自洽；角区估计的身份充分性与是否移入 unplaced 定夺权在父代理；渲染截图未重跑，新图落盘后按新 hash 再评） | §二/§三/§四 |
| W-M002 | major | 维持 open（完整导览图未处置，证据未到不虚构） | 文档§5 |
| VE-WA-02 / VE-WA-03 | minor/info | 维持 open（本轮未动） | — |
| VE-WA-06 | info | 新增：Overpass POST+UA 通路可闭合角区全要素扫描；geo_sha256 字段级绑定建议保留 | §五/§四 |
| VE-WA-07 | info | 新增：多边形均值中心口径差 ~1.2 m，建议注明口径（含/不含闭合重复点） | §三 |
| route_unverified | 硬门槛 | 维持阻断 | 提案 routeUnverifiedNote 在场 |

## 七、结论（仅意见，待父代理审定）

W-M001 重核的关键算术（554.3 m、563 m 级、115 m 级角区距离、39×21 m 足迹、投影 (815.4,496.8)、旧锚回代 ≤0.1 px）经独立复算成立；hash 绑定 8 项全部属实；新旧 proposal diff 21 处全部在声明范围内、零变化项证实；文本互证链（S1–S6）来源性质分级与弃用项登记合规（本通道未重开各网页原文，文本证据内容本身未独立核验——列为本轮核验边界）。两项 info 新增（VE-WA-06/07）。意见：W-M001 建议 fixed_pending_parent；待重跑渲染八态（新锚点几何）后按新 hash 做图像层评估。不自称验收通过。
