// KICK ABOUT: THE OPENING (docs/kickabout-opening.md). The TV programme before the match: in off the main road and through Waterside Farm, over the fence, round
// the players warming up, and down into the match's own camera for the whistle. js/fives/index.js runs it between the line-up and the kick-off:
//   const O = open(fives)        null: no opening (switched off, or the match is already going). Else: O.update(dt) every frame, true once it's time to kick off
//   O.skip()                     a tap, a key, a button: straight to the teams in their places
//   O.dispose()                  the match has gone from under it
// Nothing of the match moves while it's on: everybody warming up is js/fives/warmup.js's, a stand-in for the match that the view draws just the same.
// IN A ROOM everybody sees the same one (it's worked out from the match's own seed), each from when their phone's ready. Whoever's done tells the host
// (fvO, again every second), and sees the teams in their places meanwhile. The host kicks off once they all are, or LATE seconds after their own; the others go
// when the host's match starts coming. So nothing's asked of the server, and a phone that's gone to sleep only holds it up for a bit.
import * as THREE from 'three';
import { Warmup } from './warmup.js';
import { nameOf } from './hud.js';
import { NUM } from './kit.js';
import { breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';
import { makeFolk } from '../levels/outfolk.js';
import { makeBits } from '../levels/outbits.js';
import { fetchOutside, makeOutside } from '../levels/outside.js';
import { FLY, flyAt } from './flight.js';

const { min, max, abs, sin, cos, PI, exp } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const SIDE = 6, LATE = 15, INTO = 1.5, KEY = 'rs_fvseen';      // (INTO: how long it takes to come down into the match's camera, seconds)
const UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _v = new THREE.Vector3();

let seen = 0, out = null, asked = 0;
const off = () => ss('rs_fvopen') === '0';
// everybody outside, got ready while the line-up's up: made, put on the chip, drawn once where it can't be seen. Not there in time: they get the short one, from over the fence
export function ahead(F) { if (off() || !F) return; drop(); const me = ++asked, on = () => me === asked; (async () => {
  await breath(); if (!on()) return; fetchOutside(); const o = makeFolk(5, FLY.cues), g = F.g; await breath(); if (!on()) { o.dispose(); return; } o.list.push(...makeBits()); for (const m of o.list) { m.visible = false; g.scene.add(m); } try { o.ground(g.scene); for (const m of o.list) { await breath(); if (!on()) break; g.renderer.compile(m, F.cam, g.scene); await drawInTurns(g.renderer, g.scene, F.cam, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1 }); } if (on()) o.near = await makeOutside(g.renderer, g.scene, F.cam); } catch (e) { o.dispose(); throw e; } if (on() && !o.near) console.warn('fives opening: no way in'); if (on() && o.near) o.swap(o.near.motors); if (on() && o.near) out = o; else letGo(o); })().catch(e => console.warn('outside', e)); }
function drop() { asked++; const o = out; out = null; if (o) letGo(o); }
const letGo = (o) => { o.dispose(); if (o.near) o.near.dispose(); o.near = null; };
const ss = (k, v) => { try { if (v !== undefined) sessionStorage.setItem(k, v); return sessionStorage.getItem(k); } catch (e) { return null; } };
// has this phone had the whole of it, this time out? (the next match gets the short one)
export const ground = () => out;      // (everything that's outside, for the test)
export const short = () => !!seen || ss(KEY) === '1';
export function open(F) {
  if (off() || !F.view || !F.view.cam || !F.match) { drop(); return null; }      // (rs_fvopen: the tests of the match itself go straight to it)
  if (F.room && !F.host && F.N && F.N.heard > 2) { drop(); return null; }      // (it's already being played: they've come in late)
  try { return new Opening(F); } catch (e) { console.error('fives opening', e); drop(); return null; }
}

class Opening {
  constructor(F) {
    this.F = F; this.view = F.view; this.cam = F.cam; this.t = 0; this.w = 0; this.over = false; this.gone = false; this.tellT = 0; this.waitT = 0; this.brief = F.info_ && F.info_.brief !== undefined ? !!F.info_.brief : short(); if (!out) this.brief = true; this.p = new THREE.Vector3(); this.l = new THREE.Vector3(); this.fov = 50; this.p0 = new THREE.Vector3(); this.l0 = new THREE.Vector3(); this.f0 = 50; this.cut = true;
    this.W = new Warmup(F, FLY.T); this.crew = F.room ? F.folk() : []; this.i = -1; this.W.thud = (...a) => this.thud(...a); this.t = this.brief ? FLY.IN : 0; this.shot = 'fly'; this.outside(); this.view.camera = false; F.tags.mesh.visible = false; seen++; ss(KEY, '1');
    this.dom(); this.offs = []; const on = (e, f) => { window.addEventListener(e, f, { capture: true, passive: true }); this.offs.push(() => window.removeEventListener(e, f, { capture: true })); };
    // (the tap that starts the match, or closes the line-up, isn't one to skip it)
    const t0 = performance.now(), mine = (e) => performance.now() - t0 > 350 && !document.body.classList.contains('paused') && !(e.target && e.target.closest && e.target.closest('button, a, input, #pause, #hud-corner, .icon-btn') && !e.target.closest('#fvo'));
    on('pointerdown', (e) => { if (mine(e)) this.skip(); }); on('keydown', (e) => { if (!e.repeat && e.key !== 'Escape' && !/^(F\d+|Meta|Alt|Control|Shift)$/.test(e.key) && mine(e)) this.skip(); });
  }
  dom() { const d = this.el = document.createElement('div'); d.id = 'fvo'; d.innerHTML = '<div class="fvo-n"></div><div class="fvo-s">SKIP</div>'; const s = document.createElement('style'); s.textContent = CSS; d.appendChild(s); document.body.appendChild(d); document.body.classList.add('fv-open'); this.name = d.firstChild; this.say = d.children[1]; }

  // everything outside comes on, and what can't be made out from out there goes off (in layers: the view turns things on and off itself).
  outside() {
    this.hid = []; if (!out) return; const F = this.F; out.show(true); out.near.show(true); out.kits(F.cols[0], F.cols[1]); F.g.scene.traverse(m => { const far = m.isSkinnedMesh || m.name === 'fives bib' || m.name === 'fives ball more'; if ((m.name === 'cage blades' && (m.isMesh || m.isSprite)) || (far && !this.brief)) { this.hid.push([m, m.layers.mask, far]); m.layers.mask = 0; } });
  }
  // (far: only what's a hundred metres off, the twelve and their balls, back while the camera's turned away from the pitch)
  bring(far) { let k = 0; for (const q of this.hid) { if (far && !q[2]) this.hid[k++] = q; else q[0].layers.mask = q[1]; } this.hid.length = k; }
  inside() { this.bring(); drop(); }

  get tall() { return innerWidth / innerHeight < 0.8; }
  // (from the top again: the filming's, tools/fives/opening.mjs)
  restart() { this.bring(); if (out) this.outside(); this.t = this.brief ? FLY.IN : 0; this.shot = 'fly'; this.cut = true; this.i = -1; this.name.className = 'fvo-n'; this.W.restart(this.t); }
  // what it sounds like: a crowd a few streets off and a tannoy, louder as we come over the roof; then the ball, near to; a thud of the drum as the teams are in their places
  hear(k) {
    const S = this.F.snd, t = this.t; if (!S) return; if (k) { S.play(k[0], null, k[1]); return; } const L = this.shot === 'last' ? 0.5 : this.shot === 'cuts' ? 0.55 : 0.05 + 0.1 * sm(t / 10) + 0.15 * sm((t - FLY.IN) / 6) + 0.5 * sm((t - FLY.named.walk) / 3) - 0.2 * sm((t - FLY.NEAR) / 1.5); S.crowd(L);
    if (!this.tan && this.shot === 'fly' && !this.brief && t > 0.5) { this.tan = true; S.play('tannoy', null, 0.22); } if (!this.roar && this.shot === 'fly' && t > FLY.named.walk) { this.roar = true; S.play('cheer', null, 0.28); }
  }
  // (a ball kicked in the warm-up: loud if it's the one being looked at)
  thud(k, x, y, z, v) { const d = Math.hypot(x - this.p.x, y - this.p.y, z - this.p.z); if (this.shot === 'fly' && this.t < FLY.named.walk) return; const w = v * min(1, 5 / max(2, d)); if (w > 0.06 && this.F.snd) this.F.snd.play(k, null, w * 1.3); }
  // their name and number, along the bottom
  plate(s) { const F = this.F, n = (F.info_.names && F.info_.names[s]) || nameOf(this.W.m.men[s].id); this.name.textContent = ''; const b = document.createElement('b'), i = document.createElement('i'); i.textContent = NUM[s % SIDE]; b.textContent = n; this.name.append(i, b); this.name.className = 'fvo-n on'; this.name.style.setProperty('--c', F.cols[s < SIDE ? 0 : 1]); }
  // ---- where the camera is in each shot, `t` seconds into the whole thing
  // (the lot of them turned to face the sun: it ends on the two passing it, wherever that's put them)
  fly(t) { this.fov = flyAt(t, this.tall, this.p, this.l); const k = this.W.turn ? 0.8 * sm((t - FLY.T + 4) / 3.4) : 0, q = this.W.pair; if (k > 0) { this.l.x += ((q[0] + q[2]) / 2 - this.l.x) * k; this.l.z += ((q[1] + q[3]) / 2 - this.l.z) * k; } }
  put() { const c = this.cam; c.position.copy(this.p); _m.lookAt(this.p, this.l, UP); c.quaternion.setFromRotationMatrix(_m); if (abs(c.fov - this.fov) > 1e-3) { c.fov = this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }

  skip() { if (this.over || this.gone) return; if (this.shot !== 'last') { this.last(true); } }
  // the teams in their places, and down into the match's own camera (quick: straight there)
  last(quick) { this.inside(); this.shot = 'last'; this.w = quick ? INTO : 0; this.cut = true; this.quick = quick; this.W.stop(); this.view.cam.first = true; this.hear(['drum', 0.5]); this.name.className = 'fvo-n'; this.say.style.display = 'none'; }
  update(dt) {
    if (this.gone) return true; const F = this.F, v = this.view, place = F.cage; dt = min(dt, 0.1); this.t += dt;
    if (this.shot === 'fly') { if (this.brief && this.t >= FLY.T - 1) { this.last(false); } else if (this.t >= FLY.T) { this.shot = 'cuts'; this.inside(); } else { this.fly(this.t); this.put(); this.W.step(dt, this.t); v.update(dt, this.W.m, -1); if (out) out.step(this.t, this.cam); if (this.t > FLY.NEAR) this.bring(); else if (this.t > FLY.THERE) this.bring(true); if (out && this.t > FLY.LEFT) out.near.show(false); } }
    if (this.shot === 'cuts') { const i = this.W.shotAt(this.t); if (i < 0) this.last(false); else { this.W.step(dt, this.t); if (i !== this.i) { this.i = i; this.cut = true; this.plate(this.W.shots[i].slot); } this.W.look(i, this.t, this.tall, this); this.put(); v.update(dt, this.W.m, -1); } }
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
