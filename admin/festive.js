/* Admin hub → เทศกาล: year calendar, live preview (unsaved text included), publish / suspend, text editing, revision notes.
   Everything here writes to Neon (site_festive_control is public-read, site_festive_review is admin-only), so changes reach
   visitors without a rebuild. Row-Level Security allows writes from admins only. */
import { yearList, byId, bkk, needsApproval, isLive, present, thaiDate, occurrence, MOVING } from "../assets/festive/calendar.js";

/** The first request on a fresh Neon connection can lose the signed-in user (its JWT extension loads mid-request), so an admin
    is briefly treated as a visitor: writes are refused and private rows look empty. Asking again reuses the warm connection. */
async function retry(run, bad = r => /row-level security/i.test(r.error?.message || "")) {
  let r = await run();
  for (let i = 0; i < 3 && bad(r); i++) { await new Promise(f => setTimeout(f, 250 * (i + 1))); r = await run(); }
  return r;
}

export default async function festiveView({ db, main, esc, ok, toast }) {
  const $ = s => main.querySelector(s), today = bkk(Date.now()).date;
  const [cr, rr] = await Promise.all([db.from("site_festive_control").select("*"), retry(() => db.from("site_festive_review").select("*"), r => !r.error && !r.data?.length)]);
  const dbDown = !!(cr.error || rr.error); if (dbDown) console.warn("[admin] festive tables", cr.error || rr.error);
  const control = Object.fromEntries((cr.data || []).map(r => [r.id, r])), notes = Object.fromEntries((rr.data || []).map(r => [r.id, r.note]));
  const thisYear = +today.slice(0, 4);
  let year = thisYear, filter = "next", cur = null, ready = false;
  const years = Array.from({ length: 5 }, (_, i) => thisYear + i);

  const status = o => {
    const row = control[o.ev.id];
    if (control._all?.status === "suspended") return ["off", "ปิดทั้งระบบ"];
    if (row?.status === "suspended") return ["off", "ระงับอยู่"];
    if (!isLive(o, control)) return ["wait", "รออนุมัติ"];
    if (o.from <= today && today <= o.to) return ["live", "กำลังแสดง"];
    return o.to < today ? ["past", "ผ่านไปแล้ว"] : ["on", "พร้อมเผยแพร่"];
  };
  const range = o => o.from === o.to ? thaiDate(o.from) : `${thaiDate(o.from).replace(/ \d+$/, "")} – ${thaiDate(o.to)}`;

  main.innerHTML = `<h1 class="adm-h">เทศกาลและวันสำคัญ</h1>
  <p class="adm-sub">แสดงอัตโนมัติบนเว็บ Port ตามเวลาไทย (UTC+7) · กดรายการเพื่อดูตัวอย่างก่อนถึงวันจริง</p>
  <div class="adm-note">กดระงับหรืออนุมัติแล้วมีผลกับผู้เข้าชมภายในราว 1 นาที · วันทั่วไปเผยแพร่เอง · <b>วันสำคัญเกี่ยวกับสถาบันพระมหากษัตริย์ และวันตามจันทรคติที่ยังไม่ยืนยัน จะไม่แสดงจนกว่าจะกดอนุมัติของปีนั้น</b></div>
  ${dbDown ? '<p class="adm-warn">อ่านตารางควบคุมเทศกาลใน Neon ไม่ได้ (ยังไม่ได้สร้างตาราง หรือเชื่อมต่อไม่สำเร็จ) ดูตัวอย่างได้ แต่ระงับ อนุมัติ และแก้ข้อความจะยังบันทึกไม่ได้</p>' : ""}
  <div class="fa-bar"><label>ปี <select id="faYear">${years.map(y => `<option value="${y}">${y + 543} (${y})</option>`).join("")}</select></label>
    <label>แสดง <select id="faFilter"><option value="next">ที่กำลังจะถึง</option><option value="wait">รออนุมัติ</option><option value="off">ระงับอยู่</option><option value="note">ขอปรับปรุง</option><option value="all">ทั้งปี</option></select></label>
    <span class="fa-grow"></span><button type="button" class="adm-btn" data-x="copy">คัดลอกรายการขอปรับปรุง</button><button type="button" class="adm-btn adm-btn--danger" data-x="kill"></button></div>
  <div id="faMissing"></div>
  <div class="fa-cols"><div class="fa-list" id="faList" role="listbox" aria-label="รายการวันสำคัญ"></div>
  <div class="fa-view"><div class="fa-bar"><select id="faSize" aria-label="ขนาดหน้าจอ"><option value="1360">คอมพิวเตอร์</option><option value="390">มือถือ</option></select>
    <select id="faLang" aria-label="ภาษา"><option value="th">ไทย</option><option value="en">English</option></select>
    <select id="faTheme" aria-label="ธีม"><option value="dark">ธีมมืด</option><option value="light">ธีมสว่าง</option></select>
    <select id="faClock" aria-label="เวลาจำลอง"><option value="20:00:00">เวลา 20:00</option><option value="09:00:00">เวลา 09:00</option><option value="23:59:40">23:59:40 (ข้ามปี)</option></select>
    <button type="button" class="adm-btn" data-x="replay">เล่นใหม่</button></div>
    <div class="fa-stage" id="faStage"><iframe id="faFrame" title="ตัวอย่างหน้าเว็บ" src="../?festive-preview=1"></iframe></div>
    <form class="fa-edit" id="faEdit"></form></div></div>`;
  const frame = $("#faFrame"), stage = $("#faStage");

  function list() {
    const all = yearList(year).concat(year === thisYear && filter === "next" ? yearList(year + 1) : []);
    const show = all.filter(o => { const [k] = status(o); return filter === "all" || (filter === "next" ? o.to >= today : filter === "note" ? notes[o.ev.id] : k === filter); });
    $("#faList").innerHTML = show.map(o => { const [k, l] = status(o), v = present(o, control[o.ev.id]?.override);
      return `<button type="button" role="option" class="fa-item" data-id="${o.ev.id}" data-y="${o.year}" aria-selected="${!!cur && cur.ev.id === o.ev.id && cur.year === o.year}"><span class="d">${range(o)}</span><b>${esc(v.th)}</b><span class="fa-badge is-${k}">${l}</span>${o.estimate ? '<span class="fa-badge is-wait">วันที่ประมาณการ</span>' : ""}${notes[o.ev.id] ? '<span class="fa-badge is-note">ขอปรับปรุง</span>' : ""}</button>`; }).join("") || '<p class="adm-muted">ไม่มีรายการ</p>';
    const off = control._all?.status === "suspended", k = main.querySelector('[data-x="kill"]');
    k.textContent = off ? "เปิดระบบเทศกาลอีกครั้ง" : "ปิดเทศกาลทั้งหมด";
    $("#faMissing").innerHTML = MOVING[year] || year < 2027 ? "" : `<p class="adm-warn">ยังไม่มีวันตามจันทรคติของปี ${year + 543} (ตรุษจีน วันพระใหญ่ ลอยกระทง ฯลฯ) วันเหล่านั้นจะไม่แสดง ต้องเพิ่มวันที่ใน assets/festive/calendar.js</p>`;
  }
  const FIELDS = [["th", "ชื่อวัน (ไทย)"], ["en", "ชื่อวัน (อังกฤษ)"], ["msgTh", "ข้อความ (ไทย)", 1], ["msgEn", "ข้อความ (อังกฤษ)", 1], ["photo", "รูปภาพ (ลิงก์ https หรือ assets/…)"]];
  const RF = [["head", "หัวเรื่อง"], ["occasion", "เนื่องใน"], ["name", "พระนาม"], ["lines", "ข้อความ (บรรทัดละข้อความ)", 1], ["close", "คำลงท้าย"], ["sign", "ลงชื่อ"]];
  function edit() {
    const f = $("#faEdit"); if (!cur) { f.innerHTML = '<p class="adm-muted">เลือกวันจากรายการเพื่อดูตัวอย่างและแก้ไข</p>'; return; }
    const royal = !!cur.ev.royal, v = present(cur, control[cur.ev.id]?.override), [k, l] = status(cur), sus = control[cur.ev.id]?.status === "suspended";
    const inp = (n, lab, val, big) => `<label${big ? ' class="wide"' : ""}>${lab}${big ? `<textarea name="${n}" rows="${n === "r_lines" ? 3 : 2}">${esc(val)}</textarea>` : `<input name="${n}" value="${esc(val)}">`}</label>`;
    f.innerHTML = `<div class="fa-head"><div><b>${esc(v.th)}</b> <span class="adm-muted">${range(cur)}</span> <span class="fa-badge is-${k}">${l}</span></div><div class="adm-actions">
      ${needsApproval(cur) && !isLive(cur, control) && !sus ? `<button type="button" class="adm-btn adm-btn--pri" data-x="approve">อนุมัติเผยแพร่ปี ${cur.year + 543}</button>` : ""}
      <button type="button" class="adm-btn ${sus ? "adm-btn--pri" : "adm-btn--danger"}" data-x="${sus ? "resume" : "suspend"}">${sus ? "ยกเลิกการระงับ" : "ระงับการเผยแพร่"}</button></div></div>
      ${royal ? '<p class="adm-warn">โปรดตรวจพระนาม คำราชาศัพท์ และคำถวายพระพรกับประกาศทางการของปีนั้นก่อนอนุมัติ · แก้ข้อความแล้วต้องอนุมัติใหม่ทุกครั้ง</p>' : ""}
      ${cur.estimate ? '<p class="adm-warn">วันที่นี้คำนวณล่วงหน้า โปรดเทียบกับปฏิทินทางการก่อนอนุมัติ</p>' : ""}
      <div class="fa-fields">${FIELDS.filter(x => !royal || !x[0].startsWith("msg")).map(([n, lab, big]) => inp(n, lab, v[n], big)).join("")}${royal ? RF.map(([n, lab, big]) => inp("r_" + n, lab, n === "lines" ? (v.royal.lines || []).join("\n") : v.royal[n], big)).join("") : ""}</div>
      <div class="adm-actions"><button type="submit" class="adm-btn adm-btn--pri">บันทึกข้อความ</button><button type="button" class="adm-btn" data-x="default">กลับไปใช้ข้อความเดิม</button></div>
      <label class="wide">สิ่งที่อยากให้ปรับปรุง (เห็นเฉพาะผู้ดูแล)<textarea name="note" rows="2">${esc(notes[cur.ev.id])}</textarea></label>
      <div class="adm-actions"><button type="button" class="adm-btn" data-x="note">บันทึกคำขอปรับปรุง</button><button type="button" class="adm-btn adm-btn--danger" data-x="notesus">บันทึกและระงับไว้ก่อน</button></div>`;
  }
  /** Only the fields that differ from the built-in text, so untouched fields keep varying year to year. */
  function draft() {
    const f = $("#faEdit"), base = present(cur, null), saved = control[cur.ev.id]?.override || {}, seen = present(cur, saved), out = {};
    FIELDS.forEach(([n]) => { if (!f.elements[n]) return; const v = f.elements[n].value.trim(); if (v === seen[n] && saved[n]) out[n] = saved[n]; else if (v && v !== base[n]) out[n] = v; });
    if (cur.ev.royal) { const r = {}; RF.forEach(([n]) => { let v = f.elements["r_" + n].value.trim(); if (n === "lines") v = v.split("\n").map(s => s.trim()).filter(Boolean); if (JSON.stringify(v) !== JSON.stringify(base.royal[n] ?? (n === "lines" ? [] : ""))) r[n] = v; }); if (Object.keys(r).length) out.royal = r; }
    return out;
  }
  const send = () => { if (cur && ready) frame.contentWindow.postMessage({ type: "festive-preview", id: cur.ev.id, year: cur.year, override: draft(), clock: $("#faClock").value, lang: $("#faLang").value, theme: $("#faTheme").value }, location.origin); };
  function size() { const w = +$("#faSize").value, box = stage.clientWidth, s = Math.min(1, box / w), h = w < 500 ? 780 : 800; frame.style.cssText = `width:${w}px;height:${h}px;transform:scale(${s});left:${(box - w * s) / 2}px`; stage.style.height = h * s + "px"; }
  async function save(id, patch, msg) {
    const old = control[id] || { id, status: "auto", approved_year: null, override: {} };
    const row = { id, status: old.status, approved_year: old.approved_year, override: old.override || {}, ...patch, updated_at: new Date().toISOString() };
    if (!ok(await retry(() => db.from("site_festive_control").upsert(row, { onConflict: "id" })), msg)) return false;
    control[id] = row; list(); edit(); return true;
  }
  async function saveNote() {
    const id = cur.ev.id, note = $("#faEdit").elements.note.value.trim();
    const r = note ? await retry(() => db.from("site_festive_review").upsert({ id, note, updated_at: new Date().toISOString() }, { onConflict: "id" })) : await retry(() => db.from("site_festive_review").delete().eq("id", id).select("id"), r => !r.error && !r.data?.length);
    if (!ok(r, note ? "บันทึกคำขอปรับปรุงแล้ว" : "ลบคำขอปรับปรุงแล้ว")) return false;
    if (note) notes[id] = note; else delete notes[id]; list(); return true;
  }
  function pick(id, y) { cur = occurrence(byId[id], +y); $("#faClock").value = id === "countdown" ? "23:59:40" : "20:00:00"; list(); edit(); send(); }

  main.onclick = async e => {
    const it = e.target.closest(".fa-item"); if (it) return pick(it.dataset.id, it.dataset.y);
    const b = e.target.closest("[data-x]"); if (!b) return; const x = b.dataset.x;
    if (x === "replay") return send();
    if (x === "kill") { const off = control._all?.status === "suspended"; if (off || confirm("ปิดเอฟเฟกต์และป๊อปอัปเทศกาลทั้งหมดบนเว็บ?")) await save("_all", { status: off ? "auto" : "suspended" }, off ? "เปิดระบบเทศกาลแล้ว" : "ปิดทั้งหมดแล้ว"); return; }
    if (x === "copy") {
      const t = Object.entries(notes).map(([id, n]) => `- ${byId[id]?.th || id} (${id}): ${n}`).join("\n"); if (!t) return toast("ยังไม่มีรายการขอปรับปรุง");
      try { await navigator.clipboard.writeText("รายการขอปรับปรุงเทศกาลบนเว็บ Port\n" + t); toast("คัดลอกแล้ว"); } catch { toast("คัดลอกไม่สำเร็จ", true); } return;
    }
    if (!cur) return; const id = cur.ev.id;
    if (x === "approve") {
      if (JSON.stringify(draft()) !== JSON.stringify(control[id]?.override || {})) return toast("มีข้อความที่ยังไม่ได้บันทึก กดบันทึกข้อความก่อนอนุมัติ", true);
      if (confirm(`อนุมัติเผยแพร่ “${present(cur, control[id]?.override).th}” ${range(cur)}?`)) await save(id, { approved_year: cur.year }, "อนุมัติแล้ว จะแสดงเมื่อถึงวัน");
    }
    if (x === "suspend") await save(id, { status: "suspended" }, "ระงับแล้ว");
    if (x === "resume") await save(id, { status: "auto" }, "ยกเลิกการระงับแล้ว");
    if (x === "default" && confirm("ลบข้อความที่แก้ไว้ทั้งหมดของวันนี้?")) { if (await save(id, { override: {}, ...(cur.ev.royal ? { approved_year: null } : {}) }, "กลับไปใช้ข้อความเดิมแล้ว")) send(); }
    if (x === "note") await saveNote();
    if (x === "notesus" && await saveNote()) await save(id, { status: "suspended" }, "บันทึกและระงับแล้ว");
  };
  let wait; $("#faEdit").addEventListener("input", e => { if (e.target.name === "note") return; clearTimeout(wait); wait = setTimeout(send, 600); });
  $("#faEdit").addEventListener("submit", async e => { e.preventDefault(); if (!cur) return; const o = draft(); if (o.photo && !/^(https:\/\/|assets\/)/.test(o.photo)) return toast("รูปภาพต้องเป็นลิงก์ https:// หรือ assets/…", true); if (await save(cur.ev.id, { override: o, ...(cur.ev.royal ? { approved_year: null } : {}) }, cur.ev.royal ? "บันทึกแล้ว กรุณาตรวจตัวอย่างและอนุมัติอีกครั้ง" : "บันทึกแล้ว")) send(); });
  $("#faYear").onchange = e => { year = +e.target.value; if (year !== thisYear && filter === "next") $("#faFilter").value = filter = "all"; list(); };
  $("#faFilter").onchange = e => { filter = e.target.value; list(); };
  $("#faSize").onchange = () => { size(); send(); };
  ["#faLang", "#faTheme", "#faClock"].forEach(s => { $(s).onchange = send; });
  const onMsg = e => { if (!frame.isConnected) return removeEventListener("message", onMsg); if (e.origin === location.origin && e.source === frame.contentWindow && e.data?.type === "festive-ready") { ready = true; send(); } };
  addEventListener("message", onMsg);
  const onSize = () => frame.isConnected ? size() : removeEventListener("resize", onSize); addEventListener("resize", onSize);
  size(); const first = yearList(year).concat(yearList(year + 1)).find(o => o.to >= today); pick(first.ev.id, first.year);
}
