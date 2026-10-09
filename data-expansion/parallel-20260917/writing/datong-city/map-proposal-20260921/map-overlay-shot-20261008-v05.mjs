// Drive headless Edge over CDP to screenshot the datong-city proposal-preview
// harness v05 in 4 states (same view states as v01–v03 for direct comparability).
// Silent, no GUI window, temp profile inside the output dir. Viewport = map
// canvas (250) + legend strip (74, grew a row for the P03 street/reference split).
// PNG at deviceScaleFactor=2; per-state __qa JSON (page geoDebug + overlay debug).
// v05 evidence crops (parent-review-20260923-v02 DT-C-MAP-P01/P02/P03):
//   - disc1/disc3/disc4 close-ups in both default states (P01 opaque repaint +
//     tick avoidance; v03 had ticks inside discs 3/4 and the annulus sliver at 1)
//   - the 起点/开场/山门 cluster in both default states (P02 covered 开场 label)
//   - temple-leg area in 390 zoom (P03 dashed reference legs) + legend strip
//   - compass zoom crops (VE-CT-07 regression) + end-marker/tick crops (P029)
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
const LEGEND_H = 74;
const STATES = [
  { name: "proposal-v05-390-default", query: "w=390&stop=0&zoom=1", cssW: 390, note: "390px 默认视图，开机初始态第1站选中；下方为提案图例条" },
  { name: "proposal-v05-375-default", query: "w=375&stop=0&zoom=1", cssW: 375, note: "375px 默认视图（iPhone X/11 Pro/12 mini 宽）" },
  { name: "proposal-v05-390-zoom2-sel2", query: "w=390&stop=1&zoom=2", cssW: 390, note: "390px 放大2倍聚焦华严寺建筑群，第2站选中；屏定指北针应避开钟楼标签（VE-CT-07）；寺内段应为虚线（P03）" },
  { name: "proposal-v05-375-zoom2-sel2", query: "w=375&stop=1&zoom=2", cssW: 375, note: "375px 放大2倍同区" }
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
  `--remote-debugging-port=${port}`, "--window-size=440,360",
  `--user-data-dir=${userDataDir}`, "about:blank"
]);

const results = [];
const cropFiles = [];
try {
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t) => t.type === "page");
  assert(page?.webSocketDebuggerUrl, "no page target");
  const cdp = await connectCdp(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  const saveCrop = async (fname, cx, cy, w, h) => {
    const x = Math.max(0, Math.round(cx - w / 2));
    const y = Math.max(0, Math.round(cy - h / 2));
    const shot = await cdp.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
      clip: { x, y, width: Math.min(w, 440 - x), height: Math.min(h, MAP_H + LEGEND_H - y), scale: 2 }
    });
    fs.writeFileSync(path.join(outDir, fname), Buffer.from(shot.data, "base64"));
    cropFiles.push(fname);
  };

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
    console.log(`${st.name}: shot ok; refLegs=${qa.overlay?.refLegs?.length} arrows=${qa.overlay?.arrows?.length} ticks=${qa.overlay?.gapTicks?.length} gapLabels=${qa.overlay?.gapLabels?.length} end=${qa.overlay?.endMarker ? "y" : "n"} discsRepainted=${qa.overlay?.discRepaint?.length} simplification=${qa.overlay?.simplification ? "y" : "n"} screenFixed=${qa.overlay?.screenFixed ? "y" : "n"} legendMaxX1=${qa.overlay?.legend?.maxX1} rowOverflow=${qa.overlay?.legend?.rowOverflow} skipped=${qa.overlay?.skipped?.length}`);

    // evidence crops (screen CSS px; fit->screen via mapView)
    const mv = qa.mapView;
    const toScr = (wx, wy) => [wx * mv.scale + mv.ox, wy * mv.scale + mv.oy];
    const discs = qa.geoDebug?.discs || [];
    const tag = st.cssW;
    if (st.name.endsWith("default")) {
      // P01: discs 1 (selected), 3, 4 close-ups
      for (const [idx, label] of [[1, "disc1"], [3, "disc3"], [4, "disc4"]]) {
        if (discs[idx]) {
          const [sx, sy] = toScr(discs[idx].x, discs[idx].y);
          await saveCrop(`_crop-v05-${label}-${tag}-default.png`, sx, sy, 90, 90);
        }
      }
      // P02: 起点/开场/山门 cluster around intro + disc1
      if (discs[0] && discs[1]) {
        const [ax, ay] = toScr(discs[0].x, discs[0].y);
        const [bx, by] = toScr(discs[1].x, discs[1].y);
        await saveCrop(`_crop-v05-cluster-${tag}-default.png`, (ax + bx) / 2, (ay + by) / 2 + 40, 170, 170);
      }
      // legend strip (P03 split samples)
      await saveCrop(`_crop-v05-legend-${tag}-default.png`, st.cssW / 2, MAP_H + LEGEND_H / 2, st.cssW, LEGEND_H);
    }
    if (st.name === "proposal-v05-390-zoom2-sel2") {
      // P03: temple reference legs dashed — area between discs 1 and 3
      if (discs[1] && discs[3]) {
        const [ax, ay] = toScr(discs[1].x, discs[1].y);
        const [bx, by] = toScr(discs[3].x, discs[3].y);
        await saveCrop("_crop-v05-temple-legs-390-zoom.png", (ax + bx) / 2, (ay + by) / 2, 220, 160);
      }
      await saveCrop("_crop-v05-legend-390-zoom.png", st.cssW / 2, MAP_H + LEGEND_H / 2, st.cssW, LEGEND_H);
    }
    const sf = qa.overlay?.screenFixed;
    if (sf?.compass) {
      await saveCrop(`_crop-v05-compass-${st.cssW}-zoom.png`, sf.compass.x, sf.compass.y + 6, 190, 110);
    }
    if (st.name === "proposal-v05-390-default") {
      if (qa.overlay?.endMarker) {
        await saveCrop("_crop-v05-end-default.png", qa.overlay.endMarker.x, qa.overlay.endMarker.y, 150, 110);
      }
      const ticks = qa.overlay?.gapTicks || [];
      for (let i = 0; i < ticks.length; i += 1) {
        await saveCrop(`_crop-v05-tick${i}.png`, ticks[i].x, ticks[i].y, 120, 90);
      }
    }
  }
  cdp.close();
} finally {
  browser.kill();
}

const capture = {
  capturedAt: new Date().toISOString(),
  renderer: "map canvas: miniprogram/miniprogram/pages/route/index.js verbatim (renderGeoLayoutMap/renderMapCanvas), Chromium Canvas2D, system CJK fonts, real ctx.measureText. Overlay v05 (reference legs dashed per evidence split, direction chevrons, gap ticks with disc-avoidance pullback ladder, gap labels both gaps, 终 end marker, default-state 开场-label cover with road restore, opaque disc repaint to rOuter, screen-fixed compass/scale at zoom with collision-searched compass position, 4-row legend strip with street/reference split): 20261008 proposal layer, NOT page code.",
  evidenceLevel: "proposal preview: real page render + clearly separated proposal overlay in desktop Chromium; NOT current page behavior, NOT the WeChat IDE simulator (IDE not running; GUI forbidden) — simulator layer remains pending",
  states: results.map((r) => ({
    name: r.name,
    png: path.basename(r.png),
    mapView: r.qa.mapView,
    cssW: r.qa.cssW,
    cssH: r.qa.cssH,
    legendH: LEGEND_H,
    refLegs: r.qa.overlay?.refLegs,
    arrows: r.qa.overlay?.arrows?.length,
    gapTicks: r.qa.overlay?.gapTicks,
    gapLabels: r.qa.overlay?.gapLabels?.length,
    endMarker: r.qa.overlay?.endMarker || null,
    discRepaint: r.qa.overlay?.discRepaint,
    simplification: r.qa.overlay?.simplification || null,
    screenFixed: r.qa.overlay?.screenFixed || null,
    legendMaxX1: r.qa.overlay?.legend?.maxX1,
    legendRowOverflow: r.qa.overlay?.legend?.rowOverflow,
    skipped: r.qa.overlay?.skipped
  })),
  crops: cropFiles
};
fs.writeFileSync(path.join(outDir, "overlay-capture-20261008.json"), JSON.stringify(capture, null, 1));

const lines = [];
for (const f of ["harness.html", "route-layout-derived-20261008-v05.json", "overlay-capture-20261008.json", ...results.flatMap((r) => [`${r.name}.png`, `${r.name}.json`]), ...cropFiles]) {
  const h = createHash("sha256").update(fs.readFileSync(path.join(outDir, f))).digest("hex");
  lines.push(`${h}  ${f}`);
}
fs.writeFileSync(path.join(outDir, "sha256-20261008.txt"), lines.join("\n") + "\n");
console.log("capture summary + sha256 written");
