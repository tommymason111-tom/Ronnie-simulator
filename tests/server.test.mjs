// The room server (server/worker.js), run in Node:
//   - crash reports: taken in, grouped, counted per session; bad ones refused; spam slowed; the page locked without the key
//   - hostile messages: garbage, huge, wrong types, forged senders, every message type with nonsense in it. The server
//     must never throw, and the other players in the room must carry on getting each other's messages
//   - the room's own word can't be faked by a player; floods are cut off (a game's own traffic never is); a line that died
//     without a goodbye is taken out (and hosting moves on); a player back on a new line replaces the old one; the 21st is
//     told the room's full; saved progress is only numbers, and capped; who's in stays right through all of that, and
//     through the room waking up from hibernation
import path from 'path';
import { pathToFileURL } from 'url';
import { ROOT, checker } from './lib/game.mjs';
import { installGlobals, makeEnv } from './lib/durable.mjs';

export default async function () {
  const C = checker('server');
  installGlobals();
  const mod = await import(pathToFileURL(path.join(ROOT, 'server/worker.js')).href + '?t=' + Date.now());
  const worker = mod.default, { env, roomFor } = makeEnv(mod.Room);
  const post = (body, ip = '1.2.3.4') => worker.fetch(new Request('https://x/crash', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'cf-connecting-ip': ip } }), env, {});
  const get = (q, headers = {}) => worker.fetch(new Request('https://x/crashes' + q, { headers }), env, {});

  // ---- crash reports
  let r = await post({ k: 'start', v: '2.23.0', d: 'quest' }); C.ok(r.status === 200, 'start not accepted: ' + r.status);
  r = await post({ k: 'error', m: 'boom', s: 'main.js:10 < main.js:20', v: '2.23.0', d: 'quest', b: 'quest-browser', p: 'pub', md: 'roam', vr: true, f: 1 }); C.ok(r.status === 200, 'error report not accepted');
  r = await post({ k: 'error', m: 'boom', s: 'main.js:10 < other.js:5', v: '2.23.0', d: 'iphone', f: 1 }, '5.6.7.8'); C.ok(r.status === 200, 'second report not accepted');
  r = await post('not json'); C.ok(r.status === 400, 'garbage report not refused: ' + r.status);
  r = await post({ k: 'evil', m: 'x' }); C.ok(r.status === 400, 'unknown kind not refused');
  r = await post('{"k":"error","m":"' + 'x'.repeat(5000) + '"}'); C.ok(r.status === 400, 'oversized report not refused');
  r = await get(''); C.ok(r.status === 403, 'crash page not locked without the key');
  r = await get('?k=wrong'); C.ok(r.status === 403, 'crash page opened with the wrong key');
  // (the key can come in a header too, so it's never in a web address: and only the right one)
  r = await get('', { 'x-crash-key': 'testkey' }); C.ok(r.status === 200, 'crash page locked with the right key in its header');
  for (const h of [{ 'x-crash-key': 'wrong' }, { 'x-crash-key': '' }, { 'x-key-ok': '1' }]) { r = await get('', h); C.ok(r.status === 403, 'crash page opened by ' + JSON.stringify(h)); }
  { const no = { ...env, CRASH_KEY: undefined }; for (const h of [{ 'x-crash-key': 'undefined' }, { 'x-crash-key': '' }]) { r = await worker.fetch(new Request('https://x/crashes', { headers: h }), no, {}); C.ok(r.status === 403, 'crash page opened with no key set'); } }
  r = await get('?k=testkey&json=1'); const J = await r.json();
  C.ok(J.groups.length === 1 && J.groups[0].n === 2, 'reports not grouped (same error, same top frame): ' + JSON.stringify(J.groups.map(g => [g.m, g.n])));
  C.ok(J.groups[0].d.quest === 1 && J.groups[0].d.iphone === 1, 'devices not counted');
  C.ok(J.sessions['2.23.0'].quest === 1 && J.crashedSessions['2.23.0'].quest === 1, 'sessions not counted');
  r = await get('?k=testkey'); const html = await r.text(); C.ok(/problem-free/.test(html) && /boom/.test(html), 'crash page missing its tables');
  C.ok(!/<script/i.test(html.replace(/&lt;script/gi, '')), 'crash page lets html through');
  await post({ k: 'error', m: '<script>alert(1)</script>', v: '2.23.0', d: 'x', f: 1 }, '9.9.9.9'); const html2 = await (await get('?k=testkey')).text(); C.ok(!/<script>alert/.test(html2), 'crash page not escaping report text');
  let slowed = false; for (let i = 0; i < 40; i++) { const x = await post({ k: 'start', v: '1', d: 'spam' }, '7.7.7.7'); if (x.status === 429) { slowed = true; break; } } C.ok(slowed, 'one address can send unlimited reports');

  // ---- a room with three players, then hostile messages from one of them
  const join = async (name, pid) => { const res = await worker.fetch(new Request(`https://x/room/TEST?name=${name}&pid=${pid}`, { headers: { Upgrade: 'websocket' } }), env, {}); C.ok(res.status === 101, name + ' could not join: ' + res.status); };
  await join('A', 'aaaaaaaa'); await join('B', 'bbbbbbbb'); await join('C', 'cccccccc');
  const R = roomFor('TEST'), [sa, sb, sc] = R.socks;
  const say = async (sock, m) => { try { await R.room.webSocketMessage(sock, typeof m === 'string' ? m : JSON.stringify(m)); return null; } catch (e) { return e; } };
  const types = ['p', 'hi', 'chat', 'emote', 'punch', 'hit', 'hitc', 'grab', 'rel', 'save', 'giveHost', 'endGame', 'setup', 'ping', 'char', 'end', 'host', 'welcome', 'join', 'leave', 'kick', 'vote', 'kill', 'imp', 'say', 'music', 'tv'];
  const junk = [null, undefined, 0, -1, 1e308, NaN, '', 'x'.repeat(10000), [], {}, [1, 2, 3], { a: { b: { c: 1 } } }, true, '__proto__', 'constructor', 'ZZZZZZZZ', 'aaaaaaaa'];
  const bad = ['', ' ', 'null', '[]', '"x"', '{', '{"t":', '{"t":null}', '{"t":{}}', '{"t":[]}', '{"t":"' + 'q'.repeat(70000) + '"}', '{"__proto__":{"polluted":1},"t":"p"}', '\u0000\u0001'];
  let thrown = [];
  for (const m of bad) { const e = await say(sa, m); if (e) thrown.push('raw ' + JSON.stringify(m.slice(0, 30)) + ': ' + e.message); }
  for (const t of types) for (const j of junk) for (const field of ['to', 'id', 'f', 'k', 'c', 'h', 'name', 'v', 'e', 'target', 'it', 'ts']) {
    const e = await say(sa, { t, [field]: j }); if (e) thrown.push(`${t}.${field}=${String(j).slice(0, 20)}: ${e.message}`);
  }
  C.ok(!thrown.length, `server threw on ${thrown.length} hostile messages: ` + thrown.slice(0, 6).join(' | '));
  C.ok(!({}).polluted, 'prototype pollution through a message');
  // after all that, B and C still hear each other, and nobody got kicked
  const before = sc.got.length; await say(sb, { t: 'p', h: [1, 2, 3] });
  C.ok(sc.got.length > before && /"t":"p"/.test(sc.got[sc.got.length - 1]), 'room stopped passing messages on after the attack');
  C.ok(!sb.closed && !sc.closed, 'a well-behaved player was disconnected by the attack');
  // the host can't be stolen by a forged message
  const hostBefore = R.room.meta.host; await say(sc, { t: 'giveHost', to: 'cccccccc' }); await say(sc, { t: 'host', id: 'cccccccc' });
  C.ok(R.room.meta.host === hostBefore, 'a non-host took the host role with a forged message');
  // a closing socket and an error don't throw either
  for (const f of ['webSocketClose', 'webSocketError']) { try { await R.room[f](sb, 1006, 'gone', false); } catch (e) { C.ok(false, f + ' threw: ' + e.message); } }

  const joinTo = async (code, name, pid) => { const res = await worker.fetch(new Request(`https://x/room/${code}?name=${name}&pid=${pid}`, { headers: { Upgrade: 'websocket' } }), env, {}); return { res, s: res.webSocket && res.webSocket.peer }; };
  const real = Date.now; let clock = real(); Date.now = () => clock;      // (the room's clock, moved by hand)
  try {
    // ---- the room's own word, from a player, is never passed on: "you're the host now", "X left", "X joined", a welcome,
    // whether it's the message's type, hidden later in it, or tucked inside
    { const a = (await joinTo('SPOOF', 'A', 'spa00001')).s, b = (await joinTo('SPOOF', 'B', 'spb00001')).s, R2 = roomFor('SPOOF'), n0 = b.got.length;
      for (const m of ['{"t":"host","id":"spa00001","name":"A"}', '{"t":"leave","id":"spb00001"}', '{"t":"join","id":"zz","name":"Z"}', '{"t":"welcome","id":"x","players":[]}', '{"t":"pong","c":1}',
        '{"t":"own","nid":1,"id":"spa00001"}', '{"t":"refused","why":"full"}', '{"t":"bye","why":"replaced"}', '{"x":1,"t":"host","id":"spa00001"}', '{"t":"p","t":"leave","id":"spb00001"}', '{"t":"p","n":{"t":"host"}}']) await R2.room.webSocketMessage(a, m);
      const leaked = b.got.slice(n0).filter(m => m.startsWith('{"f":"'));
      C.ok(!leaked.length, `a player's message dressed up as the room's own was passed on: ${leaked.slice(0, 3).join(' | ')}`);
      await R2.room.webSocketMessage(a, JSON.stringify({ t: 'chat', s: '"t":"host" lol' }));
      C.ok(/"t":"chat"/.test(b.got[b.got.length - 1] || ''), 'a chat that only quotes the room\'s words was blocked'); }

    // ---- floods: a host's ordinary traffic always gets through; thousands at once don't; a song to one player does
    { const a = (await joinTo('RATE', 'A', 'rta00001')).s, b = (await joinTo('RATE', 'B', 'rtb00001')).s, R3 = roomFor('RATE'), say3 = (m) => R3.room.webSocketMessage(a, m);
      const snap = (kb) => '{"t":"snap","c":[],"pad":"' + 'x'.repeat(kb * 1024) + '"}';
      const fromA = () => b.got.filter(m => m.startsWith('{"f":"rta00001"')).length;      // (what A sent that reached B)
      let n0 = fromA(), sent = 0;
      const alive = () => R3.room.webSocketMessage(b, '{"t":"ping","c":1}');      // (B's own pings: B isn't a silent line)
      for (let i = 0; i < 1600; i++) { clock += 12.5; if (i % 80 === 0) await alive(); await say3(i % 20 === 0 ? snap(8) : i % 4 === 0 ? snap(2) : '{"t":"p","h":[1,2,3]}'); sent++; }      // (20s of 80 a second, 8KB full snapshots)
      C.ok(fromA() - n0 === sent, `a host's ordinary traffic was cut: ${fromA() - n0} of ${sent} passed on`);
      n0 = fromA(); for (let i = 0; i < 5000; i++) await say3('{"t":"p","h":[1,2,3]}');
      C.ok(fromA() - n0 <= 700, `5000 messages at once: ${fromA() - n0} passed on`);
      clock += 3000; await alive(); n0 = fromA(); for (let i = 0; i < 300; i++) await say3('{"t":"chat","s":"' + 'y'.repeat(20000) + '"}');
      C.ok(fromA() - n0 <= 110, `6MB of chat at once: ${fromA() - n0} of 300 passed on`);
      clock += 5000; await alive(); n0 = fromA(); await say3('{"t":"p","h":[1,2,3]}'); C.ok(fromA() - n0 === 1, 'still cut off after the flood stopped');
      await alive(); n0 = fromA(); const part = 'z'.repeat(33000); for (let i = 0; i < 300; i++) { clock += 22; if (i % 40 === 0) await alive(); await say3('{"t":"song","to":"rtb00001","i":' + i + ',"d":"' + part + '"}'); }      // (10MB, 1.5MB a second)
      C.ok(fromA() - n0 === 300, `a song handed to one player was cut: ${fromA() - n0} of 300 pieces`);
      C.ok(!a.closed && !b.closed, 'a flood got someone thrown out'); }

    // ---- a line that dies without a goodbye: taken out after 60s (SILENT_MS, as deployed), hosting moves on, and they're let
    // back in as themselves
    { clock += 60000; const h = (await joinTo('QUIET', 'H', 'qth00001')).s, g1 = (await joinTo('QUIET', 'G1', 'qtg00001')).s, g2 = (await joinTo('QUIET', 'G2', 'qtg00002')).s, R4 = roomFor('QUIET');
      for (let t = 0; t < 70; t++) { clock += 1000; await R4.room.webSocketMessage(g1, '{"t":"ping","c":1}'); await R4.room.webSocketMessage(g2, '{"t":"p","h":[1,2,3]}'); }
      C.ok(R4.room.meta.host === 'qtg00001', `a host gone silent still holds the room 70s later: ${R4.room.meta.host}`);
      C.ok(h.closed && h.code === 4000, `the dead line wasn't closed: ${h.closed} ${h.code}`);
      C.ok(g2.got.some(m => /"t":"leave","id":"qth00001","why":"silent"/.test(m)) && g2.got.some(m => /"t":"host","id":"qtg00001"/.test(m)), 'the others weren\'t told the silent host left, or who hosts now');
      const h2 = await joinTo('QUIET', 'H', 'qth00001');
      C.ok(h2.res.status === 101 && /"back":true/.test(h2.s.got[0] || ''), 'the silent player wasn\'t let back in as themselves');
      clock += 50000; await R4.room.webSocketMessage(g1, '{"t":"ping","c":1}');
      C.ok(!g2.closed && !h2.s.closed, 'a player quiet for 50s (a phone loading a map) was taken out'); }

    // ---- the same player on a new line: the old one is closed as replaced (the game stops there, not fighting back). The
    // 21st is let in only to be told it's full (20 players a room, as deployed)
    { const p1 = await joinTo('FULL', 'P1', 'fu000001'); await joinTo('FULL', 'P1&c=newtry01', 'fu000001');
      C.ok(p1.s.closed && p1.s.code === 4001 && /"t":"bye","why":"replaced","by":"newtry01"/.test(p1.s.got[p1.s.got.length - 1] || ''), `a player's old line wasn't told and closed as replaced: ${p1.s.code} ${p1.s.got.slice(-1)}`);
      for (let i = 2; i <= 20; i++) await joinTo('FULL', 'P' + i, 'fu0000' + String(i).padStart(2, '0'));
      const x = await joinTo('FULL', 'LATE', 'fu000021');
      C.ok(x.res.status === 101 && x.s && x.s.accepted && /"t":"refused","why":"full"/.test(x.s.got[0] || '') && x.s.code === 4003, `the 21st wasn't told the room is full: ${x.res.status} ${x.s && x.s.got[0]}`);
      C.ok(roomFor('FULL').room.live().length === 20, `the room has ${roomFor('FULL').room.live().length}, not 20`);
      C.ok(/"max":20\b/.test(p1.s.got[0] || '') && /"max":20\b/.test(x.s.got[0] || ''), `the welcome or the refusal doesn't say 20 a room: ${(p1.s.got[0] || '').slice(0, 120)} | ${x.s.got[0]}`); }

    // ---- saved progress: numbers only, and not everyone who ever passed through
    { const a = (await joinTo('SAVES', 'A', 'sva00001')).s, R5 = roomFor('SAVES');
      await R5.room.webSocketMessage(a, JSON.stringify({ t: 'save', d: { chonk: 12.34567, stage: 2, eaten: 40, swats: 1, evil: 'x'.repeat(100), big: { a: [1, 2, 3] }, arr: [1, 2] }, c: 'lewis' }));
      const d = R5.room.meta.saves.sva00001.d;
      C.ok(d && d.chonk === 12.35 && d.stage === 2 && d.eaten === 40 && !('evil' in d) && !('big' in d) && !('arr' in d), `saved progress kept junk: ${JSON.stringify(d)}`);
      for (let i = 0; i < 80; i++) { clock += 10; const j = await joinTo('SAVES', 'X', 'svx' + String(i).padStart(5, '0')); await R5.room.webSocketMessage(j.s, '{"t":"save","d":{"chonk":1}}'); await R5.room.webSocketClose(j.s); }
      const n = Object.keys(R5.room.meta.saves).length; C.ok(n <= 48 && R5.room.meta.saves.sva00001, `saved progress kept for ${n} players (or lost the one still here)`); }

    // ---- who's in stays right: someone who left gets nothing, someone new gets everything, and the same after the room
    // has been asleep (a new Room over the same sockets, reading everyone back)
    { const a = (await joinTo('WHOIN', 'A', 'wha00001')).s, b = (await joinTo('WHOIN', 'B', 'whb00001')).s, c = (await joinTo('WHOIN', 'C', 'whc00001')).s, R6 = roomFor('WHOIN');
      await R6.room.webSocketClose(b); const d = (await joinTo('WHOIN', 'D', 'whd00001')).s;
      const nb = b.got.length, nc = c.got.length, nd = d.got.length;
      await R6.room.webSocketMessage(a, '{"t":"p","h":[1,2,3]}');
      C.ok(b.got.length === nb && c.got.length === nc + 1 && d.got.length === nd + 1, 'a message went to someone who left, or missed someone who joined');
      R6.room = new mod.Room(R6.state, {}); await R6.state.ready;
      await R6.room.webSocketMessage(a, '{"t":"p","h":[1,2,3]}');
      C.ok(c.got.length === nc + 2 && d.got.length === nd + 2 && b.got.length === nb, 'after waking up, the room lost track of who\'s in');
      clock += 10000; await R6.room.webSocketMessage(a, '{"t":"p","h":[1,2,3]}');
      C.ok(!c.closed && !d.closed, 'after waking up, players were taken out as silent'); }
    // ---- every room is asked to live in Western Europe (every player's in the UK; the shared __leaderboard__ etc. aren't rooms)
    { const rooms = env.ROOMS.opts.filter(r => !String(r.n).startsWith('__')), bad = rooms.filter(r => !r.o || r.o.locationHint !== 'weur');
      C.ok(rooms.length > 0 && !bad.length, `a room wasn't asked for Western Europe: ${JSON.stringify(bad.slice(0, 3))} (of ${rooms.length})`); }
  } finally { Date.now = real; }
  return C.fails;
}
