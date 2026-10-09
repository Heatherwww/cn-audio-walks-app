# datong-wall 地图重出图 · 几何/渲染证据与 VE 处置（2026-09-22 v02，site-wall 通道）

状态：awaiting_parent_review。v02 变更仅一处更正：按 visual-eval 20260922-v03（VE-WA-05，minor）更正 v01 §4 zoom 态目检记录的方位误述（"3 盘右侧"→"3 号盘正上方"），其余内容与 v01 逐字相同；v01 保留不覆盖。原始触发：visual-eval-20260922-v02（含新 finding VE-WA-04）+ 父代理 20260917-v04"截图上的'和阳门下城'与文字撤销出口承诺不同步，须一起改"。配套：`route-layout-proposal-20260922.json`（proposal 修订版）、`build-proposal-20260922.mjs`、`map-render-shots-20260922.mjs`、`render-shots-20260922/`（8 态截图+capture JSON）。旧 longrun map-source 与共享 miniprogram 源码全程只读未改。

## 1. 输入与 hash 绑定

| 输入 | sha256（前16） | 说明 |
|---|---|---|
| longrun map-source/route-layout-proposal-20260916.json | 534aae2b6c40893d | 几何来源（只读沿用） |
| longrun map-source/datong-wall-geo-20260916.json | 4a95e892ab5b0d8c | OSM 提取（osm_base 2026-07-28，kumi 镜像；© OSM contributors, ODbL） |
| longrun map-source/map-geometry-check-20260916.json | （见 proposal meta.geometryUnchangedFrom） | L1 模型，几何未变不重跑 |
| visual-eval-20260917-v01.md | （本通道 checkpoint 已录） | VE-WA-01/02/03 |
| visual-eval-20260922-v02.md | （本通道 checkpoint 已录） | VE-WA-04 + 两处超证据更正 |
| visual-eval-20260922-v03.md | 8e15e91945d342ca | 地图 20260922 独立复审：自报全部属实；VE-WA-01/04 建议 fixed_pending_parent；新增 VE-WA-05 |
| 文稿 v12（datong-wall-full-guide-20260921-v12.md） | 84eef2907049c5c8 | 文案口径基准（W-P013：讲解序列，不承诺出口）；visual-eval v03 取证绑定版 |
| 文稿 v13（datong-wall-full-guide-20260922-v13.md） | 079345dbb6af9da9 | 当前最新文稿候选；相对 v12 仅 5.1 两处定点修订（F012），W-P013 讲解序列口径不变，proposedRouteText 9 项与 v13 口径一致性维持 |

**几何零变化声明**：新 proposal 的 anchorCandidates/unplacedStations/geoFit/features/missingSegments 逐字节沿用 2026-09-16 版（构建脚本断言+hash 绑定），未重新提取 OSM；本轮只追加 `proposedRouteText`（routes.js 文案修订清单）与 `veFindingsDisposition`。

## 2. 本轮变更（相对 20260916 成果）

1. **L2 调试渲染器加标签避让**（VE-WA-01 实质修复）：确定性候选偏移（17 个候选位，跳过盘碰撞/已放标签/画布越界），每个标签的实际偏移量写入 capture JSON，标签↔盘与标签↔标签碰撞数组算术可复算。盘位置不动（地理/分散位置），只有标签移位。
2. **L3 页面双数据变体**（VE-WA-04 取证）：current=现行 routes.js 逐字（第5站"和阳门下城"，如实记录现状）；proposed=仅 `stops[4].title` 改"和阳门"，其余字段逐字节不变。页面模块 verbatim，两态同代码。
3. **更正旧报告失实表述**（VE-WA-01 文案侧）：旧 map-validation-20260916-v01 §7"zoom 态无此压叠"与图片不符——旧目录只读无法修订原文，更正在此登记：zoom 态东南角楼（区域）标签确实完整压住 3 号盘（visual-eval v01 实测，父代理 v04 逐张确认）。
4. **接受 visual-eval v02 两处自我更正**：站序与真实走向一致性仅限三个 geo 锚点 haversine 复算层级，page 示意图不构成方向证据；和阳门隧道中点锚不作"下城口合理"判断（维持 approx:true+note，待现场来源）。"南门偏东"374m/1540m 为 OSM 几何估计，非实测，不得作为精确里程引用。
5. **更正 v01 §4 方位误述**（VE-WA-05，v02 新增）：v01 §4 zoom 态目检记录称东南角楼（区域）标签"在 3 盘右侧"，与 capture JSON 不符——该标签 nudge 为 [0,-20]（向上移），标签 x 中心与 3 号盘心 x=298.8 完全对齐，实际位于 3 号盘**正上方**（垂直间隙约 2.0 CSS px，390/375 两 zoom 态同构）。更正见 §4。不影响 VE-WA-01 修复本身的成立（图与数据均正确，仅文档叙述失准）。

## 3. 产物与 hash（render-shots-20260922/）

| 文件 | sha256（前16） | 证明内容 |
|---|---|---|
| debug-390-default.png | 87aa6216d1ec34e6 | L2：390 全览，标签避让后 起/1/3/5 盘编号全部可读 |
| debug-375-default.png | 3995f931e092aaba | L2：375 同态 |
| debug-390-zoom2-yongtai.png | 8965b08c7ee12ef7 | L2：390 zoom2 永泰门区——**zoom 态东南角楼（区域）标签不再压 3 盘**（VE-WA-01 复核态） |
| debug-375-zoom2-yongtai.png | 95d3a3a2bf0043eb | L2：375 同区放大 |
| page-390-schematic-current.png | 12222aadcb80dc73 | L3 现行数据：与 20260916 生产截图 **hash 逐字节相同**（零回归直接证据）；第5站"和阳门下城"= VE-WA-04 现状 |
| page-375-schematic-current.png | 6ba5a3f1da5ee954 | L3 现行数据 375 选中第3站；同样与旧生产截图 hash 相同 |
| page-390-schematic-proposed.png | c4f9d67b5d26d788 | L3 提案数据：第5站"和阳门"，默认态排版干净 |
| page-375-schematic-proposed.png | a50448ce10cfd10d | L3 提案数据：375 选中第5站，修订标题+选中环清晰 |
| render-capture-20260922.json | 28b7225ff5e34624 | 8 态 QA（标记坐标/标签矩形/碰撞数组/证据层级说明） |

## 4. 目检记录（我逐张查看，2026-09-22；v02 更正 zoom 态一条）

- debug 默认两态：护城河环瓮城水圳、街巷网、绿地、城墙残段（不补连成环）、门通道虚线落位合理；标签 永泰门（左移34px）/和阳门（上移20px）/东南角楼（区域）（下移20px）避让后无压盘；指北针 N 与 100m 比例尺在图。capture JSON：labelPlateCollisions=[]、labelLabelOverlaps=[]（两态）。
- debug zoom 两态：瓮城/关城/月城广场群、善化寺广场、永泰门内街、云路街 zoomOnly 标签出现且互不重叠；**东南角楼（区域）标签上移至 3 号盘正上方**（capture JSON nudge [0,-20]，标签 x 中心与盘心 x=298.8 对齐，垂直间隙约 2.0 CSS px），盘编号清楚；5 盘在画布外属放大裁切正常。collisions=[]。（v02 更正：v01 此处误写"在 3 盘右侧"，VE-WA-05）
- page current 两态：五站标题 永泰门瓮城/城墙顶步道南段/东南角楼/雁塔（文峰塔）/**和阳门下城**，方向箭头、选中环（390 选1、375 选3）无重叠——现状记录，与 visual-eval v02 VE-WA-04 描述一致。
- page proposed 两态：第5站标题"和阳门"（其余四站不变），375 选中第5站选中环与标题无重叠；`mapSchematic:true、geoActive:false` 自报吻合——提案数据在页面原代码下渲染正常，未引入排版回归。

## 5. VE findings 处置状态

| ID | 状态 | 说明 |
|---|---|---|
| VE-WA-01 | fixed_pending_review | 渲染器避让已修（4 调试态 collisions=[] 算术可查+目检；visual-eval v03 独立目检+碰撞复算双重核实，zoom 态 3 号盘解脱、余量 2.0 CSS px 偏紧已注记，建议 fixed_pending_parent）；旧报告 §7 失实表述的更正在 §2.3 登记（旧目录只读）；关闭权在父代理 |
| VE-WA-02 | open | L1 minPairMargin=0px 零余量：zoom 态标签↔盘最小余量现 2.0 CSS px（由 0 改善但仍偏紧，visual-eval v03 补注）；L4 未验证前不表述为通过；geo 接入前页面放置器需留正余量（父代理安排） |
| VE-WA-03 | open（info） | 和阳门隧道中点锚维持 approx+note，不作"下城口合理"判断；visual-eval v03 确认无"合理"判断回潮；待现场来源 |
| VE-WA-04 | fixed_pending_review | 提案数据+双态截图证据交付；visual-eval v03 核实提案态第5站"和阳门"渲染干净、current 态与生产 hash 相同如实记录现状，建议 fixed_pending_parent；**共享 routes.js 未改**（K3 不动共享文件），接入权在父代理；接入前生产页仍显示旧标题 |
| VE-WA-05 | fixed_pending_review | v01 §4 zoom 态方位误述（"3 盘右侧"→实为正上方、垂直间隙约 2 CSS px）：本 v02 已更正 §4 并在 §2.5 登记；关闭权在父代理 |
| route_unverified | open | 雁塔站位、墙顶连通、和阳门下城口未核；本层不画步行线（routeLegs=[]、drawnTotal=0、fullRouteDistanceMeters=null）、不标全程里程、不承诺出口 |

## 6. 证据层级（P024 分层，互不顶替）

| 层 | 产物 | 能证明 | 不能证明 |
|---|---|---|---|
| L1 几何模型 | map-geometry-check-20260916.json（沿用，hash 绑定） | 4 锚点盘在真实画布尺寸与页面算法下不压盘（余量≥0） | 像素可读性、页面行为 |
| L2 调试渲染 | debug-*.png ×4 + capture JSON | 数据层几何投影连贯可审；标签避让后无压叠（真实 Chromium 字形+measureText） | 页面行为、小程序运行、用户成图——不作验收证据 |
| L3 页面原代码 | page-*.png ×4 + JSON | 逐字页面模块+真实/提案数据 → 示意图回退两态渲染正常；current 态与 20260916 生产截图 hash 相同（零回归） | geo 模式成图（页面仍无法诚实渲染部分锚点） |
| L4 微信/真机 | 无 | — | 未验证（外部阻塞；禁止新开 GUI） |

## 7. 待父代理决策项（更新）

1. **routes.js 文案修订清单接入**（proposedRouteText 9 项：title/label/start/end/mapNote/distance/cue/location/next）——需父代理审定后由有权限者改共享数据。
2. 雁塔位置来源与墙顶段步行几何来源（不变）；东南角楼 area_estimate 锚点是否接受（不变）。
3. 页面是否支持"未定点站不画盘"（不变）。
4. geo 接入时的用户可见说明/图例/方向比例说明页面文案（不变）。
5. VE-WA-01/VE-WA-04 是否关闭（visual-eval v03 证据层已核实，建议 fixed_pending_parent）；VE-WA-05 更正是否接受（本 v02）。

## Changelog

- v01（2026-09-22）：site-wall 首轮地图重出图；几何沿用 20260916，L2 加标签避让修复 VE-WA-01 实质，L3 双态取证 VE-WA-04，更正旧报告 §7 失实表述；awaiting_parent_review。
- v02（2026-09-22）：按 visual-eval 20260922-v03 VE-WA-05（minor）更正 v01 §4 zoom 态目检记录方位误述——东南角楼（区域）标签实为 nudge [0,-20] 上移至 3 号盘正上方（垂直间隙约 2.0 CSS px），非"3 盘右侧"；§2.5 登记更正、§5 增列 VE-WA-05 行、§1 补 visual-eval v03 与文稿 v13 输入行、§7 补决策项 5。其余内容与 v01 逐字相同；截图与数据产物无变化（VE-WA-05 仅为文档叙述失准，图与数据均正确）。awaiting_parent_review。
