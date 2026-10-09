// Headless Edge CDP QA for the map fix on the browser review page
// temp/qa/route-review-20260914-v03.html (20260914-full-v02 six-stop yungang).
// Runs against the EXISTING loopback dev server (scripts/dev-local-server.mjs,
// http://127.0.0.1:8777/) — the same URL the reviewer has. A server is only
// spawned when nothing answers on 8777, and is then cleaned up on exit.
//   - map canvas present above the audio dock, schematic hint label, 6 stops
//   - map taps on stops 1 / 3 / 6 select station + audio + chapters (+ marker)
//   - chapter seek from measured position, station-button -> map reverse sync
//   - same URL works after refresh
//   - 375x812 + 390x844 screenshots
// Approximate rendering — headless Chromium is NOT the WeChat renderer.
// No visible windows: --headless=new. Usage: node temp/qa/qa-route-review-map-20260914-v01.mjs
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const base = "http://127.0.0.1:8777";
const url = `${base}/temp/qa/route-review-20260914-v03.html`;
const outDir = path.resolve("temp/qa");
const date = "20260914-v01";
const port = 11200 + Math.floor(Math.random() * 400);
const userDataDir = path.join(process.env.TEMP || "C:/Windows/Temp", `edge-cdp-qa-${Date.now()}`);
const viewports = [[375, 812], [390, 844]];
const report = { url, asserts: [], screenshots: [], playback: [] };

const stopCases = [
  { i: 0, tag: "stop1", station: "1. 入口山崖", src: "/audio-assets/yungang/20260914-full-v02/stop-01.mp3", chapters: 3, transcript: "先找一处不挡住通行的位置", duration: "5:20" },
  { i: 2, tag: "stop3", station: "3. 第 6 窟", src: "/audio-assets/yungang/20260914-full-v02/stop-03.mp3", chapters: 6, transcript: "进入第6窟，先辨认中央的大塔柱", duration: "10:53" },
  { i: 5, tag: "stop6", station: "6. 云冈博物馆", src: "/audio-assets/yungang/20260914-full-v02/stop-06-museum.mp3", chapters: 4, transcript: "进入博物馆后，先按当日展厅安排参观", duration: "5:29" }
];

async function ensureServer() {
  try { const r = await fetch(url); if (r.ok) { console.log("dev server already on 8777 — reusing"); return null; } } catch { /* down */ }
  const child = spawn(process.execPath, ["scripts/dev-local-server.mjs"], { stdio: "ignore" });
  for (let i = 0; i < 40; i += 1) {
    try { const r = await fetch(url); if (r.ok) { console.log("dev server spawned for QA"); return child; } } catch { /* retry */ }
    await delay(250);
  }
  child.kill();
  throw new Error("dev-local-server did not answer on 127.0.0.1:8777");
}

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

async function pollEval(cdp, expression, pred, timeoutMs = 9000) {
  const t0 = Date.now();
  let last;
  while (Date.now() - t0 < timeoutMs) {
    last = await evaluate(cdp, expression);
    if (pred(last)) return last;
    await delay(200);
  }
  return last;
}

async function shot(cdp, name) {
  const res = await cdp.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, name), Buffer.from(res.data, "base64"));
  report.screenshots.push(name);
  console.log("saved", name);
}

function assert(name, cond, detail) {
  report.asserts.push({ name, pass: !!cond, detail: detail == null ? "" : String(detail) });
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail != null && detail !== "" ? " — " + detail : ""}`);
}

async function goto(cdp, target) {
  await cdp.send("Page.navigate", { url: "about:blank" });
  await delay(300);
  await cdp.send("Page.navigate", { url: target });
  await delay(2200);
}

const STATE = `(() => {
  const player = document.getElementById("player");
  const active = document.querySelector("#stations button.active");
  const c = document.getElementById("routeMap");
  const r = c.getBoundingClientRect();
  const dock = document.querySelector(".dock").getBoundingClientRect();
  const hint = document.getElementById("mapHint").getBoundingClientRect();
  return {
    mapError: window.__mapError || "",
    hasMapPage: typeof window.__mapPage === "object" && !!window.__mapPage,
    schematic: window.__mapPage ? window.__mapPage.data.mapSchematic : null,
    introPoint: window.__mapPage ? window.__mapPage.introPoint : "n/a",
    stopPoints: window.__mapPage && window.__mapPage.stopPoints ? window.__mapPage.stopPoints.length : 0,
    canvasW: Math.round(r.width), canvasH: Math.round(r.height),
    canvasTop: Math.round(r.top), canvasBottom: Math.round(r.bottom),
    hintBottom: Math.round(hint.bottom), dockTop: Math.round(dock.top),
    hintText: document.getElementById("mapHint").textContent,
    activeStation: active ? active.textContent : null,
    playerSrc: player.dataset.src || "",
    playerReadyState: player.readyState,
    playerDuration: Math.round((player.duration || 0) * 10) / 10,
    playerPaused: player.paused,
    playerTime: Math.round((player.currentTime || 0) * 10) / 10,
    dockTitle: document.getElementById("dockTitle").textContent,
    chapterCount: document.querySelectorAll("#chapters button").length,
    transcriptHead: (document.querySelector("#transcript p") || { textContent: "" }).textContent.slice(0, 80)
  };
})()`;

const MAP_PIXELS = `(() => {
  const c = document.getElementById("routeMap");
  const ctx = c.getContext("2d");
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let red = 0, dark = 0;
  for (let p = 0; p < d.length; p += 16) {
    if (d[p] === 168 && d[p + 1] === 61 && d[p + 2] === 49) red += 1;
    if (d[p] === 22 && d[p + 1] === 33 && d[p + 2] === 31) dark += 1;
  }
  return { red, dark, w: c.width, h: c.height };
})()`;

// Sample inside the marker fill, off the centered digit glyph.
const markerPx = (i) => `(() => {
  const c = document.getElementById("routeMap");
  const ctx = c.getContext("2d");
  const sx = c.width / c.getBoundingClientRect().width;
  const sp = window.__mapPage.stopPoints[${i}];
  const bx = Math.round((sp.x + 9) * sx), by = Math.round((sp.y - 9) * sx);
  const d = ctx.getImageData(bx - 2, by - 2, 5, 5).data;
  let red = 0, white = 0;
  for (let p = 0; p < d.length; p += 4) {
    if (d[p] === 168 && d[p + 1] === 61 && d[p + 2] === 49) red += 1;
    if (d[p] === 255 && d[p + 1] === 255 && d[p + 2] === 255) white += 1;
  }
  return { red, white };
})()`;

async function clickAt(cdp, x, y) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}

async function clickMapStop(cdp, i) {
  const pt = await evaluate(cdp, `(() => { const c = document.getElementById("routeMap"); const r = c.getBoundingClientRect(); const sp = window.__mapPage.stopPoints[${i}]; return { x: Math.round(r.left + sp.x), y: Math.round(r.top + sp.y) }; })()`);
  await clickAt(cdp, pt.x, pt.y);
}

let serverChild = null;
try {
  serverChild = await ensureServer();
  const targets = await readJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t) => t.type === "page");
  const cdp = await connect(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  for (const [w, h] of viewports) {
    const tag = `${date}-${w}x${h}`;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
    await goto(cdp, url);

    // 1. initial state: map drawn, schematic, label, above the audio dock
    const s0 = await pollEval(cdp, STATE, (s) => s.hasMapPage && s.stopPoints === 6);
    assert(`${tag} map harness clean`, s0.mapError === "" && s0.hasMapPage, s0.mapError.slice(0, 160));
    assert(`${tag} schematic mode (anchorOnly layout)`, s0.schematic === true, `mapSchematic=${s0.schematic}`);
    assert(`${tag} opening stays separate (no intro marker on map)`, s0.introPoint === null, `introPoint=${JSON.stringify(s0.introPoint)}`);
    assert(`${tag} six stop points`, s0.stopPoints === 6, `stopPoints=${s0.stopPoints}`);
    assert(`${tag} hint label`, s0.hintText === "路线示意 · 以现场标识为准", s0.hintText);
    assert(`${tag} hint above map above audio dock`, s0.hintBottom <= s0.canvasTop + 1 && s0.canvasBottom < s0.dockTop, `hintBottom=${s0.hintBottom} canvas=${s0.canvasTop}..${s0.canvasBottom} dockTop=${s0.dockTop}`);
    assert(`${tag} canvas sized`, s0.canvasW >= 300 && s0.canvasH >= 220 && s0.canvasH <= 260, `${s0.canvasW}x${s0.canvasH}`);
    const px0 = await evaluate(cdp, MAP_PIXELS);
    assert(`${tag} route line + markers drawn`, px0.red > 100 && px0.dark > 30, `red=${px0.red} dark=${px0.dark} bitmap=${px0.w}x${px0.h}`);
    assert(`${tag} initial selection is opening`, s0.activeStation === "开场｜先到石窟前" && s0.playerSrc.endsWith("/intro.mp3"), `${s0.activeStation} / ${s0.playerSrc}`);

    // 2. map taps on stops 1 / 3 / 6
    for (const sc of stopCases) {
      await clickMapStop(cdp, sc.i);
      const st = await pollEval(cdp, STATE, (s) => s.activeStation === sc.station && s.playerSrc.endsWith(sc.src) && s.playerReadyState >= 1 && s.playerDuration > 0);
      assert(`${tag} ${sc.tag} tap selects station`, st.activeStation === sc.station, st.activeStation);
      assert(`${tag} ${sc.tag} tap loads matching audio`, st.playerSrc.endsWith(sc.src), st.playerSrc);
      assert(`${tag} ${sc.tag} audio metadata real`, st.playerReadyState >= 1 && st.playerDuration > 0, `readyState=${st.playerReadyState} duration=${st.playerDuration}s`);
      const fmtOk = await evaluate(cdp, `(() => { const d = Math.floor(document.getElementById("player").duration || 0); return Math.floor(d / 60) + ":" + String(d % 60).padStart(2, "0"); })()`);
      assert(`${tag} ${sc.tag} audio duration matches manifest`, fmtOk === sc.duration, `${fmtOk} vs ${sc.duration}`);
      assert(`${tag} ${sc.tag} chapters rendered`, st.chapterCount === sc.chapters, `chapters=${st.chapterCount}`);
      assert(`${tag} ${sc.tag} transcript matches stop`, st.transcriptHead.includes(sc.transcript), st.transcriptHead.slice(0, 50));
      assert(`${tag} ${sc.tag} dock title`, st.dockTitle.startsWith(sc.station), st.dockTitle);
      const pm = await evaluate(cdp, markerPx(sc.i));
      assert(`${tag} ${sc.tag} map marker selected`, pm.red >= 20, `red=${pm.red}/25`);
      const other = stopCases.find((x) => x.i !== sc.i && x.i > sc.i) || stopCases.find((x) => x.i !== sc.i);
      const pn = await evaluate(cdp, markerPx(other.i));
      assert(`${tag} ${sc.tag} other marker (${other.tag}) stays unselected`, pn.white >= 20, `white=${pn.white}/25`);
      report.playback.push({ tag: `${tag}-${sc.tag}`, paused: st.playerPaused, time: st.playerTime });
      await shot(cdp, `route-review-map-${tag}-${sc.tag}.png`);
    }

    // 3. chapter seek on the selected stop (stop 3 = 第 6 窟, chapter 2 at 70.704s)
    await clickMapStop(cdp, 2);
    await pollEval(cdp, STATE, (s) => s.playerReadyState >= 1 && s.playerSrc.endsWith("/stop-03.mp3"));
    await evaluate(cdp, `document.querySelectorAll("#chapters button")[1].click()`);
    await delay(600);
    const sk = await evaluate(cdp, `({ t: document.getElementById("player").currentTime, active: (document.querySelector("#chapters button.active span.t") || {}).textContent || "" })`);
    assert(`${tag} chapter tap seeks to measured position`, Math.abs(sk.t - 70.704) < 2.5, `currentTime=${sk.t}`);
    assert(`${tag} chapter tap marks active chapter`, sk.active === "1:10", sk.active);

    // 4. station button still drives the map (reverse sync)
    await evaluate(cdp, `[...document.querySelectorAll("#stations button")].find((b) => b.textContent.startsWith("4.")).click()`);
    await delay(400);
    const s4 = await evaluate(cdp, STATE);
    const p4 = await evaluate(cdp, markerPx(3));
    assert(`${tag} station button selects stop 4`, s4.activeStation === "4. 第 9-13 窟" && s4.playerSrc.endsWith("/stop-04-009-013-caves.mp3"), `${s4.activeStation} / ${s4.playerSrc}`);
    assert(`${tag} station button highlights map marker 4`, p4.red >= 20, `red=${p4.red}/25`);

    // 5. same URL after refresh: map redraws, state resets to the opening
    await goto(cdp, url);
    const sr = await pollEval(cdp, STATE, (s) => s.hasMapPage && s.stopPoints === 6);
    const pxr = await evaluate(cdp, MAP_PIXELS);
    assert(`${tag} refresh: map harness clean`, sr.mapError === "" && sr.hasMapPage, sr.mapError.slice(0, 160));
    assert(`${tag} refresh: six stops redrawn`, sr.stopPoints === 6 && pxr.red > 100 && pxr.dark > 30, `stopPoints=${sr.stopPoints} red=${pxr.red} dark=${pxr.dark}`);
    assert(`${tag} refresh: opening selected at same URL`, sr.activeStation === "开场｜先到石窟前" && sr.playerSrc.endsWith("/intro.mp3"), `${sr.activeStation} / ${sr.playerSrc}`);
    await shot(cdp, `route-review-map-${tag}-refreshed.png`);
  }

  const failures = report.asserts.filter((a) => !a.pass);
  fs.writeFileSync(path.join(outDir, `route-review-map-${date}-qa-report.json`), JSON.stringify(report, null, 2));
  console.log(failures.length ? `\n${failures.length} ASSERTION FAILURES` : "\nALL ASSERTIONS PASSED");
  cdp.close();
} finally {
  browser.kill();
  if (serverChild) serverChild.kill();
  await delay(1500);
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  } catch { /* best-effort cleanup */ }
}
