# 中国耳游手机端原型交接

Date: 2026-08-24

Last updated: 2026-08-25

## 当前结论

已在 `public-preview` 里生成 Capacitor 双端原型壳：

- Android 工程：`public-preview/android`
- iOS 工程：`public-preview/ios/App`
- 共享 Web 源：`https://cn-audio-walks.chinaaudioguide.workers.dev`
- App ID：`dev.workers.wangrhheather.cnaudiowalks`
- App 名称：`中国耳游`

当前同步策略是 prototype sync mode：iOS 和 Android 壳默认加载公开 HTTPS Web App。网页发布更新后，手机壳会自然看到同一版内容。`dist/client` 仍保留本地备用资源，并由 `mobile:sync` 刷新。

最新 Web 体验已在 `review=1` 里加入「导出全库制作包」入口。因为双端壳加载同一个公开 Web App，网页发布后 Android/iOS 原型也会看到同一个制作包入口；本地备用资源则通过 `npm run mobile:sync` 跟随刷新。

最新音频链路已支持真实 MP3 资产优先播放，并通过 `audio-assets/manifest.json` 发现可用文件。山西 7 条优先路线（云冈、大同古城、平遥、晋祠、五台山、应县木塔、永乐宫）已全部覆盖路线开场和每站 MP3，共 44 个音频资产、338 分钟；没有 MP3 的其余 20 条全国路线仍回退到浏览器语音。注意：山西整线音频已同步进双端备用资源，但尚未重新部署公开 Web。

## 同步机制

在 `public-preview` 目录运行：

```powershell
npm run mobile:sync
```

这个命令会：

1. 从项目根目录同步最新 `app.js` 和 `styles.css` 到 `public-preview/public`。
2. 同步 `audio-assets` 到 `public-preview/public`。
3. 重新构建公开 Web 壳。
4. 生成 Capacitor 本地备用 `index.html`。
5. 同步 Android 和 iOS 原生工程配置与备用 Web 资源。

手机壳当前的主加载地址在 `public-preview/capacitor.config.ts`：

```text
https://cn-audio-walks.chinaaudioguide.workers.dev
```

因此，内容和 UI 的主更新路径仍是 Web 发布。只有改 App ID、权限、原生插件、启动图标、打包模式时，才需要重新同步并重新打包手机端。

## 验证结果

已通过：

- `npm run mobile:sync`：成功。
- Android 平台生成：成功。
- iOS 平台生成：成功。
- Android Capacitor doctor：通过。
- Android/iOS 生成配置均指向公开 Web URL。
- Android/iOS 备用资源均包含 `index.html`、`app.js`、`styles.css`、`manifest.webmanifest`、`service-worker.js`。
- 根目录 `qa-smoke.mjs`：通过，仍覆盖 16 城、27 路线、137 个重点点位。
- 根目录 `qa-smoke.mjs`：已扩展覆盖全库音频制作 manifest 和制作包导出。
- 全库制作包更新后再次运行 `npm run mobile:sync`：通过；Android/iOS 备用 `app.js` 已包含制作包导出逻辑。
- 真实音频更新后再次运行 `npm run mobile:sync`：通过；Android/iOS 备用资源已包含 `audio-assets/manifest.json`、云冈路线开场 MP3、云冈第 3 站 MP3。
- 云冈整线音频更新后再次运行 `npm run mobile:sync`：通过；Android/iOS 备用资源均包含 6 个云冈 MP3，总计 45,366,807 bytes。
- 山西 7 线整线音频更新后再次运行 `npm run mobile:sync`：通过；public-preview、Android/iOS 备用资源和 `dist/client` 均包含 44 个 MP3，总计 267,167,172 bytes。

本机未完成：

- Android APK 编译：本机没有 `JAVA_HOME`/`java`，`gradlew :app:assembleDebug` 被挡住。
- iOS 编译：本机是 Windows，`npx cap doctor` 报 `Xcode is not installed`。需要 Mac + Xcode。

## 下一步

Android：

1. 安装 Java JDK 和 Android Studio。
2. 在 `public-preview` 运行 `npm run mobile:sync`。
3. 运行 `npm run mobile:open:android`，用 Android Studio 打开并构建调试包。

iOS：

1. 在 Mac 上拉取/复制 `public-preview`。
2. 运行 `npm install` 和 `npm run mobile:sync`。
3. 运行 `npm run mobile:open:ios`，用 Xcode 打开工程。
4. 配置 Apple Team、Bundle ID 签名后运行到模拟器或真机。

生产化注意：

- `server.url` 适合这个阶段的快速同步原型；正式上架前需要决定是否改为打包离线 Web/音频资产。
- 浏览器 TTS 仍是原型方案；正式旅行场景建议替换为真实音频文件，并加入音频长度校验。
- 「导出全库制作包」目前交付的是文字制作包；云冈已生成整线真实 MP3。正式移动端离线包仍需要生成/录制其余路线音频文件，并决定是否随 App 打包或由 Web/云端分发。
- 真实定位触发、后台音频、锁屏控制、下载包管理，都需要后续原生插件或更完整的移动实现。

## Change Log

- 2026-08-25 v06: Migrated the shared Web source from the retired chatgpt.site hosting to self-hosted Cloudflare Workers (`https://cn-audio-walks.chinaaudioguide.workers.dev`), updated the Capacitor app ID to `dev.workers.wangrhheather.cnaudiowalks`, and noted that workers.dev is not directly reachable on mainland China networks without a custom domain.
- 2026-08-25 v05: Upgraded the mobile handoff from Yungang-only MP3 coverage to full Shanxi priority coverage, with all 7 Shanxi routes (44 MP3 assets) synced into the Android/iOS fallback bundles; public Web redeploy still pending.
- 2026-08-25 v04: Upgraded the mobile handoff from two Yungang MP3 samples to full Yungang-route MP3 coverage, with Android/iOS fallback asset sync verified.
- 2026-08-24 v03: Added real MP3 asset support to the mobile handoff, including `audio-assets` sync, external audio manifest discovery, and Android/iOS fallback asset verification for the first Yungang samples.
- 2026-08-24 v02: Added the full-library production package sync note and verification, clarifying that Android/iOS wrappers receive the export entry through the shared public Web source while real audio files remain a later production step.
- 2026-08-24 v01: Created the mobile prototype handoff after Capacitor Android/iOS project generation, shared Web URL sync configuration, mobile fallback asset generation, and local environment verification.
