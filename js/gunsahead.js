// THE GUNS, READY BEFORE THEY'RE WANTED (Search & Destroy: 2026-12-22, "it lags kits loading into the game"). All thirteen
// were built in one go as PLAY was tapped (each gun's few thousand triangles, about half a second on a mid-range phone, two on a slow one), their
// thirteen pictures for the shop's cards painted in one go as it first opened, and their far-away shapes the first time
// each was seen across the room. Now it's one gun at a time with a breath between them, from the moment the level starts
// loading (main.js) or the game's changed to this one (sndfx.js).
//   gunsAhead(first): all of it, these guns first; asked again, it's the same work, not more
//   firstGuns(): the pistol everyone starts with and the one the shop opens on
//   gunReady(id): a promise, kept once newGun(id) is next to nothing (sndkit.js gunHere: is it now?)
//   artReady(id): the same for its card's picture
import { GUNS, GUN, FREE_GUN, gunModel, gunHere, gunCached, gunArtHere, gunArtSteps } from './sndkit.js';
import { hasGeos, hasWpn, isBaked, packReady, wpnGeos, wpnRound } from './weapons/asset.js';
import { camoAhead, myCamo } from './camos.js';

export const ART_W = 288, ART_H = 102;      // (a card's picture: sndui.js openPicker)
export const aheadStats = { made: 0, worst: 0 };
const asked = new Map(), pics = new Map(), name = (id) => id, breath = (ms = 30) => new Promise(r => setTimeout(r, ms));
let line = Promise.resolve();
const timed = (f) => { const t = performance.now(); f(); aheadStats.worst = Math.max(aheadStats.worst, performance.now() - t); };
const here = (f) => (line = line.then(() => breath()).then(() => { aheadStats.made++; timed(f); }).catch((e) => console.warn('guns ahead', e)));      // (one thing at a time)
export function gunReady(id, big = false) {      // (big: a rebuilt gun's big pictures too, for one that's about to be looked at close up: js/weapons/baked.js)
  if (isBaked(id)) return Promise.all([packReady(id, 1), big && packReady(id, 0)]).then(() => gunHere(id) && gunCached(id) ? null : here(() => gunModel(id)));
  const k = name(id); let p = asked.get(k); if (p) return p;
  p = gunHere(id) ? Promise.resolve() : here(() => { if (hasWpn(id)) wpnGeos(id, 0); else gunModel(id); }); asked.set(k, p); return p;
}
// GUN GAME (js/gungame.js): no shop, so no pictures: every gun's shape in the order they're earned, close up, across the room and far off, and its
// round. each: once a gun's whole (an iPhone puts the ones it's nowhere near away again)
export async function gunsInOrder(ids, each) { for (const id of ids) { await gunReady(id); if (hasWpn(id)) { if (!hasGeos(id, 1)) await here(() => wpnGeos(id, 1)); if (!hasGeos(id, 2)) await here(() => wpnGeos(id, 2)); await here(() => wpnRound(id)); } await here(() => gunModel(id)); if (each) each(id); } }
// (a card's picture, painted a few triangles at a time)
async function picture(id) {
  if (myCamo(id)) await camoAhead(myCamo(id), id);
  if (gunArtHere(id, ART_W, ART_H)) return; await gunReady(id); if (hasWpn(id) && !hasGeos(id, 1)) await here(() => wpnGeos(id, 1));
  await breath(); const s = gunArtSteps(id, ART_W, ART_H); for (let done = false; !done;) { const t0 = performance.now(); timed(() => { do done = s.next().done; while (!done && performance.now() - t0 < 4); }); if (!done) await breath(8); }
}
export function artReady(id) { const k = name(id) + '|' + (myCamo(id) || ''); let p = pics.get(k); if (!p) pics.set(k, p = picture(id).catch((e) => console.warn('gun picture', id, e))); return p; }
export const firstGuns = () => { let s = null; try { s = localStorage.getItem('rs_sd_gun'); } catch (e) {} return [FREE_GUN, GUNS.some(g => g.id === s && g.slot === 'P') ? s : 'monstor']; };
export async function gunsAhead(first = []) {
  // (these first, then the ones on the same tab of the shop as them: the first cards you see)
  const ids = [...new Set([...first.filter(id => GUN[id]), ...GUNS.filter(g => first.some(id => GUN[id] && GUN[id].type === g.type)).map(g => g.id), ...GUNS.map(g => g.id)])], real = (id) => hasWpn(id);
  for (const id of first) if (myCamo(id)) await camoAhead(myCamo(id), id);
  for (const id of ids) { await gunReady(id); await artReady(id); }
  for (const id of ids) if (real(id)) { await here(() => wpnGeos(id, 2)); await here(() => wpnRound(id)); }
}
