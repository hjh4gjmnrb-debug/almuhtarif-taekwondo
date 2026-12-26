import * as THREE from './three.module.min.js';
import { MOOD } from './venues.js';
// tiling surfaces, and the hall's light worked out ahead of time by a path tracer (l_*)
const H_ = {}, here = new URL('.', import.meta.url).href;
await Promise.all(['mat_c', 'mat_n', 'wall_n', 'ceil_c', 'ceil_n', 'l_floor', 'l_ceil', 'l_red', 'l_white'].map(async n => { const t = H_[n] = await new THREE.TextureLoader().loadAsync(here + 'h_' + n + '.jpg'); t.anisotropy = 16; if (!/_n$/.test(n)) t.colorSpace = THREE.SRGBColorSpace; if (!/^l_/.test(n)) t.wrapS = t.wrapT = THREE.RepeatWrapping; }));
const tile = (n, u, v) => { const t = H_[n].clone(); t.repeat.set(u, v); return t; };
export function buildArena(root, R, art, venues) {
  // reflections and soft fill come from a small lit room, not from flat light
  const envOf = (wall, floor, lamp, k) => { const e = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: wall, side: THREE.BackSide })), fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ color: floor })); fl.rotation.x = -Math.PI / 2; fl.position.y = -2.9; e.add(box, fl); for (const x of [-3.5, 0, 3.5]) for (const z of [-3, 3]) { const l = new THREE.Mesh(new THREE.BoxGeometry(2, .1, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(lamp).multiplyScalar(k) })); l.position.set(x, 2.8, z); e.add(l); } const g = new THREE.PMREMGenerator(R), t = g.fromScene(e, .03).texture; g.dispose(); return t; };
  const hall = buildHall(art), hemi = new THREE.HemisphereLight('#dfe8ff', '#5b6b86', 1.35); root.add(hall, hemi);
  const probe = new THREE.Scene(); probe.add(hall); hall.position.y = -1.3; hall.userData.lamp.color.setScalar(14); const tinted = []; hall.traverse(o => { const m = o.material; if (m?.lightMap && !tinted.some(q => q[0] === m)) { tinted.push([m, m.map, m.color.clone()]); const l = .3 * m.color.r + .59 * m.color.g + .11 * m.color.b; if (m.map) { m.map = null; m.color.set('#6d6a70'); } else m.color.lerp(new THREE.Color(l, l, l), .72); m.needsUpdate = true; } }); const pg = new THREE.PMREMGenerator(R), envHall = pg.fromScene(probe, .015, .1, 40).texture; pg.dispose(); hall.userData.lamp.color.setScalar(1); for (const [m, t, c] of tinted) { m.map = t; m.color.copy(c); m.needsUpdate = true; } hall.position.y = 0; root.add(hall); hall.traverse(o => { if (o.material?.isMeshStandardMaterial) { o.material.envMap = envHall; o.material.envMapIntensity = o.material.userData.env ?? .12; } });
  const key = new THREE.DirectionalLight('#fff6ea', 2.7); key.position.set(-3.5, 8, 2.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 16 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02; root.add(key, key.target);
  const rim = new THREE.DirectionalLight('#cfdcff', 1.1); rim.position.set(5, 5, -6); root.add(rim);
  const day = new THREE.Color('#e9edf4'), envs = {}; let now = hall;
  return { key, id: 'hall', set(v) {
    const q = MOOD[v]; this.id = q ? v : 'hall'; root.remove(now); now = q ? venues.get(v) : hall; root.add(now); rim.intensity = q ? q.rim : .8; key.intensity = q ? q.key : 2.5; hemi.intensity = q ? q.hemi : 0;
    if (!q) { root.background = day; root.fog = null; root.environment = envHall; root.environmentIntensity = .62; return; }
    root.background = new THREE.Color(q.back); root.fog = new THREE.Fog(q.back, ...q.fog); hemi.color.set(q.sky); hemi.groundColor.set(q.ground); root.environment = envs[v] ??= envOf(...q.env); root.environmentIntensity = q.envK;
  } };
}
/* The club hall: 1 m puzzle mats, dark red end wall with the sign and banner, long banner on the left wall. Wider than the real one so the 8 m contest area fits. */
function buildHall({ sign, banner, side }) {
  const g = new THREE.Group(), X0 = -8, X1 = 8, Z = 6.5, H = 5, L = X1 - X0, W = 2 * Z, std = o => new THREE.MeshStandardMaterial({ roughness: .9, ...o });
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const put = (geo, m, x, y, z, ry = 0, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); g.add(o); return o; };
  const lit = (n, k = 1) => ({ lightMap: H_['l_' + n], lightMapIntensity: k * LM }), LM = 1.9, bump = k => new THREE.Vector2(k, k);
  // puzzle mats: the 2 m tile repeats, the light map covers the whole floor
  const fm = new THREE.MeshLambertMaterial({ map: tile('mat_c', L / 2, W / 2), normalMap: tile('mat_n', L / 2, W / 2), normalScale: bump(.8), ...lit('floor', 1.08) });
  put(new THREE.PlaneGeometry(L, W), fm, 0, 0, 0, 0, -Math.PI / 2).receiveShadow = true;
  put(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ map: tile('mat_c', 20, 20), color: new THREE.Color(1.7, 1.7, 1.7) }), 0, -.012, .5, 0, -Math.PI / 2);
  // the 8 m contest line, taped on the mats
  const ring = new THREE.Shape(), hole = new THREE.Path(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; for (const [p, q] of [[ring, 4.045], [hole, 3.995]]) p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q / Math.cos(Math.PI / 8), Math.sin(a) * q / Math.cos(Math.PI / 8)); } ring.holes.push(hole);
  const tape = put(new THREE.ShapeGeometry(ring), std({ color: '#c9cbd0', roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, .002, 0, 0, -Math.PI / 2); tape.receiveShadow = true; tape.material.userData.env = 1;
  // walls face inward only, so the camera can stand behind them: red with the sign left and right of the world, white with the long banner front and back
  const paint = (n, c, w) => std({ color: c, normalMap: tile('wall_n', w, H), normalScale: bump(.35), roughness: n == 'red' ? .55 : .75, ...lit(n) }), rm = paint('red', '#8a1722', W), wm = paint('white', '#e6e6ea', L), base = std({ color: '#1b1c21', roughness: .4 }); base.userData.env = .5;
  const skirt = (w, x, z, ry) => { const o = put(new THREE.PlaneGeometry(w, .12), base, x, .06, z, ry); return o; };
  // a printed board lit by the same light map as the wall behind it
  const board = (t, n, W0, w, h, x, y, z, ry, cut) => { const l = H_['l_' + (n == 'red' ? 'red' : 'white')].clone(); const o = put(new THREE.PlaneGeometry(w, h), std({ map: t, roughness: .42, lightMap: null, transparent: !!cut, alphaTest: cut ? .4 : 0 }), x, y, z, ry); o.material.userData.env = 1.15; o.material.normalMap = tile('wall_n', w / 3, h / 3); o.material.normalScale = bump(.08); return o; };
  const edge = std({ color: '#0c0c0e', roughness: .5 });
  for (const e of [1, -1]) {
    const x = e > 0 ? X1 : X0, ry = -e * Math.PI / 2; put(new THREE.PlaneGeometry(W, H), rm, x, H / 2, 0, ry); skirt(W, x - e * .015, 0, ry);
    put(new THREE.CylinderGeometry(.865, .865, .05, 48, 1, true), edge, x - e * .025, 3.55, 0, 0, 0).rotation.set(0, 0, Math.PI / 2); board(sign, 'red', W, 1.72, 1.72, x - e * .052, 3.55, 0, ry, 1); board(banner, 'red', W, 9.4, 1.66, x - e * .03, 1.68, 0, ry);
    const z = -e * Z, r2 = e > 0 ? 0 : Math.PI; put(new THREE.PlaneGeometry(L, H), wm, 0, H / 2, z, r2); board(side, 'white', L, 14.2, 2.94, 0, 2.25, z + e * .03, r2); skirt(L, 0, z + e * .015, r2);
  }
  // ceiling: 60 cm tiles, recessed panels with a frame and a prism cover, air vents
  put(new THREE.PlaneGeometry(L, W), std({ map: tile('ceil_c', L / 1.2, W / 1.2), normalMap: tile('ceil_n', L / 1.2, W / 1.2), roughness: .95, ...lit('ceil', 2.1) }), 0, H, 0, 0, Math.PI / 2);
  const cover = tex(256, 128, (x, w, h) => { x.fillStyle = '#fffdf8'; x.fillRect(0, 0, w, h); for (const y of [h * .25, h * .75]) { const k = x.createLinearGradient(0, y - 28, 0, y + 28); k.addColorStop(0, 'rgba(214,216,222,1)'); k.addColorStop(.5, 'rgba(255,255,255,1)'); k.addColorStop(1, 'rgba(214,216,222,1)'); x.fillStyle = k; x.fillRect(0, y - 32, w, 64); } x.strokeStyle = '#c9ccd2'; x.lineWidth = 6; x.strokeRect(0, 0, w, h); x.fillStyle = '#d5d8de'; x.fillRect(0, h / 2 - 2, w, 4); });
  const lamp = g.userData.lamp = new THREE.MeshBasicMaterial({ map: cover }); for (let i = 0; i < 6; i++) for (const z of [-4.2, -1.4, 1.4, 4.2]) put(new THREE.PlaneGeometry(1.2, .6), lamp, X0 + 1.6 + i * 2.56, H - .012, z, 0, Math.PI / 2);
  const vent = tex(64, 64, x => { x.fillStyle = '#d9d8d3'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 7; i++) { x.fillStyle = '#4a4a4c'; x.fillRect(6, 7 + i * 7.6, 52, 3.4); } }), vm = std({ map: vent }); vm.userData.env = .7; for (const [x, z] of [[-3.6, 0], [3.6, 0], [0, -2.8], [0, 2.8]]) put(new THREE.PlaneGeometry(.6, .6), vm, x, H - .013, z, 0, Math.PI / 2);
  return g;
}
export const inside = (x, z, r = 4) => { let m = 0; for (let i = 0; i < 8; i++) m = Math.max(m, x * Math.cos(i * Math.PI / 4) + z * Math.sin(i * Math.PI / 4)); return r - m; }; // metres left to the boundary line
