// FRIENDS (js/friends.js + friendsApi in server/worker.js).
//   1. the server on its own, under attack: garbage, huge bodies, bad keys; USERNAMES (rules, rude words, taken whatever the
//      case, once a day), search (exact, up to 5 by prefix, never someone who blocked you), PICTURES (squad faces; photos
//      checked by type and size, a few an hour), a stranger's status never shown, invites only to friends who are online
//      (and not spammed), "accepted" notifications, blocking, rate limits, nothing ever throws
//   2. real games through the real (local) room server, on upright phones: the username prompt (first open: LATER; needed
//      for FRIENDS and multiplayer; a name that's there is welcomed back), search and add, the BELL (request -> ACCEPT in its list ->
//      "accepted" on theirs), pictures (a face, an uploaded photo seen by a friend), see each other online, an INVITE while
//      playing (the bell's count, no pop-up, the bell sits on nothing on the HUD; JOIN from its list), JOIN a friend's
//      room, ADD FRIEND from the lobby (with pictures on the cards), RECENT PLAYERS, block; no friends server: SOON
//   3. the title button, the bell (menus and every mode's HUD) and the panel fit, nothing on anything: 390x844, 844x390,
//      1280x720 and the Quest (IWER)
//   4. JOIN a friend: WHO ARE YOU? first, every time (never straight in as whoever was saved), and a real squad model on
//      both screens, never the old stand-in (a white capsule with Ronnie's head: Aidan O was saved as 'aidano', which
//      nobody else's game knew)
// FR_ONLY=server,games,pick,layout  FR_HALF=meet|play|lobby (games: names, adding, the bell, pictures | an invite while one plays | the lobby and after)  FR_MODES= (none: only the menus)  FR_SIZES=390x844  SHOTS=dir (
//   (all of it's four minutes or more; cut off by a timeout it says "game never got ready: no page", which is nobody's fault: a part at a time: pick 80 s, each FR_HALF of games, each size and mode of layout)
//   (screenshots: username_prompt, profile_pic, notif_menu, notif_game, ...)
//   (through the menu pages from before the new lobby (oldmenu): the friends' own buttons and boxes. The lobby's side of it, the pub
//   sign, its FRIENDS button, bell and invites, is in newlobby.test.mjs)
import path from 'path';
import fs from 'fs';
import { pathToFileURL } from 'url';
import { ROOT, launch, newPage, sleep, checker, startGame } from './lib/game.mjs';
import { installGlobals, makeEnv } from './lib/durable.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const ONLY = (process.env.FR_ONLY || 'server,games,pick,layout').split(','), SHOTS = process.env.SHOTS || '';
const HALF = process.env.FR_HALF || '', okSize = (w, h) => !process.env.FR_SIZES || process.env.FR_SIZES.split(',').includes(w + 'x' + h), SIZES3 = [[390, 844], [844, 390], [1280, 720]].filter(s => okSize(...s));
const HUD = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8');
const shot = (p, n) => SHOTS ? p.screenshot({ path: `${SHOTS}/${n}.png` }).catch(() => {}) : null;

async function serverPart(C) {
  installGlobals();
  const mod = await import(pathToFileURL(path.join(ROOT, 'server/worker.js')).href + '?t=' + Date.now());
  const { env } = makeEnv(mod.Room);
  let ipN = 0;
  const raw = async (body, ip) => { const r = await mod.default.fetch(new Request('https://x/fr', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'cf-connecting-ip': ip || '10.0.0.' + (ipN++ % 250) } }), env, {}); let j = null; try { j = JSON.parse(await r.text()); } catch (e) {} return { st: r.status, j }; };
  const K = (n) => ('key' + n + 'x'.repeat(30)).slice(0, 24);
  const hb = (k, extra) => raw({ a: 'hb', k, c: 'chloe', ...(extra || {}) });
  const A = K(1), B = K(2), X = K(3), Y = K(4);
  const a = (await hb(A, { s: 'room', room: 'ABCD', open: true, mode: 'prophunt', place: 'shop' })).j, b = (await hb(B)).j, x = (await hb(X)).j; await hb(Y);
  C.ok(a && /^[A-HJ-NP-Z2-9]{6}$/.test(a.id) && b.id !== a.id && a.me && a.me.u === '', 'hb should hand out an id and no username: ' + JSON.stringify(a));
  C.ok((await hb(A)).j.id === a.id, 'the same key should keep its id');
  // garbage
  for (const g of ['', 'x', '[]', 'null', '{"a":1}', '{"a":"hb","k":"short"}', '{"a":"hb","k":"' + 'A'.repeat(30) + '"}', '{"a":"hb","k":"' + 'a'.repeat(5000) + '"}', JSON.stringify({ a: 'add', k: 'nobodyhasthiskey123456', u: 'someone' }), JSON.stringify({ a: 'hb', k: A, pad: 'x'.repeat(3000) })]) {
    const r = await raw(g); C.ok(r.st >= 400 && r.st < 500, `garbage ${g.slice(0, 30)} answered ${r.st}`); }
  const fuzz = [null, 1, -1, 1e300, 'x'.repeat(1200), {}, [], { toString: 1 }, '__proto__', true, '../../x', 'ab', 'data:image/webp;base64,AAAA'];
  const acts = ['hb', 'check', 'name', 'find', 'face', 'setpic', 'pics', 'add', 'accept', 'decline', 'cancel', 'remove', 'block', 'unblock', 'invite', 'what'];
  for (const [ai, act] of acts.entries()) for (const v of fuzz) { const kz = K(300 + ai); if (v === null) await hb(kz);
    let r; try { r = await raw({ a: act, k: kz, id: v, u: v, q: v, f: v, img: v, ids: v, s: v, room: v, c: v, mode: v, place: v }); } catch (e) { C.ok(false, `${act} threw: ${e.message}`); continue; }
    C.ok(r.st < 500, `${act} with ${JSON.stringify(v)?.slice(0, 20)} answered ${r.st}`); }
  for (let ai = 0; ai < acts.length; ai++) C.ok(!(await hb(K(300 + ai))).j.me.u, 'fuzz gave someone a username');
  // usernames
  C.ok((await raw({ a: 'add', k: A, u: 'nobody' })).st === 403, 'adding without a username was allowed');
  for (const bad of ['ab', 'a b c', 'x'.repeat(17), 'ron-nie', 'admin', 'Admin', 'fuckface', 'Sh1t_lord', 'b1tch', 'n1gg4']) { const r = await raw({ a: 'check', k: A, u: bad }); C.ok(r.st >= 400, `username "${bad}" allowed`); }
  C.ok((await raw({ a: 'check', k: A, u: 'Big_Ron' })).j.free, 'a fine name said taken');
  C.ok((await raw({ a: 'name', k: A, u: 'Big_Ron' })).j.u === 'Big_Ron', 'name not taken');
  C.ok((await raw({ a: 'check', k: B, u: 'big_ron' })).st === 409 && (await raw({ a: 'name', k: B, u: 'BIG_RON' })).st === 409, 'a name taken in another case was allowed');
  C.ok((await raw({ a: 'name', k: B, u: 'chloe_b' })).j.u === 'chloe_b', 'B name'); await raw({ a: 'name', k: X, u: 'xray' }); await raw({ a: 'name', k: Y, u: 'big_rob' });
  C.ok((await raw({ a: 'name', k: A, u: 'Big_Ron2' })).st === 429, 'a second change in a day was allowed');
  { const real = Date.now; Date.now = () => real() + 25 * 3600 * 1000;
    try { C.ok((await raw({ a: 'name', k: A, u: 'Big_Ron2' })).j?.u === 'Big_Ron2', 'a change after a day was refused'); C.ok((await raw({ a: 'check', k: B, u: 'big_ron' })).j?.free, 'the old name wasn\'t freed'); } finally { Date.now = real; } }
  // search: exact, prefix (5 at most), not yourself
  for (let i = 0; i < 7; i++) { const k = K(200 + i); await hb(k); await raw({ a: 'name', k, u: 'bigfan' + i }); }
  const f1 = (await raw({ a: 'find', k: B, q: 'BIG' })).j.found, f2 = (await raw({ a: 'find', k: B, q: 'xray' })).j.found;
  C.ok(f1.length === 5 && f1.every(f => /^big/i.test(f.u)), 'prefix search: ' + JSON.stringify(f1.map(f => f.u)));
  C.ok(f2.length === 1 && f2[0].u === 'xray' && f2[0].id === x.id && !('kh' in f2[0]) && !('fr' in f2[0]), 'exact search: ' + JSON.stringify(f2));
  C.ok(!(await raw({ a: 'find', k: B, q: 'ch' })).j.found.length && !(await raw({ a: 'find', k: B, q: 'chloe_b' })).j.found.length, 'search: 2 letters, or finding yourself');
  // the KICK ABOUT kit: the newest change is the one that's kept, whichever phone it's from; rubbish isn't
  { const kit = ['PIE & MASH FC', 2, 14, 15, 1, 0, 2], go = (q) => raw({ a: 'kit', k: A, ...q }), t = Date.now() - 5000, n = (r) => r.j && r.j.kit && r.j.kit[0]; C.ok((await hb(A)).j.kit === 1 && !(await go({})).j.kit, 'a kit from nowhere'); C.ok(n(await go({ kit, at: t })) === kit[0] && n(await go({ kit: ['OLD', 0, 0, 0, 0, 0, 0], at: t - 1000 })) === kit[0] && n(await go({})) === kit[0], 'the kit: the newest isn\'t kept');
    for (const v of [null, 'x', [], {}, kit.slice(1), ['<b>', 1, 1, 1, 1, 1, 1], ['A'.repeat(17), 1, 1, 1, 1, 1, 1], ['A', 1, 1, 1, 1, 1, 64], ['A', 1.5, 1, 1, 1, 1, 1], ['A', '1', 1, 1, 1, 1, 1], [{}, 1, 1, 1, 1, 1, 1]]) C.ok((await go({ kit: v, at: Date.now() })).st === 400, 'taken for a kit: ' + JSON.stringify(v)); C.ok(n(await go({ kit: ['NEW', 0, 0, 0, 0, 0, 0], at: 9e15 })) === 'NEW' && (await go({})).j.at <= Date.now() && n(await go({ kit, at: Date.now() + 50 })) !== undefined, 'a kit from next year is the last there\'ll ever be'); }
  // pictures
  C.ok((await raw({ a: 'face', k: A, f: 'lewis' })).j.pic === 'ink:lewis', 'face not set'); C.ok((await raw({ a: 'face', k: A, f: '../x' })).st === 400, 'a made-up face');
  const webp = (n) => 'data:image/webp;base64,' + Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(n)]).toString('base64');
  C.ok((await raw({ a: 'setpic', k: B, img: webp(2000) })).j?.pic === 'up:1', 'a small webp refused');
  C.ok((await raw({ a: 'setpic', k: B, img: webp(21000) })).st === 400, 'a picture over 20KB allowed');
  C.ok((await raw({ a: 'setpic', k: B, img: 'data:image/webp;base64,' + Buffer.from('<svg onload=alert(1)>' + 'x'.repeat(100)).toString('base64') })).st === 400, 'a non-webp called webp allowed');
  C.ok((await raw({ a: 'setpic', k: B, img: 'data:image/svg+xml;base64,PHN2Zz4=' })).st === 400, 'an svg allowed');
  const pics = (await raw({ a: 'pics', k: X, ids: [b.id, a.id, 'nonsense'] })).j.pics; C.ok(pics[b.id] && pics[b.id].v === 'up:1' && !pics[a.id], 'pics: ' + JSON.stringify(Object.keys(pics)));
  let pl = false; for (let i = 0; i < 8 && !pl; i++) pl = (await raw({ a: 'setpic', k: B, img: webp(500) })).st === 429; C.ok(pl, 'photo uploads never slowed');
  // a stranger: no status; can't invite; unknown names
  C.ok(!(await hb(B)).j.friends.length, 'a stranger sees someone in their friends');
  C.ok((await raw({ a: 'invite', k: B, id: a.id })).st === 403, 'a stranger could invite');
  C.ok((await raw({ a: 'add', k: B, u: 'nobody_here' })).st === 404, 'a made-up name was accepted');
  C.ok((await raw({ a: 'add', k: B, u: 'chloe_b' })).st === 404, 'you could add yourself');
  // request (by username, any case), accept, "accepted" note, status
  C.ok((await raw({ a: 'add', k: B, u: 'big_RON2' })).j.sent, 'request not sent');
  const ainq = (await hb(A, { s: 'room', room: 'ABCD', open: true, mode: 'prophunt', place: 'shop' })).j.inq;
  C.ok(ainq.length === 1 && ainq[0].id === b.id && ainq[0].u === 'chloe_b' && /^up:/.test(ainq[0].pic), 'A should see B\'s request with name and picture: ' + JSON.stringify(ainq));
  C.ok((await hb(B)).j.friends.length === 0, 'B sees A before A accepted');
  C.ok((await raw({ a: 'accept', k: A, id: b.id })).j.friends, 'accept failed');
  const bh = (await hb(B)).j, bf = bh.friends;
  C.ok(bh.nt.length === 1 && bh.nt[0].k === 'acc' && bh.nt[0].u === 'Big_Ron2', 'B should be told A accepted: ' + JSON.stringify(bh.nt));
  C.ok(!(await hb(B)).j.nt.length, 'the "accepted" note came twice');
  C.ok(bf.length === 1 && bf[0].on && bf[0].s === 'room' && bf[0].room === 'ABCD' && bf[0].mode === 'prophunt' && bf[0].u === 'Big_Ron2' && bf[0].pic === 'ink:lewis', 'B should see A online in room ABCD: ' + JSON.stringify(bf));
  C.ok(!JSON.stringify(bh).includes('kh') && !JSON.stringify(bh).includes(A), 'the answer leaks a key');
  // invites: to a friend, once per 30s, never to a stranger
  C.ok((await raw({ a: 'invite', k: A, id: b.id })).j.sent, 'invite not sent');
  C.ok((await raw({ a: 'invite', k: A, id: b.id })).st === 429, 'a second invite straight away was let through');
  const binv = (await hb(B)).j.inv; C.ok(binv.length === 1 && binv[0].room === 'ABCD' && binv[0].f === a.id && binv[0].u === 'Big_Ron2', 'B didn\'t get the invite: ' + JSON.stringify(binv));
  C.ok(!(await hb(B)).j.inv.length, 'an invite was delivered twice');
  C.ok((await raw({ a: 'invite', k: B, id: a.id })).st === 409, 'an invite from someone not in a room went through');
  C.ok((await raw({ a: 'invite', k: A, id: x.id })).st === 403, 'an invite to a stranger went through');
  // block: friendship gone, status gone, requests go nowhere, can't find you
  await raw({ a: 'block', k: A, id: b.id });
  C.ok(!(await hb(B)).j.friends.length, 'a blocked player still sees you');
  C.ok((await raw({ a: 'add', k: B, id: a.id })).j.sent, 'a blocked request should look sent');
  C.ok(!(await hb(A)).j.inq.length, 'a blocked player\'s request arrived');
  C.ok(!(await raw({ a: 'find', k: B, q: 'big_ron2' })).j.found.length, 'a blocked player can find you');
  C.ok((await raw({ a: 'add', k: A, id: b.id })).st === 409, 'you could add someone you blocked');
  await raw({ a: 'unblock', k: A, id: b.id }); C.ok(!(await hb(A)).j.bl.length, 'unblock failed');
  // floods
  let slowed = false; for (let i = 0; i < 200 && !slowed; i++) slowed = (await raw({ a: 'hb', k: K(50) }, '9.9.9.9')).st === 429; C.ok(slowed, 'one address flooding was never slowed');
  let made = 0; for (let i = 0; i < 40; i++) if ((await raw({ a: 'hb', k: K(100 + i) }, '8.8.8.8')).j?.id) made++; C.ok(made <= 30, 'one address made ' + made + ' ids');
  let s2 = false; for (let i = 0; i < 80 && !s2; i++) s2 = (await raw({ a: 'check', k: X, u: 'free_name' + i })).st === 429; C.ok(s2, 'one player checking names (from many addresses) was never slowed');
}

// ---- real games
const ev = (p, f, a) => p.evaluate(f, a);
const hbN = (p) => ev(p, () => RSFriends.hb());
const goTitle = async (p, relay, ch) => {
  await p.addInitScript((c) => { try { if (!localStorage.getItem('rs_mp_char')) { localStorage.setItem('rs_mp_char', c); } } catch (e) {} }, ch);
  await p.goto('http://game.local/index.html?x=1' + relay, { timeout: 120000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.RSFriends && RSFriends.code(), null, { timeout: 30000 });
};
// the username prompt: type, wait for "free", save
const pickName = async (p, u) => { await p.waitForSelector('#fr-uname #fr-un-in', { timeout: 20000 }); await p.fill('#fr-un-in', u);
  await p.waitForFunction(() => !document.querySelector('#fr-uname [data-save]').disabled, null, { timeout: 15000 }); await p.click('#fr-uname [data-save]');
  await p.waitForFunction(() => !document.getElementById('fr-uname'), null, { timeout: 15000 }); };
const host = async (p) => {
  await ev(p, () => document.querySelector('.playbtn').click()); await sleep(400); await ev(p, () => document.querySelector('#pick-multi').click()); await sleep(400);
  await ev(p, () => document.querySelector('#char-next').click()); await sleep(400);
  await ev(p, () => document.querySelector('#mp-host2').click()); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 });
  return ev(p, () => ronnieMP.net.code);
};
const inRoom = (p, code) => p.waitForFunction((c) => document.querySelector('.screen.on[data-s="room"]') && window.ronnieMP && ronnieMP.net && ronnieMP.net.code === c && ronnieMP.net.status === 'on', code, { timeout: 40000 }).then(() => true, () => false);
// into a room from a link, a friend's JOIN or an invite: WHO ARE YOU? comes up (not the room); pick, then in
const pickIn = async (p, code, ch) => { const at = await p.waitForFunction(() => document.querySelector('.screen.on[data-s="mpchar"]'), null, { timeout: 40000 }).then(() => true, () => false);
  const early = await ev(p, () => !!(window.ronnieMP && ronnieMP.net)); if (ch) await ev(p, (c) => document.querySelector(`#char-grid .mate[data-id="${c}"]`).click(), ch);
  await ev(p, () => document.getElementById('char-next').click()); return at && !early && await inRoom(p, code); };
const bellN = (p) => ev(p, () => { const b = document.getElementById('fr-bell'), n = b && b.querySelector('.n'); return !b || b.hidden ? -1 : n.hidden ? 0 : +n.textContent; });
// everything on screen in a box: inside the screen, no two overlapping (other than one inside another)
const FIT = (sel) => { const W = innerWidth, H = innerHeight, bad = [];
  // (what's scrolled out of sight in a list doesn't count: it's clipped)
  const seen = (e) => { const l = e.closest('.list'); if (!l || l === e) return true; const a = l.getBoundingClientRect(), b = e.getBoundingClientRect(); return b.top >= a.top - 1 && b.bottom <= a.bottom + 1; };
  const els = [...document.querySelectorAll(sel)].filter(e => e.checkVisibility && e.checkVisibility() && seen(e));
  const r = els.map(e => [e, e.getBoundingClientRect()]);
  for (const [e, b] of r) if (b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1) bad.push(`${e.id || e.className || e.tagName} off screen ${[b.left, b.top, b.right, b.bottom].map(Math.round)}`);
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const [e1, a] = r[i], [e2, b] = r[j]; if (e1.contains(e2) || e2.contains(e1)) continue;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 2 && h > 2) bad.push(`${e1.id || e1.className || e1.tagName} on ${e2.id || e2.className || e2.tagName}`); }
  return bad; };
const CUT = (sel) => [...document.querySelectorAll(sel)].filter(e => e.checkVisibility && e.checkVisibility() && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2) && getComputedStyle(e).textOverflow !== 'ellipsis').map(e => (e.textContent || '').slice(0, 30));
const MID = () => { const r = document.getElementById('fr-bell').getBoundingClientRect(), W = innerWidth, H = innerHeight; return r.right > W * 0.3 && r.left < W * 0.7 && r.bottom > H * 0.3 && r.top < H * 0.7; };

async function gamesPart(C, b) {
  const H = await startRoomHost(), relay = '&relay=' + encodeURIComponent(H.url);
  const P = { width: 390, height: 844, mobile: true, uname: true, oldmenu: true };
  try {
    if (!HALF || HALF === 'meet') {
    // a server without friends (the live one today): SOON, no prompt, no bell, multiplayer not held up
    const O = await newPage(b, P);
    await O.route(/\/fr$/, r => r.fulfill({ body: 'Ronnie Simulator multiplayer: OK (up to 12 players a room)', contentType: 'text/plain', headers: { 'Access-Control-Allow-Origin': '*' } }));
    await O.goto('http://game.local/index.html?x=1' + relay, { waitUntil: 'domcontentloaded' }); await sleep(4000);
    await O.waitForFunction(() => window.RSFriends && RSFriends.state.avail != null, null, { timeout: 30000 }).catch(() => {});      // (the server's answer: a busy machine can take longer than 4s)
    const o = await ev(O, () => { const r = { prompt: !!document.getElementById('fr-uname'), bell: !!document.querySelector('#fr-bell:not([hidden])') }; document.getElementById('fr-open').click();
      return { ...r, soon: !!document.querySelector('#fr-open .soon'), panel: document.querySelector('#fr-modal .none')?.textContent || '' }; });
    C.ok(o.soon && /COMING SOON/.test(o.panel) && !o.prompt && !o.bell, 'without the server\'s friends: SOON, no prompt, no bell: ' + JSON.stringify(o));
    await ev(O, () => { RSFriends.close(); document.querySelector('.playbtn').click(); }); await sleep(400); await ev(O, () => document.querySelector('#pick-multi').click()); await sleep(600);
    C.ok(await ev(O, () => !document.getElementById('fr-uname') && !!document.querySelector('.screen.on[data-s="mpchar"]')), 'without friends, multiplayer was held up for a username');
    C.ok(!O.errors.length, 'errors without the friends server: ' + O.errors.slice(0, 3).join(' | ')); await O.context().close(); }

    // A: the prompt on first open; a rude name refused live; then a name
    const A = await newPage(b, P), B = await newPage(b, P);
    await goTitle(A, relay, 'lewis'); await goTitle(B, relay, 'chloe');
    const answered = (p) => p.waitForFunction(() => { const t = document.getElementById('fr-un-av').textContent; return t && !/Checking/.test(t); }, null, { timeout: 20000 }).catch(() => {});      // (the server's answer, not a guess at how long it takes)
    // (play, lobby: the two of them named and friends already, the short way: that's the first part's)
    if (HALF && HALF !== 'meet') { await pickName(A, 'Alfa_Lad'); await pickName(B, 'bravo_b'); await ev(B, () => RSFriends.add('Alfa_Lad')); await sleep(800); await hbN(A); await ev(A, () => document.getElementById('fr-bell').click()); await sleep(300);
      await ev(A, () => document.querySelector('#fr-notes [data-acc]').click()); await sleep(1000); await hbN(B); } else {
    await A.waitForSelector('#fr-uname', { timeout: 20000 }); await A.fill('#fr-un-in', 'big_fuk'); await sleep(400); await answered(A);
    const rude = await ev(A, () => ({ t: document.getElementById('fr-un-av').textContent, dis: document.querySelector('#fr-uname [data-save]').disabled }));
    C.ok(rude.dis && /friendlier/i.test(rude.t), 'a rude name: ' + JSON.stringify(rude));
    await A.fill('#fr-un-in', 'Alfa_Lad'); await A.waitForFunction(() => /free/.test(document.getElementById('fr-un-av').textContent), null, { timeout: 10000 });
    await shot(A, 'username_prompt');
    const pf = await ev(A, FIT, '#fr-uname button, #fr-uname input, #fr-uname h2, #fr-uname p'); C.ok(!pf.length, 'the username prompt on a phone: ' + pf.join(' | '));
    await A.click('#fr-uname [data-save]'); await A.waitForFunction(() => !document.getElementById('fr-uname'));
    C.ok(await ev(A, () => RSFriends.state.me.u === 'Alfa_Lad'), 'A has no username after saving');
    // B: LATER, then needs one for FRIENDS (and "ALFA_LAD" is known whatever the case: tests/username.test.mjs signs in as him)
    await B.waitForSelector('#fr-uname', { timeout: 20000 }); await B.click('#fr-uname [data-later]'); await sleep(300);
    await ev(B, () => document.getElementById('fr-open').click()); await sleep(400);
    C.ok(await ev(B, () => !!document.getElementById('fr-uname') && !document.getElementById('fr-modal')), 'FRIENDS opened without a username');
    await B.fill('#fr-un-in', 'ALFA_LAD'); await sleep(400); await answered(B); C.ok(/^Welcome back, Alfa_Lad/.test(await ev(B, () => document.getElementById('fr-un-av').textContent)), 'a name that\'s there (other case) isn\'t welcomed back');
    await pickName(B, 'bravo_b'); await B.waitForSelector('#fr-modal');
    // B searches "alf" and adds
    await B.fill('#fr-find', 'alf'); await B.waitForSelector('#fr-modal .found [data-addid]', { timeout: 10000 });
    await B.click('#fr-modal .found [data-addid]'); await sleep(1200); C.ok(/sent/i.test(await ev(B, () => document.querySelector('#fr-modal .fr-msg').textContent)), 'adding from the search didn\'t say sent');
    // A's bell: 1; open: the request; ACCEPT there; no pop-up anywhere
    await hbN(A); C.ok(await bellN(A) === 1, 'A\'s bell should show 1: ' + await bellN(A));
    const bpos = await ev(A, () => { const r = document.getElementById('fr-bell').getBoundingClientRect(); return [r.left, r.top]; }); C.ok(bpos[0] < 60 && bpos[1] < 60, 'on the menus the bell should be top left: ' + bpos);
    await ev(A, () => document.getElementById('fr-bell').click()); await sleep(500);
    await shot(A, 'notif_menu');
    const nl = await ev(A, () => document.getElementById('fr-notes')?.textContent || ''); C.ok(/bravo_b wants to be your friend/.test(nl), 'the bell\'s list: ' + nl);
    C.ok(await bellN(A) === 0, 'opening the list didn\'t clear the count');
    const nf = await ev(A, FIT, '#fr-notes, #fr-bell, #fr-open, #lb-open, #cog'); C.ok(!nf.length, 'the bell\'s list on the title: ' + nf.join(' | '));
    await ev(A, () => document.querySelector('#fr-notes [data-acc]').click()); await sleep(1500);
    await hbN(B); C.ok(await bellN(B) === 1, 'B\'s bell should say A accepted: ' + await bellN(B));
    await ev(B, () => { RSFriends.close(); document.getElementById('fr-bell').click(); }); await sleep(300); C.ok(/Alfa_Lad accepted/.test(await ev(B, () => document.getElementById('fr-notes')?.textContent || '')), 'no "accepted" in B\'s list');
    await ev(B, () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); C.ok(await ev(B, () => !document.getElementById('fr-notes')), 'tapping elsewhere didn\'t close the list');
    C.ok(await ev(A, () => !document.getElementById('fr-pop')) && await ev(B, () => !document.getElementById('fr-pop')), 'a pop-up appeared'); }
    // pictures: A picks Chloe's face; B uploads a photo; each sees the other's
    if (HALF !== 'play') {
    await ev(A, () => RSFriends.open('profile')); await A.click('#fr-modal [data-face="chloe"]'); await sleep(1200);
    await ev(B, () => RSFriends.open('profile')); await B.setInputFiles('#fr-file', path.join(ROOT, 'assets/portraits/ronnie.webp')); await B.waitForFunction(() => /^up:/.test(RSFriends.state.me.pic), null, { timeout: 40000 }).catch(() => {}); await sleep(500);
    await shot(B, 'profile_pic');
    const bpic = await ev(B, () => document.querySelector('#fr-modal .meCard img').getAttribute('src')); C.ok(/^data:image\/(webp|jpeg)/.test(bpic) && bpic.length < 28000, 'B\'s photo: ' + bpic.slice(0, 40) + ' ' + bpic.length);
    await ev(A, () => RSFriends.open('friends')); await hbN(A); await sleep(1500);
    const arow = await ev(A, () => { const r = document.querySelector('#fr-modal .row'); return r && { src: r.querySelector('img').getAttribute('src').slice(0, 30), txt: r.textContent, on: r.classList.contains('on') }; });
    C.ok(arow && /^data:image/.test(arow.src) && /bravo_b/.test(arow.txt) && arow.on && /Online/.test(arow.txt), 'A should see bravo_b online with the photo: ' + JSON.stringify(arow));
    await ev(B, () => RSFriends.open('friends')); await hbN(B); await sleep(300);
    C.ok(/chloe\.webp/.test(await ev(B, () => document.querySelector('#fr-modal .row img').getAttribute('src'))), 'B doesn\'t see A\'s chosen face');
    await ev(A, () => RSFriends.close()); await ev(B, () => RSFriends.close()); }
    if (HALF === 'meet') { C.ok(!A.errors.length && !B.errors.length, 'page errors: ' + [...A.errors, ...B.errors].slice(0, 3).join(' | ')); return; }
    // A hosts; B is playing (a game on its own); A invites; B's bell counts, no pop-up; JOIN from the list
    const code = await host(A); const keyB = await ev(B, () => localStorage.getItem('rs_fk')); await B.context().close();
    const G = await newPage(b, P); await G.addInitScript((k) => { localStorage.setItem('rs_fk', k); localStorage.setItem('rs_uname_asked', '1'); localStorage.setItem('rs_mp_char', 'chloe'); }, keyB);
    if (HALF !== 'lobby') { await startGame(G, { place: 'pub', mode: 'everyone', extra: relay }); await hbN(G); await hbN(A); } else { await G.goto('http://game.local/index.html?x=1' + relay, { waitUntil: 'domcontentloaded' }); await G.waitForFunction(() => window.RSFriends && RSFriends.code(), null, { timeout: 30000 }); await hbN(G); await hbN(A); }
    if (HALF !== 'lobby') { const fs1 = await ev(A, () => RSFriends.state.friends[0]); C.ok(fs1 && fs1.s === 'game' && fs1.mode === 'everyone' && fs1.place === 'pub', 'A should see B playing at the pub: ' + JSON.stringify(fs1)); }
    await ev(A, () => document.getElementById('room-friends').click()); await sleep(600);
    if (HALF !== 'lobby') C.ok(/Playing The Whole Squad at the Oysterfleet/.test(await ev(A, () => document.querySelector('#fr-modal .row').textContent)), 'the status line');
    await ev(A, () => document.querySelector('#fr-modal [data-inv]').click()); await sleep(1200); C.ok(/sent/i.test(await ev(A, () => document.querySelector('#fr-modal .fr-msg').textContent)), 'INVITE didn\'t say sent'); await ev(A, () => RSFriends.close());
    await hbN(G); await sleep(800);
    if (HALF !== 'lobby') { C.ok(await ev(G, () => { const b2 = document.getElementById('fr-bell'); return !b2 || b2.hidden || !b2.checkVisibility(); }), 'the bell shows in the game (it is home-only)');
    C.ok(await ev(G, () => !document.getElementById('fr-pop') && !document.querySelector('.frm')), 'a pop-up in the game');
    const f0 = await ev(G, () => RS.renderer.info.render.frame); await sleep(1500); C.ok(await ev(G, () => RS.renderer.info.render.frame) - f0 > 5, 'the game stopped'); }
    if (HALF === 'play') { C.ok(!A.errors.length && !G.errors.length, 'page errors: ' + [...A.errors, ...G.errors].slice(0, 3).join(' | ')); return; }
    // back on the home screen the notification is there, counted on the bell
    await G.goto('http://game.local/index.html?x=1' + relay, { timeout: 120000, waitUntil: 'domcontentloaded' }); await G.waitForFunction(() => window.RSFriends && RSFriends.code(), null, { timeout: 30000 }); await hbN(G); await sleep(800);
    C.ok(await bellN(G) === 1, 'B\'s bell at home should show 1: ' + await bellN(G));
    await ev(G, () => document.getElementById('fr-bell').click()); await sleep(500);
    C.ok(/Alfa_Lad wants you at/.test(await ev(G, () => document.getElementById('fr-notes')?.textContent || '')), 'the invite isn\'t in the list');
    await ev(G, () => document.querySelector('#fr-notes [data-join]').click()); C.ok(await pickIn(G, code), 'JOIN from the bell didn\'t go through WHO ARE YOU? into the room');
    // the lobby: X joins by link (picks a name first); A adds X from X's card; X accepts from A's card
    const X = await newPage(b, P); await goTitle(X, relay, 'harry'); await pickName(X, 'xray_x');
    await X.goto('http://game.local/index.html?x=1&join=' + code + relay, { waitUntil: 'domcontentloaded' }); C.ok(await pickIn(X, code), 'X didn\'t get in with the link (through WHO ARE YOU?)');
    await sleep(2500); await hbN(A); await sleep(1000);
    const cards = await ev(A, () => [...document.querySelectorAll('#room-players .rp:not(.empty)')].map(c => ({ n: c.querySelector(':scope > b').textContent, add: c.querySelector('.fradd')?.textContent || '', img: c.querySelector(':scope > img')?.getAttribute('src').slice(0, 40) || '' })));
    // (cards are named by username since 2.31.239: X xray_x as Harry, B bravo_b as Chloe, A Alfa_Lad as Lewis)
    const xc = cards.find(c => /^xray_x$/i.test(c.n)), bc = cards.find(c => /^bravo_b$/i.test(c.n)), ac = cards.find(c => /^alfa_lad$/i.test(c.n));
    C.ok(xc && /ADD FRIEND/.test(xc.add) && bc && /FRIENDS/.test(bc.add) && /^data:image/.test(bc.img) && ac && /ink\/chloe/.test(ac.img), 'the lobby cards (ADD FRIEND, FRIENDS, pictures): ' + JSON.stringify(cards));
    await shot(A, 'friends_lobby_390');
    const lobFit = await ev(A, () => { const bad = []; for (const c of document.querySelectorAll('#room-players .rp')) { const r = c.getBoundingClientRect(), f = c.querySelector('.fradd'); if (f) { const q = f.getBoundingClientRect(); if (q.left < r.left - 1 || q.right > r.right + 1 || q.bottom > r.bottom + 1 || f.scrollWidth > f.clientWidth + 2) bad.push(`ADD FRIEND out of its card ("${f.textContent.trim()}" ${[q.left, q.right, q.bottom, f.scrollWidth, f.clientWidth].map(Math.round)}; card ${[r.left, r.right, r.bottom].map(Math.round)})`); } }
      const t = [...document.querySelectorAll('#room-bar button, #fr-bell')].filter(e => e.checkVisibility()).map(e => [e.id, e.getBoundingClientRect()]);
      for (const [id, r] of t) if (r.right > innerWidth + 1 || r.left < -1) bad.push(id + ' off screen'); for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i][1], b2 = t[j][1]; if (Math.min(a.right, b2.right) - Math.max(a.left, b2.left) > 1 && Math.min(a.bottom, b2.bottom) - Math.max(a.top, b2.top) > 1) bad.push(t[i][0] + ' on ' + t[j][0]); }
      return bad; });
    C.ok(!lobFit.length, 'the lobby on a phone: ' + lobFit.join(' | '));
    await ev(A, () => [...document.querySelectorAll('#room-players .rp')].find(c => /xray_x/i.test(c.textContent)).querySelector('.fradd').click()); await sleep(1500);
    await hbN(X); await sleep(300);
    C.ok(await ev(X, () => [...document.querySelectorAll('#room-players .rp')].find(c => /alfa_lad/i.test(c.textContent))?.querySelector('.fradd')?.textContent) === 'ACCEPT', 'X should see ACCEPT on A\'s card');
    await ev(X, () => [...document.querySelectorAll('#room-players .rp')].find(c => /alfa_lad/i.test(c.textContent)).querySelector('.fradd').click()); await sleep(1500);
    await hbN(A); const cx = await ev(X, () => RSFriends.code()), ca = await ev(A, () => RSFriends.code());
    C.ok(await ev(A, (c) => RSFriends.state.friends.some(f => f.id === c), cx), 'accepting from the lobby didn\'t make them friends');
    const rec = await ev(A, () => JSON.parse(localStorage.getItem('rs_recent') || '[]').map(r => r.u)); C.ok(rec.includes('xray_x') && rec.includes('bravo_b'), 'RECENT should have xray_x and bravo_b: ' + rec);
    // BLOCK
    await ev(A, (c) => { RSFriends.open('friends'); document.querySelector(`#fr-modal [data-more="${c}"]`).click(); document.querySelector(`#fr-modal [data-blk="${c}"]`).click(); }, cx); await sleep(1500);
    await hbN(X); C.ok(!(await ev(X, (c) => RSFriends.state.friends.some(f => f.id === c), ca)), 'a blocked player still sees you');
    await ev(X, (c) => RSFriends.add('', c), ca); await hbN(A); C.ok(!(await ev(A, () => RSFriends.state.inq.length)), 'a blocked player\'s request arrived');
    C.ok(!A.errors.length && !G.errors.length && !X.errors.length, 'page errors: ' + [...A.errors, ...G.errors, ...X.errors].slice(0, 3).join(' | '));
    // multiplayer needs a username: a new player tapping PLAY WITH MATES gets the prompt, then carries on
    const N = await newPage(b, P); await goTitle(N, relay, 'tommy'); await N.waitForSelector('#fr-uname'); await N.click('#fr-uname [data-later]');
    await ev(N, () => document.querySelector('.playbtn').click()); await sleep(400); await ev(N, () => document.querySelector('#pick-multi').click()); await sleep(500);
    C.ok(await ev(N, () => !!document.getElementById('fr-uname') && !document.querySelector('.screen.on[data-s="mpchar"]')), 'multiplayer went ahead without a username');
    await pickName(N, 'tommy_t'); await sleep(600); C.ok(await ev(N, () => !!document.querySelector('.screen.on[data-s="mpchar"]')), 'after picking a name, multiplayer didn\'t carry on');
    for (const p of [A, G, X, N]) await p.context().close();
  } finally { await H.close(); }
}

// ---- the bell on every mode's HUD, the title button and the panel: upright phone, on its side, a computer, the Quest
async function layoutPart(C, b) {
  let H = await startRoomHost(), relay = '&relay=' + encodeURIComponent(H.url);
  try {
    for (const [W, Hh] of SIZES3) for (const pm of (process.env.FR_MODES ?? 'pub/everyone,garden/boss').split(',').filter(Boolean)) { const [place, mode] = pm.split('/');
      const p = await newPage(b, { width: W, height: Hh, mobile: W < 900, oldmenu: true }); await p.addInitScript(() => localStorage.setItem('rs_notes', JSON.stringify([{ k: 'acc', id: 'AAAAAA', u: 'someone', at: Date.now() }])));
      await startGame(p, { place, mode, extra: relay }); await sleep(2500);
      const st = await ev(p, () => { const b2 = document.getElementById('fr-bell'); return !b2 || b2.hidden || !b2.checkVisibility(); });
      C.ok(st, `${W}x${Hh} ${pm}: the bell shows in the game (home only)`);
      C.ok(!p.errors.length, `${W}x${Hh} ${pm}: page errors: ${p.errors.slice(0, 2).join(' | ')}`); await p.context().close(); }
    await H.close(); H = await startRoomHost(); relay = '&relay=' + encodeURIComponent(H.url);      // (a fresh server: one address only makes so many new players an hour)
    // (the friends server answering before the first load has finished: the bell comes up as soon as it has, not at the next
    // check a quarter of a minute later)
    { const p = await newPage(b, { width: 390, height: 844, mobile: true, oldmenu: true });
      await p.addInitScript(() => { let f = null; Object.defineProperty(window, 'bootDone', { configurable: true, set(v) { f = v; }, get() { return () => setTimeout(() => f && f(), 6000); } }); });
      await goTitle(p, relay, 'tommy'); await p.waitForFunction(() => RSFriends.state.avail === true, null, { timeout: 30000 });
      await p.waitForFunction(() => !document.getElementById('boot') || document.getElementById('boot').classList.contains('done'), null, { timeout: 30000 }); await sleep(1200);
      C.ok(await ev(p, () => { const e = document.getElementById('fr-bell'); return !!e && !e.hidden; }), 'the bell didn\'t come up: the friends server answered before the first load had finished');
      await p.context().close(); }
    for (const [nm, o] of [['390x844', { width: 390, height: 844, mobile: true }], ['844x390', { width: 844, height: 390, mobile: true }], ['quest', { width: 1280, height: 720, xr: true }], ['1280x720', { width: 1280, height: 720 }]]) { if (process.env.FR_SIZES && !process.env.FR_SIZES.split(',').includes(nm)) continue;
      const p = await newPage(b, { ...o, oldmenu: true }); await goTitle(p, relay, 'tommy'); await sleep(3500);
      const t = await ev(p, () => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(), bad = [];
        for (const [a, ss] of [['#fr-open', ['#lb-open', '#cog', '#logo', '.herobox', '.playbtn']], ['#fr-bell', ['#fr-open', '#lb-open', '#cog', '#logo', '.herobox', '.playbtn', '.tagline']]]) { const f = r(a); if (!f) { bad.push(a + ' missing'); continue; }
          for (const s of ss) { const q = r(s); if (!q || !q.width) continue; if (Math.min(f.right, q.right) - Math.max(f.left, q.left) > 1 && Math.min(f.bottom, q.bottom) - Math.max(f.top, q.top) > 1) bad.push(a + ' on ' + s); }
          if (f.left < 0 || f.top < 0 || f.right > innerWidth) bad.push(a + ' off screen'); }
        return bad; });
      C.ok(!t.length, `${nm}: the title: ${t.join(' | ')}`);
      const FAKE = { ok: 1, id: 'MMMMMM', now: Date.now(), me: { u: 'layout_lad', pic: 'ink:tommy', next: 0 }, friends: [{ id: 'AAAAAA', u: 'chloe_long_name', c: 'chloe', pic: 'ink:chloe', on: true, s: 'game', mode: 'snd', place: 'shop', room: 'WXYZ', seen: Date.now() }, { id: 'BBBBBB', u: 'tommy', c: 'tommy', pic: 'ink:tommy', on: false, s: 'off', seen: Date.now() - 7200000 }],
        inq: [{ id: 'CCCCCC', u: 'harry', c: 'harry', pic: 'ink:harry' }], out: [{ id: 'DDDDDD', u: 'ben', c: 'ben', pic: 'ink:ben' }], bl: [{ id: 'EEEEEE', u: 'noah', c: 'noah', pic: 'ink:noah' }], inv: [], nt: [] };
      await p.route(/\/fr$/, r => r.fulfill({ body: JSON.stringify(FAKE), contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' } }));
      await ev(p, () => localStorage.setItem('rs_recent', JSON.stringify([{ id: 'FFFFFF', u: 'dylan', c: 'dylan', pic: 'ink:dylan', at: Date.now() }])));
      for (const v of ['friends', 'req', 'recent', 'bl', 'profile']) {
        await ev(p, (t2) => RSFriends.open(t2), v); await sleep(700);
        const bad = await ev(p, FIT, '#fr-modal .box > *, #fr-modal .row, #fr-modal .tabs button, #fr-modal .foot button, #fr-modal .addRow > *'), cut = await ev(p, CUT, '#fr-modal button');
        C.ok(!bad.length, `${nm} ${v}: ${bad.slice(0, 4).join(' | ')}`); C.ok(!cut.length, `${nm} ${v}: words cut off: ${cut.join(' | ')}`);
        if (nm === '390x844' && v === 'friends') await shot(p, 'friends_panel_390');
      }
      await ev(p, () => RSFriends.close()); await ev(p, () => document.getElementById('fr-bell').click()); await sleep(400);
      const nb = await ev(p, FIT, '#fr-notes, #fr-notes button'); C.ok(!nb.length, `${nm}: the bell's list: ${nb.join(' | ')}`);
      await p.unroute(/\/fr$/); await ev(p, () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
      const fb = await ev(p, () => { const r = document.getElementById('fr-open').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (o.mobile) await p.touchscreen.tap(fb[0], fb[1]); else await p.mouse.click(fb[0], fb[1]); await sleep(600);
      C.ok(await ev(p, () => !!document.querySelector('.frm')), `${nm}: tapping FRIENDS opened nothing`);
      await ev(p, () => document.querySelectorAll('.frm').forEach(e => e.remove()));
      // settings: USERNAME, PICTURE & BACKUP; restore onto another key and back
      const sb = await ev(p, () => { document.getElementById('cog').click(); const b2 = document.getElementById('set-friends'); if (!b2) return 'none'; b2.click(); return document.querySelector('#fr-modal #fr-bk-out')?.value || 'no backup'; });
      C.ok(/^RSF-[a-z0-9]{24}$/.test(sb), `${nm}: settings' backup: ${sb}`);
      const id0 = await ev(p, () => RSFriends.code()), key0 = await ev(p, () => localStorage.getItem('rs_fk'));
      await ev(p, () => { localStorage.setItem('rs_fk', 'zzzzzzzzzzzzzzzzzz' + Math.random().toString(36).slice(2, 8)); localStorage.removeItem('rs_fcode'); RSFriends.state.id = ''; return RSFriends.hb(); });
      C.ok(await ev(p, () => RSFriends.code()) !== id0, `${nm}: a new key kept the old id`);
      await ev(p, (k) => { document.getElementById('fr-bk-in').value = 'RSF-' + k; document.querySelector('#fr-modal [data-bkrest]').click(); }, key0); await sleep(1500);
      await p.waitForFunction((id) => RSFriends.code() === id, id0, { timeout: 20000 }).catch(() => {});      // (a busy machine: the server's answer can take longer than 1.5s)
      C.ok(await ev(p, () => RSFriends.code()) === id0, `${nm}: RESTORE didn't bring the id back`);
      C.ok(!p.errors.length, `${nm}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      await p.context().close();
    }
  } finally { await H.close(); }
}

// ---- JOIN a friend: the pick first, then a real model on both screens
async function pickPart(C, b) {
  const H = await startRoomHost(), relay = '&relay=' + encodeURIComponent(H.url), P = { width: 390, height: 844, mobile: true, uname: true, oldmenu: true };
  try {
    const A = await newPage(b, P), J = await newPage(b, P);
    await J.addInitScript(() => { try { if (!localStorage.getItem('rs_mp_char')) { localStorage.setItem('rs_mp_char', 'aidano'); } } catch (e) {} });      // (Aidan O, saved the old way)
    await goTitle(A, relay, 'lewis'); await pickName(A, 'pick_host'); await goTitle(J, relay, 'aidan'); await pickName(J, 'pick_join');
    await ev(J, () => RSFriends.add('pick_host')); await sleep(1200); await hbN(A); await ev(A, () => document.getElementById('fr-bell').click()); await sleep(400);
    await ev(A, () => document.querySelector('#fr-notes [data-acc]').click()); await sleep(1200); await ev(A, () => RSFriends.close && RSFriends.close());
    const code = await host(A); await hbN(A); await hbN(J);
    await ev(J, () => RSFriends.open('friends')); await J.waitForSelector('#fr-modal [data-join]:not([disabled])', { timeout: 15000 });
    await ev(J, () => document.querySelector('#fr-modal [data-join]').click());
    C.ok(await pickIn(J, code, 'aidan'), 'a friend\'s JOIN went into the room without WHO ARE YOU?');
    C.ok(await ev(J, () => ronnieMP.char().id) === 'aidan', 'Aidan O isn\'t "aidan": ' + await ev(J, () => ronnieMP.char().id));
    // A starts THE WHOLE SQUAD at the pub; J readies
    await ev(J, () => document.querySelector('#room-ready').click()); await sleep(800);
    await ev(A, () => document.querySelector('#room-go').click()); await sleep(400); await ev(A, () => document.querySelector('.scene[data-id="pub"]').click()); await sleep(300);
    await ev(A, () => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(A, () => { const f = () => document.querySelector('.flip[data-id="everyone"]'); f().click(); f().click(); }); await sleep(300);
    await ev(A, () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(500); await ev(A, () => document.getElementById('go').click());
    for (const p of [A, J]) { await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 }); await ev(p, () => document.getElementById('play-flat').click()); }
    // everyone's bodies on both screens: real squad models (loaded), never the stand-in
    const look = (p) => ev(p, () => { let stand = 0; RS.scene.traverse(o => { if (o.userData && o.userData.remoteRonnie && !o.isSprite) stand++; /* (a name tag carries the flag too) */ });
      const sb = RS.selfBody && RS.selfBody();
      return { stand, self: sb ? { c: sb.p && sb.p.char, ok: !!(sb.c && sb.c.ready) } : null,
        others: [...RS.net.players.values()].map(q => ({ c: q.char, kind: q.avatar && q.avatar.constructor.name, ok: !!(q.avatar && q.avatar.c && q.avatar.c.ready) })) }; });
    let la, lj; for (let i = 0; i < 40; i++) { await sleep(1500); la = await look(A); lj = await look(J);
      if ([...la.others, ...lj.others].every(o => o.ok) && la.others.length && lj.others.length) break; }
    C.ok(!la.stand && !lj.stand, 'the stand-in body was drawn: ' + JSON.stringify({ la, lj }));
    C.ok(la.others.length === 1 && la.others[0].c === 'aidan' && la.others[0].kind === 'SquadPuppet' && la.others[0].ok, 'the host doesn\'t see Aidan O\'s model: ' + JSON.stringify(la));
    C.ok(lj.others.length === 1 && lj.others[0].c === 'lewis' && lj.others[0].kind === 'SquadPuppet' && lj.others[0].ok, 'the joiner doesn\'t see Lewis\'s model: ' + JSON.stringify(lj));
    C.ok(lj.self && lj.self.c === 'aidan', 'the joiner\'s own body isn\'t Aidan O: ' + JSON.stringify(lj.self));
    await shot(A, 'join_host'); await shot(J, 'join_guest');
    C.ok(!A.errors.length && !J.errors.length, 'page errors: ' + [...A.errors, ...J.errors].slice(0, 3).join(' | '));
  } finally { await H.close(); }
}

export default async function () {
  const C = checker('friends');
  if (ONLY.includes('server')) await serverPart(C);
  if (ONLY.includes('games') || ONLY.includes('layout') || ONLY.includes('pick')) { const b = await launch();
    try { if (ONLY.includes('pick')) await pickPart(C, b); if (ONLY.includes('layout')) await layoutPart(C, b); if (ONLY.includes('games')) await gamesPart(C, b); } finally { await b.close(); } }
  return C.fails;
}
