# 云冈微信开发者工具实测验证 · 2026-09-15 v01

任务：仅云冈；k3/max；在实际微信开发者工具环境中验证（编译 + 如服务可用则模拟器自动化）；不提交不发布；文稿 v04 与音频 v02 冻结；后台运行、不开可见窗口、禁 screen2 截屏。前序上下文：`yungang-longrun-handoff-20260915-v01.md`（长程收尾）、`yungang-map-zoom-fix-20260915-v01.md`（缩放缺陷修复终审收口）。上一轮尝试以 provider.connection_error 结束（非 429/认证/策略），本轮为授权的一次受控继续。本文如实区分三层证据：**原生编译器（已取得）/ IDE 模拟器（受阻，见 §6）/ 真机（未发布，不做）**。

## 1. 范围与授权（未扩大）

- 本轮**零代码改动**：三套 QA 全绿、原生编译器全部通过、未发现新缺陷，"发现具体缺陷才修"的触发条件未满足。
- 产出仅为：编译产物与日志（`temp/qa/wechat-compile-20260915/`，temp/qa 为既有测试区）、QA 报告 JSON 与截图重生成（同名覆盖，URL/路径不变）、本报告。
- 冻结复核：QA 内置 101 文件基线守卫通过（100/101 不变，唯一偏差仍为前序授权的 yungang.json layout-only）；音频 v02 八文件哈希校验通过（§5）。
- 无 git 提交、无发布、无可见窗口操作、无凭证读取（设置状态仅读 `security` 标志位，登录态不读凭证存储）。

## 2. 开发者工具环境勘察（仅支持 API / 设置标志，未启动 GUI）

安装：`C:\Program Files (x86)\Tencent\微信web开发者工具`（2025-08-25 构建；`cli.bat` / `wechatide.cmd` 在位；项目 `miniprogram/project.config.json` appid wx5fc91a46bdb35b52、libVersion 3.8.0 与任务书一致）。

CLI 实现勘察结论（直接读 `resources/app.asar.unpacked/js/common/cli/index.js`，1.05MB，未重复父代理卡住的 `cli.bat --help` 启动）：

- CLI 命令面：`islogin / login / open / preview / upload / auto / auto-preview / auto-replay / quit / cache / build / test / engine / cloud`。
- **关键机制**：CLI 自身起 HTTP 服务（默认 3799 起），随后 `checkIDEStatus` → 若 IDE 离线则 `launch-ide` 直接 **spawn `微信开发者工具.exe` GUI**，等待 IDE 回调上报其 HTTP 端口，再经 `http://127.0.0.1:<port>` 下发命令。即：**IDE 不在运行时，任何实质 CLI 子命令（含 islogin）都会拉起可见 GUI 窗口**——在本任务"后台运行、不在未知屏幕开窗口"约束下不可由本代理执行。
- 父代理 `cli.bat --help`（exec26098）无输出的原因已定位（不重复启动）：安装根目录**无 node.exe**，根 `cli.js` 的备用路径不可用；而 `cli.bat` 的 Electron run-as-node 引导本身可用（`scripts/preview-miniprogram.ps1` 同源）。`--help` 卡住不影响结论——帮助文本只证明 CLI 可用，不证明 IDE 连接。

服务 / 登录状态（支持 API 实测）：

| 项 | 状态 | 证据 |
| --- | --- | --- |
| IDE 进程 | **未运行** | `tasklist`/`wmic` 无 `微信开发者工具.exe`（系统中仅有消费者微信 WeChat.exe/WeChatAppEx.exe，与开发工具无关） |
| 服务端口设置 | **已启用**，端口 64161 | 用户数据 `WeappLocalData` 设置 JSON 的 `security.enableServicePort=true`（仅读该标志位，未dump任何其他内容） |
| 端口监听 | **无**（IDE 未起，64161 无监听） | `netstat` 无 64161 |
| 登录态 | **未知，无法在 IDE 离线时经支持 API 查询**（`islogin` 走 IDE HTTP 服务；凭证存储未读取） | CLI 源码路径核实 |
| 自动化票据 | 不可用（`security.allowGetTicket=false`） | 同上设置文件 |

## 3. 实际微信编译器验证（本轮核心增量证据）

使用安装内**官方独立编译器**（非浏览器桩）：`resources/app.asar.unpacked/node_modules/wcc-exec/wcc.exe`（Wechat WXML Compiler, core v0.5vv_20211229_syb_scopedata, cli 20230804）与 `wcsc.exe`（WeChat Stylesheet Compiler v0.4me_20200724_db）。

**WXML（wcc 实际调用，全部 exit 0）：**

| 文件 | 产物 | 大小 |
| --- | --- | --- |
| pages/route/index.wxml | temp/qa/wechat-compile-20260915/pages_route_index.wcc.js | 57,112 B |
| pages/cities/index.wxml | pages_cities_index.wcc.js | 44,787 B |
| pages/routes/index.wxml | pages_routes_index.wcc.js | 42,600 B |

产物为真实 glass-easel 代码生成（`__wcc_version__='v0.5vv_20211229_syb_scopedata'` 头），route 页产物含画布/站点卡/音频相关节点（3 处匹配）。

**WXSS（wcsc `-js -lc` 带 lint 实际调用，全部 exit 0，lint 零告警）：**

| 文件 | 产物 | 大小 |
| --- | --- | --- |
| app.wxss | app.wcsc.js | 4,582 B |
| pages/route/index.wxss | pages_route_index.wcsc.js | 10,163 B |
| pages/cities/index.wxss | pages_cities_index.wcsc.js | 4,815 B |
| pages/routes/index.wxss | pages_routes_index.wcsc.js | 4,872 B |

**JS：** IDE 内完整 JS 管线（es6:true 转译 + 压缩）为 IDE 内部过程，无支持的独立入口；本轮取得语法层证据：`node --check`（v24.14.1）5/5 通过（app.js、data/routes.js、pages/{cities,route,routes}/index.js）。route/index.js 含 ES6 语法（箭头函数/const/模板串等 305 处），与 `project.config.json` `es6:true` 转译设置匹配；真机/模拟器内的转译+注入执行证据仍待 IDE 层（§6）。

**编译层结论：云冈 route 页（及全项目 3 页）的 WXML/WXSS 经真实微信编译器编译零错误零 lint 告警。** 这是编译器证据，不构成模拟器/真机渲染证据。

## 4. 测试层复跑（无头浏览器近似，如实标注非微信验证）

最终冻结代码全量重跑，全部通过，未发现新缺陷：

- `temp/qa/qa-native-geo-20260915-v01.mjs` → `native-geo-20260915-v01-qa-report.json`：**133/133**（375×812 与 390×844；canvas/dpr、捏合缩放/拖动/复位、zoom3 下选中 2/3/4 环感知间隙、缩放平移后真实 CDP 点击命中 stop-02/stop-04、1/3/6 章节绑定、70.704s 起播、回退路线回归、101 文件冻结基线、音频哈希）。
- `temp/qa/qa-route-review-map-20260915-v02.mjs` → `route-review-map-20260915-v02-qa-report.json`：**121/121**（站点↔地图同步、缩放控件列无标记遮挡四态、文稿章节）。
- `temp/qa/qa-route-20260914-v03.mjs` → `route-20260914-v03-qa-report.json`：**50/50**（文稿/章节/元信息回归，含设置面板与错误态截图）。
- 截图重生成（近似层，同名覆盖）：`temp/qa/native-approx-20260915-v01-*.png` 14 张（10:33）、`temp/qa/route-review-map-20260915-v02-*.png` 10 张（10:35）、`route-20260914-v03-*.png` 若干。**这些是近似层截图，不是微信模拟器截图**（§6）。

**本地回环音频（桌面 devtools 路径）HTTP 层实测**：`app.js` 逻辑为桌面 devtools 使用 `http://127.0.0.1:8777/`；实测 `intro.mp3` 与 `stop-03.mp3` 经回环服务器返回 200、`Content-Type: audio/mpeg`、支持 Range（714,754 B / 7,847,436 B）。模拟器内 InnerAudioContext 实际出声证据仍待 IDE 层；真机 CDN 未发布，不声称真机通过。

## 5. 关键哈希（本轮复核，与冻结最终态逐值一致）

- `miniprogram/miniprogram/pages/route/index.js` = `ab828902aa6b222477e5161d75e6c3c809c11f9e438edeb4179a5359d4a1d323`（= 缩放修复报告 §6 最终态，本轮未动）
- `miniprogram/miniprogram/data/routes.js` = `4447377c…675befe`、`miniprogram-data/yungang.json` = `c208f742…60861b8`、`data/route-layout.json` = `de3b66f9…a8c54c`、`data/geo-source/yungang-geo-20260915.json` = `0fd020bf…422148`（均未变）
- 音频 v02 八文件由 QA 基线守卫哈希校验通过（与长程记录 §5 一致）

## 6. 三层验证矩阵与剩余阻塞（如实）

| 能力 | 原生编译器（wcc/wcsc/node） | IDE 模拟器自动化 | 真机 |
| --- | --- | --- | --- |
| WXML/WXSS/JS 编译 | **通过（本轮实际调用）** | 阻塞（IDE 未运行） | 未做（未发布） |
| route 页加载 / canvas·dpr / 捏合·拖动·复位 / 2·3·4 选中环间隙 / 1·3·6 章节 / 开场独立 / 转写折叠·底部播放器 | 不适用（渲染行为层） | **阻塞**（近似层 133+121+50 全绿，但非微信证据） | 未做 |
| 控制台错误 / 模拟器截图 | 编译零错误零告警 | **阻塞**（需自动化连接） | 未做 |
| 音频 | — | 回环 HTTP 层已实测 200/Range；模拟器内播放**阻塞**；CDN 真机**未发布** | 未做 |

**阻塞项精确说明（父代理 screen1 操作即可解除）：**

1. **唯一硬阻塞：IDE 未运行。** 本代理受"不开可见窗口/screen2 禁止"约束，不能自行 spawn `微信开发者工具.exe`（CLI 任何子命令都会拉起 GUI，落屏未知）。
2. **父代理/用户在 screen1 的操作**：双击启动微信开发者工具 → 如需登录则扫码 → 打开项目 `C:\Users\heather.wang\Documents\cn rivers\miniprogram` → 保持窗口运行即可（服务端口 64161 已在设置中启用，无需再开）。
3. **解除后可立即后台执行的后续（无需再可见操作）**：`cli.bat islogin` 核实登录 → `cli.bat auto --project <项目路径> --auto-port 9420` 进入自动化模式 → miniprogram-automator 连接执行模拟器内点选/捏合/截图/控制台采集。所有脚本与命令面已核实存在。
4. 本报告不声称全部任务完成：模拟器交互与真机两项仍开放，等待上述一次性可见操作。

## 7. 变更文件清单

- **代码/数据：零变更**（无缺陷触发修复；哈希见 §5）。
- 新增产物：`temp/qa/wechat-compile-20260915/`（7 个编译产物 + 7 个日志，共 14 文件；temp/qa 为既有测试区）。
- 重生成（同名覆盖）：三套 QA 报告 JSON 与 §4 所列截图。
- 本报告：`data-expansion/editorial/yungang-wechat-validation-20260915-v01.md`。

## 8. 边界声明

- 从未把无头浏览器（wx 桩）当作微信验证；三层证据在 §6 矩阵中分列。
- 未读取任何凭证文件/凭证存储；服务端口状态仅读设置标志位。
- 未启动任何 GUI；未截整屏（screen2）；未动其他 95 条路线；未提交、未上传、未发布。
- 编译器证据的局限：wcc/wcsc 为独立编译器出口，与 IDE 内"预览/真机调试"全管线（含 JS 转译注入、基础库 3.8.0 运行）不等价；等价证据需 §6.2 的一次性可见操作后在模拟器层补齐。
