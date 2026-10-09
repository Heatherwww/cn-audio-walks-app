# -*- coding: utf-8 -*-
import json, io

p = "data-expansion/parallel-20260917/writing/checkpoint.json"
with io.open(p, encoding="utf-8") as f:
    cp = json.load(f)

unit = {
    "unit": "华严广场放大壁藏制作 2026 当前状态复核（台账未决项/waiting_inputs 的不阻塞研究单元；研究区记录，不动待审产物）",
    "when": "2026-10-08",
    "inputs": [
        {"path": "data-expansion/parallel-20260917/writing/datong-city/datong-city-full-guide-20261008-v09.md", "sha256": "30b9fb6d68618eeb6beb9d3ae2589372512f30ec5170cfe0c838679bd4438195", "note": "仅核对 3.5 现行句与未决项记录，未改动"},
        {"path": "data-expansion/parallel-20260917/writing/datong-city/dynamic-info-entrance-recheck-20260922-v01.md", "sha256": "27a9261e57c60f926058dac667c662d9b3658ebdf018d78537f88ee302ea41ad", "note": "前次动态信息复核（2026-09-22），本次为其未决项的当前窗口续查"}
    ],
    "outputs": [
        {"path": "data-expansion/parallel-20260917/writing/datong-city/huayan-plaza-enlarged-recheck-20261008-v01.md", "sha256": "c372562625f96712091436e0fb4be9ea2e09c64a04bbe83c2eb8f1675e2ef248"}
    ],
    "result": "第十五轮：两任务文件全量重读（hash 未变）；目录扫描确认无新主审/新评估/新中断草稿（text-eval 仍 v03、visual-eval 仍 v05、主审仍 0923-v02，均已处置）。执行不阻塞研究单元：黄金周窗口复核华严广场放大壁藏制作 2026 当前状态。实际经查渠道：必应×2（结果污染）、搜狗×4（至验证码 23:01）、360×6、携程直连（验证码）。新获摘要级旁证按时点推进：设施通称'天宫阁'（澎湃 2023 称'大同地标建筑华严广场天宫阁'）；抖音 2025-10-09 访客帖显示 2025 黄金周在现场（'按7倍比例放大'）；携程游记页 2026-07-28 与 meet99 地图页 2026-08-12 两条 2026 时点汇编仍将'天宫阁楼'列为广场组成；全部可查描述中无拆除/撤展记录。比例说法冲突（7倍/数十倍）不采用。证据等级判断：2026 时点来源均为摘要级/汇编级未开原文，不足以把'今天仍在'升级为正文断言；v09 3.5 保守句复核仍然成立，无需改动（hash 未动）。waiting_inputs 条目保留并附记新旁证时点。检索覆盖声明仅限本轮实际查过渠道。"
}
cp["completed_units"].append(unit)

for w in cp["waiting_inputs"]:
    if "华严广场" in w.get("dependency", ""):
        w["dependency"] = "华严广场放大壁藏制作 2026 年当前展出状态的官方/现场级更新来源（H4 为 2024-08；2026-10-08 复核新获摘要级旁证：抖音 2025-10-09 访客帖、携程游记页 2026-07-28、meet99 地图页 2026-08-12，均未开原文，不独立支持；设施通称'天宫阁'，无拆除记录；详见 huayan-plaza-enlarged-recheck-20261008-v01.md）"

cp["rules_read"].append({
    "path": "（2026-10-08 第十五轮复验，hash 逐一复算未变）",
    "sha256": "parallel-writing-prompt.txt=4f49d93f396fd7b0b6059880a23d75f4bc6ae8f49ce7a2500b5393d2d55b3780；parallel-dispatch-policy-20260917.md=f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0；产物复算：v09文稿=30b9fb6d68618eeb6beb9d3ae2589372512f30ec5170cfe0c838679bd4438195、v05提案=5b097c3df87351417b1de6de8cc72023c4f192d0aac1b75f49c35db0008ad617，均一致",
    "ack": "第十五轮按指示全量重读 parallel-writing-prompt.txt（727 行一次读完）与 dispatch-policy 全文；目录扫描：主审最新仍 20260923-v02、text-eval 最新仍 v03（已处置）、visual-eval 最新仍 v05（已处置）、旧 visual 无新文件、editorial 仍 v15、本目录无新中断草稿。无新反馈可修；页面层接入未获授权；L4 外部阻塞依旧。按规则 10 对台账未决项执行当前窗口的研究区复核（不阻塞、不改产物），其余 waiting_inputs 维持。"
})

cp["notes"] += " 2026-10-08 第十五轮：全量重读任务两文件（hash 未变）；扫描确认无新主审/新评估/新草稿。完成不阻塞研究单元——华严广场放大壁藏制作 2026 当前状态复核（huayan-plaza-enlarged-recheck-20261008-v01.md=c3725626…）：设施通称'天宫阁'获多源确认，时点推进至 2026-08 汇编仍列为广场组成、2025-10 黄金周访客帖显示在现场，无拆除记录；但 2026 来源均为摘要级/汇编级未开原文，不升级正文断言；v09 3.5 保守句维持不变。文稿 v09、提案 v05、共享源码、旧 longrun、其他通道目录均未改；未读密钥；后台静音未开可见 GUI；云冈未触碰。"

cp["writtenAt"] = "2026-10-08"

with io.open(p, "w", encoding="utf-8", newline="\n") as f:
    json.dump(cp, f, ensure_ascii=False, indent=2)
print("round15 checkpoint updated; completed_units =", len(cp["completed_units"]))
