// The halls and their light. The club hall is built here; the two championship halls come from venues.js.
import * as THREE from './three.module.min.js';
import { touch } from './draw.js';
import { MOOD } from './venues.js';
export function buildArena(root, R, venues) {
  let now = null; R.stage(root);
  // the contest line of the club hall: one white line and nothing beside it, as the coach asked; only while there is a match
  const court = new THREE.Mesh(new THREE.RingGeometry(3.99 / Math.cos(Math.PI / 8), 4.12 / Math.cos(Math.PI / 8), 8, 1, Math.PI / 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7 })); court.position.y = .008; court.receiveShadow = true; court.visible = false; root.add(court);
  // the club hall as it is: two red walls with the name and the logo, two white walls with the long banner. Its light was worked out beforehand (Blender), so walls and props carry it in their pictures
  const club = new THREE.Group(); root.add(club); { const L = new THREE.TextureLoader(), pic = (n, more = {}) => { const t = L.load(`club/${n}`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, more); }, X = 8, Z = 6.5, H = 6, own = (n, k = 1) => { const m = new THREE.MeshBasicMaterial({ map: pic(n) }); m.color.setScalar(k); return touch(m, { TK_FLAT: '', TK_HALL: '', TK_WALL: '' }); };
    const wall = (w, m, x, z, turn) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, H), m); o.position.set(x, H / 2, z); o.rotation.y = turn; club.add(o); }, red = own('red.webp'), white = own('white.webp'); wall(2 * Z, red, X, 0, -Math.PI / 2); wall(2 * Z, red, -X, 0, Math.PI / 2); wall(2 * X, white, 0, Z, Math.PI); wall(2 * X, white, 0, -Z, 0);
    // the head guards: one plain colour, black inside; darker towards the bottom of the vents
    for (const [k, c] of [['blue', [22, 52, 190]], ['red', [205, 18, 28]]]) { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 128; for (const [from, q] of [[0, c], [64, [17, 17, 20]]]) { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, `rgb(${q})`); g.addColorStop(1, `rgb(${q.map(v => v * .3 | 0)})`); x.fillStyle = g; x.fillRect(from, 0, 64, 128); } const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; R.tune('helmet_' + k, '_BaseMap', t); R.tune('helmet_' + k, '_BumpScale', 0); R.tune('helmet_' + k, '_Smoothness', .42); }
    for (const n of ['sensor', 'marksD', 'marksV']) R.make(n, 'sock');
    for (const [pic, ...mats] of [['glove', 'glove'], ['sensor', 'sensor'], ['marks', 'marksD', 'marksV']]) { const t = L.load(pic + '.webp', () => mats.forEach(m => { R.tune(m, '_BaseMap', t); R.tune(m, '_BaseColor', 1, 1, 1, 1); R.tune(m, '_BumpScale', 0); R.tune(m, '_Smoothness', pic == 'marks' ? .15 : .4); })); t.colorSpace = THREE.SRGBColorSpace; }
    // folds and shade of a real cloth simulation on the uniform (bake.py), and necks in the colour of the body (neck.py)
    const plain = (f, prop, ...m) => { const t = L.load(f + '.webp', () => m.forEach(n => R.tune(n, prop, t))); return t; }; plain('cloth', '_BaseMap', 'cloth'); plain('cloth_n', '_BumpMap', 'cloth'); R.tune('cloth', '_BumpScale', 1); R.tune('cloth', '_BaseColor', .93, .94, .96, 1); for (const c of ['ahmed', 'mohammed', 'alhooti', 'noor', 'fatima']) plain(c + '_head', '_BaseMap', c + '_head').colorSpace = THREE.SRGBColorSpace;
    { const l = {}; for (let i = 0; i < 9; i++) { const n = 'hameed_beard' + i; R.make(n, 'hameed_hair' + i); R.tune(n, '_BaseColor', .42, .42, .43, 1); l['beard' + i] = n; } R.looks.hameed = l; } /* a grey beard whose layers do not sparkle */ R.tune('coach_shirt', '_Smoothness', .12); R.tune('coach_shirt', '_BaseColor', .97, .97, .97, 1);
    const ref = L.load('ref_cloth.webp', () => R.tune('ref_cloth', '_BaseMap', ref)); ref.colorSpace = THREE.SRGBColorSpace; // the referee in dark trousers
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, 2 * Z), own('ceil.webp', 1.3)); top.rotation.x = Math.PI / 2; top.position.y = H; club.add(top);
    fetch('club/props.bin').then(r => r.arrayBuffer()).then(b => { const [n, m] = new Uint32Array(b, 0, 2), a = new Int16Array(b, 8, n * 5), u = new Uint16Array(b, 8, n * 5), p = new Float32Array(n * 3), q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) p[i * 3 + j] = a[i * 5 + j] / 4000; q[i * 2] = u[i * 5 + 3] / 65535; q[i * 2 + 1] = u[i * 5 + 4] / 65535; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q, 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b.slice(8 + n * 10)), 1)); const o = new THREE.Mesh(g, own('props.webp')); o.material.side = THREE.DoubleSide; club.add(o); });
    // the mats: real light and shadows, and the light map of the lamps in the colour of each point
    const mat = pic('mat.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); mat.repeat.set(X, Z); const relief = L.load('tex/h_mat_n.webp'); relief.wrapS = relief.wrapT = THREE.RepeatWrapping; relief.repeat.set(X, Z); relief.anisotropy = 8; const g = new THREE.PlaneGeometry(2 * X, 2 * Z, 80, 65).rotateX(-Math.PI / 2), c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const floor = new THREE.Mesh(g, touch(new THREE.MeshStandardMaterial({ map: mat, vertexColors: true, roughness: .48, normalMap: relief, normalScale: new THREE.Vector2(.7, .7) }), { TK_HALL: '', TK_FLOOR: '', TK_MIRROR: '', TK_DEEP: '0.75' })); floor.receiveShadow = true; club.add(floor);
    const im = new Image(); im.onload = () => { const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const x = k.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data, P = g.attributes.position; for (let i = 0; i < P.count; i++) { const at = (Math.min(im.height - 1, (P.getZ(i) + Z) / (2 * Z) * im.height | 0) * im.width + Math.min(im.width - 1, (P.getX(i) + X) / (2 * X) * im.width | 0)) * 4; for (let j = 0; j < 3; j++) c[i * 3 + j] = d[at + j] / 255; } g.attributes.color.needsUpdate = true; }; im.src = 'club/floor_light.png'; }
  const back = new THREE.Color(.03, .035, .05);
  const A = {
    id: 'hall', court(on) { court.visible = on && A.id == 'hall'; }, key: { position: new THREE.Vector3(-3.5, 8, 2.5), target: { position: new THREE.Vector3() } },
    // the main light comes from the side of the camera
    shine() { const p = A.key.position, t = A.key.target.position; R.sunAt(p.x - t.x, p.y - t.y, p.z - t.z); },
    set(v) {
      const q = MOOD[v]; A.id = q ? v : 'hall'; if (now) root.remove(now); now = q ? venues.get(v) : null; if (now) root.add(now); club.visible = !q; root.environment = R.hall || null;
      if (!q) { root.background = back; root.fog = null; root.environmentIntensity = .4; R.sun.intensity = 5.5; R.fill.intensity = .38; R.rim.intensity = 2.5; R.sky.intensity = 0; R.toneMappingExposure = .9; return; }
      // the stage under the athletes gets the soft shade and the dull mirror picture as well
      now.traverse(o => { const m = o.receiveShadow && o.material; if (m && !m.defines?.TK_STAGE) touch(m, { TK_STAGE: '', TK_MIRROR: '', TK_DEEP: '0.75' }); });
      root.background = new THREE.Color(q.back); root.fog = new THREE.Fog(q.back, ...q.fog); root.environmentIntensity = .22; R.sun.intensity = q.key * 1.35; R.fill.intensity = .3; R.rim.intensity = q.rim * 1.4; R.sky.intensity = q.hemi; R.sky.color.set(q.sky); R.sky.groundColor.set(q.ground); R.toneMappingExposure = .95;
    },
  };
  return A;
}
export const inside = (x, z, r = 4) => { let m = 0; for (let i = 0; i < 8; i++) m = Math.max(m, x * Math.cos(i * Math.PI / 4) + z * Math.sin(i * Math.PI / 4)); return r - m; }; // metres left to the boundary line
