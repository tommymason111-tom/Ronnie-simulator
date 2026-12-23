// THE NOTIFICATION BELL IS HOME-ONLY (the owner 2026-12-05: "Notification button should be only on the Home Screen not
// every page"). Shown on the home page of the lobby; hidden on every other menu page, on the loading screen and in a game. A
// notification still arrives and is counted on the home bell. 390x844 first, then 1280x720.
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const state = () => { const L = document.querySelector('#lob .hd [data-a="bell"]'); if (L && L.checkVisibility()) { const e = L.querySelector('em'); return 'shown:' + (e.hidden ? 0 : e.textContent); }      // (the new lobby's own bell, js/lobbyui.js)
  const b = document.getElementById('fr-bell'); return !b ? 'none' : (b.hidden || !b.checkVisibility()) ? 'hidden' : 'shown:' + b.querySelector('.n').textContent; };

export default async function () {
  const C = checker('bellhome'), b = await launch(), H = await startRoomHost(), relay = '&relay=' + encodeURIComponent(H.url);
  try {
    for (const [W, Hh] of [[390, 844], [1280, 720]]) {
      const p = await newPage(b, { width: W, height: Hh, mobile: W < 900 });
      await p.addInitScript(() => localStorage.setItem('rs_notes', JSON.stringify([{ k: 'acc', id: 'AAAAAA', u: 'someone', at: Date.now() }])));
      await p.goto('http://game.local/index.html?x=1' + relay, { timeout: 120000, waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.RSFriends && RSFriends.code(), null, { timeout: 30000 });
      // the title says only the game's name (the owner, 2026-12-22): the bell waits on the lobby's home page, one tap on
      await sleep(700); C.ok(await p.evaluate(state) === 'hidden', `${W}x${Hh}: bell on the title: ${await p.evaluate(state)}`);
      await p.evaluate(() => document.querySelector('.playbtn').click()); await p.waitForFunction(() => window.LobbyUI && LobbyUI.state.pg === 'home', null, { timeout: 15000 }).catch(() => {});
      await p.waitForFunction(() => document.querySelector('#lob .hd [data-a="bell"]'), null, { timeout: 20000 }).catch(() => {}); await sleep(500);
      C.ok(await p.evaluate(state) === 'shown:1', `${W}x${Hh}: the lobby's bell with its badge: ${await p.evaluate(state)}`);
      for (const id of ['games', 'squad', 'room', 'scores', 'home']) {
        await p.evaluate((id) => LobbyUI.act.tab(id), id); await sleep(250);
        const st = await p.evaluate(state); C.ok(id === 'home' ? st === 'shown:1' : st === 'hidden', `${W}x${Hh}: page ${id}: bell ${st}`);
      }
      // it opens the notifications, all on the screen
      await p.evaluate(() => document.querySelector('#lob .hd [data-a="bell"]').click()); await sleep(600);
      const n = await p.evaluate(() => { const e = [...document.querySelectorAll('body *')].filter(x => x.checkVisibility() && /someone/.test(x.textContent) && x.children.length < 6).pop(); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); });
      C.ok(n && n[0] >= 0 && n[1] >= 0 && n[2] <= W && n[3] <= Hh, `${W}x${Hh}: the bell didn't open the notifications on the screen: ${JSON.stringify(n)}`);
      await p.context().close();
      const g = await newPage(b, { width: W, height: Hh, mobile: W < 900 });
      await g.addInitScript(() => localStorage.setItem('rs_notes', JSON.stringify([{ k: 'acc', id: 'AAAAAA', u: 'someone', at: Date.now() }])));
      await startGame(g, { place: 'pub', mode: 'roam', extra: relay }); await sleep(2500);
      C.ok(await g.evaluate(state) !== 'shown:1' && !(await g.evaluate(state)).startsWith('shown'), `${W}x${Hh}: bell in the game: ${await g.evaluate(state)}`);
      C.ok(!g.errors.length, `${W}x${Hh}: page errors: ${g.errors.slice(0, 2).join(' | ')}`); await g.context().close();
    }
  } finally { await b.close(); await H.close(); }
  return C.fails;
}
