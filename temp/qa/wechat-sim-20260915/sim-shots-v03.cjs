// 云冈 v03 证据修复补拍（2026-09-15）—— 针对父代理驳回 v02 截图证据的两点：
//  (a) mopup 从未 pageScrollTo 复位：套件 T10 把页面留在 scrollTop=292.8，补拍的
//      "01-initial-zoom1" 实为滚动后残影（hero 出视口、地图被裁）。
//  (b) mopup 用 page.setData({stopIndex}) 冒充选中：只改 WXML 绑定（标题/章节/now-bar），
//      不走 selectStopAndPlay→playAsset，导致底座时间/时长/播放态是上一音频残留
//      （sel3 底座 1:27/5:20 实为站1 残骸，而该站真实时长 653.856s=10:53）——
//      这是生产路径不可能出现的状态，属于 QA 夹具缺陷，非产品缺陷。
// v03 规则（父代理约束）：
//  · 选中只能走生产路径：onMapTap 命中检测（v02 套件 T6 同款真实点选）或元素 tap；
//    严禁 setData(stopIndex) 伪造验收截图。
//  · 每次截图前显式 pageScrollTo(0) 并等布局稳定；等 sourceReady（canplay）；
//    截图前用真实 .dock-play 元素 tap（生产 togglePlay）暂停，不丢选中态。
//  · mapView 内部写仅用于定位缩放（本脚本中明确标注 ZOOM-POSITIONING-ONLY），
//    选中态一律由生产处理器产生。
//  · 模拟器合成器怪癖（2026-09-15 实测）：reLaunch 后原生 canvas 层会停在陈旧的
//    视口偏移上（scrollTop=0 时 pageScrollTo(0) 是空操作，不会触发重定位；空闲数分钟
//    也不自愈），截图像素中画布错位、其 DOM 槽位留白。解法：每次截图前做一次真实滚动
//    往返（pageScrollTo(300)→pageScrollTo(0)）强制合成器重定位，再以读回与目检核实。
//  · 每张截图配同基名 readback JSON（页面数据 + DOM 文本 + 几何 + 一致性断言）。
//  · 结束不留任何播放；只 disconnect()，绝不 close()（会关 IDE）。
const automator = require("miniprogram-automator");
const fs = require("fs");
const path = require("path");

const OUT = __dirname;
const BASE = "sim-yungang-20260915-v03";
const SHOT = (n) => path.join(OUT, `${BASE}-${n}.png`);
const JSON_OUT = (n) => path.join(OUT, `${BASE}-${n}.json`);
const results = [];
const consoleEntries = [];
const exceptions = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function rec(name, pass, detail) {
  results.push({ name, pass: !!pass, detail: detail == null ? "" : String(detail).slice(0, 600) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name} :: ${String(detail == null ? "" : detail).slice(0, 240)}`);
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

async function shotPatient(mp, name, tries = 6) {
  for (let i = 0; i < tries; i++) {
    const t0 = Date.now();
    try { await mp.screenshot({ path: SHOT(name) }); rec("screenshot " + name, true, `try${i} ${Date.now() - t0}ms`); return true; }
    catch (e) { console.log(`retry ${name} try${i}: ${e.message}`); await sleep(4000); }
  }
  rec("screenshot " + name, false, "gave up after " + tries + " tries");
  return false;
}

// 真实滚动往返，强制模拟器合成器重定位原生 canvas 层，再回到顶部并确认
async function scrollResync(mp, page) {
  await mp.pageScrollTo(300);
  await sleep(700);
  await mp.pageScrollTo(0);
  await poll(() => page.scrollTop(), (v) => v === 0, 5000, "scrollTop=0 after resync");
  await sleep(500);
}

// 页面数据 + 屏幕 DOM 文本 + 几何的完整回读
async function readback(mp, page, note) {
  const data = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    const d = p.data;
    const stop = d.route && d.route.stops[d.stopIndex];
    const asset = d.route && d.route.audio && d.route.audio.stops ? d.route.audio.stops[String(d.stopIndex)] : null;
    const segs = !d.introSelected && d.detail && d.detail.stops[d.stopIndex] ? d.detail.stops[d.stopIndex].segments : [];
    return {
      stopIndex: d.stopIndex,
      introSelected: d.introSelected,
      playing: d.playing,
      playingMode: d.playingMode,
      progressSec: d.progressSec,
      progressLabel: d.progressLabel,
      durationSec: d.durationSec,
      durationLabel: d.durationLabel,
      activeChapterSec: d.activeChapterSec,
      title: stop && stop.title,
      nowBarDuration: stop && stop.duration, // onLoad 时按 asset.durationSeconds 预设
      expectedSrc: asset && asset.src,
      expectedDurationSec: asset && asset.durationSeconds,
      narrationSrc: p.narration && p.narration.src,
      currentPath: p.currentPath || null,
      sourceReady: p.sourceReady,
      mapView: p.mapView,
      mapZoomed: d.mapZoomed,
      mapGeoFit: d.mapGeoFit,
      canvasCss: { w: p.canvasCssWidth, h: p.canvasCssHeight },
      chapterSeconds: segs.map((s) => s.seconds),
      stopPoints: (p.stopPoints || []).map(function (q) { return q ? { x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100 } : null; })
    };
  });
  data.scrollTop = await page.scrollTop();
  // 屏幕实际文本（DOM 层，与截图像素互证）
  const textOf = async (sel) => { const el = await page.$(sel); return el ? (await el.text()) : null; };
  data.dom = {
    dockTitle: await textOf(".dock-title"),
    nowKicker: await textOf(".now-kicker"),
    nowTitle: await textOf(".now-title"),
    dockPlayLabel: await textOf(".dock-play"),
    progressTexts: await (async () => {
      const els = await page.$$(".progress-row text");
      const out = [];
      for (const el of els) out.push(await el.text());
      return out;
    })()
  };
  data.note = note;
  data.when = new Date().toISOString();
  return data;
}

// 一致性断言：标题/时长/音源/当前章四处必须互相吻合（父代理验收标准）
function assertConsistent(name, rb, idx) {
  const exp = rb.expectedSrc && rb.expectedSrc.split("/").pop();
  const srcFile = rb.narrationSrc && rb.narrationSrc.split("?")[0].split("/").pop();
  rec(`${name} selected via production path`, rb.stopIndex === idx && rb.introSelected === false && rb.playingMode === "stop",
    `stopIndex=${rb.stopIndex} intro=${rb.introSelected} mode=${rb.playingMode}`);
  rec(`${name} title agrees (data+DOM)`, rb.title === rb.dom.nowTitle && rb.dom.dockTitle.indexOf(rb.title) === 0,
    `data="${rb.title}" now="${rb.dom.nowTitle}" dock="${rb.dom.dockTitle}"`);
  rec(`${name} duration agrees (asset→dock)`, rb.durationSec === rb.expectedDurationSec && rb.durationLabel === rb.nowBarDuration && rb.dom.progressTexts[1] === rb.durationLabel,
    `durationSec=${rb.durationSec} expected=${rb.expectedDurationSec} label=${rb.durationLabel} nowBar=${rb.nowBarDuration} dom="${rb.dom.progressTexts.join("/")}"`);
  rec(`${name} narration src agrees`, srcFile === exp && rb.currentPath === rb.expectedSrc,
    `src=${srcFile} expected=${exp} currentPath=${rb.currentPath}`);
  const chOk = rb.activeChapterSec === null || rb.chapterSeconds.indexOf(rb.activeChapterSec) >= 0;
  const headOk = rb.chapterSeconds.length > 0 && rb.progressSec < rb.chapterSeconds[1] ? rb.activeChapterSec === rb.chapterSeconds[0] : true;
  rec(`${name} active chapter agrees`, chOk && headOk,
    `active=${rb.activeChapterSec} chapters=[${rb.chapterSeconds.join(",")}] progress=${rb.progressSec}s`);
}

(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });
  mp.on("console", (m) => { try { consoleEntries.push(JSON.stringify(m).slice(0, 600)); } catch (e) { consoleEntries.push(String(m)); } });
  mp.on("exception", (m) => { try { exceptions.push(JSON.stringify(m).slice(0, 800)); } catch (e) { exceptions.push(String(m)); } });

  // ── 门禁：确认对端是本项目（appid）且当前在云冈 route 页，否则中止 ──
  const gate = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    let appid = "";
    try { appid = wx.getAccountInfoSync().miniProgram.appId; } catch (e) {}
    return { appid, path: p && p.route, route: p && p.options && p.options.route };
  });
  if (gate.appid !== "wx5fc91a46bdb35b52" || gate.path !== "pages/route/index" || gate.route !== "yungang") {
    console.error("ABORT gate:", JSON.stringify(gate));
    mp.disconnect();
    process.exit(3);
  }
  rec("gate: our project + yungang page", true, JSON.stringify(gate));

  // ── 01 初始完整地图：reLaunch 取真实初始态，显式回顶 ──
  let page = await mp.reLaunch("/pages/route/index?route=yungang");
  await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p && p.data && p.data.detailStatus; }),
    (v) => v === "ready" || v === "error", 40000, "detailStatus");
  await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return !!(p && p.geoDebug && p.canvasCssWidth > 0); }),
    (v) => v === true, 15000, "map drawn");
  await sleep(900); // 等 mapHeight setData 与首帧布局稳定
  await scrollResync(mp, page); // 真实滚动往返：修复 reLaunch 后 canvas 原生层错位

  let rb = await readback(mp, page, "真实初始态：reLaunch 后未经任何选择/播放；已做滚动往返合成器重同步并回顶；无 mapView 改写（新鲜页面即 zoom1）");
  rec("01 initial: scroll top", rb.scrollTop === 0, `scrollTop=${rb.scrollTop}`);
  rec("01 initial: zoom1 not zoomed", rb.mapView.scale === 1 && rb.mapZoomed === false, JSON.stringify(rb.mapView));
  rec("01 initial: untouched playback", rb.playing === false && rb.progressLabel === "0:00" && rb.durationLabel === "" && rb.activeChapterSec === null,
    `playing=${rb.playing} progress=${rb.progressLabel} duration="${rb.durationLabel}" active=${rb.activeChapterSec}`);
  rec("01 initial: geo map complete (6 discs + intro)", rb.mapGeoFit === true && rb.stopPoints.filter(Boolean).length === 6,
    `mapGeoFit=${rb.mapGeoFit} discs=${rb.stopPoints.filter(Boolean).length}`);
  fs.writeFileSync(JSON_OUT("01-initial-zoom1"), JSON.stringify(rb, null, 1));
  await shotPatient(mp, "01-initial-zoom1");

  // ── 02 zoom3 选中 3 号站（idx2，第 6 窟，653.856s=10:53）──
  // (1) 生产路径选中：按 stopPoints 实测屏坐标走 onMapTap 命中检测
  const tapPos = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    p.renderMapCanvas(); // 保证 stopPoints 与当前 mapView 同步
    const q = p.stopPoints[2];
    const mv = p.mapView;
    return { x: mv.ox + q.x * mv.scale, y: mv.oy + q.y * mv.scale };
  });
  await page.callMethod("onMapTap", { touches: [{ x: tapPos.x, y: tapPos.y }] });
  await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return { i: p.data.stopIndex, play: p.data.playing }; }),
    (v) => v && v.i === 2 && v.play === true, 8000, "tap-select stop3");
  await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p.sourceReady; }),
    (v) => v === true, 20000, "canplay stop3");
  // 等首个整秒 tick：updateActiveChapter 由 onTick 触发，progress<1s 时 activeChapterSec
  // 仍为 null（生产瞬态，t≥1s 自愈）。截图须落在自愈之后，章节高亮才与底座同步。
  await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p.data.progressSec; }),
    (v) => typeof v === "number" && v >= 1, 8000, "first tick stop3");

  // (2) ZOOM-POSITIONING-ONLY：内部 mapView 写仅把已选中的 3 号盘居中到 zoom3；
  //     选中态/音频/章节全部来自上一步生产路径，未经 setData 改动
  const ctr3 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    const q = p.stopPoints[2];
    return { x: q.x, y: q.y, cssW: p.canvasCssWidth, cssH: p.canvasCssHeight };
  });
  await mp.evaluate(function (s) {
    const p = getCurrentPages().pop();
    p.mapView = { scale: 3, ox: s.cssW / 2 - s.x * 3, oy: s.cssH / 2 - s.y * 3 };
    p.clampMapView();
    p.renderMapCanvas();
  }, ctr3);
  await sleep(500);
  await scrollResync(mp, page); // 截图前再次确保 canvas 层与 DOM 同步且回顶

  // (3) 截图前暂停：真实 .dock-play 元素 tap（生产 togglePlay），选中态保留
  const playBtn = await page.$(".dock-play");
  if (!playBtn) throw new Error(".dock-play missing");
  await playBtn.tap();
  await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p.data.playing; }),
    (v) => v === false, 5000, "paused before capture");
  await sleep(300);

  rb = await readback(mp, page, "选中=生产 onMapTap 命中；缩放=内部 mapView 仅定位（选中后）；截图前 .dock-play 真实 tap 暂停；已做滚动往返合成器重同步并回顶");
  assertConsistent("02 zoom3-sel3", rb, 2);
  rec("02 zoom3-sel3: paused, selection kept", rb.playing === false && rb.stopIndex === 2 && rb.dom.dockPlayLabel === "播放",
    `playing=${rb.playing} stopIndex=${rb.stopIndex} btn=${rb.dom.dockPlayLabel}`);
  rec("02 zoom3-sel3: scale=3, scroll top", rb.mapView.scale === 3 && rb.scrollTop === 0,
    `scale=${rb.mapView.scale} scrollTop=${rb.scrollTop}`);
  const disc3 = rb.stopPoints[2];
  const inView = disc3 && disc3.x >= 0 && disc3.x <= rb.canvasCss.w && disc3.y >= 0 && disc3.y <= rb.canvasCss.h;
  rec("02 zoom3-sel3: selected disc inside canvas viewport", !!inView,
    `disc3 screen=(${disc3 && disc3.x},${disc3 && disc3.y}) canvas=${rb.canvasCss.w}x${rb.canvasCss.h}`);
  fs.writeFileSync(JSON_OUT("02-zoom3-sel3"), JSON.stringify(rb, null, 1));
  await shotPatient(mp, "02-zoom3-sel3");

  // ── 站 1/3/6 真实选中校验（idx 0/2/5）──
  // 先经生产复位按钮回 zoom1（mapZoomed 时按钮才存在）
  const resetBtn = await page.$(".map-reset-btn");
  if (resetBtn) { await resetBtn.tap(); }
  await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p.mapView.scale; }),
    (v) => v === 1, 5000, "reset to zoom1");

  for (const idx of [0, 2, 5]) {
    const pos = await mp.evaluate(function (i) {
      const p = getCurrentPages().pop();
      p.renderMapCanvas();
      const q = p.stopPoints[i];
      const mv = p.mapView;
      return { x: mv.ox + q.x * mv.scale, y: mv.oy + q.y * mv.scale };
    }, idx);
    await page.callMethod("onMapTap", { touches: [{ x: pos.x, y: pos.y }] });
    await poll(() => mp.evaluate(function (ii) { const p = getCurrentPages().pop(); return { i: p.data.stopIndex, play: p.data.playing }; }, idx),
      (v) => v && v.i === idx && v.play === true, 8000, `tap-select stop${idx + 1}`);
    await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p.sourceReady; }),
      (v) => v === true, 20000, `canplay stop${idx + 1}`);
    // 等 progress>=1s：让 onTick 触发 updateActiveChapter，章节高亮脱离 null 瞬态
    await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p.data.progressSec; }),
      (v) => typeof v === "number" && v >= 1, 8000, `first tick stop${idx + 1}`);
    const rbv = await readback(mp, page, `站${idx + 1} 真实 onMapTap 选中校验（tapPos=${JSON.stringify(pos)}）`);
    assertConsistent(`validate stop${idx + 1}`, rbv, idx);
    rec(`validate stop${idx + 1}: playing + progress ticking`, rbv.playing === true && rbv.progressSec >= 0 && rbv.sourceReady === true,
      `playing=${rbv.playing} progress=${rbv.progressLabel} sourceReady=${rbv.sourceReady}`);
    fs.writeFileSync(JSON_OUT(`validate-stop${idx + 1}`), JSON.stringify(rbv, null, 1));
    // 暂停（生产 togglePlay），不丢选中
    const btn = await page.$(".dock-play");
    await btn.tap();
    await poll(() => mp.evaluate(function () { const p = getCurrentPages().pop(); return p.data.playing; }),
      (v) => v === false, 5000, `pause stop${idx + 1}`);
  }

  // ── 收尾：确保无任何播放残留；只 disconnect ──
  const finalState = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    try { p.narration.stop(); p.music.pause(); } catch (e) {}
    return { playing: p.data.playing, stopIndex: p.data.stopIndex };
  });
  await sleep(400);
  const idle = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    let narrPaused = null;
    try { narrPaused = p.narration.paused; } catch (e) {}
    return { playing: p.data.playing, narrPaused };
  });
  rec("no playback left running", idle.playing === false && idle.narrPaused !== false, JSON.stringify(idle));

  const errEntries = consoleEntries.filter((e) => /"type":"(error|warning)"/.test(e) || /error/i.test(e));
  rec("no console errors / exceptions", errEntries.length === 0 && exceptions.length === 0,
    `console=${consoleEntries.length} errLike=${errEntries.length} exceptions=${exceptions.length}`);

  fs.writeFileSync(path.join(OUT, `${BASE}-report.json`), JSON.stringify({
    when: new Date().toISOString(), route: "yungang",
    method: "selection via production onMapTap / element taps only; mapView internal write used ONLY for zoom positioning after selection (documented); pageScrollTo(0) before every capture; .dock-play tap pause before capture; no setData(stopIndex) anywhere",
    results, consoleEntries: consoleEntries.slice(0, 60), exceptions: exceptions.slice(0, 10)
  }, null, 1));
  const passed = results.filter((r) => r.pass).length;
  console.log(`\n== ${passed}/${results.length} passed ==`);
  results.filter((r) => !r.pass).forEach((r) => console.log("FAIL:", r.name, "::", r.detail));
  mp.disconnect();
  process.exit(results.every((r) => r.pass) ? 0 : 1);
})().catch((e) => {
  console.error("FATAL", e);
  try { fs.writeFileSync(path.join(OUT, `${BASE}-report.json`), JSON.stringify({ fatal: e.message, results, consoleEntries, exceptions }, null, 1)); } catch (_) {}
  process.exit(2);
});
