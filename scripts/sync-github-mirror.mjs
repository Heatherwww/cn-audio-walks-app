import { copyFile, cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

// Syncs the static app into the GitHub Pages mirror repo at .gh-pages-mirror
// and pushes it. The mirror serves https://heatherwww.github.io/cn-audio-walks/
// as the mainland-reachable copy of the app.

const projectRoot = resolve(import.meta.dirname, "..");
const mirrorDir = join(projectRoot, ".gh-pages-mirror");

if (!existsSync(join(mirrorDir, ".git"))) {
  console.error("Mirror repo not found at .gh-pages-mirror. Set it up first (git init + remote).");
  process.exit(1);
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: mirrorDir, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed\n${result.stdout || ""}${result.stderr || ""}`);
  }
  return result.stdout.trim();
}

const files = ["index.html", "app.js", "styles.css", "favicon.svg", "icon.svg"];

for (const file of files) {
  const source = file === "favicon.svg" || file === "icon.svg"
    ? join(projectRoot, "public-preview", "public", file)
    : join(projectRoot, file);
  if (existsSync(source)) await copyFile(source, join(mirrorDir, file));
}

await rm(join(mirrorDir, "audio-assets"), { recursive: true, force: true });
await cp(join(projectRoot, "audio-assets"), join(mirrorDir, "audio-assets"), { recursive: true });
const imagesDir = join(projectRoot, "images");
if (existsSync(imagesDir)) {
  await rm(join(mirrorDir, "images"), { recursive: true, force: true });
  await cp(imagesDir, join(mirrorDir, "images"), { recursive: true });
}
const dataDir = join(projectRoot, "data");
if (existsSync(dataDir)) {
  await rm(join(mirrorDir, "data"), { recursive: true, force: true });
  await mkdir(join(mirrorDir, "data"), { recursive: true });
  for (const file of ["stop-images.json", "route-layout.json"]) {
    const source = join(dataDir, file);
    if (existsSync(source)) await copyFile(source, join(mirrorDir, "data", file));
  }
}
const miniData = join(projectRoot, "miniprogram-data");
if (existsSync(miniData)) {
  await rm(join(mirrorDir, "miniprogram-data"), { recursive: true, force: true });
  await cp(miniData, join(mirrorDir, "miniprogram-data"), { recursive: true });
}
await writeFile(join(mirrorDir, ".nojekyll"), "", "utf8");

run("git", ["add", "-A"]);
const pending = spawnSync("git", ["diff", "--cached", "--quiet"], { cwd: mirrorDir });
if (pending.status === 0) {
  console.log("Mirror already up to date, nothing to publish.");
  process.exit(0);
}

const message = process.argv[2] || `sync ${new Date().toISOString().slice(0, 10)}`;
run("git", ["-c", "user.name=Heatherwww", "-c", "user.email=heatherwww@users.noreply.github.com", "commit", "-m", message]);
run("git", ["push"]);
console.log("Published to https://heatherwww.github.io/cn-audio-walks/ (GitHub Pages rebuild takes ~1 minute).");
