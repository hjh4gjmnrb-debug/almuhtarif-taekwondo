import { STANCE, mirrorPose, lerp } from './fighter.js';
// shape-preserving cubic through keys [[t,v],...]
export function track(K, t) {
  const n = K.length; if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1];
  let i = 0; while (t > K[i + 1][0]) i++; const s = j => (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]);
  const m = j => { if (j == 0 || j == n - 1) return 0; const a = s(j - 1), b = s(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m(i + 1);
}
// Build the playable tracks of a move from the pose the athlete is in right now.
export function compile(mv, from, elev) {
  const end = { ...STANCE }; let E = end;
  if (mv.land == 'switch') E = mirrorPose(end);
  if (mv.spin && mv.land == 'switch') { E.yaw -= 360; E.cyaw -= 360; E.Fyaw -= 360; }
  if (mv.land == 'full') { E = { ...end, yaw: end.yaw - 360, cyaw: end.cyaw - 360, Fyaw: end.Fyaw - 360, Byaw: end.Byaw - 360 }; }
  const T = {}, S = mv.k == 'B' ? 'F' : 'B', keys = { ...mv.t };
  for (const k of ['yaw', 'heel', 'x', 'z']) if (keys['S' + k]) { keys[S + k] = keys['S' + k]; delete keys['S' + k]; }
  if (mv.k) { keys['k' + mv.k] = keys.kw; } delete keys.kw;
  for (const k in STANCE) {
    if (k == 'rz' || k == 'aim') continue; const mid = (keys[k] || []).map(([t, v]) => [t, v === 'E' ? elev : v]);
    if (/^k[a-z]/.test(k)) { T[k] = mid.length ? (mv.air && k !== 'k' + mv.k ? [[0, from[k]], ...mid.filter(q => q[0] > 0)] : mid) : [[0, STANCE[k]]]; continue; }
    const dur = mv.dur; T[k] = [[0, from[k]], ...mid.filter(q => q[0] > 0), [dur, E[k]]];
  }
  if (mv.k) { // the kicking foot is re-planted while in the air
    const k = mv.k, t0 = mv.t.kw[1][0], t1 = mv.t.kw.at(-2)[0]; for (const q of ['x', 'z', 'yaw', 'heel']) { const w = mv.t['K' + q], on = w ? w.at(-1)[1] : from[k + q]; T[k + q] = [[0, from[k + q]], ...(w || []), [t0 + .01, on], [t1, E[k + q]], [mv.dur, E[k + q]]]; } // K...: where this foot goes before it leaves the floor
    T[k + 'y'] = [[0, from[k + 'y']], [t0, .10], [t1, .10], [mv.t.kw.at(-1)[0] + .02, 0], [mv.dur, 0]];
    // while the support foot travels it skims the mat
    T[S + 'y'] = mv.t.Sy ? [[0, from[S + 'y']], ...mv.t.Sy, [mv.dur, 0]] : [[0, from[S + 'y']], [mv.impact * .55, .022], [mv.impact * .9, 0], [mv.dur * .62, 0], [mv.dur * .74, .015], [mv.dur * .9, 0]];
  }
  if (mv.air) T[mv.k + 'y'] = [[0, .10], [.42, .10], [.58, 0], [mv.dur, 0]];
  T.rz = [[0, 0], [mv.impact * .25, mv.adv * .12], [mv.impact, mv.adv * .72], [mv.dur * .85, mv.adv], [mv.dur, mv.adv]];
  return { mv, T, dur: mv.dur, sample(t, out = {}) { for (const k in T) out[k] = track(T[k], t); const d = Math.abs(t - mv.impact); out.aim = 0; return out; } };
}
