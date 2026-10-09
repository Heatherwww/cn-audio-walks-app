// Probe native harness label rects at the QA panzoom state (375x812):
// pinch 100->200px then drag (-60,-40), then dump geoDebug label rects in
// fit space, mapView, and computed SCREEN rects vs canvas bounds.
import fs from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const base = "http://127.0.0.1:8777";
const url = `${base}/temp/qa/native-approx-20260915-v01.html?route=yungang`;
const port = 11600 + Math.floor(Math.random() * 400);
const userDataDir = (process.env.TEMP || "C:/Windows/Temp") + `/edge-cdp-probe-${Date.now()}`;

const browser = spawn(edgePath, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, "--window-size=375,812", "about:blank"], { stdio: "ignore" });
const readJson = async (ep, n = 60) => { let e; for (let i = 0; i < n; i++) { try { const r = await fetch(ep); if (r.ok) return r.json(); } catch (x) { e = x; } await delay(250); } throw e; };
const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
const pending = new Map(); let nextId = 1;
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id).res(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); }).then((m) => { if (m.error) throw new Error(m.error.message); return m.result; });
const evaljs = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url });
await delay(2500);
// E0: fresh load, jump straight to the failing state, ONE render — ghost?
await evaljs(`(() => { const p = window.__page; p.mapView = { scale: 2, ox: -188, oy: -66 }; p.renderMapCanvas(); return true; })()`);
await delay(150);
const du0 = await evaljs(`document.getElementById("routeMap").toDataURL("image/png")`);
fs.writeFileSync("temp/qa/probe-direct-state.png", Buffer.from(du0.split(",")[1], "base64"));
console.log("saved direct-state");
// instrument text draws, re-render, list every call for the ghosted label
const calls = await evaljs(`(() => {
  const p = window.__page; const ctx = p.canvasCtx;
  const calls = [];
  const of = ctx.fillText.bind(ctx), os = ctx.strokeText.bind(ctx);
  ctx.fillText = (t, x, y) => { calls.push(["fill", t, Math.round(x * 100) / 100, Math.round(y * 100) / 100]); return of(t, x, y); };
  ctx.strokeText = (t, x, y) => { calls.push(["stroke", t, Math.round(x * 100) / 100, Math.round(y * 100) / 100]); return os(t, x, y); };
  p.renderMapCanvas();
  return calls.filter((c) => String(c[1]).includes("9-13") || String(c[1]).includes("5-13"));
})()`);
console.log("text calls:", JSON.stringify(calls));
await evaljs(`(() => { const p = window.__page; p.onMapTouchStart({ touches: [{ x: 100, y: 100 }, { x: 200, y: 100 }] }); p.onMapTouchMove({ touches: [{ x: 50, y: 100 }, { x: 250, y: 100 }] }); p.onMapTouchEnd(); return true; })()`);
await delay(200);
await evaljs(`(() => { const p = window.__page; p.onMapTouchStart({ touches: [{ x: 180, y: 100 }] }); p.onMapTouchMove({ touches: [{ x: 120, y: 60 }] }); p.onMapTouchEnd(); return true; })()`);
await delay(200);
// replicate the QA flow: bring stop1 into view + tap, then stop3 + tap
const NSTATEQ = `(() => {
  const p = window.__page; const mv = p.mapView;
  const c = document.getElementById("routeMap"); const r = c.getBoundingClientRect();
  const dbg = p.geoDebug || { labels: [], discs: [] };
  return { mv, canvasLeft: r.left, canvasTop: r.top, canvasW: Math.round(r.width), canvasH: Math.round(r.height),
    discsScr: dbg.discs.map((d) => d ? { sx: r.left + mv.ox + d.x * mv.scale, sy: r.top + mv.oy + d.y * mv.scale } : null) };
})()`;
const bringTap = async (i) => {
  for (let k = 0; k < 5; k += 1) {
    const st = await evaljs(NSTATEQ);
    const q = st.discsScr[i + 1]; // discs[0]=intro
    const inX = q.sx > st.canvasLeft + 16 && q.sx < st.canvasLeft + st.canvasW - 16;
    const inY = q.sy > st.canvasTop + 16 && q.sy < st.canvasTop + st.canvasH - 16;
    if (inX && inY) break;
    const dx = Math.round(st.canvasLeft + st.canvasW / 2 - q.sx), dy = Math.round(st.canvasTop + st.canvasH / 2 - q.sy);
    const x0 = Math.round(st.canvasLeft + st.canvasW / 2), y0 = Math.round(st.canvasTop + st.canvasH / 2);
    await evaljs(`(() => { const p = window.__page; p.onMapTouchStart({ touches: [{ x: ${x0}, y: ${y0} }] }); p.onMapTouchMove({ touches: [{ x: ${x0 + dx}, y: ${y0 + dy} }] }); p.onMapTouchEnd(); return true; })()`);
    await delay(150);
  }
  const st = await evaljs(NSTATEQ);
  const q = st.discsScr[i + 1];
  const x = Math.round(q.sx), y = Math.round(q.sy);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await delay(200);
};
await bringTap(0);
await bringTap(2);
// raw canvas bitmap (no compositor): is the slice in the canvas itself?
const dataUrl = await evaljs(`document.getElementById("routeMap").toDataURL("image/png")`);
fs.writeFileSync("temp/qa/probe-panzoom-375-raw-canvas.png", Buffer.from(dataUrl.split(",")[1], "base64"));
console.log("saved raw canvas");
// E1: force one more full render in the same state, dump again
await evaljs(`window.__page.renderMapCanvas()`);
await delay(150);
const dataUrl2 = await evaljs(`document.getElementById("routeMap").toDataURL("image/png")`);
fs.writeFileSync("temp/qa/probe-panzoom-375-rerender.png", Buffer.from(dataUrl2.split(",")[1], "base64"));
const mvNow = await evaljs(`JSON.stringify(window.__page.mapView)`);
console.log("saved rerender, mv=", mvNow);
// E2: pixel column scan through the sliced label (device px)
const scan = await evaljs(`(() => {
  const c = document.getElementById("routeMap");
  const ctx = c.getContext("2d");
  // label rect css x 81..187 y 27..59 -> device x 162..374 y 54..118
  // per row: darkest pixel luminance + its x, across the label band
  const rows = [];
  for (let y = 40; y < 130; y += 2) {
    const d = ctx.getImageData(162, y, 212, 1).data;
    let minL = 999, minX = -1, minC = "";
    for (let i = 0; i < 212; i += 1) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      const l = r + g + b;
      if (l < minL) { minL = l; minX = 162 + i; minC = r + "," + g + "," + b; }
    }
    rows.push(y + ":" + minC + "@x" + minX);
  }
  return rows.join(" ");
})()`);
console.log("band scan:", scan);
const out = await evaljs(`(() => {
  const p = window.__page;
  const mv = p.mapView;
  const dbg = p.geoDebug || { labels: [], discs: [] };
  const W = p.canvasCssWidth, H = p.canvasCssHeight;
  const scr = (r) => ({ x0: Math.round((mv.ox + r.x0 * mv.scale) * 10) / 10, y0: Math.round((mv.oy + r.y0 * mv.scale) * 10) / 10,
    x1: Math.round((mv.ox + r.x1 * mv.scale) * 10) / 10, y1: Math.round((mv.oy + r.y1 * mv.scale) * 10) / 10, t: r.t });
  const c = document.getElementById("routeMap");
  const rect = c ? c.getBoundingClientRect() : null;
  return { mv, W, H, canvasTop: rect ? rect.top : null, canvasLeft: rect ? rect.left : null,
    labels: dbg.labels.map(scr),
    discs: dbg.discs.map((d) => ({ x: Math.round((mv.ox + d.x * mv.scale) * 10) / 10, y: Math.round((mv.oy + d.y * mv.scale) * 10) / 10, r: d.r * mv.scale })) };
})()`);
console.log(JSON.stringify(out, null, 1));
// same-state screenshot: does the label artifact reproduce deterministically?
const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("temp/qa/probe-panzoom-375.png", Buffer.from(shot.data, "base64"));
console.log("saved temp/qa/probe-panzoom-375.png");
browser.kill();
try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5 }); } catch {}
