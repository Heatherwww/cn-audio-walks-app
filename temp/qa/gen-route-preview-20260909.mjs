// Generates a static HTML approximation of the miniprogram route page
// (same WXML structure / WXSS rules, rpx->px at 390px width) for headless
// Edge screenshots. Approximation only: canvas map is re-implemented with the
// same drawing logic, WXSS is hand-translated. Not the real renderer.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const detail = JSON.parse(fs.readFileSync(path.join(root, "miniprogram-data/yungang.json"), "utf8"));
const store = require0(path.join(root, "miniprogram/miniprogram/data/routes.js"));
function require0(p) {
  const src = fs.readFileSync(p, "utf8").replace("module.exports =", "module.exports =");
  const module = { exports: {} };
  new Function("module", "exports", src)(module, module.exports);
  return module.exports;
}
const route = store.routes.find((r) => r.id === "yungang");
const audio = route.audio;
const stopSecs = Object.values(audio.stops).map((a) => a.durationSeconds);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const audioMinutes = Math.round((stopSecs.reduce((a, b) => a + b, 0) + audio.intro.durationSeconds) / 60);
route.stops.forEach((s, i) => { s.duration = fmt(audio.stops[String(i)].durationSeconds); });

const payload = JSON.stringify({ route, layout: detail.layout, segments: detail.stops[1].segments, stopDetail: detail.stops[1] });

const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
/* hand-translated from app.wxss + pages/route/index.wxss (1rpx = 0.5px) */
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #faf9f6; color: #1d2420; font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 15px; line-height: 1.65; width: 390px; }
.route-hero { padding: 8px 20px 0; }
.eyebrow { color: #6b726d; font-size: 11px; font-weight: 600; letter-spacing: 0.5px; }
.route-title { font-family: "Songti SC", "SimSun", serif; font-size: 21px; font-weight: 600; margin: 3px 0; }
.route-path { color: #5f6760; font-size: 12px; }
.map-hint { color: #8a918c; font-size: 11px; padding: 7px 20px 6px; }
.route-map { width: 100%; display: block; }
.now-bar { margin: 9px 20px 0; padding: 9px 0 8px; border-top: 1px solid rgba(24,32,29,0.12); }
.now-kicker { color: #6b726d; font-size: 11px; }
.now-title { font-family: "Songti SC", "SimSun", serif; font-size: 19px; font-weight: 600; margin-top: 2px; }
.now-cue { color: #3f4743; font-size: 14px; margin-top: 3px; }
.sheet { margin: 4px 20px 0; padding-bottom: 150px; display: grid; gap: 11px; }
.fact { background: rgba(24,32,29,0.045); border-left: 1.5px solid rgba(24,32,29,0.25); padding: 6px 9px; }
.fact-label { color: #6b726d; font-size: 11px; }
.fact-value { font-weight: 600; font-size: 14px; }
.fact-grid { display: grid; gap: 7px; }
.next-step { padding: 8px 9px; font-size: 14px; line-height: 1.6; color: #27332e; background: rgba(24,32,29,0.045); border-left: 1.5px solid #a83d31; }
.btn-ghost { display: flex; align-items: center; justify-content: center; min-height: 38px; border-radius: 4px; border: 1px solid rgba(24,32,29,0.22); color: #27332e; font-weight: 600; font-size: 14px; }
.sheet-toggle { min-height: 38px; font-size: 13px; }
.transcript-line { padding: 6px 0; font-size: 15px; line-height: 1.8; color: #3f4743; }
.transcript-mark { color: #27332e; font-weight: 600; }
.anchor { border: 1px solid rgba(24,32,29,0.14); border-radius: 4px; padding: 8px 10px; margin-bottom: 8px; }
.anchor-label { color: #6b726d; font-size: 11px; font-weight: 600; }
.anchor-text { font-size: 13px; line-height: 1.7; margin-top: 2px; }
.player-dock { position: fixed; left: 0; right: 0; bottom: 0; background: #faf9f6; border-top: 1px solid rgba(24,32,29,0.14); padding: 6px 20px 8px; width: 390px; }
.dock-main { display: flex; align-items: center; gap: 11px; }
.dock-play { flex: none; min-width: 64px; height: 38px; border-radius: 4px; background: #a83d31; color: #fff; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center; }
.dock-info { flex: 1; min-width: 0; }
.dock-title { font-size: 12px; font-weight: 600; color: #27332e; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.seek-track { height: 4px; background: rgba(24,32,29,0.12); border-radius: 2px; margin: 8px 0 2px; position: relative; }
.seek-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 12%; background: #a83d31; border-radius: 2px; }
.seek-dot { position: absolute; left: 12%; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; background: #a83d31; border-radius: 50%; }
.progress-row { display: flex; justify-content: space-between; color: #6b726d; font-size: 10px; }
.dock-settings { flex: none; padding: 6px 3px; color: #5f6760; font-size: 12px; }
.dock-settings-open { color: #a83d31; }
.dock-panel { border-bottom: 1px solid rgba(24,32,29,0.1); padding: 3px 0 8px; margin-bottom: 6px; display: grid; gap: 7px; }
.panel-row { display: flex; align-items: center; gap: 10px; }
.panel-label { flex: none; width: 48px; color: #6b726d; font-size: 12px; }
.panel-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.chip { padding: 4px 12px; border-radius: 4px; border: 1px solid rgba(24,32,29,0.22); color: #27332e; font-size: 12px; }
.chip-active { background: #a83d31; border-color: #a83d31; color: #fff; }
.dock-error { color: #a83d31; font-size: 12px; padding: 2px 0 5px; }
</style></head><body>
<div class="route-hero">
  <div class="eyebrow">${route.theme}</div>
  <div class="route-title">${route.title}</div>
  <div class="route-path">${route.start} → ${route.end} · ${route.distance} · ${route.stops.length} 个听点 · 语音约 ${audioMinutes} 分钟</div>
</div>
<div class="map-hint">示意地图，非精确比例，不含实时定位。点编号听这一站，点「起」听路线开场。</div>
<canvas id="map" class="route-map" width="780" height="500" style="height:250px"></canvas>
<div class="now-bar">
  <div class="now-kicker">第 2 站 / ${route.stops.length} · 本点语音 ${route.stops[1].duration}</div>
  <div class="now-title">${route.stops[1].title}</div>
  <div class="now-cue">${route.stops[1].cue}</div>
</div>
<div class="sheet">
  <div class="fact-grid">
    <div class="fact"><div class="fact-label">现在站位</div><div class="fact-value">${route.stops[1].location}</div></div>
    
  </div>
  <div class="next-step">下一步：${route.stops[1].next}</div>
  <div class="btn-ghost next-btn">到达下一站：${route.stops[2].title}</div>
  <div class="btn-ghost sheet-toggle" id="toggle">收起文字稿</div>
  <div id="transcript">
    <div class="anchor"><div class="anchor-label">看点提示</div><div class="anchor-text">${detail.stops[1].anchor}</div></div>
    ${detail.stops[1].segments.map((s) => `<div class="transcript-line"><span class="transcript-mark">${fmt((s.seconds != null ? s.seconds : s.minute * 60))} ${s.label}。</span>${s.text}</div>`).join("")}
  </div>
</div>
<div class="player-dock">
  <div class="dock-panel" id="panel" style="display:none">
    <div class="panel-row"><span class="panel-label">倍速</span><span class="panel-chips"><span class="chip">0.75x</span><span class="chip chip-active">1x</span><span class="chip">1.25x</span><span class="chip">1.5x</span></span></div>
    <div class="panel-row"><span class="panel-label">背景音</span><span class="panel-chips"><span class="chip chip-active">开</span></span></div>
    <div class="panel-row"><span class="panel-label">整线</span><span class="panel-chips"><span class="chip">开始整线</span></span></div>
  </div>
  <div class="dock-main">
    <div class="dock-play">播放</div>
    <div class="dock-info">
      <div class="dock-title">${route.stops[1].title}</div>
      <div class="seek-track"><div class="seek-fill"></div><div class="seek-dot"></div></div>
      <div class="progress-row"><span>0:06</span><span>${route.stops[1].duration}</span></div>
    </div>
    <div class="dock-settings" id="settings">设置</div>
  </div>
</div>
<script>
const DATA = ${payload};
const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");
const W = 390, H = 250;
ctx.scale(2, 2); // dpr
const stops = DATA.route.stops;
const xs = stops.map((s) => s.xy[0]);
const ys = stops.map((s) => s.xy[1] - 170);
const minX = Math.max(10, Math.min(...xs) - 170), maxX = Math.min(950, Math.max(...xs) + 170);
const minY = Math.max(0, Math.min(...ys) - 170), maxY = Math.min(680, Math.max(...ys) + 110);
const scale = W / (maxX - minX);
const toC = (x, y) => [(x - minX) * scale, (y - 170 - minY) * scale];
const grad = ctx.createLinearGradient(0, 0, 0, H);
grad.addColorStop(0, "#f8f5ee"); grad.addColorStop(1, "#f0ede4");
ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
const f = (DATA.layout && DATA.layout.features) || {};
const isClosed = (p) => p && p.length >= 4 && Math.hypot(p[p.length-1][0]-p[0][0], p[p.length-1][1]-p[0][1]) < 4;
const drawGroup = (list, fill, stroke, width, dash) => (list || []).forEach((p) => {
  if (!p || p.length < 2) return;
  ctx.beginPath();
  p.forEach((pt, i) => { const [x, y] = toC(pt[0], pt[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  if (isClosed(p) && fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } }
  else { ctx.strokeStyle = stroke || fill; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }
});
drawGroup(f.green, "rgba(119,151,87,0.22)", "rgba(119,151,87,0.4)", 12);
drawGroup(f.water, "rgba(78,140,155,0.25)", "rgba(78,140,155,0.5)", 9);
drawGroup(f.roads, null, "rgba(116,78,54,0.28)", 3.5);
drawGroup(f.rail, null, "rgba(22,33,31,0.3)", 2.5, [7, 6]);
ctx.strokeStyle = "#a83d31"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
ctx.beginPath();
stops.forEach((s, i) => { const [x, y] = toC(s.xy[0], s.xy[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
ctx.stroke();
const first = toC(stops[0].xy[0], stops[0].xy[1]);
ctx.beginPath(); ctx.arc(first[0] - 20, first[1] - 16, 9, 0, 7); ctx.fillStyle = "#27332e"; ctx.fill();
ctx.fillStyle = "#fff"; ctx.font = "bold 8px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("起", first[0] - 20, first[1] - 16);
const pts = stops.map((s, i) => {
  const [x, y] = toC(s.xy[0], s.xy[1]);
  const active = i === 1;
  if (active) { ctx.beginPath(); ctx.arc(x, y, 13.5, 0, 7); ctx.strokeStyle = "#a83d31"; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(x, y, active ? 11 : 10, 0, 7);
  ctx.fillStyle = active ? "#a83d31" : "#fff"; ctx.strokeStyle = "#16211f"; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
  ctx.fillStyle = active ? "#fff" : "#16211f"; ctx.font = "bold 8px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(i + 1), x, y);
  ctx.font = "7px sans-serif"; ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,250,238,0.92)";
  ctx.strokeText(s.title, x + 14, y + 3); ctx.fillStyle = "#33413d"; ctx.textAlign = "left"; ctx.fillText(s.title, x + 14, y + 3);
  return { x, y };
});
const here = pts[1];
ctx.fillStyle = "#16211f"; ctx.beginPath(); ctx.roundRect(Math.min(here.x + 13, W - 50), Math.max(here.y - 40, 10), 38, 13, 6); ctx.fill();
ctx.fillStyle = "#f4f1e9"; ctx.font = "7px sans-serif"; ctx.textAlign = "center"; ctx.fillText("当前站", Math.min(here.x + 13, W - 50) + 19, Math.max(here.y - 40, 10) + 7);
ctx.beginPath(); ctx.arc(W - 17, 17, 10, 0, 7); ctx.fillStyle = "rgba(255,250,238,0.6)"; ctx.fill(); ctx.strokeStyle = "rgba(22,33,31,0.3)"; ctx.stroke();
ctx.fillStyle = "#16211f"; ctx.font = "bold 6px sans-serif"; ctx.fillText("N", W - 17, 27);
if (location.hash === "#settings") { document.getElementById("panel").style.display = "grid"; document.getElementById("settings").classList.add("dock-settings-open"); }
if (location.hash === "#collapsed") { document.getElementById("transcript").style.display = "none"; document.getElementById("toggle").textContent = "查看文字稿"; }
</script></body></html>`;

const out = path.resolve(import.meta.dirname, "route-preview-20260909-v01.html");
fs.writeFileSync(out, html, "utf8");
console.log(out);
