import * as THREE from './three.module.min.js';
export function buildArena(root, R, art) {
  // reflections and soft fill come from a small lit room, not from flat light
  const envOf = (wall, floor, lamp, k) => { const e = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: wall, side: THREE.BackSide })), fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ color: floor })); fl.rotation.x = -Math.PI / 2; fl.position.y = -2.9; e.add(box, fl); for (const x of [-3.5, 0, 3.5]) for (const z of [-3, 3]) { const l = new THREE.Mesh(new THREE.BoxGeometry(2, .1, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(lamp).multiplyScalar(k) })); l.position.set(x, 2.8, z); e.add(l); } const g = new THREE.PMREMGenerator(R), t = g.fromScene(e, .03).texture; g.dispose(); return t; };
  const envHall = envOf('#8d8b92', '#4a4460', '#fff8ee', 9), envArena = envOf('#1a2238', '#27507c', '#f2f6ff', 14);
  const scene = new THREE.Group(), hall = buildHall(art), hemi = new THREE.HemisphereLight('#dfe8ff', '#5b6b86', 1.35); root.add(scene, hall, hemi);
  const key = new THREE.DirectionalLight('#fff6ea', 2.7); key.position.set(-3.5, 8, 2.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 16 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02; root.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8fb4ff', 1.1); rim.position.set(5, 5, -6); root.add(rim);
  // mat: 12 m of tiles with the octagonal contest area (8 m across) and its 60 cm alert band
  const S = 1536, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), m = S / 12, oct = r => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, R = r / Math.cos(Math.PI / 8); x[i ? 'lineTo' : 'moveTo'](S / 2 + Math.cos(a) * R * m, S / 2 + Math.sin(a) * R * m); } x.closePath(); };
  x.fillStyle = '#17386f'; x.fillRect(0, 0, S, S); x.fillStyle = '#c23a34'; oct(4); x.fill(); x.fillStyle = '#2f7fc4'; oct(3.4); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 2; for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(i * m, 0); x.lineTo(i * m, S); x.moveTo(0, i * m); x.lineTo(S, i * m); x.stroke(); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.03)'; x.fillRect(Math.random() * S, Math.random() * S, 4, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mat = new THREE.Mesh(new THREE.BoxGeometry(12, .06, 12), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshStandardMaterial(i == 2 ? { map: t, roughness: .78 } : { color: '#10264d' }))); mat.position.y = -.03; mat.receiveShadow = true; scene.add(mat);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#1a2236', roughness: .55 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.06; scene.add(floor);
  // boards
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 96; const b = bc.getContext('2d'); b.fillStyle = '#0e2a63'; b.fillRect(0, 0, 1024, 96); b.fillStyle = '#c4212d'; b.fillRect(0, 84, 1024, 12); b.fillStyle = '#fff'; b.font = '800 50px Alexandria, sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('التايكواندو', 256, 44); b.fillText('TAEKWONDO', 768, 44);
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; const bm = new THREE.MeshBasicMaterial({ map: bt, color: '#c8ccd6' });
  for (let i = 0; i < 8; i++) { const s = i >> 1, w = new THREE.Mesh(new THREE.BoxGeometry(6, .62, .1), bm), a = s * Math.PI / 2, u = (i & 1 ? 3.05 : -3.05); w.position.set(Math.sin(a) * 7.4 + Math.cos(a) * u, .28, Math.cos(a) * 7.4 - Math.sin(a) * u); w.rotation.y = a + Math.PI; scene.add(w); }
  // stands
  const N = 760, body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.19, .34, 2, 6), new THREE.MeshStandardMaterial({ roughness: 1 }), N), head = new THREE.InstancedMesh(new THREE.SphereGeometry(.105, 7, 6), new THREE.MeshStandardMaterial({ roughness: 1 }), N), M = new THREE.Matrix4(), C = new THREE.Color();
  const cl = ['#22304f', '#40282f', '#3a4152', '#5b6273', '#1c2233', '#6b3a3a', '#2c4d6e', '#70737d'], sk = ['#9c6f50', '#7a5238', '#b08463']; let n = 0;
  for (let s = 0; s < 4; s++) for (let r = 0; r < 5; r++) for (let i = 0; i < 38 && n < N; i++) { const a = s * Math.PI / 2, u = (i - 18.5) * .56 + (Math.random() - .5) * .15, d = 9.4 + r * .85, y = .55 + r * .5, X = Math.sin(a) * d + Math.cos(a) * u, Z = Math.cos(a) * d - Math.sin(a) * u; M.makeTranslation(X, y, Z); body.setMatrixAt(n, M); body.setColorAt(n, C.set(cl[Math.random() * 8 | 0])); M.makeTranslation(X, y + .46, Z); head.setMatrixAt(n, M); head.setColorAt(n, C.set(sk[Math.random() * 3 | 0])); n++; }
  scene.add(body, head); const step = new THREE.MeshStandardMaterial({ color: '#141b2d' });
  for (let s = 0; s < 4; s++) for (let r = 0; r < 5; r++) { const a = s * Math.PI / 2, d = 9.5 + r * .85, w = new THREE.Mesh(new THREE.BoxGeometry(23, .5 + r * .5, .85), step); w.position.set(Math.sin(a) * d, (.5 + r * .5) / 2 - .3, Math.cos(a) * d); w.rotation.y = a; scene.add(w); }
  // hanging lights
  const lm = new THREE.MeshBasicMaterial({ color: '#f4f7ff', fog: false }); for (const [px, pz] of [[-4, -8], [0, -9], [4, -8], [-8, 0], [8, 0], [-4, 8], [4, 8]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.7, .06, .4), lm); l.position.set(px, 5.4, pz); scene.add(l); }
  const dark = new THREE.Color('#0b1020'), fog = new THREE.Fog('#0b1020', 13, 30), day = new THREE.Color('#e9edf4');
  return { key, set(v) { const h = v == 'hall'; hall.visible = h; scene.visible = !h; root.background = h ? day : dark; root.fog = h ? null : fog; hemi.color.set(h ? '#ffffff' : '#dfe8ff'); hemi.groundColor.set(h ? '#a9a3b8' : '#5b6b86'); root.environment = h ? envHall : envArena; root.environmentIntensity = h ? .75 : .8; hemi.intensity = h ? .5 : .45; key.intensity = h ? 2.8 : 2.9; rim.intensity = h ? .7 : 1.5; } };
}
/* The club hall: 1 m puzzle mats, dark red end wall with the sign and banner, long banner on the left wall. Wider than the real one so the 8 m contest area fits. */
function buildHall({ sign, banner, side }) {
  const g = new THREE.Group(), X0 = -8, X1 = 8, Z = 6.5, H = 5, L = X1 - X0, W = 2 * Z, std = o => new THREE.MeshStandardMaterial({ roughness: .9, ...o });
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const put = (geo, m, x, y, z, ry = 0, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); g.add(o); return o; };
  // mats, u along x, v along z
  const m = 128, mats = tex(L * m, W * m, (x, w, h) => {
    const col = ['#0a66cc', '#812a46'], cell = (i, j) => col[(i + j) & 1]; for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) { x.fillStyle = cell(i, j); x.fillRect(i * m, j * m, m, m); }
    for (let i = 0; i <= L; i++) for (let j = 0; j < W; j++) for (let k = 0; k < 12; k++) { x.fillStyle = cell(i - (k & 1 ? 0 : 1), j); x.fillRect(i * m - 4, (j + k / 12) * m, 8, m / 12); } // interlocking teeth
    for (let j = 1; j < W; j++) for (let i = 0; i < L; i++) for (let k = 0; k < 12; k++) { x.fillStyle = cell(i, j - (k & 1 ? 0 : 1)); x.fillRect((i + k / 12) * m, j * m - 4, m / 12, 8); }
    for (let i = 0; i < 7000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.04)'; x.fillRect(Math.random() * w, Math.random() * h, 4, 4); }
    x.strokeStyle = 'rgba(0,0,0,.42)'; x.lineWidth = 2; x.beginPath(); // seams between the teeth
    for (let i = 1; i < L; i++) for (let j = 0; j < W; j++) for (let k = 0; k < 12; k++) { const X = i * m + (k & 1 ? 4 : -4), Y = (j + k / 12) * m; x.moveTo(X, Y); x.lineTo(X, Y + m / 12); x.moveTo(i * m - 4, Y); x.lineTo(i * m + 4, Y); }
    for (let j = 1; j < W; j++) for (let i = 0; i < L; i++) for (let k = 0; k < 12; k++) { const Y = j * m + (k & 1 ? 4 : -4), X = (i + k / 12) * m; x.moveTo(X, Y); x.lineTo(X + m / 12, Y); x.moveTo(X, j * m - 4); x.lineTo(X, j * m + 4); } x.stroke();
    for (const [X, Y, A, B] of [[0, 0, 0, 90], [0, h, 0, h - 90], [0, 0, 90, 0], [w, 0, w - 90, 0]]) { const k = x.createLinearGradient(X, Y, A || X, B || Y); k.addColorStop(0, 'rgba(0,0,0,.45)'); k.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = k; x.fillRect(0, 0, w, h); } // darker towards the walls
    x.strokeStyle = '#ffffff'; x.lineWidth = .05 * m; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, R = 4.02 / Math.cos(Math.PI / 8); x[i ? 'lineTo' : 'moveTo']((-X0 + Math.cos(a) * R) * m, (Z + Math.sin(a) * R) * m); } x.closePath(); x.stroke();
  });
  put(new THREE.PlaneGeometry(L, 2 * Z), std({ map: mats, color: '#b4b4b4', roughness: .62, envMapIntensity: .38 }), (X0 + X1) / 2, 0, 0, 0, -Math.PI / 2).receiveShadow = true;
  // the same mats carry on past the walls, for views from outside the hall
  const more = tex(128, 128, x => { x.fillStyle = '#0a66cc'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#812a46'; x.fillRect(64, 0, 64, 64); x.fillRect(0, 64, 64, 64); }); more.wrapS = more.wrapT = THREE.RepeatWrapping; more.repeat.set(20, 20); put(new THREE.PlaneGeometry(40, 40), std({ map: more, color: '#c2c2c2' }), -1, -.012, -.5, 0, -Math.PI / 2);
  // walls face inward only, so the camera can stand behind them
  const wall = tex(16, 256, (x, w, h) => { const k = x.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#ffffff'); k.addColorStop(.25, '#f1f2f7'); k.addColorStop(.85, '#d5d7e2'); k.addColorStop(1, '#a9abba'); x.fillStyle = k; x.fillRect(0, 0, w, h); }), wm = std({ map: wall });
  put(new THREE.PlaneGeometry(L, H), wm, (X0 + X1) / 2, H / 2, -Z); put(new THREE.PlaneGeometry(L, H), wm, (X0 + X1) / 2, H / 2, Z, Math.PI); 
  // front and back are the red wall with the sign, left and right the white wall with the long banner
  const rt = tex(1024, 400, (x, w, h) => { x.fillStyle = '#86141f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.018)' : 'rgba(0,0,0,.03)'; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); } let k = x.createLinearGradient(0, 0, 0, h); k.addColorStop(0, 'rgba(0,0,0,.35)'); k.addColorStop(.2, 'rgba(255,255,255,.05)'); k.addColorStop(.8, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,.38)'); x.fillStyle = k; x.fillRect(0, 0, w, h); k = x.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(0,0,0,.4)'); k.addColorStop(.12, 'rgba(0,0,0,0)'); k.addColorStop(.88, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = k; x.fillRect(0, 0, w, h); }), rm = std({ map: rt, roughness: .7 }), base = std({ color: '#17181d', roughness: .5 });
  const pic = (t, w, h, x, y, z, ry) => put(new THREE.PlaneGeometry(w, h), std({ map: t, transparent: true, alphaTest: .4, roughness: .55 }), x, y, z, ry);
  for (const e of [1, -1]) {
    const x = e > 0 ? X1 : X0, ry = -e * Math.PI / 2; put(new THREE.PlaneGeometry(W, H), rm, x, H / 2, 0, ry).receiveShadow = true;
    pic(sign, 1.7, 1.7, x - e * .06, 3.55, 0, ry); pic(banner, 9.4, 1.66, x - e * .06, 1.68, 0, ry); put(new THREE.PlaneGeometry(W, .14), base, x - e * .02, .07, 0, ry);
    pic(side, 14.2, 2.94, 0, 2.25, -e * (Z - .04), e > 0 ? 0 : Math.PI); put(new THREE.PlaneGeometry(L, .14), base, 0, .07, -e * (Z - .02), e > 0 ? 0 : Math.PI);
  }
  // ceiling: dusty tiles, light panels, vents
  const ceil = tex(L * 64, W * 64, (x, w, h) => { x.fillStyle = '#a79f93'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8b857b'; x.lineWidth = 2; for (let i = 0; i <= w; i += 38.4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i <= h; i += 38.4) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } });
  put(new THREE.PlaneGeometry(L, 2 * Z), new THREE.MeshBasicMaterial({ map: ceil }), (X0 + X1) / 2, H, 0, 0, Math.PI / 2);
  const lamp = new THREE.MeshBasicMaterial({ color: '#ffffff' }); for (let i = 0; i < 6; i++) for (const z of [-4.2, -1.4, 1.4, 4.2]) put(new THREE.PlaneGeometry(1.15, .56), lamp, X0 + 2 + i * 2.6, H - .01, z, 0, Math.PI / 2);
  return g;
}
export const inside = (x, z, r = 4) => { let m = 0; for (let i = 0; i < 8; i++) m = Math.max(m, x * Math.cos(i * Math.PI / 4) + z * Math.sin(i * Math.PI / 4)); return r - m; }; // metres left to the boundary line
