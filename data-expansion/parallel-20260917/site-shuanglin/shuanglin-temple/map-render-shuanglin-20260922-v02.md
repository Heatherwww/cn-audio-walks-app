# 双林寺彩塑线：地图成图证据包 v02（VE-SL-04 图例措辞处置）

- route_id：shuanglin-temple
- 版本：map-render-shuanglin-20260922-v02（增量单元，v01 全文与四图保留不动）
- 制作：K3 site-shuanglin 专线，2026-09-22
- 触发：visual-eval 独立评估 `parallel-20260917/visual-eval/shuanglin-temple/visual-eval-20260922-v02.md` 新增 VE-SL-04（info）：图例第 4 行「停车场/公交站（现状未核实）」把验证状态写进了面向用户的图例，建议改为用户口径（如「停车场与公交站以现场为准」）。
- 路线状态不变：**route_unverified 保持**；小程序真实容器未验证的声明不变。

## 1. 变更内容（唯一改动）

`map-preview/map.html` 图例第 4 行：

- 旧（v01，sha256 8ed8b03d3315a522…）：`停车场/公交站（现状未核实）`
- 新（v02，sha256 cdad0cbded815b87590f6d7fbbc5acd0606fa0bf85e0f1d87d5dce576b3cbaf4）：`停车场与公交站（以现场为准）`

理由：采用评估建议的用户口径；与底部用户可见声明「开放与出口以现场标识为准」一致；验证状态仍保留在审核区（本文件与 map-data v01 §4），未从证据链删除。其余图例行、标记、数据（osm-data.js / osm-base-20260922.json）均未改动，几何与距离断言沿用 v01，未重新声明。

## 2. 重新成图与目检（P021–P024 同法）

截图方式与 v01 相同：Edge `--headless=new --mute-audio --hide-scrollbars`，一次性专用 profile（用后已删），后台无可见 GUI；固定逻辑画布 1:1。本轮新发现：Edge `--screenshot` 在本环境不接受相对路径（静默不写盘），改用绝对路径后成功——记为环境备注，不影响渲染结果。

| 文件 | 视口 | sha256 | 目检结论 |
| --- | --- | --- | --- |
| shot-390-overview-v02.png | 390×844 | 1fc50cc0c5bf68e5edb553bbe8ea26da761d11230e524f249bf88f562968896d | 图例第 4 行新文案完整在框内不溢出；公交站/停车场/大门 0 号/寺名/双林寺路路名/指北针/比例尺 100 米/底部双行声明逐项可见，无压叠无裁切 |
| shot-390-temple-v02.png | 390×844 | f67a854cac86ab23cafee201c2efef56c285ad22bee667a4855d6f45a4998406 | S1–S5 编号与章节标签全部可见互不碰撞；S3 选中蓝圈清晰；图例新行未遮任何标记；比例尺 20 米 |
| shot-375-overview-v02.png | 375×812 | ffdbc994dfa74b31b08b33d77a2336a6bd25ff1ee66d765b3566ad0709449b43 | 窄视口下图例新行与全部标签无裁切，其余同 390-overview |
| shot-375-temple-v02.png | 375×812 | 4c3b1b5d1b91a38ca0883bd0201ed955efbffe0debf35668563cbe445218e3ae | 后院标签左置完整，其余同 390-temple |

新文案 14 字与旧文案等长，图例框宽 250px 未变，目检确认无溢出。四图均真实字形、运行中页面、固定逻辑画布截图；本机 Edge 视口怪癖的诊断结论沿用 v01 §1。

## 3. 规则与评估对照

- VE-SL-04 → 已按建议处置，fixed_pending_review（待 visual-eval 按新 hash 复评、父代理审定）。
- VE-SL-01 / VE-SL-02 维持落实：本轮未新增任何参考点或连线（唯一改动为图例文字）。
- VE-SL-03 维持 open：本单元不含新的 Overpass 重查；数据文件未变。
- P021–P024：检查项与 v01 §3/§4 相同，本轮四图逐项复核通过；地图几何未变，v01 的 4/4 复算吻合结论不受文字改动影响。

## 4. 维持项（不变）

route_unverified；微信 L4 未验证；小程序 250px 真实容器四态截图未做；入口/公交现役/停车场开放仍「现状未核实」（图上用户口径为「以现场为准/以现场标识为准」，审核区保留未核实状态）。本证据包未经父代理审定，本通道不自称验收通过。

## 5. 文件清单（map-preview/ 下）

- v02 交付：map.html（新 hash）、shot-390-overview-v02.png、shot-390-temple-v02.png、shot-375-overview-v02.png、shot-375-temple-v02.png
- v01 保留：shot-390-overview.png、shot-390-temple.png、shot-375-overview.png、shot-375-temple.png（旧 hash 对应修改前 map.html，历史对应关系以 v01 文档与 visual-eval v02 §一为准）
- 数据未变：osm-base-20260922.json、osm-data.js；调试图 diag-390.png / diag-old.png / diag2.png 保留
