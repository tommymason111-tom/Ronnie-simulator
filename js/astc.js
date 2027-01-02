// PICTURES A QUARTER OF THE SIZE ON THE GRAPHICS CHIP (ASTC 4x4), made on the device itself.
//
// A picture on the chip takes 4 bytes a pixel, and a third again for its smaller copies: the pub's sign sheets were 136MB.
// Every iPhone since the 6 (and nearly every Android phone) can draw straight from a picture held as ASTC blocks: 16 bytes
// for each 4 x 4 pixels, 1 byte a pixel. This makes those blocks, on the graphics chip, from the finished sheet.
//
// WHY NOT MADE AHEAD AND DOWNLOADED: nine tenths of the pub's signs (by area) have words on them, in the phone's own
// letters (textures.js FONT: Impact on an iPhone, which has no Arial Black; something else on the machine that made them, and fitText
// breaks the lines by them). Made ahead, every sign's lettering would change. Made here it's this phone's own drawing, any sign, any
// place, nothing to download, and the smaller copies are the chip's own. (What it makes is kept on the phone for the next time: js/keptsheets.js)
//
// HOW GOOD: a block that's all one colour (four in five of them, on a sign) is exact. Any other is one line between two colours
// (192 steps a channel) with 16 steps along it: letters on a background are exactly that. The best line's found by least
// squares, and the 16 pixels' steps by what the chip will really draw. tests/astc.test.mjs measures it.
//
// Only where the picture's own see-through isn't used (userData.solid, set by perf.js for a sheet whose signs are solid). Anything this
// can't do (no ASTC, an old browser, a shader that won't build, a chip that draws the test card wrong): null, and the picture's
// held as it always was. A lost 3D context starts the page again (main.js), which makes them again.
import * as THREE from 'three';
import { breath, dear, asideHere } from './breath.js';
import { settled } from './drawturns.js';
import { keeping, keptSheet, keepSheet, spare } from './keptsheets.js';

// the steps an end colour can take: the nearest one to each of 0..255 (its code, and what it's drawn as), as the ASTC specification
// unpacks them (C.2.13): 192 of them (a trit and six bits), 40 (a quint and three bits) where a block has two pairs of ends, or 48 (a trit
// and four bits) where they've see-through in them as well and 16 steps between
const near = (n, val) => { const out = []; for (let v = 0; v < 256; v++) { let b = 0; for (let c = 1; c < n; c++) if (Math.abs(val(c) - v) < Math.abs(val(b) - v)) b = c; out.push([b, val(b)]); } return out; };
const unpack = (A, B, DC) => (A & 128) | (((DC + B) ^ A) >> 2);
const STEPS = near(192, (c) => { const m = c & 63, f = (k) => (m >> k) & 1; return unpack(m & 1 ? 511 : 0, f(5) << 8 | f(4) << 7 | f(3) << 6 | f(2) << 5 | f(1) << 4 | f(5), (c >> 6) * 5); });
const STEPS48 = near(48, (c) => { const m = c & 15, f = (k) => (m >> k) & 1; return unpack(m & 1 ? 511 : 0, f(3) << 8 | f(2) << 7 | f(1) << 6 | f(3) << 2 | f(2) << 1 | f(1), (c >> 4) * 22); });
const STEPS40 = near(40, (c) => { const b = (c >> 1) & 1, d = (c >> 2) & 1; return unpack(c & 1 ? 511 : 0, d << 8 | b << 7 | d << 2 | b << 1 | d, (c >> 3) * 26); });
// five trits in eight bits (C.2.12): unpacked for all 256, turned round
const TRITS = (() => { const out = new Array(243).fill(-1); for (let T = 0; T < 256; T++) { const b = (k) => (T >> k) & 1; let C, t0, t1, t2, t3, t4;
  if (((T >> 2) & 7) === 7) { C = (T >> 5) << 2 | (T & 3); t4 = t3 = 2; } else { C = T & 31; if (((T >> 5) & 3) === 3) { t4 = 2; t3 = b(7); } else { t4 = b(7); t3 = (T >> 5) & 3; } }
  const c = (k) => (C >> k) & 1; if ((C & 3) === 3) { t2 = 2; t1 = c(4); t0 = c(3) << 1 | (c(2) & ~c(3)); } else if (((C >> 2) & 3) === 3) { t2 = 2; t1 = 2; t0 = C & 3; } else { t2 = c(4); t1 = (C >> 2) & 3; t0 = c(1) << 1 | (c(0) & ~c(1)); }
  const i = t0 + 3 * t1 + 9 * t2 + 27 * t3 + 81 * t4; if (out[i] < 0) out[i] = T; } return out; })();
// ...and three quints in seven
const QUINTS = (() => { const out = new Array(125).fill(-1); for (let Q = 0; Q < 128; Q++) { const b = (k) => (Q >> k) & 1, n = (k) => b(k) ^ 1; let q0, q1, q2;
  if (((Q >> 1) & 3) === 3 && (Q >> 5) === 0) { q2 = b(0) << 2 | (b(4) & n(0)) << 1 | (b(3) & n(0)); q1 = q0 = 4; }
  else { let C; if (((Q >> 1) & 3) === 3) { q2 = 4; C = b(4) << 4 | b(3) << 3 | n(6) << 2 | n(5) << 1 | b(0); } else { q2 = Q >> 5; C = Q & 31; } if ((C & 7) === 5) { q1 = 4; q0 = C >> 3; } else { q1 = C >> 3; q0 = C & 7; } }
  const i = q0 + 5 * q1 + 25 * q2; if (q0 < 5 && q1 < 5 && q2 < 5 && out[i] < 0) out[i] = Q; } return out; })();
// the ways a block can be shared between two pairs of colours (C.2.21): 1024 numbered patterns, the different ones: [which pixels are the second's, its number]
const SHAPES = (() => { const seen = new Set(), out = []; for (let n = 0; n < 1024; n++) { const seed = n + 1024; let r = seed;
  r ^= r >>> 15; r = (r - (r << 17)) >>> 0; r = (r + (r << 7)) >>> 0; r = (r + (r << 4)) >>> 0; r = (r ^ (r >>> 5)) >>> 0; r = (r + (r << 16)) >>> 0; r = (r ^ (r >>> 7)) >>> 0; r = (r ^ (r >>> 3)) >>> 0; r = (r ^ (r << 6)) >>> 0; r = (r ^ (r >>> 17)) >>> 0;
  const sq = (k) => ((r >>> k) & 15) ** 2, h = seed & 2 ? 4 : 5, s1 = seed & 1 ? h : 5, s2 = seed & 1 ? 5 : h, ax = sq(0) >> s1, ay = sq(4) >> s2, bx = sq(8) >> s1, by = sq(12) >> s2; let m = 0;
  for (let i = 0; i < 16; i++) { const x = (i & 3) * 2, y = (i >> 2) * 2; if (((ax * x + ay * y + (r >>> 14)) & 63) < ((bx * x + by * y + (r >>> 10)) & 63)) m |= 1 << i; }
  if (m && m !== 65535 && !seen.has(m) && !seen.has(m ^ 65535)) { seen.add(m); out.push([m, n]); } } return out; })();

const VERT = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
const PARTS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform sampler2D src; uniform usampler2D tab; uniform int lod, shapes; uniform ivec2 size; uniform vec2 cut; out uvec4 o;
vec3 enc(vec3 l) { return floor(mix(1.055 * pow(max(l, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, l * 12.92, lessThanEqual(l, vec3(0.0031308))) * 255.0 + 0.5); }
uint rev(uint v) { v = ((v >> 1) & 0x55555555u) | ((v & 0x55555555u) << 1); v = ((v >> 2) & 0x33333333u) | ((v & 0x33333333u) << 2); v = ((v >> 4) & 0x0f0f0f0fu) | ((v & 0x0f0f0f0fu) << 4);
  v = ((v >> 8) & 0x00ff00ffu) | ((v & 0x00ff00ffu) << 8); return (v >> 16) | (v << 16); }
float stepOf(int w) { int u = (w << 2) | (w >> 2); return float(u > 32 ? u + 1 : u); }
vec3 mixed(vec3 a, vec3 b, int w) { float k = stepOf(w); return floor((floor(((a * 256.0 + 128.0) * (64.0 - k) + (b * 256.0 + 128.0) * k + 32.0) / 64.0)) / 256.0); }
void put(inout uvec2 s, inout int at, uint v, int n) { if (at < 32) { s.x |= v << at; if (at + n > 32) s.y |= v >> (32 - at); } else s.y |= v << (at - 32); at += n; }
vec3 p[16]; mat3 K[16];
// how far a set of colours is from one line (what's left of their spread off it), and the line
float off(vec3 s, mat3 M, float n, out vec3 ax) { ax = vec3(1.0); if (n < 2.0) return 0.0; mat3 C = M - outerProduct(s, s) / n; ax = C[0][0] >= C[1][1] && C[0][0] >= C[2][2] ? C[0] : C[1][1] >= C[2][2] ? C[1] : C[2];
  for (int k = 0; k < 4; k++) { ax = C * ax; float m = max(abs(ax.x), max(abs(ax.y), abs(ax.z))); if (m < 1e-6) { ax = vec3(1.0); return 0.0; } ax /= m; } ax = normalize(ax); return max(0.0, C[0][0] + C[1][1] + C[2][2] - dot(ax, C * ax)); }
// one side of a shared block (the pixels of shape m that are side k): its two ends, 40 steps a channel, and its pixels' steps, 4 along the line
float side(uint m, uint k, vec3 mu, vec3 ax, out uvec3 cA, out uvec3 cB, inout uint ws) {
  float t0 = 1e9, t1 = -1e9, best = 1e18; for (int i = 0; i < 16; i++) if (((m >> i) & 1u) == k) { float t = dot(p[i] - mu, ax); t0 = min(t0, t); t1 = max(t1, t); } vec3 A = mu + ax * t0, B = mu + ax * t1; uint keep = 0u;
  for (int g = 0; g < 3; g++) { uvec3 a, b; vec3 vA, vB; ivec3 iA = ivec3(clamp(A, 0.0, 255.0) + 0.5), iB = ivec3(clamp(B, 0.0, 255.0) + 0.5);
    for (int c = 0; c < 3; c++) { uvec4 q = texelFetch(tab, ivec2(iA[c], 2), 0); a[c] = q.x; vA[c] = float(q.y); q = texelFetch(tab, ivec2(iB[c], 2), 0); b[c] = q.x; vB[c] = float(q.y); }
    if (vB.x + vB.y + vB.z < vA.x + vA.y + vA.z) { vec3 v = vA; vA = vB; vB = v; uvec3 u = a; a = b; b = u; }
    vec3 L[4]; float Z[4]; Z[0] = 0.0; Z[1] = 21.0; Z[2] = 43.0; Z[3] = 64.0; for (int j = 0; j < 4; j++) L[j] = floor((floor(((vA * 256.0 + 128.0) * (64.0 - Z[j]) + (vB * 256.0 + 128.0) * Z[j] + 32.0) / 64.0)) / 256.0);
    float err = 0.0, saa = 0.0, sab = 0.0, sbb = 0.0; vec3 xa = vec3(0.0), xb = vec3(0.0); uint w = 0u;
    for (int i = 0; i < 16; i++) if (((m >> i) & 1u) == k) { int z = 0; float e = 1e18; for (int j = 0; j < 4; j++) { vec3 r = L[j] - p[i]; float f = dot(r, r); if (f < e) { e = f; z = j; } } w |= uint(z) << (2 * i); err += e;
      float y = Z[z] / 64.0, x = 1.0 - y; saa += x * x; sab += x * y; sbb += y * y; xa += x * p[i]; xb += y * p[i]; }
    if (err < best) { best = err; cA = a; cB = b; keep = w; }
    float det = saa * sbb - sab * sab; if (err == 0.0 || abs(det) < 1e-3) break; A = (xa * sbb - xb * sab) / det; B = (xb * saa - xa * sab) / det; }
  ws |= keep; return best; }
uint three(uint a, uint b, uint c) { uint Q = texelFetch(tab, ivec2(int((a >> 3) + 5u * (b >> 3) + 25u * (c >> 3)), 3), 0).x; return (a & 7u) | ((Q & 7u) << 3) | ((b & 7u) << 6) | (((Q >> 3) & 3u) << 9) | ((c & 7u) << 11) | ((Q >> 5) << 14); }
// (one shape looked at: kept if it's one of the four whose two sets of colours are nearest a line each. S, M: the whole block's)
void look(int n, vec3 S, mat3 M, inout vec4 top, inout uvec4 who) {
  uvec4 q = texelFetch(tab, ivec2(n & 255, 4 + (n >> 8)), 0); uint m = q.x | (q.y << 8); vec3 s = vec3(0.0), ax; mat3 T = mat3(0.0); float c = 0.0; for (int i = 0; i < 16; i++) if (((m >> i) & 1u) == 1u) { s += p[i]; T += K[i]; c += 1.0; }
  float r = 0.0; for (int k = 0; k < 2 && r < top.w; k++) { r += off(s, T, c, ax); s = S - s; T = M - T; c = 16.0 - c; } uint id = m | (uint(n) << 16); if (any(equal(who, uvec4(id)))) return;
  if (r < top.x) { top = vec4(r, top.xyz); who = uvec4(id, who.xyz); } else if (r < top.y) { top = vec4(top.x, r, top.yz); who = uvec4(who.x, id, who.yz); } else if (r < top.z) { top = vec4(top.xy, r, top.z); who = uvec4(who.xy, id, who.z); } else if (r < top.w) { top.w = r; who.w = id; } }
// A BLOCK WITH MORE THAN TWO COLOURS IN IT (a red stripe edged in white on black): shared between two lines, if that's nearer than the one (best).
// The likeliest shapes only, or, for the few still not near enough, all of them
bool shared2(inout float best, bool all) {
  vec3 S = vec3(0.0); mat3 M = mat3(0.0); for (int i = 0; i < 16; i++) { K[i] = outerProduct(p[i], p[i]); S += p[i]; M += K[i]; }
  vec4 top = vec4(1e18); uvec4 who = uvec4(0u); ivec4 like[3]; ivec4 id3[3]; for (int g = 0; g < 3; g++) { like[g] = ivec4(99); id3[g] = ivec4(-1); }
  if (!all) {      // three colours as far from each other as the block has, each pixel with its nearest: the block could be any one of them, and a line between the other two
  int f0 = 0, f1 = 0, f2 = 0; float far = -1.0; vec3 mid = S / 16.0; for (int i = 0; i < 16; i++) { vec3 d = p[i] - mid; float f = dot(d, d); if (f > far) { far = f; f0 = i; } }
  far = -1.0; for (int i = 0; i < 16; i++) { vec3 d = p[i] - p[f0]; float f = dot(d, d); if (f > far) { far = f; f1 = i; } }
  far = -1.0; for (int i = 0; i < 16; i++) { vec3 d = p[i] - p[f0], e = p[i] - p[f1]; float f = min(dot(d, d), dot(e, e)); if (f > far) { far = f; f2 = i; } }
  uvec3 set = uvec3(0u); for (int i = 0; i < 16; i++) { vec3 a = p[i] - p[f0], b = p[i] - p[f1], c = p[i] - p[f2]; float x = dot(a, a), y = dot(b, b), z = dot(c, c); if (x <= y && x <= z) set.x |= 1u << i; else if (y <= z) set.y |= 1u << i; else set.z |= 1u << i; }
  // the few shapes most like each of those (counted by the pixels that differ), then of those the four whose two sets are nearest a line each
  for (int n = 0; n < shapes; n++) { uvec4 q = texelFetch(tab, ivec2(n & 255, 4 + (n >> 8)), 0); uvec3 v = set ^ uvec3(q.x | (q.y << 8)); v -= (v >> 1) & 0x5555u; v = (v & 0x3333u) + ((v >> 2) & 0x3333u); v = (v + (v >> 4)) & 0x0f0fu; ivec3 h = ivec3((v + (v >> 8)) & 31u); h = min(h, 16 - h);
    for (int g = 0; g < 3; g++) if (h[g] < like[g].w) { ivec4 L = like[g], I = id3[g]; int x = h[g]; if (x < L.x) { like[g] = ivec4(x, L.xyz); id3[g] = ivec4(n, I.xyz); } else if (x < L.y) { like[g] = ivec4(L.x, x, L.yz); id3[g] = ivec4(I.x, n, I.yz); } else if (x < L.z) { like[g] = ivec4(L.xy, x, L.z); id3[g] = ivec4(I.xy, n, I.z); } else { like[g].w = x; id3[g].w = n; } } } }
  int many = all ? shapes : 12; for (int j = 0; j < many; j++) { int n = all ? j : id3[j >> 2][j & 3]; if (n >= 0) look(n, S, M, top, who); }
  bool got = false;
  for (int j = 0; j < 4; j++) { if (top[j] >= best) break; uint m = who[j] & 65535u; vec3 s = vec3(0.0); mat3 T = mat3(0.0); float c = 0.0; for (int i = 0; i < 16; i++) if (((m >> i) & 1u) == 1u) { s += p[i]; T += K[i]; c += 1.0; }
    uvec3 E[4]; uint w = 0u; float e = 0.0; for (uint k = 0u; k < 2u && e < best; k++) { vec3 z = k == 1u ? s : S - s, ax; float h = k == 1u ? c : 16.0 - c; off(z, k == 1u ? T : M - T, h, ax); uvec3 a, b; e += side(m, k, z / h, ax, a, b, w); E[k * 2u] = a; E[k * 2u + 1u] = b; }
    if (e < best) { best = e; got = true; int n = int(who[j] >> 16); uvec4 q = texelFetch(tab, ivec2(n & 255, 4 + (n >> 8)), 0); uint seed = q.z | (q.w << 8);
      uvec2 x; for (int k = 0; k < 2; k++) { uvec3 a = E[k * 2], b = E[k * 2 + 1]; x[k] = three(a.r, b.r, a.g) | (three(b.g, a.b, b.b) << 16); }
      o = uvec4(0x42u | (1u << 11) | (seed << 13) | (8u << 25) | (x.x << 29), (x.x >> 3) | (x.y << 29), x.y >> 3, rev(w)); } }
  return got; }
`;
const FRAG = PARTS + `void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) * 4; vec3 lo = vec3(1.0), hi = vec3(0.0), mu = vec3(0.0);
  for (int i = 0; i < 16; i++) { p[i] = texelFetch(src, min(at + ivec2(i & 3, i >> 2), size - 1), lod).rgb; lo = min(lo, p[i]); hi = max(hi, p[i]); }
  if (lo == hi) { uvec3 c = uvec3(enc(lo)) * 257u; o = uvec4(0xfffffdfcu, 0xffffffffu, c.r | (c.g << 16), c.b | 0xffff0000u); return; }      // (all one colour: exact)
  // the line through the block's colours: the way they're spread the most
  for (int i = 0; i < 16; i++) { p[i] = enc(p[i]); mu += p[i]; } mu /= 16.0; vec3 d0 = vec3(0.0), d1 = vec3(0.0);
  for (int i = 0; i < 16; i++) { vec3 d = p[i] - mu; d0 += d * d; d1 += d.xxy * d.yzz; }
  mat3 C = mat3(d0.x, d1.x, d1.y, d1.x, d0.y, d1.z, d1.y, d1.z, d0.z); vec3 ax = d0.x >= d0.y && d0.x >= d0.z ? C[0] : d0.y >= d0.z ? C[1] : C[2];
  for (int k = 0; k < 8; k++) { ax = C * ax; float m = max(abs(ax.x), max(abs(ax.y), abs(ax.z))); if (m < 1e-6) { ax = vec3(1.0); break; } ax /= m; }
  ax = normalize(ax); if (ax.x + ax.y + ax.z < 0.0) ax = -ax; float t0 = 1e9, t1 = -1e9; for (int i = 0; i < 16; i++) { float t = dot(p[i] - mu, ax); t0 = min(t0, t); t1 = max(t1, t); }
  vec3 A = mu + ax * t0, B = mu + ax * t1; float best = 1e18; uvec3 bA = uvec3(0u), bB = uvec3(0u); int bw[16];
  for (int k = 0; k < 4; k++) {
    // its two ends, as they can be held; the second the brighter (the specification reads them another way round otherwise)
    uvec3 cA, cB; vec3 vA, vB; ivec3 iA = ivec3(clamp(A, 0.0, 255.0) + 0.5), iB = ivec3(clamp(B, 0.0, 255.0) + 0.5);
    for (int c = 0; c < 3; c++) { uvec4 q = texelFetch(tab, ivec2(iA[c], 0), 0); cA[c] = q.x; vA[c] = float(q.y); q = texelFetch(tab, ivec2(iB[c], 0), 0); cB[c] = q.x; vB[c] = float(q.y); }
    if (vB.x + vB.y + vB.z < vA.x + vA.y + vA.z) { vec3 v = vA; vA = vB; vB = v; uvec3 u = cA; cA = cB; cB = u; }
    // each pixel's step along it, by what will be drawn
    vec3 D = vB - vA; float dd = max(dot(D, D), 1e-6), err = 0.0, saa = 0.0, sab = 0.0, sbb = 0.0; vec3 xa = vec3(0.0), xb = vec3(0.0); int ws[16];
    for (int i = 0; i < 16; i++) { int g = int(clamp(dot(p[i] - vA, D) / dd, 0.0, 1.0) * 15.0 + 0.5), w = g; float e = 1e18;
      for (int j = max(g - 1, 0); j <= min(g + 1, 15); j++) { vec3 r = mixed(vA, vB, j) - p[i]; float f = dot(r, r); if (f < e) { e = f; w = j; } }
      ws[i] = w; err += e; float b = stepOf(w) / 64.0, a = 1.0 - b; saa += a * a; sab += a * b; sbb += b * b; xa += a * p[i]; xb += b * p[i]; }
    if (err < best) { best = err; bA = cA; bB = cB; bw = ws; }
    // the best ends for those steps, for the next go
    float det = saa * sbb - sab * sab; if (err == 0.0 || abs(det) < 1e-4) break; A = (xa * sbb - xb * sab) / det; B = (xb * saa - xa * sab) / det;
  }
  bool two = false; for (int k = 0; k < 2; k++) if (best > (k == 0 ? cut.x : cut.y)) { if (shared2(best, k == 1)) two = true; } else break;
  if (two) return;
  // packed: 4 x 4 steps of 16, one set of ends, plain colour; the ends as a run of six (trit + 6 bits); the steps from the far end backwards
  uvec2 s = uvec2(0x242u | (8u << 13), 0u); int n = 17; uint v[6]; v[0] = bA.r; v[1] = bB.r; v[2] = bA.g; v[3] = bB.g; v[4] = bA.b; v[5] = bB.b;
  uint T = texelFetch(tab, ivec2(int((v[0] >> 6) + 3u * (v[1] >> 6) + 9u * (v[2] >> 6) + 27u * (v[3] >> 6) + 81u * (v[4] >> 6)), 1), 0).x, U = texelFetch(tab, ivec2(int(v[5] >> 6), 1), 0).x;
  put(s, n, v[0] & 63u, 6); put(s, n, T & 3u, 2); put(s, n, v[1] & 63u, 6); put(s, n, (T >> 2) & 3u, 2); put(s, n, v[2] & 63u, 6); put(s, n, (T >> 4) & 1u, 1); put(s, n, v[3] & 63u, 6); put(s, n, (T >> 5) & 3u, 2); put(s, n, v[4] & 63u, 6); put(s, n, T >> 7, 1);
  put(s, n, v[5] & 63u, 6); put(s, n, U & 3u, 2);
  uint w0 = 0u, w1 = 0u; for (int i = 0; i < 8; i++) { w0 |= uint(bw[i]) << (4 * i); w1 |= uint(bw[8 + i]) << (4 * i); }
  o = uvec4(s.x, s.y, rev(w1), rev(w0));
}`;
// WHAT A SHEET'S CALLED, by what's on it (keptsheets.js): each CELL x CELL pixels of it, as the chip has them, worked into four numbers. Every step can be undone, so one pixel different is always different numbers.
// (a colour as the chip reads it, its square root in 1023 steps: each of the 256 there can be is at least two from the next. Its see-through isn't used, here or by FRAG)
const CELL = 32, FRAG_NAME = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D src; uniform ivec2 size; out uvec4 o;
void main() { ivec2 at = ivec2(gl_FragCoord.xy) * ${CELL}, to = min(at + ${CELL}, size); uvec4 h = uvec4(0x9e3779b9u, 0x85ebca6bu, 0xc2b2ae35u, 0x27d4eb2fu);
  for (int y = at.y; y < to.y; y++) for (int x = at.x; x < to.x; x++) { uvec3 v = uvec3(sqrt(texelFetch(src, ivec2(x, y), 0).rgb) * 1023.0 + 0.5);
    h = (h ^ (v.r | (v.g << 10) | (v.b << 20))) * uvec4(0x9e3779b1u, 0x85ebca77u, 0xc2b2ae3du, 0x27d4eb2du); h ^= h >> 15; }
  o = h; }`;
// Drawn over what FRAG made of a see-through picture (which it takes for solid): only the blocks with any see-through in them
const FRAG_SEE = PARTS + `// A BLOCK WITH SEE-THROUGH IN IT (the tops of the trees against the sky, a letter's edge): one line through colour and see-through together, either
// 16 steps along it and 48 a channel at its ends or 8 and 192; or shared between two lines, 4 steps along each and 40 a channel: what's solid on
// one, what isn't on the other, which is one colour, lighter to darker, and its see-through. Whichever's nearest. A pixel's colour counts for as much
// as it's seen; not for nothing where it isn't seen at all, if one next to it is, as they're mixed when it's drawn bigger
vec4 s4[16]; float seen[16]; float T4[16];
bool in4(int i, uint m, uint k) { return ((m >> i) & 1u) == k; }
// (how far along the way they're spread the most each of the pixels of side k of m is, 0..1, and the ends of the line through them)
void ends4(uint m, uint k, inout vec4 A, inout vec4 B) { vec3 xa = vec3(0.0), xb = vec3(0.0); float aa = 0.0, ab = 0.0, bb = 0.0, ca = 0.0, ya = 0.0, yb = 0.0, za = 0.0, zb = 0.0;
  for (int i = 0; i < 16; i++) if (in4(i, m, k)) { float b = T4[i], a = 1.0 - b, w = seen[i]; aa += w * a * a; ab += w * a * b; bb += w * b * b; xa += w * a * s4[i].rgb; xb += w * b * s4[i].rgb; ya += a * a; ca += a * b; yb += b * b; za += a * s4[i].a; zb += b * s4[i].a; }
  float d = aa * bb - ab * ab; if (abs(d) > 1e-3) { A.rgb = (xa * bb - xb * ab) / d; B.rgb = (xb * aa - xa * ab) / d; } d = ya * yb - ca * ca; if (abs(d) > 1e-3) { A.a = (za * yb - zb * ca) / d; B.a = (zb * ya - za * ca) / d; } }
void line4(uint m, uint k, out vec4 A, out vec4 B) {
  vec3 mu = vec3(0.0); float am = 0.0, sw = 0.0, n = 0.0; for (int i = 0; i < 16; i++) if (in4(i, m, k)) { mu += seen[i] * s4[i].rgb; sw += seen[i]; am += s4[i].a; n += 1.0; } mu /= sw; am /= n;
  mat4 C = mat4(0.0); vec4 v[16]; for (int i = 0; i < 16; i++) if (in4(i, m, k)) { v[i] = vec4(sqrt(seen[i]) * (s4[i].rgb - mu), 1.7 * (s4[i].a - am)); C += outerProduct(v[i], v[i]); }
  vec4 ax = C[3]; float top = C[3][3]; for (int c = 0; c < 3; c++) if (C[c][c] > top) { top = C[c][c]; ax = C[c]; }
  for (int g = 0; g < 8; g++) { ax = C * ax; float x = max(max(abs(ax.x), abs(ax.y)), max(abs(ax.z), abs(ax.w))); if (x < 1e-6) { ax = vec4(1.0); break; } ax /= x; }
  float t0 = 1e9, t1 = -1e9; for (int i = 0; i < 16; i++) if (in4(i, m, k)) { T4[i] = dot(v[i], ax); t0 = min(t0, T4[i]); t1 = max(t1, T4[i]); } for (int i = 0; i < 16; i++) if (in4(i, m, k)) T4[i] = (T4[i] - t0) / max(t1 - t0, 1e-6);
  A = B = vec4(mu, am); ends4(m, k, A, B); }
float miss(vec4 r, int i) { return seen[i] * dot(r.rgb, r.rgb) + 3.0 * r.a * r.a; }
vec4 between(vec4 a, vec4 b, float z) { return floor((floor(((a * 256.0 + 128.0) * (64.0 - z) + (b * 256.0 + 128.0) * z + 32.0) / 64.0)) / 256.0); }
void put4(inout uvec4 s, inout int at, uint v, int n) { int i = at >> 5, k = at & 31; s[i] |= v << k; if (k + n > 32) s[i + 1] |= v >> (32 - k); at += n; }
// the side of a shared block that isn't solid: a colour, how dark it is at the other end, and the see-through at each
float fade(uint m, uint k, out uvec3 cA, out uvec3 cB, inout uint ws) {
  vec4 A, B; { vec3 mu = vec3(0.0); float sw = 0.0, a0 = 255.0, a1 = 0.0; for (int i = 0; i < 16; i++) if (in4(i, m, k)) { mu += seen[i] * s4[i].rgb; sw += seen[i]; a0 = min(a0, s4[i].a); a1 = max(a1, s4[i].a); }      // (from the least see-through to the most, to begin with)
    A = vec4(mu / sw, a0); B = vec4(mu / sw, a1); for (int i = 0; i < 16; i++) if (in4(i, m, k)) T4[i] = (s4[i].a - a0) / max(a1 - a0, 1.0); ends4(m, k, A, B); } float best = 1e18; uint keep = 0u;
  for (int g = 0; g < 3; g++) { if (dot(A.rgb, A.rgb) > dot(B.rgb, B.rgb)) { vec4 x = A; A = B; B = x; } float S = dot(B.rgb, B.rgb) < 1.0 ? 255.0 : clamp(256.0 * dot(max(A.rgb, 0.0), B.rgb) / dot(B.rgb, B.rgb), 0.0, 255.0); vec3 E = vec3(S, A.a, B.a);
    uvec3 a, b; vec3 c, e; for (int n = 0; n < 3; n++) { uvec4 q = texelFetch(tab, ivec2(int(clamp(B[n], 0.0, 255.0) + 0.5), 2), 0); a[n] = q.x; c[n] = float(q.y); q = texelFetch(tab, ivec2(int(clamp(E[n], 0.0, 255.0) + 0.5), 2), 0); b[n] = q.x; e[n] = float(q.y); }
    vec4 lo = vec4(floor(c * e.x / 256.0), e.y), hi = vec4(c, e.z), L[4]; float Z[4]; Z[0] = 0.0; Z[1] = 21.0; Z[2] = 43.0; Z[3] = 64.0; for (int j = 0; j < 4; j++) L[j] = between(lo, hi, Z[j]);
    float err = 0.0; uint w = 0u; for (int i = 0; i < 16; i++) if (in4(i, m, k)) { float f = 1e18; int z = 0; for (int j = 0; j < 4; j++) { float x = miss(L[j] - s4[i], i); if (x < f) { f = x; z = j; } } err += f; w |= uint(z) << (2 * i); T4[i] = Z[z] / 64.0; }
    if (err < best) { best = err; cA = a; cB = b; keep = w; } if (err == 0.0) break; A = lo; B = hi; ends4(m, k, A, B); }
  ws |= keep; return best; }
bool sharedClear(inout float best) {
  // which pixels aren't solid, are barely there, aren't there at all: the shapes most like each
  uvec3 set = uvec3(0u); for (int i = 0; i < 16; i++) { float a = s4[i].a; if (a < 255.0) set.x |= 1u << i; if (a < 128.0) set.y |= 1u << i; if (a == 0.0) set.z |= 1u << i; }
  ivec4 like[3]; ivec4 id3[3]; for (int g = 0; g < 3; g++) { like[g] = ivec4(99); id3[g] = ivec4(-1); }
  for (int n = 0; n < shapes; n++) { uvec4 q = texelFetch(tab, ivec2(n & 255, 4 + (n >> 8)), 0); uvec3 v = set ^ uvec3(q.x | (q.y << 8)); v -= (v >> 1) & 0x5555u; v = (v & 0x3333u) + ((v >> 2) & 0x3333u); v = (v + (v >> 4)) & 0x0f0fu; ivec3 h = ivec3((v + (v >> 8)) & 31u); h = min(h, 16 - h);
    for (int g = 0; g < 3; g++) if (h[g] < like[g].w) { ivec4 L = like[g], I = id3[g]; int x = h[g]; if (x < L.x) { like[g] = ivec4(x, L.xyz); id3[g] = ivec4(n, I.xyz); } else if (x < L.y) { like[g] = ivec4(L.x, x, L.yz); id3[g] = ivec4(I.x, n, I.yz); } else if (x < L.z) { like[g] = ivec4(L.xy, x, L.z); id3[g] = ivec4(I.xy, n, I.z); } else { like[g].w = x; id3[g].w = n; } } }
  bool got = false; for (int i = 0; i < 16; i++) p[i] = s4[i].rgb;
  for (int j = 0; j < 12; j++) { int n = id3[j >> 2][j & 3]; if (n < 0) continue; bool again = false; for (int i = 0; i < (j >> 2) * 4; i++) if (id3[i >> 2][i & 3] == n) again = true; if (again) continue;
    uvec4 q = texelFetch(tab, ivec2(n & 255, 4 + (n >> 8)), 0); uint m = q.x | (q.y << 8), seed = q.z | (q.w << 8), w = 0u, M = 0u; float e = 0.0; uint E[12];
    for (uint k = 0u; k < 2u && e < best; k++) { bool solid = true; vec3 sm = vec3(0.0), ax; mat3 T = mat3(0.0); float c = 0.0; for (int i = 0; i < 16; i++) if (in4(i, m, k)) { if (s4[i].a < 255.0) solid = false; sm += p[i]; T += outerProduct(p[i], p[i]); c += 1.0; }
      uvec3 a, b; int o6 = int(k) * 6; if (solid) { off(sm, T, c, ax); e += side(m, k, sm / c, ax, a, b, w); for (int x = 0; x < 3; x++) { E[o6 + x * 2] = a[x]; E[o6 + x * 2 + 1] = b[x]; } } else { e += fade(m, k, a, b, w); M |= 2u << (2u * k); for (int x = 0; x < 3; x++) { E[o6 + x] = a[x]; E[o6 + 3 + x] = b[x]; } } }
    if (e < best) { best = e; got = true; uvec2 x; for (int k = 0; k < 2; k++) x[k] = three(E[k * 6], E[k * 6 + 1], E[k * 6 + 2]) | (three(E[k * 6 + 3], E[k * 6 + 4], E[k * 6 + 5]) << 16);
      uint f = M == 0u ? 32u : M == 10u ? 40u : 3u | (M << 4);      // (what each side is: both the same kind, or one of each)
      o = uvec4(0x42u | (1u << 11) | (seed << 13) | ((f & 63u) << 23) | (x.x << 29), (x.x >> 3) | (x.y << 29), (x.y >> 3) | ((f >> 6) << 30), rev(w)); } }
  return got; }
void through(float most) {
  for (int i = 0; i < 16; i++) { float r = max(s4[i].a / 255.0, 0.35 * most); seen[i] = r * r + 1e-5; }
  vec4 A0, B0; line4(0u, 0u, A0, B0); float best = 1e18; uint bv[8]; int bw[16], bk = 0;
  for (int kind = 0; kind < 2; kind++) { vec4 A = A0, B = B0; int row = kind == 0 ? 8 : 0, N = kind == 0 ? 16 : 8;
    for (int g = 0; g < 4; g++) { uvec4 a, b; vec4 vA, vB; ivec4 iA = ivec4(clamp(A, 0.0, 255.0) + 0.5), iB = ivec4(clamp(B, 0.0, 255.0) + 0.5);
      for (int c = 0; c < 4; c++) { uvec4 q = texelFetch(tab, ivec2(iA[c], row), 0); a[c] = q.x; vA[c] = float(q.y); q = texelFetch(tab, ivec2(iB[c], row), 0); b[c] = q.x; vB[c] = float(q.y); }
      if (vB.x + vB.y + vB.z < vA.x + vA.y + vA.z) { vec4 x = vA; vA = vB; vB = x; uvec4 u = a; a = b; b = u; }
      vec4 L[16]; float Z[16]; for (int j = 0; j < N; j++) { int u = kind == 0 ? (j << 2) | (j >> 2) : (j << 3) | j; Z[j] = float(u > 32 ? u + 1 : u); L[j] = between(vA, vB, Z[j]); }
      float err = 0.0; int ws[16]; for (int i = 0; i < 16; i++) { float e = 1e18; for (int j = 0; j < N; j++) { float f = miss(L[j] - s4[i], i); if (f < e) { e = f; ws[i] = j; } } err += e; T4[i] = Z[ws[i]] / 64.0; }
      if (err < best) { best = err; bk = kind; bw = ws; for (int c = 0; c < 4; c++) { bv[c * 2] = a[c]; bv[c * 2 + 1] = b[c]; } }
      if (err == 0.0) break; A = vA; B = vB; ends4(0u, 0u, A, B); } }
  if (best > cut.x * 0.1 && sharedClear(best)) return;
  int n = bk == 0 ? 4 : 6, at = 17; uvec4 s = uvec4((bk == 0 ? 0x242u : 0x53u) | (12u << 13), 0u, 0u, 0u); uint lo = (1u << n) - 1u;
  uint T = texelFetch(tab, ivec2(int((bv[0] >> n) + 3u * (bv[1] >> n) + 9u * (bv[2] >> n) + 27u * (bv[3] >> n) + 81u * (bv[4] >> n)), 1), 0).x, U = texelFetch(tab, ivec2(int((bv[5] >> n) + 3u * (bv[6] >> n) + 9u * (bv[7] >> n)), 1), 0).x;
  put4(s, at, bv[0] & lo, n); put4(s, at, T & 3u, 2); put4(s, at, bv[1] & lo, n); put4(s, at, (T >> 2) & 3u, 2); put4(s, at, bv[2] & lo, n); put4(s, at, (T >> 4) & 1u, 1); put4(s, at, bv[3] & lo, n); put4(s, at, (T >> 5) & 3u, 2); put4(s, at, bv[4] & lo, n); put4(s, at, T >> 7, 1);
  put4(s, at, bv[5] & lo, n); put4(s, at, U & 3u, 2); put4(s, at, bv[6] & lo, n); put4(s, at, (U >> 2) & 3u, 2); put4(s, at, bv[7] & lo, n); put4(s, at, (U >> 4) & 1u, 1);
  uvec4 w = uvec4(0u); int wa = 0, wn = bk == 0 ? 4 : 3; for (int i = 0; i < 16; i++) put4(w, wa, uint(bw[i]), wn); o = uvec4(s.x, s.y, s.z | rev(w.y), rev(w.x)); }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) * 4; float a0 = 1.0; bool same = true;
  for (int i = 0; i < 16; i++) { s4[i] = texelFetch(src, min(at + ivec2(i & 3, i >> 2), size - 1), lod); a0 = min(a0, s4[i].a); same = same && s4[i] == s4[0]; }
  if (a0 == 1.0) discard; for (int i = 0; i < 16; i++) s4[i] = vec4(enc(s4[i].rgb), floor(s4[i].a * 255.0 + 0.5));
  if (same) { uvec4 c = uvec4(s4[0]) * 257u; o = uvec4(0xfffffdfcu, 0xffffffffu, c.r | (c.g << 16), c.b | (c.a << 16)); return; }
  float most = 0.0; for (int i = 0; i < 36; i++) most = max(most, texelFetch(src, clamp(at + ivec2(i % 6, i / 6) - 1, ivec2(0), size - 1), lod).a);      // (the most there is of anything in it or next to it)
  through(most);
}`;
// A BODY'S SURFACE DETAIL (its normal map: which way each point of the skin faces) is no picture: a line between two colours bends every
// slope that isn't on it. So it's held as the two numbers that matter, across and up, each on its own with 8 steps a block and
// 11-bit ends (EAC RG11, the same 16 bytes for 4 x 4 pixels; every iPhone has it), and how far it faces out is worked out as it's drawn:
// a direction is one long, so two sides give the third (THREE.ShaderChunk below, for materials that say RS_RG). Each point is made one long
// first, as the shader does after: exactly the same direction. The 16 tables of steps: the four up; the four down are one more each
const FRAG_RG = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D src; uniform int lod; uniform ivec2 size; out uvec4 o;
const vec4 T[16] = vec4[16](vec4(2, 5, 8, 14), vec4(2, 6, 9, 12), vec4(1, 4, 7, 12), vec4(1, 3, 5, 12), vec4(2, 5, 7, 11), vec4(2, 6, 8, 10), vec4(3, 6, 7, 10), vec4(2, 4, 7, 10),
  vec4(1, 5, 7, 9), vec4(1, 4, 7, 9), vec4(1, 3, 7, 9), vec4(1, 4, 6, 9), vec4(2, 3, 6, 9), vec4(0, 1, 2, 9), vec4(3, 5, 7, 8), vec4(2, 4, 6, 8));
uint swap(uint v) { return (v >> 24) | ((v >> 8) & 0xff00u) | ((v << 8) & 0xff0000u) | (v << 24); }
uvec2 side(float v[16]) {
  float lo = 1e9, hi = -1e9, sum = 0.0, best = 1e18; for (int i = 0; i < 16; i++) { lo = min(lo, v[i]); hi = max(hi, v[i]); sum += v[i]; } int bt = 0, bm = 0; float bb = 0.0;
  for (int t = 0; t < 16; t++) { vec4 P = T[t] + 0.5; float m0 = floor((hi - lo) / (16.0 * P.w)), last = -1.0;
    for (int j = 0; j < 3; j++) { float m = clamp(m0 + float(j) - (m0 > 1.0 ? 1.0 : 0.0), 0.0, 15.0); if (m == last) continue; last = m; float s = m == 0.0 ? 1.0 : m * 8.0;
      for (int g = 0; g < 2; g++) { float c = g == 0 ? (lo + hi) * 0.5 : sum / 16.0, b = clamp(floor((c + 0.5 * s - 4.0) / 8.0 + 0.5), 0.0, 255.0), z = b * 8.0 + 4.0 - 0.5 * s, e = 0.0;
        for (int i = 0; i < 16 && e < best; i++) { vec4 d = abs(abs(v[i] - z) - P * s); float q = min(min(d.x, d.y), min(d.z, d.w)); e += q * q; }
        if (e < best) { best = e; bt = t; bm = int(m); bb = b; } } } }
  vec4 P = T[bt] + 0.5; float s = bm == 0 ? 1.0 : float(bm) * 8.0, z = bb * 8.0 + 4.0 - 0.5 * s; uvec2 w = uvec2((uint(bb) << 24) | (uint(bm) << 20) | (uint(bt) << 16), 0u);
  for (int i = 0; i < 16; i++) { float x = v[i] - z; vec4 d = abs(abs(x) - P * s); uint q = 0u; float e = d.x; if (d.y < e) { e = d.y; q = 1u; } if (d.z < e) { e = d.z; q = 2u; } if (d.w < e) q = 3u; if (x > 0.0) q += 4u;
    int at = 45 - 3 * ((i & 3) * 4 + (i >> 2)); if (at >= 32) w.x |= q << (at - 32); else { w.y |= q << at; if (at > 29) w.x |= q >> (32 - at); } }
  return uvec2(swap(w.x), swap(w.y)); }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) * 4; float X[16], Y[16];
  for (int i = 0; i < 16; i++) { vec3 n = texelFetch(src, min(at + ivec2(i & 3, i >> 2), size - 1), lod).xyz * 2.0 - 1.0; n.z = max(n.z, 0.0); float l = length(n); n = l < 0.02 ? vec3(0.0, 0.0, 1.0) : n / l; X[i] = (n.x * 0.5 + 0.5) * 2047.0; Y[i] = (n.y * 0.5 + 0.5) * 2047.0; }
  o = uvec4(side(X), side(Y)); }`;
// (its blue is always nothing: a real one never is, so the same shader draws either, whichever's on the chip)
{ const C = THREE.ShaderChunk, was = 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;';
  if (C.normal_fragment_maps.includes(was)) C.normal_fragment_maps = C.normal_fragment_maps.replace(was, `${was}\n#ifdef RS_RG\n\tif (mapN.z < -0.99) mapN.z = sqrt(max(0.0, 1.0 - dot(mapN.xy, mapN.xy)));\n#endif`); }
export const canRG = () => THREE.ShaderChunk.normal_fragment_maps.includes('RS_RG');

// the kinds: signs' sheets, people's skin (a photo: a finer search was a tenth of a decibel better, at five times the work), and surface detail
const KINDS = {
  sign: { frag: FRAG, format: THREE.RGBA_ASTC_4x4_Format, cut: [500, 1500] },
  skin: { frag: FRAG, format: THREE.RGBA_ASTC_4x4_Format, cut: [500, 1500] },
  level: { frag: FRAG, format: THREE.RGBA_ASTC_4x4_Format, cut: [500, 1500] },
  clear: { frag: FRAG_SEE, over: 'level', format: THREE.RGBA_ASTC_4x4_Format, cut: [500, 1500] },      // (its see-through's used. The rest's isn't, whatever it is, and they're solid)
  name: { frag: FRAG_NAME },      // (not a way of squeezing: what a sheet's called)
  relief: { frag: FRAG_RG, format: 'COMPRESSED_RG11_EAC', cut: [0, 0] },
};
const KIT = new WeakMap();      // (each renderer's own: the shaders, their table, where the blocks are drawn; a shader that's false: it can't)
function baseOf(renderer) { let k = KIT.get(renderer); if (!k) { const gl = renderer.getContext(); KIT.set(renderer, k = { gl, by: new Map(), going: new Map(), vao: gl.createVertexArray(), fb: gl.createFramebuffer(), tab: null, out: null, W: 0, H: 0, buf: null }); } return k; }
// (that renderer's shader for a kind, tried on the test card first; or false)
const kitOf = (renderer, kind) => { const k = KIT.get(renderer); return !!k && !k.gl.isContextLost() && k.by.get(KINDS[kind].frag) || false; };
// (made and tried once, before the first picture of its kind. Its first go is the slow one, while the chip makes the shader ready: the page isn't held up for it)
const MAKING = new WeakMap();
function makeKit(renderer, kind) { const M = MAKING.get(renderer) || MAKING.set(renderer, new Map()).get(renderer), F = KINDS[kind].frag; if (!M.has(F)) M.set(F, tryKit(renderer, kind).finally(() => M.delete(F))); return M.get(F); }
async function tryKit(renderer, kind) {
  const K = KINDS[kind], gl = renderer.getContext(); let base, k = false; if (!(gl instanceof WebGL2RenderingContext) || gl.isContextLost()) return false;
  base = baseOf(renderer); if (base.by.has(K.frag)) return base.by.get(K.frag); const under = K.over ? await makeKit(renderer, K.over) : null; if (under === false) return false; await asideHere(); if (base.by.has(K.frag)) return base.by.get(K.frag);
  try { if (K.frag !== FRAG_RG) { const x = gl.getExtension('WEBGL_compressed_texture_astc'); if (x && (!x.getSupportedProfiles || x.getSupportedProfiles().includes('ldr'))) k = build(gl, base, K.frag); }
    else { const x = gl.getExtension('WEBGL_compressed_texture_etc'); if (x && canRG()) { gl.COMPRESSED_RG11_EAC = x.COMPRESSED_RG11_EAC; k = build(gl, base, FRAG_RG); } } } catch (e) { console.warn('astc', e); }      // (three.js r170 doesn't know EAC RG11: it looks a format it doesn't know up on the context by name)
  if (k) k.under = under;
  if (k) { let ok = false; try { ok = await (K.frag === FRAG_RG ? testRelief(renderer, k) : testCard(renderer, k, !!under)); } catch (e) { console.warn('astc', e); } if (!ok) { console.warn('astc: this chip drew the test card wrong, so its pictures are held as they were'); gl.deleteProgram(k.pr); k = false; } }
  if (!gl.isContextLost()) base.by.set(K.frag, k); return k;
}
const plain = (gl, t) => { gl.bindTexture(gl.TEXTURE_2D, t); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); };
// (a shader set going, not waited for: early's asks, or build's)
function start(gl, frag) { const pr = gl.createProgram(); for (const [ty, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); gl.deleteShader(s); } gl.linkProgram(pr); return pr; }
// (behind the loading screen: they're made ready beside the page, where the browser can, rather than with everything held up)
async function early(renderer, kinds, next = []) {
  const gl = renderer.getContext(), x = gl instanceof WebGL2RenderingContext && gl.getExtension('KHR_parallel_shader_compile'); if (!x) return; const base = baseOf(renderer), t0 = performance.now(), on = [];
  const go = (K) => { if (base.by.has(K)) return null; if (!base.going.has(K)) base.going.set(K, start(gl, K)); return base.going.get(K); }, fragsOf = (k) => (KINDS[k].over ? fragsOf(KINDS[k].over) : []).concat(KINDS[k].frag);
  for (const K of new Set(kinds.flatMap(fragsOf))) { const pr = go(K); if (pr) on.push(pr); }
  for (const K of new Set(next.flatMap(fragsOf))) go(K);      // (wanted after these: set going, not waited for)
  while (on.some(pr => !gl.getProgramParameter(pr, x.COMPLETION_STATUS_KHR)) && performance.now() - t0 < 5000 && !gl.isContextLost()) await new Promise(r => setTimeout(r, 8));
}
function build(gl, base, frag) {
  const pr = base.going.get(frag) || start(gl, frag); base.going.delete(frag);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('astc shader: ' + gl.getProgramInfoLog(pr));
  if (frag !== FRAG_RG && frag !== FRAG_NAME && !base.tab) { const px = new Uint8Array(256 * 9 * 4), row = (r, l, f) => l.forEach((x, i) => px.set(f(x), (r * 256 + i) * 4)); row(0, STEPS, (x) => x); row(1, TRITS, (x) => [x]); row(2, STEPS40, (x) => x); row(3, QUINTS, (x) => [x]); row(4, SHAPES, ([m, n]) => [m & 255, m >> 8, n & 255, n >> 8]); row(8, STEPS48, (x) => x);
    base.tab = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); plain(gl, base.tab); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, 256, 9, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, px); }
  return { pr, base, u: Object.fromEntries(['src', 'tab', 'lod', 'size', 'shapes', 'cut'].map(n => [n, gl.getUniformLocation(pr, n)])) };
}

const blocksOf = (w, h) => ((w + 3) >> 2) * ((h + 3) >> 2);
// (all a picture's sizes, one after another in one lot of memory: [across, down, where its blocks start], and how much that is)
function sizesOf(w, h, levels) { const sizes = []; let total = 0; for (let i = 0; i < levels; i++) { const W = Math.max(1, w >> i), H = Math.max(1, h >> i); sizes.push([W, H, total]); total += blocksOf(W, H) * 16; } return { sizes, total }; }
const mipsOf = (buf, sizes) => sizes.map(([W, H, at]) => ({ data: new Uint8Array(buf, at, blocksOf(W, H) * 16), width: W, height: H }));
// the picture t (already on the chip, its smaller copies made) turned into blocks, all its sizes: [{ data, width, height }], or null.
// most(): how many blocks to do before stopping for a breath (yield: the next lot when it's asked for); none: all in one go
function* blocks(renderer, k, kind, t, w, h, levels, most = null, wait = false) {
  const gl = renderer.getContext(), B = k.base, src = renderer.properties.get(t).__webglTexture; if (!src) return null;
  const { sizes, total } = sizesOf(w, h, levels), free = !B.busy && !wait, P = wait ? { out: null, W: 0, H: 0 } : B; let buf;      // (P: where they're drawn)
  if (free) { B.busy = true; if (!B.buf || B.buf.byteLength < total) { B.buf = spare(); if (!B.buf || B.buf.byteLength < total) B.buf = new ArrayBuffer(total); } buf = B.buf; } else buf = new ArrayBuffer(total);      // (one lot of memory, used for every one: unless another's half way through, stopped for a breath (somebody's skin, come in the middle of the signs), which it'd write over, or it's a test card, which waits for the chip in between)
  try {
  const bw = (w + 3) >> 2, bh = (h + 3) >> 2, KS = k.under ? [k.under, k] : [k];      // (see-through: the solid pass, then its own over it)
  const ready = () => { while (gl.getError() !== gl.NO_ERROR && !gl.isContextLost()); gl.activeTexture(gl.TEXTURE0);
    if (!P.out || P.W < bw || P.H < bh) { if (P.out) gl.deleteTexture(P.out); P.out = gl.createTexture(); P.W = Math.max(P.W, bw); P.H = Math.max(P.H, bh); plain(gl, P.out); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, P.W, P.H); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, P.out, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return false;
    for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.STENCIL_TEST, gl.CULL_FACE, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(c); gl.enable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true);
    gl.bindVertexArray(B.vao); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.pixelStorei(gl.PACK_ALIGNMENT, 4); for (const q of KS) { gl.useProgram(q.pr); gl.uniform1i(q.u.src, 0); if (q.u.tab) { gl.uniform1i(q.u.tab, 1); gl.uniform1i(q.u.shapes, SHAPES.length); gl.uniform2f(q.u.cut, ...(globalThis.__squeezeQuick ? [1e9, 1e9] : KINDS[kind].cut)); } }
    if (k.u.tab) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tab); gl.bindSampler(1, null); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.bindSampler(0, null); return true; };
  const rest = () => { const bad = gl.getError() !== gl.NO_ERROR || gl.isContextLost(); renderer.resetState(); return !bad; };      // (three.js keeps its own note of what's bound: told it's all changed)
  if (!ready()) { renderer.resetState(); return null; } let left = most ? most() : Infinity, did = 0;
  for (let i = 0; i < sizes.length; i++) { const [W, H, at] = sizes[i], a = (W + 3) >> 2, b = (H + 3) >> 2;
    for (let y = 0; y < b;) { const n = left === Infinity ? b : Math.min(b - y, Math.max(1, Math.floor(left / a)));
      gl.viewport(0, 0, a, b); gl.scissor(0, y, a, n); for (const q of KS) { gl.useProgram(q.pr); gl.uniform1i(q.u.lod, i); gl.uniform2i(q.u.size, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (wait) { gl.flush(); renderer.resetState(); yield 0; if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR || !ready()) return null; }      // (asked for; read once whoever's asking says it's done)
      gl.readPixels(0, y, a, n, gl.RGBA_INTEGER, gl.UNSIGNED_INT, new Uint32Array(buf, at + y * a * 16, a * n * 4)); y += n; left -= a * n; did += a * n;
      if (left <= 0 && !(y >= b && i === sizes.length - 1)) { if (!rest()) return null; yield did; did = 0; if (gl.isContextLost() || !renderer.properties.get(t).__webglTexture || !ready()) return null; left = most(); } } }
  if (!rest()) return null; if (most) yield did;
  return mipsOf(buf, sizes);
  } finally { if (free) B.busy = false; if (wait && P.out && !gl.isContextLost()) gl.deleteTexture(P.out); }
}
// (how many blocks next, from how long the last lot took: about EACH ms a turn, whatever the chip)
const EACH = 12, nextLot = (most, d, each = 0) => Math.round(Math.min(65536, Math.max(256, most * Math.min(2, Math.max(0.35, Math.max(EACH, each) / Math.max(1, d))))));
// (a sheet of signs, never fewer than this at a go: a read waits for whatever else the chip's drawing, however few it's for, so on a busy one the lots went down to 256 and a sheet took over a thousand of them, 72 s for the pub's eight where they're 5 s of work, 2.31.537)
const LEAST = 4096;
const levelsOf = (t, w, h) => (t.generateMipmaps && t.minFilter !== THREE.NearestFilter && t.minFilter !== THREE.LinearFilter ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1);
async function squeezed(renderer, k, t, kind = 'sign') {      // (a test card)
  const w = t.image.width, h = t.image.height; renderer.initTexture(t); await settled(renderer, 12000);      // (what the chip's still busy with from making the level first: asking it anything before that stopped the page till it had answered, 7.5 s in the pub)
  const g = blocks(renderer, k, kind, t, w, h, levelsOf(t, w, h), null, true); let r; while (!(r = g.next()).done) await settled(renderer, 5000); return asNew(renderer, t, kind, w, h, r.value);
}
function asNew(renderer, t, kind, w, h, mips) {
  if (!mips) return null; const z = new THREE.CompressedTexture(mips, w, h, KINDS[kind].format, THREE.UnsignedByteType, t.mapping, t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.colorSpace);
  z.name = t.name; z.needsUpdate = true; renderer.initTexture(z); const gl = renderer.getContext(), bad = gl.getError() !== gl.NO_ERROR || gl.isContextLost();
  z.mipmaps = mips.map(m => ({ data: null, width: m.width, height: m.height }));      // (on the chip: that memory's the next sheet's)
  if (bad) { z.dispose(); return null; } return z;
}
// (a small one, N across, squeezed: read back as the chip draws it, 0..255. body: the shader's, from s)
function drawnBack(renderer, z, N, body) {
  const gl = renderer.getContext(), B = baseOf(renderer), got = new Uint8Array(N * N * 4), pr = gl.createProgram(), sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); gl.deleteShader(x); };
  sh(gl.VERTEX_SHADER, VERT); sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform highp sampler2D s; out vec4 o; void main() { vec4 l = texelFetch(s, ivec2(gl_FragCoord.xy), 0); ${body} }`); gl.linkProgram(pr);
  const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
  for (const x of [gl.BLEND, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(x); gl.useProgram(pr); gl.bindVertexArray(B.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, renderer.properties.get(z).__webglTexture); gl.viewport(0, 0, N, N); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, got);
  const err = gl.getError(); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, null); gl.deleteRenderbuffer(rb); gl.deleteProgram(pr); renderer.resetState(); z.dispose(); return err === gl.NO_ERROR ? got : null;
}
// A TEST CARD, once, before anything's trusted to it: a small picture (flat colours, letters' edges, a slope of colour, see-through) squeezed, drawn back
// by the chip and looked at. A chip or a browser that gets it wrong never gets a sign
async function testCard(renderer, k, see) {
  const N = 32, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#c0392b'; g.fillRect(0, 0, N, N); g.fillStyle = '#f4ead2'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#12233f'; g.beginPath(); g.arc(8, 8, 5.3, 0, 7); g.fill();
  const gr = g.createLinearGradient(16, 0, 32, 0); gr.addColorStop(0, '#1b8a3a'); gr.addColorStop(1, '#ffe14d'); g.fillStyle = gr; g.fillRect(16, 0, 16, 16);
  if (see) { g.clearRect(0, 16, 32, 16); g.beginPath(); g.arc(8, 24, 5.3, 0, 7); g.fillStyle = '#c0392b'; g.fill(); const gf = g.createLinearGradient(18, 0, 32, 0); gf.addColorStop(0, 'rgba(27,63,139,0)'); gf.addColorStop(1, 'rgba(27,63,139,1)'); g.fillStyle = gf; g.fillRect(16, 16, 16, 16); }      // (see-through: a round one's edge, and a fade)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const want = g.getImageData(0, 0, N, N).data, z = await squeezed(renderer, k, t, see ? 'clear' : 'sign'); t.dispose(); if (!z) return false;
  const got = drawnBack(renderer, z, N, 'o = vec4(mix(1.055 * pow(max(l.rgb, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, l.rgb * 12.92, lessThanEqual(l.rgb, vec3(0.0031308))), l.a);'); if (!got) return false;
  let worst = 0, clear = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((N - 1 - y) * N + x) * 4, b = (y * N + x) * 4; let e = Math.abs(got[a + 3] - want[b + 3]); for (let j = 0; j < 3; j++) e = Math.max(e, Math.abs(got[a + j] * got[a + 3] - want[b + j] * want[b + 3]) / 255); if (y < 16) worst = Math.max(worst, e); else clear = Math.max(clear, e); }      // (upside down on the chip, as three.js sends a canvas)
  if (see) MADE.clear = clear; else MADE.card = Math.max(worst, clear); return worst <= 24 && clear <= 48;
}
// (and the surface detail's: round bumps with a sharp crease between; its blue nothing, as the shader counts on)
async function testRelief(renderer, k) {
  const N = 32, px = new Uint8Array(N * N * 4), want = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((x % 16) - 7.5) / 11, b = ((y % 16) - 7.5) / 11, l = Math.hypot(a, b, 1), i = (y * N + x) * 4; px.set([a / l * 127.5 + 127.5, b / l * 127.5 + 127.5, 1 / l * 127.5 + 127.5, 255].map(Math.round), i);
    const n = [0, 1, 2].map(j => px[i + j] / 127.5 - 1), q = Math.hypot(...n); want.push(n[0] / q * 127.5 + 127.5, n[1] / q * 127.5 + 127.5, 0, 255); }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; const z = await squeezed(renderer, k, t, 'relief'); t.dispose(); if (!z) return false;
  const got = drawnBack(renderer, z, N, 'o = l;'); if (!got) return false; let worst = 0; for (let i = 0; i < want.length; i++) worst = Math.max(worst, Math.abs(got[i] - want[i])); MADE.bumps = worst; return worst <= 12;
}
const allowed = () => typeof window === 'undefined' || !(window.__glLost || window.__noAstc);      // (__noAstc: the tests' before-and-after)
export const canSqueeze = () => allowed() && MADE.n > 0;      // (it has: a place's solid sheets of signs are done first)
const note = (kind, n, ms) => { const q = MADE.by[kind] || (MADE.by[kind] = { n: 0, blocks: 0, ms: 0, longest: 0 }); q.blocks += n; q.ms += ms; q.longest = Math.max(q.longest, ms); };

// A PICTURE THE GAME HAS DRAWN (a canvas texture, solid), as an ASTC one on the chip in its place; the first is let go of. null if it can't be
// (the caller goes on with the one it has). Its spare copy is NOT kept: it can't be sent to the chip again (memory.js looks after that)
// In turns, behind the loading screen: the pub's sheets were a 2.6 s stop between them (tests/loadstops.test.mjs). However long it takes: they're the biggest pictures there are
export async function squeeze(renderer, t) {
  if (!t || !t.image || !t.image.width || t.colorSpace !== THREE.SRGBColorSpace || !t.userData.solid || t.premultiplyAlpha || !allowed()) return null;
  const t0 = performance.now(); let z = null, most = 4096;
  try { const w = t.image.width, h = t.image.height, n = levelsOf(t, w, h), { sizes, total } = sizesOf(w, h, n); if (baseOf(renderer).by.get(FRAG) === false || !canASTC(renderer.getContext())) return null;
    renderer.initTexture(t); await settled(renderer, 12000);
    // (this very sheet, squeezed here before? js/keptsheets.js)
    const name = !MADE.quick && keeping() ? await nameOf(renderer, t, w, h, n) : null, had = name && await keptSheet(name, total); if (had) { z = asNew(renderer, t, 'sign', w, h, mipsOf(had, sizes)); spare(had); if (z) MADE.kept++; }
    if (!z) { await early(renderer, ['sign']); const k = await makeKit(renderer, 'sign'); if (!k) return null;
      const g = blocks(renderer, k, 'sign', t, w, h, n, () => most); let r, a = performance.now(); const from = a;
      while (!(r = g.next()).done) { most = Math.max(LEAST, nextLot(most, performance.now() - a, dear())); await breath(); a = performance.now(); }
      const buf = r.value && r.value[0].data.buffer; z = asNew(renderer, t, 'sign', w, h, r.value);
      if (z && name) { if (performance.now() - from < (window.__worth ?? WORTH) * total / 1e6) MADE.quick = true; else if (keepSheet(name, buf, total) && k.base.buf === buf) k.base.buf = null; } } } catch (e) { console.warn('astc', e); }
  if (z) { globalThis.__squeezed && globalThis.__squeezed(renderer, t, z);      // (tests/astc.test.mjs: the two of them side by side)
    const w = t.image.width, h = t.image.height; t.dispose(); const ms = performance.now() - t0; MADE.n++; MADE.ms += ms; let n = 0; for (let i = levelsOf(t, w, h) - 1; i >= 0; i--) n += blocksOf(Math.max(1, w >> i), Math.max(1, h >> i)); note('sign', n, ms); MADE.by.sign.n++; } return z;
}
export const MADE = { n: 0, kept: 0, ms: 0, card: -1, clear: -1, bumps: -1, by: {}, waits: [] };      // (how many sheets, how many of them were kept from before, how long they took, the test cards' worst pixel; and by kind: how many, their blocks, how long, the longest go without a breath: tests)
// (ms for each MB of blocks, a full sheet's six: a chip that squeezes one quicker than this is left to it, as naming one and reading it back takes about as long)
const WORTH = 10, canASTC = (gl) => { const x = gl.getExtension('WEBGL_compressed_texture_astc'); return !!x && (!x.getSupportedProfiles || x.getSupportedProfiles().includes('ldr')); };
let how = ''; const stir = (h, v) => { h = Math.imul(h ^ v, 0x9e3779b1); return h ^ (h >>> 15); };
// what a sheet that's on the chip is called: how it's squeezed, its size, and all that's on it. null: it can't be told
async function nameOf(renderer, t, w, h, levels) {
  if (!how) { let a = 1; for (const c of JSON.stringify([FRAG, STEPS, TRITS, STEPS40, QUINTS, SHAPES])) a = stir(a, c.charCodeAt(0)); how = (a >>> 0).toString(36); }
  const gl = renderer.getContext(), B = baseOf(renderer), W = Math.ceil(w / CELL), H = Math.ceil(h / CELL), px = new Uint32Array(W * H * 4), src = renderer.properties.get(t).__webglTexture; if (!src) return null;
  await early(renderer, ['name']); if (!B.by.has(FRAG_NAME)) B.by.set(FRAG_NAME, build(gl, B, FRAG_NAME)); const k = B.by.get(FRAG_NAME); while (gl.getError() !== gl.NO_ERROR && !gl.isContextLost());
  const out = gl.createTexture(), fb = gl.createFramebuffer(), end = (v) => { if (!gl.isContextLost()) { gl.deleteFramebuffer(fb); gl.deleteTexture(out); } renderer.resetState(); return v; };
  gl.activeTexture(gl.TEXTURE0); plain(gl, out); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return end(null);
  for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.STENCIL_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(c); gl.colorMask(true, true, true, true); gl.viewport(0, 0, W, H); gl.bindVertexArray(B.vao); gl.useProgram(k.pr); gl.uniform1i(k.u.src, 0); gl.uniform2i(k.u.size, w, h);
  gl.bindTexture(gl.TEXTURE_2D, src); gl.bindSampler(0, null); gl.drawArrays(gl.TRIANGLES, 0, 3); renderer.resetState(); await settled(renderer, 5000); if (gl.isContextLost()) return end(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.pixelStorei(gl.PACK_ALIGNMENT, 4); gl.readPixels(0, 0, W, H, gl.RGBA_INTEGER, gl.UNSIGNED_INT, px); if (gl.getError() !== gl.NO_ERROR) return end(null);
  const q = [1, 2, 3, 4]; for (let i = 0; i < px.length; i++) { const j = i & 3; q[j] = stir(q[j] ^ q[(j + 1) & 3], px[i]); } return end([how, KINDS.sign.cut.map(c => (globalThis.__squeezeQuick ? 'q' : c)).join('-'), w, h, levels, ...q.map(v => (v >>> 0).toString(36))].join('_'));
}
// (the working memory let go of, once a level's sheets are done; the shaders are kept for the next game)
export function restSqueezer(renderer) { const k = KIT.get(renderer); if (!k) return; const gl = renderer.getContext(); if (k.out && !gl.isContextLost()) gl.deleteTexture(k.out); k.out = null; k.W = k.H = 0; k.buf = null; }

// PEOPLE'S PICTURES (ragdoll.js skinOf, phoneNormal), in place: everything that holds one goes on holding the same one, and only what's on
// the chip behind it changes, so all that looks after them (nobody drawn black: ragdoll.js; memory.js; the lobby's own copies,
// lobby3d.js) needn't know. It goes up plain first, as it always did, and the chip makes its smaller copies; the blocks are made
// from that, a strip at a time; then they go up in its place. If that ever failed, it's a picture that's gone, and ragdoll.js reads it from the model again
const NOTHING = new Uint8Array(4);
export const isSqueezed = (t) => !!t && t.userData.small !== undefined && t.userData.small === t.version;      // (sent up again since, by anybody: plain)
// ts: the textures that share the one picture (copies with their own repeats): one lot of blocks does them all
function* inPlace(renderer, ts, kind, most) {
  const t = ts[0], im = t.image, k = kitOf(renderer, kind), w = im.width, h = im.height, data = !!t.isDataTexture; if (!k) return false; renderer.initTexture(t); const v = t.version, mips = yield* blocks(renderer, k, kind, t, w, h, levelsOf(t, w, h), most); if (!mips || t.version !== v || !allowed()) return false;
  const gl = renderer.getContext(); globalThis.__squeezing && globalThis.__squeezing(renderer, t, kind, ts); let bad = false;
  t.source.data = data ? { data: NOTHING, width: w, height: h } : { width: w, height: h };      // (NOTHING: never sent; it says there's no need for the little copy to go up, ragdoll.js ifLost)
  for (const x of ts) { const was = [x.format, x.generateMipmaps, x.flipY]; x.dispose();
    x.isDataTexture = false; x.isCompressedTexture = true; x.format = KINDS[kind].format; x.generateMipmaps = x.flipY = false; x.mipmaps = mips; x.needsUpdate = true;      // (three.js sends it as what it says it is, just this once)
    try { renderer.initTexture(x); } finally { delete x.isCompressedTexture; if (data) x.isDataTexture = true; else delete x.isDataTexture; [x.format, x.generateMipmaps, x.flipY] = was; x.mipmaps = []; } x.userData.small = x.version; }
  if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) { bad = true; k.base.by.set(KINDS[kind].frag, false); if (data) t.source.data = { data: null, width: w, height: h }; }
  if (!data) t.source.data = im;      // (a canvas: whoever asked lets it go, memory.js)
  if (bad) for (const x of ts) { delete x.userData.small; x.dispose(); if (!data) x.needsUpdate = true; } return !bad;
}
// jobs: [[textures that share a picture], its kind, what to do when it's done]. Behind the loading screen: a breath every EACH ms, so its
// animation keeps going. ms: the longest it may take in all (a very slow chip; __squeezeMs: the tests, whose chip is a program): whatever isn't
// done by then stays as it was. alive: still wanted?
export const SMALLEST = 256 * 256;      // (SMALLEST: anything under this many pixels is a third of a megabyte or less, and left alone)
async function work(renderer, jobs, { alive = () => true, ms = globalThis.__squeezeMs || 6000, next = [] } = {}) {
  const t0 = performance.now(); let most = 4096, n = 0; const on = () => allowed() && alive();
  if (!on() || !jobs.length) return 0; let last = '';
  for (const [ts, kind, done] of jobs) { if (!on() || performance.now() - t0 > ms) break;
    try { if (kind !== last) { await asideHere(); await early(renderer, [last = kind], jobs.map(j => j[1]).concat(next)); await asideHere(); await makeKit(renderer, kind); if (!on()) break; }
      const g = inPlace(renderer, ts, kind, () => most); for (;;) { const a = performance.now(), r = g.next(), d = performance.now() - a; if (r.done) { note(kind, 0, d); if (r.value) { MADE.by[kind].n++; n++; if (done) done(); } break; }
      note(kind, r.value, d); most = nextLot(most, d); await breath(); if (!on()) { g.return(); break; } } } catch (e) { console.warn('astc', e); }
  }
  if (alive()) restSqueezer(renderer); MADE.waits.push({ n, of: jobs.length, ms: Math.round(performance.now() - t0) }); return n;
}
const big = (t) => { const im = t && t.image; return !!im && im.width * im.height >= SMALLEST; };
// pics: [[picture, 'skin' or 'relief']]
export const squeezeFolk = (renderer, pics) => work(renderer, pics.filter(([t, kind]) => big(t) && !isSqueezed(t) && t.isDataTexture && t.userData.stand !== 1 && (kind === 'skin') === (t.colorSpace === THREE.SRGBColorSpace) && (kind !== 'skin' || t.userData.solid)).map(([t, kind]) => [[t], kind]), { next: ['clear'] });
// THE LEVEL'S OWN PICTURES (memory.js squeezeLevel). groups: [[textures that share a canvas], 'level' or 'clear' (see-through), what to do when it's done]
const like = (t) => [t.flipY, t.generateMipmaps, t.colorSpace, t.format, t.type, t.premultiplyAlpha].join();
export const squeezePics = (renderer, groups, alive, ms = 4000) => work(renderer, groups.filter(([ts]) => big(ts[0]) && !ts.every(t => isSqueezed(t) && renderer.properties.get(t).__webglTexture) && ts.every(t => t.colorSpace === THREE.SRGBColorSpace && !t.premultiplyAlpha && t.format === THREE.RGBAFormat && t.type === THREE.UnsignedByteType && like(t) === like(ts[0]))), { alive, ms: globalThis.__squeezeMs || ms });
