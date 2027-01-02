// What the stickers are drawn with (tools/dingers/stickers.mjs): shapes with their shading, and lettering as paths, bent any way. Every drawing is in a 256 square, and fitted to its cell after.
// Letters: the game's own Archivo Black (assets/home/fonts, SIL Open Font Licence) and Caladea Bold (on the machine, Apache 2.0), read here and turned into outlines
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const INK = '#17131f', CREAM = '#fff3d6';
const n = (v) => +v.toFixed(1);

// ---- a font's outlines: TrueType, plain or packed as WOFF2 (the glyphs' own packing undone here)
const TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep'];
const reader = (b, p = 0) => ({ get p() { return p; }, set p(v) { p = v; }, u8: () => b[p++], u16: () => (p += 2, b.readUInt16BE(p - 2)), i16: () => (p += 2, b.readInt16BE(p - 2)), u32: () => (p += 4, b.readUInt32BE(p - 4)),
  b128() { let v = 0; for (let i = 0; i < 5; i++) { const c = b[p++]; v = v * 128 + (c & 127); if (!(c & 128)) break; } return v; },
  v16() { const c = b[p++]; if (c === 253) return this.u16(); if (c === 255) return b[p++] + 253; if (c === 254) return b[p++] + 506; return c; } });
function tables(b) {
  const r = reader(b), out = {}; if (b.toString('latin1', 0, 4) !== 'wOF2') { r.p = 4; const c = r.u16(); r.p = 12; for (let i = 0; i < c; i++) { const t = b.toString('latin1', r.p, r.p + 4); r.p += 8; const o = r.u32(), l = r.u32(); out[t] = { d: b.subarray(o, o + l) }; } return out; }
  r.p = 12; const c = r.u16(); r.p = 20; const packed = r.u32(), list = []; r.p = 48;
  for (let i = 0; i < c; i++) { const f = r.u8(); let t = TAGS[f & 63]; if ((f & 63) === 63) { t = b.toString('latin1', r.p, r.p + 4); r.p += 4; } const v = f >> 6, tr = /glyf|loca/.test(t || '') ? v === 0 : v !== 0, l = r.b128(); list.push([t || 'x' + i, tr, tr ? r.b128() : l]); }
  const d = zlib.brotliDecompressSync(b.subarray(r.p, r.p + packed)); let o = 0; for (const [t, tr, l] of list) { out[t] = { d: d.subarray(o, o + l), tr }; o += l; } return out;
}
function packedGlyphs(d) {
  const h = reader(d, 4), num = h.u16(); h.u16(); const sz = Array.from({ length: 7 }, () => h.u32()), s = []; let o = h.p; for (const z of sz) { s.push(reader(d, o)); o += z; }
  const [nc, np, fl, gl, co] = s, sg = (f, v) => (f & 1 ? v : -v), out = [];
  for (let g = 0; g < num; g++) { const c = nc.i16(), cs = []; if (c < 0) { let f, ins = 0; do { f = co.u16(); co.u16(); co.p += (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0); ins |= f & 256; } while (f & 32); if (ins) gl.v16(); } else if (c > 0) {
    const pts = Array.from({ length: c }, () => np.v16()); let x = 0, y = 0;
    for (const k of pts) { const q = []; for (let i = 0; i < k; i++) { let f = fl.u8(), dx, dy; const on = !(f >> 7); f &= 127; const a = gl.u8();
      if (f < 10) { dx = 0; dy = sg(f, ((f & 14) << 7) + a); } else if (f < 20) { dx = sg(f, (((f - 10) & 14) << 7) + a); dy = 0; } else if (f < 84) { const e = f - 20; dx = sg(f, 1 + (e & 48) + (a >> 4)); dy = sg(f >> 1, 1 + ((e & 12) << 2) + (a & 15)); }
      else if (f < 120) { const e = f - 84, z = gl.u8(); dx = sg(f, 1 + (Math.floor(e / 12) << 8) + a); dy = sg(f >> 1, 1 + (((e % 12) >> 2) << 8) + z); } else if (f < 124) { const z = gl.u8(), w = gl.u8(); dx = sg(f, (a << 4) + (z >> 4)); dy = sg(f >> 1, ((z & 15) << 8) + w); }
      else { const z = gl.u8(); dx = sg(f, (a << 8) + z); dy = sg(f >> 1, gl.u16()); } x += dx; y += dy; q.push([x, y, on]); } cs.push(q); } gl.v16(); } out.push(cs); } return out;
}
function plainGlyph(T, g) {
  const long = T.head.d.readInt16BE(50), at = (i) => (long ? T.loca.d.readUInt32BE(i * 4) : T.loca.d.readUInt16BE(i * 2) * 2), a = at(g); if (a === at(g + 1)) return []; const r = reader(T.glyf.d, a), c = r.i16(); if (c < 0) return []; r.p += 8;
  const ends = Array.from({ length: c }, () => r.u16()); const ins = r.u16(); r.p += ins; const k = ends[c - 1] + 1, F = []; while (F.length < k) { const f = r.u8(); F.push(f); if (f & 8) for (let i = r.u8(); i--;) F.push(f); }
  const ax = (s, m) => { let v = 0; return F.map(f => (v += f & s ? (f & m ? 1 : -1) * r.u8() : f & m ? 0 : r.i16())); }, X = ax(2, 16), Y = ax(4, 32); let s = 0; return ends.map(e => { const q = []; for (; s <= e; s++) q.push([X[s], Y[s], !!(F[s] & 1)]); return q; });
}
function font(file) {
  const T = tables(fs.readFileSync(file)), c = T.cmap.d, map = {}, glyphs = T.glyf.tr ? packedGlyphs(T.glyf.d) : null, num = T.hhea.d.readUInt16BE(34);
  for (let i = 0, k = c.readUInt16BE(2); i < k; i++) { const o = c.readUInt32BE(8 + i * 8); if (c.readUInt16BE(o) !== 4) continue; const s = c.readUInt16BE(o + 6); for (let j = 0; j < s; j += 2) { const end = c.readUInt16BE(o + 14 + j), st = c.readUInt16BE(o + 16 + s + j), de = c.readUInt16BE(o + 16 + 2 * s + j), rp = o + 16 + 3 * s + j, ro = c.readUInt16BE(rp);
    for (let q = st; q <= end && q < 0xffff; q++) { let g = ro ? c.readUInt16BE(rp + ro + (q - st) * 2) : q; if (g) g = (g + de) & 0xffff; map[q] = g; } } }
  return { of: (ch) => { const g = map[ch.codePointAt(0)] || 0, i = Math.min(g, num - 1); return { w: T.hmtx.tr ? T.hmtx.d.readUInt16BE(1 + i * 2) : T.hmtx.d.readUInt16BE(i * 4), c: glyphs ? glyphs[g] : plainGlyph(T, g) }; } };
}
// a glyph's contour as a run of close points, so it can be bent
function flat(q, step) {
  const P = [], k = q.length, pts = []; for (let i = 0; i < k; i++) { const a = q[i], b = q[(i + 1) % k]; pts.push(a); if (!a[2] && !b[2]) pts.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true]); }
  while (!pts[0][2]) pts.push(pts.shift()); const m = pts.length; for (let i = 0; i < m;) { const a = pts[i], b = pts[(i + 1) % m]; if (b[2]) { const d = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < d; j++) P.push([a[0] + (b[0] - a[0]) * j / d, a[1] + (b[1] - a[1]) * j / d]); i++; }
    else { const e = pts[(i + 2) % m]; for (let j = 0; j < 7; j++) { const t = j / 7, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * b[0] + t * t * e[0], u * u * a[1] + 2 * u * t * b[1] + t * t * e[1]]); } i += 2; } } return P;
}
const FONTS = {}, FILES = { block: path.join(ROOT, 'assets/home/fonts/archivo-black-latin-400-normal.woff2'), serif: '/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf' };
// A word as a path. `to(u, v)`: where a point of it goes, u 0 to 1 along it, v 0 at the top of its capitals and 1 at the foot. `gap`: between letters, out of the height; `each(i, count)`: [turn in degrees, up, size] of one letter
export function word(text, to, { f = 'block', gap = 0.02, each = null } = {}) {
  const F = FONTS[f] = FONTS[f] || font(FILES[f]), H = F.of('H').c[0], cap = Math.max(...H.map(p => p[1])), L = []; let x = 0;
  [...text].forEach((ch, i) => { const g = F.of(ch), e = each ? each(i, text.length) : [0, 0, 1], a = e[0] * Math.PI / 180, cx = g.w / 2, cy = cap / 2; for (const c of g.c) L.push(flat(c, cap / 9).map(([px, py]) => { const dx = (px - cx) * e[2], dy = (py - cy) * e[2]; return [x + cx + dx * Math.cos(a) + dy * Math.sin(a), cy + e[1] * cap + dy * Math.cos(a) - dx * Math.sin(a)]; })); x += g.w + gap * cap; });
  const xs = L.flat().map(p => p[0]), x0 = Math.min(...xs), W = Math.max(...xs) - x0; return L.map(c => 'M' + c.map(([px, py]) => to((px - x0) / W, 1 - py / cap).map(n).join(' ')).join('L') + 'Z').join('');
}
// ways to bend it
export const box = (x, y, w, h, slant = 0) => (u, v) => [x + u * w + (0.5 - v) * slant * h, y + v * h];
export const arch = (cx, cy, r, h, a0, a1) => (u, v) => { const a = (a0 + (a1 - a0) * u) * Math.PI / 180, R = r - v * h; return [cx + Math.sin(a) * R, cy - Math.cos(a) * R]; };
export const dish = (cx, cy, r, h, a0, a1) => (u, v) => { const a = (a0 + (a1 - a0) * u) * Math.PI / 180, R = r - (1 - v) * h; return [cx + Math.sin(a) * R, cy + Math.cos(a) * R]; };
export const bulge = (x, y, w, h, k = 0.3, slant = 0) => (u, v) => { const s = Math.sin(Math.PI * u) * k * h; return [x + u * w + (0.5 - v) * slant * h, y + v * h + (v - 0.5) * 2 * s]; };
export const wave = (x, y, w, h, k = 8, turns = 1) => (u, v) => [x + u * w, y + v * h + Math.sin(u * Math.PI * 2 * turns) * k];
export const rise = (x, y, w, h0, h1, up = 0) => (u, v) => { const h = h0 + (h1 - h0) * u; return [x + u * w, y - up * u + v * h]; };

// ---- shapes, as paths
export const circ = (x, y, r, r2 = r) => `M${n(x - r)} ${n(y)}a${r} ${r2} 0 1 1 ${2 * r} 0a${r} ${r2} 0 1 1 ${-2 * r} 0Z`;
export const rr = (x, y, w, h, r = 8) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;
export const poly = (...p) => 'M' + p.map(q => q.map(n).join(' ')).join('L') + 'Z';
export const star = (x, y, R, r, k, turn = 0, wob = 0) => poly(...Array.from({ length: k * 2 }, (_, i) => { const a = (turn + i * 180 / k) * Math.PI / 180, q = (i % 2 ? r : R) * (1 + wob * Math.sin(i * 2.4)); return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }));
// a smooth line through points, closed or open
export function curve(p, closed = true, k = 0.19) { const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))]); let d = 'M' + p[0].map(n).join(' '); for (let i = 0; i < (closed ? m : m - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2); d += `C${n(b[0] + (c[0] - a[0]) * k)} ${n(b[1] + (c[1] - a[1]) * k)} ${n(c[0] - (e[0] - b[0]) * k)} ${n(c[1] - (e[1] - b[1]) * k)} ${n(c[0])} ${n(c[1])}`; } return d + (closed ? 'Z' : ''); }
// a lumpy edge: bumps round an oval (lettuce, broccoli, foam, smoke)
export const lumps = (x, y, rx, ry, k, turn = 0, deep = 0.9) => { const P = Array.from({ length: k }, (_, i) => { const a = (turn + i * 360 / k) * Math.PI / 180; return [x + Math.sin(a) * rx, y - Math.cos(a) * ry]; }); let d = 'M' + P[0].map(n).join(' '); for (let i = 1; i <= k; i++) { const a = P[i - 1], b = P[i % k], c = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 / deep; d += `A${n(c)} ${n(c)} 0 0 1 ${n(b[0])} ${n(b[1])}`; } return d + 'Z'; };

// ---- ink
let ids = 0;
// A shape: `f` its colour; `dk` its shaded side, `a` how far that comes in (from the right and the bottom); `hi` its lit edge, `b` how far that comes in (from the left and the top); `in` what's drawn inside it, cut to it; `w` its outline
export function S(d, f, { dk, hi, a = [-8, -9], b = [5, 5], in: inside = '', w = 6, st = INK, over = '' } = {}) {
  const id = 'c' + ++ids, out = (t, c) => `<path transform="translate(${t})" fill="${c}" fill-rule="evenodd" d="M-500-500H800V800H-500Z${d}"/>`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${f}"/><g clip-path="url(#${id})">${hi ? out(b, hi) : ''}${dk ? out(a, dk) : ''}${inside}</g>${w ? `<path d="${d}" fill="none" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>` : ''}${over}`;
}
export const P = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
export const L = (d, c = INK, w = 5, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
export const G = (t, ...k) => `<g transform="${t}">${k.join('')}</g>`;
export const flip = (...k) => G('translate(256 0) scale(-1 1)', ...k);
// lettering: ink round it, a solid side going off to `ex`, its face, and a lit top (`hi`, cut at `cut`)
export function T(d, f, { ex = [0, 7], side = INK, w = 9, hi, cut, dk, in: inside = '', st = INK } = {}) {
  const k = Math.ceil(Math.hypot(...ex)), id = 'c' + ++ids; let s = ''; for (const [c, W] of [[st, w], [side, 0]]) for (let i = k; i >= (W ? 0 : 1); i--) s += `<path transform="translate(${n(ex[0] * i / k)} ${n(ex[1] * i / k)})" d="${d}" fill="${c}" ${W ? `stroke="${c}" stroke-width="${W}" stroke-linejoin="round"` : ''}/>`;
  return s + `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${f}"/><g clip-path="url(#${id})">${hi && cut ? `<path d="${cut}" fill="${hi}"/>` : ''}${dk || ''}${inside}</g>`;
}
// things more than one of them has
export const eye = (x, y, r, px = 0, py = 0, o = {}) => S(circ(x, y, r, o.ry || r), '#fff', { dk: '#cfd6e6', a: [0, 4], b: [0, 0], w: o.w || 5 }) + P(circ(x + px, y + py, r * (o.p || 0.5)), o.c || INK) + P(circ(x + px + r * 0.18, y + py - r * 0.2, r * 0.17), '#fff');
export const flame = (x, y, s, t = '') => G(`translate(${x} ${y}) scale(${s}) ${t}`, S('M0 0C-22 0-32-16-28-34C-26-46-16-50-18-68C-6-62 0-54 0-44C6-52 8-66 2-86C22-72 34-50 31-28C29-10 18 0 0 0Z', '#ff7a1a', { dk: '#e0401a', w: 6 / s }), P('M0-4C-12-4-17-13-14-24C-12-31-6-34-6-44C4-38 7-32 8-24C12-28 13-34 12-40C20-28 18-4 0-4Z', '#ffd23a'), P('M1-5C-6-5-8-11-6-17C-4-21-1-22 0-28C7-22 9-5 1-5Z', '#fff6c8'));
export const shine = (d, w = 6, o = 0.85) => L(d, '#fff', w, `opacity="${o}"`);
