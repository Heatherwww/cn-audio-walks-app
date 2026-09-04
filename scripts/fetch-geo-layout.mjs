#!/usr/bin/env node
// fetch-geo-layout.mjs — 拉取真实地理坐标 + 生成真实布局底图
//
// 用法:
//   node scripts/fetch-geo-layout.mjs              # 全流程: 地理编码 -> 布局
//   node scripts/fetch-geo-layout.mjs --geo-only   # 只做地理编码 (data/stop-geo.json)
//   node scripts/fetch-geo-layout.mjs --layout-only# 只做布局 (data/route-layout.json, 需已有 stop-geo.json)
//   node scripts/fetch-geo-layout.mjs --anchor-only# 第二轮: 给缺失路线补 anchorOnly 锚点底图 (合并写回)
//   node scripts/fetch-geo-layout.mjs --force      # 忽略缓存重跑
//
// 断点续跑: 中间结果存 data/.geo-cache.json (wiki/nominatim 查询级 + overpass 路线级)。
// 限速: wikipedia ~150ms, nominatim 1s, overpass 串行(失败换镜像, 重试2次)。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CACHE_PATH = path.join(DATA_DIR, '.geo-cache.json');
const GEO_PATH = path.join(DATA_DIR, 'stop-geo.json');
const LAYOUT_PATH = path.join(DATA_DIR, 'route-layout.json');

const routes = require(path.join(ROOT, 'miniprogram/miniprogram/data/routes.js')).routes;

const UA = 'cn-audio-walks-geo-layout/1.0 (local data script)';
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.nchc.org.tw/api/interpreter',
];

// 城市中心 (校验用: 同城点位应聚成一团)
const CITY_CENTER = {
  datong: [40.09, 113.3], jinzhong: [37.687, 112.736], taiyuan: [37.87, 112.549],
  xinzhou: [38.417, 112.734], shuozhou: [39.331, 112.433], yuncheng: [35.026, 111.008],
  beijing: [39.904, 116.407], shanghai: [31.23, 121.474], xian: [34.341, 108.94],
  chengdu: [30.573, 104.067], hangzhou: [30.274, 120.155], suzhou: [31.299, 120.585],
  nanjing: [32.06, 118.797], guilin: [25.274, 110.29], chongqing: [29.563, 106.551],
  guangzhou: [23.129, 113.264],
};

// 画布参数: 与现有手工 xy 同一 960x680 坐标空间, 留边距 170px
const CANVAS_W = 960, CANVAS_H = 680;
const CONTENT = { x0: 170, y0: 170, x1: 790, y1: 510 }; // 620 x 340
const CONTENT_CX = (CONTENT.x0 + CONTENT.x1) / 2; // 480
const CONTENT_CY = (CONTENT.y0 + CONTENT.y1) / 2; // 340

const args = process.argv.slice(2);
const GEO_ONLY = args.includes('--geo-only');
const LAYOUT_ONLY = args.includes('--layout-only');
const ANCHOR_ONLY = args.includes('--anchor-only');
const FORCE = args.includes('--force');

// ---------- 工具 ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, { headers = {}, timeoutMs = 20000, method = 'GET', body } = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method, body, signal: ac.signal,
      headers: { 'User-Agent': UA, ...headers },
    });
    if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.status = res.status; throw e; }
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000, toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const inChina = (lat, lon) => lat >= 18 && lat <= 54 && lon >= 73 && lon <= 135;

// ---------- 缓存 ----------
let cache = { wiki: {}, nominatim: {}, overpass: {} };
if (!FORCE && fs.existsSync(CACHE_PATH)) {
  try { cache = { ...cache, ...JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8')) }; } catch {}
}
let cacheDirty = false, lastCacheWrite = 0;
function saveCache(immediate = false) {
  cacheDirty = true;
  const now = Date.now();
  if (!immediate && now - lastCacheWrite < 3000) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache));
  lastCacheWrite = now; cacheDirty = false;
}

// ---------- 限速 (自适应: 遇 429 暂停 wiki 10 分钟) ----------
let lastWiki = 0, lastNom = 0, wikiGap = 400, wikiBlockedUntil = 0;
async function wikiThrottle() { const w = wikiGap - (Date.now() - lastWiki); if (w > 0) await sleep(w); lastWiki = Date.now(); }
async function nomThrottle() { const w = 1050 - (Date.now() - lastNom); if (w > 0) await sleep(w); lastNom = Date.now(); }

// ---------- 地理编码 ----------
// zh.wikipedia: 先 search 找词条再取坐标 (generator=search + prop=coordinates 一次完成)
// 注意: 只有拿到正常 HTTP 响应才写缓存; 网络错误/429 不缓存 (下次跑会重试)
async function wikiGeo(query) {
  if (query in cache.wiki) return cache.wiki[query];
  if (Date.now() < wikiBlockedUntil) return null; // 熔断中: wiki 暂停, 交给 nominatim/parent
  const url = 'https://zh.wikipedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: query,
    gsrlimit: '5', prop: 'coordinates', colimit: '5', redirects: '1', maxlag: '5',
  });
  const pick = (j) => {
    const pages = j?.query?.pages ? Object.values(j.query.pages) : [];
    pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    for (const p of pages) {
      const c = p.coordinates?.[0];
      if (c && inChina(c.lat, c.lon)) return { lat: c.lat, lon: c.lon, label: p.title };
    }
    return null;
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    await wikiThrottle();
    try {
      const out = pick(await fetchJson(url));
      cache.wiki[query] = out; saveCache();
      return out;
    } catch (e) {
      if (e.status === 429 || e.status === 503) {
        wikiBlockedUntil = Date.now() + 10 * 60 * 1000;
        console.error(`  wiki ${e.status} "${query}" — IP 被限流, wiki 熔断 10 分钟`);
        return null; // 不缓存
      }
      console.error(`  wiki 查询失败 "${query}": ${e.message}`);
      await sleep(1000);
    }
  }
  console.error(`  wiki 放弃 "${query}" (不缓存, 可断点重跑)`);
  return null;
}

async function nominatimGeo(query, multi = false) {
  // multi=true 时需要 cands 数组; 旧缓存(单条格式)在 multi 模式下重查覆盖
  const cached = query in cache.nominatim ? cache.nominatim[query] : undefined;
  if (cached !== undefined && (!multi || !cached || cached.cands)) return cached;
  const url = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({
    q: query, format: 'json', limit: multi ? '3' : '1',
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    await nomThrottle();
    try {
      const arr = await fetchJson(url, { headers: { Referer: 'https://localhost/' } });
      const valid = (Array.isArray(arr) ? arr : [])
        .filter((h) => inChina(+h.lat, +h.lon))
        .map((h) => ({
          lat: +h.lat, lon: +h.lon,
          label: String(h.display_name || '').slice(0, 80),
          cls: h.class, type: h.type, addresstype: h.addresstype,
        }));
      const out = valid.length ? { ...valid[0], cands: valid } : null;
      cache.nominatim[query] = out; saveCache();
      return out;
    } catch (e) {
      console.error(`  nominatim 查询失败 "${query}": ${e.message}, 退避重试`);
      await sleep(2000 * (attempt + 1));
    }
  }
  console.error(`  nominatim 放弃 "${query}" (不缓存, 可断点重跑)`);
  return null;
}

// 行政区类命中 (区/县/市边界) 的质心往往偏离景点, 仅在没有实体候选时接受
const ADMIN_ADDRESSTYPE = new Set(['state', 'province', 'county', 'city', 'town', 'municipality',
  'district', 'borough', 'quarter', 'neighbourhood', 'city_block', 'country']);
function pickCandidate(hit, cores) {
  if (!hit) return null;
  const cands = hit.cands || [hit];
  const ok = cands.filter((c) => nameOk(c.label, cores));
  if (!ok.length) return null;
  const feat = ok.filter((c) => c.cls !== 'boundary' && !(c.addresstype && ADMIN_ADDRESSTYPE.has(c.addresstype)));
  return feat[0] || ok[0];
}

// 远程锚点 (距市中心 50-300km) 名称要求更严: 强包含 或 归一化后最长公共子串 >=3
function remoteAccept(label, core) {
  if (strongMatch(label, core)) return true;
  const a = normName(String(label || '').split(/[,(，]/)[0]);
  const b = normName(core);
  return a.length >= 3 && b.length >= 3 && lcsLen(a, b) >= 3;
}

// 路线主景点名: 剥掉「半日线/漫步/听走线」等后缀
function anchorNames(title) {
  const names = [];
  let t = title.replace(/[（(][^)）]*[)）]/g, '').trim();
  if (t) names.push(t);
  let prev = '';
  while (t && t !== prev) {
    prev = t;
    t = t.replace(/(半日|一日|漫步|慢行|慢走|听走|步行|精华|深度|漫游|祭天|生活|山水|故事|规制|遗珠|登高|远望|听钟|借景|深院|古建|建筑|艺术|壁画|彩塑|木构|宅院|堡院|暗道|票号|石刻|中轴|寺院|街巷|码头|街区|骑楼|工艺|民间|遗址|五代|金代|辽代|唐代|宋代|明代|清代|元代|最早|三宝|层|线)$/u, '').trim();
  }
  if (t && !names.includes(t)) names.push(t);
  return names;
}

// stop 标题拆出的子候选: 「排云殿与佛香阁」-> 排云殿
const PART_BLACKLIST = /^(外侧|外观|门前|门口|附近|边上|旁边|内|外|前|后|下|上|中|远望|回望|远眺|仰望|俯瞰|高处|视点|景区入口|入口|出口)$/;
function stopParts(title) {
  return title.split(/[·・与、，,（(]/u).map((s) => s.trim())
    .filter((s) => s.length >= 2 && !PART_BLACKLIST.test(s) && s !== title);
}

// stop 名的核心地名: 剥掉「观景处/岸边/北口/外侧」等方位后缀 (象鼻山观景处 -> 象鼻山)
function coreName(title) {
  let t = title, prev = '';
  while (t && t !== prev) {
    prev = t;
    t = t.replace(/(观景处|观景台|远望处|回望点|岸边|湖畔|湖边|桥边|溪边|江边|河边|北口|南口|东口|西口|外侧|内侧|之上|门前|门外|楼下|塔下|塔前|坡道|步道|广场|高台|高处|视点|遗址|旧址|展区|景区|远望|远眺|仰望|俯瞰|回望|入口|出口|段|边|旁|侧|前|后|下|上|中|内|外)$/u, '').trim();
  }
  return t.length >= 2 ? t : title;
}

// 名称匹配校验: 繁简归一 + 最长公共子串 >=2, 防止「同名异地/泛名乱配」
const TRAD2SIMP = { 昇: '升', 雲: '云', 龍: '龙', 門: '门', 宮: '宫', 樓: '楼', 閣: '阁', 華: '华', 園: '园', 廟: '庙', 觀: '观', 橋: '桥', 頭: '头', 陽: '阳', 莊: '庄', 嶽: '岳', 臺: '台', 壇: '坛', 齋: '斋', 鳳: '凤', 馬: '马', 車: '车', 門外: '门外', 鎮: '镇', 國: '国', 縣: '县', 區: '区', 東: '东', 寧: '宁', 廣: '广', 義: '义', 興: '兴', 勝: '胜', 遺: '遗', 靈: '灵', 雙: '双', 廳: '厅', 軒: '轩', 閬: '阆', 禦: '御', 萬: '万', 嶺: '岭', 寶: '宝', 書: '书', 畫: '画', 獅: '狮', 鐘: '钟', 豐: '丰', 醴: '醴', 故: '古' };
function normName(s) {
  return String(s || '').split('').map((ch) => TRAD2SIMP[ch] || ch).join('')
    .replace(/[\s·・、，,（）()\-—~〜第号址旧新老的大]/g, '');
}
function lcsLen(a, b) {
  let best = 0;
  const dp = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    for (let j = b.length; j >= 1; j--) {
      dp[j] = a[i - 1] === b[j - 1] ? dp[j - 1] + 1 : 0;
      if (dp[j] > best) best = dp[j];
    }
  }
  return best;
}
// cores: 原名/核心名/拆分部分; 命中名取 display_name 首段或 wiki 词条名
function nameOk(label, cores) {
  const hitName = normName(String(label || '').split(/[,(，]/)[0]);
  if (!hitName) return false;
  for (const c of cores) {
    const n = normName(c);
    if (n.length < 2) continue;
    if (hitName.includes(n) || n.includes(hitName)) return true;
    if (lcsLen(hitName, n) >= 2) return true;
  }
  return false;
}

async function geocodePlace(cands, { cityName, core, cityId, cores = null }) {
  // nominatim 优先 (wiki 易被限流); cores 非空时启用名称匹配校验 (stop 级防「同名异地」)
  const center = CITY_CENTER[cityId];
  const bad = (hit) => cores && !nameOk(hit.label, cores);
  for (const q of cands.nominatim) {
    const hit = await nominatimGeo(q);
    if (!hit || bad(hit)) continue;
    const dCenter = center ? haversineM(hit.lat, hit.lon, center[0], center[1]) : 0;
    const suspicious = dCenter > 50000 && !hit.label.includes(core || '');
    if (!suspicious) return { ...hit, source: 'nominatim' };
    for (const q2 of cands.wiki) {
      const w = await wikiGeo(q2);
      if (w && !bad(w)) return { ...w, source: 'wiki' };
    }
    return { ...hit, source: 'nominatim' }; // wiki 无结果, 保留可疑命中交给聚类校验
  }
  for (const q of cands.wiki) {
    const hit = await wikiGeo(q);
    if (hit && !bad(hit)) return { ...hit, source: 'wiki' };
  }
  return null;
}

function strongMatch(label, core) {
  if (!label || !core || core.length < 2) return false;
  return label.includes(core) || core.includes(label);
}

async function runGeo() {
  console.log(`== 地理编码: ${routes.length} 条路线 ==`);
  const anchors = {};   // routeId -> {lat,lon,source,label,core,confident}
  const stopHits = {};  // 'routeId/i' -> hit|null

  for (let ri = 0; ri < routes.length; ri++) {
    const route = routes[ri];
    const cityName = route.cityName;
    console.log(`[${ri + 1}/${routes.length}] ${route.id} ${route.title}`);

    // 1) 主景点 anchor
    const aNames = anchorNames(route.title);
    const aCore = aNames[aNames.length - 1] || route.title;
    const aHit = await geocodePlace({
      wiki: aNames.flatMap((n) => [`${n} ${cityName}`, n]),
      nominatim: aNames.map((n) => `${n}, ${cityName}, 中国`),
    }, { cityName, core: aCore, cityId: route.cityId });
    if (aHit) anchors[route.id] = { ...aHit, core: aCore };

    // 2) 每个 stop
    for (let i = 0; i < route.stops.length; i++) {
      const t = route.stops[i].title;
      const c = coreName(t);
      const parts = [...new Set([c, ...stopParts(t)])].filter((p) => p !== t);
      const wikiCands = [`${t} ${cityName}`];
      if (aHit) wikiCands.push(`${t} ${aCore}`);
      for (const p of parts.slice(0, 2)) wikiCands.push(`${p} ${cityName}`);
      if (t.length >= 3) wikiCands.push(t);
      const nomCands = [`${t}, ${cityName}, 中国`];
      for (const p of parts.slice(0, 2)) nomCands.push(`${p}, ${cityName}, 中国`);
      const hit = await geocodePlace({
        wiki: wikiCands,
        nominatim: nomCands,
      }, { cityName, core: t, cityId: route.cityId, cores: [t, ...parts] });
      stopHits[`${route.id}/${i}`] = hit ? { ...hit, core: t } : null;
    }
    saveCache(true);
  }

  // 3) 校验: 中国境内(查询时已过滤) + 同城聚类 (离散点 >50km 标 confident:false)
  //    强匹配(命中词条名包含查询名)或 50km 内有同路/同城邻居的予以信任
  // 3) 校验: 步行路线的点位必须聚在路线参考点(主景点)附近 20km 内;
  //    主景点自身需离市中心 <=50km 或 名称强匹配(<=300km, 覆盖白帝城/雁门关等远程景点);
  //    无主景点的路线用「市中心 50km 内 stop 的中位数」做参考; 全无参考时靠强匹配/同路伙伴。
  const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  const anchorOk = {};
  for (const route of routes) {
    const a = anchors[route.id];
    if (!a) continue;
    const c = CITY_CENTER[route.cityId];
    const dCenter = c ? haversineM(a.lat, a.lon, c[0], c[1]) : 0;
    anchorOk[route.id] = dCenter <= 50000 || (strongMatch(a.label, a.core) && dCenter <= 300000);
    if (!anchorOk[route.id]) console.log(`  主景点存疑已弃: ${route.id} "${a.label}" 距市中心 ${(dCenter / 1000).toFixed(0)}km`);
  }

  const trusted = new Set();
  for (const route of routes) {
    const center = CITY_CENTER[route.cityId];
    let ref = anchorOk[route.id] ? anchors[route.id] : null;
    if (!ref && center) {
      const near = route.stops.map((_, i) => stopHits[`${route.id}/${i}`])
        .filter((h) => h && haversineM(h.lat, h.lon, center[0], center[1]) <= 50000);
      if (near.length) ref = { lat: median(near.map((h) => h.lat)), lon: median(near.map((h) => h.lon)) };
    }
    route.stops.forEach((_, i) => {
      const key = `${route.id}/${i}`;
      const h = stopHits[key];
      if (!h) return;
      if (ref) {
        if (haversineM(h.lat, h.lon, ref.lat, ref.lon) <= 20000) trusted.add(key);
        else console.log(`  离散点丢弃: ${key} "${h.label}" 距路线参考 ${(haversineM(h.lat, h.lon, ref.lat, ref.lon) / 1000).toFixed(0)}km`);
      } else {
        // 远程路线无参考: 同路 10km 内有伙伴 且 聚类离市中心 <=120km (防「合肥寺前广场」式错城聚类)
        const hasBuddy = route.stops.some((_, j) => {
          if (j === i) return false;
          const o = stopHits[`${route.id}/${j}`];
          return o && haversineM(h.lat, h.lon, o.lat, o.lon) <= 10000;
        });
        const dCenter = center ? haversineM(h.lat, h.lon, center[0], center[1]) : 999999;
        if (hasBuddy && dCenter <= 120000) trusted.add(key);
        else console.log(`  离散点丢弃(无参考): ${key} "${h.label}" 距市中心 ${(dCenter / 1000).toFixed(0)}km buddy=${hasBuddy}`);
      }
    });
  }

  // 4) 汇总输出 stop-geo.json: 搜不到的子点位用母景点坐标 + confident:false
  const geo = {};
  let nConfident = 0, nParent = 0;
  for (const route of routes) {
    const anchorTrusted = anchorOk[route.id] ? anchors[route.id] : null;
    const routeConfStops = route.stops
      .map((_, i) => ({ i, h: stopHits[`${route.id}/${i}`] }))
      .filter((s) => s.h && trusted.has(`${route.id}/${s.i}`));
    // parent: 主景点若离可信 stop 中位数 >800m 则不用它(防「辽金古城」式泛命中把子点位拉飞),
    // 否则优先主景点, 再否则可信 stop 中位数, 最后市中心
    let parent = null;
    const med = routeConfStops.length ? {
      lat: median(routeConfStops.map((s) => s.h.lat)),
      lon: median(routeConfStops.map((s) => s.h.lon)),
    } : null;
    if (anchorTrusted) {
      parent = (!med || haversineM(anchorTrusted.lat, anchorTrusted.lon, med.lat, med.lon) <= 800)
        ? anchorTrusted : med;
    } else parent = med;
    if (!parent) {
      const c = CITY_CENTER[route.cityId];
      parent = { lat: c[0], lon: c[1] };
    }
    route.stops.forEach((_, i) => {
      const key = `${route.id}/${i}`;
      const h = stopHits[key];
      if (h && trusted.has(key)) {
        geo[key] = { lat: +h.lat.toFixed(6), lon: +h.lon.toFixed(6), source: h.source, confident: true };
        nConfident++;
      } else {
        geo[key] = { lat: +parent.lat.toFixed(6), lon: +parent.lon.toFixed(6), source: 'parent', confident: false };
        nParent++;
      }
    });
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(GEO_PATH, JSON.stringify(geo, null, 1));
  console.log(`== stop-geo.json 完成: confident ${nConfident}, parent ${nParent}, 覆盖率 ${(nConfident / (nConfident + nParent) * 100).toFixed(1)}% ==`);
  saveCache(true);
}

// ---------- 布局 ----------
async function overpassQuery(bboxStr) {
  const q = `[out:json][timeout:25];(way["natural"="water"](${bboxStr});relation["natural"="water"](${bboxStr});way["waterway"](${bboxStr});way["highway"~"^(primary|secondary|tertiary|pedestrian|residential|footway)$"](${bboxStr});way["railway"](${bboxStr});way["leisure"~"^(park|garden)$"](${bboxStr});way["landuse"~"^(grass|forest)$"](${bboxStr}););out geom;`;
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const mirror = OVERPASS_MIRRORS[attempt % OVERPASS_MIRRORS.length];
    try {
      const j = await fetchJson(mirror, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(q),
        timeoutMs: 60000,
      });
      if (j && Array.isArray(j.elements)) return j;
      throw new Error('bad response');
    } catch (e) {
      lastErr = e;
      console.error(`  overpass(${mirror}) 第${attempt + 1}次失败: ${e.message}`);
      await sleep(2000);
    }
  }
  throw lastErr;
}

// Cohen–Sutherland 折线裁剪: 返回落在矩形内的若干子折线 (米制)
function clipPolyline(pts, x0, y0, x1, y1) {
  const L = 1, R = 2, B = 4, T = 8;
  const code = (x, y) => (x < x0 ? L : 0) | (x > x1 ? R : 0) | (y < y0 ? B : 0) | (y > y1 ? T : 0);
  const clipSeg = (xa, ya, xb, yb) => {
    let ca = code(xa, ya), cb = code(xb, yb);
    for (;;) {
      if (!(ca | cb)) return [xa, ya, xb, yb];
      if (ca & cb) return null;
      const c = ca || cb;
      let x, y;
      if (c & T) { x = xa + ((xb - xa) * (y1 - ya)) / (yb - ya); y = y1; }
      else if (c & B) { x = xa + ((xb - xa) * (y0 - ya)) / (yb - ya); y = y0; }
      else if (c & R) { y = ya + ((yb - ya) * (x1 - xa)) / (xb - xa); x = x1; }
      else { y = ya + ((yb - ya) * (x0 - xa)) / (xb - xa); x = x0; }
      if (c === ca) { xa = x; ya = y; ca = code(xa, ya); }
      else { xb = x; yb = y; cb = code(xb, yb); }
    }
  };
  const out = [];
  let cur = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const s = clipSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (!s) { if (cur.length >= 2) out.push(cur); cur = []; continue; }
    const [ax, ay, bx, by] = s;
    if (!cur.length || Math.hypot(cur[cur.length - 1][0] - ax, cur[cur.length - 1][1] - ay) > 0.5) {
      if (cur.length >= 2) out.push(cur);
      cur = [[ax, ay]];
    }
    cur.push([bx, by]);
  }
  if (cur.length >= 2) out.push(cur);
  return out;
}

// Douglas-Peucker (米制坐标)
function dpSimplify(pts, tol) {
  if (pts.length <= 2) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = 0, idx = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d;
      if (len2 === 0) d = Math.hypot(px - x1, py - y1);
      else {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        d = Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
      }
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// 防重叠: 间距 <56px 的点对迭代排斥, <=40 轮, 单点总位移 <=90px
function spreadPoints(xy) {
  const pts = xy.map((p) => [...p]);
  const moved = pts.map(() => 0);
  const MIN_D = 56, MAX_MOVE = 90;
  for (let round = 0; round < 40; round++) {
    let any = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        let dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1];
        let d = Math.hypot(dx, dy);
        if (d >= MIN_D) continue;
        if (d < 0.01) { dx = ((i * 7 + j * 13) % 10) - 5 || 1; dy = ((i * 3 + j * 5) % 10) - 5 || 1; d = Math.hypot(dx, dy); }
        const push = (MIN_D - d) / 2;
        const ux = dx / d, uy = dy / d;
        const mi = Math.min(push, Math.max(0, MAX_MOVE - moved[i]));
        const mj = Math.min(push, Math.max(0, MAX_MOVE - moved[j]));
        pts[i][0] -= ux * mi; pts[i][1] -= uy * mi; moved[i] += mi;
        pts[j][0] += ux * mj; pts[j][1] += uy * mj; moved[j] += mj;
        any = true;
      }
    }
    if (!any) break;
  }
  return pts;
}

function classify(el) {
  const t = el.tags || {};
  if (t.natural === 'water' || t.waterway) return 'water';
  if (t.railway) return 'rail';
  if (t.highway) return 'roads';
  if (t.leisure === 'park' || t.leisure === 'garden' || t.landuse === 'grass' || t.landuse === 'forest') return 'green';
  return null;
}

// ---- 要素处理流水线 (buildLayout 与 anchorOnly 共用) ----
const totalPts = (f) => Object.values(f).flat().reduce((s, line) => s + line.length, 0);

// overpass elements -> 分类折线(米制), clipM=[x0,y0,x1,y1] 时按米制矩形裁剪
function collectMeterFeatures(elements, toM, clipM = null) {
  const feats = { water: [], roads: [], rail: [], green: [] };
  for (const el of elements) {
    const cls = classify(el);
    if (!cls) continue;
    const geoms = [];
    if (el.type === 'way' && Array.isArray(el.geometry)) geoms.push(el.geometry);
    else if (el.type === 'relation' && Array.isArray(el.members)) {
      for (const m of el.members) if (m.type === 'way' && Array.isArray(m.geometry)) geoms.push(m.geometry);
    }
    for (const g of geoms) {
      const line = g.map((p) => toM(p.lat, p.lon));
      if (clipM) {
        for (const seg of clipPolyline(line, clipM[0], clipM[1], clipM[2], clipM[3])) feats[cls].push(seg);
      } else if (line.length >= 2) feats[cls].push(line);
    }
  }
  return feats;
}

// DP 简化: 容差 8m 起步, 总点数 >600 则加大容差(上限 64m), 仍超则丢最短要素
function simplifyBudget(feats) {
  let tol = 8, simplified = null;
  for (; tol <= 64; tol *= 2) {
    simplified = {};
    for (const cls of Object.keys(feats)) {
      simplified[cls] = feats[cls]
        .map((line) => dpSimplify(line, tol))
        .filter((line) => line.length >= 2);
    }
    if (totalPts(simplified) <= 600) break;
  }
  while (totalPts(simplified) > 600) {
    let shortest = null;
    for (const cls of Object.keys(simplified)) {
      for (let i = 0; i < simplified[cls].length; i++) {
        if (!shortest || simplified[cls][i].length < shortest.len) shortest = { cls, i, len: simplified[cls][i].length };
      }
    }
    if (!shortest) break;
    simplified[shortest.cls].splice(shortest.i, 1);
  }
  return { simplified, tol };
}

// 米制 -> 画布(经 toCanvasM), 按画布矩形 clipC 裁剪, 坐标取整并去重相邻点
function finalizeFeatures(simplified, toCanvasM, clipC) {
  const features = {};
  for (const cls of Object.keys(simplified)) {
    features[cls] = [];
    for (const line of simplified[cls]) {
      const canvasLine = line.map(toCanvasM);
      for (const seg of clipPolyline(canvasLine, clipC[0], clipC[1], clipC[2], clipC[3])) {
        const out = [];
        for (const [fx, fy] of seg) {
          const pt = [Math.round(fx), Math.round(fy)];
          if (!out.length || out[out.length - 1][0] !== pt[0] || out[out.length - 1][1] !== pt[1]) out.push(pt);
        }
        if (out.length >= 2) features[cls].push(out);
      }
    }
  }
  return features;
}

async function buildLayout(geo) {
  console.log(`== 布局: Overpass + 投影 ==`);
  const layout = {};
  const skipped = [];
  for (let ri = 0; ri < routes.length; ri++) {
    const route = routes[ri];
    const stopsGeo = route.stops.map((_, i) => geo[`${route.id}/${i}`]);
    if (stopsGeo.some((g) => !g)) { skipped.push(`${route.id}(缺geo)`); continue; }
    const conf = stopsGeo.filter((g) => g.confident);
    const ratio = conf.length / stopsGeo.length;
    if (ratio < 0.6) { skipped.push(`${route.id}(${(ratio * 100).toFixed(0)}%)`); continue; }

    // bbox 外扩 400m
    const lats = conf.map((g) => g.lat), lons = conf.map((g) => g.lon);
    const lat0 = (Math.min(...lats) + Math.max(...lats)) / 2;
    const padLat = 400 / 110574, padLon = 400 / (111320 * Math.cos((lat0 * Math.PI) / 180));
    const bbox = [
      Math.min(...lats) - padLat, Math.min(...lons) - padLon,
      Math.max(...lats) + padLat, Math.max(...lons) + padLon,
    ];
    const bboxStr = bbox.map((v) => v.toFixed(6)).join(',');

    console.log(`[${ri + 1}/${routes.length}] ${route.id} confident ${conf.length}/${stopsGeo.length} bbox ${bboxStr}`);
    // Overpass (按 routeId+bbox 缓存, 串行; 失败不缓存以便续跑重试)
    let data;
    const cached = cache.overpass[route.id];
    if (cached && cached.bbox === bboxStr && cached.data) {
      data = cached.data;
    } else {
      try {
        data = await overpassQuery(bboxStr);
        cache.overpass[route.id] = { bbox: bboxStr, data }; saveCache(true);
      } catch (e) {
        console.error(`  ${route.id} overpass 全部镜像失败, 本次跳过底图(仍出点位, 续跑会重试)`);
        data = { elements: [] };
      }
      await sleep(500); // 串行 + 轻微间隔
    }

    // 等距圆柱投影 (bbox 中心, 米制)
    const cLat = (bbox[0] + bbox[2]) / 2, cLon = (bbox[1] + bbox[3]) / 2;
    const kx = 111320 * Math.cos((cLat * Math.PI) / 180), ky = 110574;
    const toM = (lat, lon) => [(lon - cLon) * kx, (lat - cLat) * ky];

    // 路线对角线拉满内容区: 以 confident 点位的投影范围定缩放
    const confM = conf.map((g) => toM(g.lat, g.lon));
    const xs = confM.map((p) => p[0]), ys = confM.map((p) => p[1]);
    let w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
    w = Math.max(w, 150); h = Math.max(h, 150); // 退化保护
    const scale = Math.min((CONTENT.x1 - CONTENT.x0) / w, (CONTENT.y1 - CONTENT.y0) / h);
    const toCanvas = (lat, lon) => {
      const [px, py] = toM(lat, lon);
      return [CONTENT_CX + (px - mx) * scale, CONTENT_CY - (py - my) * scale]; // 北朝上
    };

    // 点位 (全部 stop, 含 parent 回退): 先钳进画布(防回退点飞出), 再防重叠
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const stopsXy = spreadPoints(stopsGeo.map((g) => {
      const [x, y] = toCanvas(g.lat, g.lon);
      return [clamp(x, 40, CANVAS_W - 40), clamp(y, 40, CANVAS_H - 40)];
    })).map((p) => [Math.round(p[0]), Math.round(p[1])]);

    // 要素: 米制化后按 bbox(+100m 余量)裁剪折线 -> DP 简化 -> 画布(留 20px 出血)裁剪取整
    const bx0 = (bbox[1] - cLon) * kx - 100, bx1 = (bbox[3] - cLon) * kx + 100;
    const by0 = (bbox[0] - cLat) * ky - 100, by1 = (bbox[2] - cLat) * ky + 100;
    const feats = collectMeterFeatures(data.elements, toM, [bx0, by0, bx1, by1]);
    const { simplified, tol } = simplifyBudget(feats);
    const toCanvasM = ([px, py]) => [
      CONTENT_CX + (px - mx) * scale, CONTENT_CY - (py - my) * scale, // 北朝上
    ];
    const features = finalizeFeatures(simplified, toCanvasM, [-20, -20, CANVAS_W + 20, CANVAS_H + 20]);

    layout[route.id] = {
      bbox: bbox.map((v) => +v.toFixed(6)),
      stopsXy,
      confident: +ratio.toFixed(2),
      features,
    };
    console.log(`  -> 点 ${stopsXy.length}, 要素点 ${totalPts(features)} (tol=${tol}m)`);
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(LAYOUT_PATH, JSON.stringify(layout));
  const sizeMB = (fs.statSync(LAYOUT_PATH).size / 1048576).toFixed(2);
  console.log(`== route-layout.json 完成: ${Object.keys(layout).length}/96 条, ${sizeMB}MB ==`);
  if (skipped.length) console.log(`跳过: ${skipped.join(', ')}`);
}

// ---------- anchorOnly 布局 (第二轮: 给跳过路线做景点级锚点底图, stopsXy=null) ----------
// start/end 里的泛名不用作锚点候选 (名称校验难过且命中也无意义)
const SE_BLACKLIST = /(入口|出口|序厅|展厅|大厅|花园|回望|高台|岸边|水岸|牌坊|照壁|瓮城|村口|对面|广场|平台|顶层|佛坛|城根|院内)/;

// nominatim/wiki 都拿不到可信命中时的手工锚点 (逐一人工核实过)
const MANUAL_ANCHORS = {
  "datong-wall": { lat: 40.0865, lon: 113.2965, label: "大同古城墙中心（手工锚点）" },
  "guxiancheng": { lat: 37.7268545, lon: 112.4726231, label: "太原古县城（nominatim tourism=attraction）" }
};

// 路线主景点锚点: 候选 = title 去修饰(含「X到Y」拆分) + start/end + 城市名+核心词
// nominatim 为主; wiki 熔断期间自动跳过。命中需过名称匹配 + 距离校验
async function geocodeAnchor(route) {
  if (MANUAL_ANCHORS[route.id]) return { ...MANUAL_ANCHORS[route.id], core: route.title, source: 'manual' };
  const cityName = route.cityName;
  const titleCores = [];
  for (const part of route.title.split(/到|至|与/)) {
    for (const n of anchorNames(part.trim())) {
      if (n.length >= 2 && !titleCores.includes(n)) titleCores.push(n);
    }
  }
  // 词尾/词头裁剪变体 (「乔家大院晋商」->「乔家大院」, 「恒山悬空寺」->「悬空寺」)
  const trimCores = [];
  for (const n of [titleCores[titleCores.length - 1]]) {
    if (!n) continue;
    for (const v of [n.slice(0, -2), n.slice(2), n.length >= 6 ? n.slice(0, -4) : '', n.length >= 6 ? n.slice(4) : '']) {
      if (v && v.length >= 2 && !titleCores.includes(v) && !trimCores.includes(v)) trimCores.push(v);
    }
  }
  const seCores = [];
  for (const se of [route.start, route.end]) {
    if (se && se.length >= 2 && !SE_BLACKLIST.test(se) && !seCores.includes(se)) seCores.push(se);
  }
  const cores = [...titleCores, ...trimCores, ...seCores];
  const queries = cores.map((core) => ({ core, q: `${core}, ${cityName}, 中国`, src: 'nominatim' }));
  const strippedTitle = titleCores[titleCores.length - 1];
  if (strippedTitle && !strippedTitle.includes(cityName)) {
    queries.push({ core: strippedTitle, q: `${cityName}${strippedTitle}, 中国`, src: 'nominatim' });
  }
  for (const core of titleCores.slice(0, 3)) queries.push({ core, q: `${core} ${cityName}`, src: 'wiki' });

  const center = CITY_CENTER[route.cityId];
  let firstRemote = null;    // 远程名称命中 (>50km): 先存着, 继续找本地候选
  let lastResortAdmin = null; // 行政区/边界类命中: 质心可能偏离景点, 仅作兜底
  const isAdminHit = (h) => h.cls === 'boundary' || (h.addresstype && ADMIN_ADDRESSTYPE.has(h.addresstype));
  for (const { core, q, src } of queries) {
    const raw = src === 'nominatim' ? await nominatimGeo(q, true) : await wikiGeo(q);
    const hit = pickCandidate(raw, cores);
    if (!hit) continue;
    // 「平遥古城站」式陷阱: 国内火车站/机场常与同名景点相距数公里, 不做锚点
    if (hit.cls === 'railway' || hit.cls === 'aeroway') {
      console.log(`  锚点存疑已弃(车站/机场): ${route.id} "${hit.label}"`);
      continue;
    }
    const dCenter = center ? haversineM(hit.lat, hit.lon, center[0], center[1]) : 0;
    if (dCenter <= 50000) {
      if (isAdminHit(hit)) { lastResortAdmin ||= { ...hit, core, source: src }; continue; }
      return { ...hit, core, source: src }; // 本地命中直接收
    }
    // 远程命中: 同名高速桥/水坝等基建常只是重名, 跳过; 名称要求 LCS>=3, 上限 360km (奉节白帝城 335km)
    if (hit.cls === 'highway' || hit.cls === 'waterway' || hit.cls === 'man_made') {
      console.log(`  远程同名基建已弃: ${route.id} "${hit.label}" ${(dCenter / 1000).toFixed(0)}km`);
      continue;
    }
    if (remoteAccept(hit.label, core) && dCenter <= 360000) {
      if (isAdminHit(hit)) lastResortAdmin ||= { ...hit, core, source: src };
      else firstRemote ||= { ...hit, core, source: src };
      continue;
    }
    console.log(`  锚点存疑已弃: ${route.id} "${hit.label}" 距市中心 ${(dCenter / 1000).toFixed(0)}km`);
  }
  // 收尾优先级: 远程名称命中 > 本路 confident 点位中位数 > 行政区兜底
  if (firstRemote) return firstRemote;
  const geoFallback = confidentMedian(route.id);
  if (geoFallback) {
    const core = titleCores[titleCores.length - 1] || route.title;
    console.log(`  ${route.id} 用 confident 点位中位数做锚点 (${geoFallback.lat.toFixed(5)},${geoFallback.lon.toFixed(5)})`);
    return { ...geoFallback, core, source: 'stops-median' };
  }
  if (lastResortAdmin) return lastResortAdmin;
  return null;
}

// stop-geo.json 里本路 confident 点位的中位数 (懒加载)
let _stopGeo = null;
function confidentMedian(routeId) {
  if (!_stopGeo) {
    try { _stopGeo = JSON.parse(fs.readFileSync(GEO_PATH, 'utf8')); } catch { _stopGeo = {}; }
  }
  const pts = Object.keys(_stopGeo)
    .filter((k) => k.startsWith(routeId + '/') && _stopGeo[k].confident)
    .map((k) => _stopGeo[k]);
  if (!pts.length) return null;
  const med = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  return { lat: med(pts.map((p) => p.lat)), lon: med(pts.map((p) => p.lon)), label: `${pts.length} confident stops median` };
}

async function runAnchorOnly() {
  const layout = JSON.parse(fs.readFileSync(LAYOUT_PATH, 'utf8'));
  const missing = routes.filter((r) => !layout[r.id]);
  console.log(`== anchorOnly: ${missing.length} 条待补 ==`);
  const failedAnchor = [], failedOverpass = [];
  let done = 0;
  for (const route of missing) {
    const anchor = await geocodeAnchor(route);
    if (!anchor) { failedAnchor.push(route.id); console.log(`[${route.id}] 无可信锚点`); continue; }

    // bbox: 锚点为中心的正方形, 边长 = max(1.2km, 路线距离 x1.2)
    const kmMatch = /([\d.]+)\s*公里/.exec(route.distance || '');
    const distKm = kmMatch ? parseFloat(kmMatch[1]) : 0;
    const sideKm = Math.max(1.2, distKm * 1.2);
    const half = (sideKm * 1000) / 2;
    const dLat = half / 110574, dLon = half / (111320 * Math.cos((anchor.lat * Math.PI) / 180));
    const bbox = [anchor.lat - dLat, anchor.lon - dLon, anchor.lat + dLat, anchor.lon + dLon];
    const bboxStr = bbox.map((v) => v.toFixed(6)).join(',');
    console.log(`[${route.id}] 锚点 "${anchor.core}" -> ${anchor.lat.toFixed(5)},${anchor.lon.toFixed(5)} (${anchor.source}) 边长 ${sideKm.toFixed(1)}km`);

    // Overpass (anchor 命名空间, 按 bbox 缓存, 串行)
    const ck = `anchor:${route.id}`;
    let data;
    const cached = cache.overpass[ck];
    if (cached && cached.bbox === bboxStr && cached.data) {
      data = cached.data;
    } else {
      try {
        data = await overpassQuery(bboxStr);
        cache.overpass[ck] = { bbox: bboxStr, data }; saveCache(true);
      } catch (e) {
        console.error(`  ${route.id} overpass 全部镜像失败: ${e.message}`);
        failedOverpass.push(route.id);
        continue;
      }
      await sleep(500);
    }

    // 投影: 锚点为原点的等距圆柱, 拟合到手工点位包围盒(外扩 25%), 北朝上, 保持纵横比
    const kx = 111320 * Math.cos((anchor.lat * Math.PI) / 180), ky = 110574;
    const toM = (lat, lon) => [(lon - anchor.lon) * kx, (lat - anchor.lat) * ky];
    const S = sideKm * 1000;
    const xs = route.stops.map((s) => s.xy[0]), ys = route.stops.map((s) => s.xy[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const ccx = (x0 + x1) / 2, ccy = (y0 + y1) / 2;
    const clampC = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    let tw = Math.max((x1 - x0) * 1.25, 160), th = Math.max((y1 - y0) * 1.25, 160);
    tw = Math.min(tw, CANVAS_W); th = Math.min(th, CANVAS_H);
    const tx0 = clampC(ccx - tw / 2, 0, CANVAS_W - tw);
    const ty0 = clampC(ccy - th / 2, 0, CANVAS_H - th);
    const scale = Math.min(tw / S, th / S);
    const tcx = tx0 + tw / 2, tcy = ty0 + th / 2;
    const toCanvasM = ([px, py]) => [tcx + px * scale, tcy - py * scale];

    const feats = collectMeterFeatures(data.elements, toM, [-S / 2 - 100, -S / 2 - 100, S / 2 + 100, S / 2 + 100]);
    const { simplified, tol } = simplifyBudget(feats);
    const features = finalizeFeatures(simplified, toCanvasM, [0, 0, CANVAS_W, CANVAS_H]);

    layout[route.id] = {
      anchorOnly: true,
      anchorName: anchor.core,
      bbox: bbox.map((v) => +v.toFixed(6)),
      stopsXy: null,
      features,
    };
    done++;
    console.log(`  -> 要素点 ${totalPts(features)} (tol=${tol}m)`);
  }
  fs.writeFileSync(LAYOUT_PATH, JSON.stringify(layout));
  const sizeMB = (fs.statSync(LAYOUT_PATH).size / 1048576).toFixed(2);
  console.log(`== anchorOnly 完成: 新增 ${done} 条, 无锚点 ${failedAnchor.length}, overpass 失败 ${failedOverpass.length}, 文件 ${sizeMB}MB ==`);
  if (failedAnchor.length) console.log(`无锚点: ${failedAnchor.join(', ')}`);
  if (failedOverpass.length) console.log(`overpass 失败(续跑重试): ${failedOverpass.join(', ')}`);
}

// ---------- main ----------
process.on('SIGTERM', () => { saveCache(true); process.exit(143); });
process.on('SIGINT', () => { saveCache(true); process.exit(130); });
(async () => {
  if (ANCHOR_ONLY) {
    await runAnchorOnly();
  } else {
    if (!LAYOUT_ONLY) await runGeo();
    if (!GEO_ONLY) {
      const geo = JSON.parse(fs.readFileSync(GEO_PATH, 'utf8'));
      await buildLayout(geo);
    }
  }
  saveCache(true);
})().catch((e) => { console.error(e); saveCache(true); process.exit(1); });
