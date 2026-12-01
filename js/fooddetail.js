// LITTLE DETAILS on the food near you: steam curling off hot food (it cools down after a couple of minutes), and
// condensation beading and running down cold drinks. Only the few nearest you get them. Two draws in all: the steam is
// one layer of camera-facing puffs (drawn like the food's glow), the drops one instanced shape (drawn like the crumbs),
// so nothing new for the graphics chip to build.
import * as THREE from 'three';
import { billboardLayer } from './foods.js';

const HOT = new Set(['burger', 'pizza', 'hotdog', 'kebab', 'chicken', 'pasty', 'sausageroll', 'nuggets', 'fries', 'burrito', 'waffle', 'pancakes', 'baconbap', 'churros', 'coffee']);
const COLD = new Set(['can', 'beer', 'cider', 'soft', 'shake']);
const NEAR = 2.6, MAXHOT = 4, PUFFS = 5, MAXCOLD = 3, DROPS = 16, COOL = 150;
const _p = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _c = new THREE.Color(0xdff3ff);

function puffTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.45, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const live = (it) => !it.dead && !it.empty && it.obj.visible && it.obj.parent;

export class FoodDetail {
  constructor(scene) {
    this.steam = billboardLayer(scene, puffTex(), 0.32, MAXHOT * PUFFS); this.steam.name = 'steam';
    const d = this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0024, 6, 4), new THREE.MeshLambertMaterial(), MAXCOLD * DROPS);
    for (let i = 0; i < MAXCOLD * DROPS; i++) d.setColorAt(i, _c);
    d.count = 0; d.frustumCulled = false; d.raycast = () => {}; d.name = 'condensation'; d.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(d);
    this.u = Float32Array.from({ length: MAXCOLD * DROPS }, () => 0.1 + Math.random() * 0.5);
    this.t = 0; this.pickT = 0; this.hot = []; this.cold = []; this.prof = {};
  }
  // a drink's shape: its widest at each height (so the drops sit on the glass, not in the air round a bottle's neck)
  profile(it) {
    let m = null; it.obj.traverse(o => { if (!m && o.isMesh && o.geometry) m = o; }); if (!m) return null;
    const key = it.type + ':' + (it.variant || 0); let P = this.prof[key];
    if (!P) { const pos = m.geometry.attributes.position; let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const r = new Float32Array(12); for (let i = 0; i < pos.count; i++) { const b = Math.min(11, Math.floor((pos.getY(i) - y0) / (y1 - y0 + 1e-6) * 12)); r[b] = Math.max(r[b], Math.hypot(pos.getX(i), pos.getZ(i))); }
      P = this.prof[key] = { y0, y1, r }; }
    return { m, P };
  }
  update(dt, items, eye) {
    this.t += dt;
    if ((this.pickT -= dt) <= 0) { this.pickT = 0.4;
      const near = (set, n) => items.filter(it => set.has(it.type) && live(it) && it.obj.getWorldPosition(_p).distanceToSquared(eye) < NEAR * NEAR).sort((a, b) => a.obj.getWorldPosition(_p).distanceToSquared(eye) - b.obj.getWorldPosition(_s).distanceToSquared(eye)).slice(0, n);
      this.hot = near(HOT, MAXHOT).filter(it => it.age < COOL); this.cold = near(COLD, MAXCOLD); }
    // steam: wisps rising off the top, growing and fading, fewer as it cools
    let n = 0; const S = this.steam;
    for (const it of this.hot) { if (!live(it) || it.vel.lengthSq() > 1) continue; const heat = Math.max(0, 1 - it.age / COOL); it.obj.getWorldPosition(_p); const top = _p.y + it.radius * 0.6 * it.obj.scale.y;
      for (let j = 0; j < PUFFS; j++) { const u = (this.t * 0.5 + j / PUFFS + (it.variant || 0) * 0.13) % 1, k = Math.sin(Math.PI * u) * heat; if (k < 0.05) continue;
        _s.setScalar((0.025 + 0.08 * u) * k); _w.set(_p.x + Math.sin(u * 7 + j * 2) * 0.018, top + u * 0.2, _p.z + Math.cos(u * 6 + j) * 0.018); _m.compose(_w, _q.identity(), _s); S.setMatrixAt(n++, _m); } }
    S.count = n; if (n) S.instanceMatrix.needsUpdate = true;
    // condensation: drops on the side of the glass, sliding down and forming again at the top
    let k = 0; const D = this.drops;
    this.cold.forEach((it, ci) => { if (!live(it)) return; const f = this.profile(it); if (!f) return; const { m, P } = f; m.updateWorldMatrix(true, false);
      for (let j = 0; j < DROPS; j++) { const i = ci * DROPS + j; let u = (this.u[i] -= dt * (0.012 + (j % 5) * 0.006)); if (u < 0.06) u = this.u[i] = 0.5 + Math.random() * 0.15;
        const y = P.y0 + u * (P.y1 - P.y0), r = P.r[Math.min(11, Math.floor(u * 12))] + 0.0012, a = j * 2.39996 + ci;
        _l.compose(_s.set(Math.cos(a) * r, y, Math.sin(a) * r), _q.identity(), _p.setScalar(0.7 + (j % 3) * 0.3)); D.setMatrixAt(k++, _m.multiplyMatrices(m.matrixWorld, _l)); } });
    D.count = k; if (k) D.instanceMatrix.needsUpdate = true;
  }
}
