// KICK ABOUT's stand-in view: capsules for people on a painted rectangle. The real one is js/fives/view.js; this is what's used if that
// can't be fetched (and what the buttons were built against)
import * as THREE from 'three';
import { PITCH } from './sim.js';
import { SIDE, MEN } from './data.js';
const { W, L: H } = PITCH;
export function makeView({ scene, camera }) {
  const g = new THREE.Group(); scene.add(g); const made = [], own = (x) => { made.push(x); return x; };
  const cap = own(new THREE.CapsuleGeometry(0.28, 1.1, 3, 10)); cap.translate(0, 0.83, 0); const men = new THREE.InstancedMesh(cap, own(new THREE.MeshLambertMaterial()), MEN), nose = new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.16, 0.12, 0.34)), own(new THREE.MeshLambertMaterial({ color: 0x222222 })), MEN); men.frustumCulled = nose.frustumCulled = false;
  const ball = new THREE.Mesh(own(new THREE.IcosahedronGeometry(0.14, 1)), own(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }))), ring = new THREE.Mesh(own(new THREE.RingGeometry(0.42, 0.54, 24)), own(new THREE.MeshBasicMaterial({ color: 0xffd45a }))); ring.rotation.x = -Math.PI / 2;
  const turf = new THREE.Mesh(own(new THREE.PlaneGeometry(W * 2, H * 2)), own(new THREE.MeshLambertMaterial({ color: 0x3f8f45 }))); turf.rotation.x = -Math.PI / 2; turf.position.y = 0.012;
  const L = []; const ln = (a, b, c, d, y = 0.03, y2 = y) => L.push(a, y, b, c, y2, d); ln(-W, -H, W, -H); ln(-W, H, W, H); ln(-W, -H, -W, H); ln(W, -H, W, H); ln(-W, 0, W, 0); for (let i = 0; i < 24; i++) { const a = i / 12 * Math.PI, b = (i + 1) / 12 * Math.PI; ln(Math.cos(a) * 2.5, Math.sin(a) * 2.5, Math.cos(b) * 2.5, Math.sin(b) * 2.5); } for (const s of [-H, H]) { ln(-PITCH.GW, s, -PITCH.GW, s, 0, PITCH.GH); ln(PITCH.GW, s, PITCH.GW, s, 0, PITCH.GH); ln(-PITCH.GW, s, PITCH.GW, s, PITCH.GH); }
  const lg = own(new THREE.BufferGeometry()); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.add(turf, new THREE.LineSegments(lg, own(new THREE.LineBasicMaterial({ color: 0xffffff }))), men, nose, ball, ring);
  const C = [new THREE.Color(0xff8a1f), new THREE.Color(0x35c4ff)], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), look = new THREE.Vector3(); let first = true; for (let i = 0; i < MEN; i++) men.setColorAt(i, C[i < SIDE ? 0 : 1]);
  return { stub: true, people: false,
    update(dt, m, me) {
      for (let i = 0; i < MEN; i++) { const q = m.men[i], x = q.x + (q.ox || 0), z = q.z + (q.oz || 0), low = q.act === 'fall' || q.act === 'slide' || q.act === 'dive'; Q.setFromEuler(E.set(low ? 1.3 : 0, q.face, 0, 'YXZ')); men.setMatrixAt(i, M.compose(P.set(x, low ? 0.25 : 0, z), Q, S)); nose.setMatrixAt(i, M.compose(P.set(x + Math.sin(q.face) * 0.3, low ? 0.4 : 1.5, z + Math.cos(q.face) * 0.3), Q, S)); } men.instanceMatrix.needsUpdate = nose.instanceMatrix.needsUpdate = true;
      const b = m.ball, bx = b.x + (b.ox || 0), bz = b.z + (b.oz || 0); ball.position.set(bx, b.y + (b.oy || 0), bz); const w = me >= 0 ? m.men[me] : null; ring.visible = !!w; if (w) ring.position.set(w.x, 0.05, w.z);
      const s = me >= SIDE ? 1 : -1, tall = camera.aspect < 1, back = tall ? 9 : 8, up = tall ? 8.5 : 6.6, cx = bx * (tall ? 0.72 : 0.5), k = first ? 1 : 1 - Math.exp(-dt * 5); first = false; at.set(cx, up, Math.max(1 - H, Math.min(H - 1, bz)) - s * back); look.set(cx, 0.4, Math.max(1 - H, Math.min(H - 1, bz)) + s * 2.2); camera.position.lerp(at, k); (this.l || (this.l = look.clone())).lerp(look, k); camera.lookAt(this.l); },
    events() {}, dispose() { scene.remove(g); men.dispose(); nose.dispose(); for (const x of made) x.dispose(); } };
}
export const standIn = true;
