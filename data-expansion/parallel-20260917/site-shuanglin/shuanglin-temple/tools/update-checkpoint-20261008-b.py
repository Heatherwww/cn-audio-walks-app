# checkpoint 手术：登记 manuscript-v07 与 outline-v02 两个完成单元
import json, pathlib

p = pathlib.Path(__file__).resolve().parents[2] / "checkpoint.json"
ck = json.loads(p.read_text(encoding="utf-8"))

ck["updated"] = "2026-10-08"
ck["status"] = "unit_complete"
ck["latest_complete"] = (
    "manuscript-v07＋outline-v02：全稿v07（e75a851e）处置text-eval F001-F013与主审SL-P007残留/009/010/011/012、"
    "C13收束枚举、research-v03 §三补源（C02八大菩萨SL20佐证、C07宋碑SL20、C12台账SL3/SL20异称）；"
    "逐章时长按成文取整规则（÷250字/分钟、四舍五入0.5分钟）重标，复算口径与text-eval一致（合计6557字≈26.2分钟）；"
    "outline升v02（120adc41）对齐v07；v07终稿已全文通读验证无破损、正文禁用词检索无命中（仅台账/修订记录引述）"
)
ck["in_progress"] = "map-render-v03：处置SL-M001/002/003（示意面板化未定位殿宇、图例不遮寺区北部、视窗调整），重出四态截图"

ck["completed_units"].append({
    "unit": "manuscript-v07",
    "description": (
        "全稿v07主审与独立评估处置版：F001/SL-P009删C07来源比对审稿句（同段加SL20佐证）；F002/SL-P007残留删C09'全国韦驮之冠'排名及辩护整句（留台账CL-C09-4备查）；"
        "F003/SL-P009删C10工作日志句；F004/SL-P009删C13 UNESCO否定辩护句（归属句保留）；F005/SL-P010 C08改对象辨认式并给替代分支（'如果今天她没被遮住/能看到的话/等看到她的时候'）；"
        "F006/SL-P010 C09'还站在千佛殿'改'也在千佛殿'不承接已进入假设；F007/SL-P011 C11柱础收窄为'柱子很粗'删体量推断桥；F008/SL-P011小力士恢复'像是用背扛着'观感口径；"
        "F009/0923末段C13收束枚举改'今天能看到哪几处，以现场开放为准'；F010逐章标称按成文取整规则重标（C13改约2.5分钟，其余13章旧标称恰好合规不改）；"
        "F011台账CL-C01-3来源更正SL8→SL4/SL13；F013 C02'南墙'改对象辨认优先；research-v03 §三执行：C02八大菩萨SL20出版物佐证、C12台账补记SL3/SL20异称；"
        "SL-P012处置：v06标v05副本/别名。生成方式：tools/make-v07.py从v05做29条带断言替换；字数复算tools/count-chapter-chars.py（口径与text-eval对齐）；"
        "终稿345行已全文通读验证；正文禁用词（高举/持剑/立像/骑兽/约一米/铠甲/双手拄/全身甲胄/全国韦驮之冠）检索仅台账与修订记录引述命中、口播正文零命中"
    ),
    "inputs": [
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/full-guide-shuanglin-20260922-v05.md",
         "sha256": "7fb64e18e54ef5f02f2fc77386875103783e6fc536a3a6ae01f0609c979b91e4"},
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260923-v01.md",
         "sha256": "d832357771a42698a8a020e3dba7d2e01e84a7b466f3a075fbf862bf54b30c6d"},
        {"path": "data-expansion/longrun-20260915/shuanglin-temple/parent-review-20260924-v01.md",
         "sha256": "f7e4c8b94a04217677522fb3251a99df58223329de7c27b2eb4274d52b460ef0"},
        {"path": "data-expansion/parallel-20260917/text-eval/shuanglin-temple/shuanglin-temple-evaluation-20261006-v01.md",
         "sha256": "56ca888dfc3fa6edcb1ece32a10887d3d0a11ffc5c335d5ca03243287cf5835b",
         "note": "跨通道评估意见（只读引用）"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/research-shuanglin-20260922-v03.md",
         "sha256": "eac0d8eee5c5932646fe821b42ced12784950f821c5253470d885477e1844ff6"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/plates-ledger-shuanglin-20261008-v03.md",
         "sha256": "011f2e4f1a6f0d270ffa1fb227332949b2f31b748c85b52dfc8de7487767a00d"},
        {"path": "data-expansion/editorial/narration-guidance-20260924-v15.md",
         "sha256": "2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023"},
        {"path": "data-expansion/editorial/narration-evaluator-20260924-v15.md",
         "sha256": "ba0aac90e063472d80cccc0b0ec4d7987db2a7716a7556c1f180332217fc1746"}
    ],
    "outputs": [
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/full-guide-shuanglin-20261008-v07.md",
         "sha256": "e75a851e9282e9e1e7c4e4ecd0cdd6511bf07df0a97dfbfce46da568a207bc6d"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/tools/make-v07.py",
         "sha256": "cbf34c7560de1b64e0f801eea047f6d4bf791af51a4662762d93e587d7d6553c",
         "note": "生成脚本：29条替换规则每条断言恰好命中1次"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/tools/count-chapter-chars.py",
         "sha256": "c77cc5f1cde0f2bddada0113476e32ae2d5076adf522d08ec614cd50cc4d2eca",
         "note": "逐章字数复算工具，口径=去空白去[SL#]含标点不含标题"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/tools/bing-xiushan-20261008.txt",
         "sha256": "30f66623648876bf3d5b14d3834916e5078cc2e90c61284b528cd9f4e88dd509",
         "note": "修缮动态时效复核证据：2026-10-08两次Bing检索均被'双林股份'无关结果淹没，未获更新；沿用SL16-18公告口径，查阅日期仍记2026-09-22"}
    ],
    "review_status": "fixed_pending_review：待独立evaluator复审（按finding ID定点）与父代理阶段审核"
})

ck["completed_units"].append({
    "unit": "outline-v02",
    "description": (
        "大纲升v02对齐正稿v07（text-eval F012）：依据升sources.json v03（SL1-SL26）与规则v15；时长口径改'÷250字/分钟四舍五入0.5分钟、合计约26分钟'；"
        "C10/C12已由SL13/SL19升级为有实质内容短章（待核清单第3条勾销）；C13核心问题改'彩塑怎么做出来、怎么看'；C09核心问题删'凭什么称全国之冠'（排名已不口播）；"
        "待核清单第7/8条勾销（步数已删、图版台账已建v03）；新增口径11（半封闭前提自洽）与12（图版口径）；新增千佛殿修缮动态与2026-10-08复核未获更新记录；v01保留备查"
    ),
    "inputs": [
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/outline-shuanglin-20260917-v01.md",
         "sha256": "8de7c480afaf2780e6a5c7441adf70ecf69f5c083e86409dd72a7049c475a684"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/full-guide-shuanglin-20261008-v07.md",
         "sha256": "e75a851e9282e9e1e7c4e4ecd0cdd6511bf07df0a97dfbfce46da568a207bc6d"},
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/sources.json",
         "sha256": "aaaf1b2fcf915301cc5fe1abfdf6b48355c3b823a49115bb3e9fb66a5db12c60"},
        {"path": "data-expansion/editorial/narration-guidance-20260924-v15.md",
         "sha256": "2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023"}
    ],
    "outputs": [
        {"path": "data-expansion/parallel-20260917/site-shuanglin/shuanglin-temple/outline-shuanglin-20261008-v02.md",
         "sha256": "120adc4115e4104f7de5751dec2f6bbc2aa5ac679012a0a3b56e7088f5b00e07"}
    ],
    "review_status": "fixed_pending_review：随v07一并待父代理审定"
})

ck["next_action"] = (
    "map-render-v03（进行中）：按父代理0923-v02处置SL-M001（视窗）/SL-M002（未定位殿宇S1-S5移入独立章节示意面板，地理画布只留OSM实测要素）/"
    "SL-M003（图例不遮寺区北部、删制作说明文字），Edge headless绝对路径重出390/375两态四图（-v03后缀）逐张目检，写map-render-shuanglin-20261008-v03.md；"
    "全稿v07、台账v03、大纲v02、地图修订均待父代理审定，本通道不自称验收。"
)

ck["parent_review_read"]["shuanglin-temple"][2]["status"] = "SL-P009/010/011/012+C13收束全部随v07处置完毕，fixed_pending_review待父代理复核"
ck["parent_review_read"]["cross_lane_eval_read"][0]["status"] = "F001-F013随v07处置完毕（F014/F015随plates-ledger-v03）；fixed_pending_review待复审"

of = ck["open_findings"]
of[4] = "OF5 现行票价/开放时间：无2025-2026官方明文；C00不播固定值；修缮动态查阅2026-09-22，2026-10-08复核未获更新（两次检索均被无关结果淹没），沿用SL16-18公告口径"
of[8] = "OF9 全稿v07（e75a851e）已交付：F001-F013与SL-P007残留/009/010/011/012全部处置；待text-eval复审与父代理审定；v06文件（与v05同hash 7fb64e18）为副本/别名，非交付版本"
of[12] = "OF13 时长口径：v07逐章标称已按成文取整规则（÷250字/分钟、四舍五入0.5分钟）重标，复算工具与text-eval口径一致（合计6557字≈26.2分钟，C13改约2.5分钟，其余13章旧标称合规未动）"
of[14] = "OF15 已处置：v06（7fb64e18）标为v05副本/别名不算新内容；真实修订已落v07新文件（e75a851e）；本条随v07交付关闭，待父代理确认"
of[15] = "OF16 text-eval 20261006-v01（56ca888d）：F001-F013已随v07处置、F014/F015已随plates-ledger-v03处置；台账CL-C01-3来源映射已更正；全部fixed_pending_review"

ck["notes"] = (
    "本轮（2026-10-08）第二、三单元完成：manuscript-v07（29条带断言替换自v05生成，终稿345行全文通读验证，禁用词正文零命中）与outline-v02（对齐v07，F012）。"
    "修缮动态时效复核：两次Bing检索均被'双林股份'无关结果淹没，未获更新，沿用SL16-18口径并如实记录。"
    "此前本轮已完成plates-ledger-v03（SL-PH001-007）。下一单元：地图SL-M001/002/003。其他通道目录、旧longrun、共享源码均未改动。"
)

p.write_text(json.dumps(ck, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("checkpoint updated:", p)
print("units:", len(ck["completed_units"]))
