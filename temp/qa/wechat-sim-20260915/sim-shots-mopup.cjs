// 补齐超时失败的 4 张模拟器截图（IDE 截图操作 ~10s，恰好压在响应超时上，多试几次）
const automator = require("miniprogram-automator");
const path = require("path");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOT = (n) => path.join(__dirname, `sim-yungang-20260915-${n}.png`);

async function shotPatient(mp, name, tries = 6) {
  for (let i = 0; i < tries; i++) {
    const t0 = Date.now();
    try { await mp.screenshot({ path: SHOT(name) }); console.log(`OK ${name} try${i} ${Date.now() - t0}ms`); return true; }
    catch (e) { console.log(`retry ${name} try${i}: ${e.message}`); await sleep(4000); }
  }
  console.log(`GIVEUP ${name}`);
  return false;
}

(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });
  const page = await mp.currentPage();
  console.log("page:", page && page.path);

  // 01 初始 zoom1（确保复位）
  await mp.evaluate(function () { const p = getCurrentPages().pop(); p.mapView = { scale: 1, ox: 0, oy: 0 }; p.setData({ stopIndex: 0, introSelected: false }); p.renderMapCanvas(); });
  await sleep(600);
  await shotPatient(mp, "01-initial-zoom1");

  // 02 zoom3 选中 3 号（idx2）与 2 号（idx1）
  const ctr = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    const pts = [1, 2, 3].map((i) => p.stopPoints[i]);
    return { cx: pts.reduce((s, q) => s + q.x, 0) / 3, cy: pts.reduce((s, q) => s + q.y, 0) / 3, cssW: p.canvasCssWidth, cssH: p.canvasCssHeight };
  });
  for (const idx of [1, 2]) {
    await page.setData({ stopIndex: idx, introSelected: false });
    await mp.evaluate(function (s) {
      const p = getCurrentPages().pop();
      p.mapView = { scale: 3, ox: s.ox, oy: s.oy };
      p.clampMapView();
      p.renderMapCanvas();
    }, { ox: ctr.cssW / 2 - ctr.cx * 3, oy: ctr.cssH / 2 - ctr.cy * 3 });
    await sleep(500);
    await shotPatient(mp, `02-zoom3-sel${idx + 1}`);
  }

  // 06 intro 播放中
  await mp.evaluate(function () { const p = getCurrentPages().pop(); p.mapView = { scale: 1, ox: 0, oy: 0 }; p.renderMapCanvas(); p.playIntro(); });
  await sleep(1500);
  await shotPatient(mp, "06-intro-playing");

  // 07 文字稿展开（先回站点）
  await mp.evaluate(function () { const p = getCurrentPages().pop(); p.skipToFirstStop(); p.setData({ transcriptOpen: true }); });
  await sleep(800);
  await shotPatient(mp, "07-transcript-open");

  // 复位并停止音频
  await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    p.setData({ transcriptOpen: false });
    p.mapView = { scale: 1, ox: 0, oy: 0 }; p.renderMapCanvas();
    try { p.narration.stop(); p.music.pause(); p.setData({ playing: false }); } catch (e) {}
  });
  mp.disconnect();
  process.exit(0);
})().catch((e) => { console.error("FATAL", e.message); process.exit(2); });
