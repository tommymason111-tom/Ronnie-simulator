// thin.mjs: a person's triangles taken down to three sizes, each part to its own share (the face keeps most), all three from one list of points
// (the small sizes lose loose parts with 'Prune', a whole head of hair with them: rehair.mjs puts that right, run it on folk.bin after)
//   node thin.mjs <in.bin> <out.bin>      (folk.py calls it)
import fs from 'fs'; import { MeshoptSimplifier as S } from '../../node_modules/meshoptimizer/meshopt_simplifier.module.js'; import { MeshoptEncoder as E } from '../../node_modules/meshoptimizer/meshopt_encoder.module.js';
S.useExperimentalFeatures = true; await S.ready; await E.ready; const b = fs.readFileSync(process.argv[2]), n32 = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n32)), ab = b.buffer.slice(b.byteOffset + 4 + n32, b.byteOffset + b.length);
const P = new Float32Array(ab, 0, h.n * 3), A = new Float32Array(ab, h.n * 12, h.n * h.na), I = new Uint32Array(ab, h.n * (12 + h.na * 4), h.ni), out = [], log = [];
for (const k of [0, 1, 2]) { const all = []; for (const p of h.parts) { const s = I.slice(p.a, p.b), want = Math.max(0, Math.round(p.want[k])) * 3; if (!want) continue; let r = s, e = 0; if (want < s.length) { [r, e] = S.simplifyWithAttributes(s, P, 3, A, h.na, h.w, null, want, 1, k ? ['Prune'] : []); if (r.length > want * 1.15 && k) [r, e] = S.simplify(s, P, 3, want, 1, ['Prune']); } all.push(...r); log.push(`${k} ${p.name} ${s.length / 3} > ${r.length / 3} (${e.toFixed(4)})`); }
  out.push(S.compactMesh ? new Uint32Array(all) : new Uint32Array(all)); }
fs.writeFileSync(process.argv[3], Buffer.concat([Buffer.from(new Uint32Array(out.map(o => o.length)).buffer), ...out.map(o => Buffer.from(o.buffer))])); console.log(log.join('\n'));
