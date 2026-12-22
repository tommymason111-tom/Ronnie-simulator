// THE NEW HOME SCREEN AND LOBBY (js/lobbyui.js, css/lobby.css; the owner's design, 2026-12-22), on an upright phone first:
//   title   only the name of the game, Ronnie and PLAY show; he's in the middle, between the two, with six bits of food round
//           him, all of it on the screen. (Upright phones big and small, a phone on its side, a computer, a tablet)
//   back    dragging food (or anything) on the title never moves the page, and he comes back from the lobby the same shape as he was
//   name    no username yet: PLAY drops the pub sign, in the middle, with no LATER on it. The name goes up on the sign. With the
//           server out of reach you still get in, through his mouth, and the name's kept to ask for again
//   pages   every page and pop-up at five sizes: no words cut off or on top of others, every button on the screen and pressable
//   you     tap yourself: YOUR CHARACTER. Cartoon has no emotes; the 3D model has an EMOTE button, which turns into BACK while the
//           emotes are up, and an emote plays on the spot. A tap on somebody else is a slight knock, and nobody speaks
//   room    a host and a guest on the real room server: INVITE opens a room, in by its code, ready, a game picked reaches the guest,
//           an emote's seen by the other one, nobody but the host has KICK, kicked (SURE? first) and told so; 4, 6, 8 and 10 spots
//           as the room fills, and a button for the rest
//   friends two phones on the real friends server: a taken name's refused on the sign, FRIENDS finds a mate, the bell counts the
//           request and the invite, and JOIN lands you in their lobby
//   game    in the headset the old pages show instead. PLAY starts the game picked, with nothing of the lobby left in the page, and leaving it lands back in the lobby
// NL= picks the parts (default all). SHOT_DIR= saves pictures
import fs from 'fs';
import path from 'path';
import { launch, newPage, sleep, checker, ROOT } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const PARTS = (process.env.NL || 'title,back,name,pages,you,room,friends,game').split(','), DIR = process.env.SHOT_DIR || '';
const lib = (f) => fs.readFileSync(path.join(ROOT, 'tests/lib', f), 'utf8');
const SIZES = [['phone', 390, 844, true], ['small', 360, 640, true], ['side', 844, 390, true], ['pc', 1280, 720, false], ['tablet', 820, 1180, true]];
const named = (p, n = 'big_ron_99') => p.addInitScript((n) => { try { if (!localStorage.getItem('rs_uname')) localStorage.setItem('rs_uname', n); } catch (e) {} }, n);
const pic = (p, n) => (DIR ? p.screenshot({ path: path.join(DIR, `nl_${n}.png`) }) : 0);
const st = (p) => p.evaluate(() => ({ s: MenuCore.screen(), pg: LobbyUI.state.pg, on: LobbyUI.state.on, ov: LobbyUI.state.ov && LobbyUI.state.ov.t, n: ronnieMP.net ? ronnieMP.net.players.size + 1 : 0, host: !!(ronnieMP.net && ronnieMP.net.host) }));
const act = (p, a, ...x) => p.evaluate(([a, x]) => { LobbyUI.act[a](...x); }, [a, x]);
const until = (p, f, a, timeout = 15000) => p.waitForFunction(f, a, { timeout }).then(() => true, () => false);
const home = (p) => p.evaluate(() => document.querySelector('.playbtn').click()).then(() => until(p, () => LobbyUI.state.pg === 'home'));

export default async function () {
  const C = checker('newlobby'), b = await launch();
  const errs = (n, p) => C.ok(!p.errors.length, `${n}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  const title = async ([n, w, h, mobile]) => {
    const p = await newPage(b, { width: w, height: h, mobile }); await named(p); await p.goto('http://game.local/index.html');
    C.ok(await until(p, () => window.ronnieHero && document.querySelector('.herobox.three'), null, 45000), `title ${n}: Ronnie never turned up`); await sleep(1800); await pic(p, 'title_' + n);
    const r = await p.evaluate(() => { const W = innerWidth, H = innerHeight, box = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
      const seen = [...document.querySelectorAll('body button, body .tagline, body #devrow, body #rain')].filter(e => { const q = e.getBoundingClientRect(), c = getComputedStyle(e); return q.width > 2 && c.visibility !== 'hidden' && e.checkVisibility({ opacityProperty: true }); }).map(e => e.id || e.className);
      return { W, H, seen, logo: [...document.querySelectorAll('#logo span span')].map(e => e.getBoundingClientRect()).reduce((a, q) => ({ l: Math.min(a.l, q.left), t: Math.min(a.t, q.top), r: Math.max(a.r, q.right), b: Math.max(a.b, q.bottom) }), { l: 9e9, t: 9e9, r: 0, b: 0 }), play: box('.playbtn'), mouth: ronnieHero.mouthScreen(), food: ronnieHero.trayScreen().map(f => [Math.round(f.x), Math.round(f.y)]) }; });
    C.ok(r.seen.length === 1, `title ${n}: more than PLAY to press: ${JSON.stringify(r.seen)}`);
    C.ok(Math.abs(r.mouth.x - r.W / 2) < r.W * 0.05, `title ${n}: he isn't in the middle (${Math.round(r.mouth.x)} of ${r.W})`);
    if (n !== 'side') C.ok(r.mouth.y > r.logo.b + 60 && r.mouth.y < r.play.t - 40, `title ${n}: he isn't between the name and PLAY: ${JSON.stringify(r)}`);
    C.ok(r.food.length === 6 && r.food.every(([x, y]) => x > 24 && x < r.W - 24 && y > 20 && y < r.H - 20), `title ${n}: food off the edge or missing: ${JSON.stringify(r.food)}`);
    for (const k of ['logo', 'play']) C.ok(r[k].l >= 8 && r[k].r <= r.W - 8 && r[k].t >= 6 && r[k].b <= r.H - 6, `title ${n}: ${k} too near the edge: ${JSON.stringify(r[k])}`);
    errs('title ' + n, p); await p.context().close();
  };
  // an iPhone's finger on the title: nothing you drag, food or not, ever moves the page (menu.js scrolls pages by hand). Then in through his mouth
  // with a real tap, and back by "Opening screen": he's exactly as he was (he came back drawn for a square, stretched to the phone's shape)
  const back = async () => {
    const p = await newPage(b, { width: 393, height: 708, mobile: true }); await named(p); await p.goto('http://game.local/index.html'); C.ok(await until(p, () => window.ronnieHero && document.querySelector('.herobox.three'), null, 45000), 'back: Ronnie never turned up'); await sleep(1500);
    const cdp = await p.context().newCDPSession(p), drag = async (x, y, dx, dy) => { const at = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await at('touchStart', x, y); for (let i = 1; i <= 10; i++) { await at('touchMove', x + dx * i / 10, y + dy * i / 10); await sleep(25); } const top = await p.evaluate(() => [document.querySelector('.screen[data-s="title"]'), document.querySelector('#start'), document.scrollingElement, document.body].map(e => Math.round(e.scrollTop)).concat(Math.round(document.querySelector('.playbtn').getBoundingClientRect().top))); await at('touchEnd'); return top; };
    const how = () => p.evaluate(() => { const m = ronnieHero.mouthScreen(), f = ronnieHero.trayScreen(); return { mx: m.x, my: m.y, r: m.r, food: f.map(q => [q.x, q.y]) }; }), was = await how(), play = await p.evaluate(() => Math.round(document.querySelector('.playbtn').getBoundingClientRect().top)), low = was.food.reduce((a, q) => (q[1] > a[1] ? q : a));
    for (const [n, t] of [['the background', await drag(196, 560, 0, -300)], ['the food', await drag(low[0], low[1], 10, -260)], ['PLAY', await drag(196, play + 30, 0, -200)]]) C.ok(t.slice(0, 4).every(v => v === 0) && Math.abs(t[4] - play) < 14, `back: dragging ${n} moved the page: ${JSON.stringify(t)}, PLAY was at ${play}`);
    await sleep(1500); const at = await p.evaluate(() => { const r = document.querySelector('.playbtn').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.touchscreen.tap(...at); C.ok(await until(p, () => LobbyUI.state.pg === 'home'), 'back: PLAY never got to the lobby'); await sleep(900);
    await p.evaluate(() => LobbyUI.act.title()); await sleep(3500); await pic(p, 'back'); const is = await how();
    C.ok(Math.abs(is.mx - was.mx) < 6 && Math.abs(is.my - was.my) < 12 && Math.abs(is.r - was.r) < 3 && is.food.every((q, i) => Math.hypot(q[0] - was.food[i][0], q[1] - was.food[i][1]) < 24), `back: he came back a different shape: ${JSON.stringify(was)} -> ${JSON.stringify(is)}`);
    errs('back', p); await p.context().close();
  };
  const name = async () => {
    const p = await newPage(b, { width: 390, height: 844, mobile: true, uname: true }); await p.goto('http://game.local/index.html'); await until(p, () => window.ronnieHero, null, 45000); await sleep(500);
    C.ok(!(await p.$('#fr-uname')), 'name: asked before PLAY was pressed');
    await p.tap('.playbtn'); C.ok(await until(p, () => document.querySelector('#fr-uname.sg .sgn')), 'name: no sign'); await sleep(1700); await pic(p, 'sign');
    const s = await p.evaluate(() => { const r = document.querySelector('#fr-uname .brd').getBoundingClientRect(); return { mid: (r.top + r.bottom) / 2 / innerHeight, later: !!document.querySelector('#fr-uname [data-later]') || /later/i.test(document.querySelector('#fr-uname').textContent) }; });
    C.ok(!s.later, 'name: there is a LATER on the sign'); C.ok(s.mid > 0.38 && s.mid < 0.62, `name: the sign isn't in the middle (${s.mid.toFixed(2)})`);
    await p.fill('#fr-un-in', 'ab'); await sleep(500); C.ok(await p.$eval('#fr-uname [data-save]', e => e.disabled), 'name: two letters were let in');
    await p.fill('#fr-un-in', 'BIG_RON_MMMMMMWW'); await sleep(900); await pic(p, 'sign_long');
    const a = await p.evaluate(() => { const e = document.querySelector('#fr-uname .arms b'); return { t: e.textContent, over: e.scrollWidth - e.clientWidth }; }); C.ok(a.t === 'BIG_RON_MMMMMMWW' && a.over <= 1, `name: a long name doesn't fit on the sign: ${JSON.stringify(a)}`);
    await p.tap('#fr-uname [data-save]'); C.ok(await until(p, () => LobbyUI.state.pg === 'home', null, 6000), 'name: never got into the lobby'); await sleep(900);
    const e = await p.evaluate(() => ({ u: localStorage.rs_uname, w: localStorage.rs_uname_want, left: !!document.querySelector('#fr-uname, #lob-gulp'), cls: document.documentElement.className, pill: document.querySelector('#lob .me').textContent }));
    C.ok(e.u === 'BIG_RON_MMMMMMWW' && e.w === e.u, `name: not kept: ${JSON.stringify(e)}`); C.ok(!e.left && !/lob-dive|lob-ask/.test(e.cls), `name: something left behind: ${JSON.stringify(e)}`); C.ok(e.pill === e.u, 'name: not on the pill');
    await p.tap('#lob .me'); await sleep(300); C.ok((await st(p)).pg === 'pro' && !(await p.$('#fr-uname')), 'name: the pill should open the profile, not the name sign'); errs('name', p); await p.context().close();
  };
  const pages = async ([n, w, h, mobile]) => {
    const p = await newPage(b, { width: w, height: h, mobile }); await named(p, 'WWWWWWWWMMMMMMMM'); await p.addInitScript(() => { try { localStorage.setItem('rs_lastkill', JSON.stringify({ at: Date.now() - 60000, st: 'new game: snd', p: 'pub', md: 'roam', fk: 4, mem: 900, v: '9.9.9' })); localStorage.setItem('rs_lasterr', JSON.stringify({ at: Date.now(), k: 'error', m: 'boom <b>x</b>', s: 'snd.js:10', md: 'snd' })); } catch (e) {} });      // (the phone closed the game last time: its button and page are up too)
    await p.goto('http://game.local/index.html'); await sleep(1500); await p.evaluate(lib('textcheck.js')); await p.evaluate(lib('btncheck.js')); await home(p);
    const look = async (k, scope = '#lob') => { await sleep(420); await pic(p, `${n}_${k}`);
      const r = await p.evaluate(async (scope) => ({ t: window.__textCheck(document.querySelector(scope)).filter(x => !(x.kind.startsWith('cut off') && [...document.querySelectorAll('#lob .sl .cp')].some(c => c.textContent === x.text))).map(x => `${x.kind}: "${x.text}"${x.by ? ' by "' + x.by + '"' : ''}`), b: (await window.__btnCheck(scope)).map(x => x.what + ' ' + x.why), side: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll(scope + ' *')].filter(e => e.childNodes.length && [...e.childNodes].some(c => c.nodeType === 3 && c.data.trim()) && e.offsetWidth > 2 && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent.slice(0, 20)) }), scope);
      C.ok(!r.t.length, `${n} ${k}: words: ${r.t.slice(0, 4).join(' | ')}`); C.ok(!r.b.length, `${n} ${k}: buttons: ${r.b.slice(0, 4).join(' | ')}`); C.ok(!r.side, `${n} ${k}: slides sideways`); C.ok(!r.small.length, `${n} ${k}: tiny words: ${r.small.slice(0, 3)}`); };
    await sleep(700); await look('home'); for (const k of ['games', 'squad', 'room', 'scores']) { await act(p, 'tab', k); await look(k); } await act(p, 'go', 'pro'); await look('pro'); await act(p, 'tab', 'squad'); await act(p, 'emo'); await look('emotes');
    await act(p, 'go', 'home'); C.ok(await p.$('[data-a="ov:closed"]'), `${n}: no button for the game closing last time`); for (const k of ['closed', 'chr', 'lobby']) { await act(p, 'ov', k); await look(k, '#lob-ov'); await act(p, 'close'); } await act(p, 'tab', 'games'); for (const k of ['everyone', 'eatoff', 'runpub']) { await act(p, 'mode', k); await look('mode_' + k, '#lob-ov'); await act(p, 'close'); }
    await act(p, 'go', 'home'); await act(p, 'dance'); await look('dance'); errs('pages ' + n, p); await p.context().close();
  };
  const you = async () => {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await named(p); await p.goto('http://game.local/index.html'); await sleep(1200); await home(p); await sleep(900);
    await p.tap('.pl[data-a="poke:me"] .hit', { force: true }); await sleep(300); C.ok((await st(p)).ov === 'chr', 'you: tapping yourself should open YOUR CHARACTER');
    await p.tap('[data-a="look:2d"]'); await p.tap('[data-a="chr:chloe"]'); await p.tap('.go[data-a="close"]'); await sleep(200); C.ok(!(await p.$('[data-a="dance"]')) && (await p.$('.pl img[src*="/p_"]')), 'you: a cartoon shouldn\'t have an EMOTE button');
    await act(p, 'ov', 'chr'); await p.tap('[data-a="look:3d"]'); await p.tap('.go[data-a="close"]'); await sleep(200); C.ok(await p.$('.pl img[src*="/s_chloe"]'), 'you: the 3D model isn\'t in the lobby');
    const word = () => p.$eval('.side.r .rc small', e => e.textContent); C.ok((await word()) === 'EMOTE', 'you: no EMOTE button'); await p.tap('[data-a="dance"]'); await sleep(200);
    C.ok((await word()) === 'BACK' && (await p.$$('.deck .mv button')).length === 4, `you: EMOTE should turn into BACK, with four emotes (${await word()})`); await p.tap('[data-a="jig:1"]'); C.ok(await until(p, () => document.querySelector('.pl .emo')), 'you: the emote didn\'t play'); await pic(p, 'emote');
    await p.tap('[data-a="dance"]'); await sleep(200); C.ok((await word()) === 'EMOTE' && (await p.$('.deck .play')) && !(await p.$('.emo')), 'you: BACK should bring your character and PLAY back');
    // settings over the lobby: the game knows it's up (uistate.js), it's all on the screen, and DONE brings the lobby back
    await p.tap('.hd [data-a="settings"]'); await sleep(500); await pic(p, 'settings');
    const se = await p.evaluate(() => { const s = document.getElementById('settings'), q = s.firstElementChild.getBoundingClientRect(), d = document.getElementById('set-close').getBoundingClientRect(), u = document.elementFromPoint(d.x + d.width / 2, d.y + d.height / 2); return { ui: RSUI.state, on: !s.hidden, box: [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom].map(Math.round), top: !!u && u.id === 'set-close' }; });
    C.ok(se.on && se.ui === 'settings' && Math.min(...se.box) >= 0 && se.top, `you: settings over the lobby: ${JSON.stringify(se)}`); await p.tap('#set-close'); await sleep(500); C.ok((await p.evaluate(() => document.getElementById('settings').hidden && RSUI.state !== 'settings')) && (await st(p)).pg === 'home', 'you: DONE didn\'t bring the lobby back');
    await p.evaluate(() => { const n = { connected: true, host: true, code: 'TEST', players: new Map([['7', { id: '7', name: 'MATEY', char: 'ian', ready: true }]]), send() {} }; ronnieMP.net = n; dispatchEvent(new Event('rs-lobby')); }); await sleep(900);
    const k = await p.evaluate(async () => { const e = document.querySelector('.pl[data-a="poke:7"]'); e.click(); await new Promise(r => setTimeout(r, 70)); const h = e.querySelector('.ht'), m = new DOMMatrix(getComputedStyle(h).transform); return { x: Math.abs(m.e), turn: Math.abs(Math.atan2(m.b, m.a) * 57.3), say: !!document.querySelector('.say'), ov: !!LobbyUI.state.ov }; });
    C.ok(k.x > 0.5 && k.x < 14 && k.turn < 5 && !k.say && !k.ov, `you: a tap on a mate should be a slight knock and no more: ${JSON.stringify(k)}`); errs('you', p); await p.context().close();
  };
  const room = async () => {
    const host = await startRoomHost(), R = '&relay=' + encodeURIComponent(host.url);
    try {
      const mk = async (n) => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await named(p, n); await p.goto('http://game.local/index.html?x=1' + R); return p; }, [H, G] = await Promise.all([mk('big_ron_99'), mk('GuestyMcGuest_16')]); await sleep(1500);
      await home(H); await sleep(500); await H.tap('.slot'); C.ok(await until(H, () => ronnieMP.net && ronnieMP.net.connected), 'room: INVITE didn\'t open a room'); await sleep(500); const code = await H.evaluate(() => ronnieMP.net.code);
      C.ok((await H.$eval('#lob-ov', e => e.textContent)).includes(code), 'room: the code isn\'t on the invite'); await H.tap('#lob-ov .rb[data-a="close"]');
      await home(G); await act(G, 'tab', 'room'); await sleep(300); await G.fill('#lob-code', code.toLowerCase()); await G.tap('[data-a="join"]');
      if (await until(G, () => MenuCore.screen() === 'mpchar', null, 2500)) await G.tap('[data-a="joinroom"]'); C.ok(await until(G, () => ronnieMP.net && ronnieMP.net.players.size === 1 && LobbyUI.state.pg === 'home'), 'room: the code didn\'t get the guest in'); await sleep(900);
      C.ok((await H.$$('.nt')).length === 2 && (await H.$$('.slot')).length === 2, 'room: the host doesn\'t see two people and two free spots'); await H.tap('.play'); await sleep(200); C.ok(/GuestyMcGuest_16/.test(await H.$eval('.toast', e => e.textContent).catch(() => '')), 'room: PLAY should say who isn\'t ready');
      await G.tap('.play'); C.ok(await until(H, () => !document.querySelector('.play.wait')), 'room: the guest\'s READY didn\'t reach the host');
      await act(H, 'tab', 'games'); await act(H, 'mode', 'sweep'); await sleep(200); C.ok((await H.$eval('.go[data-a="select"]', e => e.textContent)) === 'SELECT GAMEMODE', 'room: the button should say SELECT GAMEMODE'); await H.tap('.go[data-a="select"]');
      C.ok(await until(G, () => /SUPERMARKET SWEEP/.test(document.querySelector('.deck').textContent) && /_shop\./.test(document.querySelector('.str').src)), 'room: the guest doesn\'t see the game picked');
      await act(G, 'dance'); await sleep(200); await G.tap('[data-a="jig:0"]'); C.ok(await until(H, () => document.querySelector('.pl .emo')), 'room: the host doesn\'t see the guest\'s emote');
      await act(G, 'ov', 'lobby'); C.ok(!(await G.$('[data-a^="kick"]')) && !(await G.$('[data-a="lock"]')), 'room: a guest has the host\'s buttons'); await act(H, 'ov', 'lobby'); await H.tap('[data-a="lock"]'); C.ok(await until(H, () => ronnieMP.locked), 'room: the lock didn\'t go on'); await sleep(200); await H.tap('[data-a="lock"]');
      await sleep(200); await H.tap('[data-a^="kick"]'); await sleep(200); C.ok((await st(H)).n === 2 && /SURE/.test(await H.$eval('[data-a^="kick"]', e => e.textContent)), 'room: KICK should ask SURE? first'); await H.tap('[data-a^="kick"]');
      C.ok(await until(G, () => !ronnieMP.net && LobbyUI.state.pg === 'room' && /removed/i.test(document.querySelector('.stt').textContent)), 'room: the guest wasn\'t told they were kicked'); await act(H, 'close');
      for (const [n, spots] of [[4, 4], [5, 6], [8, 8], [9, 10], [20, 10]]) { await H.evaluate((n) => { const P = ronnieMP.net.players, F = ['ian', 'chloe', 'harry', 'ben', 'noah', 'lewis', 'alfie']; P.clear(); for (let i = 1; i < n; i++) P.set('t' + i, { id: 't' + i, name: ['WWWWWWWWMMMMMMMM', 'Al', 'big_dave_1987'][i % 3] + '', char: F[i % 7], lk: i % 2, ready: true }); dispatchEvent(new Event('rs-lobby')); }, n); await sleep(850); await pic(H, 'crowd' + n);
        const r = await H.evaluate(() => { const T = [...document.querySelectorAll('.nt')].map(e => e.getBoundingClientRect()); let over = 0; T.forEach((a, i) => T.forEach((b, j) => { if (j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4) over++; })); return { over, off: T.filter(a => a.left < -1 || a.right > innerWidth + 1).length, n: T.length, slots: document.querySelectorAll('.slot').length, more: (document.querySelector('#lob-more:not([hidden])') || {}).textContent || '' }; });
        C.ok(r.n === Math.min(n, 10) && r.n + r.slots === spots && !r.over && !r.off, `room: ${n} people: ${JSON.stringify(r)}`); C.ok(n <= 10 ? !r.more : r.more.includes('+10 MORE'), `room: ${n} people: the button for the rest says "${r.more}"`); }
      errs('room host', H); errs('room guest', G); await H.context().close(); await G.context().close();
    } finally { await host.close(); }
  };
  const friends = async () => {
    const host = await startRoomHost(), R = '&relay=' + encodeURIComponent(host.url), hb = (p) => p.evaluate(() => RSFriends.hb());
    try {
      const mk = async () => { const p = await newPage(b, { width: 390, height: 844, mobile: true, uname: true }); await p.goto('http://game.local/index.html?x=1' + R); await until(p, () => window.RSFriends && RSFriends.code(), null, 30000); return p; }, [A, B] = await Promise.all([mk(), mk()]);
      const sign = async (p, n) => { await p.evaluate(() => document.querySelector('.playbtn').click()); await until(p, () => document.querySelector('#fr-un-in')); await p.fill('#fr-un-in', n); }, free = (p) => until(p, () => { const e = document.querySelector('#fr-uname [data-save]'); return e && !e.disabled; }), go = (p) => p.evaluate(() => document.querySelector('#fr-uname [data-save]').click()), inn = (p) => until(p, () => LobbyUI.state.pg === 'home' && !document.querySelector('#fr-uname, #lob-gulp'));
      await sign(A, 'Alfa_Lad'); C.ok(await free(A), 'friends: a free name wasn\'t let through'); await go(A); C.ok(await inn(A), 'friends: A never got in');
      await sign(B, 'ALFA_LAD'); C.ok(await until(B, () => /taken/i.test(document.getElementById('fr-un-av').textContent)), 'friends: a taken name isn\'t refused on the sign'); C.ok(await B.$eval('#fr-uname [data-save]', e => e.disabled), 'friends: a taken name can be saved');
      await B.fill('#fr-un-in', 'bravo_b'); await free(B); await go(B); C.ok(await inn(B), 'friends: B never got in');
      // MATES > Friends: find A by name, add. A's bell (on the lobby's home page) counts it; ACCEPT from there
      await act(B, 'tab', 'room'); await B.evaluate(() => document.querySelector('[data-a="friends:friends"]').click()); C.ok(await until(B, () => document.querySelector('#fr-modal #fr-find')), 'friends: the Friends row didn\'t open them'); await B.fill('#fr-find', 'alf'); C.ok(await until(B, () => document.querySelector('#fr-modal .found [data-addid]')), 'friends: A wasn\'t found'); await B.evaluate(() => document.querySelector('#fr-modal .found [data-addid]').click()); await sleep(1200); await B.evaluate(() => RSFriends.close());
      await hb(A); C.ok(await until(A, () => { const e = document.querySelector('#lob .hd [data-a="bell"] em'); return e && !e.hidden && e.textContent === '1'; }), 'friends: A\'s bell doesn\'t say 1'); await A.evaluate(() => document.querySelector('#lob .hd [data-a="bell"]').click()); C.ok(await until(A, () => document.querySelector('#fr-notes [data-acc]')), 'friends: nothing to accept under the bell'); await pic(A, 'bell');
      const nb = await A.evaluate(() => { const q = document.getElementById('fr-notes').getBoundingClientRect(); return [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom].map(Math.round); }); C.ok(Math.min(...nb) >= 0, `friends: the bell's list is off the screen: ${nb}`); await A.evaluate(() => document.querySelector('#fr-notes [data-acc]').click()); await sleep(1200); await hb(B); await hb(A);
      // A's INVITE lists B, who's online; the invite's under B's bell, and JOIN lands B in A's lobby
      await A.evaluate(() => { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); document.querySelector('.slot').click(); }); await until(A, () => ronnieMP.net && ronnieMP.net.connected); await hb(A); C.ok(await until(A, () => document.querySelector('#lob-ov [data-a^="inv:"]')), 'friends: B isn\'t in A\'s INVITE list'); await pic(A, 'invite'); await A.evaluate(() => document.querySelector('#lob-ov [data-a^="inv:"]').click()); C.ok(await until(A, () => /SENT/.test((document.querySelector('#lob-ov [data-a^="inv:"]') || {}).textContent)), 'friends: INVITE doesn\'t say SENT');
      await act(B, 'tab', 'home'); await hb(B); await sleep(500); await B.evaluate(() => { document.querySelector('#lob .hd [data-a="bell"]').click(); }); C.ok(await until(B, () => document.querySelector('#fr-notes [data-join]')), 'friends: no invite under B\'s bell'); await B.evaluate(() => document.querySelector('#fr-notes [data-join]').click());
      if (await until(B, () => LobbyUI.state.ov && LobbyUI.state.ov.t === 'chr', null, 6000)) await B.evaluate(() => { const e = document.querySelector('[data-a="joinroom"]'); e && e.click(); });
      C.ok(await until(A, () => ronnieMP.net.players.size === 1 && [...document.querySelectorAll('.nt')].some(e => /bravo_b/.test(e.textContent))), 'friends: B didn\'t walk into A\'s lobby'); C.ok(await until(B, () => LobbyUI.state.pg === 'home' && [...document.querySelectorAll('.nt')].some(e => /Alfa_Lad/.test(e.textContent))), 'friends: B doesn\'t see A');
      errs('friends A', A); errs('friends B', B); await A.context().close(); await B.context().close();
    } finally { await host.close(); }
  };
  const game = async () => {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await named(p); await p.goto('http://game.local/index.html'); await sleep(1500); await home(p);
    // the headset's home shows the old pages on its panel (title, settings and all), and the lobby's back when it comes off
    const hs = (on) => p.evaluate(async (on) => { document.body.classList.toggle('hero-vr', on); await new Promise(r => setTimeout(r, 120)); return { lob: LobbyUI.state.on, cls: document.documentElement.classList.contains('lob'), set: !!document.querySelector('#start #settings'), back: document.querySelector('.screen[data-s="how"] .backbtn').dataset.go, page: getComputedStyle(document.querySelector('.screen.on')).visibility }; }, on), v1 = await hs(true), v0 = await hs(false);
    C.ok(!v1.lob && !v1.cls && v1.set && v1.back === 'title' && v1.page === 'visible', `game: in the headset the old pages should show: ${JSON.stringify(v1)}`); C.ok(v0.lob && v0.cls && !v0.set && v0.back === 'players', `game: headset off, the lobby should be back: ${JSON.stringify(v0)}`);
    await act(p, 'tab', 'games'); await act(p, 'mode', 'eatoff'); await act(p, 'select'); await sleep(200);
    C.ok((await p.evaluate(() => MenuCore.pick().mode)) === 'bulkoff', 'game: SELECT GAMEMODE didn\'t pick it'); await p.evaluate(() => document.querySelector('.play').click()); C.ok(await until(p, () => window.RS && document.body.classList.contains('ready'), null, 90000), 'game: never started');
    await p.evaluate(() => RS.renderer && RS.renderer.setAnimationLoop(null)); const s = await p.evaluate(() => ({ on: LobbyUI.state.on, kids: document.querySelectorAll('#lob-pg *, #lob-ov *').length, vis: getComputedStyle(document.querySelector('#lob')).display })); C.ok(!s.on && !s.kids && s.vis === 'none', `game: the lobby's still there: ${JSON.stringify(s)}`);
    await p.evaluate(() => window.__menuBack('title')); C.ok(await until(p, () => LobbyUI.state.on && LobbyUI.state.pg === 'home'), 'game: leaving it should land in the lobby'); C.ok((await p.evaluate(() => MenuCore.pick().mode)) === 'bulkoff', 'game: what you were playing isn\'t still picked'); errs('game', p); await p.context().close();
  };
  try {
    const jobs = []; for (const k of PARTS) { if (k === 'title') for (const s of SIZES) jobs.push(() => title(s)); else if (k === 'pages') for (const s of SIZES) jobs.push(() => pages(s)); else jobs.push({ back, name, you, room, friends, game }[k]); }
    let i = 0; const run = async () => { while (i < jobs.length) { const j = jobs[i++]; try { await j(); } catch (e) { C.ok(false, 'CRASHED: ' + String(e.stack || e).slice(0, 400)); } } }; await Promise.all([run(), run()]);      // (two at a time)
  } finally { await b.close(); }
  return C.fails;
}
