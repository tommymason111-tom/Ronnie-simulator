// EACH PERSON'S FILES (assets/squad): <name>_rig.glb their model, .glbz the same model zipped up, .hands and .prep what's worked out about them
// beforehand (js/handdata.js, js/bodyprep.js). They're asked for by what's in them (window.SQUAD_V, written into index.html by tools/stamp.py): a new
// one's fetched as soon as there is one, and nobody downloads fifty megabytes of people again because the game's version went up.
import { pull } from './downloads.js';
import { gz, readHands } from './handdata.js';
export { pull };
export const stampOf = (url, ext) => { const n = url.split('?')[0].split('/').pop().replace(/\.glb$/, '.' + ext), v = window.SQUAD_V && window.SQUAD_V[n]; return v ? '?h=' + v : ''; };
// (a model's zipped copy: fetched instead of it, 40% less to download, the same to the last byte. '' if it hasn't one)
export const zipOf = (url) => { const v = stampOf(url, 'glbz'); return v ? url.split('?')[0].replace(/\.glb$/, '.glbz') + v : ''; };
// A model's finished hands (js/handdata.js), fetched with it, or null (none, old, or this browser can't unzip). (handdata.js's own fetchHands, by the game's
// version instead, was what the game used: this one's here so that file, which every hands file is marked with, needn't change)
export async function fetchHands(url, first = false) {
  try { if (typeof DecompressionStream === 'undefined' || !/_rig\.glb(\?|$)/.test(url)) return null;
    return readHands(await gz(new Uint8Array(await pull(url.split('?')[0].replace(/\.glb$/, '.hands') + stampOf(url, 'hands'), { first })), true)); }
  catch (e) { return null; }
}
