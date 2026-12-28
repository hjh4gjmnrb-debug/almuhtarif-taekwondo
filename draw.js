// Draws the game. The rest of the game only moves the scene; here people get their bodies, skin, cloth and hair, and the light gets its soft parts:
// shade where bodies come near to each other and to the floor, light that bleeds past the shadow line in skin, fuzz on cloth, a dull mirror picture on the mats.
// Bodies are in models/, pictures in tex/. What a surface looks like is decided by its name in look().
import * as THREE from './three.module.min.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'thighL', 'shinL', 'footL', 'toeL', 'clavR', 'uarmR', 'farmR', 'handR', 'thighR', 'shinR', 'footR', 'toeR'];
const LAG = ['pelvis', 'thighL', 'thighR', 'shinL', 'shinR', 'farmL', 'farmR'], ALL = [...BONES, ...LAG]; // loose cloth follows the second list, a moment later
const TRAINERS = /^(hameed|raheem|ebrahim)$/, PHOTO = /^(ahmed|mohammed|alhooti)$/;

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
#ifdef TK_FINE
  uniform sampler2D tkFine;
  // pores and weave: a small normal picture that repeats
  vec3 tkGrain(vec3 n, float face) { vec3 x = dFdx(-vViewPosition), y = dFdy(-vViewPosition), a = cross(y, n), b = cross(n, x); vec2 u = dFdx(vTkUv), v = dFdy(vTkUv); vec3 T = a * u.x + b * v.x, B = a * u.y + b * v.y; float d = max(dot(T, T), dot(B, B)); vec2 f = (texture2D(tkFine, vTkUv * TK_FINE).xy * 2.0 - 1.0) * TK_FINEK; return normalize(n + (T * f.x + B * f.y) * (d == 0.0 ? 0.0 : inversesqrt(d)) * face); }
#endif
float tkCave = 0.5;
#ifdef TK_FOLD
  varying vec4 vTkP; uniform sampler2D tkFolds; float tkHeight(vec2 u, float back) { vec4 c = texture2D(tkFolds, u); return mix(c.r, c.g, back); }
  // big folds: the slope of a height picture laid over the resting body, turned into a slope on the screen
  vec3 tkFold(vec3 n, float face) { vec2 u = vec2((vTkP.x + 0.66) / 1.32, (vTkP.y - 0.06) / 1.56), ux = dFdx(u), uy = dFdy(u); float b = smoothstep(0.25, -0.25, vTkP.w), h = tkHeight(u, b); tkCave = h; float hx = (tkHeight(u + ux, b) - h) * TK_FOLD, hy = (tkHeight(u + uy, b) - h) * TK_FOLD;
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, n), r2 = cross(n, px); float d = dot(px, r1) * face; vec3 g = sign(d) * (hx * r1 + hy * r2), o = abs(d) * n - g; return dot(o, o) > 0.0 ? normalize(o) : n; }
#endif
`;
const VERTEX = `#include <project_vertex>
  vTkW = (modelMatrix * vec4(transformed, 1.0)).xyz; vTkUv = uv;
  #ifdef TK_FOLD
    vTkP = vec4(position, normal.z);
  #endif
  // marks and the collar lie on other cloth: drawn as if a little nearer, so nothing pokes through
  #ifdef TK_RAISE
    { vec4 k = projectionMatrix * viewMatrix * vec4(vTkW + normalize(cameraPosition - vTkW) * TK_RAISE, 1.0); gl_Position.z = k.z / k.w * gl_Position.w; }
  #endif
  #ifdef TK_LIFT
    { vec4 k = projectionMatrix * viewMatrix * vec4(vTkW + normalize(cameraPosition - vTkW) * TK_LIFT * clamp((0.952 - uv.x) * 60.0, 0.0, 1.0), 1.0); gl_Position.z = k.z / k.w * gl_Position.w; }
  #endif`;
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); tkFull = directLight.color;');
const FRAGMENT = [
  ['#include <common>', '#include <common>\n' + HEAD],
  ['#include <color_fragment>', `#include <color_fragment>
  #ifdef TK_FLOOR
    diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))), diffuseColor.rgb, 0.95) * 0.80;
  #endif
  #ifdef TK_WALL
    diffuseColor.rgb *= tkRoom(vTkW);
  #endif`],
  ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  #ifdef TK_FINE
    normal = tkGrain(normal, faceDirection);
  #endif
  #ifdef TK_FOLD
    normal = tkFold(normal, faceDirection);
  #endif`],
  ['#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
  #ifdef TK_BLEED
    // light goes on past the shadow line, reddish in skin
    void tkDirect(const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in PhysicalMaterial m, inout ReflectedLight r) { RE_Direct_Physical(l, p, n, v, cc, m, r); float d = dot(n, l.direction); vec3 b = TK_BLEED, s = clamp((d + b) / (1.0 + b), 0.0, 1.0); r.directDiffuse += max(s * s - max(d, 0.0), 0.0) * 0.75 * mix(l.color, tkFull, 0.3) * BRDF_Lambert(m.diffuseColor); }
    #undef RE_Direct
    #define RE_Direct tkDirect
  #endif`],
  ['#include <lights_fragment_begin>', LIGHTS],
  ['#include <aomap_fragment>', `#include <aomap_fragment>
  #ifndef TK_FLAT
    tkO = tkShade(vTkW, inverseTransformDirection(nonPerturbedNormal, viewMatrix));
    #ifdef TK_SKIN
      reflectedLight.indirectDiffuse *= pow(vec3(tkO), vec3(0.75, 1.05, 1.2));
    #else
      reflectedLight.indirectDiffuse *= tkO;
    #endif
    #ifdef TK_STAGE
      reflectedLight.directDiffuse *= mix(1.0, tkO, 0.5);
    #endif
    reflectedLight.indirectSpecular *= tkO * tkO;
    #ifdef TK_FLOOR
      { float k = tkRoom(vTkW); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; reflectedLight.indirectSpecular *= 0.45; reflectedLight.directSpecular *= 0.6; }
    #endif
    #ifdef TK_FOLD
      { vec3 k = mix(vec3(0.80, 0.81, 0.84), vec3(1.0), clamp(tkCave * 2.2 - 0.35, 0.0, 1.0)); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; }
    #endif
  #endif`],
  ['#include <opaque_fragment>', `
  #ifdef TK_CLOTH
    { float e = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (0.7 + 0.06 / max(dot(diffuseColor.rgb, vec3(0.333)), 0.06)) * e * e * e * 0.28; }
  #endif
  #ifdef TK_MIRROR
    { vec3 n = inverseTransformDirection(normal, viewMatrix), v = normalize(cameraPosition - vTkW), r = reflect(-v, normalize(vec3(n.x * 0.4, 1.0, n.z * 0.4))); vec4 m = tkMirror(vTkW + vec3(0.0, 0.01, 0.0), r); float f = 0.06 + 0.6 * pow(1.0 - max(v.y, 0.0), 4.0); outgoingLight = mix(outgoingLight, m.rgb * 0.8, m.a * f * 0.5); }
  #endif
  #include <opaque_fragment>`],
];
function compile(s) { // 'this' is the material; which parts are switched on is written in its defines
  const k = this.userData.pics || {}; Object.assign(s.uniforms, SHARED); if (k.fine) s.uniforms.tkFine = { value: PICS[k.fine] }; if (k.folds) s.uniforms.tkFolds = { value: PICS[k.folds] };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTkW; varying vec2 vTkUv;\n#ifdef TK_FOLD\nvarying vec4 vTkP;\n#endif').replace('#include <project_vertex>', VERTEX);
  for (const [a, b] of FRAGMENT) s.fragmentShader = s.fragmentShader.replace(a, () => b);
}
const PICS = {}, key = () => 'tk';
// switches parts on for a material, e.g. { TK_CLOTH: '' }; pics: names of the extra pictures
export function touch(m, defines, pics) { m.defines = { ...m.defines, ...defines }; m.userData.pics = { ...m.userData.pics, ...pics }; m.onBeforeCompile = compile; m.customProgramCacheKey = key; m.needsUpdate = true; return m; }

/* ---------- the picture ---------- */
export function buildPicture(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), draw = R.render.bind(R), problems = R.problems = [], loader = new THREE.TextureLoader(), waiting = new Set();
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .9; R.focus = [0, 1, 0]; R.looks = {}; R.plain = false;
  const wait = p => { waiting.add(p); p.finally(() => waiting.delete(p)); return p; };
  // one plain point stands in for a picture that is still on its way: skin for skin, nothing for hair
  const POINTS = {}, point = c => POINTS[c] ??= (() => { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 1; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return e; })();
  const pic = (n, srgb = true) => PICS[n] ??= (() => { let ok; wait(new Promise(r => ok = r)); const t = loader.load(`tex/${n}.webp`, () => { t.dispose(); t.needsUpdate = true; R.initTexture(t); ok(); }, undefined, () => { problems.push('no picture ' + n); ok(); }); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.image = point(!srgb ? '#8080ff' : /_(hair|beard)$/.test(n) ? '#0000' : /_[bc]$/.test(n) ? '#93705a' : '#8c8c90'); t.needsUpdate = true; return t; })();

  /* ---- surfaces, by name */
  const mats = {}, WHO = /^(\w+?)_(head|skin|belt|hair\d|beard\d)$/;
  const PLAIN = { collar: ['#141416', .15], trim: ['#101013', .3], glove: ['#f2f3f5', .5], shoe: ['#f1f2f4', .4], shirt: ['#eceef2', .25], neckband: ['#f6f7fa', .25], tie: ['#7d0f1c', .5], glasses: ['#0b0b0d', .85], coach_shoe: ['#141416', .25] };
  const skin = m => touch(m, { TK_SKIN: '', TK_BLEED: 'vec3(0.42, 0.16, 0.08)' }), cloth = (m, lift) => { m.side = THREE.DoubleSide; return touch(m, { TK_CLOTH: '', TK_BLEED: 'vec3(0.12, 0.12, 0.13)', ...(lift ? { TK_LIFT: lift.toFixed(3) } : {}) }); };
  const fine = (m, n, times, k) => { pic(n, false); touch(m, { TK_FINE: times.toFixed(1), TK_FINEK: k.toFixed(2) }, { fine: n }); }, bump = (m, n, k) => { m.normalMap = pic(n, false); m.normalScale.set(k, k); };
  const look = R.look = n => mats[n] ??= (() => {
    const m = new THREE.MeshStandardMaterial({ name: n, metalness: 0, roughness: .7 }), k = WHO.exec(n);
    if (k) {
      const [, w, p] = k; if (p == 'head') { if (!PHOTO.test(w)) m.map = pic(w + '_c'); bump(m, w + '_n', .9); fine(m, 'pores_n', 7, .16); m.roughness = .56; return skin(m); } if (p == 'skin') { m.map = pic(w + '_b'); fine(m, 'pores_n', 9, .1); m.roughness = .56; return skin(m); }
      if (p == 'belt') { m.map = pic('belt_' + w); fine(m, 'weave_n', 24, .5); return cloth(m, .035); }
      // drawn hair is nine thin layers, the outer ones keep only the thickest strands; the six people of the club have locks (hair3) over a dark cap (hair0)
      const t = (+p.slice(-1) + .5) / 9; m.map = pic(w + '_' + (TRAINERS.test(w) ? 'hair' : p.slice(0, -1))); m.alphaTest = .16 + .62 * t; m.alphaToCoverage = true; m.color.setScalar(Math.min(1.35, .6 + .8 * t)); m.side = THREE.DoubleSide; m.roughness = .64; return touch(m, { TK_BLEED: 'vec3(0.2)' });
    }
    if (/^vest_/.test(n)) { m.map = pic(n); bump(m, 'vest_n', .8); m.roughness = .5; return cloth(m); } if (/^helmet_/.test(n)) { m.roughness = .42; return cloth(m); }
    if (n == 'cloth' || n == 'clothD') { m.color.set('#eceef2'); m.roughness = .8; pic('folds', false); fine(m, 'weave_n', 32, .16); return touch(cloth(m), { TK_FOLD: '0.0160' }, { folds: 'folds' }); }
    if (n == 'ref_cloth' || n == 'coach_cloth') { if (n == 'coach_cloth') m.map = pic(n); bump(m, 'ref_cloth_n', 1); fine(m, 'weave_n', 32, n == 'ref_cloth' ? .03 : .1); m.roughness = .76; return cloth(m); }
    if (n == 'sock') { m.map = pic(n); return cloth(m); }
    if (/^coach_(shirt|stand|badge)$/.test(n)) { m.map = pic(n == 'coach_badge' ? 'logo' : n); m.alphaTest = .45; return cloth(m); }
    const q = PLAIN[n]; if (!q) problems.push('no look ' + n); m.color.set(q ? q[0] : '#ff00ff'); m.roughness = 1 - (q ? q[1] : .3); cloth(m); if (n == 'collar') touch(m, { TK_RAISE: '0.007' }); return m;
  })();
  const nameOf = (id, p, kit) => { if (TRAINERS.test(id)) { if (p == 'cloth') return 'coach_cloth'; if (p == 'sock') return 'coach_shoe'; if (/^(shirt|stand|badge)$/.test(p)) return 'coach_' + p; } return p == 'vest' || p == 'helmet' ? p + '_' + (kit || 'blue') : p == 'clothV' ? 'cloth' : p == 'cloth' ? 'ref_cloth' : p == 'arms' || p == 'skin' ? id + '_skin' : p == 'sock' ? id == 'ref' ? 'shoe' : 'sock' : p == 'farhair' ? id + '_hair3' : /^(head|belt|beard|hair)/.test(p) ? id + '_' + p : p; };
  // changes one property of a surface: colours are linear numbers
  R.tune = (n, prop, ...v) => {
    const m = look(n), [x] = v; if (/^marks/.test(n)) { m.side = THREE.FrontSide; touch(m, { TK_RAISE: '0.018' }); }
    if (prop == '_BaseMap') { x.anisotropy = 8; m.map = x; if (/^(marks|sensor)/.test(n)) m.alphaTest = .5; } else if (prop == '_BumpMap') { x.anisotropy = 8; m.normalMap = x; } else if (prop == '_BaseColor') m.color.setRGB(x, v[1], v[2]); else if (prop == '_BumpScale') m.normalScale.set(x, x); else if (prop == '_Smoothness') m.roughness = 1 - x; else if (prop == '_Cutoff') m.alphaTest = x; m.needsUpdate = true;
  };
  // a new surface copied from another one
  R.make = (n, from) => { const a = look(from), m = a.clone(); m.name = n; mats[n]?.dispose(); mats[n] = touch(m, a.defines, a.userData.pics); for (const b of people.values()) for (const p in b.parts) if (b.parts[p].userData.look == n) b.parts[p].material = m; };

  /* ---- bodies */
  const J = {}, files = {}, shapes = {}, inverse = {}; let list = null;
  // the skin of the chest takes over the slope of the neck where the two meet, so that no line shows
  const neck = ([hn, HP, HN], [n, P, N]) => { for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) > .2 || y < 1.2) continue; let best = 1, k = -1; for (let j = 0; j < hn; j++) { const a = HP[j * 3] - x, b = HP[j * 3 + 1] - y, c = HP[j * 3 + 2] - z, q = a * a + b * b + c * c; if (q < best) { best = q; k = j; } } const u = Math.min(1, Math.max(0, (.085 - Math.sqrt(best)) / .07)), w = u * u * (3 - 2 * u); if (!w) continue; let s = 0; for (let c = 0; c < 3; c++) { N[i * 3 + c] += (HN[k * 3 + c] - N[i * 3 + c]) * w; s += N[i * 3 + c] ** 2; } s = Math.sqrt(s) || 1; for (let c = 0; c < 3; c++) N[i * 3 + c] /= s; } };
  // a file: number of parts, then for each its name, points (place, slope, picture place), bones with weights, and triangles. Left and right are the other way round in the files
  function shape(id) {
    if (shapes[id]) return shapes[id]; const u8 = files[id]; if (!u8) return null; const d = new DataView(u8.buffer, u8.byteOffset), raw = {}, out = {}, I = () => (o += 4, d.getInt32(o - 4, true)); let o = 0;
    for (let c = I(); c--;) {
      const l = I(), nm = String.fromCharCode(...u8.subarray(o, o += l)), n = I(), ni = I(), P = new Float32Array(n * 3), S = new Float32Array(n * 3), U = new Float32Array(n * 2), B = new Uint8Array(n * 4), W = new Uint16Array(n * 4), ix = new Uint16Array(ni);
      for (let i = 0; i < n; i++, o += 32) { P[i * 3] = -d.getFloat32(o, true); S[i * 3] = -d.getFloat32(o + 12, true); for (let j = 1; j < 3; j++) { P[i * 3 + j] = d.getFloat32(o + j * 4, true); S[i * 3 + j] = d.getFloat32(o + 12 + j * 4, true); } U[i * 2] = d.getFloat32(o + 24, true); U[i * 2 + 1] = d.getFloat32(o + 28, true); }
      for (let i = 0; i < n; i++) { const k = u8[o++], w = []; for (let j = 0; j < k; j++, o += 5) w.push([u8[o], d.getFloat32(o + 1, true)]); w.sort((a, b) => b[1] - a[1]); w.length = Math.min(4, w.length); const s = w.reduce((a, b) => a + b[1], 0); w.forEach((x, j) => { B[i * 4 + j] = x[0]; W[i * 4 + j] = Math.round(x[1] / s * 65535); }); }
      for (let i = 0; i < ni; i += 3, o += 6) { ix[i] = d.getUint16(o, true); ix[i + 1] = d.getUint16(o + 4, true); ix[i + 2] = d.getUint16(o + 2, true); } raw[nm] = [n, P, S, U, B, W, ix];
    }
    if (raw.head && raw.skin) neck(raw.head, raw.skin);
    for (const nm in raw) { const [, P, S, U, B, W, ix] = raw[nm], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(S, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(B, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(V3(0, 1, 0), 1.2); g.userData.of = id; out[nm] = g; }
    delete files[id]; inverse[id] = ALL.map(b => new THREE.Matrix4().makeTranslation(...J[id][b].map(v => -v))); return shapes[id] = out;
  }
  const unzip = async u => new Uint8Array(await new Response((await fetch(u)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  R.body = id => { const parts = shape(id); return parts && { parts, joints: J[id] }; }; // a body at rest: its parts and joints; nothing while it still loads
  R.model = (id, joints, bytes) => { J[id] = joints; files[id] = bytes; for (const k in shapes[id]) shapes[id][k].dispose(); delete shapes[id]; for (const [g, b] of people) if (b.id == id) leave(g); };
  // the people who are needed first; everybody else follows while the menu is already open
  R.load = async (first, tick) => {
    list = await (await fetch('models/J.json')).json(); const get = async id => { const b = await unzip(`models/${id}.bin`); if (!J[id]) { J[id] = list[id]; files[id] = b; } tick?.(); }, env = fetch('tex/env.bin').then(r => r.arrayBuffer()).then(b => { const t = new THREE.DataTexture(new Uint16Array(b), 256, 128, THREE.RGBAFormat, THREE.HalfFloatType, THREE.EquirectangularReflectionMapping); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const g = new THREE.PMREMGenerator(R); R.hall = g.fromEquirectangular(t).texture; g.dispose(); t.dispose(); tick?.(); });
    await Promise.all([...first.map(get), env]); const dressUp = id => { shape(id); for (const p in shapes[id]) look(nameOf(id, p)); }; first.forEach(dressUp); for (const n of ['cloth', 'ref_cloth', 'vest_blue', 'vest_red', 'sock']) look(n);
    await R.settled(); R.rest = (async () => { for (const id in list) if (!first.includes(id)) await get(id).then(() => dressUp(id)).catch(e => problems.push(id + ': ' + e.message)); })();
  };
  R.settled = async () => { const till = performance.now() + 20000; while (waiting.size && performance.now() < till) await Promise.race([Promise.all(waiting), new Promise(r => setTimeout(r, 100))]); };

  const people = new Map(), crew = new THREE.Group(), SHADOWS = /^(cloth|clothV|clothD|skin|arms|head|capped|vest|helmet|belt|sock|glove|hair0)$/, one = new THREE.Matrix4(), pos = V3(), size = V3(), eye = V3(), frustum = new THREE.Frustum(), ball = new THREE.Sphere(V3(), 1.5), m4 = new THREE.Matrix4(); crew.matrixAutoUpdate = false;
  const leave = g => { const b = people.get(g); if (!b) return; crew.remove(b.o); b.skeleton.dispose(); people.delete(g); };
  function enter(g, a) {
    const S = shape(a.ch); if (!S) return null; const bones = ALL.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), skeleton = new THREE.Skeleton(bones, inverse[a.ch]), o = new THREE.Group(), parts = {}, around = new THREE.Sphere(V3(), 1); o.matrixAutoUpdate = false;
    for (const p in S) { const m = new THREE.SkinnedMesh(S[p]); m.matrixAutoUpdate = false; m.frustumCulled = false; m.boundingSphere = around; m.bind(skeleton, one); m.castShadow = SHADOWS.test(p); m.receiveShadow = true; parts[p] = m; o.add(m); } crew.add(o);
    const b = { id: a.ch, o, bones, skeleton, parts, around, on: '', far: false }; people.set(g, b); clothe(g, b, a); return b;
  }
  // which surface every part of one person has: the usual one, or one of their own
  function clothe(g, b, a) { const own = { ...R.looks[a.ch], ...g.userData.looks }; for (const p in b.parts) { const k = own[p] || Object.entries(own).find(([q]) => q.endsWith('*') && p.startsWith(q.slice(0, -1)))?.[1] || nameOf(a.ch, p, a.kitName); b.parts[p].userData.look = k; b.parts[p].material = look(k); } }
  R.dress = (g, part, name) => { (g.userData.looks ??= {})[part] = name; const b = people.get(g); if (b) clothe(g, b, g.userData.athlete); };
  function person(g, a) {
    let b = people.get(g); if (b && b.id != a.ch) { leave(g); b = null; } if (!a.p.pelvis) return; ball.center.copy(a.p.pelvis); if (b && !frustum.intersectsSphere(ball)) { b.o.visible = false; return; } b ??= enter(g, a); if (!b) return; b.seen = true; b.o.visible = true;
    const far = a.p.pelvis.distanceTo(eye); b.far = far > (b.far ? 2.3 : 2.7); let on = a.worn(); if (b.far) on = on.replace(/(hair|beard)\*/g, (_, h) => h == 'hair' && b.parts.farhair ? 'hair0 farhair' : `${h}0 ${h}3 ${h}6`); /* from afar three layers of hair look like nine, and fewer, wider locks like all */
    if (on !== b.on) { b.on = on; const l = on.split(' '); for (const p in b.parts) b.parts[p].visible = l.some(x => x == p || x.endsWith('*') && p.startsWith(x.slice(0, -1))); }
    size.setScalar(a.S); ALL.forEach((n, i) => { pos.copy(a.p[n]); if (i >= BONES.length) pos.add(a.lag[BONES.indexOf(n)]); b.bones[i].matrixWorld.compose(pos, a.q[n], size); }); b.around.center.copy(a.p.pelvis); here.push(a);
  }
  // the head guard and the glasses that somebody holds: the same shapes as on the head
  function piece(o) { const p = o.geometry.userData.piece; if (!p) return; const S = shape(p.ch); if (!S?.[p.part]) return; o.geometry = S[p.part]; o.material = look(nameOf(p.ch, p.part, p.kit)); }
  let here = []; const walk = o => { if (!o.visible) return; const a = o.userData.athlete; if (a) person(o, a); if (o.isMesh && o.geometry.userData.piece) piece(o); for (const c of o.children) walk(c); };

  /* ---- light */
  const light = (c, k) => { const l = new THREE.DirectionalLight(c, k); return l; }, sun = R.sun = light('#fff7ec', 5.5), fill = R.fill = light('#fff8f2', .38), rim = R.rim = light('#eef4ff', 2.5), sky = R.sky = new THREE.HemisphereLight('#fff', '#888', 0);
  sun.castShadow = true; sun.shadow.intensity = .86; sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 1.6; sun.shadow.mapSize.set(2048, 2048); { const c = sun.shadow.camera, w = 5; c.left = c.bottom = -w; c.right = c.top = w; c.near = 1; c.far = 22; }
  const from = V3(-3.5, 9, 2.5).normalize(), want = V3(), side = V3(), up = V3(), mid = V3(); let first = true;
  // where the main light stands, seen from the fight. It glides, and its shadow picture moves in whole dots, so that shadows never shake
  R.sunAt = (x, y, z) => { want.set(x, y, z).normalize(); if (first) { from.copy(want); first = false; } };
  function lights(cam, dt) {
    if (!first && from.distanceToSquared(want) > 1e-5) from.lerp(want, Math.min(1, dt * 3)).normalize(); const plain = R.plain, s = sun.shadow, dots = plain ? 1024 : 2048; if (s.mapSize.x != dots) { s.mapSize.set(dots, dots); s.map?.dispose(); s.map = null; }
    side.set(0, 0, 1).cross(from).normalize(); up.crossVectors(from, side); const d = 10 / dots, snap = v => Math.round(v / d) * d; mid.set(...R.focus).setY(.8); const x = snap(mid.dot(side)), y = snap(mid.dot(up)), z = mid.dot(from); mid.set(0, 0, 0).addScaledVector(side, x).addScaledVector(up, y).addScaledVector(from, z);
    sun.target.position.copy(mid); sun.position.copy(mid).addScaledVector(from, 11); cam.getWorldDirection(side); fill.position.copy(cam.position).sub(side).add(V3(0, .25, 0)); fill.target.position.copy(cam.position); rim.position.set(mid.x + side.x * 4 + side.z * 1.6, 4.2, mid.z + side.z * 4 - side.x * 1.6); rim.target.position.set(mid.x, 1, mid.z); for (const l of [sun, fill, rim]) { l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
  }

  /* ---- sweat that flies off when a kick lands: short streaks that face the camera, all in one shape */
  const drops = (() => {
    const n = 90, P = new Float32Array(n * 12), U = new Float32Array(n * 8), ix = new Uint16Array(n * 6), D = Array.from({ length: n }, () => ({ t: 9, life: 1, p: V3(), v: V3(), r: 0 })), a = V3(), s = V3(), q = V3(), any = () => Math.random() * 2 - 1; let next = 0; for (let i = 0; i < n; i++) { U.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); ix.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6); }
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), k = x.createRadialGradient(16, 16, 0, 16, 16, 16); k.addColorStop(0, '#fff'); k.addColorStop(.45, '#aaa'); k.addColorStop(1, '#000'); x.fillStyle = k; x.fillRect(0, 0, 32, 32); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#dfe6ff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.frustumCulled = false; o.visible = false; o.renderOrder = 5;
    return { o, hit(p, power) { for (let i = 8 + 60 * Math.min(1, power) | 0; i--;) { const d = D[next = (next + 1) % n]; d.t = 0; d.life = .3 + Math.random() * .4; d.p.set(p.x + any() * .06, p.y + any() * .06, p.z + any() * .06); d.v.set(any(), any() * .7 + .55, any()).normalize().multiplyScalar((.8 + Math.random() * 2.4) * (.7 + power * .7)); d.r = .0035 + Math.random() * .0045; } },
      move(dt) { let live = 0; for (let i = 0; i < n; i++) { const d = D[i], at = i * 12; if (d.t >= d.life) { P.fill(0, at, at + 12); continue; } live++; d.t += dt; d.v.y -= 7 * dt; d.v.multiplyScalar(1 - 1.4 * dt); d.p.addScaledVector(d.v, dt); const w = d.r * (1 - (d.t / d.life) ** 3); a.copy(d.v).normalize(); s.crossVectors(q.copy(eye).sub(d.p), a).normalize().multiplyScalar(w); a.multiplyScalar(w + d.v.length() * .009); const { x, y, z } = d.p; P.set([x - s.x - a.x, y - s.y - a.y, z - s.z - a.z, x + s.x - a.x, y + s.y - a.y, z + s.z - a.z, x - s.x + a.x, y - s.y + a.y, z - s.z + a.z, x + s.x + a.x, y + s.y + a.y, z + s.z + a.z], at); } if (live || o.visible) g.attributes.position.needsUpdate = true; o.visible = live > 0; } };
  })(); R.hit = drops.hit;

  let last = 0, main = null; R.stage = scene => { main = scene; scene.add(crew, drops.o, sun, sun.target, fill, fill.target, rim, rim.target, sky); };
  R.render = (scene, cam) => {
    if (scene !== main) return draw(scene, cam); const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; scene.updateMatrixWorld(); cam.updateMatrixWorld(); eye.setFromMatrixPosition(cam.matrixWorld); frustum.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const b of people.values()) b.seen = false; here = []; walk(scene); for (const [g, b] of people) if (!b.seen) { b.o.visible = false; let o = g; while (o && o !== scene) o = o.parent; if (!o) leave(g); }
    near.c.fill(0); near.k.fill(0); here.map(a => [(a.p.pelvis.x - R.focus[0]) ** 2 + (a.p.pelvis.z - R.focus[2]) ** 2, a]).sort((x, y) => x[0] - y[0]).slice(0, MEN).forEach(([, a], m) => { const s = a.S || 1; LIMB.forEach(([f, t, r], i) => { const p = a.p[f], q = a.p[t], o = (m * SEG + i) * 4, h = i == 1 ? .09 * s : 0; near.a.set([p.x, p.y + h, p.z, r * s], o); near.b.set([q.x, q.y + h + (i == 1 ? .03 : 0), q.z, 0], o); }); const c = a.p.pelvis; near.c.set([c.x, c.y, c.z, (1.75 * s) ** 2], m * 4); near.k.set(KIT[a.kitName] || (a.official || a.coach ? [.06, .06, .08, 1] : [.6, .6, .63, 1]), m * 4); });
    drops.move(dt); lights(cam, dt); draw(scene, cam);
  };
  return R;
}
