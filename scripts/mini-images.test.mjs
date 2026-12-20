import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const root = new URL("../miniprogram/miniprogram/", import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, root), "utf8");

test("cover and stop errors rotate independently, ignore stale events and terminate", () => {
  let app;
  vm.runInNewContext(read("app.js"), { App(value) { app = value; } });
  const { cdnBases } = app.globalData;
  app.globalData.cdnIndex = 2;
  const city = { coverImage: cdnBases[0] + "cover.jpg" };
  const page = {
    data: { provinces: [{ cities: [city] }] },
    setData(change) { city.coverImage = change["provinces[0].cities[0].coverImage"]; }
  };
  const fail = (src) => app.retryImage(page, { currentTarget: {
    dataset: { field: "provinces[0].cities[0].coverImage", src }
  } });
  for (const base of cdnBases) {
    assert.equal(city.coverImage, base + "cover.jpg");
    fail(city.coverImage);
  }
  assert.equal(city.coverImage, "");
  city.coverImage = cdnBases[0] + "other.jpg";
  fail(cdnBases[0] + "cover.jpg");
  assert.equal(city.coverImage, cdnBases[0] + "other.jpg");
  assert.equal(app.globalData.cdnIndex, 2);
});

test("all image templates subscribe to retry events", () => {
  for (const name of ["cities", "routes", "route"]) {
    const file = "pages/" + name + "/index";
    assert.match(read(file + ".js"), /onImageError\(event\)/);
    for (const [tag] of read(file + ".wxml").matchAll(/<image\s[^>]+>/g)) {
      assert.match(tag, /binderror="onImageError"/);
      assert.match(tag, /data-field="/);
      assert.match(tag, /data-src="/);
    }
  }
});
