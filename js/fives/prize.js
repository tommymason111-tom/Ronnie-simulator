// THE RONNIE CUP itself (docs/fives.md, thing 26): what whoever wins the final on their own lifts at full time (js/fives/index.js 'full', the pose in view.js
// lift). One small mesh, its shine painted into its points, so it's one draw and no pictures. Its middle's the middle of its base; 0.52 m tall; hold it by
// the handles, at x -0.17 and 0.17, y 0.33
import * as THREE from 'three';
const { cos, sin, PI, max, min } = Math;
// round and round a line of [radius, height, colour, how shiny]
const LINE = [[0, 0, 0], [0.088, 0, 0], [0.088, 0.055, 0], [0.074, 0.062, 1], [0.074, 0.084, 1], [0.03, 0.1, 1], [0.022, 0.14, 1], [0.034, 0.158, 1], [0.022, 0.176, 1], [0.06, 0.205, 1], [0.108, 0.27, 1], [0.125, 0.35, 1], [0.122, 0.42, 1], [0.146, 0.51, 1], [0.15, 0.52, 1], [0.132, 0.512, 1], [0.11, 0.4, 2], [0, 0.36, 2]];
const WOOD = [0.2, 0.09, 0.04], GOLD = [1, 0.72, 0.18], BEER = [0.98, 0.9, 0.68];      // (it's got something in it)
export function makePrize() {
  const P = [], C = [], I = [], N = 22, put = (x, y, z, col, k) => { P.push(x, y, z); C.push(min(1, col[0] * k), min(1, col[1] * k), min(1, col[2] * k)); return P.length / 3 - 1; };
  // (gold's bright and dark in stripes as you go round it, and lighter towards the top)
  const shine = (a, y) => 0.55 + 0.3 * cos(a * 2 + 0.6) + 0.42 * max(0, cos(a * 3 - 1.2 + y * 4)) ** 5;
  LINE.forEach(([r, y, m], j) => { for (let i = 0; i <= N; i++) { const a = i / N * PI * 2; put(sin(a) * r, y, cos(a) * r, m === 2 ? BEER : m ? GOLD : WOOD, m === 2 ? 0.95 : m ? shine(a, y) + 0.12 : 0.8 + 0.3 * cos(a * 2)); if (j && i) { const q = P.length / 3 - 1, u = q - N - 1; I.push(u - 1, u, q, u - 1, q, q - 1); } } });
  // the handles: half a hoop each side
  for (const s of [-1, 1]) { const A = 12, B = 6, r = 0.0125; for (let i = 0; i <= A; i++) { const a = -PI / 2 + i / A * PI, cx = s * (0.112 + 0.075 * cos(a)), cy = 0.335 + 0.085 * sin(a); for (let j = 0; j <= B; j++) { const b = j / B * PI * 2, q = put(cx + s * cos(a) * cos(b) * r, cy + sin(a) * cos(b) * r, sin(b) * r, GOLD, 0.62 + 0.5 * max(0, cos(b - 0.7)) ** 2); if (i && j) { const u = q - B - 1; if (s > 0) I.push(u - 1, q, u, u - 1, q - 1, q); else I.push(u - 1, u, q, u - 1, q, q - 1); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'ronnie cup'; m.visible = false; return m;
}
