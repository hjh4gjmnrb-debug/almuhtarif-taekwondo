// People: who they are, their joints, what they wear and the pose solver. draw.js gives them bodies.
import * as THREE from './three.module.min.js';
import { reshape, buildOf } from './build.js';
const A = window.ATHLETE;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const wrap = a => { a = (a + 180) % 360; return a < 0 ? a + 180 : a - 180; };
const BI = Object.fromEntries(A.bones.map((n, i) => [n, i]));


// dan, poom or the colour of the belt
// `at`: numbers out of ten the coach gave himself, instead of the ones from weight, height and dan
const BIO = { ahmed: { age: 30, sex: 'Male', cm: 173, dan: 3, at: { Speed: 7 } }, mohammed: { age: 25, sex: 'Male', cm: 172, dan: 5 }, alhooti: { age: 23, sex: 'Male', cm: 187, dan: 4, at: { Power: 8 } }, saleh: { age: 31, sex: 'Male', cm: 173, dan: 4 }, noor: { age: 22, sex: 'Female', cm: 162, dan: 5 }, fatima: { age: 27, sex: 'Female', cm: 175, dan: 4 },
  moayyed: { age: 16, sex: 'Male', cm: 176, dan: 3 }, fahad: { age: 17, sex: 'Male', cm: 175, dan: 1 }, salman: { age: 20, sex: 'Male', cm: 174, dan: 1, at: { Speed: 6 } }, yousif: { age: 18, sex: 'Male', cm: 164, dan: 1, at: { Experience: 6 } }, abdulrazaq: { age: 17, sex: 'Male', cm: 170, belt: 'Red', hue: '#c4121c', at: { Speed: 10, Experience: 6 } }, abdulla: { age: 15, sex: 'Male', cm: 180, dan: 1 }, isa: { age: 13, sex: 'Male', cm: 178, poom: 1, at: { Speed: 7, Reach: 9 } } };
export const beltOf = d => d.belt || (d.poom ? 'Poom ' + d.poom : d.dan ? 'Dan ' + d.dan : '');
// the age groups of World Taekwondo: up to 7, 11, 14 and 17, then seniors
export const GROUPS = ['PEE WEE', 'CHILDREN', 'CADETS', 'JUNIORS', 'SENIORS'], groupOf = d => GROUPS[[7, 11, 14, 17, 999].findIndex(a => (d.age || 30) <= a)];
export const PEOPLE = Object.entries(A.chars).filter(([, c]) => c.name).map(([id, c]) => ({ id, name: c.name, h: c.h, kg: c.kg || 70, ...BIO[id] }))
  // boys and men first, then girls and women; in each from the youngest group to the seniors, and there from the lightest to the heaviest
  .sort((a, b) => (a.sex == 'Female') - (b.sex == 'Female') || GROUPS.indexOf(groupOf(a)) - GROUPS.indexOf(groupOf(b)) || a.kg - b.kg || a.cm - b.cm);

const RIGS = {}, piece = (ch, part, b) => { const g = new THREE.BufferGeometry(); g.userData.piece = { ch, part, kit: 'blue' }; g.boundingBox = new THREE.Box3(V3(...b[0]), V3(...b[1])); g.computeBoundingBox = () => { }; return g; };
function rig(id) {
  const C = A.chars[id]; if (RIGS[id]?.C === C) return RIGS[id]; const J = {}, GEO = {}, bent = reshape(C.joints, buildOf(id)).joints; for (const k in bent) J[k] = V3(...bent[k]); for (const n in C.pieces) GEO[n] = piece(id, n, C.pieces[n]);
  const REST = {}, off = (a, b) => J[b].clone().sub(J[a]);
  for (const s of ['L', 'R']) {
    const dir = (a, b) => off(a, b).normalize(), set = (n, d, p) => REST[n] = { inv: basis(d, p, new THREE.Quaternion()).clone().invert() };
    const du = dir('uarm' + s, 'farm' + s), df = dir('farm' + s, 'hand' + s), ep = du.clone().sub(df); set('uarm' + s, du, ep); set('farm' + s, df, ep);
    const dt = dir('thigh' + s, 'shin' + s), ds = dir('shin' + s, 'foot' + s), kp = V3(0, 0, 1); set('thigh' + s, dt, kp); set('shin' + s, ds, kp); set('foot' + s, dir('foot' + s, 'toe' + s), V3(0, 1, 0));
  }
  const L = { u: J.uarmL.distanceTo(J.farmL), f: J.farmL.distanceTo(J.handL), t: J.thighL.distanceTo(J.shinL), s: J.shinL.distanceTo(J.footL) };
  const OFF = { spine: off('pelvis', 'spine'), chest: off('spine', 'chest'), neck: off('chest', 'neck'), head: off('neck', 'head') };
  for (const s of ['L', 'R']) { OFF['clav' + s] = off('chest', 'clav' + s); OFF['uarm' + s] = off('clav' + s, 'uarm' + s); OFF['thigh' + s] = off('pelvis', 'thigh' + s); OFF['heel' + s] = off('toe' + s, 'foot' + s); }
  return RIGS[id] = { lip: [0, .018, .126].map(v => v * buildOf(id).head[1] / .94), C, J, GEO, REST, L, OFF, S: C.h / 1.8, hr: J.pelvis.y / .967, sh: J.uarmL.y - J.chest.y };
}


export const ART = {}, one = V3(1, 1, 1);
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

// four fingers and a thumb for each hand of the referee, with the black line round them that everybody has
function digits(group) {
  const skin = new THREE.MeshBasicMaterial({ color: '#a8734f' }), ink = new THREE.MeshBasicMaterial({ color: '#10131c', side: THREE.BackSide }), out = {};
  for (const h of ['L', 'R']) { const G = out[h] = new THREE.Group(); G.matrixAutoUpdate = false; group.add(G);
    for (let i = 0; i < 5; i++) { const o = new THREE.Group(), l = [.066, .072, .068, .056, .045][i]; for (const [r, m] of [[.0105, skin], [.0145, ink]]) { const k = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 3, 8), m); k.position.y = l / 2; o.add(k); } o.position.set(0, i == 4 ? -.03 : 0, [.030, .010, -.010, -.029, .038][i]); if (i == 4) o.rotation.x = .75; G.add(o); } }
  return out;
}
const FLAP = [['pelvis', 'pelvis', .7, 0], ...['L', 'R'].flatMap(s => [['thigh' + s, 'shin' + s, .55, .02], ['shin' + s, 'foot' + s, .55, .035], ['farm' + s, 'hand' + s, .5, .012]])];

export class Athlete {
  constructor(scene, look) {
    const K = this.K = rig(look.ch || 'ref'), C = K.C; this.made = !!C.made; this.ch = look.ch || 'ref'; this.S = K.S; this.leg = (K.L.t + K.L.s) * K.S; this.R = lerp(this.leg / .9 / (C.lg || 1) * (C.lg ? 1.036 : 1), 1, .25) + (C.lg ? .035 : 0); this.scene = scene; this.names = A.bones;
    this.bones = A.bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }); this.q = {}; this.p = {}; for (const n of A.bones) { this.q[n] = new THREE.Quaternion(); this.p[n] = V3(); }
    this.group = new THREE.Group(); this.group.userData.athlete = this; if (this.made) this.group.userData.looks = { capped: this.ch + '_head' }; scene.add(this.group); this.lag = A.bones.map(() => V3()); this.flap = {}; this.eyes = []; this.official = !!look.official; this.coach = !!look.coach; this.kit = !!look.kit; this.kitName = look.kit || ''; this.real = true;
    // the head guard and the glasses can also lie in somebody's hands
    const own = n => { const g = K.GEO[n]; if (!g) return; const k = Object.assign(new THREE.BufferGeometry(), { boundingBox: g.boundingBox, computeBoundingBox() { } }); k.userData.piece = { ...g.userData.piece, kit: this.kitName || 'blue' }; K.GEO[n] = k; this.parts[n] = { visible: true, material: new THREE.MeshBasicMaterial() }; }; this.parts = {}; own('glasses'); if (look.kit) own('helmet'); this.K = { ...K, GEO: { ...K.GEO } };
    this.digits = this.official ? digits(this.group) : null; this.dress('match'); this.root = V3(); this.heading = 0; this.sgn = 1; this.look = null; this.aimAt = null;
  }
  // 'match' full gear, 'bow' everything but the head guard, 'dobok' uniform and belt only
  dress(d) { this.wears = d; }
  worn() { if (this.coach) return 'cloth shirt stand badge skin sock head hair* beard*'; if (this.official) return 'cloth skin arms shirt neckband tie sock head hair*'; const m = this.kit && this.wears == 'match', g = this.kit && this.wears != 'dobok'; return (g ? 'clothV marksV' : 'clothD marksD') + ' belt collar skin ' + (m ? 'capped ' : 'head ') + (g ? 'vest trim glove sensor ' : '') + (m ? 'helmet beard*' : (this.made ? 'hair*' : 'hair* beard*') + (this.parts.glasses?.visible ? ' glasses' : '')); }
  dispose() { this.scene.remove(this.group); }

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
    for (const [c, side] of [['AF', FS], ['AB', BS]]) {
      const m = side == 'L' ? 1 : -1, rest = K.C.sex == 'f' ? clamp((-.48 - P[c + 'y']) / .12) : 0; /* the arms of women hang close to the body, not held out */ q['clav' + side].copy(q.chest); next('clav' + side, 'chest'); next('uarm' + side, 'clav' + side);
      const t = V3(P[c + 'x'] * s * (1 - .27 * rest), P[c + 'y'] + K.sh - .011, P[c + 'z']).applyQuaternion(q.chest).add(p.chest);
      // drinking: the bottle is held where its top meets the lips, whatever the size of the athlete
      if (c == 'AB') { this.sip = null; const w = this.sips ? clamp((P.ABy + .22) / .30) : 0; if (w > 0) { const k = w * w * (3 - 2 * w), lip = V3(...K.lip).applyQuaternion(q.head).add(p.head), out = V3(0, .42, .907).applyQuaternion(q.head), mid = lip.clone().addScaledVector(out, .118 / this.S), fist = J['fist' + side].clone().sub(J['hand' + side]).multiplyScalar(.8).applyQuaternion(q['hand' + side]); t.lerp(mid.clone().sub(fist), k); this.sip = { w: k, at: mid.sub(this.root).multiplyScalar(this.S).add(this.root), q: new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), out) }; } }
      const e = P[c + 'e'] * D * (1 - .7 * rest), pole = V3(m * Math.sin(e), -Math.cos(e), -.35).applyQuaternion(q.chest);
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
    if (this.digits) for (const [h, n] of [[FS, Math.round(P.pt) % 10], [BS, Math.round(P.pt) / 10 | 0]]) { // the referee's fingers: 0 a fist, 1 to 4 that many fingers, 5 the open hand
      const G = this.digits[h], d = J['fist' + h].clone().sub(J['hand' + h]), at = d.clone(); G.children.forEach((m, i) => m.visible = i < n || n == 5); d.normalize(); at.addScaledVector(d, .012).multiplyScalar(this.S).applyQuaternion(q['hand' + h]).add(p['hand' + h]); G.matrix.compose(at, q['hand' + h].clone().multiply(basis(d, V3(0, 0, 1), new THREE.Quaternion())), one.setScalar(this.S)); G.matrixWorldNeedsUpdate = true;
    }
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
