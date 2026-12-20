// Build a separate WeChat package without changing the Web mirror or source files.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sha = process.argv[2];
if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error("Pass the full published asset commit SHA");
const root = fileURLToPath(new URL("../", import.meta.url));
const temp = path.join(root, "temp/qa");
fs.mkdirSync(temp, { recursive: true });
const out = fs.mkdtempSync(path.join(temp, "wechat-build-"));
for (const entry of ["project.config.json", "miniprogram"]) {
  fs.cpSync(path.join(root, "miniprogram", entry), path.join(out, entry), { recursive: true });
}
for (const entry of ["app.js", "data/routes.js"]) {
  const file = path.join(out, "miniprogram", entry);
  const source = fs.readFileSync(file, "utf8");
  const pinned = source.replace(/cn-audio-walks([@/])main\//g, "cn-audio-walks$1" + sha + "/");
  if (source === pinned || !pinned.includes(sha)) throw new Error("Check mirror URLs in " + entry);
  fs.writeFileSync(file, pinned);
}
console.log(out);
