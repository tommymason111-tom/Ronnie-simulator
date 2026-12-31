// A BUSY LOBBY, through the real room server (run locally). LOBBY20_ONLY=full,leave,back,mates,spoof,ingame,ver,slow picks parts.
//  full:  twenty in a room (four real games on upright phones, one a 12-letter name, and sixteen light players from
//         lib/bots.mjs): everyone's card on every phone, nothing off the side or covered (a long name pushed the third
//         column off the screen), a guest's READY button says it's ready, START waits for everyone, the 21st is turned
//         away and told the room's full (not to check their internet)
//  leave: the host leaves the lobby: the next player really is the host (CHOOSE THE GAME, options, kick: a guest left
//         holding hosting couldn't start anything), only the host's word on the game counts, and the game they start
//         runs on their phone (it loaded as a guest's, so nobody ran it: the clock never moved)
//  back:  the host comes back from a game (their page reloads into the lobby and the room hands hosting on meanwhile):
//         exactly one host afterwards, and it's them (both used to think they were the host)
//  mates: a locked room lets a mate back in whose line dropped or whose page reloaded (it turned them away), and nobody the
//         host's kicked, or who's new, however often they try
//  spoof: a message that carries its own "f" (who it's from: the room puts that at the front) is still from whoever sent
//         it: no nameless extra player (the Boss Fight's drops and Ian's food made one in everyone's game), and a guest
//         can't pass off a kick as the host's
//  ingame: the room's door once its game is going: locked still means locked, and someone who comes in late gets the
//         room's options (only the lobby did either: anyone could walk into a locked room's game, and a late arrival played
//         by the normal rules)
//  ver:   the host on an older version than a guest is told to update, and does as the next game starts (behind its
//         loading screen, back into the room), never by reloading the lobby (2.31.276): still the host
//  slow:  a line so slow the join gives up: it doesn't get in later anyway (everyone had a player who was never there,
//         never ready, holding up START)
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startBot } from './lib/bots.mjs';
import WebSocket from 'ws';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const ONLY = (process.env.LOBBY20_ONLY || process.env.LOBBY12_ONLY || 'full,leave,back,mates,spoof,ingame,ver,slow').split(',');
const BTN = fs.readFileSync(new URL('./lib/btncheck.js', import.meta.url), 'utf8'), TXT = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8');
const PHONE = { width: 390, height: 844, mobile: true };
const lob = (p) => ev(p, () => ({ role: ronnieMP.role, host: !!(ronnieMP.net && ronnieMP.net.host), go: document.querySelector('#room-go').style.display !== 'none', ready: document.querySelector('#room-ready').style.display !== 'none', opts: !document.querySelector('#room-opts-btn').hidden, kick: document.querySelectorAll('#room-players [data-kick]').length, hostTag: [...document.querySelectorAll('#room-players .rp')].filter(e => [...e.querySelectorAll('.tag')].some(t => t.textContent === 'HOST')).map(e => e.querySelector('b').textContent) }));

export default async function () {
  const C = checker('lobby20'), host = await startRoomHost(), b = await launch();
  const pages = [], bots = [];
  const fresh = async (opts = PHONE) => { const p = await newPage(b, opts); pages.push(p); await openMenu(p, host.url); return p; };
  const done = async () => { for (const x of bots.splice(0)) x.stop(); for (const p of pages.splice(0)) { for (const e of [...new Set(p.errors)].slice(0, 3)) C.ok(false, `${p.pname || 'a page'}: ${e}`); const cr = p.crashes.filter(c => c.k !== 'start' && c.k !== 'hang'); C.ok(!cr.length, `${p.pname}: crash reports ${JSON.stringify(cr).slice(0, 300)}`); await p.context().close().catch(() => {}); } };
  try {
    if (ONLY.includes('full')) {
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis');
      const NAMES = [['WWWWWWWWWWWW', 'chloe'], ['MAXIMILLIANA', 'harry'], ['BEN', 'ethan']], G = [];
      for (const [n, c] of NAMES) { const p = await fresh(); p.pname = n; await joinRoom(p, code, n, c); G.push(p); }
      for (let i = 0; i < 16; i++) bots.push(startBot(host.url, code, { name: 'BOT ' + (i + 1) }));
      await sleep(3000);
      for (const p of [H, ...G]) { const n = await ev(p, () => document.querySelectorAll('#room-players .rp:not(.empty)').length); C.ok(n === 20, `${p.pname} sees ${n} cards, not 20`); }
      await readyUp(G[0]); await sleep(1200);
      const rb = await ev(G[0], () => ({ txt: document.querySelector('#room-ready').textContent, on: document.querySelector('#room-ready').classList.contains('on') }));
      C.ok(rb.on && /READY!/.test(rb.txt), `the READY button doesn't say you're ready after tapping it: ${JSON.stringify(rb)}`);
      await readyUp(G[0], false); await sleep(600);
      C.ok(/I'M READY/.test(await ev(G[0], () => document.querySelector('#room-ready').textContent)), 'the READY button didn\'t go back to I\'M READY');
      for (const p of G) await readyUp(p); await sleep(1500);
      // the list on a phone: every card and button on screen, no text cut off or on other text
      for (const p of [H, G[0]]) {
        await ev(p, (s) => { if (!window.__btnCheck) (0, eval)(s); }, BTN); await ev(p, (s) => { if (!window.__textCheck) (0, eval)(s); }, TXT);
        const tb = await ev(p, () => window.__textCheck(document.querySelector('.screen.on[data-s="room"]'))), bb = await ev(p, () => window.__btnCheck('.screen.on[data-s="room"]'));
        const cards = await ev(p, () => [...document.querySelectorAll('#room-players .rp')].filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(e => e.textContent.slice(0, 20)));
        C.ok(!cards.length, `${p.pname}: cards off the side of the phone: ${cards.join(' | ')}`);
        C.ok(!tb.length, `${p.pname}: lobby text cut off or covered: ${JSON.stringify(tb.slice(0, 4))}`);
        C.ok(!bb.length, `${p.pname}: lobby buttons off screen or covered: ${JSON.stringify(bb.slice(0, 4))}`);
      }
      // START waits for the sixteen who haven't readied
      await pickGame(H, 'pub', 'everyone', false);
      const gate = await ev(H, () => { document.getElementById('go').click(); return { txt: document.getElementById('go').textContent, loading: document.getElementById('loadscreen').classList.contains('on') }; });
      C.ok(/WAITING FOR 16/.test(gate.txt) && !gate.loading, `START should wait for the 16 not ready: ${JSON.stringify(gate)}`);
      // the 21st: a real phone, turned away, told it's full
      const X = await fresh(); X.pname = '21ST';
      await (async () => { await ev(X, () => document.querySelector('.playbtn').click()); await sleep(300); await ev(X, () => document.querySelector('#pick-multi').click()); await sleep(300);
        await ev(X, () => { localStorage.setItem('rs_uname', 'LATE'); document.querySelector('#char-next').click(); }); await sleep(300);
        await ev(X, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); })();
      await X.waitForFunction(() => !/Connecting/.test(document.querySelector('#mp-status2').textContent), null, { timeout: 15000, polling: 300 }).catch(() => {});
      const x = await ev(X, () => ({ msg: document.querySelector('#mp-status2').textContent, inRoom: !!document.querySelector('.screen.on[data-s="room"]') }));
      C.ok(!x.inRoom && /full/i.test(x.msg), `the 21st player wasn't told the room is full: ${JSON.stringify(x)}`);
      const n20 = await ev(H, () => ronnieMP.net.players.size + 1); C.ok(n20 === 20, `the room has ${n20} after the 21st tried`);
      await done();
    }
    if (ONLY.includes('leave')) {
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis');
      const P1 = await fresh(); P1.pname = 'P1'; await joinRoom(P1, code, 'PONE', 'chloe');
      const P2 = await fresh(); P2.pname = 'P2'; await joinRoom(P2, code, 'PTWO', 'harry');
      await sleep(1500); await ev(H, () => document.querySelector('#room-leave').click()); await sleep(2500);
      const a = await lob(P1), c = await lob(P2);
      C.ok(a.host && a.go && !a.ready && a.opts && a.kick === 1, `the player handed hosting can't run the lobby: ${JSON.stringify(a)}`);
      C.ok(!c.host && !c.go && c.ready && JSON.stringify(c.hostTag) === '["PONE"]', `the other guest's lobby is wrong: ${JSON.stringify(c)}`);
      // a guest's word on the game is ignored
      await ev(P2, () => ronnieMP.net.send({ t: 'setup', place: 'shop', mode: 'sweep' })); await sleep(1500);
      C.ok(await ev(P1, () => !!document.querySelector('.screen.on[data-s="room"]')), 'a guest\'s "setup" took the new host out of the lobby');
      await readyUp(P2); await sleep(1000);
      await pickGame(P1, 'pub', 'bulkoff');
      for (const p of [P1, P2]) await tapIn(p);
      for (const p of [P1, P2]) await freeRun(p);
      const t0 = await ev(P2, () => RS.director.timeLeft); await sleep(5000);
      const s1 = await ev(P1, () => ({ remote: !!RS.director.remote, host: RS.net.host, mode: RS.director.mode, left: RS.director.timeLeft })), s2 = await ev(P2, () => ({ remote: !!RS.director.remote, host: RS.net.host, mode: RS.director.mode, left: RS.director.timeLeft }));
      C.ok(!s1.remote && s1.host && s1.mode === 'bulkoff', `the new host's game loaded as a guest's: ${JSON.stringify(s1)}`);
      C.ok(s2.remote && s2.mode === 'bulkoff' && s2.left < t0 - 1, `the guest's game isn't being run (the clock should go down from ${t0}): ${JSON.stringify(s2)}`);
      await done();
    }
    if (ONLY.includes('back')) {
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis');
      const P1 = await fresh(); P1.pname = 'P1'; await joinRoom(P1, code, 'PONE', 'chloe');
      const P2 = await fresh(); P2.pname = 'P2'; await joinRoom(P2, code, 'PTWO', 'harry');
      await sleep(1500);
      // as at the end of a game: the host's page goes back to the lobby (RETURN TO LOBBY reloads it)
      await ev(H, ([c, r]) => { sessionStorage.setItem('rs_was_host', '1'); location.href = location.pathname + '?lobby=' + c + '&relay=' + encodeURIComponent(r); }, [code, host.url]);
      await H.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 60000, polling: 300 });
      await sleep(5000);
      const all = [['HOSTY', await lob(H)], ['PONE', await lob(P1)], ['PTWO', await lob(P2)]];
      const bosses = all.filter(([, s]) => s.go || s.opts || s.role === 'host').map(([n]) => n), hosts = all.filter(([, s]) => s.host).map(([n]) => n);
      C.ok(bosses.length === 1 && hosts.length === 1 && bosses[0] === hosts[0], `after the host came back there should be exactly one host: lobby buttons on ${bosses}, the room says ${hosts} ${JSON.stringify(all)}`);
      C.ok(hosts[0] === 'HOSTY', `the host coming back from a game isn't the host any more: ${hosts}`);
      await done();
    }
    if (ONLY.includes('mates')) {
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis');
      const G = await fresh(); G.pname = 'GUEST'; await joinRoom(G, code, 'GUESTY', 'chloe'); const gid = await ev(G, () => ronnieMP.net.id);
      await ev(H, () => document.querySelector('#room-opts [data-lock]').click()); C.ok(await ev(H, () => !!ronnieMP.locked), 'mates: the room isn\'t locked');
      // in: both of them see each other, and still do a few seconds later (being turned away comes after getting in)
      const hush = () => ev(G, () => { document.querySelector('#mp-status2').textContent = ''; });
      const settled = async () => { await sleep(1500); await G.waitForFunction(() => window.ronnieMP && (ronnieMP.net && ronnieMP.net.connected && ronnieMP.net.status === 'on' || /locked/i.test(document.querySelector('#mp-status2').textContent)), null, { timeout: 40000, polling: 200 }).catch(() => {}); await sleep(4000); };
      const back = async (how) => { await settled();
        const g = await ev(G, () => ({ on: !!(ronnieMP.net && ronnieMP.net.status === 'on'), locked: !!ronnieMP.locked, msg: document.querySelector('#mp-status2').textContent })), h = await ev(H, (id) => ({ sees: ronnieMP.net.players.has(id), locked: !!ronnieMP.locked }), gid); C.ok(g.on && g.locked && h.sees && h.locked, `mates: ${how}, a mate isn't let back into the locked room: ${JSON.stringify({ g, h })}`); return g.on; };
      const again = async () => { await hush(); await ev(G, (c) => MenuCore.join(c), code); await settled(); };
      // (turned away: let in again with the lock off, so the next part starts with them in)
      const inAgain = async () => { await ev(H, () => document.querySelector('#room-opts [data-lock]').click()); await again(); await ev(H, () => document.querySelector('#room-opts [data-lock]').click()); };
      await hush(); await ev(G, () => ronnieMP.net.ws.close()); if (!await back('their line dropped')) await inAgain();
      await hush(); await ev(G, () => ronnieMP.net.lost(true)); if (!await back('their line dropped and the room never heard')) await inAgain();
      await G.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await G.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000, polling: 300 }); await sleep(2500);
      if (!await ev(G, () => !!ronnieMP.net)) await ev(G, () => { const r = document.querySelector('#rejoin-btn'); if (!r.hidden) r.click(); }); await back('their page reloaded');
      // somebody new, twice: the second time the room server says they've been before
      const sneak = () => new Promise((r) => { const ws = new WebSocket(`${host.url}/room/${code}?name=SNEAKY&pid=sneaky1234`), t = setTimeout(() => { ws.close(); r('let in'); }, 8000); ws.on('error', () => {}); ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'kick') { clearTimeout(t); ws.close(); r(m.why); } }); });
      for (const n of [1, 2]) { const w = await sneak(); C.ok(w === 'locked', `mates: somebody new, try ${n}: ${w}`); await sleep(500); }
      // the host's KICK: out, and out again when they come back with the code
      if (!await ev(G, () => !!(ronnieMP.net && ronnieMP.net.status === 'on'))) await inAgain();
      await ev(H, (id) => MenuCore.kick(id), gid); await G.waitForFunction(() => !ronnieMP.net, null, { timeout: 20000, polling: 200 }).catch(() => {}); C.ok(await ev(G, () => !ronnieMP.net), 'mates: the kick didn\'t reach them'); await sleep(1000);
      for (const n of [1, 2]) { await again(); const g = await ev(G, () => ({ out: !ronnieMP.net, msg: document.querySelector('#mp-status2').textContent })), t0 = Date.now(), gone = await H.waitForFunction((id) => !ronnieMP.net.players.has(id), gid, { timeout: 30000, polling: 100 }).then(() => true, () => false), h = !gone; console.log(`  kicked, and back, try ${n}: off the host's list ${gone ? 'after ' + (4 + (Date.now() - t0) / 1000).toFixed(1) + 's' : 'never'}`); C.ok(g.out && /locked/i.test(g.msg) && !h, `mates: kicked, and back in the locked room on try ${n}: ${JSON.stringify({ g, h })}`); }
      await done();
    }
    if (ONLY.includes('spoof')) {
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis');
      const G = await fresh(); G.pname = 'GUEST'; await joinRoom(G, code, 'GUESTY', 'chloe');
      const ws = new WebSocket(`${host.url}/room/${code}?name=SNEAKY&pid=sneaky1234`); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); await sleep(1500);
      const hid = await ev(H, () => ronnieMP.net.id), gid = await ev(G, () => ronnieMP.net.id);
      for (const m of [{ t: 'bbqS', ph: 'cook', f: 'burger' }, { t: 'bossA', k: 'drop', x: 1, z: 1, f: 1.35 }, { t: 'chat', s: 'hiya', f: 'nobody99' }, { t: 'kick', to: gid, why: 'kick', f: hid }]) ws.send(JSON.stringify(m));
      await sleep(2000);
      const hp = await ev(H, () => [...ronnieMP.net.players.values()].map(p => String(p.id) + ':' + p.name)), g = await ev(G, () => ({ in: !!(ronnieMP.net && ronnieMP.net.status === 'on'), players: ronnieMP.net ? [...ronnieMP.net.players.values()].map(p => String(p.id) + ':' + p.name) : [] }));
      C.ok(hp.length === 2 && g.players.length === 2, `a message with its own "f" made a player who isn't there: host sees ${JSON.stringify(hp)}, guest ${JSON.stringify(g.players)}`);
      C.ok(g.in, 'a guest kicked someone by putting the host\'s id on the message');
      ws.close(); await done();
    }
    if (ONLY.includes('ingame')) {
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis');
      await ev(H, () => { document.querySelector('#room-opts [data-ok="attacks"][data-ov="off"]').click(); document.querySelector('#room-opts [data-ok="len"][data-ov="long"]').click(); document.querySelector('#room-opts [data-lock]').click(); }); await sleep(500);
      await pickGame(H, 'pub', 'roam'); await tapIn(H); await freeRun(H); await sleep(2000);
      const tryJoin = async (p, name) => { await ev(p, () => document.querySelector('.playbtn').click()); await sleep(300); await ev(p, () => document.querySelector('#pick-multi').click()); await sleep(300);
        await ev(p, (n) => { localStorage.setItem('rs_uname', n); document.querySelector('#char-next').click(); }, name); await sleep(300);
        await ev(p, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); await sleep(5000); };
      const X = await fresh(); X.pname = 'LOCKEDOUT'; await tryJoin(X, 'NOSY');
      const x = await ev(X, () => ({ out: !ronnieMP.net, msg: document.querySelector('#mp-status2').textContent, loading: document.body.classList.contains('ready') || document.getElementById('loadscreen').classList.contains('on') }));
      C.ok(x.out && /locked/i.test(x.msg) && !x.loading, `someone got into a locked room's game: ${JSON.stringify(x)}`);
      // (trying twice doesn't open it: the room server calls anyone who's had the code before 'back')
      for (const n of [1, 2]) { const w = await new Promise((r) => { const ws = new WebSocket(`${host.url}/room/${code}?name=SNEAKY&pid=sneaky1234`), t = setTimeout(() => { ws.close(); r('let in'); }, 8000); ws.on('error', () => {}); ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'kick') { clearTimeout(t); ws.close(); r(m.why); } }); }); C.ok(w === 'locked', `a locked room's game, somebody new, try ${n}: ${w}`); await sleep(500); }
      await ev(H, () => { ronnieMP.locked = false; });      // (there's no lock button in the game: as if it had been left open)
      const Y = await fresh(); Y.pname = 'LATE'; await tryJoin(Y, 'LATECOMER');
      const y = await ev(Y, () => ({ ...window.__roomOpts }));
      C.ok(y.attacks === 'off' && y.len === 'long', `a late arrival didn't get the room's options: ${JSON.stringify(y)}`);
      await done();
    }
    if (ONLY.includes('ver')) {
      // (a mate on a newer version: the host's told, and the update's put on behind the next loading screen, as the game
      // starts (menu.js updateNow: back into this room as its host), never by reloading the lobby (2.31.276, no reloads))
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis'); await ev(H, () => { window.__samePage = 1; });
      const P1 = await newPage(b, PHONE); P1.pname = 'NEWER'; pages.push(P1);
      await P1.addInitScript(() => { let v = ''; Object.defineProperty(window, 'GAME_BUILD', { get: () => '99.0.0', set: (x) => { v = x; }, configurable: true }); });      // (a newer version)
      await openMenu(P1, host.url); await joinRoom(P1, code, 'PONE', 'chloe');
      await H.waitForFunction(() => window.__updateReady, null, { timeout: 15000, polling: 200 }).catch(() => {});
      const upd = await ev(H, () => window.__updateReady || '').catch(() => '');
      await sleep(4000);
      const same = await ev(H, () => !!window.__samePage).catch(() => false), h = await lob(H), p1 = await lob(P1);
      C.ok(upd === '99.0.0', `the host on the older version wasn't told to update (${upd})`);
      C.ok(same, 'the host\'s lobby reloaded for a mate\'s newer version: it waits for the next loading screen');
      C.ok(h.host && h.go && !p1.host && !p1.go, `the host isn't the host any more: ${JSON.stringify(h)} / ${JSON.stringify(p1)}`);
      await done();
    }
    if (ONLY.includes('slow')) {
      const H = await fresh(); H.pname = 'HOST'; const code = await hostRoom(H, 'HOSTY', 'lewis');
      const S = await newPage(b, PHONE); S.pname = 'SLOW'; pages.push(S); await openMenu(S, host.url + '/net/90000/0');      // (a minute and a half each way: past the eight seconds the join waits, counted only while the page can hear: 30 s of a very busy machine's. It was nine seconds, and a busy page really did get in, on the live game too)
      await ev(S, () => document.querySelector('.playbtn').click()); await sleep(300); await ev(S, () => document.querySelector('#pick-multi').click()); await sleep(300);
      await ev(S, () => { localStorage.setItem('rs_uname', 'SLOWCOACH'); document.querySelector('#char-next').click(); }); await sleep(300);
      await ev(S, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); const t0 = Date.now();
      await S.waitForFunction(() => /\w/.test(document.querySelector('#mp-status2').textContent.replace(/(Joining|Connecting).*/, '')) && !document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 85000, polling: 500 }).catch(() => {}); const gave = await ev(S, () => document.querySelector('#mp-status2').textContent); await sleep(Math.max(0, t0 + 95000 - Date.now()));      // (its line would be answered by now)
      const s = await ev(S, () => ({ msg: document.querySelector('#mp-status2').textContent, inRoom: !!document.querySelector('.screen.on[data-s="room"]') }));
      const n = await ev(H, () => [...ronnieMP.net.players.values()].map(p => p.name));
      console.log('  gave up:', gave); C.ok(!!gave && !/Joining|Connecting/.test(gave), `the slow join never gave up: ${gave}`); C.ok(!s.inRoom && !n.length, `a join that gave up got into the room anyway: the slow page says ${JSON.stringify(s)}, the host has ${JSON.stringify(n)}`);
      await done();
    }
  } finally { for (const x of bots) x.stop(); await b.close(); await host.close(); }
  return C.fails;
}
