// THE MULTIPLAYER LAB: real games (Playwright pages running this repo's game) in one room on the local room server,
// each player on their own pretend network (lib/netem.mjs, SIMULATED), playing through the real menus with the
// autopilot (lib/autopilot.js), measured by lib/netmeter.js. For multiplayer QA runs (none are kept in the suite yet).
//   labLaunch()                         a browser whose background pages aren't slowed down (every game keeps running)
//   labPage(b, host, { key, net, phone, render }) a game page on its own network
//   intoRoom(pages, { place, mode, names, chars }) host (pages[0]) makes a room, the rest join, ready, START, into the game
//   meters(pages, reset)                each page's __nm.snap()
//   traces(pages) / syncReport(traces)  where each game drew everyone vs where they really were
import fs from 'fs';
import { launch, newPage, sleep, ROOT } from './game.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './room.mjs';

const METER = fs.readFileSync(ROOT + '/tests/lib/netmeter.js', 'utf8'), PILOT = fs.readFileSync(ROOT + '/tests/lib/autopilot.js', 'utf8');
export const CHARS = ['lewis', 'chloe', 'ethan', 'harry', 'noah', 'oliver', 'dylan', 'connor', 'alfie', 'ben', 'ian', 'aidanw', 'joe'];
export const NAMES = ['HOSTY', 'BETH', 'KAZ', 'MO', 'JAY', 'PRIYA', 'SAM', 'ZOE', 'RAF', 'LEX', 'TIA', 'DEV'];
export const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
export const log = (...a) => { if (process.env.VERBOSE !== '0') console.log('  ', ...a); };

export function labLaunch(args = []) {
  return launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...args] });
}
// a game page on its own pretend network (host.links: lib/netem.mjs). phone: an upright phone with touch; render:
// false stops drawing once in the game (the game itself, its physics, network and modes, all still run)
export async function labPage(b, host, { key, net = 'lan', phone = true, w, h, warm = false } = {}) {
  const p = await newPage(b, phone ? { width: w || 390, height: h || 844, mobile: true, warm } : { width: w || 1280, height: h || 720, warm });
  await p.addInitScript(METER); await p.addInitScript(PILOT);
  p.key = key; p.relay = host.lab(key); host.links.set(key, net); p.net = net;
  return p;
}
// everyone into one room and one game, through the real menus: pages[0] hosts
export async function intoRoom(pages, { place = 'pub', mode = 'everyone', names = NAMES, chars = CHARS, timeout = 300000 } = {}) {
  const [H, ...G] = pages;
  await Promise.all(pages.map(p => openMenu(p, p.relay)));
  const code = await hostRoom(H, names[0], chars[0]);
  for (let i = 0; i < G.length; i++) { await joinRoom(G[i], code, names[i + 1] || 'P' + (i + 2), chars[(i + 1) % chars.length]); await readyUp(G[i]); }
  await H.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready); }, G.length, { timeout: 60000, polling: 300 });
  await pickGame(H, place, mode);
  await Promise.all(pages.map(p => tapIn(p, timeout)));
  return code;
}
// the game stops drawing (a page that's only there to play: physics, network and the mode keep going, at 30 a second).
// One frame a tick, its time capped at 50ms, as the game's own loop does (main.js frame): a late tick used to be caught
// up in several frames back to back, so a few milliseconds apart it sent poses a whole frame apart, and everyone
// else drew that player racing and stalling (scenario D's "jumps" were that, not the game)
export const headless = (p) => ev(p, () => { if (window.__hl) return; RS.renderer.setAnimationLoop(null); let last = performance.now();
  window.__hl = setInterval(() => { const n = performance.now(), d = Math.min(0.05, (n - last) / 1000); last = n; if (d <= 0) return; try { RS.sim(d, d); } catch (e) { window.__hlErr = (window.__hlErr || 0) + 1; } }, 33); });
export const pilot = (p, seed, o = {}) => ev(p, ([s, o]) => window.__apStart(s, o), [seed, o]);
export const unpilot = (p) => ev(p, () => window.__apStop && window.__apStop());
export const meters = (pages, reset = false) => Promise.all(pages.map(p => ev(p, (r) => window.__nm.snap(r), reset).catch(e => ({ err: String(e).slice(0, 100) }))));
export const frameLog = (pages, on = true) => Promise.all(pages.map(p => ev(p, (on) => { window.__nm.frameLog = on; }, on).catch(() => {})));
export const traceOn = (pages, on = true) => Promise.all(pages.map(p => ev(p, (on) => { window.__nm.tracing = on; if (on) window.__nm.trace = []; }, on).catch(() => {})));
export const traces = (pages) => Promise.all(pages.map(p => ev(p, () => { const t = window.__nm.trace; window.__nm.trace = []; return t; }).catch(() => [])));

// ---- how well everyone's drawn: for each game (observer) and each other player (subject), where the observer drew
// them against where they really were (their own game's record, same clock). The best-fitting delay is how far behind
// they're shown; what's left after that (and after a constant offset: the body's head isn't exactly the camera) is the
// error: jumps (moved further in one frame than they could), freezes (still while they were really walking), wobble.
function at(tr, t) {      // a subject's true [x, z] at time t, from samples [{ t, p }] (sorted), linear between
  let lo = 0, hi = tr.length - 1; if (!tr.length || t < tr[0].t || t > tr[hi].t) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tr[m].t <= t) lo = m; else hi = m; }
  const a = tr[lo], b = tr[hi], k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0; return [a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k];
}
export function pairReport(truth, drawn) {
  if (truth.length < 20 || drawn.length < 20) return null;
  let best = null;
  for (let D = 0; D <= 1500; D += 10) {
    let n = 0, sx = 0, sz = 0; const errs = [];
    for (const d of drawn) { const tp = at(truth, d.t - D); if (!tp) continue; const ex = d.p[0] - tp[0], ez = d.p[1] - tp[1]; sx += ex; sz += ez; n++; errs.push([ex, ez]); }
    if (n < 15) continue; const bx = sx / n, bz = sz / n; let ss = 0; for (const [ex, ez] of errs) ss += (ex - bx) ** 2 + (ez - bz) ** 2; const rms = Math.sqrt(ss / n);
    if (!best || rms < best.rms) best = { D, rms, bx, bz, n };
  }
  if (!best) return null;
  const res = []; for (const d of drawn) { const tp = at(truth, d.t - best.D); if (tp) res.push(Math.hypot(d.p[0] - tp[0] - best.bx, d.p[1] - tp[1] - best.bz)); }
  // jumps: a tenth of a second where the drawn move is 45cm+ off every real move they made in a tenth around then (+-0.3s:
  // a skip or a snap back, not a start or a stop seen a moment late); freezes: 400ms+ drawn still while really moving
  // 0.6m+. (Per frame, as it was, a frame's own uneven timing on a busy machine counted: a sprinter's ordinary 15cm step
  // 5ms after the last read as 30 m/s, and their own record "jumped" too)
  let jumps = 0, maxJump = 0, freezes = 0, frozenMs = 0, still = null;
  for (let i = 0, j = 0; i < drawn.length; i++) { while (j < drawn.length && drawn[j].t - drawn[i].t < 100) j++; if (j >= drawn.length) break;
    const a = drawn[i], b = drawn[j]; if (b.t - a.t > 200) continue; const mx = b.p[0] - a.p[0], mz = b.p[1] - a.p[1]; let off = Infinity;
    for (let k = -300; k <= 300; k += 20) { const ta = at(truth, a.t - best.D + k), tb = at(truth, b.t - best.D + k); if (ta && tb) off = Math.min(off, Math.hypot(mx - (tb[0] - ta[0]), mz - (tb[1] - ta[1]))); }
    if (off > 0.45 && off < Infinity) { jumps++; maxJump = Math.max(maxJump, off); i = j - 1; } }
  for (let i = 1; i < drawn.length; i++) { const a = drawn[i - 1], b = drawn[i], dt = b.t - a.t; if (dt <= 0 || dt > 100) { still = null; continue; }
    const dd = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
    if (dd < 0.004) { if (!still) still = { t: a.t, p: a.p }; } else if (still) { const span = a.t - still.t, t0 = at(truth, still.t - best.D), t1 = at(truth, a.t - best.D); if (span > 400 && t0 && t1 && Math.hypot(t1[0] - t0[0], t1[1] - t0[1]) > 0.6) { freezes++; frozenMs = Math.max(frozenMs, span); } still = null; } }
  let moved = 0; for (let i = 1; i < truth.length; i++) moved += Math.hypot(truth[i].p[0] - truth[i - 1].p[0], truth[i].p[1] - truth[i - 1].p[1]);
  return { delay: best.D, rms: +best.rms.toFixed(3), p95: +pct(res, 0.95).toFixed(3), max: +Math.max(0, ...res).toFixed(3), bias: +Math.hypot(best.bx, best.bz).toFixed(2), jumps, maxJump: +maxJump.toFixed(2), freezes, frozenMs: Math.round(frozenMs), moved: +moved.toFixed(1), n: best.n };
}
// traces: one per page (same order as pages); hostIdx: whose game runs the squad
export function syncReport(trs, hostIdx = 0) {
  const ids = trs.map(tr => (tr.find(s => s.id) || {}).id), truth = trs.map(tr => tr.map(s => ({ t: s.t, p: s.me })));
  const players = [], squad = [];
  trs.forEach((tr, o) => ids.forEach((sid, s) => { if (s === o || !sid) return; const drawn = tr.filter(x => x.o && x.o[sid]).map(x => ({ t: x.t, p: x.o[sid] }));
    const r = pairReport(truth[s], drawn); if (r) players.push({ obs: o, subj: s, ...r }); }));
  const hostTr = trs[hostIdx] || [], sqIds = new Set(); for (const s of hostTr) for (const k in s.sq || {}) sqIds.add(k);
  trs.forEach((tr, o) => { if (o === hostIdx) return; for (const id of sqIds) { const tru = hostTr.filter(x => x.sq && x.sq[id]).map(x => ({ t: x.t, p: x.sq[id] })), drawn = tr.filter(x => x.sq && x.sq[id]).map(x => ({ t: x.t, p: x.sq[id] }));
    const r = pairReport(tru, drawn); if (r && r.moved > 1) squad.push({ obs: o, id, ...r }); } });
  const sum = (L) => !L.length ? null : { pairs: L.length, delayP50: pct(L.map(r => r.delay), 0.5), delayMax: Math.max(...L.map(r => r.delay)), rmsP50: +pct(L.map(r => r.rms), 0.5).toFixed(3), rmsMax: Math.max(...L.map(r => r.rms)), p95Max: Math.max(...L.map(r => r.p95)), jumps: L.reduce((a, r) => a + r.jumps, 0), freezes: L.reduce((a, r) => a + r.freezes, 0), frozenMax: Math.max(...L.map(r => r.frozenMs)) };
  return { players: sum(players), squad: sum(squad), pairs: players, sq: squad };
}
export { sleep, ev };
