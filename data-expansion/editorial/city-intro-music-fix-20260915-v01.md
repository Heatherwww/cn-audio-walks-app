# 城市介绍 link 错误 + 手机背景音乐修复报告（city-intro-music-fix-20260915-v01）

日期：2026-09-15 ｜ 执行：K3 / max thinking ｜ 状态：代码与验证完成，待父代理 review 后真机预览

用户反馈两点：① 城市介绍仍显示 link 错误；② 手机端没有背景音乐。本报告含根因、修复清单、验证证据、资源白名单与遗留风险。

---

## 一、根因（已实测定论，非猜测）

### 1. jsDelivr 对本仓库已不可靠（两点反馈的共同上游）

小程序全部线上音频与详情 JSON 走 jsDelivr@gh（GitHub 镜像仓库 `Heatherwww/cn-audio-walks`）。该仓库现有约 2.2 GB 音频，而 jsDelivr 后端按**整个仓库压缩包**抓取未缓存文件，仓库超过 50 MB 即拒绝，报错原文：

> `Package size exceeded the configured limit of 50 MB.`

表现为：边缘节点缓存未命中 → 源站抓取失败 → 返回 **403**（且 403 会被边缘缓存，实测响应头 `cf-cache-status: HIT`）；缓存命中或重抓成功则 200。同一文件在同一 host 上 200↔403 翻转（实测 `audio-assets/cities/suzhou.mp3` 在 fastly/testingcf 上翻转）。三个 jsDelivr 镜像（cdn / fastly / testingcf）共享同一源站约束，互相轮换不是可靠解法。

手机上"城市介绍报错"和"背景音乐没有"都由此触发——两者都走 jsDelivr，手机无 `urlCheck:false` 之外的调试手段时只看到失败。

### 2. 城市开场页无可恢复路径（"**仍**显示错误"的直接原因）

`pages/routes/index.js` 旧逻辑：一次完整轮换失败后 `app.globalData.cdnIndex` 停在最后一个死镜像；之后用户每次点「播放城市开场」都在同一死镜像上立即失败（`rotateCdn()` 立即返回 false），页面内无任何重试路径，只有一个 2 秒即逝的 toast。只要第一次失败发生，之后在该页面里**永远**失败——这就是"仍显示 link 错误"。

### 3. 背景音乐失败完全静默（"没有背景音乐"的直接原因）

`pages/route/index.js` 旧逻辑：`this.music`（InnerAudioContext）**无 onError / onCanplay 处理**，加载失败不露出任何状态；`musicOn` 偏好不持久化；无 onHide/onShow 生命周期处理。镜像不可达时音乐静默消失，用户与我们都无法从表现区分"没资源"与"播不了"。

### 4. 可用兜底源已确认

`https://raw.githubusercontent.com/Heatherwww/cn-audio-walks/main/` 直接读 git blob，无仓库大小限制。实测：22/22 个线上路径 200，Range 请求 206（`bytes=0-1023` 精确返回 1024 字节），云冈 `20260914-full-v02` 全部 7 个 MP3（含 7.3 MB 的 `stop-04-009-013-caves.mp3`）206。与 jsDelivr 是独立基础设施。

### 已排除的选项（勿再尝试）

- `heatherwww.github.io/cn-audio-walks`：GitHub Pages 1 GB 上限，镜像 2.2 GB 放不下，音频 404。
- `cn-audio-walks.chinaaudioguide.workers.dev`：音频 200 且字节一致，但是**陈旧副本**（yungang v02 404）且不支持 Range。**不可**加入 cdnBases——它会给详情 JSON 提供旧版 `yungang.json`，造成新元数据配旧音频。

---

## 二、修复清单（工作区脏文件，未提交）

### 本任务改动

1. **`miniprogram/miniprogram/app.js`** — `cdnBases` 增加第 4 个 host `https://raw.githubusercontent.com/Heatherwww/cn-audio-walks/main/`（末位兜底，含 jsDelivr 50MB 限制注释）。`devBaseUrl` 逻辑未动。
2. **`miniprogram/miniprogram/pages/routes/index.js`**（城市开场页）
   - data 增加 `introError`；
   - `onError`：轮换耗尽后设置可见失败态 `城市开场加载失败：<host>（<errCode>）`（不再用即逝 toast）；
   - `onCanplay`：清除失败态（该 host 证明健康）；
   - `toggleCityIntro`：每次用户主动播放前 `cdnIndex = 0` 从头扫镜像——修复"仍报错"的可恢复性 bug。
3. **`pages/routes/index.wxml`** — 出错时按钮文案变「重试播放城市开场」，卡内新增 `.intro-error` 行（含"点上方按钮重试（自动轮换镜像源）"）。**`index.wxss`** 加 `.intro-error` 样式。
4. **`miniprogram/miniprogram/pages/route/index.js`**（路线导览页背景音乐）
   - `music.onError`：轮换镜像，耗尽后 `musicFailed=true` + 面板露出 `背景音加载失败（全部镜像均不可达），讲解不受影响`；
   - `music.onCanplay`：清失败态自动恢复；
   - `musicOn` 偏好经 `wx.setStorageSync("musicOn")` 持久化，onLoad 读取（仅 boolean 采用，try/catch 保护）；
   - 新增 `onHide`（只暂停 music，不碰讲解）与 `onShow`（`syncMusic` 按播放态恢复）；
   - `toggleMusic`：musicFailed 后重开开关时 `cdnIndex=0` 重扫重试；
   - `syncMusic` 增加 `!musicFailed` 条件。保持既有行为：音乐只随用户主动播放讲解而起（进页不自动出声）、暂停/整线停止即停、volume 0.12 不抢讲解。
5. **`pages/route/index.wxml`** — 设置面板背景音行下加 `.panel-note` 失败提示（"重新打开开关可重试"）。**`index.wxss`** 加 `.panel-note` 样式。
6. **`miniprogram/README.md`** — 白名单说明改为四个域名，记录 jsDelivr 50MB 限制。
7. **新增回归测试** `miniprogram/tests/city-intro-regression.mjs`（127 行）、`miniprogram/tests/route-music-regression.mjs`（203 行），vm-mock 模式，仿既有测试。

注：`pages/route/index.{js,wxml,wxss}`、`pages/routes/index.wxss`、README 的 diff 中还包含此前已获父代理认可的云冈/视觉工作（本任务未触碰其逻辑）；本任务相关 hunk 均含 `introError` / `musicError` / `musicFailed` / `panel-note` / `intro-error` / cdnBases 第 4 host 标识。完整 diff 见 `temp/qa/city-intro-music-fix-20260915-review.diff`。

### 行为契约（修复后）

- 城市开场：失败→可见文案含失败 host 与平台错误码→按钮变重试→重试从头扫 4 个镜像→任一镜像 canplay 即恢复并清错。错误不隐藏。
- 背景音乐：进页不出声；用户播讲解才起；暂停/离开页面（onHide）即停；开关关闭即停并记住偏好（reLaunch 后保持）；全部镜像失败时面板露出失败态且明确"讲解不受影响"；重开开关重试。
- 无新增音频资源；只使用仓库已有许可音轨（ambient 1-6、cities 16 城）。

---

## 三、验证证据（全部可复查）

1. **回归测试**（项目根运行，全绿）：
   `node miniprogram/tests/{city-intro-regression,route-music-regression,route-runtime-regression,route-source-readiness-regression,app-runtime-regression}.mjs`
   → 输出 `city-intro-regression: ok` / `route-music-regression: ok` / `route-runtime-regression: ok` / `route-display-regression: ok` / `route-source-readiness-regression: ok` / `app-runtime-regression: ok`。
2. **语法/编译**：`node --check` 两个改动 JS 通过；官方 wcc.exe/wcsc.exe 编译 4 个改动视图文件 exit=0（产物 `temp/qa/wechat-compile-20260915/*.v02.js`）。
3. **模拟器端到端**（全程静默：父代理 runtime 补丁 silence 所有 InnerAudioContext + 本任务脚本 play 前 volume=0；报告 `temp/qa/wechat-sim-20260915/sim-fix-verify-20260915-report.json`）13 项通过：
   - 3 城（大同/北京/广州）城市开场正常播放；
   - 全坏镜像下 `introError` 含 `bad-c.invalid` + 平台错误码，WXML 渲染失败行，按钮变「重试播放城市开场」；
   - 重试从头扫镜像并恢复播放（cdnIndex 回 0，播放中）；
   - 进页不自动出声（musicPausedOnEntry=true）；音乐跟随讲解（QA 音量覆写 0）；关闭即停且 storage 持久化；reLaunch 后偏好保持；
   - 音乐 404 露出面板失败态（`.panel-note` 渲染）且讲解不受影响；重开开关恢复。
   - 唯一 FAIL 子项（C5 的 `narPaused===false`）经聚焦复测证实为**测试时序问题**（narration buffering 期间 paused 短暂为 true，4 秒后正常 ticking 无错误），非产品缺陷。
4. **URL 矩阵**（`temp/qa/city-intro-music-url-matrix-20260915.txt`，含 purge 前后两段）：
   - purge 前：suzhou 在 fastly=000/testingcf=403；其余 21 路径三镜像 200；
   - jsDelivr purge 22 路径后（全部 `"status":"finished"`）：suzhou 四 host 全 200；但 yuncheng/beijing/guilin 在 cdn.jsdelivr.net 上又翻 403/000，10 秒后重试回 200——**403 会随边缘缓存淘汰复发，purge 不是持久解**；
   - raw.githubusercontent.com：22/22 全 200，Range 206；云冈 v02 七文件（含 7.3 MB）raw 与 cdn 均 206。
5. **修复前探测**（佐证根因）：`sim-city-intro-music-probe-20260915-report.json`（16 城 loopback 全可播，资源本身完好）、`sim-cdn-path-probe-20260915-report.json`（CDN 路径可播但依赖镜像命中）。

### 未验证项（如实声明）

- **未做真机测试**：手机验收需父代理审核本 diff 后重新生成预览二维码。预览包 `urlCheck:false`，develop 预览不强制白名单，但**体验版/正式版严格校验**，白名单必须先配。
- **未做听感验收**：桌面/模拟器所有音频验证均 volume=0 后 play，只断言加载、进度、开关与音量关系，未也不能声称听感。
- 模拟器 runtime 静音补丁为父代理所装，产品源码无残留（产品代码仅 `music.volume = 0.12`），未解除、未改动。

---

## 四、资源白名单（发布前必配，动作项在父代理）

mp 管理后台「开发管理 → 开发设置 → 服务器域名」，以下**四个**域名全部同时加入 **request 合法域名**（详情 JSON）与 **downloadFile 合法域名**（音频）：

1. `https://cdn.jsdelivr.net`
2. `https://fastly.jsdelivr.net`
3. `https://testingcf.jsdelivr.net`
4. `https://raw.githubusercontent.com` ← 本次新增

少配任何一个，轮换到它时即静默失败（白名单域名数不占 `<image>` 资源）。

## 五、必要外部资源变更

- **无新增音频/稿件资源**；云冈文稿/地图/音频保持原样（已认可）。
- 已执行：jsDelivr purge 缓存刷新 22 个路径（16 城开场 + 6 ambient），全部 `"status":"finished"`。性质为缓存刷新，非发布；与 phone-assets 任务先例一致。

## 六、遗留风险与长期建议（给父代理决策）

1. **jsDelivr 403 会随缓存淘汰复发**（本次 purge 后已实测复现于其它路径）。镜像轮换 + raw 兜底把单点失败降到需要"四 host 同时不可达"，但 jsDelivr@gh 大仓库模式本身不可持续。长期建议：音频迁出 jsDelivr@gh 大仓库（例如按版本拆仓库、或迁到支持 Range 的对象存储/R2），再把 cdnBases 换成新源。
2. `workers.dev` 副本陈旧（yungang v02 404）且无 Range，不要启用；`github.io` 镜像超 Pages 1GB 上限，不要启用。
3. 真机复测步骤（父代理审核 diff 后）：① 配齐四域名白名单（体验/正式版）；② 重新生成预览二维码；③ 手机验证：城市列表→各城市「播放城市开场」（至少抽大同+苏州+一个此前未缓存城市）、路线页播讲解时背景音起、暂停/离开即停、开关关闭后 reLaunch 仍关、断网或镜像全坏时两个页面失败态文案可见可重试。

## 七、合规记录

- 未 git 提交/推送/发布；工作区保持脏，未清理；未触碰 `data-expansion/longrun-20260915` 与云冈已认可稿件。
- 桌面 QA 未新开 GUI/焦点/screen2，仅后台连接既有 DevTools（ws://127.0.0.1:9420）；未关闭用户其他应用声音。
- 凭证仅走环境变量，未打印/复制/检查。
