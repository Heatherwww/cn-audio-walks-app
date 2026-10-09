// datong-wall map render evidence 2026-09-22 (site-wall 通道重出图).
// 沿用 2026-09-16 双层证据结构（P024 分层互不顶替），本轮差异：
//   L2 DEBUG renderer: 新增标签↔编号盘避让（确定性候选偏移 + 算术可复算的
//     碰撞记录），修复旧调试渲染器"和阳门标签压 5 盘 / 东南角楼(区域)标签压 3 盘
//     （默认与 zoom 两态）"的已知局限（VE-WA-01；旧验证报告 §7'zoom 态无此压叠'
//     失实，旧目录只读，更正写入 map-validation-20260922-v01.md）。
//   L3 PAGE harness: 逐字页面模块 + 真实 routes.js 双数据变体——
//     current=现行生产数据（第5站标题"和阳门下城"，如实记录 VE-WA-04 现状）；
//     proposed=仅将 stops[4].title 改"和阳门"的提案数据（route-layout-proposal-
//     20260922.json proposedRouteText 第 1 项），演示修订后效果。共享文件不动。
// Silent run: headless Edge with --mute-audio, profile inside the output dir.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../../..");
const layout = JSON.parse(fs.readFileSync(path.join(here, "route-layout-proposal-20260922.json"), "utf8"))["datong-wall"];
if (!layout.anchorOnly || layout.stopsXy !== null) throw new Error("proposal must be anchorOnly with stopsXy null");
const pageSrc = fs.readFileSync(path.join(root, "miniprogram/miniprogram/pages/route/index.js"), "utf8");
const store = createRequire(path.join(root, "miniprogram/miniprogram/data/routes.js"))(path.join(root, "miniprogram/miniprogram/data/routes.js"));
const routeCurrent = (store.routes || store).find((r) => r.id === "datong-wall");
if (!routeCurrent) throw new Error("datong-wall route not found in store");
if (!routeCurrent.stops.every((s) => Array.isArray(s.xy))) throw new Error("schematic fallback needs route.stops[].xy in routes.js");
if (routeCurrent.stops[4].title !== "和阳门下城") throw new Error("expected current stop5 title 和阳门下城 (VE-WA-04 baseline changed?)");
const routeProposed = JSON.parse(JSON.stringify(routeCurrent));
routeProposed.stops[4].title = "和阳门"; // proposedRouteText 第1项；其余字段逐字节不变

const outDir = path.join(here, "render-shots-20260922");
fs.mkdirSync(outDir, { recursive: true });
const esc = (s) => s.replace(/<\/script/gi, "<\\/script");

// ── L2 debug page: standalone renderer over the proposal's canvas-xy data ─
const debugCode = `
window.__qaReady = false;
window.__err = null;
window.onerror = (m, s, l, c, e) => { window.__err = String(e && e.stack || m); };
const params = new URLSearchParams(location.search);
const cssW = Number(params.get("w") || 390);
const zoom = Number(params.get("zoom") || 1);
const L = window.__LAYOUT__;
const f = L.features;
const gf = L.geoFit;
const winW = gf.maxX - gf.minX, winH = gf.maxY - gf.minY;
const cssH = Math.max(230, Math.min(250, cssW * (winH / winW)));
const dpr = 3;
const cv = document.getElementById("cv");
cv.style.width = cssW + "px"; cv.style.height = cssH + "px";
cv.width = cssW * dpr; cv.height = cssH * dpr;
const ctx = cv.getContext("2d");
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
const scale0 = Math.min(cssW / winW, cssH / winH);
const padX = (cssW / scale0 - winW) / 2, padY = (cssH / scale0 - winH) / 2;
const t = { minX: gf.minX - padX, minY: gf.minY - 170 - padY, scale: scale0 };
let mv = { scale: 1, ox: 0, oy: 0 };
const toC = (x, y) => [mv.ox + (x - t.minX) * t.scale * mv.scale, mv.oy + (y - 170 - t.minY) * t.scale * mv.scale];
if (zoom > 1) {
  const a = L.anchorCandidates.find((c) => c.key === "intro");
  const p = [(a.xy[0] - t.minX) * t.scale, (a.xy[1] - 170 - t.minY) * t.scale];
  mv = { scale: zoom, ox: cssW / 2 - p[0] * zoom, oy: cssH / 2 - p[1] * zoom };
}
const grad = ctx.createLinearGradient(0, 0, 0, cssH);
grad.addColorStop(0, "#f7f4ec"); grad.addColorStop(1, "#f1ede3");
ctx.fillStyle = grad; ctx.fillRect(0, 0, cssW, cssH);
const trace = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = toC(p[0], p[1]); if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); }); };
const fillPoly = (pts, color) => { if (!pts || pts.length < 3) return; trace(pts); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };
const strokeLine = (pts, color, width, dash) => { if (!pts || pts.length < 2) return; trace(pts); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
(f.green || []).forEach((g) => fillPoly(g, "#dfe5d3"));
(f.water || []).forEach((p) => { fillPoly(p, "#b3c4cd"); if (p.length >= 3) { trace(p); ctx.closePath(); ctx.strokeStyle = "#8ea7b3"; ctx.lineWidth = 0.8; ctx.stroke(); } });
(f.waterLines || []).forEach((l) => strokeLine(l.pts, "#8ea7b3", 1.6));
(f.buildings || []).forEach((b) => { fillPoly(b.pts, "#dfd8c6"); if (b.pts.length >= 3) { trace(b.pts); ctx.closePath(); ctx.strokeStyle = "#c8bfa9"; ctx.lineWidth = 0.8; ctx.stroke(); } });
(f.plazas || []).forEach((p) => { fillPoly(p.pts, "#e8e2d2"); if (p.pts.length >= 3) { trace(p.pts); ctx.closePath(); ctx.strokeStyle = "#d3c9b2"; ctx.lineWidth = 0.7; ctx.stroke(); } });
(f.roads || []).forEach((r) => strokeLine(r, "#b0a89a", 0.9));
(f.wallFragments || []).forEach((wseg) => strokeLine(wseg.pts, "#8a6f4d", 3.2));
(f.gatePassages || []).forEach((g) => strokeLine(g.pts, "#8a6f4d", 2.2, [4, 3]));
// markers: page-constant css px sizes + same all-pairs spread (6px gap)
const OUTER = { intro: 9, stop: 12 };
const markers = L.anchorCandidates.map((a) => ({
  id: a.key === "intro" ? "intro" : "s" + (a.pageStopIndex + 1),
  num: a.key === "intro" ? "起" : String(a.pageStopIndex + 1),
  p: a.xy, kind: a.key === "intro" ? "intro" : "stop"
}));
const scr = markers.map((m) => { const q = toC(m.p[0], m.p[1]); return { m, tx: q[0], ty: q[1], x: q[0], y: q[1], dx: 0, dy: 0 }; });
for (let it = 0; it < 240; it += 1) {
  let moved = false;
  for (let i = 0; i < scr.length; i += 1) for (let j = i + 1; j < scr.length; j += 1) {
    const a = scr[i], b = scr[j];
    const minSep = (a.m.kind === "intro" ? OUTER.intro : OUTER.stop) + (b.m.kind === "intro" ? OUTER.intro : OUTER.stop) + 6;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= minSep) continue;
    if (d < 0.01) { dx = 1; dy = 0; d = 1; }
    const px = -dy / d, py = dx / d, push = (minSep - d) / 2 + 0.5;
    a.x -= px * push; a.y -= py * push; b.x += px * push; b.y += py * push; moved = true;
  }
  if (!moved) break;
}
scr.forEach((s) => {
  if (Math.hypot(s.x - s.tx, s.y - s.ty) > 1.5) { ctx.setLineDash([2, 2]); ctx.strokeStyle = "#a83d31"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.tx, s.ty); ctx.stroke(); ctx.setLineDash([]); }
  const r = s.m.kind === "intro" ? 9 : 12;
  ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fillStyle = s.m.kind === "intro" ? "#f3ede0" : "#a83d31"; ctx.fill();
  ctx.strokeStyle = s.m.kind === "intro" ? "#a83d31" : "#f7f4ec"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = s.m.kind === "intro" ? "#a83d31" : "#f7f4ec";
  ctx.font = (s.m.kind === "intro" ? "10px" : "bold 11px") + " sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(s.m.num, s.x, s.y + 0.5);
});
// labels (zoom-gated like the page schema) — NEW 20260922: deterministic
// label↔plate avoidance. Plates keep their geographic/spread positions; only
// labels nudge. Every placement + residual collision is recorded in __qa.
const plateBoxes = scr
  .filter((s) => s.x > -20 && s.x < cssW + 20 && s.y > -20 && s.y < cssH + 20)
  .map((s) => ({ id: s.m.id, x: s.x, y: s.y, r: (s.m.kind === "intro" ? 9 : 12) + 2 }));
const rectHitsPlate = (rx, ry, rw, rh) => plateBoxes.some((p) => {
  const nx = Math.max(rx, Math.min(p.x, rx + rw));
  const ny = Math.max(ry, Math.min(p.y, ry + rh));
  return Math.hypot(p.x - nx, p.y - ny) < p.r;
});
const NUDGES = [[0, 0], [0, -11], [0, 11], [-16, 0], [16, 0], [0, -20], [0, 20], [-26, 0], [26, 0], [0, -29], [0, 29], [-16, -13], [16, -13], [-16, 13], [16, 13], [-34, 0], [34, 0]];
const rectsOverlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const labelRects = [];
(f.labels || []).forEach((l) => {
  if (l.zoomOnly && zoom < 2) return;
  const q = toC(l.p[0], l.p[1]);
  if (q[0] < -20 || q[0] > cssW + 20 || q[1] < -10 || q[1] > cssH + 10) return;
  ctx.font = "11px sans-serif";
  const wpx = ctx.measureText(l.text).width;
  let placed = null;
  for (const [dx, dy] of NUDGES) {
    const cx = q[0] + dx, cy = q[1] + dy;
    const rx = cx - wpx / 2, ry = cy - 6;
    if (rx < 2 || rx + wpx > cssW - 2 || ry < 2 || ry + 12 > cssH - 2) continue;
    if (rectHitsPlate(rx, ry, wpx, 12)) continue;
    if (labelRects.some((r0) => rectsOverlap({ x: rx, y: ry, w: wpx, h: 12 }, r0))) continue;
    placed = { cx, cy, dx, dy };
    break;
  }
  if (!placed) placed = { cx: q[0], cy: q[1], dx: 0, dy: 0, collision: true };
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(247,244,236,0.85)";
  ctx.strokeText(l.text, placed.cx, placed.cy);
  ctx.fillStyle = "#4a4438";
  ctx.fillText(l.text, placed.cx, placed.cy);
  labelRects.push({ text: l.text, x: +(placed.cx - wpx / 2).toFixed(1), y: +(placed.cy - 6).toFixed(1), w: +wpx.toFixed(1), h: 12, nudge: [placed.dx, placed.dy], unresolvedCollision: !!placed.collision });
});
const labelPlateCollisions = [];
labelRects.forEach((r2) => {
  plateBoxes.forEach((p) => {
    const nx = Math.max(r2.x, Math.min(p.x, r2.x + r2.w));
    const ny = Math.max(r2.y, Math.min(p.y, r2.y + r2.h));
    if (Math.hypot(p.x - nx, p.y - ny) < p.r - 2) labelPlateCollisions.push({ label: r2.text, plate: p.id });
  });
});
const labelLabelOverlaps = [];
for (let i = 0; i < labelRects.length; i += 1) for (let j = i + 1; j < labelRects.length; j += 1) {
  const a = labelRects[i], b = labelRects[j];
  if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) labelLabelOverlaps.push([a.text, b.text]);
}
// compass + 100m bar (same geometry the page uses, for review orientation)
ctx.beginPath(); ctx.arc(cssW - 30, 30, 16, 0, Math.PI * 2);
ctx.fillStyle = "rgba(255,250,238,0.6)"; ctx.fill();
ctx.strokeStyle = "rgba(22,33,31,0.3)"; ctx.lineWidth = 1.5; ctx.stroke();
ctx.beginPath(); ctx.moveTo(cssW - 30, 19); ctx.lineTo(cssW - 24.5, 36); ctx.lineTo(cssW - 30, 33); ctx.lineTo(cssW - 35.5, 36);
ctx.closePath(); ctx.fillStyle = "#16211f"; ctx.fill();
ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
ctx.fillText("N", cssW - 30, 43);
const bar = 100 * 0.625 * t.scale * mv.scale;
ctx.strokeStyle = "#5d564a"; ctx.lineWidth = 1.2;
ctx.beginPath(); ctx.moveTo(14, cssH - 12); ctx.lineTo(14 + bar, cssH - 12); ctx.stroke();
ctx.font = "9px sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#5d564a";
ctx.fillText("100 m", 14, cssH - 20);
window.__qa = { cssW, cssH, zoom, markers: scr.map((s) => ({ id: s.m.id, num: s.m.num, x: +s.x.toFixed(1), y: +s.y.toFixed(1), displaced: Math.hypot(s.x - s.tx, s.y - s.ty) > 1.5 })), labelRects, labelPlateCollisions, labelLabelOverlaps };
window.__qaReady = true;
`;
const debugHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>datong-wall debug render 20260922</title>
<style>html,body{margin:0;padding:0;background:#f7f4ec}canvas{display:block}</style>
</head><body><canvas id="cv"></canvas>
<script>window.__LAYOUT__ = ${esc(JSON.stringify(layout))};</script>
<script>${debugCode}</script></body></html>`;
fs.writeFileSync(path.join(outDir, "debug.html"), debugHtml);

// ── L3 page harness: verbatim page module + route data (current|proposed) ──
const harnessCode = `
window.__qaReady = false;
window.__err = null;
window.onerror = (m, s, l, c, e) => { window.__err = String(e && e.stack || m); };
const params = new URLSearchParams(location.search);
const cssW = Number(params.get("w") || 390);
const stopIndex = Number(params.get("stop") || 0);
const variant = params.get("v") || "current";
const route = variant === "proposed" ? window.__ROUTE_PROPOSED__ : window.__ROUTE_CURRENT__;
const layout = window.__LAYOUT__;
let pageConfig = null;
const wxStub = new Proxy({}, { get: () => (...a) => undefined });
const run = new Function("require", "getApp", "Page", "wx", "module", "exports", window.__PAGESRC__);
run((p) => ({ routes: [route] }), () => ({ globalData: {} }), (c) => { pageConfig = c; }, wxStub, { exports: {} }, {});
if (!pageConfig) throw new Error("Page config not captured");
const inst = Object.create(pageConfig);
inst.data = {
  route, detail: { layout }, stopIndex, introSelected: false, playing: false,
  playingMode: "stop", tourMode: false, tourCompleted: false, transcriptOpen: false,
  settingsOpen: false, mapZoomed: false, mapSchematic: true, mapGeoFit: false,
  rate: 1, musicOn: false
};
inst.setData = (o) => { Object.assign(inst.data, o); };
const cv = document.getElementById("cv");
const cssH = 250; // schematic path: page clamps 230..250; width-driven transform
cv.style.width = cssW + "px"; cv.style.height = cssH + "px";
const dpr = 3;
cv.width = cssW * dpr; cv.height = cssH * dpr;
inst.canvasCssWidth = cssW; inst.canvasCssHeight = cssH;
inst.canvasCtx = cv.getContext("2d"); inst.canvasDpr = dpr;
inst.renderMapCanvas();
window.__qa = { cssW, cssH, dpr, stopIndex, variant, stopTitles: route.stops.map((s) => s.title), mapSchematic: inst.data.mapSchematic, mapGeoFit: inst.data.mapGeoFit, geoActive: !!inst.geoLayout() };
window.__qaReady = true;
`;
const pageHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>datong-wall page schematic harness 20260922</title>
<style>html,body{margin:0;padding:0;background:#f7f4ec}canvas{display:block}</style>
</head><body><canvas id="cv"></canvas>
<script>window.__ROUTE_CURRENT__ = ${esc(JSON.stringify(routeCurrent))};</script>
<script>window.__ROUTE_PROPOSED__ = ${esc(JSON.stringify(routeProposed))};</script>
<script>window.__LAYOUT__ = ${esc(JSON.stringify({ anchorOnly: true, anchorName: layout.anchorName, bbox: layout.bbox, stopsXy: null, features: { water: [], roads: [], rail: [], green: [] } }))};</script>
<script>window.__PAGESRC__ = ${esc(JSON.stringify(pageSrc))};</script>
<script>${harnessCode}</script></body></html>`;
fs.writeFileSync(path.join(outDir, "page-harness.html"), pageHtml);

// ── CDP driver ─────────────────────────────────────────────────────────────
const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const urlOf = (f2) => "file:///" + path.join(outDir, f2).replace(/\\/g, "/");
const STATES = [
  { file: "debug.html", name: "debug-390-default", query: "w=390&zoom=1", cssW: 390, cssH: 250, note: "L2调试：390全览（真实Chromium字形；非页面代码）；标签↔盘避让已启用" },
  { file: "debug.html", name: "debug-375-default", query: "w=375&zoom=1", cssW: 375, cssH: 250, note: "L2调试：375全览" },
  { file: "debug.html", name: "debug-390-zoom2-yongtai", query: "w=390&zoom=2", cssW: 390, cssH: 250, note: "L2调试：390放大2倍聚焦永泰门/瓮城群（VE-WA-01 复核态：zoom 下东南角楼标签不再压 3 盘）" },
  { file: "debug.html", name: "debug-375-zoom2-yongtai", query: "w=375&zoom=2", cssW: 375, cssH: 250, note: "L2调试：375同区放大" },
  { file: "page-harness.html", name: "page-390-schematic-current", query: "w=390&stop=0&v=current", cssW: 390, cssH: 250, note: "L3页面原代码+现行 routes.js：anchorOnly 示意图回退（现行生产行为；第5站标题仍为'和阳门下城'=VE-WA-04 现状记录）" },
  { file: "page-harness.html", name: "page-375-schematic-current", query: "w=375&stop=2&v=current", cssW: 375, cssH: 250, note: "L3页面原代码+现行数据：375 选中第3站" },
  { file: "page-harness.html", name: "page-390-schematic-proposed", query: "w=390&stop=0&v=proposed", cssW: 390, cssH: 250, note: "L3页面原代码+提案数据（仅 stops[4].title 改'和阳门'）：390 默认态" },
  { file: "page-harness.html", name: "page-375-schematic-proposed", query: "w=375&stop=4&v=proposed", cssW: 375, cssH: 250, note: "L3页面原代码+提案数据：375 选中第5站（修订后标题取证）" }
];
function assert(c, m) { if (!c) throw new Error(m); }
async function readJson(endpoint, attempts = 60) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try { const r = await fetch(endpoint); if (r.ok) return r.json(); lastError = new Error(`HTTP ${r.status}`); }
    catch (e) { lastError = e; }
    await delay(250);
  }
  throw lastError;
}
async function connectCdp(wsUrl) {
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  let nextId = 1;
  await new Promise((res, rej) => {
    socket.addEventListener("open", res, { once: true });
    socket.addEventListener("error", rej, { once: true });
  });
  socket.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (!m.id || !pending.has(m.id)) return;
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
  });
  return {
    send(method, params = {}) {
      const id = nextId; nextId += 1;
      socket.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    close() { socket.close(); }
  };
}

const port = 9470 + Math.floor(Math.random() * 200);
const browser = spawn(edgePath, [
  "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--mute-audio",
  `--remote-debugging-port=${port}`, "--window-size=440,320",
  `--user-data-dir=${path.join(outDir, ".edge-profile")}`, "about:blank"
]);
const results = [];
try {
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t2) => t2.type === "page");
  assert(page?.webSocketDebuggerUrl, "no page target");
  const cdp = await connectCdp(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  for (const st of STATES) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: st.cssW, height: st.cssH, deviceScaleFactor: 2, mobile: true });
    await cdp.send("Page.navigate", { url: `${urlOf(st.file)}?${st.query}` });
    let ready = false, qa = null, err = null;
    for (let i = 0; i < 80; i += 1) {
      const r = await cdp.send("Runtime.evaluate", { expression: "window.__qaReady === true", returnByValue: true });
      if (r.result?.value) { ready = true; break; }
      const e = await cdp.send("Runtime.evaluate", { expression: "window.__err", returnByValue: true });
      if (e.result?.value) { err = e.result.value; break; }
      await delay(150);
    }
    assert(ready, `harness not ready for ${st.name}: ${err || "timeout"}`);
    await cdp.send("Runtime.evaluate", { expression: "document.fonts ? document.fonts.ready.then(() => true) : true", awaitPromise: true });
    await delay(300);
    const qr = await cdp.send("Runtime.evaluate", { expression: "JSON.stringify(window.__qa)", returnByValue: true });
    qa = JSON.parse(qr.result.value);
    const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    fs.writeFileSync(path.join(outDir, `${st.name}.png`), Buffer.from(shot.data, "base64"));
    fs.writeFileSync(path.join(outDir, `${st.name}.json`), JSON.stringify({ state: st, qa }, null, 1));
    results.push({ name: st.name, qa });
    console.log(`${st.name}: shot ok`);
  }
  cdp.close();
} finally {
  browser.kill();
}
fs.writeFileSync(path.join(outDir, "render-capture-20260922.json"), JSON.stringify({
  capturedAt: new Date().toISOString(),
  layers: {
    L2_debug: "standalone debug renderer (NOT page code), real Chromium CJK fonts + real measureText at true 375/390 canvas sizes; 20260922 adds deterministic label↔plate nudge avoidance with arithmetic-collision record; proves data-layer geometry coherence only",
    L3_page: "verbatim miniprogram/miniprogram/pages/route/index.js + routes.js datong-wall (current=现行数据 / proposed=仅 stops[4].title 改'和阳门') + proposal stopsXy:null → clean schematic fallback = current supported behavior, unchanged",
    L4_wechat: "NOT verified (WeChat IDE not running; GUI launch forbidden) — remains an external blocker, not claimed by L2/L3"
  },
  states: results.map((r) => ({ name: r.name, note: STATES.find((s) => s.name === r.name).note, qa: r.qa }))
}, null, 1));
console.log("capture summary written");
