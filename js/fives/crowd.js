// KICK ABOUT: THE CROWD. Whoever isn't playing, behind the fence: their own bodies at their lightest, in seven poses made beforehand
// (assets/fives/<id>.fan, tools/fives/crowd.mjs), and the chip goes from one to the next. The lot of them is one draw: no bones, no skin worked
// out, nothing made in play; a few numbers each a frame say where they are and which two poses they're between.
// And THE REF, in the same draw: one more of the squad who isn't playing (assets/fives/<id>.ref: seventeen poses, a walk and a jog among them), in a black
// bib, a few metres off the ball, with a whistle, a card and no patience.
//   const c = new Crowd(ids, spots, floor, ref);   await c.load(step);   c.update(dt, ctx, shade, m, hide);   c.on(event, m);   c.dispose();
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PITCH } from './sim.js';
import { farKey } from '../bodies.js';

let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}
export const MOST = 6; const { W, L } = PITCH, PIC = 512, TW = 2048, STAND = 0, WALK = 1, JOG = 7, WHISTLE = 13, CARD = 14, POINT = 15, WAVE = 16, LOOKL = 0, LOOKR = 1, CLAP0 = 2, CLAP1 = 3, HOP0 = 4, HOP1 = 5, SULK = 6, { sin, cos, min, max, abs, atan2, floor, hypot, sign, exp, PI, random } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// -> { n points, np poses, w: 16-bit numbers a point, v: the points, more: a ref's steps and where their card is, idx, pic }
const FR = new THREE.Frustum(), PV = new THREE.Matrix4(), BALL = new THREE.Sphere(new THREE.Vector3(), 1.6);
const none = () => {}, sent = (t) => { t.image.data = null; };      // (on the chip: our copy goes)
export async function fetchFan(id, kind = 'fan') {
  const r = await fetch('./assets/fives/' + farKey(id) + '.' + kind + VER); if (!r.ok) throw new Error('fan ' + r.status); const b = await r.arrayBuffer(), h = new Uint32Array(b, 0, 8); if (h[0] !== 0x4e414635 || h[1] !== 2) throw new Error('fan file'); await MeshoptDecoder.ready;
  const [n, ni, vl, il, jl, np] = [h[2], h[3], h[4], h[5], h[6], h[7]], st = np * 8 + 4, pad = (v) => (v + 3) & ~3, V = new Uint8Array(n * st), I = new Uint8Array(ni * 4); MeshoptDecoder.decodeVertexBuffer(V, n, st, new Uint8Array(b, 64, vl)); MeshoptDecoder.decodeIndexBuffer(I, ni, 4, new Uint8Array(b, 64 + pad(vl), il));
  const pic = await createImageBitmap(new Blob([new Uint8Array(b, 64 + pad(vl) + pad(il), jl)], { type: 'image/jpeg' })); return { id, n, np, w: st / 2, v: new Int16Array(V.buffer), uv: new Uint16Array(V.buffer), more: [...new Float32Array(b, 32, 8)], idx: new Uint32Array(I.buffer), pic };
}
const VERT = `attribute vec2 aAt; attribute vec2 aPic; uniform highp isampler2D uVat; uniform vec4 uAt[${MOST}]; uniform vec4 uGo[${MOST}]; uniform float uN[${MOST}]; uniform float uTo[${MOST}]; uniform float uFl; uniform vec2 uOut; varying vec2 vPic; flat varying float vWho;
ivec4 fanRow(float i) { int k = int(i); return texelFetch(uVat, ivec2(k % ${TW}, k / ${TW}), 0); }
vec3 fanOut(int w) { vec2 e = vec2(float((w << 24) >> 24), float(w >> 8)) / 31.0; vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0); return normalize(n); }\n`;
const NORM = `int who = int(aAt.x + 0.5); vec4 go = uGo[who], fat = uAt[who]; ivec4 fa = fanRow(aAt.y + go.x * uN[who]), fb = fanRow(aAt.y + go.y * uN[who]), fc = fanRow(aAt.y + go.w * uN[who]); vec3 fn = mix(mix(fanOut(fa.w), fanOut(fb.w), go.z), fanOut(fc.w), uTo[who]);
vec3 objectNormal = vec3(fn.x * fat.w + fn.z * fat.z, fn.y, -fn.x * fat.z + fn.z * fat.w); vPic = aPic; vWho = aAt.x;`;
const SPOT = `vec3 fp = mix(mix(vec3(fa.xyz), vec3(fb.xyz), go.z), vec3(fc.xyz), uTo[who]) * 0.002; vec3 transformed = vec3(fp.x * fat.w + fp.z * fat.z + fat.x, fp.y + uFl, -fp.x * fat.z + fp.z * fat.w + fat.y); if (fat.y > ${L.toFixed(3)} && uOut.x > 0.5 || fat.y < ${(-L).toFixed(3)} && uOut.y > 0.5) transformed = vec3(0.0, -50.0, 0.0);`;      // (stood behind the goal the camera's out behind: not in the way)

export class Crowd {
  constructor(ids, spots, floor, ref = null) {
    this.ids = ids.slice(0, ref ? MOST - 1 : MOST); this.refId = ref; this.ref = null; this.card = null; this.floor = floor; this.mesh = null; this.in = false; this.gone = false;      // (in: they're all there and can be seen, view.js)
    this.t = 0; this.last = ''; this.out = new THREE.Vector2();      // (out: how far out the camera is behind each goal, view.js)
    this.at = Array.from({ length: MOST }, () => new THREE.Vector4(0, 0, 0, 1)); this.go = Array.from({ length: MOST }, () => new THREE.Vector4()); this.n = new Float32Array(MOST).fill(1); this.to = new Float32Array(MOST);      // (go: between which two poses, how far, and the one it's going to; to: how far to that)
    // (side: whose lot they're with. a, b, k: the two poses and how far from one to the other; how: what they're at; e: how far into it)
    this.who = this.ids.map((id, i) => { const s = spots[i % spots.length], w = { id, x: s[0], z: s[1], yaw: s[2], side: i % 2, how: 'look', e: 1, lk: 0.5, p: random() * 9, last: 0 }; this.at[i].set(w.x, w.z, sin(w.yaw), cos(w.yaw)); return w; });
  }
  // fetched, unpacked and put together: step(name, f) runs each bit of it in a turn of its own (view.js warm)
  // (on its own, away from load: a function made in here and kept, even an empty one, keeps every array in here with it: 15 MB for the whole match)
  async gather(step) {
    const F = (await Promise.all([...this.ids.map(id => [id, 'fan']), ...(this.refId ? [[this.refId, 'ref']] : [])].map(([id, k]) => fetchFan(id, k).catch(e => { console.warn('fives crowd', id, k, e); return null; })))).filter(Boolean); if (this.gone || !F.length) return null; this.who = this.who.filter(w => F.some(f => f.id === w.id && f.np === 7)); this.who.forEach((w, i) => this.at[i].set(w.x, w.z, sin(w.yaw), cos(w.yaw)));
    const np = F.reduce((a, f) => a + f.n, 0), nr = F.reduce((a, f) => a + f.n * f.np, 0), ni = F.reduce((a, f) => a + f.idx.length, 0), H = Math.ceil(nr / TW), vat = new Int16Array(TW * H * 4), at = new Float32Array(np * 2), pic = new Uint16Array(np * 2), idx = new Uint32Array(ni), px = new Uint8Array(PIC * PIC * 4 * F.length); let o = 0, q = 0, row = 0;
    for (const [i, f] of F.entries()) {
      await step('crowd ' + f.id, () => { this.n[i] = f.n; for (let v = 0; v < f.n; v++) { for (let j = 0; j < f.np; j++) { const a = v * f.w + j * 4, t = (row + j * f.n + v) * 4; vat[t] = f.v[a]; vat[t + 1] = f.v[a + 1]; vat[t + 2] = f.v[a + 2]; vat[t + 3] = f.v[a + 3]; } at[(o + v) * 2] = i; at[(o + v) * 2 + 1] = row + v; pic[(o + v) * 2] = f.uv[v * f.w + f.w - 2]; pic[(o + v) * 2 + 1] = f.uv[v * f.w + f.w - 1]; } for (let k = 0; k < f.idx.length; k++) idx[q + k] = o + f.idx[k]; o += f.n; q += f.idx.length; row += f.n * f.np; });
      await step('crowd ' + f.id, () => { const c = document.createElement('canvas'); c.width = c.height = PIC; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(f.pic, 0, 0); f.pic.close(); px.set(x.getImageData(0, 0, PIC, PIC).data, i * PIC * PIC * 4); }); if (this.gone) return null;
    }
    const T = this.vat = new THREE.DataTexture(vat, TW, H, THREE.RGBAIntegerFormat, THREE.ShortType); T.internalFormat = 'RGBA16I'; T.minFilter = T.magFilter = THREE.NearestFilter; T.generateMipmaps = false; T.needsUpdate = true;
    const M = this.map = new THREE.DataArrayTexture(px, PIC, PIC, F.length); M.format = THREE.RGBAFormat; M.colorSpace = THREE.SRGBColorSpace; M.generateMipmaps = true; M.minFilter = THREE.LinearMipmapLinearFilter; M.magFilter = THREE.LinearFilter; M.needsUpdate = true; T.userData.keep = M.userData.keep = true;      // (js/memory.js would let go of them as not in the world: only our own shader has them)
    T.onUpdate = M.onUpdate = sent; const R = F[F.length - 1]; let e = 0; const ends = F.map(f => (e += f.idx.length)); return { T, M, at, pic, idx, ends, R: { i: F.length - 1, id: R.id, np: R.np, more: R.more } };
  }
  async load(step) {
    const G = await this.gather(step); if (!G) return null; const { T, M, at, pic, idx, ends, R } = G;
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 2)); g.setAttribute('aAt', g.attributes.position); g.setAttribute('aPic', new THREE.BufferAttribute(pic, 2, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = this.mat = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uVat: { value: T }, uPics: { value: M }, uAt: { value: this.at }, uGo: { value: this.go }, uN: { value: this.n }, uTo: { value: this.to }, uFl: { value: this.floor }, uOut: { value: this.out } });
      s.vertexShader = VERT + s.vertexShader.replace('#include <beginnormal_vertex>', NORM).replace('#include <begin_vertex>', SPOT); s.fragmentShader = 'uniform highp sampler2DArray uPics; varying vec2 vPic; flat varying float vWho;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= texture(uPics, vec3(vPic, vWho)).rgb;'); }; m.customProgramCacheKey = () => 'fivescrowd';
    const o_ = this.mesh = new THREE.Mesh(g, m); o_.frustumCulled = false; o_.raycast = none; o_.name = 'fives crowd'; this.ends = ends; o_.onBeforeRender = (r, sc, cam) => this.seen(cam);
    if (R.np === 17) { this.ref = { i: R.i, id: R.id, step: [R.more[0] || 1.4, R.more[1] || 2.6], x: 4.5, z: 0, vx: 0, vz: 0, sp: 0, yaw: -PI / 2, ph: 0, call: false, wait: 0, cx: 0, cz: 0, go: false, jog: false, side: 1, still: STAND, w: 1, act: '', t: 0, D: 0, fx: 0, fz: 0, q: [] };
      this.card = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.24), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0xffd21a, emissive: 0x9a7400 })); this.card.name = 'fives card'; this.card.visible = false; this.card.raycast = none; this.hold = [R.more[2], R.more[3] + 0.12, R.more[4]]; }
    return o_;
  }
  // only whoever's in the picture is worked out: from the first of them to the last, still the one draw
  seen(cam) { const E = this.ends; FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let a = -1, z = -1; for (let i = 0; i < E.length; i++) { const p = this.at[i]; if ((p.y > L && this.out.x > 0.5) || (p.y < -L && this.out.y > 0.5)) continue; BALL.center.set(p.x, this.floor + 1, p.y); if (!FR.intersectsSphere(BALL)) continue; if (a < 0) a = i; z = i; }
    const from = a > 0 ? E[a - 1] : 0; this.geo.setDrawRange(from, a < 0 ? 0 : E[z] - from); }
  turn(w, how) { if (w.how === how) return; w.how = how; w.e = 0; }
  update(dt, ctx, shade, m = null, hide = false) {
    if (!this.in) return; if (this.ref && m) this.walk(dt, ctx, m, shade, hide); this.t += dt; const over = ctx.phase === 'goal' || ctx.phase === 'full', near = abs(ctx.bz) > L - 5.5 && ctx.play;
    for (let i = 0; i < this.who.length; i++) {
      const w = this.who[i], g = this.go[i], t = this.t + w.p, ours = ctx.goalBy === w.side; this.turn(w, over && ctx.goalBy >= 0 && ctx.pt > 0.12 + i * 0.05 && ctx.pt < 5 + i * 0.3 ? (ours ? 'hop' : 'sulk') : near && i % 3 !== 2 ? 'clap' : 'look');
      // (looking: their heads go with the ball)
      let dy = atan2(ctx.bx - w.x, ctx.bz - w.z) - w.yaw; if (dy > PI) dy -= PI * 2; if (dy < -PI) dy += PI * 2; w.lk += (clamp(0.5 - dy * 0.66, 0, 1) - w.lk) * (1 - exp(-dt * 5)); w.e += dt; const to = w.how === 'look' ? LOOKL : w.how === 'clap' ? CLAP0 : w.how === 'hop' ? HOP0 : SULK;
      if (w.e < 0.24) { g.w = to; this.to[i] = sm(w.e / 0.24); } else { this.to[i] = 0; g.x = to; if (w.how === 'look') { g.y = LOOKR; g.z = w.lk; } else if (w.how === 'clap') { g.y = CLAP1; g.z = 0.5 - 0.5 * cos((w.e - 0.24) * (15 + i % 3)); } else if (w.how === 'hop') { const u = ((w.e - 0.24) * (1.7 + 0.1 * (i % 3))) % 1; g.y = HOP1; g.z = u < 0.5 ? sm(u * 3.2) : 1 - sm((u - 0.62) * 3); } else { g.y = SULK; g.z = 0; } }
      if (!(w.z > L ? this.out.x > 0.5 : w.z < -L && this.out.y > 0.5)) shade(w.x, w.z, 1.15, 0);
    }
  }
  // ---- the ref
  on(e, m, bodies = null) {
    const R = this.ref; if (!R) return; const men = m.men, at = (s) => (s >= 0 && bodies && bodies[s] && !bodies[s].first ? bodies[s] : s >= 0 && men[s] ? men[s] : m.ball), call = (p) => { R.call = true; R.wait = 1.1; R.cx = p.x; R.cz = p.z; }, add = (act, D, p, bad = false) => { if (R.q.length < 4) R.q.push({ act, D, x: p.x, z: p.z, bad }); };
    if (e.k === 'whistle') { if (e.why === 'kickoff') add(WHISTLE, 0.65, m.ball); }
    else if (e.k === 'foul') { R.q.length = 0; R.act = ''; const b = at(e.slot), g = { x: 0, z: ((men[e.slot] || {}).side ? 1 : -1) * (L - 1) }; call(e.pen ? m.ball : b); add(WHISTLE, 0.7, b); if (!e.pen) add(POINT, 1.1, g); else add(POINT, 1.6, { x: 0, z: m.ball.z > 0 ? L - PITCH.PEN : PITCH.PEN - L }); }
    else if (e.k === 'card') { const p = R.q.pop(); R.q.length = 0; call(at(e.slot)); add(CARD, 1.9, at(e.slot), !!e.bin); if (p && !e.dive) R.q.push(p); }      // (the card first, while everybody's looking)
    else if (e.k === 'goal') { R.q.length = 0; add(WHISTLE, 0.6, m.ball); add(POINT, 1.6, { x: 0, z: 0 }); }
    else if (e.k === 'tackle' || e.k === 'slip' || e.k === 'barge') { if (!R.q.length && !R.act && random() < 0.5) add(WAVE, 0.9, at(e.slot)); }      // (nothing wrong with that. Get up)
    else if (e.k === 'pentake' || e.k === 'half' || e.k === 'full') { R.q.length = 0; add(WHISTLE, e.k === 'pentake' ? 0.7 : 1.5, m.ball); }
  }
  walk(dt, ctx, m, shade, hide) {
    const R = this.ref, i = R.i, G = this.go[i], C = this.card; if (hide) { this.at[i].set(1e4, 1e4, 0, 1); C.visible = false; return; } const b = m.ball, bx = ctx.bx, bz = ctx.bz;
    // what they're at: one thing after another, stood still for it
    if (R.sp < 0.8) R.t += dt; if (R.act && R.t > R.D) R.act = ''; if (R.call && !R.act && (!R.q.length || m.phase === 'goal')) R.call = false; if (!R.act && R.q.length && !(R.call && (R.wait -= dt) > 0)) { const q = R.q.shift(); R.act = q.act; R.D = q.D; R.t = 0; R.fx = q.x; R.fz = q.z; if (q.act === CARD) { C.material.color.setHex(q.bad ? 0xe8202a : 0xffd21a); C.material.emissive.setHex(q.bad ? 0xa80812 : 0x9a7400); } }
    // where to: well off the ball on the emptier side, and behind it (at 4 m he was forever walking through the middle of an upright phone's picture). Out of the area at a penalty, by the half-way line at the end
    if (bx > 3) R.side = -1; else if (bx < -3) R.side = 1; const w = b.owner >= 0 ? m.men[b.owner] : null; if (w) R.up = w.side ? 1 : -1; let tx = bx + R.side * 8, tz = bz - (R.up || 1) * 3.5; const ph = m.phase;
    if (ph === 'goal') { tx = R.side * 3; tz = 0; } else if (ph === 'pens') { tx = R.side * 5.6; tz = sign(bz || 1) * (L - 4.6); } else if (ph === 'full') { tx = W - 1; tz = 0; } else if (ph === 'warm') { tx = W - 1; tz = 8; if (!R.warm) { R.warm = true; R.x = tx; R.z = tz; R.vx = R.vz = 0; } }      // (the warm-up, js/fives/opening.js: out of everybody's way, and there from the start however late he's loaded)
    
    // a foul or a card: over there, in the picture: a step past the spot from wherever it's being watched from, and to whichever side they're coming from, so never in front of it
    if (R.call) { let ux = R.cx - ctx.cx, uz = R.cz - ctx.cz; const q = hypot(ux, uz) || 1; ux /= q; uz /= q; const s = abs(R.cx) > W - 3 ? sign(-R.cx * uz) || 1 : (R.x - R.cx) * uz - (R.z - R.cz) * ux >= 0 ? 1 : -1; tx = R.cx + ux * 1.3 + uz * s * 1.5; tz = R.cz + uz * 1.3 - ux * s * 1.5; const far = hypot(tx - R.x, tz - R.z); if (far < 0.6 || (far > 5 && R.q.length && R.q[0].act === WHISTLE)) R.wait = 0; }
    tx = clamp(tx, 0.9 - W, W - 0.9); tz = clamp(tz, 3 - L, L - 3);
    // (a goal: over by the middle, and gone there while the picture cuts to whoever scored: never stood in front of them)
    { const s = ph === 'goal' && m.scorer >= 0 ? m.men[m.scorer] : null; if (!s || ctx.pt < 1.2) R.cut = false; else if (!R.cut) { R.cut = true; if (hypot(R.x - s.x, R.z - s.z) < 7) { R.x = s.x > 0 ? -3.4 : 3.4; R.z = s.z > 0 ? -1.5 : 1.5; R.vx = R.vz = 0; } } }
    const dx = tx - R.x, dz = tz - R.z, d = hypot(dx, dz) || 1; R.go = !R.act && (R.go ? d > (R.call ? 0.4 : 0.7) : d > (R.call ? 0.6 : 2.1)); let v = R.go ? (R.call ? clamp(d * 4, 0.9, 6) : clamp((d - 0.4) * 1.5, 0.9, 4.4)) : 0, gx = dx / d * v, gz = dz / d * v;
    { const near = R.act ? 0.8 : 1.8; for (let k = 0; k <= m.men.length; k++) { const o = k < m.men.length ? m.men[k] : b; if (o.out > 0) continue; const T = k < m.men.length ? 0.12 : 0.2, ex = R.x - o.x - (o.vx || 0) * T, ez = R.z - o.z - (o.vz || 0) * T, e = hypot(ex, ez); if (e < near && e > 0.01) { const f = (near - e) * 4.5 / e; gx += ex * f; gz += ez * f; } } }      // (out of everybody's way: where they'll be in a moment)
    { const ax = gx - R.vx, az = gz - R.vz, a = hypot(ax, az), k = a > 0 ? min(1, (R.act ? 18 : 11) * dt / a) : 0; R.vx += ax * k; R.vz += az * k; } R.x = clamp(R.x + R.vx * dt, 0.5 - W, W - 0.5); R.z = clamp(R.z + R.vz * dt, 1 - L, L - 1); R.sp = hypot(R.vx, R.vz);
    const to = R.sp > 0.7 ? atan2(R.vx, R.vz) : R.act ? atan2(R.fx - R.x, R.fz - R.z) : atan2(bx - R.x, bz - R.z); let dy = to - R.yaw; dy -= floor((dy + PI) / (PI * 2)) * PI * 2; R.yaw += clamp(dy * (1 - exp(-dt * 9)), -7 * dt, 7 * dt);
    // which poses: a pair of steps goes as far as it did when it was made, so their feet stay where they're put
    const mv = R.sp > 0.45, jog = R.jog ? R.sp > 2.2 : R.sp > 2.7; if (mv) { if (jog !== R.jog && R.w <= 0) { R.still = (jog ? WALK : JOG) + floor(R.ph * 6) % 6; R.w = 1; } R.jog = jog; R.ph = (R.ph + R.sp * dt / R.step[jog ? 1 : 0]) % 1; const f = R.ph * 6, k = floor(f) % 6, B = jog ? JOG : WALK; G.x = B + k; G.y = B + (k + 1) % 6; G.z = f - floor(f); R.w = max(0, R.w - dt / 0.2); G.w = R.still; this.to[i] = sm(R.w); R.was = true; }
    else { const want = R.act || STAND; if (R.was || want !== R.still) { if (!R.was) { G.x = G.y = R.still; G.z = 0; } R.was = false; R.still = want; R.w = 0; } R.w = min(1, R.w + dt / 0.2); G.w = R.still; this.to[i] = sm(R.w); }
    const s = sin(R.yaw), c = cos(R.yaw), H = this.hold; this.at[i].set(R.x, R.z, s, c); shade(R.x, R.z, 1.15, 0);
    C.visible = R.act === CARD && !mv && R.w > 0.55; if (C.visible) { C.position.set(R.x + H[0] * c + H[2] * s, this.floor + H[1], R.z - H[0] * s + H[2] * c); C.rotation.set(0, R.yaw, 0.12 * sin(R.t * 9)); }
  }
  dispose() { this.gone = true; if (this.card) { this.card.removeFromParent(); this.card.geometry.dispose(); this.card.material.dispose(); } if (this.mesh) { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.vat.dispose(); this.map.dispose(); this.mesh = null; } }
}
