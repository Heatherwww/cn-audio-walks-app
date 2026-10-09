// All-pairs collision / viewport check for proposal-v03 QA JSONs (P019/P020 style).
// Checks: label x label, label x marker, marker x marker (center distance vs rOuter
// sum), viewport clipping for labels/markers/end marker, legend rect pairs + overflow.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, "overlay-preview-20261008");
const states = ["proposal-v03-390-default", "proposal-v03-375-default", "proposal-v03-390-zoom2-cluster", "proposal-v03-375-zoom2-cluster"];
const inter = (a, b) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);

let fail = 0;
for (const name of states) {
  const { qa } = JSON.parse(fs.readFileSync(path.join(dir, name + ".json"), "utf8"));
  const mv = qa.mapView;
  const s = mv.scale;
  // QA label/marker coords are fit-space; convert to screen px for collision math
  const t = (r) => ({ x0: (r.x0 * s + mv.ox), y0: (r.y0 * s + mv.oy), x1: (r.x1 * s + mv.ox), y1: (r.y1 * s + mv.oy) });
  const labels = (qa.geoDebug?.labels || []).map(t);
  const discs = (qa.geoDebug?.discs || []).map((d) => ({ x: d.x * s + mv.ox, y: d.y * s + mv.oy, r: (d.rOuter ?? 12) * s, id: d.id ?? d.i }));
  const W = qa.cssW, H = qa.cssH;
  const report = { labelLabel: [], labelMarker: [], markerMarker: [], clipped: [], legendPairs: [], legendOverflow: qa.overlay?.legend?.rowOverflow };
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) if (inter(labels[i], labels[j])) report.labelLabel.push([i, j]);
    for (const d of discs) {
      const rr = { x0: d.x - d.r - 2, y0: d.y - d.r - 2, x1: d.x + d.r + 2, y1: d.y + d.r + 2 };
      if (inter(labels[i], rr)) report.labelMarker.push([i, d.id]);
    }
    const L = labels[i];
    if (L.x0 < 0 || L.y0 < 0 || L.x1 > W || L.y1 > H) report.clipped.push(["label", i]);
  }
  const offscreen = [];
  for (let i = 0; i < discs.length; i++) {
    const d = discs[i];
    const inView = d.x >= 0 && d.x <= W && d.y >= 0 && d.y <= H;
    if (!inView) { offscreen.push(d.id); continue; } // zoom 态视口外盘：模型计数，页面本就不画（既定口径，非漏画非裁切）
    if (d.x - d.r < 0 || d.y - d.r < 0 || d.x + d.r > W || d.y + d.r > H) report.clipped.push(["disc", d.id]);
    for (let j = i + 1; j < discs.length; j++) {
      const e = discs[j];
      const dist = Math.hypot(d.x - e.x, d.y - e.y);
      if (dist < d.r + e.r - 0.5) report.markerMarker.push([d.id, e.id, Math.round(dist * 10) / 10]);
    }
  }
  const em = qa.overlay?.endMarker;
  if (em) {
    const ex = em.x * s + mv.ox, ey = em.y * s + mv.oy, r = 9;
    if (ex - r < 0 || ey - r < 0 || ex + r > W || ey + r > H) report.clipped.push(["endMarker", null]);
    for (let i = 0; i < labels.length; i++) if (inter(labels[i], { x0: ex - r - 2, y0: ey - r - 2, x1: ex + r + 2, y1: ey + r + 2 })) report.labelMarker.push([i, "终"]);
  }
  const lrects = qa.overlay?.legend?.rects || [];
  for (let i = 0; i < lrects.length; i++)
    for (let j = i + 1; j < lrects.length; j++)
      if (inter(lrects[i], lrects[j])) report.legendPairs.push([lrects[i].t, lrects[j].t]);
  const bad = report.labelLabel.length + report.labelMarker.length + report.markerMarker.length + report.clipped.length + report.legendPairs.length + (report.legendOverflow ? 1 : 0);
  if (bad) fail++;
  console.log(name, JSON.stringify(report), "offscreenDiscs:", JSON.stringify(offscreen));
  console.log(name, bad === 0 ? "ALL-PAIRS PASS" : `ISSUES=${bad}`);
}
// 开场 label must be gone everywhere
for (const name of states) {
  const { qa } = JSON.parse(fs.readFileSync(path.join(dir, name + ".json"), "utf8"));
  const texts = (qa.geoDebug?.labels || []).map((l) => l.t || l.text || "");
  console.log(name, "label texts:", JSON.stringify(texts), texts.includes("开场") ? "开场 STILL PRESENT (FAIL)" : "开场 omitted (ok)");
}
process.exit(fail ? 1 : 0);
