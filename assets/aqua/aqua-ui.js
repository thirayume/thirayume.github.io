/* AQUA SPLASH — shared UI behaviour (theme, tilt/sheen, switcher, menu, reveal, sound)   v1.0.0
   Mirrored to ai2026/assets/aqua/ by build/sync_aqua_theme.py — edit the portfolio copy only.
   Plain script (no module). Exposes window.AQ. */
(function () {
  "use strict";
  var root = document.documentElement;
  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var AQ = window.AQ = window.AQ || {};

  /* ---- quality tier: full | lite | static ---- */
  // GPU name (WebGL debug info) — older Intel UHD/HD/Iris iGPUs and software renderers can't hold 60fps with the
  // full-screen glass + backdrop blur, so they start in "lite". Chrome on dual-GPU laptops usually runs on the iGPU.
  AQ.gpu = (function () {
    try {
      var c = document.createElement("canvas"), g = c.getContext("webgl");
      if (!g) return "";
      var d = g.getExtension("WEBGL_debug_renderer_info"), r = String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER) || "");
      var l = g.getExtension("WEBGL_lose_context"); l && l.loseContext();
      return r;
    } catch (e) { return ""; }
  })();
  var WEAK_GPU = /SwiftShader|llvmpipe|Basic Render|Microsoft Basic|Intel.{0,24}?(UHD|HD Graphics|Iris)|Mali|Adreno|PowerVR/i;
  AQ.tier = (function () {
    if (mqReduce.matches) return "static";
    // manual override: ?fx=full|lite|static (remembered), ?fx=auto clears it
    var q = (location.search.match(/[?&]fx=(full|lite|static|auto)\b/) || [])[1];
    try { if (q === "auto") localStorage.removeItem("aq-fx"); else if (q) localStorage.setItem("aq-fx", q); } catch (e) {}
    var forced = null; try { forced = localStorage.getItem("aq-fx"); } catch (e) {}
    if (forced) return forced;
    // the 3D scene stepped itself down on an earlier visit (slow frames) — start light for a few days
    try { if (+localStorage.getItem("aq-fx-slow") > Date.now() - 3 * 864e5) return "lite"; } catch (e) {}
    var mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
    if (coarse || window.innerWidth < 820 || mem < 4 || cores <= 4 || WEAK_GPU.test(AQ.gpu)) return "lite";
    return "full";
  })();
  if (AQ.tier !== "full") root.classList.add("aq-lite");
  root.classList.add("aq-tier-" + AQ.tier);

  /* ---- theme (shared key "theme" across / and /MyCourse/) ---- */
  AQ.getTheme = function () { return root.dataset.theme || localStorage.getItem("theme") || "dark"; };
  AQ.setTheme = function (t) {
    root.dataset.theme = t; localStorage.setItem("theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === "light" ? "#F2FAFB" : "#06131A";
    document.querySelectorAll("[data-aq-theme]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(t === "light"));
      b.title = t === "light" ? "Dark mode" : "Light mode";
    });
    window.dispatchEvent(new CustomEvent("aq:theme", { detail: t }));
  };
  AQ.setTheme(AQ.getTheme());
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-aq-theme]");
    if (b) { AQ.setTheme(AQ.getTheme() === "light" ? "dark" : "light"); AQ.sfx && AQ.sfx("tick"); }
  });

  /* ---- mobile menu + sub-site switcher ---- */
  document.addEventListener("click", function (e) {
    var burger = e.target.closest("[data-aq-burger]");
    if (burger) {
      var nav = document.getElementById(burger.getAttribute("aria-controls"));
      var open = nav.classList.toggle("is-open"); burger.setAttribute("aria-expanded", String(open)); return;
    }
    if (e.target.closest(".aq-nav a")) {
      document.querySelectorAll(".aq-nav.is-open").forEach(function (n) { n.classList.remove("is-open"); });
      document.querySelectorAll("[data-aq-burger]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    }
    var sw = e.target.closest("[data-aq-switcher-btn]");
    document.querySelectorAll(".aq-switcher.is-open").forEach(function (s) {
      if (!sw || !s.contains(sw)) { s.classList.remove("is-open"); s.querySelector("[data-aq-switcher-btn]").setAttribute("aria-expanded", "false"); }
    });
    if (sw) {
      var box = sw.closest(".aq-switcher"), o = box.classList.toggle("is-open");
      sw.setAttribute("aria-expanded", String(o));
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".aq-switcher.is-open,.aq-nav.is-open").forEach(function (s) { s.classList.remove("is-open"); });
  });

  /* ---- glass tilt ±4deg + specular sheen (pointer devices only) ---- */
  AQ.bindTilt = function (scope) {
    if (coarse || AQ.tier === "static") return;
    (scope || document).querySelectorAll("[data-aq-tilt]:not([data-aq-tilt-bound])").forEach(function (el) {
      el.setAttribute("data-aq-tilt-bound", "");
      var max = parseFloat(el.getAttribute("data-aq-tilt")) || 4, raf = 0;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.classList.add("is-tilting");
          el.style.setProperty("--ry", ((x - .5) * 2 * max).toFixed(2) + "deg");
          el.style.setProperty("--rx", ((.5 - y) * 2 * max).toFixed(2) + "deg");
          el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
          el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
      });
      el.addEventListener("pointerenter", function () { AQ.sfx && AQ.sfx("hover"); });
      el.addEventListener("pointerleave", function () {
        cancelAnimationFrame(raf); el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
      });
    });
  };

  /* ---- reveal on scroll ---- */
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: "0px 0px -6% 0px" }) : null;
  AQ.observe = function (scope) {
    (scope || document).querySelectorAll(".aq-reveal:not(.is-in)").forEach(function (n) { io ? io.observe(n) : n.classList.add("is-in"); });
  };

  /* ---- top bar active link by section ---- */
  AQ.trackSections = function (links) {
    if (!("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { var id = (a.getAttribute("href") || "").split("#")[1]; if (id && document.getElementById(id)) map[id] = a; });
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("is-active"); });
        var a = map[e.target.id]; if (a) a.classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { obs.observe(document.getElementById(id)); });
  };

  /* ---- synthesized water / chime micro-feedback (muted by default) ---- */
  var ctx = null, master = null, lastHover = 0;
  AQ.soundOn = localStorage.getItem("aq-sound") === "on";
  function ensure() {
    if (ctx) return ctx;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ctx = new C(); master = ctx.createGain(); master.gain.value = .22;
    var delay = ctx.createDelay(), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    delay.delayTime.value = .19; fb.gain.value = .28; lp.type = "lowpass"; lp.frequency.value = 3200;
    master.connect(ctx.destination); master.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(ctx.destination);
    return ctx;
  }
  function tone(f, t0, dur, vol, type, glideTo) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur * .6);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .05);
  }
  AQ.sfx = function (kind) {
    if (!AQ.soundOn || !ensure()) return;
    if (ctx.state === "suspended") ctx.resume();
    var t = ctx.currentTime;
    if (kind === "hover") { if (t - lastHover < .12) return; lastHover = t; tone(420 + Math.random() * 80, t, .16, .05, "sine", 980); }
    else if (kind === "splash") { tone(880, t, 1.4, .09); tone(1318.5, t + .03, 1.2, .06); tone(1760 * (1 + Math.random() * .01), t + .07, .9, .03); tone(300, t, .25, .07, "sine", 900); }
    else { tone(1200, t, .12, .04); }
  };
  AQ.setSound = function (on, silent) {
    AQ.soundOn = on; localStorage.setItem("aq-sound", on ? "on" : "off");
    document.querySelectorAll("[data-aq-sound]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(on)); b.title = on ? "Mute sound" : "Enable sound";
      b.innerHTML = on
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
    });
    if (on && !silent) AQ.sfx("tick");
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-aq-sound]"); if (b) AQ.setSound(!AQ.soundOn);
  });

  function boot() {
    if (document.querySelector("[data-aq-sound]")) AQ.setSound(AQ.soundOn, true);
    AQ.setTheme(AQ.getTheme());
    AQ.bindTilt(); AQ.observe();
    var bar = document.querySelector(".aq-topbar");
    if (bar) { var on = function () { bar.classList.toggle("is-scrolled", window.scrollY > 24); }; on(); window.addEventListener("scroll", on, { passive: true }); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
