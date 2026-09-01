import { readFileSync } from "node:fs";
import vm from "node:vm";
import { resolve } from "node:path";

// Content QA from linguistic-study/REPORT.md: no 10-char string (punctuation
// stripped) should appear in 5+ stops, and total template coverage should stay
// low. Human travel writing measures 0% by this metric; the old drafts sat at 26%.
// Run: node scripts/check-template-coverage.mjs

const root = resolve(import.meta.dirname, "..");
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
vm.runInContext(`${readFileSync(resolve(root, "app.js"), "utf8")}
globalThis.__api = { data, buildRouteIntroSegments, buildStopAudioSegments };`, context);
const api = context.__api;

const N = 10;
const counts = new Map();
let totalChars = 0;

for (const city of api.data.cities) {
  for (const route of city.routes) {
    const texts = [
      ...api.buildRouteIntroSegments(route, 0).map((s) => s.text),
      ...route.stops.flatMap((stop, i) => api.buildStopAudioSegments(route, stop, i).map((s) => s.text))
    ];
    for (const text of texts) {
      const clean = text.replace(/[\s\p{P}\p{S}]/gu, "");
      totalChars += clean.length;
      const seen = new Set();
      for (let i = 0; i + N <= clean.length; i += 1) {
        seen.add(clean.slice(i, i + N));
      }
      for (const gram of seen) counts.set(gram, (counts.get(gram) || 0) + 1);
    }
  }
}

const repeated = [...counts.entries()].filter(([, c]) => c >= 5).sort((a, b) => b[1] - a[1]);
const repeatedGrams = new Set(repeated.map(([g]) => g));
let covered = 0;
for (const city of api.data.cities) {
  for (const route of city.routes) {
    const texts = [
      ...api.buildRouteIntroSegments(route, 0).map((s) => s.text),
      ...route.stops.flatMap((stop, i) => api.buildStopAudioSegments(route, stop, i).map((s) => s.text))
    ];
    for (const text of texts) {
      const clean = text.replace(/[\s\p{P}\p{S}]/gu, "");
      for (let i = 0; i + N <= clean.length; i += 1) {
        if (repeatedGrams.has(clean.slice(i, i + N))) covered += 1;
      }
    }
  }
}

const coverage = totalChars ? (covered / totalChars) * 100 : 0;
console.log(`10-char strings appearing in >=5 texts: ${repeated.length}`);
console.log(`template coverage: ${coverage.toFixed(2)}% (target < 12%, human baseline 0%, old drafts 26.47%)`);
console.log("top offenders:");
repeated.slice(0, 10).forEach(([gram, count]) => console.log(`  ${count}x  ${gram}`));

if (coverage > 12) {
  console.error("FAIL: template coverage above 12%");
  process.exit(1);
}
console.log("OK");
