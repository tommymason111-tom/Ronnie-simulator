// THE DEMO TEST (the owner, 2026-12-23: "smooth multiplayer comes first"): a whole evening on everyone's own phone, all of
// them on 4G, the host too. The same script run on what's live and on each release candidate, so before and after line up:
// each part prints one line starting DEMO4G. Every network is SIMULATED (lib/netem.mjs), never a real phone network; the
// room server is server/worker.js run here, never the live one. Not in the CI list (many minutes): node run.mjs demo4g
//   DEMO=     match  in through the real lobby, a full game played, every game agreeing with the host at the end
//             drop   a guest's signal gone 5s (its line surviving, then dead without a word), its page reloaded mid-game,
//                    the HOST's signal gone 5s (dead without a word; then its line cut, so hosting moves): how long until
//                    they're playing in the same game again, with their score and side
//             three  three full games in a row: PLAY AGAIN, then the host changes to another game and back
//             blip   each real game's signal gone for half a second, over and over: does anyone drawn jump, is anyone told someone left
//             load   a first visit and a second one, on no network, 4G and weak 4G (the files from a local web server set up
//                    like the real one): MB, and seconds till the menu, the lobby and a pub game (DEMO_LOADS= none,g4,g4weak)
//   DEMO_MODE= snd | imposter | prophunt | everyone     DEMO_NET= g4 | g4weak (everyone's, the host's too)     DEMO_PLACE= pub
//   DEMO_N= players (7)     DEMO_REAL= real games among them (3; the rest are light Node players)     DEMO_MAX= minutes a game at most (18)
//   DEMO_GAMES= the games `three` plays, in order (snd,everyone,imposter), instead of the same one three times     DEMO_ROOM=live  the
//                    room's own rule as deployed: anyone silent a minute is put out, their hosting with them (ten minutes otherwise)
//   DEMO_SECS= seconds of THE WHOLE SQUAD, which has no end of its own (240), or of each spell of blip (60)     DEMO_LIVE= Prop Hunt's
//                    seconds of seeking a round (its own 3 to 4 minutes otherwise)
//   DEMO_SOFT= minutes into a game when the host's game starts ending rounds quickly, to see it out on a slow machine (11; three: 5)
//   DEMO_FAST=1  short rounds (the host's game ends them): only to check the test itself
// WHAT TO TRUST: 'own' freezes (the page's thread's own work, however busy the machine; the fixed sum's ms beside them says
// how fast this machine is), jumps, lateness (while 'node late' is under 30ms), drops, agreement, and seconds to be back
// except a reload's, which is mostly this machine building the level (its steps are printed apart). The drawing isn't
// measured: these machines have no graphics chip, so it's left out (one game draws a small frame now and then, to count the
// shaders built during play: each is a likely hitch on a real phone).
import fs from 'fs';
import os from 'os';
import path from 'path';
import { chromium } from 'playwright';
import { checker, sleep } from './lib/game.mjs';
import { namePick, pickGame, tapIn } from './lib/room.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startWebHost } from './lib/webhost.mjs';
import { PROFILES } from './lib/netem.mjs';
import { demoRoom, agree, differ, look, freezes, drawn, playSpans, netLate, findPid, say, ev, pct, N, NET, PLACE, MODE, GAMES, REAL, cpuIn, hot, lost, roomSaid } from './lib/demo.mjs';

const PARTS = (process.env.DEMO || 'match').split(','), FAST = process.env.DEMO_FAST === '1', MAX = +(process.env.DEMO_MAX || 18) * 60000;
const nowT = () => performance.timeOrigin + performance.now(), s1 = (ms) => ms == null ? 'never' : (ms / 1000).toFixed(1) + 's';
const line = (part, bits) => console.log(`DEMO4G ${part} ${GAMES.join('+') || MODE} ${NET} ${PLACE} ${N}p${process.env.DEMO_ROOM === 'live' ? ' (the room\'s own minute)' : ''} | ${bits.filter(Boolean).join(' | ')}`);
const waitFor = async (f, secs, every = 250) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t0 > secs * 1000) return null; await sleep(every); } };
const hostOf = async (R) => { for (const p of [...R.pages]) if (await ev(p, () => !!(window.ronnieMP && ronnieMP.net && ronnieMP.net.host && ronnieMP.net.status === 'on')).catch(() => false)) return p; return R.H; };

export default async function () {
  const C = checker('demo4g');
  for (const part of PARTS) { const t0 = Date.now();
    try { await RUN[part](C); } catch (e) { C.ok(false, `${part}: crashed ${String(e.stack || e).slice(0, 700)}`); line(part, ['DID NOT FINISH: ' + String(e.message || e).slice(0, 160)]); }
    say(`(${part}: ${((Date.now() - t0) / 60000).toFixed(1)} min)`); }
  return C.fails;
}

// ---- the game under way in every phone, dealt in (the host rings the bell, taps START...)
let NOW = MODE;      // (the game on now: `three` can change it)
const kind = () => /^imposter/.test(NOW) ? 'imposter' : NOW === 'prophunt' ? 'prophunt' : NOW === 'snd' ? 'snd' : '';
const looks = (R) => Promise.all(R.pages.map(look));
async function begin(C, R, tag) {
  const k = kind(); let ok;
  if (k === 'snd') ok = await waitFor(async () => (await looks(R)).every(x => x.mode === 'snd' && x.run && x.round >= 1 && x.F && Object.keys(x.F).length >= R.n && x.phase !== 'over'), 120);
  else if (k) {
    C.ok(await waitFor(async () => (await looks(R)).every(x => x.mode && x.mode.startsWith(k) && x.phase), 120), `${tag}: not everyone's in ${k}: ${JSON.stringify((await looks(R)).map(x => [x.mode, x.phase, x.line]))}`);
    await sleep(3000); await ev(await hostOf(R), (k) => { const s = RS.director[k]; if (s.phase === 'waiting') k === 'imposter' ? s.hostDeal() : s.doStart(); }, k);
    const on = k === 'imposter' ? ['intro', 'play', 'meeting', 'eject'] : ['hide', 'seek', 'roundend']; ok = await waitFor(async () => (await looks(R)).every(x => on.includes(x.phase) && x.F && Object.keys(x.F).length >= R.n), 240);
  } else {      // (THE WHOLE SQUAD: out of the warm-up, the host's START)
    C.ok(await waitFor(async () => ev(await hostOf(R), () => { if (!window.RS || !RS.director.running) return false; if (!RS.warm()) return true; const b = document.querySelector('#warm-bar button'); if (b) b.click(); return false; }), 60, 1500), `${tag}: the host's START never began the game`);
    ok = await waitFor(async () => (await Promise.all(R.pages.map(p => ev(p, () => !RS.warm() && RS.director.fullMode)))).every(m => m === NOW), 240); }
  C.ok(ok, `${tag}: ${NOW} never got under way in every game: ${JSON.stringify((await looks(R)).map(x => [x.mode, x.run, x.round, x.phase, x.F && Object.keys(x.F).length, x.line]))}`);
}
// ---- one whole game, from where it is now to its end. DEMO_LIVE: S&D's and Prop Hunt's seconds of play a round, cut short
// by the host's game (only with DEMO_FAST for S&D; Prop Hunt's own rounds are 3 to 4 minutes of seeking each)
async function playGame(C, R, tag, soft = 11) {      // (soft: after so many minutes the host's game ends each round quickly, so a slow machine still sees the match out; DEMO_SOFT)
  const t0 = nowT(), k = kind(), out = { bad: [], rounds: 0, done: false, cut: 0 }, cap0 = +(process.env.DEMO_LIVE || (FAST ? 12 : 0)), softMs = +(process.env.DEMO_SOFT || soft) * 60000; await begin(C, R, tag); out.from = nowT();
  const check = async (what, news) => { const a = await agree(R, 6); if (a.bad.length) out.bad.push(`${what}: ${a.bad.slice(0, 3).join('; ')}`); if (news || a.bad.length) say(`${tag}: ${what}, ${a.bad.length ? 'DISAGREE ' + a.bad.slice(0, 3).join('; ') : `every game agrees (${s1(a.ms)})`}`); };
  const secs = +(process.env.DEMO_SECS || (FAST ? 25 : 240)); let was = '', at = nowT() + 15000, ends = 0;
  while (nowT() - t0 < MAX) {
    const HP = await hostOf(R), h = await look(HP); if (h.phase === 'over') { out.done = true; break; }
    if (!k) { if (nowT() - out.from > secs * 1000) { out.done = true; break; } if (nowT() > at) { at = nowT() + 20000; out.rounds++; await check('playing', false); } await sleep(1000); continue; }      // (THE WHOLE SQUAD has no end of its own: DEMO_SECS of it)
    const quick = FAST || nowT() - out.from > softMs, cap = quick && !FAST ? 15 : cap0; if (quick && !FAST && !out.cut && (k === 'snd' || k === 'prophunt')) { out.cut = 1; out.full = out.rounds; out.fullTo = nowT(); say(`${tag}: ${out.rounds} rounds played in full; the rest cut short by the host's game, to see the match out`); }
    if (k === 'snd' && quick) await ev(HP, (n) => { const s = RS.director.snd; if (!s || !s.host || !s.H) return; if (s.phase === 'buy') s.H.ends = Math.min(s.H.ends, s.clock + 1); else if (s.phase === 'live' && s.H.ends - s.clock < 115 - n) s.hostEnd(s.att, 'wiped'); else if (s.phase === 'post' && s.H.nextAt) s.H.nextAt = Math.min(s.H.nextAt, s.clock + 2); }, cap).catch(() => {});
    if (k === 'prophunt' && cap) await ev(HP, ([n, fast]) => { const s = RS.director.prophunt, t = performance.now() / 1000; if (!s || !s.host || !s.H) return; if (s.phase === 'hide' && fast) s.H.ends = Math.min(s.H.ends, t + 8); if (s.phase === 'seek') { if (s.__r !== s.round) { s.__r = s.round; s.__t = t; } if (t - s.__t > n) s.H.ends = Math.min(s.H.ends, t); } }, [cap, quick]).catch(() => {});
    if (k === 'snd') { const e = h.sc ? h.sc.R + h.sc.B : 0; if (e > ends) { ends = e; out.rounds++; await check(`round ${h.round} over, ${JSON.stringify(h.sc)}`, true); } }
    else { const news = h.phase !== was; if (news || nowT() > at) { was = h.phase; at = nowT() + 20000; if (news && (h.phase === 'roundend' || h.phase === 'meeting')) out.rounds++; await check(`${h.round ? `round ${h.round} ` : ''}${h.phase}`, news); } }
    await sleep(700);
  }
  C.ok(out.done, `${tag}: the game wasn't over after ${s1(nowT() - t0)}`);
  out.to = nowT(); const a = await agree(R, 10); out.end = a; if (a.bad.length) out.bad.push('at the end: ' + a.bad.slice(0, 5).join('; '));
  C.ok(!out.bad.length, `${tag}: games disagree with the host: ${out.bad.slice(0, 4).join(' | ')}`);
  C.ok(a.h && a.h.room && a.h.room.length === R.n, `${tag}: ${a.h && a.h.room && a.h.room.length} in the room at the end, not ${R.n}`);
  return out;
}

// what every real game went through between two moments, in the words of the summary
async function sums(C, R, tag, spans) {      // (spans: [from, to] of each game, not the changing between them)
  await R.take(); const inside = (t) => spans.some(([a, b]) => t >= a && t <= b), F = R.pages.map(p => freezes(p, spans)), mins = spans.reduce((n, [a, b]) => n + b - a, 0) / 60000;
  await R.profiled(); for (const [i, f] of F.entries()) for (const l of f.list.slice(0, 6)) { const p = R.pages[i], near = l.own > 1500 ? p.D.marks.filter(m => m[0] > l.t - 2500 && m[0] < l.t + l.wall + 1500 && !/^(phase|sc|alive|in)$/.test(m[1])).slice(0, 24).map(m => `${((m[0] - l.t) / 1000).toFixed(1)}s ${m[1] === 'msg' ? '' : m[1] + ' '}${m[2]}`).join(', ') : '';
    say(`${tag}: ${p.key} held up ${l.own}ms of its own work (${l.wall}ms on the clock) at ${l.at}, ${new Date(l.t).toISOString().slice(11, 21)}: ${hot(p, l.t, l.ms) || l.by || '?'}${near ? `; what happened round it: ${near}` : ''}`); }
  { const st = R.stops.filter(x => inside(x[0])); if (st.length) say(`${tag}: this test's own process stopped ${st.length} times (${st.sort((a, b) => b[1] - b[0] - a[1] + a[0]).slice(0, 5).map(([a, b]) => `${Math.round(b - a)}ms at ${new Date(a).toISOString().slice(11, 21)}`).join(', ')}): the machine; freezes that were that, left out: ${F.map(f => f.stopped.length).join('/')}`);
    for (const [i, f] of F.entries()) for (const w of f.waits.sort((a, b) => b.wall - a.wall).slice(0, 3)) say(`${tag}: ${R.pages[i].key} kept waiting ${w.wall}ms with ${w.own}ms of its own work (graphics or another process: not counted) at ${new Date(w.t).toISOString().slice(11, 21)}: ${hot(R.pages[i], w.t, w.ms) || '?'}`); if (F.some(f => f.cut)) say(`${tag}: hold-ups that were the test's own profiler, left out: ${F.map(f => f.cut).join('/')}`); }
  { const made = R.pages.map(p => p.D.marks.filter(m => m[1] === 'body' && inside(m[0]))); say(`${tag}: other people's bodies in play: ${made.map((l, i) => `${R.pages[i].key} ${l.filter(m => /^made/.test(m[2])).length} made, ${l.filter(m => /^let go/.test(m[2])).length} let go`).join('; ')}; the test's own pilot over 40ms: ${R.pages.map(p => p.D.marks.filter(m => m[1] === 'pilot').length).join('/')} times, worst ${Math.max(0, ...R.pages.flatMap(p => p.D.marks.filter(m => m[1] === 'pilot').map(m => +(String(m[2]).match(/(\d+)ms/) || [0, 0])[1])))}ms`); }
  const d = drawn(R, spans.flatMap(([a, b]) => playSpans(R, a, b))), L = d.light, W = d.real, net = netLate(R), hits = R.pages.flatMap(p => p.key === 'H' ? [] : p.D.hits.filter(h => inside(h[0])).map(h => h[1])), pings = R.pages.flatMap(p => p.D.pings), prog = R.pages[1] ? R.pages[1].D.prog.filter(p => spans.some(([a, b]) => p[0] > a + 15000 && p[0] < b)).reduce((a, p) => a + Math.max(0, p[1]), 0) : 0;
  for (const r of d.all.filter(r => r.clear > 0).sort((a, b) => b.clear - a.clear).slice(0, 6)) say(`${tag}: ${r.obs} saw ${r.who} jump ${r.jumps.length - r.after} times with nothing held up, ${r.clear.toFixed(2)}m at most`);
  const sent = R.pages.map(p => `${p.key} ${p.D.sent.shot || 0}/${p.D.sent.hit || 0}`).join(' ');
  say(`${tag}: shots fired/hits claimed by the real games: ${sent}; hits never answered with their target still up ${R.pages.map(p => p.D.unheard).join('/')} (target already down ${R.pages.map(p => p.D.gone || 0).join('/')}); pretend network ${net.up}+${net.down}ms (p50), ${net.p95}ms (p95); on-the-clock freezes ${F.map(f => `${f.wall} (${f.wallWorst}ms)`).join(', ')}`);
  return { F, d, bits: [
    `freezes over 100ms (own work) ${R.pages.map((p, i) => p.busy ? '' : `${p.key} ${F[i].n}${F[i].n ? ` worst ${F[i].worst}ms` : ''}`).filter(Boolean).join(', ')} in ${mins.toFixed(1)} min; over 50ms ${F.map(f => f.over50).join('/')}`,
    `jumps judged on the ${d.clean}% of frames clear of a hold-up`,
    L && `others drawn ${L.late}ms late (p95 ${L.late95}), jumps ${L.jumps - L.after} (biggest ${L.clear}m) and ${L.after} just after a hold-up (${L.biggest}m), ${L.off}m off`,
    W && `real games drawn ${W.late}ms late, jumps ${W.jumps - W.after} (biggest ${W.clear}m) and ${W.after} just after a hold-up (${W.biggest}m)`,
    hits.length && `hits back ${pct(hits, 0.5)}ms (p95 ${pct(hits, 0.95)}, ${hits.length})`,
    hits.length && `hits unanswered ${R.pages.reduce((a, p) => a + p.D.unheard, 0)}`,
    pings.length && `ping ${pct(pings, 0.5)}ms (p95 ${pct(pings, 0.95)})`,
    `shaders built in play ${prog}`, `lines dropped ${lost(R)}`],
    trust: `machine: sum ${R.pages.map(p => p.speed).join('/')}ms, node late ${net.node}ms${net.node > 30 ? ' (TOO SLOW: lateness not to be trusted)' : ''}` };
}
function clean(C, R, tag) {
  for (const p of R.pages) { C.ok(!p.crashed, `${tag} ${p.key}: the page crashed`); C.ok(!p.errors.length, `${tag} ${p.key}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`); const cr = p.crashes.filter(c => !/^(start|hang)$/.test(c.k)); p.realCrashes = cr.length; C.ok(!cr.length, `${tag} ${p.key}: crash reports: ${JSON.stringify(cr.slice(0, 2)).slice(0, 400)}`); for (const c of p.crashes.filter(c => c.k === 'hang')) say(`${tag}: ${p.key} "${c.m}" ${c.t}s in (this machine building a level, if it's while loading)`); C.ok(!p.D.errs, `${tag} ${p.key}: the test's own pilot broke: ${JSON.stringify(p.D.marks.filter(m => m[1] === 'pilot error').slice(0, 1))}`); }
  return R.pages.reduce((a, p) => a + p.crashed + p.realCrashes, 0); }

// a page loaded again in the middle of a round: when it could do what, and each time it was held up for 300ms or more: the page's own work or
// waiting (the graphics, or something else on this machine), in which function, how many bodies it had. x: { t0, back, to, w, same }
function reloadTold(R, G, x, bits) {
  const M = G.D.marks.filter(m => m[0] >= x.t0), find = (k, v) => M.find(m => m[1] === k && (v == null || v(String(m[2])))), T = (m) => m ? m[0] : null, sec = (t) => t == null ? 'never' : s1(t - x.t0), last = (k, t) => { let r = '-'; for (const m of M) if (m[1] === k && m[0] <= t) r = m[2]; return r; };
  const up = T(find('play', v => v === 'up')), run = T(find('playing')), dealt = T(find('phase', v => !/wait|^-$/.test(v))), alive = T(find('alive', v => v === 'true')), all = T(M.find(m => m[1] === 'bodies' && /^(\d+)\/\1 bots, (\d+)\/\2 /.test(m[2]) && m[0] >= (dealt || 0)));
  say(`reload ${G.key}: PLAY up ${sec(up)}, in the game ${sec(run)}, in the round ${sec(dealt)}, PICKING TEAMS gone ${sec(T(find('cover', v => v === 'gone')))}, the test calls it back ${sec(x.back)}, up and playing again ${sec(alive)}, everybody's body made ${sec(all)}${x.w ? '' : ' (stopped waiting)'}; watched until ${sec(x.to)}${x.same ? '' : '; A NEW PROCESS: the own work before it was back is not to be trusted'}`);
  say(`reload ${G.key}: bodies: ${M.filter(m => m[1] === 'bodies').map(m => `${sec(m[0])} ${m[2]}`).slice(0, 40).join('; ')}`); say(`reload ${G.key}: rounds: ${M.filter(m => m[1] === 'phase').map(m => `${sec(m[0])} ${m[2]}`).slice(0, 20).join('; ')}`);
  const lap = (L, l) => (L || []).reduce((a, [f, t]) => a + Math.max(0, Math.min(t, l.t + l.ms) - Math.max(f, l.t)), 0), H = G.D.long.filter(l => l.t >= x.t0 && l.t < x.to).map(l => { const wall = l.ms - (l.draw || 0), c = cpuIn(G, l.t, l.t + l.ms); return { t: l.t, ms: l.ms, by: l.by, wall, own: c ? Math.max(0, Math.min(wall, Math.round(c[0]))) : null, test: lap(G.cuts, l) > l.ms * 0.5 ? 'THE TEST\'S PROFILER' : lap(G.stops, l) > l.ms * 0.5 ? 'THE WHOLE MACHINE STOPPED' : '' }; }).filter(l => l.wall >= 300);
  const stage = (name, a, b, n) => { if (a == null || b == null || b <= a) return null; const L = H.filter(l => l.t >= a && l.t < b && !l.test), sum = (f) => L.reduce((q, l) => q + f(l), 0), wall = sum(l => l.wall), own = sum(l => l.own || 0), w = L.reduce((q, l) => Math.max(q, l.wall), 0);
    say(`reload ${G.key}: ${name} (${s1(b - a)}): held 300ms or more ${L.length} times, ${s1(wall)} in all: ${s1(own)} its own work, ${s1(wall - own)} waiting; longest ${s1(w)}`); for (const l of H.filter(l => l.t >= a && l.t < b).sort((p, q) => q.wall - p.wall).slice(0, n).sort((p, q) => p.t - q.t)) say(`reload ${G.key}:   ${sec(l.t)} held ${l.wall}ms, own work ${l.own == null ? '?' : l.own}ms${l.test ? ' ' + l.test : ''}; round ${last('phase', l.t)}; bodies ${last('bodies', l.t)} -> ${last('bodies', l.t + l.ms + 400)}: ${hot(G, l.t, l.ms) || (l.by || []).join(' / ') || '?'}`); return { n: L.length, wall, own, w }; };
  stage('loading, before PLAY', x.t0, up, 5); stage('from PLAY to in the round', up, dealt || x.back, 12); const on = stage('from in the round to up and playing', dealt, alive || x.to, 20), z = alive ? stage('once playing', alive, x.to, 12) : null;
  bits.push(`after a reload: PLAY ${sec(up)}, in the round ${sec(dealt)}, playing ${sec(alive)}, all bodies ${sec(all)}, held in the round before playing ${on ? `${on.n} times ${s1(on.wall)} (own ${s1(on.own)}, longest ${s1(on.w)})` : '-'}, once playing ${z ? `${z.n} times ${s1(z.wall)} (own ${s1(z.own)}, longest ${s1(z.w)})` : '-'}`); }

const RUN = {
  async match(C) {
    const R = await demoRoom();
    try {
      const g = await playGame(C, R, 'match'); roomSaid(R.host, 'in play', g.from); const S = await sums(C, R, 'match', [[g.from, g.fullTo || g.to]]), crashes = clean(C, R, 'match'), dropped = lost(R);
      C.ok(!dropped, `match: lines dropped with nobody cutting them: ${dropped}`);
      line('match', [`${g.done ? 'played to the end' : 'NOT FINISHED'} (${g.rounds} ${kind() === 'imposter' ? 'meetings' : kind() ? 'rounds' : 'checks'}${g.cut ? `, the last ${g.rounds - g.full} cut short` : ''}, ${s1(g.to - g.from)})`, g.bad.length ? `DISAGREE: ${g.bad.length} times, ${g.bad[0].slice(0, 160)}` : 'every game agrees', ...S.bits, `crashes ${crashes}`, S.trust]);
    } finally { await R.close(); }
  },

  // ---- lines lost and found
  async drop(C) {
    const R = await demoRoom({ real: process.env.DEMO_REAL ? REAL : 2 }),      // (two real games unless told: with three, the machine's own hold-ups swamped the seconds)
      bits = [], G = R.G[0], held = []; let again = null;      // (held: [what, from, to]: stretches to say what was holding each page up)
    try {
      await begin(C, R, 'drop'); const going = { snd: 'live', imposter: 'play', prophunt: 'seek' }[kind()];
      const live = (secs = 300) => waitFor(async () => { const HP = await hostOf(R), h = await look(HP); if (h.phase === 'over') { await ev(HP, () => document.getElementById('over-again').click()); await R.ready(C, 'drop'); await sleep(4000); await begin(C, R, 'drop'); return null; } return !going || h.phase === going ? h : null; }, secs, 300);      // (the game's over: the host puts it on again)
      const hold = () => Promise.all(R.pages.map(p => ev(p, () => { const d = RS.director, s = d.snd, h = d.prophunt; if (s && s.host && s.H && s.phase === 'live') s.H.ends = Math.max(s.H.ends, s.clock + 90); if (h && h.host && h.H && h.phase === 'seek') h.H.ends = Math.max(h.H.ends, performance.now() / 1000 + 90); }).catch(() => {})));      // (time to be back in the same round: its clock put back up)
      // one loss: do(it), the signal back after ms; then how long until that game's back in with everyone
      // (DEMO_DROPS: only the losses whose name this matches, e.g. 'reload|host line dead')
      const only = process.env.DEMO_DROPS ? new RegExp(process.env.DEMO_DROPS) : null;
      // what each check found, both ends and the light players (whether the one that dropped is heard by anyone at all):
      // how long since each last heard from the other, whether the page has noticed its line's dead, how late its timers are
      const ends = (p, ref, id) => Promise.all([[p, null], [ref, id]].map(([q, who]) => ev(q, (who) => { const n = ronnieMP.net, t = performance.now(), L = [...n.players.values()], w = who && (n.players.get(who) || L.find(x => String(x.id) === String(who))), age = (x) => x && x.at ? Math.round(t - x.at) : null;
        return { line: n.status, drops: n.drops || 0, quiet: Math.round(t - (n.lastMsg || 0)), tick: Math.round(t - (n.lastTick || 0)), heard: L.filter(x => t - (x.at || -1e9) < 1500).length + '/' + L.length, who: who ? age(w) : null }; }, who).catch(() => null)));
      const lose = async (tag, p, ms, how) => {
        if (only && !only.test(tag)) return null;
        if (!await live()) { C.ok(false, `drop ${tag}: no live round to drop out of`); return null; } await hold(); await sleep(3000); await R.take();
        const b4 = await look(p), hp0 = await hostOf(R), id = b4.me, at = nowT(); await how(); const up = at + ms;
        // back: on the line, in the host's game with the same score and fighters, everyone else moving in it, and it moving in theirs
        const st = { on: null, same: null, both: null, bad: '' }, tale = [], fails = {}; let lastT = 0, lastK = '';
        const note = async (what, ref) => { const t = nowT(); if (lastT) fails[lastK] = (fails[lastK] || 0) + t - lastT; lastT = t; const k = what.replace(/ ?\([\d.]+\)|: .*/g, ''), turn = k !== lastK; lastK = k; if (!turn && t - (tale.at || 0) < 5000) return; tale.at = t;
          const [a, b] = await ends(p, ref, id), lite = Math.min(...R.lights.map(l => { const q = l.st.poses.get(id) || l.st.poses.get(String(id)); return q && q.at ? t - q.at : 1e9; })); if (tale.length < 60) tale.push(`${((t - up) / 1000).toFixed(1)}s ${what} [${p.key}: ${a ? `line ${a.line}, lost ${a.drops}x, last word ${a.quiet}ms ago, its timer ${a.tick}ms ago, hears ${a.heard}` : 'no answer'}; ${ref.key}: ${b ? `heard ${p.key} ${b.who}ms ago, line ${b.line}, last word ${b.quiet}ms ago, hears ${b.heard}` : 'no answer'}; the light players heard ${p.key} ${lite > 1e8 ? 'never' : Math.round(lite) + 'ms ago'}; asked in ${Math.round(nowT() - t)}ms]`); };
        const r = await waitFor(async () => {
          const hp = await waitFor(() => hostOf(R), 1) || R.H, other = R.pages.find(q => q !== p && q.pid) || R.H, ref = p === hp ? other : hp, [me, h] = await Promise.all([look(p), look(ref)]), t = nowT(); if (t < up) return null;
          if (st.on == null && me.line === 'on') st.on = t - up;
          const bad = differ(h, me).filter(x => !/^line/.test(x)); st.bad = bad.slice(0, 3).join('; '); if (me.line !== 'on' || !me.run || bad.length) { await note(me.line !== 'on' ? 'line ' + me.line : !me.run ? 'not in a game' : 'games differ: ' + bad[0].slice(0, 60), ref); return null; } if (st.same == null) st.same = t - up;
          // (only those still up in S&D: a light player who's been killed sends nothing until the next round, so with four of six down the
          // host was called not back until then, its line fine: most likely the 77 and 132 seconds seen once each)
          const [seen, hears] = await Promise.all([ev(ref, (id) => { const q = ronnieMP.net.players.get(id); return !!q && performance.now() - (q.at || -1e9) < 1500; }, id), ev(p, () => { const n = ronnieMP.net, s = RS.director.snd, up = (q) => { const f = s && s.F && (s.F.get(q.id) || s.F.get(String(q.id))); return !f || f.alive; }, L = [...n.players.values()].filter(up); return L.length ? L.filter(q => performance.now() - (q.at || -1e9) < 1500).length / L.length : performance.now() - (n.lastMsg || 0) < 1500 ? 1 : 0; })]).catch(() => [false, 0]);
          await note(seen && hears > 0.4 ? 'back' : [!seen && `${ref.key} doesn't hear ${p.key}`, hears <= 0.4 && `${p.key} hears too few (${hears.toFixed(1)})`].filter(Boolean).join(' and '), ref);
          return seen && hears > 0.4 ? { ms: nowT() - up, me, h } : null; }, 150, 100);
        const af = r ? r.me : await look(p), k = kind(), F0 = k ? b4.F && b4.F[id] : b4.score, F1 = k ? af.F && af.F[id] : af.score, kept = F0 == null || F1 == null ? false : k === 'snd' ? F0[0] === F1[0] && F1[2] >= F0[2] && F1[3] >= F0[3] : k === 'imposter' ? b4.role === af.role : k === 'prophunt' ? F0[0] === F1[0] && F1[2] >= F0[2] : F1 >= F0;      // (S&D: side, kills, deaths; Imposter: role; Prop Hunt: role and points; THE WHOLE SQUAD: what you've eaten)
        // (and fighting again: out until the next round if the room had heard it go)
        const alive = await waitFor(async () => { const x = await look(p); return !x.F || kind() === 'prophunt' ? 1 : x.F[id] && x.F[id][kind() === 'snd' ? 1 : 0] ? nowT() - up : null; }, r ? 1 : 0.1);
        await R.take(); const mk = p.D.marks.filter(m => m[0] > at), lines = mk.filter(m => m[1] === 'line').map(m => `${m[2]} +${((m[0] - at) / 1000).toFixed(1)}s`);
        // (how long this machine had the page (and the one watching for it) held up while it was getting back: seconds a phone wouldn't have)
        const till = r ? up + r.ms : nowT(), heldFor = (q) => q.D.long.filter(l => l.t + l.ms > at && l.t < till).reduce((n, l) => n + Math.min(l.t + l.ms, till) - Math.max(l.t, at), 0), eye = R.pages.find(q => q !== p) || p, held = [heldFor(p), heldFor(eye)];
        const hostNow = await hostOf(R), told = Math.max(0, ...R.pages.filter(q => q !== p).map(q => q.D.marks.filter(m => m[0] > at && m[1] === 'leave' && String(m[2]) === String(id)).length));
        say(`drop ${tag}: line back ${s1(st.on)}, same game ${s1(st.same)}, playing with everyone ${s1(r && r.ms)} after the signal; before ${JSON.stringify(F0)} after ${JSON.stringify(F1)}; alive ${alive != null}; hosting ${hp0.key} -> ${hostNow.key}; others told it left: ${told}; meanwhile this machine held its page ${s1(held[0])} and the one watching ${s1(held[1])}; ${lines.join(', ')}${r ? '' : '; STILL ' + (st.bad || 'line ' + af.line)}`);
        if (!r || r.ms > 10000 || only) { say(`drop ${tag}: what kept it: ${Object.entries(fails).filter(([k]) => k !== 'back').sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${s1(v)}`).join(', ') || 'nothing'}`); for (const x of tale) say(`drop ${tag}: ${x}`); }
        C.ok(r && r.ms <= 10000, `drop ${tag}: ${r ? `back after ${s1(r.ms)}, over 10s` : 'never back in the same game: ' + (st.bad || af.line)}`); C.ok(kept, `drop ${tag}: side or score not kept: before ${JSON.stringify(F0)} after ${JSON.stringify(F1)}`);
        return { r, kept, st, at, up, hostNow, held, alive: alive != null }; };
      const word = (tag, x) => x && bits.push(`${tag} ${s1(x.r && x.r.ms)}${x.kept ? '' : ' SCORE LOST'}${x.alive ? '' : ' (out till the next round)'}${Math.max(...x.held) > 3000 ? ` (pages held up ${s1(Math.max(...x.held))} meanwhile: SLOW MACHINE)` : ''}`);
      const L = R.host.links;
      word('signal out 5s', await lose('signal out 5s', G, 5000, () => L.outage(G.key, 5000)));
      word('guest line dead 5s', await lose('guest line dead 5s', G, 5000, () => { L.outage(G.key, 5000); L.cut(G.key, { server: 'hang' }); }));
      // the page loaded again in the middle of the game (PLAY tapped as soon as it's up)
      { let t0 = 0; const x = await lose('page reload', G, 0, async () => { t0 = nowT(); G.pid0 = G.pid; await G.reload({ waitUntil: 'domcontentloaded', timeout: 120000 }); await ev(G, () => window.__dm.tapPlay()); });
        if (x) { await R.take(); const m = G.D.marks.filter(m => m[0] > t0), when = (f) => { const k = m.find(f); return k ? k[0] - t0 : null; }, joined = when(m => m[1] === 'welcome' || (m[1] === 'line' && m[2] === 'on')), play = when(m => m[1] === 'play' && m[2] === 'up'), c = play ? (cpuIn(G, t0, t0 + play) || [null])[0] : null;
          word('page reload', x); bits.push(`(of it: PLAY up ${s1(play)}, then in ${s1(x.r && play != null ? x.r.ms - play : null)}${c ? `; the page's own work ${s1(c)}` : ''}; no download counted)`); say(`drop page reload: in the room ${s1(joined)}, PLAY up ${s1(play)}`); await findPid(G); await ev(G, (o) => window.__dm.start(o), { pilot: 77, pr: 0.5 });
          // (told to look at the reload: watched until it's up again in a round with everybody's body made, and a while longer)
          if (only || process.env.DEMO_AFTER) { const w = await waitFor(async () => { await R.take(); const v = await look(G), bd = G.D.marks.filter(m => m[0] > t0 && m[1] === 'bodies').pop(), all = bd && /^(\d+)\/\1 bots, (\d+)\/\2 /.test(bd[2]); return v.run && v.F && v.F[v.me] && v.F[v.me][1] && all; }, +(process.env.DEMO_AFTER || 200), 500); await sleep(20000); again = { t0, back: x.r ? t0 + x.r.ms : null, to: nowT(), w, same: G.pid === G.pid0 }; } } }
      // the host's
      const hd0 = nowT(), hd = await lose('host line dead 5s', await hostOf(R), 5000, async () => { const p = await hostOf(R); L.outage(p.key, 5000); L.cut(p.key, { server: 'hang' }); });
      word('host line dead 5s', hd); if (hd) held.push(['host line dead 5s', hd0, nowT()]);
      const hp = await hostOf(R), x = await lose('host line cut 5s', hp, 5000, () => { L.outage(hp.key, 5000); L.cut(hp.key); });
      word('host line cut 5s', x); if (x) { const moved = x.hostNow !== hp; C.ok(moved, 'drop: hosting never moved when the host\'s line was cut'); bits.push(`hosting ${moved ? 'moved to ' + x.hostNow.key : 'did NOT move'}`); }
      // what held each page up from just before the host's line went to its being back (a player just back from a reload too): the
      // page's own work, and waiting for the graphics or another process, kept apart
      await R.take(); await R.profiled(); for (const [tag, from, to] of held) for (const p of R.pages) { const f = freezes(p, [[from, to]]), at = (t) => `${((t - from) / 1000).toFixed(1)}s in`;
        say(`drop ${tag}: ${p.key}'s page over ${s1(to - from)}: ${f.n} freezes over 100ms of its own work, ${s1(f.list.reduce((n, l) => n + l.own, 0))} of it in all; ${f.waits.length} long waits, ${s1(f.waits.reduce((n, w) => n + w.wall, 0))} on the clock with ${s1(f.waits.reduce((n, w) => n + w.own, 0))} of its own work`);
        for (const l of f.list.slice().sort((a, b) => b.own - a.own).slice(0, 5)) say(`drop ${tag}: ${p.key} own work ${l.own}ms (${l.wall}ms on the clock) ${at(l.t)}: ${hot(p, l.t, l.ms) || l.by || '?'}`);
        for (const w of f.waits.slice().sort((a, b) => b.wall - a.wall).slice(0, 5)) say(`drop ${tag}: ${p.key} waited ${w.wall}ms with ${w.own}ms of its own work ${at(w.t)}: ${hot(p, w.t, w.ms) || '?'}`); }
      if (again) reloadTold(R, G, again, bits);
      const a = await agree(R, 15); C.ok(!a.bad.length, `drop: at the end the games disagree: ${a.bad.slice(0, 4).join(' | ')}`); await R.take(); const crashes = clean(C, R, 'drop'), net = netLate(R);
      line('drop', [...bits, a.bad.length ? 'DISAGREE at the end: ' + a.bad[0].slice(0, 120) : 'every game agrees at the end', `crashes ${crashes}`, `machine: sum ${R.pages.map(p => p.speed).join('/')}ms, node late ${net.node}ms`]);
    } finally { await R.close(); }
  },

  // ---- half a second's signal lost, again and again: nobody drawn may jump, nobody's told anyone left. In S&D nobody
  // shoots meanwhile (everyone up and walking about a round whose clock's held); a calm spell first, to compare
  async blip(C) {
    const R = await demoRoom(), secs = +(process.env.DEMO_SECS || 60);
    try {
      await begin(C, R, 'blip'); R.peace = true; for (const p of R.pages) await ev(p, () => { window.__dm.opt.peace = true; });
      const held = async () => { for (const p of R.pages) await ev(p, () => { const d = RS.director, s = d.snd, h = d.prophunt, i = d.imposter; if (s && s.host && s.H) { s.botsFrozen = true; if (s.phase === 'buy') s.H.ends = Math.min(s.H.ends, s.clock + 1); if (s.phase === 'live') s.H.ends = s.clock + 100; } if (h && h.host && h.H && h.phase === 'hide') h.H.ends = Math.min(h.H.ends, performance.now() / 1000 + 5); if (i && i.host && i.H && i.H.killCD) for (const k of i.H.killCD.keys()) i.H.killCD.set(k, 60); }).catch(() => {}); };
      const going = { snd: 'live', imposter: 'play', prophunt: 'seek' }[kind()]; await waitFor(async () => { await held(); return !going || (await looks(R)).every(x => x.phase === going); }, 90, 1000); await sleep(4000);
      const spell = async (f) => { const a = nowT(); while (nowT() - a < secs * 1000) { await held(); await f(nowT() - a); await sleep(500); } await R.take(); return [a, nowT()]; }, n0 = R.lights.map(l => (l.st.byType.leave || [0])[0]);
      const calm = await spell(async () => {}); let k = 0, last = 0; const blips = await spell(async (t) => { if (t - last < 3000 || t > secs * 1000 - 4000) return; last = t; const p = R.pages[k++ % R.pages.length]; R.host.links.outage(p.key, 500); p.blips = (p.blips || 0) + 1; });
      await R.take(); const cut = ([a, b]) => { const out = []; for (let t = a; b - t > 4000; t += 20000) out.push([t, Math.min(b, t + 20000)]); return out; }, A = drawn(R, cut(calm)), B = drawn(R, cut(blips)), left = R.pages.reduce((n, p) => n + p.D.marks.filter(m => m[1] === 'leave' && m[0] > calm[0]).length, 0) + R.lights.reduce((n, l, i) => n + (l.st.byType.leave || [0])[0] - n0[i], 0), dropped = lost(R);
      for (const r of B.all.filter(r => r.big > 0.35).sort((a, b) => b.big - a.big).slice(0, 6)) say(`blip: ${r.obs} saw ${r.who} jump ${r.big.toFixed(2)}m`);
      const w = (D) => [D.light, D.real].map((x, i) => x && `${i ? 'real games' : 'light players'}: jumps ${x.jumps - x.after} (biggest ${x.clear}m) and ${x.after} just after a hold-up, ${x.late}ms late`).filter(Boolean).join('; ');
      const big = Math.max(0, ...B.all.map(r => r.clear)), nJ = B.all.reduce((n, r) => n + r.jumps.length - r.after, 0); C.ok(!nJ, `blip: with half-second signal losses people jumped ${nJ} times, ${big.toFixed(2)}m at most`); C.ok(!left, `blip: someone was told someone left ${left} times`); C.ok(!dropped, `blip: ${dropped} lines given up on over half a second`);
      const crashes = clean(C, R, 'blip'), net = netLate(R);
      line('blip', [`${k} half-second signal losses in ${secs}s`, w(B), `told someone left ${left}`, `lines given up on ${dropped}`, `calm before: ${w(A)}`, `crashes ${crashes}`, `judged on ${B.clean}% of frames`, `machine: node late ${net.node}ms${net.node > 30 ? ' (TOO SLOW)' : ''}`]);
    } finally { await R.close(); }
  },

  // ---- a first visit, and the next one: MB and seconds till the lobby's up, and till a pub game can be played
  async load(C) {
    const web = await startWebHost(), rooms = await startRoomHost(), nets = (process.env.DEMO_LOADS || 'none,g4,g4weak').split(','), rows = {}; const fmt = (r) => `menu ${s1(r.menu)} ${r.menuMB}MB, lobby ${s1(r.lobby)} ${r.lobbyMB}MB, playing ${s1(r.play)} after START (${r.playMB}MB in all, ${r.n} files)`;
    try {
      for (const net of nets) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-visit-')), P = PROFILES[net];
        for (const visit of ['first', 'second']) {
          const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server', ...web.args] });
          try {
            const p = ctx.pages()[0] || await ctx.newPage(); await p.addInitScript(() => { try { sessionStorage.setItem('rs_nouname', '1'); } catch (e) {} }); const errs = []; p.on('pageerror', e => errs.push(e.message));
            web.net(P || null);
            rooms.links.set('V', net === 'none' ? 'lan' : net); const mb = () => +(web.took().bytes / 1048576).toFixed(1), r = {}, t0 = Date.now();
            await p.goto(web.url + 'index.html?relay=' + encodeURIComponent(rooms.lab('V')), { waitUntil: 'commit', timeout: 300000 });
            await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 300000, polling: 100 }); r.menu = Date.now() - t0; r.menuMB = mb();
            // (a wait of minutes: on a first visit over 4G what HOST needs queues behind the downloads. The room's line and its screen timed apart)
            await p.evaluate(() => { const h = setInterval(() => { const n = window.ronnieMP && ronnieMP.net, w = window.__visit || (window.__visit = {}); if (n && !w.asked) w.asked = Date.now(); if (n && n.status === 'on' && !w.on) w.on = Date.now(); if (document.querySelector('.screen.on[data-s="room"]') && !w.room) { w.room = Date.now(); if (w.on) clearInterval(h); } }, 50); });
            await namePick(p, 'VISITOR', 'lewis'); let taps = 0, tapAt = 0;      // (HOST tapped, and again if the game gave up on the room (8s) and put the button back, as a person would)
            const up = await waitFor(async () => { const x = await p.evaluate(() => { const n = window.ronnieMP && ronnieMP.net, b = document.querySelector('#mp-host2'); return { ok: !!(n && n.status === 'on' && document.querySelector('.screen.on[data-s="room"]')), st: n ? n.status : 'none', b: !!(b && !b.disabled), no: /Couldn't connect/.test((document.querySelector('#mp-status2') || {}).textContent || '') }; }); if (x.ok) return true; if (x.b && (!taps || (x.no && !/^(on|connecting)$/.test(x.st) && Date.now() - tapAt > 3000))) { tapAt = Date.now(); taps++; await p.evaluate(() => document.querySelector('#mp-host2').click()); } return false; }, 300, 200);
            if (!up) throw new Error(`load ${net} ${visit}: no lobby in 5 minutes, HOST tapped ${taps} times: ${await p.evaluate(() => JSON.stringify({ scr: (document.querySelector('.screen.on') || {}).dataset, st: window.ronnieMP && ronnieMP.net && ronnieMP.net.status }))}`); if (taps > 1) say(`load ${net} ${visit} visit: HOST had to be tapped ${taps} times`); r.lobby = Date.now() - t0 - 900; r.lobbyMB = mb(); { const w = await p.evaluate(() => window.__visit || {}); say(`load ${net} ${visit} visit: HOST tapped, the room asked for ${s1((w.asked || 0) - t0)}, its line up ${s1((w.on || 0) - t0)}, the lobby on screen ${s1((w.room || 0) - t0)} after opening the page`); }      // (900: this test's own pauses between its taps)
            await sleep(+(process.env.DEMO_DWELL || 20) * 1000);      // (sat in the lobby while the others come in)
            await pickGame(p, PLACE, 'roam'); const t1 = Date.now(); await tapIn(p, 600000); r.play = Date.now() - t1; await sleep(1500); r.playMB = mb(); r.n = web.took().files;
            C.ok(!errs.length, `load ${net} ${visit}: page errors: ${errs.slice(0, 3).join(' | ')}`); (rows[net] || (rows[net] = {}))[visit] = r; say(`load ${net} ${visit} visit: ${fmt(r)}`);
          } finally { await ctx.close().catch(() => {}); } }
        fs.rmSync(dir, { recursive: true, force: true }); }
    } finally { await web.close(); await rooms.close(); }
    // (this machine builds a level far slower than a phone: what a network adds is each visit less the same visit with none)
    const base = rows.none; for (const net of nets) if (net !== 'none') for (const v of ['first', 'second']) { const r = rows[net] && rows[net][v], b = base && base[v]; if (!r) continue;
      console.log(`DEMO4G load ${net} ${v} visit ${PLACE} | downloads ${r.menuMB}MB to the menu, ${r.lobbyMB}MB to the lobby, ${r.playMB}MB to a ${PLACE} game (${r.n} files)${b ? ` | the network adds ${s1(r.menu - b.menu)} to the menu, ${s1(r.lobby - b.lobby)} to the lobby, ${s1(r.play - b.play)} from START to playing` : ''} | on this slow machine in all: ${s1(r.menu)}, ${s1(r.lobby)}, ${s1(r.play)}`); }
  },

  // ---- three games in a row
  async three(C) {
    const R = await demoRoom(), games = [];
    try {
      const ready = () => R.ready(C, 'three');
      const pick = async (id) => { const HP = await hostOf(R); await ev(HP, () => { const m = document.getElementById('pause-mode'); if (!m.getClientRects().length) document.getElementById('menu-btn').click(); }); await sleep(600); await ev(HP, () => document.getElementById('pause-mode').click()); await sleep(600);
        await ev(HP, (id) => { const c = document.querySelector(`#pause-mode-list .flip[data-id="${id}"]`); if (!c.classList.contains('sel')) c.click(); }, id); await sleep(400); await ev(HP, () => document.querySelector('#pause-mode-list .mp-go').click()); await ready(); };
      // everyone in the new game with the host, nobody left in the old one; how long it took from the host's START
      const told = () => R.pages.map(p => p.D.marks.filter(m => m[1] === 'restart').length);      // (each guest's heard the host's new game: its own old one's over)
      const into = async (tag, mode, h0) => { const t0 = nowT(); const ok = await waitFor(async () => { await R.take(); const L = await Promise.all(R.pages.map(look)), h = told(); if (!R.pages.every((p, i) => h[i] > h0[i] || L[i].host)) return false; return L.every(x => (x.mode === mode || mode === 'imposter' && /^imposter/.test(x.mode)) && x.run && x.line === 'on' && x.room.length === R.n && (mode !== 'snd' || (x.round === 1 && Object.keys(x.F || {}).length >= R.n && x.phase !== 'over'))); }, 240);      // (four minutes: this machine builds a game slower than any phone; how long it held the pages is said)
        const t1 = nowT(), held = R.pages.map(p => p.D.long.filter(l => l.t + l.ms > t0 && l.t < t1).reduce((n, l) => n + Math.min(l.t + l.ms, t1) - Math.max(l.t, t0), 0)); say(`three ${tag}: everyone's in ${ok ? s1(t1 - t0) : 'never'} after the host's START; meanwhile this machine held the pages ${held.map(s1).join('/')}`);
        if (!ok) C.ok(false, `three ${tag}: not everyone's in the new game: ${JSON.stringify((await Promise.all(R.pages.map(look))).map((x, i) => [R.pages[i].key, x.mode, x.run, x.line, x.room && x.room.length, x.round, x.phase]))}`); return ok ? nowT() - t0 : null; };
      const after = R.mode === 'everyone' ? 'snd' : 'everyone', moves = [];
      const over = async () => { await sleep(5000); await R.take(); return told(); }, again = async () => { const h0 = await over(); await ev(await hostOf(R), () => document.getElementById('over-again').click()); await ready(); moves.push(await into('PLAY AGAIN', NOW, h0)); }, change = async (to) => { const h0 = await over(); await pick(to); NOW = to; moves.push(await into(`changed to ${to}`, to, h0)); };
      if (GAMES.length) for (const [i, g] of GAMES.entries()) { if (i) await (g === NOW ? again() : change(g)); games.push(await playGame(C, R, `game ${i + 1} (${g})`, 5)); }
      else {
        games.push(await playGame(C, R, 'game 1', 5)); await again(); games.push(await playGame(C, R, 'game 2', 5));
        await change(after); await sleep(20000); { const a = await agree(R, 8); C.ok(!a.bad.length, `three: in ${after} the games disagree: ${a.bad.slice(0, 3).join(' | ')}`); }
        await change(R.mode); games.push(await playGame(C, R, 'game 3', 5)); }
      const S = await sums(C, R, 'three', games.map(g => [g.from, g.fullTo || g.to])), crashes = clean(C, R, 'three'), dropped = lost(R); C.ok(!dropped, `three: lines dropped with nobody cutting them: ${dropped}`);
      const gone = R.lights.filter(l => l.st.closes.length || l.st.sdLog.filter(e => e[0] === 'sdOver').length < (GAMES.length ? GAMES.filter(g => g === 'snd').length : R.mode === 'snd' ? 3 : 0)).map(l => l.key); C.ok(!gone.length, `three: light players dropped or missed a match's end: ${gone.join(', ')}`);
      line('three', [`${games.filter(g => g.done).length} of ${games.length} games played to the end (${games.map(g => s1(g.to - g.from)).join(', ')})`, `into the next game ${moves.map(s1).join(', ')}`, games.some(g => g.bad.length) ? `DISAGREE: ${games.flatMap(g => g.bad)[0].slice(0, 160)}` : 'every game agrees after each', gone.length ? `LEFT BEHIND: ${gone.join(', ')}` : 'nobody left behind', `crashes ${crashes}`, ...S.bits, S.trust]);
    } finally { NOW = MODE; await R.close(); }
  },
};
