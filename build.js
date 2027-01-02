// The proportions of the drawn people: a head a little larger than in life and a slim, neat body under it, so that the two are in balance. The resting bodies in the files are changed to these when they are loaded.
// For the trunk, the head, the feet: width, height, depth. For arms, hands and legs: thickness and length. sit: how far the head moves to sit over the neck, metres.
const BODY = { sit: [0, -.004, -.009], head: [1.16, 1.16, 1.16], headTop: [1.16, 1.16, 1.16], neck: [1, .98, 1], chest: [.93, .98, .95], spine: [.92, 1, .94], pelvis: [.92, 1, .94], clav: [.97, 1, 1], uarm: [.86, .98], farm: [.82, .98], hand: [.98, .98], thigh: [.9, 1], shin: [.88, 1.02], foot: [.96, 1, .96] };
// a light man: the same, narrower
const LEAN = { ...BODY, chest: [.87, .98, .91], spine: [.86, 1, .9], pelvis: [.87, 1, .9], clav: [.94, 1, .96], uarm: [.8, .98], farm: [.77, .98], hand: [.95, .97], thigh: [.85, 1], shin: [.83, 1.02] };
// women: narrow shoulders, slim arms and legs, small hands. The dobok stays loose
const SLIM = { ...BODY, head: [1.1, 1.1, 1.1], headTop: [1.1, 1.1, 1.1], neck: [.92, .98, .92], chest: [.8, .98, .84], spine: [.84, 1, .85], pelvis: [.88, 1, .89], clav: [.84, 1, .92], uarm: [.68, .98], farm: [.65, .98], hand: [.79, .89], thigh: [.83, 1.02], shin: [.79, 1.03], foot: [.85, 1, .9] };
// the player's own athlete gets the width from made.js, by height and weight
// the heads made from the coach's sheets have their ears over the neck already
const SHEET = { test: id => { const c = window.ATHLETE.chars[id]; return !!c && id != 'ref' && !c.made && c.sex != 'f'; } }, SAT = new Map([BODY, LEAN].map(B => [B, { ...B, sit: [0, -.004, .004] }]));
export const buildOf = id => { const c = window.ATHLETE.chars[id] || {}, B = c.sex == 'f' ? SLIM : c.kg && !c.made && c.kg / c.h ** 2 < 24 ? LEAN : BODY; return SHEET.test(id) ? SAT.get(B) : B; };
const PARENT = { spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', headTop: 'head' };
for (const s of ['L', 'R']) Object.assign(PARENT, { ['clav' + s]: 'chest', ['uarm' + s]: 'clav' + s, ['farm' + s]: 'uarm' + s, ['hand' + s]: 'farm' + s, ['fist' + s]: 'hand' + s, ['thigh' + s]: 'pelvis', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s, ['toe' + s]: 'foot' + s, ['toeEnd' + s]: 'toe' + s });
const TIP = { uarm: 'farm', farm: 'hand', hand: 'fist', thigh: 'shin', shin: 'foot' };
// J: the joints of a resting body. Returns the new joints, and for every bone a function that moves a point (or, with dir, a slope) along with it
export function reshape(J, B = BODY) {
  const N = {}, M = {}, out = {}, at = b => {
    if (N[b]) return N[b]; const p = PARENT[b]; if (!p || !J[p]) return N[b] = [...J[b]]; at(p); N[b] = M[p] ? M[p](J[b]) : [...J[b]]; if (b == 'head' && B.sit) N[b] = N[b].map((v, i) => v + B.sit[i]); return N[b];
  };
  const order = Object.keys(J).sort((a, b) => depth(a) - depth(b)); function depth(b) { let d = 0; while (PARENT[b]) { b = PARENT[b]; d++; } return d; }
  for (const b of order) {
    at(b); const k = b.replace(/[LR]$/, ''), s = B[k] || [1, 1, 1], t = TIP[k] && J[TIP[k] + b.slice(-1)], o = J[b], n = N[b]; let d = null;
    if (t) { d = t.map((v, i) => v - o[i]); const l = Math.hypot(...d); d = d.map(v => v / l); }
    M[b] = (v, dir) => { const e = dir ? v : v.map((x, i) => x - o[i]); let r; if (d) { const a = e[0] * d[0] + e[1] * d[1] + e[2] * d[2], T = dir ? 1 / s[0] : s[0], L = dir ? 1 / s[1] : s[1]; r = e.map((x, i) => (x - d[i] * a) * T + d[i] * a * L); } else r = e.map((x, i) => dir ? x / s[i] : x * s[i]); return dir ? r : r.map((x, i) => x + n[i]); };
  }
  let low = 0; // the feet stay on the floor
  if (J.toeL) low = N.toeL[1] - J.toeL[1] * (B.toe?.[1] ?? 1); for (const b in J) out[b] = [N[b][0], N[b][1] - low, N[b][2]]; const move = {}; for (const b in M) move[b] = (v, dir) => { const r = M[b](v, dir); return dir ? r : [r[0], r[1] - low, r[2]]; };
  return { joints: out, move };
}
