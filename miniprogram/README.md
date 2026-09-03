# 山河听路微信小程序

与 Web 版共享同一套内容数据（由 `scripts/build-miniprogram-data.mjs` 从主项目 `app.js` 生成）。为把主包压到 2MB 上传限制以内，数据分两层：

- 包内 `miniprogram/data/routes.js`（约 300KB）：城市、路线导航/地图/卡片字段（每个 stop 只留 title/cue/location/duration/xy/next）+ 音频清单 + `detailBaseUrl`
- 包外详情 `miniprogram-data/<routeId>.json`（项目根目录，96 个文件）：每站的 script/notes/anchor/segments 和路线 intro/sourceNote，由 route 页 `onLoad` 时通过 `wx.request` 从 jsDelivr 拉取（`https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/miniprogram-data/`），加载完成前显示「内容加载中」占位

**注意**：详情 JSON 走 GitHub 仓库 + jsDelivr 分发，`miniprogram-data/` 的改动需要 push 到 `Heatherwww/cn-audio-walks` 的 `main` 分支后小程序端才能拿到（jsDelivr 有缓存，急用时可在 jsDelivr 上刷新）。

## 结构

- `pages/cities` 城市选择（16 城）
- `pages/routes` 城市路线列表（每城 6 条）
- `pages/route` 路线导览：canvas 手绘地图（编号点 + 「起」开场点 + 你在这里）、点击站点直接播放、整线导览、进度条拖动、章节跳转、倍速（0.75x-1.5x）、背景氛围音开关、文字稿按需展开

音频使用 `wx.createInnerAudioContext`，从 jsDelivr CDN（镜像仓库直读，国内可访问）在线播放 MP3，支持 seek 与 playbackRate。

## 跑起来

1. 在 [mp.weixin.qq.com](https://mp.weixin.qq.com) 注册一个小程序（个人主体即可，不需要 web-view 权限）。
2. 安装微信开发者工具，导入本目录（`miniprogram/` 为项目根）。
3. 把 `project.config.json` 里的 `appid` 换成你的小程序 AppID（测试可先用测试号）。
4. 在 mp 管理后台「开发管理 → 开发设置 → 服务器域名」把以下三个镜像域名**全部**加进 **request 合法域名**（拉取每路线详情 JSON）和 **downloadFile 合法域名**（在线播放音频）两个白名单：`https://cdn.jsdelivr.net`、`https://fastly.jsdelivr.net`、`https://testingcf.jsdelivr.net`。cdn.jsdelivr.net 在部分国内运营商网络下不可达，小程序会自动轮换到可用镜像，但前提是每个域名都在白名单里——少加一个，轮到它时就静默失败（开发者工具里勾选「不校验合法域名」会先跳过这一步调试，但体验版用户严格校验）。点位配图走 `<image>` 组件加载，不占白名单名额。
5. 内容更新后，在项目根目录运行 `node scripts/build-miniprogram-data.mjs` 重新生成数据；包内数据直接生效，详情 JSON 需把 `miniprogram-data/` push 到镜像仓库 `main` 分支。

## 已知限制

- 地图为 canvas 绘制的手绘风：优先渲染 OSM 真实地理底图（水系/道路/绿地，来自 `data/route-layout.json`，打进详情 JSON 的 `layout` 字段），缺失时回退到简化的地形装饰底图。
- 个人主体小程序不能内嵌 web-view，因此本工程是原生重写而非套壳。
- 上架审核需要小程序账号完成备案与类目选择（旅游/文化类），届时音频域名需在合法域名清单内。
