#!/usr/bin/env python
"""Apply DW candidate patches (transcript-line before/after) onto production sources.

Maps each edit back to its source:
- 讲给你听  -> stop.script (strip tellLines opener both sides)
- 看细节    -> stop.notes[0]
- 往事      -> stop.notes[1]
- 换个角度  -> stop.notes[2] (strip angleLines suffix candidates)
- 现场锚点  -> app.js contentAnchors entry
- 路线元数据 -> route theme/duration/distance/start/end fields
- 站位说明  -> stop title/location fields
- retire (after=null) -> remove notes[i] element when it matches exactly
- skipped: template chapters (到站/先看/留白/下一站/最后一眼) and intro
  chapters (开场站位/路线看法/第一步/城市开场) — generator-level, reported.

Usage:  python scripts/apply-dw-candidates.py [--apply]
Default is dry-run (report only).
"""
import json, re, io, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CAND = os.path.join(ROOT, "data-expansion", "parallel-20260917", "reviews", "十六城-累计候选-20261128-v01.json")

TELL_OPENERS = ["讲讲你眼前这个东西。", "说正经的了。", "现在讲它。", "来说这个。", "你听这段。", "说说它。", "讲正题。", "这一段你听一下。"]
ANGLE_SUFFIXES = [
    "旁边不挤的话，往侧面挪几步再看一次，位置变了，看到的东西也跟着变。",
    "要是方便，绕到侧面再看一眼，有些细节只有侧着才露出来。",
    "退一步再看。", "往边上让半步再看，比正对着能看到更多。",
    "换个站位再看一次，和刚才看到的对一对。",
    "走近两步看细节：", "蹲下一点或者站远一点，轮廓会不一样。",
    "从边上斜着看一眼，正面看不出的层次在那儿。",
]
LINE_PREFIX = re.compile(r"^- \[(\d+:\d+ )?[^\]]+\] ")

def body_of(line):
    if line is None:
        return None
    s = LINE_PREFIX.sub("", line)
    s = re.sub(r"^- (?=[^\[])", "", s, count=1)
    return s

def strip_tell(body):
    for op in TELL_OPENERS:
        if body.startswith(op):
            return body[len(op):]
    return body

def strip_angle(body):
    for suf in ANGLE_SUFFIXES:
        i = body.find(suf)
        if i != -1:
            return body[:i]
    return body

CONTENT_TYPES = {"讲给你听", "看细节", "往事", "换个角度", "现场锚点"}
SKIP_TYPES = {"到站", "先看", "留白", "下一站", "最后一眼", "开场站位", "路线看法", "第一步", "城市开场"}
META_TYPES = {"路线元数据", "站位说明"}

def main():
    apply = "--apply" in sys.argv
    d = json.load(open(CAND, encoding="utf-8"))
    edits = d["edits"]

    report = {"applied": [], "skipped": [], "ambiguous": [], "manual": []}

    app_path = os.path.join(ROOT, "app.js")
    app_src = io.open(app_path, encoding="utf-8").read()

    # contentAnchors region (现场锚点)
    anchor_start = app_src.find("contentAnchors")
    anchor_end = app_src.find("\n};", anchor_start)
    anchor_region = app_src[anchor_start:anchor_end] if anchor_start != -1 else ""

    files_changed = {}

    def edit_file(path, old, new, eid, note=""):
        nonlocal files_changed
        src = files_changed.get(path) or io.open(path, encoding="utf-8").read()
        if src.count(old) != 1:
            return False
        src = src.replace(old, new, 1)
        files_changed[path] = src
        return True

    for e in edits:
        ct = e.get("chapterType", "?")
        city = e["file"][:-3]
        city_path = os.path.join(ROOT, "data-expansion", f"{city}.js")
        city_src = io.open(city_path, encoding="utf-8").read() if os.path.exists(city_path) else ""
        before = body_of(e["before"])
        after = body_of(e.get("after")) if e.get("after") is not None else None
        eid = e["id"]

        if ct in SKIP_TYPES:
            report["skipped"].append({"id": eid, "type": ct, "reason": "generator-template-level"})
            continue

        if ct in META_TYPES:
            if ct == "路线元数据":
                # parse both sides
                def parse_meta(s):
                    m = re.match(r"主题：(.+)；时长 (.+)；距离 (.+)；(.+) → (.+)$", s)
                    if m:
                        return m.groups()
                    m = re.match(r"主题：(.+)；源稿预计用时（未实测） (.+)；源稿距离（未实测） (.+)；(.+) → (.+)；站点序列仅作观察主题索引，非已验证连续游线$", s)
                    return m.groups() if m else None
                bm = parse_meta(before)
                am = parse_meta(after) if after else None
                if not bm:
                    report["manual"].append({"id": eid, "type": ct, "reason": "before parse failed", "before": before[:80]})
                    continue
                if after and not am:
                    report["manual"].append({"id": eid, "type": ct, "reason": "after parse failed", "after": after[:80]})
                    continue
                if after and bm == am:
                    report["skipped"].append({"id": eid, "type": ct, "reason": "format-only change, covered by generator update"})
                    continue
                # locate route by unique theme line in sources
                theme_old = bm[0]
                city_has = f'theme: "{theme_old}"' in city_src
                app_has = f'theme: "{theme_old}"' in app_src
                if city_has:
                    tgt = city_path
                elif app_has:
                    tgt = app_path
                else:
                    report["manual"].append({"id": eid, "type": ct, "reason": "theme not found", "theme": theme_old[:40]})
                    continue
                tgt_src = files_changed.get(tgt) or io.open(tgt, encoding="utf-8").read()
                # replace each field if changed
                pairs = [("theme", bm[0], am[0]), ("duration", bm[1], am[1]), ("distance", bm[2], am[2]), ("start", bm[3], am[3]), ("end", bm[4], am[4])]
                changed = 0
                for fld, o, n in pairs:
                    if o == n:
                        continue
                    old_frag = f'{fld}: "{o}"'
                    new_frag = f'{fld}: "{n}"'
                    if tgt_src.count(old_frag) == 1:
                        tgt_src = tgt_src.replace(old_frag, new_frag, 1)
                        changed += 1
                files_changed[tgt] = tgt_src
                report["applied"].append({"id": eid, "type": ct, "file": os.path.basename(tgt), "fields": changed})
            else:  # 站位说明
                m1 = re.match(r"#### 第 \d+ 站：(.+)（站位：(.+)）$", before)
                m2 = re.match(r"#### 第 \d+ 站：(.+)（站位：(.+)）$", after) if after else None
                if not m1 or not m2:
                    report["manual"].append({"id": eid, "type": ct, "reason": "heading parse failed"})
                    continue
                title_old, loc_old = m1.groups()
                title_new, loc_new = m2.groups()
                # find the stop with this title in city file first, then app.js
                done = False
                for path, src in ((city_path, city_src), (app_path, app_src)):
                    tgt_src = files_changed.get(path) or src
                    t_frag = f'title: "{title_old}"'
                    if tgt_src.count(t_frag) == 1:
                        tgt_src = tgt_src.replace(t_frag, f'title: "{title_new}"', 1)
                        l_frag = f'location: "{loc_old}"'
                        if loc_old != loc_new and tgt_src.count(l_frag) == 1:
                            tgt_src = tgt_src.replace(l_frag, f'location: "{loc_new}"', 1)
                        files_changed[path] = tgt_src
                        done = True
                        break
                if done:
                    report["applied"].append({"id": eid, "type": ct, "title": title_new})
                else:
                    report["manual"].append({"id": eid, "type": ct, "reason": "title not unique", "title": title_old[:40]})
            continue

        if ct == "现场锚点":
            # transcript line carries a "现场锚点：" prefix that the anchors map lacks
            if before.startswith("现场锚点："):
                before = before[len("现场锚点："):]
            if after is not None and after.startswith("现场锚点："):
                after = after[len("现场锚点："):]
            if after is None:
                # retire anchor: set to empty string
                frag = f'"{before}"'
                if app_src.count(frag) == 1:
                    tgt_src = files_changed.get(app_path) or app_src
                    tgt_src = tgt_src.replace(frag, '""', 1)
                    files_changed[app_path] = tgt_src
                    report["applied"].append({"id": eid, "type": ct, "action": "retire-anchor"})
                else:
                    report["manual"].append({"id": eid, "type": ct, "reason": "anchor not unique (retire)"})
            else:
                frag = f'"{before}"'
                # count across full app_src (anchor region only contains anchors)
                if app_src.count(frag) == 1:
                    tgt_src = files_changed.get(app_path) or app_src
                    tgt_src = tgt_src.replace(frag, f'"{after}"', 1)
                    files_changed[app_path] = tgt_src
                    report["applied"].append({"id": eid, "type": ct, "anchor": after[:40]})
                else:
                    report["manual"].append({"id": eid, "type": ct, "reason": "anchor not unique"})
            continue

        # content chapters
        if ct in CONTENT_TYPES:
            body = strip_tell(before) if ct == "讲给你听" else (strip_angle(before) if ct == "换个角度" else before)
            if ct == "换个角度" and not body.strip():
                report["skipped"].append({"id": eid, "type": ct, "reason": "angle-template-only"})
                continue
            if ct == "讲给你听":
                new_body = strip_tell(after) if after else None
            elif ct == "换个角度":
                new_body = strip_angle(after) if after else None
            else:
                new_body = after
            if new_body is not None and not new_body.strip():
                new_body = None

            frag = f'"{body}"'
            c1 = city_src.count(frag)
            a_src = files_changed.get(app_path) or app_src
            c2 = a_src.count(frag)
            if c1 == 1:
                tgt, tgt_src = city_path, files_changed.get(city_path) or city_src
            elif c2 == 1:
                tgt, tgt_src = app_path, a_src
            elif c1 == 0 and c2 == 0:
                report["manual"].append({"id": eid, "type": ct, "reason": "not found", "before": body[:80]})
                continue
            else:
                report["ambiguous"].append({"id": eid, "type": ct, "c1": c1, "c2": c2})
                continue

            if after is None:
                # retire: remove the whole string element (drop optional trailing comma)
                old_elem = f'"{body}"'
                new_src = tgt_src.replace(old_elem, "", 1)
                # clean up comma artifacts:  , ,  or [,  or ,]
                new_src = re.sub(r"\[\s*,", "[", new_src)
                new_src = re.sub(r",\s*\]", "]", new_src)
                new_src = re.sub(r",\s*,", ",", new_src)
                files_changed[tgt] = new_src
                report["applied"].append({"id": eid, "type": ct, "action": "retire", "file": os.path.basename(tgt)})
            else:
                tgt_src = tgt_src.replace(frag, f'"{new_body}"', 1)
                files_changed[tgt] = tgt_src
                report["applied"].append({"id": eid, "type": ct, "file": os.path.basename(tgt), "after": new_body[:40]})
            continue

        report["skipped"].append({"id": eid, "type": ct, "reason": "unhandled-type"})

    # summary
    counts = {k: len(v) for k, v in report.items()}
    print(json.dumps(counts, ensure_ascii=False))
    by_type = {}
    for r in report["applied"]:
        by_type[r["type"]] = by_type.get(r["type"], 0) + 1
    print("applied by type:", json.dumps(by_type, ensure_ascii=False))
    sk_type = {}
    for r in report["skipped"]:
        sk_type[r["type"]] = sk_type.get(r["type"], 0) + 1
    print("skipped by type:", json.dumps(sk_type, ensure_ascii=False))
    man_type = {}
    for r in report["manual"]:
        man_type[r["type"]] = man_type.get(r["type"], 0) + 1
    print("manual by type:", json.dumps(man_type, ensure_ascii=False))
    amb = report["ambiguous"]
    print("ambiguous:", len(amb), json.dumps(amb[:5], ensure_ascii=False)[:400])

    out = os.path.join(ROOT, "data-expansion", "parallel-20260917", "reviews", "_apply-report-20261202.json")
    json.dump(report, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("report:", out)

    if apply:
        for path, src in files_changed.items():
            io.open(path, "w", encoding="utf-8", newline="").write(src)
            print("WROTE:", os.path.basename(path))
    else:
        print("DRY-RUN: no files written (run with --apply to write)")

if __name__ == "__main__":
    main()
