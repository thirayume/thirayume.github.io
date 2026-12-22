/* THIRAYUME · "The Deep Dive" — scroll storytelling layer for the portfolio profile.
 *
 * The page reads as one continuous dive: surface (hero) → manifesto → three eras of the career → the detailed
 * sections → back to the surface at Contact. Everything here is built from the real CV data that the inline
 * script already loaded (DATA / lang / T / esc are globals from index.html) — no invented copy except the
 * short era headlines below, which summarise those same facts.
 *
 * Performance rules: one passive scroll listener → one rAF; layout is measured only on resize; per frame we
 * write a handful of CSS custom properties / transforms on small, isolated elements (never on <html>).
 * prefers-reduced-motion: no scrubbing, everything shown in its final state.
 */
(function () {
  "use strict";
  if (typeof DATA === "undefined") return;
  const D = document, root = D.documentElement;
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r) => (r || D).querySelector(s), $$ = (s, r) => [...(r || D).querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const curLang = () => (typeof lang !== "undefined" ? lang : root.lang || "en");

  /* ------------------------------------------------------------ copy (era headlines summarise the CV) */
  const S = {
    en: {
      "story.tag": "Diving in", "journey.eyebrow": "The journey", "journey.title": "Three depths of one career",
      "journey.sub": "Scroll down through twenty years — each layer built on the one above it.",
      now: "Present", k_edu: "Education", k_work: "Work", k_honor: "Honor", k_pub: "Publication",
      e1: "Foundations", e1l: "Computer science at Khon Kaen University, then straight into shipping .NET systems — and an MBA to understand the business behind the code.",
      e2: "Teaching & Building", e2l: "A decade in universities: teaching, leading special projects, judging national skill competitions and presenting health-ICT work in Japan — while engineering for a Swiss partner.",
      e3: "Research & AI", e3l: "A Ph.D. in Translational Medicine became national-scale AI healthcare platforms with NECTEC and the Ministry of Public Health — and peer-reviewed research in Scientific Reports.",
      evidence: "Evidence", depth: "Depth",
      ch: { hero: "Surface", story: "Diving in", services: "Hire me", projects: "Projects", journey: "Journey", about: "About", expertise: "Craft", work: "Work", research: "Research", hubs: "Hubs", team: "Team", contact: "Back to surface" },
    },
    th: {
      "story.tag": "ดำดิ่งสู่เรื่องราว", "journey.eyebrow": "เส้นทาง", "journey.title": "สามระดับความลึกของเส้นทางอาชีพ",
      "journey.sub": "เลื่อนลงผ่านเวลากว่ายี่สิบปี — แต่ละชั้นสร้างขึ้นบนชั้นก่อนหน้า",
      now: "ปัจจุบัน", k_edu: "การศึกษา", k_work: "การทำงาน", k_honor: "เกียรติประวัติ", k_pub: "ผลงานตีพิมพ์",
      e1: "รากฐาน", e1l: "เริ่มจากวิทยาการคอมพิวเตอร์ ม.ขอนแก่น สู่การพัฒนาระบบ .NET ใช้งานจริง — และเรียน MBA เพื่อเข้าใจธุรกิจเบื้องหลังโค้ด",
      e2: "ถ่ายทอดและสร้างสรรค์", e2l: "ทศวรรษในมหาวิทยาลัย: สอน นำโครงการพิเศษ เป็นกรรมการแข่งขันฝีมือแรงงานแห่งชาติ และนำเสนองาน ICT สุขภาพที่ญี่ปุ่น — ควบคู่กับงานวิศวกรรมให้พันธมิตรสวิส",
      e3: "งานวิจัยและ AI", e3l: "ปริญญาเอกเวชศาสตร์ปริวรรต ต่อยอดเป็นแพลตฟอร์ม AI สาธารณสุขระดับประเทศร่วมกับ NECTEC และกระทรวงสาธารณสุข — และผลงานวิจัยใน Scientific Reports",
      evidence: "หลักฐาน", depth: "ความลึก",
      ch: { hero: "ผิวน้ำ", story: "ดำดิ่ง", services: "ร่วมงาน", projects: "ผลงาน", journey: "เส้นทาง", about: "เกี่ยวกับ", expertise: "ความเชี่ยวชาญ", work: "การทำงาน", research: "งานวิจัย", hubs: "ฮับความรู้", team: "ทีมงาน", contact: "กลับสู่ผิวน้ำ" },
    },
  };
  const s = (k) => { const L = S[curLang()] || S.en; return L[k] != null ? L[k] : S.en[k]; };

  /* ------------------------------------------------------------ hand-drawn era emblems (pathLength=1 → scroll draws them) */
  const P = 'pathLength="1"';
  const ART = {
    // bedrock: sediment strata + a code bracket set into the rock
    1: `<svg viewBox="0 0 320 320" class="era-svg" aria-hidden="true">
      <defs><linearGradient id="ea1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8F2F5"/><stop offset="1" stop-color="#2E8F96"/></linearGradient></defs>
      <g fill="none" stroke="url(#ea1)" stroke-width="1.6" stroke-linecap="round">
        <path ${P} d="M24 196C70 184 110 204 160 192S250 180 296 194"/>
        <path ${P} d="M24 222C78 212 118 232 168 220S258 210 296 222"/>
        <path ${P} d="M24 248C66 240 124 258 172 246S262 238 296 250"/>
        <path ${P} d="M24 274C84 266 130 284 180 272S270 266 296 276"/>
        <path ${P} class="b" stroke-width="5" d="M128 96L94 130L128 164"/><path ${P} class="b" stroke-width="5" d="M192 96L226 130L192 164"/>
        <path ${P} class="b" stroke-width="5" d="M172 86L148 174"/>
        <circle ${P} cx="160" cy="130" r="92" stroke-opacity=".35" stroke-dasharray="2 7"/>
      </g></svg>`,
    // ripples: knowledge spreading outward from one drop, nodes = people reached
    2: `<svg viewBox="0 0 320 320" class="era-svg" aria-hidden="true">
      <defs><radialGradient id="ea2"><stop offset="0" stop-color="#E6FDFF"/><stop offset="1" stop-color="#85CED1"/></radialGradient></defs>
      <g fill="none" stroke="#85CED1" stroke-linecap="round">
        <ellipse ${P} cx="160" cy="200" rx="40" ry="12" stroke-width="2.4"/>
        <ellipse ${P} cx="160" cy="200" rx="84" ry="25" stroke-width="1.8" stroke-opacity=".8"/>
        <ellipse ${P} cx="160" cy="200" rx="128" ry="38" stroke-width="1.3" stroke-opacity=".55"/>
        <ellipse ${P} cx="160" cy="200" rx="150" ry="46" stroke-width="1" stroke-opacity=".3" stroke-dasharray="2 8"/>
        <path ${P} class="b" stroke="url(#ea2)" stroke-width="4" d="M160 70C160 70 186 104 186 124A26 26 0 0 1 134 124C134 104 160 70 160 70Z"/>
        <path ${P} stroke-width="1.6" stroke-dasharray="3 6" d="M160 152V188"/>
      </g>
      <g fill="#B8F2F5"><circle cx="76" cy="200" r="4"/><circle cx="244" cy="200" r="4"/><circle cx="160" cy="225" r="3.5"/><circle cx="160" cy="175" r="3"/>
        <circle cx="40" cy="206" r="3"/><circle cx="282" cy="192" r="3"/><circle cx="112" cy="236" r="3"/><circle cx="214" cy="164" r="3"/></g></svg>`,
    // deep research: a neural net inside a drop, scanning an egg-shaped cell (AI parasite-egg detection)
    3: `<svg viewBox="0 0 320 320" class="era-svg" aria-hidden="true">
      <defs><linearGradient id="ea3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6FDFF"/><stop offset="1" stop-color="#5FB8BD"/></linearGradient></defs>
      <g fill="none" stroke="url(#ea3)" stroke-linecap="round" stroke-linejoin="round">
        <path ${P} stroke-width="2.4" d="M160 34C160 34 252 116 252 186A92 92 0 0 1 68 186C68 116 160 34 160 34Z"/>
        <path ${P} stroke-width="1.1" stroke-opacity=".6" d="M112 150L160 130M112 150L160 180M112 150L160 230M112 200L160 130M112 200L160 180M112 200L160 230M160 130L208 166M160 180L208 166M160 230L208 166M160 130L208 214M160 180L208 214M160 230L208 214"/>
        <ellipse ${P} class="b" cx="160" cy="180" rx="15" ry="21" stroke-width="3" transform="rotate(-24 160 180)"/>
        <rect ${P} x="134" y="150" width="52" height="60" rx="6" stroke-width="1.4" stroke-dasharray="6 5"/>
      </g>
      <g fill="#B8F2F5"><circle cx="112" cy="150" r="5"/><circle cx="112" cy="200" r="5"/><circle cx="160" cy="130" r="5"/><circle cx="160" cy="230" r="5"/><circle cx="208" cy="166" r="5"/><circle cx="208" cy="214" r="5"/></g></svg>`,
  };
  // real images from the gallery that back each era
  const EVIDENCE = {
    1: ["assets/gallery/cert/cert-14.jpg", "assets/gallery/cert/cert-15.jpg"],
    2: ["assets/gallery/cert/cert-82.jpg", "assets/gallery/cert/cert-48.jpg"],
    3: ["assets/gallery/port-08.jpg", "assets/gallery/port-16.jpg"],
  };
  const ERAS = [
    { n: 1, from: 0, to: 2009, yrs: "2004 — 2009" },
    { n: 2, from: 2010, to: 2017, yrs: "2010 — 2017" },
    { n: 3, from: 2018, to: 9999, yrs: () => "2018 — " + s("now") },
  ];

  /* ------------------------------------------------------------ build */
  const L = (k) => (DATA[k] && DATA[k][curLang()]) || [];
  const yearOf = (x) => { const m = String(x || "").match(/(19|20)\d{2}/); return m ? +m[0] : 0; };
  const nowify = (x) => String(x || "").replace(/Present/g, s("now"));
  function moments() {
    const out = [];
    L("education").forEach(([h, o, w]) => out.push({ y: yearOf(w), w: nowify(w), k: "edu", h, o }));
    L("timeline").forEach(([w, h, o]) => out.push({ y: yearOf(w), w: nowify(w), k: "work", h, o }));
    L("honors").forEach(([w, kind, h, o]) => out.push({ y: yearOf(w), w, k: "honor", h, o }));
    const f = DATA.featured_pub;
    if (f && f[1]) {
      const m = f[1].match(/\(\d{4}\)\.\s*(.+?)\.\s*Scientific Reports/);
      out.push({ y: yearOf(f[2]), w: f[2], k: "pub", h: m ? m[1] : f[1], o: "Scientific Reports · Nature portfolio", url: f[3] });
    }
    return out.sort((a, b) => a.y - b.y);
  }
  function galIndex(file) { return (DATA.gallery || []).findIndex((g) => g.file === file); }
  function galCap(i) { const g = (DATA.gallery || [])[i]; return g ? ((g.title && g.title[curLang()]) || "").split("\n")[0] : ""; }

  function buildEras() {
    const host = $("#eras"); if (!host) return;
    const all = moments();
    host.innerHTML = ERAS.map((E) => {
      const items = all.filter((m) => m.y >= E.from && m.y <= E.to);
      const yrs = typeof E.yrs === "function" ? E.yrs() : E.yrs;
      const ev = EVIDENCE[E.n].map((f, j) => {
        const gi = galIndex(f), cap = galCap(gi), g = (DATA.gallery || [])[gi];
        return g ? `<button class="era__ev ev${j}" type="button" data-gi="${gi}" title="${esc(cap)}"><img src="${esc(g.thumb || g.file)}" alt="${esc(cap)}" loading="lazy" decoding="async"><span>${esc(cap)}</span></button>` : "";
      }).join("");
      return `<article class="era" data-era="${E.n}" data-scene="pass">
        <div class="era__pin"><div class="era__panel">
          <div class="era__num" aria-hidden="true">0${E.n}</div>
          <div class="era__yrs">${esc(yrs)}</div>
          <h3 class="era__name">${esc(s("e" + E.n))}</h3>
          <p class="era__lead">${esc(s("e" + E.n + "l"))}</p>
          <div class="era__art">${ART[E.n]}${ev}</div>
        </div></div>
        <ol class="era__list">${items.map((m) => `<li class="moment" data-k="${m.k}">
            <span class="moment__y">${esc(m.w)}</span>
            <div class="moment__b"><span class="moment__k">${esc(s("k_" + m.k))}</span><b>${m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.h)}</a>` : esc(m.h)}</b>${m.o ? `<span class="moment__o">${esc(m.o)}</span>` : ""}</div>
          </li>`).join("")}</ol>
      </article>`;
    }).join("");
    $$(".era__ev", host).forEach((b) => b.addEventListener("click", () => typeof openLight === "function" && openLight(+b.dataset.gi)));
    watchMoments();
  }

  // the manifesto: real "about" paragraph, split into words (Thai via Intl.Segmenter) that light up with scroll
  let wordCount = 0;
  function buildStory() {
    const p = $("#story-text"); if (!p) return;
    const txt = (typeof T === "function" ? T("about.p1") : "") || "";
    let parts;
    if (window.Intl && Intl.Segmenter) {
      const seg = new Intl.Segmenter(curLang() === "th" ? "th" : "en", { granularity: "word" });
      parts = []; let buf = "";
      for (const x of seg.segment(txt)) { buf += x.segment; if (x.isWordLike) { parts.push(buf); buf = ""; } }
      if (buf) parts.length ? (parts[parts.length - 1] += buf) : parts.push(buf);
    } else parts = txt.split(/(?<=\s)/);
    wordCount = parts.length;
    const hi = /(AI|Ph\.D\.|MBA|\b\d{2}\+?(?=\s|$)|national-scale|ปริญญาเอก|ระดับประเทศ|Full-Stack)/;
    p.innerHTML = parts.map((w, i) => `<span class="w${hi.test(w) ? " hi" : ""}" style="--i:${i}">${esc(w)}</span>`).join("");
    $("#story-tag").textContent = s("story.tag");
    p.parentElement.style.setProperty("--n", wordCount);
  }

  function buildRibbon() {
    const r = $("#ribbon"); if (!r) return;
    const words = L("expertise").map((e) => e[1]).concat((DATA.rotor && DATA.rotor[curLang()]) || []);
    const drop = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6C32 6 52 24 54 38A22 22 0 0 1 10 38C12 24 32 6 32 6Z"/></svg>';
    const row = words.map((w) => `<span>${esc(w)}</span>${drop}`).join("");
    r.innerHTML = `<div class="ribbon__row"><div class="ribbon__track">${row}${row}${row}</div></div><div class="ribbon__row ribbon__row--b"><div class="ribbon__track">${row}${row}${row}</div></div>`;
  }

  // big outlined words behind section heads (madetodisrupt-style), parallax with scroll
  const BIG = { services: "HIRE", projects: "BUILD", expertise: "CRAFT", work: "WORK", research: "RESEARCH", hubs: "HUBS", team: "PEOPLE" };
  function buildBigWords() {
    for (const id in BIG) {
      const h = $(`#${id} .sec-head`); if (!h || $(".bigword", h)) continue;
      h.insertAdjacentHTML("afterbegin", `<span class="bigword" aria-hidden="true">${BIG[id]}</span>`);
      h.dataset.scene = "pass"; h.closest("section").classList.add("has-big");
    }
  }

  function buildText() {
    $$("[data-st]").forEach((n) => { n.textContent = s(n.dataset.st); });
  }

  /* ------------------------------------------------------------ count-up stats (LED-style) */
  const counted = new WeakSet();
  function countUp() {
    $$("#stats-row .n, #bento-certn").forEach((n) => {
      const m = n.textContent.trim().match(/^(\d+)(.*)$/); if (!m) return;
      const to = +m[1], suf = m[2];
      if (RM || counted.has(n)) return;
      n.textContent = "0" + suf;
      const io = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return; io.disconnect(); counted.add(n);
        const t0 = performance.now(), dur = 1400 + Math.min(to, 300) * 2;
        (function step(t) {
          const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 4);
          n.textContent = Math.round(to * e) + suf;
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      }, { threshold: .6 });
      io.observe(n);
    });
  }

  /* ------------------------------------------------------------ active moment highlight */
  let momentIO;
  function watchMoments() {
    momentIO && momentIO.disconnect();
    momentIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-on", e.isIntersecting)), { rootMargin: "-42% 0px -42% 0px" });
    $$(".moment").forEach((m) => momentIO.observe(m));
  }

  /* ------------------------------------------------------------ HUD: depth gauge + "now diving" pill + deepening water */
  const CH = ["hero", "story", "services", "projects", "journey", "about", "expertise", "work", "research", "hubs", "team", "contact"];
  D.body.insertAdjacentHTML("beforeend",
    `<div class="aq-deep" id="aq-deep" aria-hidden="true"></div>
     <div class="dive-hud" id="dive-hud" aria-hidden="true"><span class="dive-lab"></span><div class="dive-gauge"><i class="dive-dot"><span class="dive-m">0 m</span></i></div></div>
     <div class="dive-pill" id="dive-pill" aria-hidden="true"><span class="dot"></span><span class="n">00</span><span class="t"></span></div>`);
  const deep = $("#aq-deep"), hud = $("#dive-hud"), pill = $("#dive-pill"), dot = $(".dive-dot", hud), meter = $(".dive-m", hud);
  const MAX_DEPTH = 200; // metres at the deepest point of the page (purely a visual metaphor)

  /* ------------------------------------------------------------ scroll engine */
  let scenes = [], chapters = [], vh = innerHeight, docH = 1, ribbonEl = null, ribbonTop = 0, ribbonH = 0, storyEl = null, storyStick = null, storyTop = 0, storyLen = 1, lastLit = "";
  function measure() {
    vh = innerHeight; const sy = scrollY;
    docH = Math.max(1, D.documentElement.scrollHeight - vh);
    scenes = $$("[data-scene]").map((el) => { const r = el.getBoundingClientRect(); return { el, top: r.top + sy, h: r.height, pin: el.dataset.scene === "pin", last: "" }; });
    chapters = CH.map((id) => { const el = D.getElementById(id); return el ? { id, top: el.getBoundingClientRect().top + sy } : null; }).filter(Boolean);
    ribbonEl = $("#ribbon"); if (ribbonEl) { const r = ribbonEl.getBoundingClientRect(); ribbonTop = r.top + sy; ribbonH = r.height; }
    storyEl = $("#story"); storyStick = storyEl && $(".story__stick", storyEl);
    if (storyEl) { const r = storyEl.getBoundingClientRect(); storyTop = r.top + sy; storyLen = Math.max(1, r.height - vh * 1.15); }
    tick(true);
  }
  let queued = false, lastCh = "", lastPillN = "";
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tick(false); }); } }
  function tick(force) {
    const sy = scrollY;
    if (!RM) for (const sc of scenes) {
      let p;
      if (sc.pin) p = (sy - sc.top) / Math.max(1, sc.h - vh);                 // 0→1 while pinned
      else p = (sy + vh - sc.top) / (sc.h + vh);                               // 0→1 while passing through
      if (p < -.2 || p > 1.2) { if (sc.last !== "out") { sc.last = "out"; sc.el.style.setProperty("--p", p < 0 ? 0 : 1); } continue; }
      const v = clamp(p, 0, 1).toFixed(3);
      if (v !== sc.last) { sc.last = v; sc.el.style.setProperty("--p", v); }
    }
    // manifesto words: one variable on the sticky wrapper
    if (storyStick && !RM) {
      const p = clamp((sy - storyTop) / storyLen, 0, 1);
      const lit = (p * (wordCount + 6) - 3).toFixed(1);
      if (lit !== lastLit) { lastLit = lit; storyStick.style.setProperty("--lit", lit); }
    }
    // ribbon rows slide in opposite directions while in view
    if (ribbonEl && !RM && sy + vh > ribbonTop - 200 && sy < ribbonTop + ribbonH + 200) {
      const x = (sy + vh - ribbonTop) * .35;
      ribbonEl.firstChild.firstChild.style.transform = `translate3d(${-x % 2400}px,0,0)`;
      ribbonEl.lastChild.firstChild.style.transform = `translate3d(${(x % 2400) - 2400}px,0,0)`;
    }
    // depth: dive down, come back up for Contact
    const g = clamp(sy / docH, 0, 1);
    const depth = Math.sin(Math.PI * Math.min(1, g / .94));
    deep.style.opacity = (depth * (RM ? .5 : 1)).toFixed(3);
    const showHud = sy > vh * .55;
    hud.classList.toggle("on", showHud); pill.classList.toggle("on", showHud && sy < docH - 40);
    dot.style.transform = `translate3d(0,${(g * 100).toFixed(2)}cqh,0)`;
    const m = Math.round(depth * MAX_DEPTH);
    meter.textContent = m + " m";
    let ci = 0; for (let i = 0; i < chapters.length; i++) if (sy + vh * .45 >= chapters[i].top) ci = i;
    const ch = chapters[ci];
    if (ch && (ch.id !== lastCh || force)) {
      lastCh = ch.id;
      const n = String(Math.max(0, ci - 1)).padStart(2, "0");
      $(".n", pill).textContent = n; $(".t", pill).textContent = (s("ch") || {})[ch.id] || ch.id;
      if (!force && lastPillN !== n) { pill.classList.remove("blip"); void pill.offsetWidth; pill.classList.add("blip"); }
      lastPillN = n;
    }
  }

  /* ------------------------------------------------------------ boot + language changes */
  function build() {
    buildText(); buildStory(); buildEras(); buildRibbon(); buildBigWords(); countUp();
    $(".dive-lab", hud).textContent = s("depth");
    requestAnimationFrame(measure);
  }
  root.classList.add("story-on");
  if (RM) root.classList.add("story-rm");
  build();
  D.addEventListener("pf:render", build);
  addEventListener("scroll", onScroll, { passive: true });
  let rt = 0; const remeasure = () => { clearTimeout(rt); rt = setTimeout(measure, 150); };
  addEventListener("resize", remeasure);
  if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe($("main"));
  addEventListener("load", measure, { once: true });
  D.fonts && D.fonts.ready.then(measure);
})();
