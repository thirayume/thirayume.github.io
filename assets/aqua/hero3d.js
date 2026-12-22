/* AQUA SPLASH — hero liquid-glass scene (three.js r188, ES module, lazy-loaded by index.html)
 *
 *  back canvas  #aq-back (fixed, behind everything)
 *    L0  caustic water shader + cursor/click ripples, 0.2x scroll parallax
 *    L1  liquid-glass ribbons wrapped around the portrait, 0.5x scroll parallax
 *        torus-knot glass sculpture (transmission + dispersion + aqua attenuation + fresnel rim),
 *        curl-noise micro-droplets, procedural PMREM studio environment, cursor-tracking specular light,
 *        spring-damped pointer tilt, click shockwave + droplet scatter, scroll-linked camera spline
 *        Hero -> Story -> Journey -> About -> Projects -> Hubs -> Contact
 *  L3 foreground droplets/bokeh are CSS (.hero__drops) — a single WebGL context keeps frame times flat
 *  Tiers (window.AQ.tier): full = everything · lite = no transmission, lower DPR, 30fps · static = not loaded
 */
import * as THREE from "three";

const AQ = window.AQ || {};
const TIER = AQ.tier || "lite";
const FULL = TIER === "full";
const COARSE = matchMedia("(pointer: coarse)").matches;
const $ = (s) => document.querySelector(s);
const backCv = $("#aq-back"), frontCv = null, hero = $("#hero"), portrait = $("#portrait");

function webgl2Ok() { try { return !!document.createElement("canvas").getContext("webgl2"); } catch (e) { return false; } }
if (!backCv || TIER === "static" || !webgl2Ok()) {
  backCv && backCv.remove(); frontCv && frontCv.remove();
  throw new Error("WebGL2 unavailable or static tier");
}

const isLight = () => document.documentElement.dataset.theme === "light";
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

/* ------------------------------------------------------------------ shared GLSL */
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
`;

/* ------------------------------------------------------------------ helpers */
function studioEnvironment(renderer, light) {
  // procedural "studio": teal gradient dome + soft boxes -> PMREM (no HDR download)
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: light
      ? "varying vec3 vP;void main(){float y=vP.y*.5+.5;vec3 c=mix(vec3(.10,.20,.26),vec3(.86,.93,.93),smoothstep(.04,.40,y));" +
        "c=mix(c,vec3(1.08,1.06,1.03),smoothstep(.62,1.,y));c+=vec3(1.)*pow(max(vP.y,0.),8.)*1.4;gl_FragColor=vec4(c,1.);}"
      : "varying vec3 vP;void main(){float y=vP.y*.5+.5;vec3 c=mix(vec3(.004,.02,.03),vec3(.10,.30,.34),smoothstep(.15,1.,y));" +
        "c+=vec3(.45,.85,.9)*pow(max(vP.y,0.),10.)*1.6;c+=vec3(.2,.5,.55)*pow(max(-vP.z,0.),6.)*.4;gl_FragColor=vec4(c,1.);}"
  }));
  s.add(dome);
  const box = (w, h, x, y, z, k, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(18, 5, 0, 15, 6, light ? 4.0 : 6.0, "#ffffff");
  box(5, 16, -17, 3, 5, light ? 2.4 : 3.6, light ? "#85CED1" : "#B8F2F5");
  box(5, 14, 17, 4, -3, light ? 2.0 : 2.6, light ? "#EDAFAD" : "#85CED1");
  box(22, 2.5, 0, -11, 13, .7, "#85CED1");
  box(4, 4, 8, 6, 16, 3.0, "#ffffff");
  if (light) { box(6, 18, -12, 0, -14, .35, "#13293D"); box(3, 12, 14, -2, 12, .4, "#13293D"); }   // dark flags = crisp glass edges
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, .025).texture;
  pm.dispose();
  s.traverse((o) => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); });
  return tex;
}

const RIM_DARK = new THREE.Color("#85CED1"), RIM_LIGHT = new THREE.Color("#4E8A89");
const shared = {
  uTime: { value: 0 }, uShockT: { value: 99 }, uShockPos: { value: new THREE.Vector3() },
  uRim: { value: RIM_DARK.clone() }, uRimK: { value: 1.0 }, uRimMode: { value: 0 },
};
/** MeshPhysicalMaterial + noise displacement / shockwave / ribbon wave + fresnel rim */
function glassMaterial(params, kind) {
  const m = new THREE.MeshPhysicalMaterial(params);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared);
    let disp = "";
    if (kind === "blob") disp = `
      float nz = snoise(position*1.05 + vec3(0., uTime*.26, uTime*.15));
      float sd = distance(position, uShockPos);
      float sw = sin(sd*8.5 - uShockT*15.)*exp(-uShockT*2.3)*exp(-sd*.65);
      transformed += normal*(nz*.10 + sw*.16);`;
    else if (kind === "ribbon") disp = `
      float env = sin(3.14159*aT);
      transformed += vec3(sin(aT*11.-uTime*1.5), cos(aT*7.-uTime*1.1)*.7, sin(aT*5.+uTime*.9)*.6)*.045*env;
      transformed += normal*snoise(position*2.4+vec3(uTime*.4))*.012;`;
    sh.vertexShader = "uniform float uTime,uShockT;uniform vec3 uShockPos;\n" + (kind === "ribbon" ? "attribute float aT;\n" : "") + NOISE +
      sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + disp);
    sh.fragmentShader = "uniform vec3 uRim;uniform float uRimK,uRimMode;\n" + sh.fragmentShader.replace("#include <dithering_fragment>",
      "float aqFr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.4);\n" +
      "gl_FragColor.rgb=mix(gl_FragColor.rgb+uRim*aqFr*uRimK*.55,mix(gl_FragColor.rgb,uRim,clamp(aqFr*uRimK*" + (kind === "ribbon" ? ".3" : "1.") + ",0.,.45)),uRimMode);\n#include <dithering_fragment>");
  };
  m.customProgramCacheKey = () => "aq-" + kind + (params.transmission ? "-t" : "-o");
  return m;
}
function glassParams(extra, full = FULL) {
  return full
    ? Object.assign({ color: 0xffffff, metalness: 0, roughness: .05, transmission: 1, thickness: 1.1, ior: 1.33, dispersion: 4.5,
        attenuationColor: new THREE.Color("#85CED1"), attenuationDistance: 5.5, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: .05,
        iridescence: .18, iridescenceIOR: 1.3, envMapIntensity: 1.3 }, extra)
    : Object.assign({ color: new THREE.Color("#c9eef0"), metalness: .1, roughness: .06, transparent: true, opacity: .6,
        clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.7 }, extra);
}

/** tapered tube along a Catmull-Rom spline, with per-vertex aT (0..1) for the wave */
function ribbonGeometry(points, R, segs, radial) {
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", .5);
  const fr = curve.computeFrenetFrames(segs, false);
  const pos = [], nor = [], at = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, P = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i];
    const r = R * Math.pow(Math.sin(Math.PI * t), .65) * (.75 + .25 * Math.sin(t * 13.0)) + .0015;
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nz = c * N.z + s * B.z;
      pos.push(P.x + r * nx, P.y + r * ny, P.z + r * nz); nor.push(nx, ny, nz); at.push(t);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = (i + 1) * (radial + 1) + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(at, 1));
  g.setIndex(idx);
  return g;
}

/* divergence-free curl of a sine potential field (cheap "curl noise" for droplets) */
function curl(x, y, z, t, out) {
  out.x = -1.4 * Math.sin(1.4 * y + .4 * t) - 1.1 * Math.cos(1.1 * z + .8 * t);
  out.y = -0.9 * Math.sin(0.9 * z - .6 * t) - 0.9 * Math.cos(0.9 * x - .7 * t);
  out.z = -1.2 * Math.sin(1.2 * x + .5 * t) - 1.3 * Math.cos(1.3 * y + t);
  return out;
}

/* ================================================================== BACK SCENE */
const renderer = new THREE.WebGLRenderer({ canvas: backCv, antialias: FULL, alpha: false, powerPreference: FULL ? "high-performance" : "low-power" });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
// perf: the transmission pass (scene re-rendered behind the glass) runs at half resolution
if ("transmissionResolutionScale" in renderer) renderer.transmissionResolutionScale = FULL ? .5 : 1;
const DPR_MAX = FULL ? 1.5 : 1.25;
let dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
renderer.setPixelRatio(dpr);

const scene = new THREE.Scene();
const FOV = 35;
const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, .1, 220);
scene.add(camera);
const ENV = { dark: studioEnvironment(renderer, false), light: studioEnvironment(renderer, true) };
scene.environment = isLight() ? ENV.light : ENV.dark;

/* L0 — caustic background plane glued to the camera */
const RIPS = 8;
const bgU = {
  uTime: { value: 0 }, uAspect: { value: 1 }, uScroll: { value: 0 }, uTheme: { value: isLight() ? 1 : 0 },
  uPtr: { value: new THREE.Vector2() }, uRip: { value: Array.from({ length: RIPS }, () => new THREE.Vector4(0, 0, -99, 0)) },
};
// rendered at reduced resolution into bgRT, then used as scene.background (also seen through the glass)
const BG_SCALE = FULL ? .5 : .4;
const bgRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, type: THREE.HalfFloatType });
bgRT.texture.colorSpace = THREE.LinearSRGBColorSpace;
const bgScene = new THREE.Scene(), bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: bgU, depthWrite: false, toneMapped: false,
  vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader: /* glsl */`
    uniform float uTime,uAspect,uScroll,uTheme;uniform vec2 uPtr;uniform vec4 uRip[${RIPS}];varying vec2 vUv;
    #define TAU 6.2831853
    float caustic(vec2 uv,float time){
      vec2 p=mod(uv*TAU,TAU)-250.;vec2 i=p;float c=1.;float inten=.005;
      for(int n=0;n<4;n++){float t=time*(1.-(3.5/float(n+1)));
        i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));
        c+=1./length(vec2(p.x/(sin(i.x+t)/inten),p.y/(cos(i.y+t)/inten)));}
      c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
    void main(){
      vec2 uv=vUv;vec2 p=vec2(uv.x*uAspect,uv.y);
      vec2 disp=vec2(0.);float ring=0.;
      for(int k=0;k<${RIPS};k++){vec4 r=uRip[k];float age=uTime-r.z;if(age<0.||age>3.2)continue;
        vec2 d=p-vec2(r.x*uAspect,r.y);float dist=length(d);float rad=age*.38;
        float w=exp(-pow((dist-rad)*16.,2.))*exp(-age*1.35)*r.w;
        disp+=d/(dist+1e-4)*w*.03;ring+=w;}
      vec2 cuv=(p+disp+vec2(uPtr.x*.015,-uScroll*.2+uPtr.y*.01))*vec2(1.05,1.25);
      float c=caustic(cuv*.85,uTime*.3)*.85+caustic(cuv*1.6+3.7,uTime*.2)*.35;
      float top=smoothstep(-.2,1.1,uv.y);
      vec3 dA=mix(vec3(.024,.075,.102),vec3(.047,.133,.176),top);
      // light "Pearl Lagoon": pearl -> mist, with slow aqua / blush / periwinkle colour fields
      vec3 lA=mix(vec3(.929,.961,.953),vec3(.976,.969,.949),top);
      float s1=sin(uTime*.05),s2=cos(uTime*.04);
      vec2 qa=p-vec2(uAspect*(.80+.05*s1),.86+.05*s2),qb=p-vec2(uAspect*(.08+.05*s2),.10+.06*s1),qc=p-vec2(uAspect*(.02+.04*s1),.62);
      lA=mix(lA,vec3(.66,.87,.88),.62*exp(-dot(qa,qa)*2.2));
      lA=mix(lA,vec3(.96,.80,.78),.50*exp(-dot(qb,qb)*2.6));
      lA=mix(lA,vec3(.80,.85,.93),.42*exp(-dot(qc,qc)*3.0));
      lA+=vec3(1.,.99,.97)*c*(.10+.22*exp(-dot(qa,qa)*1.4));
      vec3 base=mix(dA,lA,uTheme);
      vec2 g=vec2(uAspect*.74,.92)-p;base+=vec3(.52,.81,.82)*.16*exp(-dot(g,g)*1.5)*(1.-uTheme);
      base+=vec3(.52,.81,.82)*.30*c*(.35+.65*top)*(1.-uTheme);
      base+=mix(vec3(.72,.95,.96),vec3(.18,.43,.47),uTheme)*ring*.16;
      float vig=smoothstep(1.35,.3,length((uv-.5)*vec2(1.,.9)));base*=mix(.82,1.,mix(vig,1.,uTheme*.7));
      gl_FragColor=vec4(pow(base,vec3(2.2)),1.);
    }`,
}));
bg.frustumCulled = false;
bgScene.add(bg);
scene.background = bgRT.texture;

/* cursor-tracking specular light (child of the camera) */
const spec = new THREE.PointLight(0xdffcff, FULL ? 70 : 50, 0, 2);
spec.position.set(2, 2, -3);
camera.add(spec);
const fill = new THREE.DirectionalLight(0xb8f2f5, .6); fill.position.set(-3, 4, 5); scene.add(fill);

/* sculpture: liquid-glass torus knot (outer = pointer spring tilt, inner = idle spin) */
const tiltG = new THREE.Group(), spinG = new THREE.Group();
tiltG.add(spinG); scene.add(tiltG);
const blob = new THREE.Mesh(new THREE.TorusKnotGeometry(1, .36, FULL ? 220 : 140, FULL ? 34 : 20, 2, 3), glassMaterial(glassParams(), "blob"));
spinG.add(blob);
const SCULPT_SCALE = .5;
tiltG.scale.setScalar(.001);

/* curl-noise micro-droplets around the sculpture */
const DROPS = FULL ? 40 : 24;
const dropMat = glassMaterial(FULL
  ? { color: 0xffffff, metalness: 0, roughness: .02, transmission: 1, thickness: .5, ior: 1.33, attenuationColor: new THREE.Color("#B8F2F5"), attenuationDistance: 1.5, envMapIntensity: 1.5, clearcoat: 1 }
  : { color: new THREE.Color("#dff7f8"), metalness: .05, roughness: .04, transparent: true, opacity: .7, envMapIntensity: 1.8, clearcoat: 1 }, "drop");
const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, FULL ? 2 : 1), dropMat, DROPS);
drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
drops.frustumCulled = false;
scene.add(drops);
const D = Array.from({ length: DROPS }, () => {
  const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = .95 + Math.random() * 1.15;
  const s = Math.sqrt(1 - u * u);
  return { p: new THREE.Vector3(r * s * Math.cos(th), r * u * .75, r * s * Math.sin(th) * .8), v: new THREE.Vector3(), s: .014 + Math.pow(Math.random(), 2.4) * .045, home: r };
});

/* L1 — ribbons around the portrait (camera space, 0.5x scroll parallax) */
const ribbonG = new THREE.Group();
camera.add(ribbonG);
const ribbonMat = glassMaterial(glassParams({ thickness: .6, attenuationDistance: 1.6 }), "ribbon");
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ribA = new THREE.Mesh(ribbonGeometry([V(-.36, -.52, .1), V(-.41, -.37, .3), V(-.28, -.22, .4), V(-.04, -.15, .3), V(.25, -.05, -.1), V(.41, .11, -.3), V(.44, .32, .05), V(.35, .46, .2), V(.42, .58, .1)], .030, FULL ? 260 : 140, FULL ? 16 : 10), ribbonMat);
const ribB = new THREE.Mesh(ribbonGeometry([V(.28, -.46, .2), V(.44, -.32, .1), V(.50, -.12, -.1), V(.44, .0, .1), V(.49, .08, .2)], .016, FULL ? 160 : 90, FULL ? 12 : 8), ribbonMat);
ribbonG.add(ribA, ribB);

/* ------------------------------------------------------------------ layout mapping */
const RIB_DEPTH = 12;     // camera-space depth of the ribbon layer
let W = innerWidth, H = innerHeight, ppuRib = 1, portraitDoc = null, heroKey = { sx: .55, sy: .45 };
const keys = [];          // camera spline keys (scroll-linked)
function tanHalf() { return Math.tan(THREE.MathUtils.degToRad(FOV / 2)); }
let sizedFor = "";
function measure() {
  W = innerWidth; H = innerHeight;
  // perf: resizing reallocates GPU buffers (a visible hitch) — only do it when the viewport or DPR really changed,
  // not every time the page height changes (lazy images, pagers)
  const sig = W + "x" + H + "@" + dpr;
  if (sig !== sizedFor) {
    sizedFor = sig;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    bgRT.setSize(Math.max(2, Math.round(W * dpr * BG_SCALE)), Math.max(2, Math.round(H * dpr * BG_SCALE)));
  }
  bgU.uAspect.value = camera.aspect;
  ppuRib = H / (2 * RIB_DEPTH * tanHalf());
  const sy = window.scrollY;
  if (portrait) {
    const r = portrait.getBoundingClientRect();
    portraitDoc = { cx: r.left + r.width / 2, cy: r.top + sy + r.height * .5, w: r.width, h: r.height, top: r.top + sy };
    // sculpture sits up-right of the head (partly behind the portrait = L1 behind L2)
    const px = Math.min(W - 120, r.left + r.width * (W < 821 ? .84 : .86)), py = r.top + sy + r.height * (W < 821 ? .1 : .14);
    heroKey = { sx: px / W * 2 - 1, sy: -(py / H * 2 - 1) };
  }
  const ids = ["hero", "story", "services", "projects", "journey", "about", "hubs", "contact"];
  const M = W < 821 ? 2.1 : 1;
  const preset = {
    hero: { sx: heroKey.sx, sy: heroKey.sy, d: 10 * (W < 821 ? 1.9 : 1), az: 0, el: 0 },
    story: { sx: .74, sy: -.42, d: 14 * M, az: .5, el: .12 },        // drifts down-right behind the manifesto
    services: { sx: .86, sy: .58, d: 13 * M, az: 1.1, el: .2 },        // rises to the upper-right margin beside the role cards
    journey: { sx: .97, sy: -.92, d: 21 * M, az: -.7, el: -.1 },     // sinks far down-right (small) so the era art reads clearly
    about: { sx: .80, sy: .56, d: 11.5 * M, az: .8, el: .22 },
    projects: { sx: .84, sy: -.52, d: 12 * M, az: -.9, el: -.15 },
    hubs: { sx: .78, sy: .50, d: 11 * M, az: 1.5, el: .32 },
    contact: { sx: .80, sy: .30, d: 10.5 * M, az: 2.6, el: .1 },
  };
  keys.length = 0;
  let last = -1;
  ids.forEach((id, i) => {
    const el = document.getElementById(id); if (!el) return;
    let y = i === 0 ? 0 : el.getBoundingClientRect().top + sy - H * .35;
    y = Math.max(y, last + 1); last = y;
    keys.push(Object.assign({ y }, preset[id]));
  });
}
const PARAMS = ["sx", "sy", "d", "az", "el"];
function cr(p0, p1, p2, p3, t) { // Catmull-Rom scalar spline
  const t2 = t * t, t3 = t2 * t;
  return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
const camNow = { sx: .5, sy: .4, d: 10, az: 0, el: 0 }, camTarget = Object.assign({}, camNow);
function splineAt(scroll) {
  if (!keys.length) return;
  let i = 0;
  while (i < keys.length - 1 && scroll >= keys[i + 1].y) i++;
  if (i >= keys.length - 1) { PARAMS.forEach((k) => camTarget[k] = keys[keys.length - 1][k]); return; }
  const a = keys[i], b = keys[i + 1], t = smooth(clamp((scroll - a.y) / (b.y - a.y), 0, 1));
  const p0 = keys[Math.max(0, i - 1)], p3 = keys[Math.min(keys.length - 1, i + 2)];
  PARAMS.forEach((k) => camTarget[k] = cr(p0[k], a[k], b[k], p3[k], t));
}
const _dir = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function placeCamera(c) {
  _dir.set(Math.sin(c.az) * Math.cos(c.el), Math.sin(c.el), Math.cos(c.az) * Math.cos(c.el));
  _f.copy(_dir).negate();
  _r.crossVectors(_f, UP).normalize(); _u.crossVectors(_r, _f);
  const hh = c.d * tanHalf(), hw = hh * camera.aspect;
  camera.position.copy(_dir).multiplyScalar(c.d).addScaledVector(_r, -c.sx * hw).addScaledVector(_u, -c.sy * hh);
  camera.up.copy(_u);
  camera.lookAt(_f.add(camera.position));
}

/* ------------------------------------------------------------------ input */
const ptr = new THREE.Vector2(), ptrN = new THREE.Vector2(), lastRip = { x: -1e4, y: -1e4, t: 0 };
let ripI = 0;
function addRipple(nx, ny, strength) { // nx/ny in 0..1 screen uv (y up)
  bgU.uRip.value[ripI % RIPS].set(nx, ny, bgU.uTime.value, strength); ripI++;
}
if (!COARSE) addEventListener("pointermove", (e) => {
  ptrN.set(e.clientX / W * 2 - 1, -(e.clientY / H * 2 - 1));
  const now = performance.now(), dx = e.clientX - lastRip.x, dy = e.clientY - lastRip.y;
  if (now - lastRip.t > 110 && dx * dx + dy * dy > 1600) {
    lastRip.x = e.clientX; lastRip.y = e.clientY; lastRip.t = now;
    addRipple(e.clientX / W, 1 - e.clientY / H, .35);
  }
}, { passive: true });

const ray = new THREE.Raycaster(), _cp = new THREE.Vector3(), _tmp = new THREE.Vector3();
addEventListener("click", (e) => {
  if (e.target.closest("a,button,input,textarea,select,label,summary,[data-aq-tilt],.lightbox,.aq-topbar")) return;
  const nx = e.clientX / W, ny = 1 - e.clientY / H;
  addRipple(nx, ny, 1.15);
  ray.setFromCamera(new THREE.Vector2(nx * 2 - 1, ny * 2 - 1), camera);
  const hit = ray.intersectObject(blob, false)[0];
  if (hit) { shared.uShockPos.value.copy(blob.worldToLocal(hit.point.clone())); shared.uShockT.value = 0; }
  // scatter droplets away from the ray
  ray.ray.closestPointToPoint(tiltG.position, _cp);
  for (const d of D) {
    _tmp.copy(d.p).sub(_cp); const l2 = Math.max(.25, _tmp.lengthSq());
    d.v.addScaledVector(_tmp.normalize(), (hit ? .16 : .08) / l2);
  }
  front && front.scatter(e.clientX, e.clientY);
  AQ.sfx && AQ.sfx(hit ? "splash" : "hover");
});

addEventListener("aq:theme", () => { applyTheme(); });
function applyTheme() {
  const L = isLight();
  shared.uRim.value.copy(L ? RIM_LIGHT : RIM_DARK);
  shared.uRimK.value = L ? .55 : 1; shared.uRimMode.value = L ? 1 : 0;
  // ACES turned the pearl background grey; the light look is authored for direct output
  renderer.toneMapping = L ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  spec.intensity = L ? (FULL ? 26 : 20) : (FULL ? 70 : 50);
  fill.color.set(L ? "#fff4ee" : "#b8f2f5");
  scene.environment = L ? ENV.light : ENV.dark;
  new Set([blob.material, ribA.material, ribB.material, drops.material]).forEach((m) => {
    if (m.transmission) {           // full tier: real glass, tinted aqua, a touch of pearl iridescence
      if (m.attenuationColor) m.attenuationColor.set(L ? "#4FAEB4" : (m === drops.material ? "#B8F2F5" : "#85CED1"));
      m.iridescence = L ? .32 : (m === drops.material ? 0 : .18);
      if (m !== blob.material && m !== drops.material) m.envMapIntensity = L ? .75 : 1.3;   // thin ribbons: keep them airy on pearl
    } else {                        // lite tier: no transmission -> tinted, slightly reflective glass
      m.color.set(L ? "#A6DCDF" : (m === drops.material ? "#dff7f8" : "#c9eef0"));
      m.opacity = L ? .78 : (m === drops.material ? .7 : .6);
      m.metalness = L ? .25 : .1;
      if (m !== blob.material && m !== drops.material) m.envMapIntensity = L ? 1.0 : 1.7;
    }
  });
  front && front.theme(L);
}

/* FRONT LAYER: droplets/bokeh are pure CSS now (.hero__drops) — a second WebGL context cost ~4ms/frame */
const front = null;

/* runtime step-down to the lite look, for GPUs that pass detection but can't keep up */
function degrade() {
  if (degraded) return; degraded = true;
  const swap = (mesh, mat) => { const old = mesh.material; mesh.material = mat; if (old !== mat && !swapped.has(old)) { swapped.add(old); old.dispose(); } };
  const swapped = new Set();
  const liteRibbon = glassMaterial(glassParams({}, false), "ribbon");
  swap(blob, glassMaterial(glassParams(undefined, false), "blob"));
  swap(drops, glassMaterial({ color: new THREE.Color("#dff7f8"), metalness: .05, roughness: .04, transparent: true, opacity: .7, envMapIntensity: 1.8, clearcoat: 1 }, "drop"));
  scene.traverse((o) => { if (o.material === ribbonMat) swap(o, liteRibbon); });
  minDt = 1000 / 30;
  applyTheme();
  document.documentElement.classList.add("aq-lite"); AQ.tier = "lite";
  try { localStorage.setItem("aq-fx-slow", String(Date.now())); } catch (e) {}
  console.info("[aqua] slow frames — switched to the lite look");
}

/* ================================================================== LOOP */
const tilt = { x: 0, y: 0, vx: 0, vy: 0 };
let t0 = performance.now(), last = t0, running = true, raf = 0, slowFrames = 0, frameAvg = 16, intro = 0, readyShown = false;
let minDt = FULL ? 0 : 1000 / 30, warm = 0, degraded = !FULL;
let scrollUntil = 0, scrollHold = 1000 / 20;
addEventListener("scroll", () => { scrollUntil = performance.now() + 160; }, { passive: true });
const m4 = new THREE.Matrix4(), cv = new THREE.Vector3();

const lastVars = {};
function setVar(k, v) { if (lastVars[k] !== v) { lastVars[k] = v; portrait.style.setProperty(k, v); } }

function frame(now) {
  raf = requestAnimationFrame(frame);
  const rawDt = now - last;
  if (rawDt < minDt) return;
  // lite: while the page is being scrolled, the full-screen canvas redraw competes with the compositor on weak GPUs —
  // redraw it far less often then, and let the camera glide to the new position once scrolling settles
  const scrolling = now < scrollUntil;
  if (scrolling && degraded && rawDt < scrollHold) return;
  last = now;
  const dt = Math.min(rawDt, 50) / 1000, t = (now - t0) / 1000;
  if (!scrolling || !degraded) frameAvg = lerp(frameAvg, rawDt, .05);

  // adaptive quality (never steps back up — flapping reallocates buffers and stutters):
  // 1) DPR down to 1, 2) if frames are still slow, drop to the lite look (no transmission, no backdrop blur, 30fps)
  if (++warm > 150 && frameAvg > 24 && (dpr > 1 || !degraded)) {
    if (++slowFrames > 90) {
      if (dpr > 1) { dpr = 1; renderer.setPixelRatio(dpr); measure(); } else degrade();
      slowFrames = 0; frameAvg = 16;
    }
  } else slowFrames = 0;

  ptr.lerp(ptrN, .08);
  shared.uTime.value = t; shared.uShockT.value += dt;
  bgU.uTime.value = t; bgU.uPtr.value.copy(ptr);
  const sy = window.scrollY;
  bgU.uScroll.value = sy / H;
  bgU.uTheme.value = lerp(bgU.uTheme.value, isLight() ? 1 : 0, .06);

  // camera spline (damped)
  splineAt(sy);
  PARAMS.forEach((k) => camNow[k] = lerp(camNow[k], camTarget[k], .075));
  placeCamera(camNow);

  // sculpture: entrance, idle morph/spin, spring-damped pointer tilt
  intro = Math.min(1, intro + dt / 1.8);
  const e = 1 - Math.pow(1 - intro, 3), bounce = 1 + Math.sin(intro * Math.PI) * .08;
  tiltG.scale.setScalar(SCULPT_SCALE * e * bounce);
  spinG.rotation.y += dt * .22; spinG.rotation.z = Math.sin(t * .3) * .25;
  tiltG.position.y = Math.sin(t * .8) * .08;
  const tx = -ptr.y * .45, ty = ptr.x * .6;
  tilt.vx += (tx - tilt.x) * .045; tilt.vy += (ty - tilt.y) * .045;
  tilt.vx *= .84; tilt.vy *= .84; tilt.x += tilt.vx; tilt.y += tilt.vy;
  tiltG.rotation.x = tilt.x; tiltG.rotation.y = tilt.y;

  // specular light follows the cursor
  spec.position.set(ptr.x * 7, ptr.y * 4.5, -2.5);

  // droplets: curl-noise drift + spring home + scatter impulses
  for (let i = 0; i < DROPS; i++) {
    const d = D[i];
    curl(d.p.x * .5, d.p.y * .5, d.p.z * .5, t * .6, cv);
    d.v.addScaledVector(cv, .0009);
    const len = d.p.length(); if (len > 0) d.v.addScaledVector(d.p, (d.home - len) / len * .0012);
    d.v.multiplyScalar(.955); d.p.add(d.v);
    const s = d.s * e;
    m4.makeScale(s, s, s).setPosition(d.p.x, d.p.y + tiltG.position.y, d.p.z);
    drops.setMatrixAt(i, m4);
  }
  drops.instanceMatrix.needsUpdate = true;

  // L1 ribbons around the portrait, 0.5x scroll
  if (portraitDoc) {
    const k = portraitDoc.h / ppuRib;                         // portrait height in world units at ribbon depth
    ribbonG.position.set((portraitDoc.cx - W / 2) / ppuRib, -((portraitDoc.cy - sy * .5) - H / 2) / ppuRib, -RIB_DEPTH);
    ribbonG.scale.setScalar(k);
    ribbonG.rotation.set(-ptr.y * .05, ptr.x * .08, Math.sin(t * .25) * .03);
    ribbonG.visible = sy < H * 1.1;
    // L2 portrait counter-tilt + rim light synced with the specular light
    setVar("--ptx", (-tilt.y * 2.2).toFixed(2) + "deg");
    setVar("--pty", (tilt.x * 1.6).toFixed(2) + "deg");
    setVar("--rim", (ptr.x * .9 - .1).toFixed(2));
  }

  renderer.setRenderTarget(bgRT); renderer.render(bgScene, bgCam); renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  front && front.render(t, dt);
  if (!readyShown) { readyShown = true; backCv.classList.add("is-ready"); document.documentElement.classList.add("aq-3d-on"); frontCv && front && frontCv.classList.add("is-ready"); }
}

function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
function stop() { running = false; cancelAnimationFrame(raf); }
document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

let rTimer = 0;
function relayout() { measure(); front && front.layout(); }
addEventListener("resize", () => { clearTimeout(rTimer); rTimer = setTimeout(relayout, 120); });
if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(rTimer); rTimer = setTimeout(relayout, 160); }).observe(document.querySelector("main"));
document.fonts && document.fonts.ready.then(relayout);

relayout();
applyTheme();
splineAt(window.scrollY); Object.assign(camNow, camTarget);
raf = requestAnimationFrame(frame);
if (!frontCv || !front) frontCv && frontCv.remove();
window.AQ3D = { renderer, scene, camera, degrade, start, stop, set scrollHold(v) { scrollHold = v; }, setDpr(v) { dpr = v; renderer.setPixelRatio(v); measure(); }, get dpr() { return dpr; }, get fps() { return Math.round(1000 / frameAvg); }, get degraded() { return degraded; } };
