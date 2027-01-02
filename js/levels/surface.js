// WHAT THINGS ARE MADE OF: the level's furniture is merged into a few big vertex-coloured meshes (one draw per patch).
// Each part can also say what it's made of (wood, fabric, leather, metal, glaze, paint, stone), how glossy it is and
// which way its grain runs: a small 'surf' attribute. The merged meshes then draw with ONE shared material (surfMat)
// that makes the rest in the shader: wood grain and fibres, a woven cloth, pebbled leather, brushed metal, a painted
// orange peel, stone speckle, a bump from each (worked out from how the pattern changes across the pixel), a shine
// with its own sharpness, and a soft room reflection on gloss and metal. No textures and no extra draws: the
// furniture costs the same draws as before. Patterns fade out where they'd be finer than a pixel (no shimmer), and
// on the LOW tier only the shine is kept.
//
// Shapes for detail: bev (a box with rounded edges), moulding (a profile run along a length: skirting, rails, table
// edges), turned (a lathe: legs, spindles, finials). sp() makes a part (like geo.js part()) and tags it; tagRange()
// tags parts a builder already made, by their colour.
import * as THREE from './three.js';
import { RoundedBoxGeometry } from './roundbox.js';
import { mergeGeometries } from './three.js';
import { part, merge, vcLambert } from '../geo.js';
import { quality } from '../quality.js';
import { isPut } from './crate.js';
import { late, breath } from '../breath.js';
import { NONE } from './standin.js';

export const OAKW = 1.25;      // (wood again, with a real oak's fine close grain: a wood by every test below, its quarter more read by the shader alone)
export const PLAIN = 0, WOOD = 1, FABRIC = 2, LEATHER = 3, METAL = 4, GLAZE = 5, PAINT = 6, STONE = 7;
const GLOSS = [0, 0.35, 0.05, 0.45, 0.7, 0.85, 0.3, 0.12];      // each kind's usual gloss (0 matt .. 1 mirror)

const _v = new THREE.Vector3(), _e = new THREE.Euler(), AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const longAxis = (g) => { g.computeBoundingBox(); const s = g.boundingBox.getSize(_v); return AX[s.x >= s.y && s.x >= s.z ? 0 : s.y >= s.z ? 1 : 2]; };

// tag a (world-placed) geometry: kind, gloss, grain direction
export function tag(g, kind, gloss = GLOSS[kind | 0], dir = null) {
  if (g.isStandIn) { g.attributes.surf = NONE; return g; }      // (standin.js)
  const d = (dir || longAxis(g)).clone().normalize(); if (d.y < 0) d.negate();
  const n = g.attributes.position.count, a = new Int8Array(n * 4), q = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127), v4 = [q(kind / 8), q(gloss), q(d.x), q(d.z)];
  new Int32Array(a.buffer).fill(new Int32Array(new Int8Array(v4).buffer)[0]);      // (the four bytes at once)
  g.setAttribute('surf', new THREE.BufferAttribute(a, 4, true));      // (4 bytes a corner: the level has a lot of corners)
  return g;
}
// part() that also says what it's made of. The grain runs along the shape's longest side as made (before it's turned),
// unless `grain` (a direction in the shape's own space) says otherwise.
export function sp(geo, color, kind, pos = [0, 0, 0], rot = [0, 0, 0], { gloss = GLOSS[kind | 0], grain = null, scl = [1, 1, 1] } = {}) {
  if (geo.isStandIn) return tag(part(geo, color), kind);
  const d = (grain || longAxis(geo)).clone().applyEuler(_e.set(...rot));
  return tag(part(geo, color, pos, rot, scl), kind, gloss, d);
}
// tag every untagged part a builder made since k.parts[i0], by colour: pick(hex) -> [kind, gloss] (or a kind, or null)
export function tagRange(k, i0, pick) { for (let i = i0; i < k.parts.length; i++) tagOne(k.parts[i], pick); }
// (the whole level's, with turns in between: breath.js)
export async function tagAll(k, pick) { for (const g of k.parts.slice()) { if (late()) await breath(); if (!isPut(g)) tagOne(g, pick); } }      // (one that's been put away was tagged then: kit.js putAway)
export function tagOne(g, pick) { if (g.attributes.surf) return; const c = g.attributes.color; if (!c) return;
    const hex = g.isStandIn ? g.hex : new THREE.Color(c.getX(0), c.getY(0), c.getZ(0)).getHex(), r = pick(hex); if (r == null) return;
    const [kind, gloss] = Array.isArray(r) ? r : [r, GLOSS[r]]; tag(g, kind, gloss); }
// merge parts into one mesh: the shared surface material if any of them says what it's made of
export function meshOf(list) {
  const any = list.some(g => g.attributes.surf);
  if (any) for (const g of list) if (!g.attributes.surf) g.setAttribute('surf', new THREE.BufferAttribute(new Int8Array(g.attributes.position.count * 4), 4, true));
  return new THREE.Mesh(merge(list), any ? surfMat : vcLambert);
}

// ---------------------------------------------------------------- shapes
// a box with rounded edges (seg 1: a chamfer-like round; 2: a proper round). Indexed: part()/sp() unindex it.
export const bev = (w, h, d, r = 0.01, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, Math.max(1e-4, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)));
// a profile run along x (length L, centred): prof = [[out, up], ...] round the section (closed), out along +z
export function moulding(prof, L) {
  const sh = new THREE.Shape(prof.map(([o, u]) => new THREE.Vector2(o, u)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -L / 2); g.rotateY(-Math.PI / 2);      // (the shape's x was "out": now +z; its length along x)
  g.deleteAttribute('uv'); return g;
}
// a turned shape (lathe) from [radius, y] points, bottom up
export const turned = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
// a rounded cushion: a box whose top bulges (pillowy), its edges rounded
export function cushion(w, h, d, r = 0.03, bulge = 0.015) {
  const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), z = p.getZ(i) / (d / 2), y = p.getY(i); if (y > 0) p.setY(i, y + bulge * Math.max(0, 1 - x * x) * Math.max(0, 1 - z * z)); }
  g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- the material
const LITE = quality.buildTier === 'low';
const GLSL_COMMON = `
varying vec4 vSurf; varying vec3 vSP; varying vec3 vSN;
float rsHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rsNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(rsHash(i), rsHash(i + vec3(1, 0, 0)), f.x), mix(rsHash(i + vec3(0, 1, 0)), rsHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(rsHash(i + vec3(0, 0, 1)), rsHash(i + vec3(1, 0, 1)), f.x), mix(rsHash(i + vec3(0, 1, 1)), rsHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float rsAA(vec3 q) { return 1.0 - smoothstep(0.35, 1.1, length(fwidth(q))); }      // (1 while the pattern is bigger than a pixel)
`;
const GLSL_PATTERN = `
  float rsK = floor(vSurf.x * 8.0 + 0.5), rsGl = clamp(vSurf.y, 0.0, 1.0), rsH = 0.0, rsMet = step(3.5, rsK) * step(rsK, 4.5);
#ifndef RS_SURF_LITE
  if (rsK > 0.5) {
    vec3 g = normalize(vec3(vSurf.z, sqrt(max(0.0, 1.0 - dot(vSurf.zw, vSurf.zw))), vSurf.w));
    float t = dot(vSP, g); vec3 cr = vSP - g * t, an = abs(normalize(vSN));
    vec2 uv = (an.x > an.y && an.x > an.z) ? vSP.zy : ((an.y > an.z) ? vSP.xz : vSP.xy);
    float m = 1.0;
    if (rsK < 1.5 && vSurf.x * 8.0 - rsK > 0.12) {      // OAK: the same rings drawn close and fine, with short dark pores along the grain
      float w0 = rsNoise(cr * 5.0 + g * t * 0.5), w1 = rsNoise(cr * 17.0 + g * t * 0.8);
      vec3 rq = cr * 64.0 + g * t * 1.1; float a1 = rsAA(rq * 2.2), ring = fract(rsNoise(rq) * 1.8 + w1 * 1.6 + dot(cr, vec3(30.0)));
      float late = smoothstep(0.35, 0.85, ring) * (1.0 - smoothstep(0.88, 1.0, ring));
      vec3 pq = cr * 520.0 + g * t * 16.0; float a2 = rsAA(pq), pore = smoothstep(0.66, 0.86, rsNoise(pq)) * (0.35 + 0.65 * late);
      m = (0.93 + 0.1 * w0 + 0.06 * w1) * mix(0.975, mix(1.04, 0.86, late), a1) * (1.0 - 0.34 * pore * a2);
      rsH = (1.0 - late) * 0.00007 * a1 - pore * 0.0001 * a2;
    } else if (rsK < 1.5) {       // WOOD: growth rings as streaks along the grain, late-wood bands, fine fibres
      float w0 = rsNoise(cr * 4.0 + g * t * 0.25), n1 = rsNoise(cr * 24.0 + g * t * 0.9);
      float ring = fract(n1 * 3.0 + w0 * 2.5 + dot(cr, vec3(9.0)));
      float late = smoothstep(0.5, 0.85, ring) * (1.0 - smoothstep(0.9, 1.0, ring));
      vec3 fq = cr * 150.0 + g * t * 3.0; float n2 = rsNoise(fq), aa = rsAA(fq);
      m = mix(1.07, 0.8, late) * (0.93 + 0.14 * w0) * mix(1.0, 0.92 + 0.16 * n2, aa);
      rsH = (1.0 - late) * 0.00018 + n2 * 0.00008 * aa;
    } else if (rsK < 2.5) {       // FABRIC: an over-and-under weave, slubby yarn
      vec2 q = uv * 2400.0; float aa = rsAA(vec3(q * 0.16, 0.0));
      float ch = step(0.0, sin(q.x * 0.5) * sin(q.y * 0.5)), th = mix(abs(sin(q.x)), abs(sin(q.y)), ch);
      float slub = rsNoise(vec3(uv * vec2(25.0, 80.0), 1.3));
      m = mix(1.0, 0.84 + 0.2 * th, aa) * (0.94 + 0.12 * slub);
      rsH = th * 0.00012 * aa;
    } else if (rsK < 3.5) {       // LEATHER: a pebbled grain, worn a little shinier in patches
      vec3 q = vSP * 280.0; float n1 = rsNoise(q), n2 = rsNoise(vSP * 22.0), aa = rsAA(q), pb = smoothstep(0.3, 0.75, n1);
      m = (0.92 + 0.12 * n2) * mix(1.0, 0.92 + 0.1 * pb, aa);
      rsH = pb * 0.00009 * aa; rsGl *= 0.75 + 0.5 * n2;
    } else if (rsK < 4.5) {       // METAL: brushed along its length
      vec3 q = cr * 700.0 + g * t * 5.0; float n1 = rsNoise(q), aa = rsAA(q);
      m = mix(1.0, 0.93 + 0.12 * n1, aa) * (0.96 + 0.08 * rsNoise(vSP * 9.0)); rsH = n1 * 0.00002 * aa;
    } else if (rsK < 5.5) {       // GLAZE (porcelain, glass, polished stone): smooth, a faint waviness
      m = 0.99 + 0.02 * rsNoise(vSP * 12.0);
    } else if (rsK < 6.5) {       // PAINT: a faint orange peel and brush drag
      vec3 q = vSP * 170.0; float n1 = rsNoise(q), aa = rsAA(q);
      m = 0.98 + 0.035 * rsNoise(vSP * 14.0); rsH = n1 * 0.00004 * aa;
    } else {                      // STONE / plaster / brick: speckle and pits
      vec3 q = vSP * 200.0; float n1 = rsNoise(vSP * 35.0), n2 = rsNoise(q), aa = rsAA(q);
      m = 0.88 + 0.16 * n1 + 0.08 * n2 * aa; rsH = (n1 * 0.4 + n2 * 0.6 * aa) * 0.00035;
    }
    diffuseColor.rgb *= m;
  }
#endif
`;
const GLSL_BUMP = `
#ifndef RS_SURF_LITE
  { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx);
    float det = dot(dpx, r1) * faceDirection; vec2 dh = vec2(dFdx(rsH), dFdy(rsH));
    if (abs(det) > 0.0) normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2)); }
#endif
`;
const GLSL_SPEC = `
  material.specularShininess = mix(6.0, 150.0, rsGl * rsGl);
  material.specularStrength = rsGl;
  material.specularColor = mix(vec3(0.06), diffuseColor.rgb, rsMet);
  material.diffuseColor *= 1.0 - 0.6 * rsMet;
`;
const GLSL_ENV = `
  if (rsGl > 0.05) { vec3 rsV = normalize(vViewPosition), rsR = inverseTransformDirection(reflect(-rsV, normal), viewMatrix);
    float rsF = pow(1.0 - clamp(dot(normal, rsV), 0.0, 1.0), 5.0);
    vec3 rsSky = ambientLightColor;
  #if NUM_HEMI_LIGHTS > 0
    rsSky += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, 0.5 + 0.5 * rsR.y);
  #endif
  #ifdef WX_LIT
    if (wxqReal) rsSky = mix(rsSky, mix(wxGnd.rgb * 0.8, wxSkyL.rgb * 1.5, smoothstep(-0.1, 0.35, rsR.y)) * (0.5 + 0.5 * wxqAO), wxqOut);      // (outdoors: this sky, sunlight.js)
  #endif
    vec3 rsEnv = rsSky * RECIPROCAL_PI * mix(0.35, 1.0, smoothstep(-0.4, 0.8, rsR.y)) * (0.65 + 0.7 * rsNoise(rsR * 2.5));      // (a soft, blotchy room)
    reflectedLight.indirectSpecular += rsEnv * mix(vec3(0.04 + 0.96 * rsF), diffuseColor.rgb, rsMet) * rsGl * rsGl;
  }
`;
export const surfMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0xffffff });
surfMat.name = 'surface';
surfMat.onBeforeCompile = (sh) => {
  if (LITE) sh.defines = { ...(sh.defines || {}), RS_SURF_LITE: '' };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf; varying vec3 vSP; varying vec3 vSN;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSurf = surf; vSP = position; vSN = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + GLSL_PATTERN)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GLSL_BUMP)
    .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\n' + GLSL_SPEC)
    .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + GLSL_ENV);
};
surfMat.onBeforeCompile.noValues = true;      // (matviews.js: its shader has no values set from outside)
surfMat.customProgramCacheKey = () => 'rs-surf-1' + (LITE ? 'l' : '');

// many copies of one tagged shape (a chair, a bottle): merged parts into one geometry for an InstancedMesh
export const mergeTagged = (list) => { for (const g of list) if (!g.attributes.surf) tag(g, PLAIN, 0, AX[1]); const g = mergeGeometries(list, false); list.forEach(p => p.dispose()); if (!g.isStandIn) g.computeBoundingSphere(); return g; };

// WHAT A PART IS MOST LIKELY MADE OF, from its colour alone (for the parts a builder didn't tag itself): browns are wood,
// dark reds leather, cool light greys and golds metal, near-whites glazed or painted, strong colours painted, the rest
// a matt paint. `known` (hex -> kind or [kind, gloss]) wins.
const _c = new THREE.Color(), _hsl = {};
export function guessKind(hex, known = null) {
  if (known && known.has(hex)) return known.get(hex);
  _c.setHex(hex).getHSL(_hsl); const { h, s, l } = _hsl, deg = h * 360;
  if (l < 0.07) return [PAINT, 0.3];                                                       // black: painted metal, plastic
  if (s < 0.1) { const cool = _c.b > _c.r + 0.015; if (l > 0.55 && l < 0.9 && cool) return [METAL, 0.65]; return l > 0.9 ? [GLAZE, 0.6] : [PAINT, 0.2]; }
  if (deg > 38 && deg < 52 && s > 0.45 && l > 0.4 && l < 0.7) return [METAL, 0.7];        // brass, gold
  if ((deg < 12 || deg > 340) && l < 0.35 && s > 0.35) return [LEATHER, 0.4];              // oxblood, burgundy
  if (deg >= 12 && deg <= 45 && l < 0.62 && s > 0.2) return [WOOD, 0.3];                    // browns, ambers, pine
  if (l > 0.85) return [PAINT, 0.18];                                                       // creams, plaster
  if (s > 0.5) return [PAINT, 0.35];                                                        // strong colours: painted, plastic
  return [PAINT, 0.15];
}

// RELIEF ON THE TEXTURED SURFACES (brick, tiles, carpet, panelling, boards, plaster papers): each picture is also used as
// its own bump map, so mortar sits back from the brick, grout from the tiles and the carpet has a pile. The same
// picture (no new texture, nothing more in memory), one more shader variant. Signs, screens, glass and leaf cards keep
// their flat look. (Not on the LOW tier.)
export function reliefFromMaps(objs, scale = 0.9) {
  if (LITE) return 0; const seen = new Set(); let n = 0;
  for (const o of objs) o.traverse(m => {
    if (!m.isMesh || m.userData.sign || m.userData.tv || m.isSkinnedMesh) return;
    for (const mat of [].concat(m.material)) {
      if (!mat || seen.has(mat) || !mat.map || mat.bumpMap || mat.transparent || mat.alphaTest > 0 || !(mat.isMeshLambertMaterial || mat.isMeshPhongMaterial) || mat.userData.flat) continue;
      seen.add(mat); n++; mat.needsUpdate = true;
      const nrm = mat.map.userData && mat.map.userData.nrm;      // (a picture drawn with its own relief (oysterExterior.js): its normal map, shared)
      if (nrm) { if (!mat.normalMap) { mat.normalMap = nrm; mat.normalScale = new THREE.Vector2(1, 1); } continue; }
      mat.bumpMap = mat.map; mat.bumpScale = scale;
    }
  });
  return n;
}
