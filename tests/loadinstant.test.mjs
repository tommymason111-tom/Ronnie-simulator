// THE LOADING SCREEN'S PICTURE IS THERE FROM ITS FIRST FRAME (js/loadink.js; the owner, 2026-12-22, whose iPad sat on sky and
// ground alone: "I want loading screen to always be there instantly"). With the processor slowed 6x and the pictures on a
// slow 4G line, at five sizes:
// - warm (through the menus, as you play): the first frame has the finished picture, everybody in it;
// - cold (asked for before anything's been fetched): the first frame has its small copy (or, till that's here, its colours), then the picture;
// - as the level's build holds the page: it's up before that starts, and it's never bare at any look until it's put away;
// - a guest in a room: the map the host's picked is ready before they start;
// - the files missing, Safari's bars coming and going, the phone turned: still never bare; and it's all let go of after;
// - a real game, opened straight from a link: never bare from the first frame to GO;
// - out of a game (the phone's BACK, MAIN MENU; then a finished game's CHANGE) and straight into another map whose picture
//   hasn't been fetched: its small copy in the first frame, never the last map's picture, then its own.
// - whole: what's on it is always one whole thing (the owner's iPhone, 2026-12-22: people in boxes on bare ground). Half the picture and
//   then nothing, what moves here first; Safari's bars gone and back before the other shape's picture came; decode() failing, or never answering (it goes up all the same,
//   a moment later); a page killed in a room and loaded again. A picture not decoded whole, or anything moving without it, counts as wrong in every other part too.
//   In whole and halfshot the menus are put away first (#start.gone), as they are by the time a game's level is built: WebKit's Linux build dies of the TITLE under this screen
//   (PART=bisect WHICH=where, 2026-12-22, alive out of 3: the title alone 0, this over the title 0, this with the menus away 3).
// - titleup (WebKit only): this screen with the title still drawn under it (the page hides it now, so that's undone here). That build dying there is said by name and isn't held against this screen; a page that lives is checked like any other.
// - halfshot (only when PART names it): will WebKit take a screenshot while a picture's half sent, on a bare page and on this screen? If not, what brings it back?
// - bisect (only when PART names it): what kills WebKit's drawing? This screen, the title it's shown over in these tests, or one thing on either, each on a fresh page,
//   switched off (before it's ever drawn) or on its own: alive or dead. WHICH=where,screen,bare,title,only,hide,shine (default all), ROUNDS=3. It says, it doesn't judge: nothing it finds dead fails it.
// PART=cold,warm,guest,odd,whole,real,next,titleup runs some of it, SIZE=1180x735 one size. SHOT_DIR= pictures of the first frames.
//
// In WebKit (BROWSER=webkit, CI's Linux build) cold, odd and next are skipped: that build's compositor crashes (a null pointer at
// 0x609263a in libWPEWebKit) within seconds in them, for a reason not found, and the old loading screen (2.31.457, 32 rounds
// of 32) and an empty overlay crash it just the same: it isn't this screen (2026-12-22, docs/wiki/problems.md). (next: leaving a real game by MAIN MENU crashes it too, 2.31.457 in 4 rounds of 5, this in 5 of 5.) warm, guest and real mostly
// live there: one whose browser crashes is run again, in a new browser, up to three times (said each time; three crashes fail). ALL=1 runs the lot.
import { crowd } from './lib/loadpics.mjs';
import { launch, newPage, startGame, checker, sleep, BROWSER, ROOT, TYPES } from './lib/game.mjs';
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { soloMenus } from './lib/memsweep.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { OLD } from './lib/shine.mjs';

const SKIP = BROWSER === 'webkit' && !process.env.ALL ? ['cold', 'games', 'odd', 'next'] : BROWSER === 'webkit' ? [] : ['titleup'];
const PART = process.env.PART || '', part = (p) => (!PART || PART.split(',').includes(p)) && !(SKIP.includes(p)), SIZES = [[390, 844, 1], [1180, 735, 1], [820, 1106, 1], [844, 390, 1], [1280, 720, 0]].filter(s => !process.env.SIZE || process.env.SIZE.split(',').includes(s[0] + 'x' + s[1]));

// (in the page: what the loading screen has on it, looked at in the frame it comes up in, before that's drawn, and then all the way)
function watch() {
  const seen = window.__seen = []; let on = false;
  // (whole: decode() said so, or it was asked over a second ago and it's here)
  const good = new WeakSet(), asked = new WeakMap(), whole = (i) => good.has(i) || (i.complete && i.naturalWidth > 0 && performance.now() - asked.get(i) > 1000), dec = HTMLImageElement.prototype.decode; HTMLImageElement.prototype.decode = function () { const i = this, no = window.__nodecode && window.__nodecode.test(i.src); if (!asked.has(i)) asked.set(i, performance.now()); return (no ? window.__hang ? new Promise(() => {}) : Promise.reject(new Error('no memory')) : dec.call(i)).then((v) => { good.add(i); return v; }); };
  // (covers: all of the screen, to its very bottom. The one thing that may do the last of it is the picture's own ground carrying on below the loading screen, index.html's box-shadow, and only when the
  // page itself isn't laid out that far yet (WebKit, for a frame as the bars go): then it has to reach the bottom, and what's being asked about has to fill all the page there is)
  const covers = (e) => { const b = e.getBoundingClientRect(), l = document.getElementById('loadscreen'), q = l.getBoundingClientRect(), all = b.left <= 1 && b.top <= 1 && b.right >= innerWidth - 1; if (!all) return false; if (b.bottom >= innerHeight - 1) return true;
    const m = /^(rgb\([^)]*\)) 0px (\d+)px 0px 0px$/.exec(getComputedStyle(l).boxShadow), yes = !!m && b.bottom >= q.bottom - 1 && q.bottom + +m[2] >= innerHeight - 1; if (yes) window.__ahead = (window.__ahead || 0) + 1; return yes; };
  window.__look = () => { const r = document.querySelector('#loadscreen .lsink'), ok = (i) => i.complete && i.naturalWidth > 0 && covers(i);
    const T = window.LoadInk && LoadInk.on; if (r && T && [...r.querySelectorAll('img.lspic:not([data-off])')].some(i => i.dataset.n && !i.dataset.n.startsWith(T.place + '_'))) return 'another map';
    if (r) { const up = [...r.querySelectorAll('img.lspic:not([data-off])')].filter(i => i.style.visibility !== 'hidden' && i.style.opacity !== '0'); if (up.some(i => !whole(i))) return 'part of the picture'; if (!up.length && r.querySelector('.lsk:not([data-off])')) return 'people without the picture'; }
    return !r ? 'none' : [...r.querySelectorAll('img.lspic:not([data-off])')].some(i => ok(i) && i.style.opacity !== '0') ? 'picture' : [...r.querySelectorAll('img.lsblur')].some(ok) ? 'small' : [...r.querySelectorAll('.lsrows')].some(d => (getComputedStyle(d).backgroundImage.match(/gradient/g) || []).length > 5 && covers(d)) ? 'colours' : 'bare'; };      // (colours: a coarse grid of the picture's, in CSS: there with nothing to decode)
  const tick = () => { const l = document.getElementById('loadscreen'), up = !!l && l.classList.contains('on') && !l.classList.contains('fade'); if (up) { const s = window.__look(); if (!on || seen[seen.length - 1][0] !== s) { seen.push([s, Math.round(performance.now())]); if (s === 'bare') { const h = (e) => e ? Math.round(e.getBoundingClientRect().bottom) : '-'; seen[seen.length - 1].push(`(the screen ${innerWidth}x${innerHeight}, the page ${document.documentElement.clientWidth}x${document.documentElement.clientHeight}, bottoms: loading screen ${h(l)}, picture ${[...document.querySelectorAll('.lsink .lspic')].map(h)}, small ${h(document.querySelector('.lsink .lsblur'))}, colours ${h(document.querySelector('.lsink .lsrows'))})`); } } } on = up; };
  const raf = window.requestAnimationFrame.bind(window), f = () => { tick(); raf(f); }; raf(f); window.__tick = tick; const si = window.setInterval.bind(window); si(tick, 30);
}
const slow = async (p) => { let free = Date.now(); await p.route(/assets\/(ink\/loading\/|home\/l[dw]_)/, async r => {      // (1.6 Mbit/s, one thing after another, 150 ms there and back; the small copies held up a second more, so the colours before them get their turn)
  const u = new URL(r.request().url()).pathname, small = /small/.test(u), kb = small ? 3 : 230; free = Math.max(free, Date.now()) + kb * 5; await sleep(150 + free - Date.now() + (small ? 1200 : 0)); r.fallback().catch(() => {}); }); };
const cpu = async (p, rate) => { try { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate }); return c; } catch (e) { return null; } };      // (Chromium's)
// (the menus put away as a game does it, menu.js finish(): the same class, there the moment they are, on this load and every one after it)
function menusAway() { const put = () => { const s = document.getElementById('start'); if (s) s.classList.add('gone'); return !!s; }; if (!put()) { const m = new MutationObserver(() => { if (put()) m.disconnect(); }); m.observe(document, { childList: true, subtree: true }); } }
const menusUp = (p) => p.evaluate(() => { const s = document.getElementById('start'); return !s || getComputedStyle(s).display !== 'none'; });
async function open(b, [w, h, m], { line = true, url = 'index.html', from = 'http://game.local/', pre, away = false } = {}) {
  const p = await newPage(b, { width: w, height: h, mobile: !!m, dsf: m ? 2 : 1 }); await p.addInitScript(watch); await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' })); if (line) await slow(p); if (pre) await pre(p); if (away) await p.addInitScript(menusAway);
  await p.goto(from + url, { waitUntil: 'commit', timeout: 0 }); await p.waitForFunction(() => window.__lsShow && window.LoadArt && window.LoadInk && window.__menuShow, null, { timeout: 120000 });
  await p.evaluate(() => { try { window.bootDone(); } catch (e) {} }); await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 20000, polling: 30 }); return p;      // (the page's first load screen put away as the game does it, never hidden by hand)
}
// (how much the picture changes along the rows across the middle: none at all on bare sky and ground)
const detail = async (p, file) => { const buf = await p.screenshot(file ? { path: file, type: 'png' } : {}); return p.evaluate(async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = 80; c.height = 80; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, i.height * 0.42, i.width, i.height * 0.22, 0, 0, 80, 80); const d = g.getImageData(0, 0, 80, 80).data; let t = 0;
  for (let y = 0; y < 80; y++) { let s = 0, q = 0; for (let x = 0; x < 80; x++) { const v = d[(y * 80 + x) * 4 + 1]; s += v; q += v * v; } t += Math.sqrt(Math.max(0, q / 80 - (s / 80) ** 2)); } return t / 80; }, buf.toString('base64')); };
const hold = (p, ms) => p.evaluate((ms) => { window.__tick(); const before = window.__look(), t = performance.now() + ms; while (performance.now() < t); return before; }, ms);
const shot = (n) => process.env.SHOT_DIR ? `${process.env.SHOT_DIR}/${n}.png` : null;
const never = (C, seen, tag, first) => { const l = seen.map(s => s[0]); C.ok(l.length && l[0] !== 'bare' && l[0] !== 'none' && (!first || l[0] === first), `${tag}: the first frame ${l.length ? 'is ' + l[0] : 'never came'}${first ? `, not the ${first}` : ''}`); C.ok(!['bare', 'none', 'another map', 'part of the picture', 'people without the picture'].some(x => l.includes(x)), `${tag}: not one whole thing all the way (${seen.map(s => s.join(' at ')).join(', ')})`); };
const done = async (p, C, tag) => { const z = await p.evaluate(async () => { LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); for (let i = 0; i < 100 && LoadInk.leaving; i++) await new Promise(r => setTimeout(r, 50)); return { left: document.querySelector('.lsink').children.length, job: !!LoadInk.job, kept: LoadInk.kept.length }; }); C.ok(!z.left && !z.job && !z.kept, `${tag}: not all let go of: ${JSON.stringify(z)}`); C.ok(!p.errors.length, `${tag}: page errors ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`); await p.context().close(); };

async function cold(b, C, sz) {
  const tag = `cold ${sz[0]}x${sz[1]}`, p = await open(b, sz); await cpu(p, 6); await p.evaluate(() => { window.__lsShow('pub', 'snd'); window.__ls('place'); LoadArt.bar.step(0.45, 0.45, 0.1); });
  const d = await detail(p, shot('first_cold_' + sz[0])); const a = await hold(p, 1500); await sleep(400); await hold(p, 1200); await p.waitForFunction(() => window.__look() === 'picture', null, { timeout: 30000 }).catch(() => {}); await sleep(500);
  const r = await p.evaluate(() => window.__seen); console.log(`  ${tag}: ${r.map(s => s[0] + ' at ' + (s[1] - r[0][1])).join(', ')}; detail ${d.toFixed(1)}, before the build: ${a}`);
  never(C, r, tag); C.ok(d > 5, `${tag}: nothing to see in the first frame (${d.toFixed(1)})`); C.ok(r.length && r[r.length - 1][0] === 'picture', `${tag}: the picture itself never came`); await done(p, C, tag);
}

// KICK ABOUT and ROCKET LEAGUE (the owner, 2026-12-25: "never work until the last seconds they should be there from the start"): the same promises as the drawn places'. Straight
// into it before anything's been fetched: a stand-in in the first frame, then the picture, up before the build's allowed to hold the page. Picked in the lobby first: the picture in the first frame
async function games(b, C, sz) {
  for (const [place, mode] of [['cage', 'fives'], ['bowl', 'salad']]) for (const picked of [false, true]) {
    const tag = `${mode}, ${picked ? 'picked first' : 'straight in'}, ${sz[0]}x${sz[1]}`, p = await open(b, sz); await cpu(p, 6);
    let got = 0; if (picked) got = await p.evaluate(async (pl) => { const t = performance.now(); LoadInk.warm(pl); for (;;) { await new Promise(r => setTimeout(r, 50)); const J = LoadInk.job, ms = performance.now() - t; if (J && J.place === pl && J.done && J.pic) return ms; if (ms > 20000) return Infinity; } }, place);      // (ready about 3 s after it's picked on this line, the garden's too: 2.9 and 3.1 s, 2026-12-27; 4 to 10 on GitHub's, every place's)
    if (picked) C.ok(got < 15000, `${tag}: its picture took ${(got / 1000).toFixed(1)} s to be ready after it was picked`);
    await p.evaluate(([place, mode]) => { window.__lsShow(place, mode); window.__ls('place'); LoadArt.bar.step(0.45, 0.45, 0.1); }, [place, mode]); const d = await detail(p, shot(`first_${mode}_${picked ? 'warm' : 'cold'}_${sz[0]}`));
    const a = await hold(p, 1500); await sleep(400); await hold(p, 1200); await p.waitForFunction(() => window.__look() === 'picture' && document.querySelector('.lsink .lsk'), null, { timeout: 30000 }).catch(() => {}); await sleep(500); await detail(p, shot(`up_${mode}_${sz[0]}`));
    const r = await p.evaluate(() => window.__seen), ball = await p.evaluate((place) => { const on = (e) => { const q = e.getBoundingClientRect(); return q.width > 10 && q.right > 0 && q.left < innerWidth && q.top > 0 && q.bottom < innerHeight; }; return place === 'cage' ? [...document.querySelectorAll('.lsink .lsk svg, .lsink [data-n="ball"]')].some(on) : [...document.querySelectorAll('.lsink .who')].filter(on).length > 2; }, place); console.log(`  ${tag}: ${r.map(s => s[0] + ' at ' + (s[1] - r[0][1])).join(', ')}; detail ${d.toFixed(1)}, before the build: ${a}${picked ? `, ready ${(got / 1000).toFixed(1)} s after it was picked` : ''}`);
    never(C, r, tag, picked ? 'picture' : ''); C.ok(d > 5, `${tag}: nothing to see in the first frame (${d.toFixed(1)})`); C.ok(r.length && r[r.length - 1][0] === 'picture', `${tag}: the picture itself never came`); C.ok(ball, `${tag}: ${place === 'cage' ? 'no ball bouncing in front of them' : 'nobody by the cars moving'}`); await done(p, C, tag);
  }
}

async function warm(b, C, sz) {
  const tag = `warm ${sz[0]}x${sz[1]}`, p = await open(b, sz), cl = (s) => p.evaluate((s) => document.querySelector(s).click(), s); await p.evaluate(() => { try { window.bootDone(); } catch (e) {} }); await cpu(p, 6);
  await cl('.playbtn'); await sleep(500); await cl('#pick-solo'); await sleep(700); await cl('.mp-th[data-id="garden"]'); await sleep(4500);      // (a few seconds on the pickers)
  const kept = await p.evaluate(() => window.LoadInk.job && LoadInk.job.place); await p.evaluate(() => { window.__menuShow('mode'); }); await sleep(500); await p.evaluate(() => { window.__menuShow('ready'); }); await sleep(700);
  await p.evaluate(() => { document.getElementById('go').click(); }); await p.waitForFunction(() => window.__seen.length, null, { timeout: 20000, polling: 20 }).catch(() => {}); const a = await hold(p, 2500), d = await detail(p, shot('first_warm_' + sz[0])); await sleep(600); await hold(p, 1500); await sleep(300);
  const r = await p.evaluate(() => window.__seen), [who, pic] = await p.evaluate(() => [document.querySelectorAll('.lsink .who').length, LoadInk.job && LoadInk.job.n]), want = crowd(pic); console.log(`  ${tag} (${pic}): ${r.map(s => s[0] + ' at ' + (s[1] - r[0][1])).join(', ')}; before the build: ${a}, detail ${d.toFixed(1)}, ${who} moving`);
  C.ok(kept === 'garden', `${tag}: the map picked isn't being got ready (${kept})`); never(C, r, tag, 'picture'); C.ok(a === 'picture' && d > 5, `${tag}: as the build starts: ${a}, detail ${d.toFixed(1)}`); C.ok(who === want && who > 2, `${tag}: ${who} people and dogs moving (${want} drawn in ${pic})`); await done(p, C, tag);
}

async function guest(b, C) {
  const host = await startRoomHost(); try {
    const url = 'index.html?x=1&relay=' + encodeURIComponent(host.url), pages = []; let code = '';
    for (const who of ['lewis', 'tommy']) { const p = await open(b, [1180, 735, 1], { url }), cl = (s) => p.evaluate((s) => document.querySelector(s).click(), s); pages.push(p); await p.evaluate(() => { try { window.bootDone(); } catch (e) {} }); await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(300);
      await p.evaluate((w) => { localStorage.setItem('rs_uname', w.toUpperCase()); document.querySelector(`#char-grid .mate[data-id="${w}"]`).click(); }, who); await cl('#char-next'); await sleep(300);
      if (!code) { await cl('#mp-host2'); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && ronnieMP.net.code, null, { timeout: 60000 }); code = await p.evaluate(() => ronnieMP.net.code); }
      else { await p.evaluate((c) => { document.getElementById('mp-code2').value = c; document.getElementById('mp-join2').click(); }, code); await p.waitForFunction(() => ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 60000 }); } }
    const [H, G] = pages, cl = (s) => H.evaluate((s) => document.querySelector(s).click(), s); await cl('#room-go'); await sleep(500); await cl('.mp-th[data-id="shop"]'); await sleep(300); await cl('.mp-th[data-id="garden"]'); await G.evaluate(() => document.getElementById('room-ready').click()); await cpu(G, 6); const t0 = Date.now(); await G.waitForFunction(() => LoadInk.job && LoadInk.job.place === 'garden' && LoadInk.job.pic, null, { timeout: 12000, polling: 50 }).catch(() => {}); const got = (Date.now() - t0) / 1000;      // (about 4.5 s on this line, the shop's still on its way first: it was a coin's toss against a flat 4.5)
    const kept = await G.evaluate(() => LoadInk.job && [LoadInk.job.place, !!LoadInk.job.pic].join()); await H.evaluate(() => window.__menuShow('ready')); await sleep(500); await cl('#go'); await G.waitForFunction(() => window.__seen.length, null, { timeout: 30000, polling: 20 }).catch(() => {});
    const a = await hold(G, 2500); await sleep(500); const r = await G.evaluate(() => window.__seen), rh = await H.evaluate(() => window.__seen); console.log(`  guest: had ${kept} ready, ${got.toFixed(1)} s after it was picked; ${r.map(s => s[0]).join(', ')}; before the build: ${a}; the host: ${rh.map(s => s[0]).join(', ')}`);
    C.ok(kept === 'garden,true' && got < 9, `a guest: the host's map isn't ready before they start (${kept}, ${got.toFixed(1)} s after it was picked)`); never(C, r, 'a guest', 'picture'); never(C, rh, 'the host', 'picture'); await done(G, C, 'a guest'); await done(H, C, 'the host');
  } finally { await host.close(); }
}

async function odd(b, C) {
  // nothing comes at all; then only what moves is missing
  let p = await open(b, [390, 844, 1], { line: false }); await p.route('**/assets/ink/loading/**', r => r.abort()); await p.evaluate(() => { window.__lsShow('restaurant', 'everyone'); }); await sleep(2500); never(C, await p.evaluate(() => window.__seen), 'no files at all'); C.ok(await p.evaluate(() => [...document.querySelectorAll('.lsink img')].every(i => i.naturalWidth || getComputedStyle(i).visibility === 'hidden')), 'no files at all: a broken picture mark on the screen'); await p.evaluate(() => { LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); }); await p.context().close();
  p = await open(b, [390, 844, 1], { line: false }); await p.route('**/assets/ink/loading/*.bin*', r => r.abort()); await p.evaluate(() => { window.__lsShow('restaurant', 'everyone'); }); await sleep(3000); never(C, await p.evaluate(() => window.__seen), 'nothing that moves'); C.ok(await p.evaluate(() => window.__look()) === 'picture', 'nothing that moves: the picture should be up on its own'); await p.context().close();
  // fetching ahead stops for good when a map's loading, and stays stopped in the game after it
  p = await open(b, [390, 844, 1]); const got = []; p.on('request', r => { if (/ink\/loading\/\w+\.(webp|bin)/.test(r.url())) got.push(r.url()); }); await p.evaluate(() => { LoadInk.ahead(0); }); await sleep(400); await p.evaluate(() => { window.__lsShow('restaurant', 'everyone'); }); await sleep(300); const g0 = got.length; await p.evaluate(() => { LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); }); await sleep(9500);
  C.ok(g0 > 1 && got.length === g0 && !await p.evaluate(() => LoadInk.kept.length), `still fetching the other maps' pictures in a game (${got.length - g0} more after ${g0})`); await p.context().close();
  // Safari's bars coming and going: the same picture, not asked for again; turned round and back: never bare; what moves is in place each time
  p = await open(b, [390, 844, 1], { line: false }); const asked = []; p.on('request', r => { if (/ink\/loading\/\w+\.webp/.test(r.url())) asked.push(r.url()); }); await p.evaluate(async () => { sessionStorage.setItem('rs_loadlook', 'cabin'); window.__lsShow('garden', 'everyone'); await LoadArt.ready(); }); const n = asked.length;
  for (const h of [812, 844, 790, 844]) { await p.setViewportSize({ width: 390, height: h }); await sleep(h === 790 ? 60 : 350); } C.ok(asked.length === n, `the browser's bars: the picture's asked for again (${asked.length - n} times)`);
  // (Lewis's cabin: 4 people on an upright phone, 5 when it's turned)
  for (const [w, h] of [[844, 390], [390, 844], [1180, 735]]) { await p.setViewportSize({ width: w, height: h }); await sleep(900); const r = await p.evaluate(async () => { await LoadArt.ready(); await new Promise(r => setTimeout(r, 300)); const J = LoadInk.on.J, L = document.querySelector('.lsink .lsk'), b = L.getBoundingClientRect(), q = J.im.getBoundingClientRect(), s = Math.max(q.width / J.im.naturalWidth, q.height / J.im.naturalHeight), i = { width: J.im.naturalWidth * s, left: q.left + (q.width - J.im.naturalWidth * s) / 2, top: q.top + (q.height - J.im.naturalHeight * s) / 2 }; return { n: J.n, look: window.__look(), off: Math.max(Math.abs(b.left - i.left), Math.abs(b.top - i.top), Math.abs(b.width - i.width)), who: L.querySelectorAll('.who').length, kids: document.querySelector('.lsink').children.length }; }); C.ok(r.look === 'picture' && r.off < 0.6 && r.who === crowd(r.n) && r.kids === 4, `turned to ${w}x${h}: ${JSON.stringify(r)}`); }
  never(C, await p.evaluate(() => window.__seen), 'turned round'); await done(p, C, 'turned round'); console.log('  missing files, the bars, turned round: looked at');
}

// (how much of the street, from the kerb to the pint, is the flat ground colour the screen starts from)
const ground = async (p, file, timeout = 30000) => { const buf = await p.screenshot(file ? { path: file, timeout } : { timeout }); return p.evaluate(async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const y0 = Math.round(i.height * 0.52), d = g.getImageData(0, y0, i.width, Math.round(i.height * 0.3)).data, G = [[143, 137, 126], [91, 77, 99]]; let n = 0;
  for (let k = 0; k < d.length; k += 4) if (G.some(q => Math.abs(d[k] - q[0]) < 3 && Math.abs(d[k + 1] - q[1]) < 3 && Math.abs(d[k + 2] - q[2]) < 3)) n++; return n / (d.length / 4); }, buf.toString('base64')); };
// the game from a real server: the pub's picture stops half way (or before its first byte), till it's told. Not one file of it sent elsewhere by the test's route: a page asking another address
// on this machine is let through in Chromium by a flag, lib/game.mjs, and only there
async function halves(first = 0.5) {
  const held = [], o = { holding: true };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html', f = join(ROOT, u), H = { 'cache-control': 'no-store' }; if (u === '__plain.html') { r.writeHead(200, { ...H, 'content-type': 'text/html' }); r.end('<!doctype html><body style="margin:0;background:#357">'); return; }
    if (u.includes('..') || !existsSync(f)) { r.writeHead(404); r.end(); return; } const d = readFileSync(f), n = Math.floor(d.length * first), head = () => r.writeHead(200, { ...H, 'content-type': u.endsWith('.webp') ? 'image/webp' : TYPES[extname(u)] || 'application/octet-stream', 'content-length': d.length });
    if (!o.holding || !/loading\/pub_\w+\.webp$/.test(u)) { head(); r.end(d); return; } if (n) { head(); r.write(d.subarray(0, n)); } held.push(() => { if (!n) head(); r.end(d.subarray(n)); }); }); await new Promise(ok => srv.listen(0, ok));
  o.from = `http://localhost:${srv.address().port}/`; o.letGo = () => { o.holding = false; for (const f of held.splice(0)) f(); }; o.close = () => { o.letGo(); srv.closeAllConnections(); srv.close(); }; return o;
}
// Is the page alive, and what has it got on the screen? Asked of the page itself, with a time limit on every answer: its frames, a picture decoded, and each layer of the loading screen
async function ask(p) {
  const r = await Promise.race([sleep(10000), p.evaluate(async () => {
    const t0 = performance.now(), lim = (q, ms) => Promise.race([q, new Promise(ok => setTimeout(() => ok('no answer'), ms))]), ms = () => Math.round(performance.now() - t0); let frames = 0; await lim(new Promise(ok => { const f = () => { if (++frames >= 5) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), 2500); const took = ms();
    const c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').fillRect(0, 0, 40, 40); const i = new Image(); i.src = c.toDataURL('image/png'); const decode = await lim(i.decode().then(() => 'yes', e => 'no: ' + e.message), 2500);
    const layers = [...document.querySelectorAll('.lsink > *')].map(e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return { is: e.className, off: !!e.dataset.off, up: s.visibility === 'visible' && s.display !== 'none' && +s.opacity > 0.98 && b.left <= 1 && b.top <= 1 && b.right >= innerWidth - 1 && b.bottom >= innerHeight - 1, opacity: +s.opacity, here: e.tagName !== 'IMG' || (e.complete && e.naturalWidth > 0), size: [b.width, b.height].map(Math.round).join('x') }; });
    return { frames, took, decode, state: document.visibilityState, layers };
  }).catch(e => ({ died: String(e.message || e).slice(0, 120) }))]);
  const a = r || { died: 'no answer in 10 s' }; a.alive = !a.died && a.frames >= 5 && a.decode === 'yes'; a.say = a.died || `${a.frames} frames in ${a.took} ms, decode ${a.decode}, ${a.state}; ${a.layers.map(l => `${l.is} ${l.size}${l.here ? '' : ' NOT HERE'}${l.up ? '' : ' NOT COVERING'}${l.off ? ' (going)' : ''} at ${l.opacity}`).join(', ')}`; return a;
}
async function halfshot(b, C, what, first) {
  const tag = `${what}, ${first === 1 ? 'all of it sent' : first ? 'half sent' : 'nothing sent'}`, sv = await halves(first === 1 ? 0.5 : first); if (first === 1) sv.letGo(); let p;
  try {
    if (what === 'the loading screen') { p = await open(b, [430, 775, 1], { line: false, from: sv.from, away: true }); C.ok(!await menusUp(p), `${tag}: the menus aren't put away`); await p.evaluate(() => { window.__lsShow('pub', 'everyone'); }); }
    else { p = await newPage(b, { width: 430, height: 775, mobile: true, dsf: 2 }); await p.goto(sv.from + '__plain.html'); await p.evaluate((inside) => { const i = window.__i = new Image(); i.style.visibility = 'hidden'; i.src = 'assets/ink/loading/pub_day_b.webp'; if (inside) document.body.appendChild(i); i.decode().catch(() => {}); }, what === 'a bare page, in it'); }
    await sleep(1800); console.log(`  ${tag}: before: ${(await ask(p)).say}`);
    const shoot = async (how) => { const t = Date.now(), e = await p.screenshot({ timeout: 10000 }).then(() => '', e => String(e.message || e).split('\n')[0]); if (/closed|crashed/i.test(e)) throw new Error(e); console.log(`    ${how}: ${e || 'a picture'} after ${Date.now() - t} ms; the page: ${(await ask(p)).say}`); return !e; };
    if (!await shoot('a screenshot') && !await shoot('again')) { await p.evaluate(() => { const d = document.body.appendChild(document.createElement('div')); d.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;z-index:999999'; let n = 0; const f = () => { d.style.background = ++n % 2 ? '#111' : '#222'; requestAnimationFrame(f); }; f(); }); if (!await shoot('with something drawn every frame')) { sv.letGo(); await sleep(800); await shoot('with the rest of the picture sent'); } }
    await p.context().close();
  } finally { sv.close(); }
}
// (one case: css, put in before anything's drawn; no: files that never come; js: run before the page's own; show: the loading screen, an empty one, or none; at: the menu page under it; gone: the menus put away first, as a game does)
const OFF = (sel, what = 'display:none') => ({ css: `${sel}{${what.split(';').map(x => x + '!important').join(';')}}` }), S0 = [430, 775, 1];
const TITLE = { 'turning rays': { css: '#start::before{display:none!important}' }, 'falling food': OFF('#rain'), logo: OFF('#logo'), '3D Ronnie': { ...OFF('.herobox'), no: /ronnieHero\.js/ }, buttons: OFF('.screen[data-s="title"] .menu-btns'), devices: OFF('#devrow'), 'corner buttons, tagline and dark blue': OFF('#start::after, .tagline, #snackscore, #cog, #lb-open, #fr-open, .dots') };
const only = (k) => { const o = Object.entries(TITLE).filter(([n]) => n !== k).map(([, v]) => v); return { show: 0, css: o.map(v => v.css).join(' '), no: o.map(v => v.no).find(Boolean) }; };
const still = () => { const a = Element.prototype.animate; Element.prototype.animate = function (...x) { return a.apply(this.closest('#loadscreen, .lsk') ? document.createElement('i') : this, x); }; };      // (what the loading screen's script moves: the same animations, on something that isn't there)
const CASES = {
  where: { 'the title alone, no loading screen': { show: 0 }, 'an empty loading screen over the title': { show: 'empty' }, 'the menus never drawn, the loading screen': OFF('#start'), 'the menus put away first, as a game does, then the loading screen': { gone: 1 }, 'the menus never drawn, no loading screen': { ...OFF('#start'), show: 0 },
    'the SOLO OR TOGETHER page alone': { at: 'players', show: 0 }, 'the loading screen over the SOLO OR TOGETHER page': { at: 'players' }, 'over the title, 390x844': { size: [390, 844, 1] }, 'over the title, 1280x720, a mouse': { size: [1280, 720, 0] } },
  screen: { 'without what moves': { no: /loading\/\w+\.bin/ }, 'without the picture': { no: /loading\/pub_\w+\.webp/ }, 'without its small copy': { no: /loading\/small\// }, 'without any of the drawn part': OFF('#loadscreen .lss'), 'without the words': OFF('#loadscreen .lscard, #loadscreen .lsh'), 'without the bar': OFF('#loadscreen .lsbar'), 'no fading in': OFF('#loadscreen', 'transition:none'),
    'no will-change': OFF('#loadscreen *', 'will-change:auto'), 'no contain': OFF('#loadscreen .lss', 'contain:none'), 'nothing clipped or rounded': OFF('#loadscreen *', 'overflow:visible;border-radius:0'), 'no shadows or outlines': OFF('#loadscreen *', 'box-shadow:none;text-shadow:none;-webkit-text-stroke-width:0'), 'nothing animated': { ...OFF('#loadscreen *', 'animation:none'), js: still } },
  title: { ...Object.fromEntries(Object.entries(TITLE).map(([k, v]) => ['without the ' + k, v])), 'the rays still': { css: '#start::before{animation:none!important}' }, "the logo's glow off": OFF('#logo', 'filter:none'), "the logo's drop and wobble off": OFF('#logo', 'animation:none'), 'the letters still': OFF('#logo span span', 'animation:none'), "the letters' shine off (an animated filter), still hopping": OFF('#logo span span', 'animation:hop 1.6s ease-in-out infinite'),
    "the bitten O's mask off": OFF('#logo .l1 span:nth-child(2)', '-webkit-mask-image:none;mask-image:none;transition:none'), 'PLAY still': OFF('.playbtn, .playbtn::after', 'animation:none'), 'no crumbs': OFF('.crumb'), 'every filter off': OFF('#start, #start *', 'filter:none'), 'every will-change off': OFF('#start, #start *', 'will-change:auto'),
    'every animation off': OFF('#start, #start *, #start::before, #start *::before, #start *::after', 'animation:none;transition:none'), 'nothing on the page but the title and the loading screen': OFF('body > :not(#start):not(#loadscreen)') },
  only: Object.fromEntries([...Object.keys(TITLE), 'nothing'].map(k => [`the title with only the ${k}, no loading screen`.replace('the nothing', 'nothing: its background'), only(k)])),
};
// (the ways of putting the title out of sight under it, on live's page, whose own rule is undone first: once the loading screen comes up, and from a page's first moment, as when it's loaded again in a room)
const SEEN = '#loadscreen.on:not(.fade) ~ #start{visibility:visible!important}', under = (css) => ({ css: css ? `#loadscreen.on ~ #start${css}` : SEEN }), first = () => { const m = new MutationObserver(() => { const l = document.getElementById('loadscreen'), b = document.getElementById('boot'); if (l && b) { m.disconnect(); l.classList.add('on'); b.style.visibility = 'hidden'; } }); m.observe(document, { childList: true, subtree: true }); };
const PAUSED = '{visibility:hidden!important} #loadscreen.on ~ #start *, #loadscreen.on ~ #start::before, #loadscreen.on ~ #start *::before, #loadscreen.on ~ #start *::after{animation-play-state:paused!important}';
CASES.hide = {}; for (const [k, js] of [['from the first moment', first], ['once it comes up', undefined]]) for (const [n, css] of [['left as it was', ''], ['visibility: hidden (the fix)', '{visibility:hidden!important}'], ['hidden and its animations paused', PAUSED], ['content-visibility: hidden', '{content-visibility:hidden!important;visibility:hidden!important}'], ['display: none', '{display:none!important}']]) CASES.hide[`the title ${k}, ${n}`] = { ...under(css), js };
// (the logo's shine, long enough for a whole round of it: the old animated filter and the copies that took its place; then the title's other filters. The food's shadow, a live filter then, looked like a second cause, alive 6 of 8, but every one of those "deaths" was a new browser's early page standing still for 5 s, which counted as dead then)
CASES.shine = { 'the old shine, the loading screen over it': { css: OLD, seen: 1 }, 'the new shine, the title alone': { show: 0 }, 'the new shine, the loading screen over it': { seen: 1 }, 'the new shine, no falling food': { ...OFF('#rain'), show: 0 }, "the new shine, the food's shadow off (a filter)": { ...OFF('#rain span', 'filter:none'), show: 0 }, 'the new shine, every filter off': { ...OFF('#start, #start *', 'filter:none'), show: 0 } }; for (const o of Object.values(CASES.shine)) o.ms = 15000;
CASES.bare = Object.fromEntries(Object.entries(CASES.screen).map(([k, v]) => [k, { ...v, css: `${v.css || ''} #start{display:none!important}` }]));      // (the same, with no menus under it)
async function bisect(C) {
  // (where, screen, title, only: the title drawn under it, as it was before the page hid it (SEEN); hide: the page as it is)
  const which = (process.env.WHICH || Object.keys(CASES).join()).split(','), N = +process.env.ROUNDS || 3, list = which.flatMap(w => [w === 'shine' ? ['shine CONTROL: the old shine, the title alone', { css: OLD, show: 0, ms: 15000 }] : w === 'bare' ? ['bare CONTROL: the loading screen, the menus never drawn, nothing else off', OFF('#start')] : [`${w} CONTROL: the loading screen over the title, nothing off`, {}], ...Object.entries(CASES[w]).map(([k, v]) => [`${w}: ${k}`, v])].map(([n, o]) => [n, ['hide', 'bare', 'shine', 'food'].includes(w) ? o : { ...o, seen: 1 }])), got = new Map(list.map(([n]) => [n, []])); let b = null;
  const run = async (o) => {      // (alive after 8 s of drawing, or how and when it died: from the page's own frames, not a screenshot)
    let p, died = null, t0 = Date.now(), up = false; const crash = new Promise(ok => { died = ok; }), left = (ms, q) => Promise.race([q, crash, sleep(ms).then(() => 'no answer')]);
    try {
      const came = await left(90000, open(b, o.size || S0, { line: false, pre: async (q) => { p = q; p.on('crash', () => died('crashed')); p.on('close', () => died('closed')); if (o.no) await p.route(o.no, r => r.abort()); if (o.js) await p.addInitScript(o.js);
        const css = (o.seen ? SEEN : '') + (o.css || ''); if (css) await p.addInitScript((css) => { const put = () => { if (!document.head) return false; const e = document.createElement('style'); e.id = '__off'; e.textContent = css; document.head.appendChild(e); return true; }; if (!put()) { const m = new MutationObserver(() => { if (put()) m.disconnect(); }); m.observe(document, { childList: true, subtree: true }); } }, css); } }));
      if (typeof came === 'string') return { r: 'DEAD', say: `${came} before the loading screen` }; t0 = Date.now();
      const on = await left(10000, p.evaluate(async ([at, gone, show, css]) => { if (at) { document.querySelector('.playbtn').click(); await new Promise(r => setTimeout(r, 900)); } if (gone) document.getElementById('start').classList.add('gone'); if (show === 'empty') document.getElementById('loadscreen').classList.add('on'); else if (show !== 0) window.__lsShow('pub', 'everyone');
        const sel = [...css.matchAll(/([^{}]+)\{/g)].filter(m => !/@|^\s*[\d.%, ]+$/.test(m[1])).flatMap(m => m[1].replace(/::(before|after)/g, '').split(', ')).map(x => x.trim()), miss = sel.filter(x => { try { return !document.querySelector(x); } catch (e) { return true; } }); return { none: miss, put: !css || !!document.getElementById('__off') }; }, [o.at || '', !!o.gone, o.show === undefined ? 1 : o.show, o.css || '']));
      if (typeof on === 'string') return { r: 'DEAD', say: `${on} as it came up` }; up = true; let anims = '', still = 0, slow = 0;
      while (still || Date.now() - t0 < (o.ms || 8000)) { const a = await left(10000, p.evaluate(() => new Promise(ok => { setTimeout(() => ok({ none: 1 }), 5000); let n = 0; const f = () => { if (++n > 3) ok({ n: document.getAnimations().length }); else requestAnimationFrame(f); }; requestAnimationFrame(f); })));
        if (typeof a === 'string') return { r: 'DEAD', say: `${a} ${((Date.now() - t0) / 1000).toFixed(1)} s in` };
        // (it answers but draws nothing: a new browser's first pages can stand still for some seconds and carry on. Given 45 s, then watched from the start again: only one that never draws again is dead)
        if (a.none) { still = still || Date.now() - 5000; if (Date.now() - still > 45000) return { r: 'DEAD', say: `answers, but never drew again in ${Math.round((Date.now() - still) / 1000)} s` }; continue; }
        if (still) { slow = Math.max(slow, Date.now() - still); still = 0; t0 = Date.now(); } anims = a.n; await sleep(200); }
      return { r: 'alive', say: `${anims} animations${slow ? `, SLOW: stood still for ${Math.round(slow / 1000)} s, then carried on` : ''}${on.put ? '' : ', ITS CSS NEVER WENT IN'}${on.none.length ? ', nothing there matches ' + on.none.join(' and ') : ''}` };
    } catch (e) { const m = String(e.message || e).split('\n')[0].slice(0, 160); return { r: /closed|crashed/i.test(m) || !b.isConnected() ? 'DEAD' : 'ERROR', say: `${m}${up ? '' : ' (before it was up)'}` }; }
    finally { died('over'); if (p) await Promise.race([p.context().close().catch(() => {}), sleep(5000)]); }
  };
  for (let n = 1; n <= N; n++) for (const [name, o] of list) {      // (round by round, so a browser having a bad minute doesn't fall on one case; a new browser after each death)
    if (!b || !b.isConnected()) b = await launch(); const r = await run(o); got.get(name).push(r); console.log(`  ${new Date().toISOString().slice(11, 19)} ${n}/${N} ${r.r} ${name}: ${r.say}`); if (r.r !== 'alive') { await Promise.race([b.close().catch(() => {}), sleep(10000)]); b = null; }
  }
  if (b) await b.close().catch(() => {}); console.log('\n  ALL OF IT (alive / rounds):');
  for (const [name, l] of got) console.log(`  ${l.filter(x => x.r === 'alive').length}/${l.length}  ${name}`); const bad = [...got].filter(([, l]) => l.some(x => x.r === 'ERROR')).map(([n]) => n); C.ok(!bad.length, `bisect: not looked at properly: ${bad.join('; ')}`);
}
// (this screen over the title: does WebKit's own fault with the title still show? A dead page is that fault, said and not failed; a live one has to be right)
async function titleup(b, C) {
  const tag = 'over the title', S = [430, 775, 1]; let p = null, died; const crash = new Promise(ok => { died = ok; }), lim = (q, ms = 15000) => Promise.race([crash.then(() => { throw new Error('crashed'); }), q, sleep(ms).then(() => { throw new Error('no answer'); })]);
  try {
    await lim(open(b, S, { line: false, pre: async (x) => { p = x; x.on('crash', () => died()); } }), 180000); C.ok(await lim(menusUp(p)), `${tag}: the title isn't under it, so this looks at nothing`); await lim(p.evaluate((css) => { const e = document.createElement('style'); e.textContent = css; document.head.appendChild(e); window.__lsShow('pub', 'everyone'); }, SEEN)); await lim(sleep(4000)); C.ok(await lim(p.evaluate(() => getComputedStyle(document.getElementById('start')).visibility)) === 'visible', `${tag}: the title isn't drawn under it, so this looks at nothing`); const a = await lim(ask(p)); if (a.died) throw new Error(a.died);
    C.ok(a.alive, `${tag}: alive, but ${a.say}`); const [l, r] = await lim(p.evaluate(() => [window.__look(), window.__seen])); C.ok(l === 'picture', `${tag}: ${l}`); never(C, r, tag); console.log(`  ${tag}: the title's fault didn't show this time: ${a.say}`);
  } catch (e) {
    const m = String(e.message || e).split('\n')[0].slice(0, 100), dead = /closed|crashed|no answer/i.test(m) || (p && (await ask(p)).died); if (!dead) throw e;      // (a wait that ran out is the page's death too, if it says nothing now)
    console.log(`  ${tag}: KNOWN FAULT, THE TITLE'S AND NOT THIS SCREEN'S: WebKit's Linux build died with the title up (${m}). PART=bisect WHICH=where,title,only looks into it`); await Promise.race([b.close().catch(() => {}), sleep(10000)]); return;
  }
  await done(p, C, tag);
}
// (the screen ahead of the page by a bar's height, made to happen in any browser: under the picture there's its own ground, not the page behind)
async function ahead(p, C) {
  await p.evaluate(() => { document.getElementById('loadscreen').style.bottom = '98px'; }); await sleep(200); const buf = await p.screenshot(), look = await p.evaluate(() => window.__look());
  const r = await p.evaluate(async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'), k = i.height / innerHeight, want = getComputedStyle(document.getElementById('loadscreen')).boxShadow.match(/\d+/g).slice(0, 3).map(Number); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, Math.round((innerHeight - 94) * k), i.width, Math.floor(92 * k)).data; let n = 0; for (let q = 0; q < d.length; q += 4) if ([0, 1, 2].every(j => Math.abs(d[q + j] - want[j]) < 6)) n++; return { part: n / (d.length / 4), want: want.join() }; }, buf.toString('base64'));
  C.ok(r.part > 0.98 && look === 'picture', `the screen taller than the page: only ${Math.round(r.part * 100)}% of what's below it is the picture's ground (${r.want}), and it's ${look}`); await p.evaluate(() => { document.getElementById('loadscreen').style.bottom = ''; }); await sleep(200);
}
async function whole(b, C) {
  const sv = await halves(), { letGo } = sv, L = { line: false, from: sv.from, away: true };
  const at = (p) => p.evaluate(() => { window.__tick(); return window.__look(); }), lsk = (p) => p.evaluate(() => document.querySelectorAll('.lsink .lsk:not([data-off])').length), S = [430, 775, 1], say = [];
  const bare = async (p, tag) => { C.ok(await p.evaluate(() => { const l = document.getElementById('loadscreen'); return l.classList.contains('on') && l.offsetHeight > 0; }), `${tag}: the loading screen isn't up`); C.ok(!await menusUp(p), `${tag}: the menus aren't put away`); const wk = BROWSER === 'webkit', a0 = wk && await ask(p); let g;
    // (WebKit's Linux build doesn't always give a screenshot: then the page has to be alive, and says itself what covers it. Any other browser has to give one)
    try { g = await ground(p, shot(tag.replace(/\W+/g, '_')), wk ? 12000 : 30000); } catch (e) { if (!wk || !/Timeout/.test(String(e.message))) throw e; }
    if (wk) { const a1 = await ask(p); if (g === undefined || !a0.alive || !a1.alive) console.log(`  ${tag}: ${g === undefined ? 'NO SCREENSHOT, looked at from the page itself' : 'a screenshot'}\n    before: ${a0.say}\n    after: ${a1.say}`); C.ok(a0.alive && a1.alive, `${tag}: THE PAGE IS STUCK: before ${a0.say}; after ${a1.say}`);
      if (g === undefined) { const l = (a1.layers || []).filter(l => l.up && l.here && !l.off).map(l => l.is); C.ok(l.includes('lsrows') && (l.includes('lsblur') || l.includes('lspic') || await at(p) === 'colours'), `${tag}: no screenshot, and what covers the screen is ${l.join(', ') || 'nothing'}`); say.push(`${tag} (no screenshot)`); return; } }
    say.push(`${tag} ${g.toFixed(2)}`); C.ok(g < 0.2, `${tag}: ${Math.round(g * 100)}% of the street is bare ground`); };
  try {
    // half the picture, and what moves here first
    let p = await open(b, S, L); await p.evaluate(() => { window.__lsShow('pub', 'everyone'); }); await p.waitForFunction(() => LoadInk.on.J.done && window.__look() !== 'colours', null, { timeout: 20000 }).catch(() => {}); await sleep(1200);
    let a = await at(p); C.ok(a === 'small' && !await lsk(p), `half the picture here: ${a}, ${await lsk(p)} moving (its small copy, whole, is wanted)`); await bare(p, 'half here'); letGo(); await p.waitForFunction(() => document.querySelector('.lsink .lsk'), null, { timeout: 20000 }).catch(() => {}); await sleep(400);
    a = await at(p); C.ok(a === 'picture' && await lsk(p) === 1, `the rest of it here: ${a}, ${await lsk(p)} moving`); await bare(p, 'all here'); await ahead(p, C); never(C, await p.evaluate(() => window.__seen), 'half the picture');
    // the bars gone (the taller shape, on its way) and back before it's here; then again, and it comes; then back
    sv.holding = true; for (const h of [873, 775]) { await p.setViewportSize({ width: 430, height: h }); await sleep(600); a = await at(p); C.ok(a === 'picture', `the bars, ${h} high, the other picture not here: ${a}`); } await sleep(700); await bare(p, 'bars gone and back'); C.ok(await at(p) === 'picture' && await lsk(p) === 1, `the bars gone and back: ${await at(p)}, ${await lsk(p)} moving`);
    await p.setViewportSize({ width: 430, height: 873 }); await sleep(500); letGo(); await sleep(1500); C.ok(await p.evaluate(() => LoadInk.on.J.shape === 'a') && await at(p) === 'picture' && await lsk(p) === 1, `the taller one, come: ${await at(p)}`); await bare(p, 'the taller one'); await p.setViewportSize({ width: 430, height: 775 }); await sleep(1500); C.ok(await at(p) === 'picture', `and back: ${await at(p)}`); await bare(p, 'and back');
    never(C, await p.evaluate(() => window.__seen), 'the bars'); console.log(`  the bars: ${await p.evaluate(() => window.__ahead || 0)} looks with the screen ahead of the page, the ground carrying on below it`); await done(p, C, 'the bars');
    // it's here but decode() turns it down (no memory), or never answers, for that one or for every picture on it: its stand-in first, then it goes up all the same, with everybody, the stand-ins still under it
    for (const [tag, re, hang] of [['decode fails', '/pub_\\w+\\.webp', false], ['decode never answers', '/pub_\\w+\\.webp', true], ['no decode at all', '^(?!data:image/png)', true]]) { sv.holding = false; p = await open(b, S, L); await p.evaluate(([re, hang]) => { window.__nodecode = new RegExp(re); window.__hang = hang; window.__lsShow('pub', 'everyone'); }, [re, hang]);
      await p.waitForFunction(() => document.querySelector('.lsink .lsk'), null, { timeout: 15000 }).catch(() => {}); await sleep(400); a = await at(p); const under = await p.evaluate(() => document.querySelectorAll('.lsink > .lsrows, .lsink > .lsblur').length); C.ok(a === 'picture' && await lsk(p) === 1 && under === 2, `${tag}: ${a}, ${await lsk(p)} moving, ${under} stand-ins under it`); await bare(p, tag);
      const r = await p.evaluate(() => window.__seen); never(C, r, tag); C.ok(r[0][0] !== 'picture', `${tag}: the picture's up before it could be known to be whole`); await done(p, C, tag); }
    // a page killed while it was loading a room's game, and loaded again at its plain address (the tab's own mark says where it was; no room server here, so getting back into the room is off: it'd fail, and take the screen away); the same without the look of it saved
    for (const look of [true, false]) { const tag = look ? 'killed in a room' : 'killed in a room, no look saved'; sv.holding = false; p = await open(b, S, L); await p.addInitScript(() => Object.defineProperty(window, '__autoRejoin', { get: () => null, set() {} })); const mark = await p.evaluate(async (look) => { window.__lsShow('pub', 'everyone'); await LoadArt.ready(); sessionStorage.setItem('rs_inroom', JSON.stringify({ code: 'QQQQ', t: Date.now(), g: 1, place: 'pub', mode: 'everyone', label: 'THE OYSTERFLEET', hint: '', ...(look ? LoadInk.now() : {}) })); return sessionStorage.getItem('rs_inroom'); }, look);
      // (its picture already here as the game's loading screen starts: that one's kept, not emptied)
      await p.reload({ waitUntil: 'commit' }); await p.waitForFunction(() => window.__lsShow && LoadInk.job && LoadInk.job.pic, null, { timeout: 60000 }); await p.evaluate(() => { window.__lsShow('pub', 'everyone'); }); await p.waitForFunction(() => document.querySelector('.lsink .lsk'), null, { timeout: 20000 }).catch(() => {}); await sleep(400); a = await at(p); C.ok(a === 'picture' && await lsk(p) === 1, `${tag}, its picture already here: ${a}, ${await lsk(p)} moving`); await bare(p, tag + ', already here');
     
      await p.evaluate((k) => { sessionStorage.setItem('rs_inroom', k); sessionStorage.removeItem('rs_back'); }, mark); /* (a second kill of its own, not one on the way back from the first: that goes home, tests/crashback.test.mjs) */ sv.holding = true; await p.reload({ waitUntil: 'commit' }); await p.waitForFunction(() => window.LoadInk && window.__look && document.querySelector('.lsink .lsrows'), null, { timeout: 60000 }).catch(() => {}); await sleep(500); a = await at(p); C.ok(a === 'small' || a === 'colours', `${tag}: ${a}`); await bare(p, tag);
      await p.waitForFunction(() => window.__lsShow, null, { timeout: 60000 }); await p.evaluate(() => { window.__lsShow('pub', 'everyone'); }); await sleep(900); a = await at(p); C.ok(a === 'small' && !await lsk(p), `${tag}, its game loading: ${a}, ${await lsk(p)} moving`); await bare(p, tag + ', loading'); letGo(); await p.waitForFunction(() => document.querySelector('.lsink .lsk'), null, { timeout: 20000 }).catch(() => {}); C.ok(await at(p) === 'picture', `${tag}, the picture here: ${await at(p)}`); if (look) never(C, await p.evaluate(() => window.__seen), tag); await done(p, C, tag); }
    console.log('  whole: bare ground at each step: ' + say.join(', '));
  } finally { sv.close(); }
}

async function real(b, C) {
  const p = await newPage(b, { width: 1180, height: 735, mobile: true }); await p.addInitScript(watch); await slow(p); await startGame(p, { place: 'pub', mode: 'everyone' }); const r = await p.evaluate(() => window.__seen);
  console.log(`  a real game from a link: ${r.map(s => s.join(' at ')).join(', ')}`); never(C, r, 'a real game'); C.ok(r.length && r[r.length - 1][0] === 'picture', 'a real game: the picture never came'); C.ok(!p.errors.length, 'a real game: page errors ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
}

// (no time spent on the pickers: every tap in the same moment, so the map's picture is asked for as GO is pressed)
async function next(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(watch); await slow(p); await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(1200); await p.keyboard.press('Shift'); await soloMenus(p, 'pub', 'roam');
  const dash = async (place, tag) => { await p.evaluate(async (place) => { window.__seen.length = 0; const q = (s) => document.querySelector(s), t = () => new Promise(r => setTimeout(r, 30)); const at = q('#start .screen.on').dataset.s; if (at === 'title') { q('.playbtn').click(); await t(); } if (at !== 'place') { q('#pick-solo').click(); await t(); }      // ('players' is the lobby's home, js/lobbyui.js: where MAIN MENU lets you out)
      q(`.scene[data-id="${place}"]`).click(); window.__menuShow('ready'); await t(); q('#go').click(); }, place);
    const at = await p.waitForFunction(() => window.__look() === 'picture' && window.__seen.length && window.LoadInk.on && LoadInk.on.place, null, { timeout: 120000 }).then(h => h.jsonValue()).catch(() => null);      // (which one, asked in the same moment: a slow machine's game was ready, and the screen gone, before a second question)
    return async () => { const r = await p.evaluate(() => window.__seen); console.log(`  ${tag}: ${r.map(s => s[0] + ' at ' + (s[1] - r[0][1])).join(', ')}`); never(C, r, tag); C.ok(at === place, `${tag}: it's showing ${at}`); C.ok(r.length && r[r.length - 1][0] === 'picture', `${tag}: its picture never came`); }; };
  await p.evaluate(() => history.back()); await sleep(900); if (!await p.evaluate(() => document.getElementById('pause').classList.contains('on'))) { console.log("  (the phone's BACK didn't open the pause menu here (noreload.test.mjs has that): its own button, then)"); await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(500); } await p.evaluate(() => document.getElementById('pause-quit').click());
  await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && ['title', 'players'].includes(s.dataset.s) && !window.RS; }, null, { timeout: 60000, polling: 30 }); let look = await dash('garden', 'BACK, MAIN MENU, then another map');
  await p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 240000 }); await look(); await p.evaluate(() => document.getElementById('play-flat').click()); await sleep(1500);
  await p.evaluate(() => document.getElementById('ui-change').click()); await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'place' && !window.RS; }, null, { timeout: 60000, polling: 30 }); look = await dash('shop', 'CHANGE, then another map'); await look();
  C.ok(!p.errors.length, 'game to game: page errors ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
}

export default async function () {
  const C = checker('loadinstant'); let b = null; if (SKIP.includes('cold')) console.log(`  (not run in WebKit, whose Linux build crashes on them, the old loading screen's too: ${SKIP.join(', ')})`);
  // (each on its own: a browser that dies in one is started again for the next, and says where it was)
  const one = async (name, f, ...a) => { for (let n = BROWSER === 'webkit' ? 3 : 1; n--;) if (!await once(name, n, f, a)) return; };
  const once = async (name, left, f, a) => { let again = false; if (!b || !b.isConnected()) { b = await launch(); b.on('disconnected', () => console.log(`  (the browser's gone, ${new Date().toISOString().slice(11, 19)})`)); } try { await f(b, C, ...a); } catch (e) { again = left > 0 && /Target crashed|has been closed/.test(String(e.message || e)); console.log(`  ${name}: ${again ? 'WEBKIT ITSELF CRASHED, so again: ' : ''}${String(e.stack || e).slice(0, again ? 160 : 700)}`); if (!again) C.ok(false, `${name}: ${b.isConnected() ? '' : 'the browser died: '}${String(e.message || e).slice(0, 200)}`); } for (const c of b.isConnected() ? b.contexts() : []) await c.close().catch(() => {}); if (again) { await b.close().catch(() => {}); b = null; } return again; };
  if (PART.split(',').includes('bisect')) await bisect(C);
  try { for (const s of SIZES) { if (part('cold')) await one('cold ' + s.slice(0, 2).join('x'), cold, s); if (part('warm')) await one('warm ' + s.slice(0, 2).join('x'), warm, s); if (part('games')) await one('games ' + s.slice(0, 2).join('x'), games, s); }
    if (PART.split(',').includes('halfshot')) for (const w of ['a bare page, not in it', 'a bare page, in it', 'the loading screen']) for (const n of [1, 0.5, 0]) await one(`halfshot ${w} ${n}`, halfshot, w, n);
    for (const [n, f] of [['guest', guest], ['odd', odd], ['whole', whole], ['real', real], ['next', next], ['titleup', titleup]]) if (part(n)) await one(n, f); } finally { if (b) await b.close().catch(() => {}); }
  return C.fails;
}
