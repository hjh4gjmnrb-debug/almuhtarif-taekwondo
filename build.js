// The proportions of the drawn people: broad shoulders, long legs, a slightly smaller head. The resting bodies in the files are changed to these when they are loaded.
// For the trunk, the head, the feet: width, height, depth. For arms, hands and legs: thickness and length.
const BODY = { head: [.94, .94, .94], headTop: [.94, .94, .94], neck: [.96, 1.02, .96], chest: [1.05, 1, 1], clav: [1.16, 1, 1], uarm: [1, 1.02], farm: [.92, 1.02], hand: [1.06, 1.06], thigh: [.98, 1.05], shin: [.97, 1.07], foot: [1.03, 1, 1.03] };
// women: narrow shoulders, slim arms and legs, small hands. The dobok stays loose
const SLIM = { ...BODY, neck: [.9, 1.02, .9], chest: [.85, 1, .87], spine: [.88, 1, .88], pelvis: [.92, 1, .92], clav: [.9, 1, .94], uarm: [.72, 1.02], farm: [.68, 1.02], hand: [.8, .92], thigh: [.87, 1.06], shin: [.82, 1.07], foot: [.87, 1, .92] };
export const buildOf = id => window.ATHLETE.chars[id]?.sex == 'f' ? SLIM : BODY;
const PARENT = { spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', headTop: 'head' };
for (const s of ['L', 'R']) Object.assign(PARENT, { ['clav' + s]: 'chest', ['uarm' + s]: 'clav' + s, ['farm' + s]: 'uarm' + s, ['hand' + s]: 'farm' + s, ['fist' + s]: 'hand' + s, ['thigh' + s]: 'pelvis', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s, ['toe' + s]: 'foot' + s, ['toeEnd' + s]: 'toe' + s });
const TIP = { uarm: 'farm', farm: 'hand', hand: 'fist', thigh: 'shin', shin: 'foot' };
// J: the joints of a resting body. Returns the new joints, and for every bone a function that moves a point (or, with dir, a slope) along with it
export function reshape(J, B = BODY) {
  const N = {}, M = {}, out = {}, at = b => {
    if (N[b]) return N[b]; const p = PARENT[b]; if (!p || !J[p]) return N[b] = [...J[b]]; at(p); return N[b] = M[p] ? M[p](J[b]) : [...J[b]];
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
