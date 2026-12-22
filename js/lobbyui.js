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
// The look: css/lobby.css. Pictures and their sizes: js/lobbydata.js, assets/home. Tests: tests/newlobby.test.mjs
(function () {
  'use strict';
  const C = window.MenuCore, D = window.LobbyData, root = document.documentElement;
  if (!C || !D || !root.classList.contains('lob')) return;
  const { ICON, M, PF, TOP, HT, GAMES } = D, mp = C.mp;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const u = (k) => `./assets/home/${k}.webp`, F = () => window.RSFriends;
  const face = (id) => `./assets/portraits/${id === 'aidan' ? 'aidano' : id}.webp${window.FACE_V || ''}`;
  const ic = (n) => `<span class="ico" aria-hidden="true">${ICON[n] || ICON.star}</span>`;
  const SQ = D.SQ.map(([id, n, c, t, l, e]) => ({ id, n, c, t, l, e })), SO = Object.fromEntries(SQ.map(s => [s.id, s]));
  const plName = (id) => (C.PLACES.find(p => p.id === id) || {}).name || '', gm = (id) => C.MODES.find(m => m.id === id) || C.MODES[0], gmName = (id) => C.plain(gm(id).name);
  const num = (v) => Number(v || 0).toLocaleString('en-GB');

  // S: what's showing. pg the page, ov the pop-up, look '2d' (drawn) or '3d' (the model), dance the emotes tray's open
  const S = { pg: '', ov: null, look: LS.get('rs_look', '3d') === '2d' ? '2d' : '3d', dance: false, who: C.char(), emo: false, spun: false, sure: '', flt: 'all', pick: null, want: null, tab: 'eatoff', join: '', w: 390, h: 844, z: 1, wide: false, low: false, on: false, iris: false, nw: false, seen: new Set(), chatN: 0, draft: '' };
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
  const colOf = (id) => { try { return (window.RSPcol && mp.net && window.RSPcol.pcolOf(mp.net, id)) || ''; } catch (e) { return ''; } };
  const me = () => ({ id: 'me', n: C.nameOf(), f: C.char(), d3: S.look === '3d', r: !!mp.ready, host: boss(), you: 1, col: colOf('me') });
  const known = (c) => (SO[c] ? c : c === 'aidano' ? 'aidan' : 'ronnie');
  const all = () => [me(), ...(mp.net ? [...mp.net.players.values()].map(p => ({ id: String(p.id), n: String(p.name || 'Someone').slice(0, 16), f: known(p.char), d3: !!p.lk, r: !!p.ready, host: !!p.host, col: colOf(p.id), fc: p.fc, fu: p.fu, fp: p.fp })) : [])];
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
    lob.classList.toggle('wide', S.wide); lob.classList.toggle('low', low); lob.classList.toggle('tab', !S.wide && w > 460);
    if (S.on && S.pg && (!same || first)) draw(0, 1);
  }
  let sizeT = 0; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(size, 80); });
  addEventListener('focusout', (e) => { if (lob.contains(e.target)) setTimeout(() => size(), 150); });

  const NAV = () => (S.wide ? 0 : 72) + S.sb, DECK = 84;
  // the lobby's own sizes: the logo (px tall), where it starts, and the floor (up from the bottom)
  const hometop = () => { const px = S.low ? 27 : S.wide ? 56 : Math.max(41, Math.min(55, 50 + (S.h - 749) * 0.055)); return { px, lh: px * 1.5, top: S.low ? 8 : (S.wide ? 16 : 60) + S.st, fl: S.wide ? (S.low ? 64 : DECK) + 32 + S.sb : NAV() + DECK + 28 }; };
  // the locker's: the tray of faces, where the floor is, and pixels to a metre (the pictures of people are 2.06 m tall, and start 4.5 cm under the floor)
  // (wide: the faces go down the left side, three across, and the person has the rest of the room. cx: the middle of the stand)
  const FLR = 46, geo = () => { const one = S.wide, t = one ? Math.min(108, (S.h - (S.low ? 98 : 124) - S.st - S.sb) / 5) : Math.max(50, Math.min(68, (S.h - 430) / 5)), tw = one ? t * 3.3 + 42 + S.ins[3] : 0, tray = t * 3 + 14, foot = (one ? (S.low ? 8 : 26) : tray + 76) + S.sb, sh = S.h - foot; return { t, tray, foot, sh, tw, cx: tw + (S.w - tw) * (S.low ? 0.4 : 0.5), p: Math.min(one ? 290 : 232, (sh - FLR - (S.low ? 14 : 62)) / 1.93) }; };

  // ---------------------------------------------------------------- bits of page
  // the game's own logo: letters stacked on brass, with a bite out of the O. px: how tall RONNIE's letters are
  const logo = (px, top) => `<div class="lgo" role="img" aria-label="Ronnie Simulator" style="top:${top}px;font-size:${px}px;--u:${(px / 75).toFixed(4)}px">${['RONNIE', 'SIMULATOR'].map((w, k) => `<span class="l${k + 1}" aria-hidden="true">${[...w].map(c => `<i>${c}</i>`).join('')}</span>`).join('')}</div>`;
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
  const nav = () => `<nav class="nav" aria-label="Pages">${[['home', 'house', 'HOME'], ['games', 'dice', 'GAMES'], ['squad', 'people', 'SQUAD'], ['room', 'chat', 'MATES'], ['scores', 'trophy', 'SCORES']].map(([p, i, t]) => `<button type="button" data-a="tab:${p}" class="${S.pg === p ? 'on' : ''}" ${S.pg === p ? 'aria-current="page"' : ''}>${ic(i)}${t}${p === 'room' ? badge(unreadChat(), 'lob-un') : ''}</button>`).join('')}</nav>`;
  const wall = (t, b, x, foot) => `<div class="pg wall p-${S.pg}">${hd(t, x)}${b}${foot || ''}${nav()}</div>`;
  // Ronnie, drawn, with his chewing frames on top of one another
  const ron = (k) => `<span class="sh" style="left:${-56 * k}px;bottom:${-10 * k}px;width:${112 * k}px;height:${23 * k}px"></span><span class="ron" style="left:${-46 * k}px;bottom:0;width:${92 * k}px;height:${172 * k}px"><span class="bo">${['0', '1', '2', '3', 'b'].map((f, i) => { const m = M['r_' + f], h = 172.2 * k, w = h * m[0] / m[1]; return `<img alt="" src="${u('r_' + f)}" data-f="${f}" draggable="false" style="left:${46 * k - m[2] * w}px;width:${w}px;height:${h}px;${i ? 'visibility:hidden' : ''}">`; }).join('')}</span></span>`;
  const moves = (s, a) => s.e.map((e, i) => `<button type="button" data-a="${a}:${i}"><i style="background-image:url(${u('t_' + s.id)});background-position:${i / 3 * 100}% 0"></i><span>${e}</span></button>`).join('');
  const heads = (a, cur) => SQ.map(q => `<button type="button" class="${q.id === cur ? 'on' : ''}" style="--c:${q.c}" data-a="${a}:${q.id}" aria-label="${q.n}" aria-pressed="${q.id === cur}"><img src="${face(q.id)}" alt="" draggable="false"><b>${q.n}</b></button>`).join('');

  // ---------------------------------------------------------------- the games: which can be played here, by this many
  const placesOf = (cid) => C.places().filter(p => C.cardsFor(p.id, true).some(m => m.id === cid));
  const lockedGame = (cid) => { const P = placesOf(cid); return P.length > 0 && P.every(p => C.lockedCard(cid, p.id, C.room() || !!gm(cid).mp)); };
  const gamesHere = () => { const L = C.MODES.filter(m => placesOf(m.id).length).filter(m => S.flt === 'all' || (S.flt === 'solo' ? !m.mp : S.flt === 'mates' ? C.pcount(m.id, true) !== '1' : placesOf(m.id).some(p => p.id === S.flt))); return [...L.filter(m => !lockedGame(m.id)), ...L.filter(m => lockedGame(m.id))]; };
  const picked = () => (inRoom() && !boss() ? mp.hostPick || null : C.pick()), forN = (cid) => { const n = C.pcount(cid, C.room() || !!gm(cid).mp); return n + (n === '1' ? ' player' : ' players'); };

  // ---------------------------------------------------------------- the pages
  // the street behind the lobby. Upright: [where the feet are down the picture, where the roof starts]; wide: how far down the feet are
  const UP = { pub: [796, 318], garden: [800, 290], shop: [790, 300], restaurant: [790, 300] }, WD = { pub: 0.79, garden: 0.86, shop: 0.87, restaurant: 0.86 };
  function street(pl) {
    const { top, lh, fl } = hometop(), W = S.w, H = S.h; let sky, st;
    if (S.wide) { const fy = WD[pl], k = Math.max(W / 1920, fl / (1200 * (1 - fy)) + 0.01), w = 1920 * k, h = 1200 * k; sky = `<img class="bg cover" src="${u('sk_' + pl)}" alt="">`; st = `<img class="bg str" src="${u('wd_' + pl)}" alt="" style="left:${(W - w) / 2}px;top:${H - fl - fy * h}px;width:${w}px;height:${h}px">`; }
    else { const z = W / 390, [fy, roof] = UP[pl], y = H - fl - Math.max(712, Math.min(fy, (H - fl - top - lh * 0.86) / z + roof)) * z, bw = `top:${Math.min(y, 0)}px;left:0;width:${W}px;height:${844 * z}px`; sky = `<img class="bg" src="${u('sk_' + pl)}" alt="" style="${bw}">`; st = `<img class="bg str" src="${u('st_' + pl)}" alt="" style="${bw.replace(/^top:[^;]*/, `top:${y}px`)}">`; }
    return `<div id="lob-bg" style="transform-origin:50% ${H - fl}px">${sky}<div class="rays" style="left:${W / 2 - 600}px;top:${top + lh / 2 - 600}px"></div>${st}</div><div class="dusk" style="height:${fl + 90}px"></div>`;
  }
  const sidePl = () => (picked() || C.pick()).place;
  const streetPl = () => (UP[sidePl()] ? sidePl() : 'pub');
  function deck() {
    const d3 = S.look === '3d';
    if (S.dance && d3) return `<div class="deck dn4"><div class="mv">${moves(SO[C.char()], 'jig')}</div></div>`;
    const p = picked(), guest = inRoom() && !boss(), wait = C.waiting().length, id = p && C.cardOf(p.mode);
    const card = p ? `<button type="button" class="card mc ${S.nw ? 'new' : ''}" data-a="${guest ? 'guestpick' : 'tab:games'}" aria-label="${esc(C.plain(C.modeInfo(p.mode).name))}, ${plName(p.place)}.${guest ? ' The host picks the game' : ' Change game'}"><img src="${u('m_' + id)}" alt=""><i class="tg">${guest ? "HOST'S PICK" : 'CHANGE'}</i><b class="${gmName(id).length > 14 ? 'lg' : ''}">${gmName(id)}</b><small>${plName(p.place)}</small></button>`
      : `<button type="button" class="card mc" data-a="guestpick"><b>THE GAME</b><small>The host is choosing</small></button>`;
    return `<div class="deck">${card}${guest ? `<button type="button" class="go play rdy ${mp.ready ? 'is' : ''}" data-a="ready" aria-pressed="${!!mp.ready}">${mp.ready ? `${ic('tick')}READY` : "I'M READY"}</button>` : `<button type="button" class="go play ${wait ? 'wait' : ''}" data-a="start">PLAY${wait ? `<small>WAITING FOR ${wait}</small>` : ''}</button>`}</div>`;
  }
  const rejoin = () => { const b = $('#rejoin-btn'); return b && !b.hidden && !inRoom() ? b.querySelector('b').textContent : ''; }, closed = () => $('#last-close');
  const sideL = () => `${cap(rb('swap', 'ov:chr', 'Change character'), 'CHARACTER')}${rejoin() ? cap(rb('door' in ICON ? 'door' : 'key', 'rejoin', 'Back into room ' + rejoin()), 'REJOIN ' + esc(rejoin())) : ''}`;
  const sideR = () => `${S.look === '3d' ? cap(rb(S.dance ? 'back' : 'hudEmote', 'dance', S.dance ? 'Back to your character' : 'Emotes'), S.dance ? 'BACK' : 'EMOTE') : ''}${closed() ? cap(rb('receipt', 'ov:closed', 'The game closed last time. Details'), 'CLOSED') : ''}`;
  const X = {
    home() {
      const { px, lh, top } = hometop(), n = myName(), bell = F() && F().state.avail === true;
      return `<div class="pg home${S.dance && S.look === '3d' ? ' dancing' : ''}">${street(streetPl())}
      <div class="hd"><button type="button" class="me ${n.length > 11 ? 'lng' : ''}" data-a="go:pro" aria-label="${esc(n)}. Your profile">${porOf(me())}<span>${esc(n)}</span></button><span class="sp"></span>${bell ? rb('bell', 'bell', 'Notifications', badge(F().unread())) : ''}${rb('people', 'ov:lobby', 'Who is in the lobby', badge(all().length, 'lob-n'))}${rb('gear', 'settings', 'Settings')}</div>
      ${logo(px, top)}<div class="side l">${sideL()}</div><div class="side r">${sideR()}</div>
      <div id="crowd"></div><button type="button" id="lob-more" data-a="ov:lobby" style="top:${S.low ? 52 : top + lh - 4}px" hidden></button>${deck()}${nav()}</div>`;
    },
    games() {
      const L = gamesHere(), p = picked(), cur = p ? C.cardOf(p.mode) : '', guest = inRoom() && !boss();
      return wall('GAMES', `<div class="chips sl">${[['all', 'ALL'], ...(C.room() ? [] : [['solo', 'ON YOUR OWN'], ['mates', 'WITH MATES']]), ...C.places().map(q => [q.id, q.name])].map(([k, t]) => `<button type="button" class="cp ${S.flt === k ? 'on' : ''}" aria-pressed="${S.flt === k}" data-a="flt:${k}">${t}</button>`).join('')}</div><div class="sc">${guest ? '<p class="note">The host picks the game. Have a look at what there is.</p>' : ''}<div class="g2">${L.map((m, i) => { const lk = lockedGame(m.id), on = m.id === cur; return `<button type="button" class="card tile ${i === 0 && L.length % 2 && !lk ? 'big' : ''} ${on ? 'on' : ''} ${lk ? 'lk' : ''}" data-a="mode:${m.id}" ${lk ? 'disabled' : ''}><img src="${u('m_' + m.id)}" alt="" loading="lazy"><i class="bd">${C.pcount(m.id, C.room() || !!m.mp)}</i>${lk ? '<i class="tg">LOCKED</i>' : on ? '<i class="tg">PICKED</i>' : ''}<span><b>${gmName(m.id)}</b>${(GAMES[m.id] || [''])[0]}</span></button>`; }).join('')}</div></div>`, rb('book', 'how', 'How to play'));
    },
    squad() {
      const s = SO[S.who], { t, tray, foot, sh, p, tw, cx } = geo(), h = 2.06 * p, w = h * 470 / 900, bw = Math.max(440, sh * 0.8), is = C.char() === s.id && S.look === '3d';
      const btn = `<button type="button" class="go" data-a="pal:${s.id}" ${is ? 'disabled' : ''}>${is ? 'YOU ARE ' + s.n : 'PLAY AS ' + s.n}</button>`;
      return `<div class="pg lock">${S.w > 460 ? `<div class="rm" style="--cx:${cx}px;--cy:${sh * 0.6}px"></div>` : `<img class="bg" src="${u('stage')}" alt="" style="left:${cx - bw / 2}px;bottom:${foot - 8}px;width:${bw}px;height:${bw * 620 / 440}px">`}${hd('THE LOCKER')}
      <div class="nmb" style="bottom:${foot + (S.wide ? 74 : 63)}px"><h2>${s.n}</h2><p>${s.t}</p></div>${S.wide ? `<div class="pal" style="bottom:${foot + 14}px">${btn}</div>` : ''}<div class="bs">${cap(rb('speaker', 'speak', 'Hear ' + s.n), 'HEAR')}${cap(rb(S.emo ? 'people' : 'hudEmote', 'emo', S.emo ? 'Back to the characters' : 'Emotes'), S.emo ? 'SQUAD' : 'EMOTES')}</div>
      <img class="pod" src="${u('podium')}" alt="" style="left:${cx - 130}px;top:${sh - FLR - 20}px"><div class="spin" data-spin="${s.id}" tabindex="0" role="img" aria-label="${s.n} in 3D. Drag, or press left and right, to turn them round. Tap to hear them" style="left:${cx - w / 2}px;top:${sh - FLR - h + 0.045 * p}px;width:${w}px;height:${h}px"><img alt="" src="${u('s_' + s.id)}" draggable="false"></div>${S.spun ? '' : `<div class="hint" style="bottom:${foot + (S.wide ? 14 : 66)}px;${S.wide ? `left:${tw + 16}px` : ''}">Drag to turn. Tap to hear them.</div>`}
      <div class="tray" style="${S.wide ? `width:${tw}px` : `height:${foot}px`}">${S.emo ? `<div class="mv" style="height:${S.wide ? Math.min(460, t * 5 + 28) : tray}px">${moves(s, 'act')}</div>` : `<div class="heads" style="grid-auto-rows:${t}px">${heads('who', S.who)}</div>`}${S.wide ? '' : btn}</div></div>`;
    },
    room() {
      const P = all(), st = statusText(), ph = `<div class="card pubs"><img src="${u('set_bar')}" alt=""><div class="fcz">${P.slice(0, 5).map(p => porOf(p)).join('')}</div></div>`;
      if (!inRoom()) return wall('MATES', `<div class="sc fill">${ph}${st ? `<div class="sla stt" role="status">${esc(st)}${$('#devmp-retry') ? '<button type="button" class="cp on" data-a="retry">TRY AGAIN</button>' : ''}</div>` : ''}
        <div class="pan pad"><h2>HAVE YOUR MATES ROUND</h2><p>Open a lobby and send them the code. Up to 20 of you, on any phone or computer.</p><button type="button" class="go" data-a="host">OPEN A LOBBY</button></div>
        <div class="sla code"><label for="lob-code" class="vh">Your mate's room code</label><input type="text" id="lob-code" value="${esc(S.join)}" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Room code"><button type="button" class="cp on" data-a="join">GET IN</button></div>
        <div class="pan">${rejoin() ? `<button type="button" class="row" data-a="rejoin"><span class="por">${ic('back')}</span><span><b>Back into room ${esc(rejoin())}</b><small>You were in there a minute ago</small></span>${ic('right')}</button>` : ''}${friendsRow()}</div></div>`);
      return wall('MATES', `<div class="sc">${st ? `<div class="sla stt" role="status">${esc(st)}</div>` : ''}<div class="sla code"><span>Your room code<b>${esc(mp.net.code || '')}</b></span><button type="button" class="cp on" data-a="share">SHARE</button></div>
        <button type="button" class="card who3" data-a="ov:lobby"><span class="fcs">${P.slice(0, 4).map(p => porOf(p)).join('')}</span><span class="tx"><b>${P.length} OF ${C.max()} HERE</b>${boss() ? 'See everyone, or kick someone out' : 'See everyone in the lobby'}</span>${ic('right')}</button>
        <div class="mats">${P.map(p => `<div class="mat ${p.r || p.host ? '' : 'no'}">${porOf(p)}<span>${esc(p.n)}</span><small>${p.host ? 'HOST' : p.r ? 'READY' : 'NOT YET'}</small></div>`).join('')}</div>
        <div class="sla chat" id="lob-chat" aria-live="polite">${chatHTML()}</div><div class="chips sl qk">${['ready?', 'one sec, eating', 'wait for me', 'GO GO GO'].map(c => `<button type="button" class="cp" data-a="chat:${c}">${c}</button>`).join('')}</div>
        <div class="cin"><label for="lob-say" class="vh">Say something to the lobby</label><input type="text" id="lob-say" maxlength="90" autocomplete="off" enterkeyhint="send" placeholder="Say something" value="${esc(S.draft)}"><button type="button" class="cp on" data-a="send">SEND</button></div><div class="pan">${friendsRow()}</div></div>`, `<button type="button" class="cp" data-a="ov:invite">${ic('plus')}INVITE</button>`);
    },
    scores() {
      const T = [['eatoff', 'EAT-OFF'], ['sweep', 'SWEEP'], ['runpub1', 'QUIET NIGHT'], ['runpub', 'FRIDAY NIGHT'], ['runpub3', 'CUP FINAL'], ['ranked', 'RANKED']];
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
  const friendsRow = () => { const f = F(), on = f && f.state.avail === true, k = on ? f.state.friends.filter(x => x.on).length : 0; return f ? `<button type="button" class="row" data-a="friends:friends"><span class="por">${ic('people')}</span><span><b>Friends</b><small>${on ? (k ? `${k} online now` : f.state.friends.length ? 'Nobody online just now' : 'Add your mates by username') : "Can't reach them just now"}</small></span>${f.state.inq.length ? `<i class="bdg">${f.state.inq.length}</i>` : ''}${ic('right')}</button>` : ''; };
  const chatHTML = () => C.roomChat.slice(-30).map(c => (c.sys ? `<div class="sys">${esc(c.s)}</div>` : `<div><b>${esc(c.who)}:</b> ${esc(c.s)}</div>`)).join('') || '<div class="sys">Nobody has said anything yet.</div>';

  // ---- the boards and your numbers, kept for a minute
  const UNIT = { eatoff: (s) => num(s) + ' pts', sweep: (s) => num(s) + ' kcal', runpub1: (s) => '£' + num(s), runpub: (s) => '£' + num(s), runpub3: (s) => '£' + num(s), ranked: (s) => num(s) + ' rating' };
  const boards = {}; let stats = null;
  const lbMod = () => import('./leaderboard.js');
  function getBoard(b) { const q = boards[b]; if (q && (q.busy || Date.now() - q.t < 60000 && q.d)) return; boards[b] = { busy: true, t: Date.now(), d: q && q.d }; lbMod().then(L => L.getBoard(b)).catch(() => null).then(d => { boards[b] = { t: Date.now(), d: d && Array.isArray(d.top) ? d : null }; if (S.pg === 'scores' && S.tab === b) { const e = $('#lob-lb'); if (e) e.innerHTML = boardHTML(); } }); }
  function boardHTML() {
    const q = boards[S.tab]; if (!q || q.busy && !q.d) return '<div class="sla msg">Chalking up the scores…</div>';
    if (!q.d) return `<div class="sla msg">Can't reach the scoreboard. Check your internet.<button type="button" class="cp on" data-a="board:${S.tab}">TRY AGAIN</button></div>`;
    const R = q.d.top, f = UNIT[S.tab], cup = (i) => `<div class="cup c${i}">${R[i] ? `<b>${esc(R[i].n)}</b><em>${f(R[i].s)}</em>` : '<b>Nobody yet</b>'}<img src="${u('cup' + (i + 1))}" alt=""></div>`, my = q.d.me;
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
  const OV = {
    mode() {
      const d = S.pick, m = gm(d.id), P = placesOf(d.id), room = C.room() || !!m.mp, v = C.VARIANTS[d.id] && C.VARIANTS[d.id](room), bots = C.BOT_MODES.includes(d.id) && boss() && mp.RO, guest = inRoom() && !boss();
      return pop('md', gmName(m.id), `<div class="ph"><img src="${u('m_' + m.id)}" alt=""><i class="bd">${forN(m.id)}</i>${rb('cross', 'close', 'Close')}<h2>${gmName(m.id)}</h2></div>
      <div class="in2"><p>${(GAMES[m.id] || ['', ''])[1]}${m.mp && !C.room() ? ' It needs your mates.' : ''}</p>
      <div><div class="lb">Where</div><div class="whr n${P.length}">${P.map(p => `<button type="button" class="card wh ${d.place === p.id ? 'on' : ''}" data-a="place:${p.id}" aria-pressed="${d.place === p.id}" ${C.lockedCard(d.id, p.id, room) ? 'disabled' : ''}><canvas width="480" height="300" data-pl="${p.id}" aria-hidden="true"></canvas><b>${p.name}</b></button>`).join('')}</div></div>
      ${v ? `<div><div class="lb">${v.q}</div><div class="seg vr${v.o.length > 2 ? ' v3' : ''}">${v.o.map(([k, , n, h]) => `<button type="button" data-a="opt:${k}" class="cp ${k === d.v ? 'on' : ''}" aria-pressed="${k === d.v}"><span>${n}<small>${h}</small></span></button>`).join('')}</div></div>` : ''}
      ${bots ? `<div><div class="lb">How good are the bots?</div>${seg('bots', C.BOT_LV.map(b => [b[0], b[2]]), mp.RO.roomOpts.botDiff)}</div>` : ''}
      ${guest ? '<p class="note">The host picks the game.</p>' : '<button type="button" class="go" data-a="select">SELECT GAMEMODE</button>'}</div>`);
    },
    // who you are in the lobby: any of the squad, drawn or as their 3D model. Coming in from a link or a friend, JOIN ROOM is here too
    chr() {
      const s = SO[C.char()], d = S.look === '3d', j = C.screen() === 'mpchar' ? mp.pendingJoin || '' : null;
      return pop('chr', 'Your character', `${gh(j ? 'WHO ARE YOU TODAY?' : 'YOUR CHARACTER')}
      <div class="pvw"><img class="stg" src="${u('stage')}" alt=""><img class="bod${d ? ' d3' : ''}" src="${u(d ? 's_' + s.id : s.id === 'ronnie' ? 'r_0' : 'p_' + PF[s.id])}" alt="${s.n}${d ? ', 3D model' : ', cartoon'}"><div><h2>${s.n}</h2><p>${d ? 'Can do emotes in the lobby' : 'Drawn, like the loading screens'}</p></div></div>
      <div class="in2">${seg('look', [['2d', 'CARTOON'], ['3d', '3D MODEL']], S.look)}<div class="heads">${heads('chr', s.id)}</div><p class="note">${inRoom() || j ? "In the game you're who you pick here." : "With mates you're who you pick here. On your own you're always Ronnie."}</p>${j !== null ? `<button type="button" class="go" data-a="joinroom">${j ? 'JOIN ROOM ' + esc(j) : 'CARRY ON'}</button>` : '<button type="button" class="go" data-a="close">DONE</button>'}</div>`);
    },
    invite() {
      const n = mp.net, code = n && n.connected && n.code, f = F(), on = code && f && f.state.avail === true ? f.state.friends.filter(x => x.on) : [], st = statusText();
      if (!code) return pop('tall', 'Invite your mates', `${gh("WHO'S COMING?")}<div class="in2 mid"><p>${st || 'Opening your lobby…'}</p>${st && !/…/.test(st) ? '<button type="button" class="go" data-a="host">TRY AGAIN</button>' : ''}</div>`);
      return pop('tall', 'Invite your mates', `${gh("WHO'S COMING?")}<div class="hst"><div class="sla code"><span>Your room code<b>${esc(code)}</b></span><button type="button" class="cp on" data-a="copy">COPY LINK</button></div><p class="note l">They open the game, go to MATES and type this in. Or send them the link.</p></div>
      <div class="lst">${on.map(p => { const here = all().some(x => x.fc === p.id), asked = S.asked && S.asked.has(p.id); return `<div class="row">${por(known(p.c), picOf(p.pic, p.id, p.c))}<span><b>${esc(p.u || 'New player')}</b><small>${here ? 'In the lobby' : p.s === 'game' ? 'In a game' : 'Online now'}</small></span><button type="button" class="kk brs" data-a="inv:${p.id}" ${here || asked ? 'disabled' : ''}>${here ? 'HERE' : asked ? 'SENT' : 'INVITE'}</button></div>`; }).join('') || `<p class="note pad2">${f && f.state.avail === true ? (f.state.friends.length ? 'None of your friends are online just now.' : 'Friends you add turn up here when they are online.') : 'Share the code or the link and they are in.'}</p>`}</div><div class="two"><button type="button" class="ol" data-a="friends:friends">FRIENDS</button><button type="button" class="go" data-a="share">SHARE LINK</button></div>`);
    },
    // everyone in the lobby. The host also gets the lock, the room's options and the KICK buttons
    lobby() {
      const P = all(), h = boss(), R = inRoom(), f = F(), fk = window.__fakes;
      return pop('tall', 'Everyone in the lobby', `${gh(h ? 'HOST CONTROLS' : 'IN THE LOBBY', R ? `<span class="n20">${P.length} of ${C.max()}</span>` : '')}
      ${h ? `<div class="hst"><button type="button" class="row" data-a="lock" role="switch" aria-checked="${!!mp.locked}"><span class="por">${ic('lock')}</span><span><b>Lock the lobby</b><small>${mp.locked ? 'Nobody new can get in' : 'Anyone with the code can get in'}</small></span><span class="sw"></span></button><button type="button" class="row" data-a="ov:opts"><span class="por">${ic('gear')}</span><span><b>Room options</b><small>Length, attacks, food and more</small></span>${ic('right')}</button>${fk ? `<div class="row"><span class="por">${ic('gamepad')}</span><span><b>Fake players</b><small>${fk.bots.length} in this test room</small></span><button type="button" class="kk brs sm" data-a="fake:-1" aria-label="One fewer">-1</button><button type="button" class="kk brs sm" data-a="fake:1" aria-label="One more">+1</button></div>` : ''}</div>` : ''}
      <div class="lst">${P.map(p => { const k = !p.you && p.fc && f && f.state.avail === true ? f.rel(p.fc) : null;
        return `<div class="row"${p.col ? ` style="--c:${p.col}"` : ''}>${porOf(p)}<span><b>${esc(p.n)}${p.you && R ? ' <u>(you)</u>' : ''}</b><small>${!R ? 'On your own' : p.host ? 'Host' : p.r ? 'Ready' : 'Not ready yet'}</small></span>${p.host ? `<i class="crn">${ic('crown')}</i>` : ''}${k === null ? '' : `<button type="button" class="kk brs" data-a="addf:${p.fc}:${k}" ${k === 'friend' || k === 'asked' || k === 'blocked' ? 'disabled' : ''}>${k === 'friend' ? 'FRIENDS' : k === 'asked' ? 'ASKED' : k === 'asksyou' ? 'ACCEPT' : k === 'blocked' ? 'BLOCKED' : 'ADD FRIEND'}</button>`}${h && !p.you ? `<button type="button" class="kk ${S.sure === p.id ? 'sure' : ''}" data-a="kick:${p.id}" aria-label="${S.sure === p.id ? 'Yes, kick' : 'Kick'} ${esc(p.n)}">${S.sure === p.id ? 'SURE?' : 'KICK'}</button>` : ''}</div>`; }).join('')}</div>
      <div class="two">${R ? `<button type="button" class="ol" data-a="leave">LEAVE</button><button type="button" class="go" data-a="ov:invite" ${mp.locked ? 'disabled' : ''}>INVITE</button>` : '<button type="button" class="ol" data-a="close">DONE</button><button type="button" class="go" data-a="ov:invite">INVITE</button>'}</div>`);
    },
    opts() {
      const RO = mp.RO, o = RO ? RO.OPT_DEFS : [], first = o.find(d => d.imp);
      return pop('tall', 'Room options', `${gh('ROOM OPTIONS')}<div class="lst ops">${o.map(d => `${d === first ? '<div class="lb hh">FOR IMPOSTER</div>' : ''}<div class="lb">${esc(d.name.replace('IMPOSTER: ', ''))}</div>${seg('setopt:' + d.k, d.vals.map(v => [v[0], v[1]]), RO.roomOpts[d.k])}`).join('')}<p class="note">These count in this room's games. On your own it's always the normal game.</p></div><div class="two one"><button type="button" class="go" data-a="ov:lobby">DONE</button></div>`);
    },
    closed() { const b = closed(), m = b && b.querySelector('.lc-more'); const t = m ? m.innerHTML.split(/<br><button/)[0] : ''; return pop('tall', 'The game closed last time', `${gh('LAST TIME')}<div class="lst clsd">${t}<p class="note l">Tell whoever is fixing the game what it says here.</p></div><div class="two"><button type="button" class="ol" data-a="close">KEEP IT</button><button type="button" class="go" data-a="clearclosed">CLEAR</button></div>`); },
  };

  // ---------------------------------------------------------------- drawing. The page sits in one box and the pop-ups in
  // another, so opening a pop-up never disturbs the page behind it
  let turn = 0, t1 = 0, eating = 0;
  function keep(f) { const a = document.activeElement, q = a && lob.contains(a) ? (a.id ? '#' + a.id : a.dataset.a ? `[data-a="${CSS.escape(a.dataset.a)}"]` : 0) : 0, at = a && q && a.selectionStart; f(); if (q) { const e = $(q, lob); if (e && e !== document.activeElement) { e.focus({ preventScroll: true }); try { if (at != null) e.setSelectionRange(at, at); } catch (er) {} } } }
  function cards() { for (const c of $$('canvas[data-pl]', ovs)) try { window.__howto.drawArt(c, 'place', c.dataset.pl, { t: 1 }); } catch (e) {} }
  addEventListener('placecard', () => { if (S.ov && S.ov.t === 'mode') cards(); });      // (a map's picture has loaded, howto.js)
  function drawOv() {
    keep(() => { const l = $('.lst, .gm', ovs), t = l ? l.scrollTop : 0, o = S.ov; ovs.innerHTML = o ? OV[o.t]() : '';
      if (o && !o.nw) { ovs.firstChild.style.animation = 'none'; $$('.ov > *', ovs).forEach(e => { e.style.animation = 'none'; }); const n = $('.lst, .gm', ovs); if (n) n.scrollTop = t; }
      if (o) o.nw = 0; pgs.inert = !!o; });
    if (S.ov && S.ov.t === 'mode') cards();
  }
  // (home and the locker, drawn again while they're up: only the bits that changed are swapped, so opening the emotes never
  // makes the street, the people or the name of the game flash or move)
  const mark = (pg) => { for (const e of pg.children) e._h = e.outerHTML; return pg; };
  function patch() {
    const now = $('.pg', pgs), t = document.createElement('template'); t.innerHTML = X[S.pg](); const neu = mark(t.content.firstElementChild), old = [...now.children].filter(e => e !== cv), want = [...neu.children], same = want.map(n => { const i = old.findIndex(e => e && e._h === n._h); return i < 0 ? null : old.splice(i, 1)[0]; });
    now.classList.toggle('dancing', neu.classList.contains('dancing')); old.forEach(e => e.remove()); let at = now.firstElementChild; want.forEach((n, i) => { while (at === cv && at) at = at.nextElementSibling; if (same[i]) at = same[i].nextElementSibling; else now.insertBefore(n, at); });
  }
  function draw(anim, all) {
    if (!S.on) return; const part = !anim && !all && /^(home|squad)$/.test(S.pg) && pgs._pg === S.pg; clearInterval(t1); turn++; eating = 0; $$(':scope > :not(#lob-pg, #lob-ov, .toast)', lob).forEach(e => e.remove());
    const sc = $('.sc', pgs), st = !anim && sc ? sc.scrollTop : 0, cs = $('.chips.sl', pgs), cl = !anim && cs ? cs.scrollLeft : 0;
    if (S.pg === 'room') S.chatN = C.roomChat.filter(c => !c.sys).length;
    keep(() => { if (part) patch(); else { cv.remove(); pgs.innerHTML = X[S.pg](); mark($('.pg', pgs)); pgs._pg = S.pg; } });
    const pg = $('.pg', pgs); if (anim && !calm) pg.classList.add(S.iris ? 'iris' : 'in'); S.iris = S.nw = false; drawOv();
    if (st) $('.sc', pgs).scrollTop = st; if (cl) $('.chips.sl', pgs).scrollLeft = cl;
    const ch = $('#lob-chat'); if (ch) ch.scrollTop = ch.scrollHeight;
    if (S.pg === 'home') sync(!part); else stage3(); if (S.pg === 'scores') getBoard(S.tab); if (S.pg === 'pro') getStats();
    if ($('.ron', pgs) && !calm) { let n = 0; t1 = setInterval(() => { if (eating) return; if (++n % 3) { pose('b'); setTimeout(() => !eating && pose('0'), 130); return; } munch(); }, 2600); }
  }
  const pose = (f) => $$('.ron img', pgs).forEach(i => { i.style.visibility = i.dataset.f === f ? 'visible' : 'hidden'; });
  function munch() { eating = 1; const T = turn; ['1', '2', '3', '2', '3', '1', '3', '1', '0'].forEach((f, i) => setTimeout(() => { if (T === turn) pose(f); }, i * 130)); setTimeout(() => { if (T === turn) eating = 0; }, 1250); }
  let toastT = 0; function toast(t) { if (!t || !S.on) return; $$('.toast', lob).forEach(e => e.remove()); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t;
    const g = S.pg === 'home' && innerHeight > innerWidth && !$('#lob-more:not([hidden])', pgs) && $('.lgo', pgs); if (g) { const L = lob.getBoundingClientRect(), k = L.height / lob.offsetHeight || 1; e.style.top = `${Math.round((g.getBoundingClientRect().bottom - L.top) / k) + 12}px`; }      // (upright, on the home page: under the game's name, not over it. With more than ten in, SEE EVERYONE is there)
    lob.append(e); clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 2650); }

  // ---------------------------------------------------------------- the lobby: everybody in it, stood up to ten at a time.
  // People walk in, and the view pulls back to make room. Each spot is [across from the middle, which row, size], you first.
  // How far back each row stands is worked out from who's in it (rows(), below), so a name never covers a face
  const LAY = { 4: [[-39, 0, 1.36], [56, 0, 1.32], [-142, 0.5, 1.24], [142, 0.5, 1.24]],
    6: [[0, 0, 1.46], [-118, 0, 1.4], [118, 0, 1.4], [-60, 1, 1.34], [60, 1, 1.34], [0, 2, 1.26]],
    8: [[0, 0, 1.34], [-112, 0, 1.3], [112, 0, 1.3], [-57, 1, 1.24], [57, 1, 1.24], [0, 2, 1.16], [-116, 2, 1.16], [116, 2, 1.16]],
    10: [[0, 0, 1.26], [-108, 0, 1.22], [108, 0, 1.22], [-50, 1, 1.15], [50, 1, 1.15], [-148, 1, 1.15], [148, 1, 1.15], [0, 2, 1.08], [-98, 2, 1.08], [98, 2, 1.08]] };
  const LAYW = { 4: [[-62, 0, 1.36], [92, 0, 1.32], [-214, 0.5, 1.24], [242, 0.5, 1.24]],
    6: [[0, 0, 1.4], [-150, 0, 1.36], [150, 0, 1.36], [-290, 0.5, 1.28], [290, 0.5, 1.28], [-76, 1, 1.24]],
    8: [[0, 0, 1.36], [-138, 0, 1.32], [138, 0, 1.32], [-268, 0.5, 1.24], [268, 0.5, 1.24], [-70, 1, 1.22], [70, 1, 1.22], [-200, 1, 1.18]],
    10: [[0, 0, 1.32], [-132, 0, 1.28], [132, 0, 1.28], [-256, 0.5, 1.22], [256, 0.5, 1.22], [-66, 1, 1.2], [66, 1, 1.2], [-192, 1, 1.16], [192, 1, 1.16], [-340, 1, 1.12]] };
  const ZOOM = { 4: 1.16, 6: 1.1, 8: 1.05, 10: 1 }, TAG = 25, BK = 1.4, ppl = new Map();
  const tall = (p) => !p ? 172 : p.d3 ? HT[p.f] * 100 : TOP[p.f];
  // how far a drawing reaches to the left and right of its feet, in cm (turned round if it's flipped to face the middle)
  const flips = (p, x) => !p.you && !p.d3 && x > 8 && !/^(tommy|ronnie)$/.test(p.f);
  const reach = (p, x) => { if (!p || p.d3) return [40, 40]; if (p.f === 'ronnie') return [47, 47]; const m = M['p_' + PF[p.f]], w = m[4] * m[0] / m[1], e = [m[2] * w, (1 - m[2]) * w]; return flips(p, x) ? e.reverse() : e; };
  const layOf = (n) => (S.wide ? LAYW : LAY)[slotsFor(n)];
  function rows(P) {
    const n = P.length, L = layOf(n), { top, lh, fl } = hometop(), z = S.wide ? Math.min(1.35, S.w / 800) : S.w / 390, fit = S.h - fl - top - lh - (n > 10 ? 51 : 14);
    const lay = (f) => { const up = { 0: 0, 0.5: 36 * f }; let max = 0;
      for (const r of [1, 2]) { let y = 0; L.forEach((b, i) => b[1] === r && L.forEach((a, j) => { if (Math.ceil(a[1]) === r - 1 && j < n && i < n && Math.abs(a[0] - b[0]) < 72) y = Math.max(y, up[a[1]] + tall(P[j]) * a[2] * f + TAG - tall(P[i]) * b[2] * f * 0.835); })); up[r] = Math.max(y, (up[r - 1] || 0) + 50 * f); }
      L.forEach((b, i) => { if (i < n || n < 4) max = Math.max(max, up[b[1]] + tall(P[i]) * b[2] * f + TAG); }); return { up, max }; };
    let f = S.wide ? 1.4 : 1.16, o = lay(f); while (o.max > fit && f > 0.4) o = lay(f -= 0.02);
    return L.map((b, i) => { const k = b[2] * Math.min(f, z * 1.12), [l, r] = reach(P[i], b[0]), e = S.w / 2 - 9; return { x: Math.max(l * k - e, Math.min(e - r * k, b[0] * z)), y: fl + o.up[b[1]], k, z: 6 - Math.ceil(b[1]) }; });
  }
  const tf = (x, y, k) => `translate(${x.toFixed(1)}px,${(-y).toFixed(1)}px) scale(${(k / BK).toFixed(3)})`;
  function body(p) {
    const e = document.createElement('button'); e.type = 'button'; e.className = 'pl'; e.dataset.a = 'poke:' + p.id; e.setAttribute('aria-label', p.n + (p.you ? '. Change character' : '')); let h;
    if (p.d3) { const H = 206 * BK, w = H * 470 / 900; h = `<span class="sh" style="left:${-40 * BK}px;bottom:${-8 * BK}px;width:${80 * BK}px;height:${17 * BK}px"></span><span class="fl d3"><img alt="" src="${u('s_' + p.f)}" draggable="false" style="left:${-w / 2}px;bottom:${-4.5 * BK}px;width:${w}px;height:${H}px"></span>`; }
    else if (p.f === 'ronnie') h = `<span class="fl">${ron(BK)}</span>`;
    else { const m = M['p_' + PF[p.f]], H = m[4] * BK, w = H * m[0] / m[1]; h = `<span class="sh" style="left:${-44 * BK}px;bottom:${-9 * BK}px;width:${88 * BK}px;height:${19 * BK}px"></span><span class="fl"><span class="bo" style="animation-delay:-${(p.n.length * 0.37) % 3}s"><img alt="" src="${u('p_' + PF[p.f])}" draggable="false" style="left:${-m[2] * w}px;bottom:${-(1 - m[3]) * H}px;width:${w}px;height:${H}px"></span></span>`; }
    e.innerHTML = `<span class="ht">${h}</span><span class="hit" style="left:${-33 * BK}px;width:${66 * BK}px;height:${tall(p) * BK}px"></span>`; return e;      // (hit: what a finger can press, just the body. The pictures are wider, and lay over the INVITE next door)
  }
  function sync(first) {
    const c = $('#crowd'); if (!c) return; if (first) ppl.clear();
    const P = all(), n = P.length, capn = slotsFor(n), { fl } = hometop(), seen = new Set(), L = rows(P), tags = [], room = inRoom(); c.classList.toggle('still', !!first);
    P.slice(0, 10).forEach((p, i) => { const s = L[i]; let o = ppl.get(p.id), neu = false; seen.add(p.id);
      if (o && (o.f !== p.f || o.d3 !== p.d3)) { o.e.remove(); o.t.remove(); o = null; ppl.delete(p.id); }
      if (!o) { neu = !first && !S.seen.has(p.id); const t = document.createElement('span'); t.className = 'nt'; o = { e: body(p), t, f: p.f, d3: p.d3 }; c.append(o.e, t); ppl.set(p.id, o); if (neu && !calm && p.d3 && T3) { const q = o, id = p.id; q.from = 1; q.e.classList.add('hold'); setTimeout(() => { q.from = 0; q.e.classList.remove('hold'); if (T3) T3.here(id); }, 3000); }      // (in 3D they walk in, once their model's here: 3 seconds at most)
       
        if (neu && !calm) { const side = s.x < 0 || (!s.x && i % 2) ? -1 : 1; o.e.style.transform = tf(side * (S.w / 2 + 90), s.y, s.k); t.style.opacity = 0; t.style.transform = `translate(${side * (S.w / 2 + 90)}px,${-s.y - 120}px) translate(-50%,0)`; o.e.classList.add('walk'); setTimeout(() => o.e.classList.remove('walk'), 720); void o.e.offsetWidth; } if (o.from) o.from = { x: S.w / 2 + (s.x < 0 || (!s.x && i % 2) ? -1 : 1) * (S.w / 2 + 90) }; }
      o.s = s;
      const im = $('.fl', o.e); if (im) im.style.transform = flips(p, layOf(n)[i][0]) ? 'scaleX(-1)' : '';
      o.e.style.zIndex = s.z + (!p.d3 && P.slice(0, 10).some((q, j) => q.d3 && L[j].z < s.z && Math.abs(L[j].x - s.x) < 90 * s.k) && !P.slice(0, 10).some((q, j) => q.d3 && L[j].z > s.z && Math.abs(L[j].x - s.x) < 90 * s.k) ? 4 : 0); o.e.style.transform = tf(s.x, s.y, s.k); o.e.setAttribute('aria-label', p.n + (p.you ? '. Change character' : ''));
      const hh = tall(p) * s.k; o.t.innerHTML = (p.host && room ? ic('crown') : room && p.r ? ic('tick') : '') + `<b>${esc(p.n)}</b>`; o.t.className = 'nt' + (p.you ? ' you' : '') + (room && !p.host && !p.r ? ' nr' : ''); o.t.style.setProperty('--c', p.col || 'transparent'); o.t.style.opacity = 1;
      const w = o.t.offsetWidth || 80, half = w / 2 + 1; tags.push({ t: o.t, w, sx: s.x, sy: s.y, hh, front: capn === 4 || s.y === fl, r: capn === 4 ? 0 : s.z, x: Math.max(-S.w / 2 + half, Math.min(S.w / 2 - half, s.x)), y: s.y + hh + 3 }); });
    // a long name that would hide a mate's face goes down by its owner's feet instead
    const low = () => { let any = 0; for (const t of tags) if (t.front && t.r !== 'feet' && (t.w > 142 || tags.some(q => q !== t && Math.abs(q.sx - t.x) < t.w / 2 + q.hh * 0.05 && t.y < q.sy + q.hh * 0.93 && t.y + 22 > q.sy + q.hh * 0.845))) { t.y = t.sy - 3; t.r = 'feet'; any = 1; } return any; }, home = tags.map(t => t.x); low();
    // names side by side and too close shuffle along the row. Only if a row is truly full does one go up a line
    const half = S.w / 2, line = () => { const gap = (a, b) => (a.w + b.w) / 2 + 2, near = (a, b) => Math.abs(a.y - b.y) < 21, byRow = {}; tags.forEach(t => (byRow[t.r] = byRow[t.r] || []).push(t));
      for (const R of Object.values(byRow)) { R.sort((a, b) => a.x - b.x);
        for (let k = 0; k < 3; k++) { for (let i = 1; i < R.length; i++) if (near(R[i], R[i - 1])) R[i].x = Math.max(R[i].x, R[i - 1].x + gap(R[i], R[i - 1])); for (let i = R.length - 1; i >= 0; i--) { R[i].x = Math.min(R[i].x, half - R[i].w / 2 - 1); if (i < R.length - 1 && near(R[i], R[i + 1])) R[i].x = Math.min(R[i].x, R[i + 1].x - gap(R[i], R[i + 1])); } for (const t of R) t.x = Math.max(t.x, t.w / 2 + 1 - half); }
        for (let i = 1; i < R.length; i++) if (near(R[i], R[i - 1]) && R[i].x - R[i - 1].x < gap(R[i], R[i - 1]) - 1) { const [lo, hi] = R[i].y < R[i - 1].y ? [R[i], R[i - 1]] : [R[i - 1], R[i]]; hi.y = lo.y + 21.5; } } };
    line(); if (low()) { tags.forEach((t, i) => { t.x = home[i]; }); line(); }      // (moved along onto somebody's face? down it goes too)
    // (every name as wide as can be, and nowhere left: whichever is higher goes up till they're clear of one another)
    for (let k = 0, hit = 1; k < 12 && hit; k++) { hit = 0; for (const a of tags) for (const b of tags) if (a !== b && a.y >= b.y && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 1 && a.y - b.y < 21 && (a.y > b.y || tags.indexOf(a) > tags.indexOf(b))) { a.y = b.y + 21.5; hit = 1; } }
    for (const t of tags) t.t.style.transform = `translate(${t.x.toFixed(1)}px,${(-t.y).toFixed(1)}px) translate(-50%,0)`;
    for (const [k, o] of ppl) if (!seen.has(k)) { ppl.delete(k); pend.delete(k); if (first || calm) { o.e.remove(); o.t.remove(); } else { o.t.remove(); o.e.classList.add('bye'); setTimeout(() => o.e.remove(), 560); } }
    $$('.slot', c).forEach(e => e.remove());
    if (!mp.locked) for (let i = n; i < Math.min(capn, C.max()); i++) { const s = L[i], w = Math.max(46, Math.min(76, 52 * s.k)), h = w * 1.36; c.insertAdjacentHTML('beforeend', `<button type="button" class="slot" data-a="ov:invite" aria-label="Invite a mate" style="z-index:${s.z - 1};left:${s.x - w / 2}px;bottom:${s.y + (capn === 4 || s.y === fl ? 20 : 172 * s.k - h - 6)}px;width:${w}px;height:${h}px">${ic('plus')}INVITE</button>`); }
    $('#lob-bg').style.transform = `scale(${ZOOM[capn]})`; const q = $('#lob-n'); if (q) { q.textContent = n; q.hidden = false; }
    const m = $('#lob-more'); m.hidden = n <= 10; if (n > 10) m.innerHTML = `<span>+${n - 10} MORE</span> SEE EVERYONE`;
    S.seen = new Set(P.map(p => p.id)); stage3(first || calm ? 0 : 1300); if (first) { void c.offsetWidth; requestAnimationFrame(() => c.classList.remove('still')); }
  }

  // ---------------------------------------------------------------- everyone in 3D, live: the game's own bodies and emotes, with their
  // sounds (js/lobby3d.js), on one see-through canvas among the people here or on the locker's stand. The picture of somebody
  // stands in till their model's ready. T3: the stage. It's made when it's first needed, and gone while a game's on
  let cv = document.createElement('canvas'), T3 = null, M3 = null, making = 0, losses = 0, whirling = false; const pend = new Map();
  const mod3 = () => (M3 ? Promise.resolve(M3) : import('./lobby3d.js').then(M => (M3 = M)));
  const drop3 = () => { making = Math.abs(making) + 1; if (T3) { const t = T3; T3 = null; try { t.dispose(); } catch (e) { console.warn('lobby3d', e); } } cv.remove(); pend.clear(); $$('.on3, .hold', lob).forEach(e => e.classList.remove('on3', 'hold')); };
  const nameOfP = (id) => { const p = all().find(q => q.id === id); return p ? p.n : ''; };
  function make3() {
    if (T3 || making < 0 || losses > 5) return; const k = making = Math.abs(making) + 1; making = -k;
    mod3().then(M => { if (making !== -k) return; making = k; if (!S.on || S.away || T3 || !/^(home|squad)$/.test(S.pg)) return; cv.remove(); cv = document.createElement('canvas'); cv.id = 'lob3'; cv.setAttribute('aria-hidden', 'true');
      T3 = M.makeStage(cv, { word: (id, w) => { const t = String(w || '').replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u200D|\uFE0F|\u20E3|\*/gu, '').replace(/\s+/g, ' ').trim(); if (!t) return; if (id === 'lock') say(t); else toast(id === 'me' ? t : `${nameOfP(id)}: ${t}`); }, lost: () => { losses++; drop3(); setTimeout(() => stage3(), 700); } });      // (a phone away from the browser can take the graphics away: made again)
      T3.onReady(up3); stage3(); }).catch((e) => { making = Math.abs(making); losses = 9; console.warn('lobby3d', e); for (const q of pend.values()) if (q.btn) q.btn.classList.remove('on', 'wait'); pend.clear(); });
  }
  function up3(id) {
    if (!T3 || !T3.ready(id)) { const o = ppl.get(id); if (o) o.e.classList.remove('hold'); return; }
    if (id === 'lock') { const e = $('.spin', pgs); if (e) e.classList.add('on3'); if (whirling && !calm) T3.spin('lock'); whirling = false; } else { const o = ppl.get(id); if (!o) return; o.from = 0; o.e.classList.remove('hold'); o.e.classList.add('on3'); }
    const q = pend.get(id); if (q) { pend.delete(id); if (performance.now() - q.at < 9000) jig(id, q.i, q.btn); }
  }
  // who's on the stage, and where. ms: how long anybody new takes to walk in
  function stage3(ms = 0) {
    const here = S.pg === 'home' ? $('#crowd') : S.pg === 'squad' ? $('.pg', pgs) : null; if (!S.on || S.away || !here) { if (T3) T3.pause(); return; }
    const L = [...ppl].filter(([, o]) => o.d3 && o.s).map(([id, o]) => ({ id, ch: o.f, x: S.w / 2 + o.s.x, y: S.h - o.s.y, k: 100 * o.s.k, z: o.s.z, hide: S.pg !== 'home', from: o.from }));
    if (S.pg === 'squad') { const { sh, p, cx } = geo(); L.push({ id: 'lock', ch: S.who, x: cx, y: sh - FLR, k: p, z: 9 }); } if (!T3) { if (L.length) make3(); return; }
    if (cv.parentNode !== here) here.append(cv); const box = S.pg === 'home' ? `left:${-S.w / 2}px;bottom:0;z-index:7;` : 'left:0;top:0;z-index:3;', px = Math.min((devicePixelRatio || 1) * S.z, 2 * S.z, Math.sqrt(4.2e6 / (S.w * S.h))), k = [S.w, S.h, px, box].join();
    if (cv._k !== k) { cv._k = k; cv.style.cssText = box + `width:${S.w}px;height:${S.h}px`; T3.size(S.w, S.h, px); }
    T3.set(L, ms); T3.resume(); for (const [id, o] of ppl) if (o.d3 && T3.ready(id)) o.e.classList.add('on3'); const e = $('.spin', pgs); if (e) e.classList.toggle('on3', T3.ready('lock'));
  }
  // an emote: 'me' or a mate's id in the lobby, 'lock' on the locker's stand
  function jig(id, i, btn) {
    const o = ppl.get(id), ch = id === 'lock' ? S.who : o && o.d3 && o.f; if (!ch) return; if (btn) { $$('.mv button', lob).forEach(b => b.classList.remove('on', 'wait')); btn.classList.add('on'); }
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
  // what they say, beside their head: their name is bottom right, where this never covers it
  function say(t) { $$('.say', lob).forEach(e => e.remove()); if (S.pg !== 'squad') { toast(t); return; } const e = document.createElement('div'); e.className = 'say'; e.setAttribute('role', 'status'); e.textContent = t; lob.append(e);
    const { sh, p, cx } = geo(), hy = sh - FLR - (HT[S.who] - 0.13) * p, top = Math.max(56 + S.st, Math.min(62 + S.st, hy - 20)), h = e.offsetHeight; if (S.wide) { e.style.left = 'auto'; e.style.right = S.w - cx + 0.36 * p + 'px'; e.style.maxWidth = '210px'; } e.style.top = top + 'px'; e.style.setProperty('--ty', Math.max(8, Math.min(h - 30, hy - top - 8)) + 'px'); setTimeout(() => e.remove(), 3200); }
  lob.addEventListener('pointerdown', (ev) => { const e = ev.target.closest('.spin'); if (!e) return; const x = ev.clientX, y0 = T3 ? T3.yaw('lock') : 0; let mv = 0, lx = x, lt = ev.timeStamp, v = 0; try { e.setPointerCapture(ev.pointerId); } catch (er) {}
    const at = (cx) => y0 + (cx - x) / S.z * 0.0145, m = (q) => { if (Math.abs(q.clientX - x) / S.z > 4) mv = 1; if (!mv || !T3) return; const dt = Math.max(1, q.timeStamp - lt) / 1000; v = 0.6 * v + 0.4 * ((q.clientX - lx) / S.z * 0.0145 / dt); lx = q.clientX; lt = q.timeStamp; T3.turn('lock', at(q.clientX)); S.spun = true; const h = $('.hint', pgs); if (h) h.remove(); };
    const off = () => e.removeEventListener('pointermove', m), up = (q) => { off(); if (!mv) say(SO[e.dataset.spin].l); else if (T3) T3.turn('lock', T3.yaw('lock'), q.timeStamp - lt > 90 || calm ? 0 : Math.max(-9, Math.min(9, v))); };
    e.addEventListener('pointermove', m); e.addEventListener('pointerup', up, { once: true }); e.addEventListener('pointercancel', off, { once: true }); });

  // ---------------------------------------------------------------- getting about. base(): the old screen the lobby sits on
  const base = () => (mp.net && mp.net.connected ? 'room' : 'players');
  let own = null;
  function go(pg) { const s = C.screen(); S.ov = null; S.dance = S.emo = false; S.sure = ''; if (pg === 'squad') S.who = C.char(); S.pg = pg; if (s !== base() && s !== 'players' && s !== 'room' && s !== 'ready') { own = pg; C.show(base(), -1); own = null; } draw(1); }
  const open = (t) => { S.sure = ''; S.ov = { t, nw: 1 }; drawOv(); }, shut = () => { S.ov = null; S.sure = ''; drawOv(); };
  const redraw = () => { const o = S.ov; draw(); if (o) { S.ov = o; } };
  const PAGE = { players: 'home', ready: 'home', room: 'home', place: 'games', mode: 'games', squad: 'squad', mp: 'room', mpchar: 'home' };
  const live = () => root.classList.contains('lob') && !document.body.classList.contains('hero-vr');
  let last = '';
  function follow() {
    const s = C.screen(), want = PAGE[s], on = live() && !!want && !C.gone(), moved = s !== last; last = s;
    if (on !== S.on) { S.on = on; lob.hidden = !on; root.classList.toggle('lob-on', on); if (!on) { drop3(); turn++; clearInterval(t1); S.pg = ''; S.ov = null; pgs._pg = ''; pgs.innerHTML = ovs.innerHTML = ''; ppl.clear(); S.seen = new Set(); return; } S.away = false; size(1); const d = $('#lob-bring'); if (d) d.remove(); }
    if (!on || own) return;
    if (!moved && S.pg) return;
    C.fixPick(); const keepOv = S.ov && S.ov.t === 'invite' && s === 'room' ? S.ov : null; S.pg = want; S.ov = keepOv; S.dance = S.emo = false;
    if (s === 'squad') S.who = C.char(); if (s === 'mpchar') S.ov = { t: 'chr', nw: 1 };
    if (s === 'room') { S.asked = new Set(); if (boss()) { if (S.want) { const w = S.want; S.want = null; if (C.setPick(w.place, w.mode)) S.nw = true; } if (mp.sayPick) mp.sayPick(); } }
    sig = ''; draw(1);
  }
  addEventListener('rs-screen', follow); new MutationObserver(follow).observe($('#start'), { attributes: true, attributeFilter: ['class'] });
  const vrWatch = new MutationObserver(() => { if (headset()) follow(); }); for (const e of [document.body, root]) vrWatch.observe(e, { attributes: true, attributeFilter: ['class'] });
  // (a finger on a button: news that comes in then is drawn once it lifts. An iPhone drops a press if its button was swapped for a new one under the finger)
  let held = 0; const due = new Map(), easy = (k, f) => () => { if (held && performance.now() - held < 3000) due.set(k, f); else f(); };
  lob.addEventListener('pointerdown', () => { held = performance.now(); }, true); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { const h = held; if (h) setTimeout(() => { if (held !== h) return; held = 0; const q = [...due.values()]; due.clear(); for (const f of q) f(); }, 60); }, true);
  // someone came, went, got ready, changed character: only what changed is drawn again
  let sig = '', names = new Map();
  addEventListener('rs-lobby', easy('lobby', () => {
    if (!S.on) return; const P = all(), s = JSON.stringify([P.map(p => [p.id, p.n, p.f, p.d3, p.r, p.host, p.col, p.fc, p.fp]), mp.locked, C.max(), mp.hostPick, inRoom() && boss(), C.pick(), mp.RO && { ...mp.RO.roomOpts }]); if (s === sig) return; const fresh = !sig; sig = s;
    const now = new Map(P.filter(p => !p.you).map(p => [p.id, p.n])); if (!fresh && inRoom()) { for (const [k, n] of now) if (!names.has(k)) toast(n + ' is in'); for (const [k, n] of names) if (!now.has(k)) toast(n + ' has gone'); } names = now;
    C.fixPick(); if (S.pg === 'home') { const d = $('.deck', pgs), h = S.dance ? '' : deck(); if (h && d && d.outerHTML !== h) keep(() => { d.outerHTML = h; }); const bg = $('#lob-bg .str', pgs); if (bg && !bg.src.includes('_' + streetPl() + '.')) redraw(); else sync(); } else if (S.pg === 'room' || S.pg === 'games') draw();
    if (S.ov) drawOv();
  }));
  addEventListener('rs-chat', () => { if (!S.on) return; const c = $('#lob-chat'); if (c) { c.innerHTML = chatHTML(); c.scrollTop = c.scrollHeight; S.chatN = C.roomChat.filter(x => !x.sys).length; return; } const b = $('#lob-un'); if (b) { const n = unreadChat(); b.hidden = !n; b.textContent = n > 9 ? '9+' : n; } });
  addEventListener('rs-status', easy('status', () => { if (!S.on) return; const t = statusText(); if (S.ov && S.ov.t === 'invite') drawOv(); else if (S.pg === 'room') draw(); else toast(t); }));
  addEventListener('rs-locks', easy('locks', () => { if (!S.on) return; if (C.fixPick() && S.pg === 'home') { redraw(); return; } if (S.pg === 'games') draw(); }));
  const fr = () => { if (!S.on) return; if (S.pg === 'home') { const b = $('.hd [data-a="bell"]', pgs), on = F() && F().state.avail === true; if (!!b !== !!on) { redraw(); return; } if (b) { const e = $('em', b), n = F().unread(); e.hidden = !n; e.textContent = n > 9 ? '9+' : n; } } if (S.ov && /^(lobby|invite)$/.test(S.ov.t)) drawOv(); };
  addEventListener('rs-friends', easy('friends', fr));

  // ---------------------------------------------------------------- what the buttons do (data-a="what:with")
  const need = async (f) => { const t = await f(); toast(t === 'sent' ? 'Invite sent' : t && !/^https?:/.test(t) ? t : t || ''); };
  const click = (s) => { const b = $(s); if (b) b.click(); };
  const ACT = {
    none() {}, back() { go('home'); }, tab(p) { if (p !== S.pg || S.ov) go(p); }, go(p) { go(p); }, close() { if (C.screen() === 'mpchar') { mp.pendingJoin = null; go('home'); return; } shut(); },
    ov(t) { if (t === 'invite') { if (mp.locked) { toast('Unlock the lobby first'); return; } open(t); if (!inRoom()) ACT.host(); return; } open(t); },
    title() { C.show('title', -1); }, settings() { click('#cog'); }, how() { C.show('how'); }, bell(e) { if (F()) F().bell(e); }, friends(v) { if (S.ov) shut(); if (F()) F().open(v); }, pstats() { lbMod().then(L => L.openStats()).catch(() => toast("Can't open that just now")); },
    host() { click('#mp-host2'); }, retry() { click('#devmp-retry'); }, rejoin() { click('#rejoin-btn'); }, clearclosed() { click('#last-close .lc-clear'); shut(); redraw(); },
    join() { const c = S.join.trim(); if (!/^[A-Z0-9]{4}$/.test(c)) { toast('Type the 4-letter code your mate gave you.'); return; } const i = $('#lob-code'); if (i) i.blur(); C.join(c); }, joinroom() { click('#char-next'); },
    leave() { shut(); click('#room-leave'); go('home'); toast('You left the lobby'); },
    share() { need(C.share); }, copy() { need(C.copy); },
    lock() { C.setOpt('lock', !mp.locked); toast(mp.locked ? 'Lobby locked' : 'Lobby open'); }, setopt(k, v) { C.setOpt(k, v); drawOv(); }, bots(v) { C.setOpt('botDiff', v); drawOv(); }, fake(n) { click(`#room-fakes button[data-f="${n}"]`); setTimeout(drawOv, 60); },
    kick(id) { if (S.sure !== id) { S.sure = id; drawOv(); return; } S.sure = ''; C.kick(id); drawOv(); },
    async addf(fc, k, el) { if (typeof k !== 'string') return; el.disabled = true; el.textContent = '…'; const j = await F().api({ a: k === 'asksyou' ? 'accept' : 'add', id: fc }); if (!j || j.error) toast((j && j.error) || "Couldn't reach the server. Try again."); await F().hb(); drawOv(); },
    async inv(id, el) { el.disabled = true; el.textContent = '…'; const j = await F().api({ a: 'invite', id }); if (j && j.ok) (S.asked = S.asked || new Set()).add(id); else toast((j && j.error) || "Couldn't send that. Try again."); drawOv(); },
    // the game
    guestpick() { toast('The host picks the game'); }, flt(f) { S.flt = f; draw(); const s = $('.sc', pgs); if (s) s.scrollTop = 0; },
    mode(id) { const P = placesOf(id), p = picked() || C.pick(), room = C.room() || !!gm(id).mp, ok = P.filter(q => !C.lockedCard(id, q.id, room)); const at = (ok.find(q => q.id === S.flt) || ok.find(q => q.id === p.place) || ok[0] || P[0]).id, vs = C.VARIANTS[id] && C.VARIANTS[id](room).o.map(o => o[0]); S.pick = { id, place: at, v: vs ? (vs.includes(p.mode) ? p.mode : vs.includes(C.defVar(id)) ? C.defVar(id) : vs[0]) : C.defVar(id) }; open('mode'); },
    place(p) { S.pick.place = p; $$('.wh', ovs).forEach(b => { const on = b.dataset.a === 'place:' + p; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }, opt(v) { S.pick.v = v; drawOv(); },
    select() { const d = S.pick; if (gm(d.id).mp && !C.room()) { S.want = { place: d.place, mode: d.v }; go('home'); ACT.ov('invite'); toast('This one needs your mates'); return; } if (!C.setPick(d.place, d.v)) { toast('That one is locked just now'); return; } go('home'); S.nw = true; redraw(); },
    start() { const w = C.waiting(); if (w.length) { toast('Not ready yet: ' + w.map(p => p.name || 'someone').join(', ')); return; } const p = C.pick(); if (C.lockedCard(C.cardOf(p.mode), p.place, C.room())) { toast('That game is locked just now'); go('games'); return; } C.go(); },
    ready() { C.setReady(!mp.ready); },
    // people
    poke(id, el, ev) { if (id === 'me') { open('chr'); return; } knock(el, ev, id); }, who(id) { if (id !== S.who) { S.who = id; if (T3) T3.stop('lock'); $('.pg', pgs).classList.remove('busy'); draw(); } whirl(); }, emo() { S.emo = !S.emo; if (!S.emo && T3) T3.stop('lock'); draw(); }, act(i, el) { jig('lock', +i, el); }, speak() { say(SO[S.who].l); },
    pal(id) { setLook('3d'); C.setChar(id); draw(); toast("You're " + SO[id].n); }, chr(id) { C.setChar(id); drawOv(); if (S.pg === 'home' || S.pg === 'pro') under(); }, look(v) { setLook(v); drawOv(); if (S.pg === 'home') under(); },
    dance() { S.dance = !S.dance; if (!S.dance && T3) T3.stop('me'); draw(); }, jig(i, el) { jig('me', +i, el); if (net()) mp.net.send({ t: 'jig', k: +i }); },
    chat(t) { C.chat(t); }, send() { const i = $('#lob-say'); if (!i || !i.value.trim()) return; C.chat(i.value); S.draft = i.value = ''; }, board(b) { S.tab = b; draw(); },
  };
  const under = () => { const o = S.ov; S.ov = null; draw(); S.ov = o; if (o) drawOv(); };      // (the page behind a pop-up, drawn again)
  function setLook(v) { if (S.look === v) return; S.look = v; if (v !== '3d') S.dance = false; LS.set('rs_look', v); if (net() && mp.sayHi) mp.sayHi(); }
  lob.addEventListener('click', (ev) => { const e = ev.target.closest('[data-a]'); if (!e || !lob.contains(e)) return; const [a, ...r] = e.dataset.a.split(':'); if (e.tagName === 'BUTTON' && !/^(poke|chat|jig|act)$/.test(a)) C.blip(520, 0.04); if (ACT[a]) ACT[a](...r, e, ev); });
  lob.addEventListener('input', (ev) => { const t = ev.target; if (t.id === 'lob-code') { t.value = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); S.join = t.value; } if (t.id === 'lob-say') S.draft = t.value; });
  lob.addEventListener('keydown', (ev) => { const e = ev.target.closest('.spin'); if (e && /^Arrow(Left|Right)$/.test(ev.key)) { if (T3) T3.turn('lock', T3.yaw('lock') + (ev.key === 'ArrowRight' ? 0.4 : -0.4)); ev.preventDefault(); } if (e && ev.key === 'Enter') say(SO[e.dataset.spin].l); if (ev.key === 'Enter' && ev.target.id === 'lob-code') ACT.join(); if (ev.key === 'Enter' && ev.target.id === 'lob-say') ACT.send(); });
  document.addEventListener('keydown', (ev) => { if (ev.key !== 'Escape' || !S.on || $('body > .frm, #lb-modal') || !($('#settings') || { hidden: true }).hidden) return; if (S.ov) ACT.close(); else if (S.pg !== 'home') go('home'); });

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

  // the lobby's pictures are fetched while you're on the title (the pub first), so it never opens on an empty street
  const warm = () => setTimeout(async () => { if (C.gone()) return; const p = streetPl(), c = C.char(), L = ['sk_' + p, (S.wide ? 'wd_' : 'st_') + p, S.look === '3d' ? 's_' + c : c === 'ronnie' ? 'r_0' : 'p_' + PF[c], 'm_' + C.cardOf(C.pick().mode)]; for (const k of L) { const i = new Image(); i.src = u(k); try { await i.decode(); } catch (e) {} } if (S.look === '3d' && !C.gone() && !C.going()) mod3().then(M => M.ahead(c)).catch(() => {}); }, 900);
  if (!/[?&]go=1/.test(location.search)) { if (document.readyState === 'complete') warm(); else addEventListener('load', warm, { once: true }); }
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
    on: () => S.on || (live() && C.screen() === 'title' && !C.gone()), look: () => S.look === '3d', state: S, act: ACT, toast, follow, heroLayout, three: () => T3,
    away() { S.away = true; drop3(); },      // (a game's loading: menu.js go)
    // the phone's BACK: true if there was something here to shut or go back from
    back() { const st = $('#settings'); if (st && !st.hidden) { click('#set-close'); return true; } const lb = $('#lb-modal .close'); if (lb) { lb.click(); return true; } if (!S.on) return false; if (S.ov) { ACT.close(); return true; } if (S.pg !== 'home') { go('home'); return true; } return false; },
  };
})();
