// S&D OVER A PHONE NETWORK, MEASURED (owner's demo, 2026-12-23): a room on the local room server, everyone (the host
// too) on the same SIMULATED network (lib/netem.mjs), everyone firing. Node players only (lib/stress.mjs lightPlayer),
// one of them standing in for the host's game (each claimed hit answered at once with sdDmg, bots' places ten times a
// second, the clock), so it's the network that's measured and not this machine; or a real game hosting (realHost).
//   sdNet({ n, net, secs, bots, stall }) -> { host, players: rates and how full the line is, age, hit, stall }
import { sleep } from './game.mjs';
import { startRoomHost } from './roomhost.mjs';
import { lightPlayer, stressRoom, ev } from './stress.mjs';
import { PROFILES } from './netem.mjs';

export const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
export const sum3 = (a) => ({ n: a.length, p50: Math.round(pct(a, 0.5)), p95: Math.round(pct(a, 0.95)), max: Math.round(a.reduce((m, x) => Math.max(m, x), 0)) });

// ---- the clock on everything: how old each pose is as it arrives, and each claimed hit's way to the host and back
export function timers() {
  const T = { on: false, t0s: new Map(), ages: [], shooter: [], victim: [], claims: 0, sent: new Map(), byAge: new Map(), lost: 0 };
  let tag = 0;
  T.onsend = (m, st) => { if (m.t !== 'sdHit') return; const k = st.id + '|' + m.v + '|' + m.d; T.sent.set(k, { at: Date.now(), s: 0, v: 0 }); if (T.on) T.claims++; };
  T.tag = () => 1 + (tag++ % 16);
  T.hook = (m, st) => { const now = Date.now();
    if (m.t === 'p' && T.t0s.has(m.f)) { const age = now - (m.ts - 1e6 + T.t0s.get(m.f)); if (T.on) T.ages.push(age); const k = st.id + '<' + m.f, a = T.byAge.get(k) || (T.byAge.set(k, []), T.byAge.get(k)); if (T.on) a.push([now, age]); }
    if (m.t === 'sdDmg' && m.by) { const e = T.sent.get(m.by + '|' + m.v + '|' + m.d); if (!e || now - e.at > 8000) return;
      if (String(m.by) === String(st.id) && !e.s) { e.s = 1; if (T.on) T.shooter.push(now - e.at); } if (String(m.v) === String(st.id) && !e.v) { e.v = 1; if (T.on) T.victim.push(now - e.at); } } };
  return T;
}
const kbps = (b, secs) => b * 8 / 1000 / secs;
const lineOf = (link) => ({ up: { n: link.up.n, b: link.up.bytes, w: link.up.wire }, down: { n: link.down.n, b: link.down.bytes, w: link.down.wire } });
const rates = (a, b, secs, P) => { const o = {}; for (const d of ['up', 'down']) { const w = kbps(b[d].w - a[d].w, secs); o[d] = { mps: Math.round((b[d].n - a[d].n) / secs), kbit: Math.round(kbps(b[d].b - a[d].b, secs)), wire: Math.round(w), full: P[d] ? Math.round(100 * w / P[d]) : 0 }; } return o; };
const typesOf = (a, b, secs) => Object.entries(b).map(([k, [n, by]]) => [k, (n - (a[k] || [0, 0])[0]) / secs, kbps(by - (a[k] || [0, 0])[1], secs)]).filter(x => x[1] > 0.05).sort((x, y) => y[2] - x[2]).map(([k, n, kb]) => `${k} ${n.toFixed(1)}/s ${kb.toFixed(1)}k`).join(', ');
const copy = (o) => JSON.parse(JSON.stringify(o));

export async function sdNet({ n = 8, net = 'g4', secs = 40, bots = 2, stall = 0, stallWho = 1, skip = false } = {}) {
  const host = await startRoomHost(), code = 'SDNT', T = timers(), L = []; let clk = null, bt = null;
  let cut = null;
  try {
    for (let i = 0; i < n; i++) { host.links.set('L' + i, 'lan');
      const isHost = i === 0;
      L.push(lightPlayer(host.lab('L' + i), code, { name: 'P' + (i + 1), seed: 40 + i, anchor: { x: (i % 2 ? 6 : -6) + (i % 5) * 0.8, z: (i % 7) - 3, y: 1.62 }, sd: { sites: { A: [-3, 0], B: [3, 0] } }, busy: true, onsend: T.onsend, tag: T.tag, hold: skip && i === stallWho ? () => cut && Date.now() < cut + stall : null,
        hook: (m, st) => { T.hook(m, st);
          // (the host's game: a claimed hit is checked and answered in the same moment, js/snd.js hostHit)
          if (isHost && m.t === 'sdHit') L[0].send({ t: 'sdDmg', v: m.v, by: m.f, hp: 80, d: m.d, hs: 0, z: 0, g: 3, p: [1.23, 1.45, -2.34] }); } })); await sleep(60); }
    for (let k = 0; k < 100 && !L.every(l => l.st.id); k++) await sleep(100);
    for (const l of L) T.t0s.set(l.st.id, l.st.t0);
    const ids = L.map(l => l.st.id), H = L[0];
    if (H.st.hostId !== H.st.id) throw new Error('the first in is not the host');
    const list = ids.map((id, i) => [id, 'P' + (i + 1), 'ethan', i % 2 ? 'B' : 'R']), sp = Object.fromEntries(ids.map((id, i) => [id, [(i % 2 ? 6 : -6) + (i % 5) * 0.8, (i % 7) - 3, 0]]));
    const round = { t: 'sdRound', list, sp, r: 1, att: 'R' }; H.send(round); H.hear({ ...round, f: H.st.id }); H.send({ t: 'sdGo', rt: 600 }); H.hear({ t: 'sdGo', f: H.st.id });
    clk = setInterval(() => H.send({ t: 'sdClock', ph: 'live', left: 88.25, bl: -1 }), 2000);
    if (bots) bt = setInterval(() => H.send({ t: 'sdBots', b: Array.from({ length: bots }, (_, i) => ['bot' + i, 1.23, -4.56, 0.78, 0.12, 1]), ts: Math.round(performance.now()) }), 100);
    for (let i = 0; i < n; i++) host.links.set('L' + i, net);
    await sleep(3000);
    const P = PROFILES[net] || net, a = L.map((l, i) => ({ up: copy(l.st.upType), down: copy(l.st.byType), line: lineOf(host.links.get('L' + i)) })); for (let i = 0; i < n; i++) { const k = host.links.get('L' + i); for (const d of [k.up, k.down]) { d.lates = []; d.maxQ = 0; } }
    T.on = true; const t0 = Date.now();
    if (stall) { await sleep(secs * 500); cut = Date.now(); host.links.outage('L' + stallWho, stall); await sleep(secs * 500); } else await sleep(secs * 1000);
    T.on = false; const dt = (Date.now() - t0) / 1000; await sleep(500);
    const who = L.map((l, i) => { const b = lineOf(host.links.get('L' + i)), s = host.links.get('L' + i); return { ...rates(a[i].line, b, dt, P), upTypes: typesOf(a[i].up, l.st.upType, dt), downTypes: typesOf(a[i].down, l.st.byType, dt), upQ: Math.round(s.up.maxQ), downQ: Math.round(s.down.maxQ) }; });
    const mid = (f) => Math.round(pct(who.slice(1).map(f), 0.5));
    const out = { n, net, secs: Math.round(dt), host: who[0], guest: { up: { mps: mid(w => w.up.mps), wire: mid(w => w.up.wire), full: mid(w => w.up.full) }, down: { mps: mid(w => w.down.mps), wire: mid(w => w.down.wire), full: mid(w => w.down.full) }, upTypes: who[1].upTypes, downTypes: who[1].downTypes }, queue: { up: Math.max(...who.map(w => w.upQ)), down: Math.max(...who.map(w => w.downQ)) },
      age: sum3(T.ages), shooter: sum3(T.shooter), victim: sum3(T.victim), claims: T.claims, over250: Math.round(100 * T.shooter.filter(x => x > 250).length / Math.max(1, T.shooter.length)) };
    // the stall, from the moment the line's back: how long until the first pose that's as fresh as before (up: the stalled
    // player's own, as everyone else gets them; down: everyone else's, as the stalled player gets them)
    if (cut) { const id = ids[stallWho], end = cut + stall, one = (ks) => { const first = [], fresh = [], oldest = [], many = [];
        for (const k of ks) { const v = T.byAge.get(k), base = pct(v.filter(([t]) => t < cut).map(x => x[1]), 0.5), w = v.filter(([t]) => t >= end && t < end + 5000); if (!w.length) continue;
          const f = w.find(([, a]) => a <= base + 50); first.push(w[0][0] - end); if (f) { fresh.push(f[0] - end); many.push(w.filter(([t]) => t < f[0]).length); } oldest.push(Math.max(...w.map(x => x[1]))); }
        return { firstPose: Math.round(pct(first, 0.5)), freshAgain: Math.round(pct(fresh, 0.5)), oldest: Math.round(pct(oldest, 0.5)), staleEach: Math.round(pct(many, 0.5)) }; };
      const ks = [...T.byAge.keys()]; out.stall = { ms: stall, up: one(ks.filter(k => k.endsWith('<' + id))), down: one(ks.filter(k => k.startsWith(id + '<'))) }; }
    return out;
  } finally { clearInterval(clk); clearInterval(bt); for (const l of L) l.stop(); await host.close(); }
}
export function show(r, say = console.log) {
  say(`n=${r.n} ${r.net} ${r.secs}s`);
  say(`  host   up ${r.host.up.mps}/s ${r.host.up.wire}kbit (${r.host.up.full}% full)  down ${r.host.down.mps}/s ${r.host.down.wire}kbit (${r.host.down.full}%)`);
  say(`     up:   ${r.host.upTypes}`); say(`     down: ${r.host.downTypes}`);
  say(`  guest  up ${r.guest.up.mps}/s ${r.guest.up.wire}kbit (${r.guest.up.full}%)  down ${r.guest.down.mps}/s ${r.guest.down.wire}kbit (${r.guest.down.full}%)`);
  say(`     up:   ${r.guest.upTypes}`); say(`     down: ${r.guest.downTypes}`);
  say(`  longest wait for the line itself: up ${r.queue.up}ms, down ${r.queue.down}ms`);
  say(`  pose age on arrival ${JSON.stringify(r.age)}`); say(`  hit back to shooter ${JSON.stringify(r.shooter)} (${r.over250}% over 250ms), to victim ${JSON.stringify(r.victim)}, claims ${r.claims}`);
  if (r.stall) say(`  a ${r.stall.ms}ms stall, from the line coming back: up ${JSON.stringify(r.stall.up)}, down ${JSON.stringify(r.stall.down)}`);
}

// ---- a REAL game hosting (n - 1 light players firing at each other), its CPU slowed: what a slow host's phone adds for
// everyone. Each case: { cpu: 1/4/6, net, draw } measured for secs, in the one match (nobody dies: the health's kept up)
export async function slowHost({ n = 7, cases, secs = 15, place = 'pub', say = console.log } = {}) {
  const T = timers(), B = { on: false, ages: [], gaps: [], last: new Map() }; let origin = 0;
  const hook = (m, st) => { T.hook(m, st); if (m.t === 'sdBots' && B.on && origin) { const now = Date.now(); B.ages.push(now - (origin + m.ts)); const l = B.last.get(st.id); if (l) B.gaps.push(now - l); B.last.set(st.id, now); } };
  const R = await stressRoom({ place, mode: 'snd', guests: 0, light: n - 1, lightOpts: { busy: true, tag: T.tag, onsend: T.onsend, hook } }), { H } = R, out = [];
  try {
    origin = await ev(H, () => performance.timeOrigin); for (const l of R.lights) T.t0s.set(l.st.id, l.st.t0); T.t0s.set(R.lights[0].st.hostId, origin + 1e6);
    await H.waitForFunction(() => { const s = RS.director.snd; return s && s.H && (s.phase === 'buy' || s.phase === 'live'); }, null, { timeout: 60000 });
    // (nobody dies and nobody plants, so there's a round's worth of shooting in every case: the first fight killed everyone who could shoot, and the cases after it had nothing to time)
    await ev(H, () => { const s = RS.director.snd; s.hostKill = () => {}; s.hostPlant = () => {}; if (s.phase === 'buy') s.H.ends = s.clock; window.__keep = setInterval(() => { for (const f of s.F.values()) if (f.alive) f.hp = 100; if (s.phase === 'live') s.H.ends = s.clock + 90; }, 100);
      // (the game's own frame, timed; with draw, the real drawing too, on a small canvas: this machine draws in software)
      window.__fr = []; const sim = RS.sim.bind(RS); clearInterval(window.__hl); let last = performance.now();
      window.__hl = setInterval(() => { const n = performance.now(), d = Math.min(0.05, (n - last) / 1000); last = n; if (d <= 0) return; try { sim(d, d); if (window.__draw) RS.renderer.render(RS.scene, RS.player.camera); } catch (e) { window.__hlErr = String(e); } window.__fr.push(performance.now() - n); }, 16); });
    await sleep(6000);
    const cdp = await H.context().newCDPSession(H);
    for (const c of cases) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.cpu }); await ev(H, (d) => { if (d) RS.renderer.setSize(160, 340, false); window.__draw = d; }, !!c.draw);
      for (const k of ['H', ...R.lights.map((_, i) => 'L' + i)]) R.host.links.set(k, c.net); await sleep(2500);
      T.shooter.length = T.victim.length = T.ages.length = B.ages.length = B.gaps.length = 0; T.claims = 0; B.last.clear(); await ev(H, () => { window.__fr = []; }); T.on = B.on = true; const t0 = Date.now(); await sleep(secs * 1000); T.on = B.on = false;
      const fr = await ev(H, () => ({ fr: window.__fr, err: window.__hlErr || null, ph: RS.director.snd.phase, bots: RS.director.snd.bots.size, F: RS.director.snd.F.size })), dt = (Date.now() - t0) / 1000;
      const r = { ...c, frame: sum3(fr.fr), fps: Math.round(fr.fr.length / dt), hit: sum3(T.shooter), victim: sum3(T.victim), over250: Math.round(100 * T.shooter.filter(x => x > 250).length / Math.max(1, T.shooter.length)), claims: T.claims, botsAge: sum3(B.ages), botsGap: sum3(B.gaps), ph: fr.ph, bots: fr.bots, F: fr.F, err: fr.err }; out.push(r);
      say(`cpu ${c.cpu}x ${c.net}${c.draw ? ' drawing' : ''}: host frame ${r.frame.p50}/${r.frame.p95}/${r.frame.max}ms (${r.fps} a second) | hit to shooter ${r.hit.p50}/${r.hit.p95}/${r.hit.max} (n=${r.hit.n} of ${r.claims}, ${r.over250}% over 250) | sdBots age ${r.botsAge.p50}/${r.botsAge.p95}/${r.botsAge.max}, gap ${r.botsGap.p50}/${r.botsGap.p95}/${r.botsGap.max} | ${r.ph}, ${r.F} fighters, ${r.bots} bots${r.err ? ' ERR ' + r.err : ''}`);
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); if (H.errors.length) say('page errors: ' + H.errors.slice(0, 3).join(' | '));
    return out;
  } finally { await R.close(); }
}
