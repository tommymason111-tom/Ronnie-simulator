// EACH PERSON'S FILES (assets/squad): <name>_rig.glb their model, .glbz the same model zipped up, .hands and .prep what's worked out about them
// beforehand (js/handdata.js, js/bodyprep.js). They're asked for by what's in them (window.SQUAD_V, written into index.html by tools/stamp.py): a new
// one's fetched as soon as there is one, and nobody downloads fifty megabytes of people again because the game's version went up.
import { pull } from './downloads.js';
export { pull };
export const stampOf = (url, ext) => { const n = url.split('?')[0].split('/').pop().replace(/\.glb$/, '.' + ext), v = window.SQUAD_V && window.SQUAD_V[n]; return v ? '?h=' + v : ''; };
// (a model's zipped copy: fetched instead of it, 40% less to download, the same to the last byte. '' if it hasn't one)
export const zipOf = (url) => { const v = stampOf(url, 'glbz'); return v ? url.split('?')[0].replace(/\.glb$/, '.glbz') + v : ''; };
