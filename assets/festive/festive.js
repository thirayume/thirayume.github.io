/* THIRAYUME festive engine — shows today's festival on the portfolio.
   Clock: always Bangkok (UTC+7); a badly wrong device clock is corrected from the server's Date header.
   Control: visitors read site_festive_control (status, approval, text overrides) from Neon with an anonymous token, so
   suspending a day in the admin hub reaches open pages within a minute and new visits at once. If Neon is unreachable the
   last known control is used; with none, playful days show and royal days stay hidden.
   Preview: only inside a same-origin frame (the admin hub), driven by postMessage. */
import { bkk, at, plan, present, occurrence, onDate, byId } from "./calendar.js";
import { svg, SPRITES, DEFS, wearSvg, WEAR_IMG, cardArt, boyArt, DRAGON } from "./art.js";

// Public endpoints, same as assets/aqua/thy-neon.js (no credentials).
const HOST = "ep-muddy-surf-biv000oj", REGION = "c-5.ap-southeast-1.aws.neon.tech/neondb";
const REST = `https://${HOST}.apirest.${REGION}/rest/v1`, AUTH = `https://${HOST}.neonauth.${REGION}/auth`;

const root = document.documentElement, $ = s => document.querySelector(s);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SMALL = matchMedia("(max-width: 820px)");
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const esc = v => String(v ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const el = (cls, html = "", tag = "div") => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0];
const TH = () => root.lang === "th";

let framed = false;
try { framed = new URLSearchParams(location.search).has("festive-preview") && parent !== window && parent.location.origin === location.origin; } catch { /* cross-origin frame: no preview */ }

/* ---------- clock ---------- */
let skew = 0;
const now = () => Date.now() + skew;
async function syncClock() {
  try {
    const r = await fetch(location.pathname, { method: "HEAD", cache: "no-store" }), d = Date.parse(r.headers.get("date"));
    if (d && Math.abs(d - Date.now()) > 9e4) skew = d - Date.now();
  } catch { /* keep the device clock */ }
}

/* ---------- control ---------- */
let control = {};
const timeout = ms => AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
let anon = null;
async function loadControl() {
  try {
    if (!anon || anon.expires_at * 1000 < Date.now() + 6e4) anon = await (await fetch(AUTH + "/token/anonymous", { signal: timeout(5000), credentials: "omit" })).json();
    const r = await fetch(REST + "/site_festive_control?select=id,status,approved_year,override", { signal: timeout(5000), cache: "no-store", headers: { Authorization: "Bearer " + anon.token } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    control = Object.fromEntries((await r.json()).map(x => [x.id, x]));
    store.set("fx-control", JSON.stringify(control));
  } catch (err) {
    console.info("[festive] control unavailable, using last known", err && err.message);
    if (!Object.keys(control).length) try { control = JSON.parse(store.get("fx-control")) || {}; } catch { control = {}; }
  }
}

/* ---------- canvases ---------- */
let stage = null;                       // everything belonging to the day on screen
const images = {};
const image = n => images[n] || (images[n] = Object.assign(new Image(), { src: "data:image/svg+xml;utf8," + encodeURIComponent(svg(n, 'width="128" height="128"')) }));
function canvas(cls) {
  const c = el(cls, "", "canvas"), g = c.getContext("2d");
  c.setAttribute("aria-hidden", "true"); document.body.append(c);
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 1.5); c.width = innerWidth * d; c.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener("resize", fit);
  return { c, g, off() { removeEventListener("resize", fit); c.remove(); } };
}
function particles(ev, view) {
  const small = SMALL.matches, count = ev.calm ? (small ? 9 : 20) : (small ? 14 : 30), rise = ev.mv === "rise";
  const mk = first => {
    const n = any(view.rain), glow = n === "glow", s = (glow ? rnd(40, 90) : rnd(16, 34)) * (small ? .8 : 1);
    return { n, s, x: rnd(0, innerWidth), y: first ? rnd(0, innerHeight) : rise ? innerHeight + s : -s, a: rnd(0, 6.3), va: ["skylantern", "ghost", "dove", "bird", "balloon", "candle", "mosquito", "bat", "cloud"].includes(n) ? 0 : rnd(-.6, .6), v: rnd(14, 38) * (ev.mv === "fall" ? 1.5 : 1), w: rnd(8, 34), p: rnd(0, 6.3), o: glow ? rnd(.35, .8) : rnd(.55, .95) };
  };
  const bits = REDUCED ? [] : Array.from({ length: count }, () => mk(true));
  const snow = ev.snow && !REDUCED ? Array.from({ length: small ? 55 : 130 }, () => ({ x: rnd(0, innerWidth), y: rnd(0, innerHeight), r: rnd(1, 3.6), p: rnd(0, 6.3) })) : [];
  const pops = [];
  return {
    pops,
    burst(x, y, k = 12, big = 1) {
      if (REDUCED) return;
      for (let i = 0; i < k && pops.length < 160; i++) { const a = rnd(0, 6.3), v = rnd(90, 330) * big; pops.push({ n: any(ev.burst || view.rain), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, s: rnd(14, 32) * big, a: rnd(0, 6), va: rnd(-4, 4), t: 0, life: rnd(.9, 1.7) }); }
    },
    shoo() { bits.forEach(b => { b.flee = 1.4; b.fx = (b.x > innerWidth / 2 ? 1 : -1) * rnd(300, 700); }); },
    draw(g, dt, t) {
      g.clearRect(0, 0, innerWidth, innerHeight);
      const light = root.dataset.theme === "light";
      if (snow.length) {
        g.fillStyle = light ? "#8fc3dc" : "#fff";
        for (const f of snow) {
          f.y += (16 + f.r * 17) * dt; f.x += Math.sin(t * .6 + f.p) * f.r * 6 * dt;
          if (f.y > innerHeight + 5) { f.y = -5; f.x = rnd(0, innerWidth); }
          g.globalAlpha = .35 + f.r * .14; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill();
        }
      }
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i], sway = Math.sin(t * .8 + b.p) * b.w;
        if (b.flee > 0) { b.flee -= dt; b.x += b.fx * dt; }
        if (ev.mv === "drift") { b.x += b.v * dt; b.y += Math.sin(t + b.p) * 12 * dt; if (b.x > innerWidth + b.s) { b.x = -b.s; b.y = rnd(0, innerHeight); } }
        else { b.y += (rise ? -1 : 1) * b.v * (ev.mv === "sway" ? .75 : 1) * dt; b.a += b.va * dt; if (rise ? b.y < -b.s : b.y > innerHeight + b.s) bits[i] = mk(false); }
        g.globalAlpha = b.o; sprite(g, b.n, b.x + sway, b.y, b.s, b.va ? b.a : Math.sin(t + b.p) * .12);
      }
      for (let i = pops.length; i--;) {
        const p = pops[i]; p.t += dt; if (p.t > p.life) { pops.splice(i, 1); continue; }
        p.vy += 420 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
        g.globalAlpha = Math.min(1, (p.life - p.t) * 2.5); sprite(g, p.n, p.x, p.y, p.s, p.a);
      }
      g.globalAlpha = 1;
    },
  };
}
function sprite(g, n, x, y, s, a) { const im = image(n); if (!im.complete || !im.naturalWidth) return; g.save(); g.translate(x, y); g.rotate(a); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); }

function fireworks() {
  const shells = [], sparks = [], HUES = [[45, 95], [350, 85], [200, 90], [150, 70], [280, 75], [25, 95]];
  const boom = (x, y, big) => {
    const [h, s] = any(HUES), n = (SMALL.matches ? 46 : 92) * big, ring = Math.random() < .35, h2 = Math.random() < .4 ? any(HUES)[0] : h;
    for (let i = 0; i < n && sparks.length < 1400; i++) { const a = i / n * 6.283, v = (ring ? 270 : rnd(60, 330)) * Math.sqrt(big); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: i % 2 ? h : h2, s, t: 0, life: rnd(1.3, 2.6) }); }
  };
  return {
    launch(x = rnd(.12, .88) * innerWidth, big = rnd(.7, 1.3)) { if (!REDUCED && shells.length < 9) shells.push({ x, y: innerHeight, ty: rnd(.1, .42) * innerHeight, big }); },
    draw(g, dt) {
      g.clearRect(0, 0, innerWidth, innerHeight);
      const light = root.dataset.theme === "light" ? 44 : 66; g.lineCap = "round"; g.globalCompositeOperation = light > 50 ? "lighter" : "source-over";
      for (let i = shells.length; i--;) { const r = shells[i]; r.y -= innerHeight * .85 * dt; g.strokeStyle = `hsla(45,95%,${light + 8}%,.8)`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x, r.y + 26); g.stroke(); if (r.y <= r.ty) { boom(r.x, r.y, r.big); shells.splice(i, 1); } }
      for (let i = sparks.length; i--;) {
        const p = sparks[i]; p.t += dt; if (p.t > p.life) { sparks.splice(i, 1); continue; }
        p.vx *= 1 - 1.1 * dt; p.vy = p.vy * (1 - 1.1 * dt) + 46 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const o = 1 - p.t / p.life; g.strokeStyle = `hsla(${p.h},${p.s}%,${light + o * 14}%,${o})`; g.lineWidth = 1.2 + 2.8 * o; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .09, p.y - p.vy * .09); g.stroke();
      }
    },
  };
}

/* ---------- decorations ---------- */
const mini = (n, x, y, s, extra = "") => `<g transform="translate(${x} ${y}) scale(${s})"><g ${extra}>${SPRITES[n]}</g></g>`;
function swagSvg(kind, pal) {
  const w = 240, sag = x => 12 + 62 * (1 - Math.pow(2 * (x / w) - 1, 2)), xs = [20, 60, 100, 140, 180, 220];
  const cord = `<path d="M0 12Q120 136 240 12" fill="none" stroke="${kind === "lights" ? "#2b5a48" : "rgba(160,130,80,.75)"}" stroke-width="3"/>`;
  const COL = ["#ff5a5a", "#ffd04a", "#4fd08a", "#58b8ff", "#ff8ad0", "#ffb04a"];
  const items = {
    lights: () => xs.map((x, i) => `<g class="fx-bulb" style="--i:${i};color:${COL[i]}"><circle cx="${x}" cy="${sag(x) + 12}" r="15" fill="currentColor" opacity=".25"/><path d="M${x - 5} ${sag(x)}h10l1 7c4 5 2 15-6 17-8-2-10-12-6-17Z" fill="currentColor"/><rect x="${x - 4}" y="${sag(x) - 3}" width="8" height="6" rx="1.5" fill="#2b5a48"/></g>`).join(""),
    bunting: () => xs.map((x, i) => `<path d="M${x - 17} ${sag(x - 17)}L${x + 17} ${sag(x + 17)} ${x} ${sag(x) + 34}Z" fill="${i % 3 === 0 ? pal[0] : i % 3 === 1 ? pal[1] : "#fff"}" opacity=".95"/>`).join(""),
    lanterns: () => [40, 120, 200].map(x => mini("lantern", x - 27, sag(x) - 4, .54)).join(""), hearts: () => xs.map((x, i) => mini(i % 2 ? "heart2" : "heart", x - 13, sag(x) - 4, .26)).join(""),
    jay: () => [30, 90, 150, 210].map(x => mini("jay", x - 18, sag(x) - 3, .4)).join(""), bats: () => [40, 120, 200].map(x => mini("bat", x - 24, sag(x) - 8, .48)).join(""),
  };
  return `<svg width="100%" height="140" xmlns="http://www.w3.org/2000/svg">${DEFS}<defs><pattern id="fxswag" width="${w}" height="140" patternUnits="userSpaceOnUse">${cord}${items[kind]()}</pattern></defs><rect width="100%" height="140" fill="url(#fxswag)"/></svg>`;
}
const flyer = { sleigh: () => svg("sleigh"), jet: () => svg("jet") + '<i class="trail"></i>', rocket: () => svg("rocket"), dragon: () => DRAGON, splash: () => "" };
const WISHES = [["ขอให้คุณได้หัวเราะดัง ๆ ทุกวัน", "May you laugh out loud every day"], ["ขอให้งานที่ตั้งใจสำเร็จเร็วกว่ากำหนด", "May your best work ship early"], ["ขอให้สุขภาพแข็งแรงทั้งบ้าน", "Good health to everyone at home"], ["ขอให้ได้พักเต็มอิ่มสักวัน", "One full day of real rest"], ["ขอให้เจอคนดี ๆ เพิ่มอีกหลายคน", "Many more good people ahead"], ["ขอให้โค้ดรันผ่านตั้งแต่ครั้งแรก", "May it compile on the first try"]];

function clearStage() { if (stage) { stage.stop(); stage = null; } }
/** view: {main, royal, also} from calendar.plan(); ov(id) → override */
function show(p, ov) {
  clearStage();
  const parts = [], offs = []; let dead = false, raf = 0;
  const add = (node, where = document.body) => { where.append(node); parts.push(node); return node; };
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };
  stage = { stop() { dead = true; cancelAnimationFrame(raf); offs.forEach(f => f()); parts.forEach(n => n.remove()); delete root.dataset.festive; ["--fx1", "--fx2", "--fxt"].forEach(k => root.style.removeProperty(k)); }, relabel() {} };
  if (p.royal) royalPopup(present(p.royal, ov(p.royal.ev.id)), add, on);
  if (!p.main) return;

  const ev = p.main.ev, v = present(p.main, ov(ev.id)), today = v.from + ":" + bkk(now()).date, off = !framed && store.get("fx-off") === today;
  root.dataset.festive = ev.id; root.style.setProperty("--fx1", v.pal[0]); root.style.setProperty("--fx2", v.pal[1]); root.style.setProperty("--fxt", ev.tint || (ev.calm ? .6 : 1));
  const deco = [], deck = (n, w) => { deco.push(add(n, w)); return n; };
  deck(el("fx-tint")).setAttribute("aria-hidden", "true");
  const hero = $("#hero"), portrait = $("#portrait");
  if (ev.swag && hero) { const g = deck(el("fx-swag", swagSvg(ev.swag, v.pal)), hero); g.setAttribute("aria-hidden", "true"); hero.prepend(g); }   // first child: the page styles .hero > .aq-wrap:last-child
  if (ev.wear && portrait) {
    const w = deck(el("fx-wear" + (ev.swap ? " is-swap" : "")), portrait); w.setAttribute("aria-hidden", "true");
    w.innerHTML = ev.wear.map(t => WEAR_IMG[t] ? `<img src="${new URL(WEAR_IMG[t], import.meta.url)}" alt="">` : `<svg class="w-${esc(t.split(":")[0])}" viewBox="0 0 900 1304" xmlns="http://www.w3.org/2000/svg">${DEFS}${wearSvg(t)}</svg>`).join("");
  }
  if (v.photo && /^(https:\/\/|assets\/|\.?\/?assets\/)/.test(v.photo) && hero) { const f = deck(el("fx-photo", '<img alt=""><span></span>'), $("#portrait") || hero); f.firstChild.src = v.photo; f.lastChild.textContent = v.th; }

  /* canvases + loop */
  const front = canvas("fx-front"), fx = particles(ev, v), back = ev.fireworks ? canvas("fx-back") : null, fw = back && fireworks();
  parts.push(front.c); offs.push(front.off); deco.push(front.c); if (back) { parts.push(back.c); offs.push(back.off); deco.push(back.c); }
  let last = performance.now(), nextBoom = 0, hidden = off, grand = 0;
  const firing = () => { if (!fw) return 0; const c = bkk(now()); if (grand > now()) return .16; if (ev.fireworks === "evening") return c.h >= 23 && c.m >= 50 ? .4 : c.h >= 18 ? 1.3 : 0; if (ev.fireworks === "all") return c.h < 1 ? .35 : 1.4; return 4; };
  const loop = t => {
    if (dead) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (t - last) / 1000); if (document.hidden || hidden) { last = t; return; } last = t;
    fx.draw(front.g, dt, t / 1000);
    if (fw) { const gap = firing(); if (gap && t > nextBoom) { fw.launch(); nextBoom = t + rnd(.5, 1.5) * gap * 1000; } fw.draw(back.g, dt); }
  };
  if (!REDUCED) raf = requestAnimationFrame(loop);
  if (ev.id === "newyear") { const c = bkk(now()); if (c.h === 0 && c.m < 3) grand = now() + 25000; }

  /* gifts sitting on the hero cards */
  const toast = m => { const t = add(el("fx-toast")); t.textContent = m; setTimeout(() => t.remove(), 4200); };
  const wish = () => { const w = any(WISHES); toast("🎁 " + w[TH() ? 0 : 1]); };
  if (ev.pile && $("#bento")) {
    const pile = deck(el("fx-pile", ["gift", "gift2", "gift3", "gift2", "gift", "gift3"].map((g, i) => `<button type="button" class="g${i}" aria-label="${TH() ? "เปิดของขวัญ" : "Open a gift"}">${svg(g)}</button>`).join("")), $("#bento"));
    pile.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || b.classList.contains("is-open")) return; e.preventDefault(); const r = b.getBoundingClientRect(); b.classList.add("is-open"); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 18); wish(); setTimeout(() => b.classList.remove("is-open"), 2600); });
  }
  /* river for Loy Krathong */
  let river = null;
  if (ev.river) { river = deck(el("fx-river", '<svg viewBox="0 0 1200 90" preserveAspectRatio="none"><path d="M0 34Q75 14 150 34T300 34 450 34 600 34 750 34 900 34 1050 34 1200 34V90H0Z"/><path d="M0 52Q75 36 150 52T300 52 450 52 600 52 750 52 900 52 1050 52 1200 52V90H0Z"/></svg>')); river.setAttribute("aria-hidden", "true"); }
  const float = (delay = 0) => { if (!river || river.childElementCount > 14) return; const k = el("fx-kra", svg("krathong")); k.style.cssText = `animation-duration:${rnd(26, 44)}s;animation-delay:${delay}s;--s:${rnd(.7, 1.1)}`; k.onanimationend = () => { k.remove(); if (!dead) float(); }; river.append(k); };
  if (river) [0, -9, -18, -26].forEach(float);
  /* passers-by */
  const fly = kind => { if (REDUCED || hidden || document.hidden || !flyer[kind]) return; if (kind === "splash") { for (let i = 0; i < 4; i++) setTimeout(() => !dead && fx.burst(rnd(.05, .95) * innerWidth, rnd(.2, .8) * innerHeight, 12), i * 180); return; } const f = add(el("fx-fly is-" + kind, flyer[kind]())); f.style.setProperty("--y", rnd(12, 34) + "vh"); f.setAttribute("aria-hidden", "true"); f.onanimationend = e => { if (e.target === f) f.remove(); }; setTimeout(() => f.remove(), 16000); };
  if (ev.fly && !REDUCED) { const kinds = [ev.fly, ev.fly2].filter(Boolean); let k = 0; const go = () => fly(kinds[k++ % kinds.length]), a = setTimeout(go, 2500), b = setInterval(go, 24000); offs.push(() => { clearTimeout(a); clearInterval(b); }); }

  /* greeting card */
  const card = add(el("fx-card", "", "aside"));
  let open = !off && !(SMALL.matches || p.royal);
  const count = () => { if (!ev.count) return ""; const left = Math.max(0, at(`${p.main.year + 1}-01-01`) - now()), s = Math.floor(left / 1000), z = n => String(n).padStart(2, "0"); return `${z(s / 3600 | 0)}:${z((s % 3600) / 60 | 0)}:${z(s % 60)}`; };
  const paint = () => {
    const th = TH(), title = th ? v.th : v.en, act = ev.act && ev.act[th ? 0 : 1], also = p.also.map(o => th ? o.ev.th : o.ev.en).slice(0, 2);
    card.className = "fx-card" + (open ? " is-open" : ""); card.setAttribute("aria-label", title);
    card.innerHTML = open ? `${ev.boy ? boyArt() : cardArt(ev.art, v.pal, v.seal, ev.calm)}<button type="button" class="fx-x" data-fx="min" aria-label="${th ? "ย่อ" : "Minimise"}">–</button><div class="fx-body"><b>${esc(title)}</b>${ev.count ? `<div class="fx-count" role="timer">${count()}</div>` : ""}<p>${esc(th ? v.msgTh : v.msgEn)}</p>${also.length ? `<small>${th ? "วันนี้ยังเป็น" : "Also today:"} ${esc(also.join(" · "))}</small>` : ""}<div class="fx-btns">${act && !hidden && !REDUCED ? `<button type="button" class="fx-go" data-fx="act">${esc(act)}</button>` : ""}<button type="button" data-fx="off">${hidden ? (th ? "เปิดเอฟเฟกต์" : "Effects on") : (th ? "ปิดเอฟเฟกต์" : "Effects off")}</button></div></div>`
      : `<button type="button" class="fx-chip" data-fx="open">${svg(ev.art[0] === "seal" ? "lantern" : ev.art[0])}<span>${esc(title)}${ev.count ? ` <i class="fx-count">${count()}</i>` : ""}</span></button>`;
  };
  const setOff = h => { hidden = h; deco.forEach(n => n.classList.toggle("is-off", h)); };
  setOff(off); paint(); stage.relabel = paint;
  card.addEventListener("click", e => {
    const b = e.target.closest("[data-fx]"); if (!b) return; const k = b.dataset.fx;
    if (k === "open" || k === "min") { open = k === "open"; paint(); card.querySelector("button").focus({ preventScroll: true }); }
    if (k === "off") { setOff(!hidden); if (!framed) store.set("fx-off", hidden ? today : ""); paint(); }
    if (k === "act") {
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top;
      if (fw && ev.fireworks !== "soft") { fw.launch(); setTimeout(() => !dead && fw.launch(), 260); setTimeout(() => !dead && fw.launch(), 520); }
      if (ev.shoo) fx.shoo(); if (river) float(); if (ev.fly2) fly(ev.fly2);
      if (ev.splash) for (let i = 0; i < 5; i++) setTimeout(() => !dead && fx.burst(rnd(.1, .9) * innerWidth, rnd(.15, .8) * innerHeight, 14, 1.3), i * 90);
      fx.burst(x, y, 22, 1.2); if (ev.pile) wish();
    }
  });
  let auto = true; on(window, "scroll", () => { if (auto && open && scrollY > innerHeight * .7) { auto = false; open = false; paint(); } }, { passive: true });
  /* a small burst wherever the visitor taps an empty spot */
  if (!ev.calm) on(document, "pointerdown", e => { if (!hidden && e.button === 0 && !e.target.closest("a,button,input,textarea,select,dialog,.fx-card,.lightbox,[role=button]")) fx.burst(e.clientX, e.clientY, 7, .8); }, { passive: true });
  /* New Year countdown */
  if (ev.count) {
    const big = add(el("fx-big")); big.setAttribute("aria-hidden", "true");
    const tick = setInterval(() => {
      const left = at(`${p.main.year + 1}-01-01`) - now(), s = Math.ceil(left / 1000);
      card.querySelectorAll(".fx-count").forEach(n => { n.textContent = count(); });
      if (s <= 10 && s > 0 && !hidden) { if (big.dataset.n !== String(s)) { big.dataset.n = s; big.innerHTML = `<span>${s}</span>`; } } else big.innerHTML = "";
      if (left <= 0) refresh();
    }, 200); offs.push(() => clearInterval(tick));
  }
}

/** Wrap at the spaces of a royal name, never inside a word; "ฯ" stays with the word before it. */
const phrases = t => esc(String(t ?? "").replace(/ ฯ/g, "\u00a0ฯ")).split(" ").map(x => `<span class="ph">${x}</span>`).join(" ");
function royalPopup(v, add, on) {
  const r = v.royal, key = "fx-royal", stamp = v.id + v.from;
  const d = add(el("fx-royal is-" + (r.tone === "bless" ? "bless" : "remember"), "", "dialog"));
  d.style.setProperty("--rc", /^#[0-9a-f]{6}$/i.test(r.color) ? r.color : "#c79a1e"); d.lang = "th"; d.setAttribute("aria-label", v.th);
  const photo = v.photo && /^(https:\/\/|\.?\/?assets\/)/.test(v.photo);
  d.innerHTML = `<div class="fx-rframe">${photo ? '<img class="fx-rphoto" alt="">' : ""}<h2>${esc(r.head)}</h2><p class="occ">${phrases(r.occasion)}</p><p class="name">${phrases(r.name)}</p><p class="date">${esc(r.date)}</p>${(r.lines || []).filter(Boolean).map(l => `<p class="line">${phrases(l)}</p>`).join("")}<p class="close">${r.close ? esc(r.close) + "<br>" : ""}${esc(r.sign)}</p><form method="dialog"><button>${TH() ? "เข้าสู่เว็บไซต์" : "Enter website"}</button></form></div>`;
  if (photo) d.querySelector("img").src = v.photo;
  const chip = add(el("fx-rchip", "", "button")); chip.type = "button"; chip.innerHTML = phrases(v.th); chip.lang = "th"; chip.style.setProperty("--rc", d.style.getPropertyValue("--rc"));
  chip.onclick = () => d.showModal();
  on(d, "click", e => { if (e.target === d) d.close(); });
  on(d, "close", () => { if (!framed) store.set(key, stamp); });
  if (framed || store.get(key) !== stamp) d.showModal();
}

/* ---------- running ---------- */
let shown = "";
function refresh(force) {
  const date = bkk(now()).date, p = plan(date, control);
  const sig = JSON.stringify([date, p.main && p.main.ev.id, p.royal && p.royal.ev.id, p.also.map(o => o.ev.id), p.main && control[p.main.ev.id], p.royal && control[p.royal.ev.id]]);
  if (sig === shown && !force) return; shown = sig;
  if (p.main || p.royal) show(p, id => control[id] && control[id].override); else clearStage();
}
new MutationObserver(() => stage && stage.relabel()).observe(root, { attributes: true, attributeFilter: ["lang"] });

if (framed) {
  addEventListener("message", e => {
    if (e.origin !== location.origin || e.source !== parent || !e.data || e.data.type !== "festive-preview") return;
    const { id, year, override, clock, lang, theme } = e.data, ev = byId[id], o = ev && occurrence(ev, year); if (!o) return clearStage();
    if (lang && root.lang !== lang) $("#lang")?.click();
    if (theme) root.dataset.theme = theme;
    skew = at(`${o.from}T${clock || "20:00:00"}`) - Date.now();
    const calm = onDate(o.from).filter(x => !x.ev.royal && x !== o && x.ev.id !== id), ovs = control;
    const p = ev.royal ? { royal: o, main: calm.find(x => x.ev.calm) || null, also: [] } : { royal: null, main: o, also: calm };
    show(p, k => k === id ? override : ovs[k] && ovs[k].override);
    parent.postMessage({ type: "festive-shown", id }, location.origin);
  });
  // midnight inside a countdown preview rolls over to New Year, exactly as it will on the live page
  shown = "preview"; refresh = () => { const y = +bkk(now()).date.slice(0, 4), o = occurrence(byId.newyear, y); show({ royal: null, main: o, also: [] }, k => control[k] && control[k].override); };
  loadControl().then(() => parent.postMessage({ type: "festive-ready" }, location.origin));
} else {
  await Promise.all([loadControl(), syncClock()]);
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 15000);
  setInterval(async () => { if (!document.hidden) { await loadControl(); refresh(); } }, 60000);
  document.addEventListener("visibilitychange", async () => { if (!document.hidden) { await loadControl(); refresh(); } });
}
