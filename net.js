// Live play between two phones on an ordinary web page, no account needed: one side opens a room, the other types its number.
// The phones meet over free public message relays, then talk directly (WebRTC) when their networks allow it and keep using the relay when not.
// Relay traffic is encrypted with a key made from the room number. Everything received is untrusted: type-checked here or by the game.
export const RELAYS = globalThis.TK_RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const MORE = globalThis.TK_RELAYS ? [] : ['wss://mqtt.eclipseprojects.io/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun1.l.google.com:19302'] }];
const enc = new TextEncoder(), dec = new TextDecoder(), now = () => performance.now(), rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
export const txt = (v, n) => typeof v == 'string' ? v.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '';

export { rid };
// a room number becomes a key and a topic that say nothing about the number itself
export async function lock(name) {
  const bits = await crypto.subtle.digest('SHA-256', enc.encode('al-muhtarif-taekwondo-2|' + name)), key = await crypto.subtle.importKey('raw', bits.slice(0, 16), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {
    base: 'amtk/' + Array.from(new Uint8Array(bits.slice(16, 28)), b => b.toString(16).padStart(2, '0')).join('') + '/',
    async seal(o) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(o)))), p = new Uint8Array(12 + c.length); p.set(iv); p.set(c, 12); return p; },
    async open(data) { try { const o = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12)))); return o && typeof o == 'object' ? o : null; } catch { return null; } },
  };
}

/* a minimal MQTT 3.1.1 client: connect, subscribe, publish at QoS 0 */
export class Relay {
  constructor(url, topic, onData, onState) { Object.assign(this, { url, topic, onData, onState, up: false, dead: false, wait: 800 }); this.connect(); }
  connect() {
    if (this.dead) return; let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return this.retry(); } ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    this.guard = setTimeout(() => ws.close(), 9000); ws.onopen = () => this.packet(0x10, [...this.str('MQTT'), 4, 2, 0, 30, ...this.str('tk' + rid())]);
    ws.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(this.buf.length + a.length); b.set(this.buf); b.set(a, this.buf.length); this.buf = b; this.read(); };
    ws.onclose = () => { if (this.ws !== ws) return; clearTimeout(this.guard); clearInterval(this.ping); const was = this.up; this.up = false; if (was) this.onState(); this.retry(); };
  }
  wake() { if (!this.dead && !this.up) { this.wait = 800; const ws = this.ws; clearTimeout(this.guard); clearTimeout(this.again); this.ws = null; ws?.close(); this.connect(); } } // the phone came back to the page
  retry() { if (!this.dead) this.again = setTimeout(() => this.connect(), this.wait = Math.min(8000, this.wait * 1.7)); }
  str(s) { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  packet(head, body) { let n = body.length; const len = []; do { let d = n % 128; n = n / 128 | 0; len.push(n ? d | 128 : d); } while (n); const p = new Uint8Array(1 + len.length + body.length); p[0] = head; p.set(len, 1); p.set(body, 1 + len.length); if (this.ws?.readyState == 1) this.ws.send(p); }
  read() {
    for (;;) {
      const b = this.buf; let n = 0, m = 1, i = 1; for (;; i++) { if (i >= b.length) return; if (i > 4) return this.ws.close(); n += (b[i] & 127) * m; m *= 128; if (!(b[i] & 128)) break; }
      if (n > 65536) return this.ws.close(); i++; if (b.length < i + n) return; const d = b.subarray(i, i + n), k = b[0] >> 4; this.buf = b.slice(i + n);
      if (k == 2) { if (d[1]) return this.ws.close(); this.packet(0x82, [0, 1, ...this.str(this.topic), 0]); } else if (k == 9) { clearTimeout(this.guard); this.up = true; this.wait = 800; clearInterval(this.ping); this.ping = setInterval(() => this.packet(0xc0, []), 20000); this.onState(); }
      else if (k == 3) { const t = d[0] << 8 | d[1]; this.onData(d.slice(2 + t + (b[0] & 6 ? 2 : 0)), this); }
    }
  }
  publish(topic, data) { if (this.up && this.ws.bufferedAmount < 20000) { const t = this.str(topic), p = new Uint8Array(t.length + data.length); p.set(t); p.set(data, t.length); this.packet(0x30, p); } }
  close() { this.dead = true; clearTimeout(this.guard); clearInterval(this.ping); this.ws?.close(); }
}

export const net = {
  rooms: true, code: '', host: false, live: false, why: '', on: false, side: -1, foe: null, cb: {}, seen: 0, lastN: null, relays: [], state: 'idle', direct: false,
  // state: idle, meeting (waiting for the other phone), full, playing
  // `id` is set in tournaments: the same phone may then come back into a running match, also after the page was closed
  async room(code, host, card, cb, id) {
    this.close(); const turn = this.turn = rid(), L = await lock(code); if (this.turn != turn) return; const base = L.base; Object.assign(this, { lock: L, code, host, card, cb, keep: !!id, boot: rid(), foeBoot: null, me: id || rid(), out: base + (host ? 'g' : 'h'), state: 'meeting', why: '', best: null, since: now() });
    this.relays = [...RELAYS, ...MORE].map(u => new Relay(u, base + (host ? 'h' : 'g'), (d, r) => this.open(d, r), () => { this.live = this.relays.some(x => x.up); this.hello(); this.cb.list?.(); })); this.beat = setInterval(() => { this.hello(); this.mend(); }, 1200);
  },
  hello() { if (!this.host && (!this.on && this.state == 'meeting' || this.on && this.keep && this.silence() > 2.5)) this.post({ t: 'hi', b: this.boot, ...this.card }); },
  mend() { if (!this.on || this.side || !this.foe) return; const t = now(); if (this.direct && t - (this.heardDirect || t) > 4000) { this.direct = false; this.ch?.close(); } if (this.direct || t - (this.tried || t) < 9000 || (this.tries = (this.tries || 0) + 1) > 10) return; this.offer(this.sid); },
  wake() { this.relays.forEach(r => r.wake()); },
  async post(o, only) { const to = this.out, L = only ? [only] : this.relays; if (!to) return; const p = await this.lock.seal({ ...o, id: this.me, to: this.foe || undefined, sid: this.sid }).catch(() => null); if (p) for (const r of L) r.publish(to, p); },
  async open(data, relay) { const turn = this.turn, o = await this.lock.open(data); if (this.turn == turn && o && typeof o.id == 'string') this.hear(o, relay); },
  hear(o, relay) {
    if (o.t == 'hi' && this.host) { // the first one in is the opponent; repeats mean our answer got lost
      if (this.foe && o.id !== this.foe) { const p = { t: 'full', re: o.id.slice(0, 20) }; return void this.post(p, relay); }
      if (!this.foe) { this.foe = o.id.slice(0, 20); this.sid = rid(); this.foeBoot = o.b; this.start(0, o); setTimeout(() => this.offer(this.sid), 150); } else if (this.keep && o.b !== this.foeBoot) { this.foeBoot = o.b; this.lastN = null; this.seen = now(); this.direct = false; this.cb.again?.(); setTimeout(() => this.offer(this.sid), 400); } return void this.post({ t: 'ok', ...this.card });
    }
    if (o.t == 'full' && !this.host && !this.on && o.re === this.me) { this.state = 'full'; return void this.cb.list?.(); }
    if (o.t == 'ok' && !this.host && !this.on && this.state == 'meeting' && o.to === this.me) { this.foe = o.id.slice(0, 20); this.sid = txt(o.sid, 20); return this.start(1, o); }
    if (o.t == 'ok' && !this.host && this.on && this.keep && o.id === this.foe && o.to === this.me && o.sid !== this.sid) { Object.assign(this, { sid: txt(o.sid, 20), lastN: null, seen: now(), sdp: null, direct: false }); return void this.cb.again?.(); } // the other phone opened the match again
    if (!this.on || o.id !== this.foe || o.sid !== this.sid) return; if (relay && o.pr && Number.isFinite(o.d?.n) && (this.lastN === null || o.d.n > this.lastN)) { for (const x of this.relays) x.win = (x.win || 0) * .85 + (x === relay ? 1 : 0); this.best = this.relays.reduce((a, b) => (b.win || 0) > (a.win || 0) ? b : a); } // the relay that delivers first carries the match
    if (o.t == 'd') this.take(o.d); else if (o.t == 'bye') this.gone(); else if (o.t == 'offer' && !this.host) this.answer(o.sdp); else if (o.t == 'answer' && this.host && this.pc?.signalingState == 'have-local-offer') this.pc.setRemoteDescription({ type: 'answer', sdp: String(o.sdp) }).catch(() => { });
  },
  start(side, o) { Object.assign(this, { tries: 0, tried: now(), heardDirect: 0, on: true, side, state: 'playing', lastN: null, seen: now(), last: 0, sent: 0, best: null, direct: false }); this.cb.begin?.(side, txt(o.nick, 24) || 'Opponent', txt(o.ch, 20)); },
  take(d) { if (!d || typeof d != 'object' || !Number.isFinite(d.n) || this.lastN !== null && d.n <= this.lastN) return; this.lastN = d.n; this.seen = now(); this.cb.data?.(d); },
  gone() { if (!this.on) return; this.close(true); this.cb.left?.(); },
  /* direct line */
  peer() { this.pc?.close(); if (typeof RTCPeerConnection == 'undefined') return null; const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }); return pc; },
  wire(ch) { this.ch = ch; ch.onopen = () => { if (this.ch !== ch) return; this.direct = true; this.tries = 0; this.heardDirect = now(); }; ch.onclose = () => { if (this.ch === ch) this.direct = false; }; ch.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch { return; } if (this.ch !== ch || !o || o.sid !== this.sid) return; this.heardDirect = now(); if (o.t == 'd') this.take(o.d); else if (o.t == 'bye') this.gone(); }; },
  settled(pc) { return new Promise(f => { if (pc.iceGatheringState == 'complete') return f(); const t = setTimeout(f, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState == 'complete') { clearTimeout(t); f(); } }); }); },
  async offer(sid) { this.tried = now(); try { const pc = this.peer(); if (!pc) return; this.wire(pc.createDataChannel('m', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); await this.settled(pc); for (let i = 0; i < 4 && this.sid == sid && this.pc === pc && pc.signalingState == 'have-local-offer'; i++) { this.post({ t: 'offer', sdp: pc.localDescription.sdp }); await new Promise(f => setTimeout(f, 2500)); } } catch { } },
  async answer(sdp) { if (typeof sdp != 'string' || sdp === this.sdp) { if (this.pc?.localDescription) this.post({ t: 'answer', sdp: this.pc.localDescription.sdp }); return; } this.sdp = sdp; try { const pc = this.peer(); if (!pc) return; pc.ondatachannel = e => this.wire(e.channel); await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await this.settled(pc); if (this.pc === pc) this.post({ t: 'answer', sdp: pc.localDescription.sdp }); } catch { } },
  /* what the game calls */
  send(d) { // direct when it works; the relay carries fewer updates, and takes over as soon as the direct line goes quiet
    if (!this.on || this.watching) return; const t = now(), open = this.direct && this.ch?.readyState == 'open'; if (open && this.ch.bufferedAmount < 20000) try { this.ch.send(JSON.stringify({ t: 'd', sid: this.sid, d })); } catch { }
    if ((!open || this.silence() > .5) && t - this.last > 38) { this.last = t; const both = this.silence() > 1.5 || !this.best?.up || this.sent++ < 40 || this.sent % 12 == 0; this.post({ t: 'd', d, pr: both ? 1 : undefined }, both ? null : this.best); }
  },
  silence() { return (now() - this.seen) / 1000; },
  leave() { this.close(); },
  exit() { this.close(); },
  close(quiet) { // the goodbye goes out before the lines are cut
    const L = this.relays, pc = this.pc, ch = this.ch, was = this.on && !quiet; if (was) { if (ch?.readyState == 'open') try { ch.send(JSON.stringify({ t: 'bye', sid: this.sid })); } catch { } this.post({ t: 'bye' }); } clearInterval(this.beat); setTimeout(() => { L.forEach(r => r.close()); pc?.close(); }, was ? 500 : 0);
    Object.assign(this, { relays: [], pc: null, ch: null, on: false, live: false, foe: null, sid: null, sdp: null, side: -1, state: 'idle', direct: false, best: null, turn: null, watching: null });
  },
};
