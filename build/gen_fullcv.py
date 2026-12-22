# -*- coding: utf-8 -*-
"""data.json -> full CV HTML (EN + TH). The .bat prints these to PDF via Edge."""
import json, os, html as _html

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out"); os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(HERE, "data.json"), encoding="utf-8"))
def esc(x): return _html.escape(str(x)) if x not in (None, "") else ""

THEME = open(os.path.join(HERE, "aqua_print.css"), encoding="utf-8").read()
CSS = """
@page{size:A4;margin:0}
html,body{font-size:10.2px;line-height:1.55}
/* page 1 = résumé-style cover with the sidebar */
.cover{position:relative;z-index:2;background:#fff;height:296.4mm;overflow:hidden;page-break-after:always;break-after:page}
.cover .main{padding-top:26px}
/* pages 2+ : fixed aqua band on every printed page + repeating table header/footer as page margins */
.pband{position:fixed;left:0;top:0;bottom:0;width:7mm;
  background:linear-gradient(180deg,var(--obs),var(--deep) 45%,var(--teal) 85%,var(--blush))}
.pband::after{content:"";position:absolute;left:2.2mm;top:16mm;width:2.6mm;height:2.6mm;border-radius:50%;
  background:radial-gradient(circle at 32% 30%,#fff,rgba(184,242,245,.5) 45%,transparent 72%)}
table.flow{width:100%;border-collapse:collapse}
table.flow td{padding:0 16mm 0 19mm;vertical-align:top}
.rh{height:15mm;display:flex;align-items:flex-end;justify-content:space-between;padding-bottom:3mm;
  border-bottom:1px solid var(--line);margin-bottom:2mm;font-size:8.6px;color:var(--mut);letter-spacing:.08em}
.rh b{font-family:var(--disp);font-weight:600;color:var(--ink);letter-spacing:.04em}
.rh span{color:var(--teal)}
.rf{height:12mm}
.fh2{font-family:var(--disp);font-size:11.5px;font-weight:600;color:var(--ink);letter-spacing:.12em;text-transform:uppercase;
  margin:15px 0 7px;padding-bottom:4px;border-bottom:2px solid transparent;
  border-image:linear-gradient(90deg,var(--aqua),rgba(237,175,173,.7) 60%,transparent) 1;break-after:avoid}
.fh2::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);
  background:linear-gradient(135deg,var(--cyan),var(--teal2));margin-right:8px;vertical-align:1px}
.row{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-top:8px;break-after:avoid}
.t{font-weight:700;color:var(--ink);font-size:10.6px}
.d{color:var(--mut);font-size:9px;font-style:italic;white-space:nowrap}
.o{color:var(--teal);font-weight:600;font-size:9.7px;margin:1px 0 2px}
.flow ul,.flow ol{margin:2px 0 0 15px}.flow li{margin:2px 0;color:var(--soft)}
.sub{font-family:var(--disp);font-weight:600;color:var(--teal);font-size:10.4px;margin:10px 0 4px;break-after:avoid}
.tag{color:var(--soft)}.kv{margin:4px 0;color:var(--soft)}.kv b{color:var(--ink)}
.pubn{margin:5px 0 5px 16px;font-size:9.6px}
.two{column-count:2;column-gap:26px}.two li{break-inside:avoid}
small{color:var(--mut)}
.prj{margin:3px 0;break-inside:avoid}.prj b{color:var(--ink)}
.pgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
figure{margin:0;border:1px solid var(--line);border-radius:10px;overflow:hidden;break-inside:avoid;background:var(--mist)}
figure img{width:100%;display:block;max-height:220px;object-fit:cover}
figcaption{font-size:8.8px;color:var(--soft);padding:5px 9px;line-height:1.4}
"""

def compact(items, n=5):
    out, buf, d = [], "", 0
    for ch in str(items or ""):
        if ch == "(": d += 1
        elif ch == ")": d -= 1
        if ch in ",;" and d <= 0: out.append(buf); buf = ""
        else: buf += ch
    out.append(buf)
    import re
    return ", ".join([x for x in (re.sub(r"\s*\([^)]*\)", "", y).strip() for y in out) if x][:n])

def page(lang):
    L = lambda en, th: th if lang == "th" else en
    font = "'Noto Sans Thai','IBM Plex Sans Thai',Tahoma,sans-serif" if lang == "th" else "'Inter','Calibri',Arial,sans-serif"
    P = D["profile"]; s = []
    s.append('<!doctype html><html lang="%s"><head><meta charset="utf-8">' % lang)
    s.append('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>')
    s.append('<link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">')
    s.append("<style>" + THEME.replace("%BODY%", font) + CSS + "</style></head><body>")

    # ---------- page 1: résumé-style cover ----------
    strip = lambda u: (u or "").replace("https://", "")
    contacts = [("✉", P["email"]), ("☎", P["phone"]), ("⌂", strip(P["website"])), ("in", strip(P.get("linkedin")))]
    if P.get("github1"): contacts.append(("GH", strip(P["github1"])))
    contacts += [("iD", "ORCID " + P["orcid"]), ("⚲", P["location"][lang])]
    langs = [x.strip() for x in (P.get("languages", {}) or {}).get(lang, "").split("·") if x.strip()]
    side = ['<aside class="side"><div class="photo"><img src="../../assets/headshot.jpg" alt="%s"></div>' % esc(P["name"][lang])]
    side.append("<h2>%s</h2><div class='sklist'>%s</div>" % (L("Core Skills", "ทักษะหลัก"),
        "".join('<div class="skg"><div class="skh">%s</div><div class="ski">%s</div></div>' % (esc(k["group"][lang]), esc(compact(k["items"]))) for k in D["skills"])))
    side.append("<h2>%s</h2><ul class='contact'>%s</ul>" % (L("Contact", "ติดต่อ"),
        "".join('<li><span class="ci">%s</span>%s</li>' % (esc(i), esc(t)) for i, t in contacts if t)))
    if D["memberships"]:
        side.append("<h2>%s</h2><ul class='lst'>%s</ul>" % (L("Leadership", "บทบาทผู้นำ"),
            "".join("<li>%s — %s</li>" % (esc(m["role"][lang]), esc(m["org"][lang])) for m in D["memberships"])))
    if langs:
        side.append("<h2>%s</h2><ul class='lst'>%s</ul>" % (L("Languages", "ภาษา"), "".join("<li>%s</li>" % esc(x) for x in langs)))
    side.append('<div class="brandmark"><img src="../../assets/aqua/logo-tm.svg" alt="">THIRAYUME</div></aside>')

    mh = lambda t: '<div class="mh"><h2>%s</h2><div class="ln"></div></div>' % t
    main = ['<main class="main"><div class="nm">%s</div><div class="rl">%s</div>' % (esc(P["name"][lang]), esc(P["headline"][lang]))]
    main.append(mh(L("Profile", "เกี่ยวกับ")) + '<div class="lead">%s</div>' % esc(P["summary"][lang]))
    main.append(mh(L("Education", "การศึกษา")))
    for e in D["education"]:
        main.append('<div class="edu"><div class="jhead"><span class="jt">%s</span><span class="jd">%s</span></div><div class="jo">%s</div>%s</div>'
                    % (esc(e["degree"][lang]), esc(e["year"]), esc(e["org"][lang]),
                       ('<div class="lead" style="margin-top:0;font-size:9.6px">%s</div>' % esc(e["detail"][lang])) if e["detail"][lang] else ""))
    if D["certifications"]:
        main.append(mh(L("Certifications & Licenses", "ใบรับรองและใบอนุญาต")) + '<ul class="simple two">%s</ul>' %
                    "".join("<li>%s%s</li>" % (esc(c["name"][lang]), (" [%s]" % esc(c["ref"])) if c["ref"] else "") for c in D["certifications"]))
    if D.get("honors"):
        main.append(mh(L("Honors & Recognition", "รางวัลและการยกย่อง")) + '<ul class="simple">%s</ul>' %
                    "".join("<li><b>%s</b> — %s — %s</li>" % (esc(h["year"]), esc(h["title"][lang]), esc(h["org"][lang])) for h in D["honors"]))
    main.append("</main>")
    s.append('<div class="wrap cover">' + "".join(side) + "".join(main) + "</div>")

    # ---------- pages 2+: flowing body with the aqua band + running header ----------
    s.append('<div class="pband"></div><table class="flow"><thead><tr><td><div class="rh"><b>%s</b><span>%s</span></div></td></tr></thead>'
             '<tfoot><tr><td><div class="rf"></div></td></tr></tfoot><tbody><tr><td>'
             % (esc(P["name"][lang]), L("Curriculum Vitae", "ประวัติโดยละเอียด")))
    h2 = lambda t: s.append('<h2 class="fh2">%s</h2>' % t)

    h2(L("Professional Experience", "ประสบการณ์การทำงาน"))
    for e in D["experience"]:
        s.append('<div class="row"><span class="t">%s</span><span class="d">%s</span></div><div class="o">%s</div>' % (esc(e["title"][lang]), esc(e["period"]), esc(e["org"][lang])))
        if e["bullets"][lang]: s.append("<ul>" + "".join("<li>%s</li>" % esc(b) for b in e["bullets"][lang]) + "</ul>")

    h2(L("Consulting & Advisory", "ประสบการณ์การให้คำปรึกษา"))
    for c in D["consulting"]:
        s.append('<div class="row"><span class="t">%s</span><span class="d">%s</span></div><div class="o">%s</div>' % (esc(c["role"][lang]), esc(c["period"]), esc(c["client"])))
        line = " · ".join([x for x in [c["topic"][lang], c["note"]] if x])
        if line: s.append('<div class="tag">%s</div>' % esc(line))

    if D["speaking"]:
        h2(L("Invited Speaking & Training", "ประสบการณ์การเป็นวิทยากร"))
        for sp in D["speaking"]:
            head = sp["event"][lang] or sp["topic"][lang] or sp["org"][lang]
            s.append('<div class="row"><span class="t">%s</span><span class="d">%s</span></div>' % (esc(head), esc(sp["date"])))
            sub = " — ".join([x for x in [sp["org"][lang], sp["topic"][lang] if sp["topic"][lang] != head else ""] if x])
            if sub: s.append('<div class="o">%s</div>' % esc(sub))
    if D["gov"]:
        s.append('<div class="sub">%s</div><div class="govwrap">%s</div>' % (L("Government & partner organizations served", "หน่วยงานภาครัฐและพันธมิตรที่ร่วมงาน"),
                 "".join('<span class="gv">%s</span>' % esc(x[lang]) for x in D["gov"])))
    if D["topics"]:
        s.append('<div class="sub">%s</div><ul class="two">%s</ul>' % (L("Selected training topics", "หัวข้อบรรยายที่สำคัญ"), "".join("<li>%s</li>" % esc(t[lang]) for t in D["topics"])))
    if D.get("documents"):
        s.append('<div class="sub">%s</div><ul>' % L("Documented engagements", "งานที่มีหลักฐานอ้างอิง"))
        for d in D["documents"]:
            s.append("<li>%s</li>" % esc(" — ".join([x for x in [d.get("date"), d.get("org"), d.get("topic")] if x])))
        s.append("</ul>")

    if D["projects"]:
        h2(L("Selected Projects & Systems", "ผลงานการพัฒนาระบบที่สำคัญ"))
        cat = None
        for p in D["projects"]:
            if p["category"] != cat: cat = p["category"]; s.append('<div class="sub">%s</div>' % esc(cat))
            s.append('<div class="prj"><b>%s</b> — <span class="tag">%s</span></div>' % (esc(p["name"]), esc(p["desc"][lang])))

    if D["publications"]:
        h2(L("Research Publications", "ผลงานทางวิชาการ"))
        s.append("<div><small>ORCID %s</small></div>" % esc(P["orcid"]))
        for key, label in [("Journal", L("International Peer-Reviewed Journals", "วารสารวิชาการนานาชาติ")), ("Conference", L("Conference Proceedings", "บทความในการประชุมวิชาการ")), ("National", L("National Publications (Thai)", "ผลงานตีพิมพ์ระดับชาติ"))]:
            grp = [p for p in D["publications"] if p["type"] == key]
            if not grp: continue
            s.append('<div class="sub">%s</div><ol>' % label)
            for p in grp:
                cite = esc(p["citation"])
                if p["link"]: cite += ' <a href="%s">%s</a>' % (esc(p["link"]), esc(p["link"].replace("https://", "")))
                s.append('<li class="pubn">%s</li>' % cite)
            s.append("</ol>")

    if D["skills"]:
        h2(L("Technical Skills", "ทักษะด้านเทคนิค"))
        for sk in D["skills"]:
            s.append('<div class="kv"><b>%s:</b> %s</div>' % (esc(sk["group"][lang]), esc(sk["items"])))

    gal = [g for g in D.get("gallery", []) if (g["caption"][lang] or g["title"][lang]) and g.get("useIn") != "None"]
    if gal:
        s.append('<div style="break-before:page;page-break-before:always"></div>')
        h2(L("Selected Work — Portfolio", "ตัวอย่างผลงาน (ภาพประกอบ)"))
        s.append('<div class="pgrid">')
        for g in gal[:10]:
            s.append('<figure><img src="%s"><figcaption>%s</figcaption></figure>' % (esc("../../assets/" + g["file"]), esc(g["caption"][lang] or g["title"][lang])))
        s.append('</div>')
    s.append("</td></tr></tbody></table></body></html>")
    return "\n".join(s)

for lang in ("en", "th"):
    open(os.path.join(OUT, "CV_%s.html" % lang), "w", encoding="utf-8").write(page(lang))
    print("wrote CV_%s.html" % lang)
