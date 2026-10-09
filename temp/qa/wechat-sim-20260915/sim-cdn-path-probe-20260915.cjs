// 2026-09-15 CDN 真路径探测（模拟器内、静默）：临时清空 devBaseUrl（仅运行时，不改产品代码），
// 强制走 3 个 jsDelivr 镜像播放城市开场与背景音，验证真实 URL 在微信运行时内可加载。
// 静默规则不变：play 前 volume=0。结束恢复 devBaseUrl、不留播放、只 disconnect。
const automator = require("miniprogram-automator");
const fs = require("fs");
const path = require("path");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { when: new Date().toISOString(), cases: [] };

(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });

  // 城市开场 × 3 镜像（大同）
  for (let host = 0; host < 3; host += 1) {
    await mp.reLaunch("/pages/routes/index?city=datong");
    await sleep(1200);
    await mp.evaluate(function (h) {
      const app = getApp();
      app.globalData.devBaseUrl = ""; // runtime-only: force CDN
      app.globalData.cdnIndex = h;
      const p = getCurrentPages().pop();
      p._qaErrs = [];
      p._qaCanplay = false;
      p.introAudio.onError((res) => { try { p._qaErrs.push(JSON.parse(JSON.stringify(res))); } catch (e) {} });
      p.introAudio.onCanplay(() => { p._qaCanplay = true; });
      p.introAudio.volume = 0;
      p.toggleCityIntro();
    }, host);
    await sleep(4000);
    const r = await mp.evaluate(function () {
      const p = getCurrentPages().pop();
      const out = { scope: "city-intro/datong", src: p.introAudio.src, canplay: p._qaCanplay, paused: p.introAudio.paused, t: p.introAudio.currentTime, errs: p._qaErrs, playing: p.data.introPlaying };
      try { p.introAudio.pause(); } catch (e) {}
      p.setData({ introPlaying: false });
      return out;
    });
    report.cases.push(r);
    console.log("CDN-CITY", host, JSON.stringify(r));
  }

  // 背景音 × 3 镜像（云冈 route 页，track 1）
  for (let host = 0; host < 3; host += 1) {
    await mp.reLaunch("/pages/route/index?route=yungang");
    await sleep(2600);
    await mp.evaluate(function (h) {
      const app = getApp();
      app.globalData.devBaseUrl = "";
      app.globalData.cdnIndex = h;
      const p = getCurrentPages().pop();
      p._qaMusErrs = [];
      p._qaMusCanplay = false;
      p.music.onError((res) => { try { p._qaMusErrs.push(JSON.parse(JSON.stringify(res))); } catch (e) {} });
      p.music.onCanplay(() => { p._qaMusCanplay = true; });
      p.music.volume = 0;
      p.narration.volume = 0;
      // src 已在 onLoad 用旧 base 设过（devBaseUrl 当时是 8777），重新指向当前镜像
      p.music.src = app.cdnUrl("audio-assets/ambient/1.mp3");
      p.togglePlay();
    }, host);
    await sleep(4000);
    const r = await mp.evaluate(function () {
      const p = getCurrentPages().pop();
      const out = { scope: "ambient/track1", src: p.music.src, canplay: p._qaMusCanplay, paused: p.music.paused, t: p.music.currentTime, errs: p._qaMusErrs, narPaused: p.narration.paused, narSrc: p.narration.src };
      try { p.narration.stop(); } catch (e) {}
      try { p.music.pause(); } catch (e) {}
      p.setData({ playing: false });
      return out;
    });
    report.cases.push(r);
    console.log("CDN-AMBIENT", host, JSON.stringify(r));
  }

  // 恢复 devBaseUrl（runtime）
  await mp.evaluate(function () { getApp().globalData.devBaseUrl = "http://127.0.0.1:8777/"; getApp().globalData.cdnIndex = 0; });
  fs.writeFileSync(path.join(__dirname, "sim-cdn-path-probe-20260915-report.json"), JSON.stringify(report, null, 1));
  mp.disconnect();
  process.exit(0);
})().catch((e) => {
  console.error("FATAL", e && e.message);
  try { fs.writeFileSync(path.join(__dirname, "sim-cdn-path-probe-20260915-report.json"), JSON.stringify(report, null, 1)); } catch (e2) {}
  process.exit(2);
});
