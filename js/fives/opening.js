// KICK ABOUT: THE OPENING (docs/kickabout-opening.md). The TV programme before the match: over the streets outside, in over the stand, round
// the players warming up, and down into the match's own camera for the whistle. js/fives/index.js runs it between the line-up and the kick-off:
//   const O = open(fives)        null: no opening (switched off, or the match is already going). Else: O.update(dt) every frame, true once it's time to kick off
//   O.skip()                     a tap, a key, a button: straight to the teams in their places
//   O.dispose()                  the match has gone from under it
// Nothing of the match moves while it's on: everybody warming up is js/fives/warmup.js's, a stand-in for the match that the view draws just the same.
// IN A ROOM everybody sees the same one (it's worked out from the match's own seed), each from when their phone's ready. Whoever's done tells the host
// (fvO, again every second), and sees the teams in their places meanwhile. The host kicks off once they all are, or LATE seconds after their own; the others go
// when the host's match starts coming. So nothing's asked of the server, and a phone that's gone to sleep only holds it up for a bit.
import * as THREE from 'three';
import { Warmup, aheadWarm } from './warmup.js';
import { nameOf } from './hud.js';
import { NUM } from './kit.js';
import { fetchOut, makeOut } from '../levels/groundout.js';

const { min, max, abs, sin, cos, PI, exp } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const SIDE = 6, LATE = 15, INTO = 1.5, KEY = 'rs_fvseen';      // (INTO: how long it takes to come down into the match's camera, seconds)
const UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _v = new THREE.Vector3();

// ---- THE FLIGHT. Where it goes, a smooth line through these; how fast (m/s, only against each other) at each moment; and what it's looking at when
const FLY = { T: 7.1, IN: 3.4, REAL: 3.2, NEAR: 4.7, LANE: 3.45,      // (IN: where the short one joins it. REAL: the twelve themselves, till then they're as small as anybody. LANE: the houses are behind us. NEAR: the blades of grass, and the friends at the boards)
  path: [[-83, 26, 73.5], [-65, 19.5, 57.6], [-49, 12.8, 44.5], [-37.5, 9.4, 34], [-29.5, 9.5, 26], [-22.5, 10.1, 19.5], [-16.5, 9.0, 15], [-12.4, 6.6, 12.2], [-10.4, 5.0, 10.6]],
  speed: [[0, 5.5], [0.9, 8.5], [2.3, 24], [3.5, 25], [4.5, 17], [5.6, 9], [6.4, 5], [7.1, 2]],
  look: [[0, -16, 1, 11], [1.8, -16, 2.6, 9], [3.4, -12, 3.5, 5], [4.5, -5, 1.6, -1], [5.6, -0.5, 0.4, -7], [7.1, 0.6, 0.7, -8.5]] };
// ---- THE CUTS, round whoever's out there warming up. len: how long; at: where the camera is from whoever it's of, [in front, to their left, up], and drift: how that changes a second; see: what
// it's pointing at, the same way, in their own heights; w, h: how much of the world has to be in the picture there, metres across and up (so it's the same people on a phone and on a telly)
const CUTS = {
  pass: { len: 1.25, at: [3.1, -3.6, 0.45], drift: [-0.3, 0.3, 0.02], see: [0.42, -0.1, 0.5], w: 1.5, h: 2.15 },
  ham: { len: 1.3, at: [4.6, 1.5, 0.75], drift: [-0.3, -0.3, 0], see: [0, 0.6, 0.5], w: 2.45, h: 2.2 },
  keep: { len: 1.35, at: [5.4, 2.0, 0.45], drift: [-0.3, -0.35, 0.05], see: [0, 0, 0.5], w: 2.9, h: 2.3, hit: 0.62 },
  shoot: { len: 1.35, at: [5.2, -1.9, 0.4], drift: [-0.25, 0.3, 0.03], see: [0.1, 0, 0.5], w: 1.3, h: 2.2, hit: 1.1 },
  keepy: { len: 1.3, at: [4.0, 1.3, 0.42], drift: [-0.2, -0.36, 0.03], see: [0.15, 0, 0.53], w: 1.2, h: 2.15 },
  pie: { len: 1.3, at: [3.6, -1.2, 1.0], drift: [-0.25, 0.25, 0], see: [0, 0, 0.66], w: 0.95, h: 1.5 },
  jog: { len: 1.25, at: [6.2, -1.5, 0.5], drift: [-0.55, 0.3, 0.03], see: [0, 0.5, 0.52], w: 1.9, h: 2.2 } };
class Line {      // (a centripetal curve through points, by how far along it)
  constructor(P) { this.c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'centripetal'); this.c.arcLengthDivisions = 400; this.len = this.c.getLength(); }
  at(k, out) { return this.c.getPointAt(clamp(k, 0, 1), out); }
}
// how far along by now: the speeds added up, once
function run(S, T, N = 256) { const v = (t) => { let i = 0; while (i < S.length - 2 && t > S[i + 1][0]) i++; const [a, p] = S[i], [b, q] = S[i + 1]; return p + (q - p) * sm((t - a) / (b - a)); }, D = new Float32Array(N + 1); for (let i = 1; i <= N; i++) D[i] = D[i - 1] + v((i - 0.5) / N * T); const e = D[N]; for (let i = 0; i <= N; i++) D[i] /= e; return (t) => { const x = clamp(t / T, 0, 1) * N, i = min(N - 1, x | 0); return D[i] + (D[i + 1] - D[i]) * (x - i); }; }
// numbers with times on, joined up smoothly (each keeps the slope of its neighbours)
export function keyed(K, t, out) { const n = K.length; if (t <= K[0][0]) return out.set(K[0][1], K[0][2], K[0][3]); if (t >= K[n - 1][0]) return out.set(K[n - 1][1], K[n - 1][2], K[n - 1][3]); let i = 0; while (t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, s = (j, k) => (j <= 0 || j >= n - 1 ? 0 : (K[j + 1][k] - K[j - 1][k]) / (K[j + 1][0] - K[j - 1][0])), f = (k) => { const m0 = s(i, k) * h, m1 = s(i + 1, k) * h, p = a[k], q = b[k]; return (((2 * p - 2 * q + m0 + m1) * u + 3 * q - 3 * p - 2 * m0 - m1) * u + m0) * u + p; }; return out.set(f(1), f(2), f(3)); }

let seen = 0, out = null, asked = 0;
const off = () => ss('rs_fvopen') === '0';
// outside, got ready while the line-up's up: the file as soon as the mode's on (no F), then on to the chip as a match is made. Not there in time: they get the short one, from over the stand
export function ahead(F) { if (off()) return; if (!F) { fetchOut(); aheadWarm(); return; } drop(); const me = ++asked; makeOut(F.g.renderer, F.g.scene, F.cam, () => me !== asked).then(o => { if (me === asked) out = o; else if (o) o.dispose(); }).catch(e => console.warn('outside', e)); }
function drop() { asked++; const o = out; out = null; if (o) o.dispose(); }
const ss = (k, v) => { try { if (v !== undefined) sessionStorage.setItem(k, v); return sessionStorage.getItem(k); } catch (e) { return null; } };
// has this phone had the whole of it, this time out? (the next match gets the short one)
export const short = () => !!seen || ss(KEY) === '1';
export function open(F) {
  if (off() || !F.view || !F.view.cam || !F.match) { drop(); return null; }      // (rs_fvopen: the tests of the match itself go straight to it)
  if (F.room && !F.host && F.N && F.N.heard > 2) { drop(); return null; }      // (it's already being played: they've come in late)
  try { return new Opening(F); } catch (e) { console.error('fives opening', e); drop(); return null; }
}

class Opening {
  constructor(F) {
    this.F = F; this.view = F.view; this.cam = F.cam; this.t = 0; this.w = 0; this.over = false; this.gone = false; this.tellT = 0; this.waitT = 0; this.brief = F.info_ && F.info_.brief !== undefined ? !!F.info_.brief : short(); if (!out) this.brief = true; this.p = new THREE.Vector3(); this.l = new THREE.Vector3(); this.fov = 50; this.p0 = new THREE.Vector3(); this.l0 = new THREE.Vector3(); this.f0 = 50; this.cut = true;
    this.line = FLY.line || (FLY.line = new Line(FLY.path)); this.along = FLY.along || (FLY.along = run(FLY.speed, FLY.T));
    this.W = new Warmup(F); this.crew = F.room ? F.folk() : []; this.plan(); this.W.thud = (...a) => this.thud(...a); this.t = this.brief ? FLY.IN : 0; this.shot = 'fly'; this.outside(); this.view.camera = false; F.tags.mesh.visible = false; seen++; ss(KEY, '1');
    this.dom(); this.offs = []; const on = (e, f) => { window.addEventListener(e, f, { capture: true, passive: true }); this.offs.push(() => window.removeEventListener(e, f, { capture: true })); };
    // (the tap that starts the match, or closes the line-up, isn't one to skip it)
    const t0 = performance.now(), mine = (e) => performance.now() - t0 > 350 && !document.body.classList.contains('paused') && !(e.target && e.target.closest && e.target.closest('button, a, input, #pause, #hud-corner, .icon-btn') && !e.target.closest('#fvo'));
    on('pointerdown', (e) => { if (mine(e)) this.skip(); }); on('keydown', (e) => { if (!e.repeat && e.key !== 'Escape' && !/^(F\d+|Meta|Alt|Control|Shift)$/.test(e.key) && mine(e)) this.skip(); });
  }
  dom() { const d = this.el = document.createElement('div'); d.id = 'fvo'; d.innerHTML = '<div class="fvo-n"></div><div class="fvo-s">SKIP</div>'; const s = document.createElement('style'); s.textContent = CSS; d.appendChild(s); document.body.appendChild(d); document.body.classList.add('fv-open'); this.name = d.firstChild; this.say = d.children[1]; }

  // everything outside comes on, and what can't be made out from out there goes off (in layers: the view turns things on and off itself).
  outside() {
    this.hid = []; this.real = !out; if (!out) return; const F = this.F; out.show(true); out.kits([F.cols[0], '#1c1f28', F.cols[1], '#e8e8e4']); const hide = (m, k) => { if (m.isMesh || m.isSprite) { this.hid.push([m, m.layers.mask, k]); m.layers.mask = 0; } };
    F.g.scene.traverse(m => { if (m.name === 'cage blades' || m.name === 'fives crowd') hide(m, 'late'); });
    for (const b of this.view.bodies) if (b) b.r.group.traverse(m => hide(m, 'men')); F.g.scene.traverse(m => { if (m.name === 'fives bib' && m.layers.mask) hide(m, 'men'); });
  }
  bring(k) { this.hid = this.hid.filter(([m, l, q]) => { if (k && q !== k) return true; m.layers.mask = l; return false; }); if (k !== 'late' && !this.real) { this.real = true; if (out) out.far = false; } }
  inside() { this.bring(''); drop(); }

  get tall() { return innerWidth / innerHeight < 0.8; }
  // (from the top again: the filming's, tools/fives/opening.mjs)
  restart() { this.bring(''); if (out) { out.far = true; this.outside(); } this.t = this.brief ? FLY.IN : 0; this.shot = 'fly'; this.cut = true; for (const c of this.cuts) c.on = false; this.name.className = 'fvo-n'; this.W.restart(this.t); }
  // who the cuts are of: two of them passing, two stretching, a keeper, the one with the ball in the air, two jogging; whoever's holding this phone is always one of them
  plan() {
    const F = this.F, W = this.W, w = W.who, me = F.me, names = (F.info_ && F.info_.names) || [], m = W.m.men, first = (L) => L.find(k => k === me) ?? L.find(k => names[k]) ?? L[0], K = first(w.keep), sh = w.shoot.find(k => k === me), pie = w.pie[0] === me, L = [['pass', first(w.pass)], ['ham', w.foot[0]], sh !== undefined ? ['shoot', sh] : ['keep', K], pie ? ['pie', me] : ['keepy', w.keepy[0]], ['jog', first(w.jog)]];
    let t = FLY.T; this.cuts = L.map(([k, s]) => { const C = CUTS[k], c = { k, C, s, a: t, b: t + C.len }; t = c.b; return c; }); for (const c of this.cuts) { if (c.C.hit) W.cue(m[c.s].side, c.a + c.C.hit); if (c.k === 'jog') W.cueJog(c.a); if (c.k === 'pass') W.cuePass(c.a + 0.62, c.s); if (c.k === 'ham') W.cueBend(c.a); } this.T1 = t;
  }
  close(c) {
    const C = c.C, W = this.W, q = W.m.men[c.s], b = this.view.bodies[c.s], u = this.t - c.a, kH = b && b.kH || 1, P = c.p || (c.p = { x: 0, z: 0, f: 0 }); if (c.k === 'jog' || !c.on) { P.x = q.x; P.z = q.z; P.f = q.face; }
    if (!c.on) { c.on = true; this.cut = true; if (c.k === 'keep') { P.x = W.S[c.s].hx * 0.55; } const o = c.k === 'ham' ? (c.s === W.who.ham[0] ? W.who.foot[0] : W.who.ham[0]) : c.k === 'jog' ? W.who.jog.find(k => k !== c.s) : -1; c.side = 0; if (o >= 0) { const Q = W.m.men[o]; c.side = ((Q.x - q.x) * cos(P.f) - (Q.z - q.z) * sin(P.f)) < 0 ? -1 : 1; } this.plate(c.s); }
    const s = sin(P.f), k = cos(P.f), D = C.drift, side = c.side || 1, put = (v, a, l, y) => v.set(P.x + s * a + k * l, y, P.z + k * a - s * l); put(this.p, C.at[0] + D[0] * u, (C.at[1] + D[1] * u) * side, C.at[2] + D[2] * u); put(this.l, C.see[0], C.see[1] * side, C.see[2] * 1.8 * (C.see[1] ? 1 : kH));
    const d = this.p.distanceTo(this.l); this.fov = 2 * Math.atan(max(C.h, C.w / this.cam.aspect) / 2 / d) * 180 / PI;
  }
  // what it sounds like: a crowd a few streets off and a tannoy, louder as we come over the roof; then the ball, near to; a thud of the drum as the teams are in their places
  hear(k) {
    const S = this.F.snd, t = this.t; if (!S) return; if (k) { S.play(k[0], null, k[1]); return; } const L = this.shot === 'last' ? 0.5 : this.shot === 'cuts' ? 0.55 : 0.1 + 0.2 * sm(t / 3) + 0.5 * sm((t - 3) / 1.6) - 0.2 * sm((t - 5.4) / 1.5); S.crowd(L);
    if (!this.tan && this.shot === 'fly' && !this.brief && t > 0.5) { this.tan = true; S.play('tannoy', null, 0.22); } if (!this.roar && this.shot === 'fly' && t > 4.1) { this.roar = true; S.play('cheer', null, 0.28); }
  }
  // (a ball kicked in the warm-up: loud if it's the one being looked at)
  thud(k, x, y, z, v) { const d = Math.hypot(x - this.p.x, y - this.p.y, z - this.p.z); if (this.shot === 'fly' && this.t < 4.6) return; const w = v * min(1, 5 / max(2, d)); if (w > 0.06 && this.F.snd) this.F.snd.play(k, null, w * 1.3); }
  // their name and number, along the bottom
  plate(s) { const F = this.F, n = (F.info_.names && F.info_.names[s]) || nameOf(this.W.m.men[s].id); this.name.textContent = ''; const b = document.createElement('b'), i = document.createElement('i'); i.textContent = NUM[s % SIDE]; b.textContent = n; this.name.append(i, b); this.name.className = 'fvo-n on'; this.name.style.setProperty('--c', F.cols[s < SIDE ? 0 : 1]); }
  // ---- where the camera is in each shot, `t` seconds into the whole thing
  fly(t) { this.line.at(this.along(t), this.p); keyed(FLY.look, t, this.l); const k = sm(t / 3.2); this.fov = this.tall ? 62 - 8 * k : 40 - 3 * k; }
  put() { const c = this.cam; c.position.copy(this.p); _m.lookAt(this.p, this.l, UP); c.quaternion.setFromRotationMatrix(_m); if (abs(c.fov - this.fov) > 1e-3) { c.fov = this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }

  skip() { if (this.over || this.gone) return; if (this.shot !== 'last') { this.last(true); } }
  // the teams in their places, and down into the match's own camera (quick: straight there)
  last(quick) { this.inside(); this.shot = 'last'; this.w = quick ? INTO : 0; this.cut = true; this.quick = quick; this.W.stop(); this.view.cam.first = true; this.hear(['drum', 0.5]); this.name.className = 'fvo-n'; this.say.style.display = 'none'; }
  update(dt) {
    if (this.gone) return true; const F = this.F, v = this.view, place = F.cage; dt = min(dt, 0.1); this.t += dt;
    if (this.shot === 'fly') { if (this.brief && this.t >= FLY.T - 1) { this.last(false); } else if (this.t >= FLY.T) { this.shot = 'cuts'; this.inside(); } else { this.fly(this.t); this.put(); this.W.step(dt, this); v.update(dt, this.W.m, -1); if (out) { out.step(this.t); if (!this.real) { out.men(this.W.m.men); if (this.t > FLY.REAL) this.bring('men'); } if (this.t > FLY.NEAR) { this.bring('late'); out.past(true); } else if (this.t > FLY.LANE) out.past(false); } } }
    if (this.shot === 'cuts') { const c = this.cuts.find(q => this.t < q.b); if (!c) this.last(false); else { this.W.step(dt, this); this.close(c); this.put(); v.update(dt, this.W.m, -1); } }
    if (this.shot === 'last') {
      if (this.w === 0) { v.update(0.001, F.match, F.me); v.cam.first = true; } v.update(dt, F.match, F.me); const c = v.cam;
      // (low down behind the ball on its spot, the way they'll be going, then up and back)
      if (!this.set0) { this.set0 = true; const A = v.up.z || -1, wide = !this.tall && !v.up.z; this.l0.set(0, 0.75, 0); if (wide) this.p0.set(9.5, 1.5, 3.2); else this.p0.set(-1.5 * A, 1.25, -A * 6.4); this.f0 = this.tall ? 46 : 34; } this.w += dt; const k = sm(this.w / INTO);
      this.p.lerpVectors(this.p0, c.p, k); this.l.lerpVectors(this.l0, c.l, k); this.fov = this.f0 + (c.fov - this.f0) * k; this.put();
    }
    if (place && place.see) place.see(this.cam, this.cut); this.cut = false; this.hear();
    if (this.shot === 'last' && this.w >= INTO) return this.everybody(dt); return false;
  }
  // it's been seen here: is it time?
  everybody(dt) {
    const F = this.F, n = F.g.net; if (!F.room) return this.end(); this.waitT += dt; this.tellT -= dt; if (F.host) { const D = F.opened, id = F.info_.id; if (this.crew.every(p => p === n.id || !n.players.has(p) || (D && D.get(p) === id)) || this.waitT > LATE) return this.end(); }
    else { const h = F.N ? F.N.heard : 0; if (this.h0 === undefined) this.h0 = h; if (h > this.h0 + 1) return this.end(); if (this.tellT <= 0) { this.tellT = 1; n.send({ t: 'fvO', to: n.hostId, id: F.info_.id }); } if (this.waitT > LATE + 20) return this.end(); }
    if (this.waitT > 0.6) { this.name.textContent = 'WAITING FOR THE OTHERS'; this.name.className = 'fvo-n on wait'; } return false;
  }
  end() { this.over = true; this.dispose(); return true; }
  dispose() { if (this.gone) return; this.gone = true; this.inside(); for (const f of this.offs) f(); this.view.camera = true; this.el.remove(); document.body.classList.remove('fv-open'); this.W.dispose(); }
}
const CSS = `
#fvo { position: fixed; inset: 0; z-index: 30; pointer-events: none; font-family: inherit; color: #fff; }
#fvo .fvo-s { position: absolute; right: calc(14px + env(safe-area-inset-right)); bottom: calc(18px + env(safe-area-inset-bottom)); font-weight: 800; font-size: 13px; letter-spacing: 1.5px; padding: 8px 13px; border-radius: 6px; background: rgba(6, 10, 20, 0.62); }
#fvo .fvo-n { position: absolute; left: calc(14px + env(safe-area-inset-left)); bottom: calc(18px + env(safe-area-inset-bottom)); opacity: 0; }
.fv-open #fv-score, .fv-open #fv .fv-b { visibility: hidden !important; }
#fvo .fvo-n.on { opacity: 1; }
#fvo .fvo-n:not(.wait) { display: flex; align-items: stretch; border-radius: 6px; overflow: hidden; background: rgba(6, 10, 20, 0.72); font-size: 17px; line-height: 34px; }
#fvo .fvo-n:not(.wait) i { font-style: normal; font-weight: 800; padding: 0 10px; box-shadow: inset 0 -4px 0 var(--c); background: rgba(255, 255, 255, 0.1); }
#fvo .fvo-n b { padding: 0 14px 0 11px; max-width: 46vw; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#fvo .fvo-n.wait { font-weight: 800; font-size: 13px; letter-spacing: 1px; padding: 8px 13px; border-radius: 6px; background: rgba(6, 10, 20, 0.62); }
`;
