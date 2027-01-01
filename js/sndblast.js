// SEARCH AND DESTROY: EXPLOSIONS (mixed into the game in snd.js). One look and one rule for everything that goes off:
// THE BOMB (THE BANG), the RPG's rocket, the grenade launcher's grenade, and anything thrown later (a kind each in
// sndkit.js BLAST; a gun's is its proj.blast, else a rocket's or a grenade's: blastKind).
//   - What you see (blastFx, on everyone's game): a white flash; a fireball of rolling, lumpy flame (white-yellow in the
//     middle, orange, deep red round its edges) that climbs, breaks up and goes to soot; a shockwave through the air and
//     dust thrown out along the floor; sparks and embers flying; burnt chunks thrown out, some on fire and trailing
//     smoke; then dark smoke going up and spreading (a column you can see across the map); scorch marks; its light
//     flashing on the walls round it (one of the level's own lamps, lent for a moment: kit.js lendLight) and the level's
//     light flaring orange; near it the screen shaking, going white, your ears ringing.
//   - What it does (the host's word: blastHits, hostBlastAt): inside its kill radius it's a kill, whatever your health;
//     out to its edge it hurts less the further off you are (blastDmg); a wall between you and it saves you. A gun's
//     never hurts its own team, you included (as with every shot); THE BOMB gets everyone.
//   - A rocket or a grenade (or anything thrown that goes off: a gun with proj.blast): the host's own and its bots' are
//     worked out on the host's game where they land; a guest's own game says where theirs went off (sdBlast), and the
//     host checks it's one they really fired that could have got there by then (noteProj keeps a note of each).
// To make something else go off (a thrown grenade): blastFx(at, kind) on every game where it lands, and on the host
// hostBlastAt(by, at, G, kind) (or a guest asks: sdBlast { a, g }).
// Made once (initBlasts, from initFx) and kept: the flame, smoke and dust are one mesh, a pool of camera-facing puffs (a
// few numbers each, drawn back to front in one go by their own small shader, built while the level loads with
// everything else in it), the sparks and embers another, the chunks a third; the flash, the shockwave and the ring on
// the floor a few sets of them. Nothing's made when one goes off, and everyone's rockets share the same pools.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { BLAST, blastKind, blastDmg, GUNS } from './sndkit.js';
export { BLAST, blastKind, blastDmg };

const N_RIGS = 6, N_DEB = 160, N_VOL = 720, N_STK = 480;
const OPEN = [-1e4, 1e4, -1e4, 1e4, -1e4, 1e4];      // (out in the open: no walls or ceiling)
const DEB_COL = [0x2b2522, 0x3a302a, 0x4a3b30, 0x5b4636, 0x1c1a19, 0x6b5a4a];
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), _c = new THREE.Color(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _eye = new THREE.Vector3();
const ease = (k) => 1 - (1 - k) * (1 - k), rnd = (a, b) => a + Math.random() * (b - a);
// the pictures (made once): a soft glow (the flash), a soft ring (the shockwave), and the noise the flame, smoke and
// dust are drawn from: rolling lumps (r), fine wisps (g), round billows like a cauliflower's (b), big slow shapes (a);
// it tiles, each channel stretched to the full 0..1
function softTex(draw) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d'), 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function noiseTex() {
  const N = 128, px = new Float32Array(N * N * 4); let sd = 0x2545f491;
  const rand = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296; };
  const grid = (p) => Float32Array.from({ length: p * p }, rand), cells = (q) => Float32Array.from({ length: q * q * 2 }, rand);
  const vn = (g, p, x, y) => { x *= p; y *= p; const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), i0 = xi % p, i1 = (xi + 1) % p, j0 = (yi % p) * p, j1 = ((yi + 1) % p) * p;
    const a = g[j0 + i0], b = g[j0 + i1], c = g[j1 + i0], d = g[j1 + i1]; return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  const fbm = (gs, p, x, y) => { let s = 0, w = 1, t = 0; for (let o = 0; o < gs.length; o++, w *= 0.5) { s += w * vn(gs[o], p << o, x, y); t += w; } return s / t; };
  const wor = (c, q, x, y) => { x *= q; y *= q; const xi = Math.floor(x), yi = Math.floor(y); let m = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = xi + i, cy = yi + j, k = ((((cy % q) + q) % q) * q + (((cx % q) + q) % q)) * 2, dx = cx + c[k] - x, dy = cy + c[k + 1] - y; m = Math.min(m, dx * dx + dy * dy); } return Math.sqrt(m); };
  const gA = [grid(4), grid(8), grid(16), grid(32)], gB = [grid(8), grid(16), grid(32), grid(64)], gC = [grid(2), grid(4), grid(8)], c4 = cells(4), c7 = cells(7), c13 = cells(13);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = (y * N + x) * 4;
    px[i] = fbm(gA, 4, u, v); px[i + 1] = fbm(gB, 8, u, v); px[i + 2] = -(0.5 * wor(c4, 4, u, v) + 0.32 * wor(c7, 7, u, v) + 0.18 * wor(c13, 13, u, v)); px[i + 3] = fbm(gC, 2, u, v); }
  const out = new Uint8Array(N * N * 4);
  for (let ch = 0; ch < 4; ch++) { let lo = 1e9, hi = -1e9; for (let i = ch; i < px.length; i += 4) { lo = Math.min(lo, px[i]); hi = Math.max(hi, px[i]); } for (let i = ch; i < px.length; i += 4) out[i] = Math.round((px[i] - lo) / (hi - lo) * 255); }
  const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
let TEX = null;
export const blastsAhead = () => { textures(); };      // (made while the level loads: snd.js sndAhead)
const textures = () => TEX || (TEX = {
  ring: softTex((g, c) => { const rg = g.createRadialGradient(c, c, 30, c, c, 62); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.7, 'rgba(255,240,200,0.9)'); rg.addColorStop(0.82, 'rgba(255,200,120,0.5)'); rg.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); }),
  glow: softTex((g, c) => { const rg = g.createRadialGradient(c, c, 0, c, c, 63); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.16, 'rgba(255,251,238,0.96)'); rg.addColorStop(0.42, 'rgba(255,216,150,0.42)'); rg.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); }),
  noise: noiseTex(),
});

// THE FLAME, THE SMOKE AND THE DUST (one shader, each puff's own numbers): aP where and how big; aQ which way round, how
// far through its life (0..1), its seed, how hot; aR how solid, the fire's glow on it (from below), what it is (0 flame,
// 1 smoke, 2 dust). A puff is a round body with lumpy edges (the billows), rolling as it goes and eaten away from its
// edges in through the lumps as it burns out, so it breaks up instead of fading as a disc. Flame: white-yellow where
// it's thickest, orange, deep red at its edges, darker down in its folds, cooling through its life to soot in patches
// (the last of it glowing through the smoke); laid on mostly solid with some of it added as light (its sooty end all
// solid). Its colours are picked for the game's tone mapping (ACES, which turns anything much brighter than orange
// white: brighter numbers here and the fireball's a white blob you'd miss against a pale wall). Smoke and dust: lit from above (the tops of the billows lighter, darker in
// the folds), the smoke black coming out of the fire and greyer as it thins, glowing orange underneath while the fire's
// still going; as dark as the place is (night: uAmb). Drawn premultiplied (one, one minus alpha), back to front.
const VOL_V = `attribute vec4 aP; attribute vec4 aQ; attribute vec4 aR; attribute vec4 aS; attribute vec4 aT;
varying vec3 vLo; varying vec3 vHi; varying vec2 vUv; varying vec2 vUp; varying vec4 vQ; varying vec4 vR;
#include <fog_pars_vertex>
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(aP.xyz, 1.0); float c = cos(aQ.x), s = sin(aQ.x); vec2 q = position.xy * aP.w;
  mvPosition.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y); gl_Position = projectionMatrix * mvPosition;
  vUv = position.xy * 2.0; vUp = vec2(s, c); vQ = aQ; vR = aR;
  vec3 w = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix); float soft = 1.0 / (0.34 * aP.w);      // (where this bit of it is in the world; how far off the floor, the ceiling and the four walls, in softnesses)
  vLo = (w - vec3(aS.x, aT.x, aS.z)) * soft; vHi = (vec3(aS.y, aT.y, aS.w) - w) * soft;
  #include <fog_vertex>
}`;
const VOL_F = `uniform sampler2D uNoise; uniform float uAmb;
varying vec3 vLo; varying vec3 vHi; varying vec2 vUv; varying vec2 vUp; varying vec4 vQ; varying vec4 vR;
#include <common>
#include <fog_pars_fragment>
vec3 flame(float T) {
  vec3 c = mix(vec3(0.04, 0.032, 0.028), vec3(0.3, 0.03, 0.01), smoothstep(0.03, 0.2, T));
  c = mix(c, vec3(0.9, 0.13, 0.012), smoothstep(0.17, 0.42, T));
  c = mix(c, vec3(1.9, 0.45, 0.02), smoothstep(0.38, 0.72, T));
  c = mix(c, vec3(3.0, 1.0, 0.06), smoothstep(0.7, 1.0, T));
  return mix(c, vec3(6.5, 3.5, 0.5), smoothstep(1.0, 1.35, T));
}
void main() {
  float r = length(vUv); if (r > 1.0) discard;
  float age = vQ.y, heat = vQ.w, kind = vR.z;
  vec2 o = fract(vQ.zz * vec2(13.7, 7.3)), p = vUv * 0.45, roll = vec2(0.0, -0.2 * age);
  vec4 n1 = texture2D(uNoise, p + o + roll), n2 = texture2D(uNoise, p * 2.3 + o.yx + vec2(0.15 * age, 0.0));
  float lump = n1.b * 0.64 + n2.g * 0.36, up = dot(vUv, vUp);
  float d = 1.0 - r + (lump - 0.5) * (0.95 + 0.45 * age);
  float thr = kind < 0.5 ? mix(0.03, 0.86, pow(age, 1.4)) : mix(0.04, 0.62, age * age);
  vec3 nr = min(vLo, vHi); float a = smoothstep(thr, thr + 0.22, d) * vR.x * smoothstep(0.0, 1.0, min(nr.x, min(nr.y, nr.z))); if (a < 0.004) discard;
  float b1 = texture2D(uNoise, p + o + roll + vUp * 0.04).b;      // (just above: how the light falls on it. Only where it shows)
  float shade = clamp(0.66 + (n1.b - b1) * 4.0 + up * 0.3, 0.3, 1.3);
  vec3 col; float cover = 1.0;
  if (kind < 0.5) {
    float fold = clamp(0.7 + 0.5 * n1.b + (n1.b - b1) * 2.0, 0.5, 1.2), patchy = mix(0.82 + 0.36 * n2.r, 0.1 + 1.6 * n2.r * n2.r, smoothstep(0.3, 0.85, age));
    float T = heat * (0.22 + 0.78 * smoothstep(0.08, 1.0, d)) * pow(1.0 - age, 1.3) * patchy * fold;
    float soot = 1.0 - smoothstep(0.05, 0.24, T);
    col = flame(T) * mix(1.0, shade * uAmb, soot); cover = mix(0.88, 1.0, soot);
  } else {
    vec3 base = kind < 1.5 ? mix(vec3(0.028, 0.024, 0.021), vec3(0.14, 0.126, 0.112), smoothstep(0.0, 0.85, age)) : vec3(0.16, 0.14, 0.115);
    col = base * shade * uAmb + vR.y * vec3(1.1, 0.22, 0.03) * (1.0 - smoothstep(-0.7, 0.45, up)) * (0.5 + 0.7 * lump);
  }
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover);
}`;
// THE SPARKS AND EMBERS (and the flame trailing a chunk that's on fire): a streak from where it was a moment ago to where
// it is (aP where and how wide, aV back to its tail and how hot), drawn out on the screen along the way it's going, never
// thinner than a pixel or so; white-hot, yellow, orange, red as it cools; added as light, fading into the haze
const STK_V = `attribute vec4 aP; attribute vec4 aV;
varying vec2 vUv; varying float vH;
#include <fog_pars_vertex>
void main() {
  vec4 hd = modelViewMatrix * vec4(aP.xyz, 1.0), tl = modelViewMatrix * vec4(aP.xyz - aV.xyz, 1.0);
  vec2 d = hd.xy / max(0.05, -hd.z) - tl.xy / max(0.05, -tl.z); float L = length(d); vec2 dir = L > 1e-5 ? d / L : vec2(0.0, 1.0), sd = vec2(-dir.y, dir.x);
  float k = position.y + 0.5; vec4 mvPosition = mix(tl, hd, k); float w = max(aP.w, -mvPosition.z * 0.0022);
  mvPosition.xy += sd * position.x * w + dir * position.y * w; gl_Position = projectionMatrix * mvPosition;
  vUv = vec2(position.x * 2.0, k); vH = aV.w;
  #include <fog_vertex>
}`;
const STK_F = `varying vec2 vUv; varying float vH;
#include <common>
#include <fog_pars_fragment>
void main() {
  float a = (1.0 - vUv.x * vUv.x) * smoothstep(0.0, 0.85, vUv.y) * smoothstep(0.0, 0.1, vH);
  vec3 c = mix(vec3(0.7, 0.09, 0.01), vec3(1.9, 0.45, 0.03), smoothstep(0.15, 0.55, vH));
  c = mix(c, vec3(4.5, 2.4, 0.5), smoothstep(0.6, 1.0, vH));
  #ifdef USE_FOG
  #ifdef FOG_EXP2
  a *= exp(- fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
  a *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  #endif
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= a;
}`;

export const BLASTS = {
  // the pieces: the flash, the shockwave and the ring along the floor (one set for THE BOMB, this.boom; N_RIGS for
  // everything else: more at once than that, the one that's been going longest is taken over); the pools of puffs and
  // streaks; the chunks (one instanced mesh for all of them)
  initBlasts() {
    const T = textures(), grp = this.grp, rg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const add = (o, ro) => { o.visible = false; o.frustumCulled = false; o.renderOrder = ro; grp.add(o); return o; };
    const spr = (map, col, add) => new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: col ?? 0xffffff, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    const rig = (big) => ({ big, t: -1, K: null, at: new THREE.Vector3(), lp: new THREE.Vector3(), fl: 0,
      flash: add(spr(T.glow, 0xffdca0), 7), shock: add(spr(T.ring, 0xffffff, true), 6), ring: add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: T.ring, color: 0xd9cfc0, transparent: true, depthWrite: false })), 5) });
    this.boom = rig(true); this.rigs = Array.from({ length: N_RIGS }, () => rig(false));
    // (a pool: one quad drawn as many times as there are puffs going, each with its own numbers. Hidden when there are
    // none; its shader's built with the rest of the level's, hidden or not: shaderwarm.js)
    const pool = (cap, names, mat, ro, name) => { const base = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; geo.setAttribute('position', base.attributes.position);
      const A = {}; for (const k of names) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); A[k].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, A[k]); }
      geo.instanceCount = 0; const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = ro; mesh.name = name; mesh.visible = false; grp.add(mesh); return { mesh, geo, A, cap, list: [], live: [], hot: 0 }; };
    const fogU = (u) => THREE.UniformsUtils.merge([THREE.UniformsLib.fog, u]), shared = { fog: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor };
    const vm = new THREE.ShaderMaterial({ vertexShader: VOL_V, fragmentShader: VOL_F, uniforms: fogU({ uNoise: { value: null }, uAmb: { value: 1 } }), ...shared, blendDst: THREE.OneMinusSrcAlphaFactor });
    vm.uniforms.uNoise.value = T.noise; this.vol = pool(N_VOL, ['aP', 'aQ', 'aR', 'aS', 'aT'], vm, 4, 'sd blast flame and smoke');
    this.stk = pool(N_STK, ['aP', 'aV'], new THREE.ShaderMaterial({ vertexShader: STK_V, fragmentShader: STK_F, uniforms: fogU({}), ...shared, blendDst: THREE.OneFactor }), 5, 'sd blast sparks');
    // (a lumpy chunk with flat faces: drawn like the empties, so no shader of its own)
    this.debM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), N_DEB); this.debM.count = 0; this.debM.frustumCulled = false; this.debM.name = 'sd blast debris';
    this.debM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.debM.setColorAt(0, _c.set(1, 1, 1)); grp.add(this.debM); this.debs = [];
    for (const t of [T.ring, T.glow, T.noise]) try { this.g.renderer.initTexture(t); } catch (e) {}
    this.blastLight = null; this.g.scene.traverse(o => { if (!this.blastLight && (o.isHemisphereLight || o.isAmbientLight)) this.blastLight = o; });      // (the light that flares up: one already in the level, so no new shaders)
    this.lightSet = null; this.lamp = null; this.deafT = 0; this.deafK = 0; this.deafOn = 0;
  },
  allRigs() { return this.rigs ? [this.boom, ...this.rigs] : []; },
  // (going off: a flash, a shockwave or a light still going, or flame still burning. The smoke, dust and bits after it
  // aren't counted: snd.js warmHeld waits for this)
  blasting() { return this.allRigs().some(X => X.t >= 0) || !!(this.vol && this.vol.hot); },
  // (what's showing right now: tests)
  blastStats() { const n = [0, 0, 0]; for (const p of this.vol ? this.vol.list : []) if (p.t >= 0) n[p.kind]++; return { fire: n[0], smoke: n[1], dust: n[2], sparks: this.stk ? this.stk.list.filter(q => q.t >= 0).length : 0, debris: this.debs ? this.debs.length : 0, lamp: !!this.lamp }; },
  // IT GOES OFF HERE (everyone's game: what it looks and sounds like, and what it does to you if you're near). at: where
  // (just off the wall or floor it hit); n: that surface's way out (a scorch on a wall), if it hit one
  blastFx(at, kind, n) {
    const K = BLAST[kind]; if (!K || !at || !this.vol) return; const film = !!this.rep.on; this.rep.note({ k: 'blast', a: at.clone(), kind, n: n ? n.clone() : null }); const fl = this.floor(at.x, at.z), wall = n && Math.abs(n.y) < 0.7 ? n : null, low = at.y - fl < 1.3 * K.s, bx = this.blastRoom(at, fl, 9 + K.s * 2);
    const X = kind === 'bomb' ? this.boom : this.rigs.find(r => r.t < 0) || this.rigs.reduce((a, b) => (b.t > a.t ? b : a));
    this.rigStart(X, at, K, fl, low, wall); this.fireball(at, K, fl, low, wall, bx); this.sparks(at, K, fl, low, wall); this.debris(at, K, wall, bx);
    this.volTick(0, this.viewCamNow ? _eye.setFromMatrixPosition(this.viewCamNow.matrixWorld) : _eye.copy(this.g.player.head)); this.stkTick(0); this.debrisTick(0);      // (on screen this frame, not the next)
    sfx(K.snd, film ? null : at, K.vol * (film ? 0.8 : 1)); if (film) return;      // (seen again: no more scorch marks, and nothing's happening to you)
    // scorch marks: round it on the floor (if it went off near it), and on the wall it hit
    const up = _w.set(0, 1, 0), R = Math.min(K.r * 0.5, 1 + K.s * 0.9);
    if (at.y - fl < K.s * 1.5) for (let i = 0; i < K.marks; i++) { const a = i / K.marks * Math.PI * 2 + Math.random(), r = i ? Math.random() * R : 0;
      this.mark(_v.set(at.x + Math.cos(a) * r, fl + 0.006, at.z + Math.sin(a) * r), up, i % 3 ? 0x1c1612 : 0x3a2418, (0.7 + Math.random() * 0.8) * Math.sqrt(K.s) * (i ? 1 : 1.6)); }
    if (wall) this.mark(_v.copy(at).addScaledVector(wall, -0.14), wall, 0x1c1612, 1.1 * Math.sqrt(K.s));
    // you, near it: the screen shakes (more the nearer), goes white if you saw it, your ears ring; a headset's hands buzz
    const P = this.g.player, d = P.head.distanceTo(at), near = Math.max(0, 1 - d / K.near); if (near <= 0) return;
    for (const h of P.hands || []) h.pulse && h.pulse(near, 250 + 120 * K.s);
    if (P.flatMode) this.shake = Math.max(this.shake || 0, K.shake * near);
    if (this.flashEl && d < K.near * 0.55 && this.canSee(at, P.head)) { this.flashEl.className = ''; void this.flashEl.offsetWidth; this.flashEl.className = 'boom'; }
    const deaf = near * near; if (deaf > 0.15) { const t = this.clock; if (!this.deafT || t > this.deafT + 4) this.deafOn = t; const end = Math.min(this.deafOn + 4, t + 0.8 + 2.2 * deaf);
      if (end > t) { this.deafK = Math.max(this.deafT > t ? this.deafK : 0, 0.75 * deaf); this.deafT = Math.max(this.deafT || 0, end); } }      // (bang after bang: 4 seconds of it at the most, then 4 clear, not deaf for as long as they keep coming)
  },
  // how deaf the bang's left you right now (0..1: snd.js muffles the game's sound by it)
  deafNow() { const left = (this.deafT || 0) - this.clock; return left > 0 ? (this.deafK || 0) * Math.min(1, left / 1.2) : 0; },
  // how bright a blast's own light is t seconds in (0..1): the flash, then the fire's glow while it burns
  glowAt(K, t) { const rs = Math.sqrt(K.s), L = 1.5 * rs; if (t >= L) return 0; return Math.max(t < 0.025 ? t / 0.025 : Math.exp(-(t - 0.025) / (0.09 * rs)), 0.3 * Math.pow(1 - t / L, 1.5)); },
  // the flash, the shockwave and the ring along the floor (and where its light's from: just above it, out of the wall it hit)
  rigStart(X, at, K, fl, low, wall) {
    X.t = 0; X.K = K; X.at.copy(at); X.fl = fl; X.lp.copy(at); X.lp.y += 0.5 * K.s; if (wall) X.lp.addScaledVector(wall, 0.6 * Math.sqrt(K.s));
    for (const k of ['flash', 'shock']) { X[k].visible = true; X[k].position.copy(at); } X.ring.visible = low; X.ring.position.set(at.x, fl + 0.05, at.z);
    this.rigTick(X, 0);
  },
  rigTick(X, dt) {
    const t = (X.t += dt), K = X.K, s = K.s;
    const f = t / (0.14 + 0.05 * s); X.flash.visible = f < 1; if (f < 1) { X.flash.scale.setScalar(s * (4.5 + 9 * ease(f))); X.flash.material.opacity = Math.pow(1 - f, 1.4); }      // (the white pop)
    const k1 = t / (0.22 + 0.04 * s); X.shock.visible = k1 < 1; if (k1 < 1) { X.shock.scale.setScalar(1.6 * K.r * ease(k1) + 0.5); X.shock.material.opacity = 0.55 * Math.pow(1 - k1, 1.6); }      // (the shockwave, out to its edge in a moment)
    const r = t / (0.45 + 0.06 * s); X.ring.visible = X.ring.visible && r < 1; if (r < 1) { X.ring.scale.setScalar(2 * K.r * ease(r) + 0.5); X.ring.material.opacity = 0.6 * Math.pow(1 - r, 1.3); }      // (the dust thrown along the floor in front of it)
    if (t >= 1.5 * Math.sqrt(s) && !X.flash.visible && !X.shock.visible && !X.ring.visible) X.t = -1;
  },
  // one puff of flame (kind 0), smoke (1) or dust (2), at `at` going `v` (both copied); o: size, grow (how many times its
  // size it grows by the end), life, heat, drag, buoy (how fast it climbs), spin, delay, fade (in), glow, op, fl (the floor)
  // the room round a blast: [x0, x1, z0, z1, floor, ceiling], a side with nothing near left open. Each puff fades out as it
  // comes up to those (a flat card going into a wall or a ceiling showed as a ruled line across the smoke) and stays in
  // them: smoke that reaches the ceiling spreads along under it. (each side: the middle one of three looks, so a pillar or
  // a doorway isn't taken for the wall)
  blastRoom(at, fl, far) {
    const bx = [-1e4, 1e4, -1e4, 1e4, fl, 1e4], o = new THREE.Vector3(), d = new THREE.Vector3(), reach = () => { const h = this.hitsAlong(o, d, far, false); return h.length ? h[0][0] : Infinity; };
    for (const [i, x, z] of [[0, -1, 0], [1, 1, 0], [2, 0, -1], [3, 0, 1]]) { d.set(x, 0, z); const L = [-0.7, 0, 0.7].map(q => { o.set(at.x + z * q, Math.max(at.y, fl + 1.7), at.z + x * q); return reach(); }).sort((a, b) => a - b)[1]; if (L > 0.3 && L < far) bx[i] = (x ? at.x : at.z) + (x + z) * L; }
    o.copy(at); o.y = Math.max(o.y, fl + 0.3); d.set(0, 1, 0); const up = reach(); if (up > 0.5 && up < far) bx[5] = o.y + up; else { const c = this.ceilOver(at.x, at.z); if (c > o.y + 0.5) bx[5] = c; }
    return bx;
  },
  ceilOver(x, z) { const R = this.g.room, c = R && R.ceilAt ? R.ceilAt(x, z) : Infinity; return c < 1e4 ? c : 1e4; },
  blastPuff(kind, at, v, o) {
    const V = this.vol; if (V.list.length >= V.cap) V.list.shift();
    V.list.push({ kind, p: at.clone(), v: v.clone(), t: -(o.delay || 0), life: o.life, s0: o.size, sz: o.size, grow: o.grow, rot: Math.random() * 6.283, spin: o.spin ?? rnd(-0.6, 0.6), heat: o.heat || 0, drag: o.drag, buoy: o.buoy || 0,
      glow: o.glow || 0, op: o.op ?? 1, fade: o.fade || 0.06, seed: Math.random(), fl: o.fl ?? -1e9, bx: o.bx || OPEN, dd: 0 });
  },
  // the fireball (thrown out fast, slowing, climbing as it burns: the first few the white-hot middle), the smoke after it
  // (a column going up and spreading, drifting with the air) and the dust thrown out along the floor
  fireball(at, K, fl, low, wall, bx) {
    const s = K.s, rs = Math.sqrt(s), dir = () => { _v.set(rnd(-1, 1), rnd(-0.35, 1), rnd(-1, 1)); if (low) _v.y = Math.abs(_v.y) * 1.4 + 0.2; if (wall) _v.addScaledVector(wall, 0.8); return _v.normalize(); };
    for (let i = 0, nc = Math.ceil(K.fire * 0.3); i < K.fire; i++) { const core = i < nc, d = dir(); _w.copy(at).addScaledVector(d, rnd(0, 0.25) * s);
      this.blastPuff(0, _w, _u.copy(d).multiplyScalar((core ? rnd(1, 3) : rnd(5, 10)) * s), { size: (core ? rnd(1.7, 2.3) : rnd(1.3, 1.9)) * s, grow: core ? rnd(0.5, 0.9) : rnd(0.8, 1.4), life: (core ? rnd(0.8, 1.1) : rnd(0.9, 1.5)) * rs,
        heat: core ? rnd(1.08, 1.25) : rnd(0.88, 1.1), drag: 4.5, buoy: rnd(1.6, 3) * rs, spin: rnd(-1.4, 1.4), delay: core ? 0 : rnd(0, 0.04), fade: core ? 0.001 : 0.02, fl, bx }); }
    const wx = rnd(-0.5, 0.5), wz = rnd(-0.5, 0.5);
    for (let i = 0; i < K.smoke; i++) { const a = Math.random() * 6.283, r = rnd(0, 0.7) * s; _w.set(at.x + Math.cos(a) * r, Math.max(at.y, fl + 0.4 * s) + rnd(0.15, 0.55) * s, at.z + Math.sin(a) * r);
      this.blastPuff(1, _w, _u.set(Math.cos(a) * rnd(0.3, 1.4) * rs + wx, rnd(1.4, 3.2) * rs, Math.sin(a) * rnd(0.3, 1.4) * rs + wz), { size: rnd(1.4, 2.0) * s, grow: rnd(1.3, 2.1), life: rnd(3.2, 5.2) * rs, drag: 0.55, buoy: 0.22 * rs,
        spin: rnd(-0.35, 0.35), delay: rnd(0.08, 0.55) * rs, fade: 0.35, glow: 1, op: rnd(0.8, 0.95), fl, bx }); }
    if (low) for (let i = 0; i < K.dust; i++) { const a = i / K.dust * 6.283 + rnd(0, 0.4), r = rnd(0.3, 0.8) * s; _w.set(at.x + Math.cos(a) * r, fl + rnd(0.15, 0.35) * rs, at.z + Math.sin(a) * r);
      this.blastPuff(2, _w, _u.set(Math.cos(a), 0.04, Math.sin(a)).multiplyScalar(rnd(9, 16) * rs), { size: rnd(0.42, 0.62) * s, grow: rnd(1.3, 1.9), life: rnd(0.9, 1.6) * rs, drag: 3.2, buoy: 0.12, spin: rnd(-0.5, 0.5), delay: rnd(0.03, 0.08), fade: 0.12, op: rnd(0.3, 0.45), fl, bx }); }
  },
  // the flame, smoke and dust moved on, then drawn back to front
  volTick(dt, eye) {
    const V = this.vol; if (!V || (!V.list.length && !V.mesh.visible)) return; V.list = V.list.filter(p => (p.t += dt) < p.life); const live = V.live; live.length = 0; let hot = 0;
    for (const p of V.list) { if (p.t < 0) continue; const k = p.t / p.life;
      p.v.multiplyScalar(Math.max(0, 1 - dt * p.drag)); p.v.y += dt * p.buoy * (p.kind ? 1 : 0.4 + 1.2 * k); p.p.addScaledVector(p.v, dt);
      p.sz = p.s0 * (1 + p.grow * ease(k)); if (p.p.y < p.fl + p.sz * 0.28) { p.p.y = p.fl + p.sz * 0.28; if (p.v.y < 0) p.v.y = 0; }
      { const b = p.bx, m = p.sz * 0.22; if (p.p.y > b[5] - m) { if (p.v.y > 0) { const q = p.v.y * 0.8, L = Math.hypot(p.v.x, p.v.z) || 1; p.v.x += p.v.x / L * q; p.v.z += p.v.z / L * q; p.v.y = 0; } p.p.y = Math.max(p.fl + m, b[5] - m); }
        if (p.p.x < b[0] + m) { p.p.x = b[0] + m; if (p.v.x < 0) p.v.x = 0; } else if (p.p.x > b[1] - m) { p.p.x = b[1] - m; if (p.v.x > 0) p.v.x = 0; }
        if (p.p.z < b[2] + m) { p.p.z = b[2] + m; if (p.v.z < 0) p.v.z = 0; } else if (p.p.z > b[3] - m) { p.p.z = b[3] - m; if (p.v.z > 0) p.v.z = 0; } }
      p.rot += p.spin * dt; p.dd = p.p.distanceToSquared(eye); if (!p.kind) hot++; live.push(p); }
    V.hot = hot; live.sort((a, b) => b.dd - a.dd); const A = V.A.aP.array, B = V.A.aQ.array, C = V.A.aR.array, S = V.A.aS.array, F = V.A.aT.array, n = Math.min(live.length, V.cap);
    for (let i = 0; i < n; i++) { const p = live[i], k = p.t / p.life, j = i * 4;
      A[j] = p.p.x; A[j + 1] = p.p.y; A[j + 2] = p.p.z; A[j + 3] = p.sz; B[j] = p.rot; B[j + 1] = k; B[j + 2] = p.seed; B[j + 3] = p.heat;
      C[j] = p.op * Math.min(1, (p.t + 0.004) / p.fade) * (p.kind ? Math.pow(1 - k, 0.6) : 1); C[j + 1] = p.glow * Math.max(0, 1 - p.t / 1.1); C[j + 2] = p.kind; C[j + 3] = 0;
      const b = p.bx; S[j] = b[0]; S[j + 1] = b[1]; S[j + 2] = b[2]; S[j + 3] = b[3]; F[j] = b[4]; F[j + 1] = b[5]; }
    V.geo.instanceCount = n; V.mesh.visible = n > 0; if (!n) return;
    for (const a of Object.values(V.A)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
    const f = this.g.scene.fog; V.mesh.material.uniforms.uAmb.value = f && f.color ? Math.min(1, Math.max(0.28, Math.sqrt((0.2126 * f.color.r + 0.7152 * f.color.g + 0.0722 * f.color.b) / 0.45))) : 1;      // (the haze's as bright as the sky: night's dark)
  },
  // sparks (white-hot, streaking out, bouncing off the floor, going orange, red, out) and embers (slower, drifting up on
  // the heat, flickering out)
  sparks(at, K, fl, low, wall) {
    const S = this.stk, rs = Math.sqrt(K.s);
    for (let i = 0; i < K.sparks + K.embers; i++) { const em = i >= K.sparks; _v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)); if (low) _v.y = Math.abs(_v.y) + 0.15; if (wall) _v.addScaledVector(wall, 0.9); _v.normalize(); if (S.list.length >= S.cap) S.list.shift();
      S.list.push({ p: at.clone().addScaledVector(_v, rnd(0, 0.3) * K.s), v: _v.clone().multiplyScalar(em ? rnd(1.5, 5) * rs : rnd(9, 26) * rs), t: -(em ? rnd(0.05, 0.5) : rnd(0, 0.03)), life: em ? rnd(1.4, 3.2) * rs : rnd(0.35, 0.95),
        w: em ? rnd(0.022, 0.04) : rnd(0.02, 0.045) * rs, h0: em ? rnd(0.7, 0.95) : rnd(0.85, 1.15), em, tr: em ? 0.07 : 0.032, fl, ph: rnd(0, 6.283) }); }
  },
  stkTick(dt) {
    const S = this.stk; if (!S || (!S.list.length && !S.mesh.visible)) return; S.list = S.list.filter(q => (q.t += dt) < q.life && (!q.follow || q.follow.t < q.follow.life)); const A = S.A.aP.array, B = S.A.aV.array; let n = 0;
    for (const q of S.list) { if (q.t < 0) continue; const k = q.t / q.life;
      if (q.follow) { q.p.copy(q.follow.p); q.v.copy(q.follow.v); }
      else { q.v.multiplyScalar(Math.max(0, 1 - dt * (q.em ? 1.4 : 0.9))); q.v.y += dt * (q.em ? 1.6 - 0.8 * k : -9.8); if (q.em) { q.v.x += rnd(-3, 3) * dt; q.v.z += rnd(-3, 3) * dt; }
        q.p.addScaledVector(q.v, dt); if (q.p.y < q.fl + 0.02) { q.p.y = q.fl + 0.02; if (q.v.y < 0) { q.v.y *= -0.32; q.v.x *= 0.6; q.v.z *= 0.6; } } }
      const sp = q.v.length(), sc = Math.min(q.follow ? 1.6 : 1.1, sp * q.tr) / Math.max(1e-4, sp), j = n * 4;
      A[j] = q.p.x; A[j + 1] = q.p.y; A[j + 2] = q.p.z; A[j + 3] = q.w; B[j] = q.v.x * sc; B[j + 1] = q.v.y * sc; B[j + 2] = q.v.z * sc; B[j + 3] = q.h0 * Math.pow(1 - k, q.em ? 0.6 : 0.9) * (q.em ? 0.8 + 0.2 * Math.sin(q.t * 23 + q.ph) : 1);
      if (++n >= S.cap) break; }
    S.geo.instanceCount = n; S.mesh.visible = n > 0; if (n) for (const a of Object.values(S.A)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  },
  // burnt chunks thrown out (off the floor and the walls, rolling to a stop, gone after a few seconds); a few of them on
  // fire, a flame streaking after them and smoke trailing
  debris(at, K, wall, bx) {
    if (!this.debM) return; const rs = Math.sqrt(K.s), big = K.s > 2 ? 3 : 1.6, S = this.stk, nb = Math.round(K.debris * 0.22);
    for (let i = 0; i < K.debris; i++) { if (this.debs.length >= N_DEB) this.debs.shift(); _v.set(rnd(-1, 1), rnd(0.25, 1), rnd(-1, 1)); if (wall) _v.addScaledVector(wall, 1); _v.normalize();
      const fire = i < nb, b = { p: at.clone(), v: _v.clone().multiplyScalar(rnd(4, 11) * rs), r: new THREE.Euler(rnd(0, 3), rnd(0, 3), 0), w: new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), 0), t: 0, life: rnd(2.6, 4.6),
        sz: new THREE.Vector3(rnd(0.03, 0.09), rnd(0.025, 0.06), rnd(0.03, 0.08)).multiplyScalar(big * (fire ? 1.4 : 1)), c: DEB_COL[i % DEB_COL.length], still: false, bx, trailT: fire ? Math.min(1.3, rnd(0.6, 1.1) * rs) : 0, acc: 0 };
      this.debs.push(b);
      if (fire) { if (S.list.length >= S.cap) S.list.shift(); S.list.push({ p: b.p.clone(), v: b.v.clone(), t: 0, life: b.trailT, w: Math.max(b.sz.x, b.sz.z) * 1.6, h0: rnd(0.75, 1), em: false, tr: 0.06, fl: 0, ph: 0, follow: b }); } }
  },
  debrisTick(dt) {
    const M = this.debM; if (!M || (!this.debs.length && !M.count)) return; let n = 0; this.debs = this.debs.filter(b => (b.t += dt) < b.life);
    for (const b of this.debs) {
      if (!b.still) { b.v.y -= 9.8 * dt; const L = b.v.length() * dt;
        if (L > 1e-4) { _v.copy(b.v).normalize(); const h = this.hitsAlong(b.p, _v, L + 0.02, false); if (h.length && h[0][0] <= L) { b.p.addScaledVector(_v, Math.max(0, h[0][0] - 0.02)); b.v.reflect(h[0][2]).multiplyScalar(0.35); } else b.p.addScaledVector(b.v, dt); }      // (a wall: it bounces off)
        const fl = this.floor(b.p.x, b.p.z) + b.sz.y; if (b.p.y < fl) { b.p.y = fl; b.v.y = Math.abs(b.v.y) * 0.3; b.v.x *= 0.55; b.v.z *= 0.55; b.w.multiplyScalar(0.5); if (b.v.lengthSq() < 0.15) b.still = true; }
        b.r.x += b.w.x * dt; b.r.y += b.w.y * dt;
        // (on fire: a puff of smoke left behind every so often while it flies)
        if (b.trailT && b.t < b.trailT) for (b.acc += dt; b.acc >= 0.08; b.acc -= 0.08) { const k = b.t / b.trailT;
          this.blastPuff(1, b.p, _u.set(rnd(-0.3, 0.3), rnd(0.2, 0.6), rnd(-0.3, 0.3)), { size: rnd(0.22, 0.34) * (1 + 3 * b.sz.x), grow: 2.6, life: rnd(0.9, 1.6), drag: 1.4, buoy: 0.35, fade: 0.05, glow: 0.9 * (1 - k), op: 0.8 * (1 - 0.5 * k), bx: b.bx }); } }
      const k = Math.min(b.t / 0.06, b.t > b.life - 0.5 ? (b.life - b.t) / 0.5 : 1); _q.setFromEuler(_e.copy(b.r));      // (out of the middle of the fire first)
       _m.compose(b.p, _q, _s.copy(b.sz).multiplyScalar(k)); M.setMatrixAt(n, _m); M.setColorAt(n, _c.setHex(b.c)); n++; }
    M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  },
  // every frame: the pieces, the flame and smoke, the sparks, the bits, and the light of it (one of the level's lamps
  // lent: lampTick; and the level's own fill light turned up and warmed orange, the nearer the brighter, then back to
  // whatever it's meant to be: weather can change it meanwhile)
  blastTick(dt) {
    let k = 0, best = null, bw = 0; const P = this.g.player.head;
    for (const X of this.allRigs()) { if (X.t < 0) continue; this.rigTick(X, dt); if (X.t < 0) continue;
      const g = this.glowAt(X.K, X.t), near = Math.max(0, 1 - P.distanceTo(X.at) / (X.K.near * 1.6)); k += X.K.light * g * near; if (g * X.K.lum > bw) { bw = g * X.K.lum; best = X; } }
    this.volTick(dt, this.viewCamNow ? _eye.setFromMatrixPosition(this.viewCamNow.matrixWorld) : _eye.copy(P)); this.stkTick(dt); this.debrisTick(dt); this.lampTick(best, bw);
    const L = this.blastLight; if (!L) return; let S = this.lightSet;
    if (k <= 1e-4) { if (S) { if (Math.abs(L.intensity - S.i) < 1e-6) L.intensity = S.base; if (L.color.equals(S.col)) L.color.copy(S.baseCol); this.lightSet = null; } return; }
    if (!S) S = this.lightSet = { base: L.intensity, baseCol: L.color.clone(), i: L.intensity, col: L.color.clone() };
    else { if (Math.abs(L.intensity - S.i) > 1e-6) S.base = L.intensity; if (!L.color.equals(S.col)) S.baseCol.copy(L.color); }      // (changed by something else meanwhile: that's what it's meant to be now)
    L.intensity = S.i = S.base * (1 + 1.6 * Math.min(2, k)); L.color.copy(S.baseCol).lerp(_c.setHex(0xffa850), Math.min(0.45, k * 0.3)); S.col.copy(L.color);
  },
  // the light of it on the walls and floor round it: one of the level's own lamps (kit.js lendLight: a light that's always
  // there, so no new shaders), at the brightest blast going, white-yellow at the flash and orange as it burns, flickering;
  // given back when they're all out
  lampTick(X, I) {
    const Z = this.mz, zk = Z ? (this.clock - Z.t) / 0.07 : 1;      // (a gun going off lights what's round it for two or three frames: the same lamp, when nothing's blowing up)
    if ((!X || I < 0.02) && zk >= 0 && zk < 1) { const R = this.g.room; if (!this.lamp) this.lamp = R && R.lendLight ? R.lendLight() : null; if (this.lamp) { const L = this.lamp; L.position.copy(Z.at); L.distance = 7; L.intensity = Z.i * (1 - zk * zk); L.color.setRGB(1, 0.74, 0.42); } return; }
    const R = this.g.room; if (!X || I < 0.02) { if (this.lamp) { if (R && R.returnLight) R.returnLight(this.lamp); this.lamp = null; } return; }
    if (!this.lamp) { this.lamp = R && R.lendLight ? R.lendLight() : null; if (!this.lamp) return; }
    const L = this.lamp, hot = Math.min(1, this.glowAt(X.K, X.t) * 1.4); L.position.copy(X.lp); L.distance = X.K.r * 1.8;
    L.intensity = I * (0.86 + 0.14 * Math.sin(X.t * 43) * Math.sin(X.t * 17.1)); L.color.setRGB(1, 0.5 + 0.32 * hot, 0.18 + 0.4 * hot);
  },
  // (the game's over: the lights put back if they're still ours)
  disposeBlasts() { const L = this.blastLight, S = this.lightSet; if (L && S) { if (Math.abs(L.intensity - S.i) < 1e-6) L.intensity = S.base; if (L.color.equals(S.col)) L.color.copy(S.baseCol); } this.lightSet = null;
    if (this.lamp) { const R = this.g.room; if (R && R.returnLight) R.returnLight(this.lamp); this.lamp = null; } },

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
