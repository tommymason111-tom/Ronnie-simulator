// THE GUNS, READY BEFORE THEY'RE WANTED (Search & Destroy: 2026-12-22, "it lags kits loading into the game"). All thirteen
// were built in one go as PLAY was tapped (each gun's few thousand triangles, about 3 seconds on a mid-range phone), their
// thirteen pictures for the shop's cards painted in one go as it first opened, and their far-away shapes the first time
// each was seen across the room. Now it's all worked out in the back room (js/backroom.js) from the moment the
// level starts loading (main.js), and what's left for the page (a model put together, a picture painted) is done a little at a time.
//   gunsAhead(first): all of it, these guns first; asked again, it's the same work, not more
//   firstGuns(): the pistol everyone starts with and the one the shop opens on
//   gunReady(id): a promise, kept once newGun(id) is next to nothing (sndkit.js gunHere: is it now?)
// No back room, or FOOD WEAPONS on (those are made on the page): one gun at a time here, with a breath between them.
import * as backroom from './backroom.js';
import { GUNS, FREE_GUN, gunModel, gunHere, gunArtHere, gunArtSteps, foodGuns } from './sndkit.js';
import { hasGeos, hasWpn, putGeos, putArt, wpnGeos, wpnRound } from './weapons/asset.js';
import { unpackShape } from './foods.js';

export const ART_W = 288, ART_H = 102;      // (a card's picture: sndui.js openPicker)
export const aheadStats = { back: 0, here: 0, worst: 0 };
const asked = new Map(), breath = (ms = 30) => new Promise(r => setTimeout(r, ms));
let line = Promise.resolve();
const timed = (f) => { const t = performance.now(); f(); aheadStats.worst = Math.max(aheadStats.worst, performance.now() - t); };
const here = (f) => (line = line.then(() => breath()).then(() => { aheadStats.here++; timed(f); }).catch((e) => console.warn('guns ahead', e)));      // (on the page: one thing at a time)
async function level(id, q) {
  if (hasGeos(id, q)) return;
  if (backroom.usable()) try { const m = await backroom.ask('gun', { id, q }); if (hasGeos(id, q)) return; const g = { tris: m.tris, mats: m.mats }; for (const k of ['body', 'mag', 'act', 'spin']) g[k] = m.parts[k] ? unpackShape(m.parts[k]) : null; putGeos(id, q, g); aheadStats.back++; return; } catch (e) {}
  await here(() => wpnGeos(id, q));
}
export function gunReady(id) {
  const k = (foodGuns() ? 'f:' : 'r:') + id; let p = asked.get(k); if (p) return p;
  p = (async () => { if (gunHere(id)) return; if (!foodGuns() && hasWpn(id)) await level(id, 0); else await here(() => gunModel(id)); })(); asked.set(k, p); return p;
}
// (a card's picture, painted a few triangles at a time)
async function picture(id) {
  if (gunArtHere(id, ART_W, ART_H)) return;
  if (!foodGuns() && hasWpn(id) && backroom.usable()) try { putArt(id, await backroom.ask('gunart', { id })); } catch (e) {}
  await breath(); const s = gunArtSteps(id, ART_W, ART_H); for (let done = false; !done;) { const t0 = performance.now(); timed(() => { do done = s.next().done; while (!done && performance.now() - t0 < 3); }); if (!done) await breath(16); }
}
const pics = new Map(); export function artReady(id) { const k = (foodGuns() ? 'f:' : 'r:') + id; let p = pics.get(k); if (!p) pics.set(k, p = picture(id).catch((e) => console.warn('gun picture', id, e))); return p; }
export const firstGuns = () => { let s = null; try { s = localStorage.getItem('rs_sd_gun'); } catch (e) {} return [FREE_GUN, GUNS.some(g => g.id === s) ? s : 'monstor']; };
export async function gunsAhead(first = []) {
  backroom.open();
  const ids = [...new Set([...first.filter(id => GUNS.some(g => g.id === id)), ...GUNS.map(g => g.id)])], real = (id) => !foodGuns() && hasWpn(id);
  await Promise.all(ids.map(gunReady)); await Promise.all(ids.map(artReady));
  for (const id of ids) if (real(id)) { await level(id, 1); await level(id, 2); }
  for (const id of ids) if (real(id)) { await breath(16); wpnRound(id); }
}
