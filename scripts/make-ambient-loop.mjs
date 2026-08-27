import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// Generates audio-assets/ambient-loop.mp3: a calm, seamless ~2 minute ambient
// loop (D major pentatonic pad + sparse plucks) used as the shared background
// bed under narration so silent dwell gaps never feel like playback stopped.

const SR = 22050;
const SECONDS = 120;
const total = SR * SECONDS;
const data = new Float32Array(total);

const NOTE = {
  D3: 146.83, E3: 164.81, Fs3: 185.0, G3: 196.0, A3: 220.0, B3: 246.94,
  D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88, D5: 587.33
};

function addTone(start, dur, freq, amp, options = {}) {
  const { harmonics = [1, 0.25, 0.1], attack = 0.02, decay = null, vibrato = 0 } = options;
  const s0 = Math.floor(start * SR);
  const n = Math.floor(dur * SR);
  for (let i = 0; i < n; i += 1) {
    const idx = s0 + i;
    if (idx >= total) break;
    const t = i / SR;
    let env;
    if (decay != null) {
      env = Math.exp(-t / decay) * Math.min(1, t / attack);
    } else {
      env = Math.min(1, t / attack) * Math.min(1, (dur - t) / Math.max(1.2, dur * 0.35));
    }
    if (env <= 0) continue;
    const vib = vibrato ? 1 + vibrato * Math.sin(2 * Math.PI * 4.6 * t) : 1;
    let sample = 0;
    for (let h = 0; h < harmonics.length; h += 1) {
      sample += harmonics[h] * Math.sin(2 * Math.PI * freq * (h + 1) * vib * t);
    }
    data[idx] += sample * env * amp;
  }
}

// Pad: warm D-major triad swells over a low D/A drone, one swell every 12 seconds.
// No plucks, no vibrato, no high shimmer — calm and unobtrusive under speech.
const TRIAD = [NOTE.D3, NOTE.Fs3, NOTE.A3];
const FOURTH = [NOTE.G3, NOTE.B3, NOTE.D4];
for (let t = 0; t < SECONDS; t += 12) {
  const chord = (t / 12) % 2 === 0 ? TRIAD : FOURTH;
  chord.forEach((freq, i) => {
    addTone(t, 14, freq, 0.055 - i * 0.008, { harmonics: [1, 0.22], attack: 4.5 });
  });
}
// Low drone: D2/A2 alternating, very quiet.
for (let t = 0; t < SECONDS; t += 24) {
  addTone(t, 26, (t / 24) % 2 === 0 ? NOTE.D3 / 2 : NOTE.A3 / 2, 0.05, { harmonics: [1, 0.12], attack: 6 });
}

// Seamless loop: crossfade the last 6 seconds with the first 6 seconds.
const FADE = 6 * SR;
for (let i = 0; i < FADE; i += 1) {
  const g = i / FADE;
  const tail = total - FADE + i;
  data[tail] = data[tail] * g + data[i] * (1 - g);
}

// Normalize to 0.5 peak.
let peak = 0;
for (let i = 0; i < total; i += 1) peak = Math.max(peak, Math.abs(data[i]));
const gain = peak > 0 ? 0.5 / peak : 1;

// Write 16-bit mono WAV.
const wav = Buffer.alloc(44 + total * 2);
wav.write("RIFF", 0);
wav.writeUInt32LE(36 + total * 2, 4);
wav.write("WAVE", 8);
wav.write("fmt ", 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(SR, 24);
wav.writeUInt32LE(SR * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(total * 2, 40);
for (let i = 0; i < total; i += 1) {
  const v = Math.max(-1, Math.min(1, data[i] * gain));
  wav.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
}

const outDir = resolve("audio-assets");
await mkdir(outDir, { recursive: true });
const wavPath = join(outDir, "ambient-loop.wav");
const mp3Path = join(outDir, "ambient-loop.mp3");
await writeFile(wavPath, wav);

const result = spawnSync("ffmpeg", [
  "-hide_banner", "-loglevel", "error", "-y",
  "-i", wavPath, "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", "96k", mp3Path
], { encoding: "utf8" });
if (result.status !== 0) {
  console.error(result.stderr || result.stdout);
  process.exit(1);
}

const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", mp3Path], { encoding: "utf8" });
console.log(`ambient loop written: ${mp3Path} (${String(probe.stdout).trim()}s)`);
