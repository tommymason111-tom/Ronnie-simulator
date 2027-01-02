// ROCKET LEAGUE: THE ARROW IN FRONT OF YOUR CAR (the owner, 2027-01-02: "a small minimalist arrow pointing in the direction you're going in front of your car. This changes as is locked onto the way your car is pointing. Should be feint white/grey").
// Only ever in front of your own, never in a replay or while you're a write-off. It's part of the car: it points where the nose does, on the grass, up a wall, on the roof and in the air, and lies on whatever's under it (on a curve it bends with it). One draw.
import * as THREE from 'three';
import { feel } from './sim.js';
const NEAR = 0.92, AT = 1.55, LONG = 1.3, WIDE = 0.54, UNDER = 0.13, OVER = 0.04, ROWS = 8, N = [0, 0, 0];      // (m: how far in front of the car's middle it starts (the bumper's at 0.74: any nearer and, seen from behind, the car's own roof hides it; a taller one's further out, set()), how long and wide, how far under the car's middle (it rides at 0.17), and the least it's over the ground)
export class Nose {
  constructor() {
    const g = new THREE.BufferGeometry(), n = (ROWS + 1) * 2, uv = new Float32Array(n * 2), ix = []; this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.p.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i <= ROWS; i++) { uv.set([-1, i / ROWS, 1, i / ROWS], i * 4); if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', this.p); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    // (a slim arrow with swept-back barbs, its tail fading away towards the car ("better looking arrow, slightly smaller too"), and the faintest dark edge so it's still there over a white line)
    this.obj = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uA: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uA; varying vec2 vU; const float W = ${(WIDE / 2 - 0.04).toFixed(3)}, L = ${(LONG - 0.04).toFixed(3)}, B = ${(LONG - 0.6).toFixed(3)}, S = .14;      // (half the head's width, its point, its barbs, and how far they're swept back)
        float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * .25; }
        void main(){ vec2 p = vec2(abs(vU.x) * ${(WIDE / 2).toFixed(3)}, vU.y * ${LONG.toFixed(3)}); float head = smax(dot(p - vec2(0.0, L), normalize(vec2(L - B, W))), dot(p - vec2(0.0, B + S), normalize(vec2(-S, -W))), .04), tail = max(p.x - .038, p.y - B - S - .05),
          d = min(head, tail), a = head < tail ? 1.0 : smoothstep(0.0, B + S, p.y), w = fwidth(d) + 1e-4, k = (1.0 - smoothstep(-w, w, d)) * a, r = (1.0 - smoothstep(0.0, .045 + w, d)) * .2 * a, o = max(k, r) * uA; if (o < .004) discard; gl_FragColor = vec4(mix(vec3(.05), vec3(.9, .92, .94), k / max(k, r)), o);\n#include <colorspace_fragment>\n }` }));
    this.obj.name = 'salad nose'; this.obj.frustumCulled = false; this.obj.renderOrder = 2; this.obj.visible = false; this.obj.raycast = () => {};
  }
  // d: your car as it's drawn (view.js sh), or null: there isn't one. tall: how far its roof is over its middle, m. eye: the camera (side on to it there's no roof in the way, so it's nearer: 1.55 m out it ran off the edge of an upright phone)
  set(d, dt, tall = 0.35, eye = null) {
    const u = this.obj.material.uniforms.uA; if (!d) { u.value = 0; this.obj.visible = false; return; } u.value += (0.58 - u.value) * (1 - Math.exp(-dt * 6)); this.obj.visible = true;
    const [x, y, z, w] = d.q, fx = 2 * (x * z + y * w), fy = 2 * (y * z - x * w), fz = 1 - 2 * (x * x + y * y), rx = 1 - 2 * (y * y + z * z), ry = 2 * (x * y + z * w), rz = 2 * (x * z - y * w), ux = 2 * (x * y - z * w), uy = 1 - 2 * (x * x + z * z), uz = 2 * (y * z + x * w), P = this.p.array;
    const ex = eye ? d.x - eye.x : fx, ey = eye ? d.y - eye.y : fy, ez = eye ? d.z - eye.z : fz, in_ = Math.max(0, (ex * fx + ey * fy + ez * fz) / (Math.hypot(ex, ey, ez) || 1)), at = NEAR + (AT - NEAR + Math.min(1.3, Math.max(0, tall - 0.35) * 2.4)) * Math.min(1, in_ * 1.1), long = LONG * (0.7 + 0.3 * in_); for (let i = 0; i <= ROWS; i++) { const f = at + long * i / ROWS; for (let s = 0; s < 2; s++) { const e = (s ? 1 : -1) * WIDE / 2, j = (i * 2 + s) * 3; let X = d.x + fx * f + rx * e - ux * UNDER, Y = d.y + fy * f + ry * e - uy * UNDER, Z = d.z + fz * f + rz * e - uz * UNDER;
      for (let t = 0; t < 2; t++) { const r = feel(X, Y, Z, N); if (r >= OVER) break; X += N[0] * (OVER - r); Y += N[1] * (OVER - r); Z += N[2] * (OVER - r); } P[j] = X; P[j + 1] = Y; P[j + 2] = Z; } } this.p.needsUpdate = true;
  }
  dispose() { this.obj.removeFromParent(); this.obj.geometry.dispose(); this.obj.material.dispose(); }
}
