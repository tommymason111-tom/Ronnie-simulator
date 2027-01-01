// A GUN CLOSE UP, drawn by the game's own code in a plain studio light (tools/weapons/look.mjs): shot(id, { old, view: [az, el, wide, x, y, z], w, h, pose })
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { newGun, GUN } from '../../js/sndkit.js';
import { setWeaponEnv } from '../../js/weapons/mat.js';
import { before, packReady } from '../../js/weapons/baked.js';
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; document.body.appendChild(R.domElement);
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.03).texture; setWeaponEnv(env, 0.9); const sc = new THREE.Scene(); sc.background = new THREE.Color(0x6d757f);
const sun = new THREE.DirectionalLight(0xfff0dd, 2.6), fill = new THREE.DirectionalLight(0xdbe6ff, 0.8), rim = new THREE.DirectionalLight(0xffffff, 1.6); for (const l of [sun, fill, rim]) { sc.add(l); sc.add(l.target); } sc.add(new THREE.HemisphereLight(0xe8eef6, 0x403830, 0.4));
const kept = {};
window.shot = async (id, o = {}) => {
  before.on = !!o.old; const k = id + (o.old ? ' old' : '') + (o.lod ?? 0); if (!o.old) { await packReady(id, 0); if (o.lod) await packReady(id, 1); } const g = kept[k] || (kept[k] = newGun(id)); g.userData.lodLock = o.lod ?? 0; if (o.bones && g.userData.bones) for (const [n, [x, y, z, rx, ry, rz]] of Object.entries(o.bones)) { const b = g.userData.bones[n]; b.position.copy(b.userData.rest).add(new THREE.Vector3(x, y, z)); b.rotation.set(rx, ry, rz); }
  const [az, el, wide, x, y, z] = o.view || [-90, 4, 0.95, 0, 0.02, -0.13], w = o.w || 1400, h = o.h || 620, a = az * Math.PI / 180, e = el * Math.PI / 180, d = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), fov = 24, cam = new THREE.PerspectiveCamera(fov, w / h, 0.01, 20), t = new THREE.Vector3(x, y, z); cam.position.copy(t).addScaledVector(d, wide / (w / h) / 2 / Math.tan(fov * Math.PI / 360)); cam.lookAt(t); cam.updateMatrixWorld();
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), at = (l, p, q, s) => { l.position.copy(t).addScaledVector(r, p).addScaledVector(u, q).addScaledVector(d, s); l.target.position.copy(t); }; at(sun, -1.2, 1.5, 1.1); at(fill, 1.6, 0.3, 0.9); at(rim, 0.5, 1.2, -1.4);
  R.setPixelRatio(o.dpr || 1); R.setSize(w, h, false); sc.add(g); R.render(sc, cam); R.render(sc, cam); sc.remove(g); before.on = false; return R.domElement.toDataURL('image/png');
};
window.lookReady = true;
