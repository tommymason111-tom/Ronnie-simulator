// WHAT DYLAN GETS HIS HANDS ON IN HIS WORKSHOP (js/dingers/dylan.js): each thing one shape with its colours in its corners and its words and prints off one small picture they all share, so each is one
// draw and they're all the one shader. In metres for somebody 1.68 tall, its hold point at 0 (or said).
//   mug     claret, two sky blue bands, crossed hammers. Handle +x                    held by it (js/grips.js 'mug')
//   rag     a roll of oily cloth along y, 4 cm across, its tail hanging: .userData.hang(down)   thumb and fingers round the top of it
//   spanner 62 cm of it, ring end at the bottom, jaw at the top (+y)                  a fist round the neck
//   board   his clipboard: the sheet faces +z, up +y; pen: its nib at -z
//   tin     OOMPA ORANGE; nozzle at the top, out of +z. mist: what comes out of it, along +z
//   ratchet its head at the top (+y), the socket out of +z                            a fist round the handle
//   wheel   a sports car's steering wheel, r 0.165, its face to +z                    a hand each side
//   tyre    stood up on the floor (0 is where it touches), its face to +z
//   bubble  a soap bubble, r 0.042; drops: what's left of it, 12 of them
// Two looks: DULL and SHINY (js/dingers/props.js looks()), and one see-through one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { defineGrip } from '../grips.js';

export const CLARET = 0x7a1f3a, SKY = 0x4db4e6, OOMPA = 0xff7a1a, CREAM = 0xf5ecd6;
const STEEL = 0xaab2bc, DARK = 0x23252a, OIL = 0x2b2620, PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the picture they share, 512 by 256. A name: where it is (x, y, w, h), in dots
const AT = { white: [500, 0, 12, 12], mug: [0, 0, 320, 96], tin: [0, 100, 320, 116], sheet: [324, 16, 176, 240] };
const hammers = (g, x, y, s, c) => { for (const m of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(m * 0.72); g.fillStyle = c; g.fillRect(-s * 0.055, -s * 0.36, s * 0.11, s * 0.86); g.beginPath(); g.moveTo(-s * 0.26, -s * 0.5); g.lineTo(s * 0.2, -s * 0.5); g.quadraticCurveTo(s * 0.32, -s * 0.44, s * 0.32, -s * 0.27); g.lineTo(-s * 0.26, -s * 0.3); g.closePath(); g.fill(); g.restore(); } };
const word = (g, t, x, y, w, size, c, f = '"Archivo Black", "Arial Black", sans-serif', al = 'center') => { g.font = `${size}px ${f}`; const m = g.measureText(t).width; if (m > w) g.font = `${size * w / m}px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
function draw(g) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256);
  { const [x, y, w, h] = AT.mug; g.fillStyle = '#7a1f3a'; g.fillRect(x, y, w, h); g.fillStyle = '#4db4e6'; g.fillRect(x, y + h * 0.1, w, h * 0.1); g.fillRect(x, y + h * 0.8, w, h * 0.1); for (const u of [0.25, 0.75]) hammers(g, x + w * u, y + h * 0.5, h * 0.5, '#f5ecd6'); }
  { const [x, y, w, h] = AT.tin; g.fillStyle = '#ff7a1a'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.fillRect(x, y + h * 0.28, w, h * 0.44); g.fillStyle = '#7a1f3a'; g.fillRect(x, y + h * 0.9, w, h * 0.1);
    for (const u of [0.25, 0.75]) { word(g, 'OOMPA', x + w * u, y + h * 0.42, w * 0.42, 30, '#ff5a00'); word(g, 'ORANGE', x + w * u, y + h * 0.61, w * 0.42, 22, '#1b2140'); word(g, 'TESTED ON STAFF', x + w * u, y + h * 0.8, w * 0.42, 13, '#fff'); } }
  { const [x, y, w, h] = AT.sheet; g.fillStyle = '#fdfbf2'; g.fillRect(x, y, w, h); g.fillStyle = '#7a1f3a'; g.fillRect(x, y, w, 34); word(g, 'JOB SHEET', x + w / 2, y + 18, w - 20, 21, '#fff');
    const hand = '"Patrick Hand", "Comic Sans MS", cursive', L = ['WASH IT', 'NEW EXHAUST', 'FIND THE NOISE', 'IS IT THE NOISE?', 'KETTLE ON'];
    L.forEach((t, i) => { const q = y + 60 + i * 34; g.strokeStyle = '#8a8f9c'; g.lineWidth = 2; g.strokeRect(x + 14, q - 9, 17, 17); word(g, t, x + 40, q, w - 52, 21, '#26345e', hand, 'left'); g.fillStyle = 'rgba(38,52,94,.18)'; g.fillRect(x + 12, q + 15, w - 24, 1.5); if (i < 3) { g.strokeStyle = '#1d8a46'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 15, q - 1); g.lineTo(x + 21, q + 7); g.lineTo(x + 34, q - 12); g.stroke(); } }); }
}
let LOOK = null;      // (the picture and the three looks: one lot for as long as somebody's got them, each make() says when it's done with them)
export function looks() {
  if (LOOK) { LOOK.n++; return LOOK; }
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; draw(c.getContext('2d'));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.name = "dylan's things"; map.userData.keep = true;
  const m = (o) => new THREE.MeshPhongMaterial({ map, vertexColors: true, ...o });
  LOOK = { n: 1, map, canvas: c, dull: m({ shininess: 12, specular: 0x222222 }), shiny: m({ shininess: 70, specular: 0x9aa2ae, emissive: 0x1a1c20 }), cloth: m({ shininess: 4, specular: 0x111111, side: THREE.DoubleSide }),
    air: new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, depthWrite: false, shininess: 90, specular: 0xffffff }) };
  LOOK.done = () => { if (--LOOK.n > 0) return; const L = LOOK; LOOK = null; for (const k of ['dull', 'shiny', 'cloth', 'air']) L[k].dispose(); L.map.dispose(); c.width = c.height = 0; };
  return LOOK;
}

// ---------------------------------------------------------------- shapes: bits put together into one
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color();
// a bit of a thing: its colour, where it is, how it's turned, and which corner of the picture's on it (uv: [name, how many times round, from]) or none of it
function bit(g, c, at = [0, 0, 0], rot = [0, 0, 0], uv = null) {
  const n = g.attributes.position.count, C = new Float32Array(n * 3), U = g.attributes.uv; _c.set(c); for (let i = 0; i < n; i++) { C[i * 3] = _c.r; C[i * 3 + 1] = _c.g; C[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const [x, y, w, h] = AT[uv || 'white']; for (let i = 0; i < n; i++) { const u = uv ? U.getX(i) : 0.5, v = uv ? U.getY(i) : 0.5; U.setXY(i, (x + Math.min(0.998, Math.max(0.002, u)) * w) / 512, 1 - (y + (1 - v) * h) / 256); }
  g.applyMatrix4(_m.makeRotationFromEuler(new THREE.Euler(...rot))); g.translate(...at); return g;
}
const all = (L) => { const g = mergeGeometries(L.map(x => (x.index ? x : x)), false); for (const x of L) x.dispose(); return g; };
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const cyl = (r, h, n = 16, r2 = r, open = false) => new THREE.CylinderGeometry(r2, r, h, n, 1, open), tor = (R, r, m = 8, n = 24, a = PI * 2) => new THREE.TorusGeometry(R, r, m, n, a);
// (a flat shape with thickness and its edges taken off)
const plate = (s, d, b = 0.002, seg = 8) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, -(d - 2 * b) / 2); return indexed(g); };
const indexed = (g) => { const n = g.attributes.position.count, I = new Uint16Array(n); for (let i = 0; i < n; i++) I[i] = i; g.setIndex(new THREE.BufferAttribute(I, 1)); return g; };
const box = (w, h, d, r = 0.003) => { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); return plate(s, d, Math.min(r, d / 2.05), 2); };

const MAKE = {
  mug() {
    const R = 0.041, H = 0.094, side = new THREE.CylinderGeometry(R, R * 0.97, H - 0.008, 32, 1, true).rotateY(PI / 2);
    return all([bit(side, 0xffffff, [0, 0, 0], [0, 0, 0], 'mug'),      // (turned, so the hammers are on its front and its back)
      bit(lathe([[0, -H / 2], [R * 0.86, -H / 2], [R * 0.97, -H / 2 + 0.004]], 32), CLARET), bit(lathe([[R, H / 2 - 0.004], [R - 0.0006, H / 2 - 0.0012], [R - 0.0022, H / 2], [R - 0.0038, H / 2 - 0.0012], [R - 0.0044, H / 2 - 0.004], [R - 0.0046, 0.02]], 32), CREAM),
      bit(new THREE.CircleGeometry(R - 0.004, 28).rotateX(-PI / 2), 0x9a5a28, [0, H / 2 - 0.014, 0]),
      bit(tor(0.0265, 0.0058, 10, 18, PI * 1.12).rotateZ(-PI * 0.56), CLARET, [R - 0.003, 0, 0], [0, 0, 0])]);
  },
  spanner() {      // (shaft, ring end down, jaw up, turned a little as they are)
    const sh = new THREE.Shape(), w = 0.0125; sh.moveTo(-w, -0.23); sh.lineTo(w, -0.23); sh.lineTo(w * 0.92, 0.23); sh.lineTo(-w * 0.92, 0.23); sh.closePath();
    const ring = new THREE.Shape(); ring.absarc(0, 0, 0.041, 0, PI * 2, false); const h = new THREE.Path(); for (let i = 0; i <= 12; i++) { const a = -i * PI / 6, r = i % 2 ? 0.0235 : 0.0265; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ring.holes.push(h);
    const jaw = new THREE.Shape(), J = 0.05, t = 0.021, a0 = Math.asin(t / J); jaw.moveTo(t, J * Math.cos(a0)); jaw.absarc(0, 0, J, PI / 2 - a0, -PI * 1.5 + a0, true); jaw.lineTo(-t, 0.004); jaw.lineTo(-t * 0.5, -0.0145); jaw.lineTo(t * 0.5, -0.0145); jaw.lineTo(t, 0.004); jaw.closePath();
    return all([bit(plate(sh, 0.0105, 0.0034, 4), STEEL), bit(plate(ring, 0.017, 0.0026, 20), 0xb6bec8, [0, -0.262, 0]), bit(plate(jaw, 0.0165, 0.0026, 18), 0xb6bec8, [0, 0.27, 0], [0, 0, -0.26]), bit(box(0.011, 0.13, 0.0015, 0.0006), 0x7d858f, [0, 0, 0.0052]), bit(box(0.011, 0.13, 0.0015, 0.0006), 0x7d858f, [0, 0, -0.0052])]);
  },
  board() {      // (0 is the middle of its near side edge, low down: where a hand has it. The sheet in front)
    return all([bit(box(0.225, 0.315, 0.006, 0.002), 0xb98246, [0, 0.06, 0]), bit(new THREE.PlaneGeometry(0.2, 0.272), 0xffffff, [0, 0.048, 0.0037], [0, 0, 0], 'sheet'),
      bit(box(0.11, 0.022, 0.013, 0.003), 0xb6bec8, [0, 0.2, 0.0075]), bit(cyl(0.006, 0.075, 10).rotateZ(PI / 2), 0x8d959f, [0, 0.213, 0.011])]);
  },
  pen() { return all([bit(cyl(0.0044, 0.105, 10).rotateX(PI / 2), SKY, [0, 0, 0.03]), bit(cyl(0.0012, 0.018, 8, 0.0043).rotateX(PI / 2), 0xe8e2d0, [0, 0, -0.0315]), bit(cyl(0.0047, 0.02, 10).rotateX(PI / 2), CLARET, [0, 0, 0.09])]); },
  tin() {      // (the can's middle at 0; the nozzle 0.115 up)
    const R = 0.0325, H = 0.165, g = [bit(new THREE.CylinderGeometry(R, R, H, 28, 1, true), 0xffffff, [0, 0, 0], [0, 0, 0], 'tin'), bit(lathe([[0, -H / 2 + 0.004], [R * 0.8, -H / 2 + 0.003], [R * 0.94, -H / 2 - 0.0015], [R + 0.0008, -H / 2]], 28), STEEL),
      bit(lathe([[R + 0.0008, H / 2 - 0.001], [R + 0.0008, H / 2 + 0.0015], [R * 0.9, H / 2 + 0.006], [R * 0.62, H / 2 + 0.013], [R * 0.45, H / 2 + 0.0165], [0, H / 2 + 0.0165]], 28), STEEL), bit(cyl(0.0085, 0.017, 16, 0.0078), 0xf4f0e6, [0, H / 2 + 0.024, 0]), bit(cyl(0.0016, 0.003, 8).rotateX(PI / 2), DARK, [0, H / 2 + 0.027, 0.0085])]; return all(g);
  },
  ratchet() {
    return all([bit(lathe([[0, -0.1], [0.011, -0.099], [0.0142, -0.092], [0.0132, -0.06], [0.0142, -0.03], [0.0128, 0.002], [0.0098, 0.01]], 18), CLARET), bit(cyl(0.0078, 0.1, 12), STEEL, [0, 0.055, 0]), bit(cyl(0.0205, 0.02, 24).rotateX(PI / 2), 0xb6bec8, [0, 0.118, 0]), bit(cyl(0.0112, 0.05, 16).rotateX(PI / 2), 0x8d959f, [0, 0.118, 0.034]), bit(cyl(0.008, 0.002, 6).rotateX(PI / 2), DARK, [0, 0.118, 0.0596]),
      ...[-0.082, -0.05, -0.02].map(y => bit(tor(0.0138, 0.0009, 5, 18).rotateX(PI / 2), 0x55142a, [0, y, 0]))]);
  },
  wheel() {
    const R = 0.165, L = [bit(tor(R, 0.0135, 12, 44), 0x5a2f16), bit(tor(R, 0.0137, 6, 12, 0.24).rotateZ(PI / 2 - 0.12), CREAM), bit(cyl(0.036, 0.02, 24).rotateX(PI / 2), 0x8d959f, [0, 0, -0.018]), bit(cyl(0.026, 0.008, 24, 0.024).rotateX(PI / 2), CLARET, [0, 0, -0.006])];
    for (const a of [PI / 2 * 3, PI / 6 * 0 + 0.12, PI - 0.12]) { const s = box(R - 0.028, 0.026, 0.004, 0.0015); L.push(bit(s, STEEL, [Math.cos(a) * (R + 0.028) / 2, Math.sin(a) * (R + 0.028) / 2, -0.011], [0, 0, a])); }
    for (let i = 0; i < 6; i++) L.push(bit(cyl(0.0032, 0.004, 6).rotateX(PI / 2), STEEL, [Math.cos(i * PI / 3) * 0.031, Math.sin(i * PI / 3) * 0.031, -0.0065])); return all(L);
  },
  tyre() {
    const R = 0.235, W = 0.075, y = R, L = [bit(lathe([[0.142, -W * 0.72], [0.155, -W * 0.93], [0.19, -W * 1.02], [0.218, -W * 0.92], [0.231, -W * 0.74], [R, -W * 0.5], [R, W * 0.5], [0.231, W * 0.74], [0.218, W * 0.92], [0.19, W * 1.02], [0.155, W * 0.93], [0.142, W * 0.72]], 36).rotateX(PI / 2), 0x26272b, [0, y, 0])];
    for (const s of [-1, 1]) L.push(bit(tor(0.183, 0.0022, 5, 36), 0xe9e4d4, [0, y, s * W * 1.02]));      // (a white line round the wall)
    for (let i = 0; i < 26; i++) for (const s of [-1, 0, 1]) { const a = (i + (s ? 0.5 : 0)) * PI * 2 / 26; L.push(bit(box(0.034, 0.014, s ? 0.034 : 0.026, 0.002), 0x1b1c20, [Math.cos(a) * (R - 0.0022), y + Math.sin(a) * (R - 0.0022), s * W * 0.42], [0, 0, a + PI / 2])); }
    L.push(bit(lathe([[0.143, -W * 0.7], [0.132, -W * 0.5], [0.128, 0], [0.132, W * 0.5], [0.143, W * 0.7]], 32).rotateX(PI / 2), 0x9aa2ac, [0, y, 0]), bit(cyl(0.129, 0.012, 32).rotateX(PI / 2), 0xb9c0c9, [0, y, 0.018]), bit(cyl(0.04, 0.05, 20, 0.034).rotateX(PI / 2), CLARET, [0, y, 0.03]));
    for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * 0.4; L.push(bit(cyl(0.03, 0.004, 18).rotateX(PI / 2), 0x2c2e34, [Math.cos(a) * 0.082, y + Math.sin(a) * 0.082, 0.0235]), bit(cyl(0.006, 0.012, 6).rotateX(PI / 2), STEEL, [Math.cos(a + 0.63) * 0.052, y + Math.sin(a + 0.63) * 0.052, 0.028])); } return all(L);
  },
  // (see-through: how see-through's in the colours' fourth number)
  bubble() { const g = new THREE.IcosahedronGeometry(0.042, 5), P = g.attributes.position, n = P.count, C = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const z = P.getZ(i) / 0.042, x = P.getX(i) / 0.042, y = P.getY(i) / 0.042, rim = Math.pow(1 - Math.abs(z), 2.2), h = 0.5 + 0.5 * Math.sin(y * 5 + x * 3); _c.setHSL(0.52 + 0.4 * h, 0.75, 0.72); C.set([_c.r, _c.g, _c.b, 0.1 + 0.75 * rim], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.deleteAttribute('uv'); return g; },
  drops() { const L = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 12), g = new THREE.IcosahedronGeometry(0.0038 + 0.0018 * (i % 3), 1); g.deleteAttribute('uv'); g.translate(Math.sin(b) * Math.cos(a) * 0.042, Math.cos(b) * 0.042, Math.sin(b) * Math.sin(a) * 0.042); const n = g.attributes.position.count, C = new Float32Array(n * 4); _c.setHSL(0.55 + (i % 4) * 0.08, 0.7, 0.85); for (let k = 0; k < n; k++) C.set([_c.r, _c.g, _c.b, 0.9], k * 4); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); L.push(g); } return all(L); },
  mist() {      // (a plume, 0.42 long, thinning out: three sheets round the middle of it)
    const L = []; for (let s = 0; s < 4; s++) { const g = new THREE.CylinderGeometry(0.105, 0.004, 0.42, 10, 6, true); g.deleteAttribute('uv'); const P = g.attributes.position, n = P.count, C = new Float32Array(n * 4), k = 1 - s * 0.24; for (let i = 0; i < n; i++) { const v = P.getY(i) / 0.42 + 0.5; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); _c.set(OOMPA); C.set([_c.r, _c.g, _c.b, 0.34 * Math.pow(1 - v, 1.1)], i * 4); } g.translate(0, 0.21, 0); g.rotateX(PI / 2); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.computeVertexNormals(); L.push(g); } return all(L);
  },
};
const HOW = { mug: 'shiny', spanner: 'shiny', board: 'dull', pen: 'shiny', tin: 'shiny', ratchet: 'shiny', wheel: 'shiny', tyre: 'dull', bubble: 'air', drops: 'air', mist: 'air' };

// THE RAG: a roll of it in his fist, and two corners hanging that swing after his hand. Its points are worked out again each frame it's out (240 of them)
const RN = 20, RM = 11;      // (round, along)
function rag() {
  const g = new THREE.PlaneGeometry(1, 1, RN, RM), n = g.attributes.position.count, C = new Float32Array(n * 3), U = g.attributes.uv, a = new THREE.Color(0xb9a98c), b = new THREE.Color(OIL), [x, y] = AT.white;
  for (let i = 0; i < n; i++) { const u = U.getX(i), v = U.getY(i), s = Math.max(0, Math.sin(u * 17 + v * 9) * Math.sin(v * 13 - u * 5 + 1)) + (v > 0.9 ? 0.15 : 0); _c.copy(a).lerp(b, Math.min(0.85, s * 1.1)); const hem = Math.abs(v - 0.03) < 0.05 ? 1 : 0; if (hem) _c.lerp(new THREE.Color(CLARET), 0.75); C.set([_c.r, _c.g, _c.b], i * 3); U.setXY(i, (x + 6) / 512, 1 - (y + 6) / 256); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const P = g.attributes.position, uv0 = Array.from({ length: n }, (_, i) => [(i % (RN + 1)) / RN, 1 - Math.floor(i / (RN + 1)) / RM]);
  // (v 1: the top of the roll .. 0: the hem. d: the way the tail falls, in the rag's own frame)
  const c = V(0, 0, 0), t = V(0, -1, 0), e1 = V(1, 0, 0), e2 = V(0, 0, 1), rows = Array.from({ length: RM + 1 }, () => [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]);
  const hang = (d) => { c.set(0, -0.034, 0); let was = 0; for (let j = RM; j >= 0; j--) { const v = j / RM, k = Math.max(0, (0.55 - v) / 0.55), w = rows[j]; if (k > 0) { t.set(0, -1, 0).lerp(d, Math.min(1, k * 2.4)).normalize(); c.addScaledVector(t, (k - was) * 0.155); was = k; } else t.set(0, -1, 0);
      e1.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); e2.crossVectors(e1, t); w[0].copy(k > 0 ? c : e1.set(0, -0.034 + (v - 0.55) / 0.45 * 0.078, 0)); if (!(k > 0)) e1.set(1, 0, 0); w[1].copy(e1); w[2].copy(e2); }
    for (let i = 0; i < n; i++) { const u = uv0[i][0], v = uv0[i][1], th = u * PI * 2, k = Math.max(0, (0.55 - v) / 0.55), f = Math.sin(th * 3 + v * 4) * 0.5 + Math.sin(th * 5 - v * 3) * 0.3, w = rows[Math.round(v * RM)], r = 0.0185 + 0.0025 * f + (v > 0.93 ? -0.006 : 0) + k * (0.028 + 0.028 * f), x = Math.cos(th) * r * (1 + 0.5 * k), z = Math.sin(th) * r * (1 - 0.35 * k), hem = k * k * 0.035 * Math.cos(th * 2 + 0.6);
      P.setXYZ(i, w[0].x + w[1].x * x + w[2].x * z, w[0].y + w[1].y * x + w[2].y * z + (k > 0 ? d.y * hem : 0), w[0].z + w[1].z * x + w[2].z * z); }
    P.needsUpdate = true; g.computeVertexNormals(); }; hang(t.clone()); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.8; return { g, hang };
}

// one of them, in a group of its own (js/idles/kit.js has the size of what's in it: .userData.in)
export function thing(name, L) {
  const o = new THREE.Group(); let m; if (name === 'rag') { const R = rag(); m = new THREE.Mesh(R.g, L.cloth); o.userData.hang = R.hang; } else m = new THREE.Mesh(MAKE[name](), L[HOW[name]]);
  m.name = name; o.add(m); o.userData.in = m; o.name = name; o.visible = false; return o;
}
// (where the picture's hammers and labels are: a lathe's seam is at +x or +z. Turned here once, not in every act)
export const THINGS = ['rag', 'mug', 'spanner', 'board', 'pen', 'tin', 'mist', 'ratchet', 'wheel', 'tyre', 'bubble', 'drops'];

// ---------------------------------------------------------------- how he holds them (js/grips.js says what each word means)
defineGrip('dd_rag', 'wrap', { abs: [0, 0, 0], m1: ['+y', 'w'], m2: ['+x', '-n'], spread: [0, 0, 1, 2] });
defineGrip('dd_ragpinch', 'pinch', { pf: [1, 2], pre: [30, 35, 14], face: '+x', into: '-y', abs: [0, 0.03, 0], depth: 0.004 });
defineGrip('dd_neck', 'wrap', { abs: [0, 0.15, 0], m1: ['+y', 'w'], m2: ['+x', '-n'], spread: [0, 1, 2, 3] });      // (a guitar's neck: its underside in his palm, its flat out to you)
defineGrip('dd_board', 'pinch', { pf: [1, 2, 3, 4], pre: [18, 20, 8], face: '-z', into: '+x', abs: [-0.1125, 0.0, 0], depth: 0.045, spread: [0, 0, 2, 4] });      // (by its side, the left one as he reads it: the thumb on the sheet, his fingers behind)
defineGrip('dd_pen', 'pinch', { pf: [1, 2], pre: [40, 45, 18], face: '+y', into: '+z', abs: [0, 0, 0], depth: 0, dig: ['pinch', 'pinch', 'pinch', 'loose', 'loose'] });
defineGrip('dd_tin', 'wrap', { abs: [0, 0.04, 0], m1: ['+y', 'w'], m2: ['-x', '-n'], dig: ['wrap', 'trigger', 'close', 'close', 'close'], spread: [0, 0, 1, 2] });      // (his first finger over the top of it)
defineGrip('dd_ratchet', 'wrap', { abs: [0, -0.045, 0], m1: ['+y', 'w'], m2: ['+x', '-n'] });
defineGrip('dd_rimL', 'wrap', { abs: [0.165, 0, 0], m1: ['+y', 'w'], m2: ['+x', '-n'] });      // (his left hand on the wheel's side at his left, +x: the rim's outside in his palm)
defineGrip('dd_rimR', 'wrap', { abs: [-0.165, 0, 0], m1: ['+y', 'w'], m2: ['-x', '-n'] });
