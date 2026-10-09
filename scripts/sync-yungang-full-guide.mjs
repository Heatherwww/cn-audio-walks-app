import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const manifestPath = resolve(root, "audio-assets/yungang/20260914-full-v02/manifest.json");
const manuscriptPath = resolve(root, "data-expansion/yungang-full-guide-20260914-v04.md");
const datongPath = resolve(root, "data-expansion/datong.js");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const manuscript = readFileSync(manuscriptPath, "utf8");
const manuscriptSha256 = createHash("sha256").update(manuscript, "utf8").digest("hex");
if (manifest.manuscriptSha256 !== manuscriptSha256) {
  throw new Error(`manuscript hash mismatch: manifest=${manifest.manuscriptSha256} actual=${manuscriptSha256}`);
}
const ledger = manuscript
  .slice(manuscript.indexOf("## 资料与核对记录"))
  .split(/\r?\n/)
  .filter((line) => /^- \[(?:S|P|研究院)/.test(line))
  .map((line) => {
    const match = line.match(/^- \[([^\]]+?)(?:\s+([^\]]+))?\]\((https?:\/\/[^)]+)\)：(.+)$/);
    if (!match) throw new Error(`unparseable source ledger line: ${line}`);
    return { id: match[2] ? match[1] : "source", label: match[2] || match[1], url: match[3], supports: match[4].replace(/[。；].*$/, "") };
  });
if (ledger.length < 10) throw new Error(`source ledger unexpectedly short: ${ledger.length}`);

const spokenTitle = (title) => title.replace(/^开场｜/, "").replace(/^\d+\.\d+\s+/, "");
// Station headings (## 第N站｜…) are spoken once, folded into the first chapter
// of each station; the chapter text therefore starts with "<heading>。<spokenTitle>。".
const stationHeadings = ["intro", ...manuscript.split(/\r?\n/)
  .filter((line) => /^## 第.站｜/.test(line))
  .map((line) => line.replace(/^## 第.站｜/, "").trim())];
const chapter = (item, stationIndex, chapterIndex) => {
  const spoken = spokenTitle(item.title);
  const prefix = `${spoken}。`;
  let bodyText;
  if (item.text.startsWith(prefix)) {
    bodyText = item.text.slice(prefix.length);
  } else if (chapterIndex === 0 && stationIndex > 0) {
    const headingPrefix = `${stationHeadings[stationIndex]}。${prefix}`;
    if (!item.text.startsWith(headingPrefix)) throw new Error(`chapter text missing station heading + spoken title: ${item.id}`);
    bodyText = item.text.slice(headingPrefix.length);
  } else {
    throw new Error(`chapter text does not start with spoken title: ${item.id}`);
  }
  return {
    id: item.id,
    title: item.title,
    spokenTitle: spoken,
    text: item.text,
    textSha256: item.textSha256,
    startSec: item.startSec,
    durationSec: item.durationSec,
    bodyText
  };
};
const assets = manifest.assets;
const introAsset = assets.find((asset) => asset.kind === "intro");
const stops = assets.filter((asset) => asset.kind === "stop").sort((a, b) => a.stopIndex - b.stopIndex);
const fullGuide = {
  version: manifest.version,
  routeId: manifest.routeId,
  manuscriptSha256: manifest.manuscriptSha256,
  totalDurationSec: manifest.totalDurationSec,
  sources: ledger,
  intro: { file: introAsset.file, durationSec: introAsset.durationSec, chapters: introAsset.chapters.map((item, i) => chapter(item, 0, i)) },
  stops: stops.map((asset) => ({ file: asset.file, durationSec: asset.durationSec, chapters: asset.chapters.map((item, i) => chapter(item, asset.stopIndex + 1, i)) }))
};
const encoded = JSON.stringify(fullGuide, null, 2);
const source = readFileSync(datongPath, "utf8");
const begin = "  // === YUNGANG FULL GUIDE BEGIN (generated; source manifest is immutable) ===";
const end = "  // === YUNGANG FULL GUIDE END ===";
const block = `${begin}\n  const yungangFullGuide = ${encoded};\n  yungang.fullGuide = yungangFullGuide;\n  ${end}`;
const beginIndex = source.indexOf(begin);
const endIndex = source.indexOf(end);
let next;
if (beginIndex >= 0 && endIndex >= beginIndex) {
  next = source.slice(0, beginIndex) + block + source.slice(endIndex + end.length);
} else {
  const anchor = "  yungang.terrain = \"hill\";";
  const anchorIndex = source.indexOf(anchor);
  if (anchorIndex < 0) throw new Error("yungang terrain anchor not found");
  const insertAt = anchorIndex + anchor.length;
  next = source.slice(0, insertAt) + `\n${block}` + source.slice(insertAt);
}
writeFileSync(datongPath, next, "utf8");
console.log(`synced ${fullGuide.intro.chapters.length + fullGuide.stops.reduce((n, s) => n + s.chapters.length, 0)} chapters, ${fullGuide.totalDurationSec}s, ${ledger.length} sources`);
