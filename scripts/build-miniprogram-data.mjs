import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import vm from "node:vm";
import { join, resolve } from "node:path";
import { verifyVersionedAudio } from "./verify-versioned-audio.mjs";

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
  data, visitorLayout, recordedMinutes, contentAnchors, routeSourceNotes, cityIntros, editorialSources,
  buildRouteIntroSegments, routeIntroDurationMinutes, buildStopAudioSegments, stopAudioMinutes
};`, context);
const api = context.__api;

const audioManifest = JSON.parse(readFileSync(join(root, "audio-assets", "manifest.json"), "utf8"));

// Versioned editorial audio: bind the
// detail JSON timeline to ffprobe-measured segment offsets, matched by text
// sha256 so new metadata can never silently ride on stale audio.
const sha256Text = (t) => createHash("sha256").update(t, "utf8").digest("hex");
const formatClock = (seconds) => {
  const value = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
};
const versionedAudio = {};
for (const routeId of ["yungang"]) {
  // Fail closed: the manuscript markdown and every manifest-listed MP3 must
  // exist on disk and match the recorded sha256 before any generated data is
  // written. Throws on missing/corrupt/mismatched sources.
  const m = verifyVersionedAudio(root, routeId);
  if (m.manuscriptSha256 && api.data.cities.flatMap((city) => city.routes).find((route) => route.id === routeId)?.fullGuide?.manuscriptSha256 !== m.manuscriptSha256) {
    throw new Error(`${routeId}: manuscript hash mismatch`);
  }
  versionedAudio[routeId] = m;
}
function attachTimeline(routeId, segments, asset) {
  const timeline = asset?.chapters || asset?.segments;
  if (!timeline) throw new Error(`${routeId}: missing chapter timeline in ${asset?.file || "unknown asset"}`);
  if (timeline.length !== segments.length) {
    throw new Error(`${routeId}: segment count mismatch (${segments.length} detail vs ${timeline.length} audio) in ${asset.file}`);
  }
  return segments.map((s, i) => {
    const t = timeline[i];
    if (t.textSha256 !== sha256Text(s.text)) {
      throw new Error(`${routeId}: text hash mismatch in ${asset.file} segment ${i}; rebuild audio before regenerating data`);
    }
    return { ...s, seconds: t.startSec, durationSec: t.durationSec, timeLabel: formatClock(t.startSec), durationLabel: formatClock(t.durationSec), ...(t.title ? { title: t.title, bodyText: t.bodyText || s.bodyText } : {}) };
  });
}

// Slim in-package data: navigation + map + sheet chrome only. Rich content
// (script/notes/anchor/segments/intro) ships as per-route JSON over jsDelivr,
// keeping the mini program main package under the 2 MB upload limit.
const CDN_BASE = "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/";
// Cover illustrations ship over CDN (keeps the main package under the 2 MB upload
// limit — error 80051). coverImage fields in the app data stay web-relative.
const cdnCover = (coverImage) => (coverImage ? CDN_BASE + coverImage : undefined);

// Chapter timing belongs in CDN details. Keep it out of the packaged index.
const compactAsset = ({ segments, ...asset }) => asset;
function compactAudio(audio) {
  if (!audio) return null;
  return {
    ...audio,
    intro: audio.intro && compactAsset(audio.intro),
    stops: Object.fromEntries(Object.entries(audio.stops || {}).map(([i, asset]) => [i, compactAsset(asset)]))
  };
}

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
    ...(route.coverImage ? { coverImage: cdnCover(route.coverImage), coverCredit: route.coverCredit || "" } : {}),
    audioMinutes: versionedAudio[route.id]
      ? Math.max(1, Math.floor(versionedAudio[route.id].assets.reduce((sum, a) => sum + a.durationSec, 0) / 60))
      : api.recordedMinutes(route, audioManifest.routes[route.id]),
    audio: versionedAudio[route.id]
      ? {
          intro: { src: `audio-assets/${route.id}/${versionedAudio[route.id].version}/${versionedAudio[route.id].assets.find((asset) => asset.kind === "intro").file}`, durationSeconds: versionedAudio[route.id].assets.find((asset) => asset.kind === "intro").durationSec },
          stops: Object.fromEntries(versionedAudio[route.id].assets.filter((asset) => asset.kind === "stop").map((asset) => [String(asset.stopIndex), { src: `audio-assets/${route.id}/${versionedAudio[route.id].version}/${asset.file}`, durationSeconds: asset.durationSec }]))
        }
      : compactAudio(audioManifest.routes[route.id]),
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

// Optional per-stop hand-drawn illustrations (DW GPT Image, v09 pilot batch).
let stationIllustrations = {};
try {
  stationIllustrations = JSON.parse(readFileSync(join(root, "data", "station-illustrations.json"), "utf8"));
} catch {}

// Optional real-geography layouts (OSM, produced by scripts/fetch-geo-layout.mjs).
let routeLayouts = {};
try {
  routeLayouts = JSON.parse(readFileSync(join(root, "data", "route-layout.json"), "utf8"));
} catch {}

for (const city of api.data.cities) {
  for (const route of city.routes) {
    const layout = api.visitorLayout(route, routeLayouts[route.id]);
    const fullLayout = layout && layout.stopsXy?.length === route.stops.length && (layout.confident ?? 0) >= 0.6 ? layout : null;
    const anchorLayout = !fullLayout && layout?.anchorOnly && layout.features ? { stopsXy: null, features: layout.features } : null;
    const usableLayout = fullLayout || anchorLayout;
    const audio = versionedAudio[route.id] || null;
    const introSegments = api.buildRouteIntroSegments(route, 0).map((s) => ({ minute: s.minute, seconds: s.seconds, label: s.label, title: s.title, bodyText: s.bodyText, text: s.text, textSha256: s.textSha256, isPause: Boolean(s.isPause) }));
    const stopSegments = route.stops.map((stop, index) =>
      api.buildStopAudioSegments(route, stop, index).map((s) => ({ minute: s.minute, seconds: s.seconds, label: s.label, title: s.title, bodyText: s.bodyText, text: s.text, textSha256: s.textSha256, isPause: Boolean(s.isPause) }))
    );
    if (audio) {
      const introAsset = audio.assets.find((a) => a.kind === "intro");
      attachTimeline(route.id, introSegments, introAsset).forEach((s, i) => Object.assign(introSegments[i], { seconds: s.seconds, durationSec: s.durationSec }));
      stopSegments.forEach((segs, index) => {
        const asset = audio.assets.find((a) => a.kind === "stop" && a.stopIndex === index);
        attachTimeline(route.id, segs, asset).forEach((s, i) => Object.assign(segs[i], { seconds: s.seconds, durationSec: s.durationSec }));
      });
    }
    const measured = audioManifest.routes[route.id];
    if (!audio && measured) {
      if (!api.recordedMinutes(route, measured)) throw new Error(route.id + ": incomplete audio durations");
      for (const [asset, segments] of [[measured.intro, introSegments], ...stopSegments.map((segs, i) => [measured.stops[i], segs])]) {
        if (!asset.segments) continue;
        attachTimeline(route.id, segments, asset).forEach((s, i) => {
          Object.assign(segments[i], { seconds: s.seconds, durationSec: s.durationSec, minute: s.seconds / 60 });
        });
      }
    }
    const detail = {
      routeId: route.id,
      sourceNote: api.routeSourceNotes[route.id] || "",
      ...(((api.editorialSources || {})[route.id] || []).length ? { sources: api.editorialSources[route.id] } : {}),
      ...(audio ? { audioVersion: audio.version } : {}),
      layout: layout?.schematic ? layout : usableLayout ? {
        ...(layout.note && layout.navigationVerified === false ? { note: layout.note, navigationVerified: false } : {}),
        stopsXy: usableLayout.stopsXy || null,
        features: usableLayout.features,
        ...(layout.projection?.metersPerPixel ? { pixelsPerMeter: 1 / layout.projection.metersPerPixel } : {}),
        // Optional verified-geography extensions (present only where a route
        // provides them — currently Yungang): real opening point and the
        // bbox-fit window for the opt-in geographic rendering path.
        ...(usableLayout.introXy ? { introXy: usableLayout.introXy } : {}),
        ...(usableLayout.geoFit ? { geoFit: usableLayout.geoFit } : {})
      } : null,
      intro: introSegments,
      stops: route.stops.map((stop, index) => ({
        script: stop.script,
        notes: stop.notes || [],
        anchor: (api.contentAnchors[route.id] || [])[index] || "",
        image: stopImages[`${route.id}/${index}`]?.file || "",
        imageCredit: stopImages[`${route.id}/${index}`]?.name || "",
        illustration: stationIllustrations[`${route.id}/${index}`]?.file || "",
        segments: stopSegments[index]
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
    ...(city.coverImage ? { coverImage: cdnCover(city.coverImage), coverCredit: city.coverCredit || "" } : {}),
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
