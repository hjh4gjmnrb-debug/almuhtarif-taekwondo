// The two championship halls: Fujairah (nine courts, the match is on the raised main one) and Qatar (five courts in a row, the match is on court 3).
// Other courts, officials and the crowd are light: one shared body, movement baked once from the game's own kicks, one draw call per kind.
import * as THREE from './three.module.min.js';
import { META, DATA } from './people.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, FPS = 20, FONT = '"Barlow Semi Condensed", Arial, sans-serif';
let seed = 7; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const u = seed / 2147483647; return b === undefined ? u * a : a + u * (b - a); }, pick = a => a[rnd(a.length) | 0];
const drawing = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, o); };
const word = (x, s, X, Y, px, color, max, wt = 800) => { x.font = `${wt} ${px}px ${FONT}`; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X, Y, max); };
const octagon = (x, S, m, r) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, R = r / Math.cos(Math.PI / 8) * m; x[i ? 'lineTo' : 'moveTo'](S / 2 + Math.cos(a) * R, S / 2 + Math.sin(a) * R); } x.closePath(); };

/* ---------- people ---------- */
// colours by body part: top, legs, gear, trim, skin, hair, feet
const PAL = [
  ['#eef0f3', '#eef0f3', '#1650d8', '#141416', '#b98763', '#1a1412', '#c9ccd2'], ['#eef0f3', '#eef0f3', '#d8161f', '#141416', '#a87552', '#1a1412', '#c9ccd2'],
  ['#f2f3f5', '#f0f1f3', '#f2f3f5', '#8c101c', '#b98763', '#16110f', '#e8eaee'], ['#1d2a52', '#1a2038', '#1d2a52', '#c4a24a', '#c59370', '#16110f', '#111214'],
  ['#b0161f', '#15161a', '#b0161f', '#ffffff', '#b98763', '#16110f', '#15161a'], ['#f3f1ea', '#f3f1ea', '#fff', '#d8d5cc', '#a87552', '#f1efe8', '#7a5a3c'],
  ['#131316', '#131316', '#131316', '#131316', '#c59370', '#131316', '#131316'], ['#2d5f8f', '#22262f', '#2d5f8f', '#ddd', '#8a5c40', '#120e0c', '#ddd'],
  ['#6d7480', '#2a2d36', '#6d7480', '#222', '#c59370', '#3a2519', '#222'], ['#2f7a55', '#23262e', '#2f7a55', '#eee', '#a87552', '#16110f', '#eee'], ['#d9a441', '#2a3a5c', '#d9a441', '#222', '#8a5c40', '#120e0c', '#222'], ['#9b9da2', '#9b9da2', '#9b9da2', '#85878c', '#a3a5aa', '#8d8f94', '#8d8f94'],
], CROWD = [3, 4, 5, 5, 6, 7, 8, 9, 10];
function bodies() {
  const bin = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)).buffer, G = {};
  for (const id in META) { const m = META[id], g = new THREE.BufferGeometry(), at = (T, o, w, nz) => new THREE.BufferAttribute(new T(bin, o, m.n * w), w, nz), q = new Int16Array(bin, m.pos, m.n * 3); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(q, v => v / 15000), 3)); g.setAttribute('normal', at(Int16Array, m.nor, 3, true)); g.setAttribute('part', at(Uint8Array, m.cls, 1)); g.setAttribute('sIdx', at(Uint8Array, m.si, 2)); g.setAttribute('sWgt', at(Uint8Array, m.sw, 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, m.idx, m.ni), 1)); G[id] = g; }
  return G;
}
// a sparring match, officials sitting and standing: played once with the real athletes, every bone kept 20 times a second
function bake({ Fighter, MOVES, full, STANCE, POSE, CORNER, bones }) {
  const box = new THREE.Scene(), b = new Fighter(box, 0, { kit: 'blue', ch: 'mohammed' }), r = new Fighter(box, 1, { kit: 'red', ch: 'mohammed' }), j = new Fighter(box, 2, { official: 1, ch: 'ref' }), rows = [], clip = {}, m4 = new THREE.Matrix4(), inv = new THREE.Matrix4();
  const keep = f => { const out = new Float32Array(bones * 12), J = Object.values(f.a.K.J); f.a.bones.forEach((q, i) => { const n = f.a.names[i], c = f.a.K.J[n], e = m4.multiplyMatrices(q.matrixWorld, inv.makeTranslation(-c.x, -c.y, -c.z)).elements; for (let k = 0; k < 3; k++) for (let c2 = 0; c2 < 4; c2++) out[i * 12 + k * 4 + c2] = e[c2 * 4 + k]; }); return out; };
  const film = (secs, step, who) => { const tr = who.map(() => []), dt = 1 / 40; for (let i = 0; i < secs * 40; i++) { step(i * dt, dt); if (i % 2 == 0) who.forEach((f, k) => tr[k].push(keep(f))); } return tr.map(t => { const at = [rows.length, t.length]; rows.push(...t); return at; }); };
  b.reset(0, -.85, 0); r.reset(0, .85, Math.PI); j.reset(1.9, 0, -Math.PI / 2); j.base = full(POSE.ref);
  const acts = [[1.4, b, 'dollyoF'], [2.5, r, 'cut'], [3.9, r, 'dollyo'], [4.35, b, 'dollyoHead'], [6.2, b, 'cut'], [6.9, r, 'dwichagi'], [8.6, r, 'dollyoHead'], [9.5, b, 'dollyo'], [10.6, r, 'dollyoF']], T = 13; let n = 0;
  [clip.blue, clip.red, clip.ref] = film(T, (t, dt) => {
    while (n < acts.length && t > acts[n][0]) { const [, f, id] = acts[n++], o = f == b ? r : b; if (!f.busy) f.start(id, o); if (!o.busy) o.cover = { z: MOVES[id].zone == 'head' ? 'head' : 'trunk', t: .6 }; }
    const near = acts.some(([a]) => t > a - .5 && t < a + .1), want = t > T - 1.6 ? 1.7 : near ? 1.25 : 1.75 + .15 * Math.sin(t * 2.3), gap = b.pos.distanceTo(r.pos), k = (gap - want) * 1.6;
    for (const f of [b, r]) { const z0 = f == b ? -.85 : .85, home = t > T - 2.2 ? [(z0 - f.pos.z) * (f == b ? 1 : -1) * 1.6, (0 - f.pos.x) * (f == b ? 1 : -1) * 1.6] : null; f.wish = home ? { f: home[0], s: home[1] } : { f: Math.max(-.8, Math.min(.9, k)), s: .35 * Math.sin(t * .9 + (f == b ? 0 : 2)) }; f.update(dt, f == b ? r : b); f.wind = 100; }
    const d = V3(1.9, 0, (b.pos.z + r.pos.z) / 2).sub(j.pos); j.wish = { f: d.dot(j.fwd) * .8, s: d.dot(V3(j.fwd.z, 0, -j.fwd.x)) * .8 }; j.update(dt, { pos: V3(0, 0, 0), a: { headPoint: () => V3(0, 1.3, 0) } });
  }, [b, r, j]);
  const seq = (list, base) => { j.reset(0, 0, 0); j.base = full(base); j.pose = full(list[0][0]); let i = 0; const go = () => { const [p, hold] = list[i++ % list.length]; j.play([{ p: full(p), d: .35, hold }], go); }; go(); return film(list.reduce((a, q) => a + q[1] + .35, 0), (t, dt) => j.update(dt, { pos: V3(0, 0, 4), a: { headPoint: () => V3(Math.sin(t * .8) * 1.5, 1.2, 4) } }), [j])[0]; };
  clip.sit = seq([[CORNER.sit, 1.8], [CORNER.shout, .7], [CORNER.sit, 1.3], [CORNER.point, .7], [CORNER.holdW, 1.2], [CORNER.sit, .8]], CORNER.sit);
  clip.cheer = seq([[CORNER.fists, .4], [CORNER.shout, .4], [{ ...CORNER.fists, AFy: .42, ABy: .42 }, .4]], CORNER.sit); clip.stand = seq([[CORNER.up, 2.2], [CORNER.other, .9], [CORNER.up, 1.4], [CORNER.explain, .8]], CORNER.up);
  const w = bones * 3, data = new Float32Array(w * 4 * rows.length); rows.forEach((q, i) => data.set(q, i * w * 4)); const tex = new THREE.DataTexture(data, w, rows.length, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; for (const f of [b, r, j]) f.a.dispose(); return { tex, clip };
}
const TIME = { value: 0 };
function castMaterial(film, shadow) {
  const pal = new Uint8Array(PAL.length * 7 * 4), c = new THREE.Color(); PAL.forEach((p, i) => p.forEach((h, k) => { c.set(h); pal.set([c.r, c.g, c.b].map(v => Math.round(Math.sqrt(v) * 255)).concat(255), (i * 7 + k) * 4); })); const pt = new THREE.DataTexture(pal, 7, PAL.length); pt.needsUpdate = true;
  const m = shadow ? new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) : new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { film: { value: film.tex }, pal: { value: pt }, time: TIME });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 act; attribute float part; attribute vec2 sIdx; attribute vec2 sWgt; uniform highp sampler2D film; uniform sampler2D pal; uniform float time; varying vec3 vTint;
mat4 boneAt(float b, float row) { int x = int(b + .5) * 3, y = int(row + .5); return transpose(mat4(texelFetch(film, ivec2(x, y), 0), texelFetch(film, ivec2(x + 1, y), 0), texelFetch(film, ivec2(x + 2, y), 0), vec4(0., 0., 0., 1.))); }
mat4 body(float b) { float f = mod(time * ${FPS}. + act.z, act.y), a = floor(f); return boneAt(b, act.x + a) * (1. - fract(f)) + boneAt(b, act.x + mod(a + 1., act.y)) * fract(f); }`);
    if (shadow) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec4 hip = body(0.) * vec4(0., .9, 0., 1.); vec3 transformed = vec3(position.x + hip.x, .012, position.z + hip.z);');
    else {
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 M = body(sIdx.x) * sWgt.x + body(sIdx.y) * sWgt.y; vec3 objectNormal = mat3(M) * normal; vec3 tint = texelFetch(pal, ivec2(int(part + .5), int(act.w + .5)), 0).rgb; vTint = tint * tint;').replace('#include <begin_vertex>', 'vec3 transformed = (M * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;');
    }
  }; m.customProgramCacheKey = () => 'cast' + !!shadow; return m;
}
const instanced = (geo, mat, list, put) => { const o = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach((v, i) => { const [p, yaw, s] = put(v); o.setMatrixAt(i, M.compose(p, q.setFromEuler(e.set(0, yaw || 0, 0)), s || V3(1, 1, 1))); }); o.frustumCulled = false; return o; };
// actors: [kind of body, clip, x, y, z, yaw, colours, phase]
function troupe(kit, list) {
  const g = new THREE.Group(), all = [...list]; for (const id of ['athlete', 'person']) { const L = list.filter(a => a[0] == id); if (!L.length) continue; const geo = kit.geo[id].clone(), o = instanced(geo, kit.mat, L, a => [V3(a[2], a[3], a[4]), a[5]]); geo.setAttribute('act', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(a => [...kit.film.clip[a[1]], a[7] * FPS, a[6]])), 4)); g.add(o); }
  const disc = new THREE.CircleGeometry(.36, 18).rotateX(-Math.PI / 2); disc.setAttribute('act', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(a => [...kit.film.clip[a[1]], a[7] * FPS, a[6]])), 4)); g.add(instanced(disc, kit.shade, all, a => [V3(a[2], a[3], a[4]), a[5]])); return g;
}
// pictures of sitting spectators (and grey statues for the wall), taken once from the same bodies
function portraits(R, kit) {
  const cols = 9, rowsN = 3, W = 1152, H = 512, rt = new THREE.WebGLRenderTarget(W, H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }), s = new THREE.Scene(), L = new THREE.DirectionalLight('#fff', 2.4); L.position.set(-2, 5, 4); s.add(L, new THREE.HemisphereLight('#fff', '#667', 1.6));
  const list = []; for (let r = 0; r < rowsN; r++) for (let c = 0; c < cols; c++) list.push(['person', r == 2 ? 'cheer' : 'sit', c * 1.0, -r * 1.5, 0, 0, CROWD[c], r == 2 ? c * .31 : r * 2.4 + c * .55]);
  const g = troupe(kit, list); g.children.at(-1).visible = false; s.add(g); const cam = new THREE.OrthographicCamera(-.5, cols - .5, 1.42, -3.08, .1, 20); cam.position.set(0, 0, 8); const t0 = TIME.value; TIME.value = 0; const was = R.getRenderTarget(), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setRenderTarget(rt); R.setClearColor('#30343c', 0); R.clear(); R.render(s, cam); R.setRenderTarget(was); R.setClearColor(cc, ca); TIME.value = t0;
  return { tex: rt.texture, cols, rows: rowsN };
}
function crowd(shots, seats) { // seats: [x, y, z, yaw]
  const geo = new THREE.PlaneGeometry(1, 1.5).translate(0, .67, 0), cell = []; const m = new THREE.MeshBasicMaterial({ map: shots.tex, alphaTest: .45, color: '#c9ccd4' });
  const o = instanced(geo, m, seats, s => { cell.push(rnd(shots.cols) | 0, rnd() < .3 ? 2 : rnd(2) | 0, rnd(6.28)); return [V3(s[0], s[1], s[2]), s[3], V3(1, 1, 1)]; }); geo.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(cell), 3));
  m.onBeforeCompile = s => { s.uniforms.time = TIME; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cell; uniform float time;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (vec2(cell.x, ${shots.rows - 1}. - cell.y) + uv) / vec2(${shots.cols}., ${shots.rows}.);`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += cell.y > 1.5 ? .07 * abs(sin(time * 5. + cell.z)) : .012 * sin(time * 1.3 + cell.z);'); }; m.customProgramCacheKey = () => 'crowd'; return o;
}

/* ---------- building blocks ---------- */
// a rounded rectangle walked once round, d metres outside the inner one; [x, z, length so far, inward yaw]
const ring = (A, B, r, d) => { const P = [], a = A + d - (r + d), b = B + d - (r + d), R = r + d; let L = 0; for (const [cx, cz, s] of [[a, b, 0], [-a, b, 1], [-a, -b, 2], [a, -b, 3]]) for (let i = 0; i <= 8; i++) { const t = (s + i / 8) * Math.PI / 2, x = cx + Math.cos(t) * R, z = cz + Math.sin(t) * R; P.push([x, z, t]); } P.push([...P[0]]); const out = []; P.forEach((p, i) => { if (i) { const q = P[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 2)); for (let k = 1; k <= n; k++) { const u = k / n, x = q[0] + (p[0] - q[0]) * u, z = q[1] + (p[1] - q[1]) * u; L += Math.hypot(p[0] - q[0], p[1] - q[1]) / n; out.push([x, z, L]); } } else out.push([p[0], p[1], 0]); }); return out; };
class Strips { // surfaces between two walks round the hall, collected into one mesh
  constructor() { this.p = []; this.uv = []; this.c = []; this.i = []; }
  add(a, ya, b, yb, { len = 1, color = () => [1, 1, 1], skip } = {}) { for (let k = 0; k < a.length - 1; k++) { const c = color(k, a[k]); if (skip?.(k, a[k])) continue; const o = this.p.length / 3; for (const [q, y, v] of [[a[k], ya, 0], [a[k + 1], ya, 0], [b[k + 1], yb, 1], [b[k], yb, 1]]) { this.p.push(q[0], y, q[1]); this.uv.push(q[2] / len, v); this.c.push(...c); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } return this; }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); mat.side = THREE.DoubleSide; mat.vertexColors = true; const o = new THREE.Mesh(g, mat); o.frustumCulled = false; return o; }
}
const FACE = THREE.FrontSide;
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// rows of seats going up from (d0, y0); tones(k, row) gives the seat colour, a null leaves an aisle
function stand(hall, [A, B, r], d0, y0, rows, rise, depth, tones, fill, taken) {
  const steps = new Strips(), seats = new Strips();
  for (let i = 0; i < rows; i++) {
    const y = y0 + i * rise, a = ring(A, B, r, d0 + i * depth), b = a.map((p, k) => p), c = ring(A, B, r, d0 + (i + 1) * depth), n = Math.min(a.length, c.length); void b; const fit = (p, q) => q.length == p.length ? q : p.map((_, k) => q[Math.round(k * (q.length - 1) / (p.length - 1))]), c2 = fit(a, c);
    steps.add(a, y - rise, a, y, { color: () => lin('#4d5058') }).add(a, y, c2, y, { color: () => lin('#6a6d75') });
    const mid = a.map((p, k) => [(p[0] * .45 + c2[k][0] * .55), (p[1] * .45 + c2[k][1] * .55), p[2]]), all = mid.at(-1)[2], tone = (k, p) => tones(Math.floor((p[2] + .01) / all * tones.blocks), i);
    seats.add(mid, y + .02, mid, y + .66, { len: 4, color: (k, p) => lin(tone(k, p) || '#000'), skip: (k, p) => !tone(k, p) });
    for (let k = 0; k < mid.length - 1; k++) if (tone(k, mid[k])) { const p = mid[k], q = mid[k + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), N = Math.max(1, Math.round(L / .55)); for (let s = 0; s < N; s++) if (rnd() < fill(p, i)) { const u = (s + .5) / N, x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u; taken.push([x * .996, y - .02, z * .996, Math.atan2(-(q[1] - p[1]), q[0] - p[0])]); } }
  }
  const back = drawing(256, 64, x => { x.clearRect(0, 0, 256, 64); for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#fff'); g.addColorStop(.62, '#d8d8d8'); g.addColorStop(.66, '#8a8a8a'); g.addColorStop(1, '#b8b8b8'); x.fillStyle = g; x.beginPath(); x.roundRect(i * 32 + 2, 3, 28, 61, 8); x.fill(); } }); back.wrapS = THREE.RepeatWrapping;
  hall.add(steps.mesh(new THREE.MeshLambertMaterial()), seats.mesh(new THREE.MeshLambertMaterial({ map: back, alphaTest: .5 })));
}
const boxes = (hall, mat, list) => { const o = instanced(new THREE.BoxGeometry(1, 1, 1), mat, list, b => [V3(b[0], b[1], b[2]), b[6] || 0, V3(b[3], b[4], b[5])]), c = new THREE.Color(); list.forEach((b, i) => o.setColorAt(i, c.set(b[7] || '#fff'))); hall.add(o); return o; };
// what every other court has: athletes, referee, two coaches, corner judges, a table with officials and a score screen
function courtLife(x, y, z, yaw, acts, solid, screens, cloth) {
  const c = Math.cos(yaw), s = Math.sin(yaw), W = (a, b) => [x + a * c + b * s, y, z - a * s + b * c], ph = rnd(13), put = (id, clip, a, b, h, pal, p = rnd(9)) => { const q = W(a, b); acts.push([id, clip, ...q, yaw + h, pal, p]); }, solidAt = (a, b, h, w, t, d, col, r = 0) => { const q = W(a, b); solid.push([q[0], y + h, q[2], w, t, d, yaw + r, col]); };
  put('athlete', 'blue', 0, 0, 0, 0, ph); put('athlete', 'red', 0, 0, 0, 1, ph); put('person', 'ref', 0, 0, 0, 2, ph);
  for (const e of [-1, 1]) { put('person', 'sit', 5.0, e * 2, -Math.PI / 2, 4); solidAt(5.0, e * 2, .22, .42, .44, .42, '#1b1c20'); solidAt(4.3, e * 2, .3, .06, .6, 1.2, e < 0 ? '#1546d8' : '#d3141f'); put('person', 'sit', -4.6, e * 4.2, Math.PI / 2 + e * .7, 3); solidAt(-4.6, e * 4.2, .22, .42, .44, .42, '#1b1c20', e * .7); }
  for (const b of [-.9, 0, .9]) { put('person', 'sit', 6.0, b, -Math.PI / 2, 3); solidAt(5.45, b + .1, .80, .28, .2, .36, '#0d0e12'); } solidAt(5.45, 0, .37, .7, .72, 3.0, cloth); solidAt(6.05, 0, .22, .42, .44, 2.5, '#1b1c20');
  const q = W(5.2, 3.6); screens.push([q[0], y + 1.55, q[2], yaw - Math.PI / 2]); solidAt(5.2, 3.6, .6, .07, 1.2, .07, '#1b1c20'); if (rnd() < .7) put('person', 'stand', 5.4, -3.8, -Math.PI / 2, pick([3, 4, 7]));
}
function scoreScreens(hall, list) {
  const t = drawing(512, 1024, x => { for (let i = 0; i < 4; i++) { const y = i * 256; x.fillStyle = '#0b0d14'; x.fillRect(0, y, 512, 256); x.fillStyle = '#1650d8'; x.fillRect(8, y + 60, 244, 188); x.fillStyle = '#d3141f'; x.fillRect(260, y + 60, 244, 188); word(x, `R${1 + i % 3}   ${['1:12', '0:47', '1:38', '0:09'][i]}`, 256, y + 32, 44, '#ffe34d'); word(x, '' + [4, 11, 7, 2][i], 130, y + 160, 170, '#fff'); word(x, '' + [6, 8, 7, 5][i], 382, y + 160, 170, '#fff'); } });
  const g = new THREE.PlaneGeometry(1.25, .72), o = instanced(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }), list, s => [V3(s[0], s[1], s[2]), s[3]]); g.setAttribute('row', new THREE.InstancedBufferAttribute(new Float32Array(list.map((_, i) => i % 4)), 1)); o.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float row;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2(uv.x, (uv.y + row) / 4.);'); }; o.material.customProgramCacheKey = () => 'score'; hall.add(o);
}
const flat = (hall, w, d, m, x, y, z, yaw = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.rotation.y = yaw; hall.add(o); return o; };
const sign = (hall, w, h, t, x, y, z, yaw, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, ...o })); m.position.set(x, y, z); m.rotation.y = yaw; hall.add(m); return m; };
const grain = (x, S, n = 5000, a = .03) => { for (let i = 0; i < n; i++) { x.fillStyle = rnd() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.3})`; x.fillRect(rnd(S), rnd(S), S / 380, S / 380); } };

/* ---------- Fujairah ---------- */
function fujairah(kit) {
  const h = new THREE.Group(), acts = [], solid = [], screens = [], Y = -.8, courts = [[11, 10.6], [11, -10.6], [-1.6, 14.8], [-1.6, -14.8], [11, 21.8], [11, -21.8], [-1.6, 26], [-1.6, -26]], bowl = [17.5, 33, 11];
  flat(h, 90, 110, new THREE.MeshLambertMaterial({ color: '#2a63b4' }), 0, Y - .02, 0);
  // the main court: a raised eight-sided stage with sloping pale green sides and black steps
  const S = 2048, m = S / 15.4, top = drawing(S, S, x => { x.fillStyle = '#3d4047'; x.fillRect(0, 0, S, S); octagon(x, S, m, 4); x.fillStyle = '#e9eaec'; x.fill(); octagon(x, S, m, 3.4); x.fillStyle = '#44474e'; x.fill(); x.strokeStyle = 'rgba(0,0,0,.20)'; x.lineWidth = 2.5; for (let i = -8; i <= 8; i++) { x.beginPath(); x.moveTo(S / 2 + i * m, 0); x.lineTo(S / 2 + i * m, S); x.moveTo(0, S / 2 + i * m); x.lineTo(S, S / 2 + i * m); x.stroke(); } grain(x, S, 16000, .035); });
  const og = new THREE.CircleGeometry(7.7 / Math.cos(Math.PI / 8), 8, Math.PI / 8).rotateX(-Math.PI / 2), uv = og.attributes.uv, ps = og.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 15.4 + .5, .5 - ps.getZ(i) / 15.4); const stage = new THREE.Mesh(og, new THREE.MeshLambertMaterial({ map: top })); stage.receiveShadow = true; h.add(stage);
  const face = t => drawing(1024, 192, (x, w, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dfe9c4'); g.addColorStop(1, '#c9d8a8'); x.fillStyle = g; x.fillRect(0, 0, w, H); x.fillStyle = '#17181c'; x.fillRect(0, 0, w, 8); if (t) word(x, t, w / 2, H / 2 + 6, 92, '#2c3340', w * .9); else { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#26282e' : '#111216'; x.fillRect(330, 8 + i * 46, 364, 46); } } }), sides = [face('ALFUJAIRAH ARENA'), face(''), face('AL MUHTARIF TAEKWONDO')];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r0 = 7.7, r1 = 8.9, w0 = r0 * Math.tan(Math.PI / 8), w1 = r1 * Math.tan(Math.PI / 8), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w1, Y, r1, w1, Y, r1, w0, 0, r0, -w0, 0, r0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: sides[i % 2 ? 1 : i % 4 ? 2 : 0] })); o.rotation.y = a; h.add(o); }
  // the other eight courts
  const M = 768, k = M / 11, mat = drawing(M, M, x => { x.clearRect(0, 0, M, M); octagon(x, M, k, 5.35); x.fillStyle = '#4b4e55'; x.fill(); octagon(x, M, k, 4); x.fillStyle = '#e4e5e8'; x.fill(); octagon(x, M, k, 3.4); x.fillStyle = '#52555c'; x.fill(); }); const mm = instanced(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: mat, alphaTest: .5 }), courts, c => [V3(c[0], Y + .03, c[1])]); h.add(mm); for (const [x, z] of courts) courtLife(x, Y + .03, z, 0, acts, solid, screens, '#cfdcae');
  // officials of the main court, in front of and behind the stage
  for (const e of [1, -1]) { for (const z of [-2.1, -1.2, -.3, .6, 1.5, 2.4]) { acts.push(['person', 'sit', e * 10.35 - (e > 0 ? 0 : 0), Y, z * (e > 0 ? .55 : 1), -e * Math.PI / 2, 3, rnd(9)]); } solid.push([e * 9.75, Y + .37, 0, .7, .74, e > 0 ? 3.6 : 6, 0, '#cfdcae'], [e * 10.4, Y + .22, 0, .42, .44, e > 0 ? 3.2 : 5.4, 0, '#153a8c']); }
  // curved printed wall, then blue and grey seats
  const wall = new Strips().add(ring(...bowl, 0), Y, ring(...bowl, 0), Y + 3.9, { len: 26 }), wt = drawing(2048, 320, (x, w, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#b9d3a4'); g.addColorStop(.55, '#b4bab4'); g.addColorStop(1, '#9ea3a3'); x.fillStyle = g; x.fillRect(0, 0, w, H); word(x, 'ALFUJAIRAH', 420, 130, 150, '#7d3b36', 700); word(x, 'ARENA', 420, 238, 84, '#33373d', 560); word(x, 'AL MUHTARIF', 1450, 130, 130, '#7d3b36', 760); word(x, 'TAEKWONDO', 1450, 234, 84, '#33373d', 640); }); wt.wrapS = THREE.RepeatWrapping; h.add(wall.mesh(new THREE.MeshLambertMaterial({ map: wt })));
  const taken = [], blocks = (f, n) => Object.assign(f, { blocks: n }); stand(h, bowl, .5, 3.25, 9, .46, .86, blocks((n, r) => n % 9 == 8 ? null : n % 27 == 4 ? '#c9952e' : r > 5 || n % 18 < 8 ? '#a3a9b0' : '#1f59b8', 108), p => p[0] > 0 && Math.abs(p[1]) < 9 ? 0 : .42, taken);
  // the big screen above the wall, on both long sides
  const led = drawing(1536, 512, (x, w, H) => { x.fillStyle = '#07090f'; x.fillRect(0, 0, w, H); const g = x.createRadialGradient(w / 2, H * .92, 10, w / 2, H * .92, 620); g.addColorStop(0, 'rgba(120,170,255,.95)'); g.addColorStop(.12, 'rgba(50,100,255,.55)'); g.addColorStop(1, 'rgba(10,20,60,0)'); x.fillStyle = g; x.fillRect(0, 0, w, H); word(x, 'ALFUJAIRAH ARENA', w / 2, 190, 170, '#fff', 1300); word(x, 'MAIN COURT', w / 2, 330, 84, '#ff5a4f'); }); for (const e of [1, -1]) sign(h, 15, 5, led, e * 18.3, 6.2, 0, -e * Math.PI / 2);
  // dark roof with trusses and rows of lamps
  flat(h, 90, 110, new THREE.MeshBasicMaterial({ color: '#3a3e47', side: THREE.DoubleSide }), 0, 14, 0); const up = new Strips().add(ring(...bowl, 8.3), 7, ring(...bowl, 8.3), 14.2); h.add(up.mesh(new THREE.MeshLambertMaterial({ color: '#7b818c' }))); const beams = [], lamps = []; for (let z = -36; z <= 36; z += 8) beams.push([0, 12.6, z, 52, .18, .18, 0, '#666b75'], [0, 13.3, z, 52, .18, .18, 0, '#50555e']); for (let x = -20; x <= 20; x += 10) beams.push([x, 12.9, 0, .18, .18, 80, 0, '#666b75']); for (let z = -36; z <= 36; z += 8) for (let x = -18; x <= 18; x += 4) lamps.push([x, 12.4, z, .7, .16, .4]); boxes(h, new THREE.MeshLambertMaterial(), beams); boxes(h, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3.2) }), lamps);
  finishHall(h, kit, acts, solid, screens, taken); return h;
}
/* ---------- Qatar ---------- */
function qatar(kit) {
  const h = new THREE.Group(), acts = [], solid = [], screens = [], P = 12.6, courts = [-2, -1, 1, 2].map(i => i * P), bowl = [36, 14, 9];
  flat(h, 130, 90, new THREE.MeshLambertMaterial({ color: '#9c2a34' }), 0, -.05, 0);
  const court = (S, base, inner, n, W) => drawing(S, S, x => { const m = S / P; x.fillStyle = base; x.fillRect(0, 0, S, S); octagon(x, S, m, 4); x.fillStyle = '#f0e04a'; x.fill(); octagon(x, S, m, 3.4); x.fillStyle = inner; x.fill(); x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = S / 900; for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(S / 2 + i * m, 0); x.lineTo(S / 2 + i * m, S); x.moveTo(0, S / 2 + i * m); x.lineTo(S, S / 2 + i * m); x.stroke(); } x.save(); x.translate(S / 2, S / 2); for (const a of [1, -1]) { x.save(); x.rotate(Math.PI / 2); word(x, 'COURT ' + n, 0, a * S * .395, S * .045, 'rgba(240,224,74,.95)'); x.restore(); } x.restore(); grain(x, S, W, .03); });
  const main = flat(h, P, P, new THREE.MeshLambertMaterial({ map: court(2048, '#0f6fc6', '#1480dc', 3, 14000) }), 0, 0, 0); main.receiveShadow = true;
  courts.forEach((x, i) => { flat(h, P, P, new THREE.MeshLambertMaterial({ map: court(768, '#2b3590', '#333fa3', [1, 2, 4, 5][i], 3000) }), x, 0, 0); courtLife(x, 0, 0, Math.PI / 2, acts, solid, screens, '#4b2a86'); });
  // tables and low purple boards along both sides
  const bt = drawing(1024, 96, x => { x.fillStyle = '#46258a'; x.fillRect(0, 0, 1024, 96); word(x, 'QATAR ARENA', 256, 50, 62, '#fff'); word(x, 'AL MUHTARIF', 768, 50, 62, '#f0e04a'); }); bt.wrapS = THREE.RepeatWrapping; const low = new Strips().add(ring(...bowl, -1.2), -.05, ring(...bowl, -1.2), .75, { len: 9 }); const front = low.mesh(new THREE.MeshLambertMaterial({ map: bt })); front.material.side = FACE; h.add(front, new Strips().add(ring(...bowl, -1.17), -.05, ring(...bowl, -1.17), .75, { color: () => lin('#2c1a58') }).mesh(new THREE.MeshLambertMaterial()));
  for (const e of [1, -1]) { for (const z of [-1.6, -.7, .2, 1.1]) acts.push(['person', 'sit', z + .2, -.05, e * 8.7, e > 0 ? Math.PI : 0, 3, rnd(9)]); solid.push([0, .33, e * 8.1, 4.4, .72, .7, 0, '#4b2a86'], [0, .17, e * 8.75, 4, .44, .42, 0, '#1b1c20']); }
  // lower bowl, two lit ribbons, upper bowl: maroon and cream seats
  const blocks = (f, n) => Object.assign(f, { blocks: n }), taken = [], tone = blocks((n, r) => n % 7 == 6 ? null : ((n / 7 | 0) + (r > 4 ? 1 : 0)) % 3 ? '#d9d4c8' : '#6b1426', 112), deep = blocks((n, r) => n % 7 == 6 ? null : ((n / 7 | 0) + (r > 3 ? 1 : 0)) % 2 ? '#cfcabd' : '#5a1020', 112); const wall = new Strips().add(ring(...bowl, 0), -.05, ring(...bowl, 0), 1.2, { color: () => lin('#8a8d94') }); h.add(wall.mesh(new THREE.MeshLambertMaterial()));
  stand(h, bowl, .1, 1.4, 9, .44, .86, tone, () => .38, taken); stand(h, bowl, 9.2, 8.4, 7, .55, .86, deep, () => .16, taken);
  const rt = drawing(2048, 64, x => { x.fillStyle = '#cfc4f2'; x.fillRect(0, 0, 2048, 64); for (let i = 0; i < 4; i++) { x.fillStyle = '#7a1734'; x.fillRect(i * 512 + 440, 0, 72, 64); word(x, 'QATAR ARENA  TAEKWONDO', i * 512 + 220, 34, 42, '#35215c', 420); } }); rt.wrapS = THREE.RepeatWrapping; for (const y of [5.6, 7.2]) h.add(new Strips().add(ring(...bowl, 8.6), y, ring(...bowl, 8.6), y + .75, { len: 22 }).mesh(new THREE.MeshBasicMaterial({ map: rt }))); h.add(new Strips().add(ring(...bowl, 8.9), 5, ring(...bowl, 8.9), 8.4, { color: () => lin('#2a2024') }).mesh(new THREE.MeshLambertMaterial()));
  // golden roof with ribs and a ring of lamps
  const roof = drawing(1024, 256, (x, w, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d9a63a'); g.addColorStop(.6, '#8a6425'); g.addColorStop(1, '#4a3a20'); x.fillStyle = g; x.fillRect(0, 0, w, H); x.strokeStyle = 'rgba(40,26,8,.55)'; x.lineWidth = 3; for (let i = 0; i <= 32; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, H); x.moveTo(i * 32 + 32, 0); x.lineTo(i * 32, H); x.stroke(); } }); roof.wrapS = THREE.RepeatWrapping; const R0 = ring(...bowl, 15.5), R1 = R0.map(p => [p[0] * .30, p[1] * .30, p[2]]); h.add(new Strips().add(R0, 12.3, R1, 19.5, { len: 40 }).mesh(new THREE.MeshBasicMaterial({ map: roof })), new Strips().add(R1, 19.5, R1.map(p => [0, 0, p[2]]), 20, { color: () => lin('#c08f30') }).mesh(new THREE.MeshBasicMaterial())); const lamps = R0.filter((_, i) => i % 2 == 0).map(p => [p[0] * .74, 14.6, p[1] * .74, .6, .3, .6]); boxes(h, new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 4.2) }), lamps);
  // hanging screens over the main court
  const s1 = drawing(768, 512, (x, w, H) => { x.fillStyle = '#c9b2ef'; x.fillRect(0, 0, w, H); word(x, 'QATAR', w / 2, 190, 210, '#47123a'); word(x, 'ARENA', w / 2, 360, 150, '#47123a'); }), s2 = drawing(768, 512, (x, w, H) => { x.fillStyle = '#0b0e1c'; x.fillRect(0, 0, w, H); for (let i = 0; i < 5; i++) { x.fillStyle = '#1b46b8'; x.fillRect(110, 22 + i * 96, 300, 76); x.fillStyle = '#b8182a'; x.fillRect(430, 22 + i * 96, 300, 76); word(x, '' + (i + 1), 56, 62 + i * 96, 66, '#ffe34d'); word(x, '' + [3, 9, 5, 12, 6][i], 260, 62 + i * 96, 66, '#fff'); word(x, '' + [7, 4, 5, 10, 2][i], 580, 62 + i * 96, 66, '#fff'); } });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; sign(h, 5.2, 3.4, s1, Math.sin(a) * 2.62, 10.2, Math.cos(a) * 2.62, a); sign(h, 3.9, 2.6, s2, Math.sin(a) * 1.97, 7.05, Math.cos(a) * 1.97, a); } boxes(h, new THREE.MeshLambertMaterial(), [[0, 10.2, 0, 5.2, 3.5, 5.2, 0, '#15161b'], [0, 7.05, 0, 3.9, 2.7, 3.9, 0, '#15161b'], [0, 15.5, 0, .3, 8, .3, 0, '#333']]);
  finishHall(h, kit, acts, solid, screens, taken); return h;
}
function finishHall(h, kit, acts, solid, screens, taken) { boxes(h, new THREE.MeshLambertMaterial(), solid); scoreScreens(h, screens); h.add(troupe(kit, acts), crowd(kit.shots, taken)); }

export const VENUES = [{ id: 'hall', name: 'Al Muhtarif Club' }, { id: 'fujairah', name: 'Alfujairah Arena' }, { id: 'qatar', name: 'Qatar Arena' }];
// how each hall is lit: background, haze, soft light from above and below, main light, rim light
export const MOOD = { fujairah: { back: '#343a46', fog: [30, 120], sky: '#e8eefc', ground: '#4d6a94', hemi: 1.15, key: 2.5, rim: 1.2, env: ['#5a606c', '#2c5fa8', '#f2f6ff', 11], envK: .72 }, qatar: { back: '#241b1e', fog: [40, 120], sky: '#fff2e2', ground: '#8a4a55', hemi: 1.15, key: 2.6, rim: 1.2, env: ['#6a5a48', '#a02a3a', '#fff4e4', 11], envK: .70 } };
export function buildVenues(R, tools) { // each hall is made the first time it is needed
  let kit; const made = {}; return {
    get(id) { if (made[id]) return made[id]; if (!kit) { const film = bake(tools); kit = { film, geo: bodies(), mat: castMaterial(film), shade: castMaterial(film, 1) }; kit.shots = portraits(R, kit); } seed = 7; return made[id] = id == 'qatar' ? qatar(kit) : fujairah(kit); },
    tick(dt) { TIME.value = (TIME.value + dt) % 10400; },
  };
}
