# datong-city（辽金古城线）接入计划 · 2026-09-15 v01

状态：awaiting_parent_review。本目录全部产物为独立版本，未触碰任何共享文件（app.js / 小程序页面 / 构建器 / 共享 manifest / routes.js / route-layout.json / audio-assets / 已验收云冈）。接入动作全部由父代理审核后另行执行。

## 1. 交付物清单（全部已落盘）

| 类别 | 文件 | 说明 |
|---|---|---|
| 事实台账 | `sources.json`（20260915-v01） | 27 源（2026-09-15 实际打开）/ 85 条断言；含证据类别、冲突记录、舍弃项 |
| 研究 | `research-huayansi-20260915.md` | 华严寺专项台账 H1–H10 |
| 大纲 | `datong-city-outline-20260915-v01.md` | 28 播读单元 + 自评 |
| 长稿 | `datong-city-full-guide-20260915-v03.md` | 当前稿；sha256 `69a4a289…afbe72`；v01/v02 历史保留 |
| 评估 | `evaluation.json` + 4 轮报告 v01–v04 | 78.75 → 85.0 → 93.75 → **100.0 pass**（第 4 轮为 v02→v03 增量确认）；16 条 findings 全关闭 |
| 地图快照 | `map-source/datong-city-osm-raw-20260915.json` + `overpass-query-20260915.ql` | Overpass 冻结快照（osm_base 2026-09-15T14:08:28Z，ODbL），可复算 |
| 地图数据 | `map-source/datong-city-geo-20260915.json`（提取脚本 `datong-city-geo-extract-20260915.mjs`） | 6 站点 + 4 步行段（3006 m）+ 81 路/28 楼/10 绿地/10 广场/水系 + 12 标签；3 个 hop 台账 |
| 地图 proposal | `map-source/route-layout-proposal-20260915.json`（脚本 `datong-city-layout-proposal-20260915.mjs`） | 含 geoFit、stopsXy、introXy、features；**仅供审核，未写入共享 route-layout.json** |
| 地图校验 | `map-source/map-validation-20260915.md` + `map-geometry-check-20260915.json` + `map-preview-20260915.png` | 来源/许可/精度、几何断言、375/390 视口可读性、离线渲染预览 |
| 音频 | `audio/20260915-full-v01/`（7 mp3 + manifest.json + 逐资产 txt） | 全程 37.6 min（2257.728 s）；生成脚本 `audio/export-datong-city-20260915.mjs`；staging 在 `audio/.staging-20260915-full-v01/`（断点续跑用） |
| 音频 QA 件 | `audio/datong-city-20260915-full-v01-review.json` + `-transcript.txt` | 提取审查（28 单元、textSha256、段落）；小样 SRT 在 staging（ch-01/06/10/24） |

## 2. 生成链（可复算顺序）

1. 研究/台账：`sources.json`（官方景区/文物局/正史原文为主，逐断言标源）
2. 大纲 → 长稿 v01 → 独立评估 3 轮（硬门槛+评分）→ v02 → 定点修补
3. 地图：Overpass 快照 → `datong-city-geo-extract-20260915.mjs`（含硬断言）→ geo JSON → `datong-city-layout-proposal-20260915.mjs` → proposal + geometry-check → `datong-city-map-preview-20260915.mjs` → PNG 预览
4. 实测里程回填长稿 → v03 → 第 4 轮增量评估（pass 100.0）
5. 音频：`export-datong-city-20260915.mjs --extract-only`（提取审查）→ `--sample=0.2,2.2,3.1,5.5`（小样+SRT 分句核验）→ 全量（28 单元逐章 wav staging + textSha256 sidecar → ffmpeg concat + loudnorm I=-13/TP=-1.5/LRA=11 → mp3 96k/22050Hz/mono → 逐资产 sha256 + ffprobe 实测时长）

## 3. 与现行版本的映射（父代理接入时参考）

- 路线：`routes.js` → `datong-city`（辽金古城线，5 站，华严寺→善化寺）。站点数量/顺序与现行一致：1 华严寺山门 / 2 大雄宝殿 / 3 薄伽教藏殿 / 4 九龙壁外侧 / 5 善化寺。
- 音频资产映射（建议）：
  - `intro.mp3`（0.0 开场 + 0.2 西京往事，165.2 s）→ 路线 intro/开场段
  - `stop-01.mp3`（1.1–1.3，215.1 s）→ `audio.stops."0"`（华严寺山门）
  - `stop-02.mp3`（2.1–2.5，439.0 s）→ `audio.stops."1"`（大雄宝殿）
  - `stop-03.mp3`（3.1–3.5，355.8 s）→ `audio.stops."2"`（薄伽教藏殿）
  - `stop-04.mp3`（4.1–4.5，400.5 s）→ `audio.stops."3"`（九龙壁外侧）
  - `stop-05.mp3`（5.1–5.7，607.2 s）→ `audio.stops."4"`（善化寺）
  - `closing.mp3`（6.1 结尾，74.9 s）→ 路线结尾段；若播放器仅支持站点资产，可在接入时与 stop-05 串联（manifest 已给 6.1 独立 textSha256/时长，重串联可复算）
- 小程序数据：`miniprogram-data/datong-city.json` 的 stops[].script/notes/segments 需按 v03 章表重建（28 播读单元、逐章实测时长见 manifest 的 chapters.timeline，含 startSec/durationSec）；`anchor` 对应 geo JSON 的 stations 坐标。旧 build 产物由父代理经正式构建链再生成，本目录不产出该文件。
- 地图：`route-layout-proposal-20260915.json` 整体替换 route-layout.json 现有 datong-city 条目（旧条目 confident 0.8 像素路径）。schema 差异见 `map-validation-20260915.md` §6：新增 `features.plazas`（渲染端可安全忽略）、无 cliff/caves。geoFit 已按 960×680 canvas 空间与 375/390 视口验证。
- 现行音频处置：`audio-assets/datong-city/stop-01..05.mp3`（各约 6 min 旧版）继续服役直到切换；本目录音频位于独立路径，不覆盖。

## 4. 已知事项（移交父代理裁量）

1. **F001（minor 残余）**：文字体量估 39–43 min（实测 37.6 min），低于大纲自定下限 50–65 min；评估方按"不得仅为时长扣分"未入维，是否加深由主审决定。
2. **读音有声核验未做**：桌面静音约束下，本次只做机械核验（提取一致性、SRT 分句、时长、哈希）。风险词清单在 manifest.pronunciationRiskNotAudiblyVerified（重熙/薄伽/鸱吻/庑殿/朱弁/斜栱/迦陵频伽/平棊/大定/露齿），需父代理有声抽听确认。
3. **地图 anchors 为建筑面质心**（制图锚点），非检票口坐标；南城墙墙体在窗口以南 40–90 m 未入图（护城河+永泰门瓮城标示南界）。
4. ODbL 署名：接入地图需在数据源说明保留 "© OpenStreetMap contributors"。

## 5. 复核 v08 增补：页面层缺口与版本绑定更新（2026-09-16，K3 记录，未实施）

以下事项属共享小程序页面层或父代理决策范围，K3 按隔离约束不改动共享文件，仅记录为接入前提：

1. **版本绑定更新**：上文第 2–3 节的音频映射与 stops[].script 绑定的是 v03 文本（已被父代理驳回）。接入时必须改用父代理批准的文本版本（当前候选 v05，awaiting_parent_review），变更单元按 textSha256 增量重制（v05 相对 v03 累计 18 个变更单元，清单见 v05 制作边界节）。
2. **P022（open）**：地图上的站内回返缺段（薄伽教藏殿→山门出口、九龙壁景区内）目前在用户界面上无任何说明，易被理解为绘图错误。接入时需在用户可见位置（页面图例或路线说明）写明"该段按现场标识行走、图中未绘制"，并补路线方向或分段行走说明。不可为美观虚构连接。
3. **P023（open）**：用户可见图例仍缺（编号圆点、起终点、方向符号、比例尺各自的含义）。需页面层补图例。
4. **P021（部分通过，不关闭）**：375 默认视图可识别主要对象，但开场与山门的引线拥挤、入口与站点的对应关系仍需实地来源证明。
5. **P024（部分接受）**：浏览器层真实渲染证据（real-render-20260916/，页面原代码在桌面 Chromium 实跑，真实中文字形）可作为浏览器静态地图证据；微信模拟器/真机层未验证（IDE 未运行＋禁开 GUI，外部阻塞）。
