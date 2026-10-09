import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const original = fs.readFileSync;
fs.readFileSync = function(file, ...args) {
  if (String(file).replaceAll('\\','/').endsWith('/audio-assets/yungang/current.json')) {
    throw new Error('TEST_MISSING_AUDIO_POINTER');
  }
  return original.call(this,file,...args);
};
syncBuiltinESMExports();
await assert.rejects(import(pathToFileURL(path.resolve('scripts/build-miniprogram-data.mjs')).href), /TEST_MISSING_AUDIO_POINTER/);
console.log('missing audio pointer: build refuses before writing generated files');
