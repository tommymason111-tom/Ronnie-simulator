// RACE A MATE: LIDL WITH A WAY ROUND IT (docs/modes/trolley.md). The place is made just as it is for any other game; then, before it's packed up and sent to the graphics chip, what's
// standing in the way is taken out of its shapes (track.js CUTS: the freezers, a till's queue, a stretch of the front window, the foyer's wall). What goes right through the edge of a cut is
// trimmed at it. Our own barriers, ramps and frames (props.js) go over the edges. main.js makePlace calls it for this mode only, and a place that's been opened up is never kept for another
import * as THREE from 'three';
import { CUTS } from './track.js'; import { sunlit } from './look.js'; import { thin, joinPlain, joinSigns, joinGlass, Land } from './thin.js'; import { late, breath } from '../breath.js';
const EYE = new THREE.Matrix4();
const { min, max } = Math, EPS = 1e-4, tris = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;

export async function openUp(scene, room, cuts = CUTS) {
  { const f = scene.getObjectByName('ground: rough'); if (f) f.removeFromParent(); }      // (the field all round it: the race has its own country, land.js)
  scene.updateMatrixWorld(true); const all = [], used = new Map(); scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) { all.push(o); used.set(o.geometry, (used.get(o.geometry) || 0) + 1); } }); const say = { gone: 0, cut: 0, tris: 0, copies: 0, walls: 0 };
  const B = new THREE.Box3(), M = new THREE.Matrix4(), v = new THREE.Vector3(), BX = cuts.map(c => new THREE.Box3(new THREE.Vector3(c[0], c[1], c[2]), new THREE.Vector3(c[3], c[4], c[5])));
  for (const o of all) { if (late()) await breath(); const g = o.geometry; if (!g.attributes.position.array) continue; if (!g.boundingBox) g.computeBoundingBox();
    if (o.isInstancedMesh) { let any = false; g.boundingBox.getCenter(v); const c = v.clone(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); v.copy(c).applyMatrix4(M).applyMatrix4(o.matrixWorld); if (BX.some(b => b.containsPoint(v))) { M.makeScale(0, 0, 0); M.setPosition(0, -50, 0); o.setMatrixAt(i, M); any = true; say.copies++; } } if (any) o.instanceMatrix.needsUpdate = true; continue; }
    B.copy(g.boundingBox).applyMatrix4(o.matrixWorld); const hit = BX.filter(b => b.intersectsBox(B)); if (!hit.length || o.isSkinnedMesh) continue;
    if (hit.some(b => b.min.x - 0.03 <= B.min.x && b.max.x + 0.03 >= B.max.x && b.min.y - 0.03 <= B.min.y && b.max.y + 0.03 >= B.max.y && b.min.z - 0.03 <= B.min.z && b.max.z + 0.03 >= B.max.z)) { o.removeFromParent(); say.gone++; continue; }
    if (used.get(g) > 1) { used.set(g, used.get(g) - 1); o.geometry = g.clone(); } if (await trim(o, hit, say)) say.cut++; }
  // (its walls, as what hides what's behind them knows them: levels/walls.js)
  const inn = (t) => { const x = [t[3] - t[0] / 2, t[4] - t[1] / 2, t[5] - t[2] / 2, t[3] + t[0] / 2, t[4] + t[1] / 2, t[5] + t[2] / 2]; return cuts.some(c => min(x[3], c[3]) - max(x[0], c[0]) > 0.02 && min(x[4], c[4]) - max(x[1], c[1]) > 0.3 && min(x[5], c[5]) - max(x[2], c[2]) > 0.02); }; if (room.tall) { const n = room.tall.length; room.tall = room.tall.filter(t => !inn(t)); say.walls = n - room.tall.length; } 
  try { say.thin = await thin(scene); if (say.thin.pools) { say.plain = joinPlain(scene, o => o.isInstancedMesh && tris(o) === 12).length; say.signs = joinSigns(scene); say.glass = joinGlass(scene).length;
    // (the bushes round the car park: twenty thousand triangles in one lump)
    for (const o of scene.children.slice()) { const m = o.isMesh && !o.isInstancedMesh && !o.name && o.visible && !Array.isArray(o.material) && o.material, X = o.geometry && o.geometry.index; if (m && m.isMeshLambertMaterial && m.side === 2 && m.map && !m.transparent && X && X.array && X.count > 30000 && Object.values(o.geometry.attributes).every(a => a.array && !a.isInterleavedBufferAttribute)) { o.updateMatrixWorld(true); if (o.matrixWorld.equals(EYE)) say.thin.pools.push(new Land('bushes ' + X.count, m, { m: 2, order: o.renderOrder }).take(o).build(scene)); } } } } catch (e) { console.warn('trolley thin', e); }      // (what nobody can see, gone, and the rest joined: thin.js)
  for (const o of scene.children) { const m = o.isMesh && !Array.isArray(o.material) && o.material; if (m && m.isMeshLambertMaterial && m.map && !m.transparent) { const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox); if (b.max.x - b.min.x > 60 && b.max.z - b.min.z > 60 && b.max.y - b.min.y < 0.1) m.userData.rm = 'tar'; } }
  scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m) sunlit(m); });      // (told about the race's sun now, so that their shaders are made once: look.js)
  if (typeof window !== 'undefined' && window.__thinBake) await window.__thinBake(scene);
  room.opened = say; return say;
}

// one shape: its triangles inside a cut gone, and the ones across its edge trimmed to it
async function trim(o, boxes, say) {
  const g = o.geometry, P = g.attributes.position, names = Object.keys(g.attributes).filter(k => !g.attributes[k].isInterleavedBufferAttribute), I = g.index, n = I ? I.count : P.count, W = new Float32Array(P.count * 3), v = new THREE.Vector3(), done = new Uint8Array(P.count); const at = (i) => { if (!done[i]) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; done[i] = 1; } return i * 3; };
  const groups = g.groups.length ? g.groups.map(q => ({ ...q })) : [{ start: 0, count: n, materialIndex: 0 }], keep = groups.map(() => []), extra = [], base = P.count; let changed = false; const T = [0, 0, 0], size = Object.fromEntries(names.map(k => [k, g.attributes[k].itemSize]));
  const read = (i) => { const q = { w: [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]] }; for (const k of names) q[k] = Array.from({ length: size[k] }, (_, c) => g.attributes[k].array[i * size[k] + c]); return q; }, mid = (a, b, t) => { const q = { w: a.w.map((x, c) => x + (b.w[c] - x) * t) }; for (const k of names) q[k] = a[k].map((x, c) => x + (b[k][c] - x) * t); return q; };
  for (const [gi, G] of groups.entries()) { const L = keep[gi]; for (let i = G.start, turn = 0; i + 2 < Math.min(n, G.start + G.count); i += 3) { if (++turn % 256 === 0 && late()) await breath(); for (let c = 0; c < 3; c++) T[c] = I ? I.getX(i + c) : i + c; const a = at(T[0]), b = at(T[1]), c = at(T[2]), lo = [0, 1, 2].map(k => min(W[a + k], W[b + k], W[c + k])), hi = [0, 1, 2].map(k => max(W[a + k], W[b + k], W[c + k])), H = boxes.filter(q => lo[0] < q.max.x - EPS && hi[0] > q.min.x + EPS && lo[1] < q.max.y - EPS && hi[1] > q.min.y + EPS && lo[2] < q.max.z - EPS && hi[2] > q.min.z + EPS);
    if (!H.length) { L.push(T[0], T[1], T[2]); continue; }
    if (H.some(q => lo[0] >= q.min.x - EPS && hi[0] <= q.max.x + EPS && lo[1] >= q.min.y - EPS && hi[1] <= q.max.y + EPS && lo[2] >= q.min.z - EPS && hi[2] <= q.max.z + EPS)) { changed = true; say.tris++; continue; }
    let polys = [[read(T[0]), read(T[1]), read(T[2])]], touched = false; for (const q of H) { const next = []; for (const p of polys) { const out = less(p, q, mid); if (out === null) next.push(p); else { touched = true; next.push(...out); } } polys = next; }
    if (!touched) { L.push(T[0], T[1], T[2]); continue; } changed = true; say.tris++; for (const p of polys) { const s = base + extra.length; extra.push(...p); for (let k = 1; k + 1 < p.length; k++) L.push(s, s + k, s + k + 1); } } }
  if (!changed) return false;
  for (const k of names) { const A = g.attributes[k], c = size[k], a = new A.array.constructor((base + extra.length) * c), whole = !(a instanceof Float32Array); a.set(A.array.subarray(0, base * c)); extra.forEach((q, i) => { for (let j = 0; j < c; j++) a[(base + i) * c + j] = whole ? Math.round(q[k][j]) : q[k][j]; }); const N = new THREE.BufferAttribute(a, c, A.normalized); N.gpuType = A.gpuType; g.setAttribute(k, N); }
  const m = keep.reduce((s, L) => s + L.length, 0), ix = base + extra.length > 65535 ? new Uint32Array(m) : new Uint16Array(m); let f = 0; g.clearGroups(); keep.forEach((L, i) => { ix.set(L, f); if (groups.length > 1 || o.material instanceof Array) g.addGroup(f, L.length, groups[i].materialIndex); f += L.length; }); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, Infinity); return true;
}
// a flat piece less a box: the pieces of it that are left, or null if they don't meet
function less(p, b, mid) {
  const out = []; for (const [k, s, d] of [[0, 1, b.min.x], [0, -1, b.max.x], [1, 1, b.min.y], [1, -1, b.max.y], [2, 1, b.min.z], [2, -1, b.max.z]]) { const D = p.map(q => (q.w[k] - d) * s); if (D.every(x => x <= EPS)) return null; if (D.every(x => x >= -EPS)) continue; const inn = [], off = []; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length, x = D[i], y = D[j]; if (x >= 0) inn.push(p[i]); if (x <= 0) off.push(p[i]); if ((x > 0 && y < 0) || (x < 0 && y > 0)) { const m = mid(p[i], p[j], x / (x - y)); inn.push(m); off.push(m); } } if (off.length > 2) out.push(off); if (inn.length < 3) return out.length ? out : null; p = inn; }
  return out;
}
