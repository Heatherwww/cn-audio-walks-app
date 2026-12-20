# DW 插画接续 · 给 DW 的 Prompt（复制即用）

> 用途：Kimi 额度用尽时，Heather 手动让 DW 继续生成路线插画。DW 会话每天自动关闭，所以 prompt 自带全部上下文，新会话也能直接开工；所有产出落 Google Drive，Kimi 回来后按 MANIFEST 收稿。
> 版本：v01（2026-12-04 写）。路线插画完成后，同结构可复用到其他图片任务（城市封面等）。

## Prompt 正文（复制下面整段发给 DW）

```
山河听路项目的路线插画接续任务。先看这些文件获取全部上下文（用你沙盒里的 skynet-base gdrive 工具从 Drive「山河听路」树读取）：

1. 山河听路/README-协作指南.md —— 交付协议（重点看「交付协议 v02」和「防丢失·增量上传」两节）
2. 山河听路/山河听路-agent交付/illustrations/v01/插画逐项状态-v01.csv —— 112 项逐项状态：26 张已完成、14 张失败（GPT Image 模型不可用）、72 张未调用
3. 山河听路/山河听路-agent交付/illustrations/v01/MANIFEST.json —— v01 交付格式范本
4. 山河听路/山河听路-agent交付/illustrations/v01/png/ 里已完成的 26 张 —— 风格基准，新图要和它们一致

任务：继续生成 csv 里所有「未完成/失败」的路线插画（86 项），从失败项开始。风格、构图、色调对齐 v01 已完成的 26 张。如果 GPT Image 模型仍不可用，明确回复不可用并停止，不要换其他模型糊弄。

交付规则（硬性）：
- 交付到 Drive 山河听路/山河听路-agent交付/illustrations/v02/，结构：png/ + 插画逐项状态-v02.csv + MANIFEST.json
- 每生成一张立即上传（不要攒到最后）；csv 状态表每 5 张滚动更新上传一次；沙盒每天会被清空，任何东西只留沙盒等于没做
- 文件命名沿用 v01：山河听路-<routeId>-路线插画-20261204-v02.png
- 收尾时 MANIFEST.json 列出每个文件的路径/字节/SHA256/对应 routeId/状态，并抽查 3 个文件从 Drive 下载回核 SHA 后把结果写进 MANIFEST
- 会话里只汇报：完成数、失败数（含原因）、交付路径。不要贴图正文

如果中途配额或时间不够：把当前状态表原样上传（标 partial: true），会话里说明断点，之后新会话会从这里续跑。
```

## Kimi 回来之后（对 Kimi 说一句即可）

> 「DW 插画 v02 已交付到 Drive，收一下」

Kimi 会做：前台同步 Drive → 读 `illustrations/v02/MANIFEST.json` → 抽验 SHA → 与 v01 状态表 diff → 接入 `data/stop-images` 或对应配图链路 → QA → 汇报。若 DW 标了 partial，Kimi 按状态表整理断点，下次 prompt 从断点续。

## 注意

- DW 新会话是空沙盒，但它的 gdrive 工具能直接读 Drive，所以 prompt 里不给绝对文件内容、只给 Drive 路径——这是有意为之，省 token 也避免复制走样。
- v01 的 14 张失败项原因全是 `DW cannot use GPT Image 2.5 Sunburst on Compass yet`，模型没恢复时不要反复试，浪费配额。
