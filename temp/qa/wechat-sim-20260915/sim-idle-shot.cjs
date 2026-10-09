// 空闲页面对照截图：验证 v03 两张图的画布错位是否为 capture 合成竞态
const automator = require("miniprogram-automator");
const path = require("path");
(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });
  const page = await mp.currentPage();
  const st = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { stopIndex: p.data.stopIndex, playing: p.data.playing, scale: p.mapView.scale };
  });
  console.log("state:", JSON.stringify(st), "scrollTop:", await page.scrollTop());
  for (let i = 0; i < 4; i++) {
    try { await mp.screenshot({ path: path.join(__dirname, "sim-yungang-20260915-v03-idle-check.png") }); console.log("OK shot try" + i); break; }
    catch (e) { console.log("retry", i, e.message); await new Promise((r) => setTimeout(r, 4000)); }
  }
  mp.disconnect();
  process.exit(0);
})().catch((e) => { console.error("FATAL", e.message); process.exit(2); });
