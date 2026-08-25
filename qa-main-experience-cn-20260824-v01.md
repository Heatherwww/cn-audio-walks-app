# 中国耳游主体验验收报告

Date: 2026-08-24

Last updated: 2026-08-25

## Verdict

Status: QA pass, public preview deployed, full-library production script package available, full Yungang MP3 route generated, pending remaining-route audio production plus human listening and editorial acceptance.

The prototype now satisfies the requested main experience at prototype level: city first, route/sight second, map stop selection, transcript, generated speech playback, dwell/photo gaps, and next-stop route guidance. Shanxi remains the first-priority content area, and the Top 10 China starter cities have enough route and anchor coverage for review.

The public HTTPS preview is live for review: `https://cn-audio-walks.chinaaudioguide.workers.dev/`. This does not mean production release is approved yet. The next gate is human acceptance of listening pace and editorial tone.

## Scope Checked

- City selection: 16 cities available.
- Shanxi priority: 6 Shanxi destinations, 7 Shanxi routes.
- Top 10 starter cities: Beijing, Shanghai, Xi'an, Chengdu, Hangzhou, Suzhou, Nanjing, Guilin, Chongqing, Guangzhou.
- Route coverage: 27 total routes.
- Priority content coverage: 137 priority stops.
- Route hierarchy: city -> sight/route -> map stop -> transcript/audio.
- Route intro: every route has a short pre-walk intro covering start position, route shape, pacing, and first-stop setup. Full-route playback starts with this intro before entering the current stop.
- Audio rhythm: every stop has generated audio segments, dwell pauses, photo gaps, and next-step guidance.
- Full-route tour: a route can start continuous playback from the current stop, first play the route intro, keep route-tour mode active when advancing, and show a route-complete state after the tour.
- Map coverage: route-specific desktop and mobile map context, with no generic fallback in the checked set.
- Source anchors: Shanxi 37 stops and Top 10 starter 100 stops have source-reviewed on-site anchors.
- Review mode: `review=1` shows the release-gate walk-through strip, an 8-item in-page human acceptance checklist, and a route quality audit summary, while default mode stays clean.
- Production handoff: `review=1` can export one full-library audio production package covering all route intros, stop timelines, dwell/photo gaps, source anchors, and next-step directions.
- Real audio chain: Yungang route intro and all 5 Yungang stops now have MP3 assets, while the rest of the library falls back to browser speech until real files are produced.
- Public preview: Sites deployment, PWA manifest, iOS home-screen metadata, service worker, app icon, and public deep links.

## Evidence

Commands run:

```powershell
node --check app.js
node --check qa-smoke.mjs
node --check scripts/export-audio-assets.mjs
node qa-smoke.mjs
node scripts/export-audio-assets.mjs --route=yungang --stop=all
node --check qa-screenshot.mjs
node qa-screenshot.mjs 1440 1100 qa-screenshots/qa-desktop-review-checklist.png "http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script"
node qa-screenshot.mjs 390 920 qa-screenshots/qa-mobile-review-checklist.png "http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script"
node qa-screenshot.mjs 1440 1100 qa-screenshots/qa-desktop-route-complete.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=4&tab=script" "state.routeTourCompleted=true; render();"
node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-route-complete-tall.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=4&tab=script" "state.routeTourCompleted=true; render();"
node qa-screenshot.mjs 1440 1100 qa-screenshots/qa-desktop-route-intro.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=0&tab=script"
node qa-screenshot.mjs 390 1200 qa-screenshots/qa-mobile-route-intro.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=0&tab=script"
node qa-screenshot.mjs 1440 1100 qa-screenshots/qa-desktop-route-intro-audio.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=0&tab=script" "startRouteTour();"
node qa-screenshot.mjs 390 1200 qa-screenshots/qa-mobile-route-intro-audio.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=0&tab=script" "startRouteTour();"
node qa-screenshot.mjs 390 1800 qa-screenshots/qa-mobile-route-intro-audio-tall.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=0&tab=script" "startRouteTour();"
node qa-screenshot.mjs 1440 1200 qa-screenshots/qa-desktop-review-audit.png "http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script"
node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-review-audit.png "http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script"
node qa-screenshot.mjs 390 1700 qa-screenshots/qa-mobile-production-export.png "http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script&v=production-export-mobile"
node qa-screenshot.mjs 390 2600 qa-screenshots/qa-mobile-real-audio-asset-tall.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=2&tab=script&v=real-audio-asset"
node qa-screenshot.mjs 390 2300 qa-screenshots/qa-mobile-yungang-full-audio.png "http://127.0.0.1:5173/?city=datong&route=yungang&stop=0&tab=script&v=yungang-full-audio"
node qa-screenshot.mjs 1440 1200 qa-screenshots/qa-desktop-public-preview.png "http://localhost:5174/?city=datong&route=yungang&stop=2&tab=script"
node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-public-preview.png "http://localhost:5174/?city=datong&route=yungang&stop=2&tab=script"
node qa-screenshot.mjs 390 1500 qa-screenshots/qa-mobile-public-live.png "https://cn-audio-walks.chinaaudioguide.workers.dev/?city=datong&route=yungang&stop=2&tab=script"
```

Smoke QA result:

```json
{
  "ok": true,
  "cities": 16,
  "routes": 27,
  "shanxiRoutes": 7,
  "topRoutes": 20,
  "priorityStops": 137
}
```

Local browser check:

```text
http://127.0.0.1:5173/?city=guangzhou&route=guangzhou-yuexiu&stop=4&tab=map
HTTP 200

http://127.0.0.1:5173/?review=1&city=datong&route=yungang&stop=2&tab=script
HTTP 200

http://127.0.0.1:5173/audio-assets/manifest.json
HTTP 200

http://127.0.0.1:5173/audio-assets/yungang/intro.mp3
HTTP 200

http://127.0.0.1:5173/audio-assets/yungang/stop-01.mp3
HTTP 200

http://127.0.0.1:5173/audio-assets/yungang/stop-02.mp3
HTTP 200

http://127.0.0.1:5173/audio-assets/yungang/stop-03-009-013-caves.mp3
HTTP 200

http://127.0.0.1:5173/audio-assets/yungang/stop-04.mp3
HTTP 200

http://127.0.0.1:5173/audio-assets/yungang/stop-05.mp3
HTTP 200

https://cn-audio-walks.chinaaudioguide.workers.dev/
HTTP 200

https://cn-audio-walks.chinaaudioguide.workers.dev/?city=datong&route=yungang&stop=2&tab=script
HTTP 200
```

Screenshots:

- `qa-screenshots/qa-desktop-experience-smoke.png`
- `qa-screenshots/qa-mobile-experience-smoke-v02.png`
- `qa-screenshots/qa-desktop-shanxi-anchors.png`
- `qa-screenshots/qa-mobile-shanxi-anchors.png`
- `qa-screenshots/qa-desktop-top10-anchors.png`
- `qa-screenshots/qa-desktop-review-mode.png`
- `qa-screenshots/qa-mobile-review-mode.png`
- `qa-screenshots/qa-desktop-review-checklist.png`
- `qa-screenshots/qa-mobile-review-checklist.png`
- `qa-screenshots/qa-desktop-review-audit.png`
- `qa-screenshots/qa-mobile-review-audit.png`
- `qa-screenshots/qa-mobile-production-export.png`
- `qa-screenshots/qa-mobile-real-audio-asset-tall.png`
- `qa-screenshots/qa-mobile-yungang-full-audio.png`
- `qa-screenshots/qa-desktop-public-preview.png`
- `qa-screenshots/qa-mobile-public-preview.png`
- `qa-screenshots/qa-mobile-public-live.png`
- `qa-screenshots/qa-desktop-route-tour.png`
- `qa-screenshots/qa-mobile-route-tour.png`
- `qa-screenshots/qa-mobile-route-tour-tall.png`
- `qa-screenshots/qa-desktop-route-complete.png`
- `qa-screenshots/qa-mobile-route-complete.png`
- `qa-screenshots/qa-mobile-route-complete-tall.png`
- `qa-screenshots/qa-desktop-route-intro.png`
- `qa-screenshots/qa-mobile-route-intro.png`
- `qa-screenshots/qa-desktop-route-intro-audio.png`
- `qa-screenshots/qa-mobile-route-intro-audio.png`
- `qa-screenshots/qa-mobile-route-intro-audio-tall.png`

## What Passed

- City-first hierarchy is visible and functional.
- Selecting a city resets to that city's first route and first stop.
- Selecting a route resets to the first stop.
- Deep links can open a specific city, route, stop, and tab.
- On mobile, a deep-linked selected route now appears first in the sight picker.
- Map stops render as clickable numbered points.
- Stop detail card shows current standing position, viewing direction, audio length, dwell/photo gap count, next stop, walking instruction, source anchor, transcript summary, play button, and next action.
- Right-side or lower player shows transcript, playback status, current segment, next segment, and rhythm chips.
- Script export includes route metadata, stop location, viewing cue, source anchor, time-coded segments, dwell/photo gaps, and next-step directions.
- Script export now includes the route intro before stop-by-stop audio.
- Route guide now has a full-route playback action. Smoke QA verifies that it starts with route intro playback, displays intro status and duration, and keeps route-tour mode active after entering the next stop.
- Completed route tours show covered stop count, audio duration, replay action, and script export action.
- Local review mode opens a compact acceptance strip with Yungang and Guangzhou quick checks, plus the phone acceptance checklist path.
- Review checklist progress updates in-page, is stored locally per city and route, and reloads from local storage in smoke QA.
- Review mode now exposes route quality metrics in-page: audio vs visit duration, dwell gaps, anchor coverage, route intro, map readiness, and stop-chain readiness.
- Review mode now exports a full-library production package, so the 27 route scripts can be handed to recording or professional TTS as one bundled draft.
- Yungang route intro and all 5 stops now have real MP3 assets; the player shows "真实音频样例" and falls back to browser speech where no MP3 exists.
- `audio-assets/manifest.json` allows later audio files to be discovered by the Web/App playback layer.
- Public preview is live and is being updated after the full-Yungang-audio asset expansion; the shared URL remains `https://cn-audio-walks.chinaaudioguide.workers.dev/`.

## Remaining Human Checks

- Listen to one full Shanxi route on a phone speaker and confirm the pacing feels like an audio tour rather than a reading exercise.
- Walk through one large route, ideally Yungang, and confirm the dwell/photo gaps feel long enough.
- Review wording tone: make sure it sounds like a calm, intelligent field guide, not museum wall text.
- Confirm maps are acceptable as hand-drawn orientation maps, not intended as GIS-accurate maps.
- Decide whether the current generated MP3 voice and pacing are acceptable for public review, or whether public review should wait for recorded/professional audio.
- Use the exported full-library package to create real audio files for the remaining 26 routes and check the final file durations against the suggested visit times.
- Listen to the full Yungang MP3 route on a phone and decide whether this voice/timing style is acceptable before generating the remaining route audio.

## Release Recommendation

Public preview has been published for sharing and review.

Recommended next step: user acceptance review on a phone using the public URL. If accepted, move to native wrapper packaging and shared web-source synchronization.

## Change Log

- 2026-08-25 v12: Added full Yungang-route MP3 evidence, including route-wide generation command, six audio-file HTTP checks, first-stop mobile screenshot evidence, and the remaining 26-route audio production gate.
- 2026-08-24 v11: Added real MP3 sample evidence for Yungang route intro and stop 3, external audio manifest loading, HTTP asset checks, mobile screenshot evidence, public redeployment, and the remaining full-library audio-production gate.
- 2026-08-24 v10: Added full-library audio production package evidence, including smoke QA coverage, the phone-width production-export screenshot, public/mobile wrapper sync, and public redeployment.
- 2026-08-24 v09: Added public preview deployment evidence, including public URL checks, PWA resource checks, and public-live mobile screenshot.
- 2026-08-24 v08: Added review-mode route audit evidence, including in-app route quality metrics and desktop/mobile screenshots.
- 2026-08-24 v07: Added route-intro playback evidence, including intro-first full-route tour behavior, active intro player status, and desktop/mobile screenshots.
- 2026-08-24 v06: Added route intro evidence, including rendered intro card, exported route intro script, and smoke QA route intro coverage.
- 2026-08-24 v05: Added route-complete state evidence, including replay/export actions, smoke QA coverage, and desktop/mobile completion screenshots.
- 2026-08-24 v04: Added full-route tour mode evidence, including continuous next-stop behavior in smoke QA and desktop/mobile route-tour screenshots.
- 2026-08-24 v03: Added in-page human acceptance checklist evidence for `review=1`, including 8 route-level checks, local progress, and smoke QA coverage for persisted progress reload.
- 2026-08-24 v02: Added local review mode evidence, Edge CDP screenshot QA commands, desktop and 390px phone screenshots, and the default-mode cleanliness check.
- 2026-08-24 v01: Created main-experience QA report after smoke QA, browser HTTP check, desktop screenshot, mobile screenshot, and selected-route-first mobile fix.
