// THE DEMO TEST'S ROOM AND SUMS (tests/demo4g.test.mjs): a room of real games and light players, every one of them on
// pretend 4G (lib/netem.mjs: SIMULATED, never a real phone network), and what can be trusted from a slow test machine:
//   - a page held up (a freeze) is timed by the browser (every task over 50ms), then split with the kernel's own count for
//     that page's main thread (/proc schedstat, Linux): how long it was really working, against how long it sat in the
//     queue for a processor (the test machine's fault, not the game's) or waited on something. Freezes are counted by the
//     thread's own work, so a busy machine doesn't add any; how fast the machine is (a fixed sum, ms) is printed beside them
//   - where someone's drawn is checked against the light players, who live in Node (no game to hold them up) and note where
//     they really were as they sent it; the pretend network's own delays are taken from it, so a late test machine shows
//     (Node's own lateness is printed: over 30ms and the network figures aren't to be trusted)
import fs from 'fs';
import { monitorEventLoopDelay } from 'perf_hooks';
import { ROOT, sleep } from './game.mjs';
import { startRoomHost } from './roomhost.mjs';
import { labLaunch, labPage, pct } from './mplab.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './room.mjs';
import { workerWith, SLOW_MACHINE, lightPlayer, CHARS } from './stress.mjs';

const PAGE = fs.readFileSync(ROOT + '/tests/lib/demopage.js', 'utf8');
export const say = (...a) => console.log('  ', ...a);
export const REAL = +(process.env.DEMO_REAL || 3), N = +(process.env.DEMO_N || 7), NET = process.env.DEMO_NET || 'g4', PLACE = process.env.DEMO_PLACE || 'pub', GAMES = (process.env.DEMO_GAMES || '').split(',').filter(Boolean), MODE = GAMES[0] || process.env.DEMO_MODE || 'snd';

// ---- how long each page's main thread has really worked (ns), read every 20ms
const rend = () => { const out = []; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { if (/--type=renderer/.test(fs.readFileSync(`/proc/${d}/cmdline`, 'latin1'))) out.push(+d); } catch (e) {} } return out; };
const ran = (pid) => { try { const [run, wait] = fs.readFileSync(`/proc/${pid}/task/${pid}/schedstat`, 'latin1').split(' '); return [Number(run) / 1e6, Number(wait) / 1e6]; } catch (e) { return null; } };
export async function findPid(p) {      // (the renderer that works hardest while this page does a fixed sum: its process; and how fast the machine is)
  const ps = rend(), a = new Map(ps.map(x => [x, ran(x)])); const [wall] = await ev(p, () => window.__dm.spin()); let best = 0, bd = 0;
  for (const x of ps) { const b = ran(x), c = a.get(x); if (b && c && b[0] - c[0] > bd) { bd = b[0] - c[0]; best = x; } }
  p.pid = bd > 20 ? best : 0; p.speed = Math.round(bd || wall); return p; }
export function watchCpu(pages) {
  for (const p of pages) p.cpu = p.cpu || []; const h = setInterval(() => { const t = performance.timeOrigin + performance.now(); for (const p of pages) if (p.pid) { const r = ran(p.pid); if (r) { p.cpu.push([t, r[0], r[1]]); if (p.cpu.length > 200000) p.cpu.splice(0, 100000); } } }, 20);
  return () => clearInterval(h); }
// what the thread did between two moments: [ms worked, ms queued for a processor]
export function cpuIn(p, t0, t1) {
  const c = p.cpu; if (!c || c.length < 2 || t0 < c[0][0] || t1 > c[c.length - 1][0]) return null;
  const at = (t) => { let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m][0] <= t) lo = m; else hi = m; } const [a, b] = [c[lo], c[hi]], k = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0; return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const a = at(t0), b = at(t1); return [b[0] - a[0], b[1] - a[1]]; }

// ---- which function it was: each real game's own work sampled every 10ms (Chromium's profiler; DEMO_PROF=0 leaves it out), a minute at
// a time. hot(p, t, ms): the way down to what took most of that stretch, and the functions that did the most themselves
const MONO = () => performance.timeOrigin + performance.now() - Number(process.hrtime.bigint()) / 1e6;      // (the profiler's clock to ours: the same machine's)
export async function profile(p) {
  p.prof = []; p.cuts = []; if (process.env.DEMO_PROF === '0') return () => {}; let c, on = true; const go = async () => { c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 10000 }); await c.send('Profiler.start'); };
  const cut = async (again) => { const c0 = performance.timeOrigin + performance.now(), { profile: f } = await c.send('Profiler.stop'); if (again) await c.send('Profiler.start'); p.cuts.push([c0, performance.timeOrigin + performance.now()]); const off = MONO(); let t = f.startTime; const at = f.timeDeltas.map(d => (t += d) / 1000 + off), by = new Map(f.nodes.map(n => [n.id, n])); for (const n of f.nodes) for (const k of n.children || []) by.get(k).up = n.id; p.prof.push({ at, ids: f.samples, by }); };
  try { await go(); } catch (e) { return () => {}; } const loop = (async () => { while (on) { for (let i = 0; i < 60 && on; i++) await sleep(1000); try { await cut(on); } catch (e) { on = false; } } })();
  return async () => { on = false; await loop; }; }
const fnName = (n) => { const c = n.callFrame, u = (c.url || '').replace(/^.*\//, '').replace(/\?.*/, ''); return `${c.functionName || 'function'}${u ? ` ${u}:${c.lineNumber + 1}:${c.columnNumber + 1}` : ''}`; };
export function hot(p, t, ms) {
  const inc = new Map(), self = new Map(); let n = 0; for (const f of p.prof || []) { if (!f.at.length || f.at[f.at.length - 1] < t || f.at[0] > t + ms) continue; for (let i = 0; i < f.at.length; i++) { if (f.at[i] < t || f.at[i] > t + ms) continue; let q = f.by.get(f.ids[i]); if (!q || /^\((idle|program|root)\)$/.test(q.callFrame.functionName)) continue; n++; self.set(fnName(q), (self.get(fnName(q)) || 0) + 1);
    const way = []; for (; q && q.callFrame.functionName !== '(root)'; q = f.by.get(q.up)) way.unshift(fnName(q)); let key = ''; for (const w of way) { key += '\n' + w; inc.set(key, (inc.get(key) || 0) + 1); } } }
  if (n < 5) return n || ms < 500 ? '' : 'the profiler saw no work at all in it'; let key = '', path = []; for (;;) { let b = null, bn = 0; for (const [k, v] of inc) if (k.startsWith(key + '\n') && k.indexOf('\n', key.length + 1) < 0 && v > bn) { b = k; bn = v; } if (!b || bn < n * 0.4) break; path.push(`${b.slice(key.length + 1)} ${Math.round(bn / n * 100)}%`); key = b; }
  return `${path.slice(-7).join(' > ')} || most itself: ${[...self].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v / n * 100)}%`).join(', ')}${ms > 1000 ? `; ${n} samples of about ${Math.round(ms / 10)}` : ''}`; }

// what the room heard and said since t0: the longest anyone was silent (a page held up building a level: the live room puts a
// player out after a minute, and their hosting with them), and every time someone was put out or hosting moved
export function roomSaid(host, tag, t0) { const L = host.stats.log.filter(e => e[0] >= t0), q = {}, told = new Map(); for (const [t, who, x] of L) { if (typeof x === 'number') q[who] = Math.max(q[who] || 0, x); else if (x.startsWith('told') && !told.has(x)) told.set(x, `+${((t - t0) / 1000).toFixed(0)}s ${who} ${x}`); }
  const long = Object.entries(q).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}s${v > 60000 ? ' (OVER THE LIVE ROOM\'S MINUTE)' : ''}`);
  say(`${tag}: the room heard nothing from ${long.join(', ') || 'nobody for over 10s'}; ${told.size ? [...told.values()].slice(0, 8).join(' | ') : 'nobody was put out, hosting never moved'}`); }

// ---- the room: real games (H the host, G1, G2...) through the real menus and lobby, light players for the rest
export async function demoRoom({ place = PLACE, mode = MODE, n = N, real = REAL, net = NET, draw = +(process.env.DEMO_DRAW ?? 1500) } = {}) {
  // (the room's own limit on silence, a minute, is ten here: this machine builds a level slower than any phone. DEMO_ROOM=live: as deployed)
  const host = await startRoomHost(process.env.DEMO_ROOM === 'live' ? {} : { worker: workerWith(SLOW_MACHINE) }), b = await labLaunch(), pages = [], lights = [];
  const stops = []; let tick = performance.now(); const beat = setInterval(() => { const n = performance.now(); if (n - tick > 400) stops.push([performance.timeOrigin + tick, performance.timeOrigin + n]); tick = n; }, 50);
  const loop = monitorEventLoopDelay({ resolution: 10 }); loop.enable(); let stopCpu = () => {}, R0 = null; const T0 = Date.now();
  try {
    for (let i = 0; i < real; i++) { const p = await labPage(b, host, { key: i ? 'G' + i : 'H', net, warm: true }); await p.addInitScript(PAGE); p.crashed = 0; p.stops = stops; p.on('crash', () => { p.crashed++; }); p.D = { fk: {}, S: [], marks: [], hits: [], pings: [], long: [], prog: [], sent: {}, unheard: 0, drops: 0 }; pages.push(p); }
    const [H, ...G] = pages;
    await Promise.all(pages.map(p => openMenu(p, p.relay)));
    for (const p of pages) await findPid(p);
    stopCpu = watchCpu(pages);
    const code = await hostRoom(H, 'HOSTY', CHARS[0]);
    for (const [i, g] of G.entries()) { await joinRoom(g, code, 'GUEST ' + (i + 1), CHARS[i + 1]); await readyUp(g); }
    const bv = await ev(H, () => window.GAME_BUILD || ''), kit = await ev(H, async (pl) => { const k = await import('./js/sndkit.js'); const M = k.MAPS[pl] || k.MAPS.pub; return { A: M.A, B: M.B }; }, place).catch(() => null);
    // (Imposter and Prop Hunt: the rest are the game's own fake players, who can play them, run in the last real game's page, each on
    // its own line; that page has their work to do as well, so its own freezes aren't counted)
    const fakes = [mode, ...GAMES].some(m => /^(imposter|prophunt)/.test(m)) ? n - real : 0; if (fakes) { const F = pages[real - 1]; F.busy = true; for (let i = 0; i < fakes; i++) host.links.set('FK' + i, net); await ev(F, ([c, k, u]) => window.__dm.fakes(c, k, u), [code, fakes, host.url + '/lab/']); }
    for (let i = 0; i < n - real - fakes; i++) { const key = 'L' + (i + 1); host.links.set(key, net); const l = lightPlayer(host.lab(key), code, { name: 'LITE ' + (i + 1), char: CHARS[(i + real) % CHARS.length], build: bv, seed: 1000 + i, still: 0.15, sd: { sites: kit, roam: true, get peace() { return !!(R0 && R0.peace); } }, path: true, games: /^(HOSTY|GUEST \d+)$/ }); l.key = key; lights.push(l); await sleep(40); }
    await H.waitForFunction((k) => { const m = window.ronnieMP; return m && m.net && m.net.players.size >= k && [...m.net.players.values()].every(q => q.ready); }, n - 1, { timeout: 120000, polling: 400 });
    await pickGame(H, place, mode); await Promise.all(pages.map(p => tapIn(p, 420000)));
    say(`${n} players in ${mode} at ${place}, everyone on ${net} (pretend): ${real} real games, ${lights.length} light, ${fakes} of the game's fakes; in after ${Math.round((Date.now() - T0) / 1000)}s; this machine does the fixed sum in ${pages.map(p => p.speed).join('/')}ms`);
    roomSaid(host, 'getting in', T0);
    const R = { host, b, pages, H, G, lights, fakes, code, mode, place, n, net, loop, draw, stops }; R0 = R;
    R.start = async () => { for (const [i, p] of pages.entries()) await ev(p, (o) => window.__dm.start(o), { pilot: 11 + i, draw: i === 1 ? draw : 0, pr: i === 1 ? 0.3 : 0.5 }); };
    R.take = async () => { for (const p of pages) { const x = await ev(p, () => window.__dm.take()).catch(() => null); if (!x) continue; const D = p.D; for (const k of ['S', 'marks', 'hits', 'pings', 'long', 'prog']) for (const e of x[k]) D[k].push(e); for (const k in x.sent) D.sent[k] = x.sent[k]; for (const id in x.fk || {}) (D.fk[id] || (D.fk[id] = [])).push(...x.fk[id]); D.unheard = x.unheard; D.gone = x.gone; D.drops = Math.max(D.drops, x.drops); D.id = x.id || D.id; D.errs = x.errs; } };
    // (the page's notes brought over every few seconds, so a reload loses little and none of it piles up)
    let busy = false; const h = setInterval(async () => { if (busy) return; busy = true; try { await R.take(); } catch (e) {} busy = false; }, 5000);
    const profs = await Promise.all(pages.map(p => profile(p))); R.profiled = async () => { await Promise.all(profs.map(f => f())); };
    R.close = async () => { clearInterval(h); await Promise.race([R.profiled(), sleep(5000)]).catch(() => {}); stopCpu(); clearInterval(beat); loop.disable(); for (const l of lights) l.stop(); await b.close().catch(() => {}); await host.close(); };
    // the READY card: each guest taps READY, the light players and fakes answer by themselves, the host START
    R.ready = async (C, tag) => { for (const g of pages) if (!await ev(g, () => ronnieMP.net.host)) { await g.waitForFunction(() => document.querySelector('#rc-card.on .rc-ready'), null, { timeout: 90000 }).catch(() => {}); await ev(g, () => { const r = document.querySelector('#rc-card .rc-ready'); if (r && !r.classList.contains('on')) r.click(); }); }
      for (const p of pages) if (await ev(p, () => ronnieMP.net.host)) { const go = await p.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 150000 }).then(() => true, () => false); C.ok(go, `${tag}: the READY card never let the host start: ${await ev(p, () => (document.querySelector('#rc-card .rc-sum') || {}).textContent)}`); await ev(p, () => { const g = document.querySelector('#rc-card .rc-go'); if (g) g.click(); }); } };
    await R.start(); for (const p of pages) p.drops0 = await ev(p, () => (window.RS && RS.net && RS.net.drops) || 0).catch(() => 0);      // (lines lost while loading: told apart from those lost in play)
    if (pages.some(p => p.drops0)) say(`lines lost while loading: ${pages.map(p => `${p.key} ${p.drops0}`).join(', ')}; host now: ${(await Promise.all(pages.map(p => ev(p, () => !!ronnieMP.net.host).catch(() => false)))).map((h, i) => h && pages[i].key).filter(Boolean).join(', ') || 'none of the real games'}`);
    return R;
  } catch (e) { stopCpu(); clearInterval(beat); for (const l of lights) l.stop(); const st = []; for (const p of pages) st.push(`${p.key}: ${await ev(p, () => JSON.stringify({ scr: (document.querySelector('.screen.on') || {}).dataset, body: document.body.className.slice(0, 80), rs: !!window.RS, run: !!(window.RS && RS.director && RS.director.running), net: window.ronnieMP && ronnieMP.net && [ronnieMP.net.status, ronnieMP.net.players.size] })).catch(x => 'no page')} ${p.errors.slice(0, 2).join(' | ')}`); await b.close().catch(() => {}); await host.close(); e.message += ' [' + st.join('; ') + ']'; throw e; }
}

// ---- what a game says it's in: the mode, who's in the room, and the mode's own score, roles and result
export const look = (p) => ev(p, () => { const R = window.RS, d = R && R.director, n = window.ronnieMP && ronnieMP.net; if (!d || !n) return { none: 1 };
  const o = { mode: d.fullMode || d.mode, run: !!d.running, line: n.status, host: !!n.host, hostId: n.hostId, me: n.id, room: [n.id, ...n.players.keys()].map(String).sort() }, s = d.snd, im = d.imposter, ph = d.prophunt;
  o.score = d.stats ? Math.round(d.stats.bulk || 0) : null; if (s) { o.phase = s.phase; o.round = s.round; o.sc = { ...s.sc }; o.att = s.att; o.F = {}; for (const [id, f] of s.F) o.F[id] = [f.team, f.alive ? 1 : 0, f.k || 0, f.d || 0]; o.win = s.overMsg ? s.overMsg.win ?? null : null; }
  if (im) { o.phase = im.phase; o.F = {}; for (const [id, q] of im.players) o.F[id] = [q.alive ? 1 : 0, q.realImp === undefined ? -1 : q.realImp ? 1 : 0]; o.meet = im.meeting ? im.meeting.body || 1 : null; o.role = im.mine() ? !!(im.mine().realImp ?? im.mine().imp) : null; }
  if (ph) { o.phase = ph.phase; o.round = ph.round; o.F = {}; for (const [id, q] of ph.players) o.F[id] = [q.role || '', q.found ? 1 : 0, (ph.tot && ph.tot[id]) || 0]; }
  return o; }).catch(e => ({ none: String(e.message).slice(0, 80) }));
// where a game's not the same as the host's
export function differ(h, g, { score = true } = {}) {
  const out = []; if (!g || g.none || !h || h.none) return [`no game (${(g && g.none) || (h && h.none)})`]; const eq = (k) => { if (JSON.stringify(h[k]) !== JSON.stringify(g[k])) out.push(`${k} ${JSON.stringify(g[k])}, host ${JSON.stringify(h[k])}`); };
  if (g.line !== 'on') out.push('line ' + g.line); eq('mode'); eq('hostId'); eq('room'); eq('phase'); eq('round'); eq('sc'); eq('win');
  for (const id of new Set([...Object.keys(h.F || {}), ...Object.keys(g.F || {})])) { const a = h.F && h.F[id], b = g.F && g.F[id]; if (!a || !b) { out.push(`${id} ${a ? 'missing' : 'extra'}`); continue; }
    if (h.mode === 'imposter' || /^imposter/.test(h.mode)) { if (a[0] !== b[0]) out.push(`${id} alive ${b[0]}, host ${a[0]}`); } else if (score && JSON.stringify(a) !== JSON.stringify(b)) out.push(`${id} ${JSON.stringify(b)}, host ${JSON.stringify(a)}`); }
  return out; }
// every real game against whoever hosts now, asked until they agree (a line in a stall is a moment behind), and how long that took
export async function agree(R, secs = 10, pages = R.pages) {
  const t0 = Date.now(); let bad = [], L = [];
  for (;;) { L = await Promise.all(pages.map(look)); const h = L.find(x => x.host && x.line === 'on') || L[0]; bad = []; L.forEach((g, i) => { if (g !== h) for (const d of differ(h, g)) bad.push(`${pages[i].key}: ${d}`); }); if (!bad.length || Date.now() - t0 > secs * 1000) return { bad, L, h, ms: Date.now() - t0 }; await sleep(200); } }

// ---- freezes: each page's tasks over 100ms between two moments, by the thread's own work; the phase and the second into it
export function freezes(p, spans) {
  // (stops: every time this test's own process, which does next to nothing, stopped too: the whole machine, not a game, though a thread that
  // was on a processor is charged for it as work. cuts: the profiler handing over its minute, done on the page's own thread. Neither is counted)
  const over = (L, l) => (L || []).reduce((a, [f, t]) => a + Math.max(0, Math.min(t, l.t + l.ms) - Math.max(f, l.t)), 0);
  const out = { n: 0, worst: 0, over50: 0, wall: 0, wallWorst: 0, list: [], stopped: [], cut: 0, waits: [] }, D = p.D, ph = D.marks.filter(m => m[1] === 'phase');
  for (const l of D.long) { if (!spans.some(([a, b]) => l.t >= a && l.t <= b)) continue; const st = over(p.stops, l), cu = over(p.cuts, l); if (st > l.ms * 0.5 && st > 300) { out.stopped.push([l.t, l.ms, Math.round(st)]); continue; } if (cu > l.ms * 0.5) { out.cut++; continue; } const wall = l.ms - l.draw; if (wall >= 100) { out.wall++; out.wallWorst = Math.max(out.wallWorst, wall); }
    const c = cpuIn(p, l.t, l.t + l.ms), own = c ? Math.max(0, Math.min(wall, Math.round(c[0] - l.draw * Math.min(1, c[0] / l.ms)))) : wall; if (own >= 50) out.over50++; if (wall - own > 2000) out.waits.push({ t: l.t, ms: l.ms, own, wall }); if (own < 100) continue;
    out.n++; out.worst = Math.max(out.worst, own); let at = null; for (const m of ph) if (m[0] <= l.t) at = m; out.list.push({ t: l.t, ms: l.ms, own, wall, at: at ? `${at[2]} +${((l.t - at[0]) / 1000).toFixed(1)}s` : '-', by: l.by.join(' / ') }); }
  out.list.sort((a, b) => b.own - a.own); return out; }

// ---- where everyone's drawn against where they really were. spans: [from, to] when they're all moving about freely
const posAt = (tr, t) => { let lo = 0, hi = tr.length - 1; if (hi < 1 || t < tr[0][0] || t > tr[hi][0]) return null; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tr[m][0] <= t) lo = m; else hi = m; } const a = tr[lo], b = tr[hi], k = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0; return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
export function one(tr, dr) {      // tr: where they were [t, x, z]; dr: where they were drawn
  if (tr.length < 15 || dr.length < 20) return null; let mv = 0; for (let i = 1; i < tr.length; i++) mv += Math.hypot(tr[i][1] - tr[i - 1][1], tr[i][2] - tr[i - 1][2]); if (mv < 2) return null;
  let best = null; const step = Math.max(1, Math.floor(dr.length / 150));
  for (let D = 0; D <= 1500; D += 10) { let n = 0, sx = 0, sz = 0; const e = []; for (let i = 0; i < dr.length; i += step) { const q = posAt(tr, dr[i][0] - D); if (!q) continue; const x = dr[i][1] - q[0], z = dr[i][2] - q[1]; sx += x; sz += z; n++; e.push([x, z]); } if (n < 12) continue; const bx = sx / n, bz = sz / n; let ss = 0; for (const [x, z] of e) ss += (x - bx) ** 2 + (z - bz) ** 2; const rms = Math.sqrt(ss / n); if (!best || rms < best.rms) best = { D, rms, bx, bz }; }
  if (!best) return null; const jumps = []; let big = 0, bigAt = 0; const off = [];
  for (const d of dr) { const q = posAt(tr, d[0] - best.D); if (q) off.push(Math.hypot(d[1] - q[0] - best.bx, d[2] - q[1] - best.bz)); }
  // (a jump: a tenth of a second in which they're drawn going 0.35m further than they really went in any tenth from 2s before to half a
  // second after. Drawn standing still, or catching up half as quick again, isn't one: checked with made-up paths, 2.5 to 6m/s)
  for (let i = 0, j = 0; i < dr.length; i++) { while (j < dr.length && dr[j][0] - dr[i][0] < 100) j++; if (j >= dr.length) break; const a = dr[i], b = dr[j]; if (b[0] - a[0] > 200) continue; const went = Math.hypot(b[1] - a[1], b[2] - a[2]); let o = Infinity;
    if (went < 0.35) o = 0; else for (let k = -2000; k <= 500; k += 50) { const ta = posAt(tr, a[0] - best.D + k), tb = posAt(tr, b[0] - best.D + k); if (ta && tb) o = Math.min(o, went - Math.hypot(tb[0] - ta[0], tb[1] - ta[1])); }
    if (o === Infinity) continue; if (o > big) { big = o; bigAt = a[0]; } if (o > 0.35) { jumps.push([a[0], o]); i = j - 1; } }
  return { D: best.D, rms: best.rms, p95: pct(off, 0.95), jumps, big, bigAt }; }
export function drawn(R, spans, { real = true } = {}) {
  const res = []; const truth = []; for (const l of R.lights) truth.push({ key: l.key, id: () => String(l.st.id), tr: l.st.path });
  for (const p of R.pages) for (const id in p.D.fk) truth.push({ key: 'bot ' + id.slice(0, 4), id: () => id, tr: p.D.fk[id], host: p });
  if (real) for (const p of R.pages) truth.push({ key: p.key, p, id: () => String(p.D.id), tr: p.D.S.map(s => [s.t, s.me[0], s.me[1]]) });
  for (const o of R.pages) for (const w of truth) { if (w.p === o || w.host === o) continue; const id = w.id();
    for (const [a, b] of spans) { const dr = []; for (const s of o.D.S) if (s.t >= a && s.t <= b && s.o[id] && !s.dead.includes(id)) dr.push([s.t, s.o[id][0], s.o[id][1]]); const r = one(w.tr.filter(x => x[0] >= a - 2000 && x[0] <= b), dr); if (r) res.push({ obs: o.key, who: w.key, light: !w.p, ...r }); } }
  // (a page held up shows everyone where they've got to in one go as it comes back, and plays what it missed quicker for a moment: a
  // jump within 2.5s of the watcher's own page (or the watched one's) being held up over 200ms is put down to that, not to the network)
  // (and any stretch over 200ms with no frame at all: on a machine with no graphics chip the browser itself can leave a page waiting, no task to show for it)
  const gaps = (S) => { const out = []; for (let i = 1; i < S.length; i++) if (S[i].t - S[i - 1].t > 200) out.push([S[i - 1].t, S[i].t]); return out; };
  const held = new Map(R.pages.map(p => [p.key, [...p.D.long.filter(l => l.ms > 200).map(l => [l.t, l.t + l.ms]), ...gaps(p.D.S)]])), near = (k, t) => (held.get(k) || []).some(([a, b]) => t > a - 200 && t < b + 2500);
  for (const r of res) { r.after = r.jumps.filter(j => near(r.obs, j[0]) || (!r.light && near(r.who, j[0]))).length; r.clear = Math.max(0, ...r.jumps.filter(j => !(near(r.obs, j[0]) || (!r.light && near(r.who, j[0])))).map(j => j[1])); }
  // (how much of the time could be judged: each game's frames clear of any hold-up)
  let ok = 0, tot = 0; for (const p of R.pages) for (const x of p.D.S) if (spans.some(([a, b]) => x.t >= a && x.t <= b)) { tot++; if (!near(p.key, x.t)) ok++; }
  if (process.env.DEMO_DUMP) fs.writeFileSync(process.env.DEMO_DUMP, JSON.stringify({ spans, pages: R.pages.map(p => ({ key: p.key, id: p.D.id, S: p.D.S, marks: p.D.marks, long: p.D.long })), truth: truth.map(w => ({ key: w.key, id: w.id(), tr: w.tr })), res }));
  const L = res.filter(r => r.light), sum = (L) => L.length ? { n: L.length, late: Math.round(pct(L.map(r => r.D), 0.5)), late95: Math.round(pct(L.map(r => r.D), 0.95)), off: +pct(L.map(r => r.p95), 0.5).toFixed(2), jumps: L.reduce((a, r) => a + r.jumps.length, 0), after: L.reduce((a, r) => a + r.after, 0), clear: +Math.max(...L.map(r => r.clear)).toFixed(2), biggest: +Math.max(...L.map(r => r.big)).toFixed(2) } : null;
  return { light: sum(L), real: sum(res.filter(r => !r.light)), all: res, clean: tot ? Math.round(ok / tot * 100) : 0 }; }
// the moments it's really being played (S&D: from a second and a half after GO to the round's end; Imposter's play, Prop Hunt's seeking), by
// the host's game, in 20s pieces; the other modes: all of it
export function playSpans(R, from, to, live = ['live', 'play', 'seek', undefined]) {
  const out = [], ph = R.H.D.marks.filter(m => m[1] === 'phase'), add = (a, b) => { a = Math.max(a, from); b = Math.min(b, to); while (b - a > 4000) { out.push([a, Math.min(b, a + 20000)]); a += 20000; } };
  if (!ph.some(m => m[2] !== '-')) { add(from, to); return out; }
  ph.forEach((m, i) => { if (live.includes(String(m[2]).split(' ')[1])) add(m[0] + 1500, i + 1 < ph.length ? ph[i + 1][0] : to); }); return out; }

// ---- the pretend network's own part (how late it made each message), and how late this machine's Node was
export function netLate(R) { const st = R.host.links.stats(), up = st.map(s => s.up.p50), dn = st.map(s => s.down.p50); return { up: pct(up, 0.5), down: pct(dn, 0.5), p95: Math.max(...st.map(s => Math.max(s.up.p95, s.down.p95))), node: Math.round(R.loop.percentile(99) / 1e6 - 10) }; }
export const lost = (R) => R.pages.reduce((a, p) => a + Math.max(0, p.D.drops - (p.drops0 || 0)), 0);      // (lines lost in play)
export { sleep, ev, pct };
