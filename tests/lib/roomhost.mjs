// The real room server (server/worker.js) running locally over real WebSockets, for games in the test browser to play
// through: startRoomHost({ links }) -> { url (ws://localhost:PORT), stats, links, lab(key), close() }
// Pretend networks (SIMULATED, never a real phone network):
//   ws://localhost:PORT/net/<delay ms>/<jitter ms>[/s<stall ms>]/room/...  fixed for the connection (older tests)
//   ws://localhost:PORT/lab/<key>/room/...  the player's own Link (lib/netem.mjs: latency, jitter, TCP loss, bandwidth,
//      stalls, outages, cuts), changeable while they play: host.links.set(key, 'g4'), host.links.outage(key, 5000)...
// stats: what the room server did (in/out messages, by type, bytes, and the worker's own time per message, which
// leaves out this stand-in's sending: workerd does that part in the runtime)
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import { WebSocketServer } from 'ws';
import { ROOT } from './game.mjs';
import { installGlobals, makeEnv } from './durable.mjs';
import { Links } from './netem.mjs';

const typeOf = (s) => { const k = s.indexOf('"t":"'); return k < 0 || k > 60 ? '?' : s.slice(k + 5, s.indexOf('"', k + 5)).slice(0, 16); };
export async function startRoomHost({ links = new Links(), port = 0, worker = path.join(ROOT, 'server/worker.js') } = {}) {
  installGlobals();
  // ROOM_SILENT_MS=600000: any test's room waits that long for a silent player, not the live room's minute. A slow test machine
  // holds a page over a minute building a level: the room put it out, and its hosting with it. (A copy of the worker with that
  // one number changed; a test that brings its own worker keeps it. Unset: server/worker.js as deployed)
  const quiet = +(process.env.ROOM_SILENT_MS || 0); if (quiet > 0 && worker === path.join(ROOT, 'server/worker.js')) { const src = fs.readFileSync(worker, 'utf8'), re = /const SILENT_MS = [^;]+;/; if (!re.test(src)) throw new Error('worker.js has no SILENT_MS');
    worker = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rs-room-')), 'worker.js'); fs.writeFileSync(worker, src.replace(re, `const SILENT_MS = ${quiet};`)); console.log(`   (the room waits ${quiet / 1000}s for a silent player, not its own minute)`); }
  const mod = await import(pathToFileURL(worker).href + '?t=' + Date.now());
  const { env, roomFor, rooms } = makeEnv(mod.Room);
  const stats = { in: 0, out: 0, rooms: new Set(), bytesIn: 0, bytesOut: 0, byType: {}, ns: 0n, maxNs: 0n, sendNs: 0n, joins: 0, refused: 0, closes: 0, log: [] }, T0 = Date.now(), note = (who, x) => { const t = Date.now(); stats.log.push([t, who, x]); if (process.env.ROOM_LOG) console.log(`   [room +${((t - T0) / 1000).toFixed(1)}s] ${who} ${typeof x === 'number' ? `heard from again after ${(x / 1000).toFixed(1)}s` : x}`); };      // (ROOM_LOG=1 prints it as it happens. log: [when, who (link key), what]: a line silent over 10s, and who was told a player had gone, was put out or was the host now)
  // plain web requests (the leaderboards) go to the worker too
  const server = http.createServer(async (q, s) => { try { let body = ''; for await (const c of q) body += c;
      const u = q.url.replace(/^\/lab\/[\w-]+/, '').replace(/^\/net\/\d+\/\d+(?:\/s\d+)?/, '') || '/';      // (a pretend network's prefix: the leaderboards and friends behind it)
      const res = await mod.default.fetch(new Request('http://local' + u, { method: q.method, headers: { ...q.headers, 'cf-connecting-ip': '127.0.0.1' }, body: q.method === 'GET' || q.method === 'HEAD' || q.method === 'OPTIONS' ? undefined : body }), env, { waitUntil() {} });
      const h = {}; res.headers.forEach((v, k) => { h[k] = v; }); s.writeHead(res.status, h); s.end(await res.text()); } catch (e) { s.statusCode = 500; s.end(String(e)); } });
  const wss = new WebSocketServer({ noServer: true });
  // (a player connecting while their pretend network is down hangs, as a real one does, until it's back)
  server.on('upgrade', (req, socket, head) => { const lm = req.url.match(/^\/lab\/([\w-]+)/), wait = lm ? links.get(lm[1]).connectDelay() : 0;
    const go = () => { if (socket.destroyed) return; wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req)); };
    if (wait > 0) setTimeout(go, wait); else go(); });
  wss.on('connection', async (ws, req) => {
    // a fixed pretend network for this player: ws://localhost:PORT/net/<delay ms>/<jitter ms>/... adds that much delay each
    // way, varying by up to the jitter, in order (like a real connection: late messages hold up the ones behind them)
    // A third number (/net/60/40/s700/...) adds a phone network's hiccups: every few seconds nothing gets through for up to
    // that long (a 4G handover, a lift), then everything held up arrives at once
    let lat = 0, jit = 0, stall = 0, link = null; const nm = req.url.match(/^\/net\/(\d+)\/(\d+)(?:\/s(\d+))?/); if (nm) { lat = +nm[1]; jit = +nm[2]; stall = +(nm[3] || 0); req.url = req.url.slice(nm[0].length) || '/'; }
    const lm = req.url.match(/^\/lab\/([\w-]+)/); if (lm) { link = links.get(lm[1]); req.url = req.url.slice(lm[0].length) || '/'; }
    // (let out in order from one queue: a timer each let a message overtake one sent before it, as netem.mjs Dir.send)
    const lane = (dir) => { if (link) return (b, f) => dir.send(b, f); let last = 0, until = 0, next = Date.now() + 2000 + Math.random() * 3000, q = [], qT = null;
      const flush = () => { qT = null; const now = Date.now(); while (q.length && q[0][0] <= now) { const f = q.shift()[1]; try { f(); } catch (e) {} } if (q.length) qT = setTimeout(flush, Math.max(1, Math.ceil(q[0][0] - now))); };
      return (b, f) => { if (!lat && !jit && !stall) return f(); const now = Date.now();
      if (stall && now > next) { until = now + stall * (0.4 + 0.6 * Math.random()); next = until + 2500 + Math.random() * 4000; }
      const at = Math.max(last, now + lat + Math.random() * jit, until); last = at; q.push([at, f]); if (!qT) qT = setTimeout(flush, Math.max(1, Math.ceil(at - now))); }; };
    const toClient = lane(link && link.down), toRoom = lane(link && link.up);
    const res = await mod.default.fetch(new Request('http://local' + req.url, { headers: { Upgrade: 'websocket' } }), env, {});
    if (res.status !== 101) { stats.refused++; ws.close(4003, String(res.status)); return; }
    const code = (req.url.match(/room\/([A-Z0-9]+)/i) || [])[1].toUpperCase(), R = roomFor(code), sock = res.webSocket.peer;
    // (turned away at the door: the worker's own answer, sent and closed, over the same pretend network)
    if (sock.accepted) { stats.refused++; const msgs = sock.got.splice(0); for (const m of msgs) toClient(m.length, () => { if (ws.readyState === 1) ws.send(m); });
      toClient(2, () => { try { ws.close(sock.code || 1000, sock.reason || ''); } catch (e) {} }); return; }
    stats.joins++; stats.rooms.add(code);
    let silent = false;      // (cut with the room never hearing: its socket stays open, sending into nothing)
    const who = link ? link.key : '#' + stats.joins; let heard = Date.now();
    const out = (m) => { stats.out++; stats.bytesOut += m.length; if (/^\{"t":"(host|bye|leave)"/.test(m)) note(who, 'told ' + m.slice(0, 140)); toClient(m.length, () => { if (ws.readyState === 1 && !silent) ws.send(m); }); };
    for (const m of sock.got.splice(0)) out(m);      // (the welcome went out before the socket was wired up; over the pretend network like the rest)
    sock.send = (s) => { if (sock.closed) throw new Error('closed'); const a = process.hrtime.bigint(); out(s); stats.sendNs += process.hrtime.bigint() - a; };
    sock.close = (c, r) => { sock.closed = true; sock.code = c; sock.reason = r; toClient(2, () => { try { ws.close(c || 1000, r || ''); } catch (e) {} }); };      // (after anything sent before it, as a real close does)
    if (link) links.track(link.key, { dead: false, cut(server) { this.dead = true; if (server === 'hang') { silent = true; return; } if (server === 'silent') { silent = true; try { ws.terminate(); } catch (e) {} return; } try { ws.terminate(); } catch (e) {} } });
    ws.on('message', (d) => { stats.in++; { const now = Date.now(); if (now - heard > 10000) note(who, now - heard); heard = now; } const m = d.toString(); stats.bytesIn += m.length; const t = typeOf(m), e = stats.byType[t] || (stats.byType[t] = [0, 0]); e[0]++; e[1] += m.length;
      toRoom(m.length, () => { if (sock.closed || silent) return; const s0 = stats.sendNs, a = process.hrtime.bigint(); R.room.webSocketMessage(sock, m); const ns = process.hrtime.bigint() - a - (stats.sendNs - s0); stats.ns += ns; if (ns > stats.maxNs) stats.maxNs = ns; }); });
    note(who, 'on the line: ' + decodeURIComponent((req.url.match(/name=([^&]*)/) || [])[1] || '')); ws.on('close', () => { if (Date.now() - heard > 10000) note(who, Date.now() - heard); note(who, `line closed (${sock.closed ? 'by the room: ' + (sock.reason || sock.code || '') : 'from the player\'s end'})`); });
    ws.on('close', () => { if (silent) return; if (!sock.closed) { sock.closed = true; stats.closes++; R.room.webSocketClose(sock, 1000, '', true); } });
  });
  await new Promise(r => server.listen(port, r));
  const url = 'ws://localhost:' + server.address().port;
  return { url, stats, links, rooms, lab: (key) => url + '/lab/' + key,
    close: () => new Promise(r => { for (const c of wss.clients) c.terminate(); wss.close(); server.close(r); }) };
}
