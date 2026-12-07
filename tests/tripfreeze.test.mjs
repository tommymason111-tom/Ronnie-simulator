// TOMMY'S FINAL BALL (and Noah's tackle), a phone 390x844: from the moment the attack is announced until it has landed and you're
// up again, you can't walk (movement input does nothing: it used to let you walk about while the ball was on its way), and the view
// stays turned to face the attacker (even if you were looking the other way). The knockdown itself still happens.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('tripfreeze'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'everyone' }); await p.click('#play-flat').catch(() => {});
    const r = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const D = RS.director, P = RS.player, T = RS.THREE, out = {};
      D.nextAttackT = 999; for (let i = 0; i < 30; i++) RS.sim(1 / 30);
      const off = (who) => { const q = new T.Vector3(), d = new T.Vector3(); P.rig.updateMatrixWorld(true); P.camera.getWorldPosition(q); P.camera.getWorldDirection(d); const h = who.headPos(new T.Vector3());
        let a = Math.atan2(-d.x, -d.z) - Math.atan2(-(h.x - q.x), -(h.z - q.z)); while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return Math.abs(a) * 180 / Math.PI; };
      for (const key of ['trip', 'tackle']) {
        const who = key === 'trip' ? RS.tommy : D.cast.find(c => c.id === 'noah'); if (!who) { out[key] = null; continue; }
        P.flatYaw += Math.PI; for (let i = 0; i < 5; i++) RS.sim(1 / 30);      // (looking the other way)
        const p0 = P.rig.position.clone(); D.nextAttackT = 999; D.announce(who, key);
        let moved = 0, worstOff = 0, frozenOnLand = 0;
        for (let i = 0; i < 30 * 1.6; i++) { P.flatMove = { x: 0.8, z: 1 }; RS.sim(1 / 30); moved = Math.max(moved, P.rig.position.distanceTo(p0)); if (i > 20) worstOff = Math.max(worstOff, off(who)); }      // (movement input held on, the whole time)
        out[key] = { moved: +moved.toFixed(3), worstOff: Math.round(worstOff) };
        D.stun(who, key); out[key].knocked = !!P.knock; out[key].frozenOnLand = +(P.fx.frozen || 0).toFixed(1);
        let free = -1; for (let i = 0; i < 30 * 8; i++) { P.flatMove = { x: 0.8, z: 1 }; RS.sim(1 / 30); if (!P.knock && !(P.fx.frozen > 0) && free < 0) free = i / 30; }
        out[key].freeAfter = +free.toFixed(1); P.flatMove = { x: 0, z: 0 }; D.pending = null; D.hold = null; for (let i = 0; i < 60; i++) RS.sim(1 / 30);
      }
      return out; });
    console.log('  ' + JSON.stringify(r));
    for (const key of ['trip', 'tackle']) { const o = r[key]; if (!o) continue;
      C.ok(o.moved < 0.05, `${key}: you walked ${o.moved} m while it was coming (want under 5 cm)`);
      C.ok(o.worstOff < 20, `${key}: the view was ${o.worstOff} degrees off the attacker (want within 20)`);
      C.ok(o.knocked, `${key}: no knockdown when it landed`);
      C.ok(o.freeAfter >= 2 && o.freeAfter < 6, `${key}: you were free again after ${o.freeAfter}s (want after the knockdown and the getting up)`); }
    C.ok(r.trip, 'no Tommy');
    C.ok(!p.errors.length, 'errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
