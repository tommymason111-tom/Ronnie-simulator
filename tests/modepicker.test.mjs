// THE GAME PICKER (menu.js makePicker), on an upright phone: one card a game with its variants grouped under it (Run the
// Pub's nights, the eat-off's players, Imposter's imposters, Free Roam's who's about), STEP 2 opening with those as
// choices, and picking never rebuilding the cards (every card used to vanish and come back, a flash, on each pick: now the
// other cards are the very same nodes after picking, and none is ever taken out). The same picker is the pause menu's
// GAME MODE, whose START plays the variant chosen. In a room, Prop Hunt's and Search & Destroy's STEP 2 asks the bots'
// difficulty, and it's the room's option the game uses. Every place card and game card has its drawn picture.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const watch = () => { const g = document.getElementById(window.__pickRoot || 'mode-grid'); window.__cards = [...g.querySelectorAll('.flip')]; window.__gone = 0;
  window.__mo && window.__mo.disconnect(); window.__mo = new MutationObserver(ms => { for (const m of ms) for (const n of m.removedNodes) if (n.nodeType === 1 && (n.matches('.flip') || n.querySelector('.flip'))) window.__gone++; }); window.__mo.observe(g, { childList: true, subtree: true }); return window.__cards.length; };
const same = () => { const g = document.getElementById(window.__pickRoot || 'mode-grid'), now = [...g.querySelectorAll('.flip')]; return { same: now.length === window.__cards.length && now.every((c, i) => c === window.__cards[i]), gone: window.__gone }; };
const inked = (sel) => [...document.querySelectorAll(sel)].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 53) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return s.size; });

export default async function () {
  const C = checker('modepicker'), b = await launch(); let host = null;
  try {
    // ---------------------------------------------------------------- the title menu
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.__menuShow && window.__modePick, null, { timeout: 60000 }); await sleep(800);
      await p.evaluate(() => window.__menuShow('place')); await sleep(700);
      const pl = await p.evaluate(inked, '#place-track canvas'); C.ok(pl.length >= 5 && pl.every(n => n > 20), `the place cards' pictures aren't drawn: ${pl}`);
      await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(700);
      const ids = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .flip')].map(c => c.dataset.id));
      C.ok(ids.includes('runpub') && ids.includes('eatoff') && ids.includes('roam') && new Set(ids).size === ids.length, `one card a game: ${ids}`);
      const md = await p.evaluate(inked, '#mode-grid canvas'); C.ok(md.every(n => n > 20), `the game cards' pictures aren't drawn: ${md}`);
      const n = await p.evaluate(watch);
      await p.evaluate(() => document.querySelector('.flip[data-id="runpub"]').click()); await sleep(400);
      const st = await p.evaluate(() => { const s = document.querySelector('#mode-grid .mp-step'); return { open: !!s && !s.hidden, sel: document.querySelector('.flip.sel').dataset.id, nights: [...s.querySelectorAll('[data-v]')].map(b => b.dataset.v), close: !!s.querySelector('.mp-x') && s.querySelector('.mp-x').getBoundingClientRect().width > 20 }; });
      C.ok(st.open && st.sel === 'runpub' && st.nights.join() === 'runpub1,runpub,runpub3' && st.close, `Run the Pub's STEP 2 (its nights, a close): ${JSON.stringify(st)}`);
      await p.evaluate(() => document.querySelector('#mode-grid [data-v="runpub3"]').click()); await sleep(300);
      await p.evaluate(() => document.querySelector('.flip[data-id="eatoff"]').click()); await sleep(300);
      const eo = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .mp-step [data-v]')].map(b => b.dataset.v));
      C.ok(eo.join() === 'chonkoff,chonkoff2', `the eat-off's players (on your own): ${eo}`);
      await p.evaluate(() => document.querySelector('#mode-grid [data-v="chonkoff2"]').click()); await sleep(300);
      const chip = await p.evaluate(() => [document.querySelector('.flip[data-id="runpub"] .mc-var').textContent, document.querySelector('.flip[data-id="eatoff"] .mc-var').textContent]);
      C.ok(/CUP FINAL/.test(chip[0]) && /2 PLAYERS/.test(chip[1]), `the cards don't show what's been chosen: ${chip}`);
      const s1 = await p.evaluate(same); C.ok(n > 3 && s1.same && !s1.gone, `picking rebuilt the cards (a flash): ${JSON.stringify(s1)}`);
      // (in the middle of a tap: every card still there, none faded)
      await p.evaluate(() => document.querySelector('.flip[data-id="everyone"]').click());
      const mid = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .flip')].filter(c => c.getClientRects().length && +getComputedStyle(c).opacity > 0.9).length);
      C.ok(mid === n, `cards disappeared while one was picked: ${mid} of ${n} showing`);
      await p.evaluate(() => document.querySelector('.flip[data-id="eatoff"]').click()); await sleep(300);
      await p.evaluate(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(700);
      const rd = await p.evaluate(() => document.getElementById('ready-mode').textContent);
      C.ok(/2 PLAYERS/.test(rd), `the eat-off came back to its 2 players and the ready screen says so: ${rd}`);
      C.ok(!p.errors.length, 'title menu: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close(); }

    // ---------------------------------------------------------------- the pause menu's GAME MODE (solo)
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'pub', mode: 'everyone' }); await sleep(800);
      await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(600);
      await p.evaluate(() => document.getElementById('pause-mode').click()); await sleep(700);
      const ids = await p.evaluate(() => [...document.querySelectorAll('#pause-mode-list .flip')].map(c => c.dataset.id));
      C.ok(ids.includes('eatoff') && ids.includes('runpub') && !ids.some(i => /^(chonkoff|runpub[13]|roam0)/.test(i)) && new Set(ids).size === ids.length, `the pause menu lists the variants as their own cards: ${ids}`);
      C.ok(await p.evaluate(() => document.querySelector('#pause-mode-list .flip.now') && document.querySelector('#pause-mode-list .flip.now').dataset.id === 'everyone'), 'the game on now isn\'t marked PLAYING');
      await p.evaluate(() => { window.__pickRoot = 'pause-mode-list'; }); await p.evaluate(watch);
      await p.evaluate(() => document.querySelector('#pause-mode-list .flip[data-id="eatoff"]').click()); await sleep(500);
      await p.evaluate(() => document.querySelector('#pause-mode-list [data-v="chonkoff2"]').click()); await sleep(300);
      const go = await p.evaluate(() => { const g = document.querySelector('#pause-mode-list .mp-go'); return g && g.textContent; });
      C.ok(/EAT-OFF · 2 PLAYERS/.test(go || ''), `STEP 2's START doesn't name the 2-player eat-off: ${go}`);
      const s1 = await p.evaluate(same); C.ok(s1.same && !s1.gone, `the pause menu's picker rebuilt its cards: ${JSON.stringify(s1)}`);
      C.ok(await p.evaluate(() => document.getElementById('pause').classList.contains('show-modes')), 'picking a card started a game straight away (STEP 2 first)');
      // the headset's panel (vrdom.js) is a picture of this same page: it draws, and pointing at a card or a choice taps it
      const vr = await p.evaluate(async () => { const { DomPanel } = await import('./js/vrdom.js'), box = document.getElementById('pause-modes'), P = new DomPanel(RS.scene, {}); P.show(() => box); await P.shoot(); P.compose();
        const at = (el) => { el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); const t = P.target({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); return t && (t.closest('.flip') || t.closest('button')); };
        const card = at(document.querySelector('#pause-mode-list .flip[data-id="runpub"]')), ch = at(document.querySelector('#pause-mode-list [data-v="chonkoff"]'));
        const out = { w: P.cv.width, h: P.cv.height, card: card && card.dataset.id, choice: ch && ch.dataset.v }; P.dispose(); return out; });
      C.ok(vr.w > 100 && vr.h > 100 && vr.card === 'runpub' && vr.choice === 'chonkoff', `the headset's panel of GAME MODE: ${JSON.stringify(vr)}`);
      await p.evaluate(() => document.querySelector('#pause-mode-list .mp-go').click());
      const ok = await p.waitForFunction(() => RS.director.fullMode === 'chonkoff2', null, { timeout: 30000 }).then(() => true, () => false);
      C.ok(ok, `START didn't play the 2-player eat-off: ${await p.evaluate(() => RS.director.fullMode)}`);
      C.ok(!p.errors.length, 'pause: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close(); }

    // ---------------------------------------------------------------- a room: the bots' difficulty is a choice
    { host = await startRoomHost(); const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
      await p.goto(`http://game.local/index.html?devmp=1&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
      await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.host && m.RO; }, null, { timeout: 90000, polling: 500 }); await sleep(800);
      await p.evaluate(() => document.getElementById('room-go').click()); await sleep(500);
      await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(700);
      for (const id of ['prophunt', 'snd']) {
        await p.evaluate((id) => document.querySelector(`.flip[data-id="${id}"]`).click(), id); await sleep(400);
        const bots = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .mp-step [data-bot]')].map(b => b.dataset.bot + (b.disabled ? '(off)' : '')));
        C.ok(bots.join() === 'easy,normal,hard', `${id}: STEP 2 doesn't ask the bots' difficulty: ${bots}`);
      }
      await p.evaluate(() => document.querySelector('#mode-grid [data-bot="hard"]').click()); await sleep(300);
      const bd = await p.evaluate(() => [window.ronnieMP.RO.roomOpts.botDiff, document.querySelector('.flip[data-id="snd"] .mc-var').textContent, document.querySelector('.flip[data-id="prophunt"] .mc-var').textContent]);
      C.ok(bd[0] === 'hard' && /HARD/.test(bd[1]) && /HARD/.test(bd[2]), `picking HARD bots didn't set the room's option: ${bd}`);
      await p.evaluate(() => document.querySelector('.flip[data-id="eatoff"]').click()); await sleep(300);
      const eo = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .mp-step [data-v]')].map(b => b.dataset.v));
      C.ok(eo.join() === 'chonkoff,chonkoffr', `the eat-off's choices in a room: ${eo}`);
      C.ok(!p.errors.length, 'room: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close(); }
  } finally { await b.close(); if (host) await host.close(); }
  return C.fails;
}
