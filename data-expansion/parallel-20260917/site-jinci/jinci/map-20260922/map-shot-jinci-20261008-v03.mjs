// Drive headless Edge over CDP to screenshot the jinci proposal-preview harness
// v02 (JC-M001/M002 fix) in 4 states (390/375 x default/zoom2). Silent, no GUI
// window, temp profile inside the output dir. Viewport = map canvas (250) +
// legend strip (58). PNG at deviceScaleFactor=2; per-state __qa JSON.
// v03 (2026-10-08): shots of overlay-preview-20261008/harness.html built by
// map-harness-jinci-20261008-v02.mjs (intro「开场」text label omitted per JC-M001;
// legend 编号=站点顺序 / 讲解终点(难老泉)·非出口 per JC-M002). Same v02 layout
// geometry (route-layout-proposal-jinci-20260922-v02.json), unchanged.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, "overlay-preview-20261008");
const harness = "file:///" + path.join(outDir, "harness.html").replace(/\\/g, "/");
const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

const MAP_H = 250;
const LEGEND_H = 58;
const STATES = [
  { name: "proposal-v03-390-default", query: "w=390&stop=0&zoom=1", cssW: 390, note: "390px 默认视图，第1站(入口)选中；下方为提案图例条" },
  { name: "proposal-v03-375-default", query: "w=375&stop=0&zoom=1", cssW: 375, note: "375px 默认视图（iPhone X/11 Pro/12 mini 宽）" },
  { name: "proposal-v03-390-zoom2-cluster", query: "w=390&stop=3&zoom=2&focus=2,3,4", cssW: 390, note: "390px 放大2倍聚焦献殿/鱼沼飞梁/圣母殿簇，第4站(鱼沼飞梁)选中；屏定指北针/比例尺应可见" },
  { name: "proposal-v03-375-zoom2-cluster", query: "w=375&stop=3&zoom=2&focus=2,3,4", cssW: 375, note: "375px 放大2倍同区" }
];

function assert(c, m) { if (!c) throw new Error(m); }
async function readJson(endpoint, attempts = 60) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const r = await fetch(endpoint);
      if (r.ok) return r.json();
      lastError = new Error(`HTTP ${r.status}`);
    } catch (e) { lastError = e; }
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
const userDataDir = path.join(outDir, ".edge-profile");
const browser = spawn(edgePath, [
  "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--mute-audio",
  `--remote-debugging-port=${port}`, "--window-size=440,340",
  `--user-data-dir=${userDataDir}`, "about:blank"
]);

const results = [];
try {
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t) => t.type === "page");
  assert(page?.webSocketDebuggerUrl, "no page target");
  const cdp = await connectCdp(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  for (const st of STATES) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: st.cssW, height: MAP_H + LEGEND_H, deviceScaleFactor: 2, mobile: true });
    await cdp.send("Page.navigate", { url: `${harness}?${st.query}` });
    let ready = false, err = null;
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
    const qa = JSON.parse(qr.result.value);
    const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    const pngPath = path.join(outDir, `${st.name}.png`);
    fs.writeFileSync(pngPath, Buffer.from(shot.data, "base64"));
    fs.writeFileSync(path.join(outDir, `${st.name}.json`), JSON.stringify({ state: st, qa }, null, 1));
    results.push({ name: st.name, png: pngPath, qa });
    console.log(`${st.name}: shot ok; discs=${qa.geoDebug?.discs?.length} labels=${qa.geoDebug?.labels?.length} end=${qa.overlay?.endMarker ? "y" : "n"} screenFixed=${qa.overlay?.screenFixed ? "y" : "n"} legendMaxX1=${qa.overlay?.legend?.maxX1} rowOverflow=${qa.overlay?.legend?.rowOverflow} skipped=${qa.overlay?.skipped?.length}`);
  }
  cdp.close();
} finally {
  browser.kill();
}

const capture = {
  capturedAt: new Date().toISOString(),
  renderer: "map canvas: miniprogram/miniprogram/pages/route/index.js injected copy (renderGeoLayoutMap/renderMapCanvas) with ONE documented proposal patch — intro「开场」text label omitted at the shared anchor (JC-M001; both geoStationLabel intro call sites neutralized in the injected copy only, shared source untouched; 起 disc kept), Chromium Canvas2D, system CJK fonts, real ctx.measureText. Layout: route-layout-proposal-jinci-20260922-v02.json embedded in harness.html (built by map-harness-jinci-20261008-v02.mjs). Overlay v02 (终 end marker at last stop, screen-fixed compass/scale at zoom, legend strip: 编号=站点顺序 / 开场(入口) / 讲解终点(难老泉)·非出口 + attribution + 约示 + 未画步行线说明): proposal layer, NOT page code.",
  evidenceLevel: "proposal preview: real page render (one documented JC-M001 label-omission patch on the injected copy) + clearly separated proposal overlay in desktop Chromium; NOT current page behavior, NOT the WeChat IDE simulator (IDE not running; GUI forbidden) — simulator layer remains pending",
  states: results.map((r) => ({
    name: r.name,
    png: path.basename(r.png),
    mapView: r.qa.mapView,
    cssW: r.qa.cssW,
    cssH: r.qa.cssH,
    legendH: LEGEND_H,
    discs: r.qa.geoDebug?.discs?.length,
    labels: r.qa.geoDebug?.labels?.length,
    endMarker: r.qa.overlay?.endMarker || null,
    screenFixed: r.qa.overlay?.screenFixed || null,
    legendMaxX1: r.qa.overlay?.legend?.maxX1,
    legendRowOverflow: r.qa.overlay?.legend?.rowOverflow,
    skipped: r.qa.overlay?.skipped
  }))
};
fs.writeFileSync(path.join(outDir, "overlay-capture-20261008.json"), JSON.stringify(capture, null, 1));

const lines = [];
for (const f of ["harness.html", "overlay-capture-20261008.json", ...results.flatMap((r) => [`${r.name}.png`, `${r.name}.json`])]) {
  const h = createHash("sha256").update(fs.readFileSync(path.join(outDir, f))).digest("hex");
  lines.push(`${h}  ${f}`);
}
fs.writeFileSync(path.join(outDir, "sha256-20261008.txt"), lines.join("\n") + "\n");
console.log("capture summary + sha256 written");
