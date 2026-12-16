// TOMMY IN LAYERS (tools/rig/layers.py, js/layers.js; sessionStorage rs_tommylayers = '1'): on a phone, his slim body,
// his T-shirt and his overshirt are three meshes on one skeleton, his arms hang at his sides at rest, and as he walks,
// runs and turns round the layers stay in order with a gap between them and the clothes swing a little on their own:
//  - one skeleton: the shirt and the overshirt are skinned to the body's own skeleton (the same bones, the cloth springs
//    among them), and nothing else loads for him (switch off: the model everyone has now, no layers)
//  - his arms at rest come from the model (rig.rest): upper arms within 15 degrees of straight down, elbows nearly
//    straight, hands below his belt line (live code held them 53-58 degrees out, elbows bent 38-48)
//  - the gaps: round his torso (2cm x 15 degree sectors, in the torso's own frame) the T-shirt is outside his body and
//    the overshirt outside the T-shirt, in every sampled frame of a walk, a run and a turn round (their smallest gap,
//    and the second centile, which a stray point can't decide)
//  - the clothes move on their own: the overshirt's springs lag behind him running and turning
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () { const C = checker('tommylayers'), b = await launch();
  try {
    // ---- switch off: his model as it is now
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); } catch (e) {} });
      await startGame(p, { place: 'grid', mode: 'roam', dev: true });
      const off = await p.evaluate(async () => { const t = RS.tommy; for (let i = 0; i < 300 && !t.rag.modelLoaded; i++) await new Promise(r => setTimeout(r, 100)); return { layers: !!t.rag.layers, rest: !!t.rag.rest, n: t.rag.group.children.filter(o => o.isSkinnedMesh).length }; });
      C.ok(!off.layers && !off.rest && off.n === 1, 'switch off: Tommy should be the one-mesh model (' + JSON.stringify(off) + ')');
      await p.context().close(); }
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_tommylayers', '1'); } catch (e) {} });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const ok = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const t = RS.tommy;
      for (let i = 0; i < 300 && !t.rag.modelLoaded; i++) await new Promise(res => setTimeout(res, 100));
      for (let i = 0; i < 200 && !t.rag.clips; i++) await new Promise(res => setTimeout(res, 50));
      for (const c of RS.cast) if (c !== t && c.rag) { c.active = false; c.rag.placeAt(30, 30, 0); }
      window.__L = await import('./js/layers.js');
      return !!(t.rag.modelLoaded && t.rag.layers); });
    C.ok(ok, 'Tommy in layers never loaded');
    if (!ok) return C.fails;
    const res = await p.evaluate((DBG) => {
      const T = RS.THREE, tom = RS.tommy, r = tom.rag, body = r.mesh, sk = body.skeleton, names = sk.bones.map(b => b.name), L = window.__L;
      let sd = 777; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const [shirt, over] = ['shirt', 'overshirt'].map(n => r.layers.meshes.find(m => m.userData.layer === n));
      const out = { skel: [shirt, over].every(m => m && m.skeleton === sk && m.geometry.attributes.skinIndex), bones: sk.bones.length,
        springs: (r.rig.skin && r.rig.skin.iSpring) ? Array.from(r.rig.skin.iSpring).filter(j => /^cloth_/.test(names[r.rig.skin.ND + j])).length : 0,
        tris: { body: body.geometry.index.count / 3, shirt: shirt.geometry.index.count / 3, overshirt: over.geometry.index.count / 3 } };
      // every bone a cloth point hangs from is one of the body's
      out.maxIdx = Math.max(...[shirt, over].map(m => { const a = m.geometry.attributes.skinIndex; let mx = 0; for (let i = 0; i < a.count * 4; i++) mx = Math.max(mx, a.array[i]); return mx; }));
      const dt = 1 / 60, coarse = r.rig.coarse, TOR = /^(hips|chest|spine_0\d|neck|clavicle_[lr])$/;
      const reset = (x, z, yaw) => { tom.active = false; tom.attacks = false; tom.tripping = 0; tom.state = 'idle'; tom.stateT = 0; tom.faceYaw = yaw; r.setMode('anim'); r.placeAt(x, z, yaw); r.moveVel.set(0, 0, 0); tom.path = null; };
      const step = (n) => { for (let i = 0; i < n; i++) { RS.player.rig.position.set(r.root.x + 8, 0, r.root.z + 8); tom.nextMove = 1e9; tom.speakT = 0; RS.sim(dt, dt); } r.group.updateMatrixWorld(true); sk.update(); };
      // ---- arms at rest
      reset(0, 0, 0); step(150);
      { const J = { shoulder: [0.18, 1.34, -0.005], elbow: [0.37, 1.316, -0.03], wrist: [0.58, 1.333, -0.002] };
        const M = (n) => new T.Matrix4().copy(sk.bones[names.indexOf(n)].matrixWorld).multiply(sk.boneInverses[names.indexOf(n)]);
        const pt = (n, j, s) => new T.Vector3(j[0] * s, j[1], j[2]).applyMatrix4(M(n));
        out.arms = ['l', 'r'].map((S, i) => { const s = i ? -1 : 1, sh = pt('upperarm_' + S, J.shoulder, s), el = pt('upperarm_' + S, J.elbow, s), wr = pt('forearm_' + S, J.wrist, s);
          const ua = el.clone().sub(sh).normalize(), fa = wr.clone().sub(pt('forearm_' + S, J.elbow, s)).normalize();
          return { down: +(ua.angleTo(new T.Vector3(0, -1, 0)) * 57.3).toFixed(1), elbow: +(ua.angleTo(fa) * 57.3).toFixed(1), wristY: +wr.y.toFixed(3) }; }); }
      // ---- the layers' gaps round his torso, in the torso's own frame (chest above the waist, hips below)
      const drvOf = (g, v) => { const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(v, k); if (w > bw) { bw = w; bk = SI.getComponent(v, k); } } return names[coarse[bk]] || ''; };
      // (each point measured in the frame of the torso bone it hangs off most, and compared only with points in that
      // frame: the hips', a spine bone's or the chest's)
      const FR = ['hips', 'spine_01', 'spine_02', 'spine_03', 'chest'].filter(n => names.includes(n)), FI = FR.map(n => names.indexOf(n));
      const frameOf = (g, v) => { const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, acc = new Float32Array(FR.length); for (let k = 0; k < 4; k++) { const d = names[coarse[SI.getComponent(v, k)]], f = FR.indexOf(d); if (f >= 0) acc[f] += SW.getComponent(v, k); } let b = -1, bw = 0.2; acc.forEach((w, i) => { if (w > bw) { bw = w; b = i; } }); return b; };
      const sel = (m, cloth) => { const g = m.geometry, P = g.attributes.position, H = g.attributes.aHome, o = [];
        for (let v = 0; v < P.count; v++) { const y = P.getY(v); if (y < 0.9 || y > 1.3) continue; if (cloth ? H.getX(v) < 0.85 : !TOR.test(drvOf(g, v))) continue; const f = frameOf(g, v); if (f >= 0) o.push([v, f]); } return o; };
      const SET = [[body, sel(body, false), false], [shirt, sel(shirt, true), true], [over, sel(over, true), true]];
      const _M = FR.map(() => new T.Matrix4()), _v = new T.Vector3(), _q = new T.Vector3(), _C = new T.Matrix4(), _H = new T.Matrix4();
      const inv = (b, o) => o.copy(body.bindMatrixInverse).multiply(sk.bones[b].matrixWorld).multiply(sk.boneInverses[b]).multiply(body.bindMatrix).invert();
      const NA = 24, Y0 = 0.94, DY = 0.02, NY = 14, gaps = { bodyShirt: [], shirtOver: [], dbg: DBG ? [] : null };
      // (the T-shirt over his body: in each 2cm x 15 degree sector of his torso, in the frame of the bone it hangs off, the
      // T-shirt's innermost point against the body's 90th centile out (his own skin, not a stray point of it); the
      // overshirt over the T-shirt: each overshirt point against the T-shirt point nearest the line out through it from
      // his middle (within 1cm of it, 3cm away at most), paired afresh every frame, the gap along that line)
      const pos = new Map(), CELL = 0.03, ck = (p) => Math.floor(p.x / CELL) + ',' + Math.floor(p.y / CELL) + ',' + Math.floor(p.z / CELL), _o = new T.Vector3(), _t = new T.Vector3(), _n = new T.Vector3();
      const measure = (W) => { FI.forEach((b, i) => inv(b, _M[i])); const R = [new Map(), new Map()];
        SET.forEach(([m, vs, cloth], li) => { const X = new Float32Array(m.geometry.attributes.position.count * 3); pos.set(li, X);
          for (const [v, f] of vs) { if (cloth) L.clothAt(r, m, v, _v); else m.getVertexPosition(v, _v); X[v * 3] = _v.x; X[v * 3 + 1] = _v.y; X[v * 3 + 2] = _v.z; if (li === 2) continue; _q.copy(_v).applyMatrix4(_M[f]);
            const iy = Math.floor((_q.y - Y0) / DY); if (iy < 0 || iy >= NY) continue; const dx = _q.x - 0.006, dz = _q.z, ia = Math.floor(((Math.atan2(dz, dx) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * NA), key = f * 10000 + iy * NA + ia;
            const a = R[li].get(key) || []; a.push(Math.hypot(dx, dz)); R[li].set(key, a); } });
        const q = (a, f) => { a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(f * a.length))]; };
        for (const [key, rb] of R[0]) { const rs = R[1].get(key); if (rs && rb.length > 2) W.bodyShirt.push(q(rs, 0) - q(rb, 0.9)); }
        const XS = pos.get(1), XO = pos.get(2), grid = new Map();
        for (const [v] of SET[1][1]) { _t.fromArray(XS, v * 3); const kk = ck(_t); (grid.get(kk) || grid.set(kk, []).get(kk)).push(v); }
        for (const [v, f] of SET[2][1]) { _o.fromArray(XO, v * 3); _q.copy(_o).applyMatrix4(_M[f]); if (_q.y < Y0 || _q.y > Y0 + NY * DY) continue;
          const cx = Math.floor(_o.x / CELL), cy = Math.floor(_o.y / CELL), cz = Math.floor(_o.z / CELL); let best = 0.01, bg = null;
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let kz = -1; kz <= 1; kz++) for (const w of grid.get((cx + i) + ',' + (cy + j) + ',' + (cz + kz)) || []) {
            _t.fromArray(XS, w * 3); if (_t.distanceToSquared(_o) > 0.0009) continue; _t.applyMatrix4(_M[f]); _n.set(_t.x - 0.006, 0, _t.z).normalize();
            const d = _v.copy(_q).sub(_t), g = d.dot(_n), lat = d.addScaledVector(_n, -g).length(); if (lat < best) { best = lat; bg = g; } }
          if (bg !== null) { W.shirtOver.push(bg); if (W.dbg && bg < -0.008) W.dbg.push([FR[f], +_q.y.toFixed(2), Math.round(Math.atan2(_q.z, _q.x - 0.006) * 57.3), +(bg * 100).toFixed(1), v, over.geometry.userData.under[v]]); } } };
      const bindW = { bodyShirt: [], shirtOver: [], dbg: DBG ? [] : null }; measure(bindW); if (DBG) out.dbg = bindW.dbg.sort((a, b) => a[3] - b[3]).slice(0, 30);
      // ---- moving: walk, run, turn round; the springs' lag too
      const k = r.rig.skin, springIx = Array.from(k.iSpring).filter(j => /^cloth_/.test(names[k.ND + j])); let lag = 0;
            // (a spring's lag: where it is (k.local, after syncSkin) against where its drivers put it (k.sp.pt))
      const lagNow2 = () => { for (const j of springIx) { const si = k.spring[j] * 3, o = j * 12; lag = Math.max(lag, Math.hypot(k.sp.pt[si] - k.local[o + 9], k.sp.pt[si + 1] - k.local[o + 10], k.sp.pt[si + 2] - k.local[o + 11])); } };
      reset(0, -12, 0); tom.goTo(0, 25, 1.3); for (let i = 0; i < 8; i++) { step(15); measure(gaps); lagNow2(); }
      tom.goTo(0, 25, 4.2); for (let i = 0; i < 8; i++) { step(12); measure(gaps); lagNow2(); }
      tom.goTo(0, -25, 3.9); for (let i = 0; i < 10; i++) { step(8); measure(gaps); lagNow2(); }
      const st = (a) => { const s = a.slice().sort((x, y) => x - y); return { min: +(s[0] * 100).toFixed(2), p2: +(s[Math.floor(s.length * 0.02)] * 100).toFixed(2), n: s.length }; };
      out.rest = { bodyShirt: st(bindW.bodyShirt), shirtOver: st(bindW.shirtOver) };
      out.moving = { bodyShirt: st(gaps.bodyShirt), shirtOver: st(gaps.shirtOver) }; out.lagCm = +(lag * 100).toFixed(2); if (DBG) out.dbgM = gaps.dbg.sort((a, b) => a[3] - b[3]).filter((x, i) => i % 5 === 0).slice(0, 30);
      return out; }, !!process.env.TL_DBG);
    console.log('  ' + JSON.stringify(res));
    C.ok(res.skel, 'the shirt and overshirt should be skinned to the body\'s own skeleton');
    C.ok(res.maxIdx < res.bones, `a cloth point hangs from bone ${res.maxIdx}, past the skeleton's ${res.bones}`);
    C.ok(res.springs >= 6, `the overshirt should have its own springs (${res.springs})`);
    for (const a of res.arms) { C.ok(a.down < 15, `arms at rest: an upper arm is ${a.down} degrees out from straight down (under 15)`); C.ok(a.elbow < 22, `arms at rest: an elbow bent ${a.elbow} degrees (under 22)`); C.ok(a.wristY < 1.0, `arms at rest: a wrist at ${a.wristY}m (under 1.0)`); }
    // (measured 2026-12-16, 2.31.435: T-shirt off his body at rest 1.0cm, moving 2nd centile 1.0cm, smallest -0.4cm;
    // overshirt off the T-shirt at rest 2nd centile 0.4cm, moving 2nd centile 0.37cm, smallest -2.8cm (in his armpits,
    // under his arms, where the two were paired arms-out); before the layers kept each other (js/layers.js underOf) the
    // overshirt went 3.6cm into it, 2nd centile -0.4cm)
    C.ok(res.moving.bodyShirt.p2 >= 0.5 && res.moving.bodyShirt.min > -1, `moving: the T-shirt went into his body (smallest gap ${res.moving.bodyShirt.min}cm, 2nd centile ${res.moving.bodyShirt.p2}cm)`);
    C.ok(res.rest.shirtOver.p2 >= 0.2 && res.rest.shirtOver.min > -2, `standing: the overshirt is into the T-shirt (smallest gap ${res.rest.shirtOver.min}cm, 2nd centile ${res.rest.shirtOver.p2}cm)`);
    C.ok(res.moving.shirtOver.p2 >= 0.2 && res.moving.shirtOver.min > -3.2, `moving: the overshirt went into the T-shirt (smallest gap ${res.moving.shirtOver.min}cm, 2nd centile ${res.moving.shirtOver.p2}cm)`);
    C.ok(res.lagCm > 0.8, `the overshirt never swung on its own (its springs' biggest lag ${res.lagCm}cm)`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
