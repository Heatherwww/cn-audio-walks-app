# visual-eval：datong-wall 地图重出图 20260922（VE-WA-01 修复 + VE-WA-04 双态取证）独立视觉评估 · 2026-09-22 v03

日期：2026-09-22。评估通道：visual-eval（独立图片评估，只评不改）。
性质：**仅意见，待父代理审定**；不构成正式验收，不关闭任何父代理问题，未修改被评图片与共享文件。
触发：site-wall 地图重出图单元落盘（map-source-20260922/，11:05–11:14），处置对象为本通道 VE-WA-01（渲染器压叠）与 VE-WA-04（第5站"和阳门下城"标签）。本单元为对其全部 8 态截图 + capture JSON + proposal 的独立核验。
规则截止：narration-guidance-20260917-v11（sha256前16=1fd4560b766df649）、narration-evaluator-20260917-v11（39dba551aaedb85f）；datong-wall 主审截止 20260917-v04（9d149cd8f1344a08，本轮确认无 v05+ 新版）。

## 一、输入与 hash 绑定（2026-09-22 全部独立重算 sha256，与 site-wall checkpoint/验证文档记录逐一相符）

| 输入 | sha256前16 | 备注 |
|---|---|---|
| render-shots-20260922/debug-390-default.png | 87aa6216d1ec34e6 | 本轮目检 |
| render-shots-20260922/debug-375-default.png | 3995f931e092aaba | 本轮目检 |
| render-shots-20260922/debug-390-zoom2-yongtai.png | 8965b08c7ee12ef7 | 本轮目检（VE-WA-01 复核态） |
| render-shots-20260922/debug-375-zoom2-yongtai.png | 95d3a3a2bf0043eb | 本轮目检 |
| render-shots-20260922/page-390-schematic-current.png | 12222aadcb80dc73 | **与 20260916 生产截图逐字节相同**（v01/v02 已目检同字节内容，本轮不重复评分） |
| render-shots-20260922/page-375-schematic-current.png | 6ba5a3f1da5ee954 | 同上 |
| render-shots-20260922/page-390-schematic-proposed.png | c4f9d67b5d26d788 | 本轮目检（VE-WA-04 提案态） |
| render-shots-20260922/page-375-schematic-proposed.png | a50448ce10cfd10d | 本轮目检（375 选中第5站） |
| render-shots-20260922/render-capture-20260922.json | 28b7225ff5e34624 | 8 态 QA，本轮全量读取+关键项复算 |
| render-shots-20260922/debug-*.json ×4 / page-*.json ×4 / debug.html / page-harness.html | fa285be5…/44f65481…/4935d3be…/bac1a028…/071c283a…/5589f9b2…/6fb95347…/2924542e…/851a64b5…/0db2aeb0… | 单态 QA 与页面源码快照 |
| map-source-20260922/map-validation-20260922-v01.md | 87063b97048737d3 | 被评验证文档，全文读 |
| map-source-20260922/route-layout-proposal-20260922.json | 3907c3ff66044deb | 全量读取：anchorCandidates/unplacedStations/geoFit/meta/proposedRouteText |
| map-source-20260922/build-proposal-20260922.mjs / map-render-shots-20260922.mjs | 964ae7d016bc61a7 / b7d5b16712452f06 | 渲染管线源码（比例尺/缩放逻辑核对） |
| 旧 longrun render-shots-20260916 全 7 文件 | 5e8908f8…/7263da57…/03fd4285…/299c76b0…/6ba5a3f1…/12222aad…/793d7cd3… | 重算与 v01 绑定值逐字节一致，旧目录只读属实 |

hash 层结论：site-wall checkpoint 与验证文档 §3 所列全部产物 hash 属实；page-current 两图与 20260916 生产截图逐字节相同（"零回归"声明在 hash 层成立）。

## 二、逐图目检记录（本轮实际查看 6 张新图 + 复用同字节 2 张）

1. **debug-390-default / debug-375-default（L2 全览）**：护城河环、街巷网、绿地、城墙残段（南墙厚线段自永泰门向东过东南角楼、东墙段向北至和阳门、西南角棕色残段，**未补连成环**）；门通道虚线落位与 20260916 版一致。仅 起/1/3/5 四盘在场（第 2/4 站未定点不画盘，与 unplacedStations 声明一致）。标签 永泰门（左移）/和阳门（上移）/东南角楼(区域)（下移）避让后均不压盘、互不重叠；永泰门 标签与 起 环、1 号盘间隙清楚。指北针 N 与"100 m"比例尺在图。routeLegs 空，无任何站点间连线（诚实空载维持）。
2. **debug-390-zoom2-yongtai / debug-375-zoom2-yongtai（L2 放大 2 倍，VE-WA-01 复核态）**：**东南角楼(区域)标签不再压 3 号盘**——标签位于 3 号盘正上方（非验证文档 §4 所称"右侧"，见 VE-WA-05），盘编号"3"完整可读，原 VE-WA-01 的"标签完整压盘"状态消除。zoomOnly 标签（永泰门内街/善化寺广场/云路街/关城/永泰门广场）全部可读且互不重叠；永泰门 标签在 1 号盘左侧不压盘；关城 在 1 号盘下方不压盘。5 号盘（和阳门）在画布外（QA 坐标 (443,-117.7)/(435.5,-117.7)），属放大聚焦裁切，验证文档如实声明。善化寺广场 标签下方底图小要素隐约可见但不影响路线标签可读性（底图自身符号，非路线标签碰撞）。比例尺与指北针在图。
3. **page-390/375-schematic-current（L3 现行数据）**：与 v01/v02 已目检的 20260916 生产截图逐字节相同，第 5 站"和阳门下城"在场 = VE-WA-04 现状记录属实（生产页至今仍是旧标题，验证文档 §5 如实）。
4. **page-390-schematic-proposed / page-375-schematic-proposed（L3 提案数据）**：五站示意图第 5 站标题为**"和阳门"**（不再含"下城"），其余四站标题不变；390 态选中第 1 站、375 态选中第 5 站，选中环与"和阳门"标题无重叠；方向箭头、站名标签全部无压叠、无裁切。capture QA 的 stopTitles 数组与图面一致，mapSchematic:true / geoActive:false 自报吻合。

## 三、独立复算（不采用被评方结论，全部重算）

1. **碰撞数组复算**（取 capture JSON 坐标，盘半径按渲染源码 r=12 CSS px）：
   - 390-zoom2：东南角楼(区域) 标签矩形 y[122.2,134.2]，3 号盘 (298.8,148.2) 顶缘 y=136.2 → **垂直间隙 2.0 CSS px**，labelPlateCollisions=[] 属实；标签 x 中心 262.1+73.4/2=298.8 与盘心 x=298.8 完全对齐（标签在盘正上方）。永泰门 标签右缘 177.5 与 1 号盘左缘 183 → 间隙 5.5px；关城 标签顶 164.5 与 1 号盘底缘 150.5 → 间隙 14px。375-zoom2 同构（间隙同为 2.0/5.5/14px）。默认两态各标签↔盘、标签↔标签逐对复算均无交叠。**4 态 collisions=[] 全部属实**。
   - 注：zoom 态 2.0 CSS px 为正但偏紧的余量，与 VE-WA-02（零余量脆弱性）同源，geo/L4 接入时应保留正余量（不另立 finding，并入 VE-WA-02 备注）。
2. **比例尺像素实测**（P024 真实渲染像素级）：对 4 张 debug 图做暗色像素连通段检测，比例尺横杠在 y=475–476 图像行：默认两态长 30 图像 px（=15.0 CSS px），zoom 两态长 59 图像 px（=29.5 CSS px）。渲染源码 `bar = 100 × 0.625 × t.scale × mv.scale`：默认期望 14.2 CSS px、zoom2 期望 28.4 CSS px（含 zoom 因子重算）。实测/期望差约 4–5%（线宽+取整，与 v01 的 14.5vs14.2 结论同量级），**zoom 态比例尺按 2 倍正确重算**（实测比 59/30=1.97）。换算系数 0.625u/m 经本通道独立 haversine 验证（1.6 m/单位，见下）。测量过程中曾误将"100 m"文字行（y=457，43px）当横杠，已用连通段分离纠正，如实记录。
3. **地理对照**：s1 永泰门瓮城质心(113.295311,40.0843383)→s3 东南角楼区域估计(113.2996,40.0836)：haversine 374.3m；s3→s5 和阳门(113.3055519,40.0920583)：1066.6m；s1→s5：1222m——与 v01 已验值 374/1068/1223m 一致（舍入内）。方位：和阳门（东门）在东南角楼北偏东、永泰门东北，与真实大同城墙走向及指北针 N 向上一致。proposal 几何与 20260916 版逐字节沿用（geometryUnchangedFrom 声明与 meta 记录一致），本轮未重新提取 OSM 属实（本环境 overpass 仍不可达，外部重查维持 VE-SL-03 同类限制——本条仅针对双林寺登记，此处注明本地点同样无法外查）。
4. **诚实纪律**：proposal meta.knownSegmentsMeters.perLeg={}、drawnTotal=0、fullRouteDistanceMeters=null；missingSegments 两段（全部墙顶步行段、和阳门下城口）route_pending 不画线；全部锚点 approx:true、visitor_stop:false；s5 锚 note 维持"门楼与下城口位置以现场标识为准"（VE-WA-03 口径）；unplacedStations 两站理由与图面（无 2/4 盘）一致；walkabilityNote 明确"不证明墙顶连通、登城口位置或当日开放"。图面与声明逐项相符。
5. **VE-WA-04 取证链**：proposedRouteText 9 项（stops[4].title、audio label、start、end、mapNote、distance、cue、location、next）逐条读，地图画布相关项 stops[4].title"和阳门下城→和阳门"已在提案态图面正确渲染；其余 8 项为共享 routes.js 文案提案（未接入、未改共享文件），与文稿 v12（84eef290…）W-P013 口径一致。capture QA proposed 态 stopTitles[4]="和阳门" 与图面一致。
6. **渲染器缩放逻辑**：map-render-shots-20260922.mjs 中 zoom>1 时以 intro 锚点为中心做 mv.scale=zoom 的视图变换，比例尺含 mv.scale 重算，指北针屏幕固定——与四图实测一致。

## 四、VE findings 处置意见（状态变更建议，关闭权在父代理）

| ID | 本轮核验结论 | 建议状态 |
|---|---|---|
| VE-WA-01 | 渲染器标签避让修复经 4 态图目检 + 碰撞数组独立复算双重核实：zoom 态东南角楼(区域)标签不再压 3 号盘（间隙 2.0 CSS px），默认/375/390 全部无压叠；旧报告 §7 失实表述的更正在 map-validation-20260922-v01 §2.3 登记（旧目录只读无法改原文，处置方式可接受） | **fixed_pending_parent**（修复在 L2 证据层成立；L4 未验证不表述为通过，维持 VE-WA-02 限定） |
| VE-WA-02 | 维持 open：zoom 态标签↔盘最小余量现为 2.0 CSS px（由 0 改善但仍偏紧）；L1/L4 未验证前不得表述为通过 | open（补注新余量值） |
| VE-WA-03 | 维持 open：新 proposal 中 s5 锚 approx:true + note"门楼与下城口位置以现场标识为准"纪律保持，无"合理"判断回潮 | open |
| VE-WA-04 | 提案数据 + current/proposed 双态 4 图取证核实：proposed 两态第 5 站"和阳门"渲染干净、选中环无压叠；current 两图与生产 hash 相同如实记录现状；9 项文案清单与 v12 口径一致；共享 routes.js 未动，接入与关闭权在父代理 | **fixed_pending_parent**（证据层成立；生产页标题更正待父代理批准接入，接入后需重跑 L3 截图复核） |
| route_unverified | 维持：雁塔站位、墙顶连通、和阳门下城口未核；本层不画步行线、不标全程、不承诺出口 | open（独立硬门槛，不被其他项通过洗掉） |
| L4 微信/真机 | 未验证（外部阻塞；被评方未声称） | 未验证 |

## 五、新发现

**VE-WA-05（minor，production/文档准确性）**：map-validation-20260922-v01.md §4 目检记录称 zoom 态"东南角楼(区域)标签在 3 盘右侧"，与实测不符——capture JSON 显示该标签 nudge 为 [0,-20]（向上移），标签 x 中心 298.8 与 3 号盘心 x=298.8 完全对齐，实际位于 3 号盘**正上方**（垂直间隙 2.0 CSS px）；本通道 390/375 两 zoom 图目检一致。证据文档的目检描述应可独立复核，"右侧"系方位误述，易被日后审计误读为标签侧移避让。最小修订：下一版验证文档（或父代理 ack）将该句更正为"标签上移至 3 号盘正上方，垂直间隙约 2 CSS px"；不影响 VE-WA-01 修复本身的成立（图与数据均正确，仅文档叙述失准）。

## 六、证据层级声明（本轮结论互不顶替）

- L2 调试渲染（4 图 + QA JSON）：标签避让与比例尺重算在真实 Chromium 字形、真实 375/390 画布下成立——本通道图+数双重核实；该层不证明页面行为。
- L3 页面原代码（4 图 + QA）：current=现行生产行为零回归（hash 相同）；proposed=仅标题数据变更的渲染正常——本通道目检核实；该层不证明 geo 成图。
- L1 几何沿用 20260916（hash 绑定未变，本轮未重跑）；L4 微信/真机未验证。
- 本评估绑定上述输入 hash 与规则/主审截止版本；被评图不替旧提案背书，旧结论不自动覆盖新图。

## 结论（200字内）

site-wall 地图重出图 20260922 的全部自报经独立核验属实：13 项产物 hash 逐一相符；VE-WA-01 压叠修复经 4 态目检+碰撞复算成立（zoom 态 3 号盘解脱，余量 2.0px 偏紧已注记）；比例尺 zoom 两倍重算像素实测正确；VE-WA-04 双态取证成立，第 5 站"和阳门"提案渲染干净；诚实空载/approx/缺段纪律全部保持。新增 VE-WA-05（minor，验证文档"右侧"方位误述）。VE-WA-01/04 建议 fixed_pending_parent；VE-WA-02/03、route_unverified、L4 未验证维持。仅意见，待父代理审定。
