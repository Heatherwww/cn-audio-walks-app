# visual-eval 通道 checkpoint 更新（2026-10-08 监控扫描轮：无新地图输入）
import json, io

P = r"C:\Users\heather.wang\Documents\cn rivers\data-expansion\parallel-20260917\visual-eval\checkpoint.json"
with io.open(P, "r", encoding="utf-8") as f:
    cp = json.load(f)

cp["updated"] = "2026-10-08"

cp["rules_read"]["codex-k3-runner/parallel-visual-eval-prompt.txt"] = "sha256前16=80e03fc26a8b4594（2026-10-08本轮全量重读，与10-06同hash未变）"
cp["rules_read"]["codex-k3-runner/parallel-dispatch-policy-20260917.md"] = "sha256前16=f77b3f78682f0005（2026-10-08重读，未变）"

cp["next_action"] = ("2026-10-08监控扫描轮：六制作专线+datong-axis自2026-10-06 18:00以来新文件全部为文本"
    "（jinci整稿v04组装/站点v03、pingyao站点s5/s6 v02、shuanglin图版metadata核验工具tools/——图版证据属text-eval域且非地图图片，"
    "site-wall仅v14文稿），无任何新地图图片/地图数据/新父代理文件（longrun 2026-09-25以来无新parent-review）；"
    "输入hash未变不重复评估。下一轮继续monitoring：datong-wall等W-M001/W-M002重核产物、jinci等VE-JC-11文档修订、"
    "xuankong等VE-XK-01..06处置产物、writing地图迭代处置DT-C-MAP-P01..P03，出现按新hash评估。")

for w in cp["waiting_inputs"]:
    if w["route"] == "datong-wall":
        w["need"] = "2026-10-08扫描：site-wall仅新文稿v14（文本域），无W-M001/W-M002地图重核产物；等重核地图/routes.js接入后新L3截图，按新hash再评；geo成图外部阻塞保持"
    elif w["route"] == "jinci":
        w["need"] = "2026-10-08扫描：site-jinci新整稿v04+站点v03（文本域，归text-eval），无VE-JC-11文档修订或新地图输入；出现新图/新提案文档时先读jinci parent-review-20260923-v01再按新hash评"
    elif w["route"] == "shuanglin-temple":
        w["need"] = "2026-10-08扫描：site-shuanglin新增tools/plates-meta-verify-20261008（图版metadata核验，v15图版证据属text-eval域、非地图图片，本通道不评）；成图v02已评；等父代理对VE-SL-01/02/04审定或250px真实容器/微信L4新图"
    elif w["route"] == "pingyao":
        w["need"] = "2026-10-08扫描：site-pingyao仍仅文本（s5/s6站稿v02、research v04），无地图产物；出图时先读pingyao parent-review-20260917-v01/v02+20260923-v01再评"
    elif w["route"] == "xuankong-temple":
        w["need"] = "2026-10-08扫描：research专线checkpoint自2026-09-22无新单元（最近为photo-corroboration文本域），无新地图产物；新图落盘时先读xuankong parent-review-20260923-v01/v02+20260924-v01再按新hash复看VE-XK-01..06处置"

with io.open(P, "w", encoding="utf-8") as f:
    json.dump(cp, f, ensure_ascii=False, indent=2)
print("checkpoint updated OK")
