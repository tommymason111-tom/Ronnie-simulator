// Each rigged model's hands measured (js/handrig.js analyseHand, run here in Node on the rig's glb): the hand's frame
// (wrist, along, palm, across, length), each finger's knuckle, middle joints and tip, and the thumb's joints, in the
// model's bind (game) frame.   node tools/hands/measure.mjs <who,...> > out.json
import fs from 'fs';
import path from 'path';
import { analyseHand } from '../../js/handrig.js';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/rig/chars.json'), 'utf8'));
function glb(p) { const b = fs.readFileSync(p), n = b.readUInt32LE(12), js = JSON.parse(b.slice(20, 20 + n).toString()), bin = b.slice(20 + n + 8);
  const acc = (i) => { const a = js.accessors[i], bv = js.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const off = (bv.byteOffset || 0) + (a.byteOffset || 0), arr = new T(a.count * k); const src = new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * k * T.BYTES_PER_ELEMENT)); arr.set(src);
    if (a.normalized && T === Uint8Array) return Float32Array.from(arr, x => x / 255); return arr; };
  return { js, acc }; }
const who = (process.argv[2] || Object.keys(C).filter(k => C[k].out).join(',')).split(','), out = {};
for (const w of who) {
  const { js, acc } = glb(path.join(ROOT, C[w].out)), pr = js.meshes[0].primitives[0], rig = js.nodes[0].extras.rig;
  const skinJ = js.skins[0].joints.map(j => js.nodes[j].name), names = rig.bones.map(b => b.name);
  const si0 = acc(pr.attributes.JOINTS_0), si = Uint16Array.from(si0, j => names.indexOf(skinJ[j]));
  const M = { pos: acc(pr.attributes.POSITION), idx: acc(pr.indices), si, sw: acc(pr.attributes.WEIGHTS_0), names, heads: rig.bones.map(b => b.head), joints: rig.joints };
  out[w] = {};
  for (const S of ['L', 'R']) { try { const h = analyseHand(M, S, {}); out[w][S] = { frame: h.frame, thumb: h.thumb, fingers: h.fingers, stats: h.stats }; } catch (e) { out[w][S] = { err: e.message }; } }
}
process.stdout.write(JSON.stringify(out));
