// Offline raster preview of datong-city-geo-20260915.json for geometry QA.
// Pure-Node mini renderer (zlib PNG writer + scanline fill + DDA lines) —
// no external deps, no GUI, silent. Output: map-preview-20260915.png (960x680,
// 1px = 1 canvas unit, north up). Labels render as small crosses (position QA
// only; real text is drawn by the miniprogram page).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const geo = JSON.parse(fs.readFileSync(path.join(here, "datong-city-geo-20260915.json"), "utf8"));
const BB = geo.meta.bbox;
const lat0 = (BB.minLat + BB.maxLat) / 2, lon0 = (BB.minLon + BB.maxLon) / 2;
const KX = 111320 * Math.cos((lat0 * Math.PI) / 180), KY = 110574, S0 = 0.625;
const toPx = (lon, lat) => [480 + (lon - lon0) * KX * S0, 340 + (lat0 - lat) * KY * S0];

const W = 960, H = 680;
const img = new Uint8Array(W * H * 3);
const fill = (r, g, b) => { for (let i = 0; i < W * H; i += 1) { img[i * 3] = r; img[i * 3 + 1] = g; img[i * 3 + 2] = b; } };
const px = (x, y, r, g, b) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; img[i] = r; img[i + 1] = g; img[i + 2] = b; };
const disc = (cx, cy, rad, r, g, b) => { for (let y = -rad; y <= rad; y += 1) for (let x = -rad; x <= rad; x += 1) if (x * x + y * y <= rad * rad) px(cx + x, cy + y, r, g, b); };
const ring = (cx, cy, rad, r, g, b) => { for (let y = -rad - 1; y <= rad + 1; y += 1) for (let x = -rad - 1; x <= rad + 1; x += 1) { const d = x * x + y * y; if (d <= rad * rad && d >= (rad - 1.6) * (rad - 1.6)) px(cx + x, cy + y, r, g, b); } };
const line = (a, b, wdt, cr, cg, cb) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
  for (let i = 0; i <= n; i += 1) { const x = a[0] + (b[0] - a[0]) * (i / n), y = a[1] + (b[1] - a[1]) * (i / n); if (wdt <= 1) px(x, y, cr, cg, cb); else disc(x, y, wdt / 2, cr, cg, cb); }
};
const poly = (pts, wdt, cr, cg, cb) => { for (let i = 1; i < pts.length; i += 1) line(pts[i - 1], pts[i], wdt, cr, cg, cb); };
const fillPoly = (pts, cr, cg, cb) => {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y += 1) {
    const xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) / (yj - yi)) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x <= Math.min(W - 1, Math.round(xs[k + 1])); x += 1) px(x, y, cr, cg, cb);
  }
};

fill(0xe9, 0xe1, 0xcc); // sandstone base (Yungang house palette)
geo.waterAreas.forEach((a) => fillPoly(a.map((p) => toPx(p[0], p[1])), 0x9f, 0xbd, 0xd4));
geo.waterLines.forEach((w) => poly(w.pts.map((p) => toPx(p[0], p[1])), 3, 0x8f, 0xad, 0xc4));
geo.greens.forEach((g) => fillPoly(g.pts.map((p) => toPx(p[0], p[1])), 0xc2, 0xd4, 0xa4));
geo.plazas.forEach((p) => fillPoly(p.pts.map((q) => toPx(q[0], q[1])), 0xdd, 0xd2, 0xb4));
geo.roads.forEach((rd) => poly(rd.pts.map((p) => toPx(p[0], p[1])), 1.4, 0xb8, 0xac, 0x92));
geo.buildings.forEach((b) => { fillPoly(b.pts.map((p) => toPx(p[0], p[1])), 0x7a, 0x5c, 0x3e); });
geo.routeLegs.forEach((l) => poly(l.map((p) => toPx(p[0], p[1])), 3, 0xa4, 0x3b, 0x2a));
geo.labels.forEach((l) => { const [x, y] = toPx(l.lon, l.lat); line([x - 3, y], [x + 3, y], 1, 0x55, 0x44, 0x33); line([x, y - 3], [x, y + 3], 1, 0x55, 0x44, 0x33); });
geo.stations.forEach((s) => {
  const [x, y] = toPx(s.lon, s.lat);
  if (s.key === "intro") { ring(x, y, 7, 0x2f, 0x26, 0x1c); disc(x, y, 3, 0x2f, 0x26, 0x1c); }
  else { disc(x, y, 8, 0xf5, 0xef, 0xe2); ring(x, y, 8, 0x2f, 0x26, 0x1c); }
});

// PNG writer (8-bit RGB, no filter)
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, crc]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
const rawScan = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y += 1) { rawScan[y * (W * 3 + 1)] = 0; Buffer.from(img.buffer, y * W * 3, W * 3).copy(rawScan, y * (W * 3 + 1) + 1); }
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(rawScan, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
fs.writeFileSync(path.join(here, "map-preview-20260915.png"), png);
console.log("wrote map-preview-20260915.png", (png.length / 1024).toFixed(1), "KB");
