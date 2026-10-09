// datong-wall 地图 proposal 20261008-v02 构建（2026-10-08, site-wall 通道）。
// 触发：visual-eval 20261008-v05 对 20261008 版的两条 info finding：
//   VE-WA-06：Overpass 以 POST+显式 User-Agent 可达（GET 406 复现一致），角区全要素扫描
//     缺口无需新凭证即可闭合；并建议 geometryUnchangedFrom 保留 geo_sha256/geometryCheck_
//     sha256 字段级绑定（20261008 版移除改为 prose）。
//   VE-WA-07：未命名多边形均值中心口径差 ~1.2m（含/不含闭合重复点），建议注明口径。
// 本版变更（相对 20261008，其余逐字节沿用）：
//   1) anchorCandidates[2].note 补多边形中心均值口径；recheck.method 删"Overpass 不可达"
//      过时表述，补 POST+UA 扫描记录；详见文档引用升 v02。
//   2) unplacedStations[1]（雁塔）reason 中"Overpass 本网络不可达未做全要素扫描"更正为
//      已扫描结果（留档查询范围内无命名为雁塔/角楼的要素）。
//   3) meta.geometryUnchangedFrom 恢复 geo_sha256/geometryCheck_sha256 两机器可核字段
//     （从只读源文件实算，不虚抄旧记录）；meta 增 VE-WA-06/07 处置登记；revision/
//     supersedes/generated 更新。几何、锚点坐标、proposedRouteText 零变化。
// 共享 miniprogram 源码与旧 longrun 目录只读，本脚本不写任何旧文件。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

const prevProposalPath = path.join(here, "route-layout-proposal-20261008.json");
const geoDir = path.resolve(here, "../../../../longrun-20260915/datong-wall/map-source");
const geoPath = path.join(geoDir, "datong-wall-geo-20260916.json");
const geoCheckPath = path.join(geoDir, "map-geometry-check-20260916.json");

const entry = JSON.parse(fs.readFileSync(prevProposalPath, "utf8"))["datong-wall"];

// —— 1) 第3站锚点：均值口径注明 + recheck.method 更正（VE-WA-07 / VE-WA-06）
for (const a of entry.anchorCandidates) {
  if (a.pageStopIndex === 2 && a.manuscriptStation === "3") {
    a.note = a.note
      .replace(
        "（中心 40.0847343, 113.3052992，无名称不证明身份）",
        "（中心 40.0847343, 113.3052992 = 含闭合重复点的 8 节点均值口径；7 唯一节点均值为 40.0847252, 113.3053139，两口径差 1.6m 不影响角区结论；无名称不证明身份）"
      )
      .replace("topology-recheck-wm001-20261008-v01.md", "topology-recheck-wm001-20261008-v02.md");
    a.recheck.method = "既有提取复算 + osm.org API 验证 way/866579420 + 文本多源互证 + Overpass POST+显式UA 全要素扫描（2026-10-08 overpass-api.de HTTP 200，osm_base 2026-10-08T14:44:57Z；留档 overpass-corner-20261008-result.json：转角区 250m 内仅街道/住宅区要素，无命名为角楼/东南角楼/雁塔的要素；GET 406 复现一致，kumi/private.coffee 500、nchc DNS 不可达维持）。更正 v01'Overpass 本网络不可达'表述（仅 GET 默认头不可达）。";
  }
}

// —— 2) 雁塔 unplaced 理由：Overpass 表述更正（VE-WA-06）
for (const u of entry.unplacedStations) {
  if (u.manuscriptStation === "4") {
    u.reason = u.reason.replace(
      "（2026-10-08 Nominatim 名称检索复核仍无；Overpass 本网络不可达未做全要素扫描）",
      "（2026-10-08 Nominatim 名称检索复核仍无；2026-10-08 Overpass POST+UA 全要素扫描已执行，留档查询范围内亦无命名为雁塔/角楼/东南角楼的要素，响应留档 overpass-corner-20261008-result.json）"
    );
  }
}

// —— 3) meta：恢复字段级绑定（VE-WA-06）+ VE-WA-06/07 处置登记
entry.meta = {
  ...entry.meta,
  revision: "20261008-v02 (site-wall)",
  generated: new Date().toISOString(),
  supersedes: "route-layout-proposal-20261008.json (site-wall, 保留不覆盖)",
  geometryUnchangedFrom: {
    proposal_sha256: sha(prevProposalPath),
    geo_sha256: sha(geoPath),
    geometryCheck_sha256: sha(geoCheckPath),
    note: "features/geoFit/bbox/stopsXy/anchorOnly/labels/全部锚点坐标与 proposedRouteText 逐字节沿用 20261008 版（其几何沿用 20260922 版，唯一几何变更仍为第3站锚点东移）；本 v02 仅按 visual-eval 20261008-v05 VE-WA-06/VE-WA-07 修订 meta 字段绑定、recheck 方法记录、雁塔 unplaced 理由与锚点 note 的均值口径说明，几何零变化。"
  },
  veFindingsDisposition: {
    ...entry.meta.veFindingsDisposition,
    "VE-WA-06": "Overpass POST+显式UA 通路确认（overpass-api.de HTTP 200，GET 406 复现一致），角区全要素扫描已执行并留档；geometryUnchangedFrom 恢复 geo_sha256/geometryCheck_sha256 字段级绑定（实算自只读源文件）。",
    "VE-WA-07": "多边形均值中心口径注明：文档与锚点值为含闭合重复点的 8 节点均值 (40.0847343, 113.3052992)；7 唯一节点均值 (40.0847252, 113.3053139) 差 1.6m，→拐点 115.7m/114.1m，不影响角区估计结论。"
  },
  wmFindingsDisposition: {
    ...entry.meta.wmFindingsDisposition,
    "W-M001": "东南角楼 3 号锚点东移至城墙东南转角区域（旧锚偏西 554.3m 经复算确认弃用）。拓扑证据：底图护城河转角几何 + osm.org API 验证的未命名 attraction 多边形 + 文本多源互证 + Overpass POST+UA 全要素扫描（转角区无命名角楼/雁塔要素）；未命名几何不升级为身份确认，approx:true 维持。详见 topology-recheck-wm001-20261008-v02.md。"
  }
};

fs.writeFileSync(path.join(here, "route-layout-proposal-20261008-v02.json"), JSON.stringify({ "datong-wall": entry }, null, 2));
console.log("proposal 20261008-v02 written.");
console.log("geometryUnchangedFrom:", JSON.stringify(entry.meta.geometryUnchangedFrom, null, 2));
