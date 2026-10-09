// 尝试用滚动往返强制模拟器合成器重定位原生 canvas 层，然后截图验证
const automator = require("miniprogram-automator");
const path = require("path");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });
  const page = await mp.currentPage();
  console.log("before:", await page.scrollTop());
  await mp.pageScrollTo(300);
  await sleep(800);
  console.log("mid:", await page.scrollTop());
  await mp.pageScrollTo(0);
  await sleep(800);
  console.log("after:", await page.scrollTop());
  for (let i = 0; i < 4; i++) {
    try { await mp.screenshot({ path: path.join(__dirname, "sim-yungang-20260915-v03-scroll-resync.png") }); console.log("OK shot try" + i); break; }
    catch (e) { console.log("retry", i, e.message); await sleep(4000); }
  }
  mp.disconnect();
  process.exit(0);
})().catch((e) => { console.error("FATAL", e.message); process.exit(2); });
