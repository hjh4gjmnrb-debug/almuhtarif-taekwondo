// Draws the game. The rest of the game only moves the scene; here people get their bodies, skin, cloth and hair, and the light gets its soft parts:
// shade where bodies come near to each other and to the floor, light that bleeds past the shadow line in skin, fuzz on cloth, a dull mirror picture on the mats.
// Bodies are in models/, pictures in tex/. What a surface looks like is decided by its name in look().
import * as THREE from './three.module.min.js';
import { plainFace, line, WIDE } from './ink.js';
import { reshape, buildOf } from './build.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'thighL', 'shinL', 'footL', 'toeL', 'clavR', 'uarmR', 'farmR', 'handR', 'thighR', 'shinR', 'footR', 'toeR'];
const LAG = ['pelvis', 'thighL', 'thighR', 'shinL', 'shinR', 'farmL', 'farmR'], ALL = [...BONES, ...LAG]; // loose cloth follows the second list, a moment later
const TRAINERS = /^(hameed|raheem|ebrahim)$/, PHOTO = { test: id => { const c = window.ATHLETE.chars[id]; return !!c?.kg && !c.made; } }; // the club's own athletes

/* ---------- what is added to the shaders ---------- */
const MEN = 3, SEG = 8, N = MEN * SEG; // the three people nearest to the fight, each as eight rounded sticks
const near = { a: new Float32Array(N * 4), b: new Float32Array(N * 4), c: new Float32Array(MEN * 4), k: new Float32Array(MEN * 4) };
const SHARED = { tkA: { value: near.a }, tkB: { value: near.b }, tkC: { value: near.c }, tkK: { value: near.k } };
const LIMB = [['pelvis', 'neck', .155], ['head', 'head', .115], ['thighL', 'shinL', .092], ['shinL', 'footL', .07], ['thighR', 'shinR', .092], ['shinR', 'footR', .07], ['footL', 'toeL', .05], ['footR', 'toeR', .05]];
const KIT = { blue: [.03, .09, .5, 1], red: [.5, .02, .04, 1] };
const HEAD = `
varying vec3 vTkW; varying vec2 vTkUv;
#ifndef TK_DEEP
  #define TK_DEEP 0.62
#endif
#ifdef TK_HALL
  // the club hall: brighter in the middle, darker towards the walls and the ceiling
  float tkRoom(vec3 p) { float d = length(p.xz * vec2(0.92, 1.0)); return mix(0.66, 1.08, smoothstep(8.5, 2.2, d)) * mix(1.0, 0.72, smoothstep(2.2, 6.0, p.y)); }
#endif
#ifndef TK_FLAT
uniform vec4 tkA[${N}]; uniform vec4 tkB[${N}]; uniform vec4 tkC[${MEN}]; uniform vec4 tkK[${MEN}]; float tkO = 1.0; vec3 tkFull = vec3(0.0);
float tkShade(vec3 p, vec3 n) { float o = 1.0; for (int m = 0; m < ${MEN}; m++) { vec3 e = tkC[m].xyz - p; if (dot(e, e) > tkC[m].w) continue;
  for (int i = m * ${SEG}; i < m * ${SEG} + ${SEG}; i++) { vec3 a = tkA[i].xyz - p, s = tkB[i].xyz - tkA[i].xyz; float t = clamp(-dot(a, s) / max(dot(s, s), 1e-5), 0.0, 1.0); vec3 d = a + s * t; float l = dot(d, d) + 1e-4, r = tkA[i].w, f = max(dot(n, d), 0.0) / sqrt(l) * min(r * r * 1.9 / l, 1.0); o *= 1.0 - TK_DEEP * f; } } return o; }
#endif
#ifdef TK_MIRROR
vec4 tkMirror(vec3 p, vec3 r) { vec4 c = vec4(0.0); for (int m = 0; m < ${MEN}; m++) { vec3 e = tkC[m].xyz - p; if (dot(e.xz, e.xz) > 4.0) continue;
  for (int i = m * ${SEG}; i < m * ${SEG} + ${SEG}; i++) { vec3 v = tkB[i].xyz - tkA[i].xyz, w = p - tkA[i].xyz; float b = dot(r, v), cc = dot(v, v), d = dot(r, w), f = dot(v, w), q = max(cc - b * b, 1e-4), s = clamp((f - b * d) / q, 0.0, 1.0), t = max(b * s - d, 0.0); vec3 g = p + r * t - tkA[i].xyz - v * s; float z = length(g), soft = 0.05 + t * 0.16, k = clamp((tkA[i].w + soft * 0.5 - z) / soft, 0.0, 1.0) * exp(-t * 0.9); if (k > c.a) { float u = float(i - m * ${SEG}); c = vec4(u < 0.5 ? tkK[m].rgb : u < 1.5 ? tkK[m].rgb * 0.7 + 0.05 : vec3(0.52, 0.53, 0.56), k); } } } return c; }
#endif
#ifndef TK_LAMP
  #define TK_LAMP 0.24
#endif
#ifdef TK_FINE
  uniform sampler2D tkFine;
  // pores and weave: a small normal picture that repeats
  vec3 tkGrain(vec3 n, float face) { vec3 x = dFdx(-vViewPosition), y = dFdy(-vViewPosition), a = cross(y, n), b = cross(n, x); vec2 u = dFdx(vTkUv), v = dFdy(vTkUv); vec3 T = a * u.x + b * v.x, B = a * u.y + b * v.y; float d = max(dot(T, T), dot(B, B)); vec2 f = (texture2D(tkFine, vTkUv * TK_FINE).xy * 2.0 - 1.0) * TK_FINEK; return normalize(n + (T * f.x + B * f.y) * (d == 0.0 ? 0.0 : inversesqrt(d)) * face); }
#endif
#ifdef TK_FOLD
  varying vec4 vTkP; uniform sampler2D tkFolds; float tkInk = 0.0;
  // the folds of the uniform as they are drawn, laid over the resting body, front and back: x hard shade, y pen strokes, z soft shade
  vec3 tkDrawn() { float b = step(vTkP.w, 0.0); vec2 u = vec2((vTkP.x + 0.66) / 1.32, (vTkP.y - 0.06) / 1.56), dx = dFdx(u) * vec2(0.5, 1.0), dy = dFdy(u) * vec2(0.5, 1.0); u.x = clamp(u.x, 0.002, 0.998); return textureGrad(tkFolds, vec2(u.x * 0.5 + 0.5 * b, u.y), dx, dy).rgb * smoothstep(0.02, 0.30, abs(vTkP.w)); }
#endif
`;
const VERTEX = `#include <project_vertex>
  vTkW = (modelMatrix * vec4(transformed, 1.0)).xyz; vTkUv = uv;
  #ifdef TK_FOLD
    vTkP = vec4(tkRest, normal.z);
  #endif
  // marks and the collar lie on other cloth: drawn as if a little nearer, so nothing pokes through
  #ifdef TK_RAISE
    { vec4 k = projectionMatrix * viewMatrix * vec4(vTkW + normalize(cameraPosition - vTkW) * TK_RAISE, 1.0); gl_Position.z = k.z / k.w * gl_Position.w; }
  #endif
  #ifdef TK_LIFT
    { vec4 k = projectionMatrix * viewMatrix * vec4(vTkW + normalize(cameraPosition - vTkW) * TK_LIFT * clamp((0.952 - uv.x) * 60.0, 0.0, 1.0), 1.0); gl_Position.z = k.z / k.w * gl_Position.w; }
  #endif`;
const FRAGMENT = [
  ['#include <common>', '#include <common>\n' + HEAD],
  ['#include <color_fragment>', `#include <color_fragment>
  #ifdef TK_FLOOR
    diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))), diffuseColor.rgb, 0.96) * 0.86;
  #endif
  #ifdef TK_WALL
    diffuseColor.rgb *= tkRoom(vTkW);
  #endif`],
  ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  #ifdef TK_FINE
    normal = tkGrain(normal, faceDirection);
  #endif
`],
  ['#include <aomap_fragment>', `
  #ifndef TK_FLAT
    // where bodies come close to each other and to the floor
    tkO = tkShade(vTkW, inverseTransformDirection(nonPerturbedNormal, viewMatrix)); tkSun *= smoothstep(0.50, 0.56, tkO);
  #endif
  #ifdef TK_FOLD
    { vec3 q = tkDrawn(); float a = max(fwidth(q.x), 0.06), s = smoothstep(0.5 - a, 0.5 + a, q.x); tkSun *= 1.0 - s; tkD -= s * 0.6; tkInk = smoothstep(0.30, 0.62, q.y); }
  #endif`],
  ['#include <opaque_fragment>', `#include <opaque_fragment>
  #ifdef TK_MIRROR
    { vec3 n = inverseTransformDirection(normal, viewMatrix), v = normalize(cameraPosition - vTkW), r = reflect(-v, normalize(vec3(n.x * 0.08, 1.0, n.z * 0.08))); vec4 m = tkMirror(vTkW + vec3(0.0, 0.01, 0.0), r); float f = 0.06 + 0.6 * pow(1.0 - max(v.y, 0.0), 4.0);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, m.rgb * 0.8, m.a * f * 0.5);
      // the lamps under the roof, dull and wide on the mats
      vec2 h = (vTkW + r * (12.0 - vTkW.y) / max(r.y, 0.05)).xz / vec2(11.0, 14.0); h = abs(fract(h) - 0.5) * vec2(11.0, 14.0); gl_FragColor.rgb += vec3(0.80, 0.90, 1.0) * TK_LAMP * f * (0.2 + 0.8 * smoothstep(5.5, 0.5, length(h))); }
  #endif
  #ifdef TK_FOLD
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.075, 0.06, 0.12), tkInk);
  #endif
  `],
];
function compile(s) { // 'this' is the material; which parts are switched on is written in its defines
  const k = this.userData.pics || {}; Object.assign(s.uniforms, SHARED); if (k.fine) s.uniforms.tkFine = { value: PICS[k.fine] }; if (k.folds) s.uniforms.tkFolds = { value: PICS[k.folds] };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTkW; varying vec2 vTkUv;\n#ifdef TK_FOLD\nattribute vec3 tkRest; varying vec4 vTkP;\n#endif').replace('#include <project_vertex>', VERTEX);
  for (const [a, b] of FRAGMENT) s.fragmentShader = s.fragmentShader.replace(a, () => b);
}
const PICS = {}, key = () => 'tk';
// switches parts on for a material, e.g. { TK_CLOTH: '' }; pics: names of the extra pictures
export function touch(m, defines, pics) { m.defines = { ...m.defines, ...defines }; m.userData.pics = { ...m.userData.pics, ...pics }; m.onBeforeCompile = compile; m.customProgramCacheKey = key; m.needsUpdate = true; return m; }

/* ---------- the picture ---------- */
export function buildPicture(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), draw = R.render.bind(R), problems = R.problems = [], loader = new THREE.TextureLoader(), waiting = new Set();
  if (WIDE) R.getContext().drawingBufferColorSpace = 'display-p3';
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.focus = [0, 1, 0]; R.looks = {}; R.plain = false;
  const wait = p => { waiting.add(p); p.finally(() => waiting.delete(p)); return p; };
  // one plain point stands in for a picture that is still on its way: skin for skin, nothing for hair
  const POINTS = {}, point = c => POINTS[c] ??= (() => { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 1; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return e; })();
  const pic = (n, srgb = true) => PICS[n] ??= (() => { let ok; wait(new Promise(r => ok = r)); const t = loader.load(`tex/${n}.webp`, () => { t.dispose(); t.needsUpdate = true; R.initTexture(t); ok(); }, undefined, () => { problems.push('no picture ' + n); ok(); }); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.image = point(!srgb ? '#8080ff' : /_(hair|beard)$/.test(n) ? '#0000' : /_[bc]$/.test(n) ? '#93705a' : '#8c8c90'); t.needsUpdate = true; return t; })();

  /* ---- surfaces, by name */
  const mats = {}, WHO = /^(\w+?)_(head|skin|belt|hair\d|beard\d)$/;
  const PLAIN = { collar: ['#141416', .15], trim: ['#101013', .3], glove: ['#f2f3f5', .5], shoe: ['#f1f2f4', .4], shirt: ['#eceef2', .25], neckband: ['#f6f7fa', .25], tie: ['#7d0f1c', .5], glasses: ['#0b0b0d', .85], coach_shoe: ['#141416', .25] };
  const KEY = 'vec3(-0.66, 0.46, 0.60)', skin = m => touch(m, { TK_SKIN: '', TK_KEY: KEY }), cloth = (m, lift) => { m.side = THREE.DoubleSide; return touch(m, { TK_CLOTH: '', TK_KEY: KEY, ...(lift ? { TK_LIFT: lift.toFixed(3) } : {}) }); };
  const fine = (m, n, times, k) => { pic(n, false); touch(m, { TK_FINE: times.toFixed(1), TK_FINEK: k.toFixed(2) }, { fine: n }); }, bump = (m, n, k) => { m.normalMap = pic(n, false); m.normalScale.set(k, k); };
  // the shade of each kind of surface: warm on skin, violet on white cloth, also on a scarf. DRAWN: people whose head is the drawn portrait itself, with its own shades in it
  const WARM = 'vec3(0.62, 0.40, 0.36)', SOFT = 'vec3(0.80, 0.62, 0.58)', VIOLET = 'vec3(0.50, 0.52, 0.74)', SCARF = 'mix(vec3(0.66, 0.67, 0.84), ' + WARM + ', smoothstep(0.10, 0.18, diffuseColor.r - diffuseColor.b))', DRAWN = { test: id => PHOTO.test(id) || TRAINERS.test(id) };
  const look = R.look = n => mats[n] ??= (() => {
    const m = new THREE.MeshStandardMaterial({ name: n, metalness: 0, roughness: .7 }), k = WHO.exec(n);
    if (k) {
      const [, w, p] = k; if (p == 'head') { m.map = pic(PHOTO.test(w) ? '../' + w + '_head' : w + '_c'); return touch(skin(m), { TK_SHADE: DRAWN.test(w) ? SOFT : SCARF, TK_EDGE: DRAWN.test(w) ? '0.02' : '0.12' }); } if (p == 'skin') { m.map = pic(w + '_b'); return touch(skin(m), { ...(DRAWN.test(w) ? { TK_SHADE: SOFT, TK_EDGE: '0.02' } : { TK_SHADE: WARM, TK_EDGE: '0.12' }), TK_RIM: '0.5' }); }
      if (p == 'belt') { m.map = pic('belt_' + w); return cloth(m, .035); }
      if (DRAWN.test(w)) { m.map = pic(w + '_hair'); m.alphaTest = .5; m.alphaToCoverage = true; m.side = THREE.DoubleSide; return touch(m, { TK_KEY: KEY, TK_SHADE: 'vec3(0.7, 0.7, 0.82)', TK_EDGE: '-0.1', TK_EVEN: '' }); }
      // drawn hair is nine thin layers, the outer ones keep only the thickest strands; the six people of the club have locks (hair3) over a dark cap (hair0)
      const t = (+p.slice(-1) + .5) / 9; m.map = pic(w + '_' + (TRAINERS.test(w) ? 'hair' : p.slice(0, -1))); m.alphaTest = .16 + .62 * t; m.alphaToCoverage = true; m.color.setScalar(Math.min(1.35, .6 + .8 * t)); m.side = THREE.DoubleSide; m.roughness = .64; return touch(m, { TK_BLEED: 'vec3(0.2)' });
    }
    if (/^vest_/.test(n)) { m.map = pic(n); bump(m, 'vest_n', .8); m.roughness = .5; return touch(cloth(m), { TK_SHINE: '0.988', TK_GLOSS: '0.28', TK_RIM: '0.7' }); } if (/^helmet_/.test(n)) { m.roughness = .42; return touch(cloth(m), { TK_SHINE: '0.968', TK_RIM: '0.7' }); }
    if (n == 'cloth' || n == 'clothD') { m.color.set('#fbfbff'); pic('drawn', false); return touch(cloth(m), { TK_FOLD: '', TK_SHADE: VIOLET, TK_EDGE: '0.36', TK_RIM: '1.0' }, { folds: 'drawn' }); }
    if (n == 'ref_cloth' || n == 'coach_cloth') { if (n == 'coach_cloth') m.map = pic(n); bump(m, 'ref_cloth_n', 1); fine(m, 'weave_n', 32, n == 'ref_cloth' ? .03 : .1); m.roughness = .76; return touch(cloth(m), { TK_RIM: '0.7' }); }
    if (n == 'sock') { m.map = pic(n); return touch(cloth(m), { TK_RIM: '0.8' }); }
    if (/^coach_(shirt|stand|badge)$/.test(n)) { m.map = pic(n == 'coach_badge' ? 'logo' : n); m.alphaTest = .45; return cloth(m); }
    if (n == 'collarP') { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = 4; e.height = 64; x.fillStyle = '#141416'; x.fillRect(0, 0, 4, 64); x.fillStyle = '#c4121c'; x.fillRect(0, 0, 4, 37); m.map = new THREE.CanvasTexture(e); m.map.colorSpace = THREE.SRGBColorSpace; m.roughness = .85; return touch(cloth(m), { TK_RAISE: '0.007' }); } // the collar of a poom uniform: black at the neck, red outside
    const q = PLAIN[n]; if (!q) problems.push('no look ' + n); m.color.set(q ? q[0] : '#ff00ff'); m.roughness = 1 - (q ? q[1] : .3); cloth(m); if (n == 'collar') touch(m, { TK_RAISE: '0.007' }); return m;
  })();
  const nameOf = (id, p, kit) => { if (TRAINERS.test(id)) { if (p == 'cloth') return 'coach_cloth'; if (p == 'sock') return 'coach_shoe'; if (/^(shirt|stand|badge)$/.test(p)) return 'coach_' + p; } return p == 'vest' || p == 'helmet' ? p + '_' + (kit || 'blue') : p == 'clothV' ? 'cloth' : p == 'capped' ? id + '_head' : p == 'cloth' ? 'ref_cloth' : p == 'arms' || p == 'skin' ? id + '_skin' : p == 'sock' ? id == 'ref' ? 'shoe' : 'sock' : p == 'collar' && window.ATHLETE.chars[id]?.poom ? 'collarP' : p == 'farhair' ? id + '_hair3' : /^(head|belt|beard|hair)/.test(p) ? id + '_' + p : p; };
  // changes one property of a surface: colours are linear numbers
  R.tune = (n, prop, ...v) => {
    const m = look(n), [x] = v; if (/^marks/.test(n)) { m.side = THREE.FrontSide; touch(m, { TK_RAISE: '0.018' }); }
    if (prop == '_BaseMap') { x.anisotropy = 16; m.map = x; if (/^(marks|sensor)/.test(n)) m.alphaTest = .5; } else if (prop == '_BumpMap') { x.anisotropy = 16; m.normalMap = x; } else if (prop == '_BaseColor') m.color.setRGB(x, v[1], v[2]); else if (prop == '_BumpScale') m.normalScale.set(x, x); else if (prop == '_Smoothness') m.roughness = 1 - x; else if (prop == '_Cutoff') m.alphaTest = x; m.needsUpdate = true;
  };
  // a new surface copied from another one
  R.make = (n, from) => { const a = look(from), m = a.clone(); m.name = n; mats[n]?.dispose(); mats[n] = touch(m, a.defines, a.userData.pics); for (const b of people.values()) for (const p in b.parts) if (b.parts[p].userData.look == n) b.parts[p].material = m; };

  /* ---- bodies */
  const J = {}, files = {}, shapes = {}, inverse = {}; let list = null;
  // the skin of the chest takes over the slope of the neck where the two meet, so that no line shows
  const neck = ([hn, HP, HN], [n, P, N]) => { for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) > .2 || y < 1.2) continue; let best = 1, k = -1; for (let j = 0; j < hn; j++) { const a = HP[j * 3] - x, b = HP[j * 3 + 1] - y, c = HP[j * 3 + 2] - z, q = a * a + b * b + c * c; if (q < best) { best = q; k = j; } } const u = Math.min(1, Math.max(0, (.085 - Math.sqrt(best)) / .07)), w = u * u * (3 - 2 * u); if (!w) continue; let s = 0; for (let c = 0; c < 3; c++) { N[i * 3 + c] += (HN[k * 3 + c] - N[i * 3 + c]) * w; s += N[i * 3 + c] ** 2; } s = Math.sqrt(s) || 1; for (let c = 0; c < 3; c++) N[i * 3 + c] /= s; } };
  // every point moves with its bones to the drawn proportions (build.js)
  function drawnBody(id, raw) {
    // arms in long sleeves: thinner under the cloth, so that no skin comes through at a bent elbow
    const sk = (id == 'ref' || TRAINERS.test(id)) && (raw.arms || raw.skin); if (sk) { const [n, P] = sk, a = J[id].uarmL, b = J[id].farmL, c = J[id].handL;
      for (let i = 0; i < n; i++) { const p = [Math.abs(P[i * 3]), P[i * 3 + 1], P[i * 3 + 2]], near = (u, v) => { const d = u.map((x, k) => v[k] - x), s = Math.min(1, Math.max(0, p.reduce((m, x, k) => m + (x - u[k]) * d[k], 0) / d.reduce((m, x) => m + x * x, 0))), q = u.map((x, k) => x + d[k] * s); return { s, q, far: Math.hypot(...q.map((x, k) => p[k] - x)) }; };
        const up = near(a, b), lo = near(b, c), o = up.far < lo.far ? up : lo, w = o == up ? Math.min(1, Math.max(0, (o.s - .3) / .3)) : Math.min(1, Math.max(0, (.78 - o.s) / .2)); if (o.far > .09 || !w) continue; const f = 1 - .55 * w, x = o.q[0] + (p[0] - o.q[0]) * f; P[i * 3] = P[i * 3] < 0 ? -x : x; P[i * 3 + 1] = o.q[1] + (p[1] - o.q[1]) * f; P[i * 3 + 2] = o.q[2] + (p[2] - o.q[2]) * f; } }
    const { joints, move } = reshape(J[id], buildOf(id)), mv = ALL.map(b => move[b]), v = [0, 0, 0], s = [0, 0, 0];
    for (const nm in raw) { const [n, P, S, , B, W] = raw[nm]; for (let i = 0; i < n; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = [S[i * 3], S[i * 3 + 1], S[i * 3 + 2]]; v.fill(0); s.fill(0);
      for (let j = 0; j < 4; j++) { const w = W[i * 4 + j] / 65535, f = mv[B[i * 4 + j]]; if (!w) continue; const a = f ? f(p) : p, b = f ? f(q, true) : q; for (let c = 0; c < 3; c++) { v[c] += a[c] * w; s[c] += b[c] * w; } }
      const l = Math.hypot(...s) || 1; for (let c = 0; c < 3; c++) { P[i * 3 + c] = v[c]; S[i * 3 + c] = s[c] / l; } } } J[id] = joints;
  }
  // a file: number of parts, then for each its name, points (place, slope, picture place), bones with weights, and triangles. Left and right are the other way round in the files
  function shape(id) {
    used[id] = performance.now(); if (shapes[id]) return shapes[id]; const u8 = files[id]; if (!u8) { bring(id); return null; } const d = new DataView(u8.buffer, u8.byteOffset), raw = {}, out = {}, I = () => (o += 4, d.getInt32(o - 4, true)); let o = 0;
    for (let c = I(); c--;) {
      const l = I(), nm = String.fromCharCode(...u8.subarray(o, o += l)), n = I(), ni = I(), P = new Float32Array(n * 3), S = new Float32Array(n * 3), U = new Float32Array(n * 2), B = new Uint8Array(n * 4), W = new Uint16Array(n * 4), ix = new Uint16Array(ni);
      for (let i = 0; i < n; i++, o += 32) { P[i * 3] = -d.getFloat32(o, true); S[i * 3] = -d.getFloat32(o + 12, true); for (let j = 1; j < 3; j++) { P[i * 3 + j] = d.getFloat32(o + j * 4, true); S[i * 3 + j] = d.getFloat32(o + 12 + j * 4, true); } U[i * 2] = d.getFloat32(o + 24, true); U[i * 2 + 1] = d.getFloat32(o + 28, true); }
      for (let i = 0; i < n; i++) { const k = u8[o++], w = []; for (let j = 0; j < k; j++, o += 5) w.push([u8[o], d.getFloat32(o + 1, true)]); w.sort((a, b) => b[1] - a[1]); w.length = Math.min(4, w.length); const s = w.reduce((a, b) => a + b[1], 0); w.forEach((x, j) => { B[i * 4 + j] = x[0]; W[i * 4 + j] = Math.round(x[1] / s * 65535); }); }
      for (let i = 0; i < ni; i += 3, o += 6) { ix[i] = d.getUint16(o, true); ix[i + 1] = d.getUint16(o + 4, true); ix[i + 2] = d.getUint16(o + 2, true); } raw[nm] = [n, P, S, U, B, W, ix];
    }
    const rest = {}; for (const nm in raw) if (/^cloth/.test(nm)) rest[nm] = raw[nm][1].slice(); if (raw.head && raw.skin) neck(raw.head, raw.skin); drawnBody(id, raw);
    for (const nm in raw) { const [, P, S, U, B, W, ix] = raw[nm], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (rest[nm]) g.setAttribute('tkRest', new THREE.BufferAttribute(rest[nm], 3)); g.setAttribute('normal', new THREE.BufferAttribute(S, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(B, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(V3(0, 1, 0), 1.2); g.userData.of = id; out[nm] = g; }
    delete files[id]; inverse[id] = ALL.map(b => new THREE.Matrix4().makeTranslation(...J[id][b].map(v => -v))); return shapes[id] = out;
  }
  const unzip = async u => new Uint8Array(await new Response((await fetch(u)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const used = {}, coming = {}, KEEP = 7;
  const bring = id => { if (!list?.[id] || files[id] || shapes[id]) return; return coming[id] ??= wait(unzip(`models/${id}.bin`).then(async b => { const before = new Set(waiting); for (const p of ['head', 'skin', 'belt', ...(window.ATHLETE.chars[id]?.sex == 'f' ? [] : ['hair0'])]) look(id + '_' + p); await Promise.race([Promise.all([...waiting].filter(x => !before.has(x))), new Promise(r => setTimeout(r, 6000))]); if (!shapes[id] && !files[id]) { J[id] = list[id]; files[id] = b; } shape(id); tidy(); }).catch(e => problems.push(id + ': ' + e.message)).finally(() => delete coming[id])); };
  function tidy() {
    const here = new Set([...people.values()].map(b => b.id)), l = Object.keys(shapes).filter(id => PHOTO.test(id) && list[id]).sort((a, b) => used[a] - used[b]);
    while (l.length > KEEP) { const id = l.shift(); if (here.has(id) || performance.now() - used[id] < 4000) continue; for (const k in shapes[id]) shapes[id][k].dispose(); delete shapes[id]; delete J[id]; for (const n in mats) if (n.startsWith(id + '_')) { mats[n].dispose(); delete mats[n]; } for (const n of ['../' + id + '_head', id + '_hair', id + '_b', 'belt_' + id]) { PICS[n]?.dispose(); delete PICS[n]; } }
  }
  R.need = ids => Promise.all(ids.map(id => bring(id))); // gets people ready before they are seen
  R.body = id => { const parts = shape(id); return parts && { parts, joints: J[id] }; }; // a body at rest: its parts and joints; nothing while it still loads
  R.model = (id, joints, bytes) => { J[id] = joints; files[id] = bytes; for (const k in shapes[id]) shapes[id][k].dispose(); delete shapes[id]; for (const [g, b] of people) if (b.id == id) leave(g); };
  // the people who are needed first; everybody else follows while the menu is already open
  R.load = async (first, tick) => {
    list = await (await fetch('models/J.json')).json(); const get = async id => { const b = await unzip(`models/${id}.bin`); if (!J[id]) { J[id] = list[id]; files[id] = b; } tick?.(); }, env = fetch('tex/env.bin').then(r => r.arrayBuffer()).then(b => { const t = new THREE.DataTexture(new Uint16Array(b), 256, 128, THREE.RGBAFormat, THREE.HalfFloatType, THREE.EquirectangularReflectionMapping); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const g = new THREE.PMREMGenerator(R); R.hall = g.fromEquirectangular(t).texture; g.dispose(); t.dispose(); tick?.(); });
    await Promise.all([...first.map(get), env]); const dressUp = id => { shape(id); for (const p in shapes[id]) look(nameOf(id, p)); }; first.forEach(dressUp); for (const n of ['cloth', 'ref_cloth', 'vest_blue', 'vest_red', 'sock']) look(n);
    await R.settled(); R.rest = (async () => { for (const id in list) if (!first.includes(id) && !PHOTO.test(id)) await get(id).then(() => dressUp(id)).catch(e => problems.push(id + ': ' + e.message)); })();
  };
  R.settled = async () => { const till = performance.now() + 20000; while (waiting.size && performance.now() < till) await Promise.race([Promise.all(waiting), new Promise(r => setTimeout(r, 100))]); };

  const people = new Map(), crew = new THREE.Group(), SHADOWS = /^(cloth|clothV|clothD|skin|arms|head|capped|vest|helmet|belt|sock|glove|hair0)$/, LINES = /^(cloth|clothV|clothD|skin|arms|head|capped|vest|helmet|belt|sock|glove|sensor|hair0|shirt|stand)$/, one = new THREE.Matrix4(), pos = V3(), size = V3(), eye = V3(), frustum = new THREE.Frustum(), ball = new THREE.Sphere(V3(), 1.5), m4 = new THREE.Matrix4(); crew.matrixAutoUpdate = false;
  const leave = g => { const b = people.get(g); if (!b) return; crew.remove(b.o); b.skeleton.dispose(); people.delete(g); };
  function enter(g, a) {
    const S = shape(a.ch); if (!S) return null; const bones = ALL.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), skeleton = new THREE.Skeleton(bones, inverse[a.ch]), o = new THREE.Group(), parts = {}, around = new THREE.Sphere(V3(), 1); o.matrixAutoUpdate = false;
    for (const p in S) { const m = new THREE.SkinnedMesh(S[p]); m.matrixAutoUpdate = false; m.frustumCulled = false; m.boundingSphere = around; m.bind(skeleton, one); m.castShadow = SHADOWS.test(p); m.receiveShadow = true; parts[p] = m; o.add(m); if (LINES.test(p) && (p != 'hair0' || DRAWN.test(a.ch))) { const l = new THREE.SkinnedMesh(p == 'head' || p == 'capped' ? plainFace(S[p]) : S[p], line); l.matrixAutoUpdate = false; l.frustumCulled = false; l.boundingSphere = around; l.bind(skeleton, one); m.userData.line = l; o.add(l); } } crew.add(o);
    const b = { id: a.ch, o, bones, skeleton, parts, around, on: '', far: false }; people.set(g, b); clothe(g, b, a); return b;
  }
  // which surface every part of one person has: the usual one, or one of their own
  function clothe(g, b, a) { const own = { ...R.looks[a.ch], ...g.userData.looks }; for (const p in b.parts) { const k = own[p] || Object.entries(own).find(([q]) => q.endsWith('*') && p.startsWith(q.slice(0, -1)))?.[1] || nameOf(a.ch, p, a.kitName); b.parts[p].userData.look = k; b.parts[p].material = look(k); } }
  R.dress = (g, part, name) => { (g.userData.looks ??= {})[part] = name; const b = people.get(g); if (b) clothe(g, b, g.userData.athlete); };
  function person(g, a) {
    let b = people.get(g); if (b && b.id != a.ch && (shape(a.ch) || document.body.dataset.panel != 'pick')) { leave(g); b = null; } /* while somebody else is chosen the last one stands there until the new one is ready */ if (!a.p.pelvis) return; if (!a.p.pelvis.lengthSq()) { if (b) b.o.visible = false; return; } /* somebody who has not taken a pose yet */ ball.center.copy(a.p.pelvis); if (b && !frustum.intersectsSphere(ball)) { b.o.visible = false; return; } b ??= enter(g, a); if (!b) return; b.seen = true; b.o.visible = true;
    const far = a.p.pelvis.distanceTo(eye); b.far = far > (b.far ? 2.3 : 2.7); let on = a.worn(); if (!b.parts.capped) on = on.replace('capped', 'head'); /* who has no closer head for under the head guard keeps the same one */ if (b.far) on = on.replace(/(hair|beard)\*/g, (_, h) => h == 'hair' && b.parts.farhair ? 'hair0 farhair' : `${h}0 ${h}3 ${h}6`); /* from afar three layers of hair look like nine, and fewer, wider locks like all */
    // black lines cost as much as the body itself: the two in the fight always have them, the others only near by
    const lined = a.kit || a.official || far < (b.lined ? 5.2 : 4.8);
    if (on !== b.on || lined != b.lined) { b.on = on; b.lined = lined; const l = on.split(' '); for (const p in b.parts) { const m = b.parts[p]; m.visible = l.some(x => x == p || x.endsWith('*') && p.startsWith(x.slice(0, -1))); if (m.userData.line) m.userData.line.visible = m.visible && lined; } }
    size.setScalar(a.S); ALL.forEach((n, i) => { pos.copy(a.p[n]); if (i >= BONES.length) pos.add(a.lag[BONES.indexOf(n)]); b.bones[i].matrixWorld.compose(pos, a.q[n], size); }); b.around.center.copy(a.p.pelvis); here.push(a);
  }
  // the head guard and the glasses that somebody holds: the same shapes as on the head
  function piece(o) { const p = o.geometry.userData.piece; if (!p) return; const S = shape(p.ch); if (!S?.[p.part]) return; o.geometry = S[p.part]; o.material = look(nameOf(p.ch, p.part, p.kit)); }
  let here = []; const walk = o => { if (!o.visible) return; const a = o.userData.athlete; if (a) person(o, a); if (o.isMesh && o.geometry.userData.piece) piece(o); for (const c of o.children) walk(c); };

  /* ---- light */
  const light = (c, k) => { const l = new THREE.DirectionalLight(c, k); return l; }, sun = R.sun = light('#fff7ec', 5.5), fill = R.fill = light('#fff8f2', .38), rim = R.rim = light('#eef4ff', 2.5);
  sun.castShadow = true; sun.shadow.intensity = .86; sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 1.6; sun.shadow.mapSize.set(2048, 2048); { const c = sun.shadow.camera, w = 5; c.left = c.bottom = -w; c.right = c.top = w; c.near = 1; c.far = 22; }
  const from = V3(-3.5, 9, 2.5).normalize(), want = V3(), side = V3(), up = V3(), mid = V3(); let first = true;
  // where the main light stands, seen from the fight. It glides, and its shadow picture moves in whole dots, so that shadows never shake
  R.sunAt = (x, y, z) => { want.set(x, y, z).normalize(); if (first) { from.copy(want); first = false; } };
  function lights(cam, dt) {
    if (!first && from.distanceToSquared(want) > 1e-5) from.lerp(want, Math.min(1, dt * 3)).normalize(); const plain = R.plain, s = sun.shadow, dots = plain ? 1024 : 2048; if (s.mapSize.x != dots) { s.mapSize.set(dots, dots); s.map?.dispose(); s.map = null; }
    side.set(0, 0, 1).cross(from).normalize(); up.crossVectors(from, side); const d = 10 / dots, snap = v => Math.round(v / d) * d; mid.set(...R.focus).setY(.8); const x = snap(mid.dot(side)), y = snap(mid.dot(up)), z = mid.dot(from); mid.set(0, 0, 0).addScaledVector(side, x).addScaledVector(up, y).addScaledVector(from, z);
    sun.target.position.copy(mid); sun.position.copy(mid).addScaledVector(from, 11); cam.getWorldDirection(side); fill.position.copy(cam.position).sub(side).add(V3(0, .25, 0)); fill.target.position.copy(cam.position); rim.position.set(mid.x + side.x * 4 + side.z * 1.6, 4.2, mid.z + side.z * 4 - side.x * 1.6); rim.target.position.set(mid.x, 1, mid.z); for (const l of [sun, fill, rim]) { l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
  }
  let last = 0, main = null; R.stage = scene => { main = scene; scene.add(crew, sun, sun.target, fill, fill.target, rim, rim.target); };
  R.render = (scene, cam) => {
    if (scene !== main) return draw(scene, cam); const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; scene.updateMatrixWorld(); cam.updateMatrixWorld(); eye.setFromMatrixPosition(cam.matrixWorld); frustum.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const b of people.values()) b.seen = false; here = []; walk(scene); for (const [g, b] of people) if (!b.seen) { b.o.visible = false; let o = g; while (o && o !== scene) o = o.parent; if (!o) leave(g); }
    near.c.fill(0); near.k.fill(0); here.map(a => [(a.p.pelvis.x - R.focus[0]) ** 2 + (a.p.pelvis.z - R.focus[2]) ** 2, a]).sort((x, y) => x[0] - y[0]).slice(0, MEN).forEach(([, a], m) => { const s = a.S || 1; LIMB.forEach(([f, t, r], i) => { const p = a.p[f], q = a.p[t], o = (m * SEG + i) * 4, h = i == 1 ? .09 * s : 0; near.a.set([p.x, p.y + h, p.z, r * s], o); near.b.set([q.x, q.y + h + (i == 1 ? .03 : 0), q.z, 0], o); }); const c = a.p.pelvis; near.c.set([c.x, c.y, c.z, (1.75 * s) ** 2], m * 4); near.k.set(KIT[a.kitName] || (a.official || a.coach ? [.06, .06, .08, 1] : [.6, .6, .63, 1]), m * 4); });
    lights(cam, dt); draw(scene, cam);
  };
  return R;
}
