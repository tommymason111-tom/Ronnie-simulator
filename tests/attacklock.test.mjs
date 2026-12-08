// AN ATTACK STARTS WITH THEM RIGHT IN FRONT OF YOU, AND YOU WATCH IT (the owner, 2.31.335: "It takes too long for the
// attackers to get to people ... I want the attackers on the whole squad to just teleport in front of the person
// they're attacking, the person is then locked there and they have to watch the attack"; and "once the attack is
// finished you should be able to hit the attacker straight away"). On an upright phone, on your own, for EVERY attack key:
//   - on the attack's first frame the attacker's already stood in front of you (in reach, on a clear spot, facing you)
//   - you can't move (the stick held forward does nothing) and your view's held on them (a look away is eased back)
//   - the moment the attack's over you're let go, and the attacker can be hit on that very frame
//   - never stuck: the attacker knocked down or gone, the game over, a restart, two attacks at once, you mid-emote,
//     knocked down by something else, and the hard stop (you mid-emote: attacklockmp.test.mjs, where you have a body)
// Also on two maps the spot is never inside the furniture. SHOTS=dir saves a frame of each attack's start.
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const SHOTS = process.env.SHOTS || '';

// one attack from launch to the end, measured. In the page
const run1 = (id, key) => {
  const THREE = RS.THREE, D = RS.director, P = RS.player, sim = (n, f) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); f && f(i); } };
  RS.renderer.setAnimationLoop(null); D.nextAttackT = 1e9;
  const c = id === 'tommy' ? RS.tommy : RS.cast.find(x => x.id === id); if (!c || c.disposed || c.benched) return { skip: 'no ' + id };
  // (a clean start: nobody else mid-attack, you on your feet, somewhere new each time, looking somewhere else)
  for (const o of RS.cast) if (o.state === 'act') { o.cancelAction && o.cancelAction(); o.state = 'idle'; o.approach = 0; o.announceT = 0; o.signT = 0; o.announceNow = false; }
  D.pending = null; D.hold = null; RS.attackFx.endCutscene && RS.attackFx.endCutscene(); RS.attackFx.hideCard(); P.clearEffects(); for (let i = 0; i < 400 && (P.knock || P.throwAnim); i++) sim(1); sim(20);
  if (c === RS.tommy) { c.attacks = true; c.directed = true; c.tripping = 0; c.balling = false; c.ball = null; }
  for (let i = 0; i < 600 && (c.down || c.state === "act"); i++) sim(1);
  const yaw0 = P.flatYaw = (Math.random() - 0.5) * 2; P.flatPitch = 0.3;
  const h0 = P.head.clone(), out = { id, key };
  if (!D.launch({ c, attack: { key } })) return { skip: 'launch failed ' + id };
  RS.sim(1 / 30, 1 / 30);      // the attack's first frame
  const nav = RS.room.nav, pos = c.pos, d = Math.hypot(pos.x - P.head.x, pos.z - P.head.z), k = nav ? nav.idx(pos.x, pos.z) : -1;
  out.d0 = +d.toFixed(2); out.free = !nav || (k >= 0 && !!nav.free[k]);
  out.faceErr = +Math.abs(Math.atan2(Math.sin(c.rag.yaw - Math.atan2(P.head.x - pos.x, P.head.z - pos.z)), Math.cos(c.rag.yaw - Math.atan2(P.head.x - pos.x, P.head.z - pos.z)))).toFixed(2);
  out.locked0 = P.locked; out.imm0 = c.attackImmune;
  // pushing the stick forward for 1.5s (before anything lands): you stay put
  sim(45, () => { P.flatMove = { x: 0, z: -1 }; });
  P.flatMove = { x: 0, z: 0 };
  out.moved = +Math.hypot(P.head.x - h0.x, P.head.z - h0.z).toFixed(3);
  const off = () => { const cam = P.camera.getWorldPosition(new THREE.Vector3()), dir = P.camera.getWorldDirection(new THREE.Vector3()), h = c.headPos(new THREE.Vector3()).sub(cam).normalize(); return Math.acos(Math.max(-1, Math.min(1, dir.dot(h)))) * 180 / Math.PI; };
  out.view = +off().toFixed(1); out.turned = Math.abs(P.flatYaw - yaw0) > 0.01;
  if (!P.knock && !P.siuAnim && !(P.fx.spinLeft > 0) && !(P.fx.jig > 0)) { P.flatYaw += 1.2; sim(15); out.viewBack = +off().toFixed(1); }      // (a look away: eased back)
  // to the end of the attack: let go the frame it's over, and they can be hit there and then
  let n = 0, endAt = -1, freeAt = -1;
  const busy = () => c.busyAttacking || (D.pending && D.pending.who === c);
  while (n < 30 * 40) { const was = busy(); RS.sim(1 / 30, 1 / 30); n++; if (was && !busy() && endAt < 0) { endAt = n; out.lockedAtEnd = P.locked; out.immAtEnd = c.attackImmune; if (!c.down) { const V = THREE.Vector3, part = c.rag.parts.chest, pt = part.body.position; c.slapCool = 0; out.slapAtEnd = c.slap(part, new V(pt.x, pt.y, pt.z), new V(9, 0, 0)); } }
    if (!P.locked && freeAt < 0) freeAt = n; if (endAt > 0 && freeAt > 0) break; }
  out.lockLen = +(freeAt / 30 + 1.5 + 0.5).toFixed(1); out.endAt = endAt; out.freeAt = freeAt;
  if (c === RS.tommy) { c.tripping = 0; c.balling = false; c.ball = null; c.attacks = false; }
  return out;
};

export default async function () {
  const C = checker('attacklock'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const list = await p.evaluate(() => RS.director.attackList().map(([id, a]) => [id, a.key]));
    C.ok(list.length >= 14, `only ${list.length} attacks listed`);
    for (const [id, key] of list) {
      const r = await p.evaluate(`(${run1})(${JSON.stringify(id)}, ${JSON.stringify(key)})`);
      console.log('  ' + JSON.stringify(r));
      if (r.skip) { C.ok(false, `${id}/${key}: ${r.skip}`); continue; }
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); }
      const far = key === 'rod' ? 3.9 : key === 'bbq' ? 3.6 : key === 'trip' ? 4 : 3.0;
      C.ok(r.d0 <= far && r.d0 >= 0.6, `${id}/${key}: ${r.d0}m from you on the attack's first frame (want 0.6 to ${far}: stood in front of you)`);
      C.ok(r.free, `${id}/${key}: appeared on a spot that isn't clear (inside the furniture or off the map)`);
      if (key !== 'trip') C.ok(r.faceErr < 0.35, `${id}/${key}: not facing you when they appear (${r.faceErr} rad off)`);
      C.ok(r.locked0, `${id}/${key}: you weren't held still when the attack started`);
      C.ok(r.moved < 0.05, `${id}/${key}: you moved ${r.moved}m with the stick held forward during the attack`);
      C.ok(r.view < 12, `${id}/${key}: the view is ${r.view} degrees off the attacker 1.5s in`);
      C.ok(r.viewBack == null || r.viewBack < 15, `${id}/${key}: a look away wasn't eased back (${r.viewBack} degrees off)`);
      C.ok(r.endAt > 0, `${id}/${key}: the attack never ended`);
      C.ok(r.freeAt > 0 && r.freeAt <= r.endAt + 1, `${id}/${key}: still held ${r.freeAt - r.endAt} frames after the attack ended`);
      C.ok(r.immAtEnd === false, `${id}/${key}: the attacker still couldn't be hit on the frame their attack ended`);
      C.ok(r.slapAtEnd == null || r.slapAtEnd !== 'whiff', `${id}/${key}: a slap on the frame the attack ended was a whiff`);
    }
    // a shot of an attack's start (the card up, the attacker in front of you)
    if (SHOTS) { await p.evaluate(() => { const D = RS.director, c = RS.cast.find(x => x.id === 'connor'); RS.sim(3, 1 / 30); D.launch({ c, attack: { key: 'jig' } }); for (let i = 0; i < 20; i++) RS.sim(1 / 30, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); });
      await p.screenshot({ path: `${SHOTS}/solo-start.png` }); }
    // never stuck
    const stuck = await p.evaluate(() => { const D = RS.director, P = RS.player, sim = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); }, out = {};
      const fresh = () => { for (const o of RS.cast) if (o.state === 'act') { o.cancelAction && o.cancelAction(); o.state = 'idle'; o.approach = 0; o.announceT = 0; o.signT = 0; o.announceNow = false; } D.pending = null; P.clearEffects(); RS.attackFx.endCutscene && RS.attackFx.endCutscene(); for (let i = 0; i < 400 && (P.knock || P.throwAnim); i++) sim(1); sim(40); };
      const go = (id, key) => { const c = RS.cast.find(x => x.id === id); D.launch({ c, attack: { key } }); sim(3); return c; };
      // the attacker knocked down
      fresh(); let c = go('chloe', 'diet'); out.koBefore = P.locked; c.knockOut('bounced'); sim(2); out.ko = P.locked; sim(150);
      // the attacker gone
      fresh(); c = go('ethan', 'pepsi'); c.disposed = true; sim(2); out.gone = P.locked; c.disposed = false; sim(150);
      // the game over
      fresh(); c = go('aidan', 'beer'); RS.G.over = true; sim(2); out.over = P.locked; RS.G.over = false; sim(150);
      // a restart (the effects cleared)
      fresh(); c = go('alfie', 'nutmeg'); P.clearEffects(); out.restart = P.locked; sim(150);
      // two at once: held till both are over
      fresh(); const a1 = go('chloe', 'diet'), a2 = go('ethan', 'pepsi'); out.two = P.atkLocks.length; let both = 0, after = -1;
      for (let i = 0; i < 30 * 25; i++) { sim(1); const on = a1.busyAttacking || a2.busyAttacking || !!D.pending; if (on && !P.locked) both++; if (!on) { sim(1); after = P.locked ? 1 : 0; break; } }
      out.twoGap = both; out.twoAfter = after;
      // you knocked down by something else mid-attack: still held, let go after
      fresh(); c = go('harry', 'dating'); P.knockDown({ x: 1, z: 0 }, 1); sim(5); out.knocked = P.locked; for (let i = 0; i < 30 * 20 && (c.busyAttacking || D.pending); i++) sim(1); sim(2); out.knockedAfter = P.locked;
      // the hard stop
      fresh(); P.lockOn('test', () => ({ x: 0, y: 1, z: 0 }), 1); out.hard0 = P.locked; sim(35); out.hard = P.locked;
      return out; });
    console.log('  stuck ' + JSON.stringify(stuck));
    C.ok(stuck.koBefore && !stuck.ko, `the attacker knocked down: you're still held ${JSON.stringify(stuck)}`);
    C.ok(!stuck.gone, 'the attacker gone: you\'re still held');
    C.ok(!stuck.over, 'the game over: you\'re still held');
    C.ok(!stuck.restart, 'a restart: you\'re still held');
    C.ok(stuck.two === 2 && stuck.twoGap === 0 && stuck.twoAfter === 0, `two attacks at once: ${JSON.stringify(stuck)}`);
    C.ok(stuck.knocked && !stuck.knockedAfter, `knocked down mid-attack: ${JSON.stringify(stuck)}`);
    C.ok(stuck.hard0 && !stuck.hard, 'the hard stop didn\'t let you go');
    // the maps: wherever you stand, they appear somewhere clear
    for (const place of ['shop', 'garden']) {
      await startGame(p, { place, mode: 'roam' });
      const m = await p.evaluate(() => { const D = RS.director, P = RS.player, nav = RS.room.nav, out = { n: 0, bad: [], far: 0 }; RS.renderer.setAnimationLoop(null); D.nextAttackT = 1e9;
        const c = RS.cast.find(x => !x.benched && !x.disposed && x.id !== 'noah' && x.id !== 'tommy'); if (!c || !nav) return { err: 'no squad or nav' };
        for (let t = 0; t < 40; t++) { let k = -1; for (let g = 0; g < 200 && !(k >= 0 && nav.free[k]); g++) k = Math.floor(Math.random() * nav.free.length);
          const q = nav.center(k); P.rig.position.x += q.x - P.head.x; P.rig.position.z += q.y - P.head.z; P.flatYaw = Math.random() * 6.28; RS.sim(1 / 30, 1 / 30);
          c.state = 'idle'; c.blinked = false; c.blinkOk = false; c.blinkHead = null; c.attack = 'diet';
          const ok = c.blinkTo(P.head, P.fwd, 0.9), pos = c.pos, kk = nav.idx(pos.x, pos.z); out.n++;
          if (!ok || kk < 0 || !nav.free[kk]) out.bad.push([+q.x.toFixed(1), +q.y.toFixed(1)]); out.far = Math.max(out.far, Math.hypot(pos.x - P.head.x, pos.z - P.head.z)); }
        c.attack = null; return out; });
      console.log(`  ${place} ${JSON.stringify(m)}`);
      C.ok(!m.err && m.bad.length === 0, `${place}: an attacker appeared somewhere that isn't clear: ${JSON.stringify(m)}`);
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
