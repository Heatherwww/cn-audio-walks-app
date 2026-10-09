// 云冈 route 页 · 微信开发者工具模拟器实测 (2026-09-15 v02)
// 连接已运行的 IDE 自动化端口 9420（cli auto --auto-port 9420 已启用）。
// 绝不调用 miniProgram.close()（会关 IDE）；结束只 disconnect()。
const automator = require("miniprogram-automator");
const fs = require("fs");
const path = require("path");

const OUT = __dirname;
const SHOT = (n) => path.join(OUT, `sim-yungang-20260915-${n}.png`);
const results = [];
const consoleEntries = [];
const exceptions = [];

function rec(name, pass, detail) {
  results.push({ name, pass: !!pass, detail: detail == null ? "" : String(detail).slice(0, 500) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name} :: ${String(detail == null ? "" : detail).slice(0, 220)}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function step(name, fn) { try { await fn(); } catch (e) { rec(name, false, 'step-err:' + e.message); } }
async function shot(miniProgram, name) {
  for (let i = 0; i < 4; i++) {
    try { await miniProgram.screenshot({ path: SHOT(name) }); rec('screenshot ' + name, true, ''); return; }
    catch (e) { if (i === 3) rec('screenshot ' + name, false, e.message); else await sleep(3500); }
  }
}

async function poll(fn, want, timeoutMs, label) {
  const t0 = Date.now();
  let last;
  while (Date.now() - t0 < timeoutMs) {
    try { last = await fn(); } catch (e) { last = `eval-err:${e.message}`; }
    if (want(last)) return last;
    await sleep(400);
  }
  throw new Error(`poll timeout ${label}: last=${JSON.stringify(last)}`);
}

(async () => {
  const miniProgram = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });
  miniProgram.on("console", (m) => {
    try { consoleEntries.push(JSON.stringify(m).slice(0, 600)); } catch (e) { consoleEntries.push(String(m)); }
  });
  miniProgram.on("exception", (m) => {
    try { exceptions.push(JSON.stringify(m).slice(0, 800)); } catch (e) { exceptions.push(String(m)); }
  });

  const info = await miniProgram.systemInfo();
  rec("systemInfo(devtools simulator)", !!info, `platform=${info.platform} model=${info.model} dpr=${info.pixelRatio} SDK=${info.SDKVersion}`);

  let page = null, rlErr = "";
  for (let i = 0; i < 4 && !page; i++) {
    try { page = await miniProgram.reLaunch("/pages/route/index?route=yungang"); }
    catch (e) { rlErr = e.message; await sleep(3000); }
  }
  if (!page) { try { page = await miniProgram.currentPage(); } catch (e) {} }
  rec("reLaunch route=yungang", page && page.path === "pages/route/index", `path=${page && page.path} query=${JSON.stringify(page && page.query)} ${rlErr}`);

  // 等详情就绪（devtools 平台走 127.0.0.1:8777 回环）
  const st = await poll(
    () => miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return p && p.data && p.data.detailStatus; }),
    (v) => v === "ready" || v === "error", 40000, "detailStatus");
  rec("detail ready (loopback 8777)", st === "ready", `detailStatus=${st}`);
  const derr = await page.data("detailError");
  if (st !== "ready") rec("detailError", false, derr);

  const route = await page.data("route");
  rec("route data", route && route.id === "yungang" && route.stops.length === 6, `id=${route && route.id} stops=${route && route.stops.length}`);

  await sleep(1200); // drawMap after detail
  const geoFit = await page.data("mapGeoFit");
  rec("geoFit map active", geoFit === true, `mapGeoFit=${geoFit}`);

  // T2 canvas dpr / bitmap
  await miniProgram.evaluate(function () {
    const p = getCurrentPages().pop();
    wx.createSelectorQuery().in(p).select("#routeMap").fields({ node: true, size: true }).exec((r) => {
      const n = r && r[0];
      getApp().__qaCanvas = n && n.node ? {
        cssW: n.width, cssH: n.height, bmpW: n.node.width, bmpH: n.node.height,
        pageDpr: p.canvasDpr, winDpr: wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : -1,
        pageCssW: p.canvasCssWidth, pageCssH: p.canvasCssHeight
      } : null;
    });
  });
  await sleep(600);
  const canvas = await miniProgram.evaluate(function () { return getApp().__qaCanvas; });
  rec("canvas dpr bitmap", canvas && canvas.bmpW === Math.round(canvas.cssW * canvas.winDpr) && canvas.pageDpr === canvas.winDpr,
    JSON.stringify(canvas));
  rec("canvas css width > 0", canvas && canvas.cssW > 300, `cssW=${canvas && canvas.cssW}`);

  await shot(miniProgram, "01-initial-zoom1");

  // T5a rings at zoom1 for selected stops 2/3/4 (idx 1/2/3)
  async function ringCheck(idx, scale, ox, oy) {
    await page.setData({ stopIndex: idx, introSelected: false });
    await miniProgram.evaluate(function (s) {
      const p = getCurrentPages().pop();
      p.mapView = { scale: s.scale, ox: s.ox, oy: s.oy };
      p.clampMapView();
      p.renderMapCanvas();
    }, { scale, ox, oy });
    await sleep(250);
    const snap = await miniProgram.evaluate(function () {
      const p = getCurrentPages().pop();
      return { mv: p.mapView, discs: p.geoDebug ? p.geoDebug.discs : null, labelCount: p.geoDebug ? p.geoDebug.labels.length : -1 };
    });
    if (!snap.discs) { rec(`rings sel${idx + 1} @zoom${scale}`, false, "geoDebug missing"); return null; }
    const mv = snap.mv;
    let worst = Infinity, pair = "";
    for (let i = 0; i < snap.discs.length; i++) {
      for (let j = i + 1; j < snap.discs.length; j++) {
        const a = snap.discs[i], b = snap.discs[j];
        const ax = mv.ox + a.x * mv.scale, ay = mv.oy + a.y * mv.scale;
        const bx = mv.ox + b.x * mv.scale, by = mv.oy + b.y * mv.scale;
        const gap = Math.hypot(ax - bx, ay - by) - (a.rOuter + b.rOuter) * mv.scale;
        if (gap < worst) { worst = gap; pair = `d${i}-d${j}`; }
      }
    }
    rec(`rings sel${idx + 1} @zoom${scale} gap>=5.9px(design 6)`, worst >= 5.9, `worstGap=${worst.toFixed(2)}px pair=${pair} mv=${JSON.stringify(mv)}`);
    return snap;
  }
  for (const idx of [1, 2, 3]) await ringCheck(idx, 1, 0, 0);

  // T3 zoom via pinch handlers to ~3, pan, then ring checks at zoom 3
  await page.setData({ stopIndex: 1, introSelected: false });
  await page.callMethod("onMapTouchStart", { touches: [{ x: 140, y: 100 }, { x: 200, y: 100 }] });
  await page.callMethod("onMapTouchMove", { touches: [{ x: 50, y: 100 }, { x: 290, y: 100 }] });
  await page.callMethod("onMapTouchEnd", {});
  const z1 = await miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { scale: p.mapView.scale, zoomed: p.data.mapZoomed }; });
  rec("pinch zoom-in works", z1.scale > 2 && z1.zoomed === true, `scale=${z1.scale && z1.scale.toFixed(2)} mapZoomed=${z1.zoomed}`);

  await page.callMethod("onMapTouchStart", { touches: [{ x: 180, y: 120 }] });
  await page.callMethod("onMapTouchMove", { touches: [{ x: 120, y: 90 }] });
  await page.callMethod("onMapTouchEnd", {});
  const z2 = await miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { ox: p.mapView.ox, oy: p.mapView.oy }; });
  rec("pan after zoom moves viewport", z2.ox < -1 && z2.oy < -1, `ox=${z2.ox && z2.ox.toFixed(1)} oy=${z2.oy && z2.oy.toFixed(1)}`);

  // 精确 zoom3 居中到 2/3/4 号站点区域，逐选中环间隙
  const ctr = await miniProgram.evaluate(function () {
    const p = getCurrentPages().pop();
    p.mapView = { scale: 1, ox: 0, oy: 0 };
    p.renderMapCanvas();
    const d = p.geoDebug.discs.filter((x) => !x.sel || true);
    // stops idx1..3 平均屏幕位置
    const pts = [1, 2, 3].map((i) => p.stopPoints[i]);
    const cx = pts.reduce((s, q) => s + q.x, 0) / pts.length;
    const cy = pts.reduce((s, q) => s + q.y, 0) / pts.length;
    return { cx, cy, cssW: p.canvasCssWidth, cssH: p.canvasCssHeight };
  });
  const z3ox = ctr.cssW / 2 - ctr.cx * 3, z3oy = ctr.cssH / 2 - ctr.cy * 3;
  for (const idx of [1, 2, 3]) {
    await ringCheck(idx, 3, z3ox, z3oy);
    await shot(miniProgram, `02-zoom3-sel${idx + 1}`);
  }

  // T4 reset via on-screen button
  const resetBtn = await page.$(".map-reset-btn");
  rec("reset button visible when zoomed", !!resetBtn, resetBtn ? "found" : "missing");
  if (resetBtn) await resetBtn.tap();
  await sleep(400);
  const z3 = await miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { scale: p.mapView.scale, zoomed: p.data.mapZoomed }; });
  rec("reset restores zoom1", z3.scale === 1 && z3.zoomed === false, `scale=${z3.scale} mapZoomed=${z3.zoomed}`);

  // T6 real tap-to-select on canvas discs (stop 2 = idx1, stop 4 = idx3)
  async function tapDisc(idx) {
    const pos = await miniProgram.evaluate(function (i) {
      const p = getCurrentPages().pop();
      p.renderMapCanvas();
      const q = p.stopPoints[i];
      const mv = p.mapView;
      return q ? { x: mv.ox + q.x * mv.scale, y: mv.oy + q.y * mv.scale } : null;
    }, idx);
    await page.callMethod("onMapTap", { touches: [{ x: pos.x, y: pos.y }] });
    await sleep(500);
    const after = await miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { stopIndex: p.data.stopIndex, playing: p.data.playing, mode: p.data.playingMode, src: p.narration && p.narration.src }; });
    return { pos, after };
  }
  const tap2 = await tapDisc(1);
  rec("tap stop-2 disc selects+plays", tap2.after.stopIndex === 1 && tap2.after.mode === "stop", `at=${JSON.stringify(tap2.pos)} → stopIndex=${tap2.after.stopIndex} playing=${tap2.after.playing} src=${tap2.after.src}`);
  rec("audio src is loopback (devtools)", /127\.0\.0\.1:8777/.test(tap2.after.src || ""), tap2.after.src);

  // 等 canplay（sourceReady），确认进度推进 = 模拟器内真实可播
  const ready1 = await poll(
    () => miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { ready: p.sourceReady, src: p.narration && p.narration.src }; }),
    (v) => v && v.ready === true, 20000, "canplay stop2");
  rec("stop-2 audio canplay (simulator loopback)", ready1.ready === true, ready1.src);
  await sleep(2600);
  const prog1 = await miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { t: p.narration.currentTime, data: p.data.progressSec, playing: p.data.playing }; });
  rec("stop-2 playback ticking", prog1.playing && prog1.t > 0.5, `currentTime=${prog1.t && prog1.t.toFixed(1)} progressSec=${prog1.data}`);

  const tap4 = await tapDisc(3);
  rec("tap stop-4 disc selects+plays", tap4.after.stopIndex === 3, `stopIndex=${tap4.after.stopIndex} src=${tap4.after.src}`);

  // T7 chapters for stops 1/3/6 (idx 0/2/5)
  async function chapterTest(idx, taps) {
    await page.callMethod("selectStopAndPlay", idx);
    const r = await poll(
      () => miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { ready: p.sourceReady, st: p.data.detailStatus }; }),
      (v) => v && v.ready === true, 20000, `canplay stop${idx + 1}`);
    const out = [];
    for (const ci of taps) {
      const items = await page.$$(".chapter-item");
      if (!items || items.length <= ci) { out.push(`chapter[${ci}] missing count=${items && items.length}`); continue; }
      const expect = await miniProgram.evaluate(function (c) {
        const p = getCurrentPages().pop();
        const seg = p.data.detail.stops[p.data.stopIndex].segments[c];
        return seg && seg.seconds;
      }, ci);
      await items[ci].tap();
      await sleep(900);
      const got = await miniProgram.evaluate(function () {
        const p = getCurrentPages().pop();
        return { active: p.data.activeChapterSec, t: p.narration.currentTime, playing: p.data.playing, src: p.narration.src };
      });
      const ok = got.active === expect && got.t >= expect - 1.5 && got.playing;
      out.push(`ch[${ci}] expect=${expect}s active=${got.active} t=${got.t.toFixed(1)} playing=${got.playing} ${ok ? "OK" : "BAD"}`);
      rec(`stop${idx + 1} chapter[${ci}] seek+highlight`, ok, out[out.length - 1]);
    }
    return out;
  }
  await chapterTest(0, [1, 2]);       // 站点1：3 章
  await shot(miniProgram, "05-chapters-stop1");
  await chapterTest(2, [1, 3, 5]);    // 站点3：6 章，含 70.704s
  await chapterTest(5, [1, 2]);       // 站点6：4 章

  // T8 intro 独立：点开场标记 → intro 模式，与站点互斥
  await page.callMethod("selectStopAndPlay", 2);
  await sleep(800);
  const introPos = await miniProgram.evaluate(function () {
    const p = getCurrentPages().pop();
    p.renderMapCanvas();
    const q = p.introPoint;
    const mv = p.mapView;
    return q ? { x: mv.ox + q.x * mv.scale, y: mv.oy + q.y * mv.scale } : null;
  });
  rec("intro marker exists on geo map", !!introPos, JSON.stringify(introPos));
  await page.callMethod("onMapTap", { touches: [{ x: introPos.x, y: introPos.y }] });
  await sleep(800);
  const introState = await miniProgram.evaluate(function () {
    const p = getCurrentPages().pop();
    return { introSelected: p.data.introSelected, mode: p.data.playingMode, src: p.narration && p.narration.src, stopIndex: p.data.stopIndex };
  });
  rec("intro independent select+play", introState.introSelected === true && introState.mode === "intro" && /intro\.mp3/.test(introState.src || ""),
    JSON.stringify(introState));
  const introReady = await poll(
    () => miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return p.sourceReady; }),
    (v) => v === true, 20000, "canplay intro");
  rec("intro audio canplay", introReady === true, "");
  await shot(miniProgram, "06-intro-playing");

  // intro 开场稿折叠
  const introToggle = await page.$(".sheet-toggle");
  if (introToggle) { await introToggle.tap(); await sleep(400); }
  const trOpen1 = await page.data("transcriptOpen");
  const trEl1 = await page.$(".transcript");
  rec("intro transcript opens", trOpen1 === true && !!trEl1, `transcriptOpen=${trOpen1} el=${!!trEl1}`);
  if (introToggle) { await introToggle.tap(); await sleep(300); }
  rec("intro transcript collapses", (await page.data("transcriptOpen")) === false, "");

  // 跳回第 1 站
  const skip = await page.$(".intro-skip");
  if (skip) { await skip.tap(); await sleep(600); }
  const backState = await miniProgram.evaluate(function () { const p = getCurrentPages().pop(); return { introSelected: p.data.introSelected, stopIndex: p.data.stopIndex }; });
  rec("skip-to-first-stop leaves intro", backState.introSelected === false && backState.stopIndex === 0, JSON.stringify(backState));

  // T9 站点文字稿折叠
  const stToggle = await page.$(".sheet-toggle");
  if (stToggle) { await stToggle.tap(); await sleep(500); }
  const trOpen2 = await page.data("transcriptOpen");
  const trEl2 = await page.$(".transcript");
  const trSize = trEl2 ? await trEl2.size() : null;
  rec("stop transcript opens with content", trOpen2 === true && trSize && trSize.height > 40, `open=${trOpen2} h=${trSize && trSize.height}`);
  await shot(miniProgram, "07-transcript-open");
  if (stToggle) { await stToggle.tap(); await sleep(300); }
  rec("stop transcript collapses", (await page.data("transcriptOpen")) === false, "");

  // T10 固定播放器（offset() 为文档坐标；fixed 元素须扣除 scrollTop 后比对视口位置）
  const dock = await page.$(".player-dock");
  const dockStyle = dock ? await dock.style("position") : null;
  const st0 = await page.scrollTop();
  const dockBefore = dock ? await dock.offset() : null;
  await miniProgram.pageScrollTo(600);
  await sleep(400);
  const st1 = await page.scrollTop();
  const dockAfter = dock ? await dock.offset() : null;
  rec("player dock fixed", dockStyle === "fixed", `position=${dockStyle}`);
  const vpBefore = dockBefore && dockBefore.top - st0, vpAfter = dockAfter && dockAfter.top - st1;
  rec("player dock stays on screen after scroll",
    dockAfter && st1 > st0 && Math.abs(vpAfter - vpBefore) < 2 && vpAfter >= 0 && vpAfter < 844,
    `scrollTop ${st0}→${st1} viewportTop before=${vpBefore && vpBefore.toFixed(1)} after=${vpAfter && vpAfter.toFixed(1)}`);
  const playBtn = await page.$(".dock-play");
  rec("dock play button present", !!playBtn, playBtn ? await playBtn.text() : "missing");
  await shot(miniProgram, "08-player-scrolled");

  // 收尾：停止音频，避免后台持续出声
  await miniProgram.evaluate(function () {
    const p = getCurrentPages().pop();
    try { p.narration.stop(); p.music.pause(); } catch (e) {}
  });

  // 控制台错误汇总
  const errEntries = consoleEntries.filter((e) => /"type":"(error|warning)"/.test(e) || /error/i.test(e));
  rec("no console errors", errEntries.length === 0 && exceptions.length === 0,
    `consoleEntries=${consoleEntries.length} errLike=${errEntries.length} exceptions=${exceptions.length}`);

  fs.writeFileSync(path.join(OUT, "sim-qa-20260915-report.json"), JSON.stringify({
    when: new Date().toISOString(), route: "yungang",
    results, consoleEntries: consoleEntries.slice(0, 80), exceptions: exceptions.slice(0, 20)
  }, null, 1));
  const passed = results.filter((r) => r.pass).length;
  console.log(`\n== ${passed}/${results.length} passed ==`);
  results.filter((r) => !r.pass).forEach((r) => console.log("FAIL:", r.name, "::", r.detail));
  miniProgram.disconnect();
  process.exit(results.every((r) => r.pass) ? 0 : 1);
})().catch((e) => {
  console.error("FATAL", e);
  try {
    fs.writeFileSync(path.join(OUT, "sim-qa-20260915-report.json"), JSON.stringify({ fatal: e.message, results, consoleEntries, exceptions }, null, 1));
  } catch (_) {}
  process.exit(2);
});
