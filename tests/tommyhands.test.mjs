// TOMMY'S HANDS MADE AGAIN (tools/hands/gen2.js, js/hands2.js, js/rig.js rebindDigits; sessionStorage rs_tommyhands =
// '1'; docs/characters/hands.md): on a phone, with the switch on, both of his hands are measured on the skin itself
// (every point skinned here, in the hand's own frame), at rest and all the way through each pose's motion:
//  - they're the new hands, on the live Tommy and on the layered one, and with the switch off nothing has changed
//  - the skin is whole: no open edge anywhere past the wrist, and points that share a place (the wrist's cut, the seams
//    of the skin's picture) stay together in every pose (the old right hand was torn across its palm and knuckles)
//  - every joint has its own bones and they're used: the 15 joints' bones and the 15 half-turn bones between them each
//    carry skin (the old hands never drove the half-turn bones)
//  - the joints are where a hand's are: each finger's knuckle a real way back inside the palm from the web (the old
//    ones were AT the web), its three bones each shorter than the last, the thumb's base by the wrist on the thumb's
//    edge (the old one was in the middle of the palm), and the two hands the same lengths (the old right hand's fingers
//    were a quarter shorter)
//  - one finger bent leaves the others and the palm where they were
//  - nothing is stretched into a sheet, no finger loses its volume bent, the knuckles stay covered in a fist
//  - no finger goes through another, nor through the palm, at any point of a pose's motion
//  - asked for more than a hand can do (three times a fist, bent back), every joint stops at its limit
// HANDS=old measures the old hands with the same ruler (it fails: that's the point). DBG=1 prints the numbers.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const OLD = process.env.HANDS === 'old', DBG = process.env.DBG === '1';
const POSES = [
  ['fist', { thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1 }], ['point', { thumb: 0.75, index: 0, middle: 0.82, ring: 0.85, pinky: 0.88 }],
  ['finger', { thumb: 1, index: 1, middle: 0, ring: 1, pinky: 1 }], ['thumbsup', { thumb: 0, index: 1, middle: 1, ring: 1, pinky: 1 }],
  ['thumb', { thumb: 1, index: 0, middle: 0, ring: 0, pinky: 0 }], ['index', { thumb: 0, index: 1, middle: 0, ring: 0, pinky: 0 }],
  ['middle', { thumb: 0, index: 0, middle: 1, ring: 0, pinky: 0 }], ['ring', { thumb: 0, index: 0, middle: 0, ring: 1, pinky: 0 }],
  ['pinky', { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 1 }], ['grip', { thumb: 0.6, index: 0.7, middle: 0.72, ring: 0.75, pinky: 0.78 }],
];

// (in the page: the avatar's two hands measured. Returns numbers only)
async function measure({ POSES, char }) {
  RS.renderer.setAnimationLoop(null);
  const T = RS.THREE, A = await import('./js/anatomy.js'), R = await import('./js/rig.js'), P = RS.player, f = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), at = P.head.clone().addScaledVector(f, 3);
  const yaw = Math.atan2(-f.x, -f.z), q0 = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)), fy = RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0;
  const pup = RS.net.makeAvatar({ id: 'h2t', name: '', char }); pup.noTag = true;
  const pose = () => ({ t: 'p', c: char, h: [at.x, fy + 1.62, at.z], q: [q0.x, q0.y, q0.z, q0.w], l: [at.x, fy + 1, at.z], rh: [at.x, fy + 1.05, at.z], s: 1, st: 0, flat: 1 });
  const step = (n) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); pup.update(1 / 30, pose()); } };
  for (let i = 0; i < 1200 && !(pup.c.rag && pup.c.rag.mesh && pup.c.rag.digits && pup.c.rag.modelLoaded !== false && pup.c.rag.mesh.geometry.attributes.skinIndex); i++) { step(1); await new Promise(res => setTimeout(res, 20)); }
  step(20);
  const rag = pup.c.rag, mesh = rag.mesh, geo = mesh.geometry, PA = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, IX = geo.index.array, names = mesh.skeleton.bones.map(b => b.name);
  const out = { hands2: !!(geo.userData && geo.userData.hands2), layers: !!rag.layers, verts: PA.count, hand: {} };
  const DN = ['thumb', 'index', 'middle', 'ring', 'little'], bindI = mesh.bindMatrixInverse, bind = mesh.bindMatrix, M = new T.Matrix4(), v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
  const setPose = (sh, w) => { for (let i = 0; i < 3; i++) { for (const side of ['lArmL', 'lArmR']) A.poseHand(rag, side, sh, w); step(1); } RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); };
  const OPEN = { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 };
  // (each hand's own points: every point one of its bones holds; whose it is: a digit's, or the palm's)
  const H = {}, used = new Uint8Array(PA.count); for (let t = 0; t < IX.length; t++) used[IX[t]] = 1;      // (only points the skin's triangles use: the scan's old hand points are still in the list, unused)
  for (const S of ['L', 'R']) { const D = rag.digits['lArm' + S], h = D.h, F = h.frame, s = S.toLowerCase(), HL = F.HL;
    const U = v3(F.along), V = v3(F.across), W = v3(F.palm), W0 = v3(F.wrist), toC = (p) => { const x = p.clone().sub(W0); return [x.dot(U) / HL, x.dot(V) / HL, x.dot(W) / HL]; };
    const role = DN.flatMap(d => [0, 1, 2].map(k => h.roles[d + k])), half = DN.flatMap(d => [1, 2, 3].map(k => names.indexOf(`${d}_j${k}_${s}`))), dig = new Map();
    role.forEach((b, i) => dig.set(b, Math.floor(i / 3))); half.forEach((b, i) => { if (b >= 0) dig.set(b, Math.floor(i / 3)); });
    const vs = [], own = [], share = [], thumbW = [], rest = [], cR = [], carry = new Map();
    for (let v = 0; v < PA.count; v++) { if (!used[v]) continue; const acc = [0, 0, 0, 0, 0]; let hw = 0, any = false;
      for (let c = 0; c < 4; c++) { const w = SW.getComponent(v, c); if (!(w > 0)) continue; const b = SI.getComponent(v, c); if (dig.has(b)) { acc[dig.get(b)] += w; any = true; if (w > 0.2) carry.set(b, (carry.get(b) || 0) + 1); } else if (b === h.hand) hw += w; }
      const p = new T.Vector3().fromBufferAttribute(PA, v), c3 = toC(p.clone().applyMatrix4(bind)); if (!any && !(c3[0] > -0.05 && c3[0] < 1.25 && Math.abs(c3[1]) < 0.75 && Math.abs(c3[2]) < 0.5)) continue;
      let o = -1, m = 0.5; acc.forEach((a, d) => { if (a > m) { m = a; o = d; } }); vs.push(v); own.push(o); share.push(o < 0 ? 0 : acc[o]); thumbW.push(acc[0]); rest.push(p.clone().applyMatrix4(bind)); cR.push(c3); }
    const at = new Map(vs.map((v, i) => [v, i])), tris = []; for (let t = 0; t < IX.length; t += 3) { const a = at.get(IX[t]), b = at.get(IX[t + 1]), c = at.get(IX[t + 2]); if (a != null && b != null && c != null) tris.push([a, b, c]); }
    H[S] = { D, h, F, HL, U, V, W, W0, toC, role, half, vs, own, share, thumbW, rest, cR, tris, carry };
  }
  // (a hand's points as they're posed now, in the hand's own bind space)
  const skinned = (X) => { const BM = mesh.skeleton.boneMatrices, Hi = new T.Matrix4().fromArray(BM, X.h.hand * 16).invert(), rel = new Map(), p = new T.Vector3(), a = new T.Vector3();
    const mOf = (b) => { let m = rel.get(b); if (!m) { m = new T.Matrix4().fromArray(BM, b * 16).premultiply(Hi); rel.set(b, m); } return m; };
    return X.vs.map((v, i) => { const o = new T.Vector3(); for (let c = 0; c < 4; c++) { const w = SW.getComponent(v, c); if (w > 0) o.addScaledVector(a.copy(X.rest[i]).applyMatrix4(mOf(SI.getComponent(v, c))), w); } return o; }); };
  const jointAt = (X, pt, bone) => { const BM = mesh.skeleton.boneMatrices, Hi = new T.Matrix4().fromArray(BM, X.h.hand * 16).invert(); return v3(pt).applyMatrix4(bind).applyMatrix4(M.fromArray(BM, bone * 16)).applyMatrix4(Hi); };
  // (a digit's bones as posed: knuckle, middle joint, end joint, tip)
  const chain = (X, d) => { const h = X.h, dn = DN[d], j = d ? h.fingers[dn] : h.thumb, a = d ? [j.mcp, j.pip, j.dip, j.tip] : [j.cmc, j.mcp, j.ip, j.tip];
    return [v3(a[0]).applyMatrix4(bind), jointAt(X, a[1], h.roles[dn + 0]), jointAt(X, a[2], h.roles[dn + 1]), jointAt(X, a[3], h.roles[dn + 2])]; };
  const segD = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-12, ab.lengthSq()))); return [p.distanceTo(a.clone().addScaledVector(ab, t)), t]; };
  const chainD = (p, C, from = 0) => { let bd = Infinity, bs = 0, bt = 0; for (let s2 = from; s2 < 3; s2++) { const [d, t] = segD(p, C[s2], C[s2 + 1]); if (d < bd) { bd = d; bs = s2; bt = t; } } return [bd, bs, bt]; };
  const pct = (a, q) => { if (!a.length) return 0; const s2 = a.slice().sort((x, y) => x - y); return s2[Math.min(s2.length - 1, Math.floor(q * s2.length))]; };
  // ---- at rest (the open hand)
  setPose(OPEN, 1); setPose(OPEN, 1);
  for (const S of ['L', 'R']) { const X = H[S], h = X.h, o = out.hand[S] = { n: X.vs.length, tris: X.tris.length, hands2: !!h.hands2, half: !!X.D.half, lim: !!X.D.lim };
    X.p0 = skinned(X); X.c0 = DN.map((_, d) => chain(X, d));
    // (the bones that carry skin: the joints' own and the half-turn ones between)
    o.roleUsed = X.role.filter(b => (X.carry.get(b) || 0) >= 8).length; o.halfUsed = X.half.filter(b => b >= 0 && (X.carry.get(b) || 0) >= 8).length;
    // (open edges past the wrist, the skin's points joined where they share a place; and the pairs that share one)
    const key = (i) => Math.round(X.rest[i].x * 2e4) + ',' + Math.round(X.rest[i].y * 2e4) + ',' + Math.round(X.rest[i].z * 2e4), grp = new Map(); X.vs.forEach((_, i) => { const k = key(i); (grp.get(k) || grp.set(k, []).get(k)).push(i); });
    const wid = X.vs.map((_, i) => grp.get(key(i))[0]), ed = new Map(); for (const t of X.tris) for (let e = 0; e < 3; e++) { const a = wid[t[e]], b = wid[t[(e + 1) % 3]]; if (a === b) continue; const k = a < b ? a + ':' + b : b + ':' + a; ed.set(k, (ed.get(k) || 0) + 1); }
    let open = 0; for (const [k, n] of ed) if (n === 1) { const [a, b] = k.split(':').map(Number); if (X.cR[a][0] > 0.12 && X.cR[b][0] > 0.12) open++; } o.openEdges = open;
    X.twins = [...grp.values()].filter(g => g.length > 1); o.twins = X.twins.length;
    // (the joints: where they are in the hand's frame, hand lengths)
    const fr = (p) => X.toC(v3(p).applyMatrix4(bind)).map(x => +x.toFixed(3)); o.cmc = fr(h.thumb.cmc); o.fingers = {};
    for (const fn of DN.slice(1)) { const fj = h.fingers[fn], m = v3(fj.mcp), pp = v3(fj.pip), dd = v3(fj.dip), tt = v3(fj.tip);
      o.fingers[fn] = { seg: [m.distanceTo(pp), pp.distanceTo(dd), dd.distanceTo(tt)].map(x => +(x / X.HL).toFixed(3)), mcpU: fr(fj.mcp)[0], webU: fj.web ? fr(fj.web)[0] : null, len: +(m.distanceTo(pp) + pp.distanceTo(dd) + dd.distanceTo(tt)).toFixed(4) }; }
    // (each digit's thickness at rest: its own points' middle distance from its bones, per bone)
    X.rad = DN.map((_, d) => { const C = X.c0[d], by = [[], [], []]; X.p0.forEach((p, i) => { if (X.own[i] !== d || X.share[i] < 0.9) return; const [dist, sg] = chainD(p, C); by[sg].push(dist); }); return by.map(a => pct(a, 0.5)); });
    o.rad = X.rad.map(r => r.map(x => +(x * 1000).toFixed(1)));
    // (the palm's own face at rest: how high it stands over the hand's middle plane, by place)
    X.palmMap = new Map(); X.p0.forEach((p, i) => { if (X.own[i] >= 0) return; const c = X.toC(p); if (c[2] < 0.02 || c[0] < 0.05 || c[0] > 0.56) return; const k = Math.round(c[0] / 0.03) + ',' + Math.round(c[1] / 0.03); if (!(X.palmMap.get(k) >= c[2])) X.palmMap.set(k, c[2]); });
    X.vol0 = DN.map((_, d) => vol(X, X.p0, d, X.c0[d][0])); X.elen0 = X.tris.map(t => [X.p0[t[0]].distanceTo(X.p0[t[1]]), X.p0[t[1]].distanceTo(X.p0[t[2]]), X.p0[t[2]].distanceTo(X.p0[t[0]])]);
  }
  function vol(X, p, d, ref) { let v = 0; const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (const t of X.tris) { if (X.own[t[0]] !== d || X.own[t[1]] !== d || X.own[t[2]] !== d) continue; a.copy(p[t[0]]).sub(ref); b.copy(p[t[1]]).sub(ref); c.copy(p[t[2]]).sub(ref); v += a.dot(b.cross(c)) / 6; } return Math.abs(v); }
  // ---- every pose, all the way through its motion
  out.poses = {};
  for (const [name, sh] of POSES) { const rec = out.poses[name] = {};
    for (const S of ['L', 'R']) rec[S] = { pen: 0, penAt: '', palm: 0, stretch: 0, stretch99: 0, twin: 0, vol: [], leak: 0, palmMove: 0, cover: [] };
    for (let k = 1; k <= 8; k++) { setPose(sh, k / 8);
      for (const S of ['L', 'R']) { const X = H[S], r = rec[S], p = skinned(X), C = DN.map((_, d) => chain(X, d)), mm = (x) => +(x * 1000).toFixed(2);
        // (one digit's skin inside another's bones' thickness; not at their roots, where they're one skin)
        X.vs.forEach((_, i) => { const a = X.own[i]; if (a < 0 || X.share[i] < 0.9) return; const [, sgA, tA] = chainD(X.p0[i], X.c0[a]); if (sgA === 0 && tA < 0.6) return;
          for (let b = 0; b < 5; b++) { if (b === a) continue; const [dist, sg, t] = chainD(p[i], C[b], 0); if (sg === 0 && t < 0.6) continue; const dep = X.rad[b][sg] - dist; if (dep > r.pen) { r.pen = dep; r.penAt = DN[a] + '>' + DN[b] + '@' + k; } }
          // (and under the palm's face)
          const c = X.toC(p[i]), pk = Math.round(c[0] / 0.03) + ',' + Math.round(c[1] / 0.03), top = X.palmMap.get(pk); if (top != null && a > 0 && sgA > 0 && c[2] > -0.05) { const dep = (top - c[2]) * X.HL; if (dep > r.palm) r.palm = dep; } });
        // (stretched edges, and points that shared a place come apart)
        const st = []; X.tris.forEach((t, q) => { for (let e = 0; e < 3; e++) { const l0 = X.elen0[q][e], l1 = p[t[e]].distanceTo(p[t[(e + 1) % 3]]); if (l0 > 0.0008) st.push(l1 / l0); if (l1 > l0 * 2 && l1 > r.stretch) { r.stretch = l1; r.stretchAt = [t[e], t[(e + 1) % 3]].map(i => X.own[i] + '@' + X.cR[i].map(x => x.toFixed(2)).join(',')).join(' - ') + ' from ' + (l0 * 1000).toFixed(1); } } }); r.stretch99 = Math.max(r.stretch99, pct(st, 0.995));
        for (const g of X.twins) for (let j = 1; j < g.length; j++) r.twin = Math.max(r.twin, p[g[0]].distanceTo(p[g[j]]));
        if (k === 8) { r.vol = DN.map((_, d) => +(vol(X, p, d, C[d][0]) / Math.max(1e-12, X.vol0[d])).toFixed(3));
          // (a digit left open: its own points where they were; and the palm's, back from the knuckles)
          DN.forEach((dn, d) => { const cv = sh[dn === 'little' ? 'pinky' : dn] || 0; if (cv !== 0) return; X.vs.forEach((v, i) => { if (X.own[i] === d && X.share[i] >= 0.9) { const mv = p[i].distanceTo(X.p0[i]); if (mv > r.leak) { r.leak = mv; r.leakAt = [v, geo.userData.handN0, dn, X.cR[i].map(x => +x.toFixed(2)), [0, 1, 2, 3].map(c => names[SI.getComponent(v, c)] + ':' + SW.getComponent(v, c).toFixed(2))]; } } }); });
          X.vs.forEach((_, i) => { if (X.own[i] < 0 && X.cR[i][0] < 0.3 && X.thumbW[i] < 0.01) r.palmMove = Math.max(r.palmMove, p[i].distanceTo(X.p0[i])); });
          // (the knuckle and the middle joint of each bent finger: the nearest skin on the back of them)
          for (let d = 1; d < 5; d++) { const cv = sh[DN[d] === 'little' ? 'pinky' : DN[d]] || 0; if (cv < 0.99) continue; let k0 = Infinity, k1 = Infinity; const back = X.W.clone().negate();
            p.forEach((q, i) => { const a0 = q.clone().sub(C[d][0]); if (a0.dot(back) > 0 || a0.dot(X.U) > 0) k0 = Math.min(k0, a0.length()); if (X.own[i] === d) k1 = Math.min(k1, q.distanceTo(C[d][1])); }); r.cover.push([mm(k0), mm(k1)]); }
          r.pen = mm(r.pen); r.palm = mm(r.palm); r.twin = mm(r.twin); r.leak = mm(r.leak); r.palmMove = mm(r.palmMove); r.stretch = mm(r.stretch); r.stretch99 = +r.stretch99.toFixed(2); } } }
    setPose(OPEN, 1); setPose(OPEN, 1); }
  // ---- more than a hand can do: every joint's turn about its own axis, degrees
  out.limits = {};
  for (const [name, sh] of [['over', { thumb: 3, index: 3, middle: 3, ring: 3, pinky: 3 }], ['back', { thumb: -3, index: -3, middle: -3, ring: -3, pinky: -3 }]]) {
    setPose(sh, 1); const q = new Float32Array(60), o = out.limits[name] = {};
    for (const S of ['L', 'R']) { const D = H[S].D; R.digitPose(rag, 'lArm' + S, q); o[S] = [];
      for (let j = 0; j < 15; j++) { const a = D.ax[j], x = q[j * 4], y = q[j * 4 + 1], z = q[j * 4 + 2], w = q[j * 4 + 3]; o[S].push(Math.round(j === 0 ? 2 * Math.acos(Math.min(1, Math.abs(w))) * 180 / Math.PI : 2 * Math.atan2(x * a.x + y * a.y + z * a.z, w) * 180 / Math.PI)); } } }
  setPose(OPEN, 1);
  // ---- a held glass (js/grips.js): the hold's own turns reach the hand as fitted (the limits above cut a hold's thumb back and
  // left it 10-28mm inside the glass or off it), and the hold is fitted to the skin where the half-turn bones put it
  // (read as half each of two parts, a bent knuckle's skin was 3mm out and the glass sat that far inside the palm)
  { const G = await import('./js/grips.js'), SQ = await import('./js/squad.js'), o = SQ.makeProp('pint', 1); RS.scene.add(o);
    for (let i = 0; i < 25; i++) { G.holdItem(rag, 'lArmR', o, 'pint'); step(1); }
    const hp = rag.handPose && rag.handPose.lArmR, g = hp && hp.grip, q = new Float32Array(60); R.digitPose(rag, 'lArmR', q);
    let off = g ? 0 : 9; if (g) for (let i = 0; i < 60; i++) off = Math.max(off, Math.abs(q[i] - g[i]));
    out.hold = { held: !!G.holding(rag, 'lArmR'), off: +off.toFixed(4), parts: !!(H.R.D.h.model && H.R.D.h.model.xi) };
    G.releaseItem(rag, 'lArmR'); RS.scene.remove(o); for (const side of ['lArmL', 'lArmR']) A.releaseHand(rag, side); step(5); }
  out.spec = H.L.D.lim || null;
  return out;
}

export default async function () { const C = checker('tommyhands'), b = await launch();
  const run = async (init) => { const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(init); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const r = await p.evaluate(measure, { POSES, char: 'tommy' }); const errs = p.errors.slice(0, 3); await p.context().close(); return { r, errs }; };
  try {
    // ---- the switch off: his hands as they were (nothing changed for players)
    if (!OLD) { const { r, errs } = await run(() => {}); C.ok(!r.hands2 && !r.hand.L.hands2 && !r.hand.L.half, 'switch off: Tommy should have the hands he had (' + JSON.stringify({ hands2: r.hands2, half: r.hand.L.half }) + ')'); C.ok(!errs.length, 'switch off: page errors ' + errs.join(' | ')); }
    // ---- the switch on: the live Tommy, then the layered one
    for (const [what, init] of OLD ? [['old hands', () => {}]] : [['live Tommy', () => { try { sessionStorage.setItem('rs_tommyhands', '1'); } catch (e) {} }], ['layered Tommy', () => { try { sessionStorage.setItem('rs_tommyhands', '1'); sessionStorage.setItem('rs_tommylayers', '1'); sessionStorage.setItem('rs_rigall', '1'); } catch (e) {} }]]) {
      const { r, errs } = await run(init), ok = (c, m) => C.ok(c, what + ': ' + m);
      if (DBG) { console.log(what, JSON.stringify({ hands2: r.hands2, layers: r.layers, hand: r.hand, limits: r.limits, hold: r.hold })); for (const [k, v] of Object.entries(r.poses)) console.log(' ', k, JSON.stringify(v)); }
      ok(!errs.length, 'page errors ' + errs.join(' | '));
      ok(r.hands2, 'the new hands should be on (geometry.userData.hands2)'); if (what === 'layered Tommy') ok(r.layers, 'should be the layered model');
      for (const S of ['L', 'R']) { const h = r.hand[S], t = (c, m) => ok(c, S + ' hand: ' + m);
        t(h.hands2 && h.half && h.lim, 'bound to the new joints, half-turn bones driven, limits on (' + JSON.stringify({ hands2: h.hands2, half: h.half, lim: h.lim }) + ')');
        t(h.openEdges === 0, 'the skin should be whole past the wrist (' + h.openEdges + ' open edges)');
        t(h.roleUsed === 15 && h.halfUsed === 15, 'each of the 15 joints\' bones and the 15 half-turn bones should carry skin (' + h.roleUsed + ', ' + h.halfUsed + ')');
        t(h.cmc[0] < 0.12 && h.cmc[1] > 0.12, 'the thumb\'s base should be by the wrist on the thumb\'s edge (' + h.cmc + ' hand lengths)');
        for (const [fn, f] of Object.entries(h.fingers)) {
          t(f.webU != null && f.webU - f.mcpU > 0.07 && f.webU - f.mcpU < 0.16, fn + '\'s knuckle should be 7-16% of a hand back from its web (' + (f.webU == null ? 'no web known' : (f.webU - f.mcpU).toFixed(3)) + ')');
          t(f.seg[0] > f.seg[1] * 1.15 && f.seg[1] > f.seg[2] * 0.95 && f.seg[0] < f.seg[1] * 2.1, fn + '\'s bones should get shorter along it (the last, to the fingertip, no longer than the middle one) (' + f.seg + ')'); } }
      for (const fn of Object.keys(r.hand.L.fingers)) { const a = r.hand.L.fingers[fn].len, c = r.hand.R.fingers[fn].len; ok(Math.abs(a - c) / a < 0.02, fn + ': the two hands\' fingers should be the same length (' + a + ' / ' + c + ' m)'); }
      for (const [name, rec] of Object.entries(r.poses)) for (const S of ['L', 'R']) { const x = rec[S], t = (c, m) => ok(c, name + ' ' + S + ': ' + m);
        t(x.pen <= 3, 'a digit goes ' + x.pen + ' mm into another (' + x.penAt + ', an eighth of the way each step)');
        t(x.palm <= 4.5, 'a finger goes ' + x.palm + ' mm under the palm\'s face');
        t(x.twin <= 0.3, 'points that share a place come ' + x.twin + ' mm apart (a gap at the wrist or a seam)');
        t(x.stretch99 <= 2.8 && x.stretch <= 22, 'skin stretched (' + x.stretch99 + ' times at the 99.5th centile; the longest edge stretched to twice its length or more is ' + x.stretch + ' mm)');
        t(x.leak <= 0.6, 'a finger left open moved ' + x.leak + ' mm with the others');
        t(x.palmMove <= 1, 'the palm back from the knuckles (but for the ball of the thumb) moved ' + x.palmMove + ' mm');
        x.vol.forEach((v, d) => { if (d > 0) t(v > 0.8 && v < 1.15, 'finger ' + d + ' keeps ' + v + ' of its volume bent'); });
        x.cover.forEach((cv, q) => t(cv[0] < 16 && cv[1] > 2.5 && cv[1] < 14, 'bent finger ' + (q + 1) + ': skin ' + cv[0] + ' mm from its knuckle and ' + cv[1] + ' mm from its middle joint')); }
      if (r.spec) for (const S of ['L', 'R']) { const L = r.spec, ov = r.limits.over[S], bk = r.limits.back[S];
        for (let j = 0; j < 15; j++) { const d = Math.floor(j / 3), sg = j % 3, lim = j === 0 ? [0, L.thumb[0]] : d === 0 ? L.thumb[sg] : L.finger[sg];
          ok(ov[j] <= lim[1] + 1 && bk[j] >= lim[0] - 1 && ov[j] >= lim[0] - 1 && bk[j] <= lim[1] + 1 && (j < 3 || (ov[j] >= lim[1] - 2 && bk[j] <= lim[0] + 2)), S + ' joint ' + j + ' should stop at its limit, asked for three fists / bent back three times as far (' + ov[j] + ', ' + bk[j] + ' of ' + lim[0] + '..' + lim[1] + ' degrees)'); } }
      else ok(false, 'no joint limits on the hand');
      ok(r.hold && r.hold.held && r.hold.parts && r.hold.off < 0.02, 'a held pint: the hold reaches the hand as fitted, on a model with the half-turn bones (' + JSON.stringify(r.hold) + ')');
    }
  } finally { await b.close(); }
  return C.fails;
}
