// Minimal headless-Edge CDP screenshot for static HTML previews.
// Usage: node temp/qa/shot-20260909.mjs <url> <outfile> [width] [height]
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const [urlArg, outArg, widthArg = "390", heightArg = "844"] = process.argv.slice(2);
const port = 10200 + Math.floor(Math.random() * 400);
const userDataDir = path.join(process.env.TEMP || "C:/Windows/Temp", `edge-cdp-shot-${Date.now()}`);

const browser = spawn(edgePath, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`,
  `--window-size=${widthArg},${heightArg}`, "about:blank"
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
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  };
  return {
    send: (method, params = {}) => new Promise((res) => {
      const id = nextId++;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params }));
    }),
    close: () => ws.close()
  };
}

try {
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t) => t.type === "page");
  const cdp = await connect(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: Number(widthArg), height: Number(heightArg), deviceScaleFactor: 2, mobile: true });
  await cdp.send("Page.navigate", { url: urlArg });
  await delay(2500);
  const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.resolve(outArg), Buffer.from(shot.result.data, "base64"));
  console.log(`saved ${outArg}`);
  cdp.close();
} finally {
  browser.kill();
  await delay(1500);
  fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
