import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import vm from "node:vm";
import { join, resolve } from "node:path";

// Extracts the app's data model (cities/routes/stops/anchors/notes/audio minutes
// + audio asset manifest) into miniprogram/miniprogram/data/routes.js as a
// CommonJS module so the WeChat mini program shares the same content source.

const root = resolve(import.meta.dirname, "..");
const appElement = { innerHTML: "", addEventListener() {}, contains() { return true; }, querySelectorAll() { return [] } };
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
vm.runInContext(`${readFileSync(join(root, "app.js"), "utf8")}
globalThis.__api = {
  data, sightAudioMinutes, contentAnchors, routeSourceNotes, cityIntros,
  buildRouteIntroSegments, routeIntroDurationMinutes, buildStopAudioSegments, stopAudioMinutes
};`, context);
const api = context.__api;

const audioManifest = JSON.parse(readFileSync(join(root, "audio-assets", "manifest.json"), "utf8"));

// Slim in-package data: navigation + map + sheet chrome only. Rich content
// (script/notes/anchor/segments/intro) ships as per-route JSON over jsDelivr,
// keeping the mini program main package under the 2 MB upload limit.
const routes = api.data.cities.flatMap((city) =>
  city.routes.map((route) => ({
    cityId: city.id,
    cityName: city.name,
    id: route.id,
    title: route.title,
    theme: route.theme,
    terrain: route.terrain,
    duration: route.duration,
    distance: route.distance,
    bestTime: route.bestTime,
    start: route.start,
    end: route.end,
    mapNote: route.mapNote,
    audioMinutes: api.sightAudioMinutes[route.id] || Math.max(30, route.stops.length * 8),
    audio: audioManifest.routes[route.id] || null,
    stops: route.stops.map((stop) => ({
      title: stop.title,
      cue: stop.cue,
      location: stop.location,
      duration: stop.duration,
      xy: stop.xy,
      next: stop.next
    }))
  }))
);

const detailDir = join(root, "miniprogram-data");
await mkdir(detailDir, { recursive: true });

// Optional per-stop photos (Wikimedia, produced by scripts/fetch-stop-images.mjs).
let stopImages = {};
try {
  stopImages = JSON.parse(readFileSync(join(root, "data", "stop-images.json"), "utf8"));
} catch {}

// Optional real-geography layouts (OSM, produced by scripts/fetch-geo-layout.mjs).
let routeLayouts = {};
try {
  routeLayouts = JSON.parse(readFileSync(join(root, "data", "route-layout.json"), "utf8"));
} catch {}

for (const city of api.data.cities) {
  for (const route of city.routes) {
    const layout = routeLayouts[route.id];
    const fullLayout = layout && layout.stopsXy?.length === route.stops.length && (layout.confident ?? 0) >= 0.6 ? layout : null;
    const anchorLayout = !fullLayout && layout?.anchorOnly && layout.features ? { stopsXy: null, features: layout.features } : null;
    const usableLayout = fullLayout || anchorLayout;
    const detail = {
      routeId: route.id,
      sourceNote: api.routeSourceNotes[route.id] || "",
      layout: usableLayout ? { stopsXy: usableLayout.stopsXy || null, features: usableLayout.features } : null,
      intro: api.buildRouteIntroSegments(route, 0).map((s) => ({ minute: s.minute, label: s.label, text: s.text, isPause: Boolean(s.isPause) })),
      stops: route.stops.map((stop, index) => ({
        script: stop.script,
        notes: stop.notes || [],
        anchor: (api.contentAnchors[route.id] || [])[index] || "",
        image: stopImages[`${route.id}/${index}`]?.file || "",
        imageCredit: stopImages[`${route.id}/${index}`]?.name || "",
        segments: api.buildStopAudioSegments(route, stop, index).map((s) => ({ minute: s.minute, label: s.label, text: s.text, isPause: Boolean(s.isPause) }))
      }))
    };
    await writeFile(join(detailDir, `${route.id}.json`), `${JSON.stringify(detail)}\n`, "utf8");
  }
}

const out = {
  generatedAt: new Date().toISOString(),
  ambientLoop: "audio-assets/ambient-loop.mp3",
  detailBaseUrl: "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/miniprogram-data/",
  cities: api.data.cities.map((city, index) => ({
    id: city.id,
    name: city.name,
    subtitle: city.subtitle,
    overview: city.overview,
    intro: (api.cityIntros || {})[city.id] || city.overview,
    ambientTrack: (index % 6) + 1
  })),
  routes
};

const outDir = join(root, "miniprogram", "miniprogram", "data");
await mkdir(outDir, { recursive: true });
await writeFile(
  join(outDir, "routes.js"),
  `// Generated by scripts/build-miniprogram-data.mjs — do not edit by hand.\nmodule.exports = ${JSON.stringify(out, null, 2)};\n`,
  "utf8"
);
console.log(`miniprogram data: ${out.cities.length} cities, ${routes.length} routes, ${routes.reduce((s, r) => s + r.stops.length, 0)} stops`);
