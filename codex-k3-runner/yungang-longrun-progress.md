# 云冈长程任务进度 · 2026-09-15

## 状态:收尾(报告撰写中)

## 完成项
- 读取父代理审查 `data-expansion/editorial/yungang-map-parent-review-20260915-v01.md`(含 00:37 追加与独立地理核对补充)。
- 读取前序集成报告 `data-expansion/editorial/yungang-map-integration-20260915-v01.md`。
- 确认前一 integrate 任务已退出(retry-state completed/exit 0,无残留进程),本任务串行启动,无并发编辑。
- 独立重跑三套 QA 验证现状基线:全绿,不采信前序报告。
- **地图审美打磨(父代理条目5收口)**,双渲染器同步修改,真实几何/layout 零改动:
  - 崖线:真实崖线北侧(上坡)加固定世界宽度砂岩 wash 带(3层 0–4/4–8.5/8.5–14 米,alpha 0.10/0.06/0.035,rgba(168,130,88)),刻线加确定性长度变化;纯属符号层,无虚构地形/高程。
  - 洞窟带:窟点改南向半圆龛(半径 2.4 米,深色 #6f5b45),成排即窟带;编号仍仅放大显示。
  - 路线衬边:朱砂路线下加纸色宽衬边(review 4.6px / native 4.8 fit 单位),从步道网中托出路线。
  - 配色统一:纸底 #f7f4ec→#f1ede3、水 #b3c4cd+岸线 #8ea7b3、绿地 #dfe5d3、建筑 #dfd8c6/#c8bfa9、步道 #b0a89a、崖 #b08a5e+#c4a37e、路线 #a83d31 不变;署名"approximate"→"约略";评审页地名标签加纸色 halo;站名色统一 #33413d。
- **截图自查发现并修复两个真实缺陷**:
  1. 缩放/平移后原生站名标签越出画布(390 panzoom "入口山崖"被切):geoStationLabel 原以 css 边界在 fit 空间裁剪,缩放时失效。修复为以可见 fit 窗口(vx0=-mv.ox/mv.scale 等)裁剪;屏外盘跳过标签;fallback 槽位加翻侧+钳位;地名/窟号同样加可见窗口判定。评审页(屏幕空间)同步补翻侧钳位与出界跳过。
  2. 站名与窟群标签"鬼影"重叠(probe 脚本复现 → toDataURL 原始位图确认 → fillText 插桩定位:"中 5-13窟"(164.36,56.37) 与 "第 9-13 窟"(161.19,54.61) 重叠):根因为地名标签先画先占位、站名 pass1 容忍重叠。修复:两渲染器站名槽位先于地名标签预留(native geoStationLabel 加 dry 干跑存 m.slot;评审页 markerScr 第一遍算槽存 m.lab 预留 rect),地名/窟号随后避让,最后统一绘制。原生 halo 线宽改 3/mv.scale(原 fit 单位 3 在 2x 缩放变 6css px 淹没细笔画)。
- **修复后三套 QA 全部重跑全绿**(native 75 断言 + review 113 断言 + 预览回归),含 datong-city 旧真实地理路径与 xuankong-temple 示意图路径回归、101 文件冻结基线 100/101 不变(仅 yungang.json 授权 layout 差异逐字段验证)、v02 音频 8 文件哈希一致。
- 截图逐张复查通过:375/390 默认、stop3 选中、panzoom-stop3、zoom3、两个 fallback;鬼影与裁切已消失。

## 当前项
- 撰写最终 handoff 报告与 result.json。

## 下一步
- 交付,等待父代理复审。

## 测试失败(过程记录,均已修复)
- native QA "zoom reveals gated labels" 断言失败:原纯计数代理失效(屏外盘标签现在被正确跳过,总数下降)。改为语义断言(放大后出现 东/中/西/云冈堡 或默认没有的纯数字窟号);geoDebug.labels 增加 `t` 文本字段(三处 labelRects.push 加 rr.t=),NSTATE 加 dbgLabelTexts。属有意调整,报告已说明。
- 两个 QA 的像素探针常量更新到新配色(native water 179,196,205 / ivory 247,244,236 / green 223,229,211 / building 223,216,198;review water 179,196,205)。属有意调整。
- 预览回归在标签重排后补跑:ALL ASSERTIONS PASSED。

## 关键哈希(2026-09-15 最终)
- `miniprogram/miniprogram/pages/route/index.js` = e32a1bb88f726854ff8442630d6270f63383244f2b1b6bdbada41ad4a70824e3
- `temp/qa/gen-route-review-20260914-v03.mjs` = 3f2044f4629d87f01ac3e910a52f02f37043eb2d66bf2657d8fea1c274cea102
- `temp/qa/route-review-20260914-v03.html` = 495a6a5ebb2ba9914bc126a6e62b8765ea5cc75087325f7e0d6f14dc914cd0f9
- `miniprogram/miniprogram/data/routes.js` = 4447377c239ef9b2d9c8a12e14e0b949f13d2d2efb7616e023dcf3175675befe(=基线,未变)
- `miniprogram-data/yungang.json` = c208f742a92f1714d58bc4d55ab50e6952d9d639ae6c06fb95f4eb9de60861b8(本轮未动)
- `data/geo-source/yungang-geo-20260915.json` = 0fd020bf2ff0bde4a1fd018043ed78fb4ade5df09d36a8abee9abbc0df422148(未变)
- `data/route-layout.json` = de3b66f9fe7c1a888dff2d9dafb20949a3c569c8aab1a94934aec3584ca8c54c(未变)

## 文件路径
- 原生页面:`miniprogram/miniprogram/pages/route/index.js`
- 评审页生成器:`temp/qa/gen-route-review-20260914-v03.mjs` → `temp/qa/route-review-20260914-v03.html`
- 地理数据:`data/geo-source/yungang-geo-20260915.json`
- 原生布局投影:`scripts/yungang-native-layout-20260915.mjs` → `data/route-layout.json` → `miniprogram-data/yungang.json`
- QA:`temp/qa/qa-native-geo-20260915-v01.mjs`、`temp/qa/qa-route-review-map-20260915-v02.mjs`、`temp/qa/qa-route-20260914-v03.mjs`
- 排障工具(保留):`temp/qa/probe-label-rects-20260915.mjs` 及 probe-*.png
