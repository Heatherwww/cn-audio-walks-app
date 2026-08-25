import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const [widthArg = "1440", heightArg = "1100", outputArg = "qa-desktop-review-mode.png", urlArg, afterRenderScript] = process.argv.slice(2);
const width = Number(widthArg);
const height = Number(heightArg);
const url =
  urlArg ||
  "http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script&v=qa-screenshot";
const outputPath = path.resolve(process.cwd(), outputArg);
const port = 9470 + Math.floor(Math.random() * 200);
const userDataDir = path.resolve(process.cwd(), `.edge-cdp-screenshot-${Date.now()}-${width}`);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(endpoint, attempts = 60) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(endpoint);
      if (response.ok) return response.json();
      lastError = new Error(`HTTP ${response.status} from ${endpoint}`);
    } catch (error) {
      lastError = error;
    }
    await delay(250);
  }
  throw lastError;
}

async function connectCdp(wsUrl) {
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  let nextId = 1;

  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });

  return {
    send(method, params = {}) {
      const id = nextId;
      nextId += 1;
      socket.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
      });
    },
    close() {
      socket.close();
    }
  };
}

async function waitForRenderedPage(cdp) {
  for (let i = 0; i < 80; i += 1) {
    const result = await cdp.send("Runtime.evaluate", {
      expression: `Boolean(document.querySelector(".workspace") && document.querySelector(".route-guide"))`,
      returnByValue: true
    });
    if (result.result?.value) return;
    await delay(150);
  }
  throw new Error("Timed out waiting for the app to render");
}

const browser = spawn(edgePath, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--hide-scrollbars",
  `--remote-debugging-port=${port}`,
  `--window-size=${width},${height}`,
  `--user-data-dir=${userDataDir}`,
  "about:blank"
]);

try {
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((target) => target.type === "page");
  assert(page?.webSocketDebuggerUrl, "No debuggable page target was found");

  const cdp = await connectCdp(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width <= 720
  });
  await cdp.send("Page.navigate", { url });
  await waitForRenderedPage(cdp);
  await cdp.send("Runtime.evaluate", {
    expression: "document.fonts ? document.fonts.ready.then(() => true) : true",
    awaitPromise: true
  });
  if (afterRenderScript) {
    await cdp.send("Runtime.evaluate", {
      expression: afterRenderScript,
      awaitPromise: true
    });
    await waitForRenderedPage(cdp);
  }
  await delay(500);

  const screenshot = await cdp.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false
  });
  fs.writeFileSync(outputPath, Buffer.from(screenshot.data, "base64"));
  cdp.close();
  console.log(JSON.stringify({ ok: true, output: outputPath, width, height }, null, 2));
} finally {
  browser.kill();
}
