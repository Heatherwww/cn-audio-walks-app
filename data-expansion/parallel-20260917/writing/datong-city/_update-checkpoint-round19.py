# -*- coding: utf-8 -*-
"""Round 19 checkpoint update: rules_read entry + notes line. No new completed_units (no new inputs)."""
import json, hashlib, io, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

CKPT = "data-expansion/parallel-20260917/writing/checkpoint.json"


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


prompt_h = sha("codex-k3-runner/parallel-writing-prompt.txt")
policy_h = sha("codex-k3-runner/parallel-dispatch-policy-20260917.md")
v09_h = sha("data-expansion/parallel-20260917/writing/datong-city/datong-city-full-guide-20261008-v09.md")
v05_h = sha("data-expansion/parallel-20260917/writing/datong-city/map-dt-c-map-p01-p03-proposal-20261008-v05.md")
recheck_h = sha("data-expansion/parallel-20260917/writing/datong-city/huayan-plaza-enlarged-recheck-20261008-v01.md")

assert prompt_h == "4f49d93f396fd7b0b6059880a23d75f4bc6ae8f49ce7a2500b5393d2d55b3780", prompt_h
assert policy_h == "f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0", policy_h
assert v09_h == "30b9fb6d68618eeb6beb9d3ae2589372512f30ec5170cfe0c838679bd4438195", v09_h
assert v05_h == "5b097c3df87351417b1de6de8cc72023c4f192d0aac1b75f49c35db0008ad617", v05_h
assert recheck_h == "c372562625f96712091436e0fb4be9ea2e09c64a04bbe83c2eb8f1675e2ef248", recheck_h

with open(CKPT, encoding="utf-8") as f:
    d = json.load(f)

assert len(d["completed_units"]) == 13
assert len(d["rules_read"]) == 24

d["rules_read"].append({
    "path": "（2026-10-09 第十九轮复验，hash 逐一复算未变）",
    "sha256": (
        f"parallel-writing-prompt.txt={prompt_h}；"
        f"parallel-dispatch-policy-20260917.md={policy_h}；"
        f"产物复算：v09文稿={v09_h}、v05提案={v05_h}、广场复核记录={recheck_h}，均一致"
    ),
    "ack": (
        "第十九轮按指示全量重读 parallel-writing-prompt.txt（727 行一次读完）与 dispatch-policy v03 全文；"
        "目录扫描：主审最新仍 20260923-v02（2026-09-23 21:02，第十三/十四轮已处置）、"
        "text-eval 最新仍 v03（2026-10-08 10:01，第十四轮已处置）、"
        "visual-eval 最新仍 v05（2026-10-06 17:36，第十四轮已处置）、"
        "旧 visual 仍 2026-09-17 无新文件、editorial 仍 v15（2026-09-24）、"
        "本目录最新文件为第十八轮 checkpoint 脚本（2026-10-08 23:16），无新中断草稿。"
        "无可抢占新输入；华严广场 2026 状态复核 10-08 晚刚完成（覆盖当前黄金周窗口），重复检索属 churn，"
        "本轮不新增研究单元、不新增 completed_units；"
        "页面层接入未获授权、L4 外部阻塞依旧，waiting_inputs 维持。"
    ),
})

d["notes"] += (
    " 2026-10-09 第十九轮：全量重读任务两文件（hash 复算未变）；"
    "扫描确认无新主审/新评估/新中断草稿（主审仍 20260923-v02、text-eval 仍 v03、visual-eval 仍 v05、"
    "旧 visual 仍 9-17、editorial 仍 v15、本目录最新为第十八轮脚本）。"
    "无可抢占输入，不新增实质单元，completed_units 维持 13。"
    "文稿 v09（awaiting_parent_review）、提案 v05、广场复核记录、共享源码、旧 longrun、其他通道目录均未改；"
    "未读密钥/会话日志；后台静音未开可见 GUI；云冈未触碰。"
)

d["writtenAt"] = "2026-10-09"

with open(CKPT, "w", encoding="utf-8") as f:
    json.dump(d, f, ensure_ascii=False, indent=1)
    f.write("\n")

with open(CKPT, encoding="utf-8") as f:
    d2 = json.load(f)
assert len(d2["completed_units"]) == 13
assert len(d2["rules_read"]) == 25
assert "第十九轮" in d2["notes"]
print("checkpoint round-19 written OK; rules_read:", len(d2["rules_read"]), "; completed_units:", len(d2["completed_units"]))
