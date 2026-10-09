import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { verifyVersionedAudio } from "./verify-versioned-audio.mjs";

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Build an isolated fake asset tree so missing/corrupt cases never touch the
// real frozen audio-assets.
function makeFixture() {
  const root = mkdtempSync(join(tmpdir(), "verify-versioned-audio-"));
  const version = "20990101-test-v01";
  const versionDir = join(root, "audio-assets", "yungang", version);
  mkdirSync(versionDir, { recursive: true });
  mkdirSync(join(root, "data-expansion"), { recursive: true });
  const manuscript = Buffer.from("# 测试原稿\n正文。\n", "utf8");
  writeFileSync(join(root, "data-expansion", "guide.md"), manuscript);
  const mp3 = Buffer.alloc(4096, 7);
  writeFileSync(join(versionDir, "intro.mp3"), mp3);
  const manifest = {
    version,
    routeId: "yungang",
    manuscript: "data-expansion/guide.md",
    manuscriptSha256: sha256(manuscript),
    assets: [
      { kind: "intro", file: "intro.mp3", durationSec: 4, sha256: sha256(mp3), sizeBytes: mp3.length, chapters: [] }
    ]
  };
  writeFileSync(join(versionDir, "manifest.json"), JSON.stringify(manifest));
  writeFileSync(join(root, "audio-assets", "yungang", "current.json"), JSON.stringify({ version }));
  return { root, versionDir, version };
}

const fixtures = [];
function fixture() {
  const f = makeFixture();
  fixtures.push(f.root);
  return f;
}

try {
  // happy path: intact fixture verifies and returns the manifest
  {
    const { root, version } = fixture();
    const manifest = verifyVersionedAudio(root, "yungang");
    assert.equal(manifest.version, version, "intact sources verify and return the manifest");
  }

  // missing manuscript file
  {
    const { root } = fixture();
    rmSync(join(root, "data-expansion", "guide.md"));
    assert.throws(() => verifyVersionedAudio(root, "yungang"), /manuscript file missing/, "missing manuscript aborts");
  }

  // manuscript content drifted from the recorded hash
  {
    const { root } = fixture();
    writeFileSync(join(root, "data-expansion", "guide.md"), "# 改动后的原稿\n");
    assert.throws(() => verifyVersionedAudio(root, "yungang"), /manuscript sha256 mismatch/, "corrupt manuscript aborts");
  }

  // missing MP3
  {
    const { root, versionDir } = fixture();
    rmSync(join(versionDir, "intro.mp3"));
    assert.throws(() => verifyVersionedAudio(root, "yungang"), /audio file missing/, "missing mp3 aborts");
  }

  // corrupt MP3: same size, different bytes -> hash mismatch
  {
    const { root, versionDir } = fixture();
    writeFileSync(join(versionDir, "intro.mp3"), Buffer.alloc(4096, 9));
    assert.throws(() => verifyVersionedAudio(root, "yungang"), /sha256 mismatch/, "corrupt mp3 aborts");
  }

  // truncated MP3: below the non-trivial size floor and sizeBytes mismatch
  {
    const { root, versionDir } = fixture();
    writeFileSync(join(versionDir, "intro.mp3"), Buffer.alloc(100, 7));
    assert.throws(() => verifyVersionedAudio(root, "yungang"), /suspiciously small/, "truncated mp3 aborts");
  }

  // version pointer / manifest disagreement
  {
    const { root } = fixture();
    writeFileSync(join(root, "audio-assets", "yungang", "current.json"), JSON.stringify({ version: "20990101-test-v01" }));
    const manifestPath = join(root, "audio-assets", "yungang", "20990101-test-v01", "manifest.json");
    const manifest = JSON.parse(JSON.stringify(verifyVersionedAudio(root, "yungang")));
    manifest.routeId = "other";
    writeFileSync(manifestPath, JSON.stringify(manifest));
    assert.throws(() => verifyVersionedAudio(root, "yungang"), /version mismatch/, "routeId/version mismatch aborts");
  }

  // real frozen assets: the actual yungang version must verify as-is
  {
    const manifest = verifyVersionedAudio(repoRoot, "yungang");
    assert.equal(manifest.version, "20260914-full-v02", "real yungang manifest verifies");
    assert.equal(manifest.assets.length, 7, "real yungang manifest lists 7 assets (intro + 6 stops)");
  }
} finally {
  for (const root of fixtures) rmSync(root, { recursive: true, force: true });
}

console.log("verify-versioned-audio: ok");
