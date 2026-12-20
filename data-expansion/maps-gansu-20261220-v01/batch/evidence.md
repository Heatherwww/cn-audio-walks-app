# M03 甘肃余下 15 条地图 evidence（2026-12-20 Kimi）

## 交付物

- `batch/route-layout/route-layout.json`：15 条路线的示意图布局，顶层以路线 id 为键，每条含 `schematic:true`、`canvas:[960,680]`、5 个 `schematicPoints`、5 个短 `labels`、4 段 `legModes`、`note`、`navigationVerified:false`。schema 与 M01 pilot 同名 JSON 一致。

## 数据来源与方法

- 站序与站名用 node 读取 `miniprogram/miniprogram/data/routes.js`，筛选 `cityId ∈ {jiayuguan, wuwei, zhangye}` 并排除 `jiayuguan-fort`、`zhangye-danxia`、`wuwei-museum`，得 15 条、75 站，站序与 label 一一对应（label 为原站名的不超 6 字中文短写）。
- 布局按主题定制：攀登线（xuanbi-wall、heishan-petroglyphs、mati-temple）点序上行体现攀爬；下谷再返程（diyidun-taolaihe）；先室内后戈壁（weijin-tombs）；入墓再出（leitai-han-tomb）；中轴递进（wuwei-wenmiao、luoshi-temple、zhangye-giant-buddha）；临崖横切（tiantishan-grottoes）；遗址露天环线感（baita-temple、heishuiguo-ruins）；市区步行（jiayuguan-steel、zhangye-drum-tower、muta-xilai）。15 条折线几何互不相同。
- 约束经脚本核验全部通过：x∈[170,800]、y∈[200,500]（在 160..800 / 185..505 边界内）；两两最小间距 170.0–184.4（≥170）；5 点折线无自交；label ≤6 字；note 21–24 字（≤35）；legModes 均在 walk/indoor/shuttle/unknown 内（本批无 shuttle）。

## 逐条核验缺口（15 条通用 + 特例）

通用：以下各项对全部 15 条均未被核实——

1. 站点真实经纬度：routes.js 无站点级坐标，schematicPoints 为纯示意排布，不代表真实方位、比例与相互距离。
2. 站间动线：legModes 依据站名 location 语义推断（如“墓室内”→indoor），未核实实际步道走向、台阶、坡度与连通性。
3. 开放状态与边界：遗址类（baita-temple 保护棚、heishuiguo-ruins 残墙、weijin-tombs 六号墓）是否常年开放、围栏范围如何，未核实；note 中安全提示为通用建议，非现场确认的管控信息。
4. 楼层：wuwei-wenmiao 的 location 含“二楼”，本文件不含楼层信息，示意点不表达垂直关系。
5. 导航可用性：navigationVerified 全为 false，未做任何现场或真机核对。

特例：

- mati-temple「三十三天窟内石阶→顶层平台」标 indoor，依据站名“窟内”，实际是否为全程室内未核实。
- leitai-han-tomb 站序为「观前→墓道→中室→陈列馆→墓道出口」，真实参观顺序（陈列馆通常独立于墓室参观）未核实，按 routes.js 原序绘制。
- jiayuguan-steel、zhangye-drum-tower 为市区线，站点间距离为城市道路量级，示意图严重压缩比例，不可用于步行导航。
- diyidun-taolaihe「下到谷底河边」的可达性（是否有正式步道全程到河边）未核实。
- 本批未新增 OSM 附件：M01 pilot/geo.json 已含嘉峪关关城、丹霞游客中心两个景区级锚点（scope:site-anchor-only）；本轮受时间盒限制未对 15 条逐站拉取公开地物，后续可按 M02 方式用 Overpass 快照逐站补充地物代表点，但不能替代站点级核实。
