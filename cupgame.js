// The tournament on screen: waiting room, bracket, going into matches and back, watching, and the podium at the end. The bracket itself lives in cup.js.
import * as THREE from './three.module.min.js';
import { cup, plan, places, SIZES } from './cup.js';
import { PEOPLE } from './fighter.js';
import { medal, pictures } from './medals.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id), clock = () => performance.now() / 1000, D = Math.PI / 180;
const STAGE = { t: 'Round of 32, match', r: 'Round of 16, match', q: 'Quarter-final', s: 'Semi-final', f: 'Final' }, stage = m => STAGE[m.id[0]] + (m.id[1] ? ' ' + m.id[1] : ''), WAIT = 8, LATE = 12;
export function cupGame(g) { setTimeout(pictures, 5000);
  const { G, F, T, net, remote, corner, el } = g; let page = null, note = '', key = '', due = null, last = clock(), saved = 0, home = 0, pod = null;
  const C = {
    active: () => cup.on, name: i => T.bout?.names[i],
    open(code, make) { // from the name, athlete and coach screen into the waiting room
      note = ''; key = ''; page = null; due = null; C.clear(); const { nick, me, coach, secs } = g.cfg; cup.join(code, { n: nick, c: me, k: coach }, C.draw, make ? { size: 8, secs } : null); C.lobby();
    },
    back(o) { note = ''; key = ''; cup.join(o.code, o.card, C.draw, null, o); C.lobby(); }, // the page was closed in the middle of a tournament
    lobby() { g.idle(); g.show('cup'); C.draw(); },
    leave() { C.clear(); cup.leave(); net.leave(); document.body.classList.remove('watch'); T.bout = null; T.lvl = null; g.menu(); },
    clear() { if (!pod) return; pod.extra.forEach(f => f.a.dispose()); pod.things.forEach(o => { o.removeFromParent(); o.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); }); F.forEach(f => f.a.lift = 0); pod = null; $('podium').hidden = true; },

    /* matches */
    enter(m) {
      const S = cup.S, side = m.a === cup.id ? 0 : 1, P = [cup.who(m.a), cup.who(m.b)], foe = P[1 - side]; if (T.bout?.watch) C.unwatch(); due = null; note = '';
      T.bout = { id: m.id, side, foe: foe.id, bot: !!foe.x, names: P.map(p => p.n), secs: S.secs, gap: /[trq]/.test(m.id[0]), since: clock() }; cup.at = m.id; if (cup.live?.id !== m.id) cup.keep({ id: m.id }); T.lvl = foe.x ? 0 : null; remote.pick = null;
      const old = cup.live?.id === m.id ? cup.live.match : null, go = () => { g.newMatch(); if (old) C.restore(old); };
      if (foe.x) { F.forEach((f, i) => f.wear(P[i].c)); g.cast(P[0].k, P[1].k); g.names(); g.fresh(); document.body.classList.add('net'); F.forEach((f, i) => $('n' + i).parentNode.classList.toggle('own', i == side)); return go(); }
      const began = (s, n, ch) => { remote.pick = { me: P[side].c, coach: P[side].k, foeCoach: foe.k }; remote.start(s, foe.n, foe.c); if (!s && old) C.restore(old); };
      net.room('cup|' + cup.code + '|' + m.id, side == 0, { nick: P[side].n, ch: P[side].c }, { begin: began, data: d => net.side ? remote.fromHost(d) : remote.fromGuest(d), again: () => remote.again(), left: () => { if (G.phase != 'podium' && T.bout?.id === m.id) C.settle(cup.id, 'left', `${foe.n} left. You go through.`); } }, cup.id);
      C.lobby();
    },
    restore(old) { // this phone ran the match before the page was closed: same score, same clock
      const M = Object.assign(G.match, old); if (M.over) { g.hud(); G.queue = []; return g.finish(); } if (M.ended) M.nextRound(); g.hud(); G.skip?.(); note = '';
    },
    settle(w, how, msg) { const b = T.bout; if (!b || b.done) return; b.done = 1; cup.report(b.id, w, how); note = msg; C.exit(); },
    exit() { clearTimeout(home); T.bout = null; T.lvl = null; cup.at = null; net.close(true); remote.pick = null; $('netBad').hidden = true; remote.frozen = false; document.body.classList.remove('net', 'watch'); $('vs').hidden = true; key = ''; C.lobby(); },
    ended(w) { const b = T.bout; $('home').textContent = 'Back to the tournament'; if (!b.watch && !b.done) { b.done = 1; cup.report(b.id, w == b.side ? cup.id : b.foe, 'pts'); } clearTimeout(home); home = setTimeout(() => { if (T.bout === b) C.exit(); }, 7000); },
    line(q) { // called while a match runs: how long the other side has been silent
      const b = T.bout, t = clock(), dt = Math.min(.5, t - (b.t || t)), bad = q > (b.watch ? 2.5 : 1.5), e = $('netBad'); b.t = t; remote.frozen = bad; if (b.watch) { const m = cup.S?.M.find(x => x.id === b.id); if (!due) { e.hidden = !bad && F.every(f => g.R.body(f.ch)); e.textContent = 'Waiting for the picture…'; } if (q > (m?.w ? 5 : 50)) C.unwatch(); return; } // the phone that runs the match may be away for 30 seconds and come back
      e.hidden = !bad; if (!bad || b.done) return; const left = cup.missing(b.id, b.foe, dt); e.textContent = cup.ok() ? `${b.names[1 - b.side]} lost connection: ${Math.max(0, Math.ceil(left))} seconds left to return` : 'Your connection dropped. Reconnecting…'; if (left <= 0) C.settle(cup.id, 'time', `${b.names[1 - b.side]} did not come back in time. You go through.`);
    },
    beat() { // four times a second, also when nothing is drawn
      const t = clock(), dt = Math.min(.5, t - last); last = t; if (!cup.on || !cup.S) return; const b = T.bout, S = cup.S;
      if (b && !b.watch) {
        const m = S.M.find(x => x.id == b.id); if (m?.w && !b.done) { b.done = 1; note = m.w === cup.id ? 'You go through.' : m.h == 'time' ? 'You were away for more than 30 seconds, so this match is lost.' : 'This match is over. You can watch the others.'; return C.exit(); }
        if (!b.bot && !net.on && t - b.since > LATE && cup.missing(b.id, b.foe, dt) <= 0) return C.settle(cup.id, 'time', `${b.names[1 - b.side]} did not come. You go through.`);
        if (G.match && G.mode == 'fight' && G.phase != 'podium' && (b.bot || net.on && !net.side) && t - saved > 1) { saved = t; cup.keep({ id: b.id, match: JSON.parse(JSON.stringify(G.match)) }); }
      } else if (S.st == 'play') {
        const m = cup.next(); if (!m) due = null; else { if (due?.id !== m.id) due = { id: m.id, t: cup.live?.id === m.id ? t : t + WAIT }; if (t >= due.t) return C.enter(m); if (b) { $('netBad').hidden = false; $('netBad').textContent = `Your match starts in ${Math.ceil(due.t - t)}`; } }
      } else if (S.st == 'done' && !b && !pod) C.podium();
      if (!$('cup').hidden) C.draw();
    },
    cast: 0,
    share() { const b = T.bout, t = clock(); if (!b || b.watch || !(b.bot || net.on && !net.side) || !G.match || t - C.cast < .08) return; C.cast = t; if (cup.watched(b.id)) cup.cast(b.id, remote.pack()); }, // the phone that runs a match also shows it to the ones who wait, also while it waits for the other player

    /* watching */
    watch(m) {
      const P = [cup.who(m.a), cup.who(m.b)]; T.bout = { id: m.id, watch: 1, side: 2, names: P.map(p => p.n) }; net.close(true); remote.pick = { me: P[1].c, coach: P[1].k, foeCoach: P[0].k }; Object.assign(net, { on: true, side: 2, watching: m.id, lastN: null, seen: performance.now(), cb: { data: d => remote.fromHost(d) } }); remote.start(2, '', P[0].c); document.body.classList.add('watch');
      cup.watch(m.id, d => { if (net.watching !== m.id) return; delete d.q; if (net.lastN !== null && d.n < net.lastN - 60) { net.lastN = null; remote.again(); } net.take(d); });
    },
    unwatch() { cup.unwatch(); C.exit(); },

    /* pages */
    draw() {
      const S = cup.S, box = $('cupBody'); if ($('cup').hidden) return; const t = clock(), b = T.bout, me = cup.who(cup.id), live = cup.relays.some(r => r.up), wait = t - cup.since;
      const msg = !live ? wait > 8 ? 'Could not connect. Check your internet.' : 'Connecting…' : !S ? wait > 10 ? 'Tournament not found. Check the number.' : 'Looking for the tournament…' : S.st == 'lobby' && !me ? S.P.length >= S.size ? 'This tournament is full.' : 'Joining…' : S.st != 'lobby' && !me ? 'This tournament has already started. You can watch the matches.' : b && !b.bot && !b.watch && !net.on ? t - b.since > LATE ? `Waiting for ${b.names[1 - b.side]}: ${Math.max(0, Math.ceil(cup.leftOver(b.id, b.foe)))} seconds left` : `Waiting for ${b.names[1 - b.side]}…` : due ? `Your match starts in ${Math.max(1, Math.ceil(due.t - t))}` : note || (S.st == 'play' ? me && S.M.some(m => m.w && m.w !== me.id && (m.a === me.id || m.b === me.id)) ? 'Your tournament is over. You can watch the others.' : 'Waiting for your next match. You can watch the others.' : '');
      if ($('cupMsg').textContent != msg) $('cupMsg').textContent = msg; $('cupMsg').className = due || b ? 'hot' : '';
      const k = JSON.stringify([S?.st, S?.P, S?.M, S?.size, cup.boss, !!pod, S?.P.map(p => cup.alive(p.id, 9)), S?.M.map(m => C.running(m)), page]); if (k == key) return; key = k;
      $('cup').className = 'panel ' + (pod ? 'won' : S?.st || ''); $('cupT').textContent = S?.st == 'done' ? 'Final result' : 'Online tournament'; $('cupN').textContent = S?.st == 'lobby' ? `${S.P.length} of ${S.size} joined` : ''; C.tabs(S); $('cupX').textContent = S?.st == 'done' ? 'Main menu' : 'Leave tournament';
      if (!S) return box.replaceChildren(); if (S.st == 'lobby') box.replaceChildren(...C.room(S)); else if (S.st == 'play') box.replaceChildren(C.tree(S)); else box.replaceChildren();
    },
    room(S) {
      const list = el('div', { id: 'cupList', className: S.size > 16 ? 'many most' : S.size > 8 ? 'many' : '' }, ...Array.from({ length: S.size }, (_, i) => { const p = S.P[i]; if (!p) return el('div', { className: 'none' }, el('b', { textContent: 'Empty' })); const f = PEOPLE.some(a => a.id === p.c) ? el('img', { src: `ph_${p.c}.webp`, alt: '' }) : el('i', { textContent: p.n.trim().split(/\s+/).slice(0, 2).map(w => [...w][0] || '').join('').toUpperCase() }); return el('div', { className: (p.id === cup.id ? 'me' : '') + (cup.alive(p.id, 9) ? '' : ' off') }, f, el('b', { textContent: p.n }), el('small', { textContent: p.id === cup.id ? 'You' : cup.alive(p.id, 9) ? 'Ready' : 'Away' })); }));
      const n = S.P.length, p = plan(n), info = n < 3 ? 'At least 3 players are needed.' : `${n} players${p.bot ? ', and 1 beginner computer athlete joins' : ''}${p.byes ? `. ${p.byes} online players get a bye` : ''}.`, size = el('div', { className: 'seg' }, ...SIZES.map(v => { const b = el('button', { textContent: v, ariaLabel: `Up to ${v} players`, disabled: !cup.boss || n > v }); b.setAttribute('aria-pressed', S.size == v); b.addEventListener('click', () => cup.resize(v)); return b; }));
      const url = location.origin + location.pathname + '?room=' + cup.code, sh = el('button', { className: 'yes', textContent: 'Share link' }); sh.addEventListener('click', () => g.share(sh, 'Join my taekwondo tournament. Number ' + cup.code, url)); const go = el('button', { id: 'cupGo', className: 'main', textContent: 'Make the draw', disabled: n < 3 }); go.addEventListener('click', () => cup.start());
      return [el('div', { id: 'cupLeft' }, list, el('p', { textContent: info })), el('div', { id: 'cupSide' }, el('small', { textContent: 'Places' }), size, el('small', { textContent: 'Tournament number' }), el('b', { className: 'code', textContent: cup.code }), sh, cup.boss ? go : el('p', { textContent: `${cup.who(S.d)?.n || 'The creator'} makes the draw when everyone is here.` }))];
    },
    running: m => m.a && m.b && !m.w && cup.alive(m.a, 9) && (m.b == 'bot' ? cup.seen.get(m.a)?.m === m.id : [m.a, m.b].every(i => cup.seen.get(i)?.m === m.id)),
    early: S => page ?? S.M.some(m => m.id[0] == 't' && !m.w), // with more than 16 athletes the bracket has two pages; the one where the fights are opens by itself
    tabs(S) { const on = S?.st == 'play' && S.M.some(m => m.id[0] == 't'); $('cupPg').hidden = !on; if (on) $('cupPg').replaceChildren(...[['Round of 32', true], ['Round of 16 to final', false]].map(([t, v]) => { const b = el('button', { textContent: t }); b.setAttribute('aria-pressed', C.early(S) == v); b.addEventListener('click', () => { page = v; C.draw(); }); return b; })); },
    tree(S) {
      const col = (t, l) => el('div', { className: 'col' + (l[0]?.id[0] == 'r' ? l.length > 4 ? ' r16 wide' : ' r16' : '') }, el('h3', { textContent: t }), el('div', {}, ...l.map(m => {
        const row = i => { const p = cup.who(i), r = el('div', { className: (m.w ? m.w === i ? 'win' : 'out' : '') + (i && i === cup.id ? ' me' : '') }, el('span', { textContent: p ? p.n : '…' })); if (p && !p.x && !p.o && !cup.alive(i, 9)) r.append(el('small', { textContent: 'away' })); if (m.w === i && i) r.append(el('small', { textContent: '✓' })); return r; };
        const card = el('div', { className: 'bout' }, row(m.a), row(m.b)); if (C.running(m) && m.a !== cup.id && m.b !== cup.id) { const w = el('button', { textContent: 'Watch', className: 'yes' }); w.addEventListener('click', () => { if (!T.bout) C.watch(m); }); card.append(w); } if (m.id[0] == 'r') { const i = q.findIndex(x => x.fa === m.id || x.fb === m.id); card.style.gridArea = `${i + 1} / ${l.length > 4 && q[i]?.fb === m.id ? 2 : 1}`; } return card; }))), by = c => S.M.filter(m => m.id[0] == c), q = by('q'), r = by('r');
      if (by('t').length && C.early(S)) { // all 32 places: who meets whom, and who has a bye, each pair beside the one it meets next
        const c = col('', by('t')), L = c.lastChild, cards = [...L.children], at = (e, i, b) => { e.style.gridArea = `${i % 4 + 1} / ${(i < 4 ? 1 : 3) + b}`; return e; };
        L.replaceChildren(...r.flatMap((x, i) => ['a', 'b'].map((s, b) => { const j = S.M.findIndex(m => m.id === x['f' + s]); if (j >= 0) return at(cards[by('t').indexOf(S.M[j])], i, b); const p = cup.who(x[s]); return at(el('div', { className: 'bout bye' }, el('div', { className: p?.id === cup.id ? 'me' : '' }, el('span', { textContent: p?.n || '…' }), el('small', { textContent: 'bye' }))), i, b); }))); c.firstChild.remove(); c.className = 'col r32';
        return el('div', { id: 'tree', className: 'four' }, c);
      }
      return el('div', { id: 'tree', className: r.length ? 'four' : '' }, ...(r.length ? [col('Round of 16', r)] : []), ...(q.length ? [col('Quarter-finals', q)] : []), col('Semi-finals', by('s')), col('Final', by('f')));
    },

    /* the podium: first in the middle, second beside, and both third places */
    podium(P) { // P: first, second and both thirds of the tournament against the computer
      const l = P || places(cup.S.M)?.map(i => cup.who(i)); if (!l) return; g.idle(); const Z = [0, -1, 1, 2], H = [.56, .38, .24, .24], things = [], scene = g.scene, add = o => { scene.add(o); things.push(o); return o; }, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });
      F.forEach((f, i) => f.wear(l[i].c)); const extra = [2, 3].map(i => { const f = new g.Fighter(scene, i - 2, { kit: 'blue', ch: g.who(l[i].c) ? l[i].c : 'ahmed' }); f.ch = l[i].c; f.a.dress('dobok'); return f; }), men = [...F, ...extra]; g.dress('dobok');
      men.forEach((f, i) => { f.base = g.full(g.POSE.stand); f.reset(0, Z[i], -Math.PI / 2); f.a.lift = H[i]; if (!i) f.play([{ p: g.full(g.POSE.stand), d: .1, hold: 1.2 }, { p: g.full(g.POSE.win), d: .5, hold: 1e6 }]); });
      Z.forEach((z, i) => { const b = add(new THREE.Mesh(new THREE.BoxGeometry(.8, H[i], .96), mat('#eef0f4'))), c = document.createElement('canvas'); b.position.set(0, H[i] / 2, z); b.castShadow = b.receiveShadow = true; c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = ['#d9a520', '#8d96a5', '#a8652f', '#a8652f'][i]; x.font = '800 116px Barlow Semi Condensed, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText([1, 2, 3, 3][i], 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = add(new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), mat('#fff', { map: t, transparent: true }))); s.position.set(-.402, H[i] / 2, z); s.rotation.y = -Math.PI / 2; });
      pod = { men, extra, things, medals: [], t: 0 }; $('podium').style.opacity = 0; $('podium').hidden = false; $('podium').replaceChildren(...[1, 0, 2, 3].map(i => el('div', { className: ['gold', 'silver', 'bronze', 'bronze'][i] }, el('small', { textContent: ['1st', '2nd', '3rd', '3rd'][i] }), el('b', { textContent: l[i].n })))); g.sound.cheer(2); g.confetti(); if (P) return; key = ''; g.show('cup'); C.draw();
    },
    get stage() { return pod; },
    camera(cam, wide) { // first the winner's medal from close, then back to the four of them, straight on, with room for the names below
      const half = Math.tan(cam.fov / 2 * D), w = Math.max(1.6 / half, 2.15 / (half * wide)), a = Math.sin(pod.t * .25) * .05; const k = Math.min(1, Math.max(0, (pod.t - 2.6) / 1.9)), s = k * k * (3 - 2 * k), at = pod.men[0].a.p.chest, to = V3(0, .92, .5).lerp(V3(at.x, at.y + .2, at.z), 1 - s);
      cam.position.set(-w * Math.cos(a), 1.5, .5 + w * Math.sin(a)).lerp(V3(at.x - .58 / half, at.y + .2, at.z + .3 - pod.t * .06), 1 - s); cam.lookAt(to); $('podium').style.opacity = k < 1 ? 0 : 1;
      const e = $('podium'), W = $('stage').clientWidth; cam.updateMatrixWorld(); const x = [-1, 0, 1, 2].map(z => (V3(-.4, 0, z).project(cam).x + 1) / 2 * W); x.forEach((x, i) => e.children[i].style.left = x + 'px'); e.style.setProperty('--w', x[1] - x[0] - 6 + 'px');
    },
    tick(dt) { if (!pod) return; pod.t += dt; pod.extra.forEach(f => { f.a.look = V3(-6, 1.6, f.pos.z); f.update(dt, null, false); }); pod.men.forEach((f, i) => { const a = f.a, body = pod.medals[i] || g.R.body(a.ch); if (!body || !pictures().every(t => t.image)) return; const o = pod.medals[i] ??= medal(i, body, a.S); if (!o.parent) { g.scene.add(o); pod.things.push(o); } o.quaternion.copy(a.q.chest); o.position.copy(a.p.chest); o.scale.setScalar(a.S); }); },
  };
  setInterval(() => C.beat(), 250); document.addEventListener('visibilitychange', () => { if (!document.hidden) { cup.wake(); net.wake?.(); } }); $('cupX').addEventListener('click', () => C.leave()); $('unwatch').addEventListener('click', () => C.unwatch());
  return C;
}
