// THE LIGHT, for every map (docs/graphics.md; js/weather.js says which sky): the sun's and the moon's shadows, people's, the dark corners outdoors,
// cool shadows and warm highlights, and how the light falls on somebody. Patched into three.js's own lighting, so every lit thing has it
// from the start: no new kind of shader, nothing for anybody making a map to switch on.
//   - STILL THINGS' SHADOWS ARE DRAWN ONCE, when the game's sky is known (the sun doesn't move): the whole level from the sun, its depth kept.
//     Leaves cast leaf-shaped ones. Glass casts none, so there are patches of sun on the floor under a real window.
//   - PEOPLE'S are drawn every picture, in one go (one draw for everybody): 15 rounded lumps each, fitted to their own model once, sat on their
//     own bones. Left half of the picture: seen from the sun. Right half: from straight above, each leaning away from the lamps round them (indoors,
//     and under street lamps). It moves in whole steps of its own dots, so an edge never crawls as you walk.
//   - OUTDOORS the level's own flat light is swapped for this sky's: its sun, the colour of the sky from above and of the ground from below,
//     less of it in corners and under things (from the weather's map of heights). Indoors stays as the level made it, plus the sun through its windows.
// Nothing here touches what isn't the game's own scene (the weather's wxA.x is only on while that's being drawn).
import * as THREE from 'three';
import { late, breath } from './breath.js';
import { drawAll } from './levels/walls.js';

const SUN = 2048, DYN = 1024, NEAR = 26, V = (x = 0, y = 0, z = 0, w = 0) => ({ x, y, z, w });      // (NEAR: how many metres across people's shadows reach)
export const UL = {
  wxL: V(0, 0.05, 1 / SUN, 0),      // on, how far off the surface it's looked up, how soft (a step between looks), the rim of light round people
  wxFill: V(), wxFd: V(0, 1, 0, 0),      // indoors: the level's own soft light from one side, and which side (w: leaves let light through)
  wxSkyL: V(1, 1, 1, 0), wxGnd: V(0.5, 0.5, 0.5, 0),      // the sky's light (w: how dark corners get), the ground's (w: street lamps' strength)
  wxS0: V(), wxS1: V(), wxS2: V(), wxD0: V(), wxD1: V(), wxD2: V(),      // where a place is in the two shadow pictures
  wxT: V(0, 0, 1 / NEAR, 0), wxP: V(0, 0, 0, 0),      // people from above: its middle, 1/width; people's shadows: in the sun, under lamps
};
const target = (w, h) => { const t = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true });
  const d = t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; d.userData.keep = t.texture.userData.keep = true; d.clone = () => d; return t; };      // (the same one in every material)
const sunT = target(SUN, SUN), dynT = target(DYN * 2, DYN);
// (the two of them let go of with the place they were drawn for: 19 MB on the chip. They're made again the next time one's drawn into)
// (let go, or never drawn into, each is one dot and not a full picture, so a place that only needs them to be there has 12 MB less on the chip; `aside` gives it its size back to draw in)
const dot = (t) => { const i = t.depthTexture.image; i.width = i.height = 1; };
export const letSunGo = () => { for (const t of [sunT, dynT]) { t.dispose(); dot(t); } };
// (for a place they're never drawn in, before anybody's in it: a browser won't draw a thing with a picture that's got nothing in it at all)
export const noSun = () => { for (const t of [sunT, dynT]) if (!t.depthTexture.version) { dot(t); t.depthTexture.needsUpdate = true; } };
const AO1 = new THREE.DataTexture(new Uint8Array([255, 128]), 1, 1, THREE.RGFormat); AO1.needsUpdate = true; AO1.userData.keep = true; AO1.clone = () => AO1;
export const PARS = `
uniform vec4 wxL, wxFill, wxFd, wxSkyL, wxGnd, wxS0, wxS1, wxS2, wxD0, wxD1, wxD2, wxT, wxP;
uniform highp sampler2DShadow wxSun, wxDyn;
uniform sampler2D wxAO;
#ifdef WX_THING
#define vWxSk 0.0
#else
varying float vWxSk;
#endif
// how much of the sun gets to a place: still things, then people
float wxShade(vec3 p, vec3 g) {
  vec4 q = vec4(p + g * wxL.y, 1.0); vec3 s = vec3(dot(wxS0, q), dot(wxS1, q), dot(wxS2, q)); float v = 1.0;
  if (all(greaterThan(s, vec3(0.002))) && all(lessThan(s, vec3(0.998)))) { float r = wxL.z;
    // (the middle and the four corners first: all in the sun or all out of it, which is nearly everywhere, and that's the answer. Only an edge needs the rest)
    // (in turns, not written out nine times: every surface in the game has this in it, and a phone has to build each one while it loads)
    float m = texture(wxSun, s), c = 0.0; for (int i = 0; i < 4; i++) c += texture(wxSun, vec3(s.xy + vec2((i & 1) == 0 ? -r : r, i < 2 ? -r : r), s.z));
    if (m + c < 0.004) v = 0.0; else if (m + c < 4.996) { float n = 0.0; for (int i = 0; i < 4; i++) { float o = (i & 1) == 0 ? -r : r; n += texture(wxSun, vec3(s.xy + (i < 2 ? vec2(o, 0.0) : vec2(0.0, o)), s.z)); } v = m * 0.25 + c * 0.0625 + 0.125 * n; } }
  if (wxP.x > 0.01 && vWxSk < 0.5 && v > 0.01) { s = vec3(dot(wxD0, q), dot(wxD1, q), dot(wxD2, q));
    vec2 e = abs(s.xy - 0.5); float in1 = 1.0 - smoothstep(0.42, 0.49, max(e.x, e.y));
    if (in1 > 0.0 && s.z < 1.0) { float d = 0.0; const float r = ${(1.3 / DYN).toFixed(6)};
      for (int j = -1; j <= 1; j += 2) for (int i = -1; i <= 1; i += 2) d += texture(wxDyn, vec3((s.x + float(i) * r) * 0.5, s.y + float(j) * r, s.z)) * 0.25;
      v *= mix(1.0, d, in1 * wxP.x); } }
  return v;
}
// people under lamps: looked up straight down
float wxUnder(vec3 p) {
  if (wxP.y < 0.01 || vWxSk > 0.5) return 1.0;
  vec2 s = (p.xz - wxT.xy) * wxT.z + 0.5, e = abs(s - 0.5); float in1 = 1.0 - smoothstep(0.4, 0.48, max(e.x, e.y)); if (in1 <= 0.0) return 1.0;
  float d = 0.0, z = clamp((7.0 - p.y) / 9.0 - 0.006, 0.0, 1.0); const float r = ${(2.6 / DYN).toFixed(6)};
  for (int i = 0; i < 9; i++) { if (i == 5 && d > 4.996) return 1.0;      // (the middle and the corners first, as above)
    vec2 o = i == 0 ? vec2(0.0) : i < 5 ? vec2((i & 1) == 0 ? 1.0 : -1.0, i < 3 ? -1.0 : 1.0) : i < 7 ? vec2(0.0, i == 5 ? -1.0 : 1.0) : vec2(i == 7 ? -1.0 : 1.0, 0.0);
    d += texture(wxDyn, vec3(0.5 + (s.x + o.x * r) * 0.5, s.y + o.y * r, z)); }
  d /= 9.0;
  return mix(1.0, d, in1 * wxP.y);
}
`;
// (before the lights are added up; and in the middle of them: what the sun's does, then the light from all round)
const PRE = `
#if defined( WX_ON ) && defined( WX_SUN )
#define WX_LIT
  WX_AT
  float wxqSun = 1.0, wxqAO = 1.0, wxqWear = 1.0; vec3 wxqSunC = vec3(0.0), wxqSunD = vec3(0.0, 1.0, 0.0), wxqG = wxN;
  bool wxqReal = wxA.x > 0.5 && wxL.x > 0.5;
  if (wxqReal) { wxqG = normalize(cross(dFdx(vWxPos), dFdy(vWxPos))); wxqG *= dot(wxqG, cameraPosition - vWxPos) < 0.0 ? -1.0 : 1.0; if (vWxSk > 0.5) wxqG = wxN;
#ifndef WX_LEAF
    if (vWxSk < 0.5 && dot(wxN, wxS2.xyz) >= 0.0) wxqSun = 0.0; else      // (facing away from it: no need to look)
#endif
    wxqSun = wxShade(vWxPos, wxqG); vec2 wxqA = texture2D(wxAO, (vWxPos.xz + wxN.xz * 0.35 - wxBox.xy) * wxBox.zw).rg; float ao = wxqA.r; wxqWear = 0.8 + 0.42 * wxqA.g; wxqAO = mix(1.0, mix(ao, 1.0, smoothstep(0.1, 2.6, vWxPos.y - max(wxqTop > vWxPos.y ? 0.0 : wxqTop, 0.0))), wxSkyL.w); }
#endif
`;
const SUNLIT = `
#if 0 == UNROLLED_LOOP_INDEX && defined( WX_LIT )
  if (wxqReal) { wxqSunC = directLight.color; wxqSunD = directLight.direction; directLight.color *= wxqSun; }
#endif
`;
const ROUND = `
#if defined( WX_LIT ) && defined( RE_IndirectDiffuse )
  if (wxqReal) {
    float wxqUnder = wxqIn > 0.01 || wxqLamp * wxLamp.r * wxGnd.w > 0.01 ? wxUnder(vWxPos) : 1.0, wxqNL = dot(normal, wxqSunD); vec3 wxqLit = wxqSunC * wxqSun;
    vec3 wxqO = mix(wxGnd.rgb, wxSkyL.rgb, 0.5 + 0.5 * wxN.y) * wxqAO + wxqLamp * wxLamp.rgb * wxGnd.w * (0.4 + 0.6 * clamp(wxN.y, 0.0, 1.0)) * wxqUnder;
    vec3 wxqI = (irradiance + wxFill.rgb * max(dot(wxN, wxFd.xyz), 0.0)) * wxqUnder;
    irradiance = mix(wxqI, wxqO, wxqOut);
    if (wxqOut > 0.5 && wxN.y > 0.7 && vWxSk < 0.5) {      // (the ground's never one flat colour: big soft patches of worn and clean, a little paler where it's dry)
      irradiance *= wxqWear; reflectedLight.directDiffuse *= wxqWear; }
#ifdef WX_LEAF
    irradiance += wxqLit * vec3(0.75, 0.95, 0.3) * (max(-wxqNL, 0.0) * 0.55 + 0.12);      // (the sun through a leaf)
#endif
    if (vWxSk > 0.5) {
      float wxqOff = smoothstep(0.25, -0.75, wxqNL) * clamp(max(wxqSunC.r, wxqSunC.b) * 0.3 - 0.35, 0.0, 1.0); irradiance *= mix(1.0, 0.5, wxqOff * wxqOut); totalEmissiveRadiance *= mix(1.0, 0.3, wxqOff * wxqOut);      // (the side of them that's turned from the sun is in their own shade)
      float wxqNV = clamp(dot(normal, geometryViewDir), 0.0, 1.0), wxqBack = clamp(0.35 - dot(geometryViewDir, wxqSunD), 0.0, 1.0);
      float wxqFlesh = smoothstep(0.03, 0.16, diffuseColor.r - diffuseColor.g) * smoothstep(0.0, 0.05, diffuseColor.g - diffuseColor.b + 0.02);      // (skin, by its colour)
vec3 wxqIn3 = vec3(0.22, 0.08, 0.045);      // (light gets into skin and comes out a few millimetres on: each colour goes a little past the edge of its own shade, red the furthest. How far, as a share of an arm's roundness)
      irradiance += wxqLit * wxqFlesh * (0.5 * (wxqNL + sqrt(wxqNL * wxqNL + wxqIn3 * wxqIn3)) - max(wxqNL, 0.0));      // (never more than the sun there gives: till 2.31.545 it was a flat red twice as bright as the sky, a glow along every edge, docs/arms/NOTES.md)
      reflectedLight.directDiffuse += wxqLit * (0.35 + 0.65 * diffuseColor.rgb) * pow(1.0 - wxqNV, 3.0) * smoothstep(-0.5, 0.35, wxqNL + wxqBack * 0.5) * wxqBack * wxL.w;      // (a low sun behind them: a rim of it)
      totalEmissiveRadiance *= mix(vec3(1.0), min((wxSkyL.rgb + wxGnd.rgb) * 0.4, vec3(1.0)), wxqOut);      // (and their model's own faint glow never brighter than the night they're in)
    }
  }
#endif
`;
export function patchLight(C, at) {
  const L = 'lights_fragment_begin', a = 'getDirectionalLightInfo( directionalLight, directLight );', b = '#if defined( RE_IndirectSpecular )';
  if (!C[L].includes(a) || !C[L].includes(b)) console.error('sunlight: three.js\'s lighting isn\'t what it was');
  C[L] = PRE.replace('WX_AT', () => at) + C[L].replace(a, () => a + SUNLIT).replace(b, () => ROUND + b);
}
export const SAMPLERS = { wxSun: sunT.depthTexture, wxDyn: dynT.depthTexture, wxAO: AO1 };

// ---------------------------------------------------------------- still things, from the sun
const VS = `
#include <common>
void main() { vec4 p = vec4(position, 1.0);
#ifdef USE_BATCHING
  p = batchingMatrix * p;
#endif
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * p; }`;
const SOLID = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VS, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 4 }); SOLID.userData.keep = true;
const one = (m) => [].concat(m.material)[0] || {};
// what casts one: everything solid that the level's made of (kept by the place, so a thing brought in later isn't drawn in the next game's)
export function castersOf(scene) {
  const solid = [], leaves = [];
  scene.traverseVisible(o => { if (!o.isMesh || o.isSkinnedMesh || !o.geometry || o.renderOrder >= 90 || o.renderOrder <= -90 || o.userData.noCast) return; const m = one(o);
    if (o.userData.foliage || (m.alphaTest > 0 && m.map && o.customDepthMaterial)) { leaves.push(o); return; }
    if (m.isShaderMaterial || m.blending === THREE.AdditiveBlending || (m.transparent && !(m.opacity >= 0.95 && !m.map && m.depthWrite))) return;
    const g = o.geometry; if (!g.boundingSphere) { try { g.computeBoundingSphere(); } catch (e) {} } if (g.boundingSphere && g.boundingSphere.radius > 150 && !o.isInstancedMesh) return; solid.push(o); });
  return { solid, leaves };
}
const _m = new THREE.Matrix4(), cam = new THREE.OrthographicCamera(), stage = new THREE.Scene(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); stage.matrixWorldAutoUpdate = false;
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const rows = (M, a, b, c) => { const e = M.elements; [a, b, c].forEach((u, i) => { u.x = e[i]; u.y = e[i + 4]; u.z = e[i + 8]; u.w = e[i + 12]; }); };
// one picture drawn to a target of ours, everything of the renderer's put back as it was after (it's in the middle of a frame of the game)
function aside(r, t, f) { const was = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate, xr = r.xr.enabled, sc = r.getScissorTest(), ar = r.info.autoReset; r.autoClear = false; r.shadowMap.autoUpdate = false; r.xr.enabled = false; r.info.autoReset = false;
  if (t.depthTexture && t.depthTexture.image.width !== t.width) t.dispose();      // (a dot till now: a new one, full size)
  try { r.setRenderTarget(t); f(); } finally { r.setRenderTarget(was); r.autoClear = auto; r.shadowMap.autoUpdate = sh; r.xr.enabled = xr; r.info.autoReset = ar; if (sc) r.setScissorTest(true); } }
let turn = 0; const NONE = [];
// dir: towards the sun. box: { x0, x1, y0, y1, z0, z1 }. A few things at a time, the page's own pictures in between (not at all while it loads: quick then)
export async function drawSun(renderer, casters, dir, box, soft) {
  const my = ++turn, c = v.set((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, (box.z0 + box.z1) / 2).clone(), a = new THREE.Vector3(Infinity, Infinity, Infinity), b = a.clone().negate();
  cam.position.copy(c).addScaledVector(dir, 90); cam.up.copy(Math.abs(dir.y) > 0.98 ? new THREE.Vector3(0, 0, 1) : up); cam.lookAt(c); cam.updateMatrixWorld(true); const inv = _m.copy(cam.matrixWorld).invert().clone();
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? box.x1 : box.x0, i & 2 ? box.y1 : box.y0, i & 4 ? box.z1 : box.z0).applyMatrix4(inv); a.min(v); b.max(v); }
  Object.assign(cam, { left: a.x, right: b.x, bottom: a.y, top: b.y, near: -b.z - 1, far: -a.z + 1 }); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const M = new THREE.Matrix4().multiplyMatrices(BIAS, _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  rows(M, UL.wxS0, UL.wxS1, UL.wxS2); UL.wxL.z = soft / SUN; UL.wxL.y = Math.max(0.03, Math.max(b.x - a.x, b.y - a.y) / SUN * 1.3);
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); let first = true;
  const jobs = []; for (let i = 0; i < casters.solid.length; i += 90) jobs.push([SOLID, casters.solid.slice(i, i + 90)]);
  const by = new Map(); for (const o of casters.leaves) { const k = o.customDepthMaterial || SOLID; if (!by.has(k)) by.set(k, []); by.get(k).push(o); } for (const [k, L] of by) jobs.push([k, L]);
  for (const [mat, L] of jobs) { if (late()) await breath(); if (my !== turn) return false;
    const live = L.filter(o => o.parent && o.geometry && o.visible !== false); drawAll(true);
    try { aside(renderer, sunT, () => { if (first) { renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.setClearColor(cc, ca); first = false; }
      stage.children = live; stage.overrideMaterial = mat; const kids = live.map(o => o.children); for (const o of live) o.children = NONE;      // (a thing by itself, without what hangs from it: that's in the list on its own account)
      try { renderer.render(stage, cam); } finally { live.forEach((o, i) => { o.children = kids[i]; }); } }); } catch (e) { console.warn('sun', e); } finally { stage.children = []; stage.overrideMaterial = null; drawAll(false); } }
  return true;
}

// ---------------------------------------------------------------- people
const MAIN = ['hips', 'chest', 'head', 'upperarm_l', 'forearm_l', 'hand_l', 'upperarm_r', 'forearm_r', 'hand_r', 'thigh_l', 'shin_l', 'foot_l', 'thigh_r', 'shin_r', 'foot_r'], MAXI = 1024, FIT = new WeakMap();
const lump = new THREE.IcosahedronGeometry(1, 1); lump.deleteAttribute('uv'); lump.deleteAttribute('normal');
const DU = { uN: { value: 0 }, uR: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uT: { value: new THREE.Vector4() } };
const DMAT = new THREE.ShaderMaterial({ uniforms: DU, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
  vertexShader: `uniform int uN; uniform vec4 uR[3]; uniform vec4 uT; varying float vC; void main() { vec4 p = instanceMatrix * vec4(position, 1.0); vec3 s;
    if (gl_InstanceID < uN) s = vec3(dot(uR[0], p), dot(uR[1], p), dot(uR[2], p)); else s = vec3((p.xz - uT.xy) * uT.z + 0.5, clamp((7.0 - p.y) / 9.0, 0.001, 0.999));
    float h = gl_InstanceID < uN ? 0.0 : 1.0; vC = h > 0.5 ? s.x : 1.0 - s.x; gl_Position = vec4((s.x * 0.5 + h * 0.5) * 2.0 - 1.0, s.y * 2.0 - 1.0, clamp(s.z, 0.0, 1.0) * 2.0 - 1.0, 1.0); }`,
  fragmentShader: 'varying float vC; void main() { if (vC < 0.0) discard; gl_FragColor = vec4(1.0); }' }); DMAT.userData.keep = true;      // (never over into the other half)
const crowd = new THREE.InstancedMesh(lump, DMAT, MAXI); crowd.frustumCulled = false; crowd.name = 'people\'s shadows'; crowd.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const cast = new THREE.Scene(); cast.add(crowd); cast.matrixWorldAutoUpdate = false;
// each one's lumps: the bits of skin nearest each part of them as they stand in their own model (a limb from its bone to the next, by how thick it is: the
// skin hangs on hundreds of little bones of its own, which don't say what they're part of), and the roundest box round those, its own three directions
const PART = { hips: ['spine_01', 0.15], chest: ['neck', 0.16], head: [null, 0.1], upperarm: ['forearm', 0.055], forearm: ['hand', 0.045], hand: ['middle', 0.045], thigh: ['shin', 0.085], shin: ['foot', 0.06], foot: ['toe', 0.05] };
function fit(mesh) {
  const g = mesh.geometry, sk = mesh.skeleton, P = g && g.attributes.position; if (!sk || !P || !P.array || !P.array.length) return null;
  const key = P; let F = FIT.get(key); if (F) return F;
  const index = (n) => sk.bones.findIndex(b => b.name === n), place = (i) => new THREE.Vector3().setFromMatrixPosition(_a.copy(sk.boneInverses[i]).invert()), at = MAIN.map(index), S = MAIN.map(() => new Float64Array(10)), step = Math.max(1, Math.floor(P.count / 4000)), p = new THREE.Vector3(), q = new THREE.Vector3();
  const seg = MAIN.map((n, j) => { if (at[j] < 0) return null; const [k, side] = n.split(/_(?=[lr]$)/), d = PART[k]; if (!d) return null; const a = place(at[j]), i = d[0] ? index(side ? d[0] + '_' + side : d[0]) : -1, b = i >= 0 ? place(i) : a.clone().add(k === 'head' ? q.set(0, 0.16, 0.02) : q.set(0, 0, 0)); if (k === 'hips') a.y -= 0.06; return { a, d: b.sub(a), l: Math.max(1e-5, b.lengthSq()), r: d[1] }; });
  for (let i = 0; i < P.count; i += step) { p.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix); let j = -1, best = Infinity;
    for (let k = 0; k < seg.length; k++) { const s = seg[k]; if (!s) continue; q.copy(p).sub(s.a); const t = Math.max(0, Math.min(1, q.dot(s.d) / s.l)), e = q.addScaledVector(s.d, -t).length() / s.r; if (e < best) { best = e; j = k; } } if (j < 0) continue;
    p.applyMatrix4(sk.boneInverses[at[j]]); const s = S[j]; s[0]++; s[1] += p.x; s[2] += p.y; s[3] += p.z; s[4] += p.x * p.x; s[5] += p.y * p.y; s[6] += p.z * p.z; s[7] += p.x * p.y; s[8] += p.x * p.z; s[9] += p.y * p.z; }
  F = []; S.forEach((s, j) => { const n = s[0]; if (n < 6) return; const mx = s[1] / n, my = s[2] / n, mz = s[3] / n, E = eig([[s[4] / n - mx * mx, s[7] / n - mx * my, s[8] / n - mx * mz], [0, s[5] / n - my * my, s[9] / n - my * mz], [0, 0, s[6] / n - mz * mz]]);
    const M = new THREE.Matrix4(), e = E.vec, k = E.val.map(x => Math.max(0.02, Math.sqrt(Math.max(x, 0)) * 1.8)); M.set(e[0][0] * k[0], e[0][1] * k[1], e[0][2] * k[2], mx, e[1][0] * k[0], e[1][1] * k[1], e[1][2] * k[2], my, e[2][0] * k[0], e[2][1] * k[1], e[2][2] * k[2], mz, 0, 0, 0, 1); F.push([at[j], M]); });
  FIT.set(key, F); return F;
}
function eig(a) { a[1][0] = a[0][1]; a[2][0] = a[0][2]; a[2][1] = a[1][2]; const Q = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];      // (Jacobi)
  for (let n = 0; n < 12; n++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) { if (Math.abs(a[p][q]) < 1e-9) continue; const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
    for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; } for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; } for (let k = 0; k < 3; k++) { const x = Q[k][p], y = Q[k][q]; Q[k][p] = c * x - s * y; Q[k][q] = s * x + c * y; } }
  return { val: [a[0][0], a[1][1], a[2][2]], vec: Q }; }
const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _s = new THREE.Matrix4(), _p = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
// who: everybody's bodies (quality.js). lamps: [x, y, z]. Called as each picture of the game begins
export function drawPeople(renderer, view, who, dir, lamps, floorAt) {
  const P = UL.wxP; if (!UL.wxL.x || !(P.x > 0.01 || P.y > 0.01)) return;
  _p.setFromMatrixPosition(view.matrixWorld); _f.set(0, 0, -1).transformDirection(view.matrixWorld); _f.y = 0; if (_f.lengthSq() > 1e-4) _f.normalize(); const cx = _p.x + _f.x * NEAR * 0.3, cz = _p.z + _f.z * NEAR * 0.3, dot = NEAR / DYN;
  // the sun's half: looking along it, its middle moved only by whole dots
  _r.crossVectors(Math.abs(dir.y) > 0.98 ? _u.set(0, 0, 1) : _u.set(0, 1, 0), dir).normalize(); _u.crossVectors(dir, _r);
  const mid = _p.set(cx, _p.y * 0.3 + 0.5, cz), a = Math.round(mid.dot(_r) / dot) * dot, b = Math.round(mid.dot(_u) / dot) * dot, d = mid.dot(dir), D = 60, k = 1 / NEAR, set = (u, x, n, s, o) => { u.x = x.x * s; u.y = x.y * s; u.z = x.z * s; u.w = o; };
  set(UL.wxD0, _r, 0, k, 0.5 - a * k); set(UL.wxD1, _u, 0, k, 0.5 - b * k); set(UL.wxD2, dir, 0, -1 / D, 0.5 + d / D - 0.0006);
  UL.wxT.x = Math.round(cx / dot) * dot; UL.wxT.y = Math.round(cz / dot) * dot;
  DU.uR.value[0].copy(UL.wxD0); DU.uR.value[1].copy(UL.wxD1); DU.uR.value[2].copy(UL.wxD2); DU.uR.value[2].w += 0.0006; DU.uT.value.set(UL.wxT.x, UL.wxT.y, UL.wxT.z, 0);
  const L = []; for (const rag of who) { const m = rag.mesh; if (!m || !rag.group.visible || !m.visible || !m.skeleton || (m.material && m.material.transparent && m.material.opacity < 0.6)) continue; let ok = true; for (let x = rag.group.parent; x; x = x.parent) if (!x.visible) { ok = false; break; } if (!ok) continue;
    const h = m.skeleton.bones[0]; if (!h) continue; _p.setFromMatrixPosition(h.matrixWorld); if (Math.hypot(_p.x - cx, _p.z - cz) > NEAR * 0.72) continue; const F = fit(m); if (F) L.push([m, F, _p.x, _p.y, _p.z]); }
  const A = crowd.instanceMatrix.array; let n = 0; const both = P.y > 0.01, most = both ? MAXI / 2 : MAXI;
  for (const [m, F] of L) for (const [j, M] of F) { if (n >= most) break; _a.multiplyMatrices(m.skeleton.bones[j].matrixWorld, M).toArray(A, n++ * 16); }
  const N = DU.uN.value = n; if (both) { let i = 0; for (const [m, F, x, y, z] of L) {
    // leaning away from the lamps near them: the nearer, the more it counts (so it swings round as they walk, never jumps)
    let sx = 0, sz = 0, sw = 0.02; for (const l of lamps) { const dx = x - l[0], dz = z - l[2], q = dx * dx + dz * dz; if (q > 49 || l[1] < y + 0.3) continue; const w = 1 / (0.35 + q) * (1 - q / 49), h = Math.max(0.8, l[1] - y); sx += w * dx / h; sz += w * dz / h; sw += w; }
    sx = Math.max(-1.1, Math.min(1.1, sx / sw)); sz = Math.max(-1.1, Math.min(1.1, sz / sw)); const fy = (floorAt ? floorAt(x, z) || 0 : 0);
    _s.set(1, sx, 0, -sx * fy, 0, 1, 0, 0, 0, sz, 1, -sz * fy, 0, 0, 0, 1);
    for (let q = 0; q < F.length && i < N; q++) { _b.fromArray(A, i++ * 16); _a.multiplyMatrices(_s, _b).toArray(A, n++ * 16); } } }
  crowd.count = n; crowd.instanceMatrix.clearUpdateRanges(); crowd.instanceMatrix.addUpdateRange(0, n * 16); crowd.instanceMatrix.needsUpdate = true;
  aside(renderer, dynT, () => { renderer.clear(); if (n) renderer.render(cast, cam); });
}

// ---------------------------------------------------------------- dark corners outdoors: how much sky each spot sees over what's round it
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };
export async function makeAO(map) {
  const R = map.res; if (R < 2) { SAMPLERS.wxAO = AO1; return AO1; } const H = new Float32Array(R * R), out = new Uint8Array(R * R * 2), px = map.box.w / R, D = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]], far = [0.3, 0.8, 1.8, 4].map(m => m / px), pz = map.box.d / R;
  for (let i = 0; i < R * R; i++) H[i] = map.data[i * 4 + 2] / 255 * 14 - 1;
  for (let j = 0; j < R; j++) { if (late()) await breath(); for (let i = 0; i < R; i++) { const h = H[j * R + i]; let s = 0;
    for (const [dx, dz] of D) { let t = 0; for (let k = 0; k < 4; k++) { const x = Math.round(i + dx * far[k]), z = Math.round(j + dz * far[k] * px / pz); if (x < 0 || z < 0 || x >= R || z >= R) break; const q = (H[z * R + x] - h - 0.06) / (far[k] * px); if (q > t) t = q; } s += t / Math.sqrt(1 + t * t); }
    const q = (j * R + i) * 2, X = i * px, Z = j * pz; out[q] = Math.round(255 * Math.pow(1 - s / 8, 1.25)); out[q + 1] = Math.round(255 * (noise(X * 0.31, Z * 0.31) * 0.67 + noise(X * 1.3 + 17, Z * 1.3) * 0.33)); } }      // (and how worn the ground is there: big soft patches)
  const t = new THREE.DataTexture(out, R, R, THREE.RGFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData.keep = true; t.clone = () => t; return t;
}

// ---------------------------------------------------------------- light you can see, and what's in the air
// SHAFTS of sun from every window it comes in at, as wide as the window, down to whatever they land on (one draw for all of them: seven soft sheets a window, leaning
// the way the sun does, none where something outside's in the way). DUST (and pollen outdoors): a few hundred specks round you that only show where the sun
// gets to them. windows: { x, y, z, nx, ny, nz (which way is out), w, h }
const AIR = `uniform vec4 wxS0, wxS1, wxS2; uniform highp sampler2DShadow wxSun; uniform vec3 uDir, uCol;
  float sunAt(vec3 p) { vec4 q = vec4(p, 1.0); vec3 s = vec3(dot(wxS0, q), dot(wxS1, q), dot(wxS2, q)); return all(greaterThan(s, vec3(0.0))) && all(lessThan(s, vec3(1.0))) ? texture(wxSun, vec3(s.xy, s.z - 0.0008)) : 1.0; }\n`;
export function makeAir(scene, windows) {
  const U = { wxS0: { value: UL.wxS0 }, wxS1: { value: UL.wxS1 }, wxS2: { value: UL.wxS2 }, wxSun: { value: sunT.depthTexture }, uDir: { value: new THREE.Vector3(0, 1, 0) }, uCol: { value: new THREE.Color(0, 0, 0) }, uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPx: { value: 1 } }, out = { U, mesh: [] };
  const add = { uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  if (windows.length) { const C = [], N = [], Q = [], I = [];
    for (const w of windows) for (let k = 0; k < 7; k++) { const n = C.length / 3, up = k < 4, o = up ? (k - 1.5) / 4 : (k - 5) / 3.4; for (const [a, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { C.push(w.x, w.y, w.z); N.push(w.nx || 0, w.ny || 0, w.nz || 0); Q.push(up ? o * w.w : a * w.w / 2, up ? a * w.h / 2 : o * w.h, a, t); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, vertexShader: AIR + `attribute vec3 aN; attribute vec4 aQ; varying vec3 vQ; varying vec3 vP; void main() { float in1 = dot(uDir, aN); vec3 u = abs(aN.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(-aN.z, 0.0, aN.x), v = abs(aN.y) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
        float lit = in1 > 0.06 ? (sunAt(position + aN * 0.3) + sunAt(position + aN * 0.3 + v * 0.5) + sunAt(position + aN * 0.3 - v * 0.5)) / 3.0 * smoothstep(0.06, 0.4, in1) : 0.0; float L = min(7.0, 4.2 / max(uDir.y, 0.2));
        vec3 p = position + u * aQ.x + v * aQ.y - uDir * L * aQ.w; vP = p; vQ = vec3(aQ.z, aQ.w, lit); gl_Position = lit > 0.01 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `uniform vec3 uCol; uniform float uTime; varying vec3 vQ; varying vec3 vP; void main() { float e = 1.0 - vQ.x * vQ.x; float d = 0.75 + 0.25 * sin(vP.x * 7.0 + vP.y * 5.0 + uTime * 0.3) * sin(vP.z * 6.0 - vP.y * 3.0 - uTime * 0.2);
        gl_FragColor = vec4(uCol * e * e * d * vQ.z * (1.0 - vQ.y) * smoothstep(0.0, 0.06, vQ.y) * smoothstep(0.3, 1.6, length(vP - cameraPosition)) * 0.022, 1.0); }` })); m.name = 'shafts of sun'; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); out.mesh.push(m); }
  { const n = 340, P = new Float32Array(n * 3); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n * 3; i++) P[i] = r() * 9; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...add, vertexShader: AIR + `uniform vec3 uCam; uniform float uTime, uPx; varying float vA; void main() { vec3 o = position, d = vec3(sin(uTime * 0.21 + o.y * 3.0) * 0.5 + uTime * 0.05, sin(uTime * 0.17 + o.x * 2.0) * 0.3 - uTime * 0.012, cos(uTime * 0.19 + o.z * 3.0) * 0.5);
        vec3 p = uCam + mod(o + d - uCam, 9.0) - 4.5; float l = length(p - uCam), f = pow(max(dot(normalize(p - uCam), uDir), 0.0), 3.0); vA = sunAt(p) * (0.45 + 1.4 * f) * smoothstep(0.35, 0.9, l) * (1.0 - smoothstep(3.0, 4.5, l)) * (0.6 + 0.4 * sin(uTime * 1.3 + o.x * 40.0));
        gl_Position = vA > 0.01 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp(uPx * 0.011 / l, 1.5, 7.0); }`,
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uCol * vA * max(0.0, 1.0 - d) * 0.16, 1.0); }' })); m.name = 'dust in the sun'; m.frustumCulled = false; m.renderOrder = 7; m.raycast = () => {};
    const c = new THREE.Vector3(), z = new THREE.Vector2(); m.onBeforeRender = (rr, sc, cam) => { c.setFromMatrixPosition(cam.matrixWorld); U.uCam.value.copy(c); rr.getDrawingBufferSize(z); U.uPx.value = z.y * (cam.projectionMatrix.elements[5] || 1) * 0.5; }; scene.add(m); out.mesh.push(m); }
  return out;
}
