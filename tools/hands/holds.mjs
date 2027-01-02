// EVERYBODY'S HOLD ON EVERY GUN, SOLVED (tools/hands/solve.mjs, goals.mjs), several at once:
//   NEWBODY=1 node tools/hands/dump.mjs <dir>; NEWBODY=1 node tools/hands/holds.mjs <dir> <out.json> [who,who] [gun,gun]; NEWBODY=1 HOLDS=<out.json> node tools/hands/fpfits.mjs
// Says of each: mm inside (pen), mm off (each digit's three bones, the palm), and adds to what's in out.json already. VONLY=1: only the front hands of your own view. TRIS=<file>: the hands as posed, to look at
import fs from 'fs'; import { Worker, isMainThread, workerData, parentPort } from 'worker_threads'; import os from 'os';
import { makeHand, solve, pull, fieldOf, skinTris, kept } from './solve.mjs'; import { GUNS, firing, under, cup, fist, own } from './goals.mjs';
const WHO = 'ronnie,tommy,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor,joe', NB = process.env.NEWBODY === '1' ? '_body' : '', I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
if (isMainThread) {
  const [dir, out, who = WHO, guns = Object.keys(GUNS).join(',')] = process.argv.slice(2), jobs = guns.split(','), H = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : {} , V = [], CO = out + '.cost', C = fs.existsSync(CO) && !process.env.FRESH ? JSON.parse(fs.readFileSync(CO)) : {}; let n = Math.min(jobs.length, Math.max(1, os.cpus().length - 1));
  const next = () => { const g = jobs.shift(); if (!g) return Promise.resolve(); return new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { dir, g, who: who.split(',') } }); w.on('message', m => { if (m.say) console.log(m.say); if (m.set) { const c = m.set.reduce((t, h) => t + h.c, 0), was = m.set.reduce((t, h) => t + (C[h.k] ?? 1e9), 0); if (c < was) for (const h of m.set) { H[h.k] = h.f; C[h.k] = h.c; } else console.log('  (kept the one it had: ' + was.toFixed(0) + ')'); } if (m.v) V.push(m.v); }); w.on('error', no); w.on('exit', ok); }).then(next); };
  await Promise.all(Array.from({ length: n }, next)); fs.writeFileSync(out, JSON.stringify(H)); fs.writeFileSync(CO, JSON.stringify(C)); if (process.env.TRIS) fs.writeFileSync(process.env.TRIS, JSON.stringify(V));
} else {
  const { dir, g, who } = workerData, P = JSON.parse(fs.readFileSync(dir + '/guns.json'))[g].parts, G = GUNS[g], all = Object.entries(P).filter(([n]) => !G.loose || n !== 'mag').flatMap(([, l]) => l);
  const field = (c, r, T = all) => fieldOf(T, c.map(v => v - r), c.map(v => v + r), 0.0015), fR = field(add3(G.R.o, [0, 0, 0]), 0.125); let fL = null; const good = { R: [], L: [], C: [], V: [] };
  // (each one tried from what suited the others too: a finger once wedged somewhere stays there)
  const go = (k, H, f, goal) => { goal.starts = [...goal.starts, ...good[k].slice(0, 3).map(g => Array.from(g.x))]; let r = solve(H, f, goal); for (const seed of [77, 777]) if (r.pen > 1.5) { const r2 = solve(H, f, goal, { seed }); if (r2.c < r.c) r = r2; } good[k].push({ c: r.c, x: r.x }); good[k].sort((a, b) => a.c - b.c); return r; };
  for (const w of who) { const h = JSON.parse(fs.readFileSync(`${dir}/${w}${NB}.json`)), R = makeHand(h.sides.R), L = makeHand(h.sides.L), hands = []; let set = [];
    const done = (k, H, r, q = []) => { const d = r.seg.map(s => s.join('/')).join(' '), a = angles(H, r); set.push({ k: `${w}|${k === 'R' ? 'R' : 'L'}|sd:${g}:r:u:${k}`, c: r.c, f: [...kept(H, r, I4), ...q] }); parentPort.postMessage({ say: `${g} ${w} ${k} cost ${r.c.toFixed(0)} pen ${r.pen.toFixed(1)} palm ${r.palm.toFixed(1)} bones ${d}${a}` }); hands.push({ T: [...skinTris(H, r.S)].map(v => +v.toFixed(5)), p: H.tri.filter((_, i) => i % 3 === 0).map(v => H.main[v]) }); };
    for (const at of process.env.VONLY ? [] : [0, 77, 777]) { let bad = false; if (at) { set = []; hands.length = 0; }      // (a cup that can't be: round the firing hand as it's otherwise held)
    const r = at ? solve(R, fR, firing(G.R), { tries: 3, seed: at }) : go('R', R, fR, firing(G.R)), t = G.R.pull && pull(R, fR, firing(G.R), r, G.R.pull); done('R', R, r, t ? t.q : []); if (t) { parentPort.postMessage({ say: `${g} ${w} pull ${t.off.toFixed(1)}mm off the trigger` }); hands.at(-1).T2 = [...skinTris(R, t.S)].map(v => +v.toFixed(5)); }
    if (G.C) { const f = fR.clone().join(fieldOf([...skinTris(R, r.S)], fR.lo, fR.lo.map((v, k) => v + (fR.n[k] - 1) * fR.h), fR.h, true)); const c = go('C', L, f, cup(G.C, r.S)); done('C', L, c); bad = c.pen > 1.5; }
      if (!bad) break; }
    parentPort.postMessage({ set }); set = [];      // (a cup is made round the hand it's with: the two kept or not together)
    if (G.L) { const c = G.L.grip ? G.L.o : [0, (G.L.bottom + G.L.top) / 2 - 0.01, G.L.back - 0.045]; fL = fL || field(c, 0.125); if (!process.env.VONLY) { done('L', L, go('L', L, fL, G.L.grip ? fist(G.L) : under(G.L))); parentPort.postMessage({ set }); } set = [];
      if (!G.L.grip) { done('V', L, go('V', L, fL, under(own(G.L)))); parentPort.postMessage({ set }); } }      // (V: the front hand in your own view)
    parentPort.postMessage({ v: { g, w, hands } }); }
}
function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
// (any joint past a real one's limits: what fingerRules would still move)
function angles(H, r) { return r.S.over > 0.02 ? ` OVER ${r.S.over.toFixed(2)}` : ''; }
