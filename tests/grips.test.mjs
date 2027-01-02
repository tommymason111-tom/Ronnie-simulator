// HOLDING THINGS (js/grips.js, js/handrig.js, docs/characters/grips.md): every item in every rigged character's hand,
// held out in front and (food and drink) at the mouth, measured against the item's own close-up mesh triangle by
// triangle (not the samples the fit used):
//   - nothing inside it: no point of the hand's skin more than a few millimetres inside the item;
//   - nothing floating: each finger the hold closes on it, the thumb and (when it bears the item) the palm touch it
//     (their closest skin within a few millimetres of its surface) or, past its end or round a thin thing, are shut
//     against the palm or as far as a finger shuts (a fist: never left out in the air), at least two fingers on it
//     (one, for a pinch: the thumb and a fingertip), and the palm faces it;
//   - every food and every prop has its own hold, and a fit takes a moment, not a frame-drop.
// The things held in the left hand in the game (Dylan's tambourine, Lewis's pint, a punter's phone) in the left hand too.
// Then the squad's pints in the pub (the owner's complaint, 2.31.229: palm down, fingers out flat beside the glass),
// measured on the body's own skin by its bones' names (not the fit's workings, so it fails on a body without them): the
// palm facing the glass and on it, every digit on it, none of the hand inside it. On an upright phone (390x844).
// SHOTS=dir: close-ups of every item in Ronnie's hand (two angles each, 390x844) and a contact sheet of them all (GRIP_SHOT=who: someone else's).
// GRIP_WHO=ronnie,ethan / GRIP_ITEMS=pint,mug: some of them. GRIP_V=1: every hold's numbers. GRIP_PUB=0: skip the pub.
// GRIP_FIT=1: every hold fitted here, none taken off the files (js/grips.js foodHolds, holdsFile).
// GRIP_WALK=0: skip the walks with two things held (two pints; a phone, food, a tool).
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';

const SHOTS = process.env.SHOTS || '';
const SQUAD_SRC = fs.readFileSync(path.join(ROOT, 'js/squad.js'), 'utf8');
const RIGGED = [...SQUAD_SRC.matchAll(/^\s{2}(\w+): \{/gm)].map(m => m[1]).filter(w => new RegExp(`assets/squad/${w}_rig\\.glb`).test(SQUAD_SRC))
  .concat(fs.readFileSync(path.join(ROOT, 'js/tommy.js'), 'utf8').includes('assets/squad/tommy_rig.glb') ? ['tommy'] : []);
const MAX_IN = 3, MAX_GAP = 3, TUCKED = 6, SHUT = 270, FACES = 0, SD_MAX = 220000;      // (millimetres: inside the item; skin to surface for a touch; a digit's end to the palm, shut. SHUT: degrees, a finger's three joints' bends in a fist (290 as far as they go). FACES: the palm's own face on it facing it, not away (in a fist round a thin thing, the palm's skin on it is where it folds at the fingers' roots, turned with them, so no nearer square on than that). SD_MAX: a fit's surface distances)

// (in the page) an item's mesh, for measuring: the exact distance from a point to its nearest triangle, signed (- inside)
// by a flood fill of a 3mm grid from outside (a cup's open top is outside; a wall's thickness is inside), the nearest
// triangle's facing deciding only right at the surface. Cached by key, in the item's own space.
export function surfaceTools() {
  const T = RS.THREE, cache = new Map(), tr = new T.Triangle(), cp = new T.Vector3(), nn = new T.Vector3();
  const build = (obj) => {
    obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), m = new T.Matrix4(), v = new T.Vector3(), A = [];
    const walk = (o) => { if (o.isLOD) { if (o.levels[0]) walk(o.levels[0].object); return; }
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) { m.multiplyMatrices(inv, o.matrixWorld);
        const g = o.geometry, p = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.count;
        for (let f = 0; f + 2 < n; f += 3) for (let c = 0; c < 3; c++) { v.fromBufferAttribute(p, ix ? ix[f + c] : f + c).applyMatrix4(m); A.push(v.x, v.y, v.z); } }
      for (const c of o.children) walk(c); };
    walk(obj);
    const TR = Float64Array.from(A), NT = TR.length / 9, ta = new T.Vector3(), tb = new T.Vector3(), tc = new T.Vector3();
    const at = (t) => { const o = t * 9; ta.set(TR[o], TR[o + 1], TR[o + 2]); tb.set(TR[o + 3], TR[o + 4], TR[o + 5]); tc.set(TR[o + 6], TR[o + 7], TR[o + 8]); return tr.set(ta, tb, tc); };
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < TR.length; i++) { lo[i % 3] = Math.min(lo[i % 3], TR[i]); hi[i % 3] = Math.max(hi[i % 3], TR[i]); }
    // (the triangles, hashed in 1cm cells)
    const HC = 0.01, H = new Map(), hk = (i, j, k) => (i * 73856093) ^ (j * 19349663) ^ (k * 83492791);
    for (let t = 0; t < NT; t++) { let a0 = Infinity, a1 = Infinity, a2 = Infinity, b0 = -Infinity, b1 = -Infinity, b2 = -Infinity; for (let c = 0; c < 3; c++) { const x = TR[t * 9 + c * 3], y = TR[t * 9 + c * 3 + 1], z = TR[t * 9 + c * 3 + 2]; a0 = Math.min(a0, x); a1 = Math.min(a1, y); a2 = Math.min(a2, z); b0 = Math.max(b0, x); b1 = Math.max(b1, y); b2 = Math.max(b2, z); }
      for (let i = Math.floor(a0 / HC); i <= Math.floor(b0 / HC); i++) for (let j = Math.floor(a1 / HC); j <= Math.floor(b1 / HC); j++) for (let k = Math.floor(a2 / HC); k <= Math.floor(b2 / HC); k++) { const q = hk(i, j, k); let L = H.get(q); if (!L) H.set(q, L = []); L.push(t); } }
    // (the grid: walls where the triangles are, then everything reachable from outside without crossing one)
    let C = 0.003; const ext = [0, 1, 2].map(i => hi[i] - lo[i] + 4 * C); while (ext[0] * ext[1] * ext[2] / (C * C * C) > 6e6) C *= 1.25;
    const o0 = lo.map(x => x - 2 * C), N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i] + 4 * C) / C) + 1), G = new Uint8Array(N[0] * N[1] * N[2]);
    const vid = (x, y, z) => { const i = Math.floor((x - o0[0]) / C), j = Math.floor((y - o0[1]) / C), k = Math.floor((z - o0[2]) / C); return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : (i * N[1] + j) * N[2] + k; };
    for (let t = 0; t < NT; t++) { const o = t * 9, e = Math.max(Math.hypot(TR[o + 3] - TR[o], TR[o + 4] - TR[o + 1], TR[o + 5] - TR[o + 2]), Math.hypot(TR[o + 6] - TR[o], TR[o + 7] - TR[o + 1], TR[o + 8] - TR[o + 2]), Math.hypot(TR[o + 6] - TR[o + 3], TR[o + 7] - TR[o + 4], TR[o + 8] - TR[o + 5])), n = Math.max(1, Math.ceil(e / (C / 3)));
      for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, w = j / n, s = 1 - u - w; const q = vid(TR[o] * s + TR[o + 3] * u + TR[o + 6] * w, TR[o + 1] * s + TR[o + 4] * u + TR[o + 7] * w, TR[o + 2] * s + TR[o + 5] * u + TR[o + 8] * w); if (q >= 0) G[q] = 2; } }
    { const st = []; const push = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2]) return; const q = (i * N[1] + j) * N[2] + k; if (G[q]) return; G[q] = 1; st.push(i, j, k); };
      push(0, 0, 0); while (st.length) { const k = st.pop(), j = st.pop(), i = st.pop(); push(i + 1, j, k); push(i - 1, j, k); push(i, j + 1, k); push(i, j - 1, k); push(i, j, k + 1); push(i, j, k - 1); } }
    const stamp = new Int32Array(NT); let qn = 0;
    const cp2 = new T.Vector3(), facing = (t, p) => { if (t < 0) return -2; at(t).closestPointToPoint(p, cp2); tr.getNormal(nn); return (p.x - cp2.x) * nn.x + (p.y - cp2.y) * nn.y + (p.z - cp2.z) * nn.z; };
    const near = (p, R) => {      // (the nearest triangle within R cells: [squared distance, triangle])
      const i0 = Math.floor(p.x / HC), j0 = Math.floor(p.y / HC), k0 = Math.floor(p.z / HC); let best = Infinity, bt = -1; qn++;
      for (let r = 0; r <= R; r++) {
        for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) !== r) continue; const L = H.get(hk(i0 + a, j0 + b, k0 + c)); if (!L) continue;
          for (const t of L) { if (stamp[t] === qn) continue; stamp[t] = qn; at(t).closestPointToPoint(p, cp); const d = cp.distanceToSquared(p);
            // (two faces in the same place, one each way, are a sheet drawn from both sides: no inside to it, so the one the point's in front of)
            if (d < best - 1e-14 || (d <= best + 1e-14 && facing(t, p) > facing(bt, p))) { best = d; bt = t; } } }
        if (best <= (r * HC) * (r * HC)) break; }
      return [best, bt]; };
    return {
      n: NT, C, o0,
      gv(p) { const q = vid(p.x, p.y, p.z); return q < 0 ? 1 : G[q]; },      // (the grid's say at a point: 0 inside, 1 outside, 2 a wall)
      sd(p) {      // (signed distance, metres; +Infinity when further than a few centimetres)
        const [d2, t] = near(p, 3); const q = vid(p.x, p.y, p.z), g = q < 0 ? 1 : G[q];
        if (t < 0) return g === 0 ? -0.05 : Infinity;
        const d = Math.sqrt(d2); at(t).closestPointToPoint(p, cp); tr.getNormal(nn); const s = d > 1e-9 ? ((p.x - cp.x) * nn.x + (p.y - cp.y) * nn.y + (p.z - cp.z) * nn.z) / d : 0;
        // (within a few millimetres: the nearest triangle's facing (a crease between two parts, too narrow for the grid, is
        // outside) unless the grid's outside reaches the point; further off, the grid)
        if (d < 0.004 && Math.abs(s) > 0.3) return s > 0 || g === 1 ? d : -d;      // (behind a face where the outside reaches: a thin sheet's far side)
        if (g === 1) return d; if (g === 0) return -d;
        if (Math.abs(s) > 0.3) return s > 0 ? d : -d;
        // (right off an edge: the cells around it say which side)
        let ins = 0, out = 0; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const r = vid(p.x + a * C, p.y + b * C, p.z + c * C), gg = r < 0 ? 1 : G[r]; if (gg === 0) ins++; else if (gg === 1) out++; }
        return ins > out ? -d : d; },
      closest(p) { const [, t] = near(p, 4); if (t < 0) return null; at(t).closestPointToPoint(p, cp); return cp.clone(); } };
  };
  // (for a thing where it is now: points in, distances and points out, in the world)
  // (the last few kept (several MB each): sixty of them held a page past 1.4GB, and the test machine's out-of-memory killer took it)
  return (obj, key) => { let S = cache.get(key); if (!S) S = build(obj); cache.delete(key); cache.set(key, S); if (cache.size > 8) cache.delete(cache.keys().next().value); obj.updateMatrixWorld(true);
    const M = obj.matrixWorld, inv = M.clone().invert(), k = M.getMaxScaleOnAxis(), l = new T.Vector3();
    return { n: S.n, C: S.C, o0: S.o0, gv: (p) => S.gv(l.copy(p).applyMatrix4(inv)), sd: (p) => S.sd(l.copy(p).applyMatrix4(inv)) * k, closest: (p) => { const c = S.closest(l.copy(p).applyMatrix4(inv)); return c ? c.applyMatrix4(M) : null; } }; };
}


// the props held in the game (not foods): how each is made, and the name its hold's fitted under there
const PROPS = { phone: 'squad', rod: 'squad', jug: 'squad', bottle2l: 'attack', bowl: 'attack', mic: 'attack', tamb: 'attack',
  phoneb: 'punter', note: 'punter', spatula: 'bbq', plate: 'bbq', bomb: 'snd' };
const KEYS = { phoneb: 'phoneb#punter', plate: 'plate#burger' };
const LEFT = ['pint', 'tamb', 'phoneb', 'note', 'mug'];      // (held in the left hand in the game, or a drink either way)

export default async function () {
  const C = checker('grips');
  // ---- every food and every prop has a hold of its own (and every hold is for something)
  const grips = fs.readFileSync(path.join(ROOT, 'js/grips.js'), 'utf8'), config = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8');
  const foods = [...config.slice(config.indexOf('export const FOODS')).split('\n};')[0].matchAll(/^\s{2}(\w+):\s*\{/gm)].map(m => m[1]);
  const holds = [...grips.slice(grips.indexOf('export const GRIPS')).split('\n};')[0].matchAll(/^\s{2}(\w+): H\(/gm)].map(m => m[1]);
  const EATS = (grips.match(/export const EATEN = \{(.*)\};/) || ['', ''])[1].split('}, ').join(', ').match(/\b\w+(?=: (?:\{|UNDER|ABOUT))/g) || []; C.ok(EATS.length > 8, `only ${EATS.length} foods held their own way to be eaten (js/grips.js EATEN)`);
  const missing = foods.concat(Object.keys(PROPS)).filter(t => !holds.includes(t)), spare = holds.filter(t => !foods.includes(t) && !PROPS[t]);
  C.ok(foods.length > 50 && !missing.length, `no hold for ${missing.join(', ') || 'the foods (none found in js/config.js)'} (js/grips.js GRIPS)`);
  C.ok(!spare.length, `holds for nothing in the game: ${spare.join(', ')} (add them to PROPS here)`);
  const WHO = process.env.GRIP_WHO ? process.env.GRIP_WHO.split(',') : RIGGED, ITEMS = process.env.GRIP_ITEMS ? process.env.GRIP_ITEMS.split(',') : foods.concat(Object.keys(PROPS), EATS.map(t => t + '~'));
  const LEFTS = LEFT.filter(t => ITEMS.includes(t));
  C.ok(RIGGED.length >= 10, `only ${RIGGED.length} rigged characters found`);

  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    if (process.env.GRIP_FIT) await p.addInitScript(() => { try { sessionStorage.setItem('rs_holdfile', '0'); } catch (e) {} });
    if (process.env.GRIP_FORE) await p.addInitScript((v) => { try { sessionStorage.setItem('rs_foreroll', v); } catch (e) {} }, process.env.GRIP_FORE);
    if (process.env.GRIP_THUMBMAX) await p.addInitScript((v) => { try { sessionStorage.setItem('rs_thumbmax', v); } catch (e) {} }, process.env.GRIP_THUMBMAX);
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(`window.__sd = (${surfaceTools.toString()})()`);
    let worst = { pen: 0 }, fails = 0, n = 0, nf = 0, slow = 0, msT = 0, wGap = { gap: 0 };
    const sheet = [];
    for (const who of WHO) {
      const r = await p.evaluate(async ([who, ITEMS, LEFTS, PROPS, KEYS, shots, walkOn]) => {
        RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_rig', '1');
        const T = RS.THREE, P = RS.player, G = await import('./js/grips.js'), F = await import('./js/foods.js'), SQ = await import('./js/squad.js');
        const PL = await import('./js/punterlife.js'), BB = await import('./js/bbqmode.js'), IT = await import('./js/weapons/items.js');
        const make = (type) => { const k = PROPS[type];
          return k === 'squad' ? SQ.makeProp(type, 1) : k === 'attack' ? SQ.attackProp(type) : k === 'snd' ? IT.itemMesh(type) : k === 'punter' ? PL.handProp(type === 'phoneb' ? 'phone' : 'note')
            : type === 'spatula' ? BB.spatula() : type === 'plate' ? BB.healthyBurger() : new F.Item(type).obj; };
        { const L = Object.keys(G.GRIPS).filter(t => !PROPS[t] && !['spatula', 'plate'].includes(t)).map(t => { try { return new F.Item(t); } catch (e) { return {}; } }); for (let i = 0; i < 600 && L.some(it => it.waiting); i++) await new Promise(r => setTimeout(r, 20)); }      // (their models in first: a thing isn't drawn, nor held (js/mpsync.js), till its is)
        const at = P.head.clone().add(new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize().multiplyScalar(3)); at.y = 0;
        const av = RS.net.makeAvatar({ id: 'gt_' + who, name: who, char: who });
        const pose = { t: 'p', c: who, h: [at.x, 1.62, at.z], q: [0, 0, 0, 1], l: [at.x, 1, at.z], rh: [at.x - 0.3, 0.9, at.z], s: 1, st: 0, flat: 1 };
        const eatPose = { ...pose, rh: [at.x, 1.52, at.z] };      // (the hand up at the mouth: the eat clip, the hand taken to the lips)
        for (let i = 0; i < 200 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.rig && av.c.rag.clips); i++) { await new Promise(r => setTimeout(r, 100)); RS.sim(1 / 30); av.update(1 / 30, pose); }
        const rag = av.c && av.c.rag;
        if (!rag || !rag.digits || !rag.digits.lArmR || !rag.digits.lArmL) { try { av.dispose && av.dispose(); } catch (e) {} return { err: 'no fingers worked out for ' + who + "'s hands (rag.digits)" }; }
        for (let i = 0; i < 300 && !G.foodHolds(who); i++) await new Promise(r => setTimeout(r, 10));      // (as they'd be held in play: off the file where there's one, tests/foodholds.test.mjs)
        const mesh = rag.mesh, base = rag.qlod ? rag.qlod.base : mesh.geometry;
        // (one hand's measures: its skin's points, each one's part (0 the hand, 1-5 a digit) and bone, from its fitted model)
        const handOf = (side) => { const D = rag.digits[side], H = D.h.skin, M = D.h.model;
          const part = new Int8Array(M.n), seg = new Int8Array(M.n); for (let q = 0; q < M.n; q++) { let bp = 0, bw = 0; for (let c = 0; c < 4; c++) if (M.pw[q * 4 + c] > bw) { bw = M.pw[q * 4 + c]; bp = M.pi[q * 4 + c]; } part[q] = bp ? Math.floor((bp - 1) / 3) + 1 : 0; seg[q] = bp ? (bp - 1) % 3 : -1; }
          // (a digit shut against the hand instead (tucked, as round a thin thing): its end bone's closest to the palm's skin, or for the thumb to the
          // first finger's too: to its points and to the triangles between them (a coarse palm's points are a centimetre apart: a fingertip on it
          // between them is further than that from all of them))
          const qOf = new Map(); Array.from(H).forEach((v, q) => qOf.set(v, q));
          const ix = base.index ? base.index.array : null, tris = [[], []];      // (the palm's triangles; the palm's and the first finger's)
          if (ix) for (let t = 0; t + 2 < ix.length; t += 3) { const q3 = [qOf.get(ix[t]), qOf.get(ix[t + 1]), qOf.get(ix[t + 2])]; if (q3.some(q => q === undefined)) continue;
            if (q3.every(q => part[q] === 0)) tris[0].push(q3); if (q3.every(q => part[q] === 0 || part[q] === 2)) tris[1].push(q3); }
          const tri = new T.Triangle(), cpt = new T.Vector3();
          const tuckOf = (pts) => [1, 2, 3, 4, 5].map(dg => { let m = Infinity; for (let a = 0; a < M.n; a++) { if (part[a] !== dg || seg[a] !== 2) continue; for (let b2 = 0; b2 < M.n; b2++) { if (!(part[b2] === 0 || (dg === 1 && part[b2] === 2))) continue; const dd = pts[a].distanceToSquared(pts[b2]); if (dd < m) m = dd; }
            for (const q3 of tris[dg === 1 ? 1 : 0]) { tri.set(pts[q3[0]], pts[q3[1]], pts[q3[2]]); const dd = tri.closestPointToPoint(pts[a], cpt).distanceToSquared(pts[a]); if (dd < m) m = dd; } } return +(Math.sqrt(m) * 1000).toFixed(1); });
          const skinW = () => { const g0 = mesh.geometry; mesh.geometry = base; RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); const v = new T.Vector3(), out = Array.from(H, (i) => mesh.localToWorld(mesh.getVertexPosition(i, v)).clone()); mesh.geometry = g0; return out; };
          // (the palm's own face: the hand's skin whose bind facing is the palm's way, not its back or sides)
          const nA = base.attributes.normal, front = new Uint8Array(M.n); if (nA) Array.from(H).forEach((v, q) => { if (part[q] === 0) front[q] = nA.getX(v) * D.palm.x + nA.getY(v) * D.palm.y + nA.getZ(v) * D.palm.z > 0.3 ? 1 : 0; });
          return { D, part, seg, front, tuckOf, skinW, hb: rag.bones[rag.handBone[side]], c0: rag.rig.centre[rag.handBone[side]] }; };
        const out = [], shotsOut = [];
        const hidden = []; if (shots) RS.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine || o.isInstancedMesh) && o !== mesh && o.visible) { hidden.push(o); o.visible = false; } });
        const shoot = (name, ctr, dirs) => { const cam = new T.PerspectiveCamera(32, 390 / 844, 0.01, 10);
          for (const [k, dir] of dirs) { const dv = new T.Vector3(...dir).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), rag.yaw || 0);
            cam.position.copy(ctr).addScaledVector(dv, 0.5); cam.lookAt(ctr); cam.updateMatrixWorld(); RS.renderer.setSize(390, 844, false); RS.renderer.setClearColor(0x2a3440, 1); RS.renderer.render(RS.scene, cam);
            shotsOut.push([name + '_' + k, RS.renderer.domElement.toDataURL('image/png')]); } };
        const stopClip = () => { const cl = rag.clips; if (cl && cl.cur) { cl.acts[cl.cur].stop(); cl.cur = null; cl.curW = 0; } };
        for (const [side, list] of [['lArmR', ITEMS], ['lArmL', LEFTS]]) {
          const hd = handOf(side), L = side === 'lArmL', sx = L ? -1 : 1;
          for (const typ of list) { const type = typ.replace('~', '');      // (~: as it's held to be eaten, js/grips.js EATEN)
            const spec = G.gripOf(type); if (!spec) { out.push({ type, side, err: 'no hold' }); continue; }
            const obj = make(type); RS.scene.add(obj); obj.scale.setScalar(1); obj.traverse(o => { o.visible = true; });
            const opts = KEYS[type] ? { key: KEYS[type] } : {}; if (typ !== type) opts.level = true;
            const res = { type: typ, side, spec: { site: spec.site, bears: spec.site === 'palm' && !spec.off, need: G.gripNeeds(spec), eats: !!(spec.drink || spec.bite) } };
            for (const ph of ['hold', 'eat']) {
              // hold: the forearm out in front; eat: the eat clip lifting it to the mouth (right hand), measured at the top
              if (ph === 'hold') for (let i = 0; i < 40; i++) { rag.aim(L ? 'uArmL' : 'uArmR', -0.15 * sx, -1, 0.3); rag.aim(side, -0.05 * sx, 0.1, 1); G.holdItem(rag, side, obj, type, opts); rag.animate(1 / 30); rag.sync(); }
              else { if (!res.spec.eats || L) break; stopClip(); let top = 0;
                for (let i = 0; i < 90; i++) { G.holdItem(rag, side, obj, type, opts); av.update(1 / 30, eatPose); top = rag.clips.reach(); if (top > 0.97 || (i > 20 && !rag.clips.busy())) break; }
                if (top < 0.9) { res[ph] = { err: 'never got it to the mouth (' + top.toFixed(2) + ')' }; continue; } }
              const h = rag.holds && rag.holds[side], bk = h && h.bake; if (!bk || !bk.q) { res[ph] = { err: bk ? 'only the simple hold' : 'no fit' }; continue; }
              RS.scene.updateMatrixWorld(true);
              const S = window.__sd(obj, KEYS[type] || type), pts = hd.skinW(), d = pts.map(q => S.sd(q));
              // inside: the deepest; touching: each part's closest
              let pen = 0, penAt = -1; d.forEach((x, q) => { if (x < 0 && Math.min(0.05, -x) > pen) { pen = Math.min(0.05, -x); penAt = hd.part[q] * 10 + hd.seg[q] + 1; } });
              const gap = [Infinity, Infinity, Infinity, Infinity, Infinity, Infinity]; d.forEach((x, q) => { gap[hd.part[q]] = Math.min(gap[hd.part[q]], Math.abs(x)); });
              // (hands made again: the ball of the thumb bears a thing with the palm (js/grips.js fit.bear: its skin's the thumb's first bone's there, and it stands proud of the palm's hollow as a real one does))
              if (hd.D.half) d.forEach((x, q) => { if (hd.part[q] === 1 && hd.seg[q] === 0) gap[0] = Math.min(gap[0], Math.abs(x)); });
              // the palm: the middle of it (the hand bone's move of its bind), which way it faces and where the thing is from it
              const hq = new T.Quaternion(); hd.hb.getWorldQuaternion(hq); const D = hd.D, c0 = hd.c0, hb = hd.hb;
              const nW = D.palm.clone().applyQuaternion(hq), pc = D.wrist.clone().addScaledVector(D.along, 0.36 * D.HL);
              pc.applyMatrix4(new T.Matrix4().compose(hb.position, hb.quaternion, new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(-c0.x, -c0.y, -c0.z))).applyMatrix4(rag.group.matrixWorld);
              // (which way it faces the thing: where the palm's own face touches it (or is nearest it), the way from the
              // thing's surface to that skin against the palm's facing, the squarest of them: 1 square on, 0 the palm
              // edge-on to it, -1 facing away. Not from the palm's middle: a thin thing held at the roots of the fingers (a
              // carrot, a rod) is off to one side of that)
              let qs = []; d.forEach((x, q) => { if (hd.front[q] && x > 0.0005 && x <= 0.003) qs.push(q); });      // (3mm: MAX_GAP)
              if (!qs.length) { let qm = -1, dm = Infinity; d.forEach((x, q) => { if (hd.front[q] && x > 0.0005 && x < dm) { dm = x; qm = q; } }); if (qm >= 0) qs = [qm]; }
              let faces = -1; for (const q of qs) { const cl = S.closest(pts[q]); if (cl) faces = Math.max(faces, -pts[q].clone().sub(cl).normalize().dot(nW)); }
              const hpq = rag.handPose && rag.handPose[side] && rag.handPose[side].q, wristDeg = hpq ? +(2 * Math.acos(Math.min(1, Math.abs(hpq.w))) * 180 / Math.PI).toFixed(0) : 0;
              const bend = [1, 2, 3, 4].map(dg => { let a = 0; for (let k = 0; k < 3; k++) { const i = (dg * 3 + k) * 4; a += 2 * Math.acos(Math.min(1, Math.abs(bk.q[i + 3]))); } return Math.round(a * 180 / Math.PI); });
              res[ph] = { bend, wristDeg, pen: +(pen * 1000).toFixed(1), penAt: penAt < 0 ? '' : ['palm', 'thumb', 'index', 'middle', 'ring', 'little'][Math.floor(penAt / 10)] + (penAt % 10 ? ['', '1', '2', '3'][penAt % 10] : ''), gap: gap.map(x => (isFinite(x) ? +(x * 1000).toFixed(1) : 999)), tuck: hd.tuckOf(pts), faces: +faces.toFixed(2), ms: +(bk.ms || 0).toFixed(1), sds: bk.sds || 0 };
              if (shots && !L && (ph === 'hold' || type === 'pint')) shoot(type + (ph === 'eat' ? '_eat' : ''), pc.clone().lerp(new T.Vector3().setFromMatrixPosition(obj.matrixWorld), 0.4), ph === 'eat' ? [['a', [1, 0.15, 0.1]]] : [['a', [-0.7, 0.3, 1]], ['b', [0.9, 0.45, 0.35]]]);
            }
            G.releaseItem(rag, side); stopClip(); for (let i = 0; i < 10; i++) { rag.animate(1 / 30); rag.sync(); }
            RS.scene.remove(obj); out.push(res);
          }
        }
        for (const o of hidden) o.visible = true;
        // ---- walking with a pint in each hand (the owner's iPhone, 2.31.238: a squad member walking in Lewis's garden with
        // a pint, his forearm and hand off his body, the skin by his wrist in pieces round the glass): the hand never
        // comes off the arm. Every other frame of a walk and a run, arms swinging, each glass kept upright by its wrist
        // (and the forearm rolled with it): the wrist where the forearm's bone puts it and where the hand's does, the elbow
        // where the upper arm's and the forearm's do; the skin round the wrist never pulled apart (no triangle there over
        // 2.5 times its size); the glass where its hold puts it on the hand, that frame
        // (and since 2.31.282 the same walk with the other things carried about: a phone and a pint, a burger and Punter's
        // phone, the barbecue's spatula and a note: food, a phone, a tool, each in the hand it's held in in the game)
        const walks = [];
        if (walkOn) for (const pair of [['pint', 'pint'], ['phone', 'pint'], ['burger', 'phoneb'], ['spatula', 'note']]) {
          const fw = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), yaw = Math.atan2(-fw.x, -fw.z), q = new T.Quaternion().setFromEuler(new T.Euler(0, yaw - Math.PI, 0, 'YXZ'));
          const pints = ['lArmR', 'lArmL'].map((side, i) => { const o = make(pair[i]); RS.scene.add(o); o.scale.setScalar(1); o.traverse(x => { x.visible = true; }); return [side, o, pair[i]]; });
          const cen = rag.rig ? rag.rig.centre : rag.list.map(pt => pt.def.center), ONE = new T.Vector3(1, 1, 1), _m = new T.Matrix4(), _m2 = new T.Matrix4();
          const moveOf = (i, out) => out.compose(rag.bones[i].position, rag.bones[i].quaternion, ONE).multiply(_m2.makeTranslation(-cen[i].x, -cen[i].y, -cen[i].z)).premultiply(rag.group.matrixWorld);
          // (each side: its bones, its wrist (where the hand turns: js/ragdoll.js, rig.js handAxes) and elbow (bind), and the skin round the wrist: the triangles within 4cm of it
          // up the forearm and 2cm into the hand, and each one's edges as made)
          const B = base.attributes.position, ix = base.index.array, vv = new T.Vector3();
          const arms = pints.map(([side, o, type]) => { const D = rag.digits[side], fore = rag.list.indexOf(rag.parts[side]), up = rag.list.indexOf(rag.parts[side === 'lArmR' ? 'uArmR' : 'uArmL']);
            const wrist = (rag.handAxes && rag.handAxes[side] ? rag.handAxes[side].wrist : D.wrist).clone(), elbow = rag.parts[side].def.a.clone(), along = wrist.clone().sub(elbow).normalize(), near = new Set();
            for (let i = 0; i < B.count; i++) { vv.fromBufferAttribute(B, i).sub(wrist); const t = vv.dot(along); if (t < -0.04 || t > 0.02) continue; if (vv.addScaledVector(along, -t).length() < 0.07) near.add(i); }
            const tris = []; for (let f = 0; f < ix.length; f += 3) if (near.has(ix[f]) && near.has(ix[f + 1]) && near.has(ix[f + 2])) tris.push(f);
            const rest = new Map(); for (const i of near) rest.set(i, new T.Vector3().fromBufferAttribute(B, i));
            return { side, o, type, D, fore, up, hand: rag.handBone[side], wrist, elbow, near: [...near], tris, rest }; });
          const walk = { what: pair.join(' + '), frames: 0, joint: 0, jointAt: '', torn: 0, tornAt: '', worst: 0, slip: 0, tris: arms.map(a => a.tris.length) };
          const at0 = P.head.clone().addScaledVector(fw, 3); at0.y = 0; const pos = at0.clone(); let t = 0;
          for (const [v, secs] of [[0, 0.5], [1.4, 2.5], [3.5, 1.5]]) for (let f = 0; f < secs * 60; f++) {
            const dt = 1 / 60; t += dt; pos.addScaledVector(fw, -v * dt); RS.sim(dt, dt);
            for (const a of arms) G.holdItem(rag, a.side, a.o, a.type, KEYS[a.type] ? { key: KEYS[a.type] } : a.type === 'burger' ? { level: true } : undefined);      // (food as the others in a room are seen with it, js/mpsync.js)
            const hh = pos.clone(); hh.y = 1.62;
            av.update(dt, { t: 'p', c: who, h: hh.toArray(), q: q.toArray(), l: hh.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: hh.clone().add(new T.Vector3(0.2, -0.55, 0.1)).toArray(), s: 1, st: v > 2 ? 1 : 0, flat: 1 });
            if (f % 2 || (v === 0 && f < 20)) continue;
            rag.group.updateWorldMatrix(true, false); walk.frames++;
            const g0 = mesh.geometry; mesh.geometry = base; RS.scene.updateMatrixWorld(true); mesh.skeleton.update();
            for (const a of arms) {
              const h = rag.holds && rag.holds[a.side], bk = h && h.bake;
              const gw = (i, p) => p.clone().applyMatrix4(moveOf(i, _m)), jw = gw(a.fore, a.wrist).distanceTo(gw(a.hand, a.wrist)), je = gw(a.up, a.elbow).distanceTo(gw(a.fore, a.elbow));
              const jm = Math.max(jw, je); if (jm > walk.joint) { walk.joint = jm; walk.jointAt = `${a.side} ${jw >= je ? 'wrist' : 'elbow'} at ${v}m/s`; }
              // the skin there as drawn: each triangle's longest stretch over the middle one's (the body's own size)
              const now = new Map(); for (const i of a.near) now.set(i, mesh.getVertexPosition(i, new T.Vector3()));
              const rs = [], ed = (x, y) => now.get(x).distanceTo(now.get(y)) / Math.max(1e-5, a.rest.get(x).distanceTo(a.rest.get(y)));
              for (const f3 of a.tris) rs.push(Math.max(ed(ix[f3], ix[f3 + 1]), ed(ix[f3 + 1], ix[f3 + 2]), ed(ix[f3 + 2], ix[f3])));
              const med = rs.slice().sort((x, y) => x - y)[rs.length >> 1] || 1; let nT = 0, wr = 0; for (const r0 of rs) { const r1 = r0 / med; if (r1 > 2.5) nT++; wr = Math.max(wr, r1); }
              if (wr > walk.worst) walk.worst = wr; if (nT > walk.torn) { walk.torn = nT; walk.tornAt = `${a.side} at ${v}m/s`; }
              // the glass: where it is against where the hand's bone and its hold put it
              if (bk && bk.T) { const want = new T.Vector3().setFromMatrixPosition(moveOf(a.hand, new T.Matrix4()).multiply(bk.T)), got = new T.Vector3().setFromMatrixPosition(a.o.matrixWorld); walk.slip = Math.max(walk.slip, want.distanceTo(got)); }
              else walk.slip = Math.max(walk.slip, 1);
            }
            mesh.geometry = g0;
          }
          for (const a of arms) { G.releaseItem(rag, a.side); RS.scene.remove(a.o); }
          walk.joint = +(walk.joint * 1000).toFixed(1); walk.slip = +(walk.slip * 1000).toFixed(1); walk.worst = +walk.worst.toFixed(2); walks.push(walk);
        }
        // ---- a hold taken before the hand can be fitted (a body still loading, its hands not worked out yet) isn't held: the
        // caller puts the thing at the hand itself till it is. It used to say held with nothing to put it in the hand: a
        // pint left floating where it was last put, a metre from the hand of someone walking into the pub
        let early;
        { const o = new F.Item('pint').obj; RS.scene.add(o); const dg = rag.digits, ax = rag.handAxes; rag.digits = null; rag.handAxes = null;
          const was = !!G.holdItem(rag, 'lArmR', o, 'pint'), held0 = !!G.holding(rag, 'lArmR'); rag.digits = dg; rag.handAxes = ax;
          const now = !!G.holdItem(rag, 'lArmR', o, 'pint') && !!G.holding(rag, 'lArmR'); G.releaseItem(rag, 'lArmR'); RS.scene.remove(o); early = { was, held0, now }; }
        try { av.dispose && av.dispose(); } catch (e) {}
        return { out, shots: shotsOut, walks, early };
      }, [who, ITEMS, LEFTS, PROPS, KEYS, SHOTS && who === (process.env.GRIP_SHOT || 'ronnie'), process.env.GRIP_WALK !== '0']);
      if (r.err) { C.ok(false, r.err); continue; }
      C.ok(r.early && !r.early.was && !r.early.held0 && r.early.now, `${who}: a hold taken before the hand could be fitted said it was held, with nothing to put it in the hand (or never held once it could be): ${JSON.stringify(r.early)}`);
      for (const w of r.walks || []) {
        console.log(`  ${who} walking with ${w.what}: ${w.frames} frames, joints apart ${w.joint}mm (${w.jointAt || '-'}), wrist skin torn ${w.torn} of ${w.tris.join('/')} (worst ${w.worst}x ${w.tornAt}), held off its hold ${w.slip}mm`);
        C.ok(w.frames > 50 && w.tris.every(n => n > 20), `${who}: walking with ${w.what} wasn't measured (${w.frames} frames, wrist triangles ${w.tris.join('/')})`);
        C.ok(w.joint <= 5, `${who}: walking with ${w.what}, the hand came off the arm: ${w.joint}mm at the ${w.jointAt}`);
        C.ok(!w.torn, `${who}: walking with ${w.what}, the skin round the wrist tore: ${w.torn} triangles over 2.5x (${w.tornAt}, worst ${w.worst}x)`);
        C.ok(w.slip <= 2, `${who}: walking with ${w.what}, what's held came ${w.slip}mm off its place in the hand`); }
      for (const [k, d] of r.shots) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `grip_${k}.png`), Buffer.from(d.split(',')[1], 'base64')); if (!k.includes('_eat')) sheet.push(k); }
      const bad = []; let wp = 0, mt = 0, nm = 0, mf = 0;
      for (const o of r.out) {
        const nm0 = o.type + (o.side === 'lArmL' ? ' (left hand)' : '');
        if (o.err) { bad.push(`${nm0}: ${o.err}`); continue; }
        for (const ph of ['hold', 'eat']) { const m = o[ph]; if (ph === 'eat' && (!o.spec.eats || o.side === 'lArmL')) continue; if (!m || m.err) { bad.push(`${nm0} (${ph}): ${m ? m.err : 'not measured'}`); continue; }
          n++; nm++; wp = Math.max(wp, m.pen); if (ph === 'hold') { nf++; msT += m.ms; mt += m.ms; mf++; if (m.sds > SD_MAX) slow++; }      // (a fit's time once: the eat reuses it)
          if (process.env.GRIP_V) console.log(`    ${who} ${nm0} ${ph}: in ${m.pen}mm ${m.penAt} | gaps ${m.gap.join(' ')} | tuck ${m.tuck.map(x => +x.toFixed(1)).join(' ')} | bend ${m.bend.join(' ')} | faces ${m.faces} | wrist ${m.wristDeg} | ${m.ms}ms, ${m.sds} distances`);
          if (m.pen > worst.pen) worst = { pen: m.pen, who, type: nm0, ph };
          // (what the hold puts on it (js/grips.js gripNeeds): the digits that wrap, pinch, hook or press on it; the palm when it bears it)
          const need = o.spec.need;
          // (one off it: past its end or round a thin thing, shut against the palm or as far as a finger shuts; but never
          // a fist beside the thing: two fingers on it at least)
          const shut = (i) => m.tuck[i] <= TUCKED || (i > 0 && m.bend[i - 1] >= SHUT);
          const off = need.map((x, i) => (x && m.gap[i + 1] > MAX_GAP && !shut(i) ? ['thumb', 'index', 'middle', 'ring', 'little'][i] + ' ' + m.gap[i + 1] + 'mm' : null)).filter(Boolean);
          const nF = need.slice(1).filter(Boolean).length, onF = need.slice(1).filter((x, i) => x && m.gap[i + 2] <= MAX_GAP).length;
          if (onF < Math.min(o.spec.site === 'pinch' ? 1 : 2, nF)) off.push(`only ${onF} of its ${nF} fingers on it`);
          if (o.spec.bears && m.gap[0] > MAX_GAP) off.push('palm ' + m.gap[0] + 'mm');      // (not a precision sphere's (an orange in the fingertips): its palm's held off it (js/grips.js spec.off))
          need.forEach((x, i) => { if (x && m.gap[i + 1] < 999 && !shut(i) && m.gap[i + 1] > wGap.gap) wGap = { gap: m.gap[i + 1], who, type: nm0, ph, d: i }; });
          const facing = o.spec.site === 'palm' && m.faces < FACES;
          if (m.pen > MAX_IN || off.length || facing) { fails++; bad.push(`${nm0} (${ph}): ${m.pen > MAX_IN ? m.pen + 'mm inside it (' + m.penAt + '); ' : ''}${off.length ? 'off it: ' + off.join(', ') + '; ' : ''}${facing ? 'the palm faces it ' + m.faces : ''}`); }
        }
      }
      console.log(`  ${who}: ${nm} holds, deepest ${wp}mm, fit ${(mt / Math.max(1, mf)).toFixed(0)}ms${bad.length ? `, ${bad.length} wrong: ${bad.slice(0, 4).join(' | ')}` : ''}`);
      for (const x of bad) C.ok(false, `${who}: ${x}`);
    }
    console.log(`  ${n} holds: deepest ${worst.pen ? `${worst.pen}mm (${worst.who} ${worst.type} ${worst.ph})` : 'none inside'}, widest touch gap ${wGap.gap}mm (${wGap.who} ${wGap.type}), ${fails} wrong, fit ${(msT / Math.max(1, nf)).toFixed(0)}ms, ${slow} over ${SD_MAX / 1000}k distances`);
    // (a fit's worked out on the spot the first time a body takes a thing: a moment, not a dropped frame. Counted in the
    // surface distances it measures (its time's nearly all in them), not milliseconds: the same on a busy test machine
    // (four cores at a load of 40 took 2-10 times as long over the same work) as on a quiet one)
    C.ok(slow <= Math.max(2, Math.ceil(nf * 0.03)), `${slow} of ${nf} holds worked out as they're asked for, and measured over ${SD_MAX / 1000}k distances (about 150ms on a laptop's core)`);
    // ---- a contact sheet of every hold (SHOTS)
    if (SHOTS && sheet.length) {
      const imgs = sheet.map(k => 'data:image/png;base64,' + fs.readFileSync(path.join(SHOTS, `grip_${k}.png`)).toString('base64'));
      const png = await p.evaluate(async (imgs) => { const W = 130, Hh = 200, cols = 14, c = document.createElement('canvas'); c.width = W * cols; c.height = Hh * Math.ceil(imgs.length / cols); const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < imgs.length; i++) { const im = new Image(); im.src = imgs[i]; await im.decode(); g.drawImage(im, 0, 122, 390, 600, (i % cols) * W, Math.floor(i / cols) * Hh, W, Hh); }
        return c.toDataURL('image/png'); }, imgs);
      fs.writeFileSync(path.join(SHOTS, 'grip_sheet.png'), Buffer.from(png.split(',')[1], 'base64'));
    }
    await p.close();
    if (process.env.GRIP_PUB !== '0') {
      // ---- the squad's pints in the pub: the palm facing the glass and on it, every digit on it, none of the hand in it.
      // Measured on the body's own skin. First the way they were held before (sessionStorage rs_grips = '0': the glass
      // put at the hand, as 2.31.229 did: palm down, fingers out flat beside it), which this has to catch, then as now
      const pub = async (old) => {
        const p2 = await newPage(b, { width: 390, height: 844, mobile: true });
        p2.on('pageerror', e => errs.push(e.message));
        if (old) await p2.addInitScript(() => { try { sessionStorage.setItem('rs_grips', '0'); } catch (e) {} });
        await startGame(p2, { place: 'pub', mode: 'everyone' });
        await p2.evaluate(`window.__sd = (${surfaceTools.toString()})()`);
        const sq = await p2.evaluate(async (old) => {
          // (two seconds in, and as now, till everyone's pint is in their hand: a body still loading its hands has it put
          // at the hand the old way meanwhile, which isn't what this measures)
          const G = await import('./js/grips.js'), pinted = (c) => c.prop && c.prop.visible && c.rag && c.def.look && c.def.look.prop === 'pint';
          RS.renderer.setAnimationLoop(null); for (let i = 0; i < 60 || (!old && i < 450 && RS.cast.some(c => pinted(c) && !G.holding(c.rag, 'lArmR') && !G.holding(c.rag, 'lArmL'))); i++) RS.sim(1 / 30);
          const T = RS.THREE, out = [];
          for (const c of RS.cast.filter(c => c.prop && c.prop.visible && c.rag && c.rag.mesh && c.rag.mesh.skeleton && c.def.look && !['phone', 'rod', 'jug'].includes(c.def.look.prop))) {
            const rag = c.rag, pp = new T.Vector3().setFromMatrixPosition(c.prop.matrixWorld);
            // (the hand nearer the glass; its skin's points, each one's part (0 the hand, 1-5 a digit) from its scan's model, js/handrig.js)
            const side = rag.grip('lArmL', new T.Vector3()).distanceTo(pp) < rag.grip('lArmR', new T.Vector3()).distanceTo(pp) ? 'lArmL' : 'lArmR', D = rag.digits && rag.digits[side];
            if (!D) { out.push({ id: c.id, err: 'no fingers worked out' }); continue; }
            const mesh = rag.mesh, g = rag.qlod ? rag.qlod.base : mesh.geometry, M = D.h.model, part = new Int8Array(M.n);
            for (let q = 0; q < M.n; q++) { let bp = 0, bw = 0; for (let k = 0; k < 4; k++) if (M.pw[q * 4 + k] > bw) { bw = M.pw[q * 4 + k]; bp = M.pi[q * 4 + k]; } part[q] = bp ? Math.floor((bp - 1) / 3) + 1 : 0; }
            const g0 = mesh.geometry; mesh.geometry = g; RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); const v = new T.Vector3(); const pts = Array.from(D.h.skin, i => mesh.localToWorld(mesh.getVertexPosition(i, v)).clone()); mesh.geometry = g0;
            const S = window.__sd(c.prop, 'sq_' + c.id), gap = [1, 1, 1, 1, 1, 1]; let pen = 0;
            pts.forEach((q, k) => { const d = S.sd(q); if (d < 0) pen = Math.max(pen, Math.min(0.05, -d)); gap[part[k]] = Math.min(gap[part[k]], Math.abs(d)); });
            // (the palm: its middle and facing, from the scan's hand moved by the hand's bone, as the holds test measures it)
            const hbi = rag.handBone[side], hb = rag.bones[hbi], c0 = rag.rig.centre[hbi], hq = new T.Quaternion(); hb.getWorldQuaternion(hq);
            const nW = D.palm.clone().applyQuaternion(hq), pc = D.wrist.clone().addScaledVector(D.along, 0.36 * D.HL);
            pc.applyMatrix4(new T.Matrix4().compose(hb.position, hb.quaternion, new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(-c0.x, -c0.y, -c0.z))).applyMatrix4(rag.group.matrixWorld);
            const cl = S.closest(pc), faces = cl ? cl.clone().sub(pc).normalize().dot(nW) : -1;
            out.push({ id: c.id, side, pen: +(pen * 1000).toFixed(1), gap: gap.map(x => +(x * 1000).toFixed(1)), faces: +faces.toFixed(2) });
          }
          return out; }, old);
        await p2.close();
        const wrong = (s) => s.err ? [s.err] : [s.err, s.pen > MAX_IN && `${s.pen}mm inside it`, s.gap[0] > MAX_GAP && `palm ${s.gap[0]}mm off`, s.faces < 0.5 && `the palm faces ${s.faces}`,
          ...s.gap.slice(1).map((x, i) => x > MAX_GAP && `${['thumb', 'index', 'middle', 'ring', 'little'][i]} ${x}mm off`)].filter(Boolean);
        console.log(`  the squad's pints (${old ? 'the old way' : 'now'}):`, sq.map(s => s.err ? `${s.id}: ${s.err}` : `${s.id} ${s.pen}mm in, palm ${s.gap[0]}mm off (faces ${s.faces}), digits ${s.gap.slice(1).join('/')}mm`).join('; '));
        return sq.map(s => ({ id: s.id, wrong: wrong(s) }));
      };
      const before = await pub(true), now = await pub(false);
      C.ok(before.length >= 2 && before.every(s => s.wrong.length), `the pub check doesn't catch the old flat hands: ${before.filter(s => !s.wrong.length).map(s => s.id).join(', ')}`);
      C.ok(now.length >= 2, `the squad aren't holding their pints (${now.length})`);
      for (const s of now) C.ok(!s.wrong.length, `${s.id}'s pint: ${s.wrong.join(', ')}`);
    }
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
