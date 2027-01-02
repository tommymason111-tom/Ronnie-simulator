// NOTHING ON THE HUD OVERLAPS ANYTHING ELSE (the owner's rules: 2026-12-03, no card, panel, banner, timer, pill or
// button may sit on another; 2026-12-06, no UI covers a button and no button covers UI: where they'd meet, the layout
// makes room, shrinking, wrapping or stacking down the edges; and nothing comes into the middle of an upright phone,
// x 30-70% and y 30-70%, but an attack card or a notification). Every mode on your own and in a room (?devmp=2: PAUSE,
// CHAT and VOICE in the corner and the room chip showing, the way Ian's Barbecue's grill clock had the voice button on
// its KO stars on an iPhone), on screens in the owner's order: an upright iPhone with a notch (390x844, 47px safe area
// at the top: "390x844n"), 375x667, 430x932, the Quest (IWER: the wrist box, the cards), a computer (1280x720), a phone
// on its side (844x390). In each: the opening, a quiet moment, an attack card with its countdown, a banner, Ronnie's
// caption (it once sat on Search & Destroy's health bar on a computer); in a room the
// lobby and the READY card; the pause menu with its WEATHER and GAME MODE pages (BACK on screen); the dev panel; and the
// receipt at the end. lib/hudoverlap.js lists the boxes. Speech bubbles are left out (the owner, 2026-12-06: they're in
// the world, behind the HUD, and may overlap each other): instead, every HUD box is checked to be drawn over the game.
// 2.31.369, every state (js/uistate.js): CHAT open, notifications (RSUI.notify) in play and under the pause menu,
// spectating, and the menus (the title, each page of SETTINGS, the leaderboards, FRIENDS) at every size and on a computer;
// a look waits for the HUD to stop moving and only counts what's still wrong a moment later, and checks RSUI's state.
// SOLO=0 (PHONE=0: its phone part) ROOM=0 PC=0 VRHUD=0 LOBBY=0 READY=0 DEV=0 MENUS=0 skip a part; MODES=garden/bbq,pub/everyone VIEWS=390x844n,844x390
// STATES=open,quiet,room,chat,card,banner,caption,notes,spectating,pause,receipt SHOTS=dir (pictures)
import fs from 'fs';
import { launch, newPage, startGame, checker, sleep, VR_ON } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8'), BTN = fs.readFileSync(new URL('./lib/btncheck.js', import.meta.url), 'utf8'), SHOTS = process.env.SHOTS || '';
const LIST = (process.env.MODES || 'garden/bbq,pub/everyone,pub/runpub,pub/bulkoffr,shop/sweep,restaurant/date,pub/imposter,pub/prophunt,shop/snd,garden/boss,pub/roam').split(',');
const ROOMLESS = new Set(['bossme', 'date']);      // (Date Night is a game on your own)
const VIEWS = (process.env.VIEWS || '390x844n,375x667,430x932,844x390').split(',').map(v => { const m = v.match(/^(\d+)x(\d+)(n?)$/); return { W: +m[1], H: +m[2], notch: !!m[3], tag: v }; });
const STATES = (process.env.STATES || 'open,quiet,room,chat,card,banner,caption,notes,spectating,pause,receipt').split(',');
const on = (k) => process.env[k] !== '0';

// (in the page) the screen's size and, for "n", an iPhone's notch: env(safe-area-inset-*) set through the browser
async function view(p, cdp, v) {
  await p.setViewportSize({ width: v.W, height: v.H });
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: v.notch ? { top: 47, bottom: 34 } : {} }).catch(() => {});
  await sleep(900); await p.evaluate(() => { window.dispatchEvent(new Event('resize')); try { window.__layoutHud && window.__layoutHud(); } catch (e) {} });
  await sleep(500); await p.evaluate(() => { try { window.__layoutHud && window.__layoutHud(); } catch (e) {} }); await sleep(250);
}
export default async function () {
  const C = checker('hudoverlap'), b = await launch(), host = on('ROOM') || on('LOBBY') ? await startRoomHost() : null;
  // everything on the screen now: no two boxes on each other, nothing new in the middle of an upright phone
  // (2.31.369, no more flaky: each look waits for the HUD to stop moving (lib/hudoverlap.js __hudSettle), and what's wrong
  // must still be wrong a moment later, settled again: a card or banner caught sliding clear of something that's just moved
  // was a fail on a busy machine. { state: 'play|chat' }: the UI's state (RSUI) must be one of these, so each look is of
  // the state it means to be)
  const look = async (p, what, v, opt = {}) => {
    const po = { ...opt }; delete po.state;
    await p.evaluate(CHECK); const get = () => p.evaluate((o) => ({ ov: window.__hudOverlap(o), mid: innerHeight > innerWidth ? window.__hudMiddle(o) : [], top: o.noDom ? [] : window.__hudOnTop(o) }), po);
    const settle = () => p.evaluate((o) => window.__hudSettle(o, 5000), po).catch(() => false);
    if (opt.state) { const st = await p.evaluate(() => (window.RSUI ? window.RSUI.state : '?')); C.ok(new RegExp(`^(${opt.state})$`).test(st), `${v.tag} ${what}: the UI's state is "${st}", not ${opt.state}`); }
    await settle(); let r = await get();
    if (r.ov.length || r.mid.length || r.top.length) { await sleep(400); await settle(); const r2 = await get(), nm = (s) => s.replace(/ \[[^\]]*\]$/, '');
      const ovK = new Set(r2.ov.map(o => o.a + '|' + o.b)), midK = new Set(r2.mid.map(nm)), topK = new Set(r2.top);
      r = { ov: r.ov.filter(o => ovK.has(o.a + '|' + o.b)), mid: r.mid.filter(o => midK.has(nm(o))), top: r.top.filter(o => topK.has(o)) }; }
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/ov_${what.replace(/[^a-z0-9]+/gi, '_')}_${v.tag}.png` }).catch(() => {});
    console.log(`  ${v.tag} ${what}: ${r.ov.length || r.mid.length || r.top.length ? [...r.ov.map(o => `${o.a} x ${o.b} (${o.w}x${o.h})`), ...r.mid.map(o => 'middle: ' + o), ...r.top.map(o => 'under the game: ' + o)].join('; ') : 'clear'}`);
    for (const o of r.ov) C.ok(false, `${v.tag} ${what}: ${o.a} overlaps ${o.b} by ${o.w}x${o.h} [${o.at}]`);
    for (const o of r.mid) C.ok(false, `${v.tag} ${what}: in the middle of the screen: ${o}`);
    for (const o of r.top) C.ok(false, `${v.tag} ${what}: the game's picture (and its speech bubbles) is drawn over ${o}`);
  };
  // RONNIE'S CAPTION (his line at the bottom: ronnie.js): it finds itself a place clear of everything
  const caption = async (p, what, v) => { const ok = await p.evaluate(async () => { const R = RS.ronnie; if (!R || !R.caption) return false; R.ev('hit.beer');
    for (let i = 0; i < 40 && !R.caption(); i++) await new Promise(r => setTimeout(r, 100)); return !!R.caption(); });
    if (ok) { await sleep(800); await look(p, `${what} caption`, v); } else console.log(`  ${v.tag} ${what}: no caption (not playing Ronnie)`); };
  const buttons = async (p, what, v, scope) => { await p.evaluate(BTN); const bt = await p.evaluate((s) => window.__btnCheck(s), scope);
    for (const o of bt) C.ok(false, `${v.tag} ${what}: ${o.what} ${o.why}`); return bt.length; };
  // ON YOUR OWN WITH A ROOM'S CORNER ('room': quick, no room server): CHAT, VOICE and the room chip put up as in a room,
  // so every mode's top bar is seen making room for them. Search & Destroy with its shop shut: the score bar clears them
  // (it sat on the mic, 2026-12-06) and its notes' words show whole (PICK YOUR GUNS was cut to "PICK YOUR ...")
  // CHAT open (state chat): its box clear of the corner's buttons and the touch controls
  const chatLook = async (p, what, v) => {
    const opened = await p.evaluate(() => { const c = document.getElementById('chat-btn'); if (!c || !c.checkVisibility()) return false; c.click(); return true; });
    if (!opened) { console.log(`  ${v.tag} ${what}: no CHAT button`); return; }
    await sleep(700); await look(p, `${what} chat`, v, { modal: '#chat-box', state: 'chat' });
    await p.evaluate(() => { const x = document.getElementById('chat-x'); if (x) x.click(); }); await sleep(500);
    await p.waitForFunction(() => { const c = document.getElementById('chat-box'); return !c || getComputedStyle(c).display === 'none'; }, null, { timeout: 15000 }).catch(() => {}); };      // (its closing takes two or three frames, and a slow machine's take seconds: it was still going, over the notices)
  const fakeRoom = async (p, what, v) => {
    await p.evaluate(() => { const s = RS.director.snd, sd = !!(s && RS.director.mode === 'snd'); if (sd) { s.my.picked = true; s.introDue = true; s.closePicker(); }
      // (in a room EMOTE's up by the stick (main.js setEmoteAvailable), so in Search & Destroy's buy time it's beside SHOP)
      const st = document.createElement('style'); st.id = '__room'; st.textContent = 'body.flat #chat-btn { display: block !important; } body.flat #vc-bar { display: flex !important; }' + (sd ? ' body.flat #btn-emote { display: flex !important; }' : ''); document.head.append(st);
      const c = document.getElementById('mp-chip'); if (c) { c.dataset.was = c.textContent; c.classList.add('on'); c.innerHTML = '\uE009 5<span class="cc"> \u00b7 ABCD</span>'; } window.__layoutHud && window.__layoutHud(); });
    await sleep(1500); const there = await p.evaluate(() => ['chat-btn', 'vc-bar', 'mp-chip'].filter(id => { const e = document.getElementById(id); return e && e.checkVisibility(); }).join(','));
    C.ok(there === (/boss/.test(what) && (v.W < 760 || v.H < 500) ? 'chat-btn,vc-bar' : 'chat-btn,vc-bar,mp-chip'), `${v.tag} ${what} room: only ${there} up`); await look(p, `${what} room`, v);      // (the Boss Fight on a phone has no room chip)
    if (/snd/.test(what)) { const cut = await p.evaluate(() => [...document.querySelectorAll('#sd-note span')].filter(e => e.checkVisibility()).flatMap(e => { const out = [], txt = e.textContent.trim();
        if (e.scrollWidth > e.clientWidth + 1) out.push(`"${txt}" cut off (${e.scrollWidth} > ${e.clientWidth})`);
        for (const n of e.childNodes) if (n.nodeType === 3) { const re = /\S+/g; let mm; while ((mm = re.exec(n.textContent))) { const r = document.createRange(); r.setStart(n, mm.index); r.setEnd(n, mm.index + mm[0].length); const lines = new Set([...r.getClientRects()].map(q => Math.round(q.top))); if (lines.size > 1) out.push(`"${mm[0]}" split over two lines`); } }
        const R = e.getBoundingClientRect(); if (R.right > innerWidth || R.left < 0) out.push(`"${txt}" off the screen`); return out; }));
      for (const c of cut) C.ok(false, `${v.tag} snd: ${c}`); }
    if (STATES.includes('chat')) await chatLook(p, what, v);
    await p.evaluate(() => { document.getElementById('__room').remove(); const c = document.getElementById('mp-chip'); if (c) { c.classList.remove('on'); c.textContent = c.dataset.was || ''; }
      window.__layoutHud && window.__layoutHud(); }); await sleep(600); };
  // (Search & Destroy's shop shut, if it's open: the round in play)
  // (and its showcase faded out: the game's picture is lifted over the HUD until it has, sndui.js sd-shop3d)
  const sdShut = async (p) => { if (await p.evaluate(() => { const s = RS.director.snd; if (!s || RS.director.mode !== 'snd' || RSUI.state !== 'weapon-select') return false; s.my.picked = true; s.closePicker(); return true; }))
    await p.waitForFunction(() => !document.body.classList.contains('sd-shop3d'), null, { timeout: 15000 }).catch(() => {}); };
  // a game's screens at every size: an attack card with its countdown, a banner, the pause menu and its pages
  const states = async (p, cdp, what, room) => {
    // (Search & Destroy: the round in play, its shop shut, at every size: the shop is its own state (weapon-select, looked
    // at as it opens), and the buy time running out partway through made these a different state from one run to the next)
    // (and its buy time held, SHOP up: the bottom of the screen at its busiest, the same every run; and on the narrowest
    // phone too, the 320-wide iPhone SE, where SHOP has to make room for EMOTE (the owner, 2026-12-13))
    const sdPlay = async () => { await sdShut(p); await p.evaluate(() => { const s = RS.director.snd; if (s && RS.director.mode === 'snd' && s.H && s.phase === 'buy') s.H.ends = Math.max(s.H.ends, s.clock + 300); }); };
    const views = /snd/.test(what) && !process.env.VIEWS && !VIEWS.some(v => v.W === 320) ? [...VIEWS, { W: 320, H: 568, notch: false, tag: '320x568' }] : VIEWS;
    // (RUN THE PUB with customers waiting at the bar (main.js __rpWaiting): its box at its widest, SERVED and WAITING on two
    // lines; on one line the pill ran out of the box under CHAT whenever a game had people waiting, 2.31.403)
    if (/runpub/.test(what)) await p.evaluate(() => { window.__rpWaiting = 3; });
    // (the loading screen gone first: on a slow machine it's up for minutes yet, and everything below was looked at through it)
    const ls0 = Date.now(); C.ok(await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 240000 }).then(() => true, () => false), `${what}: the loading screen never went`); console.log(`  ${what}: the loading screen went ${((Date.now() - ls0) / 1000).toFixed(1)} s on`);
    for (const v of views) { await view(p, cdp, v); await sdPlay();
      if (STATES.includes('quiet')) await look(p, `${what} quiet`, v);
      // (and a new job's card (pubjobs.js popCard), up for 4s whenever a job comes up: it sat on the NEXT ATTACK pill on a phone
      // on its side, and on TO DO and ORDERS on an upright one; main.js layout() puts it under them, 2.31.403)
      if (STATES.includes('quiet') && /runpub/.test(what)) { const up = await p.evaluate(() => { const D = RS.director, J = D.runpub && D.runpub.jobs; if (!J) return false; 
          if (J.job) J.popCard(J.job); else J.start(); return !!J.job; });
        if (up) { await sleep(900); await look(p, `${what} new job`, v); } else console.log(`  ${v.tag} ${what}: no job came up`);
        await p.evaluate(() => { const e = document.getElementById('rp-jobpop'); if (e) e.classList.remove('on'); }); await sleep(500); }
      if (STATES.includes('room') && !room && !ROOMLESS.has(what) && !/salad|trolley/.test(what)) await fakeRoom(p, what, v);      // (the matches' own buttons move down for a real room's: the ROOM part)
      if (STATES.includes('card') && !/boss|snd|prophunt|imposter|salad|trolley/.test(what)) {
        await p.evaluate(() => { const D = RS.director, fx = D.g.fx; fx.removeAll(); fx.cardT = -1; D.showAnnounce({ id: 'tommy', name: 'Tommy' }, 'pepsi', null); fx.setCountdown('NEXT ATTACK IN 12'); });
        await sleep(1800); await look(p, `${what} card`, v); await p.evaluate(() => { RS.director.g.fx.hideCard(); }); await sleep(800);
        // (in a room, someone else's attack: the little card under the eat meter (attackfx.js showMini). It came up only when a
        // real attack on another player happened to be on during a look, and the check counted it twice, as the page's
        // #atk-mini and as RS.notes()'s 'attack card': it 'overlapped' itself; and BOT LEWIS split over two lines was 'under the game', 2.31.403)
        if (room) { await p.evaluate(() => { const D = RS.director, fx = D.g.fx; fx.removeAll(); fx.cardT = -1; D.showAnnounce({ id: 'tommy', name: 'Tommy' }, 'pepsi', 'BOT LEWIS'); fx.setCountdown('NEXT ATTACK IN 12'); });
          await sleep(1800); await look(p, `${what} their card`, v); await p.evaluate(() => { RS.director.g.fx.hideCard(); }); await sleep(800); } }
      await sdPlay();      // (a slow machine's on to the next round by now, its shop up over everything)
      if (STATES.includes('banner')) { await p.evaluate((sd) => { try { if (!sd) RS.director.g.fx.setCountdown('NEXT ATTACK IN 12'); } catch (e) {} RS.showBanner('TEST BANNER', 'IN THE MIDDLE'); }, /snd|runpub/.test(what)); await sleep(700); await look(p, `${what} banner`, v);      // (no NEXT ATTACK in Search & Destroy: it has no attacks)
        // (and gone before the next look: its 2.6s are the game's, which a busy machine runs slowly, so it was still up
        // three looks later, crowding them all)
        await p.waitForFunction(() => !RS.notes().some(n => /^banner/.test(n.k)), null, { timeout: 20000 }).catch(() => {}); }
      await sdPlay();
      if (STATES.includes('caption')) await caption(p, what, v);
      await sdPlay();
      if (room && STATES.includes('chat')) await chatLook(p, what, v);
      await sdPlay();
      if (STATES.includes('notes')) {      // NOTIFICATIONS (RSUI.notify): a player's, an objective and a connection warning, in their own space, never on the HUD
        await p.evaluate(() => { const L = { ttl: 120000, stale: 120000 }; RSUI.notify('Ian joined the room', { cls: 'player', key: 'ov1', ...L }); RSUI.notify('THE PUB FILLS UP', { cls: 'objective', key: 'ov2', sub: 'Stage 2 of 3', ...L });
          RSUI.status('ov3', 'RECONNECTING…', { cls: 'connection', sub: 'Hang on: the room carries on without you for a moment' }); });
        await sleep(800); const up = await p.evaluate(() => RSUI.notes().filter(n => n.up && /^ov/.test(n.key)).length);
        C.ok(up >= 1, `${v.tag} ${what} notes: no notification showed`); await look(p, `${what} notes (${up} up)`, v, { state: 'play|spectating|reconnecting' });
        await p.evaluate(() => { RSUI.clear('ov1'); RSUI.clear('ov2'); RSUI.status('ov3', null); }); await sleep(700); }
      await sdPlay();
      if (STATES.includes('spectating')) {      // only watching (Imposter's ghost, Prop Hunt found, S&D dead): the state's own rules
        await p.evaluate(() => RSUI.flag('spectating', true)); await sleep(500); await look(p, `${what} spectating`, v, { state: 'spectating' });
        await p.evaluate(() => RSUI.flag('spectating', false)); await sleep(300); }
      if (room && v === VIEWS[0] && on('READY')) {      // (the host's READY card for a new game)
        const rc = await p.evaluate(() => { if (!window.__rc) return false; window.__rc.begin(RS.director.fullMode || RS.director.mode); return true; });
        if (rc) { await sleep(900); await look(p, `${what} READY card`, v, { modal: '#rc-card' }); await buttons(p, `${what} READY card`, v, '#rc-card');
          await p.evaluate(() => { const x = document.querySelector('#rc-card .rc-x'); if (x) x.click(); });
          C.ok(await p.waitForFunction(() => { const e = document.getElementById('rc-card'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 60000 }).then(() => true, () => false), `${v.tag} ${what}: CANCEL, and the READY card never went`); } }      // (it fades out, 0.16 s, which is several of a slow machine's frames and seconds: the pause menu was looked at with it still going, 'in the middle' and 'under the game', as it can't be tapped by then)
      await sdPlay();
      if (STATES.includes('pause')) {
        await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(900);
        await look(p, `${what} pause`, v, { modal: '#pause', state: 'paused' }); await buttons(p, `${what} pause`, v, '#pause');
        if (STATES.includes('notes')) {      // a system note under the pause menu: above or under its box, never on it
          await p.evaluate(() => RSUI.notify('Voice chat needs the microphone', { cls: 'system', key: 'ovp', ttl: 120000, stale: 120000 })); await sleep(800);
          await look(p, `${what} pause + note`, v, { modal: '#pause', state: 'paused' });
          // (2.31.388) and on the pause menu's pages, which fill an upright phone: the note sits over the page's heading, which
          // makes way (it sat on SOUND & FEEL's: the heading's row was too short for it)
          for (const [open, shut] of [[['#pause-settings', '#pause-mix'], ['#pause-mix-back', '#pause-set-back']], [['#pause-settings', '#pause-controls'], ['#pause-ctrls-back', '#pause-set-back']]]) {
            let ok = true; for (const q of open) { ok = ok && await p.evaluate((q) => { const e = document.querySelector(q); if (!e || !e.offsetParent) return false; e.click(); return true; }, q); await sleep(800); }
            if (ok) await look(p, `${what} pause ${open.at(-1).slice(7)} + note`, v, { modal: '#pause', state: 'paused' });
            for (const q of shut) { await p.evaluate((q) => { const e = document.querySelector(q); if (e && e.offsetParent) e.click(); }, q); await sleep(500); } }
          await p.evaluate(() => RSUI.clear('ovp')); await sleep(500); }
        for (const [btn, page, back] of [['#pause-mode', '#pause-modes', '#pause-modes-back']]) {
          const opened = await p.evaluate((q) => { const e = document.querySelector(q); if (!e || !e.offsetParent) return false; e.click(); return true; }, btn); if (!opened) continue; await sleep(700);
          const bk = await p.evaluate((q) => { const e = document.querySelector(q); if (!e) return 'no BACK'; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return r.width < 4 ? 'BACK not showing' : r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1 ? `BACK off the screen [${[r.left, r.top, r.right, r.bottom].map(Math.round)}]` : u && (u === e || e.contains(u)) ? '' : 'BACK covered'; }, back);
          if (SHOTS) await p.screenshot({ path: `${SHOTS}/ov_${what.replace(/[^a-z0-9]+/gi, '_')}_${btn.slice(1)}_${v.tag}.png` }).catch(() => {});
          C.ok(!bk, `${v.tag} ${what} pause ${btn}: ${bk}`);
          await p.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); }, back); await sleep(500); }
        await p.evaluate(() => { const r = document.querySelector('#pause .resume'); if (r && r.offsetParent) r.click(); else document.getElementById('menu-btn').click(); }); await sleep(700); }
    }
  };
  try {
    // (the modes of one place share a load: the first is started the usual way, the rest by a new game there, as the
    // pause menu's GAME MODE does)
    const groups = (list) => { const g = new Map(); for (const pm of list) { const [pl, m] = pm.split('/'); if (!g.has(pl)) g.set(pl, []); g.get(pl).push(m); } return [...g]; };
    const next = async (p, mode, first) => { if (!first || /^bulkoff./.test(mode)) { await p.evaluate((m) => RS.newGame(m), mode); await p.waitForFunction((m) => RS.director.mode === m || RS.director.fullMode === m, mode, { timeout: 60000 }).catch(() => {}); }
      if (mode === 'boss') await p.waitForFunction(() => document.querySelector('#boss-hud.on') && !document.body.classList.contains('boss-cine'), null, { timeout: 120000 }).catch(() => {}); };
    // (ROCKET LEAGUE and RACE A MATE open on a menu, a page of its own and not HUD: DRIVE, and the match is on and held still once it's under way and nothing's being said, so every look is of the same moment)
    const match = async (p, what) => { const r = await p.evaluate(async () => { const f = RS.director.fives, D = RS.director; if (!f || !/salad|trolley/.test(D.mode)) return ''; delete D.update; const till = async (q, s) => { for (let i = 0; i < s * 10 && !q(); i++) await new Promise(r => setTimeout(r, 100)); return q(); }; await till(() => /garage|pick|match|race/.test(f.state), 60); if (/garage|pick/.test(f.state)) f.act('go');
        const on = () => (f.state === 'match' && f.match.phase === 'play') || (f.state === 'race' && f.race.phase === 'run'); if (!await till(on, 100)) return `it's ${f.state}`; await till(() => on() && !document.querySelector('#fv .sb-big > *, #fv .fv-msg.on, #fv .fv-cap.on'), 20); D.update = () => {}; return ''; }); C.ok(!r, `${what}: never got into a match: ${r}`); };
    // ON YOUR OWN: a phone (every size), then a computer
    for (const [place, modes] of on('SOLO') ? groups(LIST) : []) {
      const p = on('PHONE') ? await newPage(b, { width: 390, height: 844, mobile: true }) : null, cdp = p && await p.context().newCDPSession(p);
      if (p) try {
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } }).catch(() => {});
        await startGame(p, { place, mode: modes[0], dev: false, extra: '&q=low' });      // (the picture's quality doesn't move the HUD: low is quicker)
        for (const [i, mode] of modes.entries()) { await next(p, mode, !i); await match(p, mode);
          if (STATES.includes('open')) { await view(p, cdp, VIEWS[0]); await look(p, `${mode} open`, VIEWS[0]); await sleep(1500); await look(p, `${mode} open2`, VIEWS[0]); }
          await sleep(+(process.env.WAITS || 3000));
          await states(p, cdp, mode, false);
          // (the end the way the mode ends: Search & Destroy's match over first, its final scoreboard the end screen, then the receipt)
          // (Imposter ends with its own results (impscreens.js), and a match with its own full time (saladui, trolleyui), never the receipt: there's no receipt to look at)
          if (STATES.includes('receipt') && !/imposter|salad|trolley/.test(mode)) { await view(p, cdp, VIEWS[0]); await p.evaluate(() => { try { const s = RS.director.snd; if (s && RS.director.mode === 'snd' && s.phase !== 'over') s.gameOver({ win: 'R', why: 'wiped', sc: { R: 3, B: 1 } }); } catch (e) {} try { RS.director.end(); } catch (e) {} }); await sleep(2500);
            const end = await p.evaluate(() => { const e = document.getElementById('sd-end'); return !!(e && e.checkVisibility()); });      // (Search & Destroy's scoreboard: the end screen, in the middle like the receipt)
            await look(p, `${mode} receipt`, VIEWS[0], end ? { modal: '#sd-end' } : {}); } }
        C.ok(!p.errors.length, `${place}: errors ${p.errors.slice(0, 2).join(' | ')}`);
      } catch (e) { C.ok(false, `${place} ${modes}: ${e.message.slice(0, 200)}`); }
      if (p) await p.context().close();
      if (on('PC')) { const q = await newPage(b, { width: 1280, height: 720 }), pc = { W: 1280, H: 720, tag: '1280x720' };
        try { await startGame(q, { place, mode: modes[0], dev: false, extra: '&q=low' });
          for (const [i, mode] of modes.entries()) { await next(q, mode, !i); await match(q, mode); await sleep(+(process.env.WAITS || 3000)); await sdShut(q); await look(q, `${mode} quiet`, pc);
            if (!/boss|snd|prophunt|imposter|salad|trolley/.test(mode)) { await q.evaluate(() => { const D = RS.director, fx = D.g.fx; fx.removeAll(); fx.cardT = -1; D.showAnnounce({ id: 'tommy', name: 'Tommy' }, 'pepsi', null); fx.setCountdown('NEXT ATTACK IN 12'); }); await sleep(1800); await look(q, `${mode} card`, pc); await q.evaluate(() => RS.director.g.fx.hideCard()); }
            await sdShut(q); if (STATES.includes('caption')) await caption(q, mode, pc); }
          C.ok(!q.errors.length, `1280x720 ${place}: errors ${q.errors.slice(0, 2).join(' | ')}`);
        } catch (e) { C.ok(false, `1280x720 ${place} ${modes}: ${e.message.slice(0, 200)}`); }
        await q.context().close(); } }
    // IN A ROOM (two fake players): the lobby and the room's game, PAUSE, CHAT and VOICE in the corner
    let lobbyDone = !on('LOBBY');
    for (const [place, modes] of on('ROOM') ? groups(LIST.filter(pm => !ROOMLESS.has(pm.split('/')[1]))) : []) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }), cdp = await p.context().newCDPSession(p), ev = (f, a) => p.evaluate(f, a);
      try {
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } }).catch(() => {});
        await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
        await p.goto(`http://game.local/index.html?q=low&devmp=2&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
        await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.players.size === 2 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 240000, polling: 1000 });
        if (!lobbyDone) { lobbyDone = true; for (const v of VIEWS) { await view(p, cdp, v); await sleep(400);      // (THE LOBBY, once: every button tappable)
          if (SHOTS) await p.screenshot({ path: `${SHOTS}/ov_lobby_${v.tag}.png`, timeout: 120000 }).catch(() => {});
          await buttons(p, 'lobby', v, '.screen.on[data-s="room"]'); } }
        await view(p, cdp, VIEWS[0]);
        await ev(() => document.getElementById('room-go').click()); await sleep(500);
        await ev((pl) => { document.querySelector(`.scene[data-id="${pl}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, place); await sleep(600);
        const card = /^bulkoff/.test(modes[0]) ? 'eatoff' : modes[0];      // (the eat-off's variants are behind its card's STEP 2: straight into the ranked one, after)
        for (let k = 0; k < 4 && !(await ev((m) => { const f = document.querySelector(`.flip[data-id="${m}"]`); return !f || f.classList.contains('sel'); }, card)); k++) { await ev((m) => document.querySelector(`.flip[data-id="${m}"]`).click(), card); await sleep(350); }
        await ev(() => { const n = document.querySelector('.screen.on[data-s="mode"] .bigbtn'); n && n.click(); }); await sleep(600);
        await ev(() => document.getElementById('go').click());
        await p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock; }, null, { timeout: 420000, polling: 1000 });
        for (const [i, mode] of modes.entries()) { await next(p, mode, !i); await match(p, mode + ' room');
          await sleep(+(process.env.WAITS || 6000));
          await ev(() => { const c = window.__fakes && window.__fakes.bots[0]; if (c) c.send({ t: 'chat', s: 'come on lads' }); }); await sleep(1200);      // (a chat line, so the log shows)
          await states(p, cdp, mode + ' room', true); }
        C.ok(!p.errors.length, `${place} room: errors ${p.errors.slice(0, 2).join(' | ')}`);
      } catch (e) { C.ok(false, `${place} room ${modes}: ${e.message.slice(0, 200)}`); }
      await p.context().close(); }
    // THE DEV PANEL (developer mode), on an upright phone with a notch and on its side
    if (on('DEV')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), cdp = await p.context().newCDPSession(p);
      try { await startGame(p, { place: 'grid', mode: 'roam', dev: true, extra: '&q=low' }); await sleep(2000);      // (the blank test grid: quick to load)
        for (const v of VIEWS.filter(v => v.tag === '390x844n' || v.tag === '844x390')) { await view(p, cdp, v);      // (the panel opens with developer mode: shut first, for the game's own screen)
          const was = await p.evaluate(() => document.getElementById('dev-panel').classList.contains('on')); if (was) { await p.evaluate(() => document.getElementById('dev-btn').click()); await sleep(500); }
          await look(p, 'dev quiet', v);
          await p.evaluate(() => { RS.opening.cut(); RS.showBanner('FREE ROAM', 'Eat what you like. Nobody\'s coming for you'); }); await sleep(900); await look(p, 'dev words', v); await p.evaluate(() => RS.opening.cut());      // (the big words, clear of the DEVELOPER MODE tag too: their second line was behind it on a phone with a notch, seen only when a slow machine still had them up)
          const opened = await p.evaluate(() => { const t = document.getElementById('dev-btn'); if (!t || !t.checkVisibility()) return false; t.click(); return document.getElementById('dev-panel').classList.contains('on'); });
          C.ok(opened, `${v.tag} dev: the dev panel didn't open`);
          if (opened) { await sleep(900); await look(p, 'dev panel', v, { modal: '#dev-panel' }); await buttons(p, 'dev panel', v, '#dev-panel'); } }
        C.ok(!p.errors.length, `dev: errors ${p.errors.slice(0, 2).join(' | ')}`);
      } catch (e) { C.ok(false, `dev: ${e.message.slice(0, 200)}`); }
      await p.context().close(); }
    // THE MENUS (2.31.369): the title's screens and what opens over them, at every size and on a computer: each screen before
    // a game (who's playing, HOW TO PLAY, the squad, host or join, the place and game pickers, ready), SETTINGS (each of its
    // pages), the leaderboards and FRIENDS. In each, the UI's state is that menu's and none of its words or buttons sits on
    // another (lib/hudoverlap.js __menuOverlap); in what opens over the title, every button is on the screen and not covered
    // (lib/btncheck.js; buttons.test.mjs presses round the screens themselves)
    if (on('MENUS')) { const p = await newPage(b, { width: 390, height: 844, mobile: true }), cdp = await p.context().newCDPSession(p);
      try {
        await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__menuShow, null, { timeout: 60000 }); await sleep(1500);
        const menu = async (v, what, state, scope, open, shut, ready, btns = true) => {
          if (open) { await p.evaluate(open); await sleep(900); } if (ready) await p.waitForFunction(ready, null, { timeout: 20000 }).catch(() => {});
          const st = await p.evaluate(() => (window.RSUI ? window.RSUI.state : '?')); C.ok(new RegExp(`^(${state})$`).test(st), `${v.tag} ${what}: the UI's state is "${st}", not ${state}`);
          await p.evaluate(CHECK); const ov = await p.evaluate((s) => window.__menuOverlap(s), scope); for (const o of ov) C.ok(false, `${v.tag} ${what}: ${o}`);
          const nb = btns ? await buttons(p, what, v, scope) : 0;
          if (SHOTS) await p.screenshot({ path: `${SHOTS}/ov_menu_${what.replace(/[^a-z0-9]+/gi, '_')}_${v.tag}.png` }).catch(() => {});
          console.log(`  ${v.tag} ${what}: ${ov.length || nb ? `${ov.length} overlapping, ${nb} buttons wrong` : 'clear'}`);
          if (shut) { await p.evaluate(shut); await sleep(600); } };
        const SCREENS = { title: 'title', players: 'menu', how: 'menu', squad: 'char-select', mpchar: 'char-select', mp: 'menu', place: 'map-select', mode: 'mode-select', ready: 'menu' };
        for (const v of [...VIEWS, { W: 1280, H: 720, tag: '1280x720' }]) { await view(p, cdp, v);
          for (const [s, state] of Object.entries(SCREENS)) { const there = await p.evaluate((s) => { window.__menuShow(s); return true; }, s).catch(() => false); await sleep(700);
            if (there && await p.evaluate((s) => !!document.querySelector(`#start > .screen.on[data-s="${s}"]`), s)) await menu(v, `screen ${s}`, state, `#start > .screen.on[data-s="${s}"]`, null, null, null, false); }
          await p.evaluate(() => window.__menuShow('title')); await sleep(700);
          for (const t of ['game', 'sound', 'about', 'dev']) await menu(v, `settings ${t}`, 'settings', '#settings',
            t === 'game' ? "document.getElementById('cog').click()" : `document.querySelector('#settings [data-tab="${t}"]').click()`, t === 'dev' ? "document.getElementById('set-close').click()" : null,
            t === 'sound' ? () => document.querySelector('#set-mix .mixui') : null);
          await menu(v, 'leaderboards', 'leaderboards', '#lb-modal', "document.getElementById('lb-open').click()", "(document.querySelector('#lb-modal .close') || {}).click && document.querySelector('#lb-modal .close').click()", () => document.getElementById('lb-modal'));
          const fr = await p.evaluate(() => { const f = document.getElementById('fr-open'); if (!f || !f.checkVisibility()) return false; f.click(); return true; });
          if (fr) await menu(v, 'friends', 'friends|username', '#fr-modal', null, '(window.RSFriends && window.RSFriends.close())', () => document.getElementById('fr-modal'));
          else console.log(`  ${v.tag} friends: no FRIENDS button on the title`); }
        C.ok(!p.errors.length, `menus: errors ${p.errors.slice(0, 2).join(' | ')}`);
      } catch (e) { C.ok(false, `menus: ${e.message.slice(0, 200)}`); }
      await p.context().close(); }
    // THE QUEST (IWER): no page HUD on the screen in a headset, and its 3D boxes (the wrist box, the attack card) apart.
    // (VR is paused in config.js: this runs with VR=1, like the other headset tests)
    if (on('VRHUD') && VR_ON) { const p = await newPage(b, { width: 900, height: 560, xr: true }), vr = { W: 900, H: 560, tag: 'quest' };
      try {
        await p.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });
        await p.goto('http://game.local/index.html?go=1&place=grid&mode=roam&q=low', { timeout: 240000 });
        await p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 240000 });
        await p.evaluate(() => { RS.renderer.xr.setFramebufferScaleFactor(0.12); const e = document.getElementById('enter-vr'); if (e) e.click(); });
        const inVR = await p.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 60000 }).then(() => true, () => false);
        C.ok(inVR, 'quest: never got into the headset');
        if (inVR) { await p.evaluate(() => { const D = RS.director, fx = D.g.fx; fx.removeAll(); fx.cardT = -1; D.showAnnounce({ id: 'tommy', name: 'Tommy' }, 'pepsi', null); fx.setCountdown('NEXT ATTACK IN 12'); }); await sleep(1500);
          const dom = await p.evaluate(() => ['tl-hud', 'eo-hud', 'menu-btn', 'chat-btn', 'vc-bar', 'mp-chip', 'nextAttack', 'chat-log', 'ron-cap'].filter(id => { const e = document.getElementById(id); return e && e.checkVisibility && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }));
          C.ok(!dom.length, `quest: page HUD showing in the headset: ${dom.join(', ')}`); await look(p, 'card (headset)', vr, { noDom: true }); }
        C.ok(!p.errors.length, `quest: errors ${p.errors.slice(0, 2).join(' | ')}`);
      } catch (e) { C.ok(false, `quest: ${e.message.slice(0, 200)}`); }
      await p.context().close(); }
    else if (on('VRHUD')) console.log('  quest: skipped, VR is paused (config VR_ENABLED false; VR=1 runs it)');
  } finally { await b.close(); if (host) await host.close(); }
  return C.fails;
}
