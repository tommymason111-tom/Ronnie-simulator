// JUICE: every hit, pickup, death and gain reads with the sound off. One place for the moments' feel:
//   flash  - things done to YOU: the whole view tints for a blink (a sphere round your head, so it works in the headset too)
//   shake  - big impacts: the flat view jolts (player.shake). NEVER in VR (comfort): the controllers rumble instead
//   pop    - gains: gold sparks off the moment and the meter kicks
//   stop   - hit-stop: the world slows to a crawl for ~60ms when your throw connects (phone/computer, on your own only:
//            in VR real hand speeds would be divided by a tiny step, and in a room the clock is the host's)
//   slow   - a short slow-mo beat (growing a size)
//   stars  - cartoon stars round your head (a squad attack landing), then a quick bounce back up (bounce)
//   roll   - a counter that rolls up to its new value, ticking as it goes
//   sauce  - a bite of anything saucy flicks out its sauce (glossy drops that splat on the floor: fx.js Sauce); a
//            thrown food landing on someone splashes more
// Everything it does is logged in juice.log (the tests read it, with the sound muted).
import * as THREE from 'three';
import { haptics, pulse } from './haptics.js';

let g = null, flashMesh = null, flashA = 0, flashRate = 4, stopT = 0, slowT = 0, slowK = 1, wasKnocked = false;
const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false });
const rolls = {}, _jc = new THREE.Vector3();
const vr = () => !!(g && g.renderer && g.renderer.xr.isPresenting);
// each food's sauce (dry foods have none: crumbs only)
const K = 0xd8261c, MU = 0xffc20e, MAYO = 0xf6f0de, BBQ = 0x6a2a12, CHOC = 0x4a2510, SYRUP = 0xa8520e, BROWN = 0x5a2010;
export const SAUCES = {
  burger: [K, MU, K], hotdog: [K, MU], kebab: [0xd8352a, MAYO], pizza: [0xc8261c, 0xffd65a], taco: [0xc8301c, 0x7cb342, MAYO], burrito: [0xc8301c, 0x7cb342, MAYO],
  fries: [K, MAYO], nuggets: [BBQ, 0xe8501c], chicken: [BBQ, 0xe8501c], pancakes: [SYRUP, 0xc06a18], waffle: [SYRUP, 0xd8102e], doughnut: [0xff6fae, 0xfff0f6],
  icecream: [0xffc0d8, 0xfff3d6], choc: [CHOC], muffin: [CHOC], painchoc: [CHOC], churros: [CHOC], cupcake: [0xffb0d8, 0xfff0f6], baconbap: [BROWN, K],
  icedbun: [0xfff8f0], tomato: [0xe53935], orange: [0xffa020], swirl: [0x7a4018], sausageroll: [BROWN],
};
const note = (k, why) => { const L = juice.log; L.push({ k, why: why || '', t: performance.now() }); if (L.length > 200) L.shift(); };

export const juice = {
  log: [],
  // main.js: { camera, player, renderer, crumbs, puffs, sauce, words, fx (attackfx), solo() }
  init(o) {
    g = o;
    flashMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), flashMat);
    flashMesh.renderOrder = 21; flashMesh.frustumCulled = false; flashMesh.visible = false; flashMesh.raycast = () => {};
    o.camera.add(flashMesh);
  },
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
    // back on your feet after a knock-down: a quick bounce (the flat view; in the headset a buzz and a green blink)
    const P = g.player, kn = !!P.knock;
    if (wasKnocked && !kn) { if (vr()) { pulse(0.5, 60); this.flash(0x7cff6a, 0.15, 0.3, 'up'); } else P.bounceT = 0.45; note('bounce', 'up'); }
    wasKnocked = kn;
  },
};
