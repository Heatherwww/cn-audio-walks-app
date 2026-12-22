import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import store from "../miniprogram/miniprogram/data/routes.js";

const read = name => JSON.parse(fs.readFileSync(new URL("../" + name, import.meta.url), "utf8"));
const manifest = read("audio-assets/manifest.json");

test("all list durations include only route intro and stops, with one rounding step", () => {
  for (const r of store.routes) {
    const tracks = [r.audio.intro, ...r.stops.map((_, i) => r.audio.stops[i])];
    const total = tracks.reduce((sum, t) => sum + t.durationSeconds, 0);
    assert.equal(r.audioMinutes, (r.id === "yungang" ? Math.floor : Math.round)(total / 60), r.id);
    assert.ok(tracks.every(t => Number.isFinite(t.durationSeconds) && t.durationSeconds > 0 && !t.segments));
  }
});

test("visitor copy, chapter offsets and recorded tracks agree", () => {
  for (const route of store.routes) {
    const id = route.id;
    const detail = read("miniprogram-data/" + id + ".json");
    const audio = manifest.routes[id];
    const chapters = [detail.intro, ...detail.stops.map(s => s.segments)];
    for (const [i, list] of chapters.entries()) {
      const asset = i ? audio.stops[i - 1] : audio.intro;
      const text = list.map(t => t.text).join(" ");
      assert.doesNotMatch(text, /上一稿|本稿|旧稿|本轮/, id);
      if (["xuankong-temple", "shuanglin-temple"].includes(id)) {
        assert.doesNotMatch(text, /沿单向|单向环线|出殿穿过|站在释迦殿内|拍照时间|拍两张|退半步/, id);
        if (i) assert.match(text, /现场允许拍摄/, id);
      }
      if (!asset.segments) continue;
      assert.equal(list.length, asset.segments.length);
      for (const [j, t] of list.entries()) {
        const ref = asset.segments[j];
        assert.equal(createHash("sha256").update(t.text).digest("hex"), ref.textSha256);
        assert.equal(t.seconds, ref.startSec);
        assert.ok(t.seconds >= 0 && t.durationSec > 0);
        assert.ok(Math.abs(t.seconds + t.durationSec - (list[j+1]?.seconds ?? asset.durationSeconds)) < 0.01);
      }
    }
  }
});
