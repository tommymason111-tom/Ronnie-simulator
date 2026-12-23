// LIDL BAGS ("pick one up: what's inside?", the owner, 2026-12-06). Pick one up and it comes up into the middle of
// your view, held up in front of you; the handles part, it tips towards you so you can see in, and what's inside comes
// out in front of you (food: grab it and eat it). Then the bag's gone: never an empty bag in your hand, and never a
// throw (THROW is hidden while it's open, main.js). On a phone, a computer and in a headset (in front of the headset);
// in a room everyone sees you open it (up in front of your face, the handles parting, the food coming out of it) and
// it's gone for everyone (mpsync.js 'bag': the host puts the food out, whoever opened it).
// What you see: on a phone or a computer the bag is drawn close to your eye and small (it looks the same), so a shelf
// in front of you never cuts into it, on a layer only your own camera draws (not the minimap or the emote camera); the
// real one is up in front of your face in the world, where everyone else sees it, and the food comes out of that. In a
// headset you see the real one, a little below your eyes, following your head gently.
//   start(bag, hand): yours (player.onGrab, main.js); remote(m): someone else's; update(dt): each frame, after you've
//   moved; busy: one's being opened (your hands are full till it's done: nothing else can be picked up)
import * as THREE from 'three';
import { FOODS } from './config.js';
import { bagParts, itemParts } from './foods.js';
import { NEW_ON, displayParts } from './newitems.js';
import { sfx } from './audio.js';
import { part, vcLambert } from './geo.js';

// what can be in one, with its icon on the card
export const BAG_FOOD = { burger: '', pizza: '', doughnut: '', hotdog: '', fries: '', kebab: '', chicken: '', taco: '', crisps: '', choc: '', cookie: '', icecream: '', sausageroll: '', croissant: '', baguette: '', muffin: '', pretzel: '', can: '', shake: '' };
// (seconds) up in front of you; the handles apart; tipped towards you; the food out; going; gone
const UP = 0.4, OPEN = 0.9, PEEK = 1.3, OUT = 1.75, GO = 2.0, END = 2.3;
export const BAG_TIME = END;
const LAYER = 4;                 // (your own, in front of your eyes: only your camera draws it)
const NEAR = 0.16;               // (metres from your eye the one you see is drawn at, on a phone or a computer)
const TILT = 0.72;                // (how far it tips its top towards you to show you inside, radians)
const COLS = [0x1e4ea8, 0xffd400, 0xe53935];

const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const easeBack = (x) => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const _c = new THREE.Vector3(), _qc = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _s = new THREE.Vector3(), _f = new THREE.Vector3();
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0);

// the parts every bag shares: the bag's own body and hem (foods.js), two handles that can part, the opening
let parts = null;
function sharedParts() {
  if (parts) return parts;
  const [[body, bodyMats], [hem, hemMat]] = bagParts();
  const handle = part(new THREE.TorusGeometry(0.07, 0.008, 6, 14, Math.PI), 0xffd400, [0, 0, 0]);      // (the bag's own yellow, in the shared paint: no new shader)
  // the opening: dark inside, darkest in the middle
  const mouth = new THREE.CircleGeometry(0.5, 28); mouth.rotateX(-Math.PI / 2); mouth.scale(0.25, 1, 0.112);
  const p = mouth.attributes.position, col = [], a = new THREE.Color('#050b1a'), b = new THREE.Color('#1c3068'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const r = Math.min(1, Math.hypot(p.getX(i) / 0.125, p.getZ(i) / 0.056)); c.copy(a).lerp(b, r * r); col.push(c.r, c.g, c.b); }
  mouth.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  parts = { body, bodyMats, hem, hemMat, handle, handleMat: vcLambert, mouth, mouthMat: vcLambert };
  return parts;
}

// with the new item models on (newitems.js), the bag opened is the new one: its body, and its two handles cut off at the
// rim so they can still part
let newParts = null;
function newSharedParts() {
  if (newParts || !NEW_ON) return newParts;
  const d = displayParts('lidlbag', 0); if (!d) return null;
  const [[geo, mat]] = d, pos = geo.attributes.position, ix = geo.index.array, RIM = 0.134, sides = [[], [], []];
  for (let t = 0; t < ix.length; t += 3) { let y = 0, z = 0; for (let k = 0; k < 3; k++) { y += pos.getY(ix[t + k]) / 3; z += pos.getZ(ix[t + k]) / 3; } sides[y < RIM ? 0 : z > 0 ? 1 : 2].push(ix[t], ix[t + 1], ix[t + 2]); }
  const [body, front, back] = sides.map((list, i) => { const g = geo.clone(); g.setIndex(list); if (i) g.translate(0, -RIM, i === 1 ? -0.035 : 0.035); g.computeBoundingSphere(); g.userData.keepCPU = true; return g; });
  return (newParts = { body, handles: [front, back], mat, rim: RIM });
}

// one bag being opened: the bag, its handles, its opening and what's in it (little copies of the real food, sat in it)
class BagModel {
  constructor(kinds) {
    const S = sharedParts(), N = newSharedParts(), root = this.root = new THREE.Group(); root.name = 'bag opening';
    this.top = N ? N.rim + 0.004 : 0.1785;      // (the height of the opening)
    if (N) root.add(new THREE.Mesh(N.body, N.mat)); else root.add(new THREE.Mesh(S.body, S.bodyMats), new THREE.Mesh(S.hem, S.hemMat));
    this.handles = [1, -1].map((sd, i) => { const pv = new THREE.Group(); pv.position.set(0, N ? N.rim : 0.17, 0.035 * sd); pv.add(N ? new THREE.Mesh(N.handles[i], N.mat) : new THREE.Mesh(S.handle, S.handleMat)); pv.userData.sd = sd; root.add(pv); return pv; });
    this.mouth = new THREE.Mesh(S.mouth, S.mouthMat); this.mouth.position.y = this.top; this.mouth.scale.z = 0.1; root.add(this.mouth);
    const n = kinds.length, R = Math.min(0.05, 0.105 / n + 0.012), step = Math.min(0.2 / n, R * 1.8);
    this.inside = kinds.map((type, i) => {
      const g = new THREE.Group(), m = new THREE.Group(); let r = 0.06, cx = 0, cy = 0, cz = 0;
      try { const ps = itemParts(type); for (const [geo, mat] of ps) m.add(new THREE.Mesh(geo, mat));
        const geo = ps[0] && ps[0][0]; if (geo) { if (!geo.boundingSphere) geo.computeBoundingSphere(); const bs = geo.boundingSphere; if (bs && bs.radius > 0.005 && isFinite(bs.radius)) { r = bs.radius; cx = bs.center.x; cy = bs.center.y; cz = bs.center.z; } } } catch (e) { /* (a plain one: it's only a glimpse) */ }
      const k = R / r; m.scale.setScalar(k); m.position.set(-cx * k, -cy * k, -cz * k); m.rotation.set(0.25 * (i % 2 ? 1 : -1), i * 1.9, 0);
      g.add(m); g.userData = { x: (i - (n - 1) / 2) * step, z: (i % 2 ? -1 : 1) * 0.012, R, lift: 0.5 + 0.15 * ((i * 7) % 3) }; root.add(g); return g;
    });
    root.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
    this.pose(0);
  }
  // the handles, the opening and what's in it, t seconds in
  pose(t) {
    const a = t <= UP ? 0 : easeBack(clamp01((t - UP) / (OPEN - UP)));
    for (const h of this.handles) h.rotation.x = h.userData.sd * 1.15 * a;
    this.mouth.scale.z = 0.1 + 0.9 * clamp01(a);
    this.inside.forEach((g, i) => { const u = g.userData, k = easeBack(clamp01((t - OPEN + 0.12 - i * 0.08) / 0.35)), f = clamp01((t - OUT - i * 0.12) / 0.22);
      g.position.set(u.x, this.top + u.R * (-1.25 + (1.25 + u.lift) * k) + 0.22 * f, u.z - 0.45 * f); g.scale.setScalar(1 - 0.5 * f); g.visible = f < 1; });      // (out: up and away from whoever's opening it, as the real one appears ahead)
  }
  layer(l) { this.root.traverse(o => o.layers.set(l)); }
  dispose() { this.root.removeFromParent(); }      // (the shapes and paint are shared: kept)
}

export class BagOpener {
  // o: { player, items, scene, crumbs, words, mp (set later), card (show(kinds): the flat screen's card), quiet() (a card
  //  in the middle already: no card) }
  constructor(o) {
    Object.assign(this, o);
    this.mine = null; this.others = new Map(); this.last = null;
    this.holder = { isBag: true, held: null, pulse() {}, vel: new THREE.Vector3(), speed: 0 };      // (who's holding it while it opens)
    this.player.carried = this.player.carried || [];
    this.player.camera.layers.enable(LAYER);
  }
  get busy() { return !!this.mine; }
  get net() { return this.mp && this.mp.on ? this.mp.net : null; }

  // ---- yours
  start(bag, hand) {
    const P = this.player;
    if (hand && hand.held === bag) hand.held = null;      // (out of your hand: it's the opening's now, and there's nothing to throw)
    if (this.mine || bag.dead) { if (bag.heldBy === hand) bag.heldBy = null; return false; }
    const n = 2 + Math.floor(Math.random() * 3), pool = Object.keys(BAG_FOOD), kinds = [];
    for (let i = 0; i < n; i++) kinds.push(pool[Math.floor(Math.random() * pool.length)]);
    bag.opened = true; bag.heldBy = this.holder; this.holder.held = bag; bag.resting = false; bag.vel.set(0, 0, 0); bag.spin.set(0, 0, 0);
    if (!P.carried.includes(bag)) P.carried.push(bag); P.busyHands = true;
    const model = new BagModel(kinds); model.layer(LAYER); model.root.visible = false; this.scene.add(model.root); bag.obj.visible = false;      // (shown once it's been put in front of you)
    this.mine = { bag, kinds, model, t: 0, frames: 0, sent: false, out: 0, carded: false, p0: bag.pos.clone(), q0: bag.obj.quaternion.clone(), vr: null };
    sfx('rustle', bag.pos, 0.8);
    return true;
  }
  update(dt) {
    if (this.mine) this.updateMine(this.mine, Math.min(dt, 0.1));
    for (const r of this.others.values()) this.updateOther(r, Math.min(dt, 0.1));
  }
  updateMine(m, dt) {
    const P = this.player, bag = m.bag, net = this.net;
    if (bag.dead || bag.heldBy !== this.holder) { this.endMine(false); return; }      // (gone, or someone else had it first)
    m.t += dt; m.frames++; const t = m.t;
    // tell everyone (once the room's heard you've got it: the frame after it was grabbed, mpsync.js ownership)
    if (!m.sent && m.frames >= 2) { m.sent = true; if (net && bag.nid) this.mp.bagOut(bag.nid, m.kinds); }
    if (t > 0.3 && !m.rustled) { m.rustled = true; sfx('rustle', bag.pos, 0.9); }      // (the handles coming apart)
    if (t >= PEEK - 0.05 && !m.dinged) { m.dinged = true; sfx('bag_peek', bag.pos, 0.35); }
    const xr = !!(P.renderer && P.renderer.xr.isPresenting), hs = P.rig.scale.x || 1;
    P.camera.matrixWorld.decompose(_c, _qc, _s);
    _f.set(0, 0, -1).applyQuaternion(_qc); const yaw = Math.atan2(-_f.x, -_f.z); _qy.setFromAxisAngle(AY, yaw);
    const e = easeOut(clamp01(t / UP)), tilt = TILT * easeInOut(clamp01((t - OPEN + 0.1) / (PEEK - OPEN + 0.1))), wob = 0.06 * Math.sin(t * 7) * (1 - clamp01((t - OPEN) / 0.6));
    const go = t > GO ? easeOut(clamp01((t - GO) / (END - GO))) : 0;
    // the real one, up in front of your face (everyone else sees it there; in a headset it's the one you see too)
    let tp = _v.set(0, -0.13 * hs, -0.36 * hs);
    if (xr) { tp.set(0, -0.16 * hs, -0.42 * hs); }
    tp.applyQuaternion(_qy).add(_c);
    const tq = _q.copy(_qy).multiply(_q2.setFromAxisAngle(AX, tilt)).multiply(_q2.setFromAxisAngle(AY, wob + go * 2.2));
    if (xr) {      // (following your head gently)
      if (!m.vr) m.vr = { p: tp.clone(), q: tq.clone() };
      const k = 1 - Math.exp(-dt * 7); m.vr.p.lerp(tp, k); m.vr.q.slerp(tq, k); tp.copy(m.vr.p); tq.copy(m.vr.q);
    } else m.vr = null;
    bag.pos.copy(m.p0).lerp(tp, e); bag.prev.copy(bag.pos); bag.obj.quaternion.copy(m.q0).slerp(tq, e);
    // the one you see
    const R = m.model.root;
    if (xr) { R.position.copy(bag.pos); R.quaternion.copy(bag.obj.quaternion); R.scale.setScalar(bag.obj.scale.x * (1 - go)); }
    else {
      // middle of the screen, about half its width on a phone held upright (less of a wide one's), drawn at NEAR
      const cam = P.camera, tv = Math.tan(THREE.MathUtils.degToRad((cam.fov || 70) / 2)), th = tv * (cam.aspect || 1);
      const dImg = Math.max(0.3 / (0.96 * th), 0.5 / tv, 0.3), k = NEAR / dImg;
      const yImg = -0.045 - 0.05 * clamp01((t - OPEN) / (PEEK - OPEN));
      const want = _w.set(0, yImg * k, -NEAR).applyQuaternion(_qc).add(_c), wq = _q2.copy(_qc).multiply(_q.setFromAxisAngle(AX, tilt)).multiply(_q.setFromAxisAngle(AY, wob + go * 2.2));
      const d0 = Math.max(0.05, m.p0.distanceTo(_c)), s0 = NEAR / d0;      // (where it was, the same size on the screen, at NEAR)
      R.position.copy(m.p0).sub(_c).multiplyScalar(s0).add(_c).lerp(want, e);
      R.quaternion.copy(m.q0).slerp(wq, e); R.scale.setScalar((s0 + (k - s0) * e) * (1 - go));
    }
    m.model.pose(t); R.visible = true;
    // the food comes out of the real one, in front of you (the host puts it out in a room: it's the host's food)
    while (m.out < m.kinds.length && t >= OUT + m.out * 0.12) {
      const type = m.kinds[m.out++];
      if (!net || this.mp.host) this.popOut(bag, type, -Math.sin(yaw), -Math.cos(yaw));
      if (xr && this.words) this.words.show(((FOODS[type] && FOODS[type].label) || type).toUpperCase(), mouthAt(bag, _w).add({ x: 0, y: 0.1, z: 0 }), '#ffffff', 0.035, 1.4);
    }
    if (t >= OUT && !m.titled) { m.titled = true; if (xr && this.words) this.words.show('IN THE BAG...', mouthAt(bag, _w).add({ x: 0, y: 0.2, z: 0 }), '#ffd400', 0.05, 2.2); }
    if (t >= GO + 0.1 && !m.carded) { m.carded = true; if (!xr && this.card && !(this.quiet && this.quiet())) this.card(m.kinds); }
    if (t >= END) this.endMine(true);
  }
  endMine(done) {
    const m = this.mine; if (!m) return; this.mine = null;
    const P = this.player, bag = m.bag; m.model.dispose();
    const i = P.carried.indexOf(bag); if (i >= 0) P.carried.splice(i, 1); P.busyHands = false;
    if (this.holder.held === bag) this.holder.held = null;
    this.last = { kinds: m.kinds.slice(), done, out: m.out, t: m.t };
    if (!done) { if (bag.heldBy === this.holder) bag.heldBy = null; if (!bag.dead) { bag.obj.visible = true; bag.opened = false; } return; }      // (back where it was: someone else's)
    // gone (a puff of Lidl colours where it was)
    if (!bag.dead) { if (this.crumbs && this.crumbs.burst) this.crumbs.burst(bag.pos.clone(), COLS, 14, 1.6); sfx('popout', bag.pos, 0.5); bag.heldBy = null; bag.obj.visible = true; this.items.remove(bag); }
  }
  // a piece of food out of the bag: up and out ahead of whoever opened it (from a little way past the bag, so it never
  // flies up through their view, huge)
  popOut(bag, type, fx, fz) {
    if (!FOODS[type]) return null;
    const hs = (this.player.rig && this.player.rig.scale.x) || 1, at = mouthAt(bag, new THREE.Vector3()).add({ x: fx * 0.42 * hs, y: -0.12 * hs, z: fz * 0.42 * hs });
    const sx = (Math.random() - 0.5) * 0.9, v = new THREE.Vector3(fx * 1.25 - fz * sx, 1.7 + Math.random() * 0.5, fz * 1.25 + fx * sx);
    const it = this.items.spawn(type, at, v); it.spawnScale = 0.2; sfx('popout', at, 0.6); return it;
  }

  // ---- someone else's ('bag' from them: the bag's number and what's in it)
  remote(m) {
    const mp = this.mp; if (!mp || !m) return;
    const nid = Number.isInteger(m.nid) ? m.nid : 0, kinds = Array.isArray(m.k) ? m.k.slice(0, 4).filter(t => typeof t === 'string' && Object.prototype.hasOwnProperty.call(BAG_FOOD, t) && FOODS[t]) : [];
    if (nid <= 0 || !kinds.length || this.others.has(nid) || this.others.size > 16) return;
    const bag = mp.byNid.get(nid);
    if (!bag || bag.dead || !bag.def || !bag.def.bag || (this.mine && this.mine.bag === bag)) return;
    if (m.f && bag.ownerId && bag.ownerId !== m.f) return;      // (not theirs: someone else had it first)
    const model = new BagModel(kinds); model.root.visible = false; this.scene.add(model.root); bag.obj.visible = false; bag.opened = true;
    this.others.set(nid, { nid, bag, kinds, model, t: 0, out: 0 });
    sfx('rustle', bag.pos, 0.7);
  }
  updateOther(r, dt) {
    const bag = r.bag; r.t += dt; const t = r.t;
    if (bag.dead) { r.model.dispose(); this.others.delete(r.nid); return; }
    if (t > 0.3 && !r.rustled) { r.rustled = true; sfx('rustle', bag.pos, 0.6); }
    const go = t > GO ? easeOut(clamp01((t - GO) / (END - GO))) : 0, R = r.model.root;
    R.position.copy(bag.pos); R.quaternion.copy(bag.obj.quaternion); R.scale.setScalar(bag.obj.scale.x * (1 - go)); r.model.pose(t); R.visible = true;
    // the host puts the food out (out of the bag, in front of whoever's opening it: the bag faces them)
    while (r.out < r.kinds.length && t >= OUT + r.out * 0.12) { const type = r.kinds[r.out++];
      if (this.mp && this.mp.host) { _f.set(0, 0, 1).applyQuaternion(bag.obj.quaternion); const l = Math.hypot(_f.x, _f.z) || 1; this.popOut(bag, type, -_f.x / l, -_f.z / l); } }
    if (t >= END) {
      r.model.dispose(); this.others.delete(r.nid);
      if (this.crumbs && this.crumbs.burst) this.crumbs.burst(bag.pos.clone(), COLS, 14, 1.6); sfx('popout', bag.pos, 0.4);
      bag.obj.visible = true; bag.dropNoTell = true; this.items.remove(bag); if (this.mp && !this.mp.host) this.mp.dead.set(r.nid, performance.now());      // (gone here too; the host's word won't bring it back)
    }
  }
  // everything stops (a new game, a new place)
  clear() { if (this.mine) this.endMine(false); for (const r of this.others.values()) { r.model.dispose(); if (!r.bag.dead) r.bag.obj.visible = true; } this.others.clear(); }
}

// the bag's opening, in the world
function mouthAt(bag, out) { return out.set(0, 0.2 * bag.obj.scale.x, 0).applyQuaternion(bag.obj.quaternion).add(bag.pos); }
