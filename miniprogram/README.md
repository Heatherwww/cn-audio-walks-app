# 中国耳游微信小程序

与 Web 版共享同一套内容数据（由 `scripts/build-miniprogram-data.mjs` 从主项目 `app.js` 生成 `miniprogram/data/routes.js`）。

## 结构

- `pages/cities` 城市选择（16 城）
- `pages/routes` 城市路线列表（每城 6 条）
- `pages/route` 路线导览：canvas 手绘地图（编号点 + 「起」开场点 + 你在这里）、点击站点直接播放、整线导览、进度条拖动、章节跳转、倍速（0.75x-1.5x）、背景氛围音开关、文字稿按需展开

音频使用 `wx.createInnerAudioContext`，从 jsDelivr CDN（镜像仓库直读，国内可访问）在线播放 MP3，支持 seek 与 playbackRate。

## 跑起来

1. 在 [mp.weixin.qq.com](https://mp.weixin.qq.com) 注册一个小程序（个人主体即可，不需要 web-view 权限）。
2. 安装微信开发者工具，导入本目录（`miniprogram/` 为项目根）。
3. 把 `project.config.json` 里的 `appid` 换成你的小程序 AppID（测试可先用测试号）。
4. 真机播放音频前，在 mp 管理后台「开发管理 → 开发设置 → 服务器域名」把 `https://cdn.jsdelivr.net` 加进 **downloadFile 合法域名**（开发者工具里勾选「不校验合法域名」可先跳过这一步调试）。
5. 内容更新后，在项目根目录运行 `node scripts/build-miniprogram-data.mjs` 重新生成数据，再回开发者工具编译。

## 已知限制

- 地图为 canvas 绘制的简化手绘（路线线 + 编号点 + 开场点），没有 Web 版的地形装饰底图。
- 个人主体小程序不能内嵌 web-view，因此本工程是原生重写而非套壳。
- 上架审核需要小程序账号完成备案与类目选择（旅游/文化类），届时音频域名需在合法域名清单内。
