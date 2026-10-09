# datong-wall（大同古城墙步行线）地图 · 几何校验与渲染证据（2026-09-16 v01）

状态：awaiting_parent_review。首版。配套：`map-proposal-20260916-v01.md`（数据层 proposal）、`datong-wall-geo-20260916.json`（OSM 提取）、`route-layout-proposal-20260916.json`（布局 proposal，anchorOnly）、`map-geometry-check-20260916.json`（L1 几何模型）、`render-shots-20260916/`（L2/L3 截图与 capture JSON）。全部脚本可复算：`datong-wall-geo-extract-20260916.mjs` → `datong-wall-layout-proposal-20260916.mjs` → `map-render-shots-20260916.mjs`。

## 1. 数据来源与许可（P018）

- 唯一几何来源：`datong-wall-osm-raw-20260916.json`（779 elements，Overpass **kumi 镜像**，osm_base **2026-07-28T02:16:18Z**；overpass-api.de 当日两次 406，已如实记录）。© OpenStreetMap contributors，ODbL 1.0。
- 交叉核实：全部锚点关键要素（瓮城 1358507463、月城/关城、永泰门 1358507475、和阳门 1357732442、city_wall 1313852568 等）在 datong-city 的 2026-09-15 主站快照中同样存在——锚点依据的测绘两月间未变。
- 几何纪律：全部几何取自 OSM way 几何；本团队未做现场测绘或核验；全套产物无 surveyed/实测 字样。

## 2. 站点锚点（P016）

4 个锚点全部 `approx:true`、`visitor_stop:false`，note 写明 OSM way id 与"要素锚点，非已核实站位"：开场/第1站 共锚 瓮城面质心（way/1358507463，共点属设计如实，开场章与第一站同区）；第3站 东南角楼为 **area_estimate**（角楼建筑未测绘，锚点为城墙转角区域：city_wall 1313852568 端点+公园步道群汇合处，供父代理裁量）；第5站 和阳门 footway tunnel（way/1357732442）中点。

**第 2 站（城墙顶步道南段）与第 4 站（雁塔）不设点位**：墙顶步道无 OSM 测绘几何；雁塔在两份快照零命中（position_pending）。不补假点。

## 3. 关键页面层发现与 anchorOnly 决策（本轮新增）

实际阅读 `miniprogram/miniprogram/pages/route/index.js`（只读）确认：

- `geoLayout()` 仅在 `stopsXy && geoFit && features` 同时存在时启用（index.js:207-210）。
- `pointAt(i)` 对缺失的 `stopsXy[i]` **回退到 routes.js 旧示意 xy**（index.js:198-201）——若提交部分锚点的 stopsXy，第 2、4 站会被画在旧示意坐标上，即假位置混入真实地图。
- `stopsXy:null`（anchorOnly）走干净的示意图回退（index.js:815-822 注释明示此设计）。

因此本 proposal 为 **anchorOnly**：`stopsXy:null`，维持现行生产行为（现行共享 `data/route-layout.json` 的 datong-wall 本条目也已是 anchorOnly:true），零回归、零虚构；三个真实锚点与全部 OSM 地景层作为 `anchorCandidates`/`features` 交付父代理决策。接入 geo 模式的前置条件（二选一，均超出 K3 隔离范围）：(a) 雁塔与墙顶段获得权威位置来源（官方导览图/现场实测）；(b) 页面支持未定点站不画盘（共享代码改动，需父代理安排）。

## 4. 里程口径（P020）

- `routeLegs: []`（墙顶段整段不画，P017）；`knownSegmentsMeters.drawnTotal = 0`；`fullRouteDistanceMeters: null`，附 fullRouteNote。
- `missingSegments` 明列两条：全部墙顶步行段（永泰门登城口→墙顶→东南角楼→雁塔→和阳门下城口）、和阳门下城口地面出口。正文 2.1/5.2 已是"按现场标识"口径，与地图层一致。

## 5. L1 几何模型校验（map-geometry-check-20260916.json）

- 布局脚本 12 处硬断言全部通过：锚点/标签在 geoFit 窗内、方位关系（角楼在瓮城东南、和阳门在角楼东北）、共点断言（intro=stop1 距离<1m）、真实距离区间（瓮城→角楼 374.3m ∈ 250–500；角楼→和阳门 1063.9m ∈ 800–1400）。
- geoFit=1066×1099.2 units，**超出手绘 960×680 约定空间**（真实走廊约 1.6km 宽×1.7km 高，0.625u/m 共享比例下必然超出；geo 渲染路径对 geoFit 纯线性无 960 上限；保留共享比例使 100m 比例尺真实）。此偏差已在 check JSON 与 proposal meta 中明示。
- 全配对间距模型（页面同一算法：outerA+outerB+6px、240 迭代、屏幕恒定盘径）覆盖 4 个锚点盘 × 默认+各选中态 × 375/390 真实画布（250px 高，高度钳制生效）：全部状态 minPairMargin=0px（恰好达到 6px 可见缝，无余量为负）。intro/s1 共点被分散并出引线，与页面既有行为一致。
- 此层仅证明几何模型，不证明任何像素级可读性或页面行为。

## 6. 证据层级总览（P024 分层，互不顶替）

| 层 | 产物 | 能证明什么 | 不能证明什么 |
|---|---|---|---|
| L1 几何模型 | map-geometry-check-20260916.json | 4 锚点盘在真实画布尺寸与页面算法下不压盘（余量≥0） | 像素可读性、页面行为 |
| L2 调试渲染 | render-shots-20260916/debug-*.png ×4 + 逐状态 JSON | **独立调试渲染器（非页面代码）**+ 真实 Chromium 中文字形 + 真实 measureText：提取几何投影成连贯可审的地图；默认/放大两态标签与盘位可读 | 页面行为、小程序运行、用户成图——**不作为验收证据** |
| L3 页面原代码 | render-shots-20260916/page-*.png ×2 + JSON | 逐字页面模块 + 真实 routes.js + 本 proposal（stopsXy:null）→ 干净示意图回退，即现行支持行为；`mapSchematic:true, geoActive:false` 自报吻合；零回归 | geo 模式下的成图（当前页面无法诚实渲染部分锚点） |
| L4 微信/真机 | 无 | — | **未验证（外部阻塞）**：禁止新开 GUI，不以 L2/L3 顶替 |

## 7. 目检记录（我逐张查看，2026-09-16）

- debug-390/375-default：护城河环瓮城水圳、南护城河与东护城河、街巷网、绿地、城墙残段 4 段（按残段原样，不补连成环）、门通道虚线均落位合理；起/1 共点经分散带引线、3（东南角楼(区域)）、5（和阳门）可见；标签 永泰门/永泰门广场/云路街/东南角楼(区域)/和阳门 中文真实可读。
- debug-390-zoom2-yongtai：瓮城/关城/月城广场群与门通道层次清晰，善化寺广场、永泰门内街、云路街等 zoomOnly 标签出现；起/1 引线清楚。
- **调试渲染器已知局限（不作为页面结论）**：默认视图"和阳门"标签压在 5 盘上、"东南角楼(区域)"标签压 3 盘——调试渲染器无标签-盘避让（页面有 geoStationLabel 放置器，但当前无法对墙线路运行 geo 模式）。zoom 态无此压叠。
- page-390/375-schematic：现行示意图五站标题、路线、方向箭头、选中环正常；无真实地景——符合 anchorOnly 设计与生产现状。

## 8. 待父代理决策项（K3 不动共享文件）

1. 雁塔位置来源（官方导览图/现场）与墙顶段步行几何来源；补齐前 geo 模式不可用。
2. 是否由父代理安排页面支持"未定点站不画盘"（部分锚点 geo 渲染）。
3. 若未来接入 geo：墙顶段未绘制的用户可见说明（P022 同类）、图例（P023 同类）、方向/比例说明的页面层文案。
4. 东南角楼 area_estimate 锚点是否接受。

## Changelog

- v01（2026-09-16）：首版；L1 几何模型 + L2 调试渲染 + L3 页面原代码示意图回退证据；anchorOnly 决策记录；awaiting_parent_review。
