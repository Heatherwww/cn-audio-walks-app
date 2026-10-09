import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const file = path.resolve("miniprogram/miniprogram/app.js");
const source = fs.readFileSync(file, "utf8");
const cdnBase = "https://cdn.example/";

function loadApp({ envVersion, platform, includeAccountApi = true, includeSystemApi = true }) {
  let appDefinition;
  const wx = {};
  if (includeAccountApi) wx.getAccountInfoSync = () => ({ miniProgram: { envVersion } });
  if (includeSystemApi) wx.getSystemInfoSync = () => ({ platform });
  vm.runInNewContext(source, {
    App: (definition) => { appDefinition = definition; },
    wx,
  }, { filename: file });
  appDefinition.globalData.cdnBases = [cdnBase];
  return appDefinition;
}

const cases = [
  ["develop/devtools uses local preview", { envVersion: "develop", platform: "devtools" }, "http://127.0.0.1:8777/audio.mp3"],
  ["develop/ios uses CDN", { envVersion: "develop", platform: "ios" }, `${cdnBase}audio.mp3`],
  ["develop/android uses CDN", { envVersion: "develop", platform: "android" }, `${cdnBase}audio.mp3`],
  ["trial uses CDN", { envVersion: "trial", platform: "devtools" }, `${cdnBase}audio.mp3`],
  ["release uses CDN", { envVersion: "release", platform: "devtools" }, `${cdnBase}audio.mp3`],
  ["missing platform API uses CDN", { envVersion: "develop", platform: undefined, includeSystemApi: false }, `${cdnBase}audio.mp3`],
  ["missing account API uses CDN", { envVersion: undefined, platform: "devtools", includeAccountApi: false }, `${cdnBase}audio.mp3`],
];

for (const [label, input, expected] of cases) {
  assert.equal(loadApp(input).cdnUrl("audio.mp3"), expected, label);
}

console.log("app-runtime-regression: ok");
