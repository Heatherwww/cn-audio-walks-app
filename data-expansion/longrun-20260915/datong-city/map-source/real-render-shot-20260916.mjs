// Drive headless Edge over CDP to screenshot the real-render harness
// (harness.html) in 4 states. Silent, no GUI window, temp profile inside the
// output dir. Mirrors the mechanism of qa-screenshot.mjs (repo-proven), with
// readiness = window.__qaReady and per-state capture of window.__qa (the
// page's own geoDebug: real-measureText label rects and disc positions).
// Output PNGs are at deviceScaleFactor=2 for legibility; layout geometry is
// computed by the page code in CSS px (dpr=3 bitmap, like the iPhone sim).
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, "real-render-20260916");
const harness = "file:///" + path.join(outDir, "harness.html").replace(/\\/g, "/");
const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

const STATES = [
  { name: "real-390-default", query: "w=390&stop=0&zoom=1", cssW: 390, note: "390px 默认视图（模拟器同宽 iPhone 12/13/14），开机初始态第1站选中" },
  { name: "real-375-default", query: "w=375&stop=0&zoom=1", cssW: 375, note: "375px 默认视图（iPhone X/11 Pro/12 mini 宽），开机初始态第1站选中" },
  { name: "real-390-zoom2-sel2", query: "w=390&stop=1&zoom=2", cssW: 390, note: "390px 放大2倍聚焦华严寺建筑群，第2站（大雄宝殿）选中带环" },
  { name: "real-375-zoom2-sel2", query: "w=375&stop=1&zoom=2", cssW: 375, note: "375px 放大2倍同区" }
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
  `--remote-debugging-port=${port}`, "--window-size=440,320",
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
    // canvas cssH = clamp(cssW*650/762.6, 230, 250) = 250 for 375/390
    const cssH = 250;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: st.cssW, height: cssH, deviceScaleFactor: 2, mobile: true });
    await cdp.send("Page.navigate", { url: `${harness}?${st.query}` });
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
    const pngPath = path.join(outDir, `${st.name}.png`);
    fs.writeFileSync(pngPath, Buffer.from(shot.data, "base64"));
    fs.writeFileSync(path.join(outDir, `${st.name}.json`), JSON.stringify({ state: st, qa }, null, 1));
    results.push({ name: st.name, png: pngPath, qa });
    console.log(`${st.name}: ${st.cssW}x${cssH} shot ok; discs=${qa.geoDebug?.discs?.length} labels=${qa.geoDebug?.labels?.length}`);
  }
  cdp.close();
} finally {
  browser.kill();
}
fs.writeFileSync(path.join(outDir, "real-render-capture-20260916.json"), JSON.stringify({
  capturedAt: new Date().toISOString(),
  renderer: "miniprogram/miniprogram/pages/route/index.js verbatim (renderGeoLayoutMap/geoStationLabel/drawGeoScene/renderMapCanvas), Chromium Canvas2D, system CJK fonts, real ctx.measureText",
  evidenceLevel: "real page code + real fonts + real container size in desktop Chromium; NOT the WeChat IDE simulator (IDE not running; launching GUI forbidden) — simulator layer remains pending",
  states: results.map((r) => ({ name: r.name, png: path.basename(r.png), discs: r.qa.geoDebug?.discs?.length, labels: r.qa.geoDebug?.labels?.length, mapView: r.qa.mapView, cssW: r.qa.cssW, cssH: r.qa.cssH, dpr: r.qa.dpr }))
}, null, 1));
console.log("capture summary written");
