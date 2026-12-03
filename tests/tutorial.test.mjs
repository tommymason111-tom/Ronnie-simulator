// THE COACH (js/tutorial.js), the in-play tutorial that took over from the pages of text before each mode:
//   - every mode's steps: a bot does each one and the coach ticks it off and moves on, to done
//   - on your own the first attack waits for the coach's attack step, then a real attack ticks it
//   - SKIP TUTORIAL ends it at once; it's remembered (rs_tut_<mode>) and doesn't come back; Settings' REPLAY TUTORIALS
//     brings it back
//   - on an upright phone (390x844) the hint is on screen, its SKIP can be pressed, no text on text, and nothing of it
//     is in the middle of the screen (x 30-70%, y 30-70%)
//   - in a headset: a small panel in view (the page's hint hidden), SKIP in the pause menu
// SHOTS=1 saves pictures to shots/tut/ (or SHOTS=<folder>).
import fs from 'fs';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
const CHECK = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8');
const SHOTS = process.env.SHOTS ? (process.env.SHOTS === '1' ? 'shots/tut' : process.env.SHOTS) : '';

// (runs in the page) the bots: one function per mode's step, doing the thing (or, for the room-only modes' state, setting it)
function installBots() {
  const near = (pred) => { const P = RS.player; return RS.items.items.filter(i => !i.dead && !i.heldBy && !i.def.prop && !i.def.veg && !i.def.poop && pred(i)).sort((a, b) => a.pos.distanceTo(P.head) - b.pos.distanceTo(P.head))[0]; };
  const held = () => RS.player.flatHolder.held;
  const move = () => { RS.player.rig.position.x += 0.3; };      // (a walk, not a jump: jumps don't count)
  const grab = () => { const it = held() || near(i => !i.def.drink) || near(() => true); if (it && !held()) RS.player.flatGrab(it); };
  const eat = () => { const it = held(); if (it && (it.def.veg || it.def.poop || it.def.prop)) { RS.player.flatThrow(2); grab(); } else if (it) RS.bite(it); else grab(); };
  const thr = () => { if (!held()) grab(); else RS.player.flatThrow(6); };
  window.__tutBots = {
    everyone: [move, grab, eat, thr, () => {}],      // (the attack: a real one comes)
    roam: [move, grab, eat, thr],
    chonkoff: [move, grab, eat],
    boss: [grab, () => { RS.director.boss.stats.hits++; }, () => { RS.director.boss.stats.ate++; }],
    snd: [() => window.__track('sdBuys'), () => window.__track('sdShots'), () => window.__track(RS.director.snd.myTeam() === RS.director.snd.att ? 'sdPlants' : 'sdDefuses')],
    runpub: [() => { const c = RS.director.runpub.punters.find(q => !q.disposed && q.rp && q.rp.phase === 'waiting'); if (!c) return; const h = c.headPos(new RS.THREE.Vector3()); RS.player.rig.position.x += h.x - RS.player.head.x + 1.2; RS.player.rig.position.z += h.z - RS.player.head.z; },
      () => { if (!held()) { const it = near(i => i.def.drink); if (it) RS.player.flatGrab(it); } }, () => { RS.director.runpub.served++; }],
  };
  // the modes played in a room (or in another place): their state, a stand-in for the mode's object, driven the same way
  window.__tutFake = (mode) => {
    const me = { id: 'me', role: 'hider', kind: null, done: new Set(), tasks: ['guinness', 'barrel'] };
    const F = {
      imposter: { o: { me: 'me', meeting: null, mine: () => me }, key: 'imposter', bots: [(o) => me.done.add('guinness'), (o) => { o.meeting = { voted: new Set(), myVote: null }; }, (o) => { o.meeting.myVote = 'x'; }] },
      prophunt: { o: { me: 'me', phase: 'hide', swapsLeft: 2, chkCD: 0, mine: () => me }, key: 'prophunt', bots: [() => { me.kind = 'keg'; }, (o) => { o.swapsLeft = 1; }, (o) => { me.role = 'seeker'; o.phase = 'seek'; }, (o) => { o.chkCD = 99; }] },
      sweep: { o: { items: 0 }, key: 'sweep', bots: [() => { RS.player.head.x += 0.3; }, (o) => { o.items = 1; }, (o) => { o.items = 5; }] },
      bbq: { o: { hits: 0, ian: null, onAte() {} }, key: 'bbqm', bots: [grab, eat, (o) => { o.hits = 1; }] },
      date: { o: { sneaks: 0, films: 0, wins: 0 }, key: 'date', bots: [() => { RS.player.fwd.copy(__coach.c.f0).negate(); }, (o) => { o.sneaks = 1; }, (o) => { o.films = 1; }] },
    }[mode];
    return F;
  };
}
// (in the page) where the hint is, and is it in the way of anything
function where() {
  window.__layoutHud && window.__layoutHud();
  if (RS.player.menuLock) return { on: true, lock: true, mid: false, inside: true, skip: true, text: [] };      // (a menu over the game, S&D's SHOP: the coach waits under it)
  const e = document.getElementById('tut'); if (!e || !e.classList.contains('on') || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return { on: false };
  const r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight, s = document.getElementById('tut-skip').getBoundingClientRect();
  const top = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
  const tt = (window.__textCheck ? window.__textCheck() : []).filter(x => /#tut/.test(x.text + ' ' + (x.by || '') + ' ' + JSON.stringify(x))).map(x => x.kind + ': ' + x.text + ' / ' + (x.by || ''));
  return { on: true, txt: e.textContent, rect: [r.left, r.top, r.right, r.bottom].map(Math.round), mid: r.left < W * 0.7 && r.right > W * 0.3 && r.top < H * 0.7 && r.bottom > H * 0.3,
    inside: r.left >= 0 && r.top >= 0 && r.right <= W && r.bottom <= H, skip: !!(top && top.closest && top.closest('#tut-skip')), text: tt };
}

export default async function () {
  const C = checker('tutorial'), b = await launch();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    // ---- an upright phone, in the pub: every mode the pub has, for real
    const p = await newPage(b, { width: 390, height: 844, mobile: true, tut: true });
    await startGame(p, { place: 'pub', mode: 'everyone' }); await sleep(500);
    await p.addScriptTag({ content: CHECK }); await p.evaluate(installBots);
    await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const map = JSON.parse(document.querySelector('script[type=importmap]').textContent).imports;
      const A = await import(map['./js/awards.js']); window.__track = A.track; RS.sim(0.5); });
    const shot = async (name) => { if (SHOTS) { await p.evaluate(() => { RS.renderer.render(RS.scene, RS.player.camera); }); await p.screenshot({ path: `${SHOTS}/${name}.png` }); } };
    // one mode: the bot does each step, the coach ticks it off, and the hint stays out of the middle
    const play = async (mode, { held: hold = false } = {}) => {
      const r0 = await p.evaluate(() => ({ active: __coach.active, m: __coach.m, n: __coach.steps && __coach.steps.length }));
      C.ok(r0.active, `${mode}: the coach didn't start (${JSON.stringify(r0)})`); if (!r0.active) return;
      for (let k = 0; k < r0.n; k++) {
        if (hold && k === r0.n - 1) {      // (the attack step: up to now, the first attack held off)
          const t = await p.evaluate(() => RS.director.nextAttackT); C.ok(t >= 5, `${mode}: the first attack wasn't held for the coach (${t}s)`); }
        const w = await p.evaluate(where);
        C.ok(w.on, `${mode} step ${k + 1}: no hint on screen`);
        if (w.on) { C.ok(!w.mid, `${mode} step ${k + 1}: the hint is in the middle of the screen ${w.rect}`); C.ok(w.inside, `${mode} step ${k + 1}: the hint is off the screen ${w.rect}`);
          C.ok(w.skip, `${mode} step ${k + 1}: SKIP TUTORIAL is covered`); C.ok(!w.text.length, `${mode} step ${k + 1}: text on text: ${w.text.slice(0, 2)}`); }
        if (k === 1 && ['everyone', 'runpub', 'snd'].includes(mode)) await shot(`${mode}-step${k + 1}`);
        const ok = await p.evaluate(async ([mode, k]) => { const s0 = Math.min(__coach.ok.size, k);
          for (let i = 0; i < 900 && __coach.ok.size <= k && __coach.active; i++) { if (i % 10 === 0) try { __tutBots[mode][k](); } catch (e) {} RS.sim(1 / 10); }
          return __coach.ok.size > s0 || !__coach.active; }, [mode, k]);
        C.ok(ok, `${mode}: step ${k + 1} never ticked off (${await p.evaluate(() => document.getElementById('tut').textContent)})`);
        if (!ok) return;
        if (k === 0) C.ok(await p.evaluate(() => /\uE04A/.test(document.getElementById('tut').textContent)), `${mode}: no tick after a step`);
      }
      const end = await p.evaluate((m) => { RS.sim(1.5); return { done: __coach.done, saved: localStorage.getItem('rs_tut_' + m), on: document.getElementById('tut').classList.contains('on') }; }, r0.m);
      C.ok(end.done && end.saved === '1' && !end.on, `${mode}: not finished at the end ${JSON.stringify(end)}`);
      console.log(`  ${mode}: ${r0.n} steps done`);
    };
    await play('everyone', { held: true });
    // a room's modes and the other places': the coach on a stand-in for the mode's object
    for (const m of ['imposter', 'prophunt', 'sweep', 'bbq', 'date']) {
      const r = await p.evaluate(async (m) => { if (RS.director.mode !== 'roam') { RS.newGame('roam'); RS.sim(0.5); } const F = __tutFake(m), d = RS.director, m0 = d.mode; d[F.key] = F.o; d.mode = m; const out = []; let left = 400;
        __coach.update(0.1); const n = __coach.steps ? __coach.steps.length : 0;
        for (const bot of F.bots) { const s0 = __coach.ok.size; for (let i = 0; i < 40 && __coach.ok.size === s0 && --left > 0; i++) { bot(F.o); __coach.update(0.1); }      // (no game frames: the stand-in has none of the mode's insides)
 out.push(__coach.ok.size); for (let i = 0; i < 12; i++) __coach.update(0.1); }
        const h = RS.player.flatHolder.held, res = { n, out, done: __coach.done, saved: localStorage.getItem('rs_tut_' + __coach.m), held: h && h.type, canEat: RS.player.canEat }; d[F.key] = null; d.mode = m0; return res; }, m);
      C.ok(r.done && r.saved === '1', `${m}: the coach didn't get to the end ${JSON.stringify(r)}`);
      if (r.done) console.log(`  ${m}: ${r.n} steps done (stand-in)`);
    }
    for (const m of ['roam', 'chonkoff', 'runpub', 'boss', 'snd']) {
      await p.evaluate((m) => { RS.newGame(m); RS.sim(1); if (m === 'runpub') for (let i = 0; i < 300 && !RS.director.runpub.punters.some(c => c.rp && c.rp.phase === 'waiting'); i++) RS.sim(0.2); }, m);
      await play(m);
    }
    // SKIP: gone at once and remembered; REPLAY TUTORIALS brings them back
    const sk = await p.evaluate(() => { localStorage.removeItem('rs_tut_roam'); RS.newGame('roam'); RS.sim(0.5); const on0 = __coach.active && document.getElementById('tut').classList.contains('on');
      document.getElementById('tut-skip').click(); const off = !document.getElementById('tut').classList.contains('on') && !__coach.active;
      RS.newGame('everyone'); RS.sim(0.3); RS.newGame('roam'); RS.sim(0.5); const again = __coach.active;
      document.getElementById('set-tut').click(); RS.sim(0.5); const back = __coach.active && document.getElementById('tut').classList.contains('on');
      return { on0, off, saved: localStorage.getItem('rs_tut_roam'), again, back, left: Object.keys(localStorage).filter(k => k.startsWith('rs_tut_')).length }; });
    C.ok(sk.on0, `roam: no coach to skip ${JSON.stringify(sk)}`); C.ok(sk.off, `SKIP didn't end it at once ${JSON.stringify(sk)}`);
    C.ok(sk.again === false, `a skipped tutorial came back ${JSON.stringify(sk)}`); C.ok(sk.back && sk.left === 0, `REPLAY TUTORIALS didn't bring them back ${JSON.stringify(sk)}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.close();

    // ---- the Quest: a small panel in view, the page's hint hidden, SKIP in the pause menu
    const q = await newPage(b, { width: 700, height: 500, xr: true, tut: true });
    await q.goto('http://game.local/index.html?go=1&place=pub&mode=roam');
    await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await q.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await q.evaluate(() => { RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
    await q.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 180000 });
    await q.waitForFunction(() => __coach.active && RS.player.camera.getObjectByName('coach panel') && RS.player.camera.getObjectByName('coach panel').visible, null, { timeout: 30000, polling: 250 }).catch(() => {});
    const v = await q.evaluate(() => { const pn = RS.player.camera.getObjectByName('coach panel'), e = document.getElementById('tut');
      return { active: __coach.active, panel: !!(pn && pn.visible), z: pn && pn.position.z, y: pn && pn.position.y, dom: e ? getComputedStyle(e).visibility : null, pic: pn ? pn.userData.cv.toDataURL() : null,
        txt: pn && pn.userData.txt, pause: getComputedStyle(document.getElementById('pause-tut')).display }; });
    C.ok(v.active && v.panel, `VR: no coach panel in view ${JSON.stringify({ ...v, pic: !!v.pic })}`);
    C.ok(v.z < -0.4 && v.z > -1.5 && Math.abs(v.y) < 0.4, `VR: the panel isn't in front of you (${v.y}, ${v.z})`);
    C.ok(v.dom !== 'visible', `VR: the page's hint is showing too (${v.dom})`);
    C.ok(/Left stick/.test(v.txt || ''), `VR: not the controller's words: ${v.txt}`);
    C.ok(v.pause !== 'none', 'VR: no SKIP TUTORIAL in the pause menu');
    if (SHOTS && v.pic) fs.writeFileSync(`${SHOTS}/vr-panel.png`, Buffer.from(v.pic.split(',')[1], 'base64'));
    const vs = await q.evaluate(() => { document.getElementById('pause-tut').click(); return { active: __coach.active, saved: localStorage.getItem('rs_tut_roam') }; });
    C.ok(!vs.active && vs.saved === '1', `VR: the pause menu's SKIP didn't skip ${JSON.stringify(vs)}`);
    C.ok(!q.errors.length, 'VR page errors: ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
    await q.close();

    // ---- a computer: click / press words
    const c = await newPage(b, { width: 1280, height: 720, tut: true });
    await startGame(c, { place: 'pub', mode: 'roam' });
    const pc = await c.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.5); window.__layoutHud && window.__layoutHud(); const e = document.getElementById('tut'), r = e.getBoundingClientRect(); return { txt: e.textContent, bottom: r.bottom, h: innerHeight }; });
    C.ok(/W A S D/.test(pc.txt), `PC: not the keyboard's words: ${pc.txt}`); C.ok(pc.bottom <= pc.h && pc.bottom > pc.h * 0.7, `PC: the hint isn't at the bottom edge (${pc.bottom} of ${pc.h})`);
    await c.close();
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e.message).slice(0, 400)); }
  await b.close();
  return C.fails;
}
