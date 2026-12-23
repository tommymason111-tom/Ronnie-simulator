// A PHONE THAT'S NEVER PLAYED DOESN'T STOP TO WORK OUT ITS HANDS (js/fparms.js `shipped`, 2026-12-23). Fitting your hands to every gun is half a second to a
// second each on a slow phone, twenty-odd of them, in its first round of Search & Destroy; now they come worked out (tools/hands/fpfits.mjs, assets/squad/fpfits).
//   keys: for everyone you can play, every hold Search & Destroy asks for comes from the file, none worked out here: in THIS browser (the danger: numbers
//         that differ in the last place in Safari's engine, and an iPhone quietly using none of them). BROWSER=webkit runs it there
//   same: Ronnie's, worked out here from nothing, are the file's (so no hold looks different, and a file left behind by a change to the fitter shows)
//   pick: the file's asked for the moment you pick somebody on the menu, not when the game's already loading (nothing waits for it)
//   hush: with no file at all, none is worked out while a round's being played (the hands are drawn the old way, never empty); at the round's end the
//         gun in your hands is done first, then the rest, and your own arms take over
//   round: a first-ever game's first round, upright phone, the processor slowed 4x (Chromium only): how many were worked out during it and the longest.
//         FITS_BOTH=1: without the file first, then with it, one after the other
// FITS_PART=keys,same,pick,hush,round  FITS_CHARS=ronnie,tommy  FITS_SECS=90
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, sleep, checker, ROOT, BROWSER } from './lib/game.mjs';
const PARTS = (process.env.FITS_PART || 'keys,same,pick,hush,round').split(','), SECS = +(process.env.FITS_SECS || 90);
const CHARS = (process.env.FITS_CHARS || 'ronnie,tommy,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor,joe').split(',');
const FILE = (ch) => JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/fpfits/' + ch + '.json'), 'utf8'));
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
const ASK = async (ch) => { await window.__fpShip(ch); const { fitStats } = await import('./js/fparms.js'), A = RS.fpArms, body = A.use(ch), wait = (ms) => new Promise(r => setTimeout(r, ms)); RS.net.char = ch; A.hush = null;      // (the game goes on asking for whoever you are; the round goes on too)
  for (let i = 0; i < 3000 && !body.ready && !body.failed; i++) await wait(20); if (!body.ready) return { ch, want: -1 };
  let L = []; const pre = A.prefit; A.prefit = function (l, f) { L = l.filter(x => x && x.grip); return pre.call(this, l, f); }; try { RS.director.snd.fpPrefit(); } finally { A.prefit = pre; }
  for (let i = 0; i < 3000 && !L.every(x => A.fitted(x.S, x.grip)); i++) await wait(20);
  const log = fitStats.log.filter(x => x[0].startsWith(ch + '|')), n = (h) => log.filter(x => x[1] === h).length; return { ch, want: L.length, file: n('file'), made: n('made'), kept: n('kept'), notForIt: fitStats.not, late: fitStats.late, who: log.filter(x => x[1] !== 'file').map(x => x[0]).slice(0, 4) }; };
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
    return { ...out, all: { file: F.file, made: F.made, late: F.late, notForIt: F.not }, left: RS.fpArms.pending, phases: T.map(x => x[0]).filter((x, i, a) => x !== a[i - 1]).join('>') }; }, at);
  const errs = p.errors.slice(0, 3); await p.context().close(); return { r, errs };
}
export default async function () {
  const C = checker('fpfits'), b = await launch();
  try {
    if (PARTS.includes('keys')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(quick);
      await startGame(p, { place: 'pub', mode: 'snd' }); await p.evaluate(() => RS.renderer.setAnimationLoop(null)); let want = 0, file = 0;
      for (const ch of CHARS) { const r = await p.evaluate(ASK, ch); want += r.want; file += r.file; if (r.file !== r.want) console.log('  fpfits:', JSON.stringify(r));
        C.ok(r.want >= 20, `${ch}: only ${r.want} holds asked for`); C.ok(r.file === r.want && !r.made, `${ch}: ${r.file} of ${r.want} holds came from the file, ${r.made} worked out here (${r.notForIt} not for this one, ${r.late} late): ${(r.who || []).join(' ')}. Run tools/hands/fpfits.mjs if a gun, a hold or a model changed`); }
      console.log(`  fpfits: ${BROWSER}: ${file} of ${want} holds from the file, ${CHARS.length} people`); C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    if (PARTS.includes('same')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(quick); await p.addInitScript(() => { globalThis.__FPFITS = []; try { sessionStorage.setItem('rs_fpship', '0'); } catch (e) {} });
      await startGame(p, { place: 'pub', mode: 'snd' }); await p.evaluate(() => RS.renderer.setAnimationLoop(null)); const r = await p.evaluate(ASK, 'ronnie'), got = await p.evaluate(() => globalThis.__FPFITS.filter(e => e.ch === 'ronnie')), F = FILE('ronnie');
      let move = 0, turn = 0, n = 0; for (const e of got) { const f = F.fits[e.k]; if (!f) continue; n++; for (let i = 0; i < 77; i++) { const d = Math.abs(f.f[i] - e.f[i]); if (i >= 13 && i <= 15) move = Math.max(move, d); else if (i) turn = Math.max(turn, d); } }
      console.log(`  fpfits: ${BROWSER}: ${n} of ${r.want} worked out here against the file's: the hand ${(move * 1000).toFixed(1)}mm apart at most, the joints ${turn.toFixed(4)}`);
      C.ok(r.made === r.want && n === r.want, `with the file off, ${r.made} of ${r.want} were worked out here, ${n} of them in the file`);
      if (BROWSER === 'chromium') C.ok(move <= 0.0005 && turn <= 0.005, `the file's holds aren't the game's own any more: the hand ${(move * 1000).toFixed(1)}mm off, the joints ${turn.toFixed(4)}. Run tools/hands/fpfits.mjs`); await p.context().close(); }
    if (PARTS.includes('pick')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), asked = []; p.on('request', r => { const m = /fpfits\/(\w+)\.json/.exec(r.url()); if (m) asked.push(m[1]); });
      await p.goto('http://game.local/index.html', { timeout: 240000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.MenuCore && window.__fpShip, null, { timeout: 120000, polling: 300 });
      await p.evaluate(() => window.MenuCore.setChar('chloe')); for (let i = 0; i < 50 && !asked.includes('chloe'); i++) await sleep(100);
      console.log(`  fpfits: ${BROWSER}: asked for on the menu: ${asked.join(', ')}`); C.ok(asked.includes('ronnie') && asked.includes('chloe'), `the menu asked for ${asked.join(', ') || 'nobody'}'s holds: Ronnie's as it opened and Chloe's as she's picked, expected`); await p.context().close(); }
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
      for (const ship of process.env.FITS_BOTH === '1' ? [false, true] : [true]) { const { r, errs } = await round(b, ship); console.log(`  fpfits: first round ${ship ? 'WITH' : 'WITHOUT'} the file:`, JSON.stringify(r));
        C.ok(r.live.ticks > 100, `the round was hardly played: ${JSON.stringify(r)}`); C.ok(!r.live.workedOut, `${r.live.workedOut} holds worked out in the middle of the round`); if (ship) C.ok(!r.all.made && r.all.file === 25, `a first-ever game worked out ${r.all.made} holds itself (${r.all.file} from the file, ${r.all.late} late)`); C.ok(!errs.length, `page errors: ${errs.join(' | ')}`); } }
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
