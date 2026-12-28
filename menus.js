// The menus: four picture cards without people, the athletes and coaches with face and name, the chosen one in 3D with details, the arenas.
const TIPS = ['A push kick opens the fight. Then look for the second kick.', 'When the opponent starts a back leg Dollyo, answer at once with Dwi Chagi or Hoechuk.', 'Do not stand still: your head is open.', 'Watch your energy. Tired kicks are slow and low.', 'Three steps back without a kick is a penalty.', 'Hold a block and that place cannot be scored on.', 'In a clinch, Bakkeso to the head is the best way to score.', 'Use Switch feet to stand with opposite feet in front, then counter.'];
const HALL = { hall: 'Our own hall', fujairah: 'Nine courts, raised main court', qatar: 'Five courts, full crowd' };
// out of ten, from weight, height and dan
const stats = d => { const k = Math.max(0, Math.min(1, ((d.kg || 70) - 45) / 50)); return [['Power', 4 + k * 5.6], ['Speed', 10 - k * 5.4], ['Reach', 7 + ((d.cm || 175) - 172) / 5], ['Experience', 4 + (d.dan || 1)]].map(([n, v]) => [n, Math.max(1, Math.min(10, Math.round(v)))]); };
export function dressMenus({ $, remote, who, trainer, kilos, F, corner, show, own }) {
  const tip = $('tip').lastElementChild; let n = Math.floor(Math.random() * TIPS.length); tip.textContent = TIPS[n]; setInterval(() => { if (document.body.dataset.panel == 'menu') tip.textContent = TIPS[n = (n + 1) % TIPS.length]; }, 7000);
  const pick = $('pick'), back = Object.assign(document.createElement('div'), { id: 'pickV', hidden: true }), photo = id => own.who?.(id) ? own.portrait(id, 'blue') : `ph_${id}.webp`; pick.prepend(back);
  for (const b of $('ven').children) { const v = b.dataset.v; b.innerHTML = `<i style="--p:url(v_${v}.webp)"></i><b>${b.textContent}<small>${HALL[v] || ''}</small></b>`; }
  // Back and Confirm stand under the details, however many lines the name needs
  const below = () => { const last = pick.querySelector('.last'), b = $('bio'); if (b.hidden || !b.offsetHeight) last.style.removeProperty('--lt'); else last.style.setProperty('--lt', b.offsetTop + b.offsetHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--y')) + 14 + 'px'); }; new MutationObserver(below).observe(document.body, { attributeFilter: ['data-panel'] });
  { const h = document.createElement('h2'); h.textContent = 'Choose the coaches'; pick.querySelector('[data-step=co]').prepend(h); }
  const was = remote.showPick;
  remote.showPick = function () {
    for (const i of $('chips').querySelectorAll('i')) i.remove(); was.call(this); const p = this.pick; if (!p) return; pick.dataset.at = p.step;
    [...$('chips').children].forEach((c, i) => { const e = document.createElement('i'); e.style.setProperty('--p', `url(${photo(F[i].ch)})`); c.append(e); }); const foe = p.step == 'op', d = p.step == 'me' || foe ? who(foe ? p.foe : p.me) : null;
    $('chips').classList.toggle('two2', [...$('chips').children].every(c => !c.hidden));
    back.hidden = p.step != 'ar'; back.style.setProperty('--v', `url(v_${p.venue}.webp)`); pick.querySelector('[data-step=co]').classList.toggle('one', $('coFoe').hidden); pick.querySelector('[data-step=co] h2').textContent = $('coFoe').hidden ? 'Choose your coach' : 'Choose the coaches';
    if (d) { $('bio').innerHTML = `<h3 class="${d.name.length > 16 ? 'long' : ''}">${d.name}</h3><div class="tiles">${[['Age', d.age], ['Height', d.cm && d.cm + ' cm'], ['Weight', kilos(d.id)], ['Belt', d.dan && d.dan + ' Dan']].filter(r => r[1]).map(r => `<span><small>${r[0]}</small>${r[1]}</span>`).join('')}</div>` + stats(d).map(([k, v]) => `<div class="st">${k}<div>${'<i class="f"></i>'.repeat(v)}${'<i></i>'.repeat(10 - v)}</div></div>`).join(''); }
    if (p.solo && p.step == 'ar') [...$('chips').children].forEach((c, i) => c.querySelector('small').textContent = kilos(F[i].ch)); for (const c of $('chips').children) c.classList.toggle('long', c.querySelector('b').textContent.length > 13);
    below();
  };
  addEventListener('resize', () => setTimeout(() => remote.pick && remote.showPick(), 80));
  for (const f of ['v_hall', 'v_fujairah', 'v_qatar', 'b_qatar']) new Image().src = f + '.webp'; // ready before anybody asks for them
}
