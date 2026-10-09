# -*- coding: utf-8 -*-
# 2026-10-09 轮次：text-eval 平遥首轮评估（20261008-v01）findings 处置登记
import json, io

P = "data-expansion/parallel-20260917/site-pingyao/checkpoint.json"
with io.open(P, encoding="utf-8") as f:
    cp = json.load(f)

EVAL = "data-expansion/parallel-20260917/text-eval/pingyao/pingyao-evaluation-20261008-v01.md"
EVAL_H = "8c49362c35287ff4072bc62ed57b5006b8097eb256873803f3e853fca8b85bc2"

cp["updatedAt"] = "2026-10-09"
cp["latest_complete"] = "station_s9_manuscript_v03"

# F005：research_packet_v04 单元 outputs 补登 sources.json v04
for u in cp["completed_units"]:
    if u["unit"] == "research_packet_v04":
        assert not any(o["path"].endswith("sources.json") for o in u["outputs"])
        u["outputs"].append({
            "path": "data-expansion/parallel-20260917/site-pingyao/pingyao/sources.json",
            "sha256": "7483a50dfcf6b6ce5e7216b9c7aef676896750b4ad84092035f00060ac25c335",
            "note": "版本20261006-v04；2026-10-09补登（text-eval F005：v04单元当时未登记该文件）。磁盘文件2026-10-09已升20261009-v05"
        })

cp["completed_units"].extend([
    {
        "unit": "research_packet_v05",
        "stage": "research",
        "inputs": [
            {"path": EVAL, "sha256": EVAL_H},
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/research-pingyao-20261006-v04.md", "sha256": "2f4e2e97c9bc906db9d43e3bbff69e11b6ce9e488a7f9b43e76e31e20e94da59"},
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/sources.json", "sha256": "7483a50dfcf6b6ce5e7216b9c7aef676896750b4ad84092035f00060ac25c335", "note": "版本20261006-v04（本轮输入时点）"},
            {"path": "web:P16 日昇昌旧址条目 2026-10-09 重开确认", "sha256": None, "note": "逐字确认源内'1923年改营钱庄为股份制，总号设在日昇昌票号后院，有北平、天津、太古3处分号，总经理有白培兰、霍天一等，1948年歇业'句存在（text-eval F003）"}
        ],
        "outputs": [
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/research-pingyao-20261009-v05.md", "sha256": "cc714660050c882fd415d88dbbd04c760675ab184773d06372dbb04ac241de8f"},
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/sources.json", "sha256": "ff8eb9b47c72e9e5af2080c8088c1821a9b89894855f2fa7a3b2fd4024d3fbac", "note": "版本20261009-v05；v01快照sources-20260917-v01.json不动"}
        ],
        "summary": "research v05：处置text-eval平遥首轮评估F003——重开P16确认源内1923改营钱庄股份制句逐字存在，补记入冲突登记C3并登记主语范围疑点（总经理白培兰/霍天一不在日昇昌历任大掌柜名单，不自行断定主语、不与P21 1932句拼接、不合成连续史）；改营/歇业时间节点三笔并登（1923 P16源内/1932 P21/1948 P16），S5 v02正文5.4两类事件分述维持有效，后续稿不得把1932当唯一改营节点；未核实清单第8条更新；sources.json升20261009-v05（P16 note/accessDate同步）。F001/F002处置权留父代理，正文未动。待父代理复审。"
    },
    {
        "unit": "station_s1_manuscript_v03",
        "stage": "manuscript",
        "inputs": [
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/pingyao-station-s1-citywall-20261008-v02.md", "sha256": "76b8dee7fbb63e9d177dce69709f24a6f37bdb72e8b00f43d4078c78e652da11"},
            {"path": EVAL, "sha256": EVAL_H}
        ],
        "outputs": [
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/pingyao-station-s1-citywall-20261009-v03.md", "sha256": "19c2622f38f9de287f70117b2595f998652252d48e1dfa8e806fb33beae6d1a0"}
        ],
        "summary": "S1城墙站v03：F004 H1版本号补正（H1停留v01→v03，与版本行/文件名一致）；diff仅H1、版本行、更新记录三处，播读内容与事实断言零改动，估时沿用v02实测口径；v01/v02保留不覆盖。待父代理复审。"
    },
    {
        "unit": "station_s7_manuscript_v03",
        "stage": "manuscript",
        "inputs": [
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/pingyao-station-s7-city-god-temple-20261008-v02.md", "sha256": "ddd05dec5258902a45d93078ac273fd264c52d6c8b8b7f0369460239faa52a85"},
            {"path": EVAL, "sha256": EVAL_H}
        ],
        "outputs": [
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/pingyao-station-s7-city-god-temple-20261009-v03.md", "sha256": "fc42f80ee2260de73ffa703fe30eb0b117c5b4855e33665e76fe8a8edbf04c8a"}
        ],
        "summary": "S7城隍庙站v03：F004 H1版本号补正（H1停留v01→v03，与版本行/文件名一致）；diff仅H1、版本行、更新记录三处，播读内容与事实断言零改动，估时沿用v02实测口径；v01/v02保留不覆盖。待父代理复审。"
    },
    {
        "unit": "station_s9_manuscript_v03",
        "stage": "manuscript",
        "inputs": [
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/pingyao-station-s9-ending-20261008-v02.md", "sha256": "d991b5023149fe1f187e65c9e8104e4451a6005ef0c78741069140245dd5854a"},
            {"path": EVAL, "sha256": EVAL_H}
        ],
        "outputs": [
            {"path": "data-expansion/parallel-20260917/site-pingyao/pingyao/pingyao-station-s9-ending-20261009-v03.md", "sha256": "af0b83d1209f018c0f974d44a5da95352aba3e1b51dfb74c9a17a184cfdf5a80"}
        ],
        "summary": "S9结尾v03：F004 H1版本号补正（H1停留v01→v03，与版本行/文件名一致）；diff仅H1、版本行、更新记录三处，播读内容与事实断言零改动，估时沿用v02实测口径；v01/v02保留不覆盖。待父代理复审。"
    }
])

cp["next_action"] = "text-eval平遥首轮评估（pingyao-evaluation-20261008-v01，pass指示性95.0、硬门槛G1/G2/G3/G5/G6 pass、G4 audio_pending、无未决major、route_unverified外部阻断维持）5条minor findings已处置：F003→research v05+sources v05（C3补记P16源内1923句，登记主语疑点）；F004→S1/S7/S9 v03（H1补正，播读零改动）；F005→checkpoint research_packet_v04补登sources.json v04；F001/F002处置权经评估方明示留父代理，正文未动、登记open_findings。下一步均为外部依赖：一、父代理复审（大纲v04、S0–S9站稿v02组、S1/S7/S9 v03、research v04/v05，含F001/F002裁定与全部fixed_pending_review关闭）；二、text-eval对本轮新增hash（research v05/sources v05/S1/S7/S9 v03）的差异复审；三、地图阶段前提（PY-OPEN-005步行衔接与出入口核验+P021–P024真实容器截图验证能力）。无新反馈时不重写已有稿、不重复评估、不编造研究；若父代理或text-eval出现平遥新反馈，优先处置对应finding。"

cp["waiting_inputs"] = [
    {
        "item": "父代理复审：大纲v04、S0–S9站稿v02组（S8为20261006-v02）、S1/S7/S9 v03、research v04/v05、sources v05，以及text-eval首轮评估结论与F001–F005处置（F001/F002需父代理裁定是否修订正文）",
        "blocking": "正文冻结、音频制作、finding关闭",
        "note": "PY-P001–P018与EVAL-F003–F005均为fixed_pending_review，仅父代理复核后可标closed；EVAL-F001/F002处置权留父代理，正文未动"
    },
    {
        "item": "text-eval通道对本轮新增hash（research v05、sources v05、S1/S7/S9 v03）的差异复审",
        "blocking": "新增版本的独立评估确认",
        "note": "text-eval首轮已完成22章v02组全量评估；本通道不自评打分，新增hash是否复审由text-eval与父代理安排"
    },
    {
        "item": "地图阶段前提：各站间步行衔接与当前可用入口/出口的官方或现场证据（PY-OPEN-005）+ P021–P024要求的真实容器截图验证能力",
        "blocking": "地图资料制作与验收",
        "note": "本通道后台静音、不开可见GUI；核验前正文与地图均无方向距离指令；route_unverified外部阻断维持，解除前不制作正式音频、不接入"
    }
]

cp["open_findings"].extend([
    {"id": "EVAL-F001", "status": "open_pending_parent_decision", "detail": "text-eval 20261008-v01（minor）：6.2播读区两句更正/边界句式（'注意，悬梁吊柱说的是大殿梁架的做法，不是殿里彩塑的做法'、'这种手法具体怎么处理，介绍没有展开，这里也不替它补解释'）；评估方按xuankong F010先例明示处置权留父代理，父代理裁定前正文不动"},
    {"id": "EVAL-F002", "status": "open_pending_parent_decision", "detail": "text-eval 20261008-v01（minor）：1.3播读区'这个名称报道里没有展开配方，可以确定的是：2007年以后的修复段，用的已不是传统夯土'来源边界说明句式；处置权留父代理，正文未动"},
    {"id": "EVAL-F003", "status": "fixed_pending_review", "detail": "text-eval 20261008-v01（minor）：C3未覆盖P16源内1923改营钱庄股份制句——research v05补记并登记主语范围疑点，sources.json升v05同步，未核实清单第8条更新；S5 v02正文5.4维持有效（评估确认播读无错误）"},
    {"id": "EVAL-F004", "status": "fixed_pending_review", "detail": "text-eval 20261008-v01（minor）：S1/S7/S9 H1停留v01与版本行/文件名不一致——三站20261009-v03补正，播读零改动"},
    {"id": "EVAL-F005", "status": "fixed_pending_review", "detail": "text-eval 20261008-v01（minor）：sources.json v04未登记checkpoint——research_packet_v04单元outputs补登7483a50d（2026-10-09复算一致）"}
])

cp["notes"] += "\n本轮（2026-10-09）：复读任务书727行全文（bcc081af，不变）与调度政策全文（f77b3f78，不变）；核查平遥主审仍止0923-v01（740d3ab7，PY-P001~P018维持fixed_pending_review）、规则仍止v15（guidance 2d4b8ec7/evaluator ba0aac90，无v16+）；发现text-eval平遥首轮评估pingyao-evaluation-20261008-v01（8c49362c）为新输入，按'新反馈先处理'规则处置：F003重开P16（2026-10-09）逐字确认源内1923句，research升v05补记C3并登记主语范围疑点、sources.json升v05同步（P16 note/accessDate）、未核实清单第8条更新；F004 S1/S7/S9升20261009-v03补正H1版本号（diff仅H1/版本行/更新记录三处，播读零改动）；F005 checkpoint research_packet_v04单元outputs补登sources.json v04（7483a50d，本轮复算一致）；F001/F002评估方明示处置权留父代理，正文未动、登记open_findings待裁定。visual-eval无平遥输出（无pingyao目录）。completed_units 28→32，latest_complete=station_s9_manuscript_v03，waiting_inputs三条更新。未触碰其他通道目录、调度器、凭证与控制文件；v01–v04全部保留不覆盖。"

with io.open(P, "w", encoding="utf-8") as f:
    json.dump(cp, f, ensure_ascii=False, indent=2)

with io.open(P, encoding="utf-8") as f:
    d = json.load(f)
print("OK units=%d findings=%d latest=%s updatedAt=%s" % (
    len(d["completed_units"]), len(d["open_findings"]), d["latest_complete"], d["updatedAt"]))
