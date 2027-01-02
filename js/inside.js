// WHAT A BITE SHOWS on the new food models (newitems.js): a small picture per food (128px, drawn once when its model
// arrives; the burrito's, wrap's and taco's from their own model's open end), laid on the bite's cut face by foods.js
// (uv 2..3 across marks "the inside picture": newitems.js's food material). A crisp packet is torn open instead: its
// silver lining going back into the bag, crisps in it (crispMouth).
import * as THREE from 'three';

const S = 128, TEX = new Map();
// which picture, and for which of a cut's pieces (col: the piece's own colour, linear; big: it's one of the large ones)
export const warm = (c) => c[2] < c[0] * 0.75 && c[1] > c[0] * 0.15;
const FOOD = { burrito: 'filling', kebab: 'filling', taco: 'filling', hotdog: 'all', baguette: 'all', pretzel: 'all', pancakes: 'body', waffle: 'body', fries: 'body', crisps: 'crisps' };
export const hasInside = (type) => !!FOOD[type];
// -> 'map' (the picture's square over the piece), or null: the piece keeps its flat colour (cream, a berry, a red carton)
export function insidePart(type, col, big) {
  const k = FOOD[type]; if (!k) return null;
  if (k === 'filling') return big ? 'map' : null;
  if (k === 'all') return 'map';
  return warm(col) ? 'map' : null;
}

let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function dots(g, n, cols, r0, r1, x0 = 0, w = S, squash = 0.7) { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(x0 + rnd() * w, rnd() * S, r0 + rnd() * (r1 - r0), (r0 + rnd() * (r1 - r0)) * squash, rnd() * 3, 0, 7); g.fill(); } }
// a round crust: the crust colour out to the corners, the crumb inside it
function crumb(g, crust, base, holes, x0 = 0, w = S) {
  g.save(); g.beginPath(); g.rect(x0, 0, w, S); g.clip(); g.fillStyle = crust; g.fillRect(x0, 0, w, S);
  g.beginPath(); g.ellipse(x0 + w / 2, S / 2, w * 0.45, S * 0.44, 0, 0, 7); g.clip(); g.fillStyle = base; g.fillRect(x0, 0, w, S);
  dots(g, 90 * w / S, holes, 1, 4.5, x0, w); dots(g, 260 * w / S, ['rgba(255,252,235,0.7)', 'rgba(160,110,50,0.25)'], 0.6, 1.6, x0, w); g.restore();
}
const DRAW = {
  baguette: (g) => crumb(g, '#b9752f', '#f4e2b6', ['#d9bd84', '#cfae72', '#e6cf9b']),
  pretzel: (g) => crumb(g, '#6e3410', '#eed6a2', ['#cfa968', '#dcbd80']),
  waffle: (g) => crumb(g, '#b8741f', '#f2cf7a', ['#d9a54a', '#e6b85c', '#c8933c']),
  fries: (g) => { g.fillStyle = '#d99a2c'; g.fillRect(0, 0, S, S); g.fillStyle = '#f9e9a8'; g.fillRect(12, 12, S - 24, S - 24); dots(g, 420, ['#fff6cf', '#fdf0bc', '#eed57f', '#fffbe4'], 2, 6); g.strokeStyle = 'rgba(230,175,70,0.8)'; g.lineWidth = 8; g.strokeRect(9, 9, S - 18, S - 18); },
  hotdog: (g) => { crumb(g, '#c98a45', '#f3ddb0', ['#d8bb80', '#e6cd97']);      // (the bun across, the sausage sat in the top of it)
    g.fillStyle = '#6e2414'; g.beginPath(); g.ellipse(S / 2, S * 0.34, S * 0.25, S * 0.27, 0, 0, 7); g.fill(); g.save(); g.beginPath(); g.ellipse(S / 2, S * 0.34, S * 0.21, S * 0.23, 0, 0, 7); g.clip(); g.fillStyle = '#d9785a'; g.fillRect(0, 0, S, S); dots(g, 260, ['#e8957a', '#c4604a', '#f0ab90', '#b8503c'], 1, 3); g.restore(); },
  pancakes: (g) => { g.fillStyle = '#f5dc9e'; g.fillRect(0, 0, S, S); dots(g, 420, ['#e3bd72', '#fbeabc', '#d8ac60'], 0.7, 2.6, 0, S, 0.5);
    for (let i = 0; i <= 4; i++) { const y = i * S / 4; g.fillStyle = '#b9702a'; g.fillRect(0, y - 4, S, 8); g.fillStyle = 'rgba(214,140,40,0.85)'; g.fillRect(0, y + 3, S, 3); }
    g.fillStyle = '#c87a18'; g.fillRect(0, 0, S, 8); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(8 + rnd() * 112, 8, 4, 8 + rnd() * 12, 0, 0, 7); g.fill(); } },
  crisps: (g) => {      // (left half: the foil lining, deep in the bag darker; right half: a crisp)
    const gr = g.createLinearGradient(0, 0, S / 2, S); gr.addColorStop(0, '#b9c0c8'); gr.addColorStop(0.45, '#5d656f'); gr.addColorStop(0.6, '#aab2bc'); gr.addColorStop(1, '#3c434c'); g.fillStyle = gr; g.fillRect(0, 0, S / 2, S);
    g.strokeStyle = 'rgba(235,240,245,0.55)'; g.lineWidth = 1.5; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(rnd() * 60, rnd() * S); g.lineTo(rnd() * 60, rnd() * S); g.stroke(); }
    g.fillStyle = '#efc04a'; g.fillRect(S / 2, 0, S / 2, S); dots(g, 130, ['#f7d774', '#dfa630', '#fbe595', '#c98a20'], 1, 4, S / 2, S / 2); },
};
// the filling as the model's own open end shows it: its triangles that face out of the end, laid flat on the picture,
// with the wrapper's rim round them. axis: which way the end faces in the model's frame
const END = { burrito: { axis: 0, rim: '#e9c58c', base: '#7c3f1e' }, kebab: { axis: 1, rim: '#ecd3a4', base: '#8a5432' }, taco: { axis: 1, rim: '#dca83c', base: '#6e3a1c' } };
function filling(g, type, model) {
  const E = END[type], img = model.map && model.map.image, geo = model.hi[0].geo; g.fillStyle = E.base; g.fillRect(0, 0, S, S);
  dots(g, 120, ['#5a2a12', '#a5602e', '#e8c15a', '#c0392b', '#6f9b3a', '#efe6d2'], 2, 7);
  if (img) {
    const P = geo.attributes.position.array, UV = geo.attributes.uv.array, I = geo.index.array, a = E.axis, u = a === 0 ? 2 : 0, v = a === 1 ? 2 : 1;
    if (!geo.boundingBox) geo.computeBoundingBox(); const lo = geo.boundingBox.min.getComponent(a), hi = geo.boundingBox.max.getComponent(a), take = [];
    for (let t = 0; t < I.length; t += 3) { const p = [0, 1, 2].map(k => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]]), e1 = p[1].map((x, e) => x - p[0][e]), e2 = p[2].map((x, e) => x - p[0][e]);
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if ((p[0][a] + p[1][a] + p[2][a]) / 3 > hi - (hi - lo) * 0.3 && n[a] > 0.55 * Math.hypot(...n)) take.push(t); }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const t of take) for (let k = 0; k < 3; k++) { const i = I[t + k] * 3; x0 = Math.min(x0, P[i + u]); x1 = Math.max(x1, P[i + u]); y0 = Math.min(y0, P[i + v]); y1 = Math.max(y1, P[i + v]); }
    const W = img.width, H = img.height, m = -S * 0.04;
    for (const t of take) {
      const d = [0, 1, 2].map(k => { const i = I[t + k] * 3; return [m + (P[i + u] - x0) / (x1 - x0) * (S - 2 * m), m + (y1 - P[i + v]) / (y1 - y0) * (S - 2 * m)]; }), s = [0, 1, 2].map(k => [UV[I[t + k] * 2] * W, UV[I[t + k] * 2 + 1] * H]);
      const ax = s[1][0] - s[0][0], ay = s[1][1] - s[0][1], bx = s[2][0] - s[0][0], by = s[2][1] - s[0][1], D = ax * by - bx * ay; if (Math.abs(D) < 1e-6) continue;
      const cx = d[1][0] - d[0][0], cy = d[1][1] - d[0][1], ex = d[2][0] - d[0][0], ey = d[2][1] - d[0][1];
      const A = (cx * by - ex * ay) / D, C = (ex * ax - cx * bx) / D, B = (cy * by - ey * ay) / D, F = (ey * ax - cy * bx) / D;
      const mx = (d[0][0] + d[1][0] + d[2][0]) / 3, my = (d[0][1] + d[1][1] + d[2][1]) / 3;
      g.save(); g.beginPath(); d.forEach(([x, y], k) => { const l = Math.hypot(x - mx, y - my) || 1; g[k ? 'lineTo' : 'moveTo'](x + (x - mx) / l * 0.8, y + (y - my) / l * 0.8); }); g.closePath(); g.clip();
      g.transform(A, B, C, F, d[0][0] - A * s[0][0] - C * s[0][1], d[0][1] - B * s[0][0] - F * s[0][1]); g.drawImage(img, 0, 0); g.restore();
    }
  }
  g.strokeStyle = E.rim; g.lineWidth = 11; g.beginPath(); g.ellipse(S / 2, S / 2, S / 2 - 6, S / 2 - 6, 0, 0, 7); g.stroke();
  g.lineWidth = 30; g.beginPath(); g.ellipse(S / 2, S / 2, S / 2 + 12, S / 2 + 12, 0, 0, 7); g.stroke();
}
// the picture for a food type, drawn once from its model (null: that food has none)
export function insideMap(type, model) {
  if (!FOOD[type]) return null;
  if (!TEX.has(type)) {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); seed = 7;
    if (END[type]) filling(g, type, model); else DRAW[type](g);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.userData = { keep: true, keepCPU: true }; TEX.set(type, t);
  }
  return TEX.get(type);
}

// a torn-open packet: from the tear's outline (flat points round it, lift(q): the point on the tear) the lining curves back
// into the bag, and crisps sit in the opening. d: out of the mouth, depth: how far in. tri(points, uvs, out): a triangle
export function crispMouth(outline, lift, d, depth, tri) {
  const n = outline.length, c = outline.reduce((s, q) => [s[0] + q.x / n, s[1] + q.y / n], [0, 0]);
  const xs = outline.map(q => q.x), ys = outline.map(q => q.y), x0 = Math.min(...xs), w = Math.max(...xs) - x0 || 1, y0 = Math.min(...ys), h = Math.max(...ys) - y0 || 1;
  const at = (q, t) => { const x = c[0] + (q.x - c[0]) * t, y = c[1] + (q.y - c[1]) * t, p = lift({ x, y }), k = depth * (1 - t * t); return { p: [p[0] - d.x * k, p[1] - d.y * k, p[2] - d.z * k], uv: [2.02 + 0.46 * (x - x0) / w, 0.02 + 0.96 * (y - y0) / h] }; };
  const R = [1, 0.86, 0.6, 0.3, 0.001];
  for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < n; i++) { const a = at(outline[i], R[r]), b = at(outline[(i + 1) % n], R[r]), e = at(outline[(i + 1) % n], R[r + 1]), f = at(outline[i], R[r + 1]);
    tri([a.p, b.p, e.p], [a.uv, b.uv, e.uv], d); tri([a.p, e.p, f.p], [a.uv, e.uv, f.uv], d); }
  // the crisps: wavy ovals, heaped in the opening, some poking out
  seed = 11; const rad = Math.min(w, h) * 0.34, D = new THREE.Vector3(d.x, d.y, d.z), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  for (let k = 0; k < 9; k++) {
    const q = { x: c[0] + (rnd() - 0.5) * w * 0.62, y: c[1] + (rnd() - 0.5) * h * 0.5 }, o = new THREE.Vector3(...lift(q)).addScaledVector(D, -depth * 0.55 + depth * 0.75 * (k / 8));
    N.copy(D).add(A.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.3)).normalize(); A.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(N).normalize(); B.crossVectors(N, A);
    const ring = Array.from({ length: 10 }, (_, i) => { const t = i / 10 * Math.PI * 2, r = rad * (0.9 + 0.12 * rnd()); return { p: o.clone().addScaledVector(A, Math.cos(t) * r).addScaledVector(B, Math.sin(t) * r * 0.75).addScaledVector(N, Math.cos(t * 2) * r * 0.22).toArray(), uv: [2.75 + 0.22 * Math.cos(t), 0.5 + 0.45 * Math.sin(t)] }; });
    const mid = { p: o.toArray(), uv: [2.75, 0.5] };
    for (let i = 0; i < 10; i++) { const a = ring[i], b = ring[(i + 1) % 10]; tri([mid.p, a.p, b.p], [mid.uv, a.uv, b.uv], N); tri([mid.p, b.p, a.p], [mid.uv, b.uv, a.uv], N.clone().negate()); }
  }
}
