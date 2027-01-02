// The career: the player's own athlete, the days of training, the belt tests, and the tournaments after the black belt.
// Everything is kept on this device. game.js gives the engine (athletes, sounds, screens) in `g`.
import * as THREE from './three.module.min.js';
import { STANCE, lerp, clamp, smooth } from './fighter.js';
import { MOVES } from './moves.js';
import { compile } from './anim.js';
import { POSES as CORNER } from './corner.js';
import { TONES, BELTS, DYES, EYES, STYLES, BEARDS } from './made.js';
const $ = id => document.getElementById(id), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, KEY = 'tkd2career', rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0];

// Ap chagi: for training only, it brings no points and is not used in matches
MOVES.apchagi = { name: 'Ap chagi', k: 'B', zone: 'trunk', pts: 0, dur: .84, impact: .32, land: 'switch', reach: [.7, 1.12, 1.36], adv: .45, pow: .9, side: 0,
  t: {
    yaw: [[.10, -40], [.20, -12], [.32, 8], [.48, 20]], cyaw: [[.10, -44], [.20, -24], [.32, -12], [.48, 14]], plz: [[.12, 2], [.32, -14], [.5, -4]], clz: [[.12, 4], [.32, -10], [.5, 2]], py: [[.10, .87], [.32, .94], [.5, .91]], pz: [[.10, .06], [.32, .12], [.5, .06]],
    kw: [[.05, 0], [.13, 1], [.56, 1], [.72, 0]], kaz: [[.05, 0], [.32, 0]], kel: [[.05, -100], [.13, -50], [.21, 6], [.32, 'E'], [.42, 2], [.56, -46], [.70, -66]], kfl: [[.05, 30], [.13, 100], [.21, 112], [.32, 6], [.38, 22], [.46, 92], [.58, 70], [.70, 30]], krho: [[.05, 0], [.6, 0]], kank: [[.12, 30], [.32, 30], [.6, 50]],
    Syaw: [[.10, -10], [.32, 22], [.5, 32]], Sheel: [[.2, 6], [.32, 8]], Sz: [[.10, .29], [.24, .10], [.32, .08], [.55, -.06], [.74, -.29]],
    AFx: [[.2, .16], [.32, .20]], AFy: [[.2, -.16], [.32, -.24]], AFz: [[.2, .26], [.32, .18]], ABx: [[.2, -.18], [.32, -.22]], ABy: [[.2, -.18], [.32, -.26]], ABz: [[.2, .24], [.32, .14]],
  } };

/* ---------- divisions and classes ---------- */
const KG = {
  Peewee: { m: [22, 24, 26, 29, 32, 35, 38, 41, 45] }, Children: { m: [27, 30, 33, 36, 40, 44, 48, 52, 57] },
  Cadet: { m: [33, 37, 41, 45, 49, 53, 57, 61, 65], f: [29, 33, 37, 41, 44, 47, 51, 55, 59] }, Junior: { m: [45, 48, 51, 55, 59, 63, 68, 73, 78], f: [42, 44, 46, 49, 52, 55, 59, 63, 68] }, Senior: { m: [54, 58, 63, 68, 74, 80, 87], f: [46, 49, 53, 57, 62, 67, 73] },
};
const ageOf = o => new Date().getFullYear() - o.born; // the season counts the year of birth, not the birthday
export function division(o) { const a = ageOf(o), n = a <= 8 ? 'Peewee' : a <= 11 ? 'Children' : a <= 14 ? 'Cadet' : a <= 17 ? 'Junior' : 'Senior', l = KG[n][o.sex] || KG[n].m, k = l.find(x => o.kg <= x); return { name: n, kg: k || l.at(-1), text: k ? `−${k} kg` : `+${l.at(-1)} kg` }; }
const group = (o, belt) => { const a = ageOf(o); return a <= 6 ? '4 to 6 years' : a <= 15 ? `7 to 15, ${belt >= 7 ? 'advanced' : 'beginners'}` : '16 and older'; };
const COACH = { hameed: 'Grandmaster Abdulhameed', raheem: 'Sabumnim Abdulraheem', ebrahim: 'Sabumnim Ebrahim', mohammed: 'Mohamed Abdulhameed', ahmed: 'Ahmed Moosa' };

/* ---------- belts, days and exercises ---------- */
export const NAMES = { naeryo: 'Naeryo', apchagi: 'Ap Chagi', dollyo: 'Dollyo', dollyoF: 'Dollyo', dollyoHead: 'Dollyo head', cut: 'Push', dwichagi: 'Dwi Chagi', huryeo: 'Hoechuk', bakkeso: 'Bakkeso', jireugi: 'Punch', cancel: 'Cancel', aphuryeo: 'Ap hurigi', shovel: 'Shovel Dollyo', dolgae: 'Dolgae Chagi', dolgaeHead: 'Dolgae head', double: 'Double kick' };
const FROM = { naeryo: 0, apchagi: 0, dollyo: 1, dollyoF: 1, jireugi: 1, cut: 2, dollyoHead: 3, bakkeso: 3, cancel: 4, dwichagi: 7, huryeo: 7, shovel: 5, aphuryeo: 6, double: 6, dolgae: 7, dolgaeHead: 8 }; // the belt that teaches it
const LATER = /shovel|aphuryeo|double|dolgae/; // open to use, but no test or lesson asks for them
const NEW = ['Naeryo chagi and Ap chagi', 'Dollyo chagi to the body', 'Push kick', 'Dollyo chagi to the head', 'Footwork, dodge and counter attack', 'Push, then dollyo to the body', 'Push, then dollyo to the head', 'Spinning kicks and the hook', 'All kicks, and the tournaments'];
const DAYS = [
  [['class naeryo', 'rope', 'bag apchagi', 'balance']],
  [['class dollyo', 'steps', 'pads dollyo', 'stretch']],
  [['class cut', 'shield cut', 'sudden', 'rope']],
  [['class dollyoHead', 'stretch', 'pads dollyoHead', 'sudden'], ['rope', 'bag dollyoHead', 'steps', 'balance']],
  [['class dollyo', 'steps', 'dodge', 'rope'], ['sudden', 'bag dollyo', 'dodge', 'balance']],
  [['class cut', 'combo dollyo', 'pads dollyo', 'steps'], ['rope', 'shield dollyo', 'combo dollyo', 'sudden']],
  [['class dollyoHead', 'stretch', 'combo dollyoHead', 'sudden'], ['pads dollyoHead', 'dodge', 'combo dollyoHead', 'balance']],
  [['class dwichagi', 'bag dwichagi', 'steps', 'balance'], ['rope', 'bag huryeo', 'stretch', 'dodge'], ['combo dollyoHead', 'sudden', 'shield dwichagi', 'pads dollyo']],
];
const ABLE = { fit: 'Fitness', pow: 'Power', spd: 'Speed', rea: 'Reaction', bal: 'Balance' };
// n: how many (b: belt 0 to 7), time in seconds, up: what it improves
const EX = {
  class: { t: 'Group class', n: b => 14 + b * 2, up: ['fit'], how: (k, b) => `Kick together with the count: ${NAMES[k]}. Press it exactly when the bar is full.` },
  bag: { t: 'Bag kicks', n: b => 12 + Math.round(b * 1.7), time: b => 80 - b * 2, up: ['pow'], how: k => `${NAMES[k]} on the bag. Tired kicks are weak and do not count: breathe between them.` },
  shield: { t: 'Shield kicks', n: b => 12 + b * 2, time: b => 78 - b * 2, up: ['pow'], how: k => `${NAMES[k]} on the shield. Your partner moves back: wait until you are in range again.` },
  pads: { t: 'Speed pads', n: b => 5 + Math.round(b * .7), time: () => 10, up: ['spd'], how: k => `As many kicks as you can in 10 seconds: ${NAMES[k]}. Press quickly for combos.` },
  sudden: { t: 'Sudden pads', n: b => 7 + (b >> 1), time: 0, up: ['rea'], how: b => 'The pad comes up suddenly, high or low. Kick the right height at once.' },
  steps: { t: 'Footwork', n: b => 18 + b * 2, time: b => 50 - b * 3, up: ['spd', 'fit'], how: () => 'Move with the stick to the yellow spot, then to the next one. A quick flick is a fast hop.' },
  rope: { t: 'Skipping rope', n: b => 40 + b * 7, time: () => 80, up: ['fit'], how: () => 'Press Jump each time the rope comes down in front of you.' },
  stretch: { t: 'High kick hold', n: b => 14 + b * 2, time: b => 72 - b * 2, up: ['bal'], how: () => 'Hold the button to lift the leg, let go to lower it. Keep the mark inside the green.' },
  balance: { t: 'One-leg balance', n: b => 18 + b * 3, time: b => 80 - b * 2, up: ['bal'], how: () => 'Stand on one leg. Push the stick against the lean and keep the mark in the middle.' },
  dodge: { t: 'Dodge and counter', n: b => 5 + (b >> 1), time: 0, up: ['rea', 'spd'], how: () => 'Your partner attacks. Step back or block, then kick at once.' },
  combo: { t: 'Combination', n: b => 5 + b, time: () => 70, up: ['pow', 'spd'], how: k => `Push kick, then ${NAMES[k]} straight after it.` },
  exam: { t: 'Belt test', time: 0, up: [], how: () => 'Grandmaster Abdulhameed names a kick. Show it on the pad.' },
};
const PRAISE = ['Good!', 'Strong!', 'That is it!', 'Very good!', 'Keep going!'], HANA = ['Hana', 'Dul', 'Set', 'Net', 'Daseot', 'Yeoseot', 'Ilgop', 'Yeodeol', 'Ahop', 'Yeol'];
// each opens with a medal in the one before it
export const EVENTS = [{ id: 'club', n: 'Al Muhtarif Open', lvl: 1, s: '16 athletes, medium level' }, { id: 'cup', n: 'Al Muhtarif Cup', lvl: 1, s: '16 athletes, medium level' }, { id: 'champ', n: 'Al Muhtarif Championship', lvl: 2, s: '16 athletes, strong level. The gold medal brings Dan 2' }];

export function career(g) {
  const { G, T, F, R, own, sound, POSE, full, el, scene, Fighter } = g, blue = F[0], root = new THREE.Group(); let S = null, stage = '', E = null, crew = null, body = null, gains = {}, token = 0;
  try { const o = JSON.parse(localStorage[KEY] || 'null'); if (o?.v == 1 && o.o?.first && DAYS[Math.min(o.belt, 7)]) { S = o; if (!o.o.t2) { o.o.tone = [1, 2, 4, 6, 7][o.o.tone] ?? 2; o.o.beard = o.o.beard ? 4 : 0; o.o.t2 = 1; } } } catch { }
  // careers from the time when every belt could be picked: each mission brought at least 5 points of ability, so what was trained shows how far they came
  if (S && S.top === undefined) { const got = Object.values(S.ab).reduce((a, v) => a + v - 20, 0); let b = 0, need = 0; if (S.at) while (b < S.belt && got >= (need += DAYS[b].flat().length * 5)) b++; else b = S.belt; Object.assign(S, { top: b, far: S.at ? 0 : S.day, ...(S.at && { belt: b, day: 0, done: [], exam: 0, at: {}, ...(b < 8 && { dan: 0, medals: {} }) }) }); }
  const save = () => { try { localStorage[KEY] = JSON.stringify(S); } catch { } };
  const name = o => [o.first, o.father, o.grand].filter(Boolean).join(' '), SHAPE = ['wide', 'jaw', 'nose', 'lips', 'brow'], look = (o, belt, dan) => ({ name: name(o), sex: o.sex, cm: o.cm, kg: o.kg, tone: o.tone, hair: o.hair, dye: o.dye || 0, len: o.len || 0, eye: o.eye ?? 1, beard: o.beard || 0, glasses: o.glasses ? 1 : 0, ...Object.fromEntries(SHAPE.map(k => [k, o[k] || 0])), belt: { colour: belt, dan, name: belt == 8 ? name(o) : '' } });
  const level = () => DAYS.slice(0, S.belt).reduce((n, d) => n + d.length, 0) + S.day + 1, black = () => S.belt == 8, plan = () => black() ? null : DAYS[S.belt][S.day] || null, due = () => !black() && S.day >= DAYS[S.belt].length;
  const pair = () => { const a = ageOf(S.o); return a <= 6 ? ['mohammed', 'ahmed'] : a <= 15 ? ['mohammed', 'ebrahim'] : ['raheem', 'ebrahim']; }, lead = () => pair()[level() % 2];
  let worn = ''; const wear = id => { const k = own.who(id)?.solid; if (blue.ch == id && worn != k) blue.ch = null; worn = k; blue.wear(id); };
  // the athlete's body: made again when the looks or the belt changed
  async function mine(o = S.o, belt = S?.belt ?? 0, dan = S?.dan || 0) { const id = await own.make(look(o, belt, dan), false, 'mine'); return id; }
  const mates = i => { const o = S.o, girl = o.sex == 'f', small = o.cm < 150, dh = [2, -4, 5, -2, 3, -5][i % 6]; return { name: 'Club mate', sex: o.sex, cm: o.cm + dh, kg: Math.max(14, Math.round(o.kg + dh * .5)), tone: [3, 2, 5, 1, 4, 6][i % 6], hair: girl ? ['hijab', 'pony', 'bun', 'hijabB', 'curly', 'braid'][i % 6] : small ? ['short', 'buzz', 'fade'][i % 3] : ['fade', 'wavy', 'side', 'straight', 'curly', 'buzz'][i % 6], dye: [0, 1, 0, 2, 1, 0][i % 6], len: 0, eye: i % 2, wide: [0, 1, -1][i % 3], nose: [1, 0, -1, 0][i % 4], beard: !girl && !small ? [4, 0, 1, 0, 3, 5][i % 6] : 0, glasses: 0, belt: { colour: S.belt, dan: 0, name: '' } }; };

  /* ---------- create the athlete ---------- */
  let draft = null, timer = 0; const seg = (id, l, get, set) => { const e = $(id); e.replaceChildren(...l.map(([v, n]) => { const b = el('button', { textContent: n }); b.addEventListener('click', () => { set(v); shape(); }); b.v = v; return b; })); e.up = () => [...e.children].forEach(b => b.setAttribute('aria-pressed', get(b.v))); };
  const year = new Date().getFullYear(), pick = (id, a, b, k, unit) => { const e = $(id); for (let v = a; v <= b; v++) e.append(el('option', { value: v, textContent: v + unit })); e.addEventListener('change', () => { draft[k] = +e.value; shape(); }); e.up = () => { e.value = draft[k]; }; };
  pick('mkBorn', 1950, year - 4, 'born', ''); pick('mkCm', 95, 205, 'cm', ' cm'); pick('mkKg', 14, 140, 'kg', ' kg');
  seg('mkSex', [['m', 'Male'], ['f', 'Female']], v => draft.sex == v, v => { draft.sex = v; draft.hair = v == 'f' ? 'pony' : 'short'; draft.beard = 0; own.warm(v); });
  seg('mkLen', [[-1, 'Short'], [0, 'Medium'], [1, 'Long']], v => draft.len == v, v => draft.len = v);
  for (const [id, k, l] of [['mkWide', 'wide', ['Slim', 'Normal', 'Wide']], ['mkJaw', 'jaw', ['Soft', 'Normal', 'Strong']], ['mkNose', 'nose', ['Small', 'Normal', 'Big']], ['mkLips', 'lips', ['Thin', 'Normal', 'Full']], ['mkBrow', 'brow', ['Thin', 'Normal', 'Thick']]]) seg(id, l.map((n, i) => [i - 1, n]), v => draft[k] == v, v => draft[k] = v);
  seg('mkBeard', BEARDS.map((n, i) => [i, n]), v => draft.beard == v, v => draft.beard = v); seg('mkGlass', [[0, 'No'], [1, 'Yes']], v => draft.glasses == v, v => draft.glasses = v);
  const dots = (id, l, k, what) => { const e = $(id); e.replaceChildren(...l.map(([n, c], i) => { const b = el('button', { ariaLabel: what + ': ' + n }); b.setAttribute('role', 'radio'); b.style.background = c; b.addEventListener('click', () => { draft[k] = i; shape(); }); return b; })); e.up = () => [...e.children].forEach((b, i) => b.setAttribute('aria-checked', i == draft[k])); };
  dots('mkTone', TONES.map((c, i) => ['tone ' + (i + 1), c]), 'tone', 'Skin'); dots('mkDye', DYES, 'dye', 'Hair colour'); dots('mkEye', EYES, 'eye', 'Eyes');
  const styles = () => { const e = $('mkHair'); if (e.dataset.s != draft.sex) { e.dataset.s = draft.sex; e.replaceChildren(...STYLES[draft.sex].map(([k, n, f]) => { const b = el('button', {}, el('img', { src: `heads/h_${f}.webp`, alt: '' }), el('span', { textContent: n })); b.v = k; b.addEventListener('click', () => { draft.hair = k; shape(); }); return b; })); } [...e.children].forEach(b => b.setAttribute('aria-pressed', b.v == draft.hair)); };
  let page = 0; const pages = ['mkA', 'mkB', 'mkC'], turn = i => { page = i; pages.forEach((p, k) => { $(p).hidden = k != i; $('mkTabs').children[k].setAttribute('aria-pressed', k == i); }); $('mkMsg').textContent = ''; $('mkGo').textContent = i < 2 && !S ? 'Next' : S && draft?.edit ? 'Save' : 'Join the club'; }; [...$('mkTabs').children].forEach((b, i) => b.addEventListener('click', () => turn(i)));
  $('mkDice').addEventListener('click', () => { const o = draft, r = n => Math.random() * n | 0; if (page < 2) { o.hair = any(STYLES[o.sex])[0]; o.dye = r(6); o.len = r(3) - 1; } if (page == 2) { o.tone = r(TONES.length); o.eye = r(EYES.length); SHAPE.forEach(k => o[k] = r(3) - 1); o.beard = o.sex == 'm' && ageOf(o) >= 14 ? r(6) : 0; } shape(); });
  for (const k of ['first', 'father', 'grand']) { const e = $('mk_' + k); e.addEventListener('input', () => { draft[k] = e.value.replace(/\s+/g, ' ').trim().slice(0, 14); $('mkMsg').textContent = ''; }); e.addEventListener('keydown', x => { x.stopPropagation(); if (x.key == 'Enter') e.blur(); }); }
  let making = 0, stale = 0; async function remake() { if (making) { stale = 1; return; } making = 1; try { do { stale = 0; const id = await mine(draft, draft.edit ? S.belt : 0, draft.edit ? S.dan : 0); if (stage == 'mk') { wear(id); blue.a.dress('dobok'); } } while (stale); } finally { making = 0; } }
  function shape(now) {
    const o = draft, d = division(o), a = ageOf(o), hid = /^hijab/.test(o.hair); if (a < 14) o.beard = 0; for (const id of ['mkSex', 'mkLen', 'mkWide', 'mkJaw', 'mkNose', 'mkLips', 'mkBrow', 'mkBeard', 'mkGlass', 'mkTone', 'mkDye', 'mkEye', 'mkBorn', 'mkCm', 'mkKg']) $(id).up(); styles();
    $('mkBeard').parentNode.hidden = o.sex == 'f' || a < 14; $('mkLen').parentNode.classList.toggle('dim', hid); $('mkDye').parentNode.classList.toggle('dim', hid); $('mkDiv').textContent = `${d.name}, ${d.text}`; $('mkCls').textContent = group(o, 0); clearTimeout(timer); timer = setTimeout(remake, now ? 0 : 40);
  }
  const fresh = () => ({ first: '', father: '', grand: '', sex: 'm', born: year - 18, cm: 172, kg: 57, tone: 2, hair: 'short', dye: 0, len: 0, eye: 1, beard: 0, glasses: 0, wide: 0, jaw: 0, nose: 0, lips: 0, brow: 0, t2: 1 });
  function create(edit) { draft = edit === true ? { ...fresh(), ...S.o, glasses: S.o.glasses ? 1 : 0, edit: 1 } : draft && !draft.edit ? draft : fresh(); for (const k of ['first', 'father', 'grand']) $('mk_' + k).value = draft[k] || ''; own.warm(draft.sex); go('mk'); g.show('mk'); turn(edit === true ? 1 : 0); $('mk').querySelector('h2').textContent = edit === true ? 'Change your athlete' : 'Create your athlete'; shape(1); }
  function join() { if (page < 2 && !draft.edit) { if (page || draft.first && draft.father) return turn(page + 1); } if (!draft.first || !draft.father) { turn(0); $('mkMsg').textContent = 'Write your name and your father’s name first.'; $(draft.first ? 'mk_father' : 'mk_first').focus(); return; } if (draft.edit) { const o = { ...draft }; delete o.edit; S.o = o; draft = null; save(); g.card(); return home(); } S = { v: 1, o: { ...draft }, belt: 0, day: 0, done: [], exam: 0, top: 0, far: 0, dan: 0, ab: { fit: 20, pow: 20, spd: 20, rea: 20, bal: 20 }, medals: {} }; save(); g.card(); home(); }

  // step by step: a belt opens when the one before it is passed, a day when the day before it is finished. What is open stays open for practice.
  // S.top: the highest belt so far, S.far: its furthest day, S.kept: the missions done on that day while an earlier one is repeated
  const far = () => S.belt < S.top ? DAYS[S.belt].length : S.far, stow = () => { (S.at ??= {})[S.belt] = { day: S.day, done: S.done, exam: S.exam }; }, turnTo = b => { stow(); const a = S.at[b] || {}; S.belt = b; S.day = a.day || 0; S.done = a.done || []; S.exam = a.exam || 0; if (b == 8) S.dan ||= 1; };
  const toDay = i => { if (S.belt == S.top && S.day == S.far) S.kept = S.done; S.day = i; S.done = S.belt == S.top && i == S.far ? S.kept || [] : []; }, step1 = (b, open, f, why) => { b.classList.toggle('shut', !open); b.setAttribute('aria-disabled', !open); b.addEventListener('click', () => { if (open) f(); else { $('lifeC').textContent = why; $('lifeC').classList.remove('hey'); void $('lifeC').offsetWidth; $('lifeC').classList.add('hey'); } }); };
  const belts = () => { $('lifeSel').replaceChildren(...BELTS.map(([n, c], i) => { const open = i <= S.top, b = el('button', { ariaLabel: n + ' belt' + (open ? '' : ', locked') }); b.style.background = c; b.setAttribute('aria-current', i == S.belt); step1(b, open, () => { if (i != S.belt) { turnTo(i); save(); g.card(); home(); } }, `Pass the ${BELTS[i - 1]?.[0].toLowerCase()} belt test to open the ${n.toLowerCase()} belt.`); return b; }));
    const l = black() ? [] : [...DAYS[S.belt].map((_, i) => 'Day ' + (i + 1)), 'Belt test']; $('lifeDay').hidden = !l.length; $('lifeDay').replaceChildren(...l.map((n, i) => { const b = el('button', { textContent: n }); b.setAttribute('aria-pressed', i == S.day); step1(b, i <= far(), () => { if (i != S.day) { toDay(i); save(); home(); } }, `Finish day ${i} first.`); return b; })); };

  /* ---------- screens beside the athlete ---------- */
  function go(s) { stage = s; if (s != 'train') drop(); g.idle(); G.mode = s == 'train' ? 'train' : 'menu'; if (s != 'award') master(null); }
  async function home() {
    go('life'); $('lifeN').textContent = name(S.o); chip($('lifeB'), S.belt); $('lifeL').textContent = black() ? `Black belt · Dan ${S.dan}` : `${BELTS[S.belt][0]} belt · Level ${level()}`; bars($('lifeA'), Object.keys(ABLE));
    belts(); const p = plan(), passed = S.belt < S.top, list = $('lifeM'); $('lifeT').textContent = black() ? 'Tournaments' : due() ? `${BELTS[S.belt + 1][0]} belt test` : 'Today’s missions';
    const line = (ok, a, b) => el('li', { className: ok ? 'ok' : '' }, el('span', { textContent: a }), el('b', { textContent: b })); list.replaceChildren(...(black() ? EVENTS.map(e => line(S.medals[e.id], e.n, S.medals[e.id] ? ['Gold', 'Silver', 'Bronze'][S.medals[e.id] - 1] : '–')) : due() ? [line(1, 'All missions', 'Done'), line(S.exam, 'Show your kicks', S.exam ? 'Passed' : ''), line(0, 'Trial match', '')] : p.map((m, i) => { const [k] = m.split(' '), ok = S.done.includes(i); const e = line(ok, EX[k].t, ok ? 'Done ›' : unit(k, EX[k].n(S.belt)) + ' ›'); e.tabIndex = 0; e.setAttribute('role', 'button'); e.addEventListener('click', () => mission(i)); return e; })));
    const all = black() ? 1 : DAYS[S.belt].flat().length + 2, n = black() ? 1 : passed ? all : due() ? all - 2 + S.exam : DAYS[S.belt].slice(0, S.day).flat().length + S.done.length; $('lifeP').textContent = black() ? 'You reached the black belt' : passed ? `${BELTS[S.belt][0]} belt passed` : `Next: ${BELTS[S.belt + 1][0].toLowerCase()} belt test`; $('lifeQ').textContent = black() ? '' : passed ? 'Open for practice' : `${n} of ${all} ready`; const bar = $('lifeI'); bar.style.width = n / all * 100 + '%'; bar.style.background = BELTS[Math.min(8, S.belt + 1)][1] == '#131315' ? '#c9a24a' : BELTS[S.belt + 1]?.[1] || '#c9a24a';
    $('lifeC').textContent = black() ? '' : `Today’s coaches: ${pair().map(c => COACH[c]).join(' and ')}`;
    const t = $('lifeGo'); t.textContent = black() ? 'Tournaments' : due() ? 'Belt test' : 'Train'; $('lifeF').hidden = ageOf(S.o) < 4; g.show('life'); stand();
  }
  async function stand() { if (!S) return; const id = await mine(); body = id; if (!T.bout && G.mode == 'menu' && !g.busy()) { wear(id); blue.a.dress('dobok'); } }
  const chip = (e, b) => e.style.background = BELTS[b][1], bars = (e, l) => e.replaceChildren(...l.map(k => { const i = el('i'); i.style.width = S.ab[k] + '%'; return el('div', {}, el('span', { textContent: ABLE[k] }), el('u', {}, i), el('b', { textContent: S.ab[k] })); }));
  const unit = (k, n) => k == 'balance' || k == 'stretch' ? `0:${String(n).padStart(2, '0')}` : n;

  // Grandmaster Abdulhameed (or today's coach) as a figure of his own; the corner coaches stay away
  let man = null; function master(ch, x = 0, z = 0, face = 0) { if (!ch) { man?.a.dispose(); man = null; return; } if (man?.ch != ch) { man?.a.dispose(); const c = !!g.trainer(ch); man = new Fighter(scene, 5, c ? { coach: 1, ch } : { kit: 'blue', ch }); man.ch = ch; if (!c) man.a.dress('dobok'); } man.reset(x, z, face); man.base = full(CORNER.up); man.pose = { ...man.base }; man.plant(); return man; }
  function award(title, how, list) {
    go('award'); $('awT').textContent = title; $('awL').replaceChildren(...list.map(([a, b]) => el('li', { className: 'ok' }, el('span', { textContent: a }), el('b', { textContent: b })))); $('awN').textContent = how; $('awB').replaceChildren(...BELTS.map((b, i) => { const e = el('i', { className: i == S.belt ? 'on' : i > S.belt ? 'far' : '' }); e.style.background = b[1]; return e; })); g.show('award');
    mine().then(id => { if (stage != 'award') return; wear(id); blue.a.dress('dobok'); blue.reset(0, -.55 + .42, -Math.PI / 2); blue.base = full(POSE.stand); blue.pose = { ...blue.base }; blue.plant(); master('hameed', 0, -.55 - .42, -Math.PI / 2); g.confetti(); sound.cheer(2); });
  }
  function dayEnd() {
    go('rest'); const l = Object.entries(gains); $('reL').replaceChildren(...[['Training finished', `${DAYS[S.belt]?.[0].length || 4} missions`], ...l.map(([k, v]) => [ABLE[k], '+' + v])].map(([a, b]) => el('li', { className: 'ok' }, el('span', { textContent: a }), el('b', { textContent: b })))); gains = {}; g.show('rest2'); master(g.trainer(lead()) ? lead() : 'hameed', 0, -.55 - .42, -Math.PI / 2); blue.reset(0, -.13, -Math.PI / 2); blue.base = full(POSE.stand); blue.pose = { ...blue.base }; blue.plant(); stand();
  }

  /* ---------- the training hall ---------- */
  const std = (c, r = .6) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  let kitted = null; function things() {
    if (kitted) return kitted; const dark = std('#8c1420', .5), white = std('#eef0f4', .6), steel = std('#8b919c', .35), navy = std('#1a3f9e', .55), black = std('#15171c', .6), bag = new THREE.Group(), swing = new THREE.Group(); swing.position.y = 3.4; bag.add(swing);
    add(swing, new THREE.CylinderGeometry(.18, .18, 1.35, 28), dark, 0, -2.2); add(swing, new THREE.CylinderGeometry(.183, .183, .09, 28), white, 0, -1.72); add(swing, new THREE.CylinderGeometry(.183, .183, .09, 28), white, 0, -2.66); add(swing, new THREE.CylinderGeometry(.012, .012, 1.52, 8), steel, 0, -.76);
    const shield = new THREE.Group(); add(shield, new THREE.BoxGeometry(.42, .62, .13), navy); add(shield, new THREE.BoxGeometry(.43, .07, .135), white, 0, .2); add(shield, new THREE.BoxGeometry(.43, .07, .135), white, 0, -.2);
    const pad = new THREE.Group(); const p1 = add(pad, new THREE.CylinderGeometry(.115, .115, .045, 26), dark, 0, .20); p1.rotation.x = Math.PI / 2; p1.scale.z = 1.35; const p2 = add(pad, new THREE.CylinderGeometry(.075, .075, .05, 26), white, 0, .20); p2.rotation.x = Math.PI / 2; p2.scale.z = 1.35; add(pad, new THREE.CylinderGeometry(.018, .018, .16, 10), black, 0, 0);
    const rope = new THREE.Group(), pts = Array.from({ length: 25 }, (_, i) => { const x = i / 12 - 1; return V3(x * .5, -(Math.max(0, 1 - x * x) ** .62), 0); }); add(rope, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .013, 6), std('#ffb300', .5));
    const off = std('#e8ecf4', .7), lit = new THREE.MeshBasicMaterial({ color: '#ffd23f' }), spots = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .012, 32), off); m.position.set(x * .85, .008, z * .85); m.receiveShadow = true; return m; });
    return kitted = { bag, swing, shield, pad, rope, spots, off, lit };
  }
  // the class: a partner and two others, who train behind
  async function gather() { const ids = []; for (let i = 0; i < 3; i++) ids.push(await own.make(mates(i), true)); return ids; }
  function drop() { token++; if (crew) { for (const f of crew) f.a.dispose(); crew = null; } scene.remove(root); root.clear(); E = null; blue.a.lift = 0; G.auto2 = 0; $('tr').hidden = true; document.body.classList.remove('training'); locks(); }
  const mate = (id, x, z, h) => { const f = new Fighter(scene, 6, { kit: 'blue', ch: id }); f.ch = id; f.a.dress('dobok'); f.reset(x, z, h); f.t = rnd(.4, 2); return f; };
  const dummy = (pos, y = null) => { const at = h => V3(pos.x, (y ?? (h ? 1.52 : 1.12) * blue.a.S), pos.z), d = { pos, move: null, moved: -9, safe: 0, guard: 0, gz: null, down: false, caught: -9, booted: -99, fooled: -99, fell: -99, tell: null, opens: -9, a: { headPoint: () => at(1), trunkPoint: () => at(0), p: { pelvis: V3(pos.x, .9, pos.z) } } }; return d; };

  // before and after an exercise
  let brief = null; function card(o) { brief = o; $('brT').textContent = o.t; $('brS').textContent = o.s || ''; $('brH').textContent = o.how; $('brA').hidden = !o.bars; if (o.bars) bars($('brA'), o.bars); $('brGo').textContent = o.go; $('brX').textContent = o.back || 'Back'; $('tr').hidden = true; G.mode = 'train'; g.show('brief'); }
  function next() {
    if (due()) return test(); const i = plan().findIndex((_, i) => !S.done.includes(i)); if (i < 0) return finishDay(); mission(i); }
  function mission(i) { const [k, id] = plan()[i].split(' ');
    prepare(k, id, S.belt).then(ok => ok && card({ t: EX[k].t, s: `${BELTS[S.belt][0]} belt · Mission ${i + 1} of ${plan().length}`, how: EX[k].how(id, S.belt), go: 'Start', f: () => run(), x: home }));
  }
  function finishDay() { S.day++; S.done = []; if (S.belt == S.top) { if (S.day > S.far) { S.far = S.day; S.kept = []; } else if (S.day == S.far) S.done = S.kept || []; } save(); g.card(); dayEnd(); }
  function test() { if (!S.exam) return prepare('exam', null, S.belt).then(ok => ok && card({ t: `${BELTS[S.belt + 1][0]} belt test`, s: 'First part: your kicks', how: EX.exam.how(), go: 'Start', f: () => run(), x: home })); trial('trial'); }
  // sets the hall up for one exercise, so that it already stands behind the card
  let busy = 0; const wait = s => { const e = $('wait'); e.dataset.was ??= e.textContent; e.textContent = s || e.dataset.was; e.hidden = !s; };
  async function prepare(k, id, b) {
    if (busy) return false; busy = 1; const late = setTimeout(() => wait('Getting the class ready…'), 250); let ids, me; try { ids = await gather(); me = await mine(); } finally { busy = 0; clearTimeout(late); wait(''); } if (stage != 'life' && stage != 'train') return false; body = me; drop(); go('train'); const my = ++token, H = things(), S0 = blue.a.S; wear(me); blue.a.dress('dobok'); blue.w = tuned(g.build(S.o.kg)); scene.add(root);
    const mv = id && MOVES[id], far = mv ? mv.reach[1] * blue.a.R + mv.adv * .72 * blue.a.S : 1.5 * S0; E = { k, id, b, need: k == 'exam' ? 0 : EX[k].n(b), n: 0, on: 0, t: 0, left: EX[k].time ? EX[k].time(b) : 0, far, foe: dummy(V3(0, 0, 1)), home: V3(0, 0, 1 - far), hints: 0 }; crew = [];
    const face = /rope|balance/.test(k) ? -Math.PI / 2 : 0; blue.reset(0, face ? 0 : E.home.z, face);
    if (/pads|shield|sudden|combo|dodge|exam/.test(k)) { const z = k == 'dodge' ? 1.1 : /shield/.test(k) ? 1.34 : 1.36; E.p = mate(ids[0], 0, z, Math.PI); E.p.base = k == 'dodge' ? STANCE : full(POSE.stand); if (k == 'dodge') { E.foe = E.p; E.p.a.dress('bow'); } crew.push(E.p); }
    if (k == 'exam') { E.list = Object.keys(FROM).filter(x => FROM[x] <= b && !LATER.test(x) && x != 'cancel' && x != 'jireugi' && x != 'dollyoF'); if (E.list.length < 3) E.list.push(...E.list); E.need = E.list.length; }
    if (k == 'bag') { root.add(H.bag); H.bag.position.set(0, 0, 1.17); H.swing.rotation.set(0, 0, 0); } if (/shield/.test(k)) root.add(H.shield); if (/pads|sudden|combo|exam/.test(k)) root.add(H.pad); if (k == 'rope') root.add(H.rope); if (k == 'steps') { root.add(...H.spots); H.spots.forEach(m => m.material = H.off); E.foe = dummy(V3(0, 0, 6)); blue.reset(0, 0, 0); E.at = 0; }
    if (k == 'class') { E.foe = dummy(V3(0, 0, 9)); blue.reset(0, 0, 0); E.home = V3(); ids.forEach((q, i) => { const [x, z] = [[1.35, -.75], [1.35, .75], [2.6, 0]][i], f = mate(q, x, z, 0); f.home = V3(x, 0, z); f.foe = dummy(V3(x, 0, z + 9)); crew.push(f); }); }
    else for (const [i, q] of ids.slice(E.p ? 1 : 0, 3).entries()) { const x = 2.3 + i * .5, z = [-1.5, 1.9, .3][i], f = mate(q, x, z, i % 2 ? Math.PI : 0); f.home = V3(x, 0, z); f.foe = dummy(V3(x, 0, z + (i % 2 ? -1.4 : 1.4))); f.solo = 1; crew.push(f); }
    const c = k == 'exam' ? 'hameed' : lead(), spot = k == 'class' ? [-.1, 2.6] : /rope|balance/.test(k) ? [.75, 1.25] : [1.15, 1.9]; master(c, ...spot, Math.atan2(blue.pos.x - spot[0], blue.pos.z - spot[1])); G.camA = undefined; E.cam = null; return my == token;
  }
  // where to stand for the kick that is asked now
  const range = () => { const k = E.k, mv = MOVES[k == 'exam' ? E.list[Math.min(E.n, E.need - 1)] : k == 'combo' ? G.now - (E.pushed ?? -9) < 1.9 ? E.id : 'cut' : E.id || (E.up == 'head' ? 'dollyoHead' : 'dollyoF')]; return mv.reach[1] * blue.a.R + mv.adv * .55 * blue.a.S; };
  const VERB = { rope: 'Jump', stretch: 'Lift' };
  function run() { const k = E.k; E.on = 1; E.t = 0; E.wait = k == 'pads' ? 3 : 1; G.mode = 'train'; g.show(null); $('tr').hidden = false; document.body.classList.add('training'); document.body.dataset.ex = k; $('trBars').replaceChildren(); bars($('trBars'), EX[k].up); $('trBars').hidden = !EX[k].up.length; $('trT').textContent = EX[k].t; $('act').hidden = !VERB[k]; $('act').textContent = VERB[k] || ''; $('gauge').hidden = !/stretch|balance/.test(k); $('gauge').className = k; $('beat').hidden = k != 'class'; E.beat = k == 'class' ? -1.6 : 0; tellCoach(k == 'class' ? 'Together! Hana, dul, set!' : k == 'exam' ? 'Show me your kicks.' : 'Ready? Go!'); locks(); show(); }
  const show = () => { const k = E.k, sec = /stretch|balance/.test(k); $('trN').textContent = sec ? `${E.n.toFixed(0)} / ${E.need}` : `${E.n} / ${E.need}`; $('trTL').textContent = k == 'class' ? 'IN TIME' : EX[k].time ? 'TIME' : k == 'exam' ? 'KICK' : 'ROUND'; if (EX[k].time) $('trL').textContent = Math.max(0, E.left).toFixed(E.left < 10 ? 1 : 0); };
  function tellCoach(s) { const b = $('bub'); b.firstElementChild.textContent = s; b.lastElementChild.textContent = COACH[man?.ch] || ''; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); if (man && !man.busy) { const p = any(['explain', 'talk', 'other']); man.play([{ p: full(CORNER[p]), d: .3, hold: .9 }, { p: full(CORNER.up), d: .4 }]); } }
  const note = (a, b = '') => g.pop(0, a, b);
  function end(ok) {
    if (!E?.on) return; E.on = 0; const { k, id, b } = E, again = () => prepare(k, id, b).then(o => o && run()); blue.a.lift = 0; document.body.classList.remove('training'); locks();
    if (!ok) { sound.buzz(); return card({ t: 'Almost!', s: `${EX[k].t}: ${Math.floor(E.n)} of ${E.need}`, how: E.tip || 'Take a breath and try again. You lose nothing.', go: 'Try again', f: again, x: home }); }
    sound.cheer(1); if (k == 'exam') { S.exam = 1; save(); return card({ t: 'Your kicks passed!', s: `${E.n} of ${E.need} kicks`, how: 'Second part: a trial match against a club mate. Play it to the end.', go: 'Trial match', f: () => trial('trial'), x: home }); }
    const up = EX[k].up; up.forEach((q, i) => { const v = Math.min(100 - S.ab[q], up.length > 1 ? 3 : 5); S.ab[q] += v; gains[q] = (gains[q] || 0) + v; }); const i = plan().findIndex((m, i) => !S.done.includes(i) && m == [k, id].filter(Boolean).join(' ')); if (i >= 0) S.done.push(i); save();
    card({ t: any(['Well done!', 'Good work!', 'Mission done!']), s: `${EX[k].t}: ${Math.floor(E.n)} of ${E.need}`, how: up.map(q => `${ABLE[q]} is ${S.ab[q]} now.`).join(' '), bars: up, go: S.done.length == plan().length ? 'Finish' : 'Next mission', f: next, x: home, back: 'My career' });
  }
  const hitIt = () => { E.n++; show(); if (E.n >= E.need) { E.on = 2; setTimeout(() => { if (E?.on == 2) { end(true); } }, 750); } };

  /* ---------- matches of the career ---------- */
  const tuned = w => { const a = S.ab, k = x => (x - 50) / 100; return { ...w, power: w.power * (1 + .3 * k(a.pow)), quick: w.quick * (1 + .16 * k(a.spd)), cost: w.cost * (1 - .3 * k(a.fit)), m: w.m * (1 + .2 * k(a.bal)) }; };
  async function trial(id) {
    if (busy) return; busy = 1; wait('Getting ready…'); let me, foe; try { me = await mine(); foe = await own.make(mates(0), true); } finally { busy = 0; wait(''); } const d = division(S.o); go(''); body = me; T.bout = { off: 1, life: 1, id, side: 0, foe, bot: 1, names: [name(S.o), 'Club mate'], secs: S.belt < 3 ? 45 : 60, gap: true, kg: d.kg, belt: Math.min(8, S.belt) }; T.lvl = S.belt < 3 ? 0 : S.belt < 6 ? 1 : 2; wear(me); F[1].wear(foe); blue.w = tuned(g.build(S.o.kg)); F[1].w = g.build(S.o.kg); { const u = .80 + S.belt * .045; F[1].w.quick *= u; F[1].w.power *= u; } const c = pair().filter(g.trainer); g.cast(c[0] || 'hameed', c[1] || 'raheem'); g.names(); document.body.classList.add('tour'); locks(); g.newMatch();
  }
  function ended(w) { const b = T.bout; $('home').textContent = b.id == 'trial' ? 'Continue' : 'My career'; if (b.over) return; b.over = 1; b.won = [...G.match.won]; b.win = w == 0; if (b.id == 'trial') { S.exam = 0; S.day = 0; S.done = []; if (S.belt == S.top) { S.top++; S.far = 0; S.kept = []; } turnTo(S.belt + 1); save(); } }
  function exit() { const b = T.bout; T.bout = null; T.lvl = null; document.body.classList.remove('tour'); locks(); g.card(); if (b?.over && b.id == 'trial') award(black() ? 'Black belt, Dan 1!' : `${BELTS[S.belt][0]} belt!`, NEW[S.belt], [[`${BELTS[S.belt - 1][0]} belt kicks`, 'Passed'], ['All missions', 'Passed'], ['Trial match', `${b.win ? 'Won' : 'Played'} ${b.won.join(' – ')}`]]); else home(); }
  // kicks that a later belt teaches stay grey, in training and in the career's matches
  const limit = () => E && G.mode == 'train' ? E.b : T.bout?.life ? T.bout.belt : T.bout ? 8 : 9, locked = id => (FROM[id] ?? 0) > limit();
  function locks() { const b = limit(); document.querySelectorAll('.btns [data-k]').forEach(e => { const s = e.querySelector('span'); if (!s) { e.classList.toggle('lock', locked(e.dataset.k)); return; } e.was ??= s.textContent; const no = locked(e.dataset.k); e.classList.toggle('lock', no); s.textContent = no ? BELTS[FROM[e.dataset.k]][0] + ' belt' : e.was; }); }
  const may = id => { const l = T.bout?.belt ?? 8; if ((FROM[id] ?? 0) <= l) return id; const L = Object.keys(FROM).filter(k => FROM[k] <= l && k != 'double' && k != 'apchagi' && k != 'cancel' && k != 'jireugi'); return any(L); };

  /* ---------- tournaments with the black belt ---------- */
  function events() { go('events'); const a = ageOf(S.o); $('evL').replaceChildren(...EVENTS.map((e, i) => { const was = EVENTS[i - 1], shut = was && !S.medals[was.id], b = el('button', {}, el('b', { textContent: e.n }), el('small', { textContent: S.medals[e.id] ? `${e.s.split('.')[0]} · ${['Gold', 'Silver', 'Bronze'][S.medals[e.id] - 1]}` : shut ? `Opens with a medal in the ${was.n}` : e.s })); b.disabled = shut || a < 7; b.addEventListener('click', () => { stage = ''; g.tour().begin({ ...e, me: S.o, kg: division(S.o).kg, name: name(S.o), div: division(S.o) }); }); return b; })); $('evP').textContent = a < 7 ? 'Tournaments start at 7 years. Friendly matches are open.' : `Your division: ${division(S.o).name}, ${division(S.o).text}`; g.show('events'); stand(); }
  function result(id, place) { const m = Math.min(3, place + 1), first = id == 'champ' && place == 0 && S.dan < 2; if (!S.medals[id] || m < S.medals[id]) S.medals[id] = m; if (first) S.dan = 2; save(); g.card(); return first; }

  /* ---------- one moment of training ---------- */
  const padAt = () => { const H = kitted, h = E.p.a.p.handL; return h.clone().add(V3(0, .20 * E.p.a.S + .02, 0)); }, PAD = { trunk: { AFx: .20, AFy: -.20, AFz: .44, AFe: 40 }, head: { AFx: .20, AFy: .20, AFz: .42, AFe: 50 }, down: { AFx: .28, AFy: -.60, AFz: .02 }, hold: { AFx: .16, AFy: -.22, AFz: .32, ABx: -.16, ABy: -.22, ABz: .32, AFe: 45, ABe: 45, clz: 10, py: .91, Fz: .16, Bz: -.16 } };
  const aim = z => E.k == 'bag' ? V3(0, (z == 'head' ? 1.5 : 1.12) * blue.a.S, 1.0) : E.k == 'shield' ? kitted.shield.position.clone() : E.k == 'dodge' ? (z == 'head' ? E.p.a.headPoint() : E.p.a.trunkPoint(.35)) : E.p ? padAt() : null;
  const kickOf = m => m.id == 'air' ? m.mv.zone == 'head' ? 'dollyoHead' : 'dollyoF' : m.id, same = (a, b) => a == b || /^dollyoF?$/.test(a) && /^dollyoF?$/.test(b);
  function kicks() { // the player's kick against bag, pad, shield or partner
    const m = blue.move; if (!m) return; if (!m.done && m.t >= m.mv.impact - .012) {
      m.done = 1; sound.whoosh(0); if (Math.random() < .5) sound.shout(S.o.sex == 'f' ? 1 : 0, .6); const t = aim(m.mv.zone); if (!t || !E.on) return; const f = blue.fwd, rel = t.clone().sub(blue.pos).setY(0), d = rel.dot(f), lat = Math.abs(rel.dot(V3(f.z, 0, -f.x))), [lo, best, hi] = m.mv.reach.map(x => x * blue.a.R);
      if (d > lo - .2 && d < hi && lat < .4) { m.contact = () => aim(m.mv.zone) || t; m.seen = { q: 1 - clamp(Math.abs(d - best) / (d > best ? hi - best : best - lo + .2)) }; } else if (E.k != 'sudden') note(d >= hi ? 'Too far' : 'Too close');
    } else if (m.seen && m.t >= m.mv.impact) { const q = m.seen.q; m.seen = null; struck(kickOf(m), q, m); }
  }
  function struck(id, q, m) {
    const H = kitted, k = E.k, tired = blue.wind < 26, p = clamp((.55 + .45 * q) * (tired ? .45 : 1) * (.8 + S.ab.pow / 250)); sound.hit(.35 + p * .65, tired, m.mv.zone == 'head');
    if (k == 'bag') E.sv = (E.sv || 0) + 1.5 * p; if (k == 'shield' || k == 'combo') E.back = (E.back || 0) + (m.mv.push ? .34 : .2) * p; if (k == 'pads' || k == 'sudden' || k == 'exam') E.jolt = 1;
    if (!E.on || E.on == 2) return;
    if (k == 'bag' || k == 'shield') { if (!same(id, E.id)) return note(NAMES[E.id] + ' now'); if (tired) { E.tip = 'You kicked while out of breath. Wait a moment between the kicks.'; return note('Weak', 'Breathe first'); } note(Math.round(p * 100) + '%', any(['Power', 'Strong'])); hitIt(); if (E.n % 5 == 0) tellCoach(any(PRAISE)); }
    else if (k == 'pads') { if (!same(id, E.id)) return note(NAMES[E.id] + ' now'); hitIt(); }
    else if (k == 'combo') { if (id == 'cut') { E.pushed = G.now; E.pad = E.id == 'dollyoHead' ? 'head' : 'trunk'; note('Now!', NAMES[E.id]); } else if (same(id, E.id) && G.now - (E.pushed ?? -9) < 1.9) { E.pushed = -9; hitIt(); note('Combo!', `${E.n} of ${E.need}`); } else if (tired && G.now - (E.pushed ?? -9) < 1.9) { E.tip = 'You kicked while out of breath, so the kick stayed low. Breathe between the combinations.'; note('Weak', 'Breathe first'); } else note('Push first'); }
    else if (k == 'exam') { if (same(id, E.list[E.n])) { hitIt(); note('Passed', NAMES[id]); E.ask = 1.1; } }
    else if (k == 'dodge') { if (E.open > 0) { E.open = 0; E.wait = 1.3; hitIt(); note('Counter!', `${E.n} of ${E.need}`); E.p.spr.vz -= 150 * p; } else note('Wait', 'Dodge first'); }
  }
  const HOME = f => { if (f.busy) return; const d = f.home.clone().sub(f.pos), l = d.length(); f.wish = l < .07 ? { f: 0, s: 0 } : { f: clamp(d.dot(f.fwd) * 3, -1, 1), s: clamp(d.dot(V3(f.fwd.z, 0, -f.fwd.x)) * 3, -1, 1) }; };
  const posed = (P, dt, lookAt) => { blue.a.root.set(blue.pos.x, 0, blue.pos.z); blue.a.heading = blue.head; blue.a.look = lookAt; blue.a.solve(P, dt); };
  function step(dt) {
    G.now += dt; G.queue.forEach(q => q.t -= dt); const now = G.queue.filter(q => q.t <= 0); G.queue = G.queue.filter(q => q.t > 0); now.forEach(q => q.f()); if (!E) return; const k = E.k, H = kitted, on = E.on == 1, I = G.input;
    if (on && (E.wait -= dt) > 0 && k == 'pads') { const n = Math.ceil(E.wait); if (n != E.cd) { E.cd = n; note(String(n), 'Ready'); sound.tick(); } } const live = on && (k != 'pads' || E.wait <= 0);
    if (live) { E.t += dt; if (EX[k].time) { E.left -= dt; $('trL').textContent = Math.max(0, E.left).toFixed(E.left < 10 ? 1 : 0); if (E.left <= 0) { const m = blue.move; if (!(m && (!m.done || m.seen))) return end(false); } } }
    // partner, pad and shield
    if (E.p && k != 'dodge') {
      const p = E.p; E.back = Math.max(0, (E.back || 0) - dt * .55); const z = (k == 'shield' ? 1.34 : 1.36) + E.back; p.pos.z = lerp(p.pos.z, z, Math.min(1, dt * 12)); let want = 'trunk'; if (k == 'shield') want = 'hold'; else if (k == 'pads') want = MOVES[E.id].zone; else if (k == 'combo') { if (G.now - (E.pushed ?? -9) > 1.9) E.pad = 'trunk'; want = E.pad || 'trunk'; } else if (k == 'sudden') want = E.up || 'down'; else if (k == 'exam') want = MOVES[E.list[Math.min(E.n, E.need - 1)]].zone; p.hold = PAD[want]; p.wish = { f: 0, s: 0 };
      p.update(dt, blue, false); if (k == 'shield') { const c = p.a.p.handL.clone().add(p.a.p.handR).multiplyScalar(.5); H.shield.position.copy(c).addScaledVector(p.fwd, .07); H.shield.rotation.set(-.08, p.head, 0); H.shield.scale.setScalar(.72 + .28 * p.a.S); E.foe = Object.assign(E.foe, { pos: H.shield.position.clone().setY(0) }); E.foe.a.trunkPoint = E.foe.a.headPoint = () => H.shield.position.clone(); }
      else { E.jolt = Math.max(0, (E.jolt || 0) - dt * 5); H.pad.position.copy(p.a.p.handL); H.pad.scale.setScalar(.8 + .25 * p.a.S); H.pad.rotation.set(.12 + E.jolt * .7, p.head + .25, 0); const at = padAt(); E.foe.pos = at.clone().setY(0); E.foe.a.trunkPoint = E.foe.a.headPoint = () => padAt(); }
    }
    if (k == 'bag') { E.sa = (E.sa || 0) + (E.sv || 0) * dt; E.sv = ((E.sv || 0) - E.sa * 9 * dt) * Math.exp(-dt * 1.3); H.swing.rotation.x = -E.sa * .16; }
    if (live) EXTRA[k]?.(dt, I);
    if (!E) return;
    // the player's athlete
    if (k == 'rope') { blue.hold = { AFx: .40, AFy: -.52, AFz: .12, ABx: -.40, ABy: -.52, ABz: .12, AFe: 30, ABe: 30, py: E.jump > 0 ? .95 : .935 }; blue.base = full(POSE.stand); blue.wish = { f: 0, s: 0 }; blue.update(dt, null, false); const h = blue.a.p.handL.clone().add(blue.a.p.handR).multiplyScalar(.5), y = h.y - (blue.a.lift || 0); H.rope.position.set(blue.pos.x, y + (blue.a.lift || 0) * .5, blue.pos.z); const w = blue.a.p.handL.distanceTo(blue.a.p.handR); H.rope.scale.set(w, y - .01, y - .01); H.rope.rotation.set((E.ph || 0) * 2 * Math.PI, blue.head, 0, 'YXZ'); }
    else if (k == 'balance') { const x = E.x || 0, u = E.foot ??= 0; E.foot = lerp(u, on && !(E.down > 0) ? 1 : 0, Math.min(1, dt * 7)); posed({ ...full(POSE.stand), px: .03 * E.foot, Fx: lerp(.11, .035, E.foot), kB: E.foot, kaz: -4, kel: lerp(-70, 4, E.foot), kfl: 98, krho: 0, kank: 50, plx: x * 7, clx: x * 20, hrol: -x * 10, AFx: .56, AFy: -.05 + x * .22, AFz: .10, ABx: -.56, ABy: -.05 - x * .22, ABz: .10, AFe: 70, ABe: 70 }, dt, V3(-6, 1.5 * blue.a.S, blue.pos.z)); }
    else if (k == 'stretch') { const u = smooth(0, 1, E.h || 0); E.anim ??= compile({ ...MOVES.dollyoHead, adv: 0 }, { ...STANCE }, 46); const P = E.anim.sample(MOVES.dollyoHead.impact * u, {}); P.rz = 0; posed({ ...STANCE, ...P }, dt, V3(0, 1.5 * blue.a.S, 4)); }
    else {
      if (E.on) g.control(dt, blue, { x: I.x, y: I.y, guard: I.guard }, E.foe); const still = !I.x && !I.y; if (/bag|pads|shield|sudden|combo|exam|class/.test(k) && still && !blue.busy) { blue.home = k == 'class' ? E.home : V3(0, 0, E.foe.pos.z - range()); HOME(blue); }
      blue.update(dt, E.foe, true); if (!/class|steps/.test(k)) { const gap = E.foe.pos.distanceTo(blue.pos), min = k == 'bag' ? .5 : .55; if (gap < min) blue.pos.addScaledVector(blue.fwd, gap - min); } const r = Math.hypot(blue.pos.x, blue.pos.z); if (r > 2.4) blue.pos.multiplyScalar(2.4 / r); kicks();
    }
    for (const f of crew || []) if (f !== E.p) { // the others
      if (f.solo) { f.t -= dt; if (f.t < 0 && !f.busy) { f.t = rnd(1.4, 3); const l = Object.keys(FROM).filter(x => FROM[x] <= S.belt && x != 'double' && x != 'cancel' && x != 'jireugi'); f.start(any(l), f.foe); } } HOME(f); f.update(dt, f.foe, true); if (f.move && !f.move.done && f.move.t > f.move.mv.impact) f.move.done = 1; f.wind = 100;
    }
    if (man) { man.wish = { f: 0, s: 0 }; man.update(dt, { pos: blue.pos, a: { headPoint: () => blue.a.p.head.clone() } }, false); }
  }
  const EXTRA = {
    class(dt) { // the count: everybody kicks on the beat
      const gap = Math.max(1.55, 2.4 - E.b * .11), was = E.beat; E.beat += dt; $('beat').firstElementChild.style.width = clamp((E.beat < 0 ? E.beat + gap : E.beat) / gap) * 100 + '%'; if (E.n0 === undefined) E.n0 = 0; const late = E.beat > hitTime() + .02;
      if (late && !E.judged && E.n0) { E.judged = 1; $('trL').textContent = 'Miss'; } if (E.beat < (E.n0 || was < 0 && E.beat < 0 ? E.beat < 0 ? 0 : gap : 0)) return; if (E.n0 && E.beat < gap) return;
      if (E.n0 >= E.need * 2) return end(false); E.n0++; E.beat = 0; E.judged = E.early ? 1 : 0; E.early = 0; sound.tick(); g.say(HANA[(E.n0 - 1) % 10], NAMES[E.id], 'count'); for (const f of crew) if (!f.busy) f.start(E.id, f.foe); setTimeout(() => sound.shout(0, .5), 120); if (E.n0 % 6 == 0) tellCoach(any([...PRAISE, 'Kick with the count!', 'Lift the knee first.']));
    },
    sudden(dt) { E.gap ??= rnd(1, 2); $('trL').textContent = `${E.seen || 0} / 15`; if (!E.up) { if ((E.gap -= dt) > 0 || blue.busy) return; if ((E.seen || 0) >= 15) return end(false); E.seen = (E.seen || 0) + 1; E.up = E.b >= 3 && Math.random() < .5 || E.b < 1 ? 'head' : Math.random() < .45 ? 'head' : 'trunk'; E.win = 1.5 - E.b * .085; E.hitNow = 0; sound.whoosh(0); } else if ((E.win -= dt) < 0 && !E.hitNow) { note('Too slow'); E.up = null; E.gap = rnd(.9, 2.2); } else if (E.hitNow && !blue.busy) { E.up = null; E.gap = rnd(.9, 2.2); } },
    steps() { const H = kitted, to = H.spots[E.at]; if (to.material !== H.lit) { H.spots.forEach(m => m.material = H.off); if (E.n || E.on0) to.material = H.lit; } if (!E.on0) { E.on0 = 1; E.at = 1 + Math.floor(Math.random() * 4); return; } if (blue.pos.distanceTo(to.position.clone().setY(0)) < .3) { sound.tick(); hitIt(); if (E?.n % 6 == 0) tellCoach(any(['Small steps!', 'Stay on your toes!', 'Faster!'])); E.at = E.at ? 0 : 1 + Math.floor(Math.random() * 4); } },
    rope(dt) { const per = Math.max(.56, .92 - E.b * .05); if (E.trip > 0) { E.trip -= dt; E.ph = .3; blue.a.lift = 0; return; } const was = E.ph ?? .3; E.ph = (was + dt / per) % 1; if (E.jump > 0) { E.jump -= dt; const u = 1 - E.jump / .44; blue.a.lift = Math.max(0, 4 * u * (1 - u) * .17); } else blue.a.lift = 0; if (E.ph < was) { if (blue.a.lift > .035) { sound.tick(); hitIt(); if (E?.n % 15 == 0) tellCoach(any(PRAISE)); } else { E.trip = .7; E.jump = 0; note('Oops', 'Jump as it comes down'); sound.hit(.2, true); } } },
    stretch(dt) { E.h = clamp((E.h || 0) + (E.hold ? .62 : -.5) * dt); const c = .70 + .15 * Math.sin(E.t * (.5 + E.b * .11)), w = .155 - E.b * .009 + S.ab.bal / 1500, ok = Math.abs(E.h - c) < w, e = $('gauge'); e.style.setProperty('--c', c); e.style.setProperty('--w', w); e.style.setProperty('--v', E.h); if (ok) { E.n = Math.min(E.need, E.n + dt); show(); if (E.n >= E.need) end(true); } },
    balance(dt, I) { if (E.down > 0) { E.down -= dt; E.x = E.vx = 0; return; } E.x ??= .05; E.vx ??= 0; const gust = Math.sin(E.t * 1.7) * .7 + Math.sin(E.t * 2.9 + 1) * .5; E.vx += (E.x * 2.4 + gust * (.85 + E.b * .13) + I.x * 4.2) * dt; E.vx *= Math.exp(-dt * 1.6); E.x += E.vx * dt; const e = $('gauge'); e.style.setProperty('--v', clamp(.5 + E.x / 2)); e.style.setProperty('--c', .5); e.style.setProperty('--w', .3); if (Math.abs(E.x) > 1) { E.down = 1.1; note('Foot down', 'Try again'); return; } if (Math.abs(E.x) < .6) { E.n = Math.min(E.need, E.n + dt); show(); if (E.n >= E.need) end(true); } },
    exam(dt) { const id = E.list[E.n]; $('trL').textContent = NAMES[id] || ''; if (E.asked != E.n) { if ((E.ask = (E.ask ?? .6) - dt) > 0) return; E.asked = E.n; E.clock = 10 - E.b * .7; g.say(NAMES[id], 'Show it on the pad', 'go'); sound.tick(); } if ((E.clock -= dt) < 0) { E.tip = 'You have only a few seconds for each kick. Press the button that the Grandmaster names.'; end(false); } },
    dodge(dt) {
      const p = E.p, d = p.pos.distanceTo(blue.pos) / p.a.R; $('trL').textContent = `${E.round || 0} / 16`; if (E.open > 0 && (E.open -= dt) <= 0) { note('Too late', 'Kick at once'); E.wait = 1; }
      if (p.move && !p.move.done && p.move.t >= p.move.mv.impact - .012) { const m = p.move, f = p.fwd, z = m.mv.zone, t = z == 'head' ? blue.a.headPoint() : blue.a.trunkPoint(.35), far = t.clone().sub(p.pos).setY(0).dot(f), out = far > m.mv.reach[2] * p.a.R * .97, held = blue.guard > .05; m.done = 1; sound.whoosh(1); if (!out) m.contact = () => z == 'head' ? blue.a.headPoint() : blue.a.trunkPoint(.35); if (out || held) { if (held) sound.hit(.35, true); note(out ? 'Dodged!' : 'Blocked!', 'Now kick'); E.open = 1.7; } else { sound.hit(.7); blue.spr.vz -= 150; note('Hit', 'Step back or block'); E.wait = 1.2; } }
      p.wish = { f: 0, s: 0 }; if (!p.busy) { const want = E.open > 0 ? 1.4 : 1.75; p.wish.f = Math.abs(d - want) > .12 ? clamp((d - want) * 2, -1, 1) : 0; if (E.tell > 0) { p.wish.f = 0; if ((E.tell -= dt) <= 0) { p.tell = null; p.start(E.pl, blue); } } else if (!(E.open > 0) && (E.wait -= dt) <= 0 && !blue.busy) { if ((E.round || 0) >= 16) return end(false); E.round = (E.round || 0) + 1; E.pl = Math.random() < .3 ? 'dollyoHead' : 'dollyo'; E.tell = Math.max(.32, .84 - E.b * .07); p.tell = { id: E.pl, t: 9 }; E.wait = 1.2; } }
      const r = Math.hypot(p.pos.x, p.pos.z); if (r > 2.6) p.pos.multiplyScalar(2.6 / r); p.wind = 100; p.update(dt, blue, true);
    },
  };
  const hitTime = () => .36 - E.b * .02; // how far from the count a kick may be
  function press(id) {
    if (!E?.on || E.on == 2) return; if (locked(id)) return note(BELTS[FROM[id]][0] + ' belt', 'You learn it later'); if (/rope|balance|stretch|steps/.test(E.k)) return; if (E.k == 'pads' && E.wait > 0) return;
    if (E.k == 'class') { const gap = Math.max(1.55, 2.4 - E.b * .11), early = E.beat > gap * .5, off = early ? gap - E.beat : E.beat; if (!same(id, E.id)) note(NAMES[E.id] + '!'); else if (!E.n0 && E.beat < -.3 || E.beat < 0) return; else if (off < hitTime() && !(early ? E.early : E.judged)) { if (early) E.early = 1; else E.judged = 1; $('trL').textContent = off < .13 ? 'Perfect' : 'Good'; hitIt(); } else { $('trL').textContent = early ? 'Early' : 'Late'; if (early) E.early = 1; } if (blue.busy) return; }
    if (E.k == 'sudden') { const z = MOVES[id].zone; if (!E.up) return note('Wait', 'for the pad'); if (E.hitNow) return; if (z != E.up) { E.hitNow = 1; note(E.up == 'head' ? 'High!' : 'Low!', 'Wrong height'); } else { E.hitNow = 1; note('Fast!', (1.5 - E.b * .085 - E.win).toFixed(2) + ' s'); hitIt(); } }
    const q = { id, t: blue.move ? .62 : .32, fresh: !blue.move }; if (/^dollyo(F|Head)?$/.test(id) && blue.next && blue.move) { if (blue.more.length < 2) blue.more.push(q); } else { blue.next = q; blue.more = []; }
  }
  let ease2; // picture: beside the panel, or across the training from the side
  function camera(cam, wide, dt) {
    const key = g.arena.key, half = Math.tan(cam.fov / 2 * D); if (G.mode == 'train') {
      if (cam.fov != 36) { cam.fov = 36; cam.updateProjectionMatrix(); } const k = E?.k, face = /rope|balance/.test(k), c = face ? .3 : k == 'class' ? .55 : k == 'steps' ? .1 : (blue.pos.z + E.foe.pos.z) / 2 + .12, w = Math.max(k == 'class' ? 5.4 : k == 'steps' ? 4.8 : face ? 3.7 : 3.9, (k == 'class' ? 1.7 : 1.25) / (half * wide)); E.cam = E.cam ? { c: lerp(E.cam.c, c, Math.min(1, dt * 3)), w: lerp(E.cam.w, w, Math.min(1, dt * 3)) } : { c, w };
      const hi = k == 'steps' ? 2.5 : 1.5, small = .75 + .25 * blue.a.S; cam.position.set(-E.cam.w, hi, E.cam.c - .5); g.camAt.set(0, (k == 'steps' ? .75 : 1.02) * small, E.cam.c); cam.lookAt(g.camAt); key.target.position.set(0, 0, .5); key.position.set(-3.5, 8, 3); return true;
    }
    if (stage != 'award' && stage != 'rest' && stage != 'mk') return false; if (stage == 'mk') { const u = ease2 = lerp(ease2 ?? 0, page ? 1 : 0, Math.min(1, dt * 7)), hd = blue.a.p.head, S1 = blue.a.S, w1 = Math.max(1.12 / half, .8 / (half * wide)), w = lerp(w1, .25 / half, u), a = Math.sin(G.now2 = (G.now2 || 0) + dt * .5) * lerp(.12, .42, u); cam.position.set(-w * Math.cos(a), lerp(1.3, hd.y + .09, u), -.55 + w * Math.sin(a)); g.camAt.set(lerp(0, hd.x, u), lerp(.98, hd.y + .045, u), -.55); cam.lookAt(g.camAt); cam.near = u > .1 ? .05 : cam.near; key.target.position.set(0, 0, 0); key.position.set(-4, 7, 2.5); blue.a.look = V3(-w, hd.y + .06, -.55); return true; } const w = Math.max(1.12 / half, 1.05 / (half * wide)); cam.position.set(-w, 1.3, -.55); g.camAt.set(0, .98, -.55); cam.lookAt(g.camAt); key.target.position.set(0, 0, 0); key.position.set(-4, 7, 2.5); blue.a.look = cam.position; if (man) { man.wish = { f: 0, s: 0 }; man.update(dt, null, false); man.a.look = cam.position; } return true;
  }
  const act = $('act'), hold = v => { if (!E?.on) return; if (E.k == 'stretch') E.hold = v; else if (v && E.k == 'rope' && !(E.jump > 0) && !(E.trip > 0)) E.jump = .44; }; act.addEventListener('pointerdown', e => { e.preventDefault(); act.classList.add('dn'); hold(true); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) act.addEventListener(t, () => { act.classList.remove('dn'); hold(false); });
  addEventListener('keydown', e => { if (e.code == 'Space' && G.mode == 'train' && !e.repeat && !act.hidden) { hold(true); e.preventDefault(); } }); addEventListener('keyup', e => { if (e.code == 'Space') hold(false); });
  const main = () => { go(''); stage = ''; g.menu(); };
  for (const [id, f] of [['careerB', () => { sound.unlock(); S ? home() : create(); }], ['mkX', () => draft?.edit ? (draft = null, home()) : main()], ['lifeE', () => create(true)], ['mkGo', join], ['lifeX', main], ['lifeF', () => trial('friendly')], ['lifeGo', () => { window.SCREEN.full(); black() ? events() : next(); }], ['brGo', () => brief?.f()], ['brX', () => brief?.x()], ['trX', () => { if (E) E.on = 0; home(); }], ['awGo', () => black() ? home() : home()], ['reX', main], ['evX', home]]) $(id).addEventListener('click', f);
  function dayEnd2() { gains = {}; dayEnd(); }
  const L = {
    DAYS, get S() { return S; }, get E() { return E; }, get stage() { return stage; }, home, get on() { return G.mode == 'train' || !!stage && G.mode == 'menu'; }, step, camera, press, may, locked, locks, ended, exit, result, home, events, mine, wear, look, stand, prepare, run, end, award, dayEnd, trial, save,
    swap() { if (E?.on) blue.sw = .35; }, burst() { if (E?.on && !blue.busy && blue.dash <= 0 && /steps|dodge/.test(E.k)) blue.dash = .24; },
    load(o) { S = o; save(); }, tuned, leave() { stage = ''; drop(); master(null); },
    text() { return S ? black() ? `Black belt · Dan ${S.dan}` : `${BELTS[S.belt][0]} belt · Level ${level()}` : 'Start as a white belt'; }, card() { return S && { name: name(S.o), info: L.text(), colour: BELTS[S.belt][1] }; },
  };
  return L;
}
