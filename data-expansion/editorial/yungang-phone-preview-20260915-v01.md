# 云冈真机预览二维码交付 · 2026-09-15 v01

任务：仅云冈；k3/max 前台；用户授权用既有已登录微信开发者工具生成**开发者手机预览**二维码（非公开发布、非提审、非体验版上传）。全程无 GUI 新窗口、未关 IDE（PID 11064 未动）、桌面零音频播放、未截 screen2、无 git 提交/推送/合并、未触碰脏工作区与其他 95 条路线。

## 1. 结论速览

- **二维码已生成**：`temp/qa/yungang-phone-preview-20260915-v01.png`（470×470，46,078 字节，官方 DevTools CLI `preview` 产生，生成于 15:55 本地时间）。
- **标记为「内容不完整」**：云冈完整导览 `20260914-full-v02` 的音频与详情 JSON **尚未发布到 CDN**，手机扫码后小程序框架与其余 95 条路线可用，但云冈页会拿到旧版 23KB 详情、全部云冈音频 404。详见 §4。
- 发布资源是父代理的部署决策；所需路径与既有托管方法见 §5。

## 2. 执行机制与命令

既有官方机制：`scripts/preview-miniprogram.ps1` 的同款 Electron bootstrap + DevTools CLI（`C:\Program Files (x86)\Tencent\微信web开发者工具`）。注意：脚本的 `--qr-output image --qr-file` 参数与当前 CLI 版本不符（当前版本只认 `-f/--qr-format` 与 `-o/--qr-output`），故直接以文档化参数调用 CLI：

```
ELECTRON_RUN_AS_NODE=1 微信开发者工具.exe -e <bootstrap> \
  "...\resources\app.asar.unpacked\js\common\cli\index.js" preview \
  --project "C:\Users\heather.wang\Documents\cn rivers\miniprogram" \
  -f image \
  -o "...\temp\qa\yungang-phone-preview-20260915-v01.png" \
  -i "...\temp\qa\yungang-phone-preview-20260915-v01.info.json"
```

结果（15:55）：`√ Using AppID: wx5fc91a46bdb35b52` → `√ preview`，IDE server 127.0.0.1:64161。包体积 **TOTAL 511.1 KB / 523,404 B**（单一 TOTAL，无分包），远低于 2 MB 主包上限。info JSON 仅存于 temp/qa，未含有效期字段。

**包内容核实**：仅 `miniprogram/miniprogram/` 内预期文件（app.js/app.json/app.wxss、data/routes.js 408K、images 48K、pages 111K、sitemap.json）。无 runner、无 temp、无密钥、**46 分钟 MP3 未打入包内**（音频全部走远程 CDN，符合架构）。

**入口限制**：当前 CLI 版本 `preview` 不支持指定落地页/参数（help 仅列 qr-format/qr-output/qr-size），二维码落到 `pages/cities/index`。手机上评估路径：城市列表 → 大同 → 云冈石窟半日线。`route=yungang` 深链不可得，如实记录。

## 3. 包内数据即最新已验证版（哈希核对）

| 文件 | sha256 前 8 | 对照 |
| --- | --- | --- |
| `miniprogram/miniprogram/data/routes.js` | `4447377c` | 与今日 v03 模拟器验收冻结值一致 |
| `miniprogram/miniprogram/pages/route/index.js` | `462fa13a` | 同上 |
| `miniprogram-data/yungang.json`（本地，未上 CDN） | `c208f742` | 同上；`audioVersion=20260914-full-v02`，6 站全文+segments+layout |

云冈包内清单：46 分钟音频、60 分钟游览、6 站新坐标 xy、新封面 `images/yungang-cover-20260909-v01.jpg`。手机端 `app.js` 的 `devBaseUrl` 逻辑经源码复核：`envVersion==="develop"` 且 `platform==="devtools"` 才用 127.0.0.1:8777；**真机 platform 非 devtools，必然走 jsDelivr CDN 镜像组**，不存在手机访问 127.0.0.1 的路径。

## 4. 二维码当前标记：内容不完整（云冈资源未上 CDN）

实测 CDN 现状（`https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/`，2026-09-15 15:5x）：

| 资源 | 状态 |
| --- | --- |
| `audio-assets/yungang/20260914-full-v02/intro.mp3`（及全部 7 个 mp3） | **404** |
| `audio-assets/yungang/20260910-full-v01/intro.mp3`、`20260909-v02/intro.mp3`、`20260908-yungang-editorial-v01/intro.mp3` | **404**（云冈任何版本化音频均未发布过） |
| `miniprogram-data/yungang.json` | 200 但为**旧版 23,570 字节**（本地完整版 142,334 字节） |
| 其他路线抽查：`miniprogram-data/datong-city.json`、`audio-assets/datong-city/intro.mp3`、`audio-assets/ambient/1.mp3`、`/6.mp3` | 均 200（其余 95 条路线手机端可用） |

镜像仓库 `.gh-pages-mirror/audio-assets/yungang/` 只有旧的扁平 mp3（intro/stop-01…stop-05），无任何版本化目录——与上述 404 一致。

**手机扫码后的预期行为**：框架/城市/路线列表/其他 95 条路线正常（含音频）；云冈页展示旧版概要文字与旧图，播放云冈音频将因 404 失败（页面已有失败提示与 CDN 轮换重试逻辑）。**在资源发布前，本二维码不得视为云冈完整内容验收凭据。**

## 5. 需要发布的资源路径与既有托管方法（父代理决策）

需要到达 `Heatherwww/cn-audio-walks@main` 的路径（相对仓库根）：

1. `audio-assets/yungang/20260914-full-v02/` — 7 个 mp3（intro、stop-01、stop-02、stop-03、stop-04-009-013-caves、stop-05、stop-06-museum，合计 33 MB，单文件最大 8.03 MB，低于 jsDelivr 单文件 20 MB 限制）+ `manifest.json` + 7 个 .txt  transcript（可选但建议，保持一致）。
2. `audio-assets/yungang/current.json`（指向 `20260914-full-v02`）。
3. `audio-assets/manifest.json`（全局清单，云冈条目已指向 v02 并含 sha256 校验值）。
4. `miniprogram-data/yungang.json`（142,334 B，hash `c208f742`，与包内 routes.js 清单配套）。

**既有托管方法**：项目根运行 `node scripts/sync-github-mirror.mjs "<提交说明>"`——脚本会把 `audio-assets/`、`miniprogram-data/` 等拷入 `.gh-pages-mirror`（remote: `github.com/Heatherwww/cn-audio-walks`），提交并推送；jsDelivr `@main` 随即提供服务。推送为增量（约 33 MB + 若干 JSON）；镜像 .git 已 4.3 GB、工作区当前干净。发布后如有缓存滞后，可刷新 `https://purge.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/miniprogram-data/yungang.json`（音频为新路径，无旧缓存）。发布完成前无需重新生成二维码——预览包内不含这些远程资源，发布后同一二维码扫码即得完整内容；若二维码过期则按 §2 命令重生成。

## 6. 二维码有效期与使用说明

- CLI 未返回有效期字段（info JSON 仅有包体积）。微信开发者工具预览二维码按官方惯例为短时有效（文档口径约 25 分钟，以实际扫码为准）；本码生成于 2026-09-15 15:55 本地。**过期则用 §2 同一命令重跑即可（幂等，数十秒）。**
- 扫码要求：用开发者本人微信扫码；该微信需具备 appid `wx5fc91a46bdb35b52` 的开发者权限（与当前登录 IDE 的账号一致，CLI 拉取权限已成功，未见登录/权限阻塞）。
- 真机体验属 develop 预览：合法域名白名单在真机上不强制（开发者预览放宽），但正式发布前仍需按 `miniprogram/README.md` 配置三个 jsDelivr 镜像域名。

## 7. 边界与合规核对

- 未 git 提交/推送/合并；主仓库脏工作区原样保留（未 switch/clean）；未改任何产品代码、文稿、音频、其他 95 条路线。
- 未启动模拟器、未播放任何音频、未开新 GUI、未动 screen2、未改 IDE 安全设置、未关 IDE。
- 预览包不含 runner/temp/密钥；info JSON 与 QR 仅落 `temp/qa/`。
- 本次授权仅覆盖预览二维码上传（preview），**不**构成正式上传（upload/体验版）或公开发布；未执行 `upload-miniprogram.ps1`。

## 8. 剩余事项

1. 父代理选择资源部署时机（§5 路径 + sync-github-mirror.mjs）。发布前云冈手机评估仅限 UI/导航；发布后同一二维码可测完整 46 分钟音频。
2. 二维码短时有效，按需重生成。
3. 真机层验收（CDN 可达性、合法域名、后台播放、章节跳转）在资源发布后另行进行——本次不做也不声称。
