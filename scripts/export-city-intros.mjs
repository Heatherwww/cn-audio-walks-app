import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import vm from "node:vm";

// Generates city-intro MP3s (audio-assets/cities/<cityId>.mp3) from the
// cityIntros texts in app.js, via edge-tts with loudness normalization.
// Usage: node scripts/export-city-intros.mjs [cityId1 cityId2 ...] (default: all)

const root = resolve(import.meta.dirname, "..");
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
vm.runInContext(`${readFileSync(join(root, "app.js"), "utf8")}\nglobalThis.__api = { data, cityIntros };`, context);
const { data, cityIntros } = context.__api;

const requested = process.argv.slice(2);
const cityIds = requested.length ? requested : data.cities.map((city) => city.id);
const python = resolve(root, ".venv-tts/Scripts/python.exe");
const voice = "zh-CN-YunxiNeural";

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) throw new Error(`${command} failed\n${result.stdout || ""}${result.stderr || ""}`);
}

const outDir = join(root, "audio-assets", "cities");
await mkdir(outDir, { recursive: true });

for (const cityId of cityIds) {
  const text = cityIntros[cityId];
  if (!text) {
    console.log(`skip ${cityId}: no intro text`);
    continue;
  }
  const textPath = join(outDir, `${cityId}.txt`);
  const rawPath = join(outDir, `${cityId}-raw.mp3`);
  const outPath = join(outDir, `${cityId}.mp3`);
  const { writeFile } = await import("node:fs/promises");
  await writeFile(textPath, text, "utf8");
  let ok = false;
  for (let attempt = 0; attempt < 3 && !ok; attempt += 1) {
    try {
      run(python, ["-m", "edge_tts", "--voice", voice, "--rate=-5%", "-f", textPath, "--write-media", rawPath]);
      ok = true;
    } catch (error) {
      console.error(`${cityId} attempt ${attempt + 1} failed`);
    }
  }
  if (!ok) {
    console.error(`${cityId} FAILED`);
    continue;
  }
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", rawPath, "-af", "loudnorm=I=-13:TP=-1.5:LRA=11", "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", "96k", outPath]);
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", outPath], { encoding: "utf8" });
  console.log(`${cityId} OK ${String(probe.stdout).trim()}s`);
}
