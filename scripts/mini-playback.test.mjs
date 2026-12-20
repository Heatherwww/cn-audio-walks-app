// G03: 小程序 route 页播放器回归测试。
// 用 vm 加载 miniprogram/miniprogram/pages/route/index.js 真实代码，
// 模拟 wx / Page / getApp / 计时器；不联网、不依赖真实时间。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const PAGE_URL = new URL("../miniprogram/miniprogram/pages/route/index.js", import.meta.url);
const PAGE_CODE = fs.readFileSync(PAGE_URL, "utf8");

// 手工计时器：测试自行触发，与真实时间无关
function makeTimers() {
  let nextId = 1;
  const timers = new Map();
  const cleared = [];
  return {
    setTimeout: (fn, delay) => {
      const id = nextId++;
      timers.set(id, { fn, delay });
      return id;
    },
    clearTimeout: (id) => {
      if (timers.delete(id)) cleared.push(id);
    },
    fire(id) {
      const t = timers.get(id);
      if (!t) return false;
      timers.delete(id);
      t.fn();
      return true;
    },
    pending: () => [...timers.entries()].map(([id, t]) => ({ id, delay: t.delay })),
    cleared
  };
}

function makeAudioContext() {
  const handlers = {};
  return {
    handlers,
    src: "",
    playbackRate: 1,
    currentTime: 0,
    loop: false,
    volume: 1,
    calls: { play: 0, pause: 0, stop: 0, seek: [], destroy: 0 },
    onTimeUpdate(fn) { handlers.timeUpdate = fn; },
    onEnded(fn) { handlers.ended = fn; },
    onError(fn) { handlers.error = fn; },
    onCanplay(fn) { handlers.canplay = fn; },
    play() { this.calls.play += 1; },
    pause() { this.calls.pause += 1; },
    stop() { this.calls.stop += 1; },
    seek(s) { this.calls.seek.push(s); },
    destroy() { this.calls.destroy += 1; }
  };
}

// 合成路线：stop 0 有音频，stop 1 无音频（测缺音频分支）
const STORE = {
  cities: [{ id: "test-city", ambientTrack: 1 }],
  routes: [{
    id: "test-route",
    cityId: "test-city",
    title: "测试路线",
    audioMinutes: 1,
    stops: [
      { title: "第一站", xy: [100, 300] },
      { title: "第二站", xy: [300, 300] }
    ],
    audio: {
      intro: { src: "audio/intro.mp3", durationSeconds: 30 },
      stops: { "0": { src: "audio/stop0.mp3", durationSeconds: 60 } }
    }
  }]
};

function setup() {
  const timers = makeTimers();
  const contexts = [];
  const toasts = [];
  const app = {
    globalData: { cdnIndex: 0, cdnBases: ["https://m0.example/", "https://m1.example/"] },
    cdnUrl(path) { return this.globalData.cdnBases[this.globalData.cdnIndex] + path; },
    rotateCdn() {
      const bases = this.globalData.cdnBases;
      if (this.globalData.cdnIndex + 1 < bases.length) {
        this.globalData.cdnIndex += 1;
        return true;
      }
      return false;
    }
  };
  const wx = {
    setNavigationBarTitle() {},
    getStorageSync() { return undefined; },
    setStorageSync() {},
    showToast(opts) { toasts.push(opts); },
    createInnerAudioContext() {
      const ctx = makeAudioContext();
      contexts.push(ctx);
      return ctx;
    },
    createSelectorQuery() {
      return {
        in() { return this; },
        select() { return this; },
        fields() { return this; },
        exec(cb) { cb([null]); } // 无 canvas 节点：drawMap 直接返回
      };
    },
    request() {} // 详情请求不回调，播放测试不受影响
  };
  let pageConfig = null;
  const sandbox = {
    Page: (config) => { pageConfig = config; },
    getApp: () => app,
    wx,
    require: (p) => {
      if (p === "../../data/routes.js") return STORE;
      throw new Error(`unexpected require: ${p}`);
    },
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout,
    console
  };
  vm.createContext(sandbox);
  vm.runInContext(PAGE_CODE, sandbox, { filename: "miniprogram/pages/route/index.js" });
  assert.ok(pageConfig, "Page config 应被注册");

  const page = { data: JSON.parse(JSON.stringify(pageConfig.data)) };
  page.setData = function setData(patch) { Object.assign(this.data, patch); };
  for (const key of Object.keys(pageConfig)) {
    if (typeof pageConfig[key] === "function") page[key] = pageConfig[key].bind(page);
  }
  page.onLoad({ route: "test-route" });
  const [narration, music] = contexts;
  return { page, narration, music, timers, toasts, app };
}

test("缺音频：停止播放并提示阅读讲解稿", () => {
  const { page, narration } = setup();
  page.selectStopAndPlay(1); // stop 1 无音频资源
  assert.equal(narration.calls.stop, 1, "应调用 narration.stop");
  assert.equal(page.data.playing, false);
  assert.equal(page.data.audioError, "本段暂无音频，请阅读讲解稿");
  assert.equal(page.data.progressSec, 0);
  assert.equal(page.data.progressPct, 0);
});

test("缺音频：tour 模式下停止整线并明示", () => {
  const { page } = setup();
  page.setData({ tourMode: true });
  page.selectStopAndPlay(1);
  assert.equal(page.data.playing, false);
  assert.equal(page.data.tourMode, false, "tour 应被终止而非静默卡住");
  assert.equal(page.data.audioError, "本段暂无音频，整线播放已停止，请阅读讲解稿");
});

test("20 秒无进度超时：先轮换镜像重试，镜像用尽后 toast 报错", () => {
  const { page, narration, timers, toasts, app } = setup();
  page.selectStopAndPlay(0);
  assert.equal(page.data.playing, true);
  assert.equal(narration.src, "https://m0.example/audio/stop0.mp3");
  const first = timers.pending().filter((t) => t.delay === 20000);
  assert.equal(first.length, 1, "应挂起一个 20 秒看门狗");

  // 超时触发：停掉当前源，走 onNarrationError → 轮换到镜像 1 并重挂看门狗
  timers.fire(first[0].id);
  assert.equal(app.globalData.cdnIndex, 1, "应轮换到下一个镜像");
  assert.equal(narration.src, "https://m1.example/audio/stop0.mp3");
  assert.equal(narration.calls.play, 2, "应在新镜像上重新播放");
  assert.equal(page.data.playing, true);
  const second = timers.pending().filter((t) => t.delay === 20000);
  assert.equal(second.length, 1, "重试应重挂 20 秒看门狗");

  // 镜像用尽：停止播放、toast、置 audioError
  timers.fire(second[0].id);
  assert.equal(page.data.playing, false);
  assert.equal(page.data.audioError, "音频加载失败，请点击播放重试");
  assert.ok(toasts.some((t) => String(t.title).includes("音频加载失败")), "应 toast 提示加载失败");
});

test("正常进度：onTick 重置 20 秒看门狗，旧定时器被清除", () => {
  const { page, narration, timers } = setup();
  page.selectStopAndPlay(0);
  const before = timers.pending().filter((t) => t.delay === 20000);
  assert.equal(before.length, 1);

  narration.currentTime = 3;
  narration.handlers.timeUpdate(); // 触发 onTick
  assert.equal(page.data.progressSec, 3);
  assert.ok(timers.cleared.includes(before[0].id), "旧看门狗应被 clearTimeout");
  const after = timers.pending().filter((t) => t.delay === 20000);
  assert.equal(after.length, 1, "应重挂一个新看门狗");
  assert.notEqual(after[0].id, before[0].id);
  assert.equal(timers.fire(before[0].id), false, "被清除的旧定时器不应再触发");

  // 时间没变化时 onTick 早退，不重挂看门狗
  narration.handlers.timeUpdate();
  assert.equal(timers.pending().filter((t) => t.delay === 20000).length, 1);
});

test("onUnload：清理看门狗与详情重试定时器，销毁两个音频上下文", () => {
  const { page, narration, music, timers } = setup();
  page.selectStopAndPlay(0);
  page.detailRetryTimer = timers.setTimeout(() => {}, 350); // 模拟挂起的详情重试
  assert.equal(timers.pending().length, 2);
  page.onUnload();
  assert.deepEqual(timers.pending(), [], "所有定时器应被清理");
  assert.equal(narration.calls.destroy, 1);
  assert.equal(music.calls.destroy, 1);
});
