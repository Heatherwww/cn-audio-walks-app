// v03 前置探测：仅读。确认 9420 自动化连接对端是本项目模拟器、当前页为云冈 route 页。
const automator = require("miniprogram-automator");
(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });
  const page = await mp.currentPage();
  const info = await mp.systemInfo();
  const probe = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    let appid = "";
    try { appid = wx.getAccountInfoSync().miniProgram.appId; } catch (e) { appid = "err:" + e.message; }
    return {
      appid,
      pagePath: p && p.route,
      query: p && p.options,
      detailStatus: p && p.data && p.data.detailStatus,
      routeId: p && p.data && p.data.route && p.data.route.id,
      stops: p && p.data && p.data.route && p.data.route.stops && p.data.route.stops.length,
      stopIndex: p && p.data && p.data.stopIndex,
      playing: p && p.data && p.data.playing,
      scrollSample: null
    };
  });
  console.log(JSON.stringify({ system: { platform: info.platform, model: info.model, dpr: info.pixelRatio, SDK: info.SDKVersion }, probe }, null, 1));
  mp.disconnect();
  process.exit(0);
})().catch((e) => { console.error("FATAL", e.message); process.exit(2); });
