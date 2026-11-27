from pathlib import Path
import re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'DOCUMENTACION-INTEGRAL-HSUBASTAS.md'
OUTPUT = ROOT / 'DOCUMENTACION-INTEGRAL-HSUBASTAS.docx'
INK = '243A31'
OLIVE = '6B7956'
SAND = 'F1EEE5'
MUTED = '59635C'

doc = Document()
sec = doc.sections[0]
sec.top_margin, sec.bottom_margin = Inches(.72), Inches(.68)
sec.left_margin, sec.right_margin = Inches(.78), Inches(.78)

styles = doc.styles
normal = styles['Normal']
normal.font.name = 'Aptos'
normal.font.size = Pt(9.3)
normal.font.color.rgb = RGBColor.from_string('29332E')
normal.paragraph_format.space_after = Pt(5)
normal.paragraph_format.line_spacing = 1.12
for key, size, color in [('Title', 26, INK), ('Heading 1', 17, INK), ('Heading 2', 12.2, OLIVE), ('Heading 3', 10.2, INK)]:
    s = styles[key]
    s.font.name = 'Aptos Display' if key != 'Heading 3' else 'Aptos'
    s.font.size = Pt(size)
    s.font.bold = key != 'Title'
    s.font.color.rgb = RGBColor.from_string(color)
    s.paragraph_format.space_before = Pt(12 if key != 'Title' else 0)
    s.paragraph_format.space_after = Pt(5)
    s.paragraph_format.keep_with_next = True

header = sec.header.paragraphs[0]
header.text = 'HSUBASTAS  /  DOCUMENTACIÓN DEL SISTEMA'
header.style = styles['Caption']
header.runs[0].font.color.rgb = RGBColor.from_string(OLIVE)
header.runs[0].font.bold = True
header.runs[0].font.size = Pt(8)
footer = sec.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = footer.add_run('HSubastas  ·  ')
r.font.size = Pt(8); r.font.color.rgb = RGBColor.from_string(MUTED)
field = OxmlElement('w:fldSimple'); field.set(qn('w:instr'), 'PAGE'); footer._p.append(field)

def shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd'); shd.set(qn('w:fill'), fill); tc_pr.append(shd)

def set_cell_margins(cell, top=85, start=95, bottom=85, end=95):
    tc = cell._tc; tcPr = tc.get_or_add_tcPr()
    mar = tcPr.first_child_found_in('w:tcMar')
    if mar is None:
        mar = OxmlElement('w:tcMar'); tcPr.append(mar)
    for m, v in [('top',top),('start',start),('bottom',bottom),('end',end)]:
        node = mar.find(qn('w:'+m))
        if node is None: node = OxmlElement('w:'+m); mar.append(node)
        node.set(qn('w:w'), str(v)); node.set(qn('w:type'), 'dxa')

def add_inline(p, text):
    parts = re.split(r'(\*\*.*?\*\*)', text)
    for part in parts:
        if not part: continue
        bold = part.startswith('**') and part.endswith('**')
        run = p.add_run(part[2:-2] if bold else part)
        run.bold = bold

def add_para(text, style=None):
    p = doc.add_paragraph(style=style)
    add_inline(p, text)
    return p

lines = SOURCE.read_text(encoding='utf-8').splitlines()
i = 0
seen_title = False
while i < len(lines):
    line = lines[i].rstrip()
    if not line.strip(): i += 1; continue
    if line.startswith('|'):
        raw = []
        while i < len(lines) and lines[i].strip().startswith('|'):
            cells = [x.strip() for x in lines[i].strip().strip('|').split('|')]
            if not all(re.fullmatch(r':?-{3,}:?', c or '-') for c in cells): raw.append(cells)
            i += 1
        if raw:
            n = max(map(len, raw)); table = doc.add_table(rows=0, cols=n)
            table.alignment = WD_TABLE_ALIGNMENT.CENTER
            table.autofit = True
            for ri, row in enumerate(raw):
                cells = table.add_row().cells
                for ci in range(n):
                    cell = cells[ci]; cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
                    set_cell_margins(cell)
                    if ri == 0: shade(cell, INK)
                    elif ri % 2 == 0: shade(cell, 'F5F4EF')
                    p = cell.paragraphs[0]; p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.0
                    add_inline(p, row[ci] if ci < len(row) else '')
                    for run in p.runs:
                        run.font.size = Pt(7.6)
                        if ri == 0: run.bold = True; run.font.color.rgb = RGBColor(255,255,255)
            doc.add_paragraph().paragraph_format.space_after = Pt(1)
        continue
    if line.startswith('# '):
        title = line[2:].strip()
        if not seen_title:
            p = doc.add_paragraph(style='Title'); add_inline(p, title); seen_title = True
        else: add_para(title, 'Heading 1')
        i += 1; continue
    if line.startswith('## '):
        text = line[3:].strip()
        if text == 'Guía funcional, técnica y de evolución':
            p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(18)
            r = p.add_run(text); r.font.size = Pt(14); r.font.color.rgb = RGBColor.from_string(OLIVE)
        else: add_para(text, 'Heading 1')
        i += 1; continue
    if line.startswith('### '): add_para(line[4:].strip(), 'Heading 2'); i += 1; continue
    if line.startswith('- '):
        p = doc.add_paragraph(style='List Bullet'); p.paragraph_format.space_after = Pt(2); add_inline(p, line[2:].strip()); i += 1; continue
    if re.match(r'^\d+\. ', line):
        p = doc.add_paragraph(style='List Number'); p.paragraph_format.space_after = Pt(2); add_inline(p, re.sub(r'^\d+\. ', '', line)); i += 1; continue
    if line.startswith('**') and line.endswith('  '):
        add_para(line.strip()); i += 1; continue
    content = line.strip()
    i += 1
    while i < len(lines) and lines[i].strip() and not lines[i].startswith(('#', '|', '- ')) and not re.match(r'^\d+\. ', lines[i]):
        content += ' ' + lines[i].strip(); i += 1
    add_para(content)

doc.core_properties.title = 'Documentación integral del sistema HSubastas'
doc.core_properties.subject = 'Guía funcional, técnica y de evolución de la plataforma'
doc.core_properties.author = 'HSubastas'
doc.save(OUTPUT)
print(OUTPUT)
