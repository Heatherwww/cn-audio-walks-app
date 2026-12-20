# M02 嘉峪关地理样板 · 证据与限制（2026-12-20 Kimi）

## 交付
- `generate-fort-layout.mjs`：可复现生成脚本（node 直接运行，无依赖、不联网），读取 `fort-osm-20261220.json`（Codex 预下载的 OSM map.json 快照），输出 `route-layout/route-layout.json`。
- `route-layout/route-layout.json`：顶层键 `jiayuguan-fort`，DW v05 结构。

## 数据来源
- OSM map.json bbox 98.211,39.796,98.225,39.807（Codex 于 2026-12-20 下载，本轮未联网）。
- 许可：ODbL © OpenStreetMap contributors。
- 快照含 1581 node / 166 way / 11 relation。

## 五站依据（顺序固定，各取 way 自身节点均值中心代表地物）
| 站 | OSM id | lon | lat | 方法 |
| --- | --- | --- | --- | --- |
| 东闸门 | way/98947098 | 98.2195579 | 39.8039028 | osm-way-node-centroid |
| 光化门 | way/98947103 | 98.2169217 | 39.8014967 | 同上 |
| 东瓮城 | way/715532123 | 98.2171534 | 39.8015433 | 同上 |
| 游击将军府 | way/689562977 | 98.2162710 | 39.8017794 | 同上 |
| 嘉峪关门 | way/98947113 | 98.2147854 | 39.8010514 | 同上 |

`confident:true` 只表示 OSM 地物与站名匹配，**不**表示可站立点、入口或导航已核实；`navigationVerified:false`、`candidate:true`。

## 投影与画布
- WGS84 等距近似：mx=(lon-lon0)·111320·cos(lat0)，my=(lat-lat0)·110540，原点为五站经纬度包围框中心。画布为 960 × 680，最小边距 118 像素，北向上。

## 地物裁剪与分类（全部来自真实 OSM way，未虚构）
- 裁剪：以五站中心为圆心、半径 500m，整条线无节点落入圆内则裁掉。
- walls 22 条（barrier=city_wall 19 + historic=citywalls 3，含内外城墙与瓮城墙体）。
- buildings 29 条（building=yes 28 + building=roof 1）。
- roads 64 条（highway=* 中落入裁剪窗者，快照共 89 条）。
- 五个站点 way（historic=city_gate 等）不混入 features，只以 stops/stopsXy 表达。
- 无 routeLegs、无站间动线、无虚构道路。

## 接入复核

Codex 已将 geoFit 改为画布像素，按五站范围等比投影。背景可延伸至画布以外。光化门与东瓮城相邻，站号按讲解顺序。数值置信度 0.8 表示地物匹配。开场标记仅是播放控件。数据来源 https://www.openstreetmap.org/copyright ，地物快照按 ODbL 1.0 提供。

## 限制与未决
- 站点是 way 节点均值中心（地物代表点），不是经核实的讲解站位或入口。
- 500m 裁剪窗会舍去停车场等较远地物；roads 为 OSM 原始 highway，未做步行可达性筛选。
- 未做人工现场核对；围墙闭合多边形按原始节点顺序原样输出。
