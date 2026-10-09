# datong-wall（大同古城墙步行线）接入计划 · 2026-09-16 v01

状态：awaiting_parent_review。本目录全部产物为独立版本，未触碰任何共享文件（app.js / 小程序页面 / 构建器 / 共享 manifest / routes.js / route-layout.json / miniprogram-data / audio-assets / 已验收云冈）。接入动作全部由父代理审核后另行执行。**本路线尚无音频**：稿件 v08 仍在 awaiting_parent_review，且 W-P005（1.3 姜瓖细节）未核源，文本批准前不启动 TTS。

## 1. 交付物清单（全部已落盘）

| 类别 | 文件 | 说明 |
|---|---|---|
| 事实台账 | `sources.json`（+`sources-20260916-v01-truncated-archive.json`） | 22 源（2026-09-16 实际打开）/ 48 条断言（W01–W48）逐条标源；含证据类别、conflicts、dropped、pendingGeo、pendingFacts |
| 研究 | `research-inventory-20260916-v01.md` | 现有 routes.js 站点/旧音频/旧 miniprogram-data 盘点：保留/改写/缺失清单 |
| 大纲 | `datong-wall-outline-20260916-v01.md` | 12 播读单元（0.1 开场 + 五站 11 章）章节表 + 自评 |
| 长稿 | `datong-wall-full-guide-20260916-v08.md` | 当前候选稿；sha256 `6fafb7ba…40536`；v01–v07 全部保留 |
| 自检 | `datong-wall-evaluation-20260916-v01.md` | 作者自检（明确非独立评估、不打分）；sha256 `3c837527…34b3c0`；硬门槛扫描+四测试+5 条 minor 候选 |
| 回执 | `review-ack-20260916.json` | 父代理复核 v01–v03 的读取与处置记录（W-P001–W-P011） |
| 地图快照 | `map-source/datong-wall-osm-raw-20260916.json` + `overpass-query-20260916.ql` | Overpass kumi 镜像快照（osm_base 2026-07-28T02:16:18Z，主站 406 已记录；锚点要素与 city 2026-09-15 快照交叉核实），ODbL |
| 地图数据 | `map-source/datong-wall-geo-20260916.json`（脚本 `datong-wall-geo-extract-20260916.mjs`） | 4 锚点（全 approx/visitor_stop:false）+ 0 路线段 + 131 路/29 楼/24 绿地/47 广场/水系/4 城墙残段/6 门通道/10 标签 |
| 地图 proposal | `map-source/route-layout-proposal-20260916.json`（脚本 `datong-wall-layout-proposal-20260916.mjs`） | **anchorOnly：stopsXy:null** + anchorCandidates×4 + unplacedStations×2 + 全地景层；仅供审核 |
| 地图校验 | `map-source/map-geometry-check-20260916.json` + `map-validation-20260916-v01.md` | L1 几何模型（12 断言、全配对间距模型 375/390×默认/选中态）；证据层级 L1–L4、目检记录 |
| 渲染证据 | `map-source/render-shots-20260916/`（脚本 `map-render-shots-20260916.mjs`） | L2 调试渲染 debug-*.png×4（独立渲染器+真实 Chromium 字形，非页面代码）+ L3 页面原代码 page-*.png×2（示意图回退=现行行为）+ capture JSON |

## 2. 生成链（可复算顺序）

1. 研究/台账：盘点 routes.js/旧音频/旧 miniprogram-data → `sources.json`（官方/文物部门/正史原文为主，逐断言标源）
2. 大纲 → 长稿 v01 → 父代理复核 v01–v03（W-P001–W-P011）→ v04–v07 定点修订（v05 一轮、v06 二轮、v07 第五站、v08 开场）→ 作者自检 v01（不打分）→ v08 awaiting_parent_review
3. 地图：Overpass 快照 → `datong-wall-geo-extract-20260916.mjs`（sanity 硬断言）→ geo JSON → `datong-wall-layout-proposal-20260916.mjs` → proposal + geometry-check → `map-render-shots-20260916.mjs` → L2/L3 PNG + capture JSON
4. 音频：**未启动**。前置：父代理批准文本版本 + W-P005 核源完成；届时沿用既有 TTS 流程（先小样验证分句/读音再全稿，逐章 textSha256 + ffprobe 实测时长 + 资产 sha256，全程静音、小样 volume=0）

## 3. 与现行版本的映射（父代理接入时参考）

- 路线：`routes.js` → `datong-wall`（5 站）。稿件站号 ↔ 页面 stop 索引：**站 n ↔ stops[n-1]**（站1 永泰门瓮城→"0"、站2 城墙顶步道南段→"1"、站3 东南角楼→"2"、站4 雁塔（文峰塔）→"3"、站5 和阳门下城→"4"）；开场 0.1 → 路线 intro。
- 小程序数据：`miniprogram-data/datong-wall.json` 现行 stops[].script/notes/anchor/segments 为旧稿内容；接入时按父代理批准的文本版本（当前候选 v08）章表重建（12 播读单元、逐章实测时长届时见音频 manifest）。该文件由父代理经正式构建链再生成，本目录不产出。
- 地图：现行共享 `data/route-layout.json` 的 datong-wall 条目已是 `anchorOnly:true, stopsXy:null`（示意图回退）。本 proposal 同样 stopsXy:null —— **当前无需任何切换动作，生产行为不变**；anchorCandidates/features 供未来 geo 接入评估，前置条件见 §4/§5。
- 现行音频处置：`audio-assets/datong-wall/intro.mp3 + stop-01..05.mp3`（各约 6 min 旧版）继续服役直到切换；本目录无新音频，不存在覆盖风险。

## 4. 已知事项（移交父代理裁量）

1. **W-P005 未核源**：1.3 姜瓖"先降清又反清"与 1649 时间绑定、围城九个月、多尔衮亲征等细节目前仅 W13 单源；核源完成前该章不做正式音频。核源单元已在队列。
2. **读音有声核验未做**（届时同样适用）：桌面静音约束下只做机械核验；风险词（瓮城/月城/姜瓖/多尔衮/代王府/雁塔/文峰塔/夯土/敌台/马面等）需父代理有声抽听确认。
3. **地图锚点为要素锚点**（approx）：瓮城面质心（开场与站1 共点，属如实同区）、东南角楼为转角区域 area_estimate（角楼未测绘，供裁量）、和阳门通道中点；登城口/下城口未测绘，不作开放断言。
4. ODbL 署名：接入地图需在数据源说明保留 "© OpenStreetMap contributors"，并注明快照基期 2026-07-28（镜像）。

## 5. 页面层缺口与接入前提（K3 记录，未实施）

以下属共享小程序页面层或父代理决策范围，K3 按隔离约束不改动共享文件：

1. **版本绑定**：接入文本必须改用父代理批准的版本（当前候选 v08，awaiting_parent_review）；批准后音频按 textSha256 逐章绑定，任何后续文字修改触发对应章节重制重测时，不把新文字挂到旧音频。
2. **geo 模式接入前置（二选一）**：(a) 雁塔位置与墙顶段步行几何获得权威来源（官方导览图/现场）；(b) 页面支持未定点站不画盘（pointAt 目前回退旧示意 xy，index.js:198-201，共享代码改动）。两者齐备前维持 anchorOnly 示意图，**不提交部分锚点 stopsXy**（会把第 2、4 站画到假位置）。
3. **缺段用户可见说明（P022 同类）**：墙顶步行段整段未绘制，接入 geo 时需在用户可见位置写明"墙顶段按现场标识行走、图中未绘制"，并给分段行走说明；不可虚构连接。当前示意图模式下无此风险（本就无地景）。
4. **图例（P023 同类）**：geo 接入时需页面层图例（编号圆点、起终点、方向符号、比例尺含义）。
5. **渲染证据边界（P024）**：L3 证据仅覆盖"anchorOnly → 示意图回退"现行行为；geo 模式的浏览器层真实渲染在接入前置满足后另做；微信模拟器/真机层未验证（IDE 未运行＋禁开 GUI，外部阻塞）。
6. **geoFit 超 960×680 约定**：本 proposal geoFit 1066×1099 units（真实走廊约 1.6×1.7 km，0.625u/m 共享比例下必然超出）；geo 渲染路径对 geoFit 纯线性无上限，比例尺保持真实；接入时父代理知悉即可，无需改数据。

## Changelog

- v01（2026-09-16）：首版；无音频（文本待批准 + W-P005 未核源）；anchorOnly 地图接入路径与 geo 前置条件记录；awaiting_parent_review。
