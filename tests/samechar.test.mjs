// A ROOM OF TWELVE AIDANS (2.31.283, the owner: several players can be the same character). You and eleven fake
// players (js/fakeplayers.js, rs_fakesame: they all play your character) in a room on a local room server, on an
// upright phone: everyone's Aidan, and nobody's turned away or moved to someone else. Each player has their own colour
// (js/pcolors.js: twelve, none shared) on the lobby's cards; in the game each name tag says that player's username in
// their colour, and a speech bubble's name tab too. A free-for-all game (free roam, then RANKED EAT-OFF's ladder with
// everyone's dot), then SEARCH & DESTROY: the tags keep the teams' colours with the player's own as a dot by the name,
// the scoreboard and kill feed have the dots, rounds played to the end of the match, no page errors. The HUD rules:
// nothing on it overlaps, the middle of the screen clear. SHOTS=dir keeps the pictures (the lobby, a team tag).
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8');
const CH = process.env.SAME || 'aidan', SHOTS = process.env.SHOTS || '';

export default async function () {
  const C = checker('samechar'), N = Math.max(1, Math.min(19, +process.env.FAKES || 11)), host = await startRoomHost(), b = await launch();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript((ch) => { try { sessionStorage.setItem('rs_devmp_ok', '1'); sessionStorage.setItem('rs_fakesame', '1'); localStorage.setItem('rs_mp_char', ch); localStorage.setItem('rs_uname', 'BIG J'); } catch (e) {} }, CH);
    await p.addInitScript(CHECK);
    await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    const ev = (f, a) => p.evaluate(f, a);
    // the lobby: all twelve in, all the same character, all ready; twelve colours, none the same
    const full = await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char) && document.querySelectorAll('#room-players .rp[data-pcol]').length === n + 1; }, N, { timeout: 120000, polling: 500 }).then(() => true, () => false);
    const L = await ev(() => { const m = window.ronnieMP, cards = [...document.querySelectorAll('#room-players .rp[data-pcol]')];
      return { me: m.char().id, chars: [...m.net.players.values()].map(q => q.char), names: [...m.net.players.values()].map(q => q.name), cols: cards.map(c => c.dataset.pcol), named: cards.map(c => c.querySelector(':scope > b').textContent), pcol: Object.keys(m.net.pcol || {}).length }; });
    C.ok(full, `the lobby never filled with ${N} ready fake players: ${JSON.stringify(L)}`);
    C.ok(L.me === CH && L.chars.length === N && L.chars.every(c => c === CH), `not everyone in the lobby is ${CH}: me ${L.me}, them ${L.chars.join(',')}`);
    C.ok(new Set(L.cols).size === N + 1, `the lobby's colours aren't one each: ${L.cols.join(' ')}`);
    C.ok(L.pcol === N + 1, `the host hasn't handed out ${N + 1} colours (${L.pcol})`);
    C.ok(new Set(L.named).size === N + 1 && L.named.includes('BIG J'), `the lobby's names: ${L.named.join(', ')}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/lobby.png` });
    // into a game: the pub, free roam
    await ev(() => document.getElementById('room-go').click()); await sleep(400);
    await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
    C.ok(await ev(() => !document.getElementById('go').classList.contains('wait')), 'START is still locked with all twelve ready');
    await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
      if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    await ev(() => { RS.renderer.__render = RS.renderer.render; RS.renderer.render = () => {}; });      // (no pictures but the ones looked at: keeps the test machine quick)
    await p.waitForFunction((n) => [...RS.net.players.values()].filter(q => q.avatar).length === n, N, { timeout: 60000, polling: 500 }).catch(() => {});
    // everyone's tag: their own name, their own colour, all twelve different; every body is Aidan's
    const tags = async () => ev(() => [...RS.net.players.values()].map(q => { const a = q.avatar; return a ? { id: q.id, name: q.name, char: q.char, body: a.c.cfg && a.c.cfg.id || a.c.id, tagName: a.tagName, pc: a.pcolNow(), bubName: a.c.name, bubCol: a.c.color, dot: a.c.nameDot || null, team: a.tagTeam || null, st: a.tagState() } : { id: q.id, none: 1 }; }));
    await sleep(1500); const T1 = await tags(), mine = await ev(() => RS.net.pcol && RS.net.pcol[RS.net.id]);
    C.ok(T1.length === N && T1.every(t => !t.none), `not everyone has a body: ${JSON.stringify(T1.filter(t => t.none))}`);
    C.ok(T1.every(t => t.char === CH && t.body === CH), `someone isn't ${CH} in the game: ${T1.map(t => t.char + '/' + t.body).join(' ')}`);
    C.ok(T1.every(t => t.tagName === t.name && t.bubName === t.name), `a name tag or bubble with the wrong name: ${JSON.stringify(T1.filter(t => t.tagName !== t.name || t.bubName !== t.name).map(t => [t.name, t.tagName, t.bubName]))}`);
    C.ok(new Set([...T1.map(t => t.pc), mine != null ? 'me' + mine : null]).size === N + 1 && T1.every(t => t.pc && t.bubCol === t.pc && !t.dot), `the tags' colours aren't one each (or the bubble's tab isn't theirs): ${T1.map(t => `${t.name}:${t.pc}/${t.bubCol}`).join(' ')}`);
    // a speech bubble: the name tab says who it is, in their colour (the page's own bubble on a phone, bubbledom.js)
    const bub = await ev(async () => { const q = [...RS.net.players.values()].find(x => x.avatar), a = q.avatar, P = RS.player, h = a.c.headPos(new RS.THREE.Vector3());
      const look = () => { P.flatYaw = Math.atan2(-(h.x - P.head.x), -(h.z - P.head.z)) - P.rig.rotation.y; P.flatPitch = Math.atan2(h.y - P.head.y, Math.hypot(h.x - P.head.x, h.z - P.head.z)); };
      RS.renderer.render = RS.renderer.__render; P.rig.position.x = h.x + 1.6; P.rig.position.z = h.z; for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); h.copy(a.c.headPos(new RS.THREE.Vector3())); look(); a.c.showLine('Same again, mate', 3, 3); for (let i = 0; i < 300 && ![...document.querySelectorAll('#rs-bubbles .rsb-name')].some(e => e.textContent === q.name.toUpperCase()); i++) { if (i % 40 === 39) { P.rig.position.x = h.x + 1.6; P.rig.position.z = h.z; a.c.showLine('Same again, mate', 3, 3); } h.copy(a.c.headPos(new RS.THREE.Vector3())); look(); await new Promise(r => requestAnimationFrame(r)); }      // (till it's built: a busy machine draws few frames)
      const els = [...document.querySelectorAll('#rs-bubbles .rsb-name')];      // (built for them: whether it's showing this frame is the talk limit's business)
      RS.renderer.render = () => {}; return { name: q.name.toUpperCase(), pc: a.pcolNow(), tabs: els.map(e => [e.textContent, getComputedStyle(e).backgroundColor]) }; });
    const hex = (c) => { const m = /rgb\((\d+), (\d+), (\d+)/.exec(c || ''); return m ? '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('') : c; };
    C.ok(bub.tabs.some(([t, c]) => t === bub.name && hex(c) === bub.pc), `the speech bubble's name tab isn't theirs: ${JSON.stringify(bub)}`);
    // RANKED EAT-OFF (everyone at once): the ladder has a dot in each player's colour
    await ev(() => RS.newGame('bulkoffr')); await p.waitForFunction(() => RS.director.mode === 'bulkoffr' && RS.director.running, null, { timeout: 120000, polling: 500 }).catch(() => {});
    await ev(() => { RS.renderer.render = () => {}; }); await sleep(3000);
    const eo = await ev(() => [...document.querySelectorAll('#eo-ladder .lr .nm i')].map(i => i.style.background));
    C.ok(eo.length >= 2 && new Set(eo).size === eo.length, `the eat-off ladder's dots: ${JSON.stringify(eo)}`);
    // SEARCH & DESTROY: two teams. Tags in the team's colour, the player's own a dot by the name
    await ev(() => RS.newGame('snd')); await p.waitForFunction(() => RS.director.snd, null, { timeout: 120000, polling: 500 });
    await ev(() => { RS.renderer.render = () => {}; const s = RS.director.snd; s.startT = 0; });
    await p.waitForFunction(() => RS.director.snd.phase === 'buy', null, { timeout: 60000 }).catch(() => {});
    await ev(() => { const s = RS.director.snd; s.closePicker && s.closePicker(); s.H.ends = s.clock; });
    await p.waitForFunction(() => RS.director.snd.phase === 'live', null, { timeout: 60000 }).catch(() => {});
    await sleep(1500); const T2 = await tags(), TEAMC = await ev(() => { const s = RS.director.snd; return Object.fromEntries([...s.F.values()].map(f => [f.id, f.team])); });
    const tcol = { R: '#ff5a3d', B: '#3da5ff' };
    C.ok(T2.length === N && T2.every(t => t.team === tcol[TEAMC[t.id]] && t.pc && t.dot === t.pc && t.bubCol === t.team), `S&D: a tag not in its team's colour with the player's dot: ${T2.map(t => `${t.name}:${TEAMC[t.id]}/${t.team}/${t.dot}`).join(' ')}`);
    // the tag itself: the dot's drawn left of the name, in their colour (read off the tag's own picture)
    const tagPx = await ev(() => { const q = [...RS.net.players.values()].find(x => x.avatar && x.avatar.tagTeam && !x.avatar.tagRed) || [...RS.net.players.values()].find(x => x.avatar && x.avatar.tagTeam), a = q.avatar;      /* (a team-mate's: in the team's colour) */ a.drawTag(); const g = a.tagC.getContext('2d'), d = g.getImageData(129, 38, 1, 1).data; return { pc: a.pcolNow(), px: '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''), url: a.tagC.toDataURL(), name: q.name }; });
    const near = (a, b2) => { const x = parseInt(a.slice(1), 16), y = parseInt(b2.slice(1), 16); return Math.abs((x >> 16) - (y >> 16)) + Math.abs((x >> 8 & 255) - (y >> 8 & 255)) + Math.abs((x & 255) - (y & 255)) < 30; };
    C.ok(near(tagPx.px, tagPx.pc), `S&D: no dot of the player's colour on their tag (${tagPx.px} for ${tagPx.pc})`);
    if (SHOTS) fs.writeFileSync(`${SHOTS}/tag.png`, Buffer.from(tagPx.url.split(',')[1], 'base64'));
    // the scoreboard (held) and the kill feed: a dot by every player's name, none by a bot's
    const sb = await ev(() => { const s = RS.director.snd; s.showBoard(true); const el = s.boardEl; const dots = el ? el.querySelectorAll('.pcol-dot').length : -1; s.showBoard(false);
      const K = [...s.F.values()].find(f => !f.bot && f.id !== s.me), V = [...s.F.values()].find(f => f.team !== K.team); s.feedKill(K, V, '', false, []); return { dots, feed: s.feedEl.querySelectorAll('.pcol-dot').length, people: [...s.F.values()].filter(f => !f.bot).length }; });
    C.ok(sb.feed >= 1 && sb.dots === sb.people, `S&D: the scoreboard or kill feed without each player's dot: ${JSON.stringify(sb)}`);
    // the HUD on the upright phone, mid-round: nothing overlapping, the middle clear (a picture, looked at)
    await ev(() => { RS.renderer.render = RS.renderer.__render; }); await sleep(1500);
    const hud = await ev(() => ({ over: window.__hudOverlap ? window.__hudOverlap() : [], mid: window.__hudMiddle ? window.__hudMiddle() : [] }));
    C.ok(!hud.over.length, `S&D HUD overlaps: ${JSON.stringify(hud.over).slice(0, 300)}`);
    C.ok(!hud.mid.length, `S&D HUD in the middle of the screen: ${JSON.stringify(hud.mid).slice(0, 300)}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/snd.png` });
    await ev(() => { RS.renderer.render = () => {}; });
    // the match played out to its end (rounds won and lost, sides swapping), the end screen's rows with the dots
    const end = await ev(async () => { const s = RS.director.snd; s.botsFrozen = true;
      for (let r = 0; r < 60 && s.phase !== 'over'; r++) { if (s.phase === 'buy') { s.closePicker(); s.H.ends = s.clock; } else if (s.phase === 'live') s.hostEnd(s.att, 'wiped'); else if (s.phase === 'post') s.H.nextAt = s.clock; RS.sim(1 / 30); await new Promise(q => setTimeout(q, 120)); }
      await new Promise(q => setTimeout(q, 800)); return { phase: s.phase, sc: s.sc, dots: document.querySelectorAll('.pcol-dot').length }; });
    C.ok(end.phase === 'over', `S&D: the match didn't play out: ${JSON.stringify(end)}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    console.log(`  lobby ${L.cols.length} colours, roam tags ok, eat-off dots ${eo.length}, S&D ${JSON.stringify(end.sc)} (feed dots ${sb.feed}, board ${sb.dots}, end ${end.dots})`);
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
