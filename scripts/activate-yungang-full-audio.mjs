import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const version = "20260914-full-v02";
const manifest = JSON.parse(readFileSync(resolve(root, "audio-assets/yungang", version, "manifest.json"), "utf8"));
writeFileSync(resolve(root, "audio-assets/yungang/current.json"), `${JSON.stringify({ version, path: `audio-assets/yungang/${version}/` }, null, 2)}\n`, "utf8");
const rootManifestPath = resolve(root, "audio-assets/manifest.json");
const rootManifest = JSON.parse(readFileSync(rootManifestPath, "utf8"));
const route = rootManifest.routes.yungang;
const base = `audio-assets/yungang/${version}/`;
const asset = (kind, stopIndex) => manifest.assets.find((item) => item.kind === kind && (stopIndex == null || item.stopIndex === stopIndex));
const shared = (item, label) => ({
  src: `${base}${item.file}`,
  durationSeconds: item.durationSec,
  label,
  voice: manifest.voice,
  assetVersion: version,
  sha256: item.sha256
});
route.intro = shared(asset("intro"), "大同 · 云冈石窟半日线 · 路线开场");
route.stops = Object.fromEntries(manifest.assets.filter((item) => item.kind === "stop").map((item) => [String(item.stopIndex), shared(item, `大同 · 云冈石窟半日线 · 第 ${item.stopIndex + 1} 站`)]));
route.audioVersion = version;
writeFileSync(rootManifestPath, `${JSON.stringify(rootManifest, null, 2)}\n`, "utf8");
console.log(`activated ${version}: ${manifest.totalDurationSec}s`);
