import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

// 2026-09-14 regression: narration source-readiness state machine.
// The audio mock models the real platform behaviour: seek() issued before the
// source is playable is silently dropped, so the page must retain the target
// and apply it from onNarrationCanplay — exactly once.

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

function loadPage() {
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
  const narration = {
    src: "",
    currentTime: 0,
    ready: false, // platform gate: seek() before playable is ignored
    seekCalls: [],
    stopCalls: 0,
    playCalls: 0,
    stop() { this.stopCalls += 1; },
    pause() {},
    play() { this.playCalls += 1; },
    destroy() {},
    seek(seconds) { this.seekCalls.push(seconds); if (this.ready) this.currentTime = seconds; },
    onTimeUpdate() {}, onEnded() {}, onError() {}, onCanplay() {}
  };
  const wx = {
    createInnerAudioContext: () => narration,
    createSelectorQuery: () => ({ select: () => ({ fields: () => ({ exec: () => {} }) }) }),
    setNavigationBarTitle() {},
    showToast() {},
    request: (options) => options.success({ statusCode: 200, data: { stops: [{ segments: [] }], intro: [] } })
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
  page.renderMapCanvas = () => {};
  page.music = { play() {}, pause() {} };
  page.onLoad({ route: "yungang" });
  page.narration = narration;
  return { page, narration, app };
}

const tap = (seconds) => ({ currentTarget: { dataset: { seconds } } });

// 1. chapter click while the new source is still loading: the seek target is
// retained and applied exactly when canplay fires
{
  const { page, narration } = loadPage();
  page.setData({ playingMode: "stop", stopIndex: 0, playing: false });
  page.playAsset(route.audio.stops["0"], "stop");
  page.seekToSegment(tap(90));
  assert.equal(narration.currentTime, 0, "pre-canplay seek is dropped by the platform");
  assert.equal(page.pendingSeekSec, 90, "loading chapter click retains the target");
  narration.ready = true;
  page.onNarrationCanplay();
  assert.equal(narration.currentTime, 90, "pending chapter target applies at canplay");
  assert.equal(page.pendingSeekSec, null, "pending target is consumed once applied");
  assert.equal(page.data.progressSec, 90, "progress follows the applied chapter target");
}

// 2. rapid repeated chapter selection while loading: only the last target applies
{
  const { page, narration } = loadPage();
  page.setData({ playingMode: "stop", stopIndex: 0, playing: false });
  page.playAsset(route.audio.stops["0"], "stop");
  page.seekToSegment(tap(30));
  page.seekToSegment(tap(75));
  page.seekToSegment(tap(12));
  assert.equal(page.pendingSeekSec, 12, "last chapter click wins while loading");
  narration.ready = true;
  page.onNarrationCanplay();
  assert.equal(narration.currentTime, 12, "only the last target is applied at canplay");
  assert.equal(page.pendingSeekSec, null, "no leftover pending target");
}

// 3. pause, then a chapter of the SAME already-ready source: seeks directly,
// no reload, no dependence on another canplay
{
  const { page, narration } = loadPage();
  page.setData({ playingMode: "stop", stopIndex: 0, playing: false });
  page.playAsset(route.audio.stops["0"], "stop");
  narration.ready = true;
  page.onNarrationCanplay();
  page.togglePlay(); // pause
  assert.equal(page.data.playing, false, "player is paused");
  const stopCalls = narration.stopCalls;
  page.seekToSegment(tap(200));
  assert.equal(narration.stopCalls, stopCalls, "same-source chapter click does not reload the asset");
  assert.equal(narration.currentTime, 200, "ready source seeks directly without waiting for canplay");
  assert.equal(page.pendingSeekSec, null, "ready source leaves no pending target");
  assert.equal(page.data.playing, true, "chapter click resumes playback");
}

// 4. switching to another source while a seek is pending clears the pending
// target; the new source's canplay must not apply the old one
{
  const { page, narration } = loadPage();
  page.setData({ playingMode: "stop", stopIndex: 0, playing: false });
  page.playAsset(route.audio.stops["0"], "stop");
  page.seekToSegment(tap(50));
  assert.equal(page.pendingSeekSec, 50, "target pending on the loading source");
  page.selectStopAndPlay(1);
  assert.equal(page.currentPath, route.audio.stops["1"].src, "source switched to the next stop");
  assert.equal(page.pendingSeekSec, null, "source switch clears the pending target");
  narration.ready = true;
  page.onNarrationCanplay();
  assert.equal(narration.currentTime, 0, "new source's canplay does not apply the old target");
}

// 5. ordinary seek on a ready source, then stale/multiple canplay events:
// playback must not jump backwards
{
  const { page, narration } = loadPage();
  page.setData({ playingMode: "stop", stopIndex: 0, playing: false });
  page.playAsset(route.audio.stops["0"], "stop");
  narration.ready = true;
  page.onNarrationCanplay();
  page.setData({ playing: true, durationSec: 377 });
  page.onSeek({ detail: { value: 300 } });
  assert.equal(narration.currentTime, 300, "ordinary seek applies on a ready source");
  assert.equal(page.pendingSeekSec, null, "ordinary seek leaves no pending target");
  const seekCalls = narration.seekCalls.length;
  page.onNarrationCanplay();
  page.onNarrationCanplay();
  assert.equal(narration.seekCalls.length, seekCalls, "stale canplay triggers no further seek");
  assert.equal(narration.currentTime, 300, "playback position survives repeated canplay");
}

// 6. audio error during load: CDN rotation keeps the pending chapter target
// for the retry; exhausting all hosts clears it
{
  const { page, narration, app } = loadPage();
  page.setData({ playingMode: "stop", stopIndex: 0, playing: false });
  page.playAsset(route.audio.stops["0"], "stop");
  page.seekToSegment(tap(60));
  page.onNarrationError({ errCode: 10001 });
  assert.equal(app.globalData.cdnIndex, 1, "error rotates to the next CDN host");
  assert.equal(page.pendingSeekSec, 60, "pending chapter target survives CDN rotation");
  narration.ready = true;
  page.onNarrationCanplay();
  assert.equal(narration.currentTime, 60, "rotated source applies the pending target");

  app.globalData.cdnIndex = 2;
  page.audioCdnAttempt = 2;
  page.playAsset(route.audio.stops["0"], "stop");
  page.seekToSegment(tap(60));
  assert.equal(page.pendingSeekSec, 60, "target pending again on the reloaded source");
  page.onNarrationError({ errCode: 10001 });
  assert.equal(page.pendingSeekSec, null, "exhausted retries clear the pending target");
  assert.equal(page.data.playing, false, "exhausted retries stop playback");
  assert.ok(page.data.audioError.length > 0, "exhausted retries surface a visible error");
}

console.log("route-source-readiness-regression: ok");
