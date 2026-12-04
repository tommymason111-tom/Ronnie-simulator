// Juice: crumb bursts (one instanced draw call), comic impact words, and a
// full-view colour tint (Mango Loco orange / veg-gag green).
import * as THREE from 'three';
import { canvasTex, FONT } from './textures.js';
import { SpriteLayer } from './perf.js';

const MAX_C = 400;      // (crumbs that land stay on the floor a while: the oldest are reused first)

// CRUMBS: little rounded lumps (a smoothed 80-triangle ball, squashed and stretched a different way each, tumbling as
// they fly), each a shade lighter or darker than its food's colour so a burst reads as real bits of the food, not
// confetti. One instanced draw; hidden altogether when there are none.
// o.scale: bigger lumps (juice.js's phone bite crumbs: 2.6x); o.max: how many; o.air: never lie on the floor (they're
// thrown in the air in front of the face, for the screen: a 2.6x crumb lying about would look like a rock)
export class Crumbs {
  constructor(scene, o = {}) {
    const MAX_CRUMBS = this.max = o.max || MAX_C; this.air = !!o.air;
    const geo = new THREE.IcosahedronGeometry(0.0075 * (o.scale || 1), 1);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), MAX_CRUMBS);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.name = 'crumbs'; this.mesh.raycast = () => {};
    this.p = new Float32Array(MAX_CRUMBS * 3);
    this.v = new Float32Array(MAX_CRUMBS * 3);
    this.life = new Float32Array(MAX_CRUMBS);
    this.size = new Float32Array(MAX_CRUMBS);
    this.sq = new Float32Array(MAX_CRUMBS * 3);      // (each one's own lumpy shape: x, y, z stretch)
    this.rot = new Float32Array(MAX_CRUMBS * 4);     // (tumble: angle about x, about y, and how fast each turns)
    this.rest = new Uint8Array(MAX_CRUMBS);      // (landed: lying on the floor)
    this.next = 0;
    this.active = 0;
    this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3();
    for (let i = 0; i < MAX_CRUMBS; i++) { this.mesh.setColorAt(i, this._c.set(0xffffff)); }
    this._m.makeScale(0, 0, 0);
    for (let i = 0; i < MAX_CRUMBS; i++) this.mesh.setMatrixAt(i, this._m);
    scene.add(this.mesh);
  }

  burst(pos, colors, count = 22, speed = 1.6, dir = null) {
    const MAX_CRUMBS = this.max;
    for (let k = 0; k < count; k++) {
      const i = this.next; this.next = (this.next + 1) % MAX_CRUMBS;
      this.p[i * 3] = pos.x; this.p[i * 3 + 1] = pos.y; this.p[i * 3 + 2] = pos.z;
      let vx = (Math.random() - 0.5) * 2, vy = Math.random() * 1.2, vz = (Math.random() - 0.5) * 2;
      if (dir) { vx += dir.x * 1.5; vy += dir.y * 1.5; vz += dir.z * 1.5; }
      const s = speed * (0.4 + Math.random() * 0.8);
      this.v[i * 3] = vx * s; this.v[i * 3 + 1] = vy * s; this.v[i * 3 + 2] = vz * s;
      this.life[i] = 0.9 + Math.random() * 0.8; this.rest[i] = 0;
      this.size[i] = 0.5 + Math.random() * Math.random() * 1.1;      // (mostly small, the odd big chunk)
      this.sq[i * 3] = 0.75 + Math.random() * 0.6; this.sq[i * 3 + 1] = 0.6 + Math.random() * 0.5; this.sq[i * 3 + 2] = 0.75 + Math.random() * 0.6;
      this.rot[i * 4] = Math.random() * 6.28; this.rot[i * 4 + 1] = Math.random() * 6.28; this.rot[i * 4 + 2] = (Math.random() - 0.5) * 24; this.rot[i * 4 + 3] = (Math.random() - 0.5) * 24;
      // (a shade either way of the food's own colour: toasted edges, paler insides)
      this._c.set(colors[k % colors.length]).multiplyScalar(0.82 + Math.random() * 0.3);
      this.mesh.setColorAt(i, this._c);
    }
    this.mesh.instanceColor.needsUpdate = true;
    this.active = Math.max(this.active, 2.0); this.mesh.visible = true;
  }

  update(dt) {
    if (this.active <= 0) { this.mesh.visible = false; return; }
    this.active -= dt;
    const m = this._m, R = this.rot, MAX_CRUMBS = this.max; let dirty = false;
    for (let i = 0; i < MAX_CRUMBS; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const j = i * 3;
      if (this.rest[i] && this.life[i] > 1) continue;      // (lying still on the floor: nothing to redraw until it goes)
      if (!this.rest[i]) {
        this.v[j + 1] -= 9.8 * dt;
        this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
        R[i * 4] += R[i * 4 + 2] * dt; R[i * 4 + 1] += R[i * 4 + 3] * dt;
        if (this.p[j + 1] < 0.006) { this.p[j + 1] = 0.006; this.v[j + 1] *= -0.25; this.v[j] *= 0.5; this.v[j + 2] *= 0.5; R[i * 4 + 2] *= 0.4; R[i * 4 + 3] *= 0.4;
          // (settled on the floor: it stays there for a while, then shrinks away)
          if (this.air) this.life[i] = Math.min(this.life[i], 0.25);
          else if (Math.abs(this.v[j + 1]) < 0.35) { this.rest[i] = 1; this.p[j + 1] = 0.004; R[i * 4] = 0; this.life[i] = 12 + Math.random() * 10; this.active = Math.max(this.active, this.life[i]); } }
      }
      const s = this.life[i] > 0 ? this.size[i] * Math.min(1, this.life[i] * (this.rest[i] ? 1 : 3)) : 0;
      this._s.set(s * this.sq[j], s * this.sq[j + 1] * (this.rest[i] ? 0.55 : 1), s * this.sq[j + 2]);
      this._q.setFromEuler(this._e.set(R[i * 4], R[i * 4 + 1], 0));
      m.compose(this._p.set(this.p[j], this.p[j + 1], this.p[j + 2]), this._q, this._s);
      this.mesh.setMatrixAt(i, m); dirty = true;
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// SAUCE: a bite of anything saucy flicks out a few glossy drops (ketchup off a burger, mustard off a hot dog, syrup off
// pancakes, icing off a doughnut), stretched along the way they fly; where one lands it leaves a cartoon splat on the
// floor for a while. A thrown food hitting someone does a bigger one. Two instanced draws (the drops, the splats), each
// hidden when there are none; their two kinds of material are warmed with the level (shaderwarm.js 'Pic', 'Lmtic').
const DROPS = 64, SPLATS = 40;
export class Sauce {
  constructor(scene) {
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.008, 1), new THREE.MeshPhongMaterial({ shininess: 90, specular: 0x666666 }), DROPS);
    const tex = canvasTex(128, 128, (g) => {      // (a cartoon splat: a fat wobbly blob with round droplets thrown off it)
      g.fillStyle = '#fff'; g.beginPath();
      for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, r = 34 + 7 * Math.sin(t * 5 + 1) + 4 * Math.sin(t * 9); const x = 64 + Math.cos(t) * r, y = 64 + Math.sin(t) * r; if (a) g.lineTo(x, y); else g.moveTo(x, y); }
      g.fill();
      for (const [a, d, r] of [[0.3, 50, 7], [1.4, 47, 5], [2.2, 54, 6], [3.3, 49, 4], [4.1, 52, 7], [5.2, 46, 5], [5.8, 55, 3.5]]) { g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, 0, 7); g.fill(); }
    }, { mips: true });
    tex.userData.keep = true;
    this.splats = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), SPLATS);
    for (const m of [this.drops, this.splats]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.raycast = () => {}; m.visible = false; scene.add(m); }
    this.drops.name = 'sauce drops'; this.splats.name = 'sauce splats'; this.splats.renderOrder = 1;
    this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._v = new THREE.Vector3(); this._y = new THREE.Vector3(0, 1, 0);
    this._m.makeScale(0, 0, 0);
    for (let i = 0; i < DROPS; i++) { this.drops.setMatrixAt(i, this._m); this.drops.setColorAt(i, this._c.set(0xffffff)); }
    for (let i = 0; i < SPLATS; i++) { this.splats.setMatrixAt(i, this._m); this.splats.setColorAt(i, this._c.set(0xffffff)); }
    this.D = Array.from({ length: DROPS }, () => ({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, c: 0 }));
    this.S = Array.from({ length: SPLATS }, () => ({ t: 0, life: 0, s: 0, x: 0, y: 0, z: 0, a: 0 }));
    this.nd = 0; this.ns = 0; this.live = 0; this.count = 0; this.splatCount = 0;
  }
  // n drops of `colors` from `at`, thrown mostly along `dir`
  splash(at, colors, n = 5, speed = 1.4, dir = null) {
    if (!at || !colors || !colors.length) return;
    for (let k = 0; k < n; k++) {
      const i = this.nd, d = this.D[i]; this.nd = (this.nd + 1) % DROPS;
      d.t = 1.6; d.x = at.x; d.y = at.y; d.z = at.z; d.c = colors[k % colors.length]; d.s = 0.6 + Math.random() * 0.8;
      const sp = speed * (0.5 + Math.random() * 0.7);
      d.vx = (Math.random() - 0.5) * 1.6; d.vy = 0.4 + Math.random() * 1.1; d.vz = (Math.random() - 0.5) * 1.6;
      if (dir) { d.vx += dir.x * 1.6; d.vy += dir.y * 1.2; d.vz += dir.z * 1.6; }
      d.vx *= sp; d.vy *= sp; d.vz *= sp;
      this.drops.setColorAt(i, this._c.set(d.c));
    }
    this.drops.instanceColor.needsUpdate = true; this.drops.visible = true; this.live = Math.max(this.live, 1.7); this.count += n;
  }
  // a splat lying flat at x, y, z, colour c, s metres across
  splat(x, y, z, c, s = 0.07) {
    const i = this.ns, p = this.S[i]; this.ns = (this.ns + 1) % SPLATS;
    p.t = 0; p.life = 14 + Math.random() * 8; p.s = s; p.x = x; p.y = y; p.z = z; p.a = Math.random() * 6.28;
    this.splats.setColorAt(i, this._c.set(c)); this.splats.instanceColor.needsUpdate = true; this.splats.visible = true; this.splatCount++;
  }
  update(dt) {
    const m = this._m;
    if (this.live > 0) {
      this.live -= dt; let any = false;
      for (let i = 0; i < DROPS; i++) {
        const d = this.D[i]; if (d.t <= 0) continue;
        d.t -= dt; d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        if (d.y <= 0.004 || d.t <= 0) { if (d.y <= 0.004) this.splat(d.x, 0.003, d.z, d.c, 0.06 + d.s * 0.05); d.t = 0; m.makeScale(0, 0, 0); this.drops.setMatrixAt(i, m); continue; }
        any = true;
        // (a drop stretches along the way it's going: a teardrop at speed, round again as it slows)
        this._v.set(d.vx, d.vy, d.vz); const sp = this._v.length(), st = 1 + Math.min(1.6, sp * 0.28);
        this._q.setFromUnitVectors(this._y, sp > 1e-4 ? this._v.multiplyScalar(1 / sp) : this._y);
        m.compose(this._p.set(d.x, d.y, d.z), this._q, this._s.set(d.s / Math.sqrt(st), d.s * st, d.s / Math.sqrt(st)));
        this.drops.setMatrixAt(i, m);
      }
      this.drops.instanceMatrix.needsUpdate = true;
      if (!any && this.live <= 0) this.drops.visible = false;
    }
    if (this.splats.visible) {
      let any = false;
      for (let i = 0; i < SPLATS; i++) {
        const p = this.S[i]; if (p.life <= 0) continue;
        p.t += dt; if (p.t >= p.life) { p.life = 0; m.makeScale(0, 0, 0); this.splats.setMatrixAt(i, m); continue; }
        any = true;
        // (splats out fast with a little overshoot, sits, then shrinks away at the end)
        const u = p.t / 0.18, pop = u < 1 ? 1.25 * Math.sin(u * Math.PI / 2) : 1 + 0.25 * Math.max(0, 1 - (p.t - 0.18) / 0.15), end = Math.min(1, (p.life - p.t) / 1.5), s = p.s * pop * end;
        this._q.setFromAxisAngle(this._y, p.a);
        m.compose(this._p.set(p.x, p.y, p.z), this._q, this._s.set(s, 1, s));
        this.splats.setMatrixAt(i, m);
      }
      this.splats.instanceMatrix.needsUpdate = true;
      if (!any) this.splats.visible = false;
    }
  }
}

// PUFFS: soft little clouds and sparkles (dust off a hard landing or a running foot, a puff where food hits someone or
// a bite goes in, a sparkle on a pick-up). One pooled layer of camera-facing squares (perf.js SpriteLayer): one draw for
// all of them, built with the level (main.js), so no new shader mid-game. They come and go by size (the layer shares one
// see-through-ness): a quick swell, a drift, then shrinking away.
//   kind: [colours, size (m), grows to (x size), life (s), speed out, rise, drag, gravity, twinkle]
const PUFF_KINDS = {
  dust: [[0xb9ad98, 0xa39782, 0xcfc4b0], 0.09, 2.4, 0.75, 0.55, 0.28, 3.5, 0, 0],
  smoke: [[0xf2eee6, 0xe2ddd2, 0xffffff], 0.045, 2.2, 0.55, 0.35, 0.45, 3, 0, 0],
  hit: [[0xffffff, 0xfff1d0, 0xf5e6c8], 0.08, 2.6, 0.45, 1.3, 0.25, 5, 0, 0],
  spark: [[0xffd400, 0xffffff, 0xfff1a0], 0.04, 0.6, 0.5, 1.5, 0.6, 2.2, 3, 1],
};
const PUFF_MAX = 160;
export class Puffs {
  constructor(scene) {
    const tex = canvasTex(64, 64, (g) => {      // (a soft lumpy cloud: three overlapping soft circles)
      for (const [x, y, r] of [[32, 34, 24], [22, 28, 15], [42, 27, 14]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    }, { mips: false });
    tex.userData.keep = true;
    this.L = new SpriteLayer(scene, { map: tex, max: PUFF_MAX, renderOrder: 3 });
    this.L.mesh.name = 'puffs';
    this.P = Array.from({ length: PUFF_MAX }, () => ({ t: 1, life: 0, k: null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, c: 0, ph: 0 }));
    this.next = 0; this.live = 0; this.count = 0;
  }
  // a few of `kind` at `at` (dir: thrown that way a little)
  emit(kind, at, n = 5, dir = null) {
    const K = PUFF_KINDS[kind]; if (!K || !at) return;
    for (let i = 0; i < n; i++) {
      const p = this.P[this.next]; this.next = (this.next + 1) % PUFF_MAX;
      const a = Math.random() * Math.PI * 2, sp = K[4] * (0.5 + Math.random() * 0.7);
      p.k = K; p.t = 0; p.life = K[3] * (0.7 + Math.random() * 0.6); p.s = K[1] * (0.7 + Math.random() * 0.6); p.c = K[0][i % K[0].length]; p.ph = Math.random() * 6.28;
      p.x = at.x + (Math.random() - 0.5) * K[1]; p.y = at.y + Math.random() * K[1] * 0.5; p.z = at.z + (Math.random() - 0.5) * K[1];
      p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = K[5] * (0.6 + Math.random() * 0.8) + (kind === 'spark' ? (Math.random() - 0.3) * sp : 0);
      if (dir) { p.vx += dir.x * 0.6; p.vy += dir.y * 0.6; p.vz += dir.z * 0.6; }
    }
    this.live = Math.max(this.live, 1.2); this.count += n;
  }
  update(dt) {
    if (this.live <= 0) { if (this.L.n) this.L.clear(); return; }
    this.live -= dt; const L = this.L; L.begin();
    for (const p of this.P) {
      if (p.t >= p.life) continue;
      p.t += dt; if (p.t >= p.life) continue;
      const K = p.k, u = p.t / p.life, dr = Math.exp(-K[6] * dt);
      p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - K[7] * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      let s = p.s * (1 + (K[2] - 1) * (1 - (1 - u) * (1 - u))) * Math.min(1, u * 10) * (1 - u * u);
      if (K[8]) s *= 0.65 + 0.35 * Math.sin(p.t * 38 + p.ph);
      _pv.set(p.x, p.y, p.z); L.push(_pv, s, p.c);
    }
    L.end();
  }
}
const _pv = new THREE.Vector3();

// Comic-book words that pop up and float away: CHOMP! THWACK! SPLAT!
const wordTexCache = new Map();
// style 'pop' (the score's +N): a sticker, a bright outer ring round the black outline and a glossy top-lit fill
function wordTex(word, color, style) {
  const key = word + color + (style || '');
  if (wordTexCache.has(key)) { const t = wordTexCache.get(key); wordTexCache.delete(key); wordTexCache.set(key, t); return t; }      // (most recently used last)
  const t = canvasTex(512, 192, (g, w, h) => {
    // always the whole thing: shrink to fit, and a long line goes onto two (it used to be cut off at the sides)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const pop = style === 'pop', pad = pop ? 64 : 36;
    let f = pop ? 112 : 120, lines = [word]; g.font = `900 ${f}px ${FONT}`;
    while (g.measureText(word).width > w - pad && f > 60) { f -= 4; g.font = `900 ${f}px ${FONT}`; }
    if (g.measureText(word).width > w - pad) { const ws = word.split(' '); let best = [word], bw = Infinity; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), m = Math.max(a.length, b.length); if (m < bw) { bw = m; best = [a, b]; } } lines = best;
      f = 84; g.font = `900 ${f}px ${FONT}`; while (Math.max(...lines.map(l => g.measureText(l).width)) > w - 36 && f > 22) { f -= 3; g.font = `900 ${f}px ${FONT}`; } }
    const lh = f * 1.05, y0 = h / 2 - (lines.length - 1) * lh / 2, sw = Math.max(8, f * 0.22);
    // readable on anything: a soft dark shadow round the whole word (lifts it off mid-tone walls, brick, grass), a thick
    // navy outline, then the letters in the game's theme (2.31.131): cream for plain words, brass for the coloured ones
    // (good news, bonuses, a mode's own colour), red only for damage and danger. The navy outline keeps all of them
    // readable on any wall (cream on navy 13:1, brass on navy 9:1).
    const NAVY = '#0b1238', CREAM = '#f6e7c8', BRASS = '#f0b440', RED = '#ff5252';
    const cc = /^#[0-9a-f]{6}$/i.test(color) ? [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)) : [255, 255, 255];
    const danger = cc[0] > 200 && cc[1] < 125 && cc[2] < 120;      // (#ff5252, #ff3a3a, #ff5a36, #FF6D00: damage, a warning)
    const plain = Math.min(...cc) > 215 || /^#ff[cde]/i.test(color) || color.toLowerCase() === BRASS;
    const fill = danger ? RED : plain ? CREAM : BRASS;
    if (pop) {      // (white on gold, or the colour on white: the ring's what makes a +N read as a score at a glance)
      const ring = fill === CREAM ? BRASS : CREAM;
      lines.forEach((l, i) => { const y = y0 + i * lh, gr = g.createLinearGradient(0, y - f * 0.45, 0, y + f * 0.4);
        gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.45, fill); gr.addColorStop(1, fill === CREAM ? '#e8c987' : fill);
        g.save(); g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = sw * 1.2; g.shadowOffsetY = sw * 0.35; g.lineWidth = sw * 2.5; g.strokeStyle = ring; g.strokeText(l, w / 2, y); g.restore();
        g.lineWidth = sw * 1.25; g.strokeStyle = NAVY; g.strokeText(l, w / 2, y); g.fillStyle = gr; g.fillText(l, w / 2, y); });
      return;
    }
    lines.forEach((l, i) => { const y = y0 + i * lh;
      g.save(); g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = sw * 1.4; g.lineWidth = sw * 1.15; g.strokeStyle = NAVY; g.strokeText(l, w / 2, y); g.restore();
      g.lineWidth = sw; g.strokeStyle = NAVY; g.strokeText(l, w / 2, y); g.fillStyle = fill; g.fillText(l, w / 2, y); });
  }, { mips: false });
  wordTexCache.set(key, t);
  // (a long game says a lot of different words: only the last 150 are kept ready; older ones are let go)
  if (wordTexCache.size > 48) {      // (each is a 512x192 picture: 150 of them was 60MB on a phone)
    const [k0, t0] = wordTexCache.entries().next().value; wordTexCache.delete(k0); t0.dispose(); }
  return t;
}

const _wv = new THREE.Vector3(), _wc = new THREE.Vector3();
export class Words {
  constructor(scene) {
    this.pool = [];
    this.live = [];
    this.scene = scene;
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false }));
      s.renderOrder = 10; s.visible = false; scene.add(s); this.pool.push(s);
    }
  }
  // slot: words of the same kind (the snack word, the +N, a combo) replace each other: the old one goes quickly. And no
  // word lands on top of another still showing: it's moved up, in screen terms, until it's clear (eating fast used to
  // stack the snack word, the +N and the combo all on top of each other). Needs this.camera for that (set by main.js)
  show(word, pos, color = '#f0b440', size = 0.35, life = 1.0, slot = null, style = null) {
    if (globalThis.RS_ATKSCENE) return;      // (an attack's scene on the screen: no words popping up over it, js/attackscene.js)
    if (slot) for (const w of this.live) if (w.slot === slot && w.life - w.t > 0.12) { w.life = w.t + 0.12; w.slot = null; }
    const s = this.pool.pop() || this.live.shift()?.s;
    if (!s) return;
    s.material.map = wordTex(word, color, style); s.material.needsUpdate = true; s.material.rotation = 0;
    s.material.opacity = 1;
    s.position.copy(pos);
    s.visible = true;
    // (a long line is squeezed into the same picture, so its letters come out small: make the whole thing bigger to match)
    const k = word.length > 12 ? Math.min(1.7, 0.55 + word.length / 26) : 1;
    const w = { s, t: 0, life, size: size * k, vy: 0.35, slot, pop: style === 'pop', tilt: (Math.random() - 0.5) * 0.35 };
    this.clear(w);
    this.live.push(w);
  }
  // (on screen: the box a word takes up, at its biggest)
  rect(w, at) {
    const c = this.camera; if (!c) return null;
    _wv.copy(at || w.s.position).project(c); if (_wv.z > 1 || _wv.z < -1) return null;
    const d = Math.max(0.05, c.getWorldPosition(_wc).distanceTo(at || w.s.position)), half = Math.tan((c.fov || 70) * Math.PI / 360) * d;
    const h = w.size * 1.25 / half, ww = h * 2.67 / (c.aspect || 1);
    return { x: _wv.x, y: _wv.y, hw: ww / 2, hh: h / 2, half };
  }
  clear(w) {
    if (!this.camera || !this.live.length) return;
    this.camera.updateMatrixWorld();
    for (let tries = 0; tries < 6; tries++) {
      const r = this.rect(w); if (!r) return; let push = 0;
      for (const o of this.live) { if (o.t / o.life > 0.85) continue; const q = this.rect(o); if (!q) continue;
        if (Math.abs(r.x - q.x) < r.hw + q.hw && Math.abs(r.y - q.y) < r.hh + q.hh) push = Math.max(push, (q.y + q.hh + r.hh + 0.01) - r.y); }
      if (push <= 0) return;
      w.s.position.y += push * r.half;      // (screen height to metres at its distance)
    }
  }
  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const w = this.live[i];
      w.t += dt;
      const k = w.t / w.life;
      // (a score pops in past full size and wobbles back, tipping as it goes, like a sticker slapped on; other words swell)
      const pop = w.pop ? (k < 0.08 ? k / 0.08 * 1.5 : 1 + 0.5 * Math.exp(-(k - 0.08) * 9) * Math.cos((k - 0.08) * 26)) : k < 0.15 ? k / 0.15 * 1.25 : 1.25 - Math.min(0.25, (k - 0.15) * 2);
      if (w.pop) w.s.material.rotation = w.tilt * Math.exp(-k * 3) * Math.cos(k * 20);
      w.s.scale.set(w.size * 2.67 * pop, w.size * pop, 1);
      w.s.position.y += w.vy * dt;
      w.s.material.opacity = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
      if (k >= 1) { w.s.visible = false; this.live.splice(i, 1); this.pool.push(w.s); }
    }
  }
}

// A small sphere around the head, drawn last, tinting the whole view.
export class Tint {
  constructor(camera) {
    this.mat = new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), this.mat);
    this.mesh.renderOrder = 20;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    camera.add(this.mesh);
    this.target = 0; this.color = new THREE.Color(0xff8800);
  }
  set(colorHex, opacity) { this.color.set(colorHex); this.target = opacity; }
  update(dt) {
    const o = this.mat.opacity + (this.target - this.mat.opacity) * Math.min(1, dt * 6);
    this.mat.opacity = o < 0.003 && this.target === 0 ? 0 : o;
    this.mat.color.lerp(this.color, Math.min(1, dt * 8));
    this.mesh.visible = this.mat.opacity > 0;
  }
}
