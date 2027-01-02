// WHAT'S BEEN DONE TO A CAR IN DYLAN'S DINGERS, put on it (the list of it all: js/dingers/parts.js). A car's file has its body and, if it's one that's been made for it, the bits that come off ('x_rims', 'x_tyres',
// 'x_seats', 'x_steering', 'x_topper', 'x_spoiler'), and 'x_fine', what's only drawn close to. The bits that go on are all in one file, assets/salad/mods.car (tools/salad/mods.mjs), got the first time anybody has one on.
// Each bit's made twice: one for a match, and '_hi', for close to, in a file of its own that a match never asks for (mods.hi.car; a car's own are in <id>.hi.car). fine: that file's head, or nothing in a match. Whatever's on it, it's one shape and one draw, put together here once.
//   K: a kit worked out (parts.js kitted): { rims, tyres, seats, steering, spoiler, topper: an id, or nothing for the car's own; paint [r,g,b,finish], inside [r,g,b], neon [r,g,b,mode: 0.25 is its side's colour, from the same strips], stick [top, sides, back], plate }
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { load, open, bytes, ready } from './packed.js';
import { MADE } from './made.js';
import { STICKERS, SHEET, cellOf } from '../dingers/stickers.js';

const KEYS = ['position', 'aN', 'aC', 'aM', 'aU'], TYPE = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array }, WIDE = { position: 4, aN: 4, aC: 4, aM: 4, aU: 2 }, S = 8192, { round, sin, cos, PI, max, min } = Math;
// one of a file's shapes as plain numbers
function raw(h, name) { const d = h.meshes[name]; if (!d) return null; if (d.raw) return d.raw; const I = new Uint8Array(d.i[0] * 2); MeshoptDecoder.decodeIndexBuffer(I, d.i[0], 2, bytes(h, [d.i[1], d.i[2]])); const o = { n: d.n, i: new Uint16Array(I.buffer) }; if (d.f) { const J = new Uint8Array(d.f[0] * 2); MeshoptDecoder.decodeIndexBuffer(J, d.f[0], 2, bytes(h, [d.f[1], d.f[2]])); o.f = new Uint16Array(J.buffer); }
  for (const k of KEYS) { const [t, c, , from, l] = d.a[k], st = TYPE[t].BYTES_PER_ELEMENT * c, V = new Uint8Array(d.n * st); MeshoptDecoder.decodeVertexBuffer(V, d.n, st, bytes(h, [from, l])); o[k] = new TYPE[t](V.buffer); } return o; }

// ---- the file of bits
let M = null, mods = null, M2 = null, mods2 = null; export const got = () => !!M;
export const fetchMods = () => mods || (mods = Promise.all([load('mods.car', MADE.mods || 0), ready()]).then(([b]) => { const h = open(b); for (const k in h.meshes) h.meshes[k].raw = raw(h, k); h.buf = null; M = h; return h; }).catch(e => { mods = null; throw e; }));
// (the same, rounder, for close to. Not there: the match's do)
export const fetchClose = () => mods2 || (mods2 = Promise.all([load('mods.hi.car', MADE.mods_hi || 0), ready()]).then(([b]) => { const h = open(b); for (const k in h.meshes) h.meshes[k].raw = raw(h, k); h.buf = null; M2 = h; return h; }).catch(e => { mods2 = null; console.warn('salad parts, close to', e && e.message); }));
export const tyreOf = (id) => M.info.tyres[id];
export const PARTS = ['rims', 'tyres', 'seats', 'steering', 'spoiler', 'topper'], needs = (K) => !!K && (PARTS.some(p => K[p]) || !!K.neon);
export const modsFile = () => './assets/salad/mods.car?v=' + (MADE.mods || 0);

// a shape laid into the one being put together. f: where each corner goes (p, n changed in place); part: which part of the car it is now (js/salad/cars.js VERT), if it isn't what it was
const P = [0, 0, 0], N = [0, 0, 0];
function lay(D, q, f, part = -1, fits = false) { const a = D.at; for (let j = 0; j < q.n; j++) { const o = (a + j) * 4, e = j * 4; if (f) { for (let k = 0; k < 3; k++) { P[k] = q.position[e + k] / S; N[k] = q.aN[e + k]; } f(P, N, q.aN[e + 3] / 127); const l = Math.hypot(N[0], N[1], N[2]) || 1; for (let k = 0; k < 3; k++) { D.position[o + k] = round(P[k] * S); D.aN[o + k] = round(N[k] / l * 127); } D.aN[o + 3] = fits && q.aN[e + 3] < 0 ? 127 : q.aN[e + 3]; } else for (let k = 0; k < 4; k++) { D.position[o + k] = q.position[e + k]; D.aN[o + k] = q.aN[e + k]; }
    for (let k = 0; k < 4; k++) { D.aC[o + k] = q.aC[e + k]; D.aM[o + k] = q.aM[e + k]; } if (part >= 0) D.aM[o + 3] = part * 4 + (q.aM[e + 3] & 3); D.aU[(a + j) * 2] = q.aU[j * 2]; D.aU[(a + j) * 2 + 1] = q.aU[j * 2 + 1]; } for (let j = 0; j < q.i.length; j++) D.i[D.im + j] = q.i[j] + a; D.at += q.n; D.im += q.i.length; }
const moved = (x, y, z, k = 1) => (p) => { p[0] = p[0] * k + x; p[1] = p[1] * k + y; p[2] = p[2] * k + z; };

// (something that's made to fit: a corner's fourth number, under nothing, is how much it goes with the shape of the car there, and the rest of it stays as it's made. F: how high the car is, all over the back of it, and
// the edge its boot turns down at (tools/salad/mould.mjs). lip: it's made round that edge, 0 on it)
const at2 = (F, x, z) => { const [x0, dx, nx] = F.x, [z0, dz, nz] = F.z, u = max(0, min(nx - 1.001, (x - x0) / dx)), v = max(0, min(nz - 1.001, (z - z0) / dz)), i = u | 0, j = v | 0, a = u - i, b = v - j, h = F.h, k = j * nx + i; return ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + nx] * (1 - a) + h[k + nx + 1] * a) * b) / 2000; };
// (a car that's been felt by hand, tools/salad/refit.mjs, has a small close map under each: fit's the wings', fits.duck the ducktail's, fits.topper the aerial's)
const mapOf = (I, g, id) => (I.fits && (g === 'rack' ? I.fits.rack : g === 'topper' ? I.fits.topper : id === 'duck' ? I.fits.duck : null)) || I.fit;
const sat = (F, [x, y, z, a = 1], lip) => { if (!F) return moved(x, y, z, a); const [x0, dx, nx] = F.x; return (p, n, w) => { const k = max(0, -w), X = p[0] * a * (lip && F.duck || 1) + x; let Z = p[2] * a + z, Y = y; if (lip) { const u = max(0, min(nx - 1.001, (X - x0) / dx)), i = u | 0, f = u - i, q = (c) => (F.lip[i * 2 + c] * (1 - f) + F.lip[i * 2 + 2 + c] * f) / 2000; Z = p[2] * a + q(1); Y = q(0); const e = (i < nx - 1 ? F.lip[i * 2 + 3] - F.lip[i * 2 + 1] : 0) / 2000 / dx; n[0] -= n[2] * e; } if (k > 0) { const h = at2(F, X, Z), e = 0.012; Y += (h - Y) * k; n[0] -= n[1] * k * (at2(F, X + e, Z) - at2(F, X - e, Z)) / (2 * e); n[2] -= n[1] * k * (at2(F, X, Z + e) - at2(F, X, Z - e)) / (2 * e); } p[0] = X; p[1] = p[1] * a + Y; p[2] = Z; }; };

// the body of a car with K on it, as a THREE geometry. fine: with what's only for close to
export function build(head, K, fine = false) {
  const I = head.info || {}, A = I.at || {}, L = [], own = (g) => { const q = (fine && raw(fine, 'x_' + g + '_hi')) || raw(head, 'x_' + g) || (fine && raw(fine, 'x_' + g)); if (q) L.push([q]); }, mod = (n) => { const m = M && M.meshes, q = fine && M2 && M2.meshes[n + '_hi'] || m && m[n]; return q ? q.raw : null; }, W = I.wheels || []; K = K || {};
  L.push([raw(head, 'body')]); for (const g of ['hull', 'layers', 'seeds', 'driver']) own(g); if (fine) own('fine');
  const rim = K.rims && !I.rod && mod('rim_' + K.rims), tyre = K.tyres && !I.rod && mod('tyre_' + K.tyres), info = (M && M.info) || {}, T = tyre ? info.tyres[K.tyres] : I.tyre || { ri: 0.66, w: 1 };
  if (!rim) own('rims'); if (!tyre) own('tyres');
  // (a wheel's made once, its rim 1 across the half and facing +x: the other side's is the same one turned round)
  const wheels = (q, r) => W.slice(0, 4).forEach((w, k) => { const s = w[0] < 0 ? -1 : 1, R = Math.abs(w[3]), h = (I.wide ? I.wide[k] : 0.07) * (r ? T.w || 1 : T.w || 1), kr = r ? R * T.ri : R; L.push([q, (p, n) => { p[0] = s * p[0] * h + w[0]; p[1] = p[1] * kr + w[1]; p[2] = s * p[2] * kr + w[2]; n[0] *= s / h; n[1] /= kr; n[2] *= s / kr; }, k + 1]); });
  if (rim) wheels(rim, true); if (tyre) wheels(tyre, false);
  own('exhaust'); for (const g of ['seats', 'steering']) { const q = K[g] && A[g] && mod(g + '_' + K[g]); if (!q) { own(g); continue; } const [x, y, z, a = 1, b = 0] = A[g]; if (g === 'steering') { const c = cos(b), s = sin(b); L.push([q, (p, n) => { const u = p[1] * a, v = p[2] * a; p[0] = p[0] * a + x; p[1] = c * u - s * v + y; p[2] = s * u + c * v + z; const m = n[1], o = n[2]; n[1] = c * m - s * o; n[2] = s * m + c * o; }, 13]); } else L.push([q, moved(x, y, z, a)]); }
  { const R = K.spoiler && A.rack && mod('spoiler_' + K.spoiler) && mod('rack'); if (R) L.push([R, sat(I.fits && I.fits.rack, A.rack), -1, true]); }      // (nowhere flat for a spoiler: it's on a rack)
  for (const g of ['spoiler', 'topper']) { const q = A[g] && (K[g] ? mod(g + '_' + K[g]) : null); if (q) L.push([q, sat(mapOf(I, g, K[g]), A[g], g === 'spoiler' && K[g] === 'duck'), -1, true]); else own(g); } if (K.neon && mod('neon')) L.push([mod('neon')]);
  return put(L); }
// (one of them on a car, as plain numbers, for tests/carfit.test.mjs: where each corner is, and which are its feet)
export function fitting(head, g, id) { const A = head.info.at, q = M.meshes[g === 'rack' ? g : g + '_' + id].raw, f = sat(mapOf(head.info, g, id), A[g], g === 'spoiler' && id === 'duck'), p = [], feet = []; for (let j = 0; j < q.n; j++) { const e = j * 4, P = [0, 1, 2].map(k => q.position[e + k] / S), y = P[1]; f(P, [0, 1, 0], q.aN[e + 3] / 127); p.push(P); if (q.aN[e + 3] < -120 && y < -0.002) feet.push(P); } return { p, feet }; }
export const one = (name) => put([[M2 && M2.meshes[name + '_hi'] ? M2.meshes[name + '_hi'].raw : M.meshes[name].raw]]);
function put(L) {
  const n = L.reduce((s, [q]) => s + q.n, 0), m0 = L.reduce((s, [q]) => s + q.i.length, 0), far = L.some(([q]) => q.f), m = m0 + (far ? L.reduce((s, [q]) => s + (q.f || q.i).length, 0) : 0), D = { at: 0, im: 0, position: new Int16Array(n * 4), aN: new Int8Array(n * 4), aC: new Uint8Array(n * 4), aM: new Uint8Array(n * 4), aU: new Uint16Array(n * 2), i: n > 65535 ? new Uint32Array(m) : new Uint16Array(m) }; for (const [q, f, part, fits] of L) lay(D, q, f, part, fits);
  // (from far off, after it on the same list: tools/salad/far.mjs)
  if (far) { let a = 0; for (const [q] of L) { const l = q.f || q.i; for (let j = 0; j < l.length; j++) D.i[D.im + j] = l[j] + a; D.im += l.length; a += q.n; } }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(D.i, 1)); if (far) { g.userData.far = [m0, m - m0]; g.setDrawRange(0, m0); } for (const k of KEYS) g.setAttribute(k, new THREE.BufferAttribute(D[k], WIDE[k], k !== 'position')); const b = g.boundingBox = new THREE.Box3(); for (let j = 0; j < n; j++) b.expandByPoint(new THREE.Vector3(D.position[j * 4], D.position[j * 4 + 1], D.position[j * 4 + 2])); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return g;
}
// ---- its stickers and its number plate: one little picture a car. Only a plate: 256 by 64. Stickers too: 512 square, a quarter each, the plate across the last of it
let sheet = null, sheetP = null; export const fetchSheet = () => sheetP || (sheetP = new Promise((r, x) => { const i = new Image(); i.onload = () => { sheet = i; r(i); }; i.onerror = x; i.src = SHEET.src + '?v=' + (MADE.stickers || 0); }).catch(e => { sheetP = null; throw e; }));
export const plated = (head) => !!(head.info && head.info.plate), sheeted = (K) => !!(K && K.stick && K.stick.some(Boolean));
function plate(c, x, y, w, h, text) { const g = c; g.save(); const r = h * 0.14; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.clip(); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#ffdc3c'); q.addColorStop(0.5, '#f8c81c'); q.addColorStop(1, '#e9b20c'); g.fillStyle = q; g.fillRect(x, y, w, h); g.strokeStyle = '#1a1405'; g.lineWidth = h * 0.045; g.beginPath(); g.roundRect ? g.roundRect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h * 0.88, r * 0.8) : g.rect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h * 0.88); g.stroke();
  g.fillStyle = '#14120c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${h * 0.80}px "Archivo Black", "Arial Black", Impact, sans-serif`; const tw = g.measureText(text).width || 1, k = min(1, (w - h * 0.5) / tw); g.translate(x + w / 2, y + h * 0.545); g.scale(k, 1); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText(text, 0, h * 0.022); g.fillStyle = '#14120c'; g.fillText(text, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#6b6044'; for (const s of [x + h * 0.17, x + w - h * 0.17]) { g.beginPath(); g.arc(s, y + h * 0.5, h * 0.045, 0, 7); g.fill(); } g.restore(); }
export function picture(K, text) { const st = sheeted(K) && sheet, c = document.createElement('canvas'); c.width = st ? 512 : 256; c.height = st ? 512 : 64; const g = c.getContext('2d'); if (st) { K.stick.forEach((id, i) => { const at = id && cellOf(id); if (at) g.drawImage(sheet, at[0] * SHEET.cell, at[1] * SHEET.cell, SHEET.cell, SHEET.cell, i % 2 * 256, (i >> 1) * 256, 256, 256); }); plate(g, 256, 256, 256, 64, text); } else plate(g, 0, 0, 256, 64, text);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = false; t.anisotropy = 4; t.name = 'salad plate'; t.userData.keep = true; return [t, st ? [0.5, 0.5, 0.5, 0.125] : [0, 0, 1, 1]]; }
// what it's all told to the shader by (js/salad/surfaces.js)
const V = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0));
export const uniforms = () => ({ uPaint: { value: new THREE.Vector4() }, uIn: { value: new THREE.Vector4() }, uGlow: { value: new THREE.Vector4() }, uPl: { value: new THREE.Vector4(0, 0, 1, 1) }, uStk: { value: V(9) }, uStr: { value: new THREE.Vector4() }, uKit: { value: null }, uBr: { value: 0 }, uEye: { value: 0 } });
export function colours(U, head, K) { const I = head.info || {}, A = I.at || {}; K = K || {}; U.uPaint.value.set(...(K.paint || [0, 0, 0, 0])); U.uIn.value.set(...(K.inside ? [...K.inside, 1] : [0, 0, 0, 0])); U.uGlow.value.set(...(K.neon || [0, 0, 0, I.man || I.bare ? 0 : 0.25])); const ST = A.steering || I.str; if (ST) U.uStr.value.set(ST[0], ST[1], ST[2], ST[4] || 0);
  // (a car says where stickers go on it, [x y z, how big, which way it faces: round, up, 1 if it's both sides])
  (I.stick || []).forEach(([x, y, z, h, az, el, two], i) => { const on = K.stick && K.stick[i] && sheet ? 1 : 0, n = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], u = [cos(az), 0, -sin(az)], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], Q = U.uStk.value; Q[i * 3].set(x, y, z, h); Q[i * 3 + 1].set(u[0], u[1], u[2], on); Q[i * 3 + 2].set(w[0], w[1], w[2], two ? 1 : 0); }); }
void STICKERS; void max;
