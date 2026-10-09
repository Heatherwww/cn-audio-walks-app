// 2026-09-15 修复后模拟器验证（静默）。覆盖：
//  A. 城市开场正常路径（3 城抽查，loopback）
//  B. 城市开场失败态：全部镜像坏 → 页面内 introError（含 host/错误码）→ 恢复后重试可播
//  C. 背景音乐：跟随讲解、开关持久化（reLaunch 后保持）、失败露出 + 重开开关恢复
// 所有 play 前 volume=0；结束恢复 globalData、不留播放；只 disconnect。
const automator = require("miniprogram-automator");
const fs = require("fs");
const path = require("path");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { when: new Date().toISOString(), checks: [] };
const rec = (name, pass, detail) => {
  report.checks.push({ name, pass: !!pass, detail: String(detail == null ? "" : detail).slice(0, 400) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name} :: ${String(detail == null ? "" : detail).slice(0, 200)}`);
};

(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });

  // ---- A. 城市开场正常路径（3 城）----
  for (const id of ["datong", "beijing", "guangzhou"]) {
    await mp.reLaunch(`/pages/routes/index?city=${id}`);
    await sleep(1300);
    await mp.evaluate(function () {
      const p = getCurrentPages().pop();
      p._qaErrs = [];
      p.introAudio.onError((res) => { try { p._qaErrs.push(res.errCode || res.errMsg); } catch (e) {} });
      p.introAudio.volume = 0;
      p.toggleCityIntro();
    });
    await sleep(2400);
    const r = await mp.evaluate(function () {
      const p = getCurrentPages().pop();
      const out = { playing: p.data.introPlaying, err: p.data.introError, errs: p._qaErrs, t: p.introAudio.currentTime };
      try { p.introAudio.pause(); } catch (e) {}
      p.setData({ introPlaying: false });
      return out;
    });
    rec(`A city-intro plays ${id}`, r.playing === true && r.err === "" && r.errs.length === 0 && r.t > 0, JSON.stringify(r));
  }

  // ---- B. 城市开场失败态与恢复 ----
  await mp.reLaunch("/pages/routes/index?city=datong");
  await sleep(1300);
  await mp.evaluate(function () {
    const app = getApp();
    app.globalData.devBaseUrl = "";
    app.globalData.cdnBases = ["https://bad-a.invalid/", "https://bad-b.invalid/", "https://bad-c.invalid/"];
    const p = getCurrentPages().pop();
    p.introAudio.volume = 0;
    p.toggleCityIntro();
  });
  await sleep(6000); // 3 个坏镜像依次报错+轮换
  const b1 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { playing: p.data.introPlaying, err: p.data.introError, cdnIndex: getApp().globalData.cdnIndex };
  });
  rec("B1 exhausted mirrors -> visible introError", b1.playing === false && /城市开场加载失败：bad-c\.invalid/.test(b1.err), JSON.stringify(b1));

  const b1dom = await mp.evaluate(function () {
    const el = getCurrentPages().pop().selectComponent ? null : null;
    return null;
  }).catch(() => null);
  // DOM 层确认错误行渲染
  const page1 = await mp.currentPage();
  const errEl = await page1.$(".intro-error");
  const errText = errEl ? (await errEl.text()) : "";
  rec("B1b intro-error rendered in WXML", /城市开场加载失败/.test(errText || ""), errText || "(no element)");
  const btnText = await (await page1.$(".intro-play")).text();
  rec("B1c play button becomes retry", /重试播放城市开场/.test(btnText || ""), btnText || "");

  // 恢复好源，再点 = 从头扫镜像并可播
  await mp.evaluate(function () {
    const app = getApp();
    app.globalData.devBaseUrl = "http://127.0.0.1:8777/";
    app.globalData.cdnBases = [
      "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://fastly.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://testingcf.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/"
    ];
    app.globalData.cdnIndex = 2; // 模拟卡在死镜像
    const p = getCurrentPages().pop();
    p.introAudio.volume = 0;
    p.toggleCityIntro();
  });
  await sleep(2400);
  const b2 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    const out = { playing: p.data.introPlaying, err: p.data.introError, cdnIndex: getApp().globalData.cdnIndex, t: p.introAudio.currentTime };
    try { p.introAudio.pause(); } catch (e) {}
    p.setData({ introPlaying: false });
    return out;
  });
  rec("B2 retry sweeps from top and plays", b2.playing === true && b2.err === "" && b2.cdnIndex === 0 && b2.t > 0, JSON.stringify(b2));

  // ---- C. 背景音乐 ----
  // C1 跟随讲解 + 开关持久化
  await mp.reLaunch("/pages/route/index?route=yungang");
  await sleep(2600);
  await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    p.music.volume = 0;
    p.narration.volume = 0;
  });
  const c1 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { musicOn: p.data.musicOn, musicPausedOnEntry: p.music.paused };
  });
  rec("C1 no autoplay on entry", c1.musicPausedOnEntry === true, JSON.stringify(c1));

  await mp.evaluate(function () { getCurrentPages().pop().togglePlay(); });
  await sleep(2600);
  const c2 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { playing: p.data.playing, musicPaused: p.music.paused, musicVol: p.music.volume, narPaused: p.narration.paused };
  });
  rec("C2 music follows narration (volume overridden 0 for QA)", c2.playing === true && c2.musicPaused === false && c2.musicVol === 0, JSON.stringify(c2));

  await mp.evaluate(function () { getCurrentPages().pop().toggleMusic(); }); // off → persist
  await sleep(600);
  const c3 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { musicOn: p.data.musicOn, musicPaused: p.music.paused, stored: wx.getStorageSync("musicOn") };
  });
  rec("C3 toggle off pauses + persists", c3.musicOn === false && c3.musicPaused === true && c3.stored === false, JSON.stringify(c3));

  await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    try { p.narration.stop(); } catch (e) {}
    try { p.music.pause(); } catch (e) {}
    p.setData({ playing: false });
  });
  await mp.reLaunch("/pages/route/index?route=yungang");
  await sleep(2400);
  const c4 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    p.music.volume = 0;
    p.narration.volume = 0;
    return { musicOn: p.data.musicOn };
  });
  rec("C4 preference survives reLaunch", c4.musicOn === false, JSON.stringify(c4));
  await mp.evaluate(function () { getCurrentPages().pop().toggleMusic(); }); // 还原为开，别留坏偏好
  await sleep(500);

  // C2b 音乐失败露出 + 重开恢复（devBaseUrl 下 rotateCdn=false → 立即失败态）
  await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    p.musicPath = "audio-assets/ambient/__missing__.mp3";
    p.music.src = getApp().cdnUrl(p.musicPath);
    p.togglePlay();
  });
  await sleep(2600);
  const c5 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { playing: p.data.playing, musicError: p.data.musicError, musicFailed: !!p.musicFailed, narPaused: p.narration.paused };
  });
  rec("C5 music 404 surfaces panel error, narration unaffected", c5.musicFailed === true && /背景音加载失败/.test(c5.musicError) && c5.playing === true && c5.narPaused === false, JSON.stringify(c5));
  const page2 = await mp.currentPage();
  await mp.evaluate(function () { getCurrentPages().pop().setData({ settingsOpen: true }); });
  await sleep(400);
  const noteEl = await page2.$(".panel-note");
  const noteText = noteEl ? await noteEl.text() : "";
  rec("C5b panel-note rendered", /背景音加载失败/.test(noteText || ""), noteText || "(no element)");

  await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    p.musicPath = "audio-assets/ambient/1.mp3"; // 恢复真实音轨
    p.toggleMusic(); // off
    p.toggleMusic(); // on → 触发重试
  });
  await sleep(2400);
  const c6 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    const out = { musicError: p.data.musicError, musicFailed: !!p.musicFailed, musicPaused: p.music.paused };
    try { p.narration.stop(); } catch (e) {}
    try { p.music.pause(); } catch (e) {}
    p.setData({ playing: false, settingsOpen: false });
    return out;
  });
  rec("C6 re-enable recovers music", c6.musicError === "" && c6.musicFailed === false && c6.musicPaused === false, JSON.stringify(c6));

  // 还原 globalData 与首页
  await mp.evaluate(function () {
    const app = getApp();
    app.globalData.devBaseUrl = "http://127.0.0.1:8777/";
    app.globalData.cdnBases = [
      "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://fastly.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://testingcf.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/"
    ];
    app.globalData.cdnIndex = 0;
  });
  await mp.reLaunch("/pages/cities/index");
  fs.writeFileSync(path.join(__dirname, "sim-fix-verify-20260915-report.json"), JSON.stringify(report, null, 1));
  mp.disconnect();
  process.exit(report.checks.every((c) => c.pass) ? 0 : 3);
})().catch((e) => {
  console.error("FATAL", e && e.message);
  try { fs.writeFileSync(path.join(__dirname, "sim-fix-verify-20260915-report.json"), JSON.stringify(report, null, 1)); } catch (e2) {}
  process.exit(2);
});
