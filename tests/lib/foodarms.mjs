// Food going up to a mouth, over and over, in plain Node (no page): tests/joints.test.mjs. tests/lib/foodarms.json.gz is four real goes recorded in the game
// (what js/joints.js solveArm was handed each picture); each is played back forty times with the hand and the mouth a few millimetres from where they were
// and a little shaky, as they are in a room. How far off level the thing's got once it's in their mouth, the worst of each go. Before 31 December 2026 one go in
// a hundred went right over (Ian's pizza every other time): the arm went after a hand that couldn't get there, which turned it further.
import fs from 'fs'; import zlib from 'zlib';
const D = 180 / Math.PI, turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export async function foodArms(goes = 40) {
  const J = await import('../../js/joints.js'), out = [];
  for (const { who, food, lead, arm: S, F } of JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('./foodarms.json.gz', import.meta.url))))) { const worst = [];
    for (let g = 0; g < goes; g++) { let z = g * 7919 + 1, most = 0; const rnd = () => { z = (z * 16807) % 2147483647; return z / 2147483647 - .5; }, shake = g ? .004 : 0, off = [rnd(), rnd(), rnd()].map(v => v * shake * 8);
      const A = J.makeArm({ ...S, side: 'R', zu: Math.atan2(S.su, S.cu), zf: Math.atan2(S.sf, S.cf) });
      for (let k = Math.max(0, lead - 40 - g % 9 * 7); k < F.length; k++) { const [wants, grip, dt, fresh, q, fx, fa, way, flat, rd, gw, G, Po, len] = F[k]; if (fresh) A.fresh = true; A.q.set(q); A.fx = fx; A.fa.set(fa); A.way = !!way; A.flat = !!flat; A.round = flat > 1; A.rd.set(rd); A.gw = gw; A.G.set(G.map((v, i) => v + off[i] + rnd() * shake)); A.Po.set(Po); A.len = len;
        J.solveArm(A, wants, !!grip, dt); if (k < lead + 4 || !way || !flat || gw <= .95) continue;
        const v = turn(A.q.slice(8, 12), turn([-q[8], -q[9], -q[10], q[11]], fa)); most = Math.max(most, Math.acos(Math.max(-1, Math.min(1, v[0] * fa[0] + v[1] * fa[1] + v[2] * fa[2]))) * D); }
      worst.push(most); }
    worst.sort((a, b) => a - b); out.push({ who, food, over: worst.filter(v => v > 30).length, most: worst.at(-1), goes }); }
  return out;
}
