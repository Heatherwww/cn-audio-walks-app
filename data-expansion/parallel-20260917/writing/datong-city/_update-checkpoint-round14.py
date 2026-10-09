# -*- coding: utf-8 -*-
import json, io

p = "data-expansion/parallel-20260917/writing/checkpoint.json"
with io.open(p, encoding="utf-8") as f:
    cp = json.load(f)

cp["latest_complete"]["map_proposal"] = {
    "path": "data-expansion/parallel-20260917/writing/datong-city/map-dt-c-map-p01-p03-proposal-20261008-v05.md",
    "sha256": "5b097c3df87351417b1de6de8cc72023c4f192d0aac1b75f49c35db0008ad617",
    "status": "proposal / awaiting_parent_review（父代理 20260923-v02 地图意见 DT-C-MAP-P01/P02/P03 定点整改：不透明盘底+末位重绘、刻度折线行走避让/宁缺跳过、默认态'开场'标签遮盖+道路回补、街道/寺内参考段拆分虚线化、图例四行；四态重拍+16 局部图逐张目检+元素级回归；几何与原 layout 逐点一致，共享源码只读未动；待 visual-eval 按新 hash 独立评估）"
}

unit = {
    "unit": "datong-city 地图提案 v05：父代理 20260923-v02 地图意见（DT-C-MAP-P01/P02/P03）整改、四态重拍与逐张目检（接续本目录 12:13–12:34 中断草稿，核验后续写而非重做）",
    "when": "2026-10-08",
    "inputs": [
        {"path": "data-expansion/longrun-20260915/datong-city/parent-review-20260923-v01.md", "sha256": "fa77d4321f25b849d1a6086446ad7e07f20461cc26a220a4651bad5128b9162b"},
        {"path": "data-expansion/longrun-20260915/datong-city/parent-review-20260923-v02.md", "sha256": "3e00d3e4762da3dcf5d6e8525c6cc04aa3a352b09b0e6f50de59d072f0d6c07d"},
        {"path": "data-expansion/parallel-20260917/visual-eval/datong-city/visual-eval-20261006-v05.md", "sha256": "556189439eb16f62b1d71985c1f1e767ff939041e86cec1fb1957cdd1695d583"},
        {"path": "data-expansion/parallel-20260917/text-eval/datong-city/datong-city-evaluation-20261008-v03.md", "sha256": "654c1e53f0c3d3b3788144e2a7a1c5e7c890d26718109bc76371ac194ae192a0"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-ve-ct-07-proposal-20260922-v04.md", "sha256": "6dc8e3cb16a19c9c3f79e002e8f72d2e9b7cc1d8422a01d3eeb2065282e46ebf"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/map-overlay-harness-20261008-v05.mjs", "sha256": "fc07bfad54de522e94e267cd02fc59fa438d6d15a6ffd083a620f3baa2538ff8"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/map-overlay-shot-20261008-v05.mjs", "sha256": "eff0b1f7dd6ef6e8cf60e5ecff2d36906e96a2df41aa08b615874ecc147075b5"},
        {"path": "data-expansion/longrun-20260915/datong-city/map-source/route-layout-proposal-20260916.json", "sha256": "1cc59532bc10791ec479d6055d7143b02f31cc98482f85834248c6d7a3f7cee9"},
        {"path": "miniprogram/miniprogram/pages/route/index.js", "sha256": "6e011e99efb5338e6fb5acb9d8be13eaa1e64770161cee2ac311ae947f0a3639"},
        {"path": "miniprogram/miniprogram/data/routes.js", "sha256": "4447377c239ef9b2d9c8a12e14e0b949f13d2d2efb7616e023dcf3175675befe"}
    ],
    "outputs": [
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-dt-c-map-p01-p03-proposal-20261008-v05.md", "sha256": "5b097c3df87351417b1de6de8cc72023c4f192d0aac1b75f49c35db0008ad617"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/harness.html", "sha256": "5dd2424fcb93de4fcbf8e5beee00be77ac6a0c37d6432db05a4c06a74554fcd1"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/route-layout-derived-20261008-v05.json", "sha256": "04ec750d2c0b16053ca47ebafc25da2505b550bd22495949c1c4f710c0b49c21"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/proposal-v05-390-default.png", "sha256": "468b661baad29b27f10c27ebba013a6b7be7aa19c0ea7827f43170eeffa386bb"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/proposal-v05-375-default.png", "sha256": "af85c8f86487a2df3024c7e3513fd7d09ea2e989c3bfddcf88e8ef2f1e142d62"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/proposal-v05-390-zoom2-sel2.png", "sha256": "d9ceb72063b427e2e88ff917ac3d92d7f3f80fb00f6beff1e95aa358f91c7f24"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/proposal-v05-375-zoom2-sel2.png", "sha256": "9a75daf58c4c4071ea9b4fadca47f3c8943dee269874655966cbb705fc7e8c49"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/overlay-capture-20261008.json", "sha256": "9cc78f4888ec613f885d3b36850e06ef1c0aff4288937e2622a280b7274df16a"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008/sha256-20261008.txt", "sha256": "（27 项清单，sha256sum -c 全部 OK；四态 JSON、16 张局部图 hash 见该清单）"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/diag-tick-walk-20261008.mjs", "sha256": "c3b79c3b490a7acd9ada951c2c87e78c05106c36d261b1a2ee88a74627be04ed"}
    ],
    "result": "第十四轮：目录扫描发现两项未处置新输入（visual-eval v05 确认 VE-CT-09 更正成立并登记 DT-C-MAP-P01/P02/P03；text-eval v03 评 v08 的 F010–F017 与 DT-C-P030–P037 一一对应、文稿侧 v09 已处置无需再改）与本目录 v05 中断草稿（脚本+四态+16 局部图，12:13–12:34 未入 checkpoint）。按 v11 续写：v03↔v05 脚本 diff 逐段审阅；派生 layout 机器核验（四段与原 routeLegs 逐字节相等、仅分组，原文件 hash 未变）；v03 问题实测复核（tick gap1/a 距3号盘心 6.6px、gap2/a 距4号盘心 3.8px，均<r12）；页面 connector 惯用语对照 index.js:560–573 逐项一致；sha256sum -c 27 项全 OK；四态整图+16 张局部图全部逐张目检——P01 盘内无杂线、'1'无环带透出；P02 默认态'开场'标签遮盖、道路回补连续；P03 寺内段虚线与街道实线可辨、图例四行无溢出（maxX1=303.1）；VE-CT-07 指北针/比例尺、终标记、箭头与缺段标签口径回归一致。不新增地理/史实断言；route_unverified 与 L4 未验证保持；VE-CT-01 保持 open。awaiting_parent_review；待 visual-eval 按新 hash 独立评估。"
}
cp["completed_units"].append(unit)

for o in cp["open_findings"]:
    if o["id"] == "VE-CT-09":
        o["status"] = "fixed_pending_parent（visual-eval-20261006-v05 核实更正成立）"
        o["note"] = "v04 文档更正经 visual-eval v05 全量 diff（31 行）与 19 项 hash 重算核实：变更严格限于更正范围、产物零改动属实；关闭权在父代理"
    if o["id"] == "DT-C-MAP-20260923":
        o["status"] = "fixed_pending_review（提案 v05 已定点处置，待父代理复核）"
        o["note"] = "拆为 P01/P02/P03 三条全部在提案 v05 处置：P01 不透明盘底+末位重绘+刻度折线行走避让（v03 实测 tick 距盘心 6.6/3.8px 入盘已消）；P02 默认态'开场'标签遮盖+道路回补（zoom 不动，VE-CT-01 关联 open）；P03 街道段实线/寺内参考段虚线拆分+图例四行区分（不用'已核'字样，route_unverified 不解除）；VE-CT-08 撤回父代理已接受；页面接入与真机未验证维持"

cp["open_findings"].append({
    "id": "TE-F010–F017",
    "source": "text-eval datong-city-evaluation-20261008-v03（对象 v08）",
    "status": "fixed_pending_review（与 DT-C-P030–P037 一一对应，均已在文稿 v09 定点处置）",
    "note": "text-eval v03 将父代理 0923-v01/v02 八条文字 finding 映射为 F010–F017 并对 v08 核为 open；v09（30b9fb6d…）已处置全部八条（见 v09 单元记录与 C112–C118）；text-eval 对 v09 新 hash 的整稿复看在其通道队列"
})

cp["next_action"] = "①父代理复核文稿 v09（sha256 30b9fb6d…）与地图提案 v05（sha256 5b097c3d…）：到即按 finding 定点修订；②text-eval 对 v09 新 hash 整稿评估、visual-eval 对提案 v05 四态新图独立评估——均在对方通道队列，落盘到即处置；③页面层接入改动（不透明盘底/默认态简化/虚线参考段/图例条/指北针比例尺/终标记/引线拥挤）仍需父代理明确授权，共享 miniprogram 源码只读；④华严广场放大壁藏制作 2026 当前状态来源未决（waiting_inputs）；⑤L4 微信层验证外部阻塞依旧；⑥无新输入时不 churn、不重复评估。"

cp["waiting_inputs"] = [
    {"route": "datong-city", "dependency": "父代理对文稿 v09（sha256 30b9fb6d…）的复核：DT-C-P030–P037 处置是否充分；音频/接入批准", "blocked_work": "新文字 finding 定点修订出 v10；批准后按章节 hash 增量音频"},
    {"route": "datong-city", "dependency": "父代理对地图提案 v05（sha256 5b097c3d…）的复核：DT-C-MAP-P01/P02/P03 处置是否充分；页面层接入授权", "blocked_work": "按新意见修订出 v06；经授权后接入页面层"},
    {"route": "datong-city", "dependency": "text-eval 对文稿 v09 的整稿独立评估（0923-v02 主审要求差异通过与整稿通过分开）", "blocked_work": "如评估有异议再定点修订"},
    {"route": "datong-city", "dependency": "visual-eval 对地图提案 v05 四态新图与文档的独立评估（新 hash）", "blocked_work": "如评估有异议再修提案"},
    {"route": "datong-city", "dependency": "华严广场放大壁藏制作 2026 年当前展出状态的更新来源（H4 为 2024-08；2025-06 抖音摘要级线索不独立支持）", "blocked_work": "3.5 该句升级或维持现场为准口径"},
    {"route": "datong-city", "dependency": "L4 微信模拟器/真机地图验证（外部阻塞：禁开可见 GUI）", "blocked_work": "模拟器层截图验证"}
]

cp["rules_read"].append({
    "path": "（2026-10-08 第十四轮复验：两项未处置新输入已实际读取并处置）",
    "sha256": "规则文件复算与第十三轮一致：prompt=4f49d93f396fd7b0b6059880a23d75f4bc6ae8f49ce7a2500b5393d2d55b3780；dispatch=f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0；guidance-v15=2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023；evaluator-v15=ba0aac90e063472d80cccc0b0ec4d7987db2a7716a7556c1f180332217fc1746；parent-review-0923-v01=fa77d4321f25b849d1a6086446ad7e07f20461cc26a220a4651bad5128b9162b、v02=3e00d3e4762da3dcf5d6e8525c6cc04aa3a352b09b0e6f50de59d072f0d6c07d。新输入：visual-eval-20261006-v05=556189439eb16f62b1d71985c1f1e767ff939041e86cec1fb1957cdd1695d583；text-eval-20261008-v03=654c1e53f0c3d3b3788144e2a7a1c5e7c890d26718109bc76371ac194ae192a0",
    "ack": "第十四轮实际读取：visual-eval v05 全文（VE-CT-09 更正核实成立转 fixed_pending_parent；DT-C-MAP-P01/P02/P03 登记即本单元整改对象；VE-CT-08 撤回父代理接受）与 text-eval v03 全文（对象 v08：F009 fixed_verified；F010–F017 对应 DT-C-P030–P037，v09 已处置，文稿本轮无需再改；route_unverified 扩列知悉）；重读 parent-review-20260923-v02 地图段原文；重读 v04 提案文档与 v03 脚本作基线；检查本目录 v05 中断草稿（12:13–12:34，未入 checkpoint）按 v11 续写而非重做。目录扫描：主审最新仍 0923-v02、旧 visual 无新文件、editorial 仍 v15；文稿 v09 hash 复算未变。"
})

cp["notes"] += " 2026-10-08 第十四轮：完成有边界单元——地图提案 v05（5b097c3d…）及全部产物（v05 harness/shot 脚本、派生 layout、四态 PNG/JSON、16 张局部图、overlay-capture、sha256 清单、只读诊断脚本）。本轮同时处置两项未处置新输入：visual-eval v05（VE-CT-09 更正核实成立→fixed_pending_parent；DT-C-MAP-P01/P02/P03 即本单元）与 text-eval v03（F010–F017=DT-C-P030–P037，v09 已处置，无新增文稿工作）；接续本目录 12:13–12:34 v05 中断草稿，按 v11 核验后续写：脚本 diff 逐段审阅、派生 layout 几何逐点一致机器核验、v03 tick 入盘实测复核（6.6/3.8px）、页面 connector 样式对照 index.js:560–573、sha256sum -c 27 项全 OK、四态整图+16 局部图逐张目检。P01/P02/P03 全部 fixed_pending_review，不自称验收；文稿 v09、共享源码、旧 longrun、其他通道目录均未改；未读密钥/会话日志；后台静音未开可见 GUI；云冈未触碰。"

cp["writtenAt"] = "2026-10-08"

with io.open(p, "w", encoding="utf-8", newline="\n") as f:
    json.dump(cp, f, ensure_ascii=False, indent=2)
print("checkpoint updated; completed_units =", len(cp["completed_units"]), "; open_findings =", len(cp["open_findings"]))
