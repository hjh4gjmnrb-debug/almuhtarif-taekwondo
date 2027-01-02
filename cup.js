// Online tournament for 3 to 32 people in one sitting. Everyone sits in one shared channel; one phone, the director, keeps the bracket and everyone has a copy.
// If the director disappears the next player in the list takes over, so the tournament goes on. Everything received is untrusted and checked in `clean`.
import { Relay, RELAYS, lock, rid, txt } from './net.js';
const BOTS = Object.entries(globalThis.ATHLETE?.chars || {}).filter(([, c]) => c.name && !c.made).map(([id]) => id); if (!BOTS.length) BOTS.push('ahmed');
export const GRACE = 30; // seconds a player may be away in one match, all absences together
const now = () => performance.now() / 1000, PLAY = ['lobby', 'play', 'done'], HOWS = ['pts', 'time', 'left'], STORE = 'tkd2cup', okId = v => typeof v == 'string' && /^[0-9a-z]{3,20}$/.test(v), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

/* ---------- the draw and the bracket, without any network ---------- */
// how many athletes, computer athletes and byes a number of people makes
// Only an odd number gets one computer athlete; everything that is missing up to 4, 8, 16 or 32 are byes.
export const SIZES = [4, 8, 16, 32], plan = n => { const bot = n % 2, all = n + bot; return { bot, all, byes: SIZES.find(s => s >= all) - all }; };
export function draw(ids, rnd = Math.random) { // ids: people, with 'bot' added when the number is odd
  const l = [...ids]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  // the first round has `half` places: in `n` of them two athletes fight, in the others one has a bye. The fights are spread evenly over the bracket, and the computer never has a bye.
  const half = SIZES.find(s => s >= l.length) / 2, n = l.length - half, k = l.indexOf('bot'); if (k >= n * 2) [l[k], l[0]] = [l[0], l[k]];
  const turn = s => { let r = 0; for (let b = 1; b < half; b *= 2) { r = r * 2 + s % 2; s >>= 1; } return r; }, fights = Array.from({ length: half }, (_, i) => turn(i)).slice(0, n).sort((a, b) => a - b);
  const M = [], m = (id, a, b) => { M.push({ id, a: a[0], b: b[0], fa: a[1], fb: b[1], w: null, h: null }); return [null, id]; }, name = (size, i) => ({ 16: 't', 8: 'r', 4: 'q', 2: 's' })[size] + i; let j = n * 2;
  let row = Array.from({ length: half }, (_, s) => { const i = fights.indexOf(s); return i < 0 ? [l[j++], null] : m(name(half, i + 1), [l[i * 2], null], [l[i * 2 + 1], null]); });
  while (row.length > 1) { const c = row.length / 2; row = Array.from({ length: c }, (_, i) => m(c > 1 ? name(c, i + 1) : 'f', row[i * 2], row[i * 2 + 1])); }
  return fill(M);
}
export function fill(M, out = () => false) { // winners move on; whoever left loses without a match
  for (const m of M) { for (const k of ['a', 'b']) if (!m[k] && m['f' + k]) m[k] = M.find(x => x.id == m['f' + k])?.w || null; if (m.a == 'bot' && m.b) [m.a, m.b] = [m.b, m.a]; if (m.a && m.b && !m.w && (out(m.a) || out(m.b))) { m.w = out(m.a) ? m.b : m.a; m.h = 'left'; } }
  return M;
}
export const places = M => { const lose = m => m.w == m.a ? m.b : m.a, g = i => M.find(m => m.id == i), f = g('f'); return f?.w ? [f.w, lose(f), lose(g('s1')), lose(g('s2'))] : null; };

/* ---------- the shared channel ---------- */
const BOUT = /^(t([1-9]|1[0-6])|r[1-8]|q[1-4]|s[12]|f)$/;
function clean(s) { // a bracket from another phone, or null
  if (!s || !int(s.e, 0, 1e6) || !int(s.v, 0, 1e9) || !okId(s.d) || !SIZES.includes(s.size) || !PLAY.includes(s.st) || !Array.isArray(s.P) || s.P.length > 33 || !Array.isArray(s.M) || s.M.length > 31) return null;
  const P = s.P.map(p => okId(p?.id) && { id: p.id, n: txt(p.n, 18) || 'Player', c: txt(p.c, 20), k: txt(p.k, 20), x: p.x ? 1 : 0, o: p.o ? 1 : 0 }), has = v => P.some(p => p.id === v) ? v : null; if (P.some(p => !p)) return null;
  const M = s.M.map(m => BOUT.test(m?.id) && { id: m.id, a: has(m.a), b: has(m.b), fa: BOUT.test(m.fa) ? m.fa : null, fb: BOUT.test(m.fb) ? m.fb : null, w: m.w && (m.w === m.a || m.w === m.b) ? has(m.w) : null, h: HOWS.includes(m.h) ? m.h : null }); if (M.some(m => !m)) return null;
  return { e: s.e, v: s.v, d: s.d, own: okId(s.own) ? s.own : s.d, size: s.size, st: s.st, secs: s.secs === 60 ? 60 : 120, P, M };
}
export const cup = {
  on: false, code: '', id: '', card: null, S: null, seen: new Map(), relays: [], echo: -99, since: 0, okAt: 0, res: {}, away: {}, live: null, at: null, look: null, cb: () => { }, lines: null,
  // card: { n: name, c: athlete, k: coach }; opts for the creator: { size, secs }
  async join(code, card, cb, opts, back) {
    this.close(); const run = this.run = rid(); Object.assign(this, { code, card, cb, id: back?.id || rid(), S: back?.S ? clean(back.S) : null, res: back?.res || {}, away: back?.away || {}, live: back?.live || null, seen: new Map(), echo: -99, okAt: 0, on: true, since: now(), at: null, gone: false, full: false }); // `live`: the match this phone was running when the page closed
    if (opts) this.S = { e: 0, v: 1, d: this.id, own: this.id, size: opts.size || 8, st: 'lobby', secs: opts.secs, P: [{ id: this.id, ...card, x: 0, o: 0 }], M: [] };
    const L = await lock('cup|' + code); if (this.run != run) return; this.lock = L; this.relays = RELAYS.map(u => new Relay(u, L.base + 'c', d => this.open(d, run), () => { if (this.run == run) { this.beat(); this.cb(); } })); this.clock = setInterval(() => this.tick(), 1000); this.save(); this.cb();
  },
  async open(d, run) { const o = await this.lock.open(d); if (o && this.run == run && okId(o.id)) this.hear(o); },
  async post(o) { const L = this.relays; if (!L.length) return; const p = await this.lock.seal({ ...o, id: this.id }); for (const r of L) r.publish(this.lock.base + 'c', p); },
  ok() { return now() - this.echo < 4.5; }, // our own words come back to us: the line is fine
  get boss() { return !!this.S && this.S.d === this.id; },
  who(id) { return this.S?.P.find(p => p.id === id); },
  alive(id, s = 5) { return id === this.id || now() - (this.seen.get(id)?.t ?? -99) < s; },
  beat() { const S = this.S, r = S ? Object.entries(this.res).filter(([m]) => S.M.some(x => x.id == m && !x.w)).map(([m, v]) => [m, ...v]) : []; this.post({ t: 'hb', ...this.card, e: S?.e ?? -1, v: S?.v ?? -1, m: this.at, l: this.look, r }); },
  hear(o) {
    if (o.id === this.id) { if (o.t == 'hb') { if (!this.ok()) this.okAt = now(); this.echo = now(); } return; }
    if (o.t == 'hb') {
      const was = this.seen.get(o.id); this.seen.set(o.id, { t: now(), n: txt(o.n, 18), c: txt(o.c, 20), k: txt(o.k, 20), m: txt(o.m, 3), l: txt(o.l, 3), away: was?.away || 0 }); if (this.seen.size > 90) this.seen.delete(this.seen.keys().next().value);
      if (this.boss) { this.admit(o); if (Array.isArray(o.r)) for (const q of o.r.slice(0, 31)) if (Array.isArray(q)) this.score(q[0], q[1], q[2], o.id); if (!(o.e === this.S.e && o.v === this.S.v)) this.tell(); }
    } else if (o.t == 'st') { const s = clean(o.S); if (s && this.newer(s)) { this.S = s; this.gone = false; this.save(); this.cb(); } }
    else if (o.t == 'bye') { this.seen.delete(o.id); if (this.boss) this.drop(o.id); else if (this.S?.d === o.id) { this.left = o.id; this.elect(); } }
  },
  newer(s) { const S = this.S; return !S || s.e > S.e || s.e == S.e && (s.d === S.d ? s.v > S.v : s.d < S.d); },
  tell() { const t = now(); if (t - (this.told || -9) < .25) { if (!this.later) this.later = setTimeout(() => { this.later = 0; this.tell(); }, 300); return; } this.told = t; if (this.boss) this.post({ t: 'st', S: this.S }); },
  change(f) { f(this.S); this.S.v++; fill(this.S.M, id => !!this.who(id)?.o); if (this.S.st == 'play' && places(this.S.M)) this.S.st = 'done'; this.save(); this.tell(); this.cb(); },
  /* the director's work */
  admit(o) { const S = this.S; if (S.st != 'lobby') return; const p = this.who(o.id), q = { id: o.id, n: txt(o.n, 18) || 'Player', c: txt(o.c, 20), k: txt(o.k, 20), x: 0, o: 0 }; if (!p && S.P.length < S.size) this.change(s => s.P.push(q)); else if (p && (p.n != q.n || p.c != q.c || p.k != q.k)) this.change(() => Object.assign(p, q)); },
  drop(id) { const S = this.S, p = this.who(id); if (!p || p.o || S.st == 'done') return; this.change(s => { if (s.st == 'lobby') s.P = s.P.filter(x => x !== p); else p.o = 1; }); },
  resize(n) { if (this.boss && this.S.st == 'lobby' && this.S.P.length <= n) this.change(s => s.size = n); },
  start() { const S = this.S, n = S?.P.length; if (!this.boss || S.st != 'lobby' || n < 3) return; const r = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32; this.change(s => { if (n % 2) s.P.push({ id: 'bot', n: 'Computer', c: BOTS[Math.floor(r() * BOTS.length)], k: 'raheem', x: 1, o: 0 }); s.M = draw(s.P.map(p => p.id), r); s.st = 'play'; }); },
  score(m, w, h, from) { const x = this.S.M.find(q => q.id === m); if (!x || x.w || !x.a || !x.b || w !== x.a && w !== x.b || from !== x.a && from !== x.b) return; this.change(() => { x.w = w; x.h = HOWS.includes(h) ? h : 'pts'; }); },
  tick() {
    this.beat(); if (!this.S) return this.cb(); const t = now();
    if (!this.boss) { this.reclaim(); this.elect(); } else if (this.ok() && t - this.okAt > 6) { // only while our own line is fine
      if (this.S.st == 'lobby') { const gone = this.S.P.find(p => p.id !== this.id && !this.alive(p.id, 45)); if (gone) this.drop(gone.id); }
      if (this.S.st == 'play') for (const x of this.S.M) if (x.a && x.b && !x.w) {
        const quiet = id => { const q = this.seen.get(id) || this.seen.set(id, { t, away: 0 }).get(id); return id === this.id ? 0 : t - q.t; }, two = x.b != 'bot';
        if (!two) { const q = quiet(x.a); if (q > 2.5) { const s = this.seen.get(x.a); s.away = (s.away || 0) + 1; if (s.away > GRACE) this.change(() => { x.w = 'bot'; x.h = 'time'; }); } } // nobody else is in this match to count
        else if (Math.min(quiet(x.a), quiet(x.b)) > GRACE + 15) this.change(() => { x.w = quiet(x.a) <= quiet(x.b) ? x.a : x.b; x.h = 'time'; });
      }
    }
    if (this.boss && t - (this.told || -9) > 4) this.tell(); this.cb();
  },
  elect() { // the director is silent or left: the first player still here takes over
    const S = this.S; if (!S || this.boss || S.st == 'done' || !this.ok() || !this.who(this.id) || this.who(this.id).o) return; const t = now(), d = this.seen.get(S.d); if (this.left !== S.d && (t - this.okAt < 12 || t - this.since < 12 || t - (d?.t ?? this.since) < 12)) return;
    this.lead();
  },
  // whoever made the tournament went to another app to send the link and is back: the draw is theirs again
  reclaim() { const S = this.S; if (S?.st == 'lobby' && !this.boss && S.own === this.id && this.who(this.id) && this.ok() && now() - this.okAt > 2.5) { S.d = this.id; S.e++; this.change(() => { }); } },
  lead() {
    const S = this.S, next = S.P.find(p => !p.x && !p.o && p.id !== S.d && this.alive(p.id)); if (next?.id !== this.id) return; const old = S.d, bye = this.left === old; this.left = null; S.d = this.id; S.e++; this.change(() => { }); if (bye) this.drop(old);
    for (const [m, v] of Object.entries(this.res)) this.score(m, ...v, this.id); // our own results that the old director did not hear any more
  },
  /* what the game calls */
  next() { const S = this.S; return S?.st == 'play' ? S.M.find(m => m.a && m.b && !m.w && (m.a === this.id || m.b === this.id) && !this.res[m.id]) || null : null; },
  report(m, w, h) { if (this.res[m]) return; this.res[m] = [w, h]; this.live = null; this.save(); if (this.boss) this.score(m, w, h, this.id); else this.beat(); },
  missing(m, id, dt) { const k = m + id, v = this.away[k] = (this.away[k] || 0) + (this.ok() ? dt : 0); return GRACE - v; }, // seconds the absent player has left; counted only while our own line works
  leftOver(m, id) { return GRACE - (this.away[m + id] || 0); },
  keep(live) { this.live = live; this.save(); },
  watched(m) { for (const s of this.seen.values()) if (s.l === m && now() - s.t < 5) return true; return false; },
  async cast(m, d) { const p = await this.lock.seal(d), t = this.lock.base + 'w' + m; for (const r of this.relays) r.publish(t, p); },
  watch(m, f) { this.unwatch(); this.look = m; const run = this.run; this.lines = RELAYS.map(u => new Relay(u, this.lock.base + 'w' + m, async d => { const o = await this.lock.open(d); if (o && this.run == run && this.look === m) f(o); }, () => { })); this.beat(); },
  unwatch() { this.lines?.forEach(r => r.close()); this.lines = null; if (this.look) { this.look = null; this.beat(); } },
  wake() { this.relays.forEach(r => r.wake()); this.lines?.forEach(r => r.wake()); },
  save() { try { if (this.S?.st == 'done') localStorage.removeItem(STORE); else localStorage[STORE] = JSON.stringify({ code: this.code, id: this.id, card: this.card, S: this.S, res: this.res, away: this.away, live: this.live, at: Date.now() }); } catch { } },
  stored() { try { const o = JSON.parse(localStorage[STORE] || 'null'); return o && /^9\d{4}$/.test(o.code) && okId(o.id) && o.card && Date.now() - o.at < 45 * 6e4 ? o : null; } catch { return null; } },
  leave() { if (this.on) this.post({ t: 'bye' }); try { localStorage.removeItem(STORE); } catch { } this.close(true); },
  close(soft) { this.unwatch(); clearInterval(this.clock); clearTimeout(this.later); this.later = 0; const L = this.relays; setTimeout(() => L.forEach(r => r.close()), soft ? 600 : 0); Object.assign(this, { on: false, relays: [], run: null, S: null, live: null, left: null, told: null }); },
};
