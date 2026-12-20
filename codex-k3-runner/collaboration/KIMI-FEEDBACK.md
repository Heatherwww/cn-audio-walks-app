# Kimi 交付与疑问（按任务编号追加）

## G01（2026-12-19 Kimi，范围：武威/张掖/嘉峪关 7 条路线，仅核查 miniprogram-data 源文件）

1. 地图数据整体缺位（7/7 路线）。证据：所有 stop 的字段仅为 script/notes/anchor/image/imageCredit/illustration/segments，无任何坐标字段；route 级 "layout": null；image 与 illustration 全部为空字符串。影响：wuwei-museum、wuwei-wenmiao 等开场白明确说「点地图上的 1 号点开始」「地图上的每个编号点都能直接点开听」，但没有点位几何数据地图无法渲染编号点，文案承诺的功能不存在。建议：补齐点位坐标或先改文案，发布前确认小程序地图层实际有数据可画。
2. 张掖丹霞「约 4 公里」易误导步行。证据：zhangye-danxia intro 写「整条路线大约 4 公里」，与其他步行线同一话术；但正文各站间移动全部为「乘景区车」「上车去云海台/锦绣台」，4 公里实际是区间车行距离。丹霞景区观景台之间不允许也不适合步行穿越。影响：用户可能按步行线预期徒步 4 公里。建议：intro 明确「乘景区区间车，观景台间不步行」，或把里程改为步行段实际长度。
3. 武威博物馆「约 1.5 公里」与「天梯山」表述有音频误导风险。证据：wuwei-museum intro「这条线约 1.5 公里，从博物馆序厅走到天梯山文物展厅」——5 站室内馆线 1.5 公里明显虚高；且「天梯山文物展厅」在纯音频场景下易被听成「天梯山石窟」（实地距市区约 50 公里）。影响：时间预期与目的地理解偏差。建议：里程按馆内实际动线改写，展厅名读全称「天梯山石窟搬迁文物展厅」。

未决：7 条路线 stop 音频时长总和与 intro 宣称的「语音覆盖约 20–21 分钟」未逐条核算（受 5 次工具限制）；未发现占位文本（无 TODO/占位符）与乱码。

## G02（2026-12-19 Kimi，范围：复核 G01 地图分歧 + app.js playAudioAsset 与 pages/route/index.js 缺音频处理漏项；仅读代码片段，未运行构建）

1. 地图分歧复核：REVIEW-LOG 驳回成立，G01「地图无法渲染」结论不适用于构建产物。证据：用 node 直接加载 miniprogram/miniprogram/data/routes.js（构建产物，generatedAt 2026-12-18，由 scripts/build-miniprogram-data.mjs 生成），7 条甘肃路线（jiayuguan-fort、jiayuguan-steel、wuwei-wenmiao、wuwei-museum、zhangye-giant-buddha、zhangye-danxia、zhangye-drum-tower）全部 5/5 站含 xy，missingIdx 均为 []；pages/route/index.js pointAt（行 201-202）在 layout 缺省时回退 stops[index].xy，且有 mapSchematic 标志（行 35）。分歧根因：G01 只查了 miniprogram-data 源文件（确实无坐标），构建脚本在产物里补了 xy。开场白「点地图编号点」功能因此有点位数据支撑。保留一条：7/7 路线 layout 仍为 null，xy 是构建期生成的示意点位，按 PROJECT-CONTEXT「区分示意图与实测导航」，发布前应确认 UI 对示意图有明示（mapSchematic 的实际渲染未逐行核验，见未决）。

2. app.js playAudioAsset 缺音频处理：主链完整，两处漏项。无 asset.src 时返回 false，speakCurrentStop（行 13289-13296）与 speakRouteIntro（行 13357-13366）均回退 speechSynthesis；加载失败 handleFailure（行 13255-13266）先轮换镜像再 options.fallback，覆盖到位。漏项 A（低）：行 13240 `state.progress = pausedSeconds / state.playDurationSeconds * 100`，playDurationSeconds 取 asset.durationSeconds || options.durationSeconds，两者皆缺时除 undefined 得 NaN，进度条显示异常；仅恢复播放 intro 场景触发。漏项 B（中）：只监听 error/ended，无 stalled 或超时兜底，网络挂起但不触发 error 时状态停在 isPlaying=true 且无声无提示；小程序端同样只有 onError（index.js 行 1054），属两端共性问题。

3. 小程序 pages/route/index.js 缺音频处理：提示到位，一处漏项。playAsset 对无 asset 的分支（行 1096-1103）停播并提示「本段暂无音频，请阅读讲解稿」，togglePlay 无 asset 也走该分支（行 1147）；onNarrationError 轮换 CDN 后 toast 并置 audioError（行 1067-1073），处理完整。漏项 C（中）：playAsset(null) 同时 setData({tourMode:false})（行 1100）——tour 连播途中遇到无音频站点会静默终止整条 tour，而非跳过该站续播下一站；nextStop 只在 ended 后触发（行 1190 起），缺音频站永远不会 ended。甘肃 18 线音频补齐期间，tour 模式会在缺口站无声中断且无「已跳过」提示。建议：tour 模式下遇缺音频站自动 selectStopAndPlay 下一站并 toast 说明，或保留现状但在 UI 明示 tour 已结束。

未决：mapSchematic 的 UI 呈现（是否有「示意图」标注）未逐行核验；xy 数值合理性（真实相对位置还是均匀排布）未抽样核对；行号基于 grep/sed 片段，未读完整大文件、未运行构建（遵守任务边界）。

## G03（2026-12-19 Kimi，范围：新增 scripts/mini-playback.test.mjs 并运行，验证 pages/route/index.js 播放修复；未改业务文件）

1. 交付：scripts/mini-playback.test.mjs（新文件，此前不存在）。用 node:test + assert/strict + vm 加载 miniprogram/miniprogram/pages/route/index.js 真实代码，模拟 wx（createInnerAudioContext/createSelectorQuery/request/showToast 等）、Page、getApp（双镜像 cdnBases + rotateCdn）和手工计时器（测试自行 fire，不依赖真实时间）；require("../../data/routes.js") 用合成路线（stop 0 有音频、stop 1 无音频）替代，详情请求挂起不回调。不联网。

2. 运行结果：`node --test scripts/mini-playback.test.mjs`（项目根目录，node v24.14.1）——5 个测试全部通过，0 失败，duration 约 246ms。

3. 覆盖与结论：
   - 缺音频停止并提示（通过）：selectStopAndPlay 到无音频站，narration.stop 被调用，playing=false，audioError=「本段暂无音频，请阅读讲解稿」，进度归零；tour 模式下 audioError=「本段暂无音频，整线播放已停止，请阅读讲解稿」且 tourMode 置 false——印证 REVIEW-LOG「整线缺段时明确提示停止，避免自动跳过」已在小程序端落实（G02 漏项 C 已修）。
   - 20 秒超时触发镜像轮换（通过）：playAsset 后挂起 20000ms 看门狗；fire 后 stop 当前源并走 onNarrationError({errMsg:"加载超时"})，cdnIndex 0→1、narration.src 切到镜像 1、重新 play 并重挂看门狗；再次 fire（镜像用尽）后 playing=false、audioError=「音频加载失败，请点击播放重试」、toast 含「音频加载失败」。
   - 正常进度重置超时（通过）：onTimeUpdate 使 currentTime 0→3 时 onTick 调 watchNarration，旧看门狗被 clearTimeout（已清除的旧定时器无法再触发）、挂起新看门狗；currentTime 不变时 onTick 早退、不重挂。
   - 卸载清理（通过）：onUnload 清空看门狗与 detailRetryTimer（pending 归零），narration 与 music 两个上下文各 destroy 一次。

未决：测试只覆盖播放状态机与定时器行为，canvas 地图绘制（createSelectorQuery 返回空节点使 drawMap 早退）与 wx.request 成功路径未驱动；镜像轮换后 canplay/seek 的 pendingSeekSec 链路未纳入本轮用例。

## M01（2026-12-20 Kimi，范围：甘肃三条地图样板，仅写 data-expansion/maps-gansu-20261220-v01/pilot/ 与本文件）

1. 交付：data-expansion/maps-gansu-20261220-v01/pilot/route-layout/route-layout.json（顶层以路线 id 为键，三项均 schematic:true、navigationVerified:false，5 个示意点+5 短标签+4 段 legModes+中文提示，画布 960x680）与同目录 evidence.md（证据与限制）、route-layout/geo.json（景区级锚点）。站名与 location 用 node 读取 miniprogram/miniprogram/data/routes.js 原序核对（每条 5 站）。示意点约束经脚本校验：x∈[150,810]、y∈[150,530]、两两最小间距 176.9–188.7（>120），三条全部通过。
2. 按 DW v05 未交付站点级几何：三条路线均无站点级可核实坐标与投影证据，route-layout.json 不含 stopsXy/geoFit/features，不绘未经核实的路网。示意不虚构方位：关城仅表达「多道门依次穿行」的动线顺序、丹霞仅表达「乘车串联四台」（legModes 全 shuttle）、博物馆不含楼层（legModes 全 indoor）。
3. 联网取得的带出处坐标（仅景区级，存 geo.json，scope:site-anchor-only 并附警告）：嘉峪关关城 OSM way/98947100 中心 98.2178152,39.8021741；七彩丹霞游客服务中心 OSM way/689640085 中心 100.0617058,38.9712611（均 WGS84、ODbL，查询日 2026-12-20）。武威市博物馆 Nominatim 中文查询无匹配，记 null。
4. 影响：route-layout.json 可直接作为三条样板的兜底示意图数据；geo.json 仅供后续对齐参考，不可用于站点导航渲染。
5. 建议：后续批次沿用本结构；丹霞/关城若要升级实测图，优先用 Overpass 拉取 way/98947100 内部 gate 节点与景区官方导览图核对；武威博物馆坐标需换英文/拼音或 Overpass 重查。

未决：四条丹霞观景台的独立坐标未取（Nominatim 无结果，未再查 Overpass，受时间盒限制）；routes.js 既有构建期 xy 与本示意点数值不同，属预期（本文件独立落盘，未改生产数据）。

## M02（2026-12-20 Kimi，范围：嘉峪关地理样板，仅写 data-expansion/maps-gansu-20261220-v01/fort/ 与本文件，未联网、未动 M01 与生产文件）

1. 交付：fort/generate-fort-layout.mjs（可复现脚本，node 直跑、无依赖、不联网，读取 Codex 预下载的 temp/qa/fort-osm-20261220.json）、fort/route-layout/route-layout.json（顶层键 jiayuguan-fort，DW v05 结构）、fort/evidence.md（证据与限制）。
2. 数据与投影：OSM 快照含 1581 node/166 way；WGS84 等距近似投影（mPerDegLon=85527，mPerDegLat=110540），画布 960x680 北向上，统一比例居中、边距 50px，3.223 m/px。geoFit=98.2029460,39.7901909–98.2240997,39.8071005（保留地物外包矩形，minX 略出下载 bbox 系跨界 way 远端节点，属正常）。
3. 五站按指定顺序取各 way 节点均值中心：东闸门 way/98947098(98.2195579,39.8039028)、光化门 way/98947103(98.2169217,39.8014967)、东瓮城 way/715532123(98.2171534,39.8015433)、游击将军府 way/689562977(98.2162710,39.8017794)、嘉峪关门 way/98947113(98.2147854,39.8010514)；均保留 OSM id、经纬度、method=osm-way-node-centroid、confident:true（仅地物匹配），navigationVerified:false、candidate:true。站序自东向西 x 递减，光化门与其东侧瓮城中心相对位置与实地布局一致。
4. features：walls 22 条（barrier=city_wall 19 + historic=citywalls 3）、buildings 29 条、roads 64 条（均为快照真实 way，以五站中心 500m 半径裁剪过远地物，快照 89 条 highway 中保留 64），每条线为 [[x,y],...] 原始节点顺序，城墙闭合多边形原样保留；无 routeLegs、无虚构道路、无站间动线。五个站点 way（historic=city_gate）不混入 features，仅以 stops 表达。
5. 验证：脚本运行后校验 features 共 951 个坐标点 0 越界、5 个 stopsXy 全部在画布内；evidence.md 记录分类规则、裁剪半径与限制。

未决：站点为地物代表点而非经核实的讲解站位/入口；roads 未做步行可达性筛选；500m 裁剪舍去停车场等较远地物；未做现场人工核对。建议：Codex 复跑脚本核对输出一致性后验收；后续若升级实测图，按 DECISIONS 需官方导览图或实地核对支撑。

## M03（2026-12-20 Kimi，范围：甘肃余下 15 条地图，仅新增 data-expansion/maps-gansu-20261220-v01/batch/ 与本文件追加）

1. 交付：batch/route-layout/route-layout.json（15 条，schema 与 M01 pilot 同名文件一致：schematic:true、canvas:[960,680]、5 示意点+5 短标签+4 段 legModes+note、navigationVerified:false）与 batch/evidence.md（方法与逐条核验缺口）。站序站名用 node 读 miniprogram/miniprogram/data/routes.js，筛 jiayuguan/wuwei/zhangye 并排除 jiayuguan-fort、zhangye-danxia、wuwei-museum，得 15 条 75 站，label 与原站名一一对应（≤6 字短写）。
2. 布局按主题定制非同一折线：攀登线点序上行（悬壁、黑山、马蹄寺），下谷返程（第一墩），入墓再出（雷台），中轴递进（文庙、罗什寺、大佛寺），临崖横切（天梯山），先室内后戈壁（魏晋墓），遗址露天（白塔寺、黑水国），市区步行（钢城、镇远楼、木塔西来）。
3. 校验（脚本全过）：x∈[170,800]、y∈[200,500]，两两最小间距 170.0–184.4（≥170），无自交，note 21–24 字（≤35），legModes 仅 walk/indoor（本批无区间车线）。未运行构建、未改生产数据、未读凭据。
4. 影响：15 条可直接作为兜底示意图渲染；全部为示意点位，不表达真实方位、比例、楼层与开放状态，发布前 UI 需沿用「示意图」明示。
5. 建议：后续升级实测图按 M02 方式用 Overpass 快照逐站补地物代表点；遗址类（白塔寺保护棚、黑水国残墙、六号墓）开放边界与马蹄寺窟内动线需官方导览或现场确认后再标 navigationVerified。

未决：15 条站点真实坐标、站间动线、开放状态均未核实（evidence.md 逐条列出）；本轮未新增 OSM 附件（M01 geo.json 已有两个景区级锚点可复用）；leitai-han-tomb 真实参观顺序按 routes.js 原序绘制未独立核实。

## M04（2026-12-20 Kimi，范围：优先四路线 OSM 地物核对，仅写 data-expansion/maps-gansu-20261220-v01/verification/ 与本文件）

1. 交付：verification/matched.json、verification/evidence.md、verification/osm/ 四份原始快照（wenmiao/luoshi/dafo/muta.json）。数据为 api.openstreetmap.org map.json 小窗口 bbox 定向查询 4 次（2026-12-20，ODbL），坐标均 WGS84，方法为 way 节点均值中心或 node 原坐标；站序按 routes.js（generatedAt 2026-12-20T03:28Z）原序核对。
2. 结果：zhangye-giant-buddha 站级实匹配 3/5——大佛殿 way/958220434（38.9300281,100.4541866）、土塔 node/8866185399（38.9301162,100.4555392，old_name 弥陀千佛塔）、山西会馆 way/1383725390（38.9306219,100.4560113），另有景点锚点 way/458773994 大佛寺（38.9300758,100.4543697）；山门与「殿内壁画与佛首」无独立地物未匹配；藏经殿仅有名称不同的「经籍厅」way/958220432，标存疑不计入。
3. 其余三条均只有景点级锚点、站级匹配 0/5：武威文庙 way/1456198470（37.9246125,102.6416514）、鸠摩罗什寺 way/405377191（37.9316144,102.6338589）、木塔寺 way/527863069（38.9317704,100.4495586）。西来寺在 OSM 仅有「西来寺社区」地名、无寺庙地物。已遵守「一个景点中心不重复充当各站」，锚点不赋给任何 stop。
4. 影响：大佛寺 3 个实匹配点+1 锚点可作为该线候选几何底稿；武威文庙、罗什寺、木塔/西来寺三线 OSM 公开数据只到景点级，站点级几何需官方导览图或影像人工判读等其他来源，不应以示意冒充实测。
5. 建议：Codex 复跑核对 matched.json 与快照一致性；若后续升级，优先为大佛寺补山门/藏经殿来源，三线景点级路线考虑向 OSM 社区补绘或改用官方导览图对齐。

未决：经籍厅与藏经殿的对应未证实；木塔寺 way 是塔基还是塔院从 tags 无法判定（约 64x52m）；四条路线的入口、动线与开放状态均未核实。
