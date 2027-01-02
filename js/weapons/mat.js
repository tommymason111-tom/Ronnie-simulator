// THE WEAPONS' MATERIAL (js/weapons, the weapon-asset system: docs/weapons/README.md). Every gun part in the game is
// drawn with ONE shared physically based material, so a gun costs no more draws than before (one per moving part) and
// one shader program does them all. What each bit of a gun is made of rides on its own vertices (built by kit.js):
//   color  its base colour (linear),
//   surf   roughness, metalness, baked ambient occlusion, and its micro-surface (which detail map: polymer stipple,
//          brushed or blasted metal, wood grain, rubber checkering, webbing, a glow) packed with how worn that edge is,
//   wuv    its texture position in metres (so the detail is the same real size on every part and every gun).
// The detail maps are made here once (no picture files): eight small tiling layers in one texture array, each a normal
// map, a roughness tweak and a cavity/albedo tweak. Worn edges (only where the modeller bevelled them) show a little bare
// metal or a scuff: light, believable wear. Reflections are the level's own environment (quality.js), at full strength.
import * as THREE from 'three';
import '../drysky.js';

// the micro-surfaces (a detail layer each; the number is packed into the vertex, three bits)
export const T = { SMOOTH: 0, STIPPLE: 1, BRUSH: 2, BLAST: 3, WOOD: 4, KNURL: 5, FABRIC: 6, GLOW: 7 };
// what things are made of: [base colour (sRGB), roughness, metalness, micro-surface]. Real-world values (dielectrics
// stay dark-to-mid, metals are metallic), so each reacts to light in its own way: polymer soaks it up, blued steel
// throws a sharp highlight, anodised aluminium a broad soft one, rubber barely shines, lenses mirror the room
export const SURF = {
  polymer:   [0x1c1d1f, 0.62, 0.0, T.STIPPLE],      // moulded black polymer (frames, grips, stocks, magazines)
  polyGrey:  [0x3a3c40, 0.62, 0.0, T.STIPPLE],
  polyTan:   [0x7b6849, 0.64, 0.0, T.STIPPLE],      // flat dark earth
  polyOD:    [0x4a4f33, 0.64, 0.0, T.STIPPLE],      // olive drab
  polyRed:   [0x8e1d1a, 0.55, 0.0, T.STIPPLE],
  steel:     [0x2c2e32, 0.38, 0.85, T.BLAST],       // black nitrided / oxide steel (slides, barrels, bolts)
  steelDk:   [0x1d1f22, 0.45, 0.8, T.BLAST],
  blued:     [0x1f2329, 0.24, 0.9, T.BRUSH],        // polished blued steel (the revolver)
  stainless: [0x9ea3a9, 0.3, 1.0, T.BRUSH],         // bare / stainless steel (pins, springs, a revolver's cylinder)
  bare:      [0x7d8288, 0.42, 1.0, T.BLAST],        // machined steel (bolt carriers, feed ramps, the bore)
  bareWr:    [0x7d8288, 0.42, 0.94, T.BLAST],       // the same, where a camo's to go on it (it goes on nothing that's all metal: 0.95 up)
  alu:       [0x2a2c30, 0.5, 0.55, T.BLAST],        // hard-anodised aluminium (receivers, rails, handguards)
  aluTan:    [0x7f6d4d, 0.55, 0.35, T.BLAST],       // cerakoted aluminium
  aluOD:     [0x4b5034, 0.58, 0.3, T.BLAST],
  park:      [0x37393b, 0.68, 0.5, T.BLAST],        // parkerised steel (older military parts)
  paintOD:   [0x515a36, 0.6, 0.0, T.SMOOTH],        // painted metal (warheads, tanks)
  paintRed:  [0xa3241c, 0.42, 0.0, T.SMOOTH],
  paintGrn:  [0x2f4a2c, 0.55, 0.0, T.SMOOTH],
  paintBlk:  [0x18191b, 0.5, 0.0, T.SMOOTH],
  rubber:    [0x151515, 0.88, 0.0, T.KNURL],        // grip panels, butt pads
  rubberSm:  [0x18181a, 0.82, 0.0, T.STIPPLE],
  wood:      [0x5f3b22, 0.5, 0.0, T.WOOD],          // oiled walnut
  woodLt:    [0x9a6a3e, 0.55, 0.0, T.WOOD],
  fabric:    [0x3b3e2e, 0.95, 0.0, T.FABRIC],       // webbing, slings
  fabricBk:  [0x1e1f21, 0.95, 0.0, T.FABRIC],
  glass:     [0x0c141c, 0.04, 0.0, T.SMOOTH],       // coated optics: dark, mirror-smooth
  lens:      [0x203848, 0.06, 0.0, T.SMOOTH],
  brass:     [0xb89548, 0.3, 1.0, T.BRUSH],
  copper:    [0xb06a44, 0.32, 1.0, T.SMOOTH],
  nickel:    [0xc7c9cc, 0.22, 1.0, T.SMOOTH],
  plastic:   [0x2a2b2e, 0.4, 0.0, T.SMOOTH],        // glossy plastic (caps, covers)
  white:     [0xe8e6df, 0.55, 0.0, T.SMOOTH],       // paint markings
  yellow:    [0xd8b21a, 0.5, 0.0, T.SMOOTH],
  red:       [0xc0221c, 0.45, 0.0, T.SMOOTH],
  glowRed:   [0xff2a1a, 0.4, 0.0, T.GLOW],          // reticles and sight dots (they light up)
  glowGrn:   [0x5cff6a, 0.4, 0.0, T.GLOW],
  glowAmb:   [0xffb030, 0.4, 0.0, T.GLOW],
  orange:    [0xd8490f, 0.5, 0.0, T.SMOOTH],
};

// ---- the detail layers: N x N, tiling, made once (about 20ms)
const N = 128, LAYERS = 8;
const hash = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (a, P) => ((a % P) + P) % P;
// value noise that tiles with px x py cells across the layer
function vn(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = wrap(xi, px), x1 = wrap(xi + 1, px), y0 = wrap(yi, py), y1 = wrap(yi + 1, py);
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, px, py, oct, s) { let f = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { f += a * vn(x * (1 << o), y * (1 << o), px << o, py << o, s + o * 31); n += a; a *= 0.5; } return f / n; }
// cellular bumps (polymer stipple): distance to the nearest of one jittered point per cell, tiling
function worley(x, y, G, s) {
  const cx = Math.floor(x), cy = Math.floor(y); let d = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = cx + i, gy = cy + j, wx = wrap(gx, G), wy = wrap(gy, G);
    const px = gx + 0.15 + 0.7 * hash(wx, wy, s), py = gy + 0.15 + 0.7 * hash(wx, wy, s + 7), dd = (px - x) * (px - x) + (py - y) * (py - y); if (dd < d) d = dd; }
  return Math.sqrt(d);
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fract = (x) => x - Math.floor(x);
// each layer: height (0..1, for the normal), roughness and albedo multipliers (around 1), at u, v in 0..1
const LAYER = [
  // SMOOTH: paint and coatings, a faint orange peel
  (u, v) => { const h = fbm(u * 6, v * 6, 6, 6, 3, 11); return [h * 0.5, 0.96 + 0.08 * h, 0.985 + 0.03 * h]; },
  // STIPPLE: moulded polymer texture, fine bumps with darker pits between
  (u, v) => { const d = worley(u * 22, v * 22, 22, 5), b = 1 - sstep(0.12, 0.62, d), n = fbm(u * 8, v * 8, 8, 8, 2, 3); return [b * 0.85 + n * 0.15, 1.05 - 0.1 * b, 0.95 + 0.06 * b + 0.03 * n]; },
  // BRUSH: brushed or turned metal, fine lines along u
  (u, v) => { const l = fbm(u * 2, v * 160, 2, 160, 2, 23), s = fbm(u * 4, v * 24, 4, 24, 2, 29); return [l * 0.8 + s * 0.2, 0.86 + 0.3 * l, 0.95 + 0.1 * l]; },
  // BLAST: bead-blasted, anodised or parkerised, a fine even grain
  (u, v) => { const g = fbm(u * 48, v * 48, 48, 48, 2, 41), m = fbm(u * 5, v * 5, 5, 5, 2, 43); return [g * 0.9 + m * 0.1, 0.94 + 0.12 * g + 0.06 * m, 0.97 + 0.04 * g + 0.04 * (m - 0.5)]; },
  // WOOD: grain along u, its bands wandering, pores
  (u, v) => { const w = fbm(u * 2, v * 3, 2, 3, 3, 53), t = v * 10 + w * 2.2, band = 0.5 + 0.5 * Math.sin(t * Math.PI * 2), pore = sstep(0.62, 0.8, fbm(u * 6, v * 90, 6, 90, 2, 59));
    return [band * 0.4 + pore * 0.6, 0.92 + 0.12 * band + 0.1 * pore, 0.78 + 0.3 * band - 0.22 * pore]; },
  // KNURL: diamond checkering (rubber grips, butt pads, knurled steel)
  (u, v) => { const F = 12, a = 1 - 2 * Math.abs(fract((u + v) * F) - 0.5), b = 1 - 2 * Math.abs(fract((u - v) * F) - 0.5), h = Math.min(a, b); return [h, 1.1 - 0.2 * h, 0.78 + 0.26 * h]; },
  // FABRIC: woven webbing
  (u, v) => { const W = 16, cx = Math.floor(u * W), cy = Math.floor(v * W), ck = (cx + cy) & 1, h = ck ? Math.sin(Math.PI * fract(v * W)) : Math.sin(Math.PI * fract(u * W)), n = fbm(u * 16, v * 16, 16, 16, 1, 61); return [h * 0.85 + n * 0.15, 1.0, 0.82 + 0.25 * h]; },
  // GLOW: flat
  () => [0, 1, 1],
];
// how far each layer's detail tiles (cycles a metre) and how strong its bumps are; read by the shader below as well
const TILE = [14, 70, 12, 60, 4, 55, 45, 1], BUMP = [0.07, 0.22, 0.12, 0.1, 0.2, 0.55, 0.5, 0];
let DET = null;
export function detailTexture() {
  if (DET) return DET;
  const data = new Uint8Array(N * N * 4 * LAYERS), h = new Float32Array(N * N), rq = new Float32Array(N * N), aq = new Float32Array(N * N);
  for (let L = 0; L < LAYERS; L++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = LAYER[L](i / N, j / N), k = j * N + i; h[k] = r[0]; rq[k] = r[1]; aq[k] = r[2]; }
    const o = L * N * N * 4, s = BUMP[L] > 0 ? 6 : 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i;
      const dx = (h[j * N + ((i + 1) % N)] - h[j * N + ((i + N - 1) % N)]) * s, dy = (h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i]) * s, l = Math.hypot(dx, dy, 1);
      data[o + k * 4] = Math.round((-dx / l * 0.5 + 0.5) * 255); data[o + k * 4 + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255);
      data[o + k * 4 + 2] = Math.round(Math.min(1, Math.max(0, (rq[k] - 0.6) / 0.8)) * 255); data[o + k * 4 + 3] = Math.round(Math.min(1, Math.max(0, (aq[k] - 0.6) / 0.8)) * 255); }
  }
  const t = new THREE.DataArrayTexture(data, N, N, LAYERS); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; t.userData.keep = true; t.name = 'weapon detail';
  return (DET = t);
}

// ---- the shader: MeshStandardMaterial, its roughness, metalness, normal, ambient occlusion and glow read per vertex
const f = (a) => `float[8](${a.map(x => x.toFixed(3)).join(', ')})`;
const VERT_HEAD = `attribute vec4 surf;\nattribute vec2 wuv;\nvarying vec4 vSurf;\nvarying vec2 vWuv;\nvarying vec3 vCamP;\nvarying vec3 vCamN;\n`;
const FRAG_HEAD = `uniform highp sampler2DArray wDet;\nuniform float wGlow;\nuniform highp sampler2D wCam;\nuniform vec4 wCamK;\nuniform vec4 wCamF;\nuniform vec3 wCamC;\nuniform highp float wTime;\nuniform sampler2D wTexA;\nuniform sampler2D wTexB;\nuniform sampler2D wTexC;\nuniform vec3 wBk;\nvarying vec4 vSurf;\nvarying vec2 vWuv;\nvarying highp vec3 vCamP;\nvarying vec3 vCamN;
const float W_TILE[8] = ${f(TILE)};\nconst float W_BUMP[8] = ${f(BUMP)};
mat3 wFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
  vec3 q0 = dFdx( eye_pos.xyz ), q1 = dFdy( eye_pos.xyz ); vec2 st0 = dFdx( uv.st ), st1 = dFdy( uv.st );
  vec3 N = surf_norm, q1perp = cross( q1, N ), q0perp = cross( N, q0 );
  vec3 T = q1perp * st0.x + q0perp * st1.x, B = q1perp * st0.y + q0perp * st1.y;
  float det = max( dot( T, T ), dot( B, B ) ), scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
  return mat3( T * scale, B * scale, N );
}
// a camo's picture as seen from the side (a = 0), the top (1) or the end (2) of the gun, its size on screen given (d: the
// same with the changes across and down a pixel, so the picture's level is right where one side meets another)
vec2 wCamUv( vec3 p, int a, float s ) { return ( a == 0 ? vec2( s * p.z, p.y ) : a == 1 ? vec2( - p.z, p.x + 0.03 ) : p.xy ) * wCamK.yz; }
vec4 wCamAt( vec3 p, vec3 px, vec3 py, int a, float s ) { vec2 o = wCamUv( vec3( 0.0 ), a, s ); return textureGrad( wCam, wCamUv( p, a, s ), wCamUv( px, a, s ) - o, wCamUv( py, a, s ) - o ); }
`;
// after the vertex colour: the micro-surface's albedo, then the worn edges
const FRAG_COLOR = `#include <color_fragment>
  float wPack = floor( vSurf.w * 255.0 + 0.5 ); int wT = int( floor( wPack / 32.0 + 0.001 ) ); float wEdge = clamp( ( wPack - float( wT ) * 32.0 ) / 31.0, 0.0, 1.0 );
  // (a rebuilt gun, js/weapons/baked.js: its own picture says all this, a dot at a time; the grain under it's still the shared one)
  bool wIs = wBk.x > 0.5; vec4 wA = vec4( 1.0 ), wB = vec4( 0.5, 0.5, 1.0, 0.0 ); if ( wIs ) { vec3 wF = texture( wTexC, vWuv ).rgb; wA = vec4( texture( wTexA, vWuv ).rgb, wF.r ); wB = vec4( texture( wTexB, vWuv ).rg, wF.gb ); diffuseColor.rgb = wA.rgb; wEdge = 0.0; }
  vec2 wUv = vWuv * W_TILE[ wT ] * ( wIs ? wBk.y * 1.7 : 1.0 ); vec4 wD = texture( wDet, vec3( wUv, float( wT ) ) );
  diffuseColor.rgb *= wIs ? 0.8 + 0.4 * wD.a : 0.6 + 0.8 * wD.a;
  float wMet = vSurf.y, wRub = wEdge * wEdge, wRgh = vSurf.x * ( 0.6 + 0.8 * wD.b ), wPlate = 0.0, wWorn = 0.0; if ( wIs ) { wWorn = vSurf.y > 0.9 ? 0.0 : smoothstep( 0.25, 0.8, wB.a ); wMet = wB.a; wRgh = wB.b * ( 0.8 + 0.4 * wD.b ); } vec3 wLit = vec3( 0.0 ), wCn = vec3( 0.0, 0.0, 1.0 ); vec2 wCx = vec2( 0.0 ), wCy = vec2( 0.0 );
  // THE CAMO (wCamK.x: 0 none, 1 a picture, 2 an engraved plate, 3 dark matter), on everything but rubber, webbing, glass,
  // lights, holes (their shadow's baked in: vSurf.z) and, for a picture, small bright metal
  if ( wCamK.x > 0.5 ) {
    vec3 cPx = dFdx( vCamP ), cPy = dFdy( vCamP ), cN = abs( normalize( vCamN ) ); float cS = vCamN.x > 0.0 ? - 1.0 : 1.0, cT = smoothstep( - 0.08, 0.08, cN.y - cN.x ); bool cE = cN.z > max( cN.x, cN.y );
    if ( wT < 5 && vSurf.x > 0.1 && vSurf.z > 0.45 && ( wCamK.x > 1.5 || ( wIs ? vSurf.y : wMet ) < 0.95 ) ) {
      if ( wCamK.x < 1.5 ) {
        vec3 c = cE ? wCamAt( vCamP, cPx, cPy, 2, cS ).rgb : cT <= 0.0 ? wCamAt( vCamP, cPx, cPy, 0, cS ).rgb : cT >= 1.0 ? wCamAt( vCamP, cPx, cPy, 1, cS ).rgb : mix( wCamAt( vCamP, cPx, cPy, 0, cS ).rgb, wCamAt( vCamP, cPx, cPy, 1, cS ).rgb, cT );
        diffuseColor.rgb = c * ( 0.6 + 0.8 * wD.a ) * 0.82; wMet = wCamF.x; wRgh = mix( wRgh, wCamK.w, 0.75 );
      } else if ( wCamK.x < 2.5 ) {
        int cA = cE ? 2 : cT > 0.5 ? 1 : 0; vec4 c = wCamAt( vCamP, cPx, cPy, cA, cS ); vec2 cO = wCamUv( vec3( 0.0 ), cA, cS ); wCx = wCamUv( cPx, cA, cS ) - cO; wCy = wCamUv( cPy, cA, cS ) - cO;
        wPlate = 1.0; wCn = vec3( ( c.rg * 2.0 - 1.0 ) * wCamF.y, 1.0 ); diffuseColor.rgb = wCamC * mix( wCamF.w, 1.0, c.b ) * ( 0.85 + 0.3 * ( wD.a - 0.5 ) ); wMet = wCamF.x; wRgh = mix( 0.6, wCamK.w * ( 0.7 + 0.6 * wD.b ), c.b );
      } else {
        // dark matter: black glass with something going on inside it. Two clouds sliding over each other, bright threads
        // where they fold, and a sky chart in front of them that comes and goes a sign at a time
        vec2 q = vec2( vCamP.z + vCamP.x * 0.35, vCamP.y + vCamP.x ) * wCamK.yz; float t = wTime;
        vec4 a = texture( wCam, q * 0.8 + vec2( t * 0.021, - t * 0.013 ) ); vec4 b = texture( wCam, q * 1.3 + vec2( - t * 0.017, t * 0.026 ) + ( a.rg - 0.5 ) * 0.35 );
        vec4 e = texture( wCam, q * 0.55 + vec2( t * 0.009, t * 0.012 ) + ( b.rg - 0.5 ) * 0.5 ); vec4 k = wCamAt( vCamP, cPx, cPy, cE ? 2 : cT > 0.5 ? 1 : 0, cS );
        float cl = smoothstep( 0.42, 0.85, a.r * 0.5 + e.r * 0.6 ), th = smoothstep( 0.70, 1.0, b.g * 0.55 + e.g * 0.52 ), hot = th * th * smoothstep( 0.45, 0.75, a.g );
        float tw = 0.5 + 0.5 * sin( t * 1.7 + ( vCamP.z * 31.0 + vCamP.y * 57.0 ) ), rim = pow( 1.0 - saturate( abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ) ), 4.0 );
        wLit = vec3( 0.022, 0.001, 0.070 ) * cl + vec3( 0.20, 0.008, 0.62 ) * th * ( 0.3 + 0.8 * cl ) + vec3( 0.62, 0.16, 0.95 ) * hot + vec3( 0.80, 0.66, 1.25 ) * k.b * ( 0.3 + 0.7 * tw ) + vec3( 0.75, 0.62, 1.0 ) * k.a * ( 1.1 - 0.8 * tw ) + vec3( 0.10, 0.004, 0.30 ) * rim;
        wLit *= mix( 0.35, 1.0, wIs ? wA.a : vSurf.z ) * wCamF.y; diffuseColor.rgb = vec3( 0.006, 0.003, 0.012 ); wMet = 0.0; wRgh = wCamK.w; wPlate = 2.0;
      }
      wRub *= wCamF.z; if ( wIs ) wRub = wWorn * min( 1.0, wCamF.z * 1.6 );
    }
  }
  vec3 wBare = mix( diffuseColor.rgb * 1.5 + 0.015, vec3( 0.42, 0.43, 0.45 ), ( wIs ? 1.0 : step( 0.3, wMet ) * 0.75 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, wBare, wRub * 0.85 );`;
const FRAG_ROUGH = `float roughnessFactor = clamp( wRgh * ( 1.0 - 0.3 * wRub ), 0.03, 1.0 );`;
const FRAG_METAL = `float metalnessFactor = clamp( wMet + wRub * ( wIs ? 1.0 : step( 0.3, wMet ) * 0.15 ), 0.0, 1.0 );`;
const FRAG_NORMAL = `{ vec3 wN = vec3( wD.xy * 2.0 - 1.0, 1.0 ); wN.xy *= W_BUMP[ wT ] * ( 1.0 - 0.7 * min( wPlate, 1.0 ) ); mat3 wTbn = wFrame( - vViewPosition, normal, wUv ); wTbn[0] *= faceDirection; wTbn[1] *= faceDirection; if ( wIs ) { vec2 wS = wB.xy * 2.0 - 1.0; float wZ = sqrt( max( 0.04, 1.0 - dot( wS, wS ) ) ); wN.xy = wN.xy * ( wT == 1 ? 0.55 : 0.35 ) + wS / wZ; }
  if ( wCn.x != 0.0 || wCn.y != 0.0 ) { vec3 cQ0 = dFdx( - vViewPosition ), cQ1 = dFdy( - vViewPosition ), cP1 = cross( cQ1, normal ), cP0 = cross( normal, cQ0 ), cTn = cP1 * wCx.x + cP0 * wCy.x, cBn = cP1 * wCx.y + cP0 * wCy.y; float cD = max( dot( cTn, cTn ), dot( cBn, cBn ) ); if ( cD > 0.0 ) normal = normalize( normal + ( cTn * wCn.x + cBn * wCn.y ) * inversesqrt( cD ) * faceDirection ); }
  normal = normalize( wTbn[0] * wN.x + wTbn[1] * wN.y + normal ); }`;
const FRAG_AO = `#include <aomap_fragment>
  if ( wPlate > 1.5 ) reflectedLight.indirectSpecular *= vec3( 0.18, 0.06, 0.36 );      // (dark matter gives back the room in violet, and not much of it)
  { float wAo = wIs ? wA.a : vSurf.z; reflectedLight.indirectDiffuse *= wAo;
  #if defined( USE_ENVMAP ) && defined( STANDARD )
    float wNV = saturate( dot( geometryNormal, geometryViewDir ) ); reflectedLight.indirectSpecular *= computeSpecularOcclusion( wNV, wAo, material.roughness );
  #endif
  }`;
const FRAG_GLOW = `#include <emissivemap_fragment>
  if ( wT == 7 ) totalEmissiveRadiance += diffuseColor.rgb * wGlow; totalEmissiveRadiance += wLit;`;

// one material for every gun; ENV: the level's reflections (quality.js), used at full strength (metal needs them).
// A GUN WITH A CAMO has the same material again with that camo's picture and numbers in it (one a camo, made when it's first
// worn): the same program, so nothing new to build and no more draws; a gun with none skips the camo's lines
let MAT = null, NONE = null, envNow = null;
const CAMS = new Map(), SKINS = new Map(), clock = { still: null, get value() { return clock.still ?? (performance.now() / 1000) % 3600; } }; export const stillCamos = (t = null) => { clock.still = t; };      export const holdCamos = stillCamos;      // (held still while a picture's taken, or no two are the same. Read as it's drawn: nothing to run each frame)
function make(name, C) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1 }); m.name = name;
  const det = detailTexture();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { wDet: { value: det }, wGlow: { value: 2.2 }, wTime: clock }, skinVals(), C);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_HEAD + '#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSurf = surf; vWuv = wuv; vCamP = position; vCamN = normal;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef WX_ON\n  vWxSk = 0.0;\n#endif')      // (a rebuilt gun's jointed, like a body, but it isn't skin: no glow through it with the sun behind: sunlight.js);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_HEAD + '#include <common>')
      .replace('#include <color_fragment>', FRAG_COLOR).replace('#include <roughnessmap_fragment>', FRAG_ROUGH).replace('#include <metalnessmap_fragment>', FRAG_METAL)
      .replace('#include <normal_fragment_maps>', FRAG_NORMAL).replace('#include <aomap_fragment>', FRAG_AO).replace('#include <emissivemap_fragment>', FRAG_GLOW);
  };
  m.customProgramCacheKey = () => 'weapon-pbr-5';
  m.userData.keep = true; return m;
}
// A REBUILT GUN'S OWN PICTURES (baked.js), and the materials that wear them: plain, and one for each camo it's been seen in. They share
// the camo's numbers (the same objects), so a camo's picture coming in is on all of them at once; the same program as every other gun
const noTex = () => NONE || (NONE = keepTex(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)));
const skinVals = () => ({ wTexA: { value: noTex() }, wTexB: { value: noTex() }, wTexC: { value: noTex() }, wBk: { value: new THREE.Vector3() } });
export function dropSkin(key, s) { if (SKINS.get(key) === s) SKINS.delete(key); for (const m of s.mats.values()) m.dispose(); for (const t of s.tex) t.dispose(); }
export function bakedSkin(key, tex, perUV) { const [a, b, c] = tex, s = { key, tex, V: { wTexA: { value: a }, wTexB: { value: b }, wTexC: { value: c }, wBk: { value: new THREE.Vector3(1, perUV, 0) } }, mats: new Map() }; SKINS.set(key, s); return s; }
function skinned(s, base, C, k) { let m = s.mats.get(k); if (!m) { m = make(`${base.name} on ${s.key}`, { ...C, ...s.V }); m.envMap = base.envMap; m.envMapIntensity = base.envMapIntensity; s.mats.set(k, m); } return m; }
const everyMat = () => [wpnMaterial(), ...[...CAMS.values()].map(c => c.m), ...[...SKINS.values()].flatMap(s => [...s.mats.values()])];
const camVals = () => ({ wCam: { value: noTex() }, wCamK: { value: new THREE.Vector4() }, wCamF: { value: new THREE.Vector4() }, wCamC: { value: new THREE.Color() } });
const keepTex = (t) => { t.needsUpdate = true; t.userData.keep = true; return t; };
let MATC = null;
export function wpnMaterial(skin = null) { if (!MAT) MAT = make('weapon', MATC = camVals()); return skin ? skinned(skin, MAT, MATC, '') : MAT; }
// a camo's material, plain until its picture's in (setCamoArt). look: { rough, metal, bump, wear, tint, cut, size: [m, m] }
export function camoMaterial(id, skin = null) {
  if (skin) { const m = camoMaterial(id); return skinned(skin, m, CAMS.get(id).C, id); }
  let c = CAMS.get(id); if (c) return c.m; const C = camVals(), m = make('weapon camo ' + id, C); m.envMap = wpnMaterial().envMap; m.envMapIntensity = MAT.envMapIntensity; CAMS.set(id, { m, C, tex: null }); return m;
}
// (one nobody's wearing any more: its picture goes, and it's made again if it's asked for)
export function dropCamoArt(id) { const c = CAMS.get(id); if (!c || !c.tex) return; c.tex.dispose(); c.tex = null; c.C.wCam.value = NONE; c.C.wCamK.value.set(0, 0, 0, 0); }
// THE LOCKER'S GUNS (js/camopage.js, only while that page's open) are drawn by another renderer than the game's: these materials with its
// light on them. What comes back gives the light back (unless a game's put its own on since) and takes them off that renderer:
// (mat, tex) are its own handlers for something being thrown away (js/roomlight.js onLoan), and left on these, they'd keep the whole of it for good
export function lendWeapons(env, intensity = 1) {
  const m0 = wpnMaterial(), was = m0.envMap, k = m0.envMapIntensity, all = everyMat; for (const m of all()) { m.envMap = env; m.envMapIntensity = intensity; m.needsUpdate = true; }
  return (mat, tex) => { for (const m of all()) { if (m.envMap === env) { m.envMap = was; m.envMapIntensity = k; m.needsUpdate = true; } if (mat && m.hasEventListener('dispose', mat)) mat({ target: m }); }
    if (tex) for (const t of [detailTexture(), NONE, ...[...CAMS.values()].map(c => c.tex), ...[...SKINS.values()].flatMap(s => s.tex)]) if (t && t.hasEventListener('dispose', tex)) tex({ target: t }); };
}
export const camoReady = (id) => { const c = CAMS.get(id); return !!(c && c.tex); };
export function setCamoArt(id, art, look = {}) {
  camoMaterial(id); const c = CAMS.get(id), { C } = c, [w, h] = look.size || [0.25, 0.125]; if (c.tex) c.tex.dispose();
  const t = c.tex = keepTex(art.cv ? new THREE.CanvasTexture(art.cv) : new THREE.DataTexture(art.data, art.w, art.h, THREE.RGBAFormat)); t.name = 'camo ' + id; t.colorSpace = art.cv ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  C.wCam.value = t; C.wCamK.value.set(art.kind, 1 / w, 1 / h, look.rough ?? 0.45); C.wCamF.value.set(look.metal ?? 0, look.bump ?? 1, look.wear ?? 0.5, look.cut ?? 0.25); C.wCamC.value.set(look.tint ?? 0xffffff);
}
// the level's reflections: set by whoever has them (snd.js asks quality.js); null leaves the scene's own
// (they're a picture of the place by day: after dark a gun went on shining as if it was noon beside arms gone dim. weaponSky, as the sky's set: js/main.js)
let dark = 1;
export function weaponSky(name) { const k = /night/.test(name) ? 0.5 : name === 'storm' ? 0.75 : 1; if (k === dark) return; if (MAT) for (const m of everyMat()) if (m.envMap && m.envMap === envNow) m.envMapIntensity *= k / dark; dark = k; }
export function setWeaponEnv(tex, intensity = 1) { intensity *= dark; for (const m of everyMat()) { if (tex && m.envMap !== tex) { m.envMap = tex; m.needsUpdate = true; } m.envMapIntensity = intensity; } envNow = tex; }
export const weaponEnv = () => envNow;
// a stand-in drawn by nobody (layer 31) with this material, for the shader warm-up while a level loads (shaderwarm.js)
export function weaponWarmProbe() {
  const g = new THREE.BufferGeometry(), P = [0, 0, 0, 0.01, 0, 0, 0, 0.01, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(9).fill(255), 3, true)); g.setAttribute('wuv', new THREE.Float32BufferAttribute(new Array(6).fill(0), 2));
  g.setAttribute('surf', new THREE.BufferAttribute(new Uint8Array(12).fill(128), 4, true));
  const o = new THREE.Mesh(g, wpnMaterial()); o.name = 'weapon warm probe'; o.frustumCulled = false; o.layers.set(31); o.raycast = () => {};
  const g2 = g.clone(); g2.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4)); g2.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(12).map((v, i) => i % 4 ? 0 : 255), 4, true)); const j = new THREE.SkinnedMesh(g2, wpnMaterial()), b = new THREE.Bone(); j.add(b); j.bind(new THREE.Skeleton([b])); j.name = 'weapon warm probe, jointed'; j.frustumCulled = false; j.layers.set(31); j.raycast = () => {}; o.add(j); return o;      // (a rebuilt gun's body: its small parts move)
}
// (the packing the kit writes and the shader reads: roughness, metalness, AO as bytes, then micro-surface x 32 + edge wear)
export const packSurf = (rough, metal, ao, type, edge) => [Math.round(rough * 255), Math.round(metal * 255), Math.round(Math.min(1, Math.max(0, ao)) * 255), (type & 7) * 32 + Math.round(Math.min(1, Math.max(0, edge)) * 31)];
