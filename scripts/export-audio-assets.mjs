import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtemp, mkdir, readFile, writeFile, rm, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import vm from "node:vm";

const appFile = resolve("app.js");
const defaultVoice = "Microsoft Huihui Desktop";

function parseArgs(argv) {
  const options = {
    route: "yungang",
    stop: "3",
    intro: true,
    voice: defaultVoice,
    engine: "sapi",
    out: "audio-assets"
  };

  argv.forEach((arg) => {
    if (!arg.startsWith("--")) return;
    const [key, rawValue = "true"] = arg.slice(2).split("=");
    const value = rawValue.trim();
    if (key === "intro") options.intro = value !== "false";
    else if (key in options) options[key] = value;
  });

  if (options.engine === "edge" && options.voice === defaultVoice) {
    options.voice = "zh-CN-YunxiNeural";
  }

  return options;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options
  });
  if (result.status !== 0) {
    throw new Error(`${command} failed\n${result.stdout || ""}\n${result.stderr || ""}`.trim());
  }
  return result.stdout.trim();
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

function loadAppApi() {
  const appElement = {
    innerHTML: "",
    addEventListener() {},
    contains() {
      return true;
    },
    querySelectorAll() {
      return [];
    }
  };

  const context = {
    console,
    Date,
    URLSearchParams,
    setInterval,
    clearInterval,
    setTimeout,
    clearTimeout,
    Blob: class Blob {},
    URL: {
      createObjectURL() {
        return "blob:audio-export";
      },
      revokeObjectURL() {}
    },
    SpeechSynthesisUtterance: class SpeechSynthesisUtterance {
      constructor(text) {
        this.text = text;
      }
    },
    document: {
      querySelector(selector) {
        if (selector === "#app") return appElement;
        return null;
      },
      addEventListener() {},
      createElement() {
        return {
          href: "",
          download: "",
          click() {},
          remove() {}
        };
      },
      body: {
        appendChild() {}
      }
    },
    window: {
      location: { search: "" },
      addEventListener() {},
      setInterval,
      clearInterval,
      setTimeout,
      clearTimeout,
      localStorage: {
        getItem() {
          return null;
        },
        setItem() {}
      },
      speechSynthesis: {
        cancel() {},
        speak() {}
      },
      SpeechSynthesisUtterance: class SpeechSynthesisUtterance {
        constructor(text) {
          this.text = text;
        }
      }
    }
  };

  vm.createContext(context);
  const appCode = readFileSync(appFile, "utf8");
  vm.runInContext(`${appCode}
globalThis.__api = {
  data,
  buildRouteIntroSegments,
  routeIntroDurationMinutes,
  buildStopAudioSegments,
  stopAudioMinutes,
  formatMinuteMark
};`, context);
  return context.__api;
}

function routeById(api, routeId) {
  for (const city of api.data.cities) {
    const route = city.routes.find((item) => item.id === routeId);
    if (route) return { city, route };
  }
  throw new Error(`Route not found: ${routeId}`);
}

function segmentText(api, segment) {
  return `${api.formatMinuteMark(segment.minute)} ${segment.label}。${segment.text}`;
}

function spokenText(segment) {
  return segment.text;
}

async function writeSpeechScript(tempDir) {
  const scriptPath = join(tempDir, "speak-to-wav.ps1");
  const script = `
param(
  [string]$TextPath,
  [string]$OutputPath,
  [string]$VoiceName
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
$text = Get-Content -LiteralPath $TextPath -Raw -Encoding UTF8
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
if ($VoiceName) {
  $synth.SelectVoice($VoiceName)
}
$synth.Rate = -2
$synth.Volume = 100
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo -ArgumentList 16000, ([System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen), ([System.Speech.AudioFormat.AudioChannel]::Mono)
$synth.SetOutputToWaveFile($OutputPath, $format)
$synth.Speak($text)
$synth.Dispose()
`;
  await writeFile(scriptPath, script.trimStart(), "utf8");
  return scriptPath;
}

function probeSeconds(path) {
  const value = run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    path
  ]);
  return Number(value) || 0;
}

function concatListLine(path) {
  return `file '${path.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}

function stopFileStem(route, stopNumber) {
  if (route.id === "yungang" && stopNumber === 3) return "stop-03-009-013-caves";
  return `stop-${String(stopNumber).padStart(2, "0")}`;
}

function stopNumbersForOption(route, value) {
  if (String(value).toLowerCase() === "all") {
    return route.stops.map((_, index) => index + 1);
  }
  const stopNumber = Number(value);
  if (Number.isInteger(stopNumber) && stopNumber >= 1 && stopNumber <= route.stops.length) {
    return [stopNumber];
  }
  return [];
}

async function synthesizeSegment({ scriptPath, tempDir, voice, text, index, engine }) {
  const textPath = join(tempDir, `segment-${String(index).padStart(2, "0")}.txt`);
  const wavPath = join(tempDir, `segment-${String(index).padStart(2, "0")}.wav`);
  await writeFile(textPath, text, "utf8");
  if (engine === "edge") {
    const python = resolve(".venv-tts/Scripts/python.exe");
    const mp3Path = join(tempDir, `segment-${String(index).padStart(2, "0")}.mp3`);
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        run(python, ["-m", "edge_tts", "--voice", voice, "--rate=-5%", "-f", textPath, "--write-media", mp3Path]);
        run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3Path, "-ac", "1", "-ar", "16000", "-acodec", "pcm_s16le", wavPath]);
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError) throw lastError;
  } else {
    run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scriptPath, textPath, wavPath, voice]);
  }
  return { path: wavPath, durationSeconds: probeSeconds(wavPath) };
}

function makeSilence(path, seconds) {
  run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-f",
    "lavfi",
    "-i",
    "anullsrc=r=16000:cl=mono",
    "-t",
    seconds.toFixed(3),
    "-acodec",
    "pcm_s16le",
    path
  ]);
  return { path, durationSeconds: seconds };
}

async function makeAsset({ api, scriptPath, tempRoot, voice, engine, outputPath, transcriptPath, label, plannedSeconds, segments, kind, stopIndex = null }) {
  const workDir = await mkdtemp(join(tempRoot, "asset-"));
  const pieces = [];
  const timeline = [];
  let elapsed = 0;

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const targetStart = segment.minute * 60;
    if (targetStart > elapsed + 0.05) {
      const silencePath = join(workDir, `silence-before-${String(index).padStart(2, "0")}.wav`);
      const silence = makeSilence(silencePath, targetStart - elapsed);
      pieces.push(silence);
      elapsed += silence.durationSeconds;
    }
    timeline.push({ startSec: elapsed, textSha256: createHash("sha256").update(segment.text).digest("hex") });
    const speech = await synthesizeSegment({
      scriptPath,
      tempDir: workDir,
      voice,
      engine,
      text: spokenText(segment),
      index
    });
    pieces.push(speech);
    elapsed += speech.durationSeconds;
  }

  if (plannedSeconds > elapsed + 0.05) {
    const silencePath = join(workDir, "silence-tail.wav");
    const silence = makeSilence(silencePath, plannedSeconds - elapsed);
    pieces.push(silence);
  }

  const listPath = join(workDir, "concat.txt");
  await writeFile(listPath, pieces.map((piece) => concatListLine(piece.path)).join("\n"), "utf8");
  run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    listPath,
    "-af",
    "loudnorm=I=-13:TP=-1.5:LRA=11",
    "-ac",
    "1",
    "-ar",
    "22050",
    "-codec:a",
    "libmp3lame",
    "-b:a",
    "96k",
    outputPath
  ]);

  await writeFile(transcriptPath, segments.map((segment, i) => segmentText(api, { ...segment, minute: timeline[i].startSec / 60 })).join("\n\n"), "utf8");
  const durationSeconds = probeSeconds(outputPath);
  timeline.forEach((t, i) => { t.durationSec = (timeline[i + 1]?.startSec ?? durationSeconds) - t.startSec; });
  return {
    kind,
    stopIndex,
    label,
    file: outputPath.replace(/\\/g, "/").split("/audio-assets/").pop(),
    src: `audio-assets/${outputPath.replace(/\\/g, "/").split("/audio-assets/").pop()}`,
    transcript: transcriptPath.replace(/\\/g, "/").split("/audio-assets/").pop(),
    plannedSeconds,
    durationSeconds,
    segments: timeline,
    sizeBytes: (await stat(outputPath)).size
  };
}

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeGlobalManifest(outputRoot, route, voice, assets) {
  const manifestPath = join(outputRoot, "manifest.json");
  const manifest = await readJson(manifestPath, {
    version: "20260824-v01",
    note: "Audio assets discovered by the web app. Generated files can be extended route by route.",
    routes: {}
  });
  const routeRecord = manifest.routes[route.id] || { stops: {} };

  assets.forEach((asset) => {
    const record = {
      src: asset.src,
      durationSeconds: asset.durationSeconds,
      segments: asset.segments,
      label: asset.label,
      voice
    };
    if (asset.kind === "intro") routeRecord.intro = record;
    if (asset.kind === "stop") routeRecord.stops[String(asset.stopIndex)] = record;
  });

  manifest.version = "20260824-v01";
  manifest.updatedAt = new Date().toISOString();
  manifest.routes[route.id] = routeRecord;
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

async function main() {
  run("ffmpeg", ["-version"]);
  run("ffprobe", ["-version"]);

  const options = parseArgs(process.argv.slice(2));
  const api = loadAppApi();
  const { city, route } = routeById(api, options.route);
  // Yungang audio is the frozen editorial set (audio-assets/yungang/<version>/ +
  // current.json pointer with sha256-bound chapters). Plain regeneration would
  // overwrite the global manifest's versioned binding (qa-smoke checks it).
  if (route.fullGuide) {
    throw new Error(`${route.id}: editorial-frozen route — do not regenerate with this script (see audio-assets/yungang/current.json)`);
  }
  const outputRoot = resolve(options.out);
  const routeDir = join(outputRoot, route.id);
  const tempRoot = await mkdtemp(join(tmpdir(), "cn-audio-export-"));
  const scriptPath = await writeSpeechScript(tempRoot);
  const assets = [];

  await mkdir(routeDir, { recursive: true });

  try {
    if (options.intro) {
      assets.push(await makeAsset({
        api,
        scriptPath,
        tempRoot,
        voice: options.voice,
        engine: options.engine,
        outputPath: join(routeDir, "intro.mp3"),
        transcriptPath: join(routeDir, "intro.txt"),
        label: `${city.name} · ${route.title} · 路线开场`,
        plannedSeconds: api.routeIntroDurationMinutes(route, 0) * 60,
        segments: api.buildRouteIntroSegments(route, 0),
        kind: "intro"
      }));
    }

    for (const stopNumber of stopNumbersForOption(route, options.stop)) {
      const stopIndex = stopNumber - 1;
      const stem = stopFileStem(route, stopNumber);
      assets.push(await makeAsset({
        api,
        scriptPath,
        tempRoot,
        voice: options.voice,
        engine: options.engine,
        outputPath: join(routeDir, `${stem}.mp3`),
        transcriptPath: join(routeDir, `${stem}.txt`),
        label: `${city.name} · ${route.title} · 第 ${stopNumber} 站 · ${route.stops[stopIndex].title}`,
        plannedSeconds: api.stopAudioMinutes(route, stopIndex) * 60,
        segments: api.buildStopAudioSegments(route, route.stops[stopIndex], stopIndex),
        kind: "stop",
        stopIndex
      }));
    }

    const previous = await readJson(join(routeDir, "manifest.json"), { assets: [] });
    const retained = previous.assets.filter(old => !assets.some(a => a.kind === old.kind && a.stopIndex === old.stopIndex));
    const manifest = {
      version: "20260824-v01",
      generatedAt: new Date().toISOString(),
      voice: options.voice,
      cityId: city.id,
      cityName: city.name,
      routeId: route.id,
      routeTitle: route.title,
      assets: [...retained, ...assets].sort((a, b) => (a.stopIndex ?? -1) - (b.stopIndex ?? -1))
    };
    await writeFile(join(routeDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    await writeGlobalManifest(outputRoot, route, options.voice, assets);
    console.log(JSON.stringify(manifest, null, 2));
  } finally {
    if (await exists(tempRoot)) await rm(tempRoot, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
