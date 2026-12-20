// One-command publish pipeline: content checks -> rebuild -> (optional) mirror push -> (optional) mini program upload.
// Usage:
//   node scripts/publish-app.mjs                          # merge + validate + rebuild miniprogram data + QA
//   node scripts/publish-app.mjs --mirror                 # also push GitHub Pages/jsDelivr mirror (audio + detail JSON go live)
//   node scripts/publish-app.mjs --mirror --upload 0.1.8 --note "content refresh"   # also upload mini program trial version
//   node scripts/publish-app.mjs --audio yungang          # regenerate one route's TTS before building
// Aborts on the first failing step. Safe to re-run; steps without local changes are no-ops.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const opt = (f, dflt) => {
  const i = args.indexOf(f);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : dflt;
};

function run(label, cmd, cmdArgs, opts = {}) {
  console.log(`\n=== ${label} ===`);
  const r = spawnSync(cmd, cmdArgs, { cwd: root, stdio: "inherit", shell: false, ...opts });
  if (r.status !== 0) {
    console.error(`\nABORT: ${label} failed (exit ${r.status})`);
    process.exit(r.status ?? 1);
  }
}

const node = process.execPath;
const s = (f) => path.join("scripts", f);

// 1. optional audio regeneration (needs transcripts already edited)
const audioRoute = opt("--audio", null);
if (audioRoute) {
  run(`audio regen: ${audioRoute}`, node, [s("export-audio-assets.mjs"), "--route=" + audioRoute, "--engine=edge", "--stop=all", "--intro"]);
}

// 2. content chain: merge expansion files into app.js, validate, rebuild miniprogram data
run("merge expansion", node, [s("merge-expansion.mjs")]);
run("validate expansion", node, [s("validate-expansion.mjs")]);
run("build miniprogram data", node, [s("build-miniprogram-data.mjs")]);

// 3. QA gates
run("qa smoke", node, ["qa-smoke.mjs"]);
run("mini playback", node, ["--test", s("mini-playback.test.mjs")]);
run("template coverage", node, [s("check-template-coverage.mjs")]);

// 4. refresh the review copies on Google Drive (keeps Digital Worker's view current)
run("export transcripts for review", node, [s("export-transcripts-for-review.mjs")]);

// 4. optional: push GitHub Pages mirror (this is what the mini program actually reads via jsDelivr)
if (has("--mirror")) {
  run("github mirror push", node, [s("sync-github-mirror.mjs")]);
}

// 5. optional: upload mini program trial version via WeChat DevTools CLI
if (has("--upload")) {
  const version = opt("--upload", null);
  const note = opt("--note", "content update");
  if (!version || version.startsWith("--")) {
    console.error("ABORT: --upload needs a version, e.g. --upload 0.1.8");
    process.exit(1);
  }
  run(`mini program upload v${version}`, "powershell.exe",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", s("upload-miniprogram.ps1"), "-Version", version, "-Note", note]);
}

console.log("\npublish pipeline finished.");
