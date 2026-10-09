# datong-wall 地图数据层 proposal · 2026-09-16 v01

阶段：map-source 提取 + 站点锚点 proposal（第一步）。本文件不含界面验收结论；几何校验、真实渲染截图（375/390）与可读性证据在后续单元另行交付。数据层全部 awaiting_parent_review。

## 来源与快照

- 查询：`overpass-query-20260916.ql`（bbox 40.078–40.101 / 113.278–113.308，含 highway、barrier=city_wall、historic、tourism、水系、公园，及永泰门/和阳门/清远门/武定门/雁塔/角楼/城墙/陈列馆/带状公园命名要素）。
- 快照：`datong-wall-osm-raw-20260916.json`，779 个 elements，osm_base **2026-07-28T02:16:18Z**，ODbL © OpenStreetMap contributors。
- 镜像说明：overpass-api.de 于 2026-09-16 两次返回 HTTP 406（POST 与 GET 均试），改用 overpass.kumi.systems 镜像；其基期比 datong-city 的 2026-09-15 快照旧约 7 周。
- 交叉核实：全部锚点关键要素（瓮城 1358507463、月城 1358507462、关城 1358507459、永泰门 1358507475、和阳门 1357732442、city_wall 1313852568、steps 586790924）在 datong-city 的 2026-09-15 快照中同样存在——锚点所依据的测绘两月间未变。
- 几何纪律：全部几何取自 OSM way 几何；本团队未做现场测绘或核验；不使用"实测/surveyed"表述（P018）。

## 站点锚点（stations，全部 approx:true、visitor_stop:false）

| 章/站 | 锚点 | 依据 | 性质 |
| --- | --- | --- | --- |
| 0.1 开场 | 瓮城面质心 (113.295311, 40.084338) | OSM way/1358507463（name=瓮城，pedestrian 面） | feature_centroid；登城口未测绘 |
| 1 永泰门瓮城 | 同上（开场与第一站同区） | 同上 | feature_centroid |
| 3 东南角楼（转角区域） | 113.2996, 40.0836 | city_wall way/1313852568 端点 + 转角公园步道群 689756735–740 汇合处 | **area_estimate**：角楼建筑未测绘，非基座实测，供父代理裁量是否接受 |
| 5 和阳门 | 113.305552, 40.092058 | OSM way/1357732442（name=和阳门，footway tunnel layer=-1）中点 | feature_way_midpoint；下城口未测绘 |

## 不设点位的站（诚实缺位，不补假点）

- 第 2 站（城墙顶步道南段）：移动章无单点对象；墙顶步道无测绘几何。
- 第 4 站（雁塔）：雁塔在 OSM 两份快照中均无任何要素（查询已含"雁塔/角楼/文峰"命名检索，零命中）；位置 position_pending，待可靠来源。

## 路线段：本层不画任何步行线

- 墙顶步行段（永泰门登城口→墙顶→东南角楼→雁塔→和阳门下城口）在两份快照中均无测绘几何。按 P017 不画假路，整段 route_pending，记入 missingSegments；正文 2.1/5.2 已是"按现场标识"口径，与本地图层一致。
- 和阳门下城口：pendingGeo，不设点不画线。
- knownSegmentsMeters.drawnTotal = 0；fullRouteDistanceMeters = **null**（P020）。
- 本层只证明地面要素位置（门区通道、瓮城/月城/关城面、城墙残段、护城河、街道），不证明墙顶连通或当日开放。

## 上下文要素（提取计数）

roads 131（含永泰门内街/和阳门内街/云路街等）、named buildings 29、greens 24、水面 3 + 水线 1（护城河 canal 段）、plazas 47（含瓮城/月城/关城/东耳城/西耳城/永泰门广场/和阳广场/善化寺广场）、city_wall 残段 4、命名门通道 6（永泰门/和阳门/清远门/迎晖门/永丰门等 tunnel footway）、labels 10（全部锚定真实要素几何的质心/中点，无手放坐标）。

- city_wall 仅 4 段短残段，**不连接成环**；按残段原样绘制，不补连成假城墙环。
- 门区广场群命名（瓮城/月城/关城/耳城）与正文 1.1 官方介绍口径一致，可作现场对象参照。

## pendingGeo 状态复算（对比 sources.json）

| 条目 | 状态 |
| --- | --- |
| 永泰门瓮城、和阳门坐标 | 已有 OSM 要素锚点（approx）；登城口/下城口仍未核实 |
| 东南角楼沿革与形制 | 仍无专源（正文口径不变）；位置为转角区域估计 |
| 雁塔位置 | 新增 pending：OSM 无要素，需官方导览图或现场来源 |
| 和阳门下城口位置与开放状态 | 仍 pending，无官方来源且 OSM 未测绘 |

## 后续单元（未完成项，不提前声明通过）

1. 几何校验脚本（bbox/标记集合/标签锚点一致性）→ map-geometry-check JSON。
2. 渲染器与真实字形截图（复用 city real-render harness 模式；桌面浏览器层级证据，不升级称微信/真机通过；375/390 视口全标记组合与选中态）。
3. 图上对"墙顶段未绘制/按现场标识行走"的用户可见说明方案（P022 同类要求，需页面层文案，记入 integration-plan 待父代理决策）。
4. 图例（P023 同类）与方向/比例说明。

## Changelog

- v01（2026-09-16）：首版；OSM 快照提取 + 站点锚点 proposal；无路线绘制；awaiting_parent_review。
