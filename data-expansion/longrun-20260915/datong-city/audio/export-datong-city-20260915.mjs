// datong-city (辽金古城线) full-guide audio staging pipeline, version 20260915-full-v01.
// Adapted from scripts/export-yungang-full-v02.mjs (read-only reference; the
// shared script and its outputs are NOT touched). Input manuscript:
//   data-expansion/longrun-20260915/datong-city/datong-city-full-guide-20260915-v03.md
// v03 structure: 开场 + 0.2 walking chapter + 5 stations (第一站..第五站) +
// 26 numbered chapters (1.1-1.3, 2.1-2.5, 3.1-3.5, 4.1-4.5, 5.1-5.7) +
// 结尾 6.1 = 28 spoken pieces. Chapter list is parsed from actual headings.
// Extraction rule (per manuscript 制作边界): speak 开场/0.2/station headings/
// chapter titles/bodies; EXCLUDE 章节表/资料与核对记录/关键断言核对记录/
// 发音与制作备注/Changelog and all [H#]/[S#]/[J#]/[P#]/[C#] markers. Station
// heading (part after ｜) is spoken once, folded into the station's first
// chapter. No prior staging exists -> every piece is freshly synthesized;
// no audio-assets/ paths are read or written: all outputs stay under
// data-expansion/longrun-20260915/datong-city/audio/.
// Muted-QA: this pipeline only synthesizes files; nothing is played. Audible
// QA (pronunciation of risk words listed in 发音与制作备注) is explicitly
// deferred to parent review and noted in the manifest.
//
// Usage:
//   node audio/export-datong-city-20260915.mjs --extract-only
//   node audio/export-datong-city-20260915.mjs --sample=0.2,2.2,3.1,5.5
//   node audio/export-datong-city-20260915.mjs
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile, rm, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const SITE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const AUDIO_DIR = join(SITE_DIR, "audio");
const INPUT_MD = join(SITE_DIR, "datong-city-full-guide-20260915-v03.md");
const VERSION = "20260915-full-v01";
const FFMPEG_DIR = String.raw`C:\Users\heather.wang\Tools\ffmpeg\bin`;
const FFMPEG = join(FFMPEG_DIR, "ffmpeg.exe");
const FFPROBE = join(FFMPEG_DIR, "ffprobe.exe");
const PYTHON = resolve(".venv-tts/Scripts/python.exe");
const VOICE = "zh-CN-YunxiNeural";
const RATE = "--rate=-5%";
const EXPECTED_PIECES = 28; // 0.0 intro + 0.2 + 26 numbered chapters (incl. 6.1 closing)

function parseArgs(argv) {
  const options = { extractOnly: false, sample: null };
  for (const arg of argv) {
    if (arg === "--extract-only") { options.extractOnly = true; continue; }
    if (arg.startsWith("--sample=")) { options.sample = arg.slice(9).split(",").filter(Boolean); continue; }
  }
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
  [/^0\.2 /, { kind: "introChapter", stopIndex: null }],
  [/^第一站/, { kind: "stop", stopIndex: 0 }],
  [/^第二站/, { kind: "stop", stopIndex: 1 }],
  [/^第三站/, { kind: "stop", stopIndex: 2 }],
  [/^第四站/, { kind: "stop", stopIndex: 3 }],
  [/^第五站/, { kind: "stop", stopIndex: 4 }],
  [/^结尾/, { kind: "closing", stopIndex: null }]
];

function stripMarkers(text) {
  return text.replace(/\s*\[(?:H|S|J|P|C)\d+\]/g, "");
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
      const kind = hit[1];
      station = { ...kind, majorTitle: title, headingSpoken: false };
      if (kind.kind === "intro" || kind.kind === "introChapter" || kind.kind === "closing") {
        // spoken title: de-numbered part. 开场/结尾 use "｜", 0.2 uses "0.2 西京往事".
        let spokenTitle = title.includes("｜") ? title.split("｜").pop().trim() : title.trim();
        spokenTitle = spokenTitle.replace(/^[\d.]+\s*/, "").trim();
        const id = kind.kind === "intro" ? "0.0" : kind.kind === "closing" ? "6.1" : "0.2";
        chapter = { id, kind: kind.kind, stopIndex: null, title, spokenTitle, stationHeading: null, lines: [] };
      }
      continue;
    }
    const sub = /^###\s+([\d.]+)\s+(.+)$/.exec(line);
    if (sub) {
      flush();
      if (!station || station.kind !== "stop") throw new Error(`chapter ${sub[1]} outside a station section`);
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
  if (chapters.length !== EXPECTED_PIECES) throw new Error(`expected ${EXPECTED_PIECES} pieces, extracted ${chapters.length}`);
  if (chapters[0].kind !== "intro") throw new Error("first piece must be the opening");
  if (chapters[chapters.length - 1].kind !== "closing") throw new Error("last piece must be the closing");
  return { chapters };
}

// ---- synthesis with staging resume ----
async function synthesizeChapter({ stagingDir, chapter, index, withSrt }) {
  const stem = `ch-${String(index).padStart(2, "0")}`;
  const wavPath = join(stagingDir, `${stem}.wav`);
  const sidecarPath = join(stagingDir, `${stem}.json`);
  if (existsSync(wavPath) && existsSync(sidecarPath)) {
    const side = JSON.parse(readFileSync(sidecarPath, "utf8"));
    if (side.textSha256 === chapter.textSha256) {
      return { wavPath, durationSec: side.durationSec, reused: "staging" };
    }
  }
  const textPath = join(stagingDir, `${stem}.txt`);
  const mp3Path = join(stagingDir, `${stem}.mp3`);
  const srtPath = join(stagingDir, `${stem}.srt`);
  await writeFile(textPath, chapter.text, "utf8");
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const ttsArgs = ["-m", "edge_tts", "--voice", VOICE, RATE, "-f", textPath, "--write-media", mp3Path];
      if (withSrt) ttsArgs.push("--write-subtitles", srtPath);
      const r1 = spawnSync(PYTHON, ttsArgs, { encoding: "utf8" });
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
  const markdown = readFileSync(INPUT_MD, "utf8");
  const manuscriptSha256 = sha256Text(markdown);
  const { chapters } = extractChapters(markdown);

  await mkdir(AUDIO_DIR, { recursive: true });
  const review = {
    version: VERSION,
    input: "datong-city-full-guide-20260915-v03.md",
    manuscriptSha256,
    extractedAt: new Date().toISOString(),
    chapterCount: chapters.length,
    chapters: chapters.map((c) => ({
      id: c.id, kind: c.kind, stopIndex: c.stopIndex, title: c.title,
      stationHeading: c.stationHeading,
      textSha256: c.textSha256, chars: c.text.length, paragraphs: c.paragraphs
    }))
  };
  await writeFile(join(AUDIO_DIR, `datong-city-${VERSION}-review.json`), `${JSON.stringify(review, null, 2)}\n`, "utf8");
  const transcript = chapters.map((c) => `### ${c.title}\n\n${c.text}`).join("\n\n");
  await writeFile(join(AUDIO_DIR, `datong-city-${VERSION}-transcript.txt`), `manuscriptSha256: ${manuscriptSha256}\n\n${transcript}\n`, "utf8");
  console.log(`extracted ${chapters.length} pieces, manuscript ${manuscriptSha256.slice(0, 12)}`);
  if (options.extractOnly) return;

  const finalDir = join(AUDIO_DIR, VERSION);
  if (existsSync(finalDir)) throw new Error(`refusing to write: ${finalDir} already exists (immutable)`);
  const stagingDir = join(AUDIO_DIR, `.staging-${VERSION}`);
  await mkdir(stagingDir, { recursive: true });

  const sampleSet = options.sample ? new Set(options.sample) : null;
  const synth = [];
  let failed = 0;
  for (let i = 0; i < chapters.length; i += 1) {
    if (sampleSet && !sampleSet.has(chapters[i].id)) { synth.push(null); continue; }
    try {
      const r = await synthesizeChapter({ stagingDir, chapter: chapters[i], index: i, withSrt: !!sampleSet });
      synth.push(r);
      console.log(`ch ${i + 1}/${chapters.length} ${chapters[i].title} ${r.durationSec.toFixed(2)}s${r.reused ? ` (reused: ${r.reused})` : ""}`);
    } catch (error) {
      failed += 1;
      console.error(`FAILED ch ${i + 1}/${chapters.length} ${chapters[i].title}: ${String(error.message || error).slice(0, 300)}`);
      synth.push(null);
    }
  }
  if (failed > 0) {
    console.error(`aborted: ${failed} chapters failed; staging kept at ${stagingDir}; rerun to resume`);
    process.exitCode = 1;
    return;
  }
  if (sampleSet) {
    console.log(`sample done: ${[...sampleSet].join(", ")}; staging at ${stagingDir}`);
    return;
  }
  if (synth.some((s) => !s)) throw new Error("some chapters missing from staging; rerun to complete");

  await mkdir(finalDir); // throws EEXIST if present

  const groups = [
    { kind: "intro", fileStem: "intro", match: (c) => c.kind === "intro" || c.kind === "introChapter", chapters: [] },
    ...[0, 1, 2, 3, 4].map((s) => ({ kind: "stop", stopIndex: s, fileStem: `stop-0${s + 1}`, match: (c) => c.kind === "stop" && c.stopIndex === s, chapters: [] })),
    { kind: "closing", fileStem: "closing", match: (c) => c.kind === "closing", chapters: [] }
  ];
  chapters.forEach((c, i) => {
    const g = groups.find((g) => g.match(c));
    if (!g) throw new Error(`chapter ${c.id} matches no asset group`);
    g.chapters.push({ chapter: c, synth: synth[i] });
  });

  const tempRoot = await mkdtemp(join(tmpdir(), "dtcity-full-v01-concat-"));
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
          audioSource: "synthesized-20260915"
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
      version: VERSION,
      manuscript: "datong-city-full-guide-20260915-v03.md",
      manuscriptSha256,
      generatedAt: new Date().toISOString(),
      voice: VOICE,
      rate: "-5%",
      routeId: "datong-city",
      note: "Staging only: shared app data / audio-assets / current.json NOT updated (parent review integrates). Chapter startSec/durationSec are ffprobe-measured from synthesized wav pieces; textSha256 binds each chapter to the reviewed markdown text. Station headings spoken once, folded into the first chapter of each station. intro.mp3 = 开场+0.2; stop-01..05 = 五个站点; closing.mp3 = 6.1 结尾（可由父代理并入 stop-05 或作路线结尾）。Muted-QA: nothing was played back; audible pronunciation QA for risk words (重熙/薄伽/鸱吻/庑殿/朱弁/斜栱/迦陵频伽/平棊 etc., see manuscript 发音与制作备注) is deferred to parent review — not audibly verified here.",
      pronunciationRiskNotAudiblyVerified: ["重熙", "薄伽", "鸱吻", "庑殿", "朱弁", "斜栱", "迦陵频伽", "平棊", "大定", "露齿"],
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
