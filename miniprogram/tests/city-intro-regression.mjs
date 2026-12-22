import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

// 2026-09-15 regression: 城市开场（pages/routes/index）加载失败态与可恢复行为。
// 历史 bug：一次完整轮换失败后 cdnIndex 停在最后一个（已失败的）镜像上，之后的
// 每次点击都在同一死镜像上立即失败，用户无任何恢复路径（手机上表现为「一直报错」）。

const file = path.resolve("miniprogram/miniprogram/pages/routes/index.js");
const source = fs.readFileSync(file, "utf8");

const cities = [
  { id: "datong", name: "大同" },
  { id: "beijing", name: "北京" }
];
const routes = [{ id: "yungang", cityId: "datong", title: "云冈", stops: [] }];

function loadPage(query) {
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
  const introAudio = {
    src: "",
    paused: true,
    playCalls: 0,
    pauseCalls: 0,
    play() { this.playCalls += 1; this.paused = false; },
    pause() { this.pauseCalls += 1; this.paused = true; },
    destroy() {},
    onEnded(fn) { this._onEnded = fn; },
    onError(fn) { this._onError = fn; },
    onCanplay(fn) { this._onCanplay = fn; }
  };
  const guide = { paused: false, pause() { this.paused = true; } };
  const wx = {
    getBackgroundAudioManager: () => guide,
    createInnerAudioContext: () => introAudio,
    setNavigationBarTitle() {},
    showToast() {},
    navigateTo() {}
  };
  const context = vm.createContext({
    require: (name) => (name.includes("routes.js") ? { routes, cities } : {}),
    getApp: () => app,
    wx,
    Page: (definition) => { pageDefinition = definition; },
    console
  });
  vm.runInContext(source, context, { filename: file });
  const page = { ...pageDefinition, data: { ...pageDefinition.data } };
  page.setData = (next) => Object.assign(page.data, next);
  page.onLoad(query || { city: "datong" });
  return { page, app, introAudio, guide };
}

// 1. 正常路径：点击播放首镜像上的分城市文件
{
  const { page, introAudio } = loadPage();
  page.toggleCityIntro();
  assert.equal(introAudio.src, "a/audio-assets/cities/datong.mp3", "city intro uses the per-city file");
  assert.equal(page.data.introPlaying, true, "playing state shows");
  assert.equal(page.data.introError, "", "no error state on first try");
}

// 2. 加载中失败：轮换镜像、重试同一文件，轮换过程对用户透明
{
  const { page, app, introAudio } = loadPage();
  page.toggleCityIntro();
  introAudio._onError({ errCode: 10002, errMsg: "network error" });
  assert.equal(app.globalData.cdnIndex, 1, "error rotates to the next mirror");
  assert.equal(introAudio.src, "b/audio-assets/cities/datong.mp3", "retry keeps the same file on the next mirror");
  assert.equal(introAudio.playCalls, 2, "rotated source keeps playing for the waiting user");
  assert.equal(page.data.introError, "", "rotation stays silent while a fallback exists");
}

// 3. 全部镜像耗尽：失败态可见且带定位信息（镜像 host + 平台错误码），不只一闪而过的 toast
{
  const { page, introAudio } = loadPage();
  page.toggleCityIntro();
  introAudio._onError({ errCode: 10002 });
  introAudio._onError({ errCode: 10002 });
  introAudio._onError({ errCode: 10002, errMsg: "network error" });
  assert.equal(page.data.introPlaying, false, "exhausted retries stop the playing state");
  assert.ok(page.data.introError.includes("城市开场加载失败"), "failure surfaces a visible message");
  assert.ok(page.data.introError.includes("：c"), "message names the last tried mirror host");
  assert.ok(page.data.introError.includes("10002"), "message keeps the platform error code");
}

// 4. 可恢复：失败后再次点击从头扫全部镜像，而不是卡在死镜像上
{
  const { page, app, introAudio } = loadPage();
  page.toggleCityIntro();
  introAudio._onError({});
  introAudio._onError({});
  introAudio._onError({});
  assert.equal(app.globalData.cdnIndex, 2, "stuck on the last mirror after exhaustion");
  page.toggleCityIntro();
  assert.equal(app.globalData.cdnIndex, 0, "manual retry restarts the mirror sweep from the top");
  assert.equal(introAudio.src, "a/audio-assets/cities/datong.mp3", "retry reloads the file on the first mirror");
  assert.equal(page.data.introError, "", "retry clears the error state");
  assert.equal(page.data.introPlaying, true, "retry plays again");
}

// 5. 换源成功后 canplay 清掉残留失败态
{
  const { page, introAudio } = loadPage();
  page.setData({ introError: "城市开场加载失败：x" });
  introAudio._onCanplay();
  assert.equal(page.data.introError, "", "canplay clears the error state");
}

// 6. 播放中再点 = 暂停
{
  const { page, introAudio } = loadPage();
  page.toggleCityIntro();
  page.toggleCityIntro();
  assert.equal(introAudio.pauseCalls, 1, "second tap pauses");
  assert.equal(page.data.introPlaying, false, "paused state shows");
}

console.log("city-intro-regression: ok");

// Navigating back leaves the route running until the user starts city audio.
{
  const { page, guide } = loadPage();
  assert.equal(guide.paused, false);
  page.toggleCityIntro();
  assert.equal(guide.paused, true);
}
