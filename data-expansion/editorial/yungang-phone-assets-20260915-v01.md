# 云冈真机评估静态资源发布 · 2026-09-15 v01

任务来源：父代理派工 `yungang-phone-assets-20260915`（用户已批准向既有公开镜像 Heatherwww/cn-audio-walks 做**限定范围**资源发布，供云冈真机评估）。本文是发布记录与验证证据。执行：K3 / thinking max / 前台，无子代理、无桌面音频、无 GUI、未改任何 app 源码。

## 1. 范围纪律（仅云冈，未扩大）

发布 **9 个路径**，全部经 allowlist 核准：

- `miniprogram-data/yungang.json`（modified：23570 B v36 旧版 → 142334 B）
- `audio-assets/yungang/20260914-full-v02/` 下 7 个 MP3（added）：intro / stop-01 / stop-02 / stop-03 / stop-04-009-013-caves / stop-05 / stop-06-museum，合计约 31.3 MB
- 同目录 `manifest.json`（added，仅用于审计：供父级在远端核对 7 个 MP3 的 sha256/sizeBytes。注意：manifest 内嵌章节文字稿字段；独立源文稿 .txt/.md 一律未发布）

明确排除：8 个源文稿 .txt、`audio-assets/yungang/current.json` 本地指针、其余 95 条路线一切数据/音频、scripts/、codex-k3-runner/、temp/、日志、配置、凭证、`.gh-pages-mirror` 工作副本。远端**零删除**（遗留未版本化 `audio-assets/yungang/*` 原样保留）。未运行 `scripts/sync-github-mirror.mjs`（其 `git add -A` 与 staging 全量复制超出授权范围）。

## 2. 发布前检查（全部 PASS）

- **manifest 哈希**：7/7 MP3 的 sha256+sizeBytes 与 `20260914-full-v02/manifest.json` 逐一相符（手工重算 + 项目自带 fail-closed 校验 `scripts/verify-versioned-audio.mjs`：current.json 指针 → manifest version/routeId → manuscriptSha256 → 逐资产 size+sha256，全过）。
- **非 layout 冻结**：冻结基线 `c13f950c…` 原件找回于 `temp/rebuild-backup-20260915/miniprogram-data/yungang.json`；与现版 JSON 深度比对——**仅顶层 `layout` 一键变化**（即前序授权的 layout-only 偏差，见 `yungang-map-zoom-fix-20260915-v01.md` §4/§6），audioVersion/intro/stops/sources/sourceNote/routeId 全部不动；现版 sha256 `c208f742…60861b8` 与该文档记录一致。
- **版本绑定**：`yungang.json.audioVersion == manifest.version == 20260914-full-v02`；`miniprogram/miniprogram/data/routes.js:155-180` 引用的恰是这 7 个文件名。
- **不可变性**：远端 `audio-assets/yungang/20260914-full-v02/` 原本**不存在** → 纯新建，无覆盖冲突（若已存在且不同，按指令应 STOP——未触发）。
- **无重复执行**：发布前无既有 review/result 产物；锁由本 runner 自持。

评审文件（发布前落盘）：`codex-k3-runner/yungang-phone-assets-review.json`（逐路径 action/size/sha256/gitBlobSha1/remoteBefore）。

## 3. 发布方式（原子、无 force、工作区零接触）

镜像仓库约 4.4 GB，不 clone；工作区与镜像索引均脏，故走 **GitHub git-data API**：

1. 发布时重读 `refs/heads/main` = `132c96c0…`（与评审基线一致才继续；变动则 abort）
2. 9 个 blob 逐一创建，返回 sha 与本地 `git hash-object` 预值**全部一致**
3. `base_tree` = HEAD tree 创建新 tree（`3b5f09da…`）→ commit（`99af0846…`，parent=132c96c0）→ `PATCH refs/heads/main`，`force=false`

## 4. 发布结果

- commit：`99af0846d7b9e3ac2fbf46db0a30d29fe909d6c4`（message: "yungang: publish detail JSON + audio 20260914-full-v02 (scoped asset upload)"）
- commit 文件清单经 API 复读：**恰好 9 个路径**（8 added + 1 modified），无无关提交/合并/分支操作
- 远端 contents API 复读：9 个 blob sha1 与 size 与本地逐一相符；`refs/heads/main` 已指向新 commit

## 5. CDN 验证（jsDelivr @main）

- **陈旧缓存处理**：`yungang.json` 初次命中 @main 旧缓存（23570 B v36）。按文档化接口 `purge.jsdelivr.net` **仅清除该 1 个已发布路径**（purge id `q9aW2dHFIqVDsDEX`，CF+FY 完成）；MP3 为全新 URL 无陈旧缓存，未做其他 purge。
- **JSON**（三个镜像域名逐一验证，app 会在三者间轮换）：`cdn`/`fastly`/`testingcf.jsdelivr.net` 均 HTTP 200、142334 B、sha256 与本地完全一致；内容校验 audioVersion=20260914-full-v02、layout.stopsXy=6、features 9 层、stops 6、sources 20。
- **音频**：intro.mp3 与 stop-03.mp3 均 Range 请求 HTTP 206；**完整下载** sha256 分别为 `c9f2426d…` / `1d4fdc4d…`，与 manifest 记录一致。

## 6. 边界与未做（如实）

- 验证全部为字节级 HTTP/哈希核对；**未播放任何音频**（静音 QA 规则），真机可听性由父级手机评估判定
- 未提交/合并 app 源码仓库；`routes.js` 指向 v02 的源码侧发布不在本任务范围
- 其余 5 个 MP3 未逐个整文件下载（远端 blob sha 已逐一核对，CDN 抽查 intro+stop-03 覆盖新建路径可达性与 Range 支持）
- 真机微信评估为父级下一步；本任务交付物：`yungang-phone-assets-review.json` / `yungang-phone-assets-result.json` / 本文
