// SEARCH AND DESTROY: the kit. The guns (stats, their 3D models in working parts, the hands that hold them, their
// pictures for the shop), the pick-ups (the ammo box and the health kit), the bomb (THE BOMB), the A and B
// site markers and their props, the effects' little pictures, and where everything is on each of the three big maps.
// The game itself is in snd.js (the gun handling in sndguns.js, the effects in sndfx.js, the screens in sndui.js).
// Every model is the game's own coloured pieces merged into meshes with vertex colours (the furniture's materials), so
// nothing here needs a new shader. A gun is a few meshes (its body, the magazine, the moving part, spinning barrels) so
// the reloads can take it apart.
import * as THREE from 'three';
import { part, merge, vcLambert, vcPhong, box, cyl, sph } from './geo.js';
import { REAL, grenadeParts } from './sndreal.js';
import { isBaked, skinOf, dress, packReady, hasWpn, wpnModel, wpnGeos, wpnArt, hasGeos, addNodes, lodWatch, HOLD, weaponPreview } from './weapons/asset.js';
import { wpnMaterial } from './weapons/mat.js';
import { bakedBody, before, pack } from './weapons/baked.js';
import { CAMO, wearCamo, myCamo, camoSwatch } from './camos.js';      // (the patterns on them)
import { itemGeo, BOMB_PTS } from './weapons/items.js';      // (THE BOMB and the laptop: made like the guns)

// ------------------------------------------------------------------ the guns
// everyone's health: 150 (a fight's several hits: a rifle takes six to the body, or three to the head; a sniper two
// to the body, one to the head)
export const HP = 150;
// slot: P (primary) or S (sidearm). cost: £ in the shop, kill: £ for a kill with it.
// dmg: a hit's damage (a shotgun's per pellet) at close range; fall: [from m, to m, what's left]: it tails off between.
// rate: seconds between shots; modes: fire modes (the first is the one it starts on); burst: shots in a burst.
// mag/reserve: rounds; reload: seconds; rtype: how it reloads (mag: out and in, shell: one at a time, bolt: mag and the
// bolt, cyl: the revolver's cylinder and a speedloader, box: the gatling's drum); cycle: a pump or bolt between shots.
// spread: radians of wobble from the hip, ads: aimed; bloom: added per shot (up to bloomMax), settling as it rests.
// kick: how far each shot throws the aim up (radians), kickY: sideways; pat: the spray's shape, shot by shot.
// hs / limb: headshot and leg multipliers. pen: through walls (0 never, 1 thin ones, 2 most). move / adsMove: walking
// speed with it out / aimed. zoom: the view when aimed (scope: the sniper's scope). draw: seconds to get it out.
const PAT_AR = [[0, 1], [0.1, 1], [-0.1, 1.1], [0.2, 1], [0.35, 0.9], [0.2, 0.8], [-0.2, 0.7], [-0.45, 0.6], [-0.6, 0.5], [-0.3, 0.4], [0.2, 0.4], [0.5, 0.4]];
const PAT_SMG = [[0, 1], [0.15, 0.9], [-0.15, 0.9], [0.3, 0.7], [-0.3, 0.6], [0.4, 0.5], [-0.4, 0.5], [0.2, 0.4]];
const PAT_LMG = [[0, 1.2], [0.1, 1], [0.2, 0.8], [0.3, 0.6], [0.15, 0.4], [-0.15, 0.4], [-0.3, 0.4], [-0.15, 0.3], [0.15, 0.3]];
export const GUNS = [
  { id: 'ketchup', type: 'PISTOL', name: 'KETCHUP BLASTER', icon: '\uE03C', kind: 'PISTOL', slot: 'S', cost: 0, kill: 300, col: '#e53935', tr: 0xff3030, splat: 0xc62828,
    dmg: 26, pellets: 1, fall: [12, 36, 0.6], rate: 0.16, modes: ['semi'], mag: 12, reserve: 48, reload: 1.4, rtype: 'mag',
    spread: 0.014, ads: 0.0045, bloom: 0.012, bloomMax: 0.04, kick: 0.014, kickY: 0.006, range: 45, hs: 2.8, limb: 0.75, pen: 1, move: 1.08, adsMove: 0.8, zoom: 0.85, draw: 0.35, sfx: 'sd_pistol', line: 'Squirty. Reliable. Free. Gets everywhere.' },
  { id: 'brown', type: 'SMG', name: 'BROWN SAUCE BURST', icon: '\uE059', kind: 'MACHINE PISTOL', slot: 'P', cost: 400, kill: 300, col: '#8d4b26', tr: 0xb5652e, splat: 0x5a2a14,
    dmg: 19, pellets: 1, fall: [10, 30, 0.55], rate: 0.065, burst: 3, burstGap: 0.3, modes: ['burst', 'semi'], mag: 18, reserve: 54, reload: 1.6, rtype: 'mag',
    spread: 0.02, ads: 0.008, bloom: 0.008, bloomMax: 0.05, kick: 0.011, kickY: 0.008, range: 38, hs: 2.4, limb: 0.75, pen: 0, move: 1.08, adsMove: 0.8, zoom: 0.85, draw: 0.35, sfx: 'sd_mpistol', line: 'Three squirts a pull. Goes on everything.' },
  { id: 'mustard', type: 'PISTOL', name: 'MUSTARD MAGNUM', icon: '\uE034', kind: 'REVOLVER', slot: 'S', cost: 700, kill: 300, col: '#ffc400', tr: 0xffd21a, splat: 0xe0a800,
    dmg: 52, pellets: 1, fall: [16, 48, 0.65], rate: 0.48, modes: ['semi'], mag: 6, reserve: 24, reload: 2.4, rtype: 'cyl',
    spread: 0.02, ads: 0.003, bloom: 0.05, bloomMax: 0.07, kick: 0.07, kickY: 0.012, range: 55, hs: 2.8, limb: 0.8, pen: 2, move: 1.07, adsMove: 0.75, zoom: 0.8, draw: 0.45, sfx: 'sd_magnum', line: 'English mustard. Clears your sinuses and the room.' },
  { id: 'cheese', type: 'SMG', name: 'SQUIRTY CHEESE SMG', icon: '\uE041', kind: 'SMG', slot: 'P', cost: 1200, kill: 600, col: '#ffc107', tr: 0xffd84a, splat: 0xffb300,
    dmg: 17, pellets: 1, fall: [8, 26, 0.55], rate: 0.068, modes: ['auto', 'semi'], mag: 30, reserve: 120, reload: 1.9, rtype: 'mag', pat: PAT_SMG,
    spread: 0.03, ads: 0.014, bloom: 0.005, bloomMax: 0.045, kick: 0.008, kickY: 0.006, range: 30, hs: 2.1, limb: 0.8, pen: 0, move: 1.04, adsMove: 0.85, zoom: 0.8, draw: 0.4, sfx: 'sd_smg', line: 'Processed cheese at 900 rounds a minute.' },
  { id: 'beans', type: 'CLOSE RANGE', name: 'BAKED BEAN SHOTGUN', icon: '\uE03C', kind: 'SHOTGUN', slot: 'P', cost: 1100, kill: 600, col: '#ff7a1a', tr: 0xff8a2a, splat: 0xd9541e,
    dmg: 14, pellets: 9, fall: [4, 15, 0.25], rate: 0.85, cycle: 0.55, modes: ['pump'], mag: 6, reserve: 24, reload: 0.45, rtype: 'shell',
    spread: 0.085, ads: 0.065, bloom: 0, bloomMax: 0, kick: 0.06, kickY: 0.015, range: 18, hs: 1.6, limb: 0.8, pen: 0, move: 0.92, adsMove: 0.8, zoom: 0.85, draw: 0.5, sfx: 'sd_shotgun', line: 'Nine beans a pop, loaded one tin at a time.' },
  { id: 'monstor', type: 'RIFLE', name: 'MONSTER AR', icon: '\uE03F', kind: 'RIFLE', slot: 'P', cost: 2500, kill: 300, col: '#7cff3a', tr: 0x9cff6a, splat: 0x5fd12a,
    dmg: 26, pellets: 1, fall: [22, 60, 0.7], rate: 0.1, burst: 3, burstGap: 0.28, modes: ['auto', 'burst', 'semi'], mag: 30, reserve: 90, reload: 2.3, rtype: 'mag', pat: PAT_AR,
    spread: 0.024, ads: 0.0035, bloom: 0.006, bloomMax: 0.05, kick: 0.011, kickY: 0.008, range: 70, hs: 2.9, limb: 0.8, pen: 1, move: 0.96, adsMove: 0.7, zoom: 0.72, draw: 0.55, sfx: 'sd_rifle', line: 'Loaded with Mango Loco. Does everything well.' },
  { id: 'baguette', type: 'RIFLE', name: 'BAGUETTE BATTLE RIFLE', icon: '\uE03B', kind: 'MARKSMAN', slot: 'P', cost: 2300, kill: 300, col: '#d9a35b', tr: 0xffe0a0, splat: 0xc8913a,
    dmg: 47, pellets: 1, fall: [30, 75, 0.75], rate: 0.27, modes: ['semi'], mag: 15, reserve: 45, reload: 2.6, rtype: 'mag',
    spread: 0.035, ads: 0.0015, bloom: 0.03, bloomMax: 0.06, kick: 0.035, kickY: 0.01, range: 85, hs: 2.7, limb: 0.85, pen: 2, move: 0.93, adsMove: 0.65, zoom: 0.55, draw: 0.6, sfx: 'sd_dmr', line: 'Stale, so it\'s rock hard. Gets through walls.' },
  { id: 'sausage', type: 'SNIPER', name: 'SAUSAGE SNIPER', icon: '\uE034', kind: 'SNIPER', slot: 'P', cost: 4000, kill: 150, col: '#b5651d', tr: 0xffe070, splat: 0x9a5a3a,
    dmg: 105, pellets: 1, fall: [60, 130, 0.85], rate: 1.3, cycle: 1.0, modes: ['bolt'], mag: 5, reserve: 20, reload: 3.0, rtype: 'bolt',
    spread: 0.085, ads: 0.0006, bloom: 0, bloomMax: 0, kick: 0.09, kickY: 0.01, range: 130, hs: 2, limb: 0.8, pen: 2, move: 0.85, adsMove: 0.5, zoom: 0.28, scope: true, draw: 0.75, sfx: 'sd_sniper', line: 'One banger, one kill. Aim it and scope it in.' },
  { id: 'gravy', type: 'HEAVY', name: 'GRAVY GATLING', icon: '\uE035', kind: 'LMG', slot: 'P', cost: 4500, kill: 300, col: '#8d5a32', tr: 0xc88040, splat: 0x6d3b1f,
    dmg: 19, pellets: 1, fall: [15, 40, 0.6], rate: 0.065, spin: 0.45, modes: ['auto'], mag: 100, reserve: 100, reload: 4.2, rtype: 'box', pat: PAT_LMG,
    spread: 0.045, ads: 0.022, bloom: 0.003, bloomMax: 0.04, kick: 0.006, kickY: 0.006, range: 45, hs: 1.9, limb: 0.8, pen: 2, move: 0.74, adsMove: 0.5, zoom: 0.8, draw: 0.9, sfx: 'sd_lmg', line: 'Sunday dinner at 900 rounds a minute. Heavy.' },
  // the three odd ones: a scotch egg launcher (it lobs them; they go off where they land, round corners no), a hot sauce
  // flamer (a short spray that keeps hurting), a chip fork crossbow (a slow chip on an arc that sticks in things)
  { id: 'scotch', type: 'HEAVY', name: 'SCOTCH EGG LAUNCHER', icon: '\uE042', kind: 'LAUNCHER', slot: 'P', cost: 3800, kill: 300, col: '#c87a2a', tr: 0xffb060, splat: 0x8a5a2e,
    dmg: 60, pellets: 1, fall: [60, 61, 1], rate: 0.85, modes: ['semi'], mag: 4, reserve: 8, reload: 3.0, rtype: 'cyl',
    proj: { speed: 20, grav: 9.8, blast: 'nade', size: 0.055 },
    spread: 0.03, ads: 0.01, bloom: 0, bloomMax: 0, kick: 0.07, kickY: 0.01, range: 60, hs: 1, limb: 1, pen: 0, move: 0.82, adsMove: 0.6, zoom: 0.8, draw: 0.8, sfx: 'sd_egg', line: 'Lobs a scotch egg. It goes off where it lands.' },
  // the RPG: one rocket in the tube, two spare. Nearly flat, fast; where it lands it goes off (BLAST.rocket, below)
  { id: 'rpg', type: 'HEAVY', name: 'ROCKET PROPELLED GRAVY', icon: '\uE042', kind: 'LAUNCHER', slot: 'P', cost: 5200, kill: 300, col: '#8a8f3a', tr: 0xffa040, splat: 0x6d3b1f,
    dmg: 50, pellets: 1, fall: [60, 61, 1], rate: 1.6, modes: ['semi'], mag: 1, reserve: 2, reload: 4.2, rtype: 'shell',
    proj: { speed: 32, grav: 2.5, blast: 'rocket', size: 0.06, rocket: true },
    spread: 0.015, ads: 0.004, bloom: 0, bloomMax: 0, kick: 0.12, kickY: 0.03, range: 80, hs: 1, limb: 1, pen: 0, move: 0.72, adsMove: 0.5, zoom: 0.7, draw: 1.0, sfx: 'sd_rpg', line: 'One rocket of pure gravy. Big boom, slow reload.' },
  { id: 'flamer', type: 'CLOSE RANGE', name: 'HOT SAUCE FLAMER', icon: '\uE03D', kind: 'FLAMER', slot: 'P', cost: 2800, kill: 300, col: '#e53935', tr: 0xff6a1a, splat: 0xb71c1c,
    dmg: 8, pellets: 1, fall: [3, 9, 0.4], rate: 0.08, modes: ['auto'], mag: 60, reserve: 120, reload: 2.8, rtype: 'mag', flame: true,
    spread: 0.11, ads: 0.08, bloom: 0, bloomMax: 0, kick: 0.002, kickY: 0.002, range: 9, hs: 1.3, limb: 1, pen: 0, move: 0.85, adsMove: 0.7, zoom: 0.9, draw: 0.7, sfx: 'sd_flame', line: 'Extra extra hot. Very close range only.' },
  { id: 'xbow', type: 'SNIPER', name: 'CHIP FORK CROSSBOW', icon: '\uE014', kind: 'CROSSBOW', slot: 'P', cost: 3000, kill: 300, col: '#ffd54f', tr: 0xffe082, splat: 0xd4a017,
    dmg: 80, pellets: 1, fall: [80, 81, 1], rate: 1.0, modes: ['semi'], mag: 1, reserve: 14, reload: 1.3, rtype: 'shell',
    proj: { speed: 60, grav: 4, size: 0.02, bolt: true },
    spread: 0.04, ads: 0.0015, bloom: 0, bloomMax: 0, kick: 0.03, kickY: 0.005, range: 90, hs: 2.2, limb: 0.8, pen: 0, move: 0.9, adsMove: 0.6, zoom: 0.5, draw: 0.6, sfx: 'sd_xbow', line: 'Fires a chip on a fork. Silent, slow, deadly.' },
];
// (no prototype: a name off the network like 'constructor' is never mistaken for a gun)
export const GUN = Object.assign(Object.create(null), Object.fromEntries(GUNS.map((g, i) => [g.id, Object.assign(g, { i })])));
for (const G of GUNS) G.cost = 0;      // (every gun's free: pick any of them, every round)
export const PRIMARIES = GUNS.filter(g => g.slot === 'P'), SIDEARMS = GUNS.filter(g => g.slot === 'S');
export const FREE_GUN = 'ketchup';
// damage left at a distance (1 close up, tailing off to fall[2])
// how far each type of gun really works: past it, the damage drops right off (only a sniper's good across the map)
export const EFF_RANGE = { PISTOL: 25, SMG: 30, 'CLOSE RANGE': 12, RIFLE: 45, HEAVY: 35, SNIPER: Infinity };
export const effRange = (G) => G.eff ?? EFF_RANGE[G.type] ?? 40;
// a gun by its place on the network (GUN GAME's bat is the one after the last: js/gunbat.js)
export const gunAt = (i) => GUNS[Number(i)] || (Number(i) === GUNS.length ? GUN.bat : undefined);
export const falloff = (G, d) => { const [a, b, k] = G.fall || [G.range * 0.5, G.range, 0.5], base = d <= a ? 1 : d >= b ? k : 1 - (1 - k) * (d - a) / (b - a), R = effRange(G); return d <= R ? base : base * Math.max(0.04, 1 - (d - R) / (R * 0.5)); };
// the most a hit can do (the host's sanity check): every pellet in the head (what goes off isn't a hit: sndblast.js)
export const maxHit = (G) => G.dmg * G.pellets * Math.max(G.hs, 1) + 1;
// WHAT GOES OFF (js/sndblast.js does the rest): THE BOMB, a rocket, a grenade (and anything thrown that goes off: a gun's
// proj.blast names its kind). kill: inside this many metres of it, it's a kill, whatever your health. r: nothing past
// this. dmg: what it does just outside the kill radius, tailing off (pow) to nothing at r. s: how big it looks; fire,
// smoke, dust, debris, sparks, embers, marks: how many of each; shake: the screen's shake right by it; near: how far off
// you feel it (the shake, the light, your ears); light: how bright the level's light flares; lum: how bright its own
// light on the walls round it is; snd, vol: its bang. thru: inside this, no wall saves you either (THE BOMB's: as it
// always was)
export const BLAST = Object.assign(Object.create(null), {
  nade:   { kill: 1.8, r: 5.5, dmg: 110, pow: 1.4, s: 1,    fire: 12, smoke: 12, dust: 10, debris: 16, sparks: 45,  embers: 10, marks: 3,  shake: 0.9, near: 16, light: 0.8, lum: 45,  snd: 'sd_eggboom', vol: 1.3 },
  rocket: { kill: 2.6, r: 7.5, dmg: 130, pow: 1.3, s: 1.7,  fire: 16, smoke: 16, dust: 14, debris: 22, sparks: 60,  embers: 14, marks: 4,  shake: 1.2, near: 20, light: 1.1, lum: 70,  snd: 'sd_rpgboom', vol: 1.4 },
  bomb:   { kill: 10,  r: 22,  dmg: 140, pow: 1.2, thru: 8, s: 4.2,  fire: 38, smoke: 40, dust: 30, debris: 46, sparks: 130, embers: 40, marks: 10, shake: 2.2, near: 45, light: 1.8, lum: 420, snd: 'sd_boom',    vol: 1.6 },
});
// what goes off when a gun's round lands (null: nothing does: the crossbow's bolt sticks in things)
export const blastKind = (G) => { const P = G && G.proj; return !P || P.bolt ? null : P.blast && BLAST[P.blast] ? P.blast : P.rocket ? 'rocket' : 'nade'; };
// what a blast does to someone d metres from it (Infinity: a kill)
export const blastDmg = (B, d) => d <= B.kill ? Infinity : d >= B.r ? 0 : Math.max(1, Math.round(B.dmg * Math.pow(1 - (d - B.kill) / (B.r - B.kill), B.pow)));
export const money = (n) => '£' + Math.round(n).toLocaleString('en-GB');
// how a gun rates in the shop (0..1 bars)
export function gunBars(g) {
  const dps = g.dmg * g.pellets / g.rate;
  return [['DAMAGE', Math.min(1, g.dmg * g.pellets / 110)], ['FIRE RATE', Math.min(1, 0.065 / g.rate)], ['RANGE', Math.min(1, (g.fall ? g.fall[1] : g.range) / 120)], ['CONTROL', Math.max(0.08, Math.min(1, 1 - g.kick * 9 - g.spread * 4))], ['MOBILITY', Math.min(1, (g.move - 0.7) / 0.45)], ['DPS', Math.min(1, dps / 320)]];
}

// ------------------------------------------------------------------ the pick-ups
// only two (the owner's call, 2.31.377): the ammo box and the health kit (heal: health back)
export const PICKS = Object.assign(Object.create(null), {
  ammo:    { name: 'AMMO BOX', icon: '\uE076', col: 0xffd400, hex: '#f0b440', line: 'Full reserve for both guns', respawn: 30 },
  burger:  { name: 'BURGER', icon: '\uE000', col: 0x39ff14, hex: '#a8d08d', heal: 50, line: '+50 \uE028 (eating heals)', respawn: 30 },
});
export const PICK_KINDS = Object.keys(PICKS);
// nothing food anywhere in the mode: the health kit's name (its key, sent over the network, is still 'burger')
const PICK_REAL = { burger: ['HEALTH KIT', '\uE096', '+50 \uE028'] };
export const TEAMS = { R: { col: '#ff5a3d', hex: 0xff5a3d }, B: { col: '#3da5ff', hex: 0x3da5ff } };
const TEAM_NAMES = { R: ['RED TEAM', 'RED TEAM', '\uE056'], B: ['BLUE TEAM', 'BLUE TEAM', '\uE058'] };
// the words: the bomb's name (THE BOMB), what it does to you, the multi-kill calls, the kill verbs
export const SDW = {};
const SDW_REAL = { bomb: 'THE BOMB', boomBy: 'BLOWN UP', boomFx: '\uE064 BOOM!', multi: ['', '', '\uE062 DOUBLE KILL!', '\uE064 TRIPLE KILL!', '\uE065 QUAD KILL!', '\uE002 ACE!'], verb: { sausage: 'SNIPED', scotch: 'BLOWN UP', flamer: 'TORCHED', xbow: 'BOLTED' } };

// ------------------------------------------------------------------ the maps
// each map: where each team starts (att: the attackers, def: the defenders), the two bomb sites (x, z, radius) and how
// many a side it's made for (bots fill the teams up to that), all checked to be on the walkable floor and joined up
// (tests/snd.test.mjs walks every route)
export const MAPS = {
  // the pub: the attackers come from the car park out the front or the back of the restaurant (att2: the host picks one
  // each round; the two are about as far from the sites), the defenders from the far end of the beer garden; the sites
  // are where the pub meets the garden (everything funnels through the passage)
  pub:    { att: [9.65, -19.55], att2: [-28.15, 1.75], def: [0.05, 38.05], A: [3.95, 14.05, 2.0], B: [-5.95, 19.15, 2.4], team: 5, names: { A: 'THE PASSAGE', B: 'THE BEER GARDEN' }, spawnNames: { att: 'THE CAR PARK', att2: 'THE BACK OF THE RESTAURANT', def: 'THE BOTTOM OF THE GARDEN' } },
  // Lidl: the attackers come in the entrance, the defenders from the far corner of the shop floor, opposite it (by the
  // freezers; the owner, 2026-12-04: not the stock room / break room)
  shop:   { att: [12.78, 10.35], def: [-17.0, -12.6], A: [-4.02, 0.15, 2.4], B: [-6.12, -10.05, 2.4], team: 5, names: { A: 'THE MIDDLE AISLES', B: 'THE BACK AISLE' }, spawnNames: { att: 'THE ENTRANCE', def: 'THE FREEZERS' } },
  // Lewis's: the attackers come out of the living room, the defenders from the summer house at the bottom of the garden
  garden: { att: [-0.35, 9.15], def: [-3.65, -16.35], A: [0.15, -6.15, 2.2], B: [-3.05, -11.55, 2.6], team: 4, names: { A: 'THE PATIO', B: 'THE LAWN' }, spawnNames: { att: 'THE LIVING ROOM', def: 'THE SUMMER HOUSE' } },
};

// ------------------------------------------------------------------ building bits
const B = (ps, w, h, d, c, x, y, z, r, s) => ps.push(part(box(w, h, d), c, [x, y, z], r || [0, 0, 0], s || [1, 1, 1]));
const C = (ps, rt, rb, h, c, x, y, z, r, seg = 14) => ps.push(part(cyl(rt, rb, h, seg), c, [x, y, z], r || [0, 0, 0]));
const S = (ps, rad, c, x, y, z, scl, r) => ps.push(part(sph(rad, 12, 8), c, [x, y, z], r || [0, 0, 0], scl || [1, 1, 1]));
const X = [Math.PI / 2, 0, 0];      // (a cylinder turned to lie along the barrel: z)

// ---- the guns. Each is held at its grip (the origin), barrel pointing down -z, top up +y. Besides its pieces:
// muzzle (where the shot leaves), eject (where the empties fly out), sight (the point lined up with your eye when you
// aim), fore (where the other hand holds it), magAt / magDir (where the magazine is and which way it comes out), act
// (what the moving part does: slide, pump, bolt, charge, cyl), actLen (how far it goes)
const gunCache = {};
// THE GUNS ARE THE REAL-LOOKING ONES, always (the owner, 2026-12-23: the food guns, their shapes and their switch in Settings are
// out). The guns' ids are still the old food names: they're what's sent over the network and what the files are called
try { localStorage.removeItem('rs_foodguns'); } catch (e) {}      // (whoever had them on)
for (const G of GUNS) { const R = REAL[G.id]; if (R) Object.assign(G, { name: R.name, icon: R.icon, line: R.line, tr: 0xffe08a, splat: 0x2b2b2b }); }
for (const k in PICK_REAL) { const R = PICK_REAL[k]; Object.assign(PICKS[k], { name: R[0], icon: R[1], line: R[2] || PICKS[k].line }); }
for (const t of ['R', 'B']) { const [name, short, ico] = TEAM_NAMES[t]; Object.assign(TEAMS[t], { name, short, ico }); }
Object.assign(SDW, SDW_REAL);
// one gun's model: geometries for its parts and where things are on it (built once each)
export const gunCached = (id) => gunCache[id] || null;      // (made already, or nothing: js/gunshelf.js)
export function gunModel(id) { const k = before.on ? id + ' before' : id; return gunCache[k] || (gunCache[k] = wpnModel(hasWpn(id) ? id : FREE_GUN)); }      // (js/weapons: every gun has its own model)
// a gun as a thing in the world: a Group of its parts (named body, mag, act, spin) so it can be taken apart.
// Shiny (the Phong vertex-colour material the game already has)
// (a tighter, brighter highlight than the shared vcPhong: the same program, so no new shader)
// The parts are meshes named part_body, part_mag, part_act, part_spin (userData.parts); the named attachment nodes
// (grip_R, grip_L, hand_L, muzzle, eject, sight, mag, stock: js/weapons/asset.js) are Object3Ds on it (userData.nodes).
// The real guns are drawn in the weapons' own material (js/weapons/mat.js) and change their level of detail by distance
export function newGun(id, camo = null) {      // (camo: js/camos.js; none: its own finish)
  const m = gunModel(id), pk = isBaked(id) && !m.low ? pack(id, 0) || pack(id, 1) : null, g = new THREE.Group(); g.name = 'gun ' + id; if (pk) return rebuilt(id, m, pk, g, camo); const mat = wpnMaterial();
  const add = (k, geo) => { if (!geo) return null; const ms = new THREE.Mesh(geo, mat); ms.name = 'part_' + k; g.add(ms); return ms; };
  const body = add('body', m.geos.body);
  // (the parts that turn are built round their own middle so they turn on the spot)
  const mag = add('mag', m.geos.mag), act = add('act', m.geos.act), spin = add('spin', m.geos.spin);
  if (spin && m.spinAt) spin.position.copy(m.spinAt);
  const piv = act && (m.act === 'cyl' ? m.cylAt : m.act === 'bolt' ? m.actAt : null); if (piv) act.position.copy(piv);
  if (mag && m.hideMag) mag.visible = false;
  g.userData = { gun: id, muzzle: m.muzzle, eject: m.eject, sight: m.sight, fore: m.fore, model: m, parts: { body, mag, act, spin }, rest: { mag: mag ? mag.position.clone() : null, act: act ? act.position.clone() : null }, lod: 0 };
  g.userData.nodes = addNodes(g, m); if (body) lodWatch(g, body);
  if (camo) wearCamo(g, camo); return g;
}
// (a rebuilt gun, js/weapons/baked.js: one body whose small parts are its bones, and its magazine. What's pulled back, act, is a bone too)
function rebuilt(id, m, pk, g, camo) {
  const q = pk.tier ? 1 : 0, G = pk.geos[q], { mesh: body, bones } = bakedBody(pk, G.body, wpnMaterial(pk.skin)); body.name = 'part_body'; g.add(body); let mag = null; if (G.mag) { mag = new THREE.Mesh(G.mag, wpnMaterial(pk.skin)); mag.name = 'part_mag'; g.add(mag); }
  const act = bones.act || null; if (act) act.name = 'part_act';
  g.userData = { gun: id, muzzle: m.muzzle, eject: m.eject, sight: m.sight, fore: m.fore, model: m, parts: { body, mag, act, spin: null }, bones, rest: { mag: mag ? mag.position.clone() : null, act: act ? act.position.clone() : null }, lod: q };
  g.userData.nodes = addNodes(g, m); lodWatch(g, body); if (camo) wearCamo(g, camo); return g;
}
// FOR THE SHOP (and anything else that shows a gun off): gunPreview(id) is the gun's own model, centred on the origin
// ({ object, gun, size, radius, dispose }: js/weapons/asset.js weaponPreview); weaponInfo(id) is everything about it, read
// from GUNS (the stats with their units, and a 0..1 bar for each against the best gun at it) and its model (the real
// gun's name, how it's held, its size and triangles). Nothing here changes a gun
export const gunPreview = (id) => weaponPreview(id, (i) => newGun(i, myCamo(i)));
const hitDmg = (G) => blastKind(G) ? HP : G.dmg * (G.pellets || 1);      // (a rocket or a grenade on you: a kill)
const SPEC = [      // [key, label, unit, from a gun, bigger is better]
  ['dmg', 'DAMAGE', 'HP a hit', G => hitDmg(G), 1], ['rpm', 'FIRE RATE', 'rounds/min', G => Math.round(60 / G.rate), 1],
  ['dps', 'DAMAGE PER SECOND', 'HP/s', G => Math.round(hitDmg(G) / G.rate), 1], ['range', 'RANGE', 'm', G => G.range, 1],
  ['acc', 'ACCURACY (AIMED)', 'mrad wobble', G => +(G.ads * 1000).toFixed(1), 0], ['hip', 'ACCURACY (HIP)', 'mrad wobble', G => +(G.spread * 1000).toFixed(1), 0],
  ['kick', 'RECOIL', 'deg a shot', G => +(G.kick * 180 / Math.PI).toFixed(2), 0], ['mag', 'MAGAZINE', 'rounds', G => G.mag, 1],
  ['reload', 'RELOAD', 's', G => G.reload, 0], ['move', 'MOBILITY', 'x walking speed', G => G.move, 1], ['draw', 'DRAW', 's', G => G.draw, 0]];
export function weaponInfo(id) {
  const G = GUN[id]; if (!G) return null; const m = gunModel(id), W = hasWpn(id), g0 = W ? wpnGeos(id, 0) : null;
  const stats = SPEC.map(([key, label, unit, f, up]) => { const v = f(G), all = GUNS.map(f).filter(x => isFinite(x) && x > 0), lo = Math.min(...all), hi = Math.max(...all);
    return { key, label, value: v, unit, bar: hi > lo && v > 0 ? +(up ? v / hi : lo / v).toFixed(3) : 1 }; });
  const bb = m.geos.body.boundingBox || (m.geos.body.computeBoundingBox(), m.geos.body.boundingBox);
  return { id, name: G.name, kind: G.kind, type: G.type, icon: G.icon, slot: G.slot, cost: G.cost, killReward: G.kill, line: G.line, modes: G.modes.slice(), reserve: G.reserve,
    pellets: G.pellets || 1, falloff: { from: G.fall[0], to: G.fall[1], min: G.fall[2] }, headshot: G.hs, legs: G.limb, pen: ['none', 'thin walls', 'most walls'][G.pen || 0],
    scope: !!G.scope, zoom: G.zoom, stats, hold: m.hold, real: W, sizeMM: bb ? [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map(v => Math.round(v * 1000)) : null, tris: g0 ? g0.tris : null };
}
// the shop's picture of a real gun: its own model, side on (every triangle, nearest last, lit from above)
function modelArt(g, id, x, y, w, h) { const s = artSteps(g, id, x, y, w, h); while (!s.next().done); }
// (the same, some triangles at a time: gunsahead.js paints them all before the shop's first opened)
function* artSteps(g, id, x, y, w, h) {
  const T = wpnArt(id); if (!T.n) return; yield; const camo = artCamo(id);
  const { d, c, u0, u1, w0, w1 } = T, sc = Math.min((w - 8) / (u1 - u0), (h - 6) / (w1 - w0)), ox = x + (w - (u1 - u0) * sc) / 2 - u0 * sc, oy = y + (h - (w1 - w0) * sc) / 2 - w0 * sc;
  g.save(); g.lineWidth = 0.6; g.lineJoin = 'round';
  for (let i = 0, j = 0, k = 0; i < T.n; i++, j += 6, k += 3) { g.fillStyle = g.strokeStyle = `rgb(${c[k]},${c[k + 1]},${c[k + 2]})`; g.beginPath(); g.moveTo(ox + d[j] * sc, oy + d[j + 1] * sc); g.lineTo(ox + d[j + 2] * sc, oy + d[j + 3] * sc); g.lineTo(ox + d[j + 4] * sc, oy + d[j + 5] * sc); g.closePath(); g.fill(); g.stroke(); if (i % 150 === 149) yield; }
  g.restore(); if (!camo) return; yield;
  // (in a camo: the parts that wear it painted white, as they're lit, on a picture of their own with whatever's in front
  // of them rubbed out; the pattern laid through that, at its size on the gun)
  const C = document.createElement('canvas'), q = C.getContext('2d'); C.width = g.canvas.width; C.height = g.canvas.height; q.lineWidth = 0.6; q.lineJoin = 'round'; const plate = CAMO[camo].look.metal === 1 || camo === 'darkmatter';
  for (let i = 0, j = 0; i < T.n; i++, j += 6) { const on = T.on[i] === 2 || (T.on[i] && plate), v = T.lit[i]; q.globalCompositeOperation = on ? 'source-over' : 'destination-out'; q.fillStyle = q.strokeStyle = on ? `rgb(${v},${v},${v})` : '#000'; q.beginPath(); q.moveTo(ox + d[j] * sc, oy + d[j + 1] * sc); q.lineTo(ox + d[j + 2] * sc, oy + d[j + 3] * sc); q.lineTo(ox + d[j + 4] * sc, oy + d[j + 5] * sc); q.closePath(); q.fill(); q.stroke(); if (i % 150 === 149) yield; }
  const P = document.createElement('canvas'), p = P.getContext('2d'), S = camoSwatch(camo, id), k = 0.25 * sc / S.width; P.width = C.width; P.height = C.height; p.drawImage(C, 0, 0); p.globalCompositeOperation = 'multiply'; p.imageSmoothingQuality = 'high'; const tw = S.width * k, th = S.height * k; for (let X = (ox % tw) - tw; X < P.width; X += tw) for (let Y = (oy % th) - th; Y < P.height; Y += th) p.drawImage(S, X, Y, tw + 0.5, th + 0.5);
  p.globalCompositeOperation = 'destination-in'; p.drawImage(C, 0, 0); g.drawImage(P, 0, 0);
}
// a shotgun shell for the one-at-a-time reload (a red hull and its brass base)
let shellGeo = null;
export function beanShellGeo() { if (shellGeo) return shellGeo; const p = [];
  { C(p, 0.0105, 0.0105, 0.03, 0xc62828, 0, 0, -0.004, X, 10); C(p, 0.011, 0.011, 0.01, 0xc9a23a, 0, 0, 0.014, X, 10); C(p, 0.012, 0.012, 0.002, 0xc9a23a, 0, 0, 0.019, X, 10); }
  return (shellGeo = merge(p)); }
// the things the launcher and the crossbow fire: a scotch egg (breadcrumbs outside), a chip on a fork
let projG = {};
export function projGeo(kind) { const pk = kind; if (projG[pk]) return projG[pk]; const p = [];
  if (kind === 'rocket') { C(p, 0.03, 0.03, 0.2, 0xf4f2ea, 0, 0, 0.0, X, 12); C(p, 0.002, 0.034, 0.1, 0xd32f2f, 0, 0, -0.14, [-Math.PI / 2, 0, 0], 12); C(p, 0.022, 0.026, 0.04, 0x46441e, 0, 0, 0.11, X, 10); for (const [x, y] of [[0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]]) B(p, x ? 0.04 : 0.006, y ? 0.04 : 0.006, 0.05, 0x46441e, x, y, 0.1); }
  else if (kind === 'bolt') { C(p, 0.009, 0.009, 0.2, 0xffd54f, 0, 0, 0, X, 6); for (const sd of [-1, 0, 1]) C(p, 0.0015, 0.0015, 0.04, 0xa0a4aa, sd * 0.004, 0, -0.11, X, 4); }
  else grenadeParts(p);
  return (projG[pk] = merge(p)); }
// an empty: a little brass tube (tinted per gun: instanced)
export function casingGeo() { return cyl(0.006, 0.006, 0.022, 7).rotateX(Math.PI / 2); }

// ---- the hands that hold your gun on a phone or computer: a sleeve in your team's colour, a white cuff, your skin.
// Real sizes (the gun's drawn at real size too), the arm going back and down out of the bottom of the screen
const _qa = new THREE.Quaternion(), _ea = new THREE.Euler(), _ya = new THREE.Vector3(0, 1, 0);
function seg(p, a, b, r0, r1, c, n = 12) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); _qa.setFromUnitVectors(_ya, d.normalize()); _ea.setFromQuaternion(_qa);
  p.push(part(cyl(r1, r0, L, n), c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [_ea.x, _ea.y, _ea.z])); }
const handCache = {};
export function handGeos(skin, sleeve) {
  const key = skin + '|' + sleeve; if (handCache[key]) return handCache[key]; const CF = 0xf4f4f0, NL = 0xf6dccb;
  // the right hand round the grip: the back of the hand on the outside, four fingers wrapped round the front, the thumb
  // over the top on the far side; the left hand cupped under the front of the gun
  const right = () => { const p = [];
    B(p, 0.024, 0.08, 0.075, skin, 0.03, -0.035, 0.02, [0.25, 0, 0]); B(p, 0.03, 0.075, 0.03, skin, 0.0, -0.035, 0.05, [0.25, 0, 0]);
    for (let i = 0; i < 4; i++) { const y = -0.008 - i * 0.019; seg(p, [0.034, y, -0.012], [-0.022, y + 0.004, -0.024], 0.0095, 0.009, skin, 8); S(p, 0.0092, skin, -0.024, y + 0.004, -0.02); B(p, 0.004, 0.012, 0.01, NL, -0.03, y + 0.004, -0.024); }
    seg(p, [0.02, -0.01, 0.04], [-0.022, 0.008, -0.004], 0.011, 0.0095, skin, 8); S(p, 0.0098, skin, -0.024, 0.008, -0.006);      // the thumb
    seg(p, [0.022, -0.06, 0.05], [0.07, -0.17, 0.26], 0.03, 0.036, skin); seg(p, [0.06, -0.15, 0.22], [0.075, -0.18, 0.28], 0.04, 0.04, CF);
    seg(p, [0.07, -0.17, 0.26], [0.13, -0.3, 0.56], 0.045, 0.052, sleeve); S(p, 0.05, sleeve, 0.13, -0.3, 0.56);
    return merge(p); };
  const left = () => { const p = [];
    B(p, 0.075, 0.024, 0.08, skin, -0.004, -0.012, 0.0, [0, 0.15, 0.25]); for (let i = 0; i < 4; i++) { const z = -0.028 + i * 0.019; seg(p, [-0.03, -0.012, z], [0.034, 0.02, z], 0.009, 0.0085, skin, 8); S(p, 0.0088, skin, 0.036, 0.022, z); }
    seg(p, [-0.03, -0.005, 0.03], [-0.034, 0.03, -0.02], 0.011, 0.0095, skin, 8);
    seg(p, [-0.01, -0.025, 0.02], [-0.12, -0.15, 0.24], 0.03, 0.036, skin); seg(p, [-0.11, -0.14, 0.22], [-0.13, -0.16, 0.27], 0.04, 0.04, CF);
    seg(p, [-0.12, -0.15, 0.25], [-0.24, -0.29, 0.52], 0.045, 0.052, sleeve); S(p, 0.05, sleeve, -0.24, -0.29, 0.52);
    return merge(p); };
  return (handCache[key] = { r: right(), l: left() });
}

// ---- the pick-ups. Each one model, about the size of a shoebox, sat on a little plinth over a glowing ring
const PICK_BUILD = {
  ammo() { const p = [], OL = 0x4e5d2a, OD = 0x3a4620, YL = 0xffd400, GD = 0xd4a017, SV = 0x9aa0a6;
    B(p, 0.38, 0.2, 0.24, OL, 0, 0.1, 0); B(p, 0.4, 0.04, 0.26, OD, 0, 0.215, 0); B(p, 0.3, 0.035, 0.004, YL, 0, 0.12, 0.121); B(p, 0.3, 0.035, 0.004, YL, 0, 0.12, -0.121);
    for (const s of [-1, 1]) { B(p, 0.03, 0.03, 0.1, SV, s * 0.2, 0.15, 0); for (const z of [-1, 1]) B(p, 0.03, 0.21, 0.03, OD, s * 0.18, 0.105, z * 0.11); }
    for (let i = 0; i < 5; i++) { const x = -0.12 + i * 0.06; C(p, 0.014, 0.014, 0.09, GD, x, 0.28, 0, null, 10); C(p, 0.003, 0.014, 0.03, 0xb87333, x, 0.34, 0, null, 10); } return p; },
  // a first-aid kit: a red case with a white cross on every side, its handle and catches. The food
  // version is the game's own burger (FOOD_PICK)
  burger() { const p = [], RD = 0xd32f2f, R2 = 0x9a1c1c, WH = 0xfafafa, SV = 0xbfc4ca, w = 0.36, h = 0.2, d = 0.16, cy = h / 2 + 0.01, c = Math.min(h, d) * 0.6, t = c * 0.32;
    B(p, w, h, d, RD, 0, cy, 0); B(p, w + 0.01, 0.02, d + 0.01, R2, 0, h * 0.62, 0);      // the case, its lid line
    for (const s of [-1, 1]) { B(p, c, t, 0.006, WH, 0, cy, s * d / 2); B(p, t, c, 0.006, WH, 0, cy, s * d / 2); B(p, 0.006, t, c, WH, s * w / 2, cy, 0); B(p, 0.006, c, t, WH, s * w / 2, cy, 0);      // a white cross on every side
      B(p, 0.03, 0.02, 0.01, SV, s * w * 0.3, h * 0.62, d / 2 + 0.006); B(p, 0.025, 0.05, 0.03, R2, s * 0.07, h + 0.035, 0); }      // the catches, the handle's posts
    B(p, 0.17, 0.022, 0.03, R2, 0, h + 0.065, 0); for (const s of [-1, 1]) { B(p, c, 0.006, t, WH, s * w * 0.3, h + 0.012, 0); B(p, t, 0.006, c, WH, s * w * 0.3, h + 0.012, 0); } return p; },      // the handle, two crosses on the lid
};
// a pick-up's model: [geometry, material] pairs and how big to draw it
export function pickModel(kind) {
  const ps = (PICK_BUILD[kind] || PICK_BUILD.ammo)(); return { parts: [[merge(ps), vcLambert]], s: 1, lift: 0.05 };
}
// the little plinth every pick-up sits on: a crate lid on a short stack of pallet boards, hazard stripes round it
export function plinthGeo() {
  const p = [], WD = 0x9a6a3a, W2 = 0x7a4e26;      // (plain wood: no yellow hazard ring round it)
  C(p, 0.3, 0.33, 0.05, W2, 0, 0.025, 0, null, 8); C(p, 0.27, 0.3, 0.04, WD, 0, 0.07, 0, null, 8);
  return merge(p);
}

// ---- THE BOMB: a proper cartoon bomb, made like the guns (js/weapons/items.js: a cast-iron ball, the
// steel neck and its braided fuse, the strap and buckle, the timer box with its screen, keypad, lights, chilli label and
// wires; the weapon material, so in snd.js and sndguns.js it's itemMesh('bomb')). Its screen (the seconds left: a
// little picture of its own) and its blinking lights (their own bright bits) go where it says
export const BOMB_FACE = BOMB_PTS.face;
export function bombGeo() { return itemGeo('bomb'); }
// the box's two lights and the fuse's spark (drawn bright: their own little basic-material bits, over its own)
export function bombLightGeo() { const p = []; for (const L of BOMB_PTS.leds) S(p, 0.0058, 0xff2020, ...L); S(p, 0.0075, 0xffc400, ...BOMB_PTS.spark); return merge(p); }
// the timer's screen: the seconds left (redrawn each second), ARMED above it
export function bombFace() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.userData.live = true;
  const draw = (s) => { const g = cv.getContext('2d'); g.fillStyle = '#1a0000'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ff8f00'; g.font = '900 11px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ARMED', 64, 8);
    g.fillStyle = 'rgba(255,40,40,0.18)'; g.font = '900 40px monospace'; g.fillText('88:88', 64, 38);
    g.fillStyle = '#ff3030'; g.shadowColor = '#ff0000'; g.shadowBlur = 8; g.fillText(s, 64, 38); g.shadowBlur = 0; t.needsUpdate = true; };
  draw('--:--'); return { tex: t, draw };
}
// pliers for defusing it (in your hand, or by the bomb on someone else's game)
export function pliersGeo() {
  const p = [], RD = 0xd32f2f, MT = 0x9aa0a6;
  for (const s of [-1, 1]) { B(p, 0.016, 0.1, 0.014, RD, s * 0.012, -0.06, 0, [0, 0, s * 0.18]); B(p, 0.01, 0.06, 0.01, MT, -s * 0.004, 0.02, 0, [0, 0, -s * 0.12]); }
  C(p, 0.01, 0.01, 0.018, 0x333333, 0, -0.01, 0, X, 10); return merge(p);
}

// a laptop for defusing (the defuser lies on the floor typing on it): made like the guns (js/weapons/items.js: the
// rugged base, its keys and trackpad, the hinge, the lid open past upright with its bezel; in snd.js it's
// itemMesh('laptop')). The user's at +z. Its screen is its own little picture (laptop() in snd.js)
export { LAPTOP_LID } from './weapons/items.js';
export function laptopGeo() { return itemGeo('laptop'); }
export function laptopScreen() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const g = cv.getContext('2d');
  g.fillStyle = '#04120a'; g.fillRect(0, 0, 256, 160); g.font = '700 13px monospace'; g.textBaseline = 'top';
  const L = ['> DEFUSE.EXE', '> BYPASS TIMER...', '> WIRE 1: OK', '> WIRE 2: OK', '> WIRE 3: ....'];
  L.forEach((s, i) => { g.fillStyle = i === 4 ? '#f0b440' : '#a8d08d'; g.fillText(s, 10, 10 + i * 20); });
  g.strokeStyle = '#a8d08d'; g.lineWidth = 2; g.strokeRect(10, 122, 236, 22); g.fillStyle = '#a8d08d'; g.fillRect(14, 126, 150, 14);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.userData.live = true; return t;
}

// ---- the bomb sites: a red circle on the floor, a warning sign in it with the site's letter (one picture each)
export function siteTexture(letter) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), c = 256;
  g.beginPath(); g.arc(c, c, 236, 0, Math.PI * 2); g.fillStyle = 'rgba(220,24,24,0.22)'; g.fill();      // (a soft red patch, no ring round its edge: the owner's call, 2026-12-06)
  // the warning sign: a yellow triangle edged in black, the ! in it; the letter under it
  const tri = (s, col) => { g.beginPath(); g.moveTo(c, 188 - s); g.lineTo(c + 112 + s, 380 + s * 0.55); g.lineTo(c - 112 - s, 380 + s * 0.55); g.closePath(); g.fillStyle = col; g.fill(); };
  g.lineJoin = 'round'; tri(18, '#111'); tri(0, '#f0b440');
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 120px "Arial Black", Arial, sans-serif'; g.fillText('!', c, 312);
  g.font = '900 120px "Arial Black", Arial, sans-serif'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,0.65)'; g.strokeText(letter, c, 112); g.fillStyle = '#fff'; g.fillText(letter, c, 112);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---- the effects' pictures: a splat (sauce on the walls, tinted per gun) and a muzzle flash
let splatTex = null, flashTex = null;
export function splatTexture() {
  if (splatTex) return splatTex; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), c = 64;
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 30 + Math.sin(i * 3.7) * 8 + Math.cos(i * 5.3) * 5; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill();
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r = 40 + (i % 3) * 9; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 3 + (i % 4) * 2, 0, 7); g.fill(); g.fillRect(c + Math.cos(a) * 26 - 2, c + Math.sin(a) * 26 - 2, Math.cos(a) * 14 + 4, Math.sin(a) * 14 + 4); }
  const rg = g.createRadialGradient(c, c, 2, c, c, 16); rg.addColorStop(0, 'rgba(40,40,40,1)'); rg.addColorStop(0.6, 'rgba(110,110,110,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.beginPath(); g.arc(c, c, 16, 0, 7); g.fill();      // (the hole in the middle)
  splatTex = new THREE.CanvasTexture(cv); splatTex.colorSpace = THREE.SRGBColorSpace; return splatTex;
}
export function flashTexture() {
  if (flashTex) return flashTex; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), c = 64;
  const rg = g.createRadialGradient(c, c, 0, c, c, 60); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,240,180,0.9)'); rg.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = rg; g.beginPath(); g.arc(c, c, 60, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,250,220,0.95)'; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 58 - (i % 2) * 18; g.beginPath(); g.moveTo(c + Math.cos(a - 0.12) * 10, c + Math.sin(a - 0.12) * 10); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); g.lineTo(c + Math.cos(a + 0.12) * 10, c + Math.sin(a + 0.12) * 10); g.fill(); }
  flashTex = new THREE.CanvasTexture(cv); flashTex.colorSpace = THREE.SRGBColorSpace; return flashTex;
}
// three crossed quads: a flash that looks right from any side
export function flashGeo() { const g = [new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2)]; g[1].scale(1, 1, 2.2).translate(0, 0, -0.9); g[2].scale(1, 1, 2.2).translate(0, 0, -0.9); return mergeGeos(g); }
function mergeGeos(gs) { const pos = [], uv = [], idx = []; let o = 0; for (const g of gs) { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); uv.push(U.getX(i), U.getY(i)); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); o += P.count; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.setIndex(idx); out.computeBoundingSphere(); return out; }

// ------------------------------------------------------------------ the guns' pictures (the shop, the VR panel)
// a side view of each gun drawn in its own colours, fitted into the box (x, y, w, h)
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// (each picture is drawn once per look and size, then copied: drawing every triangle of twelve guns took ~50ms on a
// computer, so the shop opening each round froze a phone, and the headset's shop panel redraws it every frame)
const ART = new Map(), ART_PAD = 24;
const artCamo = (id) => { const c = myCamo(id); return c && camoSwatch(c, id) ? c : null; };      // (yours on that gun, once its picture's here)
const artKey = (id, w, h) => `${id}|${artCamo(id) || ''}|${w}x${h}`, artCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w) + 2 * ART_PAD; c.height = Math.ceil(h) + 2 * ART_PAD; return c; };
export const gunArtHere = (id, w, h) => ART.has(artKey(id, w, h));
// (painted a piece at a time, for next time: each next() is a millisecond or two)
export function* gunArtSteps(id, w, h) { const key = artKey(id, w, h); if (ART.has(key)) return; const c = artCanvas(w, h), g = c.getContext('2d'); yield* artSteps(g, id, ART_PAD, ART_PAD, w, h); if (!ART.has(key)) ART.set(key, c); }
// (is this gun's model made already? newGun(id) is then next to nothing)
export const gunHere = (id) => { return !!gunCache[id] || (hasWpn(id) && hasGeos(id, 0)); };
export function drawGunArt(g, id, x, y, w, h) {
  const key = artKey(id, w, h); let c = ART.get(key);
  if (!c) { c = artCanvas(w, h); paintGunArt(c.getContext('2d'), id, ART_PAD, ART_PAD, w, h); ART.set(key, c); }
  g.drawImage(c, x - ART_PAD, y - ART_PAD);      // (a margin round it: some food pictures reach a little past their box, as they always did)
}
const paintGunArt = modelArt;
