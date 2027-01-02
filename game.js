import * as THREE from './three.module.min.js';
import { Athlete, STANCE, mirrorPose, lerp, clamp, smooth, wrap, PEOPLE, ART, GROUPS, groupOf, beltOf } from './fighter.js';
import { closePunch, MOVES, airKick, highNaeryo, doubleKick } from './moves.js';
import { LOOSE } from './mocap.js';
import { compile } from './anim.js';
import { Match, RULES, FOULS, HOW } from './rules.js';
import { buildArena, inside } from './arena.js';
import { sound as snd } from './sound.js';
import { net } from './net.js';
import { cup } from './cup.js';
import { maker, BELTS } from './made.js'; import { cupGame } from './cupgame.js'; import { cycle, advance, DUTY } from './gait.js'; import { buildPicture } from './draw.js'; import { career } from './career.js'; import { tour } from './tour.js';
import { buildCorner, POSES as CORNER, REST, SIDE as BESIDE, toChair, fromChair, UP, COACHES, spot, OFF, WEAR } from './corner.js';

{ const i = new Image(); i.src = 'logo.png'; await i.decode(); const t = ART.logoTex = new THREE.Texture(i); ART.logo = i; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; }
const $ = id => document.getElementById(id), D = Math.PI / 180, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
// while hosting an online match, calls, points and sounds are also passed on to the other phone
const tellFoe = (...a) => { if (net.on && net.side == 0 || T.bout?.bot) { evs.push([++evN, ...a]); evs.at(-1).at = performance.now(); if (evs.length > 14) evs.shift(); } }; let evs = [], evN = 0;
const sound = { ...snd }; for (const k of ['hit', 'whoosh', 'beep', 'tick', 'buzz', 'voice', 'cheer', 'shout', 'foul']) sound[k] = (...a) => { snd[k](...a); tellFoe('snd', k, ...a); };
const NOKICK = { kF: 0, kB: 0 };
const POSE = {
  trunk: { AFx: .13, AFy: -.40, AFz: .22, ABx: -.08, ABy: -.28, ABz: .23, AFe: 12, ABe: 14, plz: -12, clz: -15, pz: -.13, py: .885, Bz: -.40, Fheel: 16 },
  mid: { AFx: .12, AFy: -.12, AFz: .25, ABx: -.10, ABy: -.10, ABz: .22, AFe: 14, ABe: 12, plz: -6, clz: -8, pz: -.06, py: .895, Bz: -.34, Fheel: 12 }, // BLOCK is held and no kick is on its way yet
  head: { AFx: .11, AFy: .20, AFz: .22, ABx: -.12, ABy: .12, ABz: .18, AFe: 10, ABe: 10, plz: -8, clz: -10, pz: -.10, py: .89, Bz: -.38, hpit: -8 },
  probe: { Fy: .16, Fz: .34, Fheel: 24, py: .925, plz: -9, clz: -12, pz: -.05, AFy: -.44, AFz: .16, ABy: -.42, ABz: .12 },
  clinch: { yaw: -16, cyaw: -8, py: .90, pz: .02, plz: 5, clz: 9, Fx: .13, Fz: .17, Bx: -.13, Bz: -.30, Fyaw: 4, Byaw: -34, Fheel: 4, Bheel: 22, AFx: .23, AFy: -.10, AFz: .36, ABx: -.24, ABy: -.24, ABz: .33, AFe: 45, ABe: 40 },
  held: { yaw: -16, cyaw: -8, py: .90, pz: .02, plz: 12, clz: 26, Fx: .13, Fz: .17, Bx: -.13, Bz: -.30, Fyaw: 4, Byaw: -34, Fheel: 4, Bheel: 22, AFx: .23, AFy: -.10, AFz: .36, ABx: -.24, ABy: -.24, ABz: .33, AFe: 45, ABe: 40 },
  tired: { AFy: -.54, AFz: .20, ABy: -.50, ABz: .20, clz: 14, py: .895, hpit: -5 },
  tell: { py: .885, plz: -6, clz: -6, pz: -.07, yaw: -76 },
  bow: { yaw: 0, cyaw: 0, Fx: .10, Fz: 0, Bx: -.10, Bz: 0, Fyaw: 6, Byaw: -6, Fheel: 0, Bheel: 0, py: .955, plz: 22, clz: 38, AFx: .25, AFy: -.62, AFz: .04, ABx: -.25, ABy: -.62, ABz: .04, hpit: -14 },
  stand: { yaw: 0, cyaw: 0, Fx: .11, Fz: 0, Bx: -.11, Bz: 0, Fyaw: 8, Byaw: -8, Fheel: 0, Bheel: 0, py: .955, plz: 0, clz: 0, AFx: .27, AFy: -.62, AFz: .06, ABx: -.27, ABy: -.62, ABz: .06 },
  win: { yaw: 0, cyaw: 0, Fx: .16, Fz: 0, Bx: -.16, Bz: 0, Fyaw: 12, Byaw: -12, Fheel: 0, Bheel: 0, py: .95, plz: 0, clz: -5, AFx: .33, AFy: .42, AFz: .08, ABx: -.33, ABy: .42, ABz: .08, AFe: 75, ABe: 75, hpit: 6 },
  lose: { yaw: 0, cyaw: 0, Fx: .12, Fz: 0, Bx: -.12, Bz: 0, Fyaw: 8, Byaw: -8, Fheel: 0, Bheel: 0, py: .945, plz: 2, clz: 9, AFx: .24, AFy: -.6, AFz: .08, ABx: -.24, ABy: -.6, ABz: .08, hpit: -26 },
  sag: { yaw: -30, cyaw: -20, py: .52, pz: -.22, plz: -22, clz: 14, Fx: .14, Fz: .38, Bx: -.14, Bz: .12, Fheel: 6, Bheel: 24, AFx: .38, AFy: -.2, AFz: .25, ABx: -.42, ABy: -.42, ABz: -.12 },
  lie: { yaw: -8, cyaw: -4, py: .125, pz: -.40, plz: -88, clz: -80, Fx: .20, Fz: .34, Bx: -.20, Bz: .50, Fy: .01, Fheel: -8, Bheel: -20, Fyaw: 20, Byaw: -25, AFx: .52, AFy: -.36, AFz: -.02, ABx: -.50, ABy: -.18, ABz: -.02, AFe: 88, ABe: 88, floor: 1, hrol: 12 },
  sit: { yaw: -10, cyaw: -6, py: .16, pz: -.38, plz: -24, clz: 12, Fx: .20, Fz: .16, Bx: -.18, Bz: .02, AFx: .30, AFy: -.4, AFz: .25, ABx: -.40, ABy: -.62, ABz: -.10 },
  over: { yaw: -98, cyaw: -78, py: .925, pz: .02, plz: -16, clz: -14, Bx: -.02, Bz: -.06, Byaw: -104, Bheel: 6, AFx: .26, AFy: -.34, AFz: .20, ABx: -.24, ABy: -.24, ABz: .14, kF: 1, kaz: 0, kel: 2, kfl: 14, krho: -34, kank: 74, aim: .95 },
  under: { yaw: -92, cyaw: -70, py: .92, pz: -.04, plz: -18, clz: -12, Bx: -.03, Bz: -.10, Byaw: -98, Bheel: 6, AFx: .27, AFy: -.28, AFz: .18, ABx: -.25, ABy: -.20, ABz: .12, kF: 1, kaz: 0, kel: -14, kfl: 26, krho: -28, kank: 62, aim: .95 },
  // the leg of a bakkeso lies on the opponent's shoulder (hook); the one underneath leans away from it (hooked)
  hook: { yaw: 34, cyaw: 8, py: .935, pz: -.03, plz: -22, clz: -10, Fx: .03, Fz: .06, Fyaw: 62, Fheel: 8, Bx: -.10, Bz: .62, By: 1.24, Bheel: -50, Byaw: 0, AFx: .30, AFy: -.22, AFz: .22, ABx: -.28, ABy: -.26, ABz: .20, kB: 1, kaz: -10, kel: 40, kfl: 12, krho: 4, kank: 72, aim: .95 },
  hooked: { py: .905, plz: 3, clz: 8, clx: 9, hrol: 10, AFx: .16, AFy: -.06, AFz: .30, ABx: -.14, ABy: -.16, ABz: .28, AFe: 30, ABe: 26, Bz: -.34, Bheel: 20 },
  crouch: { yaw: -30, cyaw: -24, py: .50, pz: 0, plz: 22, clz: 34, Fx: .12, Fz: .24, Bx: -.12, Bz: -.24, Bheel: 40, AFx: .22, AFy: -.42, AFz: .30, ABx: -.22, ABy: -.42, ABz: .25 },
  ref: { yaw: 0, cyaw: 0, Fx: .12, Fz: .10, Bx: -.13, Bz: -.10, Fyaw: 10, Byaw: -14, Fheel: 0, Bheel: 6, py: .935, plz: 0, clz: 3, AFx: .25, AFy: -.52, AFz: .20, ABx: -.25, ABy: -.52, ABz: .20 },
  // the referee's hand signals, after the World Taekwondo guide. pt: his hands, front hand + 10 x back hand (0 fist, 1 to 4 fingers, 5 open hand)
  refCall: { AFx: .35, AFy: .25, AFz: .12, AFe: 50, ABx: -.35, ABy: .25, ABz: .12, ABe: 50, pt: 11 }, refCall2: { AFx: .36, AFy: -.22, AFz: .36, AFe: 30, ABx: -.36, ABy: -.22, ABz: .36, ABe: 30, pt: 11 },
  refAtt: { AFx: .37, AFy: .22, AFz: .12, AFe: 50, ABx: -.37, ABy: .22, ABz: .12, ABe: 50, pt: 55 }, refBow: { AFx: .13, AFy: -.18, AFz: .32, AFe: 88, ABx: -.13, ABy: -.18, ABz: .32, ABe: 88, clz: 5, pt: 55 },
  refEar: { ABx: -.27, ABy: .22, ABz: .07, ABe: 65, AFx: .24, AFy: -.52, AFz: .08, pt: 50 }, refStop: { ABx: -.04, ABy: -.03, ABz: .57, ABe: 10, AFx: .24, AFy: -.50, AFz: .02, cyaw: 16, Fz: .32, Bz: -.22, Bheel: 16, py: .905, clz: 6, pt: 50 },
  refReady: { ABx: -.02, ABy: -.05, ABz: .57, ABe: 10, AFx: .24, AFy: -.50, AFz: .02, cyaw: 16, Fz: .36, Bz: -.24, Bheel: 20, py: .89, clz: 7, pt: 50 },
  refWide: { AFx: .52, AFy: -.04, AFz: .24, AFe: 35, ABx: -.52, ABy: -.04, ABz: .24, ABe: 35, Fz: .32, Bz: -.22, py: .90, clz: 3, pt: 55 }, refGo: { AFx: .05, AFy: -.08, AFz: .44, ABx: -.05, ABy: -.08, ABz: .44, AFe: 40, ABe: 40, clz: 10, Fz: .32, Bz: -.22, py: .90, pt: 55 },
  refOn: { ABx: -.27, ABy: .22, ABz: .09, ABe: 55, AFx: .24, AFy: -.50, AFz: .06, clz: 0, pt: 50 }, refChest: { AFx: .07, AFy: -.14, AFz: .24, AFe: 85, ABx: -.07, ABy: -.14, ABz: .24, ABe: 85, pt: 55 }, refOpen: { AFx: .69, AFy: .0, AFz: .06, AFe: 20, ABx: -.69, ABy: .0, ABz: .06, ABe: 20, pt: 55 },
  refCount: { ABx: -.12, ABy: .0, ABz: .50, ABe: 25, AFx: .14, AFy: -.06, AFz: .30, AFe: 30, clz: 12 },
  refAim: { ABx: -.10, ABy: .05, ABz: .56, ABe: 25, AFx: .2, AFy: -.46, AFz: .16, clz: 5, cyaw: 14, pt: 10 }, refUp: { ABx: -.20, ABy: .50, ABz: .14, ABe: 70, AFx: .2, AFy: -.46, AFz: .16, clz: 0, pt: 10 }, refCross: { ABx: .17, ABy: .02, ABz: .20, ABe: 75, AFx: .2, AFy: -.46, AFz: .16, pt: 0 }, refEar1: { ABx: -.27, ABy: .22, ABz: .07, ABe: 65, AFx: .2, AFy: -.46, AFz: .16, pt: 10 },
  refLine: { ABx: -.20, ABy: -.32, ABz: .42, ABe: 20, AFx: .2, AFy: -.48, AFz: .14, clz: 12, pt: 10 }, refLow: { ABx: -.36, ABy: -.42, ABz: .16, ABe: 20, AFx: .2, AFy: -.50, AFz: .1, clz: 6, pt: 50 }, refLift: { ABx: -.60, ABy: .02, ABz: .18, ABe: 30, AFx: .2, AFy: -.50, AFz: .1, pt: 50 },
  refNear: { AFx: .07, AFy: -.12, AFz: .36, AFe: 55, ABx: -.07, ABy: -.12, ABz: .36, ABe: 55, pt: 0 }, refFar: { AFx: .28, AFy: -.12, AFz: .34, AFe: 55, ABx: -.28, ABy: -.12, ABz: .34, ABe: 55, pt: 0 }, refGrab: { ABx: -.10, ABy: -.02, ABz: .50, ABe: 25, AFx: .2, AFy: -.48, AFz: .14, pt: 50 }, refGrab2: { ABx: -.10, ABy: -.04, ABz: .36, ABe: 30, AFx: .2, AFy: -.48, AFz: .14, pt: 0 },
  refPalms: { AFx: .15, AFy: -.08, AFz: .24, AFe: 40, ABx: -.15, ABy: -.08, ABz: .24, ABe: 40, pt: 55 }, refShove: { AFx: .15, AFy: -.06, AFz: .55, AFe: 20, ABx: -.15, ABy: -.06, ABz: .55, ABe: 20, clz: 8, pt: 55 }, refThigh: { ABx: -.20, ABy: -.58, ABz: .24, ABe: 10, AFx: .2, AFy: -.50, AFz: .14, clz: 16, pt: 50 }, refThigh2: { ABx: -.26, ABy: -.40, ABz: .30, ABe: 20, AFx: .2, AFy: -.50, AFz: .14, clz: 12, pt: 50 }, refX: { AFx: -.09, AFy: -.06, AFz: .33, AFe: 40, ABx: .09, ABy: -.10, ABz: .37, ABe: 40, clz: 4, pt: 0 },
  refWinL: { AFx: .36, AFy: .40, AFz: .10, AFe: 70, pt: 5 }, refWinR: { ABx: -.36, ABy: .40, ABz: .10, ABe: 70, pt: 50 },
};
const full = p => ({ ...STANCE, ...p });
const blendPose = (a, b, u) => { const o = {}; for (const k in STANCE) o[k] = lerp(a[k] ?? STANCE[k], b[k] ?? STANCE[k], u); o.floor = (b.floor && u > .4) || (a.floor && u < .4) ? 1 : 0; return o; };

/* ---------- one athlete in the ring ---------- */
// weight, against a 70 kg athlete: heavier hits harder and is harder to move, lighter is quicker and tires more slowly
const build = kg => { const m = kg / 70; return { m, power: m ** .55, quick: m ** -.4, cost: m ** .5, heavy: Math.min(1, m ** -.6) }; };
const ARM = ['x', 'y', 'z', 'e'];
const dice = (f, n) => { if (!net.on || !f.kn) return rnd(); const s = Math.sin(f.kn * 91.7 + n * 37.1) * 43758.5453; return s - Math.floor(s); }; // online both phones must see the same: it depends on the press alone
// out of breath: this share of the kicks goes too low, all others reach the belly, slow and light. A third kick in a row does not always come
const TIRED = { low: .3, slow: .8, light: .5 }, THIRD = .4;
// shovel dollyo: the body sinks, so a push kick goes past over it (`under`, seconds of the kick). The button is always open. The answer is naeryo within `drop` seconds.
// After one shovel the first naeryo takes the arms and the second one comes through this often (`second`). Whoever does the shovel again within `again` seconds is seen through: one naeryo in time gives 3 points.
// The computer itself waits `calm` seconds between two, `soon` in the last `late` seconds of a round, when the kick is used most
const SCOOP = { again: 12, late: 30, calm: 20, soon: 9, under: [.05, .62], past: .65, drop: 1.9, second: .5 };
// a punch counts when it surprises: from a step away (`from`) onto somebody who has not moved for `still` seconds and does not block. After a run as before, and over legs that are caught on each other. With good timing up to RULES.punches of them count in a round
const FIST = { still: .6, from: .85 }, stillFor = f => !f.move && !f.down && !(f.guard > 0) && G.now - f.moved > FIST.still;
class Fighter {
  constructor(scene, side, look) { this.side = side; this.w = build(70); this.a = new Athlete(scene, look); this.base = STANCE; this.reset(0, 0, 0); }
  wear(id) { // become another coach
    if (this.ch == id) return; R.need([id]); this.w = build(who(id)?.kg || 70); const o = this.a, { sgn, heading } = o; this.ch = id; this.a = new Athlete(o.scene, { kit: this.side ? 'red' : 'blue', ch: id }); Object.assign(this.a, { sgn, heading }); o.dispose();
  }
  reset(x, z, head) { this.goto = this.way = this.face = this.steer = this.gait = null; this.turn = 0;
    this.pos = V3(x, 0, z); this.head = head; this.vel = V3(); this.a.sgn = 1; this.a.hy = undefined; this.pose = { ...this.base }; this.move = null; this.script = null; this.hold = null; this.spr = { x: 0, z: 0, vx: 0, vz: 0, r: 0, vr: 0 }; this.ph = rnd(6); this.wish = { f: 0, s: 0 }; this.guard = 0; this.stun = 0; this.wind = 100; this.rest = 0; this.gz = null; this.cover = null; this.dash = 0; this.combo = 0; this.tell = null; this.lifts = []; this.punched = -9; this.next = null; this.more = []; this.sw = 0; this.cool = 0; this.scoop = this.dropOn = this.dropT = this.lowAt = this.fell = this.fooled = this.shoved = this.booted = -99; this.arm = { F: { w: 0 }, B: { w: 0 } }; this.av = this.fw = this.cling = this.raw = 0; this.most = 1; this.bare = this.caught = this.safe = this.opens = this.moved = -9; this.up = 0; this.upz = null; this.gasp = false; this.blend = 0; this.down = false; this.feet = null; this.plant();
  }
  plant() { const P = this.base; this.feet = {}; for (const c of ['F', 'B']) { const q = this.toWorld(P[c + 'x'], P[c + 'z']); this.feet[c] = { x: q.x, z: q.z, yaw: P[c + 'yaw'] * this.a.sgn * D + this.head, t: 1, heel: P[c + 'heel'], y: 0 }; } }
  toWorld(x, z) { x *= this.a.sgn * this.a.S; z *= this.a.S; const s = Math.sin(this.head), c = Math.cos(this.head); return V3(this.pos.x + x * c + z * s, 0, this.pos.z - x * s + z * c); }
  toLocal(x, z) { x -= this.pos.x; z -= this.pos.z; const s = Math.sin(this.head), c = Math.cos(this.head); return [(x * c - z * s) * this.a.sgn / this.a.S, (x * s + z * c) / this.a.S]; }
  get fwd() { return V3(Math.sin(this.head), 0, Math.cos(this.head)); }
  get busy() { return !!(this.move || this.script || this.stun > 0 || this.down); }
  play(steps, then) { this.settle(); this.script = { steps, i: 0, t: 0, from: { ...this.pose }, then }; this.move = null; }
  settle() { // bring a spin count back near zero before blending
    const p = this.pose, k = Math.round((p.yaw - this.base.yaw) / 360) * 360; if (k) for (const q of ['yaw', 'cyaw', 'Fyaw', 'Byaw']) p[q] -= k;
  }
  start(id, foe) {
    // from far away only the push kick covers the distance; the others need a push first, an opponent who comes in, or a step closer
    const mv = this.drop(MOVES[id], id), c = foe.move, counter = !!(mv.turn && mv.k == 'B' && c?.mv.k == 'B' && !c.mv.turn && c.t < c.mv.impact + .04 && legOf(this, mv) == legOf(foe, c.mv)), run = this.vel.dot(this.fwd) > .9 && !this.fromGrip, gap0 = this.pos.distanceTo(foe.pos) / this.a.R, fit = fits(this, foe, id), sly = fit && id == 'jireugi' && stillFor(foe) && gap0 >= FIST.from, again = id == 'naeryo' && foe.scoop > 0 && this.dropOn === foe.scoop, paid = again && foe.scoops > 1, free = id == 'cut' || counter || again || this.opens > G.now || !!c && !mv.turn || run && id == 'dollyoF', still = G.now - foe.moved > 1, worn = this.gasp && !!mv.k && id != 'cancel', low = worn && dice(this, 1) < TIRED.low, el = this.elev(mv, foe, low), best = this.best(mv, foe), need = (this.gapTo(mv, foe) - (paid ? .95 * this.a.R : best)) / this.a.S, adv = clamp(need / .72, mv.adv * .12, paid ? 1.35 : id == 'cut' || again && this.drops > 1 ? 1.06 : sly ? .85 : mv.adv * (run && !mv.k ? 2 : run && id == 'dollyoF' ? 1.7 : counter || again || still && !mv.turn ? 1.5 : free ? 1.15 : mv.far ? 1 : mv.turn ? .4 : .8)); if (counter) foe.caught = G.now + .6;
    this.settle(); const from = { ...STANCE, ...this.pose, ...NOKICK }; this.combo = 0; const anim = compile({ ...mv, adv }, from, el); this.move = { id, mv, anim, t: 0, done: 0, low, light: worn && !low, counter, aim: 0, last: 0, run, gap0, best, sure: sly, fit: fit || paid, close: !!this.fromGrip || STUCK.test(id) && gap0 < NEXT }; this.fromGrip = 0; if (G.now - (this.seqT ?? -9) > 1.3 || this.seq > 2) { this.seq = 0; this.led = id == 'cut'; } this.seq++; this.seqT = G.now; this.script = null;
    this.spend(mv.turn ? 12 : id == 'shovel' ? 14 : id == 'cancel' ? 5 : mv.k ? 8 : 4); this.most = dice(this, 2) < THIRD * clamp(this.wind / 60) ? 2 : 1; if (id != 'cancel') this.av = 0;
  }
  drop(mv, id) { return mv.zone == 'head' && (this.wind < 32 || this.gasp) ? { ...mv, zone: 'trunk', pts: mv.turn ? 4 : 2 } : mv; } // tired legs no longer reach the head
  spend(n) { this.wind = Math.max(0, this.wind - n * this.w.cost * .85); this.rest = .4; }
  gapTo(mv, foe) { return (mv.zone == 'head' ? foe.a.headPoint() : foe.a.trunkPoint(.35)).sub(this.pos).setY(0).length(); }
  canChain() { const m = this.move; return m && m.done && m.mv.k && !m.mv.turn && m.id != 'naeryo' && m.id != 'cancel' && this.combo < this.most && this.stun <= 0 && m.t > m.mv.impact + .07 && m.t < m.mv.t.kw.at(-2)[0] - .01; }
  chain(h, foe) { // next kick with the same leg, foot never touches the mat
    this.raised('air', this.drop(airKick(this.move.mv.k, h, ++this.combo)), foe, this.move.contact, { low: this.move.low, light: this.move.light || this.gasp && !this.move.low }); this.seq = (this.seq || 0) + 1;
  }
  raised(id, mv, foe, at, more) { // a kick with the leg that is in the air already; `at` is the place the foot comes from
    const best = this.best(mv, foe), adv = clamp((this.gapTo(mv, foe) - best) / this.a.S / .72, .03, mv.adv); this.move = { id, best, carry: [at && this.pose.aim || 0, at], mv, anim: compile({ ...mv, adv }, { ...STANCE, ...this.pose }, this.elev(mv, foe, more.low)), t: 0, done: 0, last: 0, ...more }; this.script = null; this.seqT = G.now; this.spend(9);
  }
  best(mv, foe) { // where the foot reaches its target. Onto a head high above the hip the leg comes less far forward, so a small athlete has to stand nearer to a tall one
    const r = mv.reach[1] * this.a.R; if (!mv.k || mv.zone != 'head') return r; const up = foe.a.headPoint().y - 1.03 * this.a.K.hr * this.a.S; return Math.min(r, Math.sqrt(Math.max(.25, (1.28 * this.a.leg) ** 2 - up * up)));
  }
  elev(mv, foe, low) { const T = low ? foe.a.p.pelvis.y * .62 : mv.zone == 'head' ? foe.a.headPoint().y - (mv.t.kaz && mv.land == 'full' ? .02 : 0) : foe.a.trunkPoint(.35).y, hip = (mv.zone == 'head' ? 1.06 : 1) * .97 * this.a.K.hr * this.a.S; return Math.asin(clamp((T - hip) / (this.a.leg * .97), -.4, .9)) / D; }
  update(dt, foe, live) {
    const s = this.spr, k = 120, c = 13; for (const [p, v] of [['x', 'vx'], ['z', 'vz'], ['r', 'vr']]) { s[v] += (-k * s[p] - c * s[v]) * dt; s[p] = clamp(s[p] + s[v] * dt, -42, 42); }
    this.stun = Math.max(0, this.stun - dt); this.cool = Math.max(0, this.cool - dt); if (!this.move && (this.rest -= dt) <= 0) this.wind = Math.min(this.max || 100, this.wind + dt * (this.vel.length() > 1.6 ? 10.5 : 16) / this.w.cost); this.dash = Math.max(0, this.dash - dt); if (this.cover && (this.cover.t -= dt) <= 0) this.cover = null; const tired = clamp((40 - this.wind) / 40); this.tired = tired; if (this.wind < 14) this.gasp = true; else if (this.wind > 34) this.gasp = false; // out of breath: kicks drop below the belt until it is back
    const z = this.zone; this.up = z && z == this.upz ? this.up + dt : 0; this.upz = z;
    const calm = this.base !== STANCE; if (this.steer && !this.busy) this.steerOn(dt); else if (foe) { const w = Math.atan2(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z), d = wrap((w - this.head) / D) * D, rate = this.move ? (this.move.t < this.move.mv.impact * .8 ? 2.2 : .4) : this.script ? 1.5 : calm ? 3.6 : 7; if (!this.down) this.head += clamp(d, -rate * dt, rate * dt); this.a.look = foe.a.headPoint(); }
    if (this.steer && !this.busy) this.a.look = this.fwd.multiplyScalar(4).add(this.pos).setY(1.5 * this.a.S); let P; this.hops = null;
    if (this.move) P = this.shield(this.runMove(dt), dt); else if (this.script) P = G.clinch ? this.runScript(dt) : this.shield(this.runScript(dt), dt); else if (this.steer) P = this.runWalk(dt); else P = this.shield(this.runStance(dt, live), dt);
    P = { ...P, clx: P.clx + s.x * this.a.sgn, clz: P.clz + s.z, plz: P.plz + s.z * -.25, hrol: (P.hrol || 0) + s.r * this.a.sgn };
    { const B = this.bob ||= { y: 0, f: 0, h: 0, a: 0, c: 0 }, u = 1 - Math.exp(-dt * (this.hops ? 60 : 22)); for (const k in B) B[k] = lerp(B[k], this.hops ? this.hops[k] : 0, u); P.py += B.y; P.AFy += B.a; P.ABy += B.a * .8; P.clz += B.c; if (!P.floor) { P.Fy += B.f; P.By += B.f; P.Fheel += B.h; P.Bheel += B.h * .8; } }
    P.pt = this.hold?.pt || 0; this.a.root.set(this.pos.x, 0, this.pos.z); this.a.heading = this.head; this.out = P; this.a.solve(P, dt);
  }
  // walking towards this.steer: the body turns into the path and slows down for sharp corners
  steerOn(dt) {
    const d = this.steer.clone().sub(this.pos).setY(0), l = d.length(), err = wrap((Math.atan2(d.x, d.z) - this.head) / D) * D, want = clamp(err * 4.5, -3.4, 3.4); this.turn = lerp(this.turn || 0, want, Math.min(1, dt * 12)); this.head += this.turn * dt;
    const v = (this.pace || 1.35) * smooth(-.1, .85, Math.cos(err)) * (this.last ? clamp(l * 1.9 + .12, 0, 1) : 1); this.speed = lerp(this.speed ?? 0, v, Math.min(1, dt * 5)); this.vel.copy(this.fwd).multiplyScalar(this.speed); this.pos.addScaledVector(this.vel, dt);
  }
  // human gait from recorded walking (gait.js): a planted foot stays where it is on the floor, the rest follows the step
  runWalk(dt) {
    const S = this.a.S, v = this.speed || 0, rate = Math.max(v / ((.45 + .75 * v) * S), Math.min(1, Math.abs(this.turn) * .32), .35), k = clamp(v / 1.1, .22, 1.12), sg = this.a.sgn; this.settle();
    if (!this.gait) { const [, zf] = this.toLocal(this.feet.F.x, this.feet.F.z), [, zb] = this.toLocal(this.feet.B.x, this.feet.B.z); this.gait = { ph: zf < zb ? DUTY : DUTY - .5, in: 0, from: { ...this.pose }, k }; for (const c of ['F', 'B']) Object.assign(this.feet[c], { up: false, t: 1 }); }
    const G = this.gait; G.ph = (G.ph + rate * dt) % 1; G.in = Math.min(1, G.in + dt / .4); G.k = lerp(G.k, k, Math.min(1, dt * 6)); const P = this.pose, p = G.ph, K = G.k, C = (n, q = p) => cycle(n, q);
    for (const [c, off, side] of [['F', 0, 1], ['B', .5, -1]]) {
      const F = this.feet[c], q = (p + off) % 1;
      if (q < DUTY) { F.up = false; F.y = 0; }
      else { if (!F.up) { F.up = true; F.x0 = F.x; F.z0 = F.z; F.y0 = F.yaw; }
        const w = (q - DUTY) / (1 - DUTY), left = (1 - w) * (1 - DUTY) / rate, h = this.head + this.turn * Math.min(left, .3), lead = v * left + v * DUTY / rate / 2 + .05 * S, sx = .072 * S * side * sg, tx = this.pos.x + Math.sin(h) * lead + Math.cos(h) * sx, tz = this.pos.z + Math.cos(h) * lead - Math.sin(h) * sx, e = advance(w), yaw = h + side * sg * 7 * D;
        F.x = lerp(F.x0, tx, e); F.z = lerp(F.z0, tz, e); F.yaw = F.y0 + wrap((yaw - F.y0) / D) * D * e; }
      F.y = C('up', q) * .84 * lerp(.6, 1, Math.min(1, K)); const heel = C('heel', q) * lerp(.55, 1, Math.min(1, K)) * .86, [x, z] = this.toLocal(F.x, F.z); P[c + 'x'] = x; P[c + 'z'] = z; P[c + 'yaw'] = wrap((F.yaw - this.head) / D) * sg; P[c + 'heel'] = lerp(P[c + 'heel'], heel, G.in < 1 ? Math.min(1, dt * 22) : 1); P[c + 'y'] = F.y; F.t = 1;
    }
    const T = { ...this.base, ...this.hold, px: C('px') * .85, py: .944 + C('py') * .85 * K - .008 * K, pz: C('pz') * .85, yaw: C('pyaw') * 1.5 * K, cyaw: C('cyaw') * 1.4 * K, plx: C('plx') * .8 * K, clx: C('clx') * K, plz: 1.5 * K + C('plz') * K, clz: 2.5 * K + C('clz') * K };
    if (!this.hold) for (const [c, q, s] of [['F', p, 1], ['B', p + .5, -1]]) Object.assign(T, { ['A' + c + 'x']: s * (.236 + C('ax', q) * .3), ['A' + c + 'y']: -.53 + (C('ay', q) + .955) * .55 * K, ['A' + c + 'z']: -.02 + .085 + (C('az', q) - .125) * .82 * K, ['A' + c + 'e']: 14 });
    const u = G.in * G.in * (3 - 2 * G.in); for (const q in STANCE) if (!/^[FB](x|z|y|yaw|heel)$/.test(q)) P[q] = this.hold && q[0] == 'A' ? lerp(P[q], T[q] ?? 0, 1 - Math.exp(-dt * 11)) : lerp(G.from[q] ?? 0, T[q] ?? 0, u); P.kF = P.kB = 0; P.floor = 0; return { ...P };
  }
  runStance(dt, live) {
    if (this.gait) { // the last step of a walk is finished as a normal step
      this.gait = null; this.speed = 0; this.vel.multiplyScalar(.3); for (const c of ['F', 'B']) { const F = this.feet[c]; if (F.up) Object.assign(F, { t: 0, x0: F.x, z0: F.z, y0: F.yaw, up: false }); }
    }
    // footwork: small bounce, feet stay glued to the mat until it is their turn to step
    const f = this.fwd, r = V3(f.z, 0, -f.x), w = this.wish, mag = Math.min(1, Math.hypot(w.f, w.s)), sp = this.stun > 0 ? 0 : (this.guard > 0 ? .6 : 1) * (1 - .2 * this.tired) * (this.dash > 0 ? 1.75 : mag > .8 ? 1.12 : .85) * this.w.quick * .8 * this.w.heavy, v = f.clone().multiplyScalar(w.f * (w.f > 0 ? 2.1 : 2.15) * sp).addScaledVector(r, w.s * 1.75 * sp);
    if (this.stun <= 0) this.vel.lerp(v, Math.min(1, dt * (this.dash > 0 ? 22 : mag > .1 ? 11 : 8) * this.w.heavy ** 2)); else this.vel.multiplyScalar(Math.exp(-dt * 5)); this.pos.addScaledVector(this.vel, dt);
    this.lean = lerp(this.lean || 0, this.base === STANCE ? clamp(this.vel.dot(f) * 4.2, -7, 7) : 0, Math.min(1, dt * 9)); const spd = this.vel.length(), calm = this.base !== STANCE; this.ph += dt * 6.283 * (2.9 + .8 * clamp(spd / 1.6)) * (1 - .35 * this.tired); this.hop = (this.hop ?? rnd(20)) + dt; const amp = calm || !BOUNCE.on ? 0 : (this.guard > 0 ? .55 : 1) * (1 - .6 * this.tired) * (this.stun > 0 ? .3 : 1), s = Math.sin(this.ph), up = Math.max(0, (s - .3) / .7), bounce = amp * s; this.hops = { y: amp * (.031 * s - .012), f: amp * .016 * up, h: amp * (13 + 11 * Math.max(0, s)), a: amp * .016 * Math.sin(this.ph - .9), c: amp * 1.3 * Math.cos(this.ph) };
    const gz = this.zone, G = this.tell ? { ...this.base, ...POSE.tell } : gz ? { ...this.base, ...POSE[gz] } : this.tired > .3 && !calm ? { ...this.base, ...POSE.tired } : this.hold ? { ...this.base, ...this.hold } : this.base, u = 1 - Math.exp(-dt * (gz ? 24 : this.tired > .3 ? 7 : 15)), P = this.pose; this.settle();
    for (const q in STANCE) if (!/^[FB](x|z|y|yaw|heel)$/.test(q)) P[q] = lerp(P[q], G[q] ?? 0, u);
    P.kF = P.kB = 0; P.floor = 0;
    const skip = !calm && BOUNCE.on && this.guard <= 0 && this.stun <= 0, beat = (this.ph / 6.2832 % 1 + 1) % 1, freq = 2.9 + .8 * clamp(spd / 1.6), st = skip ? .42 / freq : calm ? lerp(.24, .17, clamp(spd / 2)) : lerp(.12, .070, clamp((spd - .5) / 1.8)); let air = 0; for (const c of ['F', 'B']) if (this.feet[c].t < (spd > 1.5 && !calm ? .5 : 1)) air = 1;
    let worst = null, wd = 0; for (const c of ['F', 'B']) { const F = this.feet[c], q = this.toWorld(G[c + 'x'], G[c + 'z']).addScaledVector(this.vel, skip ? st * (1 - F.t % 1) + (1 / freq - st) / 2 : calm ? .17 : .065), e = Math.hypot(q.x - F.x, q.z - F.z) + Math.abs(wrap((G[c + 'yaw'] * this.a.sgn * D + this.head - F.yaw) / D)) * .003; F.q = q; if (F.t >= 1 && e > wd) { wd = e; worst = c; } }
    if (skip) { const ahead = this.vel.dot(f) >= 0 ? 'F' : 'B'; for (const c of ['F', 'B']) { const F = this.feet[c], from = c == ahead ? .02 : .14; if (F.t >= 1 && beat >= from && beat < from + .22 && Math.hypot(F.q.x - F.x, F.q.z - F.z) + Math.abs(wrap((G[c + 'yaw'] * this.a.sgn * D + this.head - F.yaw) / D)) * .003 > .06) Object.assign(F, { t: 0, x0: F.x, z0: F.z, y0: F.yaw }); } } else if (!air && worst && wd > (spd > .3 ? .09 : .07)) { const F = this.feet[worst]; F.t = 0; F.x0 = F.x; F.z0 = F.z; F.y0 = F.yaw; }
    for (const c of ['F', 'B']) {
      const F = this.feet[c]; if (F.t < 1) { F.t = Math.min(1, F.t + dt / st); const e = F.t * F.t * (3 - 2 * F.t), ty = G[c + 'yaw'] * this.a.sgn * D + this.head; F.x = lerp(F.x0, F.q.x, e); F.z = lerp(F.z0, F.q.z, e); F.yaw = F.y0 + wrap((ty - F.y0) / D) * D * e; F.y = Math.max(Math.sin(F.t * Math.PI) * (calm ? .05 : .035), F.t < 1 ? F.y - dt * .35 : 0); } else F.y = 0;
      const [x, z] = this.toLocal(F.x, F.z); P[c + 'x'] = x; P[c + 'z'] = z; P[c + 'yaw'] = wrap((F.yaw - this.head) / D) * this.a.sgn; P[c + 'y'] = F.y; P[c + 'heel'] = lerp(P[c + 'heel'], G[c + 'heel'] + (F.t < 1 ? 14 : 0) + 0, Math.min(1, dt * 18));
    }
    this.breath = (this.breath || 0) + dt * lerp(8, 2.2, this.wind / 100); const out = {};
    this.lt = ((this.lt ?? rnd(70)) + dt * 15 * (spd > .3 ? 1.25 : 1)) % LOOSE.clz.length; const lg = calm ? 0 : gz ? .2 : .42, li = this.lt | 0, lf = this.lt - li, sway = k => { const a = LOOSE[k]; return lg * lerp(a[li], a[(li + 1) % a.length], lf); }; for (const k of ['AFx', 'AFy', 'AFz', 'ABx', 'ABy', 'ABz', 'cyaw', 'clx', 'plx', 'plz']) out[k] = P[k] + sway(k);
    if (calm && spd > .5) { const k = Math.min(1, spd / 1.6); out.AFz += P.Bz * .75 * k; out.ABz += P.Fz * .75 * k; out.AFy += .05 * k; out.ABy += .05 * k; }
    return { ...P, ...out, plz: out.plz + this.lean, clz: P.clz + this.lean * .8 + sway('clz') + Math.sin(this.breath) * lerp(1.1, 3.4, this.tired), AFy: out.AFy, ABy: out.ABy };
  }
  // what is covered right now: a held block, or the arms' natural reaction
  get zone() { return this.down ? null : this.guard > 0 ? this.gz : this.cover ? this.cover.z : null; }
  covers(z) { return !this.down && (this.zone == z ? this.up > .05 : this.guard > 0 && this.cover?.z == z); } // with a block held up, one arm still leaves to meet a kick to the other place
  shield(P, dt) { // the arms cover also in the middle of a kick, a hop or a stagger; each arm glides in and out
    const z = this.zone, two = this.guard > 0 && this.cover && this.cover.z != z, free = !this.move && !this.script; let Q = P;
    for (const c of ['F', 'B']) {
      const A = this.arm[c], t = two && c == 'F' ? this.cover.z : free ? null : z; if (t) { const T = POSE[t], u = A.w > .02 ? 1 - Math.exp(-dt * 24) : 1; for (const k of ARM) A[k] = lerp(A[k] ?? 0, T['A' + c + k], u); } A.w = clamp(A.w + (t ? dt * 11 : -dt * 7)); if (!A.w) continue;
      if (Q === P) Q = { ...P }; const w = A.w * A.w * (3 - 2 * A.w); for (const k of ARM) Q['A' + c + k] = lerp(P['A' + c + k], A[k], w);
    } return Q;
  }
  flip() { this.a.sgn *= -1; this.pose = mirrorPose(this.pose); const { F, B } = this.arm; this.arm = { F: { ...B, x: -(B.x || 0) }, B: { ...F, x: -(F.x || 0) } }; } // the other foot is in front now
  runMove(dt) {
    const m = this.move, mv = m.mv; m.t += dt * lerp(1.06, .72, this.tired) * (m.light ? TIRED.slow : 1) * Math.sqrt(this.w.quick); const P = m.anim.sample(Math.min(m.t, m.anim.dur), {}); const f = this.fwd, d = (P.rz - m.last) * this.a.S; m.last = P.rz; this.vel.copy(f).multiplyScalar(d / Math.max(dt, 1e-3) * .6); this.pos.addScaledVector(f, d);
    if (m.contact) { const e = m.t - mv.impact; P.aim = .9 * (e < 0 ? smooth(-.07, 0, e) : 1 - smooth(.045, .13, e)); this.a.aimAt = m.contact(); }
    if (m.carry?.[0] && m.t < .1) { P.aim = m.carry[0] * (1 - smooth(0, .1, m.t)); this.a.aimAt = m.carry[1](); }
    this.pose = { ...STANCE, ...P, floor: 0 };
    if (m.t >= m.anim.dur) this.finishMove(); return this.pose;
  }
  finishMove() {
    const mv = this.move.mv; this.vel.set(0, 0, 0); if (mv.land == 'switch') { this.flip(); } this.settle(); this.move = null; this.a.aimAt = null; this.fromPose();
  }
  fromPose() { const P = this.pose; for (const c of ['F', 'B']) { const q = this.toWorld(P[c + 'x'], P[c + 'z']); this.feet[c] = { x: q.x, z: q.z, yaw: P[c + 'yaw'] * this.a.sgn * D + this.head, t: 1, y: 0 }; } }
  runScript(dt) {
    const S = this.script, st = S.steps[S.i]; this.gait = null; this.speed = 0; if (st.move && !S.p0) S.p0 = this.pos.clone(); S.t += dt; const u = clamp(S.t / st.d); if (st.move) { this.pos.lerpVectors(S.p0, st.move, u * u * (3 - 2 * u)); this.vel.set(0, 0, 0); } this.pose = blendPose(S.from, st.p, st.fall ? u * u : u * u * (3 - 2 * u)); this.pos.addScaledVector(this.vel, dt); this.vel.multiplyScalar(Math.exp(-dt * 6));
    if (S.t >= st.d + (st.hold || 0)) { S.i++; S.t = 0; S.p0 = null; S.from = { ...this.pose }; if (S.i >= S.steps.length) { this.script = null; this.fromPose(); S.then?.(); } } return this.pose;
  }
  switchLegs() { // small hop, the feet trade places
    this.flip(); this.spend(1.5); const up = { ...STANCE, py: STANCE.py + .045, Fy: .07, By: .07, Fheel: STANCE.Fheel + 16, Bheel: STANCE.Bheel + 10, Fz: STANCE.Fz * .45, Bz: STANCE.Bz * .45 }; this.play([{ p: up, d: .10 }, { p: { ...STANCE }, d: .11 }]); this.script.hop = 1; this.guard = 0;
  }
  interrupt() { if (!this.move) return; const wasLate = this.move.mv.land == 'switch' && this.move.t > this.move.anim.dur * .72; if (wasLate) { this.flip(); } this.play([{ p: { ...STANCE }, d: .30 }]); this.a.aimAt = null; }
  hopBack(foe, gap) { // the attack is spoiled, but he stays on his feet: a hop back to `gap` from the opponent
    this.interrupt(); const d = this.pos.clone().sub(foe.pos).setY(0).normalize(), to = l => foe.pos.clone().setY(0).addScaledVector(d, l); while (gap > 1.2 && inside(to(gap).x, to(gap).z) < .4) gap -= .1; const end = to(Math.max(gap, this.pos.distanceTo(foe.pos))), up = { ...STANCE, py: STANCE.py + .03, Fy: .09, By: .07, Fheel: 18, Bheel: 24, clz: 12, plz: 5 };
    this.vel.set(0, 0, 0); this.play([{ p: up, d: .17, move: this.pos.clone().lerp(end, .55) }, { p: { ...STANCE }, d: .17, move: end }]);
  }
  fallDown(dir, then) { this.fell = G.now; this.interrupt(); this.vel.copy(dir).multiplyScalar(.9); this.down = true; this.play([{ p: full(POSE.sag), d: .20 }, { p: full(POSE.lie), d: .30, fall: 1 }], then); }
  getUp(then) { this.play([{ p: full(POSE.sit), d: .55 }, { p: full(POSE.crouch), d: .5 }, { p: { ...STANCE }, d: .45 }], () => { this.down = false; then?.(); }); }
}

/* ---------- world ---------- */
const canvas = $('view'), R = buildPicture(canvas);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 130), arena = buildArena(scene, R);
const cfg = { level: 1, secs: 120, final: false, me: 'ahmed', op: 'mohammed', coach: 'hameed', opCoach: 'raheem' }; try { Object.assign(cfg, JSON.parse(localStorage.tkd2 || '{}')); } catch { }
const own = maker(R), who = id => PEOPLE.find(p => p.id == id) || own.who(id); if (!who(cfg.me)) cfg.me = 'ahmed'; if (!who(cfg.op)) cfg.op = 'mohammed';
const trainer = id => COACHES.find(c => c.id == id), kilos = id => `-${who(id).kg} kg`; if (!trainer(cfg.coach)) cfg.coach = 'hameed'; if (!trainer(cfg.opCoach)) cfg.opCoach = 'raheem';
const blue = new Fighter(scene, 0, { kit: 'blue', ch: cfg.me }), red = new Fighter(scene, 1, { kit: 'red', ch: cfg.op }); blue.ch = cfg.me; red.ch = cfg.op;
const ref = new Fighter(scene, 2, { cloth: '#f4f5f7', collar: '#e6e8ec', shoes: '#f4f5f7', official: true }); ref.base = full(POSE.ref);
const corner = buildCorner(scene, Fighter, [blue, red], full), cast = (a, b) => { corner.cast(0, a); corner.cast(1, b); };
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), k = x.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, 'rgba(0,0,0,1)'); k.addColorStop(.5, 'rgba(0,0,0,.45)'); k.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = k; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const soles = Array.from({ length: 15 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false })); m.renderOrder = 1; scene.add(m); return m; }); // soft contact shadows
function ground() { soles.forEach((m, i) => { const f = [blue, red, ref, ...corner.men][i / 3 | 0], j = i % 3, p = f.a.p[['footL', 'footR', 'pelvis'][j]]; m.visible = !!p && f.a.group.visible; if (!m.visible) return; const h = Math.max(0, p.y - (j == 2 ? .15 : .08)); m.position.set(p.x, .006 + j * .001, p.z); m.scale.setScalar(j == 2 ? 1.15 : .42 + h * .5); m.material.opacity = j == 2 ? .34 * Math.max(.4, 1 - h * .5) : .6 * Math.max(0, 1 - h * 2.2); }); }
// a match inside a tournament: { id, side, foe, bot, watch, names }; `lvl` overrides the computer's level
let life = null, cups = { clear() { }, tick() { }, share() { }, stage: null }; const T = { bout: null, lvl: null }, level = () => T.lvl ?? cfg.level, title = i => T.bout?.names[i] || who(F[i].ch).name;
// a name on the scoreboard is always whole: its letters get smaller until it fits (--w is its width in letters' heights). Only a very long one keeps just its first and last word
const ruler = document.createElement('canvas').getContext('2d'), letters = s => { ruler.font = '700 100px Hud,"Barlow Semi Condensed",sans-serif'; return ruler.measureText(s.toUpperCase()).width / 100; };
const F = [blue, red], NAME = ['Blue', 'Red'];
const wall = Math.max(screen.width, screen.height), finest = Math.max(1, matchMedia('(pointer: fine)').matches ? Math.min(3, 3840 / wall, Math.max(2, devicePixelRatio)) : Math.min(3, devicePixelRatio || 1)); let ratio = Math.min(finest, +cfg.sharp || 9);
// the part of the screen that panels and buttons leave free; the picture is centred there
const free = { l: 0, r: 0, off: 0, on: null }, wide = () => { const e = $('stage'); return Math.max(.6, (e.clientWidth - free.l - free.r) / (e.clientHeight || 1)); };
function resize() { const e = $('stage'), w = e.clientWidth || 1, h = e.clientHeight || 1; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; free.on = null; clear(1); }
function clear(dt) { // follow the open panel or the strike buttons
  const e = $('stage'), id = document.body.dataset.panel, p = id && $(id == 'pick' ? 'pickL' : id); free.l = p && id != 'cup' && id != 'tour' ? p.offsetWidth : 0; free.r = !p && (G.mode == 'fight' || G.mode == 'train' && !/rope|balance|stretch|steps/.test(life.E?.k)) ? document.querySelector('.btns').offsetWidth + 12 : 0; const to = (free.r - free.l) / 2, was = free.on; free.off = was === null ? to : lerp(free.off, to, Math.min(1, dt * 7)); const x = Math.round(free.off); if (x !== was) { free.on = x; cam.setViewOffset(e.clientWidth, e.clientHeight, x, 0, e.clientWidth, e.clientHeight); }
}

const save = () => { try { localStorage.tkd2 = JSON.stringify(cfg); } catch { } };
const BOUNCE = globalThis.BOUNCE ||= { on: 1 }, G = { mode: 'menu', match: null, phase: 'idle', t: 0, slow: 0, shake: 0, idle: 0, warned: false, queue: [], paused: false, input: { x: 0, y: 0, guard: null }, now: 0 };

new ResizeObserver(resize).observe($('stage'));

/* ---------- referee flow ---------- */
const say = (big, small = '', cls = '') => { tellFoe('say', big, small, cls); const e = $('call'); e.className = 'call show ' + cls; $('callBig').textContent = big; $('callSmall').textContent = small; line($('rc'), big, small, cls); clearTimeout(say.t); say.t = setTimeout(() => { e.className = 'call'; $('rc').className = ''; }, 1700); };
// one line of small words below the scoreboard. Under the name on the left what the blue athlete does, on the right the red one, and in the middle only the referee: calls, warnings and penalties, in the colour of the athlete they are for
const line = (o, a, b, cls) => { const x = document.createElement('b'), y = document.createElement('small'); x.textContent = a; y.textContent = b; o.replaceChildren(x, y); for (const s of o.parentNode.children) s.className = ''; /* one line at a time, so that words never reach the fight */ void o.offsetWidth; o.className = 'on ' + cls; };
const after = (s, f) => G.queue.push({ t: s, f });
const refDo = (p, t = 1, ...more) => { ref.hold = p; G.refT = t; G.refQ = more; }; // one signal, or several in a row: pose, seconds, pose, seconds...
// before every gam-jeom the referee shows what was done, then the finger beside the ear, the fist across to the other shoulder, and the finger at the athlete
const ACT = { boundary: ['refUp', .35, 'refLine', .6], fall: ['refLow', .3, 'refLift', .3, 'refLow', .35], avoid: ['refNear', .22, 'refFar', .22, 'refNear', .22, 'refFar', .26], cling: ['refGrab', .35, 'refGrab2', .55], push: ['refPalms', .28, 'refShove', .6], low: ['refThigh2', .25, 'refThigh', .25, 'refThigh2', .2, 'refThigh', .25], air: ['refX', .9] }; ACT.idle = ACT.avoid;
const poses = l => l.map(q => typeof q == 'string' ? POSE[q] : q), lasts = l => l.reduce((s, q) => s + (q > 0 ? q : 0), 0);
const refSide = () => { const d = red.pos.clone().sub(blue.pos), face = ref.fwd; return V3(face.z, 0, -face.x).dot(d) > 0; }; // is red on the referee's left?
const dress = d => { tellFoe('dress', d); wearAll(d); }, wearAll = d => F.forEach(f => f.a.dress(d)), still = on => { F.forEach(f => { f.base = on ? full(POSE.stand) : STANCE; }); ref.a.group.visible = !on; };
const scene1 = (name, shot) => { tellFoe('cor', name); G.shot = shot === undefined ? name : shot; G.shotT = 0; corner.play(name); };
const relaxed = on => F.forEach(f => { f.base = on ? full(POSE.stand) : STANCE; f.face = f.way = null; }), walk = (f, way, look) => { f.script = null; f.goto = way[0]; f.way = way.slice(1); f.face = look; }, when = (test, f, max) => { const go = t => after(.08, () => test() || t <= 0 ? f() : go(t - .08)); go(max); };
const facing = f => !f.face || Math.abs(wrap((Math.atan2(f.face.x - f.pos.x, f.face.z - f.pos.z) - f.head) / D)) < 10, there = () => F.every(f => !f.goto && facing(f)), mark = i => V3(0, 0, i ? RULES.start : -RULES.start), hint = net => net ? '' : 'Tap the screen to skip';
function versus() { names(); // who fights whom, from which corner
  const e = $('vs'); F.forEach((f, i) => { const [n, k, c] = e.querySelectorAll('div')[i].children; n.replaceChildren(...title(i).split(' ').flatMap((w, j) => j ? [document.createElement('br'), w] : [w])); k.textContent = T.bout?.kg ? `-${T.bout.kg} kg` : kilos(f.ch); c.textContent = trainer(corner.men[i].ch).name; }); e.hidden = false; clearTimeout(versus.t); versus.t = setTimeout(() => e.hidden = true, 2450);
}
function confetti() { const p = $('party'), h = p.clientHeight + 40; p.replaceChildren(...Array.from({ length: 46 }, (_, i) => { const e = document.createElement('i'); e.style.cssText = `left:${rnd(100)}%;background:${['#1f56f0', '#dc1f2e', '#fff', '#ffcf3f'][i % 4]};--h:${h}px;--x:${rnd(-60, 60)}px;--t:${rnd(2, 3.6)}s;--d:${rnd(1.2)}s`; return e; })); setTimeout(() => p.replaceChildren(), 5200); }
function newMatch() {
  versus(); still(false); dress('bow');
  G.mode = 'fight'; G.match = new Match(T.bout ? { roundSecs: T.bout.secs, gap: T.bout.gap } : { roundSecs: cfg.secs, gap: !cfg.final }); G.kd = [0, 0]; G.queue = []; place(); hud(); show(null); sound.unlock(); G.phase = 'pre';
  // each athlete sits on the chair behind the coach box, gets the head guard and the last advice, then walks in for the bow
  relaxed(true); F.forEach((f, i) => { f.reset(REST[i].x, REST[i].z, 0); const q = spot(i, 3.4, BESIDE); f.head = Math.atan2(q.x - f.pos.x, q.z - f.pos.z); f.base = full(POSE.stand); f.pose = full(CORNER.sit); f.plant(); f.face = q; f.play(f.a.parts.glasses ? [{ p: full(CORNER.sit), d: .01, hold: OFF - .6 }, { p: full(CORNER.specs), d: .5, hold: .2 }, { p: full(CORNER.sit), d: .55, hold: 1e6 }] : [{ p: full(CORNER.sit), d: .01, hold: 1e6 }]); });
  scene1('gear'); after(2.4, () => say('Corners', hint(net.on)));
  G.skip = () => { place(); relaxed(false); dress('match'); scene1('seat', null); G.queue = []; greet(); }; after(WEAR, () => dress('match')); after(7.4, () => enter(greet));
}
function enter(then) { // up from the chair, round the box and onto the mat
  scene1('out'); const near = F.map((f, i) => f.pos.distanceTo(REST[i]) < .5); F.forEach((f, i) => { if (near[i]) f.play([{ p: f.pose, d: .01, hold: .75 }, { p: full(CORNER.rise), d: .35, move: spot(i, .10, BESIDE) }, { p: full(POSE.stand), d: .5, move: UP[i] }]); });
  after(near.some(x => x) ? 1.65 : .01, () => { say('Chung! Hong!', 'To your places'); refDo(POSE.refCall, .7, POSE.refCall2, 1.1); F.forEach((f, i) => walk(f, [...(f.pos.clone().sub(spot(i, 0)).dot(spot(i, 1).sub(spot(i, 0))) < .3 ? fromChair(i) : []), mark(i)], null)); when(() => F.every(f => f.pos.x < 1.6), () => { if (G.shot != 'out') return; G.shot = null; tellFoe('cut'); }, 11); when(there, () => { relaxed(false); G.shot = null; tellFoe('cut'); then(); }, 13); });
}
function greet() { G.skip = null; F.forEach(f => f.play([{ p: full(POSE.stand), d: .2, hold: .25 }, { p: full(POSE.bow), d: .45, hold: .3 }, { p: full(POSE.stand), d: .4 }, { p: { ...STANCE }, d: .35 }])); say('Charyeot', 'Attention'); refDo(POSE.refAtt, .55, POSE.refBow, .8); after(.55, () => say('Kyeong-rye', 'Bow')); after(1.95, startRound); }
function place() { G.clinch = G.tangle = G.hook = G.debt = null; F.forEach(f => { f.goto = f.way = f.face = null; }); G.grip = G.part = 0; G.refFace = null; F.forEach(f => f.max = 100); blue.reset(0, -RULES.start, 0); red.reset(0, RULES.start, Math.PI); ref.reset(1.9, 0, -Math.PI / 2); G.camA = undefined; }
function startRound() { G.phase = 'pre'; dress('match'); say('Joon-bi', `Round ${G.match.round}`); refDo(POSE.refEar, .35, POSE.refReady, .75, POSE.refWide, .4); after(1.25, () => { say('Shi-jak!', 'Start', 'go'); refDo(POSE.refGo, .55); sound.voice('go'); live(); }); }
function live() { G.phase = 'fight'; G.idle = 0; G.warned = false; F.forEach(f => { f.av = f.cling = 0; f.moved = G.now; }); }
function stop(why, sec, then) { if (G.phase != 'fight') return; G.phase = 'break'; G.refOut = false; F.forEach(f => { f.next = null; f.more = []; f.sw = f.dash = 0; f.tell = f.cover = null; f.wish = { f: 0, s: 0 }; }); G.refFace = null; refDo(POSE.refEar, .16, POSE.refStop, .8); say('Kal-yeo', why); sound.voice('stop'); after(sec, then); }
// Kye-sok: the referee steps back out first, then the fight goes on
function resume() { if (!G.match || G.match.ended) return; const go = () => { G.refOut = true; say('Kye-sok', 'Continue', 'go'); refDo(POSE.refStop, .2, POSE.refOn, .55); when(() => refOff() > 1.05, live, 1.2); }; F.forEach(f => f.goto = f.way = null); go(); }
// after Kal-yeo nobody steers: the referee shows each athlete a place and they walk there; whoever went out comes back one metre inside
function toMarks(out = null) {
  const into = (p, k) => { for (let i = 0; i < 80 && inside(p.x, p.z) < k; i++) p.multiplyScalar(.97); return p; }, d = red.pos.clone().sub(blue.pos).setY(0); if (d.length() < .05) d.set(0, 0, 1); d.normalize();
  if (out !== null) { const a = into(F[out].pos.clone().setY(0), RULES.back), b = a.clone().addScaledVector(a.clone().negate().normalize(), 2); F[out].goto = a; F[1 - out].goto = b; return; }
  const m = into(blue.pos.clone().add(red.pos).multiplyScalar(.5).setY(0), 2.1); blue.goto = m.clone().addScaledVector(d, -1); red.goto = m.clone().addScaledVector(d, 1);
}
const goOn = () => when(() => F.every(f => !f.goto && !f.down && !f.busy), () => after(.25, resume), 6);
const SIDE = ['Chung', 'Hong'];
function foul(side, why, quiet, out = why == 'boundary' ? side : null) { // Kal-yeo; the referee turns to the athlete, points: "Chung!" or "Hong!", finger up: "Gam-jeom!"; then Kye-sok
  if (G.phase != 'fight' && !quiet) return;
  const act = poses(ACT[why]), ta = lasts(act), call = () => { G.refFace = side; after(.4, () => { refDo(...act, POSE.refEar1, .28, POSE.refCross, .28, POSE.refAim, 1.1); say(`${SIDE[side]}!`, FOULS[why].en, 'br'[side]); sound.voice('foul'); }); after(.4 + ta + .5, give); },
    give = () => { const n = G.match.gamjeom(side, why); say(`${SIDE[side]}, Gam-jeom!`, `${FOULS[why].en} (+${n} ${NAME[1 - side]})`, 'br'[side]); sound.foul(); sound.voice('foul'); hud(); after(1.15, () => { G.refFace = null; }); if (checkEnd()) return; after(.5, () => toMarks(out)); after(1.3, goOn); };
  if (G.phase == 'fight') stop(FOULS[why].en, .8, call); else { G.queue = []; call(); }
}
// Nobody kicked for RULES.idle seconds: Gong-gyeok. Still no kick after the same time again: the penalty goes to both of them
function noAttack() {
  G.idle = 0; const show = s => { G.refFace = s; refDo(POSE.refEar1, .2, POSE.refAim, .55); say(`${SIDE[s]}!`, FOULS.idle.en, 'br'[s]); sound.voice('foul'); };
  stop(FOULS.idle.en, .8, () => { show(0); after(.85, () => show(1)); after(1.7, () => { const n = G.match.both('idle'); say('Gam-jeom!', `Both: no attack (+${n} each)`); sound.foul(); hud(); after(.6, () => { G.refFace = null; }); if (checkEnd()) return; after(.4, () => toMarks()); after(1.2, goOn); }); });
}
function checkEnd() {
  const m = G.match; if (!m.ended || G.phase == 'over') return m.ended; G.phase = 'over'; hud(); sound.buzz(); refDo(POSE.refEar, .2, POSE.refStop, .5, POSE.refChest, .35, POSE.refOpen, .8); const l = m.last; say('Keu-man', `Round ${l.round} to ${NAME[l.winner]}, ${HOW[l.how]}`, l.winner ? 'r' : 'b');
  F.forEach(f => f.goto = f.way = null); if (m.over) { after(2.4, finish); return true; }
  after(1.1, () => { F.forEach(f => { if (!f.down) { f.base = full(POSE.stand); f.play([{ p: full(POSE.stand), d: .4 }]); } }); });
  after(1.7, () => { const w = l.winner, call = () => { say(w ? 'Hong-seung' : 'Chung-seung', `Round to ${NAME[w]}`, w ? 'r' : 'b'); refDo(POSE.refChest, .3, !!w === refSide() ? POSE.refWinL : POSE.refWinR, 1.5); sound.cheer(1); }; if (l.how == 'judges') { say('Woo-se-girok', 'The judges decide'); after(1.5, call); } else call(); }); after(l.how == 'judges' ? 5 : 3.5, rest); return true;
}
function restUI() { $('skip').disabled = false; $('skip').textContent = net.on ? 'Ready' : 'Next round'; $('restInfo').innerHTML = table(); show('rest'); }
function rest() { // to the corner: sit down, head guard off, water, advice
  G.phase = 'rest'; remote.rdy = [0, 0]; G.t = RULES.restSecs; relaxed(true); F.forEach(f => { f.down = false; f.stun = 0; }); scene1('rest'); restUI(); F.forEach((f, i) => walk(f, toChair(i), spot(i, 3.4, BESIDE)));
  when(there, () => { dress('bow'); F.forEach((f, i) => { f.face = spot(i, 3.4, BESIDE); const drink = () => f.play([{ p: full(CORNER.holdW), d: .5, hold: .5 }, { p: full(CORNER.drink), d: .5, hold: rnd(1.2, 1.9) }, { p: full(CORNER.holdW), d: .5, hold: rnd(1.6, 3) }], drink); f.goto = null; f.play([{ p: full(CORNER.rise), d: .45, move: spot(i, .10, BESIDE) }, { p: full(CORNER.sit), d: .45, move: REST[i], hold: .4 }], drink); }); }, 13);
}
function finish() {
  const w = G.match.winner; dress('bow'); place(); ref.reset(1, 0, -Math.PI / 2); blue.head = red.head = -Math.PI / 2; blue.pos.set(0, 0, -.85); red.pos.set(0, 0, .85); F.forEach(f => f.plant()); G.phase = 'podium'; G.noFace = true; relaxed(false); G.skip = null; scene1('seat', null);
  F.forEach((f, i) => f.play([{ p: full(POSE.stand), d: .01, hold: .3 }, { p: full(POSE.bow), d: .5, hold: .3 }, { p: full(POSE.stand), d: .4, hold: .3 }, { p: full(i == w ? POSE.win : POSE.lose), d: .45, hold: 1e6 }]));
  refDo(null, 0); after(1.4, () => refDo(POSE.refChest, .4)); after(1.7, () => { say(w ? 'Hong-seung' : 'Chung-seung', `${title(w)} wins`, w ? 'r' : 'b'); refDo(w ? POSE.refWinL : POSE.refWinR, 1e6); sound.cheer(2); });
  after(4.4, () => { tellFoe('end', w); ended(w); });
}
const ended = w => { $('endTitle').textContent = w == (net.on ? net.side : 0) ? 'You win!' : `${NAME[w]} wins: ${title(w)}`; $('endInfo').innerHTML = table(); show('end'); if (w == (net.on ? net.side : 0)) confetti(); if (T.bout) cups.ended(w); else $('home').textContent = 'Main menu'; };
const table = () => { const m = G.match; return `<table><thead><tr><th>Round</th><th class="b">Blue</th><th class="r">Red</th><th>Winner</th></tr></thead><tbody>${m.history.map(h => `<tr><td>${h.round}</td><td>${h.score[0]}</td><td>${h.score[1]}</td><td>${NAME[h.winner]}, ${HOW[h.how]}</td></tr>`).join('')}</tbody></table>`; };

/* ---------- contact ---------- */
// what a spoiled attack costs. turn: a turning kick that meets a push kick falls this often, a dolgae every third time. A push that meets a cancel: `fall` it falls, `legs` the legs catch on each other, otherwise both are back where they were
const SPOIL = { turn: .6, dolgae: 3, fall: .06, legs: .2 };
// the coach wants about one round in six to end through penalties, not more: who already has some in this round stays on the feet more often
const STEADY = [1, .9, .55, .2, .02], falls = s => rnd() < STEADY[Math.min(4, G.match.gj[s])];
function resolve(att, def) {
  const m = att.move, mv = m.mv, M = G.match; m.done = 1; const f = att.fwd, target = mv.zone == 'head' ? def.a.headPoint() : def.a.trunkPoint(.35), rel = target.clone().sub(att.pos).setY(0), d = rel.dot(f), lat = Math.abs(rel.dot(V3(f.z, 0, -f.x)));
  const [lo, , hi] = mv.reach.map(x => x * att.a.R), best = m.best, ok = d > lo - (mv.push || m.close ? .42 : .12) && d < hi && lat < (mv.side ? .5 : .34); sound.whoosh(att.side); if (G.mode == 'fight' && m.id != 'cancel' && rnd() < (ok ? .85 : .3)) sound.shout(0, ok ? 1 : .6);
  if (G.mode != 'fight' || m.id == 'cancel' || G.phase != 'fight') return; const s = att.side, o = def.side;
  M.attempts[s]++; G.idle = 0; G.warned = false; if (m.id == 'bakkeso' && !def.down && d < hi + .1 && lat < .6 && rnd() < HOOK.odds) m.hook = 1;
  const c = def.move; if (mv.push && c?.id == 'shovel' && c.fit !== false && c.t > SCOOP.under[0] && c.t < SCOOP.under[1]) { att.vel.addScaledVector(f, .5); return pop(o, 'Under the push', c.done ? '' : 'The body is open'); } // he sinks and leans away: the straight leg goes past
  // cancel: a push kick sent upward meets the kick on its way and spoils it (spinning kicks go through)
  if (G.phase == 'fight' && mv.k && !mv.turn && d < hi + .3 && c?.id == 'cancel' && c.t > c.mv.from && c.t < c.mv.to + .1) { c.used = 1; att.spr.vz -= 190; sound.hit(.7, true); def.lifts.pop(); M.touch(o); const r = rnd();
    if (mv.push && r < SPOIL.legs) return tangle(s); pop(o, 'Cancel!', mv.push ? 'Push spoiled' : 'Kick spoiled'); if (mv.push && (r > SPOIL.legs + SPOIL.fall || !falls(s))) return att.hopBack(def, clamp(m.gap0, 1.5, 2.4) * att.a.R);
    att.vel.addScaledVector(f, mv.push ? -2.6 : -1.9); if (mv.push || rnd() < (c.t < .24 ? .1 : .05) + .12 * att.tired && falls(s)) { att.fallDown(f.clone().multiplyScalar(-1), () => att.getUp()); foul(s, 'fall'); } else { att.interrupt(); att.stun = .6; } return; }
  if (ok && mv.turn && mv.k == 'B' && c?.mv.k == 'B' && !c.mv.turn && legOf(att, mv) != legOf(def, c.mv)) return; // the open stance: the turn goes past
  if (!ok || def.down) { if (mv.turn && att.wind < 18 && rnd() < .1 && falls(s)) { att.fallDown(f.clone().multiplyScalar(-.3), () => att.getUp()); foul(s, 'fall'); } return; }
  const side = V3(f.z, 0, -f.x).multiplyScalar(-mv.side * att.a.sgn), z = mv.zone; m.contact = () => m.low ? def.a.p.pelvis.clone().multiply(V3(1, .62, 1)).addScaledVector(side, .08) : (z == 'head' ? def.a.headPoint() : def.a.trunkPoint(.35)).addScaledVector(side, mv.behind ? .03 : z == 'head' ? .10 : .13).addScaledVector(f, mv.behind ? .12 : z == 'head' ? (mv.side ? 0 : -.09) : mv.side ? -.05 : -.15).add(V3(0, m.id == 'naeryo' ? .08 : 0, 0));
  m.seen = { side, d, q: m.close && mv.k ? .6 : m.sure == 2 ? .75 : 1 - clamp(Math.abs(d - best) / (d > best ? hi - best : Math.max(.3, best - lo + .12))) };
}
// how far the kicking foot (or the fist) really is from the spot it aims at, in the picture on the screen
function gapNow(att) { const m = att.move, p = att.a.p, k = (m.mv.k == 'F' || !m.mv.k && false) === att.a.sgn > 0 ? 'L' : 'R', c = m.contact(); if (!m.mv.k) return att.a.p['hand' + k].distanceTo(c); const a = p['foot' + k], b = p['toe' + k], ab = b.clone().sub(a), t = clamp(c.clone().sub(a).dot(ab) / ab.lengthSq()); return a.clone().addScaledVector(ab, t).distanceTo(c); }
// the eye decides, there is no luck in it: the foot arrives on an open body or head, or it does not count
function judge(att, def) {
  const m = att.move, mv = m.mv, M = G.match, { side, q } = m.seen, s = att.side, o = def.side, f = att.fwd, z = mv.zone; m.seen = null; if (G.phase != 'fight') return; const gap = gapNow(att); if (gap > (mv.k ? .17 : .42) || !mv.k && q < .15) return;
  if (mv.turn && def.move?.mv.push && !def.move.low && (!def.move.done || def.move.seen)) { pop(o, 'Stopped', 'Push against the turn'); return; } // the straight leg is there first
  if (m.low) { sound.hit(.5); if (G.now - (att.lowAt ?? -99) < 40 || !falls(s)) return pop(s, 'Too low', 'No points'); att.lowAt = G.now; att.wind = Math.max(att.wind, 50); att.gasp = false; return foul(s, 'low'); } // a penalty, a moment to breathe, and no second one straight away
  if (mv.push && def.move?.mv.turn && def.move.t < def.move.anim.dur * .8) { sound.hit(.8, true); M.touch(s); def.booted = G.now; pop(s, 'Push!', 'Stopped the turn'); if ((/^dolgae/.test(def.move.id) ? ++M.spun[o] % SPOIL.dolgae == 0 : rnd() < SPOIL.turn) && falls(o)) { def.fallDown(f, () => def.getUp()); foul(o, 'fall'); } else def.hopBack(att, clamp(def.move.gap0 ?? 1.7, 1.6, 2.2) * def.a.R); return; }
  const pow = mv.pow * (.62 + .45 * q) * lerp(1, .74, att.tired) * att.w.power ** .35, heft = att.w.power / def.w.m ** .5, clash = !!(mv.push && def.move?.mv.push && !m.low), guarded = clash || !m.paid && (m.fit === false || def.covers(z)), weak = !!mv.k && q < .25 && !m.paid, away = !!(z == 'trunk' && !mv.push && def.move?.counter && def.move.t > .05 && def.move.t < def.move.mv.impact), hard = pow * heft * (guarded ? .35 : 1), kick = mv.push ? 2.5 : mv.turn ? 2 : 1.1;
  if (!away) def.vel.addScaledVector(f, kick * (guarded ? .6 : 1) * pow * heft); if (!mv.push && !away) def.vel.addScaledVector(side, -.4 * pow);
  if (mv.k) { def.booted = G.now; if (mv.push && inside(def.pos.x, def.pos.z) < .8) def.stun = Math.max(def.stun, .3); }
  const sgn = V3(def.fwd.z, 0, -def.fwd.x).dot(side) > 0 ? -1 : 1;
  if (z == 'head') { def.spr.vx += sgn * 210 * hard; def.spr.vz -= 170 * hard; def.spr.vr += -sgn * 330 * hard; } else { def.spr.vx += sgn * 130 * hard * mv.side; def.spr.vz += (mv.side ? 120 : 260) * hard; }
  const onOneLeg = def.move && def.move.mv.k && def.move.t < def.move.anim.dur * .8;
  // pushed off balance without a valid point: falling is a penalty for the one who falls
  const slip = () => { if (onOneLeg && mv.push && rnd() < .07 && falls(o)) { def.fallDown(f, () => def.getUp()); foul(o, 'fall'); } };
  if (mv.push) { att.opens = G.now + 1.3; } // the push opens the fight: the arms are busy, the head is open unless it is being covered
  // the power the protector reads: the kick, the athlete's weight, how clean it arrived, and above all how much breath is left. Under 20 it does not count
  const power = 52 * mv.pow * att.w.m ** .5 * (.35 + .65 * Math.sqrt(att.wind / 100)) * (.75 + .25 * q) * (m.light ? TIRED.light : 1) * rnd(.95, 1.05), force = ok => Math.round(ok ? Math.max(20, power) : Math.max(4, Math.min(18, power * .4)));
  if (guarded || away) { if (m.id == 'naeryo' && att.dropOn === def.scoop && def.scoop > 0) def.stun = Math.max(def.stun, .75); /* still bent down from his shovel, he cannot get away from the second one */ sound.hit(.35, true); M.touch(s); if (mv.k) reading(s, z, -force(0)); pop(o, clash ? 'Both pushed' : away ? 'Turned away' : z == 'head' ? 'Head blocked' : 'Body blocked', ''); slip(); return; }
  // a punch rarely counts: a step or two in, then straight and strong; never from chest to chest, and not one of a flurry
  const flurry = !mv.k && G.now - (att.punched ?? -9) < 2.5; if (!mv.k) att.punched = G.now;
  if (!mv.k && (M.punch[s] >= RULES.punches || flurry || q < (m.sure ? .2 : .5) || att.tired > .5 || !m.sure && (m.gap0 < 1.05 || !m.run))) { sound.hit(.4); M.touch(s); pop(s, 'Touch', M.punch[s] >= RULES.punches ? 'Four punches a round count' : 'Not a clear punch'); return; } if (!mv.k) M.punch[s]++;
  if (weak || m.light) { sound.hit(.4); M.touch(s); reading(s, z, -force(0)); pop(s, 'Touch', m.light ? 'Out of breath: no power' : 'Not enough power'); return; } // only the edge of the foot, or no breath left behind it
  sound.hit(Math.min(1, .55 + pow * .4), false, z == 'head'); sound.beep(); sound.cheer(z == 'head' || mv.turn ? 1 : 0); if (z == 'head' || mv.turn) { G.slow = .42; G.shake = .5; }
  def.stun = z == 'head' ? .4 : .2; if (def.move) def.interrupt(); def.cover = { z, t: .8 }; if (!mv.push) { def.bare = -9; def.safe = G.now + 8; } else def.safe = Math.max(def.safe, G.now + 1.2); // the arms go up to where it hurt, and the defence closes
  m.won = 1; M.point(s, mv.pts, mv.turn); reading(s, mv.k ? z : 'punch', force(1)); pop(s, '+' + mv.pts, mv.name); hud();
  if (checkEnd()) return;
  const kd = z == 'head' ? (KNOCK[m.id] || 0) * q * heft : 0;
  if (rnd() < kd) knockDown(def, f);
}
// the only kicks that can end in a count by the referee: hoechuk, dolgae to the head and the double kick
const KNOCK = { huryeo: .12, dolgaeHead: .12, double: .08 };
function knockDown(def, dir) { // Art. 17-18: the count always reaches eight
  const o = def.side; G.phase = 'count'; G.kd[o]++; const ko = rnd() < .06 + .22 * (G.kd[o] - 1); refDo(POSE.refEar, .16, POSE.refStop, .8); G.refFace = o; sound.voice('stop'); say('Kal-yeo', 'Knock-down');
  def.fallDown(dir, () => { def.pose = { ...def.pose }; def.play([{ p: full(POSE.lie), d: .1, hold: 1e6 }]); });
  const num = ['Hana', 'Dul', 'Set', 'Net', 'Daseot', 'Yeoseot', 'Ilgop', 'Yeodeol', 'Ahop', 'Yeol']; num.slice(0, ko ? 10 : 8).forEach((w, i) => after(1.1 + i * .85, () => { say(w, String(i + 1), 'count'); refDo({ ...POSE.refCount, pt: 10 * Math.min(5, i + 1) + Math.max(0, i - 4) }, .85); sound.tick(); }));
  if (!ko) { after(2.6, () => def.getUp()); after(1.1 + 8 * .85, () => { G.refFace = null; def.stun = 0; if (G.debt != null) { const s = G.debt; G.debt = null; foul(s, 'fall', true); } else { toMarks(); goOn(); } }); } else after(1.1 + 10 * .85, () => { G.match.rsc(1 - o); checkEnd(); });
}

// Holding on while the other one backs away: the two only come apart, without a word, and the fight goes on. Whoever does it again and again gets a penalty, from the RULES.holds-th time, and there is only one of these in a whole match
function hangsOn(f) { const M = G.match; f.cling = -1; G.grip = -3; if (!M.clung && ++M.held[f.side] >= RULES.holds) { M.clung = true; return foul(f.side, 'cling'); } for (const x of F) if (!x.busy && inside(x.pos.x, x.pos.z) > .9) x.vel.copy(x.fwd).multiplyScalar(-1.7); }
/* ---------- clinch: chest to chest until one of them kicks out, pushes off, or the referee parts them ---------- */
function clinch() { G.clinches = (G.clinches || 0) + 1; G.clinch = { t: 0, max: rnd(.9, 1.7), ph: rnd(6), pull: 0 }; F.forEach(f => { f.tell = null; f.cover = null; f.play([{ p: full({ ...POSE.clinch, clx: 9 * f.a.sgn, plx: 3 * f.a.sgn }), d: .17, hold: 1e6 }]); }); }
function unclinch(push = 0, kicker = null) {
  G.clinch = null; G.grip = -rnd(2.5, 5); for (const f of F) { if (f.down || f.stun > 0) continue; if (f === kicker) { f.script = null; f.fromPose(); f.fromGrip = 1; G.part = G.now + 1.1; } else f.play([{ p: { ...STANCE }, d: .2 }]); if (push && inside(f.pos.x, f.pos.z) > .9) f.vel.copy(f.fwd).multiplyScalar(-push); }
}
function holdClinch(dt) {
  const c = G.clinch, d = red.pos.clone().sub(blue.pos).setY(0), l = d.length() || .01, near = !blue.busy && !red.busy && l < .74; if (!c) { G.grip = near ? (G.grip || 0) + dt : Math.min(0, (G.grip || 0) + dt); if (G.grip > .1) clinch(); return; }
  if (!F.every(f => f.script)) return unclinch(); c.t += dt; d.multiplyScalar(1 / l); const e = (.45 - l) * Math.min(1, dt * 9) / 2, push = f => c.t > .25 ? clamp(f.raw) * f.w.m ** .5 : 0, w = (Math.sin(c.t * 3.1 + c.ph) * .16 + (push(blue) - push(red)) * .5) * dt; blue.pos.addScaledVector(d, w - e); red.pos.addScaledVector(d, w + e);
  for (const f of F) if (f === red ? !net.on : G.auto) { const h = (c.ai ??= {})[f.side] ??= inside(F[1 - f.side].pos.x, F[1 - f.side].pos.z) > .9 && rnd() < [.3, .16, .06][level()] ? 1 : rnd() < .4 ? -1 : 0; f.raw = c.t > .3 ? h : 0; }
  for (const f of F) if (f.raw < -.5 && F[1 - f.side].raw > .3 && c.t > .2) { const o = F[1 - f.side]; if ((o.cling += dt) > RULES.cling) { unclinch(1.7); hangsOn(o); } return; } // one lets go, the other hangs on
  for (const f of F) {
    const cpu = f === red ? !net.on : G.auto; if (cpu ? c.t > .35 && f.wind > 20 && rnd() < dt * .4 : f.next) { const id = cpu ? pick(f, F[1 - f.side], .5) : f.next.id; unclinch(.5, f); if (cpu) fire(f, F[1 - f.side], id); return; }
    if (f.raw < -.6 && c.t > .3 && (c.pull += dt) > .12) return unclinch(1.5);
  }
  if (c.t < c.max) return; if (rnd() < .5) return unclinch(1.7); unclinch(.6); stop('Break', .55, () => { refDo(POSE.refCall2, .8); toMarks(); after(.6, goOn); });
}

// a kick from chest to chest: the other one still holds on while the leg comes up. For the scorpion the two stay together until the foot has come round from behind
function grabNeck(me, foe, neck) { G.grip = -3; if (neck) me.vel.set(0, 0, 0); if (foe.move || foe.down) return; foe.vel.set(0, 0, 0); foe.tell = null; foe.play([{ p: full(neck ? POSE.held : POSE.clinch), d: .16, hold: neck ? .32 : .2 }, { p: { ...STANCE }, d: .28 }]); }
function holdNeck(me, foe, dt) { if (me.move.t > me.move.mv.impact + .05 || foe.down) return; const d = foe.pos.clone().sub(me.pos).setY(0), l = d.length() || .01, e = (.45 - l) * Math.min(1, dt * 12) / 2; d.multiplyScalar(1 / l); me.pos.addScaledVector(d, -e); foe.pos.addScaledVector(d, e); }

/* ---------- legs caught on each other: the push lies on top of the cancel. The one above can throw naeryo from there, a second later the one below a dollyo; then they part ---------- */
const LEGS = { above: .25, below: 1, end: 1.5, gap: 1.17, open: .3 }; // seconds, the distance between the two, and how often such a kick finds the way open
function tangle(top) {
  G.tangle = { t: 0, top, plan: [], ph: rnd(6) }; F.forEach((f, i) => { f.tell = f.cover = f.next = null; f.more = []; f.vel.set(0, 0, 0); f.play([{ p: full(i == top ? POSE.over : POSE.under), d: .16, hold: 1e6 }]); f.moved = G.now; }); pop(top, 'Leg on top', left(F[top]) && openTo(...F) ? 'Naeryo or Punch!' : 'Naeryo!'); pop(1 - top, 'Leg below', 'Then Dollyo!');
}
const legsFor = f => { const c = G.tangle; return !c || G.phase != 'fight' ? 0 : f.side == c.top ? c.t > LEGS.above && 16 | (left(f) && openTo(...F) ? 512 : 0) : c.t > LEGS.below && 32; }, left = f => (G.match?.punch?.[f.side] ?? 0) < RULES.punches; // the light on the button
function holdLegs(dt) {
  const c = G.tangle; if (!c) return; if (G.phase != 'fight' || !F.every(f => f.script && !f.down)) { G.tangle = null; F.forEach(f => { if (f.script && !f.down) f.play([{ p: { ...STANCE }, d: .25 }]); }); return; }
  c.t += dt; const a = F[c.top], b = F[1 - c.top], d = b.pos.clone().sub(a.pos).setY(0), l = d.length() || .01, e = (LEGS.gap * (a.a.R + b.a.R) / 2 - l) * Math.min(1, dt * 10) / 2, w = Math.sin(c.t * 5 + c.ph) * .1 * dt; d.multiplyScalar(1 / l); a.pos.addScaledVector(d, w - e); b.pos.addScaledVector(d, w + e);
  for (const f of F) { // small hops on the standing leg; the two raised legs lie across each other
    const up = f === a, P = f.script.steps[0].p, Q = up ? POSE.over : POSE.under, h = Math.max(0, Math.sin(c.t * 15 + (up ? 0 : 1.9))), v = up ? d : d.clone().negate(), o = up ? b : a; f.moved = G.now;
    P.By = h * .03; P.Bheel = Q.Bheel + h * 14; P.py = Q.py + h * .018; P.clz = Q.clz + Math.sin(c.t * 6.3 + (up ? 1 : 3)) * 4; P.AFy = Q.AFy + h * .05; P.ABy = Q.ABy + h * .07;
    f.a.aimAt = o.pos.clone().addScaledVector(v, up ? -.22 : -.30).addScaledVector(V3(v.z, 0, -v.x), f.a.sgn * (up ? -.10 : -.05)).setY((up ? .90 : .66) * (a.a.S + b.a.S) / 2 + Math.sin(c.t * 7 + c.ph) * .015);
  }
  for (const f of [a, b]) {
    const lit = legsFor(f), cpu = f === red ? !net.on : G.auto, n = f.next; if (cpu) c.plan[f.side] ??= rnd() < [.45, .65, .85][level()] ? (f === a ? rnd(.4, .95) : LEGS.below + rnd(.08, .4)) : 9;
    const id = cpu ? c.t > c.plan[f.side] && (f === a ? left(f) && openTo(a, b) && rnd() < .5 ? 'jireugi' : 'naeryo' : rnd() < .5 ? 'dollyoHead' : 'dollyoF') : n && (f === a ? n.id == 'naeryo' || n.id == 'jireugi' : AIR[n.id] !== undefined) && n.id; if (!id) continue; if (!lit) { if (n) n.t = Math.max(n.t, .1); continue; } // pressed a little early: it waits for the light
    const o = f === a ? b : a, at = f.a.aimAt.clone(); G.tangle = null; o.play([{ p: { ...STANCE }, d: .3 }]); f.kn = n?.kn || 0; f.next = null; f.more = []; f.combo = f.seq = 1; f.led = false; f.wasBusy = 1; if (id == 'jireugi') { const fit = openTo(a, b); if (!fit) o.cover = { z: 'trunk', t: closePunch.impact + .2 }; f.raised('jireugi', closePunch, o, null, { sure: fit ? 2 : 0, fit, gap0: LEGS.gap }); return; } f.raised(f === a ? 'naeryo' : 'air', f === a ? highNaeryo : airKick('F', AIR[id], 1), o, () => at, { close: 1, loose: f === a && openTo(a, b) ? LEGS.open * .6 : LEGS.open }); reactCover(f, o); return;
  }
  if (c.t > LEGS.end) { G.tangle = null; F.forEach(f => f.hopBack(F[1 - f.side], 1.35 * f.a.R)); }
}

/* ---------- double kick: after a bakkeso, whether it landed or not, the leg sometimes stays on the opponent's shoulder. Then he jumps off the other leg and kicks with it ---------- */
// The button does nothing before the leg hangs there. The coach's numbers of 2 January 2027: after a bakkeso that scored it lands 3 times in 10, after one that did not 7 in 10, whatever the opponent does with the arms.
// In every case the one who kicks falls afterwards, and that is a penalty
const HOOK = { odds: .15, from: .12, end: 1.35, gap: .78, again: .3, first: .7, fall: .14 };
function shoulder(me) { // the leg is caught
  const o = F[1 - me.side]; G.clinch = null; G.part = 0; G.hook = { t: 0, side: me.side, ph: rnd(6), won: !!me.move?.won, plan: null }; me.move = null; F.forEach(f => { f.tell = f.cover = f.next = null; f.more = []; f.vel.set(0, 0, 0); f.stun = 0; f.moved = G.now; });
  me.play([{ p: full(POSE.hook), d: .15, hold: 1e6 }]); o.play([{ p: full(POSE.hooked), d: .18, hold: 1e6 }]); pop(me.side, 'Leg on the shoulder', 'Double kick!');
}
const hookFor = f => G.phase == 'fight' && G.hook?.side === f.side && G.hook.t > HOOK.from - .1 && 64;
function holdHook(dt) {
  const c = G.hook; if (!c) return; const a = F[c.side], b = F[1 - c.side]; if (G.phase != 'fight' || !a.script || !b.script || a.down || b.down) { G.hook = null; F.forEach(f => { if (f.script && !f.down) f.play([{ p: { ...STANCE }, d: .3 }]); }); return; }
  c.t += dt; const d = b.pos.clone().sub(a.pos).setY(0), l = d.length() || .01, e = (HOOK.gap * (a.a.R + b.a.R) / 2 - l) * Math.min(1, dt * 9) / 2, h = Math.max(0, Math.sin(c.t * 13 + c.ph)), P = a.script.steps[0].p; d.multiplyScalar(1 / l); a.pos.addScaledVector(d, -e); b.pos.addScaledVector(d, e); F.forEach(f => f.moved = G.now);
  P.Fy = h * .03; P.Fheel = POSE.hook.Fheel + h * 14; P.py = POSE.hook.py + h * .018; P.clz = POSE.hook.clz + Math.sin(c.t * 6) * 4; // small hops on the standing leg
  const at = () => b.a.p.neck.clone().addScaledVector(V3(d.z, 0, -d.x), -a.a.sgn * .17 * b.a.S).addScaledVector(d, .13).add(V3(0, .08, 0)); a.a.aimAt = at();
  const cpu = a === red ? !net.on : G.auto; if (cpu) c.plan ??= rnd() < [.4, .65, .85][level()] * (c.won ? .4 : 1) ? rnd(.3, .8) : 9; const go = c.t > HOOK.from && (a.next?.id == 'double' || cpu && c.t > c.plan);
  if (go) { const kn = a.next?.kn || 0; G.hook = null; a.kn = kn; a.next = null; a.more = []; a.combo = a.seq = a.most = 1; a.led = false; a.wasBusy = 1; b.play([{ p: full(POSE.hooked), d: .1, hold: .25 }, { p: { ...STANCE }, d: .3 }]); const lands = rnd() < (c.won ? HOOK.again : HOOK.first); b.guard = 0; b.cover = lands ? null : { z: 'head', t: doubleKick.impact + .3 }; a.raised('double', doubleKick, b, at, { close: 1, paid: lands, fit: lands }); return; }
  if (c.t > HOOK.end) { G.hook = null; a.a.aimAt = null; F.forEach(f => f.hopBack(F[1 - f.side], 1.35 * f.a.R)); }
}

// after the double kick nobody stays on the feet: a fall, and the penalty for it. While the referee counts for the other one it waits until he has finished
function tumble(a) { a.fallDown(a.fwd.multiplyScalar(-1), () => a.getUp()); if (G.phase == 'fight') foul(a.side, 'fall'); else if (G.phase == 'count') G.debt = a.side; }

/* ---------- computer opponent ---------- */
const LV = [{ think: [1.6, 3.2], see: .30, dodge: .30, block: .3, zone: .62, counter: .06, cancel: .10, acc: .45, rush: .45, combo: .10, trade: .10, cover: .55, spin: .12, stop: .12 }, { think: [1.5, 3.1], see: .15, dodge: .36, block: .42, zone: .8, counter: .10, cancel: .2, acc: .75, rush: .52, combo: .20, trade: .16, cover: .78, spin: .3, stop: .32 }, { think: [1.35, 2.8], see: .10, dodge: .38, block: .44, zone: .9, counter: .2, cancel: .42, acc: 1, rush: .6, combo: .30, trade: .24, cover: .9, spin: .55, stop: .6 }];
function think(me, foe, dt) {
  const ai = me.ai ??= { t: 0, plan: 'range', seen: null, react: 0, side: 1, gT: 0 }, L = LV[level()], d = me.pos.distanceTo(foe.pos) / me.a.R, W = me.wish; ai.t -= dt; ai.gT -= dt; if (me.move && me.canChain() && !ai.ch) { ai.ch = 1; if (rnd() < L.combo * (me.wind > 40 ? 1 : .2) && d < 1.7) { me.chain(me.move.mv.k == 'F' && foe.gz != 'head' && rnd() < (me.move.mv.push ? .9 : .6), foe); reactCover(me, foe); ai.ch = 0; } return; } if (!me.move) ai.ch = 0;
  if (me.tell) { if (me.busy) me.tell = null; else { me.wish = { f: 0, s: 0 }; if ((me.tell.t -= dt) <= 0) { if (me.tell.id) fire(me, foe, me.tell.id); else me.tell = null; } return; } }
  if (!me.busy && ai.plan == 'range' && d < 2.4 && !foe.move && rnd() < dt * .75) { if (rnd() < .4) me.tell = { id: null, t: .16 }; else { me.play([{ p: full(POSE.probe), d: .13, hold: rnd(.12) }, { p: { ...STANCE }, d: .15 }]); me.script.probe = 1; } return; } // feint, or lift the front foot to measure
  if (!me.busy && ai.plan != 'attack' && d > 1.7 && !foe.move && rnd() < dt * .14) { me.switchLegs(); return; }
  if (me.busy) { me.guard = 0; return; } if (me.wasBusy) { me.wasBusy = 0; if (d < 1.55 && (G.grip || 0) >= 0 && rnd() < [.12, .2, .24][level()]) { ai.plan = 'jam'; ai.t = 1; } else if (rnd() < .6) { ai.plan = 'back'; ai.t = rnd(.4, .9); } else { ai.plan = 'range'; ai.t = rnd(.3, .8); } }
  if (dropFor(me, foe) && d < 1.5 && me.wind > 18 && !(foe.move?.id == 'shovel' && !foe.move.done)) { if (ai.scoop !== foe.scoop) { ai.scoop = foe.scoop; ai.drop = rnd() < (foe.scoops > 1 ? [.55, .75, .9] : [.2, .4, .6])[level()] * enough(me, foe); } if (ai.drop) return fire(me, foe, 'naeryo'); } // the answer to a shovel: naeryo, and once more
  if (foe.move && foe.move !== ai.seen) { ai.seen = foe.move; ai.react = L.see * rnd(.8, 1.3); ai.choice = rnd(); }
  if (foe.move && ai.react > 0) { ai.react -= dt; if (ai.react <= 0 && foe.move.t < foe.move.mv.impact + .05 && d < 2.3) { const c = ai.choice, fm = foe.move.mv; if (fm.push && openTo(me, foe) && mayScoop(me) && me.wind > 25 && rnd() < [.1, .18, .26][level()] * (isLate() ? 2 : .4)) return fire(me, foe, 'shovel'); if (fm.k && !fm.turn && c < L.cancel * (fm.push ? 1 : .3) && me.wind > 15) return fire(me, foe, 'cancel'); if (fm.turn && !me.gasp && me.wind > 12 && rnd() < L.stop * (G.now - foe.fell < 14 ? .15 : 1)) return fire(me, foe, 'cut'); if (foe.move.id == 'dollyo' && !openTo(me, foe) && !me.gasp && rnd() < L.spin * enough(me, foe)) return fire(me, foe, rnd() < .7 ? 'dwichagi' : 'huryeo'); if (c < L.counter * .5) return fire(me, foe, 'cut'); if (c < L.counter * .5 + L.dodge && me.av < 1) { ai.plan = 'back'; ai.t = .45; me.dash = .22; } else if (c < L.counter * .5 + L.dodge + L.block) { ai.gT = .42; me.gz = rnd() < L.zone ? fm.zone : fm.zone == 'head' ? 'trunk' : 'head'; } } }
  if (foe.move && foe.move.done && foe.move !== ai.trade && foe.move.t > foe.move.mv.impact + .10) { ai.trade = foe.move; if (d < 1.7 && me.wind > 25 && rnd() < L.trade * (foe.move.mv.turn ? 1.2 : 1)) return fire(me, foe, d < 1.1 ? (rnd() < .5 ? 'naeryo' : 'dollyoF') : rnd() < .6 ? 'dollyoF' : pick(me, foe, d)); } // answer at once: both sides trade
  // hit the moment the other side lands
  if (foe.move && foe.move.done && foe.move.t > foe.move.anim.dur * .62 && d < 1.7 && rnd() < L.counter * dt * 7 * (G.match.score[me.side] - G.match.score[foe.side] > 4 ? .3 : 1)) return fire(me, foe, pick(me, foe, d));
  if (ai.t <= 0) { ai.t = rnd(...L.think); const b = G.match, need = b ? b.score[1 - me.side] - b.score[me.side] : 0, ease = need < 0 ? 1 / (1 - need * .35) : 1, r = rnd(); ai.side = rnd() < .5 ? -1 : 1; ai.plan = r < .52 * L.rush * ease + (need > 0 ? .15 : 0) + (G.idle > 1.6 ? .5 : 0) ? 'attack' : r < .8 ? 'range' : r < .92 ? 'circle' : 'back'; }
  if (me.av > 1.4 && ai.plan == 'back') ai.plan = 'circle'; if (me.gasp && ai.plan == 'attack' && (level() || rnd() < .97)) ai.plan = 'circle'; if (me.wind < 30 && ai.plan == 'attack' && rnd() < .7) ai.plan = 'range';
  const room = inside(me.pos.x, me.pos.z), want = ai.plan == 'jam' ? .45 : ai.plan == 'attack' ? 1.35 : ai.plan == 'back' ? 2.4 : 1.88 + .14 * Math.sin(G.now * 1.7 + me.side * 2); W.f = clamp((d - want) * 2.4, -1, 1); W.s = ai.plan == 'circle' ? ai.side * .8 : 0; if (Math.abs(W.f) < .22 || W.f < 0 && me.av > 1.7) W.f = 0;
  if (room < 1) { const c = me.pos.clone().negate().normalize(), f = me.fwd, r = V3(f.z, 0, -f.x); W.s = clamp(c.dot(r) * 2, -1, 1) || ai.side; if (W.f < 0 && f.dot(c) > .2) W.f = room < .6 ? .5 : 0; }
  if (inside(foe.pos.x, foe.pos.z) < .9 && d < 1.3) { if (W.f > 0 && d < .95) W.f = 0; if (ai.plan == 'jam') ai.plan = 'range'; if (level() && me.cool <= 0 && me.wind > 20 && rnd() < dt * 1.2) return fire(me, foe, 'cut'); }
  me.guard = ai.gT > 0 ? me.guard + dt : 0; me.raw = W.f;
  if (ai.plan == 'attack' && me.cool <= 0 && d < (rnd() < L.acc ? 1.66 : 2.1)) { const open = foe.guard > .15 && foe.gz != 'mid' ? foe.gz == 'head' ? 'dollyoF' : 'dollyoHead' : G.now - foe.moved > 1.1 ? 'dollyoHead' : null, id = d > 1.42 ? rnd() < .85 ? 'cut' : pick(me, foe, d) : left(me) && openTo(me, foe) && stillFor(foe) && d < 1.3 && d > FIST.from && rnd() < [.06, .12, .18][level()] ? 'jireugi' : isLate() && openTo(me, foe) && mayScoop(me) && d < 1.35 && rnd() < [.12, .18, .24][level()] ? 'shovel' : open && rnd() < L.acc ? open : pick(me, foe, d); ai.t = rnd(...L.think) * (1 + me.tired); ai.plan = 'range'; if (id == 'cut' || id == 'dollyo') me.tell = { id, t: [.34, .26, .2][level()] }; else fire(me, foe, id); }
}
// no fantastic scores: the further ahead somebody is, the better the other one defends
const enough = (me, foe) => { const S = G.match.score, n = S[me.side], d = n - S[foe.side]; return (d > 9 ? .15 : d > 5 ? .45 : 1) * (n > 11 ? .4 : 1); };
// How the two stand decides whether a kick can count (the coach's own table; nothing of it is shown to the player, every button stays open). 1: only in the open stance, 0: only in the close one. Naeryo counts mostly in the close stance (`NAERYO`).
// Bakkeso counts only from chest to chest, and from there ap hurigi becomes the scorpion, whatever the stance
const ONLY = { shovel: 1, jireugi: 1, aphuryeo: 1, bakkeso: 1, huryeo: 0, dwichagi: 0, dolgae: 0, dolgaeHead: 0 }, NAERYO = [1.5, .35], FITS = 1.5, NEXT = .8, STUCK = /bakkeso|scorpion/;
const stuck = (me, foe) => !!me.fromGrip || me.pos.distanceTo(foe.pos) / me.a.R < NEXT, fits = (me, foe, id) => ONLY[id] === undefined || !!ONLY[id] === openTo(me, foe) && (id != 'bakkeso' || stuck(me, foe));
const NEAR = [['bakkeso', .40], ['aphuryeo', .18], ['dollyoF', .2], ['naeryo', .22], ['dollyo', .14], ['dollyoHead', .06]], MID = [['dollyoF', .23], ['dollyo', .16], ['cut', .27], ['dollyoHead', .09], ['aphuryeo', .06], ['naeryo', .09], ['dwichagi', .02], ['huryeo', .01], ['dolgae', .04], ['dolgaeHead', .02]];
function pick(me, foe, d) { // the computer knows the table too, better at each level
  const open = openTo(me, foe), L = (d < .95 ? NEAR : MID).map(([k, w]) => [k, k == 'naeryo' ? w * (open ? .5 : 1.5) : fits(me, foe, k) || k == 'aphuryeo' && stuck(me, foe) ? w : w * [.5, .2, .05][level()]]); let r = rnd() * L.reduce((s, x) => s + x[1], 0); for (const [k, w] of L) if ((r -= w) < 0) return k; return 'dollyoF';
}
const COVER = [.80, .92, .97], OWN = .97; // how often the arms are there in time: the computer by level, and the players' own athletes
// The athletes defend by themselves: the arms come up against every kick, also in the middle of their own kick, and you can see them.
// Openings: a turning kick that catches a back leg dollyo, the second or third kick after a push, one from the clinch when the arms are busy, the head of someone who stands still, and often someone out of breath.
// After a point the defence is closed for a while, and the same trick needs time before it works again.
function reactCover(me, foe) {
  const mv = me.move.mv, z = mv.zone, cpu = foe === red ? !net.on : G.auto, shut = foe.safe > G.now; if (me.move.id == 'naeryo' && me.dropOn === foe.scoop && foe.scoop > 0) { if (foe.scoops > 1 && !foe.down) { me.move.paid = 1; me.vel.set(0, 0, 0); foe.vel.set(0, 0, 0); foe.stun = Math.max(foe.stun, mv.impact + .1); return; } if (me.drops > 1) me.move.loose = SCOOP.second; else if (!foe.down) { foe.cover = { z, t: mv.impact + .2 }; return; } } if (me.move.fit === false && mv.pts && !me.move.low && !foe.down) { foe.cover = { z, t: mv.impact + .2 }; return; } if (!mv.pts || me.move.low || foe.guard > 0 && foe.gz == z || foe.down || foe.caught > G.now || me.pos.distanceTo(foe.pos) > 2.4) return; if (me.move.loose) { if (rnd() > me.move.loose) foe.cover = { z, t: mv.impact + .2 }; return; }
  if (!shut) {
    if (z == 'head' && G.now - foe.moved > 1 && !(me.move.id == 'naeryo' && openTo(me, foe) && rnd() > NAERYO[1]) || me.move.sure) return; const m = me.move, n = me.seq || 1, fresh = G.now - foe.fooled > 6; let p = cpu ? COVER[level()] : OWN;
    if (m.id == 'shovel' && me.scoops > 1) p = 9; /* the same again: seen through */ else if (m.id == 'shovel') p *= foe.move?.mv.push && !foe.move.done ? SCOOP.past : isLate() ? .88 : .95; else if (m.close) p *= STUCK.test(m.id) ? .55 : .7; else if (me.led && n > 1 && fresh && G.now - foe.booted < 1.6) p *= n == 2 ? .7 : .62; else if (n > 2) p *= .93; else if (m.run && (me.move.id == 'dollyoF' || !mv.k)) p *= mv.k ? .9 : .7;
    if (net.on || me === blue) p *= G.ease ?? .9; if (foe.gasp) p *= .78; if (p < 1) p = 1 - (1 - p) * (m.id == 'naeryo' ? NAERYO[+openTo(me, foe)] : ONLY[m.id] === undefined || m.close ? 1 : FITS) * enough(me, foe); if (rnd() > p) { foe.fooled = G.now; return; }
  }
  foe.cover = { z, t: mv.impact + .2 };
}
// Over the line: whoever pressed with the body or the hands is at fault; after a kick, or on his own, the one who went out
function outside(f) {
  const o = F[1 - f.side], kicked = G.now - f.booted < 1.2; if (!kicked && o.move?.mv.push && !(o.move.done && !o.move.seen)) return false; // his push kick is on its way: see first whether it lands
  if (!kicked && G.now - f.shoved < .45) { foul(o.side, 'push', false, f.side); return true; }
  if (!kicked && G.clinch) { stop('Break', .55, () => { refDo(POSE.refCall2, .8); toMarks(f.side); after(.6, goOn); }); return true; } // both only held on: nobody is at fault
  foul(f.side, 'boundary'); return true;
}
function lift(me) { // lifting the leg again and again without kicking is penalised
  if (net.on && net.side) return; me.lifts = me.lifts.filter(t => G.now - t < 6); me.lifts.push(G.now); if (me.lifts.length >= 4) { me.lifts = []; foul(me.side, 'air'); }
}
const isLate = () => !!G.match && G.match.clock <= SCOOP.late, mayScoop = f => G.now - f.scoop > (isLate() ? SCOOP.soon : SCOOP.calm); // the end of the round; the computer may do a shovel again
const dropFor = (me, foe) => G.phase == 'fight' && foe.scoop > 0 && (me.dropOn === foe.scoop ? me.drops < 2 && G.now - me.dropT < SCOOP.drop : G.now - foe.scoop > .3 && G.now - foe.scoop < SCOOP.drop) && 16;
function fire(me, foe, id) { if (T.bout?.life && me === red) id = life.may(id); if (id == 'double') return; // it starts only in holdHook, from the opponent's shoulder
  if (id == 'aphuryeo' && stuck(me, foe)) id = 'scorpion';
  if (id == 'shovel') { me.scoops = me.scoop > 0 && G.now - me.scoop < SCOOP.again ? me.scoops + 1 : 1; me.scoop = G.now; }
  if (id == 'naeryo' && dropFor(me, foe)) { me.drops = me.dropOn === foe.scoop ? 2 : 1; me.dropOn = foe.scoop; me.dropT = G.now; }
  if (id == 'cut' && me.opens > G.now && (me === red ? !net.on : G.auto)) { if (rnd() < .5) return; id = foe.gz == 'head' && foe.guard > 0 ? 'dollyoF' : 'dollyoHead'; } me.wish = { f: 0, s: 0 }; me.tell = null; me.wasBusy = 1; if (me === red ? !net.on : G.auto) me.guard = 0; me.start(id, foe); if (me.move?.close && STUCK.test(id) && !(net.on && net.side)) grabNeck(me, foe, id == 'scorpion'); if (id == 'cancel') lift(me); else reactCover(me, foe); me.cool = [.9, .75, .55][level()] * (net.on || me === blue && !G.auto ? 0 : 1); }

/* ---------- loop ---------- */
const AIR = { dollyo: 0, dollyoF: 0, dollyoHead: 1 }; // buttons that continue a combo with the leg already in the air
// BLOCK is one button: the arms go by themselves to where the kick comes. So many kicks it stops; the others find the arms in the wrong place, and then only the athlete's own defence is left
const BLOCK = .8;
function aimBlock(f, foe) {
  const m = foe.move; if (f.told?.t > G.now) return f.gz = f.told.z; if (!m?.mv.pts || m.done && !m.seen) { if (!(f.late > G.now)) f.gz = 'mid'; return; }
  const z = m.low ? 'trunk' : m.mv.zone; m.blk ??= rnd() < BLOCK; f.gz = m.blk ? z : z == 'head' ? 'trunk' : 'head'; f.late = G.now + .25;
}
function control(dt, f = blue, I = G.input, red = F[1 - f.side]) {
  f.wish = f.busy ? { f: 0, s: 0 } : { f: clamp(I.x, -1, 1), s: -clamp(I.y, -1, 1) }; // up on the stick = away from the camera
  f.raw = clamp(I.x, -1, 1); if (I.guard && !f.down) { f.guard += dt; aimBlock(f, red); } else { f.guard = 0; f.gz = null; }
  if (f.next && (f.next.t -= dt) <= 0) { f.next = null; f.more = []; } if (!f.next && f.more.length) f.next = f.more.shift();
  if (f.sw > 0) { f.sw -= dt; if (!f.busy) { f.sw = 0; f.switchLegs(); } }
  if (f.next && AIR[f.next.id] !== undefined && !(AIR[f.next.id] && f.move?.mv.k == 'B') && f.canChain() && f.wind > 8) { f.kn = f.next.kn || 0; f.chain(AIR[f.next.id], red); f.next = null; reactCover(f, red); }
  if (f.next?.row && f.move?.done && f.combo >= f.most && f.combo > 0) { f.next = null; f.more = []; } // not always three in a row
  const late = f.move && f.move.t > f.move.anim.dur * .84; if (late && f.next) f.finishMove(); if (f.next && !f.busy) { const id = f.next.id; f.kn = f.next.kn || 0; f.next = null; fire(f, red, id); }
}
const press = (id, f = blue) => { if (G.mode == 'train') return life.press(id); if (T.bout?.life && f === blue && life.locked(id)) return; if (G.mode != 'fight' || G.paused) return; if (net.on && net.side && f === blue) return remote.press(id); if (G.phase == 'fight' && !(id == 'double' && !hookFor(f))) { const q = { id, t: id == 'naeryo' && f.move?.id == id ? .95 : f.move ? .62 : .32 }; if (f.next && AIR[f.next.id] !== undefined && AIR[id] !== undefined && (f.move || f.next.fresh)) { if (f.more.length < 2) f.more.push(q); q.t = .62; q.row = 1; } else { f.next = q; f.more = []; q.fresh = !f.move; } return q; } };
function step(dt) {
  G.now += dt; G.queue.forEach(q => q.t -= dt); const due = G.queue.filter(q => q.t <= 0); G.queue = G.queue.filter(q => q.t > 0); due.forEach(q => q.f());
  const m = G.match, on = G.phase == 'fight'; if ((G.refT -= dt) <= 0) { const q = G.refQ || []; ref.hold = q.shift() || null; G.refT = ref.hold ? q.shift() : 0; }
  if (on) { if (G.auto) think(blue, red, dt); else control(dt); if (net.on) control(dt, red, remote.input); else think(red, blue, dt); } else F.forEach(f => { f.wish = { f: 0, s: 0 }; f.guard = 0; });
  for (const f of F) { f.steer = f.goto && f.base !== STANCE ? f.goto : null; f.last = !f.way?.length; if (f.steer && !f.busy && f.goto.distanceTo(f.pos) < (f.last ? .06 : .32)) { f.goto = f.way?.shift() || null; f.steer = f.goto; f.last = !f.way?.length; } }
  for (const f of F) if (f.goto && !f.busy && f.base === STANCE) { const d = f.goto.clone().sub(f.pos), l = d.length(); if (l > (f.way?.length ? .3 : .05)) { d.multiplyScalar(Math.min(1, l * 3) / l); const c = .8; f.wish = { f: d.dot(f.fwd) * c, s: d.dot(V3(f.fwd.z, 0, -f.fwd.x)) * .9 }; } else f.goto = f.way?.shift() || null; }
  if (on && G.part && G.now > G.part && !F.some(f => f.move && !f.move.done)) { G.part = 0; if (red.pos.distanceTo(blue.pos) < 1.5) { stop('Break', .55, () => { refDo(POSE.refCall2, .8); toMarks(); after(.6, goOn); }); return; } }
  if (on) holdClinch(dt); else if (G.clinch) unclinch(.5); holdLegs(dt); holdHook(dt); F.forEach((f, i) => f.move?.id == 'scorpion' && holdNeck(f, F[1 - i], dt));
  if (on && red.pos.distanceTo(blue.pos) < .66) for (const f of F) if (F[1 - f.side].raw > .2 && !F[1 - f.side].move) f.shoved = G.now; // body against body, and the other one presses
  // keep bodies apart
  const dv = red.pos.clone().sub(blue.pos).setY(0), dl = dv.length() || .01, min = G.clinch ? .40 : .60; if (G.mode == 'fight' && dl < min && G.phase != 'podium' && !blue.down && !red.down) { dv.multiplyScalar((min - dl) / dl / 2); blue.pos.sub(dv); red.pos.add(dv); }
  const face = G.phase != 'podium' && G.mode != 'menu'; const ahead = (f, foe) => { const w = f.goto && f.base !== STANCE && f.goto.distanceTo(f.pos) > .3 ? f.goto : f.face; return w ? { pos: w, a: { headPoint: () => V3(w.x, 1.55, w.z) } } : foe; }; blue.update(dt, face ? ahead(blue, red) : null, on); red.update(dt, face ? ahead(red, blue) : null, on); moveRef(dt);
  for (const [a, d] of [[blue, red], [red, blue]]) if (a.move && !a.move.done && a.move.mv.k !== undefined && a.move.t >= a.move.mv.impact - .012) resolve(a, d); else if (a.move?.seen && a.move.t >= a.move.mv.impact) judge(a, d); else if (a.move?.hook && G.phase == 'fight' && a.move.t > a.move.mv.impact + .03) { a.move.hook = 0; if (!d.down && !d.move?.mv.turn) shoulder(a); } else if (a.move?.id == 'double' && a.move.done && a.move.t > a.move.mv.impact + HOOK.fall) tumble(a);
  if (G.phase == 'fight') {
    m.tick(dt); if (m.clock <= 10 && Math.ceil(m.clock) != G.tk && m.clock > 0) { G.tk = Math.ceil(m.clock); sound.tick(); }
    if (m.ended) { checkEnd(); return; }
    G.idle += dt; if (G.idle > RULES.idle && !G.warned) { G.warned = true; say('Gong-gyeok', 'Attack!'); }
    if (G.idle > RULES.idle * 2) { noAttack(); return; }
    for (const f of F) {
      const ft = ['toeL', 'toeR', 'footL', 'footR'].some(k => { const p = f.a.p[k]; return p.y < .12 && inside(p.x, p.z) < 0; }); if (ft && !f.down && outside(f)) break;
      const o = F[1 - f.side], v = f.vel.dot(f.fwd), near = f.pos.distanceTo(o.pos) < .95, held = near && o.raw > .3, back = !f.busy && f.wish.f < -.25; if (f.move || Math.hypot(f.wish.f, f.wish.s) > .2) f.moved = G.now;
      // avoiding: always going back without any wish to kick, a waste of time. There is no warning. Some steps back are no fault: whoever stops and wants to fight is soon clear of them, and a kick clears them at once. Not for someone whose opponent is hanging on
      if (back && v < -.2 && !held) { f.fw = 0; f.av += dt * (f.dash > 0 ? .5 : 1); if (f.av > RULES.avoid) { f.av = 0; foul(f.side, 'avoid'); break; } }
      else { if (v > .2 && !f.busy && (f.fw += v * dt) > .5) f.av -= dt; f.av = Math.max(0, f.av - dt); }
      // staying glued to an opponent who is trying to get away
      if (near && f.raw > .3 && o.raw < -.3 && !f.move && !o.move) { if ((f.cling += dt) > RULES.cling) { hangsOn(f); break; } } else f.cling = Math.max(0, f.cling - dt);
    }
  }
  if (G.phase == 'rest') { G.t -= dt; $('restT').textContent = Math.ceil(Math.max(0, G.t)); if (G.t <= 0 || net.on && remote.rdy[0] && remote.rdy[1]) endRest(); }
}
function endRest() { if (G.phase != 'rest') return; show(null); G.phase = 'pre'; G.queue = []; G.match.nextRound(); const w = F.map(f => f.wind), set = () => F.forEach((f, i) => { f.max = 100 - 3 * (G.match.round - 1); f.wind = Math.min(f.max, w[i] + 80); }); set(); hud(); dress('match'); relaxed(true); if (ref.pos.x < 1.4) ref.reset(2, 0, -Math.PI / 2);
  F.forEach((f, i) => { if (f.pos.distanceTo(REST[i]) < .5) f.face = spot(i, 3.4, BESIDE); }); G.skip = () => { G.queue = []; place(); relaxed(false); set(); scene1('seat', null); G.skip = null; startRound(); };
  say(`Round ${G.match.round}`, hint(net.on)); enter(() => { G.skip = null; set(); G.camA = undefined; startRound(); });
}
// The referee works from the side, never through the middle: when the athletes have turned, the way back to that side leads round the end of them.
// Changes `t`, the place to walk to, and says whether it is a way round.
function refRound(mid, d, side, h, t) {
  const p = ref.pos.clone().sub(mid).setY(0), a = p.dot(side), b = p.dot(d); if (a > .75 || a > .2 && Math.abs(b) < h * .5) { G.refEnd = 0; return false; }
  G.refEnd ||= Math.abs(b) > .35 ? Math.sign(b) : mid.dot(d) > 0 ? -1 : 1; const e = G.refEnd;
  if (b * e > h + .95) t.copy(mid).addScaledVector(d, e * (h + 1.25)).addScaledVector(side, Math.min(1.6, a + 1.2)); // beside the end: on to the right side
  else t.copy(mid).addScaledVector(d, e * (h + 1.5)).addScaledVector(side, Math.min(a, -1.25)); return true;
}
// and he gives way before the fight comes to him
function refClear(dt) {
  const d = red.pos.clone().sub(blue.pos).setY(0), l = d.length(); if (G.phase != 'fight' || l > 3.4 || l < .01) return; const k = clamp(ref.pos.clone().sub(blue.pos).dot(d) / l / l, 0, 1), o = ref.pos.clone().sub(blue.pos.clone().addScaledVector(d, k)).setY(0), m = o.length(), want = 1.15;
  if (m >= want) return; if (m < .05) o.set(d.z, 0, -d.x); ref.pos.addScaledVector(o.normalize(), Math.min(want - m, 2.6 * dt));
}
const refOff = () => { const d = red.pos.clone().sub(blue.pos).setY(0), l = d.length() || .01, k = clamp(ref.pos.clone().sub(blue.pos).dot(d) / l / l, 0, 1); return ref.pos.distanceTo(blue.pos.clone().addScaledVector(d, k)); };
// Short ways are steps with his eyes on the athletes, also when he steps back at Kye-sok.
function moveRef(dt) {
  if (G.phase == 'podium' || G.mode == 'menu') { ref.wish = { f: 0, s: 0 }; ref.steer = null; ref.update(dt, null); return; }
  const away = G.phase == 'rest' || F.some(f => f.base !== STANCE && (f.goto || f.face)), mid = away ? V3() : blue.pos.clone().add(red.pos).multiplyScalar(.5), d = away ? V3(0, 0, 1) : red.pos.clone().sub(blue.pos).setY(0).normalize(), side = V3(d.z, 0, -d.x), gap = blue.pos.distanceTo(red.pos), fell = blue.down || red.down, into = G.phase == 'break' && !G.refOut && !fell,
    t = mid.clone().addScaledVector(side, G.phase == 'count' ? 1.5 : into ? gap > 1.5 ? .35 : .8 : 2.0), round = (!into || gap < 1.3) && gap < 3.4 && !away && refRound(mid, d, side, gap / 2, t), spotRef = t.clone(), e = t.sub(ref.pos).setY(0), l = e.length();
  const at = G.refFace == null ? mid : F[G.refFace].pos, fake = { pos: at, a: { headPoint: () => at.clone().setY(1.4) } }; if (l > .22) e.multiplyScalar(Math.min(.9, l) / l); else e.set(0, 0, 0); const far = !round && (G.phase == 'fight' || G.phase == 'break') ? 3.5 : ref.steer ? .3 : round ? 1.2 : 1.1; ref.steer = l > far && !ref.busy ? spotRef : null; ref.last = true; ref.wish = { f: e.dot(ref.fwd) * .8, s: e.dot(V3(ref.fwd.z, 0, -ref.fwd.x)) * .9 }; refClear(dt); ref.update(dt, fake);
}
const glide = {}, soft = (k, now, to, time, dt) => { const w = 2 / time, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = now - to, v = glide[k] || 0, q = (v + w * d) * dt; glide[k] = (v - w * q) * e; return to + (d + q) * e; }, past = (to, now, free) => Math.abs(to - now) <= free ? now : to - Math.sign(to - now) * free;
function calm(mid, a, dist, snap, half, dt) {
  if (snap || !G.dist) { for (const k in glide) glide[k] = 0; G.camA = a; G.dist = dist; G.calmA = a; G.calmD = dist; G.calmP = mid.clone(); camAt.copy(mid); return; }
  const off = wrap((a - G.calmA) / D) * D, P = G.calmP; G.calmA += past(off, 0, .16);
  // how far the middle of the two has left the resting point, across the picture and into it
  const c = Math.cos(G.camA), s = Math.sin(G.camA), dx = mid.x - P.x, dz = mid.z - P.z, x = past(dx * c - dz * s, 0, .28), z = past(dx * s + dz * c, 0, .4); P.x += x * c + z * s; P.z += z * c - x * s; P.y = mid.y; const home = Math.min(1, dt * .7); P.x += (mid.x - P.x) * home; P.z += (mid.z - P.z) * home; G.calmA += (off - past(off, 0, .16)) * home;
  G.calmD = dist > G.calmD ? dist : Math.max(dist, Math.min(G.calmD, dist + .45));
  camAt.set(soft('x', camAt.x, P.x, .75, dt), soft('y', camAt.y, P.y, .8, dt), soft('z', camAt.z, P.z, .75, dt)); G.camA = soft('a', G.camA, G.calmA, .7, dt); G.dist = soft('d', G.dist, G.calmD, .6, dt);
}
const camAt = V3(0, 1, 0), lab = { yaw: -90, id: 'dollyo', sp: .5, t: 0, wait: 0, drag: null, play: true };
const near = n => { if (Math.abs(cam.near - n) > .02) { cam.near = n; cam.updateProjectionMatrix(); } };
function camera(dt) {
  clear(dt);
  if (G.mode != 'fight') near(.1); if (life?.on) { ref.a.group.visible = false; blue.a.group.visible = true; red.a.group.visible = false; if (life.camera(cam, wide(), dt)) return; }
  if (cups.stage && G.mode == 'menu') { cups.camera(cam, wide()); arena.key.target.position.set(0, 0, .5); arena.key.position.set(-4, 7, 3); F.forEach(f => { f.a.look = V3(-6, 1.6, f.pos.z); f.a.group.visible = true; }); return; }
  if (G.mode == 'lab') { const ZC = .62, a = lab.yaw * D, w = Math.max(4.2, 1.15 / (Math.tan(cam.fov / 2 * D) * wide())); cam.position.set(Math.sin(a) * w, 1.35, ZC + Math.cos(a) * w); camAt.set(0, 1.02, ZC); cam.lookAt(camAt); arena.key.target.position.set(0, 0, .7); arena.key.position.set(-3.5, 8, 3.2); return; }
  const pk = G.mode == 'menu' && remote.pick, all = !pk || pk.step != 'me' && pk.step != 'op', mine = pk ? pk.side : 0; F.forEach((f, i) => f.a.group.visible = pk?.cup || !pk && G.mode == 'menu' ? !i && pk?.step != 'co' : all ? pk?.step != 'co' : i == (pk.step == 'op' ? 1 - mine : mine));
  if (pk) { // the chosen one stands between the names and the details: an athlete, or the coaches
    const half = Math.tan(cam.fov / 2 * D), side = pk.step == 'co' ? [pk.cup ? -.4 : 0, 2.4] : [pk.cup || (pk.step == 'op') == !!mine ? -.55 : .55, .86], to = G.pick ??= [...side, 0]; side.forEach((v, i) => to[i] = lerp(to[i], v, Math.min(1, dt * 6)));
    const tall = Math.max(...F.filter(f => f.a.group.visible).map(f => f.a.S)) * 1.8, up = Math.max(0, tall - 1.7), w = Math.max((1.16 + up * .75) / half, to[1] / (half * wide())), a = Math.sin(G.now2 = (G.now2 || 0) + dt * .22) * .05; cam.position.set(-w * Math.cos(a), 1.3, to[0] + w * Math.sin(a)); camAt.set(0, .98 + up * .75, to[0]); cam.lookAt(camAt); arena.key.target.position.set(0, 0, 0); arena.key.position.set(-4, 7, 2.5); [...F, ...corner.men].forEach(f => f.a.look = cam.position); return;
  } G.pick = null;
  if (G.mode == 'menu') { // the line-up in front of the hall, with a slow drift
    const half = Math.tan(cam.fov / 2 * D), w = Math.max(1.12 / half, .8 / (half * wide())), a = Math.sin(G.now2 = (G.now2 || 0) + dt * .22) * .12; cam.position.set(-w * Math.cos(a), 1.3, -.55 + w * Math.sin(a)); camAt.set(0, .98, -.55); cam.lookAt(camAt); arena.key.target.position.set(0, 0, 0); arena.key.position.set(-4, 7, 2.5); F.forEach(f => f.a.look = cam.position); return;
  }
  if (cam.fov != 36) { cam.fov = 36; cam.updateProjectionMatrix(); G.camA = undefined; }
  if (G.shot && G.phase != 'fight') { // corner scenes: both corners first, then the own one from close by
    G.shotT = (G.shotT || 0) + dt; const s = net.on && net.side ? 1 : 0, z = s ? 1 : -1, k = Math.tan(cam.fov / 2 * D), far = G.shot == 'out' || G.shot == 'rest' && G.shotT < 3.4; let to, from;
    if (far) { const w = Math.min(13, Math.max(4.1 / (k * wide()) + 1.6, 6)); to = V3(5.4, .85, 0); from = V3(5.6 - w, 1.75, 0); } else { const w = Math.max(2.8, 1.0 / (k * wide())); to = spot(s, .3, BESIDE).setY(.86); from = spot(s, .3 + w * .42, BESIDE + w * .9).setY(1.45); } // athlete and coach from the outer side
    if (G.shot == 'out') { camAt.lerp(to, Math.min(1, dt * 2)); cam.position.lerp(from, Math.min(1, dt * 2.5)); } else { camAt.copy(to); cam.position.copy(from); } cam.lookAt(camAt); near(.1); ref.a.group.visible = G.shot == 'out' && ref.pos.distanceTo(cam.position) > 3.4; arena.key.target.position.copy(camAt).setY(0); arena.key.position.copy(camAt).setY(0).add(V3(-3.5, 8, 2.5)); G.camA = undefined; G.dist = 0; return;
  }
  const c0 = f => f.down ? f.a.p.chest.clone().setY(0) : f.pos, mid = c0(blue).clone().add(c0(red)).multiplyScalar(.5), d = red.pos.clone().sub(blue.pos), sep = c0(blue).distanceTo(c0(red)) + (blue.down || red.down ? .9 : 0); let a = Math.atan2(d.x, d.z) - Math.PI / 2;
  if (G.phase == 'podium') a = -Math.PI / 2; else a += .20;
  const snap = G.camA === undefined; if (snap) G.camA = a;
  const half = Math.tan(cam.fov / 2 * D), want = Math.max(sep * .5 + .8, 1.35); const tall = 1.8 * Math.max(blue.a.S, red.a.S), far = G.phase == 'podium' ? 1 : 1.2, dist = far * Math.max(want / (half * wide()) * 1.1, Math.max(1.58 * tall, 2.3) / (2 * half)); // a fifth further away than what just fits: the coach likes to see the space round the athletes
  calm(mid.setY(.57 * tall), a, dist, snap, half, dt); cam.position.set(camAt.x + Math.sin(G.camA) * G.dist, .57 * tall + .42 * far, camAt.z + Math.cos(G.camA) * G.dist);
  cam.lookAt(camAt);
  // nothing may stand between the camera and the two athletes: walls and stands are cut away, the referee steps out of view
  near(clamp(G.dist - 1.9, .1, 3.8)); const vx = Math.sin(G.camA), vz = Math.cos(G.camA); ref.a.group.visible = G.phase == 'podium' || (ref.pos.x - camAt.x) * vx + (ref.pos.z - camAt.z) * vz < .35;
  arena.key.target.position.copy(camAt).setY(0); arena.key.position.copy(camAt).add(V3(-3.5, 8, 2.5));
}
/* ---------- technique viewer ---------- */
const COMBO = { c4: ['dollyoHead', [1, 1], 'Three head Dollyo without putting the foot down', 'Head ×3'], c1: ['dollyo', [0], 'Back leg combo: body, body', 'Back combo'], c2: ['dollyoF', [0, 1], 'Front leg combo: body, body, head', 'Front combo'], c3: ['cut', [1], 'Combo: push, then head', 'Push + head'] };
function sequence(mv, cb) { // one kick, or several with the foot kept in the air
  let c = compile(mv, { ...STANCE }, blue.elev(mv, red)), t0 = 0, z0 = 0; const seg = [{ t0, z0, c, mv }]; if (cb) cb[1].forEach((h, n) => { const cut = mv.impact + .11, P = { ...STANCE, ...c.sample(cut) }; t0 += cut; z0 += P.rz; mv = { ...airKick(mv.k, h, n + 1), adv: .03 }; c = compile(mv, P, blue.elev(mv, red)); seg.push({ t0, z0, c, mv }); });
  return { dur: t0 + c.dur, at(t) { let g = seg[0]; for (const q of seg) if (t >= q.t0) g = q; const P = g.c.sample(t - g.t0, {}); P.rz += g.z0; return { P, mv: g.mv, e: t - g.t0 - g.mv.impact }; } };
}
function labSet(id) { lab.id = id; lab.t = 0; lab.wait = 0; blue.reset(0, 0, 0); const cb = COMBO[id], mv = MOVES[cb ? cb[0] : id]; red.reset(0, mv.adv * .72 * blue.a.S + mv.reach[1] * blue.a.R, Math.PI); red.update(.016, blue); blue.update(.016, red); blue.pose = { ...STANCE }; blue.a.hy = undefined; blue.move = null; lab.anim = sequence(mv, cb); blue.wind = 100; document.querySelectorAll('#labList button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m == id)); $('labInfo').textContent = cb ? cb[2] : mv.pts ? `${mv.name}: ${mv.pts} point${mv.pts == 1 ? '' : 's'}` : 'Cancel: a push kick upwards that spoils the opponent’s kick'; }
function labStep(dt) {
  const A = lab.anim; if (lab.play) { if (lab.wait > 0) { lab.wait -= dt; if (lab.wait <= 0) { lab.t = 0; } } else { lab.t += dt * lab.sp; if (lab.t >= A.dur) { lab.t = A.dur; lab.wait = .7; } } $('labScrub').value = lab.t / A.dur * 100; }
  const { P, mv, e } = A.at(lab.t); P.aim = mv.k ? .9 * (e < 0 ? smooth(-.07, 0, e) : 1 - smooth(.03, .10, e)) : 0; const side = -mv.side, h = mv.zone == 'head'; blue.a.aimAt = (h ? red.a.headPoint() : red.a.trunkPoint(.35)).add(V3(side * (mv.behind ? .03 : h ? .10 : .13), lab.id == 'naeryo' ? .08 : 0, mv.behind ? .12 : h ? (mv.side ? 0 : -.09) : mv.side ? -.05 : -.15));
  blue.a.sgn = 1; blue.a.root.set(0, 0, P.rz * blue.a.S); blue.a.heading = 0; blue.a.look = red.a.headPoint(); blue.a.solve({ ...STANCE, ...P }, dt); if (e > 0 && lab.last <= 0 && lab.play && mv.pts) { sound.hit(.6); red.spr.vx += (h ? 150 : 90) * -side * (mv.side ? 1 : 0); red.spr.vz += h ? -120 : mv.side ? 60 : 190; if (h) red.spr.vr += 200 * side; } lab.last = e; red.update(dt * lab.sp, null); ref.pos.set(30, 0, 30); ref.plant(); ref.update(dt, null);
}

/* ---------- HUD ---------- */
const fmt = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
// a scoring hit: a quick ring of light on the protector
const ring = new THREE.Mesh(new THREE.RingGeometry(.055, .085, 36), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); ring.visible = false; ring.renderOrder = 5; scene.add(ring);
// how hard the last kick was, under the name of the one who kicked. `n` below zero: it did not count
function reading(side, zone, n) { // as on the electronic protector: a trunk protector or a head guard with the power inside. A punch has no sensor: its fist stands there without a number, and only when it counts
  tellFoe('hit', side, zone, n); const e = $('pw' + side); e.querySelector('b').textContent = zone == 'punch' ? '' : Math.abs(n); e.querySelector('use').setAttribute('href', '#hit-' + zone); e.className = 'pw'; void e.offsetWidth; e.className = `pw on ${zone} ${n > 0 ? 'ok' : 'no'}`; if (n <= 0) return; const a = F[1 - side].a; ring.position.copy(zone == 'head' ? a.headPoint() : a.trunkPoint(.35)); ring.material.color.set(side ? '#ff6a5c' : '#6aa5ff'); ring.life = 1; }
function glow(dt) { if (!(ring.life > 0)) { ring.visible = false; return; } ring.life -= dt * 3.2; const k = 1 - Math.max(0, ring.life); ring.visible = true; ring.quaternion.copy(cam.quaternion); ring.scale.setScalar(1 + 4.5 * k); ring.material.opacity = .95 * (1 - k); }
function hud() {
  const m = G.match; if (!m) return;
  for (const i of [0, 1]) {
    const sc = $('s' + i); if (+sc.textContent != m.score[i]) { const more = m.score[i] > +sc.textContent; sc.textContent = m.score[i]; sc.classList.remove('up'); if (more) { void sc.offsetWidth; sc.classList.add('up'); } } $('g' + i).innerHTML = [0, 1, 2, 3, 4].map(k => `<i class="${k < m.gj[i] ? 'on' : ''}"></i>`).join(''); $('g' + i).classList.toggle('hot', m.gj[i] >= 4); $('w' + i).innerHTML = [0, 1].map(k => `<i class="${k < m.won[i] ? 'on' : ''}"></i>`).join('');
    
  } $('rnd').textContent = m.round; if (m.clock >= m.roundSecs && !m.log.length) for (const i of [0, 1]) { $('pw' + i).className = 'pw'; }
}
function pop(side, a, b) { tellFoe('pop', side, a, b); line($('m' + side), a, b, 'pnt'); clearTimeout(pop[side]); pop[side] = setTimeout(() => $('m' + side).className = '', 1700); const e = $('pop' + side); e.innerHTML = ''; const x = document.createElement('b'), y = document.createElement('span'); x.textContent = a; y.textContent = b; e.append(x, y); e.classList.toggle('txt', a.length > 4); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function show(id) { for (const p of document.querySelectorAll('.panel')) p.hidden = p.id != id; document.body.dataset.mode = G.mode; document.body.dataset.panel = id || ''; $('pad').inert = G.mode != 'fight' && G.mode != 'train'; }
const legOf = (f, mv) => (mv.k == 'F') === f.a.sgn > 0 ? 'L' : 'R';
const openTo = (me, foe) => me.a.sgn !== foe.a.sgn; // one stands with the left foot in front, the other with the right
const spinFor = (me, foe) => G.phase == 'fight' && !me.busy && !openTo(me, foe) && (foe.tell?.id == 'dollyo' || foe.move?.id == 'dollyo' && !foe.move.done), gripFor = () => G.phase == 'fight' && !!G.clinch, stopFor = (me, foe) => G.phase == 'fight' && !me.busy && !!foe.move?.mv.turn && !foe.move.done;
const LIT = [['cancel', 1], ['dwichagi', 2], ['huryeo', 2], ['cut', 4], ['bakkeso', 8], ['aphuryeo', 256], ['naeryo', 16], ['dollyoF', 32], ['dollyoHead', 32], ['double', 64], ['shovel', 128], ['jireugi', 512]].map(([k, b]) => [document.querySelector(`[data-k=${k}]`), b]); // buttons that light up at the right moment
const hotFor = (me, foe) => G.phase == 'fight' && !me.busy && !!(foe.tell?.id || foe.move?.mv.k && !foe.move.mv.turn && !foe.move.done);
const lights = (me, foe) => hotFor(me, foe) | 2 * spinFor(me, foe) | (gripFor() && (openTo(me, foe) ? 264 : 256)) | 4 * stopFor(me, foe) | legsFor(me) | hookFor(me) | (me.pos.distanceTo(foe.pos) / me.a.R < 2.1 && dropFor(me, foe)) | 128 * (G.phase == 'fight' && !me.busy && openTo(me, foe) && (foe.tell?.id == 'cut' || !!foe.move?.mv.push && !foe.move.done)) | (G.phase == 'fight' && left(me) && openTo(me, foe) && !me.busy && stillFor(foe) && me.pos.distanceTo(foe.pos) / me.a.R < 1.4 && me.pos.distanceTo(foe.pos) / me.a.R > FIST.from ? 512 : 0); // one bit for each group of buttons in LIT
let prev = 0;
// every 50 frames: too slow means fewer pixels; if that brings nothing, the limit is elsewhere and the picture stays sharp
const speed = { n: 0, t: 0, was: 0, from: 0, off: 0 };
function pace(dt) {
  if (dt > .3) return; speed.t += dt; if (++speed.n < 50) return; const ms = speed.t / speed.n * 1000; speed.n = speed.t = 0; speed.fps = Math.round(1000 / ms); if (G.mode != 'fight' && G.mode != 'train') return; if (speed.off > 0) { speed.off--; return; } // a phone that gets warm slows down later: look again after a while
  if (speed.from && ms > speed.was * .93) { [ratio, speed.plain] = speed.from; speed.from = 0; speed.off = 24; } else if (ms > 21 && (ratio > 1.5 || !speed.plain)) { speed.was = ms; speed.from = [ratio, speed.plain]; if (ratio > 2 || speed.plain) ratio = Math.max(1.5, ratio * .85); else speed.plain = true; } else { speed.from = 0; return; }
  R.plain = speed.plain; cfg.sharp = round(ratio, 2); save(); resize();
}
function frame(now) {
  requestAnimationFrame(frame); arena.court(G.mode == 'fight'); R.focus = [(blue.pos.x + red.pos.x) / 2, 1, (blue.pos.z + red.pos.z) / 2]; arena.shine(); const real = (now - prev) / 1000 || .016; let dt = Math.min(net.on ? .15 : .05, real); prev = now; if (document.hidden) return; tickAll(dt); ground(); R.render(scene, cam);
  pace(real);
}
// music in the menus and around the match, softer between rounds; only the crowd while a round is on
const tune = () => { const m = G.match, p = G.phase; if (G.mode == 'train') return 'soft'; if (G.mode != 'fight' || !m) return 'music'; if (G.paused) return 'soft'; if (['fight', 'break', 'count'].includes(p)) return 'crowd'; return p == 'podium' || m.won.some(w => w > 1) || p == 'pre' && m.round == 1 ? 'music' : 'soft'; };
function tickAll(dt) {
  sound.scene(tune());
  if (G.mode == 'train') life.step(dt); else if (G.mode == 'lab') labStep(dt); else if (net.on && remote.pick) remote.picking(dt); else if (net.on && net.side) remote.guest(dt); else if (!G.paused) { if (net.on && !remote.host(dt)) dt = 0; let k = 1; if (G.slow > 0) { G.slow -= dt; k = .38; } const s = dt * k, n = Math.max(s > .02 ? 2 : 1, Math.ceil(s / .025)); for (let i = 0; i < n; i++) step(s / n); }
  document.body.classList.toggle('scene', !!G.shot && G.mode == 'fight' && G.phase != 'fight'); camera(dt); glow(dt); const seen = G.mode != 'lab' && !life?.on; corner.show(seen); if (seen) corner.update(G.paused ? 0 : dt, cam, G.match?.score); if (G.mode == 'menu') corner.men.forEach((f, i) => { if (cups.stage || !remote.pick || /me|op/.test(remote.pick.step) || remote.pick.cup && i) f.a.group.visible = false; }); cups.tick(dt); cups.share(); if (G.match) { const c = G.match.clock; $('clk').textContent = c < 10 && c > 0 ? c.toFixed(1) : fmt(c); $('clk').classList.toggle('late', c <= 10); $('hud').classList.toggle('brk', G.phase == 'break' || G.phase == 'count'); F.forEach((f, i) => { const e = $('e' + i); e.style.width = f.wind + '%'; e.className = f.wind < 25 ? 'lo' : f.wind < 50 ? 'md' : ''; }); const hot = net.on && net.side ? remote.hot : lights(blue, red); for (const [k, bit] of LIT) k.classList.toggle('hot', !!(hot & bit)); }
}

/* ---------- online: the phone that sent the challenge runs the match, the other one sends its buttons and draws what it gets ---------- */
const PK = Object.keys(STANCE), num = (v, a = -1e4, b = 1e4) => Number.isFinite(v) ? clamp(v, a, b) : 0, ANG = /yaw|heel|^[pc]l|^h|e$|^k[a-z]/, round = (v, d) => +v.toFixed(d);
const remote = {
  input: { x: 0, y: 0, guard: null }, rdy: [0, 0], rtt: 0, own: { w: 1, hist: [], ran: new Set(), q: null }, hot: false, seq: 0, n: 0, acc: 0, keys: [], keyN: 0, got: 0, buf: [], off: null, evSeen: 0, foeName: '',
  // both phones first agree on who plays whom: each side sends its choice until both have pressed ready
  begin(side, nick, ch) {
    menu.idle(); const p = this.pick = { side, me: cfg.me, coach: cfg.coach, ok: false, foe: who(ch) ? ch : PEOPLE[0].id, foeCoach: cfg.opCoach, foeOk: false, heard: 0, t: 0, acc: 0 }; this.n = 0; this.foeName = nick; this.net(0); sound.unlock(); p.step = 'me'; this.showPick(); show('pick');
    $('ready').disabled = false; return p;
  },
  choose(id, foe) { const p = this.pick; if (!p || p.ok || foe && !p.solo) return; if (who(id)) { if (foe) p.foe = cfg.op = id; else p.me = cfg.me = id; } else if (trainer(id)) { if (foe) p.foeCoach = cfg.opCoach = id; else p.coach = cfg.coach = id; } else return; save(); p.acc = 1; this.showPick(); },
  solo() { this.pick = { solo: 1, step: 'me', side: 0, me: cfg.me, coach: cfg.coach, foe: cfg.op, foeCoach: cfg.opCoach, ok: false }; sound.unlock(); this.showPick(); show('pick'); },
  steps() { const p = this.pick; return p.tour ? ['me', 'co', 'lv'] : p.solo ? ['me', 'op', 'co', 'lv'] : p.cup ? ['nm', 'me', 'co'] : ['me', 'co']; },
  enlist(code, make) { this.pick = { cup: 1, make, code, step: 'nm', side: 0, me: cfg.me, coach: cfg.coach, foe: cfg.op, foeCoach: cfg.opCoach, ok: false }; menu.idle(); $('name').value = cfg.nick || ''; sound.unlock(); this.showPick(); show('pick'); },
  turnTo(k) { const p = this.pick; if (!p || !this.steps().includes(k)) return; p.step = k; this.showPick(); $('pickL').scrollTop = 0; },
  ready() { const p = this.pick; if (!p) return; const l = this.steps(), i = l.indexOf(p.step); if (!p.ok && i < l.length - 1) { if (p.step == 'nm' && !named()) return; return this.turnTo(l[i + 1]); } if (p.tour) { this.pick = null; window.SCREEN.full(); return off.begin(); } if (p.cup) { if (!$('name').value.trim()) this.turnTo('nm'); if (!named()) return; this.pick = null; window.SCREEN.full(); return cups.open(p.code, p.make); } if (p.solo) { this.pick = null; window.SCREEN.full(); return newMatch(); } p.ok = !p.ok; p.acc = 1; this.showPick(); },
  showPick() { // faces on the left; on the right the chosen people stand with their details
    const p = this.pick, s = p.side, solo = !!p.solo, l = this.steps(), at = l.indexOf(p.step); blue.wear(s ? p.foe : p.me); red.wear(s ? p.me : p.foe); cast(s ? p.foeCoach : p.coach, s ? p.coach : p.foeCoach); wearAll('dobok');
    document.querySelectorAll('#pick [data-c]').forEach(b => { const foe = !!b.closest('[data-foe]'); b.setAttribute('aria-pressed', (foe ? [p.foe, p.foeCoach] : [p.me, p.coach]).includes(b.dataset.c)); b.disabled = foe ? !solo : p.ok; });
    $('coFoe').hidden = !solo; corner.near(p.step == 'co'); corner.alone = p.step == 'nm'; document.querySelectorAll('#pick [data-step]').forEach(e => e.hidden = e.dataset.step != p.step); $('tabs').innerHTML = l.map((k, i) => `<button role="tab" data-t="${k}" aria-selected="${k == p.step}" class="${i < at || p.ok ? 'did' : ''}">${{ nm: 'Name', me: p.cup ? 'Athlete' : 'You', op: 'Opponent', co: solo ? 'Coaches' : 'Coach', lv: 'Level' }[k]}</button>`).join('');
    $('coYou').className = 'bar2 ' + 'br'[s]; const side = i => i == s, d = p.step == 'me' ? who(p.me) : p.step == 'op' ? who(p.foe) : null; [...$('chips').children].forEach((c, i) => { const [b, m] = c.children; const own = p.cup && $('name').value.trim(); b.textContent = own || who(F[i].ch).name; m.textContent = own ? 'Plays as ' + who(F[i].ch).name : solo || p.cup ? trainer(corner.men[i].ch).name : side(i) ? 'You' + (p.ok ? ', ready ✓' : '') : 'Opponent' + (p.foeOk ? ', ready ✓' : ''); c.hidden = p.cup ? !side(i) : solo && p.step == 'me' && !side(i); });
    $('bio').hidden = !d; if (d) $('bio').innerHTML = [['Age', d.age], ['Gender', d.sex], ['Weight', kilos(d.id)], ['Height', d.cm && d.cm + ' cm'], ['Belt', beltOf(d)]].filter(r => r[1]).map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
    $('pickX').textContent = solo || p.cup ? 'Back' : 'Leave room'; $('ready').textContent = p.ok ? 'Change' : at < l.length - 1 ? 'Confirm' : solo ? 'Start match' : p.tour ? 'Make the draw' : p.cup ? p.make ? 'Create' : 'Join' : 'Ready'; $('pickMsg').textContent = solo || p.cup ? '' : p.ok ? (p.foeOk ? 'Starting…' : 'Waiting for your opponent to press Ready…') : p.foeOk ? 'Your opponent is ready.' : '';
  },
  back() { const p = this.pick, l = p ? this.steps() : [], i = l.indexOf(p?.step); if (net.on) this.quit(); else if (i > 0) this.turnTo(l[i - 1]); else menu(); },
  heardPick(k) { const p = this.pick; if (!p || !Array.isArray(k) || !who(k[0])) return; p.heard = 1; const ok = k[1] === 1, co = trainer(k[2]) ? k[2] : p.foeCoach; if (p.foe != k[0] || p.foeOk != ok || p.foeCoach != co) { p.foe = k[0]; p.foeOk = ok; p.foeCoach = co; this.showPick(); } },
  picking(dt) {
    const p = this.pick; p.t += dt; p.acc += dt; this.net(net.silence()); if (!net.on || !this.pick) return; if (p.acc > .12) { p.acc = 0; net.send({ n: ++this.n, pk: [p.me, p.ok ? 1 : 0, p.coach] }); }
    if (!p.heard && p.t > 8) $('pickMsg').textContent = 'No answer from your opponent. Both of you should close the page and open it again.'; if (!p.side && p.ok && p.foeOk) this.start(0, this.foeName, p.foe); else step(dt);
  },
  start(side, nick, ch) {
    const other = who(ch) ? ch : PEOPLE[0].id, mine = this.pick?.me || cfg.me, sent = this.pick ? this.n : 0, pk = this.pick; this.pick = null; Object.assign(this, { input: { x: 0, y: 0, guard: null }, rdy: [0, 0], rtt: 0, ack: 0, jit: .02, iv: .035, lag: net.watching ? .4 : .08, wait: [], own: { w: 1, hist: [], ran: new Set(), q: null, blue: null }, n: sent, acc: 0, keys: [], keyN: 0, got: 0, buf: [], off: null, evSeen: 0, foeName: nick, echo: 0, frozen: false, fresh: true, first: true }); evs = []; evN = 0;
    const op = who(other) ? other : PEOPLE[0].id; blue.wear(side ? op : mine); red.wear(side ? mine : op); if (pk) cast(side ? pk.foeCoach : pk.coach, side ? pk.coach : pk.foeCoach); names(); document.body.classList.add('net'); F.forEach((f, i) => $('n' + i).parentNode.classList.toggle('own', i == side)); sound.unlock(); G.paused = false;
    if (!side) newMatch(); else { G.mode = 'fight'; G.phase = 'pre'; G.queue = []; G.shot = null; still(false); wearAll('bow'); place(); corner.play('seat'); G.match = { score: [0, 0], gj: [0, 0], won: [0, 0], round: 1, clock: 120, history: [] }; hud(); show(null); versus(); }
  },
  press(id) {
    this.keys.push([++this.keyN, id]); if (this.keys.length > 4) this.keys.shift(); this.acc = 1; if (!this.mine()) return;
    if (id == 'dash') burst(red); else if (id == 'switch') swap(red); else { const q = press(id, red); if (q) q.kn = this.keyN; }
  },
  // the guest's own athlete answers at once on this phone; the host's word still decides, and wins whenever the two disagree
  mine() { const o = this.own, q = o.q; return G.phase == 'fight' && !!q && !q[2] && !this.frozen && net.silence() < .7 && (!q[1] || o.ran.has(q[1])); },
  heard(d, t) { // compare where the host has us with where we were when we sent that input
    const o = this.own, q = Array.isArray(d.q) && d.q.length == 3 ? d.q.map(v => num(v, 0, 1e9)) : null; o.q = q; if (!q) return; const i = o.hist.findIndex(h => h[0] == q[0]); if (i < 0) return; const h = o.hist[i], f = d.f[1]; o.hist.splice(0, i);
    if (!o.on) return; const ex = num(f[0]) - h[1], ez = num(f[1]) - h[2], e = Math.hypot(ex, ez), k = e > .04 ? .14 * (1 - .04 / e) : 0; if (e > .9) { o.on = false; return; } red.pos.x += ex * k; red.pos.z += ez * k; for (const p of o.hist) { p[1] += ex * k; p[2] += ez * k; }
    red.wind = lerp(red.wind, num(f[6], 0, 100), .08); o.odd = (f[3] < 0 ? -1 : 1) != h[3] ? o.odd || t : 0; if (o.odd && t - o.odd > .45 && !red.move && !red.script) o.on = false;
  },
  adopt(H) { Object.assign(red, { move: null, script: null, stun: 0, down: false, next: null, more: [], sw: 0, dash: 0, cover: null, tell: null, head: H.head, wind: H.wind }); red.pos.set(H.x, 0, H.z); red.vel.set(0, 0, 0); red.a.sgn = H.sgn; red.a.aimAt = null; red.pose = { ...H.P, aim: 0, floor: 0 }; red.settle(); red.fromPose(); Object.assign(red.spr, { x: 0, z: 0, vx: 0, vz: 0, r: 0, vr: 0 }); },
  predict(H, dt) { // returns what to draw for our own athlete
    const o = this.own, I = G.input, live = this.mine(); if (!live) o.on = false; else if (!o.on && o.w >= 1) { o.on = true; o.odd = 0; this.adopt(H); }
    if (o.on) {
      const was = red.kn; control(dt, red, { x: -I.x, y: -I.y, guard: I.guard }); if (red.kn && red.kn !== was) { o.ran.add(red.kn); if (o.ran.size > 40) o.ran.delete(o.ran.values().next().value); }
      const v = red.pos.clone().sub(blue.pos).setY(0), l = v.length() || .01; if (l < .6 && !blue.down) red.pos.addScaledVector(v, (.6 - l) / l); for (let i = 0, n = Math.max(1, Math.ceil(dt / .025)); i < n; i++) red.update(dt / n, blue, true);
      const m = red.move; if (m && !m.done && m.t >= m.mv.impact - .012) { m.done = 1; snd.whoosh(); const mv = m.mv, z = mv.zone, f = red.fwd, side = V3(f.z, 0, -f.x).multiplyScalar(-mv.side * red.a.sgn), at = () => z == 'head' ? blue.a.headPoint() : blue.a.trunkPoint(.35), rel = at().sub(red.pos).setY(0), d = rel.dot(f), lat = Math.abs(rel.dot(V3(f.z, 0, -f.x))); if (m.id != 'cancel' && d > mv.reach[0] * red.a.R - .12 && d < mv.reach[2] * red.a.R && lat < (mv.side ? .5 : .34)) m.contact = () => at().addScaledVector(side, mv.behind ? .03 : z == 'head' ? .10 : .13).addScaledVector(f, mv.behind ? .12 : z == 'head' ? (mv.side ? 0 : -.09) : mv.side ? -.05 : -.15); }
      o.S = { x: red.pos.x, z: red.pos.z, head: red.head, sgn: red.a.sgn, P: red.out, aim: red.out.aim > 0 ? red.a.aimAt : null, wind: red.wind, down: false };
    }
    o.w = clamp(o.w + (o.on ? -dt : dt) / .13); if (!o.S || o.w >= 1) return H; if (o.w <= 0) return o.S; // cross-fade when the lead passes from one to the other
    const S = o.S, near = o.w < .5 ? S : H, flip = p => p.sgn == near.sgn ? p.P : mirrorPose(p.P), a = flip(S), b = flip(H), P = { floor: near.P.floor }; for (const k of PK) P[k] = /yaw$/.test(k) ? a[k] + wrap((b[k] || 0) - (a[k] || 0)) * o.w : lerp(a[k] || 0, b[k] || 0, o.w); return { ...near, x: lerp(S.x, H.x, o.w), z: lerp(S.z, H.z, o.w), head: S.head + wrap((H.head - S.head) / D) * D * o.w, P };
  },
  again() { Object.assign(this, { fresh: true, first: true, evSeen: 0, buf: [], wait: [], off: null }); this.own.on = false; }, // the other phone closed the page and came back into the same match
  quit() { this.pick = null; net.leave(); menu(); online(); },
  /* host */
  host(dt) { // false = hold the match while the other phone is silent
    const quiet = G.phase == 'podium' ? 0 : net.silence(); this.net(quiet); if (!net.on || !G.match) return false; this.acc += dt; if (this.acc > (net.rooms && !net.direct ? .045 : .032)) { this.acc = 0; net.send(this.pack()); } return quiet < 1.5;
  },
  pack() {
    const m = G.match, one = f => { const P = f.out || STANCE, A = f.a.aimAt; return [round(f.pos.x, 3), round(f.pos.z, 3), round(f.head, 3), f.a.sgn, f.down ? 1 : 0, P.floor ? 1 : 0, Math.round(f.wind), ...(P.aim > 0 && A ? [A.x, A.y, A.z].map(v => round(v, 3)) : [0, 0, 0]), ...PK.map(k => round(P[k] || 0, ANG.test(k) ? 1 : 3))]; };
    return { n: ++this.n, ch: [blue.ch, red.ch], t: round(performance.now() / 1000, 3), f: [one(blue), one(red), one(ref)], p: G.phase, r: Math.ceil(G.t), c: round(m.clock, 1), v: [0, 'trunk', 'head'].indexOf(red.guard > 0 && red.gz != 'mid' ? red.gz : red.cover?.z || 0), m: [m.score, m.gj, m.won, m.round], h: m.history.map(h => [h.score[0], h.score[1], h.winner, h.how]), l: Math.round(this.rtt * 1000), e: evs.filter(e => performance.now() - e.at < 3000), x: lights(red, blue), q: [this.ack, red.move ? red.kn || 0 : 0, red.down || red.stun > 0 || red.goto || red.script && !red.script.hop ? 1 : 0] };
  },
  fromGuest(d) {
    if (d.pk) return this.heardPick(d.pk); if (this.pick) return;
    if (Number.isFinite(d.n)) this.ack = d.n;
    this.input.x = num(d.x, -1, 1); this.input.y = num(d.y, -1, 1); this.input.guard = d.g ? 1 : null; if (d.r) this.rdy[1] = 1; if (Number.isFinite(d.e) && d.e > 0) { const r = performance.now() / 1000 - d.e; if (r > 0 && r < 2) this.rtt = this.rtt ? lerp(this.rtt, r, .1) : r; }
    if (this.fresh && Array.isArray(d.k)) { this.fresh = false; this.got = 0; for (const k of d.k) if (T.bout && Array.isArray(k) && Number.isFinite(k[0])) this.got = Math.max(this.got, k[0]); }
    if (Array.isArray(d.k)) for (const k of d.k.slice(-4)) if (Array.isArray(k) && Number.isFinite(k[0]) && k[0] > this.got) { this.got = k[0]; if (k[1] === 'dash') burst(red); else if (k[1] === 'switch') swap(red); else if (Object.hasOwn(MOVES, k[1]) || k[1] === 'double') { const q = press(k[1], red); if (q) q.kn = k[0]; } }
  },
  /* guest */
  fromHost(d) {
    if (d.pk) return this.heardPick(d.pk); if (this.pick) { if (!this.pick.heard || !this.pick.ok || !Array.isArray(d.f) || !Array.isArray(d.ch)) return; this.start(1, this.foeName, d.ch[0]); }
    if (!Array.isArray(d.f) || d.f.length != 3 || !d.f.every(q => Array.isArray(q) && q.length == 10 + PK.length)) return; const now = performance.now() / 1000, t = num(d.t, 0, 1e9), o = t - now, W = !!net.watching; this.echo = t; this.off = this.off === null || Math.abs(o - this.off) > (W ? 3 : 1) ? o : Math.max(o, this.off - .002); this.jit = Math.max(Math.min(W ? 1.2 : .25, this.off - o), this.jit * (W ? .996 : .985)); const gap = this.buf.length ? t - this.buf.at(-1).t : 0; if (gap > 0 && gap < .3) this.iv = lerp(this.iv, gap, .08);
    if (!this.buf.length || t > this.buf.at(-1).t) this.buf.push({ t, f: d.f.map(q => q.map(v => num(v))) }); if (this.buf.length > 30) this.buf.shift();
    if (W) { this.wait.push([t, d]); if (this.wait.length > 60) { this.wait.splice(0, 30); this.first = true; } } else this.word(d, now); // whoever only watches gets words, points and sounds together with the picture, which runs a little later so that a bad line does not cut it
  },
  word(d, now) { // everything in a packet except the bodies
    if (!G.match) return; const M = G.match, two = a => [0, 1].map(i => Math.round(num(a?.[i], 0, 999))); if (Array.isArray(d.m)) { const key = JSON.stringify(d.m); Object.assign(M, { score: two(d.m[0]), gj: two(d.m[1]), won: two(d.m[2]), round: Math.round(num(d.m[3], 1, 3)) }); if (key != this.mk) { this.mk = key; hud(); } } M.clock = num(d.c, 0, 600); this.rtt = num(d.l, 0, 5000) / 1000; this.hot = num(d.x, 0, 1023) | 0; if (this.own.on && (d.v === 1 || d.v === 2)) { const z = d.v == 2 ? 'head' : 'trunk'; if (red.guard > 0) red.told = { z, t: G.now + .12 }; else red.cover = { z, t: .12 }; }
    if (Array.isArray(d.h)) M.history = d.h.slice(0, 3).map((h, i) => ({ round: i + 1, score: two(h), winner: h?.[2] ? 1 : 0, how: Object.hasOwn(HOW, h?.[3]) ? h[3] : 'pts' }));
    if (['pre', 'fight', 'break', 'count', 'over', 'rest', 'podium'].includes(d.p) && d.p != G.phase) { G.phase = d.p; if (d.p == 'rest') { this.rdy[1] = 0; restUI(); } else if (!$('rest').hidden) show(null); } if (d.p == 'rest') $('restT').textContent = Math.round(num(d.r, 0, 60));
    this.heard(d, now);
    if (this.first) { this.first = false; if (d.p != 'pre' && Array.isArray(d.e)) { this.evSeen = Math.max(0, ...d.e.map(e => num(e?.[0], 0, 1e9))); wearAll(d.p == 'rest' || d.p == 'podium' ? 'bow' : 'match'); corner.play(d.p == 'rest' ? 'rest' : 'seat'); G.shot = d.p == 'rest' ? 'rest' : null; $('vs').hidden = true; if (d.p == 'podium' && G.match.won.some(w => w > 1)) ended(G.match.won[1] > 1 ? 1 : 0); } }
    if (Array.isArray(d.e)) for (const e of d.e.slice(-14)) if (Array.isArray(e) && Number.isFinite(e[0]) && e[0] > this.evSeen) { this.evSeen = e[0]; this.event(e); }
  },
  event([, k, a, b, c]) {
    const s = v => typeof v == 'string' ? v.slice(0, 80) : ''; if (k == 'say') say(s(a), s(b), ['b', 'r', 'go', 'count'].includes(c) ? c : ''); else if (k == 'pop') pop(a ? 1 : 0, s(a === undefined ? '' : b), s(c)); else if (k == 'cor' && ['gear', 'out', 'rest', 'seat'].includes(a)) { corner.play(a); G.shot = a == 'seat' ? null : a; G.shotT = 0; } else if (k == 'cut') G.shot = null; else if (k == 'dress' && ['match', 'bow', 'dobok'].includes(a)) wearAll(a); else if (k == 'hit' && ['head', 'trunk', 'punch'].includes(b)) reading(a ? 1 : 0, b, Math.round(num(c, -99, 99))); else if (k == 'end') ended(a ? 1 : 0);
    else if (k == 'snd' && ['hit', 'whoosh', 'beep', 'tick', 'buzz', 'voice', 'cheer', 'shout', 'foul'].includes(a)) { if (a == 'voice') { if (['go', 'stop', 'foul'].includes(b)) snd.voice(b); } else if (a != 'whoosh' || b !== 1 || !this.own.on) snd[a](num(b, 0, 2), !!c); }
  },
  guest(dt) {
    this.net(G.phase == 'podium' ? 0 : net.silence()); if (!net.on) return; this.acc += dt; if (this.acc > .04) { this.acc = 0; const I = G.input; this.own.hist.push([++this.n, red.pos.x, red.pos.z, red.a.sgn]); if (this.own.hist.length > 60) this.own.hist.shift(); net.send({ n: this.n, x: round(-I.x, 2), y: round(-I.y, 2), g: I.guard ? 1 : 0, k: this.keys, r: this.rdy[1], e: this.echo }); } // red stands on the right, so the stick is turned round
    const B = this.buf; if (!B.length) return; const W = net.watching, t = performance.now() / 1000 + this.off - (this.lag += ((W ? clamp(this.iv * 2.2 + this.jit * 1.2, .35, 1.5) : clamp(this.iv * 1.1 + this.jit, .045, .26)) - this.lag) * Math.min(1, dt * (W ? .5 : 1.5))); while (this.wait.length && this.wait[0][0] <= t) this.word(this.wait.shift()[1], performance.now() / 1000); while (B.length > 2 && B[1].t <= t) B.shift(); const a = B[0], b = B[1] || a, u = b === a ? 1 : clamp((t - a.t) / (b.t - a.t || 1));
    const at = i => { const p = a.f[i], q = b.f[i], same = p[3] === q[3], near = u < .5 ? p : q, P = { floor: near[5] }; PK.forEach((k, j) => { j += 10; P[k] = same ? /yaw$/.test(k) ? p[j] + wrap(q[j] - p[j]) * u : lerp(p[j], q[j], u) : near[j]; }); P.pt = near[10 + PK.indexOf('pt')]; return { x: lerp(p[0], q[0], u), z: lerp(p[1], q[1], u), head: p[2] + wrap((q[2] - p[2]) / D) * D * u, sgn: near[3] < 0 ? -1 : 1, down: !!near[4], wind: clamp(lerp(p[6], q[6], u), 0, 100), P, aim: P.aim > 0 ? V3(...near.slice(7, 10)) : null }; };
    const draw = (f, H, i) => { f.pos.set(H.x, 0, H.z); f.head = H.head; f.a.sgn = H.sgn; f.down = H.down; f.wind = H.wind; f.out = H.P; f.a.aimAt = H.aim; f.a.root.copy(f.pos); f.a.heading = f.head; f.a.look = G.phase == 'podium' || G.shot && i < 2 ? null : i == 2 ? blue.pos.clone().add(red.pos).multiplyScalar(.5).setY(1.2) : F[1 - i].a.headPoint(); f.a.solve(H.P, dt); };
    draw(blue, at(0), 0); const o = this.own, H = this.predict(at(1), dt); if (H !== o.S) { const k = o.on && { pos: red.pos.clone(), head: red.head, wind: red.wind, sgn: red.a.sgn, aim: red.a.aimAt }; draw(red, H, 1); if (k) { red.pos.copy(k.pos); red.head = k.head; red.wind = k.wind; red.a.sgn = k.sgn; red.a.aimAt = k.aim; } } draw(ref, at(2), 2);
  },
  net(q) { if (T.bout) return cups.line(q); const bad = q > 1.5; if (bad != this.frozen) { this.frozen = bad; $('netBad').hidden = !bad; } if (q > 20) this.over('The connection to your opponent was lost.'); },
  over(msg) { this.pick = null; $('netBad').hidden = true; net.leave(); menu(); online(msg); },
};
// one side opens a room and passes on its number (or the ready link); the other types it
let netNote = ''; const FULL = 'This room already has two players. Create another room.', named = () => { const n = $('name').value.replace(/\s+/g, ' ').trim().slice(0, 18); if (!n) { $('pickMsg').textContent = 'Write your name first.'; $('name').focus(); return false; } cfg.nick = n; save(); return true; }, linkCode = (new URLSearchParams(location.search).get('room') || '').replace(/\D/g, '').slice(0, 5);
const nick = () => who(cfg.me).name, digits = v => v.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/\D/g, '').slice(0, 5);
function online(msg = '') { show('net'); netNote = msg; roster(); }
function meet(code, host) {
  netNote = ''; sound.unlock(); window.SCREEN.full();
  net.room(code, host, { nick: nick(), ch: cfg.me }, { list: roster, begin: (...a) => remote.begin(...a), data: d => net.side ? remote.fromHost(d) : remote.fromGuest(d), left: () => G.phase == 'podium' || remote.over('Your opponent left the match.') }).then(roster).catch(() => { netNote = 'This browser cannot play online. Try an up-to-date Safari or Chrome.'; net.close(); roster(); }); roster(); [4000, 9000, 20000].forEach(t => setTimeout(roster, t));
}
const shareLink = async (b, text, url) => { try { if (navigator.share) await navigator.share({ title: document.title, text, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied ✓'; } } catch { } };
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
function roster() {
  if ($('net').hidden || net.on) return; const box = $('netList'), m = $('netMsg'), wait = (performance.now() - (net.since || 0)) / 1000; m.className = '';
  if (net.state == 'full') { net.close(); netNote = FULL; }
  if (net.state == 'idle') {
    m.textContent = netNote; if (netNote) m.className = 'bad'; if (box.dataset.v == 'start') return; box.dataset.v = 'start';
    let code = net.host ? '' : net.code || linkCode; const cells = el('div', { id: 'code' }), draw = () => { cells.replaceChildren(...[0, 1, 2, 3, 4].map(i => el('i', { textContent: code[i] || '' }))); cells.setAttribute('aria-label', 'Room number ' + code); };
    const go = () => { if (code.length == 5 && code[0] == '9') remote.enlist(code, false); else if (code.length == 5) meet(code, false); else { m.textContent = 'A room number has 5 digits.'; m.className = 'bad'; } }, type = k => { if (k == '⌫') code = code.slice(0, -1); else if (k == 'Join') return go(); else if (code.length < 5) code += k; draw(); }; roster.type = type;
    const keys = el('div', { id: 'keys' }, ...['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0', 'Join'].map(k => { const b = el('button', { textContent: k }); if (k == 'Join') { b.id = 'join'; b.className = 'yes'; } if (k == '⌫') b.setAttribute('aria-label', 'Delete'); b.addEventListener('click', () => type(k)); return b; })); draw();
    const make = el('button', { textContent: 'Create a room', className: 'main', id: 'make' }), make2 = el('button', { textContent: 'Create a tournament', className: 'main alt', id: 'make2' }); make2.addEventListener('click', () => remote.enlist(String(90000 + crypto.getRandomValues(new Uint32Array(1))[0] % 10000), true)); make.addEventListener('click', () => meet(net.host && net.code || String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 80000), true)); // numbers from 90000 are tournaments
    box.replaceChildren(el('div', { className: 'two' }, make, make2), el('h3', { textContent: 'Or type a room or tournament number' }), cells, keys); return;
  }
  const stuck = !net.live && wait > 8, late = net.live && !net.host && wait > 8; m.className = net.live && !late ? 'ok' : stuck || late ? 'bad' : '';
  m.textContent = net.live ? net.host ? 'Room ready. Waiting for your opponent…' : late ? 'Room not found yet. Check the number, and that your friend still has the room open.' : 'Looking for the room…' : stuck ? 'Could not connect. Check your internet or try another network.' : 'Connecting…';
  const v = 'wait' + net.code + net.host; if (box.dataset.v == v) return; box.dataset.v = v; const back = el('button', { textContent: 'Cancel' }); back.addEventListener('click', () => { net.close(); netNote = ''; roster(); });
  const num = el('b', { textContent: net.code, className: 'code'}); if (!net.host) return box.replaceChildren(el('div', {}, num, back));
  const url = location.origin + location.pathname + '?room=' + net.code, sh = el('button', { textContent: 'Share room link', className: 'yes' }); sh.addEventListener('click', () => shareLink(sh, 'Join my taekwondo match. Room ' + net.code, url));
  box.replaceChildren(el('div', {}, num, back), sh, el('p', { textContent: 'Your friend opens the game and types this number, or uses your link. Stay on this screen until they join.' }));
}

/* ---------- input ---------- */
const st = $('stick'), nub = $('nub'); let sid = null;
const mv = e => { const r = st.getBoundingClientRect(), R0 = st.offsetWidth / 2, [px, py] = window.SCREEN.at(e), [cx, cy] = window.SCREEN.at({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); let x = (px - cx) / (R0 * .7), y = (py - cy) / (R0 * .7); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = `translate(${x * R0 * .55}px,${y * R0 * .55}px)`; const m = Math.min(1, l); if (m > .85 && !st.out && performance.now() - st.t0 < 130) burst(); if (m > .85) st.out = 1; if (m < .35) { st.out = 0; st.t0 = performance.now(); } G.input.x = Math.abs(x) < .22 ? 0 : x; G.input.y = Math.abs(y) < .3 ? 0 : y; };
const swap = (f = blue) => { if (G.mode == 'train') return life.swap(); if (G.mode != 'fight' || G.paused) return; if (net.on && net.side && f === blue) return remote.press('switch'); if (G.phase == 'fight') f.sw = .35; };
const burst = (f = blue) => { if (G.mode == 'train') return life.burst(); if (net.on && net.side && f === blue) return remote.press('dash'); if (G.phase == 'fight' && !f.busy && f.dash <= 0 && f.wind > 6) { f.dash = .24; f.spend(3); } }; // quick flick = one fast hop
st.addEventListener('pointerdown', e => { sid = e.pointerId; st.t0 = performance.now(); st.out = 0; st.setPointerCapture(sid); mv(e); e.preventDefault(); }); st.addEventListener('pointermove', e => e.pointerId === sid && mv(e));
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(t, () => { sid = null; G.input.x = G.input.y = 0; nub.style.transform = ''; });
document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 130); press(b.dataset.k); }));
$('swap').addEventListener('pointerdown', e => { e.preventDefault(); const b = e.currentTarget; b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 130); swap(); });
for (const gd of document.querySelectorAll('#pad [data-g]')) { gd.addEventListener('pointerdown', e => { e.preventDefault(); gd.setPointerCapture(e.pointerId); G.input.guard = 1; gd.classList.add('dn'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) gd.addEventListener(t, () => { G.input.guard = null; gd.classList.remove('dn'); }); }
document.addEventListener('contextmenu', e => e.target.closest('#pad') && e.preventDefault()); document.addEventListener('touchmove', e => e.target.closest('#pad') && e.preventDefault(), { passive: false }); document.addEventListener('dblclick', e => e.preventDefault());
const KEY = { KeyJ: 'dollyo', KeyK: 'cut', KeyL: 'dwichagi', KeyH: 'jireugi', KeyN: 'dollyoF', KeyU: 'dollyoHead', KeyY: 'bakkeso', KeyI: 'naeryo', KeyO: 'huryeo', KeyC: 'cancel', KeyT: 'aphuryeo', KeyG: 'dolgaeHead', KeyM: 'dolgae', KeyB: 'shovel', KeyF: 'double' }, held = new Set(), ax = () => { const h = c => held.has(c) ? 1 : 0; G.input.x = Math.max(h('ArrowRight'), h('KeyD')) - Math.max(h('ArrowLeft'), h('KeyA')); G.input.y = Math.max(h('ArrowDown'), h('KeyS')) - Math.max(h('ArrowUp'), h('KeyW')); G.input.guard = h('KeyE') || h('Space') || null; };
addEventListener('keydown', e => { if (!$('net').hidden && $('code')) { const k = digits(e.key.length == 1 ? e.key : '') || { Backspace: '⌫', Enter: 'Join' }[e.key]; if (k && !(e.key == 'Enter' && e.target.closest('button'))) { roster.type(k); e.preventDefault(); } return; } if (G.mode != 'fight' && G.mode != 'train') return; if (KEY[e.code] && !e.repeat) press(KEY[e.code]); if (e.code == 'KeyQ' && !e.repeat) swap(); if (/^(Arrow|Key[WASDE]|Space)/.test(e.code) && !e.target.closest('.panel')) { if (!e.repeat && /^(Arrow|Key[WASD])/.test(e.code)) { if (held.l == e.code && performance.now() - held.t < 240) burst(); held.l = e.code; held.t = performance.now(); } held.add(e.code); ax(); e.preventDefault(); } if (e.code == 'Escape') pause(!G.paused); });
canvas.addEventListener('pointerdown', () => { if (G.skip && !net.on && !G.paused && G.mode == 'fight') G.skip(); }); addEventListener('keyup', e => { held.delete(e.code); if (G.mode == 'fight' || G.mode == 'train') ax(); }); addEventListener('blur', () => { held.clear(); ax(); });
const pause = p => { if (G.mode == 'train') return; $('quit').textContent = T.bout && !T.bout.off ? 'Leave tournament' : 'Leave match'; if (net.on || T.bout && !T.bout.off) { if (G.phase != 'rest' && G.phase != 'podium') show(p ? 'paused' : null); return; } if (G.mode != 'fight' || G.phase == 'rest' || G.phase == 'podium') return; G.paused = p; show(p ? 'paused' : null); };
document.addEventListener('visibilitychange', () => document.hidden && !net.on && pause(true));
const menu = () => { cups.clear(); if (net.on) net.leave(); remote.pick = null; document.body.classList.remove('net'); $('vs').hidden = true; blue.wear(cfg.me); red.wear(cfg.op); cast(cfg.coach, cfg.opCoach); menu.idle(); dress('dobok'); names(); card(); life?.leave(); show('menu'); life?.stand(); };
menu.idle = () => { G.mode = 'menu'; G.match = null; G.phase = 'idle'; G.queue = []; G.shot = null; G.skip = null; G.paused = false; G.dist = 0; still(true); blue.reset(0, -.55, -Math.PI / 2); red.reset(0, .55, -Math.PI / 2); F.forEach(f => f.plant()); corner.play('line'); };
const names = () => board();
const click = (id, f) => $(id).addEventListener('click', f);
click('go', () => remote.solo()); click('again', newMatch); click('pauseB', () => pause(true)); click('resume', () => pause(false)); click('quit', () => T.bout ? cups.leave() : net.on ? remote.quit() : menu()); click('home', () => T.bout ? cups.exit() : document.body.classList.contains('net') ? remote.quit() : menu()); click('skip', () => { if (!net.on) return endRest(); remote.rdy[net.side] = 1; $('skip').disabled = true; $('skip').textContent = 'Waiting for opponent…'; }); click('rulesB', () => show('rules')); click('rulesX', () => show('menu')); click('howB', () => show('how')); click('howX', () => show('menu')); click('netB', () => online()); click('netX', () => { net.exit(); show('menu'); });
const face = p => { const i = p.name.lastIndexOf(' '); return `<button data-c="${p.id}" aria-label="${p.name}"><img src="ph_${p.id}.webp" alt="">` + (p.kg ? `<b>${p.name.slice(0, i)}<br>${p.name.slice(i + 1)}</b><small>${kilos(p.id)}</small>` : `<b><em>${p.name.split(' ')[0]}</em>${p.name.slice(p.name.indexOf(' ') + 1)}</b>`) + '</button>'; };
for (const [k, foe] of [['', 0], ['2', 1]]) { $('athletes' + k).innerHTML = PEOPLE.map(p => face(p)).join(''); $('coaches' + k).innerHTML = COACHES.map(c => face(c)).join(''); for (const id of ['athletes', 'coaches']) $(id + k).addEventListener('click', e => { const b = e.target.closest('button'); if (b) remote.choose(b.dataset.c, foe); }); }
click('ready', () => remote.ready()); $('name').addEventListener('input', () => { if (remote.pick?.cup) remote.showPick(); }); $('name').addEventListener('keydown', e => { e.stopPropagation(); if (e.key == 'Enter') { e.target.blur(); remote.ready(); } }); click('pickX', () => remote.back()); $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) remote.turnTo(b.dataset.t); });
click('setB', () => show('set')); click('setX', () => show('menu'));
click('labB', () => { G.mode = 'lab'; still(false); ref.a.group.visible = false; dress('match'); sound.unlock(); show('lab'); labSet(lab.id); }); click('labX', menu);
const SHORT = { dollyoHead: 'Dollyo head', bakkeso: 'Bakkeso', naeryo: 'Naeryo', huryeo: 'Hoechuk', aphuryeo: 'Ap hurigi', scorpion: 'Scorpion', dolgaeHead: 'Dolgae head', dollyo: 'Dollyo back', dollyoF: 'Dollyo front', cut: 'Push', dwichagi: 'Dwi Chagi', dolgae: 'Dolgae body', shovel: 'Shovel dollyo', jireugi: 'Punch', cancel: 'Cancel', c4: COMBO.c4[3], c1: COMBO.c1[3], c2: COMBO.c2[3], c3: COMBO.c3[3] };
$('labList').innerHTML = Object.entries(SHORT).map(([k, n]) => `<button data-m="${k}">${n}</button>`).join(''); $('labList').addEventListener('click', e => e.target.dataset.m && labSet(e.target.dataset.m));
$('labSp').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; lab.sp = +b.dataset.v; lab.play = true; [...$('labSp').children].forEach(x => x.setAttribute('aria-pressed', x == b)); });
$('labScrub').addEventListener('input', e => { lab.play = false; lab.wait = 0; lab.t = e.target.value / 100 * lab.anim.dur; }); $('labScrub').addEventListener('change', () => { });
canvas.addEventListener('pointerdown', e => { if (G.mode == 'lab') { lab.drag = [window.SCREEN.at(e)[0], lab.yaw]; canvas.setPointerCapture(e.pointerId); } }); canvas.addEventListener('pointermove', e => { if (lab.drag) lab.yaw = lab.drag[1] - (window.SCREEN.at(e)[0] - lab.drag[0]) * .5; }); canvas.addEventListener('pointerup', () => lab.drag = null); canvas.addEventListener('pointercancel', () => lab.drag = null);
const val = b => { try { return JSON.parse(b.dataset.v); } catch { return b.dataset.v; } }; arena.light();
for (const [id, key] of [['lvl', 'level'], ['len', 'secs'], ['fin', 'final']]) { const g = $(id), up = () => [...g.children].forEach(b => b.setAttribute('aria-pressed', val(b) === cfg[key])); g.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cfg[key] = val(b); up(); save(); } }); up(); }
const mutes = () => { sound.mute(!!cfg.mute); for (const id of ['mute', 'mute2']) { $(id).setAttribute('aria-pressed', !!cfg.mute); $(id).textContent = cfg.mute ? 'Sound off' : 'Sound on'; } }; for (const id of ['mute', 'mute2']) click(id, () => { cfg.mute = !cfg.mute; save(); mutes(); }); mutes();
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => sound.unlock(), true); // phones allow sound only after the first touch
document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));
cups = cupGame({ R, G, F, T, net, remote, corner, el, cfg, who, cast, names, show, newMatch, hud, finish, scene, Fighter, POSE, full, confetti, sound, menu, dress: wearAll, share: shareLink, idle: () => { cups.clear(); menu.idle(); wearAll('dobok'); }, fresh: () => { evs = []; evN = 0; remote.n = 0; } });
menu(); const kept = cup.stored(); if (kept && (!linkCode || linkCode == kept.code)) cups.back(kept); else if (linkCode.length == 5) online(); R.arena = arena; { let n = 0; await R.load([...new Set(['ref', 'mohammed', ...[cfg.me, cfg.op].filter(id => trainer(id) || !own.who(id)), cfg.coach, cfg.opCoach])], () => window.SCREEN.part(++n / 7)); } arena.light(); resize(); arena.shine(); ground(); R.render(scene, cam); $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 600); window.game = { POSE, fire, tangle, hangsOn, cup, cups, T,  tune, sound, cast, resize, versus, menuShow: show, corner, R, cam, net, remote, online, G, F, ref, cfg, lab, step, tickAll, press, swap, hud, reading, newMatch, menu, labSet, labStep, camera, knockDown, foul, finish, render: () => { ground(); R.render(scene, cam); } };
if (!/[?&]test/.test(location.search)) requestAnimationFrame(frame); else { resize(); }
// The new scoreboard: pictures, who is who, and a flash when points are given
document.fonts?.load('700 20px Hud').then(() => board()).catch(() => {});
function board() { F.forEach((f, i) => { let t = title(i); const n = $('n' + i), w = t.split(' '); if (w.length > 2 && letters(t) > 14) t = w[0] + ' ' + w.at(-1); n.textContent = t; n.style.setProperty('--w', (letters(t) + .1).toFixed(2)); const ch = who(f.ch) ? f.ch : 'ahmed'; const kit = i ? 'red' : 'blue'; $('p' + i).src = own.who(ch) ? own.portrait(ch, kit) : `port_${ch}_${kit}.webp`; const side = T.bout ? T.bout.side : net.on ? net.side : 0; $('t' + i).textContent = T.bout?.watch ? '' : i == side ? 'YOU' : net.on ? 'ONLINE' : 'CPU'; }); }
// Tournament against the computer. Where the online tournament is asked, this one answers while it is running
const club = cups, off = tour({ life: () => life, own, G, F, T, remote, el, cfg, who, build, cast, names, show, newMatch, sound, menu, people: () => PEOPLE, coaches: COACHES, idle: () => { club.clear(); menu.idle(); wearAll('dobok'); }, podium: l => club.podium(l) });
const lifes = () => !!T.bout?.life; cups = Object.create(club, { exit: { value: () => lifes() ? life.exit() : off.on ? off.exit() : club.exit() }, leave: { value: () => lifes() ? life.exit() : off.on ? off.leave() : club.leave() }, ended: { value: w => lifes() ? life.ended(w) : T.bout?.off ? off.ended(w) : club.ended(w) }, clear: { value: () => { off.clear(); club.clear(); } } });
click('tourB', () => { sound.unlock(); off.open(); });
// The main menu: the player's own athlete stands beside the buttons, or Ahmed Moosa until there is one
function card() { const c = life?.card(), d = c || who(cfg.me); $('meName').textContent = d.name; $('meInfo').textContent = c ? c.info : d.belt ? d.belt + ' belt' : beltOf(d) ? 'Black belt · ' + beltOf(d) : 'Black belt'; $('meBelt').style.background = c?.colour || d.hue || '#15161a'; $('careerS').textContent = life?.text() || 'Start as a white belt'; }
life = career({ G, T, F, R, own, sound, POSE, full, el, scene, Fighter, arena, camAt, build, cast, names, show, newMatch, pop, say, control, trainer, confetti, menu, card, busy: () => net.on || !!remote.pick || !!cups.stage || off.on, tour: () => off, idle: () => { off.clear(); club.clear(); menu.idle(); wearAll('dobok'); } }); Object.assign(window.game, { off, own, life });
card(); life.stand();
// online: how good the line is, under the clock
{ const line = el('span', { id: 'line' }); $('hud').append(line); const info = el('p', { id: 'pace' }); $('paused').append(info); setInterval(() => { const on = net.on && G.mode == 'fight' && !T.bout?.off && !net.watching; line.hidden = !on; info.textContent = `Speed ${speed.fps || 60} fps · Sharpness ${Math.round(ratio * 100)}%`; if (!on) return; const ms = Math.round(remote.rtt * 1000), q = net.silence() > .6 ? 'bad' : !ms || ms < 110 ? 'good' : ms < 220 ? 'fair' : 'bad'; line.className = q; line.textContent = `${net.direct ? 'Direct' : 'Relay'}${ms ? ` ${ms} ms` : ''} · ${speed.fps || 60} fps`; }, 700); }
// the menus' new look
{ const { dressMenus } = await import('./menus.js'); dressMenus({ $, remote, who, trainer, kilos, F, corner, show, own, PEOPLE, GROUPS, groupOf, beltOf }); }
