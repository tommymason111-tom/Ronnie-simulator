// HANDS MADE AGAIN, TOMMY'S FIRST AND THEN THE SQUAD'S (tools/hands/gen2.js, js/hands2.js, js/rig.js rebindDigits; sessionStorage rs_tommyhands =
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
//  - a gun's front is HELD (round 3): in his own arms and on his body as others see it, the left hand's fingers are curled
//    up round the far side of a long gun's fore-end with their tips on it, the thumb up the near side, nothing through the
//    gun, the wrist where the hold has it; the machine pistol's front grip is in his fist (the 2.31.441 hold lay open
//    under the gun: a fingertip 11-14mm off it in first person, a flat hand 15mm off its spot in third)
// HANDS=old measures the old hands with the same ruler (it fails: that's the point). DBG=1 prints the numbers.
// CHAR=<who> runs it on anyone with hands made again (the squad, 2026-12-19: tools/hands/fit.py, js/hands2.js SQUAD2;
// default tommy, the only one with a second model in layers). For everyone it also looks at the SKIN as it's drawn
// (no lights, straight on, back and palm): the new hand's colour against the old hand's (the scan's own: it must still
// be their skin), against the forearm's across the cut where the forearm's bare (no step: Tommy's third round had an
// orange band there), and along the hand from the cut to the knuckles (no band, no blotches).
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const CUTS = (() => { try { const c = JSON.parse(fs.readFileSync(new URL('../tools/hands/spec/' + (process.env.CHAR || 'tommy') + '.json', import.meta.url), 'utf8')).cut; return c && !Array.isArray(c) ? c : null; } catch (e) { return null; } })();      // (where each hand's new skin starts, if not at the usual place: a watch, a band, a cuff)
const OLD = process.env.HANDS === 'old', DBG = process.env.DBG === '1', ONLY = process.env.ONLY || '', CHAR = process.env.CHAR || 'tommy', NAME = CHAR[0].toUpperCase() + CHAR.slice(1), SW = 'rs_' + CHAR + 'hands';      // (ONLY=guns: just the guns' holds; ONLY=hands: all but them)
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
  const pup = RS.net.makeAvatar({ id: 'h2t', name: '', char }); pup.noTag = true; globalThis.__h2pup = pup;
  const fw0 = new T.Vector3(0, 0, -1).applyQuaternion(q0), rt0 = new T.Vector3(1, 0, 0).applyQuaternion(q0);      // (__h2arms: the hands held out in front, apart, clear of the body: for looking at the skin)
  const pose = () => globalThis.__h2arms ? { t: 'p', c: char, h: [at.x, fy + 1.62, at.z], q: [q0.x, q0.y, q0.z, q0.w], rh: [at.x + fw0.x * 0.3 + rt0.x * 0.42, fy + 1.25, at.z + fw0.z * 0.3 + rt0.z * 0.42], l: [at.x + fw0.x * 0.3 - rt0.x * 0.42, fy + 1.25, at.z + fw0.z * 0.3 - rt0.z * 0.42], s: 1, st: 0, flat: 0 }
    : { t: 'p', c: char, h: [at.x, fy + 1.62, at.z], q: [q0.x, q0.y, q0.z, q0.w], l: [at.x, fy + 1, at.z], rh: [at.x, fy + 1.05, at.z], s: 1, st: 0, flat: 1 };
  const step = (n) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); pup.update(1 / 30, pose()); } }; globalThis.__h2step = step;
  for (let i = 0; i < 1200 && !(pup.c.rag && pup.c.rag.mesh && pup.c.rag.digits && pup.c.rag.modelLoaded !== false && pup.c.rag.mesh.geometry.attributes.skinIndex); i++) { step(1); await new Promise(res => setTimeout(res, 20)); }
  step(20);
  const rag = pup.c.rag, mesh = rag.mesh, geo = mesh.geometry, PA = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, IX = geo.index.array, names = mesh.skeleton.bones.map(b => b.name);
  const out = { hands2: !!(geo.userData && geo.userData.hands2), layers: !!rag.layers, verts: PA.count, hand: {}, HL: rag.digits.lArmL.h.frame.HL };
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
    const fr = (p) => X.toC(v3(p).applyMatrix4(bind)).map(x => +x.toFixed(3)); o.pack = X.D.pack ? Array.from(X.D.pack).map(x => +x.toFixed(2)) : null; o.fistDeg = X.D.fist ? [1, 2, 3, 4].map(d => X.D.fist[d] && X.D.fist[d].map(x => Math.round(x))) : null; o.cmc = fr(h.thumb.cmc); o.fingers = {};
    for (const fn of DN.slice(1)) { const fj = h.fingers[fn], m = v3(fj.mcp), pp = v3(fj.pip), dd = v3(fj.dip), tt = v3(fj.tip);
      o.fingers[fn] = { seg: [m.distanceTo(pp), pp.distanceTo(dd), dd.distanceTo(tt)].map(x => +(x / X.HL).toFixed(3)), mcpU: fr(fj.mcp)[0], mcpV: fr(fj.mcp)[1], webU: fj.web ? fr(fj.web)[0] : null, len: +(m.distanceTo(pp) + pp.distanceTo(dd) + dd.distanceTo(tt)).toFixed(4) }; }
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
  // (each digit's own skin measured with the fingers' drag on each other off: that's measured on its own, below)
  for (const S of ['L', 'R']) { const D = H[S].D; D.coupleWas = D.couple; if (D.couple) D.couple = [0, 0, 0, 0]; }
  for (const [name, sh] of POSES) { const rec = out.poses[name] = {}, shut = Math.min(sh.index, sh.middle, sh.ring, sh.pinky) > 0.4;      // (shut: a fist's thumb left open stands up, by design)
    for (const S of ['L', 'R']) rec[S] = { pen: 0, penAt: '', pad: 0, padAt: '', palm: 0, stretch: 0, stretch99: 0, twin: 0, vol: [], leak: 0, palmMove: 0, cover: [] };
    for (let k = 1; k <= 8; k++) { setPose(sh, k / 8);
      for (const S of ['L', 'R']) { const X = H[S], r = rec[S], p = skinned(X), C = DN.map((_, d) => chain(X, d)), mm = (x) => +(x * 1000).toFixed(2);
        // (one digit's skin inside another's bones' thickness; not at their roots, where they're one skin)
        X.vs.forEach((_, i) => { const a = X.own[i]; if (a < 0 || X.share[i] < 0.9) return; const [, sgA, tA] = chainD(X.p0[i], X.c0[a]); if (sgA === 0 && tA < 0.6) return;
          for (let b = 0; b < 5; b++) { if (b === a) continue; const [dist, sg, t] = chainD(p[i], C[b], 0); if (sg === 0 && t < 0.6) continue; const dep = X.rad[b][sg] - dist, pad = (a === 0 && sgA < 2 && sg === 2) || (b === 0 && sg < 2 && sgA === 2); if (pad) { if (dep > r.pad) { r.pad = dep; r.padAt = DN[a] + (sgA + 1) + '>' + DN[b] + (sg + 1) + '@' + k; } } else if (dep > r.pen) { r.pen = dep; r.penAt = DN[a] + (sgA + 1) + '>' + DN[b] + (sg + 1) + '@' + k; } /* (pad: a fingertip under the thumb's base (its ball and first bone), pressed together in a fist: kept apart, with its own limit) */ }
          // (and under the palm's face)
          const c = X.toC(p[i]), pk = Math.round(c[0] / 0.03) + ',' + Math.round(c[1] / 0.03), top = X.palmMap.get(pk); if (top != null && a > 0 && sgA > 0 && c[2] > -0.05) { const dep = (top - c[2]) * X.HL; if (dep > r.palm) r.palm = dep; } });
        // (stretched edges, and points that shared a place come apart)
        const st = []; X.tris.forEach((t, q) => { for (let e = 0; e < 3; e++) { const l0 = X.elen0[q][e], l1 = p[t[e]].distanceTo(p[t[(e + 1) % 3]]); if (l0 > 0.0008) st.push(l1 / l0); if (l1 > l0 * 2 && l1 > r.stretch) { r.stretch = l1; r.stretchAt = [t[e], t[(e + 1) % 3]].map(i => X.own[i] + '@' + X.cR[i].map(x => x.toFixed(2)).join(',')).join(' - ') + ' from ' + (l0 * 1000).toFixed(1); } } }); r.stretch99 = Math.max(r.stretch99, pct(st, 0.995));
        for (const g of X.twins) for (let j = 1; j < g.length; j++) r.twin = Math.max(r.twin, p[g[0]].distanceTo(p[g[j]]));
        if (k === 8) { r.vol = DN.map((_, d) => +(vol(X, p, d, C[d][0]) / Math.max(1e-12, X.vol0[d])).toFixed(3));
          // (a digit left open: its own points where they were; and the palm's, back from the knuckles)
          DN.forEach((dn, d) => { const cv = sh[dn === 'little' ? 'pinky' : dn] || 0; if (cv !== 0 || (d === 0 && shut)) return; X.vs.forEach((v, i) => { if (X.own[i] === d && X.share[i] >= 0.9) { const mv = p[i].distanceTo(X.p0[i]); if (mv > r.leak) { r.leak = mv; r.leakAt = [v, geo.userData.handN0, dn, X.cR[i].map(x => +x.toFixed(2)), [0, 1, 2, 3].map(c => names[SI.getComponent(v, c)] + ':' + SW.getComponent(v, c).toFixed(2))]; } } }); });
          X.vs.forEach((_, i) => { if (X.own[i] < 0 && X.cR[i][0] < 0.3 && X.thumbW[i] < 0.01) r.palmMove = Math.max(r.palmMove, p[i].distanceTo(X.p0[i])); });
          // (the knuckle and the middle joint of each bent finger: the nearest skin on the back of them)
          for (let d = 1; d < 5; d++) { const cv = sh[DN[d] === 'little' ? 'pinky' : DN[d]] || 0; if (cv < 0.99) continue; let k0 = Infinity, k1 = Infinity; const back = X.W.clone().negate();
            p.forEach((q, i) => { const a0 = q.clone().sub(C[d][0]); if (a0.dot(back) > 0 || a0.dot(X.U) > 0) k0 = Math.min(k0, a0.length()); if (X.own[i] === d) k1 = Math.min(k1, q.distanceTo(C[d][1])); }); r.cover.push([mm(k0), mm(k1)]); }
          r.pen = mm(r.pen); r.pad = mm(r.pad); r.palm = mm(r.palm); r.twin = mm(r.twin); r.leak = mm(r.leak); r.palmMove = mm(r.palmMove); r.stretch = mm(r.stretch); r.stretch99 = +r.stretch99.toFixed(2); } } }
    setPose(OPEN, 1); setPose(OPEN, 1); }
  for (const S of ['L', 'R']) { const D = H[S].D; if (D.coupleWas) D.couple = D.coupleWas; }
  // ---- natural, still and moving (round 2): the hand at rest, thumbs up, the fist's thumb, the fingers' drag, the nails
  { const deg = (S) => { const D = H[S].D, q = new Float32Array(60), o = []; R.digitPose(rag, 'lArm' + S, q); for (let j = 0; j < 15; j++) { const a = D.ax[j], x = q[j * 4], y = q[j * 4 + 1], z = q[j * 4 + 2], w = q[j * 4 + 3]; o.push(Math.round(j === 0 ? 2 * Math.acos(Math.min(1, Math.abs(w))) * 180 / Math.PI : 2 * Math.atan2(x * a.x + y * a.y + z * a.z, w) * 180 / Math.PI)); } return o; };
    const tips = (S) => DN.map((_, d) => chain(H[S], d)[3]), mm = (x) => +(x * 1000).toFixed(1), nat = out.nat = { L: {}, R: {} };
    const settle = (n) => { step(n); RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); };
    setPose(OPEN, 1); const open = { L: tips('L'), R: tips('R') }, openDeg = { L: deg('L'), R: deg('R') };
    // (let go: the hand nobody's posing)
    for (const side of ['lArmL', 'lArmR']) A.releaseHand(rag, side); settle(40);
    for (const S of ['L', 'R']) { const X = H[S], C = DN.map((_, d) => chain(X, d)); nat[S].rest = deg(S); nat[S].restThumb = mm(segD(C[0][3], C[1][0], C[1][2])[0]); nat[S].openThumb = mm(segD(open[S][0], C[1][0], C[1][2])[0]); }
    // (thumbs up: the thumb's line from its knuckle to its tip against the hand's own, which is the forearm's with the wrist straight)
    setPose(POSES.find(x => x[0] === 'thumbsup')[1], 1); setPose(POSES.find(x => x[0] === 'thumbsup')[1], 1);
    for (const S of ['L', 'R']) { const X = H[S], C = chain(X, 0), d = C[3].clone().sub(C[1]).normalize(); nat[S].up = +(Math.acos(Math.max(-1, Math.min(1, d.dot(X.U)))) * 180 / Math.PI).toFixed(1); nat[S].upAcross = +(Math.asin(Math.max(-1, Math.min(1, d.dot(X.V)))) * 180 / Math.PI).toFixed(1); }
    // (a fist made a sixteenth at a time: how far the thumb's tip goes each step, and where it ends)
    setPose(OPEN, 1); setPose(OPEN, 1); const fist = POSES[0][1], path = { L: [tips('L')[0]], R: [tips('R')[0]] };
    for (let k = 1; k <= 16; k++) { setPose(fist, k / 16); for (const S of ['L', 'R']) path[S].push(tips(S)[0]); }
    for (const S of ['L', 'R']) { const X = H[S], C = DN.map((_, d) => chain(X, d)), st = path[S].slice(1).map((p, i) => p.distanceTo(path[S][i])), all = st.reduce((a, b) => a + b, 0);
      nat[S].arc = { all: mm(all), most: +(Math.max(...st) / Math.max(1e-9, all)).toFixed(3), last: +(st[15] / Math.max(1e-9, all)).toFixed(3) };
      nat[S].wrap = [mm(segD(C[0][3], C[1][1], C[1][2])[0]), mm(segD(C[0][3], C[2][1], C[2][2])[0])]; }      // (its tip from the first and the middle fingers' middle bones)
    // (the little finger bent alone: the ring finger comes a little with it, the first finger not at all)
    setPose(OPEN, 1); setPose(OPEN, 1); setPose(POSES.find(x => x[0] === 'pinky')[1], 1); setPose(POSES.find(x => x[0] === 'pinky')[1], 1);
    for (const S of ['L', 'R']) { const t = tips(S); nat[S].drag = [mm(t[3].distanceTo(open[S][3])), mm(t[1].distanceTo(open[S][1])), mm(t[4].distanceTo(open[S][4]))]; }
    // (the web between the thumb and the first finger, looked at from the back of the hand as a map half a hundredth of the
    // hand's length a square: down from the first knuckle the palm's edge may only lean out towards the thumb, never
    // back in under itself (back: a tooth of skin by the knuckle, with a notch under it), and below the bottom of the
    // gap there's no hole left between the thumb and the hand (pocket). Open, at rest, half shut, a fist, thumbs up)
    { const c = 0.005, u0 = 0.27, v0 = 0.08, NU = 40, NV = 84, web = out.web = { L: {}, R: {} };
      const look = (X) => { const Pc = skinned(X).map(p => X.toC(p)), g = Array.from({ length: NU }, () => new Uint8Array(NV));
        for (const [a, b, d] of X.tris) { const A = Pc[a], B = Pc[b], C = Pc[d]; if (Math.max(A[0], B[0], C[0]) < u0 || Math.min(A[0], B[0], C[0]) > u0 + NU * c || Math.max(A[1], B[1], C[1]) < v0) continue;
          for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14 - i; j++) { const k = 14 - i - j, gu = Math.floor(((A[0] * i + B[0] * j + C[0] * k) / 14 - u0) / c), gv = Math.floor(((A[1] * i + B[1] * j + C[1] * k) / 14 - v0) / c); if (gu >= 0 && gu < NU && gv >= 0 && gv < NV) g[gu][gv] = 1; } }
        let most = 0, back = 0, pocket = 0, shut = false, bottom = null;
        for (let r = NU - 1; r >= 0; r--) { let w = 0; while (w < NV && g[r][w]) w++; let e = w; while (e < NV && !g[r][e]) e++;
          if (!shut && w < NV && e < NV) { most = Math.max(most, w); back = Math.max(back, most - w); bottom = +(u0 + r * c).toFixed(3); } else if (!shut && bottom != null) shut = true; else if (shut && w < NV && e < NV) pocket += e - w; }
        return { back, pocket, bottom }; };
      const shapes = [['open', OPEN, 1], ['half', { thumb: 0.5, index: 0.5, middle: 0.5, ring: 0.5, pinky: 0.5 }, 1], ['thumb in', POSES.find(x => x[0] === 'thumb')[1], 1], ['fist', fist, 1], ['thumbsup', POSES.find(x => x[0] === 'thumbsup')[1], 1], ['open again', OPEN, 1]];
      for (const [n, sh, w] of shapes) { setPose(sh, w); setPose(sh, w); for (const S of ['L', 'R']) web[S][n] = look(H[S]); }
      for (const side of ['lArmL', 'lArmR']) A.releaseHand(rag, side); settle(40); for (const S of ['L', 'R']) web[S].rest = look(H[S]);
      for (const side of ['lArmL', 'lArmR']) A.releaseHand(rag, side); setPose(OPEN, 0.5); for (const S of ['L', 'R']) web[S]['rest to open'] = look(H[S]); }
    setPose(OPEN, 1); setPose(OPEN, 1);
    // (the nails: each a closed piece of its own, all on its digit's end bone)
    const n0 = geo.userData.handN0 || 0, par = new Map(), find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
    for (let t = 0; t < IX.length; t += 3) { const v = [IX[t], IX[t + 1], IX[t + 2]]; if (v.some(x => x < n0)) continue; for (const x of v) if (!par.has(x)) par.set(x, x); par.set(find(v[0]), find(v[1])); par.set(find(v[1]), find(v[2])); }
    const comp = new Map(); for (const v of par.keys()) { const r = find(v); (comp.get(r) || comp.set(r, []).get(r)).push(v); }
    out.nails = {}; for (const vs of comp.values()) { if (vs.length > 120) continue; const b = SI.getComponent(vs[0], 0); if (!vs.every(v => SI.getComponent(v, 0) === b && SW.getComponent(v, 0) > 0.99)) continue; for (const S of ['L', 'R']) { const d = H[S].role.indexOf(b); if (d >= 0 && d % 3 === 2) out.nails[S + DN[(d - 2) / 3]] = (out.nails[S + DN[(d - 2) / 3]] || 0) + 1; } }
    out.colours = !!geo.attributes.color; }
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

// (in the page) a body's left hand on a gun: each finger's joints in the gun's grip_L frame (mm: x across to the far side,
// y up, z back), each joint's bend (degrees), how far its tip is from the gun's skin, and how many times its bones' middle
// lines cross that skin
const onGun = (rag, g) => {
  const T = RS.THREE, mesh = rag.mesh.isSkinnedMesh ? rag.mesh : rag.mesh.getObjectByProperty('isSkinnedMesh', true), D = rag.digits.lArmL, h = D.h, N = g.userData.nodes || {}, nL = N.grip_L || g;
  RS.scene.updateMatrixWorld(true); g.updateMatrixWorld(true); mesh.skeleton.update(); const BM = mesh.skeleton.boneMatrices, M = new T.Matrix4(), pre = mesh.matrixWorld.clone().multiply(mesh.bindMatrixInverse);
  const W = (pt, bone) => new T.Vector3(pt[0], pt[1], pt[2]).applyMatrix4(mesh.bindMatrix).applyMatrix4(M.fromArray(BM, bone * 16)).applyMatrix4(pre);
  const inv = nL.matrixWorld.clone().invert(), loc = (v) => v.clone().applyMatrix4(inv), mm = (x) => Math.round(x * 1000);
  const tris = []; g.traverse(o => { if (!o.isMesh || !o.geometry || o.isSkinnedMesh || o.visible === false || /flash/i.test(o.name)) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) tris.push(new T.Triangle(...[0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)))); });
  const cp = new T.Vector3(), dist = (p) => { let d = Infinity; for (const t of tris) { t.closestPointToPoint(p, cp); const q = cp.distanceToSquared(p); if (q < d) d = q; } return Math.sqrt(d); };
  const ray = new T.Ray(), hit = new T.Vector3(), cross = (a, b) => { const L = a.distanceTo(b); ray.origin.copy(a); ray.direction.copy(b).sub(a).normalize(); let n = 0; for (const t of tris) { const x = ray.intersectTriangle(t.a, t.b, t.c, false, hit); if (x && x.distanceTo(a) <= L) n++; } return n; };
  const hand = W(h.frame.wrist, h.hand), al = W([0, 1, 2].map(i => h.frame.wrist[i] + h.frame.along[i]), h.hand).sub(hand), out = { fingers: {} };
  const ang = (a, b) => Math.round(Math.acos(Math.max(-1, Math.min(1, a.clone().normalize().dot(b.clone().normalize())))) * 57.3);
  // (the other hand's finger bones, for a pistol: how near each of this hand's bones' middle lines comes to them, mm; the
  // end bone's far half left out: a fingertip pressed on the other hand's finger is half a finger from its middle line)
  const hR = rag.digits.lArmR.h, RB = []; for (const fn of ['index', 'middle', 'ring', 'little']) { const f = hR.fingers[fn], J = [W(f.mcp, hR.hand), W(f.pip, hR.roles[fn + 0]), W(f.dip, hR.roles[fn + 1]), W(f.tip, hR.roles[fn + 2])]; for (let k = 0; k < 3; k++) RB.push(new T.Line3(J[k], J[k + 1])); }
  const cq = new T.Vector3(), nearR = (J) => { let d = Infinity; for (let k = 0; k + 1 < J.length; k++) for (let i = 0; i <= (k + 2 === J.length ? 6 : 12); i++) { const pt = J[k].clone().lerp(J[k + 1], i / 12); for (const ln of RB) { ln.closestPointToPoint(pt, true, cq); d = Math.min(d, cq.distanceTo(pt)); } } return mm(d); };
  // (one point's distance to the other hand's finger bones; every joint of this hand, in the gun's frame, for its span)
  const nearP = (pt) => { let d = Infinity; for (const ln of RB) { ln.closestPointToPoint(pt, true, cq); d = Math.min(d, cq.distanceTo(pt)); } return d; }, ALL = [];
  for (const fn of ['index', 'middle', 'ring', 'little']) { const f = h.fingers[fn], J = [W(f.mcp, h.hand), W(f.pip, h.roles[fn + 0]), W(f.dip, h.roles[fn + 1]), W(f.tip, h.roles[fn + 2])], L = J.map(loc);
    ALL.push(...L); out.fingers[fn] = { kn: ang(al, J[1].clone().sub(J[0])), open: Math.round(100 * J[0].distanceTo(J[3]) / (J[0].distanceTo(J[1]) + J[1].distanceTo(J[2]) + J[2].distanceTo(J[3]))), off: Math.max(...J.slice(1).map(q => mm(Math.min(dist(q), nearP(q))))), near: nearR(J), z: mm(L[3].z), flex: ang(al, J[1].clone().sub(J[0])) + ang(J[1].clone().sub(J[0]), J[2].clone().sub(J[1])) + ang(J[2].clone().sub(J[1]), J[3].clone().sub(J[2])), tip: mm(dist(J[3])), thru: cross(J[0], J[1]) + cross(J[1], J[2]) + cross(J[2], J[3]), x: mm(L[3].x), up: mm(L[3].y - L[0].y) }; }
  { const f = h.thumb, J = [W(f.mcp, h.roles.thumb0), W(f.ip, h.roles.thumb1), W(f.tip, h.roles.thumb2)]; ALL.push(...J.map(loc)); out.thumb = { fwd: mm(loc(J[0]).z - loc(J[2]).z), near: nearR(J), tip: mm(dist(J[2])), thru: cross(J[0], J[1]) + cross(J[1], J[2]), x: mm(loc(J[2]).x), up: mm(loc(J[2]).y - loc(J[0]).y) }; }
  // (the hand's span along the barrel and up the gun, over every finger and thumb joint: a compact hold is a fist's worth)
  out.span = ['x', 'y', 'z'].map(k => mm(Math.max(...ALL.map(q => q[k])) - Math.min(...ALL.map(q => q[k]))));
  out.wristAt = W(h.frame.wrist, h.hand).toArray(); { const m = new T.Matrix4().fromArray(BM, h.hand * 16).premultiply(pre).multiply(mesh.bindMatrix); out.turn = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m)).toArray(); }
  return out; };
// his own arms (first person) on each gun
async function gunsMine(p, guns, fn) {
  await p.waitForFunction(() => RS.fpArms && RS.fpArms.ok && !RS.fpArms.pending, null, { timeout: 180000 });
  await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0;
    for (let i = 0; i < 600 && s.phase !== 'live'; i++) { if (s.phase === 'buy') { if (s.closePicker) s.closePicker(); if (s.H) s.H.ends = s.clock; } RS.sim(1 / 30); }
    if (s.H) s.H.ends = s.clock + 900; s.botsFrozen = true; for (let i = 0; i < 30; i++) RS.sim(1 / 30); });
  const out = {};
  for (const gun of guns) { await p.evaluate((gun) => { const s = RS.director.snd; s.giveGun(gun, undefined, undefined, true); s.my.drawEnd = 0; s.my.adsK = 0; s.my.ads = false; RS.sim(0.3, 1 / 30); }, gun);
    await p.waitForFunction(() => !RS.fpArms.pending, null, { timeout: 180000 }).catch(() => {});
    out[gun] = await p.evaluate(([M]) => { const s = RS.director.snd, B = RS.fpArms.body; s.my.drawEnd = 0; RS.sim(0.5, 1 / 30); const o = (0, eval)('(' + M + ')')(B.rag, s.vm.userData.g); o.half = !!B.rag.digits.lArmL.half; o.ch = RS.fpArms.ch; return o; }, [fn]); }
  return out;
}
// his body as the others see it (third person: a bot's body made again as him), holding each gun
async function gunsSeen(p, guns, fn) {
  await p.evaluate(async (who) => { const s = RS.director.snd; const id = [...s.puppets.keys()][0], f = s.F.get(id), old = s.puppets.get(id); if (old && old.dispose) old.dispose(); s.puppets.delete(id); f.char = who; s.makePuppet(f);
    for (let k = 0; k < 240; k++) { const av = s.puppets.get(id); if (av && av.c && av.c.rag && av.c.rag.mesh && av.c.rag.bones && av.c.rag.digits) break; await new Promise(res => setTimeout(res, 250)); RS.sim(1 / 60, 1 / 60); }
    const bot = s.bots.get(id), other = [...s.bots.keys()].find(k => k !== id), o0 = s.puppetsUpdate.bind(s), x0 = bot.x, z0 = bot.z, yaw0 = bot.yaw || 0;
    s.puppetsUpdate = (dt) => { if (s.bomb && s.bomb.id === id) s.bomb.id = other; bot.x = x0; bot.z = z0; bot.yaw = yaw0; bot.pitch = 0; f.shotT = s.clock; o0(dt); }; window.__id = id; }, CHAR);
  const out = {};
  for (const gun of guns) out[gun] = await p.evaluate(async ([gun, M]) => { const s = RS.director.snd, T = RS.THREE, id = window.__id, f = s.F.get(id), bot = s.bots.get(id); f.gun = bot.gun = gun; f.hp = 1e9; f.alive = bot.alive = true; for (let i = 0; i < 60; i++) RS.sim(1 / 60, 1 / 60);
    // (the hold's fitted to the gun between frames, js/fparms.js fitOther: given a few seconds)
    const av = s.puppets.get(id); for (let k = 0; k < 60; k++) { const u = av.gunHold && av.gunHold.under; if (u && u.fit) break; await new Promise(res => setTimeout(res, 200)); RS.sim(1 / 60, 1 / 60); }
    for (let i = 0; i < 120; i++) RS.sim(1 / 60, 1 / 60);
    const rag = av.c.rag, u = av.gunHold && av.gunHold.under, o = (0, eval)('(' + M + ')')(rag, s.rGuns.get(id)); o.half = !!rag.digits.lArmL.half; o.fit = !!(u && u.fit);
    if (u) { o.off = +(new T.Vector3(...o.wristAt).distanceTo(u.wrist) * 1000).toFixed(1); o.turnOff = +(new T.Quaternion(...o.turn).angleTo(u.q) * 57.3).toFixed(1); const hq = rag.handPose.lArmL.q; o.bend = +(2 * Math.acos(Math.min(1, Math.abs(hq.w))) * 57.3).toFixed(1); }
    return o; }, [gun, fn]);
  return out;
}

// (in the page: a character's two hands drawn with no lights, straight on from the back and from the palm, and the colours read
// off the picture at the skin's own points: the hand's (0.2-0.5 along it), the forearm's just above where the new skin
// starts and the new skin's just past it (only where the forearm there is skin: not a sleeve, a watch), the strips along the
// hand and the spread inside each. sRGB 0-255)
async function skinLook({ char, cuts }) {
  const T = RS.THREE, rag = globalThis.__h2pup.c.rag, mesh = rag.mesh, geo = mesh.geometry, PA = geo.attributes.position, NA = geo.attributes.normal, n0 = geo.userData.handN0 || PA.count, out = {};
  { const A = await import('./js/anatomy.js'); globalThis.__h2arms = 1; for (let i = 0; i < 45; i++) { for (const side of ['lArmL', 'lArmR']) A.poseHand(rag, side, { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 1); globalThis.__h2step(1); } }      // (the open hands, held out)
  RS.scene.updateMatrixWorld(true); mesh.skeleton.update();
  const mat0 = mesh.material, m0 = Array.isArray(mat0) ? mat0[0] : mat0, flat = new T.MeshBasicMaterial({ map: m0.map, vertexColors: !!geo.attributes.color, side: T.DoubleSide }), SZ = 384, rt = new T.WebGLRenderTarget(SZ, SZ), buf = new Uint8Array(SZ * SZ * 4);
  const used = new Uint8Array(PA.count), IX = geo.index.array; for (let t = 0; t < IX.length; t++) used[IX[t]] = 1;
  const bg = RS.scene.background, vis = []; RS.scene.traverse(x => { if ((x.isMesh || x.isPoints || x.isLine || x.isSprite) && x !== mesh && x.visible) { vis.push(x); x.visible = false; } }); RS.scene.background = new T.Color(0x00ff00); mesh.material = flat;
  try { for (const S of ['L', 'R']) { const D = rag.digits['lArm' + S], h = D.h, F = h.frame, HL = F.HL, bind = mesh.bindMatrix, v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
      const U = v3(F.along), V = v3(F.across), W = v3(F.palm), W0 = v3(F.wrist), toC = (p) => { const x = p.clone().sub(W0); return [x.dot(U) / HL, x.dot(V) / HL, x.dot(W) / HL]; };
      const M = new T.Matrix4().fromArray(mesh.skeleton.boneMatrices, h.hand * 16), Wm = new T.Matrix4().multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse).multiply(M).multiply(bind);
      // (the skin's points round the hand and up the forearm, where they are in the hand's own frame as the body was made)
      const pts = [], p = new T.Vector3(), n = new T.Vector3(); let cut = Infinity;
      for (let v = 0; v < PA.count; v++) { if (!used[v]) continue; p.fromBufferAttribute(PA, v).applyMatrix4(bind); if (p.distanceTo(W0) > 1.5 * HL) continue; const c = toC(p); if (Math.abs(c[1]) > 0.5) continue; n.fromBufferAttribute(NA, v); pts.push({ v, c, nw: n.dot(W), isNew: v >= n0 }); if (v >= n0 && c[0] < cut) cut = c[0]; }
      if (!geo.userData.hands2) cut = cuts && typeof cuts[S] === 'number' ? cuts[S] : -0.32;      // (the old hands: read at the same places as the new ones, where their cut is)
      out[S] = { cut: +cut.toFixed(3) };
      for (const [sd, sg] of [['back', -1], ['palm', 1]]) { const cam = new T.OrthographicCamera(-1.1 * HL, 1.1 * HL, 1.1 * HL, -1.1 * HL, 1 - 0.7 * HL, 1 + 0.7 * HL), ctr = W0.clone().addScaledVector(U, 0.2 * HL).applyMatrix4(Wm), dir = W.clone().transformDirection(Wm).multiplyScalar(sg);
        cam.position.copy(ctr).addScaledVector(dir, 1); cam.up.copy(U.clone().transformDirection(Wm)); cam.lookAt(ctr); cam.updateMatrixWorld(); RS.renderer.setRenderTarget(rt); RS.renderer.render(RS.scene, cam); RS.renderer.readRenderTargetPixels(rt, 0, 0, SZ, SZ, buf); RS.renderer.setRenderTarget(null);
        const lin = (x) => { x /= 255; return x <= 0.0031308 ? x * 12.92 * 255 : (1.055 * Math.pow(x, 1 / 2.4) - 0.055) * 255; }, w = new T.Vector3();
        const read = (q) => { mesh.getVertexPosition(q.v, w); w.applyMatrix4(mesh.matrixWorld).project(cam); const x = Math.round((w.x * 0.5 + 0.5) * SZ), y = Math.round((w.y * 0.5 + 0.5) * SZ); if (x < 1 || y < 1 || x >= SZ - 1 || y >= SZ - 1) return null; const i = (y * SZ + x) * 4; if (buf[i + 1] > 240 && buf[i] < 20 && buf[i + 2] < 20) return null; return [lin(buf[i]), lin(buf[i + 1]), lin(buf[i + 2])]; };
        const mean = (L) => L.length < 6 ? null : [0, 1, 2].map(k => Math.round(L.reduce((a, c) => a + c[k], 0) / L.length)), face = pts.filter(q => q.nw * sg > 0.55), take = (u0, u1, vw = 0.16) => face.filter(q => q.c[0] >= u0 && q.c[0] < u1 && Math.abs(q.c[1] + 0.04) < vw).map(read).filter(Boolean);
        const isSkin = (c) => c && c[0] > c[2] * 1.08 && c[0] > 70 && c[0] - c[2] > 14 && c[0] >= c[1], o = out[S][sd] = { hand: mean(take(0.2, 0.5)) };
        // (across the cut: only where the arm above it is skin all the way round this face)
        const px = (u, v) => { w.copy(W0).addScaledVector(U, u * HL).addScaledVector(V, v * HL).applyMatrix4(Wm).project(cam); const x = Math.round((w.x * 0.5 + 0.5) * SZ), y = Math.round((w.y * 0.5 + 0.5) * SZ); if (x < 1 || y < 1 || x >= SZ - 1 || y >= SZ - 1) return null; const i = (y * SZ + x) * 4; if (buf[i + 1] > 240 && buf[i] < 20 && buf[i + 2] < 20) return null; return [lin(buf[i]), lin(buf[i + 1]), lin(buf[i + 2])]; };
        const grid = (u0, u1, vw) => { const L = []; for (let u = u0; u < u1; u += 0.011) for (let v = -vw; v <= vw; v += 0.022) { const c = px(u, v - 0.04); if (c) L.push(c); } return L; };      // (the picture read on a grid: a scan's forearm has few points of its own)
        const armL = grid(cut - 0.14, cut - 0.03, 0.16), nearL = grid(cut + 0.03, cut + 0.14, 0.16); if (armL.length >= 6 && armL.filter(isSkin).length >= armL.length * 0.9 && nearL.length >= 6) { o.arm = mean(armL); o.near = mean(nearL); o.step = Math.round(Math.hypot(...o.arm.map((x, k) => x - o.near[k]))); }
        // (along the hand: strips 0.05 wide from just past the cut to the knuckles; each against the two beside it, and the spread of brightness inside it)
        const strips = []; for (let u = Math.max(cut + 0.03, -0.3); u < 0.5; u += 0.05) { const L = take(u, u + 0.05); if (L.length >= 8) strips.push({ u, m: mean(L), sd: Math.sqrt(L.reduce((a, c) => a + ((c[0] + c[1] + c[2]) / 3 - L.reduce((b, d) => b + (d[0] + d[1] + d[2]) / 3, 0) / L.length) ** 2, 0) / L.length) }); }
        o.band = 0; o.bandAt = null; o.blotch = 0; for (let i = 0; i < strips.length; i++) { if (Math.round(strips[i].sd) > o.blotch) { o.blotch = Math.round(strips[i].sd); o.blotchAt = +strips[i].u.toFixed(2); } if (i > 0 && i < strips.length - 1) { const a = strips[i - 1].m, b2 = strips[i + 1].m, d = Math.round(Math.hypot(...strips[i].m.map((x, k) => x - (a[k] + b2[k]) / 2))); if (d > o.band) { o.band = d; o.bandAt = +strips[i].u.toFixed(2); } } }
        o.strips = strips.length; } } }
  finally { mesh.material = mat0; RS.scene.background = bg; for (const x of vis) x.visible = true; flat.dispose(); rt.dispose(); globalThis.__h2arms = 0; }
  return out;
}

export default async function () { const C = checker('tommyhands'), b = await launch();
  const sets = (kv) => `try { ${Object.entries(kv).map(([k, v]) => `sessionStorage.setItem('${k}', '${v}');`).join(' ')} } catch (e) {}`;      // (the switch: '1' on, '0' off, whatever the character's own default is: js/hands2.js)
  const run = async (init) => { const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(init); if (process.env.H2TUNE) await p.addInitScript('globalThis.__HANDS2_TUNE = ' + process.env.H2TUNE + ';');      // (H2TUNE='{"thumbOff":0.04}': a spec's pose numbers tried without making the files again, js/rig.js rebindDigits)
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const r = await p.evaluate(measure, { POSES, char: CHAR }); r.skin = await p.evaluate(skinLook, { char: CHAR, cuts: CUTS }); const errs = p.errors.slice(0, 3); await p.context().close(); return { r, errs }; };
  try {
    // ---- the switch off: his hands as they were (nothing changed for players)
    let skin0 = null;
    if (!OLD && ONLY !== 'guns') { const { r, errs } = await run(sets({ [SW]: 0 })); skin0 = r.skin; C.ok(!r.hands2 && !r.hand.L.hands2 && !r.hand.L.half, 'switch off: ' + NAME + ' should have the hands they had (' + JSON.stringify({ hands2: r.hands2, half: r.hand.L.half }) + ')'); C.ok(!errs.length, 'switch off: page errors ' + errs.join(' | ')); }
    // ---- the switch on: the live Tommy, then the layered one
    for (const [what, init] of ONLY === 'guns' ? [] : OLD ? [['old hands', sets({ [SW]: 0 })]] : [['live ' + NAME, sets({ [SW]: 1 })], ...(CHAR === 'tommy' ? [['layered Tommy', sets({ [SW]: 1, rs_tommylayers: 1, rs_rigall: 1 })]] : [])]) {
      const { r, errs } = await run(init), ok = (c, m) => C.ok(c, what + ': ' + m);
      if (DBG) { console.log(what, JSON.stringify({ hands2: r.hands2, layers: r.layers, hand: r.hand, limits: r.limits, hold: r.hold, nat: r.nat, web: r.web, nails: r.nails })); for (const [k, v] of Object.entries(r.poses)) console.log(' ', k, JSON.stringify(v)); }
      ok(!errs.length, 'page errors ' + errs.join(' | '));
      ok(r.hands2, 'the new hands should be on (geometry.userData.hands2)'); if (what === 'layered Tommy') ok(r.layers, 'should be the layered model');
      for (const S of ['L', 'R']) { const h = r.hand[S], t = (c, m) => ok(c, S + ' hand: ' + m);
        t(h.hands2 && h.half && h.lim, 'bound to the new joints, half-turn bones driven, limits on (' + JSON.stringify({ hands2: h.hands2, half: h.half, lim: h.lim }) + ')');
        t(h.openEdges === 0, 'the skin should be whole past the wrist (' + h.openEdges + ' open edges)');
        t(h.roleUsed === 15 && h.halfUsed === 15, 'each of the 15 joints\' bones and the 15 half-turn bones should carry skin (' + h.roleUsed + ', ' + h.halfUsed + ')');
        t(h.cmc[0] < 0.12 && h.cmc[1] > (CHAR === 'tommy' ? 0.12 : h.fingers.index.mcpV + 0.02), 'the thumb\'s base should be by the wrist on the thumb\'s edge (' + h.cmc + ' hand lengths; the first finger\'s knuckle ' + h.fingers.index.mcpV + ' across)');      // (across: from the wrist joint's own line, which isn't the hand's middle on every scan; Ronnie's first finger is 0.04 from it)
        for (const [fn, f] of Object.entries(h.fingers)) {
          t(f.webU != null && f.webU - f.mcpU > 0.07 && f.webU - f.mcpU < 0.16, fn + '\'s knuckle should be 7-16% of a hand back from its web (' + (f.webU == null ? 'no web known' : (f.webU - f.mcpU).toFixed(3)) + ')');
          t(f.seg[0] > f.seg[1] * 1.15 && f.seg[1] > f.seg[2] * 0.95 && f.seg[0] < f.seg[1] * 2.1, fn + '\'s bones should get shorter along it (the last, to the fingertip, no longer than the middle one) (' + f.seg + ')'); } }
      for (const fn of Object.keys(r.hand.L.fingers)) { const a = r.hand.L.fingers[fn].len, c = r.hand.R.fingers[fn].len; ok(Math.abs(a - c) / a < 0.02, fn + ': the two hands\' fingers should be the same length (' + a + ' / ' + c + ' m)'); }
      const K = Math.max(1, r.HL / 0.1482);      // (the limits in millimetres were set on Tommy's hand, 148 mm long: a bigger hand's are as much bigger)
      // (a shut fist's first fingertip lies under the thumb's base (its ball and first bone), where a real hand's skin
      // gives. On a grown hand the thumb's base is nearer the first finger's line than Tommy's and the two skins cross
      // there, hidden inside the fist (Ben's by 5 to 8 mm, whatever the thumb's place or the finger's bend: tried
      // 2.31.4xx): allowed to 4.5% of the hand's length. Tommy's stay inside his own 3 mm)
      const PAD = CHAR === 'tommy' ? 3 : 45 * r.HL;
      for (const [name, rec] of Object.entries(r.poses)) for (const S of ['L', 'R']) { const x = rec[S], t = (c, m) => ok(c, name + ' ' + S + ': ' + m);
        t(x.pen <= 3 * K, 'a digit goes ' + x.pen + ' mm into another (' + x.penAt + ', an eighth of the way each step)');
        t(x.pad <= PAD, 'a fingertip goes ' + x.pad + ' mm into the thumb\'s base (' + x.padAt + '; ' + PAD.toFixed(1) + ' allowed)');
        t(x.palm <= 4.5 * K, 'a finger goes ' + x.palm + ' mm under the palm\'s face');
        t(x.twin <= 0.3 * K, 'points that share a place come ' + x.twin + ' mm apart (a gap at the wrist or a seam)');
        t(x.stretch99 <= 2.8 && x.stretch <= 22 * K, 'skin stretched (' + x.stretch99 + ' times at the 99.5th centile; the longest edge stretched to twice its length or more is ' + x.stretch + ' mm)');
        t(x.leak <= 4 * K, 'a finger left open moved ' + x.leak + ' mm with the others (its neighbours\' drag off: only the web\'s share)');
        t(x.palmMove <= 1 * K, 'the palm back from the knuckles (but for the ball of the thumb) moved ' + x.palmMove + ' mm');
        x.vol.forEach((v, d) => { if (d > 0) t(v > 0.8 && v < 1.15, 'finger ' + d + ' keeps ' + v + ' of its volume bent'); });
        x.cover.forEach((cv, q) => t(cv[0] < 16 * K && cv[1] > 2.5 && cv[1] < 14 * K, 'bent finger ' + (q + 1) + ': skin ' + cv[0] + ' mm from its knuckle and ' + cv[1] + ' mm from its middle joint')); }
      if (r.spec) for (const S of ['L', 'R']) { const L = r.spec, ov = r.limits.over[S], bk = r.limits.back[S];
        for (let j = 0; j < 15; j++) { const d = Math.floor(j / 3), sg = j % 3, lim = j === 0 ? [0, L.thumb[0]] : d === 0 ? L.thumb[sg] : L.finger[sg];
          ok(ov[j] <= lim[1] + 1 && bk[j] >= lim[0] - 1 && ov[j] >= lim[0] - 1 && bk[j] <= lim[1] + 1 && (j < 3 || (ov[j] >= lim[1] - 2 && bk[j] <= lim[0] + 2)), S + ' joint ' + j + ' should stop at its limit, asked for three fists / bent back three times as far (' + ov[j] + ', ' + bk[j] + ' of ' + lim[0] + '..' + lim[1] + ' degrees)'); } }
      else ok(false, 'no joint limits on the hand');
      // (round 2: natural, still and in motion)
      for (const S of ['L', 'R']) { const n = (r.nat || {})[S] || {}, t = (c, m) => ok(c, S + ' hand: ' + m), rs = n.rest || [];
        const fj = [1, 2, 3, 4].map(d => [rs[d * 3], rs[d * 3 + 1], rs[d * 3 + 2]]), sum = fj.map(a => a[0] + a[1] + a[2]);
        t(fj.every(a => a[0] >= 14 && a[0] <= 38 && a[1] >= 18 && a[1] <= 40 && a[2] >= 8 && a[2] <= 24), 'at rest each finger should be curled a little at every joint (' + JSON.stringify(fj) + ' degrees)');
        t(sum[0] < sum[1] && sum[1] < sum[2] && sum[2] < sum[3], 'at rest the fingers should curl more towards the little one (' + sum + ')');
        t(n.restThumb < n.openThumb - 4 && n.restThumb < 34 * K, 'at rest the thumb should lie in beside the first finger (' + n.restThumb + ' mm from it; ' + n.openThumb + ' open)');
        t(n.up <= 6, 'thumbs up: the thumb should stand along the forearm\'s line (' + n.up + ' degrees off it, ' + n.upAcross + ' of them out to the side)');
        t(n.arc && n.arc.most <= 0.2 && n.arc.last <= 0.12, 'closing a fist the thumb should come round in one even arc, not snap across (' + JSON.stringify(n.arc) + ': the most of its way in one sixteenth, and in the last)');
        t(n.wrap && n.wrap[0] <= 30 * K && n.wrap[1] <= 24 * K, 'a fist\'s thumb should end over the first and middle fingers (' + n.wrap + ' mm from their middle bones)');
        t(n.drag && n.drag[0] >= 4 && n.drag[0] <= 0.45 * n.drag[2] && n.drag[1] <= 1, 'the little finger bent alone should bring the ring finger a little and the first finger not at all (' + n.drag + ' mm: ring, first, little)'); }
      // (the web between the thumb and the first finger: one hollow curve, no tooth by the knuckle and no hole under it)
      for (const S of ['L', 'R']) { const w = (r.web || {})[S] || {}, bad = Object.entries(w).filter(([, x]) => x.back > 3 || x.pocket > 6).map(([k, x]) => k + ': ' + (x.back * 0.74).toFixed(1) + ' mm back in, a hole of ' + x.pocket + ' squares');
        ok(Object.keys(w).length >= 7 && !bad.length, S + ' hand: the skin between the thumb and the first finger should be one hollow curve from the knuckle down, with nothing poking out past it and no hole under it (' + (bad.join('; ') || 'not measured') + ')'); }
      { const want = ['thumb', 'index', 'middle', 'ring', 'little'].flatMap(d => ['L', 'R'].map(s2 => s2 + d)), got = r.nails || {};
        ok(want.every(k => got[k] === 1) && Object.keys(got).length === 10, 'a fingernail on each of the ten digits, each a closed piece on its end bone (' + JSON.stringify(got) + ')');
        ok(r.colours, 'the new skin should carry its own colours (no picture pieces lit differently)'); }
      // (the skin as it's drawn: still theirs, one arm across the cut, no bands or blotches along the hand)
      if (!OLD) for (const S of ['L', 'R']) for (const sd of ['back', 'palm']) { const k = r.skin && r.skin[S] && r.skin[S][sd], k0 = skin0 && skin0[S] && skin0[S][sd], t = (c, m) => ok(c, S + ' hand, ' + sd + ': ' + m);
        if (!k || !k.hand) { t(false, 'the skin could not be looked at (' + JSON.stringify(k) + ')'); continue; }
        if (DBG) console.log(what, S, sd, JSON.stringify(k), 'old', JSON.stringify(k0));
        if (k0 && k0.hand) { const d = k.hand.map((x, q) => x / Math.max(1, k0.hand[q])); t(d.every(x => x > 0.74 && x < 1.3) && Math.max(...d) / Math.min(...d) < 1.22, 'the new skin should be the colour of their own hand (' + k.hand + ' against the old hand\'s ' + k0.hand + ')'); }
        if (k.arm) { const lim = Math.max(20, Math.min(34, (k0 && k0.step || 0) + 6)); t(k.step <= lim, 'no step in colour across the cut on a bare forearm (the forearm ' + k.arm + ', the new skin beside it ' + k.near + ': ' + k.step + ' apart; their own scan steps ' + (k0 && k0.step != null ? k0.step : '?') + ' there, so ' + lim + ' allowed)'); }
        t(k.band <= 12, 'no band of another colour along the hand (a strip ' + k.band + ' off the strips either side of it, at u ' + k.bandAt + ')');
        { const lim = Math.max(6, Math.min(16, (k0 && k0.blotch || 0) + 3)); t(k.blotch <= lim, 'no blotches (the skin\'s brightness varies by ' + k.blotch + ' within a strip, at u ' + k.blotchAt + '; their own scan\'s ' + (k0 ? k0.blotch : '?') + ', so ' + lim + ' allowed)'); } }
      ok(r.hold && r.hold.held && r.hold.parts && r.hold.off < 0.02, 'a held pint: the hold reaches the hand as fitted, on a model with the half-turn bones (' + JSON.stringify(r.hold) + ')');
    }
    // ---- a gun's front held, in his own arms and as the others see him (Search & Destroy, the switch on)
    // (the others' gun holds are fitted by the guns' own files, for hands that size: theirs run when asked, ONLY=guns)
    if (!OLD && ONLY !== 'hands' && (CHAR === 'tommy' || ONLY === 'guns')) { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.addInitScript(`try { sessionStorage.setItem('${SW}', '1'); localStorage.setItem('rs_mp_char', '${CHAR}'); localStorage.removeItem('rs_fpfits1'); } catch (e) {}`);
      await startGame(p, { place: 'garden', mode: 'snd' });
      const LONG = ['cheese', 'baguette', 'beans'], GL = (process.env.TH_GUNS || [...LONG, 'brown', 'ketchup'].join(',')).split(','), mine = await gunsMine(p, GL, onGun.toString()), seen = await gunsSeen(p, GL, onGun.toString());
      if (DBG) for (const [k, v] of [['mine', mine], ['seen', seen]]) for (const [g, o] of Object.entries(v)) console.log(k, g, JSON.stringify({ ...o, wristAt: undefined, turn: undefined }));
      for (const [who, R] of [['his own arms', mine], ['as others see him', seen]]) for (const [g, o] of Object.entries(R)) { const t = (c, m) => C.ok(c, who + ', ' + g + ': ' + m), F = Object.entries(o.fingers), long = LONG.includes(g);
        t(o.half, 'should be the new hands' + (o.ch && o.ch !== CHAR ? ' (the arms are ' + o.ch + '\'s)' : ''));
        t(F.every(([, f]) => f.thru === 0) && o.thumb.thru === 0, 'no finger should go through the gun (' + F.map(([k, f]) => k + ' ' + f.thru).join(', ') + ', thumb ' + o.thumb.thru + ' crossings)');
        // (a pistol: the left hand's fingers round the front of the right hand's on the grip, or on the grip itself: on one or
        // the other, through neither)
        if (g === 'ketchup') { t(F.every(([, f]) => f.tip <= 12 || f.near <= 20), 'every finger should be on the gun or on the other hand\'s fingers (' + F.map(([k, f]) => k + ' ' + f.tip + '/' + f.near).join(', ') + ' mm off the gun / from the other hand\'s finger bones)');
          t(F.every(([, f]) => f.near >= 9) && o.thumb.near >= 9, 'no finger should go through the other hand\'s fingers (' + F.map(([k, f]) => k + ' ' + f.near).join(', ') + ', thumb ' + o.thumb.near + ' mm from their bones)');
          t(F.every(([, f]) => f.flex >= 70), 'the fingers should be wrapped round (' + F.map(([k, f]) => k + ' bent ' + f.flex).join(', ') + ' deg)');
          // (a normal two-handed hold, compact from every side. 2.31.445's cup was loose: its knuckles bent 11-40 deg, so the
          // fingers ran long and straight up the side and past the gun (joints 25-79 mm off everything, the hand 79-113 mm long
          // along the barrel) and the thumb floated 43 mm off the frame)
          t(F.every(([, f]) => f.kn >= 55), 'the fingers should be curled over at the knuckle (' + F.map(([k, f]) => k + ' ' + f.kn).join(', ') + ' deg)');
          t(F.every(([, f]) => f.off <= 26), 'every finger joint should lie on the gun or on the other hand\'s fingers (the furthest: ' + F.map(([k, f]) => k + ' ' + f.off).join(', ') + ' mm off them)');
          t(o.thumb.tip <= 14 && o.thumb.fwd >= 20, 'the thumb should lie forward along the frame, touching it (its tip ' + o.thumb.tip + ' mm off the gun, ' + o.thumb.fwd + ' mm in front of its base)');
          t(o.span[2] <= 60, 'the hand should be compact (' + o.span[2] + ' mm long along the barrel)'); }
        else t(F.every(([, f]) => f.tip <= 12), 'every fingertip should be on the gun (' + F.map(([k, f]) => k + ' ' + f.tip).join(', ') + ' mm off it)');
        // (a long gun: the fingers together up its far side, their tips no further apart than their knuckles are and a little: a
        // cradle's fan was 24-26 mm from tip to tip)
        if (long) { const zz = ['index', 'middle', 'ring'].map(k => o.fingers[k].z), sp = [Math.abs(zz[0] - zz[1]), Math.abs(zz[1] - zz[2])];
          t(sp[0] <= 20 && sp[1] <= 22, 'the fingers should be together (their tips ' + sp.join(' and ') + ' mm apart)'); t(F.every(([, f]) => f.flex >= 70 && f.up >= 30 && f.x > 0), 'the fingers should be curled up round the far side (' + F.map(([k, f]) => k + ': bent ' + f.flex + ' deg, its tip ' + f.up + ' mm above its knuckle, ' + f.x + ' mm across') .join('; ') + ')');
          t(o.thumb.x < 0 && o.thumb.up >= 20 && o.thumb.tip <= 16, 'the thumb should lie up the near side (' + JSON.stringify(o.thumb) + ')'); }
        else if (g !== 'ketchup') t(F.every(([, f]) => f.flex >= 90), 'the front grip should be in the fist (' + F.map(([k, f]) => k + ' bent ' + f.flex).join(', ') + ' deg)');
        if (R === seen) { t(o.fit, 'the hold should be the one fitted to the gun'); t(o.off <= 6 && o.turnOff <= 4, 'the wrist should be where the hold has it (' + o.off + ' mm off, turned ' + o.turnOff + ' deg off)'); t(o.bend <= 60, 'the wrist bent ' + o.bend + ' deg'); } }
      C.ok(!p.errors.length, 'guns: page errors ' + p.errors.slice(0, 3).join(' | ')); await p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
