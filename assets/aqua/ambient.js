/* AQUA SPLASH — light ambient background: underwater caustics + drifting glass particles.   v1.0.0
   Raw WebGL, one fullscreen triangle, ~1 draw call. Used by /MyCourse/ and portfolio sub-pages.
   Mirrored to ai2026/assets/aqua/ by build/sync_aqua_theme.py — edit the portfolio copy only.
   Behaviour: DPR capped, paused when the tab is hidden, single still frame for reduced motion,
   static CSS fallback when WebGL is unavailable. */
(function () {
  "use strict";
  var AQ = window.AQ || {};
  var tier = AQ.tier || (matchMedia("(prefers-reduced-motion: reduce)").matches ? "static" : "lite");

  function fallback() {
    if (document.querySelector(".aq-bg-static")) return;
    var d = document.createElement("div"); d.className = "aq-bg-static"; d.setAttribute("aria-hidden", "true");
    document.body.prepend(d);
  }

  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "precision mediump float;",
    "uniform vec2 uRes;uniform float uTime,uTheme,uScroll;uniform vec2 uPtr;",
    "#define TAU 6.2831853",
    "float caustic(vec2 uv,float time){",
    "  vec2 p=mod(uv*TAU,TAU)-250.;vec2 i=p;float c=1.;float inten=.005;",
    "  for(int n=0;n<4;n++){float t=time*(1.-(3.5/float(n+1)));",
    "    i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));",
    "    c+=1./length(vec2(p.x/(sin(i.x+t)/inten),p.y/(cos(i.y+t)/inten)));}",
    "  c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}",
    "float h1(float n){return fract(sin(n*127.1)*43758.5453);}",
    "void main(){",
    "  vec2 frag=gl_FragCoord.xy;vec2 uv=frag/uRes.y;float asp=uRes.x/uRes.y;",
    "  vec2 par=vec2(uPtr.x*.02,-uScroll*.2/uRes.y+uPtr.y*.015);",            /* layer 0 parallax: 0.2x scroll */
    "  vec2 cuv=(uv+par)*vec2(1.05,1.25);",
    "  float c=caustic(cuv*.85,uTime*.32)*.85+caustic(cuv*1.6+3.7,uTime*.22)*.35;",
    "  float top=smoothstep(-.2,1.1,frag.y/uRes.y);",
    "  vec3 dA=mix(vec3(.024,.075,.102),vec3(.047,.133,.176),top);",
    /* light "Pearl Lagoon": pearl -> mist with slow aqua / blush / periwinkle colour fields */
    "  vec3 lA=mix(vec3(.929,.961,.953),vec3(.976,.969,.949),top);",
    "  float s1=sin(uTime*.05),s2=cos(uTime*.04);",
    "  vec2 qa=uv-vec2(asp*(.82+.05*s1),.95+.05*s2),qb=uv-vec2(asp*(.06+.05*s2),.06+.06*s1),qc=uv-vec2(asp*(.02+.04*s1),.6);",
    "  lA=mix(lA,vec3(.66,.87,.88),.55*exp(-dot(qa,qa)*2.2));",
    "  lA=mix(lA,vec3(.96,.80,.78),.45*exp(-dot(qb,qb)*2.6));",
    "  lA=mix(lA,vec3(.80,.85,.93),.38*exp(-dot(qc,qc)*3.0));",
    "  lA+=vec3(1.,.99,.97)*c*(.08+.20*exp(-dot(qa,qa)*1.4));",
    "  vec3 base=mix(dA,lA,uTheme);",
    "  vec2 g=vec2(asp*.78,1.05)-uv;float glow=exp(-dot(g,g)*1.6);",
    "  base+=vec3(.52,.81,.82)*.16*glow*(1.-uTheme);",
    "  base+=vec3(.52,.81,.82)*.30*c*(.35+.65*top)*(1.-uTheme);",
    "  float bub=0.;float spec=0.;",
    "  for(int k=0;k<14;k++){float fk=float(k);",
    "    float r=mix(.012,.05,h1(fk+3.1));float sp=mix(.012,.04,h1(fk+9.7));",
    "    float x=fract(h1(fk)+.03*sin(uTime*.2+fk))*asp;",
    "    float y=fract(h1(fk+1.3)+uTime*sp+uScroll*.35/uRes.y)*1.3-.15;",
    "    vec2 pp=vec2(x+uPtr.x*.03*(1.+fk*.05),y);float d=length(uv-pp)/r;",
    "    bub+=smoothstep(1.,.86,d)*smoothstep(.55,.97,d)*.55+smoothstep(1.,.0,d)*.05;",
    "    spec+=smoothstep(.32,.0,length(uv-pp-vec2(-.35,.35)*r)/r);}",
    "  vec3 bc=mix(vec3(.72,.95,.96),vec3(.42,.70,.73),uTheme);",
    "  base+=bc*bub*mix(.35,.22,uTheme)+vec3(1.)*spec*.35;",
    "  float vig=smoothstep(1.35,.3,length((frag/uRes-.5)*vec2(1.,.9)));",
    "  base*=mix(.82,1.,mix(vig,1.,uTheme*.7));",
    "  gl_FragColor=vec4(base,1.);}"
  ].join("\n");

  function start() {
    var cv = document.querySelector("canvas.aq-bg");
    if (!cv) { cv = document.createElement("canvas"); cv.className = "aq-bg"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv); }
    var gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) { cv.remove(); fallback(); return; }
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) { cv.remove(); fallback(); return; }
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); fallback(); return; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["uRes", "uTime", "uTheme", "uScroll", "uPtr"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

    var dprCap = tier === "full" ? 1.5 : 1, scale = tier === "full" ? 1 : .75;
    function resize() {
      var d = Math.min(window.devicePixelRatio || 1, dprCap) * scale;
      cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.uRes, cv.width, cv.height);
    }
    resize(); addEventListener("resize", resize);

    var themeT = (document.documentElement.dataset.theme === "light") ? 1 : 0, theme = themeT;
    addEventListener("aq:theme", function (e) { themeT = e.detail === "light" ? 1 : 0; if (tier === "static") { theme = themeT; frame(performance.now()); } });
    var ptr = [0, 0], ptrT = [0, 0];
    addEventListener("pointermove", function (e) { ptrT[0] = e.clientX / innerWidth * 2 - 1; ptrT[1] = e.clientY / innerHeight * 2 - 1; }, { passive: true });

    var raf = 0, t0 = performance.now(), last = 0, minDt = tier === "full" ? 0 : 1000 / 30;
    function frame(now) {
      if (now - last < minDt) { raf = requestAnimationFrame(frame); return; }
      last = now;
      theme += (themeT - theme) * .08; ptr[0] += (ptrT[0] - ptr[0]) * .05; ptr[1] += (ptrT[1] - ptr[1]) * .05;
      var d = Math.min(window.devicePixelRatio || 1, dprCap) * scale;
      gl.uniform1f(U.uTime, tier === "static" ? 12.0 : (now - t0) / 1000);
      gl.uniform1f(U.uTheme, theme); gl.uniform1f(U.uScroll, window.scrollY * d); gl.uniform2f(U.uPtr, ptr[0], -ptr[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (tier !== "static") raf = requestAnimationFrame(frame);
    }
    if (tier === "static") { frame(performance.now()); addEventListener("resize", function () { frame(performance.now()); }); return; }
    raf = requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) cancelAnimationFrame(raf); else { last = 0; raf = requestAnimationFrame(frame); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
