// 5-A-SIDE: YOUR TEAM'S KIT (js/fives/teamkit.js the facts, kit.js the shirts, kitpage.js the page, index.js the wiring). In four bits, so each fits in a minute and a half (ONLY=facts,page,match,room):
//   facts  (no browser) two kits are never too alike after the second's changed, whatever was made; a kit from another phone is a kit or nothing; a name's plain text and cut to length
//   page   at 390x844, 320x568, 844x390 and 1280x720: every bit of it on the screen, on nothing else, nothing cut off; every colour, pattern, shape and picture draws and is kept
//   match  the ten of them wear the two kits on the pitch; no more draws, shaders or pictures than the bibs were; the score, the goal and the end screen have the team's name and badge
//   room   two phones: both have the same two kits, alike ones are told apart, rubbish is refused, and a match from an older game (no kits in it) is the orange and blue there always was
// SIZES=390x844,...  SHOTS=dir keeps pictures
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { LIB, PARTS } from './fivesui.test.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
import * as TK from '../js/fives/teamkit.js';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean), on = (n) => !ONLY.length || ONLY.includes(n), SHOTS = process.env.SHOTS || '', SIZES = (process.env.SIZES || '390x844,320x568,844x390,1280x720').split(',').map(s => s.split('x').map(Number));

function facts(C) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // alike: every ready-made against every other, then a few thousand made by nobody in particular
  let r = 7, close = 9, bad = 0; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647), n = (k) => Math.floor(R() * k), any = () => ({ n: 'X', c: [n(16), n(16), n(16)], p: n(8), s: n(6), i: n(16) }), L = [];
  for (const a of TK.READY) for (const b of TK.READY) L.push([a, b]); for (let i = 0; i < 4000; i++) L.push([any(), any()]);
  for (const [a, b] of L) { const S = TK.settle(a, b), d = TK.apart(...S.k); close = Math.min(close, d); if (d < TK.ALIKE || !same(S.k[0], a) || (!S.changed && !same(S.k[1].c, b.c))) bad++; }
  C.ok(!bad, `${bad} of ${L.length} pairs are too alike still, or the wrong side changed (nearest ${close.toFixed(2)})`);
  { const k = TK.READY[3], S = TK.settle(k, TK.copy(k)); C.ok(S.changed && TK.nameOfKit(S.k[0]) !== TK.nameOfKit(S.k[1]), `the same kit twice: ${S.changed} ${TK.nameOfKit(S.k[1])}`); }
  // there and back; and what isn't one
  for (const k of TK.READY.concat(TK.BIBS)) C.ok(same(TK.unpack(JSON.parse(JSON.stringify(TK.pack(k)))), k), `${k.n} isn't the same after it's been sent`);
  const g = TK.pack(TK.READY[0]), put = (i, v) => { const q = g.slice(); q[i] = v; return q; };
  for (const v of [null, 0, 'x', {}, [], g.slice(0, 6), g.concat(1), put(0, 5), put(0, null), put(0, {}), put(1, 16), put(1, -1), put(2, 1.5), put(3, '1'), put(4, 8), put(5, 6), put(6, 16), put(6, NaN), put(1, Infinity), put(2, [1]), { length: 7, 0: 'A' }]) C.ok(TK.unpack(v) === null, `this was taken for a kit: ${JSON.stringify(v)}`);
  for (const v of ['<img src=x onerror=alert(1)>', '&lt;b&gt;', '"><script>', 'A'.repeat(5000), '\u202Eabc', 'a\u0000b\nc', 'Z\u0300\u0301\u0302\u0303', '\u{1F355}\u{1F355}', '   ']) { const k = TK.unpack(put(0, v)), t = k ? TK.nameOfKit(k) : 'none'; C.ok(k && t.length > 0 && t.length <= TK.NAME_MAX && !/[<>"`\u0000-\u001f\u200b-\u202f\u0300-\u036f]/.test(t), `a name that isn't plain: ${JSON.stringify(v.slice(0, 20))} -> ${JSON.stringify(t)}`); }
  for (const k of TK.READY) C.ok(k.n.length <= TK.NAME_MAX, `${k.n} is too long`);
}

// ---------------------------------------------------------------- the page
async function page(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }), F = (f, a) => p.evaluate(f, a), tap = (a) => F((a) => { const e = document.querySelector(`#fv .fv-scr [data-a="${a}"]`); if (!e) throw new Error('no button ' + a); e.click(); }, a);
  await startGame(p, { place: 'cage', mode: 'fives' }); for (const s of LIB) await p.addScriptTag({ content: s });
  await F(() => { window.__partsMore = ['.kn input', '.kn button', '.kv', '.kt button', '.kg button', '.kl', '.flat svg']; });
  await tap('kit'); C.ok(await F(() => RS.director.fives.hud.scr === 'kit'), 'KIT doesn\'t open the page');
  C.ok(await p.waitForFunction(() => { const k = RS.director.fives.kp; return k && k.mirror.ready; }, null, { timeout: 30000 }).then(() => true, () => false), 'nobody ever puts the kit on');
  // (with the room's words at the bottom, the longer ones)
  await F(async () => { document.querySelector('#fv .s-kit .ft p').textContent = (await import('/js/fives/kitpage.js')).NOTE.room; });
  for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForFunction(([w, h]) => innerWidth === w && document.getElementById('fv').classList.contains('wide') === w > h, [w, h]); await sleep(300);
    for (const t of ['c0', 'p', 'b']) { await tap('ktab:' + t); await sleep(120); const L = await F('(' + PARTS.toString() + ')()'); C.ok(!L.length, `${w}x${h} ${t}: ${L.slice(0, 4).join(' | ')}`); if (SHOTS && t !== 'p') await p.screenshot({ path: `${SHOTS}/kit_${w}x${h}_${t}.png` }); } }
  await p.setViewportSize({ width: 390, height: 844 }); await sleep(200);
  // everything on it does what it says, and it's kept
  const kept = () => F(() => (JSON.parse(localStorage.getItem('rs_fkit')) || {}).k), all = async (tab, a, n, at) => { await tap('ktab:' + tab); for (let i = 0; i < n; i++) { await tap(a + ':' + i); const k = await kept(), o = await F(() => { const s = [...document.querySelectorAll('#fv .flat svg')]; return s.length === 2 && s.every(e => e.children.length > 1); }); C.ok(k && at(k) === i && o, `${a}:${i} kept ${JSON.stringify(k)}, drawn ${o}`); } };
  await all('c0', 'kcol', TK.COLS.length, k => k[1]); await all('c1', 'kcol', TK.COLS.length, k => k[2]); await all('c2', 'kcol', TK.COLS.length, k => k[3]); await all('p', 'kpat', TK.PATS.length, k => k[4]); await all('b', 'kshape', TK.SHAPES.length, k => k[5]); await all('b', 'kpic', TK.PICS.length, k => k[6]);
  // each pattern and picture is a different one on the shirt itself, not only on the page
  { const o = await F(async () => { const T = await import('/js/fives/teamkit.js'), pics = T.PICS.map((x, i) => { const c = document.createElement('canvas'); c.width = c.height = 68; T.drawBadge(c.getContext('2d'), { ...T.READY[0], i }, 0, 0, 68); return c.toDataURL().length + c.toDataURL().slice(-400); }); return [new Set(pics).size, T.PICS.length]; }); C.ok(o[0] === o[1], `${o[0]} different badges out of ${o[1]}`); }
  // the name: typed with a real keyboard, cut to length, plain
  await p.fill('#fv-kname', ''); await p.click('#fv-kname'); await p.keyboard.type('<b>pie & sons united fc'); const nm = await F(() => document.getElementById('fv-kname').value), k = await kept(); C.ok(nm.toUpperCase() === k[0] && nm.length <= TK.NAME_MAX && !/[<>]/.test(nm) && /pie/i.test(nm), `typed: ${nm} / kept: ${k[0]}`); await p.keyboard.press('Enter');
  { const a = []; for (let i = 0; i < 6; i++) { await tap('krand'); a.push((await kept())[0]); } C.ok(new Set(a).size > 2 && a.every((n, i) => n !== a[i - 1]), `RANDOM: ${a}`); }
  // and back: the sides have its name, the button its shirt; and it's there after the page is loaded again
  const last = await kept(); await F(() => document.querySelector('#fv .fv-scr .go').click()); await sleep(300); const o = await F(() => [RS.director.fives.hud.scr, document.querySelector('#fv .fvt.a h2 span').textContent, document.querySelectorAll('#fv .fvt h2 .tm svg').length]); C.ok(o[0] === 'pick' && o[1] === last[0] && o[2] === 2, `back on the sides: ${o}, the kit's ${last[0]}`);
  { const L = await F('(' + PARTS.toString() + ')()'); C.ok(!L.length, `the sides with a kit: ${L.slice(0, 4).join(' | ')}`); if (SHOTS) await p.screenshot({ path: `${SHOTS}/kit_pick.png` }); }
  C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
}

// ---------------------------------------------------------------- on the pitch, and what's about it
const LONG = { n: 'KEBAB WANDERERS', c: [2, 14, 15], p: 1, s: 0, i: 14 }, ALSO = { n: 'WWWWWWWW MIMMWWM', c: [2, 14, 15], p: 1, s: 3, i: 5 };
async function match(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }), F = (f, a) => p.evaluate(f, a);
  await p.addInitScript((k) => localStorage.setItem('rs_fkit', k), JSON.stringify({ v: 1, k: TK.pack(LONG), at: 1 })); await startGame(p, { place: 'cage', mode: 'fives' }); for (const s of LIB) await p.addScriptTag({ content: s });
  // (the computer's in the very same colours: they've to change)
  await F((k) => { const f = RS.director.fives; f.foe = k; f.draw(); }, ALSO); const size = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await p.waitForFunction(([w, h]) => innerWidth === w && document.getElementById('fv').classList.contains('wide') === w > h, [w, h]); await sleep(260); };
  const look = async (n, again) => { for (const [w, h] of SIZES) { await size(w, h); if (again) await F(again); await sleep(n === 'line' || n.startsWith('full') ? 1300 : 250); const L = await F('(' + PARTS.toString() + ')()'); C.ok(!L.length, `${n} ${w}x${h}: ${L.slice(0, 4).join(' | ')}`); if (SHOTS) await p.screenshot({ path: `${SHOTS}/kitm_${n}_${w}x${h}.png` }); } };
  await look('pick'); await F(() => { const f = RS.director.fives; f.kick_ = f.kickOff; f.kickOff = () => {}; f.act('kick'); }); await sleep(300); await look('line');
  await F(() => { const f = RS.director.fives; f.kickOff = f.kick_; }); C.ok(await p.waitForFunction(() => { const f = RS.director.fives; return f.state === 'match' && f.view && f.view.kit.on.length === 10; }, null, { timeout: 45000 }).then(() => true, () => false), 'they never all have a shirt on');
  const o = await F(async () => { const T = await import('/js/fives/teamkit.js'), f = RS.director.fives, K = f.view.kit, R = RS.renderer, sh = K.on.map(q => q.bib || q.mesh || q), info = R.info; window.__held = 1; const pr = info.programs.filter(q => /fivesbib/.test(q.cacheKey)).length;
    return { K: f.K, apart: T.apart(...f.K), pr, art: [K.tex.image.width, K.tex.image.height], on: K.on.length, top: [...document.querySelectorAll('#fv .fv-top .nm b')].map(e => e.textContent), bad: document.querySelectorAll('#fv .fv-top .tm svg').length, cols: f.cols }; });
  C.ok(o.K[0].n === LONG.n && JSON.stringify(o.K[0].c) === JSON.stringify(LONG.c) && JSON.stringify(o.K[1].c) !== JSON.stringify(ALSO.c) && o.apart >= TK.ALIKE, `both in the same colours: ${JSON.stringify(o.K)} ${o.apart}`);
  C.ok(o.pr === 1 && o.art[0] * o.art[1] <= 512 * 256, `the shirts have ${o.pr} programs and a ${o.art} picture`); C.ok(o.bad === 2 && (SIZES[SIZES.length - 1][0] < 360 || (o.top[0] && o.top[1])), `the score has ${o.bad} badges and ${o.top}`);
  await look('play'); await look('goal', () => { const f = RS.director.fives, H = f.hud; H.el.querySelector('.fv-msg')._t = 0; f.goals = f.goals || []; f.on({ k: 'goal', slot: 2, side: 0, assist: 3 }); H.cap('Somebody has thrown a snack on. Focus, everybody.', 9); });
  { const t = await F(() => document.querySelector('#fv .fv-msg .tmn').textContent); C.ok(t === LONG.n, `the goal's banner says ${t}`); }
  await F(() => { const f = RS.director.fives; f.hud.cap(''); f.hud.el.querySelector('.fv-msg').classList.remove('on'); f.toHalf(); }); await look('half'); await F(() => RS.director.fives.toFull()); await look('full');
  // a guest's: waiting for the sides, and the end, each with the way to their own kit
  await F(() => { const f = RS.director.fives; f.hud.full({ ...f.fullWas(), btns: [['leave', 'LOBBY'], ['kit', 'YOUR KIT']], wait: 'Again when the host says so' }); }); await look('fullguest'); await F(() => { const f = RS.director.fives; f.hud.mode(''); f.hud.wait('THE SIDES ARE BEING PICKED', 'WWWWWWWWWWWW has the kits', f.shownKit()); window.__partsMore = ['.kitb']; }); await look('wait');
  C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
}

// ---------------------------------------------------------------- two phones
async function room(C, b, host) {
  const K1 = { n: 'KEBAB WANDERERS', c: [2, 14, 15], p: 1, s: 0, i: 14 }, K2 = { n: 'PIE AND A HALF', c: [2, 14, 14], p: 1, s: 2, i: 2 }, [H, G] = await Promise.all([0, 1].map(() => newPage(b, { width: 390, height: 844, mobile: true })));
  await Promise.all([openMenu(H, host.url), openMenu(G, host.url)]); for (const [p, k] of [[H, K1], [G, K2]]) await ev(p, (k) => localStorage.setItem('rs_fkit', JSON.stringify({ v: 1, k, at: 1 })), TK.pack(k));
  const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'BETH', 'chloe'); await readyUp(G); await sleep(800); await pickGame(H, 'cage', 'fives'); await Promise.all([tapIn(H), tapIn(G)]); await freeRun(H); await freeRun(G);
  const till = (p, f, a, t = 40000) => p.waitForFunction(f, a, { timeout: t, polling: 150 }).then(() => true, () => false), st = (p) => ev(p, () => { const f = RS.director.fives; return JSON.stringify([f.state, f.hud.scr, f.K, [...f.theirs]]); });
  C.ok(await till(H, () => { const f = RS.director.fives; return f && f.state === 'pick' && f.theirs.size === 1; }), `the host was never told the joiner's kit: ${await st(H)}`); C.ok(await till(G, () => RS.director.fives && RS.director.fives.state === 'wait'), `the joiner isn't waiting: ${await st(G)}`);
  C.ok(await till(H, () => [...document.querySelectorAll('#fv .fvt h2 small')].map(e => e.textContent).sort().join() === 'BETH\'S KIT,HOSTY\'S KIT', null, 4000), 'the sides don\'t say whose kits they are');
  // rubbish from the joiner: nothing changes, and nothing falls over
  await ev(G, () => { const n = RS.director.fives.g.net; for (const k of [null, 5, 'x', [], {}, [1, 2, 3, 4, 5, 6, 7], ['A', 99, 0, 0, 0, 0, 0], ['<b>', 0, 0, 0, 0, 0, 1e9], ['A', 0, 0, 0, 0, 0, '0'], new Array(200).fill(0)]) n.send({ t: 'fvT', to: n.hostId, k }); }); await sleep(700);
  { const k = await ev(H, () => JSON.stringify([...RS.director.fives.theirs.values()])); C.ok(k === JSON.stringify([K2]), `rubbish was taken for a kit: ${k}`); }
  // the joiner has their page open while the host kicks off: the match goes on under it
  await ev(G, () => document.querySelector('#fv [data-a="kit"]').click()); C.ok(await ev(G, () => RS.director.fives.hud.scr === 'kit'), 'the joiner can\'t open the page'); await ev(G, () => RS.director.fives.act('kpic', '3')); await ev(G, () => document.querySelector('#fv .s-kit .go').click()); C.ok(await till(H, () => [...RS.director.fives.theirs.values()][0].i === 3, null, 4000), 'the host isn\'t told of a change'); await ev(G, () => document.querySelector('#fv [data-a="kit"]').click());
  await ev(H, () => RS.director.fives.act('kick')); for (const p of [H, G]) C.ok(await till(p, () => { const f = RS.director.fives; return f.state === 'match' && f.view && f.view.kit.on.length === 10; }), `not playing: ${await st(p)}`);
  const seen = (p) => ev(p, () => { const f = RS.director.fives, K = f.view.kit; return JSON.stringify([f.K, K.kits.map(k => [k.n, ...k.c, k.p]), K.names, f.cols, [...document.querySelectorAll('#fv .fv-top .nm b')].map(e => e.textContent)]); }), [a, c] = [await seen(H), await seen(G)]; C.ok(a === c, `the two phones don't have the same kits: ${a} / ${c}`);
  { const [K] = JSON.parse(a), i = K.findIndex(k => k.n === K1.n), d = TK.apart(...K); C.ok(i >= 0 && K[1 - i].n === K2.n && K[1 - i].i === 3 && d >= TK.ALIKE, `the kits: ${JSON.stringify(K)} apart ${d}`); }
  if (SHOTS) for (const [n, p] of [['host', H], ['guest', G]]) await p.screenshot({ path: `${SHOTS}/kitr_${n}.png` });
  // a match from an older game has no kits in it, and one from somebody who's fiddled with theirs has rubbish: the orange and the blue
  { const o = await ev(G, () => { const f = RS.director.fives, I = f.info_, out = [], L = [undefined, null, 'x', 7, [], [1, 2], [null, ['A', 0]], [['<img src=x onerror=1>', 0, 1, 2, 3, 4, 99], {}], { 0: 1 }]; for (const kits of L) out.push(f.safeKits(kits).map(k => k.n + k.c.join()).join('/')); return JSON.stringify([...new Set(out)]); }); C.ok(o === JSON.stringify([TK.BIBS.map(k => k.n + k.c.join()).join('/')]), `an older game's match: ${o}`); }
  { const o = await ev(G, async () => { const f = RS.director.fives, n = f.g.net, I = JSON.parse(JSON.stringify(f.info_)), S = f.N.shirts.slice(); delete I.K; delete I.kits; delete I.away; f.endMatch(); f.told(I, S); await new Promise(r => setTimeout(r, 300)); return [f.state, f.K.map(k => k.n).join('/'), document.querySelectorAll('#fv .sd h2 .tm svg').length].join(); }); C.ok(/^(line|match),ORANGES\/BLUES,2$/.test(o), `told of a match by an older game: ${o}`); }
  for (const p of [H, G]) C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
}

export default async function () {
  const C = checker('fiveskit'); if (on('facts')) facts(C); if (C.fails && C.fails.length) return C.fails; if (!['page', 'match', 'room'].some(on)) return C.fails;
  const b = await launch(); let host = null; try { if (on('page')) await page(C, b); if (on('match')) await match(C, b); if (on('room')) { host = await startRoomHost(); await room(C, b, host); } } finally { await b.close(); if (host) await (host.stop ? host.stop() : host.close && host.close()); }
  return C.fails;
}
