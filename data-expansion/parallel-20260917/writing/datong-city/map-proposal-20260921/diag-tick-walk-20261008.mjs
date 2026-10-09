// Diagnostic: why do gap ticks still skip after polyline walking? (2026-10-08)
// Replicates the harness v05 geometry: page mapTransform/toCanvas, disc rects
// from the capture JSON (positions) + page R_* constants (radii), then walks
// each gap endpoint along its leg and reports every ladder position and which
// disc rect it hits. READ-ONLY: writes nothing.
import fs from "node:fs";

const dir = "C:/Users/heather.wang/Documents/cn rivers/data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921";
const layout = JSON.parse(fs.readFileSync(dir + "/overlay-preview-20261008/route-layout-derived-20261008-v05.json", "utf8"));
const capture = JSON.parse(fs.readFileSync(dir + "/overlay-preview-20261008/overlay-capture-20261008.json", "utf8"));

const streets = layout.features.routeLegs;      // [leg3, leg4]
const refLegs = layout.features.referenceLegs;  // [leg1, leg2]
const w = layout.geoFit;

const gaps = [
  { a: refLegs[1][refLegs[1].length - 1], b: streets[0][0], id: "gap1_temple_return", legA: refLegs[1], legB: streets[0] },
  { a: streets[0][streets[0].length - 1], b: streets[1][0], id: "gap2_jiulongbi_return", legA: streets[0], legB: streets[1] }
];

for (const state of capture.states) {
  const mv = state.mapView;
  const k = 1 / mv.scale;
  const cssW = state.cssW, cssH = state.cssH;
  const winW = w.maxX - w.minX, winH = w.maxY - w.minY;
  const scale = Math.min(cssW / winW, cssH / winH);
  const padX = (cssW / scale - winW) / 2, padY = (cssH / scale - winH) / 2;
  const t = { minX: w.minX - padX, minY: w.minY - 170 - padY, scale };
  const toCanvas = (x, y) => [(x - t.minX) * t.scale, (y - 170 - t.minY) * t.scale];

  // disc rects: positions from capture (page geoDebug via repaint), radii from
  // page constants (index.js:493-494: R_INTRO=9/mv.scale=9k, R_STOP=12k,
  // R_RING=16.5k for the selected disc — screen-constant, k=1/mv.scale)
  const R_STOP = 12 * k, R_INTRO = 9 * k, R_RING = 16.5 * k;
  const isZoomSel = state.name.includes("sel2");
  const discRects = state.discRepaint.map((d) => {
    const rOuter = d.numeral === "起" ? R_INTRO : (isZoomSel && d.numeral === "2" ? R_RING : R_STOP);
    return { n: d.numeral, x0: d.x - rOuter - 2, y0: d.y - rOuter - 2, x1: d.x + rOuter + 2, y1: d.y + rOuter + 2 };
  });

  const walkLeg = (leg, fromEnd, dist) => {
    const pts = leg.map((pt) => toCanvas(pt[0], pt[1]));
    const segs = [];
    if (fromEnd) for (let i = pts.length - 1; i > 0; i--) segs.push([pts[i], pts[i - 1]]);
    else for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
    let rem = dist;
    for (const [a, b] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len === 0) continue;
      if (rem <= len) return { x: a[0] + dx * (rem / len), y: a[1] + dy * (rem / len), ang: Math.atan2(dy, dx) };
      rem -= len;
    }
    const last = segs[segs.length - 1];
    return { x: last[1][0], y: last[1][1], ang: Math.atan2(last[1][1] - last[0][1], last[1][0] - last[0][0]) };
  };

  console.log("===== " + state.name + "  (k=" + k + ")");
  console.log("discRects: " + discRects.map((r) => `${r.n}[${r.x0.toFixed(1)},${r.y0.toFixed(1)}→${r.x1.toFixed(1)},${r.y1.toFixed(1)}]`).join(" "));
  for (const g of gaps) {
    for (const [side, leg, atEnd] of [["a", g.legA, true], ["b", g.legB, false]]) {
      const p0 = toCanvas(...(atEnd ? leg[leg.length - 1] : leg[0]));
      console.log(`-- ${g.id} side ${side}: endpoint fit=(${p0[0].toFixed(1)},${p0[1].toFixed(1)})`);
      for (const pull of [4, 8, 12, 16, 20, 24, 28, 32, 40, 48]) {
        const wpt = walkLeg(leg, atEnd, pull * k);
        const rr = { x0: wpt.x - 5 * k, y0: wpt.y - 5 * k, x1: wpt.x + 5 * k, y1: wpt.y + 5 * k };
        const hits = discRects.filter((d) => !(rr.x1 < d.x0 || rr.x0 > d.x1 || rr.y1 < d.y0 || rr.y0 > d.y1)).map((d) => d.n);
        console.log(`   pull=${String(pull).padStart(2)}  walk=(${wpt.x.toFixed(1)},${wpt.y.toFixed(1)})  ang=${(wpt.ang * 180 / Math.PI).toFixed(0)}°  hits=${hits.length ? hits.join(",") : "CLEAR"}`);
        if (!hits.length) break;
      }
    }
  }
}
