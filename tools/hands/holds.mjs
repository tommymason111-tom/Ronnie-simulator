// EVERYBODY'S HOLD ON EVERY GUN, SOLVED (tools/hands/solve.mjs, goals.mjs), several at once:
//   NEWBODY=1 node tools/hands/dump.mjs <dir>; NEWBODY=1 node tools/hands/holds.mjs <dir> <out.json> [who,who] [gun,gun]; NEWBODY=1 HOLDS=<out.json> node tools/hands/fpfits.mjs
// Says of each: mm inside (pen), mm off (each digit's three bones, the palm), and adds to what's in out.json already. TRIS=<file>: the hands as posed, to look at
import fs from 'fs'; import { Worker, isMainThread, workerData, parentPort } from 'worker_threads'; import os from 'os';
import { makeHand, solve, pull, fieldOf, skinTris, kept } from './solve.mjs'; import { GUNS, firing, under, cup, fist } from './goals.mjs';
const WHO = 'ronnie,tommy,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor,joe', NB = process.env.NEWBODY === '1' ? '_body' : '', I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
if (isMainThread) {
  const [dir, out, who = WHO, guns = Object.keys(GUNS).join(',')] = process.argv.slice(2), jobs = guns.split(','), H = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : {}, V = []; let n = Math.min(jobs.length, Math.max(1, os.cpus().length - 1));
  const next = () => { const g = jobs.shift(); if (!g) return Promise.resolve(); return new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { dir, g, who: who.split(',') } }); w.on('message', m => { if (m.say) console.log(m.say); if (m.k) H[m.k] = m.f; if (m.v) V.push(m.v); }); w.on('error', no); w.on('exit', ok); }).then(next); };
  await Promise.all(Array.from({ length: n }, next)); fs.writeFileSync(out, JSON.stringify(H)); if (process.env.TRIS) fs.writeFileSync(process.env.TRIS, JSON.stringify(V));
} else {
  const { dir, g, who } = workerData, P = JSON.parse(fs.readFileSync(dir + '/guns.json'))[g].parts, G = GUNS[g], all = Object.entries(P).filter(([n]) => !G.loose || n !== 'mag').flatMap(([, l]) => l);
  const field = (c, r, T = all) => fieldOf(T, c.map(v => v - r), c.map(v => v + r), 0.0015), fR = field(add3(G.R.o, [0, 0, 0]), 0.125); let fL = null;
  for (const w of who) { const h = JSON.parse(fs.readFileSync(`${dir}/${w}${NB}.json`)), R = makeHand(h.sides.R), L = makeHand(h.sides.L), hands = [];
    const done = (k, H, r, q = []) => { const d = r.seg.map(s => s.join('/')).join(' '), a = angles(H, r); parentPort.postMessage({ k: `${w}|${k === 'R' ? 'R' : 'L'}|sd:${g}:r:u:${k}`, f: [...kept(H, r, I4), ...q], say: `${g} ${w} ${k} cost ${r.c.toFixed(0)} pen ${r.pen.toFixed(1)} palm ${r.palm.toFixed(1)} bones ${d}${a}` }); hands.push({ T: [...skinTris(H, r.S)].map(v => +v.toFixed(5)), p: H.tri.filter((_, i) => i % 3 === 0).map(v => H.main[v]) }); };
    const r = solve(R, fR, firing(G.R)), t = G.R.pull && pull(R, fR, firing(G.R), r, G.R.pull); done('R', R, r, t ? t.q : []); if (t) { parentPort.postMessage({ say: `${g} ${w} pull ${t.off.toFixed(1)}mm off the trigger` }); hands.at(-1).T2 = [...skinTris(R, t.S)].map(v => +v.toFixed(5)); }
    if (G.C) { const f = fR.clone().join(fieldOf([...skinTris(R, r.S)], fR.lo, fR.lo.map((v, k) => v + (fR.n[k] - 1) * fR.h), fR.h, true)); done('C', L, solve(L, f, cup(G.C, r.S))); }
    if (G.L) { const c = G.L.grip ? G.L.o : [0, (G.L.bottom + G.L.top) / 2 - 0.01, G.L.back - 0.045]; fL = fL || field(c, 0.125); done('L', L, solve(L, fL, G.L.grip ? fist(G.L) : under(G.L))); }
    parentPort.postMessage({ v: { g, w, hands } }); }
}
function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
// (any joint past a real one's limits: what fingerRules would still move)
function angles(H, r) { return r.S.over > 0.02 ? ` OVER ${r.S.over.toFixed(2)}` : ''; }
