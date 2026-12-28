// Tournament against the computer: 16 athletes, the draw, one match after another, and the podium. The bracket's own rules come from cup.js.
import { draw, fill, places } from './cup.js';
const $ = id => document.getElementById(id), rnd = Math.random, KEY = 'tkd2tour', STAGE = { r: 'Round of 16', q: 'Quarter-final', s: 'Semi-final', f: 'Final' }, HALLS = { hall: 'Club hall', fujairah: 'Alfujairah Arena', qatar: 'Qatar Arena' };
// S: { P: [{ id, n, c: body, o: looks of a made athlete, k: coach, s: strength }], M: matches, hall, kg, secs, lvl, me: 'p1' }
export function tour(g) {
  const { T, G, F, el, cfg } = g; let S = null, pod = 0, busy = 0; const who = id => S.P.find(p => p.id === id);
  const save = () => { try { if (S) localStorage[KEY] = JSON.stringify(S); else delete localStorage[KEY]; } catch { } };
  try { const o = JSON.parse(localStorage[KEY] || 'null'); if (o?.M?.length == 15 && o.P?.length == 16 && o.P.every(p => p.o || p.mine || g.who(p.c))) S = o; } catch { }
  const next = () => S.M.find(m => !m.w && (m.a === S.me || m.b === S.me) && m.a && m.b), out = () => S.M.some(m => m.w && m.w !== S.me && (m.a === S.me || m.b === S.me)), done = () => !!S.M[14].w;
  // how a match between two computer athletes ends: the stronger one usually wins, two rounds to none or one
  const settle = m => { const a = who(m.a).s, b = who(m.b).s; m.w = rnd() < 1 / (1 + Math.exp((b - a) * 5)) ? m.a : m.b; m.r = [2, rnd() < .45 ? 1 : 0]; if (m.w === m.b) m.r.reverse(); };
  const others = c => { for (const m of S.M) if (m.id[0] == c && !m.w && m.a && m.b && m.a !== S.me && m.b !== S.me) settle(m); fill(S.M); };
  // the other athletes are made for the draw: the same sex and weight as the player, each with a face of their own
  const rival = (i, o) => { const f = o.sex == 'f', young = o.cm < 150; return { name: 'Athlete ' + (i + 1), sex: o.sex, cm: o.cm + [3, -3, 5, 0, -5, 2, -2][i % 7], kg: o.kg - i % 3, tone: [2, 4, 1, 5, 3, 7, 0][i % 7], hair: f ? ['hijab', 'pony', 'bun', 'hijabB', 'curly', 'braid', 'curls'][i % 7] : young ? ['short', 'buzz', 'fade'][i % 3] : ['fade', 'curly', 'side', 'locs', 'straight', 'buzz', 'wavy'][i % 7], dye: [0, 1, 4, 0, 2, 0, 3][i % 7], len: [0, 0, -1, 0][i % 4], eye: [1, 0, 4, 2][i % 4], wide: i % 3 - 1, jaw: (i + 1) % 3 - 1, nose: i % 5 - 2 > 0 ? 1 : 0, beard: !f && !young ? [0, 4, 0, 3, 1, 0, 5][i % 7] : 0, glasses: 0, belt: { colour: 8, dan: 1 + i % 3, name: '' } }; };
  const body = async p => { if (p.mine) p.c = await g.life().mine(); else if (p.o) p.c = await g.own.make(p.o, true); return p; };
  const A = {
    get on() { return !!T.bout?.off || !!pod; }, get state() { return S; },
    open() { if (S) { g.idle(); g.setVenue(S.hall); A.show(); } else A.pick(); },
    pick() { g.remote.pick = { cup: 1, tour: 1, make: 1, step: 'me', side: 0, venue: cfg.venue, me: cfg.me, coach: cfg.coach, foe: cfg.op, foeCoach: cfg.opCoach, ok: false }; $('name').value = ''; g.menu.idle(); g.sound.unlock(); g.remote.showPick(); g.show('pick'); },
    begin(ev) { // everybody of the same division, in a new draw; ev: a tournament of the career
      const me = ev ? { cm: ev.me.cm, kg: ev.kg, sex: ev.me.sex } : { cm: g.who(cfg.me).cm || 178, kg: g.who(cfg.me).kg, sex: 'm' }, hall = ev?.hall || cfg.venue, co = g.coaches.filter(c => c.id != cfg.coach); g.idle(); g.setVenue(hall);
      const P = Array.from({ length: 16 }, (_, i) => i ? { id: 'p' + (i + 1), n: 'Athlete ' + (i + 1), o: rival(i, me), k: co[i % co.length].id, s: rnd() } : { id: 'p1', n: 'YOU', ...(ev ? { mine: 1 } : { c: cfg.me }), k: cfg.coach, s: 1 });
      const M = draw(P.map(p => p.id)), first = M.findIndex(m => m.a === 'p1' || m.b === 'p1'), m = M[first]; if (m.b === 'p1') [m.a, m.b] = [m.b, m.a]; const one = M[0]; if (first) { [one.a, m.a] = [m.a, one.a]; [one.b, m.b] = [m.b, one.b]; }
      S = { P, M, hall, kg: me.kg, secs: ev ? 60 : cfg.secs, lvl: ev ? ev.lvl : cfg.level, me: 'p1', ...(ev && { ev: ev.id, n: ev.n, div: ev.div.text }) }; save(); A.show();
    },
    show() {
      if (!S) return; const m = next(), all = done(), lost = out(), row = (x, k) => { const p = who(x[k]), n = x.r?.[k == 'a' ? 0 : 1]; return el('div', { className: (x[k] === S.me ? 'me ' : '') + (x.w ? x.w === x[k] ? 'win' : 'out' : '') }, el('span', { textContent: p ? p.n : '?' }), el('b', { textContent: n ?? '' })); }, card = x => el('div', { className: 'mt' }, row(x, 'a'), row(x, 'b'));
      const by = (c, h) => { const l = S.M.filter(x => x.id[0] == c); return el('div', { className: 'cl' }, ...l.slice(h ? l.length / 2 : 0, h ? l.length : l.length / 2).map(card)); };
      $('tourTree').replaceChildren(by('r', 0), by('q', 0), by('s', 0), el('div', { className: 'cl fin' }, el('h3', { textContent: 'FINAL' }), card(S.M[14])), by('s', 1), by('q', 1), by('r', 1));
      $('tourT').textContent = all ? 'Final result' : S.n || 'Tournament draw'; $('tourI').textContent = `${S.div || `−${S.kg} kg`} · 16 athletes · ${HALLS[S.hall]}`; const top = all ? places(S.M).indexOf(S.me) : -1, at = lost && S.M.find(x => x.w && x.w !== S.me && (x.a === S.me || x.b === S.me));
      $('tourMsg').textContent = m ? `Next: ${STAGE[m.id[0]]}, YOU against ${who(m.a === S.me ? m.b : m.a).n}` : top == 0 ? 'You won the tournament!' : top > 0 ? `You finished ${['', 'second', 'third', 'third'][top]}.` : `You went out in the ${STAGE[at.id[0]].toLowerCase()}. ${who(S.M[14].w).n} won.`;
      $('tourGo').textContent = m ? 'Start match' : top >= 0 ? 'Podium' : 'New tournament'; $('tourNew').hidden = !(m && S.M.some(x => x.w)) && !(top >= 0); $('tourGo').textContent = m || top >= 0 || !S.ev ? $('tourGo').textContent : 'My career'; $('tour').className = 'panel'; g.show('tour');
    },
    go() { if (pod) return A.close(); const m = next(); if (m) return A.enter(m); if (places(S.M).includes(S.me)) A.podium(); else if (S.ev) A.close(); else { S = null; save(); A.pick(); } },
    close() { const ev = S?.ev; S = null; pod = 0; save(); if (ev) g.life().home(); else g.menu(); }, // after the podium
    again() { const ev = S?.ev; S = null; save(); if (ev) g.life().events(); else A.pick(); },
    async enter(m) {
      if (busy) return; busy = 1; const me = who(S.me), foe = who(m.a === S.me ? m.b : m.a), c = m.id[0]; $('tourGo').disabled = true; try { await body(me); await body(foe); } finally { busy = 0; $('tourGo').disabled = false; } T.bout = { off: 1, id: m.id, side: 0, foe: foe.id, bot: 1, names: [g.who(me.c).name, foe.n], secs: S.secs, gap: /[rq]/.test(c), kg: S.kg };
      T.lvl = Math.max(0, Math.min(2, S.lvl + { r: -1, q: 0, s: 0, f: 1 }[c])); if (me.mine) g.life().wear(me.c); else F[0].wear(me.c); F[1].wear(foe.c); F.forEach(f => f.w = g.build(S.kg)); if (S.ev) F[0].w = g.life().tuned(F[0].w); g.cast(me.k, foe.k); g.names(); document.body.classList.add('tour'); g.newMatch();
    },
    ended(w) { const b = T.bout, m = S.M.find(x => x.id == b.id); $('home').textContent = 'Back to the draw'; if (b.done) return; b.done = 1; const won = [...G.match.won], mine = m.a === S.me; m.w = (w == 0) === mine ? m.a : m.b; m.r = mine ? won : won.reverse(); const c = m.id[0]; others(c); if (m.w !== S.me) for (const k of 'rqsf') others(k); if (S.ev && done()) { const p = places(S.M).indexOf(S.me); if (p >= 0) S.dan = g.life().result(S.ev, p); } save(); },
    exit() { T.bout = null; T.lvl = null; document.body.classList.remove('tour'); g.idle(); g.setVenue(S.hall); A.show(); },
    leave() { A.exit(); }, // out of a match that has not ended: it starts again from the draw
    async podium() { for (const i of places(S.M)) await body(who(i)); g.podium(places(S.M).map(i => ({ ...who(i), n: i === S.me ? g.who(who(i).c).name : who(i).n })), S.hall); pod = 1 /* only now, since building it clears the last one */; $('tour').className = 'panel won'; $('tourT').textContent = 'Final result'; $('tourGo').textContent = 'Continue'; $('tourNew').hidden = true; g.show('tour'); },
    clear() { pod = 0; T.bout = T.bout?.off ? null : T.bout; if (!T.bout) T.lvl = null; document.body.classList.remove('tour'); },
  };
  for (const [id, f] of [['tourGo', () => A.go()], ['tourNew', () => A.again()], ['tourX', () => { pod ? A.close() : S?.ev ? g.life().home() : g.menu(); }]]) $(id).addEventListener('click', f); return A;
}
