// THE BODY'S RULES (js/bodyrules.js; Tommy in layers, sessionStorage rs_tommylayers = '1'): every one of Tommy's
// animations and emotes, on a phone, measured frame by frame with the rules off (as the game was) and on:
//   - no arm into his own body (the BODY layer's shape) by more than 1cm, nor into his head, nor a forearm into the other
//   - elbows bend to the front of the arm only: never back past straight (5 degrees), a bend no more than 35 degrees
//     round to the side, never past 150 degrees; forearms rolled at most 95 degrees
//   - the skin: no bone of the 885 stretched or squashed (each one's turn has a determinant of 1), and the wrist's skin
//     never wrung thinner than 60% of itself (candy-wrapper; 10th centile of the points round it)
// It prints which animations broke a rule before (the list to rework) and checks none do after.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () { const C = checker('bodyrules'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_tommylayers', '1'); } catch (e) {} });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const ok = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const t = RS.tommy;
      for (let i = 0; i < 300 && !t.rag.modelLoaded; i++) await new Promise(res => setTimeout(res, 100));
      for (let i = 0; i < 200 && !t.rag.clips; i++) await new Promise(res => setTimeout(res, 50));
      for (const c of RS.cast) if (c !== t && c.rag) { c.active = false; c.rag.placeAt(30, 30, 0); }
      window.__BR = await import('./js/bodyrules.js'); window.__EM = await import('./js/emotes.js'); return !!t.rag.layers; });
    C.ok(ok, 'Tommy in layers never loaded'); if (!ok) return C.fails;
    const res = await p.evaluate(() => {
      const T = RS.THREE, tom = RS.tommy, r = tom.rag, BR = window.__BR, EM = window.__EM, dt = 1 / 30, out = {};
      let sd = 99; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const k = r.rig.skin, mesh = r.mesh, names = mesh.skeleton.bones.map(x => x.name);
      // (the wrist's skin: the BODY's points round each forearm near the wrist, their distance from its line, against bind)
      const ring = {}; { const g = mesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, coarse = r.rig.coarse;
        for (const S of ['l', 'r']) { const sx = S === 'l' ? 1 : -1, E = new T.Vector3(0.37 * sx, 1.316, -0.03), W = new T.Vector3(0.58 * sx, 1.333, -0.002), ax = W.clone().sub(E), L2 = ax.lengthSq(), vs = [];
          for (let v = 0; v < P.count; v += 2) { let bk = 0, bw = -1; for (let q = 0; q < 4; q++) { const w = SW.getComponent(v, q); if (w > bw) { bw = w; bk = SI.getComponent(v, q); } }
            if (!/^(forearm|lowerarm)/.test(names[coarse[bk]] || '')) continue; const x = new T.Vector3().fromBufferAttribute(P, v), t = x.clone().sub(E).dot(ax) / L2; if (t < 0.7 || t > 0.95) continue;
            vs.push([v, x.distanceTo(E.clone().addScaledVector(ax, t))]); } ring[S] = vs; } }
      const jt = (n, j, s) => new T.Vector3(j[0] * s, j[1], j[2]).applyMatrix4(new T.Matrix4().copy(mesh.skeleton.bones[names.indexOf(n)].matrixWorld).multiply(mesh.skeleton.boneInverses[names.indexOf(n)]));
      const wring = () => { r.group.updateMatrixWorld(true); mesh.skeleton.update(); let worst = 9; const _v = new T.Vector3();
        for (const S of ['l', 'r']) { const s = S === 'l' ? 1 : -1, E = jt('forearm_' + S, [0.37, 1.316, -0.03], s), W = jt('forearm_' + S, [0.58, 1.333, -0.002], s), ax = W.clone().sub(E), L2 = ax.lengthSq(), rs = [];
          for (const [v, r0] of ring[S]) { mesh.getVertexPosition(v, _v); _v.applyMatrix4(mesh.matrixWorld); const t = _v.clone().sub(E).dot(ax) / L2; rs.push(_v.distanceTo(E.clone().addScaledVector(ax, t)) / r0); }
          rs.sort((a, b) => a - b); worst = Math.min(worst, rs[Math.floor(rs.length * 0.1)]); } return worst; };
      const detOff = () => { let m = 0; for (let j = 0; j < k.K; j++) { const o = j * 12, L = k.local, d = L[o] * (L[o + 4] * L[o + 8] - L[o + 5] * L[o + 7]) - L[o + 1] * (L[o + 3] * L[o + 8] - L[o + 5] * L[o + 6]) + L[o + 2] * (L[o + 3] * L[o + 7] - L[o + 4] * L[o + 6]); m = Math.max(m, Math.abs(d - 1)); } return m; };
      const worse = (a, c) => { for (const n in c) a[n] = Math.max(a[n] ?? -1e9, c[n]); return a; };
      const reset = () => { r.posePreset = null; tom.active = false; tom.attacks = false; tom.tripping = 0; tom.state = 'idle'; r.setMode('anim'); r.placeAt(0, 0, 0); r.moveVel.set(0, 0, 0); tom.path = null; tom.moveTarget = null; tom.faceYaw = 0; tom.speakT = 0; };
      // (measured as each frame's pose is drawn: straight after the body is placed from it, ragdoll.js animate)
      let ACC = null; const oa = r.animate.bind(r); r.animate = (d) => { const x = oa(d); if (ACC && r.mode === 'anim') { const c = BR.bodyCheck(r); if (c) worse(ACC, c); if (ACC.n = (ACC.n || 0) + 1, ACC.n % 10 === 0) ACC.det = Math.max(ACC.det || 0, detOff()); } return x; };
      const frame = (acc, f) => { RS.player.rig.position.set(r.root.x + 2.5, 0, r.root.z + 2.5); tom.nextMove = 1e9; f && f(); ACC = acc; RS.sim(dt, dt); ACC = null; };
      const scen = {
        idle: (acc) => { for (let i = 0; i < 60; i++) frame(acc); },
        talk: (acc) => { for (let i = 0; i < 90; i++) frame(acc, () => { tom.speakT = 3; }); },
        walk: (acc) => { tom.goTo(0, 20, 1.4); for (let i = 0; i < 90; i++) frame(acc); },
        run: (acc) => { tom.goTo(0, 30, 4.6); for (let i = 0; i < 90; i++) frame(acc); },
        turn: (acc) => { tom.goTo(0, 30, 3.9); for (let i = 0; i < 45; i++) frame(acc); tom.goTo(0, -30, 3.9); for (let i = 0; i < 45; i++) frame(acc); },
        getup: (acc) => { tom.knockOut('hit'); for (let i = 0; i < 240; i++) frame(acc); },
        eat: (acc) => { r.clips.play('eat', 1); for (let i = 0; i < 100; i++) frame(acc); },
        throw: (acc) => { r.clips.play('throw', 1.15); for (let i = 0; i < 45; i++) frame(acc); },
        crossed: (acc) => { r.posePreset = 'crossed'; for (let i = 0; i < 30; i++) frame(acc); },
        hips: (acc) => { r.posePreset = 'hips'; for (let i = 0; i < 30; i++) frame(acc); },
        swing: (acc) => { r.posePreset = 'swing'; for (let i = 0; i < 30; i++) frame(acc); },
      };
      const emIds = [...EM.EMOTES, ...(EM.CHAR_EMOTES.tommy || [])].map(e => e.id).concat(['ballthrow']);
      for (const id of emIds) scen['emote ' + id] = (acc) => { const e = new EM.EmotePlayer(tom, RS.scene); e.char = 'tommy'; e.start(id);
        for (let i = 0; i < 400 && e.active; i++) { RS.player.rig.position.set(r.root.x + 2.5, 0, r.root.z + 2.5); tom.nextMove = 1e9; RS.sim(dt, dt); e.update(dt, false); ACC = acc; r.animate(dt); ACC = null; r.sync(); e.place && e.place(); }
        try { e.stop(); e.dispose && e.dispose(); } catch (er) {} };
      for (const [name, fn] of Object.entries(scen)) { out[name] = {};
        for (const on of [false, true]) { reset(); r.noRules = !on; for (let i = 0; i < 20; i++) frame({}); const acc = {}; fn(acc); acc.wring = +wring().toFixed(2); acc.det = +Math.max(acc.det || 0, detOff()).toExponential(1); delete acc.n; out[name][on ? 'on' : 'off'] = acc; } }
      r.noRules = false; return out; });
    const LIM = { torso: 0.01, head: 0.01, cross: 0.01, hyper: 5, side: 2, flex: 1, twist: 96, wrist: 61 };
    const broke = (a) => Object.keys(LIM).filter(n => a[n] > LIM[n]).map(n => `${n} ${a[n]}`).concat(a.wring < 0.6 ? ['wrist wrung ' + a.wring] : []);
    const before = Object.entries(res).filter(([, v]) => broke(v.off).length).map(([n, v]) => `${n} (${broke(v.off).join(', ')})`);
    console.log('  broke the rules before: ' + (before.join('; ') || 'none'));
    for (const [n, v] of Object.entries(res)) { const bb = broke(v.on); C.ok(!bb.length, `${n}: still breaks the rules: ${bb.join(', ')}`); C.ok(v.on.det < 1e-3, `${n}: a skin bone stretched or squashed (determinant off by ${v.on.det})`); }
    if (process.env.BR_ALL) console.log(JSON.stringify(res));
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
