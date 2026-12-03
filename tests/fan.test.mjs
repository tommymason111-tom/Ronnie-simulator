// THE CARD FAN (menu.js fan(), the title menu's place and game pickers), on an upright phone: the picked card faces you with its
// neighbours fanned out either side, "GAME 2 OF 5" between arrows, a strip of every option, the "1 · MAP / 2 · GAME" steps, and under
// the cards ONLY "<game> at <place>", what it is and how many it's for. A swipe, the arrows, the keyboard and the strip change the pick.
import { launch, newPage, sleep, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('fan'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__menuShow && window.__modePick, null, { timeout: 60000 }); await sleep(800);
    await p.evaluate(() => window.__menuShow('mode')); await sleep(900);
    const q = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.textContent : null; }, sel);
    const peek = () => p.evaluate(() => { const st = document.querySelector('#mode-grid .fan-stage').getBoundingClientRect(), cs = [...document.querySelectorAll('#mode-grid .flip')];
      const vis = cs.filter(c => { const r = c.getBoundingClientRect(), o = +c.style.opacity; return o > 0.3 && r.right > st.left + 8 && r.left < st.right - 8; }).length;
      return { vis, sel: cs.findIndex(c => c.classList.contains('sel')), cnt: document.querySelector('#mode-grid .fan-cnt').textContent, steps: [...document.querySelectorAll('.screen[data-s="mode"] .steps button')].map(x => x.textContent + (x.classList.contains('on') ? '*' : '')) }; });
    let s = await peek();
    C.ok(s.vis >= 2, `no neighbour card peeks in beside the picked one: ${JSON.stringify(s)}`);
    C.ok(/^GAME 1 OF \d+$/.test(s.cnt), `the counter isn't "GAME 1 OF n": ${s.cnt}`);
    C.ok(s.steps.join() === '1 · MAP,2 · GAME*', `the step bar: ${s.steps}`);
    // under the cards: only "<game> at <place>", its words, and the players
    const info = await p.evaluate(() => [...document.querySelector('#mode-grid .mp-info').children].map(e => e.textContent));
    C.ok(info.length === 3 && /^THE WHOLE SQUAD at THE OYSTERFLEET$/.test(info[0]) && info[1].length > 20 && /^\d+(–\d+)? players?$/.test(info[2]), `the text under the cards: ${JSON.stringify(info)}`);
    // a swipe left (touch-style pointer events) steps to the next card and picks it
    const drag = (dx) => p.evaluate(async (dx) => { const tr = document.querySelector('#mode-grid .fan-stage'), bb = tr.getBoundingClientRect(), x0 = bb.left + bb.width / 2, y0 = bb.top + bb.height / 2;
      const ev = (t, cx) => tr.dispatchEvent(new PointerEvent(t, { clientX: cx, clientY: y0, pointerId: 7, bubbles: true, button: 0 }));
      ev('pointerdown', x0); ev('pointermove', x0 + dx / 2); ev('pointermove', x0 + dx); ev('pointerup', x0 + dx); await new Promise(res => setTimeout(res, 500)); }, dx);
    await drag(-120); s = await peek(); C.ok(s.sel === 1 && s.cnt.startsWith('GAME 2 OF'), `a swipe left didn't pick the next game: ${JSON.stringify(s)}`);
    await p.keyboard.press('ArrowRight'); await sleep(500); s = await peek(); C.ok(s.sel === 2, `the arrow key didn't step on: ${JSON.stringify(s)}`);
    await p.keyboard.press('ArrowLeft'); await sleep(500); await drag(120); await sleep(300); s = await peek(); C.ok(s.sel === 0, `a swipe right and the left arrow didn't come back: ${JSON.stringify(s)}`);
    const t2 = await p.evaluate(async () => { const f = document.querySelector('#mode-grid .fan-th[data-t="3"]'); f.click(); await new Promise(r => setTimeout(r, 500)); return document.querySelector('#mode-grid .mp-info b').textContent; });
    C.ok(/ at THE OYSTERFLEET$/.test(t2) && !/WHOLE SQUAD/.test(t2), `the strip didn't pick a game: ${t2}`);
    // a game for a room has its real range
    const who = await p.evaluate(() => window.__modePick.cardsFor('pub', true).map(m => m.id));
    C.ok(who.includes('imposter'), 'room games missing');
    // the map step
    await p.evaluate(() => window.__menuShow('place')); await sleep(900);
    const m = await p.evaluate(() => ({ cnt: document.querySelector('.screen[data-s="place"] .fan-cnt').textContent, ths: document.querySelectorAll('.screen[data-s="place"] .fan-th').length }));
    C.ok(m.cnt === 'MAP 1 OF 5' && m.ths === 5, `the map step: ${JSON.stringify(m)}`);
    await p.keyboard.press('ArrowRight'); await sleep(500);
    const m2 = await p.evaluate(() => document.querySelector('#place-track .scene.cur').dataset.id + '|' + document.querySelector('.screen[data-s="place"] .fan-cnt').textContent);
    C.ok(/MAP 2 OF 5/.test(m2), `the arrow key didn't step the map: ${m2}`);
    // in a room the solo-only maps are hidden (and counted out), and no card's words show through another's
    await p.evaluate(() => { window.ronnieMP.role = 'host'; document.getElementById('room-go').click(); }); await sleep(1500);
    const mp3 = await p.evaluate(() => ({ cnt: document.querySelector('.screen[data-s="place"] .fan-cnt').textContent, ths: document.querySelectorAll('.screen[data-s="place"] .fan-th').length, ops: [...document.querySelectorAll('#place-track .scene:not([hidden])')].map(c => +c.style.opacity).filter(o => o > 0 && o < 1).length }));
    C.ok(/^MAP \d OF 3$/.test(mp3.cnt) && mp3.ths === 3 && mp3.ops === 0, `a room's map fan: ${JSON.stringify(mp3)}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.close();
  } finally { await b.close(); }
  return C.fails;
}
