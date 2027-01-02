// THE OYSTERFLEET'S OUTSIDE, ITS MATERIALS (2027-01-02, the owner: "textures need to be updated to be more realistic and match the pictures also all around the pub"): the brick, the black boards, the roof
// tiles, the porch's old red brick, the yard's concrete and the tarmac, each with its relief. Made beforehand by tools/fleet/textures.py (assets/fleet, CREDITS.md there), asked for as soon as the pub's being
// built. What a picture covers is in metres here, so a wall's own measure (1.2 m to a turn of the picture, as ever: oysterShell.js) comes out at the real size.
import * as THREE from './three.js';
import { late, breath } from '../breath.js';
const SIZE = { brick: [2.25, 2.4], boards: [2.4, 1.2], tiles: [1.85, 1.84], porch: [1.35, 1.05], concrete: [2, 2], tarmac: [2, 2] };
// how far up each picture's moved so its courses fall where the real ones do (metres)
const UP = { boards: 0.05 };
// how strongly each takes the light: the game's own film look crushes the darks and warms the reds, so these are set against the owner's pictures, seen through it (red, green, blue, in light not in paint)
const LIT = { boards: [2.38, 2.22, 2.0], brick: [1.64, 1.7, 1.72], tiles: [1.85, 2.38, 2.62], porch: [1.6, 1.8, 1.9], concrete: [1.52, 1.4, 1.29], tarmac: [1.95, 1.72, 1.48] };
export const lit = (mat, map, tint) => { const q = map && map.userData.lit; if (q) { const c = new THREE.Color(tint ?? 0xffffff); mat.color.setRGB(c.r * q[0], c.g * q[1], c.b * q[2]); } return mat; };
const get = async (n) => { const r = await fetch(new URL('../../assets/fleet/' + n + '.webp', import.meta.url)); if (!r.ok) throw new Error(n + ' ' + r.status); return r.blob(); }, NAMES = Object.keys(SIZE).flatMap(n => [n, n + '_n']);
let asked = null; export const askFleetLook = () => asked || (asked = Promise.all(NAMES.map(get)).catch(() => { asked = null; return null; }));
// the pictures, unpacked one at a time. (null where they couldn't be had: whoever asked draws its own, as it used to)
let made = null; export const fleetLook = () => made || (made = open()); export const dropFleetLook = () => { made = asked = null; };
async function open() {
  const B = await askFleetLook(); asked = null; if (!B) { made = null; return null; } const out = {};
  for (let i = 0; i < NAMES.length; i += 2) { const n = NAMES[i], t = [];
    for (const b of [B[i], B[i + 1]]) { const im = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), x = new THREE.Texture(im); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 8; x.repeat.set(1.2 / SIZE[n][0], 1.2 / SIZE[n][1]); x.offset.y = (UP[n] || 0) / SIZE[n][1]; x.needsUpdate = true; t.push(x); if (late()) await breath(); }
    t[0].colorSpace = THREE.SRGBColorSpace; t[0].userData.nrm = t[1]; t[0].userData.fleet = n; t[0].userData.lit = LIT[n]; out[n] = t[0]; }
  return out;
}
