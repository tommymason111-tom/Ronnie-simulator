// BIG BELLIES ARE ROUND (the owner, 2 January 2027: at the biggest sizes everybody's ended in a point, a beak from the side). js/armpath.js bellyLine and swellAt on a body made up here, in
// plain Node, drawn as the biggest are (3.06 times as wide, 1.075 as tall: js/config.js): blunt at the front, fullest under half way, a bit over the waistband, as far out as ever, and its
// points laid out evenly (a print's not stretched thin at the tip). In a process of its own (lib/floppylab.mjs stands in for the page)
import { execFileSync } from 'node:child_process';
import { checker } from './lib/game.mjs';
const LAB = new URL('./lib/floppylab.mjs', import.meta.url).href, ARMS = new URL('../js/armpath.js', import.meta.url).href;
const CODE = `await import(${JSON.stringify(LAB)}); const { bellyLine, swellAt, SW } = await import(${JSON.stringify(ARMS)});
const S = { kH: 1, y0: 0.82, y1: 1.48, zc: 0, W: 0.25 }, P = [], rows = 67, WIDE = 3.06, TALL = 1.075, at = (r) => S.y0 + (S.y1 - S.y0) * r / (rows - 1);
for (let r = 0; r < rows; r++) for (let a = 0; a < 64; a++) { const t = r / (rows - 1), h = a / 64 * 2 * Math.PI, c = Math.cos(h); P.push((0.22 - 0.03 * Math.sin(t * Math.PI)) * Math.sin(h), at(r), c * (c > 0 ? 0.17 - 0.07 * Math.max(0, t - 0.5) * 2 : 0.15)); }
bellyLine(S, P, P.length / 3, () => 1); let wide = 0, was = 0; for (let i = 0; i < P.length; i += 3) { swellAt(S, P[i], P[i + 1], P[i + 2], 1); wide = Math.max(wide, Math.abs(P[i] + SW[0])); was = Math.max(was, Math.abs(P[i])); }
const line = []; for (let r = 0; r < rows; r++) { const i = r * 64 * 3; swellAt(S, P[i], P[i + 1], P[i + 2], 1); line.push([(P[i + 2] + SW[2]) * WIDE, (P[i + 1] + SW[1]) * TALL]); }
const tip = line.reduce((m, q) => (q[0] > m[0] ? q : m)), hem = line[0], far = line.filter(q => q[0] > hem[0] + 0.8 * (tip[0] - hem[0])).map(q => q[1]), steps = line.slice(8, 54).map((q, i) => Math.hypot(q[0] - line[i + 7][0], q[1] - line[i + 7][1]));
console.log(JSON.stringify({ reach: tip[0], tip: (tip[1] / TALL - S.y0) / (S.y1 - S.y0), blunt: Math.max(...far) - Math.min(...far), hang: hem[1] - Math.min(...line.map(q => q[1])), even: Math.max(...steps) / Math.min(...steps), wide: wide / was })); process.exit(0);`;
export default async function () {
  const C = checker('roundbelly'), r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', CODE], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop());
  console.log('  roundbelly: ' + Object.entries(r).map(([k, v]) => k + ' ' + v.toFixed(2)).join(', '));
  C.ok(r.reach > 1.1 && r.reach < 1.35, `reaches ${r.reach.toFixed(2)} m out in front (1.2 or so)`); C.ok(r.tip > 0.15 && r.tip < 0.5, `furthest out ${r.tip.toFixed(2)} of the way up the trunk (a bit under half)`);
  C.ok(r.blunt > 0.3, `comes to a point: the last fifth of it's only ${r.blunt.toFixed(2)} m tall`); C.ok(r.hang > 0.06 && r.hang < 0.25, `hangs ${r.hang.toFixed(2)} m over the waistband`);
  C.ok(r.even < 2.5, `points ${r.even.toFixed(1)} times as far apart in one place as in another down the front`); C.ok(r.wide > 1.25 && r.wide < 1.45, `${r.wide.toFixed(2)} times as wide as they were`);
  return C.fails;
}
