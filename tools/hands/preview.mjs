// A QUICK LOOK AT A SPEC WITHOUT THE GAME (2026-12-19): node tools/hands/preview.mjs <who> <rgba file> <w> <h> <out.json> [L|R]
// Runs tools/hands/gen2.js here in Node on the character's rigged model as it is on disk (js/handrig.js's frames, the
// model's own skin picture handed in as raw RGBA: tools/hands/preview.py does that and draws what comes back). It is
// for the shape, the colours and the generator's own numbers in a second or two; the files the game uses are made by
// tools/hands/build2.mjs in the game itself, from the skin as the game has it.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [who, rgba, W, H, out] = process.argv.slice(2);
globalThis.atob = globalThis.atob || ((s) => Buffer.from(s, 'base64').toString('binary')); globalThis.btoa = globalThis.btoa || ((s) => Buffer.from(s, 'binary').toString('base64'));
const { analyseHand } = await import(path.join(ROOT, 'js/handrig.js')), { makeHands2 } = await import(path.join(ROOT, 'tools/hands/gen2.js'));
// (js/hands2.js imports three.js for the game; its picture reader is plain: read it out of the file's text)
const src = fs.readFileSync(path.join(ROOT, 'js/hands2.js'), 'utf8'), a = src.indexOf('export function texOf(map) {'), b = src.indexOf('\nconst MADE = ');
const texOf = new Function('document', src.slice(a, b).replace('export function texOf', 'return function texOf'))(null);
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/rig/chars.json'), 'utf8')), spec = JSON.parse(fs.readFileSync(process.env.SPEC || path.join(ROOT, `tools/hands/spec/${who}.json`), 'utf8'));
const buf = fs.readFileSync(path.join(ROOT, C[who].out)), n = buf.readUInt32LE(12), js = JSON.parse(buf.slice(20, 20 + n).toString()), bin = buf.slice(20 + n + 8);
const acc = (i) => { const A = js.accessors[i], bv = js.bufferViews[A.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[A.componentType], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[A.type];
  const off = (bv.byteOffset || 0) + (A.byteOffset || 0), arr = new T(A.count * k); arr.set(new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + A.count * k * T.BYTES_PER_ELEMENT)));
  if (A.normalized && T === Uint8Array) return Float32Array.from(arr, x => x / 255); if (A.normalized && T === Uint16Array) return Float32Array.from(arr, x => x / 65535); return arr; };
const pr = js.meshes[0].primitives[0], rig = js.nodes[0].extras.rig, skinJ = js.skins[0].joints.map(j => js.nodes[j].name), names = rig.bones.map(b2 => b2.name);
const G = { pos: acc(pr.attributes.POSITION), nrm: acc(pr.attributes.NORMAL), uv: acc(pr.attributes.TEXCOORD_0), si: Uint16Array.from(acc(pr.attributes.JOINTS_0), j => names.indexOf(skinJ[j])), sw: Float32Array.from(acc(pr.attributes.WEIGHTS_0)), idx: acc(pr.indices), extra: {} };
const M = { pos: G.pos, idx: G.idx, si: G.si, sw: G.sw, names, heads: rig.bones.map(b2 => b2.head), joints: rig.joints }, hands = {}, DN = ['thumb', 'index', 'middle', 'ring', 'little'];
for (const S of ['L', 'R']) { const h = analyseHand(M, S, {}), s = S.toLowerCase(); hands[S] = { frame: h.frame, bones: { hand: names.indexOf('hand_' + s), role: DN.flatMap(d => [0, 1, 2].map(q => h.roles[d + q])), half: DN.flatMap(d => [1, 2, 3].map(q => names.indexOf(`${d}_j${q}_${s}`))) } }; }
const T = texOf({ image: { width: +W, height: +H, data: new Uint8Array(fs.readFileSync(rgba)) }, flipY: false });
const t0 = Date.now(), r = makeHands2({ ...G, ...T }, hands, spec), n0 = r.n0, col = r.rig.col ? Buffer.from(r.rig.col.b64, 'base64') : null, o = { stats: r.stats, ms: Date.now() - t0, hands: {} };
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], norm = (p) => { const l = Math.hypot(...p) || 1; return p.map(x => x / l); };
for (const S of ['L', 'R']) { const F = hands[S].frame, U = norm(F.along), Wp = norm(sub(F.palm, U.map(x => x * dot(F.palm, U)))), V = cross(U, Wp).map(x => x * -F.thumbSign), HL = F.HL, hs = dot(cross(U, V), Wp) > 0 ? 1 : -1;
  const toC = (i) => { const q = sub([r.pos[i * 3], r.pos[i * 3 + 1], r.pos[i * 3 + 2]], F.wrist); return [dot(q, U) / HL, dot(q, V) / HL, dot(q, Wp) / HL].map(x => +x.toFixed(4)); }, tris = [];
  // (what's drawn at a point: the picture there, times its own colour if it's a new point)
  const shade = (i) => { const t = T.tex(r.uv[i * 2], r.uv[i * 2 + 1]); if (i < n0 || !col) return t.map(x => +x.toFixed(4)); const k = (i - n0) * 3; return t.map((x, c) => +(x * col[k + c] / 127.5).toFixed(4)); };
  for (let t = 0; t < r.idx.length; t += 3) { const a2 = r.idx[t], b2 = r.idx[t + 1], c2 = r.idx[t + 2], pa = [r.pos[a2 * 3] - F.wrist[0], r.pos[a2 * 3 + 1] - F.wrist[1], r.pos[a2 * 3 + 2] - F.wrist[2]]; if (Math.hypot(...pa) > 1.75 * HL) continue;
    tris.push([toC(a2), toC(b2), toC(c2), shade(a2), shade(b2), shade(c2), a2 >= n0 || b2 >= n0 || c2 >= n0 ? 1 : 0]); }
  o.hands[S] = { HL, hs, tris }; }
fs.writeFileSync(out, JSON.stringify(o)); console.log(JSON.stringify(r.stats));
