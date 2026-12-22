const store = require("../../data/routes.js");
const app = getApp();

const MAP_W = 960;
const MAP_H = 680;

// Segment/axis-aligned-rect intersection (parametric clip), used by the
// geoFit label placer to keep leader lines from crossing numbered discs.
function segHitsRect(x0, y0, x1, y1, q) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  const pp = [-dx, dx, -dy, dy];
  const qq = [x0 - q.x0, q.x1 - x0, y0 - q.y0, q.y1 - y0];
  for (let i = 0; i < 4; i += 1) {
    if (Math.abs(pp[i]) < 1e-9) { if (qq[i] < 0) return false; continue; }
    const t = qq[i] / pp[i];
    if (pp[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

// The system player is shared by every route. Browsing another route must
// neither steal the current track nor register a second set of listeners.
let manager, owner;
function backgroundPlayer() {
  if (manager) return manager;
  if (!wx.getBackgroundAudioManager) return null;
  manager = wx.getBackgroundAudioManager();
  manager.onTimeUpdate(() => owner?.onTick());
  manager.onEnded(() => {
    if (!owner) return;
    clearTimeout(owner.narrationTimer);
    owner.onEnded();
  });
  manager.onError(err => owner?.onNarrationError(err));
  manager.onCanplay(() => owner?.onNarrationCanplay());
  manager.onPlay(() => {
    if (!owner) return;
    owner.setData({ playing: true, audioError: "" });
    if (owner.switchMix()) return;
    owner.watchNarration();
    owner.syncMusic();
  });
  manager.onPause(() => {
    if (!owner || manager.paused === false) return;
    clearTimeout(owner.narrationTimer);
    owner.pausedAssetPath = owner.currentPath;
    owner.setData({ playing: false });
    owner.syncMusic();
  });
  manager.onStop(() => {
    if (!owner || manager.paused === false) return;
    clearTimeout(owner.narrationTimer);
    owner.currentPath = owner.pausedAssetPath = owner.pendingSeekSec = null;
    owner.sourceReady = false;
    owner.setData({ playing: false, tourMode: false });
    owner.setProgress(0);
    owner.syncMusic();
    owner = null;
  });
  return manager;
}

// Keep only playback state after navigating back. Never retain a destroyed
// page, its canvas, or callbacks into the old view.
function transferPlayback(from, to) {
  clearTimeout(from.narrationTimer);
  for (const key of ["currentPath", "pausedAssetPath", "pendingSeekSec", "needRestart",
    "sourceReady", "audioCdnAttempt", "boundPath", "musicFailed"]) to[key] = from[key];
  const state = {};
  for (const key of ["stopIndex", "introSelected", "playing", "playingMode", "tourMode",
    "tourCompleted", "progressSec", "progressPct", "progressLabel", "durationSec",
    "durationLabel", "rate", "audioError", "musicOn", "musicError"]) state[key] = from.data[key];
  to.setData(state);
  owner = to;
}

const routePage = {
  onImageError(event) {
    getApp().retryImage(this, event);
  },
  data: {
    route: null,
    stopIndex: 0,
    introSelected: false,
    playing: false,
    playingMode: "stop",
    tourMode: false,
    tourCompleted: false,
    transcriptOpen: false,
    settingsOpen: false,
    mapZoomed: false,
    mapSchematic: false,
    rate: 1,
    musicOn: true,
    musicError: "",
    progressSec: 0,
    durationSec: 0,
    progressPct: 0,
    progressLabel: "0:00",
    durationLabel: "",
    audioError: "",
    introDurationLabel: "",
    rates: [0.75, 1, 1.25, 1.5],
    detailReady: false,
    detailStatus: "loading",
    detailError: "",
    detail: null,
    mapHeight: 260,
    mapGeoFit: false,
    activeChapterSec: null
  },

  onLoad(options) {
    const sourceRoute = store.routes.find((item) => item.id === options.route) || store.routes[0];
    const route = {
      ...sourceRoute,
      audioMinutes: this.audioMinutes(sourceRoute),
      stops: sourceRoute.stops.map((stop, index) => {
        const asset = sourceRoute.audio && sourceRoute.audio.stops && sourceRoute.audio.stops[String(index)];
        const seconds = asset && Number(asset.durationSeconds);
        return seconds > 0 ? { ...stop, durationSeconds: seconds, duration: this.formatClock(seconds) } : stop;
      })
    };
    wx.setNavigationBarTitle({ title: route.title });
    // 背景音开关跨页面记忆：缺省开；用户关过一次，下次进入保持关。
    let musicOn = true;
    try {
      const saved = wx.getStorageSync("musicOn");
      if (typeof saved === "boolean") musicOn = saved;
    } catch (error) {}
    this.setData({ route, introDurationLabel: this.audioDurationLabel(sourceRoute.audio && sourceRoute.audio.intro), detailReady: false, detailStatus: "loading", detailError: "", musicOn });
    app.globalData.cdnIndex = 0;
    this.mapView = { scale: 1, ox: 0, oy: 0 };
    this.background = Boolean(backgroundPlayer());
    this.narration = manager || wx.createInnerAudioContext();
    if (!this.background) {
      this.narration.onTimeUpdate(() => this.onTick());
      this.narration.onEnded(() => this.onEnded());
      this.narration.onError(res => this.onNarrationError(res));
      this.narration.onCanplay(() => this.onNarrationCanplay());
    }
    this.setData({ backgroundAudio: this.background });
    // Source readiness state machine: sourceReady is true only after the
    // current src fired canplay; pendingSeekSec holds the last chapter/seek
    // target chosen while the source was still loading (null otherwise).
    this.sourceReady = false;
    this.pendingSeekSec = null;
    if (owner && owner.data.route.id === route.id) transferPlayback(owner, this);
    // Only legacy clients need the separate foreground-only ambient player.
    if (!this.background) this.initLegacyMusic(route);
    this.drawMap();
    this.loadDetail(route.id, 0);
  },

  initLegacyMusic(route) {
    this.music = wx.createInnerAudioContext();
    const city = store.cities.find((c) => c.id === route.cityId);
    const track = (city && city.ambientTrack) || 1;
    this.musicPath = `audio-assets/ambient/${track}.mp3`;
    this.music.src = app.cdnUrl(this.musicPath);
    this.music.loop = true;
    this.music.volume = 0.12;
    // 背景音与讲解共用镜像轮换，但背景音失败绝不影响讲解：在设置面板露出
    // 失败态，重开开关即重试。
    this.musicFailed = false;
    this.music.onError(() => {
      if (this.unloaded) return;
      if (this.musicPath && app.rotateCdn()) {
        this.music.src = app.cdnUrl(this.musicPath);
        if (!this.hidden && this.data.playing && this.data.musicOn) this.music.play();
        return;
      }
      this.musicFailed = true;
      this.setData({ musicError: "背景音加载失败（全部镜像均不可达），讲解不受影响" });
    });
    this.music.onCanplay(() => {
      if (this.unloaded) return;
      if (this.musicFailed) {
        this.musicFailed = false;
        this.setData({ musicError: "" });
      }
    });
  },

  loadDetail(routeId, attempt = 0) {
    if (this.detailRetryTimer) clearTimeout(this.detailRetryTimer);
    this.setData({ detailStatus: attempt === 0 ? "loading" : "retrying", detailError: "" });
    wx.request({
      url: app.cdnUrl(`miniprogram-data/${routeId}.json`),
      success: (res) => {
        if (this.unloaded) return;
        if (res.statusCode === 200 && res.data && res.data.stops) {
          const withTime = (segment) => {
            const seconds = Number.isFinite(Number(segment.seconds)) ? Number(segment.seconds) : Number(segment.minute || 0) * 60;
            return {
              ...segment,
              seconds,
              timeLabel: this.formatClock(seconds),
              durationLabel: Number.isFinite(Number(segment.durationSec)) ? this.formatClock(segment.durationSec) : "",
              // Display-only: chapter rows drop editorial numbering ("2.1 ")
              // from the visible title; segment.title keeps the stable form.
              displayTitle: String(segment.title || "").replace(/^\s*\d+(?:\.\d+)*[\s.、\-]*/, "")
            };
          };
          res.data.stops.forEach((s) => {
            const imagePath = s.illustration || s.image;
            s.imageUrl = imagePath ? (app.globalData.devBaseUrl || app.globalData.cdnBases[0]) + imagePath : "";
            s.imageIsIllustration = Boolean(s.illustration);
            s.segments = (s.segments || []).map(withTime);
          });
          res.data.intro = (res.data.intro || []).map(withTime);
          this.setData({ detail: res.data, detailReady: true, detailStatus: "ready", detailError: "" });
          this.updateActiveChapter();
          // Layout data (real geography) changes point coordinates, so the
          // canvas must be re-measured and redrawn once detail arrives.
          if (res.data.layout) this.drawMap();
        } else {
          this.retryDetailRequest(routeId, attempt, `内容服务返回 ${res.statusCode}`);
        }
      },
      fail: (err) => {
        if (this.unloaded) return;
        this.retryDetailRequest(routeId, attempt, (err && err.errMsg) || "网络连接失败");
      }
    });
  },

  retryDetailRequest(routeId, attempt, message) {
    const maxAttempts = (app.globalData.cdnBases || []).length || 1;
    if (attempt + 1 < maxAttempts && app.rotateCdn()) {
      this.detailRetryTimer = setTimeout(() => this.loadDetail(routeId, attempt + 1), 350);
      return;
    }
    this.setData({ detailReady: false, detailStatus: "error", detailError: message || "内容加载失败" });
  },

  retryDetail() {
    if (!this.data.route) return;
    app.globalData.cdnIndex = 0;
    this.loadDetail(this.data.route.id, 0);
  },

  audioDurationLabel(asset) {
    return asset && Number(asset.durationSeconds) > 0 ? `约 ${this.formatClock(asset.durationSeconds)}` : "约 3 分钟";
  },

  audioMinutes(route) {
    const audio = route && route.audio;
    if (!audio) return route && route.audioMinutes;
    const stopSeconds = Object.values(audio.stops || {}).reduce((sum, asset) => sum + (Number(asset.durationSeconds) || 0), 0);
    const totalSeconds = stopSeconds + (Number(audio.intro && audio.intro.durationSeconds) || 0);
    if (!(totalSeconds > 0)) return route.audioMinutes;
    return Math.max(1, route.id === "yungang" ? Math.floor(totalSeconds / 60) : Math.round(totalSeconds / 60));
  },

  onHide() {
    this.hidden = true;
    if (this.background) clearTimeout(this.narrationTimer);
    // The system track already contains music. Only pause legacy ambience.
    if (this.music) this.music.pause();
  },

  onShow() {
    this.hidden = false;
    if (owner === this) {
      if (typeof manager.paused === "boolean" && !this.needRestart && !this.data.audioError) {
        this.setData({ playing: !manager.paused });
        if (manager.paused) this.pausedAssetPath = this.currentPath;
      }
      this.onTick();
      if (this.data.playing) this.watchNarration();
    }
    this.syncMusic();
  },

  onUnload() {
    clearTimeout(this.narrationTimer);
    if (this.detailRetryTimer) clearTimeout(this.detailRetryTimer);
    this.unloaded = true;
    if (owner === this) {
      const detached = Object.create(routePage);
      detached.data = { route: this.data.route };
      detached.setData = patch => Object.assign(detached.data, patch);
      detached.hidden = detached.background = true;
      detached.narration = manager;
      transferPlayback(this, detached);
    }
    if (!this.background && this.narration) this.narration.destroy();
    this.music && this.music.destroy();
  },

  pointAt(index) {
    const layout = this.data.detail && this.data.detail.layout;
    if (layout && layout.stopsXy && layout.stopsXy[index]) return layout.stopsXy[index];
    if (layout && layout.schematicPoints && layout.schematicPoints[index]) return layout.schematicPoints[index];
    return this.data.route.stops[index].xy;
  },

  // Opt-in verified-geography layout (Yungang, 2026-09-15): real per-stop
  // coordinates plus a bbox-fit window and OSM-derived feature layers. Any
  // route without layout.geoFit keeps the stop-driven path below untouched.
  geoLayout() {
    const layout = this.data.detail && this.data.detail.layout;
    return layout && layout.stopsXy && layout.geoFit && layout.features ? layout : null;
  },

  mapTransform() {
    const geo = this.geoLayout();
    if (geo) {
      // bbox fit: the whole verified window, centered in the canvas element.
      const w = geo.geoFit;
      const winW = w.maxX - w.minX;
      const winH = w.maxY - w.minY;
      const cssW = this.canvasCssWidth || 375;
      const cssH = this.canvasCssHeight || 230;
      const scale = Math.min(cssW / winW, cssH / winH);
      const padX = (cssW / scale - winW) / 2;
      const padY = (cssH / scale - winH) / 2;
      // mapTransform space carries the same y-170 shift toCanvas applies
      return { minX: w.minX - padX, minY: w.minY - 170 - padY, maxX: w.maxX + padX, maxY: w.maxY - 170 + padY, scale };
    }
    const stops = this.data.route.stops;
    const xs = stops.map((s, i) => this.pointAt(i)[0]);
    const ys = stops.map((s, i) => this.pointAt(i)[1] - 170);
    if (this.data.detail?.layout?.schematic) {
      const w = this.canvasCssWidth, h = this.canvasCssHeight || 240;
      const dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
      const scale = Math.min((w - 94) / dx, (h - 96) / dy);
      const minX = Math.min(...xs) - (w / scale - dx) / 2;
      const minY = Math.min(...ys) - (h / scale - dy) / 2;
      return { minX, minY, maxX: minX + w / scale, maxY: minY + h / scale, scale };
    }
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
      const geo = this.geoLayout();
      const aspect = geo
        ? (geo.geoFit.maxY - geo.geoFit.minY) / (geo.geoFit.maxX - geo.geoFit.minX)
        : (this.mapTransform().maxY - this.mapTransform().minY) / (this.mapTransform().maxX - this.mapTransform().minX);
      const rawHeight = this.canvasCssWidth * aspect;
      const heightCss = Math.max(230, Math.min(250, rawHeight));
      canvas.width = res[0].width * dpr;
      canvas.height = heightCss * dpr;
      this.canvasCssHeight = heightCss;
      // Bind the element's CSS height to the bitmap's logical height so circles
      // stay round (wxss min-height alone stretches the canvas bitmap).
      if (Math.abs((this.data.mapHeight || 0) - heightCss) > 1) {
        this.setData({ mapHeight: Math.round(heightCss) });
      }
      this.canvasCtx = ctx;
      this.canvasDpr = dpr;
      this.renderMapCanvas();
    });
  },

  drawSchematicScene(ctx) {
    // Landmark symbols are drawn over paper without a compass or invented streets.
    const w = this.canvasCssWidth;
    const h = this.canvasCssHeight;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f8f5ee");
    grad.addColorStop(1, "#f0ede4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  },

  drawLayoutScene(ctx, layout) {
    // Real-geography backdrop from OSM features (already in canvas xy space).
    const w = this.canvasCssWidth;
    const h = this.canvasCssHeight;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f8f5ee");
    grad.addColorStop(1, "#f0ede4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const isClosed = (points) => {
      if (!points || points.length < 4) return false;
      const a = points[0];
      const b = points[points.length - 1];
      return Math.hypot(b[0] - a[0], b[1] - a[1]) < 4;
    };
    const trace = (points) => {
      ctx.beginPath();
      points.forEach((p, i) => {
        const [x, y] = this.toCanvas(p[0], p[1]);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
    };
    const drawGroup = (list, fill, stroke, width, dash) => {
      (list || []).forEach((points) => {
        if (!points || points.length < 2) return;
        trace(points);
        if (isClosed(points) && fill) {
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
        } else {
          ctx.strokeStyle = stroke || fill;
          ctx.lineWidth = width;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.setLineDash(dash || []);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });
    };
    const f = layout.features || {};
    drawGroup(f.green, "rgba(119,151,87,0.22)", "rgba(119,151,87,0.4)", 12);
    drawGroup(f.water, "rgba(78,140,155,0.25)", "rgba(78,140,155,0.5)", 9);
    drawGroup(f.roads, null, "rgba(116,78,54,0.28)", 3.5);
    drawGroup(f.rail, null, "rgba(22,33,31,0.3)", 2.5, [7, 6]);

    // compass
    ctx.beginPath();
    ctx.arc(w - 34, 34, 20, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,250,238,0.6)";
    ctx.fill();
    ctx.strokeStyle = "rgba(22,33,31,0.3)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w - 34, 20); ctx.lineTo(w - 27, 40); ctx.lineTo(w - 34, 36); ctx.lineTo(w - 41, 40);
    ctx.closePath();
    ctx.fillStyle = "#16211f";
    ctx.fill();
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("N", w - 34, 52);
  },

  // ----- opt-in verified-geography renderer (layout.geoFit; Yungang) -----
  // Real OSM-derived layers in canvas xy space, bbox-fitted (see
  // mapTransform), small numbered markers with spread displacement and leader
  // ticks, measured walking legs, place labels with zoom-gated secondary
  // context. Mirrors the reviewed browser renderer; the global stop-driven
  // path above is untouched and remains the fallback for every other route.

  drawGeoScene(ctx, features) {
    const w = this.canvasCssWidth;
    const h = this.canvasCssHeight;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f7f4ec");
    grad.addColorStop(1, "#f1ede3");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const t = this.mapTransform();
    const trace = (points) => {
      ctx.beginPath();
      points.forEach((p, i) => {
        const [x, y] = this.toCanvas(p[0], p[1]);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
    };
    const fillPoly = (points, color) => {
      if (!points || points.length < 3) return;
      trace(points);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    const strokeLine = (points, color, width, dash) => {
      if (!points || points.length < 2) return;
      trace(points);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.setLineDash(dash || []);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // Restrained palette shared with the browser review renderer (paper base,
    // muted sandstone cliff, grey-blue water). Exact water/bg/cliff fill tones
    // are pixel-probed by qa-native-geo — keep probe constants in sync.
    const f = features || {};
    (f.green || []).forEach((g) => fillPoly(g, "#dfe5d3"));
    (f.water || []).forEach((p) => {
      fillPoly(p, "#b3c4cd");
      if (p && p.length >= 3) { trace(p); ctx.closePath(); ctx.strokeStyle = "#8ea7b3"; ctx.lineWidth = 0.8; ctx.stroke(); } // shoreline definition
    });
    (f.waterLines || []).forEach((l) => strokeLine(l.pts, "#8ea7b3", 1.6));
    (f.buildings || []).forEach((b) => {
      const pts = b.pts || b;
      fillPoly(pts, "#dfd8c6");
      if (pts.length >= 3) { trace(pts); ctx.closePath(); ctx.strokeStyle = "#c8bfa9"; ctx.lineWidth = 0.8; ctx.stroke(); }
    });
    (f.roads || []).forEach((r) => strokeLine(r, "#b0a89a", 0.9));

    (f.walls || []).forEach((wall) => strokeLine(wall.pts || wall, "#8e6c56", 2.3));

    // sandstone cliff: soft scarp wash on the uphill side of the surveyed
    // line (fixed world-width low-alpha bands — a symbol for the real cliff,
    // no invented terrain), then the crisp main stroke + varied uphill ticks
    const M = 0.625; // layout units per meter
    (f.cliff || []).forEach((c) => {
      [[0, 4, 0.10], [4, 8.5, 0.06], [8.5, 14, 0.035]].forEach((band) => {
        ctx.fillStyle = `rgba(168,130,88,${band[2]})`;
        for (let i = 0; i < c.length - 1; i += 1) {
          const ax = c[i][0], ay = c[i][1], bx = c[i + 1][0], by = c[i + 1][1];
          const segLen = Math.hypot(bx - ax, by - ay);
          if (segLen < 0.01) continue;
          let nx = -(by - ay) / segLen, ny = (bx - ax) / segLen;
          if (ny > 0) { nx = -nx; ny = -ny; } // uphill (north)
          const q0 = this.toCanvas(ax + nx * band[0] * M, ay + ny * band[0] * M);
          const q1 = this.toCanvas(bx + nx * band[0] * M, by + ny * band[0] * M);
          const q2 = this.toCanvas(bx + nx * band[1] * M, by + ny * band[1] * M);
          const q3 = this.toCanvas(ax + nx * band[1] * M, ay + ny * band[1] * M);
          ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]);
          ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.closePath(); ctx.fill();
        }
      });
      strokeLine(c, "#b08a5e", 2.2);
      ctx.strokeStyle = "#c4a37e";
      ctx.lineWidth = 1;
      for (let i = 0; i < c.length - 1; i += 1) {
        const ax = c[i][0], ay = c[i][1], bx = c[i + 1][0], by = c[i + 1][1];
        const segLen = Math.hypot(bx - ax, by - ay);
        const n = Math.max(1, Math.floor(segLen / (12 * M)));
        for (let k = 0; k < n; k += 1) {
          const tt = (k + 0.5) / n;
          const wx = ax + (bx - ax) * tt, wy = ay + (by - ay) * tt;
          let nx = -(by - ay) / segLen, ny = (bx - ax) / segLen;
          if (ny > 0) { nx = -nx; ny = -ny; } // ticks toward uphill (north)
          // deterministic length variance (stable screenshots, organic feel)
          const tl = (4 + 2.6 * (Math.abs(Math.sin((i * 31 + k * 7) * 12.9898) * 43758.5453) % 1)) * M;
          const s0 = this.toCanvas(wx, wy), s1 = this.toCanvas(wx + nx * tl, wy + ny * tl);
          ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke();
        }
      }
    });

    // compass (projection is strictly north-up) + 100m scale bar
    ctx.beginPath();
    ctx.arc(w - 30, 30, 16, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,250,238,0.6)";
    ctx.fill();
    ctx.strokeStyle = "rgba(22,33,31,0.3)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w - 30, 19); ctx.lineTo(w - 24.5, 36); ctx.lineTo(w - 30, 33); ctx.lineTo(w - 35.5, 36);
    ctx.closePath();
    ctx.fillStyle = "#16211f";
    ctx.fill();
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", w - 30, 43);
    const bar = 100 * (this.geoLayout()?.pixelsPerMeter || 0.625) * t.scale; // 100m in canvas units, projected
    ctx.strokeStyle = "#5d564a";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(14, h - 12); ctx.lineTo(14 + bar, h - 12); ctx.stroke();
    ctx.font = "9px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#5d564a";
    ctx.fillText("100 m", 14, h - 20);
  },

  renderGeoLayoutMap(ctx, layout) {
    const { route, stopIndex, introSelected } = this.data;
    const mv = this.mapView || { scale: 1, ox: 0, oy: 0 };
    if (this.data.mapSchematic) this.setData({ mapSchematic: false });
    if (!this.data.mapGeoFit) this.setData({ mapGeoFit: true });
    const f = layout.features || {};

    // marker positions: true projected point, then spread apart in on-screen
    // space so tightly packed stops (5/6窟) keep a constant visible gap at any
    // zoom; displaced discs get a dashed leader back to the true position.
    // Marker symbols keep CONSTANT CSS-pixel sizes at every zoom: the world
    // geometry scales under the mapView transform, the discs/numerals do not —
    // so a zoomed selected disc (ring included) can never grow over its
    // neighbor (parent final review 2026-09-15). Fit-space radius = css/scale.
    const R_STOP = 12 / mv.scale, R_INTRO = 9 / mv.scale;
    const R_SEL = 13 / mv.scale, R_RING = 16.5 / mv.scale; // selected disc + its outer ring
    const isSel = (m) => m.kind === "stop" && m.i === stopIndex && !introSelected;
    const outerScr = (m) => (m.kind === "intro" ? 9 : isSel(m) ? 16.5 : 12); // css px, ring included
    const items = route.stops.map((stop, i) => {
      const pt = this.pointAt(i);
      const p = this.toCanvas(pt[0], pt[1]);
      return { kind: "stop", i, tx: p[0], ty: p[1], x: p[0], y: p[1] };
    });
    if (layout.introXy) {
      const p = this.toCanvas(layout.introXy[0], layout.introXy[1]);
      items.unshift({ kind: "intro", i: -1, tx: p[0], ty: p[1], x: p[0], y: p[1] });
    }
    const scr = items.map((m) => ({ m, x: mv.ox + m.tx * mv.scale, y: mv.oy + m.ty * mv.scale, dx: 0, dy: 0 }));
    // Separation is required between OUTER symbol edges (selected ring
    // included) plus a 6px visible gap — all in screen px, valid at any zoom.
    // 240 iterations: the dense 5/6窟 cluster needs >100 relaxation passes to
    // actually reach the 6px gap (24 left it at ~5px — simulator-measured).
    for (let it = 0; it < 240; it += 1) {
      let moved = false;
      for (let i = 0; i < scr.length; i += 1) {
        for (let j = i + 1; j < scr.length; j += 1) {
          const a = scr[i], b = scr[j];
          const minSep = outerScr(a.m) + outerScr(b.m) + 6; // on-screen px
          let dx = b.x - a.x, dy = b.y - a.y;
          let d = Math.hypot(dx, dy);
          if (d >= minSep) continue;
          if (d < 0.01) { dx = 1; dy = 0; d = 1; }
          const px = -dy / d, py = dx / d;
          const push = (minSep - d) / 2 + 0.5;
          a.x -= px * push; a.y -= py * push; a.dx -= px * push; a.dy -= py * push;
          b.x += px * push; b.y += py * push; b.dx += px * push; b.dy += py * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    scr.forEach((s) => {
      s.m.x = (s.x - mv.ox) / mv.scale;
      s.m.y = (s.y - mv.oy) / mv.scale;
      s.m.displaced = Math.abs(s.dx) + Math.abs(s.dy) > 1;
    });
    // labels avoid the full symbol extent (ring included) plus a screen-px margin
    const markers = items.map((m) => ({ x: m.x, y: m.y, r: (m.kind === "intro" ? R_INTRO : isSel(m) ? R_RING : R_STOP) + 3 / mv.scale }));
    const labelRects = [];
    const hitsRect = (rr) =>
      labelRects.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1)) ||
      markers.some((mm) => !(rr.x1 < mm.x - mm.r || rr.x0 > mm.x + mm.r || rr.y1 < mm.y - mm.r || rr.y0 > mm.y + mm.r));

    this.drawGeoScene(ctx, f);

    // measured walking legs (ledger §5, all surveyed); a leg is dashed only
    // when the layout flags it as a connector via joinLegIndex (none today).
    // A light casing pass first lifts the cinnabar line out of the footway
    // network without moving any geometry.
    (f.routeLegs || []).forEach((leg) => {
      ctx.beginPath();
      leg.forEach((p, k) => {
        const [x, y] = this.toCanvas(p[0], p[1]);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "rgba(255,252,244,0.85)";
      ctx.lineWidth = 4.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    });
    (f.routeLegs || []).forEach((leg, i) => {
      ctx.beginPath();
      leg.forEach((p, k) => {
        const [x, y] = this.toCanvas(p[0], p[1]);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "#a83d31";
      ctx.lineWidth = i === f.joinLegIndex ? 1.6 : 2.6;
      ctx.setLineDash(i === f.joinLegIndex ? [4, 4] : []);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.setLineDash([]);
    });

    if (layout.navigationVerified === false && !f.routeLegs?.length) {
      ctx.beginPath();
      items.filter(m => m.kind === "stop").forEach((m, i) => {
        if (i) ctx.lineTo(m.tx, m.ty); else ctx.moveTo(m.tx, m.ty);
      });
      ctx.strokeStyle = "#a83d31";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Reserve station-name slots BEFORE secondary place labels: in a crowded
    // zoom view the place label yields instead of overlapping a station name
    // (station numbers/names hold label priority).
    const intro = items.find((m) => m.kind === "intro");
    const stops = items.filter((m) => m.kind === "stop");
    stops.slice().sort((a, b) => a.x - b.x).forEach((m, i) => { m.side = i % 2 === 0 ? "above" : "below"; });
    if (intro) this.geoStationLabel(ctx, intro, "开场", labelRects, markers, R_INTRO, true);
    stops.forEach((m) => this.geoStationLabel(ctx, m, route.stops[m.i].title, labelRects, markers, R_STOP, true));

    // place labels: water/road names always; cave-group tags only when zoomed
    const zoomed = mv.scale > 1.15;
    (f.labels || []).forEach((l) => {
      if (l.zoomOnly && !zoomed) return;
      const [x, y] = this.toCanvas(l.p[0], l.p[1]);
      ctx.font = "10px sans-serif";
      const tw = ctx.measureText(l.text).width;
      const rr = { x0: x - tw / 2 - 1, y0: y - 7, x1: x + tw / 2 + 1, y1: y + 7 };
      // same visible fit-space window as station labels (zoom/pan aware)
      const v0x = -mv.ox / mv.scale, v1x = (this.canvasCssWidth - mv.ox) / mv.scale;
      const v0y = -mv.oy / mv.scale, v1y = (this.canvasCssHeight - mv.oy) / mv.scale;
      if (rr.x0 < v0x + 2 || rr.x1 > v1x - 2 || rr.y0 < v0y + 2 || rr.y1 > v1y - 2) return;
      if (hitsRect(rr)) return;
      rr.t = l.text;
      labelRects.push(rr);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3 / mv.scale; // halo in screen px, not fit units — at zoom an unscaled halo drowns thin glyph strokes
      ctx.strokeStyle = "rgba(247,244,236,0.85)";
      ctx.lineJoin = "round";
      ctx.strokeText(l.text, x, y);
      ctx.fillStyle = "#948b79";
      ctx.fillText(l.text, x, y);
    });

    // cave entrances: small dark half-disc niches, flat side against the
    // cliff, openings facing south toward the river (the real orientation) —
    // the row of niches along the scarp reads as the cave band. Numbers stay
    // zoom-only context.
    let lastCaveX = -99;
    (f.caves || []).forEach((c) => {
      const [x, y] = this.toCanvas(c.p[0], c.p[1]);
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI);
      ctx.fillStyle = "#6f5b45";
      ctx.fill();
      if (!zoomed) return;
      const rr = { x0: x - 8, y0: y - 17, x1: x + 8, y1: y - 7 };
      // keep numbers fully on-canvas (same visible fit-space window as labels)
      const c0x = -mv.ox / mv.scale, c1x = (this.canvasCssWidth - mv.ox) / mv.scale;
      const c0y = -mv.oy / mv.scale, c1y = (this.canvasCssHeight - mv.oy) / mv.scale;
      if (rr.x0 < c0x + 2 || rr.x1 > c1x - 2 || rr.y0 < c0y + 2 || rr.y1 > c1y - 2) return;
      if (Math.abs(x - lastCaveX) > 12 / mv.scale && !hitsRect(rr)) {
        ctx.font = "8.5px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#8a8172";
        ctx.fillText(c.num, x, y - 12);
        rr.t = c.num;
        labelRects.push(rr);
        lastCaveX = x;
      }
    });

    // leaders for displaced markers (screen-constant 1px dashed at any zoom)
    items.forEach((m) => {
      if (!m.displaced) return;
      ctx.strokeStyle = "#a83d31";
      ctx.lineWidth = 1 / mv.scale;
      ctx.setLineDash([3 / mv.scale, 3 / mv.scale]);
      ctx.beginPath();
      ctx.moveTo(m.tx, m.ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // opening marker (real verified position from layout.introXy)
    if (intro) {
      ctx.beginPath();
      ctx.arc(intro.x, intro.y, R_INTRO, 0, Math.PI * 2);
      ctx.fillStyle = introSelected ? "#a83d31" : "#fff";
      ctx.fill();
      ctx.strokeStyle = "#a83d31";
      ctx.lineWidth = (introSelected ? 2.2 : 1.6) / mv.scale;
      ctx.stroke();
      ctx.fillStyle = introSelected ? "#fff" : "#a83d31";
      ctx.font = `bold ${10 / mv.scale}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("起", intro.x, intro.y);
      this.introPoint = { x: intro.x, y: intro.y };
      this.geoStationLabel(ctx, intro, "开场", labelRects, markers, R_INTRO);
    } else {
      this.introPoint = null;
    }

    // stop discs: small numbered markers, selected = filled + ring (sides and
    // label slots already assigned in the reservation pass above). All radii,
    // strokes and the numeral glyph are screen-constant (see R_* above), so
    // the numeral stays readable and inside its disc at every zoom.
    this.stopPoints = route.stops.map(() => null);
    stops.forEach((m) => {
      const active = isSel(m);
      if (active) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, R_RING, 0, Math.PI * 2);
        ctx.strokeStyle = "#a83d31";
        ctx.lineWidth = 2.5 / mv.scale;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(m.x, m.y, active ? R_SEL : R_STOP, 0, Math.PI * 2);
      ctx.fillStyle = active ? "#a83d31" : "#fff";
      ctx.fill();
      ctx.strokeStyle = "#16211f";
      ctx.lineWidth = 2 / mv.scale;
      ctx.stroke();
      ctx.fillStyle = active ? "#fff" : "#16211f";
      ctx.font = `bold ${11 / mv.scale}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(m.i + 1), m.x, m.y);
      this.stopPoints[m.i] = { x: m.x, y: m.y };
      this.geoStationLabel(ctx, m, route.stops[m.i].title, labelRects, markers, R_STOP);
    });
    // QA snapshot (canvas coords): drawn label rects + numbered discs, so
    // automated checks can prove no label covers a disc and (via rOuter, the
    // selected ring included) no two symbols overlap at any zoom.
    this.geoDebug = {
      discs: items.map((m) => ({ x: m.x, y: m.y, r: m.kind === "intro" ? R_INTRO : R_STOP, rOuter: m.kind === "intro" ? R_INTRO : isSel(m) ? R_RING : R_STOP, sel: isSel(m) })),
      labels: labelRects.map((rr) => ({ x0: rr.x0, y0: rr.y0, x1: rr.x1, y1: rr.y1, t: rr.t || "" }))
    };
  },

  // Station name next to its disc. Slots alternate above/below in screen-x
  // order; collisions escalate to deeper levels or a horizontal offset, and
  // any displaced label gets a leader. A label never covers a numbered disc
  // and its leader never crosses one. dry=true only reserves the slot rect
  // (stashed on m.slot) so station names claim space BEFORE secondary place
  // labels; the later paint call reuses the reserved slot.
  // Like the discs, station-name text and its slot geometry keep CONSTANT
  // CSS-pixel size at every zoom (k = 1/scale): the world enlarges, the
  // navigation symbology does not — at deep zoom, world-scaled labels could
  // never fit the visible window and overlapped each other (parent final
  // review 2026-09-15). At zoom 1 (k=1) the layout is unchanged.
  geoStationLabel(ctx, m, title, labelRects, markers, markerR, dry) {
    const mv = this.mapView || { scale: 1, ox: 0, oy: 0 };
    const k = 1 / mv.scale; // screen-px constant expressed in fit units
    ctx.font = `${11 * k}px sans-serif`;
    const tw = ctx.measureText(title).width;
    const W = this.canvasCssWidth, H = this.canvasCssHeight;
    // m is in fit (pre-transform) space while the canvas shows it through the
    // mapView transform: clamp/skip against the VISIBLE fit-space window, not
    // raw css bounds, or labels escape the canvas at zoom/pan
    const vx0 = -mv.ox / mv.scale, vx1 = (W - mv.ox) / mv.scale;
    const vy0 = -mv.oy / mv.scale, vy1 = (H - mv.oy) / mv.scale;
    const mg = 14 * k;
    // skip the name label when its disc is off-canvas: an edge-clamped station
    // label detached from an invisible disc reads as a place name
    if (m.x < vx0 - mg || m.x > vx1 + mg || m.y < vy0 - mg || m.y > vy1 + mg) return;
    let dy = 0, tx = 0, lead = false;
    if (!dry && m.slot) {
      ({ tx, dy, lead } = m.slot);
    } else {
    const hitsLabels = (rr) => labelRects.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1));
    const hitsMarkers = (rr) => markers.some((mm) => !(rr.x1 < mm.x - mm.r || rr.x0 > mm.x + mm.r || rr.y1 < mm.y - mm.r || rr.y0 > mm.y + mm.r));
    const dys = (m.side === "above" ? [-26, -40, -54, 24, 36, 50] : [24, 36, 50, -26, -40, -54]).map((v) => v * k);
    const xos = [0, -20, 20, -36, 36].map((v) => v * k);
    let rr = null;
    for (let pass = 0; pass < 2 && !rr; pass += 1) {
      for (let di = 0; di < dys.length && !rr; di += 1) {
        for (let xi = 0; xi < xos.length && !rr; xi += 1) {
          const x = Math.max(vx0 + 4 * k, Math.min(vx1 - tw - 4 * k, m.x - tw / 2 + xos[xi]));
          const cand = { x0: x - 2 * k, y0: m.y + dys[di] - 8 * k, x1: x + tw + 2 * k, y1: m.y + dys[di] + 8 * k };
          if (cand.y0 < vy0 + 2 * k || cand.y1 > vy1 - 2 * k) continue;
          if (hitsMarkers(cand)) continue;
          if (pass === 0 && hitsLabels(cand)) continue;
          const cx = x + tw / 2;
          const needLead = Math.abs(dys[di]) >= 34 * k || Math.abs(cx - m.x) > 8 * k;
          if (needLead) {
            const ly0 = m.y + (dys[di] < 0 ? -(markerR + k) : markerR + k);
            const ly1 = m.y + dys[di] + (dys[di] < 0 ? 8 * k : -8 * k);
            const blocked = markers.some((mm) =>
              (mm.x !== m.x || mm.y !== m.y) &&
              segHitsRect(m.x, ly0, cx, ly1, { x0: mm.x - mm.r, y0: mm.y - mm.r, x1: mm.x + mm.r, y1: mm.y + mm.r }));
            if (blocked) continue;
          }
          rr = cand; dy = dys[di]; tx = cx; lead = needLead;
          rr.t = title;
          labelRects.push(cand);
        }
      }
    }
    if (!rr) {
      dy = (m.side === "above" ? -68 : 64) * k;
      if (m.y + dy - 8 * k < vy0 + 2 * k || m.y + dy + 8 * k > vy1 - 2 * k) dy = -dy; // try the other side
      const ly = Math.max(vy0 + 10 * k, Math.min(vy1 - 10 * k, m.y + dy)); // last-resort stays visible
      dy = ly - m.y;
      tx = Math.max(vx0 + 4 * k + tw / 2, Math.min(vx1 - tw / 2 - 4 * k, m.x));
      rr = { x0: tx - tw / 2 - 2 * k, y0: ly - 8 * k, x1: tx + tw / 2 + 2 * k, y1: ly + 8 * k, t: title };
      lead = true;
      labelRects.push(rr);
    }
    if (dry) { m.slot = { tx, dy, lead }; return; }
    }
    if (lead) {
      ctx.strokeStyle = "#b0a896";
      ctx.lineWidth = k;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y + (dy < 0 ? -(markerR + k) : markerR + k));
      ctx.lineTo(tx, m.y + dy + (dy < 0 ? 8 * k : -8 * k));
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3 * k; // halo in screen px (see place labels above)
    ctx.strokeStyle = "rgba(247,244,236,0.9)";
    ctx.lineJoin = "round";
    ctx.strokeText(title, tx, m.y + dy);
    ctx.fillStyle = "#33413d";
    ctx.fillText(title, tx, m.y + dy);
  },

  renderMapCanvas() {
    const ctx = this.canvasCtx;
    if (!ctx) return;
    const { route, stopIndex, introSelected } = this.data;
    const dpr = this.canvasDpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.canvasCssWidth, this.canvasCssHeight);
    const mv = this.mapView || { scale: 1, ox: 0, oy: 0 };
    ctx.translate(mv.ox, mv.oy);
    ctx.scale(mv.scale, mv.scale);

    const geoLayout = this.geoLayout();
    if (geoLayout) {
      this.renderGeoLayoutMap(ctx, geoLayout);
      return;
    }

    const layout = this.data.detail && this.data.detail.layout;
    // Real geography is only trustworthy when verified per-stop coordinates
    // exist. anchorOnly layouts (stopsXy: null) get a clean schematic map so
    // geographic features never collide with schematic route points.
    const hasGeo = Boolean(layout && layout.stopsXy && layout.features);
    if (this.data.mapSchematic !== !hasGeo) this.setData({ mapSchematic: !hasGeo });
    if (hasGeo) this.drawLayoutScene(ctx, layout);
    else this.drawSchematicScene(ctx);

    if (layout?.schematic && require("./landmarks.js")(ctx, this, layout)) return;
    const shuttle = layout?.schematic && layout.legModes.every(mode => mode === "shuttle");
    const lineColor = shuttle ? "#206a78" : "#a83d31";
    if (shuttle) ctx.setLineDash([9, 5]);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    const linePts = route.stops.map((stop, i) => {
      const pt = this.pointAt(i);
      const [x, y] = this.toCanvas(pt[0], pt[1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      return [x, y];
    });
    ctx.stroke();

    if (shuttle) ctx.setLineDash([]);
    ctx.fillStyle = lineColor;
    for (let i = 0; i < linePts.length - 1; i += 1) {
      const [x0, y0] = linePts[i];
      const [x1, y1] = linePts[i + 1];
      const mx = x0 + (x1 - x0) * 0.55;
      const my = y0 + (y1 - y0) * 0.55;
      const angle = Math.atan2(y1 - y0, x1 - x0);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(9, 0); ctx.lineTo(-5, 7); ctx.lineTo(-5, -7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // collision registries for label placement (intro point + stop markers)
    const labelRects = [];
    const markers = [];

    // intro point only on true-geometry maps; schematic maps offer a separate
    // "听路线开场" text entry instead, so no marker crowds stop 1
    if (hasGeo) {
      const first = this.pointAt(0);
      const second = route.stops[1] ? this.pointAt(1) : [first[0], first[1] + 1];
      const dx = first[0] - second[0];
      const dy = first[1] - second[1];
      const len = Math.hypot(dx, dy) || 1;
      let intro = [first[0] + (-dy / len) * 70, first[1] + (dx / len) * 70];
      let [ix, iy] = this.toCanvas(intro[0], intro[1]);
      if (ix < 30 || ix > this.canvasCssWidth - 30 || iy < 30 || iy > this.canvasCssHeight - 30) {
        intro = [first[0] - (-dy / len) * 70, first[1] - (dx / len) * 70];
        [ix, iy] = this.toCanvas(intro[0], intro[1]);
      }
      this.introPoint = { x: ix, y: iy };
      ctx.beginPath();
      ctx.arc(ix, iy, 16, 0, Math.PI * 2);
      ctx.fillStyle = introSelected ? "#a83d31" : "#27332e";
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("起", ix, iy);
      markers.push({ x: ix, y: iy, r: 22 });
    } else {
      this.introPoint = null;
    }

    // stop points; labels alternate rows (above/below first, then sides) so
    // names never cover the numbered markers
    const hitsAny = (rect) =>
      labelRects.some((p) => !(rect.x1 < p.x0 || rect.x0 > p.x1 || rect.y1 < p.y0 || rect.y0 > p.y1)) ||
      markers.some((m) => !(rect.x1 < m.x - m.r || rect.x0 > m.x + m.r || rect.y1 < m.y - m.r || rect.y0 > m.y + m.r));
    const placeLabel = (x, y, title, index) => {
      ctx.font = "12px sans-serif";
      const w = ctx.measureText(title).width;
      const dyTop = hasGeo ? 30 : 27;
      const dyBot = hasGeo ? 42 : 38;
      const dxSide = hasGeo ? 28 : 24;
      const pad = hasGeo ? 26 : 22;
      const rows = [
        { x, y: y - dyTop, align: "center", rect: { x0: x - w / 2, y0: y - dyTop - 14, x1: x + w / 2, y1: y - dyTop + 2 } },
        { x, y: y + dyBot, align: "center", rect: { x0: x - w / 2, y0: y + dyBot - 12, x1: x + w / 2, y1: y + dyBot + 4 } },
        { x: x + dxSide, y: y + 4, align: "left", rect: { x0: x + pad, y0: y - 8, x1: x + pad + w, y1: y + 8 } },
        { x: x - dxSide, y: y + 4, align: "right", rect: { x0: x - pad - w, y0: y - 8, x1: x - pad, y1: y + 8 } }
      ];
      const candidates = index % 2 === 0 ? rows : [rows[1], rows[0], rows[2], rows[3]];
      for (const c of candidates) {
        if (!hitsAny(c.rect) && c.rect.x0 >= 4 && c.rect.x1 <= this.canvasCssWidth - 4 && c.rect.y0 >= 4 && c.rect.y1 <= this.canvasCssHeight - 4) {
          labelRects.push(c.rect);
          ctx.textAlign = c.align;
          ctx.textBaseline = "alphabetic";
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(255,250,238,0.92)";
          ctx.lineJoin = "round";
          ctx.strokeText(title, c.x, c.y);
          ctx.fillStyle = "#33413d";
          ctx.fillText(title, c.x, c.y);
          return;
        }
      }
    };
    this.stopPoints = route.stops.map((stop, i) => {
      const pt = this.pointAt(i);
      const [x, y] = this.toCanvas(pt[0], pt[1]);
      const active = i === stopIndex && !introSelected;
      // schematic maps get lighter markers (true-geometry routes unchanged);
      // touch hit radius in onMapTap stays 32 regardless
      const baseR = hasGeo ? 20 : 16;
      const activeR = hasGeo ? 22 : 18;
      const ringR = hasGeo ? 27 : 23;
      const numFont = hasGeo ? "bold 16px sans-serif" : "bold 14px sans-serif";
      if (active) {
        // selected stop: outer ring + filled marker, so emphasis does not rely
        // on color alone; the name itself stays below the map, not on it
        ctx.beginPath();
        ctx.arc(x, y, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = "#a83d31";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, active ? activeR : baseR, 0, Math.PI * 2);
      ctx.fillStyle = active ? "#a83d31" : "#fff";
      ctx.strokeStyle = "#16211f";
      ctx.lineWidth = hasGeo ? 3 : 2.5;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = active ? "#fff" : "#16211f";
      ctx.font = numFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x, y);
      markers.push({ x, y, r: hasGeo ? 24 : 20 });
      placeLabel(x, y, layout?.labels?.[i] || stop.title, i);
      return { x, y };
    });
  },

  onMapTap(event) {
    const touch = event.touches?.[0] || event.detail;
    let x = touch.x != null ? touch.x : touch.clientX;
    let y = touch.y != null ? touch.y : touch.clientY;
    if (x == null) return;
    const mv = this.mapView || { scale: 1, ox: 0, oy: 0 };
    x = (x - mv.ox) / mv.scale;
    y = (y - mv.oy) / mv.scale;
    const hit = (p, r) => Math.hypot(p.x - x, p.y - y) <= r;
    if (this.geoLayout()) {
      // Small geo markers are spread ~30px apart on screen, so the hit radius
      // must stay under half that gap (converted back to canvas units), and
      // the nearest disc wins — otherwise packed stops (5/6窟) steal taps.
      const rStop = 14 / mv.scale;
      if (this.introPoint && hit(this.introPoint, 13 / mv.scale)) {
        this.playIntro();
        return;
      }
      let best = -1;
      let bestD = Infinity;
      (this.stopPoints || []).forEach((p, i) => {
        if (!p) return;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d <= rStop && d < bestD) { best = i; bestD = d; }
      });
      if (best >= 0) this.selectStopAndPlay(best);
      return;
    }
    if (this.introPoint && hit(this.introPoint, 30)) {
      this.playIntro();
      return;
    }
    const stops = this.stopPoints || [];
    let index = stops.findIndex(p => hit(p, p.caption ? 18 / mv.scale : 32));
    if (index < 0) index = stops.findIndex(({caption}) => caption &&
      Math.abs(x - caption.x) <= caption.width / 2 + 4 / mv.scale &&
      Math.abs(y - caption.y) <= 10 / mv.scale);
    if (index >= 0) this.selectStopAndPlay(index);
  },

  clampMapView() {
    const mv = this.mapView;
    const w = this.canvasCssWidth || 1;
    const h = this.canvasCssHeight || 1;
    mv.scale = Math.max(1, Math.min(5, mv.scale));
    mv.ox = Math.min(0, Math.max(w * (1 - mv.scale), mv.ox));
    mv.oy = Math.min(0, Math.max(h * (1 - mv.scale), mv.oy));
    if (mv.scale === 1) { mv.ox = 0; mv.oy = 0; }
    const zoomed = mv.scale > 1.02;
    if (zoomed !== this.data.mapZoomed) this.setData({ mapZoomed: zoomed });
  },

  resetMapView() {
    this.mapView = { scale: 1, ox: 0, oy: 0 };
    this.setData({ mapZoomed: false });
    this.renderMapCanvas();
  },

  onMapTouchStart(event) {
    const ts = event.touches.map((t) => ({ x: t.x, y: t.y }));
    this._mapTouches = ts;
    if (ts.length === 2) {
      this._pinchDist = Math.hypot(ts[0].x - ts[1].x, ts[0].y - ts[1].y);
      this._pinchScale = this.mapView.scale;
    }
  },

  onMapTouchMove(event) {
    const mv = this.mapView;
    const ts = event.touches;
    if (ts.length === 2 && this._pinchDist) {
      const d = Math.hypot(ts[0].x - ts[1].x, ts[0].y - ts[1].y);
      if (d > 0) {
        mv.scale = this._pinchScale * (d / this._pinchDist);
        this.clampMapView();
        this.renderMapCanvas();
      }
      return;
    }
    if (ts.length === 1 && mv.scale > 1 && this._mapTouches && this._mapTouches.length === 1) {
      mv.ox += ts[0].x - this._mapTouches[0].x;
      mv.oy += ts[0].y - this._mapTouches[0].y;
      this.clampMapView();
      this.renderMapCanvas();
      this._mapTouches = [{ x: ts[0].x, y: ts[0].y }];
    }
  },

  onMapTouchEnd() {
    this._mapTouches = null;
    this._pinchDist = null;
  },

  // currentPath identifies the chapter timeline. boundPath identifies the
  // actual stream and may change without changing the chapter or tour.
  streamPath() {
    if (!this.background || !this.data.musicOn || this.musicFailed) return this.currentPath;
    const path = this.currentPath.replace(/^audio-assets\//, "mixed/");
    return app.globalData.devBaseUrl ? "temp/qa/wechat-mix/" + path : path;
  },

  switchMix() {
    if (owner !== this || !this.data.playing || !this.currentPath || this.needRestart) return false;
    const path = this.streamPath();
    if (path === this.boundPath) return false;
    this.audioCdnAttempt = 0;
    this.boundPath = path;
    this.sourceReady = false;
    const time = this.pendingSeekSec ?? (this.narration.currentTime || this.data.progressSec);
    this.narration.startTime = time;
    this.narration.src = app.cdnUrl(path);
    this.narration.playbackRate = this.data.rate;
    this.watchNarration();
    return true;
  },

  stopNarration() {
    if (this.background) {
      if (owner !== this) return;
      owner = null;
    }
    this.narration.stop();
  },

  watchNarration() {
    if (this.background && (this.hidden || owner !== this)) return;
    clearTimeout(this.narrationTimer);
    this.narrationTimer = setTimeout(() => {
      if (this.data.playing && this.currentPath) {
        if (!this.background) this.narration.stop();
        this.onNarrationError({ errMsg: "加载超时" });
      }
    }, 20000);
  },

  onNarrationError(res) {
    clearTimeout(this.narrationTimer);
    if (!this.currentPath) return;
    // CDN host unreachable on this network: rotate to the next jsDelivr mirror
    // host and retry the same file once per host.
    const maxAttempts = (app.globalData.cdnBases || []).length || 1;
    if (this.currentPath && (this.audioCdnAttempt || 0) + 1 < maxAttempts && app.rotateCdn()) {
      this.audioCdnAttempt = (this.audioCdnAttempt || 0) + 1;
      // New src on the next host is a fresh load: not ready until its canplay;
      // any pending chapter target survives and is applied there.
      this.sourceReady = false;
      if (this.background) {
        if (!this.data.playing) { this.needRestart = true; return; }
        this.narration.startTime = this.pendingSeekSec ?? this.data.progressSec;
      }
      this.narration.src = app.cdnUrl(this.boundPath || this.currentPath);
      if (this.background) this.narration.playbackRate = this.data.rate;
      if (this.data.playing) {
        if (!this.background) this.narration.play();
        this.watchNarration();
      }
      return;
    }
    if (this.background && this.boundPath !== this.currentPath && this.data.playing) {
      // A missing blend should never make a guide unavailable.
      this.musicFailed = true;
      app.globalData.cdnIndex = 0;
      this.setData({ musicError: "配乐版本暂时不可用，已切换为纯讲解" });
      if (this.switchMix()) return;
    }
    const code = res && (res.errCode || res.errMsg) ? ` (${res.errCode || res.errMsg})` : "";
    wx.showToast({ title: `音频加载失败，请切换网络重试${code}`, icon: "none" });
    this.pendingSeekSec = null;
    this.sourceReady = false;
    this.pausedAssetPath = null;
    this.setData({ playing: false, audioError: "音频加载失败，请点击播放重试" });
    this.syncMusic();
  },

  onNarrationCanplay() {
    // canplay marks the CURRENT source playable. A stale or repeated canplay
    // after the pending target was consumed (or after an ordinary seek on an
    // already-ready source) must never move playback.
    this.sourceReady = true;
    if (this.pendingSeekSec == null) return;
    const seconds = this.pendingSeekSec;
    this.pendingSeekSec = null;
    this.narration.seek(seconds);
    this.setProgress(seconds);
  },

  currentAsset() {
    const audio = this.data.route.audio;
    if (!audio) return null;
    if (this.data.playingMode === "intro") return audio.intro || null;
    return (audio.stops || {})[String(this.data.stopIndex)] || null;
  },

  playAsset(asset, mode) {
    clearTimeout(this.narrationTimer);
    if (!asset || !asset.src) {
      this.pendingSeekSec = this.currentPath = this.pausedAssetPath = null;
      this.sourceReady = false;
      this.stopNarration();
      this.setData({ playing: false, tourMode: false, progressSec: 0, progressPct: 0,
        progressLabel: "0:00", durationSec: 0, durationLabel: "",
        audioError: this.data.tourMode ? "本段暂无音频，整线播放已停止，请阅读讲解稿" : "本段暂无音频，请阅读讲解稿" });
      this.syncMusic();
      return;
    }
    this.pendingSeekSec = null;
    this.sourceReady = false;
    this.pausedAssetPath = null;
    this.needRestart = false;
    if (this.background) {
      if (owner && owner !== this) {
        clearTimeout(owner.narrationTimer);
        owner.currentPath = owner.pausedAssetPath = null;
        owner.setData({ playing: false, tourMode: false });
        owner.syncMusic();
      }
      owner = this;
      this.narration.title = asset.label || this.data.route.title;
      this.narration.epname = this.data.route.title;
      this.narration.singer = "山河听路";
      this.narration.startTime = 0;
    } else {
      this.stopNarration();
    }
    this.currentPath = asset.src;
    this.audioCdnAttempt = 0;
    this.boundPath = this.streamPath();
    this.narration.src = app.cdnUrl(this.boundPath);
    this.narration.playbackRate = this.data.rate;
    // Setting BackgroundAudioManager.src already starts playback.
    if (!this.background) this.narration.play();
    this.watchNarration();
    this.setData({
      playing: true,
      playingMode: mode,
      durationSec: asset.durationSeconds || 0,
      progressSec: 0,
      progressPct: 0,
      progressLabel: "0:00",
      durationLabel: this.formatClock(asset.durationSeconds || 0),
      audioError: "",
      tourCompleted: false
    });
    this.syncMusic();
  },

  syncMusic() {
    if (!this.music) return;
    if (!this.hidden && this.data.playing && this.data.musicOn && !this.musicFailed) {
      this.music.play();
    } else {
      this.music.pause();
    }
  },

  togglePlay() {
    if (this.data.playing) {
      this.narration.pause();
      this.pausedAssetPath = this.currentPath;
      this.setData({ playing: false });
      this.syncMusic();
      return;
    }
    const asset = this.currentAsset();
    if (!asset) return this.playAsset(null, this.data.playingMode);
    // resume the same paused asset in place; only an explicit ended/error or a
    // new selection (clears pausedAssetPath) restarts from 0
    const canResume =
      !this.needRestart &&
      this.pausedAssetPath &&
      this.currentPath === asset.src &&
      this.narration.src;
    if (canResume) {
      this.setData({ playing: true, audioError: "" });
      if (!this.switchMix()) this.narration.play();
      this.watchNarration();
      this.syncMusic();
      return;
    }
    this.playAsset(asset, this.data.playingMode);
  },

  selectStopAndPlay(index) {
    this.setData({ stopIndex: index, introSelected: false, playingMode: "stop" });
    this.renderMapCanvas();
    this.updateActiveChapter();
    const audio = this.data.route.audio;
    const asset = audio && audio.stops ? audio.stops[String(index)] : null;
    this.playAsset(asset, "stop");
  },

  skipToFirstStop() {
    this.selectStopAndPlay(0);
  },

  playIntro() {
    const audio = this.data.route.audio;
    this.setData({ introSelected: true, playingMode: "intro" });
    this.renderMapCanvas();
    this.updateActiveChapter();
    this.playAsset(audio && audio.intro, "intro");
  },

  toggleIntroSelect() {
    this.setData({ introSelected: !this.data.introSelected });
    this.renderMapCanvas();
  },

  nextStop() {
    const { route, stopIndex, tourMode } = this.data;
    const audio = route.audio;
    if (stopIndex >= route.stops.length - 1) {
      this.pendingSeekSec = null;
      this.sourceReady = false;
      this.currentPath = null;
      this.pausedAssetPath = null;
      this.needRestart = false;
      this.stopNarration();
      this.setData({ tourCompleted: true, tourMode: false, playing: false, progressSec: 0, progressPct: 0, progressLabel: "0:00", audioError: "" });
      this.syncMusic();
      return;
    }
    const next = stopIndex + 1;
    const asset = audio && audio.stops ? audio.stops[String(next)] : null;
    this.setData({ stopIndex: next, introSelected: false, playingMode: "stop" });
    this.renderMapCanvas();
    this.updateActiveChapter();
    if (tourMode) {
      this.playAsset(asset, "stop");
      return;
    }
    // non-tour advance (or missing asset): stop the old narration/music, clear
    // pending seek and the source binding, reset progress, show next duration
    this.pendingSeekSec = null;
    this.sourceReady = false;
    this.currentPath = null;
    this.pausedAssetPath = null;
    this.needRestart = false;
    this.stopNarration();
    this.setData({
      playing: false,
      progressSec: 0,
      progressPct: 0,
      progressLabel: "0:00",
      durationSec: asset ? asset.durationSeconds || 0 : 0,
      durationLabel: asset ? this.formatClock(asset.durationSeconds || 0) : "",
      audioError: ""
    });
    this.syncMusic();
  },

  onEnded() {
    if (this.data.playingMode === "intro") {
      const { route, stopIndex } = this.data;
      const audio = route.audio;
      const asset = audio && audio.stops ? audio.stops[String(stopIndex)] : null;
      this.setData({ introSelected: false, playingMode: "stop" });
      this.renderMapCanvas();
      if (this.data.tourMode) {
        this.playAsset(asset, "stop");
      } else {
        this.needRestart = true;
        this.pausedAssetPath = null;
        this.setData({ playing: false });
      }
      this.syncMusic();
      return;
    }
    if (this.data.tourMode) {
      this.nextStop();
      return;
    }
    // ended outside tour mode: replay must start from 0
    this.needRestart = true;
    this.pausedAssetPath = null;
    this.setData({ playing: false });
    this.syncMusic();
  },

  toggleTour() {
    if (this.data.tourMode) {
      this.pausedAssetPath = null;
      this.pendingSeekSec = null;
      this.sourceReady = false;
      this.setData({ tourMode: false, playing: false });
      this.stopNarration();
      this.syncMusic();
      return;
    }
    this.setData({ tourMode: true, tourCompleted: false });
    this.playIntro();
  },

  onTick() {
    if (this.pendingSeekSec != null) return;
    const current = Math.floor(this.narration.currentTime || 0);
    if (current === this.data.progressSec) return;
    if (this.data.playing) this.watchNarration();
    const duration = this.data.durationSec || 1;
    this.setData({
      progressSec: current,
      progressPct: Math.min(100, (current / duration) * 100),
      progressLabel: this.formatClock(current)
    });
    this.updateActiveChapter();
  },

  onSeek(event) {
    this.seekTo(Number(event.detail.value));
  },

  seekToSegment(event) {
    const { minute, seconds: rawSeconds } = event.currentTarget.dataset;
    const seconds = rawSeconds != null ? Number(rawSeconds) : Number(minute) * 60;
    const asset = this.currentAsset();
    if (!asset) return this.playAsset(null, this.data.playingMode);
    // Same asset already bound to the audio context: seek in place. Never
    // reload it, and never wait for a canplay that may not fire again.
    if (!this.needRestart && this.currentPath === asset.src && this.narration.src) {
      if (!this.data.playing) {
        this.narration.play();
        this.setData({ playing: true, audioError: "" });
        this.syncMusic();
      }
      this.seekTo(seconds);
      return;
    }
    if (!this.data.playing) {
      this.playAsset(asset, this.data.playingMode);
      this.pendingSeekSec = seconds;
      return;
    }
    this.seekTo(seconds);
  },

  seekTo(seconds) {
    const duration = Number(this.data.durationSec) || 0;
    if (!this.narration || duration <= 0 || (this.background && owner !== this)) return;
    const target = Math.max(0, Math.min(duration, Number(seconds) || 0));
    if (!this.sourceReady) {
      // Source still loading: the platform silently drops a seek issued before
      // playable, so remember the target — last write wins — and let
      // onNarrationCanplay apply it. The immediate seek is best-effort only.
      this.pendingSeekSec = target;
      if (this.narration.src) this.narration.seek(target);
    } else {
      // Ready source: seek directly and leave no pending state behind, so a
      // later stale canplay cannot jump playback back to an old position.
      this.pendingSeekSec = null;
      this.narration.seek(target);
    }
    this.setProgress(target);
  },

  setProgress(seconds) {
    const duration = Number(this.data.durationSec) || 1;
    this.setData({
      progressSec: seconds,
      progressPct: Math.min(100, (seconds / duration) * 100),
      progressLabel: this.formatClock(seconds)
    });
    this.updateActiveChapter();
  },

  updateActiveChapter() {
    // Highlight the chapter that matches the actually-loaded audio asset and
    // the current playback time; never a chapter from another stop or the
    // intro. No loaded source for this stop means no highlight.
    const { detail, stopIndex, introSelected } = this.data;
    const asset = this.data.route ? this.currentAsset() : null;
    const bound = asset && this.currentPath === asset.src;
    const segments = !introSelected && detail && detail.stops[stopIndex] ? detail.stops[stopIndex].segments || [] : [];
    let active = null;
    if (bound && segments.length) {
      const t = Number(this.data.progressSec) || 0;
      for (const segment of segments) {
        const start = Number(segment.seconds) || 0;
        if (start <= t) active = start;
        else break;
      }
    }
    if (active !== this.data.activeChapterSec) this.setData({ activeChapterSec: active });
  },

  setRate(event) {
    const rate = Number(event.currentTarget.dataset.rate);
    if (!this.background || owner === this) this.narration.playbackRate = rate;
    this.setData({ rate });
  },

  toggleMusic() {
    const musicOn = !this.data.musicOn;
    this.setData({ musicOn });
    try { wx.setStorageSync("musicOn", musicOn); } catch (error) {}
    if (this.background) {
      if (this.musicFailed) {
        this.musicFailed = false;
        this.setData({ musicError: "" });
        app.globalData.cdnIndex = 0;
      }
      // Setting src auto-plays. Defer a paused switch until Play.
      this.switchMix();
      return;
    }
    if (musicOn && this.musicFailed) {
      // 失败后重新打开开关：从首个镜像重试一次完整轮换
      app.globalData.cdnIndex = 0;
      this.musicFailed = false;
      this.setData({ musicError: "" });
      this.music.src = app.cdnUrl(this.musicPath);
    }
    this.syncMusic();
  },

  toggleTranscript() {
    this.setData({ transcriptOpen: !this.data.transcriptOpen });
  },

  toggleSettings() {
    this.setData({ settingsOpen: !this.data.settingsOpen });
  },

  formatClock(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
};

Page(routePage);
