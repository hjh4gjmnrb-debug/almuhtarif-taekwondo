// The corner coaches with their boxes and the scenes around a round: head guard on, walk in, water break with the coach's advice, walk back.
// The match phone moves the athletes; coaches, bottles and head guards are drawn by each phone from the scene's name.
import * as THREE from './three.module.min.js';
import { ART } from './fighter.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const SEAT = [V3(5.69, 0, -2.04), V3(5.69, 0, 2.04)];
export const COACHES = [{ id: 'hameed', name: 'Grandmaster Abdulhameed' }, { id: 'raheem', name: 'Sabumnim Abdulraheem' }, { id: 'ebrahim', name: 'Sabumnim Ebrahim' }];
const IN = SEAT.map(s => s.clone().negate().normalize()), OUT = IN.map((n, i) => V3(i ? n.z : -n.z, 0, i ? -n.x : n.x));
export const spot = (i, d, o = 0) => SEAT[i].clone().addScaledVector(IN[i], d).addScaledVector(OUT[i], o);
export const SIDE = 1.85, REST = [0, 1].map(i => spot(i, -.1, SIDE)); // the athlete's own chair: off the contest area, next to the coach box on its outer side
export const UP = [0, 1].map(i => spot(i, .32, SIDE)); // standing in front of the chair
const TALK = [0, 1].map(i => spot(i, .74, SIDE)), LISTEN = [0, 1].map(i => spot(i, 1.0, SIDE)), RISE = [0, 1].map(i => spot(i, .38)), WAY = i => [spot(i, .1, .46), spot(i, -.42, .52), spot(i, -.62, .92), spot(i, -.05, 1.18), spot(i, .7, 1.28)]; // where the coach stands to talk, and the way there out of the open back of the box
export const toChair = i => [spot(i, 1.5, SIDE + .7), spot(i, .55, SIDE + .35), UP[i].clone()], fromChair = i => [spot(i, .9, SIDE + .35), spot(i, 1.7, SIDE + .3)]; // past the coach on the outer side
const legs = { yaw: 0, cyaw: 0, Fx: .15, Bx: -.15, Fyaw: 12, Byaw: -12, Fheel: 0, Bheel: 0 }, stand = { ...legs, Fx: .12, Bx: -.12, Fz: 0, Bz: 0, py: .955, plz: 0, clz: 2 }, seat = { ...legs, Fz: .40, Bz: .36, py: .50, pz: -.04, plz: 2, clz: 13 };
export const POSES = {
  sit: { ...seat, AFx: .17, AFy: -.40, AFz: .30, ABx: -.17, ABy: -.40, ABz: .30, AFe: 35, ABe: 35 },
  rise: { ...stand, clz: 34, plz: 26, py: .74, pz: -.02, Fz: .20, Bz: .18, AFx: .2, AFy: -.44, AFz: .30, ABx: -.2, ABy: -.44, ABz: .30, AFe: 30, ABe: 30, hpit: 14 },
  drink: { ...seat, clz: 3, AFx: .17, AFy: -.40, AFz: .30, ABx: -.07, ABy: .10, ABz: .24, AFe: 35, ABe: 55, hpit: 16 },
  specs: { ...seat, clz: 6, AFx: .05, AFy: .20, AFz: .15, ABx: -.17, ABy: -.40, ABz: .30, AFe: 60, ABe: 35, hpit: 8 },
  holdW: { ...seat, clz: 12, AFx: .17, AFy: -.40, AFz: .30, ABx: -.10, ABy: -.26, ABz: .34, AFe: 35, ABe: 35 },
  shout: { ...seat, clz: 20, AFx: .10, AFy: .02, AFz: .30, ABx: -.17, ABy: -.38, ABz: .30, AFe: 40, ABe: 35 },
  point: { ...seat, clz: 17, AFx: .17, AFy: -.40, AFz: .30, ABx: -.16, ABy: .04, ABz: .54, AFe: 35, ABe: 30 },
  fists: { ...seat, clz: 4, AFx: .26, AFy: .20, AFz: .22, ABx: -.26, ABy: .20, ABz: .22, AFe: 55, ABe: 55 },
  clapA: { ...seat, clz: 7, AFx: .15, AFy: .0, AFz: .36, ABx: -.15, ABy: .0, ABz: .36, AFe: 50, ABe: 50 },
  clapB: { ...seat, clz: 5, AFx: .03, AFy: .03, AFz: .38, ABx: -.03, ABy: .03, ABz: .38, AFe: 50, ABe: 50 },
  yes: { ...stand, clz: -2, AFx: .22, AFy: -.30, AFz: .26, ABx: -.22, ABy: .50, ABz: .16, AFe: 40, ABe: 65, hpit: 6 },
  yes2: { ...stand, py: .94, clz: 4, AFx: .24, AFy: -.36, AFz: .22, ABx: -.20, ABy: .34, ABz: .26, AFe: 40, ABe: 65, hpit: 4 },
  up: { ...stand, AFx: .26, AFy: -.56, AFz: .10, ABx: -.26, ABy: -.56, ABz: .10 },
  hold: { ...stand, AFx: .13, AFy: -.24, AFz: .36, ABx: -.13, ABy: -.24, ABz: .36, AFe: 40, ABe: 40 },
  put: { ...stand, clz: 5, AFx: .14, AFy: .22, AFz: .46, ABx: -.14, ABy: .22, ABz: .46, AFe: 45, ABe: 45 },
  give: { ...stand, clz: 10, AFx: .20, AFy: -.42, AFz: .22, ABx: -.10, ABy: -.16, ABz: .46, AFe: 30, ABe: 30 },
  putLow: { ...stand, clz: 27, AFx: .14, AFy: -.16, AFz: .56, ABx: -.14, ABy: -.16, ABz: .56, AFe: 40, ABe: 40 },
  explain: { ...stand, clz: 17, AFx: .20, AFy: -.18, AFz: .42, ABx: -.20, ABy: -.18, ABz: .42, AFe: 35, ABe: 35, hpit: 6 },
  other: { ...stand, clz: 13, AFx: .24, AFy: -.46, AFz: .20, ABx: -.15, ABy: -.04, ABz: .44, AFe: 35, ABe: 35 },
  cover: { ...stand, clz: 7, AFx: .14, AFy: .04, AFz: .30, ABx: -.14, ABy: -.02, ABz: .30, AFe: 45, ABe: 45 },
  talk: { ...stand, clz: 14, AFx: .22, AFy: -.12, AFz: .40, ABx: -.24, ABy: -.36, ABz: .26, AFe: 35, ABe: 35 },
};
export const OFF = 3.2, WEAR = 5.0; // seconds into the first scene: glasses off; head guard on
export function buildCorner(scene, Fighter, F, full) {
  const root = new THREE.Group(); scene.add(root);
  const men = ['hameed', 'raheem'].map((ch, i) => { const f = new Fighter(scene, 3 + i, { coach: 1, ch }); f.ch = ch; f.tick = 2 + i * 2.3; return f; });
  // folding chairs: one box shape repeated
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .55 }), 28), dark = new THREE.Color('#17181c'), cushion = new THREE.Color('#8d949f'), o = new THREE.Object3D(), M = new THREE.Matrix4(); let n = 0;
  [...SEAT, ...REST].forEach((s, j) => { const i = j % 2; o.position.copy(s); o.rotation.set(0, Math.atan2(IN[i].x, IN[i].z), 0); o.updateMatrix(); const base = o.matrix.clone(); for (const [x, y, z, a, b, c] of [[0, .43, 0, .44, .04, .42], [0, .74, -.21, .42, .26, .03], [.2, .43, -.21, .03, .86, .03], [-.2, .43, -.21, .03, .86, .03], [.2, .21, .19, .03, .42, .03], [-.2, .21, .19, .03, .42, .03], [0, .20, -.21, .40, .025, .025]]) box.setColorAt(n, b == .04 || b == .26 ? cushion : dark), box.setMatrixAt(n++, M.makeScale(a, b, c).setPosition(x, y, z).premultiply(base)); }); box.frustumCulled = false; root.add(box);
  for (const i of [0, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, .05, 2), new THREE.MeshStandardMaterial({ color: '#10264d', roughness: .9 })); m.position.copy(spot(i, -.3, .8)).setY(-.031); m.rotation.y = Math.atan2(IN[i].x, IN[i].z); root.add(m); }
  // coach box: three padded panels in a square U, open at the back; blue for Chung, red for Hong, club logo in the middle
  SEAT.forEach((s, i) => {
    const g = new THREE.Group(); g.position.copy(s); g.rotation.y = Math.atan2(IN[i].x, IN[i].z); root.add(g); const H = .68, W = 1.56, F0 = .84, L = 1.12, pad = new THREE.MeshStandardMaterial({ color: ['#1546d8', '#d3141f'][i], roughness: .55 }), rim = new THREE.MeshStandardMaterial({ color: '#f1f3f7', roughness: .6 }), sign = new THREE.MeshStandardMaterial({ map: ART.logoTex, transparent: true, alphaTest: .35, roughness: .6 }), disc = new THREE.MeshStandardMaterial({ color: '#f4f5f8', roughness: .6 });
    const slab = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); };
    const wall = (w, x, z, yaw) => { const c = Math.cos(yaw), t = Math.sin(yaw); slab(yaw ? .07 : w, H, yaw ? w : .07, x, H / 2, z, pad); slab(yaw ? .085 : w + .015, .035, yaw ? w + .015 : .085, x, H + .017, z, rim); for (const [m, R0, o] of [[disc, .235, .037], [sign, .44, .040]]) { const l = new THREE.Mesh(m === disc ? new THREE.CircleGeometry(R0, 40) : new THREE.PlaneGeometry(R0, R0), m); l.position.set(x + t * o, H / 2, z + c * o); l.rotation.y = yaw; g.add(l); } };
    wall(W, 0, F0, 0); wall(L, W / 2 - .035, F0 - L / 2, Math.PI / 2); wall(L, -W / 2 + .035, F0 - L / 2, -Math.PI / 2);
  });
  const bottles = [0, 1].map(() => { const g = new THREE.Group(), w = new THREE.Mesh(new THREE.CylinderGeometry(.031, .031, .17, 14), new THREE.MeshStandardMaterial({ color: '#cfe6f5', roughness: .15, transparent: true, opacity: .72 })), l = new THREE.Mesh(new THREE.CylinderGeometry(.0315, .0315, .055, 14), new THREE.MeshStandardMaterial({ color: '#2f78c4', roughness: .5 })), c = new THREE.Mesh(new THREE.CylinderGeometry(.013, .014, .03, 10), new THREE.MeshStandardMaterial({ color: '#f1f3f5', roughness: .5 })); c.position.y = .10; g.add(w, l, c); g.matrixAutoUpdate = false; root.add(g); return g; });
  // glasses come off before the head guard, stay in the hand while sitting and wait on the chair during the fight
  const specs = [null, null], wear = i => { const g = F[i].a.K.GEO.glasses, m = F[i].a.parts.glasses; if (specs[i]?.geometry === g) return; if (specs[i]) root.remove(specs[i]); specs[i] = g ? new THREE.Mesh(g, m.material) : null; if (g) { specs[i].matrixAutoUpdate = false; g.computeBoundingBox(); root.add(specs[i]); } };
  const glasses = (i, own) => {
    wear(i); const o = specs[i], face = own.a.parts.glasses; if (!o) return; const on = S.name == 'line' || S.name == 'fly' || S.name == 'gear' && S.t < OFF; face.visible = on; o.visible = !on; if (on) return;
    const c = o.geometry.boundingBox.getCenter(V3()), s = own.a.S, sits = own.pos.distanceTo(REST[i]) < .3 && own.a.p.pelvis.y < .72 * s, yaw = Math.atan2(IN[i].x, IN[i].z), Q = new THREE.Quaternion(), at = V3();
    if (sits) { const k = own.a.sgn > 0 ? 'L' : 'R', h = own.a.p['hand' + k], J = own.a.K.J; at.copy(J['fist' + k]).sub(J['hand' + k]).multiplyScalar(.95 * s).applyQuaternion(own.a.q['hand' + k]).add(h); at.y += .02; Q.setFromEuler(new THREE.Euler(.5, yaw, .15, 'YXZ')); } else { at.copy(REST[i]).setY(.478).addScaledVector(IN[i], .05); Q.setFromEuler(new THREE.Euler(0, yaw + .35, 0)); }
    o.matrix.compose(at.sub(c.multiplyScalar(s).applyQuaternion(Q)), Q, V3(s, s, s));
  };
  const caps = [null, null], dropCap = () => caps.forEach((c, i) => { if (c) root.remove(c); caps[i] = null; });
  const S = { name: '', t: 0, men, root, box, shown: true, seenW: [0, 0], score: [0, 0] };
  const place = (i, p, look) => { const f = men[i]; f.reset(p.x, p.z, Math.atan2(look.x - p.x, look.z - p.z)); f.base = f.now = full(POSES.up); f.plant(); f.pose = { ...f.base }; }, to = (f, p, d = .45, hold = 1e6, then) => f.play([{ p: full(POSES[p]), d, hold }], then);
  const seatAll = quick => men.forEach((f, i) => { place(i, SEAT[i], V3()); if (quick) f.pose = full(POSES.sit); f.play([{ p: full(POSES.sit), d: quick ? .01 : .6, hold: 1e6 }]); f.acting = 0; });
  S.cast = (i, ch) => { const o = men[i]; if (o.ch == ch || !COACHES.some(c => c.id == ch)) return; const f = new Fighter(scene, 3 + i, { coach: 1, ch }); f.ch = ch; f.tick = o.tick; Object.assign(f, { pos: o.pos, head: o.head, base: o.base, pose: o.pose, feet: o.feet, script: o.script, acting: o.acting, from: o.from, path: o.path, steer: o.steer, gait: o.gait, speed: o.speed, turn: o.turn, pace: o.pace, last: o.last, done: o.done, t0: o.t0, gave: o.gave }); o.a.dispose(); men[i] = f; if (S.name == 'line') line(i); };
  const line = i => { const f = men[i], z = i ? 1 : -1; place(i, S.close ? V3(0, 0, z * .4) : V3(.5, 0, z * 1.28), V3(-3, 0, z * (S.close ? .3 : 1.0))); };
  S.near = v => { if (!!S.close == v) return; S.close = v; if (S.name == 'line') men.forEach((f, i) => line(i)); }; // side by side while they are chosen
  const chat = f => { f.said = ['talk', 'explain', 'other', 'cover'].filter(p => p != f.said)[Math.random() * 3 | 0]; to(f, f.said, .45, .5 + Math.random() * .9, () => chat(f)); }; // keeps talking, never the same gesture twice
  const go = (f, way, t0) => { f.path = way; f.t0 = t0; f.pace = 1.35; }, rise = (f, i, wait) => f.play([{ p: full(POSES.sit), d: .2, hold: wait }, { p: full(POSES.rise), d: .35, move: spot(i, .14) }, { p: full(POSES.up), d: .4, move: RISE[i] }]);
  // points for the own athlete: applause from the chair, for a kick to the head or a turning kick up on the feet with the fist in the air
  const joy = (f, i, big) => {
    f.tick = 5; if (!big) return f.play([...Array(5)].flatMap(() => [{ p: full(POSES.clapB), d: .10, hold: .03 }, { p: full(POSES.clapA), d: .13 }]).concat({ p: full(POSES.sit), d: .4, hold: 1e6 }));
    const up = spot(i, .30); f.play([{ p: full(POSES.rise), d: .18, move: spot(i, .12) }, { p: full(POSES.yes), d: .22, move: up, hold: .22 }, { p: full(POSES.yes2), d: .16 }, { p: full(POSES.yes), d: .16, hold: .25 }, { p: full(POSES.yes2), d: .16 }, { p: full(POSES.yes), d: .16, hold: .45 }, { p: full(POSES.rise), d: .45, move: spot(i, .12) }, { p: full(POSES.sit), d: .4, move: SEAT[i], hold: 1e6 }]);
  };
  S.play = name => { S.name = name; S.t = 0; dropCap(); for (const f of men) { f.path = f.steer = null; f.done = 0; f.gave = 0; }
    if (name == 'line') return men.forEach((f, i) => line(i));
    if (name == 'gear' || name == 'fly') men.forEach((f, i) => { place(i, TALK[i], REST[i]); f.pose = full(POSES.hold); if (name == 'fly') f.play([{ p: full(POSES.hold), d: .01, hold: 1e6 }]); else f.play([{ p: full(POSES.hold), d: .01, hold: WEAR - 1.05 }, { p: full(POSES.putLow), d: .6, hold: .5 }, { p: full(POSES.up), d: .4, hold: .1 }], () => chat(f)); const g = F[i].a.K.GEO.helmet, m = F[i].a.parts.helmet; if (g && m) { caps[i] = new THREE.Mesh(g, m.material); caps[i].matrixAutoUpdate = false; root.add(caps[i]); } });
    else if (name == 'rest') men.forEach((f, i) => { if (f.pos.distanceTo(SEAT[i]) > .4) { place(i, SEAT[i], V3()); f.pose = full(POSES.sit); } rise(f, i, .5); go(f, [...WAY(i), LISTEN[i].clone()], 1.45); });
    else if (name == 'out') men.forEach((f, i) => { const v = f.pos.clone().sub(SEAT[i]), d = v.dot(IN[i]), o = v.dot(OUT[i]), back = WAY(i).reverse(); if (f.pos.distanceTo(SEAT[i]) > 3) place(i, TALK[i], REST[i]); if (f.pos.distanceTo(SEAT[i]) < .1) return to(f, 'sit', .4); if (f.pos.distanceTo(SEAT[i]) > 3) f.pose = full(POSES.up); go(f, [...(o > .95 ? back : d < -.2 ? back.slice(3) : []), RISE[i].clone()], .25); f.play([{ p: full(POSES.up), d: .25 }]); }); else seatAll(1); };
  S.show = v => { S.shown = v; root.visible = v; for (const f of men) f.a.group.visible = v; };
  const at = (g, f, side, tip) => { const h = f.a.p['hand' + side], q = f.a.q['hand' + side], J = f.a.K.J, k = J['fist' + side].clone().sub(J['hand' + side]).multiplyScalar(.8 * f.a.S).applyQuaternion(q).add(h); g.matrix.compose(k, new THREE.Quaternion().setFromEuler(new THREE.Euler(tip * D, f.a.heading, 0, 'YXZ')), V3(1, 1, 1)); };
  // sat: how long each athlete has been sitting with the bottle; score: to cheer the own athlete's points
  S.update = (dt, cam, score) => {
    if (!S.shown) return; S.t += dt; const dir = cam.getWorldDirection(V3());
    men.forEach((f, i) => {
      const own = F[i], live = S.name == 'seat' || S.name == 'out'; if (live && !f.path && !f.done) { f.tick -= dt; if (score && score[i] > S.score[i]) { if (!(f.script?.steps.length == 8 && f.script.i < 7)) joy(f, i, score[i] - S.score[i] > 2); } else if (f.tick < 0) { f.tick = 4 + Math.random() * 6; to(f, Math.random() < .5 ? 'shout' : 'point', .3, .9, () => to(f, 'sit', .4)); } }
      if (f.path) { // between the chair and the place to talk
        if (S.t > f.t0 && !f.busy) { while (f.path.length && f.path[0].distanceTo(f.pos) < (f.path.length > 1 ? .26 : .06)) f.path.shift(); f.steer = f.path[0] || null; f.last = f.path.length < 2; if (!f.steer) { f.path = null; f.done = 1; } } f.tick = Math.max(f.tick, 2);
      }
      if (f.done && !f.busy) { // arrived: turn round first, then sit down or start talking
        const at = S.name == 'out' ? V3() : own.pos, a = Math.atan2(at.x - f.pos.x, at.z - f.pos.z) - f.head; if (Math.cos(a) > .985) { f.done = 0; if (S.name == 'out') f.play([{ p: full(POSES.rise), d: .45, move: spot(i, .14) }, { p: full(POSES.sit), d: .45, move: SEAT[i], hold: 1e6 }]); else to(f, 'hold', .4); }
      }
      const facing = live || f.path && S.name == 'rest' ? V3() : S.name == 'line' ? V3(-6, 0, 0) : own.a.group ? own.pos.clone() : V3(); const to2 = f.pos.clone().sub(cam.position), seen = to2.dot(dir) > .3 && Math.acos(Math.min(1, to2.setY(0).normalize().dot(dir.clone().setY(0).normalize()))) < Math.atan(Math.tan(cam.fov / 2 * D) * cam.aspect) + .5; f.a.group.visible = seen && !(S.alone && S.name == 'line');
      if (seen || S.t < .5) f.update(dt, { pos: facing, a: { headPoint: () => S.name == 'line' && S.close ? cam.position.clone() : own.a.p.head.clone() } });
      const c = caps[i]; if (c) { const a = f.a.p.handL.clone().add(f.a.p.handR).multiplyScalar(.5), k = ease((S.t - (WEAR - .45)) / .4), mid = V3(0, own.a.K.J.head.y + .126, 0), h0 = f.head + Math.PI * 0, held = a.addScaledVector(f.fwd, .05), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, h0 + Math.PI, 0)), S0 = own.a.S, J = own.a.K.J.head, onto = own.a.p.head.clone().add(mid.clone().sub(J).multiplyScalar(S0).applyQuaternion(own.a.q.head)); held.lerp(onto, k); Q.slerp(own.a.q.head, k); c.matrix.compose(held.sub(mid.multiplyScalar(S0).applyQuaternion(Q)), Q, V3(S0, S0, S0)); if (S.t > WEAR) { root.remove(c); caps[i] = null; } }
      glasses(i, own); const b = bottles[i]; b.visible = S.name == 'rest' && !f.path; if (S.name == 'rest') { const sat = own.pos.distanceTo(REST[i]) < .3 && own.a.p.pelvis.y < .7 * own.a.S; S.seenW[i] = sat ? S.seenW[i] + dt : 0; if (sat && !f.path && !f.done && !f.gave) { f.gave = 1; S.seenW[i] = 0; to(f, 'give', .4, .9, () => chat(f)); } const mine = f.gave && S.seenW[i] > .75; const g = mine ? own : f, sd = (g.a.sgn > 0 ? 'R' : 'L'); own.a.sips = !!mine; at(b, g, sd, 0); if (mine && own.a.sip) { const k = own.a.sip, p = V3(), q = new THREE.Quaternion(), s = V3(); b.matrix.decompose(p, q, s); b.matrix.compose(p.lerp(k.at, k.w), q.slerp(k.q, k.w), s); } } else own.a.sips = false;
    });
    if (score) S.score = [...score];
  };
  return S;
}
