// Headless Edge CDP QA for the NATIVE geoFit map integration (Yungang,
// 2026-09-15): runs the REAL miniprogram route page code
// (miniprogram/miniprogram/pages/route/index.js) inside the approximation
// harness temp/qa/native-approx-20260915-v01.html over the loopback dev
// server (scripts/dev-local-server.mjs, http://127.0.0.1:8777/, spawned only
// when nothing answers). The harness stubs wx/Page/getApp and feeds the real
// current routes.js + miniprogram-data/<route>.json.
//   - yungang: geoFit path active (mapGeoFit, no schematic), 6 small numbered
//     discs + separate 起 opening marker, OSM-derived layers drawn (cinnabar
//     route legs, muted water, sandstone cliff, ivory paper), no label rect
//     covers any disc (page geoDebug snapshot), canvas height 230
//   - map taps (real CDP mouse events) on stops 1 / 3 / 6 select station +
//     matching v02 audio; opening marker tap plays intro.mp3
//   - chapter seek on stop 3 lands at measured 70.704s (pending-seek via
//     canplay, exactly like the platform)
//   - pinch zooms, touch-drag pans, taps AFTER zoom+pan still hit the right
//     marker (inverse-transform hit testing), zoom reveals gated cave-group
//     labels, resetMapView restores the fit
//   - marker symbols keep constant CSS-px size at every zoom (parent FINAL
//     review 2026-09-15: zoomed selected disc covered its neighbor): ring-aware
//     outer-edge clearance asserted for stops 2/3/4 selected at zoom
//     1/1.6/2/3, no label covers a disc in those states, and real CDP taps on
//     stops 2/4 still hit after zoom-3 panzoom
//   - fallback preserved: datong-city (stopsXy+features, NO geoFit) keeps the
//     old real-geography path; xuankong-temple (anchorOnly) keeps schematic
//   - same URL after refresh; frozen 101-file baseline verified (yungang.json
//     may differ by `layout` ONLY — checked field-by-field against
//     temp/qa/yungang-before-layout-20260915.json)
//   - 375x812 + 390x844 screenshots
// This is a headless-browser code-level approximation, NOT the WeChat
// renderer — actual WeChat DevTools / on-device verification stays pending.
// No visible windows: --headless=new. Usage: node temp/qa/qa-native-geo-20260915-v01.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const base = "http://127.0.0.1:8777";
const harness = `${base}/temp/qa/native-approx-20260915-v01.html`;
const outDir = path.resolve("temp/qa");
const date = "20260915-v01";
const port = 11600 + Math.floor(Math.random() * 400);
const userDataDir = path.join(process.env.TEMP || "C:/Windows/Temp", `edge-cdp-qa-${Date.now()}`);
const viewports = [[375, 812], [390, 844]];
const report = { harness, asserts: [], screenshots: [], hashes: {} };

const stopCases = [
  { i: 0, tag: "stop1", title: "入口山崖", src: "/audio-assets/yungang/20260914-full-v02/stop-01.mp3" },
  { i: 2, tag: "stop3", title: "第 6 窟", src: "/audio-assets/yungang/20260914-full-v02/stop-03.mp3" },
  { i: 5, tag: "stop6", title: "云冈博物馆", src: "/audio-assets/yungang/20260914-full-v02/stop-06-museum.mp3" }
];

// Frozen-file guard (identical policy as the browser-review QA): every path
// in the post-integration baseline must hash identically; yungang.json may
// differ by its authorized `layout` field only.
const baseline = fs.readFileSync(path.join(outDir, "hashes-after-20260914-integration.txt"), "utf8")
  .trim().split("\n")
  .map((l) => { const m = l.match(/^([0-9a-f]{64}) \*(.+)$/); return m ? { hash: m[1], file: m[2] } : null; })
  .filter(Boolean);
let hashOk = 0;
const hashBad = [];
const LAYOUT_EDIT_ALLOWED = "miniprogram-data/yungang.json";
for (const b of baseline) {
  if (!fs.existsSync(b.file)) { hashBad.push(b.file + " (missing)"); continue; }
  const h = crypto.createHash("sha256").update(fs.readFileSync(b.file)).digest("hex");
  if (h === b.hash) hashOk += 1;
  else hashBad.push(b.file);
}
report.hashes.baselineFiles = baseline.length;
report.hashes.unchanged = hashOk;
report.hashes.changed = hashBad;
const before = JSON.parse(fs.readFileSync(path.join(outDir, "yungang-before-layout-20260915.json"), "utf8"));
const now = JSON.parse(fs.readFileSync(LAYOUT_EDIT_ALLOWED, "utf8"));
const nonLayoutKeys = new Set(Object.keys(before).concat(Object.keys(now)).filter((k) => k !== "layout"));
const nonLayoutDiff = [...nonLayoutKeys].filter((k) => JSON.stringify(before[k]) !== JSON.stringify(now[k]));
report.hashes.yungangNonLayoutDiff = nonLayoutDiff;
const lay = now.layout;
report.hashes.yungangLayoutShape = !!(lay && Array.isArray(lay.stopsXy) && lay.stopsXy.length === 6 && lay.geoFit && lay.features && lay.features.cliff && lay.features.routeLegs);
report.hashes.yungangLayoutOnly = nonLayoutDiff.length === 0 && report.hashes.yungangLayoutShape;
report.hashes.audio = {};
for (const f of ["intro.mp3", "stop-01.mp3", "stop-02.mp3", "stop-03.mp3", "stop-04-009-013-caves.mp3", "stop-05.mp3", "stop-06-museum.mp3", "manifest.json"]) {
  const p = path.join("audio-assets/yungang/20260914-full-v02", f);
  report.hashes.audio[f] = fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex") : "MISSING";
}

async function ensureServer() {
  try { const r = await fetch(harness); if (r.ok) { console.log("dev server already on 8777 — reusing"); return null; } } catch { /* down */ }
  const child = spawn(process.execPath, ["scripts/dev-local-server.mjs"], { stdio: "ignore" });
  for (let i = 0; i < 40; i += 1) {
    try { const r = await fetch(harness); if (r.ok) { console.log("dev server spawned for QA"); return child; } } catch { /* retry */ }
    await delay(250);
  }
  child.kill();
  throw new Error("dev-local-server did not answer on 127.0.0.1:8777");
}

const browser = spawn(edgePath, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`,
  "--window-size=390,844", "about:blank"
], { stdio: "ignore" });

async function readJson(endpoint, attempts = 60) {
  let last;
  for (let i = 0; i < attempts; i += 1) {
    try { const r = await fetch(endpoint); if (r.ok) return r.json(); last = new Error(r.status); }
    catch (e) { last = e; }
    await delay(250);
  }
  throw last;
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  let nextId = 1;
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id).res(msg); pending.delete(msg.id); }
  };
  return {
    send: (method, params = {}) => new Promise((res, rej) => {
      const id = nextId++;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    }).then((m) => { if (m.error) throw new Error(m.error.message); return m.result; }),
    close: () => ws.close()
  };
}

async function evaluate(cdp, expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error("evaluate failed: " + JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result.value;
}

async function pollEval(cdp, expression, pred, timeoutMs = 9000) {
  const t0 = Date.now();
  let last;
  while (Date.now() - t0 < timeoutMs) {
    last = await evaluate(cdp, expression);
    if (pred(last)) return last;
    await delay(200);
  }
  return last;
}

async function shot(cdp, name) {
  const res = await cdp.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, name), Buffer.from(res.data, "base64"));
  report.screenshots.push(name);
  console.log("saved", name);
}

function assert(name, cond, detail) {
  report.asserts.push({ name, pass: !!cond, detail: detail == null ? "" : String(detail) });
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail != null && detail !== "" ? " — " + detail : ""}`);
}

async function goto(cdp, target) {
  await cdp.send("Page.navigate", { url: "about:blank" });
  await delay(300);
  await cdp.send("Page.navigate", { url: target });
  await delay(400);
}

// Page state: exposes mapView, stopPoints (discs, canvas coords), introPoint,
// audio stub internals and the geoDebug label/disc snapshot. Screen coords
// for taps are derived with the same mapView transform the renderer applies.
const NSTATE = `(() => {
  const p = window.__page; if (!p) return { missing: true };
  const c = document.getElementById("routeMap");
  const r = c.getBoundingClientRect();
  const mv = p.mapView || { scale: 1, ox: 0, oy: 0 };
  const toScr = (q) => q ? { sx: q.x * mv.scale + mv.ox + r.left, sy: q.y * mv.scale + mv.oy + r.top } : null;
  const discs = (p.stopPoints || []).map(toScr);
  const dbg = p.geoDebug || { discs: [], labels: [] };
  const cover = dbg.labels.some((l) => dbg.discs.some((d) => l.x1 > d.x - d.r && l.x0 < d.x + d.r && l.y1 > d.y - d.r && l.y0 < d.y + d.r));
  let minDiscDist = null;
  for (let i = 0; i < dbg.discs.length; i += 1) for (let j = i + 1; j < dbg.discs.length; j += 1) {
    const d = Math.hypot(dbg.discs[i].x - dbg.discs[j].x, dbg.discs[i].y - dbg.discs[j].y);
    if (minDiscDist == null || d < minDiscDist) minDiscDist = d;
  }
  // Screen-space clearance between OUTER symbol edges (selected ring included
  // via rOuter): positive means a visible gap remains at the current zoom.
  let minRingClear = null;
  for (let i = 0; i < dbg.discs.length; i += 1) for (let j = i + 1; j < dbg.discs.length; j += 1) {
    const A = dbg.discs[i], B = dbg.discs[j];
    const ra = (A.rOuter != null ? A.rOuter : A.r) * mv.scale;
    const rb = (B.rOuter != null ? B.rOuter : B.r) * mv.scale;
    const clear = Math.hypot(A.x - B.x, A.y - B.y) * mv.scale - ra - rb;
    if (minRingClear == null || clear < minRingClear) minRingClear = clear;
  }
  return {
    error: window.__error || "",
    ready: !!p.data.detailReady,
    mapGeoFit: !!p.data.mapGeoFit,
    mapSchematic: !!p.data.mapSchematic,
    mapZoomed: !!p.data.mapZoomed,
    mapHeight: p.data.mapHeight,
    stopIndex: p.data.stopIndex,
    introSelected: !!p.data.introSelected,
    playing: !!p.data.playing,
    playingMode: p.data.playingMode,
    src: p.narration ? p.narration._src : "",
    audioPaused: p.narration ? p.narration.paused : null,
    currentTime: p.narration ? Math.round(p.narration.currentTime * 1000) / 1000 : null,
    progressSec: p.data.progressSec,
    progressLabel: p.data.progressLabel,
    activeChapterSec: p.data.activeChapterSec,
    mvScale: Math.round(mv.scale * 10000) / 10000, mvOx: Math.round(mv.ox * 100) / 100, mvOy: Math.round(mv.oy * 100) / 100,
    stopCount: p.data.route ? p.data.route.stops.length : 0,
    stopPointsSet: (p.stopPoints || []).filter(Boolean).length,
    hasIntroPoint: !!p.introPoint,
    introScr: toScr(p.introPoint),
    discsScr: discs,
    discsOnScreen: discs.filter((q) => q && q.sx > r.left && q.sx < r.right && q.sy > r.top && q.sy < r.bottom).length,
    canvasW: Math.round(r.width), canvasH: Math.round(r.height),
    canvasLeft: r.left, canvasTop: r.top,
    dbgLabelCount: dbg.labels.length, dbgLabelTexts: dbg.labels.map((l) => l.t || ""), dbgDiscCount: dbg.discs.length,
    labelCoverDisc: cover, minDiscDist: minDiscDist == null ? null : Math.round(minDiscDist * 100) / 100,
    minRingClear: minRingClear == null ? null : Math.round(minRingClear * 100) / 100
  };
})()`;

// Native geo palette on the raw canvas bitmap (dsf 2): proves the OSM-derived
// layers actually rendered — cinnabar route legs, muted water, sandstone
// cliff, green, ivory paper background.
const NPIXELS = `(() => {
  const c = document.getElementById("routeMap");
  const ctx = c.getContext("2d");
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let cinnabar = 0, water = 0, cliff = 0, ivory = 0, green = 0, building = 0;
  for (let p = 0; p < d.length; p += 16) {
    const r = d[p], g = d[p + 1], b = d[p + 2];
    if (r === 168 && g === 61 && b === 49) cinnabar += 1;
    if (r === 179 && g === 196 && b === 205) water += 1;
    if (r === 176 && g === 138 && b === 94) cliff += 1;
    if (r === 247 && g === 244 && b === 236) ivory += 1;
    if (r === 223 && g === 229 && b === 211) green += 1;
    if (r === 223 && g === 216 && b === 198) building += 1;
  }
  return { cinnabar, water, cliff, ivory, green, building, w: c.width, h: c.height };
})()`;

// Disc fill check: sample the fill annulus (r 6..9.5 css px, dpr-aware) —
// inside the disc fill but clear of the centered number glyph and the dark
// edge stroke. Active discs are cinnabar-filled, inactive white.
const discPx = (i) => `(() => {
  const p = window.__page;
  const c = document.getElementById("routeMap");
  const ctx = c.getContext("2d");
  const q = (p.stopPoints || [])[${i}];
  if (!q) return { missing: true };
  const dpr = c.width / c.getBoundingClientRect().width;
  const cx = q.x * dpr, cy = q.y * dpr, R = Math.ceil(10 * dpr);
  const d = ctx.getImageData(Math.round(cx - R), Math.round(cy - R), R * 2, R * 2).data;
  let cin = 0, white = 0;
  for (let py = 0; py < R * 2; py += 1) for (let px = 0; px < R * 2; px += 1) {
    const rr = Math.hypot(px - R, py - R) / dpr;
    if (rr < 6 || rr > 9.5) continue;
    const k = (py * R * 2 + px) * 4;
    if (d[k] === 168 && d[k + 1] === 61 && d[k + 2] === 49) cin += 1;
    if (d[k] === 255 && d[k + 1] === 255 && d[k + 2] === 255) white += 1;
  }
  return { cin, white };
})()`;

async function clickAt(cdp, x, y) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}

// Real mouse tap on stop i (0-based) through the canvas click binding.
async function tapStop(cdp, i) {
  const st = await evaluate(cdp, NSTATE);
  const q = st.discsScr[i];
  if (!q) throw new Error("stop point missing for " + i);
  await clickAt(cdp, Math.round(q.sx), Math.round(q.sy));
}

// Touch-drag the map (via the page's own touch handlers) until stop i sits
// inside the canvas; markers can legitimately be off-screen after zoom+pan.
async function bringStopIntoView(cdp, i) {
  for (let k = 0; k < 5; k += 1) {
    const st = await evaluate(cdp, NSTATE);
    const q = st.discsScr[i];
    if (!q) throw new Error("stop point missing for " + i);
    const inX = q.sx > st.canvasLeft + 16 && q.sx < st.canvasLeft + st.canvasW - 16;
    const inY = q.sy > st.canvasTop + 16 && q.sy < st.canvasTop + st.canvasH - 16;
    if (inX && inY) return;
    const dx = Math.round(st.canvasLeft + st.canvasW / 2 - q.sx);
    const dy = Math.round(st.canvasTop + st.canvasH / 2 - q.sy);
    const x0 = Math.round(st.canvasLeft + st.canvasW / 2), y0 = Math.round(st.canvasTop + st.canvasH / 2);
    await evaluate(cdp, `(() => { const p = window.__page; p.onMapTouchStart({ touches: [{ x: ${x0}, y: ${y0} }] }); p.onMapTouchMove({ touches: [{ x: ${x0 + dx}, y: ${y0 + dy} }] }); p.onMapTouchEnd(); return true; })()`);
    await delay(150);
  }
}

async function waitReady(cdp) {
  return pollEval(cdp, `window.__ready.then((r) => ({ err: window.__error, ready: r && r.detailReady }))`, (v) => v && (v.err || v.ready), 12000);
}

let serverChild = null;
try {
  serverChild = await ensureServer();
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t) => t.type === "page");
  const cdp = await connect(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  for (const [w, h] of viewports) {
    const tag = `${date}-${w}x${h}`;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });

    // ---------- yungang: opt-in geoFit path ----------
    await goto(cdp, `${harness}?route=yungang`);
    const rd = await waitReady(cdp);
    assert(`${tag} harness loaded page clean`, rd && rd.err === "" && rd.ready === true, JSON.stringify(rd).slice(0, 160));
    const s0 = await pollEval(cdp, NSTATE, (s) => s.ready && s.stopPointsSet === 6);
    assert(`${tag} geoFit path active (no schematic)`, s0.mapGeoFit === true && s0.mapSchematic === false, `geoFit=${s0.mapGeoFit} schematic=${s0.mapSchematic}`);
    assert(`${tag} six numbered discs + opening marker`, s0.stopPointsSet === 6 && s0.hasIntroPoint === true && s0.dbgDiscCount === 7, `stops=${s0.stopPointsSet} intro=${s0.hasIntroPoint} discs=${s0.dbgDiscCount}`);
    assert(`${tag} all discs on screen at fitted default view`, s0.discsOnScreen === 6 && s0.mvScale === 1 && s0.mvOx === 0 && s0.mvOy === 0, `onScreen=${s0.discsOnScreen} mv=${s0.mvScale},${s0.mvOx},${s0.mvOy}`);
    assert(`${tag} canvas height from geoFit aspect (230 css)`, s0.mapHeight === 230 && s0.canvasH === 230 && s0.canvasW === w, `${s0.canvasW}x${s0.canvasH} mapHeight=${s0.mapHeight}`);
    assert(`${tag} no label rectangle covers any disc`, s0.labelCoverDisc === false, `cover=${s0.labelCoverDisc}`);
    assert(`${tag} discs keep a visible gap (spread markers)`, s0.minDiscDist != null && s0.minDiscDist >= 23.5, `minDist=${s0.minDiscDist}`);
    assert(`${tag} default place labels only (cave groups gated)`, s0.dbgLabelCount >= 7 && s0.dbgLabelCount <= 10, `labels=${s0.dbgLabelCount}`);
    const px0 = await evaluate(cdp, NPIXELS);
    assert(`${tag} OSM layers drawn (route/water/cliff/green on ivory)`, px0.cinnabar > 40 && px0.water > 40 && px0.cliff > 4 && px0.green > 20 && px0.ivory > 1500, JSON.stringify(px0));
    await shot(cdp, `native-approx-${tag}-default.png`);

    // taps on stops 1 / 3 / 6 select station + matching audio
    for (const sc of stopCases) {
      await tapStop(cdp, sc.i);
      const st = await pollEval(cdp, NSTATE, (s) => s.stopIndex === sc.i && s.src.endsWith(sc.src) && s.playing);
      assert(`${tag} ${sc.tag} tap selects stop`, st.stopIndex === sc.i && !st.introSelected, `stopIndex=${st.stopIndex}`);
      assert(`${tag} ${sc.tag} tap loads matching audio + plays`, st.src.endsWith(sc.src) && st.playing === true && st.audioPaused === false, `${st.src} paused=${st.audioPaused}`);
      const dp = await evaluate(cdp, discPx(sc.i));
      assert(`${tag} ${sc.tag} disc shows selected fill`, dp.cin >= 200, `cin=${dp.cin} white=${dp.white}`);
      const oi = stopCases.find((x) => x.i !== sc.i);
      const dop = await evaluate(cdp, discPx(oi.i));
      assert(`${tag} ${sc.tag} other disc (${oi.tag}) stays unselected`, dop.white >= 200 && dop.cin === 0, `cin=${dop.cin} white=${dop.white}`);
      if (sc.tag === "stop3") await shot(cdp, `native-approx-${tag}-stop3.png`);
    }

    // opening marker tap plays the intro
    const si = await evaluate(cdp, NSTATE);
    await clickAt(cdp, Math.round(si.introScr.sx), Math.round(si.introScr.sy));
    const sti = await pollEval(cdp, NSTATE, (s) => s.introSelected && s.src.endsWith("/intro.mp3"));
    assert(`${tag} opening marker plays intro`, sti.introSelected === true && sti.src.endsWith("/intro.mp3") && sti.playing === true, `${sti.src}`);

    // chapter seek on stop 3 (chapter 2 at measured 70.704s, pending-seek path)
    await tapStop(cdp, 2);
    await pollEval(cdp, NSTATE, (s) => s.stopIndex === 2 && s.src.endsWith("/stop-03.mp3") && s.playing);
    await evaluate(cdp, `window.__page.seekToSegment({ currentTarget: { dataset: { seconds: 70.704 } } })`);
    await evaluate(cdp, `window.__page.narration.__fire("canplay")`);
    await delay(150);
    const sk = await evaluate(cdp, NSTATE);
    assert(`${tag} chapter seek lands at measured position`, Math.abs(sk.currentTime - 70.704) < 0.01 && Math.abs(sk.progressSec - 70.704) < 0.01 && sk.progressLabel === "1:10", `t=${sk.currentTime} progress=${sk.progressSec} label=${sk.progressLabel}`);
    assert(`${tag} chapter seek marks active chapter`, sk.activeChapterSec === 70.704, `active=${sk.activeChapterSec}`);

    // pinch zoom (2 touches 100 -> 200px apart doubles scale), then drag pans
    await evaluate(cdp, `(() => { const p = window.__page; p.onMapTouchStart({ touches: [{ x: 100, y: 100 }, { x: 200, y: 100 }] }); p.onMapTouchMove({ touches: [{ x: 50, y: 100 }, { x: 250, y: 100 }] }); p.onMapTouchEnd(); return true; })()`);
    await delay(150);
    const zin = await evaluate(cdp, NSTATE);
    assert(`${tag} pinch doubles scale, zoom flag set`, Math.abs(zin.mvScale - 2) < 0.001 && zin.mapZoomed === true, `scale=${zin.mvScale} zoomed=${zin.mapZoomed}`);
    // zoom gating is semantic, not a raw count: the zoomed view must show a
    // gated cave-group tag or a cave number absent at default. (Offscreen
    // discs' station labels are intentionally dropped at zoom, so the total
    // count may stay flat.)
    const gatedShown = zin.dbgLabelTexts.some((t) => /^(东|中|西)/.test(t) || t.includes("云冈堡")) ||
      zin.dbgLabelTexts.some((t) => /^\d+$/.test(t) && !s0.dbgLabelTexts.includes(t));
    assert(`${tag} zoom reveals gated cave-group labels`, gatedShown, `default=[${s0.dbgLabelTexts.join(",")}] zoomed=[${zin.dbgLabelTexts.join(",")}]`);
    const zx = await evaluate(cdp, NSTATE);
    await evaluate(cdp, `(() => { const p = window.__page; p.onMapTouchStart({ touches: [{ x: 180, y: 100 }] }); p.onMapTouchMove({ touches: [{ x: 120, y: 60 }] }); p.onMapTouchEnd(); return true; })()`);
    await delay(150);
    const pan = await evaluate(cdp, NSTATE);
    assert(`${tag} touch drag pans the view`, Math.abs(pan.mvOx - (zx.mvOx - 60)) < 0.5 && Math.abs(pan.mvOy - (zx.mvOy - 40)) < 0.5, `ox ${zx.mvOx} -> ${pan.mvOx}, oy ${zx.mvOy} -> ${pan.mvOy}`);

    // after zoom+pan, taps on stops 1 / 3 / 6 still hit the right marker
    for (const pz of stopCases) {
      await bringStopIntoView(cdp, pz.i);
      await tapStop(cdp, pz.i);
      const spz = await pollEval(cdp, NSTATE, (s) => s.stopIndex === pz.i && s.src.endsWith(pz.src));
      assert(`${tag} after zoom+pan tap still selects ${pz.tag}`, spz.stopIndex === pz.i && spz.src.endsWith(pz.src) && spz.mvScale > 1.5, `stopIndex=${spz.stopIndex} scale=${spz.mvScale} src=${spz.src}`);
      if (pz.tag === "stop3") await shot(cdp, `native-approx-${tag}-panzoom-stop3.png`);
    }

    // Parent FINAL review 2026-09-15: the zoomed selected disc (ring included)
    // must never cover a neighbor — the old renderer scaled radii with world
    // zoom while the spread stayed fixed at 30px. Markers now keep constant
    // CSS-px size and the spread separates OUTER edges. Matrix: stops 2 / 3 / 4
    // selected × zoom 1 / 1.6 / 2 / 3 — ring-aware clearance ≥ 4px and no
    // label covers a disc. At zoom 3 the check is repeated with the view
    // panned to center the selected disc, and a screenshot is kept.
    for (const si of [1, 2, 3]) {
      for (const z of [1, 1.6, 2, 3]) {
        await evaluate(cdp, `(() => { const p = window.__page; p.selectStopAndPlay(${si}); p.mapView = { scale: ${z}, ox: 0, oy: 0 }; p.clampMapView(); p.renderMapCanvas(); return true; })()`);
        await delay(120);
        const rz = await evaluate(cdp, NSTATE);
        assert(`${tag} sel${si + 1} zoom${z}: discs distinct incl selected ring`, rz.minRingClear != null && rz.minRingClear >= 4 && rz.mvScale === z, `clear=${rz.minRingClear}px scale=${rz.mvScale}`);
        assert(`${tag} sel${si + 1} zoom${z}: no label covers a disc`, rz.labelCoverDisc === false, `cover=${rz.labelCoverDisc}`);
        if (z === 3) {
          await evaluate(cdp, `(() => { const p = window.__page; const q = p.stopPoints[${si}]; p.mapView.ox = p.canvasCssWidth / 2 - q.x * p.mapView.scale; p.mapView.oy = p.canvasCssHeight / 2 - q.y * p.mapView.scale; p.clampMapView(); p.renderMapCanvas(); return true; })()`);
          await delay(120);
          const cz = await evaluate(cdp, NSTATE);
          assert(`${tag} sel${si + 1} zoom3 panned-to-disc: discs distinct incl ring`, cz.minRingClear != null && cz.minRingClear >= 4, `clear=${cz.minRingClear}px ox=${cz.mvOx} oy=${cz.mvOy}`);
          await shot(cdp, `native-approx-${tag}-zoom3-stop${si + 1}.png`);
        }
      }
    }

    // real CDP taps after zoom-3 panzoom on stops 2 / 4 (stop 3 is covered in
    // the zoom-2 loop above): bring into view via the page's own touch pan,
    // then tap the disc and confirm the right station + audio bind
    const pzTapCases = [
      { i: 1, tag: "stop2", src: "/audio-assets/yungang/20260914-full-v02/stop-02.mp3" },
      { i: 3, tag: "stop4", src: "/audio-assets/yungang/20260914-full-v02/stop-04-009-013-caves.mp3" }
    ];
    for (const pz of pzTapCases) {
      await bringStopIntoView(cdp, pz.i);
      await tapStop(cdp, pz.i);
      const spz = await pollEval(cdp, NSTATE, (s) => s.stopIndex === pz.i && s.src.endsWith(pz.src));
      assert(`${tag} after zoom3 panzoom tap selects ${pz.tag}`, spz.stopIndex === pz.i && spz.src.endsWith(pz.src) && spz.mvScale > 2.5, `stopIndex=${spz.stopIndex} scale=${spz.mvScale} src=${spz.src}`);
    }

    // reset restores the fitted view
    await evaluate(cdp, `window.__page.resetMapView()`);
    await delay(150);
    const rst = await evaluate(cdp, NSTATE);
    assert(`${tag} reset refits view`, rst.mvScale === 1 && rst.mvOx === 0 && rst.mvOy === 0 && rst.mapZoomed === false, `mv=${rst.mvScale},${rst.mvOx},${rst.mvOy}`);
    assert(`${tag} labels/discs sane after reset`, rst.labelCoverDisc === false && rst.discsOnScreen === 6, `cover=${rst.labelCoverDisc} onScreen=${rst.discsOnScreen}`);

    // same URL after refresh: clean state, geoFit active again
    await goto(cdp, `${harness}?route=yungang`);
    await waitReady(cdp);
    const sr = await pollEval(cdp, NSTATE, (s) => s.ready && s.stopPointsSet === 6);
    assert(`${tag} refresh: geoFit active, clean selection`, sr.error === "" && sr.mapGeoFit === true && sr.stopIndex === 0 && sr.playing === false, `err=${sr.error} stopIndex=${sr.stopIndex}`);

    // ---------- fallback regressions (unaffected routes) ----------
    if (w === 375) {
      await goto(cdp, `${harness}?route=datong-city`);
      await waitReady(cdp);
      const dc = await pollEval(cdp, NSTATE, (s) => s.ready && s.stopPointsSet === 5);
      assert(`${tag} fallback datong-city: old real-geography path (no geoFit)`, dc.error === "" && dc.mapGeoFit === false && dc.mapSchematic === false, `geoFit=${dc.mapGeoFit} schematic=${dc.mapSchematic} err=${dc.error}`);
      assert(`${tag} fallback datong-city: 5 stops + opening marker`, dc.stopPointsSet === 5 && dc.hasIntroPoint === true, `stops=${dc.stopPointsSet} intro=${dc.hasIntroPoint}`);
      await tapStop(cdp, 0);
      const dct = await pollEval(cdp, NSTATE, (s) => s.stopIndex === 0 && s.playing);
      assert(`${tag} fallback datong-city: tap stop 1 plays audio`, dct.stopIndex === 0 && dct.src.includes("/audio-assets/") && dct.playing === true, dct.src);
      await shot(cdp, `native-approx-${tag}-fallback-datong-city.png`);

      await goto(cdp, `${harness}?route=xuankong-temple`);
      await waitReady(cdp);
      const xk = await pollEval(cdp, NSTATE, (s) => s.ready && s.stopPointsSet === 5);
      assert(`${tag} fallback xuankong-temple: schematic path kept`, xk.error === "" && xk.mapSchematic === true && xk.mapGeoFit === false, `schematic=${xk.mapSchematic} geoFit=${xk.mapGeoFit} err=${xk.error}`);
      assert(`${tag} fallback xuankong-temple: no opening marker, 5 stops`, xk.hasIntroPoint === false && xk.stopPointsSet === 5, `intro=${xk.hasIntroPoint} stops=${xk.stopPointsSet}`);
      await tapStop(cdp, 0);
      const xkt = await pollEval(cdp, NSTATE, (s) => s.stopIndex === 0 && s.playing);
      assert(`${tag} fallback xuankong-temple: tap stop 1 plays audio`, xkt.stopIndex === 0 && xkt.src.includes("/audio-assets/") && xkt.playing === true, xkt.src);
      await shot(cdp, `native-approx-${tag}-fallback-xuankong-temple.png`);
    }
  }

  const unexpectedChanges = hashBad.filter((f) => f !== LAYOUT_EDIT_ALLOWED);
  assert("frozen manuscript/detail/routes/audio-pointer files unchanged (101-file baseline)", unexpectedChanges.length === 0 && hashOk + 1 === baseline.length && hashBad.length === 1 && hashBad[0] === LAYOUT_EDIT_ALLOWED, `${hashOk}/${baseline.length} unchanged${unexpectedChanges.length ? " UNEXPECTED: " + unexpectedChanges.join(",") : ""}${hashBad.includes(LAYOUT_EDIT_ALLOWED) ? " (yungang.json layout edit present)" : ""}`);
  assert("yungang.json differs at most by authorized layout field (non-layout deep-equal)", report.hashes.yungangLayoutOnly === true, JSON.stringify(report.hashes.yungangNonLayoutDiff));
  assert("v02 audio objects present + hashed", Object.values(report.hashes.audio).every((v) => v !== "MISSING"), Object.keys(report.hashes.audio).length + " files");

  const failures = report.asserts.filter((a) => !a.pass);
  fs.writeFileSync(path.join(outDir, `native-geo-${date}-qa-report.json`), JSON.stringify(report, null, 2));
  console.log(failures.length ? `\n${failures.length} ASSERTION FAILURES` : "\nALL ASSERTIONS PASSED");
  cdp.close();
} finally {
  browser.kill();
  if (serverChild) serverChild.kill();
  await delay(1500);
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); }
  catch { /* best-effort cleanup */ }
}
