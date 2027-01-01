// THE ASTROTURF (docs/kickabout/astro.md; js/levels/cage.js has it): what the Astro looks like at any spot, for a shader. Short flat fibres, so no blades: the
// brush's faint streaks up and down it, the seams where the rolls meet, black rubber and sand worked up where it's worn, the painted lines.
//   LAWN(P)      P: js/fives/sim.js PITCH. DUGX, DUGZ, DUGN in it are swapped for where the dugouts are (cage.js)
const num = (v) => v.toFixed(3);
export const LAWN = ({ W, L, AREA, BOX, PEN }) => `
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float mark(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) - clamp((-w - d) / f + 0.5, 0.0, 1.0); }      // (a painted line, as much of the pixel as it covers)
  // the painted lines, 11 cm wide
  float lines(vec2 p, vec2 f) { vec2 a = abs(p); float r = length(p), fr = dot(a, f) / max(r, 0.01), fc = max(f.x, f.y), w = 0.055, R = ${num(Math.min(9.15, Math.max(3, W * 0.29)))}; if (a.x > ${num(W + 0.2)} || a.y > ${num(L + 0.2)}) return 0.0;
    float l = max(max(mark(a.y, w, f.y), mark(abs(a.y - ${num(L - 0.06)}), w, f.y)), max(mark(abs(a.x - ${num(W - 0.1)}), w, f.x), mark(abs(r - R), w, fr)));
    ${BOX ? `l = max(l, max(mark(abs(a.x - ${num(BOX[0])}), w, f.x) * step(${num(L - BOX[1])}, a.y), mark(abs(a.y - ${num(L - BOX[1])}), w, f.y) * step(a.x, ${num(BOX[0] + 0.05)})));`
    : `float rg = length(vec2(a.x, a.y - ${num(L)})); l = max(l, mark(abs(rg - ${num(AREA)}), w, dot(vec2(a.x, abs(a.y - ${num(L)})), f) / max(rg, 0.01)));`}
    l = max(l, max(mark(r, 0.13, fr), mark(length(vec2(a.x, a.y - ${num(L - PEN)})), 0.11, fc))); return max(l, mark(abs(length(a - vec2(${num(W - 0.1)}, ${num(L - 0.06)})) - 0.8), w, fc)); }
  // where a manager may stand: a broken line round the front of each dugout, out to a stride off the touchline (or three and a half metres, if that's nearer)
  float areas(vec2 p, vec2 f) { if (p.x > ${num(-W - 0.8)}) return 0.0; float x0 = DUGX, x1 = min(DUGX + 3.6, ${num(-W - 1)}), z = abs(abs(p.y) - DUGZ), n = DUGN + 1.0, w = 0.04; float l = mark(abs(z - n), w, f.y) * step(x0, p.x) * step(p.x, x1 + 0.04) * step(0.42, fract(p.x / 0.8)); return max(l, mark(abs(p.x - x1), w, f.x) * step(z, n + 0.04) * step(0.42, fract(p.y / 0.8))); }
  const vec3 GREEN = vec3(0.030, 0.158, 0.060), GREEN2 = vec3(0.046, 0.186, 0.062), CRUMB = vec3(0.046, 0.062, 0.046), SAND = vec3(0.21, 0.235, 0.13), CHALK = vec3(0.76, 0.79, 0.76);
`;
