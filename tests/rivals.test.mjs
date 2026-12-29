// RIVALRIES (js/rivals.js): the count of who beats who, by username, on your own phone.
//   plain Node: what's counted and what isn't (no username, odd characters, developer mode, fakes, a flood), the cap of 60,
//   a damaged store, and the end-of-game line.
//   a real phone hosting a local room with stand-ins: the lobby's card, RIVALS on your own page in SCORES, then a game
//   where one of them knocks you down (counted, the line, the receipt's award), one with a username made of markup isn't.
// RIV=unit: the Node part alone. SHOT=<folder>: screenshots.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, pickGame, tapIn } from './lib/room.mjs';
import WebSocket from 'ws';

const RIV = process.env.RIV || '', SHOT = process.env.SHOT || '';
const BEN = { id: 'BCDEFG', u: 'Ben_99' }, CHLOE = { id: 'CDEFGH', u: 'xX_Chloe_Xx' };
const seed = [{ ...BEN, at: 2, c: { kod: 13, ko: 4, sdd: 2, sdk: 5 } }, { ...CHLOE, at: 1, c: { eow: 3, fvl: 1 } }];

async function unit(C) {
  const kept = new Map(), ses = new Map(), box = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const was = [globalThis.localStorage, globalThis.sessionStorage, globalThis.window, globalThis.document];
  Object.defineProperty(globalThis, 'localStorage', { value: box(kept), configurable: true, writable: true }); Object.defineProperty(globalThis, 'sessionStorage', { value: box(ses), configurable: true, writable: true });
  globalThis.window = { RSFriends: { code: () => 'MMMMMM' } }; globalThis.document = { body: null };
  try {
    const R = await import('../js/rivals.js');
    const net = { players: new Map([['p1', { fc: BEN.id, fu: BEN.u }], ['p2', {}], ['p3', { fc: CHLOE.id, fu: '<img src=x>' }], ['p4', { fc: 'nope', fu: 'Fine_Name' }], ['p5', { fc: 'MMMMMM', fu: 'MyOtherPhone' }], ['7', { id: '7', fc: CHLOE.id, fu: CHLOE.u }]]) };
    for (const id of ['p2', 'p3', 'p4', 'p5', 'nobody']) C.ok(!R.record(net, id, 'ko'), `${id} was counted`);
    C.ok(!R.record(net, 'p1', 'money') && !R.record(net, 'p1', '__proto__') && !R.record(null, 'p1', 'ko'), 'nonsense counted');
    C.ok(R.record(net, 'p1', 'kod') && !R.record(net, 'p1', 'kod') && R.record(net, 7, 'ko'), 'once, not twice in a moment; a number for an id');
    C.ok(R.list().length === 2 && R.one(BEN.id).them === 1 && R.one(CHLOE.id).you === 1, `the store: ${kept.get('rs_rivals')}`);
    C.ok(R.endLine() === '', `a line for one knock-out: ${R.endLine()}`);
    for (const [k, v] of [['rs_dev', '1'], ['rs_fakes', '2']]) { ses.set(k, v); R.newGame(); C.ok(!R.record(net, 'p1', 'ko'), `counted with ${k}`); ses.delete(k); }
    const set = (c) => { kept.set('rs_rivals', JSON.stringify([{ ...BEN, at: 1, c }])); R.newGame(); };
    set({ kod: 13 }); R.record(net, 'p1', 'kod'); C.ok(R.endLine() === 'Ben_99 has knocked you out 14 times', `the owner's line: ${R.endLine()}`);
    set({ kod: 6 }); R.record(net, 'p1', 'ko'); C.ok(R.endLine() === "You've finally got one back on Ben_99", R.endLine());
    // every line there is: a dozen or so, different, short enough for a receipt
    const lines = new Set();
    for (const [a, b] of R.KINDS) for (const [c, key] of [[{ [a]: 2 }, a], [{ [b]: 2 }, b], [{ [a]: 2, [b]: 3 }, a], [{ [a]: 4, [b]: 3 }, b], [{ [a]: 2, [b]: 5 }, a], [{ [a]: 9 }, a], [{ [b]: 9 }, b], [{ [a]: 2, [b]: 1 }, a]]) { set({ ...c }); R.record(net, 'p1', key); if (R.endLine()) lines.add(R.endLine()); }
    C.ok(lines.size >= 24 && [...lines].every(l => l.length <= 62 && l.includes('Ben_99')), `${lines.size} lines, the longest ${Math.max(...[...lines].map(l => l.length))}`);
    // 60 people, the longest since goes
    kept.clear(); R.newGame(); const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    for (let i = 0; i < 70; i++) { net.players.set('n' + i, { fc: 'NNNN' + L[Math.floor(i / 24)] + L[i % 24], fu: 'mate' + i }); R.record(net, 'n' + i, 'ko'); await sleep(2); }
    const all = R.list(); C.ok(all.length === R.CAP && all.every(r => +r.u.slice(4) >= 10), `the cap: ${all.length}`);
    for (const junk of ['{', '{"a":1}', '[null,1,{"id":"BCDEFG","u":"<b>","c":{}},{"id":"BCDEFG","u":"ok_name","c":{"ko":"9","kod":1e99,"x":1}}]']) { kept.set('rs_rivals', junk); C.ok(R.list().length <= 1 && R.list().every(r => r.you === 0 && r.them <= 99999), `a damaged store: ${junk.slice(0, 30)}`); }
  } finally {
    for (const [i, k] of ['localStorage', 'sessionStorage', 'window', 'document'].entries()) { if (was[i] === undefined) delete globalThis[k]; else Object.defineProperty(globalThis, k, { value: was[i], configurable: true, writable: true }); }
  }
}

function standIn(url, code, name, fc, fu) {
  const ws = new WebSocket(`${url}/room/${code}?name=${name}&pid=${name.toLowerCase().padEnd(10, 'x').slice(0, 10)}`), S = { send: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, stop: () => ws.close() };
  ws.on('open', () => { S.send({ t: 'hi', name, char: 'ben', v: '1', fc, fu }); S.send({ t: 'ready', r: 1 }); });
  return S;
}

async function phone(C, b, host) {
  const H = await newPage(b, { width: 390, height: 844, mobile: true });
  await H.addInitScript((s) => { try { if (!localStorage.getItem('rs_rivals')) localStorage.setItem('rs_rivals', s); } catch (e) {} }, JSON.stringify(seed));
  await openMenu(H, host.url);
  const code = await hostRoom(H, 'HOSTY', 'lewis');
  const ben = standIn(host.url, code, 'BEN', BEN.id, BEN.u), odd = standIn(host.url, code, 'ODD', 'DEFGHJ', '<img src=x onerror=window.__pwned=1>');
  await sleep(2500);
  await ev(H, () => { const x = document.querySelector('[data-a="ov:lobby"]') || document.querySelector('#lob-more'); if (x) x.click(); }); await sleep(600); await ev(H, () => { const x = [...document.querySelectorAll('#lob .hed[data-a^="whois"]')].find(q => /BEN/.test(q.textContent)); if (x) x.click(); }); await sleep(300);
  const cards = await ev(H, () => [...document.querySelectorAll('#lob .lst .row small')].map(s => s.textContent).filter(t => /ready|Ready|Host/.test(t)));
  C.ok(cards.some(t => /You 9, them 15/.test(t)) && cards.filter(t => /them/.test(t)).length === 1, `the lobby's cards: ${cards.join(' | ')}`);
  if (SHOT) await H.screenshot({ path: `${SHOT}/riv_lobby.png` });
  await ev(H, () => import('./js/leaderboard.js').then(L => L.openStats()));
  await H.waitForSelector('#lb-modal .rivals', { timeout: 30000 }); await sleep(700);
  const page = await ev(H, () => document.querySelector('#lb-modal .rivals').innerText);
  C.ok(/Ben_99/.test(page) && /xX_Chloe_Xx/.test(page) && /YOU 9/i.test(page.replace(/\s+/g, ' ')) && /THEM 15/i.test(page.replace(/\s+/g, ' ')), `RIVALS: ${page.replace(/\n/g, ' / ')}`);
  if (SHOT) await H.screenshot({ path: `${SHOT}/riv_scores.png` });
  await ev(H, () => document.querySelector('#lb-modal .close').click()); await sleep(400);
  await ev(H, () => { const x = document.querySelector('#lob .ov [data-a="close"].rb, #lob .gh2 [data-a="close"]'); if (x) x.click(); });
  await pickGame(H, 'pub', 'roam'); await tapIn(H, 60000); await sleep(1000);
  const id = await ev(H, () => RS.net.id);
  const punch = { t: 'punch', side: 'R', target: id, v: [4, 0], s: 4, at: [0, 1.5, 0] };
  ben.send(punch); ben.send(punch); odd.send(punch); await sleep(2500);      // (the second two are in your grace after the first: nothing)
  const got = await ev(H, () => ({ kod: (window.RSRivals.one('BCDEFG') || { c: {} }).c.kod, n: window.RSRivals.list().length, line: window.RSRivals.endLine(), pwned: !!window.__pwned }));
  C.ok(got.kod === 14 && got.n === 2 && !got.pwned, `after a knock-down: ${JSON.stringify(got)}`);
  C.ok(got.line === 'Ben_99 has knocked you out 14 times', `the line: ${got.line}`);
  const aw = await ev(H, () => import('./js/awards.js').then(A => A.pickAwards()));
  C.ok(aw.length <= 3 && aw[0][1] === 'RIVALRY' && aw[0][2] === got.line, `the receipt's awards: ${JSON.stringify(aw)}`);
  C.ok(!H.errors.length, `page errors: ${H.errors.slice(0, 3).join(' | ')}`);
  ben.stop(); odd.stop(); await H.close();
}

// WHERE EACH GAME COUNTS IT: the game's own method for that moment, given only what the counting needs (the rest of `this` answers anything with nothing), as told by a room's messages
async function hooks(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); if (process.env.SAY) p.on('console', (m) => /^hook /.test(m.text()) && console.log(m.text())); await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__menuShow, null, { timeout: 40000 });
  const got = await p.evaluate(async () => {
    const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? () => [][Symbol.iterator]() : k === 'then' ? undefined : any, apply: () => any, construct: () => any, set: () => true, has: () => true });
    const me = (o) => new Proxy(o, { get: (t, k) => k in t ? t[k] : any, set: (t, k, v) => { t[k] = v; return true; } });
    const load = (f) => import('./js/' + f + '.js'), R = await load('rivals'), net = { id: 'me', name: 'ME', host: true, send() {}, players: new Map([['x', { id: 'x', name: 'BEN', fc: 'BCDEFG', fu: 'Ben_99' }], ['y', { id: 'y', name: 'NO NAME' }]]) }, out = {};
    const after = async (name, f) => { console.log('hook ' + name); localStorage.removeItem('rs_rivals'); R.newGame(); let err = ''; try { await f(); } catch (e) { err = String(e && e.message).slice(0, 80); } const r = R.one('BCDEFG'); out[name] = JSON.stringify(r ? r.c : {}) + (R.list().length > 1 ? ' and somebody with no username' : '') + (r ? '' : ' ' + err); };
    const P = (await load('prophunt')).PropHunt.prototype, I = (await load('imposter')).Imposter.prototype, S = (await load('snd')).SearchDestroy.prototype, D = (await load('modes')).Director.prototype, FI = await load('fives/index'), SI = await load('salad/index');
    const folk = () => new Map([['me', { id: 'me', name: 'ME' }], ['x', { id: 'x', name: 'BEN' }], ['y', { id: 'y', name: 'NO NAME' }]]), T = (o) => me({ me: 'me', net, players: folk(), ...o });
    await after('phc', () => P.found.call(T(), { v: 'x', by: 'me' })); await after('phd', () => P.found.call(T(), { v: 'me', by: 'x' })); await after('ph-others', () => P.found.call(T(), { v: 'x', by: 'y' }));
    await after('imvd', () => I.showResult.call(T({ meeting: {} }), { ej: 'me', votes: [['x', 'me'], ['y', 'me'], ['me', 'x']] })); await after('imv', () => I.showResult.call(T({ meeting: {} }), { ej: 'x', votes: [['me', 'x'], ['y', 'x']] })); await after('imv-not-me', () => I.showResult.call(T({ meeting: {} }), { ej: 'x', votes: [['me', 'y'], ['y', 'x']] }));
    { const f = folk(); f.get('x').killedBy = 'me'; f.get('y').killedBy = 'me'; await after('imk', () => I.win.call(T({ players: f, replayDone: true, impList: ['me'], mine: () => f.get('me'), dealKey: 1 }), { side: 'imposter' })); }
    { const f = folk(); f.get('me').killedBy = 'x'; await after('imd', () => I.win.call(T({ players: f, replayDone: true, impList: ['x'], mine: () => f.get('me'), dealKey: 1 }), { side: 'imposter' })); }
    const F = (a, b2) => new Map([['me', { team: a, alive: true }], ['x', { team: b2, alive: true }]]), sd = (o) => T({ online: true, headOf: () => null, ...o });
    await after('sdk', () => S.killed.call(sd({ F: F(0, 1) }), { v: 'x', by: 'me' })); await after('sdd', () => S.killed.call(sd({ F: F(0, 1) }), { v: 'me', by: 'x' })); await after('sd-own-side', () => S.killed.call(sd({ F: F(0, 0) }), { v: 'x', by: 'me' }));
    const FP = Object.getPrototypeOf(FI.start(any)), SP = Object.getPrototypeOf(SI.start(any)), g = me({ net });
    const five = (o) => me({ g, me: 0, side: 0, room: true, touched: {}, N: { shirts: ['me', 'y', null, null, null, 'x', null, null, null, null] }, match: any, ...o }); await after('fvw', () => FP.mine.call(five(), { k: 'full', won: 0 })); await after('fvl', () => FP.mine.call(five(), { k: 'full', won: 1 })); await after('fv-draw', () => FP.mine.call(five(), { k: 'full', won: -1 }));
    // (ROCKET LEAGUE: the winners' podium comes first, and then the card; and the card twice)
    const car = (slot, side) => ({ slot, side, id: 'ben', st: { points: 5, goals: 1, saves: 0, assists: 0, demos: 0 } }), SEATS = 5, car5 = (score) => me({ g, me: 0, room: true, state: 'podium', podium: any, N: { seats: ['me', null, null, null, null, 'x', null, null, null, null] }, match: { score, cars: [car(0, 0), car(SEATS, 1)] }, who: () => 'X' });
    await after('rlw', () => { const t = car5([3, 1]); try { SP.toFull.call(t); } catch (e) {} R.newGame(); SP.toFull.call(t); }); await after('rll', () => SP.toFull.call(car5([0, 1]))); await after('rl-draw', () => SP.toFull.call(car5([1, 1])));
    const { scoreId } = await load('leaderboard').then(L => L.scoreId ? L : load('modes')); const mine = scoreId ? scoreId() : 'me', rk = (a, b2) => [{ pid: mine, n: 'ME', s: a, place: a > b2 ? 1 : 2 }, { pid: 'px', n: 'BEN', s: b2, place: a > b2 ? 2 : 1 }], dr = () => me({ mp: { net, on: true }, rkIds: new Map([['x', { pid: 'px' }]]), lastLines: [] });
    await after('eow', () => D.showRanked.call(dr(), rk(900, 400))); await after('eol', () => D.showRanked.call(dr(), rk(300, 400)));
    return out;
  });
  for (const k of ['phc', 'phd', 'imvd', 'imv', 'imk', 'imd', 'sdk', 'sdd', 'fvw', 'fvl', 'rlw', 'rll', 'eow', 'eol']) C.ok(got[k] === `{"${k}":1}`, `${k}: counted ${got[k]}`);
  for (const k of ['ph-others', 'imv-not-me', 'sd-own-side', 'fv-draw', 'rl-draw']) C.ok(/^\{\}/.test(got[k]), `${k}: nothing should count, got ${got[k]}`);
  await p.close();
}

export default async function () {
  const C = checker('rivals');
  await unit(C); if (RIV === 'unit') return C.fails;
  if (RIV !== 'room') { const q = await launch(); try { await hooks(C, q); } finally { await q.close(); } } if (RIV === 'hooks') return C.fails;
  const host = await startRoomHost(), b = await launch();
  try { await phone(C, b, host); } finally { await b.close(); await host.close(); }
  return C.fails;
}
