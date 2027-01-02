// KICK ABOUT: THE SHIRTS, and everybody's body for across the pitch. Ten of the squad as they are is ~770,000 triangles: too many for a phone. Each
// person has ready-made lists of fewer triangles over the same points of their own model (assets/fives/<id>.lod, tools/fives/lods.mjs): a body is
// switched to one by pointing its shape at another list, so nothing's made, copied or built. The shirt's the first part of one: what's round their
// trunk and the tops of their arms, drawn a few millimetres out from whatever they're wearing by the same bones, cut to a shirt's outline (neck, sleeves, hem).
// Its colours, pattern, badge, name and number are the team's kit (js/fives/teamkit.js). One little program for all ten whatever they've got on, and
// one small picture between them (the badges, everybody's name and number): look() changes what they're wearing, and nothing's made for it.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { COLS, BIBS, ink, drawBadge, keepers } from './teamkit.js';
import { SIDE } from './data.js';
import { farKey } from '../bodies.js';

let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}
export const NUM = [1, 3, 2, 11, 7, 9];
const FILES = new Map();
// a model's own mark: how many points, and a sum over a few of them and of its triangles (a list made for another shape is never used)
export function signOf(g) { const P = g.attributes.position, I = g.index; let h = (P.count * 31 + I.count) >>> 0; for (let i = 0; i < 97; i++) { const v = Math.floor((i + 0.5) * P.count / 97), t = Math.floor((i + 0.5) * I.count / 97); h = (Math.imul(h, 16777619) ^ Math.round(P.getX(v) * 2000) ^ (Math.round(P.getY(v) * 2000) << 8) ^ (Math.round(P.getZ(v) * 2000) << 16) ^ I.getX(t)) >>> 0; } return h; }
// by person. LONG: whose own sleeves are longer than a football shirt's (theirs come down over them); LOW: the same for the bottom of it. OPEN: who's in an open shirt over another (pushed out along the skin a bit too, so its
// edges are covered). NECK: whose own collar is higher than where their neck starts.
// FOLDS: whose top folds over at the shoulder as the arm comes down, where the lighter list's a good way off the real thing (PULL, below)
const LONG = { ronnie: 0.075, tommy: 0.05, noah: 0.07, connor: 0.065 }, LOW = { ronnie: 0.055, noah: 0.045, connor: 0.04, alfie: 0.05 }, OPEN = { tommy: 0.3, ben: 0.3 }, NECK = { ethan: 0.045, connor: 0.012 }, FOLDS = { chloe: 0.032, tommy: 0.032 };
// where a shirt sits on this body, in its bind: arms straight out (metres). cuff: how far out its sleeves come
export function bibShape(r) { const p = r.parts, a = p.uArmL.def.a, k = r.height / 1.68; return { sx: Math.abs(a.x), sy: a.y, neck: p.head.def.a.y + (NECK[r.qlodId || r.modelKey] || 0) * k, hem: p.uLegL.def.a.y + (0.015 - (LOW[r.qlodId || r.modelKey] || 0)) * k, zc: p.chest.def.center.z, za: a.z, k, cuff: Math.abs(a.x) + Math.max(0.155 * k, 0.56 * Math.abs(p.uArmL.def.b.x - a.x)) + (LONG[r.qlodId || r.modelKey] || 0) * k, open: OPEN[r.qlodId || r.modelKey] || 0, pull: FOLDS[r.qlodId || r.modelKey] || PULL }; }
// fetched and unpacked once a person: { sig, n, all: both lists, one after the other, l1, l2, bib: [from, how many] }
export function readLod(buf, m) {
  const h = new Uint32Array(buf.slice(0, 40)); if (h[0] !== 0x444c5635 || h[1] !== 2) throw new Error('lod file'); const cnt = [h[6], h[8]], len = [h[7], h[9]], size = h[3] < 65536 ? 2 : 4, all = size === 2 ? new Uint16Array(cnt[0] + cnt[1]) : new Uint32Array(cnt[0] + cnt[1]);
  let at = 40, o = 0; for (let i = 0; i < 2; i++) { const t = new Uint8Array(cnt[i] * size); m.decodeIndexBuffer(t, cnt[i], size, new Uint8Array(buf, at, len[i])); all.set(size === 2 ? new Uint16Array(t.buffer) : new Uint32Array(t.buffer), o); o += cnt[i]; at += len[i]; }
  return { sig: h[2], n: h[3], base: h[4], all, l1: [0, cnt[0]], l2: [cnt[0], cnt[1]], bib: [0, h[5]] };
}
export function fetchLod(id) {
  if (!FILES.has(id)) FILES.set(id, (async () => { const r = await fetch('./assets/fives/' + farKey(id) + '.lod' + VER); if (!r.ok) throw new Error('lod ' + r.status); const b = await r.arrayBuffer(); await MeshoptDecoder.ready; return readLod(b, MeshoptDecoder); })().catch((e) => { FILES.delete(id); return null; }));
  return FILES.get(id);
}
export const forgetLods = () => FILES.clear();

// The bib was only what's round the trunk. A shirt's the tops of their arms too: those triangles of the first list go next to the trunk's, once a person, so it's still
// one stretch of the one list (the order they're in makes no odds to the body itself)
const ARM = /arm|hand|finger|thumb/i, HEAD = /head|jaw|hair/i;
function sleeves(rag, lod, S) {
  if (lod.sl !== undefined) return; lod.sl = 0; const g = rag.qlod ? rag.qlod.base : rag.mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = rag.mesh.skeleton.bones, kind = B.map(b => (HEAD.test(b.name) ? 2 : ARM.test(b.name) ? 1 : 0)), A = lod.all, end = lod.l1[1], seen = new Map(), out = S.cuff + 0.2 * S.k;
  const ok = (v) => { let r = seen.get(v); if (r === undefined) { const x = Math.abs(P.getX(v)), y = P.getY(v); r = (x > S.sx * 0.7 && x < out && Math.abs(y - S.sy) < 0.2 * S.k) || (x < S.sx * (y < S.sy - 0.2 * S.k ? 1.6 : 0.7) && y > S.hem - 0.2 * S.k && y < S.neck + 0.06 * S.k); if (r) { let h = 0; for (let j = 0; j < 4; j++) if (kind[si.getComponent(v, j)] === 2) h += sw.getComponent(v, j); r = h < 0.5; } seen.set(v, r); } return r; };
  // (every triangle that's any of it inside the outline, however far out its other corners are: one left off is a bite out of the cuff)
  const inside = (v) => { const y = P.getY(v); return Math.abs(P.getX(v)) < S.cuff && y > S.hem && y < S.neck + 0.02 * S.k; };
  let to = lod.bib[1]; for (let i = to; i < end; i += 3) if (ok(A[i]) && ok(A[i + 1]) && ok(A[i + 2]) && (inside(A[i]) || inside(A[i + 1]) || inside(A[i + 2]))) { for (let c = 0; c < 3; c++) { const t = A[to + c]; A[to + c] = A[i + c]; A[i + c] = t; } to += 3; } lod.sl = to - lod.bib[1]; lod.bib = [0, to];
  // (and of those, the ones well inside the shirt's edges come first: across the pitch their own clothes aren't drawn under it, a third of a body nobody could see)
  const m = 0.025 * S.k, deep = (v) => { const x = Math.abs(P.getX(v)), y = P.getY(v); return x < S.cuff - m && y > S.hem + m && (Math.hypot(x / (0.084 * S.k), Math.max(0, S.neck + 0.035 * S.k - y) / (0.1 * S.k)) - 1) * 0.084 * S.k > m; };
  let hid = 0; for (let i = 0; i < to; i += 3) if (deep(A[i]) && deep(A[i + 1]) && deep(A[i + 2])) { for (let c = 0; c < 3; c++) { const t = A[hid + c]; A[hid + c] = A[i + c]; A[i + c] = t; } hid += 3; } lod.hid = hid;
  // (and from further off than the whole pitch, where 3 cm is less than a dot of the screen: every point to the nearest of a few over the same bone and the same bit of their picture, and nothing under the shirt. The opening sees all twelve from 60 metres)
  const CELL = 0.03 * S.k, uv = g.attributes.uv; let rep = new Map(), own = new Map(), pic = uv; const near = (v) => { let r = own.get(v); if (r === undefined) { let b = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(v, j) > sw.getComponent(v, b)) b = j; const q = (x) => Math.round(x / CELL) + 256, key = ((q(P.getX(v)) * 512 + q(P.getY(v))) * 512 + q(P.getZ(v))) * 256 + si.getComponent(v, b) + '/' + (pic ? Math.round(uv.getX(v) * 24) * 64 + Math.round(uv.getY(v) * 24) : 0); r = rep.get(key); if (r === undefined) rep.set(key, r = v); own.set(v, r); } return r; };
  const few = (from, n, skip) => { rep = new Map(); own = new Map(); pic = skip ? uv : null; const o = [], had = new Set(); for (let i = from; i < from + n; i += 3) { if (skip && deep(A[i]) && deep(A[i + 1]) && deep(A[i + 2])) continue; const a = near(A[i]), b = near(A[i + 1]), c = near(A[i + 2]); if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), k = m === a ? a + ',' + b + ',' + c : m === b ? b + ',' + c + ',' + a : c + ',' + a + ',' + b; if (had.has(k)) continue; had.add(k); o.push(a, b, c); } return o; };
  const fb = few(0, to, false), fl = few(lod.l2[0], lod.l2[1], true), all = new A.constructor(A.length + fl.length + fb.length); all.set(A); all.set(fl, A.length); all.set(fb, A.length + fl.length); lod.all = all; lod.l3 = [A.length, fl.length]; lod.bib3 = [A.length + fl.length, fb.length];
  // (close up as well: their whole body's list, the same triangles in another order with those first, so it needs no second list)
  const I = g.index, B2 = I && I.array; if (!B2 || !B2.length || g.groups.length || I.under !== undefined) return; const D = new Uint8Array(P.count); let u = 0; for (let i = 0; i < B2.length; i += 3) { let k = 0; for (let c = 0; c < 3; c++) { const v = B2[i + c]; if (!D[v]) D[v] = deep(v) ? 2 : 1; if (D[v] === 2) k++; else break; } if (k < 3) continue; for (let c = 0; c < 3; c++) { const t = B2[u + c]; B2[u + c] = B2[i + c]; B2[i + c] = t; } u += 3; }
  I.under = u; I.needsUpdate = true; }

// ---- the shirt's look: the game's plain cloth, cut to shape. (transparent, and before anything else that is: only the last pixel of its edges, so they're soft against the skin)
// the one picture: five to a row, a side to a row (name, then number, in the kit's own colours), and the two badges underneath
const W = 512, H = 352, CW = 102, CH = 92, BG = 68;
// It's only just out from what they've on (uPush: the trunk, the shoulders and sleeves), so it's their own shape and not a padded one. What keeps their own clothes from coming through is
// that it's DRAWN a little nearer than it is (PULL metres, along the line you're looking down): that changes which of the two is seen, never the outline.
// bibDir: straight out from the middle of the trunk or of the arm. The push goes that way more than along the skin (where a garment's pieces meet their skins face different ways, and the
// shirt came apart in little gaps along every seam), and the light on it is mostly that way too: what's raised on their own top, a pocket or some lettering, isn't on this one
const PULL = 0.024, VTX = `uniform vec4 uBib; uniform vec4 uZ; uniform vec4 uPush; varying vec3 vBib;
float bibArm(vec3 p) { return smoothstep(uBib.x * 0.6, uBib.x * 1.05, abs(p.x)) * smoothstep(-0.16, -0.06, (p.y - uBib.y) / uZ.y); }
vec3 bibDir(vec3 p, float a) { return normalize(p - mix(vec3(p.x * 0.4, min(p.y, uBib.y - 0.09 * uZ.y), uZ.x), vec3(p.x, uBib.y, uPush.z), a) + 1e-5); }\n`, FRG = `uniform vec4 uBib; uniform vec4 uZ; uniform vec3 uMain; uniform vec3 uSec; uniform vec3 uTrim; uniform float uPat; uniform sampler2D uArt; varying vec3 vBib;
float bibEdge(vec3 p) {
  float k = uZ.y, x = abs(p.x); vec2 n = vec2(x / (0.084 * k), max(0.0, uBib.z + 0.035 * k - p.y) / (mix(0.07, 0.1, smoothstep(-0.05, 0.05, (p.z - uZ.x) / k)) * k));
  return min(min((length(n) - 1.0) * 0.084 * k, p.y - uBib.w), uZ.w - x);
}
// how much of the second colour there is here: u across them and v down from the shoulder, as if they were all 1.68 m
float bibPat(vec2 u, float arm) {
  float d = -1.0; bool body = arm < 0.0;
  if (uPat < 0.5) return 0.0;
  if (uPat < 1.5) d = body ? abs(fract(u.x / 0.13 + 0.5) - 0.5) * 0.13 - 0.0325 : -1.0;
  else if (uPat < 2.5) d = abs(fract((body ? u.y : arm + 0.065) / 0.15 + 0.5) - 0.5) * 0.15 - 0.0375;
  else if (uPat < 3.5) d = u.x;
  else if (uPat < 4.5) d = body ? 0.052 - abs((u.x * 0.8 - u.y * 0.6) - 0.14) : -1.0;
  else if (uPat < 5.5) { vec2 c = (abs(fract(u / 0.15 + 0.25) - 0.5) - 0.25) * 0.15; d = body ? min(abs(c.x), abs(c.y)) * sign(c.x * c.y) : -1.0; }
  else if (uPat < 6.5) d = body ? 0.055 - abs(u.y + 0.225) : -1.0;
  else d = abs(u.x) - (0.02 - u.y) * 0.32 - uBib.x / uZ.y * 0.72;
  vec2 w = fwidth(u); float f = max(w.x, w.y) * 0.7 + 1e-4;      // (how big a dot is, from the shirt and not from d: d jumps where the sleeve's sewn on, and that came out as a dotted line down the armhole)
  return f > 0.05 ? 0.5 : smoothstep(-f, f, d);
}\n`;
const cell = (side, role) => { const n = side * SIDE + role; return [n % 5 * CW / W, 1 - (Math.floor(n / 5) + 1) * CH / H, CW / W, CH / H]; };      // (five to a row, so everybody's number is as sharp as it was)
function shirtMat(art, U, side, shape, role) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true }), at = cell(side, role), k = shape.k, u = { uPush: { value: new THREE.Vector4(0.005 * k, 0.0025 * k, shape.za, shape.open) }, uBib: { value: new THREE.Vector4(shape.sx, shape.sy, shape.neck, shape.hem) }, uZ: { value: new THREE.Vector4(shape.zc, k, shape.pull, shape.cuff) }, uBack: { value: new THREE.Vector4(...at) }, uBadge: { value: new THREE.Vector4(side * BG / W, 0, BG / W, BG / H) }, uArt: { value: art }, ...U };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = VTX + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat bA = bibArm(position); vec3 bD = bibDir(position, bA); objectNormal = normalize(mix(objectNormal, bD, mix(0.62, 0.45, bA)));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBib = position; transformed += mix(bD, normal, uPush.w) * mix(uPush.x, uPush.y, bA);')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1.0 - uZ.z / max(0.2, length(mvPosition.xyz))), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }');
    s.fragmentShader = 'uniform vec4 uBack; uniform vec4 uBadge;\n' + FRG + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float bE = bibEdge(vBib), bk = uZ.y, bS = clamp(bE / max(1e-5, fwidth(bE)) + 0.5, 0.0, 1.0); if (bS <= 0.0) discard; vec2 bu = vec2(vBib.x, vBib.y - uBib.y) / bk; diffuseColor.rgb = mix(uMain, uSec, bibPat(bu, bu.y > -0.14 ? (abs(vBib.x) - uBib.x * 1.02) / bk : -1.0));
  float bT = smoothstep(0.014, 0.018, vBib.y - uBib.w < bE + 1e-4 ? 1.0 : bE); diffuseColor.rgb = mix(uTrim, diffuseColor.rgb, bT); diffuseColor.a = bS;
  bool bB = vBib.z < uZ.x; vec4 bA = bB ? uBack : uBadge; vec2 bq = (bB ? vec2(-bu.x / 0.32, (bu.y + 0.145) / 0.29) : vec2(bu.x - 0.085, bu.y + 0.115) / 0.088) + 0.5, bI = step(vec2(0.0), bq) * step(bq, vec2(1.0));
  vec4 bt = texture2D(uArt, bA.xy + bq * bA.zw) * bI.x * bI.y; diffuseColor.rgb = diffuseColor.rgb * (1.0 - bt.a) + bt.rgb;`); };
  m.customProgramCacheKey = () => 'fivesbib'; return m;
}

export class Kit {
  // (kits: the two sides', js/fives/teamkit.js; names: ten, what's over each number)
  constructor(kits = BIBS, names = null) { this.tex = null; this.on = []; this.U = [0, 1, 2, 3].map(() => ({ uMain: { value: new THREE.Color() }, uSec: { value: new THREE.Color() }, uTrim: { value: new THREE.Color() }, uPat: { value: 0 } })); this.said = ''; this.look(kits, names); }
  // what they're all wearing: colours, and the one picture drawn again if anything on it's changed. Shirts that are on already change with it
  look(kits, names) {
    this.kits = kits; this.gk = keepers(...kits); this.names = names || this.names || []; kits.concat(this.gk).forEach((k, s) => { const u = this.U[s]; u.uMain.value.set(COLS[k.c[0]][1]); u.uSec.value.set(COLS[k.c[1]][1]); u.uTrim.value.set(COLS[k.c[2]][1]); u.uPat.value = k.p; }); if (this.tex) this.paint(); }
  paint() {
    const said = JSON.stringify([this.kits, this.names]); if (said === this.said) return; this.said = said; const c = this.tex.image, g = c.getContext('2d'), F = '"Arial Black", Impact, Arial, sans-serif'; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    this.kits.forEach((k, s) => { let q = ink(this.gk[s]);      /* (the first's the keeper's) */ const put = (t, z, x, y, w, e) => { g.font = `900 ${z}px ${F}`; g.lineWidth = e; g.strokeStyle = q.line; g.strokeText(t, x, y, w); g.fillStyle = q.fill; g.fillText(t, x, y, w); };
      for (let r = 0; r < SIDE; r++) { const i = s * SIDE + r, x = i % 5 * CW + CW / 2, y = Math.floor(i / 5) * CH, n = String(this.names[s * SIDE + r] || ''); if (n) put(n, n.length > 8 ? 15 : 18, x, y + 14, CW - 8, q.wide ? 5 : 3.5); put(String(NUM[r]), 60, x, y + 56, CW - 16, q.wide ? 7 : 4.5); q = ink(k); }
      drawBadge(g, k, s * BG + 2, H - BG + 2, BG - 4); }); this.tex.needsUpdate = true; }
  // (js/memory.js can't see it's in use: only our own shader has it)
  art() { if (this.tex) return this.tex; const c = document.createElement('canvas'); c.width = W; c.height = H; const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; t.userData.keep = true; this.said = ''; this.paint(); return t; }
  // one body: its lists and (side 0 or 1; -1: none, the crowd) its shirt. Nothing here takes long: a list handed over, a material
  dress(rag, lod, side, role) {
    // (own: a phone set to MEDIUM or LOW has the game's lighter bodies already, js/quality.js: those are left to it. The shirt goes on all the same)
    const q = rag.qlod, g = q ? q.base : rag.mesh.geometry, own = !!(q && q.levels && q.levels.some(l => typeof l.kind === 'number')), fits = lod && lod.n === g.attributes.position.count && lod.base === g.index.count && lod.sig === signOf(g);
    const K = { rag, geo: g, index: g.index, lod, lv: 0, skip: 0, fits: !!fits && !own, bib: null }; this.on.push(K); if (!fits) { console.warn('fives: no lighter body for', rag.qlodId || rag.modelKey, '(tools/fives/lods.mjs)'); return K; }
    const S = bibShape(rag); if (side >= 0) sleeves(rag, lod, S); K.J = new THREE.BufferAttribute(lod.all, 1);
    // (always a shape of its own over the same points: it's what holds the lists on the chip, and lets go of them: drop())
    const b = K.bg = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) b.setAttribute(n, g.attributes[n]); b.setIndex(K.J); b.setDrawRange(lod.bib[0], lod.bib[1]);
    if (side >= 0) { const m = new THREE.SkinnedMesh(b, shirtMat(this.art(), this.U[role ? side : side + 2], side, S, role)); m.bindMode = rag.mesh.bindMode; m.bind(rag.mesh.skeleton, rag.mesh.bindMatrix); m.frustumCulled = false; m.raycast = () => {}; m.name = 'fives bib'; m.renderOrder = -1; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); rag.mesh.parent.add(m); K.bib = m; K.skip = lod.hid || 0; rag._skinN = -1; if (K.fits && K.index.under) g.setDrawRange(K.index.under, Infinity); }
    return K;
  }
  // 0: as they are, 1: across the pitch, 2: at the fence, 3: from well outside it
  level(K, i) { if (!K || !K.fits || K.lv === i) return; K.lv = i; const g = K.geo; if (!i) { const u = K.bib && K.index.under || 0; g.setIndex(K.index); g.setDrawRange(u, Infinity); } else { const r = i === 1 ? K.lod.l1 : i === 3 && K.lod.l3 || K.lod.l2; g.setIndex(K.J); const q = i === 1 ? K.skip : 0; g.setDrawRange(r[0] + q, r[1] - q); } const f = i === 3 && K.lod.bib3 || K.lod.bib; K.bg.setDrawRange(f[0], f[1]); }
  dispose() {
    for (const K of this.on) { this.level(K, 0); if (K.fits) K.geo.setDrawRange(0, Infinity); if (K.bib) { K.bib.removeFromParent(); K.bib.material.dispose(); K.rag._skinN = -1; } if (K.bg) { for (const n of Object.keys(K.bg.attributes)) K.bg.deleteAttribute(n); K.bg.dispose(); } }      // (the points are the body's own: taken off first, or they'd go with it)
    this.on.length = 0; if (this.tex) { this.tex.dispose(); this.tex = null; }
  }
}
