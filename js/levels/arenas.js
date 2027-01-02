// THE OYSTERFLEET'S CAR PARK and WATERSIDE'S FIELD: how ROCKET LEAGUE's other two arenas look (js/levels/bowl.js puts them up; docs/salad.md ARENAS). The shape's the
// bowl's own. Here: the floor, the boards round its foot, the glass, everything outside and the sky, each a shader, and the light they're all in (u). What's outside was
// made ahead (tools/salad/oyster.mjs, waterside.mjs); its bricks, tiles, boards, windows, leaves and water are drawn here, so they're sharp from anywhere and cost no picture.
// Their floors' pictures (tools/salad/arenas.py) hold three things each: how light a stone or a blade is, a cloudy pattern, and cracks or clods (three()).
const THREE_ = `vec3 three(vec2 q) { vec3 t = texture2D(uGrass, q).rgb; float y = dot(t, vec3(0.299, 0.587, 0.114)); return vec3(y, (t.r - y) * 2.377 + 0.5, (t.b - y) * 1.88 + 0.5); }`;
import { AIR, SKYS } from './bowlsky.js'; import { bladeLook } from './bowlbits.js';
export const looks = ({ NOISE, LINE, HALF, BURST, OUT, num, SH, HB, POOLS, FAR }) => {
  const L = 51.2, GW = 8.92755, FENCE = 11.0, FLOOR = NOISE + LINE + HALF + BURST + AIR + POOLS + `
  uniform sampler2D uGrass, uAtlas; varying vec3 vP; varying float vE;
  ${THREE_}
  float ink(float d, float f) { return clamp(0.5 - d / f, 0.0, 1.0); }
  float slab(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return max(d.x, d.y); }
  // the lines a football pitch has, however they're painted: half way, the circle, the spot, the boxes and their Ds
  float marks(vec2 p, vec2 a, vec2 f, float lw) { float r = length(p), fr = dot(a, f) / max(r, 0.01), bx = 17.5, bz = ${num(L - 11.5)}, l = max(mark(a.y, lw, f.y), max(mark(abs(r - 10.0), lw, fr), mark(r, 0.42, fr)));
    l = max(l, max(mark(abs(a.y - bz), lw, f.y) * step(a.x, bx + lw), mark(abs(a.x - bx), lw, f.x) * step(bz - lw, a.y))); float rb = length(vec2(p.x, a.y - bz - 1.6)), fb = dot(vec2(a.x, abs(a.y - bz - 1.6)), f) / max(rb, 0.01); return max(l, mark(abs(rb - 7.0), lw, fb) * step(a.y, bz)); }
`, END = `
    float gl = mark(abs(a.y - ${num(L)}), 0.16, f.y) * step(a.x, ${num(GW)}); if (a.y > ${num(L)}) { col = mix(col * 0.5, side * 0.35, 0.45); } col = mix(col, side * 2.2 + 0.3, gl);
    if (a.y > ${num(L - 12)}) { vec3 k = burst(vP, sign(p.y)) * smoothstep(${num(L - 12)}, ${num(L - 5)}, a.y); if (k.x > 0.0) col = col * (1.0 - 0.94 * smoothstep(0.0, 0.32, k.x)) + ((p.y > 0.0 ? uBl : uOr) * k.x * 1.7 + vec3(1.0, 0.95, 0.86) * k.y * 0.5) * (0.35 + 0.8 * lum); }
    gl_FragColor = vec4(col, 1.0);` + OUT;

  // ---------------------------------------------------------------- THE OYSTERFLEET: tarmac, late on a summer evening
  const tarmac = FLOOR + `
  float word(vec2 p, vec2 c, vec2 h, vec4 at, vec4 dd) { vec2 q = (p - c) / h; if (max(abs(q.x), abs(q.y)) > 1.0) return 0.0; vec2 s = (at.zw - at.xy) * 0.5 / h; float d = textureGrad(uAtlas, mix(at.xy, at.zw, q * 0.5 + 0.5), dd.xy * s, dd.zw * s).g, w = max(length(dd.xy * s), length(dd.zw * s)) * 9.0 + 0.02; return smoothstep(0.5 - w, 0.5 + w, d); }      // (letters as how far it is to their edge: sharp however near)
  float arrow(vec2 p, vec2 c, float way, float f) { p -= c; p.y *= way; float head = max(abs(p.x) * 0.80 + p.y * 0.42 - 1.02, -p.y + 0.55); return ink(min(slab(p, vec2(0.0, -1.1), vec2(0.17, 1.75)), head), f); }
  void main() { vec2 p = vP.xz, a = abs(p), f = max(fwidth(p), 1e-4); vec4 dd = vec4(dFdx(p), dFdy(p)); float fc = max(f.x, f.y), away = length(cameraPosition - vP), close = smoothstep(11.0, 2.0, away); vec3 side = half2(p.y, 0.05);
    vec3 t = three(p / 2.9), u = three(vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 12.7), w = three(vec2(p.x + 0.21 * p.y, p.y - 0.21 * p.x) / 41.0); float lum = t.x * 2.0; if (close > 0.0) lum = mix(lum, lum * 0.42 + three(vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6) / 0.93).x * 1.16, close * 0.85);
    // stones in tar, lighter where it's worn, patched where they've dug it up, black where somebody's left the oil out
    float old = w.y * 0.62 + u.y * 0.38; vec3 c = mix(vec3(0.020, 0.021, 0.027), vec3(0.205, 0.208, 0.222), clamp(lum * 0.66 - 0.15, 0.0, 1.0)) * (0.60 + 0.80 * old);
    { vec2 g = floor(p / 14.7 + 0.37), k = (fract(p / 14.7 + 0.37) - 0.5) * 14.7; float h = h2(g + 3.0); if (h > 0.52) { float d = slab(k, vec2(h2(g + 9.0) - 0.5, h2(g + 5.0) - 0.5) * 5.0, vec2(1.2 + 3.0 * h2(g + 1.0), 0.8 + 2.4 * h2(g + 7.0))); c *= mix(1.0, 0.62 + 0.12 * h, ink(d, fc)); c = mix(c, vec3(0.018), 0.62 * ink(abs(d) - 0.035 - 0.05 * u.y * t.x, fc + 0.05)); } }
    c = mix(c, vec3(0.020, 0.020, 0.024), 0.62 * smoothstep(0.62, 0.80, u.z) * (1.0 - smoothstep(0.02, 0.2, fc)));      // (cracks)
    // rubber: somebody's been doing doughnuts
    { vec2 q = p.y < 0.0 ? p : -p; vec2 e = q - vec2(13.6, -12.4); float r = length(e), n = 0.55 + 0.45 * sin(atan(e.y, e.x) * 1.0 + 0.8); float k = max(ink(abs(r - 4.6) - 0.16, fc + 0.12), 0.8 * ink(abs(r - 5.5) - 0.16, fc + 0.12)) * n; e = q - vec2(-12.0, -27.0); r = length(e); n = 0.5 + 0.5 * sin(atan(e.y, e.x) + 2.6); k = max(k, max(ink(abs(r - 6.4) - 0.16, fc + 0.12), 0.7 * ink(abs(r - 7.3) - 0.16, fc + 0.12)) * n);
      c *= 1.0 - 0.52 * k * (0.7 + 0.3 * u.y); }
    c = mix(c, side * (0.03 + 0.17 * lum), 0.04 + 0.26 * smoothstep(20.0, 51.0, a.y));
    // paint. q: each half's own way up. The pitch's lines, then what a car park has: bays down both sides, arrows, words, a yellow box to keep clear in each goalmouth
    float lw = 0.13 + (lum - 0.9) * 0.03 * close, l = marks(p, a, f, lw), y = 0.0; vec2 q = p.y < 0.0 ? p : -p;
    if (a.x > 30.6 && a.x < 38.6 && a.y < 37.7) { float z = p.y / 2.9 + 0.5; l = max(l, mark(abs(fract(z) - 0.5) * 2.9, 0.075, f.y) * ink(abs(a.x - 34.7) - 2.9, f.x)); vec2 b = vec2(a.x - 34.9, (fract(z - 0.5) - 0.5) * 2.9); float h = h2(vec2(floor(z - 0.5), sign(p.x))); c *= 1.0 - 0.66 * smoothstep(0.75 + 0.35 * h, 0.1, length(b * vec2(0.8, 1.0) + (u.yz - 0.5) * 0.9)) * step(0.35, h); }
    l = max(l, max(arrow(q, vec2(24.6, -13.0), -1.0, fc), arrow(q, vec2(-24.6, -13.0), 1.0, fc))); l = max(l, max(arrow(q, vec2(24.6, -33.0), -1.0, fc), arrow(q, vec2(-24.6, -33.0), 1.0, fc)));
    if (a.y > 14.0 && a.y < 40.0) { l = max(l, word(-q, vec2(0.0, 20.6), vec2(9.2, 2.2), WORD_A, p.y < 0.0 ? -dd : dd)); l = max(l, word(-q, vec2(0.0, 30.8), vec2(4.9, 1.35), WORD_B, p.y < 0.0 ? -dd : dd)); }
    if (a.y > 44.0 && a.y < ${num(L)}) { float d = slab(vec2(p.x, a.y), vec2(0.0, 48.1), vec2(9.6, 2.7)); vec2 g = vec2(p.x + a.y, p.x - a.y) / 2.26; float gf = max(fwidth(g.x), 1e-4) * 2.26; y = max(ink(abs(d + 0.09) - 0.09, fc), ink(d, fc) * max(mark((0.5 - abs(fract(g.x) - 0.5)) * 2.26, 0.09, gf), mark((0.5 - abs(fract(g.y) - 0.5)) * 2.26, 0.09, gf))); }
    float worn = smoothstep(0.16, 0.50, old * 0.62 + lum * 0.24 - 0.10 * smoothstep(0.55, 0.75, u.z)) * 0.9; c = mix(c, vec3(0.72, 0.72, 0.68) * (0.80 + 0.22 * lum), l * worn); c = mix(c, vec3(0.86, 0.52, 0.03) * (0.75 + 0.28 * lum), y * worn);
    // a drain, a manhole
    { vec2 d = abs(a - vec2(28.4, 23.6)); if (max(d.x, d.y) < 0.8) { float k = ink(slab(d, vec2(0.0), vec2(0.62, 0.42)), fc), b = bars((a.y - 23.2) / 0.14, 0.45) * ink(d.x - 0.52, fc); c = mix(c, mix(vec3(0.16, 0.13, 0.11), vec3(0.008), b), k); } vec2 e = q - vec2(5.2, -26.2); float r = length(e); if (r < 0.9) { float k = ink(r - 0.72, fc), g = max(bars(e.x / 0.2, 0.28), bars(e.y / 0.2, 0.28)); c = mix(c, vec3(0.13, 0.115, 0.105) * (0.65 + 0.7 * g) * (1.0 - 0.75 * ink(abs(r - 0.62) - 0.025, fc)), k); } }
    // the light: the sun's nearly gone, the floods are on. And what the rain's left
    vec3 V = (cameraPosition - vP) / away, col = c * 1.5 * (lit(vec3(0.0, 1.0, 0.0), shade(vP, vec3(0.0, 1.0, 0.0)), 1.0) + pools(p));
    float low = w.y * 0.72 + u.y * 0.28; col = soaked(col, p, V, lum, low + 0.06, 0.55);
` + END;
  // round its foot: a kerb in its side's colour, boards, and a crash barrier along the top
  const kerb = NOISE + LINE + HALF + AIR + `uniform sampler2D uBoard; uniform float uLen, uT, uAds; uniform vec3 uEye; varying vec3 vP, vN; varying vec2 vW;
  void main() { float h = vW.y, s = vW.x, fh = max(fwidth(h), 1e-4), fs = max(fwidth(s), 1e-4); bool wire = abs(vP.z) > ${num(L - 1.6)} && abs(vP.x) < ${num(GW + 3.5)} && h > 0.62 && h < 3.36;
    // (in front of a goal's two cones the boards are wire, so the cones are seen right down to the ground)
    if (wire) { float k = max(bars(vP.x / 0.42, 0.10), bars(h / 0.42, 0.10)), po = mark(abs(abs(vP.x) - ${num(GW + 3.4)}), 0.10, fwidth(vP.x)); if (max(k, po) < 0.30) discard; } vec3 side = half2(vP.z, 0.05), N = normalize(vN), V = normalize(cameraPosition - vP); vec3 LT = lit(N, shade(vP, N), 1.0) + uWx.w * 0.28; float li = 0.60 + 0.34 * N.y + 0.12 * vP.y / 2.56, n = vn(vec2(s * 0.45, h * 0.9)), n2 = vn(vec2(s, h) * 7.0);
    vec3 c = vec3(0.30, 0.285, 0.275) * (0.62 + 0.5 * n + 0.2 * n2) * li; c *= 1.0 - 0.35 * smoothstep(0.55, 0.9, vn(vec2(s * 2.3, h * 0.25 + 9.0)));      // (concrete, and what's run down it)
    float wd = uAds - 0.50, hf = uLen * 0.5, t = mod(s, hf), q = t < hf * 0.5 ? t / wd : 14.0 - (hf - t) / wd, i = floor(q) + 14.0 * floor(s / hf), u = fract(q) * wd / 10.0 - (wd / 10.0 - 1.0) * 0.5, v = (h - 0.80) / 2.5;
    vec2 du = vec2(dFdx(s) / 10.0, dFdx(h) / 2.5), dv = vec2(dFdy(s) / 10.0, dFdy(h) / 2.5);
    if (u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0 && !(abs(vP.z) > ${num(L - 1.6)} && abs(vP.x) < ${num(GW + 4.4)})) { float k = mod(i * 5.0, 16.0); vec2 at = vec2(mod(k, 2.0), floor(k * 0.5)), sz = vec2(0.5, 0.125); vec2 uv = (at + vec2(0.004 + 0.992 * u, 0.012 + 0.976 * (1.0 - v))) * sz; c = textureGrad(uBoard, uv, du * sz, vec2(dv.x, -dv.y) * sz).rgb * (0.62 + 0.3 * N.y + 0.14 * vP.y / 2.56) * 0.94; }
    else if (h > 0.7) { float x = abs(u < 0.5 ? u : 1.0 - u) * 10.0; c = mix(c, vec3(0.34, 0.36, 0.38) * li * (0.75 + 0.5 * smoothstep(0.0, 0.3, x)), step(u, 0.0) + step(1.0, u)); }      // (a post between two boards)
    // the barrier: two humps of tin, a bolt and a reflector every so often
    if (h > 3.36) { float y = (h - 3.36) / ${num(HB - 3.36)}, sl = sin(y * 12.566), b = (fract(s / 5.42) - 0.5) * 5.42; c = vec3(0.50, 0.52, 0.55) * (0.66 + 0.34 * sl) * (0.86 + 0.22 * n2) + (uSun * 0.10 + vec3(0.10, 0.11, 0.16)) * smoothstep(0.55, 1.0, sl); c *= 1.0 - 0.55 * smoothstep(0.10, 0.0, y); c = mix(c, vec3(0.10), 0.6 * ink2(length(vec2(b - 1.3, h - 3.69)) - 0.05, fh)); c = mix(c, side * 2.4 + 0.25, ink2(length(vec2(b, (h - 3.69) * 1.5)) - 0.15, fh)); c = mix(c, c * 0.45, ink2(abs(b - 2.4) - 0.03, fs)); }
    // the kerb: painted, scuffed, one in two its side's
    if (h < 0.62) { float x = s / 1.3, k = step(0.5, fract(x * 0.5)), e = min(fract(x), 1.0 - fract(x)) * 1.3; vec3 kb = mix(vec3(0.74, 0.73, 0.70), side * 1.05 + 0.04, k); kb = mix(kb, vec3(0.25, 0.24, 0.23), smoothstep(0.60, 0.85, n2 * 0.6 + n * 0.5)); c = kb * (0.62 + 0.50 * smoothstep(0.1, 0.55, h)) * mix(1.0, 0.35, ink2(e - 0.02, fs)); c += (side * 0.5 + 0.12) * k * smoothstep(0.42, 0.56, h); c *= 1.0 - 0.6 * smoothstep(0.12, 0.0, h) - 0.55 * smoothstep(0.57, 0.62, h); }
    if (wire) c = mix(vec3(0.52, 0.54, 0.57), side, 0.25) * li * 1.4;
    float fre = pow(1.0 - max(0.0, dot(N, V)), 4.0); c = c * LT + (uHor * 0.14 + side * 0.06) * fre; gl_FragColor = vec4(c, 1.0);` + OUT;

  // ---------------------------------------------------------------- WATERSIDE: the astro. Short flat plastic grass, rolled out in strips, brushed one way; black crumb in it where it's worn; no mud, no stripes
  const turf = FLOOR + `
  void main() { vec2 p = vP.xz, a = abs(p), f = max(fwidth(p), 1e-4); float fc = max(f.x, f.y), away = length(cameraPosition - vP), close = smoothstep(11.0, 2.0, away), r = length(p); vec3 side = half2(p.y, 0.05);
    vec3 t = three(vec2(p.x, p.y * 0.72) / 1.9), u = three(vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 10.9), w = three(vec2(p.x + 0.21 * p.y, p.y - 0.21 * p.x) / 37.0), g = close > 0.0 ? three(vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6) / 0.61) : vec3(0.5); float lum = t.x * 2.0; lum = mix(lum, lum * 0.42 + g.x * 1.16, close * 0.85); float mid = three(vec2(p.x * 0.96 - p.y * 0.28, p.y * 0.96 + p.x * 0.28) / 4.9).x * 2.0, far2 = three(vec2(p.y, p.x) / 13.0).x * 2.0, blade = mix(1.0, lum, mix(0.55, 0.70, close)) * mix(1.0, mid, 0.62 * (1.0 - close * 0.6)) * mix(1.0, far2, 0.45 * smoothstep(8.0, 30.0, away));      // (the same blades three sizes, each where the one before has gone too small to see)
   
    // each strip's a shade off the next, and there's a seam; the brush has been along it; a bit paler where everybody stands
    float sx = p.x / 7.45 + 0.5, k = floor(sx), e = (0.5 - abs(fract(sx) - 0.5)) * 7.45, brush = vn(vec2(p.x * 1.1 + 0.3 * sin(p.y * 0.05), p.y * 0.035)) * 0.6 + vn(vec2(p.x * 3.3, p.y * 0.06 + 7.0)) * 0.4, worn = smoothstep(1.15, 0.2, length(vec2(p.x / 15.0, (a.y - 47.0) / 11.0))) + 0.8 * smoothstep(1.0, 0.1, r / 9.0);
    vec3 c = vec3(0.058, 0.218, 0.050) * (0.94 + 0.12 * h2(vec2(k, 3.0))) * (0.84 + 0.30 * brush) * (0.90 + 0.20 * w.y); c = mix(c, vec3(0.118, 0.248, 0.082), 0.30 * clamp(worn * (0.5 + u.y), 0.0, 1.0)); c *= blade;
    c *= 1.0 - 0.34 * mark(e, 0.022, f.x) * smoothstep(0.25, 0.03, fc);
    c = mix(c, vec3(0.012, 0.013, 0.014), (0.16 + 0.34 * clamp(worn, 0.0, 1.0)) * smoothstep(0.56, 0.74, t.z * 0.5 + g.z * 0.5) * close);      // (the black crumb)
    c = mix(c, side * (0.10 + 0.24 * blade) * 0.8, 0.03 + 0.15 * smoothstep(22.0, 51.0, a.y));
    float lw = 0.13 + (lum - 0.9) * 0.018 * close, l = marks(p, a, f, lw); c = mix(c, vec3(0.84, 0.86, 0.84) * (0.80 + 0.20 * blade), l * 0.95);
    vec3 V = (cameraPosition - vP) / away, sh = vec3(shade(vP, vec3(0.0, 1.0, 0.0))), col = c * 1.06 * (lit(vec3(0.0, 1.0, 0.0), sh.x, 1.0) + pools(p)); col += (uHor * 0.10 + uSun * 0.06 * sh.x) * pow(1.0 - max(V.y, 0.0), 5.0) * blade + c * uSun * 0.35 * pow(max(0.0, dot(-V, uSunD)), 3.0) * sh.x;      // (plastic: it shines a bit, along it)
    col = soaked(col, p, V, lum, w.y * 0.5 + u.y * 0.3, 0.30);
` + END;
  // round its foot: dark green kickboards, the boards on them, a green rail
  const rail = NOISE + LINE + HALF + AIR + `uniform sampler2D uBoard, uGrass; uniform float uLen, uT, uAds; uniform vec3 uEye; varying vec3 vP, vN; varying vec2 vW;
  void main() { float h = vW.y, s = vW.x, fh = max(fwidth(h), 1e-4), fs = max(fwidth(s), 1e-4); vec3 side = half2(vP.z, 0.05), N = normalize(vN), V = normalize(cameraPosition - vP); vec3 LT = lit(N, shade(vP, N), 1.0) + uWx.w * 0.28; float li = 0.62 + 0.30 * N.y + 0.14 * vP.y / 2.56, n = vn(vec2(s * 0.5, h * 6.0)), pl = fract(h / 0.62), k0 = floor(h / 0.62);
    vec3 c = vec3(0.030, 0.105, 0.062) * (0.86 + 0.16 * vn(vec2(s * 0.35 + k0 * 7.0, h * 9.0)) + 0.10 * h2(vec2(k0, floor(s / 5.38)))) * li * 1.5 * mix(1.0, 0.45, ink2(min(pl, 1.0 - pl) * 0.62 - 0.02, fh)); c = mix(c, vec3(0.16, 0.18, 0.15) * li, 0.35 * smoothstep(1.0, 0.2, h) * smoothstep(0.35, 0.65, n));      // (green planks, scuffed at the bottom by every ball there's been)
    float wd = uAds, hf = uLen * 0.5, t = mod(s, hf), q = t < hf * 0.5 ? t / wd : 14.0 - (hf - t) / wd, i = floor(q) + 14.0 * floor(s / hf), u = fract(q) * wd / 10.0 - (wd / 10.0 - 1.0) * 0.5, v = (h - 0.86) / 2.5;
    vec2 du = vec2(dFdx(s) / 10.0, dFdx(h) / 2.5), dv = vec2(dFdy(s) / 10.0, dFdy(h) / 2.5);
    if (u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0) { float k = mod(i * 5.0, 16.0); vec2 at = vec2(mod(k, 2.0), floor(k * 0.5)), sz = vec2(0.5, 0.125); vec2 uv = (at + vec2(0.004 + 0.992 * u, 0.012 + 0.976 * (1.0 - v))) * sz; c = textureGrad(uBoard, uv, du * sz, vec2(dv.x, -dv.y) * sz).rgb * (0.70 + 0.3 * N.y + 0.14 * vP.y / 2.56) * 0.98; }
    // the rail: a green pipe, a band of its side's colour round it at each post; a line of the same along the foot
    if (h > 3.44) { float y = (h - 3.44) / ${num(HB - 3.44)}, b = smoothstep(0.30 - fs * 0.3, 0.30 + fs * 0.3, abs(fract(s / 5.644) - 0.5) * 2.0); vec3 p2 = mix(side * 1.25 + 0.05, vec3(0.045, 0.17, 0.10), b); c = p2 * (0.42 + 0.72 * sin(clamp(y, 0.0, 1.0) * 2.6 + 0.25)) + vec3(0.22) * smoothstep(0.62, 0.72, y) * smoothstep(0.86, 0.76, y) + side * 0.35 * (1.0 - b); c *= 1.0 - 0.5 * smoothstep(0.08, 0.0, y); }
    c = mix(c, side * 1.35 + 0.06, ink2(abs(h - 0.50) - 0.11, fh)); c *= 1.0 - 0.6 * smoothstep(0.14, 0.0, h);
    float fre = pow(1.0 - max(0.0, dot(N, V)), 4.0); c = c * LT + (uHor * 0.14 + side * 0.05) * fre; gl_FragColor = vec4(c, 1.0);` + OUT;

  // a real goal's net: white string you see through, in front of whatever's behind it; the ground running up into the bottom of it; a little of its side's colour in it, so there's no mistaking whose it is. And what a goal going in does to it, as the salad's does
  const net = (ground, tint, thick = 0.11) => [SH.goals[0], NOISE + LINE + HALF + BURST + AIR + `uniform float uT; varying vec3 vP, vN; varying vec2 vU; varying float vE, vF;
  void main() { vec3 side = vE > 0.0 ? uOr : uBl, won = vE > 0.0 ? uBl : uOr, k = burst(vP, vE), N = normalize(vN), LT = uUp * 0.85 + uSun * 0.30 + uWx.w * 0.30; vec2 q = vU / 0.46 + k.z * vec2(0.55, 0.75); float wire = max(bars(q.x + 0.05, ${num(thick)}), bars(q.y + 0.05, ${num(thick)})), low = smoothstep(0.60, 0.90, N.y) * step(vP.y, 2.2), deep = clamp((abs(vP.z) - ${num(L)}) / 8.8, 0.0, 1.0);
    vec3 c = mix(vec3(0.84, 0.86, 0.88), side, ${num(tint)}) * LT * wire * 0.92 * mix(0.80, 0.24, deep) + side * mix(0.15, 0.085, deep) * (1.0 - 0.35 * uWx.w); float dim = mix(0.80, 0.94, deep), a = mix(dim, 0.96, wire); c += side * 0.035 * (1.0 - wire); c = mix(c, ${ground} * lit(vec3(0.0, 1.0, 0.0), shade(vP, vec3(0.0, 1.0, 0.0)), 0.85) * (0.9 + 0.3 * vn(vP.xz * 6.0)) * mix(0.62, 0.34, deep) + side * 0.03, low * (1.0 - wire * 0.5)); a = mix(a, 1.0, low);
    float rim = smoothstep(0.30, 0.0, abs(vP.z) - ${num(L)}); rim *= 0.55 * (1.0 - 0.6 * step(0.5, vF)); c += side * 1.1 * rim; a = max(a, rim * 0.8);
    if (k.x > 0.0) { c = mix(c, won * 0.05 * a, smoothstep(0.0, 0.22, k.x)) + won * k.x * (0.30 + 2.3 * wire) + vec3(1.0, 0.95, 0.86) * k.y * (0.55 + 1.3 * wire); a = clamp(a + k.x * 0.45 + k.y * 0.3, 0.0, 1.0); }
    gl_FragColor = vec4(c, a);` + OUT];
  // ---------------------------------------------------------------- both of them
  // the glass: thinner bones than the bowl's, every other one, and something of its own: bulbs strung across the top at the pub (uTop 0); at the astro (1) its fence, green mesh on green posts, up the bottom half of it
  const glass = [SH.glass[0], NOISE + LINE + HALF + AIR + `uniform float uLen, uRibs, uCut, uTop, uT; uniform vec3 uBone; varying vec3 vP, vN; varying vec2 vW;
  // (along a wire: x, and how far below it, y: a bulb in its glow, or a little flag)
  vec4 strung(vec2 q, float n, float f) { float z = uTop < 0.5 ? 2.048 : 1.28, k = floor(q.x / z), x = (fract(q.x / z) - 0.5) * z; if (uTop < 0.5) { float d = length(vec2(x, q.y - 0.14)), b = ink2(d - 0.12, f), g = exp(-d * d * 14.0), m = mod(k + n, 4.0); vec3 w = m < 0.5 ? vec3(1.0, 0.20, 0.06) : m < 2.5 ? vec3(1.0, 0.56, 0.16) : vec3(1.0, 0.70, 0.36); return vec4(w * (b * (0.5 + 1.4 * uWx.w) + g * 0.40 * uWx.w), max(b, g * 0.3)); }
    return vec4(0.0); }
  void main() { float roof = step(28.0, vW.y), h = vW.y, far = length(cameraPosition - vP); vec3 N = normalize(vN), V = (cameraPosition - vP) / max(far, 1e-3), R = reflect(-V, N), side = half2(vP.z, 6.0);
    float rn = uRibs * 0.5, q = vW.x / uLen * rn, wd = rn / uLen, rib = (1.0 - roof) * mark(abs(fract(q) - 0.5) / wd, 0.15, max(fwidth(q) / wd, 1e-4)); vec2 c = roof > 0.5 ? vP.xz : vec2(vW.x, h); float fine = max(bars(c.x * 0.5 + 0.49, 0.02), bars(c.y * 0.5 + 0.49, 0.02)) * smoothstep(40.0, 6.0, far);
    float fre = 0.03 + 0.6 * pow(1.0 - max(0.0, dot(N, V)), 4.0), sheen = smoothstep(0.72, 0.98, sin(R.x * 3.1 + R.y * 5.0 + R.z * 2.2)) * 0.05; vec3 col = air(R) * fre * 0.24 + (uHor * 0.5 + 0.06) * sheen * mix(1.4, 0.7, uTop); float a = fre * 0.45 + sheen * 0.4 + 0.025;
    float up = (1.0 - roof) * smoothstep(8.2, ${num(HB)}, h); col += side * up * mix(0.09, 0.04, uTop); a += up * 0.03; float ln = fine * 0.15; col += (uHor * 0.4 + 0.25) * ln; a += ln;
    if (abs(vP.z) > ${num(L - 0.05)} && abs(vP.x) < 7.7 && abs(h - ${num(HB + 11.4 - 2.56)}) < 3.9) rib = 0.0;      // (not across the scoreboard)
    if (roof > 0.5) { vec2 g = vP.xz / 20.48; float fz = max(max(fwidth(vP.x), fwidth(vP.z)), 1e-4); rib = max(mark(abs(fract(g.x) - 0.5) * 20.48, 0.05, fwidth(vP.x)), mark(abs(fract(g.y) - 0.5) * 20.48, 0.05, fwidth(vP.z))) * 0.8; vec2 y = (fract(g) - 0.5) * 20.48; vec4 s = vec4(0.0); if (uTop < 0.5 && abs(y.x) < 1.6) s = strung(vec2(vP.z, y.x), floor(g.x), fz); if (uTop < 0.5 && abs(y.y) < 1.6) s = max(s, strung(vec2(vP.x, y.y), floor(g.y) + 5.0, fz)); col = mix(col, vec3(0.0), s.a) + s.rgb; a = max(a, s.a); }
    if (uTop > 0.5 && roof < 0.5) { bool clear = abs(vP.z) > ${num(L - 0.05)} && abs(vP.x) < 7.9 && abs(h - ${num(HB + 11.4 - 2.56)}) < 4.1; float top = ${num(FENCE)}, fh = max(fwidth(h), 1e-4), fx = max(fwidth(vW.x), 1e-4), on = clear ? 0.0 : clamp((top - h) / fh + 0.5, 0.0, 1.0), pq = (fract(vW.x / 5.644) - 0.5) * 5.644;
      float wire = max(bars(vW.x / 0.24, 0.15), bars(h / 0.72, 0.06)), post = mark(abs(pq), 0.085, fx), bar = max(mark(abs(h - top + 0.07), 0.08, fh), 0.8 * mark(abs(h - 7.6), 0.045, fh)), k = max(wire * 0.72, max(post, bar)) * on; vec3 gr = mix(vec3(0.020, 0.150, 0.070), vec3(0.030, 0.120, 0.070), max(post, bar)) * (0.75 * uUp + uSun * 0.40 * (0.35 + 0.65 * max(0.0, dot(N, uSunD))) + uWx.w * 0.25);
      if (clear) k = 0.0; rib *= 1.0 - on; col = mix(col, gr, k); a = mix(a, 1.0, k); col += gr * 0.10 * on; a += 0.045 * on; }
    vec3 fc = mix(uBone, side, 0.22) * (0.6 * (uUp + uSun * 0.35) + 0.2 * fre); col = mix(col, fc, rib * 0.92); a = mix(a, 1.0, rib * mix(0.92, 0.6, roof));
    float near = smoothstep(1.2, 5.0, far) * (1.0 - 0.6 * uCut * smoothstep(14.0, 3.0, far)); gl_FragColor = vec4(col * near, a * near);` + OUT];
  // everything outside. aN.w: what it's made of, ten apiece, and in eighths how much of the sun it gets
  const world = [`uniform float uT; uniform vec2 uHop; attribute vec4 aC, aM, aN; attribute vec2 aU; varying vec4 vC, vM, vN; varying vec3 vP; varying vec2 vU;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); if (aM.y > 0.02) { float k = w.z > 0.0 ? uHop.x : uHop.y; float u = fract(uT * (0.11 + 0.09 * aM.y) + aM.y * 40.0) * (5.2 + 3.0 * aM.y); w.y += (u < 1.0 ? abs(sin(u * 6.2832)) * (0.15 - 0.08 * u) * (1.0 - k) : 0.0) + abs(sin(uT * (4.7 + 2.0 * aM.y) + aM.y * 40.0)) * 1.4 * k; } vP = w.xyz; vN = vec4(aN.xyz, aN.w * 127.0); vC = vec4(aC.rgb * aC.rgb, aC.a); vM = aM; vU = aU; gl_Position = projectionMatrix * viewMatrix * w; }`,
  NOISE + LINE + AIR + `uniform sampler2D uAtlas, uGrass; uniform float uGone, uT, uEve; varying vec4 vC, vM, vN; varying vec3 vP; varying vec2 vU; ${THREE_}
  void main() { if (uGone > 0.0 && vP.y > -2.9 && distance(cameraPosition, vP) < uGone) discard;
    // (what's right under the camera when it's gone out through the glass: the floor carried on out there, level with the pitch, drawn on the dark sheet that's under everything. That sheet was all you saw: a third of the screen, black)
    if (vP.y < -2.9) { vec3 w = cameraPosition + (vP - cameraPosition) * clamp(cameraPosition.y / max(0.01, cameraPosition.y - vP.y), 0.0, 1.0); vec2 p = w.xz, a = abs(p); vec3 t = three(p / 2.8), u = three(vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 11.3); float away = length(cameraPosition - w), near = smoothstep(11.0, 2.0, away), lum = mix(t.x * 2.0, t.x * 0.84 + three(vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6) / 0.9).x * 1.16, near * 0.85), by = max(max(a.x - 40.96, a.y - ${num(L)}), (a.x + a.y - 80.64) * 0.7071);
      vec3 c = uEve > 0.5 ? mix(vec3(0.020, 0.021, 0.027), vec3(0.205, 0.208, 0.222), clamp(lum * 0.66 - 0.15, 0.0, 1.0)) * (0.62 + 0.7 * u.y) * 1.5 * lit(vec3(0.0, 1.0, 0.0), 1.0, 1.0) : mix(vec3(0.095, 0.205, 0.028), vec3(0.165, 0.31, 0.048), u.y) * (0.16 + 0.86 * lum) * lit(vec3(0.0, 1.0, 0.0), 1.0, 1.0);
      gl_FragColor = vec4(c * (0.42 + 0.5 * smoothstep(0.0, 2.2, by)), 1.0); gl_FragColor.rgb = haze(gl_FragColor.rgb, w);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return; }
    float kind = floor((vN.w + 0.5) / 10.0), sh = 0.0, em = vM.z * mix(0.25, 1.0, uWx.w), gloss = vM.x; vec3 b = vC.rgb, N = normalize(vN.xyz), V = normalize(cameraPosition - vP), add = vec3(0.0); sh = shade(vP, N); vec2 m = vU * 64.0, fw = fwidth(m), g = fwidth(vP.xz); float f = max(max(fw.x, fw.y), 1e-4), near = smoothstep(0.30, 0.06, f), AO = vC.a;
    if (vM.w > 0.2) b *= texture2D(uAtlas, vU).rgb;
    else if (kind < 0.5) {}
    else if (kind < 1.5) { vec2 q = vec2(m.x / 0.92, m.y / 0.31); q.x += 0.5 * mod(floor(q.y), 2.0); float h = h2(floor(q)), mo = max(bars(q.x, 0.05), bars(q.y, 0.15)); b = mix(b, mix(b * (0.70 + 0.55 * h) * mix(vec3(1.0), vec3(1.12, 1.25, 1.2), step(0.86, h)), vec3(0.36, 0.33, 0.29), mo * 0.75), near); }      // brick
    else if (kind < 2.5) { float q = m.y / 0.52, t = fract(q); b *= mix(1.0, (0.72 + 0.62 * t) * (0.86 + 0.28 * h2(vec2(floor(q), floor(m.x / 7.0)))) * smoothstep(0.0, 0.10, t), smoothstep(0.42, 0.10, f)); }      // weatherboard
    else if (kind < 3.5) { vec2 q = vec2(m.x / 0.62, m.y / 0.70); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 t = fract(q); float k = smoothstep(0.55, 0.12, f); b *= mix(1.0, (0.62 + 0.62 * sin(t.x * 3.14)) * (0.66 + 0.5 * t.y) * (0.74 + 0.5 * h2(floor(q))), k); }      // clay tiles
    else if (kind < 4.5) { float t = fract(m.x / 0.7), k = smoothstep(0.5, 0.12, f); b *= mix(1.0, 0.78 + 0.34 * smoothstep(0.15, 0.3, t) * smoothstep(0.85, 0.7, t), k) * (1.0 - 0.3 * bars(m.y / 6.0, 0.012)); gloss = max(gloss, 0.3); }      // tin
    else if (kind < 5.5) { vec2 q = vec2(fract(m.x), m.y), a = min(q, 1.0 - q); float w = 0.075 + f * 0.5, fr = max(1.0 - smoothstep(w - f, w + f, min(a.x, a.y * 0.8)), mark(abs(q.y - 0.70), 0.03, f)), id = h2(vec2(floor(m.x) + floor(vP.y * 0.21) * 7.0, floor((vP.x + vP.z) * 0.14))); vec3 R = reflect(-V, N), gl = air(R) * (0.10 + 0.5 * pow(1.0 - max(0.0, dot(N, V)), 3.0));      // a window: a white frame, and if the light's on somebody's curtains
      if (em > 0.05) { float cu = smoothstep(0.20, 0.30, abs(q.x - 0.5)), fo = 0.8 + 0.2 * sin(q.x * 60.0); gl = gl * 0.4 + mix(vec3(1.28, 0.66, 0.21), mix(vec3(0.85, 0.24, 0.10), vec3(0.80, 0.55, 0.22), step(0.5, id)) * fo, cu * 0.8) * (0.65 + 0.5 * q.y) * (0.55 + 0.6 * id) * em * 1.3; } else gl += vec3(0.02, 0.03, 0.04);
      b = vec3(0.80, 0.79, 0.76); add = gl * (1.0 - fr); b *= fr; em = 0.0; }
    else if (kind < 6.5) { float n = vn(vP.xy * 1.15 + vP.z * 0.9), n2 = vn(vP.zy * 3.1 + vP.x * 2.3); if (abs(dot(N, V)) < 0.34 * n2 + 0.10 * n) discard; b *= (0.50 + 0.62 * n + 0.42 * n2); add = b * uSun * 0.22 * pow(max(0.0, dot(-V, uSunD)), 3.0) * 1.6 * smoothstep(0.1, 0.6, AO); }      // leaves
    else if (kind < 7.5) { float n = vn(vP.xz * 0.23) * 0.6 + vn(vP.xz * 1.7) * 0.4; b *= 0.72 + 0.55 * n; }      // the ground
    else if (kind < 8.5) { float n = vn(vP.xz * 0.21) * 0.55 + vn(vP.xz * 1.9) * 0.45, st = smoothstep(0.42, 0.58, abs(fract(vU.x * 6.4) - 0.5) * 2.0); b *= (0.66 + 0.66 * n) * (0.90 + 0.2 * st); }      // grass
    else if (kind < 9.5) { vec2 q = vP.xz * vec2(0.42, 0.95); float a = vn(q + vec2(uT * 0.5, -uT * 0.32)) - 0.5, e = vn(q * 2.3 - vec2(uT * 0.7, uT * 0.25)) - 0.5; float cl = smoothstep(1.6, 0.15, max(g.x, g.y)); e *= cl; a *= 0.35 + 0.65 * cl; vec3 n = normalize(vec3(a * 0.16 + e * 0.10, 1.0, a * 0.11 - e * 0.13)), R = reflect(-V, n); R.y = abs(R.y); float fr = 0.10 + 0.90 * pow(1.0 - max(0.0, dot(n, V)), 4.0); add = air(R) * fr * AO + uSun * 0.5 * smoothstep(0.972, 0.996, dot(R, uSunD)) * (1.0 - step(0.99, uWx.w)); b *= 0.5; }      // the lake
    else if (kind < 10.5) { vec2 q = vec2(m.x + m.y, m.x - m.y) / 0.62; float w = max(bars(q.x, 0.13), bars(q.y, 0.13)), k = smoothstep(0.30, 0.7, f / 0.62); if (mix(w, 0.26, k) < h2(floor(gl_FragCoord.xy)) * 0.9 + 0.05) discard; }      // chain link
    else if (kind < 11.5) { vec2 q = fract(m) - 0.5; float d = max(abs(q.x), abs(q.y)); b = mix(b, vec3(0.30, 0.34, 0.42), 0.8 * smoothstep(0.44, 0.47, d)); add = air(reflect(-V, N)) * 0.35; }      // solar panels
    vec3 Hh = normalize(uSunD + V), li = lit(N, sh, AO) + vec3(1.0, 0.86, 0.64) * (0.05 + 0.5 * uWx.w) * max(0.0, -N.x * sign(vP.x) * 0.5 - N.z * sign(vP.z) * 0.4) * AO, c = b * li + add; c += pow(max(0.0, dot(N, Hh)), 8.0 + 90.0 * gloss) * gloss * gloss * uSun * 0.5 * sh + air(reflect(-V, N)) * (gloss * gloss * 0.22 + 0.25 * uWx.x * max(0.0, N.y)) * pow(1.0 - max(0.0, dot(N, V)), 3.0) * AO; gl_FragColor = vec4(mix(c, vC.rgb * (vM.w > 0.2 ? b / max(vC.rgb, vec3(0.02)) : vec3(1.0)) * 2.0, em), 1.0);` + OUT];
  // the far things, and over them the sky. aC.a: 0 a flat thing a long way off; 0.35 the sky; 1 water
  const sky = [`attribute vec4 aC; varying vec3 vC, vP; varying float vK; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = aC.rgb * aC.rgb; vK = aC.a; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.9999; }`,
  NOISE + AIR + SKYS + FAR + `uniform float uT, uEve; varying vec3 vC, vP; varying float vK;
  void main() { vec3 d = normalize(vP); gl_FragColor = vec4(vK > 0.2 && vK < 0.7 ? sky(d, uT) : far(vC, d, vK > 0.7, vP, uT, uEve > 0.5 ? 2.6 : 0.9), 1.0);` + OUT];
  const INK2 = `float ink2(float d, float f) { return clamp(0.5 - d / f, 0.0, 1.0); }\n`, put = ([v, f]) => [v, INK2 + f];
  // (a word painted on the ground: where it is on the arena's sheet, tools/salad/oyster.json)
  const at = (x, y, w, h) => `vec4(${[x / 1024, y / 512, (x + w) / 1024, (y + h) / 512].map(v => v.toFixed(6)).join(', ')})`;
  const both = { glass: put(glass), world, sky };
  return {
    oyster: { name: 'The Oysterfleet car park', raw: true, net: true, bg: 0x2a2440, sh: { ...both, goals: net('vec3(0.085, 0.083, 0.090)', 0.58, 0.07), pitch: [SH.pitch[0], tarmac.replace('WORD_A', at(256, 128, 512, 64)).replace('WORD_B', at(256, 64, 384, 64))], base: put([SH.base[0], kerb]) },
      u: { uEve: 1, uTop: 0, uBone: [0.42, 0.44, 0.48] } },
    waterside: { name: 'Waterside', raw: true, net: true, bg: 0x8fc0ea, sh: { ...both, goals: net('vec3(0.058, 0.205, 0.050)', 0.55), pitch: [SH.pitch[0], turf], base: put([SH.base[0], rail]), blade: bladeLook({ NOISE, HALF, AIR, POOLS, OUT, num, W: 40.96, L, K: 80.64 }) }, blades: true,
      u: { uEve: 0, uTop: 1, uBone: [0.86, 0.88, 0.90] } },
  };
};
