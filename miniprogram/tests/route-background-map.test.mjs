import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const url = new URL("../miniprogram/pages/route/index.js", import.meta.url);
const require = createRequire(url);
const store = require("../../data/routes.js");

function setup() {
  const events = {};
  const audio = {
    set src(value) {
      assert.ok(this.title);
      this.url = value;
      this.currentTime = this.startTime;
      this.paused = false;
    },
    get src() { return this.url; },
    play() { this.paused = false; events.Play(); },
    pause() { this.paused = true; events.Pause(); },
    stop() { this.paused = true; events.Stop(); },
    seek(t) { this.currentTime = t; }
  };
  for (const name of ["Play","Stop","Pause","TimeUpdate","Canplay","Ended","Error"]) {
    audio["on" + name] = fn => { assert.ok(!events[name]); events[name] = fn; };
  }
  const app = {
    globalData: { cdnBases: ["a/", "b/"], cdnIndex: 0 },
    cdnUrl(path) { return this.globalData.cdnBases[this.globalData.cdnIndex] + path; },
    rotateCdn() { return ++this.globalData.cdnIndex < 2; }
  };
  const wx = {
    getBackgroundAudioManager: () => audio,
    createInnerAudioContext: () => ({
      onError() {}, onCanplay() {}, destroy() {}, play() { this.running = true; }, pause() { this.running = false; }
    }),
    request() {}, setNavigationBarTitle() {}
  };
  let def;
  vm.runInNewContext(readFileSync(url, "utf8"), {
    require, wx, getApp: () => app, Page: p => { def = p; }, setTimeout() {}, clearTimeout() {}
  });
  function open(route = "zhangye-danxia") {
    const page = { ...def, data: { ...def.data }, drawMap() {},
      setData(patch) { assert.ok(!this.unloaded); Object.assign(this.data, patch); } };
    page.onLoad({ route });
    page.onShow();
    return page;
  }
  return { audio, events, open };
}

test("background tour survives hide, unload, system controls and route changes", () => {
  assert.ok(require("../../app.json").requiredBackgroundModes.includes("audio"));
  const { open, audio, events } = setup();
  const first = open();
  first.toggleTour();
  assert.match(audio.src, /intro.mp3$/);
  first.onHide();
  events.Ended();
  assert.match(audio.src, /stop-01.mp3$/);
  assert.equal(first.music, undefined);
  assert.match(audio.src, /mixed\/zhangye-danxia/);
  first.onUnload();
  events.Ended();
  assert.match(audio.src, /mixed\/zhangye-danxia\/stop-02.mp3$/);
  audio.currentTime = 48;
  events.TimeUpdate();
  audio.pause();
  const other = open("pingyao");
  other.onUnload();
  const back = open();
  assert.equal(back.data.stopIndex, 1);
  assert.equal(back.data.progressSec, 48);
  assert.equal(back.data.playing, false);
  audio.play();
  assert.ok(back.data.playing && back.data.tourMode);
  events.Error({});
  assert.equal(audio.startTime, 48);
  assert.match(audio.src, /^b\//);
  back.onUnload();
  const second = open("pingyao");
  second.selectStopAndPlay(0);
  assert.match(audio.src, /pingyao/);
  audio.stop();
  assert.equal(second.data.playing, false);
  assert.equal(second.data.progressSec, 0);
  assert.equal(second.currentPath, null);
});

test("simulated maps have named, tappable stations and terrain or structures at phone widths", () => {
  const { open } = setup();
  const ids = [];
  for (const route of store.routes) {
    const detail = require("../../../../miniprogram-data/" + route.id + ".json");
    if (!detail.layout.schematic) continue;
    ids.push(route.id);
    const page = open(route.id);
    page.data.detail = detail;
    const labels = new Set();
    let features = 0;
    const ctx = new Proxy({
      strokeRect: () => features++,
      closePath: () => features++,
      measureText: t => ({ width: t.length * 12 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      fillText: t => labels.add(t)
    }, { get: (obj, k) => obj[k] ?? (() => {}) });
    for (const width of [280, 320, 390]) {
      Object.assign(page, { canvasCtx: ctx, canvasDpr: 2, canvasCssWidth: width, canvasCssHeight: 230 });
      features = 0;
      labels.clear();
      page.renderMapCanvas();
      assert.ok(features > 3, route.id + " needs a drawn base map");
      assert.equal(page.stopPoints.length, route.stops.length);
      page.stopPoints.forEach(({x, y, caption}, i) => {
        assert.ok(caption && labels.has(detail.layout.labels[i]), route.id);
        assert.ok(caption.x - caption.width / 2 >= 0 && caption.x + caption.width / 2 <= width);
        assert.ok(caption.y >= 7 && caption.y <= 223, route.id);
        for (const other of page.stopPoints.slice(0, i)) {
          const dx = Math.abs(caption.x - other.caption.x);
          const dy = Math.abs(caption.y - other.caption.y);
          assert.ok(dx >= (caption.width + other.caption.width) / 2 || dy >= 14, route.id + " overlapping labels");
        }
        let selected;
        page.selectStopAndPlay = index => { selected = index; };
        for (const point of [{x,y},caption]) {
          selected = null;
          page.onMapTap({ touches: [], detail: point });
          assert.equal(selected, i, route.id);
        }
      });
    }
    page.onUnload();
  }
  assert.equal(ids.length, 17);
  assert.equal(store.routes.filter(r => r.cityId === "zhangye" && ids.includes(r.id)).length, 6);
});

test("switching the music preserves the clock and never starts a paused guide", () => {
  const { open, audio, events } = setup();
  const page = open();
  page.selectStopAndPlay(1);
  assert.match(audio.src, /mixed\/zhangye-danxia/);
  audio.currentTime = 73.25;
  events.TimeUpdate();
  page.toggleMusic();
  assert.equal(audio.startTime, 73.25);
  assert.match(audio.src, /audio-assets\/zhangye-danxia/);
  page.togglePlay();
  page.toggleMusic();
  assert.equal(audio.paused, true);
  assert.match(audio.src, /audio-assets\//);
  page.togglePlay();
  assert.match(audio.src, /mixed\//);
  assert.equal(audio.startTime, 73.25);
  page.onHide();
  events.Error({});
  events.Error({});
  assert.match(audio.src, /^a\/audio-assets\//);
  assert.ok(page.data.musicError);
  assert.equal(page.data.playing, true);
  assert.equal(page.data.stopIndex, 1);
});

test("disabled music stays disabled after leaving the page and advancing the tour", () => {
  const { open, audio, events } = setup();
  const page = open();
  page.toggleMusic();
  page.toggleTour();
  page.onUnload();
  events.Ended();
  assert.match(audio.src, /audio-assets\/zhangye-danxia\/stop-01.mp3/);
  const restored = open();
  assert.equal(restored.data.musicOn, false);
  restored.seekTo(31);
  restored.toggleMusic();
  events.Canplay();
  assert.match(audio.src, /mixed\/zhangye-danxia/);
  assert.equal(audio.currentTime, 31);
  assert.equal(restored.data.tourMode, true);
});

test("starting or replaying a full tour after a later stop always visits stop one", () => {
  const { open, events } = setup();
  const page = open("yongle-murals");
  page.selectStopAndPlay(3);
  page.toggleTour();
  events.Ended();
  assert.equal(page.data.stopIndex, 0);
  for (const stop of page.data.route.stops) events.Ended();
  assert.ok(page.data.tourCompleted);
  page.toggleTour();
  page.onUnload();
  events.Ended();
  assert.equal(open("yongle-murals").data.stopIndex, 0);
});

test("two-point map connectors are dashed even when zoomed, traced legs stay solid", () => {
  const page = setup().open("yongle-murals");
  const detail = { ...require("../../../../miniprogram-data/yongle-murals.json") };
  page.data.detail = detail;
  const [a,b] = detail.layout.features.routeLegs[0];
  detail.layout = { ...detail.layout, features: { routeLegs: [[a,b],[a,[a[0]+1,b[1]],b]] } };
  const lines = [];
  let dash = [];
  const ctx = new Proxy({
    setLineDash(d) { dash = [...d]; },
    stroke() { if (this.strokeStyle === "#a83d31") lines.push(dash); },
    measureText: t => ({ width: t.length * 11 }),
    createLinearGradient: () => ({ addColorStop() {} })
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  Object.assign(page, { canvasCtx: ctx, canvasCssWidth: 375, canvasCssHeight: 230 });
  for (const scale of [1,2]) {
    page.mapView.scale = scale;
    lines.length = 0;
    page.renderMapCanvas();
    assert.ok(lines[0].length);
    assert.deepEqual(lines[1], []);
  }
});
