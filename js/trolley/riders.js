// RACE A MATE: WHO'S IN THE TROLLEYS (docs/modes/trolley.md). Everybody's own body, sat down once and saved (tools/trolley/riders.mjs -> assets/trolley/<id>.rdr), and moved on the chip: they lean into
// a bend, look round it, and let go of the rim with either arm. One draw each. The trolleys are one draw for the lot of them, their wire's another, and so are the shadows under them.
//   await prefetch(ids)    their files; await warm(renderer): on the chip, one a turn
//   const F = new Fleet(n) { obj, seat(slot, id, colour), put(slot, x, y, z, a, how), done(), dispose() }
import * as THREE from 'three';
import { open, geometry, bytes, ready, picture } from '../salad/packed.js';
import { Shape } from './shape.js';
import { MADE } from './made.js';
import { breath } from '../breath.js';
import { farKey } from '../bodies.js';
const { sin, cos, min, max } = Math, DIR = './assets/trolley/';
export const file = (f) => DIR + f + '?v=' + (MADE[f] || 0);
export const load = (f, n = 0) => fetch(file(f)).then(r => { if (!r.ok) throw new Error('trolley: ' + f + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { if (n > 2) throw e; return new Promise(r => setTimeout(r, 400 * (n + 1))).then(() => load(f, n + 1)); });
export const texture = (im) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
// a file's shapes, opened. (aP: where, the fourth how much it leans; aQ: where with the arms up, the fourth which arm; aN: which way out, the fourth how much it's head)
export async function unpack(f) { const [b] = await Promise.all([load(f), ready()]), h = open(b), g = {}; for (const k in h.meshes) { const q = g[k] = geometry(h, k)[0]; q.setAttribute('position', q.attributes.aP); q.setAttribute('normal', q.attributes.aN); q.setAttribute('uv', q.attributes.aU); q.deleteAttribute('aU'); } const im = await picture(new Blob([bytes(h, h.pic)], { type: 'image/webp' })), info = h.info; h.buf = null; return { geo: g, info, tex: texture(im), uses: 0 }; }

const GOT = new Map(); export const FLOOR = 0.36, RIM = 0.40;
const one = (id) => { let p = GOT.get(id); if (!p) { p = unpack(farKey(id) + '.rdr').then(r => { r.id = id; r.geo.rider.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.75, 0), 1.0); p.r = r; return r; }); p.catch(() => GOT.delete(id)); GOT.set(id, p); } return p; };
export const prefetch = (ids) => Promise.all([...new Set(ids)].map(id => one(id).catch(e => { console.warn('trolley rider', id, e && e.message); }))).then(() => true);
export const here = (id) => { const p = GOT.get(id); return !!(p && p.r); }, pictures = () => [...GOT.values()].filter(p => p.r).map(p => p.r.tex);
export async function warm(renderer) { for (const p of GOT.values()) if (p.r) { renderer.initTexture(p.r.tex); await breath(); } }
export function drop() { for (const p of GOT.values()) if (p.r) { p.r.geo.rider.dispose(); p.r.tex.dispose(); } GOT.clear(); }

// ---- a rider's skin: lit as anything else in the place is, moved in its first few lines
const RIDER = `
  attribute vec4 aP, aQ, aN; uniform vec4 uLean, uHead; uniform vec2 uArm; uniform vec3 uNeck; varying float vHd; vec3 tP, tN;
  mat2 tr_(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  void rider() { float s = aQ.w / 16384.0, w = abs(s), up = w * (s > 0.0 ? uArm.x : uArm.y), h = aN.w; tP = mix(aP.xyz, aQ.xyz, up) / 8192.0; tN = aN.xyz; float l = mix(aP.w / 16384.0, 1.05, up);
    if (h > 0.0) { mat2 y = tr_(uHead.x * h), x = tr_(-uHead.y * h), z = tr_(uHead.z * h); vec3 q = tP - uNeck; q.yz = x * q.yz; tN.yz = x * tN.yz; q.xy = z * q.xy; tN.xy = z * tN.xy; q.xz = y * q.xz; tN.xz = y * tN.xz; tP = q + uNeck; }
    vHd = uHead.w > 0.5 ? h : 0.0;      // (your own head, when you're looking out of it)
    tP.xz += uLean.xy * l; tP.y += uLean.z * (0.35 + 0.65 * l) - dot(uLean.xy, uLean.xy) * 0.9 * l; }`;
// (whoever's between you and the camera, right on your tail, goes to dots and then to nothing: never the back of somebody's head and no road. Off when you're looking out of your own eyes)
export const CLOSE = { value: 1 }; const near = (s) => { s.uniforms.uClose = CLOSE; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uClose;\nvoid main() { { float d = vViewPosition.z; if (d < 1.7 * uClose && d < (1.15 + 0.55 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) * uClose) discard; }'); };
function skin(r) { const U = { uLean: { value: new THREE.Vector4() }, uHead: { value: new THREE.Vector4(0, 0, 0, 0) }, uArm: { value: new THREE.Vector2() }, uNeck: { value: new THREE.Vector3(...r.info.neck) } }, m = new THREE.MeshLambertMaterial({ map: r.tex });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('void main() {', RIDER + '\nvoid main() { rider();').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = tN;').replace('#include <begin_vertex>', 'vec3 transformed = tP;'); near(s); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vHd;\nvoid main() { if (vHd > 0.02) discard;'); }; m.customProgramCacheKey = () => 'trolley rider'; m.name = 'trolley rider'; return { m, U }; }

// ---- the trolley itself. Its front's +z. The basket's floor is FLOOR up, its rim another RIM; wheels turn, the front ones find their own way, one of them never settles
function chassis() {
  const S = new Shape(), y0 = FLOOR, y1 = FLOOR + RIM, b = 0.255, t = 0.29, z0 = -0.44, z1 = 0.54, ST = 0xc3c8cf, DK = 0x82878f;
  S.paint(ST, 0, 1).run([[-t, y1, z0], [-t, y1, z1 - 0.07], [-t + 0.07, y1, z1], [t - 0.07, y1, z1], [t, y1, z1 - 0.07], [t, y1, z0]], 0.0095, 7).tube([-t, y1, z0], [t, y1, z0], 0.008, 6); S.run([[-b, y0, z0 + 0.05], [-b, y0, z1 - 0.10], [b, y0, z1 - 0.10], [b, y0, z0 + 0.05], [-b, y0, z0 + 0.05]], 0.007, 5);
  for (const s of [-1, 1]) { S.tube([s * b, y0, z0 + 0.05], [s * t, y1, z0], 0.007, 5).tube([s * b, y0, z1 - 0.10], [s * (t - 0.02), y1, z1 - 0.02], 0.007, 5).tube([s * (b + 0.017), y0 + RIM * 0.5, z0 + 0.025], [s * (b + 0.017), y0 + RIM * 0.5, z1 - 0.06], 0.0045, 4); }
  // under it: two rails, a bar across, the back legs up to the handle
  S.paint(DK, 0, 1); for (const s of [-1, 1]) { S.run([[s * 0.215, 0.125, z0 + 0.03], [s * 0.18, 0.125, z1 - 0.12], [s * 0.18, y0 - 0.01, z1 - 0.16]], 0.012, 6).run([[s * 0.215, 0.125, z0 + 0.03], [s * 0.245, y0, z0 + 0.02], [s * 0.262, y1 + 0.02, z0 - 0.035], [s * 0.262, y1 + 0.13, z0 - 0.105]], 0.012, 6); } S.tube([-0.18, 0.125, z1 - 0.12], [0.18, 0.125, z1 - 0.12], 0.012, 6).tube([-0.215, 0.125, z0 + 0.03], [0.215, 0.125, z0 + 0.03], 0.012, 6);
  // the handle (theirs: their own colour), its ends, the flap a toddler sits on
  S.paint(0xffffff, 1, 0.25).tube([-0.25, y1 + 0.135, z0 - 0.11], [0.25, y1 + 0.135, z0 - 0.11], 0.019, 10, true).box(0, y1 - 0.115, z0 - 0.004, 0.44, 0.19, 0.012); S.paint(0x20242c, 0, 0.3); for (const s of [-1, 1]) S.tube([s * 0.247, y1 + 0.135, z0 - 0.11], [s * 0.279, y1 + 0.135, z0 - 0.11], 0.023, 10, true); S.paint(0xffffff, 1, 0.25); for (const s of [-1, 1]) S.tube([s * (t - 0.045), y1, z1 - 0.045], [s * (t - 0.012), y1, z1 - 0.012], 0.022, 7, true); S.box(0, y1 - 0.06, z1 - 0.012, 0.30, 0.10, 0.014);
  // four wheels
  for (const [x, z, k] of [[-0.215, z0 + 0.06, 1], [0.215, z0 + 0.06, 1], [0.18, z1 - 0.13, 2], [-0.18, z1 - 0.13, 3]]) { const zz = k > 1 ? z - 0.035 : z; S.part(k > 1 ? k + 2 : 0, x, 0.09, z).paint(0x6d727a, 0, 0.8).tube([x, 0.13, z], [x, 0.10, z], 0.016, 7).box(x - 0.022, 0.082, zz * 0.5 + z * 0.5, 0.004, 0.055, 0.05, 'xXzZ').box(x + 0.022, 0.082, zz * 0.5 + z * 0.5, 0.004, 0.055, 0.05, 'xXzZ'); S.part(k, x, 0.058, zz).paint(0x23262b, 0, 0.15).tube([x - 0.015, 0.058, zz], [x + 0.015, 0.058, zz], 0.058, 14, true).paint(0xc9ccd2, 0, 0.6).tube([x - 0.0175, 0.058, zz], [x + 0.0175, 0.058, zz], 0.028, 8, true).paint(0x8a3a34, 0, 0.2); S.box(x, 0.058, zz, 0.037, 0.05, 0.010, 'xXyYzZ'); }
  // a pole with their flag on
  S.part(0).paint(0xe6e8ec, 0, 0.6).tube([-0.262, y1 - 0.02, z0 - 0.02], [-0.262, y1 + 0.78, z0 - 0.05], 0.005, 5); S.part(6, -0.262, y1 + 0.72, z0 - 0.05).paint(0xffffff, 1, 0); const n = 6, H = (u) => 0.085 * (1 - u) + 0.006, A = [-0.262, y1 + 0.69, z0 - 0.055]; for (const f of [1, -1]) for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, p = (w, e) => [A[0], A[1] + H(w) * e, A[2] - w * 0.34], N = [-f, 0, 0]; f > 0 ? S.quad(p(v, -1), p(u, -1), p(u, 1), p(v, 1), N) : S.quad(p(u, -1), p(v, -1), p(v, 1), p(u, 1), N); } S.part(0);
  // what's in with them: a box they're sat on (hidden by most of them), two bags of shopping at their feet
  S.paint(0xb98a56).box(0, y0 + 0.012, 0.02, 0.44, 0.016, 0.76, 'Y'); return S.geometry();
}
function cage() { const S = new Shape(), y0 = FLOOR, y1 = FLOOR + RIM, b = 0.255, t = 0.29, z0 = -0.44, z1 = 0.54, P = [], Q = (a, c, d, e, w, h) => { const i = S.P.length / 3; S.quad(a, c, d, e); P.push(0, 0, w, 0, w, h, 0, h); void i; };
  Q([-b, y0, z0 + 0.05], [-b, y0, z1 - 0.10], [-t, y1, z1 - 0.02], [-t, y1, z0], 0.9, RIM); Q([b, y0, z1 - 0.10], [b, y0, z0 + 0.05], [t, y1, z0], [t, y1, z1 - 0.02], 0.9, RIM); Q([-b, y0, z1 - 0.10], [b, y0, z1 - 0.10], [t - 0.03, y1, z1], [-t + 0.03, y1, z1], 0.54, RIM); Q([b, y0, z0 + 0.05], [-b, y0, z0 + 0.05], [-t, y1, z0], [t, y1, z0], 0.54, RIM); Q([-b, y0, z1 - 0.10], [-b, y0, z0 + 0.05], [b, y0, z0 + 0.05], [b, y0, z1 - 0.10], 0.86, 0.51);
  const g = S.geometry(false); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P), 2)); return g; }
const STEEL = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', `attribute vec2 aW; attribute vec4 aK, aM; varying float vGl; vec3 tP, tN;
    mat2 tr_(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    void moved() { tP = position; tN = normal; vGl = aW.y; float k = aK.w; if (k > 0.5) { vec3 q = tP - aK.xyz; if (k < 3.5) { mat2 r = tr_(aM.x); q.yz = r * q.yz; tN.yz = r * tN.yz; } if (k > 1.5 && k < 5.5) { mat2 y = tr_(aM.y + ((k > 2.5 && k < 3.5) || k > 4.5 ? aM.w : 0.0)); if (k < 3.5) q.z -= 0.035; q.xz = y * q.xz; if (k < 3.5) q.z += 0.035; tN.xz = y * tN.xz; }
      if (k > 5.5) { float u = -q.z, t = aM.z; q.x += sin(t * 11.0 - u * 17.0) * 0.16 * u + aM.w * 0.1 * u; q.y += cos(t * 7.0 - u * 9.0) * 0.04 * u; } tP = q + aK.xyz; } }
    void main() { moved();`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = tN;').replace('#include <begin_vertex>', 'vec3 transformed = tP;').replace('#include <color_vertex>', 'vColor = color; vColor.rgb = mix(vColor.rgb, vColor.rgb * instanceColor.rgb, aW.x);'); shiny(s); near(s); };
// (steel: a bit of the sky and a bit of the strip lights in it, whichever way it's turned. No picture of the place, no more draws)
export const shiny = (s) => { /* (paint in full sun stays its own colour: it used to bleach, and purple went pink) */ s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', '{ float hi = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), lo = min(gl_FragColor.r, min(gl_FragColor.g, gl_FragColor.b)), sat = smoothstep(0.55, 0.85, (hi - lo) / max(hi, 1e-4)); if (hi > 0.55) gl_FragColor.rgb *= mix(1.0, (0.55 + (hi - 0.55) * 0.12) / hi, sat); }\n#include <tonemapping_fragment>'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vGl;\nvoid main() {').replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition), R = (vec4(reflect(-V, normal), 0.0) * viewMatrix).xyz; float f = pow(1.0 - max(0.0, dot(normal, V)), 4.0), u = R.y; float b = 0.10 + 0.42 * smoothstep(-0.1, 0.7, u) + 0.9 * smoothstep(0.10, 0.0, abs(abs(R.x) - 0.35)) * smoothstep(0.35, 0.8, u); outgoingLight = outgoingLight * (1.0 - 0.35 * vGl) + vec3(0.92, 0.96, 1.0) * b * (0.5 + f) * vGl * 0.62; }\n#include <opaque_fragment>`); };
const WIRE = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 uv_; varying vec2 vW_;\nvoid main() { vW_ = uv_;'); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vW_;
    float wires() { vec2 g = vec2(0.052, 0.10), d = abs(fract(vW_ / g + 0.5) - 0.5) * g, w = max(fwidth(vW_), 1e-5), h = vec2(0.0026, 0.0030), a = clamp((h - d) / w + 0.5, 0.0, 1.0) * min(vec2(1.0), 2.0 * h / w); return 1.0 - (1.0 - a.x) * (1.0 - a.y); }
    void main() {`).replace('#include <map_fragment>', 'diffuseColor.a = wires(); if (diffuseColor.a < 0.02) discard;'); near(s); };
const SHADOW = [`varying vec2 vU; void main() { vU = position.xz; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }`, `varying vec2 vU; void main() { vec2 b = abs(vU) - vec2(0.17, 0.42); float d = length(max(b, 0.0)); float a = smoothstep(0.34, 0.0, d); a = a * a * 0.6; if (a < 0.01) discard; gl_FragColor = vec4(0.0, 0.0, 0.02, a); }`];

const M4 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), V1 = new THREE.Vector3(1, 1, 1), HID = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -60, 0), CC = new THREE.Color();
const max_ = Math.max;
export class Fleet {
  constructor(n) {
    this.n = n; this.hi = 0; const g = this.obj = new THREE.Group(); g.name = 'trolleys'; const im = (geo, m, name, order = 0) => { const x = new THREE.InstancedMesh(geo, m, n); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.frustumCulled = false; x.name = 'trolley ' + name; x.renderOrder = order; x.raycast = () => {}; for (let i = 0; i < n; i++) x.setMatrixAt(i, HID); g.add(x); return x; };
    const mb = new THREE.MeshLambertMaterial({ vertexColors: true }); mb.onBeforeCompile = STEEL; mb.customProgramCacheKey = () => 'trolley steel'; const cg = chassis(); this.mv = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.mv.setUsage(THREE.DynamicDrawUsage); cg.setAttribute('aM', this.mv); this.body = im(cg, mb, 'frames'); this.body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    const mw = new THREE.MeshLambertMaterial({ color: 0xd4d9e0, transparent: true, depthWrite: false, side: THREE.DoubleSide }); mw.onBeforeCompile = WIRE; mw.customProgramCacheKey = () => 'trolley wire'; const wg = cage(); wg.setAttribute('uv_', wg.attributes.uv); wg.deleteAttribute('uv'); this.wire = im(wg, mw, 'wire', 3);
    const sg = new THREE.PlaneGeometry(1.5, 2.1); sg.rotateX(-Math.PI / 2); this.shade = im(sg, new THREE.ShaderMaterial({ vertexShader: SHADOW[0], fragmentShader: SHADOW[1], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'shadows', 1); this.R = new Array(n).fill(null);
  }
  // who's in it (null: nobody) and their colour
  seat(i, id, col) { const was = this.R[i]; if (was && was.id === id) { if (col !== undefined) this.colour(i, col); return; } if (was) { was.mesh.removeFromParent(); was.mesh.material.dispose(); this.R[i] = null; } const p = id && GOT.get(id), r = p && p.r; if (!r) { if (id) { this.R[i] = null; } this.hide(i); return; }
    const { m, U } = skin(r), x = new THREE.Mesh(r.geo.rider, m); x.name = 'rider ' + id; x.matrixAutoUpdate = false; x.raycast = () => {}; this.obj.add(x); this.R[i] = { id, mesh: x, U, w: r.info.wide, lift: r.info.lift, info: r.info, on: true }; if (col !== undefined) this.colour(i, col); }
  colour(i, c) { CC.set(c); this.body.instanceColor.setXYZ(i, CC.r, CC.g, CC.b); this.body.instanceColor.needsUpdate = true; }
  hide(i) { this.body.setMatrixAt(i, HID); this.wire.setMatrixAt(i, HID); this.shade.setMatrixAt(i, HID); const r = this.R[i]; if (r) r.mesh.visible = false; }
  // h: { roll, pitch: the trolley's own tilt; side, fwd, up: how they lean, m; hy, hp, hz: their head; l, r: their arms, 0 on the rim to 1 in the air; wheel, castor, t, wonk; head: false for no head on them (it's you, looking out) }
  put(i, x, y, z, a, h) { this.hi = max_(this.hi, i + 1); const r = this.R[i], w = r ? r.w : 1; E.set(h.pitch || 0, a, h.roll || 0); Q.setFromEuler(E); M4.compose(V.set(x, y, z), Q, V1); if (r) { r.mesh.visible = r.on; if (r.on) { M2.makeTranslation(0, FLOOR + 0.02 + (h.hop || 0), 0); r.mesh.matrix.multiplyMatrices(M4, M2); r.mesh.matrixWorldNeedsUpdate = true; const U = r.U; U.uLean.value.set(h.side || 0, h.fwd || 0, h.up || 0, 0); U.uHead.value.x = h.hy || 0; U.uHead.value.y = h.hp || 0; U.uHead.value.z = h.hz || 0; U.uArm.value.set(h.l || 0, h.r || 0); } }
    M2.makeScale(w, 1, 1); M4.multiply(M2); this.body.setMatrixAt(i, M4); this.wire.setMatrixAt(i, M4); this.mv.setXYZW(i, h.wheel || 0, h.castor || 0, h.t || 0, h.wonk || 0); M4.makeRotationY(a); M4.setPosition(x, (h.ground === undefined ? y : h.ground) + 0.014, z); this.shade.setMatrixAt(i, M4); }
  // (only as many as were put somewhere this time: twenty trolleys were drawn for eight people)
  done() { this.body.count = this.wire.count = this.shade.count = this.hi; this.hi = 0; this.body.instanceMatrix.needsUpdate = this.wire.instanceMatrix.needsUpdate = this.shade.instanceMatrix.needsUpdate = this.mv.needsUpdate = true; }
  dispose() { for (const r of this.R) if (r) { r.mesh.removeFromParent(); r.mesh.material.dispose(); } for (const m of [this.body, this.wire, this.shade]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } this.obj.removeFromParent(); this.R.fill(null); }
}
export const lean = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-dt * k)); void sin; void cos; void min; void max;
