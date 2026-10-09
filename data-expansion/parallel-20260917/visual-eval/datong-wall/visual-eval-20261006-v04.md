# visual-eval：datong-wall map-validation-20260922-v02 文档复核 + 主审20260923-v01/v02处置 v04

日期：2026-10-06。评估通道：visual-eval（独立地图/图片评估，只评不改）。
评估对象：`parallel-20260917/site-wall/datong-wall/map-source-20260922/map-validation-20260922-v02.md`（VE-WA-05 方位误述更正版文档）。
规则截止：narration-guidance-20260924-v15、narration-evaluator-20260924-v15（本轮按任务提示内嵌全文实读）；主审截止：datong-wall parent-review-20260923-v02。本意见供父代理审定，不构成正式验收。

## 一、输入与绑定 hash（sha256 前 16，本通道 2026-10-06 逐一复算）

| 文件 | hash 前16 |
|---|---|
| map-validation-20260922-v02.md（本轮评估对象） | 3976ea394e66a2b3 |
| map-validation-20260922-v01.md（diff 对照） | 87063b97048737d3（与 v03 单元绑定一致） |
| parent-review-20260923-v01.md（v13 正文复审，本轮实读全文） | d116c11f7cb15693 |
| parent-review-20260923-v02.md（八态地图与 visual-eval 补审，本轮实读全文） | a2b1368d398bd08c |
| render-capture-20260922.json（更正句数据复核） | 28b7225ff5e34624（与 v03 单元绑定一致） |

文档自报产物 11 项 hash 全部重算吻合：debug 四态 87aa6216…/3995f931…/8965b08c…/95d3a3a2…、page 四态 12222aad…/6ba5a3f1…/c4f9d67b…/a50448ce…、render-capture 28b7225f…、longrun route-layout-proposal-20260916.json 534aae2b…、datong-wall-geo-20260916.json 4a95e892…。八张截图本轮未逐张重看（v03 已目检且 hash 逐字节未变）；更正句涉及的数据经 capture JSON 字段级复核（见 §三）。

## 二、本轮实际覆盖与核验方式

- **v01↔v02 全量 diff**（43 行差异行）：逐条核对是否仅为文档自述的更正与登记。
- **capture JSON 字段级复核**：更正后的 §4 zoom 句与默认态句所引 nudge/坐标/间隙，逐字段对 render-capture-20260922.json 重算。
- **hash 表交叉核对**：§1 新增的 visual-eval v03 行（8e15e91945d342ca）与本通道 checkpoint 记录一致；文稿 v13 行（079345dbb6af9da9）与父代理 20260923-v01 审核输入所录 SHA256 全值一致。
- **主审 20260923-v01/v02 全文实读**：提取对本通道 findings 的处置与新 major（W-M001/W-M002）。

## 三、逐项核实

- **VE-WA-05 处置核验 → 建议 fixed_pending_parent**：
  - diff 证实 v02 变更仅为声明范围：标题版本号、状态段、§1 补两行输入（visual-eval v03、文稿 v13）及 v12 行注记、§2.5 新增更正登记、§4 标题与 zoom 条目更正、§5 表五行更新（含新增 VE-WA-05 行）、§7 补决策项 5、changelog v02 条目。无夹带几何、产物 hash 或结论变更。"其余内容与 v01 逐字相同"属实。
  - 更正句数据复核全部精确吻合（capture JSON）：
    - zoom 两态「东南角楼(区域)」nudge=[0,-20]（上移）✓；
    - 390-zoom：标签 x=262.1、w=73.4，中心 298.8，与 3 号盘心 x=298.8 完全对齐 ✓；375-zoom：中心 291.3 与该态盘心 291.3 对齐（"两 zoom 态同构"属实，文档所引 298.8 为 390 值）✓；
    - 标签底缘 y=122.2+12=134.2，盘心 y=148.2、r=12 → 盘顶 136.2，垂直间隙 2.0 CSS px ✓。
  - §4 默认态句所引三标签 nudge 同步复核：永泰门 [-34,0]（左移34px）、和阳门 [0,-20]（上移20px）、东南角楼(区域) [0,20]（下移20px），390/375 两态逐值吻合 ✓；四调试态 labelPlateCollisions=[]、labelLabelOverlaps=[] 与 v03 单元复算一致。
  - 文稿 v13 行"相对 v12 仅 5.1 两处定点修订"未由本通道独立复核（文本域，属 text-eval）；与父代理 20260923-v01 对 5.1 修订（W-P014 等）的描述相容，未见矛盾。

## 四、主审 20260923-v01/v02 对本通道 findings 的处置（本轮实读后登记）

- **VE-WA-01 → closed_by_parent**：主审 v02"有限关闭：debug 缩放标签不再覆盖 3 号盘"。
- **VE-WA-04 → closed_by_parent（有限）**：主审 v02"proposed 去掉下城字样，两宽均可读；current 仍旧标题，保留实际未接入状态"。routes.js 接入与接入后 L3 重截图仍待父代理安排，属既有决策项而非本 finding 复发。
- **VE-WA-02 → 维持 open**：主审 v02 明确"视觉 eval 对偏紧 2px 余量的保留合理"。
- **VE-WA-03 → 维持 open**：主审 v02"路线、雁塔位置、出口继续未核"。
- **父代理新 major（非本通道 finding，登记跟踪）**：
  - **W-M001**：debug 图"东南角楼(区域)"3 号点落位与底图护城河/墙线转向北方的角（更东处）不自洽；须核真实角楼/城墙/护城河拓扑，haversine 只能验证算术不能验证选点。
  - **W-M002**：page-proposed 仍是 5 圆点+红箭头纯示意，不符用户地形地图需求；debug 只显示 1/3/5 缺 2/4，不能代替完整导览图。
  - 主审 v02 明确"**其底图/锚点地理有效性判断不获认可，须重新核查**"。本通道登记：v01/v03 单元中对锚点几何对应关系的接受层级（仅 haversine 算术吻合）被主审该句覆盖；site-wall 拓扑重核产物落盘前，本评估不再为 3 号盘锚点的地理有效性背书；v02 文档 §4"门通道虚线落位合理"等地理合理性措辞同样早于 W-M001，应在重核时一并 revisit。重核产物按新 hash 评估。

## 五、发现状态汇总

| ID | 状态 | 依据 |
|---|---|---|
| VE-WA-01 | closed_by_parent（20260923-v02 有限关闭） | 主审原文 |
| VE-WA-02 | open | 主审认可保留；L4 前不得表述为通过 |
| VE-WA-03 | open（info） | 和阳门隧道中点锚对应未核；本轮无"合理"判断回潮 |
| VE-WA-04 | closed_by_parent（20260923-v02 有限关闭） | 主审原文；接入待决策 |
| VE-WA-05 | fixed_pending_parent | 本轮 diff+capture 字段级复核更正属实精确 |
| W-M001/W-M002 | 父代理 major，open | site-wall 待拓扑重核与完整导览图 |
| route_unverified | open | 不变 |
| L4 微信/真机 | 未验证 | 不变 |

## 六、keep

- v02 文档修订边界干净：单一更正目的、diff 可机器核对、旧版保留不覆盖、产物零变化声明经 11 项 hash 重算属实。
- 更正句给出可复核的数据定位（nudge 值、盘心 x、间隙像素），与本通道独立测量逐值一致——这是 finding 处置应有的取证方式。

## 七、结论

map-validation-20260922-v02 的 VE-WA-05 更正经全量 diff 与 capture JSON 字段级复核**属实且精确**，无夹带变更；建议 VE-WA-05 fixed_pending_parent。主审 20260923-v01/v02 已实读并登记处置：VE-WA-01/04 转 closed_by_parent（有限），VE-WA-02/03 维持 open；父代理 major W-M001/W-M002 要求 site-wall 重核东南角楼拓扑并补齐完整导览图，本通道此前对锚点地理有效性的接受按主审口径撤回，待重核产物按新 hash 再评。仅意见，待父代理审定。
