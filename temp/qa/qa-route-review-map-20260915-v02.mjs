// Headless Edge CDP QA for the TRUE-GEOGRAPHY map candidate on the browser
// review page temp/qa/route-review-20260914-v03.html (20260914-full-v02
// six-stop yungang, OSM-derived base map, 2026-09-15 milestone).
// v02: parent-review fixes — OSM attribution wording (no 实测 claims, crowdsourced
// data is not "surveyed"), 昙曜广场 conflation removed (莲花大道 kept on its
// surveyed way), secondary cave-group/cave-number labels zoom-only, label rects
// never cover numbered discs, initial center biased north (less south blank).
// Runs against the EXISTING loopback dev server (scripts/dev-local-server.mjs,
// http://127.0.0.1:8777/). A server is spawned only when nothing answers.
//   - geo map drawn (ivory bg, muted water, sandstone cliff, cinnabar route),
//     6 numbered stop markers + separate opening marker, OSM attribution
//   - map taps on stops 1 / 3 / 6 select station + audio + chapters (+ marker)
//   - zoom in/out changes scale, drag pans, reset refits; taps AFTER zoom+pan
//     on stops 1 / 3 / 6 still hit the correct marker (transform hit testing)
//   - marker symbols never sit under the zoom-control hit column (parent FINAL
//     review 2026-09-15: opening marker ended up under ⟲ after zoom+pan);
//     displaced symbols keep a leader tick to the true geolocation
//   - chapter seek from measured position, station-button -> map reverse sync
//   - same URL works after refresh; frozen manuscript/audio hashes unchanged
//     (full comparison against temp/qa/hashes-after-20260914-integration.txt;
//     miniprogram-data/yungang.json may differ by its `layout` field ONLY —
//     authorized native-integration edit — verified field-by-field against
//     temp/qa/yungang-before-layout-20260915.json)
//   - 375x812 + 390x844 screenshots
// Approximate rendering — headless Chromium is NOT the WeChat renderer.
// No visible windows: --headless=new. Usage: node temp/qa/qa-route-review-map-20260915-v02.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const base = "http://127.0.0.1:8777";
const url = `${base}/temp/qa/route-review-20260914-v03.html`;
const outDir = path.resolve("temp/qa");
const date = "20260915-v02";
const port = 11200 + Math.floor(Math.random() * 400);
const userDataDir = path.join(process.env.TEMP || "C:/Windows/Temp", `edge-cdp-qa-${Date.now()}`);
const viewports = [[375, 812], [390, 844]];
const report = { url, asserts: [], screenshots: [], playback: [], hashes: {} };

const stopCases = [
  { i: 0, tag: "stop1", station: "1. 入口山崖", src: "/audio-assets/yungang/20260914-full-v02/stop-01.mp3", chapters: 3, transcript: "先找一处不挡住通行的位置", duration: "5:20" },
  { i: 2, tag: "stop3", station: "3. 第 6 窟", src: "/audio-assets/yungang/20260914-full-v02/stop-03.mp3", chapters: 6, transcript: "进入第6窟，先辨认中央的大塔柱", duration: "10:53" },
  { i: 5, tag: "stop6", station: "6. 云冈博物馆", src: "/audio-assets/yungang/20260914-full-v02/stop-06-museum.mp3", chapters: 4, transcript: "进入博物馆后，先按当日展厅安排参观", duration: "5:29" }
];

// Frozen-file guard: every path in the post-integration baseline must hash
// identically (manuscript v04 sources, routes.js, all 96 detail JSONs,
// audio manifest pointers).
const baseline = fs.readFileSync(path.join(outDir, "hashes-after-20260914-integration.txt"), "utf8")
  .trim().split("\n")
  .map((l) => { const m = l.match(/^([0-9a-f]{64}) \*(.+)$/); return m ? { hash: m[1], file: m[2] } : null; })
  .filter(Boolean);
let hashOk = 0;
const hashBad = [];
const LAYOUT_EDIT_ALLOWED = "miniprogram-data/yungang.json"; // parent-authorized layout-only edit (2026-09-15)
for (const b of baseline) {
  if (!fs.existsSync(b.file)) { hashBad.push(b.file + " (missing)"); continue; }
  const h = crypto.createHash("sha256").update(fs.readFileSync(b.file)).digest("hex");
  if (h === b.hash) hashOk += 1;
  else if (b.file === LAYOUT_EDIT_ALLOWED) hashBad.push(b.file); // verified field-by-field below
  else hashBad.push(b.file);
}
report.hashes.baselineFiles = baseline.length;
report.hashes.unchanged = hashOk;
report.hashes.changed = hashBad;
// Layout-only verification for the authorized yungang.json edit: every
// top-level field except `layout` must deep-equal the pre-edit snapshot, and
// the new layout must carry the verified geo structure (6 stopsXy + geoFit).
const before = JSON.parse(fs.readFileSync(path.join(outDir, "yungang-before-layout-20260915.json"), "utf8"));
const now = JSON.parse(fs.readFileSync(LAYOUT_EDIT_ALLOWED, "utf8"));
const nonLayoutKeys = new Set(Object.keys(before).concat(Object.keys(now)).filter((k) => k !== "layout"));
const nonLayoutDiff = [...nonLayoutKeys].filter((k) => JSON.stringify(before[k]) !== JSON.stringify(now[k]));
report.hashes.yungangNonLayoutDiff = nonLayoutDiff;
const lay = now.layout;
report.hashes.yungangLayoutShape = !!(lay && Array.isArray(lay.stopsXy) && lay.stopsXy.length === 6 && lay.geoFit && lay.features && lay.features.cliff && lay.features.routeLegs);
report.hashes.yungangLayoutOnly = hashBad.includes(LAYOUT_EDIT_ALLOWED)
  ? nonLayoutDiff.length === 0 && report.hashes.yungangLayoutShape
  : "unchanged (layout edit not yet applied)";
// Record current audio object hashes as evidence (immutable v02 audio).
report.hashes.audio = {};
for (const f of ["intro.mp3", "stop-01.mp3", "stop-02.mp3", "stop-03.mp3", "stop-04-009-013-caves.mp3", "stop-05.mp3", "stop-06-museum.mp3", "manifest.json"]) {
  const p = path.join("audio-assets/yungang/20260914-full-v02", f);
  report.hashes.audio[f] = fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex") : "MISSING";
}

async function ensureServer() {
  try { const r = await fetch(url); if (r.ok) { console.log("dev server already on 8777 — reusing"); return null; } } catch { /* down */ }
  const child = spawn(process.execPath, ["scripts/dev-local-server.mjs"], { stdio: "ignore" });
  for (let i = 0; i < 40; i += 1) {
    try { const r = await fetch(url); if (r.ok) { console.log("dev server spawned for QA"); return child; } } catch { /* retry */ }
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
  await delay(2200);
}

const STATE = `(() => {
  const player = document.getElementById("player");
  const active = document.querySelector("#stations button.active");
  const c = document.getElementById("routeMap");
  const r = c.getBoundingClientRect();
  const dock = document.querySelector(".dock").getBoundingClientRect();
  const hint = document.getElementById("mapHint").getBoundingClientRect();
  const gs = window.__geoMap ? window.__geoMap.state() : null;
  return {
    mapError: window.__mapError || "",
    hasGeoMap: !!window.__geoMap,
    selected: gs ? gs.selected : null,
    scale: gs ? gs.scale : 0,
    fitS: gs ? gs.fitS : 0,
    cx: gs ? gs.cx : 0,
    cy: gs ? gs.cy : 0,
    initCy: gs ? gs.initCy : null,
    labelTexts: gs ? gs.labels.map((l) => l.text) : [],
    labelCoverDisc: gs ? gs.labels.some((l) => gs.discs.some((d) => l.x < d.x + d.r && l.x + l.w > d.x - d.r && l.y < d.y + d.r && l.y + l.h > d.y - d.r)) : null,
    discsOutside: gs ? gs.discs.filter((d) => d.x < d.r || d.x > gs.w - d.r || d.y < d.r || d.y > gs.h - d.r).length : null,
    ctlBlocked: gs ? gs.discs.filter((d) => d.x + d.r > gs.ctl.x && d.y - d.r < gs.ctl.y + gs.ctl.h).length : null,
    markerCount: gs ? gs.markers.length : 0,
    introMarker: gs ? gs.markers.filter((m) => m.key === "intro").length : 0,
    canvasW: Math.round(r.width), canvasH: Math.round(r.height),
    canvasTop: Math.round(r.top), canvasBottom: Math.round(r.bottom),
    hintBottom: Math.round(hint.bottom), dockTop: Math.round(dock.top),
    hintText: document.getElementById("mapHint").textContent,
    attrText: (document.querySelector(".map-attr") || { textContent: "" }).textContent,
    activeStation: active ? active.textContent : null,
    playerSrc: player.dataset.src || "",
    playerReadyState: player.readyState,
    playerDuration: Math.round((player.duration || 0) * 10) / 10,
    playerPaused: player.paused,
    playerTime: Math.round((player.currentTime || 0) * 10) / 10,
    dockTitle: document.getElementById("dockTitle").textContent,
    chapterCount: document.querySelectorAll("#chapters button").length,
    transcriptHead: (document.querySelector("#transcript p") || { textContent: "" }).textContent.slice(0, 80)
  };
})()`;

// Layer palette presence: cinnabar route/markers, muted water, sandstone
// cliff, ivory background — proves the source layers actually rendered.
const MAP_PIXELS = `(() => {
  const c = document.getElementById("routeMap");
  const ctx = c.getContext("2d");
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let cinnabar = 0, water = 0, cliff = 0, ivory = 0;
  for (let p = 0; p < d.length; p += 16) {
    const r = d[p], g = d[p + 1], b = d[p + 2];
    if (r === 168 && g === 61 && b === 49) cinnabar += 1;
    if (r === 179 && g === 196 && b === 205) water += 1;
    if (r === 176 && g === 138 && b === 94) cliff += 1;
    if (r === 247 && g === 244 && b === 236) ivory += 1;
  }
  return { cinnabar, water, cliff, ivory, w: c.width, h: c.height };
})()`;

// Marker fill check: scan the whole displaced disc and compare selected-fill
// (#7e2a20) vs unselected-fill (white) pixel counts.
const markerPx = (n) => `(() => {
  const c = document.getElementById("routeMap");
  const ctx = c.getContext("2d");
  const m = window.__geoMap.state().markers.find((x) => x.key === "stop" && x.n === ${n});
  if (!m) return { missing: true };
  const sx = c.width / c.getBoundingClientRect().width;
  const cx = Math.round(m.x * sx), cy = Math.round(m.y * sx);
  const R = Math.round(8 * sx);
  const d = ctx.getImageData(cx - R, cy - R, R * 2, R * 2).data;
  let sel = 0, white = 0;
  for (let p = 0; p < d.length; p += 4) {
    if (d[p] === 126 && d[p + 1] === 42 && d[p + 2] === 32) sel += 1;
    if (d[p] === 255 && d[p + 1] === 255 && d[p + 2] === 255) white += 1;
  }
  return { sel, white };
})()`;

async function clickAt(cdp, x, y) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}

async function clickMapStop(cdp, n) {
  const pt = await evaluate(cdp, `(() => { const c = document.getElementById("routeMap"); const r = c.getBoundingClientRect(); const m = window.__geoMap.state().markers.find((x) => x.key === "stop" && x.n === ${n}); return { x: Math.round(r.left + m.x), y: Math.round(r.top + m.y) }; })()`);
  await clickAt(cdp, pt.x, pt.y);
}

// Drag the map until stop n sits inside the canvas (markers can legitimately
// be off-screen after zoom+pan; users pan to them). Then it can be tapped.
async function bringMapStopIntoView(cdp, n) {
  for (let i = 0; i < 4; i += 1) {
    const q = await evaluate(cdp, `(() => { const c = document.getElementById("routeMap"); const r = c.getBoundingClientRect(); const st = window.__geoMap.state(); const m = st.markers.find((x) => x.key === "stop" && x.n === ${n}); return { mx: m.x, my: m.y, w: st.w, h: st.h, left: r.left, top: r.top }; })()`);
    if (q.mx > 24 && q.mx < q.w - 24 && q.my > 24 && q.my < q.h - 24) return;
    const dx = Math.round(q.w / 2 - q.mx), dy = Math.round(q.h / 2 - q.my);
    const sx = Math.round(q.left + q.w / 2), sy = Math.round(q.top + q.h / 2);
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: sx, y: sy, button: "left", clickCount: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: sx + dx, y: sy + dy, button: "left" });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: sx + dx, y: sy + dy, button: "left", clickCount: 1 });
    await delay(250);
  }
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
    await goto(cdp, url);

    // 1. initial state: geo map drawn, 6 stops + separate opening, above dock
    const s0 = await pollEval(cdp, STATE, (s) => s.hasGeoMap && s.markerCount === 7);
    assert(`${tag} geo map harness clean`, s0.mapError === "" && s0.hasGeoMap, s0.mapError.slice(0, 160));
    assert(`${tag} six stop markers + opening marker`, s0.markerCount === 7 && s0.introMarker === 1, `markers=${s0.markerCount} intro=${s0.introMarker}`);
    assert(`${tag} initial selection is opening (separate from stops)`, s0.selected === -1 && s0.activeStation === "开场｜先到石窟前" && s0.playerSrc.endsWith("/intro.mp3"), `${s0.selected} ${s0.activeStation}`);
    assert(`${tag} hint + OSM attribution with honesty note`, s0.hintText.includes("真实地理底图") && s0.attrText.includes("地理数据 © OpenStreetMap contributors") && s0.attrText.includes("非精确入口") && !s0.attrText.includes("实测"), s0.attrText.slice(0, 60));
    assert(`${tag} no 昙曜广场 conflation; 莲花大道 on its surveyed way`, !s0.labelTexts.some((t) => t.includes("昙曜广场")) && s0.labelTexts.includes("莲花大道"), s0.labelTexts.join(","));
    assert(`${tag} secondary cave-group labels hidden at default view`, !s0.labelTexts.some((t) => /^(东|中|西) /.test(t)) && !s0.labelTexts.includes("云冈堡"), s0.labelTexts.join(","));
    assert(`${tag} no label rectangle covers any numbered disc`, s0.labelCoverDisc === false, `cover=${s0.labelCoverDisc}`);
    assert(`${tag} all discs fully inside canvas`, s0.discsOutside === 0, `outside=${s0.discsOutside}`);
    assert(`${tag} no marker symbol under zoom-control column (default)`, s0.ctlBlocked === 0, `blocked=${s0.ctlBlocked}`);
    assert(`${tag} hint above map above audio dock`, s0.hintBottom <= s0.canvasTop + 1 && s0.canvasBottom < s0.dockTop, `hintBottom=${s0.hintBottom} canvas=${s0.canvasTop}..${s0.canvasBottom} dockTop=${s0.dockTop}`);
    assert(`${tag} canvas 296px high (south blank trimmed)`, s0.canvasW >= 300 && s0.canvasH === 296, `${s0.canvasW}x${s0.canvasH}`);
    assert(`${tag} fitted to viewport, initial center biased north`, Math.abs(s0.scale - s0.fitS) < 1e-9 && s0.cy === s0.initCy && s0.initCy < 0, `scale=${s0.scale} fit=${s0.fitS} cy=${s0.cy} initCy=${s0.initCy}`);
    const px0 = await evaluate(cdp, MAP_PIXELS);
    assert(`${tag} source layers drawn (water/cliff/route on ivory)`, px0.cinnabar > 80 && px0.water > 400 && px0.cliff > 10 && px0.ivory > 4000, JSON.stringify(px0));

    // 2. map taps on stops 1 / 3 / 6 (hit testing through the transform)
    for (const sc of stopCases) {
      await clickMapStop(cdp, sc.i + 1);
      const st = await pollEval(cdp, STATE, (s) => s.activeStation === sc.station && s.playerSrc.endsWith(sc.src) && s.playerReadyState >= 1 && s.playerDuration > 0);
      assert(`${tag} ${sc.tag} tap selects station`, st.activeStation === sc.station && st.selected === sc.i, `${st.activeStation} sel=${st.selected}`);
      assert(`${tag} ${sc.tag} tap loads matching audio`, st.playerSrc.endsWith(sc.src), st.playerSrc);
      assert(`${tag} ${sc.tag} audio metadata real`, st.playerReadyState >= 1 && st.playerDuration > 0, `readyState=${st.playerReadyState} duration=${st.playerDuration}s`);
      const fmtOk = await evaluate(cdp, `(() => { const d = Math.floor(document.getElementById("player").duration || 0); return Math.floor(d / 60) + ":" + String(d % 60).padStart(2, "0"); })()`);
      assert(`${tag} ${sc.tag} audio duration matches manifest`, fmtOk === sc.duration, `${fmtOk} vs ${sc.duration}`);
      assert(`${tag} ${sc.tag} chapters rendered`, st.chapterCount === sc.chapters, `chapters=${st.chapterCount}`);
      assert(`${tag} ${sc.tag} transcript matches stop`, st.transcriptHead.includes(sc.transcript), st.transcriptHead.slice(0, 50));
      assert(`${tag} ${sc.tag} dock title`, st.dockTitle.startsWith(sc.station), st.dockTitle);
      const pm = await evaluate(cdp, markerPx(sc.i + 1));
      assert(`${tag} ${sc.tag} map marker selected`, pm.sel > pm.white && pm.sel >= 20, `sel=${pm.sel} white=${pm.white}`);
      const other = stopCases.find((x) => x.i !== sc.i && x.i > sc.i) || stopCases.find((x) => x.i !== sc.i);
      const pn = await evaluate(cdp, markerPx(other.i + 1));
      assert(`${tag} ${sc.tag} other marker (${other.tag}) stays unselected`, pn.white > pn.sel && pn.white >= 20, `white=${pn.white} sel=${pn.sel}`);
      report.playback.push({ tag: `${tag}-${sc.tag}`, paused: st.playerPaused, time: st.playerTime });
      await shot(cdp, `route-review-map-${tag}-${sc.tag}.png`);
    }

    // 3. zoom + pan, then tap still hits the right marker (transform hit test)
    const before = await evaluate(cdp, STATE);
    await evaluate(cdp, `document.getElementById("zoomIn").click(); document.getElementById("zoomIn").click();`);
    await delay(300);
    const zin = await evaluate(cdp, STATE);
    assert(`${tag} zoom in raises scale`, Math.abs(zin.scale - before.scale * 1.6 * 1.6) < 1e-6, `${before.scale} -> ${zin.scale}`);
    assert(`${tag} zoomed view reveals secondary cave-group labels`, zin.labelTexts.some((t) => /^(东|中|西) /.test(t)) || zin.labelTexts.includes("云冈堡") || zin.labelTexts.length > before.labelTexts.length, `default=${before.labelTexts.length} zoomed=${zin.labelTexts.length}`);
    assert(`${tag} no marker symbol under zoom-control column (zoomed)`, zin.ctlBlocked === 0, `blocked=${zin.ctlBlocked}`);
    // drag the canvas ~60px left / 20px up
    const dragFrom = await evaluate(cdp, `(() => { const r = document.getElementById("routeMap").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: dragFrom.x, y: dragFrom.y, button: "left", clickCount: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: dragFrom.x - 60, y: dragFrom.y - 20, button: "left" });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: dragFrom.x - 60, y: dragFrom.y - 20, button: "left", clickCount: 1 });
    await delay(300);
    const pan = await evaluate(cdp, STATE);
    assert(`${tag} drag pans the view`, Math.abs(pan.cx - zin.cx) > 50 && Math.abs(pan.cy - zin.cy) > 10, `cx ${zin.cx} -> ${pan.cx}, cy ${zin.cy} -> ${pan.cy}`);
    assert(`${tag} drag did not change selection`, pan.selected === 5, `selected=${pan.selected}`);
    assert(`${tag} no marker symbol under zoom-control column (zoom+pan)`, pan.ctlBlocked === 0, `blocked=${pan.ctlBlocked}`);
    // parent review: after zoom+pan, taps on stops 1 / 3 / 6 must each hit the
    // correct marker and bind the matching audio + chapter list
    const panZoomCases = [
      { n: 1, sel: 0, station: "1. 入口山崖", src: "/stop-01.mp3", chapters: 3 },
      { n: 3, sel: 2, station: "3. 第 6 窟", src: "/stop-03.mp3", chapters: 6 },
      { n: 6, sel: 5, station: "6. 云冈博物馆", src: "/stop-06-museum.mp3", chapters: 4 }
    ];
    for (const pz of panZoomCases) {
      await bringMapStopIntoView(cdp, pz.n);
      await clickMapStop(cdp, pz.n);
      const spz = await pollEval(cdp, STATE, (s) => s.activeStation === pz.station && s.playerReadyState >= 1);
      assert(`${tag} after zoom+pan tap still selects stop ${pz.n}`, spz.activeStation === pz.station && spz.selected === pz.sel && spz.playerSrc.endsWith(pz.src) && spz.chapterCount === pz.chapters, `${spz.activeStation} sel=${spz.selected} src=${spz.playerSrc} ch=${spz.chapterCount}`);
      if (pz.n === 3) await shot(cdp, `route-review-map-${tag}-zoom-pan-stop3.png`);
    }
    await evaluate(cdp, `document.getElementById("zoomOut").click()`);
    await delay(200);
    const zout = await evaluate(cdp, STATE);
    assert(`${tag} zoom out lowers scale`, Math.abs(zout.scale - zin.scale / 1.6) < 1e-6, `${zin.scale} -> ${zout.scale}`);
    await evaluate(cdp, `document.getElementById("zoomReset").click()`);
    await delay(200);
    const rst = await evaluate(cdp, STATE);
    assert(`${tag} reset refits view (north-biased initial center)`, Math.abs(rst.scale - rst.fitS) < 1e-9 && Math.abs(rst.cx) < 1e-9 && Math.abs(rst.cy - rst.initCy) < 1e-9, `scale=${rst.scale} cx=${rst.cx} cy=${rst.cy} initCy=${rst.initCy}`);

    // 4. chapter seek on the selected stop (stop 3 = 第 6 窟, chapter 2 at 70.704s)
    await clickMapStop(cdp, 3); // reselect stop 3 (pan-zoom sequence ended on stop 6)
    await pollEval(cdp, STATE, (s) => s.playerReadyState >= 1 && s.playerSrc.endsWith("/stop-03.mp3"));
    await evaluate(cdp, `document.querySelectorAll("#chapters button")[1].click()`);
    await delay(600);
    const sk = await evaluate(cdp, `({ t: document.getElementById("player").currentTime, active: (document.querySelector("#chapters button.active span.t") || {}).textContent || "" })`);
    assert(`${tag} chapter tap seeks to measured position`, Math.abs(sk.t - 70.704) < 2.5, `currentTime=${sk.t}`);
    assert(`${tag} chapter tap marks active chapter`, sk.active === "1:10", sk.active);

    // 5. station button still drives the map (reverse sync)
    await evaluate(cdp, `[...document.querySelectorAll("#stations button")].find((b) => b.textContent.startsWith("4.")).click()`);
    await delay(400);
    const s4 = await evaluate(cdp, STATE);
    const p4 = await evaluate(cdp, markerPx(4));
    assert(`${tag} station button selects stop 4`, s4.activeStation === "4. 第 9-13 窟" && s4.playerSrc.endsWith("/stop-04-009-013-caves.mp3"), `${s4.activeStation} / ${s4.playerSrc}`);
    assert(`${tag} station button highlights map marker 4`, p4.sel > p4.white && p4.sel >= 20, `sel=${p4.sel} white=${p4.white}`);

    // 6. same URL after refresh: map redraws, state resets to the opening
    await goto(cdp, url);
    const sr = await pollEval(cdp, STATE, (s) => s.hasGeoMap && s.markerCount === 7);
    const pxr = await evaluate(cdp, MAP_PIXELS);
    assert(`${tag} refresh: geo map harness clean`, sr.mapError === "" && sr.hasGeoMap, sr.mapError.slice(0, 160));
    assert(`${tag} refresh: layers + markers redrawn`, sr.markerCount === 7 && pxr.cinnabar > 80 && pxr.water > 400, `markers=${sr.markerCount} cinnabar=${pxr.cinnabar} water=${pxr.water}`);
    assert(`${tag} refresh: opening selected at same URL`, sr.selected === -1 && sr.activeStation === "开场｜先到石窟前" && sr.playerSrc.endsWith("/intro.mp3"), `${sr.activeStation} / ${sr.playerSrc}`);
    assert(`${tag} refresh: no marker symbol under zoom-control column`, sr.ctlBlocked === 0, `blocked=${sr.ctlBlocked}`);
    await shot(cdp, `route-review-map-${tag}-refreshed.png`);
  }

  const unexpectedChanges = hashBad.filter((f) => f !== LAYOUT_EDIT_ALLOWED);
  assert("frozen manuscript/detail/routes/audio-pointer files unchanged (101-file baseline)", unexpectedChanges.length === 0 && hashOk + (hashBad.length - unexpectedChanges.length) === baseline.length, `${hashOk}/${baseline.length} unchanged${unexpectedChanges.length ? " UNEXPECTED: " + unexpectedChanges.join(",") : ""}${hashBad.includes(LAYOUT_EDIT_ALLOWED) ? " (yungang.json layout edit present)" : ""}`);
  assert("yungang.json differs at most by authorized layout field (non-layout deep-equal)", report.hashes.yungangLayoutOnly === true || report.hashes.yungangLayoutOnly === "unchanged (layout edit not yet applied)", JSON.stringify(report.hashes.yungangNonLayoutDiff));
  assert("v02 audio objects present + hashed", Object.values(report.hashes.audio).every((v) => v !== "MISSING"), Object.keys(report.hashes.audio).length + " files");

  const failures = report.asserts.filter((a) => !a.pass);
  fs.writeFileSync(path.join(outDir, `route-review-map-${date}-qa-report.json`), JSON.stringify(report, null, 2));
  console.log(failures.length ? `\n${failures.length} ASSERTION FAILURES` : "\nALL ASSERTIONS PASSED");
  cdp.close();
} finally {
  browser.kill();
  if (serverChild) serverChild.kill();
  await delay(1500);
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); }
  catch { /* best-effort cleanup */ }
}
