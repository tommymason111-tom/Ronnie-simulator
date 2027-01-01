// WHAT SHAPE A CAR IS WHERE THINGS GO ON IT, so they fit it (the owner, 2027-01-01: "it should mold to the car for each one properly"): how high its bodywork is all over the back half of it, and the edge its boot turns down
// at. js/salad/kit.js sits a spoiler's feet and an aerial's on that, whichever it is and whatever it's on, so a new car only needs this line in its file: mould(C, lid, { spoiler: z, topper: [x, z] })
//   f: the sum its bodywork is (solid.mjs). spoiler: where its feet go, along the middle; topper: where the aerial's screwed on; duck: how much narrower a ducktail is, on something round; size: how big any of them is. In the car's own metres, before C.fit()
import { onto } from './garage.mjs'; const { round, max, min, abs } = Math;
export const GRID = { x: [-0.44, 0.04, 23], z: [-0.56, 0.03, 21] };
export function mould(C, f, { spoiler, topper, low = 0.2, duck = 0, size = 1 }) {
  const top = (x, z) => { const [q] = onto(f, [[x, 1.1, z]], [0, -1, 0]); return q[1] > low && abs(f(...q)) < 0.004 ? q[1] : null; }, { x: X, z: Z } = GRID, H = [], at = (x, z) => top(x, z) ?? low;
  for (let j = 0; j < Z[2]; j++) for (let i = 0; i < X[2]; i++) H.push(top(X[0] + i * X[1], Z[0] + j * Z[1]));
  // (where there's no bodywork, off the edge of it or over whoever's sat in it, it's as high as the nearest there is)
  const had = H.map((h, k) => [h, k % X[2], (k / X[2]) | 0]).filter(q => q[0] !== null); H.forEach((h, k) => { if (h !== null) return; const i = k % X[2], j = (k / X[2]) | 0; let b = [1e9, low]; for (const [y, a, c] of had) { const d = ((a - i) * X[1]) ** 2 + ((c - j) * Z[1]) ** 2; if (d < b[0]) b = [d, y]; } H[k] = b[1]; });
  // (the edge: as far back as it goes before it's well on its way down)
  const lip = []; for (let i = 0; i < X[2]; i++) { const x = X[0] + i * X[1]; let b = null; for (let z = 0; z > -0.62; z -= 0.004) { const y = top(x, z); if (y !== null && (!b || y * 2 - z > b[0] * 2 - b[1])) b = [y, z]; } lip.push(b); } for (let i = 0; i < lip.length; i++) if (!lip[i]) { const k = lip.findIndex((q, j) => q && abs(j - i) === min(...lip.map((w, m) => (w ? abs(m - i) : 99)))); lip[i] = [...lip[k]]; }
  const soft = lip.map((q, i) => q.map((_, k) => (lip[max(0, i - 1)][k] + 2 * q[k] + lip[min(lip.length - 1, i + 1)][k]) / 4));
  Object.assign(C.info.at, { spoiler: [0, at(0, spoiler), spoiler, size], topper: [topper[0], at(...topper), topper[1], 1] }); C.info.fit = { x: X, z: Z, h: H, lip: soft, ...(duck ? { duck } : {}) }; }
// an aerial stood on it that it comes with (toppers.mjs): its rubber foot laid along the bodywork
export function stand(C, pile, g, [x, y, z], f) { for (const v of pile.v) { if (v.w < 0 && v.part < 14) { const [q] = onto(f, [[v.p[0] + x, 1.1, v.p[2] + z]], [0, -1, 0]); v.p = [v.p[0], v.p[1] + q[1] - y, v.p[2]]; v.w = 1; } } C.add(pile, x, y, z, 0, 0, 0, 1, { g }); }
// (and where all that is once the car's been put where a match says it is: garage.mjs fit())
export function fitted(I, F) { const q = I.fit; if (!q) return; const s = (v, a) => v * F[a][0] + F[a][1], r = (v) => round(v * 1e4) / 1e4, mm = (v) => round(v * 2000); I.fit = { ...(q.duck ? { duck: q.duck } : {}), x: [r(s(q.x[0], 0)), r(q.x[1] * F[0][0]), q.x[2]], z: [r(s(q.z[0], 2)), r(q.z[1] * F[2][0]), q.z[2]], h: q.h.map(v => mm(s(v, 1))), lip: q.lip.flatMap(([y, z]) => [mm(s(y, 1)), mm(s(z, 2))]) }; }
