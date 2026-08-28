import { copyFile, cp, mkdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";

const projectRoot = process.cwd();
const sourceRoot = join(projectRoot, "..");
const publicDir = join(projectRoot, "public");

const files = ["app.js", "styles.css"];
const directories = ["audio-assets", "miniprogram-data"];

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

await mkdir(publicDir, { recursive: true });

for (const file of files) {
  const source = join(sourceRoot, file);
  const target = join(publicDir, file);
  if (await exists(source)) {
    await copyFile(source, target);
    console.log(`synced ${file}`);
  } else {
    console.log(`kept existing ${file}`);
  }
}

for (const directory of directories) {
  const source = join(sourceRoot, directory);
  const target = join(publicDir, directory);
  if (await exists(source)) {
    await rm(target, { recursive: true, force: true });
    await cp(source, target, { recursive: true });
    console.log(`synced ${directory}`);
  } else {
    console.log(`kept existing ${directory}`);
  }
}
