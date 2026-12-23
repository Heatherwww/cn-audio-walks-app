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

test("visitor maps omit unverified crossings and standalone narration keeps access conditions", () => {
  for (const [id, omitted, hint] of [
    ["yongle-murals", [0], /水面/],
    ["pujiu-temple", [1, 2], /塔外/],
    ["chongqing-huguang", [1, 2, 3], /开放区域/]
  ]) {
    const route = store.routes.find(r => r.id === id);
    const { layout, intro, stops } = read("miniprogram-data/" + id + ".json");
    assert.equal(layout.navigationVerified, false);
    assert.match(layout.note, hint);
    assert.equal(layout.stopsXy.length, route.stops.length);
    const expected = layout.stopsXy.slice(1).map((p, i) => [layout.stopsXy[i], p])
      .filter((_, i) => !omitted.includes(i));
    assert.deepEqual(layout.features.routeLegs, expected, id);
    assert.match(intro.map(s => s.text).join(""), /连线只表示讲解顺序/);
    assert.doesNotMatch(JSON.stringify([route, intro, stops]),
      /候选未重测|再找击石|上到塔后高台|沿中轴走到|走近两步|往侧面挪|坐下来看|穿过广东公所|退到广场东侧|到边上抬头/, id);
    stops.forEach(({ segments }, i) => {
      assert.ok(segments[0].text.includes(route.stops[i].location));
      assert.equal(segments.at(-1).text, route.stops[i].next);
    });
  }
});
