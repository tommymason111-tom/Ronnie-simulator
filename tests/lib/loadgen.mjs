// ROOM LOAD (no browsers): rooms full of protocol-level players, each a real WebSocket client speaking the game's own
// messages at the game's own rates (lib/bots.mjs is the walking-about kind; these add the host's snapshots and the
// lobby's hi / ready / ping / save), for measuring the room server itself: how much work each message costs it, how long
// a message takes to get through it with everyone talking, nothing lost, nothing out of order, nothing reaching the wrong
// room. The server runs in its own process, so its CPU is its own:
//   startServer('node')     server/dohost.mjs (the Node stand-in for Durable Objects) running server/worker.js
//   startServer('workerd')  Cloudflare's real runtime (miniflare), if MINIFLARE_DIR points at a node_modules with it
// runLoad({ url, rooms, per, secs, snapKB, fullKB }) -> { sent, got, lost, misordered, leaks, lat: { p50, p95, p99, max }, ... }
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import WebSocket from 'ws';
import { ROOT } from './game.mjs';

const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
export const cpuOf = (pid) => { try { const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) * 10; } catch (e) { return null; } };      // (ms of CPU: utime + stime, 100 ticks a second)
export const rssOf = (pid) => { try { return +(fs.readFileSync(`/proc/${pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)/) || [])[1] / 1024; } catch (e) { return null; } };
const kids = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch (e) { return []; } };
const tree = (pid) => { const out = [pid]; for (const k of kids(pid)) out.push(...tree(k)); return out; };

export async function startServer(kind = 'node', { port = 0, worker = path.join(ROOT, 'server/worker.js') } = {}) {
  const pick = port || 20000 + Math.floor(Math.random() * 20000);
  let child;
  if (kind === 'workerd') {
    const dir = process.env.MINIFLARE_DIR; if (!dir || !fs.existsSync(path.join(dir, 'miniflare'))) return null;
    const src = `import { Miniflare } from ${JSON.stringify(path.join(dir, 'miniflare/dist/src/index.js'))};
      const mf = new Miniflare({ modules: true, scriptPath: ${JSON.stringify(worker)}, modulesRoot: ${JSON.stringify(path.dirname(worker))}, compatibilityDate: '2025-09-01', durableObjects: { ROOMS: { className: 'Room', useSQLite: true } }, port: ${pick}, host: '127.0.0.1' });
      const u = await mf.ready; console.log('READY ' + u); process.on('SIGTERM', async () => { await mf.dispose(); process.exit(0); });`;
    const f = path.join(os.tmpdir(), `rs-mfhost-${process.pid}-${pick}.mjs`); fs.writeFileSync(f, src);
    child = spawn(process.execPath, [f], { stdio: ['ignore', 'pipe', 'pipe'], cwd: path.dirname(worker) });
  } else {      // (the same stand-in the browser tests use, lib/roomhost.mjs, in a process of its own)
    const src = `import { startRoomHost } from ${JSON.stringify(path.join(ROOT, 'tests/lib/roomhost.mjs'))}; const h = await startRoomHost({ port: ${pick}, worker: ${JSON.stringify(worker)} }); console.log('READY ' + h.url);`;
    const f = path.join(os.tmpdir(), `rs-nodehost-${process.pid}-${pick}.mjs`); fs.writeFileSync(f, src);
    child = spawn(process.execPath, [f], { stdio: ['ignore', 'pipe', 'pipe'] }); }
  let errs = ''; child.stderr.on('data', d => { errs += d; });
  await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error(kind + ' server never started: ' + errs.slice(0, 300))), 60000); child.stdout.on('data', d => { if (/READY/.test(String(d))) { clearTimeout(t); res(); } }); child.on('exit', (c) => { clearTimeout(t); rej(new Error(kind + ' server exited ' + c + ' ' + errs.slice(0, 300))); }); });
  // the process doing the work (workerd is miniflare's child)
  const pids = () => tree(child.pid);
  return { kind, url: `ws://127.0.0.1:${pick}`, pid: child.pid, cpu: () => pids().reduce((a, p) => a + (cpuOf(p) || 0), 0), rss: () => pids().reduce((a, p) => a + (rssOf(p) || 0), 0), errs: () => errs,
    // (the whole tree: miniflare's workerd was left running when miniflare itself was killed)
    close: () => new Promise(r => { const all = pids(); child.on('exit', () => r()); child.kill('SIGTERM'); setTimeout(() => { for (const p of all) { try { process.kill(p, 'SIGKILL'); } catch (e) {} } r(); }, 3000); }) };
}

// one protocol-level player. host: also sends the host's snapshots (snapKB each, fullKB once a second) and the clock
export function loadBot(url, code, i, { host = false, snapKB = 1.2, fullKB = 6, hz = 20, pid, onMsg } = {}) {
  pid = pid || ('ld' + code.toLowerCase() + String(i).padStart(2, '0') + Math.random().toString(36).slice(2, 4)).slice(0, 12);
  const ws = new WebSocket(`${url}/room/${code}?name=${encodeURIComponent('LOAD' + i)}&pid=${pid}`);
  const B = { i, pid, id: null, code, sent: 0, got: 0, lat: [], from: new Map(), lost: 0, misordered: 0, leaks: 0, closed: null, ws, timers: [], open: false, welcomeMs: null };
  const t0 = Date.now(); let n = 0, a = Math.random() * 6.28;
  const pad = (kb) => 'x'.repeat(Math.max(0, Math.round(kb * 1024) - 60));
  ws.on('open', () => { B.open = true; });
  ws.on('message', (d) => { const s = d.toString(); B.got++; let m; try { m = JSON.parse(s); } catch (e) { return; }
    if (s.startsWith('{"f":"')) m.f = s.slice(6, s.indexOf('"', 6));
    if (m.t === 'welcome') { B.id = m.id; B.welcomeMs = Date.now() - t0; start(); return; }
    if (onMsg) onMsg(m, B);
    if (m.rm !== undefined && m.rm !== code) B.leaks++;
    if (m.t === 'p' && typeof m.e === 'number') { B.lat.push(Date.now() - m.e); if (B.lat.length > 50000) B.lat.splice(0, 25000);
      const last = B.from.get(m.f); if (last != null && m.n !== last + 1) { if (m.n > last + 1) B.lost += m.n - last - 1; else B.misordered++; } B.from.set(m.f, m.n); } });
  ws.on('close', (c, r) => { B.closed = { code: c, reason: String(r) }; for (const t of B.timers) clearInterval(t); });
  ws.on('error', () => {});
  const send = (m) => { if (ws.readyState === 1) { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); B.sent++; } };
  function start() {
    send({ t: 'hi', name: 'LOAD' + i, char: 'ethan', v: '9.9.9', rm: code }); send({ t: 'ready', r: 1, rm: code });
    B.timers.push(setInterval(() => { a += 0.06; const x = Math.cos(a) * 4, z = Math.sin(a) * 4;
      send({ t: 'p', c: 'ethan', h: [+x.toFixed(3), 1.62, +z.toFixed(3)], q: [0, +Math.sin(a / 2).toFixed(2), 0, +Math.cos(a / 2).toFixed(2)], l: [+x.toFixed(3), 1.2, +z.toFixed(3)], rh: [+(x + 0.3).toFixed(3), 1.4, +(z - 0.2).toFixed(3)], s: 1, st: 0, flat: 1, ts: Date.now() - t0, e: Date.now(), n: n++, rm: code }); }, 1000 / hz));
    B.timers.push(setInterval(() => send({ t: 'ping', c: Date.now() % 1e7 }), 2000));
    B.timers.push(setInterval(() => send({ t: 'save', d: { chonk: 1, stage: 0, eaten: 0, swats: 0 }, c: 'ethan' }), 2000));
    if (host) { let k = 0; const part = pad(snapKB), full = pad(fullKB);
      B.timers.push(setInterval(() => { k++; send(`{"t":"snap","rm":"${code}","full":${k % hz === 0 ? 1 : 0},"c":[],"i":[],"pad":"${k % hz === 0 ? full : part}"}`); }, 1000 / hz));
      B.timers.push(setInterval(() => send({ t: 'dir', mode: 'everyone', left: 300, hud: '', running: true, rm: code }), 500)); }
  }
  B.stop = () => { for (const t of B.timers) clearInterval(t); try { ws.close(); } catch (e) {} };
  return B;
}

// rooms x per players for secs; the first in each room hosts. Server CPU from its own process
export async function runLoad({ server, rooms = 1, per = 10, secs = 20, snapKB = 1.2, fullKB = 6, warm = 3, stagger = 30 } = {}) {
  const bots = [], codes = Array.from({ length: rooms }, (_, r) => 'L' + String(r).padStart(3, '0') + Math.random().toString(36).slice(2, 4).toUpperCase());
  for (const code of codes) for (let i = 0; i < per; i++) { bots.push(loadBot(server.url, code, i, { host: i === 0, snapKB, fullKB })); await new Promise(r => setTimeout(r, stagger)); }
  await new Promise(r => setTimeout(r, warm * 1000));
  for (const b of bots) { b.lat.length = 0; b.got = 0; b.sent = 0; }
  const c0 = server.cpu(), t0 = Date.now(), el = []; let last = Date.now();
  const lag = setInterval(() => { const n = Date.now(); el.push(n - last - 100); last = n; }, 100);      // (this load generator's own event loop: if it's late, the numbers are its fault)
  await new Promise(r => setTimeout(r, secs * 1000));
  clearInterval(lag); const cpu = server.cpu() - c0, wall = Date.now() - t0;
  const lat = bots.flatMap(b => b.lat), sent = bots.reduce((a, b) => a + b.sent, 0), got = bots.reduce((a, b) => a + b.got, 0);
  const out = { rooms, per, players: bots.length, secs, sentPerS: Math.round(sent / secs), deliveredPerS: Math.round(got / secs), serverCpuPct: +(cpu / wall * 100).toFixed(1), cpuUsPerMsgIn: sent ? +(cpu * 1000 / sent).toFixed(1) : 0, cpuUsPerDelivery: got ? +(cpu * 1000 / got).toFixed(2) : 0,
    lat: { p50: pct(lat, 0.5), p95: pct(lat, 0.95), p99: pct(lat, 0.99), max: Math.max(0, ...lat) }, lost: bots.reduce((a, b) => a + b.lost, 0), misordered: bots.reduce((a, b) => a + b.misordered, 0), leaks: bots.reduce((a, b) => a + b.leaks, 0),
    unwelcomed: bots.filter(b => !b.id).length, closed: bots.filter(b => b.closed).map(b => b.closed.code + ':' + b.closed.reason).slice(0, 5), genLagMax: Math.max(0, ...el), genLagP95: pct(el, 0.95), rssMB: Math.round(server.rss() || 0) };
  for (const b of bots) b.stop();
  await new Promise(r => setTimeout(r, 500));
  return out;
}
