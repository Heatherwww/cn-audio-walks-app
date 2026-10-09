# 晋祠地图资料包 v01（数据层，未成图）独立视觉评估 v01

- 评估通道：visual-eval（独立评估，只评不改）
- 评估日期：2026-09-22
- 决策：**revise（minor 修订级）——数据层几何与证据分级经独立复算属实，可作成图输入；4 条计数/口径类 minor/info 待 site-jinci 下一版吸收；route_unverified 与真实容器渲染未验证维持。** 本意见待父代理审定，不自称验收。
- 核验边界：对 site-jinci 落盘的 OSM 原始快照做内部一致性独立复算（haversine、图论重建、标签核对）；实时外部复核仅 nominatim 可达（relation 18173329 坐标与快照一致）；overpass 本环境 GET/POST 均 HTTP 406，overpass 快照内容未能对外重查。

## 1. 输入绑定（sha256 实算）

| 输入 | sha256 |
| --- | --- |
| site-jinci/jinci/map-data-jinci-20260922-v01.md | 538293a8a5aea1535aa8c95a0d865199c79d97e1f20ac5f5bc1034c9c6a3f307 |
| site-jinci/jinci/jinci-geo-20260922-v01.json | 5bd000186c3525459454ae53c2b33816932f6e37b4573ce6703cd19f71b30a05 |
| geo-20260922/nominatim-jinci.json | f4a1819db38299973077ddd70dbe035b4b5498754729ef01e29fff9eebc5178e |
| geo-20260922/overpass-named.json | c55337f9741ef4622beb7676b5a48d3065122911f189c624c0789b3618509c56 |
| geo-20260922/overpass-gates-transport.json | 90e1bdacf7b7aa6d4ee8fa85ced591b33b58f91171709aa6fdab4a7ce6736743 |
| geo-20260922/overpass-footways.json | 660b64913d68fc66ec1bc0cac59e7582bcf5925d0a3c29d232e28574bf9dfe36 |
| geo-20260922/overpass-core-geom.json | 67c18884a5ddff8f36bf31ffffd99a5d5e63d5f4b98976583f5939c139ede046 |
| geo-20260922/overpass-relations.json | 99ac787e6feb08ff0962c84e8799039ed7f47134c80412ab78cf9a5145e75321 |
| geo-20260922/overpass-bus.json（零结果） | b253d0d42839f6ec39c087645d3086fdcd9cb5c31a6b45301653d00127f545e4 |
| geo-20260922/overpass-entrance-named.json（零结果） | b253d0d42839f6ec39c087645d3086fdcd9cb5c31a6b45301653d00127f545e4 |
| geo-20260922/named-decoded.txt | 7aaa20773c6764104f56d5d34438c0ac62599a45423c0f7a8a359f442e591c0c |
| geo-20260922/footways-decoded.txt / graph-analysis.txt | d4c2ebc7…（前8）/ f45995a6…（前8） |
| geo-20260922/overpass-bw1-main.json / bw1.json / bw2-main.json / buildings-water-geom.json / ways.json / try.json | 2c8ef198…/b6fbcbd1…/b05536a5…/9eb55e2e…/9e8d149c…/829b4ff9…（前8） |
| 规则：narration-guidance-20260917-v11.md / narration-evaluator-20260917-v11.md | 1fd4560b…/39dba551…（前16，本轮复核未变） |
| 主审：jinci/parent-review-20260917-v01.md / v02.md | 69b06f80…/19769f11…（前16，本轮实读全文） |
| 本通道复算脚本（存档） | visual-eval/jinci/verify-geo-20260922.py |

说明：以上 14 项 site-jinci checkpoint 自报 hash 与本通道实算全部一致；输入未曾在本通道评过（hash 去重检查通过）。

## 2. 实际覆盖

- 通读 map-data md 全文 134 行、geo json 全文 121 行。
- 从原始快照独立复算（非引用其 graph-analysis.txt 结论）：锚点坐标、标签、距离、bbox、图论连通、snap 距离、直线距离、单调性全部自算。
- 文稿双向校验引文抽查：3/3 在 jinci-full-guide-20260921-v01.md 原文命中（行 55「十七章的顺序是内容的顺序，不是走路的指令…以现场标识为准」、行 63 方位链与「再往里的献殿和圣母殿怎么走，看现场标识就好」、行 217「圣母殿北面」）。
- 实时外部复核：nominatim 2026-09-22 重查 relation 18173329 = (37.7081513, 112.4351337)、晋祠镇 node 4528788130 = (37.6978314, 112.4360396)，与快照逐项一致。
- 未覆盖：成图四态截图（map-render-v01 已落盘，属下一评估单元）；整稿文本（text-eval 职责）；OSM 要素与真实现状的一致性（需现场/官方，远程不可核部分包内已正确标待核）。

## 3. 独立复算结果（全部自算，非转述）

### 3.1 锚点与标签（12/12 吻合）
12 个站点锚点坐标与 raw OSM 要素中心完全一致（最大偏差 0.25 m：鱼沼沼体面心与包用桥体面心之间）。关键标签逐项命中：水镜台 amenity=stage、会仙桥 man_made=bridge、对越坊 ceremonial_gate=paifang、金人台 relation 18173327 highway=pedestrian+access=no（包内如实标注"志愿者标注≠官方规定"）、难老泉 natural=spring+refitted=yes（不加解读）、周柏 denotation=natural_monument、水母楼/圣母殿 place_of_worship、鱼沼桥 layer=1。桥+沼、泉+亭同址互证成立（0.25 m / 0.06 m）。

### 3.2 入口/出口/交通（7/7 吻合）
东入口 entrance=main、南 exit、惠远门 barrier=gate+locked=yes 坐标 tags 全对；西南门（在 overpass-named.json，距 exit 复算 4.2 m≈包称约 4 m）；停车场 3 处复算 303.5/390.4 m vs 包称 304/390；bus 与 entrance-named 两查询 elements=0 属实（同文件同 hash，零结果体一致）。

### 3.3 图论连通（独立重建，全吻合）
自 overpass-core-geom.json 重建：带几何 way=143、唯一节点=446、最大连通分量=376（全库 5 个分量）——三项与包称完全一致。13 个锚点 snap 距离复算与包称逐项一致到 0.1 m（entrance 0.0 / 水镜台 10.9 / 会仙桥 1.6 / 金人台 6.9 / 对越坊 0.9 / 献殿 5.7 / 鱼沼飞梁 0.1 / 圣母殿 12.8 / 周柏 2.7 / 难老泉亭 6.6 / 水母楼 11.0 / exit 32.4 / 惠远门 32.9）。包内正确标注此为几何级记录、非通行证明（P017）。

### 3.4 直线距离（12/12 在取整误差内）
haversine 复算：81.0/37.9/14.6/13.3/11.1/24.8/23.9/29.3/52.5/62.8/14.1/230.0 m vs 包称 81/38/15/13/11/25/24/29/53/63/14/230，最大偏差 0.5 m（取整方向不一致各半）。东入口→南 exit 230.0 m 精确吻合。包内明确"参考值、非步行距离、不报全程"（P019-P020）。

### 3.5 区域几何与中轴方向
heritage relation bbox（37.7057507–37.7105799, 112.4325263–112.4374691）与包称一致；outer 几何分片、两 relation 各有 3 片 ≤2 顶点属实（不估面积正确）。中轴经度单调递减（东入口→圣母殿）、难老泉/水母楼在圣母殿西南、纬度北移均成立。董寿平美术馆距东入口复算 121.0 m≈包称约 121 m。智伯渠 6 段、舍利生生塔 start_date=1751+height=38、唐叔祠 alt_name=唐叔虞祠及篆牌匾 note 逐项命中。方向级印证官网方位链（大门—水镜台—会仙桥—金人台—对越坊并延伸至对越坊以西）的表述与数据相符，且包内正确限定为"方向级、非步行路线级"。

## 4. 诚实性与规则合规检查（P016–P020、v08–v11、JC-P001/P008）

- anchor_kind（osm_named/osm_feature）逐站齐；approx=true 与 visitor_access=unverified 逐站齐；无 precise 虚标（P016）。
- known_segments=无，如实；图论连通与通行证明严格分离（P017）；missing_segments 三项如实列（4.4）。
- 不报告全程长度、不以片段反改正文里程（P019-P020）；离园候选不标终点、正文无出口承诺（v09）。
- OSM 署名 ODbL、不称团队实测（P016-P018）；refitted=yes、access=no 等标签只记录不解读。
- pendingGeo 六项逐项处置：绕台/题记远程不可核维持待核；水母楼二层写"本次查阅未见官方明示"而非"公开资料没有记载"（v08）；1.1 方位升级标 direction_level_supported 且不改稿。
- JC-P001（内容顺序≠实地通行承诺）在数据层保持；JC-P008 现场可见性前提未越界。
- 与整稿 v01 双向校验 6 条，抽查的 3 条引文逐字属实；pairedManuscript hash 6b868e56… 与 site-jinci checkpoint 一致。
- 金人台 access=no 记录但未升级为"关闭"判断；公园/收费边界未核实如实声明；晋祠胜境牌坊 OSM 无要素写"不等于不存在"。

## 5. Findings（新增，均不阻断数据层用作成图输入）

| ID | 严重度 | 类型 | 位置 | 问题与证据 | 最小修订与验收 |
| --- | --- | --- | --- | --- | --- |
| VE-JC-01 | minor | fact/count | md §1 表「命名要素 88 项」（site-jinci checkpoint geo-snapshot 单元同写 88） | 实际 87：overpass-named.json elements=87（全部含 name），named-decoded.txt 为 1 行 timestamp 头 + 87 条要素行，疑似把表头计入 | 下一版改 87；验收：重数 json elements 与 decoded 行数一致 |
| VE-JC-02 | info | precision | md §2 / json areaGeometries「中心 37.7081653,112.4349977」「公园中心 37.7046481,112.4405608」 | 两"中心"实为 bbox 中心（与 bbox 中值逐位吻合）；nominatim 中心为 37.7081513,112.4351337（偏 12 m）。626 m 距离用 bbox 中心复算 626.5 m 吻合，结论不受影响 | 注明"中心=bbox 中心"；验收：文本口径行存在即可 |
| VE-JC-03 | info | fact/precision | md §2「约 530 m 南北 × 420 m 东西」 | 复算 537×435 m：南北在"约"内，东西 435 与"约 420"差 15 m（3.6%） | 下版改约 435/440；验收：haversine 复算 |
| VE-JC-04 | info | provenance | md §1 表「周边 500 m 命名要素」 | 查询圆心/半径无法由结果文件反查；最东要素智伯渠 drain（37.7099669,112.4410599）距 heritage bbox 中心约 573 m、距东入口约 477 m，暗示圆心偏东入口区域。要素存在性不受影响 | 下版记录查询圆心坐标；验收：查询参数留痕 |
| VE-JC-05 | info | env/外部未核 | 全部 overpass 快照 | 本环境 overpass GET/POST 均 HTTP 406（2026-09-22 复测，同 VE-SL-03）；overpass 内容未能对外重查。nominatim 可达并已实时复核 relation 18173329 与快照一致 | 有网环境抽查 way 1324672837 等 ID；验收：任一 overpass 镜像 200 重查 |

## 6. 硬门槛与状态维持

- **route_unverified：维持**（包内自标且证据分级支持该状态；非包缺陷，是路线步行层真实证据状态）。成图时站点间连线只能示意顺序+用户可见提示，本评估届时按 v11 图规逐图核查。
- **真实容器渲染（P021–P024）：未验证**——数据层不含成图，包内 notDelivered 第 1 项如实声明；map-render-v01 四态图已落盘待评（下一单元）。
- G1–G6 无触发：未发现虚构坐标、虚构标签、把图论连通写成通行证明、把参考距离写成验证里程等情形。
- 评估绑定：输入 hash 见 §1；规则/主审截止版本 = guidance/evaluator v11 + jinci parent-review v01/v02（2026-09-17，当前最新）。

## 7. 给父代理与 site-jinci 的意见

1. 数据层可作成图输入（几何与分级经独立复算）；成图评估另按渲染证据进行。
2. VE-JC-01..04 建议并入下一版数据包或成图提案文档的勘误行，不需重拉数据。
3. 成图时维持：锚点 approx、无实线步行连接、图例用户口径、验证状态留审核区（沿用 VE-SL-04 同类意见）。
4. 本评估为独立意见，待父代理审定；同 hash 不重复评估，新 hash（成图、数据包 v02）再评。
