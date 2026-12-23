// THE DEMO TEST'S EYES AND HANDS IN A REAL GAME (page.addInitScript, after netmeter.js and autopilot.js; tests/demo4g.test.mjs):
// window.__dm, on the clock every page and Node share (performance.timeOrigin + now: the same machine).
//   start(o)    from now on this game plays itself and is watched: o.pilot (a seed; 0 = stands still), o.draw (ms between
//               the frames really drawn; 0 = none). The game's own loop keeps running untouched, only the drawing is
//               skipped (the matrices are still worked out, as a draw does), so a frame's script time is the game's own
//               and the test machine's missing graphics chip isn't in it
//   take()      what's been seen since the last take: S (each frame, 30 a second at most: t, S&D phase and round, alive,
//               me, others { id: [x, z] } as drawn), marks (phase, mode, line and host changes), long (every task over
//               50ms: when, how long, how much of it was drawing, and which script), hits (S&D: my hit sent -> the host's
//               word back), pings
// In S&D the pilot plays like a person: buys a gun, heads for a site, plants, defuses, turns to whoever it can see and
// fires in bursts; in the other modes it's lib/autopilot.js.
(() => {
  if (window.__dm) return;
  const now = () => performance.timeOrigin + performance.now();
  const D = window.__dm = { on: false, opt: {}, S: [], marks: [], hits: [], wait: [], pings: [], draws: [], loaf: [], prog: [], errs: 0, sent: {} };
  const mark = (k, v) => { D.marks.push([Math.round(now()), k, v]); if (D.marks.length > 4000) D.marks.shift(); };
  const last = {}; const note = (k, v) => { const s = String(v); if (last[k] !== s) { last[k] = s; mark(k, v); } };
  // which script held the page up (Chromium's own long animation frame report)
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { D.loaf.push({ t: performance.timeOrigin + e.startTime, ms: Math.round(e.duration), by: (e.scripts || []).slice().sort((a, b) => b.duration - a.duration).slice(0, 2).map(s => `${s.invoker || s.invokerType} ${s.sourceFunctionName || ''} ${(s.sourceURL || '').replace(/^.*\//, '').replace(/\?.*/, '')} ${Math.round(s.duration)}ms`) }); if (D.loaf.length > 1500) D.loaf.shift(); } }).observe({ type: 'long-animation-frame', buffered: true }); } catch (e) {}

  // ---- the line, and S&D's hits
  // (bodies made and let go, with how long each took: making them all again is a freeze of its own)
  const hookBodies = (net) => { const m0 = net.makeAvatar; if (m0 && !m0.__dm) { const f = net.makeAvatar = function (q) { const a = performance.now(), r = m0.call(this, q); mark('body', `made for ${String(q && q.id).slice(0, 4)} ${Math.round(performance.now() - a)}ms`); return r; }; f.__dm = true; }
    if (!net.__dmDrop) { net.__dmDrop = true; const d0 = net.drop; net.drop = function (id) { const q = this.players.get(id); mark('body', `${q && q.avatar ? 'let go' : 'left, had none'} ${String(id).slice(0, 4)}`); return d0.call(this, id); }; } };
  const hookNet = (net) => { if (net.__dm) return; net.__dm = true;
    const s0 = net.send, h0 = net.handle;
    net.send = function (m) { if (m && m.t === 'sdHit') { D.wait.push([now(), String(m.v)]); if (D.wait.length > 300) D.wait.shift(); D.sent.hit = (D.sent.hit || 0) + 1; } else if (m && (m.t === 'sdShot' || m.t === 'sdProj') && !m.id) D.sent.shot = (D.sent.shot || 0) + 1; return s0.call(this, m); };
    net.handle = function (m) {
      if (m && (m.t === 'sdDmg' || m.t === 'sdKill') && m.by != null && String(m.by) === String(this.id)) { const i = D.wait.findIndex(w => w[1] === String(m.v)); if (i >= 0) { const w = D.wait.splice(i, 1)[0]; D.hits.push([Math.round(w[0]), Math.round(now() - w[0])]); } }
      else if (m && (m.t === 'leave' || m.t === 'join' || m.t === 'welcome' || m.t === 'restart')) mark(m.t, m.id || m.mode);
      if (m && /^(sdRound|sdGo|sdBomb|sdKill|sdState|sdEnd|sdOver|sdWait|sdBlast|sdGlass|host|bye|setup|warm|char|phRound|phGo|phFound|phEnd|imDeal|imDead|imMeet)$/.test(m.t)) mark('msg', m.t + (m.st ? ' ' + m.st : '') + (m.v != null ? ' ' + String(m.v).slice(0, 4) : ''));
      return h0.call(this, m); }; };

  // ---- S&D, played like a person
  let ap = null;
  const pilotNew = (seed) => { let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { rnd, path: [], goal: null, tg: null, lookT: 0, seeT: 0, burstT: 0, fire: false, round: 0, side: 1, sideT: 0, stuckT: 0, last: null, err: [0, 0], lineT: 0 }; };
  const turn = (P, yaw, pitch, k) => { let dy = yaw - (P.rig.rotation.y || 0) - P.flatYaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; P.flatYaw += dy * k; if (pitch != null) P.flatPitch += (pitch - P.flatPitch) * k; return dy; };
  const sdPlay = (s, dt) => {
    const P = RS.player, nav = RS.room && RS.room.nav, A = ap, me = s.mine(); if (!P || !P.flatMode || !nav || !me) return; const stop = () => { P.flatMove = { x: 0, z: 0 }; P.sprint = false; };
    if (A.round !== s.round) { A.round = s.round; A.path = []; A.goal = null; A.tg = null; A.buyT = 0.8 + A.rnd() * 3; A.site = A.rnd() < 0.5 ? 'A' : 'B'; }
    if (s.phase === 'buy') { stop(); if (A.buyT > 0 && (A.buyT -= dt) <= 0) { try { const guns = ['monstor', 'beans', 'cheese', 'gravy', 'baguette']; s.pickGun(guns[Math.floor(A.rnd() * guns.length)]); } catch (e) {} s.closePicker(); } return; }
    if (s.phase !== 'live' || !me.alive) { stop(); s.my.firing = false; return; }
    if (s.pickOpen) s.closePicker();
    if (s.my.act) { stop(); return; }
    const w = D.opt.peace ? null : s.actWhat(); if (w && w.k !== 'grab' && !A.tg) { stop(); s.actHeld = true; s.startAct(); return; }
    // whoever's in sight, the nearest, looked for a few times a second
    if (D.opt.peace) A.tg = null; else if ((A.lookT -= dt) <= 0) { A.lookT = 0.15; let best = null, bd = 28; const q = P.head.clone(), from = P.head.clone();
      for (const [id, f] of s.F) { if (!f.alive || f.gone || f.team === me.team || !s.headOf(id, q)) continue; const d = from.distanceTo(q); if (d < bd && s.canSee(from, q)) { bd = d; best = id; } }
      if (best !== A.tg) { A.tg = best; A.seeT = 0.25 + A.rnd() * 0.35; } }
    if (A.tg) { const q = P.head.clone(), f = s.F.get(A.tg);
      if (!f || !f.alive || !s.headOf(A.tg, q)) A.tg = null;
      else { const dx = q.x - P.head.x, dz = q.z - P.head.z, d = Math.max(0.3, Math.hypot(dx, dz)); if (A.rnd() < dt * 3) A.err = [(A.rnd() - 0.5) * 0.09, (A.rnd() - 0.5) * 0.07];
        turn(P, Math.atan2(-dx, -dz) + A.err[0], Math.atan2(q.y - 0.28 - P.head.y, d) + A.err[1], Math.min(1, dt * 9));
        if ((A.sideT -= dt) <= 0) { A.sideT = 0.6 + A.rnd(); A.side = [-1, 0, 1][Math.floor(A.rnd() * 3)]; } P.flatMove = { x: 0.7 * A.side, z: 0 }; P.sprint = false; A.path = [];
        if ((A.seeT -= dt) <= 0) { if ((A.burstT -= dt) <= 0) { A.fire = !A.fire; A.burstT = A.fire ? 0.4 + A.rnd() * 1.1 : 0.25 + A.rnd() * 0.6; if (A.fire) s.fire(); s.my.firing = A.fire; } else if (A.fire && s.fireMode() !== 'auto' && A.rnd() < dt * 5) s.fire(); }
        return; } }
    s.my.firing = false; A.fire = false;
    // nobody about: where a person would go
    const b = s.bomb, att = me.team === s.att; let g;
    if (att && b.st === 'dropped' && b.p) g = b.p; else if (b.st === 'planted' && b.p) g = b.p; else g = s.M[A.site];
    if (!A.goal || Math.hypot(A.goal[0] - g[0], A.goal[1] - g[1]) > 0.5) { A.goal = [g[0], g[1]]; A.path = []; }
    if (!A.path.length) { const near = Math.hypot(P.head.x - g[0], P.head.z - g[1]) < 1.6, r = near ? 5 : 0.6; let p = null; for (let k = 0; k < 6 && !(p && p.length); k++) p = nav.path(P.head.x, P.head.z, g[0] + (A.rnd() - 0.5) * 2 * r, g[1] + (A.rnd() - 0.5) * 2 * r); A.path = p ? p.map(v => ({ x: v.x, z: v.y })) : []; if (!A.path.length) { stop(); return; } }
    const n = A.path[0], dx = n.x - P.head.x, dz = n.z - P.head.z; if (Math.hypot(dx, dz) < 0.4) { A.path.shift(); return; }
    const dy = turn(P, Math.atan2(-dx, -dz), -0.05, Math.min(1, dt * 8)); P.flatMove = { x: 0, z: Math.abs(dy) > 1.2 ? -0.3 : -1 };
    if (A.last && Math.hypot(P.head.x - A.last.x, P.head.z - A.last.z) < 0.02 * dt * 60) { if ((A.stuckT += dt) > 1.2) { A.path = []; A.goal = null; A.site = A.site === 'A' ? 'B' : 'A'; A.stuckT = 0; } } else A.stuckT = 0;
    A.last = { x: P.head.x, z: P.head.z };
  };

  // ---- IMPOSTER, played like a person: the crew walk to their jobs and do them (a few seconds each), report a body, an
  // imposter goes for whoever's nearest; at a meeting they skip or vote for somebody, once the vote's open
  const walkTo = (x, z, dt, near = 0.5) => { const P = RS.player, nav = RS.room.nav, A = ap; if (Math.hypot(P.head.x - x, P.head.z - z) < near) { P.flatMove = { x: 0, z: 0 }; A.path = []; return true; }
    if (!A.path.length || !A.goal || Math.hypot(A.goal[0] - x, A.goal[1] - z) > 1) { A.goal = [x, z]; const p = nav.path(P.head.x, P.head.z, x, z); A.path = p ? p.map(v => ({ x: v.x, z: v.y })) : []; if (!A.path.length) { P.flatMove = { x: 0, z: 0 }; return false; } }
    const n = A.path[0], dx = n.x - P.head.x, dz = n.z - P.head.z; if (Math.hypot(dx, dz) < 0.35 && A.path.length > 1) { A.path.shift(); return false; } const dy = turn(P, Math.atan2(-dx, -dz), -0.05, Math.min(1, dt * 8)); P.flatMove = { x: 0, z: Math.abs(dy) > 1.2 ? -0.3 : -1 };
    if (A.last && Math.hypot(P.head.x - A.last.x, P.head.z - A.last.z) < 0.02 * dt * 60) { if ((A.stuckT += dt) > 1.5) { A.path = []; A.goal = null; A.stuckT = 0; A.skip = (A.skip || 0) + 1; } } else A.stuckT = 0; A.last = { x: P.head.x, z: P.head.z }; return false; };
  let TASKS = null;
  const imPlay = (s, dt) => { const P = RS.player, A = ap, me = s.mine(); if (!P || !P.flatMode || !RS.room.nav) return; const stop = () => { P.flatMove = { x: 0, z: 0 }; }; if (!TASKS) { TASKS = new Map(); import('./js/imposter.js').then(m => { for (const t of m.TASKS) TASKS.set(t.id, t); }); }
    if (s.phase === 'meeting') { stop(); const M = s.meeting; if (M && me && me.alive && !M.myVote && !M.res && Date.now() / 1000 > (A.voteAt || 0) && performance.now() / 1000 > M.open + 0.5) { A.voteAt = Date.now() / 1000 + 3; const l = [...s.players.values()].filter(p => p.alive && !p.left && p.id !== s.me), v = A.rnd() < 0.5 || !l.length ? 'skip' : l[Math.floor(A.rnd() * l.length)].id; M.myVote = v; s.ask('imV', { v }); } return; }
    if (s.phase !== 'play' || !me) { stop(); return; }
    if (A.doing) { stop(); if ((A.doT -= dt) <= 0) { s.ask('imT', { task: A.doing }); A.did = A.did || new Set(); A.did.add(A.doing); A.doing = null; } return; }
    const n = s.near(); if (n.body && me.alive) { if (A.rnd() < dt * 2) s.doReport(); stop(); return; }
    if (me.imp && me.alive) { let best = null, bd = 1e9; for (const p of s.players.values()) { if (p.id === s.me || !p.alive || p.realImp || p.imp) continue; const q = s.posOf(p.id); if (!q) continue; const d = Math.hypot(q.x - P.head.x, q.z - P.head.z); if (d < bd) { bd = d; best = q; } }
      if (s.killCD <= 0 && n.victim) { s.doKill(); return; } if (best && s.killCD < 6) { walkTo(best.x, best.z, dt, 1.0); return; } const t = TASKS.get((me.tasks || [])[0]) || [...TASKS.values()][A.skip || 0]; if (t) walkTo(t.at[0], t.at[1], dt); else stop(); return; }
    const todo = (me.tasks || []).filter(id => !me.done.has(id) && !(A.did && A.did.has(id) && A.rnd() > dt * 0.2)), id = todo[(A.skip || 0) % Math.max(1, todo.length)], T = id && TASKS.get(id); if (!T) { stop(); return; } if (walkTo(T.at[0], T.at[1], dt, 1.1)) { A.doing = id; A.doT = 3 + A.rnd() * 3; } };
  // ---- PROP HUNT: a hider finds a spot and locks in, runs when it's been shot; a seeker walks about shooting at things (a hider near by, now and then)
  const phPlay = (s, dt) => { const P = RS.player, A = ap, me = s.mine(), nav = RS.room.nav; if (!P || !P.flatMode || !nav || !me) return; const stop = () => { P.flatMove = { x: 0, z: 0 }; };
    if (A.round !== s.round) { A.round = s.round; A.spot = null; A.shotT = 2; } if (!A.spot || A.newT < 0) { let k = 0, c = null; for (let i = 0; i < 60 && !c; i++) { k = Math.floor(A.rnd() * nav.free.length); if (nav.free[k]) c = nav.center(k); } A.spot = c ? [c.x, c.y] : [P.head.x, P.head.z]; A.newT = 12; } A.newT -= dt;
    if (me.role === 'seeker') { if (s.phase !== 'seek') { stop(); return; } if (walkTo(A.spot[0], A.spot[1], dt, 0.8)) A.newT = -1; if ((A.shotT -= dt) <= 0) { A.shotT = 0.7 + A.rnd() * 1.6; let b = null, bd = 12; for (const [id, pr] of s.props || []) { if (!pr || pr.gone || !pr.pos) continue; const d = Math.hypot(pr.pos.x - P.head.x, pr.pos.z - P.head.z); if (d < bd) { bd = d; b = pr; } void id; } if (b && A.rnd() < 0.5) turn(P, Math.atan2(-(b.pos.x - P.head.x), -(b.pos.z - P.head.z)), Math.atan2(b.pos.y + 0.3 - P.head.y, Math.max(0.5, bd)), 1); s.doCheck(); } return; }
    if (me.role !== 'hider' || me.found) { if (walkTo(A.spot[0], A.spot[1], dt, 0.8)) A.newT = -1; return; }
    if (me.locked) { stop(); A.newT = 12; return; } if (walkTo(A.spot[0], A.spot[1], dt, 0.6)) { A.newT = 12; if (!A.lockAt || performance.now() - A.lockAt > 2000) { A.lockAt = performance.now(); s.toggleLock(); } } };

  // ---- each frame
  let lastS = 0, lastPing = 0, drew = 0, drawing = false, nProg = 0;
  const frame = (dt) => {
    const t = now(), R = window.RS, d = R.director, n = R.net, P = R.player, s = d && d.snd; if (!d || !n || !P) return;
    hookNet(n); hookBodies(n);
    note('mode', d.fullMode || d.mode); note('line', n.status); note('hosting', !!n.host); note('hostId', n.hostId); note('in', n.players.size + 1);
    const m = s || d.imposter || d.prophunt || null; note('phase', m ? `${m.round || 0} ${m.phase}` : '-'); if (s) { const me = s.mine(); note('alive', !!(me && me.alive)); note('sc', s.sc ? `${s.sc.R}-${s.sc.B}` : '-'); }
    // (whose bodies are made, of S&D's bots and the players: a page just loaded again is short of them for a while)
    if (s && t - (D.bodyT || 0) > 100) { D.bodyT = t; try { let b = 0, bm = 0, q = 0, qm = 0; for (const f of s.F.values()) if (f.bot) { b++; const u = s.puppets.get(f.id); if (u && u.c && u.c.rag && u.c.rag.mesh) bm++; } for (const o of n.players.values()) { q++; const v = o.avatar; if (v && v.c && v.c.rag && v.c.rag.mesh) qm++; } note('bodies', `${bm}/${b} bots, ${qm}/${q} players`); note('cover', s.covering ? 'up' : 'gone'); } catch (e) { note('bodies', '?'); } }
    if (R.renderer.info && R.renderer.info.programs && R.renderer.info.programs.length !== nProg) { D.prog.push([Math.round(t), R.renderer.info.programs.length - nProg]); nProg = R.renderer.info.programs.length; }
    if (t - lastPing > 1000) { lastPing = t; if (n.status === 'on' && n.rtt) D.pings.push(Math.round(n.rtt)); }
    drawing = !!(D.on && D.opt.draw && t - drew > D.opt.draw); if (drawing) drew = t;
    // (a hit still unanswered: its target down by then (someone else got them first), or still up: a hit lost)
    for (let i = D.wait.length - 1; i >= 0; i--) { const w = D.wait[i], age = t - w[0]; if (age > 1500 && w[2] == null) { const f = s && (s.F.get(w[1]) || s.F.get(+w[1])); w[2] = f && f.alive ? 1 : 0; } if (age > 5000) { D.wait.splice(i, 1); if (w[2]) D.unheard = (D.unheard || 0) + 1; else D.gone = (D.gone || 0) + 1; } }
    if (!D.on) return;
    if (D.opt.pilot && m && d.running) { if (!ap) ap = pilotNew(D.opt.pilot); const t9 = performance.now(); try { if (s) sdPlay(s, dt); else if (d.imposter) imPlay(d.imposter, dt); else phPlay(d.prophunt, dt); } catch (e) { if (D.errs++ < 3) mark('pilot error', String(e.stack || e).slice(0, 200)); } const w9 = performance.now() - t9; if (w9 > 40) mark('pilot', `the test's own pilot took ${Math.round(w9)}ms`); }
    if (t - lastS < 30) return; lastS = t;
    const o = {}; for (const p of n.players.values()) { const av = p.avatar; if (av && av.headPos) { try { const h = av.headPos(); o[p.id] = [Math.round(h.x * 1000) / 1000, Math.round(h.z * 1000) / 1000]; } catch (e) {} } }
    const me = s && s.mine(); D.S.push({ t, id: n.id, ph: s ? s.phase : m ? m.phase : '-', r: m ? m.round || 0 : 0, al: s ? (me && me.alive ? 1 : 0) : 1, me: [Math.round(P.head.x * 1000) / 1000, Math.round(P.head.z * 1000) / 1000], o, dead: s ? [...s.F].filter(([, f]) => !f.alive).map(([id]) => String(id)) : [] });
    if (D.S.length > 6000) D.S.splice(0, 3000);
  };
  let was = null;
  setInterval(() => { const R = window.RS; if (!R || !R.onFrame || R === was || !R.renderer) return; was = R; R.onFrame.push(frame);
    const r = R.renderer; if (!r.__dm) { r.__dm = true; const R0 = r.render; r.render = function (sc, cam) {
      if (!D.on || drawing || !(R.director && R.director.running)) { const a = performance.now(); try { return R0.call(this, sc, cam); } finally { const ms = performance.now() - a; if (ms > 20) { D.draws.push([now() - ms, ms]); if (D.draws.length > 3000) D.draws.shift(); } } }
      if (sc && sc.matrixWorldAutoUpdate !== false && sc.updateMatrixWorld) sc.updateMatrixWorld(); if (cam && !cam.parent && cam.updateMatrixWorld) cam.updateMatrixWorld(); }; }
    if (D.on && D.opt.pilot && window.__apStart) { try { window.__ap && window.__apStop(); } catch (e) {} generic(); } }, 100);
  // (lib/autopilot.js for the other modes: it lets go while S&D's on)
  const generic = () => { window.__apStart(D.opt.pilot, { chat: false, punch: !!D.opt.punch }); const t0 = window.__ap.tick; if (t0 && was) { const i = was.onFrame.indexOf(t0); if (i >= 0) was.onFrame[i] = (dt) => { if (!(RS.director && (RS.director.snd || RS.director.imposter || RS.director.prophunt))) t0(dt); }; } };
  D.start = (o = {}) => { D.opt = { ...o }; D.on = true; if (o.pilot && window.RS && RS.onFrame) generic(); if (o.pr && window.RS) RS.renderer.setPixelRatio(o.pr); };
  D.stop = () => { D.on = false; };
  D.take = () => { const N = window.__nm, long = (N ? N.long : []).map(l => { let dr = 0; for (const [a, ms] of D.draws) { const x = Math.max(a, l.t), y = Math.min(a + ms, l.t + l.ms); if (y > x) dr += y - x; } const f = D.loaf.find(q => q.t < l.t + l.ms && q.t + q.ms > l.t); return { t: l.t, ms: l.ms, draw: Math.round(dr), by: f ? f.by : [] }; });
    const fk = D.fk || {}; D.fk = {}; const out = { fk, S: D.S, marks: D.marks, hits: D.hits, pings: D.pings, long, prog: D.prog, sent: { ...D.sent }, unheard: D.unheard || 0, gone: D.gone || 0, errs: D.errs, drops: window.RS && RS.net ? RS.net.drops || 0 : 0, id: window.RS && RS.net ? RS.net.id : null };
    D.S = []; D.marks = []; D.hits = []; D.pings = []; D.prog = []; D.draws = []; D.loaf = []; if (N) N.long.length = 0; return out; };
  // the game's own fake players, run in this page (js/fakeplayers.js), each on its own pretend line; where each really was is kept
  D.fakes = async (code, n, base) => { const m = await import('./js/fakeplayers.js'); let k = 0; const c = window.__fakes = m.startFakePlayers(code, n, { toString: () => `${base}FK${k++ % n}` }); D.fk = {};
    setInterval(() => { const t = now(); for (const b of c.bots) if (b.id && b.pos && b.alive !== false) { const L = D.fk[b.id] || (D.fk[b.id] = []); L.push([t, Math.round(b.pos.x * 1000) / 1000, Math.round(b.pos.z * 1000) / 1000]); if (L.length > 4000) L.shift(); } }, 40); };
  // (a fixed piece of work, for how fast this machine is, and which process this page is)
  D.spin = (n = 6e7) => { const a = performance.now(); let x = 1, y = 0; for (let i = 0; i < n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; y += (x & 255) * 0.5; } return [performance.now() - a, y]; };
  // PLAY pressed the moment it's there (after a reload: a person taps it as soon as they see it); when it came up is marked
  D.tapPlay = () => { const h = setInterval(() => { const st = document.getElementById('start'); if (!(window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'))) return; const bt = document.querySelector('#play-flat');
    if (bt && bt.offsetParent) { note('play', 'up'); bt.click(); } if (RS.director && RS.director.running) { mark('playing', 1); clearInterval(h); } }, 100); };
})();
