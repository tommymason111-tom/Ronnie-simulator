// WHAT A WALK DOES BESIDES GOING STRAIGHT (js/gait.js, js/main.js SquadPuppet), on other players' bodies as the network moves them, in the empty test grid, on a fake clock:
// - stopping dead's one short step and a settle of an inch: the hips don't dip (they went down 8 to 10 cm)
// - turning on the spot they step round under themselves, and don't lean out over their feet (they went 7 cm forwards and back)
// - setting off sideways, or going straight back the other way, doesn't haul the hips down
// - up and down the pub's steps (10 cm each) the body rises and falls in half a stride, never all in one picture
// - the squad, turned to you and back to the way they're going in every picture, walk with their hips straight ahead
// - over a real connection (15 to 20 positions a second, late and uneven) somebody walking steadily is seen walking steadily
// - a pint in the hand stays upright and still as they walk
//   WHO=ronnie,ian: who (ronnie,chloe unless it says)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('walkmoves'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.setDefaultTimeout(150000); await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); } catch (e) { /* nothing */ } });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const all = await p.evaluate(async (WHO) => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, nap = (n) => new Promise(q => setTimeout(q, n)), mod = (n) => import(performance.getEntriesByType('resource').map(e => e.name).find(u => new RegExp('/js/' + n + '\\.js').test(u))), { FLOOR } = await mod('ragdoll'), { pushPose } = await mod('net'), G = await mod('grips'), out = {}, real = performance.now.bind(performance);
      for (const c of RS.cast) { c.active = false; if (c.rag) c.rag.group.visible = false; }
      for (const who of WHO) { const av = RS.net.makeAvatar({ id: 'wm' + who, name: '', char: who }), r = av.c.rag, g = () => av.c.gait, o = out[who] = {}; for (let i = 0; i < 900 && !(r.modelLoaded && r.clips && r.digits); i++) await nap(30);
        const P = { t: 'p', c: who, h: [0, 1.62, 0], q: [0, 0, 0, 1], l: [-.25, 1, -.05], rh: [.25, 1, -.05], s: 1, st: 0, flat: 1 }, V = new T.Vector3(); let x, z;
        const put = () => { const y = FLOOR.at ? FLOOR.at(x, z) : 0; P.h = [x, 1.62 + y, z]; P.l = [x - .25, 1 + y, z - .05]; P.rh = [x + .25, 1 + y, z - .05]; };
        const hips = () => { const k = r.defs.findIndex(d => d.name === 'pelvis'); return r._fk[k].p.y; };      // (as it's drawn)
        // (the camera goes along with them: from 5 m off a hold's worked out a cheaper way)
        const go = (sec, vel, each) => { x = 0; z = 0; RS.player.rig.position.set(3, 0, 0); put(); av.first = true; av.walkW = 0; av.spd = null; for (let i = 0; i < 90; i++) av.update(1 / 60, P); const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { const [vx, vz] = vel(i / 60); x += vx / 60; z += vz / 60; RS.player.rig.position.set(x + 3, 0, z); put(); av.update(1 / 60, P); each(i / 60, i); } };
        // (stopping: how far under where they stand the hips go)
        { const y = []; go(4, t => [0, t < 2 ? -1.35 : 0], (t) => { if (t > 2.05) y.push(hips()); }); const stand = y[y.length - 1]; o.stop = +((stand - Math.min(...y)) * 100).toFixed(1); }
        // (stood there, turning to look at you: how far their head goes, forwards and back, and up and down)
        { x = 0; z = 0; put(); av.first = true; av.walkW = 0; av.spd = null; r.placeAt(0, 0, r.yaw); const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), k = r.defs.findIndex(d => d.name === 'head'), fa = [], ud = []; for (let i = 0; i < 240; i++) { q.setFromAxisAngle(up, .7 * Math.min(1, Math.max(0, (i - 120) / 50))); P.q = q.toArray(); av.update(1 / 60, P); if (i > 100) { V.copy(r._fk[k].p).sub(r.root); fa.push(V.x * Math.sin(r.yaw) + V.z * Math.cos(r.yaw)); ud.push(V.y); } } P.q = [0, 0, 0, 1];
          const w = (a) => Math.round((Math.max(...a) - Math.min(...a)) * 1000); o.turn = [w(fa), w(ud)]; }
        // (a sharp turn sideways, and straight back the other way, at six moments of a stride: how far the hips are hauled down, on the average)
        for (const [nm, v, a0, a1] of [['side', 1.35, 0, Math.PI / 2], ['back', 2.34, Math.PI / 2, -Math.PI / 2]]) { const q = []; for (let n = 0; n < 6; n++) { let d = 0; const t0 = 1.5 + n * .18; go(t0 + 1.4, t => { const a = a0 + (a1 - a0) * Math.min(1, Math.max(0, (t - t0) / .2)); return [Math.sin(a) * v, -Math.cos(a) * v]; }, () => { d = Math.max(d, g().dropFinal || 0); }); q.push(d * 100); } o[nm] = +(q.reduce((a, b) => a + b, 0) / 6).toFixed(1); }
        // (steps of 10 cm, 62 cm apart, up then down again: the fastest the hips' height changes its mind)
        { const was = FLOOR.at; for (const [nm, up] of [['up', 1], ['down', -1]]) { const f = (x, z) => { const n = z > -2 ? 0 : z > -2.62 ? 1 : 2; return (up > 0 ? n : 2 - n) * .1; }; FLOOR.at = f; const y = []; go(3, () => [0, -1.35], (t) => { if (t > 1) y.push(hips() + (r.root.y || 0) + (r.group.position.y || 0)); }); let a = 0; for (let i = 2; i < y.length; i++) a = Math.max(a, Math.abs(y[i] - 2 * y[i - 1] + y[i - 2]) * 3600); o[nm] = Math.round(a); o[nm + 'Rise'] = +(Math.max(...y) - Math.min(...y)).toFixed(3); } FLOOR.at = was; }
        // (turned 26 degrees off before the walk's worked out and back again after, as character.js turns the squad)
        { const c = av.c; r.placeAt(0, 0, 0); let m = 0, zz = 0; for (let i = 0; i < 180; i++) { zz += 1.35 / 60; r.root.set(0, r.root.y, zz); r.moveVel && r.moveVel.set(0, 0, 1.35); r.yaw = .45; c.t = (c.t || 0) + 1 / 60; c.setIdlePose(c.t); c.walkPose(1 / 60, 1.35, 1); r.yaw = 0; r.animate(1 / 60); if (i > 90) { const q = r.pose.pelvis, y = 2 * Math.atan2(q.y, q.w); o._h = (o._h || 0) + y; m++; } } o.hips = +(o._h / m * 57.3).toFixed(1); delete o._h; r.moveVel && r.moveVel.set(0, 0, 0); }
        // (over a connection: what they're sent, when it comes, and how fast they're seen going from picture to picture)
        for (const [nm, hz, jit, late] of [['net20', 20, 40, .05], ['net15', 15, 60, .08]]) { let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, wire = []; let st = 0, sz = 0, send = 0; const Q = av.p; while (st < 5) { const dt = (1 + (rnd() - .5) * .3) / 60; st += dt; sz -= (st > .5 ? 1.35 : 0) * dt; if ((send -= dt) <= 0) { send += 1 / hz; const q3 = (v) => Math.round(v * 1000) / 1000; let lag = 50 + rnd() * jit; if (rnd() < late) lag += 80 + rnd() * 120; wire.push({ at: st * 1000 + lag, m: { ...P, h: [0, 1.62, q3(sz)], l: [-.25, 1, q3(sz - .05)], rh: [.25, 1, q3(sz - .05)], ts: Math.round(st * 1000 + 5000) } }); } }
          for (let i = 1; i < wire.length; i++) wire[i].at = Math.max(wire[i].at, wire[i - 1].at); let clock = wire[0].at, wi = 0, pz = null; performance.now = () => 1e6 + clock; Q.buf = []; Q.pose = null; av.first = true; av.walkW = 0; av.spd = null; const v = [];
          while (clock < 4900) { clock += 1000 / 60; while (wi < wire.length && wire[wi].at <= clock) { const w = wire[wi++]; pushPose(Q, w.m, 1e6 + w.at); } if (!Q.pose) continue; av.update(1 / 60, Q.pose); if (pz != null && clock > 1700) v.push((pz - r.root.z) * 60); pz = r.root.z; }
          performance.now = real; Q.buf = []; Q.pose = null; v.sort((a, b) => a - b); o[nm] = [+v[Math.floor(v.length * .01)].toFixed(2), +v[Math.floor(v.length * .99)].toFixed(2)]; }
        // (a pint, and how far under the shoulder the elbow hangs)
        { const it = RS.items.spawn('pint', new T.Vector3(0, 1.2, -.4)); it.obj.scale.setScalar(1); for (let i = 0; i < 400 && it.waiting; i++) await nap(20); const q = [], ht = [], el = []; const up0 = av.update.bind(av); const hold = (dt, pp) => { pp.rh = [x + .18, 1.41, z - .4]; G.holdItem(r, 'lArmR', it.obj, it.type, { level: true }); av.carry = performance.now(); up0(dt, pp); }; av.update = hold;
          go(4, () => [0, -1.35], (t) => { if (t > 1.5) { it.obj.updateWorldMatrix(true, false); q.push(it.obj.getWorldQuaternion(new T.Quaternion())); it.obj.getWorldPosition(V); ht.push(V.y); { const at = (n, e) => { const k = r.defs.findIndex(d => d.name === n); return new T.Vector3().copy(r.defs[k][e]).sub(r.defs[k].center).applyQuaternion(r._fk[k].q).add(r._fk[k].p); }; el.push(at('uArmR', 'a').y - at('lArmR', 'a').y); } } }); av.update = up0; G.releaseItem(r, 'lArmR'); RS.items.remove(it);
          const m = new T.Quaternion(0, 0, 0, 0); for (const a of q) { const s = a.dot(q[0]) < 0 ? -1 : 1; m.x += a.x * s; m.y += a.y * s; m.z += a.z * s; m.w += a.w * s; } m.normalize(); o.pint = +(Math.max(...q.map(a => a.angleTo(m))) * 57.3).toFixed(1); o.pintY = +((Math.max(...ht) - Math.min(...ht)) * 50).toFixed(1); o.elbow = +(el.reduce((a, b) => a + b, 0) / el.length * 100).toFixed(1); }
        r.group.visible = false; av.dispose && av.dispose(); }
      return out; }, (process.env.WHO || 'ronnie,chloe').split(','));
    for (const [who, o] of Object.entries(all)) { console.log('  ' + who + ' ' + JSON.stringify(o));
      C.ok(o.stop < 4, `${who}: stopping dead from a walk, the hips dip ${o.stop} cm under where they stand (somebody real: 2 to 3)`);
      C.ok(o.turn[0] < 25 && o.turn[1] < 22, `${who}: turning round where they stand, the head goes ${o.turn[0]} mm forwards and back and ${o.turn[1]} up and down (under 25 and 22)`);
      C.ok(o.side < 6 && o.back < 6, `${who}: turning sharply sideways hauls the hips down ${o.side} cm, and straight back the other way ${o.back} (under 6, averaged round the stride)`);
      C.ok(o.up < 70 && o.down < 90 && o.upRise > .15 && o.downRise > .15, `${who}: a 10 cm step jolts the body at ${Math.max(o.up, o.down)} m/s/s (up ${o.up}, down ${o.down}; rose ${o.upRise}, fell ${o.downRise} m)`);
      C.ok(Math.abs(o.hips) < 6, `${who}: walking straight ahead, turned to you and back in every picture, the hips point ${o.hips} degrees to one side`);
      C.ok(o.net20[0] > 1.1 && o.net20[1] < 1.6 && o.net15[0] > 1 && o.net15[1] < 1.75, `${who}: a steady 1.35 m/s walk over a connection is seen going ${o.net20.join(' to ')} m/s (20 a second), ${o.net15.join(' to ')} (15 a second)`);
      C.ok(o.pint < 8 && o.pintY < 2, `${who}: a pint carried walking turns ${o.pint} degrees in the hand and goes ${o.pintY} cm up and down`);
      C.ok(o.elbow > 6, `${who}: carrying the pint, the elbow's ${o.elbow} cm under the shoulder (an arm with something in it hangs: over 6)`); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
