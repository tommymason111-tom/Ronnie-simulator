// THE MENUS ARE OUT OF SIGHT UNDER THE LOADING SCREEN, AND COME BACK EXACTLY AS THEY WERE (index.html, #loadscreen.on ~ #start; 2026-12-22:
// WebKit's Linux build dies drawing the title, and a page loaded again in a room had it underneath). At every frame of all of it: the
// loading screen fully up = nothing in #start visible; not up = the menus are, unless a game's put them away. And on each way back:
// - covered and uncovered on every page of the menus: the same things visible, in the same places, scrolled to the same spot, the animations never started again;
//   and not one dot of them drawn: a picture through the loading screen, not only what getComputedStyle says. What says it's visible is named;
// - killed in a room, loaded again, and the room can't be reached; the same, and nobody's in the room any more: its own page, in sight;
// - a game, then MAIN MENU: the title, in sight;
// - under "Loading Ronnie…" (#boot) the title's never hidden, but nothing in it moves (index.html, #boot.over); it all moves again the moment that's gone: done as always, or the
//   other loading screen up instead of it, and with menu.js broken so that nobody ever takes it off, 15 s in. PART=pages,join,closed,game,boot
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const PART = process.env.PART || '', part = (p) => !PART || PART.split(',').includes(p);

function watch() {
  const W = window.__hide = { bad: [], covered: 0, open: 0 }, raf = window.requestAnimationFrame.bind(window);
  const f = () => { raf(f); const l = document.getElementById('loadscreen'), s = document.getElementById('start'); if (!l || !s || s.classList.contains('gone')) return; const up = l.classList.contains('on') && !l.classList.contains('fade'), v = getComputedStyle(s).visibility; W[up ? 'covered' : 'open']++; if ((v === 'hidden') !== up && W.bad.length < 5) W.bad.push(`${up ? 'in sight under the loading screen' : 'out of sight with no loading screen'} at ${Math.round(performance.now())}`); }; raf(f);
  // (everything in the menus but the falling food, which never stops: who's visible, where the page on show has its things, what's scrolled, what's moving and since when)
  window.__snap = (say) => { const s = document.getElementById('start'), all = [...s.querySelectorAll('*')].filter(e => !e.closest('#rain')), on = s.querySelector('.screen.on'), name = (e) => e.id || `${e.tagName}.${e.className && e.className.baseVal === undefined ? e.className : ''}#${all.indexOf(e)}`;
    const inSight = say ? all.filter(e => getComputedStyle(e).visibility === 'visible') : [];      // (which they are, when asked)
    return { sight: inSight.map(e => { let u = e; while (u && u !== s && getComputedStyle(u).display !== 'none') u = u.parentElement; return { e: name(e) + (e.closest('.screen') ? ' on ' + e.closest('.screen').dataset.s : ''), box: e.getClientRects().length > 0, none: u && u !== s ? name(u) : '' }; }), hidden: all.filter(e => getComputedStyle(e).visibility !== 'visible').map(name), shown: all.filter(e => getComputedStyle(e).visibility === 'visible').length, box: [...on.children].map(e => [name(e), e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight].join()), scroll: all.filter(e => e.scrollTop || e.scrollLeft).map(e => [name(e), Math.round(e.scrollTop), Math.round(e.scrollLeft)].join()),
      moving: document.getAnimations().filter(a => a.animationName && a.effect && s.contains(a.effect.target) && !a.effect.target.closest('#rain') && a.effect.getComputedTiming().iterations === Infinity).map(a => [name(a.effect.target), a.effect.pseudoElement || '', a.animationName, Math.round(a.startTime)].join()).sort() }; };
}
const page = async (b, w, h, m) => { const p = await newPage(b, { width: w, height: h, mobile: m, dsf: m ? 2 : 1, oldmenu: true }); await p.addInitScript(watch); return p; };
const right = async (p, C, tag, { covered = true } = {}) => { const r = await p.evaluate(() => ({ ...window.__hide, on: document.getElementById('loadscreen').classList.contains('on'), gone: document.getElementById('start').classList.contains('gone'), v: getComputedStyle(document.getElementById('start')).visibility, s: (document.querySelector('#start .screen.on') || { dataset: {} }).dataset.s })); console.log(`  ${tag}: ${r.covered} frames covered, ${r.open} not; now on '${r.s}'`);
  C.ok(!r.bad.length, `${tag}: the menus ${r.bad.join(', ')}`); C.ok(!covered || r.covered > 0, `${tag}: never covered, so this looked at nothing`); C.ok(!r.on && !r.gone && r.v === 'visible', `${tag}: the menus aren't back (loading screen ${r.on}, put away ${r.gone}, ${r.v})`); return r.s; };

// (how many dots of a picture aren't the colour of its first one)
const inked = (p, png) => p.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 4; k < d.length; k += 4) if (Math.max(Math.abs(d[k] - d[0]), Math.abs(d[k + 1] - d[1]), Math.abs(d[k + 2] - d[2])) > 3) n++; return n; }, png.toString('base64'));
// (all put in at the start, and switched by a class on the loading screen: a style sheet added later would work everything's style out again, and hide a thing left behind)
const PEEK = 'html,body{background:#0f0!important} body>:not(#start):not(#loadscreen),body>:not(#start):not(#loadscreen) *{visibility:hidden!important} #loadscreen.t-peek{opacity:0!important;transition:none!important} #start[data-t-all] *{visibility:hidden!important}';

async function pages(b, C, [w, h, m]) {
  const p = await page(b, w, h, m); await p.addInitScript((css) => { const o = new MutationObserver(() => { if (!document.head) return; o.disconnect(); const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); o.observe(document, { childList: true, subtree: true }); }, PEEK); await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' })); await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 }); await p.waitForFunction(() => window.__lsShow && window.__menuShow && window.LoadInk, null, { timeout: 120000 });
  await p.evaluate(() => { try { window.bootDone(); } catch (e) {} }); await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 20000 });
  await p.waitForFunction(() => document.querySelector('.herobox.three, .herobox.nothree'), null, { timeout: 60000 }).catch(() => {}); await sleep(2500);      // (Ronnie's in: turning up while the menus are covered he'd count as something changed. He's made with the page running now, so 2.5 s wasn't always enough)
  for (const s of ['title', 'players', 'mpchar', 'place', 'mode', 'ready', 'squad', 'how']) { const tag = `${w}x${h} ${s}`; await p.evaluate((s) => { window.__menuShow(s); }, s); await sleep(1300);
    if (s === 'title') C.ok(await inked(p, await p.screenshot({ timeout: 150000, caret: 'initial' })) > 1000, `${tag}: the picture check can't see the menus when they're there`);
    const u = await p.evaluate(async () => { const on = document.querySelector('#start .screen.on'), rest = (ms) => new Promise(ok => setTimeout(ok, ms)); on.scrollTop = 40; await rest(120); const before = window.__snap(), ls = document.getElementById('loadscreen'); window.__lsShow('pub', 'everyone'); await rest(900);
      window.__was = before; const sight = window.__snap(true).sight; ls.classList.add('t-peek'); await rest(150); return { sight }; });
    // (is any of it really drawn? The loading screen seen through, everything else on the page out of sight, on plain green: anything that's not green is the menus)
    const drawn = await inked(p, await p.screenshot({ timeout: 150000, caret: 'initial' })), boxed = u.sight.filter(x => x.box);
    if (u.sight.length || drawn) { const every = await p.evaluate(async () => { const st = document.getElementById('start'); st.dataset.tAll = '1'; await new Promise(ok => setTimeout(ok, 150)); const n = window.__snap().shown; delete st.dataset.tAll; return n; });
      console.log(`    ${tag}: under the loading screen ${drawn} dots of the menus drawn; ${u.sight.length} things say they're visible, ${boxed.length} of them with a place on the page (${every} still say so with every single thing named): ${u.sight.map(x => x.e + (x.none ? ` [not shown: ${x.none}]` : x.box ? '' : ' [no box]')).join('; ')}`); }
    const r = await p.evaluate(async () => { const rest = (ms) => new Promise(ok => setTimeout(ok, ms)), ls = document.getElementById('loadscreen'), before = window.__was; ls.classList.remove('t-peek'); await rest(100); ls.classList.remove('on'); const at = window.__snap(); await rest(700); const after = window.__snap(); window.LoadArt.stop(); return { before, at, after }; });      // (put away as menu.js lsOff does)
    C.ok(!drawn, `${tag}: ${drawn} dots of the menus are drawn under the loading screen (${boxed.slice(0, 6).map(x => x.e).join('; ')})`);
    if (process.env.BROWSER !== 'webkit') C.ok(!u.sight.length, `${tag}: ${u.sight.length} things still visible under the loading screen (${u.sight.slice(0, 6).map(x => x.e).join('; ')})`);      // (WebKit's getComputedStyle says a few are when they may not be: printed above, and the picture's what counts there)
    C.ok(r.before.shown > 3, `${tag}: only ${r.before.shown} things to look at`);
    for (const k of ['hidden', 'box', 'scroll', 'moving']) for (const when of ['at', 'after']) { const x = r.before[k], y = r[when][k], d = [...x.filter(q => !y.includes(q)).map(q => 'was ' + q), ...y.filter(q => !x.includes(q)).map(q => 'now ' + q)]; C.ok(!d.length, `${tag}: not back as it was, ${when === 'at' ? 'at once' : 'a moment later'} (${k}): ${d.slice(0, 4).join('; ')}`); } }
  await right(p, C, `${w}x${h} every page, covered and uncovered`); C.ok(!p.errors.length, `${w}x${h}: page errors ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}

// (the tab's own mark says it was loading a room's game: loaded again at its plain address, it tries to get back in, behind the loading screen, menu.js rejoin)
async function back(b, C, tag, relay, want) {
  const p = await page(b, 390, 844, true); await p.addInitScript(() => { if (!sessionStorage.getItem('rs_t_was')) { sessionStorage.setItem('rs_t_was', '1'); sessionStorage.setItem('rs_inroom', JSON.stringify({ code: 'QQQQ', t: Date.now(), g: 1, place: 'pub', mode: 'everyone', label: 'THE OYSTERFLEET', hint: '' })); } });
  await p.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(relay), { waitUntil: 'commit', timeout: 0 }); await p.waitForFunction(() => window.__hide && window.__hide.covered > 0, null, { timeout: 60000 }).catch(() => {}); if (process.env.SHOT_DIR) await p.screenshot({ timeout: 150000, path: `${process.env.SHOT_DIR}/${tag.replace(/\W+/g, '_')}.png` });
  await p.waitForFunction(() => { const l = document.getElementById('loadscreen'); return window.__hide.covered > 0 && !l.classList.contains('on'); }, null, { timeout: 90000 }).catch(() => {}); await sleep(800); const s = await right(p, C, tag); C.ok(s === want, `${tag}: on '${s}', not '${want}'`); await p.context().close();
}

// (Loading Ronnie… over the title. His head never arrives, so it stays up till it's told to go)
const WAYS = {
  'done, as always': () => window.bootDone(),
  'the other loading screen up instead, then gone': async () => { const l = document.getElementById('loadscreen'), bt = document.getElementById('boot'); l.classList.add('on'); bt.style.visibility = 'hidden'; bt.classList.remove('over'); await new Promise(ok => setTimeout(ok, 400)); l.classList.remove('on'); },
  'taken out of the page': () => document.getElementById('boot').remove(),
};
async function boot(b, C) {
  const open = async (js) => { const p = await page(b, 390, 844, true); await p.route(/ronnie_head/, () => {}); await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' })); if (js) await p.route(/js\/menu\.js/, r => r.fulfill({ body: js, contentType: 'application/javascript' }));
    await p.goto('http://game.local/index.html', { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction(() => document.getAnimations().some(a => a.effect && a.effect.target && a.effect.target.closest('#start')), null, { timeout: 30000 }).catch(() => {}); await sleep(300); return p; };
  const now = (p) => p.evaluate(() => { const s = document.getElementById('start'), A = document.getAnimations().filter(a => a.animationName && a.effect && a.effect.target && s.contains(a.effect.target) && a.effect.getComputedTiming().iterations === Infinity), bt = document.getElementById('boot'); return { v: getComputedStyle(s).visibility, moving: A.filter(a => a.playState === 'running').length, still: A.filter(a => a.playState === 'paused').length, up: !!bt && !bt.classList.contains('done') && getComputedStyle(bt).visibility === 'visible', at: Math.round(performance.now()), bad: window.__hide.bad }; });
  const J = JSON.stringify, broken = open('throw new Error("t: broken on purpose")');
  for (const [k, f] of Object.entries(WAYS)) { const tag = `Loading Ronnie, ${k}`, p = await open(), a = await now(p); C.ok(a.up && a.v === 'visible' && a.still > 5 && !a.moving, `${tag}: under it the title's to be there and holding still (${J(a)})`);
    await p.evaluate(f); await sleep(600); const z = await now(p); C.ok(z.v === 'visible' && !z.still && z.moving > 5 && !z.bad.length, `${tag}: the title's not in sight and moving again (${J(z)})`); console.log(`  ${tag}: ${a.still} things still under it, then ${z.moving} moving`); await p.context().close(); }
  // (nobody to take it off: it covers the page as it always did, and what's under it goes again after 15 s, whatever's gone wrong)
  const p = await broken; await p.waitForFunction(() => performance.now() > 16000, null, { timeout: 30000, polling: 200 }); const m = await now(p); C.ok(m.up && m.v === 'visible' && !m.still && !m.bad.length, `menu.js broken: ${J(m)}`); console.log(`  menu.js broken: Loading Ronnie still up at ${m.at} ms, ${m.still} things held still under it`); await p.context().close();
}

async function game(b, C) {
  const p = await page(b, 390, 844, true); await startGame(p, { place: 'bedroom', mode: 'roam' }); await sleep(1500); await p.evaluate(() => { window.__gameExit('title', { leaveRoom: true }); });
  await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'title' && !document.getElementById('start').classList.contains('gone'); }, null, { timeout: 60000 }).catch(() => {}); await sleep(1200); const s = await right(p, C, 'a game, then MAIN MENU', { covered: false }); C.ok(s === 'title', `MAIN MENU: on '${s}'`); C.ok(!p.errors.length, `MAIN MENU: page errors ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}

export default async function () {
  const C = checker('titlehide'); const b = await launch(); const one = async (n, f) => { if (!part(n)) return; try { await f(); } catch (e) { C.ok(false, `${n}: ${String(e.message || e).slice(0, 300)}`); } };
  try {
    await one('pages', async () => { for (const s of [[390, 844, true], [1280, 720, false]]) await pages(b, C, s); });
    await one('join', () => back(b, C, "killed in a room, and it can't be reached", 'ws://localhost:9', 'mp'));
    await one('closed', async () => { const host = await startRoomHost(); try { await back(b, C, "killed in a room, and nobody's in it now", host.url, 'mp'); } finally { await host.close(); } });
    await one('game', () => game(b, C));
    await one('boot', () => boot(b, C));
  } finally { await b.close().catch(() => {}); }
  return C.fails;
}
