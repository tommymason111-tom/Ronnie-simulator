// WHO A GAME WAITS FOR: everyone's 3D model (~55MB) was downloaded before any game could start, 25 seconds of a load on
// 4G. A game waits only for whoever it can't start without now (squad.js neededFor); everyone else comes in as they
// arrive, somewhere you can't see it happen (modes.js updateLate, mpsync.js, net.js bodyIn). Upright phone. The models
// are held back here, as a slow line would, then let through. SL= picks the parts:
//   roam    Free Roam starts with only Tommy; nobody's ever there without a body; each one comes in out of sight; all of
//           them turn up; and they've acts of their own like anyone else's
//   sweep   Lidl's sweep still waits for the people it can't start without
//   snd     and S&D for everyone (a body's a player there)
//   sndlate S&D when only a few are in; change  another game picked while its people are coming; leave  a game left while they are
//   join    someone joins your room as a person whose model isn't in yet: nothing of them's drawn, no name over nobody;
//           once it's in they're there whole, arms by them like anyone else, never spread out in the model's own pose
//   pick    a real room of two: the host's game waits for the person the guest has picked, however slow their model is
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { tapIn, freeRun } from './lib/room.mjs';
import { soloMenus } from './lib/memsweep.mjs';
const PARTS = (process.env.SL || 'roam,sweep,snd,sndlate,change,leave,join,pick').split(',');
// holds back every squad model but those `free` lets by, until go()
async function hold(p, free) {
  let open = false; const wait = [], asked = [];
  await p.route(/assets\/squad\/[^/]+\.glb/, async (r) => { const u = r.request().url(); asked.push(u.split('/').pop().split('?')[0]);
    if (!open && !free.test(u)) await new Promise(ok => wait.push(ok)); return r.fallback().catch(() => {}); });
  return { asked, go(n = 1e9) { if (n >= 1e9) open = true; wait.splice(0, n).forEach(f => f()); }, get held() { return wait.length; } };
}
// (spread: standing with both arms straight out at the shoulder, how a model comes before the game moves it. Something
// drawn with no body: a gap, the old stand-in)
const LOOK = `window.__looks = (rag) => { const P = rag.parts, out = { mesh: !!rag.mesh, drawn: 0, spread: false }; rag.group.traverseVisible(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count) out.drawn++; });
  let inScene = false; for (let o = rag.group; o; o = o.parent) { if (!o.visible) out.drawn = 0; if (o === RS.scene) inScene = true; } if (!inScene) out.drawn = 0;
  const V = RS.THREE.Vector3, sp = (S) => { const u = P['uArm' + S], l = P['lArm' + S]; if (!u || !l) return false; const a = new V().copy(u.body.position), b = new V().copy(l.body.position), d = b.sub(a); return Math.abs(d.y) < 0.2 * d.length(); };
  out.spread = sp('L') && sp('R'); return out; };`;
const watch = (p) => p.evaluate(() => { const D = RS.director, W = window.__late = { bare: [], seen: [], came: [], spread: {}, stand: {} }, had = new Set(D.cast.map(c => c.id));
  const V = new RS.THREE.Vector3(), cam = RS.player.camera;
  window.__lateT = setInterval(() => { for (const c of D.cast) {
    if (!c.rag.mesh) W.bare.push(c.id);
    if (window.__looks) { const k = window.__looks(c.rag); if (k.drawn && k.mesh && k.spread) W.spread[c.id] = (W.spread[c.id] || 0) + 1; if (k.drawn && !k.mesh) W.stand[c.id] = (W.stand[c.id] || 0) + 1; }
    if (had.has(c.id)) continue; had.add(c.id); W.came.push(c.id);
    // on the screen, with nothing in the way, as they first stood there?
    V.set(c.pos.x, 1.3, c.pos.z).project(cam); const on = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.05, d = Math.hypot(c.pos.x - RS.player.head.x, c.pos.z - RS.player.head.z);
    if (d < 2.5 || (on && window.__clear && window.__clear({ x: c.pos.x, y: 1.3, z: c.pos.z }))) W.seen.push(c.id + ' at ' + d.toFixed(1) + 'm'); } }, 16);
  return D.cast.map(c => c.id); });
// everyone still on their way, in: four minutes of the page's own time (a page held up drawing for ten seconds has had one), a quarter of an hour at the very most
const lateIn = (p) => p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(), t = setInterval(() => { if (!RS.director.late.length || ++n > 240 || performance.now() - t0 > 900000) { clearInterval(t); r(); } }, 1000); })).catch(() => {});
export default async function () {
  const C = checker('streamload'), b = await launch();
  try {
    if (PARTS.includes('roam')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), H = await hold(p, /tommy/);
      await startGame(p, { place: 'pub', mode: 'roam' });
      await p.evaluate(async () => { const m = await import('./js/bubblesight.js?v=' + (document.querySelector('script[type=importmap]').textContent.match(/bubblesight\.js\?v=([\d.]+)/) || [])[1]); window.__clear = (q) => m.sightClear(RS.room, RS.player.head, q); });
      await p.waitForFunction(() => RS.director.running && RS.director.fullMode === 'roam', null, { timeout: 60000 });
      await p.evaluate(LOOK); const first = await watch(p), late = await p.evaluate(() => RS.director.late.length);
      C.ok(first.length === 1 && first[0] === 'tommy' && late >= 12, `with only Tommy's model in, the game started with ${first.join(', ')} and ${late} on their way`);
      H.go(3); await p.waitForFunction(() => RS.director.cast.length >= 4, null, { timeout: 90000 }).catch(() => {});
      const mid = await p.evaluate(() => RS.director.cast.length); C.ok(mid === 4, `three models arrived: ${mid - 1} people came in`);
      H.go(); await lateIn(p); await sleep(1500);
      const r = await p.evaluate(() => { clearInterval(window.__lateT); const D = RS.director; return { ...window.__late, n: D.cast.length, late: D.late.slice(), idle: D.cast.filter(c => c.id !== 'tommy' && !c.roamAct).map(c => c.id), noBody: D.cast.filter(c => !c.rag.mesh).map(c => c.id) }; });
      // (a body's made in a few steps: one tick without is nobody seeing anything, as they're out of sight)
      const bare = [...new Set(r.bare)].filter(id => r.bare.filter(x => x === id).length > 30);
      console.log(`  streamload roam: ${late} came later, ${r.n} there in the end; order ${r.came.join(' ')}`);
      C.ok(!r.late.length && r.n === late + 1, `not everyone turned up: ${r.n} there, still waiting ${r.late.join(', ')}`);
      C.ok(!r.seen.length, `came in where you could see it: ${r.seen.join(', ')}`);
      C.ok(!bare.length && !r.noBody.length, `there without a body: ${bare.join(', ')} ${r.noBody.join(', ')}`);
      // (a flap of the arms in a dance or a wave can put both level for a moment: standing like it is half a second and more)
      const spread = Object.entries(r.spread).filter(([, n]) => n > 30); C.ok(!spread.length, `standing with their arms straight out (frames): ${JSON.stringify(spread)}`);
      C.ok(!Object.keys(r.stand).length, `drawn before their body was in (frames): ${JSON.stringify(r.stand)}`);
      C.ok(!r.idle.length, `nothing to do in Free Roam: ${r.idle.join(', ')}`);
      C.ok(new Set(H.asked).size === H.asked.length, `a model was downloaded twice: ${H.asked.sort().join(' ')}`);
      C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    for (const [part, place, mode, need] of [['sweep', 'shop', 'sweep', ['oliver', 'aidanw']], ['snd', 'shop', 'snd', ['oliver', 'chloe', 'noah']]]) if (PARTS.includes(part)) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }), H = await hold(p, /tommy/);
      await p.goto(`http://game.local/index.html?go=1&place=${place}&mode=${mode}`, { timeout: 180000 });
      // (the place is built while they're still coming, not once they're all here)
      const up = await p.waitForFunction(() => window.__crashStep === 'loading: place', null, { timeout: 60000, polling: 200 }).then(() => true, () => false); C.ok(up, `${mode}: the place isn't built until everyone's here`); await sleep(12000);
      const st = await p.evaluate(() => ({ built: !!window.RS, step: window.__crashStep }));
      C.ok(!st.built, `${mode}: started without the people it needs (${st.step})`);
      H.go(); await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
      await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {}); await p.evaluate(() => { const g = document.getElementById('play-flat'); if (g) g.click(); }); await sleep(4000);
      const r = await p.evaluate(() => ({ cast: RS.director.cast.map(c => c.id), bare: RS.director.cast.filter(c => !c.rag.mesh).map(c => c.id) }));
      if (mode === 'sweep') C.ok(need.every(n => r.cast.includes(n)) && r.cast.length === 6 && !r.bare.length, `sweep: the staff are ${r.cast.join(', ')} (without a body: ${r.bare.join(', ') || 'none'})`);
      C.ok(!p.errors.length, `${mode}: page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    // S&D ON A LINE SO SLOW ONLY A FEW ARE IN: smaller, even teams of people who are all there; the rest arrive mid-fight and nobody's ever an
    // enemy you can't see; the next round's teams are full. A shot at a bot that came late hits where one at any other does
    if (PARTS.includes('sndlate')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), H = await hold(p, /(tommy|noah|chloe|lewis|harry|ben)_/);
      await p.goto('http://game.local/index.html?go=1&place=pub&mode=snd', { timeout: 180000 }); await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 240000 });
      await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 60000 }).catch(() => {}); await p.evaluate(() => { const g = document.getElementById('play-flat'); if (g) g.click(); }); await sleep(2500); await p.evaluate(LOOK);
      const r = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd, J = { bare: 0, looks: 0, gone: {} }; s.startT = 0; s.botsFrozen = true; s.closePicker && s.closePicker();
        const look = () => { for (const [id, f] of s.F) { if (!f.bot || !f.alive) continue; J.looks++; const pu = s.puppets.get(id), rag = pu && pu.c && pu.c.rag; if (!rag || !rag.mesh) { J.gone[f.char] = (J.gone[f.char] || 0) + 1; if (rag && window.__looks(rag).drawn) J.bare++; } } };
        const run = async (n, l = true) => { let worst = 0; for (let i = 0; i < n; i++) { const t = performance.now(); RS.sim(1 / 30, 1 / 30); await new Promise(q => setTimeout(q, 15)); worst = Math.max(worst, performance.now() - t); if (l) look(); } return Math.round(worst); };
        for (let i = 0; i < 300 && s.phase !== 'buy'; i++) await run(1, false); await run(60, false);      // (bodies are made in the buying time)
        const teams = () => ['R', 'B'].map(t => [...s.F.values()].filter(f => f.team === t).length), one = teams(), who = [...s.F.values()].filter(f => f.bot).map(f => f.char); s.H.ends = s.clock; const quiet = await run(90);
        window.__s = { J, run, teams, look }; return { one, who, quiet, phase: s.phase, looks: J.looks, gone: { ...J.gone } }; });
      H.go(); const mid = await p.evaluate(async () => { const { J, run } = window.__s, t0 = performance.now(), gaps = []; while (performance.now() - t0 < 25000) gaps.push(await run(30)); return { gaps, gone: { ...J.gone }, bare: J.bare }; });
      const two = await p.evaluate(async () => { const s = RS.director.snd, { J, run, teams } = window.__s; s.hostEnd(s.att, 'wiped'); s.H.nextAt = s.clock; for (let i = 0; i < 90 && s.phase !== 'buy'; i++) await run(1, false); await run(60, false); s.H.ends = s.clock; J.gone = {}; await run(60);
        // where a shot counts, for one who was here from the start and one who came: the same all the way up
        const T = RS.THREE, me = s.mine(), hits = (id) => { const h = s.headOf(id, new T.Vector3()), f = s.floor(h.x, h.z); let n = [0, 0, 0];      // (from each side, the clearest: one of them may have a wall there)
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = [0, 0, 0]; for (let y = 0.1; y <= 1.8; y += 0.05) { const q = s.trace(new T.Vector3(h.x + dx * 0.7, f + y, h.z + dz * 0.7), new T.Vector3(-dx, 0, -dz), 1.2, s.curG(), me.id); if (q.hit && q.hit.id === id) m[q.hit.z]++; } if (m[0] + m[1] + m[2] > n[0] + n[1] + n[2]) n = m; }
          const d = s.puppets.get(id).c.headPos(new T.Vector3()); return { n, head: +Math.hypot(d.x - h.x, d.z - h.z).toFixed(2) }; };
        return { two: teams(), who: [...s.F.values()].filter(f => f.bot).map(f => f.char), gone: J.gone, hits: [...s.F].filter(([, f]) => f.bot).map(([id, f]) => [f.char, hits(id)]) }; });
      console.log('  streamload sndlate: ' + JSON.stringify([r, mid, two]).slice(0, 1500));
      C.ok(r.one[0] === r.one[1] && r.one[0] >= 2 && r.one[0] < 5, `sndlate: the first round's teams: ${r.one}`); C.ok(!Object.keys(r.gone).length && !Object.keys(mid.gone).length && !mid.bare, `sndlate: a bot was playing with no body: ${JSON.stringify([r.gone, mid])}`);
      C.ok(two.two[0] === 5 && two.two[1] === 5 && !Object.keys(two.gone).length, `sndlate: the next round's teams: ${two.two}, without a body ${JSON.stringify(two.gone)}`);
      C.ok(two.hits.every(([, q]) => q.n[0] > 5 && q.n[1] > 2 && q.n[2] > 8 && q.head < 0.35), `sndlate: a shot at someone doesn't land on their body, head and legs, or their head isn't where it counts: ${JSON.stringify(two.hits)}`);
      C.ok(new Set(two.who).size === two.who.length, `sndlate: someone's there twice: ${two.who}`); C.ok(!p.errors.length, `sndlate: page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    // ANOTHER GAME PICKED while its people are still coming: it waits for them. And a game LEFT while they're coming: nothing breaks,
    // and in the next one everybody turns up
    if (PARTS.includes('change')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), H = await hold(p, /(tommy|noah)_/);
      await startGame(p, { place: 'restaurant', mode: 'roam' }); await p.waitForFunction(() => RS.director.running && RS.director.fullMode === 'roam', null, { timeout: 60000 });
      await p.evaluate(() => { document.getElementById('over-leave'); }); await p.evaluate(async () => { const v = (document.querySelector('script[type=importmap]').textContent.match(/ragdoll\.js\?v=([\d.]+)/) || [])[1], R = await import('./js/ragdoll.js?v=' + v), S = await import('./js/squad.js?v=' + v), D = RS.director, was = D.start;
        // (who isn't in as Date Night opens: the moment itself, not what it looks like three seconds on)
        D.start = function (id, ...a) { if (id === 'date') window.__bareAt = S.neededFor('date', 'restaurant').ids.filter(c => !R.modelIn(S.squadUrl(c))); return was.call(this, id, ...a); }; RS.newGame('date'); }); await sleep(4000);
      const a = await p.evaluate(() => RS.director.fullMode); H.go(); await p.waitForFunction(() => RS.director.fullMode === 'date', null, { timeout: 400000 }).catch(() => {}); await sleep(3000); const bareAt = await p.evaluate(() => window.__bareAt);
      const c = await p.evaluate(() => ({ mode: RS.director.fullMode, n: RS.director.cast.length, bare: RS.director.cast.filter(c => !c.rag.mesh).map(c => c.id) })); console.log('  streamload change: ' + JSON.stringify([a, c, bareAt]));
      C.ok(bareAt && !bareAt.length, `change: Date Night opened before these people's models were in: ${JSON.stringify(bareAt)}`);
      C.ok(a === 'roam' && c.mode === 'date' && c.n >= 10 && !c.bare.length, `change: Date Night picked while its people were coming: ${JSON.stringify([a, c])}`); C.ok(!p.errors.length, `change: page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    if (PARTS.includes('leave')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), H = await hold(p, /tommy_/);
      await startGame(p, { place: 'garden', mode: 'roam' }); await p.waitForFunction(() => RS.director.running, null, { timeout: 60000 }); const late = await p.evaluate(() => RS.director.late.length);
      const w1 = await p.evaluateHandle(() => new WeakRef(RS.scene)), page0 = await p.evaluate(() => performance.timeOrigin);      // (kept out here: anything left on window by a game goes with it, lifetime.js)
      await p.evaluate(() => window.__gameExit('title')); await p.waitForFunction(() => !window.RS && !document.body.classList.contains('ready'), null, { timeout: 60000 }); await sleep(1500); H.go(5); await sleep(3000);
      const net0 = await p.evaluate(() => { const n = window.__memNet(false); return { heap: Math.round(performance.memory.usedJSHeapSize / 1e6), why: n.why }; });
      await soloMenus(p, 'garden', 'roam'); H.go(); await p.waitForFunction(() => RS.director.running && !RS.director.late.length, null, { timeout: 240000 }).catch(() => {}); await sleep(1500);
      const cdp = await p.context().newCDPSession(p); for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(250); }
      const r = await p.evaluate(([net0, page0, w1]) => ({ net0, same: performance.timeOrigin === page0, held: !!w1.deref(), n: RS.director.cast.length, late: RS.director.late.slice(), bare: RS.director.cast.filter(c => !c.rag.mesh).map(c => c.id) }), [net0, page0, w1]);
      // (the memory net's asked between games, as the menus ask it: people who came late are never taken for a leak)
      await p.evaluate(() => window.__gameExit('title')); await p.waitForFunction(() => !window.RS && !document.body.classList.contains('ready'), null, { timeout: 60000 }); await sleep(2000); for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(4200); }
      Object.assign(r, await p.evaluate(() => { const n = window.__memNet(false, 'garden'); return { net: n.why, heap: n.heap }; })); console.log('  streamload leave: ' + JSON.stringify([late, r]));
      C.ok(late >= 5 && r.same && !r.held, `leave: the game left while people were coming is still held, or the page restarted: ${JSON.stringify(r)}`); C.ok(!r.net && !r.net0.why, `leave: the memory net would start the page again: ${JSON.stringify(r)}`); C.ok(!r.late.length && !r.bare.length && r.n >= 5, `leave: not everyone turned up in the next game: ${JSON.stringify(r)}`);
      C.ok(!p.errors.length, `leave: page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    if (PARTS.includes('join')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), H = await hold(p, /tommy/);
      await startGame(p, { place: 'garden', mode: 'roam' }); await p.evaluate(LOOK);
      const start = await p.evaluate(() => { const n = RS.net, at = RS.player.head; n.ws = { readyState: 1, send() {}, close() {} }; n.status = 'on'; n.wanted = false; n.id = 'meeeeeee'; n.code = 'TEST'; n.host = true; n.hostId = n.id; n.char = 'lewis';
        n.handle({ t: 'join', id: 'frienddd', name: 'FRIEND', char: 'chloe' }); const J = window.__join = { early: 0, tags: 0, first: null, spread: 0, n: 0, whole: 0 }, x = at.x, z = at.z - 2.5, t0 = performance.now();
        window.__poseT = setInterval(() => { const h = [x + 0.4 * Math.sin((performance.now() - t0) / 900), 1.6, z]; n.handle({ t: 'p', f: 'frienddd', c: 'chloe', h, q: [0, 0, 0, 1], l: [h[0] - 0.2, 1.0, z], rh: [h[0] + 0.2, 1.0, z], s: 1, st: 0, flat: 1, ts: performance.now() }); }, 50);
        window.__joinT = setInterval(() => { const q = n.players.get('frienddd'), av = q && q.avatar, rag = av && av.c && av.c.rag; J.n++; if (!av) return; const k = window.__looks(rag); if (!k.mesh) { J.early++; if (k.drawn) J.tags++; return; } if (k.drawn) { J.whole++; J.last = Math.round(performance.now() - t0); if (!J.first) J.first = J.last; if (k.spread) J.spread++; } }, 16); return true; });
      await sleep(5000); const before = await p.evaluate(() => ({ ...window.__join, listed: RS.net.players.has('frienddd'), avatar: !!RS.net.players.get('frienddd').avatar })); H.go();
      // (there and staying there, by the clock: a page drawing a frame every few seconds only gets a look in between them)
      await p.waitForFunction(() => window.__join.whole > 1 && window.__join.last - window.__join.first > 1000, null, { timeout: 240000 }).catch(() => {});
      const r = await p.evaluate(() => { clearInterval(window.__joinT); clearInterval(window.__poseT); return { ...window.__join }; }); console.log('  streamload join: waiting ' + JSON.stringify(before) + ', then ' + JSON.stringify(r));
      C.ok(start && before.listed && !before.avatar && before.whole === 0, `join: someone whose model isn't in yet was put in the game: ${JSON.stringify(before)}`);
      C.ok(r.whole > 1 && r.last - r.first > 1000, `join: they never turned up once their model was in: ${JSON.stringify(r)}`); C.ok(r.tags === 0, `join: something of them was drawn before their body was in: ${JSON.stringify(r)}`);
      C.ok(r.spread <= 2, `join: stood with their arms straight out for ${r.spread} looks`); C.ok(!p.errors.length, `join: page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
    if (PARTS.includes('pick')) { const host = await startRoomHost(); try {
      const mk = async () => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); return p; }, P = [await mk(), await mk()], H = await hold(P[0], /(tommy|lewis)_/), url = 'http://game.local/index.html?relay=' + encodeURIComponent(host.url);
      const ev = (p, f, a) => p.evaluate(f, a), cl = (p, q) => ev(p, (q) => document.querySelector(q).click(), q);
      const enter = async (p, name, ch, code) => { await p.goto(url, { timeout: 180000 }); await sleep(1500); await cl(p, '.playbtn'); await sleep(400); await cl(p, '#pick-multi'); await sleep(400);
        await ev(p, ([n, c]) => { localStorage.setItem('rs_uname', n); document.querySelector(`#char-grid .mate[data-id="${c}"]`).click(); }, [name, ch]); await cl(p, '#char-next'); await sleep(400);
        if (code) await ev(p, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); else await cl(p, '#mp-host2');
        await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.code && ronnieMP.net.status === 'on', null, { timeout: 60000 }); return ev(p, () => ronnieMP.net.code); };
      const code = await enter(P[0], 'HOSTY', 'lewis'); await enter(P[1], 'BETH', 'chloe', code);
      await cl(P[0], '#room-go'); await sleep(400); await ev(P[0], () => document.querySelector('.scene[data-id="garden"]').click()); await sleep(300); await ev(P[0], () => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
      await ev(P[0], () => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); }); await sleep(300); await ev(P[0], () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(500);
      await ev(P[1], () => { const m = window.ronnieMP; if (m && m.net && !m.ready) document.querySelector('#room-ready').click(); }).catch(() => {}); await sleep(1500); await cl(P[0], '#go'); await sleep(10000);
      const wait = await ev(P[0], () => ({ built: !!window.RS, step: window.__crashStep, players: ronnieMP.net.players.size })); C.ok(!wait.built, `pick: the host's game started without the person the guest picked (${JSON.stringify(wait)})`);
      H.go(); for (const p of P) await tapIn(p); for (const p of P) await freeRun(p);      // (PLAY pressed on both, and both running: someone who hasn't isn't anywhere yet)
      // (the guest as the host sees them, from the host's first moment)
      await ev(P[0], LOOK); await ev(P[0], () => { const J = window.__pick = { n: 0, whole: 0, bare: 0, spread: 0, posed: 0 }; setInterval(() => { const q = [...RS.net.players.values()][0]; J.n++; if (!q || !q.pose) return; J.posed++; const rag = q.avatar && q.avatar.c && q.avatar.c.rag; if (!rag) return; const k = window.__looks(rag); if (!k.drawn) return; if (!k.mesh) J.bare++; else { J.whole++; if (k.spread) J.spread++; } }, 16); });
      await P[0].waitForFunction(() => window.__pick.whole > 40, null, { timeout: 90000 }).catch(() => {});
      const r = await ev(P[0], () => ({ in: [...RS.net.players.values()].map(q => [q.name, q.char, !!(q.avatar && q.avatar.c.rag.mesh), !!q.pose]), status: RS.net.status, ...window.__pick })); console.log('  streamload pick: ' + JSON.stringify([wait, r]));
      C.ok(r.whole > 40 && r.bare === 0 && r.spread <= 2, `pick: the guest was a gap, a stand-in or in a T-pose: ${JSON.stringify(r)}`);
      C.ok(r.in.some(q => q[1] === 'chloe' && q[2]), `pick: the guest isn't there as who they picked: ${JSON.stringify(r)}`); for (const p of P) C.ok(!p.errors.length, `pick: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      for (const p of P) await p.context().close(); } finally { await host.close(); } }
  } finally { await b.close(); }
  return C.fails;
}
