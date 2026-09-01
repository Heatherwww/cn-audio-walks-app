# -*- coding: utf-8 -*-
"""把 markdown 转成易读的 Word 文档（支持标题/表格/列表/引用/图片）。
用法:
  .venv-tts/Scripts/python.exe linguistic-study/md_to_docx.py [src.md] [dst.docx]
默认: linguistic-study/REPORT.md -> linguistic-study/REPORT.docx
"""
import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "REPORT.md"
DST = Path(sys.argv[2]) if len(sys.argv) > 2 else SRC.with_suffix(".docx")

EAST_FONT = "微软雅黑"
LATIN_FONT = "Calibri"


def set_run_font(run, size=None, bold=None, color=None):
    run.font.name = LATIN_FONT
    run._element.rPr.rFonts.set(qn("w:eastAsia"), EAST_FONT)
    if size:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if color:
        run.font.color.rgb = RGBColor(*color)


def add_runs(par, text, base_size=11):
    """处理行内 **bold** 和 `code`，其余原样。"""
    for tok in re.split(r"(\*\*[^*]+\*\*|`[^`]+`)", text):
        if not tok:
            continue
        if tok.startswith("**") and tok.endswith("**"):
            r = par.add_run(tok[2:-2])
            set_run_font(r, base_size, bold=True)
        elif tok.startswith("`") and tok.endswith("`"):
            r = par.add_run(tok[1:-1])
            r.font.name = "Consolas"
            r._element.rPr.rFonts.set(qn("w:eastAsia"), EAST_FONT)
            r.font.size = Pt(base_size - 0.5)
        else:
            r = par.add_run(tok)
            set_run_font(r, base_size)


def style_doc(doc):
    st = doc.styles["Normal"]
    st.font.name = LATIN_FONT
    st.font.size = Pt(11)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), EAST_FONT)
    pf = st.paragraph_format
    pf.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    pf.line_spacing = 1.4
    pf.space_after = Pt(6)


def add_heading(doc, text, level):
    sizes = {1: 20, 2: 15, 3: 12.5}
    colors = {1: (0x1F, 0x3B, 0x63), 2: (0x1F, 0x3B, 0x63), 3: (0x40, 0x40, 0x40)}
    par = doc.add_paragraph()
    par.paragraph_format.space_before = Pt(18 if level == 1 else 14 if level == 2 else 10)
    par.paragraph_format.space_after = Pt(6)
    text = re.sub(r"\*\*", "", text)
    r = par.add_run(text)
    set_run_font(r, sizes.get(level, 12), bold=True, color=colors.get(level, (0, 0, 0)))
    if level == 1:
        par.paragraph_format.keep_with_next = True
    return par


def add_table(doc, rows):
    # 去掉分隔行（---）
    rows = [r for r in rows if not re.match(r"^\s*\|?[\s:\-|]+\|?\s*$", r)]
    cells = [[c.strip() for c in re.sub(r"^\||\|$", "", r).split("|")] for r in rows]
    ncol = max(len(r) for r in cells)
    cells = [r + [""] * (ncol - len(r)) for r in cells]
    table = doc.add_table(rows=len(cells), cols=ncol)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(cells):
        for j, val in enumerate(row):
            cell = table.cell(i, j)
            par = cell.paragraphs[0]
            par.paragraph_format.space_after = Pt(2)
            par.paragraph_format.space_before = Pt(2)
            val = val.replace("<br>", "\n")
            val = val.replace("`", "")
            r = par.add_run(re.sub(r"\*\*", "", val))
            if i == 0:
                set_run_font(r, 9.5, bold=True, color=(0xFF, 0xFF, 0xFF))
                cell._tc.get_or_add_tcPr().append(parse_shading("1F3B63"))
            else:
                set_run_font(r, 9.5)
                if i % 2 == 0:
                    cell._tc.get_or_add_tcPr().append(parse_shading("EEF2F7"))
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def parse_shading(hexcolor):
    from docx.oxml import OxmlElement
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), hexcolor)
    return shd


def main():
    doc = Document()
    style_doc(doc)
    # 页边距放宽一点
    for sec in doc.sections:
        sec.left_margin = sec.right_margin = Pt(72)
        sec.top_margin = sec.bottom_margin = Pt(64)

    lines = SRC.read_text(encoding="utf-8").splitlines()
    i = 0
    in_code = False
    while i < len(lines):
        line = lines[i]
        if line.strip().startswith("```"):
            in_code = not in_code
            i += 1
            continue
        if in_code:
            par = doc.add_paragraph()
            r = par.add_run(line)
            r.font.name = "Consolas"
            r.font.size = Pt(9)
            i += 1
            continue
        if not line.strip():
            i += 1
            continue
        # 图片：![alt](path)
        m = re.match(r"^\s*!\[([^\]]*)\]\(([^)]+)\)\s*$", line)
        if m:
            img = (SRC.parent / m.group(2)).resolve()
            if img.exists():
                par = doc.add_paragraph()
                par.alignment = WD_ALIGN_PARAGRAPH.CENTER
                par.add_run().add_picture(str(img), width=Inches(5.5))
                if m.group(1):
                    cap = doc.add_paragraph()
                    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = cap.add_run(m.group(1))
                    set_run_font(r, 9, color=(0x88, 0x88, 0x88))
            i += 1
            continue
        # 表格块
        if line.strip().startswith("|"):
            block = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                block.append(lines[i])
                i += 1
            add_table(doc, block)
            continue
        m = re.match(r"^(#{1,4})\s+(.*)", line)
        if m:
            add_heading(doc, m.group(2), min(len(m.group(1)), 3))
            i += 1
            continue
        if line.strip() == "---":
            i += 1
            continue
        if line.lstrip().startswith(">"):
            par = doc.add_paragraph()
            par.paragraph_format.left_indent = Pt(18)
            add_runs(par, re.sub(r"^\s*>\s?", "", line), base_size=9.5)
            for r in par.runs:
                r.font.color.rgb = RGBColor(0x60, 0x60, 0x60)
            i += 1
            continue
        m = re.match(r"^(\s*)-\s+(.*)", line)
        if m:
            indent = len(m.group(1)) // 2
            par = doc.add_paragraph(style="List Bullet" if indent == 0 else "List Bullet 2")
            add_runs(par, m.group(2))
            i += 1
            continue
        m = re.match(r"^(\s*)\d+\.\s+(.*)", line)
        if m:
            par = doc.add_paragraph(style="List Number")
            add_runs(par, m.group(2))
            i += 1
            continue
        par = doc.add_paragraph()
        add_runs(par, line)
        i += 1

    doc.save(DST)
    print("saved ->", DST)


if __name__ == "__main__":
    main()
