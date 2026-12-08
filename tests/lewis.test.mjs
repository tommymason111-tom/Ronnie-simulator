// LEWIS's emotes (js/emotekit/lewis.js, 2.31.320 on), played on him in the pub, on a phone held upright:
//  - SIUUU: RONALDO 7 printed on his own shirt: skinned to his skeleton while it plays (it bends with his back), across
//    his back, gone again after; the SIUUUUU! line
//  - TOO TALL: up to about 1.4x (his head under the pub's 3m ceiling), his own size again after; the pigeon lands ON his
//    head as it's drawn (not floating over it, not sunk in it)
//  - LEG DAY: the bar stays across his back and in both fists through every rep; four counts; his hips and feet back
//    to normal after (and when it's stopped part-way)
//  - GLAD ALL OVER: the flag's grip stays in his right fist; Kayla sits on his shoulder as it's drawn; her flights stay
//    out of the walls, even with him standing by one; and it's worked out from t alone (multiplayer: everyone plays it
//    from its start): the same moment looks the same at any frame rate
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';
import fs from 'fs';
import path from 'path';

export default async function () {
  const C = checker('lewis');
  // his lines, as they were
  const src = fs.readFileSync(path.join(ROOT, 'js/emotekit/lewis.js'), 'utf8');
  for (const l of ['SIUUUUU!', 'MIND YOUR HEAD, LEWY!', 'IS IT COLD UP HERE?', 'LEG DAY, RON. EVERY DAY.', "I\\'M FEELIN\\' GLAD ALL OVER...", '*STOMP STOMP*', 'SOUTH LONDON AND PROUD.'])
    C.ok(src.includes(l), 'a line went missing: ' + l);
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam', dev: true });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, K = await import('./js/emotekit/kitb.js'), { FLOOR } = await import('./js/ragdoll.js'), out = {};
      const V = () => new T.Vector3(), P0 = RS.player, fw = new T.Vector3(P0.fwd.x, 0, P0.fwd.z).normalize(), at0 = P0.head.clone().addScaledVector(fw, 2.0);
      const make = async (id, at, yaw) => {
        const av = RS.net.makeAvatar({ id, name: 'LEWIS', char: 'lewis' }), q = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)), fy = FLOOR.at ? FLOOR.at(at.x, at.z) || 0 : 0;
        const pose = { t: 'p', c: 'lewis', h: [at.x, fy + 1.62, at.z], q: [q.x, q.y, q.z, q.w], l: [at.x, fy + 1, at.z], rh: [at.x, fy + 1.05, at.z], s: 1, st: 0, flat: 1 };
        const step = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) av.update(dt, pose); };
        for (let i = 0; i < 150 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.handPose); i++) { step(3); await new Promise(res => setTimeout(res, 50)); }
        const E = av.emote; if (!E.mh) E.makeHands(); for (let i = 0; i < 100 && !(E.mh.L.ready && E.mh.R.ready); i++) await new Promise(res => setTimeout(res, 50));
        step(20); const words = [], ow = E.onWord; E.onWord = (txt, ...a) => { if (txt) words.push(txt); return ow && ow.call(E, txt, ...a); };
        return { av, E, rag: av.c.rag, step, words, kH: av.c.rag.height / 1.68 };
      };
      const yaw0 = Math.atan2(P0.head.x - at0.x, P0.head.z - at0.z), A = await make('lw_a', at0, yaw0), { av, E, rag, step, kH } = A;
      // where his fist's grip is (the hand's frame as the props use it)
      const fist = (S) => { const F = K.handFrame(E, S); return new T.Vector3(0, -0.03, -0.075).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); };
      // a point on a part of him as it's drawn this frame
      const onPart = (part, x, y, z) => rag.pos(part, V()).add(new T.Vector3(x * kH, y * kH, z * kH).applyQuaternion(rag.partQuat(part, new T.Quaternion())));

      // ---- SIUUU
      { av.doEmote('siu'); step(60); const pr = E._lwPrint, U = pr && pr.geometry.attributes.uv; let inPic = 0;
        if (U) for (let i = 0; i < U.count; i++) if (U.getX(i) > 0.05 && U.getX(i) < 0.95 && U.getY(i) > 0.05 && U.getY(i) < 0.95) inPic++;
        const s = out.siu = { bound: !!(pr && pr.isSkinnedMesh && pr.parent === rag.group && pr.skeleton === rag.mesh.skeleton && pr.visible), inPic };
        let n = 0; while (E.active && n++ < 400) step(1); step(5); s.after = !!(pr && pr.parent); s.said = A.words.includes('SIUUUUU!'); }
      // ---- TOO TALL
      { av.doEmote('tall'); let t = 0, maxH = 0, n = 0; const s = out.tall = { perch: [], words: 0 };
        while (E.active && n++ < 400) { step(1); t += 1 / 30; const S = rag.stretchS; if (S) maxH = Math.max(maxH, S[1]);
          if (t > 3.5 && t < 3.9) { const pig = E.props.lwPigeon, feet = new T.Vector3(0, -0.098, 0.01).multiplyScalar(pig.scale.x).applyQuaternion(pig.quaternion).add(pig.position);
            const hc = rag.drawn(rag.pos('head', V())), up = new T.Vector3(0, 1, 0).applyQuaternion(rag.partQuat('head', new T.Quaternion())), d = feet.clone().sub(hc);
            s.perch.push([+d.dot(up).toFixed(3), +d.clone().addScaledVector(up, -d.dot(up)).length().toFixed(3)]); } }
        step(5); s.maxH = +maxH.toFixed(3); s.after = rag.stretchS; s.scale = rag.group.scale.toArray(); }
      // ---- LEG DAY (all the way; then stopped part-way, in the bottom of a squat)
      const feetQ = () => Object.values(rag.footPose || {}).map(f => f.q.clone()), feetOff = (Q) => Math.max(0, ...feetQ().map((q, i) => q.angleTo(Q[i])));
      { A.words.length = 0; const F0 = feetQ(); av.doEmote('legday'); let t = 0, n = 0, worst = 0, at = ''; const s = out.legday = {};
        while (E.active && n++ < 400) { step(1); t += 1 / 30;
          if (t > 0.7 && t < 4.3) { const bar = E.props.lwBar, ax = new T.Vector3(1, 0, 0).applyQuaternion(bar.quaternion);
            for (const S of ['L', 'R']) { const d = fist(S).sub(bar.position); d.addScaledVector(ax, -d.dot(ax)); if (d.length() > worst) { worst = d.length(); at = S + '@' + t.toFixed(2); } } } }
        step(5); s.worst = +worst.toFixed(3); s.at = at; s.counts = A.words.filter(w => /^[1-4]\.\.\.$/.test(w)).length; s.shiftZ = rag.shiftZ || 0;
        step(25); s.feet = +feetOff(F0).toFixed(3);
        av.doEmote('legday'); step(38); E.stop(); step(5); s.stopShiftZ = rag.shiftZ || 0; step(25); s.stopFeet = +feetOff(F0).toFixed(3); }
      // ---- GLAD ALL OVER
      const palace = (X, dt, tAt) => { const { av: a, E: e, rag: rg, step: st } = X; a.doEmote('palace'); let t = 0, n = 0; const s = { grip: 0, sit: 0, gripN: 0, sitN: 0, wall: 0, wallAt: '', snap: {} };
        const fistX = (S) => { const F = K.handFrame(e, S); return new T.Vector3(0, -0.03, -0.075).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); };
        while (e.active && n++ < 1200) { st(1, dt); t += dt; const fl = e.props.lwFlag, kay = e.props.lwKayla; if (!s.fit && e._lwES) s.fit = e._lwES.in.map(p => p.map(v => +v.toFixed(2)))[0];
          if (fl && fl.visible && t > 0.4 && t < 5.2 && ++s.gripN) s.grip = Math.max(s.grip, new T.Vector3(0, 0.13, 0).multiplyScalar(fl.scale.x).applyQuaternion(fl.quaternion).add(fl.position).distanceTo(fistX('R')));
          if (kay && kay.visible) { const k = X.kH, feet = new T.Vector3(0, -0.205, 0.02).multiplyScalar(kay.scale.x).applyQuaternion(kay.quaternion).add(kay.position);
            if (t > 2.35 && t < 4.55) { s.sitN++; const sh = rg.pos('chest', V()).add(new T.Vector3(0.19 * k, 0.205 * k, -0.02 * k).applyQuaternion(rg.partQuat('chest', new T.Quaternion()))); s.sit = Math.max(s.sit, feet.distanceTo(sh)); }
            const fy = FLOOR.at ? FLOOR.at(kay.position.x, kay.position.z) || 0 : 0, y = kay.position.y - fy;
            if (!K.roomAt(e, kay.position.x, kay.position.z, 0.1, y - 0.1, y + 0.1)) { s.wall++; s.wallAt = s.wallAt || t.toFixed(2); } }
          for (const ta of tAt) if (Math.abs(t - ta) < dt / 2 + 1e-6 && kay) { const root = new T.Vector3(rg.root.x, 0, rg.root.z), tip = new T.Vector3(0, 0.85, 0).multiplyScalar(fl.scale.x).applyQuaternion(fl.quaternion).add(fl.position);
            s.snap[ta] = { kay: kay.position.clone().sub(root).applyAxisAngle(new T.Vector3(0, 1, 0), -rg.yaw).toArray(), tip: tip.sub(root).applyAxisAngle(new T.Vector3(0, 1, 0), -rg.yaw).toArray() }; } }
        st(5); s.after = Object.keys(e.props).length; return s; };
      out.palace = palace(A, 1 / 30, [1.2, 3.0]);
      // the same at 60 frames a second (stood in the same place, the same way round: the same room round him)
      const B = await make('lw_b', at0.clone(), yaw0); out.palace60 = palace(B, 1 / 60, [1.2, 3.0]);
      // by a wall: the nearest one to him, him 0.6m off it and side-on to it (her sweeps head straight for it)
      { let best = null; for (const c of (rag.room || av.c.room || {}).colliders || []) { if (c.max.y - c.min.y < 2.2 || Math.max(c.max.x - c.min.x, c.max.z - c.min.z) < 1.5) continue;
          const px = Math.max(c.min.x, Math.min(c.max.x, at0.x)), pz = Math.max(c.min.z, Math.min(c.max.z, at0.z)), d = Math.hypot(px - at0.x, pz - at0.z); if (d > 0.05 && (!best || d < best.d)) best = { d, px, pz }; }
        if (best) { const nx = (at0.x - best.px) / best.d, nz = (at0.z - best.pz) / best.d, W = await make('lw_w', new T.Vector3(best.px + nx * 0.6, at0.y, best.pz + nz * 0.6), Math.atan2(nx, nz) + Math.PI / 2);
          out.wall = palace(W, 1 / 30, []); out.wall.d = +best.d.toFixed(2); } else out.wall = null; }
      out.room = !!((rag.room || av.c.room || {}).colliders || []).length;
      return out;
    });
    console.log('  siu', JSON.stringify(r.siu)); console.log('  tall', JSON.stringify({ maxH: r.tall.maxH, perch: r.tall.perch.slice(0, 3), after: r.tall.after }));
    console.log('  legday', JSON.stringify(r.legday)); for (const k of ['palace', 'palace60', 'wall']) if (r[k]) console.log('  ' + k, JSON.stringify({ grip: +r[k].grip.toFixed(3), sit: +r[k].sit.toFixed(3), wall: r[k].wall, wallAt: r[k].wallAt, fit: r[k].fit, after: r[k].after }));
    C.ok(r.siu.bound && r.siu.inPic > 60, 'SIUUU: RONALDO 7 isn\'t on his back, skinned to him: ' + JSON.stringify(r.siu));
    C.ok(!r.siu.after, 'SIUUU: the print is still on him after'); C.ok(r.siu.said, 'SIUUU: no SIUUUUU!');
    C.ok(r.tall.maxH > 1.35 && r.tall.maxH < 1.5, `TOO TALL: stretched to ${r.tall.maxH} (about 1.4: tall, his head under a 3m ceiling)`);
    C.ok(!r.tall.after && r.tall.scale.every(x => x === 1), 'TOO TALL: not his own size again after');
    C.ok(r.tall.perch.length > 5 && r.tall.perch.every(([up, side]) => up > 0.1 && up < 0.24 && side < 0.06), 'TOO TALL: the pigeon isn\'t on top of his head (height over the middle of it, off to the side): ' + JSON.stringify(r.tall.perch));
    C.ok(r.legday.worst < 0.045, `LEG DAY: a fist comes ${(r.legday.worst * 100).toFixed(1)}cm off the bar (${r.legday.at})`);
    C.ok(r.legday.counts === 4, `LEG DAY: ${r.legday.counts} counts (four reps)`);
    C.ok(!r.legday.shiftZ && r.legday.feet < 0.03 && !r.legday.stopShiftZ && r.legday.stopFeet < 0.03, 'LEG DAY: his hips or feet aren\'t back to normal after: ' + JSON.stringify(r.legday));
    for (const k of ['palace', 'palace60', 'wall']) { const s = r[k]; if (!s) { C.ok(k === 'wall' && r.room === false, k + ": didn't run"); continue; }
      C.ok(s.gripN > 100 && s.grip < 0.02, `${k}: (${s.gripN} frames) the flag's grip is ${(s.grip * 100).toFixed(1)}cm from his fist`);
      C.ok(s.sitN > 50 && s.sit < 0.05, `${k}: (${s.sitN} frames) Kayla's feet are ${(s.sit * 100).toFixed(1)}cm off his shoulder as it's drawn`);
      C.ok(!s.wall, `${k}: Kayla flies into a wall (${s.wall} frames, first at ${s.wallAt}s; his flight fit ${JSON.stringify(s.fit)})`);
      C.ok(!s.after, `${k}: ${s.after} props left after`); }
    for (const ta of ['1.2', '3']) { const a = r.palace.snap[ta], c = r.palace60.snap[ta]; if (!a || !c) { C.ok(false, 'no snapshot at ' + ta); continue; }
      const dk = Math.hypot(...a.kay.map((v, i) => v - c.kay[i])), dt = Math.hypot(...a.tip.map((v, i) => v - c.tip[i]));
      console.log(`  t=${ta}: Kayla ${(dk * 100).toFixed(1)}cm apart, the flag's tip ${(dt * 100).toFixed(1)}cm apart (30 vs 60 fps)`);
      C.ok(dk < 0.03 && dt < 0.06, `GLAD ALL OVER isn't the same at 30 and 60 fps at t=${ta}: Kayla ${dk.toFixed(3)}m, the flag's tip ${dt.toFixed(3)}m apart`); }
    C.ok(!p.errors.length, 'errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
