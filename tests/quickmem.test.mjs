// THE QUICK MEMORY AND DRAWING CHECK (the owner, 2026-12-23): one question, one map, one mode, under 90 seconds, on your own
// machine. A phone made to look like an iPhone (lib/memsweep.mjs), in a real room with fake players. SIMULATED: MB, draw calls and
// triangles are what count here, never frames per second.
//   QM=load     the peak of every loading step, 2 players (you and one more)
//   QM=players  the room filled up in the game, MB added per player: FAKES=2,20 (two counts keep it under 90 seconds: 2,10 / 2,20 / 2,50). (Over 20 is a test's room only: this test's own copy of
//               the room server and of three lines of the game let them in. The live limit stays 20)
//   QM=repeat   the same game three times on one page: what the third holds that the second didn't
//   QM=frame    draw calls and triangles in one frame, counted at WebGL itself (lib/glcount.js), looking four ways from the start, then from
//               the worst spots found in each place (WORST below: PLACES=pub, shop, garden, restaurant (Date Night, on your own)). The same people, food and
//               spots each time (RS_SEED, 7). Calls: what the page asks for; runs: what the chip is asked for (a multi-draw's pieces, one by one)
//   QM=tex      every picture on the graphics chip once settled: whose it is, size, format, MB (all of them in tests/results/quickmem-tex.json, TOP=n printed, 40)
//   QM=meter    the meter itself: the clean-up's empty pieces aren't counted, a real 300MB is (and is over the leak limit)
// PLACES=pub MODES=roam pick the map and the mode (the first of each). Nothing's measured until every body is built.
// LIMITS below are the numbers reached: a change that goes over one fails.
import fs from 'fs'; import os from 'os'; import path from 'path';
import { launch, phonePage, meter, sleep, parts, MB, MiB, problems, testRoom } from './lib/memsweep.mjs';
import { checker, ROOT } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { pickGame, tapIn } from './lib/room.mjs';
const PARTS = (process.env.QM || 'load').split(','), PLACE = (process.env.PLACES || 'pub').split(',')[0], MODE = (process.env.MODES || 'roam').split(',')[0], FAKES = (process.env.FAKES || '2,20').split(',').map(Number), BIG = Math.max(...FAKES) > 19;
// The pub's free roam, as reached (they only go down). tab: MiB of the tab's private memory at its peak; held: MB of everything counted once
// settled, graphics memory in it; perPlayer: MB; again: MB (five games in a row read 1011, 973, 1001, 1019, 967: 25 either way is only when
// the browser sweeps, 2026-12-23); the frame's: FRAME
const L = (k, n) => +(process.env['LIM_' + k] || n), LIMITS = { tab: L('TAB', 1200), held: L('HELD', 1010), perPlayer: L('PER', 18), again: L('AGAIN', 60) };      // (2.31.484: 1135, 975, 14.8, -)
// one frame: [calls, runs, triangles], the most of the four views from the start, and of those and the worst spots
const FRAME = { pub: { start: [150, 200, 0.75e6], worst: [440, 610, 2.3e6] }, shop: { start: [340, 380, 1.75e6], worst: [430, 480, 2.5e6] }, garden: { start: [340, 390, 5.6e6], worst: [340, 390, 5.6e6] }, restaurant: { start: [150, 150, 1.4e6], worst: [150, 180, 2.1e6] } };      // (what's behind a wall isn't drawn, js/levels/walls.js: a patch with gaps is one call in several runs, so the runs can be more than they were with far fewer triangles)
// the worst views there are (2026-12-24: ~30 spots each, 6 ways round), eye at your height: [what, x, z, which way (radians)]
const WORST = { pub: [['pub outside', -27.3, -9.1, 4.189], ['pub garden, looking in', 0, 18.2, 0]], shop: [['Lidl, most triangles', 8.3, 9.4, 1.047], ['Lidl, most draws', -16.6, -13, 4.189]],
  garden: [["Lewis's house", 2.35, 8.25, 0]], restaurant: [['restaurant, across', -10.9, 6.1, 5.236], ['restaurant, corner', 8.3, 7.6, 1.047]] };
const GLC = fs.readFileSync(ROOT + '/tests/lib/glcount.js', 'utf8'), t0 = Date.now(), log = (...a) => console.log('  quickmem', ((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
const out = {}; const save = () => { try { fs.mkdirSync(ROOT + '/tests/results', { recursive: true }); fs.writeFileSync(ROOT + `/tests/results/quickmem-${PARTS.join('-')}.json`, JSON.stringify(out, null, 1)); } catch (e) {} };
// a line changed in this test's own copy, and it has to be there to change
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('quickmem: the player limit has moved: ' + a); return s.replace(a, b); };
const bigServer = () => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rs-big-')), 'worker.js'); fs.writeFileSync(f, swap(fs.readFileSync(ROOT + '/server/worker.js', 'utf8'), 'const MAX_PLAYERS = 20;', 'const MAX_PLAYERS = 64;')); return f; };
const bigPage = async (p) => { for (const [f, a, b] of [['js/fakeplayers.js', 'Math.min(19, k | 0)', 'Math.min(60, k | 0)'], ['js/main.js', "Math.min(net.max || 20, roomNum('max'))", '64']]) { const body = swap(fs.readFileSync(ROOT + '/' + f, 'utf8'), a, b); await p.route((u) => u.pathname === '/' + f, (r) => r.fulfill({ contentType: 'application/javascript', body })); } };
// every body there is: the map's own people, and one for each player in the room
const built = (n) => (p) => p.waitForFunction((n) => { if (RS.director.fives) return RS.director.fives.drawn !== false; /* (a match has its own people: the room's bodies aren't put together) */ const q = [...RS.net.players.values()], up = (c) => !!(c && c.rag && c.rag.mesh); return q.length >= n && q.every(x => x.avatar && up(x.avatar.c)) && [...RS.bodySpace.chars()].every(up); }, n, { timeout: 60000, polling: 300 });
// drawing on a test machine is slow and holds nothing up in memory: the picture's drawn a couple of times a second, less if each takes long, the game's own clock runs on
const slowDraw = (p) => p.evaluate(() => { RS.renderer.setAnimationLoop(null); if (!window.__qmT) { const go = () => { if (RS.squeezing) { window.__qmT = setTimeout(go, 100); return; }      /* (nothing's drawn till the level's pictures are done: main.js) */ const a = performance.now(); try { RS.draw(); } catch (e) { console.error('quickmem draw', e); } window.__qmT = setTimeout(go, Math.max(500, 3 * (performance.now() - a))); }; window.__qmT = setTimeout(go, 500); } });
// what's really kept: swept up until a sweep finds nothing more (an old game's things hang on for a sweep or two: 46MB of them read as a leak)
const settle = async (m) => { let s = await m.settled(); for (let k = 0; k < 4; k++) { const z = await m.settled(); if (!z) break; const d = s.est - z.est; s = z; if (Math.abs(d) < 2e6) break; } return s; };
const bodies = (p) => p.evaluate(() => RS.bodySpace.chars().size);

async function load(C, b, host) {
  const p = await testRoom(b, host, 1, (p) => p.addInitScript(() => { window.__castNow = false; })), m = await meter(b, p); m.watch(); await m.mark(); await m.churnStart();
  await pickGame(p, PLACE, MODE); await tapIn(p); log('in the game'); await slowDraw(p); const ch = await m.churnStop();
  // (the squad comes in as it does for a player, a few ms a frame after the game's begun: everybody in before anything's added up)
  await p.evaluate(async () => { const D = RS.director, t0 = performance.now(), L = () => D.late && (D.late.left.length || D.late.c); while (L() && performance.now() - t0 < 60000) { RS.sim(0.3, 1 / 30); await new Promise(r => setTimeout(r, 30)); } }); await built(1)(p); const w = await m.window(), n = await bodies(p); await m.stop(); const s = await settle(m);
  for (const [k, v] of Object.entries(w.steps)) log(`step ${k}: tab ${MiB(v.tab)}MB, held ${MB(v.est)}MB (arrays ${MB(v.ab)}, js ${MB(v.js)}, gpu ${MB(v.gpu)}, canvas ${MB(v.cv)})`);
  log(`LOAD ${PLACE}/${MODE}: tab peak ${MiB(w.tab)}MB, held peak ${parts(w.peak)}, throwaway ${(ch.bytes / 1e9).toFixed(1)}GB (${ch.top})`);
  log(`SETTLED, ${n} bodies: held ${MB(s.est)}MB (js ${MB(s.js)}, dom ${MB(s.emb)}, arrays ${MB(s.ab)}, textures ${MB(s.tex)}, shapes ${MB(s.buf)}, canvas ${MB(s.cv)}, pics ${MB(s.bm)}, sound ${MB(s.au)}), tab ${MiB(s.anon)}MB`);
  log('pictures squeezed on the chip (js/astc.js; software drawing, in a hurry): ' + await p.evaluate(async () => Object.entries((await import('./js/astc.js')).MADE.by).map(([k, m]) => `${k} ${m.n}, ${m.blocks} blocks, ${Math.round(m.ms)}ms`).join('; ')));
  out.load = { tab: MiB(w.tab), held: MB(w.peak.est), churnGB: +(ch.bytes / 1e9).toFixed(2), steps: w.steps, settled: s, bodies: n, skipped: m.skipped() };
  C.ok(MiB(w.tab) <= LIMITS.tab, `load: the tab's private memory peaked at ${MiB(w.tab)}MB (limit ${LIMITS.tab})`); C.ok(MB(s.est) <= LIMITS.held, `load: ${MB(s.est)}MB held once settled (limit ${LIMITS.held})`); return p;
}
async function players(C, b, host) {
  const p = await testRoom(b, host, FAKES[0], BIG ? bigPage : null), m = await meter(b, p); await pickGame(p, PLACE, MODE); await tapIn(p); await slowDraw(p); const rows = []; log('in the game');
  for (const n of FAKES) { await p.evaluate((n) => { window.__fakes.set(n); }, n);
    try { await built(n)(p); } catch (e) { const g = await p.evaluate(() => [RS.net.players.size, [...RS.net.players.values()].filter(x => x.avatar && x.avatar.c && x.avatar.c.rag && x.avatar.c.rag.mesh).length]); C.ok(false, `players: ${n} asked for, ${g[0]} came, ${g[1]} have a body`); break; }
    const s = await settle(m), k = await bodies(p); rows.push({ n, bodies: k, held: MB(s.est), tab: MiB(s.anon), js: MB(s.js), ab: MB(s.ab), tex: MB(s.tex), buf: MB(s.buf) }); const a = rows[rows.length - 2], z = rows[rows.length - 1];
    if (a) z.per = +((z.held - a.held) / (z.n - a.n)).toFixed(1); log(`${n} fake players (${k} bodies): held ${z.held}MB (js ${z.js}, arrays ${z.ab}, textures ${z.tex}, shapes ${z.buf}), tab ${z.tab}MB${a ? `, ${z.per}MB for each one more` : ''}`); if (a) C.ok(z.per <= LIMITS.perPlayer, `players: ${z.per}MB for each player past ${a.n} (limit ${LIMITS.perPlayer})`); }
  out.players = rows; return p;
}
async function repeat(C, b, host) {
  const p = await testRoom(b, host, 1), m = await meter(b, p); await pickGame(p, PLACE, MODE); await tapIn(p); await slowDraw(p); const rows = [], leak = +(process.env.LEAK_MB || 0); log('game 1 on');      // (LEAK_MB=300: a real leak put in the third game, which must fail)
  for (let i = 1; i <= 3; i++) { if (i > 1) await p.evaluate((md) => { RS.newGame(md); }, MODE); await built(1)(p); await p.evaluate(() => { RS.sim(3, 1 / 30); }); if (i === 1) continue;      // (the first fills the caches: not weighed)
    if (leak && i === 3) await p.evaluate((n) => { window.leak = []; for (let k = 0; k < n; k++) leak.push(new Uint8Array(1e6).fill(k + 1)); }, leak);
    const s = await settle(m); rows.push(s); log(`game ${i}: held ${MB(s.est)}MB (js ${MB(s.js)}, arrays ${MB(s.ab)}, gpu ${MB(s.gpu)}), tab ${MiB(s.anon)}MB, nodes ${s.nodes}, listeners ${s.listeners}`); }
  const d = MB(rows[1].est - rows[0].est); log(`game 3 holds ${d}MB more than game 2`); C.ok(d <= LIMITS.again, `repeat: the third game holds ${d}MB more than the second (limit ${LIMITS.again})`); out.repeat = rows; return p;
}
async function frame(C, b, host) {
  process.env.RS_SEED = process.env.RS_SEED || '7'; const SOLO = PLACE === 'restaurant'; let p;
  if (SOLO) { p = await phonePage(b); await p.addInitScript({ content: GLC }); await p.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} }); await p.goto('http://game.local/index.html?go=1&place=restaurant&mode=date', { timeout: 80000 });
    await p.waitForFunction(() => document.body.classList.contains('ready') && window.RS, null, { timeout: 80000, polling: 300 }); await p.evaluate(() => { const q = document.querySelector('#play-flat'); if (q) q.click(); }); await sleep(1500); await built(0)(p); }
  else { p = await testRoom(b, host, 1, (p) => p.addInitScript({ content: GLC })); await pickGame(p, PLACE, MODE); await tapIn(p); await built(1)(p); }
  const r = await p.evaluate(async (worst) => { RS.renderer.setAnimationLoop(null); __glc.watch(RS); const st = RS.room.start, rig = RS.player.rig, v = [], one = (o) => { RS.draw(); const l = []; for (let k = 0; k < 3; k++) { __glc.start(); RS.draw(); l.push(__glc.stop()); } l.sort((a, b) => a.calls - b.calls); v.push({ ...o, ...l[1] }); };
    RS.draw(); await new Promise(r => setTimeout(r, 1500)); RS.draw();
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { rig.rotation.y = yaw; one({ yaw: +yaw.toFixed(2) }); }
    for (const [name, x, z, yaw] of worst) { rig.position.set(x, RS.room.floorAt ? RS.room.floorAt(x, z) || 0 : 0, z); rig.rotation.y = yaw; RS.draw(); one({ yaw, name }); }
    return { v, at: [st.x, st.z], quality: RS.quality && RS.quality.state, pr: RS.renderer.getPixelRatio(), size: RS.renderer.domElement.width + 'x' + RS.renderer.domElement.height }; }, WORST[PLACE] || []);
  const say = (x) => `${x.calls} draws${x.runs !== x.calls ? ` (${x.runs} runs)` : ''}, ${(x.tris / 1e6).toFixed(2)}M triangles`;
  for (const x of r.v) log(`${x.name || 'start, looking ' + x.yaw}: ${say(x)}  ` + Object.entries(x.by).map(([k, [c, t]]) => `${k} ${c}/${Math.round(t / 1e3)}k`).join(', '));
  const top = (l) => ({ ...l.slice().sort((a, z) => z.tris - a.tris)[0], calls: Math.max(...l.map(x => x.calls)), runs: Math.max(...l.map(x => x.runs)) }), S = r.v.filter(x => !x.name), w = top(S);
  log(`FRAME from the start: ${say(w)} at ${r.size} (x${r.pr})`); if (r.v.length > S.length) log(`FRAME worst of all: ${say(top(r.v))}`);
  if (process.env.TOP) for (const [k, l] of [['most triangles', w.top], ['most draws', w.topCalls]]) log(k + ': ' + l.map(([n, [c, t]]) => `${n}: ${c}/${Math.round(t / 1e3)}k`).join(' · '));
  out.frame = r; const F = FRAME[PLACE]; if (!F) return p;
  for (const [what, q, [calls, runs, tris]] of [['from the start', w, F.start], ['worst', top(r.v), F.worst]]) { C.ok(q.calls <= calls, `frame ${what}: ${q.calls} draw calls (limit ${calls})`); C.ok(q.runs <= runs, `frame ${what}: ${q.runs} runs (limit ${runs})`); C.ok(q.tris <= tris, `frame ${what}: ${q.tris} triangles (limit ${tris})`); } return p;
}
async function tex(C, b, host) {
  const p = await testRoom(b, host, 1), m = await meter(b, p); await pickGame(p, PLACE, MODE); await tapIn(p); await slowDraw(p); await built(1)(p); const s = await settle(m); log('settled');
  const r = await p.evaluate(() => { const G = __glmem, P = RS.renderer.properties, names = new Map(), K = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'bumpMap', 'lightMap', 'specularMap', 'displacementMap', 'envMap', 'gradientMap'];
    const add = (t, n) => { const g = t && t.isTexture && P.get(t).__webglTexture, e = g && G.of(g); if (!e) return; const l = names.get(e) || names.set(e, new Map()).get(e); l.set(n, (l.get(n) || 0) + 1); };
    const path = (o) => { const l = []; for (let x = o; x && x.type !== 'Scene' && l.length < 4; x = x.parent) if (x.name) l.push(x.name); return l.join('<') || o.type; }, bod = new Map([...RS.bodySpace.chars()].map(c => [c.rag && c.rag.group, 'body ' + (c.id || c.name || c.char || '')]));
    const walk = (root, w) => root.traverse(o => { let who = ''; for (let x = o; x; x = x.parent) if (bod.has(x)) who = bod.get(x) + ' '; const n = w + who + path(o); if (o.isInstancedMesh) { add(o.instanceMatrix, n); add(o.morphTexture, n + ' morphs'); } if (o.skeleton) add(o.skeleton.boneTexture, n + ' bones');
      for (const mt of [].concat(o.material || [])) { for (const k of K) add(mt[k], n + ' ' + (mt.name || '') + '.' + k); if (mt.uniforms) for (const [k, u] of Object.entries(mt.uniforms)) if (u && u.value) for (const t of [].concat(u.value)) add(t, n + ' ' + (mt.name || mt.type) + '.uniform ' + k); } if (o.shadow && o.shadow.map) { add(o.shadow.map.texture, n + ' shadow'); add(o.shadow.map.depthTexture, n + ' shadow depth'); } });
    walk(RS.scene, ''); add(RS.scene.background, 'background'); add(RS.scene.environment, 'environment'); for (const rt of RS.renderer.__rtUsed || []) { for (const t of [].concat(rt.textures || rt.texture)) add(t, 'drawn into ' + (t.name || '')); add(rt.depthTexture, 'drawn into, depth'); }
    return [...G.live].map(e => ({ n: names.has(e) ? [...names.get(e)].slice(0, 3).map(([k, c]) => k + (c > 1 ? ' x' + c : '')).join(' + ') + (names.get(e).size > 3 ? ` + ${names.get(e).size - 3} more` : '') : '(not found in the world)', w: e.w, h: e.h, fmt: e.fmt, levels: e.levels, mb: e.sum / 1e6, at: e.at, ctx: e.ctx })).sort((a, z) => z.mb - a.mb); });
  const F = { 6408: 'rgba8', 32856: 'rgba8', 35907: 'srgb8', 34842: 'rgba16f', 34836: 'rgba32f', 33321: 'r8', 33323: 'rg8', 37840: 'astc4x4 srgb', 37808: 'astc4x4', 33189: 'depth16', 33190: 'depth24', 35056: 'depth24s8', 36012: 'depth32f' }; for (const t of r) t.fmt = F[t.fmt] || t.fmt;
  const line = (t) => `${t.mb.toFixed(1)}MB ${t.w}x${t.h} ${t.fmt}${t.levels > 1 ? ' mips ' + Math.floor(t.levels) : ''}  ${t.n} [${t.at}]`; for (const t of r.slice(0, +(process.env.TOP || 40))) log(line(t)); log(`${r.length} pictures, ${r.reduce((a, t) => a + t.mb, 0).toFixed(0)}MB (settled ${MB(s.tex)}MB)`); out.tex = r; return p;
}
async function meterItself(C, b) {
  const p = await phonePage(b), m = await meter(b, p); await p.goto('http://game.local/version.json'); const a = await m.settled();
  const run = p.evaluate(() => import('/js/letgo.js').then(L => { window.keep = {}; return L.sweepNow([new WeakRef(window.keep)], { ms: 2500, each: 64, most: 64, drop: false }); })); let top = 0, sw = 0; const t = Date.now(); while (Date.now() - t < 2500) { const s = await m.sample(); if (s) { top = Math.max(top, s.est); sw = Math.max(sw, s.sw); } await sleep(40); } await run;
  log(`a clean-up holding ${MB(sw)}MB of empty pieces reads ${MB(top)}MB`); C.ok(sw > 100e6, `meter: the clean-up's pieces weren't seen (${MB(sw)}MB)`); C.ok(top < 40e6, `meter: a clean-up reads as ${MB(top)}MB held`);
  for (const [what, one, n] of [['1MB lists', 1e6, 300], ['8MB lists', 8388608, 36]]) { await p.evaluate(([one, n]) => { window.leak = []; for (let i = 0; i < n; i++) { const u = new Uint8Array(new ArrayBuffer(one)); u.fill(i + 1); leak.push(u); } }, [one, n]); const s = await m.settled(), d = MB(s.est - a.est); log(`300MB kept as ${what} reads ${d}MB`); C.ok(d > 290 && d > LIMITS.again, `meter: 300MB kept as ${what} reads only ${d}MB`); }
  return p;
}
const RUN = { load, players, repeat, frame, tex, meter: meterItself };
export default async function () {
  const C = checker('quickmem'); let host = null;
  try { for (const k of PARTS) { if (!RUN[k]) { C.ok(false, `QM=${k}: no such part (${Object.keys(RUN).join(', ')})`); continue; }
    if (k !== 'meter' && !host) host = await startRoomHost(BIG && k === 'players' ? { worker: bigServer() } : {}); const b = await launch();
    try { const p = await RUN[k](C, b, host), bad = problems(p); C.ok(!bad.length, `${k}: ${bad.join(' | ')}`); } catch (e) { C.ok(false, `${k}: ${String(e.stack || e).slice(0, 400)}`); } finally { save(); await b.close(); } } }
  finally { if (host) await host.close(); }
  return C.fails;
}
