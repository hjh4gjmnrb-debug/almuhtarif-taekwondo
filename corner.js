// The corner coaches with their boxes and the scenes around a round: head guard on, walk in, water break, walk back.
// The match phone moves the athletes; coaches, bottles and head guards are drawn by each phone from the scene's name.
import * as THREE from './three.module.min.js';
import { ART } from './fighter.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const SEAT = [V3(4.75, 0, -1.7), V3(4.75, 0, 1.7)];
export const COACHES = [{ id: 'hameed', name: 'Abdulhameed' }, { id: 'ebrahim', name: 'Ebrahim' }, { id: 'raheem', name: 'Abdulraheem' }];
const IN = SEAT.map(s => s.clone().negate().normalize()), OUT = [V3(0, 0, -1), V3(0, 0, 1)];
export const spot = (i, d, o = 0) => SEAT[i].clone().addScaledVector(IN[i], d).addScaledVector(OUT[i], o);
export const REST = [0, 1].map(i => spot(i, 1.42)), GEAR = 1.34; // water break on a stool in front of the coach box; head guards are put on there too
const legs = { yaw: 0, cyaw: 0, Fx: .15, Bx: -.15, Fyaw: 12, Byaw: -12, Fheel: 0, Bheel: 0 }, stand = { ...legs, Fx: .12, Bx: -.12, Fz: 0, Bz: 0, py: .955, plz: 0, clz: 2 }, seat = { ...legs, Fz: .40, Bz: .36, py: .50, pz: -.04, plz: 2, clz: 13 };
export const POSES = {
  sit: { ...seat, AFx: .17, AFy: -.40, AFz: .30, ABx: -.17, ABy: -.40, ABz: .30, AFe: 35, ABe: 35 },
  drink: { ...seat, clz: 3, AFx: .17, AFy: -.40, AFz: .30, ABx: -.07, ABy: .10, ABz: .24, AFe: 35, ABe: 55, hpit: 16 },
  holdW: { ...seat, clz: 12, AFx: .17, AFy: -.40, AFz: .30, ABx: -.10, ABy: -.26, ABz: .34, AFe: 35, ABe: 35 },
  shout: { ...seat, clz: 20, AFx: .10, AFy: .02, AFz: .30, ABx: -.17, ABy: -.38, ABz: .30, AFe: 40, ABe: 35 },
  point: { ...seat, clz: 17, AFx: .17, AFy: -.40, AFz: .30, ABx: -.16, ABy: .04, ABz: .54, AFe: 35, ABe: 30 },
  fists: { ...seat, clz: 4, AFx: .26, AFy: .20, AFz: .22, ABx: -.26, ABy: .20, ABz: .22, AFe: 55, ABe: 55 },
  up: { ...stand, AFx: .26, AFy: -.56, AFz: .10, ABx: -.26, ABy: -.56, ABz: .10 },
  hold: { ...stand, AFx: .13, AFy: -.24, AFz: .36, ABx: -.13, ABy: -.24, ABz: .36, AFe: 40, ABe: 40 },
  put: { ...stand, clz: 5, AFx: .14, AFy: .22, AFz: .46, ABx: -.14, ABy: .22, ABz: .46, AFe: 45, ABe: 45 },
  give: { ...stand, clz: 10, AFx: .20, AFy: -.42, AFz: .22, ABx: -.10, ABy: -.16, ABz: .46, AFe: 30, ABe: 30 },
  talk: { ...stand, clz: 14, AFx: .22, AFy: -.12, AFz: .40, ABx: -.24, ABy: -.36, ABz: .26, AFe: 35, ABe: 35 },
};
export const WEAR = 1.75, HAND = 1.0; // seconds into a scene: head guard on; bottle handed over
export function buildCorner(scene, Fighter, F, full) {
  const root = new THREE.Group(); scene.add(root);
  const men = ['hameed', 'raheem'].map((ch, i) => { const f = new Fighter(scene, 3 + i, { coach: 1, ch }); f.ch = ch; f.tick = 2 + i * 2.3; return f; });
  // folding chairs: one box shape repeated
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#17181c', roughness: .55 }), 28), o = new THREE.Object3D(), M = new THREE.Matrix4(); let n = 0;
  [...SEAT, ...REST].forEach((s, j) => { const i = j % 2; o.position.copy(s); o.rotation.set(0, Math.atan2(IN[i].x, IN[i].z), 0); o.updateMatrix(); const base = o.matrix.clone(); for (const [x, y, z, a, b, c] of [[0, .43, 0, .44, .04, .42], [0, .74, -.21, .42, .26, .03], [.2, .43, -.21, .03, .86, .03], [-.2, .43, -.21, .03, .86, .03], [.2, .21, .19, .03, .42, .03], [-.2, .21, .19, .03, .42, .03], [0, .20, -.21, .40, .025, .025]]) box.setMatrixAt(n++, M.makeScale(a, b, c).setPosition(x, y, z).premultiply(base)); }); box.frustumCulled = false; root.add(box);
  // coach box: three padded panels in a square U, open at the back; blue for Chung, red for Hong, club logo in the middle
  SEAT.forEach((s, i) => {
    const g = new THREE.Group(); g.position.copy(s); g.rotation.y = Math.atan2(IN[i].x, IN[i].z); root.add(g); const H = .68, W = 1.36, F0 = .84, L = 1.12, pad = new THREE.MeshStandardMaterial({ color: ['#1546d8', '#d3141f'][i], roughness: .55 }), rim = new THREE.MeshStandardMaterial({ color: '#f1f3f7', roughness: .6 }), sign = new THREE.MeshStandardMaterial({ map: ART.logoTex, transparent: true, alphaTest: .35, roughness: .6 }), disc = new THREE.MeshStandardMaterial({ color: '#f4f5f8', roughness: .6 });
    const slab = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); };
    const wall = (w, x, z, yaw) => { const c = Math.cos(yaw), t = Math.sin(yaw); slab(yaw ? .07 : w, H, yaw ? w : .07, x, H / 2, z, pad); slab(yaw ? .085 : w + .015, .035, yaw ? w + .015 : .085, x, H + .017, z, rim); for (const [m, R0, o] of [[disc, .235, .037], [sign, .44, .040]]) { const l = new THREE.Mesh(m === disc ? new THREE.CircleGeometry(R0, 40) : new THREE.PlaneGeometry(R0, R0), m); l.position.set(x + t * o, H / 2, z + c * o); l.rotation.y = yaw; g.add(l); } };
    wall(W, 0, F0, 0); wall(L, W / 2 - .035, F0 - L / 2, Math.PI / 2); wall(L, -W / 2 + .035, F0 - L / 2, -Math.PI / 2);
  });
  const bottles = [0, 1].map(() => { const g = new THREE.Group(), w = new THREE.Mesh(new THREE.CylinderGeometry(.031, .031, .17, 14), new THREE.MeshStandardMaterial({ color: '#cfe6f5', roughness: .15, transparent: true, opacity: .72 })), l = new THREE.Mesh(new THREE.CylinderGeometry(.0315, .0315, .055, 14), new THREE.MeshStandardMaterial({ color: '#2f78c4', roughness: .5 })), c = new THREE.Mesh(new THREE.CylinderGeometry(.013, .014, .03, 10), new THREE.MeshStandardMaterial({ color: '#f1f3f5', roughness: .5 })); c.position.y = .10; g.add(w, l, c); g.matrixAutoUpdate = false; root.add(g); return g; });
  const caps = [null, null], dropCap = () => caps.forEach((c, i) => { if (c) root.remove(c); caps[i] = null; });
  const S = { name: '', t: 0, men, root, box, shown: true, seenW: [0, 0], score: [0, 0] };
  const place = (i, p, look) => { const f = men[i]; f.reset(p.x, p.z, Math.atan2(look.x - p.x, look.z - p.z)); f.base = f.now = full(POSES.up); f.plant(); f.pose = { ...f.base }; }, to = (f, p, d = .45, hold = 1e6, then) => f.play([{ p: full(POSES[p]), d, hold }], then);
  const seatAll = quick => men.forEach((f, i) => { place(i, SEAT[i], V3()); if (quick) f.pose = full(POSES.sit); f.play([{ p: full(POSES.sit), d: quick ? .01 : .6, hold: 1e6 }]); f.acting = 0; });
  S.cast = (i, ch) => { const o = men[i]; if (o.ch == ch || !COACHES.some(c => c.id == ch)) return; const f = new Fighter(scene, 3 + i, { coach: 1, ch }); f.ch = ch; f.tick = o.tick; Object.assign(f, { pos: o.pos, head: o.head, base: o.base, pose: o.pose, feet: o.feet, script: o.script, acting: o.acting, from: o.from, path: o.path, lead: o.lead }); o.a.dispose(); men[i] = f; if (S.name == 'line') line(i); };
  const line = i => { const f = men[i], z = i ? 1 : -1; place(i, V3(.5, 0, z * 1.28), V3(-3, 0, z * 1.0)); };
  const stools = on => { box.count = on ? 28 : 14; };
  S.play = name => { S.name = name; S.t = 0; dropCap(); S.worn = false; stools(name == 'rest' || name == 'out' && box.count > 14); for (const f of men) { f.from = null; f.path = null; }
    if (name == 'line') return men.forEach((f, i) => line(i));
    if (name == 'gear') men.forEach((f, i) => { place(i, spot(i, GEAR), spot(i, 3)); f.pose = full(POSES.hold); f.play([{ p: full(POSES.hold), d: .01, hold: .95 }, { p: full(POSES.put), d: .55, hold: .45 }, { p: full(POSES.up), d: .4, hold: 1e6 }]); const g = F[i].a.K.GEO.helmet, m = F[i].a.parts.helmet; if (g && m) { caps[i] = new THREE.Mesh(g, m.material); caps[i].matrixAutoUpdate = false; root.add(caps[i]); } });
    else if (name == 'rest') men.forEach((f, i) => { place(i, spot(i, 1.97, .62), REST[i]); f.play([{ p: full(POSES.up), d: .1, hold: 1.9 }, { p: full(POSES.give), d: .4, hold: HAND }, { p: full(POSES.talk), d: .5, hold: 1.2 }, { p: full(POSES.up), d: .5, hold: .8 }, { p: full(POSES.talk), d: .4, hold: 1e6 }]); });
    else if (name == 'out') men.forEach((f, i) => { if (f.pos.distanceTo(SEAT[i]) > 3) place(i, spot(i, GEAR), V3()); f.path = [f.pos.clone(), spot(i, .95, 1.02), spot(i, -.45, .98), spot(i, -.5, .2), SEAT[i].clone()]; f.play([{ p: full(POSES.up), d: .3 }]); }); else seatAll(1); };
  S.show = v => { S.shown = v; root.visible = v; for (const f of men) f.a.group.visible = v; };
  const at = (g, f, side, tip) => { const h = f.a.p['hand' + side], q = f.a.q['hand' + side], J = f.a.K.J, k = J['fist' + side].clone().sub(J['hand' + side]).multiplyScalar(.8 * f.a.S).applyQuaternion(q).add(h); g.matrix.compose(k, new THREE.Quaternion().setFromEuler(new THREE.Euler(tip * D, f.a.heading, 0, 'YXZ')), V3(1, 1, 1)); };
  // sat: how long each athlete has been sitting with the bottle; score: to cheer the own athlete's points
  S.update = (dt, cam, score) => {
    if (!S.shown) return; S.t += dt; const dir = cam.getWorldDirection(V3());
    men.forEach((f, i) => {
      const own = F[i], live = S.name == 'seat' || S.name == 'out'; if (live && !f.path) { f.tick -= dt; if (score && score[i] > S.score[i]) { f.tick = 5; to(f, 'fists', .18, .7, () => to(f, 'sit', .4)); } else if (f.tick < 0) { f.tick = 4 + Math.random() * 6; to(f, Math.random() < .5 ? 'shout' : 'point', .3, .9, () => to(f, 'sit', .4)); } }
      if (f.path && S.name == 'out') { // back into the box, round its side
        let d = Math.max(0, S.t - .9) * 1.55, k = 0; const Q = f.path; while (k < Q.length - 1 && d > Q[k].distanceTo(Q[k + 1])) { d -= Q[k].distanceTo(Q[k + 1]); k++; }
        const end = k == Q.length - 1; if (end) f.pos.copy(SEAT[i]); else { const v = Q[k + 1].clone().sub(Q[k]), l = v.length() || 1; f.pos.copy(Q[k]).addScaledVector(v, d / l); f.vel.copy(v).multiplyScalar(d > 0 ? 1.5 / l : 0); f.pos.addScaledVector(f.vel, -dt); f.lead = Q[k + 1].clone().addScaledVector(v, 2); } if (end) { f.vel.set(0, 0, 0); f.path = f.lead = null; f.play([{ p: full(POSES.sit), d: .6, hold: 1e6 }]); } f.tick = Math.max(f.tick, 2);
      }
      const facing = f.lead && S.name == 'out' && S.t > .9 ? f.lead : live ? V3() : S.name == 'line' ? V3(-6, 0, 0) : S.name == 'gear' ? spot(i, 3) : own.a.group ? own.pos.clone() : V3(); const to2 = f.pos.clone().sub(cam.position), seen = to2.dot(dir) > .3 && Math.acos(Math.min(1, to2.setY(0).normalize().dot(dir.clone().setY(0).normalize()))) < Math.atan(Math.tan(cam.fov / 2 * D) * cam.aspect) + .5; f.a.group.visible = seen;
      if (seen || S.t < .5) f.update(dt, { pos: facing, a: { headPoint: () => own.a.p.head.clone() } });
      const c = caps[i]; if (c) { const a = f.a.p.handL.clone().add(f.a.p.handR).multiplyScalar(.5), k = ease((S.t - (WEAR - .45)) / .4), mid = V3(0, 1.70, 0), h0 = f.head + Math.PI * 0, held = a.addScaledVector(f.fwd, .05), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, h0 + Math.PI, 0)), S0 = own.a.S, J = own.a.K.J.head, onto = own.a.p.head.clone().add(mid.clone().sub(J).multiplyScalar(S0).applyQuaternion(own.a.q.head)); held.lerp(onto, k); Q.slerp(own.a.q.head, k); c.matrix.compose(held.sub(mid.multiplyScalar(S0).applyQuaternion(Q)), Q, V3(S0, S0, S0)); if (S.t > WEAR) { root.remove(c); caps[i] = null; } }
      const b = bottles[i]; b.visible = S.name == 'rest'; if (b.visible) { const sat = own.pos.distanceTo(REST[i]) < .3 && own.a.p.pelvis.y < .7 * own.a.S; S.seenW[i] = sat ? S.seenW[i] + dt : 0; const mine = S.seenW[i] > .75; const g = mine ? own : f, sd = (g.a.sgn > 0 ? 'R' : 'L'); at(b, g, sd, mine ? -105 * ease((g.a.p['hand' + sd].y - g.a.p.chest.y + .02) / .22) : 0); }
    });
    if (score) S.score = [...score];
  };
  return S;
}
