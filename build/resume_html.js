/* data.json -> Designed résumé HTML (EN + TH): page 1 two-column, page 2 = consulting/speaking/topics/gov. .bat prints to PDF. */
const fs = require("fs");
const path = require("path");
fs.mkdirSync(path.join(__dirname,"out"),{recursive:true});
const DJ = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json"), "utf8"));
const P = DJ.profile;
const SHORTD = d => { d = String(d||""); const m = d.match(/^(.{30,120}?)(?::\s|\.\s|\s—\s|$)/); return m ? m[1] : d.slice(0,115).replace(/\s+\S*$/,"") + "…"; };
const L = (v, lang) => (v && typeof v === "object" && !Array.isArray(v)) ? (v[lang] ?? "") : v;

const pubCount = DJ.publications.length;
const govNames = DJ.gov.map(g => g.en);
const D = {
  name: P.name, role: P.headline, summary: P.summary,
  contactH: { en: "Contact", th: "ติดต่อ" },
  contacts: [
    { i: "✉", t: P.email }, { i: "☎", t: P.phone }, { i: "⌂", t: (P.website || "").replace("https://", "") },
    { i: "in", t: (P.linkedin || "").replace("https://", "") },
    ...(P.github1 ? [{ i: "GH", t: P.github1.replace("https://", "") }] : []),
    { i: "iD", t: "ORCID " + P.orcid }, { i: "⚲", t: P.location },
  ],
  H: { profile:{en:"PROFILE",th:"เกี่ยวกับ"}, exp:{en:"SELECTED EXPERIENCE",th:"ประสบการณ์ที่สำคัญ"}, edu:{en:"EDUCATION",th:"การศึกษา"},
       high:{en:"HIGHLIGHTS",th:"ผลงานเด่น"}, proj:{en:"SELECTED PROJECTS",th:"ผลงานเด่น (ระบบ)"}, skills:{en:"CORE SKILLS",th:"ทักษะหลัก"},
       mem:{en:"LEADERSHIP",th:"บทบาทผู้นำ"}, hon:{en:"HONORS",th:"รางวัลและเกียรติประวัติ"}, certs:{en:"CERTIFICATIONS",th:"ใบรับรอง"}, lang:{en:"LANGUAGES",th:"ภาษา"} },
  skills: DJ.skills.map(s => ({ en: s.group.en, th: s.group.th })),
  exp: { en: DJ.experience.slice(0,3).map(e=>({t:e.title.en,o:e.org.en,d:e.period,b:e.bullets.en.slice(0,2)})),
         th: DJ.experience.slice(0,3).map(e=>({t:e.title.th,o:e.org.th,d:e.period,b:e.bullets.th.slice(0,2)})) },
  edu: { en: DJ.education.map(e=>({t:e.degree.en,o:e.org.en,d:e.year})),
         th: DJ.education.map(e=>({t:e.degree.th,o:e.org.th,d:e.year})) },
  proj: { en: DJ.projects.slice(0,3).map(p=>`<b>${p.name}</b> — ${SHORTD(p.desc.en)}`),
          th: DJ.projects.slice(0,3).map(p=>`<b>${p.name}</b> — ${SHORTD(p.desc.th)}`) },
  certs: { en: DJ.certifications.slice(0,10).map(c=>c.name.en + (c.ref?` [${c.ref}]`:"")), th: DJ.certifications.slice(0,10).map(c=>c.name.th + (c.ref?` [${c.ref}]`:"")) },
  hon: { en: (DJ.honors||[]).slice(0,3).map(h=>`${h.year} · ${h.title.en.split(" — ")[0]} · ${h.org.en.split(" — ")[0].split(",")[0]}`),
         th: (DJ.honors||[]).slice(0,3).map(h=>`${h.year} · ${h.title.th.split(" — ")[0]} · ${h.org.th.split(" — ")[0]}`) },
  mem: { en: DJ.memberships.map(m=>`${m.role.en} — ${m.org.en}`), th: DJ.memberships.map(m=>`${m.role.th} — ${m.org.th}`) },
  high: {
    en: [`Published in international peer-reviewed journals incl. <em>Scientific Reports</em> (Nature); ${pubCount}+ research works — ORCID ${P.orcid}.`,
         `Invited speaker/trainer for ${govNames.slice(0,7).join(", ")}, and more.`],
    th: [`ตีพิมพ์ในวารสารนานาชาติ รวมถึง <em>Scientific Reports</em> (Nature); ผลงานวิชาการ ${pubCount}+ ชิ้น — ORCID ${P.orcid}`,
         `วิทยากร/ผู้ฝึกอบรมรับเชิญให้ ${DJ.gov.slice(0,7).map(g=>g.th).join(", ")} และอื่น ๆ`],
  },
  langs: {
    en: (P.languages?.en || "Thai — Native · English — Professional (CEFR B1)").split("·").map(s=>s.trim()),
    th: (P.languages?.th || "ไทย — ภาษาแม่ · อังกฤษ — เชิงวิชาชีพ (CEFR B1)").split("·").map(s=>s.trim()),
  },
  // page 2 labels
  P2: { sub:{en:"Consulting · Speaking · Public-Sector Impact",th:"ที่ปรึกษา · วิทยากร · ผลงานภาครัฐ"},
        cons:{en:"Consulting & Advisory",th:"งานที่ปรึกษาและให้คำแนะนำ"}, spk:{en:"Invited Speaking & Training",th:"งานวิทยากรและฝึกอบรม"},
        top:{en:"Training Topics",th:"หัวข้อบรรยาย"}, gov:{en:"Government & Partner Organizations",th:"หน่วยงานภาครัฐและพันธมิตร"} },
};

function page1(lang) {
  const contacts = D.contacts.map(c => `<li><span class="ci">${c.i}</span>${L(c.t, lang)}</li>`).join("");
  // the 2-page résumé shows a compact stack (first items, no parenthetical detail); the full CV keeps every item
  const compact = it => { const out = []; let buf = "", d = 0;
    for (const ch of String(it || "")) { if (ch === "(") d++; else if (ch === ")") d--; if ((ch === "," || ch === ";") && d <= 0) { out.push(buf); buf = ""; } else buf += ch; }
    out.push(buf); return out.map(x => x.replace(/\s*\([^)]*\)/g, "").trim()).filter(Boolean).slice(0, SKILL_MAX).join(", "); };
  const skills = DJ.skills.map(s => `<div class="skg"><div class="skh">${s.group[lang]}</div><div class="ski">${compact(s.items)}</div></div>`).join("");
  const certs = L(D.certs, lang).map(c => `<li>${c}</li>`).join("");
  const mem = L(D.mem, lang).map(c => `<li>${c}</li>`).join("");
  const hon = L(D.hon, lang).map(c => `<li>${c}</li>`).join("");
  const langs = L(D.langs, lang).map(c => `<li>${c}</li>`).join("");
  const exp = L(D.exp, lang).map(e => `
    <div class="job"><div class="jhead"><span class="jt">${e.t}</span><span class="jd">${e.d}</span></div>
      <div class="jo">${e.o}</div><ul class="jb">${e.b.map(x => `<li>${x}</li>`).join("")}</ul></div>`).join("");
  const edu = L(D.edu, lang).map(e => `
    <div class="edu"><div class="jhead"><span class="jt">${e.t}</span><span class="jd">${e.d}</span></div><div class="jo">${e.o}</div></div>`).join("");
  const high = L(D.high, lang).map(x => `<li>${x}</li>`).join("");
  const proj = L(D.proj, lang).map(x => `<li>${x}</li>`).join("");
  return `<div class="wrap">
  <aside class="side">
    <div class="photo"><img src="../../assets/headshot.jpg" alt="${D.name[lang]}"></div>
    <h2>${D.H.skills[lang]}</h2><div class="sklist">${skills}</div>
    <h2>${D.contactH[lang]}</h2><ul class="contact">${contacts}</ul>
    <h2>${D.H.mem[lang]}</h2><ul class="lst">${mem}</ul>
    ${hon?`<h2>${D.H.hon[lang]}</h2><ul class="lst">${hon}</ul>`:""}
    <h2>${D.H.lang[lang]}</h2><ul class="lst">${langs}</ul>
    <div class="brandmark"><img src="../../assets/aqua/logo-tm.svg" alt="">THIRAYUME</div>
  </aside>
  <main class="main">
    <div class="nm">${D.name[lang]}</div><div class="rl">${D.role[lang]}</div>
    <div class="mh"><h2>${D.H.profile[lang]}</h2><div class="ln"></div></div><div class="lead">${D.summary[lang]}</div>
    <div class="mh"><h2>${D.H.exp[lang]}</h2><div class="ln"></div></div>${exp}
    <div class="mh"><h2>${D.H.edu[lang]}</h2><div class="ln"></div></div>${edu}
    <div class="mh"><h2>${D.H.certs[lang]}</h2><div class="ln"></div></div><ul class="simple two">${certs}</ul>
    <div class="mh"><h2>${D.H.high[lang]}</h2><div class="ln"></div></div><ul class="simple">${high}</ul>
    <div class="mh"><h2>${D.H.proj[lang]}</h2><div class="ln"></div></div><ul class="simple">${proj}</ul>
  </main>
</div>`;
}

const SKILL_MAX = 5;

function page2(lang) {
  const cons = DJ.consulting.map(c => `
    <div class="citem"><span class="r">${c.role[lang]}</span> <span class="c">— ${c.client}</span>${c.topic[lang]?`<div class="t">${c.topic[lang]}</div>`:""}</div>`).join("");
  // page 2 is the speaking list: committee seats / expert reviews stay in the full CV only
  const spk = DJ.speaking.filter(s => /speak|train|present/i.test(s.role || "Speaker")).map(s => {
    const work = s.topic[lang] || s.event[lang];
    return `<div class="sitem"><span class="o">${s.org[lang]}</span>${work?` — <span class="t">${work}</span>`:""}</div>`;
  }).join("");
  const top = DJ.topics.map(t => `<div class="tt">${t[lang]}</div>`).join("");
  const gov = DJ.gov.map(g => `<span class="gv">${g[lang]}</span>`).join("");
  return `<section class="p2">
    <div class="band"><div class="nm2">${D.name[lang]}</div><div class="sub2">${D.P2.sub[lang]}</div><div class="drops"><i style="width:30px;height:30px"></i><i style="width:16px;height:16px"></i><i style="width:9px;height:9px"></i></div></div>
    <div class="p2body">
      <h2 class="p2h">${D.P2.cons[lang]}</h2>${cons}
      <h2 class="p2h">${D.P2.spk[lang]}</h2><div class="slist dot-list">${spk}</div>
      <h2 class="p2h">${D.P2.top[lang]}</h2><div class="tflow dot-list">${top}</div>
      <h2 class="p2h">${D.P2.gov[lang]}</h2><div class="govwrap">${gov}</div>
    </div>
  </section>`;
}

const THEME = fs.readFileSync(path.join(__dirname, "aqua_print.css"), "utf8");
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">`;

function html(lang) {
  const f = lang === "th" ? `'Noto Sans Thai','IBM Plex Sans Thai',Tahoma,sans-serif` : `'Inter','Calibri',Arial,sans-serif`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
${FONTS}
<style>
${THEME.replaceAll("%BODY%", f)}
  @page{size:A4;margin:0;}
  html,body{font-size:10.2px;line-height:1.5;}
  /* résumé page 2 */
  .p2{page-break-before:always;}
  .p2body{padding:16px 38px 26px;}
  .citem{margin:5px 0;}
  .citem .r{font-weight:700;color:var(--ink);font-size:10.4px;}
  .citem .c{color:var(--teal);font-size:9.7px;font-weight:600;}
  .citem .t{color:var(--soft);font-size:9.7px;}
  .slist,.tflow{column-count:2;column-gap:26px;}
  .sitem{margin:2.5px 0;font-size:9.8px;line-height:1.36;break-inside:avoid;}
  .sitem .o{font-weight:700;color:var(--ink);}
  .sitem .t{color:var(--soft);}
  .tflow .tt{font-size:9.6px;color:var(--soft);margin:2px 0;break-inside:avoid;}
</style></head>
<body>${page1(lang)}${page2(lang)}</body></html>`;
}

["en", "th"].forEach(lang => {
  const out = path.join(__dirname, "out", `Resume_Designed_${lang.toUpperCase()}.html`);
  fs.writeFileSync(out, html(lang));
  console.log("wrote", out);
});
