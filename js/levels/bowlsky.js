// THE LIGHT IN ROCKET LEAGUE'S ARENAS (docs/graphics.md the rules, js/skyroll.js the nine skies; js/levels/bowl.js puts it on). One light for all three: a sun (or, after dark, the floodlights),
// the sky's own light from above and the ground's from below, haze, wet, rain. Every shader in the arena and every car and ball reads the same numbers (LU), so a new sky's only new numbers: no
// shader's made for it.
//   - WHAT STANDS STILL (the stands, the hotel, the trees, whoever's watching) is drawn once from the sun when the sky's put on, and its depth kept. The sun doesn't move.
//   - THE CARS AND THE BALL are drawn from the sun every picture, all of them in one go: a rounded block for a car's body, another for what's on top of it, a round one for the ball. The one you're in and
//     the nearest others are their own real shape. It follows the camera, in whole dots, so an edge never crawls.
//   light(T, sky, renderer)      that sky on this arena           moving(renderer, T, cars, ball, at, own)   the cars' shadows, this picture (own: how many of the nearest are their real shape)
//   outdoors(obj)                a car or a ball put in this light, before it's first drawn
import * as THREE from 'three';
import { skyOf } from '../skyroll.js';
import { LOOK } from '../salad/cars.js';
import { SRC as MEN } from '../salad/men.js';

// sun: colour and how strong; el: how high, degrees; up, gn: the light from the sky and off the ground; zen, hor: the sky up high and along the horizon; hz: the haze's colour; fog: how thick; lamp: how much the
// lamps are on; wet; rain; cover: cloud; cl, cd: clouds lit and in shade; star; soft: a shadow's edge, in its picture's dots. Shadows are always cooler than what's lit, and nothing's ever too dark to play in
const SKY = {
  sunny: { sun: [1.75, 1.58, 1.26], el: 50, up: [0.40, 0.50, 0.72], gn: [0.30, 0.32, 0.22], zen: [0.045, 0.19, 0.66], hor: [0.30, 0.52, 0.84], hz: [0.40, 0.58, 0.82], fog: 0.0010, cover: 0.34, cl: [1.25, 1.22, 1.16], cd: [0.50, 0.60, 0.80], soft: 1.0 },
  golden: { sun: [3.3, 1.78, 0.72], el: 23, up: [0.38, 0.47, 0.76], gn: [0.36, 0.27, 0.20], zen: [0.030, 0.105, 0.37], hor: [0.62, 0.34, 0.20], hz: [0.66, 0.38, 0.24], fog: 0.0018, cover: 0.34, cl: [0.98, 0.52, 0.28], cd: [0.20, 0.17, 0.29], soft: 1.5, lamp: 0.25 },
  sunset: { sun: [2.7, 0.92, 0.36], el: 15, up: [0.46, 0.39, 0.72], gn: [0.30, 0.20, 0.22], zen: [0.040, 0.050, 0.200], hor: [0.60, 0.19, 0.12], hz: [0.40, 0.17, 0.19], fog: 0.0016, cover: 0.46, cl: [0.95, 0.27, 0.13], cd: [0.16, 0.10, 0.19], soft: 2.0, lamp: 0.75 },
  night: { sun: [1.32, 1.34, 1.38], el: 42, up: [0.17, 0.22, 0.42], gn: [0.14, 0.15, 0.20], zen: [0.004, 0.010, 0.040], hor: [0.030, 0.055, 0.135], hz: [0.040, 0.060, 0.130], fog: 0.0016, cover: 0.25, cl: [0.055, 0.065, 0.11], cd: [0.010, 0.015, 0.035], star: 1, soft: 1.3, lamp: 1, flood: 1 },
  overcast: { sun: [0.34, 0.33, 0.31], el: 55, up: [0.80, 0.88, 1.02], gn: [0.30, 0.31, 0.30], zen: [0.28, 0.35, 0.45], hor: [0.50, 0.56, 0.64], hz: [0.44, 0.51, 0.60], fog: 0.0020, cover: 1, cl: [0.66, 0.71, 0.78], cd: [0.26, 0.32, 0.41], soft: 5, lamp: 0.2 },
  rain: { sun: [0.30, 0.31, 0.32], el: 55, up: [0.66, 0.79, 0.98], gn: [0.22, 0.25, 0.28], zen: [0.13, 0.18, 0.26], hor: [0.34, 0.42, 0.51], hz: [0.26, 0.33, 0.42], fog: 0.0030, cover: 1, cl: [0.42, 0.49, 0.58], cd: [0.13, 0.17, 0.24], soft: 5, lamp: 0.65, wet: 0.9, rain: 0.75 },
  wetnight: { sun: [1.14, 1.16, 1.22], el: 42, up: [0.17, 0.22, 0.40], gn: [0.13, 0.15, 0.21], zen: [0.010, 0.015, 0.038], hor: [0.040, 0.058, 0.115], hz: [0.040, 0.056, 0.108], fog: 0.0026, cover: 1, cl: [0.055, 0.065, 0.10], cd: [0.014, 0.018, 0.034], soft: 1.6, lamp: 1, wet: 1, rain: 0.6, flood: 1 },
  storm: { sun: [0.78, 0.80, 0.84], el: 42, up: [0.28, 0.36, 0.52], gn: [0.17, 0.19, 0.22], zen: [0.055, 0.075, 0.115], hor: [0.19, 0.25, 0.31], hz: [0.13, 0.175, 0.23], fog: 0.0036, cover: 1, cl: [0.19, 0.23, 0.30], cd: [0.030, 0.040, 0.068], soft: 2.2, lamp: 1, wet: 1, rain: 1, flood: 1, bolt: 1 },
  fog: { sun: [0.60, 0.52, 0.40], el: 30, up: [0.76, 0.80, 0.86], gn: [0.30, 0.30, 0.29], zen: [0.34, 0.39, 0.46], hor: [0.50, 0.50, 0.50], hz: [0.44, 0.455, 0.47], fog: 0.0072, cover: 1, cl: [0.50, 0.51, 0.53], cd: [0.34, 0.38, 0.43], soft: 5, lamp: 0.6, wet: 0.25 },
};
// which way the sun is from each arena (degrees round from +z to +x): over its lowest side, so it gets in
const WAY = { salad: 62, oyster: 118, waterside: 230 }, FLOOD = { salad: 52, oyster: 52, waterside: 52 };

const SUN = 2048, DYN = 1024, BOX = 72, NEAR = 21, v4 = (...a) => new THREE.Vector4(...a), v3 = () => new THREE.Vector3(), three4 = () => [v4(), v4(), v4()];      // (BOX, NEAR: half how many metres the two cover)
const depth = (w) => { const t = new THREE.WebGLRenderTarget(w, w, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true }), d = t.depthTexture = new THREE.DepthTexture(w, w, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; d.userData.keep = t.texture.userData.keep = true; return t; };
// (what's read till there's a real one: with nothing there at all the browser won't draw)
const BLANK = new THREE.DepthTexture(1, 1, THREE.UnsignedShortType); BLANK.compareFunction = THREE.LessEqualCompare; BLANK.minFilter = BLANK.magFilter = THREE.LinearFilter; BLANK.needsUpdate = true; BLANK.userData.keep = true;
let M = null; const maps = () => M || (M = [depth(SUN), depth(DYN)]);      // (kept: let go of in dropLight, and drawn afresh by whichever arena's next)
// the numbers. uWx: wet, rain, haze, lamps. uSh: how soft the still ones are (one step), how strong the moving ones, lightning, 1 once the still ones are drawn
export const LU = { uSun: { value: v3() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uZen: { value: v3() }, uHor: { value: v3() }, uUp: { value: v3() }, uBelow: { value: v3() }, uHz: { value: v3() }, uCl: { value: v4() }, uCd: { value: v4() }, uWx: { value: v4() }, uSh: { value: v4(1 / SUN, 0, 0, 0) }, uSa: { value: three4() }, uSb: { value: three4() }, uSunM: { value: BLANK }, uCarM: { value: BLANK } };

export const AIR = `
  uniform vec3 uSun, uSunD, uZen, uHor, uUp, uBelow, uHz; uniform vec4 uWx, uSh, uSa[3], uSb[3]; uniform highp sampler2DShadow uSunM, uCarM;
  vec3 air(vec3 d) { float s = max(0.0, dot(d, uSunD)); return mix(uHor, uZen, smoothstep(-0.02, 0.55, d.y)) + uSun * (0.10 * pow(s, 8.0) + 0.9 * pow(s, 260.0)) * (1.0 - 0.9 * step(0.99, uWx.w)) + uSh.z * 0.6; }      // (the sky, near enough: what's wet shows it)
  float still(vec3 p) { if (uSh.w < 0.5) return 1.0; vec4 q = vec4(p, 1.0); vec3 s = vec3(dot(uSa[0], q), dot(uSa[1], q), dot(uSa[2], q)); if (any(lessThan(s, vec3(0.003))) || any(greaterThan(s, vec3(0.997)))) return 1.0; float v = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) v += texture(uSunM, vec3(s.xy + vec2(float(i), float(j)) * uSh.x, s.z)) * (i == 0 ? (j == 0 ? 0.25 : 0.125) : (j == 0 ? 0.125 : 0.0625)); return v; }
  float moved(vec3 p) { if (uSh.y < 0.01) return 1.0; vec4 q = vec4(p, 1.0); vec3 s = vec3(dot(uSb[0], q), dot(uSb[1], q), dot(uSb[2], q)); vec2 e = abs(s.xy - 0.5); float k = 1.0 - smoothstep(0.42, 0.495, max(e.x, e.y)); if (k <= 0.0 || s.z > 0.999) return 1.0; float v = 0.0; const float r = ${(1.1 / DYN).toFixed(6)};
    for (int j = -1; j <= 1; j += 2) for (int i = -1; i <= 1; i += 2) v += texture(uCarM, vec3(s.xy + vec2(float(i), float(j)) * r, s.z)) * 0.25; return mix(1.0, v, k * uSh.y); }
  float shade(vec3 p, vec3 n) { float s = dot(n, uSunD); return s <= 0.0 ? 0.0 : still(p + n * 0.09) * moved(p + n * 0.03); }
  // everything that falls on a place facing n. ao: how open to the sky it is
  vec3 lit(vec3 n, float sh, float ao) { return mix(uBelow, uUp, n.y * 0.5 + 0.5) * ao + uSun * max(0.0, dot(n, uSunD)) * sh + uSh.z * vec3(0.7, 0.8, 1.0) * ao; }
  vec3 haze(vec3 c, vec3 p) { float d = distance(cameraPosition, p) * uWx.z; return mix(c, uHz + uSh.z * 0.25, 1.0 - exp(-d * (0.35 + d))); }
`;
// the sky itself, and the far things under it in its light. kind: under 0.2 a far thing, over 0.7 water, between them the sky
export const SKYS = `
  uniform vec4 uCl, uCd;
  vec3 sky(vec3 d, float t) { float h = max(d.y, 0.0), s = max(0.0, dot(d, uSunD)), sunny = 1.0 - step(0.99, uWx.w), near = pow(max(0.0, dot(normalize(vec3(d.x, 0.001, d.z)), normalize(vec3(uSunD.x, 0.0, uSunD.z)))), 1.6), low = exp(-h * 5.0);
    vec3 c = mix(uHor, uZen, 1.0 - exp(-h * 3.3)); float warm = clamp((uSun.r - uSun.b) * 0.5, 0.0, 1.2) * sunny; c = mix(c, c * vec3(0.72, 0.80, 1.05), warm * (1.0 - near) * low * 0.8); c += uSun * warm * near * low * 0.09;
    c += uSun * sunny * (0.09 * pow(s, 10.0) + 0.45 * pow(s, 180.0)) * (1.0 - 0.8 * step(0.95, uCl.a));
    if (uCd.a > 0.0) { vec3 q = d * 190.0, w = floor(q); float n = h2(w.xy + w.z * 31.7); c += vec3(0.85, 0.92, 1.1) * step(0.9965, n) * smoothstep(0.5, 0.1, length(q - w - 0.5)) * (0.6 + 0.4 * sin(t * (1.0 + n * 3.0) + n * 900.0)) * smoothstep(0.02, 0.25, h) * uCd.a; }
    vec2 q = d.xz / (h + 0.15) * vec2(1.1, 1.5) + t * vec2(0.006, 0.004), e = q - uSunD.xz * 0.16; float n = vn(q) * 0.52 + vn(q * 2.3 + 4.0) * 0.28 + vn(q * 5.6) * 0.14 + vn(q * 12.0) * 0.06, n2 = vn(e) * 0.52 + vn(e * 2.3 + 4.0) * 0.30, over = step(0.95, uCl.a);
    float k = mix(smoothstep(0.90 - uCl.a * 0.85, 1.02 - uCl.a * 0.85, n), 0.92, over) * smoothstep(0.0, mix(0.10, 0.02, over), d.y), sh = clamp(mix(0.58, 0.5, over) + (n * 0.86 - n2) * 3.4 + (n - 0.5) * 0.9 * over, 0.0, 1.0);
    c = mix(c, mix(uCd.rgb, uCl.rgb * (1.0 + 0.5 * near * warm), sh), k * mix(0.72 + 0.24 * smoothstep(0.02, 0.3, h), 0.5 + 0.5 * smoothstep(0.0, 0.25, h), over)); c += uSun * (4.0 * smoothstep(0.99900, 0.99945, s) + 0.5 * pow(s, 900.0) + 0.10 * pow(s, 40.0)) * sunny * (1.0 - over);
    return mix(c, uHz, (1.0 - exp(-uWx.z * 180.0)) * exp(-h * 6.0)) + uSh.z * (0.5 + 0.8 * vn(q * 2.0)); }
`;

// ---------------------------------------------------------------- putting one on
const X = new THREE.Vector3(), Y = new THREE.Vector3(), D = new THREE.Vector3(), C = new THREE.Vector3(), cam = new THREE.Camera(), stage = new THREE.Scene(), put = (r, a, k, o, half) => r.set(a.x * k / (2 * half), a.y * k / (2 * half), a.z * k / (2 * half), 0.5 - a.dot(o) / (2 * half));
stage.matrixWorldAutoUpdate = false;
// where a place comes in a picture half `half` metres across, `deep` metres from front to back, looking along the sun at o
function view(rows, o, half, deep) { const d = LU.uSunD.value; X.set(d.z, 0, -d.x).normalize(); Y.crossVectors(d, X).normalize(); put(rows[0], X, 1, o, half); put(rows[1], Y, 1, o, half); rows[2].set(-d.x / deep, -d.y / deep, -d.z / deep, 0.5 + d.dot(o) / deep); return rows; }
const PROJ = 'uniform vec4 uP[3]; void put(vec4 w) { gl_Position = vec4(vec3(dot(uP[0], w), dot(uP[1], w), dot(uP[2], w)) * 2.0 - 1.0, 1.0); }', WHITE = 'void main() { gl_FragColor = vec4(1.0); }', BIAS = { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.4, polygonOffsetUnits: 2 };
let MAT = null; const mats = () => MAT || (MAT = {      // (kept: no pictures in them)
  // (chain link lets the light through: aN.w's what it's made of, in the two arenas that have it. The dark sheet under everything doesn't count)
  still: [0, 1].map(k => new THREE.ShaderMaterial({ ...BIAS, uniforms: { uP: { value: LU.uSa.value } }, vertexShader: (k ? 'attribute vec4 aN;' : '') + PROJ + `void main() { vec4 w = modelMatrix * vec4(position, 1.0); put(w); ${k ? 'float n = aN.w * 127.0; if (n > 99.0 && n < 109.9) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);' : ''} }`, fragmentShader: WHITE })),
  folk: new THREE.ShaderMaterial({ ...BIAS, uniforms: { uP: { value: LU.uSa.value } }, vertexShader: 'attribute vec4 aI; attribute vec3 aJ;' + PROJ + 'void main() { vec3 p = position / 8192.0 * aJ.x; float c = cos(aI.w), s = sin(aI.w); put(vec4(c * p.x + s * p.z + aI.x, p.y + aI.y, c * p.z - s * p.x + aI.z, 1.0)); }', fragmentShader: WHITE }),
  lumps: new THREE.ShaderMaterial({ ...BIAS, uniforms: { uP: { value: LU.uSb.value } }, vertexShader: PROJ + 'void main() { bool ball = instanceMatrix[3][3] > 1.5; vec3 p = ball ? normalize(position) : position; mat4 m = instanceMatrix; m[3][3] = 1.0; put(m * vec4(p, 1.0)); }', fragmentShader: WHITE }),
  car: new THREE.ShaderMaterial({ ...BIAS, uniforms: { uP: { value: LU.uSb.value } }, vertexShader: PROJ + 'void main() { put(modelMatrix * vec4(position / 8192.0, 1.0)); }', fragmentShader: WHITE }),
});
function aside(R, t, f, fresh = true) { const was = R.getRenderTarget(), auto = R.autoClear, c = R.getClearColor(new THREE.Color()).clone(), a = R.getClearAlpha(), sh = R.shadowMap.autoUpdate, xr = R.xr.enabled; R.shadowMap.autoUpdate = false; R.xr.enabled = false; R.autoClear = false; R.setRenderTarget(t); if (fresh) { R.setClearColor(0xffffff, 1); R.clear(); } try { f(); } finally { R.setRenderTarget(was); R.setClearColor(c, a); R.autoClear = auto; R.shadowMap.autoUpdate = sh; R.xr.enabled = xr; } }
const NONE = [], only = (R, list, mat) => { for (const [o, m] of list) { const kids = o.children, v = o.visible, mm = o.material; o.children = NONE; o.visible = true; o.material = m || mat; stage.children = [o]; try { R.render(stage, cam); } finally { o.children = kids; o.visible = v; o.material = mm; stage.children = []; } } };

export function light(T, name, R) {
  name = skyOf(name); const S = SKY[name], U = LU, set = (k, a) => U[k].value.set(...a), way = (S.flood ? FLOOD : WAY)[T.id || T.to] * Math.PI / 180, el = S.el * Math.PI / 180; T.sky = name; T.S = S;
  set('uSun', S.sun); U.uSunD.value.set(Math.sin(way) * Math.cos(el), Math.sin(el), Math.cos(way) * Math.cos(el)); set('uZen', S.zen); set('uHor', S.hor); set('uUp', S.up); set('uBelow', S.gn); set('uHz', S.hz); U.uCl.value.set(...S.cl, S.cover); U.uCd.value.set(...S.cd, S.star || 0); U.uWx.value.set(S.wet || 0, S.rain || 0, S.fog, S.lamp || 0);
  U.uSh.value.x = S.soft / SUN; U.uSh.value.y = S.soft > 4 ? 0.45 : 0.92; U.uSh.value.z = 0; U.uSh.value.w = 0; T.U.uDusk.value = S.lamp > 0.9 ? 0.15 : S.lamp ? 0.5 : 1;
  const top = Math.max(...S.sun) || 1, sky = Math.max(...S.up); T.key.color.setRGB(...S.sun.map(v => v / top)); T.key.intensity = Math.min(3.2, top * 1.35); T.key.position.copy(U.uSunD.value).multiplyScalar(40); T.hemi.color.setRGB(...S.up.map(v => v / sky)); T.hemi.groundColor.setRGB(...S.gn.map(v => v / sky)); T.hemi.intensity = 1.1 + sky; T.scene.background.setRGB(...S.hz.map(v => Math.min(1, v)));
  T.drawn = false; if (R) fixed(R, T);
}
// what stands still, from the sun: once
export function fixed(R, T) {
  if (T.drawn) return; const L = T.own.filter(m => m.name === 'bowl world' || m.name === 'bowl folk'); if (!L.length) return; T.drawn = true; view(LU.uSa.value, C.set(0, 0, 0), BOX, 330); const two = mats().still;
  aside(R, maps()[0], () => only(R, L.map(m => [m, m.name === 'bowl folk' ? mats().folk : two[m.geometry.attributes.aN.itemSize === 4 && T.id !== 'salad' ? 1 : 0]]))); LU.uSh.value.w = 1; LU.uSunM.value = maps()[0].depthTexture;      // (not before there's something in it: a picture that's never been drawn in can't be read)
}
// (a block with its corners rounded: a car's body and what's on it. The ball's the same one, blown up round)
let LUMP = null; /* (kept: a shape, never in a scene that's let go of) */ const lumps = () => { if (LUMP) return LUMP; const g = new THREE.BoxGeometry(2, 2, 2, 4, 3, 4); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.pow(Math.pow(Math.abs(x), 6) + Math.pow(Math.abs(y), 6) + Math.pow(Math.abs(z), 6), 1 / 6); p.setXYZ(i, x / k, y / k, z / k); } LUMP = new THREE.InstancedMesh(g, mats().lumps, 24); LUMP.frustumCulled = false; LUMP.name = 'car shadows'; LUMP.matrixAutoUpdate = false; LUMP.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return LUMP; };
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), near = [];
// cars: [{ obj, id }], ball: its object or null, at: where the camera is
export function moving(R, T, cars, ball, c, own = 2) {
  if (!T.S || LU.uSh.value.y < 0.01) return; fixed(R, T); c.getWorldDirection(D); D.y = 0; D.normalize(); C.copy(c.position).addScaledVector(D, NEAR * 0.72); C.y = Math.max(0, Math.min(c.position.y - 1.5, 18));
  // (in whole dots across and down it)
  const d = LU.uSunD.value, dot = 2 * NEAR / DYN; X.set(d.z, 0, -d.x).normalize(); Y.crossVectors(d, X).normalize(); let a = C.dot(X), b = C.dot(Y); C.addScaledVector(X, Math.round(a / dot) * dot - a).addScaledVector(Y, Math.round(b / dot) * dot - b); view(LU.uSb.value, C, NEAR, 120);
  const L = lumps(); let n = 0; near.length = 0; for (const h of cars) if (h && h.obj.visible) { const q = h.obj.position, r = q.distanceToSquared(c.position); if (q.distanceToSquared(C) > 1200) continue; near.push([r, h]); } near.sort((x, y) => x[0] - y[0]);
  const real = []; near.forEach(([r, h], i) => { h.obj.updateMatrixWorld(true); M1.compose(h.obj.position, h.obj.quaternion, h.obj.scale); if (i < own && r < 200 && !(h.info && (h.info.man || h.info.bare))) { real.push([h.obj.children[0], null]); if (h.neck) L.setMatrixAt(n++, M2.multiplyMatrices(M1, M3.copy(M_HEAD).setPosition(h.neck[0], h.neck[1] + 0.06, h.neck[2]))); return; } L.setMatrixAt(n++, M2.multiplyMatrices(M1, M_BODY)); L.setMatrixAt(n++, M2.multiplyMatrices(M1, M_TOP)); });
  if (ball && ball.visible) { const s = ball.scale.x * 0.93; M2.makeScale(s, s, s).setPosition(ball.position); M2.elements[15] = 2; L.setMatrixAt(n++, M2); }
  L.count = n; L.instanceMatrix.needsUpdate = true; aside(R, maps()[1], () => { if (n) only(R, [[L, mats().lumps]]); only(R, real, mats().car); }); LU.uCarM.value = maps()[1].depthTexture;
}
// (whoever's driving: their head and shoulders. Somebody with no car round them's two blocks, as a car further off is)
const M_HEAD = new THREE.Matrix4().makeScale(0.11, 0.19, 0.12);
const M_BODY = new THREE.Matrix4().makeScale(0.40, 0.15, 0.58).setPosition(0, 0.02, 0), M_TOP = new THREE.Matrix4().makeScale(0.30, 0.17, 0.30).setPosition(0, 0.27, -0.08);

// ---------------------------------------------------------------- a car or a ball, in this light: its own shader with its own light's numbers swapped for the sky's, as it's put in an arena (js/salad/view.js). In the garage it's in the
// garage's (js/garageroom.js does the same), and in RACE A MATE in the track's, so none of this is in js/salad/cars.js
const swap = (s, L) => L.reduce((a, [x, y]) => a.replaceAll(x, () => y), s), DONE = new Map();
const inArena = (src) => swap(src, [
  [LOOK, AIR + `
  #define LK uSunD
  float cSh = 1.0;
` + LOOK.replace(/const vec3 LK[^;]*;/, '').replace('vec3 env(vec3 r) {', `vec3 env(vec3 r) { vec3 c = mix(uBelow * 0.45, uHor, smoothstep(-0.10, 0.05, r.y)); c = mix(c, uZen, smoothstep(0.05, 0.7, r.y)); c += (uHor + uWx.w * 0.5) * smoothstep(0.035, 0.0, abs(r.y - 0.2)) * 0.4; float s = dot(r, uSunD); return c + uSun * (smoothstep(0.93, 0.965, s) * 1.5 + smoothstep(0.5, 1.0, s) * 0.18) * cSh; }
  vec3 env0(vec3 r) {`)],
  ['void main() {', 'void main() { cSh = still(vP + vec3(0.0, 0.12, 0.0));'],
  ['mix(vec3(0.16, 0.30, 0.12), vec3(0.62, 0.62, 0.86), up)', '(mix(uBelow, uUp, up) * 1.1 + uSh.z)'], ['vec3(1.75, 1.55, 1.25) * nl', 'uSun * cSh * nl'],
  ['mix(vec3(0.27, 0.36, 0.24), vec3(0.62, 0.64, 0.84), up)', '(mix(uBelow, uUp, up) * 1.05 + 0.06 + uSh.z)'], ['vec3(1.02, 0.95, 0.84) * nl', 'uSun * 0.72 * cSh * nl'],
  ['#include <tonemapping_fragment>', 'if (gl_FragColor.a > 0.99) gl_FragColor.rgb = haze(gl_FragColor.rgb, vP);\n    #include <tonemapping_fragment>'],
]);
// (and whoever's driving it: js/salad/men.js)
const manned = () => swap(MEN[1], [['const vec3 LK = vec3(-0.412, 0.824, 0.389);', AIR + '\n  #define LK uSunD'], ['sh = smoothstep(0.12, 0.75, ao);', 'sh = smoothstep(0.12, 0.75, ao) * still(vP + vec3(0.0, 0.12, 0.0));'],
  ['mix(vec3(0.27, 0.28, 0.24), vec3(0.60, 0.61, 0.70), up)', '(mix(uBelow, uUp, up) * 1.05 + 0.04 + uSh.z)'], ['vec3(1.30, 1.18, 1.00) * mix', 'uSun * 0.78 * mix'], ['vec3(0.9, 0.95, 1.0) * (0.05', '(uHor + uZen + 0.1) * (0.05'], ['#include <tonemapping_fragment>', 'gl_FragColor.rgb = haze(gl_FragColor.rgb, vP);\n    #include <tonemapping_fragment>']]);
export function outdoors(obj) { obj.traverse(x => { const m = x.isMesh && x.material, f = m && m.isShaderMaterial && m.fragmentShader; if (!f || !f.includes(LOOK) && f !== MEN[1]) return; let s = DONE.get(f); if (!s) DONE.set(f, s = f === MEN[1] ? manned() : inArena(f)); m.fragmentShader = s; for (const k in LU) if (m.uniforms[k] && m.uniforms[k] !== LU[k]) console.error('bowlsky: ' + k + ' is the car\'s own'); Object.assign(m.uniforms, LU);      // (a name of its own already, and each writes over the other's: the ground's light went green)
  m.needsUpdate = true; }); return obj; }
export const dropLight = () => { LU.uSh.value.w = 0; LU.uSunM.value = LU.uCarM.value = BLANK; if (M) { for (const t of M) { t.depthTexture.dispose(); t.dispose(); } M = null; } }; // (kept: asked after here to let go of it)
