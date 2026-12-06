// JUICE: every hit, pickup, death and gain reads with the sound off. One place for the moments' feel:
//   flash  - things done to YOU: the whole view tints for a blink (a sphere round your head, so it works in the headset too)
//   shake  - big impacts: the flat view jolts (player.shake). NEVER in VR (comfort): the controllers rumble instead
//   pop    - gains: gold sparks off the moment and the meter kicks
//   stop   - hit-stop: the world slows to a crawl for ~60ms when your throw connects (phone/computer, on your own only:
//            in VR real hand speeds would be divided by a tiny step, and in a room the clock is the host's)
//   slow   - a short slow-mo beat (growing a size)
//   stars  - cartoon stars round your head (a squad attack landing), then a quick bounce back up (bounce)
//   roll   - a counter that rolls up to its new value, ticking as it goes
//   sauce  - a bite of anything saucy flicks out its sauce (glossy drops that vanish where they land: fx.js Sauce); a
//            thrown food landing on someone splashes more
//   bite   - every bite, made to read on a phone: big crumbs thrown up from the bottom middle of the screen (just under
//            the mouth, above the EAT buttons), a white bite-mark ring and a scale punch on the food in time with the
//            chomp (the last bite's food punches and shrinks away rather than vanishing), and a "+145 KCAL" sticker
//            that flies up the side of the screen to the calorie counter (the eat-off's KCAL pill, or the eat meter)
//            and lands next to it, clear of every other box on the HUD. A combo adds a tiny jolt and an FOV kick
// Everything it does is logged in juice.log (the tests read it, with the sound muted).
import * as THREE from 'three';
import { haptics, pulse } from './haptics.js';
import { Crumbs } from './fx.js';
import { canvasTex } from './textures.js';

let g = null, flashMesh = null, flashA = 0, flashRate = 4, stopT = 0, slowT = 0, slowK = 1, wasKnocked = false;
const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false });
const rolls = {}, _jc = new THREE.Vector3();
const vr = () => !!(g && g.renderer && g.renderer.xr.isPresenting);
// each food's sauce (dry foods have none: crumbs only)
const K = 0xd8261c, MU = 0xffc20e, MAYO = 0xf6f0de, BBQ = 0x6a2a12, CHOC = 0x4a2510, SYRUP = 0xa8520e, BROWN = 0x5a2010;
export const SAUCES = {
  burger: [K, MU, K], hotdog: [K, MU], kebab: [0xd8352a, MAYO], pizza: [0xc8261c, 0xffd65a], taco: [0xc8301c, 0x7cb342, MAYO], burrito: [0xc8301c, 0x7cb342, MAYO],
  fries: [K, MAYO], nuggets: [BBQ, 0xe8501c], chicken: [BBQ, 0xe8501c], pancakes: [SYRUP, 0xc06a18], waffle: [SYRUP, 0xd8102e], doughnut: [0xff6fae, 0xfff0f6],
  icecream: [0xffc0d8, 0xfff3d6], choc: [CHOC], muffin: [CHOC], painchoc: [CHOC], churros: [CHOC], cupcake: [0xffb0d8, 0xfff0f6],
  icedbun: [0xfff8f0], tomato: [0xe53935], orange: [0xffa020], swirl: [0x7a4018], sausageroll: [BROWN],
};
// (the bite: the phone's big crumbs, the bite-mark rings, the foods being punched, the calorie sticker, the FOV kick)
let ringTex = null, fovK = 0, fovSet = null, fovBase = 70, sticker = null;
const rings = [], punches = [], _bv = new THREE.Vector3(), _bw = new THREE.Vector3(), _bq = new THREE.Quaternion();
const STICKER_CSS = `.kcal-fly { position: fixed; z-index: 4; left: 0; top: 0; pointer-events: none; will-change: transform, opacity; white-space: nowrap;
  font: 900 16px/1 "Arial Black", Arial, sans-serif; color: #fff; padding: 4px 8px 4px 7px; border-radius: 11px; background: linear-gradient(#ff9a4a, #ff5a1f);
  border: 2px solid #fff; box-shadow: 0 3px 0 #a8360c, 0 4px 12px rgba(0,0,0,.45); text-shadow: 0 2px 0 #7a2508; }
.kcal-fly small { font-size: 10px; letter-spacing: .5px; margin-left: 3px; }`;
const visRect = (e) => { if (!e) return null; const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.2) return null;
  if (!e.offsetParent && c.position !== 'fixed') return null;
  const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null; };
// (where the calories go: the eat-off's KCAL pill, else the eat meter in the corner; its box on the screen, and the thing to pop)
function counter() {
  const pill = document.body.classList.contains('eo-on') && document.getElementById('eo-kcal'), pr = pill && visRect(pill);
  if (pr) return { r: pr, pill: true, hit: () => { pill.classList.remove('pop'); void pill.offsetWidth; pill.classList.add('pop'); } };
  const w = g.player.wrist; if (!w || !g.player.flatMode || !w.visible || !w.parent) return null;
  const b = new THREE.Box3().setFromObject(w, true); if (b.isEmpty()) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; g.camera.updateMatrixWorld();
  for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) { _bv.set(X, Y, Z).project(g.camera); const x = (_bv.x + 1) / 2 * innerWidth, y = (1 - _bv.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { r: { x0, y0, x1, y1 }, hit: () => g.player.wristKick && g.player.wristKick(0.14) };
}
// (everything already on the HUD the sticker mustn't land on: the 3D notes (main.js noteRects: the banner, cards, words,
// speech, the eat meter) and the page's boxes and buttons)
function hudRects() {
  let out = []; try { out = ((g.rects && g.rects()) || []).filter(r => r.k !== 'word'); } catch (e) {}      // (not the floating words: gone before it lands)
  for (const e of document.querySelectorAll('button, #eo-hud .eo-c, #eo-combo.on, #eo-stage, #eo-vs.on, #eo-clock, #eo-call, #touch > *')) { const r = visRect(e); if (r) out.push(r); }
  return out;
}
function flySticker(kcal, at) {
  if (!document.getElementById('kcal-fly-css')) { const st = document.createElement('style'); st.id = 'kcal-fly-css'; st.textContent = STICKER_CSS; document.head.appendChild(st); }
  const to = counter(); if (!to) return;
  if (sticker) { sticker.remove(); sticker = null; }      // (one at a time: a quicker bite's sticker takes over)
  const W = innerWidth, H = innerHeight, e = sticker = document.createElement('span'); e.className = 'kcal-fly'; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `+${Math.max(1, Math.round(kcal)).toLocaleString('en-GB')}<small>KCAL</small>`; document.body.appendChild(e);
  const w = e.offsetWidth, h = e.offsetHeight, LS = 0.8, lw = w * LS, lh = h * LS, T = to.r, gap = 6;
  // where it starts: the food (a bite's always low on the screen; kept in the bottom band, off the screen's middle)
  _bv.copy(at).project(g.camera); let sx = (_bv.x + 1) / 2 * W, sy = (1 - _bv.y) / 2 * H;
  if (!(sx > 0 && sx < W) || _bv.z > 1) sx = W / 2; sx = Math.min(W - w / 2 - 6, Math.max(w / 2 + 6, sx)); sy = Math.min(H * 0.8, Math.max(H * 0.72, sy || H * 0.75));
  // where it lands: beside the counter, the first spot that's on the screen and clear of everything else on the HUD
  const tcx = (T.x0 + T.x1) / 2, tcy = (T.y0 + T.y1) / 2, right = tcx > W / 2;
  // (beside it first, then under it, then the nearest clear spot round it: every 6px out to 160px, closest first)
  const cands = [[right ? T.x1 + gap : T.x0 - gap - lw, tcy - lh / 2], [tcx - lw / 2, T.y1 + gap]], near = [];
  for (let dy = -60; dy <= 160; dy += 6) for (let dx = -160; dx <= 160; dx += 6) { const x = tcx - lw / 2 + dx, y = tcy - lh / 2 + dy; near.push([x, y, dx * dx + dy * dy * 1.5]); }
  near.sort((a, b) => a[2] - b[2]); for (const c of near) cands.push(c);
  // (the counter itself as big as it gets when it pops, and the pill's combo badge, on or not yet)
  const ix = (T.x1 - T.x0) * 0.13, iy = (T.y1 - T.y0) * 0.13, obst = hudRects(); let land = null;
  obst.push({ x0: T.x0 - ix, y0: T.y0 - iy, x1: T.x1 + ix, y1: T.y1 + iy });
  if (to.pill) obst.push({ x0: T.x1 - 80, y0: T.y0 - 20, x1: T.x1 + 12, y1: T.y0 + 6 });
  for (const [x, y] of cands) { const r = { x0: x, y0: y, x1: x + lw, y1: y + lh };
    if (r.x0 < 4 || r.y0 < 4 || r.x1 > W - 4 || r.y1 > H - 4) continue;
    if (r.x1 > W * 0.3 && r.x0 < W * 0.7 && r.y1 > H * 0.3 && r.y0 < H * 0.7) continue;      // (never in the middle of the screen)
    if (obst.some(o => r.x0 < o.x1 + 4 && r.x1 > o.x0 - 4 && r.y0 < o.y1 + 4 && r.y1 > o.y0 - 4)) continue;
    land = r; break; }
  // (nowhere clear: it shrinks away to nothing at the counter's edge instead of sitting on anything)
  const lx = land ? land.x0 + lw / 2 : tcx, ly = land ? land.y0 + lh / 2 : (T.y1 + 2), ls = land ? LS : 0.05;
  const side = right ? W - w / 2 - 8 : w / 2 + 8, P = (x, y, s, r, o) => ({ transform: `translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px) rotate(${r}deg) scale(${s})`, opacity: o });
  const a = e.animate([P(sx, sy, 0.5, -14, 0), { ...P(sx, sy - 18, 1.35, -8, 1), offset: 0.1 }, { ...P(sx, sy - 26, 1.1, -6, 1), offset: 0.18 }, { ...P(side, H * 0.26, 1, right ? 6 : -6, 1), offset: 0.45 },
    { ...P(lx, ly, ls * 1.15, -4, 1), offset: 0.62 }, { ...P(lx, ly, ls, -4, 1), offset: 0.68 }, { ...P(lx, ly, ls, -4, 1), offset: 0.88 }, P(lx, ly, ls * 0.6, -4, 0)], { duration: 1150, easing: 'ease-out' });
  setTimeout(() => { if (sticker === e) to.hit(); }, 1150 * 0.62);      // (the counter pops as it lands)
  a.onfinish = a.oncancel = () => { e.remove(); if (sticker === e) sticker = null; };
  juice.lastSticker = { w, h, obst, kcal: Math.round(kcal), land: land && { x0: land.x0, y0: land.y0, x1: land.x1, y1: land.y1 }, to: T, el: e };
}
function biteRing(at, s) {
  if (!ringTex) { ringTex = canvasTex(128, 128, (c) => {      // (a bite mark: a white ring with teeth marks round its inside)
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 10; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke();
    for (let k = 0; k < 10; k++) { const t = k / 10 * Math.PI * 2; c.beginPath(); c.arc(64 + Math.cos(t) * 45, 64 + Math.sin(t) * 45, 7, 0, 7); c.fill(); }
  }, { mips: false }); ringTex.userData.keep = true; }
  let r = rings.find(x => x.t >= x.life);
  if (!r) { if (rings.length >= 4) r = rings[0]; else { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, transparent: true, depthTest: false, depthWrite: false }));
    sp.renderOrder = 9; sp.raycast = () => {}; sp.name = 'bite ring'; g.scene.add(sp); rings.push(r = { sp }); } }
  r.t = 0; r.life = 0.26; r.s = s; r.sp.position.copy(at); r.sp.visible = true; r.sp.material.rotation = Math.random() * 6.28;
}

const note = (k, why) => { const L = juice.log; L.push({ k, why: why || '', t: performance.now() }); if (L.length > 200) L.shift(); };

export const juice = {
  log: [],
  // main.js: { camera, player, renderer, crumbs, puffs, sauce, words, fx (attackfx), solo() }
  init(o) {
    juice.reset(); g = o;
    flashMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), flashMat);
    flashMesh.renderOrder = 21; flashMesh.frustumCulled = false; flashMesh.visible = false; flashMesh.raycast = () => {};
    o.camera.add(flashMesh);
  },
  // a game ending (2.31.261: one page plays game after game): nothing of its world kept here, and the next game starts clean
  reset() {
    if (flashMesh) { if (flashMesh.parent) flashMesh.parent.remove(flashMesh); flashMesh.geometry.dispose(); flashMesh = null; }
    g = null; flashA = 0; stopT = 0; slowT = 0; slowK = 1; wasKnocked = false; fovK = 0; fovSet = null;
    rings.length = 0; punches.length = 0; for (const k in rolls) delete rolls[k]; if (sticker) { try { sticker.remove(); } catch (e) {} sticker = null; }
  },
  // BITE (see the top): it, the food (after the bite is taken); kcal, what the bite was worth; colors, its crumbs;
  // combo, the combo count; gone, it was the last bite (the food's already off the scene: a copy of it punches and shrinks away)
  bite(it, kcal, colors, combo = 0, gone = false) {
    if (!g || !it || !it.obj) return;
    const P = g.player, sc = P.scale || 1, flat = !vr() && P.flatMode, obj = it.obj;
    obj.updateWorldMatrix(true, false); const at = new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld);
    if (!gone && obj.parent) new THREE.Box3().setFromObject(obj, true).getCenter(at);
    // the chomp: a bite-mark ring (in the headset, off the food; on a phone, where the crumbs fly from: the food's up at
    // the mouth then, mostly off the bottom of the screen), and the food punched bigger and back (the last bite: a copy,
    // punched, shrinking away)
    if (g.scene && !flat) biteRing(at, 0.16 * sc);
    let o = obj, end = it.eatScale;
    if (gone && g.scene) { o = obj.clone(); obj.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.raycast = () => {}; g.scene.add(o); }
    if (!gone || o !== obj) { const was = punches.findIndex(p => p.o === o); if (was >= 0) punches.splice(was, 1);
      punches.push({ o, it: gone ? null : it, t: 0, base: gone ? o.scale.x : end, gone }); }
    // the phone's bite-mark ring, just under the mouth
    if (flat && g.scene) {
      const H = innerHeight, eb = document.getElementById('btn-eat'), er = eb && eb.offsetParent ? eb.getBoundingClientRect() : null;
      const py = Math.min(H * 0.72, er && er.top > H * 0.5 ? er.top - 40 : H * 0.72), cam = g.camera; cam.updateMatrixWorld();
      const cp = cam.getWorldPosition(_bw), p = _bv.set(0, 1 - 2 * py / H, 0.5).unproject(cam).sub(cp).normalize().multiplyScalar(0.42 * sc).add(cp);
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(_bq)), up = new THREE.Vector3(0, 1, 0).applyQuaternion(_bq);
      if (g.scene) biteRing(p, 0.1 * sc);
    }
    // the calories, flying to the counter
    if (flat && kcal > 0) try { flySticker(kcal, at); } catch (e) {}
    // a combo: a tiny jolt and a kick of the view's FOV
    if (combo >= 2) { this.shake(0.07 + Math.min(0.1, combo * 0.008), 'combo'); this.fovKick(1.6 + Math.min(2.4, combo * 0.2), 'combo'); }
    note('bite', it.type);
  },
  // the flat view's FOV widens a few degrees and eases back (never in the headset; off with the screen shake)
  fovKick(deg, why) { if (!g || vr() || !haptics.shake) return; fovK = Math.max(fovK, deg); note('fov', why); },
  get flashA() { return flashA; },
  get vr() { return vr(); },
  // a blink of colour over the whole view: k how strong (0..1), dur how long it takes to go. Softer in the headset
  flash(color, k = 0.35, dur = 0.25, why) {
    if (!g) return; k = vr() ? Math.min(0.22, k * 0.6) : k;
    flashMat.color.set(color); flashA = Math.max(flashA, k); flashRate = flashA / Math.max(0.05, dur); note('flash', why);
  },
  // a jolt: the flat view shakes; in a headset a rumble instead (never a moving view you didn't make)
  shake(k, why) {
    if (!g) return;
    if (vr()) { pulse(Math.min(1, 0.4 + k), 40 + k * 120); note('haptic', why); return; }
    if (haptics.shake) g.player.shake(k); note('shake', why);
  },
  // a gain: gold (or the given colours) sparks out of the spot, and the meter kicks
  pop(at, why, colors = [0xffd400, 0xffffff, 0xffb300], n = 16, kick = true) {
    if (!g) return;
    if (at && g.crumbs) g.crumbs.burst(at, colors, n, 1.3);
    if (at && g.puffs && g.camera.getWorldPosition(_jc).distanceTo(at) > 0.7) g.puffs.emit('spark', at, Math.max(3, n >> 2));      // (not right in your face: the meter, your hand)
    if (kick && g.player.wristKick) g.player.wristKick(0.22);
    if (vr()) pulse(0.3, 30);
    note('pop', why);
  },
  // a food's sauce out of `at` (a bite: a few drops; a big hit: more, faster), thrown along dir. False if it has none
  sauce(at, type, dir, big = false) {
    const c = SAUCES[type]; if (!g || !g.sauce || !c || !at) return false;
    g.sauce.splash(at, c, big ? 9 : 4 + (Math.random() * 2 | 0), big ? 2.2 : 1.2, dir);
    note('sauce', type); return true;
  },
  // hit-stop / slow-mo (see the top)
  stop(ms = 60, why) { if (!g || vr() || !g.solo()) return; stopT = Math.max(stopT, ms / 1000); note('stop', why); },
  slow(secs, k, why) { if (!g || vr() || !g.solo()) return; slowT = Math.max(slowT, secs); slowK = k; note('slow', why); },
  // the frame's step, after any hit-stop or slow-mo (real time keeps going: these run off the unscaled dt)
  scale(dt) {
    if (stopT > 0) { stopT -= dt; return dt * 0.06; }
    if (slowT > 0) { slowT -= dt; return dt * slowK; }
    return dt;
  },
  // a squad attack lands: knocked silly (stars round your head, a red blink, a jolt), then bounced back up
  knock(why) {
    if (!g) return;
    this.flash(0xff3030, 0.45, 0.5, why); this.shake(0.7, why);
    try { g.fx && g.fx.dizzyStars(1.3); } catch (e) {}
    note('stars', why);
  },
  // a counter rolling to its new value: a quick climb, a tick for each step (with the sound on), never lagging far
  roll(key, target, dt, onTick) {
    let r = rolls[key]; if (!r || target < r.v || !isFinite(r.v)) r = rolls[key] = { v: target, last: Math.floor(target) };
    if (r.v < target) { r.v = Math.min(target, r.v + Math.max((target - r.v) * dt * 8, dt * 6)); const f = Math.floor(r.v); if (f !== r.last) { r.last = f; onTick && onTick(); } }
    return r.v;
  },
  rolling(key, target) { const r = rolls[key]; return !!r && r.v < target - 1e-3; },
  update(dt) {
    if (!g) return;
    if (flashA > 0) { flashA = Math.max(0, flashA - flashRate * dt); flashMat.opacity = flashA; }
    flashMesh.visible = flashA > 0.002;
    for (const r of rings) { if (r.t >= r.life) continue; r.t += dt; const u = Math.min(1, r.t / r.life);
      r.sp.scale.setScalar(r.s * (0.55 + 1.6 * (1 - (1 - u) * (1 - u)))); r.sp.material.opacity = 0.95 * (1 - u * u); if (u >= 1) r.sp.visible = false; }
    for (let i = punches.length - 1; i >= 0; i--) { const p = punches[i]; p.t += dt;
      if (p.it && (p.it.dead || p.it.obj !== p.o)) { punches.splice(i, 1); continue; }
      const D = p.gone ? 0.24 : 0.2, u = Math.min(1, p.t / D), base = p.it ? p.it.eatScale : p.base;
      // (up fast past full size, then a wobble back: the bite's chomp; the last bite's copy punches, then shrinks to nothing)
      const k = p.gone ? (u < 0.3 ? 1 + 0.35 * u / 0.3 : 1.35 * (1 - (u - 0.3) / 0.7) ** 2) : u < 0.22 ? 1 + 0.3 * u / 0.22 : 1 + 0.3 * Math.exp(-(u - 0.22) * 9) * Math.cos((u - 0.22) * 16);
      p.o.scale.setScalar(base * (u >= 1 && !p.gone ? 1 : k));
      if (u >= 1) { if (p.gone) p.o.removeFromParent(); punches.splice(i, 1); } }
    const cam = g.camera;
    if (fovK > 0 || fovSet != null) {
      if (fovSet == null || cam.fov !== fovSet) fovBase = cam.fov;      // (the window was resized meanwhile: that's the new base)
      fovK = Math.max(0, fovK - dt * 12);
      if (fovK <= 0 || vr()) { cam.fov = fovBase; fovSet = null; fovK = 0; } else { cam.fov = fovBase + fovK; fovSet = cam.fov; }
      cam.updateProjectionMatrix();
    }
    // back on your feet after a knock-down: a quick bounce (the flat view; in the headset a buzz and a green blink)
    const P = g.player, kn = !!P.knock;
    if (wasKnocked && !kn) { if (vr()) { pulse(0.5, 60); this.flash(0x7cff6a, 0.15, 0.3, 'up'); } else P.bounceT = 0.45; note('bounce', 'up'); }
    wasKnocked = kn;
  },
};
