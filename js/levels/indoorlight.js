// LIGHT INSIDE A HOUSE (docs/graphics.md; Lewis's first, any map can use it). js/sunlight.js does the sun through the windows and people's shadows; this is the rest: daylight coming in at each real window and fading into the
// room (the colour of whatever sky's on), the light of each lamp on the walls and the floor under it, dark corners and under things, and the windows shining on a polished floor or a worktop. Worked out once as the place is
// built (who can see which window past which wall), into two small pictures looked down on (98 KB each): a couple of looks per spot on the screen and no lights, no draws.
//   const L = await roomLight({ x0, z0, x1, z1, walls: [{ axis: 'x'|'z', c, a0, a1, holes: [[a0, a1, y0, y1]] }], indoors(x, z), lamps: [[x, y, z]], things: [{ x0, x1, z0, z1, y0, y1 }], shut(hole, wall), dim(x, z) -> how bright a room is, of what it would be (a dark wooden one glows orange otherwise) })
//   L.u (the uniforms), L.pars and L.main (for a shader of your own, after <lights_fragment_end>), L.wear(material, shine) -> that material, lit by it (shine: 0 carpet .. 1 polished)
import * as THREE from 'three';
import { late, breath } from '../breath.js';
const { min, max, abs, hypot, floor, ceil, sqrt, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), NW = 10, S = 0.125, HEAD = 2.25;
export const ROOM_PARS = `uniform sampler2D uRmDay, uRmLamp; uniform vec4 uRmBox; uniform vec4 uRmWin[${NW}]; uniform vec2 uRmWinY[${NW}];
#ifdef WX_ON
// the windows, seen in something polished
vec3 rmShine(vec3 p, vec3 n, vec3 v, float rough) { vec3 r = reflect(-v, n); float s = 0.0; for (int i = 0; i < ${NW}; i++) { vec4 w = uRmWin[i]; if (w.x < 0.5) continue; bool ax = w.x < 1.5; float d = ax ? r.z : r.x, t = (w.y - (ax ? p.z : p.x)) / (abs(d) < 1e-4 ? 1e-4 : d); if (t < 0.02 || t > 9.0) continue;
    float a = ax ? p.x + r.x * t : p.z + r.z * t, y = p.y + r.y * t, e = 0.02 + rough * t; s += smoothstep(w.z - e, w.z + e, a) * (1.0 - smoothstep(w.w - e, w.w + e, a)) * smoothstep(uRmWinY[i].x - e * 2.5, uRmWinY[i].x + e, y) * (1.0 - smoothstep(uRmWinY[i].y - e, uRmWinY[i].y + e * 2.5, y)); } return vec3(min(s, 1.0)); }
#endif`;
export const ROOM_MAIN = (shine) => `
#ifdef WX_LIT
if (wxqReal && wxqOut < 0.99) { vec2 rq = (vWxPos.xz + wxN.xz * 0.07 - uRmBox.xy) * uRmBox.zw; if (all(greaterThan(rq, vec2(0.0))) && all(lessThan(rq, vec2(1.0))) && vWxPos.y < 2.75) {
  vec4 rd = texture2D(uRmDay, rq), rl = texture2D(uRmLamp, rq); float ry = vWxPos.y, lk = clamp(wxLamp.r, 0.0, 1.0), up = clamp(wxN.y, 0.0, 1.0);
  float ao = mix(1.0, rd.b, (1.0 - smoothstep(0.02, 0.7, ry)) * (0.45 + 0.55 * up)) * mix(1.0, 0.80 + 0.20 * rd.b, smoothstep(1.9, 2.6, ry)) * (1.0 - 0.16 * smoothstep(0.35, 0.0, ry) * (1.0 - up));
  vec3 to = vec3(rd.r * 2.0 - 1.0, 0.0, rd.g * 2.0 - 1.0); to.y = (1.35 - ry) * 0.45; to = normalize(to + vec3(0.0001)); float day = rd.a * rd.a * (0.30 + 0.85 * max(0.0, dot(wxN, to)) + 0.10 * up);
  vec3 lp = vec3((rl.r * 2.0 - 1.0) * 6.0, ${HEAD} - ry, (rl.g * 2.0 - 1.0) * 6.0); float d2 = dot(lp, lp), lamp = rl.a * rl.b * 4.0 * (0.25 + 0.75 * max(0.0, dot(wxN, lp) / sqrt(d2 + 0.01))) / (0.9 + d2) * (up > 0.5 ? wxUnder(vWxPos) : 1.0);
  vec3 sky = wxSkyL.rgb * mix(1.9, 0.5, lk) + wxqSunC * 0.06, add = sky * day + mix(vec3(1.0, 0.97, 0.93), vec3(1.0, 0.84, 0.64), lk) * lamp * (0.5 + 6.5 * lk), base = vec3(mix(0.52, 0.46, lk));
  float rk = 1.0 - wxqOut; reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, (reflectedLight.indirectDiffuse * base + BRDF_Lambert(diffuseColor.rgb) * add) * ao, rk);
  { vec3 dk = mix(vec3(1.0), mix(vec3(0.84, 0.98, 1.24) * rl.b, vec3(1.0), smoothstep(0.995, 1.0, rl.b)), rk); reflectedLight.indirectDiffuse *= dk; reflectedLight.directDiffuse *= dk; }
  float sh = ${shine}; if (sh > 0.04 && up > 0.8 && rd.a > 0.02) { vec3 V = normalize(cameraPosition - vWxPos); float fr = 0.05 + 0.95 * pow(1.0 - clamp(dot(V, wxN), 0.0, 1.0), 5.0); vec3 n2 = normalize(vec3(wxN.x + (wxNoise(vWxPos.xz * 7.0) - 0.5) * 0.02, wxN.y, wxN.z)); reflectedLight.indirectSpecular += rmShine(vWxPos, n2, V, mix(0.16, 0.015, sh)) * sky * fr * sh * 0.9 * rk * smoothstep(0.02, 0.1, rd.a); }
} }
#endif
`;
export async function roomLight({ x0, z0, x1, z1, walls, indoors, lamps = [], things = [], shut = () => false, dim = () => 1 }) {
  const nx = ceil((x1 - x0) / S), nz = ceil((z1 - z0) / S), D = new Uint8Array(nx * nz * 4), L = new Uint8Array(nx * nz * 4), W = [], IN = new Uint8Array(nx * nz);
  // the windows: every hole in a wall with the outdoors on one side of it
  for (const w of walls) for (const h of w.holes || []) { if (h[2] > 2.2 || shut(h, w)) continue; const m = (h[0] + h[1]) / 2, at = (o) => w.axis === 'x' ? indoors(m, w.c + o) : indoors(w.c + o, m), a = at(-0.5), b = at(0.5); if (!!a === !!b) continue; W.push({ axis: w.axis, c: w.c, a0: h[0], a1: h[1], y0: h[2], y1: h[3], n: b ? 1 : -1 }); }
  // can one spot see another (at the height of a window, so a door lets you through)?
  const clear = (ax, az, bx, bz, H) => { for (const w of walls) { const p = w.axis === 'x' ? az : ax, q = w.axis === 'x' ? bz : bx; if ((p < w.c) === (q < w.c) || abs(q - w.c) < 0.03) continue; const t = (w.c - p) / (q - p), a = w.axis === 'x' ? ax + (bx - ax) * t : az + (bz - az) * t; if (a < w.a0 || a > w.a1) continue; let open = false; for (const h of w.holes || []) if (a > h[0] && a < h[1] && H > h[2] && H < h[3]) { open = true; break; } if (!open) return false; } return true; };
  const low = things.filter(b => b.y0 < 0.9 && b.y1 - b.y0 > 0.06);
  for (let j = 0; j < nz; j++) { if (late()) await breath(); for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * S, z = z0 + (j + 0.5) * S, q = (j * nx + i) * 4; if (!indoors(x, z)) { D[q] = D[q + 1] = L[q] = L[q + 1] = 128; D[q + 2] = 255; continue; } IN[j * nx + i] = 1;
    let A = 0, vx = 0, vz = 0; for (const w of W) { const perp = ((w.axis === 'x' ? z : x) - w.c) * w.n; if (perp < 0.02) continue; const wide = (w.a1 - w.a0) / 3, area = wide * (min(w.y1, 2.3) - max(w.y0, 0.4)); for (let s = 0; s < 3; s++) { const a = w.a0 + wide * (s + 0.5), bx = w.axis === 'x' ? a : w.c, bz = w.axis === 'x' ? w.c : a, dx = bx - x, dz = bz - z, d2 = dx * dx + dz * dz; if (d2 > 90 || !clear(x, z, bx, bz, 1.5)) continue; const d = sqrt(d2), k = area * (0.25 + 0.75 * perp / d) / (1.3 * d2 + 1.1); A += k; vx += dx / (d + 0.3) * k; vz += dz / (d + 0.3) * k; } }
    const vl = hypot(vx, vz) || 1, dk = min(1, vl / (A || 1) * 1.15); D[q] = 128 + 127 * vx / vl * dk; D[q + 1] = 128 + 127 * vz / vl * dk; D[q + 3] = 255 * sqrt(clamp(A * 0.95 + (A > 0 ? 0.015 : 0)));
    let o = 1; for (const w of walls) { const p = w.axis === 'x' ? z : x, a = w.axis === 'x' ? x : z; if (a < w.a0 - 0.05 || a > w.a1 + 0.05) continue; let door = false; for (const h of w.holes || []) if (h[2] < 0.1 && a > h[0] && a < h[1]) door = true; if (door) continue; const d = max(0, abs(p - w.c) - 0.08); if (d < 0.75) o *= 1 - 0.34 * (1 - d / 0.75) ** 2; }
    for (const b of low) { const h = b.y1 - b.y0, R = min(0.9, 0.14 + h * 0.6), d = hypot(max(b.x0 - x, 0, x - b.x1), max(b.z0 - z, 0, z - b.z1)); if (d < R) o *= 1 - (b.y0 > 0.2 ? 0.34 : 0.42) * (1 - d / R) ** 2; } D[q + 2] = 255 * max(0.3, o);
    let lw = 0, lx = 0, lz = 0, E = 0; for (const l of lamps) { const dx = l[0] - x, dz = l[2] - z, d2 = dx * dx + dz * dz; if (d2 > 36 || !clear(x, z, l[0], l[2], 1.9)) continue; const k = 1 / (0.9 + d2) ** 1.5; lw += k; lx += dx * k; lz += dz * k; E += 1 / (4.5 + d2); } if (lw) { lx /= lw; lz /= lw; const d2 = lx * lx + lz * lz; E = E * (4.5 + d2) * 0.25; E = 0.42 * (1 - Math.exp(-E / 0.42)); } L[q] = clamp(lx / 12 + 0.5) * 255; L[q + 1] = clamp(lz / 12 + 0.5) * 255; L[q + 2] = 255 * dim(x, z); L[q + 3] = E * 255; } }
  // spread a little past the walls' faces, so nothing bleeds in from the next room or the outdoors when it's smoothed
  for (const P of [D, L]) { const Q = P.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = j * nx + i; if (IN[o]) continue; for (const n of [o - 1, o + 1, o - nx, o + nx]) if (IN[n]) { for (let c = 0; c < 4; c++) P[o * 4 + c] = Q[n * 4 + c]; break; } } }
  const tex = (d) => { const t = new THREE.DataTexture(d, nx, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData.keep = true; return t; };      // (keep: js/memory.js doesn't see them in a material, and one marked as a shader's own would have its ordinary pictures left four times the size on a phone)
  W.sort((a, b) => (b.a1 - b.a0) * (b.y1 - b.y0) - (a.a1 - a.a0) * (a.y1 - a.y0)); const wins = Array.from({ length: NW }, (_, i) => W[i] ? new THREE.Vector4(W[i].axis === 'x' ? 1 : 2, W[i].c, W[i].a0, W[i].a1) : new THREE.Vector4()), ys = Array.from({ length: NW }, (_, i) => W[i] ? new THREE.Vector2(W[i].y0, W[i].y1) : new THREE.Vector2());
  const u = { uRmDay: { value: tex(D) }, uRmLamp: { value: tex(L) }, uRmBox: { value: new THREE.Vector4(x0, z0, 1 / (nx * S), 1 / (nz * S)) }, uRmWin: { value: wins }, uRmWinY: { value: ys } };
  const wear = (mat, shine = 0) => { const was = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null, key = mat.customProgramCacheKey.call(mat), g = shine.toFixed(2);
    mat.onBeforeCompile = (s, r) => { if (was) was(s, r); Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace(/void main\(\)\s*\{/, (x) => ROOM_PARS + '\n' + x).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + ROOM_MAIN(g)); }; mat.customProgramCacheKey = () => key + '|room' + g; return mat; };
  return { u, wear, windows: W };
}
