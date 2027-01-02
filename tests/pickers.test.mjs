// THE PICKERS (menu.js, the owner's pick at 2.31.100): MAP = a big framed picture with the map's name on a hanging pub sign
// between ‹ ›, a filmstrip of every map, what it is, and a two-column menu of its games with how many each is for; in a room
// the solo-only maps aren't on it at all. GAME = 4:3 picture cards two across, only the picked one moves (from the moment you arrive), and under them a panel: "<game> at <place>", what it is, how many it's for, and that game's own choices.
// Nothing on either screen overlaps anything else, on an upright phone, a phone on its side and a computer.
import { launch, newPage, sleep, checker, ROOT } from './lib/game.mjs';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// every visible piece of the screen that isn't inside another: none of them may overlap
const overlaps = (scr) => { const sc = document.querySelector(`.screen[data-s="${scr}"]`);
  const els = [...sc.querySelectorAll(':scope > h2, :scope > .steps, :scope > .backbtn, :scope > .stick, .mp-frame, .mp-signrow, .mp-strip, .mp-pdesc, .mp-games, .mp-cards, .mp-step')].filter(e => e.getClientRects().length);
  const R = els.map(e => [e.className || e.id || e.tagName, e.getBoundingClientRect()]), bad = [];
  for (let i = 0; i < R.length; i++) { const [n, r] = R[i]; if (r.left < -1 || r.right > innerWidth + 1) bad.push(n + ' off the side');
    for (let j = i + 1; j < R.length; j++) { const [m, q] = R[j]; if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) bad.push(n + ' / ' + m); } }
  const nx = sc.querySelector('.stick').getBoundingClientRect(); if (nx.bottom > innerHeight + 1 && sc.scrollHeight <= sc.clientHeight + 1) bad.push('NEXT off the bottom');
  return bad; };
// a fingerprint of each card's picture
const prints = (sel) => [...document.querySelectorAll(sel)].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4 * 97) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 1e9; return h; });

// where each fixed part of a screen sits (the owner: stepping through maps or games must not move the layout)
const rects = (sels) => sels.map(q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); const sc = e.closest('.mp-cards') && e !== e.closest('.mp-cards') ? e.closest('.mp-cards').scrollTop : 0;      // (a scrolled list of cards is the same layout)
  return [q, Math.round(r.left), Math.round(r.top + sc), Math.round(r.width), Math.round(r.height)]; })).flat();
const drift = (a, b) => a.length !== b.length ? ['count ' + a.length + '/' + b.length] : a.map((r, i) => r.some((v, k) => k && Math.abs(v - b[i][k]) > 1) ? r[0] + ' ' + r.slice(1) + ' -> ' + b[i].slice(1) : '').filter(Boolean);
const MAPQ = ['.mp-frame', '.mp-signrow', '.mp-sign', '.mp-ar', '.mp-strip', '#place-info', '.mp-pdesc', '.mp-games', '.mp-games ul', '.screen[data-s="place"] > .stick'];
const GAMEQ = ['.screen[data-s="mode"] .mp-cards', '.screen[data-s="mode"] .flip', '.screen[data-s="mode"] .mp-step', '.screen[data-s="mode"] .mp-info', '.screen[data-s="mode"] .mp-go', '.screen[data-s="mode"] > .stick'];

export default async function () {
  const C = checker('pickers'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__menuShow && window.__modePick, null, { timeout: 60000 }); await sleep(800);
    // ---- MAP: the sign, the strip, the games menu
    await p.evaluate(() => window.__menuShow('place')); await sleep(900);
    const map = () => p.evaluate(() => ({ cur: (document.querySelector('#place-track .scene.cur') || {}).dataset.id, sign: document.querySelector('.mp-sign').textContent, ths: [...document.querySelectorAll('.mp-th')].filter(t => !t.hidden).length,
      on: (document.querySelector('.mp-th.on') || {}).dataset.id, games: [...document.querySelectorAll('.mp-games li')].map(l => l.textContent), glab: document.querySelector('.mp-games .glab').textContent }));
    let m = await map();
    C.ok(m.cur === 'pub' && /THE OYSTERFLEET\s*MAP 1 OF 6/.test(m.sign) && m.ths === 6 && m.on === 'pub', `the map picker's sign and strip: ${JSON.stringify(m)}`);
    C.ok(m.games.length === 6 && /^6 GAMES AT THE OYSTERFLEET$/.test(m.glab) && m.games.some(g => /^GUN GAME/.test(g)) && !m.games.some(g => /SEARCH/.test(g)) && m.games.every(g => /\d–\d+$/.test(g)) && m.games.some(g => /RUN THE PUB/.test(g)), `the map's games menu (with players): ${JSON.stringify(m)}`);
    await p.evaluate(() => document.querySelector('.mp-ar[data-d="1"]').click()); await sleep(500);
    m = await map(); C.ok(m.cur === 'garden' && /MAP 2 OF 6/.test(m.sign) && m.on === 'garden' && m.games.some(g => /BARBECUE/.test(g)), `the › arrow didn't step the map: ${JSON.stringify(m)}`);
    // the next map peeks in on the right behind the frame (small, faded), the last one on the left; none at the ends; clear of the sign, strip and text
    const peek = () => p.evaluate(() => { const g = ['.l', '.r'].map(c => document.querySelector('.mp-ghost' + c)), fr = document.querySelector('.mp-frame').getBoundingClientRect(), vis = g.filter(x => !x.hidden),
      out = { ids: g.map(x => x.hidden ? '-' : x.dataset.id), vis: vis.length, bad: [] };
      for (const x of vis) { const r = x.getBoundingClientRect(), cs = getComputedStyle(x); const sideOut = x.classList.contains('r') ? r.right - fr.right : fr.left - r.left;
        if (!(sideOut > 8) || r.width > fr.width * 0.9 || +cs.opacity > 0.7 || r.left < -1 || r.right > innerWidth + 1) out.bad.push('shape ' + [sideOut, r.width, cs.opacity]);
        for (const q of document.querySelectorAll('.mp-signrow, .mp-strip, .mp-pdesc, .mp-games')) { const s = q.getBoundingClientRect(); if (r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) out.bad.push('overlaps ' + q.className); }
        if (!x.firstElementChild.getContext('2d').getImageData(0, 0, 40, 40).data.some(v => v)) out.bad.push('blank'); }
      return out; });
    let pk = await peek(); C.ok(pk.ids.join() === 'pub,shop' && !pk.bad.length, `map 2: the last and the next should peek in: ${JSON.stringify(pk)}`);
    await p.evaluate(() => document.querySelector('.mp-ar[data-d="-1"]').click()); await sleep(900);
    pk = await peek(); C.ok(pk.ids.join() === '-,garden' && !pk.bad.length, `map 1: only the next map should peek in: ${JSON.stringify(pk)}`);
    await p.evaluate(() => document.querySelector('.mp-ar[data-d="1"]').click()); await sleep(500);
    // a swipe left steps on, a swipe right steps back
    const swipe = (dx) => p.evaluate(async (dx) => { const f = document.querySelector('.mp-frame'), r = f.getBoundingClientRect(), x0 = r.left + r.width / 2, y = r.top + r.height / 2, o = { bubbles: true, pointerId: 7, isPrimary: true, pointerType: 'touch' };
      f.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x0, clientY: y })); for (let k = 1; k <= 6; k++) { f.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x0 + dx * k / 6, clientY: y })); await new Promise(r => setTimeout(r, 30)); }
      f.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x0 + dx, clientY: y })); await new Promise(r => setTimeout(r, 450)); }, dx);
    await swipe(-120); m = await map(); C.ok(m.cur === 'shop', `a swipe didn't step on: ${m.cur}`);
    await swipe(120); m = await map(); C.ok(m.cur === 'garden', `a swipe back didn't step back: ${m.cur}`);
    await p.keyboard.press('ArrowLeft'); await sleep(400); m = await map(); C.ok(m.cur === 'pub', `the arrow key didn't step the map: ${m.cur}`);
    await p.evaluate(() => document.querySelector('.mp-th[data-id="restaurant"]').click()); await sleep(400); m = await map();
    C.ok(m.cur === 'restaurant' && /MAP 4 OF 6/.test(m.sign), `tapping the strip didn't pick the map: ${JSON.stringify(m)}`);
    await p.evaluate(() => document.querySelector('.mp-th[data-id="pub"]').click()); await sleep(400);
    // THE PLACES' CARDS (howto.js CARD, assets/ink/cards): each map's big card, its thumbnail and FREE ROAM's street are the baked pictures from the
    // loading screens; every file the picker can ask for is there; no canvases beyond the picker's own; nothing's redrawn while nobody on the card moves
    const files = ['pub', 'garden', 'shop', 'restaurant'].flatMap(i => ['s', 'w', 't', 'x', 'w_life', 't_life', 'x_life'].map(k => i + '_' + k)).concat('pub_b', ['s', 'w', 't', 'x'].map(k => 'cage_' + k)), gone = files.filter(n => !fs.existsSync(path.join(ROOT, 'assets/ink/cards', n + '.webp')));
    C.ok(!gone.length, `cards missing from assets/ink/cards: ${gone}`);
    const md = crypto.createHash('md5'); for (const n of fs.readdirSync(path.join(ROOT, 'assets/ink/cards')).filter(n => n.endsWith('.webp')).sort()) md.update(n).update(fs.readFileSync(path.join(ROOT, 'assets/ink/cards', n)));
    C.ok(fs.readFileSync(path.join(ROOT, 'js/howto.js'), 'utf8').includes(`const CARD_V = '${md.digest('hex').slice(0, 8)}'`), 'the cards have changed but not their addresses (CARD_V in js/howto.js): players would be shown saved old ones. Run node tools/loadcast/bake_cards.mjs');
    const cards = [];
    for (const id of ['garden', 'shop', 'restaurant', 'pub']) { await p.evaluate(id => document.querySelector(`.mp-th[data-id="${id}"]`).click(), id); await sleep(700);
      cards.push(await p.evaluate(id => { const c = document.querySelector('#place-track .scene.cur canvas'), t = document.querySelector(`.mp-th[data-id="${id}"] canvas`); return [id, /cards\/\w+/.exec(c.__card || '') + '', /cards\/\w+/.exec(t.__card || '') + '']; }, id)); }
    C.ok(cards.every(([id, c, t]) => c === `cards/${id}_s` && t === `cards/${id}_s`), `a map's card or thumbnail isn't its new picture: ${JSON.stringify(cards)}`);
    // (a sharp screen's card is wider than 484 px: the big picture for its frame's shape. This page is a 1x one, so ask for those straight)
    const big = await p.evaluate(async () => { const out = [], S = { t: [644, 562], w: [754, 472], x: [644, 258] }; for (const id of ['pub', 'garden', 'shop', 'restaurant']) for (const k in S) { const c = document.createElement('canvas'); [c.width, c.height] = S[k];
      for (let i = 0; i < 100 && !(c.__card || '').includes(id + '_' + k + '.webp?v='); i++) { window.__howto.drawArt(c, 'place', id, { t: 1, sel: true }); await new Promise(r => setTimeout(r, 50)); } if (!(c.__card || '').includes(id + '_' + k + '.webp?v=')) out.push(id + '_' + k); } return out; });
    C.ok(!big.length, `big cards that never came: ${big}`);
    const nCv = await p.evaluate(() => document.querySelectorAll('.screen[data-s="place"] canvas').length); C.ok(nCv <= 14, `the map picker has grown extra canvases: ${nCv}`);
    // menu clicks never sound the same twice running (waveform and pitch change each click)
    await p.evaluate(() => { for (let k = 0; k < 30; k++) document.querySelector('.mp-ar[data-d="1"]:not(:disabled)') ? document.querySelector('.mp-ar[data-d="1"]:not(:disabled)').click() : document.querySelector('.mp-ar[data-d="-1"]').click(); });
    const bl = await p.evaluate(() => window.__blipLog.slice()); let same = 0; for (let i = 1; i < bl.length; i++) if (bl[i][0] === bl[i - 1][0] && bl[i][1] === bl[i - 1][1]) same++;
    C.ok(bl.length >= 20 && same === 0 && new Set(bl.map(x => x[0])).size >= 3, `menu clicks should differ every time: ${JSON.stringify(bl.slice(-8))} same=${same}`);
    await p.evaluate(() => document.querySelector('.mp-th[data-id="pub"]').click()); await sleep(400);
    // ---- GAME: still pictures until a tap, then only the picked one moves; its panel
    await p.evaluate(() => window.__menuShow('mode')); await sleep(900);
    const a1 = await p.evaluate(prints, '#mode-grid canvas'); await sleep(700); const a2 = await p.evaluate(prints, '#mode-grid canvas');
    const selIdx = await p.evaluate(() => [...document.querySelectorAll('.screen[data-s="mode"] .flip')].findIndex(c => c.classList.contains('sel')));
    C.ok(a1.length >= 5 && selIdx >= 0 && a1.every((h, i) => i === selIdx || h === a2[i]), `a game picture that isn't picked moves: ${a1} / ${a2}`);
    C.ok(selIdx >= 0 && a1[selIdx] !== a2[selIdx], `the game that's picked on entry is still (it must move straight away): ${selIdx}`);
    await p.evaluate(() => document.querySelector('.flip[data-id="runpub"]').click()); await sleep(1600);
    const ids = await p.evaluate(() => [...document.querySelectorAll('.screen[data-s="mode"] .flip')].map(c => c.dataset.id));
    const b1 = await p.evaluate(prints, '#mode-grid canvas'); await sleep(700); const b2 = await p.evaluate(prints, '#mode-grid canvas');
    const moved = ids.filter((id, i) => b1[i] !== b2[i]);
    C.ok(moved.join() === 'runpub', `only the picked game's picture should move: ${moved}`);
    const pan = await p.evaluate(() => { const s = document.querySelector('.screen[data-s="mode"] .mp-step'); return { open: !s.hidden, head: s.querySelector('.mp-info b').textContent, who: s.querySelector('.mp-who').textContent, q: (s.querySelector('.mp-q') || {}).textContent, opts: [...s.querySelectorAll('[data-v]')].map(b => b.dataset.v) }; });
    C.ok(pan.open && /^RUN THE PUB · FRIDAY NIGHT at THE OYSTERFLEET$/.test(pan.head) && /1–20 players/.test(pan.who) && pan.q === 'HOW BUSY IS IT?' && pan.opts.join() === 'runpub1,runpub,runpub3', `the picked game's panel: ${JSON.stringify(pan)}`);
    const emo = await p.evaluate(() => [...document.querySelectorAll('#mode-grid .flip b, #mode-grid .flip small, #mode-grid .mp-step, #place-info')].map(e => e.textContent).filter(t => /\p{Extended_Pictographic}/u.test(t)));
    C.ok(!emo.length, `emoji left in the pickers' words: ${emo.slice(0, 3)}`);
    // ---- nothing overlaps (phone upright, on its side, a computer), with the biggest panels
    for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
      await p.setViewportSize({ width: w, height: h }); await sleep(500);
      for (const id of ['runpub', 'eatoff']) { await p.evaluate((id) => document.querySelector(`.flip[data-id="${id}"]`).click(), id); await sleep(400);
        const bad = await p.evaluate(overlaps, 'mode'); C.ok(!bad.length, `${w}x${h} the game picker (${id}) overlaps: ${bad}`); }
      await p.evaluate(() => window.__menuShow('place')); await sleep(700);
      const bad = await p.evaluate(overlaps, 'place'); C.ok(!bad.length, `${w}x${h} the map picker overlaps: ${bad}`);
      await p.evaluate(() => window.__menuShow('mode')); await sleep(700);
      // ---- stepping through every map and every game moves nothing (±1px)
      await p.evaluate(() => window.__menuShow('place')); await sleep(600);
      await p.evaluate(() => document.querySelector('.mp-th').click()); await sleep(500);
      let base = await p.evaluate(rects, MAPQ), seen = 0; const mapIds = await p.evaluate(() => [...document.querySelectorAll('.mp-th')].map(t => t.dataset.id));
      for (const id of mapIds) { await p.evaluate((id) => document.querySelector(`.mp-th[data-id="${id}"]`).click(), id); await sleep(350); seen++;
        const clip = await p.evaluate(() => { const d = document.querySelector('.mp-pdesc'); return d.scrollHeight - d.clientHeight; }); C.ok(clip <= 1, `${w}x${h} map ${id}: the description is cut off (${clip}px)`);
        const dr = drift(base, await p.evaluate(rects, MAPQ)); C.ok(!dr.length, `${w}x${h} map ${id}: the layout moved: ${dr.slice(0, 3)}`); }
      C.ok(seen >= 5, `${w}x${h} stepped ${seen} maps`);
      await p.evaluate(() => document.querySelector('.mp-th').click()); await sleep(300);
      await p.evaluate(() => window.__menuShow('mode')); await sleep(600);
      const gids = await p.evaluate(() => [...document.querySelectorAll('.screen[data-s="mode"] .flip')].map(c => c.dataset.id));
      await p.evaluate((id) => document.querySelector(`#start .screen[data-s="mode"] .flip[data-id="${id}"]`).click(), gids[0]); await sleep(300);
      base = await p.evaluate(rects, GAMEQ);
      for (const id of gids) { await p.evaluate((id) => document.querySelector(`#start .screen[data-s="mode"] .flip[data-id="${id}"]`).click(), id); await sleep(600);
        let dr = drift(base, await p.evaluate(rects, GAMEQ)); C.ok(!dr.length, `${w}x${h} game ${id}: the layout moved: ${dr.slice(0, 3)}`);
        const vs = await p.evaluate(() => [...document.querySelectorAll('#start .screen[data-s="mode"] .mp-opts [data-v], #start .screen[data-s="mode"] .mp-opts [data-bot]')].map(b => b.dataset.v ? ['data-v', b.dataset.v] : ['data-bot', b.dataset.bot]));
        for (const [at, v] of vs) { const sel = `#start .screen[data-s="mode"] [${at}="${v}"]`, got = await p.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, sel); await sleep(250);
          if (!got) { C.ok(false, `${w}x${h} game ${id}: no button ${sel} (now ${await p.evaluate(() => (document.querySelector('#start .screen[data-s="mode"] .flip.sel') || {}).dataset.id)})`); break; }
          dr = drift(base, await p.evaluate(rects, GAMEQ)); C.ok(!dr.length, `${w}x${h} game ${id}/${v}: the layout moved: ${dr.slice(0, 3)}`); } }
      await p.evaluate(() => document.querySelector('#start .flip[data-id="runpub"]').click()); await sleep(300);
      await p.evaluate(() => window.__menuShow('mode')); await sleep(300);
    }
    await p.setViewportSize({ width: 390, height: 844 }); await sleep(400);
    // ---- the headset's panel (vrdom.js, a picture of this same page): pointing at the arrows, the strip and the cards taps them
    await p.evaluate(() => { document.body.classList.add('hero-vr'); window.__menuShow('place'); }); await sleep(700);      // (hero-vr: as in the headset, where the new lobby, js/lobbyui.js, steps aside)
    const vr = await p.evaluate(async () => { const { DomPanel } = await import('./js/vrdom.js'), THREE = await import('three'), out = {};
      const hit = async (scr, sel, tag) => { const box = document.querySelector(`.screen[data-s="${scr}"]`), P = new DomPanel(new THREE.Scene(), {}); P.show(() => box); await P.shoot(); P.compose();
        const el = document.querySelector(sel), r = el.getBoundingClientRect(), t = P.target({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); out[tag] = !!t && (t === el || el.contains(t) || t.contains(el)) && P.cv.width > 100; P.dispose(); };
      await hit('place', '.mp-ar[data-d="1"]', 'arrow'); await hit('place', '.mp-th[data-id="shop"]', 'strip'); await hit('place', '#place-track .scene.cur', 'map');
      window.__menuShow('mode'); await new Promise(r => setTimeout(r, 700)); await hit('mode', '.flip[data-id="boss"]', 'card'); await hit('mode', '#mode-grid [data-v="runpub3"], #mode-grid [data-v="bulkoff2"]', 'choice');
      return out; });
    C.ok(vr.arrow && vr.strip && vr.map && vr.card && vr.choice, `the headset's panel can't point at the pickers: ${JSON.stringify(vr)}`);
    await p.evaluate(() => document.body.classList.remove('hero-vr'));
    // ---- in a room the solo-only maps are hidden (and counted out)
    await p.evaluate(() => { window.ronnieMP.role = 'host'; document.getElementById('room-go').click(); }); await sleep(1500);
    m = await map(); const shown = await p.evaluate(() => [...document.querySelectorAll('#place-track .scene')].filter(s => s.getClientRects().length && !s.hidden).map(s => s.dataset.id));
    C.ok(/MAP \d OF 4/.test(m.sign) && m.ths === 4 && !shown.some(id => /bedroom|restaurant/.test(id)), `a room's map picker shows solo-only maps: ${JSON.stringify({ m, shown })}`);
    C.ok(m.games.length === 8, `a room's games menu at the pub: ${m.games}`);
    { await p.evaluate(() => document.querySelector('.mp-th[data-id="pub"]').click()); await sleep(500); const base = await p.evaluate(rects, MAPQ); for (const id of ['garden', 'shop', 'pub']) { await p.evaluate((id) => document.querySelector(`.mp-th[data-id="${id}"]`).click(), id); await sleep(350);
        const dr = drift(base, await p.evaluate(rects, MAPQ)); C.ok(!dr.length, `a room map ${id}: the layout moved: ${dr.slice(0, 6)} ${JSON.stringify(await p.evaluate(rects, MAPQ))}`); } }
    for (let k = 0; k < 4; k++) await p.evaluate(() => document.querySelector('.mp-ar[data-d="1"]').click());
    await sleep(300); m = await map(); C.ok(/MAP 4 OF 4/.test(m.sign) && !/BEDROOM|PORTION/.test(m.sign), `stepping a room's maps reached a solo-only one: ${m.sign}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.close();
  } finally { await b.close(); }
  return C.fails;
}
