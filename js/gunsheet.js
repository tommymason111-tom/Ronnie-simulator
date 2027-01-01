// A GUN'S NUMBERS, as the shop at the start of a Search & Destroy round shows them (js/sndui.js, its bars) and the locker's
// GUN CAMOS page does (js/camopage.js). gunSheet(G): five bars; gunTraits(G): what sets it apart; gunRange(G)
import { falloff, GUNS, HP, BLAST, blastKind } from './sndkit.js';

// Straight from its stats (sndkit.js GUNS) and the game's own damage-over-distance (falloff): nothing made up, nothing
// copied. Every bar is on the same scale for every gun (full = the best of any gun at it).
//   DAMAGE: one shot close up (a shotgun's pellets together; a launcher's blast)
//   FIRE RATE: rounds a minute
//   RANGE: how far it still does at least half its damage (a launcher or a bow: as far as it reaches; nothing drops off)
//   MOBILITY: how fast you walk with it out, against walking with nothing
//   MAGAZINE: rounds in it, and spare
export function gunRange(G) {
  if (G.proj) return G.range; let r = 0; for (let d = 0; d <= G.range; d += 0.5) { if (falloff(G, d) >= 0.5) r = d; else break; } return Math.round(r);
}
const dmgOf = (G) => blastKind(G) ? HP : G.dmg * G.pellets;      // (a rocket or a grenade on you: a kill, sndkit BLAST)
let TOP = null;
const tops = () => TOP || (TOP = { dmg: Math.max(...GUNS.map(dmgOf)), rpm: Math.max(...GUNS.map(G => 60 / G.rate)), rng: Math.max(...GUNS.map(gunRange)), mag: Math.max(...GUNS.map(G => G.mag)), mv0: Math.min(...GUNS.map(G => G.move)), mv1: Math.max(...GUNS.map(G => G.move)) });
export function gunSheet(G) {
  const T = tops(), rpm = Math.round(60 / G.rate), rng = gunRange(G), d = dmgOf(G);
  return [
    { k: 'dmg', n: 'DAMAGE', v: d / T.dmg, t: G.pellets > 1 ? `${G.dmg}×${G.pellets}` : String(d) },
    { k: 'rate', n: 'FIRE RATE', v: rpm / T.rpm, t: `${rpm} RPM` },
    { k: 'range', n: 'RANGE', v: rng / T.rng, t: `${rng} m` },
    { k: 'move', n: 'MOBILITY', v: 0.12 + 0.88 * (G.move - T.mv0) / Math.max(0.01, T.mv1 - T.mv0), t: `${Math.round(G.move * 100)}%` },
    { k: 'mag', n: 'MAGAZINE', v: Math.max(0.03, G.mag / T.mag), t: `${G.mag} / ${G.reserve}` },
  ];
}
// what sets it apart, in a few words: only what its stats say AND the game does with them (its kind if that's more than
// its type, its fire modes, a blast, a bolt on an arc, a flame, a scope, its reload: a shell at a time, EACH). (Not its
// pen: nothing goes through walls in the game, whatever GUNS says)
export function gunTraits(G) {
  const t = [];
  if (G.kind && G.kind !== G.type) t.push(G.kind);
  if (G.modes && G.modes.length) t.push(G.modes.map(m => m.toUpperCase()).join(' / '));
  const B = BLAST[blastKind(G)]; if (B) t.push(`KILLS WITHIN ${B.kill} m`, `BLAST ${B.r} m`); if (G.proj && G.proj.bolt) t.push('BOLT ON AN ARC');
  if (G.flame) t.push('FLAME SPRAY'); if (G.scope) t.push('SCOPE');
  t.push(`RELOAD ${G.reload}s${G.rtype === 'shell' && G.mag > 1 ? ' EACH' : ''}`);
  return t;
}
