// Quick headless screenshot of the review page map (2 viewports + zoomed state).
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const url = "http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html";
const port = 11200 + Math.floor(Math.random() * 400);
const userDataDir = path.join(process.env.TEMP || "C:/Windows/Temp", `edge-cdp-shot-${Date.now()}`);

let serverChild = null;
try { const r = await fetch(url); if (!r.ok) throw 0; console.log("server up"); }
catch { serverChild = spawn(process.execPath, ["scripts/dev-local-server.mjs"], { stdio: "ignore" }); await delay(1500); }

const browser = spawn(edgePath, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, "--window-size=390,844", "about:blank"], { stdio: "ignore" });

const readJson = async (ep, n = 60) => { let e; for (let i = 0; i < n; i++) { try { const r = await fetch(ep); if (r.ok) return r.json(); } catch (x) { e = x; } await delay(250); } throw e; };
const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
const pending = new Map(); let nextId = 1;
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id).res(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); }).then((m) => { if (m.error) throw new Error(m.error.message); return m.result; });
const evaljs = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

await send("Page.enable");
for (const [w, h] of [[375, 812], [390, 844]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: "about:blank" }); await delay(300);
  await send("Page.navigate", { url }); await delay(2200);
  const st = await evaljs(`({ err: window.__mapError || "", state: window.__geoMap ? window.__geoMap.state() : null })`);
  console.log(w, "err=", st.err || "none", st.state ? `scale=${st.state.scale.toFixed(3)} fit=${st.state.fitS.toFixed(3)} markers=${st.state.markers.length}` : "NO GEOMAP");
  if (st.state) console.log("  markers:", st.state.markers.map((m) => `${m.key}${m.n}@${Math.round(m.x)},${Math.round(m.y)}`).join(" "));
  const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join("temp/qa", name), Buffer.from(r.data, "base64")); console.log("saved", name); };
  // scroll map into view for the shot
  await evaljs(`document.getElementById("routeMap").scrollIntoView({block:"start"})`); await delay(300);
  await shot(`geo-map-quickshot-${w}-default.png`);
  await evaljs(`document.getElementById("zoomIn").click(); document.getElementById("zoomIn").click(); document.getElementById("zoomIn").click();`); await delay(400);
  await shot(`geo-map-quickshot-${w}-zoom3.png`);
  await evaljs(`document.getElementById("zoomReset").click();`); await delay(200);
}
browser.kill(); if (serverChild) serverChild.kill();
await delay(1200);
try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5 }); } catch {}
