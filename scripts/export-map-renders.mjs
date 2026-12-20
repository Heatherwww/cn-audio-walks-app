// Batch-render every route's current map (web SVG, real layout) to PNG for review.
// Output: data-expansion/parallel-20260917/visual/_当前地图/<routeId>-1440.png and -390.png + index.json
// Usage: node scripts/export-map-renders.mjs [--only routeId] [--desktop-only]
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import vm from "node:vm";
import { resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import http from "node:http";

const root = resolve(import.meta.dirname, "..");
const outDir = resolve(root, "data-expansion/parallel-20260917/visual/_当前地图");
mkdirSync(outDir, { recursive: true });
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const desktopOnly = process.argv.includes("--desktop-only");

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
vm.runInContext(`${readFileSync(resolve(root, "app.js"), "utf8")}\nglobalThis.__api = { data };`, context);
const routes = [];
for (const city of context.__api.data.cities) {
  for (const route of city.routes) {
    if (!only || route.id === only) routes.push({ city: city.id, id: route.id, title: route.title, stops: route.stops.length });
  }
}
console.log(`${routes.length} routes to render`);

const PORT = 8777;
async function serverUp() {
  return new Promise((res) => {
    const req = http.get(`http://127.0.0.1:${PORT}/index.html`, (r) => { r.resume(); res(r.statusCode === 200); });
    req.on("error", () => res(false));
    req.setTimeout(2000, () => { req.destroy(); res(false); });
  });
}
if (!(await serverUp())) {
  console.log("starting dev-local-server...");
  const srv = spawn(process.execPath, [resolve(root, "scripts/dev-local-server.mjs")], { cwd: root, stdio: "ignore", detached: true });
  srv.unref();
  for (let i = 0; i < 30 && !(await serverUp()); i++) await new Promise((r) => setTimeout(r, 1000));
  if (!(await serverUp())) throw new Error("dev server failed to start");
}

const meta = [];
let done = 0, failed = 0;
for (const r of routes) {
  const url = `http://127.0.0.1:${PORT}/index.html?city=${r.city}&route=${r.id}&v=map-export-20261125`;
  const shots = desktopOnly ? [["1440", "1000"]] : [["1440", "1000"], ["390", "844"]];
  for (const [w, h] of shots) {
    const out = resolve(outDir, `${r.id}-${w}.png`);
    if (existsSync(out)) { done++; continue; }
    const res = spawnSync(process.execPath, [resolve(root, "qa-screenshot.mjs"), w, h, out, url], { cwd: root, stdio: "pipe", timeout: 60000 });
    if (res.status === 0 && existsSync(out)) { done++; }
    else { failed++; console.log(`FAIL ${r.id}-${w}: ${String(res.stderr || res.stdout).slice(-200)}`); }
  }
  meta.push(r);
  if ((done + failed) % 20 === 0) console.log(`progress: ${done} ok, ${failed} fail, ${meta.length}/${routes.length} routes`);
}
writeFileSync(resolve(outDir, "index.json"), JSON.stringify({ generatedAt: new Date().toISOString(), routes: meta }, null, 2), "utf8");
// keep the exact layout data used for these renders alongside for review
copyFileSync(resolve(root, "data/route-layout.json"), resolve(outDir, "route-layout.json"));
console.log(`done: ${done} rendered, ${failed} failed -> ${outDir}`);
