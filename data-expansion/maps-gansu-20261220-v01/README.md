# 甘肃三城路线图 · 2026-12-20

生产数据取自 [route-layout.json](../../data/route-layout.json)。小程序通过 node scripts/build-miniprogram-data.mjs 生成相同站序，Web 直接加载布局文件。运行 node qa-smoke.mjs 校验站数、坐标与示意属性。

- [首批示意稿](pilot/evidence.md) 保留 Kimi 的三个原始方案。丹霞采用景区区间车提示，武威市博物馆不标楼层。接入时精简现场提示并保留七彩虹霞台全名。
- [关城地理稿](fort/evidence.md) 取代首批关城示意稿。五站均为地物代表点。站位、出入口、可通行路线未做现场核验。桌面端与小程序的虚线仅示讲解次序。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，遵循 ODbL 1.0。随附原始快照供离线复算。
- [其余路线](batch/evidence.md) 采用示意点。schematicPoints 表示画布位置，不可换算成经纬度。legModes 记录段落类型。替换为地理图前需核实逐站位置、道路和开放条件。

原始交付记录保留初稿，生产布局以 data/route-layout.json 为准。验收时修正白塔寺末站为遗址广场、黑水国第二站为城垣遗址，补充开放限制和馆内提示。
