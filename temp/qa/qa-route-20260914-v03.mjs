// Headless Edge CDP QA for the 20260914-full-v02 six-stop integration:
//   - route list preview (375/390)
//   - stop 2 (第5窟) and stop 3 (第6窟) preview pages: collapsed, open
//     (full-page + scrolled + DOM asserts), settings, error, active chapter
// Uses ACTUAL current local data (miniprogram-data/yungang.json + routes.js).
// Approximate rendering — headless Chromium is NOT the WeChat renderer.
// No visible windows: --headless=new. Usage: node temp/qa/qa-route-20260914-v03.mjs
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const pages = [
  { key: "stop2", url: pathToFileURL(path.resolve("temp/qa/route-preview-20260914-v03-stop2.html")).href },
  { key: "stop3", url: pathToFileURL(path.resolve("temp/qa/route-preview-20260914-v03-stop3.html")).href }
];
const listUrl = pathToFileURL(path.resolve("temp/qa/routes-list-preview-20260914-v03.html")).href;
const outDir = path.resolve("temp/qa");
const date = "20260914-v03";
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

    // 0. routes list (real routes.js payload, real cover JPEG)
    await goto(cdp, listUrl);
    const list = await evaluate(cdp, `(() => ({
      cards: document.querySelectorAll(".route-card").length,
      yungangMeta: [...document.querySelectorAll(".route-card")].map((c) => c.textContent).find((t) => t.includes("云冈石窟半日线")) || ""
    }))()`);
    assert(`${tag} routes list renders datong cards`, list.cards >= 6, `cards=${list.cards}`);
    assert(`${tag} routes list shows 46 分钟 / 6 点 for yungang`, list.yungangMeta.includes("46 分钟语音") && list.yungangMeta.includes("6 点"), list.yungangMeta.slice(0, 120).replace(/\s+/g, " "));
    assert(`${tag} routes list has no 51 分钟 / 5 点 for yungang`, !list.yungangMeta.includes("51 分钟") && !/5 点/.test(list.yungangMeta));
    await shot(cdp, `routes-list-${tag}.png`);

  for (const { key, url: baseUrl } of pages) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });

    // 1. collapsed
    await goto(cdp, baseUrl + "#collapsed");
    const dbg1 = await evaluate(cdp, `document.getElementById("debug").textContent`);
    assert(`${tag}-${key} harness clean (collapsed)`, dbg1 === "", dbg1.slice(0, 120));
    await shot(cdp, `route-${tag}-${key}-collapsed.png`);

    // 2. open: DOM asserts + full-page + scrolled
    await goto(cdp, baseUrl);
    const d = await evaluate(cdp, DOM_ASSERTS);
    assert(`${tag}-${key} harness clean (open)`, d.debugText === "", d.debugText.slice(0, 120));
    assert(`${tag}-${key} transcript visible`, d.transcriptVisible, `height=${d.transcriptHeight}px, lines=${d.transcriptLineCount}`);
    assert(`${tag}-${key} transcript extends below fold`, d.extendsBelowFold, `bottom=${d.transcriptBottom} vs viewport=${d.viewportHeight}`);
    assert(`${tag}-${key} chapter rows >=44px`, d.minRowHeight >= 44, `min=${d.minRowHeight}px over ${d.rowCount} rows`);
    assert(`${tag}-${key} no editorial ids in titles`, !d.titlesHaveEditorialIds);
    assert(`${tag}-${key} active chapter set`, !!d.activeChapter, d.activeChapter);
    assert(`${tag}-${key} header meta is 46 分钟讲解 / 6 站`, d.metaItems.includes("46 分钟讲解") && d.metaItems.includes("6 站"), JSON.stringify(d.metaItems));
    assert(`${tag}-${key} header meta has no 51/5 leftover`, !d.metaItems.some((m) => m.includes("51")) && !d.metaItems.includes("5 站"), JSON.stringify(d.metaItems));
    console.log(`${tag}-${key} meta items:`, JSON.stringify(d.metaItems));
    const pageH = await evaluate(cdp, `Math.ceil(document.documentElement.scrollHeight)`);
    await shot(cdp, `route-${tag}-${key}-open-full.png`, { captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: pageH, scale: 0.5 } });
    // scrolled: bring a mid-transcript line into view
    await evaluate(cdp, `(() => { const lines = document.querySelectorAll(".transcript-line"); lines[Math.min(4, lines.length - 1)].scrollIntoView({ block: "start" }); window.scrollBy(0, -8); return window.scrollY; })()`);
    await delay(400);
    await shot(cdp, `route-${tag}-${key}-open-scrolled.png`);
    await evaluate(cdp, `window.scrollTo(0, 0)`);

    // 3. settings
    await goto(cdp, baseUrl + "#settings");
    const panelOk = await evaluate(cdp, `getComputedStyle(document.getElementById("panel")).display !== "none"`);
    assert(`${tag}-${key} settings panel open`, panelOk);
    await shot(cdp, `route-${tag}-${key}-settings.png`);

    // 4. error
    await goto(cdp, baseUrl + "#error");
    const errOk = await evaluate(cdp, `getComputedStyle(document.getElementById("errBlock")).display !== "none" && getComputedStyle(document.getElementById("dockErr")).display !== "none" && getComputedStyle(document.getElementById("normalBlock")).display === "none"`);
    assert(`${tag}-${key} error state shown`, errOk);
    await shot(cdp, `route-${tag}-${key}-error.png`);

    // 5. active chapter (default state, chapter list region in view)
    await goto(cdp, baseUrl + "#collapsed");
    await evaluate(cdp, `document.querySelector(".chapter-item-active").scrollIntoView({ block: "center" })`);
    await delay(400);
    await shot(cdp, `route-${tag}-${key}-active-chapter.png`);
  }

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
