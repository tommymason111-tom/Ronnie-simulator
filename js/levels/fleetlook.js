// THE OYSTERFLEET'S OUTSIDE, ITS MATERIALS (2027-01-02, the owner: "textures need to be updated to be more realistic and match the pictures also all around the pub"): the brick, the black boards, the roof
// tiles, the porch's old red brick, the yard's concrete and the tarmac, each with its relief. Made beforehand by tools/fleet/textures.py (assets/fleet, CREDITS.md there), asked for as soon as the pub's being
// built. What a picture covers is in metres here, so a wall's own measure (1.2 m to a turn of the picture, as ever: oysterShell.js) comes out at the real size.
import * as THREE from './three.js';
import { late, breath } from '../breath.js';
import { canvasGone } from '../textures.js';
const SIZE = { brick: [2.25, 2.4], boards: [2.4, 1.2], tiles: [1.85, 1.84], porch: [1.35, 1.05], concrete: [2, 2], tarmac: [2, 2] };
// how far up each picture's moved so its courses fall where the real ones do (metres)
const UP = { boards: 0.05 };
// how strongly each takes the light: the game's own film look crushes the darks and warms the reds, so these are set against the owner's pictures, seen through it (red, green, blue, in light not in paint)
const LIT = { boards: [2.68, 2.54, 2.36], brick: [1.93, 2.08, 2.42], tiles: [1.47, 2.06, 2.77], porch: [2.1, 2.5, 2.7], concrete: [1.42, 1.3, 1.19], tarmac: [1.8, 1.58, 1.35] };
export const lit = (mat, map, tint) => { const q = map && map.userData.lit; if (q) { const c = new THREE.Color(tint ?? 0xffffff); mat.color.setRGB(c.r * q[0], c.g * q[1], c.b * q[2]); } return mat; };      // (kept: nothing is: it reads the numbers off the picture it is given)
const get = async (n) => { const r = await fetch(new URL('../../assets/fleet/' + n + '.webp', import.meta.url)); if (!r.ok) throw new Error(n + ' ' + r.status); return r.blob(); }, NAMES = Object.keys(SIZE).flatMap(n => [n, n + '_n']);
let asked = null, made = null, have = null;
// (what was unpacked for an earlier game on this page is let go of with it (memory.js): then it's all got again, or the walls come out blank)
const gone = () => !!have && Object.values(have).some(t => canvasGone(t) || canvasGone(t.userData.nrm));
export const dropFleetLook = () => { made = asked = have = null; };
export const askFleetLook = () => { if (gone()) dropFleetLook(); return made || asked || (asked = Promise.all(NAMES.map(get)).catch(() => { asked = null; return null; })); };      // (canvasGone: asked just before)
// the pictures, unpacked one at a time. (null where they couldn't be had: whoever asked draws its own, as it used to)
export const fleetLook = () => { if (gone()) dropFleetLook(); return made || (made = open()); };      // (canvasGone: asked just before)
async function open() {
  const B = await (asked || askFleetLook()); asked = null; if (!B) { made = null; return null; } const out = {};
  for (let i = 0; i < NAMES.length; i += 2) { const n = NAMES[i], t = [];
    for (const b of [B[i], B[i + 1]]) { const im = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), x = new THREE.Texture(im); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 8; x.repeat.set(1.2 / SIZE[n][0], 1.2 / SIZE[n][1]); x.offset.y = (UP[n] || 0) / SIZE[n][1]; x.needsUpdate = true; t.push(x); if (late()) await breath(); }
    t[0].colorSpace = THREE.SRGBColorSpace; t[0].userData.nrm = t[1]; t[0].userData.fleet = n; t[0].userData.lit = LIT[n]; out[n] = t[0]; }
  return have = out;
}

// WHAT'S PAINTED, OUT OF DOORS: a part's colour is written down as it looks in the owner's pictures on a cloudy day, and turned here into the paint that looks like that through the game's own film look (three.js
// ACESFilmicToneMapping, worked backwards) in the light an upright face gets. Without it a red goes neon, its green and blue squeezed out, and every dark grey goes to plain black.
const IN = [1.764741, -0.675778, -0.088963, -0.147028, 1.160252, -0.013224, -0.036336, -0.162436, 1.198772], OUT = [0.643038, 0.311187, 0.045775, 0.059269, 0.931436, 0.009295, 0.005962, 0.063929, 0.930118], FACE = [0.33, 0.37, 0.43], GROUND = [0.43, 0.47, 0.53], HELD = new Map();
const mul = (m, a) => [0, 1, 2].map(i => m[i * 3] * a[0] + m[i * 3 + 1] * a[1] + m[i * 3 + 2] * a[2]);
const back = (r, g, b, on) => mul(IN, mul(OUT, [r, g, b]).map(v => { v = Math.min(Math.max(v, 0), 0.97); const a = 1 - 0.983729 * v, q = 0.0245786 - 0.432951 * v, c = -0.000090537 - 0.238081 * v; return (-q + Math.sqrt(q * q - 4 * a * c)) / (2 * a); })).map((v, i) => Math.max(0.002, v * 0.6 / 1.05 / on[i]));
export function paintFor(r, g, b, on = FACE, most = 2.4) { if (on === FACE) { const lo = Math.min(r, g, b), hi = Math.max(r, g, b), w = Math.min(1, Math.max(0, (lo - 0.45) / 0.25)) * Math.min(1, Math.max(0, 1.6 - (hi - lo) / hi / 0.12)); r *= 1 - 0.15 * w; g *= 1 - 0.07 * w; b *= 1 + 0.03 * w; } let o = back(r, g, b, on); if (Math.max(...o) > most) { let lo = 0.2, hi = 1; for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; o = back(r * k, g * k, b * k, on); if (Math.max(...o) > most) hi = k; else lo = k; } o = back(r * lo, g * lo, b * lo, on); } return o; }      // (brighter than the light allows: the same colour, as bright as it goes. Cut off one by one, orange went yellow and white went pink. White paint takes a little of the sky's blue, as it does in the pictures)
const repaint = (g) => { const C = g && !g.isStandIn && g.attributes && g.attributes.color; if (!C || !(C.array instanceof Float32Array)) return; const A = C.array; for (let i = 0, lr = -1, lg = -1, lb = -1, q = null; i < A.length; i += C.itemSize) { const r = A[i], gr = A[i + 1], b = A[i + 2]; if (r !== lr || gr !== lg || b !== lb || !q) { const k = Math.round(r * 4095) * 16777216 + Math.round(gr * 4095) * 4096 + Math.round(b * 4095); q = HELD.get(k); if (!q) HELD.set(k, q = paintFor(r, gr, b)); lr = r; lg = gr; lb = b; } A[i] = q[0]; A[i + 1] = q[1]; A[i + 2] = q[2]; } };      // (kept: nothing is: q is the last colour worked out, in this one shape)
// every part a builder adds from here on is painted so, till what this gives back is called
export function outdoors(k) { const P = k.parts, push = Array.prototype.push; P.push = function (...a) { for (const g of a) repaint(g); return push.apply(this, a); }; k.halo = k.nightHalo; const sign = k.label, css = (c) => typeof c === 'string' && c[0] === '#' ? filmed(c) : c;
  k.label = (t, w, h, p, r, o = {}) => { const m = sign.call(k, t, w, h, p, r, { ...o, ...(o.bg ? { bg: css(o.bg) } : {}), ...(o.fg ? { fg: css(o.fg) } : {}), ...(o.border ? { border: css(o.border) } : {}) }); if (!o.glow && (o.tex ? o.tex.userData.seen === 2 : css(o.bg) !== o.bg)) m.material.color.setRGB(2, 2, 2); return m; };      // (and the signs: white ones are brighter than paper in the light there)
  return () => { delete P.push; delete k.halo; delete k.label; HELD.clear(); WALL.clear(); }; }
// the same for a sign's colour (#rrggbb), and for a picture that hangs on a wall: every dot of a canvas, for a material whose colour's (top, top, top)
const sR = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), WALL = new Map();
const filmed = (c) => { const q = new THREE.Color(c); return '#' + paintFor(q.r, q.g, q.b, FACE, 2).map(v => Math.round(sR(v / 2)).toString(16).padStart(2, '0')).join(''); };
export function wallFilm(g, w, h, top = 2) { const d = g.getImageData(0, 0, w, h), A = d.data, q = new THREE.Color(); let was = -1, o = null;      // (64 steps a colour worked out, the rest in between by how much brighter)
  for (let i = 0; i < A.length; i += 4) { const k = ((A[i] >> 2) << 12 | (A[i + 1] >> 2) << 6 | A[i + 2] >> 2) + (top === 2 ? 0 : 262144); if (k !== was) { was = k; o = WALL.get(k); if (!o) { const c = [A[i] & 252, A[i + 1] & 252, A[i + 2] & 252].map(v => v + 2); q.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); WALL.set(k, o = paintFor(q.r, q.g, q.b, FACE, top).map((v, j) => sR(v / top) / c[j])); } } A[i] *= o[0]; A[i + 1] *= o[1]; A[i + 2] *= o[2]; } g.putImageData(d, 0, 0); }
// the same for what lies flat, lit by the whole sky (lines on the ground: brighter than paper, some of them), and for a picture drawn by hand: every dot of a canvas, for a material whose colour's (2, 2, 2)
export const flatPaint = (c) => { const q = new THREE.Color(c); return paintFor(q.r, q.g, q.b, GROUND, 3.4); };
export function inFilm(g, w, h) { const d = g.getImageData(0, 0, w, h), A = d.data, L = GROUND.map(e => { const o = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const s = i / 255, v = Math.min(s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4, 0.97), a = 1 - 0.983729 * v, q = 0.0245786 - 0.432951 * v, c = -0.000090537 - 0.238081 * v, l = Math.min(1, (-q + Math.sqrt(q * q - 4 * a * c)) / (2 * a) * 0.6 / 1.05 / e / 2); o[i] = 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055); } return o; }); for (let i = 0; i < A.length; i += 4) { A[i] = L[0][A[i]]; A[i + 1] = L[1][A[i + 1]]; A[i + 2] = L[2][A[i + 2]]; } g.putImageData(d, 0, 0); }

// A HEDGE'S INSIDE IN ITS OWN COLOUR: the insides of a place's hedges all share one material, in the colour of whichever was planted first (kit.js texBox), so a pale wild one came out with a black band through it
export const ownCore = (hedge, usual) => (k, x0, z0, x1, z1, h, o = {}) => { const n = (k.texMeshes || []).length, core = o.core ?? usual; hedge(k, x0, z0, x1, z1, h, core === undefined ? o : { ...o, core }); const m = (k.texMeshes || [])[n], C = m && m.geometry.attributes.color; if (!C || core === undefined || m.geometry.isStandIn) return;
  const c = new THREE.Color(core).multiplyScalar(2.4), t = m.material.color; for (let i = 0; i < C.count; i++) C.setXYZ(i, c.r / Math.max(t.r, 0.01), c.g / Math.max(t.g, 0.01), c.b / Math.max(t.b, 0.01)); };
