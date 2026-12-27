// ROCKET LEAGUE: what a power-up looks like (docs/salad.md): a ring of light round a car it's doing something to, and one that goes out across the grass as it's used. One draw for
// the lot, and none when there's nothing. And the block of ice the ball's in. No textures.   new Aura(): { obj, car(slot, ef, x, y, z), pulse(x, y, z, colour, size), ice(on, x, y, z, r), update(dt), clear(), dispose() }
import * as THREE from 'three';
export const TINT = { 1: 0xff8a3c, 2: 0xffd45a, 3: 0x9fe8ff, 4: 0xd9822b, 5: 0xff4d6d, 6: 0xb78bff, 7: 0xff5a2a, 8: 0x9dffb0, 9: 0xffe98a };
const CARS = 10, MOST = CARS + 10;
export class Aura {
  constructor() {
    this.obj = new THREE.Group(); this.obj.name = 'salad aura'; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', this.a); g.setAttribute('aC', this.c); g.instanceCount = MOST;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } }, vertexShader: 'attribute vec4 aA, aC; varying vec2 vP; varying vec4 vC; void main() { vP = position.xz; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(aA.xyz + position * aA.w, 1.0); }',
      fragmentShader: 'varying vec2 vP; varying vec4 vC; uniform float uT; void main() { float r = length(vP), a = atan(vP.y, vP.x), k = smoothstep(0.62, 0.86, r) * smoothstep(1.0, 0.9, r) * (0.75 + 0.25 * sin(a * 6.0 + uT * 7.0)) + smoothstep(0.9, 0.0, r) * 0.05; gl_FragColor = vec4(vC.rgb * k * vC.a, 1.0);\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 5; this.m.raycast = () => {}; this.obj.add(this.m);
    this.b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x7fdcff, transparent: true, opacity: 0.5, depthWrite: false })); this.b.visible = false; this.b.renderOrder = 4; this.b.name = 'salad ice'; this.obj.add(this.b); this.P = []; this.on = new Uint8Array(CARS); this.k = new THREE.Color(); this.T = 0;
  }
  car(s, ef, x, y, z) { const w = ef ? 1.35 + 0.1 * Math.sin(this.T * 9 + s) : 0; this.on[s] = ef ? 1 : 0; this.a.setXYZW(s, x, y - 0.08, z, w); if (ef) { this.k.setHex(TINT[ef] || 0xffffff); this.c.setXYZW(s, this.k.r, this.k.g, this.k.b, 0.9); } }
  pulse(x, y, z, p, size = 9) { this.P.push({ x, y: Math.max(0.12, y), z, c: TINT[p] || 0xffffff, size, t: 0 }); if (this.P.length > 10) this.P.shift(); }
  ice(on, x, y, z, r) { this.b.visible = on; if (on) { this.b.position.set(x, y, z); this.b.scale.setScalar(r * 1.22); } }
  update(dt) {
    this.T += dt; this.m.material.uniforms.uT.value = this.T; for (const p of this.P) p.t += dt; this.P = this.P.filter(p => p.t < 0.6); for (let i = 0; i < 10; i++) { const p = this.P[i], k = p ? p.t / 0.6 : 1; this.a.setXYZW(CARS + i, p ? p.x : 0, p ? p.y : 0, p ? p.z : 0, p ? 0.6 + p.size * (1 - (1 - k) * (1 - k)) : 0); if (p) { this.k.setHex(p.c); this.c.setXYZW(CARS + i, this.k.r, this.k.g, this.k.b, 0.9 * (1 - k) * (1 - k)); } }
    const any = this.P.length > 0 || this.on.some(Boolean); if (any) this.a.needsUpdate = this.c.needsUpdate = true; this.m.visible = any;
  }
  clear() { this.P.length = 0; this.on.fill(0); for (let i = 0; i < CARS; i++) this.a.setW(i, 0); this.b.visible = this.m.visible = false; }
  dispose() { for (const m of [this.m, this.b]) { m.geometry.dispose(); m.material.dispose(); } this.obj.removeFromParent(); }
}
