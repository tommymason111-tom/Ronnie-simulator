// SOMEONE ELSE EATING, AS YOU SEE THEM (main.js SquadPuppet, 2.31.282): a phone player walking along takes food to their
// mouth. Their body's arm rises on a spring as their hand nears the mouth, then the eat clip takes it the rest of the way.
// In the fake-player room (?devmp=8) the arm dropped 42-48cm in one frame the moment the clip started (the spring's arm
// switched off all at once, the clip's still fading in), then rose again. Here: every rigged character, walking, the hand
// up to the mouth and down again, a dozen frames a second of network poses played at 60fps: the forearm never moves
// more than MAX_JUMP against the hips from one frame to the next (an arm swing at full tilt is ~25mm a frame).
// REMOTE_WHO=connor,noah
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const MAX_JUMP = 80;      // (mm a frame, against the hips)

export default async function () {
  const C = checker('remotearm');
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const WHO = process.env.REMOTE_WHO ? process.env.REMOTE_WHO.split(',') : null;
    const r = await p.evaluate(async (WHO) => {
      RS.renderer.setAnimationLoop(null);
      const T = RS.THREE, SQ = await import('./js/squad.js'), out = [];
      const who = WHO || Object.keys(SQ.SQUAD).filter(k => SQ.SQUAD[k].rig);
      for (const ch of who) {
        const P = RS.player, at = P.head.clone().add(new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize().multiplyScalar(3)); at.y = 0;
        const av = RS.net.makeAvatar({ id: 'ra_' + ch, name: ch, char: ch });
        const pose = (x, z, up) => ({ t: 'p', c: ch, h: [x, 1.62, z], q: [0, 0, 0, 1], l: [x + 0.2, 1, z], rh: [x - 0.25 * (1 - up), 1.13 + 0.39 * up, z - 0.15 * (1 - up)], s: 1, st: 0, flat: 1 });
        for (let i = 0; i < 200 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.rig && av.c.rag.clips); i++) { await new Promise(res => setTimeout(res, 100)); RS.sim(1 / 30); av.update(1 / 30, pose(at.x, at.z, 0)); }
        const rag = av.c && av.c.rag; if (!rag || !rag.clips) { out.push({ ch, err: 'never loaded' }); continue; }
        const B = (n) => rag.bones[rag.list.indexOf(rag.parts[n])].position;
        // walking along (1.3m/s); the hand eased up to the mouth over 0.6s, held there 1.6s, eased down over 0.6s
        let x = at.x, z = at.z, t = 0, last = null, worst = 0, worstAt = 0; const tr = [];
        for (let f = 0; f < 60 * 5; f++) {
          const dt = 1 / 60; t += dt; z -= 1.3 * dt;
          const up = t < 1 ? 0 : t < 1.6 ? (t - 1) / 0.6 : t < 3.2 ? 1 : t < 3.8 ? 1 - (t - 3.2) / 0.6 : 0, e = up * up * (3 - 2 * up);
          RS.sim(dt, dt); av.update(dt, pose(x, z, e));
          const now = B('lArmR').clone().sub(B('pelvis'));
          if (last && t > 0.5) { const j = now.distanceTo(last) * 1000; if (j > worst) { worst = j; worstAt = t; } if (t > 1.2 && t < 2) tr.push([+t.toFixed(2), +j.toFixed(0), rag.clips.busy() ? +rag.clips.reach().toFixed(2) : '-', +(av.armW && av.armW.R || 0).toFixed(2), +rag.clips.curW.toFixed(2)]); }
          last = now;
        }
        out.push({ ch, worst: +worst.toFixed(1), at: +worstAt.toFixed(2), tr });
        try { av.dispose && av.dispose(); } catch (e) {}
      }
      return out;
    }, WHO);
    for (const o of r) {
      if (o.err) { C.ok(false, `${o.ch}: ${o.err}`); continue; }
      if (process.env.REMOTE_TRACE) console.log('   ', o.tr.map(x => x.join(':')).join(' '));
      console.log(`  ${o.ch.padEnd(7)} forearm's biggest jump against the hips in a frame: ${o.worst}mm (at ${o.at}s)`);
      C.ok(o.worst <= MAX_JUMP, `${o.ch}: as a phone player walking along took food to their mouth, their arm snapped ${o.worst}mm in one frame (at ${o.at}s; at most ${MAX_JUMP}mm: main.js SquadPuppet, the eat clip taking over from the arm's spring)`);
    }
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
