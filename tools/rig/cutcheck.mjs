// JAGGED JOINS (docs/characters/plan.md, "Smooth cuts"): how clean the lines are where a rigged body's parts meet (head,
// neck, chest, belly, pelvis, upper arms, forearms, hands, fingers, thighs, shins, feet), read straight from the .glb.
//
//   node tools/rig/cutcheck.mjs assets/squad/harry_rig.glb [...]
//
// The parts: the rig's own (rig.parts and rig.tpart, one a triangle, from tools/rig/rig_character.py smooth_cuts), or for
// an older file the exploded sheet's way: each point to its main bone's driver, each triangle to most of its corners.
// A join is the run of edges between two triangles of different parts (on the welded skin). Measured:
//   - corners: points along a join where it turns by more than 60 degrees (a sawtooth turns at every triangle), per metre
//   - teeth: triangles with two or three edges on a join (a spike of one part sticking into the other, or a stray)
//   - slivers: triangles touching a join with an angle under 3 degrees
import fs from 'node:fs';

export function readGlb(file) {
  const buf = fs.readFileSync(file), jl = buf.readUInt32LE(12), js = JSON.parse(buf.subarray(20, 20 + jl).toString()), bo = 20 + jl + 8;
  const acc = (i) => { const a = js.accessors[i], bv = js.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
    const off = bo + (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * C.BYTES_PER_ELEMENT, out = new C(a.count * n);
    for (let k = 0; k < a.count; k++) { const s = new C(buf.buffer.slice(buf.byteOffset + off + k * stride, buf.byteOffset + off + k * stride + n * C.BYTES_PER_ELEMENT)); out.set(s, k * n); }
    return out; };
  const pr = js.meshes[0].primitives[0], node = js.nodes.find(nd => nd.mesh !== undefined);
  return { P: acc(pr.attributes.POSITION), I: acc(pr.indices), J: acc(pr.attributes.JOINTS_0), W: acc(pr.attributes.WEIGHTS_0), rig: node.extras && node.extras.rig };
}

const PART_OF = [['upperarm_twist_', 'upper arm'], ['upperarm_', 'upper arm'], ['forearm_twist_', 'forearm'], ['forearm_', 'forearm'], ['hand_', 'hand'],
  ['fingers_', 'fingers'], ['middle_', 'fingers'], ['thigh_twist_', 'thigh'], ['thigh_', 'thigh'], ['shin_', 'shin'], ['foot_', 'foot'], ['toe_', 'foot']];
const TRUNK = { hips: 'pelvis', spine_01: 'belly', spine_02: 'chest', chest: 'chest', neck: 'neck', head: 'head', clavicle_l: 'chest', clavicle_r: 'chest' };
const partOf = (nm) => TRUNK[nm] || (PART_OF.find(([p]) => nm.startsWith(p)) || [0, nm])[1] + (TRUNK[nm] ? '' : ' ' + nm.slice(-1).toUpperCase());

export function labels(g) {
  const nt = g.I.length / 3, R = g.rig;
  if (R.tpart) { const t = Buffer.from(R.tpart, 'base64'); if (t.length === nt) return { tl: Uint8Array.from(t), parts: R.parts, own: true }; }
  const B = R.bones, ND = R.drivers || B.length, names = B.map(b => b.name), parts = [...new Set(names.slice(0, ND).map(partOf))].sort();
  const drv = B.map((b, k) => k < ND ? k : b.c.reduce((a, c) => (c[1] > a[1] ? c : a), [0, -1])[0]);
  const n = g.P.length / 3, vl = new Uint8Array(n);
  for (let v = 0; v < n; v++) { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) if (g.W[v * 4 + k] > bw) { bw = g.W[v * 4 + k]; bk = g.J[v * 4 + k]; } vl[v] = parts.indexOf(partOf(names[drv[bk]])); }
  const tl = new Uint8Array(nt); for (let t = 0; t < nt; t++) { const a = vl[g.I[t * 3]], b = vl[g.I[t * 3 + 1]], c = vl[g.I[t * 3 + 2]]; tl[t] = b === c ? b : a; }
  return { tl, parts, own: false };
}

export function jagged(file) {
  const g = readGlb(file), { tl, parts, own } = labels(g), P = g.P, I = g.I, nt = I.length / 3;
  // (welded: copies of a point along a texture seam are one)
  const key = new Map(), wid = new Int32Array(P.length / 3), X = [];
  for (let v = 0; v < P.length / 3; v++) { const k = Math.round(P[v * 3] * 1e5) + ',' + Math.round(P[v * 3 + 1] * 1e5) + ',' + Math.round(P[v * 3 + 2] * 1e5); let w = key.get(k); if (w === undefined) { w = X.length; key.set(k, w); X.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); } wid[v] = w; }
  const edges = new Map();
  for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) { const a = wid[I[t * 3 + e]], b = wid[I[t * 3 + (e + 1) % 3]]; if (a === b) continue; const k = a < b ? a * 1e6 + b : b * 1e6 + a; let l = edges.get(k); if (!l) edges.set(k, l = []); l.push(t); }
  const nb = new Map(), onT = new Uint8Array(nt), pl = {}, vp = new Map(); let len = 0;
  const d = (a, b) => Math.hypot(X[a][0] - X[b][0], X[a][1] - X[b][1], X[a][2] - X[b][2]);
  for (const [k, ts] of edges) { if (ts.length !== 2 || tl[ts[0]] === tl[ts[1]]) continue; const a = Math.floor(k / 1e6), b = k % 1e6; len += d(a, b); const pk = [parts[tl[ts[0]]], parts[tl[ts[1]]]].sort().join('/'); pl[pk] = pl[pk] || [0, 0]; pl[pk][0] += d(a, b); vp.set(a, pk); vp.set(b, pk); onT[ts[0]]++; onT[ts[1]]++;
    for (const [p, q] of [[a, b], [b, a]]) { if (!nb.has(p)) nb.set(p, []); nb.get(p).push(q); } }
  let corners = 0; const where = {};
  for (const [v, q] of nb) { if (q.length !== 2) continue; const [a, b] = q, u = X[v].map((x, i) => x - X[a][i]), w = X[b].map((x, i) => x - X[v][i]);
    const c = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w) + 1e-12);
    if (c < Math.cos(Math.PI / 3)) { corners++; pl[vp.get(v)][1]++; } }
  let teeth = 0, slivers = 0;
  for (let t = 0; t < nt; t++) { if (!onT[t]) continue; if (onT[t] >= 2) { teeth++; where[parts[tl[t]]] = (where[parts[tl[t]]] || 0) + 1; }
    const a = wid[I[t * 3]], b = wid[I[t * 3 + 1]], c = wid[I[t * 3 + 2]], la = d(b, c), lb = d(a, c), lc = d(a, b);
    const ang = (o, p, q) => Math.acos(Math.max(-1, Math.min(1, (p * p + q * q - o * o) / (2 * p * q + 1e-12))));
    if (Math.min(ang(la, lb, lc), ang(lb, la, lc), ang(lc, la, lb)) < 3 * Math.PI / 180) slivers++; }
  return { own, parts: parts.length, len, corners, perM: corners / Math.max(1e-6, len), teeth, slivers, tris: nt, where, pairs: pl };
}

if (process.argv[1] && process.argv[1].endsWith('cutcheck.mjs')) {
  for (const f of process.argv.slice(2)) { const r = jagged(f);
    console.log(f.split('/').pop(), `${r.own ? 'own parts' : 'sheet parts'}: joins ${r.len.toFixed(2)} m, ${r.corners} sharp corners (${r.perM.toFixed(1)}/m), ${r.teeth} teeth, ${r.slivers} slivers, ${r.tris} triangles`);
    if (process.env.PAIRS) for (const [k, [l, c]] of Object.entries(r.pairs).sort((a, b) => b[1][1] - a[1][1])) console.log('   ', k, l.toFixed(2) + ' m', c); }
}
