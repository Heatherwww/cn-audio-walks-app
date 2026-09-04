import fs from "node:fs";
import vm from "node:vm";

const APP_FILE = "app.js";

const shanxiCityIds = ["datong", "jinzhong", "taiyuan", "xinzhou", "shuozhou", "yuncheng"];
const topCityIds = ["beijing", "shanghai", "xian", "chengdu", "hangzhou", "suzhou", "nanjing", "guilin", "chongqing", "guangzhou"];
const priorityCityIds = new Set([...shanxiCityIds, ...topCityIds]);

function createApp(search = "", storedValues = new Map()) {
  const appElement = {
    innerHTML: "",
    addEventListener() {},
    contains() {
      return true;
    },
    querySelectorAll() {
      return [];
    }
  };

  const createdLinks = [];
  const context = {
    console,
    Date,
    URLSearchParams,
    setInterval,
    clearInterval,
    setTimeout,
    clearTimeout,
    Blob: class Blob {
      constructor(parts, options = {}) {
        this.text = parts.join("");
        this.type = options.type || "";
      }
    },
    URL: {
      createObjectURL() {
        return "blob:qa-smoke";
      },
      revokeObjectURL() {}
    },
    SpeechSynthesisUtterance: class SpeechSynthesisUtterance {
      constructor(text) {
        this.text = text;
      }
    },
    document: {
      querySelector(selector) {
        if (selector === "#app") return appElement;
        return null;
      },
      addEventListener() {},
      createElement(tagName) {
        const element = {
          tagName,
          href: "",
          download: "",
          click() {
            createdLinks.push({ href: this.href, download: this.download });
          },
          remove() {}
        };
        return element;
      },
      body: {
        appendChild() {}
      }
    },
    window: {
      location: { search },
      addEventListener() {},
      setInterval,
      clearInterval,
      setTimeout,
      clearTimeout,
      Blob: class Blob {
        constructor(parts, options = {}) {
          this.text = parts.join("");
          this.type = options.type || "";
        }
      },
      URL: {
        createObjectURL() {
          return "blob:qa-smoke";
        },
        revokeObjectURL() {}
      },
      localStorage: {
        getItem(key) {
          return storedValues.has(key) ? storedValues.get(key) : null;
        },
        setItem(key, value) {
          storedValues.set(key, String(value));
        },
        removeItem(key) {
          storedValues.delete(key);
        },
        clear() {
          storedValues.clear();
        }
      },
      speechSynthesis: {
        cancel() {},
        speak() {}
      },
      SpeechSynthesisUtterance: class SpeechSynthesisUtterance {
        constructor(text) {
          this.text = text;
        }
      }
    }
  };

  vm.createContext(context);
  const appCode = fs.readFileSync(APP_FILE, "utf8");
  vm.runInContext(`${appCode}
globalThis.__api = {
  data,
  state,
  audioAssetManifest,
  getCity,
  getRoute,
  getStop,
  setCity,
  setRoute,
  setStop,
  setTab,
  showCities,
  showCityRoutes,
  selectIntro,
  playRouteIntro,
  seekPlayback,
  setPlaybackRate,
  toggleMusic,
  goStop,
  startRouteTour,
  toggleRouteTour,
  speakRouteIntro,
  stopAudio,
  render,
  buildRouteScriptPackage,
  buildAudioProductionManifest,
  buildLibraryProductionPackage,
  downloadLibraryProductionPackage,
  audioPlaybackAsset,
  audioPlaybackSourceLabel,
  audioAssetSummary,
  mergeAudioAssetManifest,
  buildRouteIntroSegments,
  routeIntroDurationMinutes,
  routeIntroDurationLabel,
  buildStopAudioSegments,
  pauseSegmentsForStop,
  audioMinutes,
  visitMinutes,
  mobileMapContext,
  mapBackdrop,
  contentAnchorForStop,
  sourceNoteForRoute,
  routeQualitySummary,
  toggleReviewCheck,
  reviewChecklistItems
};`, context);

  return { api: context.__api, appElement, createdLinks };
}

function fail(message) {
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function includes(html, text, message) {
  assert(html.includes(text), message || `Expected rendered HTML to include: ${text}`);
}

function routeList(data) {
  return data.cities.flatMap((city) => city.routes.map((route) => ({ city, route })));
}

function checkDataCoverage(api) {
  const routes = routeList(api.data);
  const topCities = api.data.cities.filter((city) => topCityIds.includes(city.id));
  const shanxiCities = api.data.cities.filter((city) => shanxiCityIds.includes(city.id));
  const priorityRoutes = routes.filter(({ city }) => priorityCityIds.has(city.id));

  assert(api.data.cities.length === 16, `Expected 16 cities, found ${api.data.cities.length}`);
  assert(routes.length === 96, `Expected 96 routes, found ${routes.length}`);
  assert(shanxiCities.reduce((sum, city) => sum + city.routes.length, 0) === 36, "Expected 36 Shanxi routes");
  assert(topCities.length === 10, `Expected 10 top cities, found ${topCities.length}`);
  topCities.forEach((city) => assert(city.routes.length >= 6, `${city.name} should have at least 6 routes`));
  api.data.cities.forEach((city) => assert(city.routes.length >= 6, `${city.name} should have at least 6 routes`));

  routes.forEach(({ route }) => {
    assert(route.stops.length >= 5, `${route.id} should have at least 5 stops`);
    assert(api.audioMinutes(route) >= api.visitMinutes(route) * 0.5, `${route.id} audio minutes shorter than visit minutes`);
    assert(api.mobileMapContext(route) !== `${route.start} · ${route.end}`, `${route.id} uses generic mobile map context`);
    assert(!api.mapBackdrop(route.id).includes("map-terrace"), `${route.id} uses generic desktop map backdrop`);
    const introSegments = api.buildRouteIntroSegments(route);
    assert(introSegments.length === 3, `${route.id} should have 3 route intro segments`);
    assert(api.routeIntroDurationMinutes(route) >= 1 && api.routeIntroDurationMinutes(route) <= 2.5, `${route.id} route intro should last 2 minutes`);
    assert(api.routeIntroDurationLabel(route) === "约 2 分钟", `${route.id} route intro duration label is wrong`);
    assert(introSegments[0].text.includes(route.start), `${route.id} route intro missing start location`);
    assert(introSegments[1].text.includes(route.end), `${route.id} route intro missing end location`);
    assert(introSegments[2].text.includes(route.stops[0].title), `${route.id} route intro missing first stop`);
    const midRouteIntro = api.buildRouteIntroSegments(route, 2);
    assert(midRouteIntro[0].text.includes(`第 3 站：${route.stops[2].title}`), `${route.id} mid-route intro missing current stop`);
    route.stops.forEach((stop, index) => {
      assert(Array.isArray(stop.xy) && stop.xy.length === 2, `${route.id} stop ${index + 1} missing map xy`);
      assert(stop.title && stop.location && stop.cue && stop.next && stop.script, `${route.id} stop ${index + 1} has incomplete copy`);
      const segments = api.buildStopAudioSegments(route, stop, index);
      assert(segments.length >= 7, `${route.id} stop ${index + 1} has too few audio segments`);
      assert(segments.filter((segment) => segment.isPause).length >= 2, `${route.id} stop ${index + 1} lacks dwell/photo pauses`);
      assert(segments.some((segment) => segment.label === "下一站" && segment.text.includes(stop.next)), `${route.id} stop ${index + 1} missing next-step audio`);
    });
  });

  priorityRoutes.forEach(({ route }) => {
    assert(api.sourceNoteForRoute(route), `${route.id} missing source note`);
    route.stops.forEach((stop, index) => {
      const anchor = api.contentAnchorForStop(route, index);
      assert(anchor.length >= 24, `${route.id} stop ${index + 1} missing source-reviewed anchor`);
      const audioText = api.buildStopAudioSegments(route, stop, index).map((segment) => segment.text).join(" ");
      assert(audioText.includes(anchor), `${route.id} stop ${index + 1} anchor is not included in generated audio`);
    });
    const scriptPackage = api.buildRouteScriptPackage(api.data.cities.find((city) => city.routes.includes(route)), route);
    assert(scriptPackage.includes("路线开场"), `${route.id} exported script missing route intro`);
    assert(scriptPackage.includes("开场语音"), `${route.id} exported script missing route intro duration`);
    assert(scriptPackage.includes("现场锚点"), `${route.id} exported script missing anchors`);
    assert(scriptPackage.includes("下一步"), `${route.id} exported script missing walking guidance`);
  });

  const audioManifest = JSON.parse(fs.readFileSync("audio-assets/manifest.json", "utf8"));
  api.mergeAudioAssetManifest(audioManifest);
  const audioRouteIds = Object.keys(audioManifest.routes);
  const expectedAudioAssets = audioRouteIds.reduce((sum, routeId) => {
    const record = audioManifest.routes[routeId];
    return sum + (record.intro ? 1 : 0) + Object.keys(record.stops || {}).length;
  }, 0);

  const productionManifest = api.buildAudioProductionManifest();
  assert(productionManifest.cityCount === api.data.cities.length, "Audio production manifest city count mismatch");
  assert(productionManifest.routeCount === routes.length, "Audio production manifest route count mismatch");
  assert(productionManifest.stopCount === priorityRoutes.reduce((sum, { route }) => sum + route.stops.length, 0), "Audio production manifest stop count mismatch");
  assert(productionManifest.routes.every((route) => route.readyForAudioDraft), "Every route should be ready for audio draft production");
  assert(productionManifest.routes.every((route) => route.routeIntroMinutes >= 1 && route.routeIntroMinutes <= 2.5), "Every route should include a 2-minute route intro");
  assert(productionManifest.routes.every((route) => route.stops.every((stop) => stop.dwellPauseCount >= 2)), "Every production stop should include at least 2 dwell pauses");
  assert(productionManifest.realAudioAssetCount === expectedAudioAssets, `Audio production manifest should expose ${expectedAudioAssets} real audio assets`);
  assert(productionManifest.realAudioRouteCount === audioRouteIds.length, `Audio production manifest should expose ${audioRouteIds.length} routes with real audio`);
  assert(api.audioAssetSummary().assets === expectedAudioAssets, `Audio asset summary should count ${expectedAudioAssets} real audio assets`);
  assert(api.audioAssetSummary().routes === audioRouteIds.length, `Audio asset summary should count ${audioRouteIds.length} routes with real audio`);

  audioRouteIds.forEach((routeId) => {
    const record = audioManifest.routes[routeId];
    const productionRecord = productionManifest.routes.find((route) => route.routeId === routeId);
    const routeEntry = routes.find(({ route: item }) => item.id === routeId);
    assert(routeEntry, `Audio manifest references unknown route ${routeId}`);
    const route = routeEntry.route;
    assert(productionRecord, `Production manifest missing route ${routeId}`);
    assert(productionRecord.hasRouteIntroAudioAsset, `${routeId} route intro should have a real audio asset`);
    assert(productionRecord.stops.every((stop) => stop.hasAudioAsset), `Every ${routeId} stop should have a real audio asset`);
    assert(api.audioPlaybackSourceLabel(route, 0, "intro") === "真实音频样例", `${routeId} intro should prefer the real audio asset`);
    route.stops.forEach((_, index) => {
      assert(api.audioPlaybackSourceLabel(route, index, "stop") === "真实音频样例", `${routeId} stop ${index + 1} should prefer the real audio asset`);
    });
    assert(fs.existsSync(record.intro.src), `${routeId} intro MP3 asset is missing`);
    assert(fs.statSync(record.intro.src).size > 500000, `${routeId} intro MP3 asset is unexpectedly small`);
    Object.values(record.stops || {}).forEach((stopRecord) => {
      assert(fs.existsSync(stopRecord.src), `${routeId} MP3 asset is missing: ${stopRecord.src}`);
      assert(fs.statSync(stopRecord.src).size > 3000000, `${stopRecord.src} is unexpectedly small`);
    });
  });
  const libraryPackage = api.buildLibraryProductionPackage();
  assert(libraryPackage.includes("山河听路音频制作清单"), "Library production package missing title");
  assert(libraryPackage.includes("完整路线脚本"), "Library production package missing full scripts section");
  assert(libraryPackage.includes(`真实音频样例：${expectedAudioAssets} 个资产 / ${audioRouteIds.length} 条路线`), "Library production package missing real-audio asset summary");
  assert(libraryPackage.includes("云冈石窟半日线"), "Library production package missing Yungang route");
  assert(libraryPackage.includes("广州 · 越秀山到纪念堂线"), "Library production package missing Guangzhou route");

  return {
    cities: api.data.cities.length,
    routes: routes.length,
    shanxiRoutes: shanxiCities.reduce((sum, city) => sum + city.routes.length, 0),
    topRoutes: topCities.reduce((sum, city) => sum + city.routes.length, 0),
    priorityStops: priorityRoutes.reduce((sum, { route }) => sum + route.stops.length, 0)
  };
}

function checkRenderedDeepLink() {
  const { api, appElement } = createApp("?city=beijing&route=beijing-axis&stop=3&tab=script");
  assert(api.state.view === "route", "Deep link did not land on the route map view");
  assert(api.state.cityId === "beijing", "Deep link did not select Beijing");
  assert(api.state.routeId === "beijing-axis", "Deep link did not select Beijing Central Axis route");
  assert(api.state.stopIndex === 3, "Deep link did not select the requested stop");
  assert(api.state.tab === "script", "Deep link did not select script tab");
  includes(appElement.innerHTML, "data-view=\"routes\"", "Route view is missing back-to-city navigation");
  includes(appElement.innerHTML, "全部城市", "Route view is missing home navigation");
  includes(appElement.innerHTML, "景山南门", "Selected stop is missing");
  includes(appElement.innerHTML, "data-intro", "Rendered map is missing the route-intro point");
  includes(appElement.innerHTML, "路线开场", "Rendered map is missing the route-intro label");
  includes(appElement.innerHTML, "现场锚点", "Rendered stop detail is missing anchor card");
  includes(appElement.innerHTML, "播放讲解", "Rendered stop detail is missing audio play action");
  includes(appElement.innerHTML, "到达下一站", "Rendered route guidance is missing next-stop action");
  includes(appElement.innerHTML, "data-stop=\"3\"", "Rendered map is missing clickable stop marker");
  includes(appElement.innerHTML, "script-block", "Deep link with tab=script should open the transcript");
  includes(appElement.innerHTML, "data-seek-bar", "Player is missing a seekable progress bar");
  includes(appElement.innerHTML, "data-seek=\"", "Rendered content is missing click-to-seek chapter marks");
  includes(appElement.innerHTML, "倍速", "Player is missing playback rate control");
  includes(appElement.innerHTML, "data-music", "Player is missing background music toggle");
}

function checkInteractionFlow() {
  const { api, appElement } = createApp();
  assert(api.state.view === "cities", "Default view should be the city picker home");
  includes(appElement.innerHTML, "山西", "Home view missing province group label");
  includes(appElement.innerHTML, "home-search", "Home view missing search box");
  includes(appElement.innerHTML, "广州", "Home view missing Guangzhou city tile");

  api.setCity("guangzhou");
  assert(api.state.view === "routes", "setCity should land on the city's route list");
  assert(api.state.cityId === "guangzhou", "setCity did not select Guangzhou");
  assert(api.state.routeId === "guangzhou-xiguan", "setCity did not reset to the city's first route");
  assert(api.state.stopIndex === 0, "setCity did not reset stop index");
  includes(appElement.innerHTML, "广州可听的景点/片区", "Guangzhou route picker did not render");
  includes(appElement.innerHTML, "data-view=\"cities\"", "City view missing back-to-home navigation");

  api.setRoute("guangzhou-yuexiu");
  assert(api.state.view === "route", "setRoute should land on the route map view");
  assert(api.state.routeId === "guangzhou-yuexiu", "setRoute did not select Yuexiu route");
  assert(api.state.stopIndex === 0, "setRoute did not reset stop index");
  includes(appElement.innerHTML, "越秀山到纪念堂线", "Selected Guangzhou route did not render");
  includes(appElement.innerHTML, "data-intro", "Route map missing intro point after setRoute");

  api.showCityRoutes();
  assert(api.state.view === "routes", "showCityRoutes should go back to the route list");
  assert(
    appElement.innerHTML.indexOf("越秀山到纪念堂线") < appElement.innerHTML.indexOf("西关到沙面骑楼线"),
    "Selected route should appear first in the route list"
  );

  api.setRoute("guangzhou-yuexiu");
  api.setStop(4);
  assert(api.state.stopIndex === 4, "setStop did not select requested stop");
  includes(appElement.innerHTML, "纪念堂侧看点", "Selected Guangzhou stop did not render");
  includes(appElement.innerHTML, "路线完成", "Final stop should show route completion");

  api.setTab("script");
  includes(appElement.innerHTML, "script-block", "Transcript toggle did not render transcript");
  includes(appElement.innerHTML, "收起文字稿", "Transcript toggle did not switch to collapse label");
  api.setTab("info");
  includes(appElement.innerHTML, "查看文字稿", "Transcript should be hidden behind a toggle by default");
  assert(!appElement.innerHTML.includes("script-block"), "Transcript should not render in info mode");
  includes(appElement.innerHTML, "驻足/拍照空档", "Stop sheet missing pause summary");

  api.selectIntro();
  includes(appElement.innerHTML, "开始前先听", "Intro sheet missing pre-walk label");
  includes(appElement.innerHTML, "播放开场", "Intro sheet missing intro play action");
  api.setStop(0);
}

function checkReviewMode() {
  const normal = createApp();
  assert(!normal.appElement.innerHTML.includes("发布前手机验收"), "Review strip should not render in the default app");
  assert(!normal.appElement.innerHTML.includes("验收勾选清单"), "Review checklist should not render in the default app");

  const storage = new Map();
  const { api, appElement, createdLinks } = createApp("?review=1&city=datong&route=yungang&stop=2&tab=script", storage);
  assert(api.state.reviewMode === true, "Review mode was not enabled by the review query parameter");
  assert(api.state.cityId === "datong", "Review deep link did not select Datong");
  assert(api.state.routeId === "yungang", "Review deep link did not select Yungang");
  assert(api.state.stopIndex === 2, "Review deep link did not select the requested stop");
  assert(api.reviewChecklistItems.length === 8, "Review checklist should have 8 checks");
  includes(appElement.innerHTML, "发布前手机验收", "Review strip did not render");
  includes(appElement.innerHTML, "云冈石窟大线", "Review strip missing Shanxi acceptance route");
  includes(appElement.innerHTML, "广州越秀山到纪念堂线", "Review strip missing Top10 acceptance route");
  includes(appElement.innerHTML, "qa-mobile-acceptance-cn-20260824-v01.md", "Review strip missing acceptance checklist path");
  includes(appElement.innerHTML, "导出全库制作包", "Review strip missing full-library production package export");
  includes(appElement.innerHTML, "真实音频样例", "Yungang review route should expose the real audio sample source");
  includes(appElement.innerHTML, "人工确认", "Review checklist missing progress label");
  includes(appElement.innerHTML, "0/8", "Review checklist missing initial progress");
  includes(appElement.innerHTML, "语音 32 分钟，建议 60 分钟", "Review checklist missing route-specific duration check");
  includes(appElement.innerHTML, "路线质检", "Review mode missing route audit summary");
  includes(appElement.innerHTML, "时长覆盖", "Route audit missing duration metric");
  includes(appElement.innerHTML, "锚点覆盖", "Route audit missing anchor metric");
  includes(appElement.innerHTML, "5/5", "Route audit missing Yungang anchor coverage");
  includes(appElement.innerHTML, "?city=guangzhou&route=guangzhou-yuexiu&stop=4&tab=script&review=1", "Review strip missing Guangzhou deep link");
  const reviewSummary = api.routeQualitySummary(api.getRoute());
  assert(reviewSummary.length === 6, "Route quality summary should expose 6 audit metrics");
  assert(reviewSummary.every((item) => item.ok), "Yungang route quality summary should pass every automated metric");

  api.downloadLibraryProductionPackage();
  assert(createdLinks.some((link) => link.download === "山河听路-全库音频制作包-20260824-v01.txt"), "Full-library production package download was not triggered");

  api.toggleReviewCheck("audio");
  assert(api.state.reviewChecks.has("audio"), "Review checklist toggle did not update state");
  includes(appElement.innerHTML, "1/8", "Review checklist did not rerender progress after a toggle");
  assert([...storage.values()].some((value) => value.includes("audio")), "Review checklist progress was not saved locally");

  const reloaded = createApp("?review=1&city=datong&route=yungang&stop=2&tab=script", storage);
  assert(reloaded.api.state.reviewChecks.has("audio"), "Review checklist progress did not reload from local storage");
  includes(reloaded.appElement.innerHTML, "1/8", "Review checklist reload did not render saved progress");
}

function checkRouteTourMode() {
  const { api, appElement } = createApp("?city=datong&route=yungang&stop=2&tab=script");
  includes(appElement.innerHTML, "开始整线", "Route guide missing full-route start action");
  includes(appElement.innerHTML, "连续听完剩余路线", "Route guide missing full-route explanation");

  api.startRouteTour();
  assert(api.state.routeTourMode === true, "startRouteTour did not enable route tour mode");
  assert(api.state.isPlaying === true, "startRouteTour did not start playback");
  assert(api.state.playbackMode === "intro", "startRouteTour should begin with the route intro");
  includes(appElement.innerHTML, "停止整线", "Route tour did not render stop action");
  includes(appElement.innerHTML, "路线开场中", "Route tour did not render route intro playback status");
  includes(appElement.innerHTML, "整线开场中", "Route guide did not render route intro status");
  includes(appElement.innerHTML, "开场结束后进入第 3 站", "Route intro did not point to the current stop");
  includes(appElement.innerHTML, "约 2 分钟", "Route intro did not use the intro duration in the player");

  api.goStop(1);
  assert(api.state.routeTourMode === true, "Route tour mode should remain active after advancing");
  assert(api.state.stopIndex === 3, "Route tour advance did not move to the next stop");
  assert(api.state.isPlaying === true, "Route tour advance did not keep playback active");
  assert(api.state.playbackMode === "stop", "Route tour advance should switch from intro to stop playback");
  includes(appElement.innerHTML, "第 4 站", "Route tour advance did not rerender the next stop");
  includes(appElement.innerHTML, "整线播放中", "Route tour advance did not render active stop status");

  api.stopAudio(false);
  assert(api.state.routeTourMode === false, "stopAudio did not clear route tour mode");
  assert(api.state.isPlaying === false, "stopAudio did not stop playback");

  api.state.routeTourCompleted = true;
  api.render();
  includes(appElement.innerHTML, "路线听完", "Completed route tour did not render completion banner");
  includes(appElement.innerHTML, "已覆盖 5 个点位，语音约 32 分钟", "Completion banner missing route coverage summary");
  includes(appElement.innerHTML, "重听整线", "Completion banner missing replay action");
  includes(appElement.innerHTML, "导出脚本", "Completion banner missing script export action");

  api.state.routeTourCompleted = true;
  api.state.stopIndex = 3;
  api.startRouteTour();
  assert(api.state.stopIndex === 0, "Completed route tour should restart from the first stop");
  assert(api.state.playbackMode === "intro", "Completed route tour replay should restart with the route intro");
  api.stopAudio(false);

  const finalStop = createApp("?city=guangzhou&route=guangzhou-yuexiu&stop=4&tab=script");
  includes(finalStop.appElement.innerHTML, "播放终点", "Final stop should not invite a full route start from the end");
  finalStop.api.startRouteTour();
  assert(finalStop.api.state.playbackMode === "stop", "Final stop route action should play the current stop directly");
  finalStop.api.stopAudio(false);
}

function main() {
  const { api } = createApp();
  const summary = checkDataCoverage(api);
  checkRenderedDeepLink();
  checkInteractionFlow();
  checkReviewMode();
  checkRouteTourMode();
  console.log(JSON.stringify({ ok: true, ...summary }, null, 2));
}

main();
