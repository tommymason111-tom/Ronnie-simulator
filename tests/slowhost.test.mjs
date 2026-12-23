// HOW MUCH A SLOW HOST ADDS FOR EVERYONE in Search & Destroy (the owner's demo, 2026-12-23: seven phones on 4G, the host
// too). A real game hosts with its CPU slowed, six light Node players fire at each other (lib/sdnetlab.mjs slowHost), first
// with no network delay (so what's left is the host's own) and then on SIMULATED 4G. It measures rather than judges: one
// line a case, starting SLOWHOST. Not in the CI list:  SH_CPU=4 node run.mjs slowhost
//   SH_CPU= the host's CPU slowed this many times (1)   SH_NETS= the networks (lan,g4)   SH_SECS= seconds each (30)
//   SH_N= players (7)   SH_DRAW=1 the host draws too (a small canvas; test machines draw in software)
import { checker } from './lib/game.mjs';
import { slowHost } from './lib/sdnetlab.mjs';

export default async function () {
  const C = checker('slowhost'), cpu = +(process.env.SH_CPU || 1), draw = process.env.SH_DRAW === '1';
  const cases = (process.env.SH_NETS || 'lan,g4').split(',').map(net => ({ cpu, net, draw }));
  const out = await slowHost({ n: +(process.env.SH_N || 7), secs: +(process.env.SH_SECS || 30), cases, say: (l) => console.log('SLOWHOST ' + l) });
  for (const r of out) { C.ok(r.hit.n >= 10, `cpu ${r.cpu}x ${r.net}: only ${r.hit.n} hits came back (of ${r.claims}): nothing to go by`); C.ok(!r.err, `cpu ${r.cpu}x ${r.net}: the host's game threw ${r.err}`); C.ok(r.ph === 'live', `cpu ${r.cpu}x ${r.net}: the round was over (${r.ph})`); }
  return C.fails;
}
