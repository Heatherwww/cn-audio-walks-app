#!/usr/bin/env node
// M02 嘉峪关地理样板生成脚本（可复现，不联网）
// 输入：fort-osm-20261220.json（Codex 已下载的 OSM map.json 快照，ODbL）
// 输出：data-expansion/maps-gansu-20261220-v01/fort/route-layout/route-layout.json
// 用法：node data-expansion/maps-gansu-20261220-v01/fort/generate-fort-layout.mjs
// 投影：WGS84 等距近似（equirectangular approximation），以 ROI 中心为原点，
//   mx = (lon-lon0)*111320*cos(lat0)，my = (lat-lat0)*110540，北向上（y 翻转）。

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const SRC = resolve(here, "fort-osm-20261220.json");
const OUT = resolve(here, "route-layout/route-layout.json");

const CANVAS = [960, 680];
const MARGIN = 118; // px
const CLIP_RADIUS_M = 500; // 以五站中心为圆心裁剪过远地物

// 五站顺序：东闸门、光化门、东瓮城、游击将军府、嘉峪关门
const STOP_WAYS = [98947098, 98947103, 715532123, 689562977, 98947113];

const data = JSON.parse(readFileSync(SRC, "utf8"));
const nodes = new Map();
const ways = [];
for (const e of data.elements) {
  if (e.type === "node") nodes.set(e.id, [e.lon, e.lat]);
  else if (e.type === "way") ways.push(e);
}

const wayCoords = (w) => w.nodes.map((id) => nodes.get(id)).filter(Boolean);
const centroid = (pts) => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];

// --- 五站：取各 way 自身节点均值为中心代表地物 ---
const stops = STOP_WAYS.map((id) => {
  const w = ways.find((x) => x.id === id);
  if (!w) throw new Error(`way/${id} 不在快照中`);
  const pts = wayCoords(w);
  const [lon, lat] = centroid(pts);
  return {
    label: w.tags?.name ?? `way/${id}`,
    osmId: `way/${id}`,
    lon: +lon.toFixed(7),
    lat: +lat.toFixed(7),
    method: "osm-way-node-centroid",
    confident: true, // 仅表示地物与站名匹配，不代表可站立点或导航已核实
  };
});

// --- 裁剪窗口：五站中心 + 半径 500 m ---
const stopCenterLon = stops.reduce((s, x) => s + x.lon, 0) / stops.length;
const stopCenterLat = stops.reduce((s, x) => s + x.lat, 0) / stops.length;
const mPerDegLon = 111320 * Math.cos((stopCenterLat * Math.PI) / 180);
const mPerDegLat = 110540;
const inClip = ([lon, lat]) => {
  const dx = (lon - stopCenterLon) * mPerDegLon;
  const dy = (lat - stopCenterLat) * mPerDegLat;
  return dx * dx + dy * dy <= CLIP_RADIUS_M * CLIP_RADIUS_M;
};

// --- 分类：walls / buildings / roads（只收真实 OSM 地物，不虚构） ---
function classify(tags = {}) {
  if (tags.barrier === "city_wall" || tags.barrier === "wall") return "walls";
  if (tags.historic === "citywalls" || tags.historic === "castle") return "walls";
  if (tags.building) return "buildings";
  if (tags.highway) return "roads";
  return null;
}
const buckets = { walls: [], buildings: [], roads: [] };
for (const w of ways) {
  const kind = classify(w.tags);
  if (!kind) continue;
  const pts = wayCoords(w);
  if (!pts.length || !pts.some(inClip)) continue; // 整条线在裁剪窗外则裁掉
  buckets[kind].push(pts);
}

// Fit the stop extent. Feature paths can extend beyond the viewport.
const minX = Math.min(...stops.map(s => s.lon)), maxX = Math.max(...stops.map(s => s.lon));
const minY = Math.min(...stops.map(s => s.lat)), maxY = Math.max(...stops.map(s => s.lat));
const geoFit = { minX: 0, minY: 0, maxX: 960, maxY: 680 };

// --- 投影 + 适配画布（统一比例、居中、北向上） ---
const lon0 = (minX + maxX) / 2, lat0 = (minY + maxY) / 2;
const fitMPerDegLon = 111320 * Math.cos((lat0 * Math.PI) / 180);
const toMeters = ([lon, lat]) => [(lon - lon0) * fitMPerDegLon, (lat - lat0) * mPerDegLat];
const wM = (maxX - minX) * fitMPerDegLon, hM = (maxY - minY) * mPerDegLat;
const scale = Math.min((CANVAS[0] - 2 * MARGIN) / wM, (CANVAS[1] - 2 * MARGIN) / hM);
const toPx = (lonLat) => {
  const [mx, my] = toMeters(lonLat);
  return [
    +(CANVAS[0] / 2 + mx * scale).toFixed(1),
    +(CANVAS[1] / 2 - my * scale).toFixed(1), // 北向上
  ];
};

const features = {};
for (const kind of Object.keys(buckets))
  features[kind] = buckets[kind].map((line) => line.map(toPx));

const out = {
  "jiayuguan-fort": {
    candidate: true,
    confident: 0.8,
    introXy: [690, 70],
    navigationVerified: false,
    canvas: CANVAS,
    projection: {
      method: "wgs84-equirectangular-approx",
      origin: [+lon0.toFixed(7), +lat0.toFixed(7)],
      metersPerDegLon: +fitMPerDegLon.toFixed(1),
      metersPerDegLat: mPerDegLat,
      metersPerPixel: +(1 / scale).toFixed(3),
      northUp: true,
    },
    geoFit,
    stopsXy: stops.map((s) => toPx([s.lon, s.lat])),
    stops,
    features,
    source: {
      file: "fort-osm-20261220.json",
      osmBbox: [data.bounds.minlon, data.bounds.minlat, data.bounds.maxlon, data.bounds.maxlat],
      clipRadiusM: CLIP_RADIUS_M,
      license: "ODbL (c) OpenStreetMap contributors",
      queried: "2026-12-20",
    },
    note: "编号标示地物大致位置，虚线只表示讲解顺序。请按现场标识通行。",
  },
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n", "utf8");
console.log("written", OUT);
console.log("stops", stops.map((s) => `${s.label}(${s.osmId})`).join(", "));
console.log("features", Object.fromEntries(Object.entries(features).map(([k, v]) => [k, v.length])));
