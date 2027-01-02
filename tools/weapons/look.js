// A GUN CLOSE UP, drawn by the game's own code in a plain studio light (tools/weapons/look.mjs): shot(id, { old, view: [az, el, wide, x, y, z], w, h, pose })
import { bow } from '../../js/weapons/bow.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { newGun, GUN } from '../../js/sndkit.js';
import { setWeaponEnv } from '../../js/weapons/mat.js';
import { before, packReady } from '../../js/weapons/baked.js';
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; document.body.appendChild(R.domElement);
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.03).texture; setWeaponEnv(env, 0.9); const sc = new THREE.Scene(); sc.background = new THREE.Color(0x6d757f);
const sun = new THREE.DirectionalLight(0xfff0dd, 2.6), fill = new THREE.DirectionalLight(0xdbe6ff, 0.8), rim = new THREE.DirectionalLight(0xffffff, 1.6); for (const l of [sun, fill, rim]) { sc.add(l); sc.add(l.target); } sc.add(new THREE.HemisphereLight(0xe8eef6, 0x403830, 0.4));
const kept = {};
const setBones = (g, B = {}) => { const U = g.userData; if (!U.bones) return; for (const b of Object.values(U.bones)) { b.position.copy(b.userData.rest); b.rotation.set(0, 0, 0); b.scale.setScalar(1); } U.parts.mag && (U.parts.mag.position.copy(U.rest.mag), U.parts.mag.rotation.set(0, 0, 0), U.parts.mag.visible = !U.model.hideMag || !!(B && B.mag));
  for (const [n, [x, y, z, rx, ry, rz, s1 = 1]] of Object.entries(B || {})) { if (n === '~bow') { bow(U.bones, x); continue; } const b = n === 'mag' ? U.parts.mag : U.bones[n]; if (!b) { console.warn('no such bone', n); continue; } b.position.add(new THREE.Vector3(x, y, z)); b.rotation.set(rx, ry, rz); b.scale.set(s1, 1, s1); } };
window.shot = async (id, o = {}) => {
  before.on = !!o.old; const k = id + (o.old ? ' old' : '') + (o.lod ?? 0); if (!o.old) { await packReady(id, 0); if (o.lod) await packReady(id, 1); } const g = kept[k] || (kept[k] = newGun(id)); g.userData.lodLock = o.lod ?? 0; setBones(g, o.bones);
  const [az, el, wide, x, y, z] = o.view || [-90, 4, 0.95, 0, 0.02, -0.13], w = o.w || 1400, h = o.h || 620, a = az * Math.PI / 180, e = el * Math.PI / 180, d = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), fov = 24, cam = new THREE.PerspectiveCamera(fov, w / h, 0.01, 20), t = new THREE.Vector3(x, y, z); cam.position.copy(t).addScaledVector(d, wide / (w / h) / 2 / Math.tan(fov * Math.PI / 360)); cam.lookAt(t); cam.updateMatrixWorld();
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), at = (l, p, q, s) => { l.position.copy(t).addScaledVector(r, p).addScaledVector(u, q).addScaledVector(d, s); l.target.position.copy(t); }; at(sun, -1.2, 1.5, 1.1); at(fill, 1.6, 0.3, 0.9); at(rim, 0.5, 1.2, -1.4);
  window.lastCam = cam; if (o.bg) sc.background.set(o.bg);
  R.setPixelRatio(o.dpr || 1); R.setSize(w, h, false); sc.add(g); R.render(sc, cam); R.render(sc, cam); sc.remove(g); before.on = false; return R.domElement.toDataURL('image/png');
};
// where places on the gun are in the last picture (dots from its top left): [[bone, [x, y, z]], ...] with its bones set so
window.spots = (id, o, list) => { const g = kept[id + (o.lod ?? 0)], U = g.userData, p = new THREE.Vector3(), q = new THREE.Vector3(), cam = window.lastCam; setBones(g, o.bones); g.updateMatrixWorld(true);
  return list.map(([b, at]) => { p.set(...at); const B = b === 'mag' ? U.parts.mag : U.bones[b]; if (B) { q.set(0, 0, 0); if (b !== 'mag') { let n = B; while (n && n.isBone) { q.add(n.userData.rest); n = n.parent; } } p.sub(q).applyMatrix4(B.matrixWorld); } p.project(cam); return [(p.x + 1) / 2 * o.w, (1 - p.y) / 2 * o.h]; }); };
// (its pictures as a phone has them, squeezed on the chip: js/astc.js)
window.squeezeGun = async (id) => { const A = await import('../../js/astc.js'), B = await import('../../js/weapons/baked.js'); delete window.__squeezeQuick; window.__squeezeMs = 60000; let n = 0; for (const t of [0, 1]) { const k = B.pack(id, t); if (k) n += await A.squeezeFolk(R, k.skin.tex.map((x, i) => [x, i === 1 ? 'relief' : 'skin'])); } return n; };
window.lookReady = true;
