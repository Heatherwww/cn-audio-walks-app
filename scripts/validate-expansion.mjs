import { readFileSync } from "node:fs";
import vm from "node:vm";
import { resolve } from "node:path";

// Validates expansion data files against the live app data model.
// Usage:
//   node scripts/validate-expansion.mjs                      # validate current app.js (post-merge)
//   node scripts/validate-expansion.mjs data-expansion/beijing.js   # validate one city's file standalone

const root = resolve(import.meta.dirname, "..");
const appCode = readFileSync(resolve(root, "app.js"), "utf8");
const onlyFile = process.argv[2];

let code = appCode;
if (onlyFile) {
  const begin = appCode.indexOf("// === EXPANSION DATA BEGIN");
  const end = appCode.indexOf("// === EXPANSION DATA END ===");
  const head = begin >= 0 ? appCode.slice(0, begin) : appCode;
  const tail = end >= 0 ? appCode.slice(end) : "";
  code = `${head}\n${readFileSync(resolve(root, onlyFile), "utf8")}\n${tail}`;
}

const appElement = { innerHTML: "", addEventListener() {}, contains() { return true; }, querySelectorAll() { return []; } };
const context = {
  console, Date, URLSearchParams, setInterval, clearInterval, setTimeout, clearTimeout,
  Blob: class Blob {}, URL: { createObjectURL() { return "blob:x"; }, revokeObjectURL() {} },
  SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
  document: {
    querySelector: (s) => (s === "#app" ? appElement : null),
    addEventListener() {},
    createElement: () => ({ href: "", download: "", click() {}, remove() {} }),
    body: { appendChild() {} }
  },
  window: {
    location: { search: "" }, addEventListener() {}, setInterval, clearInterval, setTimeout, clearTimeout,
    localStorage: { getItem() { return null; }, setItem() {} },
    speechSynthesis: { cancel() {}, speak() {} },
    SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } }
  }
};
vm.createContext(context);
vm.runInContext(`${code}
globalThis.__api = { data, sightAudioMinutes, contentAnchors, routeSourceNotes, audioMinutes, visitMinutes, mobileMapContext, mapBackdrop, buildStopAudioSegments, buildRouteIntroSegments, routeIntroDurationMinutes, contentAnchorForStop, sourceNoteForRoute };`, context);
const api = context.__api;

const TERRAINS = new Set(["hill", "water", "street", "courtyard", "temple", "wall"]);
const problems = [];
const routeIds = new Set();
const targetCity = onlyFile ? onlyFile.replace(/\\/g, "/").split("/").pop().replace(/\.js$/, "") : null;

for (const city of api.data.cities) {
  if (targetCity && city.id !== targetCity) continue;
  if (city.routes.length < 6) problems.push(`${city.id}: only ${city.routes.length} routes (need >= 6)`);
  for (const route of city.routes) {
    if (routeIds.has(route.id)) problems.push(`${route.id}: duplicate route id`);
    routeIds.add(route.id);
  for (const field of ["id", "title", "theme", "duration", "distance", "bestTime", "start", "end", "mapNote", "terrain"]) {
      if (!route[field]) problems.push(`${route.id}: missing field ${field}`);
    }
    if (route.terrain && !TERRAINS.has(route.terrain)) problems.push(`${route.id}: bad terrain ${route.terrain}`);
    if (!Array.isArray(route.stops) || route.stops.length < 5) problems.push(`${route.id}: needs >= 5 stops`);
    const isFullGuide = Boolean(route.fullGuide?.version);
    (route.stops || []).forEach((stop, i) => {
      for (const field of ["title", "cue", "duration", "next", "script", ...(isFullGuide ? [] : ["location"])]) {
        if (!stop[field]) problems.push(`${route.id} stop ${i + 1}: missing ${field}`);
      }
      if (!Array.isArray(stop.xy) || stop.xy[0] < 60 || stop.xy[0] > 900 || stop.xy[1] < 200 || stop.xy[1] > 620) {
        problems.push(`${route.id} stop ${i + 1}: xy ${JSON.stringify(stop.xy)} out of bounds`);
      }
      if (stop.script && stop.script.length < 60) problems.push(`${route.id} stop ${i + 1}: script too thin (${stop.script.length} chars)`); // guidance v16: honest concision over padding
      const notes = (stop.notes || []).filter(Boolean);
      // notes may be fully retired by DW candidates; generator supplies fallback detail/story chapters, so no minimum count gate.
    });
    const anchors = api.contentAnchors[route.id] || [];
    if (!isFullGuide && anchors.length !== route.stops.length) problems.push(`${route.id}: anchors ${anchors.length} != stops ${route.stops.length}`);
    anchors.forEach((anchor, i) => {
      if (String(anchor).length < 24) problems.push(`${route.id} anchor ${i + 1} too short`);
    });
    if (!api.routeSourceNotes[route.id]) problems.push(`${route.id}: missing source note`);
    if (api.audioMinutes(route) < api.visitMinutes(route) * 0.35) problems.push(`${route.id}: audio minutes shorter than visit minutes`); // DW-shortened scripts still meaningful
    // Narrow passage chapters intentionally omit the two-minute viewing pause.
    const noPause = (i) => route.id === "xuankong-temple" && [1, 3].includes(i);
    const target = route.stops.reduce((sum, _, i) => sum + (noPause(i) ? 2 : 4), 0);
    if (!isFullGuide && api.audioMinutes(route) < target) problems.push(`${route.id}: audio below ${target} min for the flowing timeline`);
    if (api.mobileMapContext(route) === `${route.start} · ${route.end}`) problems.push(`${route.id}: generic mobile map context`);
    if (api.mapBackdrop(route.id).includes("map-terrace")) problems.push(`${route.id}: generic desktop map backdrop`);
    if (!isFullGuide) {
      let dwellStops = 0;
      route.stops.forEach((stop, i) => {
        const segments = api.buildStopAudioSegments(route, stop, i);
        if (segments.length < 7) problems.push(`${route.id} stop ${i + 1}: too few audio segments`);
        // 2026-12-14 v17 结构：每站至少 1 段留白（拍两张），每路线恰好一站含「慢慢看」（共 2 段）
        const pauseCount = segments.filter((s) => s.isPause).length;
        if (noPause(i) ? pauseCount !== 0 : pauseCount < 1) problems.push(`${route.id} stop ${i + 1}: unsafe or missing pause pattern`);
        if (pauseCount >= 2) dwellStops += 1;
        const audioText = segments.map((s) => s.text).join(" ");
        const anchor = api.contentAnchorForStop(route, i);
        // Anchor is source metadata for UI/export; spoken text must not re-read it verbatim (v42 review 3.1).
        if (anchor && audioText.includes(anchor)) problems.push(`${route.id} stop ${i + 1}: anchor leaked into spoken audio`);
      });
      if (dwellStops !== 1) problems.push(`${route.id}: expected exactly 1 慢慢看 dwell stop, got ${dwellStops}`);
    }
    if (isFullGuide) {
      const chapters = route.fullGuide.intro?.chapters || [];
      if (chapters.length !== 1) problems.push(`${route.id}: full-guide intro chapter count mismatch`);
      const total = route.fullGuide.stops.reduce((n, stop) => n + stop.chapters.length, 0);
      // Expected chapter count comes from the frozen audio manifest (audio-assets/<route>/current.json),
      // not a hardcoded number — it changes when a route's guide is restructured.
      let expected = null;
      try {
        const ptr = JSON.parse(readFileSync(resolve(root, "audio-assets", route.id, "current.json"), "utf8"));
        const am = JSON.parse(readFileSync(resolve(root, ptr.path, "manifest.json"), "utf8"));
        expected = am.assets.filter((a) => a.kind !== "intro").reduce((n, a) => n + (a.chapters || []).length, 0);
      } catch {
        problems.push(`${route.id}: full-guide audio manifest unreadable, cannot verify chapter count`);
      }
      if (expected !== null && total !== expected) problems.push(`${route.id}: full-guide stop chapter count ${total} != ${expected} (audio manifest)`);
      if (api.buildRouteIntroSegments(route).length !== chapters.length) problems.push(`${route.id}: full-guide intro binding mismatch`);
    } else if (api.buildRouteIntroSegments(route).length !== 3) problems.push(`${route.id}: route intro not 3 segments`);
  }
}

if (problems.length) {
  console.error(`FAILED with ${problems.length} problem(s):`);
  problems.forEach((p) => console.error(`- ${p}`));
  process.exit(1);
}
console.log(`OK: ${api.data.cities.length} cities, ${routeIds.size} routes, all expansion checks passed.`);
