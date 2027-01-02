// The menus: four picture cards without people, the athletes and coaches with face and name, the chosen one in 3D with details.
const TIPS = ['A push kick opens the fight. Then look for the second kick.', 'When the opponent starts a back leg Dollyo, answer at once with Dwi Chagi or Hoechuk.', 'Do not stand still: your head is open.', 'Watch your energy. Tired kicks are slow and low.', 'Three steps back without a kick is a penalty.', 'Hold a block and that place cannot be scored on.', 'In a clinch, Bakkeso to the head is the best way to score.', 'Use Switch feet to stand with opposite feet in front, then counter.'];
// out of ten, from weight, height and dan
const stats = d => { const k = Math.max(0, Math.min(1, ((d.kg || 70) - 45) / 50)); return [['Power', 4 + k * 5.6], ['Speed', 10 - k * 5.4], ['Reach', 7 + ((d.cm || 175) - 172) / 5], ['Experience', 4 + (d.dan || d.poom || 0)]].map(([n, v]) => [n, Math.max(1, Math.min(10, Math.round(v)))]); };
export function dressMenus({ $, remote, who, trainer, kilos, F, corner, show, own, PEOPLE, GROUPS, groupOf, beltOf }) {
  const tip = $('tip').lastElementChild; let n = Math.floor(Math.random() * TIPS.length); tip.textContent = TIPS[n]; setInterval(() => { if (document.body.dataset.panel == 'menu') tip.textContent = TIPS[n = (n + 1) % TIPS.length]; }, 7000);
  const pick = $('pick'), back = Object.assign(document.createElement('div'), { id: 'pickV', hidden: true }), photo = id => own.who?.(id) ? own.portrait(id, 'blue') : `ph_${id}.webp`; pick.prepend(back);
  // Back and Confirm stand under the details, however many lines the name needs
  const below = () => { const last = pick.querySelector('.last'), b = $('bio'); if (b.hidden || !b.offsetHeight) last.style.removeProperty('--lt'); else last.style.setProperty('--lt', b.offsetTop + b.offsetHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--y')) + 14 + 'px'); }; new MutationObserver(below).observe(document.body, { attributeFilter: ['data-panel'] });
  { const h = document.createElement('h2'); h.textContent = 'Choose the coaches'; pick.querySelector('[data-step=co]').prepend(h); }
  // the age groups beside the faces, and ALL under them. A group opens with the chosen athlete's own one
  const rails = {}, got = new Set(), fetchThem = async l => { for (const p of l) { if (got.has(p.id)) continue; got.add(p.id); try { await (await fetch(`models/${p.id}.bin`, { priority: 'low' })).arrayBuffer(); } catch { got.delete(p.id); } } };
  for (const [id, step] of [['athletes', 'me'], ['athletes2', 'op']]) {
    const list = $(id), rail = Object.assign(document.createElement('div'), { className: 'groups' }), none = Object.assign(document.createElement('p'), { className: 'none', textContent: 'No athletes here yet' }); rail.setAttribute('role', 'tablist'); list.after(none); list.before(rail); let now = '';
    const open = (g, move) => { now = g; const l = PEOPLE.filter(p => g == 'ALL' || groupOf(p) == g); for (const b of list.children) b.hidden = !l.some(p => p.id == b.dataset.c); for (const b of rail.children) b.setAttribute('aria-selected', b.dataset.g == g); none.hidden = l.length > 0; list.hidden = !l.length; if (move) list.scrollTop = 0; if (g != 'ALL') fetchThem(l); };
    for (const g of [...GROUPS, 'ALL']) { const b = document.createElement('button'), n = g == 'ALL' ? PEOPLE.length : PEOPLE.filter(p => groupOf(p) == g).length; b.dataset.g = g; b.setAttribute('role', 'tab'); b.innerHTML = `${g}<small>${n}</small>`; b.classList.toggle('empty', !n); rail.append(b); }
    rail.addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.g, true); });
    rails[step] = d => { if (!now || now != 'ALL' && groupOf(d) != now && rails.at != step) open(groupOf(d), true); };
  }
  const was = remote.showPick;
  remote.showPick = function () {
    for (const i of $('chips').querySelectorAll('i')) i.remove(); was.call(this); const p = this.pick; if (!p) return; pick.dataset.at = p.step;
    [...$('chips').children].forEach((c, i) => { const e = document.createElement('i'); e.style.setProperty('--p', `url(${photo(F[i].ch)})`); c.append(e); }); const foe = p.step == 'op', d = p.step == 'me' || foe ? who(foe ? p.foe : p.me) : null;
    $('chips').classList.toggle('two2', [...$('chips').children].every(c => !c.hidden));
    back.hidden = p.step != 'lv'; pick.querySelector('[data-step=co]').classList.toggle('one', $('coFoe').hidden); pick.querySelector('[data-step=co] h2').textContent = $('coFoe').hidden ? 'Choose your coach' : 'Choose the coaches';
    if (d) rails[p.step](d); rails.at = p.step;
    if (d) { $('bio').innerHTML = `<h3 class="${d.name.length > 16 ? 'long' : ''}">${d.name}</h3><em>${groupOf(d)}</em><div class="tiles">${[['Age', d.age], ['Height', d.cm && d.cm + ' cm'], ['Weight', kilos(d.id)], ['Belt', beltOf(d)]].filter(r => r[1]).map(r => `<span><small>${r[0]}</small>${r[1]}</span>`).join('')}</div>` + stats(d).map(([k, v]) => `<div class="st">${k}<div>${'<i class="f"></i>'.repeat(v)}${'<i></i>'.repeat(10 - v)}</div></div>`).join(''); }
    if (p.solo && p.step == 'lv') [...$('chips').children].forEach((c, i) => c.querySelector('small').textContent = kilos(F[i].ch)); for (const c of $('chips').children) c.classList.toggle('long', c.querySelector('b').textContent.length > 13);
    below();
  };
  addEventListener('resize', () => setTimeout(() => remote.pick && remote.showPick(), 80));
  for (const f of ['v_hall', 'b_hall']) new Image().src = f + '.webp'; // ready before anybody asks for them
}
