// The game is always drawn sideways. A phone held upright gets the whole page turned by 90 degrees, so it is ready for the hands.
(() => {
  const app = document.getElementById('app'), root = document.documentElement, bar = document.getElementById('loadBar'); let n = 0;
  const S = window.SCREEN = {
    turned: false,
    fit() {
      if (document.activeElement?.tagName == 'INPUT' && /^(text|password)$/.test(document.activeElement.type)) return; // the keyboard changes the page's size for a moment
      const w = innerWidth, h = innerHeight; S.turned = h > w && (matchMedia('(pointer: coarse)').matches || w < 700); const W = S.turned ? h : w, H = S.turned ? w : h;
      root.classList.toggle('turned', S.turned); root.classList.toggle('low', H < 520); app.style.width = W + 'px'; app.style.height = H + 'px'; app.style.transform = S.turned ? `translateX(${w}px) rotate(90deg)` : ''; scrollTo(0, 0);
    },
    at: e => S.turned ? [e.clientY, -e.clientX] : [e.clientX, e.clientY], // a touch in the game's own directions
    tick() { n++; if (bar) bar.style.width = Math.min(96, 12 + n * 2.2) + '%'; },
    // Android browsers can fill the screen and lock it sideways; iPhones do that from the Home Screen icon
    full() { if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement || !root.requestFullscreen) return; root.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); },
  };
  S.fit(); addEventListener('resize', S.fit); addEventListener('focusout', () => setTimeout(S.fit, 250)); addEventListener('orientationchange', () => setTimeout(S.fit, 120)); window.visualViewport?.addEventListener('resize', S.fit); S.tick();
})();
