// Athletes that players make themselves, and the computer's athletes: a body from the project with another head, skin, belt and build.
// The files in heads/ come from heads.py. Every look gets its own name, because the pose solver and draw.js both remember people by name.
import * as THREE from './three.module.min.js';
export const TONES = ['#f6d7ba', '#eec39c', '#dcab82', '#c68e62', '#a87148', '#875536', '#623f29', '#432a1d'];
export const DYES = [['Black', '#1b1613'], ['Dark brown', '#3b271b'], ['Brown', '#67452c'], ['Light brown', '#91683f'], ['Blond', '#c8a368'], ['Red', '#8c3f1d'], ['Grey', '#8d8d8e'], ['White', '#d2d2cf']];
export const EYES = [['Black', '#1d1410'], ['Brown', '#54311b'], ['Hazel', '#7d5c2c'], ['Green', '#4f7048'], ['Blue', '#44709b'], ['Grey', '#7d8890']];
// hair styles: key, name, file of the head that wears it
export const STYLES = { m: [['short', 'Short', 'm1'], ['fade', 'Fade', 'm6'], ['side', 'Side part', 'm7'], ['straight', 'Straight', 'm8'], ['wavy', 'Wavy', 'm4'], ['curly', 'Curly', 'm5'], ['buzz', 'Tight curls', 'm9'], ['locs', 'Braids', 'm10'], ['long', 'Tied back', 'm3']], f: [['short', 'Tied back', 'f1'], ['pony', 'Fringe and tail', 'f8'], ['bun', 'Bun', 'f10'], ['braid', 'Low tail', 'f7'], ['curly', 'Curly', 'f2'], ['curls', 'Big curls', 'f11'], ['bob', 'Bob', 'f6'], ['long', 'Long', 'f3'], ['sleek', 'Long, straight', 'f5'], ['waves', 'Long, wavy', 'f9'], ['hijab', 'White hijab', 'f4'], ['hijabB', 'Black hijab', 'f4b']] };
export const BEARDS = ['None', 'Stubble', 'Moustache', 'Goatee', 'Short beard', 'Full beard'];
const KID = { m: { short: 'c1', buzz: 'c2' }, f: { hijab: 'c3', hijabB: 'c3b', pony: 'c4' } }, HAND = [202, 156, 131];
export const BELTS = [['White', '#f4f4f0'], ['Yellow', '#f2cf1d'], ['Orange', '#ee7d1a'], ['Green', '#1d9a4a'], ['Purple', '#6a35b8'], ['Blue', '#1c49c9'], ['Brown', '#5d3a22'], ['Red', '#c8142a'], ['Black', '#131315']];
const files = {}, unzip = async u => new Uint8Array(await new Response((await fetch(u)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), get = (n, how) => files[n] ??= how().catch(e => { delete files[n]; throw e; });
const picture = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; });
function parts(b) { // name -> [offset of the numbers, points, offset of the weights, end, bytes of the triangles]
  const v = new DataView(b.buffer, b.byteOffset); let o = 4; const out = {}; for (let k = v.getInt32(0, true); k--;) { const from = o, l = v.getInt32(o, true), nm = new TextDecoder().decode(b.subarray(o + 4, o + 4 + l)); o += 4 + l; const n = v.getInt32(o, true), ni = v.getInt32(o + 4, true), at = o + 8; o = at + n * 32; for (let i = 0; i < n; i++) o += 1 + b[o] * 5; o += ni * 2; out[nm] = { from, at, n, end: o }; } return out;
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const headOf = o => o.cm < 150 && KID[o.sex][o.hair] || (STYLES[o.sex].find(s => s[0] == o.hair) || STYLES[o.sex][0])[2];
// the black scarf is only another picture on the same head
const shape = head => head.replace(/b$/, ''), scarf = head => /^(f4|c3)/.test(head), fetchMeta = () => get('meta', async () => (await fetch('heads/meta.json')).json());
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, grey = p => (p[0] + p[1] + p[2]) / 3;
const pixels = (n, img, size) => get(n + size, async () => { const c = canvas(size), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(await img, 0, 0, size, size); return x.getImageData(0, 0, size, size).data; });
const colours = (head, size) => pixels(head + 'cpx', get(head + 'c', () => picture(`heads/${head}_c.jpg`)), size), masks = (head, size) => pixels(shape(head) + 'mpx', get(shape(head) + 'm', () => picture(`heads/${shape(head)}_m.jpg`)), size);
// a hair pixel in another colour: its own light and shade stay
const dyeing = (o, mid) => { const [r, g, b] = rgb(DYES[o.dye || 0][1]), T = new Float32Array(256); for (let i = 0; i < 256; i++) T[i] = Math.min(2.4, Math.max(.18, i / mid)) ** .8; return { r, g, b, T }; };
async function face(o, head, size) { // skin, brows, hair and eyes in the chosen colours; a scarf keeps its own
  const [src, M, meta, beard] = await Promise.all([colours(head, size), masks(head, size), fetchMeta(), o.beard ? get('beard', () => picture('heads/beard.webp')) : null]), info = meta[shape(head)], covered = scarf(head), c = canvas(size), x = c.getContext('2d'), D = x.createImageData(size, size), p = D.data, want = rgb(TONES[o.tone]) , toneMap = want.map((v, i) => { const s = info.skin[i], g = 1 - .42 * clamp(v / s - 1.15, 0, .8), T = new Float32Array(256); for (let k = 0; k < 256; k++) T[k] = Math.min(255, v * (k / s) ** g); return T; }), H = dyeing(o, info.hair || 60), mid = grey(info.skin), brow = [.42, 1, 2.3][(o.brow ?? 0) + 1];
  for (let i = 0; i < p.length; i += 4) {
    let r = src[i], g = src[i + 1], b = src[i + 2]; const m = M[i] / 255, h = covered ? 0 : M[i + 1] / 255, w = covered ? 0 : M[i + 2] / 255, L = (r + g + b) / 3;
    if (m > .01) { r += (toneMap[0][r] - r) * m; g += (toneMap[1][g] - g) * m; b += (toneMap[2][b] - b) * m; }
    if (w > .02) { const dark = clamp((.86 - L / mid) * 2.6) * w; if (dark > 0) { const q = Math.min(1, dark * brow), s = .55 + .45 * L / mid; r += (Math.min(H.r * .8, want[0] * .62) * s - r) * q * .8; g += (Math.min(H.g * .8, want[1] * .62) * s - g) * q * .8; b += (Math.min(H.b * .8, want[2] * .62) * s - b) * q * .8; if (brow < 1) { const u = dark * (1 - brow) * .55; r += (want[0] - r) * u; g += (want[1] - g) * u; b += (want[2] - b) * u; } } }
    if (h > .01) { const s = H.T[L | 0]; r += (H.r * s - r) * h; g += (H.g * s - g) * h; b += (H.b * s - b) * h; }
    p[i] = r; p[i + 1] = g; p[i + 2] = b; p[i + 3] = 255;
  }
  // the iris sits in the same place on every picture
  const ex = .2627 * size, ey = .929 * size, er = .0205 * size, e = rgb(EYES[o.eye ?? 1][1]); for (let y = Math.floor(ey - er); y <= ey + er; y++) for (let X = Math.floor(ex - er); X <= ex + er; X++) { const d = Math.hypot(X - ex, y - ey) / er; if (d > 1) continue; const i = (y * size + X) * 4, L = (src[i] + src[i + 1] + src[i + 2]) / 3, w = smooth(1, .82, d) * smooth(.30, .42, d) * (L > 205 ? .3 : .85), s = clamp(L / 105, .35, 1.7); for (let j = 0; j < 3; j++) p[i + j] += (e[j] * s - p[i + j]) * w; }
  x.putImageData(D, 0, 0); if (beard) hairOnFace(x, o, beard, size); return c;
}
function hairOnFace(x, o, beard, size) { // one drawn beard, cut to the chosen kind, in the colour of the hair
  const B = canvas(size), y = B.getContext('2d'), kind = o.beard; y.drawImage(beard, 0, 0, size, size); y.globalCompositeOperation = 'source-atop'; const d = rgb(DYES[o.dye || 0][1]).map(v => v * .95); y.fillStyle = `rgba(${d},.8)`; y.fillRect(0, 0, size, size); y.globalCompositeOperation = 'destination-in'; y.fillStyle = '#000';
  const oval = (cx, cy, rx, ry) => { y.filter = `blur(${size / 170}px)`; y.beginPath(); y.ellipse(cx * size, cy * size, rx * size, ry * size, 0, 0, 7); };
  if (kind == 2) { oval(.5, .394, .064, .019); y.fill(); } if (kind == 3) { oval(.5, .452, .062, .080); y.fill(); } y.filter = 'none'; x.globalAlpha = [0, .42, 1, 1, .8, 1][kind]; x.drawImage(B, 0, 0); if (kind == 5) { x.globalAlpha = .75; x.drawImage(B, 0, 0); } if (kind == 2 || kind == 3) x.drawImage(B, 0, 0); x.globalAlpha = 1;
}
async function strands(o, head) { // the loose layer of hair, coloured like the rest
  const [i, meta] = await Promise.all([get(head + 'o', () => picture(`heads/${head}_o.webp`)), fetchMeta()]), c = canvas(i.width, i.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const D = x.getImageData(0, 0, c.width, c.height), p = D.data, H = dyeing(o, meta[head].ho || 30); for (let k = 0; k < p.length; k += 4) if (p[k + 3]) { const s = H.T[(p[k] + p[k + 1] + p[k + 2]) / 3 | 0]; p[k] = H.r * s; p[k + 1] = H.g * s; p[k + 2] = H.b * s; } x.putImageData(D, 0, 0); return c;
}
// the face and the hair in another shape. v: a point of the head in the size of the file; hair: how much of it is hair
const g2 = (d, r) => Math.exp(-d * d / (r * r));
function sculpt(o, lm, part, v, hair, tall) {
  let [x, y, z] = v; const n = lm.MNose, l = lm.MUpperLip, skin = 1 - hair, up = smooth(1.60, 1.66, y) * (1 - smooth(1.77, 1.84, y)), front = smooth(-.01, .06, z); x *= 1 + .05 * (o.wide || 0) * up;
  if (skin > .05 && part != 'glasses') {
    if (o.jaw) { const w = g2(y - n[1] + .055, .034) * front * skin; x *= 1 + .11 * o.jaw * w; z += .003 * o.jaw * w; }
    if (o.nose) { const w = g2(y - n[1] - .002, .017) * g2(x, .022) * smooth(n[2] - .038, n[2] - .012, z) * skin; x *= 1 + .34 * o.nose * w; z += .0042 * o.nose * w; }
    if (o.lips) { const c = l[1] - .008, w = g2(y - c, .0115) * g2(x, .026) * smooth(l[2] - .028, l[2] - .010, z) * skin; y += (y - c) * .32 * o.lips * w; z += .0030 * o.lips * w; }
  }
  const len = o.len || 0; if (len && hair > .05) {
    const loose = part == 'hair0' ? 1 : hair, f = o.sex == 'f';
    if (tall && part != 'capped') { const c = [0, 1.752, .008], k = (len > 0 ? .055 : -.022) * (f ? .55 : 1) * loose * smooth(1.66, 1.76, y) * (1 - .75 * smooth(.055, .10, z) * (1 - smooth(1.79, 1.82, y))); x += (x - c[0]) * k; y += (y - c[1]) * k; z += (z - c[2]) * k; }
    if (y < 1.70 && z < .07) { const k = (len > 0 ? (f ? .62 : .5) : (f ? -.42 : -.35)) * loose; y += (y - 1.70) * k; if (len > 0) z -= .10 * k * smooth(1.56, 1.40, y); }
  }
  return [x, y, z];
}
function sash(b) { // the belt's hanging ends: gold name and one stripe per dan on a black belt, upside down as the mesh wants it
  const c = document.createElement('canvas'), x = c.getContext('2d'), black = b.colour == 8; c.width = black ? 1024 : 128; c.height = black ? 256 : 64; x.fillStyle = BELTS[b.colour][1]; x.fillRect(0, 0, c.width, c.height); const base = rgb(BELTS[b.colour][1]), g = x.createLinearGradient(0, 0, 0, c.height), tone = (k, w) => `rgb(${base.map(v => Math.round(v * k + 255 * w))})`; g.addColorStop(0, black ? '#4a4a52' : tone(.8, .2)); g.addColorStop(1, black ? '#09090b' : tone(.45, 0)); x.fillStyle = g; x.fillRect(Math.round(c.width * .96), 0, c.width, c.height); if (!black) return c; // the strip at the end shades the knot
  x.fillStyle = '#c9a24a'; for (let i = 0; i < (b.dan || 0); i++) x.fillRect(40 + i * 30, 132, 15, 120); x.textAlign = 'center'; x.textBaseline = 'middle'; const put = (s, cx, cy, w) => { x.save(); x.translate(cx, cy); x.rotate(Math.PI); x.font = '600 74px Hud, "Barlow Semi Condensed", Arial, sans-serif'; const m = x.measureText(s).width; x.scale(Math.min(1, w / m), 1); x.fillText(s, 0, 0); x.restore(); }; put('ALMUHTARIF TAEKWONDO', 440, 62, 800); if (b.name) put(b.name.toUpperCase(), 590, 190, 640); return c;
}
// small pictures of the head for the score board and the lists, drawn by the page itself
let studio = null; function shoot(parts, pics, tone) {
  if (!studio) { const cv = canvas(384), r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(384, 384, false); r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; const s = new THREE.Scene(), l = (c, i, x, y, z) => { const o = new THREE.DirectionalLight(c, i); o.position.set(x, y, z); s.add(o); }; s.add(new THREE.HemisphereLight('#ffffff', '#6b6f80', 1.5)); l('#fff4e6', 2.6, 1.6, 1.4, 2.4); l('#cfe0ff', 1.5, -2, 1, -1.2); studio = { cv, r, s, c: new THREE.PerspectiveCamera(17, 1, .05, 20) }; }
  const { cv, r, s, c } = studio, g = new THREE.Group(), box = new THREE.Box3(), trash = []; for (const [k, { pos, nor, uv, idx }] of Object.entries(parts)) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); b.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); b.setIndex(new THREE.BufferAttribute(idx, 1)); const t = pics[k] && new THREE.CanvasTexture(pics[k]); if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; trash.push(t); } const m = new THREE.MeshStandardMaterial({ map: t || null, color: t ? '#ffffff' : k == 'glasses' ? '#15161a' : k == 'collar' ? '#17181c' : '#f1f1ee', roughness: k == 'head' ? .62 : .8, alphaTest: k == 'hair0' ? .4 : 0, side: THREE.DoubleSide }); g.add(new THREE.Mesh(b, m)); trash.push(b, m); if (k == 'head') box.setFromBufferAttribute(b.attributes.position); }
  s.add(g); const h = box.max.y, u = Math.max(.27, Math.min(.36, h - box.min.y)), y = h - u * .46; c.position.set(.48, y + .05, 1.42 * u / .30); c.lookAt(0, y - .012, .01); r.render(s, c); s.remove(g);
  const out = {}; for (const [kit, a, b] of [['blue', '#3f7bff', '#0f2f9c'], ['red', '#ff5a5f', '#9c0f1d'], ['plain', '#33405f', '#10182c']]) { const w = canvas(192), x = w.getContext('2d'), q = x.createRadialGradient(96, 80, 10, 96, 96, 130); q.addColorStop(0, a); q.addColorStop(1, b); x.fillStyle = q; x.fillRect(0, 0, 192, 192); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, 192, 192); out[kit] = w.toDataURL('image/jpeg', .88); } trash.forEach(t => t.dispose()); return out;
}
export function maker(R) {
  let n = 0; const made = {}, pics = {}, turns = {}, A = window.ATHLETE, tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // o: { name, sex 'm' or 'f', cm, kg, tone 0-7, hair, dye 0-7, len -1..1, eye 0-5, beard 0-5, glasses, wide, jaw, nose, lips, brow -1..1, belt: { colour 0-8, dan, name } }; small: a lighter picture for the computer's athletes
  // slot: a fixed name for one athlete who changes looks; the old picture and body are replaced
  async function make(o, small, slot) {
    const head = headOf(o), solid = JSON.stringify([shape(head), o.sex, o.cm, o.kg, o.glasses, o.len, o.wide, o.jaw, o.nose, o.lips]), key = JSON.stringify([solid, head, o.tone, o.dye, o.eye, o.brow, o.beard, o.belt, o.name, small]); if (slot ? made[slot]?.key == key : made[key]) return made[slot || key].id;
    const turn = slot && (turns[slot] = (turns[slot] || 0) + 1), size = small ? 512 : 1024, [base, top, spec, M, meta, pic, loose, relief] = await Promise.all([get('body', () => unzip('heads/body.bin')), get(shape(head), () => unzip(`heads/${shape(head)}.bin`)), o.glasses ? get('glasses', () => unzip('heads/glasses.bin')) : null, masks(head, 512), fetchMeta(), face(o, head, size), scarf(head) || /^(m9|c1|c2|c4)$/.test(head) ? null : strands(o, head), small ? null : get(shape(head) + 'n', () => picture(`heads/${shape(head)}_n.jpg`)).catch(() => null)]);
    if (slot ? turns[slot] != turn : made[key]) { while (slot && !made[slot]) await new Promise(r => setTimeout(r, 30)); return made[slot || key].id; } // a newer change is on its way: wait for the first body
    // another shape gets a second name, so that the one on the screen stays whole until the new one is ready
    const last = made[slot], same = slot && last?.solid == solid, id = slot ? same ? last.id : last?.id == slot ? slot + 'B' : slot : 'own' + (++n), old = pics[id] || []; pics[id] = []; const keep = t => { pics[id].push(t); return t; }, src = A.chars.mohammed, S = o.cm / 172, wide = clamp((o.kg / (o.cm / 100) ** 2 / 21.5) ** .4, .88, 1.2) * (o.sex == 'f' ? .94 : 1), big = clamp(S ** -.55, 1, 1.32), C = src.joints.head, fx = x => Math.sign(x) * (Math.min(Math.abs(x), .2) * wide + Math.max(0, Math.abs(x) - .2)), lm = meta[shape(head)].lm, covered = scarf(head), T = parts(top); let bytes = null, shots = last?.shots;
    if (!same) {
      // body wider or slimmer, arms as long as before; the head keeps nearly its real size on a small body
      const B = parts(base), G = spec ? parts(spec) : {}, list = [...Object.entries(B).map(([k, p]) => [k, p, base]), ...Object.entries(T).map(([k, p]) => [k, p, top]), ...Object.entries(G).map(([k, p]) => [k, p, spec])]; bytes = new Uint8Array(4 + list.reduce((s, [, p]) => s + p.end - p.from, 0)); const V = new DataView(bytes.buffer); V.setInt32(0, list.length, true); let at = 4; const boxes = {}; shots = {};
      for (const [k, p, b] of list) {
        bytes.set(b.subarray(p.from, p.end), at); const q = at + p.at - p.from, up = /^(head|capped|hair|glasses|helmet)/.test(k), mine = /^(head|capped|hair0|glasses)$/.test(k), lo = [9, 9, 9], hi = [-9, -9, -9], pose = /^(head|hair0|glasses|collar|clothD)$/.test(k) && { pos: new Float32Array(p.n * 3), nor: new Float32Array(p.n * 3), uv: new Float32Array(p.n * 2) }; at += p.end - p.from;
        for (let i = 0; i < p.n; i++) {
          const e = q + i * 32; let x = V.getFloat32(e, true), y = V.getFloat32(e + 4, true), z = V.getFloat32(e + 8, true); const u = V.getFloat32(e + 24, true), v = V.getFloat32(e + 28, true);
          if (mine) { const hair = covered || k == 'glasses' ? 0 : k == 'hair0' ? 1 : M[(clamp(Math.round((1 - v) * 511), 0, 511) * 512 + clamp(Math.round(u * 511), 0, 511)) * 4 + 1] / 255; [x, y, z] = sculpt(o, lm, k, [x, y, z], hair, !covered); }
          if (up) { const s = 1 + (big - 1) * (k == 'helmet' || k == 'glasses' ? 1 : smooth(C[1] - .08, C[1] + .02, y)); x *= s; y = C[1] - .04 + (y - C[1] + .04) * s; z = C[2] + (z - C[2]) * s; } else { x = fx(x); z *= y < .1 ? 1 : wide; } V.setFloat32(e, x, true); V.setFloat32(e + 4, y, true); V.setFloat32(e + 8, z, true); if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z; if (x > hi[0]) hi[0] = x; if (y > hi[1]) hi[1] = y; if (z > hi[2]) hi[2] = z;
          if (pose) { pose.pos.set([-x, y, z], i * 3); pose.nor.set([-V.getFloat32(e + 12, true), V.getFloat32(e + 16, true), V.getFloat32(e + 20, true)], i * 3); pose.uv.set([u, v], i * 2); }
        }
        if (k == 'glasses' || k == 'helmet') boxes[k] = [lo, hi];
        if (pose) { let e = q + p.n * 32; for (let i = 0; i < p.n; i++) e += 1 + bytes[e] * 5; const ni = (at - e) / 2, idx = new Uint16Array(ni); for (let i = 0; i < ni; i += 3) { idx[i] = V.getUint16(e + i * 2, true); idx[i + 1] = V.getUint16(e + i * 2 + 4, true); idx[i + 2] = V.getUint16(e + i * 2 + 2, true); } pose.idx = idx; shots[k] = pose; }
      }
      var pieces = boxes;
    }
    const joints = Object.fromEntries(Object.entries(src.joints).map(([k, [x, y, z]]) => [k, [fx(x), y, z]])); A.chars[id] = { ...src, name: o.name, h: src.h * S, kg: o.kg, joints, pieces: pieces || A.chars[id].pieces, made: true };
    R.make(id + '_head', 'mohammed_head'); R.tune(id + '_head', '_BaseMap', keep(tex(pic))); if (relief) { const t = new THREE.Texture(relief); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; keep(t); R.tune(id + '_head', '_BumpMap', t); } R.tune(id + '_head', '_BumpScale', relief ? .85 : .25); R.tune(id + '_head', '_Smoothness', .37); R.make(id + '_skin', 'mohammed_skin'); R.tune(id + '_skin', '_BaseColor', ...rgb(TONES[o.tone]).map((v, i) => lin(v) / lin(HAND[i])), 1); R.make(id + '_belt', 'mohammed_belt'); R.tune(id + '_belt', '_BaseMap', keep(tex(sash(o.belt))));
    if (T.hair0) { R.make(id + '_hair0', 'mohammed_hair3'); if (loose) R.tune(id + '_hair0', '_BaseMap', keep(tex(loose))); R.tune(id + '_hair0', '_Cutoff', .4); R.tune(id + '_hair0', '_Smoothness', .08); }
    if (bytes) R.model(id, joints, bytes); else R.redress?.(id); old.forEach(t => t.dispose()); const who = { id, name: o.name, h: A.chars[id].h, kg: o.kg, cm: o.cm, look: o, key, solid, shots, port: null, draw() { if (!this.port && shots) { try { this.port = shoot(shots, { head: pic, hair0: loose }); } catch (e) { this.port = {}; console.warn('portrait', e); } if (!slot) this.shots = shots = null; } return this.port; } }; made[id] = who; made[slot || key] = who; await R.settled(); return id;
  }
  return { make, who: id => made[id], portrait: (id, kit) => made[id].draw()?.[kit] || `port_ahmed_${kit}.webp`, warm: async sex => { get('body', () => unzip('heads/body.bin')); for (const s of STYLES[sex]) for (const h of [s[2]]) { await Promise.all([get(shape(h), () => unzip(`heads/${shape(h)}.bin`)), get(h + 'c', () => picture(`heads/${h}_c.jpg`)), get(shape(h) + 'm', () => picture(`heads/${shape(h)}_m.jpg`)), scarf(h) || h == 'm9' ? 0 : get(h + 'o', () => picture(`heads/${h}_o.webp`))]).catch(() => 0); } } };
}
