import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const script = resolve(dirname(fileURLToPath(import.meta.url)), "dev-local-server.mjs");
const port = 18000 + Math.floor(Math.random() * 1000);
const child = spawn(process.execPath, [script, String(port)], { stdio: ["ignore", "pipe", "inherit"] });

try {
  await once(child.stdout, "data");
  const file = await readFile(resolve(dirname(script), "..", "README.md"));
  const url = `http://127.0.0.1:${port}/README.md`;
  const cases = [
    ["bytes=0-99", 0, 99],
    ["bytes=-100", file.length - 100, file.length - 1],
    ["bytes=100-", 100, file.length - 1]
  ];

  for (const [range, start, end] of cases) {
    const response = await fetch(url, { headers: { Range: range } });
    assert.equal(response.status, 206, range);
    assert.equal(response.headers.get("content-range"), `bytes ${start}-${end}/${file.length}`);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), file.subarray(start, end + 1), range);
  }

  for (const range of ["bytes=999999-", "bytes=-0"]) {
    const response = await fetch(url, { headers: { Range: range } });
    assert.equal(response.status, 416, range);
    assert.equal(response.headers.get("content-range"), `bytes */${file.length}`, range);
  }
} finally {
  child.kill();
  await once(child, "exit");
}
