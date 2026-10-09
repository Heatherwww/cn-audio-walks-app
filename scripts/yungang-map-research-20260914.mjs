#!/usr/bin/env node
// yungang-map-research-20260914.mjs — 一次性研究脚本: 拉取云冈区域 OSM 原始几何
// (Overpass, ODbL © OpenStreetMap contributors), 存 data/geo-source/yungang-osm-raw-20260914.json。
// 429: 优先服从 Retry-After; 否则 5/10/20/30 分钟退避 (cap 30), 不立即重试。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "data", "geo-source");
const RAW_PATH = path.join(OUT_DIR, "yungang-osm-raw-20260914.json");
const STATUS_PATH = path.join(OUT_DIR, "yungang-map-research-status-20260914.json");

// 研究范围: 景区 + 游客中心 + 十里河 (南 40.098, 西 113.118, 北 40.118, 东 113.148)
const BBOX = "40.098,113.118,40.118,113.148";
const QUERY = `[out:json][timeout:60];
(
  node["tourism"](${BBOX}); way["tourism"](${BBOX}); relation["tourism"](${BBOX});
  node["historic"](${BBOX}); way["historic"](${BBOX}); relation["historic"](${BBOX});
  node["amenity"](${BBOX}); way["amenity"](${BBOX});
  node["name"~"窟|云冈|武州|武周|佛"](${BBOX}); way["name"~"窟|云冈|武州|武周|佛"](${BBOX}); relation["name"~"窟|云冈|武州|武周|佛"](${BBOX});
  node["natural"](${BBOX}); way["natural"](${BBOX}); relation["natural"](${BBOX});
  way["waterway"](${BBOX}); relation["waterway"](${BBOX});
  way["highway"](${BBOX});
  way["building"](${BBOX}); relation["building"](${BBOX});
  way["leisure"](${BBOX}); relation["leisure"](${BBOX});
  way["landuse"](${BBOX}); relation["landuse"](${BBOX});
  way["railway"](${BBOX});
  node["entrance"](${BBOX});
  way["barrier"](${BBOX});
  node["man_made"](${BBOX}); way["man_made"](${BBOX});
  node["shop"](${BBOX});
);
out geom;`;

const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.nchc.org.tw/api/interpreter",
];
const UA = "cn-audio-walks-yungang-map-research/1.0 (local data script)";
const BACKOFF_MIN = [5, 10, 20, 30]; // cap 30

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function writeStatus(obj) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(STATUS_PATH, JSON.stringify({ updatedAt: new Date().toISOString(), ...obj }, null, 1));
}

async function tryMirror(mirror) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 90000);
  try {
    const res = await fetch(mirror, {
      method: "POST",
      signal: ac.signal,
      headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
      body: "data=" + encodeURIComponent(QUERY),
    });
    if (res.status === 429) {
      const e = new Error("HTTP 429");
      e.status = 429;
      e.retryAfter = res.headers.get("retry-after");
      throw e;
    }
    if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.status = res.status; throw e; }
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  writeStatus({ state: "running", step: "overpass", mirror: null });
  let attempt = 0;
  for (;;) {
    const mirror = MIRRORS[attempt % MIRRORS.length];
    try {
      console.log(`overpass ${mirror} (attempt ${attempt + 1})`);
      const j = await tryMirror(mirror);
      if (!j || !Array.isArray(j.elements)) throw new Error("bad response");
      fs.writeFileSync(RAW_PATH, JSON.stringify(j));
      const kinds = {};
      for (const el of j.elements) {
        const t = el.tags || {};
        const k = t.highway ? "highway" : t.building ? "building" : t.natural ? "natural:" + t.natural
          : t.waterway ? "waterway" : t.tourism ? "tourism:" + t.tourism : t.historic ? "historic:" + t.historic
          : t.amenity ? "amenity:" + t.amenity : t.leisure ? "leisure" : t.landuse ? "landuse:" + t.landuse
          : t.railway ? "railway" : t.barrier ? "barrier" : t.man_made ? "man_made" : t.entrance ? "entrance" : t.shop ? "shop" : "other";
        kinds[k] = (kinds[k] || 0) + 1;
      }
      console.log(`elements: ${j.elements.length}`);
      console.log(JSON.stringify(kinds, null, 1));
      writeStatus({ state: "done", elements: j.elements.length, kinds });
      return;
    } catch (e) {
      if (e.status === 429) {
        const waitMin = e.retryAfter && Number(e.retryAfter) > 0
          ? Math.min(30, Math.ceil(Number(e.retryAfter) / 60))
          : BACKOFF_MIN[Math.min(attempt, BACKOFF_MIN.length - 1)];
        console.error(`HTTP 429 — cooldown ${waitMin}min (Retry-After: ${e.retryAfter || "none"})`);
        writeStatus({ state: "cooldown-429", retryAfter: e.retryAfter || null, resumeAt: new Date(Date.now() + waitMin * 60000).toISOString(), pending: "overpass query", attempt });
        await sleep(waitMin * 60000);
        attempt += 1;
        continue;
      }
      console.error(`mirror failed: ${e.message}`);
      attempt += 1;
      if (attempt >= MIRRORS.length * 2) {
        writeStatus({ state: "failed", error: e.message, pending: "overpass query" });
        process.exit(1);
      }
      await sleep(3000);
    }
  }
})().catch((e) => { writeStatus({ state: "failed", error: String(e) }); console.error(e); process.exit(1); });
