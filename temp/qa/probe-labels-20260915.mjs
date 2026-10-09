// One-off probe: dump geo map label/disc geometry at default view for the
// label-ambiguity audit (parent review 20260915: six discs visible, every
// station label unambiguously tied to its own disc, no label covers a disc).
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const url = "http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html";
const port = 11200 + Math.floor(Math.random() * 400);
const userDataDir = (process.env.TEMP || "C:/Windows/Temp") + `/edge-cdp-probe-${Date.now()}`;

let serverChild = null;
try { const r = await fetch(url); if (!r.ok) throw 0; } catch { serverChild = spawn(process.execPath, ["scripts/dev-local-server.mjs"], { stdio: "ignore" }); await delay(1500); }
const browser = spawn(edgePath, ["--headless=new", "--disable-gpu", "--mute-audio", `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, "--window-size=390,844", "about:blank"], { stdio: "ignore" });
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
  await send("Page.navigate", { url }); await delay(2000);
  const st = await evaljs(`window.__geoMap ? window.__geoMap.state() : null`);
  if (!st) { console.log(w, "NO GEOMAP", await evaljs("window.__mapError||''")); continue; }
  console.log(`== ${w} default: scale=${st.scale.toFixed(3)} cy=${st.cy} h=${st.h}`);
  for (const d of st.discs) console.log(`  disc ${d.key}${d.n || ""} @ (${d.x.toFixed(1)}, ${d.y.toFixed(1)}) r=${d.r}`);
  for (const l of st.labels) console.log(`  label "${l.text}" rect (${l.x.toFixed(1)}, ${l.y.toFixed(1)}) ${l.w.toFixed(0)}x${l.h}`);
  // audit: label rect vs disc overlap; station label -> nearest disc must be its own
  const overlap = [];
  for (const l of st.labels) for (const d of st.discs) {
    const dr = { x: d.x - d.r, y: d.y - d.r, w: d.r * 2, h: d.r * 2 };
    if (l.x < dr.x + dr.w && l.x + l.w > dr.x && l.y < dr.y + dr.h && l.y + l.h > dr.y) overlap.push(`"${l.text}" covers disc ${d.key}${d.n}`);
  }
  console.log("  label-covers-disc:", overlap.length ? overlap.join("; ") : "none");
  const stationLabels = st.labels.filter((l) => /窟|博物馆|开场|入口/.test(l.text) && l.w > 20);
  for (const l of stationLabels) {
    const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
    const dists = st.discs.map((d) => ({ d, dist: Math.hypot(d.x - cx, d.y - cy) })).sort((a, b) => a.dist - b.dist);
    console.log(`  "${l.text}" nearest disc: ${dists[0].d.key}${dists[0].d.n || ""} ${dists[0].dist.toFixed(0)}px, 2nd ${dists[1].d.key}${dists[1].d.n || ""} ${dists[1].dist.toFixed(0)}px`);
  }
}
browser.kill(); if (serverChild) serverChild.kill();
await delay(800);
try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
