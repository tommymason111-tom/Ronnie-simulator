// GUN GAME (js/gungame.js), Search & Destroy's second game, on the fake clock (RS.sim), a phone held upright first:
//   - game: a whole game of bots, you stood out of the way, to a winner, on each map: everybody goes up a gun a kill and down one when
//     they're batted, never past the last, the winner's last one was with the bat, nobody comes back where somebody can see them,
//     nothing built and no shader made once it's going, the right gun in every hand
//   - me: your own ladder, on your own: each gun in your hands the frame it's earned, its shape there and its hold worked out, BAT (a whack and
//     back to your gun), batted (a gun dropped), your own rocket, down and up again, LAST GUN, and the winner's card
//   - hud: 390x844, 320x568, 844x390, 1280x720: nothing on top of anything, no words cut off, the middle clear; the scores, the winner's card
//   - room: two real games: the same steps on both; somebody joins half way (a bot makes way, they start on the lowest gun anybody's
//     on); the host leaves in the middle and nobody's step is lost; back in a room after a dropped line with your own step
//   - hostile: what a cheat might send: a step of their own, a kill by somebody who's not in the room, the last gun, somebody else's
//     body coming back, a winner; and what a broken host might
//   - mem: an iPhone's page: only the guns near your step kept close up, and all of them back after
//   - menu: the game picker's two games, on your own and in a room, every map
// GG_ONLY=game,me,hud,room,hostile,mem,menu PLACES=pub,shop,garden SHOT_DIR=
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker, everybodyDrawn } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { labLaunch, labPage, intoRoom, headless } from './lib/mplab.mjs';
import { openMenu, joinRoom, tapIn } from './lib/room.mjs';
import { launch as memLaunch, phonePage, meter } from './lib/memsweep.mjs';
const ONLY = (process.env.GG_ONLY || 'game,me,hud,room,hostile,mem,menu').split(','), on = (k) => ONLY.includes(k), PLACES = (process.env.PLACES || 'pub,shop,garden').split(',');
const TXT = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8'), CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8'), DIR = process.env.SHOT_DIR;

export const HELP = async () => {
  const { STEPS, LAST } = await import('./js/gungame.js'), { GUN } = await import('./js/sndkit.js');
  window.T = { STEPS, LAST,
    s: () => RS.director.snd, step: (secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) RS.sim(dt); },
    ready: () => { RS.renderer.setAnimationLoop(null); const s = T.s(); s.startT = 0; for (let i = 0; i < 200 && s.phase === 'wait'; i++) RS.sim(1 / 30); s.botsIn(99); return s.phase; },
    live: () => { const s = T.s(); s.botsIn(99); T.step(0.3); if (s.H && s.phase === 'buy') { s.H.ends = s.clock; s.H.held = 0; s.H.due = -1; } for (let i = 0; i < 60 && s.phase !== 'live'; i++) RS.sim(1 / 30); return s.phase; },
    put: (id, x, z, yaw = 0) => { const s = T.s(); if (id === s.me) { s.pinAt = null; s.respawnAt(x, z, yaw); return; } const b = s.bots.get(id); b.x = x; b.z = z; b.yaw = yaw; b.path = []; b.stay = 0; const av = s.avatar(id); if (av) av.first = true; },
    vis: (sel) => { const e = document.querySelector(sel); if (!e) return false; const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0; },
    // the bots stood still, out of the way
    calm: () => { const s = T.s(); s.botsUpdate = () => {}; },
    bots: () => [...T.s().F.values()].filter(f => f.bot),
    kill: (v, by, g) => { const s = T.s(); s.hostKill(v, by, false, '', g === undefined ? null : GUN[g], 0, null); },
  };
};
const ev = (p, f, a) => p.evaluate(f, a);
async function game(b, { place = 'pub', width = 390, height = 844, mobile = true, q = '' } = {}) {
  const p = await newPage(b, { width, height, mobile }); await startGame(p, { place, mode: 'gungame', extra: q }); await ev(p, HELP); await ev(p, () => T.ready()); await everybodyDrawn(p); return p;
}

export default async function () {
  const C = checker('gungame'), b = await launch();
  try { if (on('game')) for (const place of PLACES) await whole(b, place, C); if (on('me')) await me(b, C); if (on('hud')) await hud(b, C); if (on('mem')) await mem(b, C); if (on('menu')) await menu(b, C); } finally { await b.close(); }
  if (on('room')) await room(C); if (on('hostile')) await hostile(C); return C.fails;
}

async function whole(b, place, C) {
  const p = await game(b, { place });
  try {
    const r0 = await ev(p, () => { const s = T.s(), o = { gg: !!s.gg, mode: RS.director.fullMode, n: s.F.size, ph: T.live() }; window.W = { kills: [], back: [], seen: 0, low: 0, t: 0, jump: 0, over: null, noGun: 0, wrong: 0, looks: 0, safe: 0 };
      // (you: in it, stood still, never hit: a game of bots)
      const hd = s.hostDamage.bind(s); s.hostDamage = (v, by, ...a) => { if (v === s.me) return; hd(v, by, ...a); };
      const k = s.killed.bind(s); s.killed = (m) => { const v = s.F.get(String(m.v)), K = s.F.get(String(m.by)), a = [K ? K.st : -1, v ? v.st : -1]; k(m); W.kills.push([m.by, m.v, m.g, ...a, K ? K.st : -1, v ? v.st : -1]); };
      const sp = s.spot.bind(s); s.spot = (h) => { const r = sp(h); const y = s.floor(r[0], r[1]), V = RS.THREE.Vector3, E = h.map(q => { const L = s.canSee(q, new V(r[0], y + 1.6, r[1])) || s.canSee(q, new V(r[0], y + 0.6, r[1])), a = Math.atan2(-(r[0] - q.x), -(r[1] - q.z)) - q.yaw; return [L, L && Math.cos(a) > Math.cos(1.2), q.who > 1]; }); W.back.push([E.filter(e => e[1]).length, Math.min(99, ...h.map(q => Math.hypot(q.x - r[0], q.z - r[1]))), E.filter(e => e[0]).length, E.filter(e => e[1] && e[2]).length]); return r; };
      const cam = RS.renderer.info; W.p0 = cam.programs.length; W.pk = new Set(cam.programs.map(q => q.cacheKey)); W.pn = []; W.g0 = cam.memory.geometries; return o; });
    C.ok(r0.gg && r0.mode === 'gungame' && r0.ph === 'live', `${place}: didn't start: ${JSON.stringify(r0)}`);
    const t0 = Date.now(); let r = null;
    while (Date.now() - t0 < 80000) {
      r = await ev(p, () => { const s = T.s(), t1 = performance.now(); while (performance.now() - t1 < 2500 && s.phase === 'live') { RS.sim(1 / 30); W.t += 1 / 30; if (Math.round(W.t * 30) % 45 === 0) { W.looks++; for (const [id, f] of s.F) { if (id === s.me || !f.alive || s.clock - (f.safe || 0) < 0.3) continue; const gm = s.rGuns.get(id), av = s.avatar(id); if (!av || !av.handPos || av.down > 0) continue; if (!gm) W.noGun++; else if (gm.userData.gun !== s.inHand(f)) W.wrong++; } } }
        return { ph: s.phase, t: W.t, top: Math.max(...[...s.F.values()].map(f => f.st)), kills: W.kills.length }; });
      if (r.ph !== 'live') break;
    }
    const o = await ev(p, () => { const s = T.s(), W = window.W, w = s.overMsg && s.overMsg.win, last = W.kills[W.kills.length - 1]; const bad = W.kills.filter(([by, v, g, k0, v0, k1, v1]) => k0 >= 0 && by !== v && (k1 !== Math.min(T.LAST, k0 + 1) || v1 !== (g === 13 ? Math.max(0, v0 - 1) : v0)) || (k0 < 0 || by === v) && v1 !== v0);
      const by = {}; for (const [b, , g, k0] of W.kills) if (k0 >= 0) by[T.STEPS[k0]] = (by[T.STEPS[k0]] || 0) + 1;
      return { win: w, why: s.overMsg && s.overMsg.why, last, bad: bad.slice(0, 3), t: W.t, kills: W.kills.length, bats: W.kills.filter(k => k[2] === 13).length, by, own: W.kills.filter(k => k[0] === k[1]).length, back: W.back.length, seen: W.back.filter(x => x[0]).length, near: Math.min(...W.back.map(x => x[1])), line: W.back.filter(x => x[2]).length, me: W.back.filter(x => x[3]).length, noGun: W.noGun, wrong: W.wrong, looks: W.looks, prog: RS.renderer.info.programs.length - W.p0, progs: RS.renderer.info.programs.filter(q => !W.pk.has(q.cacheKey)).map(q => { const w = []; RS.scene.traverse(o => { for (const m of [].concat(o.material || [])) { const pr = RS.renderer.properties.get(m); if (pr.programs && [...pr.programs.values()].includes(q)) { let n = o, l = []; while (n && l.length < 5) { l.push(n.name || n.type); n = n.parent; } w.push(l.join(' < ') + (o.isSkinnedMesh ? ' (skinned)' : '')); } } }); return [q.name, w.slice(0, 3), q.cacheKey.slice(-160)]; }), st: [...s.F.values()].map(f => f.st + 1).sort((a, b) => b - a), splash: T.vis('#sd-splash'), end: T.vis('#sd-end'), ph: s.phase }; });
    C.ok(o.ph === 'over' && o.why === 'bat' && o.win && o.last && o.last[0] === o.win && o.last[2] === 13 && o.last[3] === 13, `${place}: no winner with the bat: ${JSON.stringify(o)}`);
    C.ok(!o.bad.length, `${place}: a step that wasn't one up (or one down for the batted): ${JSON.stringify(o.bad)}`);
    C.ok(o.seen <= o.back * 0.1 && !o.me, `${place}: came back on somebody's screen ${o.seen} of ${o.back} times (a person's ${o.me})`);
    C.ok(o.wrong <= o.looks * 0.1 && o.noGun <= o.looks * 0.2, `${place}: the wrong gun in somebody's hands ${o.wrong} times, none ${o.noGun}, in ${o.looks} looks`); C.ok(o.prog === 0, `${place}: ${o.prog} shaders built in the middle of it: ${JSON.stringify(o.progs).slice(0, 900)}`);
    console.log('  ' + `${place}: won in ${(o.t / 60).toFixed(1)} min of play, ${o.kills} kills (${o.bats} batted, ${o.own} on themselves), steps at the end ${o.st.join(' ')}; back ${o.back} times, in front of somebody ${o.seen} (a person ${o.me}), a line to somebody's back ${o.line - o.seen}, nearest ${o.near.toFixed(1)} m; kills by gun ${JSON.stringify(o.by)}`);
    C.ok(!p.errors.length, `${place}: page errors ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); }
}
// your own ladder
async function me(b, C) {
  const p = await game(b, { place: PLACES[0] });
  try {
    const r = await ev(p, () => { const s = T.s(), o = { steps: [], bad: [] }; T.calm(); T.live(); T.step(0.6); const B = T.bots(); let n = 0; const next = () => { for (let i = 0; i < 99; i++) { const f = B[n++ % B.length]; if (f.alive && !(s.clock < (f.safe || 0))) return f; RS.sim(1 / 30); } return B[0]; };
      const hold = () => ({ g: s.my.gun, vm: s.vm && s.vm.userData.gun, seen: !!(s.vm && s.vm.visible), mag: s.my.mag, full: s.curG().mag }), prog = () => RS.renderer.info.programs.length; const cam = RS.player.camera; RS.renderer.render(RS.scene, cam); o.p0 = prog(); o.first = hold();
      for (let i = 0; i < T.LAST; i++) { const st = s.mine().st; s.my.mag = 1; T.kill(next().id, s.me, T.STEPS[st]); const h0 = { ...hold(), st: s.mine().st }; RS.sim(1 / 30); const h = hold(); RS.renderer.render(RS.scene, cam); if (h0.st !== st + 1 || h0.g !== T.STEPS[st + 1] || h.vm !== T.STEPS[st + 1] || !h.seen || (h.g !== 'bat' && h.mag !== h.full)) o.bad.push([st, h0, h]); T.step(0.4); if (!s.fpReady()) o.bad.push([st + 1, 'no hold']); }
      o.p1 = prog(); o.top = s.mine().st; T.kill(next().id, s.me, 'ketchup'); o.stay = s.mine().st; o.ph = s.phase; return o; });
    C.ok(r.first.g === 'monstor' && r.first.vm === 'monstor' && !r.bad.length, `me: a gun not in the hands the moment it's earned: ${JSON.stringify([r.first, r.bad.slice(0, 3)])}`); C.ok(r.p1 === r.p0, `me: ${r.p1 - r.p0} shaders built going up the guns`); C.ok(r.top === 13 && r.stay === 13 && r.ph === 'live', `me: the last gun without the bat: ${JSON.stringify([r.top, r.stay, r.ph])}`);
    // BAT: a whack at nothing, then at somebody; batted; your own rocket; the last one
    const q = await ev(p, () => { const s = T.s(), o = {}, me = s.mine(), face = (id, d = 1.2) => { const P = RS.player, h = P.head, f = T.pairAt || (T.pairAt = s.spot([])); T.put(s.me, f[0], f[1], f[2]); RS.sim(1 / 30); const hh = P.head, dx = -Math.sin(f[2]), dz = -Math.cos(f[2]); T.put(id, hh.x + dx * d, hh.z + dz * d, f[2] + Math.PI); T.step(0.2); P.flatYaw = f[2] - P.rig.rotation.y; P.flatPitch = 0; P.camera.updateMatrixWorld(true); };
      T.step(3); s.stepTo(me, 4); T.step(0.6); for (const f of T.bots()) T.put(f.id, 400 + Math.random() * 50, 400); s.my.mag = 7; s.startAct(); RS.sim(1 / 30); o.w0 = [s.my.gun, !!s.my.sw]; T.step(0.9); o.w1 = [s.my.gun, s.my.mag, me.gun, s.vm.userData.gun]; o.label = document.querySelector('#sd-ui .act') ? document.querySelector('#sd-ui .act').textContent : '';
      const v = T.bots().find(f => f.alive); v.safe = 0; s.stepTo(v, 5); face(v.id); T.step(1); s.startAct(); T.step(0.3); o.hit = [v.alive, v.st, me.st, s.phase]; T.step(0.7); o.after = [s.my.gun, me.st];
      const k0 = me.st; me.safe = 0; T.kill(s.me, T.bots().find(f => f.alive).id, 'bat'); o.batted = [me.alive, me.st - k0, (RS.opening.on ? RS.opening.said : '') + document.querySelector('#rs-words small').textContent]; T.step(1); o.down = [me.alive, s.my.gun]; T.step(1.6); o.back = [me.alive, me.hp, s.my.gun === T.STEPS[me.st], s.my.mag === s.curG().mag, T.vis('#rs-words'), !!s.deathCam];
      const k1 = me.st; me.safe = 0; T.kill(s.me, s.me, 'rpg'); o.own = me.st - k1; T.step(2.6); o.up = me.alive; RS.opening.cut(); const lg = T.bots().find(f => f.alive); s.stepTo(lg, 13); o.last = (RS.opening.on ? RS.opening.said : ''); o.feed = !!lg;
      s.stepTo(me, 13); T.step(0.5); o.lg = [s.my.gun, s.vm.userData.gun, document.querySelector('#sd-top').textContent]; const z = T.bots().find(f => f.alive && f !== lg); z.safe = 0; face(z.id); T.step(0.6); s.fire(); T.step(0.3); o.win = [s.phase, s.overMsg && s.overMsg.win === s.me, s.iWon()]; T.step(1); o.card = [T.vis('#sd-end'), document.querySelector('#sd-end').textContent.slice(0, 160)]; o.sum = s.summary().slice(0, 4); return o; });
    C.ok(q.w0[0] === 'bat' && q.w0[1] && q.w1[0] === 'brown' && q.w1[1] === 7 && q.w1[2] === 'brown' && q.w1[3] === 'brown', `me: a whack at nobody, and back to your gun: ${JSON.stringify([q.w0, q.w1])}`); C.ok(/BAT/.test(q.label), `me: no BAT button: "${q.label}"`);
    C.ok(q.hit[0] === false && q.hit[1] === 4 && q.hit[2] === 5 && q.after[0] === 'beans', `me: batted somebody: they drop one, you go up one: ${JSON.stringify([q.hit, q.after])}`);
    C.ok(q.batted[0] === false && q.batted[1] === -1 && /YOU’RE OUT.*with the bat.*dropped/.test(q.batted[2]), `me: batted: ${JSON.stringify(q.batted)}`); C.ok(!q.down[0] && q.back[0] && q.back[1] === 150 && q.back[2] && q.back[3] && !q.back[4] && !q.back[5], `me: not back up in a couple of seconds: ${JSON.stringify([q.down, q.back])}`);
    C.ok(q.own === 0 && q.up, `me: your own rocket cost ${q.own}`); C.ok(/LAST GUN/.test(q.last), `me: no LAST GUN for everybody: "${q.last}"`); C.ok(q.lg[0] === 'bat' && q.lg[1] === 'bat' && /LAST GUN/.test(q.lg[2]), `me: my last gun: ${JSON.stringify(q.lg)}`);
    C.ok(q.win[0] === 'over' && q.win[1] && q.win[2] && q.card[0] && /YOU WON/.test(q.card[1]), `me: the last whack didn't win it: ${JSON.stringify([q.win, q.card])}`); C.ok(!p.errors.length, `me: page errors ${p.errors.slice(0, 3).join(' | ')}`); console.log('  me: ' + JSON.stringify(q.sum));
  } finally { await p.context().close(); }
}
// nothing on top of anything, whatever the size of the screen
async function hud(b, C) {
  for (const [w, h, mobile] of [[390, 844, true], [320, 568, true], [844, 390, true], [1280, 720, false]].filter(v => !process.env.SIZES || process.env.SIZES.split(',').includes(v[0] + 'x' + v[1]))) {
    const p = await game(b, { place: PLACES[0], width: w, height: h, mobile }), tag = w + 'x' + h;
    const look = async (what, mid = true, ov = true) => { await p.evaluate(CHECK); await p.evaluate(TXT); await sleep(350); await p.evaluate(() => window.__hudSettle({}, 4000)).catch(() => {}); const r = await p.evaluate(() => ({ ov: window.__hudOverlap({}), mid: innerHeight > innerWidth ? window.__hudMiddle({}) : [], txt: window.__textCheck().map(t => `${t.kind}: ${t.text}${t.by ? ' by ' + t.by : ''}`), out: [...document.querySelectorAll('#sd-top *, #sd-note *')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.left < -1 || q.right > innerWidth + 1); }).length }));
      if (DIR) await p.screenshot({ path: `${DIR}/gg_${what}_${tag}.png` }); if (ov) for (const o of r.ov) C.ok(false, `hud ${tag} ${what}: ${o.a} overlaps ${o.b} by ${o.w}x${o.h}`); if (mid) for (const o of r.mid) C.ok(false, `hud ${tag} ${what}: in the middle: ${o}`); if (ov) C.ok(!r.txt.length, `hud ${tag} ${what}: words ${r.txt.slice(0, 4).join(' | ')}`); C.ok(!r.out, `hud ${tag} ${what}: ${r.out} bits off the side`); };
    try {
      await ev(p, () => { const s = T.s(); T.calm(); T.live(); T.step(2); RS.opening.cut(); const B = T.bots(); [9, 7, 7, 5, 4, 2, 1, 0, 0].forEach((n, i) => { if (B[i]) { s.stepTo(B[i], n); B[i].k = n + 1; B[i].d = i; } }); s.stepTo(s.mine(), 11); s.mine().k = 11; T.step(4); RS.renderer.render(RS.scene, RS.player.camera); }); await look('live');
      await ev(p, () => { const s = T.s(); s.stepTo(s.mine(), 3); T.step(4); s.toast('ALMOST OUT OF AMMO'); RS.renderer.render(RS.scene, RS.player.camera); }); await look('behind');
      await ev(p, () => { const s = T.s(); s.showBoard(true); T.step(0.2); }); await look('board', false, false); await ev(p, () => { T.s().showBoard(false); });
      await ev(p, () => { const s = T.s(); s.stepTo(T.bots()[0], 13); T.step(0.5); }); await look('last', false); await ev(p, () => { const s = T.s(); RS.opening.cut(); s.mine().safe = 0; T.kill(s.me, T.bots()[1].id, 'bat'); T.step(0.3); }); await look('down', false);
      await ev(p, () => { const s = T.s(); T.step(2.5); s.hostWin(T.bots()[0].id, 'bat'); T.step(2.8); RS.opening.cut(); T.step(0.1); }); await look('end', false);
      C.ok(!p.errors.length, `hud ${tag}: page errors ${p.errors.slice(0, 3).join(' | ')}`);
    } finally { await p.context().close(); }
  }
}
// the game picker: Search & Destroy's card has the two of them in a room, and on your own it's GUN GAME
async function menu(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  try { await p.goto('http://game.local/index.html', { timeout: 120000 }); await p.waitForFunction(() => window.MenuCore && window.__modePick, null, { timeout: 60000 });
    const r = await ev(p, () => { const M = MenuCore, o = {}; for (const pl of ['pub', 'shop', 'garden', 'bedroom', 'cage']) o[pl] = [M.cardsFor(pl, false).map(m => m.id + ':' + m.name).filter(x => /snd/.test(x))[0] || '', M.cardsFor(pl, true).map(m => m.id + ':' + m.name).filter(x => /snd/.test(x))[0] || '']; o.v = M.VARIANTS.snd(true).o.map(x => x[0]); o.solo = M.VARIANTS.snd(false); o.info = [M.modeInfo('gungame').name, M.modeInfo('snd').name]; o.def = M.defVar('snd'); o.card = M.cardOf('gungame'); o.set = M.setPick('shop', 'gungame') && M.pick(); return o; });
    for (const pl of ['pub', 'shop', 'garden']) C.ok(r[pl][0] === 'snd:GUN GAME' && r[pl][1] === 'snd:SEARCH & DESTROY', `menu: ${pl}: ${JSON.stringify(r[pl])}`); C.ok(!r.bedroom[0] && !r.bedroom[1] && !r.cage[1], 'menu: somewhere it isn\'t played');
    C.ok(r.v.join() === 'snd,gungame' && !r.solo && r.info.join() === 'GUN GAME,SEARCH & DESTROY' && r.def === 'gungame' && r.card === 'snd' && r.set && r.set.mode === 'gungame' && r.set.place === 'shop', `menu: ${JSON.stringify(r)}`); C.ok(!p.errors.length, `menu: page errors ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); }
}
const wait = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
const steps = (p) => ev(p, () => Object.fromEntries([...T.s().F].map(([id, f]) => [id, f.st]).sort()));
const bring = async (p, host, code, name, char) => { await openMenu(p, p.relay); await joinRoom(p, code, name, char).catch(() => {}); await tapIn(p); await ev(p, HELP); await headless(p); };      // (into a game that's going)
async function room(C) {
  const host = await startRoomHost(), b = await labLaunch();
  try {
    const H = await labPage(b, host, { key: 'H' }), G = await labPage(b, host, { key: 'G' }), J = await labPage(b, host, { key: 'J' }), code = await intoRoom([H, G], { place: PLACES[0], mode: 'gungame' }); for (const p of [H, G]) { await ev(p, HELP); await headless(p); } await ev(H, () => { T.s().botsFrozen = true; });
    for (const p of [H, G]) C.ok(await wait(p, () => { const s = T.s(); if (s.host && s.H && s.phase === 'buy') { s.H.ends = s.clock; s.H.held = 0; s.H.due = -1; } return s.phase === 'live' && s.F.size === 10; }, null, 60000), `room: ${p.key} never got going: ${JSON.stringify(await ev(p, () => [RS.director.fullMode, T.s() && T.s().phase, T.s() && T.s().F.size]))}`);
    const ids = await ev(H, () => ({ h: T.s().me, g: String([...RS.net.players.keys()][0]) }));
    // the same steps on both: the guest three up, the host five; a real whack by the guest; the host batted back down by the guest
    await ev(H, (g) => { const s = T.s(), B = T.bots(); for (let i = 0; i < 3; i++) T.kill(B[i].id, g, 'monstor'); for (let i = 3; i < 8; i++) T.kill(B[i].id, s.me, 'cheese'); }, ids.g);
    C.ok(await wait(G, () => T.s().mine().st === 3 && T.s().my.gun === T.STEPS[3] && T.s().vm.userData.gun === T.STEPS[3]), 'room: the guest never got their third gun'); C.ok(await wait(H, () => T.bots().every(f => f.alive), null, 20000), 'room: the bots never came back'); await sleep(300);
    const z = await ev(H, (g) => { const s = T.s(), q = s.posOf(g, new RS.THREE.Vector3()), b = T.bots().find(f => f.alive), nav = RS.room.nav; let c = null; for (let a = 0; a < 6.3 && !c; a += 0.3) { const x = q.x + Math.cos(a) * 1.3, y = q.z + Math.sin(a) * 1.3; if (nav.free[nav.idx(x, y)] && s.canSee(new RS.THREE.Vector3(q.x, s.floor(q.x, q.z) + 1.5, q.z), new RS.THREE.Vector3(x, s.floor(x, y) + 1.5, y))) c = [x, y]; } T.put(b.id, c[0], c[1], 0); b.safe = 0; return { id: b.id, x: c[0], z: c[1] }; }, ids.g);
    await wait(G, (z) => { const q = T.s().posOf(z.id, new RS.THREE.Vector3()); return q && Math.hypot(q.x - z.x, q.z - z.z) < 0.3; }, z); await ev(G, (z) => { const P = RS.player, h = P.head; P.flatYaw = Math.atan2(-(z.x - h.x), -(z.z - h.z)) - P.rig.rotation.y; P.flatPitch = 0; P.camera.updateMatrixWorld(true); T.s().startAct(); }, z);
    for (const p of [H, G]) C.ok(await wait(p, ([z, g]) => { const s = T.s(); return !s.F.get(z).alive && s.F.get(g).st === 4; }, [z.id, ids.g], 9000), `room: ${p.key}: the guest's whack never landed: ${JSON.stringify(await ev(p, ([z, g]) => [T.s().F.get(z).alive, T.s().F.get(g).st], [z.id, ids.g]))}`);
    C.ok(await wait(H, () => T.s().mine().alive, null, 9000), 'room: the host is down'); await ev(H, (g) => { T.s().mine().safe = 0; T.kill(T.s().me, g, 'bat'); }, ids.g); await sleep(400); let a = await steps(H), c = await steps(G); for (let i = 0; i < 48 && JSON.stringify(a) !== JSON.stringify(c); i++) { await sleep(200); a = await steps(H); c = await steps(G); }      // (the news is on its way: two pages on a slow machine) C.ok(JSON.stringify(a) === JSON.stringify(c) && a[ids.h] === 4 && a[ids.g] === 5, `room: not the same steps: ${JSON.stringify([a, c])}`);
    C.ok(await wait(G, (h) => T.s().F.get(h).alive, ids.h, 20000) && await wait(H, () => T.s().mine().alive && T.s().my.gun === T.STEPS[4], null, 3000), 'room: the host never came back');
    // somebody half way: straight in, a bot out, on the lowest gun anybody's on, and everybody else's steps there on theirs
    await ev(H, () => { const s = T.s(); for (const f of T.bots()) while (f.st < 2) { for (const o of T.bots()) if (o !== f && o.alive) { T.kill(o.id, f.id, 'monstor'); break; } if (!T.bots().some(o => o !== f && o.alive)) { for (const o of T.bots()) o.alive = true; } } });
    await bring(J, host, code, 'KAZ', 'ben'); const jid = await ev(J, () => T.s().me); C.ok(await wait(J, () => { const s = T.s(); return s.phase === 'live' && s.mine() && s.mine().alive && s.my.gun === T.STEPS[s.mine().st]; }, null, 30000), `room: whoever joined half way isn't in it: ${JSON.stringify(await ev(J, () => [T.s().phase, !!T.s().mine(), T.s().my.gun]))}`); await sleep(600);
    a = await steps(H); c = await steps(G); let d = await steps(J); C.ok(JSON.stringify(a) === JSON.stringify(c) && JSON.stringify(a) === JSON.stringify(d) && Object.keys(a).length === 10 && a[jid] === Math.min(...Object.values(a)) && a[jid] >= 2, `room: joined half way: ${JSON.stringify([a, c, d, jid])}`);
    // a line that drops for a bit: back on their own step
    await ev(H, (j) => { for (let i = 0; i < 2; i++) { const o = T.bots().find(f => f.alive); if (o) T.kill(o.id, j, 'monstor'); } }, jid); await sleep(500); const js = (await steps(H))[jid]; host.links.outage('J', 5000); host.links.cut('J'); await sleep(2000);
    const want = await ev(H, (j) => { const s = T.s(), o = T.bots().find(f => f.alive), was = [...s.F.values()].find(f => f.id === j); if (o) T.kill(o.id, j, 'monstor'); return { in: !!was }; }, jid), n = js + (want.in ? 1 : 0);      // (a kill of theirs that lands while they're away counts, if the room hasn't given them up)
    C.ok(await wait(J, (n) => ronnieMP.net.status === 'on' && T.s().mine() && T.s().mine().st === n && T.s().my.gun === T.STEPS[n], n, 40000), `room: back after a dropped line on the wrong gun: ${JSON.stringify([js, want, await ev(J, () => [ronnieMP.net.status, T.s().mine() && T.s().mine().st, T.s().my.gun]), await steps(H)])}`); console.log(`  room: line dropped on step ${js}, back on ${n}`);
    for (const p of [H, G]) C.ok(await wait(p, (j) => T.s().F.has(j) && T.s().F.size === 10, jid, 30000), `room: ${p.key}: whoever's line dropped isn't back in it: ${JSON.stringify(await steps(p))}`);
    // the host goes: nobody loses a step, and it carries on (the bots, the coming back, the winning)
    const was = await steps(G); delete was[ids.h]; await H.context().close(); const up = await Promise.race([wait(G, () => T.s().host, null, 40000).then(x => x && G), wait(J, () => T.s().host, null, 40000).then(x => x && J)]); C.ok(!!up, 'room: nobody took over'); await sleep(3500);
    await sleep(300); for (const p of [G, J]) { const now = await steps(p); C.ok(!(ids.h in now) && Object.entries(was).every(([k, v]) => now[k] >= v) && Object.keys(now).length === 10, `room: ${p.key}: steps lost with the host: ${JSON.stringify([was, now])}`); }
    if (up) { const o = await ev(up, () => { const s = T.s(); s.botsFrozen = true; const me = s.mine(), B = T.bots(); for (const f of B) if (!f.alive) s.H.back.set(f.id, 0); return { gg: s.gg, bots: s.bots.size, inF: B.length, ph: s.phase, left: s.H.ends - s.clock }; }); C.ok(o.bots === o.inF && o.ph === 'live' && o.left > 60, `room: the new host: ${JSON.stringify(o)}`); await sleep(1200);
      await ev(up, () => { const s = T.s(), o = T.bots().filter(f => f.alive); s.H.back.clear(); s.stepTo(s.mine(), 13); T.kill(o[0].id, s.me, 'bat'); }); const other = up === G ? J : G; C.ok(await wait(other, () => T.s().phase === 'over' && T.vis('#sd-end'), null, 9000), 'room: the end never came to the other one'); C.ok(await ev(other, () => !T.s().iWon()) && await ev(up, () => T.s().iWon()), 'room: the wrong winner'); }
    for (const p of [G, J]) C.ok(!p.errors.length, `room: ${p.key} page errors ${p.errors.slice(0, 3).join(' | ')}`); console.log(`  room: steps ${JSON.stringify(was)} kept when the host went`);
  } finally { await b.close(); await host.close(); }
}
// what a cheat might say, and what a broken host might
async function hostile(C) {
  const host = await startRoomHost(), b = await labLaunch();
  try {
    const H = await labPage(b, host, { key: 'H' }), G = await labPage(b, host, { key: 'G' }); await intoRoom([H, G], { place: PLACES[0], mode: 'gungame' }); for (const p of [H, G]) { await ev(p, HELP); await headless(p); } await ev(H, () => { T.s().botsFrozen = true; });
    for (const p of [H, G]) C.ok(await wait(p, () => { const s = T.s(); if (s.host && s.H && s.phase === 'buy') { s.H.ends = s.clock; s.H.held = 0; s.H.due = -1; } return s.phase === 'live' && s.F.size === 10; }, null, 60000), `hostile: ${p.key} never got going`);
    const ids = await ev(H, () => ({ h: T.s().me, g: String([...RS.net.players.keys()][0]) })), look = (p) => ev(p, () => { const s = T.s(); return { ph: s.phase, F: Object.fromEntries([...s.F].map(([id, f]) => [id, [f.st, f.alive, f.gun]]).sort()) }; }), h0 = await look(H);
    // a guest saying what only a host can: a step, a kill, a win, a list, somebody back; and hits that couldn't be
    const far = await ev(H, (g) => { const s = T.s(), q = s.posOf(g, new RS.THREE.Vector3()); return T.bots().map(f => { const v = s.posOf(f.id, new RS.THREE.Vector3()); return [f.id, v.distanceTo(q), v.x, v.y, v.z]; }).sort((a, c) => c[1] - a[1])[0]; }, ids.g);
    await ev(G, ({ ids, far }) => { const n = RS.net, F = [...T.s().F.keys()], ld = Object.fromEntries(F.map(i => [i, 13])); for (const m of [{ t: 'sdKill', v: ids.h, by: ids.g, g: 13, sk: [13, 0] }, { t: 'sdOver', win: ids.g, why: 'bat', st: {}, ld }, { t: 'ggList', l: [[ids.g, 'ME', 'ben', 0, 0]], ld, fs: {}, sp: {} }, { t: 'ggBack', id: ids.g, p: [0, 0, 0] }, { t: 'sdRound', r: 1, list: [], ld }, { t: 'sdState', to: ids.h, round: { r: 1, list: [], ld }, ph: 'live', left: 1 },
        { t: 'sdGun', g: 'sausage' }, { t: 'sdGun', g: 'bat' }, { t: 'sdGun', g: { toString: 'x' } }, { t: 'sdBuy', g: 'sausage' }, { t: 'sdPlant', s: 'A' }, { t: 'sdDefuse' }, { t: 'sdGrab', d: 1 }, { t: 'sdAct', k: 'swing', on: 1 }, { t: 'sdAct', k: '__proto__', on: {} },
        { t: 'sdHit', v: far[0], d: 160, hs: 1, z: 1, g: 'bat', p: [far[2], far[3], far[4]] }, { t: 'sdHit', v: far[0], d: 1e9, hs: 1, z: 1, g: 'bat', p: [0, 0, 0] }, { t: 'sdHit', v: 'nobody', d: 160, g: 'bat', p: [0, 0, 0] }, { t: 'sdHit', v: far[0], d: NaN, g: '__proto__', p: null }]) n.send(m); }, { ids, far });
    await sleep(1200); const h1 = await look(H), g1 = await look(G), st = (o) => JSON.stringify(Object.fromEntries(Object.entries(o.F).map(([k, v]) => [k, v[0]]))); C.ok(st(h0) === st(h1) && h1.ph === 'live' && g1.ph === 'live' && st(g1) === st(h1) && Object.values(h1.F).every(f => f[1]), `hostile: a guest moved something: ${JSON.stringify([h0, h1, g1, far.slice(0, 2)])}`); C.ok(Object.entries(h1.F).every(([, f]) => f[2] === 'monstor' || f[2] === 'bat'), `hostile: a gun they're not on: ${JSON.stringify(h1.F)}`);
    // what comes from the host, broken or for somebody who's not in the room: clamped or left, never a crash
    const r = await ev(H, (gid) => { const n = RS.net, v = T.bots().filter(f => f.alive), S = (m) => n.send(m); S({ t: 'sdKill', v: v[0].id, by: 'nobody', g: 13, sk: [13, 13] }); S({ t: 'sdKill', v: v[1].id, by: gid, g: 'x', sk: ['x', NaN] }); S({ t: 'sdKill', v: 'ghost', by: gid, g: 0, sk: [9, 9] }); S({ t: 'sdKill', v: v[2].id, by: v[3].id, g: 0, sk: [99, -7] }); S({ t: 'sdKill' }); for (const l of [null, 5, [], [null, 7, ['a']], 'x']) S({ t: 'ggList', l, ld: { a: 'x' }, fs: 7, sp: null }); for (const p of [null, [NaN, 1, 2], [1e9, 0, 0], 'x', [1]]) S({ t: 'ggBack', id: v[0].id, p }); S({ t: 'ggBack', id: '__proto__', p: [0, 0, 0] }); return v.slice(0, 4).map(f => f.id); }, ids.g);
    await sleep(1200); const g2 = await ev(G, () => { const s = T.s(); return { ph: s.phase, n: s.F.size, st: Object.fromEntries([...s.F].map(([k, f]) => [k, f.st])), end: T.vis('#sd-end'), hl: window.__hlErr || 0 }; }); C.ok(g2.n === 10 && g2.ph === 'live' && Object.values(g2.st).every(n => Number.isInteger(n) && n >= 0 && n <= 13) && g2.st[r[0]] === 0 && g2.st[ids.g] === 0 && g2.st[r[2]] === 0 && g2.st[r[3]] === 13, `hostile: ${JSON.stringify([g2, r])}`); C.ok(!g2.hl, `hostile: ${g2.hl} frames of the guest's game failed`);
    for (const p of [H, G]) C.ok(!p.errors.length, `hostile: ${p.key} page errors ${p.errors.slice(0, 3).join(' | ')}`); console.log(`  hostile: ${JSON.stringify(g2)}`);
  } finally { await b.close(); await host.close(); }
}
// an iPhone: only the close-up shapes near your step are held, the next one's always there, and everything's back after
async function mem(b0, C) {
  const b = await memLaunch(), p = await phonePage(b, {}), m = await meter(b, p);
  try {
    await startGame(p, { place: PLACES[0], mode: 'gungame' }); await ev(p, HELP); await ev(p, () => T.ready()); await everybodyDrawn(p); await ev(p, async () => { const { gunsInOrder } = await import('./js/gunsahead.js'); await gunsInOrder(T.STEPS); T.live(); T.calm(); for (const f of T.bots()) T.put(f.id, 300 + Math.random() * 20, 300); T.step(1.5); });
    const r = await ev(p, async () => { const S = await import('./js/gunshelf.js'), s = T.s(), o = { missing: [], held: [], all: 0, low: 0 }, B = T.bots(); const pause = () => new Promise(q => setTimeout(q, 30)); await S.backAll(); o.all = S.heldBytes(T.STEPS) / 1e6; T.step(0.7); await pause(); T.step(0.2); o.n0 = T.STEPS.filter(S.low).length;
      for (let i = 0; i < T.LAST; i++) { s.stepTo(s.mine(), i + 1); if (S.low(T.STEPS[i + 1])) o.missing.push(T.STEPS[i + 1]); T.step(0.8); await pause(); await pause(); T.step(0.1); o.held.push(+(S.heldBytes(T.STEPS) / 1e6).toFixed(2)); }
      o.stats = { ...S.shelfStats }; { const BK = await import('./js/weapons/baked.js'); o.re = T.STEPS.filter(k => BK.BAKED[k]).length; o.big = T.STEPS.filter(k => BK.pack(k, 0)); } return o; });
    const g = await m.settled(); C.ok(!r.missing.length, `mem: a gun put away when it was earned: ${r.missing}`); // (the rebuilt guns are never on the shelf: what's always here is their small shape, all thirteen half what the old close-up ones came to, and the big ones are only those you carry and the last one: js/weapons/baked.js)
    if (r.re >= 13) { C.ok(r.all < 5, `mem: the rebuilt guns' small shapes are ${r.all.toFixed(1)} MB (limit 5)`); C.ok(r.big.length <= 3, `mem: the big ones of ${r.big.length} guns are here: ${r.big}`); C.ok(g.est < 760e6, `mem: the page holds ${(g.est / 1e6).toFixed(0)} MB after going up every gun (limit 760: 1150 when all the big ones came at once)`); } else C.ok(r.n0 >= 8 && Math.max(...r.held) < r.all * 0.55, `mem: ${Math.max(...r.held)} MB of ${r.all.toFixed(1)} held, ${r.n0} away`); C.ok(r.stats.worst < 12, `mem: ${r.stats.worst.toFixed(1)} ms getting one back`);
    const after = await ev(p, async () => { const S = await import('./js/gunshelf.js'); RS.newGame('snd'); for (let i = 0; i < 40; i++) { RS.sim(1 / 30); await new Promise(q => setTimeout(q, 20)); } return { low: T.STEPS.filter(S.low), gg: !!T.s().gg, css: !!document.getElementById('gg-style'), cls: document.body.classList.contains('gungame'), top: document.querySelector('#sd-top').textContent.slice(0, 60) }; });
    C.ok(!after.low.length && !after.gg && !after.css && !after.cls, `mem: Search & Destroy after it: ${JSON.stringify(after)}`); C.ok(!p.errors.length, `mem: page errors ${p.errors.slice(0, 3).join(' | ')}`); console.log(`  mem: close-up shapes ${r.all.toFixed(1)} MB all of them, ${Math.min(...r.held)} to ${Math.max(...r.held)} held going up the guns (and the same again on the graphics card); ${r.stats.put} put away, ${r.stats.back} back, ${r.stats.worst.toFixed(1)} ms the longest; the page ${(g.est / 1e6).toFixed(0)} MB`);
  } finally { m.close(); await b.close(); }
}
