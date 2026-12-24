// TROPHIES AND GUN CAMOS (js/progress.js, js/trophies.js, js/camopage.js, js/trophypage.js; the owner, 2026-12-24), upright phone first:
//   server  the real server code run locally: a record goes in only with a username and its own key, comes back put together with
//           the one that's there (two phones, the higher number wins), and a made-up number is refused: too big, too fast, not
//           whole, a gun that doesn't add up, a name nobody knows
//   rules   (in the page) six different mates' camos on every gun, everyone on four or more; the first inside a game; SILVER, GOLD and
//           DARK MATTER when they should be; every trophy can be got, and the lot gets the last; only what's earned goes on a gun;
//           the most a game can count; nothing in developer mode; the same numbers in the game and on the server
//   locker  the locker's GUN CAMOS page at 390x844 (and a small phone, and a computer): all the words fit, every button can be
//           pressed, a camo that's earned goes on with a tap and off with another, one that isn't doesn't, the gun's there and
//           turns, and it's all let go of when the page is left
//   page    the SCORES page's TROPHIES part at the same three sizes: all forty, their pictures drawn, every word fits
//   game    a real game of Search & Destroy in the pub: kills by the host's word count for the gun they were with, the notice comes
//           up clear of everything and out of the middle, and waits while an attack's scene is on
// TR= picks the parts (default all). SHOT_DIR= saves pictures
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { launch, newPage, startGame, sleep, checker, ROOT } from './lib/game.mjs';
import { installGlobals, makeEnv } from './lib/durable.mjs';
const PARTS = (process.env.TR || 'server,rules,locker,page,game').split(','), DIR = process.env.SHOT_DIR || '', lib = (f) => fs.readFileSync(path.join(ROOT, 'tests/lib', f), 'utf8');
const pic = (p, n) => (DIR ? p.screenshot({ path: path.join(DIR, `tr_${n}.png`) }) : 0), until = async (p, f, a, timeout = 40000) => { for (const t0 = Date.now(); Date.now() - t0 < timeout; await sleep(120)) if (await p.evaluate(f, a).catch(() => false)) return true; return false; };      // (waitForFunction takes a promise for a yes)
const SIZES = [['phone', 390, 844, true], ['small', 360, 640, true], ['pc', 1280, 720, false]];
// (somebody who's played a bit: a gun with everything but gold, one with gold, one hardly touched)
const REC = { v: 1, by: { '': { n: { bites: 2140, combo: 23, veg: 31, drinks: 148, tvs: 7, walk: 8200, served: 176, finds: 27, bossw: 4, impw: 3 }, g: { ketchup: [31, 8, 6, 11, 3, 4], monstor: [132, 41, 19, 24, 7, 5], sausage: [13, 2, 1, 3, 0, 2] }, w: { ketchup: 'stout' }, wt: 1 } } };

async function server(C) {
  installGlobals(); const mod = await import(pathToFileURL(path.join(ROOT, 'server/worker.js')).href + '?t=' + Date.now()), { env, roomFor } = makeEnv(mod.Room), real = Date.now; let T = Date.UTC(2026, 11, 24, 9, 0, 0), ip = 0; Date.now = () => T;
  try {
    const fr = async (b) => { const r = await mod.default.fetch(new Request('https://x/fr', { method: 'POST', body: JSON.stringify(b), headers: { 'cf-connecting-ip': '10.7.0.' + (ip++ % 250) } }), env, {}); let j = null; try { j = await r.json(); } catch (e) {} return { st: r.status, j }; };
    const K = (n) => ('reckey' + n + 'x'.repeat(30)).slice(0, 24), acct = async (n, u) => { const j = (await fr({ a: 'hb', k: K(n) })).j; if (u) await fr({ a: 'name', k: K(n), u }); return { k: K(n), id: j.id, j }; };
    const A = await acct(1, 'Ally_A'), B = await acct(2, 'Bob_B'), N = await acct(3, ''), rec = (who, r) => fr({ a: 'rec', k: who.k, r: { v: 1, n: {}, g: {}, w: {}, wt: 0, ...r } }), FS = roomFor('__friends__').state.storage;
    C.ok(A.j.rec === 1, 'the heartbeat should say the server takes records');
    C.ok((await rec(N, { n: { bites: 5 } })).st === 403 && (await fr({ a: 'rec', k: K(9), r: { n: { bites: 5 } } })).st === 403, 'a record from nobody (no username, no account) was taken');
    let j = (await rec(A, { n: { bites: 400, tvs: 3, combo: 12 }, g: { ketchup: [20, 4, 2, 5, 1, 3] }, w: { ketchup: 'stout' }, wt: T - 1000 })).j;
    C.ok(j.ok && !j.no && j.r.n.bites === 400 && j.r.g.ketchup.join() === '20,4,2,5,1,3' && j.r.w.ketchup === 'stout', `a real record: ${JSON.stringify(j)}`);
    // another phone with the same account: the higher of each, and the camo put on last
    T += 600000; j = (await rec(A, { n: { bites: 350, tvs: 6, drinks: 40 }, g: { ketchup: [18, 6, 1, 5, 2, 2], brown: [3, 0, 0, 1, 0, 1] }, w: { ketchup: 'tall' }, wt: T - 5000 })).j;
    C.ok(j.r.n.bites === 400 && j.r.n.tvs === 6 && j.r.n.drinks === 40 && j.r.n.combo === 12 && j.r.g.ketchup.join() === '20,6,2,5,2,3' && j.r.g.brown[0] === 3 && j.r.w.ketchup === 'tall', `two phones put together: ${JSON.stringify(j.r)}`);
    const was = JSON.stringify((await FS.get('r:' + A.id)).n);
    // made up
    const bad = { bites: 900000, tvs: 3e9, drinks: 41.5, size: 11, jobs: -4, veg: '99', combo: 501, wins: 7, __proto__x: 1 }; j = (await rec(A, { n: bad, g: { ketchup: [5000, 5000, 2500, 5000, 5000, 20], beans: [4, 9, 0, 0, 0, 1], cheese: [10, 0, 6, 0, 0, 2], laser: [5, 5, 1, 1, 1, 1], mustard: [1, 2] }, w: { ketchup: 'tall' }, wt: T - 5000 })).j;
    C.ok(JSON.stringify((await FS.get('r:' + A.id)).n) === was, `made-up numbers were kept: ${JSON.stringify((await FS.get('r:' + A.id)).n)}`); C.ok(['bites', 'tvs', 'drinks', 'size', 'jobs', 'veg', 'combo', 'ketchup', 'beans', 'cheese', 'mustard'].every(k => (j.no || []).includes(k)), `not all said to be refused: ${j.no}`);
    C.ok(j.r.g.ketchup.join() === '20,6,2,5,2,3' && !j.r.g.beans && !j.r.g.laser && !j.r.n.wins, `made-up guns were kept: ${JSON.stringify(j.r)}`);
    // the good ones in with a bad one still count; and an evening's worth is fine, however good they are
    j = (await rec(A, { n: { bites: 9e5, veg: 30 } })).j; C.ok(j.r.n.veg === 30 && j.r.n.bites === 400, 'one bad number took a good one with it');
    T += 5 * 3600000; j = (await rec(A, { n: { bites: 9000, walk: 30000 }, g: { ketchup: [320, 120, 60, 40, 12, 7] } })).j; C.ok(!j.no && j.r.n.bites === 9000 && j.r.g.ketchup[0] === 320, `a long evening was refused: ${j.no}`);
    T += 20000; j = (await rec(A, { n: { bites: 90000 }, g: { ketchup: [3000, 120, 60, 40, 12, 7] } })).j; C.ok((j.no || []).join() === 'bites,ketchup', `90,000 bites in twenty seconds: ${JSON.stringify(j)}`);
    // your own only; nonsense; too often
    C.ok(!(await rec(B, {})).j.r.n.bites, 'somebody else\'s record came back'); j = (await fr({ a: 'rec', k: B.k, id: A.id, u: 'Ally_A', r: { n: { bites: 1 } } })).j; C.ok((await FS.get('r:' + A.id)).n.bites === 9000 && j.r.n.bites === 1, 'a key wrote somebody else\'s record');
    for (const r of [null, 5, 'x', [], { n: 5, g: 'x', w: [] }, { n: { constructor: 5, toString: 1 }, g: { constructor: [1, 0, 0, 0, 0, 1] } }]) { const q = await fr({ a: 'rec', k: B.k, r }); C.ok(q.st === 200 && Object.keys(q.j.r.n).join() === 'bites' && !Object.keys(q.j.r.g).length, `nonsense ${JSON.stringify(r)}: ${q.st} ${JSON.stringify(q.j)}`); }
    C.ok((await fr({ a: 'rec', k: B.k, r: { n: {}, x: 'x'.repeat(4200) } })).st === 400, 'a huge record was read'); let slow = 0; for (let i = 0; i < 40; i++) { T += 2000; if ((await rec(B, {})).st === 429) slow++; } C.ok(slow > 5, 'no limit on how often');
    C.ok(JSON.stringify(await FS.get('r:' + A.id)).length < 1500, 'a record should be small');
  } finally { Date.now = real; }
}

// (in the page) the rules, on records made for them
const RULES = async () => {
  const P = await import('/js/progress.js'), { TROPHIES } = await import('/js/trophies.js'), { CAMOS, CAMO, myCamo, pickCamo } = await import('/js/camos.js'), { GUNS } = await import('/js/sndkit.js'), out = [], ok = (v, m) => { if (!v) out.push(m); }, mates = CAMOS.filter(c => c.who).map(c => c.id), R = (o) => P.clean(o), got = (r) => P.trophies(R(r)).filter(t => t.got).map(t => t.id).join();
  ok(GUNS.map(g => g.id).sort().join() === [...P.GUN_IDS].sort().join(), 'a gun with no camos, or camos for no gun'); for (const g of GUNS) ok(P.GUN_SAY[g.id] === g.name, `${g.id} is called ${P.GUN_SAY[g.id]} here and ${g.name} in the game`);
  for (const g of P.GUN_IDS) { const L = P.LADDER[g]; ok(L.length === 6 && new Set(L).size === 6 && L.every(id => mates.includes(id)), `${g}: ${L}`); } for (const id of mates) { const n = P.GUN_IDS.filter(g => P.LADDER[g].includes(id)).length; ok(n >= 4, `${id} is on ${n} guns`); }
  // one gun from nothing to gold
  const at = (a, g = 'monstor') => P.camosOf(g).filter(id => P.camoState(g, id, R({ g: { [g]: a } })).got).length;
  ok(at([2, 1, 1, 1, 0, 2]) === 0 && at([3, 0, 0, 1, 0, 1]) === 1, 'the first camo should be three kills'); ok(at([60, 6, 5, 10, 2, 3]) === 5 && at([60, 6, 5, 10, 3, 3]) === 7, 'SILVER should be all six'); ok(at([100, 34, 9, 20, 3, 4]) === 7 && at([100, 35, 9, 20, 3, 4]) === 8, 'GOLD should be the harder set as well');
  ok(!P.camoState('monstor', 'gold', R({ g: { monstor: [500, 200, 0, 90, 3, 5] } })).got, 'GOLD without the six'); for (const g of ['rpg', 'scotch']) ok(P.camosOf(g).every(id => !P.camoState(g, id, R({})).list.some(t => /headshot/.test(t.say))), `${g} asks for headshots`);
  const full = Object.fromEntries(P.GUN_IDS.map(g => [g, [200, 80, 30, 40, 9, 6]])), some = { ...full }; delete some.xbow; ok(!P.camoState('ketchup', 'darkmatter', R({ g: some })).got && P.camoState('ketchup', 'darkmatter', R({ g: full })).got, 'DARK MATTER should be GOLD on all thirteen');
  ok(!P.camoState('ketchup', 'greens', R({ g: full })) && !P.camoState('laser', 'gold', R({})), 'a camo that gun doesn\'t have');
  // the trophies: forty, each one can be got, and the last with all the others
  const keys = new Set([...Object.keys(P.KEYS), 'kills', 'heads', 'life', 'camos', 'golds', 'dark', 'all']); ok(TROPHIES.length === 40 && new Set(TROPHIES.map(t => t.id)).size === 40 && new Set(TROPHIES.map(t => t.name)).size === 40, `${TROPHIES.length} trophies, or two the same`);
  for (const t of TROPHIES) { ok(keys.has(t.key) && t.n > 0 && (!P.KEYS[t.key] || t.n <= P.KEYS[t.key][0]), `${t.id} can't be got: ${t.key} ${t.n}`); ok(!P.KEYS[t.key] || !P.KEYS[t.key][2] || t.n <= P.KEYS[t.key][1], `${t.id}: more than a game can hold`); }
  ok(got({}) === '' && P.trophies(R({ n: Object.fromEntries(Object.keys(P.KEYS).map(k => [k, P.KEYS[k][0]])), g: full })).every(t => t.got), 'with everything done, every trophy should be got (and none with nothing)'); { const L = P.trophies(R({ n: Object.fromEntries(Object.keys(P.KEYS).map(k => [k, P.KEYS[k][0]])), g: some })); ok(!L.find(t => t.id === 'bed').got && L.filter(t => !t.got).length === 2, 'the last one should wait for all the others'); }
  // put together; rubbish
  const M = P.merge({ n: { bites: 5, tvs: 9 }, g: { ketchup: [9, 1, 0, 2, 0, 1] }, w: { ketchup: 'stout' }, wt: 5 }, { n: { bites: 8 }, g: { ketchup: [7, 3, 0, 1, 0, 1], beans: [1, 0, 0, 0, 0, 1] }, w: { ketchup: 'tall' }, wt: 9 }); ok(M.n.bites === 8 && M.n.tvs === 9 && M.g.ketchup.join() === '9,3,0,2,0,1' && M.g.beans[0] === 1 && M.w.ketchup === 'tall', 'merge: ' + JSON.stringify(M));
  ok(JSON.stringify(P.clean({ n: { bites: 'x', tvs: -3, nope: 5, veg: 1e12 }, g: { ketchup: 'no', brown: [1, NaN, {}, null, 'q', 1] }, w: { ketchup: '<b>', brown: 5 }, wt: 'x' })) === JSON.stringify({ n: { veg: 1e5 }, g: { brown: [1, 0, 0, 0, 0, 1] }, w: {}, wt: 0 }), 'clean let rubbish through');
  // counting: a game's most, only what's earned goes on, nothing in developer mode. (Nothing's drawn: no game is on)
  P.newGame(); for (let i = 0; i < 40; i++) P.count('tvs', 50); P.count('nope', 5); P.count('bites', -5); P.count('bites', NaN); P.flush(true); ok(P.rec().n.tvs === 100 && !P.rec().n.bites && !P.rec().n.nope, `one game's tellies: ${JSON.stringify(P.rec().n)}`); P.newGame(); P.count('tvs', 5); P.flush(true); ok(P.rec().n.tvs === 105, 'the next game\'s should add on');
  ok(!pickCamo('ketchup', 'stout') && !myCamo('ketchup'), 'a camo that isn\'t earned went on'); P.gunKill('ketchup', false, 1); P.gunKill('ketchup', true, 2); P.gunKill('ketchup', false, 1); P.gunBomb('ketchup'); P.gunRound(true); P.gunRound(true); ok(P.rec().g.ketchup.join() === '3,1,1,1,1,2', `three kills, two in one life, a bomb and a round won: ${P.rec().g.ketchup}`);
  ok(pickCamo('ketchup', 'stout') && myCamo('ketchup') === 'stout' && !pickCamo('ketchup', 'tall') && myCamo('ketchup') === 'stout' && !pickCamo('ketchup', 'greens'), 'three kills should put JUST THE ONE on the pistol, and nothing else'); ok(JSON.parse(localStorage.getItem('rs_rec')).by[''].w.ketchup === 'stout', 'not saved'); ok(pickCamo('ketchup', null) && !myCamo('ketchup'), 'it won\'t come off');
  sessionStorage.setItem('rs_dev', '1'); P.newGame(); P.count('bites', 40); P.gunKill('beans', false, 1); P.flush(true); sessionStorage.removeItem('rs_dev'); P.flush(true); ok(!P.rec().n.bites && !P.rec().g.beans, 'developer mode counted');
  // before this phone had an account, what was done is the account's
  localStorage.setItem('rs_fcode', 'ABC234'); ok(P.rec().n.tvs === 105 && !JSON.parse(localStorage.getItem('rs_rec')).by.ABC234, 'the account should start with what was done before it'); P.count('tvs', 1); P.flush(true); { const by = JSON.parse(localStorage.getItem('rs_rec')).by; ok(by.ABC234.n.tvs === 106 && !by[''], 'saved under the account'); } localStorage.setItem('rs_fcode', 'XYZ234'); ok(!P.rec().n.tvs, 'somebody else\'s account has this one\'s record');
  return { out, KEYS: P.KEYS, GUN_MAX: P.GUN_MAX, GUNS: P.GUN_IDS };
};
async function rules(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.goto('http://game.local/index.html'); await sleep(800); const r = await p.evaluate(RULES); for (const m of r.out) C.ok(false, 'rules: ' + m); C.ok(!p.errors.length, 'rules: page errors: ' + p.errors.slice(0, 3).join(' | '));
  // the server's own list: the same names and the same tops
  const src = fs.readFileSync(path.join(ROOT, 'server/worker.js'), 'utf8'), cut = (n) => new Function('return ' + src.match(new RegExp(`const ${n} = ([\\s\\S]*?);\\n`))[1])(), SR = cut('REC'), tops = src.match(/const GUN_TOP = (\[[^\]]*\])/)[1];
  C.ok(Object.keys(SR).sort().join() === Object.keys(r.KEYS).sort().join() && Object.keys(SR).every(k => SR[k][0] === r.KEYS[k][0] && !SR[k][1] === !!r.KEYS[k][2]), 'the server and the game count different things'); C.ok(cut('REC_GUNS').join() === r.GUNS.join() && JSON.stringify(eval(tops)) === JSON.stringify(r.GUN_MAX), 'the server and the game have different guns');
  await p.context().close();
}

// the lobby, with somebody's record on the phone
async function lobby(b, [, w, h, mobile]) {
  const p = await newPage(b, { width: w, height: h, mobile }); await p.addInitScript((r) => { try { localStorage.setItem('rs_uname', 'big_ron_99'); if (!localStorage.getItem('rs_rec')) { localStorage.setItem('rs_rec', r); localStorage.setItem('rs_recnew', '["telly","monstor:silver"]'); } } catch (e) {} }, JSON.stringify(REC));
  await p.goto('http://game.local/index.html'); await until(p, () => window.LobbyUI && document.querySelector('.playbtn')); await p.evaluate(lib('textcheck.js')); await p.evaluate(lib('btncheck.js')); await p.evaluate(() => document.querySelector('.playbtn').click()); await until(p, () => LobbyUI.state.pg === 'home'); return p;
}
const fits = async (C, p, what) => { const r = await p.evaluate(async () => ({ t: window.__textCheck(document.querySelector('#lob')).filter(x => !(x.kind.startsWith('cut off') && [...document.querySelectorAll('#lob .sl .cp')].some(c => c.textContent === x.text))).map(x => `${x.kind}: "${x.text}"${x.by ? ' by "' + x.by + '"' : ''}`), b: (await window.__btnCheck('#lob')).map(x => x.what + ' ' + x.why), side: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll('#lob *')].filter(e => [...e.childNodes].some(c => c.nodeType === 3 && c.data.trim()) && e.offsetWidth > 2 && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent.slice(0, 20)), low: [...document.querySelectorAll('#lob button')].filter(e => e.offsetWidth && Math.min(e.offsetWidth, e.offsetHeight) < 40).map(e => e.textContent.slice(0, 20)) }));
  C.ok(!r.t.length, `${what}: words: ${r.t.slice(0, 4).join(' | ')}`); C.ok(!r.b.length, `${what}: buttons: ${r.b.slice(0, 4).join(' | ')}`); C.ok(!r.side, `${what}: slides sideways`); C.ok(!r.small.length, `${what}: tiny words: ${r.small.slice(0, 3)}`); C.ok(!r.low.length, `${what}: buttons too small to press: ${r.low.slice(0, 3)}`); };
const camo = (p, f, ...a) => p.evaluate(async ([f, a]) => { const M = await import('/js/camopage.js'); return M[f](...a); }, [f, a]);
async function locker(C, b, size) {
  const n = size[0], p = await lobby(b, size); await p.evaluate(() => LobbyUI.act.tab('squad')); await sleep(400); C.ok(await p.$('#lob .bs [data-a="go:camo"]'), `${n}: no GUN CAMOS button in the locker`); await p.click('#lob .bs [data-a="go:camo"]');
  C.ok(await until(p, () => document.querySelectorAll('.gc-t').length === 9 && document.querySelectorAll('.gc-guns .cp').length === 13), `${n}: thirteen guns and nine camos should be up`); C.ok((await camo(p, 'state')).gun === 'monstor', `${n}: it should open on the gun with something new`);
  C.ok(await until(p, () => import('/js/camopage.js').then(M => M.state().live && M.state().tiles >= 9 && M.look().draws > 0)), `${n}: the gun or the camos' pictures never came: ${JSON.stringify(await camo(p, 'state'))}`); await sleep(300); await fits(C, p, `camos ${n}`); await p.evaluate(() => { const s = document.querySelector('.gc-in'); if (s) s.scrollTop = 0; document.querySelector('.gc-guns').scrollLeft = 0; }); await pic(p, 'camos_' + n);
  if (n === 'phone') {
    const L = await camo(p, 'look'); C.ok(L.draws <= 8 && L.tris < 40000 && L.programs <= 4, `the gun should be cheap to draw: ${JSON.stringify(L)}`); C.ok(await p.$eval('[data-c="silver"]', e => /NEW/.test(e.textContent) && e.classList.contains('got')), 'the new one should say NEW'); C.ok(await p.$eval('[data-c="darkmatter"]', e => e.classList.contains('no') && /1\/13/.test(e.textContent)), 'DARK MATTER should say one gun of thirteen');
    const worn = () => p.evaluate(() => import('/js/camos.js').then(M => M.myCamo('monstor'))), tap = async (id) => { await p.tap(`[data-c="${id}"]`); await sleep(150); }; C.ok(!(await worn()), 'nothing on it yet'); await tap('gold'); C.ok((await worn()) === 'gold' && await p.$eval('[data-c="gold"]', e => e.classList.contains('on')), 'an earned one should go on with a tap'); await tap('darkmatter'); C.ok((await worn()) === 'gold' && /GOLD on all 13 guns/.test(await p.$eval('.gc-d', e => e.textContent)), 'one that isn\'t earned should say how, and stay off'); await tap('gold'); await tap('gold'); C.ok(!(await worn()), 'a tap on the one that\'s on should take it off');
    await tap('greens'); await p.tap('.gc-st [data-n="1"]'); await sleep(200); C.ok((await camo(p, 'state')).gun === 'baguette' && /BATTLE RIFLE/.test(await p.$eval('.gc-nm', e => e.textContent)), 'the arrow should bring the next gun'); C.ok(await p.$$eval('.gc-t.got', e => e.length) === 0, 'nothing earned on that one');
    C.ok(!(await p.evaluate(() => JSON.parse(localStorage.getItem('rs_recnew')).includes('monstor:silver'))), 'looked at, it isn\'t new any more'); await p.click('#lob .hd [data-a="back"]'); C.ok(await p.evaluate(() => LobbyUI.state.pg) === 'squad', 'BACK should go to the locker');
    C.ok(await until(p, () => import('/js/camopage.js').then(M => !M.state().open && !M.state().live && M.state().tiles === 0)), 'the page wasn\'t let go of when it was left'); const left = await p.evaluate(async () => { const M = await import('/js/weapons/mat.js'), m = M.wpnMaterial(); return { env: !!m.envMap, hold: ((m._listeners || {}).dispose || []).length, kept: (await import('/js/camos.js')).CAMOS.filter(c => M.camoReady(c.id)).map(c => c.id) }; }); C.ok(!left.env && !left.hold && !left.kept.includes('darkmatter') && !left.kept.includes('gold'), `left behind: ${JSON.stringify(left)}`);
  }
  C.ok(!p.errors.length, `camos ${n}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
}
async function page(C, b, size) {
  const n = size[0], p = await lobby(b, size); await p.evaluate(() => LobbyUI.act.tab('scores')); await sleep(300); if (n === 'phone') C.ok(/1/.test(await p.$eval('[data-a="board:trophies"]', e => (e.querySelector('.bdg') || {}).textContent || '')), 'the TROPHIES button should say one\'s new'); await p.click('[data-a="board:trophies"]');
  const drawn = () => [...document.querySelectorAll('.tr-c canvas')].length === 40 && [...document.querySelectorAll('.tr-c canvas')].every(c => c.getContext('2d').getImageData(64, 60, 1, 1).data[3] > 0); C.ok(await until(p, drawn), `${n}: forty trophies, all drawn`); await sleep(200); await p.evaluate(() => { document.querySelector('#lob .sc').scrollTop = 0; }); await pic(p, 'trophies_' + n); await fits(C, p, `trophies ${n}`);
  if (n === 'phone') { const r = await p.evaluate(() => ({ got: [...document.querySelectorAll('.tr-c.got')].length, top: document.querySelector('.tr-top h2').textContent, neu: [...document.querySelectorAll('.tr-c .new')].map(e => e.parentNode.querySelector('b').textContent).join(), prog: [...document.querySelectorAll('.tr-c')].find(e => /FRIDGE/.test(e.textContent)).querySelector('.tr-p em').textContent, left: JSON.parse(localStorage.getItem('rs_recnew')).join() }));
    C.ok(r.got > 5 && r.top === `${r.got} OF 40` && r.neu === 'NOTHING ON ANYWAY' && r.prog === '2,140/10,000' && r.left === 'monstor:silver', JSON.stringify(r)); await p.click('[data-a="board:eatoff"]'); await sleep(200); C.ok(await p.$eval('#lob-lb', e => !e.querySelector('.tr-c')), 'the boards should come back'); }
  C.ok(!p.errors.filter(e => !/leaderboard|\/lb|\/fr|Failed to load|ERR_/.test(e)).length, `trophies ${n}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
}
async function game(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'snd' }); await p.evaluate(lib('hudoverlap.js'));
  await p.evaluate(() => { window.__quiet = () => { const e = document.getElementById('sd-splash'); if (e) e.classList.remove('on'); document.body.classList.remove('sd-splash-on'); }; RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 200 && !(s.phase === 'buy' && s.pickOpen); i++) RS.sim(1 / 30); s.botsIn(99); s.closePicker(); s.H.ends = s.clock; for (let i = 0; i < 20 && s.phase !== 'live'; i++) RS.sim(1 / 30); });
  // three with whatever's in hand, by the host's own reckoning, the last while an attack's scene is on
  const kill = (hs) => p.evaluate(async (hs) => { const s = RS.director.snd, me = s.mine(), e = [...s.F.values()].find(f => f.team !== me.team && f.alive), { GUN } = await import('/js/sndkit.js'); s.hostDamage(e.id, s.me, 200, hs ? 1 : 0, null, GUN[s.my.gun]); RS.sim(1 / 30); return s.my.gun; }, hs), notes = () => p.evaluate(() => RSUI.notes().filter(n => n.cls === 'trophy').map(n => ({ k: n.key, up: n.up })));
  const g = await kill(true); await sleep(500); const big = await p.evaluate(() => [document.getElementById('sd-splash').classList.contains('on'), RSUI.notes().some(n => n.cls === 'trophy' && n.up)]); C.ok(!(big[0] && big[1]), 'the notice came up over the round\'s own big news'); await p.evaluate(() => { window.__quiet(); window.__run = setInterval(() => RS.sim(1 / 30), 120); }); C.ok(await until(p, () => RSUI.notes().some(n => n.key === 'got:warning' && n.up), null, 8000), `the first kill's trophy never showed: ${JSON.stringify(await notes())} ${await p.evaluate(() => RSUI.state)}`); await sleep(700);
  const where = await p.evaluate(() => { const r = document.querySelector('#rs-notes [data-cls="trophy"]').getBoundingClientRect(); return { box: [r.left, r.top, r.right, r.bottom].map(Math.round), over: window.__hudOverlap().filter(o => /rs-note/.test(o.a + o.b)).map(o => o.a + ' x ' + o.b), text: document.querySelector('#rs-notes [data-cls="trophy"]').innerText }; }); await pic(p, 'notice');
  C.ok(where.box[3] < 844 * 0.3 && where.box[0] >= 0 && where.box[2] <= 390, `the notice should be at the top, out of the middle: ${where.box}`); C.ok(!where.over.length, `the notice is on something: ${where.over.slice(0, 3).join(' | ')}`); C.ok(/WARNING SHOT/.test(where.text) && /BRONZE TROPHY/.test(where.text), where.text);
  await p.evaluate(() => { globalThis.RS_ATKSCENE = true; }); await kill(false); await kill(false); await sleep(900); const held = await notes(); C.ok(held.length >= 1 && held.some(n => n.k === `got:${g}:stout` || n.k.startsWith(`got:${g}:`)) && !held.some(n => n.up), `with an attack's scene on, the notices should wait: ${JSON.stringify(held)}`); await p.evaluate(() => { window.__quiet(); globalThis.RS_ATKSCENE = false; });
  C.ok(await until(p, (g) => RSUI.notes().some(n => n.key.startsWith(`got:${g}:`) && n.up), g, 14000), `the camo's notice never came after the scene: ${await p.evaluate(() => JSON.stringify([RSUI.state, RSUI.layer, document.body.className, RSUI.notes().map(n => [n.key, n.cls, n.up]), document.getElementById('sd-pop').className, document.getElementById('sd-multi').className]))}`); const r = await p.evaluate(() => { clearInterval(window.__run); const s = RS.director.snd; s.hostEnd(s.mine().team, 'wiped'); RS.sim(1 / 30); return JSON.parse(localStorage.getItem('rs_rec')).by['']; });
  C.ok(r && r.g[g] && r.g[g].join() === '3,1,1,1,0,3', `three kills, one headshot, in one life, and the round won: ${JSON.stringify(r && r.g)}`); C.ok(!p.errors.length, 'game: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
}

export default async function () {
  const C = checker('trophies'), on = (k) => PARTS.includes(k); if (on('server')) await server(C); if (!['rules', 'locker', 'page', 'game'].some(on)) return C.fails;
  const b = await launch(), size = SIZES.filter(s => !process.env.SIZE || process.env.SIZE.split(',').includes(s[0]));
  if (on('rules')) await rules(C, b); if (on('locker')) for (const s of size) await locker(C, b, s); if (on('page')) for (const s of size) await page(C, b, s); if (on('game')) await game(C, b);
  await b.close(); return C.fails;
}
