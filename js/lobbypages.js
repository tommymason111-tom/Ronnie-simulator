// MATES, SCORES, TROPHIES AND YOUR PROFILE (the owner's picks of 29 December 2026: docs/wiki/requests-2026-12-29-menus.md), as pages of
// the new lobby. js/lobbyui.js draws them like its own (its X and ACT); what they need of it comes in the kit, K. The looks: css/lobby.css,
// MATES AND SCORES. Tests: tests/matespages.test.mjs
//   room     MATES, when you're not in a room: OPEN A LOBBY, GOT A CODE?, ADD A MATE, who's on (JOIN where there's a room to get in, else ASK), who isn't
//            (in a room it's the code and the chat: js/lobbyui.js)
//   scores   a picture for each game there's a board for, with who's top of it. A tap: `board`, that game's whole list
//   board    the list, by the game's main number (goals); its other boards (wins, saves...) are chips over it. A tap on anybody: `person`
//   person   everything that's kept about them in that game, or, off PLAYER STATS (yours) and "Everything they've done", every game they've played
//   trophies js/trophypage.js draws it
//   pro      your profile
// The numbers: js/leaderboard.js getBoard (/lb: best scores, by name), getStatBoard and getStats (/fr: what everybody's done, by username). Nothing's sent but
// the asking. A board's kept a minute; who was top is kept on this phone (rs_tops), so there's a name on every picture as the page opens
(function () {
  'use strict';
  // what each board counts: [its name on the server, its chip, what it says over the list, how a number's said]
  const num = (v) => Number(v || 0).toLocaleString('en-GB'), of = (one, many) => (v) => `${num(v)} ${v === 1 ? one : many || one + 's'}`, quid = (v) => '£' + num(v), wins = of('win');
  // every game there's a board for, in the order they're shown. b: its boards, the first is the one it's known by. p: what there is about somebody in it, [the number, what it's called, its board],
  // the main one first ('@x': it's off the board x itself). st: the game's name in the stats
  const GAMES = [
    { k: 'eatoff', n: 'EAT-OFF', st: 'eatoff', b: [['eatoff', 'BEST SCORE', 'Best in a minute', num], ['ranked', 'RANKED', 'Ranked, best rating', num], ['eo_w', 'RANKED WINS', 'Most ranked wins', wins]],
      p: [['@eatoff', 'BEST SCORE'], ['@ranked', 'RANKED RATING'], ['w', 'RANKED WINS', 'eo_w'], ['g', 'RANKED GAMES'], ['b', 'BEST RANKED SCORE'], ['e', 'RANKED POINTS']] },
    { k: 'sweep', n: 'SUPERMARKET SWEEP', s: 'SWEEP', st: 'sweep', b: [['sweep', '', 'Biggest trolley', (v) => num(v) + ' kcal']], p: [['@sweep', 'BIGGEST TROLLEY, KCAL'], ['g', 'GAMES IN A ROOM']] },
    { k: 'runpub', n: 'RUN THE PUB', st: 'runpub', b: [['runpub', 'FRIDAY NIGHT', 'Most taken on a Friday', quid], ['runpub1', 'QUIET NIGHT', 'Most taken on a quiet night', quid], ['runpub3', 'CUP FINAL', 'Most taken on cup final day', quid]],
      p: [['@runpub', 'FRIDAY NIGHT'], ['@runpub1', 'QUIET NIGHT'], ['@runpub3', 'CUP FINAL'], ['g', 'NIGHTS IN A ROOM']] },
    { k: 'fives', n: 'KICK ABOUT', st: 'fives', own: 1, b: [['fv_gl', 'GOALS', 'Most goals', of('goal')], ['fv_w', 'WINS', 'Most wins', wins], ['fv_mg', 'MEGS', 'Most megs', of('meg')]],
      p: [['gl', 'GOALS', 'fv_gl'], ['as', 'ASSISTS'], ['mg', 'MEGS', 'fv_mg'], ['sv', 'SAVES'], ['w', 'WINS', 'fv_w'], ['g', 'GAMES'], ['mvp', 'MAN OF THE MATCH']] },
    { k: 'salad', n: 'ROCKET LEAGUE', st: 'salad', own: 1, b: [['sb_gl', 'GOALS', 'Most goals', of('goal')], ['sb_w', 'WINS', 'Most wins', wins], ['sb_sv', 'SAVES', 'Most saves', of('save')], ['sb_dm', 'DEMOS', 'Most demos', of('demo')], ['sb_b', 'BEST MATCH', 'Most points in a match', of('point')]],
      p: [['gl', 'GOALS', 'sb_gl'], ['as', 'ASSISTS'], ['sv', 'SAVES', 'sb_sv'], ['dm', 'DEMOS', 'sb_dm'], ['w', 'WINS', 'sb_w'], ['g', 'GAMES'], ['b', 'BEST MATCH, POINTS', 'sb_b'], ['mvp', 'DRIVER OF THE MATCH']] },
    { k: 'snd', n: 'SEARCH & DESTROY', st: 'snd', b: [['sd_k', 'KILLS', 'Most kills', of('kill')], ['sd_w', 'WINS', 'Most wins', wins], ['sd_hs', 'HEADSHOTS', 'Most headshots', of('headshot')], ['sd_pl', 'PLANTS', 'Most bombs planted', of('plant')], ['sd_df', 'DEFUSES', 'Most bombs defused', of('defuse')]],
      p: [['k', 'KILLS', 'sd_k'], ['d', 'DEATHS'], ['kd', 'KILLS A DEATH'], ['hs', 'HEADSHOTS', 'sd_hs'], ['as', 'ASSISTS'], ['pl', 'BOMBS PLANTED', 'sd_pl'], ['df', 'BOMBS DEFUSED', 'sd_df'], ['w', 'WINS', 'sd_w'], ['g', 'GAMES'], ['mvp', 'BEST IN A ROUND']] },
    { k: 'gungame', n: 'GUN GAME', st: 'gungame', b: [['gg_k', 'KILLS', 'Most kills', of('kill')], ['gg_w', 'WINS', 'Most wins', wins], ['gg_bt', 'BATTED', 'Most batted', (v) => num(v) + ' batted']],
      p: [['k', 'KILLS', 'gg_k'], ['d', 'DEATHS'], ['kd', 'KILLS A DEATH'], ['hs', 'HEADSHOTS'], ['bt', 'BATTED', 'gg_bt'], ['w', 'WINS', 'gg_w'], ['g', 'GAMES']] },
    { k: 'imposter', n: 'IMPOSTER', st: 'imposter', b: [['im_iw', 'AS THE IMPOSTER', 'Most wins as the imposter', wins], ['im_cw', 'AS THE FAITHFUL', 'Most wins as the faithful', wins]],
      p: [['iw', 'WINS AS THE IMPOSTER', 'im_iw'], ['cw', 'WINS AS THE FAITHFUL', 'im_cw'], ['ik', 'KILLS'], ['jobs', 'JOBS DONE'], ['ig', 'TIMES THE IMPOSTER'], ['g', 'GAMES']] },
    { k: 'prophunt', n: 'PROP HUNT', st: 'prophunt', b: [['ph_f', 'FOUND', 'Most props found', (v) => num(v) + ' found'], ['ph_w', 'WINS', 'Most wins', wins]], p: [['f', 'PROPS FOUND', 'ph_f'], ['sv', 'ROUNDS LASTED'], ['w', 'WINS', 'ph_w'], ['g', 'GAMES']] },
    { k: 'boss', n: 'BOSS FIGHT', st: 'boss', b: [['boss_dmg', 'DAMAGE', 'Most damage', (v) => num(v) + ' damage'], ['boss_w', 'WINS', 'Most wins', wins]], p: [['dmg', 'DAMAGE', 'boss_dmg'], ['w', 'WINS', 'boss_w'], ['g', 'GAMES']] },
  ];
  const ALL = { k: 'all', n: 'EVERY GAME', pic: 'everyone', b: [['wins', '', 'Most wins', wins]], p: [] };      // (over all of them: off PLAYER STATS)
  const REST = [['squad', 'THE WHOLE SQUAD', 'everyone'], ['bbq', "IAN'S BARBECUE", 'bbq'], ['date', 'DATE NIGHT', 'date']];      // (counted, with no board)
  const at = (k) => (k === 'all' ? ALL : GAMES.find(g => g.k === k)) || GAMES[0], isStat = (b) => /_|^wins$/.test(b), nth = (n) => num(n) + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  window.LobbyPages = function (K) {
    const { S, C, $, esc, u, face, ic, hd, wall, hl, brk, SO, known, F, mp, picOf, rejoin, statusText, lastOn, gmNow, go, draw, drawOv, toast, open, shut, pop, gh, LS, MOD, trophyMod, badge, rb } = K, pgs = K.pgs;
    const lbMod = () => window.getJs('leaderboard.js'), on = (id) => $(id, pgs), UN = /^[A-Za-z0-9_]{3,16}$/;
    const sq = (c, src) => `<span class="por sq" style="--c:${SO[c].c}"><img src="${src || face(c)}" alt=""></span>`, faceOf = (p) => { const c = known(p.c || 'ronnie'); return sq(c, picOf(p.pic, p.id, c)); };
    const chv = '<i class="chv" aria-hidden="true"></i>';
    const pic = (k) => `<img class="gp" src="${u('m_' + k)}" alt="">`;

    // ---------------------------------------------------------------- MATES
    const fst = () => { const f = F(); return f && f.state.avail === true ? f.state : null; };
    const doing = (p) => (!p.on ? lastOn(p.seen, (fst() || {}).now || Date.now()) : p.s === 'game' ? 'Playing ' + gmNow(p.mode) : p.s === 'room' ? 'In a lobby' : 'On now');
    const inOf = (p) => p.on && /^[A-Z0-9]{4}$/.test(p.room || '');      // (the server says which room only when it can be got into)
    const joinB = (p) => (inOf(p) ? `<button type="button" class="cp on" data-a="joinf:${p.id}" aria-label="Join ${esc(p.u || 'them')}">JOIN</button>` : `<button type="button" class="cp" data-a="ask:${p.id}" ${S.asked && S.asked.has(p.id) ? 'disabled' : ''} aria-label="Ask ${esc(p.u || 'them')} to yours">${S.asked && S.asked.has(p.id) ? 'ASKED' : 'ASK'}</button>`);
    const matesSig = () => { const f = fst(); return f ? JSON.stringify([f.friends.map(p => [p.id, p.u, p.pic, p.c, p.on, p.s, p.room, p.mode, p.on ? 0 : p.seen]), f.inq.map(p => p.id), rejoin()]) : String(F() && F().state.avail) + rejoin(); };
    let msig = '';
    function mates() {
      msig = matesSig(); const f = fst(), st = statusText(), L = f ? [...f.friends].sort((a, b) => (b.on - a.on) || (inOf(b) - inOf(a)) || (b.seen - a.seen) || String(a.u).localeCompare(String(b.u))) : [], up = L.filter(p => p.on), off = L.filter(p => !p.on), none = F() && F().state.avail === null;
      return wall('MATES', `<div class="sc mts"><div class="mt3"><button type="button" class="tl gt on" data-a="host"><img src="${u('m_everyone')}" alt=""><b>Open a lobby</b></button><button type="button" class="tl mtb" data-a="ov:code">${ic('chat')}<b>Got a code?</b></button><button type="button" class="tl mtb" data-a="friends:friends">${ic('plus')}${f && f.inq.length ? `<i class="bdg">${f.inq.length}</i>` : ''}<b>Add a mate</b></button></div><div class="mrs">
        ${st ? `<div class="sla stt" role="status">${esc(st)}${$('#devmp-retry') ? '<button type="button" class="cp on" data-a="retry">TRY AGAIN</button>' : ''}</div>` : ''}
        ${rejoin() ? `<button type="button" class="row rr" data-a="rejoin">${ic('back')}<span><b>Back into room ${esc(rejoin())}</b><small>You were in there a minute ago</small></span>${chv}</button>` : ''}
        ${(f ? f.inq : []).slice(0, 20).map(p => `<div class="row rr req">${faceOf(p)}<span><b>${brk(p.u || 'New player')}</b><small>Wants to be mates</small></span><button type="button" class="cp" data-a="fre:decline:${p.id}" aria-label="No to ${esc(p.u || 'them')}">NO</button><button type="button" class="cp on" data-a="fre:accept:${p.id}" aria-label="Yes to ${esc(p.u || 'them')}">YES</button></div>`).join('')}
        ${hl('On now', up.length || '')}${up.map(p => `<div class="row rr">${faceOf(p)}<button type="button" class="who" data-a="mate:${p.id}"><b>${brk(p.u || 'New player')}</b><small>${esc(doing(p))}</small></button>${joinB(p)}</div>`).join('') || `<p class="rr non">${none ? 'Looking for your mates…' : !f ? "Can't reach your mates just now. A code still gets you in." : L.length ? "Nobody's on just now. Open a lobby and send them the link." : 'Add a mate by username and you’ll see here when they’re on.'}</p>`}
        ${off.length ? `${hl('Not on')}<div class="offs">${off.map(p => `<button type="button" data-a="mate:${p.id}" aria-label="${esc(p.u || 'New player')}. ${esc(doing(p))}">${faceOf(p)}</button>`).join('')}</div>` : ''}</div></div>`);
    }
    const OV = {
      code: () => pop('codeq', 'Got a code?', `${gh('GOT A CODE?')}<div class="in2"><label for="lob-code">Your mate's 4 letters</label><input type="text" id="lob-code" value="${esc(S.join)}" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="ABCD"><button type="button" class="go" data-a="join">GET IN</button></div>`),
      // one of your mates: how they're doing, and what you can do about them
      mate() {
        const f = fst(), p = f && f.friends.find(x => x.id === S.mate); if (!p) return pop('mch', 'Gone', `${gh('GONE')}<div class="in2"><p>They're not on your list any more.</p></div>`);
        const n = esc(p.u || 'New player'), sure = (k, a, b) => `<button type="button" class="ol ${S.sure === k ? 'sure' : ''}" data-a="fsure:${k}">${S.sure === k ? b : a}</button>`, asked = S.asked && S.asked.has(p.id);
        return pop('mch', n, `${gh(brk(p.u || 'New player'))}<div class="in2"><div class="mhd">${faceOf(p)}<p>${esc(doing(p))}</p></div>${inOf(p) ? `<button type="button" class="go" data-a="joinf:${p.id}">JOIN</button>` : p.on ? `<button type="button" class="go" data-a="ask:${p.id}" ${asked ? 'disabled' : ''}>${asked ? 'ASKED' : 'ASK TO YOURS'}</button>` : `<button type="button" class="go" data-a="text:${p.id}">SEND A LINK</button>`}
          <button type="button" class="ol" data-a="matestats">THEIR NUMBERS</button><div class="g2">${sure('remove', 'REMOVE', 'SURE?')}${sure('block', 'BLOCK', 'SURE?')}</div></div>`);
      },
    };

    // ---------------------------------------------------------------- the boards, kept for a minute
    const boards = {}, NOW = () => Date.now(); let tops = {}; try { tops = JSON.parse(LS.get('rs_tops', '{}')) || {}; } catch (e) {}
    function getBoard(b) {
      const q = boards[b]; if (q && (q.busy || NOW() - q.t < (q.slow ? 20000 : q.ok ? 60000 : 0))) return q.p;      // (told to slow down: not all ten again straight away, or it never lets up)
      const e = boards[b] = { busy: true, t: NOW(), d: q && q.d };
      return e.p = lbMod().then(L => (isStat(b) ? L.getStatBoard(b).then(d => (d && d.ok && Array.isArray(d.top) ? { n: d.n, me: d.me && { rank: d.me.rank, s: d.me.v }, top: d.top.map(r => ({ rank: r.rank, n: r.u, s: r.v, me: r.me, id: r.id, c: r.c, pic: r.pic })) } : { slow: d && d.error === 'slow down' })) : L.getBoard(b))).catch(() => null)
        .then(d => { const ok = d && Array.isArray(d.top); boards[b] = { t: NOW(), d: ok ? d : e.d, ok, slow: d && d.slow }; if (ok) { const r = d.top[0]; tops[b] = r ? [String(r.n || '').slice(0, 16), r.s, r.me ? 1 : 0] : 0; LS.set('rs_tops', JSON.stringify(tops)); } shown(b); });
    }
    const best = (g) => { const [b, , , say] = g.b[0], q = boards[b], t = tops[b]; return t ? `<span>${brk(t[0])}</span><em>${say(t[1])}</em>` : t === 0 ? 'Nobody yet' : q && !q.busy ? 'No signal' : ''; };
    // (one's come in: only its own words change, in the room that was kept for them)
    function shown(b) {
      if (S.pg === 'scores') { const e = on(`[data-b="${b}"]`), g = e && at(e.dataset.k); if (e) { $('small', e).innerHTML = best(g); e.classList.toggle('on', !!(tops[b] && tops[b][2])); } }
      if (S.pg === 'board') { const e = on('#lob-bd'); if (e && b === cur()[0]) { e.innerHTML = K.whole(rows()); on('.bhd p').innerHTML = mine(); } }
      if (S.pg === 'person') perIn();
    }
    function getTops() { for (const g of GAMES) getBoard(g.b[0][0]); }      // (all together: one after another, a slow signal took ten times as long. The server counts them by the minute, so it's the same to it)
    const local = () => (MOD.trophies && MOD.trophies.nums ? MOD.trophies.nums() : null), dots = (v) => (v == null ? '…' : num(v));
    function scores() {
      const T = local(), nw = K.fresh(0);
      return wall('SCORES', `<div class="sc"><div class="g2 tw"><button type="button" class="row rr" data-a="board:trophies">${ic('trophy')}<span><b>Trophies</b><small id="lob-trn">${T ? `${T.got} of ${T.of}` : '&nbsp;'}</small></span>${nw ? `<i class="bdg">${nw}</i>` : ''}</button><button type="button" class="row rr" data-a="pstats">${ic('people')}<span><b>Player stats</b><small>All your numbers</small></span></button></div>
        <div class="g2">${GAMES.map(g => { const t = tops[g.b[0][0]]; return `<button type="button" class="tl gt sct ${t && t[2] ? 'on' : ''}" data-a="board:${g.k}" data-k="${g.k}" data-b="${g.b[0][0]}">${pic(g.k)}<b class="${(g.s || g.n).length > 13 ? 'lg' : ''}">${g.s || g.n}</b><small>${best(g)}</small></button>`; }).join('')}</div></div>`);
    }

    // ---------------------------------------------------------------- one game's whole list
    const sel = {}, cur = () => { const g = at(S.tab); return g.b.find(b => b[0] === sel[g.k]) || g.b[0]; };
    const mine = () => { const q = boards[cur()[0]], my = q && q.d && q.d.me; return my ? `You're ${nth(my.rank)} of ${num(q.d.n)}, with ${cur()[3](my.s)}.` : q && q.d ? (q.d.top.length ? "You're not on it yet." : 'It could be you.') : q && !q.busy ? '' : '&nbsp;'; };
    const row = (r, i, say) => `<button type="button" class="row rr bdr ${r.me ? 'on' : ''}" data-a="person:${i}"><i>${num(r.rank)}</i>${faceOf(r)}<span><b>${brk(r.n || 'Somebody')}</b></span><em>${say(r.s)}</em></button>`;
    function rows() {
      const g = at(S.tab), [b, , , say] = cur(), q = boards[b];
      if (!q || q.busy && !q.d) return `<span class="vh" role="status">Getting the scores</span>${'<div class="rr bdr sk" aria-hidden="true"></div>'.repeat(8)}`;
      if (!q.d) { const O = ownNums(g); return `<div class="nob"><h2>${q.slow ? 'Slow down' : 'No signal'}</h2><p>${q.slow ? 'Too many goes at once. Try again in a minute.' : "Can't reach the scoreboard just now."}${O ? ' Yours are kept on this phone.' : ''}</p>${O ? `<div class="n3">${tiles(O.map(([t, v]) => [num(v), t]))}</div>` : ''}<button type="button" class="ol" data-a="again">TRY AGAIN</button></div>`; }
      const me = LS.get('rs_uname', ''), T = q.d.top; if (!T.length) return `<div class="nob"><img src="${u('cup1')}" alt=""><h2>Nobody yet</h2><p>${isStat(b) && !g.own ? 'Play it with your mates and the cup could be yours.' : 'Have a go and the cup could be yours.'}</p></div>`;
      return T.map((r, i) => row(r, i, say)).join('') + (q.d.me && !T.some(r => r.me) ? row({ rank: q.d.me.rank, s: q.d.me.s, me: 1, n: me || 'You', c: C.char(), pic: F() && F().state.me.pic, id: F() && F().state.id }, 'me', say) : '');
    }
    const board = () => { const g = at(S.tab), c = cur(); getBoard(c[0]); return wall(g.n, `<div class="sc"><div class="card bhd">${pic(g.pic || g.k)}<div><b>${c[2]}</b><p>${mine()}</p></div></div>${g.b.length > 1 ? `<div class="chips bch">${g.b.map(x => `<button type="button" class="cp ${x === c ? 'on' : ''}" aria-pressed="${x === c}" data-a="sbd:${x[0]}">${x[1]}</button>`).join('')}</div>` : ''}<div class="bdl" id="lob-bd">${rows()}</div></div>`); };
    const ownNums = (g) => { const L = local(); return L && L.own[g.k] || null; };

    // ---------------------------------------------------------------- somebody's numbers. S.per: { n, id, c, pic, me, rank } off the row that was tapped; S.pgm: the game, '' for all of them
    const people = {}, keyOf = (p) => (p.me ? 'me' : p.id || 'u:' + String(p.n).toLowerCase());
    function getPerson(p) {
      const k = keyOf(p), q = people[k]; if (q && (q.busy || NOW() - q.t < 60000 && (q.d || q.no))) return; people[k] = { busy: true, t: NOW(), d: q && q.d };
      const ask = p.me ? {} : p.id ? { id: p.id } : UN.test(p.n || '') ? { u: p.n } : null;
      (ask ? lbMod().then(L => L.getStats(ask)) : Promise.resolve({ error: 'nobody has that username' })).catch(() => null).then(d => { const no = !!(d && d.error === 'nobody has that username'); people[k] = { t: NOW(), d: d && d.ok ? d : null, no }; if (d && d.ok && p.me) LS.set('rs_wins', String(sum(d.m, 'w'))); if (S.pg === 'person') perIn(); if (S.pg === 'pro') proIn(); });
    }
    const sum = (m, k) => Object.values(m || {}).reduce((a, g) => a + (+(g && g[k]) || 0), 0);
    const tile = (v, t, r = '', c = '') => `<div class="nt3 ${c}">${r ? `<i>${r}</i>` : ''}<b class="${String(v).length > 6 ? 'lg' : ''}">${v}</b><span>${t}</span></div>`;
    // (six across: two each, and whatever's over is shared out so the last row's never short. big: the first is the main one, across the top)
    const tiles = (L, big) => { const n = L.length - (big ? 1 : 0), o = n % 3, w = L.map((x, i) => (big && !i ? (o === 1 ? 4 : 6) : o === 1 && !big ? (i >= L.length - 4 ? 3 : 2) : o === 2 && i >= L.length - 2 ? 3 : 2)); return L.map(([v, t, r], i) => tile(v, t, r, `w${w[i]}${big && !i ? ' big' : ''}`)).join(''); };
    // (one number about them: off a board, by their name on it, or off their stats. null: not come yet, '-': there isn't one)
    function numOf(c, p, g, d, busy) {
      if (c[0] === '@') { const b = c.slice(1), q = boards[b]; if (!q || q.busy && !q.d) return null; const r = !q.d ? null : p.me ? q.d.me : q.d.top.find(x => x.n === p.n && !x.me); return r ? at(S.pgm).b.find(x => x[0] === b)[3](r.s).replace(/ .*/, '') : '-'; }
      if (!d) return busy ? null : '-'; let x = (d.m || {})[g.st]; if (!x && d.mine && g.own && ownRec(g)) x = ownRec(g); x = x || {}; return c === 'kd' ? ((x.k || 0) / Math.max(1, x.d || 0)).toFixed(2) : num(x[c]);
    }
    const ownRec = (g) => { const L = local(); return L && L.rec[g.k] || null; };      // (yours, off this phone, till the server has them)
    function perHTML() {
      const p = S.per, q = people[keyOf(p)] || { busy: true }, d = q.d, rk = (d && d.ranks) || {}, m = (d && d.m) || {}, who = (d && d.p) || p, nm = p.me ? LS.get('rs_uname', '') || (d && d.p && d.p.u) || '' : p.n, said = d ? `${of('game')(sum(m, 'g'))}, ${wins(sum(m, 'w'))}` : q.busy ? '&nbsp;' : q.no ? 'Hasn\'t picked a username' : '';
      const head = `<div class="card bhd per">${faceOf({ ...p, ...who, c: who.c || p.c })}<div><h2>${brk(nm || 'You')}</h2><p>`, they = p.me ? 'you' : brk(p.n), sorry = (q.busy || d) ? '' : `<p class="note">${q.no ? 'Only people with a username have the rest kept.' : "Can't get the rest just now."}</p>`;
      if (S.pgm) {
        const g = at(S.pgm), L = g.p.map(([c, t, b]) => [numOf(c, p, g, d, q.busy), t, b && rk[b] ? nth(rk[b]) : '']);
        return `${head}${said}</p></div>${pic(g.k)}</div><div class="n3">${tiles(L.map(([v, t, r]) => [v == null ? '…' : v, t, r]), 1)}</div>${sorry}<button type="button" class="row rr" data-a="allof">${ic('people')}<span><b>${p.me ? 'Every game of yours' : 'Every game they play'}</b><small>${p.me ? 'All your numbers' : `All ${they}'s numbers`}</small></span>${chv}</button>`;
      }
      const G = [...GAMES.map(g => { let x = m[g.st]; if (!x && d && d.mine && g.own) x = ownRec(g); const [c, , b] = g.p.find(y => y[0][0] !== '@' && y[0] !== 'w') || g.p[0], M = g.b.find(y => y[0] === b); return x && x.g ? [g.k, g.n, g.k, x, M ? M[3](x[c] || 0) : ''] : null; }), ...REST.map(([k, n, pc]) => (m[k] && m[k].g ? ['', n, pc, m[k], ''] : null))].filter(Boolean);
      const V = p.me && window.RSRivals ? window.RSRivals : null, R = V ? V.list().slice(0, 5) : [];
      return `${head}${p.me && nm === '' ? 'Pick a username and your games count here' : p.me ? 'All your numbers' : 'All their numbers'}</p></div></div><div class="n3">${tiles([[d && num(sum(m, 'g')), 'GAMES'], [d && num(sum(m, 'w')), 'WINS'], [d && (rk.wins ? nth(rk.wins) : '-'), 'FOR WINS']].map(([v, t]) => [v || (q.busy ? '…' : '-'), t]))}</div>${sorry}
        ${p.me && !nm ? `<button type="button" class="go" data-a="friends:profile">PICK A USERNAME</button>` : ''}<button type="button" class="row rr" data-a="board:all">${ic('crown')}<span><b>Most wins</b><small>Everybody, every game</small></span>${chv}</button>
        ${G.length ? hl('Game by game') + G.map(([k, n, pc, x, v]) => { const a = `${pic(pc)}<span><b>${n}</b><small>${of('game')(x.g)}, ${wins(x.w || 0)}</small></span>${v ? `<em>${v}</em>` : ''}`; return k ? `<button type="button" class="row rr gbg" data-a="pgame:${k}">${a}${chv}</button>` : `<div class="row rr gbg">${a}</div>`; }).join('') : d ? `<p class="rr non">${p.me ? 'No games in a room yet. Tommy says this is the healthiest your record\'s ever looked.' : 'No games in a room yet.'}</p>` : ''}
        ${V ? hl('Rivals') + (R.map(r => `<div class="row rr"><span><b>${brk(r.u)}</b><small>${V.KINDS.filter(k => r.c[k[0]] || r.c[k[1]]).map(k => `${k[2].toLowerCase()} ${r.c[k[0]] || 0}-${r.c[k[1]] || 0}`).join(', ')}</small></span><em>${r.you} - ${r.them}</em></div>`).join('') || '<p class="rr non">No grudges yet. Play your mates and they start here.</p>') : ''}`;
    }
    const perIn = () => { const e = on('#lob-per'); if (!e) return; const h = K.whole(perHTML()); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
    function person() { const g = S.pgm && at(S.pgm); getPerson(S.per); if (g) for (const c of g.p) if (c[0][0] === '@') getBoard(c[0].slice(1)); return wall(g ? g.n : 'PLAYER STATS', `<div class="sc" id="lob-per">${perHTML()}</div>`); }

    // ---------------------------------------------------------------- YOUR PROFILE. Bites and trophies are your record's (js/progress.js), always there; wins are the server's, or what this phone knows till it answers
    const proNums = () => { const T = local(), q = people.me, w = q && q.d ? sum(q.d.m, 'w') : null, was = LS.get('rs_wins', ''), least = T ? T.wins : null; return [[dots(T && T.bites), 'BITES', 'pstats'], [dots(w != null ? w : was !== '' ? Math.max(+was || 0, least || 0) : least), 'WINS', 'pstats'], [dots(T && T.got), 'TROPHIES', 'board:trophies']]; };
    const lost = () => { const q = people.me; return q && !q.busy && !q.d; };
    const proHTML = () => proNums().map(([v, t, a]) => `<button type="button" class="nt3 w2" data-a="${a}"><b class="${String(v).length > 6 ? 'lg' : ''}">${v}</b><span>${t}</span></button>`).join('');
    const proIn = () => { const e = on('#lob-st'), n = on('#lob-pn'); if (e) e.innerHTML = proHTML(); if (n) n.textContent = lost() ? "No signal: some of it's from last time" : 'Every game, and where you come'; };
    function pro() {
      const s = SO[C.char()], n = K.myName(), row = (i, a, t, d, id = '') => `<button type="button" class="row rr" data-a="${a}">${ic(i)}<span><b>${t}</b><small${id}>${d}</small></span>${chv}</button>`; getPerson({ me: 1 });
      return wall('PROFILE', `<div class="sc fill"><div class="card pro"><img class="bod" src="${u('s_' + s.id)}" alt="${s.n}"><div><h2 class="${n.length > 9 ? 'lg' : ''}">${brk(n)}</h2><p>Playing as ${s.n}</p><button type="button" class="cp on" data-a="ov:chr">CHANGE CHARACTER</button></div></div>
        <div class="n3" id="lob-st" aria-live="polite">${proHTML()}</div>${row('trophy', 'pstats', 'All my numbers', lost() ? "No signal: some of it's from last time" : 'Every game, and where you come', ' id="lob-pn"')}${row('friends', 'friends:profile', 'Picture, friends and backup', 'Your face, your mates, your account')}${row('dice', 'how', 'How to play', 'The controls and every game')}${K.inRoom() ? '' : row('house', 'title', 'Opening screen', 'Go back and feed Ronnie')}</div>`, rb('gear', 'settings', 'Settings'));
    }

    // ---------------------------------------------------------------- going in and back. S.trail: the pages behind this one, each as it was left
    const snap = () => ({ pg: S.pg, tab: S.tab, per: S.per, pgm: S.pgm, y: (on('.sc') || {}).scrollTop || 0 });
    const into = (pg, to = {}) => { const L = [...(S.trail || []), snap()].slice(-12); Object.assign(S, to); go(pg); S.trail = L; };
    const self = () => ({ me: 1, n: LS.get('rs_uname', ''), c: C.char(), pic: F() && F().state.me.pic, id: F() && F().state.id });
    const ACT = {
      board(k) { if (k === 'trophies') into('trophies'); else into('board', { tab: k }); },
      sbd(b) { sel[S.tab] = b; draw(); }, again() { const b = cur()[0]; delete boards[b]; draw(); },
      person(i) { const q = boards[cur()[0]], r = i === 'me' ? self() : q && q.d && q.d.top[+i]; if (r) into('person', { per: r.me ? self() : { n: r.n, id: r.id, c: r.c, pic: r.pic }, pgm: S.tab === 'all' ? '' : S.tab }); },
      pstats() { into('person', { per: self(), pgm: '' }); }, allof() { const t = (S.trail || [])[S.trail.length - 1]; if (t && t.pg === 'person' && !t.pgm) K.back(); else into('person', { pgm: '' }); }, pgame(k) { into('person', { pgm: k }); },
      mate(id) { S.mate = id; open('mate'); }, matestats() { const f = fst(), p = f && f.friends.find(x => x.id === S.mate); if (p) into('person', { per: { n: p.u, id: p.id, c: p.c, pic: p.pic }, pgm: '' }); },
      joinf(id) { const f = fst(), p = f && f.friends.find(x => x.id === id); if (!p || !inOf(p)) { toast("They've gone from there"); return; } if (S.ov) shut(); F().join(p.room); },
      async fre(a, id, el) { el.disabled = true; const j = await F().api({ a, id }); if (!j || j.error) toast((j && j.error) || "Couldn't reach the server. Try again."); else toast(a === 'accept' ? "You're mates now" : a === 'remove' ? 'Removed' : a === 'block' ? "Blocked. They can't see you or ask again" : 'Not this time'); await F().hb(); if (S.on && S.pg === 'room') draw(); },
      async fsure(a, el) { if (S.sure !== a) { S.sure = a; drawOv(); return; } S.sure = ''; const id = S.mate; el.disabled = true; await ACT.fre(a, id, el); shut(); },
    };
    // (your mates' news, and pictures that come after their names: drawn again only if it says something else)
    addEventListener('rs-friends', K.easy('mates', () => { if (S.on && S.pg === 'room' && !K.inRoom() && matesSig() !== msig) draw(); if (S.ov && S.ov.t === 'mate') drawOv(); }));
    addEventListener('rs-pics', K.easy('mpics', () => { if (!S.on) return; if (S.pg === 'person') perIn(); else if (S.pg === 'board' || S.pg === 'room' && !K.inRoom()) draw(); }));
    addEventListener('rs-rec', () => { if (S.on && S.pg === 'pro') proIn(); });
    // (the page is up: ask for what it shows)
    const after = (pg) => { if (pg === 'scores') { getTops(); if (!local()) trophyMod().then(() => { const T = local(), e = on('#lob-trn'); if (T && e) e.textContent = `${T.got} of ${T.of}`; }).catch(() => {}); } if (pg === 'pro' && !local()) trophyMod().then(proIn).catch(() => {}); if (pg === 'person' && !local()) trophyMod().then(perIn).catch(() => {}); };
    return { X: { scores, board, person, pro, trophies: () => wall('TROPHIES', '<div class="sc" id="lob-lb"></div>') }, mates, OV, ACT, after, GAMES };
  };
  window.LobbyPages.GAMES = GAMES;
})();
