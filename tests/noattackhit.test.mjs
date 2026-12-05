// SOMEONE ATTACKING YOU CAN'T BE HIT (the owner, 2.31.219: "If someone's attacking you you shouldn't be able to hit them").
// From the walk-up and the card, through the move and a moment after (the get-away), the attacker can't be slapped
// (a tap on a phone), hit with thrown food, grabbed, or knocked down: it goes past with a WHIFF. Once they're done
// they can be hit again. In a room the host's snapshot carries it (bit 2 of a person's flags) and a joining player's
// game neither knocks them nor tells the host about the hit. Upright phone first.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('noattackhit'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const step = (s) => p.evaluate((s) => { RS.renderer.setAnimationLoop(null); RS.sim(s, 1 / 30); }, s);
    // a squad member starts their attack (as the dev panel does)
    const who = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const d = RS.director;
      const pick = d.attackList().find(([id, a]) => id !== 'tommy' && d.cast.some(c => c.id === id && !c.disposed && !c.benched) && !['rod', 'oasis', 'bbq'].includes(a.key));
      if (!pick) return null; const c = d.cast.find(x => x.id === pick[0]); const ok = d.launch({ c, attack: pick[1] }); return ok ? c.id : null; });
    C.ok(who, 'no attack could be started');
    if (!who) return C.fails;
    await step(0.5);
    const S = (id) => p.evaluate((id) => { const c = RS.cast.find(x => x.id === id); return { st: c.state, rag: c.rag.mode, hits: c.hits, imm: c.attackImmune }; }, id);
    let s = await S(who); C.ok(s.imm && s.st === 'act', `the attacker isn't marked as attacking: ${JSON.stringify(s)}`);
    // 1) a tap on them (the phone's slap): projected onto the screen and tapped for real
    const at = await p.evaluate((id) => { const c = RS.cast.find(x => x.id === id), P = RS.player;
      const ch = c.rag.parts.chest.body.position; P.head.set(ch.x + 0.9, P.head.y, ch.z); P.flatYaw = Math.atan2(-(ch.x - P.head.x), -(ch.z - P.head.z)); RS.sim(1 / 30, 1 / 30);
      const v = new RS.THREE.Vector3(ch.x, ch.y, ch.z).project(P.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, n: RS.words.list ? RS.words.list.length : 0 }; }, who);
    await p.touchscreen.tap(at.x, at.y); await step(0.1);
    // 2) a slap and a hard punch straight on them
    const direct = await p.evaluate((id) => { const c = RS.cast.find(x => x.id === id), V = RS.THREE.Vector3, part = c.rag.parts.head, pt = part.body.position;
      c.slapCool = 0; const sl = c.slap(part, new V(pt.x, pt.y, pt.z), new V(9, 0, 0)); const hb = c.hitBy(part, new V(pt.x, pt.y, pt.z), new V(60, 10, 0)); return { sl, hb }; }, who);
    C.ok(direct.sl === 'whiff' && direct.hb === 'whiff', `a slap/punch on the attacker landed: ${JSON.stringify(direct)}`);
    // 3) food thrown hard at them: it sails past
    await p.evaluate((id) => { const c = RS.cast.find(x => x.id === id), it = RS.items.items.find(i => !i.heldBy && !i.dead); const ch = c.rag.parts.chest.body.position;
      it.pos.set(ch.x - 0.6, ch.y, ch.z); it.prev.copy(it.pos); it.vel.set(14, 0, 0); it.resting = false; it.thrownByPlayer = true; }, who);
    await step(0.3);
    s = await S(who); C.ok(s.st === 'act' && s.rag !== 'ragdoll' && s.hits === 0, `the attacker got knocked about mid-attack: ${JSON.stringify(s)}`);
    // 4) in a room: the host's snapshot says they're attacking, and a joining player's game keeps its hands off them
    const net = await p.evaluate((id) => { const mp = RS.mp, c = RS.cast.find(x => x.id === id), sent = [], send0 = mp.net.send;
      const a = [c.id, (c.rag.mode === 'ragdoll' ? 1 : 0) | (c.attackImmune ? 2 : 0)]; for (const q of c.rag.list) { const o = q.body; a.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w); }
      Object.defineProperty(mp, 'on', { value: true, configurable: true }); Object.defineProperty(mp, 'host', { value: false, configurable: true }); mp.net.send = (m) => sent.push(m.t);
      const V = RS.THREE.Vector3, part = c.rag.parts.chest, out = {};
      try { mp.on_snap({ c: [a], i: [] }); out.flag = a[1]; out.netAtk = c.netAtk; out.netRag = c.netRag;
        c.slapCool = 0; out.sl = c.slap(part, new V(), new V(9, 0, 0)); out.hb = c.hitBy(part, new V(), new V(60, 0, 0)); out.sentAtk = sent.slice();
        c.netAtk = false; c.slapCool = 0; c.slap(part, new V(), new V(9, 0, 0)); out.sentAfter = sent.slice();
      } finally { delete mp.on; delete mp.host; mp.net.send = send0; c.netDriven = false; c.netTarget = null; c.netAtk = false; }
      return out; }, who);
    C.ok(net.flag & 2 && net.netAtk === true && net.netRag === 0, `the snapshot doesn't carry the attack: ${JSON.stringify(net)}`);
    C.ok(net.sl === 'whiff' && net.hb === 'whiff' && !net.sentAtk.includes('hitc'), `a joining player's hit on the attacker went through: ${JSON.stringify(net)}`);
    C.ok(net.sentAfter.includes('hitc'), `a joining player's hit on someone not attacking wasn't sent: ${JSON.stringify(net)}`);
    // 5) Tommy on his trip is the same
    const tm = await p.evaluate(() => { const T = RS.tommy; T.attacks = true; T.startTrip(); RS.sim(0.2, 1 / 30); const V = RS.THREE.Vector3, part = T.rag.parts.chest; T.slapCool = 0;
      const r = { imm: T.attackImmune, sl: T.slap(part, new V(), new V(9, 0, 0)), st: T.state }; T.tripping = 0; T.balling = false; T.ball = null; T.attacks = false; return r; });
    C.ok(tm.imm && tm.sl === 'whiff' && tm.st !== 'ko', `Tommy got hit mid-trip: ${JSON.stringify(tm)}`);
    // 6) the attack's over (and the get-away): they can be hit again
    await p.evaluate((id) => { const c = RS.cast.find(x => x.id === id); c.cancelAction && c.cancelAction(); c.state = 'idle'; c.stateT = 0; }, who);
    await step(2);
    const after = await p.evaluate((id) => { const c = RS.cast.find(x => x.id === id), V = RS.THREE.Vector3, part = c.rag.parts.head, pt = part.body.position; c.slapCool = 0;
      return { imm: c.attackImmune, sl: c.slap(part, new V(pt.x, pt.y, pt.z), new V(9, 0, 0)) }; }, who);
    C.ok(!after.imm && after.sl === 'ko', `after the attack they still can't be hit: ${JSON.stringify(after)}`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
