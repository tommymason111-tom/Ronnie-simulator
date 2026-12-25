// SEARCH & DESTROY GIVES BACK WHAT IT HAS NO USE FOR (2026-12-23: the owner's iPhone closed the page in a match, no error: memory). There's no
// food in it and nobody grows, so the food's close-ups (js/foods.js restFood) and the belly's other looks (js/belly.js rest) are let go of
// as it starts, ~85MB. And they come back: the next game on the same page (the pub, whole squad) has every food's close-up, whole, the
// same as before to the last number, with bites taken out of it and none of anybody black, then S&D again. Upright phone, one page,
// no errors. And nothing else holds on to what was let go of (2026-12-24: a far shape stopped half made, the last game's food waiting for
// your hand's grip (js/fphand.js), and its half-bitten food waiting for its cut; 2026-12-25: every batch the last game's food was drawn in): the squad's left with a taco half eaten. SMEM= picks how far it goes: 1 (S&D), 2 (and the squad), 3 (and S&D again; the default)
import fs from 'fs'; import path from 'path';
import { launch, sleep, checker } from './lib/game.mjs';
import { phonePage, problems } from './lib/memsweep.mjs';
const UPTO = +(process.env.SMEM || 3), LIT = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'lib/lit.js'), 'utf8');
const AGAIN = [];      // (why the page would start again, if it does: main.js __memNet)
const play = async (p, mode) => { const t0 = Date.now(), m = await p.evaluate((md) => { MenuCore.setChar('ronnie'); MenuCore.setPick('pub', md); LobbyUI.act.start(); const m = window.__memLast || {}; return { why: window.__needReload || m.why || '', heap: m.heap, geo: m.geo, tex: m.tex, prog: m.prog }; }, mode).catch(e => ({ why: String(e).slice(0, 80) })); if (m.why) AGAIN.push(`${mode}: ${JSON.stringify(m)}`); if (process.env.SMEMLOG) console.log('   ', mode, JSON.stringify(m)); await p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 240000 });
  const ms = Date.now() - t0; await p.evaluate(() => { const b = document.getElementById('play-flat'); if (b) b.click(); }); await sleep(2500); return ms; };
const out = async (p) => { await p.evaluate(() => window.__gameExit('lobby')); await p.waitForFunction(() => !window.RS && document.querySelector('#start .screen.on'), null, { timeout: 60000 }); };
// (every close-up in the world and put away: how many kinds, are they whole, and a number that says exactly what they are)
const FOOD = async () => { const F = await import('./js/foods.js'), T = RS.THREE, items = RS.items, by = {};
  const sum = (g) => { let h = 2166136261; for (const k of Object.keys(g.attributes).sort()) { const a = g.attributes[k].array; if (!a || !a.length) return 'empty ' + k; const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); } return (h >>> 0) + ' x' + g.attributes.position.count; };
  const near = (it) => { let g = null; it.obj.traverse(o => { if (!g && o.isLOD && o.levels[0] && o.levels[0].object.geometry) g = o.levels[0].object.geometry; }); return g; };
  const kinds = ['waffle', 'icecream', 'cupcake', 'sausageroll', 'doughnut', 'taco', 'choc', 'kebab', 'hotdog', 'burrito', 'pizza', 'onionrings', 'pancakes', 'fries', 'nuggets', 'pasty', 'crisps', 'burger', 'churros', 'chicken', 'cookie'];
  const all = () => { const r = {}; for (const t of kinds) { const it = items.spawn(t, new T.Vector3(0, 1, 0)), g = near(it); r[t] = g ? sum(g) : 'no close-up'; items.remove(it); } return r; };
  // (the food's own models are let go of with the rest and fetched again when there's food about: both goes have them all)
  const N = await import('./js/newitems.js'), models = () => Promise.all([...new Set(kinds.flatMap(N.modelsOf))].map(N.load));
  await models(); const first = all(); F.pumpCuts(0.01); F.restFood(items); const { kept, begun } = F.closeUps(); await models(); const again = all();      // (let go of here and made again: the same?)
  // a burger with a bite out of it, as it's eaten
  const b = items.spawn('burger', new T.Vector3(0, 1, 0)), whole = near(b), n0 = whole.attributes.position.count; b.setBites(b.def.bites - 1); F.flushCuts(); const bit = near(b), n1 = bit.attributes.position.count; items.remove(b);
  const world = items.items.filter(i => !i.dead).map(near).filter(Boolean).filter(g => !(g.attributes.position && g.attributes.position.array && g.attributes.position.array.length)).length;
  return { first, again, kept, begun, bitten: bit !== whole && n1 > 0, n0, n1, world, about: items.items.length }; };
// (a taco with a bite out of it whose cut isn't made yet, and the game's left there and then)
const HALF = async () => { const F = await import('./js/foods.js'); F.restFood(RS.items); const t = RS.items.spawn('taco', new RS.THREE.Vector3(0, 1, 0)); t.setBites(t.def.bites - 2); };
// (FOOD's own litter, every close-up made twice over, swept up and read (main.js reads the heap every 4 seconds) before the game's left: 150MB+ of it
// not collected yet can look like a leak to the page, and it starts again)
const TIDY = async (p) => { const c = await p.context().newCDPSession(p); await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.collectGarbage'); await c.detach(); await sleep(4500); };
const HOLDS = async (p) => { const c = await p.context().newCDPSession(p); await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.collectGarbage'); await sleep(300); const h = await c.send('Runtime.getHeapUsage'); await c.detach();
  return { mb: Math.round(h.backingStorageSize / 1e6), ...(await p.evaluate(async () => { const F = await import('./js/foods.js'), B = RS.player.bellyModel; return { ...F.closeUps(), batches: [...RS.items.batches.values()].filter(b => b.im && !b.n).length, bites: F.biteCacheBytes().stages, belly: Object.keys(B.cache).length, on: !!(B.skin.geometry.attributes.position && B.tee.geometry.attributes.position), snd: !!RS.director.snd }; })) }; };
export default async () => {
  const C = checker('sndmemory'), b = await launch();
  try { const p = await phonePage(b, { dsf: 1 }); await p.addInitScript(() => { sessionStorage.setItem('rs_dev', '1'); localStorage.setItem('rs_uname', 'big_ron'); }); await p.addInitScript({ content: LIT }); let loads = 0; p.on('load', () => loads++);
    await p.goto('http://game.local/index.html'); await sleep(1500); await p.evaluate(() => document.querySelector('.playbtn').click()); await sleep(1200);
    const match = async (what) => { const ms = await play(p, 'snd'); await sleep(4000); const h = await HOLDS(p); console.log(`  sndmemory ${what}: loaded in ${(ms / 1000).toFixed(1)}s, arrays ${h.mb}MB, close-ups kept ${h.kept} (${h.alive} of ${h.gone} let go of still held by something), bitten ${h.bites}, belly looks ${h.belly}`);
      C.ok(h.snd, `${what}: Search & Destroy never started`); C.ok(h.kept === 0, `${what}: ${h.kept} foods' close-ups kept through a game with no food in it`); C.ok(h.gone >= 15, `${what}: only ${h.gone} close-ups were let go of`); C.ok(!h.alive, `${what}: ${h.alive} of the close-ups let go of are still held by something`); C.ok(!h.bites, `${what}: ${h.bites} bitten shapes kept`); C.ok(!h.begun, `${what}: a far shape half made, and its close-up with it`);
      C.ok(!h.batches, `${what}: ${h.batches} foods' shapes are still in the world and on the chip, with none of that food about`);
      C.ok(h.belly === 1 && h.on, `${what}: ${h.belly} of the belly's looks kept (only the one you've got)`); };
    await match('S&D, first game');
    if (UPTO > 1) { await out(p); const ms = await play(p, 'everyone'), black = await p.evaluate(() => { for (let i = 0; i < 20; i++) RS.sim(1 / 30); const L = __lit(); return { n: L.length, bad: __black().map(o => o.who) }; }), f = await p.evaluate(FOOD), kinds = Object.keys(f.first), bad = kinds.filter(k => !/ x\d+$/.test(f.first[k])), other = kinds.filter(k => f.first[k] !== f.again[k]);
      console.log(`  sndmemory whole squad after it: loaded in ${(ms / 1000).toFixed(1)}s, ${f.about} things about, ${kinds.length - bad.length} of ${kinds.length} close-ups whole, ${kinds.length - other.length} the same made again, burger ${f.n0} points, bitten ${f.n1}; ${black.n} people looked at`);
      C.ok(!bad.length, `whole squad after S&D: close-ups missing or empty: ${bad.map(k => k + ' ' + f.first[k]).join(', ')}`); C.ok(!f.begun, 'whole squad after S&D: a far shape still half made once the food was let go of'); C.ok(f.kept === 0 && !other.length, `made again, these aren't the same: ${other.join(', ')}`); C.ok(f.bitten, 'whole squad after S&D: a burger with a bite out of it is no different'); C.ok(!f.world, `whole squad after S&D: ${f.world} bits of food about with nothing in their shape`);
      C.ok(f.about > 10, `whole squad after S&D: only ${f.about} things about`); C.ok(black.n > 3 && !black.bad.length, `whole squad after S&D: BLACK: ${black.bad.join(', ')} (${black.n} looked at)`); if (process.env.SHOT_DIR) await p.screenshot({ path: process.env.SHOT_DIR + '/squad.png' }); }
    if (UPTO > 2) { await TIDY(p); await p.evaluate(HALF); await out(p); await match('S&D again'); const bad = await p.evaluate(() => __black().map(o => o.who)); C.ok(!bad.length, `S&D again: BLACK: ${bad.join(', ')}`); if (process.env.SHOT_DIR) await p.screenshot({ path: process.env.SHOT_DIR + '/snd.png' }); }
    C.ok(loads === 1, `the page started again (${loads} loads) ${AGAIN.join(' | ')}`); const e = problems(p); C.ok(!e.length, e.join(' | '));
  } finally { await b.close(); } return C.fails; };
