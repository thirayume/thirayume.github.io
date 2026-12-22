/* THIRAYUME festive calendar — WHAT appears and WHEN. Pure data + date maths, no DOM (also runs in node for tests).
   All dates are Bangkok dates (UTC+7, no DST) whatever the visitor's clock says.

   Publishing rule (see isLive):
     · playful days publish themselves every year
     · royal days (royal:true) stay hidden until an admin approves them FOR THAT YEAR
     · days whose date is only an estimate (future lunar years) also need that year's approval
     · an admin can suspend any day, or everything, at once (Neon table site_festive_control) */

const DAY = 864e5, BKK = 7 * 36e5;
const pad = n => String(n).padStart(2, "0");
const iso = d => d.toISOString().slice(0, 10);
const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
export const addDays = (s, n) => iso(new Date(Date.parse(s + "T00:00:00Z") + n * DAY));
/** Bangkok wall clock for an instant: {date:"2026-12-24", h, m, s, ms} */
export function bkk(ts) {
  const d = new Date(ts + BKK);
  return { date: iso(d), h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() };
}
/** Instant of a Bangkok local time, e.g. at("2027-01-01T00:00:00") */
export const at = s => Date.parse((s.length === 10 ? s + "T00:00:00" : s) + "+07:00");

/* ---------- dates that move ----------
   Buddhist days 2027 + 2028: horaworld.com / published 2570 holiday lists. 2027 is confirmed by the owner's calendar;
   2028+ is an estimate until the yearly announcement, so it needs approval in the admin hub.
   Add a year: append it here. A missing year simply means that day is skipped (the admin hub warns about it). */
export const MOVING = {
  2027: { cny: "02-06", makha: "02-21", qingming: "04-05", visakha: "05-20", asalha: "07-18", sart: "08-16", moon: "09-15", veg: "09-30", okphansa: "10-15", krathong: "11-13" },
  2028: { cny: "01-26", makha: "02-10", qingming: "04-04", visakha: "05-08", asalha: "07-06", sart: "09-03", moon: "10-03", veg: "10-18", okphansa: "10-03", krathong: "11-01" },
  2029: { cny: "02-13", qingming: "04-04", sart: "08-24", moon: "09-22", veg: "10-08" },
  2030: { cny: "02-03", qingming: "04-05", sart: "08-13", moon: "09-12", veg: "09-27" },
};
const CONFIRMED = { 2027: true };
const fixed = md => y => ({ from: `${y}-${md}` });
const span = (a, b, nextYear) => y => ({ from: `${y}-${a}`, to: `${nextYear ? y + 1 : y}-${b}` });
const lunar = (key, off = 0, len = 1) => y => {
  const md = MOVING[y] && MOVING[y][key]; if (!md) return null;
  const from = addDays(`${y}-${md}`, off);
  return { from, to: addDays(from, len - 1), estimate: !CONFIRMED[y] };
};
const nthSat = (month, n) => y => { const first = utc(y, month, 1).getUTCDay(); return { from: `${y}-${pad(month)}-${pad(1 + (6 - first + 7) % 7 + (n - 1) * 7)}` }; };
/* Monday in lieu when a holiday falls on a weekend */
const inLieu = md => y => {
  const w = new Date(`${y}-${md}T00:00:00Z`).getUTCDay();
  return w === 6 || w === 0 ? { from: addDays(`${y}-${md}`, w === 6 ? 2 : 1), estimate: !CONFIRMED[y] } : null;
};

const ZOD = [["ชวด", "Rat", "鼠"], ["ฉลู", "Ox", "牛"], ["ขาล", "Tiger", "虎"], ["เถาะ", "Rabbit", "兔"], ["มะโรง", "Dragon", "龍"], ["มะเส็ง", "Snake", "蛇"],
  ["มะเมีย", "Horse", "馬"], ["มะแม", "Goat", "羊"], ["วอก", "Monkey", "猴"], ["ระกา", "Rooster", "雞"], ["จอ", "Dog", "狗"], ["กุน", "Pig", "豬"]];
export const zodiac = y => ZOD[((y - 4) % 12 + 12) % 12];
export const thaiNum = s => String(s).replace(/\d/g, d => "๐๑๒๓๔๕๖๗๘๙"[d]);
const TH_M = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
export const thaiDate = (d, thaiDigits) => { const [y, m, dd] = d.split("-").map(Number); const s = `${dd} ${TH_M[m - 1]} ${y + 543}`; return thaiDigits ? thaiNum(s) : s; };

/* ---------- royal wording ----------
   Names and phrases follow published government / agency pages (list in README.md next to this file).
   Rules kept on purpose: no illustration or generated likeness of any royal person, no emblem, no playful effect, no
   sales text. tone "bless" = ถวายพระพร, tone "remember" = น้อมรำลึก (never ทรงพระเจริญ). */
const SIGN = "ถิรายุ มีฤกษ์สม";
const KING = "พระบาทสมเด็จพระปรเมนทรรามาธิบดีศรีสินทรมหาวชิราลงกรณ พระวชิรเกล้าเจ้าอยู่หัว";
const SIRIKIT = "สมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง";
const RAMA9 = "พระบาทสมเด็จพระบรมชนกาธิเบศร มหาภูมิพลอดุลยเดชมหาราช บรมนาถบพิตร";
const DHULI = "ด้วยเกล้าด้วยกระหม่อม", DECHA = "ด้วยเกล้าด้วยกระหม่อม ขอเดชะ", REMEMBER = "น้อมรำลึกในพระมหากรุณาธิคุณอันหาที่สุดมิได้";
const royal = (id, md, th, en, r, o = {}) => ({ id, when: fixed(md), th, en, royal: { sign: "ข้าพระพุทธเจ้า " + SIGN, ...r }, prio: 100, ...o });

/* ---------- the days ----------
   pal  : one or more [main, second] colours, a different one each year
   rain : sprites that fall/rise/float; `mv` = fall | rise | drift | sway
   wear : what the portrait wears (art.js WEAR), `art` = greeting-card picture, `swag` = top garland, `fly` = passers-by
   act  : label of the play button; msg = greeting, a different one each year. {be} {ce} {zod} are filled in. */
export const EVENTS = [
  /* ===== 24 Dec – 3 Jan ===== */
  { id: "xmas", when: span("12-24", "12-25"), th: "สุขสันต์วันคริสต์มาส", en: "Merry Christmas", pal: [["#e2383f", "#2f9e63"], ["#d62f4b", "#e9b949"], ["#c9303a", "#6bb7e6"]],
    rain: ["flake"], mv: "fall", snow: 1, wear: ["santa"], swag: "lights", fly: "sleigh", art: ["tree", "gift", "gift2", "gift3", "snowman"], pile: 1, prio: 40,
    act: ["เปิดของขวัญ", "Open a gift"], burst: ["gift", "star", "cane", "bell"],
    msg: [["ขอให้เป็นคืนที่อบอุ่น และมีของขวัญดี ๆ รอคุณอยู่", "Wishing you a warm night and something good under the tree."], ["ขอบคุณที่แวะมาในวันพิเศษนี้ ลองเปิดของขวัญสักกล่องสิครับ", "Thanks for dropping by. Go on, open one."], ["หิมะตกทั้งเว็บแล้ว เหลือแค่โกโก้ร้อนสักแก้ว", "Snow is on. All that's missing is hot cocoa."]] },
  { id: "yearend", when: span("12-26", "12-30"), th: "นับถอยหลังสู่ปีใหม่", en: "Counting down to New Year", pal: [["#d8404a", "#7cc7ee"], ["#3f8fd2", "#e9b949"]],
    rain: ["flake"], mv: "fall", snow: 1, wear: ["santa"], swag: "lights", art: ["snowman", "tree", "cane", "bell"], prio: 30, act: ["ปาหิมะ", "Throw snow"], burst: ["flake"],
    msg: [["อีกไม่กี่วันก็ปี {be} แล้ว พักให้เต็มที่นะครับ", "{ce} is nearly here. Rest well."], ["ปีนี้คุณเก่งมากแล้ว ขอให้ช่วงปลายปีเบาสบาย", "You did well this year. Take it easy."]], nextYear: 1 },
  { id: "countdown", when: fixed("12-31"), th: "คืนส่งท้ายปี", en: "New Year's Eve", pal: [["#e9b949", "#d8404a"], ["#e9b949", "#7a6cf0"]], rain: ["flake", "star"], mv: "fall", snow: 1, wear: ["santa"], swag: "lights",
    fireworks: "evening", count: 1, art: ["popper", "balloon", "clock", "gift2"], prio: 45, act: ["จุดพลุ", "Launch a firework"], burst: ["star"], nextYear: 1,
    msg: [["มานับถอยหลังสู่ปี {be} ไปด้วยกัน", "Let's count down to {ce} together."], ["คืนนี้พลุจะเริ่ม 18:00 แล้วเจอกันตอนเที่ยงคืนครับ", "Fireworks from 18:00. See you at midnight."]] },
  { id: "newyear", when: fixed("01-01"), th: "สวัสดีปีใหม่ {be}", en: "Happy New Year {ce}", pal: [["#e9b949", "#e0485a"], ["#f0c04c", "#4aa3df"], ["#e9b949", "#8a6cf0"]], rain: ["confetti", "flake"], mv: "fall", snow: 1, wear: ["santa"], swag: "bunting",
    fireworks: "all", art: ["popper", "balloon", "star", "gift"], prio: 45, act: ["จุดพลุ", "Launch a firework"], burst: ["star", "confetti"],
    msg: [["ขอให้ปีนี้เป็นปีที่ได้ทำสิ่งที่ตั้งใจไว้สำเร็จ สุขภาพแข็งแรงทั้งครอบครัว", "May this be the year you finish what you set out to do."], ["เริ่มต้นใหม่ด้วยใจเบา ๆ แล้วไปให้ไกลกว่าเดิม", "Start light, go further."]] },
  { id: "newyear-week", when: span("01-02", "01-03"), th: "ต้อนรับปี {be}", en: "Welcome, {ce}", pal: [["#4aa3df", "#e9b949"], ["#d8404a", "#7cc7ee"]], rain: ["flake"], mv: "fall", snow: 1, wear: ["santa"], swag: "bunting", art: ["snowman", "popper", "gift3"], prio: 30,
    act: ["ปาหิมะ", "Throw snow"], burst: ["flake", "star"], msg: [["เดินทางกลับปลอดภัย แล้วเริ่มปีใหม่ไปด้วยกันครับ", "Travel home safely, then let's begin."]] },

  /* ===== January – March ===== */
  { id: "children", when: nthSat(1, 2), th: "วันเด็กแห่งชาติ", en: "National Children's Day", pal: [["#4aa3df", "#f2a03d"], ["#6c7bea", "#f2c14e"]], rain: ["star", "planet", "balloon", "plane"], mv: "rise", wear: ["astronaut", "pilot"], swap: 1, fly: "jet", fly2: "rocket", swag: "bunting",
    art: ["planet", "rocket", "jet", "star"], act: ["ปล่อยจรวด", "Launch the rocket"], burst: ["star", "planet"], photo: 1, prio: 40,
    msg: [["ตอนเด็กผมฝันอยากเป็นนักบิน F-16 และนักบินอวกาศ แล้วคุณล่ะครับ ฝันอยากเป็นอะไร", "As a kid I dreamed of flying an F-16, then going to space. What was yours?"], ["ความฝันวัยเด็กไม่เคยหมดอายุ ออกบินกันเถอะ", "Childhood dreams don't expire. Take off."]] },
  { id: "teacher", when: fixed("01-16"), th: "วันครู", en: "Teachers' Day", pal: [["#e27aa8", "#4f9d7a"]], rain: ["orchid", "pencil", "book"], mv: "sway", wear: ["grad"], art: ["board", "apple", "book", "orchid"], act: ["มอบดอกไม้ให้ครู", "Give flowers"], burst: ["orchid", "heart"],
    msg: [["ขอบคุณครูทุกท่านที่ทำให้เรากล้าคิดและกล้าถาม", "Thank you to every teacher who taught us to ask."], ["เพราะมีครู จึงมีวันนี้ น้อมระลึกถึงพระคุณครูครับ", "Because of you, we got here."]] },
  { id: "cny", when: lunar("cny"), th: "สุขสันต์วันตรุษจีน ปี{zod}", en: "Happy Lunar New Year — Year of the {zod}", pal: [["#d92b2b", "#f0b93a"], ["#c8202f", "#f3c85a"]], rain: ["coin", "blossom", "angpao"], mv: "fall", wear: ["scarf:#c81e2b"], swag: "lanterns", fly: "dragon",
    art: ["lantern", "seal", "angpao", "coin"], act: ["เปิดอั่งเปา", "Open a red envelope"], burst: ["coin", "angpao"], prio: 40, fireworks: "soft",
    msg: [["ซินเจียยู่อี่ ซินนี้ฮวดไช้ ขอให้เฮง ๆ ตลอดปี{zod}", "Gong Xi Fa Cai! Prosperity all year."], ["ขอให้มั่งมีศรีสุข ค้าขายร่ำรวย สุขภาพแข็งแรง", "Wealth, health and happiness to you."]] },
  { id: "valentine", when: fixed("02-14"), th: "สุขสันต์วันแห่งความรัก", en: "Happy Valentine's Day", pal: [["#ff6fa3", "#ff9ec1"], ["#f2557f", "#ffb3c7"]], tint: 1.8, rain: ["heart", "heart2", "petal"], mv: "rise", wear: ["heartglasses", "hold:bouquet"], swag: "hearts", art: ["bouquet", "heart", "letter", "heart2"], act: ["ส่งหัวใจ", "Send love"], burst: ["heart", "heart2", "rose"], prio: 40,
    msg: [["รักตัวเองให้พอ แล้วแบ่งความรักให้คนรอบข้างนะครับ", "Love yourself well, then share the rest."], ["ช่อนี้สำหรับคุณ ขอบคุณที่เป็นกำลังใจให้กันเสมอ", "These are for you. Thank you for being here."]] },
  { id: "makha", when: lunar("makha"), th: "วันมาฆบูชา", en: "Makha Bucha Day", calm: 1, pal: [["#e8b54a", "#f3dca0"]], rain: ["glow", "lotuspetal"], mv: "rise", art: ["moon", "stupa", "candle", "lotus"], prio: 60,
    msg: [["ละเว้นความชั่ว ทำความดี ทำจิตใจให้ผ่องใส", "Avoid evil, do good, purify the mind."]] },
  { id: "women", when: fixed("03-08"), th: "วันสตรีสากล", en: "International Women's Day", pal: [["#9b6fd6", "#f0c94a"]], rain: ["mimosa", "petal"], mv: "sway", wear: ["pin:mimosa"], art: ["mimosa", "heart", "medal", "star"], act: ["มอบดอกมิโมซา", "Share mimosa"], burst: ["mimosa"],
    msg: [["ยกย่องพลังของผู้หญิงทุกคนที่ทำให้โลกก้าวไปข้างหน้า", "To every woman moving the world forward."], ["เท่าเทียมไม่ใช่ของขวัญ แต่เป็นสิ่งที่ทุกคนควรมี", "Equality isn't a gift. It's a given."]] },

  /* ===== April ===== */
  royal("sirindhorn", "04-02", "วันคล้ายวันพระราชสมภพ กรมสมเด็จพระเทพรัตนราชสุดา ฯ", "Birthday Anniversary of HRH Princess Maha Chakri Sirindhorn", { tone: "bless", head: "ทรงพระเจริญ", occasion: "เนื่องในโอกาสวันคล้ายวันพระราชสมภพ", name: "สมเด็จพระกนิษฐาธิราชเจ้า กรมสมเด็จพระเทพรัตนราชสุดา ฯ สยามบรมราชกุมารี", lines: ["ขอพระองค์ทรงพระเจริญยิ่งยืนนาน"], close: DHULI, color: "#7a4fa3" }),
  { id: "heritage", when: fixed("04-02"), th: "วันอนุรักษ์มรดกไทย", en: "Thai Heritage Conservation Day", calm: 1, pal: [["#c9963b", "#8f5a2a"]], rain: ["kanok", "champa"], mv: "sway", wear: ["thai"], art: ["stupa", "kanok", "silk", "champa"], prio: 20,
    msg: [["มรดกไทยอยู่ได้ เพราะมีคนรุ่นเรารับช่วงต่อ", "Heritage lives when each generation carries it on."]] },
  { id: "mine", when: fixed("04-04"), th: "วันทุ่นระเบิดสากล", en: "International Mine Awareness Day", calm: 1, pal: [["#5aa0c8", "#d9b25a"]], rain: ["dove", "daisy"], mv: "drift", wear: ["pin:daisy"], art: ["dove", "daisy", "leaf", "sprout"], prio: 15,
    msg: [["ทุกย่างก้าวควรปลอดภัย ขอบคุณผู้เสียสละเก็บกู้ทุ่นระเบิด", "Every step should be safe. Thank you, deminers."]] },
  { id: "qingming", when: lunar("qingming"), th: "วันเช็งเม้ง", en: "Qingming Festival", calm: 1, pal: [["#6fae7d", "#e6d9a8"]], rain: ["leaf", "chrysan"], mv: "sway", wear: ["pin:chrysan"], art: ["teapot", "chrysan", "candle", "leaf"], prio: 15,
    msg: [["รำลึกถึงบรรพบุรุษด้วยความกตัญญู เดินทางปลอดภัยทุกครอบครัว", "Remembering our ancestors with gratitude."]] },
  royal("chakri", "04-06", "วันจักรี", "Chakri Memorial Day", { tone: "remember", head: "น้อมรำลึกในพระมหากรุณาธิคุณ", occasion: "๖ เมษายน", name: "วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช และวันที่ระลึกมหาจักรีบรมราชวงศ์", lines: [], close: "", color: "#b98a2f" }),
  { id: "sport", when: fixed("04-06"), th: "วันกีฬาสากลเพื่อการพัฒนาและสันติภาพ", en: "Day of Sport for Development and Peace", pal: [["#f07b3a", "#3f9fd8"]], rain: ["ball", "medal", "shuttle"], mv: "fall", wear: ["headband"], art: ["ball", "medal", "shuttle", "star"], act: ["เตะบอล", "Kick a ball"], burst: ["ball"], prio: 20,
    msg: [["ลุกขึ้นขยับสัก 10 นาที แล้วค่อยกลับมาดูงานผมก็ได้ครับ", "Move for ten minutes. My work can wait."]] },
  { id: "health", when: fixed("04-07"), th: "วันอนามัยโลก", en: "World Health Day", pal: [["#2fae9b", "#7cc7ee"]], rain: ["pulse", "apple", "heart2"], mv: "rise", wear: ["stetho"], art: ["pulse", "apple", "heart", "drop"], act: ["เติมพลัง", "Boost"], burst: ["heart2", "apple"], prio: 20,
    msg: [["นอนให้พอ ดื่มน้ำให้พอ แล้วพักสายตาจากจอบ้างนะครับ", "Sleep, drink water, rest your eyes."]] },
  { id: "songkran", when: fixed("04-13"), th: "สวัสดีปีใหม่ไทย · วันผู้สูงอายุแห่งชาติ", en: "Happy Songkran · National Elderly Day", pal: [["#2aa6d6", "#f2b63c"], ["#28b3c4", "#f08a4b"]], rain: ["drop", "jasmine", "champa"], mv: "fall", wear: ["thai", "malai"], swag: "bunting", fly: "splash", art: ["bowl", "malai", "jasmine", "drop"], act: ["สาดน้ำ", "Splash!"], burst: ["drop", "jasmine"], splash: 1, prio: 45,
    msg: [["รดน้ำขอพรผู้ใหญ่ ดูแลผู้สูงอายุ แล้วค่อยออกไปสาดน้ำกันครับ", "Honour your elders first, then go splash."], ["กลับบ้านไปกอดพ่อแม่ ปู่ย่าตายาย เดินทางปลอดภัยครับ", "Go home, hug your elders, travel safe."]] },
  { id: "songkran-family", when: fixed("04-14"), th: "สงกรานต์ · วันครอบครัว", en: "Songkran · Family Day", pal: [["#28b3c4", "#f07fa0"], ["#2aa6d6", "#8ac34a"]], rain: ["drop", "petal"], mv: "fall", wear: ["thai", "malai"], swag: "bunting", fly: "splash", art: ["family", "bowl", "watergun", "heart"], act: ["สาดน้ำ", "Splash!"], burst: ["drop"], splash: 1, prio: 45,
    msg: [["วันนี้ขอให้ได้อยู่พร้อมหน้า กินข้าววงใหญ่ หัวเราะให้ดัง", "Big table, loud laughs, everyone home."]] },
  { id: "songkran-last", when: fixed("04-15"), th: "สงกรานต์ชุ่มฉ่ำวันสุดท้าย", en: "Last day of Songkran", pal: [["#1f9fd0", "#f2d13c"]], rain: ["drop", "bubble"], mv: "fall", wear: ["thai", "malai", "hold:watergun"], swag: "bunting", fly: "splash", art: ["watergun", "drop", "malai", "bubble"], act: ["สาดน้ำ", "Splash!"], burst: ["drop", "bubble"], splash: 1, prio: 45,
    msg: [["เล่นน้ำพอดี ๆ ใช้น้ำรู้คุณค่า เมาไม่ขับนะครับ", "Splash kindly, save water, never drink and drive."]] },
  { id: "earth", when: fixed("04-22"), th: "วันคุ้มครองโลก", en: "Earth Day", pal: [["#4caf6d", "#4aa3df"]], rain: ["leaf", "sprout", "bird"], mv: "sway", wear: ["pin:sprout"], art: ["earth", "sprout", "leaf", "bird"], act: ["ปลูกต้นไม้", "Plant a tree"], burst: ["leaf", "sprout"], prio: 20,
    msg: [["เรามีโลกใบเดียว เริ่มจากปิดไฟที่ไม่ใช้สักดวง", "One planet. Start with one light."]] },
  { id: "book", when: fixed("04-23"), th: "วันหนังสือและลิขสิทธิ์สากล", en: "World Book and Copyright Day", pal: [["#b5673a", "#e6c07a"]], rain: ["book", "page", "pencil"], mv: "sway", wear: ["hold:book"], art: ["book", "books", "page", "pencil"], act: ["พลิกหน้าหนังสือ", "Turn a page"], burst: ["page", "book"], prio: 20,
    msg: [["อ่านวันละหน้า ปีหนึ่งก็จบหลายเล่ม และอย่าลืมให้เครดิตผู้เขียน", "A page a day adds up. Credit the author."]] },
  royal("naresuan", "04-25", "วันคล้ายวันสวรรคตสมเด็จพระนเรศวรมหาราช", "King Naresuan the Great Memorial Day", { tone: "remember", head: "น้อมรำลึกในพระมหากรุณาธิคุณ", occasion: "เนื่องในวันคล้ายวันสวรรคต", name: "สมเด็จพระนเรศวรมหาราช", lines: [], close: "", color: "#8a5a3b" }),
  { id: "malaria", when: fixed("04-25"), th: "วันมาลาเรียโลก", en: "World Malaria Day", pal: [["#3f9d8f", "#d95a5a"]], rain: ["mosquito", "leaf"], mv: "drift", wear: ["pin:heart"], art: ["net", "mosquito", "pulse", "leaf"], act: ["ไล่ยุง", "Shoo them"], burst: ["star"], shoo: 1, prio: 15,
    msg: [["ยุงตัวเล็ก แต่อันตรายไม่เล็ก นอนกางมุ้ง คว่ำภาชนะขังน้ำ", "Small insect, big risk. Use a net."]] },

  /* ===== May – July ===== */
  { id: "labour", when: fixed("05-01"), th: "วันแรงงานแห่งชาติ", en: "National Labour Day", pal: [["#f0a22e", "#3f78c0"]], rain: ["gear", "wrench", "bolt"], mv: "fall", wear: ["hardhat"], art: ["hardhat", "gear", "wrench", "medal"], act: ["ให้กำลังใจ", "High five"], burst: ["star", "gear"], prio: 25,
    msg: [["ขอบคุณทุกแรงที่สร้างบ้านสร้างเมือง วันนี้ขอให้ได้พักจริง ๆ", "To every pair of hands that builds. Rest today."]] },
  { id: "labour-sub", when: inLieu("05-01"), th: "วันหยุดชดเชยวันแรงงาน", en: "Labour Day (in lieu)", pal: [["#c98b5a", "#7cc7ee"]], rain: ["cloud", "bean"], mv: "drift", wear: ["hold:coffee"], art: ["coffee", "sofa", "cloud", "bean"], act: ["จิบกาแฟ", "Sip coffee"], burst: ["bean", "heart2"], prio: 5,
    msg: [["หยุดชดเชยทั้งที ชงกาแฟสักแก้วแล้วปิดแจ้งเตือนงานครับ", "Bonus day off. Coffee on, notifications off."]] },
  royal("coronation", "05-04", "วันฉัตรมงคล", "Coronation Day", { tone: "bless", head: "ทรงพระเจริญ", occasion: "เนื่องในวันฉัตรมงคล", name: KING, lines: ["ขอพระองค์ทรงพระเจริญยิ่งยืนนาน"], close: DECHA, color: "#c79a1e" }),
  { id: "visakha", when: lunar("visakha"), th: "วันวิสาขบูชา", en: "Visakha Bucha Day", calm: 1, pal: [["#f0cc6a", "#e79ab8"]], rain: ["glow", "lotuspetal"], mv: "rise", art: ["moon", "bodhi", "lotus", "candle"], prio: 60,
    msg: [["น้อมรำลึกวันประสูติ ตรัสรู้ และปรินิพพานของพระสัมมาสัมพุทธเจ้า", "Marking the Buddha's birth, enlightenment and passing."]] },
  royal("queen", "06-03", "วันเฉลิมพระชนมพรรษา สมเด็จพระนางเจ้า ฯ พระบรมราชินี", "HM the Queen's Birthday", { tone: "bless", head: "ทรงพระเจริญ", occasion: "เนื่องในโอกาสวันเฉลิมพระชนมพรรษา", name: "สมเด็จพระนางเจ้าสุทิดา พัชรสุธาพิมลลักษณ พระบรมราชินี", lines: ["ขอพระองค์ทรงพระเจริญยิ่งยืนนาน"], close: DHULI, color: "#7a4fa3" }),
  { id: "asalha", when: lunar("asalha"), th: "วันอาสาฬหบูชา", en: "Asalha Bucha Day", calm: 1, pal: [["#e8a93c", "#f6e2a6"]], rain: ["glow", "lotuspetal"], mv: "rise", art: ["wheel", "lotus", "candle", "moon"], prio: 60,
    msg: [["น้อมรำลึกวันแสดงปฐมเทศนา วันที่พระรัตนตรัยครบองค์สาม", "Marking the First Sermon and the Triple Gem."]] },
  { id: "phansa", when: lunar("asalha", 1), th: "วันเข้าพรรษา", en: "Buddhist Lent Day", calm: 1, pal: [["#e0a030", "#8fb8c9"]], rain: ["raindrop", "glow"], mv: "fall", art: ["bigcandle", "lotus", "cloud", "candle"], prio: 60,
    msg: [["สามเดือนนี้ ลองตั้งใจงดเหล้าหรือทำดีสักหนึ่งอย่างไปด้วยกัน", "Three months: drop one bad habit, keep one good one."]] },
  royal("king", "07-28", "วันเฉลิมพระชนมพรรษา พระบาทสมเด็จพระเจ้าอยู่หัว", "HM the King's Birthday", { tone: "bless", head: "ทรงพระเจริญ", occasion: "เนื่องในโอกาสวันเฉลิมพระชนมพรรษา", name: KING, lines: ["ขอพระองค์ทรงพระเจริญยิ่งยืนนาน"], close: DECHA, color: "#c79a1e" }),

  /* ===== August – October ===== */
  royal("queenmother", "08-12", "วันคล้ายวันพระราชสมภพ สมเด็จพระบรมราชชนนีพันปีหลวง", "Birthday Anniversary of HM Queen Sirikit The Queen Mother", { tone: "remember", head: "น้อมรำลึกในพระมหากรุณาธิคุณ", occasion: "เนื่องในวันคล้ายวันพระราชสมภพ", name: SIRIKIT, lines: [REMEMBER], close: DECHA, color: "#3f7fb5" }),
  { id: "mother", when: fixed("08-12"), th: "วันแม่แห่งชาติ", en: "National Mother's Day", calm: 1, pal: [["#6fb1de", "#f4f7fb"]], rain: ["jasmine"], mv: "sway", wear: ["pin:jasmine"], art: ["jasmine", "heart", "malai", "letter"], prio: 40,
    msg: [["รักแม่ บอกวันนี้เลยครับ โทรหา กอด หรือนึกถึงท่านก็ได้", "Tell her today. Call, hug, or remember."], ["ดอกมะลิหอมหนึ่งวัน ความรักของแม่หอมทั้งชีวิต", "Jasmine lasts a day. Her love, a lifetime."]] },
  { id: "sart", when: lunar("sart"), th: "วันสารทจีน", en: "Zhongyuan Festival", calm: 1, pal: [["#c9503c", "#e6b85a"]], rain: ["glow", "leaf"], mv: "rise", wear: ["pin:chrysan"], art: ["candle", "peach", "teapot", "chrysan"], prio: 15,
    msg: [["ไหว้บรรพบุรุษ อุทิศส่วนกุศล ด้วยความกตัญญู", "Honouring ancestors with gratitude."]] },
  { id: "moon", when: lunar("moon"), th: "วันไหว้พระจันทร์", en: "Mid-Autumn Festival", pal: [["#f0c04c", "#5b6fc2"]], rain: ["star", "osmanthus", "mooncake"], mv: "sway", wear: ["hold:mooncake"], swag: "lanterns", art: ["moon", "rabbit", "mooncake", "lantern"], act: ["ชวนกระต่ายกระโดด", "Hop, rabbit"], burst: ["rabbit", "star", "mooncake"], prio: 25,
    msg: [["พระจันทร์เต็มดวง ขอให้ครอบครัวพร้อมหน้าเช่นกัน", "Full moon, full table."]] },
  { id: "vegetarian", when: lunar("veg", 0, 9), th: "เทศกาลกินเจ", en: "Vegetarian Festival", pal: [["#f2c21c", "#d8322f"]], rain: ["carrot", "corn", "leaf"], mv: "fall", wear: ["pin:jay"], swag: "jay", art: ["jay", "carrot", "corn", "ricebowl"], act: ["เติมผัก", "More veg"], burst: ["carrot", "corn", "leaf"], prio: 10,
    msg: [["อิ่มบุญ อิ่มใจ ได้พักท้องด้วย ขอให้สุขภาพแข็งแรงครับ", "Good for the heart, kind to all."]] },
  royal("rama9", "10-13", "วันนวมินทรมหาราช", "Navamindra Maharaj Day", { tone: "remember", head: "น้อมรำลึกในพระมหากรุณาธิคุณ", occasion: "วันนวมินทรมหาราช · วันคล้ายวันสวรรคต", name: RAMA9, lines: [REMEMBER], close: DECHA, color: "#c79a1e" }),
  { id: "okphansa", when: lunar("okphansa"), th: "วันออกพรรษา", en: "End of Buddhist Lent", calm: 1, pal: [["#e8a93c", "#d9775a"]], rain: ["glow", "lotuspetal"], mv: "rise", art: ["moon", "lotus", "candle", "bodhi"], prio: 60,
    msg: [["ครบสามเดือนแห่งความตั้งใจ ขออนุโมทนาบุญกับทุกท่าน", "Three months of good intent, complete."]] },
  { id: "handwash", when: fixed("10-15"), th: "วันล้างมือโลก", en: "Global Handwashing Day", pal: [["#3fb3e0", "#a5e3f2"]], rain: ["bubble", "soap", "drop"], mv: "rise", wear: ["pin:drop"], art: ["soap", "bubble", "hand", "drop"], act: ["เป่าฟอง", "Blow bubbles"], burst: ["bubble"], prio: 15,
    msg: [["ล้างมือ 20 วินาที เท่าร้องเพลงช้างสองรอบพอดี", "Twenty seconds. Sing it twice."]] },
  { id: "food", when: fixed("10-16"), th: "วันอาหารโลก", en: "World Food Day", pal: [["#d98a2b", "#6fae4e"]], rain: ["rice", "corn", "carrot"], mv: "fall", wear: ["farmer"], art: ["ricebowl", "rice", "corn", "apple"], act: ["เติมข้าว", "More rice"], burst: ["rice", "corn"], prio: 15,
    msg: [["กินให้หมดจาน ขอบคุณชาวนาทุกเมล็ด", "Clean plate. Thank a farmer."]] },
  royal("rama5", "10-23", "วันปิยมหาราช", "Chulalongkorn Day", { tone: "remember", head: "น้อมรำลึกในพระมหากรุณาธิคุณ", occasion: "วันปิยมหาราช · วันคล้ายวันสวรรคต", name: "พระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว", lines: [], close: "", color: "#c0577c" }),
  royal("queenmother-passing", "10-24", "วันคล้ายวันสวรรคต สมเด็จพระบรมราชชนนีพันปีหลวง", "Memorial Day of HM Queen Sirikit The Queen Mother", { tone: "remember", head: "น้อมรำลึกในพระมหากรุณาธิคุณ", occasion: "เนื่องในวันคล้ายวันสวรรคต", name: SIRIKIT, lines: [REMEMBER], close: DECHA, color: "#3f7fb5" }, { added: 1 }),
  { id: "un", when: fixed("10-24"), th: "วันสหประชาชาติ", en: "United Nations Day", calm: 1, pal: [["#4a90d9", "#cfe3f7"]], rain: ["dove", "leaf"], mv: "drift", wear: ["pin:dove"], art: ["earth", "dove", "leaf", "heart"], prio: 15,
    msg: [["ต่างภาษา ต่างวัฒนธรรม แต่อยู่บนโลกใบเดียวกัน", "Many languages, one planet."]] },
  { id: "piya-sub", when: inLieu("10-23"), th: "วันหยุดชดเชยวันปิยมหาราช", en: "Chulalongkorn Day (in lieu)", calm: 1, pal: [["#c0577c", "#e8c9d4"]], rain: ["petal"], mv: "sway", art: ["rose", "book", "cloud", "petal"], prio: 5,
    msg: [["วันหยุดชดเชย ขอให้เป็นวันพักผ่อนที่ดี เดินทางปลอดภัยครับ", "Holiday in lieu. Rest well, travel safe."]] },
  { id: "halloween", when: fixed("10-31"), th: "ฮาโลวีน · วันออมแห่งชาติ · วันเมืองโลก", en: "Halloween · Savings Day · World Cities Day", pal: [["#f07a1f", "#7b4fc9"], ["#ef8a2a", "#3f8f6a"]], rain: ["bat", "ghost", "coin"], mv: "drift", wear: ["witch"], swag: "bats", art: ["city", "pumpkin", "ghost", "piggy"], act: ["Trick or Treat", "Trick or treat"], burst: ["ghost", "bat", "candy"], prio: 25,
    msg: [["ผีไม่น่ากลัวเท่าเงินออมเป็นศูนย์ หยอดกระปุกกันครับ", "Scarier than ghosts: zero savings."], ["คืนนี้เมืองทั้งเมืองมีผี แต่กระปุกหมูยังยิ้มอยู่", "The city's haunted. The piggy bank is fine."]] },

  /* ===== November – December ===== */
  { id: "krathong", when: lunar("krathong"), th: "สุขสันต์วันลอยกระทง", en: "Happy Loy Krathong", pal: [["#f0b43c", "#3a7fb5"], ["#f2a65a", "#6a5acd"]], rain: ["glow", "skylantern"], mv: "rise", wear: ["thai", "hold:krathong"], river: 1, art: ["moon", "krathong", "candle", "lotus"], act: ["ลอยกระทง", "Float a krathong"], burst: ["star", "lotuspetal"], prio: 40,
    msg: [["ขอขมาพระแม่คงคา หนึ่งครอบครัวหนึ่งกระทง ใช้วัสดุธรรมชาตินะครับ", "One family, one krathong, natural materials."], ["ฝากเรื่องหนักใจลอยไป แล้วรับแสงใหม่เข้ามา", "Let the heavy things float away."]] },
  royal("rama9-birthday", "12-05", "วันคล้ายวันพระบรมราชสมภพ รัชกาลที่ ๙ · วันชาติ", "Birthday Anniversary of HM King Bhumibol · National Day", { tone: "remember", head: "น้อมรำลึกในพระมหากรุณาธิคุณ", occasion: "เนื่องในวันคล้ายวันพระบรมราชสมภพ", name: RAMA9, lines: ["วันชาติ และวันพ่อแห่งชาติ", REMEMBER], close: DECHA, color: "#c79a1e" }),
  { id: "father", when: fixed("12-05"), th: "วันพ่อแห่งชาติ", en: "National Father's Day", calm: 1, pal: [["#e8b830", "#f6e6a8"]], rain: ["canna", "petalgold"], mv: "sway", wear: ["pin:canna"], art: ["canna", "heart", "letter", "family"], prio: 40,
    msg: [["พ่ออาจไม่พูดเยอะ แต่รักเสมอ วันนี้บอกรักท่านก่อนเลยครับ", "He may not say it. Say it first."]] },
  { id: "father-sub", when: inLieu("12-05"), th: "วันหยุดชดเชยวันพ่อแห่งชาติ", en: "Father's Day (in lieu)", calm: 1, pal: [["#e8b830", "#9ec9a0"]], rain: ["canna"], mv: "sway", art: ["coffee", "canna", "sofa", "cloud"], prio: 5,
    msg: [["ใช้วันหยุดนี้พาพ่อแม่ไปกินข้าวกันครับ", "Take your parents out to eat."]] },
  { id: "constitution", when: fixed("12-10"), th: "วันรัฐธรรมนูญ", en: "Constitution Day", calm: 1, pal: [["#c9a23a", "#5a78b5"]], rain: ["page", "petalgold"], mv: "sway", art: ["scales", "book", "dove", "page"], prio: 20,
    msg: [["สิทธิ เสรีภาพ และหน้าที่ เป็นของเราทุกคน", "Rights, freedoms and duties belong to all of us."]] },
];
export const byId = Object.fromEntries(EVENTS.map(e => [e.id, e]));

/* ---------- resolving ---------- */
export function occurrence(ev, y) { const r = ev.when(y); return r ? { ev, year: y, from: r.from, to: r.to || r.from, estimate: !!r.estimate } : null; }
export const yearList = y => EVENTS.map(e => occurrence(e, y)).filter(Boolean).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : (b.ev.prio || 0) - (a.ev.prio || 0));
/** Everything scheduled for a Bangkok date, highest priority first (approval not considered). */
export function onDate(date) {
  const y = +date.slice(0, 4);
  return [y - 1, y].flatMap(yearList).filter(o => o.from <= date && date <= o.to).sort((a, b) => (b.ev.prio || 0) - (a.ev.prio || 0));
}
export const needsApproval = o => !!(o.ev.royal || o.estimate);
/** control = { id: {status:"auto"|"suspended", approved_year, override} } ; "_all" suspended = everything off. */
export function isLive(o, control) {
  const c = control || {}, row = c[o.ev.id];
  if (c._all && c._all.status === "suspended") return false;
  if (row && row.status === "suspended") return false;
  return !needsApproval(o) || !!(row && row.approved_year === o.year);
}
/** What visitors see: {main, royal, also}. A royal day silences playful effects; only `calm` days may accompany it. */
export function plan(date, control) {
  const all = onDate(date), live = all.filter(o => isLive(o, control));
  const royalOne = live.find(o => o.ev.royal) || null, solemn = all.some(o => o.ev.royal);   // solemn even while unapproved
  const rest = live.filter(o => !o.ev.royal);
  const main = rest.find(o => !solemn || o.ev.calm) || null;
  return { royal: royalOne, main, also: rest.filter(o => o !== main) };
}
const pick = (arr, y) => arr[((y % arr.length) + arr.length) % arr.length];
/** Text and look for one occurrence, with this year's variation and any admin override. */
export function present(o, override) {
  const ev = o.ev, ov = override || {}, y = o.year + (ev.nextYear ? 1 : 0), z = zodiac(o.year);
  const fill = (s, en) => s.replace(/\{be\}/g, y + 543).replace(/\{ce\}/g, y).replace(/\{zod\}/g, en ? z[1] : z[0]);
  const m = ev.msg ? pick(ev.msg, o.year) : ["", ""];
  const out = { id: ev.id, year: o.year, from: o.from, to: o.to, th: fill(ov.th || ev.th), en: fill(ov.en || ev.en, 1), msgTh: fill(ov.msgTh || m[0]), msgEn: fill(ov.msgEn || m[1], 1), photo: ov.photo || "", seal: z[2] };
  if (ev.royal) out.royal = { ...ev.royal, ...(ov.royal || {}), date: thaiDate(o.from, true) };
  else { out.pal = pick(ev.pal, o.year); out.rain = ev.rain.length > 2 ? ev.rain.filter((_, i) => i !== o.year % ev.rain.length || ev.rain.length < 3) : ev.rain; }
  return out;
}
