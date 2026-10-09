// Offline renderer-level QA for route-layout-proposal-20260916.json (P019).
// Faithful pure-Node port of miniprogram/miniprogram/pages/route/index.js
// renderGeoLayoutMap + geoStationLabel + drawGeoScene (geo path only), run on
// the REAL device canvas: cssH = clamp(cssW*aspect, 230, 250) per drawMap().
// No deps, no GUI, silent. Text is not glyph-rendered (no CJK font): every
// label paints its measured rect + per-char boxes, and the JSON report maps
// rect -> text. Text width is APPROXIMATED (CJK = fontSize, else 0.5*fontSize)
// — noted in the report; device metrics may differ by a few px.
// Renders (2x supersample for readability; geometry computed in CSS px):
//   map-check-20260916-default-375.png  375x250, initial app state stopIndex=0
//   map-check-20260916-default-390.png  390x250, initial app state stopIndex=0
//   map-check-20260916-zoom-selected-375.png  375x250, mapView scale=2 centered
//      on the Huayan cluster (stops 0/1/2), stop index 1 selected (ring)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const layout = JSON.parse(fs.readFileSync(path.join(here, "route-layout-proposal-20260916.json"), "utf8"))["datong-city"];
const stopTitles = ["华严寺山门", "大雄宝殿", "薄伽教藏殿", "九龙壁外侧", "善化寺"]; // miniprogram data/routes.js datong-city
const INTRO_TITLE = "开场";

// ---------- exact ports of page helpers ----------
function segHitsRect(x0, y0, x1, y1, q) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  const pp = [-dx, dx, -dy, dy];
  const qq = [x0 - q.x0, q.x1 - x0, y0 - q.y0, q.y1 - y0];
  for (let i = 0; i < 4; i += 1) {
    if (Math.abs(pp[i]) < 1e-9) { if (qq[i] < 0) return false; continue; }
    const t = qq[i] / pp[i];
    if (pp[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
const measureText = (text, px) => { // approximation, flagged in report
  let w = 0;
  for (const ch of text) w += (ch.codePointAt(0) > 0x2e7f ? px : px * 0.5);
  return w;
};

// ---------- mini raster canvas (RGB bitmap, CSS px * SS) ----------
const SS = 2;
function makeCanvas(cssW, cssH) {
  const W = Math.round(cssW * SS), H = Math.round(cssH * SS);
  const img = new Uint8Array(W * H * 3);
  const put = (x, y, r, g, b, a = 1) => {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    if (a >= 1) { img[i] = r; img[i + 1] = g; img[i + 2] = b; return; }
    img[i] = Math.round(r * a + img[i] * (1 - a));
    img[i + 1] = Math.round(g * a + img[i + 1] * (1 - a));
    img[i + 2] = Math.round(b * a + img[i + 2] * (1 - a));
  };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const cv = {
    W, H, img,
    grad(c0, c1) { // vertical two-stop gradient over full canvas
      const a = hex(c0), b = hex(c1);
      for (let y = 0; y < H; y += 1) {
        const t = y / (H - 1);
        const r = Math.round(a[0] + (b[0] - a[0]) * t), g = Math.round(a[1] + (b[1] - a[1]) * t), bl = Math.round(a[2] + (b[2] - a[2]) * t);
        for (let x = 0; x < W; x += 1) put(x, y, r, g, bl);
      }
    },
    px(x, y, color, a = 1) { const [r, g, b] = hex(color); put(x, y, r, g, b, a); },
    disc(cx, cy, rad, color, a = 1) {
      const [r, g, b] = hex(color);
      for (let y = -Math.ceil(rad); y <= Math.ceil(rad); y += 1)
        for (let x = -Math.ceil(rad); x <= Math.ceil(rad); x += 1)
          if (x * x + y * y <= rad * rad) put(cx + x, cy + y, r, g, b, a);
    },
    ring(cx, cy, rad, wdt, color, a = 1) {
      const [r, g, b] = hex(color);
      const ro = rad + wdt / 2, ri = Math.max(0, rad - wdt / 2);
      for (let y = -Math.ceil(ro); y <= Math.ceil(ro); y += 1)
        for (let x = -Math.ceil(ro); x <= Math.ceil(ro); x += 1) {
          const d = x * x + y * y;
          if (d <= ro * ro && d >= ri * ri) put(cx + x, cy + y, r, g, b, a);
        }
    },
    line(pts, wdt, color, a = 1, dash = null) {
      const [r, g, b] = hex(color);
      let dashAcc = 0, dashOn = true;
      for (let s = 1; s < pts.length; s += 1) {
        const [ax, ay] = pts[s - 1], [bx, by] = pts[s];
        const len = Math.hypot(bx - ax, by - ay);
        const n = Math.max(1, Math.ceil(len * 2));
        for (let i = 0; i <= n; i += 1) {
          const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
          if (dash) {
            const segLen = len / n;
            dashAcc += segLen;
            const period = dash[0] + dash[1];
            dashOn = (dashAcc % period) < dash[0];
            if (!dashOn) continue;
          }
          if (wdt <= 1.2) put(Math.round(x), Math.round(y), r, g, b, a);
          else this.disc(x, y, wdt / 2, color, a);
        }
      }
    },
    fillPoly(pts, color, a = 1) {
      const [r, g, b] = hex(color);
      const ys = pts.map((p) => p[1]);
      const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
      for (let y = y0; y <= y1; y += 1) {
        const xs = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) / (yj - yi)) * (xj - xi));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2)
          for (let x = Math.max(0, Math.round(xs[k])); x <= Math.min(W - 1, Math.round(xs[k + 1])); x += 1) put(x, y, r, g, b, a);
      }
    },
    rectFill(r0, color, a = 1) {
      const [r, g, b] = hex(color);
      for (let y = Math.max(0, Math.round(r0.y0)); y <= Math.min(H - 1, Math.round(r0.y1)); y += 1)
        for (let x = Math.max(0, Math.round(r0.x0)); x <= Math.min(W - 1, Math.round(r0.x1)); x += 1) put(x, y, r, g, b, a);
    },
    rectOutline(r0, color, a = 1) {
      this.line([[r0.x0, r0.y0], [r0.x1, r0.y0], [r0.x1, r0.y1], [r0.x0, r0.y1], [r0.x0, r0.y0]], 1, color, a);
    },
    sample(x, y) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 3; return [img[i], img[i + 1], img[i + 2]]; },
    writePng(file) {
      const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
      const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
      const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, crc]); };
      const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
      const rawScan = Buffer.alloc((W * 3 + 1) * H);
      for (let y = 0; y < H; y += 1) { rawScan[y * (W * 3 + 1)] = 0; Buffer.from(img.buffer, y * W * 3, W * 3).copy(rawScan, y * (W * 3 + 1) + 1); }
      const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(rawScan, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
      fs.writeFileSync(path.join(here, file), png);
    },
  };
  return cv;
}

// ---------- the ported render pipeline ----------
function render(name, file, cssW, mv, stopIndex, introSelected) {
  const w = layout.geoFit;
  const winW = w.maxX - w.minX, winH = w.maxY - w.minY;
  const aspect = winH / winW;
  const cssH = Math.max(230, Math.min(250, cssW * aspect)); // drawMap() rule
  const scale = Math.min(cssW / winW, cssH / winH);
  const padX = (cssW / scale - winW) / 2, padY = (cssH / scale - winH) / 2;
  const t = { minX: w.minX - padX, minY: w.minY - 170 - padY, maxX: w.maxX + padX, maxY: w.maxY - 170 + padY, scale };
  const toCanvas = (x, y) => [(x - t.minX) * t.scale, (y - 170 - t.minY) * t.scale];
  const S = (p) => [p[0] * SS, p[1] * SS]; // css -> bitmap
  const fitToScr = (x, y) => [mv.ox + x * mv.scale, mv.oy + y * mv.scale];

  const cv = makeCanvas(cssW, cssH);
  const f = layout.features || {};
  const R_STOP = 12 / mv.scale, R_INTRO = 9 / mv.scale;
  const R_SEL = 13 / mv.scale, R_RING = 16.5 / mv.scale;
  const isSel = (m) => m.kind === "stop" && m.i === stopIndex && !introSelected;
  const outerScr = (m) => (m.kind === "intro" ? 9 : isSel(m) ? 16.5 : 12);

  const items = layout.stopsXy.map((xy, i) => {
    const p = toCanvas(xy[0], xy[1]);
    return { kind: "stop", i, tx: p[0], ty: p[1], x: p[0], y: p[1] };
  });
  if (layout.introXy) {
    const p = toCanvas(layout.introXy[0], layout.introXy[1]);
    items.unshift({ kind: "intro", i: -1, tx: p[0], ty: p[1], x: p[0], y: p[1] });
  }
  const scr = items.map((m) => ({ m, x: mv.ox + m.tx * mv.scale, y: mv.oy + m.ty * mv.scale, dx: 0, dy: 0 }));
  let iterations = 0;
  for (let it = 0; it < 240; it += 1) {
    let moved = false;
    for (let i = 0; i < scr.length; i += 1) {
      for (let j = i + 1; j < scr.length; j += 1) {
        const a = scr[i], b = scr[j];
        const minSep = outerScr(a.m) + outerScr(b.m) + 6;
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= minSep) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        const pxx = -dy / d, pyy = dx / d;
        const push = (minSep - d) / 2 + 0.5;
        a.x -= pxx * push; a.y -= pyy * push; a.dx -= pxx * push; a.dy -= pyy * push;
        b.x += pxx * push; b.y += pyy * push; b.dx += pxx * push; b.dy += pyy * push;
        moved = true;
      }
    }
    iterations = it + 1;
    if (!moved) break;
  }
  scr.forEach((s) => {
    s.m.x = (s.x - mv.ox) / mv.scale;
    s.m.y = (s.y - mv.oy) / mv.scale;
    s.m.displaced = Math.abs(s.dx) + Math.abs(s.dy) > 1;
  });
  const markers = items.map((m) => ({ x: m.x, y: m.y, r: (m.kind === "intro" ? R_INTRO : isSel(m) ? R_RING : R_STOP) + 3 / mv.scale }));
  const labelRects = [];
  const hitsRect = (rr) =>
    labelRects.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1)) ||
    markers.some((mm) => !(rr.x1 < mm.x - mm.r || rr.x0 > mm.x + mm.r || rr.y1 < mm.y - mm.r || rr.y0 > mm.y + mm.r));

  // drawGeoScene
  cv.grad("#f7f4ec", "#f1ede3");
  (f.green || []).forEach((g) => cv.fillPoly(g.map((p) => S(toCanvas(p[0], p[1]))), "#dfe5d3"));
  (f.water || []).forEach((p) => {
    const q = p.map((pt) => S(toCanvas(pt[0], pt[1])));
    cv.fillPoly(q, "#b3c4cd");
    cv.line([...q, q[0]], 0.8 * SS, "#8ea7b3");
  });
  (f.waterLines || []).forEach((l) => cv.line(l.pts.map((p) => S(toCanvas(p[0], p[1]))), 1.6 * SS, "#8ea7b3"));
  (f.buildings || []).forEach((b) => {
    const q = b.pts.map((pt) => S(toCanvas(pt[0], pt[1])));
    cv.fillPoly(q, "#dfd8c6");
    cv.line([...q, q[0]], 0.8 * SS, "#c8bfa9");
  });
  (f.roads || []).forEach((r) => cv.line(r.map((p) => S(toCanvas(p[0], p[1]))), 0.9 * SS, "#b0a89a"));
  // NOTE: f.plazas intentionally not drawn — the page renderer has no plaza layer.
  // compass + scale bar
  cv.disc((cssW - 30) * SS, 30 * SS, 16 * SS, "#fffaee", 0.6);
  cv.ring((cssW - 30) * SS, 30 * SS, 16 * SS, 1.5 * SS, "#16211f", 0.3);
  cv.fillPoly([[(cssW - 30) * SS, 19 * SS], [(cssW - 24.5) * SS, 36 * SS], [(cssW - 30) * SS, 33 * SS], [(cssW - 35.5) * SS, 36 * SS]], "#16211f");
  cv.rectFill({ x0: (cssW - 32) * SS, y0: 40 * SS, x1: (cssW - 28) * SS, y1: 46 * SS }, "#16211f"); // "N" glyph stub
  const bar = 100 * 0.625 * t.scale;
  cv.line([[14 * SS, (cssH - 12) * SS], [(14 + bar) * SS, (cssH - 12) * SS]], 1.2 * SS, "#5d564a");
  cv.rectFill({ x0: 14 * SS, y0: (cssH - 23) * SS, x1: (14 + 26) * SS, y1: (cssH - 17) * SS }, "#5d564a", 0.55); // "100 m" stub

  // routeLegs: casing then main stroke (joinLegIndex absent -> all solid)
  (f.routeLegs || []).forEach((leg) => {
    cv.line(leg.map((p) => S(toCanvas(p[0], p[1]))), 4.8 * SS, "#fffcf4", 0.85);
  });
  (f.routeLegs || []).forEach((leg, i) => {
    const dash = i === f.joinLegIndex ? [4 * SS, 4 * SS] : null;
    cv.line(leg.map((p) => S(toCanvas(p[0], p[1]))), (i === f.joinLegIndex ? 1.6 : 2.6) * SS, "#a83d31", 1, dash);
  });

  // station label reservation pass (dry)
  const intro = items.find((m) => m.kind === "intro");
  const stops = items.filter((m) => m.kind === "stop");
  stops.slice().sort((a, b) => a.x - b.x).forEach((m, i) => { m.side = i % 2 === 0 ? "above" : "below"; });

  const stationLabels = [];
  function stationLabel(m, title, markerR, dry) {
    const k = 1 / mv.scale;
    const fontFit = 11 * k;
    const tw = measureText(title, fontFit);
    const W = cssW, H = cssH;
    const vx0 = -mv.ox / mv.scale, vx1 = (W - mv.ox) / mv.scale;
    const vy0 = -mv.oy / mv.scale, vy1 = (H - mv.oy) / mv.scale;
    const mg = 14 * k;
    if (m.x < vx0 - mg || m.x > vx1 + mg || m.y < vy0 - mg || m.y > vy1 + mg) {
      if (!dry) stationLabels.push({ text: title, skippedOffCanvas: true });
      return;
    }
    let dy = 0, tx = 0, lead = false, rr = null, passUsed = 0, slotInfo = null;
    if (!dry && m.slot) {
      ({ tx, dy, lead, rr, passUsed, slotInfo } = m.slot);
    } else {
      const hitsLabels = (r2) => labelRects.some((p) => !(r2.x1 < p.x0 || r2.x0 > p.x1 || r2.y1 < p.y0 || r2.y0 > p.y1));
      const hitsMarkers = (r2) => markers.some((mm) => !(r2.x1 < mm.x - mm.r || r2.x0 > mm.x + mm.r || r2.y1 < mm.y - mm.r || r2.y0 > mm.y + mm.r));
      const dys = (m.side === "above" ? [-26, -40, -54, 24, 36, 50] : [24, 36, 50, -26, -40, -54]).map((v) => v * k);
      const xos = [0, -20, 20, -36, 36].map((v) => v * k);
      for (let pass = 0; pass < 2 && !rr; pass += 1) {
        for (let di = 0; di < dys.length && !rr; di += 1) {
          for (let xi = 0; xi < xos.length && !rr; xi += 1) {
            const x = Math.max(vx0 + 4 * k, Math.min(vx1 - tw - 4 * k, m.x - tw / 2 + xos[xi]));
            const cand = { x0: x - 2 * k, y0: m.y + dys[di] - 8 * k, x1: x + tw + 2 * k, y1: m.y + dys[di] + 8 * k };
            if (cand.y0 < vy0 + 2 * k || cand.y1 > vy1 - 2 * k) continue;
            if (hitsMarkers(cand)) continue;
            if (pass === 0 && hitsLabels(cand)) continue;
            const cx = x + tw / 2;
            const needLead = Math.abs(dys[di]) >= 34 * k || Math.abs(cx - m.x) > 8 * k;
            if (needLead) {
              const ly0 = m.y + (dys[di] < 0 ? -(markerR + k) : markerR + k);
              const ly1 = m.y + dys[di] + (dys[di] < 0 ? 8 * k : -8 * k);
              const blocked = markers.some((mm) =>
                (mm.x !== m.x || mm.y !== m.y) &&
                segHitsRect(m.x, ly0, cx, ly1, { x0: mm.x - mm.r, y0: mm.y - mm.r, x1: mm.x + mm.r, y1: mm.y + mm.r }));
              if (blocked) continue;
            }
            rr = cand; dy = dys[di]; tx = cx; lead = needLead; passUsed = pass;
            slotInfo = { dyLevel: dys[di] / k, xoLevel: (xos[xi] / k) };
            rr.t = title;
            labelRects.push(cand);
          }
        }
      }
      if (!rr) {
        dy = (m.side === "above" ? -68 : 64) * k;
        if (m.y + dy - 8 * k < vy0 + 2 * k || m.y + dy + 8 * k > vy1 - 2 * k) dy = -dy;
        const ly = Math.max(vy0 + 10 * k, Math.min(vy1 - 10 * k, m.y + dy));
        dy = ly - m.y;
        tx = Math.max(vx0 + 4 * k + tw / 2, Math.min(vx1 - tw / 2 - 4 * k, m.x));
        rr = { x0: tx - tw / 2 - 2 * k, y0: ly - 8 * k, x1: tx + tw / 2 + 2 * k, y1: ly + 8 * k, t: title };
        lead = true; slotInfo = { lastResort: true };
        labelRects.push(rr);
      }
      if (dry) { m.slot = { tx, dy, lead, rr, passUsed, slotInfo }; return; }
    }
    // paint: leader, halo rect, per-char boxes
    if (lead) {
      const y0 = m.y + (dy < 0 ? -(markerR + k) : markerR + k);
      const y1 = m.y + dy + (dy < 0 ? 8 * k : -8 * k);
      cv.line([S(fitToScr(m.x, y0)), S(fitToScr(tx, y1))], k * mv.scale * SS, "#b0a896");
    }
    const sr = { x0: 0, y0: 0, x1: 0, y1: 0 };
    [sr.x0, sr.y0] = fitToScr(rr.x0, rr.y0); [sr.x1, sr.y1] = fitToScr(rr.x1, rr.y1);
    const srS = { x0: sr.x0 * SS, y0: sr.y0 * SS, x1: sr.x1 * SS, y1: sr.y1 * SS };
    cv.rectFill(srS, "#f7f4ec", 0.85); // halo
    cv.rectOutline(srS, "#33413d", 0.9);
    let cxp = (rr.x0 + 2 * k);
    for (const ch of title) {
      const cw = (ch.codePointAt(0) > 0x2e7f ? fontFit : fontFit * 0.5);
      const [bx0] = fitToScr(cxp, 0); const [bx1] = fitToScr(cxp + cw, 0);
      const [, byc] = fitToScr(0, m.y + dy);
      cv.rectFill({ x0: bx0 * SS, y0: (byc - 4.4 * k * mv.scale) * SS, x1: bx1 * SS, y1: (byc + 4.4 * k * mv.scale) * SS }, "#33413d", 0.45);
      cxp += cw;
    }
    stationLabels.push({ text: title, rectScreenPx: sr, dy, lead, pass: passUsed, ...slotInfo, discDisplaced: !!m.displaced });
  }

  if (intro) stationLabel(intro, INTRO_TITLE, R_INTRO, true);
  stops.forEach((m) => stationLabel(m, stopTitles[m.i], R_STOP, true));

  // place labels
  const zoomed = mv.scale > 1.15;
  const placePlaced = [], placeDropped = [];
  (f.labels || []).forEach((l) => {
    if (l.zoomOnly && !zoomed) { placeDropped.push({ text: l.text, reason: "zoomOnly@scale1" }); return; }
    const [x, y] = toCanvas(l.p[0], l.p[1]);
    const tw = measureText(l.text, 10);
    const rr = { x0: x - tw / 2 - 1, y0: y - 7, x1: x + tw / 2 + 1, y1: y + 7 };
    const v0x = -mv.ox / mv.scale, v1x = (cssW - mv.ox) / mv.scale;
    const v0y = -mv.oy / mv.scale, v1y = (cssH - mv.oy) / mv.scale;
    if (rr.x0 < v0x + 2 || rr.x1 > v1x - 2 || rr.y0 < v0y + 2 || rr.y1 > v1y - 2) { placeDropped.push({ text: l.text, reason: "outsideVisibleWindow" }); return; }
    if (hitsRect(rr)) { placeDropped.push({ text: l.text, reason: "collision" }); return; }
    rr.t = l.text;
    labelRects.push(rr);
    const [sx0, sy0] = fitToScr(rr.x0, rr.y0), [sx1, sy1] = fitToScr(rr.x1, rr.y1);
    cv.rectFill({ x0: sx0 * SS, y0: sy0 * SS, x1: sx1 * SS, y1: sy1 * SS }, "#f7f4ec", 0.7);
    cv.rectOutline({ x0: sx0 * SS, y0: sy0 * SS, x1: sx1 * SS, y1: sy1 * SS }, "#948b79", 0.9);
    placePlaced.push({ text: l.text, rectScreenPx: { x0: sx0, y0: sy0, x1: sx1, y1: sy1 }, zoomOnly: !!l.zoomOnly });
  });

  // leaders for displaced markers
  const leaders = [];
  items.forEach((m) => {
    if (!m.displaced) return;
    cv.line([S(fitToScr(m.tx, m.ty)), S(fitToScr(m.x, m.y))], 1 * SS, "#a83d31", 1, [3 * SS, 3 * SS]);
    leaders.push({ key: m.kind === "intro" ? "intro" : `s${m.i}`, fromScreenPx: fitToScr(m.tx, m.ty), toScreenPx: fitToScr(m.x, m.y) });
  });

  // intro disc
  if (intro) {
    const [ix, iy] = fitToScr(intro.x, intro.y);
    cv.disc(ix * SS, iy * SS, R_INTRO * mv.scale * SS, introSelected ? "#a83d31" : "#ffffff");
    cv.ring(ix * SS, iy * SS, R_INTRO * mv.scale * SS, (introSelected ? 2.2 : 1.6) * SS, "#a83d31");
    cv.rectFill({ x0: (ix - 3) * SS, y0: (iy - 4) * SS, x1: (ix + 3) * SS, y1: (iy + 4) * SS }, introSelected ? "#ffffff" : "#a83d31"); // 起 stub
  }
  // stop discs
  stops.forEach((m) => {
    const active = isSel(m);
    const [mx, my] = fitToScr(m.x, m.y);
    if (active) cv.ring(mx * SS, my * SS, R_RING * mv.scale * SS, 2.5 * SS, "#a83d31");
    cv.disc(mx * SS, my * SS, (active ? R_SEL : R_STOP) * mv.scale * SS, active ? "#a83d31" : "#ffffff");
    cv.ring(mx * SS, my * SS, (active ? R_SEL : R_STOP) * mv.scale * SS, 2 * SS, "#16211f");
    cv.rectFill({ x0: (mx - 3) * SS, y0: (my - 4.5) * SS, x1: (mx + 3) * SS, y1: (my + 4.5) * SS }, active ? "#ffffff" : "#16211f"); // numeral stub
  });
  // station label paint pass (page paints intro first, then stops)
  if (intro) stationLabel(intro, INTRO_TITLE, R_INTRO, false);
  stops.forEach((m) => stationLabel(m, stopTitles[m.i], R_STOP, false));

  cv.writePng(file);

  // ---------- QA assertions on final geometry ----------
  const discs = items.map((m) => {
    const [sx, sy] = fitToScr(m.x, m.y);
    return { key: m.kind === "intro" ? "intro" : `s${m.i}`, xScreenPx: sx, yScreenPx: sy, outerPx: outerScr(m), displaced: !!m.displaced, sel: isSel(m) };
  });
  const pairMargins = [];
  for (let i = 0; i < discs.length; i += 1)
    for (let j = i + 1; j < discs.length; j += 1) {
      const a = discs[i], b = discs[j];
      const d = Math.hypot(b.xScreenPx - a.xScreenPx, b.yScreenPx - a.yScreenPx);
      const required = a.outerPx + b.outerPx + 6;
      pairMargins.push({ pair: `${a.key}-${b.key}`, distPx: +d.toFixed(1), requiredPx: required, marginPx: +(d - required).toFixed(1) });
    }
  const minPairMargin = Math.min(...pairMargins.map((p) => p.marginPx));
  // label-vs-marker bbox test (same shape as page hitsMarkers)
  const markerBoxes = markers.map((mm) => { const [sx, sy] = fitToScr(mm.x, mm.y); const r = mm.r * mv.scale; return { x0: sx - r, y0: sy - r, x1: sx + r, y1: sy + r }; });
  const placedStationRects = stationLabels.filter((l) => !l.skippedOffCanvas).map((l) => l.rectScreenPx);
  const labelHitsMarker = placedStationRects.some((rr) => markerBoxes.some((b) => !(rr.x1 < b.x0 || rr.x0 > b.x1 || rr.y1 < b.y0 || rr.y0 > b.y1)));
  const labelsOffCanvas = stationLabels.filter((l) => !l.skippedOffCanvas)
    .filter((l) => l.rectScreenPx.x0 < -0.6 || l.rectScreenPx.y0 < -0.6 || l.rectScreenPx.x1 > cssW + 0.6 || l.rectScreenPx.y1 > cssH + 0.6)
    .map((l) => l.text);
  const visibleDiscs = discs.filter((d) => d.xScreenPx > -14 && d.xScreenPx < cssW + 14 && d.yScreenPx > -14 && d.yScreenPx < cssH + 14);
  // pixel probes: stroke/ring color at 4 cardinal points just inside the
  // symbol edge (dark stop outline / red intro outline / red selected ring).
  // Each point checks a 3x3 bitmap neighborhood so a 1px leader line crossing
  // the ring (the page paints label leaders after discs — faithful) or a 1px
  // scanline-truncation crack in this offline rasterizer cannot false-fail it.
  // Discs whose probe points fall off-canvas are skipped (recorded).
  const probeSkipped = [];
  const probeOk = discs.every((d) => {
    const conf = d.key === "intro" ? { c: [168, 61, 49], r: 9 } : d.sel ? { c: [168, 61, 49], r: 16.5 } : { c: [22, 33, 31], r: 12 };
    let hit = 0, valid = 0;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ux, uy]) => {
      const bx = (d.xScreenPx + ux * conf.r * 0.96) * SS, by = (d.yScreenPx + uy * conf.r * 0.96) * SS;
      let found = null;
      for (let dy = -1; dy <= 1 && !found; dy += 1)
        for (let dx = -1; dx <= 1 && !found; dx += 1) {
          const c = cv.sample(bx + dx, by + dy);
          if (c) found = found || (Math.abs(c[0] - conf.c[0]) < 28 && Math.abs(c[1] - conf.c[1]) < 28 && Math.abs(c[2] - conf.c[2]) < 28);
        }
      const anyOnCanvas = cv.sample(bx, by) !== null;
      if (anyOnCanvas) { valid += 1; if (found) hit += 1; }
    });
    if (valid < 4) { probeSkipped.push(d.key); return true; } // off-canvas: geometry asserts still apply, pixel probe n/a
    return hit >= 2;
  });
  const assertions = {
    pairsSeparated: minPairMargin >= -0.05,
    stationLabelsClearOfMarkers: !labelHitsMarker,
    stationLabelsOnCanvas: labelsOffCanvas.length === 0,
    stationLabelsPlacedForVisibleDiscs: placedStationRects.length >= visibleDiscs.length,
    discPixelProbes: probeOk,
  };
  const pass = Object.values(assertions).every(Boolean);
  return {
    name, file, cssW, cssH, bitmap: `${cv.W}x${cv.H} (@2x)`, mapView: mv, stopIndex, introSelected,
    fitScalePxPerUnit: +t.scale.toFixed(4), spreadIterations: iterations,
    discs, pairMargins, minPairMarginPx: minPairMargin,
    stationLabels, placeLabels: { placed: placePlaced, dropped: placeDropped }, leaders,
    pixelProbeSkippedOffCanvas: probeSkipped,
    assertions, pass,
  };
}

const results = [
  render("default-375", "map-check-20260916-default-375.png", 375, { scale: 1, ox: 0, oy: 0 }, 0, false),
  render("default-390", "map-check-20260916-default-390.png", 390, { scale: 1, ox: 0, oy: 0 }, 0, false),
  (() => {
    // mapView operates on CANVAS space (after toCanvas fit), so the zoom
    // center must be converted with the same fit math (cssW=375 -> cssH=250).
    const w = layout.geoFit, winW = w.maxX - w.minX, winH = w.maxY - w.minY;
    const fitScale = Math.min(375 / winW, 250 / winH);
    const padX = (375 / fitScale - winW) / 2, padY = (250 / fitScale - winH) / 2;
    const minX = w.minX - padX, minY = w.minY - 170 - padY;
    const toC = (x, y) => [(x - minX) * fitScale, (y - 170 - minY) * fitScale];
    const c = toC(
      (layout.stopsXy[0][0] + layout.stopsXy[1][0] + layout.stopsXy[2][0]) / 3,
      (layout.stopsXy[0][1] + layout.stopsXy[1][1] + layout.stopsXy[2][1]) / 3);
    const scale = 2;
    const mv = { scale, ox: 375 / 2 - c[0] * scale, oy: 125 - c[1] * scale };
    return render("zoom2-selected-s2-375", "map-check-20260916-zoom-selected-375.png", 375, mv, 1, false);
  })(),
];

const report = {
  checkVersion: "20260916-v01 (P019 renderer-level: real canvas, ported page pipeline)",
  source: "route-layout-proposal-20260916.json + miniprogram/miniprogram/pages/route/index.js renderGeoLayoutMap/geoStationLabel/drawGeoScene (ported verbatim)",
  canvasRule: "cssH = clamp(cssW*aspect,230,250); aspect=650/762.6 -> 375x250 and 390x250 real canvases",
  textMeasureNote: "text width approximated: CJK glyph = fontSize, other = 0.5*fontSize; PNG draws label rects + per-char boxes (no CJK glyphs in the offline rasterizer). Device measureText may differ by a few px; slot escalation absorbs it.",
  initialStateNote: "the app boots with stopIndex=0 (first stop selected, ring shown); default renders use that real initial state.",
  plazasNote: "features.plazas exists in data but the page renderer has no plaza layer (verified by grep); not drawn here either.",
  renders: results,
  allPass: results.every((r) => r.pass),
};
fs.writeFileSync(path.join(here, "map-render-check-20260916.json"), JSON.stringify(report, null, 1));
results.forEach((r) => {
  console.log(`${r.name}: ${r.cssW}x${r.cssH} iters=${r.spreadIterations} minPairMargin=${r.minPairMarginPx}px stationLabels=${r.stationLabels.filter((l) => !l.skippedOffCanvas).length} placed=${r.placeLabels.placed.length} dropped=${r.placeLabels.dropped.length} pass=${r.pass}`);
  if (!r.pass) console.log("  FAILED:", JSON.stringify(r.assertions));
});
console.log("allPass:", report.allPass);
