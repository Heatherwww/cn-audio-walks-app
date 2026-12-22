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
  assert.equal(first.music.running, false);
  first.onUnload();
  events.Ended();
  assert.match(audio.src, /stop-02.mp3$/);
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

test("all schematic stops have named, tappable illustrations at phone widths", () => {
  const { open } = setup();
  const ids = [];
  for (const route of store.routes) {
    const detail = require("../../../../miniprogram-data/" + route.id + ".json");
    if (!detail.layout.schematic) continue;
    ids.push(route.id);
    const page = open(route.id);
    page.data.detail = detail;
    const labels = new Set();
    const ctx = new Proxy({
      createLinearGradient: () => ({ addColorStop() {} }),
      fillText: t => labels.add(t)
    }, { get: (obj, k) => obj[k] ?? (() => {}) });
    for (const width of [280, 320, 390]) {
      Object.assign(page, { canvasCtx: ctx, canvasDpr: 2, canvasCssWidth: width, canvasCssHeight: 230 });
      page.renderMapCanvas();
      assert.equal(page.stopPoints.length, route.stops.length);
      page.stopPoints.forEach(({x, y, type}, i) => {
        assert.ok(type && labels.has(detail.layout.labels[i]), route.id);
        let selected;
        page.selectStopAndPlay = index => { selected = index; };
        for (const dy of [0, i % 2 ? 55 : -55]) {
          selected = null;
          page.onMapTap({ touches: [], detail: { x, y: y + dy } });
          assert.equal(selected, i, route.id);
        }
      });
    }
    page.onUnload();
  }
  assert.equal(ids.length, 17);
  assert.equal(store.routes.filter(r => r.cityId === "zhangye" && ids.includes(r.id)).length, 6);
});
