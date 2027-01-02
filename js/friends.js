// FRIENDS: your username and picture, your friends (who's online, in a room, in a game and what), requests, recent
// players, blocking, JOIN and INVITE, and the NOTIFICATIONS bell. The server side is friendsApi() in server/worker.js (POST /fr).
//   - who you are: a secret key this device makes up (localStorage rs_fk; back it up / restore it from FRIENDS > PROFILE,
//     or SETTINGS). The server only knows its hash. Others see your USERNAME (picked once, on a one-screen prompt the
//     first time the game opens: skippable, but needed for FRIENDS and multiplayer; changed at most once a day) and your
//     PICTURE (a squad ink face, or your own photo cut to a circle, 128px, 20KB at most)
//   - a heartbeat every 15s while the game's open (and on screen) says what you're doing and brings back your friends,
//     requests and notifications. If the live server hasn't got friends yet (or there's no internet), the FRIENDS button
//     says SOON, there's no prompt and no bell, and nothing else changes
//   - the title's FRIENDS button (how many online), FRIENDS in the room's top bar, ADD FRIEND and pictures on the room's
//     cards (the lobby's "hi" carries fc/fu/fp: hiInfo / fromHi), RECENT PLAYERS (the last 20, rs_recent)
//   - the BELL (#fr-bell): friend requests, invites and "accepted" go in its list (ACCEPT / DECLINE / JOIN there), with
//     an unread count; never a pop-up. Top left on the menus; in a game it finds a free spot by the pause button (or under
//     the eat meter), so it sits on nothing. In a headset: a banner and a JOIN tile in the pause menu
// window.RSFriends: { code(), state, open(view), hb(), join(room), add(u), askName(mode), hiInfo(), fromHi(p, m), placeBell(), api(body), picSrc(pic, id, c) }
// Tests skip the username prompt with sessionStorage rs_nouname (lib/game.mjs newPage({ uname: false }), the default).
import { RELAY, devicePid } from './net.js';

const I = (n) => (window.Icons ? window.Icons.svg(n) : '');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ID_RE = /^[A-HJ-NP-Z2-9]{6}$/, UN_RE = /^[A-Za-z0-9_]{3,16}$/;
const FACES = ['aidan', 'aidanw', 'alfie', 'ben', 'chloe', 'connor', 'dylan', 'ethan', 'harry', 'ian', 'joe', 'lewis', 'noah', 'oliver', 'ronnie', 'tommy'];
const PLACES = { pub: 'the Oysterfleet', garden: "Lewis's", shop: 'Lidl', restaurant: 'La Grande Portion', bedroom: "Ronnie's bedroom", grid: 'the test grid', cage: 'the Astro', bowl: 'the Salad Bowl' };
const MODES = { fives: 'Kick About', salad: 'Rocket League', trolley: 'Race a Mate', nights: '5 Nights', everyone: 'The Whole Squad', sweep: 'Supermarket Sweep', bbq: "Ian's Barbecue", date: 'Date Night', eatoff: 'Eat-Off', bulkoff: 'Eat-Off', bulkoff2: 'Eat-Off', bulkoffr: 'Ranked Eat-Off', runpub: 'Run the Pub', runpub1: 'Run the Pub', runpub3: 'Run the Pub', imposter: 'Imposter', imposter2: 'Imposter', boss: 'Boss Fight', bossme: 'Boss Fight', prophunt: 'Prop Hunt', snd: 'Search & Destroy', gungame: 'Gun Game', roam: 'Free Roam', roam0: 'Free Roam' };
const placeName = (p) => PLACES[p] || '';
const ago = (t, now) => { const s = Math.max(0, (now - t) / 1000); return !t ? 'a while ago' : s < 90 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + 'h ago' : Math.round(s / 86400) + 'd ago'; };
const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const noName = () => { try { return sessionStorage.getItem('rs_nouname') === '1'; } catch (e) { return false; } };
const base = () => { let r = RELAY; try { r = window.__relay || new URLSearchParams(location.search).get('relay') || RELAY; } catch (e) {} return r.replace(/^ws/, 'http').replace(/\/$/, ''); };
const newKey = () => { const a = 'abcdefghijklmnopqrstuvwxyz0123456789', b = new Uint8Array(24); crypto.getRandomValues(b); return Array.from(b, x => a[x % 36]).join(''); };
const myKey = () => { let k = LS.get('rs_fk', ''); if (!/^[a-z0-9]{20,40}$/.test(k)) { k = newKey(); LS.set('rs_fk', k); } return k; };
const myChar = () => LS.get('rs_mp_char', 'ronnie') || 'ronnie';

const S = { avail: null, id: LS.get('rs_fcode', ''), me: { u: LS.get('rs_uname', ''), pic: LS.get('rs_mypic', ''), next: 0 }, friends: [], inq: [], out: [], bl: [], now: Date.now() };
async function call(body) {
  try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
    const r = await fetch(base() + '/fr', { method: 'POST', body: JSON.stringify({ ...body, k: myKey() }), headers: { 'content-type': 'text/plain' }, signal: ctl.signal });
    let j = null; try { j = await r.json(); } catch (e) {} clearTimeout(t);      // (after the words, not just the headers: a signal that went in between left a board on "Loading" for good)
    if (j && (j.ok || j.error)) { S.avail = true; return j; }
    if (S.avail == null || r.status === 404 || r.ok) S.avail = false;      // (the live server without friends answers its plain OK page)
    return null;
  } catch (e) { return null; }
}
const errText = (j) => (j && j.error ? j.error.replace(/^./, c => c.toUpperCase()) + '.' : S.avail === false ? 'Friends are coming soon.' : "Couldn't reach the server. Try again.");

// ---- pictures: 'ink:<face>' (a squad ink face) or 'up:<n>' (their own photo, fetched once, kept for this visit)
const picCache = new Map(); let picWant = new Set(), picT = 0;
try { const mine = JSON.parse(LS.get('rs_mypicimg', 'null')); if (mine && mine.id) picCache.set(mine.id, mine); } catch (e) {}
// (every face there is, yours first: fetched before the panel's opened, js/lobbyui.js picList)
const faces = () => [...new Set([picSrc(S.me.pic, S.id, 'ronnie'), ...FACES.map(f => picSrc('ink:' + f))])].filter(u => u.startsWith('./'));
function picSrc(pic, id, c) {
  if (typeof pic === 'string' && pic.startsWith('ink:') && FACES.includes(pic.slice(4))) return `./assets/portraits/ink/${pic.slice(4)}.webp${window.FACE_V || ''}`;
  if (typeof pic === 'string' && /^up:\d{1,6}$/.test(pic) && ID_RE.test(id || '')) { const h = picCache.get(id); if (h && h.v === pic) return h.img; picWant.add(id); clearTimeout(picT); picT = setTimeout(fetchPics, 50); }
  return `./assets/portraits/ink/${FACES.includes(c) ? c : 'ronnie'}.webp${window.FACE_V || ''}`;
}
async function fetchPics() { const ids = [...picWant].slice(0, 12); picWant = new Set([...picWant].slice(12)); if (!ids.length) return;
  const j = await call({ a: 'pics', ids }); if (j && j.pics) { let any = false; for (const [id, p] of Object.entries(j.pics)) if (p && typeof p.img === 'string' && /^data:image\/(webp|jpeg);base64,/.test(p.img)) { picCache.set(id, p); any = true; } if (any) { draw(true); try { window.dispatchEvent(new Event('rs-pics')); } catch (e) {} } }
  if (picWant.size) picT = setTimeout(fetchPics, 200); }
const avatar = (p, cls = '') => `<img decoding="sync" class="av ${cls}" src="${esc(picSrc(p.pic, p.id, p.c))}" alt="">`;

// ---- what you're doing (for your friends' lists)
let SEL = null; if (window.ronnieMenu && window.ronnieMenu.then) window.ronnieMenu.then(s => { SEL = s; }).catch(() => {});
const inGame = () => { const st = document.getElementById('start'); return !!(st && st.classList.contains('gone')); };
function doing() {
  const menus = !inGame(), n = (window.ronnieMP && window.ronnieMP.net) || (window.RS && window.RS.net), inRoom = !!(n && n.connected && n.code && n.status === 'on');
  const full = inRoom && (n.players ? n.players.size + 1 : 1) >= (n.max || 20), locked = !!(window.ronnieMP && window.ronnieMP.locked);
  const d = window.RS && window.RS.director, mode = !menus && d ? (d.fullMode || d.mode || '') : '';
  return { s: menus ? (inRoom ? 'room' : 'menu') : 'game', room: inRoom ? n.code : '', open: inRoom && !full && !locked, mode: String(mode || '').slice(0, 16), place: !menus && (window.__crashSel || SEL) ? String((window.__crashSel || SEL).place || '').slice(0, 16) : '' };      // (__crashSel: the game picked last, menu.js; one page plays game after game, 2.31.261)
}
const statusText = (f) => {
  if (!f.on) return 'Offline · seen ' + ago(f.seen, S.now);
  if (f.s === 'game') return 'Playing ' + (MODES[f.mode] || 'a game') + (placeName(f.place) ? ' at ' + placeName(f.place) : '') + (f.room ? ' · room ' + f.room : '');
  if (f.s === 'room') return 'In a room' + (f.room ? ' (' + f.room + ')' : ' (full)');
  return 'Online · on the menus';
};
const nm = (p) => p.u || 'New player';

// ---- notifications (the bell): requests (live from the server), invites (5 min) and "accepted" (3 days), on this device
const NOTE_KEEP = { inv: 300000, acc: 3 * 86400000 };
function notesStored() { try { const r = JSON.parse(LS.get('rs_notes', '[]')); return Array.isArray(r) ? r.filter(n => n && NOTE_KEEP[n.k] && Date.now() - n.at < NOTE_KEEP[n.k]) : []; } catch (e) { return []; } }
const saveNotes = (l) => LS.set('rs_notes', JSON.stringify(l.slice(0, 30)));
const noteKey = (n) => n.k + ':' + n.id + ':' + (n.k === 'req' ? '' : n.at);
function notes() { return [...S.inq.map(p => ({ k: 'req', ...p, at: p.at || 0 })), ...notesStored()].sort((a, b) => b.at - a.at); }
function seenSet() { try { return new Set(JSON.parse(LS.get('rs_notes_seen', '[]'))); } catch (e) { return new Set(); } }
function unread() { const s = seenSet(); return notes().filter(n => !s.has(noteKey(n))).length; }
function markRead() { LS.set('rs_notes_seen', JSON.stringify(notes().map(noteKey).slice(0, 80))); }
function addNotes(list) {
  let l = notesStored(), fresh = false;
  for (const v of list) { if (!v || !ID_RE.test(v.id || '')) continue; const n = { k: v.k, id: v.id, u: String(v.u || '').slice(0, 16), c: String(v.c || '').slice(0, 12), pic: String(v.pic || '').slice(0, 20), at: +v.at || Date.now() };
    if (v.k === 'inv') { if (!/^[A-Z0-9]{4}$/.test(v.room || '')) continue; n.room = v.room; n.place = String(v.place || '').slice(0, 16); n.mode = String(v.mode || '').slice(0, 16); }
    if (l.some(x => noteKey(x) === noteKey(n))) continue; l.unshift(n); fresh = true;
    if (n.k === 'inv') vrInvite(n); }
  if (fresh) { saveNotes(l); pulse(); }
}
const dropNote = (key) => saveNotes(notesStored().filter(n => noteKey(n) !== key));

// SIGNING IN: the username is all it takes (the owner, 2026-12-24: it's only a joke game). A name that's new is made; one that's
// there already is whoever typed it, on this device too, with all their things: friends, picture, stats, scores, trophies and
// camos. They come with a key of their own (nk), so the account that was signed in here before still opens with its own key
// (its backup) or its name. A server from before this says 'taken', as it did
async function signIn(u) {
  u = String(u || '').trim(); if (S.me.u && window.RSProgress) await Promise.race([window.RSProgress.push(), new Promise(r => setTimeout(r, 4000))]);      // (what the last one's done here goes with them first)
  const nk = newKey(), was = S.me.u, j = await call({ a: 'name', u, nk }); if (!j || j.error || !j.u) return j;
  if (j.back) {
    LS.set('rs_fk', nk); LS.set('rs_facewant', ''); LS.set('rs_mypic', j.pic || ''); faceTried = false; if (was) { LS.set('rs_notes', '[]'); LS.set('rs_notes_seen', '[]'); LS.set('rs_recnew', '[]'); }
    S.id = j.id; S.me = { u: j.u, pic: j.pic || '', next: 0 }; S.friends = []; S.inq = []; S.out = []; S.bl = [];
    const c = FACES.includes(j.c) ? j.c : ''; if (c && c !== myChar()) { LS.set('rs_mp_char', c); try { window.MenuCore.setChar(c); } catch (e) {} }      // (who they play as)
  }
  S.me.u = j.u; LS.set('rs_fcode', j.id); LS.set('rs_uname', j.u); LS.set('rs_uname_want', ''); LS.set('rs_uname_asked', '1');
  try { const n = window.ronnieMP.net; if (n && n.connected) window.ronnieMP.sayHi(); } catch (e) {}      // (the room they're in, if they are)
  if (window.RSProgress) window.RSProgress.push(); return j;
}
// what the sign says to somebody it knows
const HELLO = ["Your stool's still warm.", 'The usual?', "Everything's where you left it.", 'Ronnie saved you nothing.'];
const hello = (u) => `Welcome back, ${u}! ${HELLO[[...u.toLowerCase()].reduce((a, c) => a + c.charCodeAt(0), 0) % HELLO.length]}`;

// the new menus (lobbyui.js) ask for a name themselves, when PLAY is pressed. Nobody's kept out if the server can't be reached:
// the name they typed is used, and asked for again on the next heartbeat that gets through
const lobUI = () => document.documentElement.classList.contains('lob') && !document.body.classList.contains('hero-vr');
const needName = () => !S.me.u && !LS.get('rs_uname', '') && !noName();
let wanting = false;
async function wantName() { const w = LS.get('rs_uname_want', ''); if (!w || S.me.u || noName() || wanting) return; wanting = true;
  const j = await signIn(w); if (j && j.u && !j.error) { if (j.back && window.RSUI) window.RSUI.notify(hello(j.u), { cls: 'system', key: 'hello' }); draw(); if (j.back) setTimeout(hb, 50); } else if (j) { LS.set('rs_uname', ''); LS.set('rs_uname_want', ''); if (!inGame()) askName('need'); } wanting = false; }

// ---- the heartbeat
let hbT = 0, lastHb = 0, firstAsked = false;
// a squad face the server doesn't know yet (someone new, before the server's updated: it says 'bad'): kept on this device,
// shown here and to the room you're in, and asked for again once a visit until the server takes it
let faceTried = false;
async function keepFace() {
  const w = LS.get('rs_facewant', ''); if (!FACES.includes(w)) return;
  if (S.me.pic !== 'ink:' + w && !faceTried) { faceTried = true; const j = await call({ a: 'face', f: w }); if (j && j.ok) S.me.pic = j.pic; }
  if (S.me.pic === 'ink:' + w) LS.set('rs_facewant', ''); else S.me.pic = 'ink:' + w;
  LS.set('rs_mypic', S.me.pic);
}
async function hb() {
  clearTimeout(hbT); if (document.hidden) { hbT = setTimeout(hb, 15000); return; }
  lastHb = Date.now(); const before = S.inq.map(p => p.id).join();
  const k0 = myKey(), j = await call({ a: 'hb', c: myChar(), pid: devicePid(), ...doing() }); if (myKey() !== k0) return hb();      // (signed in as somebody else meanwhile: that answer was the last one's)
  if (j && j.ok) { S.id = j.id; LS.set('rs_fcode', j.id); S.rec = !!j.rec; S.recV = Number(j.rec) || 0; S.kit = Number(j.kit) || 0; LS.set('rs_srvin', j.in ? '1' : ''); S.me = j.me || S.me; if (S.me.u || !(noName() || LS.get('rs_uname_want', ''))) LS.set('rs_uname', S.me.u || '');      // (tests, which skip the prompt, set rs_uname themselves: a server with no name for them doesn't wipe it)
    LS.set('rs_mypic', S.me.pic || '');
    S.friends = j.friends || []; S.inq = j.inq || []; S.out = j.out || []; S.bl = j.bl || []; S.now = j.now || Date.now();
    addNotes([...(j.inv || []).map(v => ({ k: 'inv', id: v.f, ...v })), ...(j.nt || []).map(v => ({ ...v, k: 'acc' }))]); await keepFace();
    if (S.inq.map(p => p.id).join() !== before && S.inq.length) pulse();
    wantName();
    if (!lobUI() && !firstAsked && !S.me.u && !noName() && !inGame() && LS.get('rs_uname_asked', '') !== '1') { firstAsked = true; setTimeout(() => askName('first'), 600); } }
  hbT = setTimeout(hb, S.avail === false ? 120000 : 15000);
  draw();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastHb > 5000) hb(); });

// ---- recent players: everyone you were in a room with
function recent() { try { const r = JSON.parse(LS.get('rs_recent', '[]')); return Array.isArray(r) ? r.filter(x => x && ID_RE.test(x.id || '')) : []; } catch (e) { return []; } }
function noteRoom() {
  const n = (window.ronnieMP && window.ronnieMP.net) || (window.RS && window.RS.net); if (!n || !n.players || !n.players.size) return;
  let r = recent(), changed = false;
  for (const p of n.players.values()) { if (!p || !p.fc || p.fc === S.id || !p.fu) continue;
    const old = r.find(x => x.id === p.fc), e = { id: p.fc, u: p.fu, c: String(p.char || 'ronnie').slice(0, 12), pic: p.fp || '', at: Date.now() };
    if (old && old.u === e.u && old.pic === e.pic && Date.now() - old.at < 600000) continue;
    r = [e, ...r.filter(x => x.id !== p.fc)].slice(0, 20); changed = true; }
  if (changed) LS.set('rs_recent', JSON.stringify(r));
}
// (the lobby's "hi": your id, username and picture; and theirs, checked)
const hiInfo = () => (S.avail && S.id && S.me.u ? { fc: S.id, fu: S.me.u, fp: S.me.pic || '' } : {});
function fromHi(p, m) { if (!p || !m) return; if (typeof m.fc === 'string' && ID_RE.test(m.fc)) p.fc = m.fc; if (typeof m.fu === 'string' && UN_RE.test(m.fu)) p.fu = m.fu;
  if (typeof m.fp === 'string' && /^(ink:[a-z]{2,8}|up:\d{1,6})$/.test(m.fp)) p.fp = m.fp; }

// ---- actions
const rel = (id) => S.friends.some(f => f.id === id) ? 'friend' : S.out.some(f => f.id === id) ? 'asked' : S.inq.some(f => f.id === id) ? 'asksyou' : S.bl.some(f => f.id === id) ? 'blocked' : '';
async function act(a, id, extra) { const j = await call({ a, id, ...(extra || {}) }); if (!j || j.error) { say(errText(j)); return j; } await hb(); return j; }
async function add(u, id) {
  if (!S.me.u) { askName('need'); return; }
  if (!id) { u = String(u || '').trim().replace(/^@/, ''); if (!UN_RE.test(u)) { say('Usernames are 3 to 16 letters, numbers or _.'); return; } if (u.toLowerCase() === (S.me.u || '').toLowerCase()) { say("That's you!"); return; } }
  const j = await call(id ? { a: 'add', id } : { a: 'add', u }); if (!j || j.error) { say(errText(j)); return; }
  say(j.friends ? "You're friends now!" : j.already ? "You're already friends." : 'Friend request sent.'); await hb();
}
function join(room) {
  if (!/^[A-Z0-9]{4}$/.test(room || '')) return;
  const n = window.ronnieMP && window.ronnieMP.net; if (n && n.code === room && n.connected) { say("You're already in that room."); return; }
  try { localStorage.removeItem('rs_mp_last'); } catch (e) {}
  close(); closeNotes();
  // (on this page: out of any game or room, then who you're playing as, then in (menu.js __menuJoin). It used to load the
  // page again with ?join=, 2.31.261)
  if (window.__menuJoin) { window.__menuJoin(room); return; }
  const q = new URLSearchParams(location.search), keep = new URLSearchParams(); for (const k of ['relay', 'x']) if (q.get(k)) keep.set(k, q.get(k)); keep.set('join', room);
  location.href = location.pathname + '?' + keep.toString();
}

// ---- the look
const CSS = `
/* (2.31.388: the menus' look, index.html's tokens: a pop-up box, a 22px cream heading, outlined buttons, the brass one for the main
   thing, chips for the tabs; it had a brighter blue of its own) */
.frm { position: fixed; inset: 0; z-index: 85; background: var(--m-scrim, rgba(4,8,30,0.9)); display: flex; align-items: center; justify-content: center; padding: max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom)); box-sizing: border-box; }
.frm .box { width: min(560px, 100%); max-height: 100%; display: flex; flex-direction: column; background: var(--pop-bg, #101a5c); border: var(--m-edge-box, 3px solid #f0b440); border-radius: var(--m-r-box, 20px); box-shadow: var(--pop-shadow, 0 10px 40px rgba(0,0,0,0.6)), 0 0 40px rgba(240,180,64,0.10); overflow: hidden; color: var(--m-cream, #fff); font: 700 14px Arial, sans-serif; }
.frm h2 { min-height: 48px; margin: 6px 0 2px; text-align: center; font: 900 var(--m-fs-head, 24px)/1.15 "Arial Black", Arial, sans-serif; letter-spacing: var(--m-ls-head, 0); color: var(--m-cream, #f0b440); text-shadow: var(--m-head-glow, none); display: flex; align-items: center; justify-content: center; gap: 8px; }
.frm h2 svg { width: 24px; height: 24px; color: var(--m-brass, #f0b440); }
.frm .meCard { display: grid; grid-template-columns: 48px 1fr auto; gap: 8px; align-items: center; margin: 4px 10px; padding: 8px; border-radius: var(--m-r-card, 14px); background: var(--m-card, rgba(255,255,255,0.07)); border: var(--m-edge-hair, 0); }
.frm .meCard button.pk { padding: 0; border: 0; background: none; min-height: 0; position: relative; width: 48px; height: 48px; overflow: visible; } .frm .meCard .pk small { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); font: 900 8px Arial; background: var(--m-brass, #f0b440); color: var(--m-ink, #111); border-radius: 6px; padding: 1px 4px; }
.frm img.av { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; background: #222; border: 2px solid #f0b440; display: block; }
.frm .meCard .who { min-width: 0; } .frm .meCard .who b { display: block; font: 900 17px Arial, sans-serif; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--m-cream, #a8d08d); } .frm .meCard .who small { color: var(--m-cream2, #c9d3ff); font: 600 12px/1.3 Arial, sans-serif; }
.frm button { font: 900 13px Arial, sans-serif; padding: 8px 10px; border-radius: var(--m-r-btn, 12px); border: var(--m-edge-line, 2px solid #5b7cff); background: var(--m-fill, #1c2a7a); color: var(--m-cream, #fff); cursor: pointer; min-height: 38px; }
.frm button.go { background: var(--m-brass-grad, #f0b440); color: var(--m-ink, #111); border-color: transparent; box-shadow: 0 3px 0 var(--m-brass-sh, #111); } .frm button.bad { border-color: rgba(255,138,138,0.8); color: #ffd0d0; } .frm button.on { background: var(--m-brass-grad, #f0b440); color: var(--m-ink, #111); border-color: var(--m-brass, #111); box-shadow: 0 3px 0 var(--m-brass-sh, #111); }
.frm button:disabled { filter: var(--m-off, none); opacity: 1; cursor: default; }      /* (dimmed, not see-through: the owner, 2.31.119) */
.frm .addRow { display: flex; gap: 6px; margin: 4px 10px 0; } .frm input { flex: 1; min-width: 0; font: 800 17px Arial, sans-serif; padding: 8px 10px; border-radius: var(--m-r-chip, 12px); border: var(--m-edge-line, 2px solid #5b7cff); background: rgba(6,10,34,0.9); color: var(--m-cream, #fff); } .frm input::placeholder { color: var(--m-cream2, #c9d3ff); opacity: 0.8; }
.frm .found { margin: 4px 10px 0; } .frm .found:empty { display: none; }
.frm .tabs { display: flex; gap: 4px; padding: 6px 10px 4px; } .frm .tabs button { flex: 1; padding: 7px 2px; font-size: var(--m-fs-cap, 11px); min-width: 0; border-radius: var(--m-r-chip, 12px); border: var(--m-edge-chip, 2px solid #5b7cff); color: var(--m-cream2, #fff); } .frm .tabs button.on { color: var(--m-ink, #111); border-color: var(--m-brass, #111); }
.frm .list { flex: 1; overflow-y: auto; padding: 0 10px 6px; min-height: 110px; }
.frm .row { display: grid; grid-template-columns: 44px 1fr auto; gap: 8px; align-items: center; padding: 6px; margin: 5px 0; border-radius: var(--m-r-chip, 12px); background: var(--m-card, rgba(255,255,255,0.06)); border: var(--m-edge-hair, 0); }
.frm .row .nm { min-width: 0; } .frm .row .nm b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; }
.frm .row .nm small { display: block; color: var(--m-cream2, #c9d3ff); font: 600 12px/1.25 Arial, sans-serif; }
.frm .row .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #777; margin-right: 5px; vertical-align: 1px; } .frm .row.on .dot { background: #5be37a; } .frm .row.game .dot { background: #f0b440; }
.frm .row .bt { display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; max-width: 150px; } .frm .row .bt button { padding: 6px 8px; font-size: 11px; min-height: 34px; }
.frm .row .more { grid-column: 1 / -1; display: flex; gap: 6px; justify-content: flex-end; }
.frm .none { text-align: center; color: var(--m-cream2, #c9d3ff); padding: 20px 8px; line-height: 1.4; }
.frm .fr-msg { min-height: 1.3em; text-align: center; color: var(--m-brass, #a8d08d); font-size: 13px; padding: 2px 10px; }
.frm .foot { display: flex; gap: 6px; padding: 4px 10px 10px; } .frm .foot button { flex: 1; font-size: 15px; padding: 10px; }
.frm .bk { margin: 6px 0; padding: 10px; border-radius: var(--m-r-card, 12px); background: var(--m-card, rgba(255,255,255,0.06)); border: var(--m-edge-hair, 0); line-height: 1.4; } .frm .bk > b { color: var(--m-brass, #fff); letter-spacing: 1px; } .frm textarea { width: 100%; box-sizing: border-box; font: 700 13px "Courier New", monospace; background: rgba(6,10,34,0.9); color: var(--m-cream, #fff); border: var(--m-edge-line, 2px solid #5b7cff); border-radius: var(--m-r-chip, 10px); padding: 6px; resize: none; }
.frm .two { display: flex; gap: 6px; margin-top: 6px; } .frm .two button { flex: 1; }
.frm .faces { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 6px; } .frm .faces button { padding: 3px; min-height: 0; border-radius: 50%; aspect-ratio: 1; } .frm .faces button.on { border-color: var(--m-brass, #f0b440); background: var(--m-brass, #f0b440); } .frm .faces img { width: 100%; height: 100%; border-radius: 50%; display: block; object-fit: cover; }
.frm .rules { color: var(--m-cream2, #c9d3ff); font: 600 12px/1.3 Arial, sans-serif; margin: 2px 2px 0; } .frm .avail { min-height: 1.3em; font-size: 13px; margin: 4px 2px; } .frm .avail.ok { color: #5be37a; } .frm .avail.no { color: #ff9b9b; }
@media (max-height: 520px) { .frm h2 { min-height: 36px; margin: 4px 0 2px; font-size: 18px; } .frm h2 svg { width: 22px; height: 22px; } .frm .meCard { margin: 2px 10px; padding: 4px 8px; } .frm .meCard .who small { display: none; } .frm .list { min-height: 60px; } .frm .tabs { padding: 4px 10px 2px; } .frm .foot { padding: 2px 10px 6px; } .frm .foot button { padding: 6px; } .frm .fr-msg { min-height: 0; } }
#fr-uname .box { width: min(400px, 100%); padding: 0 14px 14px; box-sizing: border-box; } #fr-uname p { color: var(--m-cream2, #dfe5ff); line-height: 1.4; margin: 4px 0 10px; text-align: center; }
#fr-open { position: absolute; top: max(12px, env(safe-area-inset-top)); right: calc(max(12px, env(safe-area-inset-right)) + 108px); width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; padding: 0; border: 2px solid rgba(240,180,64,.55); background: rgba(6,10,34,.55); cursor: pointer; z-index: 2; }
#fr-open svg { width: 28px; height: 28px; } #fr-open .n { position: absolute; bottom: -6px; right: -6px; min-width: 20px; height: 20px; box-sizing: border-box; padding: 0 5px; border-radius: 10px; background: #5be37a; color: #111; font: 900 12px/16px Arial, sans-serif; border: 2px solid #111; } #fr-open .n[hidden] { display: none; }
#fr-open .soon { position: absolute; bottom: -9px; left: 50%; transform: translateX(-50%); white-space: nowrap; font: 900 8px Arial, sans-serif; color: #111; background: #c9d3ff; border-radius: 6px; padding: 1px 4px; }
#fr-bell { position: fixed; left: 12px; top: 12px; z-index: 60; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; padding: 0; border: 2px solid rgba(240,180,64,.55); background: rgba(6,10,34,.55); cursor: pointer; }
#fr-bell[hidden] { display: none; } #fr-bell svg { width: 24px; height: 24px; }
#fr-bell .n { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; box-sizing: border-box; padding: 0 4px; border-radius: 9px; background: #ff3b3b; color: #fff; font: 900 11px/14px Arial, sans-serif; border: 2px solid #fff; } #fr-bell .n[hidden] { display: none; }
#fr-bell.pulse { animation: frbell 0.5s ease-in-out 3; } @keyframes frbell { 50% { transform: scale(1.18) rotate(-12deg); } }
#fr-notes { position: fixed; z-index: 86; width: min(330px, calc(100vw - 16px)); max-height: min(420px, 70vh); overflow-y: auto; box-sizing: border-box; padding: 8px; border-radius: var(--m-r-card, 16px); background: var(--pop-bg, #101a5c); border: var(--m-edge-box, 3px solid #f0b440); box-shadow: var(--pop-shadow, 0 10px 30px rgba(0,0,0,0.6)); color: var(--m-cream, #fff); font: 700 13px Arial, sans-serif; }
#fr-notes h3 svg { width: 20px; height: 20px; vertical-align: -4px; } #fr-notes h3 { margin: 2px 4px 6px; font: 900 12px "Arial Black", Arial, sans-serif; letter-spacing: var(--m-ls-cap, 0); color: var(--m-brass, #f0b440); } #fr-notes .row { display: grid; grid-template-columns: 38px 1fr; gap: 4px 8px; align-items: center; padding: 6px; margin: 4px 0; border-radius: var(--m-r-chip, 12px); background: var(--m-card, rgba(255,255,255,0.07)); border: var(--m-edge-hair, 0); }
#fr-notes img.av { width: 38px; height: 38px; border-radius: 50%; object-fit: cover; border: 2px solid #f0b440; background: #222; } #fr-notes .bt { grid-column: 1 / -1; display: flex; gap: 6px; } #fr-notes .bt button { flex: 1; }
#fr-notes button { font: 900 12px Arial, sans-serif; padding: 7px 8px; border-radius: 10px; border: 2px solid #5b7cff; background: #1c2a7a; color: #fff; cursor: pointer; } #fr-notes button.go { background: #f0b440; color: #111; border-color: #111; }
#fr-notes .none { color: #c9d3ff; text-align: center; padding: 14px 6px; } #fr-notes small { color: #c9d3ff; display: block; }
.rp .fradd { font: 900 10px Arial, sans-serif; padding: 4px 6px; border-radius: 9px; border: 2px solid #a8d08d; background: rgba(168,208,141,0.15); color: #d8f0c8; cursor: pointer; max-width: 100%; margin-top: 2px; white-space: nowrap; }
@media (max-width: 480px) { .rp .fradd { font-size: 9px; padding: 4px 3px; } } @media (max-width: 380px) { .rp .fradd { white-space: normal; line-height: 1.1; } }      /* (four cards across a phone: + ADD FRIEND ran 4px over its button) */
.rp .fradd:disabled { border-color: rgba(255,255,255,0.3); background: none; color: #c9d3ff; cursor: default; }
#room-friends svg { width: 22px; height: 22px; }
#room-tools:has(#room-friends) { flex: 1 1 auto; min-width: 0; justify-content: flex-end; gap: 4px; }
#room-tools:has(#room-friends) button { min-width: 0; flex: 0 1 52px; padding: 4px 2px; }
#room-tools:has(#room-friends) button small { font-size: 8.5px; letter-spacing: 0; }
`;
function ensureCss() { if (document.getElementById('fr-css')) return; const s = document.createElement('style'); s.id = 'fr-css'; s.textContent = CSS; document.head.appendChild(s); }

// ---- the FRIENDS panel
let el = null, view = 'friends', msgT = 0, openMore = '', found = [], findT = 0;
function say(t) { const m = document.querySelector('.frm .fr-msg'); if (m) { m.textContent = t; clearTimeout(msgT); msgT = setTimeout(() => { m.textContent = ''; }, 5000); } }
function open(v) {
  ensureCss(); if (S.avail === true && !S.me.u && !noName() && v !== 'profile') { askName('need', () => open(v)); return; }
  view = v || view; if (el) el.remove(); closeNotes();
  el = document.createElement('div'); el.id = 'fr-modal'; el.className = 'frm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Friends');
  el.addEventListener('click', onClick); el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'fr-find') add(e.target.value); });
  el.addEventListener('input', (e) => { if (e.target.id !== 'fr-find') return; clearTimeout(findT); const q = e.target.value.trim();
    findT = setTimeout(async () => { if (q.length < 3) { found = []; draw(true); return; } const j = await call({ a: 'find', q }); found = (j && j.found) || []; draw(true); }, 300); });
  el.addEventListener('change', (e) => { if (e.target.id === 'fr-file' && e.target.files && e.target.files[0]) upload(e.target.files[0]); });
  document.body.appendChild(el); found = []; draw(true); hb();
}
function close() { if (el) el.remove(); el = null; }
function row(p, kind) {
  const f = kind === 'friend' ? p : null, cls = f ? (f.on ? (f.s === 'game' ? 'on game' : 'on') : '') : '';
  let sub = '', bt = '';
  if (kind === 'friend') { sub = `<span class="dot"></span>${esc(statusText(f))}`; const inRoom = !!doing().room;
    bt = `<button class="go" data-join="${esc(f.room)}" ${f.on && f.room ? '' : 'disabled'} aria-label="Join ${esc(nm(f))}">JOIN</button><button data-inv="${f.id}" ${f.on && inRoom ? '' : 'disabled'} title="${inRoom ? '' : 'Host or join a room first'}">INVITE</button><button data-more="${f.id}" aria-label="More">···</button>`; }
  else if (kind === 'inq') { sub = 'Wants to be your friend'; bt = `<button class="go" data-acc="${p.id}">ACCEPT</button><button data-dec="${p.id}">DECLINE</button><button class="bad" data-blk="${p.id}">BLOCK</button>`; }
  else if (kind === 'out') { sub = 'Request sent · waiting'; bt = `<button data-can="${p.id}">CANCEL</button>`; }
  else if (kind === 'recent' || kind === 'found') { const k = rel(p.id); sub = kind === 'recent' ? 'Played together ' + ago(p.at, Date.now()) : 'Found';
    bt = k === 'friend' ? '<button disabled>FRIENDS</button>' : k === 'asked' ? '<button disabled>ASKED</button>' : k === 'asksyou' ? `<button class="go" data-acc="${p.id}">ACCEPT</button>` : k === 'blocked' ? '<button disabled>BLOCKED</button>' : `<button class="go" data-addid="${p.id}">ADD FRIEND</button>`; }
  else if (kind === 'bl') { sub = 'Blocked'; bt = `<button data-unb="${p.id}">UNBLOCK</button>`; }
  const more = f && openMore === f.id ? `<div class="more"><button class="bad" data-rem="${f.id}">REMOVE FRIEND</button><button class="bad" data-blk="${f.id}">BLOCK</button></div>` : '';
  return `<div class="row ${cls}" data-id="${esc(p.id)}">${avatar(p)}<div class="nm"><b>${esc(nm(p))}</b><small>${sub}</small></div><div class="bt">${bt}</div>${more}</div>`;
}
function profileHtml() {
  const cur = S.me.pic || '', next = S.me.next && S.me.next > Date.now() ? 'You can change it again ' + new Date(S.me.next).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + '.' : 'You can change it once a day.';
  return `<div class="bk"><b>USERNAME</b><div class="rules">${S.me.u ? esc('@' + S.me.u) + ' · ' + next : 'Not picked yet.'}</div><div class="two"><button data-uname="1">${S.me.u ? 'CHANGE USERNAME' : 'PICK A USERNAME'}</button></div></div>
    <div class="bk"><b>YOUR PICTURE</b><div class="rules">A squad face, or your own photo (cut to a circle, kept small).</div>
    <div class="faces">${FACES.map(f => `<button data-face="${f}" class="${cur === 'ink:' + f ? 'on' : ''}" aria-label="${f}"><img decoding="sync" src="./assets/portraits/ink/${f}.webp${window.FACE_V || ''}" alt=""></button>`).join('')}</div>
    <div class="two"><button class="go" data-upl="1">UPLOAD A PHOTO</button></div><input type="file" id="fr-file" accept="image/*" hidden></div>
    <div class="bk"><b>A NEW PHONE?</b><div class="rules">Type the same username on it and everything's there: your mates, scores, trophies and camos. No password, so be nice. This code does the same job, if you'd rather keep one.</div>
    <textarea id="fr-bk-out" rows="2" readonly>RSF-${myKey()}</textarea><div class="two"><button data-bkcopy="1">COPY BACKUP</button></div>
    <textarea id="fr-bk-in" rows="2" placeholder="Paste an old backup (RSF-...)" style="margin-top:6px"></textarea><div class="two"><button data-bkrest="1">RESTORE</button></div></div>`;
}
function draw(force) {
  drawBtn(); drawBell(); decorateLobby(); if (notesEl) drawNotes();
  try { dispatchEvent(new CustomEvent('rs-friends')); } catch (e) {}      // (the new lobby's bell, friends row and ADD FRIEND buttons: lobbyui.js)
  if (!el) return;
  const on = S.friends.filter(f => f.on).length, soon = S.avail === false;
  const order = [...S.friends].sort((a, b) => (b.on - a.on) || ((b.s === 'game') - (a.s === 'game')) || (b.seen - a.seen) || nm(a).localeCompare(nm(b)));
  let list = '';
  if (soon) list = `<div class="none"><b>FRIENDS ARE COMING SOON</b><br>The server is getting them shortly. Everything else works as normal.</div>`;
  else if (view === 'friends') list = order.map(f => row(f, 'friend')).join('') || `<div class="none">No friends yet. Search for a mate's username above, tap ADD FRIEND on someone in a room, or look in RECENT.</div>`;
  else if (view === 'req') list = (S.inq.map(p => row(p, 'inq')).join('') + S.out.map(p => row(p, 'out')).join('')) || '<div class="none">No requests right now.</div>';
  else if (view === 'recent') list = recent().map(p => row(p, 'recent')).join('') || '<div class="none">Nobody yet. Everyone you play with in a room shows up here.</div>';
  else if (view === 'bl') list = S.bl.map(p => row(p, 'bl')).join('') || '<div class="none">You haven\'t blocked anyone.</div>';
  else if (view === 'profile') list = profileHtml();
  const nIn = S.inq.length, meP = { id: S.id, pic: S.me.pic, c: myChar() };
  const html = `<div class="box"><h2>${I('people')}FRIENDS</h2>
    <div class="meCard"><button class="pk" data-view="profile" aria-label="Change your picture">${avatar(meP)}<small>EDIT</small></button><div class="who"><b>${S.me.u ? esc('@' + S.me.u) : 'No username yet'}</b><small>${S.me.u ? 'Your username: your mates search for it' : 'Pick one so your mates can find you'}</small></div><div><button data-view="profile">PROFILE</button></div></div>
    ${view === 'profile' ? '' : `<div class="addRow"><input id="fr-find" maxlength="16" placeholder="Find a username" autocomplete="off" autocapitalize="off" spellcheck="false" ${soon ? 'disabled' : ''}><button class="go" data-addin="1" ${soon ? 'disabled' : ''}>ADD</button></div>
    <div class="found">${found.map(p => row(p, 'found')).join('')}</div>
    <div class="tabs">${[['friends', `FRIENDS${S.friends.length ? ' (' + on + ' ON)' : ''}`], ['req', `REQUESTS${nIn ? ' (' + nIn + ')' : ''}`], ['recent', 'RECENT'], ['bl', 'BLOCKED']].map(([k, t]) => `<button data-view="${k}" class="${view === k ? 'on' : ''}">${t}</button>`).join('')}</div>`}
    <div class="list">${list}</div><div class="fr-msg"></div>
    <div class="foot">${view === 'profile' ? '<button data-view="friends">BACK</button>' : ''}<button class="go" data-close="1">CLOSE</button></div></div>`;
  if (!force && el._html === html) return;
  const inp = el.querySelector('#fr-find'), keep = inp ? inp.value : '', foc = document.activeElement && document.activeElement.id, msg = el.querySelector('.fr-msg'), mt = msg ? msg.textContent : '', ls = el.querySelector('.list'), sc = ls ? ls.scrollTop : 0;
  const bkIn = el.querySelector('#fr-bk-in'), bkv = bkIn ? bkIn.value : '';
  el._html = html; el.innerHTML = html;
  const i2 = el.querySelector('#fr-find'); if (i2) { i2.value = keep; if (foc === 'fr-find') i2.focus(); }
  const b2 = el.querySelector('#fr-bk-in'); if (b2) b2.value = bkv;
  el.querySelector('.fr-msg').textContent = mt; el.querySelector('.list').scrollTop = sc;
}
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); say(ok); } catch (e) { say('Copy this: ' + t); } }
async function onClick(e) {
  if (e.target === el) { close(); return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.close) close();
  else if (d.view) { view = d.view; openMore = ''; draw(true); }
  else if (d.addin) add(el.querySelector('#fr-find').value);
  else if (d.addid) add('', d.addid);
  else if (d.acc) { const j = await act('accept', d.acc); if (j && j.ok) say("You're friends now!"); }
  else if (d.dec) act('decline', d.dec);
  else if (d.can) act('cancel', d.can);
  else if (d.blk) { openMore = ''; const j = await act('block', d.blk); if (j && j.ok) say('Blocked. They can\'t see you or ask again.'); }
  else if (d.unb) act('unblock', d.unb);
  else if (d.rem) { openMore = ''; const j = await act('remove', d.rem); if (j && j.ok) say('Removed.'); }
  else if (d.more) { openMore = openMore === d.more ? '' : d.more; draw(true); }
  else if (d.join) join(d.join);
  else if (d.inv) { const j = await act('invite', d.inv); if (j && j.ok) say('Invite sent!'); }
  else if (d.uname) askName('change', () => draw(true));
  else if (d.face) { const j = await call({ a: 'face', f: d.face }), later = j && j.error === 'bad' && FACES.includes(d.face); if (!j || (j.error && !later)) say(errText(j)); else { LS.set('rs_facewant', later ? d.face : ''); faceTried = later; S.me.pic = later ? 'ink:' + d.face : j.pic; say('Picture changed.'); await hb(); draw(true); } }
  else if (d.upl) el.querySelector('#fr-file').click();
  else if (d.bkcopy) copy('RSF-' + myKey(), 'Backup copied. Keep it safe!');
  else if (d.bkrest) { const v = (el.querySelector('#fr-bk-in').value || '').trim(), m = v.match(/^RSF-([a-z0-9]{20,40})$/);
    if (!m) { say('That isn\'t a backup. It starts RSF-'); return; }
    LS.set('rs_fk', m[1]); LS.set('rs_fcode', ''); LS.set('rs_facewant', ''); S.id = ''; S.me = { u: '', pic: '' }; S.friends = []; S.inq = []; S.out = []; S.bl = [];
    await hb(); say(S.me.u ? 'Restored! You\'re @' + S.me.u + '.' : "Restored. It'll connect when the server's reachable."); draw(true); }
}
// your own photo: cut to a circle, 128px, webp (jpeg where a browser can't make webp), squeezed under 20KB
async function shrinkPhoto(file) {
  if (!file || !/^image\//.test(file.type) || file.size > 25e6) throw new Error('not a picture');
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), s = Math.min(img.naturalWidth, img.naturalHeight);
    g.fillStyle = '#101a5c'; g.fillRect(0, 0, 128, 128); g.save(); g.beginPath(); g.arc(64, 64, 64, 0, Math.PI * 2); g.clip();
    g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 128, 128); g.restore();
    for (const type of ['image/webp', 'image/jpeg']) for (const q of [0.82, 0.7, 0.55, 0.4, 0.3]) { const d = c.toDataURL(type, q); if (!d.startsWith('data:' + type)) break; if (d.length * 0.75 < 19500) return d; }
    throw new Error('too big');
  } finally { URL.revokeObjectURL(url); }
}
async function upload(file) {
  say('Uploading…'); let d; try { d = await shrinkPhoto(file); } catch (e) { say("That picture didn't work. Try another."); return; }
  const j = await call({ a: 'setpic', img: d }); if (!j || j.error) { say(errText(j)); return; }
  LS.set('rs_facewant', ''); S.me.pic = j.pic; picCache.set(S.id, { v: j.pic, img: d }); LS.set('rs_mypicimg', JSON.stringify({ id: S.id, v: j.pic, img: d })); say('Picture changed.'); await hb(); draw(true);
}

// ---- the USERNAME prompt: first time the game opens (LATER skips it, once), before FRIENDS or multiplayer, or a change
let unEl = null;
function askName(mode = 'first', then) {
  ensureCss(); if (unEl) unEl.remove();
  unEl = document.createElement('div'); unEl.id = 'fr-uname'; unEl.className = 'frm'; unEl.setAttribute('role', 'dialog'); unEl.setAttribute('aria-label', 'Pick a username');
  const title = mode === 'change' ? 'CHANGE YOUR USERNAME' : 'PICK A USERNAME', why = mode === 'need' ? 'You need a username to play with mates and add friends.' : mode === 'change' ? 'A new one renames you (once a day). One that\'s yours already signs you in as that.' : 'Your mates find you by it. Been here before? Type the same one, on any phone, and all your things are there.';
  const sign = lobUI(), typed = () => unEl && unEl.querySelector('#fr-un-in').value.trim();
  if (sign) unEl.classList.add('sg');      // (the new menus: a pub sign on two chains drops down, with your name going up on it as you type. css/lobby.css)
  unEl.innerHTML = sign ? `<div class="sgn"><i class="chn"></i><i class="chn r"></i><div class="brd">${mode === 'first' ? '' : '<button type="button" class="sx" data-later="1" aria-label="Close">&times;</button>'}<div class="arms" aria-hidden="true"><small>THE</small><b></b><small>ARMS</small></div>
    <label for="fr-un-in">${title}</label><input type="text" id="fr-un-in" maxlength="16" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Username" value="${esc(mode === 'change' ? S.me.u : '')}">
    <div class="avail" id="fr-un-av" aria-live="polite">${mode === 'change' ? 'A new name renames you (once a day). One you had before signs you in as that.' : "Been here before? Type the same name. New? 3 to 16 letters, numbers or underscores, not your full name."}</div><button type="button" class="sgo" data-save="1" disabled>${mode === 'change' ? 'CHANGE IT' : "THAT'S ME"}</button></div></div>` : `<div class="box"><h2>${I('person')}${title}</h2><p>${why}</p>
    <input id="fr-un-in" maxlength="16" placeholder="e.g. big_ron_99" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(mode === 'change' ? S.me.u : '')}">
    <div class="rules">3 to 16 letters, numbers or _ · keep it friendly</div><div class="avail" id="fr-un-av"></div>
    <div class="two"><button data-later="1">${mode === 'first' ? 'LATER' : 'CANCEL'}</button><button class="go" data-save="1" disabled>${mode === 'change' ? 'CHANGE' : "THAT'S ME"}</button></div><div class="fr-msg"></div></div>`;
  document.body.appendChild(unEl);
  const arms = () => { const b = sign && unEl && unEl.querySelector('.arms b'); if (!b) return; const v = typed(); b.textContent = v || 'YOUR NAME'; b.classList.toggle('no', !v); b.style.fontSize = '34px'; const w = b.scrollWidth; if (w > 268) b.style.fontSize = Math.floor(34 * 268 / w) + 'px'; }; arms();
  const shut = (f) => { const e = unEl; unEl = null; if (!e) return f && f(); if (!sign) { e.remove(); return f && f(); } e.classList.add('up'); setTimeout(() => e.remove(), 400); if (f) setTimeout(f, 240); };      // (the sign's pulled back up)
  const SAVE = unEl.querySelector('[data-save]').textContent, inp = unEl.querySelector('#fr-un-in'), av = unEl.querySelector('#fr-un-av'), go = unEl.querySelector('[data-save]'); let t = 0, seq = 0;
  const check = async () => { const u = inp.value.trim(), my = ++seq; go.disabled = true;
    if (!u) { av.textContent = ''; return; } if (!UN_RE.test(u)) { av.className = 'avail no'; av.textContent = u.length < 3 ? 'At least 3 characters' : 'Only letters, numbers and _'; return; }
    if (u === S.me.u) { av.className = 'avail ok'; av.textContent = "That's your name now"; return; }
    av.className = 'avail'; av.textContent = 'Checking…'; const j = await call({ a: 'check', u, in: 1 }); if (my !== seq) return; go.textContent = SAVE;
    if (j && j.ok && j.back) { av.className = 'avail ok'; av.textContent = hello(j.u); if (mode === 'change') go.textContent = 'SIGN IN'; go.disabled = false; }
    else if (j && j.ok) { av.className = 'avail ok'; av.textContent = sign ? 'That one is free' : '@' + u + ' is free!'; go.disabled = false; } else if (sign && !j && mode === 'first') { av.className = 'avail'; av.textContent = "Can't check it just now. You can still go in."; go.disabled = false; } else { av.className = 'avail no'; av.textContent = errText(j); } };
  inp.addEventListener('input', () => { inp.value = inp.value.replace(/[^A-Za-z0-9_]/g, '').slice(0, 16); arms(); clearTimeout(t); t = setTimeout(check, 350); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !go.disabled) go.click(); });
  unEl.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.later) { if (mode === 'first') LS.set('rs_uname_asked', '1'); shut(); return; }
    if (b.dataset.save) { b.disabled = true; const j = await signIn(inp.value);
      if (sign && !j && mode === 'first') { const w = inp.value.trim(); LS.set('rs_uname', w); LS.set('rs_uname_want', w); LS.set('rs_uname_asked', '1'); inp.blur(); shut(then); return; }
      if (!j || j.error) { av.className = 'avail no'; av.textContent = errText(j); return; }
      if (sign) { inp.blur(); hb(); shut(then); return; } unEl.remove(); unEl = null; await hb(); if (then) then(); } });
  if (mode === 'change' && S.me.next > Date.now()) { av.className = 'avail no'; av.textContent = 'You can change it again ' + new Date(S.me.next).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + '.'; }
  setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 100);
  if (sign) { const vv = window.visualViewport, e = unEl, fit = () => { if (!e.isConnected) { if (vv) vv.removeEventListener('resize', fit); removeEventListener('resize', fit); return; }      // (as low as the middle, up just enough for the phone's keyboard, and smaller only if it has to be)
      const h = vv ? vv.height : innerHeight, z = Math.min(innerHeight < 480 || h < 360 ? Math.max(0.62, (h - 12) / 364) : Math.min(1.25, innerHeight / 760), innerWidth / 356, 1.25), sg = e.querySelector('.sgn'); sg.style.scale = z.toFixed(3); sg.style.translate = `0 ${Math.round((vv ? vv.offsetTop : 0) + h / 2 - innerHeight / 2)}px`; }; fit(); if (vv) vv.addEventListener('resize', fit); addEventListener('resize', fit); }
}
// (multiplayer needs a username: HOST / JOIN / the WITH MATES button wait for one; never when friends aren't switched on)
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#pick-multi, #mp-host2, #mp-join2'); if (!b || S.avail !== true || S.me.u || noName()) return;
  e.preventDefault(); e.stopImmediatePropagation(); askName('need', () => b.click());
}, true);

// ---- the title's FRIENDS button, and one in the room's top bar
function drawBtn() {
  const title = document.querySelector('.screen[data-s="title"]');
  let b = document.getElementById('fr-open');
  if (title && !b) { ensureCss(); b = document.createElement('button'); b.id = 'fr-open'; b.type = 'button'; b.setAttribute('aria-label', 'Friends'); b.title = 'Friends';
    b.innerHTML = `${I('people')}<span class="n" hidden></span>`; b.addEventListener('click', () => open('friends'));
    const lb = document.getElementById('lb-open'); if (lb) lb.after(b); else title.prepend(b); }
  if (b) { const n = b.querySelector('.n'), on = S.friends.filter(f => f.on).length;
    let soon = b.querySelector('.soon'); if (S.avail === false && !soon) { soon = document.createElement('span'); soon.className = 'soon'; soon.textContent = 'SOON'; b.appendChild(soon); } else if (S.avail !== false && soon) soon.remove();
    n.hidden = S.avail === false || !on; n.textContent = on; b.setAttribute('aria-label', `Friends: ${on} online`); }
  const tools = document.getElementById('room-tools');
  if (tools && !document.getElementById('room-friends')) { const r = document.createElement('button'); r.id = 'room-friends'; r.type = 'button'; r.setAttribute('aria-label', 'Friends');
    r.innerHTML = `<span>${I('people')}</span><small>FRIENDS</small>`; r.addEventListener('click', () => open('friends'));
    const sh = document.getElementById('room-copy'); if (sh) sh.after(r); else tools.appendChild(r); }
}

// ---- the BELL and its list
let bell = null, notesEl = null, placeT = 0;
function drawBell() {
  const want = S.avail === true && atHome() && !(window.RS && window.RS.renderer && window.RS.renderer.xr && window.RS.renderer.xr.isPresenting);
  if (!bell) { if (!want) return; ensureCss(); bell = document.createElement('button'); bell.id = 'fr-bell'; bell.type = 'button'; bell.innerHTML = `${I('bell')}<span class="n" hidden></span>`;
    bell.addEventListener('click', (e) => { e.stopPropagation(); if (notesEl) closeNotes(); else openNotes(); }); document.body.appendChild(bell); placeBell(); }
  bell.hidden = !want; const u = unread(), n = bell.querySelector('.n'); n.hidden = !u; n.textContent = u > 9 ? '9+' : u;
  bell.setAttribute('aria-label', `Notifications: ${u} new`);
}
function pulse() { if (!bell) drawBell(); if (!bell) return; bell.classList.remove('pulse'); void bell.offsetWidth; bell.classList.add('pulse'); drawBell(); }
// (the bell shows on the HOME screen (the title page) only: not on any other menu page, not while loading, not in a game.
// Notifications still arrive and count: the badge on the home bell tells the player when they're back. Fixed top-left corner.)
const atHome = () => { const st = document.getElementById('start'), t = st && st.querySelector('.screen[data-s="title"]'), ls = document.getElementById('loadscreen'), bt = document.getElementById('boot');
  return !!(st && !(bt && !bt.classList.contains('done')) && !st.classList.contains('gone') && t && t.classList.contains('on') && !(ls && ls.classList.contains('on'))); };
function placeBell() { clearTimeout(placeT); if (bell) { bell.hidden = !(S.avail === true && atHome() && !(window.RS && window.RS.renderer && window.RS.renderer.xr && window.RS.renderer.xr.isPresenting)); if (bell.hidden && !(bellAt && lobUI())) closeNotes(); else if (notesEl) posNotes(); } placeT = setTimeout(placeBell, 400); }
addEventListener('resize', () => { if (bell) placeBell(); });
addEventListener('rs-screen', () => { if (bell) placeBell(); else drawBell(); });      // (a menu page was opened: menu.js show(); or the first load's done. Made now if it wasn't yet: the server can answer before the first load's finished, and the bell didn't come up till the next check, a quarter of a minute later)
function openNotes() { ensureCss(); notesEl = document.createElement('div'); notesEl.id = 'fr-notes'; notesEl.setAttribute('role', 'dialog'); notesEl.setAttribute('aria-label', 'Notifications');
  notesEl.addEventListener('click', onNote); document.body.appendChild(notesEl); drawNotes(); posNotes(); markRead(); drawBell(); hb(); }
function closeNotes() { if (notesEl) notesEl.remove(); notesEl = null; bellAt = null; }
// (the lobby's own bell, lobbyui.js: the same list, under that button)
let bellAt = null; const toggleNotes = (b) => { if (notesEl) { closeNotes(); return; } bellAt = b; openNotes(); };
document.addEventListener('pointerdown', (e) => { if (notesEl && !e.target.closest('#fr-notes, #fr-bell, #lob [data-a="bell"]')) closeNotes(); }, true);
function posNotes() { if (bellAt && !bellAt.isConnected) bellAt = document.querySelector('#lob [data-a="bell"]'); const at = bellAt || bell; if (!notesEl || !at) return; const r = at.getBoundingClientRect(), w = notesEl.offsetWidth, h = notesEl.offsetHeight;
  notesEl.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + 'px';
  notesEl.style.top = Math.round(r.bottom + 8 + h < innerHeight ? r.bottom + 8 : Math.max(8, r.top - 8 - h)) + 'px'; }
function drawNotes() {
  const l = notes(), html = `<h3>${I('bell')} NOTIFICATIONS</h3>` + (l.map(n => {
    const who = `<b>${esc(nm(n))}</b>`;
    if (n.k === 'req') return `<div class="row">${avatar(n)}<div>${who} wants to be your friend<small>${ago(n.at, Date.now())}</small></div><div class="bt"><button class="go" data-acc="${n.id}">ACCEPT</button><button data-dec="${n.id}">DECLINE</button></div></div>`;
    if (n.k === 'inv') { const where = placeName(n.place) || 'room ' + n.room; return `<div class="row">${avatar(n)}<div>${who} wants you at <b>${esc(where)}</b>${n.mode && MODES[n.mode] ? ' (' + esc(MODES[n.mode]) + ')' : ''}<small>${ago(n.at, Date.now())}</small></div><div class="bt"><button class="go" data-join="${esc(n.room)}" data-key="${esc(noteKey(n))}">JOIN</button><button data-x="${esc(noteKey(n))}">NO THANKS</button></div></div>`; }
    return `<div class="row">${avatar(n)}<div>${who} accepted your friend request<small>${ago(n.at, Date.now())}</small></div><div class="bt"><button data-x="${esc(noteKey(n))}">OK</button></div></div>`;
  }).join('') || '<div class="none">Nothing new. Friend requests and invites show up here.</div>');
  if (notesEl._html !== html) { notesEl._html = html; notesEl.innerHTML = html; posNotes(); }
}
async function onNote(e) { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.acc) { await call({ a: 'accept', id: d.acc }); await hb(); } else if (d.dec) { await call({ a: 'decline', id: d.dec }); await hb(); }
  else if (d.join) { dropNote(d.key); closeNotes(); join(d.join); } else if (d.x) { dropNote(d.x); markRead(); draw(); } }

// ---- an invite in a headset (the page isn't seen there): a banner, and JOIN in the pause menu
let vrPending = null;
function vrInvite(n) {
  const vr = window.RS && window.RS.renderer && window.RS.renderer.xr && window.RS.renderer.xr.isPresenting; if (!vr) return;
  vrPending = n; try { window.RS.showBanner && window.RS.showBanner(String(nm(n)).toUpperCase() + ' INVITES YOU', 'Pause (Y) to JOIN them'); } catch (e) {}
  const grid = document.querySelector('#pause .pgrid'); if (!grid) return; let t = document.getElementById('pause-frinv');
  if (!t) { t = document.createElement('button'); t.id = 'pause-frinv'; t.className = 'tile ink'; t.style.gridColumn = '1/-1'; t.dataset.ic = 'invite'; grid.prepend(t);
    t.addEventListener('click', () => { const r = vrPending && vrPending.room; if (vrPending) dropNote(noteKey(vrPending)); vrPending = null; t.remove(); if (r) join(r); }); }
  t.textContent = 'JOIN ' + String(nm(n)).toUpperCase() + ' (ROOM ' + n.room + ')';
  setTimeout(() => { if (vrPending === n) { vrPending = null; t.remove(); } }, NOTE_KEEP.inv);
}

// ---- the room's cards: their picture, and ADD FRIEND (their game sent its id and username in its "hi")
function decorateLobby() {
  const box = document.getElementById('room-players'), n = window.ronnieMP && window.ronnieMP.net; if (!box || !n) return;
  ensureCss();
  for (const card of box.querySelectorAll('.rp[data-pid]')) { const pid = card.dataset.pid; if (!pid) continue;
    const p = (n.players && n.players.get(pid)) || [...(n.players || new Map()).values()].find(x => String(x.id) === pid), fc = p && p.fc && p.fu ? p.fc : '';
    const img = card.querySelector(':scope > img'); if (img && p && p.fp) { const s = picSrc(p.fp, p.fc, p.char); if (img.getAttribute('src') !== s) img.setAttribute('src', s); }
    let b = card.querySelector('.fradd');
    if (!fc || S.avail !== true) { if (b) b.remove(); continue; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'fradd'; card.appendChild(b); }
    const k = rel(fc), txt = k === 'friend' ? 'FRIENDS' : k === 'asked' ? 'ASKED' : k === 'asksyou' ? 'ACCEPT' : k === 'blocked' ? 'BLOCKED' : '+ ADD FRIEND';
    if (b.textContent !== txt) b.textContent = txt; b.disabled = k === 'friend' || k === 'asked' || k === 'blocked'; b.dataset.fc = fc; b.dataset.k = k; }
  // (your own card: your picture)
  const mine = box.querySelector('.rp[data-pid=""] > img'); if (mine && S.me.pic) { const s = picSrc(S.me.pic, S.id, myChar()); if (mine.getAttribute('src') !== s) mine.setAttribute('src', s); }
  noteRoom();
}
document.addEventListener('click', async (e) => { const b = e.target.closest && e.target.closest('.rp .fradd'); if (!b || b.disabled) return; e.stopPropagation();
  if (!S.me.u) { askName('need'); return; }
  b.disabled = true; b.textContent = '…'; const fc = b.dataset.fc;
  if (b.dataset.k === 'asksyou') await call({ a: 'accept', id: fc }); else await call({ a: 'add', id: fc });
  await hb(); }, true);

// ---- settings: USERNAME, PICTURE & BACKUP
function settingsBtn() {
  const slot = document.getElementById('set-you'); if (!slot || document.getElementById('set-friends')) return;
  const b = document.createElement('button'); b.id = 'set-friends'; b.type = 'button';
  if (slot) { b.className = 'set-row set-go'; b.innerHTML = '<span class="set-lab" data-ic="multi"><b>Username, picture and backup</b><small>Your name, your face, your account</small></span><i class="set-ch" aria-hidden="true"></i>'; }      // (a row of Settings' list)
  else { b.className = 'midbtn'; b.dataset.ic = 'multi'; b.textContent = 'USERNAME, PICTURE & BACKUP'; }
  b.addEventListener('click', () => { const x = document.getElementById('set-close'); if (x) x.click(); open('profile'); }); slot.append(b);
}

window.RSFriends = { faces, rel, needName, bell: toggleNotes, code: () => S.id || '', state: S, open, close, hb, join, add, askName, hiInfo, fromHi, placeBell, notes, unread, shrinkPhoto,
  api: (body) => call(body), picSrc };      // (api, picSrc: the leaderboards' PLAYER STATS, leaderboard.js)
drawBtn(); settingsBtn();
{ const box = document.getElementById('room-players'); if (box) new MutationObserver(() => decorateLobby()).observe(box, { childList: true }); }
setTimeout(hb, 300);
