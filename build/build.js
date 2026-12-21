/* data.json -> full CV docx + ATS résumé docx (EN/TH). Data-driven from the master Excel. */
const fs = require("fs");
const path = require("path");
// docx: local build/node_modules (CI) or the global npm install (old Windows setup)
const G = (()=>{ try { require.resolve("docx"); return null; } catch { return path.join(process.env.APPDATA||"", "npm", "node_modules"); } })();
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, LevelFormat,
  HeadingLevel, BorderStyle, ExternalHyperlink, TabStopType, PageNumber, Footer
} = require(G ? path.join(G, "docx") : "docx");

const NAVY="1F3864", ACCENT="2E75B6", GREY="595959", LIGHT="8497B0";
const FONT = { en: "Calibri", th: "Tahoma" };
fs.mkdirSync(path.join(__dirname,"out"),{recursive:true});
const DJ = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json"), "utf8"));
const P = DJ.profile;

// ---------- helpers ----------
function rule(color=ACCENT,size=12){return {bottom:{style:BorderStyle.SINGLE,size,color,space:2}};}
function H1(text,lang){return new Paragraph({spacing:{before:260,after:120},border:rule(ACCENT,14),children:[new TextRun({text,bold:true,size:24,color:NAVY,font:FONT[lang],allCaps:true,characterSpacing:20})]});}
function nameP(text,lang){return new Paragraph({spacing:{after:20},children:[new TextRun({text,bold:true,size:48,color:NAVY,font:FONT[lang]})]});}
function headlineP(text,lang){return new Paragraph({spacing:{after:120},border:rule(NAVY,8),children:[new TextRun({text,size:22,color:ACCENT,font:FONT[lang],bold:true})]});}
function contactLine(parts,lang){const kids=[];parts.forEach((p,i)=>{if(i>0)kids.push(new TextRun({text:"   |   ",size:18,color:LIGHT,font:FONT[lang]}));if(p.link)kids.push(new ExternalHyperlink({link:p.link,children:[new TextRun({text:p.text,size:18,color:ACCENT,font:FONT[lang],underline:{}})]}));else kids.push(new TextRun({text:p.text,size:18,color:GREY,font:FONT[lang]}));});return new Paragraph({spacing:{after:80},children:kids});}
function para(text,lang,o={}){return new Paragraph({spacing:{after:o.after??80,before:o.before??0,line:264},alignment:o.align,children:[new TextRun({text,size:o.size??20,color:o.color??"222222",font:FONT[lang],italics:o.italics,bold:o.bold})]});}
function entry(title,org,date,lang){const kids=[new TextRun({text:title,bold:true,size:21,color:NAVY,font:FONT[lang]})];if(org)kids.push(new TextRun({text:"  —  "+org,size:20,color:ACCENT,font:FONT[lang]}));if(date)kids.push(new TextRun({text:"\t"+date,size:19,color:GREY,font:FONT[lang],italics:true}));return new Paragraph({spacing:{before:140,after:30},tabStops:[{type:TabStopType.RIGHT,position:9360}],children:kids});}
function inlineRuns(text,lang,o={}){const base={size:o.size??20,color:o.color??"222222",font:FONT[lang]};return text.split(/\*\*/).map((p,i)=>p===""?null:new TextRun({text:p,...base,bold:i%2===1})).filter(Boolean);}
function bullet(text,lang,level=0){return new Paragraph({numbering:{reference:"b",level},spacing:{after:40,line:260},children:inlineRuns(text,lang)});}
function tag(label,items,lang){return new Paragraph({spacing:{after:50,line:260},children:[new TextRun({text:label+":  ",bold:true,size:20,color:NAVY,font:FONT[lang]}),new TextRun({text:items,size:20,color:"222222",font:FONT[lang]})]});}
function pub(text,lang,link){const kids=[new TextRun({text,size:19,color:"222222",font:FONT[lang]})];if(link)kids.push(new TextRun({text:"  ",size:19,font:FONT[lang]}),new ExternalHyperlink({link,children:[new TextRun({text:link.replace("https://",""),size:18,color:ACCENT,font:FONT[lang],underline:{}})]}));return new Paragraph({numbering:{reference:"pubs",level:0},spacing:{after:70,line:248},children:kids});}

// ---------- data (derived from master) ----------
const HEAD = {
  summary:{en:"Professional Summary",th:"สรุปประวัติโดยย่อ"}, competencies:{en:"Core Competencies",th:"ความเชี่ยวชาญหลัก"},
  selExp:{en:"Selected Experience",th:"ประสบการณ์ทำงานที่สำคัญ"}, exp:{en:"Professional Experience",th:"ประสบการณ์การทำงาน"},
  consult:{en:"Consulting & Advisory Experience",th:"ประสบการณ์การให้คำปรึกษา"}, edu:{en:"Education",th:"ประวัติการศึกษา"},
  memberships:{en:"Professional Memberships & Leadership",th:"ตำแหน่งในองค์กรวิชาชีพและบทบาทผู้นำ"}, speaking:{en:"Invited Speaking & Training",th:"ประสบการณ์การเป็นวิทยากร"},
  projects:{en:"Selected Projects & Systems",th:"ผลงานการพัฒนาระบบที่สำคัญ"}, pubs:{en:"Research Publications",th:"ผลงานทางวิชาการ"},
  skills:{en:"Technical Skills",th:"ทักษะด้านเทคนิค"}, certs:{en:"Certifications & Licenses",th:"ใบรับรองและใบอนุญาตวิชาชีพ"},
  lang:{en:"Languages",th:"ความสามารถด้านภาษา"}, honors:{en:"Honors & Recognition",th:"รางวัลและการยกย่อง"}, highlights:{en:"Achievements & Leadership",th:"ผลงานเด่นและบทบาทผู้นำ"},
};
const C = {
  contacts:()=>[ {text:P.phone}, {text:P.email,link:"mailto:"+P.email}, {text:(P.website||"").replace("https://",""),link:P.website},
    {text:(P.linkedin||"").replace("https://",""),link:P.linkedin},
    ...(P.github1?[{text:P.github1.replace("https://",""),link:P.github1}]:[]),
    {text:"ORCID "+P.orcid,link:"https://orcid.org/"+P.orcid} ],
  loc:P.location, name:P.name, headline:P.headline, summary:P.summary, H:HEAD,
};
const EDU = {en:DJ.education.map(e=>({t:e.degree.en,o:e.org.en,d:e.year,lines:e.detail.en?[e.detail.en]:[]})),
             th:DJ.education.map(e=>({t:e.degree.th,o:e.org.th,d:e.year,lines:e.detail.th?[e.detail.th]:[]}))};
const EXP = {en:DJ.experience.map(e=>({t:e.title.en,o:e.org.en,d:e.period,lines:e.bullets.en})),
             th:DJ.experience.map(e=>({t:e.title.th,o:e.org.th,d:e.period,lines:e.bullets.th}))};
const CONSULT = {en:DJ.consulting.map(c=>({t:c.role.en,o:c.client,d:c.period,lines:[c.topic.en,c.note].filter(Boolean)})),
                 th:DJ.consulting.map(c=>({t:c.role.th,o:c.client,d:c.period,lines:[c.topic.th,c.note].filter(Boolean)}))};
const MEM = {en:DJ.memberships.map(m=>`**${m.role.en}** — ${m.org.en}.`), th:DJ.memberships.map(m=>`**${m.role.th}** — ${m.org.th}`)};
const HON = {en:(DJ.honors||[]).map(h=>`**${h.year}** — ${h.title.en} — ${h.org.en}`), th:(DJ.honors||[]).map(h=>`**${h.year}** — ${h.title.th} — ${h.org.th}`)};
const GOV = {en:DJ.gov.map(g=>g.en).join("; ")+".", th:DJ.gov.map(g=>g.th).join("; ")};
const TOPICS = {en:DJ.topics.map(t=>t.en), th:DJ.topics.map(t=>t.th)};
function groupProj(lang){const out=[];let cur=null;DJ.projects.forEach(p=>{if(!cur||cur.g!==p.category){cur={g:p.category,items:[]};out.push(cur);}cur.items.push(`**${p.name}** — ${p.desc[lang]}`);});return out;}
const PROJ = {en:groupProj("en"), th:groupProj("th")};
const PUBS = {
  intl:DJ.publications.filter(p=>p.type==="Journal").map(p=>({t:p.citation,link:p.link||undefined})),
  conf:DJ.publications.filter(p=>p.type==="Conference").map(p=>p.citation),
  nat:DJ.publications.filter(p=>p.type==="National").map(p=>p.citation),
};
const PUBH = {intl:{en:"International Peer-Reviewed Journals",th:"วารสารวิชาการนานาชาติ (Peer-Reviewed)"},
  conf:{en:"International & National Conference Proceedings",th:"บทความในการประชุมวิชาการ"},
  nat:{en:"National Publications (Thai)",th:"ผลงานตีพิมพ์ระดับชาติ (ภาษาไทย)"}};
const SKILLS = {en:DJ.skills.map(s=>[s.group.en,s.items]), th:DJ.skills.map(s=>[s.group.th,s.items])};
const COMP = {en:DJ.skills.map(s=>s.group.en).join("  ·  "), th:DJ.skills.map(s=>s.group.th).join("  ·  ")};
const CERTS = {en:DJ.certifications.map(c=>c.name.en+(c.ref?` [${c.ref}]`:"")), th:DJ.certifications.map(c=>c.name.th+(c.ref?` [${c.ref}]`:""))};
const LANGS = {en:P.languages?.en||"Thai — Native  ·  English — Professional working proficiency (CEFR B1)", th:P.languages?.th||"ไทย — ภาษาแม่  ·  อังกฤษ — เชิงวิชาชีพ (CEFR B1)"};

function header(lang){return [nameP(C.name[lang],lang),headlineP(C.headline[lang],lang),contactLine(C.contacts(),lang),
  new Paragraph({spacing:{after:60},children:[new TextRun({text:C.loc[lang],size:18,color:GREY,font:FONT[lang]})]})];}
function eduBlock(lang,full){const out=[H1(C.H.edu[lang],lang)];EDU[lang].forEach(e=>{out.push(entry(e.t,e.o,e.d,lang));if(full)e.lines.forEach(l=>out.push(bullet(l,lang)));});return out;}

function resume(lang){
  const k=[]; k.push(...header(lang));
  k.push(H1(C.H.summary[lang],lang),para(C.summary[lang],lang,{after:60}));
  k.push(H1(C.H.competencies[lang],lang),para(COMP[lang],lang,{after:60}));
  k.push(H1(C.H.selExp[lang],lang));
  EXP[lang].slice(0,3).forEach(e=>{k.push(entry(e.t,e.o,e.d,lang));e.lines.slice(0,2).forEach(l=>k.push(bullet(l,lang)));});
  k.push(...eduBlock(lang,false));
  k.push(H1(C.H.highlights[lang],lang));
  const N=DJ.publications.length;
  if(lang==="en"){
    k.push(bullet(`**Published** in international peer-reviewed journals incl. Scientific Reports (Nature); ${N}+ research works (ORCID ${P.orcid}).`,lang));
    k.push(bullet(DJ.memberships.slice(0,3).map(m=>`**${m.role.en}** ${m.org.en}`).join("; ")+".",lang));
    k.push(bullet(`**Invited speaker/trainer** for ${DJ.gov.slice(0,8).map(g=>g.en).join(", ")}, and more.`,lang));
  }else{
    k.push(bullet(`**ตีพิมพ์** ในวารสารนานาชาติ รวมถึง Scientific Reports (Nature); ผลงานวิชาการ ${N}+ ชิ้น (ORCID ${P.orcid})`,lang));
    k.push(bullet(DJ.memberships.slice(0,3).map(m=>`**${m.role.th}** ${m.org.th}`).join("; "),lang));
    k.push(bullet(`**วิทยากร/ผู้ฝึกอบรมรับเชิญ** ให้ ${DJ.gov.slice(0,8).map(g=>g.th).join(", ")} และอื่น ๆ`,lang));
  }
  if(HON[lang].length){k.push(H1(C.H.honors[lang],lang)); HON[lang].slice(0,3).forEach(h=>k.push(bullet(h,lang)));}
  k.push(H1(C.H.certs[lang],lang)); CERTS[lang].slice(0,4).forEach(c=>k.push(bullet(c,lang)));
  k.push(H1(C.H.lang[lang],lang),para(LANGS[lang],lang));
  return k;
}

function fullCV(lang){
  const k=[]; k.push(...header(lang));
  k.push(H1(C.H.summary[lang],lang),para(C.summary[lang],lang,{after:60}));
  k.push(H1(C.H.competencies[lang],lang),para(COMP[lang],lang,{after:60}));
  k.push(...eduBlock(lang,true));
  k.push(H1(C.H.exp[lang],lang)); EXP[lang].forEach(e=>{k.push(entry(e.t,e.o,e.d,lang));e.lines.forEach(l=>k.push(bullet(l,lang)));});
  k.push(H1(C.H.consult[lang],lang)); CONSULT[lang].forEach(e=>{k.push(entry(e.t,e.o,e.d,lang));e.lines.forEach(l=>k.push(bullet(l,lang)));});
  k.push(H1(C.H.memberships[lang],lang)); MEM[lang].forEach(m=>k.push(bullet(m,lang)));
  if(HON[lang].length){k.push(H1(C.H.honors[lang],lang)); HON[lang].forEach(h=>k.push(bullet(h,lang)));}
  k.push(H1(C.H.speaking[lang],lang));
  k.push(para(lang==="en"?"Regular invited speaker and trainer for government agencies, universities, and private organizations, including:":"วิทยากรและผู้ฝึกอบรมรับเชิญให้หน่วยงานภาครัฐ มหาวิทยาลัย และองค์กรเอกชนอย่างต่อเนื่อง อาทิ:",lang,{after:40}));
  // listed engagements with dates
  DJ.speaking.forEach(s=>{const head=s.event[lang]||s.topic[lang]||s.org[lang];k.push(entry(head,s.org[lang],s.date,lang));if(s.topic[lang]&&s.topic[lang]!==head)k.push(para(s.topic[lang],lang,{after:30,size:19,color:ACCENT}));});
  k.push(tag(lang==="en"?"Government & partner organizations":"หน่วยงานภาครัฐและพันธมิตร",GOV[lang],lang));
  k.push(para(lang==="en"?"Selected training topics:":"หัวข้อการบรรยายที่สำคัญ:",lang,{before:60,after:40,bold:true,color:NAVY}));
  TOPICS[lang].forEach(t=>k.push(bullet(t,lang)));
  k.push(H1(C.H.projects[lang],lang));
  PROJ[lang].forEach(g=>{k.push(para(g.g,lang,{before:80,after:40,bold:true,color:ACCENT,size:21}));g.items.forEach(it=>k.push(bullet(it,lang)));});
  k.push(H1(C.H.pubs[lang],lang));
  k.push(new Paragraph({spacing:{after:40},children:[new TextRun({text:"ORCID: "+P.orcid,size:19,italics:true,color:GREY,font:FONT[lang]})]}));
  if(PUBS.intl.length){k.push(para(PUBH.intl[lang],lang,{before:40,after:40,bold:true,color:ACCENT,size:21}));PUBS.intl.forEach(p=>k.push(pub(p.t,lang,p.link)));}
  if(PUBS.conf.length){k.push(para(PUBH.conf[lang],lang,{before:80,after:40,bold:true,color:ACCENT,size:21}));PUBS.conf.forEach(p=>k.push(pub(p,lang)));}
  if(PUBS.nat.length){k.push(para(PUBH.nat[lang],lang,{before:80,after:40,bold:true,color:ACCENT,size:21}));PUBS.nat.forEach(p=>k.push(pub(p,lang)));}
  k.push(H1(C.H.skills[lang],lang)); SKILLS[lang].forEach(([kk,v])=>k.push(tag(kk,v,lang)));
  k.push(H1(C.H.certs[lang],lang)); CERTS[lang].forEach(c=>k.push(bullet(c,lang)));
  k.push(H1(C.H.lang[lang],lang),para(LANGS[lang],lang));
  return k;
}

const numbering = {config:[
  {reference:"b",levels:[{level:0,format:LevelFormat.BULLET,text:"▪",alignment:AlignmentType.LEFT,style:{run:{color:ACCENT},paragraph:{indent:{left:360,hanging:220}}}},
    {level:1,format:LevelFormat.BULLET,text:"–",alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:720,hanging:220}}}}]},
  {reference:"pubs",levels:[{level:0,format:LevelFormat.DECIMAL,text:"%1.",alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:420,hanging:360}}}}]},
]};
function makeDoc(lang,children){return new Document({creator:"Thirayu Meererksom",title:"Thirayu Meererksom — Curriculum Vitae",
  styles:{default:{document:{run:{font:FONT[lang],size:20,color:"222222"}}}}, numbering,
  sections:[{properties:{page:{size:{width:12240,height:15840},margin:{top:1080,right:1440,bottom:1080,left:1440}}},
    footers:{default:new Footer({children:[new Paragraph({tabStops:[{type:TabStopType.RIGHT,position:9360}],border:rule(LIGHT,4),spacing:{before:60},children:[
      new TextRun({text:C.name[lang]+"  ·  thirayu.in.th",size:16,color:GREY,font:FONT[lang]}),new TextRun({text:"\t",size:16,font:FONT[lang]}),
      new TextRun({text:(lang==="en"?"Page ":"หน้า "),size:16,color:GREY,font:FONT[lang]}),new TextRun({children:[PageNumber.CURRENT],size:16,color:GREY,font:FONT[lang]}),
      new TextRun({text:" / ",size:16,color:GREY,font:FONT[lang]}),new TextRun({children:[PageNumber.TOTAL_PAGES],size:16,color:GREY,font:FONT[lang]})]})]})},
    children}]});}

const jobs = [
  ["Thirayu_Meererksom_Resume_EN.docx",makeDoc("en",resume("en"))],
  ["Thirayu_Meererksom_CV_EN.docx",makeDoc("en",fullCV("en"))],
  ["Thirayu_Meererksom_Resume_TH.docx",makeDoc("th",resume("th"))],
  ["Thirayu_Meererksom_CV_TH.docx",makeDoc("th",fullCV("th"))],
];
(async()=>{for(const [fn,doc] of jobs){const buf=await Packer.toBuffer(doc);fs.writeFileSync(path.join(__dirname,"out",fn),buf);console.log("wrote",fn);}})();
