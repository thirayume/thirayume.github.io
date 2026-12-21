# -*- coding: utf-8 -*-
"""Backup export: content/*.md -> build/out/CV_Content_Export.xlsx
Same sheet names and column headers as the retired master Excel (private columns excluded)."""
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
import content
from schema import COLLECTIONS, PROFILE_KEYS, SITE_KEYS, CERT_LIBRARY

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out"); os.makedirs(OUT, exist_ok=True)
HEAD = Font(bold=True, color="FFFFFF"); FILL = PatternFill("solid", fgColor="1F3864")

def header(ws, cols):
    ws.append(cols)
    for c in ws[1]:
        c.font = HEAD; c.fill = FILL; c.alignment = Alignment(vertical="center")
    ws.freeze_panes = "A2"

wb = Workbook()
ws = wb.active; ws.title = "README"
for line in ["Thirayu Meererksom — CV content export (backup)",
             "Source of truth: content/*.md in github.com/thirayume/thirayume.github.io (edit at /admin).",
             "This file is generated automatically on every build; editing it does not change the site."]:
    ws.append([line])

ws = wb.create_sheet("Profile"); header(ws, ["Key", "Value"])
for k, v in content.profile().items(): ws.append([k, v])

for sheet, spec in COLLECTIONS.items():
    ws = wb.create_sheet(sheet)
    cols = [f["header"] for f in spec["fields"]]
    header(ws, cols)
    for r in content.rows(sheet):
        ws.append([r.get(c, "") for c in cols])

ws = wb.create_sheet("Site"); header(ws, ["Key", "EN", "TH"])
for k, v in content.site().items(): ws.append([k, v["en"], v["th"]])

ws = wb.create_sheet("Cert_Library"); header(ws, ["Date", "Issuer", "Title", "Category", "Thumb", "Image"])
for c in content.cert_library(): ws.append([c["date"], c["issuer"], c["title"], c["category"], c["thumb"], c["image"]])

for ws in wb.worksheets:
    for col in ws.columns:
        width = min(60, max(8, max(len(str(c.value or "")) for c in col[:60]) + 2))
        ws.column_dimensions[col[0].column_letter].width = width

path = os.path.join(OUT, "CV_Content_Export.xlsx")
wb.save(path)
print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
