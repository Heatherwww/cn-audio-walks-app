// Yungang full-guide audio staging pipeline (2026-09-14, version 20260914-full-v02).
// Adapted from export-yungang-full-v01.mjs for manuscript v04:
//   data-expansion/yungang-full-guide-20260914-v04.md
// v04 structure: 开场 + 6 stations (第一站..第六站) + 27 chapters
//   (1.1-1.3, 2.1-2.5, 2.7-2.9, 3.1-3.5, 4.1-4.7, 5.1, 5.3-5.5; IDs 2.6/5.2
//   were removed in v03 and are NOT renumbered). Chapter list is parsed from
//   the actual ### headings, never assumed.
// Extraction rule (per manuscript 制作边界): speak 开场 + station headings +
// chapter titles + chapter bodies; EXCLUDE 章节表 / 资料与核对记录 /
// 关键断言核对记录 / 发音与制作备注 / Changelog and all [S#]/[P#] markers.
// The de-numbered station heading (part after ｜) is spoken once, at the start
// of the first chapter of that station. No "next" lines are appended — v04
// transitions already live in the chapter bodies.
// Unchanged chapters reuse the per-chapter wav from the frozen v01 staging
// (audio-assets/yungang/.staging-20260910-full-v01) ONLY when the extracted
// text sha256 matches the v01 manifest entry for the same chapter id; the
// exact wav bytes are copied and provenance is recorded in the manifest.
//
// Usage:
//   node scripts/export-yungang-full-v02.mjs --input=data-expansion/yungang-full-guide-20260914-v04.md --version=20260914-full-v02
//   node scripts/export-yungang-full-v02.mjs --extract-only ...
import { createHash } from "node:crypto";
import { existsSync, readFileSync, copyFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile, rm, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const FFMPEG_DIR = String.raw`C:\Users\heather.wang\Tools\ffmpeg\bin`;
const FFMPEG = join(FFMPEG_DIR, "ffmpeg.exe");
const FFPROBE = join(FFMPEG_DIR, "ffprobe.exe");
const PYTHON = resolve(".venv-tts/Scripts/python.exe");
const VOICE = "zh-CN-YunxiNeural";
const RATE = "--rate=-5%";
const V01_DIR = resolve("audio-assets/yungang/20260910-full-v01");
const V01_STAGING = resolve("audio-assets/yungang/.staging-20260910-full-v01");
const EXPECTED_CHAPTERS = 28; // intro + 27 chapters (v04 fixed ID scheme)

function parseArgs(argv) {
  const options = { input: "", version: "", extractOnly: false };
  for (const arg of argv) {
    if (arg === "--extract-only") { options.extractOnly = true; continue; }
    if (!arg.startsWith("--")) continue;
    const [key, value = ""] = arg.slice(2).split("=");
    if (key === "input") options.input = value;
    if (key === "version") options.version = value;
  }
  if (!options.input || !options.version) throw new Error("usage: --input=<md> --version=<version> [--extract-only]");
  return options;
}

function sha256Text(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function probeSeconds(path) {
  const value = spawnSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path], { encoding: "utf8" });
  if (value.status !== 0) throw new Error(`ffprobe failed for ${path}`);
  return Number(value.stdout.trim()) || 0;
}

function concatListLine(path) {
  return `file '${path.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}

// ---- extraction ----
const STATION_OF = [
  [/^开场/, { kind: "intro", stopIndex: null }],
  [/^第一站/, { kind: "stop", stopIndex: 0 }],
  [/^第二站/, { kind: "stop", stopIndex: 1 }],
  [/^第三站/, { kind: "stop", stopIndex: 2 }],
  [/^第四站/, { kind: "stop", stopIndex: 3 }],
  [/^第五站/, { kind: "stop", stopIndex: 4 }],
  [/^第六站/, { kind: "stop", stopIndex: 5 }]
];

function stripMarkers(text) {
  return text.replace(/\s*\[(?:S|P)\d+\]/g, "");
}

function extractChapters(markdown) {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith("## 开场"));
  const end = lines.findIndex((l) => l.startsWith("## 资料与核对记录"));
  if (start < 0 || end < 0 || end <= start) throw new Error("cannot locate 开场..资料与核对记录 span");
  const body = lines.slice(start, end);

  let station = null;
  let chapter = null;
  const chapters = [];
  const flush = () => {
    if (!chapter) return;
    const paragraphs = chapter.lines
      .join("\n")
      .split(/\n\s*\n/)
      .map((p) => stripMarkers(p.replace(/\s*\n\s*/g, "")).trim())
      .filter(Boolean);
    if (!paragraphs.length) throw new Error(`chapter ${chapter.id} has no paragraphs`);
    // spoken text: de-numbered title once, then paragraphs verbatim.
    // For the first chapter of a station, the de-numbered station heading is
    // spoken once in front (制作边界: 站点标题播读). No next-line appending.
    const parts = [];
    if (chapter.stationHeading) parts.push(chapter.stationHeading);
    parts.push(chapter.spokenTitle, ...paragraphs);
    const spoken = parts.join("。").replace(/。。/g, "。");
    chapter.paragraphs = paragraphs;
    chapter.text = spoken.endsWith("。") ? spoken : spoken + "。";
    chapter.textSha256 = sha256Text(chapter.text);
    chapters.push(chapter);
    chapter = null;
  };

  for (const line of body) {
    const major = /^## (.+)$/.exec(line);
    if (major) {
      flush();
      const title = major[1];
      const hit = STATION_OF.find(([re]) => re.test(title));
      if (!hit) throw new Error(`unmapped major section: ${title}`);
      station = { ...hit[1], majorTitle: title, headingSpoken: false };
      if (hit[1].kind === "intro") {
        const spokenTitle = title.includes("｜") ? title.split("｜").pop().trim() : title.trim();
        chapter = { id: "0.0", kind: "intro", stopIndex: null, title, spokenTitle, stationHeading: null, lines: [] };
      }
      continue;
    }
    const sub = /^###\s+([\d.]+)\s+(.+)$/.exec(line);
    if (sub) {
      flush();
      if (!station || station.kind !== "stop") throw new Error(`chapter ${sub[1]} outside a station section`);
      // station heading is spoken once, folded into the station's first chapter
      let stationHeading = null;
      if (!station.headingSpoken) {
        stationHeading = station.majorTitle.includes("｜") ? station.majorTitle.split("｜").pop().trim() : station.majorTitle.trim();
        station.headingSpoken = true;
      }
      chapter = { id: sub[1], kind: "stop", stopIndex: station.stopIndex, title: `${sub[1]} ${sub[2].trim()}`, spokenTitle: sub[2].trim(), stationHeading, lines: [] };
      continue;
    }
    if (chapter) chapter.lines.push(line);
  }
  flush();
  if (chapters.length !== EXPECTED_CHAPTERS) throw new Error(`expected ${EXPECTED_CHAPTERS} pieces (intro + 27 chapters), extracted ${chapters.length}`);
  if (chapters[0].kind !== "intro") throw new Error("first chapter must be the opening");
  return { chapters };
}

// ---- v01 reuse map: chapter id -> { textSha256, stagingIndex } ----
function loadV01ReuseMap() {
  const manifest = JSON.parse(readFileSync(join(V01_DIR, "manifest.json"), "utf8"));
  if (manifest.voice !== VOICE || manifest.rate !== "-5%") {
    throw new Error(`v01 voice/rate mismatch (${manifest.voice} ${manifest.rate}); no reuse allowed`);
  }
  const map = new Map();
  let index = 0;
  for (const asset of manifest.assets) {
    for (const ch of asset.chapters) {
      map.set(ch.id, { textSha256: ch.textSha256, stagingIndex: index });
      index += 1;
    }
  }
  return map;
}

// ---- synthesis with staging resume + v01 reuse ----
async function synthesizeChapter({ stagingDir, chapter, index, v01Map }) {
  const stem = `ch-${String(index).padStart(2, "0")}`;
  const wavPath = join(stagingDir, `${stem}.wav`);
  const sidecarPath = join(stagingDir, `${stem}.json`);
  if (existsSync(wavPath) && existsSync(sidecarPath)) {
    const side = JSON.parse(readFileSync(sidecarPath, "utf8"));
    if (side.textSha256 === chapter.textSha256) {
      return { wavPath, durationSec: side.durationSec, reused: side.reusedFrom || "staging" };
    }
  }
  // reuse from frozen v01 staging if the same chapter id had byte-identical text
  const v01 = v01Map.get(chapter.id);
  if (v01 && v01.textSha256 === chapter.textSha256) {
    const v01Stem = `ch-${String(v01.stagingIndex).padStart(2, "0")}`;
    const v01Wav = join(V01_STAGING, `${v01Stem}.wav`);
    const v01Side = join(V01_STAGING, `${v01Stem}.json`);
    if (!existsSync(v01Wav) || !existsSync(v01Side)) throw new Error(`v01 staging piece missing for ${chapter.id}`);
    const side = JSON.parse(readFileSync(v01Side, "utf8"));
    if (side.textSha256 !== chapter.textSha256) throw new Error(`v01 sidecar hash mismatch for ${chapter.id}`);
    copyFileSync(v01Wav, wavPath);
    const durationSec = probeSeconds(wavPath); // re-measure the copied bytes
    await writeFile(join(stagingDir, `${stem}.txt`), chapter.text, "utf8");
    await writeFile(sidecarPath, JSON.stringify({ textSha256: chapter.textSha256, durationSec, reusedFrom: `20260910-full-v01 staging ${v01Stem}` }), "utf8");
    return { wavPath, durationSec, reused: "v01" };
  }
  const textPath = join(stagingDir, `${stem}.txt`);
  const mp3Path = join(stagingDir, `${stem}.mp3`);
  await writeFile(textPath, chapter.text, "utf8");
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const r1 = spawnSync(PYTHON, ["-m", "edge_tts", "--voice", VOICE, RATE, "-f", textPath, "--write-media", mp3Path], { encoding: "utf8" });
      if (r1.status !== 0) throw new Error(`edge_tts failed: ${(r1.stderr || "").slice(-400)}`);
      const r2 = spawnSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3Path, "-ac", "1", "-ar", "16000", "-acodec", "pcm_s16le", wavPath], { encoding: "utf8" });
      if (r2.status !== 0) throw new Error(`ffmpeg convert failed: ${(r2.stderr || "").slice(-400)}`);
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError) throw lastError;
  const durationSec = probeSeconds(wavPath);
  await writeFile(sidecarPath, JSON.stringify({ textSha256: chapter.textSha256, durationSec }), "utf8");
  return { wavPath, durationSec, reused: null };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const markdown = readFileSync(resolve(options.input), "utf8");
  const manuscriptSha256 = sha256Text(markdown);
  const { chapters } = extractChapters(markdown);

  const reviewDir = resolve("temp/qa");
  await mkdir(reviewDir, { recursive: true });
  const review = {
    version: options.version,
    input: options.input,
    manuscriptSha256,
    extractedAt: new Date().toISOString(),
    chapterCount: chapters.length,
    chapters: chapters.map((c) => ({
      id: c.id, kind: c.kind, stopIndex: c.stopIndex, title: c.title,
      stationHeading: c.stationHeading,
      textSha256: c.textSha256, chars: c.text.length, paragraphs: c.paragraphs
    }))
  };
  await writeFile(join(reviewDir, `yungang-full-guide-${options.version}-review.json`), `${JSON.stringify(review, null, 2)}\n`, "utf8");
  const transcript = chapters.map((c) => `### ${c.title}\n\n${c.text}`).join("\n\n");
  await writeFile(join(reviewDir, `yungang-full-guide-${options.version}-transcript.txt`), `manuscriptSha256: ${manuscriptSha256}\n\n${transcript}\n`, "utf8");
  console.log(`extracted ${chapters.length} pieces, manuscript ${manuscriptSha256.slice(0, 12)}`);

  // byte-identity diff vs v01 manifest (reuse proof, computed even in extract-only)
  const v01Map = loadV01ReuseMap();
  const reuseReport = chapters.map((c) => {
    const v01 = v01Map.get(c.id);
    return { id: c.id, identical: !!(v01 && v01.textSha256 === c.textSha256), v01Present: !!v01 };
  });
  await writeFile(join(reviewDir, `yungang-full-guide-${options.version}-reuse-diff.json`), `${JSON.stringify(reuseReport, null, 2)}\n`, "utf8");
  console.log(`byte-identical to v01: ${reuseReport.filter((r) => r.identical).map((r) => r.id).join(", ") || "(none)"}`);
  if (options.extractOnly) return;

  const routeDir = resolve("audio-assets", "yungang");
  const finalDir = join(routeDir, options.version);
  if (existsSync(finalDir)) throw new Error(`refusing to write: ${finalDir} already exists (immutable)`);
  const stagingDir = join(routeDir, `.staging-${options.version}`);
  await mkdir(stagingDir, { recursive: true });

  const synth = [];
  let failed = 0;
  for (let i = 0; i < chapters.length; i += 1) {
    try {
      const r = await synthesizeChapter({ stagingDir, chapter: chapters[i], index: i, v01Map });
      synth.push(r);
      console.log(`ch ${i + 1}/${chapters.length} ${chapters[i].title} ${r.durationSec.toFixed(2)}s${r.reused ? ` (reused: ${r.reused})` : ""}`);
    } catch (error) {
      failed += 1;
      console.error(`FAILED ch ${i + 1}/${chapters.length} ${chapters[i].title}: ${String(error.message || error).slice(0, 300)}`);
      synth.push(null);
    }
  }
  if (failed > 0) {
    console.error(`aborted before concat: ${failed}/${chapters.length} chapters failed; staging kept at ${stagingDir}; rerun to resume`);
    process.exitCode = 1;
    return;
  }

  await mkdir(finalDir); // throws EEXIST if present

  const groupStems = { 0: "stop-01", 1: "stop-02", 2: "stop-03", 3: "stop-04-009-013-caves", 4: "stop-05", 5: "stop-06-museum" };
  const groups = [{ kind: "intro", stopIndex: null, fileStem: "intro", chapters: [] }];
  for (let s = 0; s < 6; s += 1) groups.push({ kind: "stop", stopIndex: s, fileStem: groupStems[s], chapters: [] });
  chapters.forEach((c, i) => {
    const g = c.kind === "intro" ? groups[0] : groups[c.stopIndex + 1];
    g.chapters.push({ chapter: c, synth: synth[i] });
  });

  const tempRoot = await mkdtemp(join(tmpdir(), "yg-full-v02-concat-"));
  const assets = [];
  try {
    for (const g of groups) {
      const listPath = join(tempRoot, `${g.fileStem}.txt`);
      await writeFile(listPath, g.chapters.map((c) => concatListLine(c.synth.wavPath)).join("\n"), "utf8");
      const outputPath = join(finalDir, `${g.fileStem}.mp3`);
      const r = spawnSync(FFMPEG, [
        "-hide_banner", "-loglevel", "error", "-y",
        "-f", "concat", "-safe", "0", "-i", listPath,
        "-af", "loudnorm=I=-13:TP=-1.5:LRA=11",
        "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", "96k",
        outputPath
      ], { encoding: "utf8" });
      if (r.status !== 0) throw new Error(`ffmpeg concat failed for ${g.fileStem}: ${(r.stderr || "").slice(-400)}`);

      const transcriptPath = join(finalDir, `${g.fileStem}.txt`);
      await writeFile(transcriptPath, g.chapters.map((c) => `${c.chapter.title}\n${c.chapter.text}`).join("\n\n"), "utf8");

      let cursor = 0;
      const timeline = g.chapters.map((c) => {
        const entry = {
          id: c.chapter.id,
          title: c.chapter.title,
          text: c.chapter.text,
          textSha256: c.chapter.textSha256,
          startSec: Math.round(cursor * 1000) / 1000,
          durationSec: Math.round(c.synth.durationSec * 1000) / 1000,
          audioSource: c.synth.reused === "v01" ? "reused-20260910-full-v01" : "regenerated"
        };
        cursor += c.synth.durationSec;
        return entry;
      });
      const durationSec = probeSeconds(outputPath);
      if (Math.abs(durationSec - cursor) > 1.5) {
        throw new Error(`${g.fileStem}: measured asset ${durationSec}s diverges from chapter sum ${cursor}s`);
      }
      assets.push({
        kind: g.kind,
        ...(g.stopIndex == null ? {} : { stopIndex: g.stopIndex }),
        file: `${g.fileStem}.mp3`,
        durationSec: Math.round(durationSec * 1000) / 1000,
        sha256: sha256Text(await readFile(outputPath)),
        sizeBytes: (await stat(outputPath)).size,
        chapters: timeline
      });
      console.log(`asset ${g.fileStem}.mp3 ${durationSec.toFixed(1)}s (${g.chapters.length} chapters)`);
    }

    for (const asset of assets) {
      const buffer = await readFile(join(finalDir, asset.file));
      if (sha256Text(buffer) !== asset.sha256) throw new Error(`${asset.file}: hash mismatch after write`);
    }

    const totalSec = assets.reduce((s, a) => s + a.durationSec, 0);
    const manifest = {
      version: options.version,
      manuscript: options.input,
      manuscriptSha256,
      generatedAt: new Date().toISOString(),
      voice: VOICE,
      rate: "-5%",
      routeId: "yungang",
      note: "Staging only: current.json / global manifest / app data NOT updated. Chapter startSec/durationSec are ffprobe-measured from synthesized wav pieces; textSha256 binds each chapter to the parent-authored markdown text. Station headings are spoken once, folded into the first chapter of each station. Chapters byte-identical to v01 reuse the frozen v01 per-chapter wav (audioSource=reused-20260910-full-v01); all others were regenerated with the same voice/rate.",
      totalDurationSec: Math.round(totalSec * 1000) / 1000,
      assets
    };
    await writeFile(join(finalDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    console.log(`TOTAL ${(totalSec / 60).toFixed(1)} min across ${assets.length} assets; manifest written`);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
