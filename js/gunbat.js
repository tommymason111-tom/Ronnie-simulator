// THE PING PONG BAT: GUN GAME's last gun (js/gungame.js), and what anybody can give somebody a whack with on the way there.
// Hand to hand, out of the pub's own table tennis: a big one, a chunky handle, red one side and black the other. Made like the
// guns (js/weapons: the same material, so nothing new to build), but on none of their lists: it's not in Search & Destroy's
// shop, it has no camos, and its place on the network (`i`) is the one after the last gun's. sndkit.js gunAt(i) finds it.
import { WPN } from './weapons/guns.js';
import { GUN, GUNS } from './sndkit.js';
import { BAKED } from './weapons/baked.js';

const FACE = [0, Math.PI / 2, 0];      // (an outline drawn across the bat (x, y), as thick as it is along z: its faces look forward and back)
// (the blade: a little taller than it's wide, cut off flat where the handle starts)
const blade = (r, y0, cut, n) => { const cy = y0 + 0.084, pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; pts.push([Math.cos(a) * r, Math.max(cut, cy + Math.sin(a) * r * 1.06), 0]); } return pts; };
function bat(k) {
  k.part('body'); const n = k.segs(44);
  k.ext(blade(0.082, 0.02, 0.0225, n), 0.0066, { rot: FACE, s: 'woodLt', c: 0xc79a5e, b: 0.001, rr: 0 });
  k.ext(blade(0.0805, 0.02, 0.042, n), 0.0024, { rot: FACE, at: [0, 0, 0.0043], s: 'red', c: 0xd3231c, r: 0.62, b: 0.0006, rr: 0 });
  k.ext(blade(0.0805, 0.02, 0.042, n), 0.0024, { rot: FACE, at: [0, 0, -0.0043], s: 'rubberSm', c: 0x17171b, b: 0.0006, rr: 0 });
  // the handle: flared at the end, a stripe down it, a white band where it meets the blade
  k.ext([[-0.0125, 0.046, 0.002], [0.0125, 0.046, 0.002], [0.0142, 0, 0.01], [0.0155, -0.05, 0.02], [0.0185, -0.083, 0.005], [-0.0185, -0.083, 0.005], [-0.0155, -0.05, 0.02], [-0.0142, 0, 0.01]], 0.0265,
    { rot: FACE, s: 'wood', c: 0x7a4a26, b: 0.0075, rr: 0.002 });
  k.fine(k => k.ext([[-0.0042, 0.03], [0.0042, 0.03], [0.0056, -0.079], [-0.0056, -0.079]], 0.0271, { rot: FACE, s: 'red', c: 0xc0221c, b: 0.0006, rr: 0.0005 }), 1);
  k.ext([[-0.0147, 0.0405, 0.001], [0.0147, 0.0405, 0.001], [0.0147, 0.0465, 0.001], [-0.0147, 0.0465, 0.001]], 0.0275, { rot: FACE, s: 'white', b: 0.003, rr: 0.0005 });
}
const ENTRY = { name: 'PING PONG BAT', hold: 'one', wear: 0.35, build: bat,
  pts: { muzzle: [0, 0.104, -0.012], eject: [0, 0.1, 0], sight: [0, 0.075, 0.0], fore: [-0.02, -0.03, 0.01], magAt: [0, -0.04, 0], magDir: [0, -1, 0], actK: 'none', actLen: 0 },
  nodes: { grip_R: { p: [0, -0.028, 0], rx: 0, w: 0.031, d: 0.0265, h: 0.09, angle: 0 }, grip_L: { p: [-0.02, -0.03, 0.01], rx: 0, kind: 'cup', w: 0.03, d: 0.0265 }, sight: { optic: 'iron' }, stock: null },
  fx: { flash: 0, kind: 'bow', smoke: 0 } };
export const BAT = { id: 'bat', hand: true, i: GUNS.length, type: 'HAND TO HAND', name: 'PING PONG BAT', icon: '\uE0B5', kind: 'PING PONG BAT', slot: 'P', cost: 0, kill: 0, col: '#ff5a3d', tr: 0xffffff, splat: 0xe53935,
  dmg: 160, pellets: 1, fall: [3, 4, 1], rate: 0.62, modes: ['semi'], mag: 1, reserve: 0, reload: 1, rtype: 'mag',
  spread: 0, ads: 0, bloom: 0, bloomMax: 0, kick: 0, kickY: 0, range: 2.2, eff: 2.3, hs: 1, limb: 1, pen: 0, move: 1.16, adsMove: 1, zoom: 1, draw: 0.3, sfx: 'whoosh', line: 'Straight in the face. Tock.' };
BAKED.bat = 1;      // (rebuilt like the guns: tools/weapons/make/bat.py, assets/weapons/bat_0.gun and _1; what's above is what a ping pong table's own is made from, and what's shown till the file's here)
if (!WPN.bat) Object.defineProperty(WPN, 'bat', { value: ENTRY, enumerable: false });      // (not one of the guns when they're gone through)
if (!GUN.bat) Object.defineProperty(GUN, 'bat', { value: BAT, enumerable: false });
