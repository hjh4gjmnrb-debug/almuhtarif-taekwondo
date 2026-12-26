// Athlete: skinned body + a small pose solver (planted feet, kicking leg, arms, torso).
import * as THREE from './three.module.min.js';
const A = window.ATHLETE, BIN = Uint8Array.from(atob(window.ATHLETE_BIN), c => c.charCodeAt(0)).buffer;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const wrap = a => { a = (a + 180) % 360; return a < 0 ? a + 180 : a - 180; };
const BI = Object.fromEntries(A.bones.map((n, i) => [n, i]));

/* ---------- one rig and one set of meshes per person ---------- */
// what the selection screen shows about each athlete; `ar` is the name embroidered on the belt
const BIO = { ahmed: { age: 30, sex: 'Male', cm: 173, dan: 3 }, mohammed: { age: 25, sex: 'Male', cm: 172, dan: 5 }, alhooti: { age: 23, sex: 'Male', cm: 187, dan: 4 } };
export const PEOPLE = Object.entries(A.chars).filter(([, c]) => c.name).map(([id, c]) => ({ id, name: c.name, h: c.h, kg: c.kg || 70, ...BIO[id] }));
// the two hanging ends of the belt: across (0..1), along (0 at the knot, 1 at the tip) and which end (0 waist and knot, 1 and 2 the ends)
function tails(g) {
  const P = g.attributes.position, I = g.index, n = P.count, up = Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] != i) i = up[i] = up[up[i]]; return i; }, seen = {}, out = new Float32Array(n * 3), parts = {};
  for (let i = 0; i < n; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(4)).join(); if (k in seen) up[top(i)] = top(seen[k]); else seen[k] = i; }
  for (let i = 0; i < I.count; i += 3) { up[top(I.getX(i))] = top(I.getX(i + 1)); up[top(I.getX(i + 1))] = top(I.getX(i + 2)); }
  for (let i = 0; i < n; i++) (parts[top(i)] ??= []).push(i);
  for (const v of Object.values(parts)) {
    const by = [...v].sort((a, b) => P.getY(a) - P.getY(b)); if (P.getY(by[0]) > .85) continue;
    const mid = l => l.reduce((s, i) => [s[0] + P.getX(i) / l.length, s[1] + P.getY(i) / l.length], [0, 0]), m = Math.max(6, v.length * .06 | 0), lo = mid(by.slice(0, m)), hi = mid(by.slice(-m)), L = Math.hypot(lo[0] - hi[0], lo[1] - hi[1]), dx = (lo[0] - hi[0]) / L, dy = (lo[1] - hi[1]) / L;
    const at = v.map(i => { const x = P.getX(i) - hi[0], y = P.getY(i) - hi[1]; return [x * -dy + y * dx, x * dx + y * dy]; }), r = q => { const l = at.map(a => a[q]); return [Math.min(...l), Math.max(...l)]; }, [a0, a1] = r(0), [b0, b1] = r(1);
    v.forEach((i, k) => out.set([(at[k][0] - a0) / (a1 - a0), (at[k][1] - b0) / (b1 - b0), lo[0] < 0 ? 1 : 2], i * 3));
  }
  return new THREE.BufferAttribute(out, 3);
}
const RIGS = {}, attrs = new Map();
function rig(id) {
  if (RIGS[id]) return RIGS[id]; const C = A.chars[id], J = {}, GEO = {}; for (const k in C.joints) J[k] = V3(...C.joints[k]);
  const at = (T, o, c, z, nz) => { const k = [T.name, o, c].join(); if (!attrs.has(k)) attrs.set(k, new THREE.BufferAttribute(new T(BIN, o, c * z), z, nz)); return attrs.get(k); };
  for (const n in C.pieces) {
    const p = C.pieces[n], g = new THREE.BufferGeometry(), pos = new Float32Array(p.n * 3), q = new Int16Array(BIN, p.pos, p.n * 3); for (let i = 0; i < pos.length; i++) pos[i] = q[i] / 15000;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', at(Int16Array, p.nor, p.n, 3, true)); g.setAttribute('uv', at(Uint16Array, p.uv, p.n, 2, true)); g.setAttribute('skinIndex', at(Uint8Array, p.si, p.n, 4)); g.setAttribute('skinWeight', at(Uint8Array, p.sw, p.n, 4, true));
    if (n == 'skin') { const col = new Float32Array(p.n * 3), c8 = new Uint8Array(BIN, p.col, p.n * 3); for (let i = 0; i < col.length; i++) col[i] = Math.pow(c8[i] / 255 * 1.05, 1.6); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(BIN, p.idx, p.ni), 1)); GEO[n] = g; if (n == 'belt') g.setAttribute('tail', tails(g));
  }
  const REST = {}, off = (a, b) => J[b].clone().sub(J[a]);
  for (const s of ['L', 'R']) {
    const dir = (a, b) => off(a, b).normalize(), set = (n, d, p) => REST[n] = { inv: basis(d, p, new THREE.Quaternion()).clone().invert() };
    const du = dir('uarm' + s, 'farm' + s), df = dir('farm' + s, 'hand' + s), ep = du.clone().sub(df); set('uarm' + s, du, ep); set('farm' + s, df, ep);
    const dt = dir('thigh' + s, 'shin' + s), ds = dir('shin' + s, 'foot' + s), kp = V3(0, 0, 1); set('thigh' + s, dt, kp); set('shin' + s, ds, kp); set('foot' + s, dir('foot' + s, 'toe' + s), V3(0, 1, 0));
  }
  const L = { u: J.uarmL.distanceTo(J.farmL), f: J.farmL.distanceTo(J.handL), t: J.thighL.distanceTo(J.shinL), s: J.shinL.distanceTo(J.footL) };
  const OFF = { spine: off('pelvis', 'spine'), chest: off('spine', 'chest'), neck: off('chest', 'neck'), head: off('neck', 'head') };
  for (const s of ['L', 'R']) { OFF['clav' + s] = off('chest', 'clav' + s); OFF['uarm' + s] = off('clav' + s, 'uarm' + s); OFF['thigh' + s] = off('pelvis', 'thigh' + s); OFF['heel' + s] = off('toe' + s, 'foot' + s); }
  return RIGS[id] = { lip: [0, .018, .126], C, J, GEO, REST, L, OFF, S: C.h / 1.8, hr: J.pelvis.y / .967, sh: J.uarmL.y - J.chest.y };
}

/* ---------- drawn textures ---------- */
const canvasTex = (w, h, draw, rep, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t;
};
const clothBump = canvasTex(512, 512, (x, w, h) => { // long soft folds with a fine weave on top; every term tiles
  const im = x.createImageData(w, h), T = 6.28318, ridge = v => 1 - Math.abs(Math.sin(v));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w * T, v = j / h * T, q = 1.3 * Math.sin(v + 1) + .7 * Math.sin(2 * v + u + 2), k = 60 + 74 * ridge(u + v * .5 * 2 + q) ** 2 + 46 * ridge(u * 2 - v + 1.1 * Math.sin(u + v * 2)) ** 3 + 24 * Math.sin(u * 3 + v * 2 + q) + ((i >> 1) + j) % 4 * 3;
    im.data.set([k, k, k, 255], (j * w + i) * 4);
  } x.putImageData(im, 0, 0);
}, 3, false);
const leather = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.10)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * 2.2, 0, 7); x.fill(); } }, 6, false);
// u: 0 front, .25 left, .5 back, .75 right;  v: 0 bottom, 1 top  (canvas y is flipped)
export const ART = {}; // club pictures, loaded before the first athlete is built
const braid = (x, col, a, b, vert) => { x.fillStyle = '#f5f5f5'; vert ? x.fillRect(a, 0, b, 9999) : x.fillRect(0, a, 9999, b); x.fillStyle = col; for (let i = 0; i < 260; i++) for (const k of [.18, .56]) vert ? x.fillRect(a + b * k, i * 10 + (k > .3 ? 5 : 0), b * .26, 6) : x.fillRect(i * 10 + (k > .3 ? 5 : 0), a + b * k, 6, b * .26); };
const once = f => { const m = {}; return (k, ...a) => m[k] ??= f(k, ...a); };
// front of the body protector, measured off the reference photo: x from the centre line, y down, both in photo pixels
const sm = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const onHogu = (px, py, w, h) => { const q = Math.max(-1, Math.min(1, px / 378)), an = Math.asin(q), top = 310 + 310 * sm(.56, .92, Math.abs(q)), bot = 1290 - 200 * (1 - Math.max(0, Math.cos(an)) ** 3.2); return [an / 6.28318 * w, (py - top) / (bot - top) * h]; };
const SEAM = [[[235, 545], [185, 600], [150, 660], [112, 692], [55, 700], [0, 702]], [[112, 692], [140, 760], [170, 835]], [[0, 864], [90, 857], [170, 835], [250, 785], [345, 695]], [[170, 835], [150, 920], [145, 1012]], [[0, 1026], [80, 1024], [145, 1012], [235, 968], [330, 905]], [[145, 1012], [152, 1100], [135, 1170], [95, 1202], [0, 1208]], [[152, 1105], [230, 1115], [325, 1075]], [[235, 545], [290, 585], [352, 650]]];
const seams = (x, w, h, draw) => { for (const s0 of [0, w]) for (const m of [1, -1]) for (const L of SEAM) { x.beginPath(); let first = 1; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k <= 8; k++) { const t = k / 8, [u, v] = onHogu(m * (L[i][0] + (L[i + 1][0] - L[i][0]) * t), L[i][1] + (L[i + 1][1] - L[i][1]) * t, w, h); x[first ? 'moveTo' : 'lineTo'](s0 + u, v); first = 0; } draw(); } };
const yoke = (x, w, h, grow = 0) => { for (const s0 of [0, w]) { x.beginPath(); for (let i = -40; i <= 40; i++) { const px = i / 40 * 378, t = Math.abs(i / 40), [u, v] = onHogu(px, 362 + 262 * t ** 2.1 + grow, w, h); x[i > -40 ? 'lineTo' : 'moveTo'](s0 + u, Math.max(0, v)); } x.lineTo(s0 + .25 * w, -9); x.lineTo(s0 - .25 * w, -9); x.closePath(); x.fill(); } };
const hoguBump = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#b8b8b8'; x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round'; for (let q = 30; q > 1; q -= 3) { x.strokeStyle = 'rgba(0,0,0,.085)'; x.lineWidth = q; seams(x, w, h, () => x.stroke()); } x.fillStyle = 'rgba(0,0,0,.25)'; yoke(x, w, h, 6); }, 0, false);
const hoguTex = once((col, dark) => canvasTex(2048, 1024, (x, w, h) => {
  x.fillStyle = col; x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round';
  for (let q = 46; q > 3; q -= 6) { x.strokeStyle = 'rgba(0,0,0,.04)'; x.lineWidth = q; seams(x, w, h, () => x.stroke()); } x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; seams(x, w, h, () => x.stroke());
  x.fillStyle = '#f2f4f6'; yoke(x, w, h); x.setLineDash([5, 5]); x.strokeStyle = '#b9bec6'; x.lineWidth = 2; for (const s0 of [0, w]) { x.beginPath(); for (let i = -36; i <= 36; i++) { const [u, v] = onHogu(i / 40 * 378, 350 + 262 * Math.abs(i / 40) ** 2.1, w, h); x[i > -36 ? 'lineTo' : 'moveTo'](s0 + u, v); } x.stroke(); }
  x.strokeStyle = dark; for (const s0 of [0, w]) for (const m of [1, -1]) { x.beginPath(); x.moveTo(s0 + m * .2 * w, .03 * h); x.lineTo(s0 + m * .2 * w, .97 * h); x.stroke(); } x.setLineDash([]);
  if (ART.logo) for (const s0 of [0, w]) { const [, v] = onHogu(0, 535, w, h); x.drawImage(ART.logo, s0 - 74, v - 88, 148, 176); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; for (const s0 of [0, w]) { const [, v] = onHogu(0, 1115, w, h), [, n] = onHogu(0, 1222, w, h); x.fillStyle = '#fff'; x.font = '800 30px Alexandria, sans-serif'; x.fillText('AL MUHTARIF', s0, v); x.beginPath(); x.ellipse(s0, n, 25, 25, 0, 0, 7); x.fill(); x.fillStyle = col; x.font = '800 34px Alexandria, sans-serif'; x.fillText('4', s0, n + 3); }
  // back: open panel with crossed lacing
  x.fillStyle = '#e6e9ed'; x.fillRect(.42 * w, 0, .16 * w, h); x.fillStyle = 'rgba(40,46,60,.14)'; for (let i = 0; i < 7; i++) x.fillRect((.438 + i * .02) * w, 0, 5, h); x.fillStyle = '#121317'; x.fillRect(.411 * w, 0, 20, h); x.fillRect(.579 * w, 0, 20, h);
  x.strokeStyle = '#fff'; x.lineWidth = 15; for (let i = 0; i < 4; i++) { const y = 150 + i * 200; x.beginPath(); x.moveTo(.41 * w, y); x.lineTo(.59 * w, y + 150); x.moveTo(.59 * w, y); x.lineTo(.41 * w, y + 150); x.stroke(); }
  x.fillStyle = '#121317'; x.fillRect(0, 0, w, 24); x.fillRect(0, h - 26, w, 26); // black binding
}));
const strapTex = once(col => canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#f2f4f6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,128,140,.35)'; x.lineWidth = 2; x.setLineDash([5, 5]); for (const u of [30, w - 30]) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, h); x.stroke(); } x.fillStyle = '#121317'; x.fillRect(0, 0, 18, h); x.fillRect(w - 18, 0, 18, h); }));
// helmet: d = degrees round from the face, e = degrees up; the opening's lower edge matches the model
const hoodLow = d => d < 40 ? 27 - 3 * d / 40 : d < 62 ? 24 - 72 * sm(40, 62, d) : d < 110 ? -48 : -48 + 8 * sm(110, 180, d);
const onHood = (d, e, w, h) => { const L = hoodLow(Math.abs(d)); return [d / 360 * w, h - (e - L) / (90 - L) * h]; };
const hoodArea = (x, w, h, pts, stroke) => { for (const s0 of [0, w]) { x.beginPath(); pts.forEach(([d, e], i) => { const [u, v] = onHood(d, e, w, h); x[i ? 'lineTo' : 'moveTo'](s0 + u, v); }); stroke ? x.stroke() : (x.closePath(), x.fill()); } };
const bandE = d => 43 - 48 * sm(28, 100, Math.abs(d)) - 8 * sm(100, 180, Math.abs(d));
const VENT = []; for (const d of [-150, -112, -78, -42, -14, 14, 42, 78, 112, 150]) for (const e of Math.abs(d) < 50 ? [64] : [38, 62]) VENT.push([d, e]);
const ventAt = (x, w, h, k) => { for (const [d, e] of VENT) { const a = (e > 50 ? 9 : 7) * k, b = 5.5 * k; hoodArea(x, w, h, [[d - a, e - b], [d + a, e - b], [d + a * .7, e + b], [d - a * .7, e + b]]); } };
const gearBump = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.16)'; for (const k of [1.5, 1.3, 1.15, 1]) ventAt(x, w, h, k); x.lineCap = 'round'; for (let q = 26; q > 2; q -= 4) { x.strokeStyle = 'rgba(0,0,0,.09)'; x.lineWidth = q; for (const m of [1, -1]) { hoodArea(x, w, h, [[m * 84, -14], [m * 90, -26], [m * 92, -38]], 1); hoodArea(x, w, h, [[m * 128, -10], [m * 124, -24], [m * 122, -36]], 1); } } }, 0, false);
const gearTex = once((col, dark) => canvasTex(1024, 512, (x, w, h) => {
  x.fillStyle = col; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, h, 0, h - 60); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, h - 60, w, 60);
  x.fillStyle = dark; ventAt(x, w, h, 1.15); x.fillStyle = '#0d0e12'; ventAt(x, w, h, .8);
  const up = [], dn = []; for (let d = -180; d <= 180; d += 4) { up.push([d, bandE(d) + 7]); dn.unshift([d, bandE(d) - 7]); } x.fillStyle = '#101115'; hoodArea(x, w, h, [...up, ...dn]); hoodArea(x, w, h, [[180, bandE(180) + 7], [184, bandE(180) + 7], [184, bandE(180) - 7], [180, bandE(180) - 7]]);
  for (const m of [1, -1]) { x.fillStyle = '#101115'; hoodArea(x, w, h, [[m * 58, -30], [m * 80, -34], [m * 80, -48], [m * 58, -48]]); x.fillStyle = '#eceef1'; hoodArea(x, w, h, [[m * 68, bandE(68) + 7], [m * 80, bandE(80) + 7], [m * 80, bandE(80) - 8], [m * 68, bandE(68) - 8]]); }
  x.fillStyle = '#ff5a3c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 36px Alexandria, sans-serif'; for (const s0 of [0, w]) { const [, v] = onHood(0, 43, w, h); x.save(); x.translate(s0, v); x.scale(.72, 1.35); x.fillText('AL MUHTARIF', 0, 0); x.restore(); }
}));
const strands = (light, edge) => canvasTex(1024, 512, (x, w, h) => { // locks running up the head, ragged at the hairline
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const u = Math.random() * w, v = Math.random() * h, k = Math.random() < .5 ? 40 : light; x.strokeStyle = `rgba(${k},${k},${k},.35)`; x.lineWidth = 1 + Math.random() * 2.5; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + 8, v + 30, u + Math.random() * 24 - 8, v + 60 + Math.random() * 50); x.stroke(); }
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < edge; i++) { const u = Math.random() * w, l = 3 + Math.random() * 9; x.beginPath(); x.moveTo(u - 3, h); x.lineTo(u, h - l); x.lineTo(u + 3, h); x.fill(); } });
const hairTex = strands(255, 700), beardTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const k = Math.random() < .5 ? 50 : 255, u = Math.random() * w, v = Math.random() * h; x.strokeStyle = `rgba(${k},${k},${k},.4)`; x.beginPath(); x.moveTo(u, v); x.lineTo(u + Math.random() * 3 - 1.5, v + 5); x.stroke(); } }, 5);
const eyeTex = canvasTex(512, 256, (x, w, h) => {
  x.fillStyle = '#e9e4df'; x.fillRect(0, 0, w, h); const cx = w * .25, cy = h * .5; // +z of a three sphere is u=.25
  x.save(); x.translate(cx, cy); x.scale(2.05, 2.05); x.translate(-cx, -cy);
  x.fillStyle = '#3a2314'; x.beginPath(); x.ellipse(cx, cy, 20, 20, 0, 0, 7); x.fill(); x.fillStyle = '#080605'; x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 7, cy - 8, 4, 0, 7); x.fill(); x.restore();
});

const skinTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#f4f0ee'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const u = Math.random() * w, v = Math.random() * h, q = 14 + Math.random() * 40; if (u < q || v < q || u > w - q || v > h - q) continue; const g = x.createRadialGradient(u, v, 0, u, v, q); g.addColorStop(0, Math.random() < .5 ? 'rgba(214,120,96,.05)' : 'rgba(120,84,60,.05)'); g.addColorStop(1, 'rgba(160,100,80,0)'); x.fillStyle = g; x.fillRect(u - q, v - q, q * 2, q * 2); } for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .6 ? '70,40,28' : '255,240,230'},.10)`; x.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); } }, 3);
const pores = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#909090'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(${Math.random() < .6 ? '20,20,20' : '240,240,240'},.28)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, .8, 0, 7); x.fill(); } }, 14, false);
const faceTex = {}; // skin with every facial hair drawn as its own stroke
function faceMap(id, C) {
  return faceTex[id] ??= canvasTex(2048, 2048, (x, w, h) => {
    const src = skinTex.image; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.drawImage(src, i * 512, j * 512); x.globalCompositeOperation = 'multiply'; x.fillStyle = C.skin; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; const H = C.hairs, a = new Uint16Array(BIN, H.o, (H.n[0] + H.n[1] + H.n[2]) * 4), dark = new THREE.Color(C.f || !C.hair ? '#1d1512' : C.hair), beard = new THREE.Color(C.beard || C.hair || '#1d1512'); let i = 0; x.lineCap = 'round';
    H.n.forEach((n, k) => { const base = k == 1 ? beard : dark; for (let e = i + n * 4; i < e; i += 4) { const q = .7 + Math.random() * (C.beard && k == 1 ? .9 : 1.1), c = base.clone().multiplyScalar(q); if (C.beard && k == 1 && Math.random() < .3) c.set('#2a2422'); x.strokeStyle = `rgba(${(c.r ** .4545 * 255) | 0},${(c.g ** .4545 * 255) | 0},${(c.b ** .4545 * 255) | 0},${k ? .62 : .7})`; x.lineWidth = k ? 1.05 : 1.15; x.beginPath(); x.moveTo(a[i] / 65535 * w, h - a[i + 1] / 65535 * h); x.lineTo(a[i + 2] / 65535 * w, h - a[i + 3] / 65535 * h); x.stroke(); } });
  });
}
// fur: stacked shells, each keeping only the strands that are still that long
const strand = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const k = 70 + Math.random() * 185 | 0; x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2.6); } }, 1, false);
const fur = (color, rep, len, n, lean = 0) => { const map = strand.clone(); map.repeat.set(...rep); map.needsUpdate = true; return Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(1 + 2.2 * t), roughness: .72, alphaMap: map, alphaTest: .22 + .6 * t, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normalize(objectNormal + vec3(0., ${(-lean * t).toFixed(3)}, 0.)) * ${(len * t).toFixed(5)};`); }; m.customProgramCacheKey = () => 'fur' + len + '_' + lean + '_' + t; return m; }); };
const one = V3(1, 1, 1);
// fine weave on top of the baked folds
const weaveTex = canvasTex(64, 64, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i % 8 / 8 * 6.283, v = j % 8 / 8 * 6.283, o = (i >> 3) + (j >> 3) & 1; im.data.set([128 + 80 * (o ? Math.cos(u) : .25 * Math.cos(u)), 128 + 80 * (o ? .25 * Math.cos(v) : Math.cos(v)), 255, 255], (j * w + i) * 4); } x.putImageData(im, 0, 0); }, 1, false);
const LOOSE = `
uniform vec3 lag[21];
vec3 sway(vec3 p) { // cloth trails behind the bone it hangs from: skirt, trouser hems, cuffs
  float arm = smoothstep(.40, .68, abs(p.x)) * .18, k = max(arm, step(abs(p.x), .32) * max(smoothstep(1.0, .72, p.y) * step(.63, p.y), smoothstep(.62, .16, p.y) * .22));
  return k * (skinWeight.x * lag[int(skinIndex.x)] + skinWeight.y * lag[int(skinIndex.y)] + skinWeight.z * lag[int(skinIndex.z)] + skinWeight.w * lag[int(skinIndex.w)]);
}`;
const woven = (m, lag) => { m.onBeforeCompile = s => { s.uniforms.weave = { value: weaveTex }; s.uniforms.lag = { value: lag }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + LOOSE.replace('vec3 sway', '\nvec3 sway')).replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed += sway(position);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D weave;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3((texture2D(weave, vNormalMapUv * 90.).xy - .5) * .16, 0.));'); }; m.customProgramCacheKey = () => 'woven'; return m; };
// skin: light bleeds a little past the shadow line, reddest furthest
const SKINLIGHT = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color; vec3 bleed = vec3(.42, .16, .08); vec3 soft = saturate((dot(geometryNormal, directLight.direction) + bleed) / (1. + bleed)); soft *= soft * (3. - 2. * soft) * .35 + .65;').replace('reflectedLight.directDiffuse += irradiance *', 'reflectedLight.directDiffuse += soft * directLight.color *');
const living = (m, lens) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', SKINLIGHT); if (lens) { s.uniforms.lens = { value: lens }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lens;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nvec2 ln = texture2D(lens, vMapUv).rg; float hairy = smoothstep(.08, .6, max(ln.r, ln.g)); roughnessFactor = mix(roughnessFactor, 1., hairy);').replace('#include <normal_fragment_maps>', 'vec3 plain = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, plain, hairy * .75));'); } }; m.customProgramCacheKey = () => lens ? 'living+' : 'living'; return m; };
// hair and beard: thin shells over the scalp, each keeping only the strands that are still that long
const hairTips = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let i = 0; i < 30000; i++) { const k = 60 + Math.random() * 195 | 0, px = Math.random() * w, py = Math.random() * h; x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(px, py, 1.6, 2.4); } }, 1, false);
const HAIRS = 9, hairShells = (T, id, on, vol = 1, N = HAIRS, lit = 1) => Array.from({ length: N }, (_, i) => { const t = (i + .5) / N, m = mat({ map: T[id + '_c'], roughness: .85, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { lens: { value: T[id + '_m'] }, strands: { value: hairTips }, onTop: on });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D lens; uniform float onTop;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec2 ln = texture2D(lens, uv).rg; float hl = ln.g * ${(.011 * vol).toFixed(4)} * onTop + ln.r * .0075; transformed += normalize(objectNormal + vec3(0., -.55, -.25) * ${t.toFixed(3)}) * hl * ${t.toFixed(3)};`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lens; uniform sampler2D strands; uniform float onTop;').replace('#include <map_fragment>', `#include <map_fragment>\nvec2 ln = texture2D(lens, vMapUv).rg; float len = min(1., max(ln.g * onTop, ln.r) * 1.5), st = texture2D(strands, vMapUv * 7.).r; if (st * smoothstep(.10, .75, len) < ${(.16 + .62 * t).toFixed(3)}) discard; diffuseColor.rgb = diffuseColor.rgb * ${((.6 + .8 * t) * lit).toFixed(3)} + ${(.012 * t).toFixed(4)};`); }; m.customProgramCacheKey = () => 'hairs' + i + '_' + N + '_' + vol + '_' + lit; return m; });
// protector colours: the map holds shading (red), where the kit colour goes (green) and the black parts (blue); the rest is white
const painted = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec3 paint = texture2D(map, vMapUv).rgb; diffuseColor.rgb = mix(mix(vec3(.80, .81, .83), diffuseColor.rgb, paint.g), vec3(.012), paint.b) * (.42 + .58 * paint.r);'); }; m.customProgramCacheKey = () => 'painted'; return m; };
/* ---------- photographed and baked maps of the realistic models ---------- */
const REAL = {}, loader = new THREE.TextureLoader(), here = new URL('.', import.meta.url).href;
await Promise.all([...['cloth_n', 'cloth_ao', 'vest_c', 'vest_n', 'helmet_c', 'helmet_n'], ...Object.keys(A.chars).filter(c => A.chars[c].real).flatMap(c => [c + '_c', c + '_n', c + '_b', c + '_m'])].map(async n => {
  const t = REAL[n] = await loader.loadAsync(here + 'm_' + n + '.jpg'); t.anisotropy = 8; window.SCREEN?.tick(); if (/_[cb]$/.test(n) && !/^(vest|helmet)/.test(n)) t.colorSpace = THREE.SRGBColorSpace;
}));
const mat = o => new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, ...o });
// recolour or cut a cloth by where it lies on the resting body; `along` runs from the elbow to the hand
const rest = (m, key, code) => { const was = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <map_fragment>', '#include <map_fragment>\nvec3 q = vec3(abs(vRest.x), vRest.yz); float along = dot(q.xy - vec2(.433, 1.243), vec2(.68, -.73)); ' + code); }; m.customProgramCacheKey = () => k0 + key; return m; };
const KIT = {
  blue: { main: '#1d3fa6', dark: '#0d1f5e' }, red: { main: '#cf1a28', dark: '#7d0c16' },
};

/* ---------- maths ---------- */
const _m = new THREE.Matrix4(), X_ = V3(), Z_ = V3();
function basis(dir, pole, q) { // y = dir, z = pole made perpendicular
  const y = dir; Z_.copy(pole).addScaledVector(y, -pole.dot(y)); if (Z_.lengthSq() < 1e-8) Z_.set(.01, 0, 1).addScaledVector(y, -y.z); Z_.normalize(); X_.crossVectors(y, Z_);
  _m.makeBasis(X_, y, Z_); return q.setFromRotationMatrix(_m);
}
const tilt = (yaw, lx, lz, q) => { // yaw first, then lean toward (lx,lz) degrees in the root frame
  const a = Math.hypot(lx, lz); q.setFromAxisAngle(V3(0, 1, 0), yaw * D); return a < .01 ? q : q.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(lz / a, 0, -lx / a), a * D));
};

/* A pose is written for a LEFT-foot-forward stance, opponent at +z, +x = athlete's left.
   F = front leg/arm, B = back leg/arm.  Mirrored when the right foot is in front. */
export const STANCE = {
  px: 0, py: .945, pz: -.01, yaw: -66, plx: 0, plz: 0, cyaw: -58, clx: 0, clz: 3, hyaw: 0, hpit: 0, hrol: 0,
  Fx: .075, Fz: .21, Fy: 0, Fyaw: -16, Fheel: 4, Bx: -.075, Bz: -.23, By: 0, Byaw: -62, Bheel: 12,
  AFx: .23, AFy: -.48, AFz: .20, ABx: -.17, ABy: -.37, ABz: .22, AFe: 24, ABe: 28,
  kF: 0, kB: 0, kaz: 0, kel: -90, kfl: 30, krho: 0, kank: 40, aim: 0, rz: 0, pt: 0,
};
export function mirrorPose(p) { // same physical body seen from the other stance
  const q = { ...p }; for (const k of ['px', 'yaw', 'plx', 'cyaw', 'clx', 'hyaw', 'hrol']) q[k] = -p[k];
  for (const k of ['x', 'z', 'y', 'yaw', 'heel']) { const s = (k == 'x' || k == 'yaw') ? -1 : 1; q['F' + k] = s * p['B' + k]; q['B' + k] = s * p['F' + k]; }
  for (const k of ['x', 'y', 'z', 'e']) { const s = k == 'x' ? -1 : 1; q['AF' + k] = s * p['AB' + k]; q['AB' + k] = s * p['AF' + k]; } return q;
}

const FLAP = [['pelvis', 'pelvis', .7, 0], ...['L', 'R'].flatMap(s => [['thigh' + s, 'shin' + s, .55, .02], ['shin' + s, 'foot' + s, .55, .035], ['farm' + s, 'hand' + s, .5, .012]])];
// gold embroidery on the ends of a black belt: club name on one, the owner's name and one stripe for each dan on the other
const beltTex = once(id => { const b = PEOPLE.find(p => p.id == id); return canvasTex(2048, 512, (x, w, h) => {
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const from = b.dan * 60 + 88; // the tip is on the left, the knot on the right
  const line = (t, y, l, r) => { x.font = '700 150px "Helvetica Neue", Arial, sans-serif'; const k = Math.min(1, (r - l) / x.measureText(t).width); x.save(); x.translate((l + r) / 2, y); x.rotate(Math.PI); x.scale(k, 1); x.fillText(t, 0, 8); x.restore(); }; // turned round: it reads from the knot down to the tip
  line('ALMUHTARIF TAEKWONDO', h * .25, 90, w - 330); line(b.name.toUpperCase(), h * .75, from + 30, w - 330); for (let i = 0; i < b.dan; i++) x.fillRect(80 + i * 60, h / 2 + 8, 30, h / 2 - 16);
}, 0, false); });
const embroidered = (m, id, worn) => { const was = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.worn = worn; s.uniforms.gold = { value: beltTex(id) };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tail; varying vec3 vTail; varying float vHigh; uniform float worn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTail = tail; vHigh = position.y; transformed.z -= worn * .024 * smoothstep(.90, .965, position.y);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTail; varying float vHigh; uniform float worn; uniform sampler2D gold;').replace('#include <map_fragment>', '#include <map_fragment>\nif (worn > .5 && (vTail.z < .5 || vHigh > .99)) discard; if (vTail.z > .5) { float g = texture2D(gold, vec2(1. - vTail.y, (vTail.z < 1.5 ? 1. : .5) - vTail.x * .5)).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .50, .09), g); }'); }; m.customProgramCacheKey = () => k0 + 'gold'; return m; };
// belt tails: tested for depth 4.5 cm nearer to the camera, so the moving skirt never swallows them; under the protector that ends at its lower edge
const overSkirt = m => { const was = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. - .045 * (1. - smoothstep(mix(.985, .915, worn), mix(1.005, .96, worn), position.y)) / length(mvPosition.xyz)), 1.);'); }; m.customProgramCacheKey = () => k0 + 'tails'; return m; };
export class Athlete {
  constructor(scene, look) {
    const K = this.K = rig(look.ch || 'ref'), J = K.J, C = K.C; this.S = K.S; this.leg = (K.L.t + K.L.s) * K.S; this.R = lerp(this.leg / .9 / (C.lg || 1) * (C.lg ? 1.036 : 1), 1, .25) + (C.lg ? .035 : 0); /* reach against the 1.80 m body the kicks were written for */ this.scene = scene;
    this.names = A.bones; this.bones = A.bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; });
    this.q = {}; this.p = {}; for (const n of A.bones) { this.q[n] = new THREE.Quaternion(); this.p[n] = V3(); }
    const inv = A.bones.map(n => new THREE.Matrix4().makeTranslation(-J[n].x, -J[n].y, -J[n].z));
    this.skel = new THREE.Skeleton(this.bones, inv); this.group = new THREE.Group(); scene.add(this.group); this.parts = {}; this.fur = {}; this.real = !!C.real;
    if (this.real) this.bodyReal(look); else this.bodyDrawn(look, K, C, J);
    this.official = !!look.official; const fg = this.finger = new THREE.Mesh(new THREE.CapsuleGeometry(.0085, .058, 4, 10), this.skin); fg.matrixAutoUpdate = false; fg.visible = false; this.group.add(fg);
    this.kit = !!look.kit; this.dress('match'); this.root = V3(); this.heading = 0; this.sgn = 1; this.look = null; this.aimAt = null;
  }
  bodyReal(look) {
    const id = look.ch || 'ref', T = REAL, two = THREE.DoubleSide, add = (n, m) => this.piece(n, m), nrm = (t, k = 1) => ({ normalMap: T[t], normalScale: new THREE.Vector2(k, k) });
    if (look.coach) return this.bodyCoach(look, id, T, add, nrm);
    this.eyes = []; this.skin = living(mat({ map: T[id + '_b'], roughness: .55 })); add('skin', this.skin); add('head', living(mat({ map: T[id + '_c'], ...nrm(id + '_n', .9), roughness: .50 }), T[id + '_m'])); this.hairOn = { value: 1 }; if (this.K.GEO.fur) this.fur.real = hairShells(T, id, this.hairOn, { ahmed: 1.7, mohammed: 1.6, alhooti: 1.9 }[id] || 1).map(m => { const o = new THREE.SkinnedMesh(this.K.GEO.fur, m); o.bind(this.skel, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; this.group.add(o); return o; }); add('glasses', mat({ color: '#0b0b0d', roughness: .22 }));
    this.lag = A.bones.map(() => V3()); this.flap = {}; const cloth = woven(mat({ color: '#eceef2', map: T.cloth_ao, ...nrm('cloth_n', 1.2), roughness: .72, side: two }), this.lag); if (!look.official) add('belt', overSkirt(embroidered(woven(mat({ color: '#101012', map: T.cloth_ao, normalMap: weaveTex, normalScale: new THREE.Vector2(.25, .25), roughness: .62, side: two }), this.lag), id, this.worn = { value: 0 }))); if (look.official) return this.uniform(T, id, add, nrm, cloth); add('cloth', cloth); add('clothV', cloth); add('collar', mat({ color: look.official ? '#dfe1e5' : '#141416', roughness: .85, side: two })); 
    this.pad = mat({ color: '#f2f3f5', roughness: .5, side: two }); add('glove', this.pad);
    // electronic foot sensors: white padded panels over the instep and across the front of the ankle, grey stretch sides and ankle band, open toes and heel
    add('sock', rest(mat({ color: '#ffffff', ...nrm('cloth_n', .4), roughness: .62, side: two }), 'sensor', `if (q.z < -.048 && q.y < .052) discard;
      float crest = mix(.116, .052, clamp((q.z - .035) / .085, 0., 1.)), h = q.y / crest, on = smoothstep(.002, .006, q.z), pad = on * smoothstep(.53, .56, h), hem = on * smoothstep(.45, .48, h);
      float seam = min(min(abs(q.z - .092), abs(q.z - .064)), abs(q.z - .038)), fold = 1. - .38 * (1. - smoothstep(.0005, .0035, seam));
      float strap = smoothstep(.094, .097, q.y) * (1. - smoothstep(.134, .137, q.y)) * smoothstep(.000, .003, q.z), inner = smoothstep(.099, .102, q.y) * (1. - smoothstep(.129, .132, q.y)) * smoothstep(.006, .009, q.z), tuck = 1. - .3 * (1. - smoothstep(.0005, .003, abs(q.y - .116)));
      vec3 white = vec3(.86, .87, .89), pipe = vec3(.27, .27, .28), kit = vec3(.15, .15, .155); kit = mix(kit, pipe, max(hem, smoothstep(.119, .122, q.z))); kit = mix(kit, white * fold, pad * (1. - smoothstep(.115, .118, q.z))); kit = mix(kit, pipe, strap); kit = mix(kit, white * tuck, inner);
      kit = mix(kit, vec3(.095, .096, .10), smoothstep(.138, .140, q.y)); kit = mix(kit, pipe, smoothstep(.137, .139, q.y) * (1. - smoothstep(.142, .144, q.y))); diffuseColor.rgb *= kit;`));
    if (look.kit) { const c = KIT[look.kit].main; add('vest', painted(mat({ color: c, map: T.vest_c, ...nrm('vest_n'), roughness: .60, side: two }))); add('trim', mat({ color: '#101013', roughness: .7 })); add('helmet', painted(mat({ color: c, map: T.helmet_c, ...nrm('helmet_n'), roughness: .42, side: two }))); }
  }
  // centre referee: white short-sleeved shirt, dark red tie, white trousers and shoes
  uniform(T, id, add, nrm, cloth) {
    const two = THREE.DoubleSide, white = o => mat({ color: '#eceef2', roughness: .75, side: two, ...o }); this.lagged = cloth;
    add('cloth', rest(cloth, 'shirt', 'if (q.x > .24 && q.y > .9 && along > -.05) discard; if (q.x < .0012 && vRest.z > 0. && q.y > .99) diffuseColor.rgb *= .72; if (q.x > .24 && q.y > .9 && along > -.078 && along < -.074) diffuseColor.rgb *= .75;')); add('arms', this.skin);
    add('shirt', white()); add('neckband', white({ color: '#f6f7fa' })); add('tie', mat({ color: '#7d0f1c', roughness: .5, side: two })); this.pad = this.skin; add('sock', white({ color: '#f1f2f4', roughness: .6 }));
  }
  // corner coach: club kit, red over black, coloured by where the cloth lies on the body
  bodyCoach(look, id, T, add, nrm) {
    const vol = { raheem: 2.2, ebrahim: 2.8, hameed: 1.6 }[id], two = THREE.DoubleSide; this.coach = true; this.eyes = []; this.lag = A.bones.map(() => V3()); this.flap = {}; this.hairOn = { value: 1 };
    this.skin = rest(living(mat({ map: T[id + '_b'], roughness: .55 })), 'feet', 'if (q.y < .4) diffuseColor.rgb = vec3(.012);'); add('skin', this.skin); add('arms', this.skin);
    add('head', living(mat({ map: T[id + '_c'], color: new THREE.Color(1.4, 1.4, 1.4), ...nrm(id + '_n', .9), roughness: .5 }), T[id + '_m'])); this.fur.real = hairShells(T, id, this.hairOn, vol, 8, id == 'hameed' ? 1.5 : 1).map(m => { const o = new THREE.SkinnedMesh(this.K.GEO.fur, m); o.bind(this.skel, new THREE.Matrix4()); o.frustumCulled = false; this.group.add(o); return o; });
    // club jacket, zipped up: red over black, white stripes down the sleeve, stand-up collar
    const zip = 'if (q.x < .0032 && vRest.z > 0. && q.y > .95) kit = vec3(.22);', red = o => mat({ color: '#ffffff', roughness: .7, side: two, ...o });
    add('cloth', rest(woven(red({ map: T.cloth_ao, ...nrm('cloth_n', 1.2) }), this.lag), 'kit', `float sleeve = step(.24, q.x) * step(.9, q.y); vec3 kit = mix(vec3(.013, .013, .016), vec3(.62, .012, .022), max(sleeve, step(1.27, q.y))); if (sleeve > .5 && along > .235) kit = vec3(.013); ${zip} if (sleeve > .5 && dot(q.xy - vec2(.433, 1.243), vec2(.73, .68)) > 0. && abs(abs(q.z - mix(-.019, .081, along / .25)) - .012) < .0055) kit = vec3(.8); diffuseColor.rgb *= kit;`));
    for (const n of ['shirt', 'stand']) add(n, rest(red(), n, `${n == 'shirt' ? 'if (q.y > 1.496) discard; ' : ''}vec3 kit = vec3(.62, .012, .022); ${zip} diffuseColor.rgb *= kit;`)); add('sock', mat({ color: '#141416', roughness: .8, side: two })); add('badge', mat({ map: ART.logoTex, transparent: true, alphaTest: .4, roughness: .6 }));
    for (const m of [...Object.values(this.parts), ...this.fur.real]) m.castShadow = false;
  }
  piece(n, m) { const g = this.K.GEO[n]; if (!g) return; const s = new THREE.SkinnedMesh(g, m); s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = !/brow|logo|badge|beard|mous/.test(n); s.receiveShadow = true; this.group.add(s); return this.parts[n] = s; }
  bodyDrawn(look, K, C, J) {
    const beard = mat({ color: new THREE.Color(C.beard || C.hair).multiplyScalar(C.beard ? 1.25 : 2.6), map: beardTex, roughness: .95 });
    const add = (n, m) => this.piece(n, m);
    const two = THREE.DoubleSide, white = mat({ color: look.cloth || '#e9ebee', roughness: .88, bumpMap: clothBump, bumpScale: 1.5, side: two }), skin = this.skin = mat({ color: C.skin, map: skinTex, bumpMap: pores, bumpScale: .35, roughness: .6 });
    add('skin', mat({ vertexColors: true, map: faceMap(look.ch || 'ref', C), bumpMap: pores, bumpScale: .35, roughness: .56 })); add('dobok', white); add('hem', white); add('collar', mat({ color: look.collar || '#121316', roughness: .9 })); const hang = white.clone(); hang.bumpScale = .7; add('skirt', hang); add('belt', mat({ color: look.official ? '#e9ebef' : '#141417', roughness: .75 })); add('tails', mat({ color: '#141417', roughness: .75 }));
    if (C.full) add('beard', beard); add('glasses', mat({ color: '#121216', roughness: .16 }));
    add('hair', mat({ color: new THREE.Color(C.hair).multiplyScalar(2.4), map: hairTex, bumpMap: hairTex, bumpScale: 2.5, alphaTest: .5, roughness: .7, side: two })); for (const n of ['hijab', 'hijabNeck']) add(n, mat({ color: '#17171c', roughness: .85, side: two }));
    const shells = (n, ms) => { if (!K.GEO[n]) return; for (const m of ms) { const s = new THREE.SkinnedMesh(K.GEO[n], m); s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; s.receiveShadow = true; this.group.add(s); (this.fur[n] ??= []).push(s); } };
    if (!C.f && C.hair) shells('hair', fur(C.hair, [34, 9], .0065, 5)); const bc = C.beard || C.hair; if (C.full) shells('beard', fur(bc, [26, 26], .0045, 5, .8));
    const eye = mat({ map: eyeTex, roughness: .5 }); this.eyes = C.eyes.map(e => { const m = new THREE.Mesh(new THREE.SphereGeometry(e.r * .97, 20, 14), eye); m.userData.o = V3(...e.c).sub(J.head); m.matrixAutoUpdate = false; this.group.add(m); return m; });
    this.pad = mat({ color: '#f4f5f6', bumpMap: leather, bumpScale: .5, roughness: .65 }); add('glove', this.pad);
    if (look.kit) {
      const k = KIT[look.kit], pad = { roughness: .36, bumpMap: leather, bumpScale: .5, side: two };
      add('hogu', mat({ map: hoguTex(k.main, k.dark), ...pad, bumpMap: hoguBump, bumpScale: 9 })); add('strap', mat({ map: strapTex(k.main), ...pad })); add('gear', mat({ map: gearTex(k.main, k.dark), ...pad, bumpMap: gearBump, bumpScale: 5 }));
      add('sock', mat({ color: '#eef0f2', roughness: .85, bumpMap: clothBump, bumpScale: .6 })); if (ART.logoTex) add('badge', mat({ map: ART.logoTex, transparent: true, alphaTest: .3, roughness: .8 }));
    } else add('sock', mat({ color: look.shoes || '#111', roughness: .6 }));
  }
  // 'match' full gear, 'bow' everything but the head guard, 'dobok' uniform and belt only
  dress(d) {
    if (this.coach) return;
    const P = this.parts, on = (n, v) => { if (P[n]) P[n].visible = v; }, m = this.kit && d == 'match', g = this.kit && d != 'dobok'; if (this.real) { if (this.official) return; for (const n of ['vest', 'trim', 'vlogo', 'glove', 'sock']) on(n, g); on('helmet', m); on('clothV', g); on('cloth', !g); this.worn.value = g ? 1 : 0; this.hairOn.value = m ? 0 : 1; return; } on('gear', m); on('hair', !m); for (const s of this.fur.hair || []) s.visible = !m; on('hogu', g); on('strap', g); on('sock', g || !this.kit);
    for (const n of ['belt', 'tails']) on(n, !g); on('badge', !g && !this.official); P.glove.material = g ? this.pad : this.skin; if (this.official) { on('skirt', false); on('tails', false); on('sock', true); }
  }
  dispose() { this.scene.remove(this.group); for (const m of [...Object.values(this.parts), ...Object.values(this.fur).flat(), ...this.eyes]) { if (this.eyes.includes(m)) m.geometry.dispose(); m.material.dispose(); } this.skel.dispose(); }
  /* solve one pose; sgn=1 left foot in front, -1 right foot in front */
  solve(P, dt = 1 / 60) {
    const s = this.sgn, H = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), this.heading), W = (x, y, z) => V3(x * s, y, z).applyQuaternion(H).add(this.root), WD = v => { v.x *= s; return v.applyQuaternion(H); };
    const { p, q, K } = this, { J, OFF, L, REST } = K, un = v => v && v.clone().sub(this.root).divideScalar(this.S).add(this.root), tgt = un(this.look), aimAt = un(this.aimAt), FS = s > 0 ? 'L' : 'R', BS = s > 0 ? 'R' : 'L';
    tilt(P.yaw * s, P.plx * s, P.plz, q.pelvis).premultiply(H); tilt(P.cyaw * s, P.clx * s, P.clz, q.chest).premultiply(H);
    q.spine.slerpQuaternions(q.pelvis, q.chest, .5);
    p.pelvis.copy(W(P.px, P.py * K.hr, P.pz)); const next = (n, par) => p[n].copy(OFF[n]).applyQuaternion(q[par]).add(p[par]);
    next('spine', 'pelvis'); next('chest', 'spine');
    // head keeps looking at the opponent as far as the neck allows
    const nb = V3().copy(OFF.neck).applyQuaternion(q.chest).add(p.chest); let hy, hp = 0;
    const chestYaw = this.heading / D + P.cyaw * s;
    if (tgt) { const d = tgt.clone().sub(nb); hy = wrap(Math.atan2(d.x, d.z) / D - chestYaw); hp = Math.atan2(d.y - .12, Math.hypot(d.x, d.z)) / D; } else hy = 0;
    if (Math.abs(hy) > 115) hy = 0; hy = clamp(hy, -78, 78);
    const k = Math.min(1, dt * 16); this.hy = this.hy === undefined ? hy : lerp(this.hy, hy, k); this.hp = this.hp === undefined ? hp : lerp(this.hp, clamp(hp, -30, 30), k);
    const free = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(this.hp + P.hpit) * D, (chestYaw + this.hy + P.hyaw * s) * D, P.hrol * s * D, 'YXZ'));
    const loc = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), this.hy * D).premultiply(q.chest); q.head.slerpQuaternions(loc, free, P.floor ? .1 : .72);
    q.neck.slerpQuaternions(q.chest, q.head, .45); next('neck', 'chest'); next('head', 'neck');
    // arms
    for (const [c, side, inn] of [['AF', FS, 1], ['AB', BS, -1]]) {
      const m = side == 'L' ? 1 : -1; q['clav' + side].copy(q.chest); next('clav' + side, 'chest'); next('uarm' + side, 'clav' + side);
      const t = V3(P[c + 'x'] * s, P[c + 'y'] + K.sh - .011, P[c + 'z']).applyQuaternion(q.chest).add(p.chest);
      // drinking: the bottle is held where its top meets the lips, whatever the size of the athlete
      if (c == 'AB') { this.sip = null; const w = this.sips ? clamp((P.ABy + .22) / .30) : 0; if (w > 0) { const k = w * w * (3 - 2 * w), lip = V3(...K.lip).applyQuaternion(q.head).add(p.head), out = V3(0, .42, .907).applyQuaternion(q.head), mid = lip.clone().addScaledVector(out, .118 / this.S), fist = J['fist' + side].clone().sub(J['hand' + side]).multiplyScalar(.8).applyQuaternion(q['hand' + side]); t.lerp(mid.clone().sub(fist), k); this.sip = { w: k, at: mid.sub(this.root).multiplyScalar(this.S).add(this.root), q: new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), out) }; } }
      const e = P[c + 'e'] * D, pole = V3(m * Math.sin(e), -Math.cos(e), -.35).applyQuaternion(q.chest);
      this.limb('uarm' + side, 'farm' + side, 'hand' + side, t, pole, L.u, L.f);
      q['hand' + side].copy(q['farm' + side]);
    }
    // legs
    for (const [c, side, kw] of [['F', FS, P.kF], ['B', BS, P.kB]]) {
      const hip = next('thigh' + side, 'pelvis'), yaw = P[c + 'yaw'] * s * D + this.heading, pit = P[c + 'heel'] * D;
      const fq = new THREE.Quaternion().setFromEuler(new THREE.Euler(pit, yaw, 0, 'YXZ')), ball = W(P[c + 'x'], P[c + 'y'] + J.toeL.y, P[c + 'z']);
      const ank = OFF['heel' + side].clone().applyQuaternion(fq).add(ball), kneeP = V3(Math.sin(yaw), .15, Math.cos(yaw)).multiplyScalar(1).add(V3(0, 0, .55).applyQuaternion(q.pelvis));
      let pole = kneeP.normalize(), fd = null, fp = null;
      if (kw > 0) {
        const az = P.kaz * D, el = P.kel * D, rh = P.krho * D, fl = P.kfl * D, ca = Math.cos(el), sa = Math.sin(el);
        const d = V3(Math.sin(az) * ca, sa, Math.cos(az) * ca), U = V3(-sa * Math.sin(az), ca, -sa * Math.cos(az)), X = V3().crossVectors(U, d), kn = U.multiplyScalar(Math.cos(rh)).addScaledVector(X, Math.sin(rh));
        const sh = d.clone().multiplyScalar(Math.cos(fl)).addScaledVector(kn, -Math.sin(fl)), sk = kn.clone().multiplyScalar(Math.cos(fl)).addScaledVector(d, Math.sin(fl)), an = P.kank * D;
        fd = WD(sh.clone().multiplyScalar(Math.cos(an)).addScaledVector(sk, Math.sin(an))); fp = WD(sk.clone().multiplyScalar(Math.cos(an)).addScaledVector(sh, -Math.sin(an)));
        WD(d); WD(kn); WD(sh); const ka = hip.clone().addScaledVector(d, L.t).addScaledVector(sh, L.s);
        if (P.aim > 0 && aimAt) { const t = aimAt.clone().addScaledVector(fd, -.10); ka.lerp(t, P.aim); }
        ank.lerp(ka, kw); pole.lerp(kn, kw).normalize(); ank.y = Math.max(ank.y, .06);
      }
      this.limb('thigh' + side, 'shin' + side, 'foot' + side, ank, pole, L.t, L.s);
      const pq = fq.clone(); if (kw > 0) { const kq = basis(fd, fp, new THREE.Quaternion()).multiply(REST['foot' + side].inv); pq.slerp(kq, kw); } q['foot' + side].copy(pq);
      p['toe' + side].copy(OFF['heel' + side]).negate().applyQuaternion(pq).add(p['foot' + side]);
      const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ')); q['toe' + side].copy(pq).slerp(flat, (1 - kw) * .9);
    }
    A.bones.forEach((n, i) => { p[n].sub(this.root).multiplyScalar(this.S).add(this.root); if (this.lift) p[n].y += this.lift; this.bones[i].matrixWorld.compose(p[n], q[n], one.setScalar(this.S)); });
    if (this.lag) this.swing(dt);
    if (this.finger.visible = P.pt > .5) { const h = P.pt > 1.5 ? BS : FS, d = J['fist' + h].clone().sub(J['hand' + h]).normalize(), q0 = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d), at = J['fist' + h].clone().sub(J['hand' + h]).addScaledVector(d, .045).multiplyScalar(this.S).applyQuaternion(q['hand' + h]).add(p['hand' + h]); this.finger.matrix.compose(at, q0.premultiply(q['hand' + h]), one); }
    for (const e of this.eyes) { const o = e.userData.o.clone().multiplyScalar(this.S).applyQuaternion(q.head).add(p.head); e.matrix.compose(o, q.head, one); }
  }
  swing(dt) { // a damped spring drags the loose cloth behind each limb; a raised leg lets the trouser hang
    dt = Math.min(dt, .033); for (const [n, end, w, drop] of FLAP) { const i = A.bones.indexOf(n), at = this.p[end], f = this.flap[n] ??= { x: at.clone(), v: V3() }; if (f.x.distanceToSquared(at) > .5) { f.x.copy(at); f.v.set(0, 0, 0); }
      for (let k = 0; k < 2; k++) { f.v.addScaledVector(V3().subVectors(at, f.x), 520 * dt / 2).multiplyScalar(Math.exp(-15 * dt / 2)); f.x.addScaledVector(f.v, dt / 2); } const l = this.lag[i].subVectors(f.x, at).multiplyScalar(w).clampLength(0, .085); if (drop) l.y -= drop * (1 - Math.abs(V3().subVectors(this.p[end], this.p[n]).normalize().y)); }
  }
  limb(a, b, c, t, pole, l1, l2) {
    const { p, q } = this, REST = this.K.REST, o = p[a], d = t.clone().sub(o), r = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .998); d.normalize();
    const k = pole.clone().addScaledVector(d, -pole.dot(d)); if (k.lengthSq() < 1e-6) k.set(0, 0, 1); k.normalize();
    const ca = (l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), u = d.clone().multiplyScalar(ca).addScaledVector(k, sa);
    p[b].copy(o).addScaledVector(u, l1); p[c].copy(o).addScaledVector(d, r); const f = p[c].clone().sub(p[b]).normalize();
    basis(u, k, q[a]).multiply(REST[a].inv); basis(f, k, q[b]).multiply(REST[b].inv);
  }
  footTip(front) { const s = (front ? this.sgn : -this.sgn) > 0 ? 'L' : 'R'; return this.p['toe' + s]; }
  trunkPoint(h = .5) { return this.p.spine.clone().lerp(this.p.neck, .15 + h * .5); }
  headPoint() { return V3(0, .08 * this.S, 0).applyQuaternion(this.q.head).add(this.p.head); }
}
