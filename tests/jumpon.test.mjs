// JUMPING ONTO THINGS (player.js): a jump lands on top of a table (or anything whose top it reaches) and you stand on it;
// walk off the edge and you drop back down. Walls and tall shelves still stop you; a low ledge (25cm) is walked straight
// up onto, a knee-high box isn't; and a run of jumps all round the furniture never leaves you stuck inside anything.
// On a phone held upright, in the pub (Prop Hunt's hiders jump with player.jump: phextras.test.mjs has the lock in the air).
// SHOTS=dir saves the picture from on top of the table.
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('jumpon'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam', dev: true });
    const r = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null);
      const P = RS.player, room = RS.room, T = RS.THREE, out = {}, fl = (x, z) => room.floorAt ? room.floorAt(x, z) : 0;
      const step = (s) => { for (let t = 0; t < s; t += 1 / 30) RS.sim(1 / 30, 1 / 30); };
      const tp = (x, z) => { P.land(); P.flatMove = { x: 0, z: 0 }; P.rig.updateMatrixWorld(true); const c = P.camera.getWorldPosition(new T.Vector3()); P.rig.position.x += x - c.x; P.rig.position.z += z - c.z; P.rig.position.y -= (P.floorY || 0) - fl(x, z); P.floorY = fl(x, z); step(0.2); };
      const face = (dx, dz) => { P.flatYaw = Math.atan2(-dx, -dz) - P.rig.rotation.y; P.flatPitch = -0.3; };
      const inside = (bk, x, z, m = 0) => x > bk.x0 + m && x < bk.x1 - m && z > bk.z0 + m && z < bk.z1 - m;
      const clear = (x, z, r) => !room.blockers.some(k => x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r) && Math.abs(fl(x, z)) < 0.01;
      // a spot 0.7m out from one side of a box, nothing else in the way
      const approach = (bk) => { const cx = (bk.x0 + bk.x1) / 2, cz = (bk.z0 + bk.z1) / 2;
        for (const [x, z, dx, dz] of [[bk.x0 - 0.7, cz, 1, 0], [bk.x1 + 0.7, cz, -1, 0], [cx, bk.z0 - 0.7, 0, 1], [cx, bk.z1 + 0.7, 0, -1]]) if (clear(x, z, 0.4) && clear((x + cx) / 2 - dx * 0.1, (z + cz) / 2 - dz * 0.1, 0.05)) return { x, z, dx, dz, cx, cz };
        return null; };
      // 1. onto a table
      const tables = room.blockers.filter(k => (k.y1 ?? 1) > 0.6 && (k.y1 ?? 1) < 0.95 && k.x1 - k.x0 > 0.55 && k.z1 - k.z0 > 0.55 && k.x1 - k.x0 < 2.5 && k.z1 - k.z0 < 2.5
        && Math.abs(fl((k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2)) < 0.01 && !room.blockers.some(o => o !== k && (o.y1 ?? 1) > k.y1 && inside(o, (k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2, -0.35)));
      let tb = null, ap = null; for (const k of tables) { ap = approach(k); if (ap) { tb = k; break; } }
      out.table = !!tb;
      if (tb) {
        tp(ap.x, ap.z); face(ap.dx, ap.dz); P.flatMove = { x: 0, z: -1 }; P.jump(4.6);
        for (let i = 0; i < 60; i++) { RS.sim(1 / 30, 1 / 30); if (inside(tb, P.head.x, P.head.z, 0.2)) P.flatMove = { x: 0, z: 0 }; }
        P.flatMove = { x: 0, z: 0 }; step(1);
        out.on = { top: tb.y1, floor: +(P.floorY || 0).toFixed(3), air: +(P.airY || 0).toFixed(3), over: inside(tb, P.head.x, P.head.z), eye: +(P.head.y - (P.floorY || 0)).toFixed(2) };
        P.flatPitch = -0.35; RS.sim(1 / 30, 1 / 30); window.__shotOn = RS.shot();      // (the view from on top)
        // off the far edge: down to the floor again
        P.flatMove = { x: 0, z: -1 }; step(1.4); P.flatMove = { x: 0, z: 0 }; step(1);
        out.off = { floor: +(P.floorY || 0).toFixed(3), air: +(P.airY || 0).toFixed(3), over: inside(tb, P.head.x, P.head.z) };
      }
      // 2. a wall or a tall shelf: the jump doesn't get you on it, or in it
      out.tall = [];
      for (const k of room.blockers.filter(k => (k.y1 ?? 1) >= 1.4 && k.x1 - k.x0 > 0.3 && k.z1 - k.z0 > 0.3)) { const a = approach(k); if (!a) continue;
        tp(a.x, a.z); face(a.dx, a.dz); P.flatMove = { x: 0, z: -1 }; P.jump(4.6); step(1.2); P.flatMove = { x: 0, z: 0 }; step(0.8);
        out.tall.push({ y1: k.y1, floor: +(P.floorY || 0).toFixed(3), in: inside(k, P.head.x, P.head.z) }); if (out.tall.length >= 4) break; }
      // 3. a 20cm ledge: walked onto; a 45cm box: not without a jump
      let sx = null, sz = null; const nav = room.nav; for (let k = 0; nav && k < nav.free.length && sx == null; k += 7) { if (!nav.free[k]) continue; const c = nav.center(k); if (clear(c.x, c.y, 1.6)) { sx = c.x; sz = c.y; } }
      if (sx != null) {
        const low = { x0: sx - 0.5, x1: sx + 0.5, z0: sz - 1.2, z1: sz - 0.4, y1: 0.2 }; room.blockers.push(low);
        tp(sx, sz); face(0, -1); P.flatMove = { x: 0, z: -1 }; for (let i = 0; i < 40 && !inside(low, P.head.x, P.head.z, 0.2); i++) RS.sim(1 / 30, 1 / 30); P.flatMove = { x: 0, z: 0 }; step(0.6);
        out.step = { floor: +(P.floorY || 0).toFixed(3), over: inside(low, P.head.x, P.head.z) }; low.y1 = 0.45;
        tp(sx, sz); face(0, -1); P.flatMove = { x: 0, z: -1 }; step(1); P.flatMove = { x: 0, z: 0 }; step(0.3);
        out.knee = { floor: +(P.floorY || 0).toFixed(3), in: inside(low, P.head.x, P.head.z) };
        room.blockers.splice(room.blockers.indexOf(low), 1);
      }
      // 4. jumping about all round the furniture: never inside anything above your feet
      out.stuck = []; let n = 0; const seed = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
      for (const k of tables.slice(0, 12)) { const a = approach(k); if (!a) continue; tp(a.x, a.z);
        for (let j = 0; j < 4; j++) { const ang = seed() * 6.28; face(Math.cos(ang), Math.sin(ang)); P.flatMove = { x: 0, z: -1 }; if (seed() < 0.7) P.jump(4.6); step(0.9); P.flatMove = { x: 0, z: 0 }; step(0.6); n++;
          const feet = (P.floorY || 0) + (P.airY || 0), hit = room.blockers.find(o => (o.y1 ?? 1) > feet + 0.3 && inside(o, P.head.x, P.head.z, 0.08));
          if (hit || (P.airY || 0) > 0.01) out.stuck.push({ at: [+P.head.x.toFixed(2), +P.head.z.toFixed(2)], feet: +feet.toFixed(2), air: P.airY, box: hit && [hit.x0, hit.x1, hit.z0, hit.z1, hit.y1] }); } }
      out.jumps = n;
      return out;
    });
    console.log('  ' + JSON.stringify(r));
    C.ok(r.table, 'no pub table to jump onto');
    if (r.on) C.ok(Math.abs(r.on.floor - r.on.top) < 0.02 && r.on.air === 0 && r.on.over && r.on.eye > 1.4, `a jump didn't land on the table and stand on it: ${JSON.stringify(r.on)}`);
    if (r.off) C.ok(r.off.floor < 0.05 && r.off.air === 0 && !r.off.over, `walking off the table didn't drop back to the floor: ${JSON.stringify(r.off)}`);
    C.ok(r.tall.length > 0, 'no wall or tall shelf to try');
    for (const t of r.tall) C.ok(t.floor < 1.35 && !t.in,      /* (on a bench in front of it is fine) */ `a jump got onto (or into) something ${t.y1}m tall: ${JSON.stringify(t)}`);
    C.ok(r.step && Math.abs(r.step.floor - 0.2) < 0.02 && r.step.over, `didn't step up onto a 20cm ledge: ${JSON.stringify(r.step)}`);
    C.ok(r.knee && r.knee.floor < 0.05 && !r.knee.in, `walked straight onto (or into) a 45cm box: ${JSON.stringify(r.knee)}`);
    C.ok(r.jumps >= 20 && !r.stuck.length, `stuck in the furniture after ${r.jumps} jumps: ${JSON.stringify(r.stuck.slice(0, 3))}`);
    if (process.env.SHOTS) { const url = await p.evaluate(() => window.__shotOn); if (url) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); fs.writeFileSync(process.env.SHOTS + '/jumpon-table.jpg', Buffer.from(url.split(',')[1], 'base64')); } }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
