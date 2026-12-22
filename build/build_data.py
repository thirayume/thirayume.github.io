# -*- coding: utf-8 -*-
"""Single source of truth: read content/*.md (edited in /admin) and emit
   - build/data.json        (consumed by all CV generators)
   - assets/data.js         (consumed by the portfolio website)
   - assets/certs.js        (consumed by certificates.html)
Replaces the old excel_to_json.py; logic below is unchanged, only the row source differs.
"""
import os, json, re
import content

_MONTHS = {m:i for i,m in enumerate(['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],1)}
def datekey(s):
    s = (s or "").lower()
    ym = re.search(r'(20\d\d)', s); year = int(ym.group(1)) if ym else 0
    mon = next((n for nm,n in _MONTHS.items() if nm in s), 0)
    dm = re.search(r'\b(\d{1,2})\b', s); day = int(dm.group(1)) if dm else 0
    return (year, mon, day)

# "{{years}}" = full years of experience since the first job (May 2008, the GAS2008 project);
# "{{years:2009}}" / "{{years:2009-05}}" = full years since another start. The website keeps the tokens and
# resolves them live in the browser (index.html), so the number moves on by itself every year; the CV
# generators get them resolved here, at build time.
import datetime
CAREER_START = (2008, 5)
_YEARS = re.compile(r"\{\{years(?::(\d{4})(?:-(\d{1,2}))?)?\}\}")
def years_since(y, m, today=None):
    t = today or datetime.date.today()
    return t.year - y - (1 if t.month < m else 0)
def resolve_years(v):
    if isinstance(v, str):
        return _YEARS.sub(lambda mo: str(years_since(int(mo.group(1)), int(mo.group(2) or 1)) if mo.group(1) else years_since(*CAREER_START)), v)
    if isinstance(v, list): return [resolve_years(x) for x in v]
    if isinstance(v, dict): return {k: resolve_years(x) for k, x in v.items()}
    return v

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PORT = os.path.join(ROOT, "assets")
class _WB:  # sheet names available in content/
    sheetnames = content.SHEETS + ["Site"]
wb = _WB()
# Optional local-only overlay (never in the public repo): ../private/private_fields.json next to the repo
_PRIV = os.path.join(os.path.dirname(ROOT), "private", "private_fields.json")
PRIVATE = json.load(open(_PRIV, encoding="utf-8")) if os.path.exists(_PRIV) else {}

def clean(v):
    if v is None: return ""
    s = str(v)
    if "<<<" in s: s = s.split("<<<")[0].strip()
    if "NEED-CHECK" in s: s = ""
    return s.strip()

def profile(): return content.profile()
def rows(sheet): return content.rows(sheet)

def inc(r): return str(r.get("Include", "Y")).strip().upper() != "N"
def order(r):
    try: return float(r.get("Order") or 9999)
    except: return 9999
def pick(sheet): return sorted([r for r in rows(sheet) if inc(r)], key=order)
def bil(r, base): return {"en": clean(r.get(base + "_EN")), "th": clean(r.get(base + "_TH")) or clean(r.get(base + "_EN"))}
def bullets(s):
    s = clean(s)
    return [b.strip() for b in s.split("|") if b.strip()] if s else []

def links(s):
    """'Label=URL; Label2=URL2' or a bare URL -> [[label, url], ...]"""
    out = []
    for part in clean(s).split(";"):
        part = part.strip()
        if not part: continue
        if "=" in part and not part.lower().startswith("http"):
            lab, url = part.split("=", 1); out.append([lab.strip(), url.strip()])
        else: out.append(["", part])
    return out

P = profile()
data = {
  "profile": {
    "name": {"en": P.get("name_en",""), "th": P.get("name_th","")},
    "headline": {"en": P.get("headline_en",""), "th": P.get("headline_th","")},
    "summary": {"en": P.get("summary_en",""), "th": P.get("summary_th","")},
    "phone": P.get("phone",""), "email": P.get("email",""), "email2": P.get("email2",""),
    "website": P.get("website",""), "linkedin": P.get("linkedin",""), "orcid": P.get("orcid",""),
    "github1": P.get("github1",""), "github2": P.get("github2",""),
    "location": {"en": P.get("location_en",""), "th": P.get("location_th","")},
    "languages": {"en": P.get("languages_en",""), "th": P.get("languages_th","")},
    "photo": ("portfolio/assets/headshot.jpg" if P.get("photo") in (None, "", "assets/headshot.jpg") else P["photo"]),
  },
  "education":   [{"degree": bil(r,"Degree"), "org": bil(r,"Institution"), "year": clean(r.get("Year")), "detail": bil(r,"Detail")} for r in pick("Education")],
  "experience":  [{"title": bil(r,"Title"), "org": bil(r,"Org"), "period": clean(r.get("Period")), "bullets": {"en": bullets(r.get("Bullets_EN")), "th": bullets(r.get("Bullets_TH")) or bullets(r.get("Bullets_EN"))}} for r in pick("Experience")],
  "consulting":  [{"role": bil(r,"Role"), "client": clean(r.get("Client_Program")), "topic": bil(r,"Topic"), "period": clean(r.get("Period")), "note": clean(r.get("Note"))} for r in pick("Consulting_Advisory")],
  "speaking":    [{"date": clean(r.get("Date")), "event": bil(r,"Event"), "org": bil(r,"Organizer"), "topic": bil(r,"Topic"), "location": clean(r.get("Location")), "role": clean(r.get("Role")), "status": clean(r.get("Status")), "docs": links(r.get("Docs"))} for r in pick("Speaking")],
  "topics":      [bil(r,"Topic") for r in pick("Speaking_Topics")],
  "gov":         [bil(r,"Name") for r in pick("Government_Clients")],
  "publications":[{"type": clean(r.get("Type")), "citation": clean(r.get("Citation")), "year": clean(r.get("Year")), "link": clean(r.get("Link")), "featured": clean(r.get("Featured"))} for r in pick("Publications")],
  "projects":    [{"category": clean(r.get("Category")), "name": clean(r.get("Name")), "desc": bil(r,"Desc"), "tags": clean(r.get("Tags")), "client": PRIVATE.get("projects_client", {}).get(clean(r.get("Name")), ""),
                   "access": clean(r.get("Access")) or "public",
                   # private systems never publish their URLs (they live in private_fields.json → projects_links)
                   "links": [] if clean(r.get("Access")) == "private" else links(r.get("Link")),
                   "featured": clean(r.get("Featured")).upper() == "Y", "image": clean(r.get("Image")),
                   "gallery": [x.strip() for x in clean(r.get("Gallery")).split(",") if x.strip()]} for r in pick("Projects")],
  "honors":      ([{"year": clean(r.get("Year")), "type": clean(r.get("Type")), "title": bil(r,"Title"), "org": bil(r,"Org")} for r in pick("Honors")]
                  if "Honors" in wb.sheetnames else []),
  "skills":      [{"group": bil(r,"Group"), "items": clean(r.get("Items"))} for r in pick("Skills")],
  "certifications":[{"name": bil(r,"Name"), "ref": clean(r.get("Ref"))} for r in pick("Certifications")],
  "memberships": [{"role": bil(r,"Role"), "org": bil(r,"Org")} for r in pick("Memberships")],
  "gallery": ([{"file": clean(r.get("File")), "category": clean(r.get("Category")),
               "useIn": clean(r.get("UseIn")) or "Web", "title": bil(r,"Title"), "caption": bil(r,"Caption")}
              for r in pick("Gallery")] if "Gallery" in wb.sheetnames else []),
}

# ---- research: citation counts + ORCID/OpenAlex works not yet listed (build/fetch_research.py -> assets/research.json) ----
RESEARCH = {}
try:
    with open(os.path.join(PORT, "research.json"), encoding="utf-8") as f: RESEARCH = json.load(f)
except (OSError, ValueError):
    pass
def _rkey(link, cit):
    m = re.search(r"10\.\d{4,9}/\S+", link or "")
    if m: return m.group(0).rstrip(".").lower()
    return re.sub(r"[^a-z0-9ก-๙]+", " ", re.sub(r"<[^>]+>", " ", cit or "").lower()).strip()[:80]
for p in data["publications"]:
    p["cites"] = RESEARCH.get("cites", {}).get(_rkey(p["link"], p["citation"]))
for e in RESEARCH.get("extra", []):          # place each new work after the last listed one from the same or a later year
    row = {"type": e["type"], "citation": e["citation"], "year": e["year"], "link": e["link"], "featured": "", "cites": e.get("cites"), "auto": True}
    at = max([i + 1 for i, q in enumerate(data["publications"]) if (q["year"] or "0") >= e["year"]] or [0])
    data["publications"].insert(at, row)
# speaking (invitation letters are attached to each engagement as "docs"): most recent first, undated last
data["speaking"].sort(key=lambda s: datekey(s.get("date","")), reverse=True)

# ---- web-content sheets (Site / Stats / Expertise) ----
site = content.site()
stats = [{"num":clean(r.get("Number")),"label":bil(r,"Label")} for r in pick("Stats")] if "Stats" in wb.sheetnames else []
expertise = [{"icon":clean(r.get("Icon")),"title":bil(r,"Title"),"desc":bil(r,"Desc"),"tags":clean(r.get("Tags"))} for r in pick("Expertise")] if "Expertise" in wb.sheetnames else []
services = [{"icon":clean(r.get("Icon")),"role":bil(r,"Role"),"for":bil(r,"For"),
             "deliver":{"en":bullets(r.get("Bullets_Deliver_EN")),"th":bullets(r.get("Bullets_Deliver_TH")) or bullets(r.get("Bullets_Deliver_EN"))},
             "proof":{"en":bullets(r.get("Bullets_Proof_EN")),"th":bullets(r.get("Bullets_Proof_TH")) or bullets(r.get("Bullets_Proof_EN"))},
             "tags":[t.strip() for t in clean(r.get("Tags")).split(",") if t.strip()]} for r in pick("Services")] if "Services" in wb.sheetnames else []
hubs = [{"name":bil(r,"Name"),"url":clean(r.get("URL")),"desc":bil(r,"Desc"),"status":(clean(r.get("Status")) or "live").lower(),
         "icon":clean(r.get("Icon")),"links":links(r.get("Link"))} for r in pick("Hubs")] if "Hubs" in wb.sheetnames else []
FACT_LABELS = {"education":{"en":"Education","th":"การศึกษา"},"based":{"en":"Based in","th":"ฐานที่ตั้ง"},
               "focus":{"en":"Focus","th":"ความสนใจ"},"languages":{"en":"Languages","th":"ภาษา"},"status":{"en":"Status","th":"สถานะ"}}
def sget(k,lang): return site.get(k,{}).get(lang,"")

with open(os.path.join(HERE, "data.json"), "w", encoding="utf-8") as f:
    json.dump(resolve_years(data), f, ensure_ascii=False, indent=1)

# ---- portfolio data.js (shape expected by portfolio/index.html DATA overrides) ----
def thumbpath(f):
    i = f.rfind("/")
    return (f[:i] + "/thumb/" + f[i+1:]) if i >= 0 else ("thumb/" + f)
def micon(role_en):
    r = role_en.lower()
    if "president" in r: return "🎮"
    if "committee" in r: return "💻"
    if "member" in r: return "🤖"
    if "research" in r: return "🔬"
    return "🏛️"
# ---- tech-stack groups for the project filter (derived from each project's tags; a project can be in several) ----
STACKS = [
  ("ai",     "AI & Computer Vision",        "AI และคอมพิวเตอร์วิทัศน์",       {"YOLO","Computer Vision","Deep Learning","Segment Anything","DICOM","Edge AI","SARIMA","Time series","Epidemiological modelling","GeoAI"}),
  ("llm",    "LLM & Local AI",              "LLM และ Local AI",                {"Local LLM","MedGemma","llama.cpp","Geo-LLM","Dialogflow","n8n"}),
  ("react",  "React / TypeScript",          "React / TypeScript",              {"React","Next.js","TypeScript","Vite","Tailwind CSS","MERN","Express","Socket.IO","Supabase","Web App","Web"}),
  ("php",    "Angular / Laravel",           "Angular / Laravel",               {"Angular","Laravel"}),
  ("dotnet", ".NET / C# / SQL Server",      ".NET / C# / SQL Server",          {".NET","ASP.NET Core","VB.NET","C#","WCF",".NET Core","SQL Server","MSSQL","Azure SQL"}),
  ("python", "Python / FastAPI / Streamlit","Python / FastAPI / Streamlit",    {"Python","FastAPI","Streamlit","Jupyter","MT5"}),
  ("erp",    "ERP & Low-code",              "ERP และ Low-code",                {"ERPNext","Frappe Framework","Odoo","Winspeed","Truckscale","POS","ERP","AppSheet","Google Apps Script","Google Sheets","Dashboard"}),
  ("geo",    "GIS, Drone & Spatial",        "GIS โดรน และข้อมูลเชิงพื้นที่",      {"GIS","MapLibre GL","PostGIS","OGC API / STAC","Leaflet","CMIP6","MAVSDK","OpenSfM","Photogrammetry"}),
  ("mobile", "Mobile & LINE",               "โมบายและ LINE",                   {"Android","iOS","React Native","Ionic","Mobile","LINE LIFF","LINE API","LINE Login","LINE"}),
  ("xr",     "3D / AR / Game",              "3D / AR / เกม",                    {"Three.js","Unity WebGL","A-Frame","AR.js"}),
  ("sec",    "Cybersecurity",               "ความมั่นคงปลอดภัยไซเบอร์",          {"CTF / A&D / KotH","Passkey"}),
  ("cloud",  "Cloud, DevOps & Edge",        "คลาวด์ DevOps และ Edge",           {"Docker","Docker / Kubernetes","Azure","Cloud SaaS","Raspberry Pi","GitHub","Managed Identity"}),
]
def stacks_of(tags):
    ts = [t.strip() for t in tags.split(",") if t.strip()]
    out = []
    for t in ts:                                   # order follows the project's own tags (first = primary)
        for k, _, _, members in STACKS:
            if t in members and k not in out: out.append(k)
    return out
for p in data["projects"]:
    p["stacks"] = stacks_of(p["tags"])
    if not p["stacks"]: print("  ! project without a stack group:", p["name"], "|", p["tags"])
_cnt = {k: sum(k in p["stacks"] for p in data["projects"]) for k, *_ in STACKS}
STACK_LABELS = {lang: [[k, (en if lang == "en" else th)] for k, en, th, _ in sorted(STACKS, key=lambda s: -_cnt[s[0]]) if _cnt[k]]
                for lang in ("en", "th")}

pf = {
  "stacks": STACK_LABELS,
  "timeline": {lang: [[e["period"], e["title"][lang], e["org"][lang], " ".join(e["bullets"][lang])] for e in data["experience"]] for lang in ("en","th")},
  "projects": {lang: [[p["category"], p["name"], p["desc"][lang], [t.strip() for t in p["tags"].split(",") if t.strip()],
                       p["links"], p["featured"], ("assets/" + p["image"]) if p["image"] else "", p["stacks"],
                       ["assets/" + g for g in p["gallery"]], p["access"]] for p in data["projects"]] for lang in ("en","th")},
  "honors": {lang: [[h["year"], h["type"], h["title"][lang], h["org"][lang]] for h in data["honors"]] for lang in ("en","th")},
  "pubs": [ (p["citation"] + "|" + p["year"]) for p in data["publications"] if p["type"] == "Journal" ][:5]
          or [ (p["citation"] + "|" + p["year"]) for p in data["publications"] ][:5],
  "clients": [g["en"] for g in data["gov"]],
  "topics": {lang: [t[lang] for t in data["topics"]] for lang in ("en","th")},
  "members": {lang: [[micon(m["role"]["en"]), m["role"][lang], m["org"][lang]] for m in data["memberships"]] for lang in ("en","th")},
  "gallery": [{"file": "assets/" + g["file"], "thumb": "assets/" + thumbpath(g["file"]), "category": g["category"],
               "title": g["title"], "caption": g["caption"]}
              for g in data["gallery"] if g["useIn"] in ("Web", "Both") and g["file"]],
  "publications": [[p["type"], p["citation"], p["year"], p["link"], p.get("cites")] for p in data["publications"]],
  "research": {k: RESEARCH.get(k) for k in ("updated", "orcid", "openalex", "metrics", "sources")} if RESEARCH else None,
  "education": {lang: [[e["degree"][lang], e["org"][lang], e["year"]] for e in data["education"]] for lang in ("en","th")},
  "certifications": {lang: [c["name"][lang] + ((" [" + c["ref"] + "]") if c["ref"] else "") for c in data["certifications"]] for lang in ("en","th")},
  "skills": {lang: [[s["group"][lang], s["items"]] for s in data["skills"]] for lang in ("en","th")},
  "site": {**site, "rotor": {lang: [x.strip() for x in (site.get("rotor",{}).get(lang,"") or "").split("|") if x.strip()] for lang in ("en","th")}},
  "stats": {lang: [[s["num"], s["label"][lang]] for s in stats] for lang in ("en","th")},
  "expertise": {lang: [[e["icon"], e["title"][lang], e["desc"][lang], [t.strip() for t in e["tags"].split(",") if t.strip()]] for e in expertise] for lang in ("en","th")},
  "consulting": {lang: [[c["role"][lang], c["client"], c["topic"][lang], c["period"]] for c in data["consulting"]] for lang in ("en","th")},
  "speaking": {lang: [[s["date"], s["org"][lang], (s["topic"][lang] or s["event"][lang]), s["role"], s["docs"], s["event"][lang]] for s in data["speaking"]] for lang in ("en","th")},
  "facts": {lang: [[FACT_LABELS["education"][lang], sget("fact_education",lang)],
                   [FACT_LABELS["based"][lang], data["profile"]["location"][lang]],
                   [FACT_LABELS["focus"][lang], sget("fact_focus",lang)],
                   [FACT_LABELS["languages"][lang], data["profile"]["languages"][lang]],
                   [FACT_LABELS["status"][lang], sget("fact_status",lang)]] for lang in ("en","th")},
  "hubs": {lang: [[h["icon"], h["name"][lang], h["desc"][lang], h["url"], h["status"], h["links"]] for h in hubs] for lang in ("en","th")},
  "services": {lang: [[v["icon"], v["role"][lang], v["for"][lang], v["deliver"][lang], v["proof"][lang], v["tags"]] for v in services] for lang in ("en","th")},
  "cert_count": len(content.cert_library()),
  "cert_recent": [[c["thumb"].removeprefix("portfolio/assets/").removeprefix("assets/"), c["title"], c["issuer"]] for c in sorted((c for c in content.cert_library() if c["thumb"]), key=lambda c: c["date"], reverse=True)[:3]],
  "featured_pub": next(([p["type"],p["citation"],p["year"],p["link"]] for p in data["publications"] if p.get("featured")=="Y"), None),
  "profile": {**data["profile"], "photo": data["profile"]["photo"].removeprefix("portfolio/")},
}
os.makedirs(PORT, exist_ok=True)
with open(os.path.join(PORT, "data.js"), "w", encoding="utf-8") as f:
    f.write("window.CVDATA = " + json.dumps(pf, ensure_ascii=False, indent=1) + ";\n")

# ---- All-certificates library -> assets/certs.js ----
lib = content.cert_library()
for c in lib:   # certificates uploaded in /admin without a thumbnail -> make one (360px)
    src = os.path.join(PORT, c["image"]) if c["image"] else ""
    if src and os.path.isfile(src) and (not c["thumb"] or not os.path.isfile(os.path.join(PORT, c["thumb"]))):
        try:
            from PIL import Image
            c["thumb"] = c["thumb"] or "certs/thumb/" + os.path.splitext(os.path.basename(c["image"]))[0] + ".jpg"
            dst = os.path.join(PORT, c["thumb"]); os.makedirs(os.path.dirname(dst), exist_ok=True)
            im = Image.open(src).convert("RGB"); im.thumbnail((360, 360)); im.save(dst, quality=62)
            print("  cert thumb", c["thumb"])
        except ImportError:
            c["thumb"] = c["image"]
    elif not c["thumb"]:
        c["thumb"] = c["image"]
lib.sort(key=lambda c: (c["date"] or "0000"), reverse=True)
with open(os.path.join(PORT, "certs.js"), "w", encoding="utf-8") as f:
    f.write("window.CERTLIB = " + json.dumps(lib, ensure_ascii=False, indent=1) + ";\n")

# ---- gallery thumbnails for newly uploaded images (640px wide, like the existing ones) ----
try:
    from PIL import Image
    for g in data["gallery"]:
        src = os.path.join(PORT, g["file"]); dst = os.path.join(PORT, thumbpath(g["file"]))
        if g["file"] and os.path.isfile(src) and not os.path.isfile(dst):
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            im = Image.open(src).convert("RGB"); im.thumbnail((640, 640)); im.save(dst, quality=82)
            print("  thumb", thumbpath(g["file"]))
except ImportError:
    pass

print("wrote build/data.json, assets/data.js, assets/certs.js (%d certificates)" % len(lib))
print("counts:", {k: (len(v) if isinstance(v, list) else 1) for k, v in data.items()})
