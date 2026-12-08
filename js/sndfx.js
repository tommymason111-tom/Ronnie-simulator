// SEARCH AND DESTROY: the effects (mixed into the game in snd.js). Tracers that fly from the muzzle (the sniper's
// leaves a trail), muzzle flashes, sauce splats left on the walls and floor where shots land (in each gun's own sauce,
// through both sides of a wall a shot went through), a puff of bits, the empties spat out of your gun and tinkling on
// the floor, a splat on the floor under whoever's hit, everyone else's footsteps where they are, and THE BOMB going
// off. All pooled: a few instanced meshes and a handful of reused ones, made once, so nothing's built mid-round.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { casingGeo, splatTexture, flashGeo, flashTexture, GUN, GUNS, SDW } from './sndkit.js';
import { weaponWarmProbe, setWeaponEnv } from './weapons/mat.js';
import { prebuildAll, flashSize, caseSize, backBlast } from './weapons/asset.js';
import { envTex } from './quality.js';

const N_BITS = 220, N_MARKS = 120, N_CASES = 48, N_TR = 28, N_FL = 8;
const _eu = new THREE.Euler(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _c = new THREE.Color();
const CASE_COL = Object.assign(Object.create(null), { beans: 0xff7a1a, gravy: 0x9a6a3a, cheese: 0xffb300, mustard: 0xffc400 });
const N_SMOKE = 14;
// THE BANG's pictures: a soft white ring for the shockwave, a puff of smoke (made once)
function softTex(draw) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d'), 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
const ringTex = () => softTex((g, c) => { const rg = g.createRadialGradient(c, c, 30, c, c, 62); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.7, 'rgba(255,240,200,0.9)'); rg.addColorStop(0.82, 'rgba(255,200,120,0.5)'); rg.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); });
const smokeTex = () => softTex((g, c) => { for (let i = 0; i < 7; i++) { const x = c + Math.cos(i * 2.4) * 18 * (i ? 1 : 0), y = c + Math.sin(i * 2.4) * 16 * (i ? 1 : 0), rg = g.createRadialGradient(x, y, 2, x, y, 40); rg.addColorStop(0, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); } });

export const FX = {
  initFx() {
    const grp = this.grp;
    // the guns' material (js/weapons): the level's reflections at full strength, its shader built while the level loads, and
    // every gun's model made in the page's quiet moments (nobody's first sight of a gun builds it mid-round)
    setWeaponEnv(envTex(), 1); grp.add(weaponWarmProbe()); prebuildAll(GUNS.map(G => G.id));
    // the bits (a puff when a shot lands, a burst when someone's hit or goes down): one instanced mesh, coloured each
    this.bitM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.028), new THREE.MeshBasicMaterial({ color: 0xffffff }), N_BITS); this.bitM.count = 0; this.bitM.frustumCulled = false; this.bitM.name = 'sd bits'; this.bitM.setColorAt(0, _c.set(1, 1, 1)); grp.add(this.bitM); this.bits = [];
    // the marks on the walls and floor: one instanced mesh of splats, the oldest painted over first
    this.markM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: splatTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N_MARKS);
    this.markM.count = 0; this.markM.frustumCulled = false; this.markM.name = 'sd marks'; this.markM.renderOrder = 1; this.markM.setColorAt(0, _c.set(1, 1, 1)); grp.add(this.markM); this.markN = 0;
    // the empties
    this.caseM = new THREE.InstancedMesh(casingGeo(), new THREE.MeshLambertMaterial({ color: 0xffffff }), N_CASES); this.caseM.count = 0; this.caseM.frustumCulled = false; this.caseM.name = 'sd casings'; this.caseM.setColorAt(0, _c.set(1, 1, 1)); grp.add(this.caseM); this.cases = [];
    // tracers and muzzle flashes, reused
    const tg = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true); tg.rotateX(Math.PI / 2); tg.translate(0, 0, 0.5);
    this.trPool = []; for (let i = 0; i < N_TR; i++) { const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.frustumCulled = false; m.name = 'sd tracer'; m.userData.life = 0; grp.add(m); this.trPool.push(m); }
    const fg = flashGeo(); this.flPool = []; for (let i = 0; i < N_FL; i++) { const m = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: flashTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.visible = false; m.frustumCulled = false; m.name = 'sd flash'; m.userData.life = 0; grp.add(m); this.flPool.push(m); }
    this.trI = 0; this.flI = 0; this.stepAt = new Map();
    // THE BANG: made now and kept (one at a time), every material a kind the game already draws, the pictures sent to the
    // graphics card now: going off is just moving and fading these
    const bm = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o }), sg = new THREE.SphereGeometry(1, 20, 14), add = (o) => { o.visible = false; o.frustumCulled = false; grp.add(o); return o; };
    const rt = ringTex(), st = smokeTex(); this.boom = {
      flash: add(new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))),
      core: add(new THREE.Mesh(sg, bm({ color: 0xfff3b0 }))), ball: add(new THREE.Mesh(sg, bm({ color: 0xff6d00 }))),
      ring: add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), bm({ map: rt, blending: THREE.AdditiveBlending }))),
      smoke: Array.from({ length: N_SMOKE }, () => add(new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, color: 0x2a2622 })))), puffs: [], t: -1, at: new THREE.Vector3(), light: null };
    this.boom.flash.renderOrder = this.boom.ring.renderOrder = 5; for (const tx of [rt, st, flashTexture()]) try { this.g.renderer.initTexture(tx); } catch (e) {}
    this.g.scene.traverse(o => { if (!this.boom.light && (o.isHemisphereLight || o.isAmbientLight)) this.boom.light = o; });      // (the light that flashes up: one already in the level, so no new shaders)
  },
  // a tracer from a to b: a streak flying along it (the sniper's leaves a trail hanging in the air)
  tracer(a, b, G, mine) {
    const d = a.distanceTo(b); if (d < 0.05 || !this.trPool) return; const m = this.trPool[this.trI++ % N_TR], u = m.userData, trail = G.id === 'sausage' || G.id === 'baguette';
    u.a = a.clone(); u.b = b.clone(); u.d = d; u.t = 0; u.speed = 160; u.trail = trail; u.w = (mine ? 0.005 : 0.009) * (G.id === 'sausage' ? 2 : G.pellets > 1 ? 0.8 : G.dmg > 45 ? 1.5 : 1); u.life = trail ? 0.7 : d / u.speed + 0.06;
    m.material.color.setHex(G.tr || 0xfff3c4); m.material.opacity = 0.95; m.visible = true;
  },
  // the flash at someone's muzzle (your own gun's is on the gun itself: sndguns.js)
  // (sized by the gun's own fx, js/weapons/guns.js; a crossbow has none; a rocket's backblast out of the back of the tube,
  // not for your own: it goes out behind you, and drawn at your own gun it was a glare over your whole view)
  flash(at, G, dir, mine) {
    const fs = flashSize(G.id, 1.4, 0.45); if (!this.flPool || fs === 0) return; const m = this.flPool[this.flI++ % N_FL], u = m.userData; m.position.copy(at); if (dir) { _v.copy(at).add(dir); m.lookAt(_v); m.rotateZ(Math.random() * 6); } else m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    u.t = 0; u.life = 0.06; u.s = fs ?? (G.pellets > 1 || G.dmg > 45 ? 0.32 : 0.2); m.scale.setScalar(u.s); m.material.color.setHex(G.id === 'monstor' ? 0xb4ff6a : 0xffd890); m.material.opacity = 1; m.visible = true;
    const bb = dir && !mine ? backBlast(G.id) : 0; if (!bb) return;
    const b = this.flPool[this.flI++ % N_FL], ub = b.userData; b.position.copy(at).addScaledVector(dir, -bb - 0.08); _v.copy(b.position).sub(dir); b.lookAt(_v); b.rotateZ(Math.random() * 6);
    ub.t = 0; ub.life = 0.12; ub.s = 0.55; b.scale.setScalar(ub.s); b.material.color.setHex(0xffb060); b.material.opacity = 1; b.visible = true; this.burst(b.position, [0x9e9e9e, 0x757575, 0xd7ccc8], 8, 2.4);
  },
  // where a shot lands on a wall or the floor: a splat of the gun's sauce left there, a puff, a little splat noise
  impact(at, n, G) {
    if (!at || !n) return; this.mark(at, n, G.splat || 0xbbbbbb, G.pellets > 1 ? 0.07 : G.id === 'sausage' ? 0.2 : G.dmg > 45 ? 0.15 : 0.1);
    this.burst(_v.copy(at).addScaledVector(n, 0.03), [G.tr || 0xdddddd, G.splat || 0xbfbfbf, 0xffffff], G.pellets > 1 ? 2 : 5, 0.8);
    if ((this.impT = (this.impT || 0)) < this.clock) { this.impT = this.clock + 0.05; sfx('sd_impact', at, 0.45); }
  },
  mark(at, n, col, size) {
    if (!this.markM) return; const i = this.markN++ % N_MARKS; _q.setFromUnitVectors(_z, n); _q2.setFromAxisAngle(_z, Math.random() * 6.28); _q.multiply(_q2);
    _m.compose(_v.copy(at).addScaledVector(n, 0.01), _q, _s.set(size * (0.8 + Math.random() * 0.4), size * (0.8 + Math.random() * 0.4), 1)); this.markM.setMatrixAt(i, _m); this.markM.setColorAt(i, _c.setHex(col));
    this.markM.count = Math.min(N_MARKS, Math.max(this.markM.count, i + 1)); this.markM.instanceMatrix.needsUpdate = true; this.markM.instanceColor.needsUpdate = true;
  },
  // someone hit: sauce on the floor under them (the gun's own)
  splatFloor(at, G, big) { const fl = this.floor(at.x, at.z); this.mark(_v.set(at.x + (Math.random() - 0.5) * 0.4, fl + 0.005, at.z + (Math.random() - 0.5) * 0.4), new THREE.Vector3(0, 1, 0), (G && G.splat) || 0xc62828, big ? 0.9 : 0.35 + Math.random() * 0.2); },
  clearMarks() { if (this.markM) { this.markM.count = 0; this.markN = 0; } for (const c of this.cases || []) c.life = 0; },
  // a puff of bits
  burst(at, cols, n = 10, speed = 1.8) {
    if (!this.bits) return; for (let i = 0; i < n; i++) { if (this.bits.length >= N_BITS) this.bits.shift(); const a = Math.random() * Math.PI * 2, u = Math.random();
      this.bits.push({ p: at.clone(), v: new THREE.Vector3(Math.cos(a) * speed * (0.4 + u), 1 + Math.random() * 2, Math.sin(a) * speed * (0.4 + u)), t: 0, life: 0.6 + Math.random() * 0.4, c: cols[i % cols.length], r: Math.random() * 6 }); }
  },
  // the flamer's spray: blobs of hot sauce thrown forward, falling
  spray(at, dir, G) { if (!this.bits) return; for (let i = 0; i < 6; i++) { if (this.bits.length >= N_BITS) this.bits.shift(); const v = dir.clone().multiplyScalar(6 + Math.random() * 5).add({ x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.2) * 1.4, z: (Math.random() - 0.5) * 1.6 });
    this.bits.push({ p: at.clone(), v, t: 0, life: 0.45 + Math.random() * 0.3, c: [0xff3b1a, 0xff8a1a, 0xffd400, 0xb71c1c][i % 4], r: Math.random() * 6 }); } },
  // an empty out of your gun's ejection port (the revolver: the cylinder tipped out)
  ejectCasing(G, i = 0) {
    if (!this.cases) return; const g = this.vGun && this.vGun.visible ? this.vGun : this.vrGun && this.vrGun.visible && this.vrGun.parent ? this.vrGun : null; if (!g) return;
    g.updateMatrixWorld(true); const p = g.localToWorld(g.userData.model.eject.clone()), qw = g.getWorldQuaternion(new THREE.Quaternion());
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(qw), up = new THREE.Vector3(0, 1, 0).applyQuaternion(qw), back = new THREE.Vector3(0, 0, 1).applyQuaternion(qw);
    const v = G.rtype === 'cyl' ? up.clone().multiplyScalar(-0.6).addScaledVector(back, 0.3).add({ x: (Math.random() - 0.5) * 0.4, y: 0, z: (Math.random() - 0.5) * 0.4 }) : right.multiplyScalar(1.3 + Math.random() * 0.6).addScaledVector(up, 1.3 + Math.random() * 0.5).addScaledVector(back, 0.3);
    if (this.cases.length >= N_CASES) this.cases.shift(); this.cases.push({ p, v, r: new THREE.Euler(Math.random() * 3, Math.random() * 3, 0), w: new THREE.Vector3(Math.random() * 20 - 10, Math.random() * 20 - 10, 0), t: 0, life: 4, c: CASE_COL[G.id] || 0xd4a74a, s: G.pellets > 1 ? 1.6 : G.dmg > 45 ? 1.3 : 1, cs: caseSize(G.id), bounced: 0, i });
  },
  // THE BOMB GOES OFF: a white flash, a fireball rolling up out of a white-hot core, a shockwave ring along the floor,
  // smoke rising and spreading, bits flying, scorch marks, the light of it on everything, the screen shaking, the bang
  explode() {
    const B = this.bomb, at = B.p ? new THREE.Vector3(B.p[0], this.floor(B.p[0], B.p[1]) + 0.4, B.p[1]) : null; if (!at || this.boomFx) return; this.boomFx = 1;
    sfx('sd_boom', at, 1.6); this.burst(at, [0xff6d00, 0xffd400, 0xc1440e, 0x8a3a22, 0x3a3a3a, 0xffffff], 110, 7.5);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = 1 + Math.random() * 3; this.mark(new THREE.Vector3(at.x + Math.cos(a) * r, this.floor(at.x, at.z) + 0.006, at.z + Math.sin(a) * r), new THREE.Vector3(0, 1, 0), i % 2 ? 0xc1440e : 0x2a2018, 0.8 + Math.random() * 1.2); }
    const X = this.boom; if (X) { X.t = 0; X.at.copy(at); X.puffs = X.smoke.map((m, i) => { const a = i / N_SMOKE * Math.PI * 2 + Math.random(), sp = 0.6 + Math.random() * 1.6; m.position.copy(at); return { m, v: new THREE.Vector3(Math.cos(a) * sp, 0.8 + Math.random() * 1.4, Math.sin(a) * sp), d: Math.random() * 0.25, life: 2.8 + Math.random() * 1.4, s: 0.8 + Math.random() * 0.6 }; });
      for (const k of ['flash', 'core', 'ball', 'ring']) { X[k].visible = true; X[k].position.copy(at); } X.ring.position.y = this.floor(at.x, at.z) + 0.05; X.lit = null; this.boomTick(0); }
    this.g.words && this.g.words.show(SDW.boomFx, at.clone().add({ x: 0, y: 2.2, z: 0 }), '#ff9f1c', 0.5, 2.2);
    const P = this.g.player, d = Math.hypot(P.head.x - at.x, P.head.z - at.z); if (d < 30) { const k = 1 - d / 30; for (const h of P.hands || []) h.pulse && h.pulse(k, 450); if (P.flatMode) this.shake = Math.max(this.shake || 0, 0.6 + k * 1.4);
      if (this.flashEl && d < 22) { this.flashEl.className = ''; void this.flashEl.offsetWidth; this.flashEl.className = 'boom'; } }
    this.feed(`\uE064 ${SDW.bomb} WENT OFF`);
  },
  boomTick(dt) {
    const X = this.boom; if (!X || X.t < 0) return; const t = (X.t += dt), ease = (k) => 1 - (1 - k) * (1 - k);
    const f = Math.min(1, t / 0.28); X.flash.visible = f < 1; X.flash.scale.setScalar(6 + 6 * f); X.flash.material.opacity = 1 - f;
    const c = Math.min(1, t / 0.5); X.core.visible = c < 1; X.core.scale.setScalar(0.4 + ease(c) * 2.4); X.core.material.opacity = 1 - c;
    const b = Math.min(1, t / 1.3); X.ball.visible = b < 1; X.ball.scale.setScalar(0.6 + Math.sqrt(b) * 4.6); X.ball.position.y = X.at.y + b * 1.6; X.ball.material.opacity = 0.9 * Math.pow(1 - b, 1.4); X.ball.material.color.setHex(0xff6d00).lerp(_c.setHex(0x5a1a08), b);
    const r = Math.min(1, t / 0.9); X.ring.visible = r < 1; X.ring.scale.setScalar(1 + ease(r) * 22); X.ring.material.opacity = 1 - r;
    let any = false; for (const p of X.puffs) { const k = (t - p.d) / p.life; if (k < 0 || k >= 1) { p.m.visible = false; any = any || k < 0; continue; } any = true; p.m.visible = true; p.v.multiplyScalar(1 - Math.min(1, dt * 0.9)); p.v.y += dt * 0.25; p.m.position.addScaledVector(p.v, dt);
      p.m.scale.setScalar(p.s * (1 + 2.4 * Math.sqrt(k))); p.m.material.opacity = 0.7 * Math.min(1, k * 6) * (1 - k); p.m.material.rotation = k * 1.2; }
    // the light of it: the level's own fill light turned up, then back to whatever it's meant to be (weather can change it meanwhile)
    const L = X.light; if (L) { const k = t < 0.08 ? t / 0.08 : Math.max(0, 1 - (t - 0.08) / 0.9), near = Math.max(0, 1 - this.hd(this.g.player.head, X.at) / 40);
      if (X.lit && Math.abs(L.intensity - X.lit.set) > 1e-6) X.lit.base = L.intensity; if (!X.lit) X.lit = { base: L.intensity, set: L.intensity };
      X.lit.set = X.lit.base * (1 + 1.6 * k * near); L.intensity = X.lit.set; }
    if (t > 1.3 && !any) { X.t = -1; if (L && X.lit && Math.abs(L.intensity - X.lit.set) < 1e-6) L.intensity = X.lit.base; X.lit = null; for (const k of ['flash', 'core', 'ball', 'ring']) X[k].visible = false; }
  },
  animFx(dt) {
    const t = this.clock;
    // tracers
    if (this.trPool) for (const m of this.trPool) { const u = m.userData; if (!m.visible) continue; u.t += dt; if (u.t >= u.life) { m.visible = false; continue; }
      if (u.trail) { const k = u.t / u.life, head = Math.min(u.d, u.t * u.speed * 1.5); m.position.copy(u.a); m.lookAt(u.b); m.scale.set(u.w * (1 + k * 2), u.w * (1 + k * 2), Math.max(0.01, head)); m.material.opacity = 0.8 * (1 - k); }
      else { const head = Math.min(u.d, u.t * u.speed), L = Math.min(u.d, 3.5, head), k = head >= u.d ? (u.t - u.d / u.speed) / 0.06 : 0; _v.copy(u.b).sub(u.a).normalize(); m.position.copy(u.a).addScaledVector(_v, head - L); m.lookAt(u.b); m.scale.set(u.w, u.w, Math.max(0.01, L * (1 - k))); m.material.opacity = 0.95 * (1 - k); } }
    if (this.flPool) for (const m of this.flPool) { if (!m.visible) continue; const u = m.userData; u.t += dt; if (u.t >= u.life) { m.visible = false; continue; } m.scale.setScalar(u.s * (1 + u.t / u.life)); m.material.opacity = 1 - u.t / u.life; }
    // the bits: thrown out, falling, shrinking away
    if (this.bitM) { let n = 0; this.bits = this.bits.filter(b => { b.t += dt; return b.t < b.life; });
      for (const b of this.bits) { b.v.y -= 7 * dt; b.p.addScaledVector(b.v, dt); const fl = this.floor(b.p.x, b.p.z); if (b.p.y < fl + 0.02) { b.p.y = fl + 0.02; b.v.multiplyScalar(0.3); }
        b.r += dt * 8; _q.setFromEuler(_eu.set(b.r, b.r * 0.7, 0)); _m.compose(b.p, _q, _s.setScalar(Math.max(0.01, 1 - b.t / b.life))); this.bitM.setMatrixAt(n, _m); this.bitM.setColorAt(n, _c.setHex(b.c)); n++; }
      this.bitM.count = n; this.bitM.instanceMatrix.needsUpdate = true; if (this.bitM.instanceColor) this.bitM.instanceColor.needsUpdate = true; }
    // the empties: out, down, a bounce and a tinkle, then lying there a while
    if (this.caseM) { let n = 0; this.cases = this.cases.filter(c => { c.t += dt; return c.t < c.life; });
      for (const c of this.cases) { if (c.bounced < 3) { c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; const fl = this.floor(c.p.x, c.p.z) + 0.006 * (c.cs ? c.cs[0] : c.s);
          if (c.p.y < fl) { c.p.y = fl; c.v.y = -c.v.y * 0.35; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.4); c.bounced++; if (c.bounced === 1 && (this.caseT || 0) < t) { this.caseT = t + 0.06; sfx('sd_casing', c.p, 0.35); } if (c.bounced >= 3) { c.r.x = 0; c.r.z = 0; } } }      // (still: on its side, along the floor; its length is the shape's z)
        const k = c.t > c.life - 0.5 ? (c.life - c.t) / 0.5 : 1; _q.setFromEuler(c.r); _m.compose(c.p, _q, c.cs ? _s.set(c.cs[0] * k, c.cs[0] * k, c.cs[1] * k) : _s.setScalar(c.s * k)); this.caseM.setMatrixAt(n, _m); this.caseM.setColorAt(n, _c.setHex(c.c)); n++; }
      this.caseM.count = n; this.caseM.instanceMatrix.needsUpdate = true; if (this.caseM.instanceColor) this.caseM.instanceColor.needsUpdate = true; }
    // the bang
    this.boomTick(dt);
    // the screen shaking (a phone or computer, near the bang)
    if (this.shake > 0) { const P = this.g.player; if (P.flatMode) { P.flatPitch += (Math.random() - 0.5) * 0.05 * this.shake; P.flatYaw += (Math.random() - 0.5) * 0.05 * this.shake; } this.shake = Math.max(0, this.shake - dt * 2.5); }
  },
  // everyone else's footsteps, from where they are (the louder the closer: you hear them coming round the corner)
  stepsTick() {
    if (!this.inRound()) return; const P = this.g.player.head, h = new THREE.Vector3();
    for (const [id, f] of this.F) { if (id === this.me || !f.alive || !this.headOf(id, h)) continue; const was = this.stepAt.get(id); if (!was) { this.stepAt.set(id, { x: h.x, z: h.z, acc: 0 }); continue; }
      const d = Math.hypot(h.x - was.x, h.z - was.z); was.x = h.x; was.z = h.z; if (d > 2) continue; was.acc += d;      // (a jump across the map isn't walking)
      const run = d > 0.42;      // (running: 4m a second and more: heard further off, louder)
      if (was.acc > (run ? 1.8 : 1.45)) { was.acc = 0; const far = Math.hypot(h.x - P.x, h.z - P.z); if (far < (run ? 30 : 22)) { const R = this.g.room, ind = R.indoors && R.indoors(h.x, h.z);      // (what's underfoot: the pub's boards, Lidl's vinyl, the car parks, the grass out the back)
        sfx('sd_step', h.set(h.x, this.floor(h.x, h.z) + 0.05, h.z), (run ? 0.95 : 0.55) * (1 - far / (run ? 34 : 26)), ind ? (this.place === 'shop' ? 'step_tile' : 'step_wood') : this.place === 'shop' || (this.place === 'pub' && h.z < 14) ? 'step_tarmac' : 'step_grass'); } } }
  },
  disposeFx() { const X = this.boom; if (X && X.light && X.lit && Math.abs(X.light.intensity - X.lit.set) < 1e-6) X.light.intensity = X.lit.base; },
};
export { GUN };
