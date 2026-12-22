/* THIRAYUME admin hub — one place to run both sites.
   Public content (Port sections, MyCourse catalog/lessons/prompts) is edited in Sveltia CMS, which commits to the
   public repos; GitHub Actions then rebuild the sites. Private data + learners live in Neon and are only returned
   to admins by Row-Level Security — this page cannot see anything the database would not give an admin anyway. */
import N from "../assets/aqua/thy-neon.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isUrl = u => /^https?:\/\/\S+$/i.test(u || "");
const fmtDate = d => d ? new Date(d).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "—";
const LMS = "../MyCourse/";
const PAT_URL = "https://github.com/settings/personal-access-tokens/new";
const main = $("#main"), tabsEl = $("#tabs"), who = $("#who");
let db = null, publicProjects = null, catalog = null;

const TABS = [
  ["overview", "ภาพรวม"],
  ["site", "เนื้อหาเว็บไซต์ (Port)"],
  ["courses", "เนื้อหาคอร์ส (MyCourse)"],
  ["private", "ข้อมูลส่วนตัว"],
  ["learners", "ผู้เรียนและสิทธิ์คอร์ส"],
];

function toast(msg, err) {
  const t = document.createElement("div");
  t.className = "adm-toast" + (err ? " err" : ""); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), err ? 6000 : 2500);
}
function ok(r, msg) {
  if (r && r.error) { toast("ผิดพลาด: " + (r.error.message || r.error), true); console.warn("[admin]", r.error); return false; }
  if (msg) toast(msg);
  return true;
}

/* ---------- data helpers ---------- */
async function loadPublicProjects() {
  if (publicProjects) return publicProjects;
  await new Promise(res => { const s = document.createElement("script"); s.src = "../assets/data.js"; s.onload = s.onerror = res; document.head.appendChild(s); });
  const list = (window.CVDATA && window.CVDATA.projects && window.CVDATA.projects.en) || [];
  publicProjects = list.map(p => ({ name: p[1], access: p[9] || "" }));
  return publicProjects;
}
async function loadCatalog() {
  if (catalog) return catalog;
  try { catalog = await fetch(LMS + "courses/catalog.json", { cache: "no-cache" }).then(r => r.json()); }
  catch (e) { catalog = { tracks: [], courses: [] }; }
  return catalog;
}
const courseTitle = slug => { const c = (catalog?.courses || []).find(x => x.slug === slug); return c ? c.title : slug; };

/* ---------- shell ---------- */
function renderWho(st) {
  who.innerHTML = st.user ? `<span>${esc(st.user.email)}</span><button type="button" class="adm-btn" data-act="signout">ออกจากระบบ</button>` : "";
}
function gate(title, text, { signIn = false, signOut = false } = {}) {
  tabsEl.hidden = true;
  main.innerHTML = `<div class="adm-gate"><h1 class="adm-h">${title}</h1><p class="adm-muted">${text}</p>
    ${signIn ? '<button type="button" class="adm-btn adm-btn--pri" data-act="signin">เข้าสู่ระบบด้วย Google</button>' : ""}
    ${signOut ? '<button type="button" class="adm-btn adm-btn--pri" data-act="retry">ลองตรวจสิทธิ์อีกครั้ง</button> <button type="button" class="adm-btn" data-act="signout">ออกจากระบบ แล้วใช้บัญชีอื่น</button>' : ""}
    <p><a href="../">← กลับหน้าเว็บไซต์</a></p></div>`;
}
document.addEventListener("click", async e => {
  const a = e.target.closest("[data-act]"); if (!a) return;
  if (a.dataset.act === "signin") N.signIn();
  if (a.dataset.act === "signout") { await N.signOut(); location.reload(); }
  if (a.dataset.act === "retry") location.reload();
});

function go(tab) {
  if (!TABS.some(t => t[0] === tab)) tab = "overview";
  if (location.hash.slice(1) !== tab) history.replaceState(null, "", "#" + tab);
  tabsEl.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
  main.innerHTML = '<p class="adm-muted">กำลังโหลด…</p>';
  VIEWS[tab]().catch(err => { console.error(err); main.innerHTML = `<p class="adm-warn">โหลดไม่สำเร็จ: ${esc(err.message || err)}</p>`; });
}

async function boot() {
  const st = await N.ready;
  renderWho(st);
  if (!st.enabled) return gate("ยังไม่ได้เชื่อมต่อฐานข้อมูล", "ตั้งค่า DATA_API_URL / AUTH_URL ใน assets/aqua/thy-neon.js ก่อน");
  if (!st.user) return gate("ส่วนผู้ดูแลระบบ", "เข้าสู่ระบบด้วยบัญชี Google ที่ได้รับสิทธิ์ผู้ดูแล", { signIn: true });
  if (!st.isAdmin) return gate("บัญชีนี้ไม่มีสิทธิ์ผู้ดูแล", esc(st.user.email) + " ยังไม่อยู่ในรายชื่อผู้ดูแล", { signOut: true });
  db = N.db;
  tabsEl.hidden = false;
  tabsEl.innerHTML = TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${l}</button>`).join("");
  tabsEl.addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) go(b.dataset.tab); });
  addEventListener("hashchange", () => go(location.hash.slice(1)));
  go(location.hash.slice(1));
}

/* ---------- views ---------- */
const VIEWS = {};

VIEWS.overview = async () => {
  const [p, d, l, en, cat] = await Promise.all([
    db.from("site_private_projects").select("project_name"),
    db.from("site_private_documents").select("id"),
    db.rpc("admin_learners"),
    db.from("lms_enrollments").select("status"),
    loadCatalog(),
  ]);
  const n = r => (r && r.data ? r.data.length : "—");
  const open = cat.courses.filter(c => c.status !== "soon").length;
  main.innerHTML = `
  <h1 class="adm-h">ภาพรวม</h1><p class="adm-sub">ทุกอย่างของทั้ง 2 เว็บไซต์ในที่เดียว</p>
  <div class="adm-grid">
    <div class="adm-card"><div class="adm-stat">${n(p)}</div><p>โครงการที่มีข้อมูลส่วนตัว (ลูกค้า / ลิงก์ระบบ)</p><a class="adm-btn" href="#private">จัดการ</a></div>
    <div class="adm-card"><div class="adm-stat">${n(d)}</div><p>เอกสารส่วนตัว (หนังสือเชิญ ฯลฯ)</p><a class="adm-btn" href="#private">จัดการ</a></div>
    <div class="adm-card"><div class="adm-stat">${n(l)}</div><p>ผู้เรียนที่เข้าสู่ระบบ</p><a class="adm-btn" href="#learners">ดูผู้เรียน</a></div>
    <div class="adm-card"><div class="adm-stat">${n(en)}</div><p>สิทธิ์เข้าเรียนที่กำหนดไว้</p><a class="adm-btn" href="#learners">จัดการสิทธิ์</a></div>
    <div class="adm-card"><div class="adm-stat">${cat.courses.length}</div><p>คอร์สทั้งหมด · เปิดเรียน ${open} · ${cat.tracks.length} กลุ่ม</p><a class="adm-btn" href="#courses">แก้ไขคอร์ส</a></div>
  </div>
  <div class="adm-grid">
    <div class="adm-card"><h3>เนื้อหาเว็บไซต์ Port</h3><p>โปรไฟล์ ผลงาน ประสบการณ์ งานวิจัย ใบประกาศ แกลเลอรี บริการ ฯลฯ</p><a class="adm-btn adm-btn--pri" href="content/" target="_blank" rel="noopener">เปิดตัวแก้ไข ↗</a></div>
    <div class="adm-card"><h3>เนื้อหาคอร์ส MyCourse</h3><p>รายการคอร์ส โมดูล บทเรียน และชุด Prompt</p><a class="adm-btn adm-btn--pri" href="${LMS}admin/" target="_blank" rel="noopener">เปิดตัวแก้ไข ↗</a></div>
    <div class="adm-card"><h3>ฐานข้อมูล</h3><p>ตาราง สคีมา และ SQL Editor ของ Neon</p><a class="adm-btn" href="https://console.neon.tech/" target="_blank" rel="noopener">Neon Console ↗</a></div>
  </div>`;
};

const patNote = repo => `<div class="adm-note"><b>ครั้งแรกในเบราว์เซอร์นี้:</b> ตัวแก้ไขจะขอ GitHub Personal Access Token
  <ol><li>เปิด <a href="${PAT_URL}" target="_blank" rel="noopener">สร้าง fine-grained token</a> → Repository access: <b>Only select repositories</b> → เลือก <b>${repo}</b></li>
  <li>Permissions → Repository → <b>Contents: Read and write</b> → Generate</li>
  <li>ในตัวแก้ไขกด <b>Sign In with Token</b> แล้ววาง token (เก็บไว้ในเบราว์เซอร์นี้เท่านั้น ไม่ได้ส่งมาที่ระบบนี้)</li></ol>
  กดบันทึกแล้ว GitHub Actions จะสร้างเว็บใหม่ภายในราว 2–4 นาที</div>`;

VIEWS.site = async () => {
  const secs = ["โปรไฟล์และข้อความบนเว็บ", "ผลงาน / โครงการ", "ประสบการณ์ทำงาน", "การศึกษา", "งานวิจัย / ผลงานตีพิมพ์", "ใบประกาศ / Certifications",
    "คลังใบประกาศ", "รางวัล", "งานวิทยากร", "หัวข้อบรรยาย", "งานที่ปรึกษา", "บริการ", "Hubs (เว็บในเครือ)", "แกลเลอรี", "ทักษะ", "ความเชี่ยวชาญ",
    "ตัวเลขสถิติ", "สมาชิก / องค์กร", "หน่วยงานภาครัฐที่ร่วมงาน"];
  main.innerHTML = `<h1 class="adm-h">เนื้อหาเว็บไซต์ Port</h1>
  <p class="adm-sub">แก้ได้ทุก section ของ thirayume.github.io — ไฟล์อยู่ใน <code>content/</code> ของ repo สาธารณะ</p>
  ${patNote("thirayume.github.io")}
  <p>${secs.map(s => `<span class="adm-chip">${s}</span>`).join("")}</p>
  <p><a class="adm-btn adm-btn--pri" href="content/" target="_blank" rel="noopener">เปิดตัวแก้ไขเนื้อหา Port ↗</a></p>
  <p class="adm-warn">ห้ามใส่ข้อมูลลับในตัวแก้ไขนี้ (ทุกอย่างขึ้น repo สาธารณะ) — ชื่อลูกค้า ลิงก์ระบบที่ไม่เปิดสาธารณะ ให้ใส่ในแท็บ “ข้อมูลส่วนตัว”</p>`;
};

VIEWS.courses = async () => {
  const cat = await loadCatalog();
  const tr = Object.fromEntries(cat.tracks.map(t => [t.k, t.th || t.name]));
  main.innerHTML = `<h1 class="adm-h">เนื้อหาคอร์ส MyCourse</h1>
  <p class="adm-sub">รายการคอร์ส (ชื่อ สถานะ ราคา โมดูล) · บทเรียนและชุด Prompt (Markdown) · ลำดับบทเรียน — repo สาธารณะ thirayume/MyCourse</p>
  ${patNote("MyCourse")}
  <p><a class="adm-btn adm-btn--pri" href="${LMS}admin/" target="_blank" rel="noopener">เปิดตัวแก้ไขคอร์ส ↗</a></p>
  <p class="adm-warn">เนื้อหาคอร์สเสียเงินห้ามใส่ใน repo นี้ — จะเก็บในตาราง lms_lessons ของ Neon (เปิดให้เฉพาะผู้มีสิทธิ์)</p>
  <h2 class="adm-h" style="margin-top:22px">คอร์สทั้งหมด (${cat.courses.length})</h2>
  <div class="adm-scroll"><table class="adm-table"><thead><tr><th>#</th><th>คอร์ส</th><th>กลุ่ม</th><th>สถานะ</th><th>การเข้าถึง</th><th>โมดูล</th><th></th></tr></thead><tbody>
  ${cat.courses.slice().sort((a, b) => (a.track + a.order).localeCompare(b.track + b.order)).map(c => `<tr>
    <td>${esc(c.order)}</td><td><b>${esc(c.title)}</b><br><span class="adm-muted">${esc(c.slug)}</span></td><td>${esc(tr[c.track] || c.track)}</td>
    <td>${c.status === "soon" ? '<span class="adm-warn">เร็วๆ นี้</span>' : "เปิดเรียน"}</td><td>${esc(c.access)}${c.price ? " · " + esc(c.price) : ""}</td>
    <td>${(c.modules || []).length}</td><td><a href="${LMS}courses/${esc(c.slug)}/" target="_blank" rel="noopener">ดู ↗</a></td></tr>`).join("")}
  </tbody></table></div>`;
};

/* ----- private data (Neon) ----- */
const linkRow = l => `<div class="row"><input data-f="label" placeholder="ชื่อปุ่ม เช่น UAT" value="${esc(l.label)}">
    <input data-f="url" placeholder="https://…" value="${esc(l.url)}"><label><input type="checkbox" data-f="primary" ${l.primary ? "checked" : ""}> หลัก</label>
    <button type="button" class="adm-btn adm-btn--danger" data-x="rmlink">×</button></div>`;
const linksEditor = links => `<div class="adm-links">${(links || []).map(linkRow).join("")}<div><button type="button" class="adm-btn" data-x="addlink">+ ลิงก์</button></div></div>`;
function readLinks(tr) {
  return [...tr.querySelectorAll(".adm-links .row")].map(r => ({
    label: r.querySelector('[data-f="label"]').value.trim(), url: r.querySelector('[data-f="url"]').value.trim(),
    ...(r.querySelector('[data-f="primary"]').checked ? { primary: true } : {}),
  })).filter(l => l.url);
}
const DOC_FIELDS = [["ord", "ลำดับ", "number"], ["type", "ประเภท"], ["date", "วันที่"], ["organizer", "หน่วยงาน"], ["topic", "หัวข้อ / บทบาท"],
  ["file", "ไฟล์"], ["notes", "หมายเหตุ"], ["confirm", "ยืนยัน (Y/N)"], ["publish", "เผยแพร่ (Y/N)"]];

VIEWS.private = async () => {
  const [pr, dr, pub] = await Promise.all([
    db.from("site_private_projects").select("project_name,client,links,updated_at").order("project_name"),
    db.from("site_private_documents").select("*").order("ord", { ascending: true }),
    loadPublicProjects(),
  ]);
  if (!ok(pr) || !ok(dr)) return;
  const names = new Set(pub.map(p => p.name)), have = new Set(pr.data.map(r => r.project_name));
  const missing = pub.filter(p => !have.has(p.name)).map(p => p.name);
  main.innerHTML = `<h1 class="adm-h">ข้อมูลส่วนตัว</h1>
  <p class="adm-sub">เก็บใน Neon เท่านั้น — ไม่อยู่ใน repo · บนหน้าเว็บจะแสดงเฉพาะตอนผู้ดูแลเข้าสู่ระบบ</p>
  <h2 class="adm-h">ลูกค้าและลิงก์ระบบของแต่ละโครงการ</h2>
  <p class="adm-muted">ชื่อโครงการต้องตรงกับชื่อผลงานบนเว็บทุกตัวอักษร · ลิงก์ที่ติ๊ก “หลัก” จะเป็นปุ่มแรก</p>
  <form class="adm-form" id="addProj"><label>ชื่อโครงการ<input name="name" list="projNames" required></label><label>ลูกค้า<input name="client"></label>
    <button class="adm-btn adm-btn--pri" type="submit">+ เพิ่มโครงการ</button></form>
  <datalist id="projNames">${missing.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
  <div class="adm-scroll"><table class="adm-table" id="projTable"><thead><tr><th style="width:22%">โครงการ</th><th style="width:20%">ลูกค้า</th><th>ลิงก์ระบบ</th><th></th></tr></thead><tbody>
  ${pr.data.map(r => `<tr data-name="${esc(r.project_name)}"><td><b>${esc(r.project_name)}</b>${names.has(r.project_name) ? "" : '<br><span class="adm-warn">ไม่พบชื่อนี้บนเว็บ</span>'}<br><span class="adm-muted">${fmtDate(r.updated_at)}</span></td>
    <td><input data-f="client" value="${esc(r.client)}"></td><td>${linksEditor(r.links)}</td>
    <td><div class="adm-actions"><button type="button" class="adm-btn adm-btn--pri" data-x="saveproj">บันทึก</button><button type="button" class="adm-btn adm-btn--danger" data-x="delproj">ลบ</button></div></td></tr>`).join("")}
  </tbody></table></div>
  <h2 class="adm-h" style="margin-top:28px">เอกสารส่วนตัว</h2>
  <p><button type="button" class="adm-btn" data-x="adddoc">+ เพิ่มเอกสาร</button></p>
  <div class="adm-scroll"><table class="adm-table" id="docTable"><thead><tr>${DOC_FIELDS.map(f => `<th>${f[1]}</th>`).join("")}<th></th></tr></thead><tbody>
  ${dr.data.map(d => docRow(d)).join("")}</tbody></table></div>`;

  $("#addProj").onsubmit = async e => {
    e.preventDefault(); const f = e.target, name = f.name.value.trim(); if (!name) return;
    const r = await db.from("site_private_projects").insert({ project_name: name, client: f.client.value.trim() });
    if (ok(r, "เพิ่มแล้ว")) VIEWS.private();
  };
  main.onclick = async e => {
    const b = e.target.closest("[data-x]"); if (!b) return;
    const tr = b.closest("tr"), x = b.dataset.x;
    if (x === "addlink") b.parentElement.insertAdjacentHTML("beforebegin", linkRow({ label: "", url: "" }));
    if (x === "rmlink") b.closest(".row").remove();
    if (x === "saveproj") {
      const links = readLinks(tr), bad = links.find(l => !isUrl(l.url));
      if (bad) return toast("ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https:// — " + bad.url, true);
      const r = await db.from("site_private_projects").update({ client: tr.querySelector('[data-f="client"]').value.trim(), links, updated_at: new Date().toISOString() }).eq("project_name", tr.dataset.name);
      ok(r, "บันทึกแล้ว");
    }
    if (x === "delproj" && confirm("ลบข้อมูลส่วนตัวของ “" + tr.dataset.name + "”?")) {
      if (ok(await db.from("site_private_projects").delete().eq("project_name", tr.dataset.name), "ลบแล้ว")) tr.remove();
    }
    if (x === "adddoc") { $("#docTable tbody").insertAdjacentHTML("afterbegin", docRow({})); }
    if (x === "savedoc") {
      const row = {}; DOC_FIELDS.forEach(([k, , t]) => { const v = tr.querySelector(`[data-f="${k}"]`).value.trim(); row[k] = t === "number" ? (v === "" ? null : Number(v)) : v; });
      const r = tr.dataset.id ? await db.from("site_private_documents").update(row).eq("id", tr.dataset.id)
                              : await db.from("site_private_documents").insert(row).select("id");
      if (ok(r, "บันทึกแล้ว") && !tr.dataset.id && r.data && r.data[0]) tr.dataset.id = r.data[0].id;
    }
    if (x === "deldoc") {
      if (!tr.dataset.id) return tr.remove();
      if (confirm("ลบเอกสารนี้?") && ok(await db.from("site_private_documents").delete().eq("id", tr.dataset.id), "ลบแล้ว")) tr.remove();
    }
  };
};
function docRow(d) {
  return `<tr ${d.id ? `data-id="${esc(d.id)}"` : ""}>${DOC_FIELDS.map(([k, , t]) => `<td><input data-f="${k}" ${t === "number" ? 'type="number" step="any" style="width:70px"' : ""} value="${esc(d[k])}"></td>`).join("")}
    <td><div class="adm-actions"><button type="button" class="adm-btn adm-btn--pri" data-x="savedoc">บันทึก</button><button type="button" class="adm-btn adm-btn--danger" data-x="deldoc">ลบ</button></div></td></tr>`;
}

/* ----- learners + enrolments ----- */
VIEWS.learners = async () => {
  const [lr, er, cat] = await Promise.all([
    db.rpc("admin_learners"),
    db.from("lms_enrollments").select("*").order("created_at", { ascending: false }),
    loadCatalog(),
  ]);
  if (!ok(lr) || !ok(er)) return;
  const L = lr.data || [], byId = Object.fromEntries(L.map(u => [u.user_id, u]));
  const courses = cat.courses.slice().sort((a, b) => a.title.localeCompare(b.title, "th"));
  const opt = (v, cur, label) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(label ?? v)}</option>`;
  const STATUS = [["active", "ใช้งาน"], ["pending", "รอชำระ / รออนุมัติ"], ["revoked", "ยกเลิก"]];
  main.innerHTML = `<h1 class="adm-h">ผู้เรียนและสิทธิ์คอร์ส</h1>
  <p class="adm-sub">ผู้เรียนคือทุกคนที่เข้าสู่ระบบด้วย Google บน MyCourse · ความคืบหน้ามาจากการกด “เรียนจบบทนี้”</p>
  <div class="adm-scroll"><table class="adm-table"><thead><tr><th>ผู้เรียน</th><th>เริ่มใช้</th><th>ใช้งานล่าสุด</th><th>บทที่จบ</th><th>คอร์ส</th></tr></thead><tbody>
  ${L.length ? L.map(u => `<tr><td><b>${esc(u.name || "—")}</b><br><span class="adm-muted">${esc(u.email)}</span></td><td>${fmtDate(u.joined_at)}</td><td>${fmtDate(u.last_active)}</td>
    <td>${esc(u.lessons_done)}</td><td>${Object.entries(u.courses || {}).map(([s, n]) => `<span class="adm-chip">${esc(courseTitle(s))} · ${esc(n)}</span>`).join("") || "—"}</td></tr>`).join("")
    : '<tr><td colspan="5" class="adm-muted">ยังไม่มีผู้เรียน</td></tr>'}
  </tbody></table></div>
  <h2 class="adm-h" style="margin-top:28px">สิทธิ์เข้าเรียน</h2>
  <p class="adm-muted">ตอนนี้ทุกคอร์สเป็นคอร์สฟรี — สิทธิ์นี้ใช้กับคอร์สเสียเงิน (บทเรียนใน Neon) และบันทึกผู้ที่ชำระผ่าน LINE OA</p>
  <form class="adm-form" id="addEnr">
    <label>ผู้เรียน<select name="user" required>${L.map(u => opt(u.user_id, "", (u.name ? u.name + " · " : "") + u.email)).join("")}</select></label>
    <label>คอร์ส<select name="course" required>${courses.map(c => opt(c.slug, "", c.title)).join("")}</select></label>
    <label>สถานะ<select name="status">${STATUS.map(([v, l]) => opt(v, "active", l)).join("")}</select></label>
    <label>ที่มา<select name="source">${["manual", "line", "payment"].map(v => opt(v, "manual")).join("")}</select></label>
    <button class="adm-btn adm-btn--pri" type="submit" ${L.length ? "" : "disabled"}>+ ให้สิทธิ์</button></form>
  <div class="adm-scroll"><table class="adm-table" id="enrTable"><thead><tr><th>ผู้เรียน</th><th>คอร์ส</th><th>สถานะ</th><th>ที่มา</th><th>วันที่</th><th></th></tr></thead><tbody>
  ${(er.data || []).map(e => `<tr data-u="${esc(e.user_id)}" data-c="${esc(e.course_slug)}"><td>${esc(byId[e.user_id]?.email || e.user_id)}</td><td>${esc(courseTitle(e.course_slug))}</td>
    <td><select data-f="status">${STATUS.map(([v, l]) => opt(v, e.status, l)).join("")}</select></td><td>${esc(e.source)}</td><td>${fmtDate(e.created_at)}</td>
    <td><div class="adm-actions"><button type="button" class="adm-btn adm-btn--pri" data-x="saveenr">บันทึก</button><button type="button" class="adm-btn adm-btn--danger" data-x="delenr">ลบ</button></div></td></tr>`).join("")
    || '<tr><td colspan="6" class="adm-muted">ยังไม่มีการกำหนดสิทธิ์</td></tr>'}
  </tbody></table></div>`;

  $("#addEnr").onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    const r = await db.from("lms_enrollments").upsert({ user_id: f.user.value, course_slug: f.course.value, status: f.status.value, source: f.source.value },
      { onConflict: "user_id,course_slug" });
    if (ok(r, "บันทึกสิทธิ์แล้ว")) VIEWS.learners();
  };
  main.onclick = async e => {
    const b = e.target.closest("[data-x]"); if (!b) return;
    const tr = b.closest("tr");
    if (b.dataset.x === "saveenr")
      ok(await db.from("lms_enrollments").update({ status: tr.querySelector('[data-f="status"]').value }).eq("user_id", tr.dataset.u).eq("course_slug", tr.dataset.c), "บันทึกแล้ว");
    if (b.dataset.x === "delenr" && confirm("ลบสิทธิ์นี้?")
        && ok(await db.from("lms_enrollments").delete().eq("user_id", tr.dataset.u).eq("course_slug", tr.dataset.c), "ลบแล้ว")) tr.remove();
  };
};

boot();
