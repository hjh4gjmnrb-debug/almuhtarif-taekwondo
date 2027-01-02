// The menus: four picture cards without people, the athletes and coaches with face and name, the chosen one in 3D with details.
const TIPS = ['A push kick opens the fight. Then look for the second kick.', 'When the opponent starts a back leg Dollyo, answer at once with Dwi Chagi or Hoechuk.', 'Do not stand still: your head is open.', 'Watch your energy. Tired kicks are slow and low.', 'Going back all the time without a kick is a penalty.', 'Hold Block: your arms go to the kick by themselves.', 'Double kick works only while your leg hangs on the shoulder after a Bakkeso. You fall afterwards, so choose well.', 'When the opponent pushes, a Shovel dollyo goes under it.', 'The opponent repeats the Shovel dollyo? One Naeryo in time gives 3 points.', 'Chest to chest watch Bakkeso and Ap hurigi. Press the one that lights up.', 'Switch feet often: it changes which kicks come through.'];
// out of ten, from weight, height and dan, or as the coach gave them (`at` in BIO)
const stats = d => { const k = Math.max(0, Math.min(1, ((d.kg || 70) - 45) / 50)); return [['Power', 4 + k * 5.6], ['Speed', 10 - k * 5.4], ['Reach', 7 + ((d.cm || 175) - 172) / 5], ['Experience', 4 + (d.dan || d.poom || 0)]].map(([n, v]) => [n, d.at?.[n] ?? Math.max(1, Math.min(10, Math.round(v)))]); };
export function dressMenus({ $, remote, who, trainer, kilos, F, corner, show, own, PEOPLE, GROUPS, groupOf, beltOf }) {
  const tip = $('tip').lastElementChild; let n = Math.floor(Math.random() * TIPS.length); tip.textContent = TIPS[n]; setInterval(() => { if (document.body.dataset.panel == 'menu') tip.textContent = TIPS[n = (n + 1) % TIPS.length]; }, 7000);
  const pick = $('pick'), back = Object.assign(document.createElement('div'), { id: 'pickV', hidden: true }), photo = id => own.who?.(id) ? own.portrait(id, 'blue') : `ph_${id}.webp`; pick.prepend(back);
  // Back and Confirm stand under the details, however many lines the name needs
  const below = () => { const last = pick.querySelector('.last'), b = $('bio'); if (b.hidden || !b.offsetHeight) last.style.removeProperty('--lt'); else last.style.setProperty('--lt', b.offsetTop + b.offsetHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--y')) + 14 + 'px'); }; new MutationObserver(below).observe(document.body, { attributeFilter: ['data-panel'] });
  { const h = document.createElement('h2'); h.textContent = 'Choose the coaches'; pick.querySelector('[data-step=co]').prepend(h); }
  // the age groups beside the faces, seniors on top, and ALL under them. It opens with the chosen athlete's own group; a group without athletes is locked until somebody joins it
  // a list that follows the finger and glides on. Our own, because the page may be turned by 90 degrees (SCREEN.at)
  const slide = (list, more) => {
    let id = null, y = 0, v = 0, t = 0, far = 0, run = 0; const mark = () => more.classList.toggle('end', list.scrollTop + list.clientHeight > list.scrollHeight - 12), glide = now => { const dt = Math.min(40, now - t); t = now; list.scrollTop -= v * dt; v *= Math.exp(-dt / 300); run = Math.abs(v) > .03 ? requestAnimationFrame(glide) : 0; };
    list.addEventListener('pointerdown', e => { if (e.pointerType == 'mouse') return; cancelAnimationFrame(run); id = e.pointerId; y = window.SCREEN.at(e)[1]; v = far = 0; t = e.timeStamp; });
    addEventListener('pointermove', e => { if (e.pointerId !== id) return; const n = window.SCREEN.at(e)[1], d = n - y, dt = Math.max(1, e.timeStamp - t); y = n; t = e.timeStamp; far += Math.abs(d); if (far < 7) return; list.scrollTop -= d; v = v * .6 + d / dt * .4; });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId !== id) return; id = null; if (far < 7 || e.timeStamp - t > 90) return; t = performance.now(); run = requestAnimationFrame(glide); });
    list.addEventListener('click', e => { if (far >= 7) { e.stopPropagation(); e.preventDefault(); far = 0; } }, true); // a drag chooses nobody
    list.addEventListener('scroll', mark); addEventListener('resize', () => setTimeout(mark, 300)); more.addEventListener('click', () => list.scrollBy({ top: list.clientHeight * .7, behavior: 'smooth' })); return mark;
  };
  const rails = {}, got = new Set(), fetchThem = async l => { for (const p of l) { if (got.has(p.id)) continue; got.add(p.id); try { await (await fetch(`models/${p.id}.bin`, { priority: 'low' })).arrayBuffer(); } catch { got.delete(p.id); } } };
  for (const [id, step] of [['athletes', 'me'], ['athletes2', 'op']]) {
    const list = $(id), rail = Object.assign(document.createElement('div'), { className: 'groups' }); rail.setAttribute('role', 'tablist'); list.before(rail); const more = Object.assign(document.createElement('button'), { className: 'more', ariaLabel: 'More athletes' }); list.after(more); const mark = slide(list, more); let now = '';
    const open = (g, move) => { now = g; const l = PEOPLE.filter(p => g == 'ALL' || groupOf(p) == g); for (const b of list.children) b.hidden = !l.some(p => p.id == b.dataset.c); for (const b of rail.children) b.setAttribute('aria-selected', b.dataset.g == g); if (move) list.scrollTop = 0; mark(); if (g != 'ALL') fetchThem(l); };
    for (const g of [...[...GROUPS].reverse(), 'ALL']) { const b = document.createElement('button'), n = g == 'ALL' ? PEOPLE.length : PEOPLE.filter(p => groupOf(p) == g).length; b.dataset.g = g; b.setAttribute('role', 'tab'); b.textContent = g; b.disabled = !n; rail.append(b); }
    rail.addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.g, true); });
    rails[step] = (d, top) => { mark(); if (!now || (top || now != 'ALL' && groupOf(d) != now) && rails.at != step) open(groupOf(d), true); };
  }
  const was = remote.showPick;
  remote.showPick = function () {
    for (const i of $('chips').querySelectorAll('i')) i.remove(); was.call(this); const p = this.pick; if (!p) return; pick.dataset.at = p.step;
    [...$('chips').children].forEach((c, i) => { const e = document.createElement('i'); e.style.setProperty('--p', `url(${photo(F[i].ch)})`); c.append(e); }); const foe = p.step == 'op', d = p.none && p.step == 'me' ? null : p.step == 'me' || foe ? who(foe ? p.foe : p.me) : null;
    $('chips').classList.toggle('two2', [...$('chips').children].every(c => !c.hidden));
    back.hidden = p.step != 'lv'; pick.querySelector('[data-step=co]').classList.toggle('one', $('coFoe').hidden); pick.querySelector('[data-step=co] h2').textContent = $('coFoe').hidden ? 'Choose your coach' : 'Choose the coaches';
    if (d) rails[p.step](d); else if (p.none && p.step == 'me') rails.me({ age: 30 }, true); rails.at = p.step;
    if (d) { $('bio').innerHTML = `<h3 class="${d.name.length > 16 ? 'long' : ''}">${d.name}</h3><em>${groupOf(d)}</em><div class="tiles">${[['Age', d.age], ['Height', d.cm && d.cm + ' cm'], ['Weight', kilos(d.id)], ['Belt', beltOf(d)]].filter(r => r[1]).map(r => `<span><small>${r[0]}</small>${r[1]}</span>`).join('')}</div>` + stats(d).map(([k, v]) => `<div class="st">${k}<div>${'<i class="f"></i>'.repeat(v)}${'<i></i>'.repeat(10 - v)}</div></div>`).join(''); }
    if (p.solo && p.step == 'lv') [...$('chips').children].forEach((c, i) => c.querySelector('small').textContent = kilos(F[i].ch)); for (const c of $('chips').children) c.classList.toggle('long', c.querySelector('b').textContent.length > 13);
    below();
  };
  addEventListener('resize', () => setTimeout(() => remote.pick && remote.showPick(), 80));
  for (const f of ['v_hall', 'b_hall']) new Image().src = f + '.webp'; // ready before anybody asks for them
}
