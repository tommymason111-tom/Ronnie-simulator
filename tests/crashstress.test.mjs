// CRASH STRESS (the owner 2026-12-05: "do tests for everything"): the things a real phone does to a game that a normal
// play-through never does, on an upright phone made to look like an iPhone. Any page error or crash report fails.
// STRESS= picks the parts (default: all of them, each in its quick form; STRESS_FULL=1 for the long forms):
//   bite    every place: a bite of every kind of food about (three each), and every food's shape still has its copy in
//           memory (Lidl's doughnuts, cookies and sausage rolls had lost theirs to the level's memory saving: every bite
//           of one threw, 2.31.224)
//   menu    menu -> game -> menu over and over in one tab, leaving at every moment (while the squad, the place, the food
//           load, the moment it's ready, while playing); then RESTART ROUND and GAME MODE mashed; the next page load
//           mustn't think the last one was killed
//   rejoin  a room (the host and 3 fake players) with a real second phone: it leaves and joins again, mid-game, and its
//           connection and the host's drop and come back
//   bg      off the page and back (switching app, locking the phone: hidden, then frozen as iOS does), while loading and
//           while playing, again and again
//   ctx     the graphics lost (as iOS does to a page in the background) at each loading step, while playing, twice in
//           a row, and in a room: the game starts itself again into the same game (or room) by itself
//   lowmem  an iPhone out of memory: Safari's canvas limit reached (getContext('2d') gives null, as Safari does past
//           it), pictures that won't decode, sounds that won't decode: the game must still load and play
//   dev     developer mode's panel mashed: every attack, power-up, emote (everyone's), Imposter job, model line-up and
//           sound, as fast as the buttons go, twice (memory must come back to where it was after the first time)
// PLACES= narrows bite.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { phonePage, meter, soloMenus, testRoom, problems, mark, MB } from './lib/memsweep.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, joinRoom, pickGame, tapIn, freeRun } from './lib/room.mjs';

const ALL = ['bite', 'menu', 'rejoin', 'bg', 'ctx', 'lowmem', 'dev'];
const PARTS = process.env.STRESS ? process.env.STRESS.split(',') : ALL, FULL = process.env.STRESS_FULL === '1';
const PL = process.env.PLACES ? process.env.PLACES.split(',') : null;
const TITLE = 'http://game.local/index.html';
const onTitle = (p) => p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 });
const ready = (p, t = 240000) => p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: t });
const alive = (p) => Promise.race([p.evaluate(() => 1).then(() => true, () => false), sleep(15000).then(() => false)]);
// pause -> MAIN MENU (the title, on the same page since 2.31.261: tests/noreload.test.mjs)
const mainMenu = async (p) => { await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(400);
  await p.evaluate(() => document.getElementById('pause-quit').click());
  await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && ['title', 'players'].includes(s.dataset.s) && !window.RS; }, null, { timeout: 60000 }).catch(() => {}); };      // ('players' is the new lobby's home, js/lobbyui.js: where a game lets you out)
// the page hidden (and, on Chromium, frozen as iOS freezes a page it's put in the background), then back
const away = async (p, cdp, ms) => {
  await p.evaluate(() => { const v = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }; window.__vis = v; v(true); window.dispatchEvent(new Event('blur')); });
  if (cdp) await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }).catch(() => {});
  await sleep(ms);
  if (cdp) await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {});
  await p.evaluate(() => { window.__vis(false); window.dispatchEvent(new Event('focus')); });
};
const biteAll = (times) => ({ times, f: (k) => { const seen = new Set(), bad = []; let n = 0;
  for (const it of RS.items.items) { if (it.dead || !it.obj) continue; it.obj.traverse(o => { const g = o.geometry; if (!g || !g.attributes) return; const miss = Object.keys(g.attributes).filter(a => !g.attributes[a].isInterleavedBufferAttribute && !g.attributes[a].array); if (g.index && !g.index.array) miss.push('index'); if (miss.length) bad.push(it.type + ' (' + miss.join(', ') + ')'); }); }
  for (const it of RS.items.items.slice()) { const d = it.def; if (it.dead || it.heldBy || !d || d.bites < 2 || d.drink || d.prop || d.veg || d.poop || seen.has(it.type)) continue; seen.add(it.type); for (let i = 0; i < k && !it.dead; i++) { RS.bite(it); RS.sim(0.4, 1 / 30); n++; } }
  return { kinds: seen.size, bites: n, bad: [...new Set(bad)] }; } });

async function bite(C, b) {
  for (const place of (PL || (FULL ? ['shop', 'pub', 'garden', 'restaurant', 'bedroom'] : ['shop', 'pub']))) {
    const p = await phonePage(b);
    try { await startGame(p, { place, mode: 'roam0' }); const B = biteAll(3);
      const r = await p.evaluate(B.f, B.times);
      console.log(`  crashstress bite ${place}: ${r.bites} bites of ${r.kinds} kinds`);
      C.ok(!r.bad.length, `bite ${place}: food whose shape has lost its copy in memory (a bite of it throws): ${r.bad.slice(0, 6).join(', ')}`);
      C.ok(r.kinds >= 3, `bite ${place}: only ${r.kinds} kinds of food to bite`);
      const bad = problems(p); C.ok(!bad.length, `bite ${place}: ${bad.join(' | ')}`);
    } catch (e) { C.ok(false, `bite ${place}: ${String(e.message).slice(0, 300)}`); }
    await p.context().close();
  }
}

async function menu(C, b) {
  const p = await phonePage(b), cycles = [['pub', 'everyone', 'loading: squad'], ['shop', 'sweep', 'loading: place'], ['garden', 'bbq', 'loading: food'], ['restaurant', 'date', 'ready'], ['bedroom', 'everyone', 'play']];
  try {
    await p.goto(TITLE, { timeout: 180000, waitUntil: 'domcontentloaded' });
    for (const [place, mode, when] of (FULL ? cycles.concat(cycles) : [cycles[0], cycles[2], cycles[4]])) {
      await onTitle(p); await sleep(800);
      const go = soloMenus(p, place, mode).catch(() => {});
      if (when.startsWith('loading')) {      // (gone in the middle of loading: the phone's back, or the tab closed and opened again)
        await p.waitForFunction((w) => window.__crashStep === w, when, { timeout: 120000, polling: 30 }).catch(() => {});
        await p.goto(TITLE, { timeout: 180000, waitUntil: 'domcontentloaded' }).catch(() => {}); await go; continue;
      }
      await go; if (when === 'play') await sleep(5000);
      await mainMenu(p);
    }
    // in a game: RESTART ROUND six times as fast as the buttons go, then the game changed six times in a row
    await onTitle(p); await soloMenus(p, 'pub', 'everyone');
    for (let k = 0; k < 6; k++) { await p.evaluate(() => { document.getElementById('menu-btn').click(); document.getElementById('pause-restart').click(); }); await sleep(150); }
    await p.evaluate(() => { for (const m of ['snd', 'runpub', 'boss', 'bulkoff', 'roam', 'everyone']) { RS.newGame(m); RS.sim(0.1, 1 / 30); } RS.sim(3, 1 / 30); });
    C.ok(await alive(p) && await p.evaluate(() => RS.director.fullMode === 'everyone' && RS.director.running), 'menu: the game didn\'t survive RESTART and GAME MODE mashed');
    await mainMenu(p); await onTitle(p); await sleep(5000);      // (the crash reporter's "killed" check runs on this load)
    const killed = p.crashes.filter(c => c.k === 'killed'), lk = await p.evaluate(() => localStorage.getItem('rs_lastkill'));
    C.ok(!killed.length && !lk, `menu: leaving a game half-loaded was taken for the phone killing it: ${JSON.stringify(killed.map(c => c.m))} ${lk}`);
    const bad = problems(p); C.ok(!bad.length, `menu: ${bad.join(' | ')}`);
  } catch (e) { C.ok(false, `menu: ${String(e.message).slice(0, 300)} | ${problems(p).join(' | ')}`); }
  await p.context().close();
}

async function rejoin(C, b) {
  const host = await startRoomHost(); let H, G, step = 'the room';
  try {
    H = await testRoom(b, host, 3); step = 'the host into the game'; await pickGame(H, 'pub', 'roam'); await tapIn(H); await freeRun(H);
    const code = await H.evaluate(() => RS.net.code);
    G = await newPage(b, { width: 390, height: 844, mobile: true }); G.on('dialog', d => d.accept().catch(() => {}));
    const inAgain = async (k) => { step = 'the guest in, time ' + k; await openMenu(G, host.url); await joinRoom(G, code, 'GUESTY', 'chloe').catch(() => {}); await tapIn(G);      // (into a game already going it can be straight past the room screen, as roomchurn)
      await freeRun(G);
      const n = await H.waitForFunction(() => RS.net.players.size === 4, null, { timeout: 30000, polling: 300 }).then(() => 4, () => H.evaluate(() => RS.net.players.size));
      C.ok(n === 4, `rejoin ${k}: the host sees ${n + 1} in the room, not 5`); };
    await inAgain(0);
    for (let k = 1; k <= (FULL ? 5 : 3); k++) {
      step = 'the guest out, time ' + k; await sleep(2500); await mainMenu(G); await sleep(1000); await inAgain(k); step = 'a dropped connection, time ' + k;
      // the phone's connection drops (a lift, a tunnel) and comes back; then the host's
      const who = k % 2 ? G : H; await who.evaluate(() => { const w = RS.net.ws; if (w) w.close(); });
      const back = await who.waitForFunction(() => RS.net.status === 'on' && RS.net.connected, null, { timeout: 45000, polling: 500 }).then(() => true, () => false);
      C.ok(back, `rejoin ${k}: the ${who === G ? 'guest' : 'host'}'s dropped connection never came back (${await who.evaluate(() => RS.net.status).catch(() => '?')})`);
      // (hosting went to a fake player while the host was gone: it gives it back, or nobody new can get in, 2.31.224;
      // gone to the real guest it stays there, as the room server means it to)
      if (who === H) C.ok(await H.waitForFunction(() => { const n = RS.net, h = n.players.get(n.hostId); return n.host || (h && !/^BOT /.test(h.name || '')); }, null, { timeout: 20000, polling: 300 }).then(() => true, () => false), `rejoin ${k}: the host dropped out for a moment and hosting stayed with a fake player (${await H.evaluate(() => { const h = RS.net.players.get(RS.net.hostId); return h ? h.name : RS.net.hostId; }).catch(() => '?')})`);
    }
    await sleep(3000);
    for (const [nm, q] of [['host', H], ['guest', G]]) { const bad = problems(q); C.ok(!bad.length, `rejoin ${nm}: ${bad.join(' | ')}`); }
  } catch (e) { const st = H ? await H.evaluate(() => ({ s: document.querySelector('.screen.on') && document.querySelector('.screen.on').dataset.s, ready: document.body.classList.contains('ready'), mode: window.RS && RS.director.fullMode, n: window.RS && RS.net.players.size })).catch(() => ({})) : {};
    C.ok(false, `rejoin (${step}): ${String(e.message).slice(0, 300)} host ${JSON.stringify(st)} | ${[H, G].filter(Boolean).map(q => problems(q).join(' | ')).join(' || ')}`); }
  for (const q of [H, G]) if (q) await q.context().close();
  await host.close();
}

async function bg(C, b) {
  const p = await phonePage(b), cdp = await p.context().newCDPSession(p);
  try {
    // away in the middle of the load (the squad's models coming down), then for the place
    const t = p.goto('http://game.local/index.html?go=1&place=pub&mode=everyone', { timeout: 240000 });
    await p.waitForFunction(() => window.__crashStep === 'loading: squad', null, { timeout: 120000, polling: 30 }).catch(() => {});
    await away(p, cdp, 4000); await t; await ready(p);
    await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await p.evaluate(() => document.getElementById('play-flat') && document.getElementById('play-flat').click()); await sleep(2000);
    for (let k = 0; k < (FULL ? 12 : 6); k++) { await away(p, cdp, 600 + (k % 3) * 2500); await sleep(800 + (k % 2) * 1500); }
    const r = await p.evaluate(() => { const t0 = RS.time ? RS.time() : 0; RS.sim(2, 1 / 30); const bad = []; RS.scene.traverse(o => { if (o.position && !(isFinite(o.position.x) && isFinite(o.position.y) && isFinite(o.position.z))) bad.push(o.name || o.type); }); return { running: RS.director.running, nan: bad.slice(0, 4), paused: document.body.classList.contains('paused') }; });
    C.ok(r.running && !r.nan.length, `bg: after going away and back the game isn't right: ${JSON.stringify(r)}`);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('rs_run') || 'null'));
    C.ok(st && !st.bg, `bg: back on the page, the crash reporter still thinks it's away (a kill would go unreported): ${JSON.stringify(st)}`);
    const hang = p.crashes.filter(c => c.k === 'hang' || c.k === 'killed');
    C.ok(!hang.length, `bg: time away was reported as a crash: ${hang.map(c => c.k + ' ' + c.m).join(' | ')}`);
    const bad = problems(p); C.ok(!bad.length, `bg: ${bad.join(' | ')}`);
  } catch (e) { C.ok(false, `bg: ${String(e.message).slice(0, 300)} | ${problems(p).join(' | ')}`); }
  await p.context().close();
}

// the graphics lost when the page reaches `at` (a loading step, or 'playing'), given back 1.5s later; `twice` loses it
// again straight after; the page must start itself again, by itself, into the same game (Run the Pub's first night:
// a restart into the wrong game shows as another mode) or, in a room, back into the room
const CTX_MODE = 'runpub1';
async function ctxCase(C, b, at, { twice = false, room = null, menus = false } = {}) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  const label = `ctx ${room ? 'room ' : menus ? 'from the menus ' : ''}${at}${twice ? ' twice' : ''}`;
  try {
    await p.addInitScript(([at, twice, want]) => {
      window.__fresh = !!sessionStorage.getItem('__lost'); if (window.__fresh) return;      // (the page after the restart: left alone)
      const gls = [], gc = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...a) { const c = gc.call(this, t, ...a); if (c && /webgl/.test(t) && !gls.includes(c)) gls.push(c); return c; };
      const t = setInterval(() => { const st = window.__crashStep || '';
        const hit = at === 'playing' ? !!(window.RS && RS.director.running && RS.director.fullMode === want && document.getElementById('start').classList.contains('gone') && !document.querySelector('#loadscreen.on')) : st === at; if (!hit) return;
        const gl = gls.find(g => g.canvas && g.canvas.isConnected && !g.isContextLost()), x = gl && gl.getExtension('WEBGL_lose_context'); if (!x) return;
        clearInterval(t); sessionStorage.setItem('__lost', at + ' (' + st + ')'); x.loseContext();
        setTimeout(() => { x.restoreContext(); if (twice) setTimeout(() => { try { x.loseContext(); setTimeout(() => x.restoreContext(), 700); } catch (e) {} }, 60); }, 1500); }, 20); }, [at, twice, room ? 'roam' : CTX_MODE]);
    const play = setInterval(() => p.evaluate(() => { const b = document.getElementById('play-flat'); if (b && b.offsetParent && document.body.classList.contains('ready')) b.click(); }).catch(() => {}), 1000);
    let code = null;
    if (room) { await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
      await p.goto(`http://game.local/index.html?devmp=2&relay=${encodeURIComponent(room.url)}`, { timeout: 240000 });
      await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === 2 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 120000, polling: 500 });
      code = await p.evaluate(() => ronnieMP.net.code); await pickGame(p, 'pub', 'roam'); }
    else if (menus) { await p.goto(TITLE, { timeout: 180000, waitUntil: 'domcontentloaded' }); await onTitle(p); await sleep(800); soloMenus(p, 'pub', CTX_MODE).catch(() => {}); }
    else await p.goto(`http://game.local/index.html?go=1&place=pub&mode=${CTX_MODE}`, { timeout: 240000 });
    // back: a new page (started after the loss), in the same game, playing; in a room: back in the same room, hosting
    const ok = await p.waitForFunction(([room, code, want]) => { if (!window.__fresh || window.__glLost) return false;
      if (room) { const m = window.ronnieMP; return !!(m && m.net && m.net.status === 'on' && m.net.code === code && m.net.host); }
      return !!(window.RS && document.body.classList.contains('ready') && RS.director.running && RS.director.fullMode === want); }, [!!room, code, CTX_MODE], { timeout: 300000, polling: 500 }).then(() => true, () => false);
    clearInterval(play);
    const st = await p.evaluate(() => ({ lost: sessionStorage.getItem('__lost'), fresh: window.__fresh, step: window.__crashStep, mode: window.RS && RS.director.fullMode, url: location.search, net: window.ronnieMP && ronnieMP.net && [ronnieMP.net.status, ronnieMP.net.code, ronnieMP.net.host] })).catch(e => ({ err: e.message }));
    C.ok(ok, `${label}: the game didn't start itself again into the same ${room ? 'room' : 'game'} after its graphics came back (${JSON.stringify(st)})`);
    if (ok) await sleep(4000);
    const bad = problems(p).filter(x => !/context lost/i.test(x)); C.ok(!bad.length, `${label}: ${bad.join(' | ')}`);
  } catch (e) { C.ok(false, `${label}: ${String(e.message).slice(0, 300)}`); }
  await p.context().close();
}
async function ctx(C, b) {
  for (const at of (FULL ? ['loading: place', 'loading: food', 'loading: go', 'playing'] : ['loading: food', 'playing'])) await ctxCase(C, b, at);
  await ctxCase(C, b, 'loading: go', { menus: true });      // (no ?go in the address: the restart's address is made from the game)
  await ctxCase(C, b, 'playing', { twice: true });
  const host = await startRoomHost(); try { await ctxCase(C, b, 'playing', { room: host }); } finally { await host.close(); }
}

// SAFARI OUT OF MEMORY: past its canvas limit a new canvas gets no 2D context (null), as does any canvas over
// 16,777,216 pixels; CAP is set low so the game meets it while loading the pub (it holds ~145MB of canvases at its
// highest); plus pictures and sounds that fail to decode
const SAFARI_LIMITS = (cap) => { const L = []; const gc = HTMLCanvasElement.prototype.getContext;
  const live = () => { let n = 0; for (let i = L.length - 1; i >= 0; i--) { const c = L[i].deref(); if (!c) { L.splice(i, 1); continue; } n += c.width * c.height * 4; } return n; };
  window.__refused = 0;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    if (t === '2d' && !this.__has2d) { if (this.width * this.height > 16777216 || live() + this.width * this.height * 4 > cap) { window.__refused++; return null; } this.__has2d = 1; L.push(new WeakRef(this)); }
    return gc.call(this, t, ...a); }; };
async function lowmem(C, b) {
  const cases = [['canvas limit', SAFARI_LIMITS, 64e6], ['pictures and sounds that won\'t decode', () => {
    let n = 0; const cib = window.createImageBitmap; window.createImageBitmap = function (...a) { if (++n % 3 === 0) return Promise.reject(new DOMException('decode failed', 'InvalidStateError')); return cib.apply(this, a); };
    const A = window.BaseAudioContext || window.AudioContext; if (A) A.prototype.decodeAudioData = function (d, ok, bad) { const e = new DOMException('Unable to decode audio data', 'EncodingError'); if (bad) setTimeout(() => bad(e), 0); return Promise.reject(e); }; }, 0]];
  for (const [name, f, arg] of cases) {
    const p = await phonePage(b); await p.addInitScript(f, arg);
    try {
      await startGame(p, { place: 'pub', mode: 'everyone' });
      const r = await p.evaluate(() => { RS.sim(8, 1 / 30); RS.shot(); return { refused: window.__refused || 0, running: RS.director.running, mode: RS.director.fullMode }; });
      console.log(`  crashstress lowmem ${name}: ${JSON.stringify(r)}`);
      C.ok(r.running && r.mode === 'everyone', `lowmem ${name}: the game didn't get going: ${JSON.stringify(r)}`);
      if (arg) C.ok(r.refused > 0, `lowmem ${name}: the limit was never reached (the test's cap is too high for it)`);
      // (expected here: three.js saying a picture didn't load, and the game's own note that a canvas was refused)
      const bad = problems(p).filter(x => !/Couldn't load texture|canvas refused/.test(x)); C.ok(!bad.length, `lowmem ${name}: ${bad.join(' | ')}`);
    } catch (e) { C.ok(false, `lowmem ${name}: ${String(e.message).slice(0, 300)} | ${problems(p).join(' | ')}`); }
    await p.context().close();
  }
}

async function dev(C, b) {
  const p = await phonePage(b);
  try {
    const m = await meter(b, p);
    await startGame(p, { place: 'pub', mode: 'roam', dev: true });
    await p.waitForFunction(() => document.getElementById('dev-panel'), null, { timeout: 30000 });
    const mash = () => p.evaluate(async () => {
      const P = document.getElementById('dev-panel'), tab = (t) => P.querySelector(`[data-tab="${t}"]`).click(), all = (sel) => [...P.querySelectorAll(sel)];
      const tick = (s = 0.15) => RS.sim(s, 1 / 30), out = { attacks: 0, power: 0, emotes: 0, jobs: 0, sounds: 0 };
      tab('attacks'); for (const bt of all('[data-who]')) { bt.click(); tick(0.3); out.attacks++; tab('attacks'); } RS.sim(6, 1 / 30);
      tab('power'); for (const bt of all('[data-pu]')) { bt.click(); tick(); out.power++; tab('power'); } RS.sim(4, 1 / 30);
      tab('emotes'); for (const ch of all('[data-ch]').map(x => x.dataset.ch)) { P.querySelector(`[data-ch="${ch}"]`).click(); for (const bt of all('[data-em]').slice(0, 6)) { bt.click(); tick(0.1); out.emotes++; } } RS.sim(3, 1 / 30);
      tab('imposter'); for (const id of all('[data-job]').map(x => x.dataset.job)) { tab('imposter'); P.querySelector(`[data-job="${id}"]`).click(); tick(0.3); out.jobs++; const x = [...document.querySelectorAll('#imp-panel button')].find(e => e.offsetParent); if (x) x.click(); }
      tab('models'); for (const v of ['all', 'sizes', 'one']) { const bt = P.querySelector(`[data-mview="${v}"]`); if (bt) { bt.click(); for (const a of ['walk', 'run', 'emote', 'idle']) { const ab = P.querySelector(`[data-manim="${a}"]`); if (ab) ab.click(); tick(0.3); } } } const cl = P.querySelector('[data-mclear]'); if (cl) cl.click();
      tab('sounds'); for (const bt of all('[data-snd]')) { bt.click(); out.sounds++; } await new Promise(r => setTimeout(r, 1500));
      tab('emotes'); RS.sim(4, 1 / 30); return out; });
    const r1 = await mash(), s1 = await m.settled(); const r2 = await mash(), s2 = await m.settled();
    console.log(`  crashstress dev: ${JSON.stringify(r1)}; settled ${MB(s1 && s1.est)}MB -> ${MB(s2 && s2.est)}MB, nodes ${s1 && s1.nodes} -> ${s2 && s2.nodes}`);
    C.ok(r1.attacks >= 8 && r1.power >= 3 && r1.emotes >= 20 && r1.jobs >= 5, `dev: the panel's buttons weren't all there: ${JSON.stringify(r1)}`);
    if (s1 && s2) { const heap = (s) => s.js + s.emb + s.ab;
      C.ok(heap(s2) - heap(s1) <= 40e6 && s2.gpu - s1.gpu <= 30e6 && s2.cv - s1.cv <= 12e6 && s2.nodes - s1.nodes <= 400, `dev: everything fired twice left memory behind: heap ${MB(heap(s1))} -> ${MB(heap(s2))}MB, gpu ${MB(s1.gpu)} -> ${MB(s2.gpu)}MB, canvases ${MB(s1.cv)} -> ${MB(s2.cv)}MB, nodes ${s1.nodes} -> ${s2.nodes}`); }
    const bad = problems(p); C.ok(!bad.length, `dev: ${bad.join(' | ')}`);
  } catch (e) { C.ok(false, `dev: ${String(e.message).slice(0, 300)} | ${problems(p).join(' | ')}`); }
  await p.context().close();
}

export default async function () {
  const C = checker('crashstress'), b = await launch();
  const RUN = { bite, menu, rejoin, bg, ctx, lowmem, dev };
  try { for (const part of PARTS) { if (!RUN[part]) { C.ok(false, `STRESS=${part}: no such part (${ALL.join(', ')})`); continue; } const t0 = Date.now(); await RUN[part](C, b); console.log(`  crashstress ${part}: ${Math.round((Date.now() - t0) / 1000)}s`); } }
  finally { await b.close(); }
  return C.fails;
}
