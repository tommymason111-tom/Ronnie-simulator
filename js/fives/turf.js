// KICK ABOUT: WHAT COMES UP OFF THE PITCH. A slide along it (dust, bits of grass and the black rubber crumb that's in all 3G), and a ball won: a burst of
// the same and a quick ring on the floor round it, so it's plain the ball's changed feet. One mesh, one drawing, and only while there's any of it
// up. Everything's made once, when the view is; nothing's made in play. Only for looking at: nobody's told, and a replay throws up its own.
//   const t = new Turf({ root, keep, floor }); t.won(x, z, way, hard); t.scrape(dt, x, z, vx, vz); t.update(dt, camera); t.clear();
import * as THREE from 'three';

const { sin, cos, min, max, sqrt, PI, random } = Math, TAU = PI * 2, NP = 44, NC = 72, NR = 3, N = NP + NC + NR, F = 12;      // (puffs of dust, crumbs and blades, rings; F: x y z, vx vy vz, how long it's lasted, how long it lasts, how big, how dark or which colour, turn, floor)
const CRUMB = [[0.035, 0.04, 0.035], [0.05, 0.05, 0.045], [0.16, 0.36, 0.08], [0.24, 0.48, 0.12], [0.36, 0.62, 0.2]], _r = new THREE.Vector3(), _u = new THREE.Vector3();
// one small picture for all three: a soft round of dust, a ring, and a plain corner for the crumbs. 128 x 64
function picture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.clearRect(0, 0, 128, 64);
  for (const [x, y, r, a] of [[30, 34, 28, 0.55], [22, 28, 17, 0.4], [40, 27, 16, 0.4], [32, 42, 16, 0.35]]) { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(255,255,255,${a})`); l.addColorStop(0.5, `rgba(255,255,255,${a * 0.5})`); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 62, 64); }
  const l = g.createRadialGradient(96, 32, 0, 96, 32, 31); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.66, 'rgba(255,255,255,0.05)'); l.addColorStop(0.8, 'rgba(255,255,255,1)'); l.addColorStop(0.92, 'rgba(255,255,255,0.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(65, 0, 63, 64);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 5, 5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
export class Turf {
  constructor({ root, keep, floor }) {
    this.floor = floor; this.a = new Float32Array(N * F); this.i = [0, NP, NP + NC]; this.owe = 0; this.up = 0; this.wet = false; this.clear(true);
    const g = this.geo = keep(new THREE.BufferGeometry()), uv = new Float32Array(N * 8), ix = new Uint16Array(N * 6), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; this.p = new Float32Array(N * 12); this.c = new Float32Array(N * 16);
    for (let i = 0; i < N; i++) { const [u0, v0, u1, v1] = i < NP ? [0, 0, 0.484, 1] : i < NP + NC ? [0.01, 0.95, 0.03, 0.99] : [0.5, 0, 1, 1]; for (let k = 0; k < 4; k++) { uv[(i * 4 + k) * 2] = q[k][0] < 0 ? u0 : u1; uv[(i * 4 + k) * 2 + 1] = q[k][1] < 0 ? v0 : v1; } ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const m = this.mesh = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({ map: keep(picture()), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }))); m.name = 'fives turf'; m.frustumCulled = false; m.renderOrder = 4; m.raycast = () => {}; m.visible = false; root.add(m);
  }
  clear(all) { if (!all && !this.up) return; for (let i = 0; i < N; i++) this.a[i * F + 7] = 0; this.up = 0; this.owe = 0; if (this.mesh) this.mesh.visible = false; }
  put(kind, x, y, z, vx, vy, vz, life, size, col) { const a = kind ? kind === 1 ? NP : NP + NC : 0, n = kind ? kind === 1 ? NC : NR : NP, i = this.i[kind]; this.i[kind] = i + 1 < a + n ? i + 1 : a; const o = i * F, A = this.a; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = vx; A[o + 4] = vy; A[o + 5] = vz; A[o + 6] = 0; A[o + 7] = life; A[o + 8] = size; A[o + 9] = col; A[o + 10] = random() * TAU; A[o + 11] = 0; this.up = 1; }
  // the ball's won, here: way, which way it was knocked (radians); hard 0 (a foot in) to 1 (a slide)
  won(x, z, way, hard) {
    this.put(2, x, 0.012, z, 0, 0, 0, 0.36 + 0.08 * hard, 0.85 + 0.3 * hard, 0);
    for (let i = 0, n = 8 + 5 * hard; i < n; i++) { const a = i / n * TAU + random() * 0.5, v = (0.7 + random() * 0.9) * (1 + 0.4 * hard); this.put(0, x + sin(a) * 0.1, 0.1, z + cos(a) * 0.1, sin(a) * v + sin(way) * 0.7, 0.35 + random() * 0.4, cos(a) * v + cos(way) * 0.7, 0.42 + random() * 0.25, 0.17 + 0.06 * hard, 0.42); }
    for (let i = 0, n = 14 + 12 * hard; i < n; i++) { const a = way + (random() - 0.5) * 2.6, v = 0.8 + random() * (1.6 + hard); this.put(1, x, 0.06, z, sin(a) * v, 1.5 + random() * (1.5 + hard), cos(a) * v, 0.6 + random() * 0.3, 0.011 + random() * 0.013, i % 5); }
  }
  // somebody sliding along it at vx, vz, from here
  scrape(dt, x, z, vx, vz) {
    const v = sqrt(vx * vx + vz * vz); if (v < 0.9 || dt <= 0) return; const k = min(1, v / 4.5); this.owe += dt * 62 * (0.35 + 0.65 * k); if (this.owe > 6) this.owe = 6; const ux = vx / v, uz = vz / v;
    for (; this.owe >= 1; this.owe--) { const s = random() * 2 - 1, b = random(), px = x - ux * b * 0.35 + uz * s * 0.22, pz = z - uz * b * 0.35 - ux * s * 0.22;
      if (random() < 0.38) this.put(0, px, 0.07, pz, ux * v * 0.22 + uz * s * 0.9, 0.35 + random() * 0.45 * k, uz * v * 0.22 - ux * s * 0.9, 0.45 + random() * 0.3, 0.13 + 0.09 * k, 0.34);
      else this.put(1, px, 0.04, pz, ux * v * (0.35 + random() * 0.45) + uz * s * 1.3, 0.9 + random() * 1.9 * k, uz * v * (0.35 + random() * 0.45) - ux * s * 1.3, 0.5 + random() * 0.3, 0.009 + random() * 0.013, floor5()); }
  }
  update(dt, camera) {
    if (!this.up) { if (this.mesh.visible) this.mesh.visible = false; return; }
    const A = this.a, P = this.p, C = this.c, e = camera.matrixWorld.elements, fy = this.floor, wet = this.wet; _r.set(e[0], e[1], e[2]); _u.set(e[4], e[5], e[6]); let any = 0;
    for (let i = 0; i < N; i++) { const o = i * F, life = A[o + 7], p = i * 12, c = i * 16; if (!(life > 0)) { if (A[o + 11] !== -1) { A[o + 11] = -1; for (let k = 0; k < 12; k++) P[p + k] = 0; } continue; }
      const t = A[o + 6] += dt, w = t / life; if (w >= 1) { A[o + 7] = 0; for (let k = 0; k < 12; k++) P[p + k] = 0; A[o + 11] = -1; continue; } any = 1; let r = 0, g = 0, b = 0, al = 0;
      if (i >= NP + NC) { const s = A[o + 8] * (0.22 + 0.78 * (1 - (1 - w) * (1 - w))); for (let k = 0; k < 4; k++) { P[p + k * 3] = A[o] + (k === 0 || k === 3 ? -s : s); P[p + k * 3 + 1] = fy + A[o + 1]; P[p + k * 3 + 2] = A[o + 2] + (k < 2 ? s : -s); } r = 1; g = 0.98; b = 0.86; al = 0.95 * (1 - w * w); }
      else { const dust = i < NP, d = dust ? 1 - min(1, 3.2 * dt) : 1 - min(1, 0.5 * dt); A[o + 3] *= d; A[o + 5] *= d; A[o + 4] = dust ? A[o + 4] * d : A[o + 4] - 9.8 * dt; A[o] += A[o + 3] * dt; A[o + 1] += A[o + 4] * dt; A[o + 2] += A[o + 5] * dt; if (A[o + 1] < 0.015) { A[o + 1] = 0.015; A[o + 3] *= 0.6; A[o + 5] *= 0.6; A[o + 4] = 0; }
        const s = dust ? A[o + 8] * (0.7 + 1.5 * sqrt(w)) : A[o + 8], q = dust ? A[o + 10] : A[o + 10] + t * 9, x = cos(q) * s, y = sin(q) * s, y0 = fy + (dust ? max(A[o + 1], s * 0.55) : A[o + 1] + s); for (let k = 0; k < 4; k++) { const a = k === 0 ? -x + y : k === 1 ? x + y : k === 2 ? x - y : -x - y, h = k === 0 ? -y - x : k === 1 ? y - x : k === 2 ? y + x : -y + x, tall = dust ? 1 : 1.5; P[p + k * 3] = A[o] + _r.x * a + _u.x * h * tall; P[p + k * 3 + 1] = y0 + _r.y * a + _u.y * h * tall; P[p + k * 3 + 2] = A[o + 2] + _r.z * a + _u.z * h * tall; }
        if (dust) { al = A[o + 9] * (1 - w) * min(1, w * 9); if (wet) { r = 0.8; g = 0.9; b = 1; al *= 1.25; } else { r = 0.8; g = 0.84; b = 0.66; } } else { const K = CRUMB[A[o + 9] | 0]; r = K[0]; g = K[1]; b = K[2]; al = min(1, (1 - w) * 4); } }
      for (let k = 0; k < 16; k += 4) { C[c + k] = r; C[c + k + 1] = g; C[c + k + 2] = b; C[c + k + 3] = al; } }
    this.up = any; this.mesh.visible = any > 0; if (any) { this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true; }
  }
}
const floor5 = () => (random() * 5) | 0;
