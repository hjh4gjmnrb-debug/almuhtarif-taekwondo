// The game is always drawn sideways. A phone held upright gets the whole page turned by 90 degrees, so it is ready for the hands.
// From the Home Screen icon an iPhone first gives a page that is one status bar too short, and lets it grow when html and body are 100vh high.
// So '.icon' in style.css keeps that height for good: taking it away again makes the page shrink, and a black strip flickers at the bottom.
(() => {
  const app = document.getElementById('app'), root = document.documentElement, bar = document.getElementById('loadBar'); let n = 0;
  const icon = () => navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const room = () => { let w = innerWidth, h = innerHeight; if (icon() && matchMedia('(pointer: coarse)').matches) { const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), [x, y] = h > w ? [a, b] : [b, a]; if (w > x || h > y) return [x, y]; if (x > w && x - w < 130) w = x; if (y > h && y - h < 130) h = y; } return [w, h]; };
  const S = window.SCREEN = {
    room,
    turned: false,
    fit() {
      if (document.activeElement?.tagName == 'INPUT' && /^(text|password)$/.test(document.activeElement.type)) return; // the keyboard changes the page's size for a moment
      const [w, h] = room(); root.classList.toggle('icon', icon()); S.turned = h > w && (matchMedia('(pointer: coarse)').matches || w < 700); const W = S.turned ? h : w, H = S.turned ? w : h;
      root.classList.toggle('turned', S.turned); root.classList.toggle('low', H < 520); app.style.width = W + 'px'; app.style.height = H + 'px'; app.style.transform = S.turned ? `translateX(${w}px) rotate(90deg)` : ''; scrollTo(0, 0);
    },
    at: e => S.turned ? [e.clientY, -e.clientX] : [e.clientX, e.clientY], // a touch in the game's own directions
    tick() { n++; if (bar) bar.style.width = Math.min(40, 8 + n * 1.2) + '%'; },
    part(k) { if (bar) bar.style.width = 40 + 58 * Math.min(1, k) + '%'; }, // how much of the people and pictures has arrived
    // Android browsers can fill the screen and lock it sideways; iPhones do that from the Home Screen icon
    full() { if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement || !root.requestFullscreen) return; root.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); },
  };
  // one unit of the menus (--m) is one point of a 932 x 430 screen; --y is what is left above it. 'cutL' and 'cutR' say on which side the camera of the phone is
  const size = () => { const [w, h] = room(), t = S.turned, W = t ? h : w, H = t ? w : h, m = Math.min(W / 932, H / 430), set = (k, v) => root.style.setProperty(k, v + 'px'); set('--H', H); set('--m', m); set('--y', Math.max(0, (H - 430 * m) / 2)); root.classList.toggle('slim', W < 760); root.classList.toggle('tiny', H < 350); };
  const notch = () => { const a = screen.orientation?.angle ?? (window.orientation + 360) % 360; root.classList.toggle('cutL', a == 90); root.classList.toggle('cutR', a == 270); };
  notch(); addEventListener('orientationchange', () => setTimeout(notch, 60)); screen.orientation?.addEventListener?.('change', notch); addEventListener('resize', () => setTimeout(size)); new MutationObserver(size).observe(root, { attributeFilter: ['class'] });
  S.fit(); size(); for (const t of [150, 600, 1500, 3000]) setTimeout(() => { const [w, h] = room(); if (w + '/' + h != S.was) { S.was = w + '/' + h; dispatchEvent(new Event('resize')); } }, t); addEventListener('pageshow', () => setTimeout(S.fit, 100)); addEventListener('resize', S.fit); addEventListener('focusout', () => setTimeout(S.fit, 250)); addEventListener('orientationchange', () => setTimeout(S.fit, 120)); window.visualViewport?.addEventListener('resize', S.fit); S.tick();
})();
