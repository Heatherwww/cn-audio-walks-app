// datong-wall 地图 proposal 修订版构建（2026-10-08, site-wall 通道）。
// 触发：父代理 20260923-v02 W-M001——"东南角楼(区域)"3 号锚点与底图护城河/墙线
// 转向北方的角（更东处）不自洽，须核真实角楼/城墙/护城河拓扑。
// 本版变更（相对 20260922，其余逐字节沿用）：
//   1) 第3站锚点（pageStopIndex 2 / manuscriptStation "3"）东移至城墙东南转角区域
//      （lon 113.2996→113.3053, lat 40.0836→40.08473），证据见
//      topology-recheck-wm001-20261008-v01.md；approx:true、visitor_stop:false 维持，
//      仍非角楼基座实测、非命名几何身份确认。
//   2) 雁塔 unplaced 理由更新：补街道级位置描述来源（仍无坐标级来源，维持不设点）。
//   3) proposedRouteText.mapNote 建议文案与文稿 v14（对象枚举+自由点播）口径同步。
//   4) meta 增 W-M001/W-M002 处置登记与证据清单；features/geoFit/stopsXy/anchorOnly 不变。
// 共享 miniprogram 源码与旧 longrun 目录只读，本脚本不写任何旧文件。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const prevDir = path.resolve(here, "../map-source-20260922");
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

const prevProposalPath = path.join(prevDir, "route-layout-proposal-20260922.json");
const prev = JSON.parse(fs.readFileSync(prevProposalPath, "utf8"))["datong-wall"];
const entry = JSON.parse(JSON.stringify(prev)); // 先整体沿用

// —— 锚点东移：xy 用与旧版一致的平面投影复算。
// 投影常数由两个未动锚点（intro 与 和阳门，lon/lat↔xy 均在旧 proposal 中成对存在）
// 两点仿射拟合得到；用旧锚点 3 回代验证误差 ≤0.1px（见 topology-recheck 文档 §数据）。
const X0 = 283.6, LON0 = 113.295311;          // intro 锚点
const X1 = 828.8, LON1 = 113.3055519;         // 和阳门锚点
const Y0 = 523.9, LAT0 = 40.0843383;          // intro 锚点
const Y1 = -9.6, LAT1 = 40.0920583;           // 和阳门锚点
const sx = (X1 - X0) / (LON1 - LON0);
const sy = (Y1 - Y0) / (LAT1 - LAT0);
const toX = (lon) => X0 + (lon - LON0) * sx;
const toY = (lat) => Y0 + (lat - LAT0) * sy;

const NEW_LON = 113.3053, NEW_LAT = 40.08473; // 角区估计：未命名 attraction 多边形 way/866579420 中心 (40.0847343, 113.3052992) 取整
for (const a of entry.anchorCandidates) {
  if (a.pageStopIndex === 2 && a.manuscriptStation === "3") {
    a.lon = NEW_LON;
    a.lat = NEW_LAT;
    a.xy = [Math.round(toX(NEW_LON) * 10) / 10, Math.round(toY(NEW_LAT) * 10) / 10];
    a.anchor_kind = "area_estimate";
    a.approx = true;
    a.visitor_stop = false;
    a.note = "角楼建筑无命名测绘；锚点为城墙东南转角区域估计：底图护城河转角 (113.30610, 40.08390) 与未命名 tourism=attraction 多边形 way/866579420（中心 40.0847343, 113.3052992，无名称不证明身份）之间的角区；'东南角楼在城墙东南转角'的拓扑由文本多源互证（360百科四角角楼规制+大同日报'城墙内东南角楼出口'停靠点+游记东段→角楼→折向西→永泰门动线），非角楼基座实测。旧锚 (113.2996, 40.0836) 经 W-M001 重核偏西 554.3m，弃用。详见 topology-recheck-wm001-20261008-v01.md";
    a.recheck = {
      finding: "W-M001 (parent-review-20260923-v02)",
      date: "2026-10-08",
      previousAnchor: { lon: 113.2996, lat: 40.0836 },
      distanceOldToMoatCornerMeters: 554.3,
      method: "既有提取复算 + osm.org API 验证 way/866579420 + 文本多源互证；Overpass 各端点本网络 406/500 不可达（如实记录）"
    };
  }
}

// —— 雁塔：街道级位置描述来源补齐，坐标级来源仍缺，维持不设点
for (const u of entry.unplacedStations) {
  if (u.manuscriptStation === "4") {
    u.reason = "雁塔（城墙上新塔）在 OSM 无任何命名要素（2026-10-08 Nominatim 名称检索复核仍无；Overpass 本网络不可达未做全要素扫描）。文本来源给出街道级位置：新塔在南城墙东段（东端）、雁塔街南端城墙之上（平城区政府官网内容经搜狐转载 2026-05；维基百科'雁塔（大同市）'：旧塔原位于南城墙上东端，2008 年迁府文庙，城墙旧址新建较大文峰塔；360百科'大同城墙'：南城墙的东部建有雁塔）；雁塔街南端无坐标级来源，position_pending 维持，待可靠坐标后补点。";
    u.locatingEvidence = [
      "https://zh.wikipedia.org/wiki/雁塔_（大同市）",
      "https://www.sohu.com/a/1024334151_121124403 （标注图文来源：大同市平城区人民政府官网，2026-05）",
      "https://baike.so.com/doc/1908257-2019108.html （360百科·大同城墙）"
    ];
    u.evidenceAccessDate = "2026-10-08";
  }
}

// —— proposedRouteText.mapNote 与文稿 v14 口径同步（对象枚举+自由点播，删讲解顺序箭头）
if (entry.proposedRouteText && Array.isArray(entry.proposedRouteText.items)) {
  for (const it of entry.proposedRouteText.items) {
    if (it.field === "mapNote") {
      it.proposed = "讲解对象：永泰门、城墙顶步道南段、东南角楼、雁塔、和阳门附近（各章可独立点播，不按固定顺序）。上下城口与开放区域以现场标识和当天公告为准。";
      it.reason = "与文稿 v14（sha256 3d9e53e1…，父代理 20260923-v01 W-P013 处置：全稿删行走顺序、改对象枚举+自由点播）口径同步；删'四分之一个城圈'算术估计与下城承诺；现行页面代码未使用 mapNote 字段，属休眠数据，仍应保持口径一致。";
    }
  }
  entry.proposedRouteText.basis = "文稿 v14（sha256 3d9e53e1…）W-P013 口径：本条线为讲解对象枚举、各章独立点播，上下城口以现场标识和当天公告为准；'四分之一个城圈'算术估计前提（门居中）被视觉评估实测否定，已删。";
}

entry.meta = {
  ...entry.meta,
  revision: "20261008-v01 (site-wall)",
  generated: new Date().toISOString(),
  supersedes: "route-layout-proposal-20260922.json (site-wall, 保留不覆盖)",
  geometryUnchangedFrom: {
    proposal_sha256: sha(prevProposalPath),
    note: "features/geoFit/bbox/stopsXy/anchorOnly 与其余锚点逐字节沿用 20260922 版；唯一几何变更为第3站锚点东移（W-M001 处置）。"
  },
  wmFindingsDisposition: {
    "W-M001": "东南角楼 3 号锚点东移至城墙东南转角区域（旧锚偏西 554.3m 经复算确认弃用）。拓扑证据：底图护城河转角几何 + osm.org API 验证的未命名 attraction 多边形 + 文本多源互证；未命名几何不升级为身份确认，approx:true 维持。详见 topology-recheck-wm001-20261008-v01.md。",
    "W-M002": "完整导览图单元未在本轮范围：page 层纯示意与 debug 缺 2/4 站问题待 geo 证据（雁塔坐标、墙顶步行几何、下城口）与父代理对接入方式的决策；本轮不虚构地物、不补连成环。"
  },
  routeUnverifiedNote: "雁塔坐标级站位、墙顶连通、和阳门下城口仍未核实（route_unverified 独立硬门槛维持）；本层不画步行线、不标全程里程、不承诺出口。"
};

fs.writeFileSync(path.join(here, "route-layout-proposal-20261008.json"), JSON.stringify({ "datong-wall": entry }, null, 2));
const a3 = entry.anchorCandidates.find((a) => a.pageStopIndex === 2);
console.log("proposal 20261008 written. anchor3 lon/lat/xy =", a3.lon, a3.lat, a3.xy);
console.log("geometry unchanged from proposal sha256", entry.meta.geometryUnchangedFrom.proposal_sha256);
