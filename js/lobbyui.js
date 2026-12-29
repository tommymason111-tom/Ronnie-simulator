// THE NEW HOME SCREEN AND LOBBY (the owner's design, 2026-12-22): the title is only the name of the game, Ronnie's 3D head
// with food round him, and PLAY. PLAY drops a pub sign to ask your username (friends.js askName), then you go in through his
// mouth and come out in the lobby: everyone in the room stood in the street of the place picked, up to ten at a time, with
// GAMES, SQUAD (the locker), MATES, SCORES and your PROFILE a tap away.
//
// It's a layer (#lob) on top of the old menu screens, which are still there and still do the work: rooms, picks, starting
// a game (menu.js). It reads and drives them through window.MenuCore and nothing else. menu.js tells it what's happening
// with events: rs-screen (which old screen is on), rs-lobby (someone came, went, got ready...), rs-chat, rs-status, rs-jig (someone's
// emote), rs-locks; friends.js with rs-friends and rs-pics.
//   old screen -> page here: title, how -> none (the old page shows) | players, ready, room -> home | place, mode -> games |
//   squad -> squad | mp -> room (MATES) | mpchar -> home, with YOUR CHARACTER open and JOIN ROOM on it
// Off in a headset (its panel draws the old screens), while VR is switched on (html.vr-on) and with sessionStorage rs_oldmenu = '1' (the tests of the old screens).
// Everybody's their 3D model in here, always: there's no drawn one to pick (the drawn faces are for scores, profiles and loading
// screens). Where names, bubbles and notices go: js/lobbyfit.js. The look: css/lobby.css. Pictures: js/lobbydata.js, assets/home. Tests: tests/newlobby.test.mjs
(function () {
  'use strict';
  const C = window.MenuCore, D = window.LobbyData, root = document.documentElement;
  if (!C || !D || !root.classList.contains('lob')) return;
  const { ICON, HT, GAMES } = D, FIT = window.LobbyFit, mp = C.mp;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const u = (k) => `./assets/home/${k}.webp`, F = () => window.RSFriends;
  const face = (id) => `./assets/portraits/${id === 'aidan' ? 'aidano' : id}.webp${window.FACE_V || ''}`;
  const wide = (id) => face(id).replace('portraits/', 'portraits/wide/');      // (the same head, with shoulders to either side: for the tiles, which are wider than they're tall)
  // (the pictures in assets/home/icons.webp, in its order: tools/home/icons.mjs. The rest are the line drawings)
  const PIC = ['house', 'dice', 'people', 'chat', 'trophy', 'swap', 'hudEmote', 'map', 'bell', 'friends', 'gear', 'speaker', 'plus', 'crown'];
  const ic = (n) => { const i = PIC.indexOf(n); return i < 0 ? `<span class="ico" aria-hidden="true">${ICON[n] || ICON.star}</span>` : `<span class="ico pic" style="--i:${i}" aria-hidden="true"></span>`; };
  const SQ = D.SQ.map(([id, n, c, t, l, e]) => ({ id, n, c, t, l, e })), SO = Object.fromEntries(SQ.map(s => [s.id, s]));
  const plName = (id) => (C.PLACES.find(p => p.id === id) || {}).name || '', gm = (id) => C.MODES.find(m => m.id === id) || C.MODES[0], gmName = (id) => C.plain(gm(id).name), gmNow = (mode) => (mode === 'gungame' ? 'GUN GAME' : gmName(C.cardOf(mode)));      // (GUN GAME: its own name, on Search & Destroy's card)
  const num = (v) => Number(v || 0).toLocaleString('en-GB');
  // (a name that may have to go onto two lines: it breaks where its words do, big_dave_1987 and GuestyMcGuest, before anywhere else)
  const brk = (n) => String(n).split(/(?<=_)|(?<=\p{Ll})(?=\p{Lu})|(?<=\p{L})(?=\d)/u).map(esc).join('<wbr>');

  const MOD = {};      // (the pages with files of their own, js/camopage.js and js/trophypage.js, once they're here)
  // S: what's showing. pg the page, ov the pop-up, dance the emotes tray's open
  const S = { pg: '', ov: null, dance: false, who: C.char(), emo: false, spun: false, sure: '', flt: 'all', pick: null, want: null, tab: 'eatoff', join: '', w: 390, h: 844, z: 1, wide: false, low: false, on: false, iris: false, nw: false, plc: '', swap: 0, cut: 0, seen: new Set(), chatN: 0, draft: '' };
  const whole = (h) => h.replace(/<img (?![^>]*decoding)/g, '<img decoding="sync" ');      // (a page's pictures are unpacked with it, never a frame after)
  const lob = document.createElement('div'); lob.id = 'lob'; lob.hidden = true;
  lob.innerHTML = '<div id="lob-pg"></div><div id="lob-ov"></div>'; document.body.appendChild(lob);
  const pgs = $('#lob-pg'), ovs = $('#lob-ov');
  // Settings sat inside the title's page, which isn't showing here, and HOW TO PLAY and MEET THE SQUAD go back to the lobby.
  // In the headset's home (body.hero-vr), and wherever VR is switched on (html.vr-on: ENTER VR is on the old title), it's all put
  // back: the old pages show, title and all
  const setBox = $('#settings'), setHome = setBox && setBox.parentNode, setNext = setBox && setBox.nextSibling, backs = $$('.screen[data-s="how"] .backbtn[data-go="title"], .screen[data-s="squad"] .backbtn[data-go="title"]');
  let vr = null; const headset = () => { const v = document.body.classList.contains('hero-vr') || root.classList.contains('vr-on'); if (v === vr) return false; vr = v; root.classList.toggle('lob', !v);
    if (setBox) { if (v) setHome.insertBefore(setBox, setNext && setNext.parentNode === setHome ? setNext : null); else document.body.appendChild(setBox); } backs.forEach(b => { b.dataset.go = v ? 'title' : 'players'; }); return true; };
  headset();

  // ---------------------------------------------------------------- who's here
  const net = () => (mp.net && mp.net.connected ? mp.net : null), inRoom = () => !!mp.net, boss = () => C.amHost();
  // (rivals.js: what's between you two, on their card)
  const grudge = (p) => { const r = !p.you && p.fc && window.RSRivals && window.RSRivals.one(p.fc); return r ? `<br><span class="rv">You ${r.you}, them ${r.them}</span>` : ''; };
  const sigH = (id) => { try { return mp.net && window.RSSig ? window.RSSig.html(mp.net, id) : ''; } catch (e) { return ''; } };      // (signal bars, signal.js)
  const colOf = (id) => { try { return (window.RSPcol && mp.net && window.RSPcol.pcolOf(mp.net, id)) || ''; } catch (e) { return ''; } };
  const me = () => ({ id: 'me', n: C.nameOf(), f: C.char(), r: !!mp.ready, host: boss(), you: 1, col: colOf('me') });
  const known = (c) => (SO[c] ? c : c === 'aidano' ? 'aidan' : 'ronnie');
  const all = () => [me(), ...(mp.net ? [...mp.net.players.values()].map(p => ({ id: String(p.id), n: String(p.name || 'Someone').slice(0, 16), f: known(p.char), r: !!p.ready, host: !!p.host, col: colOf(p.id), fc: p.fc, fu: p.fu, fp: p.fp })) : [])];
  const myName = () => { const n = LS.get('rs_uname', '').trim(); return n || 'You'; };
  const slotsFor = (n) => n <= 4 ? 4 : n <= 6 ? 6 : n <= 8 ? 8 : 10;

  // ---------------------------------------------------------------- sizes: the page is drawn at a phone's size (about 390 across)
  // and scaled to the screen. wide: a computer or a tablet on its side; low: a phone on its side
  const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(probe);
  const typing = () => { const a = document.activeElement; return !!(a && /INPUT|TEXTAREA/.test(a.tagName) && lob.contains(a)); };
  function size(first) {
    if (!first && typing()) return;      // (the keyboard coming up isn't a new screen size)
    const W = innerWidth, H = innerHeight, low = W > H * 1.05 && H < 520;
    const z = low ? Math.max(0.85, Math.min(1.25, H / 390)) : W >= 372 && W <= 440 ? Math.min(1, H / 560) : Math.min(W / 390, H / 640, Math.max(1.5, H / 760));
    const w = Math.round(W / z), h = Math.round(H / z), cs = getComputedStyle(probe), px = (k) => (parseFloat(cs[k]) || 0) / z;
    const ins = [px('paddingTop'), px('paddingRight'), px('paddingBottom'), px('paddingLeft')], same = w === S.w && h === S.h && z === S.z && S.ins && ins.join() === S.ins.join();
    Object.assign(S, { w, h, z, low, wide: w >= 700, ins }); S.st = Math.max(0, ins[0]); S.sb = Math.max(0, ins[2] - 10);
    lob.style.cssText = `width:${w}px;height:${h}px;${z === 1 ? '' : `transform:scale(${z});`}--st:${S.st}px;--sb:${S.sb}px;--sl:${ins[3]}px;--sr:${ins[1]}px`;
    lob.classList.toggle('wide', S.wide); lob.classList.toggle('low', low); lob.classList.toggle('tab', !S.wide && w > 460); lob.classList.toggle('short', short());
    if (!same) { if (van) van.skip(); else untown(); } if (S.on && S.pg && (!same || first)) draw(0, 1);
  }
  let sizeT = 0; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(size, 80); });
  addEventListener('focusout', (e) => { if (lob.contains(e.target)) setTimeout(() => size(), 150); });

  const NAV = () => (S.wide ? 0 : 72) + S.sb, DECK = 84;
  // the lobby's own sizes: the logo (px tall), where it starts, and the floor (up from the bottom)
  // (a short screen: the buttons stay up beside the sign, which is as big as fits between them. Under it they'd be over people's faces with four in)
  const short = () => !S.wide && !S.low && S.h < 790;
  const hometop = () => { const px = S.low ? 27 : S.wide ? 56 : Math.max(46, Math.min(63, 58 + (S.h - 749) * 0.055, short() ? (S.w - 168) / 4.32 : 99)); return { px, lh: px * 1.62, top: S.low ? 8 : (S.wide ? 16 : 60) + S.st, fl: S.wide ? (S.low ? 64 : DECK) + 32 + S.sb : NAV() + DECK + 28 }; };
  // (the top of the row along the bottom: the game and PLAY)
  const decktop = () => S.h - S.sb - (S.low ? 9 + 64 : (S.wide ? 12 : 82) + DECK);
  // THE LOCKER'S (the owner's pick of 29 December 2026), up from the bottom: PLAY AS; ONE line, of the squad or of the emotes, always as tall; the four buttons; the name; and the person stood in all
  // that's left, in the middle, whoever's before and after them faded at the sides. Wide: PLAY AS is at the end of the buttons. A phone on its side: the name's on the left and the buttons are on the right.
  // All from the bottom of the page: ln, bt, nm the line, the buttons and the name (and how tall: lh, bh), feet where they're stood; sh: the floor they're on (the pictures of people are 2.06 m tall, and
  // start 4.5 cm under it). p: pixels to a metre
  const FLR = 46, geo = () => { const low = S.low, sm = S.h < 790, b = (low ? 9 : 12) + S.sb, lh = low ? 60 : sm ? 78 : 88, bh = low ? 54 : sm ? 52 : 60, ln = S.wide ? b : b + 61, bt = ln + lh + (sm ? 8 : 10), nm = bt + bh + 5, feet = low ? ln + lh + 26 : nm + (sm ? 52 : 56), sh = S.h - feet + FLR;
    return { b, ln, lh, bt, bh, nm, feet, sh, cx: S.w / 2, p: Math.min(S.wide ? 290 : 238, (S.h - feet - (low ? 12 : 62 + S.st)) / 1.93) }; };

  // ---------------------------------------------------------------- bits of page
  // the game's own logo: letters stacked on brass, with a bite out of the O. px: how tall RONNIE's letters are
  const logo = (px, top) => `<div class="lgo" role="img" aria-label="Ronnie Simulator" style="top:${top}px;font-size:${px}px;--u:${(px / 75).toFixed(4)}px">${['RONNIE', 'SIMULATOR'].map((w, k) => `<span class="l${k + 1}" aria-hidden="true">${[...w].map((c, q) => `<i${eatenAs(q + k * 6)}>${c}</i>`).join('')}</span>`).join('')}</div>`;
  // (what's been eaten of the sign, a count for each of its fifteen letters: kept here, so the lobby being drawn again doesn't put it back. Further down: nibble)
  const EAT = Array(15).fill(0), BITES = [[[74, 22, 0.24], [88, 42, 0.18], [58, 8, 0.17], [22, 66, 0.27], [44, 84, 0.22], [12, 44, 0.16]], [[20, 20, 0.25], [8, 42, 0.17], [38, 8, 0.18], [80, 72, 0.26], [60, 88, 0.2], [92, 52, 0.15]], [[50, 10, 0.26], [28, 6, 0.16], [72, 10, 0.17], [16, 80, 0.23], [34, 92, 0.18], [86, 60, 0.18]], [[84, 78, 0.27], [66, 92, 0.18], [92, 56, 0.17], [14, 28, 0.22], [30, 12, 0.18], [6, 50, 0.14]]];
  const full = (q) => (q < 6 ? 2 : 1), biteOf = (q) => BITES[(q * 7 + 3) % 4].map(([x, y, e]) => `radial-gradient(circle at ${x}% ${y}%,#0000 ${e}em,#000 calc(${e}em + 1px))`).join(), eatenAs = (q) => (!EAT[q] ? '' : EAT[q] < full(q) ? ` class="bit" style="--m:${biteOf(q)}"` : ' class="ate"');
  const por = (k, src) => `<span class="por"><img src="${src || face(k)}" alt="" draggable="false"></span>`;
  // (the photo they uploaded, or a drawn face they picked. The server gives everyone the drawn face of who they play as until they pick one: their real face goes up instead)
  const picOf = (pic, id, c) => (F() && pic && pic !== 'ink:' + c && pic !== 'ink:' + (c === 'aidan' ? 'aidano' : c) ? F().picSrc(pic, id, c) : '');
  const porOf = (p) => por(p.f, p.you ? picOf(F() && F().state.me.pic, F() && F().state.id, p.f) : picOf(p.fp, p.fc, p.f));
  const rb = (i, a, l, x = '') => `<button type="button" class="rb" data-a="${a}" aria-label="${l}">${ic(i)}${x}</button>`;
  const cap = (b, t) => `<span class="rc">${b}<small aria-hidden="true">${t}</small></span>`;
  const badge = (n, id = '') => `<em${id ? ` id="${id}"` : ''}${n ? '' : ' hidden'}>${n > 9 && !id ? '9+' : n}</em>`;
  const hd = (t, x = '') => `<div class="hd">${rb('back', 'back', 'Back')}<h1>${t}</h1><span class="sp"></span>${x}</div>`;
  const seg = (a, o, v) => `<div class="seg">${o.map(([k, l]) => `<button type="button" data-a="${a}:${k}" class="cp ${k === v ? 'on' : ''}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>`;
  const unreadChat = () => (S.pg === 'room' ? 0 : Math.max(0, C.roomChat.filter(c => !c.sys).length - S.chatN));
  const nav = () => `<nav class="nav" aria-label="Pages">${[['home', 'house', 'HOME'], ['games', 'dice', 'GAMES'], ['squad', 'people', 'SQUAD'], ['room', 'chat', 'MATES'], ['scores', 'trophy', 'SCORES']].map(([p, i, t]) => `<button type="button" data-a="tab:${p}" class="${S.pg === p ? 'on' : ''}" ${S.pg === p ? 'aria-current="page"' : ''}>${ic(i)}${t}${p === 'room' ? badge(unreadChat(), 'lob-un') : p === 'scores' || p === 'squad' ? badge(fresh(p === 'squad')) : ''}</button>`).join('')}</nav>`;
  const wall = (t, b, x, foot) => `<div class="pg wall p-${S.pg}">${hd(t, x)}${b}${foot || ''}${nav()}</div>`;
  const moves = (s, a) => s.e.map((e, i) => `<button type="button" data-a="${a}:${i}"><i style="background-image:url(${u('t_' + s.id)});background-position:${i / 3 * 100}% 0"></i><span>${e}</span></button>`).join('');
  // (trophies, or camos, got since that page was last looked at: js/progress.js news)
  const fresh = (camo) => { try { return JSON.parse(localStorage.getItem('rs_recnew') || '[]').filter(x => x.includes(':') === !!camo).length; } catch (e) { return 0; } };
  const heads = (a, cur) => SQ.map(q => `<button type="button" class="${q.id === cur ? 'on' : ''}" style="--c:${q.c}" data-a="${a}:${q.id}" aria-label="${q.n}" aria-pressed="${q.id === cur}"><img src="${wide(q.id)}" alt="" decoding="sync" draggable="false"><b>${q.n}</b></button>`).join('');

  // ---------------------------------------------------------------- the games: which can be played here, by this many
  const placesOf = (cid) => C.places().filter(p => C.cardsFor(p.id, true).some(m => m.id === cid));
  const lockedGame = (cid) => { const P = placesOf(cid); return P.length > 0 && P.every(p => C.lockedCard(cid, p.id, C.room() || !!gm(cid).mp)); };
  const gamesHere = () => { const L = C.MODES.filter(m => placesOf(m.id).length).filter(m => S.flt === 'all' || (S.flt === 'solo' ? !m.mp || m.solo : S.flt === 'mates' ? C.pcount(m.id, true) !== '1' : placesOf(m.id).some(p => p.id === S.flt))); return [...L.filter(m => !lockedGame(m.id)), ...L.filter(m => lockedGame(m.id))]; };
  const picked = () => (inRoom() && !boss() ? mp.hostPick || null : C.pick()), forN = (cid) => { const n = C.pcount(cid, C.room() || !!gm(cid).mp); return n + (n === '1' ? ' player' : ' players'); };

  // ---------------------------------------------------------------- the pages
  // the street behind the lobby. Upright: [where the feet are down the picture, where the roof starts]; wide: how far down the feet are
  const UP = { pub: [796, 318], garden: [800, 290], shop: [790, 300], restaurant: [790, 300], cage: [796, 330], bowl: [796, 330] }, WD = { pub: 0.79, garden: 0.86, shop: 0.87, restaurant: 0.86, cage: 0.86, bowl: 0.86 };
  function street(pl) {
    const { top, lh, fl } = hometop(), W = S.w, H = S.h, LL = window.LobbyLife; let sky, st;
    if (S.wide) { const fy = WD[pl], k = Math.max(W / 1920, fl / (1200 * (1 - fy)) + 0.01), w = 1920 * k, h = 1200 * k; sky = `<img class="bg cover" src="${u('sk_' + pl)}" alt="">`; st = `<img class="bg str" src="${u('wd_' + pl)}" alt="" style="left:${(W - w) / 2}px;top:${H - fl - fy * h}px;width:${w}px;height:${h}px;transform-origin:50% ${fy * h}px">`; }
    else { const z = W / 390, [fy, roof] = UP[pl], y = H - fl - Math.max(712, Math.min(fy, (H - fl - top - lh * 0.86) / z + roof)) * z, bw = `top:${Math.min(y, 0)}px;left:0;width:${W}px;height:${844 * z}px`; sky = `<img class="bg" src="${u('sk_' + pl)}" alt="" style="${bw}">`; st = `<img class="bg str" src="${u('st_' + pl)}" alt="" style="${bw.replace(/^top:[^;]*/, `top:${y}px`)};transform-origin:50% ${H - fl - y}px">` + (LL ? LL.html(pl, bw.replace(/^top:[^;]*/, `top:${y}px`), W) : ''); if (LL) sky += LL.sky(W); }      // (and what moves in it: js/lobbylife.js)
    return `<div id="lob-bg" style="transform-origin:50% ${H - fl}px">${sky}<div class="rays" style="left:${W / 2 - 600}px;top:${top + lh / 2 - 600}px"></div>${st}</div><div class="dusk" style="height:${fl + 90}px"></div>`;
  }
  const sidePl = () => (picked() || C.pick()).place;
  const goalPl = () => (UP[sidePl()] ? sidePl() : 'pub'), streetPl = () => S.plc || (S.plc = goalPl());      // (goal: where the pick is. street: where everybody's stood, till they've walked there: roll(), below)
  function deck() {
    if (S.dance) return `<div class="deck dn4"><div class="mv">${moves(SO[C.char()], 'jig')}</div></div>`;
    const p = picked(), guest = inRoom() && !boss(), wait = C.waiting().length, id = p && C.cardOf(p.mode);
    const card = p ? `<button type="button" class="card mc ${S.nw ? 'new' : ''}" data-a="${guest ? 'guestpick' : 'tab:games'}" aria-label="${esc(C.plain(C.modeInfo(p.mode).name))}, ${plName(p.place)}.${guest ? ' The host picks the game' : ' Change game'}"><img src="${u('m_' + id)}" alt=""><i class="tg">${S.swap ? 'NEW GAME' : guest ? "HOST'S PICK" : 'CHANGE'}</i><b class="${gmNow(p.mode).length > 14 ? 'lg' : ''}">${gmNow(p.mode)}</b><small>${soft(plName(p.place))}</small></button>`
      : `<button type="button" class="card mc" data-a="guestpick"><b>THE GAME</b><small>The host is choosing</small></button>`;
    return `<div class="deck">${card}${guest ? `<button type="button" class="go play rdy ${mp.ready ? 'is' : ''}" data-a="ready" aria-pressed="${!!mp.ready}">${mp.ready ? `${ic('tick')}READY` : "I'M READY"}</button>` : `<button type="button" class="go play ${wait ? 'wait' : ''}" data-a="start">PLAY${wait ? `<small>WAITING FOR ${wait}</small>` : ''}</button>`}</div>`;
  }
  // (a place's name in small letters: The Oysterfleet)
  const soft = (t) => String(t).toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const rejoin = () => { const b = $('#rejoin-btn'); return b && !b.hidden && !inRoom() ? b.querySelector('b').textContent : ''; }, closed = () => $('#last-close');
  // (MAP's under EMOTE, clear of the pub's sign and of whoever's over your shoulder; with CLOSED up it's under CHARACTER: one more on the right would reach somebody's face)
  const mapB = () => cap(rb('map', 'town', 'Map. Change where you are'), 'MAP'), mapL = () => !S.wide && !S.low && !!closed();
  const sideL = () => `${cap(rb('swap', 'ov:chr', 'Change character'), 'CHARACTER')}${mapL() ? mapB() : ''}${rejoin() ? cap(rb('door' in ICON ? 'door' : 'key', 'rejoin', 'Back into room ' + rejoin()), 'REJOIN ' + esc(rejoin())) : ''}`;
  const sideR = () => `${cap(rb(S.dance ? 'back' : 'hudEmote', 'dance', S.dance ? 'Back to your character' : 'Emotes'), S.dance ? 'BACK' : 'EMOTE')}${mapL() ? '' : mapB()}${closed() ? cap(rb('receipt', 'ov:closed', 'The game closed last time. Details'), 'CLOSED') : ''}`;
  const X = {
    home() {
      const { px, lh, top } = hometop(), sdt = S.wide || S.low ? '' : short() ? (closed() ? ' style="gap:2px"' : '') : ` style="top:${Math.round(top + lh + 8)}px"`, n = myName(), bell = F() && F().state.avail === true;
      return `<div class="pg home${S.dance ? ' dancing' : ''}">${street(streetPl())}
      <div class="hd"><button type="button" class="me ${n.length > 11 ? 'lng' : ''}" data-a="go:pro" aria-label="${esc(n)}. Your profile">${porOf(me())}<span>${esc(n)}</span></button><span class="sp"></span>${bell ? rb('bell', 'bell', 'Notifications', badge(F().unread())) : ''}${rb('people', 'ov:lobby', 'Who is in the lobby', badge(all().length, 'lob-n'))}${rb('gear', 'settings', 'Settings')}</div>
      ${logo(px, top)}<div class="side l"${sdt}>${sideL()}</div><div class="side r"${sdt}>${sideR()}</div>
      <div id="crowd"></div><button type="button" id="lob-more" data-a="ov:lobby" style="top:${S.low ? 52 : Math.round(top + px * 1.72 + 4)}px" hidden></button>${deck()}${nav()}</div>`;
    },
    games() {
      const L = gamesHere(), p = picked(), cur = p ? C.cardOf(p.mode) : '', guest = inRoom() && !boss();
      return wall('GAMES', `<div class="chips sl">${[['all', 'ALL'], ...(C.room() ? [] : [['solo', 'ON YOUR OWN'], ['mates', 'WITH MATES']]), ...C.places().map(q => [q.id, q.name])].map(([k, t]) => `<button type="button" class="cp ${S.flt === k ? 'on' : ''}" aria-pressed="${S.flt === k}" data-a="flt:${k}">${t}</button>`).join('')}</div><div class="sc">${guest ? '<p class="note">The host picks the game. Have a look at what there is.</p>' : ''}<div class="g2">${L.map((m, i) => { const lk = lockedGame(m.id), on = m.id === cur; return `<button type="button" class="tl gt ${i === 0 && L.length % 2 && !lk ? 'big' : ''} ${on ? 'on' : ''} ${lk ? 'lk' : ''}" data-a="mode:${m.id}" ${lk ? 'disabled' : ''} aria-label="${gmName(m.id)}, ${C.pcount(m.id, C.room() || !!m.mp)}${on ? '. Picked' : lk ? '. Locked' : ''}"><img src="${u('m_' + m.id)}" alt="" decoding="sync"><i class="bd">${C.pcount(m.id, C.room() || !!m.mp)}</i>${lk ? '<i class="tg">LOCKED</i>' : ''}<b>${gmName(m.id)}</b></button>`; }).join('')}</div></div>`, rb('book', 'how', 'How to play'));
    },
    squad() {
      const s = SO[S.who], { b, ln, lh, bt, bh, nm, feet, sh, p, cx } = geo(), is = C.char() === s.id, at = SQ.indexOf(s), y = S.h - feet, h = 2.06 * p, w = h * 470 / 900, bk = (i, a, t, l, x = '') => `<button type="button" class="${a === 'emo' && S.emo ? 'on' : ''}" data-a="${a}" ${a === 'emo' ? `aria-pressed="${S.emo}"` : ''} aria-label="${l}">${i}<b>${t}</b>${x}</button>`;
      // (the ones either side: their pictures, further back and in the dark. A wide screen has room for two each way)
      const side = (d) => { const q = SQ[(at + d + SQ.length) % SQ.length], n = Math.abs(d), k = n > 1 ? 0.62 : 0.76, H = h * k, W = H * 470 / 900, x = S.low ? cx + d * p * 0.88 : S.wide ? cx + Math.sign(d) * (n > 1 ? 1.62 : 1) * Math.min(S.w * 0.24, p * 1.35) : d < 0 ? 15 : S.w - 15; return `<button type="button" class="nb n${n} ${d < 0 ? 'l' : 'r'}" data-a="who:${q.id}" aria-label="${q.n}" style="left:${(x - W / 2).toFixed(1)}px;top:${(y - 16 * n - H + 0.045 * p * k).toFixed(1)}px;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px"><img src="${u('s_' + q.id)}" alt="" draggable="false"></button>`; };
      return `<div class="pg wall lock"><div class="rm" style="--cx:${cx}px;--cy:${Math.round(y - h * 0.52)}px"></div>${hd('THE LOCKER')}${(S.wide && !S.low ? [-2, 2, -1, 1] : [-1, 1]).map(side).join('')}
      <img class="pod" src="${u('podium')}" alt="" style="left:${cx - 135}px;top:${y - 21}px"><div class="spin" data-spin="${s.id}" tabindex="0" role="img" aria-label="${s.n}, ${s.t}, in 3D. Drag, or press left and right, to turn them round. Tap to hear them" style="left:${cx - w / 2}px;top:${y - h + 0.045 * p}px;width:${w}px;height:${h}px"><img alt="" src="${u('s_' + s.id)}" draggable="false"></div>
      <div class="nmb" style="${S.low ? '' : `bottom:${nm}px`}"><h2>${s.n}</h2>${S.low ? `<p>${s.t}</p>` : ''}</div>${S.spun ? '' : '<div class="hint">Drag to turn. Tap to hear them.</div>'}
      <div class="bs" style="height:${S.low ? bh * 2 + 7 : bh}px;${S.low ? '' : `bottom:${bt}px`}">${bk(ic('speaker'), 'speak', 'HEAR', 'Hear ' + s.n)}${bk(ic('hudEmote'), 'emo', 'EMOTES', 'Emotes')}${bk(ic('gun'), 'go:camo', 'CAMOS', 'Guns and their camos', badge(fresh(1)))}${bk(`<span class="ico" aria-hidden="true">${window.Icons.svg('car')}</span>`, 'go:cars', 'CARS', 'Rocket League cars')}</div>
      <div class="ln" style="bottom:${ln}px;height:${lh}px">${S.emo ? `<div class="mv"><button type="button" class="bk" data-a="emo" aria-label="Back to the squad">${ic('back')}</button>${moves(s, 'act')}</div>` : `<div class="heads">${heads('who', S.who)}</div>`}</div>
      <div class="pal" style="${S.low ? '' : `bottom:${S.wide ? bt : b}px;height:${S.wide ? bh : 52}px`}"><button type="button" class="go" data-a="pal:${s.id}" ${is ? 'disabled' : ''}>${is ? "YOU'RE " + s.n : 'PLAY AS ' + s.n}</button></div></div>`;
    },
    room() {
      const P = all(), st = statusText(), ph = `<div class="card pubs"><img src="${u('set_bar')}" alt=""><div class="fcz">${P.slice(0, 5).map(p => porOf(p)).join('')}</div></div>`;
      if (!inRoom()) return wall('MATES', `<div class="sc fill">${ph}${st ? `<div class="sla stt" role="status">${esc(st)}${$('#devmp-retry') ? '<button type="button" class="cp on" data-a="retry">TRY AGAIN</button>' : ''}</div>` : ''}
        <div class="pan pad"><h2>HAVE YOUR MATES ROUND</h2><p>Open a lobby and send them the code. Up to 20 of you, on any phone or computer.</p><button type="button" class="go" data-a="host">OPEN A LOBBY</button></div>
        <div class="sla code"><label for="lob-code" class="vh">Your mate's room code</label><input type="text" id="lob-code" value="${esc(S.join)}" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Room code"><button type="button" class="cp on" data-a="join">GET IN</button></div>
        <div class="pan">${rejoin() ? `<button type="button" class="row" data-a="rejoin"><span class="por">${ic('back')}</span><span><b>Back into room ${esc(rejoin())}</b><small>You were in there a minute ago</small></span>${ic('right')}</button>` : ''}${friendsRow()}</div></div>`, friendsBtn());
      return wall('MATES', `<div class="sc fill rmc">${st ? `<div class="sla stt" role="status">${esc(st)}</div>` : ''}<div class="rtop"><div class="sla code"><span>Room code<b>${esc(mp.net.code || '')}</b></span><button type="button" class="cp on" data-a="share">SHARE</button></div>
        <button type="button" class="card hctl" data-a="ov:lobby">${ic(boss() ? 'crown' : 'people')}<b>${boss() ? 'HOST CONTROLS' : 'WHO IS HERE'}</b><small>${P.length} of ${C.max()} in</small></button></div>
        <div class="sla chat" id="lob-chat" aria-live="polite">${chatHTML()}</div>
        <div class="cin"><label for="lob-say" class="vh">Say something to the lobby</label><input type="text" id="lob-say" maxlength="90" autocomplete="off" enterkeyhint="send" placeholder="Say something" value="${esc(S.draft)}"><button type="button" class="cp on" data-a="send">SEND</button></div>
        <div class="chips qk">${QUICK.map(c => `<button type="button" class="cp" data-a="chat:${c}">${c}</button>`).join('')}</div></div>`, `${friendsBtn()}<button type="button" class="cp" data-a="ov:invite">${ic('plus')}INVITE</button>`);
    },
    camo: () => `<div class="pg wall p-camo">${hd('GUN LOCKER')}<div id="lob-camo"></div></div>`,      // (js/camopage.js)
    cars: () => `<div class="pg wall p-cars">${hd('ROCKET LEAGUE')}<div id="lob-cars"></div></div>`,      // (js/salad/locker.js)
    scores() {
      const T = [['trophies', `${ic('trophy')}TROPHIES${fresh(0) ? `<i class="bdg">${fresh(0)}</i>` : ''}`], ['eatoff', 'EAT-OFF'], ['sweep', 'SWEEP'], ['runpub1', 'QUIET NIGHT'], ['runpub', 'FRIDAY NIGHT'], ['runpub3', 'CUP FINAL'], ['ranked', 'RANKED'], ['salad', 'ROCKET LEAGUE'], ['fives', '5-A-SIDE']];
      return wall('SCORES', `<div class="chips sl">${T.map(([k, t]) => `<button type="button" class="cp ${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}" data-a="board:${k}">${t}</button>`).join('')}</div><div class="sc fill" id="lob-lb">${boardHTML()}</div>`);
    },
    pro() {
      const s = SO[C.char()], n = myName(), row = (i, a, t, d) => `<button type="button" class="row" data-a="${a}"><span class="por">${ic(i)}</span><span><b>${t}</b><small>${d}</small></span>${ic('right')}</button>`;
      return wall('PROFILE', `<div class="sc fill"><div class="card pro"><img class="stg" src="${u('stage')}" alt=""><img class="bod" src="${u('s_' + s.id)}" alt="${s.n}"><div><h2 style="font-size:${n.length > 13 ? 15 : n.length > 10 ? 18 : n.length > 8 ? 21 : 25}px">${esc(n)}</h2><p>Playing as ${s.n}</p><button type="button" class="cp on" data-a="ov:chr">CHANGE CHARACTER</button></div></div>
      <div class="st" id="lob-st" aria-live="polite">${statsHTML()}</div>
      <div class="pan">${row('trophy', 'pstats', 'All my numbers', 'Every game, and where you come')}${row('person', 'friends:profile', 'Picture, friends and backup', 'Your face, your mates, your account')}${row('book', 'how', 'How to play', 'The controls and every game')}${inRoom() ? '' : row('burger', 'title', 'Opening screen', 'Go back and feed Ronnie')}</div></div>`, rb('gear', 'settings', 'Settings'));
    },
  };
  const statusText = () => { const t = document.createElement('div'); t.innerHTML = C.status(); const b = t.querySelector('button'); if (b) b.remove(); return C.plain(t.textContent); };
  // (what the quick chats say: the owner's words, 2026-12-24)
  const QUICK = ['ready?', 'one sec, eating', 'GOOD GAME', 'WHAT A SAVE', 'RONNIE IS FAT'];
  const friendsBtn = () => { const f = F(), n = f ? f.state.inq.length : 0; return f ? `<button type="button" class="cp frb" data-a="friends:friends">${ic('friends')}FRIENDS${n ? `<i class="bdg">${n}</i>` : ''}</button>` : ''; };
  const friendsRow = () => { const f = F(), on = f && f.state.avail === true, k = on ? f.state.friends.filter(x => x.on).length : 0; return f ? `<button type="button" class="row" data-a="friends:friends"><span class="por">${ic('friends')}</span><span><b>Friends</b><small>${on ? (k ? `${k} online now` : f.state.friends.length ? 'Nobody online just now' : 'Add your mates by username') : "Can't reach them just now"}</small></span>${f.state.inq.length ? `<i class="bdg">${f.state.inq.length}</i>` : ''}${ic('right')}</button>` : ''; };
  const chatHTML = () => C.roomChat.slice(-30).map(c => (c.sys ? `<div class="sys">${esc(c.s)}</div>` : `<div><b>${esc(c.who)}:</b> ${esc(c.s)}</div>`)).join('') || '<div class="sys">Nobody has said anything yet.</div>';

  // ---- the boards and your numbers, kept for a minute
  const UNIT = { eatoff: (s) => num(s) + ' pts', sweep: (s) => num(s) + ' kcal', runpub1: (s) => '£' + num(s), runpub: (s) => '£' + num(s), runpub3: (s) => '£' + num(s), ranked: (s) => num(s) + ' rating' };
  // (ROCKET LEAGUE and 5-A-SIDE: PLAYER STATS' boards, each username's numbers; a row of chips says which. js/leaderboard.js ST_GROUPS has the same)
  const SBD = { salad: [['sb_gl', 'GOALS', 'goals'], ['sb_w', 'WINS', 'wins'], ['sb_sv', 'SAVES', 'saves'], ['sb_dm', 'WRITE-OFFS', 'written off'], ['sb_b', 'BEST MATCH', 'points']], fives: [['fv_gl', 'GOALS', 'goals'], ['fv_w', 'WINS', 'wins'], ['fv_mg', 'NUTMEGS', 'megs']] }, sbd = { salad: 'sb_gl', fives: 'fv_gl' };
  const boards = {}; let stats = null;
  const lbMod = () => import('./leaderboard.js');
  const asked = (L, b) => (/_/.test(b) ? L.getStatBoard(b).then(d => (d && d.ok ? { n: d.n, me: d.me && { rank: d.me.rank, s: d.me.v }, top: d.top.map(r => ({ rank: r.rank, n: r.u, s: r.v, me: r.me })) } : { own: L.ownNums(S.tab) })) : L.getBoard(b));
  function getBoard(b) { if (b === 'trophies') return; b = sbd[b] || b; const q = boards[b]; if (q && (q.busy || Date.now() - q.t < 60000 && q.d)) return; boards[b] = { busy: true, t: Date.now(), d: q && q.d }; lbMod().then(L => asked(L, b)).catch(() => null).then(d => { boards[b] = { t: Date.now(), d: d && Array.isArray(d.top) ? d : null, own: d && d.own }; if (S.pg === 'scores' && (sbd[S.tab] || S.tab) === b) { const e = $('#lob-lb'); if (e) e.innerHTML = boardHTML(); } }); }
  const boardHTML = () => (sbd[S.tab] ? `<div class="chips sl sb2">${SBD[S.tab].map(([k, t]) => `<button type="button" class="cp ${sbd[S.tab] === k ? 'on' : ''}" aria-pressed="${sbd[S.tab] === k}" data-a="sbd:${k}">${t}</button>`).join('')}</div>` : '') + boardIn();
  function boardIn() {
    if (S.tab === 'trophies') return '';      // (js/trophypage.js)
    const st = SBD[S.tab] && SBD[S.tab].find(x => x[0] === sbd[S.tab]), q = boards[st ? st[0] : S.tab]; if (!q || q.busy && !q.d) return '<div class="sla msg">Chalking up the scores…</div>';
    if (!q.d && q.own) return `<div class="sla msg">This board isn't up yet, or there's no internet. Yours are kept on this phone till it is.</div><div class="sla">${q.own.map(([t, v]) => `<div class="lrow"><span></span><span>${t}</span><span>${num(v)}</span></div>`).join('')}</div>`;
    if (!q.d) return `<div class="sla msg">Can't reach the scoreboard. Check your internet.<button type="button" class="cp on" data-a="board:${S.tab}">TRY AGAIN</button></div>`;
    const R = q.d.top, f = st ? (s) => `${num(s)} ${st[2]}` : UNIT[S.tab], cup = (i) => `<div class="cup c${i}">${R[i] ? `<b>${esc(R[i].n)}</b><em>${f(R[i].s)}</em>` : '<b>Nobody yet</b>'}<img src="${u('cup' + (i + 1))}" alt=""></div>`, my = q.d.me;
    return `<div class="cups">${[1, 0, 2].map(cup).join('')}</div>${R.length > 3 ? `<div class="sla">${R.slice(3).map(r => `<div class="lrow ${r.me ? 'me2' : ''}"><span>${r.rank}</span><span>${esc(r.n)}${r.me ? ' (you)' : ''}</span><span>${f(r.s)}</span></div>`).join('')}</div>` : ''}<p class="note">${my ? `You're number ${num(my.rank)} of ${num(q.d.n)}, with ${f(my.s)}.` : 'Play it to get on the board.'}</p><button type="button" class="ol" data-a="pstats">PLAYER STATS</button>`;
  }
  function getStats() { if (stats && (stats.busy || Date.now() - stats.t < 60000 && stats.d)) return; stats = { busy: true, t: Date.now(), d: stats && stats.d }; lbMod().then(L => L.getStats()).catch(() => null).then(d => { stats = { t: Date.now(), d: d && d.ok ? d.m || {} : null }; const e = S.pg === 'pro' && $('#lob-st'); if (e) e.innerHTML = statsHTML(); }); }
  function statsHTML() {
    const m = stats && stats.d; if (!m) return `<p class="note wd">${stats && !stats.busy ? "Can't get your numbers just now." : 'Counting up your numbers…'}</p>`;
    const sum = (k) => Object.values(m).reduce((a, g) => a + (+(g && g[k]) || 0), 0), n = (g, k) => +((m[g] || {})[k]) || 0;
    return [['gamepad', 'Games played', sum('g')], ['trophy', 'Wins', sum('w') + n('imposter', 'cw') + n('imposter', 'iw')], ['ghost', 'Props found', n('prophunt', 'f')], ['medal', 'Best eat-off', n('eatoff', 'b')]].map(([i, a, b]) => `<div class="pan">${ic(i)}<span><b>${num(b)}</b>${a}</span></div>`).join('');
  }

  // ---------------------------------------------------------------- the pop-ups
  const pop = (cls, label, body) => `<div class="ov" data-a="close"><div class="card gm ${cls}" role="dialog" aria-modal="true" aria-label="${label}" data-a="none">${body}</div></div>`, gh = (t, x = '') => `<div class="gh2"><h2>${t}</h2>${x}${rb('cross', 'close', 'Close')}</div>`;
  // (a whole page over the one you were on, with its own back button and its own big buttons along the bottom)
  const sheet = (cls, title, body, foot, x = '', back = 'close') => `<div class="ov full"><div class="pg wall p-${cls}" role="dialog" aria-modal="true" aria-label="${title}" data-a="none"><div class="hd">${rb('back', back, 'Back')}<h1>${title}</h1><span class="sp"></span>${x}</div>${body}<div class="foot">${foot}</div></div></div>`, FULL = /^(lobby|opts|chr)$/;
  const lastOn = (t, now) => { const m = Math.max(0, (now - t) / 60000), d = Math.round(m / 1440); return !t ? 'Not on just now' : 'Last on ' + (m < 2 ? 'just now' : m < 60 ? Math.round(m) + ' min ago' : m < 1440 ? (Math.round(m / 60) === 1 ? 'an hour ago' : Math.round(m / 60) + ' hours ago') : d === 1 ? 'yesterday' : d < 60 ? d + ' days ago' : 'a while ago'); };
  const hl = (t, r = '') => `<div class="hl"><span>${t}</span>${r ? `<span>${r}</span>` : ''}</div>`;
  const OV = {
    mode() {
      const d = S.pick, m = gm(d.id), P = placesOf(d.id), room = C.room() || !!m.mp, v = C.VARIANTS[d.id] && C.VARIANTS[d.id](room), bots = C.BOT_MODES.includes(d.id) && boss() && mp.RO, guest = inRoom() && !boss();
      const w = v && v.o.find(q => q[0] === d.v);
      return pop('md', gmName(m.id), `<div class="mdb"><div class="ph"><img src="${u('m_' + m.id)}" alt="" decoding="sync"><i class="bd">${forN(m.id)}</i>${rb('cross', 'close', 'Close')}<h2>${gmName(m.id)}</h2></div>
      <div class="in2"><p>${(GAMES[d.v] || GAMES[m.id] || ['', ''])[1]}${m.mp && !C.room() && d.v !== m.solo ? ' It needs your mates.' : ''}</p>
      ${hl('Where')}<div class="whr n${P.length}">${P.map(p => `<button type="button" class="tl wh ${d.place === p.id ? 'on' : ''}" data-a="place:${p.id}" aria-pressed="${d.place === p.id}" ${C.lockedCard(d.id, p.id, room) ? 'disabled' : ''}><img src="${u('tn_' + p.id)}" alt="" decoding="sync"><b>${p.name}</b></button>`).join('')}</div>
      ${v ? `${hl(soft(v.q).replace(/ (\w)/g, (m) => m.toLowerCase()))}<div class="seg vr n${v.o.length}">${v.o.map(([k, , n, h]) => `<button type="button" data-a="opt:${k}" class="cp ${k === d.v ? 'on' : ''}" aria-pressed="${k === d.v}" aria-label="${esc(n)}. ${esc(h)}">${n}</button>`).join('')}</div>${w && !v.o.every(q => GAMES[q[0]]) ? `<p class="hnt">${w[3]}</p>` : ''}` : ''}
      ${bots ? `${hl('How good are the bots?')}${seg('bots', C.BOT_LV.map(b => [b[0], b[2]]), mp.RO.roomOpts.botDiff)}` : ''}</div></div>
      ${guest ? '<p class="note mdf">The host picks the game.</p>' : '<div class="mdf"><button type="button" class="go" data-a="select">SELECT</button></div>'}`);
    },
    // YOUR CHARACTER (the owner's pick of 29 December 2026): who you are in the lobby, big, and everybody's face under them. Coming in from a link or a friend, JOIN ROOM is here too
    chr() {
      const s = SO[C.char()], j = C.screen() === 'mpchar' ? mp.pendingJoin || '' : null, t = S.low ? 74 : S.wide ? Math.min(98, (S.h - 230) / 4) : Math.max(52, Math.min(80, (S.h - 420) / 4.6));
      return sheet('chr', j ? 'WHO ARE YOU TODAY?' : 'YOUR CHARACTER', `<div class="chp"><div class="bst" style="--c:${s.c}"><img src="${u('b_' + s.id)}" alt="${s.n}"><div><h2>${s.n}</h2><p>${s.t}</p></div></div>
      <div class="drw"><i class="grab"></i><div class="heads" style="grid-template-columns:repeat(${S.low ? 8 : 4},1fr);grid-auto-rows:${t.toFixed(1)}px">${heads('chr', s.id)}</div><p class="note">${inRoom() || j ? "In the game you're who you pick here." : "With mates you're who you pick here. On your own you're always Ronnie."}</p></div></div>`,
      j !== null ? `<button type="button" class="go" data-a="joinroom">${j ? 'JOIN ROOM ' + esc(j) : 'CARRY ON'}</button>` : '<button type="button" class="go" data-a="close">DONE</button>');
    },
    invite() {
      const n = mp.net, code = n && n.connected && n.code, f = F(), on = code && f && f.state.avail === true ? f.state.friends.filter(x => x.on) : [], st = statusText();
      if (!code) return pop('tall', 'Invite your mates', `${gh("WHO'S COMING?")}<div class="in2 mid"><p>${st || 'Opening your lobby…'}</p>${st && !/…/.test(st) ? '<button type="button" class="go" data-a="host">TRY AGAIN</button>' : ''}</div>`);
      return pop('tall', 'Invite your mates', `${gh("WHO'S COMING?")}<div class="hst"><div class="sla code"><span>Your room code<b>${esc(code)}</b></span><button type="button" class="cp on" data-a="copy">COPY LINK</button></div><p class="note l">They open the game, go to MATES and type this in. Or send them the link.</p></div>
      <div class="lst">${on.map(p => { const here = all().some(x => x.fc === p.id), asked = S.asked && S.asked.has(p.id); return `<div class="row">${por(known(p.c), picOf(p.pic, p.id, p.c))}<span><b>${esc(p.u || 'New player')}</b><small>${here ? 'In the lobby' : p.s === 'game' ? 'In a game' : 'Online now'}</small></span><button type="button" class="kk brs" data-a="inv:${p.id}" ${here || asked ? 'disabled' : ''}>${here ? 'HERE' : asked ? 'SENT' : 'INVITE'}</button></div>`; }).join('') || `<p class="note pad2">${f && f.state.avail === true ? (f.state.friends.length ? 'None of your friends are online just now.' : 'Friends you add turn up here when they are online.') : 'Share the code or the link and they are in.'}</p>`}</div><div class="two"><button type="button" class="ol" data-a="friends:friends">FRIENDS</button><button type="button" class="go" data-a="share">SHARE LINK</button></div>`);
    },
    // everyone in the lobby, a face each (tap one: what you can do about them is in the row underneath), and your mates who are on. The host also gets the lock,
    // the room's options and the KICK buttons
    lobby() {
      const P = all(), h = boss(), R = inRoom(), f = F(), fk = window.__fakes, on = f && f.state.avail === true, M = C.max(), here = (id) => P.some(x => x.fc === id), sel = P.length > 1 ? P.find(p => p.id === S.sel) || P[1] : null, cells = mp.locked ? P.length : Math.min(M, Math.max(4, P.length % 4 ? P.length + 4 - P.length % 4 : P.length + 4));
      const head = (p) => { const pic = p.you ? picOf(f && f.state.me.pic, f && f.state.id, p.f) : picOf(p.fp, p.fc, p.f); return `<button type="button" class="hed ${p.you ? 'me1' : ''} ${sel === p ? 'on' : ''}" style="--c:${SO[p.f].c}${p.col ? `;--p:${p.col}` : ''}" data-a="${p.you ? 'none' : 'whois:' + p.id}" ${p.you ? 'tabindex="-1"' : `aria-pressed="${sel === p}"`} aria-label="${esc(p.n)}${p.you ? ' (you)' : ''}${!R ? '' : p.host ? ', host' : p.r ? ', ready' : ', not ready yet'}"><img src="${pic || face(p.f)}" alt="" decoding="sync" draggable="false">${R && p.host ? `<i>${ic('crown')}</i>` : R && p.r ? `<i class="ok">${ic('tick')}</i>` : ''}${R ? sigH(p.id) : ''}<b>${brk(p.n)}</b></button>`; };
      // (somebody picked out of the faces: how they're doing, and FRIENDS and KICK)
      const row = (p) => { const k = p.fc && on ? f.rel(p.fc) : null; return `<div class="row rr"${p.col ? ` style="--c:${p.col}"` : ''}><span><b>${esc(p.n)}${sigH(p.id)}</b><small>${p.host ? 'Host' : p.r ? 'Ready' : 'Not ready yet'}${grudge(p)}</small></span>${k === null ? '' : `<button type="button" class="kk brs" data-a="addf:${p.fc}:${k}" ${k === 'friend' || k === 'asked' || k === 'blocked' ? 'disabled' : ''}>${k === 'friend' ? 'FRIENDS' : k === 'asked' ? 'ASKED' : k === 'asksyou' ? 'ACCEPT' : k === 'blocked' ? 'BLOCKED' : 'ADD FRIEND'}</button>`}${h ? `<button type="button" class="kk ${S.sure === p.id ? 'sure' : ''}" data-a="kick:${p.id}" aria-label="${S.sure === p.id ? 'Yes, kick' : 'Kick'} ${esc(p.n)}">${S.sure === p.id ? 'SURE?' : 'KICK'}</button>` : ''}</div>`; };
      const L = on ? [...f.state.friends].sort((a, b) => (b.on - a.on) || (b.seen - a.seen)).filter(x => !here(x.id)) : [], up = L.filter(x => x.on), now = on && f.state.now;
      const mate = (p) => { const asked = S.asked && S.asked.has(p.id); return `<div class="row rr"><span class="por sq" style="--c:${SO[known(p.c)].c}"><img src="${picOf(p.pic, p.id, p.c) || face(known(p.c))}" alt="" decoding="sync"></span><span><b>${esc(p.u || 'New player')}</b><small>${p.on ? (p.s === 'game' ? 'In a game now' : p.s === 'room' ? 'In a lobby' : 'On now') : lastOn(p.seen, now)}</small></span><button type="button" class="cp on" data-a="${p.on ? 'ask' : 'text'}:${p.id}" ${asked || mp.locked ? 'disabled' : ''}>${asked ? 'ASKED' : p.on ? 'ASK' : 'TEXT'}</button></div>`; };
      return sheet('lobby', 'In the lobby', `<div class="sc lst">${hl('In now', `${P.length} of ${M}`)}<div class="hg">${P.map(head).join('')}${Array.from({ length: Math.max(0, cells - P.length) }, () => `<button type="button" class="hed ask" data-a="ov:invite" aria-label="Invite a mate">${ic('plus')}</button>`).join('')}</div>${sel ? row(sel) : ''}
      ${h ? `<button type="button" class="row rr" data-a="lock" role="switch" aria-checked="${!!mp.locked}">${ic('lock')}<span><b>Lock the lobby</b><small>${mp.locked ? 'Nobody new can get in' : 'Anyone with the code can get in'}</small></span><span class="sw"></span></button><button type="button" class="row rr" data-a="ov:opts">${ic('gear')}<span><b>Room options</b><small>Length, attacks, food and more</small></span>${ic('right')}</button>${fk ? `<div class="row rr">${ic('gamepad')}<span><b>Fake players</b><small>${fk.bots.length} in this test room</small></span><button type="button" class="kk brs sm" data-a="fake:-1" aria-label="One fewer">-1</button><button type="button" class="kk brs sm" data-a="fake:1" aria-label="One more">+1</button></div>` : ''}` : ''}
      ${hl('Mates who are on', on && L.length ? `${up.length} on now` : '')}${L.slice(0, 30).map(mate).join('')}<button type="button" class="row rr" data-a="friends:friends">${ic('friends')}<span><b>Friends</b><small>${!on ? "Can't reach them just now" : L.length ? 'Add somebody, or see who has asked you' : f.state.friends.length ? 'All of them are in here' : 'Add your mates by username'}</small></span>${ic('right')}</button></div>`,
      `${R ? '<button type="button" class="ol" data-a="leave">LEAVE</button>' : '<button type="button" class="ol" data-a="close">DONE</button>'}<button type="button" class="go" data-a="${up.length ? 'askall' : 'ov:invite'}" ${mp.locked ? 'disabled' : ''}>${up.length ? 'INVITE ALL' : 'INVITE'}</button>`);
    },
    // the room's options: a tile each, saying what it's on now. A tap goes on to the next choice, and round again. (SWEEP and the rest have their own, under their own name)
    opts() {
      const RO = mp.RO, o = RO ? RO.optList((picked() || C.pick()).mode) : [], I = window.Icons;
      return sheet('opts', 'Room options', `<div class="sc">${!o.length ? '<div>' : ''}${o.map(({ d, name, head }, i) => { const V = d.vals, at = Math.max(0, V.findIndex(v => String(v[0]) === String(RO.roomOpts[d.k]))), v = V[at] || ['', '-'], nx = V[(at + 1) % (V.length || 1)] || v; return `${head ? `${i ? '</div>' : ''}${hl('For ' + soft(head))}` : ''}${head || !i ? '<div class="g2 st2">' : ''}<button type="button" class="tl set" data-a="next:${d.k}" aria-label="${esc(name)}: ${esc(v[1])}. Change to ${esc(nx[1])}"><span class="ico" aria-hidden="true">${I ? I.svg(I.NAMES[d.ico.charCodeAt(0) - 0xE000]) : ''}</span><small>${esc(name)}</small><b class="${v[1].length > 9 ? 'lg' : ''}">${esc(v[1])}</b><span class="bars">${V.map((q, j) => `<i class="${j === at ? 'on' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div><p class="note">These count in this room's games. On your own it's always the normal game.</p></div>`,
      '<button type="button" class="go" data-a="ov:lobby">DONE</button>', '', 'ov:lobby');
    },
    ended() { return pop('', 'That game ended', `${gh('GAME ENDED')}<p class="note l" id="game-ended" style="margin:0;padding:0 16px 14px" role="status">${esc(S.ended || '')}</p>${rejoin() ? `<div class="two"><button type="button" class="ol" data-a="rejoin">REJOIN ${esc(rejoin())}</button><button type="button" class="go" data-a="close">OK</button></div>` : '<button type="button" class="go" data-a="close">OK</button>'}`); },
    closed() { const b = closed(), m = b && b.querySelector('.lc-more'); const t = m ? m.innerHTML.split(/<br><button/)[0] : ''; return pop('tall', 'The game closed last time', `${gh('LAST TIME')}<div class="lst clsd">${t}<p class="note l">Tell whoever is fixing the game what it says here.</p></div><div class="two"><button type="button" class="ol" data-a="close">KEEP IT</button><button type="button" class="go" data-a="clearclosed">CLEAR</button></div>`); },
  };

  // ---------------------------------------------------------------- drawing. The page sits in one box and the pop-ups in
  // another, so opening a pop-up never disturbs the page behind it
  let turn = 0; const roll0 = '.sc, .lst, .mdb, .gm';
  function keep(f) { const a = document.activeElement, q = a && lob.contains(a) ? (a.id ? '#' + a.id : a.dataset.a ? `[data-a="${CSS.escape(a.dataset.a)}"]` : 0) : 0, at = a && q && a.selectionStart; f(); if (q) { const e = $(q, lob); if (e && e !== document.activeElement) { e.focus({ preventScroll: true }); try { if (at != null) e.setSelectionRange(at, at); } catch (er) {} } } }
  function drawOv() {
    keep(() => { const l = $(roll0, ovs), t = l ? l.scrollTop : 0, o = S.ov; ovs.innerHTML = o ? whole(OV[o.t]()) : '';
      if (o && !o.nw) { ovs.firstChild.style.animation = 'none'; $$('.ov > *', ovs).forEach(e => { e.style.animation = 'none'; }); const n = $(roll0, ovs); if (n) n.scrollTop = t; }
      if (o) o.nw = 0; pgs.inert = !!o; }); if (T3) T3.rest(!!S.ov && FULL.test(S.ov.t));      // (a whole page over them: nobody in the lobby's drawn till it's shut)
  }
  // (home and the locker, drawn again while they're up: only the bits that changed are swapped, so opening the emotes never
  // makes the street, the people or the name of the game flash or move)
  const mark = (pg) => { for (const e of pg.children) e._h = e.outerHTML; return pg; };
  function patch() {
    const now = $('.pg', pgs), t = document.createElement('template'), ours = (e) => !!e && (e === cv || e.id === 'lob-hi' || e.id === 'lob-was'); t.innerHTML = whole(X[S.pg]()); const neu = mark(t.content.firstElementChild), old = [...now.children].filter(e => !ours(e)), want = [...neu.children], same = want.map(n => { const i = old.findIndex(e => e && e._h === n._h); return i < 0 ? null : old.splice(i, 1)[0]; });
    now.classList.toggle('dancing', neu.classList.contains('dancing')); old.forEach(e => e.remove()); let at = now.firstElementChild; want.forEach((n, i) => { while (ours(at)) at = at.nextElementSibling; if (same[i]) at = same[i].nextElementSibling; else now.insertBefore(n, at); });
  }
  function draw(anim, all) {
    if (!S.on) return; const part = !anim && !all && /^(home|squad)$/.test(S.pg) && pgs._pg === S.pg; turn++; $$(':scope > :not(#lob-pg, #lob-ov, .toast, .town)', lob).forEach(e => e.remove());
    const sc = $('.sc', pgs), hl0 = $('.ln .heads', pgs), st = !anim && sc ? sc.scrollTop : 0, cs = $('.chips.sl', pgs), cl = !anim && cs ? cs.scrollLeft : 0;
    if (hl0) S.lx = hl0.scrollLeft; if (S.pg === 'room') S.chatN = C.roomChat.filter(c => !c.sys).length;
    keep(() => { if (part) patch(); else { cv.remove(); pgs.innerHTML = whole(X[S.pg]()); mark($('.pg', pgs)); pgs._pg = S.pg; } });
    const pg = $('.pg', pgs); if (anim && !calm) pg.classList.add(S.iris ? 'iris' : 'in'); S.iris = S.nw = false; drawOv();
    { const a = st && $('.sc', pgs), b = cl && $('.chips.sl', pgs); if (a) a.scrollTop = st; if (b) b.scrollLeft = cl; }      // (a page that brings its own in after this, the guns', has none yet: turning the phone round with a gun open left it empty)
    const ch = $('#lob-chat'); if (ch) ch.scrollTop = ch.scrollHeight;
    // (the squad's line, where you'd got to along it, and whoever's picked brought into the middle if they were out of sight)
    { const l = $('.ln .heads', pgs), b = l && $('.on', l); if (b) { const to = b.offsetLeft - (l.clientWidth - b.offsetWidth) / 2; if (!hl0 && !part) l.scrollLeft = to; else { l.scrollLeft = S.lx || 0; if (b.offsetLeft < l.scrollLeft + 6 || b.offsetLeft + b.offsetWidth > l.scrollLeft + l.clientWidth - 6) l.scrollTo({ left: to, behavior: calm ? 'auto' : 'smooth' }); } } }
    { const e = S.pg === 'camo' ? $('#lob-camo') : S.pg === 'scores' && S.tab === 'trophies' ? $('#lob-lb') : null; if (e) { const sorry = () => { e.innerHTML = `<div class="sla msg">Couldn't get that. Check your internet.</div>`; }, show = (M) => M.show(e, { ic, face, people: SO, wide: S.wide, z: S.z, stage: lend3 }).catch(sorry), M = MOD[S.pg === 'camo' ? 'camo' : 'trophies']; if (M) show(M); else (S.pg === 'camo' ? camoMod() : trophyMod()).then(show, sorry); } }      // (here already: up with the page, in its first picture)
    if (S.pg === 'cars') { const e = $('#lob-cars'), up = (M) => M.show(e, { who: S.who, wide: S.wide, low: S.low, z: S.z, stage: lend3, chip: chip3 }); if (MOD.cars) up(MOD.cars); else carsMod().then(up).catch(() => { e.innerHTML = `<div class="sla msg">Couldn't get that. Check your internet.</div>`; }); }
    if (S.pg !== 'home') untown(); if (S.pg === 'home') { sync(!part); roll(); } else { hushAll(); spots = null; seatToast(); stage3(); } if (S.pg === 'scores') getBoard(S.tab); if (S.pg === 'pro') getStats();
  }
  // a notice ('Ben is in'). In the lobby it goes where there's room for it (js/lobbyfit.js): never over the game's name, a face, a
  // name, a button or a speech bubble, and off everybody altogether if it can be
  let toastT = 0; const nots = () => $$('.toast', lob);
  // (a long name in it ends in dots where it would run out of the box, css .toast span, like the ones over their heads)
  function toast(t) { if (!t || !S.on) return; nots().forEach(e => e.remove()); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.innerHTML = esc(t).replace(/[^\s<>]{11,}/g, '<span>$&</span>'); lob.append(e); seatToast(); clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 2650); }
  function seatToast() {
    const e = nots()[0]; if (!e) return; e.style.cssText = ''; if (S.pg !== 'home' || S.ov || !spots) return; const shapes = [S.w - 24, 250, 190, 140].map(m => { e.style.maxWidth = m + 'px'; return { m, w: e.offsetWidth, h: e.offsetHeight }; }).filter((q, i, A) => !i || q.w < A[i - 1].w);
    const put = [...fixed(), ...spots.slots, ...spots.faces.map(f => f.b), ...spots.tags], w = who3(), B = talkers(w.heads);
    // (along the top's better than over people: whoever's talking up there moves over, but only if everybody still gets their say)
    const { at: q, said: got } = FIT.call({ shapes, walls: put, bodies: spots.bodies, W: S.w, H: S.h, top: 4, flat: S.low && S.wide }, B.list, { bodies: spots.bodies, W: S.w, H: S.h, walls: w.stuck }, B.list.map(q => q.was));
    if (!q) { e.style.visibility = 'hidden'; return; } e.style.cssText = `left:${q.x}px;top:${q.y}px;translate:none;max-width:${shapes[q.s].m}px`; if (got) B.move(got); else if (said.size) follow3(1);
  }

  // ---------------------------------------------------------------- the lobby: everybody in it, stood up to ten at a time.
  // People walk in, and the view pulls back to make room. Each spot is [across from the middle, which row, size], you first.
  // How far back each row stands is worked out from who's in it (rows(), below), so a name never covers a face
  // (up to four: js/lobbyfit.js four, each on a plate. These are for more than four with no picture from higher up)
  const LAY = { 6: [[0, 0, 1.46], [-118, 0, 1.4], [118, 0, 1.4], [-60, 1, 1.34], [60, 1, 1.34], [0, 2, 1.26]],
    8: [[0, 0, 1.34], [-112, 0, 1.3], [112, 0, 1.3], [-57, 1, 1.24], [57, 1, 1.24], [0, 2, 1.16], [-116, 2, 1.16], [116, 2, 1.16]],
    10: [[0, 0, 1.26], [-108, 0, 1.22], [108, 0, 1.22], [-50, 1, 1.15], [50, 1, 1.15], [-148, 1, 1.15], [148, 1, 1.15], [0, 2, 1.08], [-98, 2, 1.08], [98, 2, 1.08]] };
  const LAYW = { 6: [[0, 0, 1.4], [-150, 0, 1.36], [150, 0, 1.36], [-290, 0.5, 1.28], [290, 0.5, 1.28], [-76, 1, 1.24]],
    8: [[0, 0, 1.36], [-138, 0, 1.32], [138, 0, 1.32], [-268, 0.5, 1.24], [268, 0.5, 1.24], [-70, 1, 1.22], [70, 1, 1.22], [-200, 1, 1.18]],
    10: [[0, 0, 1.32], [-132, 0, 1.28], [132, 0, 1.28], [-256, 0.5, 1.22], [256, 0.5, 1.22], [-66, 1, 1.2], [66, 1, 1.2], [-192, 1, 1.16], [192, 1, 1.16], [-340, 1, 1.12]] };
  const ZOOM = { 4: 1.16, 6: 1.1, 8: 1.05, 10: 1 }, TAG = 25, BK = 1.4, ppl = new Map();
  const tall = (p) => (p ? HT[p.f] * 100 : 172);
  const layOf = (n) => (S.wide ? LAYW : LAY)[slotsFor(n)];
  // more than four in: from higher up (js/lobbyfit.js high), once that picture's here. hiP: the places whose picture is
  const hiP = new Map(), hiGot = new Map(), hiKey = (pl) => (S.wide ? 'hw_' : 'hi_') + pl, hiHas = (pl) => hiP.get(hiKey(pl)) === 1;
// (it didn't come, on a bad line: asked for again, and again, till it does. Loaded but the browser won't say it's ready to draw: that'll do)
  function hiGet(pl) {
    const k = hiKey(pl); if (hiP.has(k)) return hiGot.get(k); hiP.set(k, 0);
    const p = (async () => { for (let n = 0; ; n++) { const i = new Image(), late = new Promise(r => { i.onload = () => setTimeout(r, 2500); }); i.src = u(k); await Promise.race([i.decode(), late]).catch(() => {}); if (i.naturalWidth) break; await nap(Math.min(15000, 1000 * 2 ** n)); if (!S.on) { hiP.delete(k); hiGot.delete(k); return; } }
      hiP.set(k, 1); if (S.on && S.pg === 'home' && pl === S.plc && all().length > 4) sync(); })(); hiGot.set(k, p); return p;
  }
  const hiView = (n) => { if (n < 3 || (S.low && !S.wide)) return null; const pl = streetPl(); hiGet(pl); if (n < 5 || !hiHas(pl)) return null; const { top, lh, fl } = hometop(); return FIT.high({ wide: S.wide, n: slotsFor(n), W: S.w, H: S.h, floor: S.h - fl, top: top + lh + (S.wide ? (S.low ? 2 : 10) : 40), walls: fixed() }); };      // (40: a name, and a line for notices)
  const highUp = (p, s) => tall(p) * s.k * (s.r || 1);      // how tall somebody is on the page
  const long = (n) => n.length > 11;      // (a name that goes onto two lines, on a phone)
  function rows(P, V) {
    if (P.length <= 4) { const { top, lh } = hometop(); return FIT.four({ wide: S.wide, W: S.w, H: S.h, deck: decktop(), top: top + lh + (S.low ? 2 : 5), tall: P.map(tall), tag: S.low ? 26 : !S.wide && P.some(p => long(p.n)) ? 44 : S.wide ? 40 : 36 }).map(q => ({ x: q.x - S.w / 2, y: S.h - q.y, k: q.k, z: q.z, ask: q.ask, q: q.q })); }
    if (V) return V.at.map(q => ({ x: q.x - S.w / 2, y: S.h - q.y, k: q.k / 100, z: 6 - q.row, r: q.r, row: q.row, v: { X: q.X, h: q.h, d: q.d, p: q.p } }));
    const n = P.length, L = layOf(n), { top, lh, fl } = hometop(), z = S.wide ? Math.min(1.35, S.w / 800) : S.w / 390, fit = S.h - fl - top - lh - (n > 10 ? 51 : 14) - (n > 4 && !S.wide ? 32 : 0);      // (with more than four in, a line's kept clear under the name of the game for notices: with four there's plenty)
   
    const lay = (f) => { const up = { 0: 0, 0.5: 36 * f }; let max = 0;
      for (const r of [1, 2]) { let y = 0; L.forEach((b, i) => b[1] === r && L.forEach((a, j) => { if (Math.ceil(a[1]) === r - 1 && j < n && i < n && Math.abs(a[0] - b[0]) < 72) y = Math.max(y, up[a[1]] + tall(P[j]) * a[2] * f + TAG - tall(P[i]) * b[2] * f * 0.835); })); up[r] = Math.max(y, (up[r - 1] || 0) + 50 * f); }
      L.forEach((b, i) => { if (i < n) max = Math.max(max, up[b[1]] + tall(P[i]) * b[2] * f + TAG); }); return { up, max }; };
    let f = S.wide ? 1.4 : 1.16, o = lay(f); while (o.max > fit && f > 0.4) o = lay(f -= 0.02);
    return L.map((b, i) => { const k = b[2] * Math.min(f, z * 1.12), e = S.w / 2 - 9 - 40 * k; return { x: Math.max(-e, Math.min(e, b[0] * z)), y: fl + o.up[b[1]], k, z: 6 - Math.ceil(b[1]) }; });
  }
  const tf = (x, y, k, r = 1) => `translate(${x.toFixed(1)}px,${(-y).toFixed(1)}px) scale(${(k / BK).toFixed(3)},${(k * r / BK).toFixed(3)})`;
  function body(p) {
    const e = document.createElement('button'); e.type = 'button'; e.className = 'pl'; e.dataset.a = 'poke:' + p.id; e.setAttribute('aria-label', p.n + (p.you ? '. Change character' : ''));
    const H = 206 * BK, w = H * 470 / 900, h = `<span class="fl d3"><img alt="" decoding="sync" src="${u('s_' + p.f)}" draggable="false" style="left:${-w / 2}px;bottom:${-4.5 * BK}px;width:${w}px;height:${H}px"></span>`;
    e.innerHTML = `<span class="ht">${h}</span><span class="hit" style="left:${-33 * BK}px;width:${66 * BK}px;height:${tall(p) * BK}px"></span>`; return e;      // (hit: what a finger can press, just the body. The pictures are wider, and lay over the INVITE next door)
  }
  // ---- what's where on the page, in the lobby's own pixels. fixed(): the game's name and every button. spots: this moment's faces,
  // bodies, names and INVITE boxes. Who's in front (z) covers who's behind, so a name on somebody's chest has to be on its owner's
  let spots = null;
  const at = (e) => { let x = 0, y = 0; for (let q = e; q && q !== lob; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; };
  const fixed = () => { const L = []; for (const e of $$('.hd > button, .side .rc, .deck, .nav', pgs)) if (e.offsetWidth) L.push(at(e)); for (const l of $$('.lgo > span', pgs)) { const A = [...l.children].map(at); if (A.length) L.push({ x: A[0].x, y: A[0].y, w: A[A.length - 1].x + A[A.length - 1].w - A[0].x, h: A[0].h * (l.className === 'l2' ? 1.34 : 1) }); }      // (the last line's letters stand on 8px of brass, below their own box)
    const m = $('#lob-more', pgs); if (m && !m.hidden) { const b = at(m); L.push({ x: (S.w - b.w) / 2, y: b.y + 6, w: b.w, h: b.h - 12 }); } return L; };      // (6: it's a bit bigger to press than it's drawn)
  const faceBox = (x, y, k) => ({ x: x - 10.5 * k, y: y - 14.5 * k, w: 21 * k, h: 26.5 * k });      // (x, y: the middle of a head; k: pixels a centimetre)
  const headAt = (p, s) => ({ x: S.w / 2 + s.x, y: S.h - s.y - (tall(p) - 14) * s.k * (s.r || 1) });
  function slotsAt(P, L, capn) {
    const out = [], n = P.length, { fl } = hometop(); if (mp.locked) return out;
    if (capn === 4) { for (let i = n; i < Math.min(4, C.max()); i++) { const a = L[i].ask; out.push({ ...a, z: L[i].z, q: L[i].q, under: false }); } return out; }      // (over the plate that's waiting)
    for (let i = n; i < Math.min(capn, C.max()); i++) { const s = L[i], w = Math.max(46, Math.min(76, 52 * s.k)), h = w * 1.36, b = { x: S.w / 2 + s.x - w / 2, y: S.h - h - s.y - (s.y === fl ? 20 : 172 * s.k * (s.r || 1) - h - 6), w, h, z: s.z };
      b.under = P.slice(0, 10).some((p, j) => FIT.hit(b, { x: S.w / 2 + L[j].x - 28 * L[j].k, y: S.h - L[j].y - highUp(p, L[j]), w: 56 * L[j].k, h: highUp(p, L[j]) })); out.push(b); }      // (under: somebody's stood in front of it)
    return out;
  }
  // a place for every name (js/lobbyfit.js names): never on a face, a button or another name, or off the screen
  function seat(tags, L, P, slots) {
    const who = P.slice(0, 10).map((p, i) => { const s = L[i], h = headAt(p, s), x = S.w / 2 + s.x, y = S.h - s.y, H = highUp(p, s); return { id: p.id, x, y, k: s.k, H, z: s.z, hx: h.x, hy: h.y, f: faceBox(h.x, h.y, s.k), b: { x: x - 24 * s.k, y: y - H, w: 48 * s.k, h: H, z: s.z } }; });
    const got = FIT.names({ tags, who, walls: [...fixed(), ...slots, ...who.map(q => q.f)], W: S.w }); spots = { faces: who.map(q => ({ id: q.id, x: q.hx, y: q.hy, z: q.z, b: q.f })), bodies: who.map(q => q.b), tags: [], slots };
    tags.forEach(({ o, w, h, i }, k) => { const q = got[k] || { x: Math.max(3, Math.min(S.w - w - 3, S.w / 2 + L[i].x - w / 2)), y: S.h - L[i].y - h + 6, w, h }; spots.tags.push({ x: q.x, y: q.y, w, h, id: who[i].id, bad: !got[k] }); o.t.style.transform = `translate(${(q.x + w / 2 - S.w / 2).toFixed(1)}px,${(q.y + h - S.h).toFixed(1)}px) translate(-50%,0)`; });
  }

  // ---------------------------------------------------------------- what people say in the lobby: the game's own speech bubble over whoever
  // said it, its tail to their mouth, going where they go. Everybody has one of their own, so a few can talk at once
  const said = new Map(); let bubT = 0;
  const live3 = (id) => (T3 && T3.head ? T3.head(id) : null);
  function speak(id, t) {
    const o = ppl.get(id); if (!t || !o || !S.on || S.pg !== 'home') return; hush(id); const e = document.createElement('div'); e.className = 'bub'; e.setAttribute('role', 'status'); e.style.setProperty('--c', SO[o.f].c);
    e.innerHTML = `<svg aria-hidden="true"><polygon fill="${SO[o.f].c}"/><polygon fill="#fff"/></svg><p>${esc(t)}</p>`; const b = { id, e, t0: performance.now(), at: null, off: null }; said.set(id, b); $('#crowd').append(e);
    const pp = $('p', e), nw = t.trim().split(/\s+/).length, L = [160, 132, 205, 116].map(m => { e.style.maxWidth = m + 'px'; const w = Math.ceil(e.offsetWidth), h = Math.ceil(e.offsetHeight); return { m, w, h, cut: pp.scrollWidth > pp.clientWidth + 1, thin: nw > 3 && nw / Math.round(pp.offsetHeight / 15.3) < 1.3 }; }).filter((q, i, A) => !A.slice(0, i).some(a => a.w === q.w));
    b.shapes = [L.filter(q => !q.cut && !q.thin), L.filter(q => !q.cut)].find(A => A.length) || (e.classList.add('brk'), L);      // (never a word in two, nor one word a line, unless there's no other way)
    e.style.visibility = 'hidden';
    b.end = setTimeout(() => hush(id), Math.min(5200, 2300 + t.length * 45)); follow3(1);
  }
  function hush(id) { const b = said.get(id); if (!b) return; said.delete(id); clearTimeout(b.end); b.e.remove(); }
  const hushAll = () => { for (const id of [...said.keys()]) hush(id); };
  // (after the lobby's been drawn again, or people have moved along)
  function resay() { for (const [id, b] of said) { if (!ppl.has(id)) hush(id); else if (!b.e.isConnected) $('#crowd').append(b.e); } if (said.size) follow3(1); }
  // everybody's face as it is now, and what a bubble mustn't go on: buttons, names, INVITE boxes, faces, and where the face of anybody still
  // on their way over is going to be
  function who3() {
    const { heads, walls } = FIT.faces(spots.faces, (id) => { const h = live3(id); return h && { x: h.x, y: h.y, b: faceBox(h.x, h.y, h.k / 100) }; }); return { heads, stuck: [...fixed(), ...spots.slots, ...spots.tags, ...walls] };
  }
  // everybody talking, as js/lobbyfit.js wants them, whoever couldn't get a word in first. move: their bubbles go there
  function talkers(heads) {
    const B = [...said.values()].filter(b => heads.has(b.id)).sort((a, b) => (b.shy || 0) - (a.shy || 0)), M = B.map(b => { const h = heads.get(b.id); return { x: h.x, y: h.y + h.b.h * 0.2 }; });
    return { list: B.map((b, i) => ({ m: M[i], shapes: b.shapes, was: b.at, faces: [...heads].filter(([k]) => k !== b.id).map(([, f]) => f.b) })),
      move(got) { B.forEach((b, i) => { const q = got[i]; b.at = q; b.off = q && { x: q.x - M[i].x, y: q.y - M[i].y }; show(b, q); }); bubT = performance.now(); } };
  }
  // each bubble moves with its person, and finds itself a new place when it would run into something
  function follow3(now) {
    if (!said.size || !spots || S.pg !== 'home') return; const { heads, stuck } = who3(), t = nots()[0]; if (t && t.style.left) stuck.push({ x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight });
    const late = now || performance.now() - bubT > 150; let moved = 0;
    for (const b of said.values()) { const h = heads.get(b.id); if (!h) continue; const m = { x: h.x, y: h.y + h.b.h * 0.2 }, walls = [...stuck, ...[...said.values()].filter(q => q !== b && q.at).map(q => q.at)];
      let q = b.at && b.off ? { ...b.at, x: m.x + b.off.x, y: m.y + b.off.y } : null; if (q) { const T = FIT.tail(q, m, walls); if (q.x < 4 || q.y < 4 || q.x + q.w > S.w - 4 || q.y + q.h > S.h - 4 || T.n < 5 || walls.some(k => FIT.hit(q, k, 1))) q = null; else { q.tip = T.tip; q.base = T.base; } }
      if (!q && !late) continue; if (!q) { moved = 1; const o = { bodies: spots.bodies, W: S.w, H: S.h }; q = FIT.bubble({ m, shapes: b.shapes, walls, faces: [...heads].filter(([k]) => k !== b.id).map(([, f]) => f.b), ...o, was: b.at });
        if (!q && !b.shy && said.size > 1) { b.shy = 1; return budge(heads, stuck, o); } if (q) b.off = { x: q.x - m.x, y: q.y - m.y }; }
      b.at = q; show(b, q); }
    if (moved) bubT = performance.now();
  }
  // (somebody can't get a word in: everybody's bubble finds a place again, them first. Once a bubble, so two never take turns shoving)
  function budge(heads, stuck, o) { const B = talkers(heads); B.move(FIT.talk(B.list, { ...o, walls: stuck })); }
  function show(b, q) {
    b.e.style.visibility = q ? 'visible' : 'hidden'; if (!q) return; b.e.style.maxWidth = b.shapes[q.s].m + 'px'; b.e.style.transform = `translate(${(q.x - S.w / 2).toFixed(1)}px,${(q.y - S.h).toFixed(1)}px)`;
    const s = q.base, side = s.v, x = s.x - q.x, y = s.y - q.y, tx = q.tip.x - q.x, ty = q.tip.y - q.y, dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1, P = b.e.querySelectorAll('polygon'), out = side ? [0, Math.sign(dy)] : [Math.sign(dx), 0];
    const poly = (r, i, n) => { const a = side ? [x - r, y - out[1] * i] : [x - out[0] * i, y - r], c = side ? [x + r, y - out[1] * i] : [x - out[0] * i, y + r]; return `${a} ${c} ${tx - dx / d * n},${ty - dy / d * n}`; }; P[0].setAttribute('points', poly(9, 1, 0)); P[1].setAttribute('points', poly(5.5, 3.4, 4.2)); b.e.style.transformOrigin = '0 0';
  }

  // the ground everybody's on: the street as it always was, or the same place from higher up. One fades into the other as the camera goes up and back
  // (only the street gets smaller as it goes, css .hi .str. The sky never does, or it'd stop short of the top of the page)
  function viewTo(V, capn, first) {
    const bg = $('#lob-bg'), pg = bg.parentNode, was = pg.classList.contains('hi'); bg.style.transform = `scale(${V ? 1 : ZOOM[capn]})`; let e = $('#lob-hi', pg);
    if (V) { const pl = streetPl(), k = hiKey(pl), f = S.h - hometop().fl; if (!e || e.dataset.k !== k) { if (e) e.remove(); bg.insertAdjacentHTML('afterend', `<div id="lob-hi" data-k="${k}"><img alt="" src="${u(k)}"></div>`); e = $('#lob-hi', pg); }
      const i = e.firstChild, s = `left:${V.x}px;top:${V.y}px;width:${V.w}px;height:${V.h}px`; e.style.transformOrigin = `50% ${f}px`;
      // (the picture's drawn at the size it ends up, and starts from the size it was: nearer, coming up from four; or as near as it was before)
      if (i._s !== s) { const from = !was ? 1.3 : e._w ? e._w / V.w : 1; i._s = s; i.style.cssText = s; e._w = V.w; if (!first && !calm && from !== 1) { e.style.transition = 'none'; e.style.transform = `scale(${from})`; void e.offsetWidth; e.style.transition = ''; } } e.style.transform = 'none'; }
    else if (e) { e._w = 0; e.style.transform = 'scale(1.3)'; if (e.firstChild) e.firstChild._s = ''; }
    if (first || calm || S.cut) { pg.classList.add('cut'); requestAnimationFrame(() => requestAnimationFrame(() => pg.classList.remove('cut'))); } if (V && !was) void pg.offsetWidth; pg.classList.toggle('hi', !!V);
  }
  // ---- CHANGING PLACE: the street slides past, the way you'd drive it (js/lobbytown.js ORDER), edge to edge, the sky fades from one to the
  // other and everybody walks on the spot. Whoever changed it: you, off the map or the games page, or the host. The next place's pictures are
  // fetched first, and the last one's are let go of after. A few changes in a row: it walks to wherever the last one was
  let rolling = null; const nap = (ms) => new Promise(r => setTimeout(r, ms)), drawn = (k) => { const i = new Image(); i.src = u(k); return i.decode().catch(() => {}); };
  const fetchPl = (pl) => Promise.race([Promise.all([drawn('sk_' + pl), drawn((S.wide ? 'wd_' : 'st_') + pl), all().length > 2 && hiGet(pl)]), nap(4000)]);
  async function roll() {
    if (rolling || !S.on || S.pg !== 'home' || streetPl() === goalPl()) return; const me = rolling = {}, still = () => rolling === me && S.on && S.pg === 'home';
    try { while (still() && S.plc !== goalPl()) { const to = goalPl(), wide = S.wide; await fetchPl(to); if (still() && to === goalPl() && wide === S.wide) await slide(to); } } catch (e) { console.warn('lobby street', e); if (still()) { S.plc = goalPl(); redraw(); } } finally { rolling = null; }
  }
  async function slide(to) {
    const pg = $('.pg', pgs), O = window.LobbyTown.ORDER, dir = O.indexOf(to) > O.indexOf(S.plc) ? 1 : -1, shown = () => (pg.classList.contains('hi') ? $('#lob-hi img', pg) : $('#lob-bg .str', pg)), o = shown(), sky = $('#lob-bg', pg).firstElementChild.cloneNode(), was = document.createElement('div'), cs = getComputedStyle(o.parentNode);
    was.id = 'lob-was'; was.style.transform = cs.transform; was.style.transformOrigin = cs.transformOrigin; was.append(o.cloneNode());
    S.plc = to; S.cut = 1; try { redraw(); } finally { S.cut = 0; } const bg = $('#lob-bg', pg), n = shown(), old = was.firstChild; if (!bg || !n) return; bg.after(was); bg.firstElementChild.after(sky);
    const A = [], go = (e, k, ms, how = 'linear') => { const a = e.animate(k, { duration: ms, easing: how, fill: 'both' }); A.push(a); return a.finished.then(() => a.cancel(), () => {}); }, run = [go(sky, [{ opacity: 1 }, { opacity: 0 }], calm ? 350 : 900)];
    if (calm) run.push(go(old, [{ opacity: 1 }, { opacity: 0 }], 350));
    else { const a = old.getBoundingClientRect(), b = n.getBoundingClientRect(), D = dir > 0 ? a.right - b.left : b.right - a.left, at = (e, q, x) => `${(x * D * dir / (q.width / (e.offsetWidth || q.width))).toFixed(1)}px 0px`, ease = 'cubic-bezier(.42,.02,.35,1)';
      run.push(go(old, [{ translate: '0px 0px' }, { translate: at(old, a, -1) }], 1000, ease), go(n, [{ translate: at(n, b, 1) }, { translate: '0px 0px' }], 1000, ease)); if (T3) T3.tread(dir, 0.95);
      for (const e of $$('.pl:not(.on3)', pg)) { e.classList.add('walk'); setTimeout(() => e.classList.remove('walk'), 960); } }
    await Promise.race([Promise.all(run), nap(1400)]); was.remove(); sky.remove(); for (const a of A) a.cancel();      // (put away or too busy to draw halfway: the new street's where it belongs now, not still on its way in with nothing beside it)
    if (T3) T3.tread(0);
  }
  // ---- THE MAP (the MAP button): the town over the lobby. Tap a place: the van drives there and you're off. A second tap: there now
  let town = null, van = null;
  function untown(slow) { const e = town; if (!e) return; town = null; if (van) van.skip(); van = null; if (!slow || calm) { e.remove(); return; } e.classList.add('bye'); setTimeout(() => e.remove(), 210); const b = $('.side [data-a="town"]', pgs); if (b) b.focus({ preventScroll: true }); }
  const shutPl = (pl) => C.cardsFor(pl, C.room()).every(m => C.lockedCard(m.id, pl, C.room()));
  function showTown() {
    untown(); hushAll(); const guest = inRoom() && !boss(), e = town = document.createElement('div'), low = S.low, o = { w: S.w, h: S.h, at: goalPl(), places: C.places().map(p => ({ id: p.id, name: plName(p.id), locked: shutPl(p.id) })), pic: (id) => u('tn_' + id), guest, t: (low ? 46 : 62) + S.st, b: (guest ? (low ? 44 : 58) : low ? 12 : 20) + S.sb, l: 12 + S.ins[3], r: (low ? 66 : 12) + S.ins[1] };
    e.className = 'town'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Map'); e.innerHTML = `${whole(window.LobbyTown.draw(o))}<h2>WHERE TO?</h2>${rb('cross', 'town:shut', 'Close the map')}${guest ? '<p>The host picks where you go</p>' : ''}`; e._plan = window.LobbyTown.plan(o); $$('.pad', e).forEach(i => { i.innerHTML = ic('lock'); });
    e.addEventListener('pointerdown', (ev) => { if (van) { ev.preventDefault(); ev.stopPropagation(); van.skip(); } }, true); lob.append(e); $('.rb', e).focus({ preventScroll: true });
  }
  // the game you'd picked stays if it's played there; if not, it's that place's first, and the card and a notice say so
  function goPlace(pl) {
    const p = C.pick(), room = C.room(), c = C.cardOf(p.mode), ok = C.cardsFor(pl, room).filter(m => !C.lockedCard(m.id, pl, room)), same = ok.some(m => m.id === c); if (!ok.length) return false;
    if (!(same && (C.setPick(pl, p.mode) || C.setPick(pl, C.defVar(c)))) && !C.setPick(pl, C.defVar(ok[0].id))) return false;
    const now = C.cardOf(C.pick().mode); S.swap = now !== c ? 1 : 0; S.nw = !!S.swap; redraw(); if (S.swap) toast(`${gmName(c)} isn't on here. It's ${gmName(now)} now`); return true;
  }
  async function drive(pl) {
    const e = town; if (!e || van) return; const guest = inRoom() && !boss(), q = $(`.tp[data-p="${pl}"]`, e), at = goalPl();
    if (guest || shutPl(pl)) { const t = guest && $('p', e) || q; if (t && !calm) t.animate([{ translate: '0px' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0px' }], { duration: 220 }); return; } if (pl === at) { untown(1); return; }
    fetchPl(pl); $$('.tp', e).forEach(b => b.classList.toggle('on', b === q)); if (!calm) { van = window.LobbyTown.drive(e, at, pl); await van; } if (town !== e) return; van = null; untown(1); if (S.on && S.pg === 'home' && !(inRoom() && !boss())) goPlace(pl);
  }
  function sync(first) {
    const c = $('#crowd'); if (!c) return; if (first) ppl.clear();
    const P = all(), n = P.length, m = $('#lob-more'); m.hidden = n <= 10; if (n > 10) m.innerHTML = `<span>+${n - 10} MORE</span> SEE EVERYONE`;      // (first: the names keep off it)
    const capn = slotsFor(n), seen = new Set(), V = hiView(n), L = rows(P, V), tags = [], room = inRoom(), slots = slotsAt(P, L, capn); c.classList.toggle('still', !!first); c.classList.toggle('hi', !!V);      // (hi: the names are smaller from up there, and they're measured below)
    P.slice(0, 10).forEach((p, i) => { const s = L[i]; let o = ppl.get(p.id), neu = false; seen.add(p.id);
      if (o && o.f !== p.f) { o.e.remove(); o.t.remove(); o = null; ppl.delete(p.id); }
      if (!o) { neu = !first && !S.seen.has(p.id); const t = document.createElement('span'); t.className = 'nt'; o = { e: body(p), t, f: p.f }; c.append(o.e, t); ppl.set(p.id, o); if (neu && !calm && T3) { const q = o, id = p.id; q.from = 1; q.e.classList.add('hold'); setTimeout(() => { q.from = 0; q.e.classList.remove('hold'); q.t.classList.remove('hold'); if (T3) T3.here(id); }, 3000); }      // (in 3D they walk in, once their model's here: 3 seconds at most)
       
        if (neu && !calm) { const side = s.x < 0 || (!s.x && i % 2) ? -1 : 1; o.e.style.transform = tf(side * (S.w / 2 + 90), s.y, s.k, s.r); t.style.opacity = 0; t.style.transform = `translate(${side * (S.w / 2 + 90)}px,${-s.y - 120}px) translate(-50%,0)`; o.e.classList.add('walk'); setTimeout(() => o.e.classList.remove('walk'), 720); void o.e.offsetWidth; } if (o.from) o.from = { x: S.w / 2 + (s.x < 0 || (!s.x && i % 2) ? -1 : 1) * (S.w / 2 + 90) }; }
      o.s = s;
      o.e.style.zIndex = s.z; o.e.style.transform = tf(s.x, s.y, s.k, s.r); o.e.setAttribute('aria-label', p.n + (p.you ? '. Change character' : ''));
      o.t.innerHTML = (p.host && room ? ic('crown') : room && p.r ? ic('tick') : '') + `<b>${n <= 4 ? brk(p.n) : esc(p.n)}</b>` + (room && n <= 8 ? sigH(p.id) : ''); o.t.className = 'nt' + (o.from ? ' hold' : '') + (p.you ? ' you' : '') + (room && !p.host && !p.r ? ' nr' : ''); o.t.style.setProperty('--c', p.col || 'transparent'); o.t.style.opacity = 1;
      o.t.classList.toggle('four', n <= 4); o.t.classList.toggle('lng', n <= 4 && long(p.n)); o.t.classList.toggle('sm', n > 6 && !S.wide && !V); for (const r of [0, 1, 2]) o.t.classList.toggle('r' + r, !!V && s.row === r); tags.push({ o, w: o.t.offsetWidth || 80, h: o.t.offsetHeight || 22, i }); });
    seat(tags, L, P, slots);
    for (const [k, o] of ppl) if (!seen.has(k)) { ppl.delete(k); pend.delete(k); if (first || calm) { o.e.remove(); o.t.remove(); } else { o.t.remove(); o.e.classList.add('bye'); setTimeout(() => o.e.remove(), 560); } }
    laid = L.slice(0, n <= 4 ? 4 : Math.min(n, 10)).map((s, i) => ({ s, id: P[i] ? P[i].id : '' })); lay(c, V);
    $$('.slot', c).forEach(e => e.remove()); slots.forEach(q => { c.insertAdjacentHTML('beforeend', `<button type="button" class="slot${q.q ? ' ask' : ''}" data-a="ov:invite" aria-label="Invite a mate" style="z-index:${q.under ? q.z - 1 : 8};left:${q.x - S.w / 2}px;bottom:${S.h - q.y - q.h}px;width:${q.w}px;height:${q.h}px${q.q ? `;--q:${q.q.toFixed(2)}` : ''}">${ic('plus')}INVITE</button>`); });
    viewTo(V, capn, first); const q = $('#lob-n'); if (q) { q.textContent = n; q.hidden = false; }
    S.seen = new Set(P.map(p => p.id)); seatToast(); if (T3) T3.behind(slots.filter(q => q.under)); resay(); stage3(first || calm ? 0 : 1300); if (first) { void c.offsetWidth; requestAnimationFrame(() => c.classList.remove('still')); }
  }

  // ---- what everybody stands on. The plates are 3D, on the same canvas as the people (js/lobbyplate.js); a picture of the very same ones (assets/home/plates.webp,
  // tools/home/plates.mjs: yours, a mate's, one that's waiting for somebody, and a mate's from higher up) stands in till they're there, and under anybody who's
  // a picture still. laid: each place, and who's on it
  let laid = [];
  const stood = (q) => { const o = q.id && ppl.get(q.id); return !!o && !(T3 && T3.ready(q.id)) && !o.e.classList.contains('hold'); };      // (they're a picture for now: so's what's under them)
  function lay(c, V) {
    const have = $$('.plt', c); laid.forEach((q, i) => { let e = have[i]; if (!e) { e = document.createElement('span'); e.className = 'plt'; c.append(e); } const { s } = q, w = 184 * s.k; e.style.cssText = `width:${w}px;height:${w * 0.3375}px;margin:${-w * 0.152}px 0 0 ${-w / 2}px;z-index:${Math.max(0, s.z - 4)};background-position-y:${(i === 0 ? 0 : !q.id ? 2 : V && !S.wide ? 3 : 1) / 3 * 100}%;transform:translate(${s.x.toFixed(1)}px,${(-s.y).toFixed(1)}px)`; });
    have.slice(laid.length).forEach(e => e.remove());
  }
  function plates3(ms = 0) {
    if (!T3) return; const E = $$('#crowd .plt', pgs), up = S.pg === 'home' && T3.plated; T3.plates(S.pg !== 'home' ? [] : laid.map((q, i) => ({ i, x: S.w / 2 + q.s.x, y: S.h - q.s.y, k: 100 * q.s.k, z: q.s.z, big: i === 0, who: q.id, dom: stood(q), v: q.s.v || null })), ms); laid.forEach((q, i) => { if (E[i]) E[i].classList.toggle('on3', up && !stood(q)); });
  }

  // ---------------------------------------------------------------- everyone in 3D, live: the game's own bodies and emotes, with their
  // sounds (js/lobby3d.js), on one see-through canvas among the people here or on the locker's stand. The picture of somebody
  // stands in till their model's ready. T3: the stage. It's made when it's first needed, and gone while a game's on
  let cv = document.createElement('canvas'), T3 = null, M3 = null, making = 0, losses = 0, whirling = false; const pend = new Map();
  const mod3 = () => (M3 ? Promise.resolve(M3) : import('./lobby3d.js').then(M => (M3 = M)));
  // (behind a page's own loading screen (back into a room's game: index.html __seamless) nobody sees the lobby: its 3D people
  // aren't made just to be thrown away as the game loads; made if the lobby shows after all, menu.js lsOff)
  const covered = () => !!window.__seamless && !!document.querySelector('#loadscreen.on');
  // THEIR GARAGE, got ready while you're looking at them, so it's stood there as CARS is tapped (js/garage3d.js ahead): a few ms of it a frame, and it leaves the chip to them till they're up themselves
  let garT = 0; const garage = () => { clearTimeout(garT); garT = setTimeout(() => { if (S.on && !S.away && S.pg === 'squad' && T3 && MOD.cars) MOD.cars.stand(S.who, { chip: chip3, lend: lend3, keep: true, z: S.z }); }, 250); };
  const drop3 = () => { clearTimeout(garT); if (MOD.cars) MOD.cars.off3(); making = Math.abs(making) + 1; if (T3) { const t = T3; T3 = null; try { t.dispose(); } catch (e) { console.warn('lobby3d', e); } } cv.remove(); pend.clear(); $$('.on3, .hold', lob).forEach(e => e.classList.remove('on3', 'hold')); };
  function make3() {
    if (T3 || making < 0 || losses > 5) return; const k = making = Math.abs(making) + 1; making = -k;
    Promise.all([mod3(), Promise.race([window.__swept, new Promise(r => setTimeout(r, 2500))])]).then(([M]) => { if (making !== -k) return; making = k; if (!S.on || S.away || covered() || T3 || !/^(home|squad|camo|cars)$/.test(S.pg)) return; cv.remove(); cv = document.createElement('canvas'); cv.id = 'lob3'; cv.setAttribute('aria-hidden', 'true');
      T3 = M.makeStage(cv, { pic: (ch) => u('s_' + ch), word: (id, w) => { const t = String(w || '').replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u200D|\uFE0F|\u20E3|\*/gu, '').replace(/\s+/g, ' ').trim(); if (!t) return; if (id === 'lock') say(t); else speak(id, t); }, lost: () => { losses++; drop3(); setTimeout(() => stage3(), 700); } });      // (a phone away from the browser can take the graphics away: made again)
      T3.onReady(up3); T3.onFrame(() => follow3()); if (spots) T3.behind(spots.slots.filter(q => q.under)); stage3(); }).catch((e) => { making = Math.abs(making); losses = 9; console.warn('lobby3d', e); for (const q of pend.values()) if (q.btn) q.btn.classList.remove('on', 'wait'); pend.clear(); });
  }
  // (the GUN LOCKER draws its guns with the people's renderer, and the CARS page its garage, made if it isn't there yet: js/camopage.js, js/garage3d.js. null: there's none to be had)
  const px3 = () => Math.min((devicePixelRatio || 1) * S.z, 2 * S.z, Math.sqrt(4.2e6 / (S.w * S.h)));
  const lend3 = (taken, now) => (now ? (T3 && cv._k ? T3.lend(taken, true) : null) : lent3(taken)), chip3 = () => (T3 ? T3.chip() : null);      // (now: there and then, for what's been got ready on it already)
  async function lent3(taken) {
    if (!T3) { make3(); for (const t0 = performance.now(); !T3 && making < 0 && performance.now() - t0 < 20000;) await new Promise(r => setTimeout(r, 40)); }
    const t = T3; if (!t) return null; if (!cv._k && !cv._z) { cv._z = 1; t.size(S.w, S.h, px3()); } return t.lend(taken);
  }
  function up3(id) {
    if (id === 'plates') { plates3(); return; }
    if (!T3 || !T3.ready(id)) { const o = ppl.get(id); if (o) o.e.classList.remove('hold'); plates3(1); return; }
    if (id === 'lock') { const e = $('.spin', pgs); if (e) e.classList.add('on3'); if (whirling && !calm) T3.spin('lock'); whirling = false; } else { const o = ppl.get(id); if (!o) return; if (o.from && o.t.classList.contains('hold')) walkTag(o); o.from = 0; o.e.classList.remove('hold'); o.e.classList.add('on3'); }
    plates3(1); const q = pend.get(id); if (q) { pend.delete(id); if (performance.now() - q.at < 9000) jig(id, q.i, q.btn); }
  }
  // (their name comes in off the side with them, not on its own to a spot with nobody in it)
  function walkTag(o) {
    const s = o.t.style, to = s.transform, x = o.from.x - S.w / 2; s.transition = 'none'; s.transform = to.replace(/^translate\([^,]+/, `translate(${x.toFixed(1)}px`); o.t.classList.remove('hold'); void o.t.offsetWidth;
    s.transition = 'transform 1.3s linear'; s.transform = to; setTimeout(() => { s.transition = ''; }, 1400);
  }
  // who's on the stage, and where. ms: how long anybody new takes to walk in
  function stage3(ms = 0) {
    const here = S.pg === 'home' ? $('#crowd') : S.pg === 'squad' ? $('.pg', pgs) : null; if (!S.on || S.away || covered() || !here) { if (T3) T3.pause(); return; }
    const L = [...ppl].filter(([, o]) => o.s).map(([id, o]) => ({ id, ch: o.f, x: S.w / 2 + o.s.x, y: S.h - o.s.y, k: 100 * o.s.k, z: o.s.z, v: o.s.v || null, hide: S.pg !== 'home', from: o.from }));
    if (S.pg === 'squad') { const { sh, p, cx } = geo(); L.push({ id: 'lock', ch: S.who, x: cx, y: sh - FLR, k: p, z: 9 }); } if (!T3) { if (L.length) make3(); return; }
    T3.recall(); if (cv.parentNode !== here) here.append(cv); const box = S.pg === 'home' ? `left:${-S.w / 2}px;bottom:0;z-index:7;` : 'left:0;top:0;z-index:3;', px = px3(), k = [S.w, S.h, px, box].join();
    if (cv._k !== k) { cv._k = k; cv.style.cssText = box + `width:${S.w}px;height:${S.h}px`; T3.size(S.w, S.h, px); }
    T3.set(L, ms); T3.resume(); for (const [id, o] of ppl) if (T3.ready(id)) o.e.classList.add('on3'); plates3(ms); const e = $('.spin', pgs); if (e) { e.classList.toggle('on3', T3.ready('lock')); garage(); }
  }
  // an emote: 'me' or a mate's id in the lobby, 'lock' on the locker's stand
  function jig(id, i, btn) {
    const o = ppl.get(id), ch = id === 'lock' ? S.who : o && o.f; if (!ch) return; if (btn) { $$('.mv button', lob).forEach(b => b.classList.remove('on', 'wait')); btn.classList.add('on'); }
    const pg = $('.pg', pgs), off = () => { if (btn) btn.classList.remove('on', 'wait'); if (id === 'lock') pg.classList.remove('busy'); }; if (losses > 5) { off(); if (btn) toast('That one did not load. Try again.'); return; }
    if (!T3 || !T3.ready(id)) { if (btn) btn.classList.add('wait'); pend.set(id, { i, btn, at: performance.now() }); return; }
    if (id === 'lock') { $$('.say', lob).forEach(x => x.remove()); pg.classList.add('busy'); T3.front('lock'); } if (!T3.play(id, M3.emoteOf(ch, i), { vol: id === 'me' || id === 'lock' ? 1 : 0.55, done: off })) off();
  }
  addEventListener('rs-jig', (e) => { const { id, k } = e.detail || {}; if (S.on && S.pg === 'home' && k >= 0 && !calm) jig(String(id), k); });
  // a tap on somebody: a little knock away from your finger, and straight back
  function knock(el, ev, id) { const h = $('.ht', el); if (!h || calm || !h.animate) return; const r = el.getBoundingClientRect(), d = ev && ev.clientX > r.left ? -1 : 1; if (T3 && T3.ready(id)) { T3.knock(id, d); return; } h.getAnimations().forEach(a => a.cancel());
    h.animate([{ transform: 'none' }, { transform: `translateX(${d * 7}px) rotate(${d * 2.4}deg)`, offset: 0.22, easing: 'ease-out' }, { transform: `translateX(${-d * 2}px) rotate(${-d * 0.8}deg)`, offset: 0.6 }, { transform: 'none' }], { duration: 300, easing: 'ease-in-out' }); }

  // ---------------------------------------------------------------- the locker's person: turned by a finger, and once round when picked
  function whirl() { if (T3 && T3.ready('lock')) { if (!calm) T3.spin('lock'); } else whirling = true; }
  // what they say, beside their head: their name is under their feet, where this never covers it
  function say(t) { $$('.say', lob).forEach(e => e.remove()); if (S.pg !== 'squad') return; const e = document.createElement('div'); e.className = 'say'; e.setAttribute('role', 'status'); e.textContent = t; lob.append(e);
    const { sh, p, cx } = geo(), hy = sh - FLR - (HT[S.who] - 0.13) * p, top = Math.max(56 + S.st, Math.min(62 + S.st, hy - 20)), h = e.offsetHeight; if (S.wide) { e.style.left = 'auto'; e.style.right = S.w - cx + 0.36 * p + 'px'; e.style.maxWidth = '210px'; } e.style.top = top + 'px'; e.style.setProperty('--ty', Math.max(8, Math.min(h - 30, hy - top - 8)) + 'px'); setTimeout(() => e.remove(), 3200); }
  lob.addEventListener('pointerdown', (ev) => { const e = ev.target.closest('.spin'); if (!e) return; const x = ev.clientX, y0 = T3 ? T3.yaw('lock') : 0; let mv = 0, lx = x, lt = ev.timeStamp, v = 0; try { e.setPointerCapture(ev.pointerId); } catch (er) {}
    const at = (cx) => y0 + (cx - x) / S.z * 0.0145, m = (q) => { if (Math.abs(q.clientX - x) / S.z > 4) mv = 1; if (!mv || !T3) return; const dt = Math.max(1, q.timeStamp - lt) / 1000; v = 0.6 * v + 0.4 * ((q.clientX - lx) / S.z * 0.0145 / dt); lx = q.clientX; lt = q.timeStamp; T3.turn('lock', at(q.clientX)); S.spun = true; const h = $('.hint', pgs); if (h) h.remove(); };
    const off = () => e.removeEventListener('pointermove', m), up = (q) => { off(); if (!mv) say(SO[e.dataset.spin].l); else if (T3) T3.turn('lock', T3.yaw('lock'), q.timeStamp - lt > 90 || calm ? 0 : Math.max(-9, Math.min(9, v))); };
    e.addEventListener('pointermove', m); e.addEventListener('pointerup', up, { once: true }); e.addEventListener('pointercancel', off, { once: true }); });

  // (a swipe on what's round them, or on whoever's either side: the next one along. On the person it's them that turns)
  const nextOne = (d) => ACT.who(SQ[(SQ.findIndex(q => q.id === S.who) + d + SQ.length) % SQ.length].id);
  lob.addEventListener('pointerdown', (ev) => { if (S.pg !== 'squad' || S.ov || !ev.target.closest('.lock') || ev.target.closest('.spin, .ln, .bs, .pal, .hd')) return; const x = ev.clientX, y = ev.clientY, m = (q) => { const a = (q.clientX - x) / S.z, b = (q.clientY - y) / S.z; if (Math.abs(a) < 34 || Math.abs(a) < 1.4 * Math.abs(b)) return; off(); S.swp = performance.now(); nextOne(a < 0 ? 1 : -1); }, off = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
    addEventListener('pointermove', m); addEventListener('pointerup', off); addEventListener('pointercancel', off); });

  // ---------------------------------------------------------------- getting about. base(): the old screen the lobby sits on
  const base = () => (mp.net && mp.net.connected ? 'room' : 'players');
  let own = null;
  function go(pg) { const s = C.screen(); S.ov = null; S.dance = S.emo = false; S.sure = ''; if (pg === 'squad') S.who = C.char(); if (S.pg === 'cars' && MOD.cars) MOD.cars.fresh(); S.pg = pg; if (s !== base() && s !== 'players' && s !== 'room' && s !== 'ready') { own = pg; C.show(base(), -1); own = null; } draw(1); }
  const open = (t) => { S.sure = ''; S.ov = { t, nw: 1 }; drawOv(); }, shut = () => { S.ov = null; S.sure = ''; drawOv(); };
  const redraw = () => { const o = S.ov; draw(); if (o) { S.ov = o; } };
  const PAGE = { players: 'home', ready: 'home', room: 'home', place: 'games', mode: 'games', squad: 'squad', mp: 'room', mpchar: 'home' };
  const live = () => root.classList.contains('lob') && !document.body.classList.contains('hero-vr');
  let last = '';
  function follow() {
    const s = C.screen(), want = PAGE[s], on = live() && !!want && !C.gone(), moved = s !== last; last = s;
    if (on !== S.on) { S.on = on; lob.hidden = !on; root.classList.toggle('lob-on', on); if (!on) { drop3(); turn++; S.pg = S.plc = ''; S.swap = 0; untown(); S.ov = null; pgs._pg = ''; pgs.innerHTML = ovs.innerHTML = ''; ppl.clear(); hushAll(); spots = null; S.seen = new Set(); return; } S.away = false; if (!got) fetchPages();      /* (back from a game, or straight here: they're got again) */ size(1); const d = $('#lob-bring'); if (d) d.remove(); }
    if (!on || own) return;
    if (!moved && S.pg) return;
    C.fixPick(); const keepOv = S.ov && /^(invite|lobby)$/.test(S.ov.t) && s === 'room' ? S.ov : null; S.pg = want; S.ov = keepOv; S.dance = S.emo = false;
    if (s === 'squad') S.who = C.char(); if (s === 'mpchar') S.ov = { t: 'chr', nw: 1 };
    if (s === 'room') { S.asked = new Set(); if (boss()) { if (S.want) { const w = S.want; S.want = null; if (C.setPick(w.place, w.mode)) S.nw = true; } if (mp.sayPick) mp.sayPick(); } }
    sig = ''; draw(1);
  }
  addEventListener('rs-screen', follow); new MutationObserver(follow).observe($('#start'), { attributes: true, attributeFilter: ['class'] });
  const vrWatch = new MutationObserver(() => { if (headset()) follow(); }); for (const e of [document.body, root]) vrWatch.observe(e, { attributes: true, attributeFilter: ['class'] });
  // (a finger on a button: news that comes in then is drawn once it lifts. An iPhone drops a press if its button was swapped for a new one under the finger)
  // (it's drawn after the press has done its job, not just after the finger's up: the press comes a moment later, and on a slow phone that
  // can be longer than any wait. No press (a scroll, a long hold): half a second after, and once more round for one that's queued)
  let held = 0; const due = new Map(), easy = (k, f) => () => { if (held && performance.now() - held < 3000) due.set(k, f); else f(); };
  const settle = (...ms) => { const h = held; if (h) setTimeout(() => { if (held !== h) return; if (ms.length > 1) { settle(...ms.slice(1)); return; } held = 0; const q = [...due.values()]; due.clear(); for (const f of q) f(); }, ms[0]); };
  lob.addEventListener('pointerdown', () => { held = performance.now(); }, true); addEventListener('pointerup', () => settle(450, 60), true); addEventListener('pointercancel', () => settle(60), true); addEventListener('click', () => settle(0), true);
  // someone came, went, got ready, changed character: only what changed is drawn again
  let sig = '', names = new Map();
  addEventListener('rs-lobby', easy('lobby', () => {
    if (!S.on) return; const P = all(), s = JSON.stringify([P.map(p => [p.id, p.n, p.f, p.r, p.host, p.col, p.fc, p.fp]), mp.locked, C.max(), mp.hostPick, inRoom() && boss(), C.pick(), mp.RO && { ...mp.RO.roomOpts }, P.map(p => !!mp.net && !!window.RSSig && window.RSSig.of(mp.net, p.id) !== null)]); if (s === sig) return; const fresh = !sig; sig = s;
    const now = new Map(P.filter(p => !p.you).map(p => [p.id, p.n])); if (!fresh && inRoom()) { for (const [k, n] of now) if (!names.has(k)) toast(n + ' is in'); for (const [k, n] of names) if (!now.has(k)) toast(n + ' has gone'); } names = now;
    C.fixPick(); if (S.pg === 'home') { const d = $('.deck', pgs), h = S.dance ? '' : deck(); if (h && d && d.outerHTML !== h) keep(() => { d.outerHTML = h; }); sync(); roll(); } else if (S.pg === 'room' || S.pg === 'games') draw();
    if (S.ov) drawOv();
  }));
  addEventListener('rs-chat', () => { if (!S.on) return; const c = $('#lob-chat'); if (c) { c.innerHTML = chatHTML(); c.scrollTop = c.scrollHeight; S.chatN = C.roomChat.filter(x => !x.sys).length; return; } const b = $('#lob-un'); if (b) { const n = unreadChat(); b.hidden = !n; b.textContent = n > 9 ? '9+' : n; } });
  let restT = 0; addEventListener('rs-chatrest', (e) => { if (!S.on) return; const s = e.detail || 8; toast(`Easy! The chat's back in ${s} second${s === 1 ? '' : 's'}`); lob.classList.add('hush'); clearTimeout(restT); restT = setTimeout(() => lob.classList.remove('hush'), s * 1000); });
  addEventListener('rs-status', easy('status', () => { if (!S.on) return; const t = statusText(); if (S.ov && S.ov.t === 'invite') drawOv(); else if (S.pg === 'room') draw(); else toast(t); }));
  addEventListener('rs-locks', easy('locks', () => { if (!S.on) return; if (C.fixPick() && S.pg === 'home') { redraw(); return; } if (S.pg === 'games') draw(); }));
  const fr = () => { if (!S.on) return; if (S.pg === 'home') { const b = $('.hd [data-a="bell"]', pgs), on = F() && F().state.avail === true; if (!!b !== !!on) { redraw(); return; } if (b) { const e = $('em', b), n = F().unread(); e.hidden = !n; e.textContent = n > 9 ? '9+' : n; } } if (S.ov && /^(lobby|invite)$/.test(S.ov.t)) drawOv(); };
  addEventListener('rs-friends', easy('friends', fr));

  // THE SIGN'S EDIBLE (the owner, 2026-12-24): a tap anywhere on it takes a bite out of some letter or other (two for RONNIE's, one
  // for SIMULATOR's: 21 to finish it). All gone, and only then: a burp, it pops back, and it can't be done again for 3 s. Left alone half eaten for six and a half seconds, it grows back
  let signRest = 0, growT = 0;
  const eatSnd = (n) => import('./audio.js').then(A => { try { A.initAudio(); A.sfx(n, null, 0.8); } catch (e) {} }).catch(() => {});
  function nibble() {
    const letters = $$('.lgo i', pgs), left = EAT.map((n, q) => q).filter(q => EAT[q] < full(q)); if (letters.length !== 15 || !left.length || performance.now() < signRest) return;
    const q = left[Math.floor(Math.random() * left.length)], i = letters[q], big = q < 6, r = i.getBoundingClientRect(), gone = ++EAT[q] >= full(q), last = gone && left.length === 1;
    i.classList.toggle('bit', !gone); i.classList.toggle('ate', gone); if (!gone) i.style.setProperty('--m', biteOf(q));
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    eatSnd(last ? 'burp' : big ? 'chomp' : 'munch');
    if (!calm) { const o = lob.getBoundingClientRect(), k = o.width / (lob.offsetWidth || 1) || 1; for (let c = 0; c < 7; c++) { const d = document.createElement('span'), z = 3 + Math.random() * 5, a = Math.random() * 6.28, f = 18 + Math.random() * 34; d.className = 'crumb'; d.style.cssText = `left:${(r.left + r.width / 2 - o.left) / k}px;top:${(r.top + r.height * 0.55 - o.top) / k}px;width:${z}px;height:${z}px;background:${big && c % 2 ? '#f6e7c8' : c % 3 ? '#f0b440' : '#b07f22'}`; lob.append(d);
      d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * f}px,${Math.sin(a) * f * 0.6 - 10}px)`, opacity: 1, offset: 0.4 }, { transform: `translate(${Math.cos(a) * f * 1.4}px,${70 + Math.random() * 50}px) rotate(200deg)`, opacity: 0 }], { duration: 620 + Math.random() * 260, easing: 'ease-out' }).onfinish = () => d.remove(); } }
    if (last) signRest = performance.now() + 700 + 3000; clearTimeout(growT); growT = setTimeout(() => {
      let n = 0; $$('.lgo i', pgs).forEach((e, q) => { const was = EAT[q]; if (!was) return; e.classList.remove('bit', 'ate'); e.style.removeProperty('--m'); if (!calm) e.animate([{ transform: `scale(${was < full(q) ? 0.75 : 0})` }, { transform: 'scale(1.2)', offset: 0.6 }, { transform: 'none' }], { duration: 380, delay: n++ * 22, easing: 'ease-out', fill: 'backwards' }); });
      EAT.fill(0); if (last && S.on && S.pg === 'home') eatSnd('ready');
    }, last ? 700 : 6500);
  }
  // (anywhere on it: between the letters, and where one's been eaten, as well. A button or a notice on top of it is still itself)
  lob.addEventListener('pointerdown', (ev) => { const T = ev.target; if (S.pg !== 'home' || S.ov || (T.closest && T.closest('button, a, input, .toast, .bub, .ovl'))) return; for (const l of $$('.lgo > span', pgs)) { const a = l.firstElementChild.getBoundingClientRect(), b = l.lastElementChild.getBoundingClientRect(); if (ev.clientX > a.left - 12 && ev.clientX < b.right + 12 && ev.clientY > a.top - 10 && ev.clientY < a.bottom + 14) { nibble(); return; } } });

  // ---------------------------------------------------------------- what the buttons do (data-a="what:with")
  const need = async (f) => { const t = await f(); toast(t === 'sent' ? 'Invite sent' : t && !/^https?:/.test(t) ? t : t || ''); };
  const click = (s) => { const b = $(s); if (b) b.click(); };
  const ACT = {
    none() {}, back() { const one = S.pg === 'camo' ? $('#lob-camo .gc.open') : S.pg === 'cars' ? $('#lob-cars.open') : null; if (one) { one.dispatchEvent(new Event('gcback')); return; } if (S.pg === 'cars') { const w = S.who; go('squad'); if (S.who !== w) { S.who = w; draw(); } return; } go(S.pg === 'camo' ? 'squad' : 'home'); }, tab(p) { if (p !== S.pg || S.ov) go(p); }, go(p) { go(p); }, close() { if (C.screen() === 'mpchar') { mp.pendingJoin = null; go('home'); return; } shut(); },
    ov(t) { if (t === 'invite') { if (mp.locked) { toast('Unlock the lobby first'); return; } open(t); if (!inRoom()) ACT.host(); return; } open(t); },
    title() { C.show('title', -1); }, settings() { click('#cog'); }, how() { C.show('how'); }, bell(e) { if (F()) F().bell(e); }, friends(v) { if (S.ov) shut(); if (F()) F().open(v); }, pstats() { lbMod().then(L => L.openStats()).catch(() => toast("Can't open that just now")); },
    host() { click('#mp-host2'); }, retry() { click('#devmp-retry'); }, rejoin() { click('#rejoin-btn'); }, clearclosed() { click('#last-close .lc-clear'); shut(); redraw(); },
    join() { const c = S.join.trim(); if (!/^[A-Z0-9]{4}$/.test(c)) { toast('Type the 4-letter code your mate gave you.'); return; } const i = $('#lob-code'); if (i) i.blur(); C.join(c); }, joinroom() { click('#char-next'); },
    leave() { shut(); click('#room-leave'); go('home'); toast('You left the lobby'); },
    share() { need(C.share); }, copy() { need(C.copy); },
    lock() { C.setOpt('lock', !mp.locked); toast(mp.locked ? 'Lobby locked' : 'Lobby open'); }, setopt(k, v) { C.setOpt(k, v); drawOv(); },
    next(k) { const RO = mp.RO, d = RO && RO.OPT_DEFS.find(q => q.k === k), V = d ? d.vals : []; if (!V.length) return; ACT.setopt(k, V[(V.findIndex(v => String(v[0]) === String(RO.roomOpts[k])) + 1) % V.length][0]); }, bots(v) { C.setOpt('botDiff', v); drawOv(); }, fake(n) { click(`#room-fakes button[data-f="${n}"]`); setTimeout(drawOv, 60); },
    kick(id) { if (S.sure !== id) { S.sure = id; drawOv(); return; } S.sure = ''; C.kick(id); drawOv(); },
    whois(id) { S.sel = id; S.sure = ''; drawOv(); },
    // a mate who's on: asked in, with the lobby opened first if it isn't. One who isn't on: your room's link, to send them however you like
    async opened() { if (!net()) { ACT.host(); for (const t0 = performance.now(); !(net() && mp.net.code) && S.on && performance.now() - t0 < 15000;) await nap(120); if (!net()) { toast("Couldn't open your lobby. Try again."); return false; } } await F().hb(); return true; },
    async ask(id, el) { if (el && el.tagName) { el.disabled = true; el.textContent = '…'; } if (await ACT.opened()) await ACT.inv(id, document.createElement('i')); else drawOv(); },
    async askall(el) { if (el && el.tagName) { el.disabled = true; el.textContent = 'ASKING…'; } if (!await ACT.opened()) { drawOv(); return; } const f = F(), L = f.state.friends.filter(x => x.on && !all().some(p => p.fc === x.id) && !(S.asked && S.asked.has(x.id))).slice(0, 8); let n = 0, why = '';
      for (const x of L) { const j = await f.api({ a: 'invite', id: x.id }); if (j && j.ok) { n++; (S.asked = S.asked || new Set()).add(x.id); } else why = (j && j.error) || "Couldn't send that. Try again."; } drawOv(); toast(n ? `Asked ${n} of your mates` : why || 'You have asked them all'); },
    text() { if (inRoom()) ACT.share(); else ACT.ov('invite'); },
    async addf(fc, k, el) { if (typeof k !== 'string') return; el.disabled = true; el.textContent = '…'; const j = await F().api({ a: k === 'asksyou' ? 'accept' : 'add', id: fc }); if (!j || j.error) toast((j && j.error) || "Couldn't reach the server. Try again."); await F().hb(); drawOv(); },
    async inv(id, el) { el.disabled = true; el.textContent = '…'; const j = await F().api({ a: 'invite', id }); if (j && j.ok) (S.asked = S.asked || new Set()).add(id); else toast((j && j.error) || "Couldn't send that. Try again."); drawOv(); },
    // the game
    town(pl) { if (typeof pl !== 'string') showTown();      // (pressed: it's handed the button itself)
      else if (pl === 'shut') untown(1); else drive(pl); }, guestpick() { toast('The host picks the game'); }, flt(f) { S.flt = f; draw(); const s = $('.sc', pgs); if (s) s.scrollTop = 0; },
    mode(id) { const P = placesOf(id), p = picked() || C.pick(), room = C.room() || !!gm(id).mp, ok = P.filter(q => !C.lockedCard(id, q.id, room)); const at = (ok.find(q => q.id === S.flt) || ok.find(q => q.id === p.place) || ok[0] || P[0]).id, V = C.VARIANTS[id] && C.VARIANTS[id](room), vs = V && V.o.map(o => o[0]); S.pick = { id, place: at, v: vs ? (vs.includes(p.mode) ? p.mode : vs.includes(C.defVar(id)) ? C.defVar(id) : vs[0]) : C.defVar(id) }; open('mode'); },
    place(p) { S.pick.place = p; $$('.wh', ovs).forEach(b => { const on = b.dataset.a === 'place:' + p; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }, opt(v) { S.pick.v = v; drawOv(); },
    select() { const d = S.pick; if (gm(d.id).mp && !C.room() && d.v !== gm(d.id).solo) { S.want = { place: d.place, mode: d.v }; S.swap = 0; go('home'); ACT.ov('invite'); toast('This one needs your mates'); return; } if (!C.setPick(d.place, d.v)) { toast('That one is locked just now'); return; } S.swap = 0; go('home'); S.nw = true; redraw(); },
    start() { const w = C.waiting(); if (w.length) { toast('Not ready yet: ' + w.map(p => p.name || 'someone').join(', ')); return; } const p = C.pick(); if (C.lockedCard(C.cardOf(p.mode), p.place, C.room())) { toast('That game is locked just now'); go('games'); return; } C.go(); },
    ready() { C.setReady(!mp.ready); },
    // people
    poke(id, el, ev) { if (id === 'me') { open('chr'); return; } knock(el, ev, id); }, who(id, el) { if (el && el.tagName && el.closest('.nb') && performance.now() - (S.swp || -999) < 500) return;      // (that was a swipe, and it's done)
      if (id !== S.who) { S.who = id; if (T3) T3.stop('lock'); $('.pg', pgs).classList.remove('busy'); draw(); } whirl(); }, emo() { S.emo = !S.emo; if (!S.emo && T3) T3.stop('lock'); draw(); }, act(i, el) { jig('lock', +i, el); }, speak() { say(SO[S.who].l); },
    pal(id) { C.setChar(id); draw(); toast("You're " + SO[id].n); }, chr(id) { C.setChar(id); drawOv(); if (S.pg === 'home' || S.pg === 'pro') under(); },
    dance() { S.dance = !S.dance; if (!S.dance && T3) T3.stop('me'); draw(); }, jig(i, el) { jig('me', +i, el); if (net()) mp.net.send({ t: 'jig', k: +i }); },
    chat(t) { C.chat(t); }, send() { const i = $('#lob-say'); if (!i || !i.value.trim()) return; C.chat(i.value); S.draft = i.value = ''; }, board(b) { S.tab = b; draw(); }, sbd(b) { sbd[S.tab] = b; const e = $('#lob-lb'); if (e) e.innerHTML = boardHTML(); getBoard(S.tab); },
  };
  const under = () => { const o = S.ov; S.ov = null; draw(); S.ov = o; if (o) drawOv(); };      // (the page behind a pop-up, drawn again)
  lob.addEventListener('click', (ev) => { const e = ev.target.closest('[data-a]'); if (!e || !lob.contains(e)) return; const [a, ...r] = e.dataset.a.split(':'); if (e.tagName === 'BUTTON' && !/^(poke|chat|jig|act)$/.test(a)) C.blip(520, 0.04); if (ACT[a]) ACT[a](...r, e, ev); });
  lob.addEventListener('input', (ev) => { const t = ev.target; if (t.id === 'lob-code') { t.value = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); S.join = t.value; } if (t.id === 'lob-say') S.draft = t.value; });
  lob.addEventListener('keydown', (ev) => { const e = ev.target.closest('.spin'); if (e && /^Arrow(Left|Right)$/.test(ev.key)) { if (T3) T3.turn('lock', T3.yaw('lock') + (ev.key === 'ArrowRight' ? 0.4 : -0.4)); ev.preventDefault(); } if (e && ev.key === 'Enter') say(SO[e.dataset.spin].l); if (ev.key === 'Enter' && ev.target.id === 'lob-code') ACT.join(); if (ev.key === 'Enter' && ev.target.id === 'lob-say') ACT.send(); });
  document.addEventListener('keydown', (ev) => { if (ev.key !== 'Escape' || !S.on || $('body > .frm, #lb-modal') || !($('#settings') || { hidden: true }).hidden) return; if (town) untown(1); else if (S.ov) ACT.close(); else if (S.pg !== 'home') go('home'); });

  // ---------------------------------------------------------------- THE TITLE: PLAY asks your name on a pub sign if you
  // haven't got one, then you go in through his mouth (a real tap only: pressed by a script, it's straight in)
  const pb = $('#start .playbtn'); let down = -9999, diving = 0, pass = false;
  pb.innerHTML = 'PLAY'; pb.addEventListener('pointerdown', () => { down = performance.now(); });
  const inYouGo = () => { pass = true; S.iris = !calm; try { pb.click(); } finally { pass = false; } };
  function dive() {
    if (diving) return; const h = window.ronnieHero; if (calm || !h || !h.dive) { inYouGo(); return; }
    diving = 1; root.classList.add('lob-dive'); const g = document.createElement('i'); g.id = 'lob-gulp'; document.body.appendChild(g); let d = 0;
    const once = () => { if (d) return; d = 1; inYouGo(); diving = 0; setTimeout(() => { root.classList.remove('lob-dive'); g.remove(); }, 60); }; try { h.dive(once); } catch (e) { once(); } setTimeout(once, 1500);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#start .playbtn'); if (!b || pass || !live()) return; const f = F(), real = performance.now() - down < 1500;
    if (diving) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (f && f.needName && f.needName()) { e.preventDefault(); e.stopImmediatePropagation(); root.classList.add('lob-ask'); f.askName('first', () => { root.classList.remove('lob-ask'); dive(); }); return; }
    if (real) { e.preventDefault(); e.stopImmediatePropagation(); dive(); }
  }, true);
  addEventListener('rs-screen', () => root.classList.remove('lob-ask'));
  // The title never moves: a finger on it feeds Ronnie or presses PLAY, and that's all. (An iPhone also slides the whole page up for its
  // keyboard, and can leave it there when the keyboard goes.)
  const still = () => { const t = $('.screen[data-s="title"]'); for (const e of [t, $('#start'), document.scrollingElement, document.body]) if (e && e.scrollTop) e.scrollTop = 0; if (scrollY) scrollTo(0, 0); };
  $('.screen[data-s="title"]').addEventListener('touchmove', (e) => { if (live() && e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener('rs-screen', () => { if (live()) still(); }); document.addEventListener('focusout', () => setTimeout(() => { if (live() && !(document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))) still(); }, 80));

  // EVERY PICTURE OF EVERY PAGE IS HERE BEFORE ITS PAGE IS OPENED (the owner, 2026-12-25: "should already be there when clicking on the page"). They're fetched while you're
  // on the title, once his head's in (js/ahead.js: nothing else has the line meanwhile), the likeliest first and ten at a time, and held on to (HELD) while you're on the menus:
  // a page's picture is then only a matter of putting it up. A game starting lets go of them (away, below); back from it, they come out of the browser's own store.
  // A new page's pictures go in this list, or in its own module's ahead()
  const HELD = new Map(), holdPic = (src) => { let e = HELD.get(src); if (!e) { const im = new Image(); e = { im }; HELD.set(src, e); e.p = new Promise(r => { im.onload = () => r(true); im.onerror = () => { HELD.delete(src); r(false); }; im.src = src; }); } return e.p; };
  let getting = null, got = false; const off = () => C.gone() || C.going(), carsMod = () => import('./salad/locker.js').then(M => (MOD.cars = M)), camoMod = () => (MOD.camo ? Promise.resolve(MOD.camo) : import('./camopage.js').then(M => (MOD.camo = M))), trophyMod = () => (MOD.trophies ? Promise.resolve(MOD.trophies) : import('./trophypage.js').then(M => (MOD.trophies = M)));
  function picList() {
    const c = C.char(), ids = [c, ...SQ.map(q => q.id).filter(q => q !== c)], pls = [streetPl(), ...C.places().map(p => p.id).filter(p => p !== streetPl())], str = (p) => [u('sk_' + p), u((S.wide ? 'wd_' : 'st_') + p)], now = 'm_' + C.cardOf(C.pick().mode), f = F();
    return [...str(pls[0]), u('plates'), u('s_' + c), u('b_' + c), u(now), face(c), u('icons'), u('wall2'), ...SQ.map(q => wide(q.id)), ...Object.keys(D.GAMES).map(k => u('m_' + k)), ...['stage', 'podium', 'rail', 'set_bar', 'chalk'].map(u), u('t_' + c), ...(f && f.faces ? [f.faces()[0]] : []),
      ...ids.map(face), () => camoMod().then(M => M.near(1)), ...pls.map(p => u('tn_' + p)), () => window.__howto.smallCards(), ...['cup1', 'cup2', 'cup3', 'pubsign', 'chain2', 'brush', 'life_dogs'].map(u), ...ids.map(q => u('s_' + q)), ...ids.map(q => u('b_' + q)), ...ids.map(q => u('t_' + q)), ...pls.slice(1).flatMap(str)];
  }
  const many = async (L, n) => { let i = 0; const one = async () => { while (i < L.length && !off()) { const k = L[i++]; await (typeof k === 'string' ? holdPic(k) : Promise.resolve(k()).catch(() => {})); } }; await Promise.all(Array.from({ length: n }, one)); };
  const fetchPages = () => getting || (getting = (async () => {
    if (off() || !live()) return; got = true; const f = F(), M = camoMod().then(M => M.ahead().then(() => M)).catch(() => null), T = trophyMod().then(M => M.artIn().then(() => M)).catch(() => null);      // (the two pages with files of their own)
    await many(picList(), 10); if (off()) return; carsMod().then(M => M.ahead()).catch(() => {});      // (ROCKET LEAGUE's cars, trails and balls: one file)
    // (then whoever you are in 3D, for the lobby, the camos' sheets, the one it opens on first, and everybody's face for FRIENDS. Meanwhile, once he's in and moving: the trophies' pictures
    // are drawn, and the first pages' unpacked, and everything that's a background (an <img> says for itself that it's to be unpacked with its page), one at a time)
    const three = mod3().then(M => M.ahead(C.char())).catch(() => {}), made = (async () => { const { after } = await import('./breath.js'); await after('ronnie', 'his food'); const Y = await T; if (Y && !off()) await Y.ahead(off);
      const L = picList(), backs = L.filter(k => typeof k === 'string' && /home\/(icons|plates|wall2|rail|chalk|brush|pubsign|chain2|life_|t_)/.test(k)); for (const k of new Set([...L.slice(0, 28), ...backs])) { if (off()) return; const e = HELD.get(k); if (e && e.im.decode) await e.im.decode().catch(() => {}); } })().catch(() => {});
    const K = await M; if (K && !off()) await many(K.files(), 6); await many(f && f.faces ? f.faces().map(x => () => holdPic(x)) : [], 6); if (K && !off()) await K.near(3); await made; if (!off() && window.gameNotes) window.gameNotes();
  })().catch((e) => console.warn('pages', e)).then(() => { getting = null; if (off()) letGo(); }));
  const letGo = () => { got = false; const keep = new Set(SQ.map(q => face(q.id))); for (const [k, e] of HELD) if (!keep.has(k)) { e.im.onload = e.im.onerror = null; HELD.delete(k); }      // (everybody's face stays, 8 KB each: a game's own screens have them too)
    for (const M of Object.values(MOD)) M.letGo(); };
  // where Ronnie goes on the title: centred between the logo and PLAY, as big as fits, his food in a ring round him (ronnieHero.js layout)
  function heroLayout() {
    const bx = $('.herobox'), W = (bx && bx.clientWidth) || innerWidth, H = (bx && bx.clientHeight) || innerHeight, l = $('#logo'), side = W > H && H <= 520, a = side ? 8 : l.offsetTop + l.offsetHeight + 10, mb = pb.offsetParent, b = side ? H - 8 : (mb && mb.offsetHeight ? mb.offsetTop + pb.offsetTop : H - 90) - 6;
    const q = Math.min((side ? W * 0.42 : Math.min(W, 390 + (W - 390) * 0.55)) / 393, (b - a - 14) / 372), cy = (a + b) / 2 + 4 * q, hb = $('.herobox'); if (hb) { hb.style.setProperty('--hy', Math.round(H - cy + 122 * q) + 'px'); hb.style.setProperty('--hx', Math.round(W / 2) + 'px'); }      // (--hy: the top of his head, for his speech bubble)
    return { mid: cy / H, spread: side ? 1.1 : 1.75, wide: W / (327.5 * q), ry: Math.max(0.24, Math.min(0.47, (b - a) / 2 / (327.5 * q) / 1.133 - 0.12)) };
  }
  // ---------------------------------------------------------------- MAIN MENU in a game, as the host with mates in: do they come too?
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#pause-quit'), R = window.RS && window.RS.renderer; if (!b || !live() || !net() || !mp.net.host || !mp.net.players.size || !mp.bringAll || (R && R.xr && R.xr.isPresenting)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if ($('#lob-bring')) return; const n = mp.net.players.size, d = document.createElement('div'); d.id = 'lob-bring'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'lob-br-h');
    d.innerHTML = `<div><h2 id="lob-br-h">BRING THE LOBBY WITH YOU?</h2><p>${n === 1 ? 'Your mate' : 'Your ' + n + ' mates'} can come back to the main menu too.</p><button type="button" class="y" data-b="all">BRING EVERYONE</button><button type="button" data-b="me">JUST ME<small>They carry on without you</small></button><button type="button" data-b="no">STAY IN THE GAME</button></div>`; document.body.append(d); $('.y', d).focus({ preventScroll: true });
    const shutIt = () => { d.remove(); document.removeEventListener('keydown', key, true); }, key = (k) => { if (!d.isConnected) return document.removeEventListener('keydown', key, true); if (k.key === 'Escape') { k.preventDefault(); k.stopImmediatePropagation(); shutIt(); } }; document.addEventListener('keydown', key, true);
    d.addEventListener('click', (k) => { const q = k.target.closest('[data-b]'); if (!q) return; const w = q.dataset.b; shutIt(); if (w === 'all') { if (!mp.bringAll()) window.__gameExit('lobby'); } else if (w === 'me') window.__gameExit('title', { leaveRoom: true }); });
  }, true);
  size(1); follow();

  window.LobbyUI = {
    on: () => S.on || (live() && C.screen() === 'title' && !C.gone()), state: S, act: ACT, toast, speak, follow, heroLayout, get spots() { return spots && { ...spots, fixed: fixed(), said: [...said.values()].filter(b => b.at).map(b => ({ id: b.id, ...b.at })), mute: [...said.values()].filter(b => !b.at).map(b => b.id) }; }, three: () => T3,
    // (a game that ended while the phone had it closed: said over the home page as soon as that's up, menu.js sayEnded)
    ended(t) { S.ended = String(t || ''); let n = 0; const up = () => { if (S.on && S.pg === 'home') open('ended'); else if (++n < 40) setTimeout(up, 100); }; up(); },
    stage: () => stage3(),
    fetchPages, get held() { return HELD.size; }, away() { S.away = true; drop3(); letGo(); },      // (a game's loading: menu.js go)
    // the phone's BACK: true if there was something here to shut or go back from
    back() { const st = $('#settings'); if (st && !st.hidden) { click('#set-close'); return true; } const lb = $('#lb-modal .close'); if (lb) { lb.click(); return true; } if (!S.on) return false; if (S.ov) { ACT.close(); return true; } if (S.pg !== 'home') { ACT.back(); return true; } return false; },
  };
})();
