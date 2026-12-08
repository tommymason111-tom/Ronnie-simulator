// PERSONAL SPACE (js/bodyspace.js, 2.31.356; the owner: "it must NOT be possible to see inside another player's model. I
// stood too close to this player and could see inside their head"). On an upright phone (390x844):
//  - solo, free roam on the blank test grid: you and Tommy walk straight into each other (him at you, you at him) for 4s. You never
//    get inside him (your eyes stay a body's width off his middle) and your camera's never inside his body; the view
//    doesn't jitter while you're pressed against him. With the push switched off the same walk DOES end up inside him
//    (so the test can see the bug), and then the backstop leaves him out of the drawing.
//  - solo, Search & Destroy in Lewis's garden: you chase a team-mate bot; the same checks. A shot face to face with
//    them (SHOT=1 writes it to /tmp/bodyspace_snd.png). PART=pub,snd,room picks.
//  - a room of two real games (host and guest, the garden): both walk straight at each other at once; on each phone the
//    other's body never has the camera in it.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, ev } from './lib/room.mjs';
import fs from 'fs';

// in the page: aim at a body, walk at it a frame, and measure how close your eyes got to it
const KIT = () => {
  const V = RS.THREE.Vector3, P = RS.player, cam = new V(), a = new V(), b = new V();
  const flat = (c) => { const r = c.rag; r.drawn(r.animPos('pelvis', a)); r.drawn(r.animPos('head', b)); P.camera.getWorldPosition(cam);
    const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, t = L > 1e-9 ? Math.max(0, Math.min(1, ((cam.x - a.x) * dx + (cam.z - a.z) * dz) / L)) : 0;
    return Math.hypot(a.x + dx * t - cam.x, a.z + dz * t - cam.z); };
  const aim = (c) => { const r = c.rag; r.drawn(r.animPos('head', b)); P.camera.getWorldPosition(cam); const yw = Math.atan2(-(b.x - cam.x), -(b.z - cam.z)); P.flatYaw = yw - P.rig.rotation.y; P.flatPitch = 0; };
  const put = (x, z) => { P.rig.updateMatrixWorld(true); P.camera.getWorldPosition(cam); P.rig.position.x += x - cam.x; P.rig.position.z += z - cam.z; };
  // walk at c for secs (dt 1/30): each frame the flat distance from your eyes to their middle, whether the camera's inside them, how far you moved
  const run = (c, secs, also) => { const out = { min: 9, inside: 0, frames: 0, maxStep: 0, flips: 0, touch: 0 }; let prev = null, pv = null;
    for (let t = 0; t < secs; t += 1 / 30) { aim(c); P.flatMove = { x: 0, z: -1 }; if (also) also(); RS.sim(1 / 30, 1 / 30);
      const d = flat(c); P.camera.getWorldPosition(cam); out.frames++; if (d < out.min) out.min = d; if (d < 0.7) out.touch++;
      if (RS.bodySpace.inside(c, cam)) out.inside++;
      if (prev) { const sx = cam.x - prev.x, sz = cam.z - prev.z, st = Math.hypot(sx, sz); out.maxStep = Math.max(out.maxStep, st);
        if (pv && d < 0.7 && (sx * pv.x + sz * pv.z) < -1e-6 && st > 0.01) out.flips++; pv = { x: sx, z: sz }; }
      prev = cam.clone(); }
    P.flatMove = { x: 0, z: 0 }; out.min = +out.min.toFixed(3); out.maxStep = +out.maxStep.toFixed(3); return out; };
  // the backstop: would this body be drawn from where the camera is now?
  const hidden = (c) => { const hid = RS.bodySpace.hide(P.camera, RS.bodySpace.chars(), RS.selfBody() && RS.selfBody().c); const h = hid.includes(c.rag.group); RS.bodySpace.show(); return h; };
  window.__bs = { flat, aim, put, run, hidden };
};

export default async function () {
  const C = checker('bodyspace'), b = await launch(), PART = (process.env.PART || 'pub,snd,room').split(',');      // (PART=snd: just that one)
  try {
    // ---- solo, the test grid: you and Tommy walk into each other ----
    if (PART.includes('pub')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'grid', mode: 'roam', dev: true });      // (the blank test grid: open floor, nothing else in the way)
      await p.evaluate(() => RS.renderer.setAnimationLoop(null)); await p.evaluate(KIT);
      const r = await p.evaluate(() => { const P = RS.player, T = RS.cast[0], S = window.__bs, V = RS.THREE.Vector3, h = new V();
        const go = (push) => { const keep = P.bodyPush; if (!push) P.bodyPush = null;
          RS.sim(0.5, 1 / 30); T.rag.drawn(T.rag.animPos('head', h)); const yw = T.yaw || 0; S.put(h.x + Math.sin(yw) * 2.5, h.z + Math.cos(yw) * 2.5); RS.sim(0.2, 1 / 30);
          const o = S.run(T, 4, () => { P.camera.getWorldPosition(h); if (T.state === 'idle' || (T.state === 'walk' && Math.random() < 0.2)) T.goTo(h.x, h.z, 1.2); });
          P.bodyPush = keep; return o; };
        const on = go(true), off = go(false);
        // a teleport straight into him (a blink, a lag spike): the backstop leaves him out of the drawing
        RS.sim(3, 1 / 30); T.rag.drawn(T.rag.animPos('head', h)); const hy = h.y; S.put(h.x, h.z); P.rig.updateMatrixWorld(true);
        const tp = { inside: RS.bodySpace.inside(T, P.camera.getWorldPosition(h)), hidden: S.hidden(T), camY: +h.y.toFixed(2), headY: +hy.toFixed(2), knock: !!P.knock, st: T.state };
        return { on, off, tp, state: T.state }; });
      console.log('  grid, you + Tommy: ' + JSON.stringify(r));
      C.ok(r.on.touch > 10, `you and Tommy never met (nothing tested): ${JSON.stringify(r.on)}`);
      C.ok(r.on.inside === 0, `your camera was inside Tommy on ${r.on.inside} frames`);
      C.ok(r.on.min >= 0.38, `your eyes got ${r.on.min}m from Tommy's middle (inside his body)`);
      C.ok(r.on.maxStep < 0.2 && r.on.flips <= 4, `walking into Tommy jittered (biggest step ${r.on.maxStep}m, ${r.on.flips} back-and-forths)`);
      C.ok(r.off.min < 0.3, `with the push off you never got into Tommy: the test isn't testing anything (${JSON.stringify(r.off)})`);
      C.ok(r.tp.inside && r.tp.hidden, `teleported into Tommy's head: ${r.tp.inside ? 'he was still drawn (the backstop didn\'t leave him out)' : 'not counted as inside him'}`);
      C.ok(!p.errors.length, 'page errors (grid): ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close();
    }
    // ---- solo, Search & Destroy in the garden: walk into a team-mate ----
    if (PART.includes('snd')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'garden', mode: 'snd' });
      await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 900 && s.phase !== 'live'; i++) RS.sim(1 / 30, 1 / 30); }); await p.evaluate(KIT);
      const r = await p.evaluate(() => { const s = RS.director.snd, me = s.mine(), f = me && [...s.F.values()].find(f => f.bot && f.team === me.team && s.puppets.get(f.id)); if (!f) return { none: true, phase: s.phase };
        const c = s.puppets.get(f.id).c, S = window.__bs, h = new RS.THREE.Vector3(); RS.sim(0.2, 1 / 30); c.rag.drawn(c.rag.animPos('head', h)); S.put(h.x + 1.5, h.z); RS.sim(0.1, 1 / 30);
        const o = { min: 9, inside: 0, frames: 0, maxStep: 0, flips: 0, touch: 0 };      // (they run about: keep after them, a second at a time, up to 10s)
        for (let k = 0; k < 10 && o.touch < 45; k++) { const q = S.run(c, 1); o.min = Math.min(o.min, q.min); o.maxStep = Math.max(o.maxStep, q.maxStep); for (const n of ['inside', 'frames', 'flips', 'touch']) o[n] += q[n]; } // face to face: step in right in front of their face (the push puts you back out), looking at them
        c.rag.drawn(c.rag.animPos('head', h)); const yw = c.rag.yaw || 0; S.put(h.x + Math.sin(yw) * 0.25, h.z + Math.cos(yw) * 0.25); S.aim(c); RS.sim(1 / 30, 1 / 30); S.aim(c); RS.sim(1 / 30, 1 / 30); S.aim(c);
        o.faceGap = +S.flat(c).toFixed(3); o.faceInside = RS.bodySpace.inside(c, RS.player.camera.getWorldPosition(h)); o.who = f.name; o.phase = s.phase; o.hiddenNow = S.hidden(c); return o; });
      console.log('  garden S&D, you + a team-mate: ' + JSON.stringify(r));
      C.ok(!r.none, `no team-mate bot in solo S&D: ${JSON.stringify(r)}`);
      if (!r.none) {
        C.ok(r.touch > 5, `you never reached your team-mate (nothing tested): ${JSON.stringify(r)}`);
        C.ok(r.inside === 0 && r.min >= 0.38, `S&D: your camera got inside your team-mate (${r.inside} frames, ${r.min}m from their middle)`);
        C.ok(!r.faceInside && r.faceGap >= 0.38, `stepping into your team-mate's face left the camera inside them (${r.faceGap}m from their middle)`);
        C.ok(!r.hiddenNow, 'face to face with your team-mate, the backstop hid them (the push should keep you out of them)');
        const url = await p.evaluate(() => { RS.draw(); return RS.renderer.domElement.toDataURL('image/png'); });      // (the drawing as the game draws it, backstop and all)
        if (process.env.SHOT) fs.writeFileSync('/tmp/bodyspace_snd.png', Buffer.from(url.split(',')[1], 'base64'));
      }
      C.ok(!p.errors.length, 'page errors (S&D): ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close();
    }
    // ---- a room of two real games: both walk at each other ----
    if (PART.includes('room')) {
      const host = await startRoomHost();
      try {
        const H = await newPage(b, { width: 390, height: 844, mobile: true }), G = await newPage(b, { width: 390, height: 844, mobile: true });
        await openMenu(H, host.url); await openMenu(G, host.url);
        const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'GUESTY', 'chloe'); await readyUp(G);
        await sleep(800); await pickGame(H, 'garden', 'roam'); await Promise.all([tapIn(H), tapIn(G)]);
        for (const p of [H, G]) { await ev(p, () => RS.renderer.setAnimationLoop(null)); await ev(p, KIT); }
        const other = () => { const q = [...RS.net.players.values()][0]; return q && q.avatar && q.avatar.c; };
        // let poses flow a moment, then the guest steps 3m off the host
        const tick = (p, secs) => ev(p, (s) => RS.sim(s, 1 / 30), secs);
        for (let i = 0; i < 15; i++) { await Promise.all([tick(H, 0.1), tick(G, 0.1)]); await sleep(60); }
        const hp = await ev(H, () => { const v = RS.player.camera.getWorldPosition(new RS.THREE.Vector3()); return [v.x, v.z]; });
        // (the guest 1.6m off the host, on a side with nothing in between: no table, hedge or wall)
        await ev(G, (hp) => { const R = RS.room, bl = (R.blockers || []).filter(b => (b.y1 ?? 1) > 0.4), B = R.bounds;
          const clear = (x, z) => (!B || (x > B.x0 + 0.4 && x < B.x1 - 0.4 && z > B.z0 + 0.4 && z < B.z1 - 0.4)) && !bl.some(b => x > b.x0 - 0.35 && x < b.x1 + 0.35 && z > b.z0 - 0.35 && z < b.z1 + 0.35);
          for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = hp[0] + Math.cos(a) * 1.6, z = hp[1] + Math.sin(a) * 1.6; let ok = true;
            for (let i = 1; i <= 10 && ok; i++) ok = clear(hp[0] + (x - hp[0]) * i / 10, hp[1] + (z - hp[1]) * i / 10);
            if (ok) { window.__bs.put(x, z); return; } }
          window.__bs.put(hp[0] + 1.6, hp[1]); }, hp);
        for (let i = 0; i < 15; i++) { await Promise.all([tick(H, 0.1), tick(G, 0.1)]); await sleep(60); }
        // both walk at each other (a frame at a time, each game in about real time: the other's body is drawn from the room's
        // poses on a real clock, so bigger steps would let it jump at you between frames the way it never does in play)
        const step = (p) => ev(p, (src) => { const c = (0, eval)(src)(); if (!c) return null; const o = window.__bs.run(c, 1 / 60); const a = window.__acc || (window.__acc = { min: 9, inside: 0, touch: 0, maxStep: 0 });
          a.min = Math.min(a.min, o.min); a.inside += o.inside; a.touch += o.touch; a.maxStep = Math.max(a.maxStep, o.maxStep); return a; }, '(' + other.toString() + ')');
        let rh = null, rg = null; for (let i = 0; i < 150; i++) { [rh, rg] = await Promise.all([step(H), step(G)]); await sleep(20); }
        const diag = (p) => ev(p, () => { const P = RS.player, v = P.camera.getWorldPosition(new RS.THREE.Vector3()); return { at: [+v.x.toFixed(2), +v.z.toFixed(2)], ml: !!P.menuLock, st: !!P.stunned, em: !!P.emoteLock, lk: P.locked, n: RS.net.players.size, av: !![...RS.net.players.values()][0]?.avatar, run: RS.director.running }; });
        console.log(`  room diag: ${JSON.stringify(await diag(H))} ${JSON.stringify(await diag(G))}`);
        console.log(`  room, host sees guest: ${JSON.stringify(rh)}; guest sees host: ${JSON.stringify(rg)}`);
        for (const [n, r] of [['host', rh], ['guest', rg]]) {
          C.ok(r && r.touch > 5, `room: the two never met on the ${n}'s phone (nothing tested): ${JSON.stringify(r)}`);
          if (r) C.ok(r.inside === 0 && r.min >= 0.34, `room: on the ${n}'s phone the camera got inside the other player (${r.inside} frames, ${r.min}m from their middle)`);
        }
        C.ok(!H.errors.length && !G.errors.length, 'page errors (room): ' + [...new Set([...H.errors, ...G.errors])].slice(0, 3).join(' | '));
      } finally { await host.close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
