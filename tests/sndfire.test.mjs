// SEARCH & DESTROY WITH EVERYONE FIRING (the demo of 2026-12-23: a group on phones, all on 4G), on an upright phone:
//   - no hit is lost: a second and a half of a guest's hits, held up by their line and all arriving at the host at once,
//     every one of them counts (the host used to take a second's worth and a few over, and drop the rest); someone
//     claiming hits without end still gets no more than their gun can fire
//   - nothing's made ready in the background in the middle of a firefight: no food's shapes (S&D has none: one was a 0.8
//     second freeze on a slowed phone) and no emote's props while the round's live. The props carry on in the shop
//   - the dead cost nothing: once they've settled they're out of the physics and drawn as they lie (five of them were about
//     a third of a slowed phone's frame), a hit stirs them, and the next round has them up on their feet at their team's start
import { launch, newPage, startGame, checker, everybodyDrawn } from './lib/game.mjs';

export default async function () {
  const C = checker('sndfire'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'pub', mode: 'snd' });
    // a live round, the bots held still
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; s.botsFrozen = true; for (let i = 0; i < 150 && s.phase !== 'buy'; i++) RS.sim(1 / 30); });
    const nd = await everybodyDrawn(p); C.ok(!nd, `${nd} bots never drawn`);
    await p.evaluate(() => { const s = RS.director.snd;
      s.closePicker(); s.H.ends = s.clock; for (let i = 0; i < 30; i++) RS.sim(1 / 30); });
    // ---- a guest's hits (stood in for by an enemy bot: the same way in, hostHit), counted as they're let through to do me damage
    const hits = await p.evaluate(async () => { const { GUN } = await import('./js/sndkit.js'), s = RS.director.snd, me = s.mine(), e = [...s.F.values()].find(f => f.bot && f.team !== me.team), out = { phase: s.phase }, step = 1 / 30;
      s.canSee = () => true; s.hd = () => 5;      // (wherever they're stood: this is about how many count)
      let n = 0; s.hostDamage = () => { n++; };
      const claim = (g) => { const was = n, q = s.posOf(s.me); s.hostHit(e.id, { v: s.me, d: 1, z: 0, g, p: [q.x, 1.2, q.z] }); return n - was; };
      for (const g of ['monstor', 'cheese', 'beans']) { const r = GUN[g].rate; s.load(e.id).P = g;
        // firing steadily for two seconds, a second and a half of it held up, then on as before
        s.H.hits = {}; let sent = 0, took = 0, held = 0, acc = 0;
        for (let t = 0; t < 5; t += step) { acc += step; while (acc >= r) { acc -= r; sent++; if (t > 2 && t < 3.5) held++; else { while (held) { held--; took += claim(g); } took += claim(g); } } s.clock += step; }
        // someone claiming ten times what the gun fires, for twenty seconds: once what was saved up is gone, no more than the gun's own rate and a few over
        s.H.hits = {}; let cheat = 0, w0 = 0, c0 = 0; for (let t = 0; t < 20; t += step) { if (t < 10) { w0 = performance.now(); c0 = s.clock; } for (let k = 0; k < Math.ceil(10 * step / r); k++) { const d = claim(g); if (t >= 10) cheat += d; } s.clock += step; }
        out[g] = { rate: r, sent, took, cheatPerS: +(cheat / Math.max(s.clock - c0, (performance.now() - w0) / 1000)).toFixed(1), most: Math.ceil(1 / r) + 4 }; }
      delete s.canSee; delete s.hd; delete s.hostDamage; s.H.hits = {}; return out; });
    console.log('  sndfire hits:', JSON.stringify(hits));
    C.ok(hits.phase === 'live', `the round wasn't live: ${JSON.stringify(hits)}`);
    for (const g of ['monstor', 'cheese', 'beans']) { const h = hits[g];
      C.ok(h.sent > 4 && h.took === h.sent, `${g}: ${h.sent} hits sent, a second and a half of them held up and arriving together: only ${h.took} counted (snd.js hostHit)`);
      C.ok(h.cheatPerS <= h.most + 0.5, `${g}: someone claiming hits without end got ${h.cheatPerS} a second (at most ${h.most}: snd.js hostHit)`); }
    // ---- the background work: held while the round's live
    const warm = await p.evaluate(async () => { const F = await import('./js/foods.js'), s = RS.director.snd, E = RS.emoteStats, out = {}, sim = (n) => { const a = E.warmMs; for (let i = 0; i < n; i++) RS.sim(1 / 30); return +(E.warmMs - a).toFixed(1); };
      const made = () => Object.keys(F.foodStats).length + F.biteStats.slices.length, a = made(); let more = true; for (let i = 0; i < 40; i++) more = F.warmFood(); out.food = made() - a; out.more = more; out.live = sim(30); out.slices = made() - a;
      s.phase = 'buy'; s.endsAt = s.clock + 60; s.H.ends = s.clock + 60; s.warmHold = 0; out.ready = E.ready; out.shop = sim(5); s.phase = 'live'; s.endsAt = s.clock + 90; s.H.ends = s.clock + 90; return out; });
    console.log('  sndfire warm-ups:', JSON.stringify(warm));
    C.ok(warm.food === 0 && warm.slices === 0 && warm.more, `foods' shapes were made in the background in Search & Destroy: ${JSON.stringify(warm)} (foods.js foodRest)`);
    C.ok(warm.live === 0, `emotes' props were made in the background in a live round: ${JSON.stringify(warm)} (snd.js warmHeld)`);
    C.ok(warm.shop > 0 || warm.ready, `the emotes' props didn't carry on in the shop: ${JSON.stringify(warm)}`);
    // ---- the dead: four bots down
    const dead = await p.evaluate(async () => { const s = RS.director.snd, W = RS.physics.world, sim = (t) => { for (let i = 0; i < t * 30; i++) RS.sim(1 / 30); }, DYN = 1, out = {}; s.noCheck = true;
      const ids = [...s.F.values()].filter(f => f.bot).slice(0, 4).map(f => f.id), rags = ids.map(id => s.avatar(id).c.rag), spots = (r) => r.list.map(q => q.body.position.toArray ? q.body.position.toArray() : [q.body.position.x, q.body.position.y, q.body.position.z]), far = (a, b) => Math.max(...a.map((v, i) => Math.hypot(v[0] - b[i][0], v[1] - b[i][1], v[2] - b[i][2])));
      for (const id of ids) s.hostKill(id, s.me, false, '', null, 0);
      sim(0.5); out.falling = rags.filter(r => r.mode === 'ragdoll' && !r.resting).length; out.t = rags.map(() => null);
      for (let t = 0.5; t < 12; t += 0.1) { sim(0.1); rags.forEach((r, i) => { if (r.resting && out.t[i] === null) out.t[i] = +t.toFixed(1); }); }
      out.resting = rags.map(r => !!r.resting); out.dyn = W.bodies.filter(q => q.type === DYN).length; out.joints = rags.reduce((n, r) => n + r.joints.filter(j => W.constraints.includes(j.c)).length, 0);
      const at = rags.map(spots), low = rags.map(r => Math.min(...r.list.map(q => q.body.position.y))); sim(2); out.moved = +Math.max(...rags.map((r, i) => far(at[i], spots(r)))).toFixed(4); out.low = low.map(v => +v.toFixed(2));
      // (their skin's as it was, and not worked out again)
      const N = () => rags.reduce((n, r) => n + ((r.rig && r.rig.skin && r.rig.skin.simN) || 0), 0), n0 = N(); sim(1); out.skins = N() - n0; out.rigs = rags.filter(r => r.rig && r.rig.skin).length;
      // a hit stirs one
      { const r = rags[0], c = r.parts.chest; const p0 = spots(r); r.hit(c, c.body.position, new RS.THREE.Vector3(60, 60, 0)); out.stirred = !r.resting; sim(0.2); out.hit = +far(p0, spots(r)).toFixed(3); sim(9); out.again = !!r.resting; }
      // knocked down again as it lay (a kill told twice: snd.js onKill doesn't ask if they're already down), it goes limp again and settles, in the room
      { const r = rags[1], p0 = spots(r), types = () => r.list.filter(q => q.body.type === DYN).length, was = r.resting; s.fall(ids[1], null, 0); const o = out.twice = { was, limp: types() === r.list.length, joints: r.joints.every(j => W.constraints.includes(j.c)) }; sim(9); o.again = !!r.resting; o.far = +far(p0, spots(r)).toFixed(2); }
      // a new game's fresh start (main.js newGame) straight from lying at rest: on its feet, driven by the animation, as made; and the next fall's a real one
      { const r = rags[2], av = s.avatar(ids[2]), f = s.F.get(ids[2]), o = out.fresh = { was: r.resting }; f.alive = true; f.hp = 100; av.fresh(); o.mode = r.mode; o.resting = !!r.resting; o.dyn = r.list.filter(q => q.body.type === DYN).length; o.damp = r.list.every(q => q.body.linearDamping === 0.08 && q.body.angularDamping === 0.45); o.joints = r.joints.filter(j => W.constraints.includes(j.c)).length;
        sim(0.2); o.up = r.mode; s.hostKill(ids[2], s.me, false, '', null, 0); o.limp = r.list.every(q => q.body.type === DYN) && r.joints.every(j => W.constraints.includes(j.c)); sim(9); o.again = !!r.resting; }
      // the next round: up, and where they start
      s.noCheck = false; const rd = s.round; for (const f of s.F.values()) if (f.alive && f.team !== s.myTeam()) s.hostKill(f.id, s.me, false, '', null, 0);
      for (let i = 0; i < 40 && s.round === rd; i++) sim(0.5); sim(1.5); out.round = s.round - rd; out.modes = rags.map(r => r.mode + (r.resting ? ' resting' : '')); out.start = ids.map((id, i) => { const b = s.bots.get(id), q = rags[i].root; return b ? +Math.hypot(b.x - q.x, b.z - q.z).toFixed(2) : -1; }); return out; });
    console.log('  sndfire dead:', JSON.stringify(dead));
    C.ok(dead.falling === 4, `they didn't all fall: ${JSON.stringify(dead)}`);
    C.ok(dead.t.every(t => t !== null && t >= 1 && t <= 9), `a dead body was left as it lay too soon, or not within 9 seconds: ${JSON.stringify(dead)}`);
    C.ok(dead.resting.every(Boolean) && dead.dyn === 0 && dead.joints === 0, `the dead are still in the physics twelve seconds on: ${JSON.stringify(dead)} (ragdoll.js restWhenStill)`);
    C.ok(dead.moved < 0.001 && dead.low.every(y => y > -0.1 && y < 0.6), `a body at rest moved, or isn't on the floor: ${JSON.stringify(dead)}`);
    C.ok(dead.rigs > 0 && dead.skins === 0, `the skin of a body at rest is still worked out every frame: ${JSON.stringify(dead)}`);
    C.ok(dead.stirred && dead.hit > 0.05 && dead.again, `a hit didn't stir a body at rest, or it never settled again: ${JSON.stringify(dead)}`);
    C.ok(dead.twice.was && dead.twice.limp && dead.twice.joints && dead.twice.again && dead.twice.far < 4, `a body at rest knocked down again didn't go limp and settle: ${JSON.stringify(dead.twice)}`);
    C.ok(dead.fresh.was && dead.fresh.mode === 'anim' && !dead.fresh.resting && !dead.fresh.dyn && !dead.fresh.joints && dead.fresh.damp && dead.fresh.up === 'anim' && dead.fresh.limp && dead.fresh.again, `a new game from a body at rest didn't start it fresh: ${JSON.stringify(dead.fresh)}`);
    C.ok(dead.round >= 1 && dead.modes.every(m => m === 'anim') && dead.start.every(d => d >= 0 && d < 0.6), `the next round they weren't up at their start: ${JSON.stringify(dead)}`);
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
