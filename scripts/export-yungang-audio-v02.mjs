// Yungang editorial v02 audio pipeline.
// Synthesizes the approved 20260909-v02 narration (intro paragraphs and each
// stop's narration paragraphs + next) as separate Edge TTS segments, measures
// every segment with ffprobe, concatenates without invented pauses, and
// records actual startSec/durationSec/text sha256 per segment. Offsets are
// never derived from character ratios.
// Output is immutable: audio-assets/yungang/20260909-v02/. Older files and the
// 20260908 backup directory are left untouched.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtemp, mkdir, readFile, writeFile, rm, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import vm from "node:vm";

const ASSET_VERSION = "20260909-v02";
const ROUTE_ID = "yungang";
const VOICE = "zh-CN-YunxiNeural";
const RATE = "--rate=-5%";
const FFMPEG_DIR = String.raw`C:\Users\heather.wang\Tools\ffmpeg\bin`;
const FFMPEG = join(FFMPEG_DIR, "ffmpeg.exe");
const FFPROBE = join(FFMPEG_DIR, "ffprobe.exe");
const PYTHON = resolve(".venv-tts/Scripts/python.exe");

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (result.status !== 0) {
    throw new Error(`${command} failed\n${result.stdout || ""}\n${result.stderr || ""}`.trim());
  }
  return (result.stdout || "").trim();
}

function probeSeconds(path) {
  const value = run(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path]);
  return Number(value) || 0;
}

function sha256File(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function sha256Text(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function loadAppApi() {
  const appElement = { innerHTML: "", addEventListener() {}, contains() { return true; }, querySelectorAll() { return []; } };
  const context = {
    console, Date, URLSearchParams, setInterval, clearInterval, setTimeout, clearTimeout,
    Blob: class Blob {},
    URL: { createObjectURL() { return "blob:audio-export"; }, revokeObjectURL() {} },
    document: {
      querySelector(selector) { return selector === "#app" ? appElement : null; },
      addEventListener() {},
      createElement() { return { href: "", download: "", click() {}, remove() {} }; },
      body: { appendChild() {} }
    },
    window: {
      location: { search: "" },
      addEventListener() {},
      setInterval, clearInterval, setTimeout, clearTimeout,
      localStorage: { getItem() { return null; }, setItem() {} }
    }
  };
  vm.createContext(context);
  vm.runInContext(`${readFileSync(resolve("app.js"), "utf8")}
globalThis.__api = { data, buildRouteIntroSegments, buildStopAudioSegments };`, context);
  return context.__api;
}

function concatListLine(path) {
  return `file '${path.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}

async function synthesizeSegment(workDir, text, index) {
  const stem = `seg-${String(index).padStart(2, "0")}`;
  const textPath = join(workDir, `${stem}.txt`);
  const mp3Path = join(workDir, `${stem}.mp3`);
  const wavPath = join(workDir, `${stem}.wav`);
  await writeFile(textPath, text, "utf8");
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      run(PYTHON, ["-m", "edge_tts", "--voice", VOICE, RATE, "-f", textPath, "--write-media", mp3Path]);
      run(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3Path, "-ac", "1", "-ar", "16000", "-acodec", "pcm_s16le", wavPath]);
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError) throw lastError;
  return { path: wavPath, durationSec: probeSeconds(wavPath) };
}

async function buildAsset({ tempRoot, outDir, fileStem, label, segments }) {
  const workDir = await mkdtemp(join(tempRoot, "asset-"));
  const pieces = [];
  const timeline = [];
  let elapsed = 0;

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const speech = await synthesizeSegment(workDir, segment.text, index);
    pieces.push(speech);
    timeline.push({
      label: segment.label,
      text: segment.text,
      textSha256: sha256Text(segment.text),
      startSec: Math.round(elapsed * 1000) / 1000,
      durationSec: Math.round(speech.durationSec * 1000) / 1000
    });
    elapsed += speech.durationSec;
    process.stdout.write(`  ${fileStem} seg ${index + 1}/${segments.length} ${speech.durationSec.toFixed(2)}s\n`);
  }

  const listPath = join(workDir, "concat.txt");
  await writeFile(listPath, pieces.map((piece) => concatListLine(piece.path)).join("\n"), "utf8");
  const outputPath = join(outDir, `${fileStem}.mp3`);
  run(FFMPEG, [
    "-hide_banner", "-loglevel", "error", "-y",
    "-f", "concat", "-safe", "0", "-i", listPath,
    "-af", "loudnorm=I=-13:TP=-1.5:LRA=11",
    "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", "96k",
    outputPath
  ]);

  const transcriptPath = join(outDir, `${fileStem}.txt`);
  await writeFile(transcriptPath, segments.map((s) => `${s.label}。${s.text}`).join("\n\n"), "utf8");

  const durationSec = probeSeconds(outputPath);
  const summed = timeline.reduce((acc, s) => acc + s.durationSec, 0);
  if (Math.abs(durationSec - summed) > 1.5) {
    throw new Error(`${fileStem}: measured asset ${durationSec}s diverges from segment sum ${summed}s`);
  }

  return {
    file: `${fileStem}.mp3`,
    label,
    durationSec: Math.round(durationSec * 1000) / 1000,
    sha256: sha256File(await readFile(outputPath)),
    sizeBytes: (await stat(outputPath)).size,
    segments: timeline
  };
}

function stopFileStem(stopNumber) {
  if (stopNumber === 3) return "stop-03-009-013-caves";
  return `stop-${String(stopNumber).padStart(2, "0")}`;
}

async function main() {
  run(FFMPEG, ["-version"]);
  run(FFPROBE, ["-version"]);

  const api = loadAppApi();
  const route = api.data.cities.flatMap((c) => c.routes.map((r) => ({ city: c, route: r }))).find((e) => e.route.id === ROUTE_ID);
  if (!route) throw new Error("route yungang not found");
  const { city, route: routeData } = route;

  const outDir = resolve("audio-assets", ROUTE_ID, ASSET_VERSION);
  // Exclusive creation also protects a partially generated version from being
  // overwritten on a retry. A substantive rerun must use a new version.
  await mkdir(outDir);
  const tempRoot = await mkdtemp(join(tmpdir(), "yg-audio-v02-"));
  const assets = [];

  try {
    assets.push({
      kind: "intro",
      ...(await buildAsset({
        tempRoot, outDir, fileStem: "intro",
        label: `${city.name} · ${routeData.title} · 路线开场`,
        segments: api.buildRouteIntroSegments(routeData, 0)
      }))
    });

    for (let stopIndex = 0; stopIndex < routeData.stops.length; stopIndex += 1) {
      const stopNumber = stopIndex + 1;
      assets.push({
        kind: "stop",
        stopIndex,
        ...(await buildAsset({
          tempRoot, outDir, fileStem: stopFileStem(stopNumber),
          label: `${city.name} · ${routeData.title} · 第 ${stopNumber} 站 · ${routeData.stops[stopIndex].title}`,
          segments: api.buildStopAudioSegments(routeData, routeData.stops[stopIndex], stopIndex)
        }))
      });
    }

    // verify every declared file exists and hashes match before writing manifest
    for (const asset of assets) {
      const buffer = await readFile(join(outDir, asset.file));
      if (sha256File(buffer) !== asset.sha256) throw new Error(`${asset.file}: hash mismatch after write`);
      const probed = probeSeconds(join(outDir, asset.file));
      if (Math.abs(probed - asset.durationSec) > 1) throw new Error(`${asset.file}: duration drift after write`);
    }

    const manifest = {
      version: ASSET_VERSION,
      editorialVersion: ASSET_VERSION,
      generatedAt: new Date().toISOString(),
      voice: VOICE,
      rate: "-5%",
      cityId: city.id,
      routeId: ROUTE_ID,
      routeTitle: routeData.title,
      note: "Segment startSec/durationSec are ffprobe-measured from the synthesized wav pieces; textSha256 binds each timeline entry to its approved editorial text. Intermediate editorial state: remote @main audio not yet republished.",
      assets
    };
    await writeFile(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    // pointer at route level; the versioned directory itself stays immutable
    await writeFile(resolve("audio-assets", ROUTE_ID, "current.json"), `${JSON.stringify({ version: ASSET_VERSION, path: `audio-assets/${ROUTE_ID}/${ASSET_VERSION}/` }, null, 2)}\n`, "utf8");
    console.log(`wrote ${assets.length} assets to ${outDir}`);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
