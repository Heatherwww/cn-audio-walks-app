// Adopt one route's layout entry from a DW routemap delivery into data/route-layout.json.
// DW canvas space (features can overshoot bbox edges) is normalized into our
// 960x680 canvas via the entry's geoFit rect, with uniform scale (no distortion).
//
// Usage: node scripts/adopt-dw-layout.mjs <routeId> [deliveryDir]
// Example: node scripts/adopt-dw-layout.mjs pingyao "data-expansion/parallel-20260917/山河听路-agent交付/routemap/v05-pilot-pingyao"
import { readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const routeId = process.argv[2];
if (!routeId) {
  console.error("usage: node scripts/adopt-dw-layout.mjs <routeId> [deliveryDir]");
  process.exit(1);
}
const deliveryDir = process.argv[3] || "data-expansion/parallel-20260917/山河听路-agent交付/routemap/v05-pilot-pingyao";
const mergedPath = resolve(deliveryDir, "route-layout", "route-layout.json");
const perRoutePath = resolve(deliveryDir, routeId, "route-layout", `${routeId}.layout.json`);
const layoutPath = existsSync(mergedPath) ? mergedPath : perRoutePath;
const targetPath = resolve("data/route-layout.json");
const backupPath = resolve("data/route-layout.json.bak");

const theirs = JSON.parse(readFileSync(layoutPath, "utf8"));
const entry = theirs[routeId] || theirs.routes?.[routeId] || (Object.keys(theirs).length === 1 ? Object.values(theirs)[0] : null);
if (!entry) throw new Error(`route ${routeId} not found in ${layoutPath}`);
if (!Array.isArray(entry.stopsXy) || !entry.stopsXy.length) throw new Error(`${routeId}: no stopsXy to adopt`);
if (!entry.geoFit) throw new Error(`${routeId}: no geoFit rect`);

// Target drawable area in our 960x680 canvas (matches intro-point clamps in renderMap).
const T = { x0: 70, y0: 90, x1: 890, y1: 610 };
const F = entry.geoFit;
const fw = F.maxX - F.minX, fh = F.maxY - F.minY;
const s = Math.min((T.x1 - T.x0) / fw, (T.y1 - T.y0) / fh);
const ox = T.x0 + ((T.x1 - T.x0) - fw * s) / 2 - F.minX * s;
const oy = T.y0 + ((T.y1 - T.y0) - fh * s) / 2 - F.minY * s;
const pt = ([x, y]) => [Math.round((x * s + ox) * 10) / 10, Math.round((y * s + oy) * 10) / 10];

const mapPts = (list) => (Array.isArray(list) ? list.map(pt) : list);
const mapFeature = (f) => {
  if (Array.isArray(f)) return mapPts(f);
  if (f && typeof f === "object") {
    const out = { ...f };
    if (Array.isArray(out.pts)) out.pts = mapPts(out.pts);
    if (Array.isArray(out.p)) out.p = pt(out.p);
    return out;
  }
  return f;
};

const adopted = { ...entry };
adopted.stopsXy = entry.stopsXy.map(pt);
if (Array.isArray(entry.introXy)) adopted.introXy = pt(entry.introXy);
adopted.features = Object.fromEntries(
  Object.entries(entry.features || {}).map(([k, v]) => [k, Array.isArray(v) ? v.map(mapFeature) : v])
);
adopted.geoFit = {
  minX: Math.round((F.minX * s + ox) * 10) / 10,
  minY: Math.round((F.minY * s + oy) * 10) / 10,
  maxX: Math.round((F.maxX * s + ox) * 10) / 10,
  maxY: Math.round((F.maxY * s + oy) * 10) / 10
};
delete adopted.anchorOnly; // full real layout replaces the anchor-only marker

const ours = JSON.parse(readFileSync(targetPath, "utf8"));
const container = ours[routeId] !== undefined ? ours : ours.routes || (Object.keys(ours).length ? ours : null);
if (!container) throw new Error(`no usable container in ${targetPath}`);
if (!existsSync(backupPath)) copyFileSync(targetPath, backupPath);
const prev = container[routeId];
if (!prev) console.log(`note: ${routeId} is a NEW route (no prior entry) — adding`);
container[routeId] = adopted;
writeFileSync(targetPath, JSON.stringify(ours, null, 2), "utf8");
console.log(`adopted ${routeId}: scale=${s.toFixed(4)} stops=${adopted.stopsXy.length} legs=${(adopted.features?.routeLegs || []).length} ` +
  `(was anchorOnly=${Boolean(prev?.anchorOnly)}, stopsXy=${prev?.stopsXy ? "set" : "null"})`);
