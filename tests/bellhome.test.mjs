// THE NOTIFICATION BELL IS HOME-ONLY (the owner 2026-12-05: "Notification button should be only on the Home Screen not
// every page"). Shown on the title page; hidden on every other menu page, on the loading screen and in a game. A
// notification still arrives and is counted on the home bell. 390x844 first, then 1280x720.
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const state = () => { const b = document.getElementById('fr-bell'); return !b ? 'none' : (b.hidden || !b.checkVisibility()) ? 'hidden' : 'shown:' + b.querySelector('.n').textContent; };

export default async function () {
  const C = checker('bellhome'), b = await launch(), H = await startRoomHost(), relay = '&relay=' + encodeURIComponent(H.url);
  try {
    for (const [W, Hh] of [[390, 844], [1280, 720]]) {
      const p = await newPage(b, { width: W, height: Hh, mobile: W < 900 });
      await p.addInitScript(() => localStorage.setItem('rs_notes', JSON.stringify([{ k: 'acc', id: 'AAAAAA', u: 'someone', at: Date.now() }])));
      await p.goto('http://game.local/index.html?x=1' + relay, { timeout: 120000, waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.RSFriends && RSFriends.code(), null, { timeout: 30000 });
      await p.waitForFunction(() => document.querySelector('#fr-bell:not([hidden])'), null, { timeout: 20000 }).catch(() => {}); await sleep(700);
      C.ok(await p.evaluate(state) === 'shown:1', `${W}x${Hh}: home bell with its badge: ${await p.evaluate(state)}`);
      // every other menu page (the real show() runs its rs-screen event; here the page classes are set the way it does)
      const pages = await p.evaluate(() => [...document.querySelectorAll('#start .screen')].map(s => s.dataset.s));
      for (const id of pages) {
        await p.evaluate((id) => { for (const s of document.querySelectorAll('#start .screen')) s.classList.toggle('on', s.dataset.s === id); window.dispatchEvent(new Event('rs-screen')); }, id); await sleep(150);
        const st = await p.evaluate(state); C.ok(id === 'title' ? st === 'shown:1' : st === 'hidden', `${W}x${Hh}: page ${id}: bell ${st}`);
      }
      await p.evaluate(() => { for (const s of document.querySelectorAll('#start .screen')) s.classList.toggle('on', s.dataset.s === 'title'); window.dispatchEvent(new Event('rs-screen')); }); await sleep(200);
      await p.evaluate(() => document.getElementById('loadscreen').classList.add('on')); await sleep(600);
      C.ok(await p.evaluate(state) === 'hidden', `${W}x${Hh}: bell on the loading screen`);
      await p.evaluate(() => document.getElementById('loadscreen').classList.remove('on'));
      // a real click into a menu page, then a game
      await p.evaluate(() => document.querySelector('.playbtn').click()); await sleep(900);
      C.ok(await p.evaluate(state) === 'hidden', `${W}x${Hh}: bell after PLAY (next page)`);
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
