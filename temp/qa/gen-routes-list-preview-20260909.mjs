// Routes-list (city page) preview: DOM approximation of pages/routes WXML/WXSS
// with the real data/routes.js payload and the real cover JPEG. Approximation
// only — not the WeChat renderer.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const storeSrc = read("miniprogram/miniprogram/data/routes.js");
const store = (() => { const m = { exports: {} }; new Function("module", "exports", storeSrc)(m, m.exports); return m.exports; })();
const city = store.cities.find((c) => c.id === "datong");
const routes = store.routes.filter((r) => r.cityId === "datong");

const css = `
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #faf9f6; color: #1d2420; font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 15px; line-height: 1.65; }
.city-hero { padding: 8px 20px 0; }
.eyebrow { color: #6b726d; font-size: 11px; font-weight: 600; letter-spacing: 0.5px; }
.city-title { font-family: "Songti SC", "SimSun", serif; font-size: 24px; font-weight: 600; margin: 3px 0; }
.city-overview { color: #5f6760; font-size: 12px; }
.section-label { padding: 14px 20px 8px; color: #6b726d; font-size: 12px; font-weight: 600; }
.route-list { display: grid; gap: 10px; padding: 0 20px 30px; }
.card { background: #fff; border: 1px solid rgba(24,32,29,0.1); border-radius: 8px; padding: 12px 14px; }
.route-cover { display: block; width: 100%; height: 110px; object-fit: cover; border-radius: 4px; margin-bottom: 7px; }
.route-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.route-title { font-size: 17px; font-weight: 600; }
.route-audio { color: #6b726d; font-size: 11px; flex: none; }
.route-theme { color: #5f6760; font-size: 12px; margin-top: 2px; }
.route-path { color: #3f4743; font-size: 12px; margin-top: 3px; }
.route-metrics { color: #8a918c; font-size: 11px; margin-top: 3px; }
`;

const cards = routes.map((r) => `
<div class="card route-card">
  ${r.coverImage ? `<img class="route-cover" src="../../miniprogram/miniprogram/${r.coverImage}" />` : ""}
  <div class="route-top"><div class="route-title">${r.title}</div><div class="route-audio">${r.audioMinutes} 分钟语音</div></div>
  <div class="route-theme">${r.theme}</div>
  <div class="route-path">${r.start} → ${r.end}</div>
  <div class="route-metrics">${r.stops.length} 点 · ${r.distance} · ${r.bestTime}</div>
</div>`).join("");

const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}</style></head><body>
<div class="city-hero">
  <div class="eyebrow">目的地 · ${routes.length} 个景点/片区</div>
  <div class="city-title">${city.name}</div>
  <div class="city-overview">${city.overview}</div>
</div>
<div class="section-label">选择一条路线，进入地图</div>
<div class="route-list">${cards}</div>
</body></html>`;

const out = path.resolve(import.meta.dirname, "routes-list-preview-20260909-v01.html");
fs.writeFileSync(out, html, "utf8");
console.log(out);
