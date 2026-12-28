// SEARCH & DESTROY'S WINNING KILL, SEEN AGAIN (js/sndreplay.js), on the fake clock (RS.sim), a phone held upright first:
//   - duels: the last of each side put somewhere in sight of each other, over and over, on each map, and left to it. Whoever
//     wins, the film plays before the round's end screen: 3 to 4 seconds of it, slowed as the kill lands, the camera never in
//     a wall, the killer and whoever they got both in the picture as it lands with nothing solid in the way, the next round on
//     time, everybody given back (the dead down, the living up), nothing built and no shader made while it plays
//   - seen: what the camera really has in front of it, against every triangle of the level
//   - me: your own kill, on your own (you've no body of your own in the match: the one made for this), a grenade round a
//     corner, a tap skips it (never the finger that was on FIRE), nothing on the screen on top of anything, the middle clear
//   - why: THE BOMB going off and a defuse shown instead; the clock running out, or the last of them leaving: straight to the
//     end screen
//   - room: two real games: both play their own copy of the same kill and nothing's sent for it; somebody who arrived a moment
//     before just gets the end screen; the host leaving in the middle of it, the next round still comes
//   - mem: a round with the film and one without: what's held after is the same
// REP_ONLY=duels,seen,me,why,room,mem SEEN=16 PLACES=pub,shop,garden DUELS=6 SHOT_DIR=
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker, everybodyDrawn } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { labLaunch, labPage, intoRoom, headless } from './lib/mplab.mjs';
import { launch as memLaunch, phonePage, meter } from './lib/memsweep.mjs';
const ONLY = (process.env.REP_ONLY || 'duels,seen,me,why,room,mem').split(','), on = (k) => ONLY.includes(k), PLACES = (process.env.PLACES || 'pub,shop,garden').split(','), DUELS = +(process.env.DUELS || 5);
const TXT = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8');

export const HELP = () => {
  window.T = {
    s: () => RS.director.snd, step: (secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) RS.sim(dt); },
    ready: () => { RS.renderer.setAnimationLoop(null); const s = T.s(); s.startT = 0; for (let i = 0; i < 200 && s.phase !== 'buy'; i++) RS.sim(1 / 30); s.botsIn(99); },
    // straight into the round, the shop shut
    live: () => { const s = T.s(); for (let i = 0; i < 400 && s.phase !== 'buy'; i++) RS.sim(1 / 30); s.botsIn(99); T.step(0.8); s.closePicker(); s.H.ends = s.clock; s.H.held = 0; s.round = Math.max(2, s.round); for (let i = 0; i < 20 && s.phase !== 'live'; i++) RS.sim(1 / 30); return s.phase; },
    // everybody but these out of it, quietly
    only: (...ids) => { const s = T.s(); s.noCheck = true; for (const [id, f] of s.F) if (!ids.includes(id) && f.alive) s.hostKill(id, '', false, 'left'); s.noCheck = false; },
    put: (id, x, z, yaw = 0) => { const s = T.s(); if (id === s.me) { s.pinAt = null; s.respawnAt(x, z, yaw); return; } const b = s.bots.get(id); b.x = x; b.z = z; b.yaw = yaw; b.path = []; b.stay = 0; const av = s.avatar(id); if (av) av.first = true; },
    // two spots on the floor in sight of each other, that far apart
    pair: (lo, hi) => { const s = T.s(), nav = RS.room.nav, Th = RS.THREE, cells = T.cells || (T.cells = [...nav.free.keys()].filter(k => nav.free[k])), a = new Th.Vector3(), b = new Th.Vector3();
      for (let i = 0; i < 4000; i++) { const p = nav.center(cells[Math.floor(Math.random() * cells.length)]), q = nav.center(cells[Math.floor(Math.random() * cells.length)]), d = Math.hypot(p.x - q.x, p.y - q.y); if (d < lo || d > hi) continue; a.set(p.x, s.floor(p.x, p.y) + 1.6, p.y); b.set(q.x, s.floor(q.x, q.y) + 1.2, q.y); if (s.canSee(a, b) && s.glassOn(a, b.clone().sub(a).normalize(), a.distanceTo(b)) < 0) return [[p.x, p.y], [q.x, q.y]]; } return null; },
    // the film, watched frame by frame: how long, how slow, and at the kill what the camera sees
    watch: () => { const s = T.s(), r = s.rep, Th = RS.THREE, o = { cued: !!r.cued, beat: 0, secs: 0, slow: 9, inWall: 0, frames: 0, why: '', splashEarly: 0, near: 9 }; if (!o.cued) return o; const F = r.cued; o.kind = F.kind; o.over = !!F.shot.over;
      const progs = () => RS.renderer.info.programs.length, vis = (sel) => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 0; };
      while (r.cued && o.beat < 3) { RS.sim(1 / 30); o.beat += 1 / 30; } o.p0 = progs(); if (r.on !== F) { o.why = 'never started'; return o; } o.cast = F.cast.size; o.who = [F.e.by, F.e.v, F.cast.has(F.e.by), F.cast.has(F.e.v), F.tk - F.t0]; o.meIn = F.cast.has(s.me); const c = s.viewCam(), see = new Th.Frustum(), M = new Th.Matrix4(), K = new Th.Vector3(), V = new Th.Vector3();
      while (r.on === F && o.secs < 9) { RS.sim(1 / 30); o.secs += 1 / 30; if (r.on !== F) break; const cam = s.viewCam(); o.frames++; o.slow = Math.min(o.slow, r.k); if (cam !== r.cam) o.why = 'not the film\'s camera'; const e = cam.position; if (![e.x, e.y, e.z, cam.fov].every(isFinite)) o.why = 'NaN'; if (s.walls.some(b => b.containsPoint(e)) || e.y < s.floor(e.x, e.z) + 0.1) o.inWall++; if (vis('#sd-splash')) o.splashEarly++;
        const v = F.cast.get(F.e.v), k = F.cast.get(F.e.by); if (window.SHOTS && !o.shot && F.t >= F.tk + 0.1) { RS.renderer.render(RS.scene, cam); o.shot = true; if (window.STOPAT) return o; }
        if (k && k.alive) o.near = Math.min(o.near, Math.hypot(k.p.x - e.x, k.p.y - e.y, k.p.z - e.z));
        if (F.t >= F.tk - 0.05 && !o.at && v) { see.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); V.set(v.p.x, v.p.y - 0.4, v.p.z); const P = V.clone().project(cam); o.at = { v: see.containsPoint(V), vx: +P.x.toFixed(2), vy: +P.y.toFixed(2), vSee: s.canSee(e, V) || s.canSee(e, V.clone().add({ x: 0, y: 0.4, z: 0 })), D: +V.distanceTo(e).toFixed(1), fov: +cam.fov.toFixed(0) }; o.at.tall = +(1.8 / (2 * o.at.D * Math.tan(cam.fov * Math.PI / 360))).toFixed(3); if (k) { K.set(k.p.x, k.p.y - 0.2, k.p.z); const Q = K.clone().project(cam); o.at.k = see.containsPoint(K); o.at.kx = +Q.x.toFixed(2); o.at.ky = +Q.y.toFixed(2); o.at.kSee = s.canSee(e, K) ? 1 : s.canSee(e, K.clone().add({ x: 0, y: 0.2, z: 0 })) ? 2 : 0; const gm = s.rGuns.get(F.e.by); o.at.gun = !!(gm && gm.visible && gm.parent); } } }
      o.p1 = progs(); o.post = s.phase; RS.sim(1 / 30); o.splash = vis('#sd-splash'); o.left = +(s.endsAt - s.clock).toFixed(2); o.films = [...s.F.keys()].map(id => s.avatar(id)).filter(a => a && a.film).length; o.k = r.k; o.cls = document.body.classList.contains('sd-film');
      T.step(1); o.upDead = [...s.F.values()].filter(f => !f.alive && s.avatar(f.id) && !(s.avatar(f.id).down > 0) && f.id !== s.me).length; o.downAlive = [...s.F.values()].filter(f => f.alive && s.avatar(f.id) && s.avatar(f.id).down > 0).length; return o; },
    next: () => { const s = T.s(), r0 = s.round; let t = 0; while (s.phase === 'post' && t < 12) { RS.sim(1 / 30); t += 1 / 30; } return s.phase; },
    vis: (sel) => { const e = document.querySelector(sel); if (!e) return false; const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0; },
  };
};
const ev = (p, f, a) => p.evaluate(f, a);
const headless2 = async (p) => { await ev(p, () => { delete window.__hl; }); await headless(p); };
async function game(b, { place = 'pub', width = 390, height = 844, mobile = true, char = null } = {}) {
  const p = await newPage(b, { width, height, mobile }); if (char) await p.addInitScript((c) => { try { localStorage.setItem('rs_char', c); sessionStorage.setItem('rs_char', c); } catch (e) {} }, char);
  await startGame(p, { place, mode: 'snd' }); await ev(p, HELP); await ev(p, `window.MY_KILL = ${MY_KILL}; window.GUN0 = null;`); await ev(p, () => T.ready()); await everybodyDrawn(p); await ev(p, async () => { const s = T.s(), r = s.rep, t0 = performance.now(); while (!(r.me && r.me.c.rag.mesh) && performance.now() - t0 < 40000) { s.H.ends = s.clock + 9; s.H.held = 0; RS.sim(1 / 30); await new Promise(q => requestAnimationFrame(q)); } }); return p;
}
// what every film has to be
function good(C, r, what, { kind = 'wiped' } = {}) {
  C.ok(r.cued && !r.why, `${what}: no film (${r.why || 'never cued'}) ${JSON.stringify(r).slice(0, 300)}`); if (!r.cued || r.why) return;
  C.ok(r.kind === kind, `${what}: the wrong thing shown: ${r.kind}`); C.ok(r.secs >= 2.4 && r.secs <= 4.1, `${what}: ${r.secs.toFixed(1)}s of film`); C.ok(r.slow <= 0.35, `${what}: never slowed down (${r.slow})`);
  C.ok(!r.inWall, `${what}: the camera was in a wall for ${r.inWall} of ${r.frames} frames`); C.ok(!r.splashEarly, `${what}: the end screen over the film`); C.ok(r.p1 === r.p0, `${what}: ${r.p1 - r.p0} shaders built in the middle of it`);
  C.ok(r.splash && r.left >= 1.8, `${what}: the end screen after it: ${r.splash}, ${r.left}s of it`); C.ok(!r.films && r.k === 1 && !r.cls, `${what}: not put back: ${r.films} bodies, time at ${r.k}, ${r.cls}`); C.ok(!r.upDead && !r.downAlive, `${what}: after it ${r.upDead} of the dead stood up, ${r.downAlive} of the living down`);
  if (kind === 'wiped') { C.ok(r.at && r.at.v && r.at.vSee, `${what}: whoever they got isn't in the picture as it lands: ${JSON.stringify(r.at)}`); if (r.over && r.at) C.ok(r.at.k && r.at.kSee && r.at.gun, `${what}: whoever did it isn't in the picture, gun in hand: ${JSON.stringify(r.at)}`); C.ok(r.near > 0.45, `${what}: the camera's in the back of their head: ${r.near.toFixed(2)}m`); }
}

export default async function () {
  const C = checker('sndreplay'), b = await launch();
  try { if (on('duels')) for (const place of PLACES) await duels(b, place, C); if (on('me')) await me(b, C); if (on('why')) await why(b, C); if (on('seen')) await seen(b, C); } finally { await b.close(); }
  if (on('room')) await room(C); if (on('mem')) await mem(C); return C.fails;
}

async function duels(b, place, C) {
  const p = await game(b, { place }); let n = 0, over = 0; const D = [];
  try { if (process.env.SHOT_DIR) await ev(p, () => { window.SHOTS = 1; window.STOPAT = 1; });
    for (let i = 0; i < DUELS; i++) {
      const r = await ev(p, (i) => { const s = T.s(); if (T.live() !== 'live') return { why: 'not live: ' + s.phase }; const mt = s.mine().team, bots = [...s.F.values()].filter(f => f.bot && f.alive), a = bots.find(f => f.team === mt), z = bots.find(f => f.team !== mt); T.only(a.id, z.id); s.setGun(a.id, 'monstor'); s.setGun(z.id, 'monstor');
        const q = T.pair(...[[4, 9], [9, 18], [14, 30]][i % 3]); if (!q) return { why: 'no pair of spots' }; T.put(a.id, q[0][0], q[0][1], Math.atan2(-(q[1][0] - q[0][0]), -(q[1][1] - q[0][1]))); T.put(z.id, q[1][0], q[1][1], Math.atan2(-(q[0][0] - q[1][0]), -(q[0][1] - q[1][1]))); s.H.sc = { R: 0, B: 0 }; s.F.get(z.id).hp = s.F.get(a.id).hp = 60;
        let t = 0; for (; t < 60 && s.phase === 'live'; t += 1 / 30) { RS.sim(1 / 30); if (t > 25) { const w = s.bots.get(a.id), h = s.headOf(z.id, new RS.THREE.Vector3()); if (h && t % 1 < 0.04) s.hostDamage(z.id, a.id, 40, 0, new RS.THREE.Vector3(w.x, 1.5, w.z), null, false); } }
        const o = s.phase === 'post' ? T.watch() : { why: 'nobody won: ' + s.phase }; o.took = +t.toFixed(1); if (!window.STOPAT) o.next = T.next(); return o; }, i);
      if (r.why === 'no pair of spots') continue; D.push(r.at ? `${r.at.D}m@${r.at.fov}° ${Math.round(r.at.tall * 100)}% k${r.at.kx},${r.at.ky} v${r.at.vx},${r.at.vy} n${r.near.toFixed(1)}${r.over ? '' : ' (spot)'}` : r.why || 'none ' + JSON.stringify(r)); n++; if (r.over) over++; if (process.env.SHOT_DIR) { if (r.shot) await p.screenshot({ path: `${process.env.SHOT_DIR}/${place}${i}.png` }); await ev(p, () => T.next()); continue; } good(C, r, `${place} duel ${i + 1}`); C.ok(r.next === 'buy', `${place} duel ${i + 1}: the next round never came: ${r.next}`);
    }
    console.log(`  sndreplay ${place}: ${n} kills, ${over} over the shoulder: ${D.join(' | ')}`); C.ok(!p.errors.length, `${place}: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); }
}
// my own kill, on my own: the shot that does it fired with the button, my body in it
const MY_KILL = (o = {}) => { const s = T.s(); if (T.live() !== 'live') return 'not live: ' + s.phase; const mt = s.mine().team, z = [...s.F.values()].find(f => f.bot && f.team !== mt && f.alive); T.only(s.me, z.id); const q = T.pair(...(o.d || [5, 9])); if (!q) return 'no pair of spots';
  T.put(z.id, q[1][0], q[1][1], 0); const Z = s.bots.get(z.id); Z.nextShot = 1e9; s.setLoadout(o.gun || 'monstor', 'ketchup', true); s.mine().load.P = o.gun || 'monstor'; s.H.load[s.me] = { P: o.gun || 'monstor', S: 'ketchup' }; T.put(s.me, q[0][0], q[0][1]); z.hp = o.hp || 40; s.H.sc = o.sc || { R: 0, B: 0 };
  for (let t = 0; t < 14 && s.phase === 'live'; t += 1 / 30) { Z.nextShot = 1e9; Z.x = q[1][0]; Z.z = q[1][1]; Z.path = []; const P = RS.player, h = P.head; P.flatYaw = Math.atan2(-(Z.x - h.x), -(Z.z - h.z)) - P.rig.rotation.y; P.flatPitch = Math.atan2(s.floor(Z.x, Z.z) + 1.1 - h.y, Math.hypot(Z.x - h.x, Z.z - h.z)); P.camera.updateMatrixWorld(true); if (t > 1.2) s.fire(); RS.sim(1 / 30); } return s.phase; };
async function me(b, C) {
  for (const [w, h] of (process.env.SIZES || '390x844,320x568,844x390,1280x720').split(',').map(q => q.split('x').map(Number))) { const what = `me ${w}x${h}`, p = await game(b, { width: w, height: h, mobile: w < 1000, place: 'garden' });
    try {
      const st = await ev(p, MY_KILL, {}); C.ok(st === 'post', `${what}: my shot never won the round: ${st}`); if (st !== 'post') continue; const full = w === 390;
      // the first of it: on the screen, what's on what
      const ui = await ev(p, () => { const s = T.s(), r = s.rep, o = { cued: !!r.cued, body: !!(r.me && r.me.c.rag.mesh) }; const press = () => { const e = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 3, isPrimary: true }); (document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body).dispatchEvent(e); }; for (let i = 0; i < 60 && !r.on; i++) RS.sim(1 / 30); if (!r.on) return o; o.on = true; const F = r.on; T.step(0.1); press(); o.early = r.on === F; while (r.on && F.t < F.tk + 0.06) RS.sim(1 / 30); RS.sim(1 / 60); const cam = s.viewCam(); RS.renderer.render(RS.scene, cam); for (const a of document.getAnimations()) try { a.finish(); } catch (er) {}
        const box = (q) => { const e = document.querySelector(q); if (!e || !T.vis(q)) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }; o.boxes = Object.fromEntries(['#sd-film h1', '#sd-film .t', '#sd-film .b', '#sd-film img', '#sd-film .w', '#sd-film canvas', '#sd-film .sk'].map(q => [q, box(q)])); o.h1 = document.querySelector('#sd-film h1').textContent; o.w = document.querySelector('#sd-film .w').textContent;
        o.h1w = document.querySelector('#sd-film h1').scrollWidth; o.left = ['#sd-top', '#sd-ui .fire', '.hud-top', '#menu-btn', '#sd-ammo', '#sd-splash', '#sd-hp', '#mm-mini', '#sd-feed', '#btn-emote'].filter(T.vis); o.tag = [...s.F.keys()].filter(id => { const av = s.avatar(id); return av && av.tag && av.tag.visible; }).length; o.vm = !!(s.vm && s.vm.visible); o.belly = RS.player.hideBelly; o.meGun = !!(s.rGuns.get(s.me) && s.rGuns.get(s.me).visible); o.meUp = !!(F.cast.get(s.me) && F.cast.get(s.me).av.c.rag.group.visible); o.head = !F.cast.get(s.me).av.c.rag.hideHead; return o; });
      if (process.env.SHOT_DIR) { await ev(p, () => new Promise(q => requestAnimationFrame(() => { RS.renderer.render(RS.scene, T.s().rep.cam); q(); }))); await p.screenshot({ path: `${process.env.SHOT_DIR}/me${w}.png` }); }
      const B = ui.boxes || {}; C.ok(ui.cued && ui.on && ui.body, `${what}: no film of my own kill: ${JSON.stringify(ui).slice(0, 200)}`); if (!ui.on) continue; C.ok(ui.early, `${what}: the finger that was on FIRE skipped it`);
      C.ok(ui.h1 === 'KILL TO WIN THE ROUND' && /RIFLE/.test(ui.w), `${what}: the words: ${ui.h1} / ${ui.w}`); C.ok(ui.meUp && ui.meGun && ui.belly && !ui.vm && !ui.tag, `${what}: me in it: ${JSON.stringify([ui.meUp, ui.meGun, ui.belly, ui.vm, ui.tag])}`);
      C.ok(!ui.left.length, `${what}: still up over the film: ${ui.left}`); C.ok(B['#sd-film .t'] && B['#sd-film .t'][3] <= h * 0.3 && B['#sd-film .b'][1] >= h * 0.7, `${what}: the bars come into the middle: ${JSON.stringify([B['#sd-film .t'], B['#sd-film .b']])}`);
      const L = Object.entries(B).filter(([k, v]) => v && !/ \.[tb]$/.test(k)); for (const [k, v] of L) C.ok(v[0] >= -0.5 && v[2] <= w + 0.5 && v[1] >= -0.5 && v[3] <= h + 0.5, `${what}: ${k} is off the screen: ${v.map(Math.round)}`);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [a, x] = L[i], [c, y] = L[j]; C.ok(!(x[0] < y[2] - 1 && y[0] < x[2] - 1 && x[1] < y[3] - 1 && y[1] < x[3] - 1), `${what}: ${a} is on ${c}: ${x.map(Math.round)} / ${y.map(Math.round)}`); } C.ok(ui.h1w <= w, `${what}: the title's cut off (${ui.h1w})`);
      // a tap: over, for me, the end screen straight up, whoever it was down
      const sk = await ev(p, () => { const s = T.s(), r = s.rep; const e = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 4, isPrimary: true }); document.elementFromPoint(innerWidth / 2, innerHeight / 2).dispatchEvent(e); RS.sim(1 / 30); const o = { on: !!r.on, splash: T.vis('#sd-splash'), left: s.endsAt - s.clock, cam: s.viewCam() === null, top: T.vis('#sd-top') }; T.step(1.2); o.down = [...s.F.values()].filter(f => !f.alive).every(f => s.avatar(f.id).down > 0); o.me = r.me.c.rag.group.visible; o.belly = RS.player.hideBelly; o.next = T.next(); o.late = +(s.clock).toFixed(1); return o; });
      C.ok(!sk.on && sk.splash && sk.cam && sk.top && sk.left > 2.5, `${what}: skipped: ${JSON.stringify(sk)}`); C.ok(sk.down && !sk.me && !sk.belly, `${what}: after a skip: the dead down ${sk.down}, my film body still about ${sk.me}, no belly ${sk.belly}`); C.ok(sk.next === 'buy', `${what}: the next round: ${sk.next}`);
      if (full) {      // a grenade, and the last round of the match
        const r = await ev(p, async () => { const f = window.MY_KILL({ gun: 'scotch', d: [6, 10], hp: 150, sc: { R: 3, B: 3 } }); if (f !== 'post') return { why: f }; const o = T.watch(); o.h1 = document.querySelector('#sd-film h1').textContent; return o; }).catch(e => ({ why: String(e).slice(0, 200) }));
        good(C, r, `${what} grenade`); C.ok(r.h1 === 'KILL TO WIN THE MATCH', `${what}: the last round's words: ${r.h1}`); C.ok(r.meIn, `${what}: I'm not in my own film`); }
      C.ok(!p.errors.length, `${what}: ${p.errors.slice(0, 3).join(' | ')}`);
    } finally { await p.context().close(); } }
}
// what else can win a round
async function why(b, C) {
  const p = await game(b, { place: process.env.PLACES || 'garden' });
  try {
    const boom = await ev(p, () => { const s = T.s(); if (T.live() !== 'live') return { why: s.phase }; for (const [id, B] of s.bots) B.nextShot = 1e9; const c = [...s.F.values()].find(f => f.team === s.att); s.hostBomb({ st: 'planted', id: c.id, p: [s.M.A[0], s.M.A[1]], s: 'A', left: 40 }); s.H.bombEnds = s.clock + 3; for (let i = 0; i < 120 && s.phase === 'live'; i++) { for (const [, B] of s.bots) B.nextShot = 1e9; RS.sim(1 / 30); } const o = T.watch(); o.h1 = document.querySelector('#sd-film h1').textContent; o.w = document.querySelector('#sd-film .w').textContent; o.bomb = s.bombMesh.visible; o.next = T.next(); return o; });
    if (!boom.why && process.env.SHOT_DIR) console.log(JSON.stringify(boom).slice(0, 300)); good(C, boom, 'the bang', { kind: 'boom' }); C.ok(boom.h1 === 'BOOM TO WIN THE ROUND' && /PLANTED/.test(boom.w), `the bang: ${boom.h1} / ${boom.w}`); C.ok(!boom.bomb && boom.next === 'buy', `the bang: the bomb's back after it: ${boom.bomb}; ${boom.next}`);
    const def = await ev(p, () => { const s = T.s(); if (T.live() !== 'live') return { why: s.phase }; const c = [...s.F.values()].find(f => f.team === s.att && f.bot), d = [...s.F.values()].find(f => f.team !== s.att && f.bot); T.only(c.id, d.id); const A = s.M.A, k = RS.room.nav.nearestFree(A[0], A[1]), q = RS.room.nav.center(k); s.hostBomb({ st: 'planted', id: c.id, p: [q.x, q.y], s: 'A', left: 40 }); s.H.bombEnds = s.clock + 40; T.put(c.id, s.M.att[0], s.M.att[1]); T.put(d.id, q.x + 0.7, q.y);
      s.net.send = s.net.send; for (let i = 0; i < 40; i++) { for (const [, B] of s.bots) { B.nextShot = 1e9; B.path = []; } s.F.get(d.id).acting = 'defuse'; const B = s.bots.get(d.id); B.x = q.x + 0.7; B.z = q.y; RS.sim(1 / 30); } s.defuseNow(d.id); if (s.phase !== 'post') return { why: 'defused, and ' + s.phase }; const F = s.rep.cued; let lay = 0, lap = 0, light = 0; const o0 = { h: '' }; const sim = RS.sim; RS.sim = (x) => { sim(x); if (s.rep.on && F && F.t < F.tk - 0.2) { const a = F.cast.get(d.id); if (a && a.av.prone) lay++; if (s.laptops[0] && s.laptops[0].visible) lap++; if (s.bombMesh.visible) light++; } }; const o = T.watch(); RS.sim = sim; o.lay = lay; o.lap = lap; o.light = light; o.h1 = document.querySelector('#sd-film h1').textContent; o.next = T.next(); return o; });
    good(C, def, 'a defuse', { kind: 'defused' }); C.ok(def.h1 === 'DEFUSE TO WIN THE ROUND' && def.lay > 10 && def.lap > 10 && def.light > 10, `a defuse: ${def.h1}, flat at it ${def.lay} frames, the laptop ${def.lap}, the bomb ${def.light}`);
    const none = await ev(p, () => { const s = T.s(), o = {}; if (T.live() !== 'live') return { why: s.phase }; T.step(1); s.hostEnd(s.att === 'R' ? 'B' : 'R', 'time'); o.time = !!s.rep.cued; o.timeSplash = T.vis('#sd-splash'); T.next(); T.live(); T.step(1); const L = [...s.F.values()].filter(f => f.team !== s.mine().team); s.noCheck = true; for (const f of L) s.hostKill(f.id, '', false, 'left'); s.noCheck = false; RS.sim(1 / 30); o.left = !!s.rep.cued; o.phase = s.phase; o.leftSplash = T.vis('#sd-splash');
      T.next(); if (T.live() !== 'live') return { why: 'after: ' + s.phase }; s.rep.reset(); const z = [...s.F.values()].find(f => f.team !== s.mine().team); T.only(s.me, z.id); s.hostKill(z.id, s.me, false, '', GUN0, 0); RS.sim(1 / 30); o.fresh = !!s.rep.cued; o.p3 = s.phase; o.freshSplash = T.vis('#sd-splash'); return o; });
    C.ok(!none.why && !none.time && none.timeSplash, `time ran out: straight to the end screen: ${JSON.stringify(none)}`); C.ok(!none.left && none.phase === 'post' && none.leftSplash, `the last of them left: straight to the end screen: ${JSON.stringify(none)}`); C.ok(!none.fresh && none.p3 === 'post' && none.freshSplash, `nothing seen of it: straight to the end screen: ${JSON.stringify(none)}`);
    C.ok(!p.errors.length, `why: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); }
}
// a room of two, their own clocks: each plays its own copy, from what it saw itself
async function room(C) {
  const host = await startRoomHost(), b = await labLaunch();
  try {
    const H = await labPage(b, host, { key: 'H' }), G = await labPage(b, host, { key: 'G' }); await intoRoom([H, G], { place: 'garden', mode: 'snd' });
    for (const p of [H, G]) { await ev(p, HELP); await headless(p); await ev(p, () => { window.SENT = []; const n = RS.net, f = n.send.bind(n); n.send = (m) => { if (T.s() && T.s().rep.busy()) SENT.push(m.t); return f(m); }; }); }
    const wait = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
    for (const p of [H, G]) C.ok(await wait(p, () => { const s = T.s(); if (s.host && s.H) { s.botsFrozen = true; if (s.phase === 'buy') s.H.ends = s.clock + 9; } return s.phase === 'buy' && s.F.size === 8 && [...s.F.values()].every(f => f.id === s.me || (s.avatar(f.id) && s.avatar(f.id).c.rag.mesh)); }, null, 60000), `room: ${p.key} never had everybody drawn`);
    const ids = await ev(H, () => ({ h: T.s().me, g: String([...RS.net.players.keys()][0]) }));
    // the guest shoots the last of the other side: the host lines the two of them up
    const duel = async (gone) => { if (await ev(H, () => T.s().phase === 'post')) await wait(H, () => T.s().phase === 'buy'); await ev(H, () => { const s = T.s(); s.botsFrozen = true; s.H.ends = s.clock; s.H.held = 0; }); for (const p of [H, G]) await wait(p, () => T.s().phase === 'live');
      const q = await ev(H, (g) => { const s = T.s(), mt = s.F.get(g).team, z = [...s.F.values()].find(f => f.bot && f.team !== mt); T.only(g, z.id); let q = null; for (let i = 0; i < 40 && !q; i++) q = T.pair(5, 9); s.H.sc = { R: 0, B: 0 }; s.F.get(z.id).hp = 40; T.put(z.id, q[1][0], q[1][1], 0); return { z: z.id, a: q[0], b: q[1] }; }, ids.g);
      await ev(G, ({ a, b }) => { const s = T.s(); s.pinAt = null; s.respawnAt(a[0], a[1]); const t0 = s.clock; clearInterval(window.__sh); window.__sh = setInterval(() => { if (s.phase !== 'live') { clearInterval(window.__sh); return; } const P = RS.player, h = P.head; P.flatYaw = Math.atan2(-(b[0] - h.x), -(b[1] - h.z)) - P.rig.rotation.y; P.flatPitch = Math.atan2(s.floor(b[0], b[1]) + 1.1 - h.y, Math.hypot(b[0] - h.x, b[1] - h.z)); P.camera.updateMatrixWorld(true); if (s.clock - t0 > 2.2) s.fire(); }, 40); }, q);
      if (gone) await gone(q); return q; };
    const look = (p) => ev(p, () => { const s = T.s(), F = s.rep.on || s.rep.cued; return F ? { by: F.e.by, v: F.e.v, kind: F.kind, on: !!s.rep.on, w: document.querySelector('#sd-film .w').textContent, me: !!(s.rep.on && F.cast.get(s.me)), n: F.cast ? F.cast.size : 0 } : null; });
    const q1 = await duel(); const f1 = await wait(H, () => !!T.s().rep.on, null, 20000), f2 = await wait(G, () => !!T.s().rep.on, null, 5000), a = await look(H), c = await look(G);
    C.ok(f1 && f2 && a && c && a.by === ids.g && c.by === ids.g && a.v === q1.z && c.v === q1.z && a.kind === 'wiped', `room: not the same kill on both: ${JSON.stringify([f1, f2, a, c, q1.z, ids])}`); C.ok(c && c.me, `room: the guest isn't in their own film: ${JSON.stringify(c)}`);
    if (process.env.SHOT_DIR) for (const p of [H, G]) { await wait(p, () => { const F = T.s().rep.on; return !F || F.t > F.tk - 0.1; }); await ev(p, () => { const u = T.s().rep.cam; clearInterval(window.__hl); if (u) { RS.renderer.render(RS.scene, u); window.__png = RS.renderer.domElement.toDataURL('image/jpeg', 0.8); } }); await headless2(p); fs.writeFileSync(`${process.env.SHOT_DIR}/room${p.key}.jpg`, Buffer.from((await ev(p, () => window.__png || '')).split(',')[1] || '', 'base64')); }
    for (const p of [H, G]) { C.ok(await wait(p, () => !T.s().rep.busy() && T.vis('#sd-splash'), null, 9000), `room: ${p.key}: no end screen after it`); const r = await ev(p, () => { const s = T.s(), sb = RS.selfBody && RS.selfBody(); return { films: [...RS.net.players.values()].filter(q => q.avatar && q.avatar.film).length, sent: [...new Set(SENT)], self: sb ? [!!sb.film, sb.p.self] : null }; }); C.ok(!r.films && !r.sent.some(t => /rep|film|kill/i.test(t)) && (!r.self || (!r.self[0] && r.self[1])), `room: ${p.key} after it: ${JSON.stringify(r)}`); }
    // somebody who'd only just got there: nothing kept of it. Theirs is the end screen, the host's the film
    await duel(async () => { await sleep(1500); await ev(G, () => { const s = T.s(), r = s.rep; const f = s.roundOver.bind(s); s.roundOver = (m) => { r.reset(); return f(m); }; }); });
    const n1 = await wait(H, () => !!T.s().rep.on, null, 20000), n2 = await ev(G, () => ({ film: T.s().rep.busy(), splash: T.vis('#sd-splash'), ph: T.s().phase })); C.ok(n1 && !n2.film && n2.splash && n2.ph === 'post', `room: just arrived: ${JSON.stringify([n1, n2])}`); await ev(G, () => { delete T.s().roundOver; });
    // the host goes in the middle of it: the guest's film finishes, the next round comes all the same
    await duel(); const g1 = await wait(G, () => !!T.s().rep.on, null, 20000); const r0 = await ev(G, () => T.s().round); await H.context().close(); const g2 = await wait(G, () => !T.s().rep.busy() && T.s().phase === 'post', null, 9000), g3 = await wait(G, (r) => T.s().phase === 'buy' && T.s().round > r, r0, 60000), g4 = await ev(G, () => ({ host: T.s().host, ph: T.s().phase, r: T.s().round })); C.ok(g1 && g2 && g3 && g4.host, `room: the host left in the middle of it: ${JSON.stringify([g1, g2, g3, g4, r0])}`);
    C.ok(!G.errors.length, `room: ${G.errors.slice(0, 3).join(' | ')}`);
  } finally { await b.close(); await host.close(); }
}
// what's held after a round: with the film, and without. (Three rounds without it first: the bodies, sounds and marks a round leaves settle)
async function mem(C) {
  const b = await memLaunch(), p = await phonePage(b, {}), m = await meter(b, p);
  try {
    await p.route(/sfx\/ambience/, r => r.abort());      // (the pub's own background noise comes in as you walk from one part of it to the next, two loops at a time, 5.6MB: whichever round that's in, film or none)
    await startGame(p, { place: PLACES[0], mode: 'snd' }); await ev(p, HELP); await ev(p, `window.MY_KILL = ${MY_KILL};`); await ev(p, () => { const r = T.s().rep; r.me = null; T.ready(); }); await everybodyDrawn(p); await ev(p, async () => { const s = T.s(), { gunsInOrder } = await import('./js/gunsahead.js'), { GUNS } = await import('./js/sndkit.js'); await gunsInOrder(GUNS.map(g => g.id)); s.H.ends = s.clock + 99; T.step(1); });      // (every gun made first: a bot buying one nobody's had yet is a few MB, whichever round it's in)
    const held = async () => { const s = await m.settled(), i = await ev(p, () => { const q = RS.renderer.info, r = T.s().rep; return { geo: q.memory.geometries, tex: q.memory.textures, prog: q.programs.length, scene: (() => { let n = 0; RS.scene.traverse(() => n++); return n; })(), ev: r.ev.length }; }); return { mb: s.est / 1e6, js: s.js / 1e6, ab: s.ab / 1e6, gpu: s.gpu / 1e6, cv: s.cv / 1e6, ...i }; };
    const r1 = (h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, +v.toFixed(1)])), draw = () => ev(p, () => { const off = []; RS.scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; off.push(o); } }); for (let i = 0; i < 3; i++) RS.renderer.render(RS.scene, T.s().viewCam() || RS.player.camera); for (const o of off) o.frustumCulled = true; });      // (all of it, whichever way it faces: what's not been seen yet isn't on the chip yet)
   
    await draw(); const body0 = await held(); await ev(p, async () => { const s = T.s(), r = s.rep, t0 = performance.now(); r.me = undefined; while (!(r.me && r.me.c.rag.mesh) && performance.now() - t0 < 20000) { s.H.ends = s.clock + 9; RS.sim(1 / 30); await new Promise(q => requestAnimationFrame(q)); } r.me.c.rag.group.visible = true; }); await draw(); const body1 = await held();
    const round = async (film) => { const o = await ev(p, (film) => { const r = T.s().rep; delete r.cue; if (!film) r.cue = () => { r.stop(); return false; }; T.s().H.sc = { R: 0, B: 0 }; const ph = MY_KILL(); if (ph !== 'post') return { why: ph }; const w = film ? T.watch() : {}; T.next(); return { film: !!w.cued, why: w.why }; }, film); await draw(); return { ...o, h: await held() }; };
    const L = []; for (const f of [false, false, true, false, true]) L.push(await round(f)); const [, a, x, c, y] = L; for (const q of L) C.ok(!q.why, `mem: ${q.why}`); C.ok(x.film && y.film && !c.film, `mem: the films: ${JSON.stringify([x.film, c.film, y.film])}`);
    const line = (h) => JSON.stringify(r1(h)); console.log(`  sndreplay mem: your own body for it, on your own: ${(body1.mb - body0.mb).toFixed(1)}MB (${body1.geo - body0.geo} shapes, ${body1.tex - body0.tex} pictures)\n    without ${line(a.h)}\n    film    ${line(x.h)}\n    without ${line(c.h)}\n    film    ${line(y.h)}`);
    const more = [x.h.mb - a.h.mb, y.h.mb - c.h.mb]; C.ok(Math.min(...more) < 1.5 && Math.max(...more) < 3, `mem: a round with the film holds more than one without, both times: ${line(a.h)} / ${line(x.h)}, then ${line(c.h)} / ${line(y.h)}`); for (const k of ['geo', 'tex', 'prog', 'scene']) { C.ok(y.h[k] <= x.h[k] + (k === 'scene' ? 4 : 2), `mem: ${k} grows with every film: ${x.h[k]}, then ${y.h[k]}`); C.ok(y.h[k] <= c.h[k] + 6, `mem: ${k}: ${c.h[k]} without the film, ${y.h[k]} with`); }      // (a few shapes come and go with who's down and whose hands are out)
    C.ok(!p.errors.length, `mem: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { m.close(); await b.close(); }
}
// WHAT THE CAMERA REALLY SEES (the solid boxes know nothing of an awning or a hanging basket): kills all over a map, the spot
// it picks each time checked against every triangle of the level. Before it looked first (js/sndreplay.js peek): 31 of 105 behind something in the garden
async function seen(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }), N = +(process.env.SEEN || 16), place = PLACES.includes('garden') ? 'garden' : PLACES[0];
  try { await p.route(/js\/memory\.js/, r => r.fulfill({ body: fs.readFileSync(new URL('../js/memory.js', import.meta.url), 'utf8').replace('this.array = null;', ''), contentType: 'application/javascript' }));      // (the level's shapes kept, to look at)
    await startGame(p, { place, mode: 'snd' }); await ev(p, HELP); await ev(p, () => T.ready());
    const r = await ev(p, async (N) => { const s = T.s(), r = s.rep, Th = RS.THREE, ids = [...s.F.keys()].filter(i => i !== s.me), K = ids[0], V = ids.find(i => s.F.get(i).team !== s.F.get(K).team), out = { n: 0, bad: [], none: 0, other: 0, peeks: 0 }, rc = new Th.Raycaster(), meshes = [], gl = RS.renderer.getContext(); RS.scene.updateMatrixWorld(true);
      RS.scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; let q = o, ok = true; while (q) { if (!q.visible || /ragdoll|fp|search and destroy/i.test(q.name)) ok = false; q = q.parent; } const m = Array.isArray(o.material) ? o.material[0] : o.material; if (ok && m && !(m.transparent && m.opacity < 0.6) && m.depthWrite !== false) meshes.push(o); });
      for (let i = 0; i < N; i++) { const q = T.pair(...[[4, 9], [9, 18], [14, 30]][i % 3]); if (!q) continue; const yaw = Math.atan2(-(q[1][0] - q[0][0]), -(q[1][1] - q[0][1])); r.reset(); const a = r.slotOf(K), c = r.slotOf(V);
        for (let k = 0; k < 40; k++) { r.T[k] = s.clock - 2 + k / 20; for (const [sl, pt, y] of [[a, q[0], yaw], [c, q[1], yaw + Math.PI]]) r.P.set([pt[0], s.floor(pt[0], pt[1]) + 1.62, pt[1], y, 0, 1, 5], (k * 24 + sl) * 7); r.n++; }
        const tk = s.clock - 0.1, F = r.plan({ e: { by: K, v: V, t: tk, from: null }, kind: 'wiped', tk, t0: tk - 1.5, t1: tk + 0.95 }); if (!F) { out.none++; continue; }
        for (let k = 0, b = -1; k < 14; k++) { r.scout(F); gl.finish(); await new Promise(z => setTimeout(z)); const n = F.looks.filter(q => q.on || q.r).length; if (n === b) break; b = n; out.peeks++; }
        if (!r.settle(F)) { out.none++; continue; } out.n++; if (F.shots.indexOf(F.shot)) out.other++; r.on = F; F.t = F.tk; F.cast = new Map(); F.eye = F.look = null; F.pull = null; r.aim(0); r.on = null; const eye = r.cam.position.clone(); r.cam = null;
        const look = (pt, y) => { const d = new Th.Vector3(pt[0], s.floor(...pt) + y, pt[1]).sub(eye), L = d.length(); rc.set(eye, d.divideScalar(L)); rc.far = L - 0.3; const h = rc.intersectObjects(meshes, false)[0]; return h ? `${h.object.name || h.object.parent.name || '?'} ${h.distance.toFixed(1)}m off, at ${h.point.toArray().map(n => n.toFixed(1))}` : ''; }, v = look(q[1], 1.3), k = F.shot.over ? look(q[0], 1.5) : ''; if (v || k) out.bad.push(v ? 'them: ' + v : 'the killer: ' + k); }
      return out; }, N);
    console.log(`  sndreplay seen (${place}): ${r.n} films, ${r.other} from another spot than the first choice, ${r.peeks} looks, ${r.none} not shown, ${r.bad.length} with something in the way ${r.bad.join(' | ')}`); C.ok(r.n >= N * 0.7, `seen: only ${r.n} of ${N} shown`); C.ok(r.bad.length <= Math.max(1, N * 0.07), `seen: ${r.bad.length} of ${r.n} films with something in the way: ${r.bad.slice(0, 4).join(' | ')}`); C.ok(!p.errors.length, `seen: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); }
}
