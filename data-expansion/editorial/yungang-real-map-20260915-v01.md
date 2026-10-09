# 云冈真实地理底图候选 · 实现与测试报告（2026-09-15 v01）

状态：**里程碑 1 完成（评审页候选），待父级评审**。原生小程序地图集成**未做**（见「遗留」），属下一有界阶段。
范围纪律：仅云冈一条路线；其余 95 条路线、冻结文稿 v04、音频 20260914-full-v02 一律未动（哈希基线 101/101 未变，见测试）。无提交、无发布、无可见窗口（全部 headless）。

## 交付物

同一张评审页 `temp/qa/route-review-20260914-v03.html`（经其生成器重建）内的**真实地理候选地图**：

- 取景：WGS84 bbox lon 113.1180–113.1345 / lat 40.1048–40.1127，北朝上，以窗心为原点的本地等距圆柱投影（kx=111320·cosφ₀, ky=110574）。
- 视口适配：统一比例 fit + 居中 padding（16px）；**未使用**旧的 stop 驱动 mapTransform。
- 图层全部来自 OSM 实测几何：崖线（ sandstone 描边 + 北向崖纹 tick）、十里河水面/灵岩寺湖（哑蓝）、建筑足迹、footway/steps/path/pedestrian/service 细灰线、绿地。
- 点位：6 个编号站点朱砂 marker（位置取台账 §4 核验表）+ 开场独立小 marker（"开"），approximate 均标注「（约）」；21 个窟号众包标注为灰色小字上下文（非实测入口）。
- 步行连线仅台账 §5 实测段：窟前步道 way/184298959 → 19m 广场接口（虚线注明）→ 莲花大道 → way/666314688，止于博物馆建筑东北缘（博物馆质心 ≠ 入口，未虚构连接线）。
- 交互：右上 +/−/⟲（1.6× 步进，范围 fit×0.99–28），拖拽平移，marker 命中测试走同一变换（位移后 marker 以虚线 leader 连回真实投影点）。
- 标注防重叠：碰撞集合含 marker 盘/地名标签/缩放按钮保留区；站点标签按屏幕 x 序交替上下、逐级加深 + 水平错位搜索；fallback 也**不覆盖任何 marker 盘**。
- 归属与诚实声明：「底图 © OpenStreetMap contributors（ODbL，2026-09-14 Overpass 快照）· 编号听点与窟号标注为 approximate 位置，**非实测入口**，以现场标识为准」。北针因投影严格北朝上而绘制；100m 比例尺。
- 点击 marker → 既有 `select(index)`；站点按钮 → marker 高亮反向同步。开场/文稿/音频/章节逻辑零改动。

## 变更文件（精确清单）

| 文件 | 变更 |
|---|---|
| `scripts/yungang-geo-extract-20260915.mjs` | 新增。从冻结快照提取渲染数据集，内置断言（崖线2、窟点≥20、建筑≥20、站5落在20窟节点上等） |
| `data/geo-source/yungang-geo-20260915.json` | 新增（生成物，25KB）：7 站点、21 窟点、崖线 2、水面 3+水线 2、建筑 22、步道 74、绿地 2、路线段 13/2/2/8 点 |
| `temp/qa/gen-route-review-20260914-v03.mjs` | 修改：移除小程序 schematic harness，替换为云冈专用真实地理渲染器；播放器/章节/文字稿逻辑逐字保留 |
| `temp/qa/route-review-20260914-v03.html` | 重新生成（生成物） |
| `temp/qa/qa-route-review-map-20260915-v01.mjs` | 新增 QA（见下） |
| `temp/qa/route-review-map-20260915-v01-qa-report.json` | 新增（测试输出，含音频 sha256 存证） |
| `temp/qa/shot-geo-map-20260915.mjs`、`temp/qa/probe-geo-20260915.mjs` | 新增临时开发工具（截图/布局探针） |

未改：`miniprogram/**`、`miniprogram-data/**`、`data-expansion/**`（除本报告与台账更新）、`audio-assets/**`。

## 测试（全部通过，98 项断言）

`node temp/qa/qa-route-review-map-20260915-v01.mjs` → **ALL ASSERTIONS PASSED**（375×812 与 390×844 各一轮）：

- 初始态：渲染无错误、7 marker（6 站 + 独立开场）、初始选中开场、canvas 高 340px（区间 320–400 内）、位于音频 dock 之上、fit 比例正确、图层像素证据（朱砂/水蓝/崖砂/象牙底）。
- **第一/第三/第六站**地图点选：站点按钮态、匹配音频 src、真实元数据时长与 manifest 一致（5:20 / 10:53 / 5:29）、章节数（3/6/4）、文字稿首段匹配、dock 标题、marker 选中像素、其他 marker 保持未选中。
- 缩放/平移：zoom in/out 比例精确 ×1.6/÷1.6，拖拽改变视野中心且不改选中，**缩放+平移后点选第 3 站仍命中正确站点**（变换命中测试），reset 精确复位 fit。
- 章节起播：第 3 站第 2 章 seek 至 70.7s（实测位置）✓。
- 站点按钮 → 地图 marker 4 高亮反向同步 ✓。
- 刷新后同 URL 重绘、状态回到开场 ✓。
- **冻结哈希**：`temp/qa/hashes-after-20260914-integration.txt` 全部 101 个文件 sha256 逐一比对**零变化**（含 data-expansion/datong.js、routes.js、yungang.json、current.json 及其余 95 路线 detail JSON）；v02 音频 7 个 MP3 + manifest 的 sha256 已记录于 QA 报告存证。

## 截图

`temp/qa/route-review-map-20260915-v01-{375x812,390x844}-{stop1,stop3,stop6,zoom-pan-stop3,refreshed}.png`（10 张，真机像素 2x）；开发期快拍 `geo-map-quickshot-{375,390}-{default,zoom3}.png`。

## 实现中发现并修复的缺陷

1. 默认视口下站点 2/3（第5、6窟，相距约 17m≈4px）及开场/站1 marker 重叠 → 垂直于崖线的位移展开 + leader 虚线连回真实点；位移随缩放自动消失。
2. 站 4 标签 6 个候选位全被占（崖线带拥挤）→ 旧 fallback 直接压盖住站 3 的 marker 盘；改为两阶段搜索（先零碰撞，后容忍标签重叠但永不覆盖 marker 盘），标签带白色衬底与引导线。
3. 右侧标签可能滑入缩放按钮区 → 按钮区加入碰撞保留区。
4. QA 水色断言色差（#a9bfca 蓝通道 202≠204）、marker 取样偏移 —— 测试校准修正。

## 限制（诚实声明）

- 窟号标签、崖线、水系、建筑、步道均为 OSM 众包几何；站点 1 与开场为台账标注的 approximate 位置。未使用「实测入口」「surveyed」表述。
- 默认视口下「中 5-13窟」分组标签因拥挤按规则自动省略（缩小拥挤区域时显示）；崖面为 OSM 崖线 + 示意崖纹，无 DEM 等高线。
- 19m 广场接口为两实测端点直连（台账 §5 已注明）；博物馆连线止于建筑边缘，入口门位未测绘。
- 保护区边界、云岗线铁路按台账决定省略；云冈堡北半部超出首屏（缩放可见），属已知取舍。
- 评审页为浏览器近似渲染，非微信渲染器。

## 遗留：原生小程序地图集成（下一阶段，本里程碑未做）

评审候选已交付；原生集成**明确未完成**，原因与路径供父级决策：

- 原生 `miniprogram/miniprogram/pages/route/index.js:288` 已有 `layout.stopsXy + layout.features` 地理通道——集成在技术上可行，但：
  1. 需改动 `miniprogram-data/yungang.json`（在冻结哈希基线 101 文件中），须父级批准解冻；
  2. 原生 mapTransform 是 stop 驱动适配（`index.js:151`），父级明确要求本图用 bbox 适配——改造会影响全部 96 条路线共用的渲染器，超出「无大范围重构」边界；
  3. 微信 canvas 渲染差异需真机/模拟器验证，本环境不可验。
- 建议下一有界阶段：从 `data/geo-source/yungang-geo-20260915.json` 生成 `layout` 对象 + 原生侧 bbox 适配开关，单独评审。

无自我批准：本里程碑等待父级评审。
