# visual-eval 通道 checkpoint 增量更新（2026-10-08 登记 2026-10-06 完成的 datong-city v05 单元）
import json, io

P = r"C:\Users\heather.wang\Documents\cn rivers\data-expansion\parallel-20260917\visual-eval\checkpoint.json"
with io.open(P, "r", encoding="utf-8") as f:
    cp = json.load(f)

cp["updated"] = "2026-10-08"

cp["completed_units"].append({
    "unit": "datong-city 地图提案文档v04（VE-CT-09更正版）独立复核+主审20260923-v01/v02处置登记 v05",
    "inputs": {
        "data-expansion/parallel-20260917/writing/datong-city/map-ve-ct-07-proposal-20260922-v04.md": "6dc8e3cb16a19c9c3f79e002e8f72d2e9b7cc1d8422a01d3eeb2065282e46ebf",
        "data-expansion/parallel-20260917/writing/datong-city/map-ve-ct-07-proposal-20260922-v03.md（diff基线，v04轮已评）": "e7636d51408ce6b65d7ee8c3581e02c5f12017240d2dd235fbd1837ba5f779fe",
        "data-expansion/longrun-20260915/datong-city/parent-review-20260923-v01.md": "fa77d4321f25b849（前16，本轮首读全文：DT-C-P030/P031文本域）",
        "data-expansion/longrun-20260915/datong-city/parent-review-20260923-v02.md": "3e00d3e4762da3dc（前16，本轮首读全文：地图段+DT-C-P032..P037文本域）",
        "v03批产物19项（四态PNG/JSON+局部图×7+脚本×2+harness+capture+sha256清单）": "2026-10-06重算与v04评估绑定值逐一吻合：f01e5c59…/c1965a38…/16ff67e5…/8aed4f48…/9ebb60e9…/66d9bd31…/02baa332…/716136da…/fbd2a236…/2b66d236…/53741035…/43b7f836…/3ba8d351…/64ad146a…/d49f3715…/cff2a4de…/3947d8ef…/7ed3e3b7…/9beb444b…；sha256-20260922.txt自身hash本轮记录b466ec0405cfcbd5（内容17项与实算吻合）；同hash不重复评分，图像结论沿用v03/v04轮目检"
    },
    "output": {
        "data-expansion/parallel-20260917/visual-eval/datong-city/visual-eval-20261006-v05.md": "556189439eb16f62b1d71985c1f1e767ff939041e86cec1fb1957cdd1695d583"
    },
    "summary": "v03↔v04全量diff(31行)证实变更严格限于VE-CT-09范围：VE-CT-08条目更正为撤回+§6清单移出+§7修订记录，新增句全为对本通道v04结论的精确转述无夹带；产物零改动声明经19项hash重算属实→VE-CT-09建议fixed_pending_parent；主审20260923-v01/v02首读：VE-CT-08撤回获接受，'1像L'字形归因被部分指正，新增DT-C-MAP-P01(不透明盘底+绘制顺序)/P02(默认态密集简化,关联VE-CT-01)/P03(图例区分已核未核段+未核连接不得相同实线)三条父代理地图要求登记跟踪；文本域P030-P037归text-eval；route_unverified与L4未验证保持。仅意见待父代理审定。"
})

cp["rules_read"]["data-expansion/longrun-20260915/datong-city/parent-review-20260923-v01.md"] = "sha256前16=fa77d4321f25b849（2026-10-06实读：DT-C-P030元代僧会不证金代规模/P031碑两侧位置转来源待核，均文本域归text-eval；地图无新增）"
cp["rules_read"]["data-expansion/longrun-20260915/datong-city/parent-review-20260923-v02.md"] = "sha256前16=3e00d3e4762da3dc（2026-10-06实读：图例重叠/指北针压钟楼提案层已消除确认；VE-CT-08撤回获接受但字形归因被部分指正；新增DT-C-MAP-P01/P02/P03地图要求；DT-C-P032..P037文本域归text-eval）"

for f in cp["open_findings"]:
    if f["id"] == "VE-CT-09":
        f["status"] = "fixed_pending_parent"
        f["note"] = "writing提案v04(6dc8e3cb…)已更正：VE-CT-08条目改为撤回(retracted_by_eval)并附四层复测定位、§6待判清单移出、§7新增修订记录；本通道v05(visual-eval-20261006-v05.md)全量diff31行逐处核验+19项产物hash重算零改动属实，新增句均为对本通道v04结论的精确转述无夹带，待父代理复核关闭"
    elif f["id"] == "VE-CT-08":
        f["note"] += "【2026-10-06登记：父代理20260923-v02接受撤回（'标签与1盘不接触'）；但'1像L'不可全归因字形——细引线/底图透过盘内同为可读性因素且默认态3/4号盘内也有杂线（见DT-C-MAP-P01），本通道接受该指正，页面层接入时按不透明盘底+绘制顺序复测】"
    elif f["id"] == "VE-CT-01":
        f["note"] += "【2026-10-06登记：父代理20260923-v02 DT-C-MAP-P02同区同向——默认态起点/开场/华严寺山门密集需简化，接入页面层时一并处置】"

cp["open_findings"].extend([
    {"id": "DT-C-MAP-P01", "route": "datong-city", "severity": "major", "status": "open",
     "origin": "parent-review-20260923-v02",
     "note": "父代理地图要求（登记跟踪，非本通道finding）：细引线/底图透过编号盘内致'1'像L，默认态3/4号盘内也有杂线；应加不透明盘底并检查绘制顺序；可读性问题不得完全归因于字形。writing下轮地图迭代或页面层接入时处置，产物按新hash再评。"},
    {"id": "DT-C-MAP-P02", "route": "datong-city", "severity": "major", "status": "open",
     "origin": "parent-review-20260923-v02",
     "note": "父代理地图要求（登记跟踪）：默认态起点/开场/华严寺山门标记密集，仍需简化。与本通道VE-CT-01(open)同区同向，合并跟踪。"},
    {"id": "DT-C-MAP-P03", "route": "datong-city", "severity": "major", "status": "open",
     "origin": "parent-review-20260923-v02",
     "note": "父代理地图要求（登记跟踪）：红色实线与行走箭头明显表达可走路径，route_unverified下仅底部'现场为准'不足；用户图例须区分已核可走段与未核参考，未核连接不得用相同实线。与v11 route_unverified硬门槛、v14比例尺不背书未定位站点规则联动。"}
])

for w in cp["waiting_inputs"]:
    if w["route"] == "datong-city":
        w["need"] = "本轮v05已评提案文档v04：VE-CT-09建议fixed_pending_parent；等父代理对VE-CT-02/03/04/07/09复核结论与P029充分性裁定；writing下轮地图迭代须处置DT-C-MAP-P01(不透明盘底+绘制顺序)/P02(默认态密集简化)/P03(图例区分已核未核段)，落盘按新hash再评；页面层接入授权与微信L4真机截图仍外部阻塞"
        w["status"] = "monitoring"

cp["next_action"] = "本轮完成datong-city提案文档v04复核（visual-eval-20261006-v05.md：VE-CT-09→fixed_pending_parent；主审20260923-v01/v02处置登记，新增DT-C-MAP-P01..P03跟踪）。【2026-10-08登记落盘】下一轮monitoring：datong-wall等W-M001/W-M002重核产物、jinci等VE-JC-11文档修订、xuankong等VE-XK-01..06处置产物，出现按新hash评估；输入hash未变不重复评估。"

with io.open(P, "w", encoding="utf-8") as f:
    json.dump(cp, f, ensure_ascii=False, indent=2)
print("checkpoint updated OK")
