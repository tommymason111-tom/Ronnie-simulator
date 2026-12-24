// WHAT STANDS OFF A GUN IN A MATE'S CAMO (js/camoaddons.js; the owner, 2026-12-24: hairlines, glasses, webs), all sixteen on all
// thirteen guns:
//   shapes  in the guns' studio page: under 1,500 triangles and one more draw, no new shader, nothing over the line of the
//           sights, clear of the magazine all the way through a reload (js/weapons/anim.js moves it), not drawn at the furthest
//           level of detail, no two the same, and let go of when the gun's done with
//   hands   in a real round of Search & Destroy in the pub, upright phone: on your own gun as you hold it, neither hand goes
//           through one (a few points of one just touching a finger are let off, and three of them a magazine: it's looked at to 5 mm), and aiming builds no shader
// CA= picks the parts (default both); GUNS= / CAMOS= fewer of either
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const PARTS = (process.env.CA || 'shapes,hands').split(','), few = (k) => (process.env[k] || '').split(',').filter(Boolean), MAX = 1500, TOUCH = 12;

async function shapes(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.goto('http://game.local/tools/weapons/studio.html'); await p.waitForFunction(() => window.studioReady, null, { timeout: 60000 });
  const r = await p.evaluate(async ([GS, CS]) => {
    const T = await import('three'), { GUNS, newGun } = await import('/js/sndkit.js'), B = await import('/js/camoaddons.js'), K = await import('/js/camos.js'), { poseGun } = await import('/js/weapons/anim.js'), out = { bad: [], none: [], n: 0, most: 0, slow: 0, near: [] };
    const mates = K.CAMOS.filter(c => c.who).map(c => c.id), guns = GUNS.filter(g => !GS.length || GS.includes(g.id)); for (const c of K.CAMOS) if (B.hasAddon(c.id) !== !!c.who) out.none.push(c.id); for (const g of GUNS) if (!B.AT[g.id]) out.none.push(g.id);
    const V = new T.Vector3(), M = new T.Matrix4(), inv = new T.Matrix4();
    for (const G of guns) { const g = newGun(G.id), U = g.userData, P = U.parts, m = U.model, on = P[B.addonOn(G.id)], seen = new Set();
      // (the magazine as 5 mm cubes wherever there's any of it, and where it is a frame at a time through a reload; a revolver's loader too)
      const cubes = new Set(), key3 = (x, y, z) => Math.floor(x * 200) + ',' + Math.floor(y * 200) + ',' + Math.floor(z * 200), path = [], ta = new T.Vector3(), tb = new T.Vector3(), tc = new T.Vector3();
      if (P.mag) P.mag.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < (ix ? ix.count : pa.count); i += 3) { const [q, u, w] = [0, 1, 2].map(k => ix ? ix.getX(i + k) : i + k); ta.fromBufferAttribute(pa, q); tb.fromBufferAttribute(pa, u).sub(ta); tc.fromBufferAttribute(pa, w).sub(ta); const n = Math.ceil(Math.max(tb.length(), tc.length(), tb.distanceTo(tc)) / 0.003) + 1;
        for (let j = 0; j <= n; j++) for (let k = 0; k <= n - j; k++) cubes.add(key3(ta.x + (tb.x * j + tc.x * k) / n, ta.y + (tb.y * j + tc.y * k) / n, ta.z + (tb.z * j + tc.z * k) / n)); } });
      for (let f = 0; f <= 1.0001; f += 0.02) { poseGun(g, G, { rl: { k: G.rtype || 'mag', t0: 0, T: 1, pre: 0.15, n: 3, per: 0.22 }, cyc: null, lastShot: -9, mag: G.mag, spinK: 0 }, f); g.updateMatrixWorld(true); if (P.mag && P.mag.visible) path.push([inv.copy(P.mag.matrixWorld).invert().clone(), on.matrixWorld.clone()]); }
      for (const id of mates) { if (CS.length && !CS.includes(id)) continue; const geo = B.addonGeo(id, G.id, m), A = geo.attributes, X = A.position.array, w = `${id} on ${G.id}`; out.n++; out.most = Math.max(out.most, geo.index ? geo.index.count / 3 : X.length / 9);
        if ([...X].some(v => !isFinite(v)) || [...A.normal.array].some(v => !isFinite(v))) out.bad.push(`${w}: broken corners`); if (!X.length) out.bad.push(`${w}: nothing there`); const key = [X.length, ...X.slice(0, 30)].join(); if (seen.has(key)) out.bad.push(`${w}: the same as another's`); seen.add(key);
        if (!['sausage', 'xbow'].includes(G.id)) { let hi = 0; for (let i = 0; i < X.length; i += 3) if (Math.abs(X[i]) < 0.012) hi = Math.max(hi, X[i + 1] - m.sight.y); if (hi > 0.0002) out.bad.push(`${w}: ${(hi * 1000).toFixed(1)} mm over the sights`); }
        let most = 0; for (const [a, c] of path) { M.multiplyMatrices(a, c); let n = 0; for (let i = 0; i < X.length; i += 3) { V.set(X[i], X[i + 1], X[i + 2]).applyMatrix4(M); if (cubes.has(key3(V.x, V.y, V.z))) n++; } most = Math.max(most, n); } if (most > 3) out.bad.push(`${w}: ${most} points in the way of the magazine`); geo.dispose(); } }
    // on a gun: one more draw, the guns' own shader; gone at the furthest level; the last to take it off lets it go
    const R = new T.WebGLRenderer(), sc = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.01, 100); sc.add(new T.HemisphereLight()); const g = newGun('monstor'), h = newGun('monstor'); sc.add(g); const at = (d) => { cam.position.set(0, 0.1, d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); R.render(sc, cam); R.render(sc, cam); return R.info.render.calls; };
    const n0 = at(0.6), far0 = at(40); K.wearCamo(g, 'tall'); K.wearCamo(h, 'tall'); await g.userData.dressed; await h.userData.dressed; const n1 = at(0.6), far1 = at(40), q = R.info.programs.length; K.wearCamo(g, 'turkey'); await g.userData.dressed; const n2 = at(0.6);
    out.wear = { n0, n1, n2, far0, far1, q, q2: R.info.programs.length, on: B.addonsOn().map(x => x[0] + ' ' + x[1]).sort().join() }; K.wearCamo(g, null); K.wearCamo(h, null); out.wear.off = [at(0.6), B.addonsOn().length, !!g.userData.addon]; R.dispose(); return out; }, [few('GUNS'), few('CAMOS')]);
  console.log(`  ${r.n} of them, the biggest ${r.most} triangles; worn: ${JSON.stringify(r.wear)}`); const W = r.wear;
  C.ok(!r.none.length, `every mate's camo has something on it, on every gun, and the metals don't: ${r.none}`); C.ok(r.most <= MAX, `${r.most} triangles: over ${MAX}`); C.ok(!r.bad.length, `${r.bad.length} wrong: ${r.bad.slice(0, 12).join(' | ')}`);
  C.ok(W.n1 === W.n0 + 1 && W.n2 === W.n0 + 1, `it should be one more draw: ${JSON.stringify(W)}`); C.ok(W.far1 === W.far0, 'it\'s still drawn when the gun\'s far off'); C.ok(W.q2 === W.q && W.q <= 1, `a new shader for it: ${W.q} then ${W.q2}`); C.ok(W.on === 'tall:monstor 1,turkey:monstor 1' && W.off[0] === W.n0 && !W.off[1] && !W.off[2], `not let go of: ${JSON.stringify(W)}`);
  C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}

async function hands(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'snd' });
  const r = await p.evaluate(async ([GS, CS]) => {
    const B = await import('/js/camoaddons.js'), K = await import('/js/camos.js'), { GUNS } = await import('/js/sndkit.js'), T = RS.THREE, out = { touch: [], held: 0, built: [] }; RS.fpArms.hush = null; RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0;
    for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(0.2, 1 / 10); if (s.closePicker) s.closePicker(true); } if (s.H) s.H.ends = s.clock + 900; s.botsFrozen = true; const mates = K.CAMOS.filter(c => c.who && (!CS.length || CS.includes(c.id))).map(c => c.id), v = new T.Vector3(), inv = new T.Matrix4();
    for (const { id: g } of GUNS) { if (GS.length && !GS.includes(g)) continue; s.giveGun(g, undefined, undefined, true); s.my.drawEnd = 0; for (let k = 0; k < 90 && !(s.vm && s.vm.userData.gun === g && s.vm.userData.fpOn && !RS.fpArms.pending); k++) { RS.sim(1 / 30); await new Promise(q => setTimeout(q, 15)); } for (let k = 0; k < 8; k++) { s.my.ads = false; s.my.adsK = 0; RS.sim(1 / 30); }
      const G = s.vm.userData.g, m = RS.fpArms.body.mesh; if (!G || !s.vm.userData.fpOn) continue; out.held++; G.updateMatrixWorld(true); inv.copy(G.matrixWorld).invert(); RS.fpArms.root.updateMatrixWorld(true); m.skeleton.update(); const H = []; for (const i of new Set(m.geometry.index.array)) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.z < 0.12 && v.y > -0.12) H.push(v.x, v.y, v.z); }
      for (const id of mates) { const geo = B.addonGeo(id, g, G.userData.model), P = geo.attributes.position.array; let c = 0; for (let i = 0; i < P.length; i += 3) for (let j = 0; j < H.length; j += 3) if (Math.abs(H[j] - P[i]) < 0.0035 && Math.abs(H[j + 1] - P[i + 1]) < 0.0035 && Math.abs(H[j + 2] - P[i + 2]) < 0.0035) { c++; break; } if (c) out.touch.push([`${id} on ${g}`, c]); geo.dispose(); } }
    // (one worn, and aimed: nothing's built for it)
    RS.draw(); const G = s.vm.userData.g; K.wearCamo(G, null); RS.draw(); const q = RS.renderer.info.programs.length; K.wearCamo(G, 'unbox'); await G.userData.dressed; RS.draw(); s.my.ads = true; for (let k = 0; k < 20; k++) { s.my.adsK = 1; RS.sim(1 / 30); } RS.draw(); out.built = [q, RS.renderer.info.programs.length, !!(G.userData.addon && G.userData.addon.visible)]; return out; }, [few('GUNS'), few('CAMOS')]);
  console.log(`  held ${r.held} guns; touching a hand: ${r.touch.map(x => x.join(' ')).join(', ') || 'none'}; shaders ${r.built}`); const over = r.touch.filter(x => x[1] > TOUCH);
  C.ok(r.held === (few('GUNS').length || 13), `only ${r.held} guns were held`); C.ok(!over.length, `through a hand: ${over.map(x => x.join(': ')).join(', ')}`); C.ok(r.built[0] === r.built[1] && r.built[2], `wearing one in a match: shaders ${r.built[0]} then ${r.built[1]}, there ${r.built[2]}`);
  C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}

export default async function () { const C = checker('camoaddons'), b = await launch(); try { if (PARTS.includes('shapes')) await shapes(C, b); if (PARTS.includes('hands')) await hands(C, b); } finally { await b.close(); } return C.fails; }
