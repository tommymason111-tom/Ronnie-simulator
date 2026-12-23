// In the page, for tests/lastman.test.mjs (added with addInitScript, after glmem.js and memmeter.js): counts what the game
// sends to the graphics chip, plays, makes and changes on the page, and plays Search & Destroy as an iPhone's owner did when
// Safari closed it (2026-12-23): shop shut, the enemies down one by one, then across the pub to the last of them.
(() => {
  const now = () => performance.timeOrigin + performance.now();
  const L = window.__lm = { ev: [], n: { frames: 0, texUp: 0, texB: 0, bufUp: 0, bufB: 0, starts: 0, nodes: 0, canvas: 0, reads: 0, dom: 0, fires: 0 }, dom: {}, warns: {}, rounds: 0, state: 'wait', gap: 0 };
  const mark = (k, v) => { L.ev.push([now(), k, v == null ? '' : String(v)]); }, wrap = (o, k, f) => { const g = o && o[k]; if (typeof g === 'function') o[k] = function (...a) { try { f(a, this); } catch (e) { /* counting only */ } return g.apply(this, a); }; };
  const size = (a) => { for (const x of a) if (x && x.byteLength != null) return x.byteLength; const s = a[a.length - 1]; return s && s.width ? s.width * s.height * 4 : 0; };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const p = C.prototype;
    for (const k of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'texSubImage3D', 'texImage3D']) wrap(p, k, (a) => { const b = size(a); if (b) { L.n.texUp++; L.n.texB += b; } });
    for (const k of ['bufferData', 'bufferSubData']) wrap(p, k, (a) => { L.n.bufUp++; L.n.bufB += typeof a[1] === 'number' ? 0 : size(a.slice(1, 3)); });
    wrap(p, 'readPixels', () => { L.n.reads++; }); }
  if (window.AudioScheduledSourceNode) wrap(AudioScheduledSourceNode.prototype, 'start', () => { L.n.starts++; }); if (window.AudioBufferSourceNode && AudioBufferSourceNode.prototype.hasOwnProperty('start')) wrap(AudioBufferSourceNode.prototype, 'start', () => { L.n.starts++; });
  if (window.BaseAudioContext) for (const k of Object.getOwnPropertyNames(BaseAudioContext.prototype)) if (/^create(?!Buffer$|PeriodicWave)/.test(k)) wrap(BaseAudioContext.prototype, k, () => { L.n.nodes++; });
  wrap(Document.prototype, 'createElement', (a) => { if (String(a[0]).toLowerCase() === 'canvas') L.n.canvas++; }); if (window.CanvasRenderingContext2D) wrap(CanvasRenderingContext2D.prototype, 'getImageData', () => { L.n.reads++; });
  for (const k of ['warn', 'error']) wrap(console, k, (a) => { const t = a.map(x => String(x && x.message || x)).join(' ').slice(0, 90); L.warns[t] = (L.warns[t] || 0) + 1; });
  const name = (e) => { for (let q = e, i = 0; q && i < 6; q = q.parentElement, i++) if (q.id) return '#' + q.id + (q === e ? '' : ' ' + e.nodeName.toLowerCase() + (e.className && e.className.split ? '.' + e.className.split(' ')[0] : '')); return e.nodeName; };
  addEventListener('DOMContentLoaded', () => new MutationObserver((M) => { L.n.dom += M.length; for (const m of M) { const t = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!t) continue; const k = name(t) + (m.type === 'attributes' ? ' ' + m.attributeName : ' ' + m.type); L.dom[k] = (L.dom[k] || 0) + 1; } }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }));

  // the pub's rooms, on its plan (js/levels/pub.js INSIDE, in its pixels)
  const S = 0.024, ROOMS = [['mens', 175, 305, 415, 465], ['disabled loo', 215, 465, 355, 605], ['toilet corridor', 355, 465, 415, 605], ['womens', 415, 345, 615, 605], ['entrance', 615, 385, 835, 605], ['pub floor', 195, 605, 855, 1305], ['behind the bar', 855, 975, 895, 1305], ['staff room', 855, 690, 1045, 975], ['back room', 895, 975, 1045, 1305], ['conservatory', 195, 1305, 795, 1645], ['gambling room', 795, 1305, 975, 1620], ['kitchen', 0, 605, 195, 1060], ['restaurant entrance', 0, 1060, 195, 1190]];
  const roomAt = (x, z) => { const px = x / S + 600, py = z / S + 975; for (const [n, a, b, c, d] of ROOMS) if (px >= a && px < c && py >= b && py < d) return n; return py >= 1645 ? 'garden' : px < 0 ? 'restaurant' : 'elsewhere'; };

  // ---- the player: the real joystick, the real trigger
  let stick = null, down = false; const poke = (t, x, y) => stick.dispatchEvent(new PointerEvent(t, { pointerId: 77, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y }));
  const push = (x, y) => { stick = stick || document.getElementById('stick'); if (!stick) { RS.player.flatMove = { x, z: y }; return; } const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (!x && !y) { if (down) { down = false; poke('pointerup', cx, cy); } return; } if (!down) { down = true; poke('pointerdown', cx, cy); } poke('pointermove', cx + x * 55, cy + y * 55); };
  const turn = (P, yaw, pitch, k) => { let d = yaw - (P.rig.rotation.y || 0) - P.flatYaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; P.flatYaw += d * k; if (pitch != null) P.flatPitch += (pitch - P.flatPitch) * k; return d; };
  const A = { round: 0, last: null, spot: null, killAt: 0, path: [], stuck: 0, was: null, fireAt: 0, nearAt: 0, runAt: 0, room: '', shopAt: 0, done: false };
  const hook = (s) => { if (s.__lm) return; s.__lm = true; const hd = s.hostDamage; s.hostDamage = function (v, by, ...a) { if (String(by) !== String(this.me) || String(v) === String(this.me)) return; return hd.call(this, v, by, ...a); };      // (nobody's bullets hurt but the player's: the round's theirs to finish)
    s.hostPlant = () => {}; };
  const kill = (s, id) => { const f = s.F.get(id), n = [...s.F.values()].filter(q => q.team === f.team && q.alive).length; mark('kill', `${f.name.replace(/[^\x20-\x7e]/g, '').trim()} (${n - 1} left)`); s.hostDamage(id, s.me, 999, Math.random() < 0.4 ? 1 : 0, RS.player.head.clone()); };
  const step = (dt) => { const s = RS.director && RS.director.snd, P = RS.player; if (!s || !P || A.done) return; hook(s); const me = s.mine(), nav = RS.room && RS.room.nav, t = now(); if (!me || !nav) return;
    const st = s.phase === 'live' ? (A.last && !([...s.F.entries()].some(([id, f]) => f.team !== me.team && f.alive && id !== A.last)) ? 'run' : 'kills') : s.phase; if (st !== L.state) { L.state = st; mark('state', `${s.round} ${st}`); }
    if (s.phase === 'buy') { push(0, 0); if (A.round !== s.round) { if (A.round) L.rounds++; A.round = s.round; A.last = null; A.shopAt = t; mark('shop', 'round ' + s.round); if (L.rounds >= L.want) { A.done = true; L.done = true; } } if (s.pickOpen && t - A.shopAt > 6000) { s.my.picked = true; s.closePicker(); mark('shop shut'); } if (!s.pickOpen && s.H) s.H.ends = Math.min(s.H.ends, s.clock + 3); return; }
    if (s.phase !== 'live') { push(0, 0); s.my.firing = false; return; } if (s.pickOpen) s.closePicker(); if (s.H) s.H.ends = Math.max(s.H.ends, s.clock + 60);
    const foes = [...s.F.entries()].filter(([, f]) => f.team !== me.team && f.alive);
    if (!A.last) { const B = foes.filter(([, f]) => f.bot); if (!B.length) return; let best = null, bl = -1; for (let i = 0; i < 40; i++) { const k = Math.floor(Math.random() * nav.free.length); if (!nav.free[k]) continue; const c = nav.center(k), p = nav.path(P.head.x, P.head.z, c.x, c.y); if (p && p.length) { let l = 0, q = { x: P.head.x, y: P.head.z }; for (const v of p) { l += Math.hypot(v.x - q.x, v.y - q.y); q = v; } if (l > bl) { bl = l; best = [c.x, c.y]; } } } if (!best) return;
      A.last = B[0][0]; A.spot = best; A.path = []; A.killAt = t + 2500; A.nearAt = 0; A.runAt = 0; A.room = roomAt(P.head.x, P.head.z); mark('live', `${foes.length} to get, the last ${Math.round(bl)}m off in the ${roomAt(...best)}; from the ${A.room}`); }
    const b = s.bots && s.bots.get(A.last); if (b) { b.x = A.spot[0]; b.z = A.spot[1]; b.path = []; }
    { const r = roomAt(P.head.x, P.head.z); if (r !== A.room) { mark('room', `${A.room} -> ${r}`); A.room = r; } }
    const rest = foes.filter(([id]) => id !== A.last); if (rest.length) { if (t >= A.killAt) { A.killAt = t + 2000; kill(s, rest[0][0]); } } else if (!A.runAt) A.runAt = t;
    // firing now and then as they go
    if (t >= A.fireAt) { A.fireAt = t + 450; L.n.fires++; s.fire(); }
    if (!foes.length || rest.length) { push(0, 0); return; }
    const q = P.head.clone(), seen = s.headOf(A.last, q) && P.head.distanceTo(q) < 9 && s.canSee(P.head.clone(), q);
    if (seen || t - A.runAt > L.runMs) { push(0, 0); turn(P, Math.atan2(-(q.x - P.head.x), -(q.z - P.head.z)), Math.atan2(q.y - 0.25 - P.head.y, Math.max(0.3, Math.hypot(q.x - P.head.x, q.z - P.head.z))), 0.6); if (!A.nearAt) { A.nearAt = t; mark(seen ? 'there' : 'never got there', `${((t - A.runAt) / 1000).toFixed(0)}s of running`); } s.my.firing = true; if (t - A.nearAt > 5000) { mark('last man', 'by the test: the shots missed'); kill(s, A.last); } return; }
    if (!A.path.length) { const p = nav.path(P.head.x, P.head.z, A.spot[0], A.spot[1]); A.path = p ? p.map(v => ({ x: v.x, z: v.y })) : []; if (!A.path.length) { push(0, 0); return; } }
    const n = A.path[0], dx = n.x - P.head.x, dz = n.z - P.head.z; if (Math.hypot(dx, dz) < 0.45) { A.path.shift(); return; } const d = turn(P, Math.atan2(-dx, -dz), -0.05, Math.min(1, dt * 10)); push(0, Math.abs(d) > 1.2 ? -0.2 : -1);
    if (A.was && Math.hypot(P.head.x - A.was.x, P.head.z - A.was.z) < 0.004) { if ((A.stuck += dt) > 1.5) { A.stuck = 0; A.path = []; const g = nav.center(nav.nearestFree(P.head.x + (Math.random() - 0.5) * 2, P.head.z + (Math.random() - 0.5) * 2)); A.path = [{ x: g.x, z: g.y }]; } } else A.stuck = 0; A.was = { x: P.head.x, z: P.head.z }; };
  let f0 = 0; const loop = () => { requestAnimationFrame(loop); const t = performance.now(), dt = Math.min(0.1, (t - f0) / 1000); L.gap = Math.max(L.gap, t - f0); f0 = t; L.n.frames++; try { step(dt); } catch (e) { if (!L.broke) { L.broke = String(e.stack || e).slice(0, 300); mark('TEST BROKE', L.broke); } } };
  L.start = (want, runMs) => { L.want = want; L.runMs = runMs; f0 = performance.now(); requestAnimationFrame(loop); };
  // what's held right now, beside the meters' own numbers
  L.now = () => { const R = window.RS, i = R && R.renderer && R.renderer.info, gl = i && R.renderer.getContext(), ev = L.ev.splice(0), g = L.gap; L.gap = 0; return { t: now(), mm: window.__mm ? __mm.now() : {}, state: L.state, rounds: L.rounds, done: !!L.done, ev, n: { ...L.n }, gap: Math.round(g), progs: i && i.programs ? i.programs.length : 0, geos: i ? i.memory.geometries : 0, texs: i ? i.memory.textures : 0, lost: !!(gl && gl.isContextLost()), nullCtx: window.__mm ? __mm.nullCtx : 0 }; };
})();
