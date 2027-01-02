// RACE A MATE: WHOEVER ISN'T RACING HAS COME TO WATCH (docs/modes/trolley.md). A handful of the squad at the side of the track, by themselves or in twos, in 5-a-side's own light bodies and poses (js/fives/crowd.js, assets/fives/<id>.fan: nothing new to make).
// Each has a few clear things they do, with real waits in between: watch the cars come and go by, clap a few times, jump for somebody, head in hands. Once you're well past somebody they're stood further on, where you can't see yet. All stood where no car can
// get to. One draw each and only while they're in the picture, and one more for their shadows
import * as THREE from 'three';
import { fetchFan } from '../fives/crowd.js';
import { MAIN, LAP, pointAt, groundY } from './track.js';
import { landY } from './land.js';
import { U, SUN, CARLIGHT } from './look.js';
const { sin, cos, min, max, atan2, hypot, exp, PI, ceil, random } = Math, sm = (t) => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, wrap = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
export const MOST = 5, FAR = 105; const PIC = 256, TW = 2048, LL = 0, LR = 1, CLAP = 2, HOP = 4, SULK = 6;
// where (every spot round the lap was tried, and these are the ones you can see somebody at as you come up to them): [metres round, how far past the edge of what can be driven on (under 0: on the left)] out in the country, or the place itself by the shop: [metres round, x, z]
const SPOTS_ = [[6, 23.6, 27], [8, 22.6, 27.6], [92, -0.8], [104, 0.8], [122, -0.8], [152, 0.8], [176, 1.3], [200, -0.35], [212, -0.35], [213.3, -0.6], [248, 0.35], [278, 0.35], [302, -0.35], [326, -0.35], [362, -0.35], [363.3, -0.5], [380, -0.35], [398, -0.35], [428, 1.3], [464, -0.8], [494, -0.8], [495.2, -1], [506, 0.35], [578, -0.8], [596, -15, 21.4], [598, -16.2, 21.6], [706, -4.8, 9.6]];
export const SPOTS = SPOTS_.map(([s, a, b]) => { if (b !== undefined) return { s, x: a, z: b, y: 0 }; const p = pointAt(s), e = (a < 0 ? -1 : 1) * (p.wall + Math.abs(a)), x = p.x - p.tz * e, z = p.z + p.tx * e; return { s, x, z, y: landY(x, z) }; }).map(q => { const p = pointAt(q.s - 7); return { ...q, yaw: atan2(p.x - q.x, p.z - q.z) }; });
const VERT = `attribute vec2 aPic; uniform highp isampler2D uVat; uniform vec4 uAt, uGo; uniform float uUp, uN, uTo; varying vec2 vPic;
ivec4 fanRow(float i) { int k = int(i); return texelFetch(uVat, ivec2(k % ${TW}, k / ${TW}), 0); }
vec3 fanOut(int w) { vec2 e = vec2(float((w << 24) >> 24), float(w >> 8)) / 31.0; vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0); return normalize(n); }\n`;
const NORM = `ivec4 fa = fanRow(position.x + uGo.x * uN), fb = fanRow(position.x + uGo.y * uN), fc = fanRow(position.x + uGo.w * uN); vec3 fn = mix(mix(fanOut(fa.w), fanOut(fb.w), uGo.z), fanOut(fc.w), uTo); vec3 objectNormal = vec3(fn.x * uAt.w + fn.z * uAt.z, fn.y, -fn.x * uAt.z + fn.z * uAt.w); vPic = aPic;`;
const SPOT = `vec3 fp = mix(mix(vec3(fa.xyz), vec3(fb.xyz), uGo.z), vec3(fc.xyz), uTo) * 0.002; vec3 transformed = vec3(fp.x * uAt.w + fp.z * uAt.z + uAt.x, fp.y + uUp, -fp.x * uAt.z + fp.z * uAt.w + uAt.y);`;
const sent = (t) => { t.image.data = null; }, gone = function () { this.array = null; }, GOT = new Map(), ALL = ['joe', 'lewis', 'ronnie', 'dylan', 'harry', 'ethan', 'alfie', 'connor', 'aidanw', 'ian', 'noah', 'chloe', 'tommy', 'ben'];
// (who'll be watching if these are racing, picked and on their way early: index.js ready)
const COMING = new Map(); export function fetchMates(ids) { const L = ALL.filter(x => !ids.includes(x)).sort(() => random() - 0.5), here = L.filter(x => GOT.has(x) || COMING.has(x)), want = [...here, ...L.filter(x => !here.includes(x))].slice(0, MOST); for (const id of want) if (!GOT.has(id) && !COMING.has(id)) { const p = fetchFan(id); p.catch(() => COMING.delete(id)); COMING.set(id, p); } return Promise.all(want.map(id => COMING.get(id))).catch(() => {}); }
// one of them, fetched and put together (kept while the game's on: whoever's watching changes from race to race)
async function one(id) {
  const c = COMING.get(id); COMING.delete(id); const f = await (c || fetchFan(id)), H = ceil(f.n * f.np / TW), vat = new Int16Array(TW * H * 4), at = new Float32Array(f.n * 3), pic = new Uint16Array(f.n * 2); for (let v = 0; v < f.n; v++) { for (let j = 0; j < f.np; j++) { const a = v * f.w + j * 4, t = (j * f.n + v) * 4; for (let k = 0; k < 4; k++) vat[t + k] = f.v[a + k]; } at[v * 3] = v; pic[v * 2] = f.uv[v * f.w + f.w - 2]; pic[v * 2 + 1] = f.uv[v * f.w + f.w - 1]; }
  const T = new THREE.DataTexture(vat, TW, H, THREE.RGBAIntegerFormat, THREE.ShortType); T.internalFormat = 'RGBA16I'; T.minFilter = T.magFilter = THREE.NearestFilter; T.generateMipmaps = false; T.needsUpdate = true; T.onUpdate = sent; const b = await createImageBitmap(f.pic, { resizeWidth: PIC, resizeHeight: PIC, resizeQuality: 'high' }); f.pic.close(); const M = new THREE.Texture(b); M.flipY = false; M.colorSpace = THREE.SRGBColorSpace; M.anisotropy = 2; M.needsUpdate = true; M.onUpdate = () => b.close(); T.userData.keep = M.userData.keep = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('aPic', new THREE.BufferAttribute(pic, 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(f.idx), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); for (const t of [g.attributes.position, g.attributes.aPic, g.index]) t.onUpload(gone);
  const uni = { uVat: { value: T }, uAt: { value: new THREE.Vector4(0, 0, 0, 1) }, uGo: { value: new THREE.Vector4() }, uUp: { value: 0 }, uN: { value: f.n }, uTo: { value: 0 } }, m = new THREE.MeshLambertMaterial({ map: null }); m.name = 'trolley mate'; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni, { uMate: { value: M } }); s.vertexShader = VERT + s.vertexShader.replace('#include <beginnormal_vertex>', NORM).replace('#include <begin_vertex>', SPOT); s.fragmentShader = 'uniform sampler2D uMate; varying vec2 vPic;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= texture2D(uMate, vPic).rgb;'); }; m.customProgramCacheKey = () => 'trolley mate';
  const x = new THREE.Mesh(g, m); x.name = 'trolley mate ' + id; x.frustumCulled = false; x.matrixAutoUpdate = false; x.raycast = () => {}; x.visible = false; return { id, mesh: x, uni, T, M, drop() { x.removeFromParent(); g.dispose(); m.dispose(); T.dispose(); M.dispose(); } };
}
const SHOW = new THREE.Frustum(), PM = new THREE.Matrix4(), BALL = new THREE.Sphere(new THREE.Vector3(), 1.3);
export class Mates {
  constructor() {
    this.obj = new THREE.Group(); this.obj.name = 'trolley mates'; this.L = []; this.t = 0;
    // their shadows, off the same sun, soft at the far end
    const g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < MOST; i++) for (let j = 0; j < 4; j++) { const k = i * 10 + j * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } this.a = new THREE.BufferAttribute(new Float32Array(MOST * 30), 3); g.setAttribute('position', this.a); const u = new Float32Array(MOST * 20); for (let i = 0; i < MOST * 10; i++) { u[i * 2] = i % 2 ? 1 : -1; u[i * 2 + 1] = ((i % 10) >> 1) / 4; } g.setAttribute('aU', new THREE.BufferAttribute(u, 2)); g.setIndex(I);
    this.shade = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, uniforms: { uShade: U.uShade, uShM: U.uShM, uSun: U.uSun }, vertexShader: 'attribute vec2 aU; varying vec2 vU; varying vec3 vP; void main() { vU = aU; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; varying vec3 vP;\n${CARLIGHT}\nvoid main() { if (rmIn(vP)) discard; float h = vU.y * 1.06, w = h < 0.48 ? mix(0.30, 0.42, h / 0.48) : h < 0.82 ? 0.56 : 0.26, e = 0.10 + 0.30 * h, x = abs(vU.x); if (h < 0.44) x = abs(x - 0.20) + 0.16; float a = smoothstep(w + e, w - e * 0.6, x) * smoothstep(1.06, 0.94, h) * smoothstep(-0.01, 0.02, h); a *= 0.58 * (1.0 - 0.45 * h) * rmVis(vP + vec3(0.0, 0.10, 0.0)); if (a < 0.01) discard; gl_FragColor = vec4(0.05, 0.06, 0.10, a); }` })); this.shade.frustumCulled = false; this.shade.renderOrder = 2; this.shade.name = 'trolley mates shadows'; this.shade.raycast = () => {}; this.shade.visible = false; this.obj.add(this.shade);
  }
  // who's not in it, the lightest first. True: somebody new's here, and wants the sun told about
  async come(ids) {
    const all = ALL.filter(x => !ids.includes(x)), here = [...new Set([...this.L.map(q => q.id), ...COMING.keys()])].filter(x => all.includes(x)), want = [...here, ...all.filter(x => !here.includes(x)).sort(() => random() - 0.5)].slice(0, MOST), my = this.my = (this.my || 0) + 1; let fresh = false;
    for (const q of this.L) if (!want.includes(q.id)) { q.w.mesh.removeFromParent(); } const L = []; for (const id of want) { let w = GOT.get(id); if (!w) try { w = await one(id); if (GOT.has(id)) { w.drop(); w = GOT.get(id); } else { GOT.set(id, w); fresh = true; } } catch (e) { console.warn('trolley mate', id, e && e.message); } if (my !== this.my || this.off) return false; if (w) L.push({ id, w, at: -1, how: 'look', e: 9, d: 1 + random() * 3, lk: 0.5, n: 0, last: LL, k: 0 }); }
    for (const q of L) this.obj.add(q.w.mesh); this.L = L; for (const [id, w] of GOT) if (!want.includes(id)) { w.drop(); GOT.delete(id); } return fresh || L.length > 0;
  }
  all(on) { this.every = on; for (const q of this.L) q.w.mesh.visible = on; this.shade.visible = on; }
  // who's stood where: the next few places on from where it's being watched from. Somebody well behind goes on to the next one that's free
  place(s) {
    const n = SPOTS.length, ahead = (k) => ((SPOTS[k].s - s + 22) % LAP + LAP) % LAP, order = SPOTS.map((_, k) => k).sort((a, b) => ahead(a) - ahead(b)).slice(0, this.L.length), free = order.filter(k => !this.L.some(q => q.at === k));
    for (const q of this.L) if (!order.includes(q.at) && free.length) { q.at = free.shift(); const p = SPOTS[q.at]; q.how = 'look'; q.e = 9; q.d = 0.5 + random() * 2; q.w.uni.uAt.value.set(p.x, p.z, sin(p.yaw), cos(p.yaw)); q.w.uni.uUp.value = p.y; this.moved = true; }
    if (this.moved) { this.moved = false; const A = this.a.array, h = hypot(SUN.x, SUN.z), ux = -SUN.x / h, uz = -SUN.z / h, len = 1.74 * h / SUN.y; A.fill(-60); this.L.forEach((q, i) => { if (q.at < 0) return; const p = SPOTS[q.at]; for (let j = 0; j < 5; j++) for (const e of [0, 1]) { const o = (i * 10 + j * 2 + e) * 3, k = j / 4 * len, x = p.x + ux * k - uz * (e ? 0.45 : -0.45), z = p.z + uz * k + ux * (e ? 0.45 : -0.45); A[o] = x; A[o + 1] = max(groundY(x, z), p.y ? landY(x, z) : 0) + 0.03; A[o + 2] = z; } }); this.a.needsUpdate = true; }
  }
  // cam; cars: the race's; me: who it's being watched from
  update(dt, cam, cars, me) {
    if (!this.L.length) return; const c = cars[me]; if (!c) return; this.t += dt; this.place(((c.p % LAP) + LAP) % LAP); SHOW.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let any = false;
    for (const q of this.L) { const p = SPOTS[q.at]; if (!p) continue; const d = hypot(p.x - cam.position.x, p.z - cam.position.z); BALL.center.set(p.x, p.y + 0.9, p.z); const on = this.every || (d < FAR && SHOW.intersectsSphere(BALL)); q.w.mesh.visible = on; if (d < 60) any = true; if (d > FAR) continue; this.act(q, p, dt, cars, c, d); }
    this.shade.visible = any || !!this.every;
  }
  // one of them: what they're at, and what sets them off. how: what; e: how long they've been at it; d: how long it's to last
  act(q, p, dt, cars, c, far) {
    // (whoever's nearest and still coming, or only just gone by: that's who they're watching)
    let b = null, bd = 30; for (const o of cars) { if (!o || o.gone) continue; const x = p.x - o.x, z = p.z - o.z, d = hypot(x, z), to = x * o.vx + z * o.vz > 0; if (d < bd * (to ? 1 : 0.5)) { bd = d; b = o; } }
    let dy = b ? wrap(atan2(b.x - p.x, b.z - p.z) - p.yaw) : 0.35 * (q.n % 3 - 1); q.lk += (max(0, min(1, 0.5 - dy * 0.66)) - q.lk) * (1 - exp(-dt * (b ? 6 : 1.6)));
    q.e += dt; if (q.e > q.d) { q.n++; if (q.how !== 'look') this.turn(q, 'look', 2.2 + random() * 3.5); else { const mine = b === c, last = c.place === cars.filter(o => o && !o.gone).length; if (b && bd < 15) this.turn(q, mine && (c.place === 1 || random() < 0.35) ? 'hop' : mine && last && random() < 0.5 ? 'sulk' : 'clap', 0); else { q.e = 0.28; q.d = 0.53; } } }
    const g = q.w.uni.uGo.value, to = q.how === 'look' ? (q.side ? LR : LL) : q.how === 'clap' ? CLAP : q.how === 'hop' ? HOP : SULK, IN = 0.28;
    // (into it from whatever they were doing, held, then back out of it: never a cut)
    if (q.e < IN) { if (q.how === 'look') q.lk = q.side; g.w = to; q.w.uni.uTo.value = sm(q.e / IN); return; } q.w.uni.uTo.value = 0; g.x = to; const t = q.e - IN;
    if (q.how === 'look') { g.x = LL; g.y = LR; g.z = q.lk; } else if (q.how === 'clap') { g.y = CLAP + 1; g.z = 0.5 - 0.5 * cos(t * q.k); } else if (q.how === 'hop') { const u = (t * 1.55) % 1; g.y = HOP + 1; g.z = u < 0.5 ? sm(u * 3) : 1 - sm((u - 0.6) * 2.8); } else { g.y = SULK; g.z = 0; } void far;
  }
  turn(q, how, d) { q.how = how; q.e = 0; q.side = q.lk > 0.5 ? 1 : 0;      /* (there's one way to be looking at the end of it, so they come back to that side and turn from there) */
    if (how === 'clap') { this.heard = SPOTS[q.at]; q.k = 13 + random() * 3; d = 0.28 + 2 * PI / q.k * (4 + Math.floor(random() * 5)); } else if (how === 'hop') d = 0.28 + (2 + Math.floor(random() * 2)) / 1.55; else if (how === 'sulk') d = 2.4; q.d = d; }
  dispose() { this.off = true; this.my = -1; for (const w of GOT.values()) w.drop(); GOT.clear(); for (const p of COMING.values()) p.then(f => f.pic.close(), () => {}); COMING.clear(); this.shade.geometry.dispose(); this.shade.material.dispose(); this.obj.removeFromParent(); }
}
void MAIN;
