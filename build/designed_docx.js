/* data.json -> Designed two-column résumé as EDITABLE .docx (EN + TH). */
const fs = require("fs");
const path = require("path");
// docx: local build/node_modules (CI) or the global npm install (old Windows setup)
const G = (()=>{ try { require.resolve("docx"); return null; } catch { return path.join(process.env.APPDATA||"", "npm", "node_modules"); } })();
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, LevelFormat, BorderStyle,
  Table, TableRow, TableCell, WidthType, ShadingType, HeightRule, ImageRun, VerticalAlign
} = require(G ? path.join(G, "docx") : "docx");

const NAVY="162A4D", ACCENT="2E75B6", SIDEH="9FC1EA", SIDETX="DCE6F6", INK="23272E", SOFT="5B6776";
const FONT = { en: "Calibri", th: "Tahoma" };
fs.mkdirSync(path.join(__dirname,"out"),{recursive:true});
const DJ = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json"), "utf8"));
const P = DJ.profile;
const pubCount = DJ.publications.length;

const SHORTD = d => { d = String(d||""); const m = d.match(/^(.{30,120}?)(?::\s|\.\s|\s—\s|$)/); return m ? m[1] : d.slice(0,115).replace(/\s+\S*$/,"") + "…"; };
const D = {
  name: P.name, role: P.headline, summary: P.summary,
  H: { profile:{en:"PROFILE",th:"เกี่ยวกับ"}, exp:{en:"SELECTED EXPERIENCE",th:"ประสบการณ์ที่สำคัญ"}, edu:{en:"EDUCATION",th:"การศึกษา"},
       high:{en:"HIGHLIGHTS",th:"ผลงานเด่น"}, proj:{en:"SELECTED PROJECTS",th:"ผลงานเด่น (ระบบ)"}, skills:{en:"CORE SKILLS",th:"ทักษะหลัก"},
       contact:{en:"CONTACT",th:"ติดต่อ"}, mem:{en:"LEADERSHIP",th:"บทบาทผู้นำ"}, hon:{en:"HONORS",th:"รางวัลและเกียรติประวัติ"}, certs:{en:"CERTIFICATIONS",th:"ใบรับรอง"}, lang:{en:"LANGUAGES",th:"ภาษา"} },
  contacts: [
    { i:"✉", t:P.email }, { i:"☎", t:P.phone }, { i:"⌂", t:(P.website||"").replace("https://","") },
    { i:"in", t:(P.linkedin||"").replace("https://","") }, { i:"iD", t:"ORCID "+P.orcid }, { i:"⚲", t:P.location },
  ],
  skills: { en: DJ.skills.map(s=>s.group.en), th: DJ.skills.map(s=>s.group.th) },
  certs: { en: DJ.certifications.slice(0,10).map(c=>c.name.en + (c.ref?` [${c.ref}]`:"")), th: DJ.certifications.slice(0,10).map(c=>c.name.th + (c.ref?` [${c.ref}]`:"")) },
  hon: { en: (DJ.honors||[]).slice(0,3).map(h=>`${h.year} · ${h.title.en.split(" — ")[0]} · ${h.org.en.split(" — ")[0].split(",")[0]}`),
         th: (DJ.honors||[]).slice(0,3).map(h=>`${h.year} · ${h.title.th.split(" — ")[0]} · ${h.org.th.split(" — ")[0]}`) },
  mem: { en: DJ.memberships.map(m=>`${m.role.en} — ${m.org.en}`), th: DJ.memberships.map(m=>`${m.role.th} — ${m.org.th}`) },
  langs: {
    en: (P.languages?.en || "Thai — Native · English — Professional (CEFR B1)").split("·").map(s=>s.trim()),
    th: (P.languages?.th || "ไทย — ภาษาแม่ · อังกฤษ — เชิงวิชาชีพ (CEFR B1)").split("·").map(s=>s.trim()),
  },
  exp: { en: DJ.experience.slice(0,3).map(e=>({t:e.title.en,o:e.org.en,d:e.period,b:e.bullets.en.slice(0,2)})),
         th: DJ.experience.slice(0,3).map(e=>({t:e.title.th,o:e.org.th,d:e.period,b:e.bullets.th.slice(0,2)})) },
  edu: { en: DJ.education.map(e=>[e.degree.en,e.org.en,e.year]), th: DJ.education.map(e=>[e.degree.th,e.org.th,e.year]) },
  proj: { en: DJ.projects.slice(0,3).map(p=>`${p.name} — ${SHORTD(p.desc.en)}`), th: DJ.projects.slice(0,3).map(p=>`${p.name} — ${SHORTD(p.desc.th)}`) },
  high: {
    en: [`Published in international peer-reviewed journals incl. Scientific Reports (Nature); ${pubCount}+ research works (ORCID ${P.orcid}).`,
         `Invited speaker/trainer for ${DJ.gov.slice(0,7).map(g=>g.en).join(", ")}, and more.`],
    th: [`ตีพิมพ์ในวารสารนานาชาติ รวมถึง Scientific Reports (Nature); ผลงานวิชาการ ${pubCount}+ ชิ้น (ORCID ${P.orcid})`,
         `วิทยากร/ผู้ฝึกอบรมรับเชิญให้ ${DJ.gov.slice(0,7).map(g=>g.th).join(", ")} และอื่น ๆ`],
  },
  P2: { sub:{en:"Consulting · Speaking · Public-Sector Impact",th:"ที่ปรึกษา · วิทยากร · ผลงานภาครัฐ"},
        cons:{en:"CONSULTING & ADVISORY",th:"งานที่ปรึกษาและให้คำแนะนำ"}, spk:{en:"INVITED SPEAKING & TRAINING",th:"งานวิทยากรและฝึกอบรม"},
        top:{en:"TRAINING TOPICS",th:"หัวข้อบรรยาย"}, gov:{en:"GOVERNMENT & PARTNER ORGANIZATIONS",th:"หน่วยงานภาครัฐและพันธมิตร"} },
};
const L = (v, lang) => (v && typeof v === "object" && !Array.isArray(v)) ? v[lang] : v;

function sideH(text, lang){return new Paragraph({spacing:{before:200,after:70},border:{bottom:{style:BorderStyle.SINGLE,size:4,color:"3A567F",space:3}},children:[new TextRun({text,bold:true,size:15,color:SIDEH,font:FONT[lang],characterSpacing:24})]});}
function sideLine(text, lang, dash){return new Paragraph({spacing:{after:46,line:240},indent:dash?{left:150,hanging:150}:undefined,children:[...(dash?[new TextRun({text:"—  ",color:"6F9FD8",size:15,font:FONT[lang]})]:[]),new TextRun({text,size:15,color:SIDETX,font:FONT[lang]})]});}
function contactLine(c, lang){return new Paragraph({spacing:{after:52,line:240},indent:{left:250,hanging:250},children:[new TextRun({text:c.i+"  ",color:SIDEH,size:14,font:FONT[lang]}),new TextRun({text:L(c.t,lang),size:14,color:SIDETX,font:FONT[lang]})]});}
function mainH(text, lang){return new Paragraph({spacing:{before:230,after:90},border:{bottom:{style:BorderStyle.SINGLE,size:10,color:ACCENT,space:3}},children:[new TextRun({text,bold:true,size:17,color:NAVY,font:FONT[lang],characterSpacing:16})]});}
function entry(t,o,d,lang){return new Paragraph({spacing:{before:130,after:14},tabStops:[{type:"right",position:7400}],children:[new TextRun({text:t,bold:true,size:17,color:NAVY,font:FONT[lang]}),new TextRun({text:"\t"+d,size:14,color:SOFT,italics:true,font:FONT[lang]})]});}
function org(o,lang){return new Paragraph({spacing:{after:36},children:[new TextRun({text:o,size:15,color:ACCENT,bold:true,font:FONT[lang]})]});}
function bullet(text,lang){return new Paragraph({numbering:{reference:"d",level:0},spacing:{after:40,line:250},children:[new TextRun({text,size:15.5,color:INK,font:FONT[lang]})]});}
function lead(text,lang){return new Paragraph({spacing:{after:30,line:264},children:[new TextRun({text,size:15.5,color:"33414F",font:FONT[lang]})]});}

function build(lang){
  const side=[];
  const img=fs.readFileSync(path.join(__dirname,"..","assets","headshot.jpg"));
  side.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120,after:60},children:[new ImageRun({type:"jpg",data:img,transformation:{width:150,height:200},altText:{title:"Thirayu Meererksom",description:"headshot",name:"headshot"}})]}));
  side.push(sideH(D.H.skills[lang],lang));
  DJ.skills.forEach(s=>{
    side.push(new Paragraph({spacing:{before:34,after:0},children:[new TextRun({text:s.group[lang],bold:true,size:13,color:SIDEH,font:FONT[lang],characterSpacing:6})]}));
    side.push(new Paragraph({spacing:{after:0,line:216},children:[new TextRun({text:s.items,size:12.5,color:SIDETX,font:FONT[lang]})]}));
  });
  side.push(sideH(D.H.contact[lang],lang)); D.contacts.forEach(c=>side.push(contactLine(c,lang)));
  side.push(sideH(D.H.mem[lang],lang)); L(D.mem,lang).forEach(s=>side.push(sideLine(s,lang,true)));
  if(L(D.hon,lang).length){side.push(sideH(D.H.hon[lang],lang)); L(D.hon,lang).forEach(s=>side.push(sideLine(s,lang,true)));}
  side.push(sideH(D.H.lang[lang],lang)); L(D.langs,lang).forEach(s=>side.push(sideLine(s,lang,true)));

  const main=[];
  main.push(new Paragraph({spacing:{before:120,after:20},children:[new TextRun({text:D.name[lang],bold:true,size:40,color:NAVY,font:FONT[lang]})]}));
  main.push(new Paragraph({spacing:{after:40},children:[new TextRun({text:D.role[lang],size:17,color:ACCENT,bold:true,font:FONT[lang]})]}));
  main.push(mainH(D.H.profile[lang],lang), lead(D.summary[lang],lang));
  main.push(mainH(D.H.exp[lang],lang));
  L(D.exp,lang).forEach(e=>{main.push(entry(e.t,e.o,e.d,lang),org(e.o,lang)); e.b.forEach(b=>main.push(bullet(b,lang)));});
  main.push(mainH(D.H.edu[lang],lang));
  L(D.edu,lang).forEach(([t,o,d])=>{main.push(entry(t,o,d,lang),org(o,lang));});
  main.push(mainH(D.H.certs[lang],lang)); L(D.certs,lang).forEach(c=>main.push(bullet(c,lang)));
  main.push(mainH(D.H.high[lang],lang)); L(D.high,lang).forEach(h=>main.push(bullet(h,lang)));
  main.push(mainH(D.H.proj[lang],lang)); L(D.proj,lang).forEach(p=>main.push(bullet(p,lang)));

  const noB={top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE}};
  const table=new Table({width:{size:11906,type:WidthType.DXA},columnWidths:[3969,7937],
    borders:{...noB,insideHorizontal:{style:BorderStyle.NONE},insideVertical:{style:BorderStyle.NONE}},
    rows:[new TableRow({height:{value:15850,rule:HeightRule.ATLEAST},cantSplit:true,children:[
      new TableCell({width:{size:3969,type:WidthType.DXA},verticalAlign:VerticalAlign.TOP,shading:{fill:NAVY,type:ShadingType.CLEAR},margins:{top:160,bottom:300,left:360,right:300},borders:noB,children:side}),
      new TableCell({width:{size:7937,type:WidthType.DXA},verticalAlign:VerticalAlign.TOP,margins:{top:200,bottom:300,left:440,right:420},borders:noB,children:main})]})]});

  // ---- page 2: consulting / speaking / topics / government (work-focused, no dates) ----
  const p2=[];
  p2.push(new Paragraph({spacing:{after:6},children:[new TextRun({text:D.name[lang],bold:true,size:30,color:NAVY,font:FONT[lang]})]}));
  p2.push(new Paragraph({spacing:{after:60},border:{bottom:{style:BorderStyle.SINGLE,size:10,color:ACCENT,space:3}},children:[new TextRun({text:D.P2.sub[lang],size:15,color:ACCENT,bold:true,font:FONT[lang]})]}));
  p2.push(mainH(D.P2.cons[lang],lang));
  DJ.consulting.forEach(c=>{
    p2.push(new Paragraph({spacing:{before:70,after:0},children:[new TextRun({text:c.role[lang],bold:true,size:16,color:NAVY,font:FONT[lang]}),new TextRun({text:"  —  "+c.client,size:15,color:ACCENT,font:FONT[lang]})]}));
    if(c.topic[lang]) p2.push(new Paragraph({spacing:{after:10,line:240},children:[new TextRun({text:c.topic[lang],size:15,color:"36424F",font:FONT[lang]})]}));
  });
  p2.push(mainH(D.P2.spk[lang],lang));
  DJ.speaking.filter(s=>/speak|train|present/i.test(s.role||"Speaker")).forEach(s=>{const work=s.topic[lang]||s.event[lang];
    p2.push(new Paragraph({numbering:{reference:"d",level:0},spacing:{after:24,line:244},children:[new TextRun({text:s.org[lang],bold:true,size:15,color:NAVY,font:FONT[lang]}),...(work?[new TextRun({text:" — "+work,size:15,color:"36424F",font:FONT[lang]})]:[])]}));});
  p2.push(mainH(D.P2.top[lang],lang));
  DJ.topics.forEach(t=>p2.push(new Paragraph({numbering:{reference:"d",level:0},spacing:{after:18,line:240},children:[new TextRun({text:t[lang],size:15,color:"36424F",font:FONT[lang]})]})));
  p2.push(mainH(D.P2.gov[lang],lang));
  p2.push(new Paragraph({spacing:{after:40,line:320},children:[new TextRun({text:DJ.gov.map(g=>g[lang]).join("    ·    "),size:15,color:"27496F",font:FONT[lang]})]}));

  return new Document({creator:"Thirayu Meererksom",title:"Thirayu Meererksom — Résumé",
    styles:{default:{document:{run:{font:FONT[lang],size:16,color:INK}}}},
    numbering:{config:[{reference:"d",levels:[{level:0,format:LevelFormat.BULLET,text:"▪",alignment:AlignmentType.LEFT,style:{run:{color:ACCENT},paragraph:{indent:{left:230,hanging:170}}}}]}]},
    sections:[
      {properties:{page:{size:{width:11906,height:16838},margin:{top:0,right:0,bottom:0,left:0}}},
        children:[table,new Paragraph({spacing:{before:0,after:0},children:[new TextRun({text:"",size:2})]})]},
      {properties:{page:{size:{width:11906,height:16838},margin:{top:760,right:900,bottom:760,left:900}}},
        children:p2},
    ]});
}

(async()=>{
  for(const lang of ["en","th"]){
    const buf=await Packer.toBuffer(build(lang));
    const fn=path.join(__dirname,"out",`Thirayu_Meererksom_Resume_Designed_${lang.toUpperCase()}.docx`);
    fs.writeFileSync(fn,buf); console.log("wrote",fn);
  }
})();
