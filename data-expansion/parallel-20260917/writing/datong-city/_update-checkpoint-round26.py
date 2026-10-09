# -*- coding: utf-8 -*-
"""Round 26 checkpoint update: disposition text-eval v04 (pass, no new findings).

- rules_read +1 (round-26 reread of two task files + full read of eval v04, hashes recorded)
- waiting_inputs: remove the landed item (text-eval review of v09) 6 -> 5
- open_findings: annotate TE-F010-F017 entry with v04 verification outcome
- next_action refreshed; completed_units stays 13 (no text-layer revision needed; no v10)
"""
import json, hashlib, io, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

CKPT = "data-expansion/parallel-20260917/writing/checkpoint.json"
EVAL_V04 = "data-expansion/parallel-20260917/text-eval/datong-city/datong-city-evaluation-20261009-v04.md"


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
eval04_h = sha(EVAL_V04)

assert prompt_h == "4f49d93f396fd7b0b6059880a23d75f4bc6ae8f49ce7a2500b5393d2d55b3780", prompt_h
assert policy_h == "f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0", policy_h
assert v09_h == "30b9fb6d68618eeb6beb9d3ae2589372512f30ec5170cfe0c838679bd4438195", v09_h
assert v05_h == "5b097c3df87351417b1de6de8cc72023c4f192d0aac1b75f49c35db0008ad617", v05_h
assert recheck_h == "c372562625f96712091436e0fb4be9ea2e09c64a04bbe83c2eb8f1675e2ef248", recheck_h

with open(CKPT, encoding="utf-8") as f:
    d = json.load(f)

assert len(d["completed_units"]) == 13
assert len(d["rules_read"]) == 31
assert len(d["waiting_inputs"]) == 6

d["rules_read"].append({
    "path": EVAL_V04,
    "sha256": (
        f"text-eval-v04={eval04_h}；本轮同时全量重读 parallel-writing-prompt.txt={prompt_h}、"
        f"parallel-dispatch-policy-20260917.md={policy_h}；产物复算：v09文稿={v09_h}、"
        f"v05提案={v05_h}、广场复核记录={recheck_h}，均一致"
    ),
    "ack": (
        "第二十六轮扫描发现 text-eval 新评估 v04（2026-10-09 10:09 落盘，178 行），已全文实读。"
        "评估对象 v09 绑定 hash 30b9fb6d… 与本通道实算一致。结论 pass（指示性 95.0，不作验收依据）："
        "DT-C-P030–P037 八条中 F010/F012–F017 七条 fixed_verified、F011（＝P031）维持 fixed_pending_review；"
        "v08↔v09 全量 diff 69 行全部账户化；唯一新增断言 C112 区间句核成立；无新 finding、revision_order 为空、"
        "keep 四条（5.2 改名链直引、3.5 双限定、3.2 观察路径、5.5 系年分开）主张不再动。"
        "处置：文本层无可修订项，不出 v10（同内容新文件名仅属副本/别名，违反 v12）；"
        "keep 四条对应段落保持不动；F011 与 route_unverified 残余（殿内可入前提、4.1/5.1 步行连通、"
        "华严广场 2026 状态）均归外部阻断/父代理复核，非文本层动作。"
    ),
})

# waiting_inputs: text-eval review of v09 has landed -> remove (resolved: pass, no revision needed)
before = len(d["waiting_inputs"])
d["waiting_inputs"] = [
    w for w in d["waiting_inputs"]
    if not w["dependency"].startswith("text-eval 对文稿 v09")
]
assert len(d["waiting_inputs"]) == before - 1 == 5

# open_findings: annotate TE-F010–F017 entry with v04 outcome (closure right stays with parent)
hit = False
for f in d["open_findings"]:
    if f.get("id") == "TE-F010–F017":
        f["status"] = (
            "fixed_pending_review（与 DT-C-P030–P037 一一对应，均已在文稿 v09 定点处置；"
            "2026-10-09 text-eval v04 差异复审：F010/F012–F017 七条 fixed_verified、"
            "F011 维持 fixed_pending_review；评估非验收，关闭权在父代理）"
        )
        hit = True
assert hit

d["next_action"] = (
    "text-eval v04 差异复审已到件（pass 指示性 95.0；无新 finding、revision_order 空）→ 文本层无可修订项，"
    "不出 v10、不产同 hash 副本。继续等待：①父代理对文稿 v09（sha256 30b9fb6d…）复核"
    "（DT-C-P030–P037/F010–F017 关闭确认、音频与接入授权）；②父代理对地图提案 v05（sha256 5b097c3d…）复核"
    "（DT-C-MAP-P01/P02/P03 关闭确认、页面层接入授权）；③visual-eval 对提案 v05 的评估文档 v06 落盘"
    "（其复算脚本 verify-v05-20261009.py 已在对方目录，落盘后立即读取并定点处置）；"
    "④华严广场放大壁藏制作 2026 当前展出状态官方/现场级来源（现持摘要级旁证不独立支持，见 waiting_inputs）；"
    "⑤L4 微信模拟器/真机地图验证外部阻塞解除。期间不做 churn，不重复检索，不动共享源码与其他通道目录。"
)

d["notes"] += (
    " 2026-10-09 第二十六轮：全量重读任务两文件（hash 复算未变）；扫描发现 text-eval 新评估 "
    "datong-city-evaluation-20261009-v04.md 并全文实读（绑定 v09 hash 一致）。结论 pass（指示性 95.0）："
    "F010/F012–F017 fixed_verified、F011 维持 fixed_pending_review，无新 finding、revision_order 空、keep 四条。"
    "处置：无文本层修订项，不出 v10（避免同内容副本）；waiting_inputs 移除已到件项（6→5）；"
    "open_findings 的 TE-F010–F017 注记更新为 eval 已验证、关闭权在父代理；next_action 刷新。"
    "completed_units 维持 13；文稿 v09、提案 v05、广场复核记录、共享源码、旧 longrun、其他通道目录均未改；"
    "未读密钥/会话日志；后台静音未开可见 GUI；云冈未触碰。"
)

d["writtenAt"] = "2026-10-09"

with open(CKPT, "w", encoding="utf-8") as f:
    json.dump(d, f, ensure_ascii=False, indent=1)
    f.write("\n")

with open(CKPT, encoding="utf-8") as f:
    d2 = json.load(f)
assert len(d2["completed_units"]) == 13
assert len(d2["rules_read"]) == 32
assert len(d2["waiting_inputs"]) == 5
assert "第二十六轮" in d2["notes"]
assert "text-eval v04" in d2["next_action"]
print("checkpoint round-26 written OK; rules_read:", len(d2["rules_read"]),
      "; completed_units:", len(d2["completed_units"]),
      "; waiting_inputs:", len(d2["waiting_inputs"]),
      "; eval_v04_sha256:", eval04_h)
