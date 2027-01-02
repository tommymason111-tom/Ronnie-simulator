// TOMMY'S ANIMATION (js/tommyanim.js): on a phone, stepped at 60fps, Tommy sets off, runs, stops, turns round at a run
// and gets knocked over and up again, and nothing pops, jerks or goes through him:
//  - his arms never whip round faster than a real arm can be got going (angular acceleration of the upper arm, forearm and
//    hand; live code popped them at 250-460k deg/s^2 from talking, clip weights flipping and turns taken as running backwards)
//  - his hips never lurch sideways (horizontal acceleration: live code set his speed and facing instantly, 280-700 m/s^2)
//  - his arms hang at his sides as he moves, and no forearm or hand goes into his body, his baggy sleeves only as far as cloth on cloth (the skin of his arms against his torso's own cross sections: live code had them 7-9cm in)
//  - getting up, his feet and toes come in with the rest of him (live code snapped them ~50 degrees in one frame)
// TOMMYANIM_LIVE=1 runs it on the code every other character still uses (rs_anim2=0): it fails there.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () { const C = checker('tommyanim'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript((live) => { try { sessionStorage.setItem('rs_rigall', '1'); if (live) sessionStorage.setItem('rs_anim2', '0'); } catch (e) {} }, !!process.env.TOMMYANIM_LIVE);
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const ok = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const t = RS.tommy;
      for (let i = 0; i < 300 && !t.rag.modelLoaded; i++) await new Promise(res => setTimeout(res, 100));
      for (let i = 0; i < 200 && !t.rag.clips; i++) await new Promise(res => setTimeout(res, 50));
      for (const c of RS.cast) if (c !== t && c.rag) { c.active = false; c.rag.placeAt(30, 30, 0); }
      return !!(t.rag.modelLoaded && t.rag.mesh && t.rag.mesh.skeleton); });
    C.ok(ok, 'Tommy\'s model never loaded');
    if (!ok) return C.fails;
    const res = await p.evaluate(() => {
      const T = RS.THREE, tom = RS.tommy, r = tom.rag, m = r.mesh, sk = m.skeleton, g = m.geometry, names = sk.bones.map(b => b.name);
      let sd = 777; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, NV = P.count;
      const main = (v) => { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(v, k); if (w > bw) { bw = w; bk = SI.getComponent(v, k); } } return names[bk] || ''; };
      // the torso's cross sections in the bind pose, every 2cm up: an ellipse from its own skin (3rd-97th percentile)
      const Y0 = 0.7, DY = 0.02, S = Array.from({ length: 40 }, () => ({ xs: [], zs: [] })), ARM = [], SLEEVE = []; let slv = 0;
      const sh = [r.parts.uArmL.def.a, r.parts.uArmR.def.a];
      for (let v = 0; v < NV; v++) { const n = main(v), x = P.getX(v), y = P.getY(v), z = P.getZ(v);
        if (/^(trunk|spine|hips|chest)/.test(n)) { const i = Math.floor((y - Y0) / DY); if (i >= 0 && i < 40) { S[i].xs.push(x); S[i].zs.push(z); } }
        // (the arm's skin away from the armpit, which is meant to meet the chest)
        else if (/^(upperarm|forearm|hand|fingers|middle|thumb|index|ring|little|palm|wrist|elbow)/.test(n) && v % 2 === 0 && Math.min(...sh.map(s => Math.hypot(x - s.x, y - s.y, z - s.z))) > 0.12) { ARM.push(v); SLEEVE.push(/^(upperarm|elbow)/.test(n)); } }
      const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
      const SL = S.map((s, i) => { if (s.xs.length < 20) return null; const cx = (pct(s.xs, 0.98) + pct(s.xs, 0.02)) / 2, cz = (pct(s.zs, 0.98) + pct(s.zs, 0.02)) / 2;
        return { cx, cz, a: (pct(s.xs, 0.97) - pct(s.xs, 0.03)) / 2 - 0.003, zf: pct(s.zs, 0.97) - cz - 0.003, zb: cz - pct(s.zs, 0.03) - 0.003 }; });
      const depthAt = (x, y, z) => { const s = SL[Math.floor((y - Y0) / DY)]; if (!s) return 0; const dx = x - s.cx, dz = z - s.cz, bb = dz > 0 ? s.zf : s.zb; if (s.a <= 0 || bb <= 0) return 0;
        const rr = Math.hypot(dx / s.a, dz / bb); if (rr >= 1) return 0; const th = Math.atan2(dz, dx); return (1 - rr) / Math.hypot(Math.cos(th) / s.a, Math.sin(th) / bb); };
      const bi = (n) => names.indexOf(n), CH = bi('chest'), HP = bi('hips'), _v = new T.Vector3(), _q = new T.Vector3(), _C = new T.Matrix4(), _H = new T.Matrix4();
      const inv = (b, out) => out.copy(m.bindMatrixInverse).multiply(sk.bones[b].matrixWorld).multiply(sk.boneInverses[b]).multiply(m.bindMatrix).invert();
      const pen = () => { RS.scene.updateMatrixWorld(true); sk.update(); inv(CH, _C); inv(HP, _H); let mx = 0; slv = 0;
        for (let i = 0; i < ARM.length; i++) { const v = ARM[i]; m.getVertexPosition(v, _v); _q.copy(_v).applyMatrix4(_C); let d = 0;
          if (_q.y >= 0.97) d = depthAt(_q.x, _q.y, _q.z); else { _q.copy(_v).applyMatrix4(_H); if (_q.y > 0.76) d = depthAt(_q.x, _q.y, _q.z); }
          if (SLEEVE[i]) { if (d > slv) slv = d; } else if (d > mx) mx = d; } return mx; };
      // the driving bones' world turns, every frame
      const ARMB = names.map((n, i) => /^(upperarm|forearm|hand)_[lr]$/.test(n) ? i : -1).filter(i => i >= 0);
      const LEGB = names.map((n, i) => /^(foot|toe)_[lr]$/.test(n) ? i : -1).filter(i => i >= 0);
      const dt = 1 / 60, _p = new T.Vector3(), _s = new T.Vector3();
      const turns = (ix) => ix.map(i => { const q = new T.Quaternion(); sk.bones[i].matrixWorld.decompose(_p, q, _s); return q; });
      const reset = (x, z, yaw) => { tom.active = false; tom.attacks = false; tom.tripping = 0; tom.state = 'idle'; tom.stateT = 0; tom.faceYaw = yaw; r.setMode('anim'); r.placeAt(x, z, yaw); r.moveVel.set(0, 0, 0); tom.path = null; };
      // runs a scenario: [frames, what to do first] pairs; measures from frame 6 (after placing him)
      const run = (seq, o = {}) => { const out = { armAcc: 0, armAt: '', hipAcc: 0, pen: 0, penF: -1, sleeve: 0, footAcc: 0 };
        const K = ['uArmL', 'uArmR'].map(n => r.defs.findIndex(d => d.name === n)), uv = new T.Vector3(); let oa = 0, on = 0;
        let f = 0, qa = null, wa = null, qf = null, wf = null, hp = [];
        for (const [n, fn] of seq) { fn(); for (let i = 0; i < n; i++, f++) {
          RS.player.rig.position.set(r.root.x + Math.sin(r.yaw + 2.4) * 4, 0, r.root.z + Math.cos(r.yaw + 2.4) * 4); tom.nextMove = 1e9;
          RS.sim(dt, dt); r.group.updateMatrixWorld(true);
          const A = turns(ARMB), W = qa ? A.map((q, k) => q.angleTo(qa[k]) / dt) : null;
          if (W && wa && f > 6) W.forEach((w, k) => { const a = Math.abs(w - wa[k]) / dt * 57.3; if (a > out.armAcc) { out.armAcc = a; out.armAt = `f${f} ${names[ARMB[k]]}`; } });
          qa = A; wa = W;
          const F = turns(LEGB), WF = qf ? F.map((q, k) => q.angleTo(qf[k]) / dt) : null;
          if (WF && wf && f > 6 && r.mode === 'blend') WF.forEach((w, k) => { out.footAcc = Math.max(out.footAcc, Math.abs(w - wf[k]) / dt * 57.3); });
          qf = F; wf = WF;
          sk.bones[HP].matrixWorld.decompose(_p, new T.Quaternion(), _s); hp.push([_p.x, _p.z]); if (hp.length > 3) hp.shift();
          if (hp.length === 3 && f > 6 && r.mode === 'anim') out.hipAcc = Math.max(out.hipAcc, Math.hypot(hp[2][0] - 2 * hp[1][0] + hp[0][0], hp[2][1] - 2 * hp[1][1] + hp[0][1]) / (dt * dt));
          if (o.pen && r.mode === 'anim' && Math.hypot(r.moveVel.x, r.moveVel.z) > 0.6) for (const k of K) { uv.copy(r.defs[k].dir).applyQuaternion(r._fk[k].q); oa += Math.abs(Math.atan2(Math.cos(r.yaw) * uv.x - Math.sin(r.yaw) * uv.z, -uv.y)) * 57.3; on++; }
          if (o.pen && f % 3 === 0 && r.mode !== 'ragdoll') { const d = pen(); if (d > out.pen) { out.pen = d; out.penF = f; } out.sleeve = Math.max(out.sleeve, slv); } } }
        out.out = on ? Math.round(oa / on) : 0; out.armAcc = Math.round(out.armAcc); out.footAcc = Math.round(out.footAcc); out.hipAcc = +out.hipAcc.toFixed(1); out.pen = +(out.pen * 100).toFixed(1); out.sleeve = +(out.sleeve * 100).toFixed(1); return out; };
      const R = {};
      reset(0, -12, 0);
      R.startstop = run([[60, () => {}], [120, () => tom.goTo(0, 19, 1.3)], [150, () => { tom.walkSpeed = 4.0; }], [120, () => { tom.state = 'idle'; tom.stateT = 0; tom.faceYaw = 0; }]], { pen: true });
      reset(0, -16, 0);
      R.turn = run([[120, () => tom.goTo(0, 19, 3.9)], [150, () => tom.goTo(0, -19, 3.9)], [60, () => { tom.state = 'idle'; tom.faceYaw = Math.PI; }]], { pen: true });
      reset(0, -5, 0);
      R.fall = run([[60, () => tom.goTo(0, 18, 1.3)], [330, () => { tom.knockOut('hit'); r.parts.pelvis.body.velocity.set(0.8, 2.5, 4.5); r.parts.chest.body.velocity.set(0.5, 2, 6); }]]);
      R.anim2 = !!r.anim2; return R; });
    console.log('  ' + JSON.stringify(res));
    for (const k of ['startstop', 'turn']) { const o = res[k];
      C.ok(o.armAcc < 80000, `${k}: an arm popped (${o.armAcc} deg/s^2 at ${o.armAt}; under 80000)`);
      C.ok(o.hipAcc < 150, `${k}: his hips lurched sideways (${o.hipAcc} m/s^2; under 150)`);
      C.ok(o.pen < 3, `${k}: a forearm or hand went ${o.pen}cm into his body (f${o.penF}; under 3cm)`);
      C.ok(o.sleeve < 6.5, `${k}: his sleeve went ${o.sleeve}cm into his shirt (under 6.5cm: cloth on cloth, as an arm hung at a side rests)`);
      // (and they do hang: clear of all that cloth, his upper arms were held out at 45 to 54 degrees as he walked)
      C.ok(o.out < 26, `${k}: his upper arms are held ${o.out} degrees out from his sides, moving (under 26)`); }
    C.ok(res.fall.footAcc < 150000, `getting up: his feet snapped (${res.fall.footAcc} deg/s^2; under 150000)`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
