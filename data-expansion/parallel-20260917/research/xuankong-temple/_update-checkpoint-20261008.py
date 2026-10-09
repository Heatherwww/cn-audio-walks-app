# -*- coding: utf-8 -*-
import json
p = 'data-expansion/parallel-20260917/research/checkpoint.json'
cp = json.load(open(p, encoding='utf-8'))
cp['updated'] = '2026-10-08'
cp['latest_complete'] = ('开场+11章全部成稿（现行版本 station1 v06／station2 v03／station3 v03／station4 v03／station5 v03）；'
 '大纲 outline-20261008-v06；台账 sources v07/claims v10/gaps v07（2026-10-06 动态票务快照复核：S4仅调预约时段与配额、7日预售期不变 XK-42；两道票+0元票口径 XK-43）；'
 'parent-review-20260923-v01 与 20260924-v01 全部正文/台账意见已定点修订（XK-P006天沟删句、XK-P010不比高、XK-P011删两处修辞引申、XK-P012票务统一、'
 'XK-P013时长按字数重算合计约4242字/约17.0分钟、XK-PH001寺下题刻、XK-PH002/004、停驻指令全清）；'
 '地图数据层 map-data v01＋geo v01；地图成图提案 v01（证据层级=提案预览，route_unverified维持）；全部待父代理审定')
cp['completed_units'].append({
 "route_id": "xuankong-temple",
 "unit": "parent-review-20260923v01-20260924v01-manuscript-ledger-revision",
 "date": "2026-10-08",
 "inputs": [
  "data-expansion/longrun-20260915/xuankong-temple/parent-review-20260923-v01.md#83c6be18f84ac8240fd93763bdd37c8e5e3afb3bbfdd6ec74074350ea459b107",
  "data-expansion/longrun-20260915/xuankong-temple/parent-review-20260924-v01.md#a774b45bcbecaed445407f6328faef024f3a0d76a0733ff4d0bfaa0f47c5e759",
  "http://www.byhs.net.cn/culture_detial/204.html（S3，2026-10-06快照#1aacac8a57e09781166c1538969983776d74b6792654e6e6e1199e5b0eac0082）",
  "http://www.byhs.net.cn/culture_detial/264.html（S4，2026-10-06快照#cd035c022b47f3f8822e1f5ec052b5c1b29207d6777e1e25e4003e42a152ae3b）",
  "http://www.byhs.net.cn/Travel_Guide/1.html（S5）、http://www.byhs.net.cn/Travel_Guide/2.html（S7）、https://www.hunyuan.gov.cn/hyxrmzfz/sqgllssy/202307/c225082439fa4738b9b0d9e645b96483.shtml（S2）（均2026-10-06快照，dynamic-20261006/）",
  "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station1-20260922-v05.md#9a8fdb1102c0e4460678a65d4920bacc1216eaab7cb67887371416958eccf35d",
  "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station2-20260921-v02.md#034e6ea7375a1454d9da194618d5faaa94648190a5b8063ffa0a22755dff530a",
  "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station3-20260922-v02.md#c971b7f5ad1714e19898501545bb4fff4b91bd426c984b71a8844f9e5f5edc25",
  "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station4-20260922-v02.md#a2fed6fff3ed59fc80de40ecbe2b974167579785d26191ce8e1d7c55d8fae53b",
  "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station5-20260922-v02.md#4b0efc51e1be32acde021293a0fc96b94da22df4f0d89c140d62e2782f1fca56",
  "data-expansion/parallel-20260917/research/xuankong-temple/outline-20260922-v05.md#b0b50c40b674460f76b5fb97747818e8a12a1526b9ecab5066094a2f4d3cb116"
 ],
 "outputs": [
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station1-20261008-v06.md", "sha256": "4dd197490a9993faa02fdeb160b9b28faf61acde9980ad6a8c10f30159d8b42f"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station2-20261008-v03.md", "sha256": "88c81ed742eecd5b29d5c77a882a5f80b97370579c7109c376f94a6924637fe2"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station3-20261008-v03.md", "sha256": "f0e7b298022a37fb8867c9c5fecec3b6fa943b40eda48feaf58856cf56eeb956"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station4-20261008-v03.md", "sha256": "103d20222947828a6e5cf263b316bab033d571726bbea8db2139df6253319606"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/manuscript-station5-20261008-v03.md", "sha256": "e7701452be5ae111f9a9c496b17b9a3d5e843eda0307e3e18ec82f26d47306c0"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/outline-20261008-v06.md", "sha256": "2e489c640dc54797c55b863a4f4fc06fb7e1dfb424f15d84e02df0b2321dc43c"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/claims-20261008-v10.md", "sha256": "3993b8f5cca02c21b50d636a96e8b0f5976a365a653bc481b3e8d893781c25da"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/sources-20261008-v07.md", "sha256": "554ada435486c948a23f49a747c1354fb5a90ff4de37fb7ad04fba7a166d17df"},
  {"path": "data-expansion/parallel-20260917/research/xuankong-temple/gaps-20261008-v07.md", "sha256": "c8060696918d835c390540e95426765da0225211203420341fb82050cb09ed9f"}
 ],
 "status": "done-pending-parent-review",
 "note": ("parent-review-20260923-v01（needs_revision）与20260924-v01（需要修订）定点修订：XK-P006 ch02天沟句删（S6维基汇编转引不算解决，留研究区）；"
  "XK-P010 ch09删'位置比南北楼都高'（最高层不推相互高度）；XK-P011 ch05删'不是硬钉在石头上'、ch08删'飞'字引申'不贴崖壁/架在半空'；"
  "XK-P012 ch00/ch04票务统一（S3第四条两道票+S7(6) 60+入园免票登临0元票占配额；S4原文'仍可预定7日内'，主审所记'当天/前一天放票'实为预约时段与配额调整，7日预售期不变，'七天以内'经三页2026-10-06快照复核保留）；"
  "XK-P013时长按清洗后播读字数重算（每分钟约250字，未实测），合计约4242字/约17.0分钟，旧人工区间作废；XK-PH001 ch10'寺下峭壁'改'寺下题刻/岩石'（ch09末句同步）；"
  "XK-PH002 ch05停驻指令清除；XK-PH003图像形态与文献结构分层（XK-44）；XK-PH004'公开渠道已尽'改已查渠道清单。"
  "ch05-ch09一律行走中听、观看改条件式；ch07雷音殿限'望得见的塑像'。动态票务S2/S3/S4/S5/S7于2026-10-06抓取复核（快照dynamic-20261006/），S3/S5/S7未变。"
  "本轮新增断言仅XK-42/XK-43（均有快照），其余为删除/降级。旧版文件全部保留不覆盖。规则四件（prompt新版727行含v15、policy、guidance v15、evaluator v15）本轮实读，hash见rules_read。"
  "地图修订（XK-M001~003、VE-XK-01/02/03/05/06）列下一单元。")
})
cp['next_action'] = ('1) 本单元（五站稿新版+大纲v06+台账v07/v10）待父代理审定；'
 '2) 下一单元：地图成图修订——parent-review-20260923-v02 XK-M001删旧比例尺世界坐标绘制（保留屏定一份，不以提案层为由保留伪路径外观）、'
 'XK-M002图例"站点编号=章节顺序"改为4站12章口径、末站/终点引线改中性细线避盘（终点可并入末站标签）、'
 'XK-M003"登临入口(待核)"等待核点移出可导航层＋补寺院建筑轮廓/崖壁关系参照（不虚构地物）；'
 '同步修订文档口径VE-XK-01/02/03/05/06，含主审两点评估纠错：366.5m写约370m不构成数值错误（真正问题是同一要素两套质心算法差约30m需统一取法）、zoom碰撞检查必须用渲染后变换坐标并含引线；修订后重出四态真实渲染截图并逐图目检；'
 '3) 纯讲解约17分钟是否扩章（须有新增实质内容与来源）待父代理决定；'
 '4) route_unverified（寺内动线/检票口/可停驻处未核）解除前不制作正式音频、不接入页面；routes.js旧条目接入口径仍待父代理决定；5) 动态票务页临近交付前再核。')
cp['waiting_inputs'] = []
cp['rules_read'] = [
 {"path": "codex-k3-runner/parallel-research-prompt.txt", "sha256": "0f3c4722ac0641518a8157247b7b180a31c6213b71e870fcd94b565c83a6fd37", "note": "727行全文已读（含内嵌guidance/evaluator 20260924-v15规则全文）"},
 {"path": "codex-k3-runner/parallel-dispatch-policy-20260917.md", "sha256": "f77b3f78682f0005e0aa2b2df342289a83a355688dde62b06cbd79db6970adc0"},
 {"path": "data-expansion/editorial/narration-guidance-20260924-v15.md", "sha256": "2d4b8ec70b3d8f3b2e9f86e7ea5968d4a9b42277ab920a1c1c165f3f9751d023", "note": "全文经prompt内嵌读取（v12~v15增量适用本轮：口播不读审稿过程、时长按清洗字数、跨时代推断桥、误报冲突比对、跨章回归、地图最低内容门槛、图版逐条匹配）"},
 {"path": "data-expansion/editorial/narration-evaluator-20260924-v15.md", "sha256": "ba0aac90e063472d80cccc0b0ec4d7987db2a7716a7556c1f180332217fc1746", "note": "全文经prompt内嵌读取"}
]
cp['parent_review_read'] = ('已读本地点父代理全部版本：parent-review-20260917-v01（6c2db577…，XK-P001~P005＋待验证项）、v02（bbc6819a…，XK-P006~P009）、'
 'parent-review-20260923-v01（83c6be18…，全部12章主审needs_revision：XK-P006/P010/P011/P012/P007反复/P004+P008/P013＋评估反馈）、'
 'parent-review-20260923-v02（126bf91e…，四态地图needs_revision：XK-M001~M003＋对VE-XK-02/06的评估纠错，列下一单元）、'
 'parent-review-20260924-v01（a774b45b…，照片与claim复审：XK-PH001~PH004）。'
 '另已读text-eval 20260922-v01（F001~F009已修）、visual-eval 20260922-v01（VE-XK-01~06）。其他路线反馈归各自专线，未逐份读取。')
of = cp['open_findings']
def setf(fid, status=None, fix=None):
    for x in of:
        if x['id'] == fid:
            if status: x['status'] = status
            if fix: x['fix'] = fix
            return
setf('XK-P006', status='broadcast_fixed_pending_review（20260923-v01指仍未关闭→ch02天沟句已删station1 v06；专业原文公开渠道已尝试未取得，维持研究区）')
setf('XK-P007', status='fixed_pending_review（20260923-v01指反复→ch10"同一面崖壁同一座寺"与审稿说明句已删station5 v03，仅留"相传"自然归属）')
setf('XK-P004', status='fixed_pending_review（二次处置：0923-v01指ch05/ch06/ch09停驻指令仍未关闭→已全部清除，ch05–ch09改行走中听、观看条件式）')
setf('XK-P008', status='fixed_pending_review（二次处置：同XK-P004）')
of.extend([
 {"id": "XK-P010", "chapter": "ch09/ch01", "issue": "三教殿与南北楼并列并称'位置比它们都高'：'最高层'不能推出第三座独立高楼及相互高度关系；ch01回廊备注原仅旧稿沿用", "fix": "station4 v03 ch09删比高句，保留S1/S2支持的'全寺位置最高/最高层'与屋顶形制；ch01回廊证据层级经照片形态比对升级（XK-40②/XK-44），方位归属仍开放", "status": "fixed_pending_review"},
 {"id": "XK-P011", "chapter": "ch05/ch08", "issue": "'不是硬钉在石头上'把徐霞客审美评论改写成现代结构否定；ch08从'飞起'引申'不贴崖壁'无结构依据", "fix": "station2 v03 ch05删该句（保留引文与平实释义）；station4 v03 ch08删引申，只保留S2引文", "status": "fixed_pending_review"},
 {"id": "XK-P012", "chapter": "ch04（及ch00口径）", "issue": "ch04'同时有景区门票和登临票'与station1删'两张都要有'不一致；'可约七天以内的票'被质疑与S4六月调整冲突", "fix": "经2026-10-06快照对照：S3第四条'登临需同时购买入园票、登临票'+S7(6) 60+入园免票登临0元票占配额→两章统一口径；S4原文'仍可预定7日内'，调整为预约时段与配额非预售期（claims v10 XK-42），'七天以内'保留；删'偶尔调整'含混句", "status": "fixed_pending_review（新旧政策对照结论待父代理确认）"},
 {"id": "XK-P013", "chapter": "全稿时长/ch00×ch04×ch11", "issue": "ch10很短却标约2分钟、ch06/07标3–4分钟为人工粗估；限票保护信息三章重复", "fix": "各章按清洗后播读字数重算（每分钟约250字，未实测），合计约4242字/约17.0分钟，旧区间作废；三章分工：ch00规则+官方动机、ch04操作细节、ch11只点规则", "status": "fixed_pending_review（是否扩章留父代理决定）"},
 {"id": "XK-PH001", "chapter": "ch10（ch09末句）", "issue": "宽景照片'壮观'位于寺下前景岩石，'寺下峭壁'引导高处寻找有误；XK-41曾归为无矛盾不改", "fix": "station5 v03 ch10标题改'寺下题刻'、正文改'寺下岩石上的两个大字'；station4 v03 ch09末句同步；claims v10 XK-41修订；近行路线与观景点仍待核（gaps v07第12条）", "status": "fixed_pending_review"},
 {"id": "XK-PH002", "chapter": "ch05", "issue": "近景入口台阶/狭窄空间不支持梁下停留安全站位；照片不支持今日通行、驻足许可或人流条件", "fix": "station2 v03 ch05停驻指令全清，改'走到殿阁底下时抬头看一眼'、行走中听", "status": "fixed_pending_review"},
 {"id": "XK-PH003", "chapter": "ch01/ch09等", "issue": "宽景支持楼阁/连接廊道/支杆/凹崖形态，不证明房间身份、承重机理、方位与独立第三座更高楼；图像形态证据与文献结构说明须分开", "fix": "claims v10 XK-44分层口径；ch09不比高、方位归属维持开放；ch01回廊升为照片形态佐证", "status": "fixed_pending_review"},
 {"id": "XK-PH004", "chapter": "sources/gaps台账", "issue": "'公开渠道已尽'超出检索证据", "fix": "sources v07/gaps v07改已查渠道清单（Bing/DuckDuckGo/archive.org/知网权限），不写资料不存在", "status": "fixed_pending_review"},
 {"id": "XK-M001", "chapter": "地图成图", "issue": "zoom两图左下漂入无标签深色横线（页面内置比例尺世界坐标随缩放漂移）", "fix": "下一单元：删旧比例尺世界坐标绘制，保留屏定一份，不以提案层为由保留伪路径外观", "status": "open_next_unit"},
 {"id": "XK-M002", "chapter": "地图成图", "issue": "图例'站点编号=章节顺序'错误（4站对应12章）；末站与终点红虚线引回相同点且穿过4号盘", "fix": "下一单元：图例改4站12章口径；引线改中性细线避盘，终点并入末站标签", "status": "open_next_unit"},
 {"id": "XK-M003", "chapter": "地图数据层/成图", "issue": "无可辨寺院建筑轮廓与关键参照；寺与寺下共用坐标散开非真实空间定位；'登临入口(待核)'不能以固定盘导航", "fix": "下一单元：待核点移出可导航层，补建筑/崖壁关系依据（不虚构地物）；同步VE-XK-01/02/03/05/06文档口径与主审两点评估纠错（366.5≈约370不算错、两套质心需统一取法；zoom碰撞用渲染后坐标含引线）", "status": "open_next_unit"}
])
json.dump(cp, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('checkpoint updated, units:', len(cp['completed_units']), 'findings:', len(cp['open_findings']))
