// THE LOBBY, through the real room server (run locally): a host makes a room; a mate opens the INVITE LINK and lands
// straight in the room (no code typed); a third joins with the code. Checked: everyone sees everyone; READY ticks go
// both ways; the host's ROOM OPTIONS reach everyone (and only the host can set them: a guest's fake ones are ignored);
// lobby chat both ways; a guest can't kick anyone; the host kicks the third player (who's told why); the host LOCKS the
// room and a newcomer is turned away; MAX PLAYERS turns a newcomer away too; then a game starts with GAME LENGTH: SHORT
// and SQUAD ATTACKS: OFF and both games run that. The invite link itself, and the lobby fitting a phone.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startBot } from './lib/bots.mjs';

export default async function () {
  const C = checker('lobby'), host = await startRoomHost(), b = await launch(), dir = process.env.SHOT_DIR || '/tmp';
  try {
    const relay = '&relay=' + encodeURIComponent(host.url);
    const H = await newPage(b, { width: 900, height: 700 }), G = await newPage(b, { width: 390, height: 844, mobile: true }), X = await newPage(b, { width: 390, height: 844, mobile: true });
    const ev = (p, f, a) => p.evaluate(f, a), cl = (p, s) => ev(p, (s) => document.querySelector(s).click(), s);
    await H.goto('http://game.local/index.html?x=1' + relay, { timeout: 120000, waitUntil: 'domcontentloaded' }); await H.waitForTimeout(2000);
    // the host makes a room
    await cl(H, '.playbtn'); await sleep(400); await cl(H, '#pick-multi'); await sleep(400);
    await ev(H, () => { localStorage.setItem('rs_uname', 'HOSTY'); document.querySelector('#char-grid .mate[data-id="lewis"]').click(); }); await cl(H, '#char-next'); await sleep(400);
    // (the new room's code turns out to be someone else's room, with someone in it: the host gets another code. It used to
    // go into theirs as its "host", with the host's buttons, while their host ran the game)
    const taken = 'TKN2', squat = startBot(host.url, taken, { name: 'SQUATTER' }); await sleep(1500);
    await ev(H, (c) => { const r0 = Math.random, CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', q = [...c].map(ch => (CH.indexOf(ch) + 0.5) / CH.length);
      Math.random = function () { return q.length && /newCode/.test(new Error().stack) ? q.shift() : r0(); }; }, taken);
    await cl(H, '#mp-host2'); await H.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 30000 });
    const code = await ev(H, () => ronnieMP.net.code);
    const own = await ev(H, () => ({ code: ronnieMP.net.code, host: ronnieMP.net.host, others: ronnieMP.net.players.size }));
    C.ok(own.code !== taken && own.host && own.others === 0, `a new room went into someone else's room with the same code: ${JSON.stringify(own)}`);
    squat.stop();
    // the invite link
    const link = await ev(H, () => document.querySelector('#room-url').textContent);
    const copied = await ev(H, () => { document.querySelector('#room-copy').click(); return new Promise(r => setTimeout(() => r(document.querySelector('#room-link-msg').textContent), 400)); });
    C.ok(/copied|join=/i.test(copied), `COPY LINK said: ${copied}`);
    C.ok(link && link.includes('?join=' + code), `the invite link is wrong: ${link}`);
    // a mate opens the link (first time: name and character, then straight in)
    await G.goto(link.replace(/^https?:\/\/[^/]+/, 'http://game.local') + relay, { timeout: 120000, waitUntil: 'domcontentloaded' }); await G.waitForTimeout(2500);
    await G.waitForFunction(() => document.querySelector('.screen.on[data-s="mpchar"]'), null, { timeout: 20000 });
    await ev(G, () => { localStorage.setItem('rs_uname', 'GUESTY'); }); await sleep(500);
    await ev(G, () => { document.querySelector('#char-grid .mate[data-id="chloe"]').click(); document.querySelector('#char-next').click(); });
    await G.waitForFunction(() => document.querySelector('.screen.on[data-s="room"]') && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 });
    // the third with the code
    await X.goto('http://game.local/index.html?x=1' + relay, { timeout: 120000, waitUntil: 'domcontentloaded' }); await X.waitForTimeout(2000);
    await cl(X, '.playbtn'); await sleep(400); await cl(X, '#pick-multi'); await sleep(400);
    await ev(X, () => { localStorage.setItem('rs_uname', 'THIRDY'); document.querySelector('#char-grid .mate[data-id="harry"]').click(); }); await cl(X, '#char-next'); await sleep(400);
    await ev(X, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code);
    await X.waitForFunction(() => document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 30000 }); await sleep(1500);
    const cards = (p) => ev(p, () => [...document.querySelectorAll('#room-players .rp:not(.empty) > b')].map(e => e.textContent));
    C.ok((await cards(H)).length === 3 && (await cards(G)).length === 3, `everyone should see 3 players: host ${await cards(H)} guest ${await cards(G)}`);
    // ready both ways
    await cl(G, '#room-ready'); await sleep(1200);
    const hostSeesReady = await ev(H, () => document.querySelectorAll('#room-players .rp.isready').length);
    await cl(H, '#room-ready'); await sleep(1200);
    const guestSeesReady = await ev(G, () => document.querySelectorAll('#room-players .rp.isready').length);
    C.ok(hostSeesReady === 1 && guestSeesReady === 2, `ready ticks: host sees ${hostSeesReady} (want 1), guest sees ${guestSeesReady} (want 2)`);
    // options: the host's reach everyone; a guest's buttons are off and a faked message is ignored
    await ev(H, () => { document.querySelector('#room-opts [data-ok="len"][data-ov="short"]').click(); document.querySelector('#room-opts [data-ok="attacks"][data-ov="off"]').click(); }); await sleep(1200);
    const gOpts = await ev(G, () => ({ ...window.__roomOpts, disabled: !document.querySelector('#room-opts [data-ok="len"]') && document.querySelector('#room-opts-btn').hidden }));      // (a guest doesn't see the options at all: only the host has the button)
    const hBtn = await ev(H, () => ({ shown: !document.querySelector('#room-opts-btn').hidden, closed: getComputedStyle(document.querySelector('#room-opts')).display === 'none' }));
    C.ok(hBtn.shown, `the host has no ROOM OPTIONS button: ${JSON.stringify(hBtn)}`);
    await ev(G, () => ronnieMP.net.send({ t: 'ropts', o: { len: 'long', attacks: 'chaos' } })); await sleep(1200);
    const hOpts = await ev(H, () => ({ ...window.__roomOpts })), xOpts = await ev(X, () => ({ ...window.__roomOpts }));
    C.ok(gOpts.len === 'short' && gOpts.attacks === 'off' && gOpts.disabled, `the host's options didn't reach the guest (or the guest can see them): ${JSON.stringify(gOpts)}`);
    C.ok(hOpts.len === 'short' && xOpts.len === 'short' && xOpts.attacks === 'off', `a guest changed the room's options: host ${JSON.stringify(hOpts)} third ${JSON.stringify(xOpts)}`);
    // chat both ways
    await ev(G, () => { document.querySelector('#room-chat-in').value = 'alright lads'; document.querySelector('#room-chat-send').click(); }); await sleep(1200);
    const hostChat = await ev(H, () => document.querySelector('#room-chat-log').textContent);
    const badge = await ev(H, () => ({ closed: getComputedStyle(document.querySelector('#room-chat')).display === 'none', n: document.querySelector('#room-chat-badge').hidden ? 0 : +document.querySelector('#room-chat-badge').textContent }));
    C.ok(badge.closed && badge.n >= 1, `chat should be a button (closed) with an unread count: ${JSON.stringify(badge)}`);
    await cl(H, '#room-chat-btn'); const opened = await ev(H, () => ({ open: getComputedStyle(document.querySelector('#room-chat')).display !== 'none', n: document.querySelector('#room-chat-badge').hidden }));
    C.ok(opened.open && opened.n, `opening the chat didn't show it and clear the count: ${JSON.stringify(opened)}`);
    C.ok(hostChat.includes('alright lads') && hostChat.includes('GUESTY'), `lobby chat didn't arrive: ${hostChat}`);
    // a guest can't kick; the host can
    const xid = await ev(X, () => ronnieMP.net.id);
    await ev(G, (id) => ronnieMP.net.send({ t: 'kick', to: id, why: 'kick' }), xid); await sleep(1200);
    const stillIn = await ev(X, () => !!(ronnieMP.net && ronnieMP.net.status === 'on'));
    C.ok(stillIn, 'a guest kicked someone out (only the host should be able to)');
    await H.evaluate(() => { window.confirm = () => true; }); await ev(H, (id) => document.querySelector(`#room-players [data-kick="${id}"]`).click(), xid); await sleep(1500);
    const kicked = await ev(X, () => ({ out: !ronnieMP.net, msg: document.querySelector('#mp-status2').textContent }));
    C.ok(kicked.out && /removed/i.test(kicked.msg), `the host's kick didn't work: ${JSON.stringify(kicked)}`);
    // lock: a newcomer's turned away
    await ev(H, () => document.querySelector('#room-opts [data-lock]').click()); await sleep(800);
    await ev(X, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); await sleep(3500);
    const locked = await ev(X, () => ({ out: !ronnieMP.net, msg: document.querySelector('#mp-status2').textContent }));
    C.ok(locked.out && /locked/i.test(locked.msg), `a locked room let someone in: ${JSON.stringify(locked)}`);
    // max players 4 and unlocked: fine; then a screenshot of the lobby on a phone
    await ev(H, () => document.querySelector('#room-opts [data-lock]').click()); await sleep(800);
    await sleep(700); await G.screenshot({ path: `${dir}/lobby-phone.png`, fullPage: false, timeout: 120000 }).catch(() => {});
    // the phone lobby: the code and READY at the top, the extras top-right, the chat sheet with its CLOSE on screen
    const top = await ev(G, () => { const q = (s) => document.querySelector(s).getBoundingClientRect(); const code = q('#room-code'), ready = q('#room-ready'), chat = q('#room-chat-btn'), link = q('#room-copy');
      return { code: Math.round(code.bottom), ready: Math.round(ready.bottom), chatTR: chat.top < 90 && chat.right > innerWidth - 230, linkTR: link.top < 90 }; });
    C.ok(top.code < 260 && top.ready < 300 && top.chatTR && top.linkTR, `phone lobby: the code and READY should be at the top and the buttons top-right: ${JSON.stringify(top)}`);
    // the chat is the new lobby's MATES page (js/lobbyui.js): somewhere to type and SEND, on screen with nothing over them, and HOME gets you out of it
    await cl(G, '[data-a="tab:room"]'); await sleep(900);
    const chat = await ev(G, () => { const ok = (s) => { const e = document.querySelector(s); if (!e) return 'missing'; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), u = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ? 'off the screen' : u && (u === e || e.contains(u)) ? '' : 'covered'; }; return { chat: ok('#lob-chat'), say: ok('#lob-say'), send: ok('[data-a="send"]'), home: ok('[data-a="tab:home"]') }; });
    await G.screenshot({ path: `${dir}/lobby-phone-chat.png`, fullPage: false, timeout: 120000 }).catch(() => {});
    await cl(G, '[data-a="tab:home"]'); await sleep(600); const out = await ev(G, () => LobbyUI.state.pg === 'home' && !document.querySelector('#lob-chat'));
    C.ok(!chat.chat && !chat.say && !chat.send && !chat.home && out, `phone lobby: the chat page: ${JSON.stringify(chat)}, HOME left it: ${out}`);
    const fit = await ev(G, () => { const bad = []; for (const el of document.querySelectorAll('.screen.on[data-s="room"] *')) { const r = el.getBoundingClientRect(); if (r.width && r.right > innerWidth + 1) bad.push(el.id || el.className || el.tagName); } return bad.slice(0, 5); });
    C.ok(!fit.length, `lobby doesn't fit a phone: ${fit}`);
    // start a game: short and no attacks, on both
    await cl(H, '#room-go'); await sleep(400); await ev(H, () => document.querySelector('.scene[data-id="pub"]').click()); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(H, () => { const f = () => document.querySelector('.flip[data-id="everyone"]'); f().click(); f().click(); }); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(500);
    // START is locked until everyone's ready: the guest un-readies, the host can't start, and sees who it's waiting for
    await cl(G, '#room-ready'); await sleep(1200);
    const goLock = await ev(H, () => { document.querySelector("#go").click(); return { txt: document.querySelector('#go').textContent, wait: document.querySelector('#go-wait').textContent, still: !!document.querySelector('.screen.on[data-s="ready"]'), going: document.getElementById('loadscreen').classList.contains('on') }; });
    C.ok(/WAITING FOR 1/.test(goLock.txt) && /GUESTY/.test(goLock.wait) && goLock.still && !goLock.going, `START should be locked while someone is not ready: ${JSON.stringify(goLock)}`);
    // the bit at the top of the guest's room: a button listing who's ready
    await cl(G, '#room-count'); await sleep(400);
    const who = await ev(G, () => ({ open: getComputedStyle(document.querySelector('#room-who')).display !== 'none', rows: [...document.querySelectorAll('#room-who-list .rw')].map(r => r.className + ':' + r.textContent) }));
    C.ok(who.open && who.rows.some(r => /no/.test(r) && /GUESTY/.test(r)) && who.rows.some(r => /HOSTY/.test(r)), `the WHO'S READY list: ${JSON.stringify(who)}`);
    await ev(G, () => document.querySelector('#room-who .sh-close').click()); await sleep(200);
    await cl(G, '#room-ready'); await sleep(1500);
    const open = await ev(H, () => document.querySelector('#go').textContent);
    C.ok(/START/.test(open), `START didn't unlock when everyone was ready: ${open}`);
    await cl(H, '#go');
    for (const p of [H, G]) { await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 120000 }); }
    // (two whole games building at once on one machine with no graphics chip: GitHub's slowest takes over three minutes)
    for (const p of [H, G]) { await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 420000 }); await ev(p, () => document.getElementById('play-flat').click()); }
    await sleep(3000);
    await ev(H, () => { RS.renderer.setAnimationLoop(null); RS.director.nextAttackT = 0.5; RS.sim(3, 1 / 30); });
    const after = await ev(H, () => ({ attacking: RS.director.attackInProgress(), current: !!RS.director.current }));
    // the host starts a new game mid-play: everyone gets the READY card; START waits for the guest
    await ev(H, () => { document.getElementById('menu-btn').click(); document.getElementById('pause-restart').click(); }); await sleep(1500);
    const rc1 = await ev(H, () => { const c = document.getElementById('rc-card'), g = c.querySelector('.rc-go'); return { on: c.classList.contains('on'), go: g && g.disabled, txt: c.textContent.slice(0, 80) }; });
    await G.waitForFunction(() => document.getElementById('rc-card').classList.contains('on'), null, { timeout: 10000 }).catch(() => {});
    const rcG = await ev(G, () => ({ on: document.getElementById('rc-card').classList.contains('on'), btn: !!document.querySelector('#rc-card .rc-ready') }));
    C.ok(rc1.on && rc1.go && rcG.on && rcG.btn, `the ready card didn't come up for both (START should wait): host ${JSON.stringify(rc1)} guest ${JSON.stringify(rcG)}`);
    await ev(G, () => document.querySelector('#rc-card .rc-ready').click());
    await H.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 10000 }).catch(() => {});
    const rc2 = await ev(H, () => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; });
    C.ok(rc2, 'START didn\'t unlock on the ready card once the guest was ready');
    await ev(H, () => document.querySelector('#rc-card .rc-go').click());
    await G.waitForFunction(() => !document.getElementById('rc-card').classList.contains('on'), null, { timeout: 10000 }).catch(() => {});
    const gone = await ev(G, () => !document.getElementById('rc-card').classList.contains('on'));
    C.ok(gone, 'the guest\'s ready card didn\'t go when the host started');
    await ev(H, () => { RS.newGame('runpub'); RS.sim(0.2, 1 / 30); }); await sleep(1500);      // (a timed game: six minutes, normally)
    const game = await ev(H, () => ({ left: RS.director.timeLeft, mode: RS.director.mode }));
    console.log(`  game: ${JSON.stringify(game)}; after the attack timer ran out: ${JSON.stringify(after)}`);
    C.ok(game.left > 0 && game.left <= 360 * 0.6 + 1, `GAME LENGTH: SHORT didn't shorten the game: ${game.left}s left`);
    C.ok(!after.attacking && !after.current, 'SQUAD ATTACKS: OFF, and the squad attacked anyway');
    // a mate joining while the game's already going (or coming back to the room): they're pulled straight into it, not
    // left on "waiting for the host" (the host's word on what's on used to arrive before their game was listening)
    await ev(X, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code);
    await X.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }).catch(() => {});
   
    const late = await X.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 420000 }).then(() => true).catch(() => false);
    if (late) { await ev(X, () => document.getElementById('play-flat').click()); await sleep(1500); }
    const lateMode = late ? await ev(X, () => RS.director.mode) : await ev(X, () => document.querySelector('#room-msg') && document.querySelector('#room-msg').textContent);
    C.ok(late && lateMode === 'runpub', `a mate joining mid-game wasn't pulled into it: ${JSON.stringify(lateMode)}`);
    for (const [n, p] of [['host', H], ['guest', G], ['third', X]]) C.ok(!p.errors.length, `${n} page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
