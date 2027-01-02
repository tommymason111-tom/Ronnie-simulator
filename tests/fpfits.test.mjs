// A PHONE THAT'S NEVER PLAYED DOESN'T STOP TO WORK OUT ITS HANDS (js/fparms.js `shipped`, 2026-12-23). Fitting your hands to every gun is half a second to a
// second each on a slow phone, twenty-odd of them, in its first round of Search & Destroy; now they come worked out (tools/hands/fpfits.mjs, assets/squad/fpfits).
//   keys: for everyone you can play, every hold Search & Destroy asks for comes from the file, none worked out here: in THIS browser (the danger: numbers
//         that differ in the last place in Safari's engine, and an iPhone quietly using none of them). BROWSER=webkit runs it there
//   same: worked out here from nothing, they're the file's, for each of FITS_WHO (Ronnie; all: everybody): so no hold looks different, and a file left
//         behind by a change to the fitter shows. Only the holds the game works out itself (THE BOMB's): every gun's is solved beforehand (tools/hands, 2.31.550;
//         its spec says `goal`), which a phone can't do, so they aren't compared. If the file doesn't come, those guns are held as the game itself works it out: on the
//         gun and never empty, the old looser way, till the next load. `made` still checks it can do all of them.
//         The palm and the wrist where each puts them on the gun, in mm, and each finger joint's turn, in degrees
//   pick: the file's asked for the moment you pick somebody on the menu, not when the game's already loading (nothing waits for it)
//   hush: with no file at all, none is worked out while a round's being played (the hands are drawn the old way, never empty); at the round's end the
//         gun in your hands is done first, then the rest, and your own arms take over
//   round: a first-ever game's first round, upright phone, the processor slowed 4x (Chromium only): how many were worked out during it and the longest.
//         FITS_BOTH=1: without the file first, then with it, one after the other
// FITS_PART=keys,same,pick,hush,round  FITS_CHARS=ronnie,tommy  FITS_WHO=chloe,joe  FITS_SECS=90
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, sleep, checker, ROOT, BROWSER } from './lib/game.mjs';
const PARTS = (process.env.FITS_PART || 'keys,same,pick,hush,round').split(','), SECS = +(process.env.FITS_SECS || 90);
const CHARS = (process.env.FITS_CHARS || 'ronnie,tommy,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor,joe').split(',');
const WHO = process.env.FITS_WHO === 'all' ? CHARS : (process.env.FITS_WHO || 'ronnie').split(',').map(x => x.trim()).filter(Boolean), MM = 1, DEG = 1;
const FILE = (ch) => JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/fpfits/' + (!/rs_newbody=0/.test(process.env.RS_SS || '') && fs.existsSync(path.join(ROOT, 'assets/squad/fpfits/' + ch + '_body.json')) ? ch + '_body' : ch) + '.json'), 'utf8'));      // (RS_SS=rs_newbody=1: the new bodies' own)
// how far apart two fits hold a thing ([how deep, the thing's place against the hand (16, by columns: so the other way round for where the hand is on it, palmOn), 15 joints' turns (xyzw)]): the palm and the wrist (`hands`: js/fparms.js
// Body.nums, left then right: two lengths, the wrist, the palm, the hand's length), in mm, and the joint that's turned furthest from the other's, in degrees
export function apart(a, b, hands, S) {
  const o = S === 'L' ? 0 : 9, on = (f, p) => [0, 1, 2].map(c => [0, 1, 2].reduce((t, r) => t + f[1 + c * 4 + r] * (p[r] - f[13 + r]), 0)); let mm = 0, deg = 0;
  for (const i of [2, 5]) { const p = hands.slice(o + i, o + i + 3), x = on(a, p), y = on(b, p); mm = Math.max(mm, Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 1000); }
  for (let j = 0; j < 15; j++) { const x = a.slice(17 + j * 4, 21 + j * 4), y = b.slice(17 + j * 4, 21 + j * 4), n = Math.hypot(...x) * Math.hypot(...y); let d = 0; if (n) { const s = x.reduce((t, v, i) => t + v * y[i], 0) < 0 ? -1 : 1, e = Math.hypot(...x.map((v, i) => v - s * y[i])); d = 4 * Math.asin(Math.min(1, e / 2)) * 180 / Math.PI; } else if (Math.hypot(...x) !== Math.hypot(...y)) d = 180; deg = Math.max(deg, d); }
  return { at: on(a, hands.slice(o + 5, o + 8)), mm: Number.isFinite(mm) ? mm : 999, deg: Number.isFinite(deg) ? deg : 180 }; }
// (the background work given its turn at once: these pages aren't being timed)
const quick = () => { window.requestIdleCallback = (f) => setTimeout(() => f({ timeRemaining: () => 50 }), 0); };
// (in the page) no file, a round being played, the background work given its turns by hand: what's worked out, and what's drawn in your hands
const HUSH = async () => { const { fitStats: F } = await import('./js/fparms.js'), A = RS.fpArms, s = RS.director.snd, wait = (ms) => new Promise(r => setTimeout(r, ms));
  const turn = async (n) => { for (let i = 0; i < n; i++) { const L = window.__idle.splice(0); if (!L.length) await wait(60); for (const f of L) f({ timeRemaining: () => 50 }); } }, sim = (n) => { for (let i = 0; i < n; i++) { const me = s.mine(); if (me) me.hp = 1e6; RS.sim(1 / 30); } };
  const shown = () => { const U = s.vm && s.vm.userData, drawn = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return !!o; }; return { gun: !!U && drawn(U.g), old: !!U && !U.fpOn && drawn(U.rH), own: !!U && U.fpOn && A.root.visible }; };
  for (let i = 0; i < 3000 && !A.ok; i++) await wait(20);
  s.startT = 0; for (let i = 0; i < 900 && s.phase !== 'live'; i++) { if (s.phase === 'buy') { s.closePicker(); s.H.ends = s.clock; } sim(1); } s.H.ends = s.clock + 900; s.botsFrozen = true; sim(40);
  // (a long gun picked up in the middle of it: two holds to wait for)
  s.giveGun('monstor', undefined, undefined, true); s.my.drawEnd = 0; sim(10); const out = { phase: s.phase, ok: A.ok, gun: s.my.gun, before: F.made }; await turn(60); sim(10); await wait(1200); await turn(10); sim(10);
  out.live = { phase: s.phase, made: F.made - out.before, waiting: A.pending, ...shown() };
  const n0 = F.log.length; s.H.ends = s.clock; for (let i = 0; i < 90 && s.phase === 'live'; i++) sim(1); await wait(700); out.after = { phase: s.phase }; await turn(4); out.after.first = F.log.slice(n0).map(x => x[0]);
  for (let i = 0; i < 80 && F.made < 25; i++) { sim(1); await turn(1); if (s.phase === 'live') { s.H.ends = s.clock; } } out.after.made = F.made;
  for (let i = 0; i < 900 && !(s.phase === 'live' && s.vm && s.vm.userData.fpOn); i++) { if (s.phase === 'buy') { s.closePicker(); s.H.ends = s.clock; } if (s.phase === 'live') { s.H.ends = s.clock + 900; await wait(20); } sim(1); }
  sim(20); out.next = { phase: s.phase, ...shown() }; return out; };
// (in the page) somebody's arms, and every hold S&D asks for with them: how many, and where each came from
// (bat: GUN GAME's ping pong bat by itself, asked there: its own shape isn't in Search & Destroy. goal: the holds the game can't work out itself)
const ASK = async ([ch, bat]) => { await window.__fpShip(ch); const { fitStats } = await import('./js/fparms.js'), A = RS.fpArms, body = A.use(ch), wait = (ms) => new Promise(r => setTimeout(r, ms)); RS.net.char = ch; A.hush = null;      // (the game goes on asking for whoever you are; the round goes on too)
  for (let i = 0; i < 3000 && !body.ready && !body.failed; i++) await wait(20); if (!body.ready) return { ch, want: -1 };
  const s = RS.director.snd, L = bat ? s.fpHolds(['bat']).filter(x => x.grip.key.startsWith('sd:bat')) : s.fpHolds(); A.prefit(L);
  for (let i = 0; i < 3000 && !L.every(x => A.fitted(x.S, x.grip)); i++) await wait(20);
  // (the log keeps the last 400, and everybody's holds are more than that: emptied after each. What the game itself asked for meanwhile, a can on a table, isn't a gun)
  const keys = new Set(L.map(x => ch + '|' + x.S + '|' + x.grip.key)), log = fitStats.log.splice(0).filter(x => keys.has(x[0])), n = (h) => log.filter(x => x[1] === h).length; return { ch, goal: L.filter(x => x.grip.spec.goal).map(x => x.S + '|' + x.grip.key), want: L.length, file: n('file'), made: n('made'), kept: n('kept'), notForIt: fitStats.not, late: fitStats.late, who: log.filter(x => x[1] !== 'file').map(x => x[0]).slice(0, 4) }; };
async function round(b, ship) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  if (!ship) await p.addInitScript(() => { try { sessionStorage.setItem('rs_fpship', '0'); } catch (e) {} });
  const cdp = await p.context().newCDPSession(p);
  await startGame(p, { place: 'pub', mode: 'snd' });
  // (not drawn: a software drawing at a quarter of the speed took half a minute a frame, and no round ever started. The game's own work, a tick
  // every 33ms, its time capped as its own loop has it; every tick timed, by what the round was doing)
  await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; window.__t = []; let last = performance.now();
    window.__loop = setInterval(() => { const n = performance.now(), gap = n - last, d = Math.min(0.05, gap / 1000), me = s.mine && s.mine(); last = n; if (me) me.hp = 1e6; if (s.phase === 'buy') s.closePicker(); window.__t.push([s.phase, Math.round(gap), Math.round(n)]); if (d > 0) RS.sim(d, d); }, 33); });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const at = await p.evaluate(() => { RS.director.snd.startT = 0; window.__t.length = 0; return Math.round(performance.now()); });
  await sleep(SECS * 1000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const r = await p.evaluate(async (at) => { clearInterval(window.__loop); const F = (await import('./js/fparms.js')).fitStats, T = window.__t, out = { gun: RS.director.snd.my.gun };
    const phaseAt = (t) => { let ph = 'wait'; for (const x of T) { if (x[2] > t) break; ph = x[0]; } return ph; };
    for (const ph of ['buy', 'live']) { const g = T.filter(x => x[0] === ph).map(x => x[1]), z = g.slice().sort((a, b) => a - b), L = F.log.filter(x => x[2] >= at && phaseAt(x[2]) === ph), made = L.filter(x => x[1] === 'made');
      out[ph] = { ticks: g.length, usual: z[z.length >> 1] || 0, over300: g.filter(x => x > 300).length, longest: z[z.length - 1] || 0, holds: L.length, workedOut: made.length, longestHold: L.reduce((m, x) => Math.max(m, x[3]), 0) }; }
    return { ...out, all: { file: F.file, made: F.made, late: F.late, notForIt: F.not, gunsMade: F.log.filter(x => x[1] === 'made' && !x[0].includes('|food:')).length, who: F.log.filter(x => x[1] === 'made').map(x => x[0]).slice(0, 4) }, left: RS.fpArms.pending, phases: T.map(x => x[0]).filter((x, i, a) => x !== a[i - 1]).join('>') }; }, at);
  const errs = p.errors.slice(0, 3); await p.context().close(); return { r, errs };
}
export default async function () {
  const C = checker('fpfits'), b = await launch();
  try {
    if (PARTS.includes('keys')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(quick);
      await startGame(p, { place: 'pub', mode: 'snd' }); await p.evaluate(() => RS.renderer.setAnimationLoop(null)); let want = 0, file = 0;
      for (const ch of CHARS) { const r = await p.evaluate(ASK, [ch]); want += r.want; file += r.file; if (r.file !== r.want) console.log('  fpfits:', JSON.stringify(r));
        C.ok(r.want >= 20, `${ch}: only ${r.want} holds asked for`); C.ok(r.file === r.want && !r.made, `${ch}: ${r.file} of ${r.want} holds came from the file, ${r.made} worked out here (${r.notForIt} not for this one, ${r.late} late): ${(r.who || []).join(' ')}. Run tools/hands/fpfits.mjs if a gun, a hold or a model changed`); }
      await p.context().close(); const q = await newPage(b, { width: 390, height: 844, mobile: true }); await q.addInitScript(quick); await startGame(q, { place: 'pub', mode: 'gungame' }); await q.evaluate(() => RS.renderer.setAnimationLoop(null));
      for (const ch of CHARS) { const r = await q.evaluate(ASK, [ch, true]); want += r.want; file += r.file; C.ok(r.want === 1 && r.file === 1, `${ch}: GUN GAME's bat isn't held from the file: ${JSON.stringify(r)}. Run ONLY=bat node tools/hands/fpfits.mjs`); } p.errors.push(...q.errors); await q.context().close();
      console.log(`  fpfits: ${BROWSER}: ${file} of ${want} holds from the file, ${CHARS.length} people`); C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); }
    if (PARTS.includes('same')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(quick); await p.addInitScript(() => { globalThis.__FPFITS = []; try { sessionStorage.setItem('rs_fpship', '0'); } catch (e) {} });
      await startGame(p, { place: 'pub', mode: 'snd' }); await p.evaluate(() => RS.renderer.setAnimationLoop(null));
      for (const ch of WHO) { const r = await p.evaluate(ASK, [ch]), got = await p.evaluate((ch) => globalThis.__FPFITS.filter(e => e.ch === ch), ch), F = FILE(ch), L = [];
        const goal = new Set(r.goal), own = r.want - goal.size; for (const e of got) { const f = F.fits[e.k]; if (f && !goal.has(e.k)) L.push({ k: e.k, ...apart(f.f, e.f, e.hands, e.k[0]) }); }
        const off = L.filter(x => x.mm > MM || x.deg > DEG).sort((a, b) => b.mm - a.mm || b.deg - a.deg), top = (k) => L.reduce((m, x) => Math.max(m, x[k]), 0);
        console.log(`  fpfits: ${BROWSER}: same ${ch}: ${L.length} worked out here against the file's (${goal.size} more are solved beforehand, not compared): the hand ${top('mm').toFixed(2)}mm apart at most, a finger joint ${top('deg').toFixed(2)} degrees`);
        for (const x of off) console.log(`     ${ch} ${x.k}: the hand ${x.mm.toFixed(1)}mm apart, a joint ${x.deg.toFixed(1)} degrees`);
        C.ok(r.want >= 20 && r.made === r.want && own > 0 && L.length === own, `${ch}: with the file off, ${r.made} of ${r.want} were worked out here, ${L.length} of the game's own ${own} in the file`);
        C.ok(!off.length, `${ch}: ${off.length} of the file's holds aren't what the game works out (${off.slice(0, 5).map(x => `${x.k} ${x.mm.toFixed(1)}mm ${x.deg.toFixed(1)}deg`).join(', ')}). Run tools/hands/fpfits.mjs`); }
      C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    if (PARTS.includes('pick')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), asked = []; p.on('request', r => { const m = /fpfits\/(\w+)\.json/.exec(r.url()); if (m) asked.push(m[1]); });
      await p.goto('http://game.local/index.html', { timeout: 240000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.MenuCore && window.__fpShip, null, { timeout: 120000, polling: 300 });
      await p.evaluate(() => window.MenuCore.setChar('chloe')); for (let i = 0; i < 50 && !asked.includes('chloe'); i++) await sleep(100);
      console.log(`  fpfits: ${BROWSER}: asked for on the menu: ${asked.join(', ')}`); C.ok(asked.some(x => /^ronnie(_body)?$/.test(x)) && asked.some(x => /^chloe(_body)?$/.test(x)), `the menu asked for ${asked.join(', ') || 'nobody'}'s holds: Ronnie's as it opened and Chloe's as she's picked, expected`); await p.context().close(); }
    if (PARTS.includes('hush')) { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.addInitScript(() => { window.__idle = []; window.requestIdleCallback = (f) => { window.__idle.push(f); return 1; }; try { sessionStorage.setItem('rs_fpship', '0'); } catch (e) {} });
      await startGame(p, { place: 'pub', mode: 'snd' }); await p.evaluate(() => RS.renderer.setAnimationLoop(null)); const r = await p.evaluate(HUSH); console.log(`  fpfits: ${BROWSER}: no file, mid-round:`, JSON.stringify(r));
      C.ok(r.ok && r.phase === 'live' && r.live.phase === 'live' && r.gun === 'monstor', `no round to look at: ${JSON.stringify(r)}`); C.ok(r.live.made === 0, `${r.live.made} holds worked out while the round was being played`);
      C.ok(r.live.gun && r.live.old && !r.live.own, `waiting for its hold, the gun wasn't in the old hands: ${JSON.stringify(r.live)}`);
      // (both its holds, the right hand's and the left's, before any other gun's)
      const mine = r.after.first.map(k => k.includes('|sd:' + r.gun + ':')), n = mine.filter(Boolean).length; C.ok(n === 2 && mine.slice(0, n).every(Boolean), `at the round's end the gun in your hands (${r.gun}) wasn't first: ${r.after.first.join(' ')}`);
      C.ok(r.after.made >= 25, `only ${r.after.made} of 25 worked out once the round was over`); C.ok(r.next.gun && r.next.own && !r.next.old, `the next round, your own arms didn't hold it: ${JSON.stringify(r.next)}`);
      C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    if (PARTS.includes('round') && BROWSER === 'chromium') {
      // (the guns' and THE BOMB's: 27. What's lying about in the place, a crushed can, isn't in the file: it's worked out between rounds, and never in one: workedOut counts it too)
      for (const ship of process.env.FITS_BOTH === '1' ? [false, true] : [true]) { const { r, errs } = await round(b, ship); console.log(`  fpfits: first round ${ship ? 'WITH' : 'WITHOUT'} the file:`, JSON.stringify(r));
        C.ok(r.live.ticks > 100, `the round was hardly played: ${JSON.stringify(r)}`); C.ok(!r.live.workedOut, `${r.live.workedOut} holds worked out in the middle of the round`); if (ship) C.ok(!r.all.gunsMade && r.all.file >= 27, `a first-ever game worked out ${r.all.gunsMade} guns' holds itself (${r.all.file} from the file, ${r.all.late} late): ${r.all.who.join(', ')}`); C.ok(!errs.length, `page errors: ${errs.join(' | ')}`); } }
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
