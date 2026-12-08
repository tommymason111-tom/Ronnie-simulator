// SEARCH & DESTROY, OTHER PEOPLE'S GUNS IN THEIR HANDS (sndguns.js othersGuns + main.js SquadPuppet.gunHold, 2.31.294).
// Everyone else's gun is placed from their head and look, and their arms reach for its grip and front. Before: the arms
// reached for last frame's gun from last frame's shoulders, the gun jumped half a metre into and out of the sprint pose in
// one frame, and a flinch from a hit leant the body after the arms were placed: running bots' right hands were 8cm off
// the grip most of the time and up to 50cm off it. Here: a live round in the garden, the bots running about, 4 seconds at
// 60fps: each bot's drawn right palm against its gun's grip, every frame: at most MAX_MM.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const MAX_MM = 45, MED_MM = 10;

export default async function () {
  const C = checker('sndgunhold');
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'garden', mode: 'snd' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const s = RS.director.snd, T = RS.THREE; s.startT = 0;
      for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { s.closePicker && s.closePicker(); s.H.ends = s.clock; } }
      // (the bots' bodies load in the background)
      for (let k = 0; k < 160; k++) { const all = [...s.puppets.values()]; if (all.length && all.every(a => a.c.rag.mesh && a.c.rag.bones)) break; await new Promise(res => setTimeout(res, 250)); RS.sim(1 / 60); }
      const rows = new Map(), v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(); let moving = 0;
      for (let f = 0; f < 240; f++) { RS.sim(1 / 60);
        for (const [id, gm] of s.rGuns || []) { const av = s.avatar(id); if (!av || !av.c || !av.c.rag || !gm.visible || !av.gunHold) continue; const rag = av.c.rag;
          // the palm (where the arm's reach puts it: main.js reachArm), on the forearm as it's drawn
          const L = rag.parts.lArmR, d = L.def, kH = rag.height / 1.68, len = d.a.distanceTo(d.b), L2 = Math.max(0.12, len - 0.085 * kH), bi = rag.bones ? rag.list.indexOf(L) : -1;
          v.copy(d.b).sub(d.a).multiplyScalar(L2 / len).add(d.a).sub(d.center);
          if (bi >= 0) { const bn = rag.bones[bi]; bn.updateWorldMatrix(true, false); bn.localToWorld(v); }
          else { const bq = L.body.quaternion, bp = L.body.position; v.applyQuaternion(q.set(bq.x, bq.y, bq.z, bq.w)).add(w.set(bp.x, bp.y, bp.z)); }
          gm.updateMatrixWorld(true); const gn = gm.getObjectByName('grip_R'), grip = gn ? gn.getWorldPosition(w) : gm.localToWorld(w.set(0, -0.03, 0.02)), mm = v.distanceTo(grip) * 1000;      // (its grip_R, on a remodelled gun)
          const R = rows.get(id) || (rows.set(id, { d: [], worst: 0, at: 0, last: null }), rows.get(id)); R.d.push(mm); if (mm > R.worst) { R.worst = mm; R.at = f; }
          if (R.last && Math.hypot(av.pos.x - R.last[0], av.pos.z - R.last[1]) * 60 > 2) moving++; R.last = [av.pos.x, av.pos.z]; } }
      return { moving, rows: [...rows.entries()].map(([id, R]) => { const d = R.d.slice().sort((a, b) => a - b); return { id, n: d.length, med: +d[d.length >> 1].toFixed(1), worst: +R.worst.toFixed(1), at: R.at }; }) };
    });
    C.ok(r.rows.length >= 3, `only ${r.rows.length} bots held a gun`);
    C.ok(r.moving > 200, `the bots hardly ran (${r.moving} frames over 2m/s): nothing measured`);
    for (const o of r.rows) {
      console.log(`  ${o.id}: right hand off the grip: median ${o.med}mm, worst ${o.worst}mm (frame ${o.at})`);
      C.ok(o.worst <= MAX_MM && o.med <= MED_MM, `${o.id}: its right hand was ${o.worst}mm off its gun's grip (median ${o.med}mm; at most ${MAX_MM}/${MED_MM}mm: sndguns.js othersGuns, main.js SquadPuppet.reachArm)`);
    }
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
