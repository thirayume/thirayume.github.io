# -*- coding: utf-8 -*-
"""Read/write content/*.md (YAML front matter) and convert to/from Excel-shaped rows."""
import os, re, glob, yaml
from schema import COLLECTIONS, PROFILE_KEYS, SITE_KEYS, CERT_LIBRARY

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")

# ---------- front matter io ----------
def read_md(path):
    txt = open(path, encoding="utf-8").read()
    m = re.match(r"^---\s*\n(.*?)\n---\s*(?:\n|$)(.*)$", txt, re.S)
    if not m:
        return {}, txt
    return (yaml.safe_load(m.group(1)) or {}), m.group(2)

def write_md(path, data, body=""):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fm = yaml.safe_dump(data, allow_unicode=True, sort_keys=False, width=100000, default_flow_style=False)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("---\n" + fm + "---\n" + (body or ""))

# ---------- value conversion (md value <-> Excel cell) ----------
def to_cell(field, v):
    w = field["widget"]
    if w == "bool":
        if field["header"] == "Include":
            return "N" if v is False else "Y"
        return "Y" if v else "N"
    if w == "list":
        if v is None: return ""
        if isinstance(v, str): return v
        sep = " | " if field["header"].startswith("Bullets") else ", "
        return sep.join(str(x) for x in v if str(x).strip())
    if w == "images":
        if not v: return ""
        if isinstance(v, str): return v
        return ", ".join(str(x).strip() for x in v if str(x).strip())
    if w == "links":
        if not v: return ""
        if isinstance(v, str): return v
        return "; ".join(((l.get("label") or "").strip() + "=" if (l.get("label") or "").strip() else "") + (l.get("url") or "").strip()
                         for l in v if (l.get("url") or "").strip())
    if v is None: return ""
    if w == "number": return v
    return v if isinstance(v, str) else str(v)

def from_cell(field, v):
    """Excel cell (already cleaned to str, except Order) -> md value"""
    w = field["widget"]
    s = "" if v is None else str(v).strip()
    if w == "bool":
        if field["header"] == "Include":
            return s.upper() != "N"
        return s.upper() == "Y"
    if w == "number":
        try:
            f = float(s); return int(f) if f.is_integer() else f
        except ValueError: return None
    if w == "list":
        if not s: return []
        sep = "|" if field["header"].startswith("Bullets") else ","
        return [x.strip() for x in s.split(sep) if x.strip()]
    if w == "images":
        return [x.strip() for x in s.split(",") if x.strip()] if s else []
    if w == "links":
        out = []
        for part in s.split(";"):
            part = part.strip()
            if not part: continue
            if "=" in part and not part.lower().startswith("http"):
                lab, url = part.split("=", 1); out.append({"label": lab.strip(), "url": url.strip()})
            else:
                out.append({"label": "", "url": part})
        return out
    return s

# ---------- loaders used by build_data.py ----------
def _entries(folder):
    files = sorted(glob.glob(os.path.join(CONTENT, folder, "*.md")))
    return [(f, read_md(f)[0]) for f in files]

def rows(sheet):
    """Rows of a sheet in file-name order, keyed by the old Excel headers."""
    spec = COLLECTIONS[sheet]
    out = []
    for _, d in _entries(spec["folder"]):
        rec = {fld["header"]: to_cell(fld, d.get(fld["key"])) for fld in spec["fields"]}
        if sheet == "Documents":
            rec["Publish"] = "Y"   # only published letters are stored in the public repo
        out.append(rec)
    return out

def profile():
    d, _ = read_md(os.path.join(CONTENT, "profile.md"))
    return {k: ("" if d.get(k) is None else str(d.get(k))) for k in PROFILE_KEYS if k in d}

def site():
    d, _ = read_md(os.path.join(CONTENT, "site.md"))
    return {k: {"en": str((d.get(k) or {}).get("en") or ""), "th": str((d.get(k) or {}).get("th") or "")} for k in SITE_KEYS if k in d}

def cert_library():
    out = []
    for f, d in _entries(CERT_LIBRARY["folder"]):
        if d.get("include") is False: continue
        out.append({k: ("" if d.get(k) is None else str(d.get(k))) for k in ("date", "issuer", "title", "category", "thumb", "image")})
    return out

SHEETS = list(COLLECTIONS)
