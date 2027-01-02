// THE GAME PICKER (menu.js makePicker), on an upright phone: one card a game with its variants grouped under it (Run the
// Pub's nights, the eat-off's players, Imposter's imposters, Free Roam's who's about), 4:3 picture cards two across (tap one,
// or the keyboard's arrows) with those choices in the panel above NEXT, and picking never rebuilding the cards (every card used to vanish and come back, a flash, on each pick: now the
// other cards are the very same nodes after picking, and none is ever taken out). The same picker is the pause menu's
// GAME MODE, whose START plays the variant chosen. In a room, Prop Hunt's and Search & Destroy's STEP 2 asks the bots'
// difficulty, and it's the room's option the game uses. Every place card and game card has its drawn picture.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const watch = () => { const g = document.getElementById(window.__pickRoot || 'mode-grid'); window.__cards = [...g.querySelectorAll('.flip')]; window.__gone = 0;
  window.__mo && window.__mo.disconnect(); window.__mo = new MutationObserver(ms => { for (const m of ms) for (const n of m.removedNodes) if (n.nodeType === 1 && (n.matches('.flip') || n.querySelector('.flip'))) window.__gone++; }); window.__mo.observe(g, { childList: true, subtree: true }); return window.__cards.length; };
const same = () => { const g = document.getElementById(window.__pickRoot || 'mode-grid'), now = [...g.querySelectorAll('.flip')]; return { same: now.length === window.__cards.length && now.every((c, i) => c === window.__cards[i]), gone: window.__gone }; };
// STEP 2 inside the screen at a phone's and a tablet's sizes (a tablet's STEP 2 ran off the right edge, its HARD half off)
const fits = async (p, C, id, what) => { for (const [width, height] of [[390, 844], [820, 1180], [1180, 820]]) {
  await p.setViewportSize({ width, height }); await sleep(300);
  await p.evaluate((id) => { const c = document.querySelector(`#mode-grid .flip[data-id="${id}"]`); if (!c.classList.contains('sel') || !document.querySelector('#mode-grid .mp-step:not([hidden])')) c.click(); }, id); await sleep(500);
  for (let i = 0, was = ''; i < 20; i++) { const now = await p.evaluate(() => { const q = document.querySelector('#mode-grid .mp-step').getBoundingClientRect(); return [q.left, q.right, q.top].map(Math.round).join(); }); if (now === was) break; was = now; await sleep(350); }      // (till it's slid into place: a machine with no graphics chip takes longer over it)
  const r = await p.evaluate(() => { const s = document.querySelector('#mode-grid .mp-step'), q = s.getBoundingClientRect(), out = [...s.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1); });
    return { l: Math.round(q.left), r: Math.round(q.right), vw: innerWidth, wide: s.scrollWidth > s.clientWidth + 1, out: out.map(e => e.textContent.slice(0, 20)).slice(0, 3) }; });
  C.ok(r.l >= 0 && r.r <= r.vw && !r.wide && !r.out.length, `${what} ${width}x${height}: STEP 2 isn't inside the screen: ${JSON.stringify(r)}`);
} await p.setViewportSize({ width: 390, height: 844 }); await sleep(300); };
// the cards carry the picture, the name, the line and (a party game) its players: STEP 2's choices, ONLINE and the chillies aren't on them
const bare = (p) => p.evaluate(() => [...document.querySelectorAll('#mode-grid .flip')].filter(c => /\uE03D|ONLINE|CHILL|\d IMPOSTERS?|FRIDAY NIGHT|QUIET NIGHT|CUP FINAL|WITH THE SQUAD|JUST YOU|EVERYONE|RANKED|\d PLAYERS?\b|NORMAL|EASY|HARD|STORY MODE/.test(c.textContent.replace(c.querySelector('b').textContent, ''))).map(c => c.dataset.id + ': ' + c.textContent.trim().slice(0, 60)));
const inked = (sel) => [...document.querySelectorAll(sel)].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 53) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return s.size; });

export default async function () {
  const C = checker('modepicker'), b = await launch(); let host = null;
  try {
    // ---------------------------------------------------------------- the title menu
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.__menuShow && window.__modePick, null, { timeout: 60000 }); await sleep(800);
      await p.evaluate(() => window.__menuShow('place')); await sleep(700);
      let pl; for (let i = 0; i < 9; i++) { pl = await p.evaluate(inked, '#place-track canvas'); if (pl.every(n => n > 20)) break; await sleep(400); } C.ok(pl.length >= 5 && pl.every(n => n > 20), `the place cards' pictures aren't drawn: ${pl}`);
      await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(700);
      const ids = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .flip')].map(c => c.dataset.id));
      C.ok(ids.includes('runpub') && ids.includes('eatoff') && ids.includes('roam') && new Set(ids).size === ids.length, `one card a game: ${ids}`);
      C.ok(!(await bare(p)).length, `cards still carry chips that belong in STEP 2: ${await bare(p)}`);
      let md; for (let i = 0; i < 12; i++) { md = await p.evaluate(inked, '#mode-grid canvas'); if (md.every(n => n > 20)) break; await sleep(400); } /* (5 NIGHTS' is a picture, and it has to come) */ C.ok(md.every(n => n > 20), `the game cards' pictures aren't drawn: ${md}`);
      // the place and game screens fit an upright phone: no scrolling, no card or choice under NEXT
      const fitsPhone = async (scr) => p.evaluate((scr) => { const sc = document.querySelector(`.screen[data-s="${scr}"]`), nx = sc.querySelector('.stick').getBoundingClientRect();
        const under = [...sc.querySelectorAll('.mp-hero, .mp-signrow, .mp-strip, #place-info, .mp-cards, .mp-step, .mp-step button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > nx.top + 1 && r.top < nx.bottom; }).map(e => e.className || e.id);
        return { scroll: sc.scrollHeight > sc.clientHeight + 1, under, next: [Math.round(nx.top), Math.round(nx.bottom)], h: innerHeight }; }, scr);
      for (const id of ['runpub', 'eatoff', 'everyone']) { await p.evaluate((id) => document.querySelector(`.flip[data-id="${id}"]`).click(), id); await sleep(500);
        const f = await fitsPhone('mode'); C.ok(!f.scroll && !f.under.length && f.next[1] <= f.h, `the game picker (${id}) doesn't fit above NEXT on a phone: ${JSON.stringify(f)}`); }
      // the keyboard's arrows step the pick along the cards
      await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await sleep(400);
      const sw = await p.evaluate(() => { const cs = [...document.querySelectorAll('#mode-grid .flip')]; return { sel: cs.findIndex(c => c.classList.contains('sel')), info: document.querySelector('#mode-grid .mp-info b').textContent }; });
      C.ok(sw.sel === 2 && / at THE OYSTERFLEET$/.test(sw.info), `the arrow keys didn't step the pick: ${JSON.stringify(sw)}`);
      { const f = await fitsPhone('mode'); C.ok(!f.scroll && !f.under.length, `the game picker doesn't fit above NEXT on a phone: ${JSON.stringify(f)}`); }
      await p.evaluate(() => window.__menuShow('place')); await sleep(700);
      { const f = await fitsPhone('place'); C.ok(!f.scroll && !f.under.length, `the place picker doesn't fit above NEXT on a phone: ${JSON.stringify(f)}`); }
      const ps = await p.evaluate(async () => { document.querySelector('.screen[data-s="place"] .mp-th[data-id="shop"]').click(); await new Promise(r => setTimeout(r, 500));
        return { cur: (document.querySelector('#place-track .scene.cur') || {}).dataset.id, cnt: document.querySelector('.screen[data-s="place"] .mp-sign small').textContent, ids: [...document.querySelectorAll('.screen[data-s="place"] .mp-th')].filter(x => x.getClientRects().length).map(x => x.dataset.id), info: document.getElementById('place-info').textContent }; });
      C.ok(ps.cur === 'shop' && ps.cnt === `MAP ${ps.ids.indexOf('shop') + 1} OF ${ps.ids.length}` && ps.ids.length >= 6 && !ps.ids.includes('bedroom') && /LIDL/.test(ps.info), `the map picker didn't pick the place tapped in the strip (every map but the bedroom shows: menu.js OFF): ${JSON.stringify(ps)}`);
      await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(700);
      const n = await p.evaluate(watch);
      await p.evaluate(() => document.querySelector('.flip[data-id="runpub"]').click()); await sleep(400);
      const st = await p.evaluate(() => { const s = document.querySelector('#mode-grid .mp-step'); return { open: !!s && !s.hidden, sel: document.querySelector('.flip.sel').dataset.id, nights: [...s.querySelectorAll('[data-v]')].map(b => b.dataset.v) }; });
      C.ok(st.open && st.sel === 'runpub' && st.nights.join() === 'runpub1,runpub,runpub3', `Run the Pub's choices (its nights): ${JSON.stringify(st)}`);
      await p.evaluate(() => document.querySelector('#mode-grid [data-v="runpub3"]').click()); await sleep(300);
      await p.evaluate(() => document.querySelector('.flip[data-id="eatoff"]').click()); await sleep(300);
      const eo = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .mp-step [data-v]')].map(b => b.dataset.v));
      C.ok(eo.join() === 'bulkoff,bulkoff2', `the eat-off's players (on your own): ${eo}`);
      await p.evaluate(() => document.querySelector('#mode-grid [data-v="bulkoff2"]').click()); await sleep(300);
      const eo2 = await p.evaluate(() => document.querySelector('#mode-grid [data-v="bulkoff2"]').classList.contains('on'));
      await p.evaluate(() => document.querySelector('.flip[data-id="runpub"]').click()); await sleep(300);
      const rp = await p.evaluate(() => document.querySelector('#mode-grid [data-v="runpub3"]').classList.contains('on'));
      C.ok(eo2 && rp, `STEP 2 doesn't remember what's been chosen: ${eo2} ${rp}`);
      await fits(p, C, 'runpub', 'title menu');
      const s1 = await p.evaluate(same); C.ok(n > 3 && s1.same && !s1.gone, `picking rebuilt the cards (a flash): ${JSON.stringify(s1)}`);
      // (in the middle of a tap: every card still there, none faded)
      await p.evaluate(() => document.querySelector('.flip[data-id="everyone"]').click());
      const mid = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .flip')].filter(c => c.getClientRects().length && +getComputedStyle(c).opacity > 0.3).length);      // (the neighbours are dimmed in the carousel, never gone)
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
      C.ok(ids.includes('eatoff') && ids.includes('runpub') && !ids.some(i => /^(bulkoff|runpub[13]|roam0)/.test(i)) && new Set(ids).size === ids.length, `the pause menu lists the variants as their own cards: ${ids}`);
      C.ok(await p.evaluate(() => document.querySelector('#pause-mode-list .flip.now') && document.querySelector('#pause-mode-list .flip.now').dataset.id === 'everyone'), 'the game on now isn\'t marked PLAYING');
      await p.evaluate(() => { window.__pickRoot = 'pause-mode-list'; }); await p.evaluate(watch);
      await p.evaluate(() => document.querySelector('#pause-mode-list .flip[data-id="eatoff"]').click()); await sleep(500);
      await p.evaluate(() => document.querySelector('#pause-mode-list [data-v="bulkoff2"]').click()); await sleep(300);
      const go = await p.evaluate(() => { const g = document.querySelector('#pause-mode-list .mp-go'); return g && g.textContent; });
      C.ok(/EAT-OFF · 2 PLAYERS/.test(go || ''), `STEP 2's START doesn't name the 2-player eat-off: ${go}`);
      const s1 = await p.evaluate(same); C.ok(s1.same && !s1.gone, `the pause menu's picker rebuilt its cards: ${JSON.stringify(s1)}`);
      C.ok(await p.evaluate(() => document.getElementById('pause').classList.contains('show-modes')), 'picking a card started a game straight away (STEP 2 first)');
      // the headset's panel (vrdom.js) is a picture of this same page: it draws, and pointing at a card or a choice taps it
      const vr = await p.evaluate(async () => { const { DomPanel } = await import('./js/vrdom.js'), box = document.getElementById('pause-modes'), P = new DomPanel(RS.scene, {}); document.getElementById('pause').classList.add('in-vr'); P.show(() => box);      await P.shoot(); P.compose();
        const at = (el) => { el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); const t = P.target({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); return t && (t.closest('.flip') || t.closest('button')); };
        const card = at(document.querySelector('#pause-mode-list .flip.sel')), ch = at(document.querySelector('#pause-mode-list [data-v="bulkoff"]')), oth = at(document.querySelector('#pause-mode-list .flip[data-id="runpub"]'));
        const out = { w: P.cv.width, h: P.cv.height, card: card && card.dataset.id, choice: ch && ch.dataset.v, other: oth && oth.dataset.id }; P.dispose(); document.getElementById('pause').classList.remove('in-vr'); return out; });
      C.ok(vr.w > 100 && vr.h > 100 && vr.card === 'eatoff' && vr.choice === 'bulkoff' && vr.other === 'runpub', `the headset's panel of GAME MODE: ${JSON.stringify(vr)}`);
      await p.evaluate(() => document.querySelector('#pause-mode-list .mp-go').click());
      const ok = await p.waitForFunction(() => RS.director.fullMode === 'bulkoff2', null, { timeout: 30000 }).then(() => true, () => false);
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
      const bd = await p.evaluate(() => [window.ronnieMP.RO.roomOpts.botDiff, document.querySelector('#mode-grid [data-bot="hard"]').classList.contains('on')]);
      C.ok(bd[0] === 'hard' && bd[1], `picking HARD bots didn't set the room's option: ${bd}`);
      C.ok(!(await bare(p)).length, `a room's cards still carry chips that belong in STEP 2: ${await bare(p)}`);
      await fits(p, C, 'snd', 'room');
      await p.evaluate(() => document.querySelector('.flip[data-id="eatoff"]').click()); await sleep(300);
      const eo = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .mp-step [data-v]')].map(b => b.dataset.v));
      C.ok(eo.join() === 'bulkoff,bulkoffr', `the eat-off's choices in a room: ${eo}`);
      C.ok(!p.errors.length, 'room: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close(); }
  } finally { await b.close(); if (host) await host.close(); }
  return C.fails;
}
