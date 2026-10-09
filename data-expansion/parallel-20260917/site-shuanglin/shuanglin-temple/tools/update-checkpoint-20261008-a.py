# checkpoint 更新：补登 plates-ledger-v02 + 新增 plates-ledger-v03 单元
import json

CP = r"C:\Users\heather.wang\Documents\cn rivers\data-expansion\parallel-20260917\site-shuanglin\checkpoint.json"
with open(CP, encoding="utf-8") as f:
    cp = json.load(f)

cp["updated"] = "2026-10-08"
cp["status"] = "unit_complete"
cp["latest_complete"] = "plates-ledger-v03（处置父代理0924图版复审SL-PH001-007+text-eval F014/F015：13张所指照片全部重看，PL-01/02/14/15/27金刚坐姿与手位兵器逐项改写、PL-21/26/09天王韦驮持械描述收窄、PL-08/25删力学印证升级、PL-20中央人物改坐姿、PL-24撤骑兽观音定名、PL-16/18章号对齐、'约一米'距离删除；28/28授权元数据逐条复核全为Patrick20242023/CC BY-SA 4.0；正文检索无复用）"
cp["in_progress"] = "manuscript-v07：处置text-eval F001-F013与主审SL-P007余/009/010/011、C13收束、research-v03 §三补源、outline升v02对齐"

# 补登 plates-ledger-v02（2026-09-22 实际交付、父代理0924已审，但当时未入 checkpoint）
v02_unit = {
    "unit": "plates-ledger-v02",
    "description": "（补登）图版台账增量v02：Commons全目275件API实查存档，第二批13件下载连同v01未看2件共15张全部实看；新增PL-14~PL-28；拍摄限制告示/护栏跨条目观察；本单元当时只建台账不改正文。交付后未入checkpoint，本轮回补登记（父代理0924复审、text-eval 20261006均实际读取过此版）",
    "inputs": [
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates-ledger-shuanglin-20260922-v01.md", "sha256": "0bf5a1d544afdd7d6657956a5d145ad7f8eab7aee3769e4f1232cb288af38fc1"},
        {"path": "Wikimedia Commons Category API + 13 files（查询下载2026-09-22，© Patrick20242023, CC BY-SA 4.0）", "sha256": None}
    ],
    "outputs": [
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates-ledger-shuanglin-20260922-v02.md", "sha256": "a1c3feef00030942fe02237eff01d7307853a6ee0b411e9f6826f538c8909c3a"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates/imageinfo-20260922-batch2.json", "sha256": "495d22c91a26997ba5caa46d20aac27382070c59bf5f1ff82ba3e95f4d0347b7"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates/（第二批img-*.jpg×13）", "sha256": "各文件sha256前12见 tools/plates-meta-verify-20261008.txt"}
    ],
    "note": "补登：文件实际创建于2026-09-22 21:26"
}

v03_unit = {
    "unit": "plates-ledger-v03",
    "description": "处置父代理parent-review-20260924-v01（SL-PH001-007）与text-eval F014/F015：重看13张所指照片并逐条改写（旧句/改句/文件名/受影响章节对照表）；PL-01/02/14/15/27金刚实为坐姿、手在低处握竖立兵器、缠帛非铠甲；PL-21天王右手高举单手持兵左手在膝；PL-26/09韦驮删'双手拄杵'；PL-08/25删'重心'力学印证升级；PL-20中央人物改坐姿；PL-24撤'骑兽观音'定名只记可见特征；PL-16章号C04→C03、PL-18标正文无独立章；'约一米'距离全删；28/28授权元数据复核（全部Patrick20242023/CC BY-SA 4.0，拍摄登记日期多为2024-04-04）；正文v05检索确认无复用错误描述",
    "inputs": [
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260924-v01.md", "sha256": "f7e4c8b94a04217677522fb3251a99df58223329de7c27b2eb4274d52b460ef0"},
        {"path": "data-expansion/parallel-20260917/text-eval/shuanglin-temple/shuanglin-temple-evaluation-20261006-v01.md", "sha256": "56ca888dfc3fa6edcb1ece32a10887d3d0a11ffc5c335d5ca03243287cf5835b", "note": "跨通道评估意见（只读引用）"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates-ledger-shuanglin-20260922-v02.md", "sha256": "a1c3feef00030942fe02237eff01d7307853a6ee0b411e9f6826f538c8909c3a"},
        {"path": "data-expansion/editorial/narration-guidance-20260924-v15.md", "sha256": "2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates/img-*.jpg×13（本轮重看）", "sha256": None}
    ],
    "outputs": [
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates-ledger-shuanglin-20261008-v03.md", "sha256": "011f2e4f1a6f0d270ffa1fb227332949b2f31b748c85b52dfc8de7487767a00d"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/tools/verify-plates-meta-20261008.py", "sha256": "773450cc6f7529570a68ea8c034176756ef0a0b92ba1d483bba1954823d607b0"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/tools/plates-meta-verify-20261008.txt", "sha256": "1f190e3db9aa5459c36481f58acefb4f56bebb27e71d2aeb6465e4ec8d6d8c48"}
    ]
}

cp["completed_units"].append(v02_unit)
cp["completed_units"].append(v03_unit)

cp["rules_read"] = [
    {"path": "codex-k3-runner/parallel-dispatch-policy-20260917.md", "sha256": "f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0", "note": "本轮hash未变"},
    {"path": "data-expansion/editorial/narration-guidance-20260924-v15.md", "sha256": "2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023", "note": "当前最新（全文经prompt文件与本地文件核对）"},
    {"path": "data-expansion/editorial/narration-evaluator-20260924-v15.md", "sha256": "ba0aac90e063472d80cccc0b0ec4d7987db2a7716a7556c1f180332217fc1746", "note": "当前最新"}
]

cp["parent_review_read"] = {
    "shuanglin-temple": [
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260917-v01.md", "sha256": "bfbb07f9222413f19cce5dc4172687b21d29323c208aa7c5e05cc0eb59cdbfae", "status": "SL-P001/P002/P003/P004全部处置完毕（v01-v04）"},
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260917-v02.md", "sha256": "aebdbed011be6c2d38c4feb6e3af536f1bfbe5a66f06c0e7dd06638b34c11dbc", "status": "SL-P005/P006/P007/P008全部处置完毕（v02-v04）；P007残留随v07再处置"},
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260923-v01.md", "sha256": "d832357771a42698a8a020e3dba7d2e01e84a7b466f3a075fbf862bf54b30c6d", "status": "已读：SL-P009/010/011/012+C13收束——随manuscript-v07处置（in_progress）"},
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260923-v02.md", "sha256": "9a6c8048165fae3319ecfc09f9a005ecbb50101500888da178fdef48ea6d2f00", "status": "已读：SL-M001/002/003——地图单元待处置"},
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260924-v01.md", "sha256": "f7e4c8b94a04217677522fb3251a99df58223329de7c27b2eb4274d52b460ef0", "status": "SL-PH001-007已随plates-ledger-v03处置完毕，fixed_pending_review待父代理复核"}
    ],
    "cross_lane_eval_read": [
        {"path": "data-expansion/parallel-20260917/text-eval/shuanglin-temple/shuanglin-temple-evaluation-20261006-v01.md", "sha256": "56ca888dfc3fa6edcb1ece32a10887d3d0a11ffc5c335d5ca03243287cf5835b", "status": "已读：F001-F015随manuscript-v07处置"},
        {"path": "data-expansion/parallel-20260917/visual-eval/shuanglin-temple/visual-eval-20260922-v03.md", "sha256": "9b6577caed53144069cfd6a2dd945438eb80a2a2dfa0f9397eb4b5491fb6e33f", "status": "已读：VE-SL-04 fixed_pending_parent；VE-SL-03 open（Overpass本环境不可达）"}
    ],
    "note": "其他地点parent-review属对应专线，不抢占本通道"
}

cp["open_findings"] = [
    "OF1 彩塑总数口径：C00保守级+C13省文物局2052/完好1500余归属表述——待父代理确认",
    "OF2 殿名异称方案已执行（C04武圣殿/伽蓝殿、C12佛母殿/娘娘殿），待审",
    "OF3 SL8单一来源断言：'八大菩萨'已获正式出版物独立支持（SL20）；多条已获SL13同语系第二来源；仍单源：柱础90cm、罗汉分组、《画塑记》对照、清初彩妆、礼佛图细节、三身佛像名/接引佛/小力士；学术论文全文未获",
    "OF4 C10千手观音臂数与悬塑年代、C12娘娘殿'明正德年间'、千佛殿悬塑分组细节、唐槐与明钟断代物证：定向检索无突破，维持留白；'宋碑载北齐武平重修'已多源",
    "OF5 现行票价/开放时间：无2025-2026官方明文；C00不播固定值；修缮动态查阅日期2026-09-22，需近期复核",
    "OF6 弃用项均已避开：'UNESCO真正独一无二珍宝'/'北魏早期'/'元代建筑'/'四进院落'/'怒斩华雄'/韦驮盔甲细节/'真人骨骼肉身泥塑'",
    "OF7 现场动线/开放范围/拍摄限制/出口与返程交通未核实：正文未写精确行走指令；图版告示（2024时点）不证明当前",
    "OF8 图版台账v03（011f2e4f）为当前有效版：SL-PH001-007已处置fixed_pending_review；正文仍未使用'图版上更容易看清'类表述，是否引入待父代理决定；C01'凑近看'/C05'再走近'护栏相容措辞维持待决（text-eval认为可接受）",
    "OF9 全稿修订中：v05（7fb64e18）经text-eval 20261006-v01评为revise（67.5指示性）；v07处置F001-F013与SL-P009/010/011进行中；v06文件（与v05同hash）为副本/别名，非交付版本",
    "OF10 地图：SL-M001/002/003（父代理0923-v02）待处置——须补有来源的建筑布局或明确交付未完成；寺内殿级坐标仍无数据；小程序真实容器未验证",
    "OF11 VE-SL-01/02 fixed_pending_parent、VE-SL-04 fixed_pending_parent；VE-SL-03（Overpass本环境不可达）open",
    "OF12 千佛殿2026-07-12起分段半封闭修缮（工期至2028-08-31）已入C00与C08/C09章首；现场可见范围未核",
    "OF13 时长口径：v05标称=口播字数÷250字/分钟（约26分钟估计）；F010指出8章章首标称与公式偏差≥0.2分钟，v07逐章重标",
    "OF14 SL20目录'天王殿渡海观音'与SL13/PL-07'释迦殿背壁渡海观音'两处表述未裁断；PL-20/PL-24不足以定；待图录正文",
    "OF15 full-guide-shuanglin-20260923-v06.md与v05字节一致（7fb64e18）：按SL-P012标为v05副本/别名，不算新内容；真实修订将落v07新文件",
    "OF16 text-eval 20261006-v01（56ca888d）：F001-F004审稿腔、F005/F006/F009现场前提、F007/F008推断桥、F010-F015局部——v07处置中；台账CL-C01-3来源映射SL8→SL4/SL13随v07改"
]

cp["next_action"] = "manuscript-v07（进行中）：处置text-eval F001-F013+主审SL-P007残留/009/010/011+C13收束，并入research-v03 §三补源（C02八大菩萨SL20佐证等）与F010逐章时长重标、F012 outline升v02；之后单元C处置地图SL-M001/002/003。全稿v07、台账v03、地图修订均待父代理审定，本通道不自称验收。"

cp["notes"] = "本轮（2026-10-08）完成plates-ledger-v03：SL-PH001-007全部处置（13张重看、逐条旧句/改句对照），授权元数据28/28复核齐（全部Patrick20242023/CC BY-SA 4.0），正文检索确认无错误描述复用；补登plates-ledger-v02单元（0922实际交付未入checkpoint）。已读三份新主审（0923-v01/v02、0924-v01）、text-eval 20261006-v01、visual-eval v03与v15规则。其他通道目录、旧longrun、共享源码均未改动。"

with open(CP, "w", encoding="utf-8") as f:
    json.dump(cp, f, ensure_ascii=False, indent=2)
print("checkpoint updated OK")
