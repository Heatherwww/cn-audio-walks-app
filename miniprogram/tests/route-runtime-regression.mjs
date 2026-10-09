import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const file = path.resolve("miniprogram/miniprogram/pages/route/index.js");
const source = fs.readFileSync(file, "utf8");
const fullDetail = JSON.parse(fs.readFileSync(path.resolve("miniprogram-data/yungang.json"), "utf8"));
const allChapters = [
  ...fullDetail.intro,
  ...fullDetail.stops.flatMap((stop) => stop.segments)
];
const fullManifest = JSON.parse(fs.readFileSync(path.resolve("audio-assets/yungang/20260914-full-v02/manifest.json"), "utf8"));
const manifestChapters = fullManifest.assets.flatMap((asset) => asset.chapters);
assert.equal(allChapters.length, 28, "full guide exposes 28 chapters");
assert.equal(new Set(allChapters.map((chapter) => chapter.title)).size, 28, "full guide chapter titles are unique");
assert.equal(allChapters[0].seconds, 0, "intro chapter starts at 0 seconds");
assert.deepEqual(allChapters.map((chapter) => chapter.seconds), manifestChapters.map((chapter) => chapter.startSec), "chapter offsets match ffprobe manifest");
for (let i = 1; i < allChapters.length; i += 1) {
  assert.ok(allChapters[i].seconds >= 0, "chapter start seconds are non-negative");
}
let pageDefinition;
const app = {
  globalData: { cdnBases: ["a/", "b/", "c/"], cdnIndex: 0 },
  cdnUrl: (value) => app.globalData.cdnBases[app.globalData.cdnIndex] + value,
  rotateCdn() {
    if (app.globalData.cdnIndex >= app.globalData.cdnBases.length - 1) return false;
    app.globalData.cdnIndex += 1;
    return true;
  }
};
const audio = {
  src: "",
  currentTime: 0,
  stop() {}, pause() {}, play() {}, destroy() {}, seek(seconds) { this.currentTime = seconds; this.lastSeek = seconds; },
  onTimeUpdate() {}, onEnded() {}, onError() {}, onCanplay() {}
};
const route = {
  id: "yungang", title: "云冈", cityId: "datong", stops: [{ title: "第1站", duration: "2:10", xy: [1, 1] }],
  audio: { intro: { src: "audio-assets/yungang/intro.mp3", durationSeconds: 66 }, stops: { "0": { src: "audio-assets/yungang/stop-01.mp3", durationSeconds: 377 } } }
};
const wx = {
  createInnerAudioContext: () => ({ ...audio }),
  createSelectorQuery: () => ({ select: () => ({ fields: () => ({ exec: () => {} }) }) }),
  setNavigationBarTitle() {},
  showToast() {},
  request() {}
};
const context = vm.createContext({
  require: (name) => name.includes("routes.js") ? { routes: [route], cities: [{ id: "datong", ambientTrack: 1 }] } : {},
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
page.narration = { ...audio };
page.music = { play() {}, pause() {} };
page.onLoad({ route: "yungang" });
assert.equal(page.data.route.stops[0].duration, "6:17", "stop card uses manifest duration");
assert.equal(page.data.route.audioMinutes, 7, "route audio summary uses manifest durations");
assert.equal(page.data.introDurationLabel, "约 1:06", "intro duration uses manifest duration");

wx.request = (options) => options.success({ statusCode: 200, data: { stops: [{ segments: [{ minute: 1.5, durationSec: 84.696 }] }], intro: [{ minute: 0.25 }] } });
page.loadDetail("yungang", 0);
assert.equal(page.data.detail.stops[0].segments[0].timeLabel, "1:30", "float chapter offsets get a readable time label");
assert.equal(page.data.detail.stops[0].segments[0].durationLabel, "1:24", "chapter list shows the measured chapter duration");
assert.equal(page.data.detail.intro[0].timeLabel, "0:15", "intro chapters get the same readable time label");

page.data = { ...page.data, detailStatus: "retrying" };
app.globalData.cdnIndex = 2;
page.retryDetailRequest("yungang", 2, "network");
assert.equal(page.data.detailStatus, "error", "all CDN attempts reach a visible error state");

// audio CDN rotation: error rotates host, exhausts, then surfaces audioError
page.data = { ...page.data, playing: true };
page.currentPath = "audio-assets/yungang/stop-01.mp3";
page.audioCdnAttempt = 0;
app.globalData.cdnIndex = 0;
page.onNarrationError({ errCode: 10001 });
assert.equal(app.globalData.cdnIndex, 1, "audio error rotates to the next CDN host");
assert.equal(page.narration.src, "b/audio-assets/yungang/stop-01.mp3", "audio retry keeps the same file on the next host");
page.audioCdnAttempt = 2;
app.globalData.cdnIndex = 2;
page.onNarrationError({ errCode: 10001 });
assert.equal(page.data.playing, false, "exhausted audio retries stop playback");
assert.ok(page.data.audioError.length > 0, "exhausted audio retries surface a visible audioError");

// settings panel toggles independently of playback
assert.equal(page.data.settingsOpen, false, "playback settings start collapsed");
page.toggleSettings();
assert.equal(page.data.settingsOpen, true, "settings panel opens");

page.data = { ...page.data, durationSec: 377, playing: false };
page.narration.src = "audio-assets/yungang/stop-01.mp3";
page.onSeek({ detail: { value: 120 } });
assert.equal(page.narration.lastSeek, 120, "paused player can seek");

page.data = { ...page.data, playing: false, playingMode: "stop", stopIndex: 0 };
page.seekToSegment({ currentTarget: { dataset: { minute: "3" } } });
assert.equal(page.pendingSeekSec, 180, "chapter seek waits for the newly selected audio source");
page.onNarrationCanplay();
assert.equal(page.narration.lastSeek, 180, "chapter seek is applied after audio becomes playable");

// ---- 2026-09-09 bugfix regression: pause/resume and nextStop state ----
page.renderMapCanvas = () => {};
const liveRoute = page.data.route;
liveRoute.stops.push({ title: "第2站", duration: "1:40", xy: [2, 2] });
liveRoute.audio.stops["1"] = { src: "audio-assets/yungang/stop-02.mp3", durationSeconds: 100 };

let narrStopCalls = 0;
let narrPlayCalls = 0;
page.needRestart = false;
page.pausedAssetPath = null;
page.setData({ playingMode: "stop", stopIndex: 0, tourMode: false, durationSec: 377 });
page.playAsset(liveRoute.audio.stops["0"], "stop");
page.narration.stop = () => { narrStopCalls++; };
page.narration.play = () => { narrPlayCalls++; };

// pause at 42s then resume: same asset continues, no restart, progress kept
page.setData({ progressSec: 42, progressLabel: "0:42" });
page.narration.currentTime = 42;
page.togglePlay();
assert.equal(page.data.playing, false, "togglePlay pauses");
page.togglePlay();
assert.equal(narrStopCalls, 0, "resume must not stop/reload the paused asset");
assert.equal(narrPlayCalls, 1, "resume replays the same audio context");
assert.equal(page.data.progressSec, 42, "resume keeps the paused progress");
assert.equal(page.data.playing, true, "resume restores playing state");

// paused slider seek survives resume
page.togglePlay();
page.onSeek({ detail: { value: 120 } });
assert.equal(page.narration.lastSeek, 120, "paused slider seek applies");
page.togglePlay();
assert.equal(narrStopCalls, 0, "resume after paused seek still does not reload");
assert.equal(page.data.progressSec, 120, "paused seek position survives resume");

// non-tour nextStop: stops old narration, clears source, shows next duration
page.setData({ playing: true, tourMode: false, stopIndex: 0, progressSec: 30 });
page.currentPath = liveRoute.audio.stops["0"].src;
page.pendingSeekSec = 12;
page.nextStop();
assert.equal(page.data.stopIndex, 1, "nextStop advances the index");
assert.equal(narrStopCalls, 1, "non-tour nextStop stops the old narration");
assert.equal(page.currentPath, null, "non-tour nextStop clears the old source binding");
assert.equal(page.pendingSeekSec, null, "non-tour nextStop clears pending seek");
assert.equal(page.data.playing, false, "non-tour nextStop does not auto-play");
assert.equal(page.data.progressSec, 0, "non-tour nextStop resets progress");
assert.equal(page.data.durationSec, 100, "dock shows the next stop duration");
assert.equal(page.data.durationLabel, "1:40", "dock duration label updates");

// next play uses the newly selected asset
page.togglePlay();
assert.equal(page.data.playing, true, "play after nextStop starts playback");
assert.equal(page.currentPath, "audio-assets/yungang/stop-02.mp3", "next play uses the next asset");

// tour mode nextStop auto-plays the next asset
page.setData({ tourMode: true, playing: true, stopIndex: 0 });
page.currentPath = liveRoute.audio.stops["0"].src;
page.nextStop();
assert.equal(page.data.stopIndex, 1, "tour nextStop advances");
assert.equal(page.currentPath, "audio-assets/yungang/stop-02.mp3", "tour nextStop auto-plays the next asset");
assert.equal(page.data.playing, true, "tour nextStop keeps playing");

// ended replay starts from 0
page.setData({ tourMode: false, playing: false, playingMode: "stop", stopIndex: 0 });
page.currentPath = liveRoute.audio.stops["0"].src;
page.pausedAssetPath = liveRoute.audio.stops["0"].src;
page.onEnded();
assert.equal(page.needRestart, true, "ended marks the asset for restart");
page.togglePlay();
assert.equal(page.data.progressSec, 0, "replay after ended starts at 0");

// intro ended: non-tour parks playback; tour auto-plays the current stop
page.setData({ playingMode: "intro", tourMode: false, introSelected: true, playing: false });
page.onEnded();
assert.equal(page.data.introSelected, false, "intro ended clears intro selection");
assert.equal(page.data.playing, false, "intro ended outside tour mode stops");
page.setData({ playingMode: "intro", tourMode: true, stopIndex: 0, playing: true });
page.onEnded();
assert.equal(page.data.playingMode, "stop", "intro ended in tour mode switches to stop playback");
assert.equal(page.currentPath, liveRoute.audio.stops["0"].src, "intro ended in tour mode auto-plays the current stop");

// final stop completion is coherent
page.setData({ tourMode: true, playing: true, stopIndex: liveRoute.stops.length - 1 });
page.nextStop();
assert.equal(page.data.tourCompleted, true, "last-stop nextStop completes the tour");
assert.equal(page.data.playing, false, "tour completion stops playback");
assert.equal(page.currentPath, null, "tour completion clears the source binding");

// map station selection still starts playing immediately
page.setData({ tourMode: false, playing: false, stopIndex: 1 });
page.selectStopAndPlay(0);
assert.equal(page.data.playing, true, "map station selection starts playing");
assert.equal(page.currentPath, liveRoute.audio.stops["0"].src, "map station selection plays the selected asset");

console.log("route-runtime-regression: ok");

// ---- 2026-09-11 display-layer regression: chapter rows, seek, header meta ----
wx.request = (options) => options.success({ statusCode: 200, data: JSON.parse(JSON.stringify(fullDetail)) });
page.loadDetail("yungang", 0);
assert.equal(page.data.detailStatus, "ready", "real detail reloads for display tests");

// display titles drop editorial numbering; data titles keep the stable form
const loadedChapters = [...page.data.detail.intro, ...page.data.detail.stops.flatMap((s) => s.segments)];
const rawChapters = [...fullDetail.intro, ...fullDetail.stops.flatMap((s) => s.segments)];
loadedChapters.forEach((chapter, i) => {
  assert.ok(!/^\s*\d+(?:\.\d+)*[\s.、-]/.test(chapter.displayTitle), `display title has no numeric prefix: ${chapter.displayTitle}`);
  assert.equal(chapter.title, rawChapters[i].title, "stable chapter title is untouched");
  if (/^\s*\d+(?:\.\d+)*/.test(rawChapters[i].title)) {
    assert.notEqual(chapter.displayTitle, chapter.title, "prefixed titles get a stripped display form");
  }
});

// chapter seek lands on the exact offset for every chapter of stop 1
const stop0Segments = page.data.detail.stops[0].segments;
page.setData({ playingMode: "stop", stopIndex: 0, introSelected: false, durationSec: 377 });
for (const chapter of stop0Segments) {
  page.setData({ playing: true });
  page.narration.src = "audio-assets/yungang/stop-01.mp3";
  page.narration.lastSeek = null;
  page.seekToSegment({ currentTarget: { dataset: { seconds: chapter.seconds } } });
  assert.equal(page.narration.lastSeek, chapter.seconds, `seek lands exactly on ${chapter.timeLabel}`);
  assert.equal(page.pendingSeekSec, chapter.seconds, "seek is re-applied if the source was still loading");
}
// chapter tap while not playing defers until canplay, then lands exactly
for (const chapter of stop0Segments) {
  page.setData({ playing: false });
  page.narration.lastSeek = null;
  page.seekToSegment({ currentTarget: { dataset: { seconds: chapter.seconds } } });
  page.onNarrationCanplay();
  assert.equal(page.narration.lastSeek, chapter.seconds, `deferred seek lands exactly on ${chapter.timeLabel}`);
}

// current-chapter highlight follows the actually-loaded asset + playback time
page.setData({ playingMode: "stop", stopIndex: 0, introSelected: false, playing: true, durationSec: 377 });
page.currentPath = liveRoute.audio.stops["0"].src;
const mid = (i) => (stop0Segments[i].seconds + (stop0Segments[i + 1] ? stop0Segments[i + 1].seconds : 377)) / 2;
for (let i = 0; i < stop0Segments.length; i += 1) {
  page.setProgress(mid(i));
  assert.equal(page.data.activeChapterSec, stop0Segments[i].seconds, `highlight matches chapter at ${stop0Segments[i].timeLabel}`);
}
page.setData({ introSelected: true });
page.updateActiveChapter();
assert.equal(page.data.activeChapterSec, null, "no chapter highlight while the intro asset is selected");
page.setData({ introSelected: false });
page.currentPath = "audio-assets/yungang/stop-02.mp3";
page.updateActiveChapter();
assert.equal(page.data.activeChapterSec, null, "no highlight when the loaded source is another stop's asset");

// header metadata: compact groups, no distance, 分钟 never wraps
const wxml = fs.readFileSync(path.resolve("miniprogram/miniprogram/pages/route/index.wxml"), "utf8");
const wxss = fs.readFileSync(path.resolve("miniprogram/miniprogram/pages/route/index.wxss"), "utf8");
const heroBlock = wxml.slice(wxml.indexOf("route-hero"), wxml.indexOf("map-hint"));
assert.ok(!heroBlock.includes("route.distance"), "header drops the unverified-precise distance");
assert.ok(heroBlock.includes("route-meta-item"), "header uses compact metadata groups");
assert.ok(/route-meta-item[^}]*white-space:\s*nowrap/s.test(wxss), "metadata groups never wrap 分钟");
assert.ok(/\.chapter-item\s*\{[^}]*min-height:\s*88rpx/s.test(wxss), "chapter rows keep a 44px touch target");
assert.ok(wxml.includes("chapter.displayTitle || chapter.title"), "chapter rows render the stripped display title");
assert.ok(wxml.includes("chapter-item-active"), "chapter rows support the active-chapter highlight");

console.log("route-display-regression: ok");
