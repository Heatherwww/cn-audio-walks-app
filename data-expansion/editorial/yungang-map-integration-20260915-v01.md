# 云冈真实地图 · 原生小程序集成记录 · 2026-09-15 v01

审查链：父代理首轮审查 `yungang-map-parent-review-20260915-v01.md`（含 00:37 追加与独立地理核对补充）→ 本文记录全部修复与原生集成。候选底图的数据来源与站点核对仍见 `yungang-real-map-20260914-v01.md` §4/§5。本文不含自我验收；结论待父代理复审。

## 1. 范围与授权

- 授权改动：`miniprogram-data/yungang.json` 的 `layout` 字段 + 对应源布局（`data/route-layout.json` 的 yungang 条目）；原生页面新增仅云冈命中的 opt-in geoFit 渲染路径。
- 保持不变：文稿与音频字节不变；其余 95 条路线数据与行为不变；全局 stop 驱动 `mapTransform` 未重构（geoFit 分支独立前置，原路径原样保留）。
- 101 文件 fullhash 冻结基线（`temp/qa/hashes-after-20260914-integration.txt`）是验证基线；本次仅有 yungang.json 一个文件偏离，且逐字段验证为 layout-only（见 §5）。

## 2. 父代理审查反馈修复对照

| 审查条目 | 处理 |
| --- | --- |
| 1. 标签重叠；次级分组仅放大显示；测 375/390 默认/选中/缩放 | 站名牌改为描边字（取消白底块），候选位逐级避让 + 引线；窟群分区（东/中/西）与窟号仅放大显示；QA 断言任何标签矩形不覆盖编号圆、默认视图六圆全部可见 |
| 2. 删“OSM实测几何”，改“地理数据 © OpenStreetMap contributors” | 评审页署名改为“地理数据 © OpenStreetMap contributors（ODbL，2026-09-14 Overpass 快照，众包几何）·编号听点与窟号标注为 approximate 位置，非精确入口，以现场标识为准”；原生 wxml hint 同步为“地理数据 © OpenStreetMap contributors · 编号听点为约略位置，以现场标识为准”。全文无“实测几何”字样 |
| 3. “昙曜广场·莲花大道”合成标签 | 删除昙曜广场字样：冻结快照中唯一昙曜实体是 relation/19323809 昙曜五窟（16–20 窟点位），非广场，无独立证据的广场位置不标注；莲花大道保留，锚在 way/184229827 南段 |
| 4. 南侧空白偏大 | 评审页初始中心北偏 55m、图高 340→296；原生 geoFit 南缘裁至 40.1058，水系与崖线均在画面内 |
| 5. 不以断言通过宣称审美通过 | 遵从：本文只声称“清晰的地理候选”，不声称手绘成品视觉完成（见 §6 边界） |
| 6. 缩放平移后点 1/3/6 与音频章节绑定；明确原生接入是否完成 | 两个表面均测：评审页与原生近似均通过缩放+平移后点 1/3/6（绑定 stop-01/stop-03/stop-06-museum 与章节）；原生接入即本文 §3 |
| 追加：第9-13窟白底字横跨 2/3 编号 | 白底块已取消；QA 像素 + 矩形双重断言无覆盖 |
| 追加：第20窟标签离 5 号过远 | 移位站名一律带引线连回本盘；引线不穿任何编号圆（参数裁剪判定） |
| 地理补充：routeLegs[0] 末段与 routeLegs[1] 反向重合 | 已修：footway 与莲花大道共享节点 113.1227709,40.1100878 即为交点，leg1 止于交点；删去 18m 往返段与 19m join；routeLegs 现 3 段全部实测、全部实线（不再有按索引识别的虚线 join，两端渲染器均重新核对）；生成脚本新增断言：leg1 末点=leg2 首点=交点 |
| 地理补充：站1 note“实测点” | 改为“第1窟与第2窟OSM标注点之间，approximate”（`scripts/yungang-geo-extract-20260915.mjs` → `data/geo-source/yungang-geo-20260915.json`） |
| 地理补充：博物馆为建筑质心、路线止于东北侧步道 | 保持：路线末段止于博物馆建筑东北缘，note 保留“≠出口”，署名保留“非精确入口” |

## 3. 原生集成改动清单

数据与构建：

- `scripts/yungang-geo-extract-20260915.mjs` → `data/geo-source/yungang-geo-20260915.json`：路线折返修正 + 站1 note 措辞（§2）。
- `scripts/yungang-native-layout-20260915.mjs`（新建）：把渲染数据集投影进原生 960×680 画布约定（中心 (480,340)、0.625 单位/米、正北向上、kx=111320·cos(lat0)、ky=110574），写入 `data/route-layout.json` 的 yungang 条目（该文件不在冻结基线内；脚本自带校验：其余 95 条目字节不变）。条目含 `stopsXy(6)`、`introXy`、`geoFit{minX:27,minY:53,maxX:933,maxY:557.9}`、`features{green,water,waterLines,buildings,cliff,roads(74),routeLegs(3),caves(21),labels(7)}`。
- `scripts/build-miniprogram-data.mjs`：layout 输出仅在存在时透传 `introXy`/`geoFit` 两个新键；其余路线输出字节不变（重建后实测仅 yungang.json 变化）。
- `miniprogram-data/yungang.json`：仅顶层 `layout` 字段与冻结前快照不同（逐字段 deep-equal 验证，见 §5）。
- `miniprogram/miniprogram/data/routes.js`：构建脚本每次运行刷新 `generatedAt` 时间戳，已从 `temp/rebuild-backup-20260915/routes.js` 恢复冻结态字节，哈希与基线一致。

页面代码（`miniprogram/miniprogram/pages/route/index.js`，均挂在 opt-in 分支）：

- `geoLayout()`：仅当 `layout.stopsXy + layout.geoFit + layout.features` 同时存在才返回 layout —— 目前全库只有云冈满足。
- `mapTransform()`：geoFit 分支前置（bbox 适配，含与 toCanvas 一致的 y−170 移位）；下方原 stop 驱动路径逐行未动。
- `drawMap()`：geoFit 窗口宽高比决定画布高（375/390 下钳到 230 css px）。
- `renderMapCanvas()`：geoLayout 命中即转 `renderGeoLayoutMap()`；`drawGeoScene()` 画纸底渐变、绿地/水面/水线/建筑/道路、砂岩崖线+ uphill 短刻、指北针、100m 比例尺。
- `renderGeoLayoutMap()`：小圆盘（站 R=12 / 开场 R=9），屏幕空间挤开（最小间距 30px，任意缩放级别保持），移位盘带虚线引线回真实点；地名标签（十里河/灵岩寺湖/莲花大道常显；云冈堡与东/中/西窟群 mv.scale>1.15 才显示）；窟口小灰点 + 放大后窟号；`geoStationLabel()` 站名候选位搜索——不压任何圆盘、引线不穿任何圆盘（`segHitsRect()` 参数裁剪）。
- `onMapTap()` geo 分支（QA 发现的真缺陷并已修）：小圆盘屏幕间距约 30px，原有点击半径（开场 30 / 站 32，为大圆盘时代尺寸）互相覆盖——点 1 号会命中开场、点 3 号被 2 号抢走。geo 分支现按 `14/scale`（开场 `13/scale`）取半径并取最近盘；非 geo 路线仍走原逻辑（30/32、首个命中），逐行未动。
- `this.geoDebug`：仅实例属性，记录已画标签矩形与圆盘，供 QA 断言“无标签压盘”。
- `index.wxml` 第 11 行 map-hint 按 `mapGeoFit` 切换署名文案（其余路线文案不变）。

浏览器评审页（同一 URL `temp/qa/route-review-20260914-v03.html`，由 `temp/qa/gen-route-review-20260914-v03.mjs` 重新生成）：路线折返修正后 3 段全实线；其余为上一轮的标签/署名/裁南修复。

## 4. 测试证据（全部通过）

- `temp/qa/qa-native-geo-20260915-v01.mjs`（新建，报告 `native-geo-20260915-v01-qa-report.json`）：**75 断言 0 失败**，375×812 与 390×844 双视口。要点：geoFit 路径激活且非示意模式；6 编号盘 + 开场盘齐全且默认全在画面内；画布高 230；无标签矩形压盘、盘间最小间距 29.22px；图层像素证据（赭石路线/水面/崖线/绿地/米白纸底）；真实 CDP 鼠标点 1/3/6 → 选中正确站点并加载 `20260914-full-v02` 的 stop-01/stop-03/stop-06-museum，选中盘像素为朱砂填充、邻盘保持白底；点开场盘 → intro.mp3；章节起播落到实测 70.704s 且活动章节=70.704（走与平台一致的 pending-seek→canplay 路径）；双指 100→200px 放大 scale=2、单指拖动平移 ox/oy 正确；缩放+平移后点 1/3/6 仍命中正确站点（反向变换命中判定）；放大后次级窟群标签出现（10→17 个标签）；resetMapView 复位；同 URL 刷新后状态干净。**回退回归**：datong-city（有 stopsXy+features、无 geoFit）仍走旧真实地理路径（mapGeoFit=false、5 站+开场盘、点 1 站播音正常）；xuankong-temple（anchorOnly）仍走示意图路径（mapSchematic=true、无开场盘、点 1 站播音正常）。
- `temp/qa/qa-route-review-map-20260915-v02.mjs`（报告 `route-review-map-20260915-v02-qa-report.json`）：**113 断言 0 失败**。署名无“实测”、无昙曜广场、莲花大道在；默认无次级标签、缩放后出现；点 1/3/6（含缩放+平移后）绑定音频与章节；章节起播 70.704s；站点按钮→地图反向同步；刷新同 URL 正常。
- `temp/qa/qa-route-20260914-v03.mjs`：路线预览回归**全部通过**（文稿/章节/元信息不因 layout 变化受影响）。

截图（人工复审过）：原生近似 `native-approx-20260915-v01-{375x812,390x844}-{default,stop3,panzoom-stop3}.png` 及 `-fallback-{datong-city,xuankong-temple}.png`（375）；评审页 `route-review-map-20260915-v02-*.png`（10 张，含默认/三站点/缩放平移/刷新）。路线折返段（约 18m）在默认视图本就位于 5 号盘下方，折返修正前后默认截图像素一致；缩放视图确认无往返段、无虚线 join。

## 5. 哈希与冻结证据

- 101 文件基线：100/101 不变；唯一变化 `miniprogram-data/yungang.json`，逐字段验证除 `layout` 外全部 deep-equal 冻结前快照（`temp/qa/yungang-before-layout-20260915.json`），且 layout 形状合规（6 stopsXy + geoFit + cliff + routeLegs）。
- 音频 v02（字节不变，sha256）：intro c9f2426d…495a、stop-01 9f4186f6…01d81、stop-02 fc61c896…46df、stop-03 1d4fdc4d…d229、stop-04-009-013-caves 593f7418…ca61、stop-05 a63af984…f90f、stop-06-museum ac4e38c6…8770、manifest f272a1d9…b3923。
- 关键产物 sha256：yungang.json `c208f742a92f1714d58bc4d55ab50e6952d9d639ae6c06fb95f4eb9de60861b8`；route-layout.json `de3b66f9fe7c1a888dff2d9dafb20949a3c569c8aab1a94934aec3584ca8c54c`；geo-source json `0fd020bf2ff0bde4a1fd018043ed78fb4ade5df09d36a8abee9abbc0df422148`；pages/route/index.js `f2e1e491aeae51fcb2a2c07fa4e22f5c36f5212923331a6b3fb7fb32ddbfe1b5`；routes.js `4447377c239ef9b2d9c8a12e14e0b949f13d2d2efb7616e023dcf3175675befe`（= 基线）。

## 6. 验证边界（如实声明）与未做事项

- 原生验证是无头浏览器中的**代码级近似**：真实页面 JS（index.js）+ 真实 routes.js/yungang.json，经回环 dev server 加载，wx/Page/getApp 为桩、canvas 2d 为真。**不是微信渲染器**：wxml/wxss 未实际执行（hint 文案绑定只做了静态审查 + `mapGeoFit` 标志断言）；捏合/拖动经由页面自身 touch handler 调用，非系统级手势。**微信开发者工具与真机验证仍待做**，是交付前必经步骤。
- 评审页仍为候选可视化，非生产 UI。
- 审美（父代理条目 5）：当前为清晰地理候选，不自称手绘成品；崖线低饱和砂岩纹理与窟群带辨识可在不动定位与路线的前提下后续加强。
- 未做：无 git 提交、无发布、无可见窗口；非云冈路线的进一步地理核对未做（按指令不做额外地理研究）；昙曜广场位置无独立证据，维持不标注。
