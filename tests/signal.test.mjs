// SIGNAL BARS (js/signal.js): four bars by each person's name in a room.
//   plain Node: a player's own number (delay, late and lost answers, gaps; steady, said at most every 3 s), what's made of
//   somebody else's (1 bar after 4.5 s of nothing, crossed out after 7), nonsense ignored.
//   a real phone hosting a local room with two stand-ins: one that says its bars and one that never does (an older version,
//   a bot). The lobby's list and name labels, a hostile value, silence, and what the phone itself sends.
// SIG=unit: the Node part alone. SIG=snd: Search & Destroy's scoreboard in a room. SHOT=<folder>: screenshots.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, pickGame, tapIn } from './lib/room.mjs';
import { startBot } from './lib/bots.mjs';
import { Meter, heard, peerBars, delayBars, barsOf, html } from '../js/signal.js';
import WebSocket from 'ws';

const SIG = process.env.SIG || '', SHOT = process.env.SHOT || '';

function unit(C) {
  C.ok([50, 180, 300, 900].map(delayBars).join() === '4,3,2,1', 'delay to bars');
  const M = new Meter(); let t = 0;
  C.ok(M.judge(t, 0, 0) === null && M.take(t) === 0, 'bars before the first answer');
  M.judge(t += 1000, 90, 0); C.ok(M.bars === 4 && M.take(t) === 4 && M.take(t) === 0, 'four bars, said once');
  M.judge(t += 1000, 500, 0); C.ok(M.bars === 4, 'one slow look dropped the bars (flicker)');
  M.judge(t += 1000, 500, 0); C.ok(M.bars === 1 && M.take(t) === 0, 'two slow looks: one bar, not said within 3 s of the last');
  C.ok(M.take(t + 3000) === 1, 'said once 3 s have gone');
  for (let i = 0; i < 3; i++) M.judge(t += 1000, 90, 0); C.ok(M.bars === 1, 'up again too soon'); M.judge(t += 1000, 90, 0); C.ok(M.bars === 2, 'up a step after four good looks');
  // answers that never come count against you
  const L = new Meter(); for (let i = 0; i < 4; i++) { L.ping(i * 2000 + 1); L.judge(i * 2000 + 1900, 90, 100); } L.judge(9000, 90, 100); L.judge(10000, 90, 100);
  C.ok(L.bars <= 2, `four lost answers leave ${L.bars} bars`);
  const G = new Meter(); G.judge(0, 90, 0); G.judge(1000, 90, 5000); G.judge(2000, 90, 6000); C.ok(G.bars === 1, `a gap in what's arriving: ${G.bars}`);

  const p = {}; heard(p, { t: 'sg' }, 0); C.ok(peerBars(p, 100) === null, 'bars for a player who never said a number');
  heard(p, { t: 'sg', b: 3 }, 0); C.ok(peerBars(p, 100) === 3, 'their number');
  for (const bad of [99, 0, -1, 2.5, '4', '<img src=x>', {}, [4], null, NaN, 1e300]) { heard(p, { t: 'sg', b: bad }, 100); heard(p, { t: 'p', sg: bad }, 100); }
  C.ok(peerBars(p, 200) === 3, `nonsense was believed: ${p.sig}`);
  heard(p, { t: 'p', sg: 2 }, 1000); C.ok(peerBars(p, 1100) === 2, 'the number on a pose');
  C.ok(peerBars(p, 5600) === 1 && peerBars(p, 8100) === 0, '1 bar after 4.5 s of nothing, crossed out after 7');
  heard(p, { t: 'sg', h: 1 }, 9000); C.ok(peerBars(p, 30000) === 2 && peerBars(p, 80000) === 0, 'loading a level holds it, for a minute at most');
  const net = { status: 'on', id: 'a', lastMsg: performance.now(), meter: M, players: new Map([['b"><x', { id: 'b"><x', sig: 4, heard: performance.now() }]]) };
  C.ok(barsOf(net, 'a') === M.bars && barsOf(net, 'me') === M.bars && barsOf(net, 'nobody') === null, 'whose bars are whose');
  C.ok(!/<x/.test(html(net, 'b"><x')) && /class="b4"/.test(html(net, 'b"><x')), 'an id gets into the page as markup');
}

// a stand-in: a WebSocket in the room, saying hi, and (says) its bars
function standIn(url, code, name, says) {
  const ws = new WebSocket(`${url}/room/${code}?name=${name}&pid=${name.toLowerCase().padEnd(10, 'x').slice(0, 10)}`), S = { got: [], beat: null, send: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); } };
  ws.on('message', (d) => { const m = JSON.parse(d.toString()); S.got.push({ ...m, at: Date.now() }); });
  ws.on('open', () => { S.send({ t: 'hi', name, char: 'ben', v: '1' }); if (says) { S.send({ t: 'sg', b: says }); S.beat = setInterval(() => S.send({ t: 'sg' }), 3000); } });
  S.quiet = () => clearInterval(S.beat); S.stop = () => { S.quiet(); ws.close(); };
  return S;
}
const bars = (p) => ev(p, () => Object.fromEntries([...document.querySelectorAll('#lob .ovl .row, #lob-ov .row, #lob .lst .row')].filter(r => r.querySelector('rs-sig')).map(r => [r.querySelector('b').firstChild.textContent.trim(), r.querySelector('rs-sig').className])));

async function lobby(C, b, host) {
  const H = await newPage(b, { width: 390, height: 844, mobile: true }); await openMenu(H, host.url);
  const code = await hostRoom(H, 'HOSTY', 'lewis');
  const ben = standIn(host.url, code, 'BEN', 2), old = standIn(host.url, code, 'OLDIE', 0);
  await sleep(3500);
  if (SHOT) await H.screenshot({ path: `${SHOT}/sig_home.png` });
  const tags = await ev(H, () => [...document.querySelectorAll('#crowd .nt')].map(t => `${t.querySelector('b').textContent}:${(t.querySelector('rs-sig') || {}).className || '-'}`));
  C.ok(tags.includes('BEN:b2') && tags.includes('OLDIE:none') && tags.some(x => x.startsWith('HOSTY:b')), `name labels: ${tags.join(' ')}`);
  await ev(H, () => { const x = document.querySelector('[data-a="ov:lobby"]') || document.querySelector('#lob-more'); if (x) x.click(); });
  await sleep(600);
  let got = await bars(H);
  C.ok(got.BEN === 'b2' && got.OLDIE === 'none' && /^b[1-4]$/.test(got.HOSTY), `the lobby's list: ${JSON.stringify(got)}`);
  if (SHOT) await H.screenshot({ path: `${SHOT}/sig_lobby.png` });
  for (const bad of [99, '"><img src=x onerror=window.__pwned=1>', -3, { a: 1 }]) { ben.send({ t: 'sg', b: bad }); ben.send({ t: 'p', c: 'ben', h: [0, 1.6, 0], q: [0, 0, 0, 1], l: [0, 1, 0], rh: [0, 1, 0], sg: bad }); }
  await sleep(1500); got = await bars(H);
  C.ok(got.BEN === 'b2' && !(await ev(H, () => window.__pwned)), `a hostile number: ${JSON.stringify(got)}`);
  // (looked at each second: a slow machine's page, putting the map up behind the lobby, is seconds behind what it's been sent)
  ben.quiet(); const q0 = Date.now(), seen = []; let q = 0; do { await sleep(1000); q = (Date.now() - q0) / 1000; const e = await ev(H, () => { const net = window.ronnieMP.net, p = [...net.players.values()].find(x => /ben/i.test(x.name || '')); return [p ? Math.round((performance.now() - p.heard) / 100) / 10 : -1, window.__upStats ? window.__upStats.n - window.__upStats.done : 0]; }).catch(() => []); got = await bars(H); seen.push([+q.toFixed(1), got.BEN, ...e].join(' ')); } while (q < 30 && got.BEN !== 'b0');
  console.log(`   (gone quiet: b0 after ${q.toFixed(1)} s: ${seen.slice(-6).join(' | ')})`);
  C.ok(got.BEN === 'b0', `nothing from them for ${q.toFixed(0)} s: ${JSON.stringify(got)}, ${seen.join(' | ')}`);
  if (SHOT) await H.screenshot({ path: `${SHOT}/sig_lobby_gone.png` });
  ben.send({ t: 'sg' }); await sleep(1500); got = await bars(H);
  C.ok(got.BEN === 'b2', `back again: ${JSON.stringify(got)}`);
  // what the phone sends: its number once, and otherwise a short "still here" every 3 s or so
  const hid = await ev(H, () => ronnieMP.net.id), sg = old.got.filter(m => m.t === 'sg' && m.f === hid), span = (sg.at(-1).at - sg[0].at) / 1000, withB = sg.filter(m => 'b' in m);
  C.ok(sg.length >= 3 && sg.length <= span / 2.4 + 3 && withB.length >= 1 && withB.length <= span / 3 + 1, `the phone sent ${sg.length} in ${span.toFixed(0)} s, ${withB.length} with a number`);
  console.log(`   (the phone in the lobby: ${sg.length} 'sg' in ${span.toFixed(0)} s, ${withB.length} with a number)`);
  C.ok(!H.errors.length, `page errors: ${H.errors.slice(0, 3).join(' | ')}`);
  ben.stop(); old.stop(); await H.close();
}

async function snd(C, b, host) {
  const H = await newPage(b, { width: 390, height: 844, mobile: true }); await openMenu(H, host.url);
  const code = await hostRoom(H, 'HOSTY', 'lewis');
  const bot = startBot(host.url, code, { name: 'BEN', char: 'ben' });
  await sleep(500); bot.send({ t: 'hi', name: 'BEN', char: 'ben', v: '1' }); bot.send({ t: 'ready', r: 1 }); bot.send({ t: 'sg', b: 3 });
  await sleep(800); await pickGame(H, 'pub', 'snd'); await tapIn(H, 70000); await H.waitForFunction(() => RS.director.snd && RS.director.snd.F && RS.director.snd.F.size > 1, null, { timeout: 25000, polling: 500 }).catch(() => {});
  bot.send({ t: 'sg', b: 3 }); await sleep(2500);
  await ev(H, () => RS.director.snd.showBoard(true, 60000)); await sleep(1500);
  const rows = await ev(H, () => [...document.querySelectorAll('#sd-board tr td.n')].map(t => `${t.textContent}:${(t.querySelector('rs-sig') || {}).className || '-'}`));
  if (process.env.SAY) console.log(await ev(H, () => JSON.stringify({ n: RS.director.snd.F.size, ph: RS.director.snd.phase, on: document.querySelector('#sd-board').className, ready: !!ronnieMP.ready })));
  C.ok(rows.some(r => /BEN.*:b[13]/i.test(r)) && rows.some(r => /HOSTY|YOU/i.test(r) && /:b[1-4]/.test(r)), `the scoreboard: ${rows.join(' | ')}`);
  C.ok(rows.filter(r => /BOT/.test(r)).every(r => r.endsWith(':-')), 'a bot has bars');
  if (SHOT) await H.screenshot({ path: `${SHOT}/sig_snd.png` });
  C.ok(!H.errors.length, `page errors: ${H.errors.slice(0, 3).join(' | ')}`);
  bot.stop(); await H.close();
}

export default async function () {
  const C = checker('signal');
  unit(C); if (SIG === 'unit') return C.fails;
  const host = await startRoomHost(), b = await launch();
  try { if (SIG === 'snd') await snd(C, b, host); else await lobby(C, b, host); } finally { await b.close(); await host.close(); }
  return C.fails;
}
