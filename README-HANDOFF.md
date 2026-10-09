# 山河听路 Handoff

Last updated: 2026-09-14

## Project Goal

Build a China-focused audio walking guide app inspired by Rick Steves Audio Europe. The first content priority is Shanxi, with a broader starter library of 10 top China cities. The app should let a user choose a city, choose a sight or route, tap map points, read the transcript, play guided audio, and follow route instructions on site.

## Current Stage Result

Stage: story-driven content library complete at 16 cities / 96 routes / 483 stops (Yungang restructured to 6 stops on 2026-09-14) (every city has 6 cultural-heritage routes), all routes carry neural-TTS MP3 audio (Yunxi, loudness-normalized) with a shared ambient bed, progressive map-first UI shipped, WeChat mini program trial version 0.1.1 uploaded via DevTools CLI, public HTTPS preview on self-hosted Cloudflare Workers plus mainland-reachable GitHub Pages mirror with jsDelivr audio CDN. Pending: human listening acceptance, mini program real-device acceptance (domain whitelists), and native toolchain builds.

The project folder now lives at `C:\Users\heather.wang\Documents\cn rivers`. The current local prototype runs as a static web app at `http://localhost:5173/`. A public preview is live at `https://cn-audio-walks.chinaaudioguide.workers.dev/` (self-hosted on Cloudflare Workers since 2026-08-25; the earlier chatgpt.site hosting was retired). It has:

- City -> sight/route -> map point -> transcript/audio flow.
- Shanxi-first content: Datong, Jinzhong, Taiyuan, Xinzhou, Shuozhou, Yuncheng.
- National starter content: Beijing, Shanghai, Xi'an, Chengdu, Hangzhou, Suzhou, Nanjing, Guilin, Chongqing, Guangzhou, with at least 2 routes per city.
- Tour-entry-style sight cards showing route start/end, audio coverage, stop count, distance, and current/start state.
- Hand-drawn-style route maps with numbered stops and "you are here" markers. New national routes have route-specific water, street, bridge, hill, courtyard, or landmark backdrops rather than the generic fallback.
- Per-stop transcript and browser speech playback.
- Real audio asset preference: the player now uses an MP3 file when one exists, then falls back to browser speech for stops/routes that are still script-only.
- Full real MP3 coverage for all 27 routes: every route has a 180-second intro plus per-stop MP3s matching their planned timelines, for 164 assets covering all 137 priority stops, totaling 1351 minutes of audio (about 928 MB) with scheduled silence gaps. The player prefers MP3 everywhere; browser speech remains only as a fallback for missing files.
- External audio asset manifest at `audio-assets/manifest.json`, so future generated files can be discovered by the Web/App without changing the playback UI each time.
- Source-reviewed on-site anchors for all 37 Shanxi priority stops and all 100 Top 10 city starter stops, visible in the stop detail card, included in generated audio segments, and included in script export.
- Audio pacing with dwell and photo gaps, so visitors do not need to pause constantly.
- Live playback status showing current segment, next segment, and whether the current section is a dwell/photo gap.
- Route guidance showing current stop, next stop, route progress, walking instruction, and "arrive at next stop" action.
- Full-route tour mode allowing the user to start continuous route playback from the current stop. It now plays the route intro first, then enters the current stop and keeps route-tour mode active when advancing.
- Route-complete state after a full tour, with covered stop count, audio duration, replay action, and script export action.
- Map point callout showing current standing position, viewing direction, dwell/photo gap count, next target, and walking instruction.
- Script export for a full route.
- Full-library audio production package export in `review=1`, covering all 27 routes with route intros, per-stop timelines, dwell/photo gaps, source anchors, and next-step directions for recording or professional TTS production.
- Route intro scripts for all routes, covering start position, route shape, pacing, and first-stop setup before the main stop-by-stop tour. The player now shows a distinct "route intro playing" state and intro duration.
- Deep links using `city`, `route`, `stop`, and `tab` query parameters.
- Local review mode using `review=1`, with quick acceptance links for the Shanxi Yungang route and a Top 10 Guangzhou route.
- Page-level human acceptance checklist in review mode, with route-specific progress saved locally per city and route.
- Route quality audit summary in review mode, showing audio vs visit coverage, dwell gaps, anchor coverage, route intro, map readiness, and stop chain health for the active route.
- Public HTTPS preview using a Cloudflare Workers deployment at `https://cn-audio-walks.chinaaudioguide.workers.dev/` (previously OpenAI Sites at chatgpt.site, now retired), plus a mainland-reachable GitHub Pages mirror at `https://heatherwww.github.io/cn-audio-walks/` synced by `scripts/sync-github-mirror.mjs`.
- PWA basics in the public preview shell: manifest, iOS home-screen metadata, app icon, and service worker cache for the core shell and route assets.
- Capacitor Android/iOS prototype shells in `public-preview`, both configured to load the public HTTPS Web App for shared-source updates.
- Mobile sync scripts in `public-preview`: `web:sync`, `mobile:prepare`, and `mobile:sync`.
- Audio asset sync now copies `audio-assets` into the public Web preview and both native fallback bundles.
- Mobile fallback assets generated into both native projects, including `index.html`, `app.js`, `styles.css`, manifest, service worker, and icon.
- Reusable smoke QA script covering city selection, route selection, deep links, route intro, map stop rendering, transcript, generated audio segments, pause gaps, next-stop guidance, and script export.
- Reusable screenshot QA script for desktop and 390px phone captures through Edge CDP.
- Main-experience QA report: `qa-main-experience-cn-20260824-v01.md`.
- Phone human acceptance checklist: `qa-mobile-acceptance-cn-20260824-v01.md`.

## User Decisions Captured

- Do Shanxi first, not Hangzhou first.
- The primary hierarchy should be city first, then sight/route, then guided stop.
- Suggested visit time remains visible, but the audio script must be long enough to support that visit time.
- Every meaningful stop needs pauses for looking and taking photos.
- Route maps should reflect real terrain and building layout better, with a hand-drawn map feeling.
- Work order: first finish and verify the main experience and content, then publish a public web version others can access, then do iOS/Android packaging and synchronization.
- Keep this handoff document updated whenever a stage result is reached.

## Current Verification

Latest checks run:

- `node qa-smoke.mjs` after the player/ambient update: passed, including seekable progress bar, click-to-seek chapter marks, rate control, and music toggle assertions.
- In-browser CDP verification of the player (localhost, real Edge): audio asset lookup returns the correct MP3, browser-speech fallback engages under autoplay-restricted synthetic clicks (code path confirmed), speech-mode seek lands on the right segment with correct progress (300s -> 42%, segment 3), rate and music toggles work; trusted-gesture CDP clicks could not be emulated through WebBridge, noted as an automation limit.
- `routeViewBox` computed for all 27 routes: all within canvas bounds, no degenerate boxes; 390px screenshots confirm the cropped map on Yungang and Beijing Axis.
- Full-library neural-TTS regeneration with `--engine=edge` (`zh-CN-YunxiNeural`): all 27 routes passed, 164 files, no undersized files, durations exact against planned timelines, manifest voice field `zh-CN-YunxiNeural` everywhere.
- Worker deploy of the neural-voice bundle: succeeded; `https://cn-audio-walks.chinaaudioguide.workers.dev/` live with version `20260826-player-ambient`.
- GitHub Pages mirror: the legacy branch builder got stuck/errored twice on the 930 MB site, so the mirror was switched to an Actions-based deploy (`.github/workflows/pages.yml`, build_type=workflow, ~79 s per deploy). Verified from the local network: `app.js?v=20260826-player-ambient`, `ambient-loop.mp3` 206, manifest voice `zh-CN-YunxiNeural`.
- `ffprobe` duration checks for all 164 MP3 assets: every file matches its planned timeline; no file under 1 MB; library total is 27 route intros + 137 stop segments, 1351 minutes, 972,892,297 bytes.
- `node qa-smoke.mjs` after the full-library audio update: passed; manifest-driven audio assertions now verify 164 real audio assets across all 27 routes, per-route intro/stop coverage, MP3 existence/size floors, real-audio playback source labels for every stop, and the library production package summary.
- Asset version bump to `20260825-full-library-audio` across `index.html`, `public-preview/app/layout.tsx`, `public-preview/app/page.tsx`, `public-preview/scripts/prepare-capacitor-assets.mjs`, and the service worker cache name; all 27 route manifests are now in the service worker core cache, MP3s remain on runtime caching.
- `node --check public-preview/public/service-worker.js`: passed.
- `node --check app.js`: passed.
- `node --check qa-smoke.mjs`: passed.
- `node --check scripts/export-audio-assets.mjs`: passed.
- `node qa-smoke.mjs`: passed, covering 16 cities, 27 routes, 7 Shanxi routes, 20 Top 10 routes, 137 priority stops, route intro segments, route intro playback before full-route tours, review-mode checklist progress, route quality audit summary, full-library audio production manifest/package export, local checklist persistence, full-route tour mode, and route-complete banner.
- `node scripts/export-audio-assets.mjs --route=<shanxi-route> --stop=all`: passed for `datong-city`, `pingyao`, `jinci`, `wutai`, `yingxian-pagoda`, and `yongle-murals`, extending full-route MP3 coverage from Yungang to all 7 Shanxi priority routes.
- `ffprobe` duration checks for all 44 MP3 assets: every route intro is 180.000000 seconds; stop MP3s match their planned timelines exactly (Yungang 720s, Pingyao/Yongle 600s, Datong/Wutai/Yingxian 540s, Jinci 480s/420s).
- `node qa-smoke.mjs` after the Shanxi full-audio update: passed; audio assertions now load `audio-assets/manifest.json` dynamically and verify 44 real audio assets across 7 routes, per-route intro/stop asset coverage, MP3 existence and size floors, real-audio playback source labels, and full Shanxi route audio coverage.
- `npm run mobile:sync` after the Shanxi full-audio update: passed; public-preview, Android fallback, iOS fallback, and `dist/client` each contain all 44 MP3 files totaling 267,167,172 bytes.
- Asset version bump to `20260825-shanxi-full-audio` across `index.html`, `public-preview/app/layout.tsx`, `public-preview/app/page.tsx`, `public-preview/scripts/prepare-capacitor-assets.mjs`, and the service worker cache name; the 6 new route manifests were added to the service worker core cache while the new MP3s stay on runtime caching to avoid a 250+ MB precache.
- `node qa-screenshot.mjs 1440 1200 qa-screenshots/qa-desktop-shanxi-full-audio.png "...route=pingyao..."`: passed.
- `node qa-screenshot.mjs 390 2300 qa-screenshots/qa-mobile-shanxi-full-audio.png "...route=pingyao..."`: passed, showing the MP3 source status on the Pingyao route player.
- `node scripts/export-audio-assets.mjs --route=yungang --stop=all`: passed, generating the Yungang route intro MP3 and all 5 stop MP3s from the app's time-coded scripts.
- `ffprobe ... audio-assets/yungang/intro.mp3`: 180.000000 seconds.
- `ffprobe ... audio-assets/yungang/stop-01.mp3`: 720.000000 seconds.
- `ffprobe ... audio-assets/yungang/stop-02.mp3`: 720.000000 seconds.
- `ffprobe ... audio-assets/yungang/stop-03-009-013-caves.mp3`: 720.000000 seconds.
- `ffprobe ... audio-assets/yungang/stop-04.mp3`: 720.000000 seconds.
- `ffprobe ... audio-assets/yungang/stop-05.mp3`: 720.000000 seconds.
- Local HTTP checks for `audio-assets/manifest.json`, `audio-assets/yungang/manifest.json`, `audio-assets/yungang/intro.mp3`, and all 5 Yungang stop MP3s: HTTP 200.
- `node --check qa-screenshot.mjs`: passed.
- `node qa-screenshot.mjs 1440 1100 qa-screenshots/qa-desktop-review-checklist.png "...review=1..."`: passed.
- `node qa-screenshot.mjs 390 920 qa-screenshots/qa-mobile-review-checklist.png "...review=1..."`: passed.
- `node qa-screenshot.mjs 1440 1100 qa-screenshots/qa-desktop-route-complete.png "...route=yungang..." "state.routeTourCompleted=true; render();"`: passed.
- `node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-route-complete-tall.png "...route=yungang..." "state.routeTourCompleted=true; render();"`: passed.
- `node qa-screenshot.mjs 1440 1100 qa-screenshots/qa-desktop-route-intro-audio.png "...route=yungang..." "startRouteTour();"`: passed.
- `node qa-screenshot.mjs 390 1200 qa-screenshots/qa-mobile-route-intro-audio.png "...route=yungang..." "startRouteTour();"`: passed.
- `node qa-screenshot.mjs 390 1800 qa-screenshots/qa-mobile-route-intro-audio-tall.png "...route=yungang..." "startRouteTour();"`: passed.
- `node qa-screenshot.mjs 1440 1200 qa-screenshots/qa-desktop-review-audit.png "...review=1..."`: passed.
- `node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-review-audit.png "...review=1..."`: passed.
- `node qa-screenshot.mjs 390 1700 qa-screenshots/qa-mobile-production-export.png "...review=1..."`: passed, showing the full-library production package export control on a phone-width screen.
- `node qa-screenshot.mjs 390 2600 qa-screenshots/qa-mobile-real-audio-asset-tall.png "...route=yungang&stop=2..."`: passed, showing the MP3 source label on a phone-width screen.
- `node qa-screenshot.mjs 390 2300 qa-screenshots/qa-mobile-yungang-full-audio.png "...route=yungang&stop=0..."`: passed, showing MP3 source status at the start of the Yungang route.
- `npm run mobile:sync` after the Yungang full-audio update: passed; public-preview, Android fallback, iOS fallback, and `dist/client` each contain all 6 Yungang MP3 files totaling 45,366,807 bytes.
- Public Sites version 4 deployment after the Yungang full-audio update: succeeded; live URL remains `https://cn-audio-walks.wangrhheather.chatgpt.site/`.
- Public Sites version 3 deployment after the real-audio update: succeeded; live URL remains `https://cn-audio-walks.wangrhheather.chatgpt.site/`.
- Public preview build in `public-preview`: passed.
- Public preview local shell check at `http://localhost:5174/`: HTTP 200 for home, Yungang deep link, manifest, service worker, `app.js`, and `styles.css`.
- Public live URL check at `https://cn-audio-walks.wangrhheather.chatgpt.site/`: HTTP 200.
- Public live Yungang deep-link check at `https://cn-audio-walks.wangrhheather.chatgpt.site/?city=datong&route=yungang&stop=2&tab=script`: HTTP 200.
- Public live manifest, service worker, `app.js`, and `styles.css` checks: HTTP 200.
- `node qa-screenshot.mjs 1440 1200 qa-screenshots/qa-desktop-public-preview.png "http://localhost:5174/?city=datong&route=yungang&stop=2&tab=script..."`: passed.
- `node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-public-preview.png "http://localhost:5174/?city=datong&route=yungang&stop=2&tab=script..."`: passed.
- `node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-public-live.png "https://cn-audio-walks.wangrhheather.chatgpt.site/?city=datong&route=yungang&stop=2&tab=script..."`: passed.
- Later repeated command-line checks against the public domain triggered Cloudflare protection from this automation environment. Sites still reports the site as public and active; use normal browser or phone access for human review rather than repeated scripted hits.
- `npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios`: completed.
- `npx cap add android`: completed.
- `npx cap add ios`: completed.
- `npm run mobile:sync`: passed, including web-source sync, Web build, fallback `index.html` generation, Android sync, and iOS sync.
- `npx cap doctor`: Android passed; iOS blocked only because Xcode is not installed on this Windows machine.
- `android/gradlew.bat :app:assembleDebug`: blocked because `JAVA_HOME` and `java` are not available on this machine.
- Local page check at `http://127.0.0.1:5173/`: HTTP 200.
- Review-mode page check at `http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script`: HTTP 200.
- Content coverage check after tour-entry update: 16 cities, 27 routes, 7 Shanxi routes, and all 10 national cities have at least 2 routes.
- Audio coverage check after tour-entry update: no route has audio minutes shorter than suggested visit minutes.
- Stop pacing check after tour-entry update: every stop has at least 7 segments and at least 2 dwell/photo pause segments.
- Map coverage check after tour-entry update: no route falls back to the generic desktop map backdrop, and no route falls back to generic mobile map context.
- Shanxi content anchor check: all 7 Shanxi routes and all 37 Shanxi stops have source-reviewed on-site anchors; generated audio segments include those anchors.
- Top 10 content anchor check: all 20 Top 10 city routes and all 100 Top 10 starter stops have source-reviewed on-site anchors; generated audio segments include those anchors.
- Live playback state check: renders ready, playing, and dwell/no-pause states.
- Desktop new-content screenshot: `qa-screenshots/qa-desktop-content-27routes.png`.
- Mobile new-content screenshot: `qa-screenshots/qa-mobile-content-27routes.png`.
- Desktop tour-entry and stop-detail screenshot: `qa-screenshots/qa-desktop-tour-entry-callout-v03.png`.
- Mobile tour-entry and stop-detail screenshot: `qa-screenshots/qa-mobile-tour-entry-dsf1-v02.png`.
- Desktop review-mode screenshot: `qa-screenshots/qa-desktop-review-mode.png`.
- Mobile review-mode screenshot: `qa-screenshots/qa-mobile-review-mode.png`.
- Desktop review-checklist screenshot: `qa-screenshots/qa-desktop-review-checklist.png`.
- Mobile review-checklist screenshot: `qa-screenshots/qa-mobile-review-checklist.png`.
- Desktop review-audit screenshot: `qa-screenshots/qa-desktop-review-audit.png`.
- Mobile review-audit screenshot: `qa-screenshots/qa-mobile-review-audit.png`.
- Desktop public-preview local shell screenshot: `qa-screenshots/qa-desktop-public-preview.png`.
- Mobile public-preview local shell screenshot: `qa-screenshots/qa-mobile-public-preview.png`.
- Mobile public live screenshot: `qa-screenshots/qa-mobile-public-live.png`.
- Mobile full-library production export screenshot: `qa-screenshots/qa-mobile-production-export.png`.
- Mobile real-audio asset screenshot: `qa-screenshots/qa-mobile-real-audio-asset-tall.png`.
- Mobile Yungang full-audio screenshot: `qa-screenshots/qa-mobile-yungang-full-audio.png`.
- Desktop route-tour screenshot: `qa-screenshots/qa-desktop-route-tour.png`.
- Mobile route-tour screenshots: `qa-screenshots/qa-mobile-route-tour.png`, `qa-screenshots/qa-mobile-route-tour-tall.png`.
- Desktop route-complete screenshot: `qa-screenshots/qa-desktop-route-complete.png`.
- Mobile route-complete screenshots: `qa-screenshots/qa-mobile-route-complete.png`, `qa-screenshots/qa-mobile-route-complete-tall.png`.
- Desktop route-intro screenshot: `qa-screenshots/qa-desktop-route-intro.png`.
- Mobile route-intro screenshot: `qa-screenshots/qa-mobile-route-intro.png`.
- Desktop route-intro active playback screenshot: `qa-screenshots/qa-desktop-route-intro-audio.png`.
- Mobile route-intro active playback screenshots: `qa-screenshots/qa-mobile-route-intro-audio.png`, `qa-screenshots/qa-mobile-route-intro-audio-tall.png`.
- Desktop Shanxi anchor screenshot: `qa-screenshots/qa-desktop-shanxi-anchors.png`.
- Mobile Shanxi anchor screenshot: `qa-screenshots/qa-mobile-shanxi-anchors.png`.
- Desktop Top 10 anchor screenshot: `qa-screenshots/qa-desktop-top10-anchors.png`.
- Desktop main-experience smoke screenshot: `qa-screenshots/qa-desktop-experience-smoke.png`.
- Mobile main-experience smoke screenshot after selected-route-first fix: `qa-screenshots/qa-mobile-experience-smoke-v02.png`.
- Main-experience acceptance report: `qa-main-experience-cn-20260824-v01.md`.
- Phone human acceptance checklist: `qa-mobile-acceptance-cn-20260824-v01.md`.
- Desktop screenshot: `qa-screenshots/qa-desktop-live-audio-final.png`.
- Mobile route screenshot: `qa-screenshots/qa-mobile-route-guide-final2.png`.
- Mobile live-player screenshot attempt: `qa-screenshots/qa-mobile-live-audio-player-clip.png`.

## Key Files

- `index.html`: app shell, asset version tags.
- `styles.css`: visual system, responsive layout, map/player styling.
- `app.js`: route data, map drawing, transcript generation, speech playback, route guidance, and full-library audio production package export.
- `audio-assets/manifest.json`: external audio asset manifest read by the Web/App, now covering all 7 Shanxi priority routes.
- `audio-assets/<route>/intro.mp3` and `stop-NN.mp3`: real MP3 coverage for `yungang`, `datong-city`, `pingyao`, `jinci`, `wutai`, `yingxian-pagoda`, and `yongle-murals`, with per-route `manifest.json` and transcript `.txt` sidecars (Yungang stop 3 uses `stop-03-009-013-caves.mp3`).
- `scripts/export-audio-assets.mjs`: Windows SAPI + ffmpeg production helper for generating time-coded MP3 assets from the app scripts.
- `README.md`: public-facing local usage summary.
- `README-HANDOFF.md`: this handoff and stage tracker.
- `qa-smoke.mjs`: reusable local smoke QA for the main experience and priority content coverage.
- `qa-main-experience-cn-20260824-v01.md`: reader-facing QA report and human acceptance checklist.
- `qa-mobile-acceptance-cn-20260824-v01.md`: phone-oriented manual acceptance checklist for one Shanxi route and one Top 10 route.
- `public-preview/`: Sites deployable public preview wrapper that syncs the current static app into `public/app.js` and `public/styles.css`.
- `public-preview/public/manifest.webmanifest`: PWA install metadata for the public preview.
- `public-preview/public/service-worker.js`: basic cache for the public preview shell and route assets.
- `public-preview/capacitor.config.ts`: Capacitor shared Web URL and native app identity.
- `public-preview/android/`: Android Capacitor project shell.
- `public-preview/ios/App/`: iOS Capacitor project shell.
- `public-preview/scripts/sync-web-source.mjs`: copies the latest root `app.js` and `styles.css` into the deploy/mobile wrapper.
- `public-preview/scripts/prepare-capacitor-assets.mjs`: creates Capacitor fallback `index.html` after Web build.
- `mobile-prototype-handoff-cn-20260824-v01.md`: phone wrapper and synchronization handoff.

## Known Gaps Before Calling It Done

- The app is now a public web preview, not a production release. It still needs human content and listening acceptance before being treated as ready for real travelers.
- Phone human acceptance has not been marked pass yet. Use `qa-mobile-acceptance-cn-20260824-v01.md` on the public URL before starting native wrapper packaging.
- All 27 routes now have generated MP3 audio, but the voice is Windows SAPI (Huihui), a prototype-grade synthetic voice. Production still needs professional TTS or human recording for every route, using the exported production package as the script.
- Maps are hand-drawn approximations in SVG, not GIS-accurate floor plans.
- Route content is still prototype editorial content. Shanxi and the Top 10 starter routes now have source-reviewed on-site anchors, but the full long-form wording still needs human editorial review before public release.
- No real location trigger yet. Users manually tap stops or "arrive at next stop".
- Public preview has basic PWA metadata and service-worker caching for the core shell, route assets, the full Yungang MP3 route, and all 7 Shanxi route audio manifests. The other 6 Shanxi routes' MP3s are cached at runtime on first play rather than precached; there is no full-library real audio offline package yet. The Shanxi full-audio update is synced locally and into the mobile wrappers but has not been redeployed to the public URL yet.
- Android/iOS wrappers are generated and synced, but installable builds were not produced here. Android needs Java JDK/Android Studio; iOS needs Mac/Xcode and signing.
- Current native wrapper sync uses Capacitor `server.url` pointing to the public Web preview. This is right for fast prototype updates, but production app-store packaging should revisit offline assets and update policy.
- Repeated automated checks against the public URL may trigger Cloudflare protection. Human review should use a normal browser session or phone.
- The `workers.dev` domain is DNS-poisoned on mainland China networks, so the public URL is not directly reachable there; use the GitHub Pages mirror for mainland review. Reaching mainland users on the primary domain requires binding a custom domain (registrar purchase + Cloudflare nameservers + Worker custom domain) or testing over a local network/VPN. The workers.dev account subdomain was renamed to `chinaaudioguide` on 2026-08-25 (via API delete + re-register, since the dashboard rename entry was hard to find).

## Mobile Prototype Research

Sub-agent research status: iOS and Android sidecars completed read-only research. Their conclusions agree on the order below.

Recommendation for this project:

1. Finish and verify the main experience and content first.
2. Publish the web version to a public HTTPS URL for easy sharing and review.
3. Add PWA basics when preparing the public web version: `manifest.webmanifest`, iOS home-screen metadata, and a service worker for route assets.
4. For installed mobile prototypes, keep the web source as the shared content/UI source. Use Capacitor for a dual iOS/Android wrapper, or Android TWA/Bubblewrap if Android-only Play Store delivery is needed.
5. Move to Expo/React Native only if the product needs deeper native behavior, such as background audio, real GPS-triggered playback, native map SDKs, account systems, and app-store distribution polish.

Synchronization principle:

- PWA and Android TWA can naturally load the hosted web app, so content and UI updates mostly ship through the web deploy plus service-worker cache versioning.
- Capacitor can either package the web app into the binary, which requires rebuild/sync for updates, or use an OTA/live-update product for HTML/CSS/JS assets. Native plugin or permission changes still require a new binary.
- Expo/EAS Update can OTA JavaScript and assets after a React Native rewrite, but native runtime changes still require a new build.

### Option A: PWA First

Best for the next shareable prototype.

Pros:

- Fastest path from current code.
- One codebase for desktop, iOS browser, Android browser, and installed home-screen mode.
- Good fit for route scripts, cached maps, and offline HTML/CSS/JS.

Limitations:

- iOS installation is still user-driven through Add to Home Screen, not a smooth automatic install prompt.
- Native background audio and precise location-triggered experiences can be limited compared with native apps.
- App-store presence is not covered by PWA alone.

Useful source notes:

- MDN describes PWAs as using a web app manifest for installability and service workers for offline support.
- Apple documents iOS standalone web app metadata such as `apple-mobile-web-app-capable`.
- web.dev explains service workers as a network layer that can serve cached content even offline.

### Option B: Capacitor Wrapper

Best if we want the current app to become an installable iOS and Android prototype without rewriting the UI.

Pros:

- Designed to run web apps as cross-platform iOS, Android, and PWA apps with HTML/CSS/JS.
- Lets us keep the current static app and progressively add native capabilities.
- Good fit for offline files, local storage, media playback, and later location plugins.

Limitations:

- Requires native project setup, Xcode for iOS builds, Android tooling for Android builds, and app-signing decisions.
- The UI is still web UI inside a native shell unless we intentionally redesign.

Useful source notes:

- Capacitor positions itself as an open-source native runtime for cross-platform iOS, Android, and PWA apps built with web technology.

### Option C: Expo / React Native

Best for a more product-grade mobile app after the interaction model is proven.

Pros:

- Native UI and stronger mobile patterns.
- EAS Build can produce Android and iOS binaries, support internal distribution, and eventually app-store builds.
- Better long-term fit for GPS, background audio, native media controls, downloads, push, and account features.

Limitations:

- Requires rebuilding this prototype into React Native.
- Slower than PWA or Capacitor for the immediate stage.

Useful source notes:

- Expo describes itself as a full-stack React Native framework.
- Expo development builds are recommended when creating an app intended for app stores or custom native configuration.
- EAS Build can build Android and iOS binaries and share internal builds by URL.

### Option D: Android TWA Only

Best only if Android Play Store delivery is needed while keeping the app as a website.

Pros:

- Wraps a PWA into an Android app using Trusted Web Activity.
- Bubblewrap can generate and build a TWA project from a manifest.

Limitations:

- Android-only. It does not solve iOS.
- Requires the website to be useful in browser first and to prove ownership with Digital Asset Links.

Useful source notes:

- Android Developers describe Trusted Web Activity as a way to open PWA content from an Android app, rendered by the user's browser in fullscreen.

## Proposed Next Milestones

### Milestone 1: Main Experience And Content Acceptance

Status: automated QA complete, human listening/editorial acceptance still pending.

- Verify city -> route -> point -> map -> transcript -> audio -> route guidance flow.
- Review the Shanxi priority routes first.
- Verify the 10 national cities have enough starter route choices and no generic map fallback.
- Update this handoff with screenshots and any accepted content caveats.

### Milestone 2: Public Web Preview

Status: complete. Public URL: `https://cn-audio-walks.chinaaudioguide.workers.dev/` (Cloudflare Workers, account subdomain `chinaaudioguide`).

- Add PWA basics: `manifest.webmanifest`, icon placeholders, iOS meta tags, service worker.
- Make route scripts and core assets cache offline.
- Publish a public URL that other people can open.
- Update this handoff with the public URL and verification screenshots.

### Milestone 3: Phone Prototype Package

Status: prototype shells generated and synced. Native installable builds pending local Android/iOS toolchains.

- Choose Capacitor dual wrapper, Android TWA/Bubblewrap, or later Expo rewrite after the public web version is accepted.
- If Capacitor: generate iOS and Android shells around the shared web source.
- Validate on a real phone viewport, not only desktop browser emulation.
- Update this handoff with install/run instructions.

### Milestone 4: Production Audio And Content

Status: full library covered by generated MP3 audio (27 routes, 164 assets, 1351 minutes); professional voice/TTS upgrade and human listening acceptance still pending.

- Replace browser TTS with real audio assets per stop. Done for all 27 routes.
- Review Shanxi scripts against source-backed route facts.
- Add audio file length checks against suggested visit time.
- Update this handoff with source ledger and audio coverage evidence.

## Source Links For Rick Steves Reference

- Rick Steves Audio Europe app overview: https://www.ricksteves.com/watch-read-listen/audio/audio-europe
- Rick Steves Audio Tours list: https://www.ricksteves.com/watch-read-listen/audio/audio-tours
- Apple App Store listing: https://apps.apple.com/us/app/rick-steves-audio-europe/id414357125
- Google Play listing: https://play.google.com/store/apps/details?id=com.ricksteves.audioeurope

## Source Links For Shanxi Content Anchors

- Yungang Grottoes, UNESCO World Heritage Centre: https://whc.unesco.org/en/list/1039/
- Ancient City of Ping Yao, UNESCO World Heritage Centre: https://whc.unesco.org/en/list/812/
- Mount Wutai, UNESCO World Heritage Centre: https://whc.unesco.org/en/list/1279/
- Wooden Structures of Liao Dynasty, UNESCO Tentative List: https://whc.unesco.org/en/tentativelists/5803/
- Jinci Museum feature, People's Daily Overseas Edition: https://paper.people.com.cn/rmrbhwb/html/2024-10/08/content_26083990.htm
- Yongle Palace mural art, Shanxi / China Daily: https://subsites.chinadaily.com.cn/shanxi/2024-10/28/c_1046292.htm
- Yongle Palace exhibition, China Grand Canal Museum: https://www.grandcanalmuseum.cn/TemporaryandSpecialExhibitions/798.html
- Shanhua Temple, China Daily Shanxi: https://shanxi.chinadaily.com.cn/datong/2020-08/27/c_532064.htm
- Datong Nine-Dragon Wall, CGTN: https://news.cgtn.com/news/2020-10-30/Refurbished-site-of-centuries-old-screen-wall-in-north-China-reopens-V0YxR6mU3m/index.html

## Source Links For Top 10 Content Anchors

- Beijing Central Axis, UNESCO World Heritage Centre: https://whc.unesco.org/en/list/1714/
- West Lake Cultural Landscape of Hangzhou, UNESCO World Heritage Centre: https://whc.unesco.org/en/list/1334/
- Classical Gardens of Suzhou, UNESCO World Heritage Centre: https://whc.unesco.org/en/list/813/
- South China Karst, UNESCO World Heritage Centre: https://whc.unesco.org/en/list/1248/
- City Walls of the Ming and Qing Dynasties, UNESCO Tentative List: https://whc.unesco.org/en/tentativelists/5324/
- Qinhuai River feature, China Daily government portal: https://govt.chinadaily.com.cn/s/202004/09/WS5e8f0ceb498ea01b9aea2463/one-day-tour-of-nanjing-recommended.html
- Nanjing city profile, China Daily government portal: https://govt.chinadaily.com.cn/s/202005/13/WS5ebbabfa498ede88abf83adc/nanjing-capital-of-jiangsu-province.html
- Lijiang River Scenic Zone at Guilin, UNESCO Tentative List: https://whc.unesco.org/en/tentativelists/108/

## Source Links For Mobile Research

- Capacitor: https://capacitorjs.com/
- Expo: https://expo.dev/
- Expo development builds: https://docs.expo.dev/develop/development-builds/introduction/
- EAS Build: https://docs.expo.dev/build/introduction/
- Expo EAS Update: https://docs.expo.dev/eas-update/introduction/
- Apple iOS web app configuration: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
- Apple web push for Home Screen web apps: https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers
- MDN Progressive Web Apps: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
- web.dev service workers: https://web.dev/learn/pwa/service-workers
- Android Trusted Web Activity: https://developer.android.com/develop/ui/views/layout/webapps/trusted-web-activities
- Chrome TWA quick start and Bubblewrap: https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
- Capacitor workflow and sync: https://capacitorjs.com/docs/basics/workflow
- Capacitor deploying updates: https://capacitorjs.com/docs/guides/deploying-updates

## Change Log

- 2026-09-14 v39: 云冈 v04/v02 本地集成完成（父代理授权的本地评审候选，非用户验收、非发布）。六站结构（入口山崖/第5窟/第6窟/第9至13窟/第20窟/博物馆）接入 datong.js/app.js/current.json/全局 manifest/小程序 routes+detail；28 章全部用 manifest 实测 startSec/durationSec 与文本 sha256 绑定，2.6/5.2 编号永久退役；UI 显示 46 分钟讲解/6 站，无 51/5 残留。全书 96 线 483 站。qa-smoke 与 9 组回归全绿；26 张无头截图（近似渲染，非微信）+ 浏览器评审页 http://127.0.0.1:8777/temp/qa/route-review-20260914-v03.html（真实音频/章节/文字稿）。95 条其他路线 detail 字节级不变，父基线 97 项复核一致；冻结稿件与音频未动。限制：C18 未直接核实（Getty 死链）、未人工试听、未现场核验、未真机测试。详见 data-expansion/editorial/yungang-handoff-20260914-v02.md 与 yungang-status-20260914-v02.json。
- 2026-09-11 v38: 云冈完整导览已接入不可变音频 `20260910-full-v01`。30 章（开场 1 章 + 五站 29 章）共 3086.232 秒，实际显示约 51 分钟；Web 与小程序共用章节标题、原文、文本 hash 和 ffprobe 实测起始秒数。章节目录独立于折叠文字稿，点击章节按实测位置播放；小程序构建器同时兼容旧 `segments` 与新 `chapters`，对指针、稿件 hash、章节 hash 和缺失资产 fail closed。未发布远程资源，后台近似截图（非微信实机渲染）为 `temp/qa/route-20260911-{375x812,390x844}-{open,collapsed,settings,error}.png` 与 `temp/qa/routes-list-20260911-390x844.png`，预览页 `temp/qa/route-preview-20260911-v01.html`。

- 2026-09-04 v36: Library-wide wording refresh + full audio regeneration. User audit showed the dwell/photo filler pools were the last big source of AI-ish repetition (「你慢慢看，两分钟就好」61 uses, 「大家都不赶时间」79 uses, 「第一次来我也没看出门道」76 uses). Rewrote the generator pools: dwellLines/photoLines/angleLines/lastLookLines now mix stop-specific cues (`${stop.cue}`/`${stop.title}`) into half the variants and dropped the banned mannerisms; ambientLines trimmed and its insertion rate cut (1/3 → 1/5 of stops); openers/lookFirst/mainTell/finalLines expanded 8-10 → 10-14 variants each. Top repeated interstitial fell from 79 uses to ~40 (mathematical floor at this pool size). Full 96-route audio regenerated with edge-tts Yunxi (5 parallel shards). All 482 stops across all 16 cities confirmed to share the same generator/QA pipeline — Shanxi was never the only deep-processed city; the difference was only these filler pools.
- 2026-09-04 v35: Map usability + directory home. Maps are now always centered (viewBox centers on the points bbox at the element's 960:680 aspect — no more off-center routes or letterboxing) and movable (wheel zoom, double-click toggle, drag-to-pan once zoomed, 复位 button; mini program canvas got pinch zoom + pan-when-zoomed + reset). Label collisions: stop labels try right/left/above/below with rect-vs-marker collision tests and skip rather than overlap, the 你在这里 pill tries above/below/left then hides, and all map labels got a paper-color halo so they stay readable over route lines. Home directory regrouped by province (山西 6 城 first, then 北京/上海/陕西/四川/浙江/江苏/广西/重庆/广东) with a top search box that matches cities and route/stop names on both web and mini program. All 16 city-intro MP3s generated (previously only the 6 Shanxi ones existed, so the mini program's city-intro card errored on every other city — that was the source of the「城市开场加载失败」toast). Mini program 0.1.6. Version tag `20260904-map-directory`.
- 2026-09-03 v34: Rebrand to 「山河听路」 everywhere (UI, manifest, capacitor, mini program, docs); version tag `20260903-real-layout`. Real-geography maps: `scripts/fetch-geo-layout.mjs` geocodes stops (nominatim-first after wiki IP-rate-limited, name-match + route-level trust filtering against same-name-elsewhere pollution) and pulls OSM water/road/rail/green per route into `data/route-layout.json` — 29 routes got full per-stop real coordinates (stops re-projected north-up with light collision relaxation) and 67 more got site-anchored real backdrops (`anchorOnly`, features fitted to the authored stop positions; 大同城墙/太原古县城 via manually verified anchors after nominatim/wiki missed them) — 96/96 total. Backdrop renders in the same hand-drawn language (wobble filter kept) on web SVG and mini program canvas; random seeded trees are gone whenever real layout exists. Per-stop photos: `scripts/fetch-stop-images.mjs` pulled Wikimedia photos for 477/482 stops (stop>route>city match levels, webp, `data/stop-images.json`), shown under the stop title on web and mini program; 张壁古堡's 5 stops stay photo-less on purpose — Wikimedia has no 张壁古堡 coverage at all and a wrong-city fallback is worse than none. Map fixes from user testing: compass now anchors to the viewBox corner instead of a fixed canvas point (no more clipped N), viewBox minY unclamped so real-layout points at the canvas top keep full circles, stop labels sit beside their circles. Mini program fixes: canvas CSS height bound to the bitmap's logical height (circles are round again), intro point moved perpendicular off stop 1, 「跳过开场，直接去第 1 站」button on the intro sheet, city-intro audio paused on navigate-to-route (no more overlapping narration), and CDN multi-host fallback (cdn/fastly/testingcf.jsdelivr.net rotation on audio/detail failures — all three hosts must be whitelisted in request + downloadFile) after trial users on some ISPs couldn't reach cdn.jsdelivr.net. City intros rewritten to 460-570 chars (~2 minutes, more concrete names/events) and the 6 Shanxi city MP3s regenerated. Mini program 0.1.5 uploaded.
- 2026-09-02 v33: Continuous-flow audio model and city-level content. Stop timelines are now computed from measured speech length (Yunxi ≈4 chars/s): segments play back-to-back with ~1.8s gaps, the only scheduled silence is the two dwell pauses (2+2 minutes, capped at 4 minutes per stop); planned durations are derived from text instead of fixed per-route minutes, and the audio-coverage rule moved from audio>=visit to audio>=0.5×visit (narration+dwell, the rest is walking). Route intros lost their pauses too (3 flowing segments, three hash-rotated opening variants, longer copy). Intro map point moved perpendicular to stop 1 so it never overlaps it.「直接进入第 1 站」skip button added to the intro sheet; pause/resume on the intro point;「我不说话/我把声音关了」narrator self-announcements removed from the dwell pool. Each city now has a written intro (16 narratives, history + character + bridge into routes) with a play card on the city page — MP3s generated for the 6 Shanxi cities first (others fall back to speech), and mini program routes pages show the same city-intro card. Background music upgraded from one shared bed to 6 Kevin MacLeod tracks (CC-BY 4.0) rotated per city. Mini program route page plays the city-matched ambient track. Template coverage held at ~10% via the n-gram CI.
- 2026-09-01 v32: Second de-templating round driven by `linguistic-study/REPORT.md` (three-corpus quantitative study: our 346k-char library vs 28 human travel writers). Fixed the intro-sheet bugs the user hit: re-tapping the intro point no longer restarts playback (pause/resume supported), the intro sheet gained the seekable progress bar + rate chips + music toggle, the duplicate static timeline chips were removed (one timeline indicator per context), a「直接进入第 1 站」skip button was added, and the intro-mode status bug (stop timeline shown during intro playback) was fixed. Narration timeline switched to continuous flow (segments ~1 minute apart; dwell capped at 2×2 minutes, measured max 4 minutes per stop). Route intro compressed to 2 minutes with three hash-rotated opening variants. Generator gained question lines, narrator-persona lines, connective-rich phrasing, and the「听故事」chapter was renamed「往事」. A second sweep cut mechanical em-dashes 638→217, colon label-hangers −56, 「才是」54→2, 「故事」43→8, and stance labels to 0. New CI check `scripts/check-template-coverage.mjs`: template coverage 26.47% → 10.19% (human baseline 0%). Style guide gained v3 quota-based rules (R8 反转每线最多两处, R17-R20). Full-library audio regenerated with the final text; both hosts redeployed; versions bumped.
- 2026-08-31 v31: De-templating pass driven by `ai-tone-linguistic-analysis-20260831.md` (a linguistic audit of all 482 transcripts). The narration generator now rotates large phrase pools per stop hash (8 variants each for dwell/photo/tell/final lines;「好了，出发」dropped from 482 identical uses to ~62), varies mid-route structure per stop hash (one optional chapter dropped at random per stop), and occasionally inserts zero-info presence lines (weather, tired feet, queues). A sweep subagent rewrote 88「不是…而是…」constructions, 5 empty comparisons, and 13 staged closers across the data files. Dwell windows compressed to ≤4 minutes per stop (measured max). The ambient bed switched to Kevin MacLeod's "Healing" (CC-BY 4.0, attribution in README). Route maps rebuilt in a hand-drawn park-map style: feTurbulence wobble filter, paper-tone sky, crenellated walls, gate towers, halls, pagodas, bridges, stupas, museum and courtyard motifs chosen per route by keyword, seeded trees, and a fixed single-column desktop guide bar. Style guide extended with anti-templating rules R11-R16. Full-library audio regenerated with the final text (578 production MP3s, zero failures), both hosts redeployed, mirror Pages via Actions with MP3s excluded from the artifact.
- 2026-08-28 v30: Story-driven content rewrite. A research subagent produced `data-expansion/STYLE-GUIDE.md` (drawing on the 此地无可替代/看理想 travel podcast, 梁思成/林徽因, 王南, 陈从周, 宿白, and Rick Steves), then a 16-agent swarm rewrote every stop's script (140-220 chars, action-first openings, one counterintuitive hook per stop, blacklisted abstract words) and notes (2-3 per stop) across all 96 routes, with WebSearch fact-checking and「传为/一说」hedging for legends. Full-library audio regenerated with Yunxi + loudnorm: 578 production MP3s, about 3.5 GB, all ffprobe-verified, zero failures. The mirror pushes MP3s to the repo for jsDelivr while the Pages artifact excludes them (Actions staging step), and `miniprogram-data/` per-route detail JSONs ship through the same channel.
- 2026-08-27 v29: Content expansion and listening-comfort round. Every city now has 6 cultural-heritage routes (96 routes, 482 stops total; 16 parallel research subagents authored `data-expansion/<city>.js` with WebSearch-verified facts, per-stop anchors, and 2+ extra notes per stop; existing stops got thicker scripts and notes too). `scripts/merge-expansion.mjs` inlines the expansion files into app.js markers; `scripts/validate-expansion.mjs` gates structure. The narration generator now uses 10 varied openers and 10 chapters per stop (到站/先看/慢慢看/讲给你听/看细节/拍两张/听故事/换个角度/记住这个/下一站) driven by stop notes and anchors. Audio pipeline gained loudness normalization (loudnorm) after the「人声不够大」feedback; the ambient bed was resynthesized as a warm pad-only loop after the first version was called creepy. The next-stop action moved from the guide bar to the bottom of the stop sheet, and the sheet now shows the stop summary without expanding the transcript. Added a WeChat mini program scaffold (`miniprogram/`, native rewrite: city/route/canvas-map pages, InnerAudioContext playback with seek/rate/ambient) fed by `scripts/build-miniprogram-data.mjs`. Terrain-parameterized map backdrops and mobile map contexts cover all new routes. Bumped versions to `20260826-library96`.
- 2026-08-26 v28: Player and listening-comfort overhaul from user feedback. Progress bar is click-to-seek, chapter rhythm dots and transcript time marks jump to their offset (and start playback there when idle), and the player gained 0.75x-1.5x rate chips. Added a shared generated ambient bed (`audio-assets/ambient-loop.mp3`, `scripts/make-ambient-loop.mjs`) that plays under narration so dwell/photo gaps no longer feel like playback stopped, with a player toggle. Route maps now compute their viewBox from stop coordinates, cropping the large empty area below routes. Voice production moved from Windows SAPI to neural TTS (edge-tts `zh-CN-YunxiNeural`, selected after a two-voice listening sample), with `scripts/export-audio-assets.mjs --engine=edge` keeping the same timeline assembly; full library regenerated. Verified player flows in a real browser via CDP (asset lookup, speech fallback, seek offsets, rate, music toggle) and bumped versions to `20260826-player-ambient`.
- 2026-08-25 v27: Mobile UX and narration-voice overhaul from user feedback. Mobile route view now renders the real SVG route map (positions and bearings intact, horizontal scroll) instead of the flat stop strip; fixed the `.map-stage` grid blowout that clipped the hint/guide/sheet on phones; unified mobile centering, font sizes, and line heights; rebuilt the route guide bar as a tidy single-column card. Map points now play their stop directly on tap (plus auto-scroll to the stop sheet), and the intro point plays the route intro. Rewrote `buildStopAudioSegments` in a Rick Steves style — varied natural openers, no robotic「站位提示/拍照空档」template — and removed spoken timecodes/labels from browser speech and MP3 production, so the audio reads as plain narration. Regenerating all 164 MP3s with the natural script. Bumped versions to `20260825-map-first-voice`.
- 2026-08-25 v26: Rebuilt the UI as a progressive, map-first experience per user feedback. Navigation is now three levels — home city grid -> city route list -> route map view — instead of every layer stacked on one page. The route view is map-centric: numbered map points play their stop, a dedicated「起」intro point on the map (and in the mobile sketch) plays the route intro, and transcripts stay collapsed behind a「查看文字稿」toggle so every audio segment is reachable from the map. Removed the chapters/map tabs and the old sidebar+workspace layout, added `state.view`/`introSelected` navigation, updated qa-smoke/qa-screenshot to the new contract, bumped versions to `20260825-progressive-ui`, and redeployed both hosts.
- 2026-08-25 v25: Generated full-route MP3 coverage for all 20 Top 10 city routes, completing real audio for the whole library: 164 assets (27 route intros + 137 stop segments), 1351 minutes, about 928 MB, all ffprobe-verified against planned timelines. Bumped asset versions to `20260825-full-library-audio`, added all 27 route manifests to the service worker core cache (MP3s stay on runtime caching), reran manifest-driven qa-smoke, synced public/mobile shells, redeployed the Worker, and republished the GitHub Pages mirror. Rewrote `README.md` as the project readme, moved QA screenshots into `qa-screenshots/`, cleaned throwaway Edge CDP profiles, and pushed the source project to GitHub.
- 2026-08-25 v24: Renamed the workers.dev account subdomain from `wangrhheather` to `chinaaudioguide` via API (delete + re-register, after the dashboard rename entry could not be located), moving the primary public URL to `https://cn-audio-walks.chinaaudioguide.workers.dev/`; updated `app.js` `publicPreviewUrl`, Capacitor `server.url`, and all docs, then resynced mobile wrappers, redeployed the Worker, and republished the GitHub Pages mirror.
- 2026-08-25 v23: Added a mainland-reachable GitHub Pages mirror at `https://heatherwww.github.io/cn-audio-walks/` (repo `Heatherwww/cn-audio-walks`, static copy of `index.html`/`app.js`/`styles.css`/`audio-assets` under `.gh-pages-mirror/`), verified from the local network: home, deep links, versioned app assets, audio manifests, and MP3 range requests all return 200/206. Added `scripts/sync-github-mirror.mjs` for one-command mirror updates and documented the mirror in README/acceptance docs.
- 2026-08-25 v22: Migrated public hosting from OpenAI Sites (chatgpt.site, retired) to self-hosted Cloudflare Workers. Registered the `wangrhheather` workers.dev subdomain via API, added root `wrangler.jsonc`, rewrote `vite.config.ts` to the canonical vinext + cloudflare plugin shape, removed `@openai/sites-vite-plugin` and `.openai/`, deployed Worker `cn-audio-walks` with all 111 static assets (44 MP3s included), verified HTTP 200 from an external vantage point, updated `publicPreviewUrl` in `app.js`, the Capacitor `server.url` (now `dev.workers.wangrhheather.cnaudiowalks` / workers.dev URL), and every doc URL. Added `npm run deploy` for one-command redeploys. Recorded that workers.dev is DNS-poisoned on mainland networks (custom domain needed for mainland reach) and that the rename to `chinaaudioguide` is pending.
- 2026-08-25 v21: Generated full-route MP3 coverage for the remaining 6 Shanxi priority routes (`datong-city`, `pingyao`, `jinci`, `wutai`, `yingxian-pagoda`, `yongle-murals`), reaching 44 real audio assets across all 7 Shanxi routes totaling 338 minutes and 267,167,172 bytes; made qa-smoke audio assertions manifest-driven instead of Yungang-hardcoded, bumped asset versions to `20260825-shanxi-full-audio`, added the new route manifests to the service worker core cache, synced the expanded audio bundle into public/mobile shells, and saved Pingyao MP3-source screenshots. Public Sites redeploy still pending.
- 2026-08-24 v20: Generated full Yungang-route MP3 coverage with `--stop=all`, covering the 180-second route intro plus five 720-second stops, updated manifests/tests/docs/screenshots, synced the expanded audio bundle into public/mobile shells, and redeployed public Sites version 4.
- 2026-08-24 v19: Added real MP3 audio asset support with browser-speech fallback, generated the first Yungang MP3 samples from time-coded scripts, added `audio-assets/manifest.json`, copied audio assets through public/mobile sync, extended smoke/audio/HTTP/screenshot QA, redeployed public Sites version 3, and recorded the full-library audio production gap.
- 2026-08-24 v18: Added the full-library audio production manifest and text package export in `review=1`, covering all 27 route scripts with route intros, dwell/photo gaps, source anchors, and next-step directions; extended smoke QA, saved the phone-width production-export screenshot, synced the public/mobile wrapper assets, and redeployed public Sites version 2.
- 2026-08-24 v17: Added Capacitor mobile wrapper prototypes for Android and iOS, configured shared Web URL sync, added web-source and fallback-asset sync scripts, verified Android platform health, recorded iOS/Xcode and Android/JAVA_HOME build boundaries, added the mobile prototype handoff, and noted public-domain automated-check throttling.
- 2026-08-24 v16: Published the public HTTPS web preview through Sites, added a deployable `public-preview` wrapper with PWA basics and service-worker caching, verified public URL/resources/deep link, and saved public preview screenshots.
- 2026-08-24 v15: Added in-app route quality audit summary for review mode, exposing machine-checkable audio, dwell, anchor, intro, map, and stop-chain readiness, with desktop and mobile screenshot evidence.
- 2026-08-24 v14: Connected full-route tour start to the route intro audio state, added intro duration/status UI, verified desktop and 390px mobile route-intro playback screenshots, and extended smoke QA for intro-first route tours.
- 2026-08-24 v13: Added generated route intro scripts for every route, rendered a "start before walking" intro card, included route intros in exported scripts, and extended smoke QA to cover route intro coverage.
- 2026-08-24 v12: Added route-complete state after full-route tours, with stop/audio summary, replay and export actions, smoke QA coverage, and desktop/mobile completion screenshots.
- 2026-08-24 v11: Added full-route tour mode with start/stop controls, continuous next-stop behavior, route-tour status copy, desktop/mobile visual QA screenshots, and smoke QA coverage.
- 2026-08-24 v10: Added an in-page human acceptance checklist inside `review=1`, with 8 route-level checks, local per-route progress, route-specific duration wording, and smoke QA coverage for checklist visibility, progress updates, and local persistence.
- 2026-08-24 v09: Added local `review=1` acceptance mode with two quick walk-through links, added `qa-screenshot.mjs` for Edge CDP desktop and 390px phone captures, saved review-mode screenshots, and extended smoke QA to ensure the review strip is hidden in normal mode.
- 2026-08-24 v08: Created `qa-mobile-acceptance-cn-20260824-v01.md` with phone-oriented pass criteria, Shanxi Yungang walk-through, Top 10 Guangzhou walk-through, and explicit release gate before public preview.
- 2026-08-24 v07: Created `qa-main-experience-cn-20260824-v01.md`, recording main-experience QA pass status, evidence, remaining human checks, and recommendation to wait for user acceptance before publishing.
- 2026-08-24 v06: Added reusable main-experience smoke QA, verified city -> route -> stop -> transcript/audio -> pauses -> next guidance -> export behavior, fixed mobile/deep-link sight picker so the selected route appears first, saved desktop/mobile smoke screenshots, and updated local validation commands.
- 2026-08-24 v05: Added source-reviewed starter anchors for all 20 Top 10 city routes and all 100 Top 10 city stops, wired them into the same audio/detail/export path, updated source ledger, and reran syntax/content/audio/map/anchor coverage checks.
- 2026-08-24 v04: Added source-reviewed on-site anchors for all 37 Shanxi priority stops, wired anchors into audio segments, stop detail cards, map facts, and script export, saved desktop/mobile anchor screenshots, and reran syntax/content/audio/map/anchor coverage checks.
- 2026-08-24 v03: Moved the working project to Documents, strengthened sight cards into tour-entry cards, added clearer standing/viewing/walking guidance in the map-adjacent stop detail card, fixed 390px mobile clipping, saved desktop/mobile QA screenshots, and reran syntax/content/audio/map coverage checks.
- 2026-08-24 v02: Updated stage result to 16 cities and 27 routes, recorded the new 10-city second-route expansion, added map fallback verification, and incorporated iOS/Android sidecar research with the agreed work order.
- 2026-08-24 v01: Created handoff document with current prototype status, verification evidence, known gaps, and mobile prototype research.
- 2026-09-08 v37: Mini program runtime QA pass. Route detail loading now has bounded CDN retries, explicit error/retry UI, and audio failure protection; paused seek and chapter jumps wait for the selected audio source to be ready. Route and stop voice durations are derived from the manifest, including the Yungang intro and readable `m:ss` chapter labels. Local Yungang detail JSON reflects the editorial revision; final end-to-end acceptance remains blocked until matching revised MP3 outputs are available.
