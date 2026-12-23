import fs from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const sha256Text = (t) => createHash("sha256").update(t, "utf8").digest("hex");
const sha256File = (p) => createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const FFPROBE = String.raw`C:\Users\heather.wang\Tools\ffmpeg\bin\ffprobe.exe`;
const probeSeconds = (p) =>
  Number(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", p], { encoding: "utf8" }).trim()) || 0;
const isEditorialRoute = (route) => Boolean(route.fullGuide) || (Array.isArray(route.editorialIntro) && route.editorialIntro.length > 0);

const APP_FILE = "app.js";

const shanxiCityIds = ["datong", "jinzhong", "taiyuan", "xinzhou", "shuozhou", "yuncheng"];
const topCityIds = ["beijing", "shanghai", "xian", "chengdu", "hangzhou", "suzhou", "nanjing", "guilin", "chongqing", "guangzhou", "shijiazhuang", "wuwei", "zhangye", "jiayuguan"];
const priorityCityIds = new Set([...shanxiCityIds, ...topCityIds]);

function createApp(search = "", storedValues = new Map(), width = 1024, clock = Date) {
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
    Date: clock,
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
      matchMedia: (query) => ({ matches: width <= Number(query.match(/(\d+)px/)[1]) }),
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
  playAudioAsset, renderMap, mapGeometry, effectiveMapViewBox,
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
  audioDurationLabel,
  visitDurationLabel,
  mobileMapContext,
  mapBackdrop,
  contentAnchorForStop,
  sourceNoteForRoute,
  routeQualitySummary,
  toggleReviewCheck,
  reviewChecklistItems
};`, context);

  return { api: context.__api, appElement, createdLinks, window: context.window };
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

  assert(api.data.cities.length === 20, `Expected 20 cities, found ${api.data.cities.length}`);
  assert(routes.length === 120, `Expected 120 routes, found ${routes.length}`);
  assert(shanxiCities.reduce((sum, city) => sum + city.routes.length, 0) === 36, "Expected 36 Shanxi routes");
  assert(topCities.length === 14, `Expected 14 top cities, found ${topCities.length}`);
  topCities.forEach((city) => assert(city.routes.length >= 6, `${city.name} should have at least 6 routes`));
  api.data.cities.forEach((city) => assert(city.routes.length >= 6, `${city.name} should have at least 6 routes`));

  routes.forEach(({ route }) => {
    const editorial = isEditorialRoute(route);
    assert(route.stops.length >= 5, `${route.id} should have at least 5 stops`);
    // Editorial routes use approved natural narration whose real durations are
    // ffprobe-measured assets (checked in checkYungangEditorialAudio), so the
    // old estimate-based audio>=visit/2 ratio does not apply. All other routes
    // keep the legacy ratio check.
    if (!editorial) {
      assert(api.audioMinutes(route) >= api.visitMinutes(route) * 0.35, `${route.id} audio minutes shorter than visit minutes`); // guidance v16: DW-shortened scripts still meaningful
    }
    assert(api.mobileMapContext(route) !== `${route.start} · ${route.end}`, `${route.id} uses generic mobile map context`);
    assert(!api.mapBackdrop(route.id).includes("map-terrace"), `${route.id} uses generic desktop map backdrop`);
    const introSegments = api.buildRouteIntroSegments(route);
    if (editorial) {
      const expectedIntro = route.fullGuide?.intro?.chapters || route.editorialIntro.map((text) => ({ text }));
      assert(introSegments.length === expectedIntro.length, `${route.id} editorial intro should have ${expectedIntro.length} segments`);
      introSegments.forEach((segment, i) => {
        assert(segment.text === expectedIntro[i].text, `${route.id} editorial intro segment ${i + 1} text drifted from the approved copy`);
      });
      assert(/约 \d+ 分钟/.test(api.routeIntroDurationLabel(route)), `${route.id} route intro duration label is malformed`);
    } else {
      assert(introSegments.length === 3, `${route.id} should have 3 route intro segments`);
      assert(api.routeIntroDurationMinutes(route) >= 1 && api.routeIntroDurationMinutes(route) <= 2.5, `${route.id} route intro should last 2 minutes`);
      assert(api.routeIntroDurationLabel(route) === "约 2 分钟", `${route.id} route intro duration label is wrong`);
      assert(introSegments[0].text.includes(route.start), `${route.id} route intro missing start location`);
      assert(introSegments[1].text.includes(route.end), `${route.id} route intro missing end location`);
      assert(introSegments[2].text.includes(route.stops[0].title), `${route.id} route intro missing first stop`);
      const midRouteIntro = api.buildRouteIntroSegments(route, 2);
      assert(midRouteIntro[0].text.includes(`第 3 站：${route.stops[2].title}`), `${route.id} mid-route intro missing current stop`);
    }
    route.stops.forEach((stop, index) => {
      assert(Array.isArray(stop.xy) && stop.xy.length === 2, `${route.id} stop ${index + 1} missing map xy`);
      assert(stop.title && stop.cue && stop.next && stop.script, `${route.id} stop ${index + 1} has incomplete copy`);
      if (!editorial) assert(stop.location, `${route.id} stop ${index + 1} missing stand position copy`);
      const segments = api.buildStopAudioSegments(route, stop, index);
      if (editorial) {
        const chapters = route.fullGuide?.stops?.[index]?.chapters;
        if (chapters) {
          assert(segments.length === chapters.length, `${route.id} stop ${index + 1} chapter count mismatch`);
          chapters.forEach((chapter, chapterIndex) => assert(segments[chapterIndex].text === chapter.text, `${route.id} stop ${index + 1} chapter ${chapterIndex + 1} drifted`));
        } else {
          const paragraphs = stop.editorialParagraphs;
          assert(segments.length === paragraphs.length + 1, `${route.id} stop ${index + 1} editorial segments should be paragraphs + next`);
          paragraphs.forEach((text, i) => {
            assert(segments[i].text === text, `${route.id} stop ${index + 1} paragraph ${i + 1} drifted from the approved copy`);
            assert(segments[i].label === "讲解", `${route.id} stop ${index + 1} paragraph ${i + 1} label should be 讲解`);
          });
          const tail = segments[segments.length - 1];
          assert(tail.label === "下一步" && tail.text === stop.next, `${route.id} stop ${index + 1} final segment must be exactly the next-step copy`);
        }
        assert(segments.every((s) => !s.isPause), `${route.id} stop ${index + 1} editorial segments must not inject dwell pauses`);
      } else {
        assert(segments.length >= 7, `${route.id} stop ${index + 1} has too few audio segments`);
        if (route.id === "xuankong-temple" && [1, 3].includes(index)) {
          assert(segments.every(segment => !segment.isPause), "Narrow passages must not impose a viewing pause");
        } else assert(segments.filter((segment) => segment.isPause).length >= 1, `${route.id} stop ${index + 1} lacks dwell/photo pauses`);
        assert(segments.some((segment) => segment.label === "下一站" && segment.text.includes(stop.next)), `${route.id} stop ${index + 1} missing next-step audio`);
      }
    });
  });

  priorityRoutes.forEach(({ route }) => {
    assert(api.sourceNoteForRoute(route), `${route.id} missing source note`);
    const editorial = isEditorialRoute(route);
    if (!editorial) {
      route.stops.forEach((stop, index) => {
        const anchor = api.contentAnchorForStop(route, index);
        assert(anchor.length >= 24, `${route.id} stop ${index + 1} missing source-reviewed anchor`);
        // Anchor is source metadata for UI/export, not narration: spoken text must NOT re-read it verbatim
        // (v42 DW review 3.1: verbatim anchor re-reads in all 300 stops were the top AI-tone offender).
        const audioText = api.buildStopAudioSegments(route, stop, index).map((segment) => segment.text).join(" ");
        assert(!audioText.includes(anchor), `${route.id} stop ${index + 1} anchor leaked into spoken audio`);
      });
    }
    const scriptPackage = api.buildRouteScriptPackage(api.data.cities.find((city) => city.routes.includes(route)), route);
    assert(scriptPackage.includes("路线开场"), `${route.id} exported script missing route intro`);
    assert(scriptPackage.includes("开场语音"), `${route.id} exported script missing route intro duration`);
    if (!editorial) assert(scriptPackage.includes("现场锚点"), `${route.id} exported script missing anchors`);
    assert(scriptPackage.includes("下一步"), `${route.id} exported script missing walking guidance`);
    if (editorial) {
      // editorial script must carry the approved narration verbatim
      const introText = route.fullGuide?.intro?.chapters?.[0]?.text || route.editorialIntro[0];
      const stopText = route.fullGuide?.stops?.[0]?.chapters?.[0]?.text || route.stops[0].editorialParagraphs[0];
      assert(scriptPackage.includes(introText), `${route.id} exported script missing approved intro`);
      assert(scriptPackage.includes(stopText), `${route.id} exported script missing approved stop narration`);
    }
  });

  const audioManifest = JSON.parse(fs.readFileSync("audio-assets/manifest.json", "utf8"));
  api.mergeAudioAssetManifest(audioManifest);
  const audioRouteIds = Object.keys(audioManifest.routes);
  const missing = routes.filter(({ route }) => !audioManifest.routes[route.id]).map(({ route }) => route.id);
  assert(!missing.length, `Routes missing audio: ${missing.join(", ")}`);
  const mini = miniStore();
  const checkCover = (entry, kind) => {
    const path = `images/illustrations/${kind}-${entry.id}.jpg`;
    assert(entry.coverImage === "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/" + path, `Bad CDN cover: ${entry.id}`);
    assert(fs.existsSync(path) && fs.statSync(path).size > 0, `Missing cover: ${path}`);
  };
  for (const city of api.data.cities) {
    const entry = mini.cities.find((c) => c.id === city.id);
    assert(entry && fs.existsSync(`audio-assets/cities/${city.id}.mp3`), `Missing city or introduction: ${city.id}`);
    checkCover(entry, "city");
  }
  for (const { route } of routes) {
    const entry = mini.routes.find((r) => r.id === route.id);
    const audio = audioManifest.routes[route.id];
    assert(entry?.audio?.intro?.src && entry.audio.intro.src === audio.intro?.src, `Missing or stale intro: ${route.id}`);
    checkCover(entry, "route");
    route.stops.forEach((_, i) => {
      const src = audio.stops?.[i]?.src;
      assert(src && entry.audio.stops?.[i]?.src === src, `Missing or stale audio: ${route.id} stop ${i + 1}`);
    });
  }
  const expectedAudioAssets = audioRouteIds.reduce((sum, routeId) => {
    const record = audioManifest.routes[routeId];
    return sum + (record.intro ? 1 : 0) + Object.keys(record.stops || {}).length;
  }, 0);

  const productionManifest = api.buildAudioProductionManifest();
  const nonEditorialProduction = productionManifest.routes.filter((r) => {
    const entry = routes.find(({ route }) => route.id === r.routeId);
    return entry && !isEditorialRoute(entry.route);
  });
  assert(productionManifest.cityCount === api.data.cities.length, "Audio production manifest city count mismatch");
  assert(productionManifest.routeCount === routes.length, "Audio production manifest route count mismatch");
  assert(productionManifest.stopCount === priorityRoutes.reduce((sum, { route }) => sum + route.stops.length, 0), "Audio production manifest stop count mismatch");
  assert(nonEditorialProduction.every((route) => route.readyForAudioDraft), "Every non-editorial route should be ready for audio draft production");
  assert(nonEditorialProduction.every((route) => route.routeIntroMinutes >= 1 && route.routeIntroMinutes <= 2.5), "Every non-editorial route should include a 2-minute route intro");
  assert(nonEditorialProduction.every((route) => route.stops.every((stop, index) =>
    route.routeId === "xuankong-temple" && [1, 3].includes(index) ? stop.dwellPauseCount === 0 : stop.dwellPauseCount >= 1
  )), "Only narrow passages should omit a viewing pause");
  // 2026-12-14 结构修订：「慢慢看」留白每条路线恰好一站（拍两张另计），即每路线恰好一站有 2 段留白
  assert(nonEditorialProduction.every((route) => route.stops.filter((stop) => stop.dwellPauseCount >= 2).length === 1), "Every non-editorial route should have exactly one 慢慢看 dwell stop");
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
    if (record.intro && record.intro.assetVersion) {
      // versioned editorial assets: duration is ffprobe-verified, not size-guessed
      assert(fs.existsSync(record.intro.src), `${routeId} intro MP3 asset is missing`);
      const probed = probeSeconds(record.intro.src);
      assert(Math.abs(probed - record.intro.durationSeconds) <= 1, `${routeId} intro duration ${probed}s does not match manifest ${record.intro.durationSeconds}s`);
      assert(sha256File(record.intro.src) === record.intro.sha256, `${routeId} intro sha256 does not match manifest`);
    } else {
      assert(fs.existsSync(record.intro.src), `${routeId} intro MP3 asset is missing`);
      assert(fs.statSync(record.intro.src).size > 500000, `${routeId} intro MP3 asset is unexpectedly small`);
    }
    Object.values(record.stops || {}).forEach((stopRecord) => {
      assert(fs.existsSync(stopRecord.src), `${routeId} MP3 asset is missing: ${stopRecord.src}`);
      if (stopRecord.assetVersion) {
        const probed = probeSeconds(stopRecord.src);
        assert(Math.abs(probed - stopRecord.durationSeconds) <= 1, `${stopRecord.src} duration ${probed}s does not match manifest ${stopRecord.durationSeconds}s`);
        assert(sha256File(stopRecord.src) === stopRecord.sha256, `${stopRecord.src} sha256 does not match manifest`);
      } else {
        // v16-era scripts produce legitimately short stops (2-3 min ≈ 1.4-2.5 MB);
        // floor guards against truncated/failed generation, not short text.
        assert(fs.statSync(stopRecord.src).size > 500000, `${stopRecord.src} is unexpectedly small`);
      }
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
  includes(appElement.innerHTML, `语音 ${api.audioDurationLabel(api.getRoute())}，建议 ${api.visitDurationLabel(api.getRoute())}`, "Review checklist missing route-specific duration check");
  includes(appElement.innerHTML, "路线质检", "Review mode missing route audit summary");
  includes(appElement.innerHTML, "时长覆盖", "Route audit missing duration metric");
  includes(appElement.innerHTML, "锚点覆盖", "Route audit missing anchor metric");
  const yungangRoute = api.getRoute();
  const anchorCoverage = `${yungangRoute.stops.filter((_, i) => api.contentAnchorForStop(yungangRoute, i).length >= 24).length}/${yungangRoute.stops.length}`;
  includes(appElement.innerHTML, anchorCoverage, "Route audit anchor coverage does not match computed value");
  includes(appElement.innerHTML, "?city=guangzhou&route=guangzhou-yuexiu&stop=4&tab=script&review=1", "Review strip missing Guangzhou deep link");
  const reviewSummary = api.routeQualitySummary(api.getRoute());
  assert(reviewSummary.length === 6, "Route quality summary should expose 6 audit metrics");
  if (isEditorialRoute(yungangRoute)) {
    // editorial route: estimate-based metrics honestly report the pending
    // audio-sync state (duration/dwell/anchor/intro-count), map and stop-link
    // metrics must pass; per-asset truth is checked in checkYungangEditorialAudio
    const byLabel = Object.fromEntries(reviewSummary.map((m) => [m.label, m.ok]));
    assert(byLabel["手绘地图"] === true && byLabel["点位链路"] === true, "Yungang map/stop-link metrics should pass");
    if (yungangRoute.fullGuide) {
      assert(byLabel["时长覆盖"] === true && byLabel["驻足留白"] === false && byLabel["锚点覆盖"] === false && byLabel["路线开场"] === false, "Yungang full-guide metrics should use measured audio and disclose unbound legacy checks");
    } else {
      assert(byLabel["时长覆盖"] === false && byLabel["驻足留白"] === false && byLabel["锚点覆盖"] === false && byLabel["路线开场"] === false, "Yungang estimate-based metrics should honestly report pending editorial state");
    }
  } else {
    assert(reviewSummary.every((item) => item.ok), "Route quality summary should pass every automated metric");
  }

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
  includes(appElement.innerHTML, api.routeIntroDurationLabel(api.getRoute(), api.state.stopIndex), "Route intro did not use the intro duration in the player");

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
  includes(appElement.innerHTML, `已覆盖 ${api.getRoute().stops.length} 个点位，语音约 ${api.audioDurationLabel(api.getRoute())}`, "Completion banner missing route coverage summary");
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

function miniStore() {
  const m = { exports: {} };
  new Function("module", "exports", fs.readFileSync("miniprogram/miniprogram/data/routes.js", "utf8"))(m, m.exports);
  return m.exports;
}

function checkYungangEditorialAudio(api) {
  // Artifact-derived checks for the active editorial audio: existence,
  // sha256, ffprobe durations, cumulative timeline offsets, and text-hash
  // binding between the data source, the detail JSON and the audio manifest.
  const pointer = JSON.parse(fs.readFileSync("audio-assets/yungang/current.json", "utf8"));
  assert(pointer.version === "20260914-full-v02", `yungang audio pointer should be 20260914-full-v02, got ${pointer.version}`);
  const manifest = JSON.parse(fs.readFileSync(`audio-assets/yungang/${pointer.version}/manifest.json`, "utf8"));
  assert(manifest.version === pointer.version, "yungang versioned manifest version mismatch");
  assert(manifest.manuscript === "data-expansion/yungang-full-guide-20260914-v04.md", "yungang manifest must bind the frozen v04 manuscript");

  const route = api.data.cities.flatMap((c) => c.routes).find((r) => r.id === "yungang");
  // Six-stop mapping: 0 入口山崖, 1 第5窟, 2 第6窟, 3 第9至13窟, 4 第20窟, 5 博物馆
  assert(route.stops.length === 6, `yungang should have 6 stops, got ${route.stops.length}`);
  const expectedTitles = ["入口山崖", "第 5 窟", "第 6 窟", "第 9-13 窟", "第 20 窟", "云冈博物馆"];
  route.stops.forEach((stop, i) => assert(stop.title === expectedTitles[i], `yungang stop ${i} title should be ${expectedTitles[i]}, got ${stop.title}`));
  const expectedFiles = ["stop-01.mp3", "stop-02.mp3", "stop-03.mp3", "stop-04-009-013-caves.mp3", "stop-05.mp3", "stop-06-museum.mp3"];
  const stopAssets = manifest.assets.filter((a) => a.kind === "stop").sort((a, b) => a.stopIndex - b.stopIndex);
  stopAssets.forEach((asset, i) => {
    assert(asset.stopIndex === i, `yungang stopIndex should be contiguous, got ${asset.stopIndex} at position ${i}`);
    assert(asset.file === expectedFiles[i], `yungang stop ${i} should use ${expectedFiles[i]}, got ${asset.file}`);
  });
  // 28 chapters with stable editorial IDs; merged IDs 2.6/5.2 must stay retired
  const chapterIds = manifest.assets.flatMap((a) => (a.chapters || []).map((c) => c.id));
  assert(chapterIds.length === 28, `yungang should have 28 chapters, got ${chapterIds.length}`);
  assert(!chapterIds.includes("2.6") && !chapterIds.includes("5.2"), "retired chapter IDs 2.6/5.2 must not reappear");
  // 第6窟 after the split: own asset, six chapters starting at 0
  const cave6 = stopAssets[2];
  assert(cave6.chapters.length === 6 && cave6.chapters[0].id === "2.3" && cave6.chapters[0].startSec === 0, "第6窟 asset should carry chapters 2.3-2.9 from 0s");
  assert(api.audioDurationLabel(route) === "46 分钟", `yungang audio label should be 46 分钟 (46:31 measured), got ${api.audioDurationLabel(route)}`);
  assert(route.fullGuide?.totalDurationSec === 2791.418, "yungang fullGuide totalDurationSec mismatch");
  assert(route.stops[2].duration === "10:53", `第6窟 stop duration should be measured 10:53, got ${route.stops[2].duration}`);
  const introSegments = api.buildRouteIntroSegments(route, 0);
  const stopSegments = route.stops.map((stop, i) => api.buildStopAudioSegments(route, stop, i));

  const globalManifest = JSON.parse(fs.readFileSync("audio-assets/manifest.json", "utf8"));
  const globalRecord = globalManifest.routes.yungang;
  const detail = JSON.parse(fs.readFileSync("miniprogram-data/yungang.json", "utf8"));
  assert(detail.audioVersion === pointer.version, "yungang detail JSON audioVersion mismatch");

  manifest.assets.forEach((asset) => {
    const file = `audio-assets/yungang/${pointer.version}/${asset.file}`;
    assert(fs.existsSync(file), `missing audio asset ${file}`);
    assert(sha256File(file) === asset.sha256, `${file} sha256 mismatch`);
    const probed = probeSeconds(file);
    assert(Math.abs(probed - asset.durationSec) <= 1, `${file} duration ${probed}s vs manifest ${asset.durationSec}s`);
    // timeline: cumulative measured offsets starting at 0
    let cursor = 0;
    const timeline = asset.chapters || asset.segments;
    assert(timeline, `${file} missing chapter timeline`);
    timeline.forEach((seg) => {
      assert(Math.abs(seg.startSec - cursor) <= 0.05, `${file} segment "${seg.label}" startSec ${seg.startSec} != cumulative ${cursor}`);
      cursor += seg.durationSec;
    });
    assert(Math.abs(cursor - asset.durationSec) <= 1.5, `${file} timeline sum ${cursor}s vs asset ${asset.durationSec}s`);
    // text binding against the live data source
    const expected = asset.kind === "intro" ? introSegments : stopSegments[asset.stopIndex];
    assert(expected.length === timeline.length, `${file} segment count mismatch vs data source`);
    timeline.forEach((seg, i) => {
      assert(seg.text === expected[i].text, `${file} segment ${i + 1} text drifted from data source`);
      assert(seg.textSha256 === sha256Text(expected[i].text), `${file} segment ${i + 1} text hash mismatch`);
    });
    // global manifest points at the versioned asset with matching truth
    const g = asset.kind === "intro" ? globalRecord.intro : globalRecord.stops[String(asset.stopIndex)];
    assert(g && g.src === file, `global manifest src for ${asset.file} mismatch`);
    assert(g.assetVersion === pointer.version && g.sha256 === asset.sha256, `global manifest entry for ${asset.file} not bound to ${pointer.version}`);
    assert(Math.abs(g.durationSeconds - asset.durationSec) <= 1, `global manifest duration for ${asset.file} mismatch`);
    // detail JSON timeline carries the same measured offsets
    const detailSegments = asset.kind === "intro" ? detail.intro : detail.stops[asset.stopIndex].segments;
    assert(detailSegments.length === timeline.length, `${file} detail segment count mismatch`);
    timeline.forEach((seg, i) => {
      assert(Math.abs(detailSegments[i].seconds - seg.startSec) <= 0.001, `${file} detail segment ${i + 1} seconds mismatch`);
      assert(Math.abs(detailSegments[i].durationSec - seg.durationSec) <= 0.001, `${file} detail segment ${i + 1} durationSec mismatch`);
    });
  });

  const store = miniStore();
  const routeEntry = store.routes.find((r) => r.id === "yungang");
  assert(routeEntry.stops.length === 6, `routes.js yungang should have 6 stops, got ${routeEntry.stops.length}`);
  assert(routeEntry.audioMinutes === 46, `routes.js yungang audioMinutes should be 46, got ${routeEntry.audioMinutes}`);
  assert(Object.keys(routeEntry.audio.stops).length === 6, "routes.js yungang should expose 6 stop audio assets");
  assert(routeEntry.audio.stops["5"].src.endsWith("20260914-full-v02/stop-06-museum.mp3"), "routes.js 博物馆 asset should point at the v02 museum file");
  assert(detail.stops.length === 6, `yungang detail JSON should have 6 stops, got ${detail.stops.length}`);
  assert(detail.stops[2].segments.length === 6, "yungang detail 第6窟 should carry 6 chapters");
  assert(detail.stops[2].segments[0].seconds === 0 && detail.stops[2].segments[0].title.startsWith("2.3"), "第6窟 first chapter should start at 0s with ID 2.3");
  assert(routeEntry.coverImage === "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/images/illustrations/route-yungang.jpg", "routes.js yungang coverImage mismatch");
  assert(routeEntry.coverCredit.includes("GPT Image 2.5"), "cover credit incomplete");
  const coverPath = `images/illustrations/route-yungang.jpg`;
  assert(fs.existsSync(coverPath), "cover missing from CDN source directory");
  assert(fs.statSync(coverPath).size <= 150 * 1024, "cover derivative exceeds 150KB");
  assert(!fs.existsSync("miniprogram/miniprogram/images/yungang-cover-20260909-v01.png"), "3MB original PNG must not enter the mini package");

  return { assets: manifest.assets.length, version: pointer.version };
}

function checkPlaybackAndMaps() {
  let now = Date.now();
  const { api, window } = createApp("", new Map(), 680, class extends Date { static now() { return now; } });
  api.state.routeLayouts = JSON.parse(fs.readFileSync("data/route-layout.json", "utf8"));
  api.setCity("yuncheng");
  api.setRoute("guanque-tower");
  api.state.mapView = { scale: 2, dx: 0, dy: 0 };
  const svg = api.renderMap(api.getRoute());
  assert(svg.includes("route-map mobile"), "680px viewport should use mobile map");
  const { x, y, w, h } = api.effectiveMapViewBox();
  assert(svg.includes(`viewBox="${[x,y,w,h].map(Math.round).join(" ")}"`), "Tower map jumps during zoom");
  for (const { route } of routeList(api.data)) {
    const layout = api.state.routeLayouts[route.id];
    assert(layout, `Missing route map: ${route.id}`);
    const detail = JSON.parse(fs.readFileSync(`miniprogram-data/${route.id}.json`, "utf8"));
    const points = layout.schematic ? layout.schematicPoints : layout.stopsXy;
    assert(points?.length === route.stops.length && points.every(p => p.length === 2 && p.every(Number.isFinite)),
      `Invalid stop coordinates: ${route.id}`);
    const miniPoints = layout.schematic ? detail.layout?.schematicPoints : detail.layout?.stopsXy;
    assert(JSON.stringify(points) === JSON.stringify(miniPoints), `Stale mini map: ${route.id}`);
    if (layout.features?.routeLegs?.some(leg => leg.length === 2)) {
      const markup = api.renderMap(route);
      const legs = detail.layout.features.routeLegs;
      const connectors = legs.filter((leg, i) => leg.length === 2 || i === layout.features.joinLegIndex);
      assert(markup.includes("虚线仅示听点顺序"), route.id);
      assert((markup.match(/stroke-width="5" stroke-dasharray="7 7"/g) || []).length === connectors.length,
        `Wrong connector count: ${route.id}`);
      assert((markup.match(/class="route-line-shadow"/g) || []).length === legs.length - connectors.length,
        `Wrong walking leg count: ${route.id}`);
    }
    if (layout.schematic) {
      assert(!layout.geoFit && !layout.stopsXy && !layout.features?.routeLegs && layout.navigationVerified === false,
        `Schematic marked as geographic: ${route.id}`);
      assert(layout.labels?.length === points.length && layout.legModes?.length === points.length - 1 &&
        layout.note && JSON.stringify(layout) === JSON.stringify(detail.layout), `Incomplete schematic: ${route.id}`);
      const markup = api.renderMap(route);
      assert(markup.includes('class="map-compass" visibility="hidden"') && markup.includes("参观顺序示意"),
        `Schematic needs a disclaimer and no compass: ${route.id}`);
      if (route.id === "zhangye-danxia") assert(layout.legModes.every(mode => mode === "shuttle"), "Danxia requires shuttle connections");
      if (route.id === "wuwei-museum") assert(layout.legModes.every(mode => mode === "indoor"), "Wuwei museum must stay indoors");
    }
    if (route.id === "jiayuguan-fort") {
      const { minX, maxX, minY, maxY } = layout.geoFit;
      assert(points.every(([x,y]) => x >= minX && x <= maxX && y >= minY && y <= maxY), "Fort geoFit must use projected pixels");
      assert(!layout.features.routeLegs && !layout.navigationVerified && detail.layout.pixelsPerMeter > 0, "Fort geometry is not a surveyed walk");
    }
    const { dispPoints } = api.mapGeometry(route);
    dispPoints.forEach(([px, py], i) => {
      for (const [qx, qy] of dispPoints.slice(i + 1)) {
        assert(Math.hypot(px - qx, py - qy) >= 42, `Overlapping stop markers: ${route.id}`);
      }
    });
  }

  window.location.hostname = "heatherwww.github.io";
  let tick;
  window.setInterval = (callback) => { tick = callback; };
  window.Audio = class {
    constructor(src) { this.src = src; }
    addEventListener(event, fn) { this["on" + event] = fn; }
    play() { return { catch: (fn) => { this.reject = fn; } }; }
    pause() {}
  };
  const options = { mode: "stop", route: api.getRoute(), stopIndex: 0, durationSeconds: 60 };
  try {
    api.playAudioAsset({ src: "A.mp3" }, options);
    const old = api.state.audioElement;
    api.playAudioAsset({ src: "B.mp3" }, options);
    const active = api.state.audioElement;
    old.reject();
    old.onerror();
    old.onended();
    assert(api.state.audioElement === active, "Stale audio callback replaced active stop");
    active.onerror();
    active.reject();
    assert(api.state.audioElement.src.includes("fastly.jsdelivr.net") && api.state.audioElement.src.endsWith("B.mp3"), "Expected one mirror retry for B");
    now += 20001;
    tick();
    assert(api.state.audioElement.src.includes("testingcf.jsdelivr.net"), "Stalled audio should rotate mirrors");
  } finally {
    api.stopAudio(false);
  }

  let page;
  vm.runInNewContext(fs.readFileSync("miniprogram/miniprogram/pages/route/index.js", "utf8"), {
    Page: (definition) => { page = definition; }, getApp: () => ({}), require: () => miniStore(), clearTimeout
  });
  page.data = { route: { audio: null }, playing: false, tourMode: true };
  page.narration = { stop() {} };
  page.setData = (patch) => Object.assign(page.data, patch);
  page.syncMusic = () => {};
  page.togglePlay();
  assert(!page.data.tourMode && page.data.audioError.includes("暂无音频"), "Missing audio must stop tour and explain why");
}

function main() {
  checkPlaybackAndMaps();
  const { api } = createApp();
  const summary = checkDataCoverage(api);
  checkRenderedDeepLink();
  checkInteractionFlow();
  checkReviewMode();
  checkRouteTourMode();
  const editorialAudio = checkYungangEditorialAudio(api);
  console.log(JSON.stringify({ ok: true, ...summary, editorialAudio }, null, 2));
}

main();
