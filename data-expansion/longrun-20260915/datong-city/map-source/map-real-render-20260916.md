# datong-city 地图 · 真实渲染证据（2026-09-16）

状态：awaiting_parent_review。本文件是 parent-review-20260916-v06（P024）的整改交付：用**真实字形、真实容器尺寸、运行中的页面代码**产出地图成图证据，取代此前离线移植光栅器的方块字图（保留为几何调试证据，不作验收依据）。

## 1. 证据层级（如实声明）

本证据 = `miniprogram/miniprogram/pages/route/index.js` **逐字未改**在桌面 Chromium（headless Edge）中执行，真实系统中文字形 + 真实 `ctx.measureText` + 真实画布 CSS 尺寸（390/375×250，dpr=3 位图，截图 dsf=2）。

本证据 **不是** 微信小程序运行时：微信开发者工具未运行，且本任务禁止新开 GUI / 干扰用户桌面。模拟器/真机层（L4）**未验证**，遗留 pending；不得以本证据宣称小程序已验证。本证据也不覆盖触控、性能与真机字体差异。

## 2. 方法（可复算）

1. `node real-render-harness-20260916.mjs`：读取共享文件（只读）——index.js 全文、routes.js 现行 datong-city（5 站）、我的 `route-layout-proposal-20260916.json`——生成自包含 `real-render-20260916/harness.html`（77.4KB）。harness 在浏览器内以 `new Function` 执行页面模块，捕获 Page 配置，按 drawMap() 尾部同一规则建画布（cssH=clamp(cssW×aspect,230,250)，aspect 取自 layout.geoFit，dpr=3），设置与页面一致的 data 字段（stopIndex、mapZoomed、mapGeoFit 等），zoom 态按页面 pointAt/toCanvas 计算 mapView，然后调页面自己的 `renderMapCanvas()`。页面自报 `window.__qa`（geoDebug=真实 measureText 标签矩形+圆盘、stopPoints、mapView）。
2. `node real-render-shot-20260916.mjs`：CDP 驱动 headless Edge（`--mute-audio`，临时 profile 在输出目录内，无 GUI 窗口），对 4 状态分别 setDeviceMetricsOverride（mobile 仿真）→ 导航 → 等待 `__qaReady` → `document.fonts.ready` → 取 __qa → 截图。机制同仓库既有 qa-screenshot.mjs。
3. 修正记录：首轮 harness.html 缺 `<meta name="viewport">`，移动仿真回退到 980px 布局视口导致整图被压缩至左上约 40%；已在生成器修复并重拍，首轮 4 图作废删除，不混入证据。

## 3. 状态与产物

| 状态 | 视口/画布 | 场景 | PNG sha256（前 16 位） |
|---|---|---|---|
| real-390-default | 390×250 | 开机初始态，第 1 站（华严寺山门）选中带环 | d0e9465ec9ebccb0 |
| real-375-default | 375×250 | 同上，iPhone X/11Pro/12mini 宽 | a5530c9ce7f0e7dd |
| real-390-zoom2-sel2 | 390×250 | mapView scale=2 聚焦华严寺建筑群，第 2 站（大雄宝殿）选中 | f66dff56540f8fc6 |
| real-375-zoom2-sel2 | 375×250 | 同上 | 3026fb347a84c8b9 |

每状态另有同名 .json（页面自报 __qa 全量），汇总 `real-render-capture-20260916.json`，全部 hash 见 `sha256-20260916.txt`。

## 4. 机器复核结果（页面自报真实几何）

- 默认态：6 圆盘（开场+5 站）、9 标签（6 站名+永泰街/鼓楼/钟楼——页面既有弃放逻辑丢弃其余 6 个地点标签，站名优先）；zoom 态：6 盘、6 标签（可视 4 站名+钟楼/下寺坡街 zoomOnly 出现）。
- 4 状态逐一计算：标签↔标签、标签↔圆盘（含选中环外沿）、标签/圆盘越界——**全部 0 冲突**。
- geoDebug（CSS px）与 PNG 像素（dsf=2，像素=CSS×2）抽核全部 9 标签+6 圆盘：误差 ≤2px，一致。

## 5. 逐张目检记录（我已实际查看 4 张 PNG）

- 中文字形真实可读：大雄宝殿、华严寺山门、薄伽教藏殿、开场、起、九龙壁外侧、善化寺、永泰街、鼓楼、钟楼（默认态）；zoom 态另见下寺坡街。编号 1–5 清晰，第 1/2 站选中环清晰。
- 指北针（N，正北朝上）与 100m 比例尺在两视口均可读、不压内容（P023 部分项：方向+比例尺在场）。
- 路线表达：起 标记在开场旁；九龙壁端去程/回返共用和阳街街段呈平行双线可见；leg2 终点与 leg3 起点之间为未核实缺段，**如实留白未画假连接**；善化寺端红线止于 5 号盘边缘。
- 右下角永泰门瓮城线划为底图浅灰绿要素（非路线红色），与红线可区分；南部水系/绿地衬底正常。
- zoom2 态：华严寺建筑 footprints 与寺内两段步行节清楚，选中 2 号盘（大雄宝殿）带环，标签不压盘。

## 6. 页面层既有缺口（共享页面代码，隔离范围外，交父代理决策）

1. 路线无方向箭头：先后顺序仅靠站点编号与 起 标记表达（P022 方向表达的部分缺口）。
2. 无图例层：红线/圆盘/双线缺图例说明（P023 图例缺失；方向与比例尺已有）。
3. 鼓楼、永泰街标签压红线（有光晕，可读）；选中站深槽位引线穿选中环外沿约 3.5px（页面既有细节）。
4. features.plazas 数据存在但页面渲染器无 plaza 图层（grep 证实），渲染与页面一致不画广场面。
5. 默认态 6 个次要地点标签被页面既有弃放逻辑丢弃（站名优先），放大后出现——页面设计行为，非本版新引入。

## 7. 复算命令

```
cd data-expansion/longrun-20260915/datong-city/map-source
node real-render-harness-20260916.mjs   # 生成 harness.html
node real-render-shot-20260916.mjs      # 重拍 4 状态 PNG+JSON
```

依赖：Edge（C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe）、Node ≥18（fetch/WebSocket）。全程静音、无 GUI 窗口、后台执行。
