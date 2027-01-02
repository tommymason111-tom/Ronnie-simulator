// GROUND THAT ISN'T A SNOOKER TABLE (owner, 2026-12-04: "when the grass is 100% flat it doesn't look real"): one shared
// builder for every lawn, verge and field. A patch of ground is a fine grid with gentle rises and dips of a few cm
// (a smooth noise, three sizes of wave), eased back to dead flat near anything that has to meet it (walls, fences,
// paths, paving, kerbs, the feet of furniture), coloured in big soft patches (lush, dry, worn where people walk, darker
// in the hollows, mowing stripes on a mown lawn) over a shared picture of blades with its own relief (a normal map
// made from the same blades). Every patch of a level goes into one mesh (one draw) when the level finishes (kit.js
// finish -> flushGround). The heights are kept: `at(x, z)` is the exact height of the drawn surface (the same
// triangles), so a level's floorAt can stand people on it, and `drape()` sets small things on the lawn onto it.
import { late, breath } from '../breath.js';
import * as THREE from './three.js';
import { mergeGeometries } from './three.js';
import { canvasGone } from '../textures.js';
import { MODE, made } from './standin.js';

// ---- smooth value noise (seeded): about 0..1
const hash = (i, j, s) => { let h = (i * 374761393 + j * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, z, s) {
  const i = Math.floor(x), j = Math.floor(z), u = sm(x - i), v = sm(z - j);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// the ground's waves: a long swell (~3.5m), a smaller roll (~1.3m) and lumps (~0.5m)
export function swell(x, z, seed = 1) {
  return (vnoise(x / 3.5, z / 3.5, seed) * 0.6 + vnoise(x / 1.3 + 17.3, z / 1.3 - 4.1, seed + 7) * 0.3 + vnoise(x / 0.5 - 9.7, z / 0.5 + 3.3, seed + 13) * 0.1);
}
const smooth01 = (e, d) => d <= 0 ? 0 : d >= e ? 1 : sm(d / e);

// ---- the shared pictures: blades of grass (colour) and their relief (a normal map from the same strokes)
const TEX = new Map();
const grassPictures = (kind) => { const it = grassSteps(kind); let r = it.next(); while (!r.done) r = it.next(); return r.value; };
// (drawn ahead, with turns in between, for the ground a level's about to put down: breath.js)
export async function groundReady(k) { for (const kind of k.groundGeos ? k.groundGeos.keys() : []) { if (OWN.has(kind)) continue; const it = grassSteps(kind); while (!it.next().done) if (late()) await breath(); } }
function* grassSteps(kind) {
  const had = TEX.get(kind); if (had && !canvasGone(had.map) && !canvasGone(had.nrm)) return had;      // (canvasGone: let go of in an earlier game on this page: drawn again, 2.31.277)
  const N = kind === 'lawn' ? 512 : 256, rough = kind !== 'lawn';
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  const hv = document.createElement('canvas'); hv.width = hv.height = N; const h = hv.getContext('2d', { willReadFrequently: true });      // (read straight back below: never asked of the graphics chip)
 
  let sd = kind === 'lawn' ? 11 : 29; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = kind === 'field' ? '#6c7a58' : rough ? '#5a883c' : '#5a8a34'; g.fillRect(0, 0, N, N); h.fillStyle = '#404040'; h.fillRect(0, 0, N, N);
  // the soil showing between the blades, in places
  for (let i = 0; i < N / 6; i++) { const x = r() * N, y = r() * N, rr = 2 + r() * 5; g.fillStyle = `rgba(${90 + r() * 30 | 0},${72 + r() * 20 | 0},${44 + r() * 14 | 0},0.35)`; g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); }
  const GREENS = kind === 'field' ? ['#66744f', '#717f5a', '#7c8863', '#626f4d', '#8b8e6c', '#979370', '#545f42'] : rough ? ['#3e6a24', '#5a8a36', '#6e9a40', '#4a7a2a', '#86a64a', '#9aa454', '#33561c'] : ['#467628', '#5c9032', '#6c9e3c', '#52842c', '#80aa46', '#64963a', '#3e6a22'];
  const blades = (N * N) / (rough ? 22 : 16);
  for (let i = 0; i < blades; i++) { if (!(i & 255)) yield;      // (wrapped round the edges so the picture tiles)
    const x = r() * N, y = r() * N, L = (rough ? 5 : 3.5) + r() * (rough ? 9 : 5), a = -Math.PI / 2 + (r() - 0.5) * 1.4, w = 0.8 + r() * 1.1, c = GREENS[(r() * GREENS.length) | 0], lit = 0.55 + r() * 0.45;
    const dx = Math.cos(a) * L, dy = Math.sin(a) * L, bend = (r() - 0.5) * L * 0.5;
    for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) {
      const X = x + ox, Y = y + oy; if (X + Math.abs(dx) + 4 < 0 || X - Math.abs(dx) - 4 > N || Y + Math.abs(dy) + 4 < 0 || Y - Math.abs(dy) - 4 > N) continue;
      g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + dx * 0.5 + bend, Y + dy * 0.5, X + dx, Y + dy); g.stroke();
      const v = (64 + lit * 150) | 0; h.strokeStyle = `rgb(${v},${v},${v})`; h.lineWidth = w; h.lineCap = 'round'; h.beginPath(); h.moveTo(X, Y); h.quadraticCurveTo(X + dx * 0.5 + bend, Y + dy * 0.5, X + dx, Y + dy); h.stroke();
    }
  }
  // a few clover leaves and (rough ground) the odd daisy / dandelion head
  for (let i = 0; i < (rough ? 40 : 18); i++) { const x = r() * N, y = r() * N; g.fillStyle = '#5a9a3a'; for (let q = 0; q < 3; q++) { const a = q * 2.1 + r(); g.beginPath(); g.arc(x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 2.1, 0, 7); g.fill(); }
    h.fillStyle = '#d8d8d8'; h.beginPath(); h.arc(x, y, 4, 0, 7); h.fill(); }
  if (rough) for (let i = 0; i < 14; i++) { const x = r() * N, y = r() * N; g.fillStyle = r() < 0.5 ? '#f2f0e8' : '#e8c62a'; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
  // the relief: heights -> normals (a Sobel over the wrapped picture)
  const H = h.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N * 4), at = (x, y) => H[((((y + N) % N) * N + ((x + N) % N)) << 2)] / 255, S = rough ? 3.2 : 2.6;
  for (let y = 0; y < N; y++) { if (!(y & 7)) yield; for (let x = 0; x < N; x++) {
    const nx = (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1) - at(x + 1, y - 1) - 2 * at(x + 1, y) - at(x + 1, y + 1)) * S, ny = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) * S;
    const l = Math.hypot(nx, ny, 1), o = (y * N + x) << 2; out[o] = (nx / l * 0.5 + 0.5) * 255; out[o + 1] = (ny / l * 0.5 + 0.5) * 255; out[o + 2] = (1 / l * 0.5 + 0.5) * 255; out[o + 3] = 255;
  } }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const nrm = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); nrm.generateMipmaps = true; nrm.minFilter = THREE.LinearMipmapLinearFilter; nrm.magFilter = THREE.LinearFilter; nrm.anisotropy = 8; nrm.needsUpdate = true;
  for (const t of [map, nrm]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const res = { map, nrm }; TEX.set(kind, res); return res;
}
const MATS = new Map(), OWN = new Set(['garden']);      // (OWN: a place that has its own pictures for it: gardenlook.js. Plain till they're on)
export function groundMaterial(kind = 'lawn') {
  if (OWN.has(kind)) return new THREE.MeshLambertMaterial({ color: 0x3c5a22 });
  const was = MATS.get(kind); if (was && !canvasGone(was.map) && !canvasGone(was.normalMap)) return was;
  const { map, nrm } = grassPictures(kind);
  const m = new THREE.MeshLambertMaterial({ map, normalMap: nrm, normalScale: kind === 'lawn' ? new THREE.Vector2(0.4, 0.4) : new THREE.Vector2(0.9, 0.9), vertexColors: true });
  m.userData.flat = true;      // (its relief is its own normal map: surface.js reliefFromMaps leaves it alone)
  MATS.set(kind, m); return m;
}

// ---- a patch of ground
// x0..x1, z0..z1: the patch; y: its base height; step: grid size; amp: how far it rises and dips (bias: where 0 sits in
// the swell, 0 = it only rises); edge: how far from the patch's own edges it eases back to flat (0 = not at all; or
// { x0, x1, z0, z1 } per side); flat: things it is dead flat under and eases away from: { x0, z0, x1, z1, pad } boxes,
// { x, z, r, pad } circles; keep(x, z): where there's ground at all (cells outside are left out); worn: [x, z, r] bare
// patches where people walk; stripes: mowing stripes along x (their width); tile: metres the blade picture covers;
// wave: how much bigger the waves are (far fields); y may be a function (x, z) (a shaped bank: the bumps go on top);
// mask(x, z): 0..1, a soft extra flattening; tint may be a function (x, z) too; nx, nz: the grid's cells (instead of step).
// Returns { at(x, z) (the bumps alone, over y), drape(geos) }; the patch's shape is added to k's ground and drawn when
// the level finishes.
export function groundPatch(k, { x0, z0, x1, z1, y = 0, step = 0.2, amp = 0.045, bias = 0.42, seed = 1, edge = 0.35, flat = [], keep = null, worn = [], stripes = 0, tile = 1.5, kind = 'lawn', tint = 0xffffff, wave = 1, mask = null, nx: NX = 0, nz: NZ = 0 }) {
  const nx = NX || Math.max(1, Math.round((x1 - x0) / step)), nz = NZ || Math.max(1, Math.round((z1 - z0) / step)), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz, Y = typeof y === 'function' ? y : () => y;
  const E = typeof edge === 'number' ? { x0: edge, x1: edge, z0: edge, z1: edge } : { x0: 0, x1: 0, z0: 0, z1: 0, ...edge };
  const weight = (x, z) => {
    let w = 1;
    if (E.x0) w = Math.min(w, smooth01(E.x0, x - x0)); if (E.x1) w = Math.min(w, smooth01(E.x1, x1 - x)); if (E.z0) w = Math.min(w, smooth01(E.z0, z - z0)); if (E.z1) w = Math.min(w, smooth01(E.z1, z1 - z));
    for (const f of flat) { if (w <= 0) break;
      const d = f.r != null ? Math.hypot(x - f.x, z - f.z) - f.r : Math.hypot(Math.max(f.x0 - x, 0, x - f.x1), Math.max(f.z0 - z, 0, z - f.z1));
      w = Math.min(w, smooth01(f.pad ?? 0.3, d)); }
    return mask && w > 0 ? w * mask(x, z) : w;
  };
  const W1 = nx + 1, NV = W1 * (nz + 1), hts = new Float32Array(NV), ready = MODE.on === 2, pos = new Float32Array(ready ? 0 : NV * 3), uv = new Float32Array(ready ? 0 : NV * 2), col = new Float32Array(ready ? 0 : NV * 3);      // (ready: standin.js: only the heights are wanted)
  const base = new THREE.Color(typeof tint === 'function' ? 0xffffff : tint), c = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const v = j * W1 + i, x = x0 + i * sx, z = z0 + j * sz, n = swell(x / wave, z / wave, seed), w = weight(x, z), hh = amp * (n - bias) * w;
    hts[v] = hh; if (ready) continue; pos[v * 3] = x; pos[v * 3 + 1] = Y(x, z) + hh; pos[v * 3 + 2] = z; uv[v * 2] = x / tile; uv[v * 2 + 1] = -z / tile;
    // colour: big soft patches (lush / dry), worn where people walk, darker in the hollows, a touch of mowing stripe
    const p = vnoise(x / (4.2 * wave) + 31, z / (4.2 * wave) - 11, seed + 3), q = vnoise(x / 1.7 - 5, z / 1.7 + 8, seed + 5);
    c.copy(typeof tint === 'function' ? base.set(tint(x, z)) : base); let lr = 1, lg = 1, lb = 1;
    const dry = Math.max(0, p - 0.56) * 2.6, lush = Math.max(0, 0.44 - p) * 1.8;
    lr += dry * 0.22 - lush * 0.06; lg += dry * 0.06 + lush * 0.04; lb += -dry * 0.25 - lush * 0.02;
    const fine = (q - 0.5) * 0.12; lr += fine; lg += fine; lb += fine * 0.6;
    let wear = 0; for (const [wx, wz, wr] of worn) { const d = Math.hypot(x - wx, z - wz) / wr; if (d < 1) wear = Math.max(wear, (1 - d * d) * (0.65 + 0.35 * q)); }
    lr += wear * 0.32; lg += wear * 0.02; lb += wear * 0.02; lr *= 1 - wear * 0.12; lg *= 1 - wear * 0.22; lb *= 1 - wear * 0.18;
    const sh = amp > 0 ? 1 + (n - bias - 0.08) * 0.38 * w : 1; lr *= sh; lg *= sh; lb *= sh;
    if (stripes) { const s = Math.abs(Math.floor(z / stripes)) % 2 ? 1.07 : 0.93; lr *= s; lg *= s; lb *= s; }
    col[v * 3] = c.r * lr; col[v * 3 + 1] = c.g * lg; col[v * 3 + 2] = c.b * lb;
  }
  const idx = []; const inside = keep ? (i, j) => keep(x0 + (i + 0.5) * sx, z0 + (j + 0.5) * sz) : () => true;
  if (!ready) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (!inside(i, j)) continue; const a = j * W1 + i, b = a + W1, cc = a + 1, d = b + 1; idx.push(a, b, cc, b, d, cc); }
  const geo = made(['position', 'uv', 'color', 'normal'], true, () => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals(); return geo; });
  (k.groundGeos = k.groundGeos || new Map()); const list = k.groundGeos.get(kind) || k.groundGeos.set(kind, []).get(kind); list.push(geo);
  // the exact height of the drawn surface (the same two triangles a cell), 0 off the patch
  const at = (x, z) => {
    const fx = (x - x0) / sx, fz = (z - z0) / sz; if (!(fx >= 0 && fz >= 0 && fx <= nx && fz <= nz)) return 0;
    const i = Math.min(nx - 1, Math.floor(fx)), j = Math.min(nz - 1, Math.floor(fz)), u = fx - i, v = fz - j, a = j * W1 + i;
    return u + v <= 1 ? hts[a] + u * (hts[a + 1] - hts[a]) + v * (hts[a + W1] - hts[a]) : hts[a + W1 + 1] + (1 - u) * (hts[a + W1] - hts[a + W1 + 1]) + (1 - v) * (hts[a + 1] - hts[a + W1 + 1]);
  };
  // set small things standing on the lawn (their feet at the base height: daisies, stones, solar lights) onto it
  const box = new THREE.Box3(), cc = new THREE.Vector3();
  const drape = (geos, { maxH = 0.7, maxW = 0.8, near = 0.03 } = {}) => {
    let n = 0;
    for (const g of geos) { if (!g || !g.attributes || !g.attributes.position || g.isStandIn) continue; g.computeBoundingBox(); box.copy(g.boundingBox);
      box.getCenter(cc); const y0 = Y(cc.x, cc.z);
      if (box.min.y > y0 + near || box.min.y < y0 - 0.05 || box.max.y - box.min.y > maxH || Math.max(box.max.x - box.min.x, box.max.z - box.min.z) > maxW) continue;
      const d = at(cc.x, cc.z); if (Math.abs(d) < 5e-4) continue; g.translate(0, d, 0); n++; }
    return n;
  };
  return { at, drape, geo, x0, z0, x1, z1 };
}
// one mesh per kind of ground for the whole level (kit.js finish)
export function flushGround(k) {
  if (!k.groundGeos) return [];
  const out = [];
  for (const [kind, list] of k.groundGeos) { if (!list.length) continue;
    const g = list.length > 1 ? mergeGeometries(list, false) : list[0]; if (list.length > 1) list.forEach(q => q.dispose());
    if (!g.isStandIn) g.computeBoundingSphere(); const m = new THREE.Mesh(g, groundMaterial(kind)); m.name = 'ground: ' + kind; m.receiveShadow = true; m.userData.ground = true; k.scene.add(m); out.push(m); }
  k.groundGeos = null;
  return out;
}
