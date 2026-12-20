import { readFileSync } from "node:fs";
import vm from "node:vm";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const appCode = readFileSync(resolve(root, "app.js"), "utf8");
const appElement = { innerHTML: "", addEventListener() {}, contains() { return true; }, querySelectorAll() { return []; } };
const context = {
  console, Date, URLSearchParams, setInterval, clearInterval, setTimeout, clearTimeout,
  Blob: class Blob {}, URL: { createObjectURL() { return "blob:x"; }, revokeObjectURL() {} },
  SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
  document: { querySelector: (s) => (s === "#app" ? appElement : null), addEventListener() {}, createElement: () => ({ href: "", download: "", click() {}, remove() {} }), body: { appendChild() {} } },
  window: { location: { search: "" }, addEventListener() {}, setInterval, clearInterval, setTimeout, clearTimeout,
    localStorage: { getItem() { return null; }, setItem() {} }, speechSynthesis: { cancel() {}, speak() {} },
    SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } }, matchMedia: () => ({ matches: false }) }
};
vm.createContext(context);
vm.runInContext(appCode + "\nglobalThis.__api = { data, buildAudioProductionManifest };", context);
const manifest = vm.runInContext("__api.buildAudioProductionManifest()", context);
const bad = manifest.routes.filter((r) => !r.readyForAudioDraft);
console.log("not ready:", bad.length, "of", manifest.routes.length);
for (const r of bad.slice(0, 12)) {
  const failed = r.quality.filter((q) => !q.ok).map((q) => q.label + "=" + q.value);
  console.log(r.routeId, "->", failed.join(", "));
}
