# 验收与分歧
2026-12-19 初审。接受地图断点、点位重叠，绘制半径实际 21。封面走 CDN，校验源图与 CDN 映射。Web 快速切站复现旧请求抢回播放。
2026-12-19 G01 接受两条交通表述风险，武威取消未经验证的室内里程，张掖明确乘车。未采纳地图无法渲染的结论。miniprogram/miniprogram/data/routes.js 中提供 xy，pages/route/index.js 使用示意图。请 G02 核实。
2026-12-19 G02 已复核，示意图可用，Web 已补提示。两端加入 20 秒无进度超时处理。两处 Web 调用均传入时长。整线缺段时明确提示停止，避免自动跳过讲解把游客引往下一站。
2026-12-19 G03 验收通过。Kimi 新增 scripts/mini-playback.test.mjs 五个测试，Codex 独立复跑 5/5 通过，纳入 publish-app.mjs 发布前检查。真实微信运行环境、网络请求和画布待真机验收。
2026-12-19 F01 本地验收。接入前 qa-smoke 报出缺少的 18 条路线，接入后通过。FFmpeg 解码 111 个新文件，792 段脚本文本逐段匹配。20 城、120 线、603 站。通过 validate-expansion、check-template-coverage、qa-smoke 及 7 项 Node 测试。没有上传、提交或合并。
