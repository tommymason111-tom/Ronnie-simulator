// THE PHONE CLOSED THE GAME, AND SAFARI LOADED IT AGAIN (the owner, an iPhone hosting 12 on 4G: "it also is stuck on loading
// after the crash"). The host's page is loaded again in the middle of a room's game on an upright phone. Within about ten
// seconds it's settled: on its way back into the game if that's still going, or the home screen saying the game ended.
//   fakes   the dev test room: its fake players come back, and so does the game
//   ghosts  the same, the room never having heard they'd gone (4G: their lines hang there), hosting passed to one of them
//   mate    a real second phone, still playing: back into the same game with them
//   gone    everybody else has left: the home screen
//   ghost1  the only other player's line hangs there, hosting passed to them: the home screen
//   down    the room can't be reached: the home screen
//   again   it closes again while it's loading the game it went back to: the home screen, not round once more
//   slow    back in on a slow phone: one loading step takes longer than the watch waits, but it's still being made (the watch cut to 6 s here, or half of what the game took to load the first time. A load five times slower, 130 s, is never quiet for more than 5): into the game
//   stall   back in, but the game's files never come: given up on after a minute with no progress: the home screen
// CR= picks them (ghosts,gone,ghost1,again,slow unless it says; all nine take about a quarter of an hour)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { hostRoom, joinRoom, openMenu, readyUp, pickGame, tapIn, ev } from './lib/room.mjs';
import { startBot } from './lib/bots.mjs';
const PARTS = (process.env.CR || 'ghosts,gone,ghost1,again,slow').split(',');
const LIMIT = 15000;      // (about ten seconds, and what this test machine needs to open the page: counted from the page's own start)
const state = (p) => p.evaluate(() => { const on = document.querySelector('#start .screen.on'), m = window.ronnieMP; return { t: Math.round(performance.now()), ls: !!document.querySelector('#loadscreen.on'), going: !!(window.__gameOn || /^loading: /.test(window.__crashStep || '') || (document.getElementById('start') || { classList: { contains() {} } }).classList.contains('gone')),
  s: on && on.dataset.s, net: m && m.net ? m.net.status : 'none', host: !!(m && m.net && m.net.host), n: m && m.net ? m.net.players.size : 0, step: window.__crashStep, said: ((document.getElementById('game-ended') || {}).textContent || '') + '|' + ((document.getElementById('mp-status2') || {}).textContent || '') }; }).catch((e) => ({ err: String(e.message).slice(0, 60) }));
async function phone(b, host, key) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.key = key; p.relay = host.lab(key); host.links.set(key, 'g4');
  await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} }); return p; }
const quiet = (p) => p.evaluate(() => { RS.renderer.render = () => {}; });

export default async function () {
  const C = checker('crashback');
  for (const part of PARTS) {
    const host = await startRoomHost(), b = await launch(), bots = [];
    try {
      const H = await phone(b, host, 'H' + part); let G = null; const mode = ['fakes', 'ghosts', 'again', 'slow', 'stall'].includes(part) ? 'imposter2' : 'everyone';
      if (mode === 'imposter2') {
        await H.goto(`http://game.local/index.html?devmp=8&relay=${encodeURIComponent(H.relay)}`, { timeout: 240000 });
        await H.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === 8 && [...m.net.players.values()].every(q => q.ready && q.char); }, null, { timeout: 150000, polling: 500 });
      } else { await openMenu(H, H.relay); const code = await hostRoom(H, 'HOSTY', 'lewis');
        if (part === 'mate') { G = await phone(b, host, 'G'); await openMenu(G, G.relay); await joinRoom(G, code, 'MATE', 'chloe'); await readyUp(G); }
        else { const bt = startBot(host.lab('B'), code, { name: 'BOTA', char: 'harry' }); bots.push(bt); await sleep(1500); bt.send({ t: 'ready', r: 1 }); } await sleep(1500); }
      await pickGame(H, 'pub', mode); const t0 = Date.now(); await tapIn(H, 300000); const took = (Date.now() - t0) / 1000; await quiet(H); if (G) { await tapIn(G, 300000); await quiet(G); } await sleep(6000);
      const code = await ev(H, () => ronnieMP.net.code), R = [...host.rooms].find(([k]) => String(k).includes(code));
      // (properly in it, the loading screen down: closed while it's still up, the phone waits in the room instead, for the others who may be loading too: menu.js rejoin)
      await H.waitForFunction(() => { const r = JSON.parse(sessionStorage.getItem('rs_inroom') || 'null'); return !document.querySelector('#loadscreen.on') && r && r.g && !r.l; }, null, { timeout: 60000, polling: 300 }).catch(() => {});
      if (part === 'gone') bots.forEach(x => x.stop());      // (as the page closes)
      if (part === 'ghosts' || part === 'ghost1') { const peers = R[1].room.live(), hid = await ev(H, () => String(ronnieMP.net.id)), hw = peers.find(([, a]) => String(a.id) === hid)[0];
        host.links.cut(H.key, { server: 'silent' }); if (part === 'ghost1') host.links.cut('B', { server: 'silent' }); hw.closed = true; R[1].room.webSocketClose(hw, 1006, '', false); }
      if (part === 'slow') { const n = Math.max(6, Math.round(took / 2)); console.log(`  slow: ${took.toFixed(0)}s to load the first time, given up on after ${n}s quiet`); await H.addInitScript((n) => { window.__backLimit = n; }, n); }
      if (part === 'down') host.links.outage(H.key, 600000);
      if (part === 'stall') await H.route(/\/js\/main\.js/, () => {});      // (never answered)
      await H.reload({ waitUntil: part === 'stall' ? 'commit' : 'domcontentloaded', timeout: 120000 });
      if (part === 'again') { await H.waitForFunction(() => window.__gameOn || document.getElementById('start').classList.contains('gone'), null, { timeout: 40000, polling: 200 }); await H.reload({ waitUntil: 'domcontentloaded', timeout: 120000 }); }
      let s = null, at = null; const log = []; const back = ['fakes', 'ghosts', 'mate', 'slow'].includes(part);
      for (const t0 = Date.now(); Date.now() - t0 < (part === 'stall' ? 150000 : +(process.env.CR_WAIT || 40000));) { await sleep(500); s = await state(H); const k = JSON.stringify([s.ls, s.going, s.s, s.net, s.host, s.n, s.step, s.said]); if (k !== log.at(-1)?.k) log.push({ k, t: s.t }); if ((s.going && part !== 'stall') || (!s.err && !s.ls && s.s && s.s !== 'room' && s.net === 'none')) { at = s.t; break; } }
      console.log(`  ${part}: ${at === null ? 'NEVER' : (at / 1000).toFixed(1) + 's'} ${JSON.stringify(s)}`); if (process.env.CR_LOG || at === null) for (const l of log) console.log('     ' + l.t + ' ' + l.k);
      C.ok(at !== null && (at < LIMIT || part === 'stall'), `${part}: still not settled after the page was loaded again: ${JSON.stringify(s)}`);
      if (at !== null) { if (back) { C.ok(s.going, `${part}: not on the way back into the game: ${JSON.stringify(s)}`);
          await tapIn(H, 240000).catch(() => {}); const t1 = Date.now(), up = await H.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 90000, polling: 300 }).then(() => Date.now() - t1, () => -1); console.log(`  ${part}: the loading screen went ${up < 0 ? 'NEVER' : (up / 1000).toFixed(1) + 's after the game was up'} ${JSON.stringify(await ev(H, () => [window.__crashStep]).catch(() => ''))}`); const g = await ev(H, () => ({ mode: window.RS && RS.director && RS.director.fullMode, on: !!document.querySelector('#loadscreen.on'), net: ronnieMP.net && ronnieMP.net.status })); C.ok(g.mode === mode && !g.on && g.net === 'on', `${part}: didn't get back into the game: ${JSON.stringify(g)}`); }
        else { await H.waitForFunction(() => document.getElementById('game-ended'), null, { timeout: 8000, polling: 200 }).catch(() => {}); s = await state(H); if (process.env.CR_SHOT) await H.screenshot({ path: `${process.env.CR_SHOT}/${part}.png` }); C.ok(!s.ls && !s.going && /game (has )?ended/i.test(s.said), `${part}: not the home screen, saying the game ended: ${JSON.stringify(s)}`); } }
      C.ok(!H.errors.length, `${part}: page errors: ` + [...new Set(H.errors)].slice(0, 3).join(' | '));
    } catch (e) { C.ok(false, `${part}: ${String(e.message).slice(0, 300)}`); } finally { bots.forEach(x => { try { x.stop(); } catch (e) {} }); await b.close(); host.links.outage('H' + part, 0); await Promise.race([host.close(), sleep(4000)]); }
  }
  return C.fails;
}
