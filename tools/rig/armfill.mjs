// AN ARM THE RIG TOOL LEFT SHORT OF BONES, FILLED IN (Dylan, 2026-12-30): node tools/rig/armfill.mjs dylan [in.glb]
// tools/rig/detail.py hangs a limb's skin bones on the skin's own points, ring by ring. Dylan's scan was thinned so far along his bare forearms (triangles up to 84mm long, where Lewis's are 20) that
// there was next to nothing to hang them on: 4 bones on his left forearm and 7 on his right where a full arm has 24, one of them carrying everything from 24 to 76mm past the elbow, half turned with his
// hand already, and points 80mm down the arm that went with the hand. Bent, his elbow stood up in straight-edged spikes and his forearm in a flap.
// This does to his model's file, each arm, from UP above the elbow to END short of the wrist (not a point of the hand's own skin: how he holds everything is worked out from that, assets/squad/*_holds.prep):
//   - THE BONES: one at each of STATIONS along the forearm (the ones he has put level at the nearest, the rest added at the end of the list), following the upper arm, the forearm and the hand by where it is (as
//     js/rig.js limbRigid has it: the bend at the elbow, the roll spread evenly from the elbow to the wrist); the elbow's own ring and the last of the upper arm's put level at theirs
//   - THE TRIANGLES: any edge longer than EDGE cut in half where it lies, both sides of a seam alike: the same surface, the same picture on it, the same shape at rest
//   - THE POINTS there: on the bones either side of where they are along the arm, and by where they are round it. The hand and everything else in the file: as they were
// Then his other files are made again: tools/hands/build.mjs dylan, tools/hands/prep.mjs. (tests/dingersdylan.test.mjs PART=arms.) Not on a file it's been done to
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), who = process.argv[2], file = path.join(ROOT, `assets/squad/${who}_rig.glb`), src = process.argv[3] || file;
const EDGE = 0.016, UP = 0.045, FADE = 0.017, END = 0.02, EASE = 0.035, STATIONS = [-0.011, 0.009, 0.019, 0.033, 0.05, 0.07, 0.09, 0.109, 0.127], JA = 0.04, JB = 0.035, PUSH = 0;      // (metres; PUSH: how much of the rig's own push at the point of the elbow is kept: none, his joint's far enough from it that it stands out by itself)
if (!/^[a-z]+$/.test(who || '') || !fs.existsSync(src)) { console.log('node tools/rig/armfill.mjs <who> [in.glb]'); process.exit(1); }

// ---- the file
const D = fs.readFileSync(src), jl = D.readUInt32LE(12), G = JSON.parse(D.subarray(20, 20 + jl)), BIN = D.subarray(28 + jl), prim = G.meshes[0].primitives[0], skin = G.skins[0];
const TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const read = (i) => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], T = TYPES[a.componentType], n = a.count * WIDE[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); if (v.byteStride && v.byteStride !== WIDE[a.type] * T.BYTES_PER_ELEMENT) throw new Error('interleaved'); return new T(BIN.buffer.slice(BIN.byteOffset + o, BIN.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
const A = Object.fromEntries(Object.entries(prim.attributes).map(([k, i]) => [k, { i, s: WIDE[G.accessors[i].type], a: Array.from(read(i)) }])), I = Array.from(read(prim.indices)), rig = G.nodes.find(n => n.extras && n.extras.rig).extras.rig, IB = Array.from(read(skin.inverseBindMatrices));
if (rig.armfill) { console.log('done already: give it the file as tools/rig/detail.py left it'); process.exit(1); }
const B = rig.bones, ND = rig.drivers, N0 = A.POSITION.a.length / 3, T0 = I.length / 3, K0 = B.length, FIRST = B.map(b => b.head), tpart = [...Buffer.from(rig.tpart, 'base64')], idx = new Map(B.map((b, i) => [b.name, i]));
// ---- little sums
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), mul = (a, k) => a.map(x => x * k), add = (a, b) => a.map((x, i) => x + b[i]), unit = (a) => mul(a, 1 / len(a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), P = A.POSITION.a, at3 = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], key = (v) => at3(v).map(x => Math.round(x * 1e5)).join(',');
const side = (s, p) => [s === 'l' ? p[0] : -p[0], p[1], p[2]];
// (the four bones with the most of a point, as the file keeps them: 255 between them)
const four = (m) => { const top = [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), sum = top.reduce((a, x) => a + x[1], 0), r = top.map(([i, w]) => [i, Math.round(w / sum * 255)]); r[0][1] += 255 - r.reduce((a, x) => a + x[1], 0); while (r.length < 4) r.push([0, 0]); return r.map(x => (x[1] ? x : [0, 0])); };
for (const s of ['l', 'r']) {
  const J = rig.joints, sh = side(s, J.shoulder), el = side(s, J.elbow), wr = side(s, J.wrist), dF = unit(sub(wr, el)), L = len(sub(wr, el)), dU = unit(sub(sh, el)), LU = len(sub(sh, el)), up = [0, 1, 0], sg = s === 'l' ? 1 : -1;
  // (how far down the arm a point is, 0 at the elbow; and its angle round it, from the top to the front)
  const place = (p) => { const q = sub(p, el), f = dot(q, dF), u = dot(q, dU), offF = len(sub(q, mul(dF, Math.max(0, f)))), offU = len(sub(q, mul(dU, Math.max(0, u)))), arm = u > 0 && offU < offF, d = arm ? mul(dU, -1) : dF, r = sub(q, mul(d, dot(q, d))), e1 = unit(sub(up, mul(d, dot(up, d)))), e2 = mul(cross(d, e1), -sg); return { t: arm ? -u : f, th: Math.atan2(dot(r, e2), dot(r, e1)), off: len(r), e1, e2, d }; };
  const armish = (p) => p[0] * sg > Math.abs(sh[0]) + 0.08 && len(sub(p, el)) < LU;
  // ---- the triangles
  const cut = new Map(), region = (v) => { const p = at3(v); if (!armish(p)) return false; const { t, off } = place(p); return off < 0.12 && t > -UP - 0.05 && t < L - END - 0.004; };
  // (a triangle with two corners in one place has no skin to it: left, or its edge would be cut for ever)
  const flat = (t) => new Set([0, 1, 2].map(q => key(I[t * 3 + q]))).size < 3;
  const tris = []; for (let t = 0; t < I.length / 3; t++) if ([0, 1, 2].every(q => region(I[t * 3 + q])) && !flat(t)) tris.push(t);
  // (an edge a triangle outside has too isn't cut: nothing out there changes)
  const edges = new Map(), out = new Set(), inside = new Set(tris), ek = (a, b) => { const x = key(a), y = key(b); return x < y ? x + '|' + y : y + '|' + x; }, put = (t) => { for (let q = 0; q < 3; q++) { const a = I[t * 3 + q], b = I[t * 3 + (q + 1) % 3], k = ek(a, b); let e = edges.get(k); if (!e) edges.set(k, e = { l: len(sub(at3(a), at3(b))), t: new Set() }); e.t.add(t); } }, take = (t) => { for (let q = 0; q < 3; q++) { const k = ek(I[t * 3 + q], I[t * 3 + (q + 1) % 3]), e = edges.get(k); if (e) { e.t.delete(t); if (!e.t.size) edges.delete(k); } } };
  for (let t = 0; t < I.length / 3; t++) if (!inside.has(t) && !flat(t) && [0, 1, 2].some(q => region(I[t * 3 + q]))) for (let q = 0; q < 3; q++) out.add(ek(I[t * 3 + q], I[t * 3 + (q + 1) % 3]));
  // (nor one shorter than an edge that stays, in the same triangle: that would never end: it stays too)
  const held = (t) => { let l = 0; for (let q = 0; q < 3; q++) { const k = ek(I[t * 3 + q], I[t * 3 + (q + 1) % 3]); if (out.has(k)) l = Math.max(l, edges.get(k).l); } return l; };
  tris.forEach(put); const t1 = I.length / 3, n1 = P.length / 3;
  for (let turn = 0; ; turn++) { if (turn > 20000) throw new Error('never done cutting'); let k = null, l = EDGE; for (const [q, e] of edges) if (e.l > l && !out.has(q)) { l = e.l; k = q; } if (!k) break; if ([...edges.get(k).t].some(t => held(t) >= l)) { out.add(k); continue; }
    for (const t of [...edges.get(k).t]) { const q = [0, 1, 2].find(q => ek(I[t * 3 + q], I[t * 3 + (q + 1) % 3]) === k), a = I[t * 3 + q], b = I[t * 3 + (q + 1) % 3], c = I[t * 3 + (q + 2) % 3], ck = a < b ? a + ',' + b : b + ',' + a; let m = cut.get(ck);
      if (m === undefined) { m = P.length / 3; cut.set(ck, m); for (const [n, X] of Object.entries(A)) { if (n === 'JOINTS_0' || n === 'WEIGHTS_0') continue; let v = []; for (let q2 = 0; q2 < X.s; q2++) v.push((X.a[a * X.s + q2] + X.a[b * X.s + q2]) / 2); if (n === 'NORMAL') v = unit(v); X.a.push(...v); }
        // (on what both ends are on, half each, the four with the most)
        const w = new Map(), J4 = A.JOINTS_0.a, W4 = A.WEIGHTS_0.a; for (const e of [a, b]) for (let q2 = 0; q2 < 4; q2++) if (W4[e * 4 + q2]) w.set(J4[e * 4 + q2], (w.get(J4[e * 4 + q2]) || 0) + W4[e * 4 + q2] / 2); const f = four(w); for (const [i, x] of f) { J4.push(i); W4.push(x); } }
      take(t); I[t * 3] = a; I[t * 3 + 1] = m; I[t * 3 + 2] = c; const u = I.length / 3; I.push(m, b, c); tpart.push(tpart[t]); for (const x of [t, u]) if (!flat(x)) put(x); } }
  // ---- the bones: who each follows, by where it is along the arm (the hand's pull comes in over the last 8cm, as on a full arm: over less, a bent wrist stood off the forearm in a step)
  const U = idx.get('upperarm_' + s), F = idx.get('forearm_' + s), FT = idx.get('forearm_twist_' + s), H = idx.get('hand_' + s);
  const follow = (t) => { const u = 1 - smooth((t + JA) / (JA + JB)), h = smooth((t - L + 0.075) / 0.115), f = Math.min(1, Math.max(0, t / L)), m = (1 - u) * (1 - h); return [[U, u], [F, m * f], [FT, m * (1 - f)], [H, h * (1 - u)]].filter(x => x[1] > 0.004).map(([i, w]) => [i, +w.toFixed(4)]).sort((a, b) => b[1] - a[1]); };
  const spot = (t, off = 0, th = 0) => { const d = t < 0 ? mul(dU, -1) : dF, e1 = unit(sub(up, mul(d, dot(up, d)))), e2 = mul(cross(d, e1), -sg); return add(add(el, mul(d, t)), mul(add(mul(e1, Math.cos(th)), mul(e2, Math.sin(th))), off)).map(x => +x.toFixed(5)); };
  const have = B.map((b, i) => i).filter(i => new RegExp(`^forearm_${s}_\\d`).test(B[i].name)).sort((a, b) => place(B[a].head).t - place(B[b].head).t), rows = [], sib = have[0], parentHead = B[idx.get(B[sib].parent)].head;
  const move = (i, h) => { B[i].head = h; IB[i * 16 + 12] = -h[0]; IB[i * 16 + 13] = -h[1]; IB[i * 16 + 14] = -h[2]; const n = G.nodes[skin.joints[i]]; if (n.rotation || n.scale || n.matrix) throw new Error('a turned bone'); n.translation = sub(h, parentHead); };
  const was = have.map(i => `${B[i].name} at ${(place(B[i].head).t * 1000).toFixed(0)}`);
  // (each he has to the station nearest where it was, in order: the wrist's own points, left as they are, still hang a little on them)
  const had = have.map(i => place(B[i].head).t), pick = (n, from) => { if (n === had.length) return [0, []]; let best = [Infinity, null]; for (let q = from; q <= STATIONS.length - (had.length - n); q++) { const [c, l] = pick(n + 1, q + 1), x = c + Math.abs(had[n] - STATIONS[q]); if (x < best[0]) best = [x, [q, ...l]]; } return best; };
  if (had.length > STATIONS.length) throw new Error('more forearm bones than stations'); const [, goes] = pick(0, 0);
  STATIONS.forEach((t, q) => { let i = have[goes.indexOf(q)]; if (i === undefined) { i = B.length; const name = `forearm_${s}_1${q}_01`; B.push({ name, head: [0, 0, 0], parent: B[sib].parent, kind: 'blend', c: [], n: B[sib].n }); idx.set(name, i); const n = G.nodes.length; G.nodes.push({ name, translation: [0, 0, 0] }); skin.joints.push(n); IB.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); const pn = G.nodes.find(x => (x.children || []).includes(skin.joints[sib])); pn.children.push(n); }
    move(i, spot(t)); B[i].kind = 'blend'; delete B[i].p; B[i].c = follow(t); rows.push({ t, b: [{ i, th: 0 }] }); });
  // (the rings on either side, by the angle each is at. Level: a ring's bones at one place along the arm bend as one)
  const ring = (re, t) => { const b = B.map((x, i) => i).filter(i => i < K0 && re.test(B[i].name)).map(i => { const p = place(B[i].head); if (t !== null) { move(i, spot(t, p.off, p.th)); const f = follow(t); if (/^elbow/.test(B[i].name)) { B[i].c = f; B[i].p.gain = +(B[i].p.gain * PUSH).toFixed(5); } } return { i, th: p.th, t: p.t }; }).sort((a, c) => a.th - c.th); rows.push({ t: t === null ? b.reduce((a, x) => a + x.t, 0) / b.length : t, b }); };
  ring(new RegExp(`^elbow_corr_${s}_`), 0); ring(new RegExp(`^upperarm_${s}_09_`), -0.022); ring(new RegExp(`^upperarm_${s}_08_`), null); ring(new RegExp(`^wrist_corr_${s}_`), null); rows.sort((a, b) => a.t - b.t);
  // ---- the points
  const JN = A.JOINTS_0.a, WT = A.WEIGHTS_0.a, seen = new Map(), lo = rows[0].t; let n = 0, stray = 0, far = 0;
  for (let v = 0; v < P.length / 3; v++) { const p = at3(v); if (!armish(p)) continue; const { t, th, off } = place(p); if (off > 0.12 || t < -UP - FADE || t > L - END) continue;
    const k = smooth((t + UP + FADE) / FADE) * smooth((L - END - t) / EASE); if (!(k > 0)) continue; const q0 = key(v), done = seen.get(q0); if (done) { for (let q = 0; q < 4; q++) { JN[v * 4 + q] = done[q][0]; WT[v * 4 + q] = done[q][1]; } continue; }
    const m = new Map(), give = (i, w) => { if (w > 0) m.set(i, (m.get(i) || 0) + w); }; for (let q = 0; q < 4; q++) give(JN[v * 4 + q], (1 - k) * WT[v * 4 + q] / 255);
    if (v < N0) { let bad = 0; for (let q = 0; q < 4; q++) { const b = JN[v * 4 + q], z = b >= ND ? place(FIRST[b]).t : t; if (Math.abs(z - t) > 0.05) bad += WT[v * 4 + q] / 255; } if (bad > 0.3) { stray++; far = Math.max(far, bad); } }
    let g = 0; while (g < rows.length - 2 && t > rows[g + 1].t) g++; const f = Math.min(1, Math.max(0, (t - rows[g].t) / (rows[g + 1].t - rows[g].t)));
    for (const [R, w] of [[rows[g], 1 - f], [rows[g + 1], f]]) { const b = R.b; if (b.length === 1) { give(b[0].i, w * k); continue; } let a = b.length - 1; for (let q = 0; q < b.length; q++) if (b[q].th <= th) a = q; else break; if (th < b[0].th) a = b.length - 1; const c = (a + 1) % b.length, tau = Math.PI * 2, gap = ((b[c].th - b[a].th) % tau + tau) % tau || tau, z = ((th - b[a].th) % tau + tau) % tau / gap; give(b[a].i, w * k * (1 - z)); give(b[c].i, w * k * z); }
    const r = four(m); for (let q = 0; q < 4; q++) { JN[v * 4 + q] = r[q][0]; WT[v * 4 + q] = r[q][1]; } seen.set(q0, r); n++; }
  console.log(`${who} ${s === 'l' ? 'left' : 'right'}: forearm bones ${was.length} -> ${STATIONS.length} (were ${was.map((w, i) => w + ' (now ' + (STATIONS[goes[i]] * 1000).toFixed(0) + ')').join(', ')}); triangles ${t1 - 0} -> ${I.length / 3} (+${I.length / 3 - t1}), points +${P.length / 3 - n1}; ${n} places of skin put on the bones by them (${stray} of his own had over 30% on one more than 50mm away)`);
}
rig.armfill = 1; rig.tpart = Buffer.from(tpart).toString('base64');
// ---- the file again: its pictures as they are
const chunks = [], views = G.bufferViews.map((v) => BIN.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)), set = (i, T, arr) => { const a = G.accessors[i], n = arr.length / WIDE[a.type]; a.count = n; if (a.byteOffset) delete a.byteOffset; views[a.bufferView] = Buffer.from(T.from(arr).buffer); };
if (P.length / 3 > 65535) throw new Error('too many points');
for (const X of Object.values(A)) set(X.i, TYPES[G.accessors[X.i].componentType], X.a); set(prim.indices, TYPES[G.accessors[prim.indices].componentType], I); set(skin.inverseBindMatrices, Float32Array, IB);
{ const a = G.accessors[A.POSITION.i], lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], Math.fround(P[i])); hi[i % 3] = Math.max(hi[i % 3], Math.fround(P[i])); } a.min = lo; a.max = hi; }
let o = 0; views.forEach((b, i) => { G.bufferViews[i].byteOffset = o; G.bufferViews[i].byteLength = b.length; chunks.push(b, Buffer.alloc((4 - b.length % 4) % 4)); o += b.length + (4 - b.length % 4) % 4; }); G.buffers[0].byteLength = o;
let js = Buffer.from(JSON.stringify(G)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const h = Buffer.alloc(20), bh = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + o, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); bh.writeUInt32LE(o, 0); bh.write('BIN\0', 4);
const outB = Buffer.concat([h, js, bh, ...chunks]); fs.writeFileSync(file, outB);
console.log(`${who}_rig.glb: ${(D.length / 1024).toFixed(0)} KB -> ${(outB.length / 1024).toFixed(0)} KB; points ${N0} -> ${P.length / 3}, triangles ${T0} -> ${I.length / 3}, bones ${K0} -> ${B.length}`);
