const store = require("../../data/routes.js");
const app = getApp();

const MAP_W = 960;
const MAP_H = 680;

Page({
  data: {
    route: null,
    stopIndex: 0,
    introSelected: false,
    playing: false,
    playingMode: "stop",
    tourMode: false,
    tourCompleted: false,
    transcriptOpen: false,
    rate: 1,
    musicOn: true,
    progressSec: 0,
    durationSec: 0,
    progressPct: 0,
    progressLabel: "0:00",
    durationLabel: "",
    rates: [0.75, 1, 1.25, 1.5],
    detailReady: false,
    detail: null
  },

  onLoad(options) {
    const route = store.routes.find((item) => item.id === options.route) || store.routes[0];
    wx.setNavigationBarTitle({ title: route.title });
    this.setData({ route, detailReady: false });
    this.narration = wx.createInnerAudioContext();
    this.narration.onTimeUpdate(() => this.onTick());
    this.narration.onEnded(() => this.onEnded());
    this.narration.onError(() => this.setData({ playing: false }));
    this.music = wx.createInnerAudioContext();
    this.music.src = app.globalData.audioBaseUrl + store.ambientLoop;
    this.music.loop = true;
    this.music.volume = 0.12;
    this.drawMap();
    this.loadDetail(route.id);
  },

  loadDetail(routeId, retried) {
    wx.request({
      url: `${store.detailBaseUrl}${routeId}.json`,
      success: (res) => {
        if (res.statusCode === 200 && res.data && res.data.stops) {
          this.setData({ detail: res.data, detailReady: true });
        } else if (!retried) {
          setTimeout(() => this.loadDetail(routeId, true), 2000);
        }
      },
      fail: () => {
        if (!retried) setTimeout(() => this.loadDetail(routeId, true), 2000);
      }
    });
  },

  onUnload() {
    this.narration && this.narration.destroy();
    this.music && this.music.destroy();
  },

  mapTransform() {
    const stops = this.data.route.stops;
    const xs = stops.map((s) => s.xy[0]);
    const ys = stops.map((s) => s.xy[1] - 170);
    const minX = Math.max(10, Math.min(...xs) - 170);
    const maxX = Math.min(950, Math.max(...xs) + 170);
    const minY = Math.max(0, Math.min(...ys) - 170);
    const maxY = Math.min(680, Math.max(...ys) + 110);
    const scale = this.canvasCssWidth / (maxX - minX);
    return { minX, minY, maxX, maxY, scale };
  },

  toCanvas(x, y) {
    const t = this.mapTransform();
    return [(x - t.minX) * t.scale, (y - 170 - t.minY) * t.scale];
  },

  async drawMap() {
    const query = wx.createSelectorQuery().in(this);
    query.select("#routeMap").fields({ node: true, size: true }).exec((res) => {
      if (!res || !res[0] || !res[0].node) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext("2d");
      const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 1;
      this.canvasCssWidth = res[0].width;
      const heightCss = this.canvasCssWidth * ((this.mapTransform().maxY - this.mapTransform().minY) / (this.mapTransform().maxX - this.mapTransform().minX));
      canvas.width = res[0].width * dpr;
      canvas.height = heightCss * dpr;
      this.canvasCssHeight = heightCss;
      this.canvasCtx = ctx;
      this.canvasDpr = dpr;
      this.renderMapCanvas();
    });
  },

  renderMapCanvas() {
    const ctx = this.canvasCtx;
    if (!ctx) return;
    const { route, stopIndex, introSelected } = this.data;
    const dpr = this.canvasDpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.canvasCssWidth, this.canvasCssHeight);

    // paper background
    ctx.fillStyle = "#eef3ed";
    ctx.fillRect(0, 0, this.canvasCssWidth, this.canvasCssHeight);

    // route line
    ctx.strokeStyle = "#b94434";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    route.stops.forEach((stop, i) => {
      const [x, y] = this.toCanvas(stop.xy[0], stop.xy[1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // intro point before stop 1
    const first = route.stops[0].xy;
    const second = route.stops[1] ? route.stops[1].xy : [first[0], first[1] + 1];
    const dx = first[0] - second[0];
    const dy = first[1] - second[1];
    const len = Math.hypot(dx, dy) || 1;
    const intro = [first[0] + (dx / len) * 58, first[1] + (dy / len) * 58];
    const [ix, iy] = this.toCanvas(intro[0], intro[1]);
    this.introPoint = { x: ix, y: iy };
    ctx.beginPath();
    ctx.arc(ix, iy, 18, 0, Math.PI * 2);
    ctx.fillStyle = introSelected ? "#b94434" : "#1f6f64";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("起", ix, iy);

    // stop points
    this.stopPoints = route.stops.map((stop, i) => {
      const [x, y] = this.toCanvas(stop.xy[0], stop.xy[1]);
      const active = i === stopIndex && !introSelected;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fillStyle = active ? "#c8963e" : "#fff";
      ctx.strokeStyle = active ? "#8f3127" : "#16211f";
      ctx.lineWidth = 3;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#16211f";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(String(i + 1), x, y);
      ctx.font = "11px sans-serif";
      ctx.fillStyle = "#33413d";
      ctx.fillText(stop.title, x, y + 34);
      return { x, y };
    });

    // you-are-here pill
    const here = this.stopPoints[stopIndex];
    if (here) {
      const hx = Math.min(here.x + 26, this.canvasCssWidth - 100);
      const hy = Math.max(here.y - 46, 20);
      ctx.fillStyle = "#16211f";
      const text = "你在这里";
      const w = 92;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(hx, hy, w, 26, 13); else ctx.rect(hx, hy, w, 26);
      ctx.fill();
      ctx.fillStyle = "#f4f1e9";
      ctx.font = "12px sans-serif";
      ctx.fillText(text, hx + w / 2, hy + 13);
    }
  },

  onMapTap(event) {
    const touch = event.touches ? event.touches[0] : event.detail;
    const x = touch.x != null ? touch.x : touch.clientX;
    const y = touch.y != null ? touch.y : touch.clientY;
    if (x == null) return;
    const hit = (p, r) => Math.hypot(p.x - x, p.y - y) <= r;
    if (this.introPoint && hit(this.introPoint, 30)) {
      this.playIntro();
      return;
    }
    const index = (this.stopPoints || []).findIndex((p) => hit(p, 32));
    if (index >= 0) this.selectStopAndPlay(index);
  },

  audioUrl(asset) {
    return app.globalData.audioBaseUrl + asset.src;
  },

  currentAsset() {
    const audio = this.data.route.audio;
    if (!audio) return null;
    if (this.data.playingMode === "intro") return audio.intro || null;
    return (audio.stops || {})[String(this.data.stopIndex)] || null;
  },

  playAsset(asset, mode) {
    if (!asset) return;
    this.narration.stop();
    this.narration.src = this.audioUrl(asset);
    this.narration.playbackRate = this.data.rate;
    this.narration.play();
    this.setData({
      playing: true,
      playingMode: mode,
      durationSec: asset.durationSeconds || 0,
      progressSec: 0,
      progressPct: 0,
      progressLabel: "0:00",
      durationLabel: this.formatClock(asset.durationSeconds || 0),
      tourCompleted: false
    });
    this.syncMusic();
  },

  syncMusic() {
    if (!this.music) return;
    if (this.data.playing && this.data.musicOn) {
      this.music.play();
    } else {
      this.music.pause();
    }
  },

  togglePlay() {
    if (this.data.playing) {
      this.narration.pause();
      this.setData({ playing: false });
      this.syncMusic();
      return;
    }
    const asset = this.currentAsset();
    if (asset) {
      this.playAsset(asset, this.data.playingMode);
    }
  },

  selectStopAndPlay(index) {
    this.setData({ stopIndex: index, introSelected: false, playingMode: "stop" });
    this.renderMapCanvas();
    const audio = this.data.route.audio;
    const asset = audio && audio.stops ? audio.stops[String(index)] : null;
    if (asset) this.playAsset(asset, "stop");
  },

  playIntro() {
    const audio = this.data.route.audio;
    this.setData({ introSelected: true, playingMode: "intro" });
    this.renderMapCanvas();
    if (audio && audio.intro) this.playAsset(audio.intro, "intro");
  },

  toggleIntroSelect() {
    this.setData({ introSelected: !this.data.introSelected });
    this.renderMapCanvas();
  },

  nextStop() {
    const { route, stopIndex, tourMode } = this.data;
    if (stopIndex >= route.stops.length - 1) {
      this.setData({ tourCompleted: true, tourMode: false, playing: false });
      this.narration.stop();
      this.syncMusic();
      return;
    }
    const next = stopIndex + 1;
    this.setData({ stopIndex: next, introSelected: false, playingMode: "stop" });
    this.renderMapCanvas();
    const audio = route.audio;
    const asset = audio && audio.stops ? audio.stops[String(next)] : null;
    if (tourMode && asset) this.playAsset(asset, "stop");
  },

  onEnded() {
    if (this.data.playingMode === "intro") {
      const { route, stopIndex } = this.data;
      const audio = route.audio;
      const asset = audio && audio.stops ? audio.stops[String(stopIndex)] : null;
      this.setData({ introSelected: false, playingMode: "stop" });
      this.renderMapCanvas();
      if (this.data.tourMode && asset) this.playAsset(asset, "stop");
      else this.setData({ playing: false });
      this.syncMusic();
      return;
    }
    if (this.data.tourMode) {
      this.nextStop();
      return;
    }
    this.setData({ playing: false });
    this.syncMusic();
  },

  toggleTour() {
    if (this.data.tourMode) {
      this.setData({ tourMode: false, playing: false });
      this.narration.stop();
      this.syncMusic();
      return;
    }
    this.setData({ tourMode: true, tourCompleted: false });
    this.playIntro();
  },

  onTick() {
    const current = Math.floor(this.narration.currentTime || 0);
    if (current === this.data.progressSec) return;
    const duration = this.data.durationSec || 1;
    this.setData({
      progressSec: current,
      progressPct: Math.min(100, (current / duration) * 100),
      progressLabel: this.formatClock(current)
    });
  },

  onSeek(event) {
    const seconds = event.detail.value;
    if (!this.data.playing) return;
    this.narration.seek(seconds);
    this.setData({ progressSec: seconds, progressPct: (seconds / (this.data.durationSec || 1)) * 100, progressLabel: this.formatClock(seconds) });
  },

  seekToSegment(event) {
    const { minute } = event.currentTarget.dataset;
    const seconds = Number(minute) * 60;
    if (!this.data.playing) {
      const asset = this.currentAsset();
      if (asset) this.playAsset(asset, this.data.playingMode);
    }
    this.narration.seek(seconds);
    this.setData({ progressSec: seconds, progressPct: (seconds / (this.data.durationSec || 1)) * 100, progressLabel: this.formatClock(seconds) });
  },

  setRate(event) {
    const rate = Number(event.currentTarget.dataset.rate);
    this.narration.playbackRate = rate;
    this.setData({ rate });
  },

  toggleMusic() {
    this.setData({ musicOn: !this.data.musicOn });
    this.syncMusic();
  },

  toggleTranscript() {
    this.setData({ transcriptOpen: !this.data.transcriptOpen });
  },

  formatClock(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
});
