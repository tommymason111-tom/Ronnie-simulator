// SOMEONE ELSE'S FOOD STAYS IN THEIR HAND (2.31.368): a pretend remote phone player (poses 20 a second, 40-70ms late, on a
// fake clock) walks round with a burger, stops to eat (their arm brings it to their mouth), walks on. Their game says
// where it is 20 times a second ('hold'), as a guest's copy (mirrored: they move it). Every frame, the burger as drawn
// against the hand bone it's held by (mpsync.js placeHeld: in the body's hand, after the body's update) must not move
// in that hand's frame (drawn from the 'hold' messages, it would run ahead of the body, played back later, or lag it; it doesn't: this keeps it so).
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('heldfood'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, net = RS.net, mp = RS.mp;
      const { pushPose } = await import('./js/net.js');
      net.ws = { readyState: 1, send() {}, close() {} }; net.host = false; if (!net.id) net.id = 'me';
      // (their holds' file too, js/mpsync.js placeHeld: the seven seconds below are played in one go, and nothing can arrive in them)
      const pl = { id: 'hf1', name: 'HF', char: 'lewis', buf: [] }; net.players.set('hf1', pl);
      const real = performance.now.bind(performance); let fake = real(); performance.now = () => fake;
      try {
        const P0 = RS.player.head, cx = P0.x + 2.0, cz = P0.z;
        // (walking round at 0.72 m/s; from 3 to 5 seconds stood still eating: the hand at the mouth)
        const truth = (t) => { const a = (t < 3 ? t : t < 5 ? 3 : t - 2) * 0.6; return { x: cx + 1.2 * Math.cos(a), z: cz + 1.2 * Math.sin(a), yaw: -a, eat: t >= 3 && t < 5 }; };
        let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const it = RS.items.spawn('burger', new T.Vector3(cx, 1, cz)); it.nid = 9101; mp.byNid.set(9101, it); it.netMirror = true; RS.items.clientMode = true;
        const pose = (tr, st) => { const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), tr.yaw + Math.PI), fw = [Math.sin(tr.yaw), Math.cos(tr.yaw)], rt = [Math.cos(tr.yaw), -Math.sin(tr.yaw)];
          const hand = tr.eat ? [tr.x + fw[0] * 0.12, 1.55, tr.z + fw[1] * 0.12] : [tr.x + fw[0] * 0.4 + rt[0] * 0.18, 1.41, tr.z + fw[1] * 0.4 + rt[1] * 0.18];
          return { hand, m: { t: 'p', c: 'lewis', h: [tr.x, 1.62, tr.z], q: [q.x, q.y, q.z, q.w], rh: hand, l: [tr.x, 1.62, tr.z], s: 1, st: 0, flat: 1, ts: Math.round(st * 1000) } }; };
        pushPose(pl, pose(truth(0), 0).m, fake);
        for (let k = 0; k < 200 && !(pl.avatar && pl.avatar.c.rag.bones && pl.avatar.c.rag.handBone && pl.avatar.c.rag.digits && pl.avatar.foods); k++) { await new Promise(res => setTimeout(res, 100)); RS.sim(1 / 60, 1 / 60); }
        if (!(pl.avatar && pl.avatar.c.rag.bones)) return { err: 'their body never loaded' };
        pl.buf.length = 0; pl.avatar.jit = null;
        const inflight = [], out = { n: 0, held: 0, worst: 0, worstAt: -1, far: 0, ate: 0 }; let nextSend = 0, t = 0, prev = null;
        for (let f = 0; f < 60 * 7; f++) {
          t += 1 / 60; fake += 1000 / 60;
          while (nextSend <= t) { const st = nextSend, { hand, m } = pose(truth(st), st), arr = st * 1000 + 40 + rnd() * 30;
            inflight.push({ arr, m }, { arr: arr + 1, m: { t: 'hold', f: 'hf1', h: [[9101, ...hand, 0, 0, 0, 1, 0, 0, 0, 1]] } }); nextSend += 0.05; }
          inflight.sort((a, b2) => a.arr - b2.arr);
          while (inflight.length && inflight[0].arr <= t * 1000) { const x = inflight.shift(); if (x.m.t === 'p') pushPose(pl, x.m, fake); else mp.on_hold(x.m); }
          RS.sim(1 / 60, 1 / 60);
          if (f < 60) continue;
          const rag = pl.avatar.c.rag, bone = rag.bones[rag.handBone.lArmR]; bone.updateWorldMatrix(true, false); it.obj.updateWorldMatrix(true, false);
          const iw = new T.Vector3().setFromMatrixPosition(it.obj.matrixWorld), loc = iw.clone().applyMatrix4(bone.matrixWorld.clone().invert());
          out.n++; if (it.handOf === 'hf1' && rag.holds && rag.holds.lArmR) out.held++;
          if (rag.clips && rag.clips.cur === 'eat') out.ate++;
          out.far = Math.max(out.far, iw.distanceTo(new T.Vector3().setFromMatrixPosition(bone.matrixWorld)));
          if (prev) { const d = loc.distanceTo(prev) * 1000; if (d > out.worst) { out.worst = d; out.worstAt = f; } } prev = loc;
        }
        return out;
      } finally { performance.now = real; net.ws = null; net.players.delete('hf1'); }
    });
    if (r.err) C.ok(false, r.err);
    else {
      console.log(`  held ${r.held}/${r.n} frames (eating ${r.ate}); the burger moved ${r.worst.toFixed(2)}mm at most in the hand's frame, ${(r.far * 1000).toFixed(0)}mm from the hand bone`);
      C.ok(r.held === r.n, `the burger left their hand: held in ${r.held} of ${r.n} frames`);
      C.ok(r.ate > 20, `they never ate (the eating clip ran ${r.ate} frames): the test lost its point`);
      C.ok(r.worst < 0.5, `the burger moved ${r.worst.toFixed(1)}mm in their hand's frame in one frame (frame ${r.worstAt}): drawn apart from the hand (mpsync.js placeHeld)`);
      C.ok(r.far < 0.25, `the burger was ${(r.far * 1000).toFixed(0)}mm from their hand`);
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
