// PICTURES A QUARTER OF THE SIZE ON THE GRAPHICS CHIP (ASTC 4x4), made on the device itself.
//
// A picture on the chip takes 4 bytes a pixel, and a third again for its smaller copies: the pub's sign sheets were 136MB.
// Every iPhone since the 6 (and nearly every Android phone) can draw straight from a picture held as ASTC blocks: 16 bytes
// for each 4 x 4 pixels, 1 byte a pixel. This makes those blocks, on the graphics chip, from the finished sheet.
//
// WHY NOT MADE AHEAD AND DOWNLOADED: nine tenths of the pub's signs (by area) have words on them, in the phone's own
// letters (textures.js FONT: Impact on an iPhone, which has no Arial Black; something else on the machine that made them, and fitText
// breaks the lines by them). Made ahead, every sign's lettering would change. Made here it's this phone's own drawing, any sign, any
// place, nothing to download, and the smaller copies are the chip's own.
//
// HOW GOOD: a block that's all one colour (four in five of them, on a sign) is exact. Any other is one line between two colours
// (192 steps a channel) with 16 steps along it: letters on a background are exactly that. The best line's found by least
// squares, and the 16 pixels' steps by what the chip will really draw. tests/astc.test.mjs measures it.
//
// Only where the picture's own see-through isn't used (userData.solid, set by perf.js for a sheet whose signs are solid). Anything this
// can't do (no ASTC, an old browser, a shader that won't build, a chip that draws the test card wrong): null, and the picture's
// held as it always was. A lost 3D context starts the page again (main.js), which makes them again.
import * as THREE from 'three';

// the steps an end colour can take: the nearest one to each of 0..255 (its code, and what it's drawn as), as the ASTC specification
// unpacks them (C.2.13): 192 of them (a trit and six bits), or 40 (a quint and three bits) where a block has two pairs of ends
const near = (n, val) => { const out = []; for (let v = 0; v < 256; v++) { let b = 0; for (let c = 1; c < n; c++) if (Math.abs(val(c) - v) < Math.abs(val(b) - v)) b = c; out.push([b, val(b)]); } return out; };
const unpack = (A, B, DC) => (A & 128) | (((DC + B) ^ A) >> 2);
const STEPS = near(192, (c) => { const m = c & 63, f = (k) => (m >> k) & 1; return unpack(m & 1 ? 511 : 0, f(5) << 8 | f(4) << 7 | f(3) << 6 | f(2) << 5 | f(1) << 4 | f(5), (c >> 6) * 5); });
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
const FRAG = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform sampler2D src; uniform usampler2D tab; uniform int lod, shapes; uniform ivec2 size; out uvec4 o;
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
void main() {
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
  bool two = false; for (int k = 0; k < 2; k++) if (best > (k == 0 ? 500.0 : 1500.0)) { if (shared2(best, k == 1)) two = true; } else break;
  if (two) return;
  // packed: 4 x 4 steps of 16, one set of ends, plain colour; the ends as a run of six (trit + 6 bits); the steps from the far end backwards
  uvec2 s = uvec2(0x242u | (8u << 13), 0u); int n = 17; uint v[6]; v[0] = bA.r; v[1] = bB.r; v[2] = bA.g; v[3] = bB.g; v[4] = bA.b; v[5] = bB.b;
  uint T = texelFetch(tab, ivec2(int((v[0] >> 6) + 3u * (v[1] >> 6) + 9u * (v[2] >> 6) + 27u * (v[3] >> 6) + 81u * (v[4] >> 6)), 1), 0).x, U = texelFetch(tab, ivec2(int(v[5] >> 6), 1), 0).x;
  put(s, n, v[0] & 63u, 6); put(s, n, T & 3u, 2); put(s, n, v[1] & 63u, 6); put(s, n, (T >> 2) & 3u, 2); put(s, n, v[2] & 63u, 6); put(s, n, (T >> 4) & 1u, 1); put(s, n, v[3] & 63u, 6); put(s, n, (T >> 5) & 3u, 2); put(s, n, v[4] & 63u, 6); put(s, n, T >> 7, 1);
  put(s, n, v[5] & 63u, 6); put(s, n, U & 3u, 2);
  uint w0 = 0u, w1 = 0u; for (int i = 0; i < 8; i++) { w0 |= uint(bw[i]) << (4 * i); w1 |= uint(bw[8 + i]) << (4 * i); }
  o = uvec4(s.x, s.y, rev(w1), rev(w0));
}`;

const KIT = new WeakMap();      // (each renderer's own: the shader, its table, where the blocks are drawn; false: it can't)
function kitOf(renderer) {
  if (KIT.has(renderer)) return KIT.get(renderer);
  const gl = renderer.getContext(); let k = false;
  try { const x = gl instanceof WebGL2RenderingContext && !gl.isContextLost() && gl.getExtension('WEBGL_compressed_texture_astc');
    if (x && (!x.getSupportedProfiles || x.getSupportedProfiles().includes('ldr'))) k = build(gl); } catch (e) { console.warn('astc', e); }
  KIT.set(renderer, k);
  if (k) { let ok = false; try { ok = testCard(renderer, k); } catch (e) { console.warn('astc', e); } if (!ok) { console.warn('astc: this chip drew the test card wrong, so its pictures are held as they were'); drop(gl, k); KIT.set(renderer, k = false); } }
  return k;
}
function build(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('astc shader: ' + gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(), a = sh(gl.VERTEX_SHADER, VERT), b = sh(gl.FRAGMENT_SHADER, FRAG); gl.attachShader(pr, a); gl.attachShader(pr, b); gl.linkProgram(pr); gl.deleteShader(a); gl.deleteShader(b);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('astc shader: ' + gl.getProgramInfoLog(pr));
  const px = new Uint8Array(256 * 8 * 4), row = (r, l, f) => l.forEach((x, i) => px.set(f(x), (r * 256 + i) * 4)); row(0, STEPS, (x) => x); row(1, TRITS, (x) => [x]); row(2, STEPS40, (x) => x); row(3, QUINTS, (x) => [x]); row(4, SHAPES, ([m, n]) => [m & 255, m >> 8, n & 255, n >> 8]);
  const plain = (t) => { gl.bindTexture(gl.TEXTURE_2D, t); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); };
  const tab = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); plain(tab); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, 256, 8, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, px);
  return { pr, tab, plain, u: Object.fromEntries(['src', 'tab', 'lod', 'size', 'shapes'].map(n => [n, gl.getUniformLocation(pr, n)])), vao: gl.createVertexArray(), fb: gl.createFramebuffer(), out: null, W: 0, H: 0, buf: null };
}
function drop(gl, k) { gl.deleteProgram(k.pr); for (const t of [k.tab, k.out]) if (t) gl.deleteTexture(t); gl.deleteFramebuffer(k.fb); gl.deleteVertexArray(k.vao); k.buf = null; }

const blocksOf = (w, h) => ((w + 3) >> 2) * ((h + 3) >> 2);
// the picture t (already on the chip, its smaller copies made) turned into blocks, all its sizes: [{ data, width, height }], or null
function blocks(renderer, k, t, w, h, levels) {
  const gl = renderer.getContext(), src = renderer.properties.get(t).__webglTexture; if (!src) return null;
  const sizes = []; let total = 0; for (let i = 0; i < levels; i++) { const W = Math.max(1, w >> i), H = Math.max(1, h >> i); sizes.push([W, H, total]); total += blocksOf(W, H) * 16; }
  if (!k.buf || k.buf.byteLength < total) k.buf = new ArrayBuffer(total);      // (one lot of memory, used for every sheet)
  const bw = (w + 3) >> 2, bh = (h + 3) >> 2; let ok = true; while (gl.getError() !== gl.NO_ERROR && !gl.isContextLost());
  gl.activeTexture(gl.TEXTURE0);
  if (!k.out || k.W < bw || k.H < bh) { if (k.out) gl.deleteTexture(k.out); k.out = gl.createTexture(); k.W = Math.max(k.W, bw); k.H = Math.max(k.H, bh); k.plain(k.out); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, k.W, k.H); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, k.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, k.out, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) ok = false;
  if (ok) { for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.STENCIL_TEST, gl.SCISSOR_TEST, gl.CULL_FACE, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(c); gl.colorMask(true, true, true, true);
    gl.useProgram(k.pr); gl.bindVertexArray(k.vao); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.pixelStorei(gl.PACK_ALIGNMENT, 4); gl.uniform1i(k.u.src, 0); gl.uniform1i(k.u.tab, 1); gl.uniform1i(k.u.shapes, SHAPES.length); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.tab); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.bindSampler(0, null); gl.bindSampler(1, null);
    sizes.forEach(([W, H, at], i) => { const a = (W + 3) >> 2, b = (H + 3) >> 2; gl.viewport(0, 0, a, b); gl.uniform1i(k.u.lod, i); gl.uniform2i(k.u.size, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, a, b, gl.RGBA_INTEGER, gl.UNSIGNED_INT, new Uint32Array(k.buf, at, a * b * 4)); });
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) ok = false; }
  renderer.resetState();      // (three.js keeps its own note of what's bound: told it's all changed)
  return ok ? sizes.map(([W, H, at]) => ({ data: new Uint8Array(k.buf, at, blocksOf(W, H) * 16), width: W, height: H })) : null;
}
const levelsOf = (t, w, h) => (t.generateMipmaps && t.minFilter !== THREE.NearestFilter && t.minFilter !== THREE.LinearFilter ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1);
function squeezed(renderer, k, t) {
  const w = t.image.width, h = t.image.height; renderer.initTexture(t); const mips = blocks(renderer, k, t, w, h, levelsOf(t, w, h)); if (!mips) return null;
  const z = new THREE.CompressedTexture(mips, w, h, THREE.RGBA_ASTC_4x4_Format, THREE.UnsignedByteType, t.mapping, t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.colorSpace);
  z.name = t.name; z.needsUpdate = true; renderer.initTexture(z); const gl = renderer.getContext(), bad = gl.getError() !== gl.NO_ERROR || gl.isContextLost();
  z.mipmaps = mips.map(m => ({ data: null, width: m.width, height: m.height }));      // (on the chip: that memory's the next sheet's)
  if (bad) { z.dispose(); return null; } return z;
}
// A TEST CARD, once, before anything's trusted to it: a small picture (flat colours, letters' edges, a slope of colour) squeezed, drawn back
// by the chip and looked at. A chip or a browser that gets it wrong never gets a sign
function testCard(renderer, k) {
  const N = 32, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#c0392b'; g.fillRect(0, 0, N, N); g.fillStyle = '#f4ead2'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#12233f'; g.beginPath(); g.arc(8, 8, 5.3, 0, 7); g.fill();
  const gr = g.createLinearGradient(16, 0, 32, 0); gr.addColorStop(0, '#1b8a3a'); gr.addColorStop(1, '#ffe14d'); g.fillStyle = gr; g.fillRect(16, 0, 16, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const want = g.getImageData(0, 0, N, N).data, z = squeezed(renderer, k, t); t.dispose(); if (!z) return false;
  const gl = renderer.getContext(), got = new Uint8Array(N * N * 4), pr = gl.createProgram(), sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); gl.deleteShader(x); };
  sh(gl.VERTEX_SHADER, VERT); sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform highp sampler2D s; out vec4 o; void main() { vec3 l = texelFetch(s, ivec2(gl_FragCoord.xy), 0).rgb; o = vec4(mix(1.055 * pow(max(l, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, l * 12.92, lessThanEqual(l, vec3(0.0031308))), 1.0); }`); gl.linkProgram(pr);
  const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, k.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
  for (const x of [gl.BLEND, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(x); gl.useProgram(pr); gl.bindVertexArray(k.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, renderer.properties.get(z).__webglTexture); gl.viewport(0, 0, N, N); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, got);
  const err = gl.getError(); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, null); gl.deleteRenderbuffer(rb); gl.deleteProgram(pr); renderer.resetState(); z.dispose(); if (err !== gl.NO_ERROR) return false;
  let worst = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let j = 0; j < 3; j++) worst = Math.max(worst, Math.abs(got[((N - 1 - y) * N + x) * 4 + j] - want[(y * N + x) * 4 + j]));      // (upside down on the chip, as three.js sends a canvas)
  MADE.card = worst; return worst <= 24;
}

// A PICTURE THE GAME HAS DRAWN (a canvas texture, solid), as an ASTC one on the chip in its place; the first is let go of. null if it can't be
// (the caller goes on with the one it has). Its spare copy is NOT kept: it can't be sent to the chip again (memory.js looks after that)
export function squeeze(renderer, t) {
  if (!t || !t.image || !t.image.width || t.colorSpace !== THREE.SRGBColorSpace || !t.userData.solid || t.premultiplyAlpha || (typeof window !== 'undefined' && (window.__glLost || window.__noAstc))) return null;      // (__noAstc: the tests' before-and-after)
  const k = kitOf(renderer); if (!k) return null; const t0 = performance.now(); let z = null; try { z = squeezed(renderer, k, t); } catch (e) { console.warn('astc', e); }
  if (z) { globalThis.__squeezed && globalThis.__squeezed(renderer, t, z);      // (tests/astc.test.mjs: the two of them side by side)
    t.dispose(); MADE.n++; MADE.ms += performance.now() - t0; } return z;
}
export const MADE = { n: 0, ms: 0, card: -1 };      // (how many, how long they took, the test card's worst pixel: tests)
// (the working memory let go of, once a level's sheets are done; the shader's kept for the next game)
export function restSqueezer(renderer) { const k = KIT.get(renderer); if (!k) return; const gl = renderer.getContext(); if (k.out && !gl.isContextLost()) gl.deleteTexture(k.out); k.out = null; k.W = k.H = 0; k.buf = null; }
