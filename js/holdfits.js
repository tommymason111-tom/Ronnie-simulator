// HOW EACH PERSON HOLDS EACH THING, WORKED OUT BEFOREHAND (2026-12-22, the owner: "it freezes ... when you click on play / when you eat").
// Fitting a hand round a thing (js/grips.js fitGrip) is a tenth of a second or more on a phone, and the first time everybody's drawn is when
// they all pick up what they carry: six seconds of the freeze as Date Night started. The answer's the same every time, so tools/hands/prep.mjs works out
// every squad member's hold on every food and prop once, and it comes with their hands (js/bodyprep.js, the .prep file by their model).
// NEVER A STALE ONE: it's only used by the very hands it was made for (the file's own), and each says which hold it was (its spec, js/grips.js)
// and what the thing looked like (how many points, where a few of them are). Anything else is fitted in the game as it always was.
//   keepHolds(list) -> what goes in the file       keptHold(D, key, s, spec, parts) -> { q, T, pen, box } or null
// tests/bodyprep.test.mjs
import * as THREE from 'three';

const QN = 60, GN = 1 + 12 + 6, LOOK = 4, SN = 2 + LOOK * 3, NEAR = 6e-4;      // (a hold's joint turns; how deep, its place in the hand, the thing's box; the look of the thing)
const note = (n) => { const L = holdStats.not; if (L.length < 60 && !L.includes(n)) L.push(n); };
export const holdStats = { used: 0, other: 0, not: [] };      // (read from a file; in the file, but for another thing or hold; which ones weren't there, or weren't for it)
const off = () => { try { return globalThis.__PREP_BUILD || sessionStorage.getItem('rs_holds') === '0'; } catch (e) { return false; } };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
export const specMark = (spec) => spec.__mark || (Object.defineProperty(spec, '__mark', { value: hash(JSON.stringify(spec)) }), spec.__mark);
const _v = new THREE.Vector3();
// the look of a thing, from its parts (js/grips.js partsOf): [points, parts, a few of the points]
export function lookOf(parts) {
  let n = 0; for (const { p } of parts) n += p.count; const out = [n, parts.length];
  for (let k = 0; k < LOOK; k++) { let i = Math.floor((k + 0.5) * n / LOOK), at = null; for (const q of parts) { if (i < q.p.count) { at = q; break; } i -= q.p.count; }
    if (at) { _v.fromBufferAttribute(at.p, i).applyMatrix4(at.M); out.push(_v.x, _v.y, _v.z); } else out.push(0, 0, 0); }
  return out;
}
export function keepHolds(list) {      // (list: [{ side, key, s, spec, parts, b (fitGrip's answer), box }])
  const N = list.length, q = new Int16Array(N * QN), g = new Float32Array(N * (GN + SN)), names = [], specs = [];
  list.forEach((e, i) => { names.push(e.side + '|' + e.key + '|' + e.s); specs.push(specMark(e.spec)); for (let j = 0; j < QN; j++) q[i * QN + j] = Math.round(Math.max(-1, Math.min(1, e.b.q[j])) * 32767);
    const T = e.b.T.elements, row = [e.b.pen, T[0], T[1], T[2], T[4], T[5], T[6], T[8], T[9], T[10], T[12], T[13], T[14], ...e.box.min.toArray(), ...e.box.max.toArray(), ...lookOf(e.parts)]; g.set(row, i * (GN + SN)); });
  return { names, specs, q, g };
}
export function keptHold(D, key, s, spec, parts) {
  const F = D && D.kept; if (!F || off()) return null; const at = F.at || Object.defineProperty(F, 'at', { value: new Map(F.names.map((n, i) => [n, i])) }).at;
  const i = at.get(D.side + '|' + key + '|' + s); if (i === undefined) { note(D.side + '|' + key + '|' + s); return null; }
  const G = F.g, o = i * (GN + SN), look = F.specs[i] === specMark(spec) ? lookOf(parts()) : null;
  if (!look || look.some((v, j) => Math.abs(v - G[o + GN + j]) > NEAR)) { holdStats.other++; note('other ' + D.side + '|' + key + '|' + s); return null; }
  const q = new Float32Array(QN); for (let j = 0; j < QN; j++) q[j] = F.q[i * QN + j] / 32767;
  const T = new THREE.Matrix4().set(G[o + 1], G[o + 4], G[o + 7], G[o + 10], G[o + 2], G[o + 5], G[o + 8], G[o + 11], G[o + 3], G[o + 6], G[o + 9], G[o + 12], 0, 0, 0, 1);
  holdStats.used++; return { q, T, pen: G[o], out: [], tuck: [], ms: 0, sds: 0, file: true, box: new THREE.Box3(new THREE.Vector3(G[o + 13], G[o + 14], G[o + 15]), new THREE.Vector3(G[o + 16], G[o + 17], G[o + 18])) };
}
