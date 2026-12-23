// SEARCH & DESTROY WITH EVERYONE FIRING (the demo of 2026-12-23: a group on phones, all on 4G), on an upright phone:
//   - no hit is lost: a second and a half of a guest's hits, held up by their line and all arriving at the host at once,
//     every one of them counts (the host used to take a second's worth and a few over, and drop the rest); someone
//     claiming hits without end still gets no more than their gun can fire
//   - nothing's made ready in the background in the middle of a firefight: no food's shapes (S&D has none: one was a 0.8
//     second freeze on a slowed phone) and no emote's props while the round's live. The props carry on in the shop
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('sndfire'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'pub', mode: 'snd' });
    // a live round, the bots held still
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; s.botsFrozen = true; for (let i = 0; i < 150 && s.phase !== 'buy'; i++) RS.sim(1 / 30);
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
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
