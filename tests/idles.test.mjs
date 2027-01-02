// THE LOBBY'S AND LOCKER'S IDLES (js/idles.js, played by js/lobby3d.js), on an upright phone, on a clock of the test's own:
//   stand   five in the lobby for 24 s: everybody's always moving a little, never a lot, never up and down, feet planted, no jumps (a change
//           from one way of standing to another included), and no two of them in step
//   own     a made-up personal idle starts by itself; nobody and nothing on the page is hidden by it, no word goes up and no sound starts (though
//           it asks for both); playing() says no; it ends by itself, and is put away the moment they walk, are turned or spun round, knocked,
//           picked for an emote, hidden or taken out, with its prop, and their arms come down from it without a jump
//   locker  the same person on the stand: it plays there, and the emote buttons work in the middle of one
//   match   a game never fetches js/idles.js or anybody's own
//   real    everybody's real ones (js/idles/*.js): each plays right through on the stand with no error, no jump, silent, and nothing left behind
// ID= picks the parts, WHO=a,b whose real ones
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const PARTS = (process.env.ID || 'stand,own,locker,match,real').split(',');
const T0 = 150000;
// the stage's frames, one at a time when the test says: __run(seconds, each)
const clock = () => { const real = window.requestAnimationFrame.bind(window); let held = null, t = 0;
  window.requestAnimationFrame = (f) => { if (window.__hold && String(f).includes('raf = on')) { held = f; return 1; } return real(f); };
  window.__run = (s, each) => { for (let n = Math.round(s * 30); n > 0; n--) { if (!held) return false; const f = held; held = null; t = Math.max(t + 1000 / 30, performance.now() > t + 5000 ? performance.now() : 0); f(t); if (each) each(); } return true; };
  // (and nothing's drawn while the test's got the clock: it's where they are that's looked at, and a machine with no graphics chip takes minutes)
  for (const G of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (G) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = G.prototype[k]; if (f) G.prototype[k] = function (...a) { if (!window.__hold) return f.apply(this, a); }; }
  window.__held = () => !!held; };
const lobby = async (b) => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.setDefaultTimeout(T0);
  await p.addInitScript(clock); await p.addInitScript(() => { try { localStorage.setItem('rs_uname', 'big_ron_99'); } catch (e) {} });
  await p.goto('http://game.local/index.html'); await sleep(1200); await p.evaluate(() => document.querySelector('.playbtn').click()); await p.waitForFunction(() => LobbyUI.state.pg === 'home'); return p; };
const fill = (p, chars) => p.evaluate((chars) => { if (!ronnieMP.net) ronnieMP.net = { connected: true, host: true, code: 'TEST', id: 'x', players: new Map(), send() {} }; const P = ronnieMP.net.players; P.clear(); chars.forEach((c, i) => P.set('t' + i, { id: 't' + i, name: 'Mate ' + i, char: c, ready: true })); dispatchEvent(new Event('rs-lobby')); }, chars);
const up = (p, n) => p.waitForFunction((n) => { const T = LobbyUI.three(); return T && T.men.size === n && [...T.men.values()].every(m => m.up && !m.go); }, n, { timeout: T0 });
const hold = async (p) => { await p.evaluate(() => { window.__hold = true; }); await p.waitForFunction(() => __held()); };
// a made-up idle: both arms up, a box in the air, and it tries to talk and to make a noise
const madeUp = (p) => p.evaluate(async () => { const E = await import('./js/emotes.js'), THREE = await import('three');
  E.addIdles([{ id: 'i_test', dur: 4, f(em, t) { const r = em.c.rag; r.aim('uArmL', 0.6, 0.7, 0.2); r.aim('uArmR', 0.6, 0.7, 0.2); em.at(t, 0.5, 'w', () => em.say('NOT A WORD', null, 'pop')); const q = em.prop('box', () => new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial())); q.position.set(0, 1.4, 0.4); return {}; } }]);
  window.SND = 0; for (const N of [AudioBufferSourceNode, OscillatorNode]) { const f = N.prototype.start; N.prototype.start = function (...a) { SND++; return f.apply(this, a); }; }
  const V = THREE.Vector3; window.__at = (m, k) => m.c.rag.pos(k, new V());
  window.__due = (id) => { const m = LobbyUI.three().men.get(id); m.st.list = ['i_test']; m.st.next = 0; __run(1); return m.em.id; }; });

export default async function () {
  const C = checker('idles'), b = await launch(), errs = (n, p) => C.ok(!p.errors.length, `${n}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  try {
    if (PARTS.some(x => /stand|own|locker|real/.test(x))) {
      const p = await lobby(b); await fill(p, ['chloe', 'harry', 'tommy', 'lewis']); await up(p, 5); await hold(p); await madeUp(p);
      if (PARTS.includes('stand')) {
        const r = await p.evaluate(() => { const M = [...LobbyUI.three().men.values()], K = ['head', 'chest', 'lArmL', 'lArmR', 'sLegL', 'sLegR', 'lLegL', 'lLegR'], out = [];
          for (const m of M) { m.st.next = 1e9; m.st.left = Math.min(m.st.left, 12); } __run(1.5);
          const tr = M.map(() => []), rot = M.map(() => []), ways = M.map(m => new Set([m.st.way]));
          __run(24, () => M.forEach((m, i) => { ways[i].add(m.st.way); const g = m.c.rag, o = {}; for (const k of K) if (g.parts[k]) o[k] = __at(m, k); tr[i].push(o); rot[i].push(['head', 'chest'].flatMap(k => { const q = g.pose[k]; return [q.x, q.y, q.z]; })); }));
          M.forEach((m, i) => { const T = tr[i], R = rot[i], rng = (f, a = 0, z = T.length) => { let lo = 9, hi = -9; for (let j = a; j < z; j++) { const v = f(j); lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
            let jump = 0, dead = 0; for (let j = 1; j < T.length; j++) for (const k in T[j]) jump = Math.max(jump, T[j][k].distanceTo(T[j - 1][k]));
            for (let a = 0; a + 90 <= T.length; a += 15) if (Math.max(...[0, 1, 2, 3, 4, 5].map(c => rng(j => R[j][c], a, a + 90))) < 0.004) dead++;
            const legs = Object.keys(T[0]).filter(k => /Leg/.test(k)), feet = Math.max(...legs.filter(k => !/^u/.test(k)).flatMap(k => ['x', 'y', 'z'].map(x => rng(j => T[j][k][x]))));
            out.push({ ch: m.ch, ways: ways[i].size, jump: jump * 100, dead, upDown: rng(j => T[j].head.y) * 100, arm: Math.max(...['x', 'y', 'z'].map(x => rng(j => T[j].lArmL[x]))) * 100, feet: feet * 100, legs: legs.length }); });
          // (in step: the same way of standing with the same clock, as near as can be told by eye)
          const same = []; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { let d = 0; for (let f = 0; f < rot[i].length; f++) d = Math.max(d, ...rot[i][f].map((v, c) => Math.abs(v - rot[j][f][c]))); if (d < 0.012) same.push(M[i].ch + '+' + M[j].ch); }
          return { out, same }; });
        if (process.env.V) console.log(JSON.stringify(r));
        for (const q of r.out) { const t = `stand: ${q.ch}: ${JSON.stringify(q)}`; C.ok(!q.dead, `${t}: like a statue for 3 s or more`); C.ok(q.ways > 1, `${t}: never changed how they stand`); C.ok(q.jump < 1.2, `${t}: a jump`); C.ok(q.upDown < 1.2, `${t}: up and down`); C.ok(q.legs > 0 && q.feet < 1.5, `${t}: feet not planted`); C.ok(q.arm < 12, `${t}: too much`); }
        C.ok(!r.same.length, `stand: in step: ${r.same}`);
      }
      if (PARTS.includes('own')) {
        const r = await p.evaluate(() => { const T = LobbyUI.three(), bad = [], ok = (c, t) => c || bad.push(t), m = T.men.get('me'), page = () => JSON.stringify([...document.querySelectorAll('#lob .pl, #lob .nt, #lob button')].map(e => [e.className, e.checkVisibility(), getComputedStyle(e).opacity])), seen = (m) => { let n = 0; m.c.rag.group.traverseVisible(o => { if (o.isMesh) n++; }); return n; };
          for (const q of T.men.values()) q.st.next = 1e9; __run(1); const pg = page(), body = [...T.men.values()].map(seen), kids = m.sc.children.length; SND = 0;
          ok(__due('me') === 'i_test', 'it never started'); __run(0.5); ok(m.em.props.box && m.em.props.box.parent, 'its prop never came'); ok(!T.playing('me'), 'playing() says yes to an idle'); ok(page() === pg, 'something on the page changed or went'); ok(JSON.stringify([...T.men.values()].map(seen)) === JSON.stringify(body), 'somebody lost a bit of themselves'); ok(!document.querySelector('#lob .bub'), 'a word went up'); ok(!SND, 'it made a sound'); ok(__at(m, 'lArmL').y > 1.2, 'the arms never went up');
          __run(4); ok(!m.em.active, 'it never ended'); ok(m.sc.children.length === kids, 'it left something behind');
          const go = m.x, W = { walk: () => { m.go = { x: m.x, y: m.y, k: m.k, w: m.w, to: { x: m.x + 40, y: m.y, k: m.k, w: m.w }, t: 0, s: 0.7 }; }, tread: () => T.tread(1, 0.5), turn: () => T.turn('me', 0.3), spin: () => T.spin('me'), knock: () => T.knock('me', 1), emote: () => T.play('me', 'griddy'), stop: () => T.stop('me') };
          for (const [n, f] of Object.entries(W)) { m.yaw = 0; m.rnd = null; m.x = go; __run(1.5); if (__due('me') !== 'i_test') { bad.push(n + ': it never started'); continue; } __run(0.5); const box = m.em.props.box; f(); let last = null, jump = 0; const see = () => { const a = __at(m, 'lArmL'); if (last) jump = Math.max(jump, a.distanceTo(last)); last = a; }; see(); __run(1 / 30, see);
            ok(m.em.id !== 'i_test' && !box.parent, n + ': it carried on'); if (n === 'emote') { ok(T.playing('me'), 'the emote picked in the middle of one never played'); T.stop('me'); } __run(0.4, see); if (!/emote|spin/.test(n)) ok(jump < 0.2, `${n}: the arms jumped ${(jump * 100).toFixed(0)} cm`); T.tread(0); __run(1); T.stop('me'); }
          m.yaw = 0; m.rnd = null; m.x = go; __run(2); ok(__due('t0') === 'i_test', 'a mate\'s never started'); const L = [...T.men.values()].map(q => ({ id: q.id, ch: q.ch, x: q.x, y: q.y, k: q.k, v: q.w, z: q.z, hide: q.id === 't0' })), q = T.men.get('t0'); T.set(L); ok(!q.em.active, 'hidden: it carried on'); L.forEach(l => { l.hide = false; }); T.set(L); __run(1); ok(__due('t0') === 'i_test', 'a mate\'s never started again'); T.set(L.filter(l => l.id !== 't0')); __run(0.1); ok(!T.men.has('t0') && !q.em, 'taken out: still there'); T.set(L.filter(l => l.id !== 't0')); __run(0.5); return bad; });
        for (const t of r) C.ok(false, 'own: ' + t);
      }
      if (PARTS.includes('locker') || PARTS.includes('real')) {
        const stand = async (ch) => { await p.evaluate((ch) => { LobbyUI.three().chip = () => null; /* (their garage is got ready once they've walked up, and nobody's drawn for a moment: not in here) */ window.__hold = false; __run(0.03); LobbyUI.act.who(ch); }, ch); await p.waitForFunction((ch) => { const T = LobbyUI.three(), m = T && T.men.get('lock'); return m && m.ch === ch && T.ready('lock') && !m.rnd && !T.turning('lock'); }, ch, { timeout: T0 }); await hold(p); };
        await p.evaluate(() => { window.__hold = false; __run(0.03); LobbyUI.act.tab('squad'); });
        if (PARTS.includes('locker')) {
          await stand('ronnie').catch(() => stand('lewis')); await p.tap('#lob [data-a="emo"]'); await p.waitForSelector('#lob [data-a^="act:"]', { timeout: 20000 }); C.ok(await p.evaluate(() => __due('lock')) === 'i_test', 'locker: it never started'); const n = await p.$$eval('#lob [data-a^="act:"]', l => l.length); C.ok(n > 2, `locker: ${n} emote buttons`);
          await p.tap('#lob [data-a^="act:"]'); const r = await p.evaluate(() => { const T = LobbyUI.three(), a = T.playing('lock'), busy = !!document.querySelector('#lob .pg.busy'); __run(9); const e = T.playing('lock'); return { a, busy, e, still: !!document.querySelector('#lob .pg.busy') }; });
          C.ok(r.a && r.busy && !r.e && !r.still, `locker: the emote button in the middle of one: ${JSON.stringify(r)}`);
        }
        if (PARTS.includes('real')) { const all = await p.evaluate(async () => { const I = await import('./js/idles.js'); return Object.entries(I.OWN).map(([ch, l]) => [ch, l.map(e => [e.id, e.dur])]); }), who = (process.env.WHO || '').split(',').filter(Boolean);
          for (const [ch, l] of all) { if (who.length && !who.includes(ch)) continue; await stand(ch); for (const [id, dur] of l) { const r = await p.evaluate(([id, dur]) => { const m = LobbyUI.three().men.get('lock'), kids = m.sc.children.length; m.st.next = 1e9; __run(0.5); SND = 0; m.em.start(id); let last = null, jump = 0, at = 0; __run(dur + 1, () => { const a = ['lArmL', 'lArmR', 'head'].map(k => __at(m, k)); if (last) a.forEach((v, i) => { const d = v.distanceTo(last[i]); if (d > jump) { jump = d; at = m.em.t; } }); last = a; }); return { jump: Math.round(jump * 100), at: +at.toFixed(2), left: m.sc.children.length - kids, on: m.em.active, snd: SND, bad: !!m.bad, word: !!document.querySelector('#lob .bub') }; }, [id, dur]);
            C.ok(r.jump < 14 && !r.left && !r.on && !r.snd && !r.bad && !r.word, `real: ${ch} ${id}: ${JSON.stringify(r)}`); } } }
      }
      errs('lobby', p); await p.context().close();
    }
    if (PARTS.includes('match')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), got = []; p.on('request', q => { if (/\/js\/(idles|lobby3d)/.test(q.url())) got.push(q.url()); }); await startGame(p, { place: 'pub', mode: 'roam' }); await sleep(3000); C.ok(!got.length, `match: fetched ${got}`); errs('match', p); await p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
