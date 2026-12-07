// LEWIS'S KITCHEN, finished off (the owner, 2026-12-06, from a photo of the game): the walls' plaster (its own picture
// and normal map), a glass alcove let into the wall beside the fridge with Lewy's pub glasses in rows, a wall calendar
// you can read (it was a red-framed poster nobody could), two framed prints, and skirting and coving that turn the
// new build-out's corners properly (mitred, not butted).
//   glassAlcove(k, scene, o): the navy lining lit by LED strips under each shelf, an oak sill and shelves, and the
//     glasses: Guinness pints and halves, Carling, Heineken and Peroni pints, Newcastle and Foster's halves, Stella
//     chalices, Jack Daniel's tumblers, dimpled tankards. One instanced draw a shape and one material for them all:
//     clear in the middle, bright at the edges (where real glass reflects most), the room's reflections over it, the
//     thick bases greener, and each brand printed on the front (a small atlas, chosen per glass)
//   wallCalendar(k, scene, axis, c, a, y, d): JUNE: the bins on Thursdays, the gym on Mondays (struck out), payday
//   framedPrints(k, scene, list): pictures behind glass in moulded frames (one draw for the pictures, one for the glass)
//   plasterWalls(scene, geos): the house's painted skins (gardenfit6 paintSkin's `into`) in one mesh, with the
//     plaster's stipple, roller nap and a wall's slight waviness in a picture and a normal map (surface.js reliefFromMaps
//     hands it the normal map, as everywhere else: not on the low build tier)
//   trimM(k, axis, c, a0, a1, d, col, ceil, ends): skirting + coving along a wall face, each end mitred round an outer
//     corner (+1), cut back for an inner one (-1) or square (0)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sp, bev, WOOD, METAL, PAINT } from './surface.js';
import { frame } from './gardenfit.js';
import { recolour } from './gardenfit5.js';
import { canvasTex } from '../textures.js';
import { LABELS, guinnessHarp, guinnessWord } from '../brands.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; s = (s % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const SANS = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", "Liberation Serif", serif';
const HAND = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", "Bradley Hand", cursive';
// words drawn at the size that fits (never squeezed by fillText's maxWidth: the sign-fit test checks)
function fit(g, s, x, y, maxW, size, col, { font = SANS, weight = 900, style = '', align = 'center', stroke = null, lw = 0 } = {}) {
  for (;; size -= 1) { g.font = `${style} ${weight} ${size}px ${font}`.trim(); if (g.measureText(s).width <= maxW || size <= 6) break; }
  g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y); return size;
}
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// ---------------------------------------------------------------------------------------------------- trims
const SKIRT_P = [[0, 0], [0.018, 0], [0.018, 0.098], [0.016, 0.106], [0.011, 0.11], [0.011, 0.118], [0.006, 0.126], [0, 0.13]];
const COVE_P = [[0, 0], [0.004, 0.01], [0.01, 0.024], [0.02, 0.04], [0.034, 0.055], [0.05, 0.066], [0.06, 0.07], [0, 0.07]];
function runGeo(prof, axis, c, a0, a1, d, y0, ends) {
  const L = a1 - a0, g = new THREE.ExtrudeGeometry(new THREE.Shape(prof.map(([o, u]) => new THREE.Vector2(o, u))), { depth: L, bevelEnabled: false, curveSegments: 4 });
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const o = p.getX(i), u = p.getY(i), s0 = p.getZ(i), s = s0 < L / 2 ? s0 - ends[0] * o : s0 + ends[1] * o;      // (each end slid along by how far out it is: a 45-degree cut)
    if (axis === 'z') p.setXYZ(i, c + d * o, y0 + u, a0 + s); else p.setXYZ(i, a0 + s, y0 + u, c + d * o);
  }
  if ((axis === 'z') === (d < 0)) for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); }   // (a mirrored placing: turn its faces back out)
  g.computeVertexNormals(); return g;
}
export function trimM(k, axis, c, a0, a1, d, col, ceil, ends = [0, 0]) {
  k.parts.push(sp(runGeo(SKIRT_P, axis, c, a0, a1, d, 0, ends), col, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.4 }));
  if (ceil) k.parts.push(sp(runGeo(COVE_P, axis, c, a0, a1, d, ceil - 0.07, ends), col, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.15 }));
}

// ---------------------------------------------------------------------------------------------------- plaster
// One square of wall, 0.8m a side, tiling: emulsion's fine orange peel (~3-5mm), the roller's nap (~1.5cm), a slow
// waviness (~13cm), and in the picture a faint mottle. The picture is near-white: the skins' own colours (scuffs,
// corners, cut-in) stay.
const PLASTER_M = 0.8;
function plasterMaps() {
  const N = 512, per = (P, seed) => { const r = rng(seed), g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
    return (x, y) => { const X = x * P / N, Y = y * P / N, xi = Math.floor(X), yi = Math.floor(Y), fx = X - xi, fy = Y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      const i0 = xi % P, j0 = yi % P, i1 = (i0 + 1) % P, j1 = (j0 + 1) % P, a = g[j0 * P + i0], b = g[j0 * P + i1], c = g[j1 * P + i0], e = g[j1 * P + i1];
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy; }; };
  const st = per(170, 11), st2 = per(256, 13), nap = per(54, 23), wav = per(6, 37), mot = per(14, 51), mot2 = per(40, 61);
  const HF = new Float32Array(N * N), HB = new Float32Array(N * N), col = new Uint8Array(N * N * 4), nrm = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    HF[i] = st(x, y) * 0.5 + st2(x, y) * 0.35 + nap(x, y) * 0.4; HB[i] = wav(x, y);
    const v = 0.968 + (mot(x, y) - 0.5) * 0.035 + (mot2(x, y) - 0.5) * 0.014 + (HF[i] - 0.6) * 0.03;
    col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = Math.round(255 * Math.min(1, Math.max(0, v))); col[i * 4 + 3] = 255;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, xm = y * N + (x + N - 1) % N, xp = y * N + (x + 1) % N, ym = ((y + N - 1) % N) * N + x, yp = ((y + 1) % N) * N + x;
    const gx = (HF[xp] - HF[xm]) * 0.2 + (HB[xp] - HB[xm]) * 2.2, gy = (HF[yp] - HF[ym]) * 0.2 + (HB[yp] - HB[ym]) * 2.2, l = Math.hypot(gx, gy, 1);
    nrm[i * 4] = Math.round((-gx / l * 0.5 + 0.5) * 255); nrm[i * 4 + 1] = Math.round((-gy / l * 0.5 + 0.5) * 255); nrm[i * 4 + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); nrm[i * 4 + 3] = 255;
  }
  const tex = (data) => { const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
  const map = tex(col), n = tex(nrm); map.userData.nrm = n;
  return { map, nrm: n };
}
export function plasterWalls(scene, geos) {
  if (!geos.length) return null;
  const { map } = plasterMaps();
  for (const g of geos) {
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a);
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); uv[i * 2] = (side ? p.getZ(i) : p.getX(i)) / PLASTER_M; uv[i * 2 + 1] = p.getY(i) / PLASTER_M; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, map, shininess: 14 });
  mat.specular.setRGB(0.035, 0.035, 0.033); mat.color.setRGB(1.035, 1.035, 1.035);      // (the picture averages ~0.97: the paint's colour as it was)
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.receiveShadow = true; m.name = 'plaster'; m.userData.noCast = true;      // (the walls' own boxes cast their shadows)
  scene.add(m); return m;
}

// ---------------------------------------------------------------------------------------------------- the glasses
// outside profiles [radius, height] from the middle of the foot up to the rim (metres); yb: the inside's bottom
const SHAPES = {
  nonic: { yb: 0.016, band: [0.036, 0.108, 1.0], out: [[0, 0.002], [0.025, 0], [0.0295, 0.0012], [0.0306, 0.005], [0.031, 0.014], [0.0338, 0.05], [0.0368, 0.085], [0.0398, 0.11], [0.0428, 0.121], [0.0444, 0.1275], [0.0437, 0.1345], [0.0422, 0.143], [0.0418, 0.15]] },
  tulip: { yb: 0.016, band: [0.04, 0.114, 0.98], out: [[0, 0.002], [0.025, 0], [0.029, 0.0012], [0.0302, 0.005], [0.0305, 0.014], [0.0315, 0.035], [0.0345, 0.06], [0.0392, 0.09], [0.0428, 0.113], [0.0438, 0.127], [0.0428, 0.142], [0.0405, 0.157]] },
  conical: { yb: 0.016, band: [0.04, 0.112, 1.0], out: [[0, 0.002], [0.025, 0], [0.0292, 0.0012], [0.0303, 0.005], [0.0306, 0.014], [0.0362, 0.08], [0.0412, 0.143], [0.0416, 0.155]] },
  chalice: { yb: 0.074, band: [0.098, 0.168, 0.83], out: [[0, 0.0015], [0.033, 0], [0.0365, 0.0015], [0.0372, 0.004], [0.034, 0.0065], [0.02, 0.009], [0.009, 0.013], [0.0062, 0.02], [0.0058, 0.034], [0.0085, 0.039], [0.0085, 0.043], [0.006, 0.048], [0.0062, 0.058], [0.009, 0.064], [0.016, 0.07], [0.027, 0.08], [0.0365, 0.095], [0.0412, 0.115], [0.0428, 0.14], [0.0428, 0.172]] },
  tumbler: { yb: 0.019, t: 0.0028, band: [0.024, 0.088, 0.8], out: [[0, 0.002], [0.034, 0], [0.0385, 0.0015], [0.0398, 0.006], [0.04, 0.018], [0.0415, 0.06], [0.0425, 0.092]] },
  tankard: { yb: 0.012, t: 0.0034, band: null, dimples: true, out: [[0, 0.002], [0.036, 0], [0.0405, 0.0015], [0.0418, 0.006], [0.0425, 0.014], [0.0445, 0.03], [0.0462, 0.05], [0.0472, 0.07], [0.0474, 0.09], [0.0468, 0.106], [0.0461, 0.112], [0.0466, 0.117], [0.0466, 0.128]] },
};
function glassGeo(name) {
  const S = SHAPES[name], t = S.t || 0.0024, yb = S.yb;
  let out = S.out;
  if (S.dimples) {      // (a fine profile up the dimpled barrel)
    const f = []; for (let i = 0; i < out.length; i++) { f.push(out[i]); const n = out[i + 1]; if (n && n[1] > 0.016 && out[i][1] < 0.108) { const m = Math.ceil((n[1] - out[i][1]) / 0.0025); for (let j = 1; j < m; j++) f.push([out[i][0] + (n[0] - out[i][0]) * j / m, out[i][1] + (n[1] - out[i][1]) * j / m]); } }
    out = f;
  }
  const [rr, ry] = out[out.length - 1], lip = [];
  for (let i = 1; i <= 3; i++) { const a = i * Math.PI / 4; lip.push([rr - t / 2 + Math.cos(a) * t / 2, ry + Math.sin(a) * t / 2]); }
  const rAt = (y) => { for (let i = 1; i < out.length; i++) if (out[i][1] >= y) { const [r0, y0] = out[i - 1], [r1, y1] = out[i]; return r0 + (r1 - r0) * (y - y0) / Math.max(1e-6, y1 - y0); } return rr; };
  const inn = [[rr - t, ry]];
  const so = S.out;      // (the inside follows the plain profile: the dimples are only pressed into the outside)
  for (let i = so.length - 2; i >= 0 && so[i][1] > yb + 0.007; i--) inn.push([so[i][0] - t, so[i][1]]);
  const rb = rAt(yb + 0.005) - t; inn.push([rb, yb + 0.005], [rb - 0.003, yb + 0.0008], [rb * 0.5, yb], [0, yb]);
  const V = (pts) => pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y));
  const seg = S.dimples ? 60 : 24, gi = new THREE.LatheGeometry(V(inn), seg, Math.PI), go = new THREE.LatheGeometry(V([...out, ...lip, [rr - t, ry]]), seg, Math.PI);      // (as many round the inside as the outside: the rims meet, one closed glass)
  if (S.dimples) {      // thumbprint dimples, ten a row, four rows (alternate rows half a step round), pressed into the barrel
    const p = go.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 0.04 || y < 0.018 || y > 0.104) continue;
      const ph = Math.atan2(x, z); let dr = 0;
      for (let j = 0; j < 4; j++) { const yc = 0.0305 + j * 0.0215, v = (y - yc) / 0.0098; if (Math.abs(v) >= 1) continue;
        for (let q = 0; q < 10; q++) { let u = ph - (q + (j % 2) * 0.5) * Math.PI / 5; u = Math.atan2(Math.sin(u), Math.cos(u)) / 0.27; const f = 1 - u * u - v * v; if (f > 0) dr = Math.max(dr, 0.0027 * Math.pow(f, 1.4)); } }
      if (dr) { const k2 = (r - dr) / r; p.setXYZ(i, x * k2, y, z * k2); } }
    go.computeVertexNormals();
  }
  const tag = (g, outer) => { const p = g.attributes.position, a = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); a[i * 2] = outer; a[i * 2 + 1] = outer ? (y < yb ? 1 : Math.max(0, 1 - (y - yb) / 0.004)) : (y <= yb + 0.0009 ? 0.8 : 0); }
    g.setAttribute('aGl', new THREE.BufferAttribute(a, 2)); g.deleteAttribute('uv'); return g; };
  const parts = [tag(gi, 0), tag(go, 1)];      // (the inside first: seen from outside, the near wall then draws over the far one)
  if (name === 'tankard') {      // the handle: a thick glass D on the side
    const h = new THREE.TorusGeometry(0.031, 0.0072, 8, 16, Math.PI + 0.3); h.rotateZ(-Math.PI / 2 - 0.15); h.scale(1, 1.2, 1); h.translate(0.043, 0.066, 0);
    const p = h.attributes.position, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { a[i * 2] = 0; a[i * 2 + 1] = 1; }
    h.setAttribute('aGl', new THREE.BufferAttribute(a, 2)); h.deleteAttribute('uv'); parts.push(h);
  }
  return mergeGeometries(parts);
}
// one material for every glass: see-through in the middle, more at the edges (Fresnel), the room's reflections added on
// top (not dimmed with the glass: drawn pre-multiplied), the foot and stem greener and thicker, the print over the front
function glassMat(print) {
  const m = new THREE.MeshStandardMaterial({ color: 0xe8f3ef, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.06, depthWrite: false });
  m.uniforms = { uPrint: { value: print } };      // (where memory.js's sweeper looks for a material's pictures: the print atlas is kept while the glasses are here)
  m.userData.gl = { value: new THREE.Vector4(0.5, 0.3, 0.45, 0.12) };      // (edge alpha, how much of the glass's own lighting shows, the reflections, the thick glass's extra alpha)
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPrint = m.uniforms.uPrint; sh.uniforms.uTile = { value: new THREE.Vector2(0.25, 0.5) }; sh.uniforms.uGl = m.userData.gl; m.userData.shader = sh;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aGl; attribute vec2 aTile; attribute vec3 aBand; varying vec3 vLoc; varying vec2 vGl; varying vec2 vTile; varying vec3 vBand;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLoc = position; vGl = aGl; vTile = aTile; vBand = aBand;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPrint; uniform vec2 uTile; uniform vec4 uGl; varying vec3 vLoc; varying vec2 vGl; varying vec2 vTile; varying vec3 vBand;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 rsPu = vec2(0.5 + atan(vLoc.x, vLoc.z) / (2.0 * vBand.z), (vLoc.y - vBand.x) / (vBand.y - vBand.x));
  vec4 rsPc = texture2D(uPrint, vTile + clamp(rsPu, 0.004, 0.996) * uTile);
  rsPc *= step(0.0, rsPu.x) * step(rsPu.x, 1.0) * step(0.0, rsPu.y) * step(rsPu.y, 1.0) * step(0.0, vTile.x) * step(0.5, vGl.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.7, 0.84, 0.78), vGl.y * 0.55) * (1.0 - rsPc.a) + rsPc.rgb;`)
      .replace('#include <opaque_fragment>', `float rsNv = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), rsFr = pow(1.0 - rsNv, 2.6);
  float rsA = max(mix(opacity + vGl.y * uGl.w, uGl.x, rsFr), rsPc.a * 0.96);
  gl_FragColor = vec4(totalDiffuse * mix(rsA * uGl.y, rsA, rsPc.a) + totalSpecular * uGl.z * (1.0 - 0.6 * rsPc.a) + totalEmissiveRadiance, rsA);`);
  };
  m.customProgramCacheKey = () => 'rs-glass-print';
  return m;
}
// the prints, 256px squares in a 1024 x 512 atlas (transparent round each: only the print is drawn)
const PRINTS = ['guinness', 'stella', 'carling', 'heineken', 'peroni', 'fosters', 'newcastle', 'jackdaniels'];
function printAtlas() {
  const t = canvasTex(1024, 512, (g) => {
    g.clearRect(0, 0, 1024, 512);
    PRINTS.forEach((name, i) => { g.save(); g.beginPath(); g.rect((i % 4) * 256 + 6, Math.floor(i / 4) * 256 + 6, 244, 244); g.clip(); g.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128); PRINT_DRAW[name](g); g.restore(); });
  }, { mips: true });
  t.premultiplyAlpha = true; t.needsUpdate = true; return t;
}
const PRINT_DRAW = {
  guinness(g) { g.save(); g.translate(-36, -76); guinnessHarp(g, 72, 96, 'both', '#d8b45a', '#d8b45a'); g.restore();       // the gold harp over the cream word
    g.save(); g.translate(-112, 32); guinnessWord(g, 224, 40, '#f3ead2'); g.restore(); },
  stella(g) { LABELS.stella.draw(g, 244, 180); },
  carling(g) { g.scale(1.14, 1.14); g.fillStyle = '#111'; g.beginPath(); g.arc(0, -52, 24, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#e2bf5a'; g.stroke();
    fit(g, 'C', 0, -50, 30, 32, '#e2bf5a', { font: SERIF, weight: 700 });
    rrect(g, -104, -22, 208, 70, 12); g.fillStyle = '#c8102e'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#e2bf5a'; g.stroke();
    fit(g, 'CARLING', 0, 14, 180, 46, '#fff'); },
  heineken(g) { LABELS.heineken.draw(g, 236, 168); },
  peroni(g) { g.scale(1.12, 1.12); g.fillStyle = '#1d3f93'; g.fillRect(-100, 26, 200, 30); g.fillStyle = '#c8102e'; g.fillRect(-100, 52, 200, 5); g.fillStyle = '#fff'; g.fillRect(-100, 22, 200, 4);
    fit(g, 'Peroni', 0, -14, 190, 62, '#fff', { font: SERIF, weight: 700, style: 'italic', stroke: '#1d3f93', lw: 7 });
    fit(g, 'NASTRO AZZURRO', 0, 41, 180, 17, '#fff', { font: SERIF, weight: 700 }); },
  fosters(g) { LABELS.fosters.draw(g, 240, 176); },
  newcastle(g) { LABELS.newcastle.draw(g, 236, 224); },
  jackdaniels(g) { g.scale(1.14, 1.14); g.strokeStyle = '#f4f2ea'; g.lineWidth = 3; g.strokeRect(-98, -66, 196, 132); g.lineWidth = 1.5; g.strokeRect(-90, -58, 180, 116);
    fit(g, "Jack Daniel's", 0, -24, 164, 34, '#f4f2ea', { font: SERIF, weight: 700 });
    fit(g, 'Old No. 7', 0, 12, 120, 26, '#f4f2ea', { font: SERIF, weight: 700, style: 'italic' });
    fit(g, 'TENNESSEE WHISKEY', 0, 41, 150, 13, '#f4f2ea', { font: 'Arial, sans-serif', weight: 700 }); },
};

// ---------------------------------------------------------------------------------------------------- the alcove
// Let into the wall from x = back (its back) out to x = front (the face it's cut in), z0..z1 wide, its sill's top at y0,
// its head at y1, oak shelves' tops at ys. Facing +x (the kitchen side of Lewis's dining wall).
const NAVY = 0x22354a, OAK = 0xb48654, ALU = 0xc8ccd0;
export function glassAlcove(k, scene, { back, front, z0, z1, y0, y1, ys, seed = 7 }) {
  const TH = 0.02, W = z1 - z0, D = front - back, zc = (z0 + z1) / 2, tops = [y0, ...ys], unders = [...ys.map(y => y - TH), y1];
  const lining = new THREE.Color(NAVY), warm = new THREE.Color(0xffe2b8), tmp = new THREE.Color();
  // how much light the strips put on a point of the lining: most just under each strip, falling away down the wall
  const lit = (p, front01) => { let i = tops.length - 1; while (i > 0 && p.y < tops[i]) i--; const dt = Math.max(0, unders[i] - p.y), db = Math.max(0, p.y - tops[i]);
    const ez = Math.min(1, (p.z - z0) / 0.07, (z1 - p.z) / 0.07);
    return (0.5 + 1.25 * Math.exp(-dt / 0.07) * (0.55 + 0.45 * front01) + 0.22 * Math.exp(-db / 0.035)) * (0.82 + 0.18 * Math.max(0, ez)); };
  const paint = (g, fn) => { k.parts.push(sp(g, NAVY, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.18 })); recolour(k, (p, col) => { const b = fn(p); col.copy(lining).multiplyScalar(b).lerp(tmp.copy(warm).multiplyScalar(0.55), Math.min(0.2, Math.max(0, b - 0.9) * 0.12)); }); };
  { const g = new THREE.PlaneGeometry(W, y1 - y0, 12, 40); g.rotateY(Math.PI / 2); g.translate(back + 0.002, (y0 + y1) / 2, zc); paint(g, (p) => lit(p, 0)); }      // the back
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(D, y1 - y0, 6, 40); g.rotateY(s < 0 ? 0 : Math.PI); g.translate(back + D / 2, (y0 + y1) / 2, s < 0 ? z0 + 0.002 : z1 - 0.002);      // the sides
    paint(g, (p) => lit(p, (p.x - back) / D) * 0.9); }
  { const g = new THREE.PlaneGeometry(D, W, 4, 6); g.rotateX(Math.PI / 2); g.translate(back + D / 2, y1 - 0.002, zc); paint(g, () => 0.62); }      // the head
  // the oak: a sill with a rounded nose over the face (and little horns either side), and the shelves; each lit along its front
  const oak = new THREE.Color(OAK), oakLit = (p) => 0.86 + 0.3 * Math.max(0, Math.min(1, (p.x - back) / D));
  const board = (g, x, y, z, fn) => { k.parts.push(sp(g, OAK, WOOD, [x, y, z], [0, 0, 0], { gloss: 0.38 })); recolour(k, (p, col) => col.copy(oak).multiplyScalar(fn(p))); };
  board(bev(D + 0.018, 0.028, W, 0.004), (back + front + 0.018) / 2, y0 - 0.014, zc, oakLit);
  for (const s of [-1, 1]) board(bev(0.0145, 0.028, 0.022, 0.003), front + 0.0108, y0 - 0.014, s < 0 ? z0 - 0.011 : z1 + 0.011, () => 1.08);
  for (const y of ys) { board(bev(D - 0.006, TH, W, 0.004), back + (D - 0.006) / 2, y - TH / 2, zc, oakLit);
    for (const s of [-1, 1]) board(bev(D - 0.04, 0.014, 0.012, 0.002), back + 0.004 + (D - 0.04) / 2, y - TH - 0.007, s < 0 ? z0 + 0.006 : z1 - 0.006, () => 0.8); }      // (on battens)
  k.colliders.push({ min: V3(back, y0 - 0.028, z0), max: V3(front + 0.018, y0, z1) }); for (const y of ys) k.colliders.push({ min: V3(back, y - TH, z0), max: V3(front - 0.006, y, z1) });
  // the LED strips: an aluminium channel under each shelf's front and the head, its diffuser lit (one draw for all)
  const strips = [];
  for (const u of unders) { const yy = u - 0.004, x = front - 0.032;
    k.parts.push(sp(bev(0.016, 0.008, W - 0.02, 0.0015), ALU, METAL, [x, yy, zc], [0, 0, 0], { gloss: 0.7 }));
    const g = new THREE.BoxGeometry(0.011, 0.0016, W - 0.03); g.translate(x, yy - 0.0041, zc); strips.push(g);
    for (const z of [z0 + W * 0.25, z0 + W * 0.75]) k.halo(x, yy - 0.02, z, 0.05, 0xffe6c0); }
  const sm = new THREE.MeshBasicMaterial({ color: 0xffffff }); sm.color.setRGB(1.5, 1.38, 1.15);
  const sl = new THREE.Mesh(mergeGeometries(strips), sm); sl.name = 'alcove LEDs'; sl.userData.noCast = true; scene.add(sl);
  // the glasses: [shape, brand, half?] a row, back and front on each level (the halves and the short ones in front)
  const r = rng(seed), rows = [
    [y0, [['tankard', null], ['tankard', null], ['tankard', null], ['tankard', null]], [['tumbler', 'jackdaniels'], ['tumbler', 'jackdaniels'], ['tumbler', 'jackdaniels']]],
    [ys[0], [['chalice', 'stella'], ['chalice', 'stella'], ['chalice', 'stella'], ['chalice', 'stella']], [['nonic', 'fosters', 1], ['nonic', 'fosters', 1], ['nonic', 'fosters', 1]]],
    [ys[1], [['conical', 'carling'], ['conical', 'carling'], ['conical', 'heineken'], ['conical', 'heineken'], ['conical', 'peroni']], [['nonic', 'newcastle', 1], ['nonic', 'newcastle', 1], ['nonic', 'newcastle', 1], ['nonic', 'newcastle', 1]]],
    [ys[2], [['tulip', 'guinness'], ['tulip', 'guinness'], ['tulip', 'guinness'], ['tulip', 'guinness'], ['tulip', 'guinness']], [['tulip', 'guinness', 1], ['tulip', 'guinness', 1], ['tulip', 'guinness', 1], ['tulip', 'guinness', 1]]],
  ];
  const by = new Map(), xb = back + 0.056, xf = back + 0.163;
  for (const [y, backRow, frontRow] of rows) for (const [row, x] of [[backRow, xb], [frontRow, xf]]) {
    const step = (W - 0.06) / row.length;      // (spread evenly: a row of one fewer in front sits in the back row's gaps)
    row.forEach(([shape, brand, half], i) => {
      // (a print faces out, give or take; a tankard turns its handle out to one side or the other)
      const yaw = shape === 'tankard' ? (i % 2 ? 1 : -1) * (0.85 + r() * 0.3) : Math.PI / 2 + (r() - 0.5) * 0.36;
      if (!by.has(shape)) by.set(shape, []);
      by.get(shape).push({ x: x + (r() - 0.5) * 0.01, y, z: z0 + 0.03 + step * (i + 0.5) + (r() - 0.5) * 0.008, yaw, s: half ? 0.82 : 1, sy: half ? (shape === 'tulip' ? 0.8 : 0.76) : (shape === 'tulip' ? 1.06 : shape === 'chalice' ? 1.1 : 1), tile: brand ? PRINTS.indexOf(brand) : -1 });
    });
  }
  // food thrown in comes to rest on top of the glasses, not sunk in among them (a run of products, as on the shop's shelves)
  const rowTop = new Map();
  for (const [shape, list] of by) { const S = SHAPES[shape], h = S.out[S.out.length - 1][1] + (S.t || 0.0024) / 2;
    for (const o of list) rowTop.set(o.y, Math.max(rowTop.get(o.y) || 0, h * o.sy)); }
  for (const [y, h] of rowTop) k.colliders.push({ min: V3(back, y, z0), max: V3(back + 0.212, y + h + 0.004, z1), products: true });
  const mat = glassMat(printAtlas()), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = V3(0, 0, 0), Sc = V3(1, 1, 1);
  for (const [shape, list] of by) {
    const geo = glassGeo(shape), n = list.length, tile = new Float32Array(n * 2), band = new Float32Array(n * 3), B = SHAPES[shape].band || [0, 1, 1];
    const im = new THREE.InstancedMesh(geo, mat, n);
    list.forEach((o, i) => { im.setMatrixAt(i, m4.compose(P.set(o.x, o.y, o.z), q.setFromEuler(e.set(0, o.yaw, 0)), Sc.set(o.s, o.sy, o.s)));
      tile[i * 2] = o.tile < 0 ? -1 : (o.tile % 4) * 0.25; tile[i * 2 + 1] = o.tile < 0 ? -1 : (o.tile < 4 ? 0.5 : 0); band.set([B[0], B[1], B[2] * o.sy / o.s], i * 3); });      // (a glass made taller or shorter keeps its print's shape: wider round it in step)
    geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(tile, 2)); geo.setAttribute('aBand', new THREE.InstancedBufferAttribute(band, 3));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.name = 'glasses ' + shape; im.userData.glass = true; im.renderOrder = 1;
    scene.add(im);
  }
  return { tops };
}

// ---------------------------------------------------------------------------------------------------- the calendar
// A spiral-bound wall calendar: a picture of the Lakes over JUNE (it starts on a Monday), the bins on Thursdays, the
// gym on Mondays (every one struck out), a barbecue, payday ringed; Lewy's promise along the bottom. Hung on a nail.
function calendarTex() {
  return canvasTex(512, 784, (g, w, h) => {
    g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, 40); sh.addColorStop(0, 'rgba(0,0,0,0.12)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, 40);
    // the binding: punched holes and the wire through them, a hanger in the middle
    for (let x = 22; x < w - 10; x += 19) { if (Math.abs(x - w / 2) < 22) continue; g.fillStyle = '#3a3a3c'; rrect(g, x - 4, 14, 8, 11, 3); g.fill();
      g.strokeStyle = '#8e9094'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 2, 20); g.bezierCurveTo(x - 6, 6, x + 6, 2, x + 3, 13); g.stroke(); }
    g.strokeStyle = '#8e9094'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 20, 18); g.lineTo(w / 2, 2); g.lineTo(w / 2 + 20, 18); g.stroke();
    // the picture: fells over a lake, a stone wall, a little white boat
    const px = 18, py = 40, pw = w - 36, ph = 300; g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
    let gr = g.createLinearGradient(0, py, 0, py + ph * 0.55); gr.addColorStop(0, '#7fb2dc'); gr.addColorStop(1, '#e4eef2'); g.fillStyle = gr; g.fillRect(px, py, pw, ph);
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (const [cx, cy, s] of [[120, 92, 1], [360, 74, 0.8], [440, 120, 0.6]]) { g.beginPath(); g.ellipse(cx, cy, 46 * s, 13 * s, 0, 0, 7); g.ellipse(cx + 26 * s, cy - 9 * s, 30 * s, 14 * s, 0, 0, 7); g.fill(); }
    const ridge = (y0, amp, col, seed2) => { const rr = rng(seed2); g.fillStyle = col; g.beginPath(); g.moveTo(px, py + ph); let y = y0; for (let x = px; x <= px + pw + 8; x += 8) { y += (rr() - 0.5) * amp; y = Math.min(y0 + 30, Math.max(y0 - 34, y)); g.lineTo(x, py + y); } g.lineTo(px + pw, py + ph); g.closePath(); g.fill(); };
    ridge(150, 16, '#8a9cb4', 3); ridge(176, 14, '#6f8a78', 5); ridge(198, 10, '#55784c', 9);
    gr = g.createLinearGradient(0, py + 205, 0, py + 262); gr.addColorStop(0, '#9cc0d8'); gr.addColorStop(1, '#5d89a8'); g.fillStyle = gr; g.fillRect(px, py + 205, pw, 60);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = px + 20 + ((i * 97) % (pw - 60)), y = py + 214 + (i * 13) % 44; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22 + (i % 3) * 8, y); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(300, py + 236); g.lineTo(334, py + 236); g.lineTo(326, py + 244); g.lineTo(306, py + 244); g.closePath(); g.fill(); g.fillStyle = '#c83a2a'; g.fillRect(316, py + 214, 2, 22);
    g.fillStyle = '#f4f0e6'; g.beginPath(); g.moveTo(319, py + 216); g.lineTo(319, py + 234); g.lineTo(334, py + 234); g.closePath(); g.fill();
    g.fillStyle = '#5f8a3c'; g.fillRect(px, py + 262, pw, ph - 262);
    for (let i = 0; i < 26; i++) { const x = px + i * 19 + (i % 3) * 4, y = py + 268 + (i % 2) * 3; g.fillStyle = i % 3 ? '#9a968a' : '#857f72'; rrect(g, x, y, 17, 12, 4); g.fill(); g.fillStyle = '#b2ad9f'; rrect(g, x + 6, y - 8, 16, 11, 4); g.fill(); }
    g.restore(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    fit(g, 'THE LAKE DISTRICT', w / 2, py + ph + 14, 300, 13, '#6a6a6a', { font: 'Arial, sans-serif', weight: 700 });
    // the month
    fit(g, 'JUNE', 24, 384, 220, 46, '#c62828', { align: 'left' });
    const gx = 18, gw = (w - 36) / 7, gy = 438, gh = 54, days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    g.fillStyle = '#2f2f2f'; g.fillRect(gx, gy - 22, w - 36, 20);
    days.forEach((d, i) => fit(g, d, gx + gw * (i + 0.5), gy - 12, gw - 8, 13, i > 4 ? '#ffb4a8' : '#fff', { font: 'Arial, sans-serif', weight: 700 }));
    g.strokeStyle = '#c9c4b8'; g.lineWidth = 1;
    for (let r2 = 0; r2 <= 5; r2++) { g.beginPath(); g.moveTo(gx, gy + r2 * gh + 0.5); g.lineTo(w - 18, gy + r2 * gh + 0.5); g.stroke(); }
    for (let c2 = 0; c2 <= 7; c2++) { g.beginPath(); g.moveTo(gx + c2 * gw + 0.5, gy); g.lineTo(gx + c2 * gw + 0.5, gy + 5 * gh); g.stroke(); }
    for (let d = 1; d <= 30; d++) { const i = (d - 1) % 7, r2 = Math.floor((d - 1) / 7), x = gx + gw * i, y = gy + gh * r2;
      fit(g, String(d), x + 5, y + 11, gw - 10, 15, i > 4 ? '#c62828' : '#333', { font: 'Arial, sans-serif', weight: 700, align: 'left' });
      if (i === 3) fit(g, 'BINS', x + gw / 2, y + 36, gw - 10, 17, '#d32f2f', { font: HAND, weight: 700 });
      if (i === 0) { fit(g, 'GYM', x + gw / 2, y + 35, gw - 14, 19, '#1f4fb8', { font: HAND, weight: 700 }); g.strokeStyle = '#1f4fb8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + 9, y + 38); g.lineTo(x + gw - 9, y + 32); g.stroke(); }      // (struck out, every week)
      if (d === 20) fit(g, 'BBQ!!', x + gw / 2, y + 36, gw - 10, 17, '#e65100', { font: HAND, weight: 700 });
      if (d === 26) { fit(g, 'PAYDAY', x + gw / 2, y + 36, gw - 8, 13, '#2e7d32', { font: HAND, weight: 700 }); g.strokeStyle = '#2e7d32'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x + 13, y + 11, 13, 10, -0.2, 0, 7); g.stroke(); } }
    // along the bottom: the promise, and what someone thinks of it
    const yb = gy + 5 * gh + 26;
    const s1 = fit(g, 'LEWY: GYM 6AM EVERY MONDAY', 22, yb, 330, 20, '#1f4fb8', { font: HAND, weight: 700, align: 'left' }); g.font = `700 ${s1}px ${HAND}`;
    const end = 22 + g.measureText('LEWY: GYM 6AM EVERY MONDAY').width + 12;
    fit(g, '(LIES)', end, yb + 2, w - 22 - end, 24, '#d32f2f', { font: HAND, weight: 700, align: 'left' });
  }, { mips: true });
}
export function wallCalendar(k, scene, axis, c, a, y, d, { w = 0.3, h = 0.46 } = {}) {
  const g = new THREE.PlaneGeometry(w, h, 1, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = Math.max(0, (-p.getY(i) - h * 0.1) / (h * 0.4)); p.setZ(i, 0.004 + 0.012 * t * t); }      // (the pages curl off the wall a little at the bottom)
  g.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ map: calendarTex() }); mat.userData.flat = true;
  const m = new THREE.Mesh(g, mat); m.userData.sign = 'JUNE: BINS (THURSDAYS), GYM 6AM (LIES)'; m.userData.size = [w, h]; m.userData.noCast = true;
  if (axis === 'z') { m.position.set(c, y, a); m.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; } else { m.position.set(a, y, c); m.rotation.y = d > 0 ? 0 : Math.PI; }
  scene.add(m);
  const nail = new THREE.CylinderGeometry(0.0035, 0.0035, 0.004, 10); nail.rotateX(Math.PI / 2);
  const nx = axis === 'z' ? c + d * 0.006 : a, nz = axis === 'z' ? a : c + d * 0.006, ny = y + h / 2 - 0.002;      // (on the hanger's tip)
  if (axis === 'z') nail.rotateY(Math.PI / 2);
  k.parts.push(sp(nail, 0x8a8a8a, METAL, [nx, ny, nz], [0, 0, 0], { gloss: 0.8 }));
  return m;
}

// ---------------------------------------------------------------------------------------------------- framed prints
// [axis, c, a, y, d, w, h, kind, frameCol, mountCol]: pictures (one atlas, one draw) behind glass (one draw)
const PIC = { W: 728, H: 488, w: 360, h: 480 };
const PIC_DRAW = {
  fullEnglish(g, w, h) {
    g.fillStyle = '#f3e7cc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b3262b'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40);
    fit(g, 'THE FULL', w / 2, 62, w - 70, 40, '#b3262b', { font: SERIF, weight: 900 }); fit(g, 'ENGLISH', w / 2, 108, w - 60, 54, '#b3262b', { font: SERIF, weight: 900 });
    const cx = w / 2, cy = 268, R = 118;
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(cx + 5, cy + 8, R, R * 0.96, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfbf8'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.strokeStyle = '#3d6ea8'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R - 10, 0, 7); g.stroke();
    // toast, two triangles
    for (const [x, y, a] of [[cx - 60, cy - 62, -0.5], [cx - 22, cy - 76, 0.2]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#9a5a22'; g.beginPath(); g.moveTo(-34, 22); g.lineTo(34, 22); g.lineTo(0, -34); g.closePath(); g.fill(); g.fillStyle = '#e0a856'; g.beginPath(); g.moveTo(-26, 17); g.lineTo(26, 17); g.lineTo(0, -25); g.closePath(); g.fill(); g.restore(); }
    // beans
    g.fillStyle = '#c4501c'; g.beginPath(); g.ellipse(cx + 48, cy - 52, 40, 30, 0.3, 0, 7); g.fill();
    for (let i = 0; i < 26; i++) { const a = i * 2.4, rr2 = 6 + (i % 7) * 4.2; g.fillStyle = i % 2 ? '#e0662a' : '#d55a22'; g.beginPath(); g.ellipse(cx + 48 + Math.cos(a) * rr2, cy - 52 + Math.sin(a) * rr2 * 0.7, 6, 4, a, 0, 7); g.fill(); }
    // two eggs
    for (const [x, y] of [[cx - 52, cy + 12], [cx + 6, cy + 2]]) { g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(x, y, 34, 27, 0.4, 0, 7); g.fill(); g.fillStyle = '#f4a90c'; g.beginPath(); g.arc(x + 3, y - 2, 12, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x - 1, y - 6, 4, 0, 7); g.fill(); }
    // bacon: wavy rashers with their fat
    for (const [y, o] of [[cy + 54, 0], [cy + 74, 10]]) { g.lineCap = 'round'; g.strokeStyle = '#b8443a'; g.lineWidth = 16; g.beginPath(); for (let x = -70; x <= 30; x += 10) g.lineTo(cx + x + o, y + Math.sin(x * 0.12) * 5); g.stroke();
      g.strokeStyle = '#f2d2c0'; g.lineWidth = 4; g.beginPath(); for (let x = -70; x <= 30; x += 10) g.lineTo(cx + x + o, y - 5 + Math.sin(x * 0.12) * 5); g.stroke(); }
    // sausages, tomato, mushrooms, black pudding
    for (const [x, y, a] of [[cx + 62, cy + 18, 1.2], [cx + 82, cy + 34, 1.35]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#7a3e1c'; rrect(g, -44, -11, 88, 22, 11); g.fill(); g.fillStyle = 'rgba(255,220,180,0.35)'; rrect(g, -36, -8, 70, 5, 3); g.fill(); g.restore(); }
    g.fillStyle = '#c7281c'; g.beginPath(); g.arc(cx + 50, cy + 72, 22, 0, 7); g.fill(); g.fillStyle = '#e8594a'; g.beginPath(); g.arc(cx + 50, cy + 72, 15, 0, 7); g.fill();
    for (const [x, y] of [[cx - 88, cy - 14], [cx - 84, cy + 30]]) { g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(x, y, 16, 12, 0.3, 0, 7); g.fill(); g.fillStyle = '#a88a6a'; g.beginPath(); g.ellipse(x + 2, y + 2, 9, 6, 0.3, 0, 7); g.fill(); }
    g.fillStyle = '#2a1a1a'; g.beginPath(); g.arc(cx + 10, cy + 100, 14, 0, 7); g.fill(); g.fillStyle = '#4a2a28'; g.beginPath(); g.arc(cx + 10, cy + 100, 9, 0, 7); g.fill();
    fit(g, 'SERVED ALL DAY', w / 2, h - 52, w - 120, 22, '#3b3b3b', { font: SERIF, weight: 700 });
  },
  liveLaughLard(g, w, h) {
    g.fillStyle = '#dfe5d8'; g.fillRect(0, 0, w, h);
    const v = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.8); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(60,70,50,0.18)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    fit(g, 'Live', w / 2, 92, w - 90, 76, '#3c4636', { font: SERIF, weight: 400, style: 'italic' });
    fit(g, 'Laugh', w / 2, 180, w - 80, 76, '#3c4636', { font: SERIF, weight: 400, style: 'italic' });
    g.save(); g.translate(w / 2, 320); g.rotate(-0.05);      // the last word on a block of lard, wrapped
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-118, -56, 244, 124); g.fillStyle = '#fbfaf3'; g.fillRect(-122, -62, 244, 124);
    g.fillStyle = '#c8102e'; g.fillRect(-122, -62, 244, 22); g.fillStyle = '#1d3f93'; g.fillRect(-122, 40, 244, 22);
    fit(g, 'LARD', 0, 0, 210, 74, '#1d1d1d'); g.restore();
    g.strokeStyle = '#c8102e'; g.lineWidth = 3; g.beginPath(); const hx = w / 2, hy = 428; g.moveTo(hx, hy + 12); g.bezierCurveTo(hx - 26, hy - 6, hx - 12, hy - 24, hx, hy - 10); g.bezierCurveTo(hx + 12, hy - 24, hx + 26, hy - 6, hx, hy + 12); g.stroke();
  },
};
export function framedPrints(k, scene, list) {
  const keys = list.map(f => f[7]);
  const tex = canvasTex(PIC.W, PIC.H, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, PIC.W, PIC.H); keys.forEach((key, i) => { g.save(); g.translate(4 + i * (PIC.w + 4), 4); g.beginPath(); g.rect(0, 0, PIC.w, PIC.h); g.clip(); PIC_DRAW[key](g, PIC.w, PIC.h); g.restore(); }); }, { mips: true });
  const pics = [], glass = [];
  list.forEach(([axis, c, a, y, d, w, h, key, fcol, mcol], i) => {
    frame(k, axis, c, a, y, w, h, d, fcol, mcol);
    const ry = axis === 'z' ? (d > 0 ? Math.PI / 2 : -Math.PI / 2) : (d > 0 ? 0 : Math.PI), at = (off) => axis === 'z' ? [c + d * off, y, a] : [a, y, c + d * off];
    const pw = w - 0.05, ph = h - 0.05, g = new THREE.PlaneGeometry(pw, ph), uv = g.attributes.uv, u0 = (4 + i * (PIC.w + 4)) / PIC.W, v0 = 1 - (4 + PIC.h) / PIC.H;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, u0 + uv.getX(j) * PIC.w / PIC.W, v0 + uv.getY(j) * PIC.h / PIC.H);
    g.rotateY(ry); g.translate(...at(0.0112)); pics.push(g);      // (2mm in front of the mount's face: frame() puts it 3-9mm off the wall)
    const gg = new THREE.PlaneGeometry(w + 0.004, h + 0.004); gg.deleteAttribute('uv'); gg.rotateY(ry); gg.translate(...at(0.019)); glass.push(gg);
  });
  const pm = new THREE.MeshLambertMaterial({ map: tex }); pm.userData.flat = true;
  const pmesh = new THREE.Mesh(mergeGeometries(pics), pm); pmesh.userData.sign = list.map(f => f[7]).join(', '); pmesh.userData.noCast = true; scene.add(pmesh);      // (flat on the wall in their frames: no shadow of their own)
  scene.add(new THREE.Mesh(mergeGeometries(glass), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false })));
}
