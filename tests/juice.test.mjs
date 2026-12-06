// JUICE WITH THE SOUND OFF (js/juice.js): on an upright phone, every kind of moment shows itself without a sound: bites
// charge white -> gold -> fire (a pop, a burst and a kick at the top), growing a size (slow-mo, a golden blink, the meter
// bursting, the name slamming in), your throw connecting (hit-stop, a splash, a pop), being hit by a player's food or
// punched (a blink, a jolt), a squad attack landing (stars, a blink, a jolt) and getting up from a knock-down (a bounce),
// a power-up (the reel, tap to stop, landing with a pop) and it wearing off (a blink, words), the last 30 seconds (the
// clock pulsing red, a red blink each of the last five). Bites take real bites out of the food: each stage made once
// per shape (a second burger bitten the same way makes no geometry, no shaders), the last bite drops a leftover, a
// snapshot from the host carries bites left. Crumbs lie on the floor a while; hot food steams, cold drinks bead.
// In a headset: never a screen shake (a rumble instead), no hit-stop.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('juice'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'bulkoff' });
    await p.click('#play-flat').catch(() => {});
    const r = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null); const P = RS.player, G = RS.G, J = RS.juice, out = {}, V = RS.THREE.Vector3;
      const sim = (s) => RS.sim(s, 1 / 30), since = (n) => J.log.slice(n).map(e => e.k + ':' + e.why), mark = () => J.log.length;
      const food = (t) => { const it = RS.items.spawn(t || 'burger', P.head.clone().addScaledVector(P.fwd, 0.5)); it.spawnScale = 1; return it; };
      sim(1); RS.director.timeLeft = 55; RS.renderer.render(RS.scene, P.camera); const p00 = RS.renderer.info.programs.length;
      // picking something up: a sparkle
      let m0 = mark(); P.flatGrab(food('burger')); out.pickup = since(m0); P.flatDrop();
      // bites charging: 9 quick bites
      let m = mark(); for (let i = 0; i < 9; i++) { RS.bite(food('doughnut')); sim(0.2); } out.charge = since(m);
      // growing a size
      m = mark(); const s0 = G.stage; RS.addBulk(Math.max(1, (RS.G.bulk || 0) + 60)); out.grew = G.stage > s0; out.stageNow = since(m); sim(0.5); out.stage = since(m);
      // your throw connecting with one of the squad
      m = mark(); const c = RS.cast.find(c => c.rag && c.rag.list && c.rag.list.length && c.partAt);
      if (c) { const h = c.headPos(new V()); h.y -= 0.3; const d = h.clone().sub(P.head).normalize(); const it = RS.items.spawn('burger', h.clone().addScaledVector(d, -0.2), d.multiplyScalar(8)); it.thrownByPlayer = true; it.spawnScale = 1; for (let i = 0; i < 10 && !since(m).length; i++) sim(1 / 30); }
      out.throwHit = since(m);
      // hit by someone's food, punched
      m = mark(); RS.mp.on_hitby({ veg: 0, v: [1, 0], type: 'burger' }); out.hitby = since(m); out.hitFlash = +J.flashA.toFixed(2); sim(1);
      m = mark(); RS.mp.on_punch({ v: [1, 0], s: 2 }); out.punched = since(m); sim(1.5);
      // a squad attack landing, and up again after a knock-down
      const who = RS.cast.find(c => c.id === 'ian') || RS.cast[1] || RS.cast[0];
      m = mark(); RS.director.stun(who, 'diet'); out.attack = since(m); sim(7);
      m = mark(); RS.director.stun(RS.cast[0], 'trip'); sim(6); out.knock = since(m);
      // a power-up: the reel spins, lands on its own; a second one stopped with a tap; then it wears off
      const pu = RS.powerups; m = mark();
      let o = pu.place('double', P.head.clone().addScaledVector(P.fwd, 5), 'ta'); pu.take(o); out.reelShown = !document.getElementById('pu-reel').hidden; out.activeEarly = !!pu.active.double;
      sim(1.8); out.landed = !!pu.active.double; out.power = since(m);
      o = pu.place('speed', P.head.clone().addScaledVector(P.fwd, 5), 'tb'); pu.take(o); sim(0.1); document.getElementById('pu-reel').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); sim(0.5); out.tapStopped = !!pu.active.speed;
      m = mark(); pu.active.double = 0.01; pu.active.speed = 0.01; sim(0.3); out.powerEnd = since(m);
      // the last 30 seconds: the clock pulses, the last five blink
      RS.director.timeLeft = 29; sim(0.3); const hx = RS.hudExtras(); const ec = document.getElementById('eo-clock'); out.clock = { mid: !!(ec && ec.classList.contains('mid')), col: hx && hx.box && hx.box.col };      // (the eat-off's own clock, eatoffhud.js: amber in the last 30, red in the last 10; the headset's wrist box too)
      m = mark(); RS.director.timeLeft = 4.95; sim(1.2); out.lastFive = since(m); RS.director.timeLeft = 50;
      // bites out of the food: stages made once, swapped in play; a leftover after the last
      const draw = () => { RS.renderer.render(RS.scene, P.camera); };
      const b1 = food('burger'), base = b1.shapes.map(s => s[1]); RS.bite(b1); sim(0.1); draw(); out.bitten = b1.shapes.every(([mm, g], i) => mm.geometry !== base[i]);
      RS.bite(b1); sim(0.1); draw();
      const near = () => RS.items.items.filter(x => x.type === 'wrapper' && !x.dead).length; const w0 = near(); RS.bite(b1); sim(0.6); draw(); out.leftover = near() > w0;
      // (a second burger, bitten the same way at the same distance: its stages are the first one's, nothing new made)
      const b2 = food('burger'), g0 = RS.renderer.info.memory.geometries, p0 = RS.renderer.info.programs.length, built0 = RS.biteStats.built;
      for (let i = 0; i < 2; i++) { RS.bite(b2); sim(0.1); draw(); }
      out.newGeos = RS.renderer.info.memory.geometries - g0; out.newProgs = RS.renderer.info.programs.length - p0; out.newStages = RS.biteStats.built - built0;
      // multiplayer: a host's snapshot carries bites left (only ever fewer)
      const b3 = food('pizza'); b3.nid = 99001; RS.mp.byNid.set(99001, b3); const ti = 1;      // (FOODS order: burger, pizza...)
      const wasHost = Object.getOwnPropertyDescriptor(RS.mp, 'host'); try { Object.defineProperty(RS.mp, 'host', { value: false, configurable: true }); RS.mp.on_snap({ c: [], i: [[99001, ti, 0, b3.pos.x, b3.pos.y, b3.pos.z, 0, 0, 0, 1, 1, 0, 0, 1]] }); } catch (e) { out.snapErr = e.message; } finally { if (wasHost) Object.defineProperty(RS.mp, 'host', wasHost); else delete RS.mp.host; }
      out.snapBites = b3.bitesLeft; out.snapShape = b3.shapes[0][0].geometry !== b3.shapes[0][1];
      // crumbs on the floor, steam, condensation
      out.glow = window.__quality.glow(); out.sauce = RS.sauce.count; out.splatMeshes = []; RS.scene.traverse(o => { if (/splat|stain/i.test(o.name || '')) out.splatMeshes.push(o.name); }); out.hasSplatApi = !!(RS.sauce.splats || RS.sauce.splat);
      sim(2); out.crumbsResting = Array.from(RS.crumbs.rest).filter((x, i) => x && RS.crumbs.life[i] > 0).length;
      const hot = food('pizza'); hot.age = 0; const can = food('can'); can.pos.copy(P.head).addScaledVector(P.fwd, 0.6); RS.foodDetail.pickT = 0; sim(0.6);
      out.steam = RS.foodDetail.steam.count; out.drops = RS.foodDetail.drops.count;
      out.programsAtEnd = RS.renderer.info.programs.length - p00;
      return out; });
    await p.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/juice-phone.png' }).catch(() => {});
    console.log('  ' + JSON.stringify(r).slice(0, 1500));
    const has = (list, re) => (list || []).some(x => re.test(x));
    C.ok(has(r.pickup, /pop:pickup/), `picking food up didn't sparkle: ${JSON.stringify(r.pickup)}`);
    C.ok(has(r.charge, /pop:gold/) && has(r.charge, /pop:fire/) && has(r.charge, /shake:fire/), `bites didn't charge gold then fire (pop, burst, kick): ${JSON.stringify(r.charge)}`);
    C.ok(r.grew && has(r.stage, /slow:stageup/) && has(r.stage, /flash:stageup/) && has(r.stage, /pop:meter/) && has(r.stage, /shake:slam/), `growing a size isn't a big moment: ${JSON.stringify(r.stage)}`);
    C.ok(has(r.throwHit, /stop:throwhit/) && has(r.throwHit, /pop:throwhit/), `a throw connecting had no hit-stop or pop: ${JSON.stringify(r.throwHit)}`);
    C.ok(has(r.hitby, /flash:hitby/) && has(r.hitby, /shake:hitby/) && r.hitFlash > 0.2, `being hit by a player's food didn't flash: ${JSON.stringify(r.hitby)} ${r.hitFlash}`);
    C.ok(has(r.punched, /flash:punched/) && has(r.punched, /shake:punched/), `being punched didn't flash: ${JSON.stringify(r.punched)}`);
    C.ok(has(r.attack, /stars:attack/) && has(r.attack, /flash:attack/) && has(r.attack, /shake:attack/), `a squad attack landed without stars, a blink and a jolt: ${JSON.stringify(r.attack)}`);
    C.ok(has(r.knock, /bounce:up/), `no bounce back up after a knock-down: ${JSON.stringify(r.knock)}`);
    C.ok(r.reelShown && !r.activeEarly && r.landed && has(r.power, /pop:powerup/), `the power-up reel didn't spin then land with a pop: ${JSON.stringify({ shown: r.reelShown, early: r.activeEarly, landed: r.landed, log: r.power })}`);
    C.ok(r.tapStopped, 'tapping the reel didn\'t stop it early');
    C.ok(has(r.powerEnd, /flash:powerdown/), `a power-up wearing off didn't show: ${JSON.stringify(r.powerEnd)}`);
    C.ok(r.clock && r.clock.mid && /ffb020/i.test(r.clock.col), `the eat-off's clock doesn't turn amber in the last 30 seconds: ${JSON.stringify(r.clock)}`);
    C.ok(has(r.lastFive, /flash:tick/), `the last five seconds don't blink: ${JSON.stringify(r.lastFive)}`);
    C.ok(r.bitten, 'a bite didn\'t change the food\'s shape');
    C.ok(!r.leftover, 'the last bite of a burger left a wrapper (the owner took them out, 2.31.231)');
    C.ok(r.newGeos === 0 && r.newProgs === 0 && r.newStages === 0, `a second burger's bites made ${r.newGeos} geometries, ${r.newStages} bite shapes and ${r.newProgs} shaders (each stage should be made once)`);
    C.ok(!r.snapErr && r.snapBites === 1 && r.snapShape, `a host snapshot didn't carry bites left: ${JSON.stringify({ e: r.snapErr, left: r.snapBites, shape: r.snapShape })}`);
    C.ok(r.crumbsResting === 0, `crumbs lying on the floor after eating (${r.crumbsResting})`);
    C.ok(r.glow && r.glow.on && r.glow.frames > 0, `no glow round the lights on a HIGH phone: ${JSON.stringify(r.glow)}`);
    C.ok(r.sauce > 0, `saucy bites made no sauce drops: ${r.sauce}`);
    C.ok(!r.hasSplatApi && !r.splatMeshes.length, `floor splats/stains still exist after eating and throwing: ${JSON.stringify(r.splatMeshes)}`);
    C.ok(r.steam > 0 && r.drops > 0, `no steam (${r.steam}) or condensation (${r.drops}) near you`);
    C.ok(r.programsAtEnd === 0, `the juice built ${r.programsAtEnd} shaders mid-game`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.context().close();

    // IN A HEADSET (the IWER Quest): no screen shake (a rumble instead), no hit-stop, a flash still shows
    const q = await newPage(b, { width: 700, height: 500, xr: true });
    await q.goto('http://game.local/index.html?go=1&place=pub&mode=roam0');
    await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await q.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await q.evaluate(() => { const r = document.querySelector('.screen[data-s="intro"].on #intro-ready'); if (r) r.click(); RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
    await q.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 60000 });
    const v = await q.evaluate(() => { const J = RS.juice, n = J.log.length; RS.player.shakeA = 0;
      J.shake(0.8, 'vr'); J.stop(60, 'vr'); J.knock('vrknock'); J.flash(0xff0000, 0.5, 0.3, 'vrflash');
      return { log: J.log.slice(n).map(e => e.k + ':' + e.why), shakeA: RS.player.shakeA || 0, dt: J.scale(0.016), flash: J.flashA, glow0: window.__quality.glow().frames }; });
    // (the glow never runs in the headset: a bite or two there, a second of frames, and not one glow pass)
    await q.evaluate(() => { const P = RS.player; for (let i = 0; i < 2; i++) { const it = RS.items.spawn('burger', P.head.clone().addScaledVector(P.fwd, 0.5)); it.spawnScale = 1; RS.bite(it); } });
    await q.waitForTimeout(1200);
    const g = await q.evaluate(() => ({ ...window.__quality.glow(), presenting: RS.renderer.xr.isPresenting, sauce: RS.sauce.count }));
    C.ok(g.presenting && !g.on && g.frames === v.glow0, `the glow ran in the headset: ${JSON.stringify(g)} (before ${v.glow0})`);
    console.log('  VR: ' + JSON.stringify(v));
    C.ok(!v.log.some(x => /^shake:/.test(x)) && v.shakeA === 0 && v.log.includes('haptic:vr'), `the headset got a screen shake: ${JSON.stringify(v)}`);
    C.ok(Math.abs(v.dt - 0.016) < 1e-9, `hit-stop slowed the headset's world: ${v.dt}`);
    C.ok(v.flash > 0 && v.flash <= 0.22, `the headset's flash isn't there or isn't softened: ${v.flash}`);
    C.ok(!q.errors.length, 'VR page errors: ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
