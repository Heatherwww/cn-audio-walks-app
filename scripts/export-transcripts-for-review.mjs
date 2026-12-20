// Exports the app's CURRENT full spoken transcripts (what the TTS actually says) into
// data-expansion/parallel-20260917/writing/_当前完整稿/<cityId>.md — one file per city —
// so reviewers on Google Drive (Digital Worker / GPT) can read the real current text.
// Usage: node scripts/export-transcripts-for-review.mjs [cityId]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import vm from "node:vm";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const appCode = readFileSync(resolve(root, "app.js"), "utf8");
const only = process.argv[2] || null;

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
vm.runInContext(`${appCode}
globalThis.__api = { data, cityIntros, buildStopAudioSegments, buildRouteIntroSegments, contentAnchorForStop };`, context);
const api = context.__api;

const fmtMin = (m) => {
  const whole = Math.floor(m), sec = Math.round((m - whole) * 60);
  return sec === 60 ? `${whole + 1}:00` : `${whole}:${String(sec).padStart(2, "0")}`;
};

const outDir = resolve(root, "data-expansion/parallel-20260917/writing/_当前完整稿");
mkdirSync(outDir, { recursive: true });

let count = 0;
for (const city of api.data.cities) {
  if (only && city.id !== only) continue;
  const L = [];
  L.push(`# ${city.name}（${city.id}）当前完整文稿`, "");
  L.push(`> 本文件由 scripts/export-transcripts-for-review.mjs 从 app.js 数据模型导出，是用户实际听到的全文（含生成器拼装的章节与留白）。`, "");
  const cityIntro = api.cityIntros[city.id] || city.overview || "";
  L.push(`## 城市开场（约 ${Math.max(1, Math.ceil(cityIntro.length / 240))} 分钟）`, "", cityIntro, "");
  for (const route of city.routes) {
    L.push(`---`, `## 路线：${route.title}（${route.id}）`);
    L.push(`- 主题：${route.theme}；源稿预计用时（未实测） ${route.duration}；源稿距离（未实测） ${route.distance}；${route.start} → ${route.end}；站点序列仅作观察主题索引，非已验证连续游线`);
    L.push("", "### 路线开场", "");
    for (const seg of api.buildRouteIntroSegments(route)) L.push(`- [${seg.label || "开场"}] ${seg.text}`);
    if (route.fullGuide?.version) {
      L.push("", `### 完整导览版（fullGuide ${route.fullGuide.version}）`, "");
      for (const ch of route.fullGuide.intro?.chapters || []) L.push(`- [开场 ${ch.id || ""}] ${ch.text}`);
      route.fullGuide.stops.forEach((s, i) => {
        L.push("", `#### 第 ${i + 1} 站：${route.stops[i]?.title || s.file || "未命名"}`, "");
        for (const ch of s.chapters) L.push(`- [${ch.id}] ${ch.title || ""}：${ch.text}`);
      });
      continue;
    }
    route.stops.forEach((stop, i) => {
      L.push("", `#### 第 ${i + 1} 站：${stop.title}（站位：${stop.location}）`, "");
      const anchor = api.contentAnchorForStop(route, i);
      if (anchor) L.push(`- 现场锚点：${anchor}`);
      for (const seg of api.buildStopAudioSegments(route, stop, i)) {
        const tag = seg.isPause ? "留白" : (seg.label || "");
        L.push(`- [${fmtMin(seg.minute)} ${tag}] ${seg.text}`);
      }
    });
  }
  const file = resolve(outDir, `${city.id}.md`);
  writeFileSync(file, L.join("\n"), "utf8");
  count++;
  console.log(`${city.id}: ${L.length} lines -> ${file}`);
}
console.log(`done: ${count} cities exported`);
