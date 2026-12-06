// RUN THE PUB'S START (a phone held upright first):
//   - you start behind the bar, facing the punters, every night and after a restart; in a room of 12 each player has
//     their own spot back there (not on each other, not on the staff, not in the counters)
//   - the pub's already going: that night's crowd is in from the first second (a quiet night a few, a Friday busy, the
//     cup final rammed: before, it was empty), sat in real seats (one each), stood clear of the furniture and each
//     other, and their first orders come over the first minute, not all at once
//   - the GUINNESS tap: a glass put under it, poured, can be picked up again (a tap on it was taken as a tap on the
//     tap: "grab a pint glass first"), before, during and after the pour; in a headset too
// Screenshots of each night's start in SHOT_DIR (default /tmp).
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import fs from 'fs';

const STAFF = (x, z) => x > 3.3 && x < 5.45 && z > -8.2 && z < -1.3;      // the floor behind the bar, between the counters

export default async function () {
  const C = checker('runpubstart'), b = await launch(), dir = process.env.SHOT_DIR || '/tmp';
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), res = {};
    for (const id of ['runpub1', 'runpub', 'runpub3']) {
      await startGame(p, { place: 'pub', mode: id });
      res[id] = await p.evaluate(() => {
        RS.renderer.setAnimationLoop(null); RS.sim(0.2, 1 / 30);
        const rp = RS.director.runpub, P = RS.player, q = P.rig.position, room = RS.room, fwd = P.fwd;
        const ps = rp.punters.filter(c => !c.disposed), seats = ps.filter(c => c.rp.seat).map(c => c.rp.seat.join(','));
        const solid = (room.blockers || []).filter(b => b.y1 > 0.3);
        const inFurn = ps.filter(c => !c.seated).filter(c => solid.some(b => c.pos.x > b.x0 + 0.05 && c.pos.x < b.x1 - 0.05 && c.pos.z > b.z0 + 0.05 && c.pos.z < b.z1 - 0.05)).map(c => c.name);
        const stood = ps.filter(c => !c.seated), close = [];
        for (let i = 0; i < stood.length; i++) for (let j = i + 1; j < stood.length; j++) if (Math.hypot(stood[i].pos.x - stood[j].pos.x, stood[i].pos.z - stood[j].pos.z) < 0.45) close.push(stood[i].name + '/' + stood[j].name);
        return { at: [+q.x.toFixed(2), +q.z.toFixed(2)], fwdX: +fwd.x.toFixed(2), n: ps.length, seated: seats.length, dupSeats: seats.length - new Set(seats).size, inFurn, close,
          ordering: ps.filter(c => c.rp.order).length, phases: [...new Set(ps.map(c => c.rp.phase))] };
      });
      fs.writeFileSync(`${dir}/rpstart-${id}.jpg`, Buffer.from((await p.evaluate(() => RS.shot())).split(',')[1], 'base64'));
      console.log(`  ${id}: ${JSON.stringify(res[id])}`);
    }
    const [Q, F, H] = [res.runpub1, res.runpub, res.runpub3];
    for (const [k, r] of Object.entries(res)) {
      C.ok(STAFF(r.at[0], r.at[1]), `${k}: you don't start behind the bar: ${r.at}`);
      C.ok(r.fwdX < -0.5, `${k}: you aren't facing the punters across the bar: forward x ${r.fwdX}`);
      C.ok(r.dupSeats === 0, `${k}: ${r.dupSeats} people sat in someone else's seat`);
      C.ok(!r.inFurn.length, `${k}: stood inside the furniture: ${r.inFurn}`);
      C.ok(!r.close.length, `${k}: stood on top of each other: ${r.close}`);
      C.ok(r.ordering <= 2, `${k}: the opening crowd all ordered at once: ${r.ordering}`);
    }
    C.ok(Q.n >= 2 && Q.n < F.n && F.n < H.n, `the crowd at the start should grow with the night: ${[Q.n, F.n, H.n]}`);
    C.ok(F.n >= 8 && H.n >= 14, `Friday and the cup final should be busy from the start: ${[F.n, H.n]}`);
    C.ok(H.seated >= 6, `the cup final's crowd isn't sat down at the tables: ${H.seated}`);

    // the cup final's first orders: spread over the first minute or so, not in the first seconds
    const o = await p.evaluate(() => { const rp = RS.director.runpub, seen = new Set(), at = [];
      for (let t = 0; t < 80; t += 0.5) { RS.sim(0.5, 1 / 15); for (const c of rp.punters) if (c.rp.order && !seen.has(c)) { seen.add(c); at.push(Math.round(t)); } }
      return at; });
    console.log(`  cup final order times: ${o}`);
    C.ok(o.filter(t => t < 10).length <= 4, `too many orders in the first 10s: ${o}`);
    C.ok(o.length >= 6 && o.filter(t => t >= 30).length >= 2, `the opening orders didn't carry on through the first minute: ${o}`);

    // a restart puts you back behind the bar; a room of 12: each their own spot behind it
    const r = await p.evaluate(() => {
      const net = RS.net, out = []; RS.newGame('runpub'); RS.sim(0.1, 1 / 30); const q0 = RS.player.rig.position; out.push([q0.x, q0.z]);
      net.ws = { readyState: 1, send() {}, close() {} }; net.host = true; const ids = Array.from({ length: 12 }, (_, i) => 'p' + String(i).padStart(2, '0'));
      for (let i = 0; i < 12; i++) { net.id = ids[i]; net.players.clear(); for (const id of ids) if (id !== net.id) net.players.set(id, { id, name: id }); RS.newGame('runpub3'); const q = RS.player.rig.position; out.push([+q.x.toFixed(2), +q.z.toFixed(2)]); }
      net.players.clear(); net.ws = null; net.host = false;
      const staff = RS.cast.filter(c => c.rpJob === 'bar').map(c => [c.pos.x, c.pos.z]);
      const solid = (RS.room.blockers || []).filter(b => (b.y1 ?? 1) > 0.3).map(b => [b.x0, b.x1, b.z0, b.z1]);      // (the counters and fittings)
      const pun = RS.director.runpub.punters.filter(c => !c.disposed).map(c => [c.pos.x, c.pos.z]);
      return { out, staff, solid, pun }; });
    C.ok(STAFF(r.out[0][0], r.out[0][1]), `a restart doesn't put you behind the bar: ${r.out[0]}`);
    const twelve = r.out.slice(1);
    twelve.forEach((s, i) => { C.ok(STAFF(s[0], s[1]), `player ${i + 1} of 12 isn't behind the bar: ${s}`);
      C.ok(twelve.every((t, j) => j === i || Math.hypot(t[0] - s[0], t[1] - s[1]) > 0.6), `player ${i + 1} of 12 is on top of someone: ${s}`);
      C.ok(r.staff.every(t => Math.hypot(t[0] - s[0], t[1] - s[1]) > 0.6), `player ${i + 1} of 12 is on top of the bar staff: ${s}`);
      C.ok(r.pun.every(t => Math.hypot(t[0] - s[0], t[1] - s[1]) > 0.6), `player ${i + 1} of 12 is on top of a punter: ${s}`);
      C.ok(!r.solid.some(b => s[0] > b[0] - 0.2 && s[0] < b[1] + 0.2 && s[1] > b[2] - 0.2 && s[1] < b[3] + 0.2), `player ${i + 1} of 12 starts in the counters or fittings: ${s}`); });

    // THE GUINNESS TAP on a phone: a glass under it (not poured), mid-pour and poured: a tap on it picks it up
    for (const when of ['before', 'mid', 'after']) {
      const pt = await p.evaluate((when) => {
        RS.newGame('runpub'); RS.sim(0.2, 1 / 30); const rp = RS.director.runpub, bar = rp.bar, s = bar.st.tap, P = RS.player, T = RS.THREE;
        for (const c of rp.punters.slice()) rp.remove(c);      // (nobody in the way of the tap)
        const g = RS.items.spawn('glass', s.at.clone().add(new T.Vector3(0, -0.06, 0))); g.resting = true; g.shelf = true; g.barStock = true;
        if (when !== 'before') { P.flatGrab(g); bar.autoFill = { st: s, it: g }; P.flatDrop(); g.heldBy = null; g.pos.copy(s.at).add(new T.Vector3(0, -0.06, 0)); g.resting = true; RS.sim(when === 'mid' ? 1 : 3.2, 1 / 30); }
        const it = RS.items.items.find(i => !i.dead && !i.heldBy && i.pos.distanceTo(s.at) < 0.2); if (!it) return null;
        // stand at the tap and look straight at it
        P.rig.position.set(s.at.x + 0.75, 0, s.at.z); RS.sim(0.05, 1 / 30); const h = P.camera.getWorldPosition(new T.Vector3()), d = it.pos.clone().sub(h);
        P.flatYaw = Math.atan2(-d.x, -d.z) - P.rig.rotation.y; P.flatPitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); RS.sim(0.05, 1 / 30);
        P.camera.updateMatrixWorld(true); const v = it.pos.clone().project(P.camera);
        window.__tapWant = it; return { type: it.type, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
      }, when);
      if (!pt) { C.ok(false, `tap (${when}): nothing standing under the tap`); continue; }
      await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(250);
      const got = await p.evaluate(() => { RS.sim(0.6, 1 / 30); const h = RS.player.flatHolder.held, it = window.__tapWant; return { held: h ? h.type : null, same: !!h && (h === it || h.type === 'pint'), filling: !!(h && h.filling), atTap: h ? +h.pos.distanceTo(RS.director.runpub.bar.st.tap.at).toFixed(2) : null }; });
      console.log(`  phone, Guinness tap (${when}): ${pt.type} → ${JSON.stringify(got)}`);
      C.ok(got.held && got.same && !got.filling, `phone: couldn't pick the ${pt.type} up from under the GUINNESS tap (${when}): ${JSON.stringify(got)}`);
      if (when === 'after') C.ok(got.held === 'pint', `phone: the poured Guinness isn't what you picked up: ${got.held}`);
      if (got.held) C.ok(got.atTap > 0.15, `phone: picked up (${when}) but it stayed stuck under the spout: ${got.atTap}`);
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));

    // THE GUINNESS TAP in a headset: hold a glass under it, it pours into your hand; put the pint down under it, pick it up again
    const q = await newPage(b, { width: 700, height: 500, xr: true });
    await q.goto('http://game.local/index.html?go=1&place=pub&mode=runpub');
    await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await q.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await q.evaluate(() => { const r = document.querySelector('.screen[data-s="intro"].on #intro-ready'); if (r) r.click(); RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
    await q.waitForFunction(() => RS.renderer.xr.isPresenting && RS.director.runpub, null, { timeout: 60000 });
    const v = await q.evaluate(async () => {
      const T = RS.THREE, P = RS.player, rp = RS.director.runpub, s = rp.bar.st.tap, wait = (ms) => new Promise(r => setTimeout(r, ms));
      for (const c of rp.punters.slice()) rp.remove(c);
      const ctl = xrd.controllers.right, h = P.hands.find(x => x.handedness === 'right') || P.hands[1];
      // the controller's spot (in the headset's space) that puts the hand at a point in the pub
      const handTo = async (w) => { P.rig.updateMatrixWorld(true); const l = w.clone().applyMatrix4(P.rig.matrixWorld.clone().invert()); ctl.position.set(l.x, l.y, l.z); await wait(250); };
      await handTo(s.at.clone().add(new T.Vector3(0, -0.06, 0)));
      const g = RS.items.spawn('glass', h.pos.clone()); P.grab(h); if (h.held !== g) { if (h.held) P.release(h, true); h.held = g; g.heldBy = h; }
      for (let k = 0; k < 160 && h.held && h.held.type === 'glass'; k++) await wait(250);      // (the headset's frames are slow in a test: as long as the 2.4s pour takes)
      const poured = h.held ? h.held.type : null, gd = h.held ? +h.held.pos.distanceTo(s.at).toFixed(3) : null, gy = h.held ? +(h.held.pos.y - s.at.y).toFixed(3) : null, same = h.held === g, inBar = rp.bar.held().includes(h.held), fill = rp.bar.fill.get('tap');
      P.release(h, true); const it = RS.items.items.find(i => !i.dead && i.type === poured); if (it) { it.pos.copy(s.at).add(new T.Vector3(0, -0.06, 0)); it.vel.set(0, 0, 0); it.resting = true; it.shelf = true; }
      await wait(600); P.grab(h);
      return { poured, gd, gy, same, inBar, fill, regrab: h.held ? h.held.type : null, tracked: h.tracked, dist: +h.pos.distanceTo(s.at).toFixed(2) };
    });
    console.log(`  VR, Guinness tap: ${JSON.stringify(v)}`);
    C.ok(v.poured === 'pint', `VR: holding a glass under the GUINNESS tap didn't pour a pint into your hand: ${JSON.stringify(v)}`);
    C.ok(v.regrab === 'pint', `VR: the pint left under the GUINNESS tap couldn't be picked up again: ${JSON.stringify(v)}`);
    C.ok(!q.errors.length, 'VR page errors: ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
