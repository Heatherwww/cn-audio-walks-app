# 晋祠地图资料包 v02 勘误对账：visual-eval 独立复核 v03

- 日期：2026-09-22
- 通道：visual-eval（独立评估，只评不改；本意见待父代理审定，不自称正式验收）
- 单元性质：数据层勘误对账（未成图；不重新评分整包，只核对 v02 相对 v01 的变更与 VE-JC-01..05 处置）
- 依据规则：narration-guidance/evaluator 20260917-v11（交付完整性、来源硬门槛、同 hash 不重复打分、补审允许）；jinci parent-review v01/v02（JC-P001..P008，本轮无新版主审）

## 0. 输入与 hash 绑定

| 输入 | sha256 | 说明 |
| --- | --- | --- |
| site-jinci/jinci/map-data-jinci-20260922-v02.md | ddc137093c392a20c1ac96d0138fdd30ecae605aa9914fe32e33436aa02f4000 | 本轮实评对象 |
| site-jinci/jinci/jinci-geo-20260922-v02.json | 142ac8e7266ab2f9d6fcc63b32777a49eda5ba67b56d08c96c9841eee2338301 | 本轮实评对象 |
| 对照 v01 md | 538293a8a5aea1535aa8c95a0d865199c79d97e1f20ac5f5bc1034c9c6a3f307 | v01 已评（visual-eval-20260922-v01） |
| 对照 v01 json | 5bd000186c3525459454ae53c2b33816932f6e37b4573ce6703cd19f71b30a05 | 同上 |
| overpass-named.json | c55337f9741ef4622beb7676b5a48d3065122911f189c624c0789b3618509c56 | 复算用快照，hash 与 v01 评估绑定一致 |
| named-decoded.txt | 7aaa20773c6764104f56d5d34438c0ac62599a45423c0f7a8a359f442e591c0c | 复算用，与 v01 绑定一致 |

注意：本通道 checkpoint 于 16:23 登记 v02 md 前 16=3ab40a45…，实际当前文件为 ddc13709…（mtime 16:25），即登记后两分钟内又改过一版。本轮按当前字节评估；3ab40a45 版未评、已不存在于磁盘。

## 1. 变更范围界定（v01↔v02 全量 diff）

md 全量 diff 仅 5 处：标题/版本行；§1 表命名要素 88→87 并注明 VE-JC-01 根因与 VE-JC-04 查询参数未留痕；§2 晋祠 heritage 区补「bbox 中心」口径+nominatim 对照+尺寸改 537×435；§2 晋祠公园补「bbox 中心」口径+626.5 m 复算注记；新增 §11 勘误与评估记录表。其余字节不变。

json 递归 diff 共 6 处，全部为新增标注/版本字段，无任何坐标、锚点、几何、距离数值改动：
1. `version`：20260922-v01 → jinci-geo-20260922-v02
2. `areaGeometries/jinciHeritageRelation/centerKind` = "bbox_center"（新增）
3. `areaGeometries/jinciParkRelation/centerKind` = "bbox_center"（新增）
4. `areaGeometries/centerKindNote`（VE-JC-02 说明，新增）
5. `areaGeometries/heritageBBoxSizeMeters` = {ns:537.0, ew:434.8, note}（VE-JC-03，新增）
6. `errataFromVisualEval` 块（新增；geometryChanged=false、status=fixed_pending_review、evalSha256=3cdb7577…与本通道 v01 输出 hash 逐位一致）

「几何与全部锚点不变」声明：**独立核实成立**。

## 2. VE-JC-01..05 逐条对账（全部独立复算，非引用自报）

| Finding | v02 处置 | 本通道独立复核 | 结论 |
| --- | --- | --- | --- |
| VE-JC-01（88→87） | §1 改 87 并注明表头根因 | overpass-named.json elements=87 且 87/87 全含 name；named-decoded.txt 精确 88 行 = 1 行 timestamp 头（2026-09-22T02:48:59Z）+ 87 要素行（无尾换行，wc -l 显示 87 易误读）；根因诊断与修复均属实 | fixed_pending_parent |
| VE-JC-02（bbox 中心口径） | §2 两处标注 + json centerKind | 复算 bbox 中值与包用「中心」逐位吻合（v01 已核）；nominatim 中心 37.7081513,112.4351337 与 bbox 中心偏移 haversine=12.1 m，与「偏约 12 m」吻合 | fixed_pending_parent |
| VE-JC-03（530×420→537×435） | §2 与 json heritageBBoxSizeMeters | 独立 haversine：南北 537.0 m、东西 434.8 m，与 v02 所写 537.0×434.8 逐位一致；「东西向低估约 15 m」（434.8-420=14.8）属实 | fixed_pending_parent |
| VE-JC-04（500 m 查询圆心未留痕） | §1 注明缺口、下轮重拉记录 | 声明性处置，无可复算对象；geo-20260922/ 快照目录内确无查询参数文件（v01 已核），如实登记缺口合规 | fixed_pending_parent |
| VE-JC-05（overpass 406 外部未核） | 维持，注明评估方侧网络限制 | 本通道环境 2026-09-22 复测 overpass GET/POST 仍 406；v02 措辞未把 406 当作数据问题，表述准确 | open（外部未核维持） |

两 relation 中心距复算 626.5 m，与 v02「626.5 m 复算吻合」一致。

## 3. 硬门槛与结论

- route_unverified：维持（数据层，路线可执行性未现场核实，不因此单元改变）。
- 真实容器渲染（375/390 页面级、微信小程序 250 px、L4）：本单元无图，维持未验证。
- 无新事实断言进入正文区域（§11 为勘误记录，不进入用户稿）；未发现 v08 禁止的「删掉旧错误后补无据新动作」。
- 决策：**数据层 v02 勘误吸收属实、完整、无夹带**；VE-JC-01..04 建议 fixed_pending_parent（关闭权在父代理）。v02 数据包继续可作为成图输入；成图提案 v01（map-20260922/，hash 34d8260f…）所依据几何未变，本通道 v02 成图评估（VE-JC-06..10）不受本轮勘误影响，仍待文档补记与父代理 K1 定夺。

## 4. 外部未核项（维持）

- VE-JC-05：overpass 对外重查（way 1324672837 等）待有网环境；nominatim relation 18173329 已于 v01 轮实时复核一致。
- 公园与收费区边界未核实（v01 已登记，v02 未改动，正确）。

## 5. 边界声明

本轮仅写本文件与 visual-eval 通道 checkpoint/activity；被评数据、site-jinci 目录、共享源码均未改动；未发布/提交/推送；未开 GUI。
