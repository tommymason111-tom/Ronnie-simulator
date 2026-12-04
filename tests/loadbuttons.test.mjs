// NO BUTTONS ON A LOADING SCREEN (the owner 2026-12-04: "notification button showed up in loading screen ... no buttons
// show up"). The first load (#boot) and the game's loading screen (#loadscreen) sit above every button: the friends bell,
// the title's buttons, the in-game menu/chat buttons, the dev button. Checked by what's on top at each button's centre.
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';

const covered = (coverId) => {
  const cover = document.getElementById(coverId), out = [];
  const els = [...document.querySelectorAll('button, [role=button], #fr-bell, #menu-btn, #chat-btn, #dev-btn')];
  for (const el of els) { if (cover.contains(el) || !el.checkVisibility || !el.checkVisibility()) continue;
    const q = el.getBoundingClientRect(); if (q.width < 4 || q.height < 4) continue;
    const x = q.left + q.width / 2, y = q.top + q.height / 2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    const top = document.elementFromPoint(x, y); if (top && !cover.contains(top)) out.push(el.id || el.className || el.tagName); }
  return out;
};

export default async function () {
  const C = checker('loadbuttons'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    // the first load: hold the boot screen up and put the bell on (as it is for a player with a notification)
    await p.addInitScript(() => { window.__holdBoot = true; });
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
    await p.waitForFunction(() => document.querySelector('#start'), null, { timeout: 120000 });
    await sleep(4000);
    const boot = await p.evaluate((src) => { const bt = document.getElementById('boot') || (() => { const d = document.createElement('div'); d.id = 'boot'; d.innerHTML = '<div class="bl">RONNIE</div>'; document.body.appendChild(d); return d; })();
      bt.classList.remove('done'); bt.style.opacity = '1';
      if (!document.getElementById('fr-bell')) { const f = document.createElement('button'); f.id = 'fr-bell'; f.style.cssText = 'position:fixed;left:12px;top:12px;width:40px;height:40px;z-index:60'; document.body.appendChild(f); }
      return (0, eval)('(' + src + ')')('boot'); }, covered.toString());
    C.ok(!boot.length, `buttons show on top of the first loading screen: ${boot.join(', ')}`);
    // the game's loading screen, over a real game's buttons
    await startGame(p, { place: 'pub', mode: 'roam' }); await sleep(1500);
    const ls = await p.evaluate((src) => { window.__lsShow('pub', 'roam'); window.__ls('place'); return (0, eval)('(' + src + ')')('loadscreen'); }, covered.toString());
    C.ok(!ls.length, `buttons show on top of the game's loading screen: ${ls.join(', ')}`);
  } finally { await b.close(); }
  return C.fails;
}
