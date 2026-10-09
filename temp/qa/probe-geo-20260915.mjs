// One-off probe: dump marker positions + label slot decisions at 375px.
import fs from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const port = 11900 + Math.floor(Math.random() * 200);
const userDataDir = (process.env.TEMP || "C:/Windows/Temp") + `/edge-probe-${Date.now()}`;
const browser = spawn(edgePath, ["--headless=new", "--disable-gpu", "--mute-audio", `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, "--window-size=390,844", "about:blank"], { stdio: "ignore" });
let targets;
for (let i = 0; i < 60; i += 1) { try { const r = await fetch(`http://127.0.0.1:${port}/json/list`); if (r.ok) { targets = await r.json(); break; } } catch {} await delay(250); }
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
const pending = new Map(); let id = 1;
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id).res(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { const i = id++; pending.set(i, { res }); ws.send(JSON.stringify({ id: i, method, params })); }).then((m) => m.result);
await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html" });
await delay(2500);
const out = await send("Runtime.evaluate", { expression: `JSON.stringify({ markers: window.__geoMap.state().markers, labels: window.__dbgLabels, placed: window.__dbgPlaced }, null, 1)`, returnByValue: true });
console.log(out.result.value);
browser.kill();
await delay(800);
try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
