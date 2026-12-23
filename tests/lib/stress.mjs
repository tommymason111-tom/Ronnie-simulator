// THE STRESS LAB (20-player rooms, 2026-12-07): a full room on the local room server (server/worker.js run by
// lib/roomhost.mjs; never the live Worker), made of three kinds of player, so a test machine can fill a room of 20 or
// try a 25th:
//   full games  real pages running this repo's game through the real menus (lib/mplab.mjs), drawing off once in (their
//               physics, network and modes still run): the host, the measured guests, and the fakes' page
//   fakes       the game's own fake players (js/fakeplayers.js, the dev room's), run inside one full game ('the fakes'
//               page'), so they walk the map's real paths and play the modes (S&D: buy, plant, defuse, shoot at what
//               they can see). Each is a real connection, so that page hears the whole room once per fake
//   light       Node WebSocket players (lightPlayer): no game at all, cheap enough for 25. They join the lobby (hi,
//               ready), answer READY cards, walk about sending poses like a phone (20 a second when moving, once a
//               second stood still), and in S&D pick a gun, head for a bomb site and shoot at enemies at the gun's own
//               rate (sdShot, sdHit claims for the host to check, reloads, switching guns)
// Every player can be on its own pretend network (lib/netem.mjs profiles: SIMULATED latency, jitter, loss, stalls,
// outages and cuts, never a real phone network). What each one hears is counted by message type (lib/netmeter.js in the
// full games, here for the light ones), and S&D's host messages are kept in order, to check every game agrees.
//   stressRoom({ place, mode, guests, fakes, light, nets }) -> { host, b, pages: [H, ...guests, F?], H, F, code, lights, fk }
//   lightPlayer(url, code, opts) -> { st, send(m), stop(), cut() }
//   sdLook(page) / sdAgree(looks)       each game's S&D scoreboard and fighters, and where they disagree
//   bandwidth(pages, lights, host, secs) per-client and server message and byte rates over a window
import fs from 'fs';
import os from 'os';
import path from 'path';
import WebSocket from 'ws';
import { startRoomHost } from './roomhost.mjs';
import { ROOT } from './game.mjs';
import { labLaunch, labPage, headless, meters, sleep, pct, log } from './mplab.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './room.mjs';

export const CHARS = ['lewis', 'chloe', 'ethan', 'harry', 'noah', 'oliver', 'dylan', 'connor', 'alfie', 'ben', 'ian', 'aidanw', 'aidan', 'tommy', 'joe'];
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
// S&D guns as the light players use them (sndkit.js GUNS: index, damage, seconds between shots, magazine, reload)
const LGUNS = [{ id: 'ketchup', i: 0, dmg: 26, rate: 0.16, mag: 12, rl: 1.4, slot: 'S' }, { id: 'smg', i: 3, dmg: 17, rate: 0.068, mag: 30, rl: 1.9, slot: 'P' }, { id: 'ar', i: 5, dmg: 26, rate: 0.1, mag: 30, rl: 2.3, slot: 'P' }];
const SD_HOST = new Set(['sdRound', 'sdGo', 'sdDmg', 'sdKill', 'sdEnd', 'sdOver', 'sdBomb', 'sdState']);

// ---- server/worker.js with its constants changed (a temporary copy, for startRoomHost({ worker })). The test machine,
// shared and loaded, can take over a minute to build a level, all in one go (a phone takes seconds): longer than the
// room's silence limit (SILENT_MS, 60s), so games were taken out of the room while they loaded, and hosting moved on
export function workerWith(consts) {
  let src = fs.readFileSync(path.join(ROOT, 'server/worker.js'), 'utf8');
  for (const [k, v] of Object.entries(consts)) { const re = new RegExp(`const ${k} = [^;]+;`); if (!re.test(src)) throw new Error('worker.js has no ' + k); src = src.replace(re, `const ${k} = ${v};`); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-worker-')), f = path.join(dir, 'worker.js'); fs.writeFileSync(f, src); return f;
}
export const SLOW_MACHINE = { SILENT_MS: +(process.env.ST_SILENT_MS || 600000) };

// ---- a light player (no game): a real player as far as the room and everyone's game can tell
export function lightPlayer(url, code, { name, char = 'ethan', build = '', seed = 1, sd = null, still = 0.4, anchor = null, path = false, tap = null, games = null, hz20 = process.env.ST_HZ20 === '1' } = {}) {
  const pid = Array.from({ length: 10 }, (_, k) => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor((Math.sin(seed * 91.7 + k * 13.1) * 0.5 + 0.5) * 31) % 31]).join('');
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const st = { id: null, hostId: null, got: 0, gotB: 0, byType: {}, sent: 0, sentB: 0, opened: 0, closes: [], refused: null, welcome: null, sdLog: [], poses: new Map(), team: null, alive: true, kills: 0, shots: 0, hits: 0, reloads: 0, switches: 0, path: [] };      // (path: true: where it really was, [t, x, z] as it moves, kept for lib/demo.mjs)
  const P = { x: anchor ? anchor.x : 0, z: anchor ? anchor.z : 0, yaw: rnd() * 6.28, anchor, goal: null, walkT: 0, standT: 0, last: '', lastAt: 0, moved: false, t0: Date.now() };
  let ws = null, timer = null, stopped = false, frozen = false;
  const send = (m) => { if (ws && ws.readyState === 1) { const j = JSON.stringify(m); ws.send(j); st.sent++; st.sentB += j.length; } };
  const SDs = { gun: LGUNS[0], mag: 12, rlT: 0, burstT: 0, fire: false, nextShot: 0, swT: 4 + rnd() * 8, sites: sd && sd.sites, att: null };
  const open = () => {
    ws = new WebSocket(`${url}/room/${code}?name=${encodeURIComponent(name)}&pid=${pid}`);
    ws.on('open', () => { st.opened++; send({ t: 'hi', name, char, v: build }); setTimeout(() => send({ t: 'ready', r: 1 }), 150 + rnd() * 300); });
    ws.on('message', (d) => { const str = d.toString(); st.got++; st.gotB += str.length; let m; try { m = JSON.parse(str); } catch (e) { return; }
      const e = st.byType[m.t] || (st.byType[m.t] = [0, 0]); e[0]++; e[1] += str.length; if (tap) tap(m); on(m); });
    ws.on('close', (c, r) => { st.closes.push([c, String(r)]); });
    ws.on('error', () => {});
  };
  // (games: a name test for the real games. A light player can't run a game: hosting that falls to it (they were all put out at once,
  // held up loading on a slow machine) goes to a real one as soon as there's one here, the first of them by choice)
  const real = new Map(), handOn = () => { if (!games || !st.id || st.hostId !== st.id) return; const to = [...real].filter(([id]) => st.others && st.others.has(id)).sort((a, b) => (a[1] < b[1] ? 1 : -1))[0]; if (to) { st.handed = (st.handed || 0) + 1; send({ t: 'giveHost', to: to[0] }); } };
  const on = (m) => {
    const t = m.t;
    if (t === 'welcome') { st.id = m.id; st.hostId = m.hostId; st.welcome = m; st.others = new Set((m.players || []).map(q => q.id)); for (const q of m.players || []) if (games && games.test(q.name || '')) real.set(q.id, q.name); return; }
    if (t === 'refused') { st.refused = m.why || '?'; return; }
    if (t === 'host') { st.hostId = m.id; handOn(); return; }
    if (t === 'restart') { st.team = null; SDs.live = false; return; }      // (the host's put another game on: out of the last one's round)
    if (t === 'join') { st.others && st.others.add(m.id); if (games && games.test(m.name || '')) real.set(m.id, m.name); handOn(); send({ t: 'hi', to: m.id, name, char, v: build }); send({ t: 'ready', r: 1, to: m.id }); return; }
    if (t === 'leave') { st.poses.delete(m.id); st.others && st.others.delete(m.id); return; }
    if (t === 'rcheck' && typeof m.k === 'string') { setTimeout(() => send({ t: 'rready', k: m.k, r: 1 }), 150 + rnd() * 300); return; }
    if (t === 'p' && m.f && Array.isArray(m.h)) { st.poses.set(m.f, { x: m.h[0], z: m.h[2], y: m.h[1], at: Date.now() }); if (!P.anchor) { P.anchor = { x: m.h[0], z: m.h[2], y: m.h[1] }; P.x = P.anchor.x + (rnd() - 0.5) * 3; P.z = P.anchor.z + (rnd() - 0.5) * 3; } return; }
    if (SD_HOST.has(t) && m.f === st.hostId) {
      st.sdLog.push(t === 'sdDmg' ? [t, m.v, m.by, m.hp] : t === 'sdKill' ? [t, m.v, m.by] : t === 'sdEnd' ? [t, m.win, m.sc && m.sc.R, m.sc && m.sc.B] : t === 'sdRound' ? [t, m.r] : [t]);
      if (t === 'sdRound' && Array.isArray(m.list)) { const me = m.list.find(x => Array.isArray(x) && String(x[0]) === String(st.id));
        st.team = me ? me[3] : null; st.alive = !!me; SDs.att = m.att; SDs.teams = Object.fromEntries(m.list.filter(Array.isArray).map(x => [String(x[0]), x[3]])); SDs.dead = new Set(); SDs.live = false;
        const sp = m.sp && m.sp[st.id]; if (Array.isArray(sp) && Number.isFinite(sp[0])) { P.x = sp[0]; P.z = sp[1]; P.anchor = { x: sp[0], z: sp[1], y: P.anchor ? P.anchor.y : 1.62 }; }
        const site = SDs.sites ? SDs.sites[rnd() < 0.5 ? 'A' : 'B'] : null; P.goal = site ? { x: site[0] + (rnd() - 0.5) * 3, z: site[1] + (rnd() - 0.5) * 3 } : null;
        SDs.gun = LGUNS[1 + Math.floor(rnd() * 2)]; SDs.mag = SDs.gun.mag; setTimeout(() => send({ t: 'sdGun', g: SDs.gun.id }), 300 + rnd() * 600); }
      if (t === 'sdGo') SDs.live = true;
      if (t === 'sdKill') { if (SDs.dead) SDs.dead.add(String(m.v)); if (String(m.v) === String(st.id)) st.alive = false; if (String(m.by) === String(st.id)) st.kills++; }
      if (t === 'sdEnd' || t === 'sdOver') SDs.live = false;
    }
  };
  // every 50ms: walk about (or to the S&D goal), send where it is like a phone does, and in S&D fight
  const tick = () => {
    if (stopped || !ws || ws.readyState !== 1 || !P.anchor) return;
    const now = Date.now(), dt = 0.05;
    const inSd = !!(sd && st.team && SDs.teams);
    if (inSd && (!st.alive)) return;      // (dead: a body on the floor, nothing to send but the odd pose below... the game's own stops too)
    let moving = false;
    if (inSd && P.goal && Math.hypot(P.goal.x - P.x, P.goal.z - P.z) > 0.6 && SDs.live) { const dx = P.goal.x - P.x, dz = P.goal.z - P.z, d = Math.hypot(dx, dz), step = Math.min(d, 2.2 * dt); P.x += dx / d * step; P.z += dz / d * step; P.yaw = Math.atan2(-dx, -dz); moving = true; }
    else if (inSd && sd.roam && P.goal && SDs.live && P.anchor) { const site = SDs.sites && SDs.sites[Math.hypot(SDs.sites.A[0] - P.x, SDs.sites.A[1] - P.z) < Math.hypot(SDs.sites.B[0] - P.x, SDs.sites.B[1] - P.z) ? 'A' : 'B']; if (site) P.goal = { x: site[0] + (rnd() - 0.5) * 8, z: site[1] + (rnd() - 0.5) * 8 }; }      // (roam: there, it carries on moving about the site)
    else if (!inSd) { if (P.walkT > 0) { P.walkT -= dt; P.yaw += 0.4 * dt; P.x += -Math.sin(P.yaw) * 1.3 * dt; P.z += -Math.cos(P.yaw) * 1.3 * dt; moving = true;
        if (Math.hypot(P.x - P.anchor.x, P.z - P.anchor.z) > 4) P.yaw = Math.atan2(-(P.anchor.x - P.x), -(P.anchor.z - P.z)); }
      else if ((P.standT -= dt) <= 0) { if (rnd() < still) P.standT = 1 + rnd() * 3; else P.walkT = 1 + rnd() * 3; } }
    // S&D: fire at the nearest enemy in range, at the gun's rate, in bursts; reload when empty; now and then switch guns
    if (inSd && SDs.live) {
      if (SDs.rlT > 0) { if ((SDs.rlT -= dt) <= 0) SDs.mag = SDs.gun.mag; }
      else {
        let tg = null, bd = 28; for (const [id, q] of st.poses) { if (!SDs.teams[String(id)] || SDs.teams[String(id)] === st.team || SDs.dead.has(String(id))) continue; const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; tg = { id, ...q }; } }
        if (tg && !sd.peace) { if ((SDs.burstT -= dt) <= 0) { SDs.fire = !SDs.fire; SDs.burstT = SDs.fire ? 0.3 + rnd() * 0.9 : 0.4 + rnd() * 1.2; }
          if (SDs.fire && now >= SDs.nextShot) { SDs.nextShot = now + SDs.gun.rate * 1000; SDs.mag--; st.shots++;
            const a = [r2(P.x), 1.45, r2(P.z)], b = [r2(tg.x + (rnd() - 0.5) * 0.4), r2((tg.y || 1.6) - 0.4), r2(tg.z + (rnd() - 0.5) * 0.4)];
            send({ t: 'sdShot', a, b, g: SDs.gun.i, n: 1 });
            if (rnd() < 0.35) { st.hits++; send({ t: 'sdHit', to: st.hostId, v: String(tg.id), d: Math.round(SDs.gun.dmg * 0.8), hs: 0, z: 0, g: SDs.gun.id, p: [r2(tg.x), r2(tg.y || 1.6), r2(tg.z)] }); }
            if (SDs.mag <= 0) { SDs.rlT = SDs.gun.rl; st.reloads++; send({ t: 'sdAct', k: 'reload', on: 1 }); } } }
        if ((SDs.swT -= dt) <= 0) { SDs.swT = 6 + rnd() * 10; SDs.gun = SDs.gun.slot === 'P' ? LGUNS[0] : LGUNS[1 + Math.floor(rnd() * 2)]; SDs.mag = SDs.gun.mag; st.switches++; send({ t: 'sdGun', g: SDs.gun.id }); }
      }
    }
    if (path) { st.path.push([performance.timeOrigin + performance.now(), P.x, P.z]); if (st.path.length > 60000) st.path.splice(0, 30000); }
    // the pose: only when it's changed (20 a second at most), once more when it stops, once a second anyway (net.js)
    const yaw = P.yaw, qy = Math.sin(yaw / 2), qw = Math.cos(yaw / 2), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), y0 = (P.anchor.y || 1.62) - 1.62;
    const m = { t: 'p', c: char, h: [r3(P.x), r3(y0 + 1.62), r3(P.z)], q: [0, r2(qy), 0, r2(qw)], l: [r3(P.x), r3(y0 + 1.62), r3(P.z)], rh: [r3(P.x + fx * 0.4 + rx * 0.18), r3(y0 + 1.41), r3(P.z + fz * 0.4 + rz * 0.18)], s: 1, st: 0, flat: 1 };
    const key = JSON.stringify(m), changed = key !== P.last;
    const per = hz20 || !st.others || st.others.size < 10 ? 50 : 1000 / 15;      // (the game's rate, net.js: 15 a second with 10 or more others; ST_HZ20=1 the game before 2.31.300)
    P.acc = Math.min(2 * per, (P.acc || 0) + 50); if (P.acc < per - 0.01) return; P.acc -= per;
    if (changed || P.moved || now - P.lastAt > 1000) { P.moved = changed; P.last = key; P.lastAt = now; m.ts = Math.round(now - P.t0 + 1e6); send(m); }
    void moving;
  };
  // (a ping every 2s, as the game's own: the room takes out anyone silent for a minute, and in the lobby or while a
  // level loads a player sends nothing else)
  const pinger = setInterval(() => { if (!stopped && !frozen) send({ t: 'ping', c: Date.now() % 1e7 }); }, 2000);
  open(); timer = setInterval(tick, 50);
  return { st, pid, send, stop: () => { stopped = true; clearInterval(timer); clearInterval(pinger); try { ws.close(); } catch (e) {} },
    // the line breaks without a goodbye (the room finds out when the socket closes); back on a fresh line after ms
    cut: (ms = 3000) => { try { ws.terminate(); } catch (e) {} setTimeout(() => { if (!stopped) open(); }, ms); },
    // the line goes quiet (a phone in a pocket): nothing sent, nothing read, for ms
    freeze: (ms) => { frozen = true; try { ws.pause(); } catch (e) {} clearInterval(timer); setTimeout(() => { frozen = false; try { ws.resume(); } catch (e) {} if (!stopped) timer = setInterval(tick, 50); }, ms); } };
}

// ---- a whole room: full games through the real menus, the fakes in the lobby, light players filling up
export async function stressRoom({ place = 'pub', mode = 'snd', guests = 1, fakes = 0, light = 0, nets = {}, lightNet = 'lan', build = null, phone = true, server = SLOW_MACHINE } = {}) {
  const host = await startRoomHost(server ? { worker: workerWith(server) } : {}), b = await labLaunch();
  const keys = ['H', ...Array.from({ length: guests }, (_, i) => 'G' + (i + 1)), ...(fakes ? ['F'] : [])];
  const pages = []; for (const k of keys) pages.push(await labPage(b, host, { key: k, net: nets[k] || 'lan', phone }));
  const [H] = pages, F = fakes ? pages[pages.length - 1] : null;
  await Promise.all(pages.map(p => openMenu(p, p.relay)));
  const code = await hostRoom(H, 'HOSTY', CHARS[0]);
  for (let i = 1; i < pages.length; i++) { await joinRoom(pages[i], code, (pages[i].key + 'PLAYER').slice(0, 12), CHARS[i % CHARS.length]); await readyUp(pages[i]); }
  if (fakes) { host.links.set('FK', nets.FK || nets.F || 'lan');
    await ev(F, async ([code, n, relay]) => { const m = await import('./js/fakeplayers.js'); window.__fakes = m.startFakePlayers(code, n, relay); }, [code, fakes, host.lab('FK')]); }
  const bv = build || await ev(H, () => window.GAME_BUILD || '');
  const sdSites = mode === 'snd' ? await ev(H, async (pl) => { const k = await import('./js/sndkit.js'); const M = k.MAPS[pl] || k.MAPS.pub; return { A: M.A, B: M.B }; }, place).catch(() => null) : null;
  const lights = [];
  for (let i = 0; i < light; i++) { const key = 'L' + i; host.links.set(key, nets[key] || lightNet);
    lights.push(lightPlayer(host.lab(key), code, { name: 'LITE ' + (i + 1), char: CHARS[(i + 3) % CHARS.length], build: bv, seed: 1000 + i, sd: mode === 'snd' ? { sites: sdSites } : null })); await sleep(40); }
  const want = pages.length - 1 + fakes + light;
  await H.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.players.size >= n && [...m.net.players.values()].every(q => q.ready); }, want, { timeout: 120000, polling: 400 });
  await pickGame(H, place, mode);
  await Promise.all(pages.map(p => tapIn(p, 300000)));
  for (const p of pages) await headless(p);
  return { host, b, pages, H, F, code, lights, fakes, keys, sdSites,
    close: async () => { for (const l of lights) l.stop(); try { await ev(F || H, () => window.__fakes && window.__fakes.stop()); } catch (e) {} await b.close().catch(() => {}); await host.close(); } };
}

// ---- each game's S&D as it stands: the round, the scores and every fighter (team, health, alive, kills, deaths)
export const sdLook = (p) => ev(p, () => { const s = window.RS && RS.director && RS.director.snd; if (!s) return null;
  const F = {}; for (const [id, f] of s.F) F[id] = [f.team, Math.round(f.hp), f.alive ? 1 : 0, f.k || 0, f.d || 0];
  return { me: s.me, host: !!s.host, round: s.round, phase: s.phase, sc: s.sc ? { ...s.sc } : null, F, bomb: s.bomb ? s.bomb.st : null }; }).catch(e => ({ err: String(e.message).slice(0, 80) }));
// where the games disagree with the host's (looks[0]): scores, who's alive, health, kills and deaths, each fighter's team
export function sdAgree(looks, { hp = true } = {}) {
  const H = looks[0], out = []; if (!H || H.err || !H.F) return ['no host look'];
  looks.slice(1).forEach((L, i) => { const who = 'game ' + (i + 1);
    if (!L || L.err || !L.F) { out.push(`${who}: no S&D (${L && L.err})`); return; }
    if (L.round !== H.round) out.push(`${who}: round ${L.round} vs host ${H.round}`);
    if (JSON.stringify(L.sc) !== JSON.stringify(H.sc)) out.push(`${who}: score ${JSON.stringify(L.sc)} vs host ${JSON.stringify(H.sc)}`);
    for (const id in H.F) { const a = H.F[id], b = L.F[id]; if (!b) { out.push(`${who}: fighter ${id} missing`); continue; }
      const diff = []; if (a[0] !== b[0]) diff.push('team'); if (a[2] !== b[2]) diff.push('alive'); if (hp && a[1] !== b[1]) diff.push(`hp ${b[1]}/${a[1]}`); if (a[3] !== b[3]) diff.push(`kills ${b[3]}/${a[3]}`); if (a[4] !== b[4]) diff.push(`deaths ${b[4]}/${a[4]}`);
      if (diff.length) out.push(`${who}: ${id} ${diff.join(', ')}`); }
    for (const id in L.F) if (!H.F[id]) out.push(`${who}: extra fighter ${id}`); });
  return out;
}

// ---- message and byte rates over a window of secs: each full game (in and out, by type), each light player, the server
export async function bandwidth(R, secs = 10) {
  const { pages, lights, host } = R, s0 = { in: host.stats.in, out: host.stats.out, bi: host.stats.bytesIn, bo: host.stats.bytesOut, ns: host.stats.ns };
  const l0 = lights.map(l => ({ got: l.st.got, gotB: l.st.gotB, sent: l.st.sent, sentB: l.st.sentB }));
  await meters(pages, true); const t0 = Date.now(); await sleep(secs * 1000); const ms = await meters(pages, false), dt = (Date.now() - t0) / 1000;
  const full = ms.map((m, i) => ({ who: pages[i].key, downKBs: +(m.downBps / 1024).toFixed(1), downMps: Math.round(m.downMps), upKBs: +(m.upBps / 1024).toFixed(2), upMps: Math.round(m.upMps), handleMsPerS: +(m.handleMsPerS || 0).toFixed(1), status: m.status, players: m.players,
    downTop: Object.entries(m.down || {}).sort((a, b) => b[1][1] - a[1][1]).slice(0, 5).map(([k, v]) => `${k} ${Math.round(v[0] / m.secs)}/s ${(v[1] / m.secs / 1024).toFixed(1)}K`).join(', '),
    upTop: Object.entries(m.up || {}).sort((a, b) => b[1][1] - a[1][1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v[0] / m.secs)}/s ${(v[1] / m.secs / 1024).toFixed(1)}K`).join(', ') }));
  const lt = lights.map((l, i) => ({ downKBs: (l.st.gotB - l0[i].gotB) / dt / 1024, downMps: (l.st.got - l0[i].got) / dt, upKBs: (l.st.sentB - l0[i].sentB) / dt / 1024, upMps: (l.st.sent - l0[i].sent) / dt }));
  const st = host.stats, inN = st.in - s0.in;
  const server = { inMps: Math.round(inN / dt), outMps: Math.round((st.out - s0.out) / dt), inKBs: +((st.bi - s0.bi) / dt / 1024).toFixed(1), outKBs: +((st.bytesOut - s0.bo) / dt / 1024).toFixed(0), usPerMsg: inN ? +(Number(st.ns - s0.ns) / inN / 1000).toFixed(1) : 0, maxMsgMs: +(Number(st.maxNs) / 1e6).toFixed(2) };
  const light = lt.length ? { downKBsP50: +pct(lt.map(x => x.downKBs), 0.5).toFixed(1), downMpsP50: Math.round(pct(lt.map(x => x.downMps), 0.5)), upKBsP50: +pct(lt.map(x => x.upKBs), 0.5).toFixed(2), upMpsP50: Math.round(pct(lt.map(x => x.upMps), 0.5)) } : null;
  return { secs: dt, full, light, server };
}
export { sleep, log, ev };
