// SEARCH AND DESTROY: EXPLOSIONS (mixed into the game in snd.js). One look and one rule for everything that goes off:
// THE BOMB (THE BANG), the RPG's rocket, the grenade launcher's grenade, and anything thrown later (a kind each in
// sndkit.js BLAST; a gun's is its proj.blast, else a rocket's or a grenade's: blastKind).
//   - What you see (blastFx, on everyone's game): a white flash, a fireball rolling up out of a white-hot core, a
//     shockwave through the air and a ring of it along the floor, fire then black smoke going up (a column you can see
//     across the map), burnt bits thrown out and bouncing off the walls and floor, sparks, scorch marks, the level's own
//     light flaring orange, and near it the screen shaking, going white, your ears ringing.
//   - What it does (the host's word: blastHits, hostBlastAt): inside its kill radius it's a kill, whatever your health;
//     out to its edge it hurts less the further off you are (blastDmg); a wall between you and it saves you. A gun's
//     never hurts its own team, you included (as with every shot); THE BOMB gets everyone.
//   - A rocket or a grenade (or anything thrown that goes off: a gun with proj.blast): the host's own and its bots' are
//     worked out on the host's game where they land; a guest's own game says where theirs went off (sdBlast), and the
//     host checks it's one they really fired that could have got there by then (noteProj keeps a note of each).
// To make something else go off (a thrown grenade): blastFx(at, kind) on every game where it lands, and on the host
// hostBlastAt(by, at, G, kind) (or a guest asks: sdBlast { a, g }).
// Made once (initBlasts, from initFx) and reused, a few at a time; every material a kind the game already draws, so their
// shaders are built while the level loads, and every picture's sent to the graphics card then: nothing new is made when
// one goes off.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { BLAST, blastKind, blastDmg, GUNS, flashTexture } from './sndkit.js';
export { BLAST, blastKind, blastDmg };

const N_RIGS = 4, N_DEB = 128, RIG = { fire: 10, smoke: 12 }, BIG = { fire: 20, smoke: 28 };
const DEB_COL = [0x2b2522, 0x3a302a, 0x4a3b30, 0x5b4636, 0x1c1a19, 0x6b5a4a];
// the fire's colours as it burns out: white-hot, yellow, orange, deep red, gone dark (sRGB)
const FIRE = [[0, 1, 0.98, 0.86], [0.1, 1, 0.84, 0.42], [0.35, 1, 0.5, 0.12], [0.7, 0.66, 0.16, 0.04], [1, 0.3, 0.06, 0.02]];
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _s = new THREE.Vector3();
const ease = (k) => 1 - (1 - k) * (1 - k);
function fireCol(k, c) { let i = 1; while (i < FIRE.length - 1 && FIRE[i][0] < k) i++; const a = FIRE[i - 1], b = FIRE[i], u = Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0])));
  return c.setRGB(a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u, THREE.SRGBColorSpace); }
// the pictures (made once): a soft ring (the shockwave), a puff of smoke, a ball of flame (lumpy, so a fireball of them
// isn't a smooth blob; half of them drawn adding light, so where they overlap it burns white, half laid on solid, so
// the orange and the deep red still show against a bright sky)
function softTex(draw) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d'), 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
let TEX = null;
const textures = () => TEX || (TEX = {
  ring: softTex((g, c) => { const rg = g.createRadialGradient(c, c, 30, c, c, 62); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.7, 'rgba(255,240,200,0.9)'); rg.addColorStop(0.82, 'rgba(255,200,120,0.5)'); rg.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); }),
  smoke: softTex((g, c) => { for (let i = 0; i < 7; i++) { const x = c + Math.cos(i * 2.4) * 18 * (i ? 1 : 0), y = c + Math.sin(i * 2.4) * 16 * (i ? 1 : 0), rg = g.createRadialGradient(x, y, 2, x, y, 40); rg.addColorStop(0, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); } }),
  fire: softTex((g, c) => { for (let i = 0; i < 6; i++) { const a = i * 2.1, r = i ? 13 + (i % 3) * 5 : 0, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r * 0.9, rg = g.createRadialGradient(x, y, 1, x, y, i ? 34 : 46);
    rg.addColorStop(0, 'rgba(255,255,255,0.95)'); rg.addColorStop(0.4, 'rgba(255,236,200,0.6)'); rg.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); } }),
});

export const BLASTS = {
  // the pieces: one big set for THE BOMB (this.boom), N_RIGS smaller ones for everything else (more at once than that:
  // the one that's been going longest is taken over), and the burnt bits (one instanced mesh for all of them)
  initBlasts() {
    const T = textures(), grp = this.grp, sg = new THREE.SphereGeometry(1, 20, 14), rg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const add = (o, ro) => { o.visible = false; o.frustumCulled = false; o.renderOrder = ro; grp.add(o); return o; };
    const spr = (map, glow, col) => new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: col ?? 0xffffff, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
    const rig = (big) => { const n = big ? BIG : RIG; return { big, t: -1, K: null, at: new THREE.Vector3(), fl: 0, fp: [], sp: [],
      flash: add(spr(flashTexture(), true), 6), shock: add(spr(T.ring, true), 5), core: add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, depthWrite: false })), 5),
      ring: add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: T.ring, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), 5),
      fire: Array.from({ length: n.fire }, (_, i) => add(spr(T.fire, i % 2 === 0), 4)), smoke: Array.from({ length: n.smoke }, () => add(spr(T.smoke, false, 0x2a2420), 3)) }; };
    this.boom = rig(true); this.rigs = Array.from({ length: N_RIGS }, () => rig(false));
    // (a lumpy chunk with flat faces: drawn like the empties, so no shader of its own)
    this.debM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), N_DEB); this.debM.count = 0; this.debM.frustumCulled = false; this.debM.name = 'sd blast debris';
    this.debM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.debM.setColorAt(0, _c.set(1, 1, 1)); grp.add(this.debM); this.debs = [];
    for (const t of [T.ring, T.smoke, T.fire, flashTexture()]) try { this.g.renderer.initTexture(t); } catch (e) {}
    this.blastLight = null; this.g.scene.traverse(o => { if (!this.blastLight && (o.isHemisphereLight || o.isAmbientLight)) this.blastLight = o; });      // (the light that flares up: one already in the level, so no new shaders)
    this.lightSet = null; this.deafT = 0; this.deafK = 0;
  },
  allRigs() { return this.rigs ? [this.boom, ...this.rigs] : []; },
  blasting() { return this.allRigs().some(X => X.t >= 0); },
  // IT GOES OFF HERE (everyone's game: what it looks and sounds like, and what it does to you if you're near). at: where
  // (just off the wall or floor it hit); n: that surface's way out (a scorch on a wall), if it hit one
  blastFx(at, kind, n) {
    const K = BLAST[kind]; if (!K || !at || !this.rigs) return; const fl = this.floor(at.x, at.z);
    const X = kind === 'bomb' ? this.boom : this.rigs.find(r => r.t < 0) || this.rigs.reduce((a, b) => (b.t > a.t ? b : a));
    this.rigStart(X, at, K, fl);
    sfx(K.snd, at, K.vol); this.burst(at, [0xffd400, 0xff9a1a, 0xff6d00, 0xffffff, 0xc1440e, 0xffe082], K.sparks, 5 + K.s * 1.6);
    this.debris(at, K);
    // scorch marks: round it on the floor (if it went off near it), and on the wall it hit
    const up = _w.set(0, 1, 0), R = Math.min(K.r * 0.5, 1 + K.s * 0.9);
    if (at.y - fl < K.s * 1.5) for (let i = 0; i < K.marks; i++) { const a = i / K.marks * Math.PI * 2 + Math.random(), r = i ? Math.random() * R : 0;
      this.mark(_v.set(at.x + Math.cos(a) * r, fl + 0.006, at.z + Math.sin(a) * r), up, i % 3 ? 0x1c1612 : 0x3a2418, (0.7 + Math.random() * 0.8) * Math.sqrt(K.s) * (i ? 1 : 1.6)); }
    if (n && Math.abs(n.y) < 0.7) this.mark(_v.copy(at).addScaledVector(n, -0.14), n, 0x1c1612, 1.1 * Math.sqrt(K.s));
    // you, near it: the screen shakes (more the nearer), goes white if you saw it, your ears ring; a headset's hands buzz
    const P = this.g.player, d = P.head.distanceTo(at), near = Math.max(0, 1 - d / K.near); if (near <= 0) return;
    for (const h of P.hands || []) h.pulse && h.pulse(near, 250 + 120 * K.s);
    if (P.flatMode) this.shake = Math.max(this.shake || 0, K.shake * near);
    if (this.flashEl && d < K.near * 0.55 && this.canSee(at, P.head)) { this.flashEl.className = ''; void this.flashEl.offsetWidth; this.flashEl.className = 'boom'; }
    const deaf = near * near; if (deaf > 0.15) { const was = this.deafT > this.clock ? this.deafK : 0; this.deafT = Math.max(this.deafT || 0, this.clock + 0.8 + 2.2 * deaf); this.deafK = Math.max(was, 0.75 * deaf); }
  },
  // how deaf the bang's left you right now (0..1: snd.js muffles the game's sound by it)
  deafNow() { const left = (this.deafT || 0) - this.clock; return left > 0 ? (this.deafK || 0) * Math.min(1, left / 1.2) : 0; },
  // a set of pieces started off: the fire thrown out and up, the smoke after it (some of it rolling out along the floor)
  rigStart(X, at, K, fl) {
    const s = K.s; X.t = 0; X.K = K; X.at.copy(at); X.fl = fl;
    for (const k of ['flash', 'shock', 'core']) { X[k].visible = true; X[k].position.copy(at); } X.ring.visible = true; X.ring.position.set(at.x, fl + 0.06, at.z);
    const nf = Math.min(X.fire.length, K.fire), ns = Math.min(X.smoke.length, K.smoke), rs = Math.sqrt(s);
    X.fp = X.fire.slice(0, nf).map((m, i) => { const a = i / nf * Math.PI * 2 + Math.random() * 0.8, out = (0.9 + Math.random() * 1.8) * s, up = (0.8 + Math.random() * 1.8) * s; m.position.copy(at); m.material.rotation = Math.random() * 6.3;
      return { m, v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out), d: Math.random() * 0.07, life: (0.7 + Math.random() * 0.6) * rs, s0: (0.8 + Math.random() * 0.7) * s, rot: (Math.random() - 0.5) * 2 }; });
    for (const m of X.fire.slice(nf)) m.visible = false;
    X.sp = X.smoke.slice(0, ns).map((m, i) => { const skirt = i % 3 === 0, a = i / ns * Math.PI * 2 + Math.random(), out = skirt ? (1.8 + Math.random() * 1.6) * s : (0.12 + Math.random() * 0.4) * s, up = skirt ? 0.2 + Math.random() * 0.4 : (0.8 + Math.random() * 1.2) * rs * 1.3;
      m.position.set(at.x, skirt ? fl + 0.35 * rs : at.y + 0.3 * s, at.z); m.material.rotation = Math.random() * 6.3;
      return { m, v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out), d: 0.1 + Math.random() * 0.35, life: (2.4 + Math.random() * 1.8) * rs, s0: (0.7 + Math.random() * 0.6) * s * (skirt ? 0.8 : 1), skirt, rot: (Math.random() - 0.5) * 0.5, g: (0.15 + Math.random() * 0.12) * rs }; });
    for (const m of X.smoke.slice(ns)) m.visible = false;
    this.rigTick(X, 0);
  },
  rigTick(X, dt) {
    const t = (X.t += dt), K = X.K, s = K.s; let any = false;
    const f = t / 0.22; X.flash.visible = f < 1; if (f < 1) { X.flash.scale.setScalar(s * (4 + 6 * ease(f))); X.flash.material.opacity = 1 - f; }      // (the white pop)
    const k1 = t / 0.32; X.shock.visible = k1 < 1; if (k1 < 1) { X.shock.scale.setScalar(2 * K.r * ease(k1) + 0.5); X.shock.material.opacity = 0.7 * Math.pow(1 - k1, 1.5); }      // (the shockwave, out to its edge in a third of a second)
    const c = t / 0.45; X.core.visible = c < 1; if (c < 1) { X.core.scale.setScalar(s * (0.35 + 1.4 * ease(c))); X.core.material.opacity = 1 - c; }      // (the white-hot middle)
    const r = t / 0.8; X.ring.visible = r < 1; if (r < 1) { X.ring.scale.setScalar(2.3 * K.r * ease(r) + 0.5); X.ring.material.opacity = 0.9 * (1 - r); }      // (the ring along the floor)
    // the fireball: puffs of flame thrown out and rolling up, white, yellow, orange, deep red, gone
    for (const p of X.fp) { const k = (t - p.d) / p.life; if (k < 0 || k >= 1) { p.m.visible = false; any = any || k < 0; continue; } any = true; p.m.visible = true;
      p.v.multiplyScalar(Math.max(0, 1 - dt * 2.8)); p.v.y += dt * 1.5 * s; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(p.s0 * (0.55 + 1.9 * Math.sqrt(k)));
      p.m.material.rotation += p.rot * dt; fireCol(k, p.m.material.color); p.m.material.opacity = Math.min(1, k * 14) * Math.pow(1 - k, 1.1); }
    // the smoke: black where it comes out of the fire, greyer as it climbs and spreads (the column), some rolling out low
    for (const p of X.sp) { const k = (t - p.d) / p.life; if (k < 0 || k >= 1) { p.m.visible = false; any = any || k < 0; continue; } any = true; p.m.visible = true;
      p.v.multiplyScalar(Math.max(0, 1 - dt * (p.skirt ? 1.6 : 0.6))); p.v.y += dt * (p.skirt ? 0.12 : p.g); p.m.position.addScaledVector(p.v, dt);
      p.m.scale.setScalar(p.s0 * (0.9 + 1.9 * Math.sqrt(k))); p.m.material.rotation += p.rot * dt;
      p.m.material.color.setHex(0x221c18).lerp(_c2.setHex(0x6a645c), Math.min(1, k * 1.3)); p.m.material.opacity = 0.92 * Math.min(1, k * 6) * Math.pow(1 - k, 0.9); }
    if (t > 1 && !any) { X.t = -1; for (const k of ['flash', 'shock', 'core', 'ring']) X[k].visible = false; }
  },
  // burnt bits thrown out: off the floor and the walls, rolling to a stop, gone after a few seconds
  debris(at, K) {
    if (!this.debM) return; const rs = Math.sqrt(K.s), big = K.s > 2 ? 2.2 : 1.2;
    for (let i = 0; i < K.debris; i++) { if (this.debs.length >= N_DEB) this.debs.shift(); const a = Math.random() * Math.PI * 2, sp = (3 + Math.random() * 7) * rs, up = (2.5 + Math.random() * 5.5) * rs;
      this.debs.push({ p: at.clone(), v: new THREE.Vector3(Math.cos(a) * sp, up, Math.sin(a) * sp), r: new THREE.Euler(Math.random() * 3, Math.random() * 3, 0), w: new THREE.Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, 0),
        t: 0, life: 2.6 + Math.random() * 2, sz: new THREE.Vector3(0.03 + Math.random() * 0.06, 0.025 + Math.random() * 0.04, 0.03 + Math.random() * 0.05).multiplyScalar(big), c: DEB_COL[i % DEB_COL.length], still: false }); }
  },
  debrisTick(dt) {
    const M = this.debM; if (!M || (!this.debs.length && !M.count)) return; let n = 0; this.debs = this.debs.filter(b => (b.t += dt) < b.life);
    for (const b of this.debs) {
      if (!b.still) { b.v.y -= 9.8 * dt; const L = b.v.length() * dt;
        if (L > 1e-4) { _v.copy(b.v).normalize(); const h = this.hitsAlong(b.p, _v, L + 0.02, false); if (h.length && h[0][0] <= L) { b.p.addScaledVector(_v, Math.max(0, h[0][0] - 0.02)); b.v.reflect(h[0][2]).multiplyScalar(0.35); } else b.p.addScaledVector(b.v, dt); }      // (a wall: it bounces off)
        const fl = this.floor(b.p.x, b.p.z) + b.sz.y; if (b.p.y < fl) { b.p.y = fl; b.v.y = Math.abs(b.v.y) * 0.3; b.v.x *= 0.55; b.v.z *= 0.55; b.w.multiplyScalar(0.5); if (b.v.lengthSq() < 0.15) b.still = true; }
        b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; }
      const k = b.t > b.life - 0.5 ? (b.life - b.t) / 0.5 : 1; _q.setFromEuler(_e.copy(b.r)); _m.compose(b.p, _q, _s.copy(b.sz).multiplyScalar(k)); M.setMatrixAt(n, _m); M.setColorAt(n, _c.setHex(b.c)); n++; }
    M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  },
  // every frame: the pieces, the bits, and the light of it (the level's own fill light turned up and warmed orange, the
  // nearer the brighter, then back to whatever it's meant to be: weather can change it meanwhile)
  blastTick(dt) {
    let k = 0; const P = this.g.player.head;
    for (const X of this.allRigs()) { if (X.t < 0) continue; this.rigTick(X, dt); if (X.t < 0) continue;
      const t = X.t, e = t < 0.06 ? t / 0.06 : Math.max(0, 1 - (t - 0.06) / (0.55 + 0.2 * X.K.s)), near = Math.max(0, 1 - P.distanceTo(X.at) / (X.K.near * 1.6)); k += X.K.light * e * near; }
    this.debrisTick(dt);
    const L = this.blastLight; if (!L) return; let S = this.lightSet;
    if (k <= 1e-4) { if (S) { if (Math.abs(L.intensity - S.i) < 1e-6) L.intensity = S.base; if (L.color.equals(S.col)) L.color.copy(S.baseCol); this.lightSet = null; } return; }
    if (!S) S = this.lightSet = { base: L.intensity, baseCol: L.color.clone(), i: L.intensity, col: L.color.clone() };
    else { if (Math.abs(L.intensity - S.i) > 1e-6) S.base = L.intensity; if (!L.color.equals(S.col)) S.baseCol.copy(L.color); }      // (changed by something else meanwhile: that's what it's meant to be now)
    L.intensity = S.i = S.base * (1 + 1.6 * Math.min(2, k)); L.color.copy(S.baseCol).lerp(_c.setHex(0xffa850), Math.min(0.45, k * 0.3)); S.col.copy(L.color);
  },
  // (the game's over: the light put back if it's still ours)
  disposeBlasts() { const L = this.blastLight, S = this.lightSet; if (L && S) { if (Math.abs(L.intensity - S.i) < 1e-6) L.intensity = S.base; if (L.color.equals(S.col)) L.color.copy(S.baseCol); } this.lightSet = null; },

  // ---- what it does (the host)
  // who a blast at `at` reaches, by `by` (their team's safe from a gun's), and how hard: [{ id, d, dmg }] (dmg Infinity: a
  // kill). Measured to the nearest of their feet, middle and head; it reaches them only if it can see their middle or
  // their head, from where it went off or just above (its fire goes up: a counter or a low wall in front of you won't
  // save your top half; a wall between: nothing), unless they're right on top of it (THE BOMB: K.thru)
  blastHits(by, at, kind) {
    const K = BLAST[kind], out = []; if (!K || !at) return out; const S = by ? this.F.get(by) : null, o = at.clone(), h = new THREE.Vector3(), mid = new THREE.Vector3(), ft = new THREE.Vector3();
    const o2 = o.clone(); o2.y += 0.6; const up = this.canSee(o, o2);      // (not up through a ceiling)
    for (const [id, f] of this.F) { if (!f.alive || (kind !== 'bomb' && S && f.team === S.team)) continue; if (!this.headOf(id, h)) continue;
      const fl = this.floor(h.x, h.z); h.y = Math.max(h.y, fl + 1.2); mid.set(h.x, (fl + h.y) / 2 + 0.1, h.z); ft.set(h.x, fl + 0.15, h.z);
      const d = Math.min(o.distanceTo(h), o.distanceTo(mid), o.distanceTo(ft)); if (d > K.r) continue;
      if (!(d < (K.thru || 0)) && !this.canSee(o, mid) && !this.canSee(o, h) && !(up && this.canSee(o2, h))) continue;
      out.push({ id, d: Math.round(d * 100) / 100, dmg: blastDmg(K, d) }); }
    return out;
  },
  // the host: it goes off at `at` (by: whose; G: the gun it came out of, none for THE BOMB). Everyone it reaches is hurt,
  // or out, thrown away from it
  hostBlastAt(by, at, G, kind = blastKind(G)) {
    if (!this.H || !BLAST[kind]) return []; const hits = this.blastHits(by, at, kind), blast = { at: at.clone(), why: kind === 'bomb' ? 'boom' : '' };
    for (const e of hits) { const V = this.F.get(e.id); if (!V || !V.alive) continue; this.hostDamage(e.id, by, e.dmg === Infinity ? Math.max(1, Math.ceil(V.hp)) : e.dmg, 0, blast.at, G || null, blast); }
    return hits;
  },
  // someone's rocket or grenade went off (their own game's word): one they really fired (from a gun they had then: still
  // going off if they've been killed since, as the host's own do), somewhere it could have got to by now
  hostBlastAsk(from, m) {
    const H = this.H; if (!H || this.phase !== 'live' || !Array.isArray(m.a) || m.a.length !== 3 || !m.a.every(n => typeof n === 'number' && isFinite(n) && Math.abs(n) < 1e4)) return;
    const G = GUNS[Number(m.g)]; if (!blastKind(G) || !this.F.get(from)) return;
    const at = new THREE.Vector3(m.a[0], m.a[1], m.a[2]), q = H.pj && H.pj.get(from); if (!q) return;
    const i = q.findIndex(e => { const dt = this.clock - e.t + 0.75; return e.g === G.id && dt < 9 && e.a.distanceTo(at) <= e.sp * dt + 0.5 * G.proj.grav * dt * dt + 3; }); if (i < 0) return; q.splice(i, 1);
    this.hostBlastAt(from, at, G);
  },
  // (the host keeps a note of every rocket and grenade a player fires from a gun they've got, to check one going off
  // against: the last few each. Its own and its bots' it works out itself)
  noteProj(owner, G, at, v) {
    if (!this.host || !this.H || !blastKind(G) || owner === this.me) return; const f = this.F.get(owner); if (!f || f.bot) return;
    { const W = this.load(owner); if (W.P !== G.id && W.S !== G.id) return; } const L = this.H.pj || (this.H.pj = new Map()), q = L.get(owner) || []; q.push({ g: G.id, a: at.clone(), sp: v.length(), t: this.clock }); while (q.length > 8) q.shift(); L.set(owner, q);
  },
};
