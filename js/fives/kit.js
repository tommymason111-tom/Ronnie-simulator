// 5-A-SIDE: THE BIBS, and everybody's body for across the pitch. Ten of the squad as they are is ~770,000 triangles: too many for a phone. Each
// person has ready-made lists of fewer triangles over the same points of their own model (assets/fives/<id>.lod, tools/fives/lods.mjs): a body is
// switched to one by pointing its shape at another list, so nothing's made, copied or built. The bib's the first part of one: what's round their
// trunk, drawn 12 mm out from whatever they're wearing by the same bones, cut to a bib's outline (neck, armholes, hem) with their number on
// the back. One little program for all ten.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}
export const BIBS = [{ col: 0xff7a0a, trim: 0xffffff, ink: 0x1c0d00 }, { col: 0x12a5ff, trim: 0xffffff, ink: 0xffffff }], NUM = [1, 5, 7, 11, 9];
const FILES = new Map();
// a model's own mark: how many points, and a sum over a few of them and of its triangles (a list made for another shape is never used)
export function signOf(g) { const P = g.attributes.position, I = g.index; let h = (P.count * 31 + I.count) >>> 0; for (let i = 0; i < 97; i++) { const v = Math.floor((i + 0.5) * P.count / 97), t = Math.floor((i + 0.5) * I.count / 97); h = (Math.imul(h, 16777619) ^ Math.round(P.getX(v) * 2000) ^ (Math.round(P.getY(v) * 2000) << 8) ^ (Math.round(P.getZ(v) * 2000) << 16) ^ I.getX(t)) >>> 0; } return h; }
// where a bib sits on this body, in its bind (metres)
export function bibShape(r) { const p = r.parts, a = p.uArmL.def.a, k = r.height / 1.68; return { sx: Math.abs(a.x), sy: a.y, neck: p.head.def.a.y, hem: p.uLegL.def.a.y + 0.015 * k, zc: p.chest.def.center.z, k }; }
// fetched and unpacked once a person: { sig, n, all: both lists, one after the other, l1, l2, bib: [from, how many] }
export function readLod(buf, m) {
  const h = new Uint32Array(buf.slice(0, 40)); if (h[0] !== 0x444c5635 || h[1] !== 2) throw new Error('lod file'); const cnt = [h[6], h[8]], len = [h[7], h[9]], size = h[3] < 65536 ? 2 : 4, all = size === 2 ? new Uint16Array(cnt[0] + cnt[1]) : new Uint32Array(cnt[0] + cnt[1]);
  let at = 40, o = 0; for (let i = 0; i < 2; i++) { const t = new Uint8Array(cnt[i] * size); m.decodeIndexBuffer(t, cnt[i], size, new Uint8Array(buf, at, len[i])); all.set(size === 2 ? new Uint16Array(t.buffer) : new Uint32Array(t.buffer), o); o += cnt[i]; at += len[i]; }
  return { sig: h[2], n: h[3], base: h[4], all, l1: [0, cnt[0]], l2: [cnt[0], cnt[1]], bib: [0, h[5]] };
}
export function fetchLod(id) {
  if (!FILES.has(id)) FILES.set(id, (async () => { const r = await fetch('./assets/fives/' + id + '.lod' + VER); if (!r.ok) throw new Error('lod ' + r.status); const b = await r.arrayBuffer(); await MeshoptDecoder.ready; return readLod(b, MeshoptDecoder); })().catch((e) => { FILES.delete(id); return null; }));
  return FILES.get(id);
}
export const forgetLods = () => FILES.clear();

// ---- the bib's look: the game's plain cloth, pushed out along the skin, cut to shape
function numbers() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; NUM.forEach((n, i) => { g.font = '900 ' + (n > 9 ? 50 : 60) + 'px "Arial Black", Impact, Arial, sans-serif'; g.fillText(String(n), 32 + i * 64, 35, 58); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; t.userData.keep = true; return t;      // (js/memory.js can't see it's in use: only our own shader has it)
}
const VTX = 'uniform float uPush; varying vec3 vBib;\n', FRG = `uniform vec4 uBib; uniform vec3 uTrim; uniform vec3 uInk; uniform vec3 uZ; uniform sampler2D uNum; varying vec3 vBib;
float bibEdge(vec3 p) {
  float k = uZ.y, x = abs(p.x), sx = uBib.x, sy = uBib.y;
  vec2 n = vec2(x / (0.088 * k), (uBib.z + 0.035 * k - p.y) / ((p.z > uZ.x ? 0.135 : 0.075) * k)), a = vec2((x - sx - 0.012 * k) / (0.082 * k), (p.y - sy + 0.012 * k) / (0.155 * k));
  float e = min((length(n) - 1.0) * 0.088 * k, p.y - uBib.w);
  if (p.y > sy - 0.16 * k) { e = min(e, (length(a) - 1.0) * 0.1 * k); if (x > sx + 0.015 * k) e = -1.0; }
  return min(e, uBib.z + 0.03 * k - p.y);
}\n`;
function bibMat(tex, side, shape, role) {
  const S = BIBS[side], m = new THREE.MeshLambertMaterial({ color: S.col }); const u = { uPush: { value: 0.012 * shape.k }, uBib: { value: new THREE.Vector4(shape.sx, shape.sy, shape.neck, shape.hem) }, uTrim: { value: new THREE.Color(S.trim) }, uInk: { value: new THREE.Color(S.ink) }, uZ: { value: new THREE.Vector3(shape.zc, shape.k, role) }, uNum: { value: tex } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = VTX + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBib = position; transformed += normal * uPush;');
    s.fragmentShader = FRG + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float bE = bibEdge(vBib); if (bE < 0.0) discard; diffuseColor.rgb = mix(uTrim, diffuseColor.rgb, smoothstep(0.009, 0.013, bE));
  if (vBib.z < uZ.x) { vec2 q = vec2(-vBib.x, vBib.y - uBib.y + 0.17 * uZ.y) / (0.2 * uZ.y) + 0.5; if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) diffuseColor.rgb = mix(diffuseColor.rgb, uInk, texture2D(uNum, vec2((q.x + uZ.z) / 5.0, q.y)).a); }`); };
  m.customProgramCacheKey = () => 'fivesbib'; return m;
}

export class Kit {
  constructor() { this.tex = null; this.on = []; }
  // one body: its lists and (side 0 or 1; -1: none, the crowd) its bib. Nothing here takes long: a list handed over, a material
  dress(rag, lod, side, role) {
    // (own: a phone set to MEDIUM or LOW has the game's lighter bodies already, js/quality.js: those are left to it. The bib goes on all the same)
    const q = rag.qlod, g = q ? q.base : rag.mesh.geometry, own = !!(q && q.levels && q.levels.some(l => typeof l.kind === 'number')), fits = lod && lod.n === g.attributes.position.count && lod.base === g.index.count && lod.sig === signOf(g);
    const K = { rag, geo: g, index: g.index, lod, lv: 0, fits: !!fits && !own, bib: null }; this.on.push(K); if (!fits) { console.warn('fives: no lighter body for', rag.qlodId || rag.modelKey, '(tools/fives/lods.mjs)'); return K; }
    K.J = new THREE.BufferAttribute(lod.all, 1);
    // (always a shape of its own over the same points: it's what holds the lists on the chip, and lets go of them: drop())
    const b = K.bg = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) b.setAttribute(n, g.attributes[n]); b.setIndex(K.J); b.setDrawRange(lod.bib[0], lod.bib[1]);
    if (side >= 0) { if (!this.tex) this.tex = numbers(); const m = new THREE.SkinnedMesh(b, bibMat(this.tex, side, bibShape(rag), role)); m.bindMode = rag.mesh.bindMode; m.bind(rag.mesh.skeleton, rag.mesh.bindMatrix); m.frustumCulled = false; m.raycast = () => {}; m.name = 'fives bib'; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); rag.mesh.parent.add(m); K.bib = m; rag._skinN = -1; }
    return K;
  }
  // 0: as they are, 1: across the pitch, 2: at the fence
  level(K, i) { if (!K || !K.fits || K.lv === i) return; K.lv = i; const g = K.geo; if (!i) { g.setIndex(K.index); g.setDrawRange(0, Infinity); } else { const r = i === 1 ? K.lod.l1 : K.lod.l2; g.setIndex(K.J); g.setDrawRange(r[0], r[1]); } }
  dispose() {
    for (const K of this.on) { this.level(K, 0); if (K.bib) { K.bib.removeFromParent(); K.bib.material.dispose(); K.rag._skinN = -1; } if (K.bg) { for (const n of Object.keys(K.bg.attributes)) K.bg.deleteAttribute(n); K.bg.dispose(); } }      // (the points are the body's own: taken off first, or they'd go with it)
    this.on.length = 0; if (this.tex) { this.tex.dispose(); this.tex = null; }
  }
}
