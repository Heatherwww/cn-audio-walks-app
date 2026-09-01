const CACHE_NAME = "cn-audio-walks-20260901-continuous-story";
const CORE_ASSETS = [
  "/",
  "/app.js?v=20260901-continuous-story",
  "/styles.css?v=20260901-continuous-story",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icon.svg",
  "/audio-assets/manifest.json",
  "/audio-assets/ambient-loop.mp3",
  "/audio-assets/yungang/manifest.json",
  "/audio-assets/yungang/intro.mp3",
  "/audio-assets/yungang/stop-01.mp3",
  "/audio-assets/yungang/stop-02.mp3",
  "/audio-assets/yungang/stop-03-009-013-caves.mp3",
  "/audio-assets/yungang/stop-04.mp3",
  "/audio-assets/yungang/stop-05.mp3",
  "/audio-assets/datong-city/manifest.json",
  "/audio-assets/pingyao/manifest.json",
  "/audio-assets/jinci/manifest.json",
  "/audio-assets/wutai/manifest.json",
  "/audio-assets/yingxian-pagoda/manifest.json",
  "/audio-assets/yongle-murals/manifest.json",
  "/audio-assets/beijing-axis/manifest.json",
  "/audio-assets/beijing-hutong/manifest.json",
  "/audio-assets/shanghai-bund/manifest.json",
  "/audio-assets/shanghai-shikumen/manifest.json",
  "/audio-assets/xian-wall/manifest.json",
  "/audio-assets/xian-muslim-quarter/manifest.json",
  "/audio-assets/chengdu-tea/manifest.json",
  "/audio-assets/chengdu-wenshu-taikoo/manifest.json",
  "/audio-assets/hangzhou-westlake/manifest.json",
  "/audio-assets/hangzhou-canal/manifest.json",
  "/audio-assets/suzhou-garden/manifest.json",
  "/audio-assets/suzhou-shantang/manifest.json",
  "/audio-assets/nanjing-wall/manifest.json",
  "/audio-assets/nanjing-qinhuai/manifest.json",
  "/audio-assets/guilin-river/manifest.json",
  "/audio-assets/guilin-yangshuo/manifest.json",
  "/audio-assets/chongqing-hill/manifest.json",
  "/audio-assets/chongqing-ciqikou/manifest.json",
  "/audio-assets/guangzhou-xiguan/manifest.json",
  "/audio-assets/guangzhou-yuexiu/manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => {
          if (event.request.mode === "navigate") return caches.match("/");
          return undefined;
        });
    })
  );
});
