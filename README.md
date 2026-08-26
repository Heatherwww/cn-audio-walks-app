# 中国耳游 · China Audio Walks

一个中国版 Rick Steves Audio Europe 风格的音频导览 Web App：先选城市，再选景点/路线，跟着手绘地图一站站走，每站有真实 MP3 讲解（含驻足浏览和拍照空档）、文字稿、现场锚点和下一站行走指令。

## 线上地址

- 国内镜像（GitHub Pages，国内网络直接打开）：<https://heatherwww.github.io/cn-audio-walks/>
- 主站（Cloudflare Workers，海外/代理网络）：<https://cn-audio-walks.chinaaudioguide.workers.dev/>

手机验收入口（页面内质检清单）：在 URL 上加 `review=1`，例如
`https://heatherwww.github.io/cn-audio-walks/?review=1&city=datong&route=yungang&stop=2&tab=script`

## 内容覆盖

- 16 个城市、27 条导览路线、137 个讲解点位。
- 山西优先：大同（云冈、辽金古城）、晋中（平遥）、太原（晋祠）、忻州（五台山）、朔州（应县木塔）、运城（永乐宫），共 7 线。
- 全国 Starter：北京、上海、西安、成都、杭州、苏州、南京、桂林、重庆、广州，每城至少 2 线，共 20 线。
- **全部 27 条路线均有真实 MP3**：164 个音频资产（27 段路线开场 + 137 段点位讲解），共 1351 分钟、约 928 MB，时间轴与页面脚本逐段对齐，含计划静音留白。
- 所有 137 个点位都有来源校对的现场锚点（UNESCO、China Daily 等，见 `README-HANDOFF.md` 来源清单）。

## 主要功能

- 城市 -> 景点/路线 -> 地图点位三级递进界面：首页选城市，城市页选路线，路线页以地图为中心（不再把所有层级堆在一个版面）。
- 地图优先交互：点击地图编号点播放该站讲解；「起」点播放路线开场；文字稿默认收起，点「查看文字稿」才展开；全部音频内容（开场 + 每站）都能从地图点位进入，没有孤儿片段。
- 点位讲解：站位、朝向、驻足/拍照空档、现场锚点、文字稿、逐段时间轴。
- 整线导览：从当前站连续播放，先路线开场（约 3 分钟），听完出现路线完成状态；支持导出全路脚本。
- 播放器优先播真实 MP3，并显示当前段/下一段/留白提示；进度条可点击跳转，章节时间码和「0:00 到站」等节奏点都可点按直接跳听；支持 0.75x-1.5x 倍速；统一背景氛围音衬底（可关），留白空档不再像「停了」；深链支持 `city`、`route`、`stop`、`tab` 参数。
- `review=1` 验收模式：页面内人工勾选清单（按路线本地保存）、路线质检摘要、全库音频制作包导出。

## 本地预览与 QA

```powershell
python -m http.server 5173        # 项目根目录
# 打开 http://localhost:5173
```

```powershell
node --check app.js
node --check qa-smoke.mjs
node qa-smoke.mjs                  # 覆盖 16 城/27 线/137 点/全库真实音频断言
node qa-screenshot.mjs 390 920 qa-screenshots/qa-mobile.png "http://127.0.0.1:5173/?review=1"
```

历史 QA 截图在 `qa-screenshots/`，验收文档见 `qa-main-experience-cn-20260824-v01.md` 和 `qa-mobile-acceptance-cn-20260824-v01.md`。

## 音频生产

MP3 由 App 内同一份时间轴脚本生成，当前使用神经 TTS（edge-tts，`zh-CN-YunxiNeural`），旧管线为 Windows SAPI 备用：

```powershell
node scripts/export-audio-assets.mjs --route=yungang --stop=all                 # SAPI 备用管线
node scripts/export-audio-assets.mjs --route=yungang --stop=all --engine=edge   # 神经 TTS 管线
node scripts/make-ambient-loop.mjs                                              # 重新生成统一背景氛围音
```

产物写入 `audio-assets/<route>/`（MP3 + 逐字稿 .txt + 路线 manifest），并更新 `audio-assets/manifest.json`；App 启动时读取该 manifest 自动发现新音频，无需改 UI。

## 部署

```powershell
cd public-preview
npm run deploy            # Cloudflare Workers 主站（构建 + 部署一条命令）
```

```powershell
node scripts/sync-github-mirror.mjs "更新说明"   # 项目根目录，更新国内 GitHub Pages 镜像
```

手机壳（Capacitor Android/iOS，默认加载主站 URL）：

```powershell
cd public-preview
npm run mobile:sync       # 同步 Web 源、音频资产与双端配置
```

打包说明见 `mobile-prototype-handoff-cn-20260824-v01.md`（Android 需 JDK/Android Studio，iOS 需 Mac + Xcode）。

## 项目结构

```text
index.html / app.js / styles.css   # 主 App（数据、地图、播放、导出全在 app.js）
audio-assets/                      # 全库 MP3 + 逐字稿 + manifest（Git 仓库不含 MP3 二进制）
scripts/export-audio-assets.mjs    # 时间轴 -> MP3 生产脚本
scripts/sync-github-mirror.mjs     # 国内镜像一键同步
qa-smoke.mjs / qa-screenshot.mjs   # 自动化 QA
qa-screenshots/                    # 历史 QA 截图
public-preview/                    # Cloudflare Workers 部署壳 + Capacitor 双端工程
README-HANDOFF.md                  # 阶段记录、验证证据、已知缺口、来源清单
```

## 仓库说明

- 本仓库（[Heatherwww/cn-audio-walks-app](https://github.com/Heatherwww/cn-audio-walks-app)，源码）：代码、内容、文档、脚本、音频 manifest 与逐字稿。MP3 二进制不入库（可用生产脚本重新生成，或从镜像仓库拷贝）。
- 镜像仓库 [Heatherwww/cn-audio-walks](https://github.com/Heatherwww/cn-audio-walks)：GitHub Pages 部署用的静态产物（含全部 MP3），由 `scripts/sync-github-mirror.mjs` 维护。

## 已知缺口

- 音频目前是 SAPI 合成音（Huihui），正式上线前建议换真人录音或专业 TTS；脚本制作包可在 `review=1` 导出。
- 地图是手绘近似，不是 GIS 精确平面图；无真实 GPS 触发，靠手动点站/「到达下一站」。
- workers.dev 主站在国内被 DNS 污染，国内分享请用 GitHub Pages 镜像；长期方案是绑自有域名。
- 内容仍是原型级文案，公开发布前需要人工编辑与试听验收（清单见 QA 文档）。
