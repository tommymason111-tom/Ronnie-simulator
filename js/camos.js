// THE GUN CAMOS (Search & Destroy): which there are, whose joke each one is, and how to put one on a gun. The pictures are
// js/camoart.js (fetched the first time one's wanted, drawn once each), the shader js/weapons/mat.js.
//   CAMOS            the list, in the order they're earned: the mates', then SILVER, GOLD and DARK MATTER
//   wearCamo(g, id)  this gun (sndkit.js newGun) in that camo; null: its own finish. Nothing is made for a gun with none
//   myCamo(gun) / pickCamo(gun, id)   the one you've put on a gun (kept on the device: localStorage rs_camos)
//   camoSwatch(id)   a flat picture of it (a card's gun, the locker), or null until it's been fetched
//   camoReady(id)    is its picture in? camoAhead(id): make it now, please (a promise)
import { camoMaterial, wpnMaterial, setCamoArt, camoReady } from './weapons/mat.js';

export { camoReady };
// id, name, whose, the line under it, how the finish looks (rough: 0 a mirror, 1 chalk; wear: how much metal shows at the edges)
export const CAMOS = [
  ['cheese', 'EXTRA CHEESE', 'ronnie', "He's not hungry. He's bored.", { rough: 0.3 }],
  ['greens', 'EAT YOUR GREENS', 'tommy', 'Five a day. Per magazine.', { rough: 0.6 }],
  ['chester', "CHESTER'S COAT", 'chloe', 'Combed out of the sofa.', { rough: 0.85, wear: 0.15 }],
  ['tall', 'TOO TALL', 'lewis', 'They had to get more tape.', { rough: 0.42 }],
  ['eleven', 'ELEVEN DAYS', 'harry', 'His longest relationship. He counted.', { rough: 0.4 }],
  ['stout', 'JUST THE ONE', 'aidan', 'He said that in 2016.', { rough: 0.3 }],
  ['scrum', 'SCRUM DOWN', 'noah', "It'll come off in the wash. It won't.", { rough: 0.85 }],
  ['unbox', 'UNBOXING', 'oliver', 'Mind the corners. Like and subscribe.', { rough: 0.8 }],
  ['bubbles', 'BLOWING BUBBLES', 'dylan', 'They fly so high. Then they pop.', { rough: 0.25 }],
  ['jig', 'THE JIG', 'connor', "It never stops. Neither does he.", { rough: 0.38, metal: 0.35 }],
  ['rage', 'RAGE QUIT', 'ethan', 'Ninetieth minute. Own goal. New telly.', { rough: 0.16 }],
  ['lake', 'CANVEY LAKE', 'ian', 'A disgrace. Nice sofa, though.', { rough: 0.35 }],
  ['tail', 'THE BACK PIECE', 'alfie', "It was going to be a dragon.", { rough: 0.55 }],
  ['cabinet', 'TROPHY CABINET', 'aidanw', 'Any day now.', { rough: 0.45 }],
  ['turkey', 'TO TURKEY!', 'ben', 'New hairline. New bathroom.', { rough: 0.14, wear: 0.3 }],
  ['worm', 'THE WORM', 'joe', "Best in Ireland. Nobody's checked.", { rough: 0.35 }],
  ['silver', 'SILVER', null, 'The good cutlery.', { rough: 0.2, metal: 1, bump: 0.9, wear: 0, tint: 0xe3e6ea, cut: 0.16 }],
  ['gold', 'GOLD', null, 'Solid. Like his breakfast.', { rough: 0.2, metal: 1, bump: 0.9, wear: 0, tint: 0xffc24a, cut: 0.2 }],
  ['darkmatter', 'DARK MATTER', null, "He's not been outside since Tuesday.", { rough: 0.12, wear: 0, bump: 1 }],
].map(([id, name, who, line, look]) => ({ id, name, who, line, look }));
export const CAMO = Object.fromEntries(CAMOS.map(c => [c.id, c]));

let mine = null;
const picks = () => { if (!mine) { mine = {}; try { const m = JSON.parse(localStorage.getItem('rs_camos') || '{}'); for (const k in m) if (CAMO[m[k]]) mine[k] = m[k]; } catch (e) {} } return mine; };
export const myCamo = (gun) => picks()[gun] || null;
export function pickCamo(gun, id) { const m = picks(); if (CAMO[id]) m[gun] = id; else delete m[gun]; try { localStorage.setItem('rs_camos', JSON.stringify(m)); } catch (e) {} }
export const camoOk = (id) => typeof id === 'string' && CAMO[id] ? id : null;      // (one that came over the network)

const asked = new Map(); let ART = null;
export const camoSwatch = (id) => ART && CAMO[id] ? ART.camoSwatch(id, CAMO[id].look) : null;
export function camoAhead(id) {
  if (!CAMO[id]) return Promise.resolve(false); let p = asked.get(id); if (p) return p;
  p = import('./camoart.js').then((A) => { ART = A; setCamoArt(id, { w: A.CW, h: A.CH, ...A.camoArt(id) }, CAMO[id].look); return true; }).catch((e) => { asked.delete(id); console.warn('camo', id, e); return false; });
  asked.set(id, p); return p;
}
export function wearCamo(g, id) {
  const U = g.userData, on = CAMO[id] ? id : null; if ((U.camo || null) === on) return g; U.camo = on; if (on) camoAhead(on);
  const m = on ? camoMaterial(on) : wpnMaterial(); for (const k in U.parts || {}) if (U.parts[k]) U.parts[k].material = m; return g;
}
