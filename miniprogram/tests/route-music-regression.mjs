import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

// 2026-09-15 regression: 路线页背景音乐（pages/route/index 的 this.music）。
// 覆盖：进入页面不自动出声；随讲解播停；开关偏好持久化；失败轮换镜像并露出
// 失败态（不静默消失、绝不影响讲解）；退后台停音乐、回前台按播放态恢复。

const file = path.resolve("miniprogram/miniprogram/pages/route/index.js");
const source = fs.readFileSync(file, "utf8");

const route = {
  id: "yungang", title: "云冈", cityId: "datong",
  stops: [
    { title: "第1站", duration: "6:17", xy: [1, 1] },
    { title: "第2站", duration: "1:40", xy: [2, 2] }
  ],
  audio: {
    intro: { src: "audio-assets/yungang/intro.mp3", durationSeconds: 66 },
    stops: {
      "0": { src: "audio-assets/yungang/stop-01.mp3", durationSeconds: 377 },
      "1": { src: "audio-assets/yungang/stop-02.mp3", durationSeconds: 100 }
    }
  }
};

function makeCtx() {
  return {
    src: "",
    loop: false,
    volume: 1,
    playCalls: 0,
    pauseCalls: 0,
    play() { this.playCalls += 1; },
    pause() { this.pauseCalls += 1; },
    stop() {},
    destroy() {},
    seek() {},
    onTimeUpdate(fn) { this._onTimeUpdate = fn; },
    onEnded(fn) { this._onEnded = fn; },
    onError(fn) { this._onError = fn; },
    onCanplay(fn) { this._onCanplay = fn; }
  };
}

function loadPage({ storedMusicOn } = {}) {
  let pageDefinition;
  const app = {
    globalData: { cdnBases: ["a/", "b/", "c/"], cdnIndex: 0 },
    cdnUrl: (v) => app.globalData.cdnBases[app.globalData.cdnIndex] + v,
    rotateCdn() {
      if (app.globalData.cdnIndex >= app.globalData.cdnBases.length - 1) return false;
      app.globalData.cdnIndex += 1;
      return true;
    }
  };
  const narration = makeCtx();
  const music = makeCtx();
  const storage = {};
  if (storedMusicOn !== undefined) storage.musicOn = storedMusicOn;
  const contexts = [];
  const wx = {
    createInnerAudioContext: () => {
      const ctx = contexts.length === 0 ? narration : music;
      contexts.push(ctx);
      return ctx;
    },
    createSelectorQuery: () => ({ select: () => ({ fields: () => ({ exec: () => {} }) }) }),
    setNavigationBarTitle() {},
    showToast() {},
    getStorageSync: (k) => (k in storage ? storage[k] : ""),
    setStorageSync: (k, v) => { storage[k] = v; },
    request: (options) => options.success({ statusCode: 200, data: { stops: [{ segments: [] }, { segments: [] }], intro: [] } })
  };
  const context = vm.createContext({
    require: (name) => (name.includes("routes.js") ? { routes: [route], cities: [{ id: "datong", ambientTrack: 1 }] } : {}),
    getApp: () => app,
    wx,
    Page: (definition) => { pageDefinition = definition; },
    setTimeout,
    clearTimeout,
    console
  });
  vm.runInContext(source, context, { filename: file });
  const page = { ...pageDefinition, data: { ...pageDefinition.data } };
  page.setData = (next) => Object.assign(page.data, next);
  page.drawMap = () => {};
  page.renderMapCanvas = () => {};
  page.onLoad({ route: "yungang" });
  return { page, app, narration, music, storage };
}

// 1. 进入页面不自动出声：onLoad 后 music.play 从未被调用
{
  const { page, music } = loadPage();
  assert.equal(music.playCalls, 0, "no autoplay on page entry");
  assert.equal(music.src, "a/audio-assets/ambient/1.mp3", "music src uses the city ambient track on the first mirror");
  assert.equal(music.loop, true, "music loops");
  assert.equal(music.volume, 0.12, "music stays under narration at 0.12");
  assert.equal(page.data.musicOn, true, "music defaults on");
  assert.equal(page.data.musicError, "", "no error state initially");
}

// 2. 音乐随讲解开始/暂停
{
  const { page, narration, music } = loadPage();
  page.playAsset(route.audio.stops["0"], "stop");
  assert.equal(music.playCalls, 1, "music starts with narration");
  page.togglePlay(); // pause
  assert.equal(music.pauseCalls, 1, "music pauses with narration");
  page.togglePlay(); // resume
  assert.equal(music.playCalls, 2, "music resumes with narration");
}

// 3. 开关偏好持久化：关掉后写存储，下次 onLoad 读出关
{
  const { page, storage, music } = loadPage();
  page.playAsset(route.audio.stops["0"], "stop");
  page.toggleMusic();
  assert.equal(page.data.musicOn, false, "toggle turns music off");
  assert.equal(storage.musicOn, false, "preference persisted to storage");
  assert.equal(music.pauseCalls, 1, "turning off pauses the music immediately");
  const fresh = loadPage({ storedMusicOn: false });
  assert.equal(fresh.page.data.musicOn, false, "next page load keeps the off preference");
  fresh.page.playAsset(route.audio.stops["0"], "stop");
  assert.equal(fresh.music.playCalls, 0, "music stays off while narration plays");
  fresh.page.toggleMusic();
  assert.equal(fresh.storage.musicOn, true, "re-enabling persists on");
}

// 4. 音乐加载失败：轮换镜像重试同一文件；播放中的讲解不受任何影响
{
  const { page, app, narration, music } = loadPage();
  page.playAsset(route.audio.stops["0"], "stop");
  const narrPlays = narration.playCalls;
  music._onError({ errCode: 10002 });
  assert.equal(app.globalData.cdnIndex, 1, "music error rotates to the next mirror");
  assert.equal(music.src, "b/audio-assets/ambient/1.mp3", "music retry keeps the same track file");
  assert.equal(music.playCalls, 2, "rotated music keeps playing");
  assert.equal(narration.playCalls, narrPlays, "narration untouched by music failure");
  assert.equal(page.data.musicError, "", "rotation silent while fallback exists");
}

// 5. 全部镜像耗尽：设置面板露出失败态，讲解继续，syncMusic 不再反复 play 死源
{
  const { page, narration, music } = loadPage();
  page.playAsset(route.audio.stops["0"], "stop");
  music._onError({});
  music._onError({});
  music._onError({ errCode: 10002 });
  assert.equal(page.data.musicError.includes("背景音加载失败"), true, "failure surfaces in the settings panel");
  assert.equal(page.musicFailed, true, "page marks music as failed");
  assert.equal(page.data.playing, true, "narration keeps playing through music failure");
  const plays = music.playCalls;
  page.syncMusic();
  assert.equal(music.playCalls, plays, "failed source is not re-played on every sync");
}

// 6. 重开开关 = 从首个镜像重试并清失败态
{
  const { page, app, music } = loadPage();
  page.playAsset(route.audio.stops["0"], "stop");
  music._onError({});
  music._onError({});
  music._onError({});
  assert.equal(app.globalData.cdnIndex, 2, "stuck on the last mirror");
  page.toggleMusic(); // off
  page.toggleMusic(); // on again
  assert.equal(app.globalData.cdnIndex, 0, "re-enabling sweeps mirrors from the top");
  assert.equal(music.src, "a/audio-assets/ambient/1.mp3", "retry reloads the track on the first mirror");
  assert.equal(page.data.musicError, "", "retry clears the failure notice");
  assert.equal(music.playCalls > 0, true, "music plays after retry");
}

// 7. 换源成功 canplay 清失败态
{
  const { page, music } = loadPage();
  page.setData({ musicError: "背景音加载失败" });
  page.musicFailed = true;
  music._onCanplay();
  assert.equal(page.data.musicError, "", "canplay clears the failure notice");
  assert.equal(page.musicFailed, false, "music recovered");
}

// 8. 退后台停音乐、回前台按播放态恢复；讲解不被 onHide 碰
{
  const { page, narration, music } = loadPage();
  page.playAsset(route.audio.stops["0"], "stop");
  const narrPauses = narration.pauseCalls;
  page.onHide();
  assert.equal(music.pauseCalls, 1, "backgrounding pauses the music");
  assert.equal(narration.pauseCalls, narrPauses, "narration is not paused by onHide");
  page.onShow();
  assert.equal(music.playCalls, 2, "returning to foreground resumes music while narrating");
  page.togglePlay(); // pause narration
  const musicPlays = music.playCalls;
  page.onHide();
  page.onShow();
  assert.equal(music.playCalls, musicPlays, "paused narration means no music resume");
}

console.log("route-music-regression: ok");
