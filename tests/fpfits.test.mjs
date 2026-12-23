// A PHONE THAT'S NEVER PLAYED DOESN'T STOP TO WORK OUT ITS HANDS (js/fparms.js `shipped`, 2026-12-23). Fitting your hands to every gun is half a second to a
// second each on a slow phone, twenty-odd of them, in its first round of Search & Destroy; now they come worked out (tools/hands/fpfits.mjs, assets/squad/fpfits).
//   keys: for everyone you can play, every hold Search & Destroy asks for comes from the file, none worked out here: in THIS browser (the danger: numbers
//         that differ in the last place in Safari's engine, and an iPhone quietly using none of them). BROWSER=webkit runs it there
//   same: Ronnie's, worked out here from nothing, are the file's (so no hold looks different, and a file left behind by a change to the fitter shows)
//   pick: the file's asked for the moment you pick somebody on the menu, not when the game's already loading (nothing waits for it)
//   round: a first-ever game's first round, upright phone, the processor slowed 4x (Chromium only): how many were worked out during it and the longest.
//         FITS_BOTH=1: without the file first, then with it, one after the other
// FITS_PART=keys,same,pick,round  FITS_CHARS=ronnie,tommy  FITS_SECS=60
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, sleep, checker, ROOT, BROWSER } from './lib/game.mjs';
const PARTS = (process.env.FITS_PART || 'keys,same,pick,round').split(','), SECS = +(process.env.FITS_SECS || 60);
const CHARS = (process.env.FITS_CHARS || 'ronnie,tommy,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor,joe').split(',');
const FILE = (ch) => JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/fpfits/' + ch + '.json'), 'utf8'));
// (the background work given its turn at once: these pages aren't being timed)
const quick = () => { window.requestIdleCallback = (f) => setTimeout(() => f({ timeRemaining: () => 50 }), 0); };
// (in the page) somebody's arms, and every hold S&D asks for with them: how many, and where each came from
const ASK = async (ch) => { await window.__fpShip(ch); const { fitStats } = await import('./js/fparms.js'), A = RS.fpArms, body = A.use(ch), wait = (ms) => new Promise(r => setTimeout(r, ms)); RS.net.char = ch;      // (the game goes on asking for whoever you are)
  for (let i = 0; i < 3000 && !body.ready && !body.failed; i++) await wait(20); if (!body.ready) return { ch, want: -1 };
  let L = []; const pre = A.prefit; A.prefit = function (l, f) { L = l.filter(x => x && x.grip); return pre.call(this, l, f); }; try { RS.director.snd.fpPrefit(); } finally { A.prefit = pre; }
  for (let i = 0; i < 3000 && !L.every(x => A.fitted(x.S, x.grip)); i++) await wait(20);
  const log = fitStats.log.filter(x => x[0].startsWith(ch + '|')), n = (h) => log.filter(x => x[1] === h).length; return { ch, want: L.length, file: n('file'), made: n('made'), kept: n('kept'), notForIt: fitStats.not, late: fitStats.late, who: log.filter(x => x[1] !== 'file').map(x => x[0]).slice(0, 4) }; };
async function round(b, ship) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  if (!ship) await p.addInitScript(() => { try { sessionStorage.setItem('rs_fpship', '0'); } catch (e) {} });
  const cdp = await p.context().newCDPSession(p);
  await startGame(p, { place: 'pub', mode: 'snd' });
  // (drawn small: a software drawing of the whole screen would hide what's being timed)
  await p.evaluate(() => { RS.renderer.setPixelRatio(0.25); RS.renderer.setPixelRatio = () => {}; const s = RS.director.snd; window.__g = []; window.__ph = []; let l = performance.now(), ph = '';
    const f = () => { const t = performance.now(), me = s.mine && s.mine(); if (me) me.hp = 1e6; if (s.phase !== ph) { ph = s.phase; window.__ph.push([Math.round(t), ph]); } if (t - l > 300) window.__g.push([Math.round(l), Math.round(t - l)]); l = t; window.__raf = requestAnimationFrame(f); }; f(); });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const at = await p.evaluate(() => { const s = RS.director.snd; s.startT = 0; if (s.closePicker) s.closePicker(); return Math.round(performance.now()); });
  await sleep(SECS * 1000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const r = await p.evaluate(async (at) => { const { fitStats: F } = await import('./js/fparms.js'), L = F.log.filter(x => x[2] >= at), made = L.filter(x => x[1] === 'made'), top = (a) => a.reduce((m, x) => Math.max(m, x), 0);
    return { all: { file: F.file, made: F.made, late: F.late, notForIt: F.not }, inRound: { asked: L.length, made: made.length, over100: L.filter(x => x[3] > 100).length, longest: top(L.map(x => x[3])) }, before: F.log.length - L.length, longestFrame: top(window.__g.filter(x => x[0] >= at).map(x => x[1])), framesOver500: window.__g.filter(x => x[0] >= at && x[1] > 500).length, phases: window.__ph.map(x => x[1]).join('>'), left: RS.fpArms.pending }; }, at);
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
    if (PARTS.includes('round') && BROWSER === 'chromium') {
      for (const ship of process.env.FITS_BOTH === '1' ? [false, true] : [true]) { const { r, errs } = await round(b, ship); console.log(`  fpfits: first round ${ship ? 'WITH' : 'WITHOUT'} the file:`, JSON.stringify(r));
        C.ok(/live/.test(r.phases), `the round never went live: ${r.phases}`); if (ship) C.ok(!r.all.made && r.all.file >= 20, `a first-ever game worked out ${r.all.made} holds itself (${r.all.file} from the file, ${r.all.late} late)`); C.ok(!errs.length, `page errors: ${errs.join(' | ')}`); } }
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
