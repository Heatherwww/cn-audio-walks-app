// Headless Edge CDP QA for temp/qa/route-preview-20260911-v02.html
// States: collapsed, open (full-page + scrolled + DOM asserts), settings, error, active chapter.
// No visible windows: --headless=new. Usage: node temp/qa/qa-route-20260914.mjs
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const htmlPath = path.resolve("temp/qa/route-preview-20260911-v02.html");
const baseUrl = pathToFileURL(htmlPath).href;
const outDir = path.resolve("temp/qa");
const date = "20260914";
const port = 11200 + Math.floor(Math.random() * 400);
const userDataDir = path.join(process.env.TEMP || "C:/Windows/Temp", `edge-cdp-qa-${Date.now()}`);
const viewports = [[375, 812], [390, 844]];
const report = { asserts: [], screenshots: [] };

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

async function shot(cdp, name, opts = {}) {
  const res = await cdp.send("Page.captureScreenshot", { format: "png", ...opts });
  const file = path.join(outDir, name);
  fs.writeFileSync(file, Buffer.from(res.data, "base64"));
  report.screenshots.push(name);
  console.log("saved", name);
}

function assert(name, cond, detail) {
  report.asserts.push({ name, pass: !!cond, detail });
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
}

async function goto(cdp, url) {
  await cdp.send("Page.navigate", { url: "about:blank" });
  await delay(300);
  await cdp.send("Page.navigate", { url });
  await delay(2000);
}

const DOM_ASSERTS = `(() => {
  const t = document.getElementById("transcript");
  const rect = t.getBoundingClientRect();
  const vh = window.innerHeight;
  const style = getComputedStyle(t);
  const rows = [...document.querySelectorAll(".chapter-item")];
  const metaItems = [...document.querySelectorAll(".route-meta-item")].map((e) => e.textContent.trim());
  const titles = rows.map((r) => r.querySelector(".chapter-item-title").textContent.trim());
  return {
    transcriptVisible: style.display !== "none" && rect.height > 0,
    transcriptHeight: Math.round(rect.height),
    transcriptBottom: Math.round(t.offsetTop + t.scrollHeight),
    viewportHeight: vh,
    extendsBelowFold: (t.offsetTop + t.scrollHeight) > vh,
    transcriptLineCount: document.querySelectorAll(".transcript-line").length,
    minRowHeight: Math.min(...rows.map((r) => r.getBoundingClientRect().height)),
    rowCount: rows.length,
    metaItems,
    titlesHaveEditorialIds: titles.some((x) => /^\\d+\\.\\d+/.test(x)),
    activeChapter: document.querySelector(".chapter-item-active .chapter-item-title")?.textContent || null,
    debugText: document.getElementById("debug").textContent
  };
})()`;

try {
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t) => t.type === "page");
  const cdp = await connect(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  for (const [w, h] of viewports) {
    const tag = `${date}-${w}x${h}`;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });

    // 1. collapsed
    await goto(cdp, baseUrl + "#collapsed");
    const dbg1 = await evaluate(cdp, `document.getElementById("debug").textContent`);
    assert(`${tag} harness clean (collapsed)`, dbg1 === "", dbg1.slice(0, 120));
    await shot(cdp, `route-${tag}-collapsed.png`);

    // 2. open: DOM asserts + full-page + scrolled
    await goto(cdp, baseUrl);
    const d = await evaluate(cdp, DOM_ASSERTS);
    assert(`${tag} harness clean (open)`, d.debugText === "", d.debugText.slice(0, 120));
    assert(`${tag} transcript visible`, d.transcriptVisible, `height=${d.transcriptHeight}px, lines=${d.transcriptLineCount}`);
    assert(`${tag} transcript extends below fold`, d.extendsBelowFold, `bottom=${d.transcriptBottom} vs viewport=${d.viewportHeight}`);
    assert(`${tag} chapter rows >=44px`, d.minRowHeight >= 44, `min=${d.minRowHeight}px over ${d.rowCount} rows`);
    assert(`${tag} no editorial ids in titles`, !d.titlesHaveEditorialIds);
    assert(`${tag} active chapter set`, !!d.activeChapter, d.activeChapter);
    console.log(`${tag} meta items:`, JSON.stringify(d.metaItems));
    const pageH = await evaluate(cdp, `Math.ceil(document.documentElement.scrollHeight)`);
    await shot(cdp, `route-${tag}-open-full.png`, { captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: pageH, scale: 0.5 } });
    // scrolled: bring a mid-transcript line into view
    await evaluate(cdp, `(() => { const lines = document.querySelectorAll(".transcript-line"); lines[4].scrollIntoView({ block: "start" }); window.scrollBy(0, -8); return window.scrollY; })()`);
    await delay(400);
    await shot(cdp, `route-${tag}-open-scrolled.png`);
    await evaluate(cdp, `window.scrollTo(0, 0)`);

    // 3. settings
    await goto(cdp, baseUrl + "#settings");
    const panelOk = await evaluate(cdp, `getComputedStyle(document.getElementById("panel")).display !== "none"`);
    assert(`${tag} settings panel open`, panelOk);
    await shot(cdp, `route-${tag}-settings.png`);

    // 4. error
    await goto(cdp, baseUrl + "#error");
    const errOk = await evaluate(cdp, `getComputedStyle(document.getElementById("errBlock")).display !== "none" && getComputedStyle(document.getElementById("dockErr")).display !== "none" && getComputedStyle(document.getElementById("normalBlock")).display === "none"`);
    assert(`${tag} error state shown`, errOk);
    await shot(cdp, `route-${tag}-error.png`);

    // 5. active chapter (default state, chapter list region in view)
    await goto(cdp, baseUrl + "#collapsed");
    await evaluate(cdp, `document.querySelector(".chapter-item-active").scrollIntoView({ block: "center" })`);
    await delay(400);
    await shot(cdp, `route-${tag}-active-chapter.png`);
  }

  const failures = report.asserts.filter((a) => !a.pass);
  fs.writeFileSync(path.join(outDir, `route-${date}-qa-report.json`), JSON.stringify(report, null, 2));
  console.log(failures.length ? `\n${failures.length} ASSERTION FAILURES` : "\nALL ASSERTIONS PASSED");
  cdp.close();
} finally {
  browser.kill();
  await delay(1500);
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  } catch { /* best-effort cleanup */ }
}
