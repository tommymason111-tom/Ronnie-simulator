// Hostile multiplayer messages, received by a game in a room: every message type the game understands, with nonsense in
// every field (NaN, huge numbers, strings where numbers go, missing arrays, enormous arrays, unknown players), from a
// player who's really in the room and from strangers. The game must not throw, must keep running, and nobody may end
// up at a NaN position (a NaN spreads: one bad pose broke the whole physics world). Everything goes through JSON first,
// as it does over the network (so NaN and Infinity arrive as null)
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { ROOT } from './lib/game.mjs';

export default async function () {
  const C = checker('netfuzz'), b = await launch();
  try {
    // (and the BOSS FIGHT's own messages, in a boss fight, as its host and as a guest following someone else's boss)
    for (const [asHost, boss] of [[false, false]]) {      // (round 8: the guest only, its message types split between machines)
      const p = await newPage(b, { width: 640, height: 400 });
      p.navs = []; p.on('request', q => { if (q.isNavigationRequest() && q.frame() === p.mainFrame()) { p.navs.push(q.url().slice(0, 140)); console.log('  NAV', new Date().toISOString().slice(11, 23), q.url().slice(0, 140)); } });
      p.ring = []; p.on('console', m => { p.ring.push(new Date().toISOString().slice(11, 23) + ' ' + m.type() + ' ' + m.text().slice(0, 160)); if (p.ring.length > 40) p.ring.shift(); });
      await p.addInitScript(() => { addEventListener('webglcontextlost', () => console.log('DIAG context lost at ' + Math.round(performance.now())), true); addEventListener('webglcontextrestored', () => console.log('DIAG context restored at ' + Math.round(performance.now())), true); addEventListener('pagehide', () => console.log('DIAG pagehide at ' + Math.round(performance.now())), true); });      // (where the page went, if it went anywhere: below)
      if (process.env.VERBOSE) console.log('  loading', asHost ? 'host' : 'guest'); await p.addInitScript({ path: ROOT + '/tests/bigalloc3.js' }); await p.addInitScript(([t, g]) => { window.__TYPES = t; window.__GROUPED = g; }, [process.env.TYPES || '', process.env.GROUPED || '']); await startGame(p, { place: 'pub', mode: 'roam' });
      const BIG = async (lbl) => { const B = await p.evaluate(() => { const B = window.__big, L = {}; RS.scene.traverse(o => { if (o.isLight) L[o.type] = (L[o.type] || 0) + 1; });
          const top = (f) => Object.entries(B.byMsg).sort((a, b) => (f(b[1]) || 0) - (f(a[1]) || 0)).slice(0, 12).map(([k, o]) => k + ':' + Math.round(o.b / 1e6) + 'MB/' + o.n + (o.d ? ' d' + o.d + ' v' + Math.round((o.v || 0) / 1e3) + 'k' : ''));
          const r = { allocs: B.n, draws: B.draws, three: RS.renderer.info.programs.length, tex: RS.renderer.info.memory.textures, geo: RS.renderer.info.memory.geometries, lights: L, lost: RS.renderer.getContext().isContextLost(), canvases: document.querySelectorAll('canvas').length, byBytes: top(o => o.b), byVerts: top(o => o.v), big: B.list.splice(0), canv: B.canv.splice(0), slow: B.slow.splice(0) }; B.byMsg = {}; return r; }).catch(e => ({ err: e.message.slice(0, 80) }));
        console.log('  BIG ' + (asHost ? 'host ' : 'guest ') + new Date().toISOString().slice(11, 19) + ' ' + lbl + ' ' + JSON.stringify(B).slice(0, 12000)); };
      await BIG('after load'); if (process.env.VERBOSE) console.log('  loaded');
      const r = await p.evaluate(async ([asHost, boss]) => {
        const n = RS.net, mp = RS.mp, out = { thrown: [], nan: [] };
        // pretend we're in a room with one real mate (FRIEND), as host or guest
        n.ws = { readyState: 1, send() {}, close() {} }; n.status = 'on'; n.id = 'meeeeeee'; n.code = 'TEST'; n.host = asHost; n.hostId = asHost ? n.id : 'frienddd'; n.char = 'lewis';
        n.handle({ t: 'join', id: 'frienddd', name: 'FRIEND' });
        if (boss) { if (!asHost) RS.director.remote = true; RS.newGame('boss'); RS.sim(0.5, 0.05); }
        const pose = (o) => Object.assign({ t: 'p', f: 'frienddd', c: 'chloe', h: [1, 1.6, -3], q: [0, 0, 0, 1], l: [1.2, 1.2, -3], rh: [0.8, 1.2, -3], s: 1, st: 0, flat: 0, ts: performance.now() }, o);
        for (let i = 0; i < 20; i++) { n.handle(pose({ ts: performance.now() + i * 50 })); RS.sim(0.05, 0.05); }
        const J = [null, undefined, NaN, Infinity, -Infinity, 1e308, -1, 0, '', 'x', 'x'.repeat(5000), [], [NaN, NaN, NaN], [1, 2], [1, 2, 3, 4, 5, 6, 7, 8], {}, { x: 1 }, true];
        const BOSS_T = ['bossS', 'bossA', 'bossHit', 'bossP', 'bossHi', 'end', 'hitc', 'snap'];
        const types = boss ? BOSS_T : [...new Set(Object.getOwnPropertyNames(Object.getPrototypeOf(mp)).filter(k => k.startsWith('on_')).map(k => k.slice(3))
          .concat(['p', 'hi', 'chat', 'emote', 'char', 'setup', 'host', 'join', 'leave', 'welcome', 'pong', 'ver', 'pu', 'pug', 'restart', 'end', 'endGame', 'giveHost', 'grab', 'rel', 'save', 'imp', 'vote', 'kill', 'say', 'music', 'tv', 'wx', 'rcheck', 'rready', 'rstat', 'rdone', 'whatgame', 'rsay'].concat(BOSS_T)))];
        const fields = ['h', 'q', 'l', 'rh', 's', 'st', 'flat', 'c', 'e', 'id', 'it', 'k', 'v', 'p', 'm', 'at', 'to', 'name', 'text', 'side', 'target', 'ts', 'fc', 'pos', 'vel', 'place', 'mode', 'players', 'lines', 'who', 'n', 'x', 'y', 'z'];
        { const G = (window.__TYPES || '').split(',').filter(Boolean), ALL = (window.__GROUPED || '').split(',').filter(Boolean); const keep = G.includes('ALL') ? types.slice() : G.length ? types.filter(t => G.includes(t)) : types.filter(t => !ALL.includes(t)); types.length = 0; types.push(...keep); out.mine = keep.join(','); }
        const tl = out.tl = []; let lastT = null;
        const send = (m) => { if (m.t !== lastT) { lastT = m.t; tl.push([String(m.t), Date.now()]); } const fk = Object.keys(m).find(k => k !== 't' && k !== 'f'); window.__curMsg = m.t + '.' + fk + '=' + String(JSON.stringify(fk ? m[fk] : null)).slice(0, 24) + ' f=' + m.f;
          try { n.handle(JSON.parse(JSON.stringify(m))); } catch (e) { out.thrown.push(`${m.t}.${Object.keys(m).filter(k => k !== 't' && k !== 'f').join(',')}: ${e.message}`); } };
        let steps = 0;
        for (const t of types) for (const f of fields) for (const j of J) {
          send({ t, f: 'frienddd', [f]: j }); send({ t, f: 'strangerX', [f]: j });
          if (t === 'p') send(pose({ [f]: j }));
          if (++steps % 60 === 0) { try { RS.sim(0.05, 0.05); } catch (e) { out.thrown.push('sim after ' + t + '.' + f + ': ' + e.message); } }
        }
        // the boss fight's messages, whole and sensible, then with nonsense in one field at a time (every kind of move)
        if (boss) {
          const BASE = [{ t: 'bossS', b: 'noah', hp: 700, mx: 900, ph: 2, st: 'idle', a: '', at: 0.5, x: 9.6, z: -18, y: 0.4, s: 2.3, dy: 0, mi: ['harry'], tm: 30, o: 0 },
            ...['say', 'land', 'tele', 'slam', 'drop', 'charge', 'thud', 'tired', 'summon', 'hit', 'blocked', 'stagger', 'dead', 'phase', 'win', 'lose', 'nonsense'].map(k => ({ t: 'bossA', k, a: 'slam', s: 'Hello', x: 9.6, y: 2, z: -18, x0: 9.6, y0: 3, z0: -18, x1: 9.6, z1: -14, r: 4, r0: 2, d: 1.2, w: 1.5, f: 1.2, ph: 2, it: 'orange', ids: ['harry'], b: 'frienddd' })),
            { t: 'bossHit', d: 30, w: 1, p: [9.6, 3, -18] }, { t: 'bossP', hp: 3, kd: 2, out: 0, mk: 'harry' }];
          for (const base of BASE) { send({ ...base, f: 'frienddd' }); for (const k of Object.keys(base)) if (k !== 't') for (const j of J) { send({ ...base, f: 'frienddd', [k]: j }); if (++steps % 60 === 0) { try { RS.sim(0.05, 0.05); } catch (e) { out.thrown.push('sim after ' + base.t + '.' + k + ': ' + e.message); } } } }
          for (let i = 0; i < 40; i++) { try { RS.sim(0.1, 0.05); } catch (e) { out.thrown.push('sim after the boss messages: ' + e.message); break; } }
          out.boss = RS.director.boss ? { st: RS.director.boss.st, hp: RS.director.boss.hp, x: RS.director.boss.x } : null;
          if (out.boss && !(isFinite(out.boss.hp) && isFinite(out.boss.x))) out.nan.push('the boss: ' + JSON.stringify(out.boss));
        }
        // and the whole thing at once, and nothing at all
        for (const m of [{}, { t: null }, { t: 123 }, { t: {} }, { t: 'p' }, { t: 'p', f: 'frienddd' }, { t: 'leave' }, { t: 'leave', id: 'frienddd' }, { t: 'join' }, { t: 'host' }, { t: 'welcome' }, { t: 'welcome', players: 'x' }]) send(m);
        n.handle({ t: 'join', id: 'frienddd', name: 'FRIEND' });
        for (let i = 0; i < 60; i++) { send(pose({ ts: performance.now() + i * 50 })); try { RS.sim(0.05, 0.05); } catch (e) { out.thrown.push('sim at the end: ' + e.message); break; } }
        RS.scene.traverse(o => { if (o.position && !(isFinite(o.position.x) && isFinite(o.position.y) && isFinite(o.position.z))) out.nan.push(o.name || o.type); });
        const ph = RS.physics.world.bodies.filter(bd => !(isFinite(bd.position.x) && isFinite(bd.position.y) && isFinite(bd.position.z))).length;
        out.nanBodies = ph; out.player = [RS.player.head.x, RS.player.head.y, RS.player.head.z].every(isFinite); out.types = types.length; out.sent = steps; window.__curMsg = 'after the main fuzz'; window.__fdOn = true;
        return out;
      }, [asHost, boss]);
      console.log('  TIMELINE ' + (asHost ? 'host ' : 'guest ') + (r.tl || []).map(([t, at]) => t + '@' + new Date(at).toISOString().slice(14, 23)).join(' '));
      { const t0 = Date.now(); let lost = null; while (Date.now() - t0 < 100000) { const st = await p.evaluate(() => ({ lost: RS.renderer.getContext().isContextLost() || !!window.__glLost, need: window.__needReload || '' })).catch(e => ({ err: e.message.slice(0, 60) })); if (st.err || st.lost || st.need) { lost = st; break; } await new Promise(res => setTimeout(res, 2000)); }
        console.log('  RESULT ' + process.env.GROUP + ' ' + (lost ? 'LOST ' + JSON.stringify(lost) + ' after ' + Math.round((Date.now() - t0) / 1000) + 's' : 'ok for 100s') + ' | types: ' + r.mine);
        await p.context().close(); continue; }
      if (!boss) {
      // PROP HUNT: the same again with the game in Prop Hunt (its own messages), and a game dealt from nonsense
      await BIG('after fuzz');
      const ph = await p.evaluate(async () => {
        const n = RS.net, out = { thrown: [], nan: [], on: false };
        RS.newGame('prophunt'); for (let i = 0; i < 10; i++) RS.sim(0.05, 0.05); out.on = !!RS.director.prophunt;
        const J = [null, NaN, Infinity, -1, 0, 1e9, '', 'x', 'x'.repeat(3000), [], [NaN, NaN, NaN], [1, 2], [1, 2, 3], ['frienddd', 'meeeeeee'], [{ id: 'frienddd' }, { id: null }, 5], {}, { frienddd: 'keg', meeeeeee: 9 }, { x: [1, 2, 3] }, true];
        const types = ['warm', 'phFlash', 'phBang', 'phBots', 'phChk', 'phProp', 'phLock', 'phTaunt', 'phClue', 'phHello', 'phLobby', 'phRound', 'phGo', 'phClock', 'phFound', 'phHit', 'phHp', 'phShot', 'phMiss', 'phOut', 'phBack', 'phPts', 'phAuto', 'phEnd', 'phOver', 'phState'];
        const fields = ['v', 'p', 'k', 'id', 'y', 'on', 'i', 'n', 'list', 'seek', 'hide', 'lay', 'r', 'of', 'ht', 'st', 'tot', 'ph', 'left', 'by', 'hp', 'd', 't', 'why', 'rp', 'alive', 'stats', 'win', 'last', 'aw', 'round', 'kinds', 'locks', 'found', 'to'];
        const send = (m) => { try { n.handle(JSON.parse(JSON.stringify(m))); } catch (e) { out.thrown.push(`${m.t}.${Object.keys(m).filter(k => k !== 't' && k !== 'f').join(',')}: ${e.message}`); } };
        // (a round dealt by the friend, as if they were the host, so the hider and seeker messages have someone to be about)
        const deal = () => n.host ? (() => { try { RS.director.prophunt.hostStart(); } catch (e) { out.thrown.push('hostStart: ' + e.message); } })() : send({ t: 'phRound', f: n.hostId, r: 1, of: 4, seek: ['frienddd'], hide: ['meeeeeee'], list: [{ id: 'meeeeeee', name: 'ME', char: 'lewis' }, { id: 'frienddd', name: 'FRIEND', char: 'chloe' }], ht: 40, st: 150, lay: [0, 1, 1, 0.5, 1, NaN, 2, 0, 99, 3, 3, 3] });
        let steps = 0; deal(); RS.sim(0.05, 0.05);
        for (const t of types) for (const f of fields) for (const j of J) {
          send({ t, f: 'frienddd', [f]: j }); send({ t, f: 'strangerX', [f]: j }); if ((t === 'phRound' || t === 'phEnd' || t === 'phOver') && j === true) deal();
          if (++steps % 50 === 0) { try { RS.sim(0.05, 0.05); } catch (e) { out.thrown.push('sim after ' + t + '.' + f + ': ' + e.message); } }
        }
        for (const t of types) { send({ t }); send({ t, f: 'frienddd' }); }
        for (let i = 0; i < 40; i++) { try { RS.sim(0.05, 0.05); } catch (e) { out.thrown.push('sim at the end: ' + e.message); break; } }
        RS.scene.traverse(o => { if (o.position && !(isFinite(o.position.x) && isFinite(o.position.y) && isFinite(o.position.z))) out.nan.push(o.name || o.type); });
        out.player = [RS.player.head.x, RS.player.head.y, RS.player.head.z].every(isFinite); out.sent = steps;
        RS.newGame('roam'); for (let i = 0; i < 5; i++) RS.sim(0.05, 0.05); out.after = !RS.director.prophunt && !document.querySelector('#ph-ui');
        return out;
      });
      { const label = (asHost ? 'as host' : 'as guest') + ' in Prop Hunt';
        C.ok(ph.on, `${label}: Prop Hunt didn't start`); C.ok(!ph.thrown.length, `${label}: ${ph.thrown.length} hostile messages threw: ` + [...new Set(ph.thrown.map(x => x.slice(0, 120)))].slice(0, 8).join(' | '));
        C.ok(!ph.nan.length, `${label}: NaN positions: ${ph.nan.slice(0, 5).join(', ')}`); C.ok(ph.player, `${label}: the player's own position went NaN`); C.ok(ph.after, `${label}: Prop Hunt left things behind when the game changed`); }
      }
      if (!boss) {
      // SEARCH AND DESTROY: its own messages, with a round dealt by the host (us, or the friend)
      await BIG('after prophunt');
      const sd = await p.evaluate(async () => {
        const n = RS.net, out = { thrown: [], nan: [], on: false };
        RS.newGame('snd'); for (let i = 0; i < 10; i++) RS.sim(0.05, 0.05); out.on = !!RS.director.snd;
        const J = [null, NaN, Infinity, -1, 0, 1e9, '', 'x', 'constructor', '__proto__', 'x'.repeat(3000), [], [NaN, NaN, NaN], [1, 2], [1, 2, 3], ['frienddd', 'meeeeeee'], [['frienddd', 'F', 'chloe', 'B', 0], ['meeeeeee', 'ME', 'lewis', 'R', 0], 5, [null]], {}, { frienddd: [1, 2], meeeeeee: 9 }, { x: [1, 2, 3] }, true];
        const types = ['sdHello', 'sdGun', 'sdShot', 'sdHit', 'sdTake', 'sdPlant', 'sdDefuse', 'sdAct', 'sdWait', 'sdBuy', 'sdGrab', 'sdRound', 'sdGo', 'sdClock', 'sdDmg', 'sdKill', 'sdGot', 'sdPk', 'sdBomb', 'sdEnd', 'sdOver', 'sdState', 'sdBots', 'sdHp', 'sdLoad', 'sdCash', 'sdDrop', 'sdSmash', 'sdGlass', 'sdProj', 'end'];
        const fields = ['g', 'a', 'b', 'n', 'id', 'v', 'd', 'hs', 'z', 'wb', 'p', 'i', 's', 'k', 'on', 'list', 'r', 'win', 'half', 'sc', 'att', 'car', 'pk', 'sp', 'gn', 'ld', 'cash', 'hist', 'mv', 'bt', 'rt', 'sw', 'ph', 'left', 'bl', 'by', 'hp', 'ar', 'w', 'as', 'ds', 'st', 'why', 'mvp', 'mw', 'last', 'aw', 'round', 'fs', 'bomb', 'pkOn', 'over', 'drops', 'c', 'no', 'lines', 'to', 'gl'];
        const send = (m) => { try { n.handle(JSON.parse(JSON.stringify(m))); } catch (e) { out.thrown.push(`${m.t}.${Object.keys(m).filter(k => k !== 't' && k !== 'f').join(',')}: ${e.message}`); } };
        const deal = () => n.host ? (() => { try { const s = RS.director.snd; if (!s.H) s.hostStart(); } catch (e) { out.thrown.push('hostStart: ' + e.message); } })()
          : send({ t: 'sdRound', f: n.hostId, r: 1, win: 4, half: 3, att: 'R', car: 'frienddd', list: [['meeeeeee', 'ME', 'lewis', 'R', 0], ['frienddd', 'FRIEND', 'chloe', 'B', 0], ['bot0', 'BOT', 'noah', 'B', 1]], pk: [['ammo', 1, 1], ['kebab', NaN, 2], ['constructor', 1, 1]], sp: { meeeeeee: [1, 1, 0] }, gn: { bot0: 'gravy' }, ld: { meeeeeee: ['monstor', 'ketchup'], bot0: ['gravy', 'constructor'], frienddd: 5 }, cash: { meeeeeee: 3000, frienddd: 'x' }, hist: [['R', 'boom'], 5, null], bt: 12, rt: 115 });
        let steps = 0; deal(); RS.sim(0.05, 0.05);
        for (const t of types) for (const f of fields) for (const j of J) {
          send({ t, f: 'frienddd', [f]: j }); send({ t, f: 'strangerX', [f]: j }); if ((t === 'sdRound' || t === 'sdEnd' || t === 'sdOver') && j === true) deal();
          if (++steps % 50 === 0) { try { RS.sim(0.05, 0.05); } catch (e) { out.thrown.push('sim after ' + t + '.' + f + ': ' + e.message); } }
        }
        for (const t of types) { send({ t }); send({ t, f: 'frienddd' }); }
        for (let i = 0; i < 40; i++) { try { RS.sim(0.05, 0.05); } catch (e) { out.thrown.push('sim at the end: ' + e.message); break; } }
        RS.scene.traverse(o => { if (o.position && !(isFinite(o.position.x) && isFinite(o.position.y) && isFinite(o.position.z))) out.nan.push(o.name || o.type); });
        out.player = [RS.player.head.x, RS.player.head.y, RS.player.head.z].every(isFinite); out.sent = steps;
        RS.newGame('roam'); for (let i = 0; i < 5; i++) RS.sim(0.05, 0.05); out.after = !RS.director.snd && !document.querySelector('#sd-ui') && !document.body.classList.contains('snd');
        return out;
      });
      { const label = (asHost ? 'as host' : 'as guest') + ' in Search & Destroy';
        C.ok(sd.on, `${label}: Search & Destroy didn't start`); C.ok(!sd.thrown.length, `${label}: ${sd.thrown.length} hostile messages threw: ` + [...new Set(sd.thrown.map(x => x.slice(0, 120)))].slice(0, 8).join(' | '));
        C.ok(!sd.nan.length, `${label}: NaN positions: ${sd.nan.slice(0, 5).join(', ')}`); C.ok(sd.player, `${label}: the player's own position went NaN`); C.ok(sd.after, `${label}: Search & Destroy left things behind when the game changed`); }
      }
      // WHO MAY SAY WHAT (as a guest): a player's message dressed up as the room's own ("you're the host", "X left") is
      // dropped; the host's messages from anyone but the host are dropped; another tab taking this player over stops this
      // game, and one of this game's own tries taking over doesn't
      if (!asHost && !boss) {
        const w = await p.evaluate(() => {
          const n = RS.net, out = {}; n.id = 'meeeeeee'; n.host = false; n.hostId = 'frienddd'; n.status = 'on'; n.wanted = true;      // (as it was before all the nonsense above)
          n.handle({ t: 'join', id: 'otherrr1', name: 'OTHER' }); n.handle({ t: 'join', id: 'frienddd', name: 'FRIEND' });
          // (the line itself: a pretend socket, so what comes in goes through exactly what a real one's does)
          const fakeOpen = () => { const Real = window.WebSocket; window.WebSocket = class { constructor(u) { this.url = u; this.readyState = 1; window.__fws = this; } send() {} close() { this.readyState = 3; } }; try { n.relay = 'ws://pretend'; n.open(); } finally { window.WebSocket = Real; } return window.__fws; };
          const ws = fakeOpen(), recv = (d) => ws.onmessage({ data: d });
          recv('{"f":"otherrr1","t":"host","id":"otherrr1","name":"EVIL"}'); recv('{"f":"otherrr1","t":"leave","id":"frienddd"}');
          out.host = n.hostId; out.friend = n.players.has('frienddd');
          RS.director.timeLeft = 50; recv('{"f":"otherrr1","t":"dir","mode":"roam","left":777,"hud":""}'); out.dirOther = RS.director.timeLeft;
          recv('{"f":"frienddd","t":"dir","mode":"roam","left":555,"hud":""}'); out.dirHost = RS.director.timeLeft;
          const gone = []; n.on.gone = (why) => gone.push(why); n.wanted = true;
          recv('{"t":"bye","why":"replaced","by":"' + (n.cns ? n.cns[n.cns.length - 1] : '') + '"}'); out.ownTry = n.status; n.leave();
          n.status = 'on'; n.wanted = true; const ws2 = fakeOpen(); ws2.onmessage({ data: '{"t":"bye","why":"replaced","by":"othertab"}' }); out.otherTab = [n.status, n.wanted, gone.join()]; n.leave();
          return out; });
        C.ok(w.host === 'frienddd' && w.friend, `a player's message dressed up as the room's own was believed: host ${w.host}, friend still in: ${w.friend}`);
        C.ok(w.dirOther !== 777 && w.dirHost === 555, `the host's clock was taken from a player who isn't the host (${w.dirOther}), or not from the host (${w.dirHost})`);
        C.ok(w.ownTry === 'reconnecting' && w.otherTab[0] === 'off' && !w.otherTab[1] && w.otherTab[2] === 'replaced', `taken over by another tab, or by its own try: ${JSON.stringify(w)}`);
        // a try to get back in that the page held up (loading a level: its timer comes late, its news queued behind) gets its
        // time again; one that's simply hanging is dropped after its time and a fresh one made (2.31.292)
      await BIG('after S&D and w');
        const navs0 = p.navs.length; console.log('  TR START', new Date().toISOString().slice(11, 23), JSON.stringify(await p.evaluate(() => ({ heap: performance.memory && Math.round(performance.memory.usedJSHeapSize / 1e6), lost: RS.renderer.getContext().isContextLost(), upd: !!window.__updateReady, need: window.__needReload || '', mode: RS.director.mode }))));
        const tr = await p.evaluate(async () => {
          const n = RS.net, Real = window.WebSocket, c = { made: 0, closed: 0 };
          window.WebSocket = class { constructor(u) { this.url = u; this.readyState = 0; c.made++; } send() {} close() { this.readyState = 3; c.closed++; } };
          try { n.wanted = true; n.id = 'meeeeeee'; n.status = 'reconnecting'; n.tries = 0; n.lostAt = performance.now(); n.relay = 'ws://pretend'; n.open();
            const t = performance.now(); while (performance.now() - t < 6500) { /* held up */ }
            await new Promise(r => setTimeout(r, 300)); const held = { ...c }, t1 = performance.now();
            while (c.made < 2 && performance.now() - t1 < 20000) await new Promise(r => setTimeout(r, 200));      // (its time, three more at most, then a fresh try)
            return { held, after: { ...c } };
          } finally { window.WebSocket = Real; n.leave(); } })
          .catch(async (e) => {      // (the page went somewhere else meanwhile (GitHub's machines, every run since 2.31.294): where, and why the game says it started again)
            await p.waitForLoadState('domcontentloaded').catch(() => {}); const why = await p.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('rs_seamless') || 'null'); } catch (er) { return null; } }).catch(() => null);
            console.log('  TR FAILED', new Date().toISOString().slice(11, 23)); for (const l of p.ring) console.log('    | ' + l);
            return { err: e.message.split('\n')[0].slice(0, 120), to: p.navs.slice(navs0), why: why && why.why, crashes: p.crashes.map(c => c.k + ': ' + String(c.m || '').slice(0, 60)).slice(-6), held: {}, after: {} }; });
        C.ok(tr.held.closed === 0 && tr.after.closed >= 1 && tr.after.made >= 2, `a try to get back in that the page held up was dropped, or a hanging one never was: ${JSON.stringify(tr)}`);
      }
      const label = (asHost ? 'as host' : 'as guest') + (boss ? ' (boss fight)' : '');
      C.ok(!r.thrown.length, `${label}: ${r.thrown.length} hostile messages threw: ` + [...new Set(r.thrown.map(x => x.replace(/: .*/, m => m.slice(0, 90))))].slice(0, 8).join(' | '));
      C.ok(!r.nan.length && !r.nanBodies, `${label}: NaN positions after the attack: ${r.nan.slice(0, 5).join(', ')} / ${r.nanBodies} physics bodies`);
      C.ok(r.player, `${label}: the player's own position went NaN`);
      C.ok(!p.errors.length, `${label}: page errors: ` + [...new Set(p.errors)].slice(0, 4).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
