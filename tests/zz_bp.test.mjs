// PUNCHING THE BOSS: with nothing in your hand, tap the boss up close and you punch them, for a little damage (thrown
// food does far more). From too far away, a tap doesn't punch: it says to get closer.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
export default async function () { const C = checker('bosspunch'), b = await launch();
  try { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'garden', mode: 'boss' });
    await p.waitForFunction(() => RS.director.boss && !document.body.classList.contains('boss-cine') && RS.director.boss.c && ['none', 'wait'].indexOf(RS.director.boss.st) < 0, null, { timeout: 180000, polling: 500 }).catch(() => {}); await sleep(1500);
    const r = await p.evaluate(async () => { const T = RS.THREE, B = RS.director.boss, P = RS.player; RS.renderer.setAnimationLoop(null);
      for (let i = 0; i < 900 && (B.st !== 'idle' || B.inIntro); i++) RS.sim(1 / 30);      // (a slow machine: the entrance and the roar played out in game time, not waited for)
      const ray = (dist) => { const ch = B.c.rag.pos('chest', new T.Vector3()); B.drawn(ch); const dx = ch.x - P.head.x, dz = ch.z - P.head.z, d = Math.hypot(dx, dz);
        P.rig.position.x += dx * (1 - dist / d); P.rig.position.z += dz * (1 - dist / d); P.rig.updateMatrixWorld(true); RS.sim(1 / 60); const o = P.camera.getWorldPosition(new T.Vector3()); return new T.Ray(o, ch.clone().sub(o).normalize()); };
      const f = P.flatHolder; if (f && f.held) P.flatDrop && P.flatDrop();
      const h0 = B.g.hint; B.g.hint = (t) => { window.__lastHint = t; }; const hp0 = B.hp; B.punchAt = 0; const far = B.tap(ray(12)); const hpFar = B.hp;
      const probe = (rn) => { const v = new T.Vector3(), out = []; for (const b of B.boxes()) { const al = v.subVectors(b.c, rn.origin).dot(rn.direction), d2 = rn.distanceSqToPoint(b.c); if (al > 0 && d2 < b.r * b.r * 1.3) out.push({ i: B.boxes().indexOf(b), al: +al.toFixed(2), r: +b.r.toFixed(2), flat: +Math.hypot(P.head.x - b.c.x, P.head.z - b.c.z).toFixed(2), reach: +(1.7 * Math.max(1, P.scale || 1) + b.r + 0.3).toFixed(2) }); } return out; };
      const spots = []; for (let q = 0; q < 6; q++) { const rr = ray(1.2 + B.S * 0.3); const ch = B.c.rag.pos('chest', new T.Vector3()); B.drawn(ch); spots.push({ want: +(1.2 + B.S * 0.3).toFixed(2), got: +Math.hypot(P.head.x - ch.x, P.head.z - ch.z).toFixed(2), S: +B.S.toFixed(2), hit: probe(rr).sort((a, b) => a.al - b.al).slice(0, 2) }); for (let j = 0; j < 20; j++) RS.sim(1 / 30); } console.log('PROBE ' + JSON.stringify(spots)); window.__spots = spots;
      B.punchAt = 0; const rn = ray(1.2 + B.S * 0.3), near = B.tap(rn); const hp1 = B.hp;
      // (the second punch from the same spot: stepping in again, the boss's body can nudge you out past arm's reach)
      window.__lastHint = null; B.punchAt = 0; const t2 = B.tap(rn); const hp2 = B.hp, st2 = B.st, h2 = window.__lastHint, sh2 = !!B.shielded;
      return { spots: window.__spots, t2, st2, h2, sh2, held: !!(P.flatHolder && P.flatHolder.held), sh: !!B.shielded, punchAt: B.punchAt, hint: window.__lastHint, st: B.st, far, near, hp0, hpFar, hp1, hp2, host: B.host }; });
    console.log('  ' + JSON.stringify(r));
    C.ok(r.hpFar === r.hp0, `a punch from 12m away hurt the boss: ${JSON.stringify(r)}`);
    const d1 = r.hp0 - r.hp1, d2 = r.hp1 - r.hp2;
    C.ok(d1 > 0 && d1 <= 30 && d2 > 0, `punching up close didn't do a little damage: ${JSON.stringify(r)}`);
    C.ok(!p.errors.length, p.errors.slice(0, 2).join('|'));
  } finally { await b.close(); } return C.fails; }
