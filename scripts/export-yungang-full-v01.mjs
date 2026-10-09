// Yungang full-guide audio staging pipeline (2026-09-10, version 20260910-full-v01).
// Mechanical production only: extracts speakable chapters from the parent-authored
// markdown (开场 + 第一站..第五站, stopping before 资料与核对记录), strips inline
// [S#]/[P#] reference markers (never words), speaks each ### section (and the
// opening block) once with its de-numbered title, synthesizes every chapter via
// Edge TTS (zh-CN-YunxiNeural, -5%), measures with ffprobe, concatenates per
// station without inserted pauses, and records actual startSec/durationSec and
// sha256 of text and files. No estimated offsets, no prose changes.
//
// Usage:
//   node scripts/export-yungang-full-v01.mjs --input=data-expansion/yungang-full-guide-20260910-v02.md --version=20260910-full-v01
//   node scripts/export-yungang-full-v01.mjs --extract-only ...   (review JSON/txt only)
//
// Staging lives in audio-assets/yungang/.staging-<version>/ and survives failures
// (finished chapters are reused via text-hash sidecars). The final directory
// audio-assets/yungang/<version>/ is created exclusively — the run fails if it
// already exists. Old assets, pointers and manifests are never touched.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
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

function parseArgs(argv) {
  const options = { input: "", version: "", extractOnly: false };
  for (const arg of argv) {
    if (arg === "--extract-only") { options.extractOnly = true; continue; }
    if (!arg.startsWith("--")) continue;
    const [key, value = ""] = arg.slice(2).split("=");
    if (key === "input") options.input = value;
    if (key === "version") options.version = value;
    if (key === "extract-only") options.extractOnly = value !== "false";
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
  [/^第二站上/, { kind: "stop", stopIndex: 1 }],
  [/^第二站下/, { kind: "stop", stopIndex: 1 }],
  [/^第三站/, { kind: "stop", stopIndex: 2 }],
  [/^第四站/, { kind: "stop", stopIndex: 3 }],
  [/^第五站/, { kind: "stop", stopIndex: 4 }]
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
    // spoken text: de-numbered title once, then paragraphs verbatim
    const spoken = [chapter.spokenTitle, ...paragraphs].join("。").replace(/。。/g, "。") ;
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
      station = { ...hit[1], majorTitle: title };
      if (hit[1].kind === "intro") {
        // the opening section is itself one chapter; speak the part after ｜
        const spokenTitle = title.includes("｜") ? title.split("｜").pop().trim() : title.trim();
        chapter = { id: "0.0", kind: "intro", stopIndex: null, title, spokenTitle, lines: [] };
      }
      continue;
    }
    const sub = /^###\s+([\d.]+)\s+(.+)$/.exec(line);
    if (sub) {
      flush();
      if (!station || station.kind !== "stop") throw new Error(`chapter ${sub[1]} outside a station section`);
      chapter = { id: sub[1], kind: "stop", stopIndex: station.stopIndex, title: `${sub[1]} ${sub[2].trim()}`, spokenTitle: sub[2].trim(), lines: [] };
      continue;
    }
    if (chapter) chapter.lines.push(line);
  }
  flush();
  if (chapters.length !== 30) throw new Error(`expected 30 chapters, extracted ${chapters.length}`);
  const counts = [0, 0, 0, 0, 0];
  chapters.forEach((c) => { if (c.kind === "stop") counts[c.stopIndex] += 1; });
  if (chapters[0].kind !== "intro") throw new Error("first chapter must be the opening");
  return { chapters, stationChapterCounts: counts };
}

// ---- synthesis with staging resume ----
async function synthesizeChapter({ stagingDir, chapter, index }) {
  const stem = `ch-${String(index).padStart(2, "0")}`;
  const wavPath = join(stagingDir, `${stem}.wav`);
  const sidecarPath = join(stagingDir, `${stem}.json`);
  if (existsSync(wavPath) && existsSync(sidecarPath)) {
    const side = JSON.parse(readFileSync(sidecarPath, "utf8"));
    if (side.textSha256 === chapter.textSha256) {
      return { wavPath, durationSec: side.durationSec, reused: true };
    }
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
  return { wavPath, durationSec, reused: false };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const markdown = readFileSync(resolve(options.input), "utf8");
  const manuscriptSha256 = sha256Text(markdown);
  const { chapters, stationChapterCounts } = extractChapters(markdown);

  const reviewDir = resolve("temp/qa");
  await mkdir(reviewDir, { recursive: true });
  const review = {
    version: options.version,
    input: options.input,
    manuscriptSha256,
    extractedAt: new Date().toISOString(),
    chapterCount: chapters.length,
    stationChapterCounts,
    chapters: chapters.map((c) => ({
      id: c.id, kind: c.kind, stopIndex: c.stopIndex, title: c.title,
      textSha256: c.textSha256, chars: c.text.length, paragraphs: c.paragraphs
    }))
  };
  await writeFile(join(reviewDir, `yungang-full-guide-${options.version}-review.json`), `${JSON.stringify(review, null, 2)}\n`, "utf8");
  const transcript = chapters.map((c) => `### ${c.title}\n\n${c.text}`).join("\n\n");
  await writeFile(join(reviewDir, `yungang-full-guide-${options.version}-transcript.txt`), `manuscriptSha256: ${manuscriptSha256}\n\n${transcript}\n`, "utf8");
  console.log(`extracted ${chapters.length} chapters (intro 1, stops ${stationChapterCounts.join("/")}), manuscript ${manuscriptSha256.slice(0, 12)}`);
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
      const r = await synthesizeChapter({ stagingDir, chapter: chapters[i], index: i });
      synth.push(r);
      console.log(`ch ${i + 1}/30 ${chapters[i].title} ${r.durationSec.toFixed(2)}s${r.reused ? " (reused)" : ""}`);
    } catch (error) {
      failed += 1;
      console.error(`FAILED ch ${i + 1}/30 ${chapters[i].title}: ${String(error.message || error).slice(0, 300)}`);
      synth.push(null);
    }
  }
  if (failed > 0) {
    console.error(`aborted before concat: ${failed}/30 chapters failed; staging kept at ${stagingDir}; rerun to resume`);
    process.exitCode = 1;
    return;
  }

  // all chapters measured — create the immutable final directory exclusively
  await mkdir(finalDir); // throws EEXIST if present

  const stopStems = { 0: "stop-01", 1: "stop-02", 2: "stop-03-009-013-caves", 3: "stop-04", 4: "stop-05" };
  const groups = [{ kind: "intro", stopIndex: null, fileStem: "intro", chapters: [] }];
  for (let s = 0; s < 5; s += 1) groups.push({ kind: "stop", stopIndex: s, fileStem: stopStems[s], chapters: [] });
  chapters.forEach((c, i) => {
    const g = c.kind === "intro" ? groups[0] : groups[c.stopIndex + 1];
    g.chapters.push({ chapter: c, synth: synth[i] });
  });

  const tempRoot = await mkdtemp(join(tmpdir(), "yg-full-concat-"));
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
          durationSec: Math.round(c.synth.durationSec * 1000) / 1000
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

    // verify written files before manifest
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
      note: "Staging only: current.json / global manifest / app data NOT updated. Chapter startSec/durationSec are ffprobe-measured from synthesized wav pieces; textSha256 binds each chapter to the parent-authored markdown text.",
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
