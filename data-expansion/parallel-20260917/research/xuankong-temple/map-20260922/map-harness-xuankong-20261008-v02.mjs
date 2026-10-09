// Generate a self-contained map PROPOSAL-preview harness for xuankong-temple — v02 (2026-10-08).
// v02 addresses parent-review-20260923-v02 (XK-M001/M002/M003) + its two eval corrections,
// and visual-eval-20260922-v01 (VE-XK-03/04/05/06 doc-side items):
//   * P1 (XK-M001 / VE-XK-03): the shared page's built-in compass + 100 m scale bar are
//     drawn in WORLD coordinates (drawGeoScene, index.js L452-476) and drift into view at
//     zoom as an unlabeled dark segment. Shared miniprogram source is READ-ONLY, so the
//     preview injects the page with ONE documented proposal patch that gates that block to
//     zoom≈1; at zoom the overlay's screen-fixed compass/scale (already v01) is the only one.
//     This preview therefore shows the PROPOSED page state; the page change itself is an
//     integration-stage decision for the parent agent (recorded in the proposal doc).
//   * P2 (XK-M003): layout.pendingStopIndices [1,3] (登临入口 toll_booth candidate
//     unverified; 寺下 has no independent OSM feature and shares the temple anchor) leave
//     the NUMBERED navigation layer. Second documented injection patch: renderGeoLayoutMap
//     filters pending indices out of its marker items, so no fixed numbered disc/label is
//     drawn for them (no fabricated split of the shared temple coordinate, no fixed-disc
//     navigation to an unverified entrance). The overlay instead annotates them as plain
//     candidate notes in user wording ("以现场为准"), dotted ring only where the candidate
//     point does not coincide with a drawn stop.
//   * XK-M002: the v01 red "终" end marker + its red dashed leader are REMOVED; 终点 is
//     merged into the last-station annotation ("寺下·终点（以现场为准）"). Any displaced
//     label leader is a neutral thin solid line that avoids discs. Legend row 1 corrected:
//     "编号＝站点顺序（4站·12章）" (was "站点编号=章节顺序", wrong: 4 stops vs 12 chapters).
//   * XK-M003 reference layer: OSM has NO temple building polygon (map-data §2) — building
//     outlines are NOT fabricated. Instead the cliff way nearest the temple node (real OSM
//     geometry, temple→nearest segment ≈22 m, map-data v02 §2) gets a "崖壁" place label,
//     giving the cliff/temple relationship a readable reference.
//   * Eval corrections: zoom-state QA now uses RENDERED (post-mapView) screen coordinates
//     for discs/labels/annotations and checks ALL pairs INCLUDING leader segments
//     (VE-XK-06 said zoom disc coords were still default-fit model values). Canvas backing
//     dpr set to 2 = CDP deviceScaleFactor (VE-XK-05 field-caliber fix).
//   * Still NO introXy / 起 marker, still routeLegs: [] (route_unverified), still inline
//     proposal route data (shared routes.js old 5-stop entry NOT used — caliber recorded).
// Output: overlay-preview-20261008/harness.html
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../../..");
let pageSrc = fs.readFileSync(path.join(root, "miniprogram/miniprogram/pages/route/index.js"), "utf8");

// ---- documented proposal patches applied to the INJECTED COPY only ----------
// The shared page file is never modified. Each patch is asserted to hit exactly once.
const appliedPatches = [];
function patch(id, from, to) {
  const n = pageSrc.split(from).length - 1;
  if (n !== 1) throw new Error(`patch ${id}: anchor occurs ${n} times (need exactly 1)`);
  pageSrc = pageSrc.replace(from, to);
  appliedPatches.push(id);
}
// P1: gate the world-coordinate compass + scale bar to the un-zoomed view.
patch(
  "P1-open",
  "    // compass (projection is strictly north-up) + 100m scale bar\n    ctx.beginPath();\n    ctx.arc(w - 30, 30, 16, 0, Math.PI * 2);",
  "    // compass (projection is strictly north-up) + 100m scale bar\n    if ((this.mapView || { scale: 1 }).scale <= 1.02) { // [proposal patch P1 XK-M001] at zoom the screen-fixed overlay draws these; world-space ones drift\n    ctx.beginPath();\n    ctx.arc(w - 30, 30, 16, 0, Math.PI * 2);"
);
patch(
  "P1-close",
  '    ctx.fillText("100 m", 14, h - 20);\n  },',
  '    ctx.fillText("100 m", 14, h - 20);\n    }\n  },'
);
// P2: pending stops leave the numbered navigation layer (no disc, no station label).
patch(
  "P2-pending-filter",
  '      return { kind: "stop", i, tx: p[0], ty: p[1], x: p[0], y: p[1] };\n    });\n    if (layout.introXy) {',
  '      return { kind: "stop", i, tx: p[0], ty: p[1], x: p[0], y: p[1] };\n    }).filter((m) => !(layout.pendingStopIndices || []).includes(m.i)); // [proposal patch P2 XK-M003] pending stops are annotated by the overlay instead\n    if (layout.introXy) {'
);

const route = {
  id: "xuankong-temple",
  title: "恒山悬空寺线",
  stops: [
    { title: "金龙峡谷底" },
    { title: "登临入口" },   // pending (index 1): filtered from the numbered layer by P2, annotated by overlay
    { title: "悬空寺" },
    { title: "寺下" }        // pending (index 3): same temple anchor as stop 3, no independent OSM feature
  ]
};
const layout = JSON.parse(fs.readFileSync(path.join(here, "route-layout-proposal-xuankong-20261008-v02.json"), "utf8"))["xuankong-temple"];
if (!layout.geoFit || !layout.stopsXy || !layout.features) throw new Error("layout missing geoFit/stopsXy/features");
if (!Array.isArray(layout.features.routeLegs) || layout.features.routeLegs.length !== 0) throw new Error("xuankong must ship routeLegs: [] (route_unverified)");
if (layout.introXy) throw new Error("xuankong proposal must NOT set introXy (ch00 has no location evidence)");
if (!Array.isArray(layout.pendingStopIndices) || layout.pendingStopIndices.join(",") !== "1,3") throw new Error("v02 expects pendingStopIndices [1,3] (XK-M003)");

const outDir = path.join(here, "overlay-preview-20261008");
fs.mkdirSync(outDir, { recursive: true });
const esc = (s) => s.replace(/<\/script/gi, "<\\/script");

// Self-contained proposal overlay; injected via Function.toString(), runs in
// the browser AFTER the (patched) page render. All QA geometry is computed in
// RENDERED screen (css px) coordinates, leaders included.
const overlayFn = function (inst, legendCanvas) {
  const dbg = { pendingAnnotations: [], cliffLabels: [], screenFixed: null, legend: null, skipped: [], collision: null };
  const ctx = inst.canvasCtx;
  const dpr = inst.canvasDpr;
  const mv = inst.mapView || { scale: 1, ox: 0, oy: 0 };
  const k = 1 / mv.scale; // fit units per screen px (symbols stay screen-constant)
  const layout = inst.data.detail.layout;
  const gd = inst.geoDebug || { discs: [], labels: [] };
  const W = inst.canvasCssWidth, H = inst.canvasCssHeight;
  const NEUTRAL = "#8a8172"; // neutral leader/annotation tone (not the route red)
  const fit = inst.mapTransform().scale;

  // ---------- rendered-coordinate collections (screen css px) ---------------
  const toScr = (x, y) => [mv.ox + x * mv.scale, mv.oy + y * mv.scale];
  const discsScr = gd.discs.map((d) => {
    const [sx, sy] = toScr(d.x, d.y);
    return { x: sx, y: sy, r: d.rOuter * mv.scale, src: "page-disc" };
  });
  const labelsScr = gd.labels.map((l) => {
    const [x0, y0] = toScr(l.x0, l.y0);
    const [x1, y1] = toScr(l.x1, l.y1);
    return { x0, y0, x1, y1, t: l.t || "", src: "page-label" };
  });
  const chromeRects = [
    { x0: W - 48, y0: 12, x1: W - 12, y1: 48, t: "compass-zone" },
    { x0: 8, y0: H - 26, x1: 8 + 100 * 0.625 * fit + 40, y1: H - 8, t: "scale-zone" }
  ];
  const overlayLabels = []; // {x0,y0,x1,y1,t}
  const overlayRings = [];  // {x,y,r,t}
  const overlayLeaders = [];// {ax,ay,bx,by,t,ownDisc}
  const rectHit = (a, b) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);
  const rectDisc = (rr, d) => !(rr.x1 < d.x - d.r - 2 || rr.x0 > d.x + d.r + 2 || rr.y1 < d.y - d.r - 2 || rr.y0 > d.y + d.r + 2);
  const segDiscDist = (ax, ay, bx, by, d) => {
    const dx = bx - ax, dy = by - ay;
    const L2 = dx * dx + dy * dy;
    let t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((d.x - ax) * dx + (d.y - ay) * dy) / L2));
    return Math.hypot(d.x - (ax + t * dx), d.y - (ay + t * dy));
  };
  const segHitsRect = (ax, ay, bx, by, r) => {
    for (let s = 0; s <= 12; s += 1) {
      const px = ax + (bx - ax) * (s / 12), py = ay + (by - ay) * (s / 12);
      if (px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1) return true;
    }
    return false;
  };
  const allDiscs = () => discsScr.concat(overlayRings);
  const allLabels = () => labelsScr.concat(overlayLabels, chromeRects);
  const hitsAny = (rr) =>
    allLabels().some((p) => rectHit(rr, p)) || allDiscs().some((d) => rectDisc(rr, d));
  const leaderOk = (ax, ay, bx, by, ownDisc) =>
    allDiscs().every((d) => d === ownDisc || segDiscDist(ax, ay, bx, by, d) > d.r + 2) &&
    allLabels().every((r) => !segHitsRect(ax, ay, bx, by, r));

  const measureCss = (text, font) => {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = font;
    const wdt = ctx.measureText(text).width;
    ctx.restore();
    return wdt;
  };
  const drawTextFit = (text, cxFit, cyFit, px, color) => {
    ctx.font = `${px * k}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3 * k;
    ctx.strokeStyle = "rgba(247,244,236,0.85)";
    ctx.lineJoin = "round";
    ctx.strokeText(text, cxFit, cyFit);
    ctx.fillStyle = color;
    ctx.fillText(text, cxFit, cyFit);
  };

  // Place an annotation label near a screen anchor; returns placement or null.
  // Leader (when displaced) must avoid every disc except ownDisc and every label.
  function placeLabel(text, ax, ay, ownDisc) {
    const tw = measureCss(text, "10px sans-serif");
    for (const rad of [16, 24, 34, 46, 60, 78]) {
      for (let deg = 0; deg < 360; deg += 30) {
        const a = (deg * Math.PI) / 180;
        const cx = ax + Math.cos(a) * rad, cy = ay + Math.sin(a) * rad;
        const rr = { x0: cx - tw / 2 - 2, y0: cy - 7, x1: cx + tw / 2 + 2, y1: cy + 7, t: text };
        if (rr.x0 < 2 || rr.x1 > W - 2 || rr.y0 < 2 || rr.y1 > H - 2) continue;
        if (hitsAny(rr)) continue;
        if (!leaderOk(ax, ay, cx, cy, ownDisc)) continue;
        return { cx, cy, rr };
      }
    }
    return null;
  }
  function drawLeader(ax, ay, bx, by, t, ownRef) {
    const f0 = [(ax - mv.ox) / mv.scale, (ay - mv.oy) / mv.scale];
    const f1 = [(bx - mv.ox) / mv.scale, (by - mv.oy) / mv.scale];
    ctx.beginPath();
    ctx.moveTo(f0[0], f0[1]);
    ctx.lineTo(f1[0], f1[1]);
    ctx.strokeStyle = NEUTRAL;
    ctx.lineWidth = 1 * k;
    ctx.stroke();
    overlayLeaders.push({ ax, ay, bx, by, t, ownRef: ownRef || null });
  }

  // ---- (a) pending-stop annotations (XK-M002/M003): candidate notes, NOT ----
  // numbered discs. Stop 4 (寺下) shares the temple anchor with drawn stop 3, so
  // it gets NO ring (a second symbol at the same coordinate would be the exact
  // "shared coordinate split" XK-M003 forbids) — the note is anchored to the
  // drawn temple disc. 终点 is merged into this note (no separate end marker).
  const pendText = { 1: "登临入口（以现场为准）", 3: "寺下·终点（以现场为准）" };
  for (const pi of layout.pendingStopIndices || []) {
    const text = pendText[pi] || `${inst.data.route.stops[pi].title}（以现场为准）`;
    const truePt = layout.stopsXy[pi];
    const [txScr, tyScr] = toScr(...(inst.toCanvas(truePt[0], truePt[1])));
    const inView = txScr > -20 && txScr < W + 20 && tyScr > -20 && tyScr < H + 20;
    if (!inView) {
      dbg.skipped.push({ kind: "pendingAnnotation", index: pi, reason: "out of viewport (zoom sub-view)" });
      continue;
    }
    // coincides with a drawn stop anchor? (寺下 == 悬空寺 temple node)
    const drawnIdx = (inst.stopPoints || []).findIndex((p, i) => p && !(layout.pendingStopIndices || []).includes(i) &&
      Math.hypot(layout.stopsXy[i][0] - truePt[0], layout.stopsXy[i][1] - truePt[1]) < 1);
    let anchorX, anchorY, ownRef = null, ring = null;
    if (drawnIdx >= 0) {
      const [dx, dy] = toScr(inst.stopPoints[drawnIdx].x, inst.stopPoints[drawnIdx].y);
      let bestD = Infinity;
      for (const d of discsScr) {
        const dd = Math.hypot(d.x - dx, d.y - dy);
        if (dd < bestD) { bestD = dd; ownRef = d; }
      }
      anchorX = dx; anchorY = dy;
    } else {
      // small dotted candidate ring at the candidate point (not a numbered disc)
      ring = { x: txScr, y: tyScr, r: 6, t: text };
      const rf = [(txScr - mv.ox) / mv.scale, (tyScr - mv.oy) / mv.scale];
      ctx.beginPath();
      ctx.arc(rf[0], rf[1], 6 * k, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fill();
      ctx.strokeStyle = NEUTRAL;
      ctx.lineWidth = 1.2 * k;
      ctx.setLineDash([3 * k, 3 * k]);
      ctx.stroke();
      ctx.setLineDash([]);
      overlayRings.push(ring);
      anchorX = txScr; anchorY = tyScr;
    }
    const placed = placeLabel(text, anchorX, anchorY, ownRef || ring);
    if (!placed) {
      dbg.skipped.push({ kind: "pendingAnnotation", index: pi, reason: "no collision-free slot" });
      continue;
    }
    const own = ownRef || ring;
    const dist = Math.hypot(placed.cx - anchorX, placed.cy - anchorY);
    if (dist > own.r + 9) drawLeader(anchorX + (placed.cx - anchorX) / dist * (own.r + 1), anchorY + (placed.cy - anchorY) / dist * (own.r + 1), placed.cx, placed.cy, text, own);
    drawTextFit(text, (placed.cx - mv.ox) / mv.scale, (placed.cy - mv.oy) / mv.scale, 10, "#6b6252");
    overlayLabels.push(placed.rr);
    dbg.pendingAnnotations.push({ index: pi, text, x: placed.cx, y: placed.cy, displaced: dist > own.r + 9 });
  }

  // ---- (b) 崖壁 reference label (XK-M003): OSM has no temple building -------
  // polygon, so no outline is drawn (no fabrication). The cliff polyline nearest
  // the temple node (real OSM geometry) gets a place label in the page's own
  // place-label style, giving the readable cliff/temple relationship.
  {
    const ways = layout.features.cliff || [];
    let best = null;
    const d2seg = (ax, ay, bx, by) => {
      const dx = bx - ax, dy = by - ay;
      const L2 = dx * dx + dy * dy;
      const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((0 - ax) * dx + (0 - ay) * dy) / L2));
      return Math.hypot(0 - (ax + t * dx), 0 - (ay + t * dy));
    };
    ways.forEach((wy) => {
      for (let i = 0; i < wy.length - 1; i += 1) {
        const d = d2seg(wy[i][0], wy[i][1], wy[i + 1][0], wy[i + 1][1]);
        if (!best || d < best.d) best = { d, way: wy };
      }
    });
    if (best) {
      const text = "崖壁";
      const tw = measureCss(text, "10px sans-serif");
      let done = false;
      outer: for (let i = 0; i < best.way.length - 1; i += 1) {
        const [ax0, ay0] = best.way[i], [bx0, by0] = best.way[i + 1];
        const dx = bx0 - ax0, dy = by0 - ay0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len; // unit normal (fit units)
        for (const t of [0.3, 0.5, 0.7]) {
          for (const offPx of [0, 10, -10, 18, -18, 26, -26]) {
            const off = offPx * k;
            const pxFit = ax0 + dx * t + nx * off, pyFit = ay0 + dy * t + ny * off;
            const c0 = inst.toCanvas(pxFit, pyFit);
            const [ax, ay] = toScr(c0[0], c0[1]);
            const rr = { x0: ax - tw / 2 - 2, y0: ay - 7, x1: ax + tw / 2 + 2, y1: ay + 7, t: text };
            if (rr.x0 < 2 || rr.x1 > W - 2 || rr.y0 < 2 || rr.y1 > H - 2) continue;
            if (hitsAny(rr)) continue;
            drawTextFit(text, c0[0], c0[1], 10, "#948b79");
            overlayLabels.push(rr);
            dbg.cliffLabels.push({ text, x: ax, y: ay, nearestSegDistLayout: Math.round(best.d * 10) / 10 });
            done = true;
            break outer;
          }
        }
      }
      if (!done) dbg.skipped.push({ kind: "cliffLabel", reason: "no collision-free slot on nearest cliff way" });
    }
  }

  // ---- (c) screen-fixed compass + scale bar when zoomed (sole owner at ----
  // zoom now: page's world-space pair is gated off by proposal patch P1).
  if (mv.scale > 1.05) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    ctx.arc(W - 30, 30, 16, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,250,238,0.6)";
    ctx.fill();
    ctx.strokeStyle = "rgba(22,33,31,0.3)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W - 30, 19); ctx.lineTo(W - 24.5, 36); ctx.lineTo(W - 30, 33); ctx.lineTo(W - 35.5, 36);
    ctx.closePath();
    ctx.fillStyle = "#16211f";
    ctx.fill();
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", W - 30, 43);
    let barM = 100, barPx = 0;
    for (const m of [100, 50, 25]) {
      barPx = m * 0.625 * fit * mv.scale;
      barM = m;
      if (barPx <= W * 0.35) break;
    }
    ctx.strokeStyle = "#5d564a";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(14, H - 12); ctx.lineTo(14 + barPx, H - 12); ctx.stroke();
    ctx.font = "9px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#5d564a";
    ctx.fillText(`${barM} m`, 14, H - 20);
    ctx.restore();
    dbg.screenFixed = { compass: true, scaleBarMeters: barM, scaleBarPx: Math.round(barPx * 10) / 10 };
  }

  // ---- (d) rendered-coordinate all-pairs collision audit (incl. leaders) ---
  {
    const collisions = [];
    const rects = allLabels().filter((r) => !chromeRects.includes(r));
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        if (rectHit(rects[i], rects[j])) collisions.push({ kind: "label-label", a: rects[i].t, b: rects[j].t });
      }
    }
    for (const r of rects) {
      for (const d of allDiscs()) {
        if (rectDisc(r, d)) collisions.push({ kind: "label-disc", a: r.t, b: `disc@${Math.round(d.x)},${Math.round(d.y)}` });
      }
    }
    const ds = allDiscs();
    for (let i = 0; i < ds.length; i += 1) {
      for (let j = i + 1; j < ds.length; j += 1) {
        if (Math.hypot(ds[i].x - ds[j].x, ds[i].y - ds[j].y) < ds[i].r + ds[j].r + 2) collisions.push({ kind: "disc-disc", a: i, b: j });
      }
    }
    for (const L of overlayLeaders) {
      ds.forEach((d, di) => {
        if (d === L.ownRef) return; // the leader's own anchor symbol is exempt
        if (segDiscDist(L.ax, L.ay, L.bx, L.by, d) <= d.r + 1) collisions.push({ kind: "leader-disc", a: L.t, b: di });
      });
      rects.forEach((r) => {
        if (r.t === L.t) return;
        if (segHitsRect(L.ax, L.ay, L.bx, L.by, r)) collisions.push({ kind: "leader-label", a: L.t, b: r.t });
      });
    }
    for (const r of rects) {
      for (const c of chromeRects) {
        if (rectHit(r, c)) collisions.push({ kind: "label-chrome", a: r.t, b: c.t });
      }
    }
    dbg.collision = {
      space: "rendered screen css px (post-mapView transform), leaders included",
      discs: ds.length, labels: rects.length, leaders: overlayLeaders.length,
      pairsChecked: rects.length * (rects.length - 1) / 2 + rects.length * ds.length + ds.length * (ds.length - 1) / 2,
      collisions
    };
  }

  // ---- (e) legend strip on the second canvas (page-element proposal) -------
  const lg = legendCanvas.getContext("2d");
  const LH = 58;
  legendCanvas.style.width = W + "px";
  legendCanvas.style.height = LH + "px";
  legendCanvas.width = W * dpr;
  legendCanvas.height = LH * dpr;
  lg.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grad = lg.createLinearGradient(0, 0, 0, LH);
  grad.addColorStop(0, "#f5f2e9");
  grad.addColorStop(1, "#f1ede3");
  lg.fillStyle = grad;
  lg.fillRect(0, 0, W, LH);
  lg.strokeStyle = "#d8d2c2";
  lg.lineWidth = 1;
  lg.beginPath(); lg.moveTo(0, 0.5); lg.lineTo(W, 0.5); lg.stroke();

  const legendRects = [];
  const item = (x, y, sampleFn, text, font) => {
    sampleFn(x, y);
    lg.font = font || "10px sans-serif"; // style AFTER the glyph (P026)
    lg.textAlign = "left";
    lg.textBaseline = "middle";
    lg.fillStyle = "#33413d";
    const sx = x + 30;
    lg.fillText(text, sx, y);
    const tw = lg.measureText(text).width;
    legendRects.push({ x0: x, y0: y - 7, x1: sx + tw, y1: y + 7, t: text });
    return sx + tw + 16;
  };
  const sStop = (x, y) => {
    lg.beginPath(); lg.arc(x + 14, y, 6.5, 0, Math.PI * 2);
    lg.fillStyle = "#fff"; lg.fill();
    lg.strokeStyle = "#16211f"; lg.lineWidth = 1.6; lg.stroke();
    lg.fillStyle = "#16211f"; lg.font = "bold 8px sans-serif";
    lg.textAlign = "center"; lg.textBaseline = "middle"; lg.fillText("1", x + 14, y + 0.5);
  };
  const sPending = (x, y) => {
    lg.beginPath(); lg.arc(x + 14, y, 5.5, 0, Math.PI * 2);
    lg.strokeStyle = NEUTRAL; lg.lineWidth = 1.2; lg.setLineDash([3, 3]); lg.stroke(); lg.setLineDash([]);
  };

  let x = 10;
  const y1 = 12, y2 = 31.5, y3 = 49;
  // XK-M002: numbers are STOP order; the route has 4 stops and 12 chapters —
  // the v01 legend's "站点编号=章节顺序" was wrong.
  x = item(x, y1, sStop, "编号＝站点顺序（4站·12章）");
  x = item(x, y1, sPending, "虚线圈＝位置以现场为准");
  x = 10;
  const note2 = "底图 © OpenStreetMap contributors · 站点位置约示";
  lg.font = "8.5px sans-serif";
  lg.textAlign = "left";
  lg.textBaseline = "middle";
  lg.fillStyle = "#8a8172";
  lg.fillText(note2, x, y2);
  legendRects.push({ x0: x, y0: y2 - 6, x1: x + lg.measureText(note2).width, y1: y2 + 6, t: note2 });
  const note3 = "站间未画步行线：景区步道未核实 · 步行以现场标识为准";
  lg.fillText(note3, x, y3);
  legendRects.push({ x0: x, y0: y3 - 6, x1: x + lg.measureText(note3).width, y1: y3 + 6, t: note3 });
  const maxX1 = Math.max(...legendRects.map((r) => r.x1));
  dbg.legend = { w: W, h: LH, rects: legendRects, maxX1: Math.round(maxX1 * 10) / 10, rowOverflow: maxX1 > W - 4 };
  return dbg;
};

const harnessCode = `
window.__qaReady = false;
window.__err = null;
window.onerror = (m, s, l, c, e) => { window.__err = String(e && e.stack || m); };
const params = new URLSearchParams(location.search);
const cssW = Number(params.get("w") || 390);
const stopIndex = Number(params.get("stop") || 0);
const zoom = Number(params.get("zoom") || 1);
const focus = (params.get("focus") || "0,2,3").split(",").map(Number);
const introSel = params.get("intro") === "1";
const route = window.__ROUTE__;
const layout = window.__LAYOUT__;
let pageConfig = null;
const wxStub = new Proxy({}, { get: () => (...a) => undefined });
const run = new Function("require", "getApp", "Page", "wx", "module", "exports", window.__PAGESRC__);
run(
  (p) => ({ routes: [route] }),
  () => ({ globalData: {} }),
  (c) => { pageConfig = c; },
  wxStub,
  { exports: {} },
  {}
);
if (!pageConfig) throw new Error("Page config not captured");
const inst = Object.create(pageConfig);
inst.data = {
  route,
  detail: { layout },
  stopIndex,
  introSelected: introSel,
  playing: false,
  playingMode: "stop",
  tourMode: false,
  tourCompleted: false,
  transcriptOpen: false,
  settingsOpen: false,
  mapZoomed: zoom > 1,
  mapSchematic: false,
  mapGeoFit: true,
  rate: 1,
  musicOn: false
};
inst.setData = (o) => { Object.assign(inst.data, o); };
const w = layout.geoFit;
const aspect = (w.maxY - w.minY) / (w.maxX - w.minX);
const cssH = Math.max(230, Math.min(250, cssW * aspect));
const dpr = 2; // VE-XK-05: canvas backing scale == CDP deviceScaleFactor (PNG 2x)
const cv = document.getElementById("cv");
cv.style.width = cssW + "px";
cv.style.height = cssH + "px";
cv.width = cssW * dpr;
cv.height = cssH * dpr;
inst.canvasCssWidth = cssW;
inst.canvasCssHeight = cssH;
inst.canvasCtx = cv.getContext("2d");
inst.canvasDpr = dpr;
if (zoom > 1) {
  const pts = focus.map((i) => inst.toCanvas(layout.stopsXy[i][0], layout.stopsXy[i][1]));
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  inst.mapView = { scale: zoom, ox: cssW / 2 - cx * zoom, oy: cssH / 2 - cy * zoom };
}
inst.renderMapCanvas();
const overlayDebug = window.__drawProposalOverlay(inst, document.getElementById("lg"));
window.__qa = {
  cssW, cssH, dpr,
  dprNote: "canvas backing scale; equals CDP deviceScaleFactor=2 (PNG pixel size = cssW*2)",
  mapView: inst.mapView || { scale: 1, ox: 0, oy: 0 },
  stopIndex, introSelected: introSel,
  geoDebug: inst.geoDebug || null,
  geoDebugSpace: "fit (pre-mapView) coordinates as drawn by the page; overlay.collision uses rendered screen px",
  stopPoints: inst.stopPoints || null,
  introPoint: inst.introPoint || null,
  overlay: overlayDebug,
  pendingStopIndices: layout.pendingStopIndices || [],
  dataFlags: { mapSchematic: inst.data.mapSchematic, mapGeoFit: inst.data.mapGeoFit, mapHeight: inst.data.mapHeight ?? null }
};
window.__qaReady = true;
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>xuankong-temple map proposal preview 20261008 v02 (route_unverified, no legs, pending stops annotated, no intro marker)</title>
<style>html,body{margin:0;padding:0;background:#f7f4ec}canvas{display:block}</style>
</head>
<body>
<canvas id="cv"></canvas>
<canvas id="lg"></canvas>
<script>window.__ROUTE__ = ${esc(JSON.stringify(route))};</script>
<script>window.__LAYOUT__ = ${esc(JSON.stringify(layout))};</script>
<script>window.__PAGESRC__ = ${esc(JSON.stringify(pageSrc))};</script>
<script>window.__drawProposalOverlay = ${overlayFn.toString()};</script>
<script>${harnessCode}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(outDir, "harness.html"), html);
console.log("harness written:", path.join(outDir, "harness.html"), (html.length / 1024).toFixed(1), "KB");
console.log("injected proposal patches:", appliedPatches.join(", "), "(shared page source untouched)");
console.log("route:", route.id, route.stops.length, "stops (INLINE proposal data, not routes.js); pendingStopIndices:", layout.pendingStopIndices, "; routeLegs:", layout.features.routeLegs.length, "(must be 0); introXy:", layout.introXy ?? "omitted", "; roads:", layout.features.roads.length, "cliff:", layout.features.cliff.length);
