# datong-city（辽金古城线）真实地图 · 几何校验与来源说明（2026-09-16 v02）

状态：awaiting_parent_review。本版针对 parent-review-20260915-v01.md 的 P016–P020 与 parent-review-20260916-v02.md 的复核意见整改，取代 map-validation-20260915.md（v01）。产物：`datong-city-geo-20260916.json`、`route-layout-proposal-20260916.json`、`map-geometry-check-20260916.json`、`map-render-check-20260916.json` + 三张真实画布渲染图。提取脚本 `datong-city-geo-extract-20260916.mjs`（21 处硬断言，任一不符即失败退出），布局脚本 `datong-city-layout-proposal-20260916.mjs`，渲染校验 `datong-city-map-renderer-check-20260916.mjs`，全部可复算。

## 1. 数据来源与许可（不变）

- 唯一几何来源：OpenStreetMap 快照 `datong-city-osm-raw-20260915.json`（Overpass，osm_base 2026-09-15T14:08:28Z，713 elements）。© OpenStreetMap contributors，ODbL 1.0；接入时按云冈同一做法标注署名。
- **P018 处置**：geo JSON meta.geometryDiscipline 明示"全部几何取自 OSM 快照 way 几何；本团队未做现场测绘或现场核验"。全文件无 surveyed / 实测 / 已测字样（grep 验证 0 命中）。旧版 meta 的"已测/实测"措辞已清除。

## 2. 站点锚点（P016 处置）

6 个站点（开场 + 5 站）全部 `approx: true`、`anchor_kind: "feature_centroid"`、`visitor_stop: false`，每站 note 写明 OSM way id 与"要素锚点；入口/站位以现场标识为准"。不再承诺"在建筑中心到达"，不冒充入口或检票口。站点与 routes.js datong-city 现行 5 站一一对应。

## 3. 步行线连通（P017 处置）

- 旧版 3 处"最近投影 hop"（下寺坡街→清远街 12.6m、和阳街→景区步道 13.6m、永泰门内街→广场步道 7.2m）**全部消除**。新版在快照内找到真实共节点步道链，20 处 way 衔接全部登记在 meta.connections，kind 均为 osm_shared_node / osm_shared_node_sidewalk / osm_mapped_crossing（下寺坡街北端经已测绘人行横道 way/1358679184 过街至清远街，节点 12571500679→1617711615）。
- 提取脚本对每个衔接做 joinExact 硬断言（两端点必须等于同一 OSM 节点坐标），任一不满足即失败退出；0 投影拼接。
- 纯步行网验证：剔除车行道 way 后步道图不连通（NO PATH），因此保留"主街几何+人行道/过街步道接驳"的走向，meta.walkabilityNote 明示"未由本团队现场核验，通行与开放以现场标识为准"。本图不作为连续导航路线承诺。

## 4. 里程口径（P020 处置）

- meta.knownSegmentsMeters：leg1 243m / leg2 303m / leg3 1100m / leg4 1113m，drawnTotal=2759m——**只是已绘制片段合计**。
- meta.missingSegments 明列两段未绘制：①薄伽教藏殿→山门出口寺内回返（OSM 寺内步道碎、无连续已标路径）；②九龙壁壁前→和阳街出口景区内回返（与入口同线往返，未重绘）。
- `fullRouteDistanceMeters: null`，附 fullRouteNote：完整可走线核实前不存在可用的全程里程数字。
- v04 稿件已删除全部总里程表述（"全程约两公里/三公里"等均移除），不再有依赖里程的句子；地图侧与正文侧口径一致。

## 5. 旧 leg3 隐藏缺陷（本轮新发现，记录备查）

钟楼环岛北弧 way/586790921 在快照中的节点序为东（5606282698)→西（5606283427)，与行进方向相反。旧提取脚本未反转该弧、也无连续性断言，leg3 在弧两端各有一次静默跳变（旧校验未覆盖，未被 20260915 各轮发现）。新脚本已反转节点序并加 joinExact 断言，复算可证。旧 `datong-city-geo-20260915.json` 及由其派生的 proposal/校验因此作废，以 20260916 版为准。

## 6. P019 处置：真机画布几何校验 + 渲染级校验

**画布真实尺寸**（读 miniprogram/miniprogram/pages/route/index.js drawMap）：cssH = clamp(cssW×aspect, 230, 250)，aspect=650/762.6 → **375 视口实际画布 375×250、390 视口 390×250**，fit scale=0.3846 px/单位（旧校验误用拟合高度 319.6/332.4px 与 0.492/0.511，作废）。

**几何校验**（map-geometry-check-20260916.json）：15 组全配对（6 标记两两组合），默认态 + 6 个选中态 × 2 视口共 14 种状态，移植页面 240 轮散开松弛（间距=外半径和+6px，选中环 16.5px 计入）。全部状态 worstMargin=0px（恰好贴边不重叠），最坏配对为 intro–S1（27px=需求27px）。标记符号屏幕恒定（R_STOP=12/R_INTRO=9/R_SEL=13/R_RING=16.5 CSS px），默认态余量对所有缩放级有效。

**渲染级校验**（map-render-check-20260916.json + 三张 PNG，2 倍超采样）：将页面 renderGeoLayoutMap / geoStationLabel / drawGeoScene 逐行移植到纯 Node 光栅器，在真实画布上渲染并逐张目检：

| 图 | 画布 | 状态 | 结果 |
|---|---|---|---|
| map-check-20260916-default-375.png | 375×250 | 开机真实初始态 stopIndex=0（首站选中带环） | pass：6/6 站名标签放置、符号零重叠、标签不压盘 |
| map-check-20260916-default-390.png | 390×250 | 同上 | pass |
| map-check-20260916-zoom-selected-375.png | 375×250 | mapView scale=2 聚焦华严寺建筑群、第 2 站（大雄宝殿）选中 | pass：可视 4 盘 4 标签，出窗 2 盘跳过标签（页面既有行为），zoomOnly 标签在窗外正确不出现 |

断言：全配对外沿间距≥需求（minMargin 0/13.5px）、站名标签与标记零相交、标签全部在画布内、圆盘描边/选中环像素探针（2/4 多数容忍 1px 引线 crossing 与光栅截断缝）。

**已知近似与观察（明示，不掩盖）**：
- 离线光栅器无 CJK 字形，文字以"测量矩形+逐字方块"绘制；字宽近似（CJK=字号、其余 0.5×字号），真机 measureText 可能差数 px，由标签槽位升级机制吸收。标签防压断言在近似字宽下通过，余量记录于 map-render-check JSON。
- features.plazas 数据存在但页面渲染器无 plaza 图层（grep 证实 index.js 无 plaza 引用），渲染校验与页面一致不画广场面；该数据供未来接入方选用。
- 默认态 12 个地点标签中 6 个（清远街、和阳街、下寺坡街、永泰门内街、华严广场、四牌楼）因与站名标签预留位碰撞被页面既有弃放逻辑丢弃——站名优先是页面设计；放大后下寺坡街、钟楼等出现。与真机行为一致，非本版新引入。
- 观察到的页面既有细节（不修改共享页面代码，仅记录）：选中站（带环）若标签升级到 |dy|≥34 档，引线自 R_STOP(12px) 起算会穿过选中环（16.5px）外沿约 3.5px——渲染图 zoom2 中大雄宝殿标签引线可见此细节；是否修订页面由父代理决定。
- 默认态拥挤簇内 开场 标签走 last-resort 槽位（dy=64，引线）、华严寺山门 用 dy=50 深槽位（引线）——页面槽位机在密簇下的真实行为，渲染图目检可读、无压盘。

## 7. 与云冈 schema 的差异（沿用 v01 §6，无新增）

plazas 为新增键（渲染器可忽略）；无 cliff/caves；greens 含 tourism=attraction 景区面。其余键与云冈一致，labels 支持 zoomOnly。

## 8. 精度与限制

OSM 城区众包几何，典型绝对精度数米级；站点为面质心制图锚点；快照时点 2026-09-15，未现场核验；开放状态/收费以 sources.json 所引官方源为准，地图不断言开放信息。旧产物（datong-city-geo-20260915.json 等 20260915 系列）由本版取代，保留存档不删除。
