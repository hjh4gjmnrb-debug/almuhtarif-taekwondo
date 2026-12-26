// The game opens only with the club's password. Nothing of it is loaded before that. The password itself is not in here, only a check of it;
// this keeps visitors out, but the files of a public repository can still be read. To change it, make a new SALT and CHECK (see CLAUDE.md).
(() => {
  const SALT = 'caa677fa7c3e534ae35670c46e96a425', CHECK = 'a05960be73df77010ba0e259242bb8488da4ea5fca88a1a384d4b34ea71d0055', ROUNDS = 600000, KEPT = 'tkd-key';
  const box = document.getElementById('lock'), input = document.getElementById('pass'), note = document.getElementById('lockMsg'), go = document.getElementById('unlock');
  const bytes = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16))), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const fits = async key => /^[0-9a-f]{64}$/.test(key || '') && hex(await crypto.subtle.digest('SHA-256', bytes(key))) === CHECK;
  const latin = v => v.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).trim();
  const keyOf = async word => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(SALT), iterations: ROUNDS }, await crypto.subtle.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveBits']), 256));
  const add = (src, type) => new Promise((ok, no) => { const s = document.createElement('script'); if (type) s.type = type; s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
  const enter = async () => { box.remove(); window.SCREEN?.fit(); await add('athlete.js'); await add('game.js', 'module'); };
  const kept = () => { try { return localStorage.getItem(KEPT); } catch { return null; } };
  const ask = () => { box.hidden = false; };
  const open = async () => {
    if (go.disabled) return; const word = latin(input.value); if (!word) { note.textContent = 'Write the password.'; return; }
    go.disabled = true; note.textContent = 'Checking…'; let key = '', ok = false; try { key = await keyOf(word); ok = await fits(key); } catch { note.textContent = 'This browser cannot open the game. Try an up-to-date Safari or Chrome.'; go.disabled = false; return; }
    if (!ok) { note.textContent = 'Wrong password.'; input.value = ''; go.disabled = false; input.focus(); return; }
    try { localStorage.setItem(KEPT, key); } catch { } input.blur(); enter();
  };
  go.addEventListener('click', open); input.addEventListener('keydown', e => { if (e.key == 'Enter') { e.preventDefault(); open(); } });
  fits(kept()).then(ok => ok ? enter() : ask(), ask);
})();
