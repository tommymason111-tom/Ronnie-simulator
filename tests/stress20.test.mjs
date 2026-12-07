// 20-PLAYER STRESS (the owner, 2026-12-07: "up to 20 people tonight"): full rooms on the local room server (never the
// live Worker), made with lib/stress.mjs: real games through the real menus, the game's own fake players, and light
// Node players to fill up. Every network here is SIMULATED (lib/netem.mjs), never a real phone or a real network.
// Not in the CI list (minutes each): node run.mjs stress20, ST= picks the parts:
//   refuse    20 light players fill a room; five more are each turned away cleanly ('refused' full, a 4003 close); the 20
//             notice nothing (no leave, no host change, poses still flowing); one leaves and the next one gets in
//   measure   what each player's phone gets and sends, and the server's work, with 5, 10, 15, 18 and 20 in the room
//             (ST_NS= the counts, ST_MODE= the mode: everyone (THE WHOLE SQUAD) by default, snd for Search & Destroy)
//   B         Search & Destroy with 20 (3 real games + the fakes' page with its fakes + light players), everyone
//             shooting, reloading and switching: at every round's end every game agrees with the host on the score,
//             who's alive, health, kills and deaths; the server never drops a message for being over the rate limit
//   D         20 all moving in THE WHOLE SQUAD (the real games on autopilot): how smoothly each game draws the others
//             (lib/mplab.mjs syncReport: jumps, freezes, wobble, how far behind)
//   E         B again with chaos: SIMULATED phone networks on every player (4G, weak Wi-Fi), lines cut and back, a real
//             game's network out for 6s, a light player frozen for 10s: everyone's back in, and agrees again
//   X         B again, the HOST's line cut mid-round (network out 8s): hosting moves to the next in (G1), the match goes
//             on, the old host is back as a player and agrees with the new host at every round's end
//   M         match after match, mode after mode: S&D played to the end, PLAY AGAIN (everyone's READY card), THE WHOLE
//             SQUAD from the host's GAME MODE menu, S&D again: every game follows the host, everyone dealt in each time
// ST_ROUNDS= S&D rounds to check (2), ST_SECS= seconds measured (12), ST_PLACE= the map (pub), ST_LIGHT=/ST_FAKES= the mix.
import { checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { stressRoom, lightPlayer, sdLook, sdAgree, bandwidth, ev } from './lib/stress.mjs';
import { pilot, traceOn, traces, syncReport, headless } from './lib/mplab.mjs';

const PARTS = (process.env.ST || 'refuse,measure,B,D,E,X,M').split(','), PLACE = process.env.ST_PLACE || 'pub';
const ROUNDS = +(process.env.ST_ROUNDS || 2), SECS = +(process.env.ST_SECS || 12);
const say = (...a) => console.log('  ', ...a);
const dropsOf = (host) => { const out = {}; for (const [, R] of host.rooms) for (const a of R.room.att.values()) if (a && a.dropped) out[a.name] = a.dropped; return out; };

export default async function () {
  const C = checker('stress20');
  for (const part of PARTS) { const t0 = Date.now();
    try { await RUN[part](C); } catch (e) { C.ok(false, `${part}: crashed ${String(e.stack || e).slice(0, 400)}`); }
    say(`(${part}: ${((Date.now() - t0) / 1000).toFixed(0)}s)`); }
  return C.fails;
}

const RUN = {
  // ---- a 21st to 25th player: turned away, cleanly, and nobody inside notices
  async refuse(C) {
    const host = await startRoomHost(), code = 'FULL'; const L = [];
    try {
      for (let i = 0; i < 20; i++) { L.push(lightPlayer(host.url, code, { name: 'P' + (i + 1), seed: i + 1, anchor: { x: 0, z: 0, y: 1.62 } })); await sleep(30); }
      await sleep(1500);
      C.ok(L.every(l => l.st.id), `refuse: only ${L.filter(l => l.st.id).length} of 20 got in`);
      const hostId = L[0].st.hostId, got0 = L.map(l => l.st.got);
      const extra = []; for (let i = 0; i < 5; i++) { extra.push(lightPlayer(host.url, code, { name: 'X' + (i + 1), seed: 100 + i })); await sleep(60); }
      await sleep(2000);
      for (const [i, x] of extra.entries()) { C.ok(x.st.refused === 'full', `refuse: player ${21 + i} not told the room is full (${x.st.refused})`); C.ok(x.st.closes.some(([c]) => c === 4003), `refuse: player ${21 + i}'s line not closed with 4003 (${JSON.stringify(x.st.closes)})`); C.ok(!x.st.id, `refuse: player ${21 + i} was let in`); }
      C.ok(L.every(l => !l.st.byType.leave && (l.st.byType.join || [0])[0] <= 19), 'refuse: the room saw comings and goings for the refused players');
      C.ok(L.every(l => l.st.hostId === hostId), 'refuse: hosting moved');
      C.ok(L.every((l, i) => l.st.got > got0[i] + 20), 'refuse: poses stopped flowing inside the room');
      C.ok(L.every(l => !l.st.closes.length), 'refuse: someone inside was dropped');
      // one leaves: the next one in gets the place
      L[19].stop(); await sleep(800); const nx = lightPlayer(host.url, code, { name: 'NEXT', seed: 555 }); await sleep(1500);
      C.ok(!!nx.st.id && !nx.st.refused, `refuse: a free place wasn't given to the next player (${nx.st.refused})`); L.push(nx);
      say(`refuse: 20 in, 5 refused ('full', 4003), the 21st in after one left; server ${host.stats.joins} joins, ${host.stats.refused} refused`);
      for (const x of extra) x.stop();
    } finally { for (const l of L) l.stop(); await host.close(); }
  },

  // ---- what a phone gets with 5..20 players
  async measure(C) {
    const NS = (process.env.ST_NS || '5,10,15,18,20').split(',').map(Number), mode = process.env.ST_MODE || 'everyone';
    const R = await stressRoom({ place: PLACE, mode, guests: 1, light: 0 });
    const rows = [];
    try {
      for (const N of NS) {
        const bv = await ev(R.H, () => window.GAME_BUILD || '');
        while (R.lights.length + R.pages.length < N) { const i = R.lights.length; R.host.links.set('L' + i, 'lan'); R.lights.push(lightPlayer(R.host.lab('L' + i), R.code, { name: 'LITE ' + (i + 1), char: ['ethan', 'harry', 'noah', 'dylan', 'ben', 'alfie'][i % 6], build: bv, seed: 1000 + i })); await sleep(50); }
        await sleep(5000);
        const bw = await bandwidth(R, SECS); const [h, g] = bw.full;
        rows.push({ N, guestDownKBs: g.downKBs, guestDownMps: g.downMps, guestUpKBs: g.upKBs, hostUpKBs: h.upKBs, hostUpMps: h.upMps, lightDownKBs: bw.light ? bw.light.downKBsP50 : null, srvOutKBs: bw.server.outKBs, srvOutMps: bw.server.outMps, srvInMps: bw.server.inMps, usPerMsg: bw.server.usPerMsg, guestHandleMsPerS: g.handleMsPerS });
        say(`N=${N} (${mode}, ${PLACE}): guest gets ${g.downKBs}KB/s in ${g.downMps} msgs/s [${g.downTop}]; host sends ${h.upKBs}KB/s [${h.upTop}]; server out ${bw.server.outKBs}KB/s ${bw.server.outMps} msgs/s, ${bw.server.usPerMsg}us a message in`);
        C.ok(g.status === 'on' && h.status === 'on', `measure N=${N}: a game's line isn't on (${h.status}, ${g.status})`);
      }
      console.table(rows);
      const d = dropsOf(R.host); C.ok(!Object.keys(d).length, 'measure: the server dropped messages over the rate limit: ' + JSON.stringify(d));
      for (const p of R.pages) C.ok(!p.errors.length, `measure ${p.key}: page errors ${p.errors.slice(0, 3).join(' | ')}`);
    } finally { await R.close(); }
  },

  // ---- Search & Destroy, 20 shooting
  async B(C) { await sd(C, 'B', {}); },
  async E(C) { await sd(C, 'E', { chaos: true }); },
  // (the host's phone drops mid-round: hosting moves on and the match carries on; the old host is back as a player)
  async X(C) { await sd(C, 'X', { hostDrop: true }); },

  // ---- 20 all moving: how smoothly everyone's drawn
  async D(C) {
    const R = await stressRoom({ place: PLACE, mode: 'everyone', guests: 1, fakes: +(process.env.ST_FAKES || 10), light: +(process.env.ST_LIGHT || 7) });
    try {
      for (const [i, p] of R.pages.entries()) await pilot(p, 11 + i, { chat: false, punch: false, throwFood: false });
      await sleep(4000); await traceOn(R.pages, true); await sleep(SECS * 1000); const tr = await traces(R.pages); await traceOn(R.pages, false);
      const rep = syncReport(tr, 0), P = rep.players;
      say(`D: ${R.pages.length} real games + ${R.fakes} fakes + ${R.lights.length} light; real games drawing each other: ${JSON.stringify(P && { pairs: P.pairs, delayP50: P.delayP50, rmsP50: P.rmsP50, p95Max: P.p95Max, jumps: P.jumps, freezes: P.freezes })}`);
      if (P) { C.ok(P.jumps <= 2, `D: other players jumped ${P.jumps} times`); C.ok(P.freezes <= 1, `D: other players froze ${P.freezes} times`); C.ok(P.rmsP50 < 0.25, `D: drawn ${P.rmsP50}m off where they were (median)`); }
      const bw = await bandwidth(R, 6); say('D: guest gets', bw.full[1].downKBs + 'KB/s', bw.full[1].downMps + ' msgs/s; [' + bw.full[1].downTop + ']');
      for (const p of R.pages) C.ok(!p.errors.length, `D ${p.key}: page errors ${p.errors.slice(0, 3).join(' | ')}`);
    } finally { await R.close(); }
  },
  // ---- match after match, mode after mode, with 20: S&D to the end, PLAY AGAIN (everyone's READY card), THE WHOLE SQUAD,
  // then S&D again. Every real game follows the host each time, nobody's lost on the way, everyone's dealt in
  async M(C) {
    const R = await stressRoom({ place: PLACE, mode: 'snd', guests: 1, fakes: +(process.env.ST_FAKES || 10), light: +(process.env.ST_LIGHT || 7) });
    try {
      const n = R.pages.length + R.fakes + R.lights.length, guests = R.pages.filter(p => p !== R.H);
      say(`M: ${n} players (${R.pages.length} real games, ${R.fakes} fakes, ${R.lights.length} light) at ${PLACE}`);
      const looks = () => Promise.all(R.pages.map(p => ev(p, () => { const d = RS.director, s = d && d.snd, n = ronnieMP.net; return { mode: d && d.fullMode, run: !!(d && d.running), ph: s ? s.phase : null, r: s ? s.round : null, F: s ? s.F.size : null, others: n.players.size, line: n.status }; }).catch(e => ({ err: String(e).slice(0, 80) }))));
      const all = async (label, ok, secs = 120) => { let L = []; for (let k = 0; k < secs / 2; k++) { L = await looks(); if (L.every(ok)) break; await sleep(2000); }
        const good = L.every(ok); C.ok(good, `M ${label}: ${JSON.stringify(L)}`); say(`M: ${label}: ${good ? 'every game' : 'NOT every game'} ${JSON.stringify(L[1] || {})}`); return good; };
      const ready = async () => {      // (the READY card: each real guest taps READY, the light players and fakes answer by themselves, the host GO)
        for (const G of guests) { await G.waitForFunction(() => document.querySelector('#rc-card.on .rc-ready'), null, { timeout: 30000 }).catch(() => {}); await ev(G, () => { const r = document.querySelector('#rc-card .rc-ready'); if (r && !r.classList.contains('on')) r.click(); }); }
        const go = await R.H.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 45000 }).then(() => true, () => false);
        C.ok(go, 'M: the READY card never let the host start'); await ev(R.H, () => { const g = document.querySelector('#rc-card .rc-go'); if (g) g.click(); }); };
      const pick = async (id) => { await ev(R.H, () => { const m = document.getElementById('pause-mode'); if (!m.getClientRects().length) document.getElementById('menu-btn').click(); }); await sleep(600);
        await ev(R.H, () => document.getElementById('pause-mode').click()); await sleep(600);
        await ev(R.H, (id) => { const c = document.querySelector(`#pause-mode-list .flip[data-id="${id}"]`); if (!c.classList.contains('sel')) c.click(); }, id); await sleep(400);
        await ev(R.H, () => document.querySelector('#pause-mode-list .mp-go').click()); await ready(); };
      const sdIn = (x) => x.mode === 'snd' && x.run && x.r === 1 && (x.ph === 'buy' || x.ph === 'live') && x.F >= Math.min(20, n) && x.others === n - 1;
      const heard = () => R.lights.map(l => l.st.sdLog.filter(e => e[0] === 'sdRound').length);
      // 1. a whole S&D match, to the end (the host plays the rounds out)
      await all('S&D under way', (x) => x.mode === 'snd' && x.run && x.ph && x.ph !== 'wait');
      await ev(R.H, async () => { const s = RS.director.snd; for (let k = 0; k < 60 && s.phase !== 'over'; k++) { if (s.phase === 'buy') s.H.ends = s.clock; else if (s.phase === 'live') s.hostEnd(s.att, 'wiped'); else if (s.phase === 'post') s.H.nextAt = s.clock; await new Promise(r => setTimeout(r, 500)); } });
      await all('the match over', (x) => x.ph === 'over', 60);
      // 2. PLAY AGAIN (everyone)
      const h0 = heard(); await ev(R.H, () => document.getElementById('over-again').click()); await ready();
      await all('S&D again after PLAY AGAIN, everyone dealt in', sdIn);
      C.ok(heard().every((c, i) => c > h0[i]), `M: a light player never heard the new match's first round: ${JSON.stringify(heard())} (before ${JSON.stringify(h0)})`);
      // 3. THE WHOLE SQUAD (from the host's GAME MODE menu)
      await pick('everyone');
      await all('THE WHOLE SQUAD', (x) => x.mode === 'everyone' && x.run && x.others === n - 1 && !x.F);
      await sleep(4000);
      // 4. and S&D again
      const h1 = heard(); await pick('snd');
      await all('S&D again after THE WHOLE SQUAD, everyone dealt in', sdIn);
      C.ok(heard().every((c, i) => c > h1[i]), `M: a light player never heard S&D's first round after the mode change: ${JSON.stringify(heard())}`);
      const d = dropsOf(R.host); C.ok(!Object.keys(d).length, `M: the server dropped messages over the rate limit: ${JSON.stringify(d)}`);
      for (const p of R.pages) C.ok(!p.errors.length, `M ${p.key}: page errors ${p.errors.slice(0, 3).join(' | ')}`);
    } finally { await R.close(); }
  },
};

// S&D with 20: each round's end checked on every real game; E adds the chaos
async function sd(C, tag, { chaos = false, hostDrop = false } = {}) {
  const nets = chaos ? { H: 'wifi', G1: 'g4', F: 'wifiweak', FK: 'wifi' } : {};
  const R = await stressRoom({ place: PLACE, mode: 'snd', guests: 1, fakes: +(process.env.ST_FAKES || 10), light: +(process.env.ST_LIGHT || 7), nets, lightNet: chaos ? 'g4' : 'lan' });
  const T0 = Date.now(); let rounds = 0, checked = 0;
  try {
    const n = R.pages.length + R.fakes + R.lights.length; say(`${tag}: ${n} players (${R.pages.length} real games, ${R.fakes} fakes, ${R.lights.length} light) in S&D at ${PLACE}`);
    let lastEnd = 0, chaosDone = false;
    while (rounds < ROUNDS && Date.now() - T0 < 600000) {
      await sleep(1000);
      // (whoever hosts now: after the host's line drops it's the next in, G1)
      let HP = R.H; if (hostDrop) for (const p of R.pages) if (await ev(p, () => !!(window.ronnieMP && ronnieMP.net && ronnieMP.net.host && ronnieMP.net.status === 'on')).catch(() => false)) { HP = p; break; }
      const h = await sdLook(HP); if (!h || h.err) continue;
      // chaos once the first round's live: lines cut and back, a real game's network out, a light player frozen
      if (chaos && !chaosDone && h.phase === 'live') { chaosDone = true;
        R.lights[0] && R.lights[0].cut(2500); R.lights[1] && R.lights[1].freeze(10000); R.host.links.outage('F', 6000); R.host.links.cut('G1');
        say(`${tag}: chaos: light 1 cut (back in 2.5s), light 2 frozen 10s, the fakes' page's network out 6s, G1's line cut`); }
      if (hostDrop && !chaosDone && h.phase === 'live') { chaosDone = true; R.host.links.outage('H', 8000); R.host.links.cut('H'); say(`${tag}: the host's line cut, its network out 8s`); }
      const ends = h.sc ? h.sc.R + h.sc.B : 0;
      if (ends > lastEnd) { lastEnd = ends; rounds++;
        await sleep(chaos ? 4000 : 1500);      // (everyone's heard the end of the round)
        const looks = []; for (const p of [HP, ...R.pages.filter(q => q !== HP)]) looks.push(await sdLook(p));      // (the host's first: the others are checked against it)
        const bad = sdAgree(looks, { hp: false }); checked++;
        const nf = Object.keys(looks[0].F).length; C.ok(nf >= Math.min(20, n), `${tag} round ${looks[0].round}: only ${nf} fighters for ${n} players (everyone must be dealt in)`);
        say(`${tag}: round ${looks[0].round} over ${JSON.stringify(looks[0].sc)}; ${Object.keys(looks[0].F).length} fighters; ${bad.length ? 'DISAGREE: ' + bad.slice(0, 6).join(' | ') : 'every game agrees'}`);
        C.ok(!bad.length, `${tag} round ${looks[0].round}: games disagree: ${bad.slice(0, 8).join(' | ')}`);
        // (the same news in the same order: each one's a start of the longest, as a line in a 4G stall is a moment behind)
        const seqs = R.lights.filter((l, i) => !(chaos && i < 2)).map(l => l.st.sdLog.filter(e => e[0] !== 'sdState').map(e => JSON.stringify(e))), long = seqs.reduce((a, s) => s.length > a.length ? s : a, []);
        const odd = []; seqs.forEach((s, i) => { const k = s.findIndex((e, j) => e !== long[j]); if (k >= 0) odd.push(`light ${i}: #${k} ${s[k]} (others ${long[k]})`); });
        C.ok(!odd.length, `${tag}: light players heard the host's S&D news differently: ${odd.slice(0, 3).join(' | ')}`);
        if (rounds === 1) { const bw = await bandwidth(R, 6); say(`${tag}: a real guest gets ${bw.full[1].downKBs}KB/s ${bw.full[1].downMps} msgs/s [${bw.full[1].downTop}]; host sends ${bw.full[0].upKBs}KB/s ${bw.full[0].upMps}/s [${bw.full[0].upTop}]; server ${bw.server.outMps} msgs/s out, ${bw.server.usPerMsg}us a message`); }
      }
    }
    C.ok(checked >= Math.min(ROUNDS, 1), `${tag}: no round ended in ${((Date.now() - T0) / 1000).toFixed(0)}s`);
    const shots = R.lights.reduce((a, l) => a + l.st.shots, 0), hits = R.lights.reduce((a, l) => a + l.st.hits, 0), kills = R.lights.reduce((a, l) => a + l.st.kills, 0);
    say(`${tag}: light players fired ${shots}, claimed ${hits} hits, got ${kills} kills; reloads ${R.lights.reduce((a, l) => a + l.st.reloads, 0)}, switches ${R.lights.reduce((a, l) => a + l.st.switches, 0)}`);
    const d = dropsOf(R.host); C.ok(!Object.keys(d).length, `${tag}: the server dropped messages over the rate limit: ${JSON.stringify(d)}`);
    for (const p of R.pages) { const st = await ev(p, () => window.ronnieMP && ronnieMP.net && ronnieMP.net.status).catch(() => null); C.ok(st === 'on', `${tag} ${p.key}: line ${st}`); C.ok(!p.errors.length, `${tag} ${p.key}: page errors ${p.errors.slice(0, 3).join(' | ')}`); }
    if (hostDrop) { const hosts = []; for (const p of R.pages) hosts.push(await ev(p, () => !!ronnieMP.net.host).catch(() => null));
      C.ok(hosts.filter(Boolean).length === 1 && !hosts[0] && chaosDone, `${tag}: hosting after the host's line dropped (H, G1, F): ${JSON.stringify(hosts)}`); }
    if (chaos) for (const [i, l] of R.lights.slice(0, 2).entries()) C.ok(l.st.opened >= 1 && l.st.id, `${tag}: light ${i + 1} not back in`);
  } finally { await R.close(); }
}
