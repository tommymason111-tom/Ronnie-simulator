// A FOOD'S FAR SHAPE IS FINISHED OFF IN SMALL TURNS (2026-12-25). geo.js sealSolid (solid from every side) was its last step, in one go: 21 to 60 ms
// in the middle of a game, two for every food (a mid-range phone, simulated). It's worked out a slice at a time now, so:
//   1. the same shape comes out, byte for byte, as the old one did (WAS below: as it was, all in one go): every food's far shapes, its close-up
//      opened out, and both with a hole knocked in them and turned inside out, a back put on pairs or not
//   2. all the far shapes made again, a frame's worth at a time as the game does: no turn's long. Six times over and each food's best kept, so what's
//      left is the work, not the browser sweeping up or a busy machine
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const MAX = 8;      // ms, the processor slowed 4x (a mid-range phone)
const WAS = `(THREE, solidPieces) => function (geo, keepPairs = false) {
  const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, nor = g.attributes.normal;
  const { pieces } = solidPieces(g), flip = [], twin = [];
  for (const c of pieces.values()) { if (c.open) twin.push(...c.tris); else if (c.v < -0.2 * c.va) flip.push(...c.tris); else if (keepPairs && c.v < 0.05 * c.va) for (const t of c.tris) twin.push(t); }
  if (keepPairs && twin.length) { const kp = (i) => Math.round(pos.getX(i) * 1e5) + ':' + Math.round(pos.getY(i) * 1e5) + ':' + Math.round(pos.getZ(i) * 1e5);
    const tk = (a, b, c) => (a < b && a < c) ? a + '|' + b + '|' + c : (b < c) ? b + '|' + c + '|' + a : c + '|' + a + '|' + b, keys = new Set();
    for (let t = 0; t < pos.count / 3; t++) keys.add(tk(kp(t * 3), kp(t * 3 + 1), kp(t * 3 + 2)));
    const keep = twin.filter(t => !keys.has(tk(kp(t * 3), kp(t * 3 + 2), kp(t * 3 + 1)))); twin.length = 0; for (const t of keep) twin.push(t); }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), X = new THREE.Vector3(), O = new THREE.Vector3();
  if (!flip.length && !twin.length) return g;
  const names = Object.keys(g.attributes), swap = (attr, i, j) => { for (let k = 0; k < attr.itemSize; k++) { const a = attr.array[i * attr.itemSize + k]; attr.array[i * attr.itemSize + k] = attr.array[j * attr.itemSize + k]; attr.array[j * attr.itemSize + k] = a; } };
  const faceN = (t) => { A.fromBufferAttribute(pos, t * 3); B.fromBufferAttribute(pos, t * 3 + 1); C.fromBufferAttribute(pos, t * 3 + 2); return X.subVectors(C, B).cross(O.subVectors(A, B)); };
  const agree = (list) => { let s = 0; if (nor) for (const t of list) { const f = faceN(t); for (let k = 0; k < 3; k++) s += f.x * nor.getX(t * 3 + k) + f.y * nor.getY(t * 3 + k) + f.z * nor.getZ(t * 3 + k); } return s; };
  for (const t of flip) for (const n of names) swap(g.attributes[n], t * 3, t * 3 + 2);
  if (nor && agree(flip) < 0) for (const t of flip) for (let k = 0; k < 3; k++) { const i = t * 3 + k; nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i)); }
  if (twin.length) {
    if (nor && agree(twin) < 0) for (const t of twin) for (let k = 0; k < 3; k++) { const i = t * 3 + k; nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i)); }
    const n0 = pos.count, out = new THREE.BufferGeometry();
    for (const n of names) { const a = g.attributes[n], s = a.itemSize, arr = new a.array.constructor((n0 + twin.length * 3) * s); arr.set(a.array);
      twin.forEach((t, j) => { for (let k = 0; k < 3; k++) { const src = (t * 3 + (2 - k)) * s, dst = (n0 + j * 3 + k) * s; for (let q = 0; q < s; q++) arr[dst + q] = n === 'normal' ? -a.array[src + q] : a.array[src + q]; } });
      out.setAttribute(n, new THREE.BufferAttribute(arr, s, a.normalized)); }
    out.computeBoundingSphere(); out.computeBoundingBox(); return out;
  }
  for (const n of names) g.attributes[n].needsUpdate = true;
  g.computeBoundingSphere(); return g;
}`;
export default async function () {
  const C = checker('farseal'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async (WAS) => {
      RS.renderer.setAnimationLoop(null); const { FOODS } = await import('/js/config.js'), F = await import('/js/foods.js'), G = await import('/js/geo.js'), T = RS.THREE, was = eval(WAS)(T, G.solidPieces); window.__foods = [];
      const out = { foods: 0, tried: 0, twinned: 0, turned: 0, wrong: [], steps: 0 };
      const same = (a, b) => { const A = Object.keys(a.attributes), B = Object.keys(b.attributes); if (A.join() !== B.join()) return 'lists ' + A + ' / ' + B;
        for (const n of A) { const x = a.attributes[n], y = b.attributes[n]; if (x.array.constructor !== y.array.constructor || x.itemSize !== y.itemSize || x.normalized !== y.normalized || x.array.length !== y.array.length) return n + "'s kind";
          const u = new Uint8Array(x.array.buffer, x.array.byteOffset, x.array.byteLength), v = new Uint8Array(y.array.buffer, y.array.byteOffset, y.array.byteLength); for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return n + ' from byte ' + i; }
        const s = (g) => JSON.stringify([g.boundingSphere && [...g.boundingSphere.center.toArray(), g.boundingSphere.radius], g.boundingBox && [g.boundingBox.min, g.boundingBox.max]]); return s(a) === s(b) ? '' : 'bounds ' + s(a) + ' / ' + s(b); };
      const open = (g, how) => { const o = g.index ? g.toNonIndexed() : g.clone(); o.boundingBox = o.boundingSphere = null; for (const n of Object.keys(o.attributes)) { const a = o.attributes[n]; if (a.isInterleavedBufferAttribute) return null; let arr = a.array.slice(); const s3 = a.itemSize * 3;
          if (how === 'hole') arr = arr.slice(s3 * 7); if (how === 'out') for (let t = 0; t < arr.length; t += s3) for (let q = 0; q < a.itemSize; q++) { const x = arr[t + q]; arr[t + q] = arr[t + 2 * a.itemSize + q]; arr[t + 2 * a.itemSize + q] = x; }
          o.setAttribute(n, new T.BufferAttribute(arr, a.itemSize, a.normalized)); } return o; };
      for (const type of Object.keys(FOODS)) { if (FOODS[type].drink || FOODS[type].prop) continue; const it = RS.items.spawn(type, new T.Vector3(0, -50, 0)); F.flushCuts();
        const lod = it.obj.children.find(c => c.isLOD), g0 = lod && lod.levels[0].object.geometry, g1 = lod && lod.levels[lod.levels.length - 1].object.geometry; if (!g0 || !g1 || !g1.userData.fromClose) { RS.items.remove(it); continue; } window.__foods.push(type); out.foods++; const far = g1;
        for (const g of [g0, far, far.userData.distant].filter(Boolean)) for (const how of ['', 'hole', 'out']) for (const pairs of [false, true]) { const a = open(g, how), b = open(g, how); if (!a) continue; const n = a.attributes.position.count; let y;
          const x = was(a, pairs); if (G.sealSolidSteps) { const s = G.sealSolidSteps(b, pairs, () => true); let q = s.next(); while (!q.done) { out.steps++; q = s.next(); } y = q.value; } else y = G.sealSolid(b, pairs);
          out.tried++; if (x !== a) out.twinned++; if (how === 'out') out.turned++; const w = same(x, y); if (w) out.wrong.push(`${type} ${n / 3} triangles ${how} ${pairs}: ${w}`); }
        RS.items.remove(it); }
      return out; }, WAS);
    console.log(`  farseal: ${r.foods} foods, ${r.tried} shapes sealed both ways (${r.twinned} given backs), ${r.wrong.length} different`);
    C.ok(r.foods >= 20, `only ${r.foods} foods with a far shape`); C.ok(r.twinned > 40, `only ${r.twinned} given a back`); C.ok(!r.wrong.length, `not the shape it was: ${r.wrong.slice(0, 3).join('; ')}`);
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const s = await p.evaluate(async () => { const F = await import('/js/foods.js'), T = RS.THREE, best = {}, wait = () => new Promise(r => setTimeout(r, 0)); let made = 0;
      for (const type of window.__foods.slice(0, 20)) { const runs = []; const it = RS.items.spawn(type, new T.Vector3(0, -50, 0)); F.flushCuts(); RS.items.remove(it);
        for (let k = 0; k < 6; k++) { F.refar(type); RS.items.pool[type] = []; const m0 = F.biteStats.farMade, i2 = RS.items.spawn(type, new T.Vector3(0, -50, 0)), l = [];
          for (let n = 0; n < 4000; n++) { const t = performance.now(), more = F.pumpCuts(2.5); l.push(performance.now() - t); if (!more) break; if (!(n & 15)) await wait(); }
          made += F.biteStats.farMade - m0; RS.items.remove(i2); l.sort((a, b) => b - a); runs.push(l); }
        best[type] = Math.min(...runs.map(l => l[0])); }
      return { made, best }; });
    const L = Object.entries(s.best).sort((a, b) => b[1] - a[1]); console.log(`  farseal (4x slower phone): ${s.made} far shapes made again; the longest turn ${L.slice(0, 5).map(([t, ms]) => `${t} ${ms.toFixed(1)}`).join(', ')}ms`);
    C.ok(s.made >= 200, `only ${s.made} far shapes made again`); C.ok(L[0][1] < MAX, `a far shape held the game up ${L[0][1].toFixed(1)}ms in one go (${L[0][0]}; at most ${MAX})`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
