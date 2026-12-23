// PICTURES PACKED FOR THE GRAPHICS CHIP (the new item models' pictures and labels, newitems.js): a plain picture takes 4
// bytes a pixel on the chip and in memory; packed as the chip reads it directly it takes half a byte, an eighth. Phones
// close a page that uses too much (memory.js). The files stay as they are (small WebP downloads): they're packed here,
// after they arrive, in a worker so nothing stops.
//   BC1 (S3TC DXT1): computers. ETC1 (read by every ETC2 chip): phones and the headset. Neither: left as it was.
// All the pictures are opaque. Both sides of each picture must be a multiple of 4 for the chip: stretched to one (a few
// pixels at most; the uv is 0..1, so nothing moves).

// ------------------------------------------------------------------------------------------- the two block formats
const clamp255 = (v) => v < 0 ? 0 : v > 255 ? 255 : v | 0;

// ETC1: a 4x4 block is two halves (side by side, or one over the other), each a colour and a table of brightness steps
const STEPS = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];
const HALVES = [[[], []], [[], []]];      // (which pixels, x * 4 + y, each half is, for each way of cutting)
for (let p = 0; p < 16; p++) { HALVES[0][(p >> 2) < 2 ? 0 : 1].push(p); HALVES[1][(p & 3) < 2 ? 0 : 1].push(p); }
const px = new Int32Array(48);      // (the block's colours, by x * 4 + y)
// one half with this base colour: the best table and each pixel's step; returns the error
function halfFit(list, r, g, b, pick) {
  let best = Infinity;
  for (let t = 0; t < 8; t++) {
    const [s, l] = STEPS[t]; let err = 0, msb = 0, lsb = 0;
    for (let i = 0; i < 8; i++) {
      const p = list[i], R = px[p * 3], G = px[p * 3 + 1], B = px[p * 3 + 2], d = (R - r + G - g + B - b) / 3;
      const big = Math.abs(d) > (s + l) / 2, neg = d < 0, m = (neg ? -1 : 1) * (big ? l : s);
      const er = R - clamp255(r + m), eg = G - clamp255(g + m), eb = B - clamp255(b + m); err += er * er + eg * eg + eb * eb;
      if (big) lsb |= 1 << p; if (neg) msb |= 1 << p;
      if (err >= best) break;
    }
    if (err < best) { best = err; pick.t = t; pick.msb = msb; pick.lsb = lsb; }
  }
  return best;
}
const A = { t: 0, msb: 0, lsb: 0 }, B = { t: 0, msb: 0, lsb: 0 };
function etcBlock(out, o) {
  let best = Infinity;
  for (let flip = 0; flip < 2; flip++) {
    const [h0, h1] = HALVES[flip], avg = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 8; i++) for (let c = 0; c < 3; c++) { avg[c] += px[h0[i] * 3 + c] / 8; avg[3 + c] += px[h1[i] * 3 + c] / 8; }
    // (finer colours, the second a small step from the first; or, too far apart for that, two coarse ones)
    const q = avg.map(v => Math.round(v * 31 / 255)), d = [q[3] - q[0], q[4] - q[1], q[5] - q[2]], diff = d.every(v => v >= -4 && v <= 3);
    let c0, c1, b0, b1;
    if (diff) { c0 = q.slice(0, 3); c1 = q.slice(3); b0 = c0.map(v => (v << 3) | (v >> 2)); b1 = c1.map(v => (v << 3) | (v >> 2)); }
    else { c0 = avg.slice(0, 3).map(v => Math.round(v / 17)); c1 = avg.slice(3).map(v => Math.round(v / 17)); b0 = c0.map(v => v * 17); b1 = c1.map(v => v * 17); }
    const err = halfFit(h0, b0[0], b0[1], b0[2], A) + halfFit(h1, b1[0], b1[1], b1[2], B);
    if (err >= best) continue; best = err;
    for (let c = 0; c < 3; c++) out[o + c] = diff ? (c0[c] << 3) | ((c1[c] - c0[c]) & 7) : (c0[c] << 4) | c1[c];
    out[o + 3] = (A.t << 5) | (B.t << 2) | (diff ? 2 : 0) | flip;
    const msb = A.msb | B.msb, lsb = A.lsb | B.lsb;
    out[o + 4] = msb >> 8; out[o + 5] = msb & 255; out[o + 6] = lsb >> 8; out[o + 7] = lsb & 255;
  }
}

// BC1: two colours (5:6:5) and each pixel one of them or a third of the way between
const to565 = (r, g, b) => (Math.round(clamp255(r) * 31 / 255) << 11) | (Math.round(clamp255(g) * 63 / 255) << 5) | Math.round(clamp255(b) * 31 / 255);
const from565 = (c) => { const r = c >> 11, g = (c >> 5) & 63, b = c & 31; return [(r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)]; };
function bc1Try(e0, e1) {
  let c0 = to565(...e0), c1 = to565(...e1); if (c0 < c1) { const t = c0; c0 = c1; c1 = t; }
  const a = from565(c0), b = from565(c1), pal = [a, b, a.map((v, i) => (2 * v + b[i]) / 3), a.map((v, i) => (v + 2 * b[i]) / 3)];
  let bits = 0, err = 0; const n = c0 === c1 ? 1 : 4;      // (the same colour twice: only the first of them means the same)
  for (let p = 0; p < 16; p++) {
    const x = p >> 2, y = p & 3, R = px[p * 3], G = px[p * 3 + 1], Bl = px[p * 3 + 2]; let best = Infinity, k = 0;
    for (let i = 0; i < n; i++) { const q = pal[i], er = (R - q[0]) * (R - q[0]) + (G - q[1]) * (G - q[1]) + (Bl - q[2]) * (Bl - q[2]); if (er < best) { best = er; k = i; } }
    err += best; bits |= k << (2 * (y * 4 + x));
  }
  return { c0, c1, bits, err };
}
function bc1Block(out, o) {
  // (the colours' main direction, and the two furthest along it each way)
  const m = [0, 0, 0]; for (let p = 0; p < 16; p++) for (let c = 0; c < 3; c++) m[c] += px[p * 3 + c] / 16;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let p = 0; p < 16; p++) { const x = px[p * 3] - m[0], y = px[p * 3 + 1] - m[1], z = px[p * 3 + 2] - m[2]; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  let vx = 0.577, vy = 0.577, vz = 0.577;
  for (let i = 0; i < 4; i++) { const a = xx * vx + xy * vy + xz * vz, b = xy * vx + yy * vy + yz * vz, c = xz * vx + yz * vy + zz * vz, l = Math.hypot(a, b, c); if (l < 1e-6) break; vx = a / l; vy = b / l; vz = c / l; }
  let lo = Infinity, hi = -Infinity; for (let p = 0; p < 16; p++) { const t = (px[p * 3] - m[0]) * vx + (px[p * 3 + 1] - m[1]) * vy + (px[p * 3 + 2] - m[2]) * vz; if (t < lo) lo = t; if (t > hi) hi = t; }
  const at = (t) => [m[0] + vx * t, m[1] + vy * t, m[2] + vz * t];
  let best = bc1Try(at(hi), at(lo));
  { const b = bc1Try(at(hi - (hi - lo) / 16), at(lo + (hi - lo) / 16)); if (b.err < best.err) best = b; }
  // (the two colours solved again for the picks made: least squares)
  if (best.c0 !== best.c1) {
    let aa = 0, ab = 0, bb = 0; const ax = [0, 0, 0], bx = [0, 0, 0], W = [1, 0, 2 / 3, 1 / 3];
    for (let p = 0; p < 16; p++) { const w = W[(best.bits >>> (2 * ((p & 3) * 4 + (p >> 2)))) & 3], v = 1 - w; aa += w * w; ab += w * v; bb += v * v; for (let c = 0; c < 3; c++) { ax[c] += w * px[p * 3 + c]; bx[c] += v * px[p * 3 + c]; } }
    const det = aa * bb - ab * ab;
    if (Math.abs(det) > 1e-4) { const r = bc1Try(ax.map((v, c) => (v * bb - bx[c] * ab) / det), bx.map((v, c) => (v * aa - ax[c] * ab) / det)); if (r.err < best.err) best = r; }
  }
  out[o] = best.c0 & 255; out[o + 1] = best.c0 >> 8; out[o + 2] = best.c1 & 255; out[o + 3] = best.c1 >> 8;
  out[o + 4] = best.bits & 255; out[o + 5] = (best.bits >>> 8) & 255; out[o + 6] = (best.bits >>> 16) & 255; out[o + 7] = (best.bits >>> 24) & 255;
}

function level(data, w, h, etc) {
  const bw = Math.max(1, Math.ceil(w / 4)), bh = Math.max(1, Math.ceil(h / 4)), out = new Uint8Array(bw * bh * 8);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
      const i = (Math.min(h - 1, by * 4 + y) * w + Math.min(w - 1, bx * 4 + x)) * 4, p = (x * 4 + y) * 3;
      px[p] = data[i]; px[p + 1] = data[i + 1]; px[p + 2] = data[i + 2];
    }
    (etc ? etcBlock : bc1Block)(out, (by * bw + bx) * 8);
  }
  return out;
}
// every level down to 1x1, each half the one before
export function packPixels(data, w, h, etc) {
  const levels = [];
  for (;;) {
    levels.push({ data: level(data, w, h, etc), width: w, height: h });
    if (w === 1 && h === 1) return levels;
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), next = new Uint8ClampedArray(nw * nh * 4);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const x0 = Math.min(w - 1, x * 2), x1 = Math.min(w - 1, x * 2 + 1), y0 = Math.min(h - 1, y * 2) * w, y1 = Math.min(h - 1, y * 2 + 1) * w;
      for (let c = 0; c < 4; c++) next[(y * nw + x) * 4 + c] = (data[(y0 + x0) * 4 + c] + data[(y0 + x1) * 4 + c] + data[(y1 + x0) * 4 + c] + data[(y1 + x1) * 4 + c] + 2) >> 2;
    }
    data = next; w = nw; h = nh;
  }
}
function pixelsOf(image, canvas) {
  const w = Math.max(4, Math.round(image.width / 4) * 4), h = Math.max(4, Math.round(image.height / 4) * 4);
  canvas.width = w; canvas.height = h; const g = canvas.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, w, h);
  return { data: g.getImageData(0, 0, w, h).data, w, h };
}

// ------------------------------------------------------------------------------------------- the worker, and the page's side
if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage) {      // (this file as its own worker)
  self.onmessage = (e) => {
    const { id, image, etc } = e.data;
    try { const p = pixelsOf(image, new OffscreenCanvas(4, 4)), levels = packPixels(p.data, p.w, p.h, etc); image.close && image.close(); self.postMessage({ id, levels }, levels.map(l => l.data.buffer)); }
    catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
  };
}

let KIND;      // ('bc1' | 'etc' | null: what this device's chip reads)
export function packKind() {
  if (KIND !== undefined) return KIND; KIND = null;
  try {
    if (sessionStorage.getItem('rs_texpack') === '0') return KIND;      // (tests: the pictures left plain, to compare)
    const force = sessionStorage.getItem('rs_texpack');
    const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return KIND;
    const bc = gl.getExtension('WEBGL_compressed_texture_s3tc') && gl.getExtension('WEBGL_compressed_texture_s3tc_srgb'), etc = gl.getExtension('WEBGL_compressed_texture_etc');
    KIND = force === 'etc' && etc ? 'etc' : bc ? 'bc1' : etc ? 'etc' : null;
    const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  } catch (e) {}
  return KIND;
}
let worker = null, noWorker = false, ids = 0; const jobs = new Map();
function inWorker(image, etc) {
  if (noWorker || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return Promise.resolve(null);
  return createImageBitmap(image).then((copy) => new Promise((done) => {
    if (!worker) {
      worker = new Worker(new URL(import.meta.url), { type: 'module' });
      worker.onmessage = (e) => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); if (j) j(e.data.levels || null); };
      worker.onerror = () => { noWorker = true; for (const j of jobs.values()) j(null); jobs.clear(); };
    }
    const id = ++ids; jobs.set(id, done); worker.postMessage({ id, image: copy, etc }, [copy]);
  })).catch(() => null);
}
// the picture's levels, packed for this chip; null: this device can't (the picture's used as it is)
export async function pack(image) {
  const kind = packKind(); if (!kind || !image) return null; const etc = kind === 'etc';
  let levels = await inWorker(image, etc);
  if (!levels) { await new Promise(r => setTimeout(r, 0)); const p = pixelsOf(image, document.createElement('canvas')); levels = packPixels(p.data, p.w, p.h, etc); }      // (no worker here: on the page, one picture at a time)
  return { kind, levels };
}
