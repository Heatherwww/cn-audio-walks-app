import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Fail-closed source verification for a versioned editorial audio build
// (currently: yungang full guide). Reads audio-assets/<routeId>/current.json,
// the versioned manifest.json, the manuscript markdown it references, and
// every MP3 the manifest lists. Any missing, empty, or hash-mismatched source
// throws before the caller writes any generated output.

const MIN_MP3_BYTES = 1024;

const sha256File = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

export function verifyVersionedAudio(root, routeId) {
  const pointer = JSON.parse(readFileSync(join(root, "audio-assets", routeId, "current.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(root, "audio-assets", routeId, pointer.version, "manifest.json"), "utf8"));
  if (manifest.version !== pointer.version || (manifest.editorialVersion && manifest.editorialVersion !== pointer.version) || manifest.routeId !== routeId) {
    throw new Error(`${routeId}: editorial audio version mismatch`);
  }

  if (!manifest.manuscript) {
    throw new Error(`${routeId}: manifest records no manuscript file; refusing to build`);
  }
  let manuscriptHash;
  try {
    manuscriptHash = sha256File(join(root, manifest.manuscript));
  } catch {
    throw new Error(`${routeId}: manuscript file missing on disk: ${manifest.manuscript}`);
  }
  if (manifest.manuscriptSha256 && manuscriptHash !== manifest.manuscriptSha256) {
    throw new Error(`${routeId}: manuscript sha256 mismatch (manifest ${manifest.manuscriptSha256}, actual ${manuscriptHash})`);
  }

  for (const asset of manifest.assets || []) {
    const file = join(root, "audio-assets", routeId, manifest.version, asset.file);
    let stat;
    try {
      stat = statSync(file);
    } catch {
      throw new Error(`${routeId}: audio file missing on disk: audio-assets/${routeId}/${manifest.version}/${asset.file}`);
    }
    if (stat.size < MIN_MP3_BYTES) {
      throw new Error(`${routeId}: audio file ${asset.file} is suspiciously small (${stat.size} bytes)`);
    }
    if (asset.sizeBytes && stat.size !== asset.sizeBytes) {
      throw new Error(`${routeId}: audio file ${asset.file} size mismatch (manifest ${asset.sizeBytes}, actual ${stat.size})`);
    }
    if (asset.sha256) {
      const actual = sha256File(file);
      if (actual !== asset.sha256) {
        throw new Error(`${routeId}: audio file ${asset.file} sha256 mismatch (manifest ${asset.sha256}, actual ${actual})`);
      }
    }
  }
  return manifest;
}
