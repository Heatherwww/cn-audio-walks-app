// 2026-09-14 v03 preview: six-stop yungang (20260914-full-v02 / manuscript v04).
// Usage: node temp/qa/gen-route-preview-20260914-v03.mjs [stopIndex]   (default 2 = 第6窟)
// Mirrors the updated route page WXML/WXSS (compact
// header meta, prefix-free chapter rows, active-chapter highlight). DOM
// approximates WXML (rpx->px, ~0.5x); the map is drawn by the ACTUAL
// pages/route/index.js (onLoad -> loadDetail -> renderMapCanvas) on a real
// <canvas> in headless Edge, and the active chapter comes from the page's own
// updateActiveChapter() running against real data/time.
// Approximation only — not the WeChat renderer.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const pageJs = read("miniprogram/miniprogram/pages/route/index.js");
const storeSrc = read("miniprogram/miniprogram/data/routes.js");
const detail = JSON.parse(read("miniprogram-data/yungang.json"));
const store = (() => { const m = { exports: {} }; new Function("module", "exports", storeSrc)(m, m.exports); return m.exports; })();
const route = store.routes.find((r) => r.id === "yungang");
const audio = route.audio;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const audioMinutes = Math.floor((Object.values(audio.stops).reduce((a, b) => a + b.durationSeconds, 0) + audio.intro.durationSeconds) / 60);
route.stops.forEach((s, i) => { s.duration = fmt(audio.stops[String(i)].durationSeconds); });
const STOP = Math.max(0, Math.min(5, Number(process.argv[2] ?? 2)));
const stripPrefix = (t) => String(t || "").replace(/^\s*\d+(?:\.\d+)*[\s.、\-]*/, "");

const css = `
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #faf9f6; color: #1d2420; font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 15px; line-height: 1.65; }
.route-hero { padding: 8px 20px 0; }
.eyebrow { color: #6b726d; font-size: 11px; font-weight: 600; letter-spacing: 0.5px; }
.route-title { font-family: "Songti SC", "SimSun", serif; font-size: 21px; font-weight: 600; margin: 3px 0; }
.route-path { color: #5f6760; font-size: 12px; }
.route-meta { display: flex; flex-wrap: wrap; gap: 4px 8px; margin-top: 6px; }
.route-meta-item { white-space: nowrap; color: #27332e; font-size: 12px; font-weight: 600; background: rgba(24,32,29,0.045); border-radius: 4px; padding: 3px 9px; }
.map-hint { color: #8a918c; font-size: 11px; padding: 7px 20px 2px; }
.intro-link { color: #27332e; font-size: 13px; font-weight: 600; padding: 3px 20px 6px; text-decoration: underline; text-underline-offset: 3px; }
.route-map { width: 100%; display: block; }
.now-bar { margin: 9px 20px 0; padding: 9px 0 8px; border-top: 1px solid rgba(24,32,29,0.12); }
.now-kicker { color: #6b726d; font-size: 11px; }
.now-title { font-family: "Songti SC", "SimSun", serif; font-size: 19px; font-weight: 600; margin-top: 2px; }
.now-cue { color: #3f4743; font-size: 14px; margin-top: 3px; }
.sheet { margin: 4px 20px 0; padding-bottom: 150px; display: grid; gap: 11px; }
.notice { color: #6b726d; font-size: 13px; padding: 8px 0; }
.notice-error { color: #a83d31; }
.fact { background: rgba(24,32,29,0.045); border-left: 1.5px solid rgba(24,32,29,0.25); padding: 6px 9px; }
.fact-label { color: #6b726d; font-size: 11px; }
.fact-value { font-weight: 600; font-size: 14px; }
.next-step { padding: 8px 9px; font-size: 14px; line-height: 1.6; color: #27332e; background: rgba(24,32,29,0.045); border-left: 1.5px solid #a83d31; }
.btn-ghost { display: flex; align-items: center; justify-content: center; min-height: 38px; border-radius: 4px; border: 1px solid rgba(24,32,29,0.22); color: #27332e; font-weight: 600; font-size: 14px; }
.sheet-toggle { min-height: 38px; font-size: 13px; }
.transcript-line { padding: 6px 0; font-size: 15px; line-height: 1.8; color: #3f4743; }
.transcript-mark { color: #27332e; font-weight: 600; }
.sources { border-top: 1px solid rgba(24,32,29,0.12); margin-top: 8px; padding-top: 7px; }
.sources-label { color: #6b726d; font-size: 11px; font-weight: 600; }
.sources-item { color: #8a918c; font-size: 11px; line-height: 1.6; margin-top: 3px; overflow-wrap: anywhere; }
.player-dock { position: fixed; left: 0; right: 0; bottom: 0; background: #faf9f6; border-top: 1px solid rgba(24,32,29,0.14); padding: 6px 20px 8px; }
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
.chapter-list { border-top: 1px solid rgba(24,32,29,0.12); border-bottom: 1px solid rgba(24,32,29,0.12); padding: 7px 0; }
.chapter-list-head { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 3px; font-weight: 600; }
.chapter-list-note { color: #6b726d; font-size: 10px; font-weight: 400; }
.chapter-item { display: grid; grid-template-columns: 36px minmax(0,1fr) 44px; align-items: center; gap: 6px; min-height: 44px; padding: 6px 4px; color: #3f4743; border-left: 2px solid transparent; }
.chapter-item-time { color: #8a918c; font-size: 10px; font-variant-numeric: tabular-nums; }
.chapter-item-duration { color: #5f6760; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; text-align: right; }
.chapter-item-title { min-width: 0; line-height: 1.5; }
.chapter-item-active { background: rgba(168,61,49,0.07); border-left-color: #a83d31; }
.chapter-item-active .chapter-item-title { color: #27332e; font-weight: 600; }
`;

const stop = route.stops[STOP];
const segmentsHtml = detail.stops[STOP].segments
  .map((s) => `<div class="transcript-line"><span class="transcript-mark">${fmt(s.seconds ?? s.minute * 60)} ${s.title || s.label}。</span>${s.bodyText || s.text}</div>`)
  .join("");
const chapterListHtml = detail.stops[STOP].segments
  .map((s) => `<div class="chapter-item" data-seconds="${s.seconds}"><span class="chapter-item-time">${fmt(s.seconds)}</span><span class="chapter-item-title">${stripPrefix(s.title)}</span><span class="chapter-item-duration">${fmt(s.durationSec)}</span></div>`)
  .join("");
const sourcesHtml = (detail.sources || [])
  .map((s) => `<div class="sources-item">${s.supports} · ${s.url}</div>`)
  .join("") + (route.coverCredit ? `<div class="sources-item">路线封面 · ${route.coverCredit}</div>` : "");
const factHtml = stop.location
  ? `<div class="fact"><div class="fact-label">现在站位</div><div class="fact-value">${stop.location}</div></div>`
  : "";

const dom = `
<div class="route-hero">
  <div class="eyebrow">${route.theme}</div>
  <div class="route-title">${route.title}</div>
  <div class="route-path">${route.start} → ${route.end}</div>
  <div class="route-meta"><span class="route-meta-item">${audioMinutes} 分钟讲解</span><span class="route-meta-item">${route.stops.length} 站</span></div>
</div>
<div class="map-hint">路线示意 · 以现场标识为准</div>
<div class="intro-link">听路线开场 · ${fmt(audio.intro.durationSeconds)}</div>
<canvas id="routeMap" class="route-map"></canvas>
<div class="now-bar">
  <div class="now-kicker">第 ${STOP + 1} 站 / ${route.stops.length} · 本点语音 ${stop.duration}</div>
  <div class="now-title">${stop.title}</div>
  <div class="now-cue">${stop.cue}</div>
</div>
<div class="sheet">
  <div id="errBlock" style="display:none">
    <div class="notice notice-error">内容服务返回 500</div>
    <div class="btn-ghost">重新加载内容</div>
  </div>
  <div id="normalBlock">
    ${factHtml}
    <div class="chapter-list"><div class="chapter-list-head"><span>章节目录</span><span class="chapter-list-note">点击播放</span></div>${chapterListHtml}</div>
    <div class="next-step">下一步：${stop.next}</div>
    <div class="btn-ghost next-btn">到达下一站：${route.stops[STOP + 1].title}</div>
    <div class="btn-ghost sheet-toggle" id="toggleLabel">收起文字稿</div>
    <div id="transcript">
      ${segmentsHtml}
      <div class="sources"><div class="sources-label">资料来源</div>${sourcesHtml}</div>
    </div>
  </div>
</div>
<div class="player-dock">
  <div class="dock-panel" id="panel" style="display:none">
    <div class="panel-row"><span class="panel-label">倍速</span><span class="panel-chips"><span class="chip">0.75x</span><span class="chip chip-active">1x</span><span class="chip">1.25x</span><span class="chip">1.5x</span></span></div>
    <div class="panel-row"><span class="panel-label">背景音</span><span class="panel-chips"><span class="chip chip-active">开</span></span></div>
    <div class="panel-row"><span class="panel-label">整线</span><span class="panel-chips"><span class="chip">开始整线</span></span></div>
  </div>
  <div class="dock-error" id="dockErr" style="display:none">音频加载失败，请点击播放重试</div>
  <div class="dock-main">
    <div class="dock-play">播放</div>
    <div class="dock-info">
      <div class="dock-title">${stop.title}</div>
      <div class="seek-track"><div class="seek-fill"></div><div class="seek-dot"></div></div>
      <div class="progress-row"><span>0:06</span><span>${stop.duration}</span></div>
    </div>
    <div class="dock-settings" id="settings">设置</div>
  </div>
</div>
`;

const harness = `
const STORE_DATA = ${JSON.stringify({ routes: [route], cities: [{ id: "datong", ambientTrack: 1 }] })};
const DETAIL = ${JSON.stringify(detail)};
const canvas = document.getElementById("routeMap");
const audioStub = { src: "", currentTime: 0, stop() {}, pause() {}, play() {}, destroy() {}, seek() {}, onTimeUpdate() {}, onEnded() {}, onError() {}, onCanplay() {}, playbackRate: 1 };
const wx = {
  createInnerAudioContext: () => Object.assign({}, audioStub),
  createSelectorQuery: () => ({ in: () => ({ select: () => ({ fields: () => ({ exec: (cb) => cb([{ node: canvas, width: canvas.clientWidth || window.innerWidth }]) }) }) }) }),
  getWindowInfo: () => ({ pixelRatio: 2 }),
  setNavigationBarTitle() {},
  showToast() {},
  request: (opts) => opts.success({ statusCode: 200, data: JSON.parse(JSON.stringify(DETAIL)) })
};
const getApp = () => ({ globalData: { cdnBases: [""], cdnIndex: 0, devBaseUrl: "" }, cdnUrl: (p) => p, rotateCdn: () => false });
const require = (name) => name.includes("routes.js") ? STORE_DATA : {};
let pageDef;
const Page = (d) => { pageDef = d; };
${pageJs}
const page = Object.assign({}, pageDef);
page.data = JSON.parse(JSON.stringify(pageDef.data));
page.setData = (next) => { Object.assign(page.data, next); };
page.onLoad({ route: "yungang" });
page.setData({ stopIndex: ${STOP}, introSelected: false });
canvas.style.height = page.data.mapHeight + "px";
page.renderMapCanvas();
// Active chapter comes from the page's own logic against the real loaded
// asset and a real playback position (0:06 into the stop asset).
page.currentPath = page.data.route.audio.stops[String(${STOP})].src;
page.setData({ playingMode: "stop", durationSec: page.data.route.audio.stops[String(${STOP})].durationSeconds });
page.setProgress(6);
if (page.data.activeChapterSec != null) {
  document.querySelectorAll(".chapter-item").forEach((el) => {
    if (Number(el.dataset.seconds) === page.data.activeChapterSec) el.classList.add("chapter-item-active");
  });
}
const hash = location.hash;
if (hash === "#collapsed") { document.getElementById("transcript").style.display = "none"; document.getElementById("toggleLabel").textContent = "查看文字稿"; }
if (hash === "#settings") { document.getElementById("panel").style.display = "grid"; document.getElementById("settings").classList.add("dock-settings-open"); }
if (hash === "#error") {
  document.getElementById("errBlock").style.display = "block";
  document.getElementById("normalBlock").style.display = "none";
  document.getElementById("dockErr").style.display = "block";
}
`;

const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}</style></head><body>${dom}<pre id="debug" style="color:#a83d31;font-size:12px;padding:4px 20px"></pre><script>try{${harness}}catch(e){document.getElementById("debug").textContent="HARNESS: "+(e&&e.stack||e);}</script></body></html>`;

const out = path.resolve(import.meta.dirname, `route-preview-20260914-v03-stop${STOP + 1}.html`);
fs.writeFileSync(out, html, "utf8");
console.log(out);
