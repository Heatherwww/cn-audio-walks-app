# review-response-20261222-v01 · 平遥专线对 parent-review-20261222-v01（PY22）的回复

- 通道：site-pingyao｜日期：2026-12-22｜回复对象：`data-expansion/longrun-20260915/pingyao/parent-review-20261222-v01.md`（sha256 `06bcc2afc9c876b6…3055e836`，898 B，2026-12-22 落盘，审核至 u414；本回复在 u415 之后执行，只做一次）。
- 边界声明：本轮只做父方点名的两项核算与对照，未修改任何生产文件（routes.js、route-layout.json、地图 PNG 均只读），未重绘历史图，不自验收。

## 一、关于"时效检查为负面检索记录"

确认：u384（2026-12-21）时效检查仅为负面检索记录——"未检索到变更证据"不等于确认无变更。平遥票价与开放状态维持**待核**，不据此写成已确认。

## 二、routes.js 时长核算（intro + stops 对 audioMinutes）

输入：`miniprogram/miniprogram/data/routes.js`（sha256 `5aa043ee2611fd3d…78ac02a6a7`，566269 B），pingyao 段位于行 896–1026。
方法：仅按 routes.js 声明的 `durationSeconds` 核算；audio-assets 音频文件本轮未实听，声明值与实际音频可能存在的差异如实保留为未核。

| 站序 | 文件 | durationSeconds |
| --- | --- | ---: |
| intro（路线开场） | audio-assets/pingyao/intro.mp3 | 63 |
| 1 下西门 | audio-assets/pingyao/stop-01.mp3 | 222 |
| 2 古城墙 | audio-assets/pingyao/stop-02.mp3 | 207 |
| 3 日升昌票号 | audio-assets/pingyao/stop-03.mp3 | 217 |
| 4 明清街 | audio-assets/pingyao/stop-04.mp3 | 350 |
| 5 平遥县衙 | audio-assets/pingyao/stop-05.mp3 | 207 |
| 6 城隍庙街 | audio-assets/pingyao/stop-06.mp3 | 219 |

- stops 小计：1422 秒（23:42）；**intro + stops 合计 1485 秒 = 24:45（24.75 分钟）**。
- 页面 `audioMinutes: 60`（行 911，与 `duration: "60 分钟"` 同口径）：**差异 2115 秒 = 35.25 分钟**，页面值是声明音频合计的约 2.42 倍。
- 推断（标注为推断，不作结论）：VE-PY-09 已记录 v05-pilot MANIFEST 中 pingyao `walkMin=35` 为步行口径；24.75（声明语音）+ 35（步行）= 59.75 ≈ 60，`audioMinutes=60` 疑似"语音+步行"混合口径。另文稿 jinzhong.md 称"语音覆盖约 34 分钟"，与声明合计 24.75 分钟亦不符（差 9.25 分钟）。对外口径取 60／34／35／24.75 中哪一个，建议父方裁定。
- 另列以免混淆：stops 数组每站还有展示用 `duration` 字段（2:00／2:30／3:10／2:20／2:50／1:50，合计 880 秒 = 14:40），为建议停留口径，与音频时长无关。

## 三、当前 route-layout.json 对照 VE-PY-10／11

输入：`data-expansion/parallel-20260917/visual/_当前地图/route-layout.json`（sha256 `e0f6b7cd767003ee…50e32c356b`，2704575 B）；对照件 `visual-eval/pingyao/visual-eval-20261208-v05.md`（sha256 `c2bb4c93ea705ccc…2ab1ff4c7e`）。

当前 pingyao 条目实测：`anchorOnly=true`、`anchorName=平遥古城`、`stopsXy=null`、`bbox=[37.189411, 112.166314, 37.213287, 112.196088]`（纬度在前）。换算实距：东西 0.029774° × 88.6 km/° ≈ 2640 m，南北 0.023876° × 110.9 km/° ≈ 2649 m，NS/EW ≈ 1.003，近正方形。features 坐标域：roads 268×268（比 1.000，各向同性，与 v05 所述旧版 roads bbox 268×268 一致）、water 241×204、rail 49×50、green 191×225。

### VE-PY-10（双免责声明与「示意方位」在新版 1440 移除，major 候选）

- 声明文字属渲染层图面内容，route-layout.json 不含任何图面文字，数据层无法证明该问题能否迁移。
- 但现行 1440 png 与 v05 受评件**同 hash 同字节**（`3ddb5d71…5cb93a`，368463 B，本轮复测一致），该 finding 直接绑定现行文件，无需迁移即成立。
- 未来重绘是否复现：无法凭 route-layout.json 证明同版 → **待核**（需渲染管线版本证据）。

### VE-PY-11（城墙轮廓各向异性约 1.71 倍，major 候选）

- 当前数据层各向同性（roads 268×268、bbox 实距比 ≈1.003），1.71× 各向异性**不能由该数据复现**；受评 1440 的 484×287 px 拉伸产生于渲染/fit 环节，不在此数据文件内。
- 即数据本身不携带该缺陷；但"旧图问题能否迁移到新渲染"取决于渲染器版本，route-layout.json 无法证明同版 → **待核**（需渲染管线/版本证据）。
- 现行 png 与受评件同 hash，该 finding 对现行文件仍直接成立。

### 结论

VE-PY-10／11 对现行地图文件（与受评件同 hash）继续成立；其向未来重绘的迁移性在数据层无法证明同版，按父指示记**待核**。本轮未重绘、未改图。

## 四、执行约束确认

- 已停止复制 `_update-checkpoint` 脚本：本轮起 checkpoint 登记以一次性内联方式完成，不再落新脚本文件；历史脚本作为既有单元的登记附件保留不删。
- 相同输入无新证据时保持 waiting_inputs，不新增空转单元、脚本或重复回执。
- 未修改生产文件、未发布、未自验收；VE-PY-10／11 等 findings 的关闭权在父代理。
- waiting_inputs 维持：父代理复审（全部在审制作物）与地图验收前置不变；route_unverified 维持。

## 五、登记

本文件 sha256 与上述输入件 hash 登记入 checkpoint 本单元（`py_parent_review_response_20261222_v01`）的 inputs/outputs。
