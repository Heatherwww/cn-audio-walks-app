// 2026-09-15 城市介绍 link 错误 + 背景音乐无声 复现探测（只读诊断 + 生产路径触发）。
// 静默规则：任何 play 之前先把对应 InnerAudioContext volume 置 0；
// 不解除父代理的模拟器静音补丁，只做观测。结束不留播放；只 disconnect。
const automator = require("miniprogram-automator");
const fs = require("fs");
const path = require("path");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { when: new Date().toISOString(), cities: [], music: {}, notes: [] };

(async () => {
  const mp = await automator.connect({ wsEndpoint: "ws://127.0.0.1:9420" });
  mp.on("console", (msg) => {
    report.notes.push(`console.${msg.type}: ${(msg.text || "").slice(0, 300)}`);
  });

  const who = await mp.evaluate(function () {
    let info = {};
    try { info = wx.getAccountInfoSync().miniProgram; } catch (e) { info = { err: e.message }; }
    const p = getCurrentPages().pop();
    return { appid: info.appId, env: info.envVersion, page: p && p.route, iacSource: String(wx.createInnerAudioContext).slice(0, 200) };
  });
  report.who = who;
  console.log("WHO", JSON.stringify(who));
  if (who.appid !== "wx5fc91a46bdb35b52") throw new Error("not our project simulator");

  // ---- 1) 城市开场：全部 16 城，走生产 toggleCityIntro ----
  const cities = ["datong","jinzhong","taiyuan","xinzhou","shuozhou","yuncheng","beijing","shanghai","xian","chengdu","hangzhou","suzhou","nanjing","guilin","chongqing","guangzhou"];
  for (const id of cities) {
    await mp.reLaunch(`/pages/routes/index?city=${id}`);
    await sleep(1400);
    // 装错误探针并置音量 0（在任何 play 之前）
    await mp.evaluate(function () {
      const p = getCurrentPages().pop();
      p._qaErrs = [];
      p._qaCanplay = false;
      p.introAudio.onError((res) => { try { p._qaErrs.push(JSON.parse(JSON.stringify(res))); } catch (e) { p._qaErrs.push({ ser: String(res) }); } });
      p.introAudio.onCanplay(() => { p._qaCanplay = true; });
      p.introAudio.volume = 0;
    });
    await mp.evaluate(function () { getCurrentPages().pop().toggleCityIntro(); });
    await sleep(2600);
    const r = await mp.evaluate(function () {
      const p = getCurrentPages().pop();
      return {
        city: p.data.city && p.data.city.id,
        src: p.introAudio.src,
        volume: p.introAudio.volume,
        introPlayingData: p.data.introPlaying,
        paused: p.introAudio.paused,
        currentTime: p.introAudio.currentTime,
        canplay: p._qaCanplay,
        errs: p._qaErrs
      };
    });
    // 停止并复位，不留播放
    await mp.evaluate(function () {
      const p = getCurrentPages().pop();
      try { p.introAudio.pause(); } catch (e) {}
      p.setData({ introPlaying: false });
    });
    report.cities.push(r);
    console.log("CITY", id, JSON.stringify(r));
  }

  // ---- 2) 路线页背景音乐：大同云冈(track 1)，生产 togglePlay/toggleMusic ----
  await mp.reLaunch("/pages/route/index?route=yungang");
  await sleep(3200);
  const m0 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    p._qaMusErrs = [];
    p._qaNarErrs = [];
    p._qaMusCanplay = false;
    p.music.onError((res) => { try { p._qaMusErrs.push(JSON.parse(JSON.stringify(res))); } catch (e) {} });
    p.music.onCanplay(() => { p._qaMusCanplay = true; });
    p.narration.onError((res) => { try { p._qaNarErrs.push(JSON.parse(JSON.stringify(res))); } catch (e) {} });
    // 静默：在后续生产 play 之前把两个上下文音量归零
    p.music.volume = 0;
    p.narration.volume = 0;
    return {
      detailStatus: p.data.detailStatus,
      musicSrc: p.music.src,
      musicLoop: p.music.loop,
      musicPaused: p.music.paused,
      musicOn: p.data.musicOn,
      playing: p.data.playing
    };
  });
  report.music.initial = m0;
  console.log("MUSIC-INIT", JSON.stringify(m0));

  await mp.evaluate(function () { getCurrentPages().pop().togglePlay(); });
  await sleep(3500);
  const m1 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return {
      playing: p.data.playing,
      narPaused: p.narration.paused, narTime: p.narration.currentTime, narSrc: p.narration.src,
      musicPaused: p.music.paused, musicTime: p.music.currentTime, musicVolume: p.music.volume,
      musicCanplay: p._qaMusCanplay, musErrs: p._qaMusErrs, narErrs: p._qaNarErrs
    };
  });
  report.music.playing = m1;
  console.log("MUSIC-PLAYING", JSON.stringify(m1));

  await mp.evaluate(function () { getCurrentPages().pop().toggleMusic(); }); // off
  await sleep(900);
  const m2 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { musicOn: p.data.musicOn, musicPaused: p.music.paused, playing: p.data.playing };
  });
  report.music.toggleOff = m2;
  console.log("MUSIC-OFF", JSON.stringify(m2));

  await mp.evaluate(function () { getCurrentPages().pop().toggleMusic(); }); // on
  await sleep(1200);
  const m3 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    return { musicOn: p.data.musicOn, musicPaused: p.music.paused, musicTime: p.music.currentTime, playing: p.data.playing };
  });
  report.music.toggleOn = m3;
  console.log("MUSIC-ON", JSON.stringify(m3));

  await mp.evaluate(function () { getCurrentPages().pop().togglePlay(); }); // pause narration
  await sleep(900);
  const m4 = await mp.evaluate(function () {
    const p = getCurrentPages().pop();
    const r = { playing: p.data.playing, musicPaused: p.music.paused, narPaused: p.narration.paused };
    try { p.narration.stop(); } catch (e) {}
    try { p.music.pause(); } catch (e) {}
    p.setData({ playing: false });
    return r;
  });
  report.music.paused = m4;
  console.log("MUSIC-PAUSE", JSON.stringify(m4));

  fs.writeFileSync(path.join(__dirname, "sim-city-intro-music-probe-20260915-report.json"), JSON.stringify(report, null, 1));
  mp.disconnect();
  process.exit(0);
})().catch((e) => {
  console.error("FATAL", e && e.message);
  try { fs.writeFileSync(path.join(__dirname, "sim-city-intro-music-probe-20260915-report.json"), JSON.stringify(report, null, 1)); } catch (e2) {}
  process.exit(2);
});
