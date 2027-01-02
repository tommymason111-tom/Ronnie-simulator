// HOW EVERYBODY'S HANDS HOLD EVERY GUN, WORKED OUT BEFOREHAND (js/fparms.js `shipped`): runs the game, has it fit each person's own hands to
// THE BOMB and every gun in Search & Destroy the way it does on a phone that's never played, and keeps exactly what it worked out (the same
// numbers it would keep on that phone), a file a person: assets/squad/fpfits/<who>.json { fmt, url, hands, fits: { 'R|<grip>': { s: the hold, t: the shape, f: the fit } } }
//   node tools/hands/fpfits.mjs [who,who]
//   (the new bodies' hands, js/bodies.js: <who>_body.json. NEWBODY=0: the old ones', <who>.json)
//   ONLY=bat node tools/hands/fpfits.mjs      (always after the rest: just these, added to the files that are there: GUN GAME's ping pong bat, js/gunbat.js, came after the guns)
// Again after a change to a gun, to its hold (js/sndguns.js fpGrips), to the fitter (js/grips.js) or to anybody's hands: till then the game sees
// the file isn't for them and fits its own, and tests/fpfits.test.mjs says so. The food guns (a setting) aren't in it: fitted on the phone, as ever.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'assets/squad/fpfits');
const { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
const chars = (process.argv[2] || 'tommy,ronnie,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor,joe').split(',');
const NB = process.env.NEWBODY !== '0', fileOf = (ch) => path.join(DIR, ch + (NB ? '_body' : '') + '.json'), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, BAT = !!ONLY && ONLY.every(x => x === 'bat'), b = await launch(); let bad = 0;
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await p.addInitScript((nb) => { try { sessionStorage.setItem('rs_newbody', nb); } catch (e) {} }, NB ? '1' : '0');
  await p.addInitScript(() => { globalThis.__FPFITS = []; try { sessionStorage.setItem('rs_fpship', '0'); localStorage.removeItem('rs_fpfits1'); } catch (e) {} window.requestIdleCallback = (f) => setTimeout(() => f({ timeRemaining: () => 50 }), 0); });
  // (the guns' holds solved beforehand: tools/hands/solve.mjs, `HOLDS=<its file>`: everything it has, by person, hand and hold; the rest are fitted as ever)
  if (process.env.HOLDS) await p.addInitScript((h) => { globalThis.__HOLDS = h; }, JSON.parse(fs.readFileSync(process.env.HOLDS, 'utf8')));
  p.on('console', m => { if (/fparms/.test(m.text())) console.log('  ', m.text().slice(0, 300)); });
  await startGame(p, { place: 'pub', mode: BAT ? 'gungame' : 'snd' });      // (the ping pong bat's own shape is only there in GUN GAME: in Search & Destroy its hold was made round a stand-in, and turned down by the game)
  await p.evaluate(() => RS.renderer.setAnimationLoop(null));
  fs.mkdirSync(DIR, { recursive: true });
  for (const ch of chars) {
    const r = await p.evaluate(async ([ch, only]) => { const A = RS.fpArms, body = A.use(ch), wait = (ms) => new Promise(r => setTimeout(r, ms)); RS.net.char = ch; A.hush = null;      // (the game goes on asking for whoever you are; the round goes on too, and none's worked out in one)
      for (let i = 0; i < 1500 && !body.ready && !body.failed; i++) await wait(20); if (!body.ready) return { n: 0, want: -1, out: [] };
      const s = RS.director.snd, L = only ? s.fpHolds(only).filter(x => x.grip.key.startsWith('sd:')) : s.fpHolds(); A.__list = L; A.prefit(L, true); const K = new Set(L.map(x => x.S + '|' + x.grip.key)), want = K.size;
      for (let i = 0; i < 6000 && !A.__list.every(x => A.fitted(x.S, x.grip)); i++) await wait(20);
      return { want, left: A.__list.filter(x => !A.fitted(x.S, x.grip)).length, out: globalThis.__FPFITS.filter(e => e.ch === ch && K.has(e.k)) }; }, [ch, ONLY]);
    if (r.out.length !== r.want) { bad++; console.log(ch, 'NOT ALL FITTED:', r.out.length, 'of', r.want, 'still waiting', r.left); if (!r.out.length) continue; }
    const e0 = r.out[0], old = ONLY ? JSON.parse(fs.readFileSync(fileOf(ch), 'utf8')) : null, fits = old ? old.fits : {}; if (old && (old.url !== e0.url || JSON.stringify(old.hands) !== JSON.stringify(e0.hands))) { bad++; console.log(ch, 'has other hands than when the rest were made: do them all again, without ONLY'); continue; }
    for (const e of r.out) fits[e.k] = { s: e.s, t: e.t, f: e.f };
    const f = fileOf(ch); fs.writeFileSync(f, JSON.stringify({ fmt: 1, url: e0.url, hands: e0.hands, fits }) + '\n');
    console.log(ch, r.out.length, 'holds', fs.statSync(f).size, 'bytes');
  }
  if (p.errors.length) { bad++; console.log('page errors', p.errors.slice(0, 3)); }
} finally { await b.close(); }
process.exit(bad ? 1 : 0);
