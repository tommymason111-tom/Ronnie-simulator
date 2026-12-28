// Ronnie Simulator multiplayer (a Cloudflare Worker, one Durable Object per room, WebSocket Hibernation API).
// Each game has a room code; everyone in the room connects a WebSocket to the same Durable Object. It:
//   - passes every message on to the others (or to one player, if the message names one with "to")
//   - holds up to 20 players
//   - knows each player by the ID their device keeps (so if you drop out and come back to the same room you're
//     the same player: your name, your score and progress are handed back; kept until the game ends)
//   - keeps track of the host: the first in. If the host leaves, hosting passes to whoever joined next after
//     them (and everyone's told). If the original host comes back they're a normal player; the current host can
//     hand it back
//   - referees grabs: whoever grabs a thing owns it (their game runs its physics and tells everyone); the next
//     person to grab takes it over; if two grab at the same moment, the first to reach the room gets it
//   - answers pings (for the ping display)
// An idle room costs nothing (hibernation); a room nobody's been in for a few hours forgets itself.

const MAX_PLAYERS = 20;
const SAME_TIME_MS = 150;                     // two grabs this close together: the first one wins
const FORGET_AFTER_MS = 4 * 60 * 60 * 1000;   // an empty room forgets its players after this
// nothing at all from a player for this long (the game pings every 2s, even while a map loads): their line is dead without
// a goodbye (a phone off the Wi-Fi, out of battery, in a tunnel) and they're taken out of the room, so nobody waits on a
// frozen body, or a host who isn't there (no snapshots: everyone's game stood still until the dead line timed out, which
// can take a quarter of an hour). Someone who was only away (a phone put in a pocket) is let back in as the same player
// the moment they're back
const SILENT_MS = 60000;
// what one player may send each second before the room stops passing it on (token buckets, so bursts are fine). Far above
// what a game sends (a host in a full room: about 70 messages and 60KB a second; a song or video handed to one player is
// more, so messages to one player have their own, bigger allowance); far below what would swamp everyone else's phones
// (a message to everyone is sent on 11 times)
const RATE = { n: 300, nBurst: 600, all: 512 * 1024, allBurst: 2 * 1024 * 1024, one: 4 * 1024 * 1024, oneBurst: 8 * 1024 * 1024 };
const SERVER_ONLY = /"t":"(?:welcome|join|leave|host|pong|own|refused|bye)"/;      // (only the room says these: never passed on from a player)
const MAX_SAVES = 48;                         // players' saved progress kept per room (the oldest who aren't here go first)
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
const clean = (s, n) => String(s || '').replace(/[^\w '!-]/g, '').slice(0, n);
// a player's saved progress: a few numbers (how big, what they ate), nothing else
const saveOf = (d) => { if (!d || typeof d !== 'object' || Array.isArray(d)) return null; const o = {}; let n = 0; for (const k of Object.keys(d)) { if (n >= 12) break; const v = d[k]; if (typeof v === 'number' && Number.isFinite(v)) { o[clean(k, 12)] = Math.round(v * 100) / 100; n++; } } return o; };
const toOf = (msg) => { const k = msg.indexOf('"to":"'); return k > 0 && k < 40 ? msg.slice(k + 6, msg.indexOf('"', k + 6)) : null; };

export class Room {
  constructor(state, env) {
    this.state = state; this.env = env; this.owners = new Map();       // (who owns what: in memory; a room that's in use never hibernates)
    this.att = new Map(); this.seen = new Map(); this.rl = new Map(); this.peers = null; this.sweptAt = 0;
    this.state.blockConcurrencyWhile(async () => { this.meta = (await this.state.storage.get('meta')) || { seq: 0, host: null, orig: null, saves: {} }; });
  }
  save() { clearTimeout(this.saveT); this.saveT = null; return this.state.storage.put('meta', this.meta); }
  // (progress comes in every 2s from everyone: written once for all of them, and without holding up the room's messages:
  // a write the room waits on holds back everything it sends until the write's done, and twelve players saving every 2s
  // was six of those a second. Losing the last 2s of someone's progress, if the server fell over, doesn't matter)
  saveSoon() { if (!this.saveT) this.saveT = setTimeout(() => { this.saveT = null; this.state.storage.put('meta', this.meta, { allowUnconfirmed: true }).catch(() => {}); }, 2000); }
  // each player's details (their attachment), kept in memory: reading every one back off its socket for every message
  // passed on was most of the room's work. After the room's been asleep (hibernation) it's read back once
  att0(w) { let a = this.att.get(w); if (a === undefined) { a = w.deserializeAttachment() || null; this.att.set(w, a); } return a; }
  setAtt(w, a) { w.serializeAttachment(a); this.att.set(w, a); this.peers = null; }
  live() { if (!this.peers) this.peers = this.state.getWebSockets().map(w => [w, this.att0(w)]).filter(([, a]) => a && !a.gone); return this.peers; }
  forget(w) { if (this.att.size > 4 * MAX_PLAYERS + 16) this.att.clear(); this.att.set(w, null); this.seen.delete(w); this.rl.delete(w); this.peers = null; }      // (null: gone, even if the runtime still lists it for a moment)
  send(w, m) { try { w.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch (e) {} }
  all(m, except) { const s = JSON.stringify(m); for (const [w] of this.live()) if (w !== except) this.send(w, s); }
  // turned away at the door, with the reason (a socket that's opened, told, and closed: the game can say why, where a
  // refused connection only looks like no internet)
  refuse(why) { const [c, s] = Object.values(new WebSocketPair()); s.accept(); s.send(JSON.stringify({ t: 'refused', why, max: MAX_PLAYERS })); s.close(4003, why); return new Response(null, { status: 101, webSocket: c }); }

  async fetch(req) {
    if (new URL(req.url).pathname.startsWith('/crash')) return crashLog(this, req);      // (one special "room" keeps the crash reports)
    if (/^\/(lb|rank)$/.test(new URL(req.url).pathname)) return leaderboard(this, req);      // (and another keeps the leaderboards)
    if (new URL(req.url).pathname === '/fr') return friendsApi(this, req);      // (and another keeps everyone's friends)
    if (new URL(req.url).pathname === '/locks') return locksApi(this, req);      // (and another the games locked for everyone)
    if (new URL(req.url).pathname === '/who-is') return json({ id: (await this.state.storage.get('n:' + (new URL(req.url).searchParams.get('u') || '').toLowerCase())) || '' });      // (whose username that is, for the leaderboards: only ever from their room)
    if (new URL(req.url).pathname === '/stats-in') return statsIn(this, req);      // (a room's game, for the friends room's PLAYER STATS: only ever from a room, below)
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426, headers: cors });
    const url = new URL(req.url), name = clean(url.searchParams.get('name'), 16) || 'Ronnie';
    const pid = (url.searchParams.get('pid') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    const cn = clean(url.searchParams.get('c'), 12);      // (this try's own mark, from the game: told to the line it replaces)
    this.sweep(Date.now());      // (anyone whose line died without a goodbye isn't holding a place)
    let peers = this.live();
    // the same player again (their phone dropped out and came back, or they reloaded): the old connection goes quietly.
    // ('replaced': a game still holding it is the same player open somewhere else, another tab or device, and stops there
    // instead of taking it back: the two kept knocking each other out of the room for ever)
    for (const [w, a] of peers) if (a.id === pid) { a.gone = true; this.setAtt(w, a); this.send(w, { t: 'bye', why: 'replaced', by: cn }); try { w.close(4001, 'replaced'); } catch (e) {} this.forget(w); }      // (told first: a close can take a while to arrive)
    peers = this.live();
    if (peers.length >= MAX_PLAYERS) return this.refuse('full');
    const M = this.meta, back = M.saves[pid];
    { const rm = url.pathname.match(/^\/room\/([A-Z0-9]{4,8})$/i); if (rm) M.code = rm[1].toUpperCase(); }      // (its own code, for PLAYER STATS: saved with the rest)
    // the host: the first one in, if nobody holds it (or whoever held it has gone)
    // (the host coming straight back on a new line, after a blip, stays the host)
    if (M.host !== pid && (!M.host || !peers.some(([, a]) => a.id === M.host))) { if (!peers.length) { M.host = pid; if (!M.orig) M.orig = pid; } else if (!peers.some(([, a]) => a.id === M.host)) M.host = this.successor(peers, null); }
    const joined = back && back.joined ? back.joined : ++M.seq;
    M.saves[pid] = { ...(back || {}), name, joined, seen: Date.now() };
    this.trimSaves(pid);
    await this.state.storage.deleteAlarm();
    await this.save();
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    this.setAtt(server, { id: pid, name, joined }); this.seen.set(server, Date.now());
    const hostName = (M.saves[M.host] || {}).name || '';
    this.send(server, { t: 'welcome', id: pid, host: M.host === pid, hostId: M.host, hostName, orig: M.orig, back: !!back, saved: back ? back.d || null : null, max: MAX_PLAYERS, stats: 1, fives: 1, salad: 1, gungame: 1,
      players: peers.map(([, a]) => ({ id: a.id, name: a.name, host: a.id === M.host, char: (M.saves[a.id] || {}).char || null })) });
    for (const [w] of peers) this.send(w, { t: 'join', id: pid, name, back: !!back });
    return new Response(null, { status: 101, webSocket: client });
  }
  // (saved progress for everyone who's ever been in: capped, the longest gone first; never anyone who's here)
  trimSaves(keep) {
    const S = this.meta.saves, ids = Object.keys(S); if (ids.length <= MAX_SAVES) return;
    const here = new Set(this.live().map(([, a]) => a.id)); here.add(keep);
    for (const id of ids.filter(i => !here.has(i)).sort((a, b) => (S[a].seen || 0) - (S[b].seen || 0)).slice(0, ids.length - MAX_SAVES)) delete S[id];
  }
  // whoever joined next after the one leaving (by when they first joined); if nobody did, the longest-standing
  successor(peers, leaving) {
    const list = peers.map(([, a]) => a).filter(a => !leaving || a.id !== leaving.id).sort((a, b) => a.joined - b.joined);
    if (!list.length) return null;
    if (leaving) { const after = list.find(a => a.joined > leaving.joined); if (after) return after.id; }
    return list[0].id;
  }
  // a player's allowance (see RATE): false if this message is over it, and isn't passed on
  allow(ws, len, to) {
    const now = Date.now(); let r = this.rl.get(ws);
    if (!r) { r = { t: now, n: RATE.nBurst, a: RATE.allBurst, o: RATE.oneBurst }; this.rl.set(ws, r); }
    const dt = (now - r.t) / 1000; r.t = now;
    r.n = Math.min(RATE.nBurst, r.n + dt * RATE.n); r.a = Math.min(RATE.allBurst, r.a + dt * RATE.all); r.o = Math.min(RATE.oneBurst, r.o + dt * RATE.one);
    if (r.n < 1) return false;
    if (to) { if (r.o < len) return false; r.o -= len; } else { if (r.a < len) return false; r.a -= len; }
    r.n -= 1; return true;
  }
  // anyone silent for SILENT_MS is taken out (checked as messages come in, so in any room with someone still talking)
  sweep(now) {
    this.sweptAt = now;
    for (const [w, a] of this.live()) { const t = this.seen.get(w); if (t === undefined) { this.seen.set(w, now); continue; }      // (unknown since the room woke up: from now)
      if (now - t > SILENT_MS) { this.send(w, { t: 'bye', why: 'silent' }); this.left(w, 'silent').catch(() => {}); try { w.close(4000, 'silent'); } catch (e) {} } }      // (if they're there after all, the game comes straight back in)
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 60000 || msg.charCodeAt(0) !== 123) return;   // JSON objects only
    const me = this.att0(ws); if (!me || me.gone) return;
    const now = Date.now(); this.seen.set(ws, now); if (now - this.sweptAt > 5000) this.sweep(now);
    // the room's own messages
    if (msg.startsWith('{"t":"ping"')) { this.send(ws, '{"t":"pong"' + msg.slice(11)); return; }
    const to = toOf(msg);
    if (!this.allow(ws, msg.length, to)) { me.dropped = (me.dropped || 0) + 1; return; }
    if (msg.startsWith('{"t":"grab"') || msg.startsWith('{"t":"rel"') || msg.startsWith('{"t":"save"') || msg.startsWith('{"t":"giveHost"') || msg.startsWith('{"t":"endGame"')) {
      let m; try { m = JSON.parse(msg); } catch (e) { return; }
      const M = this.meta;
      if (m.t === 'grab') {          // the room decides who has it
        const nid = m.nid | 0, cur = this.owners.get(nid);
        const win = cur && cur.id !== me.id && now - cur.at < SAME_TIME_MS ? cur.id : me.id;
        if (win === me.id) this.owners.set(nid, { id: me.id, at: now });
        this.all({ t: 'own', nid, id: win, f: me.id });
        return;
      }
      if (m.t === 'rel') { const cur = this.owners.get(m.nid | 0); if (cur && cur.id === me.id) this.owners.delete(m.nid | 0); this.relay(ws, me, msg, to); return; }
      if (m.t === 'save') { const s = M.saves[me.id] || (M.saves[me.id] = { name: me.name, joined: me.joined }); s.d = saveOf(m.d); if (m.c) s.char = clean(m.c, 20); s.seen = now; this.trimSaves(me.id); this.saveSoon(); return; }
      if (m.t === 'giveHost') { if (M.host !== me.id) return; const to2 = this.live().find(([, a]) => a.id === m.to); if (!to2) return;
        M.host = m.to; await this.save(); this.all({ t: 'host', id: m.to, name: to2[1].name, why: 'given', from: me.id }); return; }
      if (m.t === 'endGame') { if (M.host !== me.id) return; for (const k in M.saves) delete M.saves[k].d; await this.save(); this.relay(ws, me, msg, to); return; }
    }
    if (msg.startsWith('{"t":"stats"')) { this.stats(me, msg).catch(() => {}); return; }      // (for the server only: never passed on)
    this.relay(ws, me, msg, to);
  }
  // a game's over: what everyone did, from the host's game (js/stats.js), for PLAYER STATS. Only the host may say it, once a
  // game (STAT_ROOM_MS apart); only about players in the room right now (two people at least); each number cut to what one
  // game can hold (STAT_CAP). The friends room then checks each player's own signed-in game says it's here (statsIn)
  async stats(me, msg) {
    const M = this.meta, now = Date.now(), env = this.env; if (M.host !== me.id || !M.code || !env || !env.ROOMS) return;
    let m; try { m = JSON.parse(msg); } catch (e) { return; }
    const cap = m && typeof m.mode === 'string' && Object.prototype.hasOwnProperty.call(STAT_CAP, m.mode) ? STAT_CAP[m.mode] : null;
    if (!cap || typeof m.m !== 'string' || !/^[\w-]{4,40}$/.test(m.m) || !Array.isArray(m.rows) || now - (this.statsAt || 0) < STAT_ROOM_MS) return;
    const live = new Set(this.live().map(([, a]) => a.id)); if (live.size < 2) return;
    const ids = new Set(), fcs = new Set(), rows = [];
    for (const r of m.rows.slice(0, MAX_PLAYERS)) {
      if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !live.has(r.id) || ids.has(r.id) || typeof r.fc !== 'string' || !FR_RE.test(r.fc) || fcs.has(r.fc)) continue;
      ids.add(r.id); fcs.add(r.fc); const o = { id: r.id, fc: r.fc, w: r.w ? 1 : 0 };
      for (const k of Object.keys(cap)) { const v = Number(r[k]); if (Number.isFinite(v) && v > 0) o[k] = Math.min(Math.round(v), cap[k]); }
      rows.push(o);
    }
    if (!rows.length) return;
    this.statsAt = now;
    await env.ROOMS.get(env.ROOMS.idFromName('__friends__')).fetch(new Request('https://stats/stats-in', { method: 'POST', body: JSON.stringify({ mode: m.mode, room: M.code, rows }) }));
  }
  relay(ws, me, msg, to) {
    if (SERVER_ONLY.test(msg)) { me.dropped = (me.dropped || 0) + 1; return; }      // (a player passing itself off as the room: "you're the host now", "X left")
    const out = '{"f":"' + me.id + '",' + msg.slice(1);
    for (const [w, a] of this.live()) { if (w === ws) continue; if (to && a.id !== to) continue; this.send(w, out); }
  }

  async webSocketClose(ws) { await this.left(ws); }
  async webSocketError(ws) { await this.left(ws); }
  async left(ws, why) {
    const me = this.att0(ws); if (!me || me.gone) { this.forget(ws); return; }
    me.gone = true; try { this.setAtt(ws, me); } catch (e) {} this.forget(ws);
    const rest = this.live().filter(([w]) => w !== ws), M = this.meta;
    for (const [nid, o] of this.owners) if (o.id === me.id) this.owners.delete(nid);
    for (const [w] of rest) this.send(w, why ? { t: 'leave', id: me.id, why } : { t: 'leave', id: me.id });
    if (M.host === me.id && rest.length) {           // the host's gone: whoever joined next after them takes over
      M.host = this.successor(rest, me); const nm = rest.find(([, a]) => a.id === M.host)[1].name;
      for (const [w] of rest) this.send(w, { t: 'host', id: M.host, name: nm, why: 'left', from: me.id });
    }
    if (M.saves[me.id]) M.saves[me.id].seen = Date.now();
    await this.save();
    if (!rest.length) await this.state.storage.setAlarm(Date.now() + FORGET_AFTER_MS);
    try { ws.close(1000, 'bye'); } catch (e) {}
  }
  async alarm() { if (!this.live().length) { await this.state.storage.deleteAll(); this.meta = { seq: 0, host: null, orig: null, saves: {} }; } }
}

// ---- real voices (ElevenLabs) for typed chat and any line without a pre-made clip: GET /tts?v=<character>&t=<text>
// The key is a Worker secret (ELEVENLABS_KEY), never in the game. Each line is made once and then served from the
// cache for everyone (a whole lobby hearing one message costs one request). Short lines only, a few a minute per person.
const VOICES = { tommy: 'aAMpOb3QMsx7SxE7WkuG' };      // (ElevenLabs voice ids: not secret)
const TTS_MAX = 160, perIP = new Map();
async function tts(req, env, ctx, url) {
  const v = url.searchParams.get('v') || '', t = (url.searchParams.get('t') || '').replace(/\s+/g, ' ').trim().slice(0, TTS_MAX);
  const voice = VOICES[v]; if (!voice || voice.startsWith('__') || !t) return new Response('no such voice', { status: 404, headers: cors });
  if (!env.ELEVENLABS_KEY) return new Response('voices not set up', { status: 503, headers: cors });
  const dig = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v + '|' + t)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  const key = new Request('https://tts.ronnie-sim.cache/' + v + '/' + dig), cache = caches.default;
  const hit = await cache.match(key); if (hit) return new Response(hit.body, { headers: { ...cors, 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=86400' } });
  const ip = req.headers.get('CF-Connecting-IP') || '?', now = Date.now(), rec = (perIP.get(ip) || []).filter(x => now - x < 60000);
  if (rec.length >= 12) return new Response('slow down', { status: 429, headers: cors }); rec.push(now); perIP.set(ip, rec); if (perIP.size > 5000) perIP.clear();
  const up = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, { method: 'POST',
    headers: { 'xi-api-key': env.ELEVENLABS_KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text: t, model_id: 'eleven_flash_v2_5', voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3 } }) });
  if (!up.ok) return new Response('voice failed', { status: 502, headers: cors });
  const audio = await up.arrayBuffer();
  ctx.waitUntil(cache.put(key, new Response(audio, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=2592000' } })));
  return new Response(audio, { headers: { ...cors, 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=86400' } });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (url.pathname === '/tts' && req.method === 'GET') return tts(req, env, ctx, url);
    if ((url.pathname === '/crash' && req.method === 'POST') || (url.pathname === '/crashes' && req.method === 'GET')) {
      const fwd = new Request(req, { headers: new Headers({ 'x-ip': req.headers.get('cf-connecting-ip') || '', 'x-key-ok': env.CRASH_KEY && (url.searchParams.get('k') === env.CRASH_KEY || req.headers.get('x-crash-key') === env.CRASH_KEY) ? '1' : '' }) });
      return env.ROOMS.get(env.ROOMS.idFromName('__crashlog__')).fetch(fwd);
    }
    if ((url.pathname === '/lb' || url.pathname === '/rank') && req.method === 'OPTIONS') return new Response('', { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' } });
    if ((url.pathname === '/lb' && (req.method === 'GET' || req.method === 'POST')) || (url.pathname === '/rank' && req.method === 'POST')) {
      const fwd = new Request(req, { headers: new Headers({ 'x-ip': req.headers.get('cf-connecting-ip') || '', 'content-type': 'application/json' }) });
      return env.ROOMS.get(env.ROOMS.idFromName('__leaderboard__')).fetch(fwd);
    }
    if (url.pathname === '/fr' && req.method === 'POST') {
      const fwd = new Request(req, { headers: new Headers({ 'x-ip': req.headers.get('cf-connecting-ip') || '', 'content-type': 'application/json' }) });
      return env.ROOMS.get(env.ROOMS.idFromName('__friends__')).fetch(fwd);
    }
    // MODE LOCKS (the game's menu.js RSLocks): GET is the list for everyone; POST sets it, with the developer key (the
    // Worker secret DEV_LOCK_KEY; no secret set = nobody can change it)
    if (url.pathname === '/locks' && (req.method === 'GET' || req.method === 'POST')) {
      const stub = env.ROOMS.get(env.ROOMS.idFromName('__locks__'));
      if (req.method === 'GET') return stub.fetch(new Request('https://locks/locks'));
      let b = null; try { b = await req.json(); } catch (e) {}
      if (!env.DEV_LOCK_KEY || !b || typeof b.key !== 'string' || b.key !== env.DEV_LOCK_KEY) return new Response(JSON.stringify({ error: 'wrong key' }), { status: 403, headers: { ...cors, 'content-type': 'application/json' } });
      return stub.fetch(new Request('https://locks/locks', { method: 'POST', body: JSON.stringify({ locked: b.locked }) }));
    }
    const m = url.pathname.match(/^\/room\/([A-Z0-9]{4,8})$/i);
    if (m) return env.ROOMS.get(env.ROOMS.idFromName(m[1].toUpperCase()), { locationHint: 'weur' }).fetch(req);   // every player is in the UK: rooms live in Western Europe
    return new Response('Ronnie Simulator multiplayer: OK (up to ' + MAX_PLAYERS + ' players a room)', { headers: { ...cors, 'content-type': 'text/plain' } });
  },
};

// ---- CRASH REPORTS (js/crash.js sends them). Kept in one special room: each different problem is a group (counted by
// version, device, browser, place and mode, with the last few times it happened); and every session says hello once, so
// the share of sessions with no problems can be worked out for each version and device. Nothing personal is sent.
// See them at /crashes?k=<CRASH_KEY> (a Worker secret the owner sets; without it the page is locked).
const CRASH_KINDS = ['start', 'error', 'promise', 'frame', 'caught', 'context', 'hang', 'killed'];
const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const word = (x, n = 24) => String(x == null ? '' : x).replace(/[^\w .:<>/()'#,-]/g, '').slice(0, n);
const bump = (o, k) => { k = word(k, 24) || '?'; o[k] = (o[k] || 0) + 1; return o; };
async function crashLog(room, req) {
  const st = room.state.storage, url = new URL(req.url);
  if (url.pathname === '/crashes') {
    if (req.headers.get('x-key-ok') !== '1') return new Response('locked: add ?k= with the CRASH_KEY secret (set it on the Worker first)', { status: 403, headers: cors });
    const sess = (await st.get('sess')) || {}, bad = (await st.get('bad')) || {}, groups = [...(await st.list({ prefix: 'g:' })).values()].sort((a, b) => b.n - a.n);
    if (url.searchParams.get('json')) return new Response(JSON.stringify({ sessions: sess, crashedSessions: bad, groups }, null, 1), { headers: { ...cors, 'content-type': 'application/json' } });
    const esc = (t) => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const top = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${esc(k)} ${n}`).join(', ');
    let rate = '';
    for (const v of Object.keys(sess).sort().reverse().slice(0, 6)) for (const d of Object.keys(sess[v])) { const n = sess[v][d], b = (bad[v] && bad[v][d]) || 0; rate += `<tr><td>${esc(v)}</td><td>${esc(d)}</td><td>${n}</td><td>${b}</td><td>${n ? Math.round(100 * (1 - Math.min(n, b) / n)) : '-'}%</td></tr>`; }
    const rows = groups.slice(0, 150).map(g => `<tr><td>${g.n}</td><td>${esc(g.k)}</td><td><b>${esc(g.m)}</b><br><small>${esc(g.s)}</small></td><td>${top(g.v)}</td><td>${top(g.d)}<br><small>${top(g.b)}</small></td><td>${top(g.p)}<br><small>${top(g.md)}</small></td><td>${g.vr || 0}</td><td><small>${new Date(g.last).toISOString().slice(0, 16)}</small></td></tr>`).join('');
    return new Response(`<!doctype html><meta name=viewport content="width=device-width"><title>Ronnie Simulator crashes</title><style>body{font:14px system-ui;margin:12px}table{border-collapse:collapse;margin-bottom:24px}td,th{border:1px solid #ccc;padding:4px 6px;vertical-align:top;text-align:left}</style>
<h2>Sessions with no problems</h2><table><tr><th>version</th><th>device</th><th>sessions</th><th>with a problem</th><th>problem-free</th></tr>${rate}</table>
<h2>Problems (most common first)</h2><table><tr><th>times</th><th>kind</th><th>error / where</th><th>versions</th><th>devices / browsers</th><th>places / modes</th><th>in VR</th><th>last</th></tr>${rows}</table>`, { headers: { ...cors, 'content-type': 'text/html; charset=utf-8' } });
  }
  // a report: limited to 30 a minute from one address, a few KB, known kinds only
  const ip = req.headers.get('x-ip') || '?', now = Date.now(), rl = room.rl || (room.rl = new Map()), r = rl.get(ip) || { t: now, n: 0 };
  if (now - r.t > 60000) { r.t = now; r.n = 0; } r.n++; rl.set(ip, r); if (rl.size > 5000) rl.clear();
  if (r.n > 30) return new Response('slow down', { status: 429, headers: cors });
  let b; try { const txt = await req.text(); if (txt.length > 4000) throw 0; b = JSON.parse(txt); } catch (e) { return new Response('bad', { status: 400, headers: cors }); }
  if (!b || !CRASH_KINDS.includes(b.k)) return new Response('bad', { status: 400, headers: cors });
  const v = word(b.v, 16) || '?', d = word(b.d, 16) || '?';
  if (b.k === 'start') { const sess = (await st.get('sess')) || {}; (sess[v] || (sess[v] = {}))[d] = (sess[v][d] || 0) + 1; await st.put('sess', sess); return new Response('ok', { headers: cors }); }
  if (b.f) { const bad = (await st.get('bad')) || {}; (bad[v] || (bad[v] = {}))[d] = (bad[v][d] || 0) + 1; await st.put('bad', bad); }      // (the first problem in that session)
  const m = word(b.m, 220), s = word(b.s, 300), key = 'g:' + fnv(b.k + '|' + m + '|' + s.split(' < ')[0]);
  const g = (await st.get(key)) || { k: b.k, m, s, n: 0, first: now, v: {}, d: {}, b: {}, p: {}, md: {}, vr: 0, ex: [] };
  if (!g.n) { const count = (await st.get('ngroups')) || 0; if (count >= 400) return new Response('full', { status: 507, headers: cors }); await st.put('ngroups', count + 1); }
  g.n++; g.last = now; bump(g.v, v); bump(g.d, d); bump(g.b, b.b); bump(g.p, b.p || '-'); bump(g.md, b.md || '-'); if (b.vr) g.vr++;
  g.ex.unshift({ at: now, v, d, p: word(b.p, 16), md: word(b.md, 16), vr: !!b.vr, mp: +b.mp || 0, t: +b.t || 0, mem: +b.mem || null, where: word(b.where, 24) }); g.ex.length = Math.min(g.ex.length, 5);
  await st.put(key, g);
  return new Response('ok', { headers: cors });
}

// ---- LEADERBOARDS (js/leaderboard.js). Kept in one special room. Personal bests per board (each device's best, with the
// name and character it played as), and RANKED eat-off ratings (Elo, every player against every other in a match).
// Nothing personal: a device id the game made up, a nickname, a character. Scores are sanity-checked, sends limited.
// Somebody with a USERNAME is on them by their account (its id, small letters, as the pid), so it's one row whichever device
// they're on. Their rows from before, by device, are brought over (lbMove, /lb { move: 1, pid, was: the device's }): moved if
// that row has their own name on it, copied (the old one stays) if its name is nobody's, left alone if it's somebody else's.
const BOARDS = { eatoff: 6000, sweep: 200000, runpub1: 5000, runpub: 5000, runpub3: 5000 };
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...cors, 'content-type': 'application/json' } });
const pidOk = (p) => typeof p === 'string' && /^[a-z0-9]{6,12}$/.test(p);
async function leaderboard(room, req) {
  const st = room.state.storage, url = new URL(req.url), now = Date.now();
  if (req.method === 'GET') {
    const b = url.searchParams.get('b') || 'eatoff', me = url.searchParams.get('pid') || '';
    let rows;
    if (b === 'ranked') { const r = (await st.get('r')) || {}; rows = Object.entries(r).filter(([, v]) => v.g >= 1).map(([pid, v]) => ({ pid, n: v.n, c: v.c, s: Math.round(v.r), g: v.g, w: v.w })); }
    else if (BOARDS[b]) { const o = (await st.get('b:' + b)) || {}; rows = Object.entries(o).map(([pid, v]) => ({ pid, n: v.n, c: v.c, s: v.s, t: v.t })); }
    else return json({ error: 'no such board' }, 404);
    rows.sort((x, y) => y.s - x.s); const i = rows.findIndex(x => x.pid === me);
    return json({ b, top: rows.slice(0, 25).map((x, k) => ({ ...x, pid: undefined, me: x.pid === me || undefined, rank: k + 1 })), me: i >= 0 ? { rank: i + 1, s: rows[i].s } : null, n: rows.length });
  }
  const ip = req.headers.get('x-ip') || '?', rl = room.rl || (room.rl = new Map()), r = rl.get(ip) || { t: now, n: 0 };
  if (now - r.t > 60000) { r.t = now; r.n = 0; } r.n++; rl.set(ip, r); if (rl.size > 5000) rl.clear();
  if (r.n > 20) return json({ error: 'slow down' }, 429);
  let b; try { const txt = await req.text(); if (txt.length > 4000) throw 0; b = JSON.parse(txt); } catch (e) { return json({ error: 'bad' }, 400); }
  if (url.pathname === '/lb' && b && b.move) { if (!/^[a-hj-np-z2-9]{6}$/.test(b.pid || '') || !pidOk(b.was) || b.was === b.pid) return json({ error: 'bad' }, 400); return json({ ok: 1, moved: await lbMove(room, b.pid, b.was, clean(b.n, 16), clean(b.c, 12)) }); }
  if (url.pathname === '/lb') {
    const max = BOARDS[b && b.b], s2 = Math.round(+(b && b.s)); if (!max || !pidOk(b.pid) || !Number.isFinite(s2) || s2 < 0 || s2 > max) return json({ error: 'bad' }, 400);
    const key = 'b:' + b.b, o = (await st.get(key)) || {}, old = o[b.pid], best = !old || s2 > old.s;
    if (best) { o[b.pid] = { n: clean(b.n, 16) || 'Ronnie', c: clean(b.c, 12) || 'ronnie', s: s2, t: now };
      const ks = Object.keys(o); if (ks.length > 3000) { ks.sort((x, y) => o[x].s - o[y].s); for (const k of ks.slice(0, ks.length - 3000)) delete o[k]; } await st.put(key, o); }
    const rank = 1 + Object.values(o).filter(v => v.s > (best ? s2 : old.s)).length;
    return json({ ok: 1, best, rank, s: best ? s2 : old.s });
  }
  // a ranked match: 2-12 different players, each with their score; the same match sent twice (everyone's game sends it)
  // counts once
  const rows = Array.isArray(b && b.rows) ? b.rows.filter(x => x && pidOk(x.pid) && Number.isFinite(+x.s) && +x.s >= 0 && +x.s <= BOARDS.eatoff) : [];
  if (rows.length < 2 || rows.length > 20 || new Set(rows.map(x => x.pid)).size !== rows.length) return json({ error: 'bad' }, 400);
  const mid = 'm:' + clean(String(b.match || ''), 40); const seen = mid.length > 3 ? await st.get(mid) : null; if (seen) return json(seen);
  const R = (await st.get('r')) || {}, K = 32 / (rows.length - 1);
  const cur = rows.map(x => ({ pid: x.pid, s: +x.s, n: clean(x.n, 16) || 'Ronnie', c: clean(x.c, 12) || 'ronnie', r0: R[x.pid] ? R[x.pid].r : 1000 }));
  for (const a of cur) { a.d = 0; for (const o of cur) { if (o === a) continue; const exp = 1 / (1 + Math.pow(10, (o.r0 - a.r0) / 400)), res = a.s > o.s ? 1 : a.s === o.s ? 0.5 : 0; a.d += K * (res - exp); } }
  const top = Math.max(...cur.map(x => x.s));
  for (const a of cur) { const v = R[a.pid] || { r: 1000, g: 0, w: 0 }; v.r = a.r0 + a.d; v.g++; if (a.s === top) v.w++; v.n = a.n; v.c = a.c; R[a.pid] = v; }
  await st.put('r', R);
  const out = { ok: 1, rows: cur.sort((x, y) => y.s - x.s).map((a, i) => ({ pid: a.pid, n: a.n, c: a.c, s: a.s, place: i + 1, r: Math.round(a.r0 + a.d), d: Math.round(a.d) })) };
  if (mid.length > 3) await st.put(mid, out);
  return json(out);
}

async function lbMove(room, id, was, n, c) {
  const st = room.state.storage, own = new Map(); let k = 0;
  const whose = async (name) => { const lo = String(name || '').toLowerCase(); if (!UN_RE.test(lo)) return ''; if (!own.has(lo)) { let o = ''; try { const r = await room.env.ROOMS.get(room.env.ROOMS.idFromName('__friends__')).fetch(new Request('https://who/who-is?u=' + lo)); o = JSON.parse(await r.text()).id || ''; } catch (e) { return '?'; } own.set(lo, o.toLowerCase()); } return own.get(lo); };
  if ((await whose(n)) !== id) return 0;      // (only for the account whose name it is)
  for (const b of Object.keys(BOARDS)) { const row = ((await st.get('b:' + b)) || {})[was]; if (!row) continue; const w = await whose(row.n); if (w && w !== id) continue;
    const o = (await st.get('b:' + b)) || {}, me = o[id]; if (!me || row.s > me.s) { o[id] = { n, c: c || row.c, s: row.s, t: row.t }; k++; } if (w) delete o[was]; await st.put('b:' + b, o); }
  const row = ((await st.get('r')) || {})[was]; if (row) { const w = await whose(row.n); if (!w || w === id) { const R = (await st.get('r')) || {}, me = R[id];
    if (!me) { R[id] = { ...row, n, c: c || row.c }; k++; } else if (w) { R[id] = { r: row.g > me.g ? row.r : me.r, g: row.g + me.g, w: row.w + me.w, n, c: c || me.c }; k++; } if (w) delete R[was]; await st.put('r', R); } }
  return k;
}

// ---- FRIENDS (js/friends.js). Kept in one special room. No passwords: each device makes up a secret key (rs_fk) and the
// server knows it only by its hash. THE USERNAME IS ALL IT TAKES TO SIGN IN (the owner, 2026-12-24: it's a joke game, no PIN
// and no backup code): whoever types a name that's there already is that person, on any device, with everything that's theirs
// (friends, picture, stats, scores, trophies, camos), and both devices carry on. The device gets a new key of its own for it
// (nk); no key that's in use is ever pointed anywhere else, so every old key and RSF- backup still opens what it always did.
// A device that's just signed in can't change that name for a day (j:<key>), so nobody's wiped by typing their name.
// Behind a key sits an id (6 letters, never shown) and what people see: a USERNAME (3-16
// letters, numbers and _, unique whatever the case, no rude words, changed at most once a day so nobody can swap names to
// pass as someone else) and a PICTURE (one of the squad's ink faces, or their own photo: a ~128px webp/jpeg, 20KB at most).
// POST /fr { a: action, k: key, ... }:
//   hb       the heartbeat (every ~15s while the game's open): your character and what you're doing (menu / room / game, the
//            room code if it can be joined, place, mode). Makes your id the first time. Answers with you, your friends' (and
//            ONLY your friends') status, requests in and out, who you've blocked, and your new notifications (invites,
//            "they accepted")
//   check    { u }  is this username free (and allowed)?      name { u }  take it (or change it, once a day). With nk (a new
//            key; check: in: 1) one that's somebody's already answers back: 1 and who they are, and name signs this device in
//            as them, by that key. Without it (a game from before 2.31.490) it's 'taken', as it always was
//   find     { q }  usernames: the exact one, or up to 5 starting with q (3+ letters)
//   face     { f }  a squad face as your picture                setpic { img: data URL }  your own photo (a few an hour)
//   pics     { ids: [...] }  uploaded photos (up to 12)
//   add      { u: username } or { id }  a friend request (or, if they'd already asked you, you're friends)
//   accept / decline / cancel / remove / block / unblock   { id }
//   invite   { id }  "come to my room": only to a friend who's online, while you're in a room; once per 30s each
// Rate limits per address and per player, small bodies (photos aside), every field checked; a blocked player can't ask
// again, invite you or see you. You need a username to add, accept or invite.
const FR_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', FR_RE = /^[A-HJ-NP-Z2-9]{6}$/, UN_RE = /^[A-Za-z0-9_]{3,16}$/;
const FR_ON_MS = 45000, FR_INV_MS = 300000, UN_EVERY_MS = 24 * 3600 * 1000, FR_MAX = { fr: 200, inq: 50, out: 50, bl: 200, inv: 5, nt: 20 };
const FACES = ['aidan', 'aidanw', 'alfie', 'ben', 'chloe', 'connor', 'dylan', 'ethan', 'harry', 'ian', 'joe', 'lewis', 'noah', 'oliver', 'ronnie', 'tommy'];
// a basic rude-word check (after undoing 0->o, 1->i, 3->e and so on); and names that would pass as the game itself
const RUDE = ['fuck', 'fuk', 'shit', 'cunt', 'nigg', 'nigga', 'fag', 'rape', 'rapist', 'nazi', 'hitler', 'wank', 'twat', 'bitch', 'slut', 'whore', 'cock', 'dick', 'pussy', 'porn', 'penis', 'vagina', 'retard', 'paki', 'spastic', 'spaz', 'kike', 'chink', 'tranny', 'nonce', 'pedo', 'paedo', 'cum', 'jizz', 'anal', 'tits', 'boob', 'kkk', 'isis', 'heil'];
const RESERVED = ['admin', 'administrator', 'moderator', 'mod', 'official', 'support', 'system', 'staff', 'developer', 'dev', 'ronniesim', 'ronniesimulator', 'server', 'null', 'undefined', '__proto__', 'constructor', 'prototype'];
const unBad = (u) => { const l = u.toLowerCase(), n = l.replace(/[_]/g, '').replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g');
  if (RESERVED.includes(l) || RESERVED.includes(n)) return "that one's for the staff";
  return RUDE.some(w => n.includes(w) || l.replace(/_/g, '').includes(w)) ? 'pick a friendlier name' : ''; };
const frLimit = (F, key, n, per) => { const now = Date.now(); let r = F.rl.get(key); if (!r || now - r.t > per) { r = { t: now, n: 0 }; F.rl.set(key, r); } if (F.rl.size > 50000) F.rl.clear(); return ++r.n <= n; };
const frDrop = (list, code) => { const i = list.findIndex(x => (x && x.f ? x.f : x) === code); if (i >= 0) list.splice(i, 1); return i >= 0; };
// an uploaded picture: a data URL of a small webp or jpeg, checked by its first bytes, 20KB at most
// a 5-A-SIDE kit, as js/fives/teamkit.js packs it: [name, three colours, pattern, badge's shape, badge's picture]. The top of each is a bit more than there are now, so a newer game's fit
const kitOk = (v) => { if (!Array.isArray(v) || v.length !== 7 || typeof v[0] !== 'string' || !/^[\p{L}\p{N} .,!?'&+/()#:-]{0,16}$/u.test(v[0]) || v.slice(1).some(n => !Number.isInteger(n) || n < 0 || n > 63)) return null; return v.slice(); };
const picOk = (img) => { if (typeof img !== 'string' || img.length > 28000) return null; const m = img.match(/^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/=]+)$/); if (!m) return null;
  let b; try { b = atob(m[2]); } catch (e) { return null; } if (b.length < 64 || b.length > 20480) return null;
  if (m[1] === 'webp' && !(b.slice(0, 4) === 'RIFF' && b.slice(8, 12) === 'WEBP')) return null; if (m[1] === 'jpeg' && !(b.charCodeAt(0) === 0xFF && b.charCodeAt(1) === 0xD8)) return null; return img; };
async function friendsApi(room, req) {
  const st = room.state.storage, now = Date.now(), F = room.fr || (room.fr = { cache: new Map(), pres: new Map(), inv: new Map(), rl: new Map() });
  if (req.method !== 'POST') return json({ error: 'post only' }, 405);
  const ip = req.headers.get('x-ip') || '?';
  if (!frLimit(F, 'ip:' + ip, 150, 60000)) return json({ error: 'slow down' }, 429);
  let b; try { const txt = await req.text(); if (txt.length > 30000) throw 0; b = JSON.parse(txt); if (txt.length > (b && b.a === 'rec' ? 4000 : 1500) && !(b && b.a === 'setpic')) throw 0; } catch (e) { return json({ error: 'bad' }, 400); }
  if (!b || typeof b !== 'object' || Array.isArray(b) || typeof b.a !== 'string' || typeof b.k !== 'string' || !/^[a-z0-9]{20,40}$/.test(b.k)) return json({ error: 'bad' }, 400);
  const get = async (code) => { if (typeof code !== 'string' || !FR_RE.test(code)) return null; if (F.cache.has(code)) return F.cache.get(code);
    const r = (await st.get('u:' + code)) || null; if (r) { if (F.cache.size > 20000) F.cache.clear(); F.cache.set(code, r); } return r; };
  const put = (code, r) => { F.cache.set(code, r); return st.put('u:' + code, r); };
  const hashOf = async (k) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rsfr|' + k)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 32), kh = await hashOf(b.k);
  let code = await st.get('k:' + kh), me = code ? await get(code) : null;
  const str = (v) => typeof v === 'string' ? v : '', ch = clean(str(b.c), 12).toLowerCase(), pid = typeof b.pid === 'string' && /^[a-z0-9]{6,12}$/.test(b.pid) ? b.pid : '';
  if (!me) {      // a new player: only the heartbeat makes an id (and only 30 an hour from one address)
    if (b.a !== 'hb') return json({ error: 'who are you' }, 403);
    if (!frLimit(F, 'new:' + ip, 30, 3600000)) return json({ error: 'slow down' }, 429);
    for (let i = 0; i < 20 && (!code || await get(code)); i++) code = Array.from({ length: 6 }, () => FR_CHARS[(crypto.getRandomValues(new Uint8Array(1))[0]) % FR_CHARS.length]).join('');
    me = { kh, u: '', uAt: 0, c: ch || 'ronnie', pic: '', pid, fr: [], inq: [], out: [], bl: [], nt: [], at: now, seen: now };
    await put(code, me); await st.put('k:' + kh, code);
  }
  if (!me.nt) me.nt = [];
  if (!frLimit(F, 'u:' + kh, 45, 60000) || !frLimit(F, 'acct:' + code, 150, 60000)) return json({ error: 'slow down' }, 429);      // (a device at a time: two on one name don't slow each other down)
  let dirty = false;
  // (their devices, each by its key: what it last said. Who they play as follows whichever changed it last, not every heartbeat
  // of two phones that differ)
  const DV = F.dev || (F.dev = new Map()), devs = DV.get(code) || DV.set(code, new Map()).get(code), dv = devs.get(kh) || devs.set(kh, { at: 0 }).get(kh); if (DV.size > 50000) DV.clear(); if (devs.size > 12) for (const [k, v] of devs) if (k !== kh && now - v.at > FR_ON_MS) devs.delete(k);
  if (ch && ch !== dv.c) { dv.c = ch; if (ch !== me.c) { me.c = ch; dirty = true; } } if (pid && pid !== dv.pid) { dv.pid = pid; if (pid !== me.pid) { me.pid = pid; dirty = true; } }
  if (dv.j === undefined) dv.j = me.dn ? (await st.get('j:' + kh)) || 0 : 0; const joined = dv.j;      // (when this device signed in by name; 0: it's the one that made the account, or has its key)
  const online = (c) => { const p = F.pres.get(c); return p && now - p.at < FR_ON_MS ? p : null; };
  const ok = async (extra) => { if (dirty) await put(code, me); return json({ ok: 1, id: code, ...(extra || {}) }); };
  const face = (r) => r.pic || (FACES.includes(r.c) ? 'ink:' + r.c : 'ink:ronnie');
  const pub = (c, r) => ({ id: c, u: r.u || '', c: r.c, pic: face(r) });
  if (b.a === 'hb') {
    const s = ['menu', 'room', 'game'].includes(b.s) ? b.s : 'menu', rc = typeof b.room === 'string' && /^[A-Z0-9]{4}$/.test(b.room) ? b.room : '';
    Object.assign(dv, { at: now, s: rc ? s : (s === 'game' ? 'game' : 'menu'), room: rc, open: !!(rc && b.open), mode: clean(str(b.mode), 16), place: clean(str(b.place), 16) });
    // (on two devices at once: friends see the one that's most up to something)
    const busy = (d) => (d.s === 'game' ? 1 : 0) + (d.room ? 2 : 0), on = [...devs.values()].filter(d => now - d.at < FR_ON_MS).sort((x, y) => busy(y) - busy(x) || y.at - x.at); F.pres.set(code, { ...on[0], at: now, on });
    if (F.pres.size > 50000) for (const [k, v] of F.pres) if (now - v.at > FR_ON_MS) F.pres.delete(k);
    if (now - (me.seen || 0) > 120000) { me.seen = now; dirty = true; }
    const list = async (codes) => (await Promise.all(codes.map(async (c) => { const r = await get(c); return r ? pub(c, r) : null; }))).filter(Boolean);
    const friends = (await Promise.all(me.fr.map(async (c) => { const r = await get(c); if (!r) return null; const p = online(c);
      return { ...pub(c, r), on: !!p, s: p ? p.s : 'off', mode: p ? p.mode : '', place: p ? p.place : '', room: p && p.open ? p.room : '', seen: p ? now : (r.seen || 0) }; }))).filter(Boolean);
    // (an invite and a notification go to each of their devices once)
    const box = (F.inv.get(code) || []).filter(x => now - x.at < FR_INV_MS && me.fr.includes(x.f)), inv = box.filter(x => !(x.to || (x.to = new Set())).has(kh)).map(({ to, ...x }) => x); for (const x of box) x.to.add(kh); if (box.length) F.inv.set(code, box); else F.inv.delete(code);
    const k8 = kh.slice(0, 8), many = devs.size > 1 || (me.dn || 1) > 1, nt = await Promise.all(me.nt.filter(x => !(x.g || []).includes(k8)).map(async (x) => { const r = await get(x.f); return r ? { k: x.k, at: x.at, ...pub(x.f, r) } : null; }));
    if (me.nt.length) { const n0 = JSON.stringify(me.nt); me.nt = many ? me.nt.filter(x => now - x.at < 3 * 86400000).map(x => ((x.g || []).includes(k8) ? x : { ...x, g: [...(x.g || []), k8].slice(-12) })) : []; if (JSON.stringify(me.nt) !== n0) dirty = true; }
    return ok({ now, rec: 4, kit: 1, in: 1, me: { u: me.u, uAt: me.uAt || 0, pic: face(me), c: me.c, next: me.uAt ? Math.max(me.uAt, joined) + UN_EVERY_MS : 0 }, friends, inq: await list(me.inq.map(x => x.f)), out: await list(me.out), bl: await list(me.bl), inv, nt: nt.filter(Boolean) });
  }
  if (b.a === 'check' || b.a === 'name') {
    const u = str(b.u).trim(), nk = typeof b.nk === 'string' && /^[a-z0-9]{20,40}$/.test(b.nk) && b.nk !== b.k ? b.nk : ''; if (!UN_RE.test(u)) return json({ error: '3 to 16 letters, numbers or _' }, 400);
    const lo = u.toLowerCase(), owner = await st.get('n:' + lo), them = owner && owner !== code ? await get(owner) : null;
    if (them) {      // somebody's been here before
      if (!(b.a === 'name' ? nk : b.in)) return json({ error: 'that name is taken' }, 409);      // (an older game, which doesn't know)
      if (!frLimit(F, (b.a === 'name' ? 'in:' : 'chk:') + code, 30, b.a === 'name' ? 3600000 : 60000) || (b.a === 'name' && !frLimit(F, 'inip:' + ip, 60, 3600000))) return json({ error: 'slow down' }, 429);
      const back = { back: 1, u: them.u, c: them.c, pic: face(them) }; if (b.a === 'check') return ok(back);
      const nh = await hashOf(nk), has = await st.get('k:' + nh); if (has && has !== owner) return json({ error: 'bad' }, 400);      // (a key that's somebody's stays theirs)
      if (!has) { them.dn = (them.dn || 1) + 1; await put(owner, them); await st.put('j:' + nh, now); await st.put('k:' + nh, owner); }
      if (dirty) await put(code, me); return json({ ok: 1, id: owner, ...back });
    }
    const bad = unBad(u); if (bad) return json({ error: bad }, 409);
    if (b.a === 'check') { if (!frLimit(F, 'chk:' + code, 30, 60000)) return json({ error: 'slow down' }, 429); return ok({ free: 1 }); }
    if (me.u && me.u.toLowerCase() !== lo && now - Math.max(me.uAt || 0, joined) < UN_EVERY_MS) return json({ error: joined > (me.uAt || 0) ? 'only just signed in here: change the name tomorrow' : 'you can change your name once a day', next: Math.max(me.uAt || 0, joined) + UN_EVERY_MS }, 429);
    if (me.u && me.u.toLowerCase() !== lo) await st.delete('n:' + me.u.toLowerCase());
    if (!me.u || me.u.toLowerCase() !== lo) me.uAt = now;
    me.u = u; dirty = true; await st.put('n:' + lo, code); return ok({ u });
  }
  if (b.a === 'find') {
    if (!frLimit(F, 'find:' + code, 30, 60000)) return json({ error: 'slow down' }, 429);
    const q = str(b.q).toLowerCase(); if (!/^[a-z0-9_]{3,16}$/.test(q)) return ok({ found: [] });
    const hits = [], exact = await st.get('n:' + q); if (exact) hits.push(exact);
    for (const [, c] of await st.list({ prefix: 'n:' + q, limit: 8 })) { if (hits.length >= 5) break; if (!hits.includes(c)) hits.push(c); }
    const found = []; for (const c of hits) { const r = await get(c); if (!r || c === code || (r.bl || []).includes(code)) continue; found.push(pub(c, r)); }
    return ok({ found });
  }
  // the 5-A-SIDE kit, with the username (js/fives/teamkit.js sync): what this phone has and when it was changed; the newest anybody's phone has said is the one that's kept, and it's sent back
  if (b.a === 'kit') {
    if (!frLimit(F, 'kit:' + code, 60, 3600000)) return json({ error: 'slow down' }, 429);
    if (b.kit !== undefined) { const v = kitOk(b.kit), at = Math.min(Number.isSafeInteger(b.at) && b.at > 0 ? b.at : 1, now); if (!v) return json({ error: 'bad' }, 400); if (at > (me.kitAt || 0)) { me.kit = v; me.kitAt = at; dirty = true; } }
    return ok(me.kit ? { kit: me.kit, at: me.kitAt } : {}); }
  if (b.a === 'face') { const f = str(b.f); if (!FACES.includes(f)) return json({ error: 'bad' }, 400); if (me.pic && me.pic.startsWith('up:')) await st.delete('p:' + code); me.pic = 'ink:' + f; dirty = true; return ok({ pic: me.pic }); }
  if (b.a === 'setpic') {
    const img = picOk(b.img); if (!img) return json({ error: 'that picture is too big or not an image' }, 400);
    if (!frLimit(F, 'pic:' + code, 6, 3600000) || !frLimit(F, 'picip:' + ip, 20, 3600000)) return json({ error: 'slow down: try again later' }, 429);
    const v = ((me.pic || '').startsWith('up:') ? (+me.pic.slice(3) || 0) : 0) + 1;
    await st.put('p:' + code, img); me.pic = 'up:' + v; dirty = true; return ok({ pic: me.pic });
  }
  if (b.a === 'pics') {
    const ids = Array.isArray(b.ids) ? b.ids.filter(x => typeof x === 'string' && FR_RE.test(x)).slice(0, 12) : [];
    const pics = {}; for (const c of ids) { const r = await get(c); if (r && (r.pic || '').startsWith('up:') && !(r.bl || []).includes(code)) { const img = await st.get('p:' + c); if (img) pics[c] = { v: r.pic, img }; } }
    return ok({ pics });
  }
  // PLAYER STATS (below): a board, top 20 and where you are on it; or anyone's page (by id or username; yours if neither)
  if (b.a === 'board' || b.a === 'stats') {
    if (!frLimit(F, 'st:' + code, 40, 60000)) return json({ error: 'slow down' }, 429);
    const all = await statAll(room);
    if (b.a === 'board') {
      const bk = str(b.b); if (!Object.prototype.hasOwnProperty.call(STAT_BOARDS, bk)) return json({ error: 'bad' }, 400);
      const list = statBoard(room, all, bk), top = [], i = list.findIndex(x => x[0] === code);
      for (const [c, v] of list) { if (top.length >= 20) break; const r = await get(c); if (r && r.u) top.push({ rank: statRank(list, v), ...pub(c, r), v, me: c === code ? 1 : undefined }); }
      return ok({ b: bk, top, me: i >= 0 ? { rank: statRank(list, list[i][1]), v: list[i][1] } : null, n: list.length });
    }
    let id = typeof b.id === 'string' ? b.id.toUpperCase() : '';
    if (!id && typeof b.u === 'string' && UN_RE.test(b.u)) { id = (await st.get('n:' + b.u.toLowerCase())) || ''; if (!id) return json({ error: 'nobody has that username' }, 404); }
    if (!id) id = code;
    const r = id === code ? me : await get(id); if (!r || (!r.u && id !== code)) return json({ error: 'nobody has that username' }, 404);
    const S = all.get(id), ranks = {};
    if (S) for (const bk of Object.keys(STAT_BOARDS)) { const v = STAT_BOARDS[bk](statM(S)); if (v > 0) ranks[bk] = statRank(statBoard(room, all, bk), v); }
    return ok({ p: pub(id, r), m: statM(S), ranks, mine: id === code ? 1 : undefined });
  }
  if (!me.u) return json({ error: 'pick a username first' }, 403);
  // TROPHIES AND GUN CAMOS (below): what's been done since this device last said goes in, and the lot comes back
  if (b.a === 'rec') {
    if (!frLimit(F, 'rec:' + kh, 30, 900000) || !frLimit(F, 'recs:' + code, 90, 900000)) return json({ error: 'slow down' }, 429);
    const RC = F.rec || (F.rec = new Map()); if (!RC.has(code)) { const x = (await st.get('r:' + code)) || null; if (RC.size > 5000) RC.clear(); if (!RC.has(code)) RC.set(code, x); }
    const { r, no, up } = recIn(RC.get(code), b, now, me.at || now); if (up) { RC.set(code, r); await st.put('r:' + code, r); }      // (nothing's waited for between reading it and having the new one, so two devices at once can't lose each other's)
    // (their football and their cars, the matches nobody else was in as well: PLAYER STATS follows the record, OWN below)
    if (Object.values(OWN).some(K => r.n[K.g])) { const all = await statAll(room), S = all.get(code) || { at: 0, day: '', dn: 0, m: {} }; if (ownIn(S, RC.get(code).n, now)) { all.set(code, S); if (F.stB) F.stB.clear(); await st.put('s:' + code, S); } }
    return ok({ r: { v: 1, n: r.n, g: r.g, w: r.w, wt: r.wt }, no: no.length ? no : undefined });
  }
  // everything else is about someone else
  let id = typeof b.id === 'string' ? b.id.toUpperCase() : '';
  if (!id && typeof b.u === 'string' && UN_RE.test(b.u)) id = (await st.get('n:' + b.u.toLowerCase())) || '';
  const them = await get(id);
  if (!them || id === code) return json({ error: b.a === 'add' ? 'nobody has that username' : 'bad' }, 404);
  const save2 = async () => { await put(id, them); dirty = true; };
  const note = (r, k, f) => { if (!r.nt) r.nt = []; r.nt.push({ k, f, at: now }); while (r.nt.length > FR_MAX.nt) r.nt.shift(); };
  if (b.a === 'add') {
    if (me.fr.includes(id)) return ok({ already: 1 });
    if (me.bl.includes(id)) return json({ error: 'you blocked them: unblock them first' }, 409);
    if (!frLimit(F, 'req:' + code, 20, 3600000)) return json({ error: 'slow down' }, 429);
    if (them.bl.includes(code)) return ok({ sent: 1 });      // (blocked: it looks sent, and goes nowhere)
    if (them.out.includes(code)) {      // they'd already asked: friends
      if (me.fr.length >= FR_MAX.fr || them.fr.length >= FR_MAX.fr) return json({ error: 'friends list full' }, 409);
      frDrop(them.out, code); frDrop(me.inq, id); me.fr.push(id); them.fr.push(code); note(them, 'acc', code); await save2(); return ok({ friends: 1 });
    }
    if (me.out.includes(id)) return ok({ sent: 1 });
    if (me.out.length >= FR_MAX.out) return json({ error: 'too many requests waiting: cancel some' }, 409);
    while (them.inq.length >= FR_MAX.inq) { const old = them.inq.shift(); const o = await get(old.f); if (o) { frDrop(o.out, id); await put(old.f, o); } }
    them.inq.push({ f: code, at: now }); me.out.push(id); await save2(); return ok({ sent: 1 });
  }
  if (b.a === 'accept') {
    if (!me.inq.some(x => x.f === id)) return json({ error: 'no request from them' }, 404);
    if (me.fr.length >= FR_MAX.fr || them.fr.length >= FR_MAX.fr) return json({ error: 'friends list full' }, 409);
    frDrop(me.inq, id); frDrop(them.out, code); if (!me.fr.includes(id)) me.fr.push(id); if (!them.fr.includes(code)) them.fr.push(code); note(them, 'acc', code); await save2(); return ok({ friends: 1 });
  }
  if (b.a === 'decline') { frDrop(me.inq, id); frDrop(them.out, code); await save2(); return ok(); }
  if (b.a === 'cancel') { frDrop(me.out, id); frDrop(them.inq, code); await save2(); return ok(); }
  if (b.a === 'remove' || b.a === 'block') {
    frDrop(me.fr, id); frDrop(them.fr, code); frDrop(me.inq, id); frDrop(them.out, code); frDrop(me.out, id); frDrop(them.inq, code);
    them.nt = (them.nt || []).filter(x => x.f !== code); me.nt = me.nt.filter(x => x.f !== id);
    const iv = F.inv.get(code); if (iv) F.inv.set(code, iv.filter(x => x.f !== id));
    if (b.a === 'block' && !me.bl.includes(id)) { if (me.bl.length >= FR_MAX.bl) me.bl.shift(); me.bl.push(id); }
    await save2(); return ok();
  }
  if (b.a === 'unblock') { frDrop(me.bl, id); dirty = true; return ok(); }
  if (b.a === 'invite') {
    if (!me.fr.includes(id) || !them.fr.includes(code)) return json({ error: 'not friends' }, 403);
    const p = online(code); if (!p || !p.room) return json({ error: 'get in a room first' }, 409);
    if (!online(id)) return json({ error: 'they are offline' }, 409);
    if (!frLimit(F, 'inv:' + code + '>' + id, 1, 30000) || !frLimit(F, 'invs:' + code, 8, 60000)) return json({ error: 'slow down' }, 429);
    const box = (F.inv.get(id) || []).filter(x => now - x.at < FR_INV_MS && x.f !== code); box.push({ f: code, u: me.u, c: me.c, pic: face(me), room: p.room, place: p.place, mode: p.mode, at: now });
    while (box.length > FR_MAX.inv) box.shift(); F.inv.set(id, box); return ok({ sent: 1 });
  }
  return json({ error: 'bad' }, 400);
}

// ---- PLAYER STATS (js/leaderboard.js's PLAYER STATS and each player's page; js/stats.js sends them): what each USERNAME has
// done in real games in a room, added up for good, kept with the friends ('s:<id>' each). Only a room's host can tell it, over
// the room's own connection (Room.stats checks the host, that everyone named is in the room now, two people at least, and
// cuts every number to what a game can hold); here a player counts only if their own game, signed in with their key, says
// (its friends heartbeat: the room and its device's pid) it's the one in that room now, and they have a username; a game
// every 45 seconds on each device (two on one name, in two rooms, both count) and 60 a day at most each.
// (5-A-SIDE and ROCKET LEAGUE: their own matches as well, OWN below.) Nothing else: no streaks, no rewards (the owner)
// (what one game can add to each number, at most; imp: they were the imposter; e: a ranked eat-off's score. salad is ROCKET LEAGUE: dm write-offs, pt points in that match, of which the best is kept)
const STAT_CAP = { snd: { k: 80, d: 30, hs: 80, as: 80, pl: 20, df: 20, mvp: 20 }, imposter: { imp: 1, ik: 19, jobs: 40 }, prophunt: { f: 60, sv: 12 }, boss: { dmg: 12000 }, fives: { gl: 30, as: 30, mg: 40, sv: 60, mvp: 1 },
  gungame: { k: 150, d: 150, hs: 150, bt: 60 }, salad: { gl: 30, as: 30, sv: 40, dm: 40, mvp: 1, pt: 3000 },
  eatoff: { e: 6000 }, squad: {}, runpub: {}, bbq: {}, sweep: {}, date: {} };
const STAT_ROOM_MS = 45000, STAT_GAP_MS = 45000, STAT_DAY = 60;
const sOf = (m, mode, k) => (m && m[mode] && m[mode][k]) || 0;
// the boards: each a number worked out from someone's stats
const STAT_BOARDS = { wins: (m) => Object.values(m || {}).reduce((s, x) => s + ((x && x.w) || 0), 0),
  sd_w: (m) => sOf(m, 'snd', 'w'), sd_k: (m) => sOf(m, 'snd', 'k'), sd_hs: (m) => sOf(m, 'snd', 'hs'), sd_pl: (m) => sOf(m, 'snd', 'pl'), sd_df: (m) => sOf(m, 'snd', 'df'),
  gg_w: (m) => sOf(m, 'gungame', 'w'), gg_k: (m) => sOf(m, 'gungame', 'k'), gg_bt: (m) => sOf(m, 'gungame', 'bt'),
  im_cw: (m) => sOf(m, 'imposter', 'cw'), im_iw: (m) => sOf(m, 'imposter', 'iw'), ph_w: (m) => sOf(m, 'prophunt', 'w'), ph_f: (m) => sOf(m, 'prophunt', 'f'),
  boss_w: (m) => sOf(m, 'boss', 'w'), boss_dmg: (m) => sOf(m, 'boss', 'dmg'), eo_w: (m) => sOf(m, 'eatoff', 'w'),
  fv_w: (m) => sOf(m, 'fives', 'w'), fv_gl: (m) => sOf(m, 'fives', 'gl'), fv_mg: (m) => sOf(m, 'fives', 'mg'),
  sb_w: (m) => sOf(m, 'salad', 'w'), sb_gl: (m) => sOf(m, 'salad', 'gl'), sb_sv: (m) => sOf(m, 'salad', 'sv'), sb_dm: (m) => sOf(m, 'salad', 'dm'), sb_b: (m) => sOf(m, 'salad', 'b') };
// ---- THE MATCHES YOU PLAY ON YOUR OWN (the owner, 2026-12-28: "save to the specific persons username/account too, do the same for 5 a side too"). Nobody else was there to say
// what happened, so it's the player's own game that does, signed in with their key, and it's been doing that already: their record (REC, below: 'r:<id>'), which has every match
// they've finished, alone or in a room, on all their devices, each batch counted once. So nothing new is sent and nobody can send a score here: this FOLLOWS the record, slowly.
//   - o, beside m in 's:<id>': { fives: { at, day, n, m: { g, w, gl... } }, salad: ... }. m stays what rooms have said and is never touched. What's shown is the higher of the two,
//     number by number (statM): a room's match is in both and counts once, whichever got here first, and the same record seen a hundred times adds nothing
//   - it goes up a match at a time: OWN_DAY of them a day, no faster than one every OWN_GAP_MS; no more wins than matches; no more of anything than OWN_CAP a match. What doesn't
//     fit waits in the record and comes over another day, so somebody's matches from before this was here come too, once, by themselves
//   - a best can't be more than their own goals, saves and the rest could add up to
const OWN = { fives: { g: 'fvp', w: 'fvw', gl: 'fvg', as: 'fva', mg: 'fvm', sv: 'fvs' }, salad: { g: 'sbp', w: 'sbw', gl: 'sbg', as: 'sba', sv: 'sbs', dm: 'sbd', mvp: 'sbv' } };
const OWN_CAP = { fives: { w: 1, gl: 12, as: 10, mg: 20, sv: 15 }, salad: { w: 1, gl: 12, as: 10, sv: 15, dm: 15, mvp: 1 } }, OWN_DAY = 40, OWN_GAP_MS = 90000;
function ownIn(S, n, now) {
  const day = new Date(now).toISOString().slice(0, 10); let up = false;
  for (const mode of Object.keys(OWN)) {
    const K = OWN[mode], cap = OWN_CAP[mode], o = (S.o && S.o[mode]) || { at: 0, day: '', n: 0, m: {} }, from = Math.max(o.at || 0, now - OWN_DAY * OWN_GAP_MS), had = o.day === day ? o.n : 0;
    const more = Math.min((n[K.g] || 0) - (o.m.g || 0), OWN_DAY - had, Math.floor((now - from) / OWN_GAP_MS)); if (!(more > 0)) continue;
    const m = { ...o.m, g: (o.m.g || 0) + more }; for (const k of Object.keys(cap)) { const v = Math.min((n[K[k]] || 0) - (m[k] || 0), more * cap[k]); if (v > 0) m[k] = (m[k] || 0) + v; }
    if (mode === 'salad') { const b = Math.min(n.sbb || 0, STAT_CAP.salad.pt); if (b > (m.b || 0) && b <= 600 + 100 * (m.gl || 0) + 50 * ((m.as || 0) + (m.sv || 0)) + 25 * (m.dm || 0)) m.b = b; }
    S.o = { ...S.o, [mode]: { at: from + more * OWN_GAP_MS, day, n: had + more, m } }; up = true;
  }
  if (up) S.at = now; return up;
}
// what's shown: what rooms have said, and the two above at the higher of that and their own
function statM(S) { const m = (S && S.m) || {}; if (!S || !S.o) return m; const out = { ...m }; for (const mode of Object.keys(OWN)) { const o = S.o[mode]; if (!o) continue; const x = out[mode] = { ...m[mode] }; for (const k of Object.keys(o.m)) x[k] = Math.max(x[k] || 0, o.m[k]); } return out; }
// everyone's stats, read once and kept while the room's awake; each board sorted once until the next game counts
async function statAll(room) { const F = room.fr || (room.fr = { cache: new Map(), pres: new Map(), inv: new Map(), rl: new Map() });
  if (!F.st) { const all = new Map(); for (const [k, v] of await room.state.storage.list({ prefix: 's:' })) all.set(k.slice(2), v); F.st = F.st || all; } return F.st; }
function statBoard(room, all, bk) { const F = room.fr; if (!F.stB) F.stB = new Map(); let l = F.stB.get(bk);
  if (!l) { l = []; for (const [c, S] of all) { const v = STAT_BOARDS[bk](statM(S)); if (v > 0) l.push([c, v]); } l.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); F.stB.set(bk, l); } return l; }
const statRank = (list, v) => { let lo = 0, hi = list.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid][1] > v) lo = mid + 1; else hi = mid; } return lo + 1; };      // (1 + how many are ahead: a tie shares a place)
// a room's game, counted (only from Room.stats: its own path, which no request from outside reaches)
async function statsIn(room, req) {
  const st = room.state.storage, now = Date.now(); let b = null; try { b = JSON.parse(await req.text()); } catch (e) {}
  const cap = b && typeof b.mode === 'string' && Object.prototype.hasOwnProperty.call(STAT_CAP, b.mode) ? STAT_CAP[b.mode] : null; if (!cap || !Array.isArray(b.rows)) return json({ error: 'bad' }, 400);
  const all = await statAll(room), F = room.fr, day = new Date(now).toISOString().slice(0, 10), done = new Set(), rc = typeof b.room === 'string' ? b.room : ''; let n = 0;
  for (const r of b.rows.slice(0, MAX_PLAYERS)) {
    if (!r || typeof r.fc !== 'string' || !FR_RE.test(r.fc) || typeof r.id !== 'string' || done.has(r.fc)) continue; done.add(r.fc);
    const here = ((F.pres.get(r.fc) || {}).on || []).find(d => now - d.at <= FR_ON_MS && d.room === rc && d.pid === r.id); if (!rc || !here) continue;      // (their own game, signed in with their key, says it's in this room now: a device id alone can be borrowed)
    let acct = F.cache.get(r.fc); if (!acct) { acct = (await st.get('u:' + r.fc)) || null; if (acct) F.cache.set(r.fc, acct); }
    if (!acct || !acct.u) continue;
    const S = all.get(r.fc) || { at: 0, day: '', dn: 0, m: {} };
    const dg = Object.fromEntries(Object.entries(S.dg || {}).filter(([, t]) => now - t < STAT_GAP_MS)); if (dg[r.id]) continue; if (S.day !== day) { S.day = day; S.dn = 0; } if (S.dn >= STAT_DAY) continue;
    const x = S.m[b.mode] || (S.m[b.mode] = {}); x.g = (x.g || 0) + 1; if (r.w) x.w = (x.w || 0) + 1;
    const num = (k) => { const v = Number(r[k]); return Number.isFinite(v) && v > 0 ? Math.min(Math.round(v), cap[k]) : 0; };
    for (const k of Object.keys(cap)) if (k !== 'imp' && k !== 'e' && k !== 'pt') { const v = num(k); if (v) x[k] = (x[k] || 0) + v; }
    if (b.mode === 'imposter') { if (r.imp) { x.ig = (x.ig || 0) + 1; if (r.w) x.iw = (x.iw || 0) + 1; } else if (r.w) x.cw = (x.cw || 0) + 1; }
    if (b.mode === 'eatoff') { const e = num('e'); x.e = (x.e || 0) + e; if (e > (x.b || 0)) x.b = e; }
    if (b.mode === 'salad') { const e = num('pt'); if (e > (x.b || 0)) x.b = e; }
    dg[r.id] = now; S.dg = dg; S.at = now; S.dn++; all.set(r.fc, S); await st.put('s:' + r.fc, S); n++;
  }
  if (n && F.stB) F.stB.clear();
  return json({ ok: 1, n });
}

// ---- TROPHIES AND GUN CAMOS (js/progress.js; 2026-12-24): each USERNAME's own record of what they've done, kept with the
// friends ('r:<id>' each), so it's there on whatever device they type their name into. What's been unlocked is never sent or
// kept: the game works it out from these numbers. A device sends only WHAT'S BEEN DONE SINCE IT LAST SAID, as a numbered batch
// (d: that visit to the game, a word it makes up; q: 1, 2, 3...), and it's added on: two phones on one name add up, whichever is first,
// and a batch that comes twice (its answer was lost) counts once (the last REC_DEVS visits are remembered). A best in one game: the higher one.
// It comes from a player's own game, signed in, so a number is only taken if it could be true:
//   - only the numbers below, whole ones, none over the most it can ever be (REC, GUN_TOP: the same tops as js/progress.js KEYS);
//   - none faster than anybody could play: each has a clock (t, in minutes) that what's added winds on by the time it would take
//     somebody three times as good as a good player (REC, GUN_HOUR), and it can never be more than an hour ahead of the real one,
//     nor count more than two weeks that went by (since the account was made, at first);
//   - a gun's have to agree with each other (no more headshots than kills, and so on);
//   - one that fails isn't added (its name comes back in `no`, and the game keeps it for next time); the rest still count
// [the most it can be, the most in an hour; none: it's a best in one game, not a total]
const REC = { bites: [1e6, 8000], combo: [500], size: [10], veg: [1e5, 600], drinks: [2e5, 1500], tvs: [2e4, 200], tommy: [1e5, 900], walk: [5e7, 40000], squad: [1e5, 40], runpub: [1e5, 30], served: [5e5, 900], carded: [5e4, 200],
  fights: [5e4, 200], night: [5000], sneak: [1e5, 1200], raid: [1e5, 900], busted: [1e4, 120], ko: [5e4, 60], trolley: [200000], score: [6000], eatw: [1e5, 40], impw: [1e5, 30], impi: [1e5, 30], jobs: [1e5, 240],
  hid: [5e4, 100], finds: [1e5, 240], phw: [1e5, 30], bossw: [1e5, 40], pl: [5e4, 90], df: [5e4, 90],
  fvp: [1e5, 30], fvw: [1e5, 30], fvg: [1e5, 300], fva: [1e5, 240], fvm: [1e5, 300], fvs: [1e5, 360], ggp: [1e5, 30], ggw: [1e5, 30], ggs: [1e6, 900], ggb: [1e5, 240], plat: [1, 0],      // (5-A-SIDE: matches, wins, goals, assists, megs, saves; plat 1: they've had the platinum. GUN GAME: games, wins, guns earned, batted, from `rec: 4`. A heartbeat's `rec: 2` says these are taken)
  sbp: [1e5, 30], sbw: [1e5, 30], sbg: [1e5, 300], sba: [1e5, 240], sbs: [1e5, 300], sbd: [1e5, 240], sbv: [1e5, 30], sbb: [3000], sbq: [7] };      // (ROCKET LEAGUE, `rec: 3`: matches, wins, goals, assists, saves, write-offs, driver of the match; the most points in one; practice's golds)
const REC_GUNS = ['ketchup', 'brown', 'mustard', 'cheese', 'beans', 'monstor', 'baguette', 'sausage', 'gravy', 'scotch', 'rpg', 'flamer', 'xbow'];
// (a gun's: kills, headshots, lives with two or more, rounds won with a kill from it, bombs planted or defused with it out, most kills in one life)
const GUN_TOP = [1e5, 1e5, 5e4, 5e4, 5e4, 20], GUN_HOUR = [400, 300, 120, 90, 90, 0], REC_HOURS = 336, REC_DEVS = 80;
function recIn(was, b, now, born) {
  const has = (o, k) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.prototype.hasOwnProperty.call(o, k), W = was || {}, no = [], min = now / 60000, out = { v: 1, n: { ...W.n }, g: { ...W.g }, w: { ...W.w }, wt: { ...W.wt }, t: { ...W.t }, q: { ...W.q }, at: W.at || 0 }; let up = false;
  // the camo on each gun: whichever device chose for that gun last (which ones they've earned, the game knows)
  if (b.w && typeof b.w === 'object' && b.wt && typeof b.wt === 'object') for (const g of REC_GUNS) { const t = has(b.wt, g) ? b.wt[g] : 0; if (!Number.isInteger(t) || t <= (out.wt[g] || 0) || t > now + 300000) continue;
    const id = has(b.w, g) ? b.w[g] : null; if (id !== null && !(typeof id === 'string' && /^[a-z0-9]{2,12}$/.test(id))) continue; out.wt[g] = t; if (id) out.w[g] = id; else delete out.w[g]; up = true; }
  const done = () => { if (up) out.at = now; return { r: out, no, up }; }, d = typeof b.d === 'string' && /^[a-z0-9]{8}$/.test(b.d) ? b.d : '', q = b.q;
  if (!d || !Number.isInteger(q) || q < 1 || q > 1e9) { if (has(b, 'n') || has(b, 'g')) no.push('all'); return done(); }
  const last = has(out.q, d) ? out.q[d] : null; if (last && q <= last[0]) { if (q === last[0]) no.push(...last[2]); return done(); }      // (had this one already)
  const whole = (v, top) => Number.isInteger(v) && v >= 0 && v <= top;
  const wind = (k, hours) => { const t = Math.max(out.t[k] || born / 60000, min - REC_HOURS * 60) + hours * 60; if (t > min + 60) return false; out.t[k] = Math.ceil(t); return true; };
  for (const k of Object.keys(REC)) { if (!has(b.n, k)) continue; const v = b.n[k], old = out.n[k] || 0, [top, hour] = REC[k]; if (v === 0) continue;
    if (!whole(v, top) || (hour && !wind(k, v / hour))) { no.push(k); continue; } out.n[k] = hour ? Math.min(top, old + v) : Math.max(old, v); }
  for (const g of REC_GUNS) { if (!has(b.g, g)) continue; const a = b.g[g], old = out.g[g] || [0, 0, 0, 0, 0, 0];
    if (!Array.isArray(a) || a.length !== 6 || !a.every((v, i) => whole(v, GUN_TOP[i]))) { no.push(g); continue; }
    const s = a.map((v, i) => (GUN_HOUR[i] ? Math.min(GUN_TOP[i], old[i] + v) : Math.max(old[i], v)));
    if (s[1] > s[0] || s[2] * 2 > s[0] || s[3] > s[0] || s[5] > s[0] || !wind(g, Math.max(...a.map((v, i) => (GUN_HOUR[i] ? v / GUN_HOUR[i] : 0))))) { no.push(g); continue; } out.g[g] = s; }
  out.q[d] = [q, Math.floor(min), no.slice()]; const ds = Object.keys(out.q); if (ds.length > REC_DEVS) for (const x of ds.sort((x, y) => out.q[x][1] - out.q[y][1]).slice(0, ds.length - REC_DEVS)) if (x !== d) delete out.q[x];
  up = true; return done();
}

// ---- MODE LOCKS: one special room keeps the list of games locked for everyone (ids like "imposter", at most 40)
async function locksApi(room, req) {
  const st = room.state.storage, h = { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' };
  if (req.method === 'POST') { let b = {}; try { b = await req.json(); } catch (e) {}
    const l = (Array.isArray(b && b.locked) ? b.locked : []).filter(x => typeof x === 'string' && /^[a-z0-9]{1,16}$/.test(x)).slice(0, 40);
    await st.put('locked', [...new Set(l)]); }
  return new Response(JSON.stringify({ locked: (await st.get('locked')) || [] }), { headers: h });
}
