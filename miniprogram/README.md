# 山河听路微信小程序

与 Web 版共享同一套内容数据（由 `scripts/build-miniprogram-data.mjs` 从主项目 `app.js` 生成）。为把主包压到 2MB 上传限制以内，数据分两层：

- 包内 `miniprogram/data/routes.js`（约 300KB）：城市、路线导航/地图/卡片字段（每个 stop 只留 title/cue/location/duration/xy/next）+ 音频清单 + `detailBaseUrl`
- 包外详情 `miniprogram-data/<routeId>.json`（项目根目录，120 个文件）：每站的 script/notes/anchor/segments 和路线 intro/sourceNote，由 route 页 `onLoad` 时通过 `wx.request` 从 jsDelivr 拉取（`https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/miniprogram-data/`），加载完成前显示「内容加载中」占位

## 微信独立资源版本

0.2.7 开发版使用镜像仓库 Heatherwww/cn-audio-walks 的 wx-0.2.7 分支快照。在项目根目录运行下列命令，将打印出的目录作为微信开发者工具项目。源码默认使用 @main，直接上传源码会指向不同资源。

```powershell
node scripts/build-wechat-release.mjs d60dd5a6f8e2c189f85a0953a8521ec4093f03da
```

后续更换资源时，先核对镜像提交包含配套音频、图片和详情 JSON，再将命令参数换成该提交的完整 SHA。脚本只生成本地副本。

## 结构

- `pages/cities` 城市选择（16 城）
- `pages/routes` 城市路线列表（每城 6 条）
- `pages/route` 路线导览：canvas 地图（真实坐标 layout 或示意图，编号点可点；示意图不设指北针与开场点，路线开场用图外「听路线开场」文字按钮进入）、点击站点直接播放、整线导览、进度条拖动、章节跳转、倍速（0.75x-1.5x）、背景氛围音开关、文字稿按需展开；云冈为示意底图（路线示意 · 以现场标识为准，暂无定位）。

音频使用 `wx.createInnerAudioContext`，从 jsDelivr CDN（镜像仓库直读，国内可访问）在线播放 MP3，支持 seek 与 playbackRate。

## 跑起来

1. 在 [mp.weixin.qq.com](https://mp.weixin.qq.com) 注册一个小程序（个人主体即可，不需要 web-view 权限）。
2. 安装微信开发者工具，导入本目录（`miniprogram/` 为项目根）。
3. 把 `project.config.json` 里的 `appid` 换成你的小程序 AppID（测试可先用测试号）。
4. 在 mp 管理后台「开发管理 → 开发设置 → 服务器域名」把以下四个域名**全部**加进 **request 合法域名**（拉取每路线详情 JSON）和 **downloadFile 合法域名**（在线播放音频）两个白名单：`https://cdn.jsdelivr.net`、`https://fastly.jsdelivr.net`、`https://testingcf.jsdelivr.net`、`https://raw.githubusercontent.com`。cdn.jsdelivr.net 在部分国内运营商网络下不可达，且 jsDelivr 对超过 50 MB 的仓库在缓存未命中时会间歇性 403（仓库包含纯讲解和配乐版音频），小程序会自动轮换到可用镜像，但前提是每个域名都在白名单里——少加一个，轮到它时就静默失败（开发者工具里勾选「不校验合法域名」会先跳过这一步调试，但体验版用户严格校验）。点位配图走 `<image>` 组件加载，不占白名单名额。
5. 内容更新后，在项目根目录运行 `node scripts/build-miniprogram-data.mjs` 重新生成数据，再按上文固定对应的镜像提交。

## 本地预览版本化音频（dev）

本地调试可使用以下配置。真机与体验版应使用上文固定的资源版本。

1. 项目根目录运行 `node scripts/dev-local-server.mjs`（127.0.0.1:8777，仅环回，支持 Range）。
2. 仅当环境为 develop 且平台为 devtools 时，桌面模拟器会从本机 127.0.0.1:8777 加载资源。
3. 本地调试时可在开发者工具勾选「不校验合法域名」。
4. 手机预览、体验版和正式版均使用远程资源。真机测试使用上文生成的项目，并核实各镜像已添加到 request 和 downloadFile 合法域名。

## 后台讲解

微信通过 BackgroundAudioManager 播放讲解，app.json 声明 audio 后台模式。开启配乐后，前台和后台都播放同一条预混音轨。关闭配乐时保留进度并切换到纯讲解。点击整线后，切回列表仍可接着听，重新进入同一路线恢复播放状态。浏览其他路线不切歌，主动播放新路线才替换当前讲解。缺少后台接口的客户端使用原前台播放器。

在项目根目录执行 `python scripts/mix-wechat-audio.py`，需要 FFmpeg 和 ffprobe。脚本按各城市的 ambientTrack 生成配乐版本，输出到 `temp/qa/wechat-mix/mixed/`，与原 audio-assets/ 下的文件一一对应。资源分支在根目录保留 mixed/ 和原 audio-assets/，无需上传校验文件。每站单独混音，换站会重新起播本城配乐，倍速同时作用于讲解和配乐。配乐版本在所有镜像均无法播放时会提示并切回纯讲解。

真机验收时，在张掖丹霞打开整线，分别测试切换微信聊天、离开微信、锁屏跨站、系统暂停和继续、返回路线及切换路线。后台能力受微信版本、账号权限和系统进程管理影响，强制关闭微信后无法继续播放。

## 已知限制

- 地图为 canvas 绘制：优先渲染 OSM 真实地理底图（水系/道路/绿地，来自 `data/route-layout.json`，打进详情 JSON 的 `layout` 字段）；`stopsXy` 缺失或为 anchorOnly 时回退到模拟地图。17 条模拟路线按景区主题绘制街区、院落、地貌或展览分区，点站名或编号播放，蓝色虚线代表区间车。地物轮廓、点位和间距只表达讲解关系，不代表实测地理位置、建筑平面或通行路径。
- 个人主体小程序不能内嵌 web-view，因此本工程是原生重写而非套壳。
- 上架审核需要小程序账号完成备案与类目选择（旅游/文化类），届时音频域名需在合法域名清单内。

## Changelog

- 2026-09-11：云冈完整导览接入 `20260910-full-v01`：30 章、3086.232 秒、实测 `m:ss` 章节目录；文字稿仍默认折叠，章节目录独立可点选播放。构建时校验路线指针、稿件 hash、章节文本 hash、章节数量与时间轴；本地回归通过，尚未发布远程资源。

- 2026-09-09：云冈 editorial 音频 `20260909-v02` 本地完成：intro 2 段 + 每站 paragraphs+next 逐段 edge-tts 合成，ffprobe 实测 startSec/durationSec 写入 `miniprogram-data/yungang.json`（按文本 sha256 绑定，构建时不匹配即失败）；`audio-assets/yungang/current.json` 指向不可变版本目录；全局 manifest 云冈条目已指向 v02。路线列表卡使用封面 JPEG 衍生品（署名在路线详情资料来源末行）。示意图无指北针/无开场点，开场改图外「听路线开场」按钮；未核实站位描述不再展示。远程 @main 未发布，本地验收见上文 dev 配置。

- 2026-09-08：路线详情增加有限 CDN 重试、明确加载失败态与手动重试；音频失败有边界提示，暂停时可拖动 seek，章节跳转等待新音频 ready；路线与站点时长改用音频 manifest 实际时长，章节时间显示为可读的 `m:ss`。云冈新版详情已接入本地数据；对应新版 MP3 仍需音频产物完成后再做端到端验收。
