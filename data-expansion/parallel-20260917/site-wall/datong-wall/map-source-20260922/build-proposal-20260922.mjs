// datong-wall 地图 proposal 修订版构建（2026-09-22, site-wall 通道）。
// 几何零变化：完整沿用旧 longrun map-source 的 OSM 提取与布局 proposal
// （anchorOnly、stopsXy:null、4 锚点、features、geoFit、missingSegments），
// 只追加：(1) routes.js 现行文案与文稿口径不同步的修订提案 proposedRouteText
// （VE-WA-04 / W-P013：第5站标题"和阳门下城"出口承诺、"四分之一个城圈"算术估计等）；
// (2) visual-eval v01/v02 findings 处置记录；(3) 旧文件 hash 绑定。
// 共享 miniprogram 源码与旧 longrun 目录只读，本脚本不写任何旧文件。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const oldDir = path.resolve(here, "../../../../longrun-20260915/datong-wall/map-source");
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

const oldProposalPath = path.join(oldDir, "route-layout-proposal-20260916.json");
const oldGeoPath = path.join(oldDir, "datong-wall-geo-20260916.json");
const oldCheckPath = path.join(oldDir, "map-geometry-check-20260916.json");
const oldProposal = JSON.parse(fs.readFileSync(oldProposalPath, "utf8"))["datong-wall"];

const entry = JSON.parse(JSON.stringify(oldProposal)); // 几何与锚点逐字节沿用
entry.meta = {
  ...entry.meta,
  revision: "20260922-v01 (site-wall)",
  generated: new Date().toISOString(),
  supersedes: "route-layout-proposal-20260916.json (longrun, read-only)",
  geometryUnchangedFrom: {
    proposal_sha256: sha(oldProposalPath),
    geo_sha256: sha(oldGeoPath),
    geometryCheck_sha256: sha(oldCheckPath),
    note: "锚点/features/geoFit/missingSegments 全部沿用 2026-09-16 OSM 快照（osm_base 2026-07-28，kumi 镜像）几何，未重新提取；几何未变，仅追加文案修订提案与评估处置记录。"
  },
  veFindingsDisposition: {
    "VE-WA-01": "旧验证报告 §7'zoom 态无此压叠'失实（visual-eval v01 发现、父代理 v04 逐张确认）。旧目录只读无法改旧报告——更正写入本通道 map-validation-20260922-v01.md；新调试渲染器加入标签↔盘避让并在 capture JSON 中算术可复算。",
    "VE-WA-02": "L1 全配对 minPairMargin=0px 零余量脆弱性维持 open：L4 微信/真机未验证前不表述为通过；未来接入 geo 前页面放置器需留正余量（父代理安排）。",
    "VE-WA-03": "和阳门锚为 layer=-1 隧道式 footway（way/1357732442）中点几何锚；与门楼/下城口对应关系未核实，approx:true 与 note 维持，本提案不作任何'合理'判断（visual-eval v02 更正口径）。",
    "VE-WA-04": "生产示意图第 5 站标题'和阳门下城'与正文撤销出口承诺不同步（W-P013 文本侧 v10 起已删）。本提案给出 routes.js 文案修订清单（proposedRouteText），共享文件不动，待父代理决策接入；渲染证据见 render-shots-20260922/ 现行 vs 提案两态对比。"
  },
  routeUnverifiedNote: "雁塔站位、墙顶连通、和阳门下城口均未核实（route_unverified 独立硬门槛维持）；本层不画步行线、不标全程里程、不承诺出口。"
};

// routes.js datong-wall 条目与文稿（v12）口径不同步字符串清单 → 建议修订（父代理决策后才接入共享数据）
entry.proposedRouteText = {
  target: "miniprogram/miniprogram/data/routes.js · datong-wall（共享只读，本清单仅为提案）",
  basis: "文稿 v12（sha256 84eef290…）W-P013 口径：本条线为讲解序列，上下城口以现场标识和当天公告为准；'四分之一个城圈'算术估计前提（门居中）被视觉评估实测否定，已删。",
  items: [
    { field: "stops[4].title", current: "和阳门下城", proposed: "和阳门", reason: "VE-WA-04/W-P013：下城口未核实，站名不含出口承诺；与正文第五站站名一致。此项影响地图画布站名（placeLabel 渲染 stop.title）。" },
    { field: "audio.stops[\"4\"].label", current: "大同 · 大同古城墙步行线 · 第 5 站 · 和阳门下城", proposed: "大同 · 大同古城墙步行线 · 第 5 站 · 和阳门", reason: "与站名同步；音频本体为 v36 代际旧版待重制（audio_pending），标签文本先行对齐。" },
    { field: "start", current: "永泰门（南门）登城口", proposed: "永泰门（南门）附近（登城口以现场标识为准）", reason: "登城口位置与当日开放未核实（route_unverified）。" },
    { field: "end", current: "和阳门（东门）下城口", proposed: "和阳门（东门）附近·讲解终点", reason: "W-P013：未核实下城口不作终点出口承诺。" },
    { field: "mapNote", current: "从南门永泰门上墙，沿墙顶步道向东走四分之一个城圈，经东南角楼和雁塔，从东门和阳门下城。", proposed: "讲解顺序：永泰门→城墙顶步道南段→东南角楼→雁塔→和阳门附近。上下城口与开放区域以现场标识和当天公告为准。", reason: "删'四分之一个城圈'算术估计（前提被实测否定）与下城承诺；现行页面代码未使用 mapNote 字段，属休眠数据，仍应保持口径一致。" },
    { field: "distance", current: "约 2.6 公里", proposed: "里程待核实（墙顶段无测绘）", reason: "P020：存在缺段时不得标全程里程；墙顶步行段无测绘几何，2.6 公里来源不明。" },
    { field: "stops[4].cue", current: "下城前回望走过的墙顶", proposed: "在和阳门附近回看走过的墙顶", reason: "不以'下城'预设动作；保留回看内容。" },
    { field: "stops[4].location", current: "站在和阳门城楼内侧台阶口，回看来路", proposed: "和阳门附近（具体站位与下城口以现场标识为准）", reason: '城楼内侧台阶口为未验证站位（v06 规则：不预设游客已进入某区域）。' },
    { field: "stops[4].next", current: "沿台阶下城，路线结束，可就近进入和阳街。", proposed: "讲解到此结束；下城口与开放区域以现场标识和当天公告为准。", reason: "不虚构台阶/出口指令；和阳街可达性未核。" }
  ],
  unchangedFieldsNote: "stops[0..3] 的 title/cue/location/next 与正文口径无冲突，本轮不动；duration/audioMinutes 属音频制作代际问题（旧 v36 待重制），不在本提案范围。"
};

fs.writeFileSync(path.join(here, "route-layout-proposal-20260922.json"), JSON.stringify({ "datong-wall": entry }, null, 2));
console.log("proposal 20260922 written. anchors=%d unplaced=%d labels=%d", entry.anchorCandidates.length, entry.unplacedStations.length, entry.features.labels.length);
console.log("geometry unchanged from proposal sha256", entry.meta.geometryUnchangedFrom.proposal_sha256);
