# -*- coding: utf-8 -*-
"""data.json -> full CV HTML (EN + TH). The .bat prints these to PDF via Edge."""
import json, os, html as _html

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out"); os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(HERE, "data.json"), encoding="utf-8"))
def esc(x): return _html.escape(str(x)) if x not in (None, "") else ""

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
@page{size:A4;margin:15mm 16mm 14mm}
body{font-family:%F%;color:#23272e;font-size:10.4px;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.name{font-size:27px;font-weight:800;color:#162a4d;letter-spacing:-.4px}
.role{color:#2e75b6;font-weight:700;font-size:12px;margin-top:3px}
.contact{margin-top:8px;font-size:9.6px;color:#5b6776}
.contact a{color:#2e75b6;text-decoration:none}
h2{font-size:12px;font-weight:800;color:#162a4d;letter-spacing:.10em;text-transform:uppercase;margin:16px 0 7px;padding-bottom:4px;border-bottom:2px solid #2e75b6}
.lead{color:#33414f;margin-top:8px}
.row{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-top:9px}
.t{font-weight:700;color:#162a4d;font-size:11px}
.d{color:#5b6776;font-size:9px;font-style:italic;white-space:nowrap}
.o{color:#2e75b6;font-weight:600;font-size:9.8px;margin:1px 0 2px}
ul{margin:2px 0 0 15px}li{margin:2px 0}
.sub{font-weight:700;color:#2e75b6;font-size:10.5px;margin:9px 0 3px}
.tag{color:#5b6776}.kv{margin:3px 0}.kv b{color:#162a4d}
.pubn{margin:5px 0 5px 16px;font-size:9.7px}
.chips{color:#41506a;font-size:10px;margin-top:4px}
.two{column-count:2;column-gap:26px}.two li{break-inside:avoid}
small{color:#8497b0}
.pgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
figure{margin:0;border:1px solid #e4e9f0;border-radius:6px;overflow:hidden;break-inside:avoid}
figure img{width:100%;display:block;max-height:230px;object-fit:cover}
figcaption{font-size:9px;color:#5b6776;padding:5px 8px;line-height:1.4}
"""

def page(lang):
    L = lambda en, th: th if lang == "th" else en
    font = "'Noto Sans Thai','Inter',Tahoma,sans-serif" if lang == "th" else "'Inter','Calibri',Arial,sans-serif"
    g = lambda o, k: (o.get(k, {}) or {}).get(lang, "") if isinstance(o.get(k), dict) else o.get(k, "")
    P = D["profile"]; s = []
    s.append('<!doctype html><html lang="%s"><head><meta charset="utf-8">' % lang)
    s.append('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>')
    s.append('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Thai:wght@400;500;600;700;800&display=swap" rel="stylesheet">')
    s.append("<style>" + CSS.replace("%F%", font) + "</style></head><body>")
    s.append('<div class="name">%s</div><div class="role">%s</div>' % (esc(P["name"][lang]), esc(P["headline"][lang])))
    web = P["website"].replace("https://", "")
    gh = P.get("github1","").replace("https://", "")
    ghseg = ' &nbsp;|&nbsp; <a href="%s">%s</a>' % (esc(P.get("github1","")), esc(gh)) if gh else ""
    s.append('<div class="contact">%s &nbsp;|&nbsp; %s &nbsp;|&nbsp; <a href="%s">%s</a>%s &nbsp;|&nbsp; ORCID %s &nbsp;|&nbsp; %s</div>'
             % (esc(P["phone"]), esc(P["email"]), esc(P["website"]), esc(web), ghseg, esc(P["orcid"]), esc(P["location"][lang])))
    s.append("<h2>%s</h2><div class='lead'>%s</div>" % (L("Professional Summary","สรุปประวัติโดยย่อ"), esc(P["summary"][lang])))

    s.append("<h2>%s</h2>" % L("Education","ประวัติการศึกษา"))
    for e in D["education"]:
        s.append('<div class="row"><span class="t">%s</span><span class="d">%s</span></div><div class="o">%s</div>' % (esc(e["degree"][lang]), esc(e["year"]), esc(e["org"][lang])))
        if e["detail"][lang]: s.append('<div class="tag">%s</div>' % esc(e["detail"][lang]))

    s.append("<h2>%s</h2>" % L("Professional Experience","ประสบการณ์การทำงาน"))
    for e in D["experience"]:
        s.append('<div class="row"><span class="t">%s</span><span class="d">%s</span></div><div class="o">%s</div>' % (esc(e["title"][lang]), esc(e["period"]), esc(e["org"][lang])))
        if e["bullets"][lang]: s.append("<ul>" + "".join("<li>%s</li>" % esc(b) for b in e["bullets"][lang]) + "</ul>")

    s.append("<h2>%s</h2>" % L("Consulting & Advisory","ประสบการณ์การให้คำปรึกษา"))
    for c in D["consulting"]:
        s.append('<div class="row"><span class="t">%s</span><span class="d">%s</span></div><div class="o">%s</div>' % (esc(c["role"][lang]), esc(c["period"]), esc(c["client"])))
        line = " · ".join([x for x in [c["topic"][lang], c["note"]] if x])
        if line: s.append('<div class="tag">%s</div>' % esc(line))

    if D["speaking"]:
        s.append("<h2>%s</h2>" % L("Invited Speaking & Training","ประสบการณ์การเป็นวิทยากร"))
        for sp in D["speaking"]:
            head = sp["event"][lang] or sp["topic"][lang] or sp["org"][lang]
            s.append('<div class="row"><span class="t">%s</span><span class="d">%s</span></div>' % (esc(head), esc(sp["date"])))
            sub = " — ".join([x for x in [sp["org"][lang], sp["topic"][lang] if sp["topic"][lang] != head else ""] if x])
            if sub: s.append('<div class="o">%s</div>' % esc(sub))
    if D["gov"]:
        s.append('<div class="sub">%s</div><div class="chips">%s</div>' % (L("Government & partner organizations served","หน่วยงานภาครัฐและพันธมิตรที่ร่วมงาน"), ", ".join(esc(x[lang]) for x in D["gov"])))
    if D["topics"]:
        s.append('<div class="sub">%s</div><ul class="two">%s</ul>' % (L("Selected training topics","หัวข้อบรรยายที่สำคัญ"), "".join("<li>%s</li>" % esc(t[lang]) for t in D["topics"])))
    if D.get("documents"):
        s.append('<div class="sub">%s</div><ul>' % L("Documented engagements","งานที่มีหลักฐานอ้างอิง"))
        for d in D["documents"]:
            line = " — ".join([x for x in [d.get("date"), d.get("org"), d.get("topic")] if x])
            s.append("<li>%s</li>" % esc(line))
        s.append("</ul>")

    if D["projects"]:
        s.append("<h2>%s</h2>" % L("Selected Projects & Systems","ผลงานการพัฒนาระบบที่สำคัญ"))
        cat = None
        for p in D["projects"]:
            if p["category"] != cat: cat = p["category"]; s.append('<div class="sub">%s</div>' % esc(cat))
            s.append('<div style="margin:3px 0"><b style="color:#162a4d">%s</b> — <span class="tag">%s</span></div>' % (esc(p["name"]), esc(p["desc"][lang])))

    if D["publications"]:
        s.append("<h2>%s</h2><div><small>ORCID %s</small></div>" % (L("Research Publications","ผลงานทางวิชาการ"), esc(D["profile"]["orcid"])))
        for key, label in [("Journal", L("International Peer-Reviewed Journals","วารสารวิชาการนานาชาติ")), ("Conference", L("Conference Proceedings","บทความในการประชุมวิชาการ")), ("National", L("National Publications (Thai)","ผลงานตีพิมพ์ระดับชาติ"))]:
            grp = [p for p in D["publications"] if p["type"] == key]
            if not grp: continue
            s.append('<div class="sub">%s</div><ol>' % label)
            for p in grp:
                cite = esc(p["citation"])
                if p["link"]: cite += ' <a href="%s" style="color:#2e75b6">%s</a>' % (esc(p["link"]), esc(p["link"].replace("https://", "")))
                s.append('<li class="pubn">%s</li>' % cite)
            s.append("</ol>")

    if D["skills"]:
        s.append("<h2>%s</h2>" % L("Technical Skills","ทักษะด้านเทคนิค"))
        for sk in D["skills"]:
            s.append('<div class="kv"><b>%s:</b> %s</div>' % (esc(sk["group"][lang]), esc(sk["items"])))

    if D["certifications"]:
        s.append("<h2>%s</h2><ul>" % L("Certifications & Licenses","ใบรับรองและใบอนุญาต"))
        for c in D["certifications"]:
            s.append("<li>%s%s</li>" % (esc(c["name"][lang]), (" [%s]" % esc(c["ref"])) if c["ref"] else ""))
        s.append("</ul>")

    if D["memberships"]:
        s.append("<h2>%s</h2><ul>" % L("Professional Memberships & Leadership","ตำแหน่งในองค์กรวิชาชีพและบทบาทผู้นำ"))
        for m in D["memberships"]:
            s.append("<li><b>%s</b> — %s</li>" % (esc(m["role"][lang]), esc(m["org"][lang])))
        s.append("</ul>")

    if D.get("honors"):
        s.append("<h2>%s</h2><ul>" % L("Honors & Recognition","รางวัลและการยกย่อง"))
        for h in D["honors"]:
            s.append("<li><b>%s</b> — %s — %s</li>" % (esc(h["year"]), esc(h["title"][lang]), esc(h["org"][lang])))
        s.append("</ul>")

    gal = [g for g in D.get("gallery", []) if (g["caption"][lang] or g["title"][lang]) and g.get("useIn") != "None"]
    if gal:
        s.append('<div style="page-break-before:always"></div>')
        s.append("<h2>%s</h2>" % L("Selected Work — Portfolio","ตัวอย่างผลงาน (ภาพประกอบ)"))
        s.append('<div class="pgrid">')
        for g in gal[:10]:
            src = "../../assets/" + g["file"]
            cap = g["caption"][lang] or g["title"][lang]
            s.append('<figure><img src="%s"><figcaption>%s</figcaption></figure>' % (esc(src), esc(cap)))
        s.append('</div>')
    s.append("</body></html>")
    return "\n".join(s)

for lang in ("en", "th"):
    open(os.path.join(OUT, "CV_%s.html" % lang), "w", encoding="utf-8").write(page(lang))
    print("wrote CV_%s.html" % lang)
