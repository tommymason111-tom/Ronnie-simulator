// KICK ABOUT: THE OPENING (docs/kickabout-opening.md). The TV programme before the match: over the car park at Waterside Farm, in over the fence, round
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
import { makeFolk } from '../levels/outfolk.js';
import { FLY, flyAt } from './flight.js';
import { breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';
import { NAME } from './hud.js';
import { NUM } from './kit.js';
import { SIDE } from './data.js';

const { min, max, abs, sin, cos, PI, exp } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const LATE = 15, INTO = 1.25, KEY = 'rs_fvseen';      // (INTO: how long it takes to come down into the match's camera, seconds)
const UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _v = new THREE.Vector3();

let seen = 0, out = null, asked = 0;
const off = () => ss('rs_fvopen') === '0';
// everybody outside, got ready while the line-up's up: made, put on the chip, drawn once where it can't be seen. Not there in time: they get the short one, from over the fence
export function ahead(F) { if (off() || !F) return; drop(); const me = ++asked, on = () => me === asked; (async () => {
  await breath(); if (!on()) return; const o = makeFolk(5), g = F.g; for (const m of o.list) { m.visible = false; g.scene.add(m); } try { o.ground(g.scene); for (const m of o.list) { await breath(); if (!on()) break; g.renderer.compile(m, F.cam, g.scene); await drawInTurns(g.renderer, g.scene, F.cam, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1 }); } } catch (e) { o.dispose(); throw e; } if (on()) out = o; else o.dispose(); })().catch(e => console.warn('outside', e)); }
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
    this.W = new Warmup(F, FLY.T); this.t = this.brief ? FLY.IN : 0; this.shot = 'fly'; this.outside(); this.view.camera = false; F.tags.mesh.visible = false; seen++; ss(KEY, '1');
    this.dom(); this.offs = []; const on = (e, f) => { window.addEventListener(e, f, { capture: true, passive: true }); this.offs.push(() => window.removeEventListener(e, f, { capture: true })); };
    // (the tap that starts the match, or closes the line-up, isn't one to skip it)
    const t0 = performance.now(), mine = (e) => performance.now() - t0 > 350 && !document.body.classList.contains('paused') && !(e.target && e.target.closest && e.target.closest('button, a, input, #pause, #hud-corner, .icon-btn') && !e.target.closest('#fvo'));
    on('pointerdown', (e) => { if (mine(e)) this.skip(); }); on('keydown', (e) => { if (!e.repeat && e.key !== 'Escape' && !/^(F\d+|Meta|Alt|Control|Shift)$/.test(e.key) && mine(e)) this.skip(); });
  }
  dom() { const d = this.el = document.createElement('div'); d.id = 'fvo'; d.innerHTML = '<div class="fvo-n"></div><div class="fvo-s">SKIP</div>'; const s = document.createElement('style'); s.textContent = CSS; d.appendChild(s); document.body.appendChild(d); document.body.classList.add('fv-open'); this.name = d.firstChild; this.say = d.children[1]; }

  // everybody outside comes on, and what can't be made out from out there goes off (in layers: the view turns things on and off itself)
  outside() {
    this.hid = []; if (!out) return; const F = this.F; out.show(true); out.kits(F.cols[0], F.cols[1]); const hide = (m) => { if (m.isMesh || m.isSprite) { this.hid.push([m, m.layers.mask]); m.layers.mask = 0; } }; F.g.scene.traverse(m => { if (m.name === 'cage blades') hide(m); });
  }
  bring() { for (const [m, l] of this.hid) m.layers.mask = l; this.hid = []; }
  inside() { this.bring(); drop(); }

  plate(s) { const id = this.W.m.men[s].id, c = this.F.cols[s < SIDE ? 0 : 1]; this.name.innerHTML = '<b></b><span></span>'; this.name.firstChild.textContent = NUM[s % SIDE]; this.name.firstChild.style.background = c; { const n = parseInt(c.slice(1), 16), y = 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); this.name.firstChild.style.color = y > 120 ? '#0a0e18' : '#fff'; } this.name.lastChild.textContent = NAME[id] || String(id).toUpperCase(); this.name.className = 'fvo-n on who'; }

  get tall() { return innerWidth / innerHeight < 0.8; }
  // (from the top again: the filming's, tools/fives/opening.mjs)
  restart(at) { this.bring(); this.outside(); this.t = at || (this.brief ? FLY.IN : 0); this.shot = 'fly'; this.cut = true; this.name.className = 'fvo-n'; this.W.restart(this.t); }
  // ---- where the camera is in each shot, `t` seconds into the whole thing
  fly(t) { this.fov = flyAt(t, this.tall, this.p, this.l); }
  put() { const c = this.cam; c.position.copy(this.p); _m.lookAt(this.p, this.l, UP); c.quaternion.setFromRotationMatrix(_m); if (abs(c.fov - this.fov) > 1e-3) { c.fov = this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }

  skip() { if (this.over || this.gone) return; if (this.shot !== 'last') { this.last(true); } }
  // the teams in their places, and down into the match's own camera (quick: straight there)
  last(quick) { this.inside(); this.shot = 'last'; this.w = quick ? INTO : 0; this.cut = true; this.quick = quick; this.W.stop(); this.view.cam.first = true; this.name.className = 'fvo-n'; this.say.style.display = 'none'; }
  update(dt) {
    if (this.gone) return true; const F = this.F, v = this.view, place = F.cage; dt = min(dt, 0.1); this.t += dt;
    if (this.shot === 'fly' && this.t >= FLY.T && !this.brief) { this.inside(); this.shot = 'cuts'; this.i = -1; }
    // (straight from one to the next, each with whose it is at the bottom)
    if (this.shot === 'cuts') { const i = this.W.shotAt(this.t); if (i < 0) this.last(false); else { this.W.step(dt, this.t); if (i !== this.i) { this.i = i; this.cut = true; this.plate(this.W.shots[i].slot); } this.W.look(i, this.t, this.tall, this); this.put(); v.update(dt, this.W.m, -1); } }
    if (this.shot === 'fly') { if (this.t >= FLY.T) { this.last(false); } else { this.fly(this.t); this.put(); this.W.step(dt, this.t); v.update(dt, this.W.m, -1); if (out) out.step(this.t, this.cam); if (this.t > FLY.NEAR) this.bring(); } }
    if (this.shot === 'last') {
      if (this.w === 0) { v.update(0.001, F.match, F.me); v.cam.first = true; } v.update(dt, F.match, F.me); const c = v.cam;
      // (low down behind the ball on its spot, the way they'll be going, then up and back)
      if (!this.set0) { this.set0 = true; const A = v.up.z || -1, wide = !this.tall && !v.up.z; this.l0.set(0, 0.75, 0); if (wide) this.p0.set(9.5, 1.5, 3.2); else this.p0.set(0.9, 1.35, -A * 6.4); this.f0 = this.tall ? 46 : 34; } this.w += dt; const k = sm(this.w / INTO);
      this.p.lerpVectors(this.p0, c.p, k); this.l.lerpVectors(this.l0, c.l, k); this.fov = this.f0 + (c.fov - this.f0) * k; this.put();
    }
    if (place && place.see) place.see(this.cam, this.cut); this.cut = false;
    if (this.shot === 'last' && this.w >= INTO) return this.everybody(dt); return false;
  }
  // it's been seen here: is it time?
  everybody(dt) {
    const F = this.F, n = F.g.net; if (!F.room) return this.end(); this.waitT += dt; this.tellT -= dt; if (F.host) { const D = F.opened, id = F.info_.id; if (F.folk().every(p => p === n.id || (D && D.get(p) === id)) || this.waitT > LATE) return this.end(); }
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
#fvo .fvo-n.who { display: flex; align-items: stretch; font-weight: 800; font-size: 20px; letter-spacing: 1px; border-radius: 6px; overflow: hidden; background: rgba(6, 10, 20, 0.78); }
#fvo .fvo-n.who b { min-width: 20px; text-align: center; padding: 8px 10px; }
#fvo .fvo-n.who span { padding: 8px 14px 8px 12px; }
#fvo .fvo-n.wait { font-weight: 800; font-size: 13px; letter-spacing: 1px; padding: 8px 13px; border-radius: 6px; background: rgba(6, 10, 20, 0.62); }
`;
