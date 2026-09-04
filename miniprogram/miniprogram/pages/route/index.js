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
    detail: null,
    mapHeight: 260
  },

  onLoad(options) {
    const route = store.routes.find((item) => item.id === options.route) || store.routes[0];
    wx.setNavigationBarTitle({ title: route.title });
    this.setData({ route, detailReady: false });
    this.mapView = { scale: 1, ox: 0, oy: 0 };
    this.narration = wx.createInnerAudioContext();
    this.narration.onTimeUpdate(() => this.onTick());
    this.narration.onEnded(() => this.onEnded());
    this.narration.onError((res) => this.onNarrationError(res));
    this.music = wx.createInnerAudioContext();
    const city = store.cities.find((c) => c.id === route.cityId);
    const track = (city && city.ambientTrack) || 1;
    this.music.src = app.cdnUrl(`audio-assets/ambient/${track}.mp3`);
    this.music.loop = true;
    this.music.volume = 0.12;
    this.drawMap();
    this.loadDetail(route.id);
  },

  loadDetail(routeId, retried) {
    wx.request({
      url: app.cdnUrl(`miniprogram-data/${routeId}.json`),
      success: (res) => {
        if (res.statusCode === 200 && res.data && res.data.stops) {
          res.data.stops.forEach((s) => {
            s.imageUrl = s.image ? app.cdnUrl(s.image) : "";
          });
          this.setData({ detail: res.data, detailReady: true });
          // Layout data (real geography) changes point coordinates, so the
          // canvas must be re-measured and redrawn once detail arrives.
          if (res.data.layout) this.drawMap();
        } else if (!retried) {
          setTimeout(() => this.loadDetail(routeId, true), 2000);
        }
      },
      fail: () => {
        if (app.rotateCdn()) {
          this.loadDetail(routeId);
        } else if (!retried) {
          setTimeout(() => this.loadDetail(routeId, true), 2000);
        }
      }
    });
  },

  onUnload() {
    this.narration && this.narration.destroy();
    this.music && this.music.destroy();
  },

  pointAt(index) {
    const layout = this.data.detail && this.data.detail.layout;
    if (layout && layout.stopsXy && layout.stopsXy[index]) return layout.stopsXy[index];
    return this.data.route.stops[index].xy;
  },

  mapTransform() {
    const stops = this.data.route.stops;
    const xs = stops.map((s, i) => this.pointAt(i)[0]);
    const ys = stops.map((s, i) => this.pointAt(i)[1] - 170);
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

  motifSeed() {
    let seed = 0;
    for (const ch of this.data.route.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    return seed;
  },

  motifRand(seedObj) {
    seedObj.s = (seedObj.s * 1103515245 + 12345) % 2147483648;
    return seedObj.s / 2147483648;
  },

  drawTree(ctx, x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "rgba(119,151,87,0.4)";
    ctx.strokeStyle = "rgba(71,95,60,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.bezierCurveTo(18, -28, 20, -12, 26, -8);
    ctx.bezierCurveTo(30, 2, 30, 14, 14, 16);
    ctx.bezierCurveTo(8, 24, -16, 24, -22, 12);
    ctx.bezierCurveTo(-32, 6, -28, -4, -24, -4);
    ctx.bezierCurveTo(-28, -18, -12, -22, -12, -22);
    ctx.bezierCurveTo(-8, -32, 0, -30, 0, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 20); ctx.lineTo(0, 34); ctx.moveTo(-8, 34); ctx.lineTo(8, 34);
    ctx.strokeStyle = "rgba(116,78,54,0.55)";
    ctx.stroke();
    ctx.restore();
  },

  drawMotif(ctx, type, x, y, s = 1, label = "") {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const body = "rgba(255,250,238,0.9)";
    const roof = "rgba(146,116,84,0.55)";
    const line = "rgba(90,66,48,0.55)";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    const strokeFill = (fillStyle) => { ctx.fillStyle = fillStyle; ctx.fill(); ctx.strokeStyle = line; ctx.stroke(); };
    if (type === "pagoda") {
      ctx.beginPath();
      ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(22, -14); ctx.lineTo(14, -14); ctx.lineTo(18, -26); ctx.lineTo(10, -26); ctx.lineTo(14, -38); ctx.lineTo(6, -38); ctx.lineTo(10, -50); ctx.lineTo(4, -50); ctx.lineTo(6, -60); ctx.lineTo(0, -66); ctx.lineTo(-6, -60); ctx.lineTo(-4, -50); ctx.lineTo(-10, -50); ctx.lineTo(-6, -38); ctx.lineTo(-14, -38); ctx.lineTo(-10, -26); ctx.lineTo(-18, -26); ctx.lineTo(-14, -14); ctx.lineTo(-22, -14);
      ctx.closePath();
      strokeFill(body);
    } else if (type === "hall" || type === "gate") {
      ctx.beginPath();
      ctx.moveTo(-46, -22); ctx.quadraticCurveTo(0, -46, 46, -22); ctx.lineTo(38, -16); ctx.lineTo(-38, -16);
      ctx.closePath();
      strokeFill(roof);
      ctx.beginPath();
      if (type === "hall") { ctx.rect(-36, -16, 72, 26); } else { ctx.rect(-34, -16, 24, 28); ctx.rect(10, -16, 24, 28); }
      strokeFill(body);
    } else if (type === "stupa") {
      ctx.beginPath();
      ctx.moveTo(0, -62);
      ctx.quadraticCurveTo(16, -46, 14, -22);
      ctx.quadraticCurveTo(28, -18, 28, -6);
      ctx.quadraticCurveTo(28, 8, 0, 12);
      ctx.quadraticCurveTo(-28, 8, -28, -6);
      ctx.quadraticCurveTo(-28, -18, -14, -22);
      ctx.quadraticCurveTo(-16, -46, 0, -62);
      strokeFill(body);
    } else if (type === "museum") {
      ctx.beginPath();
      ctx.rect(-44, -26, 88, 44);
      strokeFill(body);
      ctx.beginPath();
      ctx.moveTo(-44, -26); ctx.lineTo(0, -44); ctx.lineTo(44, -26);
      ctx.strokeStyle = line; ctx.stroke();
    } else if (type === "courtyard") {
      ctx.beginPath();
      ctx.rect(-46, -30, 92, 60);
      strokeFill(body);
      ctx.beginPath();
      ctx.moveTo(-40, -30); ctx.quadraticCurveTo(-23, -44, 0, -44); ctx.quadraticCurveTo(23, -44, 40, -30);
      strokeFill(roof);
    } else if (type === "bridge") {
      ctx.strokeStyle = line; ctx.lineWidth = 2;
      [-26, -18].forEach((yy) => {
        ctx.beginPath();
        ctx.moveTo(-52, 4); ctx.quadraticCurveTo(-28, yy, 0, yy); ctx.quadraticCurveTo(28, yy, 52, 4);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(-40, -2); ctx.lineTo(-40, 8); ctx.moveTo(-20, -14); ctx.lineTo(-20, 6); ctx.moveTo(0, -20); ctx.lineTo(0, 4); ctx.moveTo(20, -14); ctx.lineTo(20, 6); ctx.moveTo(40, -2); ctx.lineTo(40, 8);
      ctx.stroke();
    }
    if (label && type !== "bridge") {
      ctx.fillStyle = "#33413d";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(label, 0, 24);
    }
    ctx.restore();
  },

  motifTypeForRoute() {
    const route = this.data.route;
    const text = `${route.title}${route.theme || ""}`;
    if (/石窟|窟|摩崖|造像/.test(text)) return "stupa";
    if (/塔/.test(text)) return "pagoda";
    if (/寺|庙|观|宫|庵|祠|教堂|清真寺|佛/.test(text)) return "hall";
    if (/城墙|关|长城|堡|门楼|瓮城/.test(text)) return "gate";
    if (/桥|渡|江|河|湖|渠|溪|水|港/.test(text)) return "bridge";
    if (/博物馆|博物院|陈列|遗址/.test(text)) return "museum";
    if (/园|故居|宅|王府|大院|别墅/.test(text)) return "courtyard";
    return "tree";
  },

  drawTerrainScene(ctx) {
    const route = this.data.route;
    const t = this.mapTransform();
    const w = this.canvasCssWidth;
    const h = this.canvasCssHeight;
    const motifType = this.motifTypeForRoute();
    const seed = { s: this.motifSeed() };

    // paper + sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f2eee0");
    grad.addColorStop(1, "#eef3ed");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const crenel = (x0, y0, len) => {
      ctx.strokeStyle = "rgba(116,78,54,0.58)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = x0; x < x0 + len; x += 13) {
        ctx.moveTo(x, y0); ctx.lineTo(x, y0 - 9); ctx.lineTo(x + 8, y0 - 9); ctx.lineTo(x + 8, y0);
      }
      ctx.stroke();
    };

    if (route.terrain === "hill") {
      ctx.fillStyle = "rgba(119,151,87,0.3)";
      ctx.strokeStyle = "rgba(71,95,60,0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      ctx.bezierCurveTo(w * 0.2, h * 0.3, w * 0.4, h * 0.18, w * 0.6, h * 0.24);
      ctx.bezierCurveTo(w * 0.8, h * 0.3, w, h * 0.45, w, h * 0.55);
      ctx.lineTo(w, h); ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(90,66,48,0.25)";
      ctx.setLineDash([7, 10]);
      [0.48, 0.6].forEach((k) => {
        ctx.beginPath();
        ctx.moveTo(0, h * k);
        ctx.bezierCurveTo(w * 0.25, h * (k - 0.16), w * 0.5, h * (k - 0.2), w, h * (k - 0.05));
        ctx.stroke();
      });
      ctx.setLineDash([]);
    } else if (route.terrain === "water") {
      ctx.fillStyle = "rgba(78,140,155,0.2)";
      ctx.strokeStyle = "rgba(78,140,155,0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.6);
      ctx.bezierCurveTo(w * 0.25, h * 0.5, w * 0.45, h * 0.56, w * 0.65, h * 0.48);
      ctx.bezierCurveTo(w * 0.85, h * 0.42, w, h * 0.5, w, h * 0.55);
      ctx.lineTo(w, h); ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(78,140,155,0.5)";
      ctx.setLineDash([9, 11]);
      [0.68, 0.78, 0.88].forEach((k) => {
        ctx.beginPath();
        ctx.moveTo(w * 0.08, h * k);
        ctx.bezierCurveTo(w * 0.3, h * (k - 0.05), w * 0.6, h * (k - 0.02), w * 0.92, h * (k - 0.06));
        ctx.stroke();
      });
      ctx.setLineDash([]);
    } else if (route.terrain === "wall") {
      [h * 0.3, h * 0.72].forEach((yy) => {
        ctx.strokeStyle = "rgba(116,78,54,0.55)";
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, yy); ctx.lineTo(w, yy);
        ctx.stroke();
        crenel(8, yy - 8, w - 16);
      });
      this.drawMotif(ctx, "gate", w * 0.16, h * 0.72 - 24, 0.9, route.start);
      this.drawMotif(ctx, "gate", w * 0.84, h * 0.3 - 24, 0.85, route.end);
    } else if (route.terrain === "courtyard") {
      ctx.strokeStyle = "rgba(116,78,54,0.5)";
      ctx.lineWidth = 10;
      ctx.strokeRect(w * 0.06, h * 0.12, w * 0.88, h * 0.72);
      ctx.strokeStyle = "rgba(116,78,54,0.28)";
      ctx.lineWidth = 6;
      ctx.strokeRect(w * 0.14, h * 0.22, w * 0.72, h * 0.52);
      this.drawMotif(ctx, "courtyard", w * 0.22, h * 0.68, 0.9, route.start);
      this.drawMotif(ctx, "courtyard", w * 0.72, h * 0.62, 0.85, route.end);
    } else if (route.terrain === "temple") {
      ctx.fillStyle = "rgba(119,151,87,0.2)";
      ctx.strokeStyle = "rgba(119,151,87,0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.7);
      ctx.bezierCurveTo(w * 0.15, h * 0.3, w * 0.4, h * 0.16, w * 0.6, h * 0.2);
      ctx.bezierCurveTo(w * 0.85, h * 0.26, w * 0.95, h * 0.5, w, h * 0.7);
      ctx.lineTo(w, h); ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      this.drawMotif(ctx, "gate", w * 0.18, h * 0.72, 0.9, route.start);
      this.drawMotif(ctx, "hall", w * 0.76, h * 0.6, 1.0, route.end);
    } else {
      ctx.fillStyle = "#eef0dc";
      ctx.strokeStyle = "rgba(22,33,31,0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.2);
      ctx.bezierCurveTo(w * 0.25, h * 0.05, w * 0.6, h * 0.05, w * 0.9, h * 0.2);
      ctx.bezierCurveTo(w, h * 0.5, w * 0.8, h * 0.85, w * 0.5, h * 0.95);
      ctx.bezierCurveTo(w * 0.25, h, 0, h * 0.7, 0, h * 0.45);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(22,33,31,0.12)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(w * 0.3, h * 0.1); ctx.bezierCurveTo(w * 0.35, h * 0.4, w * 0.45, h * 0.6, w * 0.6, h * 0.9);
      ctx.moveTo(w * 0.65, h * 0.08); ctx.bezierCurveTo(w * 0.68, h * 0.4, w * 0.78, h * 0.6, w * 0.9, h * 0.8);
      ctx.stroke();
    }

    // hero motif + seeded trees
    if (motifType !== "tree") {
      const stop = this.data.route.stops[Math.min(2, this.data.route.stops.length - 1)];
      this.drawMotif(ctx, motifType, w * 0.68, h * 0.32, 1.1, stop && ["hall", "gate", "pagoda", "museum", "courtyard"].includes(motifType) ? stop.title : "");
    }
    for (let i = 0; i < 5; i += 1) {
      const x = 0.08 * w + this.motifRand(seed) * 0.84 * w;
      const y = 0.16 * h + this.motifRand(seed) * 0.68 * h;
      this.drawTree(ctx, x, y, 0.75);
    }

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

  drawLayoutScene(ctx, layout) {
    // Real-geography backdrop from OSM features (already in canvas xy space).
    const w = this.canvasCssWidth;
    const h = this.canvasCssHeight;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f2eee0");
    grad.addColorStop(1, "#eef3ed");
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

    const layout = this.data.detail && this.data.detail.layout;
    if (layout && layout.features) this.drawLayoutScene(ctx, layout);
    else this.drawTerrainScene(ctx);

    // route line with a light hand-drawn jitter
    const seed = { s: this.motifSeed() };
    ctx.strokeStyle = "#b94434";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    route.stops.forEach((stop, i) => {
      const pt = this.pointAt(i);
      const [x, y] = this.toCanvas(pt[0], pt[1]);
      const jx = i === 0 || i === route.stops.length - 1 ? 0 : (this.motifRand(seed) - 0.5) * 5;
      const jy = i === 0 || i === route.stops.length - 1 ? 0 : (this.motifRand(seed) - 0.5) * 5;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x + jx, y + jy);
    });
    ctx.stroke();

    // collision registries for label placement (intro point + stop markers)
    const labelRects = [];
    const markers = [];

    // intro point beside stop 1 (perpendicular to the first leg, like the web
    // map) so it never sits on top of point 1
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
    ctx.arc(ix, iy, 18, 0, Math.PI * 2);
    ctx.fillStyle = introSelected ? "#b94434" : "#1f6f64";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("起", ix, iy);
    markers.push({ x: ix, y: iy, r: 22 });

    // stop points (labels placed with collision avoidance: right/left/top/bottom)
    const hitsAny = (rect) =>
      labelRects.some((p) => !(rect.x1 < p.x0 || rect.x0 > p.x1 || rect.y1 < p.y0 || rect.y0 > p.y1)) ||
      markers.some((m) => !(rect.x1 < m.x - m.r || rect.x0 > m.x + m.r || rect.y1 < m.y - m.r || rect.y0 > m.y + m.r));
    const placeLabel = (x, y, title) => {
      ctx.font = "11px sans-serif";
      const w = ctx.measureText(title).width;
      const h = 14;
      const candidates = [
        { x: x + 26, y: y + 4, align: "left", rect: { x0: x + 24, y0: y - 6, x1: x + 24 + w, y1: y + 8 } },
        { x: x - 26, y: y + 4, align: "right", rect: { x0: x - 24 - w, y0: y - 6, x1: x - 24, y1: y + 8 } },
        { x, y: y - 28, align: "center", rect: { x0: x - w / 2, y0: y - 40, x1: x + w / 2, y1: y - 26 } },
        { x, y: y + 36, align: "center", rect: { x0: x - w / 2, y0: y + 26, x1: x + w / 2, y1: y + 40 } }
      ];
      for (const c of candidates) {
        if (!hitsAny(c.rect)) {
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
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fillStyle = active ? "#c8963e" : "#fff";
      ctx.strokeStyle = active ? "#8f3127" : "#16211f";
      ctx.lineWidth = 3;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#16211f";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x, y);
      placeLabel(x, y, stop.title);
      markers.push({ x, y, r: 24 });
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
    let x = touch.x != null ? touch.x : touch.clientX;
    let y = touch.y != null ? touch.y : touch.clientY;
    if (x == null) return;
    const mv = this.mapView || { scale: 1, ox: 0, oy: 0 };
    x = (x - mv.ox) / mv.scale;
    y = (y - mv.oy) / mv.scale;
    const hit = (p, r) => Math.hypot(p.x - x, p.y - y) <= r;
    if (this.introPoint && hit(this.introPoint, 30)) {
      this.playIntro();
      return;
    }
    const index = (this.stopPoints || []).findIndex((p) => hit(p, 32));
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

  audioUrl(asset) {
    return app.cdnUrl(asset.src);
  },

  onNarrationError(res) {
    // CDN host unreachable on this network: rotate to the next jsDelivr mirror
    // host and retry the same file once per host.
    if (this.currentPath && app.rotateCdn()) {
      this.narration.src = app.cdnUrl(this.currentPath);
      if (this.data.playing) this.narration.play();
      return;
    }
    const code = res && (res.errCode || res.errMsg) ? ` (${res.errCode || res.errMsg})` : "";
    wx.showToast({ title: `音频加载失败，请切换网络重试${code}`, icon: "none" });
    this.setData({ playing: false });
    this.syncMusic();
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
    this.currentPath = asset.src;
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

  skipToFirstStop() {
    this.selectStopAndPlay(0);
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
