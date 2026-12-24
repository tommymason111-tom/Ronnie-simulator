// THE GUN CAMOS (Search & Destroy): which there are, whose joke each one is, and how to put one on a gun. The pictures are
// js/camoart.js (fetched the first time one's wanted, drawn once each), the shader js/weapons/mat.js.
//   CAMOS            the list, in the order they're earned: the mates', then SILVER, GOLD and DARK MATTER
//   wearCamo(g, id)  this gun (sndkit.js newGun) in that camo; null: its own finish. Nothing is made for a gun with none
//   myCamo(gun) / pickCamo(gun, id)   the one you've put on a gun: only one that gun has, that you've earned (js/progress.js, which
//                    keeps it too: saved on the device, and with your username)
//   camoSwatch(id, gun)   a flat picture of it (a card's gun, the locker), or null until it's been fetched
//   camoAhead(id, gun)    make its picture now, please (a promise). (The gun: Ronnie's is a different food on every one)
// Each mate's has something standing off the gun too: js/camoaddons.js
import { camoWorn, putOn, nameCamos, GUN_IDS } from './progress.js';
import { camoMaterial, wpnMaterial, setCamoArt, dropCamoArt } from './weapons/mat.js';

// id, name, whose, the line under it, how the finish looks (rough: 0 a mirror, 1 chalk; wear: how much metal shows at the edges)
export const CAMOS = [
  ['cheese', 'FOOD FIGHT', 'ronnie', 'They took his guns. He kept the snacks.', { rough: 0.3 }],
  ['greens', 'ONE BALL SKIN', 'tommy', 'He lost the other one in a bet.', { rough: 0.6, wear: 0.1 }],
  ['chester', "CHESTER'S COAT", 'chloe', 'Combed out of the sofa.', { rough: 0.85, wear: 0.15 }],
  ['tall', 'CR7 WRAP', 'lewis', 'He does the celebration for a throw-in.', { rough: 0.3 }],
  ['eleven', 'ELEVEN DAYS', 'harry', 'His longest relationship. He counted.', { rough: 0.4 }],
  ['stout', 'JUST THE ONE', 'aidan', 'He said that in 2016.', { rough: 0.3 }],
  ['scrum', 'RED DEVIL', 'noah', 'Plays rugby. Cries about football.', { rough: 0.4 }],
  ['unbox', 'MY HONEST REACTION', 'oliver', 'That was it. That was the reaction.', { rough: 0.45 }],
  ['bubbles', 'BLOWING BUBBLES', 'dylan', 'They fly so high. Then they pop.', { rough: 0.25 }],
  ['jig', 'LUCKY CLOVER', 'connor', 'There are two lucky ones. He sat on them.', { rough: 0.4 }],
  ['rage', 'PEPSI MAX', 'ethan', 'Breakfast, lunch and tea.', { rough: 0.16 }],
  ['lake', 'CANVEY LAKE', 'ian', 'A disgrace. Nice sofa, though.', { rough: 0.35 }],
  ['tail', 'BLUE LION', 'alfie', 'New lion. New manager by Tuesday.', { rough: 0.35 }],
  ['cabinet', 'TROPHY CABINET', 'aidanw', 'Any day now.', { rough: 0.45 }],
  ['turkey', 'NEW HAIRLINE', 'ben', "Back from Turkey. Nobody's said anything.", { rough: 0.3, wear: 0.3 }],
  ['worm', 'LIVER BIRD', 'joe', "He's told you about Istanbul. Twice.", { rough: 0.35 }],
  ['silver', 'SILVER', null, 'The good cutlery.', { rough: 0.2, metal: 1, bump: 0.9, wear: 0, tint: 0xe3e6ea, cut: 0.16 }],
  ['gold', 'GOLD', null, 'Solid. Like his breakfast.', { rough: 0.2, metal: 1, bump: 0.9, wear: 0, tint: 0xffc24a, cut: 0.2 }],
  ['darkmatter', 'DARK MATTER', null, "He's not been outside since Tuesday.", { rough: 0.12, wear: 0, bump: 1 }],
].map(([id, name, who, line, look]) => ({ id, name, who, line, look }));
export const CAMO = Object.fromEntries(CAMOS.map(c => [c.id, c])); nameCamos(CAMOS);

export const myCamo = (gun) => { const id = camoWorn(gun); return CAMO[id] ? id : null; };
export const pickCamo = (gun, id) => putOn(gun, CAMO[id] ? id : null);
export const camoOk = (id) => typeof id === 'string' && CAMO[id] ? id : null;      // (one that came over the network)

// (a picture's name: the camo's, except Ronnie's, a different food on every gun)
export const camoKey = (id, gun) => id === 'cheese' ? id + ':' + (GUN_IDS.includes(gun) ? gun : id) : id;
const asked = new Map(), mine = () => new Set(GUN_IDS.map(g => myCamo(g) && camoKey(myCamo(g), g))); let ART = null, ADD = null;
export const camoSwatch = (id, gun) => ART && CAMO[id] ? ART.camoSwatch(id, CAMO[id].look, gun) : null;
export function camoAhead(id, gun) {
  if (!CAMO[id]) return Promise.resolve(false); const k = camoKey(id, gun); let p = asked.get(k); if (p) return p;
  p = Promise.all([import('./camoart.js'), import('./camoaddons.js')]).then(([A, B]) => { ART = A; ADD = B; setCamoArt(k, { w: A.CW, h: A.CH, ...A.camoArt(id, gun) }, CAMO[id].look); return true; }).catch((e) => { asked.delete(k); console.warn('camo', k, e); return false; });
  asked.set(k, p); return p;
}
// the pictures of the ones not on any of your guns go (keep: bar these, by camoKey), as another's looked at in the locker and as it's shut (js/camopage.js)
export function camosTidy(keep = []) { const on = mine(); for (const k of keep) on.add(k); if (ART) ART.tidySwatches(mine()); for (const [k, p] of [...asked]) if (!on.has(k)) { asked.delete(k); p.then(() => { if (!asked.has(k)) dropCamoArt(k); }); } if (ADD) ADD.addonSweep(1); }
export const camoPicture = async (id, gun) => { if (!ART) ART = await import('./camoart.js'); return camoSwatch(id, gun); };      // (its flat picture, whether or not a gun's wearing it)
export function wearCamo(g, id) {
  const U = g.userData, on = CAMO[id] ? id : null, lens = U.lens || ((m) => m); if ((U.camo || null) === on) return g; U.camo = on; const k = on && camoKey(on, U.gun);
  const m = lens(on ? camoMaterial(k) : wpnMaterial()); for (const p in U.parts || {}) if (U.parts[p]) U.parts[p].material = m;
  if (U.addon) { ADD.addonOff(U.addon); U.addon = null; } U.dressed = on ? camoAhead(on, U.gun).then(() => stand(g, on)) : null; if (on && ADD && ADD.addonHere(on, U.gun)) hang(g, on); return g;
}
// WHAT STANDS OFF IT (js/camoaddons.js: Ben's hairline, Oliver's glasses...): one more thing drawn, a part of the gun like any
// other but not one of userData.parts (nothing's measured or held by it). The first gun of a kind in a camo waits its turn for
// it, one made a breath, so nobody's switch in a match is a stutter; after that it's there at once. userData.dressed: a promise
let line = Promise.resolve();
function hang(g, on) {
  const U = g.userData, B = U.parts && U.parts[ADD.addonOn(U.gun)]; if (!B || U.camo !== on || U.addon) return; const o = U.addon = ADD.addonMesh(on, U.gun, U.model, (U.lens || ((m) => m))(wpnMaterial())); if (!o) return;
  o.frustumCulled = B.frustumCulled; o.renderOrder = B.renderOrder; o.layers.mask = B.layers.mask; o.visible = (U.lod || 0) < 2; B.add(o);
}
function stand(g, on) { if (!ADD || g.userData.addon || g.userData.camo !== on) return; if (ADD.addonHere(on, g.userData.gun)) return hang(g, on); return (line = line.then(() => new Promise(r => setTimeout(r, 20))).then(() => hang(g, on)).catch((e) => console.warn('camo add-on', on, e))); }
export const gunsGone = () => { if (ADD) setTimeout(() => ADD.addonSweep(1), 0); };      // (a match is over: js/sndguns.js)
