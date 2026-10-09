# 大同城墙 proposal 20261008-v02 + 重核文档 v02：visual-eval 独立评估 v06

- 日期：2026-10-08
- 通道：visual-eval（独立评估，只评不改；本意见待父代理审定，不自称正式验收）
- 单元性质：site-wall v02 批（处置本通道 v05 新增 VE-WA-06/VE-WA-07：Overpass POST+UA 角区全要素扫描、geometryUnchangedFrom 字段级绑定恢复、多边形均值口径注明）独立评审；site-wall checkpoint 单元「datong-wall 地图 proposal 20261008-v02 + 重核文档 v02」（awaiting_parent_review）
- 适用主审：longrun datong-wall parent-review-20260923-v01（d116c11f…）/ v02（a2b1368d…），前轮已实读；本轮无新主审
- 依据规则：任务包内嵌 evaluator v15 全文 + v11/v14 地图口径（评估绑定输入 hash；几何复算分两问；碰撞用变换后坐标；route_unverified 独立硬门槛）
- 前序评估：visual-eval-20261008-v05.md（a8c0ec2e…，VE-WA-06/07 出处；W-M001 建议 fixed_pending_parent）
- 证据层级提醒：本批无新渲染图（v02 几何零变化，site-wall 声明渲染八态未重跑），本单元为数据/文档层评审；20260922 八态截图仍绑旧锚点几何，新渲染证据列下一轮，视觉项维持 v05 结论与未验证边界。

## 0. 输入与 hash 绑定（全部实算，与 site-wall checkpoint 登记逐一吻合）

| 输入 | sha256 |
| --- | --- |
| map-source-20261008/topology-recheck-wm001-20261008-v02.md | 44a54cf58bf03dc84d0660d06a96ebdacba11265f57820aab28480d6a20cb181 |
| map-source-20261008/route-layout-proposal-20261008-v02.json | c131c39e2a643b27f2586bb77a777c89a98e241f851949dfc55b5367aa392701 |
| map-source-20261008/build-proposal-20261008-v02.mjs | 7e9a0eb9bb3006dbb7d7e904ae834f2f84e64ed65ef97b5f677962cc9af4390e |
| map-source-20261008/overpass-corner-20261008-result.json | 61dcf2f062c874ef2218638c622fc1dd0b454a3c1826acb6610277e55955a092 |
| map-source-20261008/overpass-corner-20261008-post-504-retry1.html | 9e8d149c02b9ab7719f9e6cfdf696730c39abead6f27e39eb13793b7d2adbb82 |
| map-source-20261008/_analysis-overpass-20261008.txt | f7f15136db5a448d9bee9ba7e8c64588816529863f516f977a7ee83194ce6e4f |
| 基线：route-layout-proposal-20261008.json（v01）/ topology-recheck v01.md | aed52e5c958f7447…/427ef21950ae9323…（前16，与 v05 轮记录一致） |
| 基线：osm-way-866579420.json / overpass-query-20261008.txt | a17380b806dedf3a…/64b8cd42ee4c7b7e…（前16，与 v05 轮记录一致） |
| 只读源：longrun datong-wall-geo-20260916.json / map-geometry-check-20260916.json | 4a95e892ab5b0d8c…/8f5229bc5d6d5d4b…（本轮实算复核一致） |

## 1. 独立复算（非引用自报；复算脚本 verify-wa-v02-20261008.py 随本评估落盘于本目录）

**字段级绑定（VE-WA-06 第二项）**：v02 meta.geometryUnchangedFrom 的 geo_sha256=4a95e892…、geometryCheck_sha256=8f5229bc… 与本通道从只读源文件实算逐位一致；proposal_sha256=aed52e5c… 与 v01 文件实算一致（由指 20260922 版改指 20261008 v01，口径正确）。

**v01↔v02 diff**：递归进列表的叶子级 diff=**13 处**，与文档声明数精确一致——meta 版本簿记 3（generated/supersedes/revision）、geometryUnchangedFrom 4（新增两 sha256 字段+proposal_sha256 改指+note）、veFindingsDisposition 新增 VE-WA-06/07 两条、wmFindingsDisposition/W-M001 文本更正、unplacedStations[1].reason（雁塔理由 Overpass 表述）、anchorCandidates[2].note（均值口径）与 .recheck/method（Overpass 表述）。**features / geoFit / bbox / proposedRouteText / stopsXy(null) 全部相等，几何零变化证实。**

**Overpass 全要素扫描（VE-WA-06 第一项）**：result.json 264411 字节、osm3s.timestamp_osm_base=2026-10-08T14:44:57Z、71 元素、68 命名，全部与文档吻合；本通道独立重扫：**无任何命名为「角楼/东南角楼/雁塔/文峰」的要素**（0）；barrier=city_wall 恰 3 段（way/1313852557、1313852558、1313852568），lon 全部 ∈[113.296, 113.2997] 即南墙西段，转角区无 city_wall 几何；man_made 要素 0。way/1313852568（旧锚选点依据）几何：2 节点、lat 40.082045–40.083642 / lon 113.299594–113.299632 与文档逐位吻合，端点距护城河拐点本通道复算 554.5/587.8 m（文档「端点距角区 563–621 m 量级自洽」按角区取点口径成立，旧锚弃用结论再次加固）。首轮失败留档 retry1 html=OSM3S 超时错误页（Dispatcher_Client timeout / server too busy，695B），与「首轮失败、重试 HTTP 200」声明一致（504 状态码数字不在载荷内，错误页本身属实）。

**VE-WA-07 均值口径**：osm-way-866579420.json 复算——8 节点（含闭合重复点）均值 (40.0847343, 113.3052992)、7 唯一节点均值 (40.0847252, 113.3053139)，两值与文档逐位一致；两口径间距 1.61 m（文档 1.61 m 吻合）；8 节点口径→护城河拐点 115.7 m、→旧锚点 501.0 m，7 节点口径 114.1/502.0 m，全部吻合；bbox 与 tags（仅 tourism=attraction、无名称）逐位吻合。文档与锚点统一采 8 节点口径并已注明，处置成立。

## 2. findings 处置（逐条）

| 条目 | 处置 | 本通道核验证据 |
| --- | --- | --- |
| VE-WA-06（Overpass POST+UA 通路；角区全要素扫描闭合；geo_sha256 字段级绑定建议保留） | fixed_pending_parent | POST+UA 通路以 HTTP 200 留档结果证实（71 元素/osm_base 时点/字节数吻合）；扫描结果经本通道独立重扫全部吻合（§1）；geometryUnchangedFrom 已恢复 geo_sha256/geometryCheck_sha256 字段级绑定且实算一致（§1）。v01「Overpass 本网络不可达」表述已更正为「仅 GET 默认头 406」，更正属实 |
| VE-WA-07（多边形均值口径差 ~1.2m 建议注明） | fixed_pending_parent | 文档 §2 末与锚点 note 已注明 8 节点（含闭合重复点）口径，7 节点口径差 1.61 m 复算吻合（§1），不影响角区结论 |
| W-M001（角楼拓扑） | fixed_pending_parent（维持 v05 建议） | v02 新增扫描级无反证支持（限留档查询范围与 osm_base 时点，文档已诚实标注边界）；新锚角区估计身份充分性与「是否移入 unplaced」定夺权仍在父代理 |
| VE-WA-02 / VE-WA-03 | 维持 open | v02 文档 §5 如实声明本轮未动，与本通道登记一致 |

## 3. 新发现

| ID | 严重度 | 类型 | 位置 | 问题与证据 | 最小修订 | 验收方法 |
| --- | --- | --- | --- | --- | --- | --- |
| VE-WA-08 | info | production/口径 | _analysis-overpass-20261008.txt「within 250m」表（5 要素）与 recheck v02 §2 引用 | 邻近表未注明距离口径：复核证实其数值与**节点最近距离**法一致（御河西路 192.8/212.5、云林街 212.5 等=节点法值）；按**逐段最近点**法，北都街 way/402042202（minDist≈235.9 m，节点法 303.8 m）亦进入 250m——其东段几何伸向角区。该要素为街道、已在 68 命名要素总表内，**不影响**「转角区无命名建（构）筑物/无角楼雁塔」结论 | 邻近表注明「节点距离口径」，或按逐段法补列北都街 | 新版注明口径或补列后，两种算法结果均可复算 |

## 4. 硬门槛与外部未核项

- **route_unverified：维持**（独立硬门槛）；v02 几何零变化，不补步行线、不标全程里程、不承诺出口维持。
- **微信 L4/真机：未验证**；渲染八态未随 v02 重跑（几何未变属合理），20260922 八态截图仍绑旧锚点几何——**新提案的渲染证据尚缺**，待父代理对锚点口径决策后出图，落盘按新 hash 再评。
- 文本互证 S1–S6 网页原文本轮未重开（site-wall 已如实声明）；W-M002（完整导览图门槛）未处置，登记为后续单元。
- 角楼身份仍为多源互证+几何相容+扫描无反证的角区估计，非命名测绘确认；更严口径（移入 unplaced）决策权在父代理。

## 5. 结论

VE-WA-06/07 两项 info 处置成立 → fixed_pending_parent；W-M001 维持 fixed_pending_parent（v02 扫描证据加固）；新增 VE-WA-08（info，250m 邻近表口径注明）。hash 绑定、diff 声明数、扫描结果、均值复算全部属实；更正表述（Overpass 通路）属实。数据/文档层处置完成，达父代理复核候选；不自称验收，关闭权在父代理。

## 6. 边界声明

本轮仅写本文件、复算脚本 verify-wa-v02-20261008.py 与 visual-eval 通道 checkpoint/activity；被评产物与 site-wall 目录、共享小程序源码均未改动；未发布/提交/推送；未开可见 GUI；云冈冻结未动；未派子代理。
