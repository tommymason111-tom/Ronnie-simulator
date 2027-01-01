// HOW THE BOTS PLAY, IN NUMBERS: a match left to them (you stood out of it), on the fake clock, nothing drawn.
//   PLACE=pub MODE=snd|gungame SECS=240 (game seconds) SEED=7 ROOT=<another copy>   node tools/shooters/measure.mjs
import fs from 'fs'; import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
const E = process.env, HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = E.ROOT || path.resolve(HERE, '../..'); E.RS_SEED = E.SEED || '7';
const G = await import(pathToFileURL(path.join(ROOT, 'tests/lib/game.mjs')).href), t0 = Date.now(), b = await G.launch(), p = await G.newPage(b, { width: 390, height: 844, mobile: true });
try { await G.startGame(p, { place: E.PLACE || 'pub', mode: E.MODE || 'snd' }); await p.evaluate(fs.readFileSync(path.join(HERE, 'page.js'), 'utf8')); await p.evaluate(() => S.ready()); await G.everybodyDrawn(p); const t1 = Date.now();
  if (E.DUELS) { await p.evaluate(() => S.live()); const out = []; for (const a of E.DUELS.split(',')) { const [g, d, w] = a.split(':'); out.push(await p.evaluate(([g, d, w, n]) => S.duels(g, d, w, n), [g, +d, +w, +(E.N || 15)])); } console.log(E.ROOT ? 'BEFORE' : 'now', out.map(o => `${o.gun} ${o.dist}m ${o.walk ? 'walking' : 'stood'}: opens ${o.opens}s, down ${o.down}s (mean ${o.downAvg})${E.SAY ? JSON.stringify(o) : ""}`).join('\n   '), p.errors.slice(0, 2).join('|')); }
  else { await p.evaluate(() => S.measure(0)); let R; const secs = +(E.SECS || 240); for (let i = 0; i < secs / 10; i++) { R = await p.evaluate(() => S.measure(10)); if (Date.now() - t0 > (+(E.MAX_S || 80)) * 1000) break; }
  console.log(`${E.PLACE || 'pub'} ${E.MODE || 'snd'} ${E.ROOT ? 'BEFORE' : 'now'} (load ${((t1 - t0) / 1000).toFixed(0)}s, ${((Date.now() - t1) / 1000).toFixed(0)}s)`, JSON.stringify(R), p.errors.slice(0, 3).join(' | ')); }
} finally { await b.close(); }
