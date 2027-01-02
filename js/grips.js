// HOLDING THINGS: how a character's hand goes round whatever it holds (docs/characters/grips.md: the research, and the
// hold of every item).
//
// Each thing has its own hold (GRIPS below): the kind of grasp (Cutkosky 1989; Feix et al. 2016's 33), which way it
// sits in the hand, the point of it the hand goes to, and what each finger and the thumb do. The hold is FITTED to the
// real shapes, never hand-tuned angles:
//   - the thing's surface is sampled from its own mesh: a signed distance to it, anywhere;
//   - a power grasp brings it in against the palm (or the fingers' first bones) until it touches; a precision grasp
//     shapes the fingers first (as a hand does on the way to it) and brings it in against their pads;
//   - each finger then closes joint by joint (knuckle, middle, end, together at a fixed ratio, as hands do), and
//     whichever bone of it meets the surface stops there with the joints behind it, the ones beyond carrying on (they
//     wrap round, as a real finger does: GraspIt!'s auto-grasp, Miller & Allen 2004);
//   - the thumb goes where it can push back against the fingers (round the other way of a glass, onto the far face of
//     something pinched, on top of a handle), swung there from its base with its pad turned to it, then bent until it
//     touches;
//   - all of it against the hand's own skin (js/handrig.js: each character's hands, from their scan), a millimetre and
//     a half off the surface: nothing inside the thing, nothing hovering beside it.
// Worked out once per character, hand, thing and size (cached), on the frame it's picked up. Then each frame the thing
// rides on the hand (its place in the hand times the hand's), the wrist and forearm turn to keep a drink upright, and
// on the way to the mouth it tips to the lips (a drink) or turns its bitten end to them.
// Old bodies (sessionStorage rs_rig = '0', no finger bones) get the simple version: the palm turned to the thing, the
// fingers curled by the hold's amount, the thing against the palm.
import * as THREE from 'three';
import { readPrep } from './bodyprep.js';
import { fingerRules, thumbWays } from './fingerrules.js';

const DEG = Math.PI / 180;
const PGAP = 0.0028;      // (a palm that bears a hold left further off it than this (metres) is a fault: rather a fit with it on)
// ======================================================================= THE HOLDS
// The hand's axes: a (wrist to fingertips), w (across the hand towards the thumb), n (out of the palm: '-n' is the side
// of the thing that faces the palm). The thing's: x, y, z (its own).
//   fam: the kind of grasp (FAM below); pt: the point the hold centres on (fractions of the thing's box; abs: in metres
//   instead); dig: what the thumb, first, middle, ring and little fingers do (THUMB, MODES below); spread: how far the
//   fingers fan (degrees, first to little: + away from the thumb); up: the thing's axis kept upright while it's held;
//   bite: the point that goes to the mouth (fractions of its box); drink: tipped to the lips by this much at most
//   (degrees); curl: an old body's finger curl (no finger bones); tp: where the thumb goes, if not where its job says
//   (fractions of the box).
//   A power grasp (site 'palm' or 'fingers': what it's brought against): m1, m2: two of the thing's axes and the hand's
//   axes they line up with; tilt: m1's hand axis leant towards the fingertips (degrees: a handle slantwise across the
//   palm); lean: m1's hand axis leant away from the palm (a cone's side flat to it); flip: the axis of pt mirrored for
//   the other hand.
//   A precision grasp (site 'pinch'): pf: the fingers whose pads hold it (1 first .. 4 little); pre: how they're shaped
//   before they close (knuckle, middle, end: degrees); face: the thing's axis towards those pads (the thumb goes on the
//   opposite face); into: the thing's axis from the hold point into its body (it sticks out past the fingertips that
//   way); depth: how far in from its edge the pads go (metres); lat: a lateral (key) pinch, the thumb onto the side of
//   the first finger's middle bone, not its pad.
const FAM = {
  // POWER: the palm on it. Round a glass or a handle (Feix 1-3: large, medium, small diameter), round a ball (11, 26),
  // on the flat of the hand (platform, 32), hanging on the fingers (hook, 15)
  wrap: { m1: ['+y', 'w'], m2: ['+x', '-n'], site: 'palm', dig: ['wrap', 'close', 'close', 'close', 'close'], spread: [-2, 0, 2, 5], curl: 0.55 },
  sphere: { m1: ['+y', 'w'], m2: ['+x', '-n'], site: 'palm', dig: ['oppose', 'close', 'close', 'close', 'close'], spread: [-12, -3, 7, 16], curl: 0.45 },
  platform: { m1: ['+x', 'w'], m2: ['-y', '-n'], site: 'palm', dig: ['side', 'rest', 'rest', 'rest', 'rest'], spread: [-8, -2, 5, 12], curl: 0.15 },
  hook: { m1: ['+x', 'w'], m2: ['+y', '-a'], site: 'fingers', dig: ['rest', 'hook', 'hook', 'hook', 'hook'], spread: [0, 0, 0, 0], curl: 0.75 },
  // INTERMEDIATE: by a handle (in the fingers, the thumb on top of it), cradled along the fingers, flat in the hand (a
  // phone), a pistol's grip (the first finger on the trigger)
  handle: { m1: ['+y', 'w'], m2: ['+x', '-n'], site: 'fingers', dig: ['top', 'close', 'close', 'tuck', 'tuck'], spread: [0, 0, 4, 8], curl: 0.7 },
  cradle: { m1: ['+x', 'w'], m2: ['-y', '-n'], site: 'fingers', dig: ['oppose', 'close', 'close', 'close', 'close'], spread: [0, 0, 2, 4], curl: 0.4 },
  slab: { m1: ['+y', 'w'], m2: ['+z', '-n'], site: 'palm', dig: ['top', 'close', 'close', 'close', 'close'], spread: [0, 0, 2, 4], curl: 0.4 },
  trigger: { m1: ['+y', 'w'], m2: ['-z', '-n'], site: 'palm', dig: ['wrap', 'trigger', 'close', 'close', 'close'], spread: [0, 0, 2, 4], curl: 0.6 },
  // PRECISION: the pads. Pinched between the fingers' pads and the thumb's (Feix 9 palmar pinch, 6-8 prismatic 2-4
  // finger, 14 tripod, 24 tip pinch, 27 quadpod, 28 precision sphere), or onto the side of the first finger (16 lateral)
  pinch: { site: 'pinch', pf: [1, 2], pre: [35, 35, 15], face: '-y', into: '-x', depth: 0.012, dig: ['pinch', 'pinch', 'pinch', 'loose', 'loose'], spread: [-3, 0, 5, 10], curl: 0.35 },
};
const H = (fam, o = {}) => ({ fam, ...FAM[fam], ...o });
// (a hold of your own, by the kind of grasp and what's different about it: js/emotekit/common.js defineGrip; an existing name is replaced)
export function defineGrip(name, fam, o = {}) { if (!FAM[fam]) throw new Error('grips: no grasp ' + fam); return (GRIPS[name] = H(fam, o)); }
const P4 = [1, 2, 3, 4], P3 = [1, 2, 3], P2 = [1, 2], P1 = [1];
export const GRIPS = {
  // ---- DRINKS: upright while held (the glass's axis along the hand's width, thumb up), tipped to the lips to drink
  pint: H('wrap', { pt: [0.5, 0.42, 0.5], up: '+y', drink: 62 }),      // (85mm across: the whole hand round it, the thumb round the near side)
  glass: H('wrap', { pt: [0.5, 0.3, 0.5], up: '+y', drink: 58, spread: [-5, 0, 4, 10] }),      // (low on it, the fingers fanned)
  can: H('wrap', { pt: [0.5, 0.46, 0.5], up: '+y', drink: 70, spread: [0, 0, 1, 2] }),      // (medium wrap, fingers together)
  cup: H('wrap', { pt: [0.5, 0.5, 0.5], up: '+y', drink: 50, spread: [-3, 0, 3, 7] }),
  soft: H('wrap', { pt: [0.5, 0.22, 0.5], up: '+y', drink: 12, spread: [0, 0, 2, 4] }),      // (a straw: sipped, hardly tipped)
  shake: H('wrap', { pt: [0.5, 0.3, 0.5], up: '+y', drink: 12, spread: [-2, 0, 3, 6] }),
  beer: H('wrap', { pt: [0.5, 0.76, 0.5], up: '+y', drink: 85, spread: [0, 0, 0, 0] }),      // (a lager by its neck: small diameter, swigged)
  cider: H('wrap', { pt: [0.5, 0.3, 0.5], up: '+y', drink: 80, spread: [0, 0, 2, 4] }),      // (round the body)
  spirit: H('wrap', { pt: [0.5, 0.42, 0.5], up: '+y', drink: 78, spread: [0, 0, 3, 6], dig: ['wrap', 'close', 'close', 'close', 'loose'] }),
  condiment: H('wrap', { pt: [0.5, 0.45, 0.5], up: '-y', spread: [0, 0, 2, 4] }),      // (upside down, ready to squeeze)
  wine: H('handle', { pt: [0.5, 0.3, 0.5], up: '+y', drink: 50, dig: ['wrap', 'close', 'close', 'loose', 'loose'], spread: [0, 0, 4, 9] }),      // (by the stem: the bowl over the first finger)
  mug: H('handle', { pt: [0.97, 0.5, 0.5], up: '+y', drink: 55, tp: [0.78, 0.92, 0.5] }),      // (first and middle fingers through the handle, thumb on top, the other two under it against the mug)
  coffee: H('handle', { pt: [0.97, 0.5, 0.5], up: '+y', drink: 50, tp: [0.78, 0.92, 0.5], dig: ['top', 'close', 'close', 'tuck', 'extend'] }),      // (little finger out)
  sodagun: H('wrap', { pt: [0.5, 0.3, 0.5], up: '+y', dig: ['top', 'close', 'close', 'close', 'close'], tp: [0.5, 1, 0.5] }),      // (thumb on its buttons)
  bottle2l: H('wrap', { pt: [0.5, 0.42, 0.5], up: '+y', drink: 60 }),      // (Ethan's Pepsi Max)
  // ---- FOOD in a fist (power wraps): round the middle, or one end with the other end bitten
  kebab: H('wrap', { pt: [0.5, 0.28, 0.5], up: '+y', bite: [0.5, 1, 0.5], spread: [-3, 0, 3, 6] }),      // (round the paper, bitten from the top)
  icecream: H('wrap', { pt: [0.5, 0.3, 0.5], up: '+y', lean: 6, bite: [0.5, 1, 0.5], spread: [0, 0, 2, 3] }),      // (round the cone, its side flat in the palm)
  fries: H('wrap', { pt: [0.5, 0.25, 0.5], m2: ['+z', '-n'], up: '+y', bite: [0.5, 1, 0.5] }),      // (round the carton)
  churros: H('wrap', { abs: [0, -0.055, 0], m2: ['-x', '-n'], up: '+y', bite: [0.5, 1, 0.5] }),      // (round the cup, the dip pot on its far side)
  burrito: H('wrap', { pt: [0.22, 0.5, 0.5], m1: ['+x', 'w'], m2: ['+y', '-n'], bite: [1, 0.5, 0.5] }),      // (one end in the hand, the other eaten)
  baguette: H('wrap', { pt: [0.12, 0.5, 0.5], m1: ['+x', 'w'], m2: ['+y', '-n'], bite: [1, 0.5, 0.5] }),
  banana: H('wrap', { pt: [0.3, 0.5, 0.5], m1: ['+x', 'w'], m2: ['-y', '-n'], bite: [1, 0.5, 0.5] }),
  choc: H('wrap', { pt: [0.88, 0.5, 0.5], m1: ['+z', 'w'], m2: ['+y', '-n'], bite: [0, 0.5, 0.5] }),      // (the wrapped end (+x) in the fist, the bare chocolate (-x, where its bites come from) to the mouth)
  painchoc: H('wrap', { pt: [0.2, 0.5, 0.5], m1: ['+z', 'w'], m2: ['+y', '-n'], bite: [1, 0.5, 0.5], spread: [0, 0, 3, 6] }),
  carrot: H('wrap', { pt: [0.5, 0.5, 0.82], m1: ['-z', 'w'], m2: ['+y', '-n'], bite: [0.5, 0.5, 0] }),      // (the thick end in the fist, the tip eaten)
  celery: H('wrap', { pt: [0.5, 0.5, 0.2], m1: ['+z', 'w'], m2: ['+y', '-n'], bite: [0.5, 0.5, 1] }),
  cucumber: H('wrap', { pt: [0.5, 0.5, 0.3], m1: ['+z', 'w'], m2: ['+y', '-n'], bite: [0.5, 0.5, 1] }),
  chicken: H('wrap', { pt: [0.5, 0.5, 0.12], m1: ['+z', 'w'], m2: ['+y', '-n'], bite: [0.5, 0.5, 1] }),      // (the drumstick by its bone)
  broccoli: H('wrap', { pt: [0.5, 0.1, 0.5], up: '+y', bite: [0.5, 1, 0.5] }),      // (by the stalk, low on it, the head above the fist (lower, the palm's middle was under the stalk's end))
  muffin: H('wrap', { pt: [0.5, 0.22, 0.5], up: '+y', bite: [0.5, 1, 0.5], spread: [-8, 0, 6, 12] }),      // (round its paper case, the top clear)
  // ---- ROUND THINGS
  apple: H('sphere', { up: '+y', pt: [0.5, 0.5, 0.5], bite: [0.5, 0.6, 0] }),      // (power sphere: the palm on it, fingers spread round)
  cauliflower: H('sphere', { up: '+y', pt: [0.5, 0.45, 0.5], m1: ['+x', 'w'], m2: ['-y', '-n'], bite: [0.5, 1, 0.5], spread: [-14, -4, 8, 18] }),      // (on the upturned palm, fingers up round it)
  // (S&D's bomb, a cast-iron ball with a fuse and a timer box: on the upturned palm, the fingers up round its side, kept upright)
  bomb: H('sphere', { up: '+y', abs: [0, 0.06, 0], m1: ['+x', 'w'], m2: ['-y', '-n'], spread: [-14, -4, 8, 18] }),
  orange: H('sphere', { up: '+y', pt: [0.5, 0.5, 0.5], bite: [0.5, 0.6, 0], off: 0.012, slide: 0.2, spread: [-10, -2, 8, 16] }),      // (precision sphere: the fingertips round it, the palm off it)
  tomato: H('sphere', { up: '+y', pt: [0.5, 0.45, 0.5], bite: [0.5, 0.6, 0], off: 0.014, slide: 0.28, dig: ['oppose', 'close', 'close', 'loose', 'loose'], spread: [-6, 0, 6, 12] }),      // (tripod: thumb, first and middle fingertips; the others curled by)
  pear: H('pinch', { pf: P3, pre: [28, 32, 14], face: '-z', into: '-y', depth: 0, pt: [0.5, 0.74, 0.5], up: '+y', bite: [0.5, 0.5, 0], spread: [-6, 0, 6, 12] }),      // (from above, round its narrow top)
  pepper: H('pinch', { pf: P3, pre: [28, 32, 14], face: '-z', into: '-y', depth: 0, pt: [0.5, 0.7, 0.5], up: '+y', bite: [0.5, 0.4, 0], spread: [-6, 0, 6, 12] }),      // (from above, the fingertips round its shoulders: by its stalk alone, too small to pinch, the thumb missed it)
  sprout: H('pinch', { pf: P1, pre: [25, 30, 12], face: '-z', into: '+y', depth: 0, pt: [0.5, 0.5, 0.5], up: '+y', bite: [0.5, 0.6, 0] }),      // (tip pinch)
  cupcake: H('pinch', { pf: P3, pre: [35, 35, 15], face: '-z', into: '+y', depth: 0, pt: [0.5, 0.2, 0.5], up: '+y', bite: [0.5, 1, 0.5], spread: [-8, 0, 8, 14] }),      // (fingertips round the case)
  poop: H('pinch', { pf: P1, pre: [30, 30, 10], face: '-z', into: '+y', depth: 0, pt: [0.5, 0.4, 0.5], up: '+y', bite: [0.5, 0.6, 0], dig: ['pinch', 'pinch', 'extend', 'extend', 'extend'], spread: [0, 8, 18, 30] }),      // (at arm's length: tip pinch, the other fingers splayed)
  // ---- FLAT THINGS, PINCHED: the pads under it, the thumb on top
  doughnut: H('pinch', { pf: P4, pre: [25, 30, 12], pt: [1, 0.5, 0.5], depth: 0.02, up: '+y', bite: [0, 0.5, 0.5], spread: [-6, 0, 6, 12] }),      // (four fingers under the ring, thumb on the icing)
  cookie: H('pinch', { pf: P2, pt: [1, 0.5, 0.5], up: '+y', bite: [0, 0.5, 0.5] }),
  waffle: H('pinch', { pf: P3, pre: [25, 25, 10], pt: [1, 0.5, 0.85], depth: 0.018, up: '+y', bite: [0, 0.5, 0.2] }),      // (by a corner)
  swirl: H('pinch', { pf: P3, pt: [1, 0.5, 0.5], depth: 0.015, up: '+y', bite: [0, 0.5, 0.5] }),
  croissant: H('pinch', { pf: P2, pt: [1, 0.5, 0.35], depth: 0.012, pre: [34, 34, 15], up: '+y', bite: [0, 0.5, 0.35] }),      // (by one horn)
  pizza: H('pinch', { pf: P3, pre: [14, 16, 8], pt: [0.5, 0.5, 1], into: '-z', depth: 0.026, up: '+y', bite: [0.5, 0.5, 0], spread: [-3, 0, 3, 6] }),      // (by the crust, the point to the mouth)
  magazine: H('pinch', { pf: P4, pre: [18, 20, 8], pt: [1, 0.5, 0.5], depth: 0.035, spread: [0, 0, 2, 4] }),      // (thumb on the cover, fingers behind)
  beermat: H('pinch', { pf: P1, lat: true, pre: [55, 70, 35], pt: [1, 0.5, 0.5], depth: 0.012, dig: ['lateral', 'pinch', 'tuck', 'tuck', 'tuck'] }),      // (a key pinch: thumb on it, the side of the first finger under)
  pretzel: H('pinch', { pf: P1, lat: true, pre: [50, 65, 30], pt: [1, 0.5, 0.5], depth: 0.012, up: '+y', bite: [0, 0.5, 0.5], dig: ['lateral', 'pinch', 'loose', 'loose', 'loose'] }),
  crisps: H('pinch', { pf: P4, pre: [22, 28, 10], face: '-z', into: '+y', pt: [0.5, 0.25, 0.5], depth: 0, up: '+y', bite: [0.5, 1, 0.5], spread: [-2, 0, 3, 6] }),      // (the bag in the hand: thumb on the front, fingers behind)
  dart: H('pinch', { pf: P2, pre: [40, 45, 18], face: '+y', into: '+z', pt: [0.5, 0.5, 0.45], depth: 0, dig: ['pinch', 'pinch', 'pinch', 'loose', 'loose'] }),      // (tripod, a pen's grip)
  sausageroll: H('cradle', { pt: [0.5, 0.35, 0.5], up: '+y', bite: [1, 0.6, 0.5] }),      // (along the fingers like a hot dog, the thumb on its near side: pinched by its end the forearm was rolled 91 degrees in first person)
  pasty: H('pinch', { pf: P2, pre: [40, 45, 18], face: '-z', into: '-y', pt: [0.5, 0.94, 0.5], depth: 0, up: '+y', bite: [1, 0.5, 0.5] }),      // (by its crimp, the old miner's handle)
  // ---- CRADLED along the fingers: the fingers up round its far side, the thumb on the near side
  hotdog: H('cradle', { pt: [0.5, 0.35, 0.5], up: '+y', bite: [1, 0.6, 0.5] }),
  taco: H('cradle', { pt: [0.5, 0.28, 0.5], up: '+y', bite: [1, 0.6, 0.5], spread: [-2, 0, 3, 6] }),
  icedbun: H('cradle', { pt: [0.5, 0.35, 0.5], up: '+y', bite: [1, 0.6, 0.5], dig: ['side', 'close', 'close', 'close', 'close'] }),
  // ---- ON THE FLAT OF THE HAND
  nuggets: H('platform', { pt: [0.5, 0, 0.5], up: '+y', bite: [0.5, 1, 0.5] }),      // (a big box: on the palm)
  onionrings: H('platform', { pt: [0.5, 0, 0.5], up: '+y', bite: [0.5, 1, 0.5], spread: [-12, -3, 8, 16] }),
  pancakes: H('platform', { pt: [0.5, 0, 0.5], up: '+y', bite: [0.5, 1, 0], spread: [-14, -4, 9, 18] }),
  bowl: H('platform', { pt: [0.5, 0, 0.5], up: '+y' }),      // (Chloe's salad)
  // (a burger, one-handed: on the flat of the fingers, the bottom bun on them, the thumb along its side)
  burger: H('platform', { pt: [0.5, 0, 0.5], up: '+y', bite: [0.5, 0.5, 1], dig: ['side', 'close', 'close', 'close', 'close'], spread: [-10, -3, 6, 12] }),
  // ---- OTHER THINGS
  bat: H('wrap', { pt: [0.5, 0.2, 0.5], up: '+y', m1: ['+y', 'w'], m2: ['+z', '-n'], tilt: 25, dig: ['wrap', 'along', 'close', 'close', 'close'] }),      // (the shakehand grip: the handle slantwise across the palm, the forefinger along the back of the blade)
  lidlbag: H('hook', { pt: [0.5, 0.983, 0.75], up: '+y', flip: 2 }),      // (its handles over the fingers, the bag hanging)
  chair: H('hook', { pt: [0.5, 1, 0.956], m1: ['+x', 'w'], m2: ['+y', '-a'] }),      // (by the top rail of its back)
  phone: H('slab', { abs: [0, -0.03, 0], tp: [0.012, 0.012, -0.006] }),      // (one-handed: the back on the fingers, the thumb free over the screen)
  phoneb: H('slab', { abs: [0, -0.03, 0], m2: ['-z', '-n'], tp: [0.012, 0.012, 0.006] }),      // (the same, a phone whose screen is its +z (the punters', Chloe's))
  note: H('pinch', { pf: P2, pre: [30, 35, 12], face: '-z', pt: [1, 0.5, 0.5], depth: 0.016 }),      // (a tenner: pinched by one end between the thumb and two fingers, waved)
  rod: H('wrap', { abs: [0, 0, 0.03], m1: ['+z', 'w'], m2: ['-y', '-n'] }),      // (round the cork, the reel under the fingers)
  spatula: H('wrap', { abs: [0, 0, 0.01], m1: ['+z', 'w'], m2: ['-y', '-n'], dig: ['top', 'close', 'close', 'close', 'close'] }),      // (Ian's: a fist round the handle, the thumb along its top)
  plate: H('platform', { pt: [0.5, 0, 0.5], up: '+y' }),      // (a paper plate on the flat of the hand, a waiter's carry)
  jug: H('hook', { abs: [0.02, -0.04, 0], m1: ['+y', 'w'], m2: ['+x', '-n'], up: '+y', dig: ['top', 'hook', 'hook', 'hook', 'hook'], tp: [-0.002, 0.018, 0] }),      // (four fingers through the handle, thumb on top)
  mic: H('wrap', { abs: [0, 0, -0.07], m1: ['-z', 'w'], m2: ['+y', '-n'] }),      // (Dylan's mic: round its handle, the head out past the thumb)
  tamb: H('wrap', { abs: [0.1, 0, 0], m1: ['+z', 'w'], m2: ['+x', '-n'], spread: [0, 0, 0, 0] }),      // (the tambourine by its rim)
};
// what each finger does: the furthest each joint may bend (knuckle, middle, end; degrees) and how fast each closes
// against the others; need: it should end up touching (else it just goes as far as it can, or until it meets
// something); pre: how it's shaped before it closes (a precision grasp)
const MODES = {
  close: { lim: [86, 100, 72], r: [1, 1.15, 0.8], need: 1 },
  pinch: { lim: [62, 75, 45], r: [1, 0.9, 0.55], need: 1 },
  // (a key pinch's first finger: shaped first and the thing brought onto its side, so left as it is)
  keep: { keep: true, lim: [62, 75, 45], r: [1, 0.9, 0.55], need: 1 },
  hook: { lim: [25, 100, 80], r: [0.3, 1.2, 0.95], need: 1 },
  // (over the top of another hand's fingers, round a pistol's grip (sndguns.js cupGrip): the knuckle first, the finger
  // swung in nearly straight until its first bone's on them, then the middle joint, then the end one. Shut all together
  // (close) the fingertip met them first and stopped the lot: a wide, loose C standing 2cm off the front of the grip)
  over: { lim: [90, 100, 75], r: [1, 1, 1], seq: true, need: 1 },
  // (round a handle with something in front of it (a gun's grip: its magazine, its trigger guard): the finger hooked first
  // (from: the middle and end joints bent, so its tip's clear of what's in front), then swung in at the knuckle until its
  // first bone's on the handle's corner, the other two going on round it. Shut from straight (close) its tip met the
  // magazine 6cm in front of the grip and stopped the lot there: a flat hand laid along the gun's side)
  grasp: { lim: [86, 100, 80], r: [1, 0.3, 0.3], from: [0, 55, 40], need: 1 },
  // (the first finger of that hand, into the trigger guard: hooked a little, swung in until it's on the trigger or the guard)
  pull: { lim: [35, 80, 50], r: [1, 0.25, 0.25], from: [0, 60, 35], need: 0 },
  tuck: { lim: [86, 100, 72], r: [1, 1.15, 0.8], need: 0, pre: [30, 40, 20] },
  loose: { lim: [50, 65, 35], r: [1, 1.1, 0.7], need: 0, pre: [28, 35, 15] },      // (alongside, a little more curled than the ones holding it)
  rest: { lim: [22, 30, 18], r: [1, 1.2, 0.8], need: 0 },
  extend: { lim: [-6, 0, 0], r: [1, 1, 1], need: 0, pre: [-6, 0, 0] },      // (held straight out: well away from it)
  along: { lim: [6, 8, 4], r: [1, 1, 1], need: 0 },      // (laid along it)
  trigger: { lim: [18, 50, 28], r: [1, 1, 0.6], need: 0 },
};
// the thumb's job (where it goes: thumbAim), how far its pad turns to face the thing, and how far its two joints may bend
const THUMB = { wrap: { roll: 1, lim: [45, 60] }, oppose: { roll: 1, lim: [45, 55] }, top: { roll: 0.6, lim: [35, 40] }, side: { roll: 0.3, lim: [25, 30] },
  pinch: { roll: 1, lim: [35, 45] }, lateral: { roll: 0.8, lim: [30, 40] }, rest: { roll: 0, lim: [12, 15] } };
const BALL_OUT = [0.03, 0.014, 0.004];      // (hands made again: how far a thing held round is moved off the ball of the thumb as the thumb comes round it, at most; how far of that off the palm; and how far the rest of the palm may be left off it (a wide glass still lies on the palm's far side): past any, the hold's as it was)
let _ballIn = 0, _shift = 0, _swept = null, _pads = false; const _at = new THREE.Vector3();
const GAP = 0.0015;      // (skin to surface when touching: a millimetre and a half)
export function gripOf(type) { return GRIPS[type] || null; }
// which digits a hold puts on the thing (thumb, first .. little): the thumb unless it's at rest or alongside, each
// finger whose job is to end up on it (tests/grips.test.mjs measures these)
export function gripNeeds(spec) { const j = spec.dig[0]; return [j !== 'rest' && j !== 'side', ...[1, 2, 3, 4].map(d => !!modeOf(spec, d).need)]; }

// ======================================================================= THE THING'S SURFACE
// Points over the surface (with their normals), in the thing's own frame, hashed in cells; a coarse grid of which cells
// are inside it. sd(): the signed distance (+ outside) from any point, near the surface from the nearest point's own
// tangent plane (accurate to a fraction of a millimetre on a smooth surface)
// (the last few kept whole (3 to 4MB each, their points and triangles by cell), the most recently used last; every one's box kept for good, all a
// hold's turn to the mouth needs: a phone or a headset that's had thirty things in its hands isn't carrying 30 surfaces)
const SURFS = new Map(), BOXES = new Map(), KEEP = 6;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export function surfaceOf(key, obj, centre) {
  let S = SURFS.get(key);
  if (S === undefined) { S = buildSurface(obj, centre); BOXES.set(key, S && { box: S.box }); }
  SURFS.delete(key); SURFS.set(key, S); if (SURFS.size > KEEP) SURFS.delete(SURFS.keys().next().value);
  return S;
}
// WHAT'S IN EACH CELL (points, or triangles), as four flat lists: every cell's things one after another, in the order they came (list), and a table
// of where each cell's start and end (key: the cell, -1 an empty place; at, to). A little list of its own for each of seven thousand cells took
// 8MB a thing, two thirds of all it kept, for half a megabyte of numbers.
//   packCells(cells, things): thing i is in cell cells[i] (things null: they're 0, 1, 2...); cellAt(T, cell): its place in the table, -1 if nothing's in it
function packCells(cells, things) {
  const num = new Map(), n = cells.length; for (let i = 0; i < n; i++) num.set(cells[i], (num.get(cells[i]) || 0) + 1);
  let size = 8; while (size < num.size * 2) size <<= 1;
  const T = { mask: size - 1, key: new Float64Array(size).fill(-1), at: new Int32Array(size), to: new Int32Array(size), list: new Int32Array(n) }; let o = 0;
  for (const [c, m] of num) { let h = cellHash(c) & T.mask; while (T.key[h] !== -1) h = (h + 1) & T.mask; T.key[h] = c; T.at[h] = T.to[h] = o; o += m; }
  for (let i = 0; i < n; i++) T.list[T.to[cellAt(T, cells[i])]++] = things ? things[i] : i;
  return T;
}
function cellHash(c) { const h = Math.imul(c, 0x9e3779b1); return h ^ (h >>> 15); }
function cellAt(T, c) { const K = T.key; for (let h = cellHash(c) & T.mask; ; h = (h + 1) & T.mask) { if (K[h] === c) return h; if (K[h] === -1) return -1; } }
const _sm = new THREE.Matrix4(), _sv = new THREE.Vector3(), _sv2 = new THREE.Vector3(), _sv3 = new THREE.Vector3();
function buildSurface(obj, centre) {
  // the meshes (a level-of-detail model: its closest level), in the thing's own frame (its own scale left out)
  const tris = [];
  // (each part's own matrix brought up to date first: a thing held the frame it was made has never been drawn, and its
  // parts' matrices would still be where they were built (a bat's blade lying flat through its handle))
  const mat = (o) => { if (o.matrixAutoUpdate) o.updateMatrix(); return o.matrix; };
  const walk = (o, M) => {
    if (o.isLOD) { const L = o.levels[0]; if (L) walk(L.object, M.clone().multiply(mat(L.object))); return; }
    // (hidden or not: a level of detail's close-up level is hidden while it's far from the camera)
    if ((o.isMesh || o.isSkinnedMesh) && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position) {
      const g = o.geometry, p = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.count;
      g.computeBoundingSphere(); const bs = g.boundingSphere.center.clone().applyMatrix4(M);
      if (!(centre && bs.distanceTo(centre) - g.boundingSphere.radius * M.getMaxScaleOnAxis() > 0.4))
        for (let f = 0; f < n; f += 3) { const t = []; for (let c = 0; c < 3; c++) { const i = ix ? ix[f + c] : f + c; t.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(M)); } tris.push(t); }
    }
    for (const c of o.children) if (!o.isLOD) walk(c, M.clone().multiply(mat(c)));
  };
  // (from the thing itself: Chloe's salad bowl is the bowl's own mesh, the salad its children. Its children alone, the
  // bowl wasn't there: the hand was fitted to the salad, down inside the bowl)
  walk(obj, new THREE.Matrix4());
  const box = new THREE.Box3(); let area = 0; for (const t of tris) { for (const v of t) box.expandByPoint(v); area += _sv.subVectors(t[1], t[0]).cross(_sv2.subVectors(t[2], t[0])).length() / 2; }
  if (!tris.length || !(area > 0)) return null;
  // spacing: 2mm, coarser on a big thing (never over 80k points): each triangle covered by an even grid of points,
  // its corners and edges included (scattered at random, a gap between points let a palm read 4mm further from a
  // kebab's paper than it was)
  // (rows along each triangle's longest side, a spacing apart, so a long thin one gets no more than its area's worth)
  const rows = tris.map(t => { const l = [t[0].distanceTo(t[1]), t[1].distanceTo(t[2]), t[2].distanceTo(t[0])], m = l.indexOf(Math.max(...l)); const a = _sv.subVectors(t[1], t[0]).cross(_sv2.subVectors(t[2], t[0])).length(); return { m, L: l[m], h: l[m] > 0 ? a / l[m] : 0 }; });
  const count = (sp) => { let n = 0; for (const r of rows) { if (r.L <= 2.5 * sp) { n += r.L * r.h / (sp * sp); continue; } const m = Math.ceil(r.h / sp); for (let i = 0; i <= m; i++) n += Math.ceil(r.L * (1 - i / Math.max(1, m)) / sp) + 1; } return n; };
  let sp = Math.max(0.002, Math.sqrt(area / 60000)); for (let g = 0; g < 30 && count(sp) > 80000; g++) sp *= 1.12;
  const cell = Math.max(0.006, sp * 3), P = [], N = []; let acc = 1, hal = 0;
  for (let q = 0; q < tris.length; q++) { const t = tris[q], nn = _sv.subVectors(t[1], t[0]).cross(_sv2.subVectors(t[2], t[0])), a2 = nn.length(); if (a2 < 1e-12) continue; nn.multiplyScalar(1 / a2);
    const r = rows[q];
    if (r.L <= 2.5 * sp) {      // (small ones: their area's worth of points, spread evenly (they come in runs, side by side))
      acc += r.L * r.h / (sp * sp);
      while (acc >= 1) { acc -= 1; hal++; let u = halton(hal, 2), v = halton(hal, 3); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
        P.push(t[0].x * w + t[1].x * u + t[2].x * v, t[0].y * w + t[1].y * u + t[2].y * v, t[0].z * w + t[1].z * u + t[2].z * v); N.push(nn.x, nn.y, nn.z); }
      continue; }
    const A = t[r.m], B = t[(r.m + 1) % 3], Cc = t[(r.m + 2) % 3], m = Math.ceil(r.h / sp);
    for (let i = 0; i <= m; i++) { const v = i / Math.max(1, m), k = Math.ceil(r.L * (1 - v) / sp);
      const ax = A.x + (Cc.x - A.x) * v, ay = A.y + (Cc.y - A.y) * v, az = A.z + (Cc.z - A.z) * v, bx = B.x + (Cc.x - B.x) * v, by = B.y + (Cc.y - B.y) * v, bz = B.z + (Cc.z - B.z) * v;
      for (let j = 0; j <= k; j++) { const u = k ? j / k : 0; P.push(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u); N.push(nn.x, nn.y, nn.z); } } }
  const S = { P: Float32Array.from(P), N: Float32Array.from(N), n: P.length / 3, cell, sp, min: box.min.clone().subScalar(cell * 2), max: box.max.clone().addScalar(cell * 2), box, tris: tris.length };
  S.dim = [0, 1, 2].map(a => Math.max(1, Math.ceil((S.max.getComponent(a) - S.min.getComponent(a)) / cell)));
  // (the hash: cell -> its points)
  const key = (i, j, k) => (i * S.dim[1] + j) * S.dim[2] + k;
  const cellOf = (x, y, z) => key(Math.floor((x - S.min.x) / cell), Math.floor((y - S.min.y) / cell), Math.floor((z - S.min.z) / cell));
  { const at = new Float64Array(S.n); for (let i = 0; i < S.n; i++) at[i] = cellOf(S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]); S.hash = packCells(at, null); }
  // (and the triangles themselves, by cell (each in every cell it passes through): how far a point is from the surface,
  // exactly. Measured to the points instead (even as little discs round them), a palm stopped 3mm short of a burger, a
  // disc reaching past the edge of a thin layer)
  { const nt = tris.length, TV = new Float32Array(nt * 9), TN = new Float32Array(nt * 3), TS = new Float32Array(nt * 4), tc = [], tq = [], h = cell * 0.8661;
    for (let q = 0; q < nt; q++) { const t = tris[q]; for (let c = 0; c < 3; c++) { TV[q * 9 + c * 3] = t[c].x; TV[q * 9 + c * 3 + 1] = t[c].y; TV[q * 9 + c * 3 + 2] = t[c].z; }
      const nn = _sv.subVectors(t[1], t[0]).cross(_sv2.subVectors(t[2], t[0])), a2 = nn.length(); if (a2 < 1e-12) continue; nn.multiplyScalar(1 / a2);
      TN[q * 3] = nn.x; TN[q * 3 + 1] = nn.y; TN[q * 3 + 2] = nn.z;
      const cx = (t[0].x + t[1].x + t[2].x) / 3, cy = (t[0].y + t[1].y + t[2].y) / 3, cz = (t[0].z + t[1].z + t[2].z) / 3; let rr = 0;
      for (const v of t) rr = Math.max(rr, Math.hypot(v.x - cx, v.y - cy, v.z - cz)); TS[q * 4] = cx; TS[q * 4 + 1] = cy; TS[q * 4 + 2] = cz; TS[q * 4 + 3] = rr;
      const lo = [0, 1, 2].map(a => Math.floor((Math.min(t[0].getComponent(a), t[1].getComponent(a), t[2].getComponent(a)) - S.min.getComponent(a)) / cell));
      const hi = [0, 1, 2].map(a => Math.floor((Math.max(t[0].getComponent(a), t[1].getComponent(a), t[2].getComponent(a)) - S.min.getComponent(a)) / cell));
      const many = (hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 8;
      for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
        // (a big one slanting through many cells: only those its plane passes near)
        if (many && Math.abs((S.min.x + (i + 0.5) * cell - cx) * nn.x + (S.min.y + (j + 0.5) * cell - cy) * nn.y + (S.min.z + (k + 0.5) * cell - cz) * nn.z) > h) continue;
        tc.push(key(i, j, k)); tq.push(q); } }
    S.tv = TV; S.tn = TN; S.ts = TS; S.th = packCells(tc, tq); S.seen = new Uint32Array(nt); S.stamp = 0; }
  // (and a finer grid of the same (3mm, coarser on a big thing), its walls drawn from the triangles themselves, so no
  // gap between the points lets the outside in: what says which side of the surface a point is, any further off it
  // than its nearest point's own facing can be trusted)
  let C = 0.003; const ex = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map(e => e + 4 * C); while (ex[0] * ex[1] * ex[2] / (C * C * C) > 1e6) C *= 1.2;
  const o0 = [box.min.x - 2 * C, box.min.y - 2 * C, box.min.z - 2 * C], NN = ex.map(e => Math.ceil(e / C) + 1), G = new Uint8Array(NN[0] * NN[1] * NN[2]);
  const vid = (x, y, z) => { const i = Math.floor((x - o0[0]) / C), j = Math.floor((y - o0[1]) / C), k = Math.floor((z - o0[2]) / C); return i < 0 || j < 0 || k < 0 || i >= NN[0] || j >= NN[1] || k >= NN[2] ? -1 : (i * NN[1] + j) * NN[2] + k; };
  for (const t of tris) { const e = Math.max(t[0].distanceTo(t[1]), t[0].distanceTo(t[2]), t[1].distanceTo(t[2])), n = Math.max(1, Math.ceil(e / (C / 3)));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, w = j / n, r = 1 - u - w, q = vid(t[0].x * r + t[1].x * u + t[2].x * w, t[0].y * r + t[1].y * u + t[2].y * w, t[0].z * r + t[1].z * u + t[2].z * w); if (q >= 0) G[q] = 2; } }
  { const st2 = []; const push = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= NN[0] || j >= NN[1] || k >= NN[2]) return; const q = (i * NN[1] + j) * NN[2] + k; if (G[q]) return; G[q] = 1; st2.push(i, j, k); };
    push(0, 0, 0); while (st2.length) { const k = st2.pop(), j = st2.pop(), i = st2.pop(); push(i + 1, j, k); push(i - 1, j, k); push(i, j + 1, k); push(i, j - 1, k); push(i, j, k + 1); push(i, j, k - 1); } }
  S.fine = { o0, C, N: NN, G };
  return S;
}
// the signed distance from a point (the thing's own frame) to its surface: + outside
// (the 27 cells round a point, its own first, then the rest nearest first)
const NB = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) NB.push([a, b, e]);
NB.sort((p, q) => (Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2])) - (Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2])));
const _cp = [0, 0, 0];
function closestOnTri(V, o, x, y, z, out) {      // (Ericson's closest point on a triangle)
  const ax = V[o], ay = V[o + 1], az = V[o + 2], abx = V[o + 3] - ax, aby = V[o + 4] - ay, abz = V[o + 5] - az, acx = V[o + 6] - ax, acy = V[o + 7] - ay, acz = V[o + 8] - az;
  const apx = x - ax, apy = y - ay, apz = z - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) { out[0] = ax; out[1] = ay; out[2] = az; return out; }
  const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) { out[0] = ax + abx; out[1] = ay + aby; out[2] = az + abz; return out; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); out[0] = ax + abx * v; out[1] = ay + aby * v; out[2] = az + abz * v; return out; }
  const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) { out[0] = ax + acx; out[1] = ay + acy; out[2] = az + acz; return out; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); out[0] = ax + acx * w; out[1] = ay + acy * w; out[2] = az + acz * w; return out; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); out[0] = ax + abx + (acx - abx) * w; out[1] = ay + aby + (acy - aby) * w; out[2] = az + abz + (acz - abz) * w; return out; }
  const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn; out[0] = ax + abx * v + acx * w; out[1] = ay + aby * v + acy * w; out[2] = az + abz * v + acz * w; return out;
}
let SDN = 0; export const sdCount = () => SDN;
export function sd(S, x, y, z) {
  SDN++;
  const c = S.cell, fi = (x - S.min.x) / c, fj = (y - S.min.y) / c, fk = (z - S.min.z) / c;
  const i = Math.floor(fi), j = Math.floor(fj), k = Math.floor(fk), [dx, dy, dz] = S.dim;
  if (i < 1 || j < 1 || k < 1 || i >= dx - 1 || j >= dy - 1 || k >= dz - 1) {      // (outside the box: how far from it)
    const ox = Math.max(S.box.min.x - x, 0, x - S.box.max.x), oy = Math.max(S.box.min.y - y, 0, y - S.box.max.y), oz = Math.max(S.box.min.z - z, 0, z - S.box.max.z);
    return Math.max(c, Math.hypot(ox, oy, oz)); }
  // the nearest triangle: the point's own cell first, then each next cell only if it's nearer than the best so far
  const V = S.tv, TN = S.tn, TS = S.ts, seen = S.seen, stamp = ++S.stamp; let best = Infinity, h0 = 0;
  const rx = fi - i, ry = fj - j, rz = fk - k, TH = S.th, TL = TH.list;
  for (let n = 0; n < 27; n++) { const o = NB[n];
    const ex = o[0] < 0 ? rx : o[0] > 0 ? 1 - rx : 0, ey = o[1] < 0 ? ry : o[1] > 0 ? 1 - ry : 0, ez = o[2] < 0 ? rz : o[2] > 0 ? 1 - rz : 0;
    if ((ex * ex + ey * ey + ez * ez) * c * c >= best) continue;
    const at = cellAt(TH, ((i + o[0]) * dy + (j + o[1])) * dz + (k + o[2])); if (at < 0) continue;
    for (let q = TH.at[at], qe = TH.to[at]; q < qe; q++) { const t = TL[q]; if (seen[t] === stamp) continue; seen[t] = stamp;
      const s4 = t * 4, ux = x - TS[s4], uy = y - TS[s4 + 1], uz = z - TS[s4 + 2], dc = Math.sqrt(ux * ux + uy * uy + uz * uz) - TS[s4 + 3];
      if (dc > 0 && dc * dc >= best) continue;
      closestOnTri(V, t * 9, x, y, z, _cp); const px = x - _cp[0], py = y - _cp[1], pz = z - _cp[2], d2 = px * px + py * py + pz * pz;
      if (d2 > best + 1e-14) continue;
      const h = px * TN[t * 3] + py * TN[t * 3 + 1] + pz * TN[t * 3 + 2];
      // (two faces in the same place, one each way (a sheet drawn from both sides): the one that has the point outside)
      if (d2 < best - 1e-14 || h > h0) { best = d2; h0 = h; } } }
  // (which side: the fine grid's say, unless the point's in a cell the surface goes through)
  const F = S.fine, fi2 = Math.floor((x - F.o0[0]) / F.C), fj2 = Math.floor((y - F.o0[1]) / F.C), fk2 = Math.floor((z - F.o0[2]) / F.C);
  const g = fi2 < 0 || fj2 < 0 || fk2 < 0 || fi2 >= F.N[0] || fj2 >= F.N[1] || fk2 >= F.N[2] ? 1 : F.G[(fi2 * F.N[1] + fj2) * F.N[2] + fk2];
  // (nothing within the cells round it: at least a cell off)
  if (best === Infinity) return g === 0 ? -c : c;
  const dist = Math.min(Math.sqrt(best), c);
  // which side: right by the surface, the facing of the triangle it's nearest (a crease between two parts, too narrow for
  // the grid, is outside; behind a face where the grid's outside reaches is a thin sheet's far side, outside), further
  // off the grid's say
  const facing = Math.abs(h0) > 0.3 * dist;
  if (dist < 0.004 && facing) return h0 < 0 && g !== 1 ? -dist : dist;
  if (g === 1) return dist;
  if (g === 0) return -dist;
  if (facing) return h0 < 0 ? -dist : dist;
  // (in a wall cell, by an edge or a ridge where no facing says much (one flipped from 5mm outside a pint's rim to 5mm
  // inside in half a millimetre, and a palm stopped short of the glass): the points round about, the nearest counting most)
  let v = 0; const r2 = (dist + 2 * S.sp) * (dist + 2 * S.sp), P = S.P, N = S.N, PH = S.hash;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) {
    const at = cellAt(PH, ((i + a) * dy + (j + b)) * dz + (k + e)); if (at < 0) continue;
    for (let q = PH.at[at], qe = PH.to[at]; q < qe; q++) { const p = PH.list[q] * 3, ux = x - P[p], uy = y - P[p + 1], uz = z - P[p + 2], d2 = ux * ux + uy * uy + uz * uz; if (d2 > r2) continue;
      v += (ux * N[p] + uy * N[p + 1] + uz * N[p + 2]) / (d2 * Math.sqrt(d2) + 1e-12); } }
  return v >= 0 ? dist : -dist;
}

// ======================================================================= THE FIT
// (affine 3x4 maps as 12 numbers: the turn's rows, then where the origin goes)
const A3 = () => new Float64Array(12);
function aId(o) { o.fill(0); o[0] = o[4] = o[8] = 1; return o; }
function aRot(o, q, p) {      // a turn q about the point p
  const x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  o[0] = 1 - (yy + zz); o[1] = xy - wz; o[2] = xz + wy; o[3] = xy + wz; o[4] = 1 - (xx + zz); o[5] = yz - wx; o[6] = xz - wy; o[7] = yz + wx; o[8] = 1 - (xx + yy);
  o[9] = p.x - (o[0] * p.x + o[1] * p.y + o[2] * p.z); o[10] = p.y - (o[3] * p.x + o[4] * p.y + o[5] * p.z); o[11] = p.z - (o[6] * p.x + o[7] * p.y + o[8] * p.z); return o;
}
function aMul(o, A, B) {      // A after B
  const r = new Float64Array(12);
  for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; r[9 + i] = A[i * 3] * B[9] + A[i * 3 + 1] * B[10] + A[i * 3 + 2] * B[11] + A[9 + i]; }
  o.set(r); return o;
}
// A hand ready to be fitted: its skin (bind space) by digit, and its joints (rag.digits[side] from js/rig.js)
function fitHand(D) {
  if (D.fit) return D.fit;
  const M = D.h.model, n = M.n, byPart = Array.from({ length: 16 }, () => []), main = new Uint8Array(n);
  for (let q = 0; q < n; q++) { let b = 0, bw = 0; for (let c = 0; c < 4; c++) if (M.pw[q * 4 + c] > bw) { bw = M.pw[q * 4 + c]; b = M.pi[q * 4 + c]; } main[q] = b; byPart[b].push(q); }
  // (each digit's points: any with a share in it; the palm's: the hand's own points on the palm side)
  const digit = Array.from({ length: 5 }, () => []);
  for (let q = 0; q < n; q++) { const seen = new Set(); for (let c = 0; c < 4; c++) if (M.pw[q * 4 + c] > 0.02 && M.pi[q * 4 + c] > 0) seen.add(Math.floor((M.pi[q * 4 + c] - 1) / 3)); for (const d of seen) digit[d].push(q); }
  // (the frames a hold is tried in: the scan's own (its palm's facing from the palm and back-of-hand bones), then one
  // taken from the knuckles (across along them, little to first finger; the palm's facing square to them and to the
  // wrist-to-knuckles line). The scan's own facing can lean a long way off the knuckles (Ian's, 25 degrees): a can then
  // met the edge of the hand and the first fingers shut on air beside it; but the knuckles' own can bring the ball of
  // the thumb round onto the thing first (Chloe's). The palm's middle: a third of the way to the fingers' ends, in
  // line with the middle of the knuckles (Lewis's wrist is off to one side of them))
  const F = D.h.frame, mcp = (nm) => new THREE.Vector3(...D.h.fingers[nm].mcp), W0 = new THREE.Vector3(...F.wrist), FA = M.fa;
  const kc = ['index', 'middle', 'ring', 'little'].reduce((v, nm) => v.add(mcp(nm)), new THREE.Vector3()).multiplyScalar(0.25);
  const gw = mcp('index').sub(mcp('little')); gw.addScaledVector(D.along, -gw.dot(D.along)).normalize(); if (gw.dot(D.across) < 0) gw.negate();
  const gn = new THREE.Vector3().crossVectors(D.along, gw).normalize(); if (gn.dot(D.palm) < 0) gn.negate();
  // (the palm (what bears a palm hold): the hand's own points on the palm side that move with the hand alone. Skin by
  // the wrist goes partly with the forearm (rig.js: model.fa, how much), so it moves against the hand as the wrist
  // bends: a palm fitted against that came off a kebab once it was lifted to the mouth)
  // (nor the ball of the thumb: skin that goes partly with the thumb is carried off it as the thumb's put on (Noah's palm
  // left 7mm off a cone, Dylan's and Ethan's off a rod's cork, once their thumbs were round it))
  const thumbSkin = new Set(); for (let q = 0; q < n; q++) { let w = 0; for (let c = 0; c < 4; c++) if (M.pi[q * 4 + c] >= 1 && M.pi[q * 4 + c] <= 3) w += M.pw[q * 4 + c]; if (w > 0.12) thumbSkin.add(q); }
  const frame = (w, nn, along = D.along) => {
    const C = W0.clone().addScaledVector(D.along, 0.36 * F.HL); C.addScaledVector(w, kc.clone().sub(C).dot(w));
    const palm = [];
    for (let q = 0; q < n; q++) { if (main[q] !== 0) continue; const x = M.P[q * 3] - C.x, y = M.P[q * 3 + 1] - C.y, z = M.P[q * 3 + 2] - C.z;
      const al = (M.P[q * 3] - W0.x) * D.along.x + (M.P[q * 3 + 1] - W0.y) * D.along.y + (M.P[q * 3 + 2] - W0.z) * D.along.z;
      if (x * nn.x + y * nn.y + z * nn.z > -0.005 && (FA ? FA[q] < 0.02 : al > 0.18 * F.HL) && !thumbSkin.has(q)) palm.push(q); }
    return { along, across: w, palm: nn, C, sup: palm };
  };
  const frames = [frame(D.across, D.palm)]; if (gw.dot(D.across) < Math.cos(10 * DEG)) frames.push(frame(gw, gn));
  // (and one laid on the palm as it is: the plane the most of the palm and the fingers' roots would lie flat on, tipped
  // from the scan's own palm towards the fingers and either side. Chloe's scan has her fingers bent back, her knuckles
  // two or three centimetres behind its palm: a pastry laid square to that sat on the heel of her hand, 4cm over her
  // fingers, and they shut on the air under it)
  { const L = [], P = M.P; for (let q = 0; q < n; q++) { const b = main[q]; if (b === 0 ? !(FA ? FA[q] < 0.02 : (P[q * 3] - W0.x) * D.along.x + (P[q * 3 + 1] - W0.y) * D.along.y + (P[q * 3 + 2] - W0.z) * D.along.z > 0.18 * F.HL) : b !== 4 && b !== 7 && b !== 10 && b !== 13) continue; L.push(q); }
    const nrm = (th, ph) => new THREE.Vector3().addScaledVector(D.along, Math.sin(th) * Math.cos(ph)).addScaledVector(D.across, Math.sin(ph)).addScaledVector(D.palm, Math.cos(th) * Math.cos(ph));
    const score = (nn) => { let h = -Infinity; for (const q of L) h = Math.max(h, P[q * 3] * nn.x + P[q * 3 + 1] * nn.y + P[q * 3 + 2] * nn.z); let c = 0; for (const q of L) if (h - (P[q * 3] * nn.x + P[q * 3 + 1] * nn.y + P[q * 3 + 2] * nn.z) < 0.006) c++; return c; };
    let bt = 0, bp = 0, bs = -1; for (let th = -16; th <= 36; th += 4) for (let ph = -36; ph <= 36; ph += 4) { const c = score(nrm(th * DEG, ph * DEG)); if (c > bs) { bs = c; bt = th; bp = ph; } }
    const t0 = bt, p0 = bp; for (let th = t0 - 3; th <= t0 + 3; th++) for (let ph = p0 - 3; ph <= p0 + 3; ph++) { const c = score(nrm(th * DEG, ph * DEG)); if (c > bs) { bs = c; bt = th; bp = ph; } }
    const nn = nrm(bt * DEG, bp * DEG).normalize();
    if (L.length && nn.dot(D.palm) < Math.cos(8 * DEG)) { const al = D.along.clone().addScaledVector(nn, -D.along.dot(nn)).normalize(), w = D.across.clone().addScaledVector(nn, -D.across.dot(nn)).addScaledVector(al, -D.across.dot(al)).normalize();
      frames.push({ ...frame(w, nn, al), rest: true }); } }
  // (and the thing tipped up away from the wrist, a fifth and a third of a right angle: a long thing held by its end
  // lies back along the forearm, and a thick wrist held a pastry off the fingers (Oliver's): tipped, it clears it)
  for (const t of [20, 35]) { const c = Math.cos(t * DEG), sn = Math.sin(t * DEG);
    frames.push({ ...frame(D.across, D.palm.clone().multiplyScalar(c).addScaledVector(D.along, sn).normalize(), D.along.clone().multiplyScalar(c).addScaledVector(D.palm, -sn).normalize()), rest: true }); }
  const fing = [...byPart[4], ...byPart[7]], pads = [...byPart[5], ...byPart[6], ...byPart[8], ...byPart[9]];
  // (the thumb's pad: the side its tip moves to as it bends)
  const th = D.h.thumb, padN = new THREE.Vector3(...th.fx).cross(new THREE.Vector3(...th.d)).normalize();
  const thin = byPart.map(l => l.filter((q, i) => i % 2 === 0));      // (every other point: for the thumb's many tries)
  // (the skin that goes partly with the thumb but is mostly the palm's: the ball of the thumb, the web between it and
  // the first finger. The thumb swung or bent carries it too, so it's watched as the thumb moves: a thumb shut round a
  // pint pushed it into the glass)
  const web = digit[0].filter(q => main[q] < 1 || main[q] > 3);
  // (how far each finger's curled in the scan (degrees: its end lifted off the line of the palm, towards its facing):
  // Aidan's and Harry's fingers are a third of a right angle into a fist at rest)
  const rc = [0, 1, 2, 3, 4].map(d => { if (!d) return 0; const v = tipOf(D, d).sub(D.piv[d * 3]); return Math.asin(THREE.MathUtils.clamp(v.dot(D.palm) / v.length(), -1, 1)) / DEG; });
  const roots = [...byPart[4], ...byPart[7], ...byPart[10], ...byPart[13]];      // (the fingers' first bones)
  // (bear: what a thing held in the palm lies on. Hands made again: the ball of the thumb with the palm. Its skin goes
  // with the thumb's base there (the scans' is mostly the hand's), and it stands proud of the palm's hollow as a real
  // one does: left out, a thing was sat on the hollow with the ball 7mm inside it)
  D.fit = { n, main, byPart, bear: D.half ? byPart[0].concat(byPart[1]) : byPart[0], thin, digit, frames, fing, pads, padN, web, rc, roots, all: [...Array(n).keys()] };
  return D.fit;
}
// the fifteen joint turns from the fit's numbers: each finger's spread and three bends, the thumb's swing, pad turn and two bends
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const ROLL_AT_BASE = 0.35;
const _jq = new Float64Array(60), ALLHELD = new Float32Array(5).fill(1);
function jointQs(D, st, out) {
  const th = st.th;
  // the thumb's base: swung (about the line square to where it points and where it's aimed) and its pad turned. The
  // turn is shared between its base and its middle joint (the end of it comes out the same): all of it at the base
  // twisted the web of skin between the thumb and the first finger round with it (the scan's skin there is partly the
  // thumb's base bone's), pulling it into long slivers
  _q1.setFromAxisAngle(th.axis, th.ang * th.p); _v1.copy(th.dir).applyQuaternion(_q1).normalize(); _q2.setFromAxisAngle(_v1, th.roll * th.p * ROLL_AT_BASE); _q2.multiply(_q1);
  out.push(_q2.clone(), new THREE.Quaternion().setFromAxisAngle(th.dir, th.roll * th.p * (1 - ROLL_AT_BASE)).multiply(_q3.setFromAxisAngle(D.ax[1], th.b[0])), new THREE.Quaternion().setFromAxisAngle(D.ax[2], th.b[1]));
  for (let d = 1; d < 5; d++) { const f = st.f[d - 1];
    out.push(new THREE.Quaternion().setFromAxisAngle(D.palm, f.spread).multiply(_q1.setFromAxisAngle(D.ax[d * 3], f.b[0])),
      new THREE.Quaternion().setFromAxisAngle(D.ax[d * 3 + 1], f.b[1]), new THREE.Quaternion().setFromAxisAngle(D.ax[d * 3 + 2], f.b[2])); }
  // (inside what a real hand's joints do, as it's shown: js/fingerrules.js. Not your own hands, seen from your own eyes (js/fparms.js): there the thumb
  // coming all the way round the near side of a can is most of what you see of the hold, and it's kept as it was)
  if (D.own) return out;
  const n = out.length - 15; for (let k = 0; k < 15; k++) { const q = out[n + k]; _jq[k * 4] = q.x; _jq[k * 4 + 1] = q.y; _jq[k * 4 + 2] = q.z; _jq[k * 4 + 3] = q.w; }
  fingerRules(D, _jq, ALLHELD); for (let k = 0; k < 15; k++) out[n + k].fromArray(_jq, k * 4);
  return out;
}
// each part's map (bind space, the hand still)
// (hands made again, js/hands2.js: each joint's half-turn bone a part of its own, 16 on, turned half as far about the
// joint as rig.js syncSkin turns it; the model's xi/xw are a point's shares in those)
const _hq = new THREE.Quaternion();
function partMaps(D, qs) {
  const M = Array.from({ length: D.half ? 31 : 16 }, A3), t = A3(); aId(M[0]);
  for (let d = 0; d < 5; d++) { const m = aId(A3()); for (let s = 0; s < 3; s++) {
      if (D.half) { const q = qs[d * 3 + s], sn = q.w < 0 ? -1 : 1; _hq.set(q.x * sn, q.y * sn, q.z * sn, q.w * sn + 1).normalize(); aMul(M[16 + d * 3 + s], m, aRot(t, _hq, D.piv[d * 3 + s])); }
      aMul(m, m, aRot(t, qs[d * 3 + s], D.piv[d * 3 + s])); M[1 + d * 3 + s].set(m); } }
  return M;
}
// where a skin point is with those maps, then the thing's signed distance to it (T: the thing's place, bind space)
function skinAt(Mod, Ms, q, o) {
  let x = 0, y = 0, z = 0; const px = Mod.P[q * 3], py = Mod.P[q * 3 + 1], pz = Mod.P[q * 3 + 2];
  const PI = Mod.xi && Ms.length > 16 ? Mod.xi : Mod.pi, PW = PI === Mod.xi ? Mod.xw : Mod.pw;
  for (let c = 0; c < 4; c++) { const w = PW[q * 4 + c]; if (!(w > 0)) continue; const m = Ms[PI[q * 4 + c]];
    x += w * (m[0] * px + m[1] * py + m[2] * pz + m[9]); y += w * (m[3] * px + m[4] * py + m[5] * pz + m[10]); z += w * (m[6] * px + m[7] * py + m[8] * pz + m[11]); }
  o[0] = x; o[1] = y; o[2] = z; return o;
}
const _p3 = [0, 0, 0];
function sdT(S, T, s, p) {      // T: { R (rows), t }: bind = R (s x) + t
  const R = T.R, dx = p[0] - T.t[0], dy = p[1] - T.t[1], dz = p[2] - T.t[2];
  return s * sd(S, (R[0] * dx + R[3] * dy + R[6] * dz) / s, (R[1] * dx + R[4] * dy + R[7] * dz) / s, (R[2] * dx + R[5] * dy + R[8] * dz) / s);
}
// (how far a point is inside it, 0 if it isn't: a point outside its box can't be in it, so not measured (most of a hand
// round something is nowhere near the inside of it: a fit measured each of them, every try))
function penT(S, T, s, p) {
  const R = T.R, dx = p[0] - T.t[0], dy = p[1] - T.t[1], dz = p[2] - T.t[2], b = S.box;
  const x = (R[0] * dx + R[3] * dy + R[6] * dz) / s, y = (R[1] * dx + R[4] * dy + R[7] * dz) / s, z = (R[2] * dx + R[5] * dy + R[8] * dz) / s;
  if (x < b.min.x || x > b.max.x || y < b.min.y || y > b.max.y || z < b.min.z || z > b.max.z) return 0;
  return Math.min(0, s * sd(S, x, y, z));
}
function minSD(D, S, T, s, Ms, list, stop = -Infinity) { const Mod = D.h.model; let m = Infinity; for (const q of list) { const d = sdT(S, T, s, skinAt(Mod, Ms, q, _p3)); if (d < m) { m = d; if (m <= stop) break; } } return m; }
// (the same, kept cheaply over many small moves: each point's last distance, less the most anything could have moved
// since (moved()), is a floor under its distance now, and only the points whose floor is under the nearest so far are
// measured again. Exact, at a fraction of the cost: most of a hand is well clear of what it holds)
function tracker(D, S, T, s, list, R) {
  const n = list.length, lb = new Float64Array(n).fill(-Infinity), fl = new Float64Array(n), ord = new Array(n), Mod = D.h.model; let drift = 0;
  // (R: each point's distance from each of three joints, and moved() given each joint's turn: a floor per point, the
  // distance at its last measure less its own most possible move since)
  const dj = [0, 0, 0], lo = (i) => (R ? lb[i] - (R[i * 3] * dj[0] + R[i * 3 + 1] * dj[1] + R[i * 3 + 2] * dj[2]) : lb[i] - drift);
  return {
    moved(d) { if (R) { dj[0] += d[0]; dj[1] += d[1]; dj[2] += d[2]; } else drift += d; },
    // (nearest first by floor, and done once the next floor is past the nearest measured: the fewest measured for the exact least)
    min(Ms) {
      for (let i = 0; i < n; i++) { fl[i] = lo(i); ord[i] = i; }
      ord.sort((a, b) => fl[a] - fl[b]);
      let best = Infinity;
      for (let j = 0; j < n; j++) { const i = ord[j]; if (fl[i] >= best) break; const d = sdT(S, T, s, skinAt(Mod, Ms, list[i], _p3)); if (R) lb[i] = d + R[i * 3] * dj[0] + R[i * 3 + 1] * dj[1] + R[i * 3 + 2] * dj[2]; else lb[i] = d + drift; if (d < best) best = d; }
      return best; },
    // (only whether any of it is nearer than g: points whose floor is past g not measured, and done at the first that is)
    below(Ms, g) {
      for (let i = 0; i < n; i++) { if (lo(i) >= g) continue; const d = sdT(S, T, s, skinAt(Mod, Ms, list[i], _p3)); if (R) lb[i] = d + R[i * 3] * dj[0] + R[i * 3 + 1] * dj[1] + R[i * 3 + 2] * dj[2]; else lb[i] = d + drift; if (d < g) return true; }
      return false; } };
}
// (each point of a finger's bone k: how far it is from each of the finger's three joints (bind space, a tenth over and
// two millimetres more, for the bend changing it), nought for a joint past the one after its own bone, which can't move it)
function jointRad(D, fit, d, k, L, tag = '') {
  const key = d * 3 + k + tag, c = fit.rad || (fit.rad = {}); if (c[key]) return c[key];
  const P = D.h.model.P, R = new Float32Array(L.length * 3);
  for (let i = 0; i < L.length; i++) for (let j = 0; j < 3; j++) { if (j > k + 1) continue; const pv = D.piv[d * 3 + j], q = L[i];
    R[i * 3 + j] = Math.hypot(P[q * 3] - pv.x, P[q * 3 + 1] - pv.y, P[q * 3 + 2] - pv.z) * 1.1 + 0.002; }
  return (c[key] = R);
}
// the hand's axes by name (bind space)
// (a handle across the palm runs slantwise, from the heel of the hand to the web of the thumb: Napier's power grip)
function tilted(D, f1, spec) {
  if (spec.tilt) { const a = D.along.clone().addScaledVector(f1, -D.along.dot(f1)).normalize(), t = spec.tilt * DEG; f1.multiplyScalar(Math.cos(t)).addScaledVector(a, Math.sin(t)).normalize(); }
  // (a cone's side flat to the palm: its axis leant away from the palm by half the cone's angle)
  if (spec.lean) { const n = D.palm.clone().addScaledVector(f1, -D.palm.dot(f1)).normalize(), t = spec.lean * DEG; f1.multiplyScalar(Math.cos(t)).addScaledVector(n, Math.sin(t)).normalize(); }
  return f1;
}
function hAx(D, nm) { const s = nm[0] === '-' ? -1 : 1, k = nm.replace(/^[+-]/, ''); const v = k === 'a' ? D.along : k === 'w' ? D.across : D.palm; return v.clone().multiplyScalar(s); }
const IAX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const axTo = (nm, o) => o.copy(IAX[nm[nm.length - 1]]).multiplyScalar(nm[0] === '-' ? -1 : 1);      // (iAx into one there already)
function iAx(nm) { const s = nm[0] === '-' ? -1 : 1; return IAX[nm.replace(/^[+-]/, '')].clone().multiplyScalar(s); }
// the thing's point a hold is centred on (its own frame, at scale 1)
export function holdPoint(spec, S, out = new THREE.Vector3()) {
  if (spec.abs) return out.set(...spec.abs);
  const b = S.box; return out.set(b.min.x + (b.max.x - b.min.x) * spec.pt[0], b.min.y + (b.max.y - b.min.y) * spec.pt[1], b.min.z + (b.max.z - b.min.z) * spec.pt[2]);
}
// (a point of the thing's box, from fractions of it, or metres for a thing placed by absolute points)
function boxPoint(spec, S, f, out = new THREE.Vector3()) { return spec.abs ? out.set(...f) : holdPoint({ pt: f }, S, out); }
// (an affine map on a point, and on a direction)
function aPt(m, v, out = new THREE.Vector3()) { return out.set(m[0] * v.x + m[1] * v.y + m[2] * v.z + m[9], m[3] * v.x + m[4] * v.y + m[5] * v.z + m[10], m[6] * v.x + m[7] * v.y + m[8] * v.z + m[11]); }
function aDir(m, v, out = new THREE.Vector3()) { return out.set(m[0] * v.x + m[1] * v.y + m[2] * v.z, m[3] * v.x + m[4] * v.y + m[5] * v.z, m[6] * v.x + m[7] * v.y + m[8] * v.z); }
// (the turn taking the thing's axis e1 onto the hand's f1, and e2 as near onto f2 as it then can: its rows)
// (roll: the thing rolled so many degrees in the hand about its m1 axis, towards the fingertips; eatSpec)
function rolled(spec, D) { const v = iAx(spec.m2[0]); return spec.roll ? v.applyAxisAngle(iAx(spec.m1[0].replace('-', '+')), -spec.roll * DEG * D.h.frame.thumbSign) : v; }
function rowsFrom(e1, f1, e2, f2) {
  e1 = e1.clone().normalize(); f1 = f1.clone().normalize();
  e2 = e2.clone().addScaledVector(e1, -e2.dot(e1)).normalize(); f2 = f2.clone().addScaledVector(f1, -f2.dot(f1)).normalize();
  const e3 = e1.clone().cross(e2), f3 = f1.clone().cross(f2), R = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = f1.getComponent(i) * e1.getComponent(j) + f2.getComponent(i) * e2.getComponent(j) + f3.getComponent(i) * e3.getComponent(j);
  return R;
}
const rowsMul = (R, v) => new THREE.Vector3(R[0] * v.x + R[1] * v.y + R[2] * v.z, R[3] * v.x + R[4] * v.y + R[5] * v.z, R[6] * v.x + R[7] * v.y + R[8] * v.z);
// (where a line from p (bind space) along dir comes out of the thing: the first point outside it after being in it)
function exitAlong(S, T, s, p, dir, max = 0.3) {
  const q = [0, 0, 0]; let inside = false;
  for (let t = 0; t <= max; t += 0.0015) { q[0] = p.x + dir.x * t; q[1] = p.y + dir.y * t; q[2] = p.z + dir.z * t;
    if (sdT(S, T, s, q) < 0) inside = true; else if (inside) return new THREE.Vector3(q[0], q[1], q[2]); }
  return null;
}
const tipOf = (D, d) => new THREE.Vector3(...(d ? D.h.fingers[DIGITS_F[d]].tip : D.h.thumb.tip));
// what a finger does in this hold (a pinch's own fingers pinch, whatever else the hold says)
const modeOf = (spec, d) => (spec.site === 'pinch' && (spec.pf || []).includes(d) ? (spec.lat ? MODES.keep : MODES.pinch) : MODES[spec.dig[d]] || MODES.rest);
// FIT a hold: D the hand (rag.digits[side]), S the thing's surface, spec its hold, s its size. Returns the joint turns
// (60 numbers), its place in the hand (bind space), and how well it sits (its deepest point in the thing, the fingers
// left off it)
export function fitGrip(D, S, spec, s = 1) {
  _pads = !!spec.pads;
  const fit = fitHand(D), Mod = D.h.model, HL = D.HL, t0 = performance.now(), n0 = SDN;
  // (a hold on one side of something two-sided (a bag's two handles): the other side for the other hand)
  if (spec.flip != null && D.h.frame.thumbSign < 0) { spec = { ...spec, pt: spec.pt.slice() }; spec.pt[spec.flip] = 1 - spec.pt[spec.flip]; }
  const gp = holdPoint(spec, S).multiplyScalar(s), need = [1, 2, 3, 4].filter(d => modeOf(spec, d).need);
  // (open: the fingers opened flat to take it, as a hand does on its way to something: one curled in the scan
  // (Oliver's, Connor's, a third of a right angle) is in the way of it, the root of it inside a bottle)
  // (and one bent back in the scan (Chloe's, a quarter of a right angle at the knuckle): brought into line with the palm
  // to begin with, as a hand's are on the way to something, never left bent back)
  const start = (open) => ({ th: thumbStart(D), f: [0, 1, 2, 3].map(k => ({ spread: -(spec.spread[k] || 0) * DEG * D.h.frame.thumbSign, b: [(open ? -fit.rc[k + 1] : Math.max(0, -fit.rc[k + 1])) * DEG, 0, 0] })) });
  // (from well clear to the first touch along N, then halved down to a tenth of a millimetre: each step no bigger than
  // the gap left, so it never passes through a thin sheet)
  // (a hold off the palm (off: an orange in the fingertips) is brought to the touch first, then out by that much: the
  // surface's distance is exact only within a cell of it (sd), so a point further off reads a cell off and stopped the
  // way in at the edge of the thing's box (Chloe's orange: 2.5cm off her palm, her fingers shut on the air under it))
  const approach = (T, base, N, trackers, g = GAP, off = 0) => {
    const put = (o) => { T.t[0] = base.x + N.x * o; T.t[1] = base.y + N.y * o; T.t[2] = base.z + N.z * o; };
    let oAt = null; const Ms = trackers.Ms;
    const near = (o) => { put(o); if (oAt !== null) for (const t of trackers.list) t.moved(Math.abs(o - oAt)); oAt = o; let m = Infinity; for (const t of trackers.list) m = Math.min(m, t.min(Ms)); return m; };
    let hi = 0.25, lo = null; for (let o = hi, it = 0; o > -0.08 && it < 400; it++) { const dd = near(o); if (dd < g) { lo = o; break; } hi = o; o -= Math.min(0.05, Math.max(0.0005, dd - 0.8 * g)); }
    if (lo == null) lo = hi - 0.004;
    for (let it = 0; it < 12; it++) { const m = (hi + lo) / 2; if (near(m) < g) lo = m; else hi = m; }
    put(hi + off);
  };
  // ---- A POWER GRASP: the thing turned into the hand (its two named axes onto the hand's), set on the part of the hand
  // that bears it (the palm's middle, or the fingers' first bones), brought in along the palm's facing until it
  // touches; the thumb aimed, the fingers shut on it
  const siteF = spec.site === 'fingers' ? siteOf(D, [4, 7], [0.25, 0.7]) : null;
  const attempt = (shift, Fr, bound = Infinity, side = 0, open = false) => {
    const Rr = rowsFrom(iAx(spec.m1[0]), tilted(Fr, hAx(Fr, spec.m1[1]), spec), rolled(spec, D), hAx(Fr, spec.m2[1])), rg = rowsMul(Rr, gp);
    const support = spec.site === 'palm' ? Fr.sup : fit.fing, T = { R: Rr, t: [0, 0, 0] }, N = Fr.palm;
    const st = start(open), Ms = partMaps(D, jointQs(D, st, [])), trk = [tracker(D, S, T, s, support), tracker(D, S, T, s, fit.bear)];
    if (open) trk.push(tracker(D, S, T, s, fit.roots));
    approach(T, (siteF || Fr.C).clone().addScaledVector(Fr.along, shift + (spec.slide || 0) * HL).addScaledVector(Fr.across, side).sub(rg), N, { Ms, list: trk }, GAP, (spec.off || 0) * s);
    thumbAim(D, fit, spec, st, T, s, S);
    const res = { contact: [], pen: 0 };
    // (one that can't leave fewer off than the best so far: given up as soon as it can't. The first and little fingers
    // first: the ones most often off it)
    let off = 0; for (const d of [1, 4, 2, 3]) { const md = modeOf(spec, d); if (md.from) { const f = st.f[d - 1]; f.b[0] += md.from[0] * DEG; f.b[1] = md.from[1] * DEG; f.b[2] = md.from[2] * DEG; } closeFinger(D, fit, S, T, s, st, d, modeOf(spec, d), res); if (need.includes(d) && res.tuck && res.tuck.includes(d) && ++off >= bound) return { missed: Infinity }; }
    settle(D, fit, S, T, s, st, spec, res);
    // (the fingers shut draw the palm's skin by the knuckles with them, off a glass's side: the thing brought in again
    // until the palm, or any of the hand, touches, then the fingers shut on it again)
    // (and the other way: the fingers shut can draw the palm's skin by the knuckles into it (its skin goes partly with
    // them): taken back out along the palm's facing until none of the palm's inside it, the fingers shut on it again)
    if (spec.site === 'palm' && !spec.off) for (let round = 0; round < 3; round++) { let moved = 0;
      for (let it = 0; it < 8; it++) { const Ms2 = partMaps(D, jointQs(D, st, [])), g = Math.min(minSD(D, S, T, s, Ms2, support), minSD(D, S, T, s, Ms2, fit.bear)) - GAP;
        if ((g >= 0 && g < 0.0002) || (g < 0 && g > -0.0003) || moved + g > 0.01) break; T.t[0] -= N.x * g; T.t[1] -= N.y * g; T.t[2] -= N.z * g; moved += g; }
      if (!moved) break; settle(D, fit, S, T, s, st, spec, res); }
    // (and how deep any of the hand bar the thumb (not on it yet) is inside it: where it's set, the root of a finger can
    // be (Connor's little finger in a hot dog's bun) where no bending gets it out)
    const Ms3 = partMaps(D, jointQs(D, st, [])); let pen = 0; for (let p = 0; p < 16; p++) if (p < 1 || p > 3) for (const q of fit.byPart[p]) pen = Math.min(pen, penT(S, T, s, skinAt(Mod, Ms3, q, _p3)));
    // (and whether the palm's own skin was left off it, when the palm bears it: only whether, so it stops at the first point on it)
    const pgap = spec.site === 'palm' && !spec.off ? minSD(D, S, T, s, Ms3, Fr.sup, PGAP) : 0;
    return { T, st, res, Fr, shift, side, pen: -pen, pgap, missed: need.filter(d => (res.tuck || []).includes(d)).length, gapC: sdT(S, T, s, Fr.C.toArray()) };
  };
  // (an attempt's faults: each finger left off it (shut beside it), and worse than two of those, skin more than 2mm
  // inside it (Oliver's beer was taken by three fingers with the root of the little one inside it, over two))
  // (and a palm that bears it left off it by more than a touch (Noah's round a cone, Dylan's and Ethan's on a rod's cork,
  // their fingers shut on it and the palm a few millimetres off): worse than a fit with the palm on it, better than a finger off)
  const bad0 = (X) => X.missed + (X.pen > 0.002 ? 2.5 : 0), bad = (X) => bad0(X) + (X.pgap > PGAP ? 0.6 : 0);
  // ---- A PRECISION GRASP: the fingers shaped first (as a hand is on its way to something small), then the thing
  // brought onto their pads (or the side of the first finger, a key pinch): its face to them, its body out past the
  // fingertips, its edge (the hold point) a little short of them; the thumb onto the far face, where a line from the pads
  // through the thing comes out
  const attemptPinch = (k = 1, open = false, out = false) => {
    const Fr = fit.frames[0], pf = spec.pf || [1, 2], pre = (spec.pre || [35, 35, 15]).map(x => x * DEG * k), st = start(open);
    for (let d = 1; d < 5; d++) { const b0 = st.f[d - 1].b[0]; st.f[d - 1].b = pf.includes(d) ? pre.slice() : (out ? [70, 85, 55] : modeOf(spec, d).pre || [0, 0, 0]).map(x => x * DEG); st.f[d - 1].b[0] += b0; }
    const Ms = partMaps(D, jointQs(D, st, [])), lat = !!spec.lat, list = lat ? [1] : pf;
    const P = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
    for (const d of list) {
      const seg = lat ? 1 : 2, pi = 1 + d * 3 + seg, m = Ms[pi], a0 = aPt(m, D.piv[d * 3 + seg]), a1 = aPt(m, seg < 2 ? D.piv[d * 3 + seg + 1] : tipOf(D, d));
      const nd = aDir(m, lat ? D.across : D.palm).normalize(), mid = a0.clone().lerp(a1, lat ? 0.5 : 0.62);
      let r = 0; for (const q of fit.byPart[pi]) { const p = skinAt(Mod, Ms, q, _p3); r = Math.max(r, (p[0] - mid.x) * nd.x + (p[1] - mid.y) * nd.y + (p[2] - mid.z) * nd.z); }
      P.add(mid.addScaledVector(nd, r)); u.add(nd); v.add(a1.sub(a0).normalize());
    }
    P.multiplyScalar(1 / list.length); u.normalize();
    // (a key pinch: the thing out forward from the bent first finger's side, as a key from a fist)
    if (lat) v.copy(D.along);
    v.addScaledVector(u, -v.dot(u)); if (v.lengthSq() < 1e-6) v.copy(D.palm).addScaledVector(u, -D.palm.dot(u)); v.normalize();
    const Rr = rowsFrom(iAx(spec.face || '-y'), u.clone().negate(), iAx(spec.into || '-x'), v), T = { R: Rr, t: [0, 0, 0] };
    // (the thumb left out of it: it isn't there yet)
    const parts = []; for (let p = 0; p < 16; p++) if (p < 1 || p > 3) parts.push(...fit.byPart[p]);
    // (in from the open front of the hand: pads bent far enough to face the palm would draw it in across the palm)
    const N = u.clone().addScaledVector(D.palm, Math.max(0, 0.35 - u.dot(D.palm))).normalize();
    approach(T, P.clone().addScaledVector(v, -(spec.depth == null ? 0.012 : spec.depth) * s).sub(rowsMul(Rr, gp)), N, { Ms, list: [tracker(D, S, T, s, parts)] });
    // (how far the pads were left off it: the way in can meet the palm first, the pads curled to face back over it, and
    // leave it centimetres off them)
    let padGap = Infinity; for (const d of list) padGap = Math.min(padGap, minSD(D, S, T, s, Ms, fit.byPart[1 + d * 3 + (lat ? 1 : 2)]));
    // (what it met first, when the pads were left off it: one of the fingers not pinching it is in its way)
    let by = -1; if (padGap > 0.025) { let bd = Infinity; for (const q of parts) { const d = sdT(S, T, s, skinAt(Mod, Ms, q, _p3)); if (d < bd) { bd = d; by = fit.main[q]; } } }
    if (padGap > 0.025 && k > 0.2) return { padGap, by };
    const A = exitAlong(S, T, s, P, u) || P.clone().addScaledVector(u, 0.03);
    thumbAim(D, fit, spec, st, T, s, S, A.addScaledVector(u, 0.002));
    const res = { contact: [], pen: 0 };
    for (const d of [...pf, ...[1, 2, 3, 4].filter(x => !pf.includes(x))]) closeFinger(D, fit, S, T, s, st, d, modeOf(spec, d), res);
    settle(D, fit, S, T, s, st, spec, res);
    return { T, st, res, Fr, missed: need.filter(d => (res.tuck || []).includes(d)).length, gapC: 0, u, padGap, by, k };
  };
  let A;
  // (the pads shaped for it can face back over the palm, and the way in meet the palm first, in a hand whose fingers are
  // curled or bent back in the scan (Ian's and Chloe's left a sprout by the wrist): opened out further, as a hand is for
  // something bigger, until the pads meet it)
  if (spec.site === 'pinch') {
    const other = (X) => X.by >= 4 && !(spec.pf || [1, 2]).includes(Math.floor((X.by - 1) / 3));
    let ob = false; for (const k of [1, 0.6, 0.3, 0]) { A = attemptPinch(k); ob = ob || other(A); if (A.T) break; }
    // (kept off the pads by the fingers that aren't pinching it, shaped for it (a banknote across Tommy's ring and little
    // fingers) and left on the ends of the fingers held out straight, out of the thumb's reach: those fingers shut into
    // the palm out of its way, and the pads shaped again)
    if (ob && (!A.k || bad(A))) for (const k of [1, 0.6, 0.3]) { const B = attemptPinch(k, false, true); if (!B.T) continue; A = B; break; }
    // (and the fingers it's on still off it, in a hand curled in the scan (Harry's, Aidan's: a dart's barrel was left
    // in the air over the pads, bent back over the palm): shaped again from the fingers straight, as a hand opens out
    // on its way to something small)
    if (A.missed && A.missed >= need.filter(d => (spec.pf || [1, 2]).includes(d)).length && fit.rc.some(x => x > 8)) for (const k of [1, 0.6, 0.3, 0]) { const B = attemptPinch(k, true); if (!B.T) continue; if (bad(B) < bad(A)) A = B; break; }
  } else {
    // (a thin thing (a churro) in the middle of the palm: the fingers shut in front of it, never round it. Tried again
    // further along the palm, towards the crease at the fingers' roots, where a thin handle sits in a fist)
    // (and a finger left off it in the scan's own frame: tried in the knuckles' (fitHand))
    // (between the two frames' that leave as many off: the one with the palm's middle nearer it)
    A = attempt(0, fit.frames[0]);
    // (fixed: the hand set where the hold says and nowhere else. A pistol's other hand goes round the firing hand's
    // fingers (sndguns.js cupGrip): slid along or across the palm for one more finger on, it came up under the trigger
    // guard in one view and not the other)
    const shifts = spec.fixed ? [] : spec.site === 'palm' ? [0, 0.05, 0.1, 0.15] : [0];
    for (const sh of shifts) for (const Fr of fit.frames) {
      if (!bad0(A) || Fr.rest) break; if (!sh && Fr === fit.frames[0]) continue;
      const B = attempt(sh * HL, Fr, Math.ceil(bad(A)) + (sh ? 0 : 1)); if (bad(B) < bad(A) || (!sh && bad(B) === bad(A) && B.gapC < A.gapC - 0.002)) A = B; }
    // (still a finger off it: off its end (a big hand low on a soft drink's cup, the little finger under its bottom), or
    // the stalk held off the palm by what's beyond it (a broccoli's head against the first finger in Lewis's): slid
    // along its length across the hand, towards the fingers left off it first, then the other way)
    // (skin still inside it: tried once more with the hand opened flat first)
    if (A.pen > 0.002 && !spec.fixed) { const B = attempt(A.shift, A.Fr, Math.ceil(bad(A)), A.side, true); if (bad(B) < bad(A)) A = B; }
    // (all on it but the palm a few millimetres off (Noah's round a cone, Ethan's on a rod's cork): slid the way that most
    // often put it on, then a little the other (Chloe's banana), no further once it's slid off its end (all six both ways
    // made one fit in twenty a slow one, for a few more on))
    if (bad(A) && spec.m1[1] === 'w' && !spec.fixed) {
      const tk = A.res.tuck || [], lo = tk.some(d => d >= 3), hi = tk.some(d => d <= 2), pal = !A.missed && A.pen <= 0.002;
      for (const sg of pal ? [-1, 1] : lo && !hi ? [-1, 1] : [1, -1]) for (const f of (pal && sg > 0 ? [0.07] : [0.07, 0.14, 0.21])) {
        if (!bad(A)) break; const B = attempt(A.shift, A.Fr, Math.ceil(bad(A)), sg * f * HL); if (pal && !B.T) break; if (bad(B) < bad(A)) A = B; }
    }
    // (last, with fewer than two fingers on it or two or more off it: the palm laid on it as the palm is, or the thing
    // tipped up off the wrist (fitHand: rest), kept for two more fingers on it (one more can cost the palm's touch).
    // A hand scanned with its fingers bent back (Chloe's), a thick wrist (Oliver's))
    const few = (X) => need.length - X.missed < Math.min(2, need.length) || X.missed >= 2;
    if (few(A)) for (const Fr of fit.frames) if (Fr.rest) for (const sh of shifts) { if (!few(A)) break; const B = attempt(sh * HL, Fr, Math.ceil(bad(A)));
      if (bad(B) < bad(A) && (need.length - A.missed < Math.min(2, need.length) || B.missed <= A.missed - 2)) A = B; }
  }
  const { T, st, res } = A, job = spec.dig[0];
  const thumbAt = () => { const Ms2 = partMaps(D, jointQs(D, st, [])); return [minSD(D, S, T, s, Ms2, fit.byPart[1]), minSD(D, S, T, s, Ms2, fit.byPart[2]), minSD(D, S, T, s, Ms2, fit.byPart[3])]; };
  const thumbIn = () => Math.min(...thumbAt()) < -0.0005 || webGap(D, fit, S, T, s, st) < GAP;
  const deepest = () => { const Ms2 = partMaps(D, jointQs(D, st, [])); let m = 0; for (let k = 0; k < fit.n; k++) m = Math.min(m, penT(S, T, s, skinAt(Mod, Ms2, k, _p3))); return -m; };
  // ---- the thumb: put where its job says, then bent onto it
  const thumbOn = () => {
    const aim = st.th.A;
    // (hands made again, round a glass: the ball of the thumb comes round with the thumb and would go into the glass. The
    // glass is moved off it as the thumb's swept (sweepThumb: as it is in a real hand, on the ball of the thumb and the
    // fingers), then the fingers shut on it again and the thumb's two joints bent onto it again. Something that would
    // have to move more than BALL_OUT (in all, off the palm): held as it was, the sweep stopped by the ball)
    const soft = D.half && job === 'wrap' && aim, was = soft ? { pg: minSD(D, S, T, s, partMaps(D, jointQs(D, st, [])), fit.byPart[0]), t: T.t.slice(), th: copyOf(st.th), f: st.f.map(copyOf), contact: res.contact.slice(), tuck: res.tuck && res.tuck.slice() } : null;
    _ballIn = soft ? BALL_OUT[0] : 0; _shift = 0; _swept = null; closeThumb(D, fit, S, T, s, st, spec, res, A.u); _ballIn = 0;
    if (soft && _shift > 0) { const N = A.Fr.palm; let M2 = partMaps(D, jointQs(D, st, []));
      // (the ball of the thumb's furthest into the thing part of the way round, and the thing's moved for that: further
      // than where the thumb ends up needs. Brought back towards where it was until the ball, the web or the palm's on
      // it again; the thumb, put on it where it was, is then swung back out until it's clear of it again)
      { const end = T.t.slice(), clear = (f) => { for (let k = 0; k < 3; k++) T.t[k] = end[k] + (was.t[k] - end[k]) * f; return Math.min(minSD(D, S, T, s, M2, fit.byPart[1]), webGap(D, fit, S, T, s, st, M2), minSD(D, S, T, s, M2, fit.byPart[0])) >= 0.7 * GAP; };
        let lo = 0, hi = 1; if (clear(1)) lo = 1; else for (let it = 0; it < 9; it++) { const m = (lo + hi) / 2; if (clear(m)) lo = m; else hi = m; } clear(lo);
        if (_swept) { for (let k = 0, psi = _swept.psi; k < 30 && _swept.at(psi) < GAP; k++) psi += 2 * DEG; M2 = partMaps(D, jointQs(D, st, [])); } }
      const off = Math.abs((T.t[0] - was.t[0]) * N.x + (T.t[1] - was.t[1]) * N.y + (T.t[2] - was.t[2]) * N.z); _shift = Math.hypot(T.t[0] - was.t[0], T.t[1] - was.t[1], T.t[2] - was.t[2]);
      if (_shift >= BALL_OUT[0] || off > BALL_OUT[1] || Math.min(minSD(D, S, T, s, M2, fit.byPart[1]), webGap(D, fit, S, T, s, st, M2)) < -0.001 || (spec.site === 'palm' && !spec.off && minSD(D, S, T, s, M2, fit.byPart[0]) > Math.max(GAP, was.pg) + BALL_OUT[2])) { T.t = was.t; st.th = was.th; st.f = was.f; res.contact = was.contact; res.tuck = was.tuck; closeThumb(D, fit, S, T, s, st, spec, res, A.u); }
      else { res.out = _shift; res.contact = res.contact.filter(c => c.d !== 0); settle(D, fit, S, T, s, st, spec, res); st.th.b = [0, 0]; closeThumb(D, fit, S, T, s, st, spec, res, A.u, true); } }
    // (one that should be on it and isn't, or is on it a long way from where it should be, or is inside it (where it
    // started: the ball of the thumb in a broccoli's head): searched for, every way it can swing; failing that, shut
    // alongside the first finger (never left sticking out in the air))
    const wants = job !== 'rest' && job !== 'side'; if (wants && aim && !D.own && (stopped(D, st) || overRim(D, S, T, s, st, spec) > 0.004)) { const c0 = res.contact.filter(c => c.d !== 0); if (lastThumb(D, fit, S, T, s, st, spec, aim, res, 0.001, 9)) res.contact = [...c0, { d: 0, seg: 2 }]; }
    let tm = thumbAt();
    // (its root on it, its end bent as far as the hold bends it and still off a thin thing (Lewis's round a beer's
    // neck): bent on, as far as a thumb bends, until its end's on it)
    if (wants && Math.min(tm[1], tm[2]) >= GAP + 0.001 && Math.min(...tm) > -0.0005) {
      const b0 = st.th.b.slice(), lim = [55 * DEG, 80 * DEG], hit = () => { tm = thumbAt(); return Math.min(tm[1], tm[2]) < GAP || Math.min(...tm) < 0; };
      let pb = b0.slice(), got = false;
      for (let it = 0; it < 16 && !got; it++) { const nb = [Math.min(lim[0], pb[0] + 2.5 * DEG), Math.min(lim[1], pb[1] + 3.5 * DEG)]; if (nb[0] === pb[0] && nb[1] === pb[1]) break; st.th.b = nb;
        if (hit()) { let a = 0, b = 1; for (let h = 0; h < 6; h++) { const t = (a + b) / 2; st.th.b = [pb[0] + (nb[0] - pb[0]) * t, pb[1] + (nb[1] - pb[1]) * t]; if (hit()) b = t; else a = t; } st.th.b = [pb[0] + (nb[0] - pb[0]) * a, pb[1] + (nb[1] - pb[1]) * a]; got = true; } else pb = nb; }
      tm = thumbAt(); if (!got || webGap(D, fit, S, T, s, st) < GAP || Math.min(tm[1], tm[2]) >= GAP + 0.001) { st.th.b = b0; tm = thumbAt(); } else res.contact.push({ d: 0, seg: 2 });
    }
    const inside = Math.min(...tm) < -0.0005 || webGap(D, fit, S, T, s, st) < GAP, on = Math.min(tm[1], tm[2]) < GAP + 0.001;
    const far = on && aim && job !== 'wrap' && job !== 'oppose' ? thumbTip(D, st).distanceTo(aim) : on ? 0 : Infinity;
    if (inside || (wants && (!on || far > 0.12 * HL))) {
      const keep = on && !inside ? { axis: st.th.axis.clone(), ang: st.th.ang, roll: st.th.roll, p: st.th.p, b: st.th.b.slice(), dir: st.th.dir.clone(), contact: res.contact.slice() } : null;
      if (!searchThumb(D, fit, S, T, s, st, aim || thumbTip(D, st), res, keep ? far : Infinity)) {
        if (keep) { Object.assign(st.th, { axis: keep.axis, ang: keep.ang, roll: keep.roll, p: keep.p, b: keep.b, dir: keep.dir }); res.contact = keep.contact; }
        else if (D.own || !wants || !lastThumb(D, fit, S, T, s, st, spec, aim || thumbTip(D, st), res, 0.0015)) { tuckThumb(D, fit, S, T, s, st); if (D.own || Math.min(...thumbAt()) > -0.002 || !lastThumb(D, fit, S, T, s, st, spec, aim || thumbTip(D, st), res, -Math.min(...thumbAt()))) (res.tuck || (res.tuck = [])).push(0); }
      }
    }
  };
  thumbOn();
  // (the ball of the thumb can be what the palm bore it on at first (its skin's mostly the hand's), then go with the
  // thumb as that's put on it: Ronnie's palm was left a centimetre off a broccoli's stalk. Brought in along the palm's
  // facing till the palm's on it again, the fingers shut on it again; kept only if the thumb's still clear of it)
  if (spec.site === 'palm' && !spec.off && !res.out) {      // (res.out: the thing's on the ball of the thumb, moved out to it above)
    const sup = A.Fr.sup, N = A.Fr.palm, pg = () => { const M2 = partMaps(D, jointQs(D, st, [])); return Math.min(minSD(D, S, T, s, M2, sup), minSD(D, S, T, s, M2, fit.bear)) - GAP; };
    // (and if the thumb's then in it (round a pint, Aidan's: it was shut round where the glass was), put on it again
    // from where it started; still in it, all of it put back. Twice: the thumb put on again can take the ball of the
    // thumb off it again)
    for (let round = 0; round < 2; round++) {
      let g = pg(); if (g <= 0.001) break;
      const pen0 = deepest(), was = { t: T.t.slice(), th: copyOf(st.th), f: st.f.map(copyOf), contact: res.contact.slice(), tuck: res.tuck && res.tuck.slice() };
      const thOn = () => { const m = thumbAt(); return Math.min(m[1], m[2]) < GAP + 0.001; }, on0 = thOn();
      for (let it = 0, moved = 0; it < 40 && g > 0.0002 && moved + g < 0.02; it++) {      // (each step the gap left: never through it, slower where it meets the palm aslant)
        T.t[0] -= N.x * g; T.t[1] -= N.y * g; T.t[2] -= N.z * g; moved += g; g = pg(); }
      settle(D, fit, S, T, s, st, spec, res);
      // (or the thumb left off it as it went in (Dylan's, 6mm off a broccoli's stalk): put on it again too)
      if (thumbIn() || (on0 && !thOn())) { res.contact = res.contact.filter(c => c.d !== 0); if (res.tuck) res.tuck = res.tuck.filter(x => x !== 0);
        st.th = thumbStart(D); thumbAim(D, fit, spec, st, T, s, S); thumbOn(); settle(D, fit, S, T, s, st, spec, res); }
      // (nor anything else in it: brought in under the palm, the root of a finger can go into it (Aidan's little finger
      // into a cone) where no bending gets it out)
      // (the thumb in it still, the palm on it: the thumb tucked in beside it instead, the palm left on it (a remade thumb's
      // round over a burger or a phone: Alfie's palm was left 4mm off them))
      if (thumbIn() && deepest() <= Math.max(0.001, pen0 + 0.0002)) { res.contact = res.contact.filter(c => c.d !== 0); st.th = thumbStart(D); tuckThumb(D, fit, S, T, s, st); (res.tuck || (res.tuck = [])).push(0); settle(D, fit, S, T, s, st, spec, res); }
      if (thumbIn() || deepest() > Math.max(0.001, pen0 + 0.0002)) { T.t = was.t; st.th = was.th; st.f = was.f; res.contact = was.contact; res.tuck = was.tuck; break; }
    }
  }
  settle(D, fit, S, T, s, st, spec, res);
  const qs = jointQs(D, st, []), q = new Float32Array(60); qs.forEach((x, i) => { q[i * 4] = x.x; q[i * 4 + 1] = x.y; q[i * 4 + 2] = x.z; q[i * 4 + 3] = x.w; });
  // (how it came out: the deepest any skin is inside, over the whole hand)
  const Ms = partMaps(D, qs); let pen = 0; for (let k = 0; k < fit.n; k++) pen = Math.min(pen, penT(S, T, s, skinAt(Mod, Ms, k, _p3)));
  const Rr = T.R, Tm = new THREE.Matrix4().set(Rr[0], Rr[1], Rr[2], T.t[0], Rr[3], Rr[4], Rr[5], T.t[1], Rr[6], Rr[7], Rr[8], T.t[2], 0, 0, 0, 1);
  const B = { q, T: Tm, pen: -pen, out: res.out || 0, contact: res.contact, tuck: res.tuck || [], ms: performance.now() - t0, sds: SDN - n0, st, frame: fit.frames.indexOf(A.Fr), rim: overRim(D, S, T, s, st, spec) };
  // (a drink with the thumb still up over its rim, in the way of the mouth (Ronnie's round a pint: a long hand, and no thumb goes as far round as his
  // did): taken lower down the glass by that much, if it's held as well there)
  if (B.rim > 0.006 && !D.own && job === 'wrap' && !spec.abs && !spec.low) { const h = (S.box.max.y - S.box.min.y) * s, C = fitGrip(D, S, { ...spec, low: true, pt: [spec.pt[0], Math.max(0.2, spec.pt[1] - Math.min(0.03, B.rim) / h), spec.pt[2]] }, s);
    if (C && C.rim < B.rim - 0.003 && C.tuck.length <= B.tuck.length && C.pen <= Math.max(0.001, B.pen)) { C.ms += B.ms; C.sds += B.sds; return C; } }
  return B;
}
// (a copy of a joint state's part: its vectors and lists copied, not shared)
const copyOf = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && v.clone ? v.clone() : Array.isArray(v) ? v.slice() : v]));
function siteOf(D, parts, f) {      // (the middle of the index and middle fingers' given bones, on their joints' line)
  const out = new THREE.Vector3(); let n = 0;
  for (const p of parts) { const d = Math.floor((p - 1) / 3), s = (p - 1) % 3, a = D.piv[d * 3 + s], b = s < 2 ? D.piv[d * 3 + s + 1] : tipOf(D, d);
    for (const t of f) { out.add(a.clone().lerp(b, t)); n++; } }
  return out.multiplyScalar(1 / n);
}
function thumbStart(D) {
  const th = D.h.thumb, cmc = D.piv[0], dir = new THREE.Vector3(...th.tip).sub(cmc).normalize();
  return { dir, axis: new THREE.Vector3(0, 1, 0), ang: 0, roll: 0, p: 0, b: [0, 0] };
}
// Where the thumb goes, for its job: where it pushes back against the fingers and the palm (the grasp's opposition:
// Iberall's "virtual fingers"). Round a glass (wrap): round the near side, the side towards the wrist, at about the
// height of the first finger, as far round as it reaches. Round a ball (oppose): across from the fingers, towards the
// wrist and the thumb's own side. On top of a handle (top), along the side of something on the
// palm (side), onto the far face of something pinched (pinch, lateral: given), or where the hold says (tp). Its tip is
// swung there from its base, its pad turned to face it
function thumbAim(D, fit, spec, st, T, s, S, over) {
  const th = st.th, cmc = D.piv[0], tip = tipOf(D, 0), job = spec.dig[0], HL = D.HL, R = T.R;
  const toB = (v) => rowsMul(R, v).add(new THREE.Vector3(T.t[0], T.t[1], T.t[2]));
  const G = toB(holdPoint(spec, S).multiplyScalar(s)), a = D.along, n = D.palm, w = D.across;
  let A = over ? over.clone() : null;
  if (!A && spec.tp) A = nearestOn(S, T, s, toB(boxPoint(spec, S, spec.tp).multiplyScalar(s)));
  if (!A && job !== 'rest') {
    let from = G, dir = null;
    if (job === 'wrap') {
      const L = spec.m1 ? rowsMul(R, iAx(spec.m1[0])).normalize() : w.clone(), pip = new THREE.Vector3(...D.h.fingers.index.pip);
      from = G.clone().addScaledVector(L, pip.clone().sub(G).dot(L) * 0.7);
      dir = a.clone().negate().addScaledVector(n, 0.35); dir.addScaledVector(L, -dir.dot(L));
    } else if (job === 'oppose') dir = a.clone().negate().addScaledVector(n, 0.5).addScaledVector(w, 0.35);
    else if (job === 'top') dir = w.clone();
    else if (job === 'side') { from = G.clone().addScaledVector(n, 0.012 * s); dir = w.clone(); }
    if (dir && dir.lengthSq() > 1e-8) { dir.normalize(); A = exitAlong(S, T, s, from, dir) || nearestOn(S, T, s, from.clone().addScaledVector(dir, 0.04)); }
  }
  if (!A) A = tip.clone().lerp(new THREE.Vector3(...D.h.fingers.index.mcp), 0.15).addScaledVector(n, 0.03 * HL);
  const v0 = tip.clone().sub(cmc), v1 = A.clone().sub(cmc), ax = v0.clone().cross(v1);
  if (ax.lengthSq() < 1e-10) ax.copy(D.along); ax.normalize();
  th.axis = ax; th.ang = Math.min(v0.angleTo(v1), 85 * DEG); th.dir = v0.clone().normalize();
  // (its pad turned to face where it's going: about its own line, once swung)
  const q = new THREE.Quaternion().setFromAxisAngle(ax, th.ang), d1 = th.dir.clone().applyQuaternion(q), pad = fit.padN.clone().applyQuaternion(q);
  const want = A.clone().sub(cmc.clone().addScaledVector(d1, v0.length())); want.addScaledVector(d1, -want.dot(d1));
  const pp = pad.clone().addScaledVector(d1, -pad.dot(d1));
  let roll = 0; if (want.lengthSq() > 1e-10 && pp.lengthSq() > 1e-10) { roll = pp.angleTo(want); if (pp.clone().cross(want).dot(d1) < 0) roll = -roll; }
  th.roll = THREE.MathUtils.clamp(roll, -80 * DEG, 80 * DEG) * (THUMB[job] || THUMB.rest).roll;
  th.A = job === 'rest' ? null : A;
}
function thumbTip(D, st) { const m = partMaps(D, jointQs(D, st, []))[3], t = D.h.thumb.tip; return new THREE.Vector3(m[0] * t[0] + m[1] * t[1] + m[2] * t[2] + m[9], m[3] * t[0] + m[4] * t[1] + m[5] * t[2] + m[10], m[6] * t[0] + m[7] * t[1] + m[8] * t[2] + m[11]); }
function nearestOn(S, T, s, p) {
  const R = T.R, dx = p.x - T.t[0], dy = p.y - T.t[1], dz = p.z - T.t[2], x = (R[0] * dx + R[3] * dy + R[6] * dz) / s, y = (R[1] * dx + R[4] * dy + R[7] * dz) / s, z = (R[2] * dx + R[5] * dy + R[8] * dz) / s;
  // (the nearest triangle, the cells round the point a ring at a time; the nearest of the points if none's within four)
  const c = S.cell, [nx, ny, nz] = S.dim, i0 = Math.floor((x - S.min.x) / c), j0 = Math.floor((y - S.min.y) / c), k0 = Math.floor((z - S.min.z) / c), stamp = ++S.stamp;
  let best = Infinity, q = null; const cp = [0, 0, 0];
  for (let r = 0; r <= 4; r++) {
    for (let a = -r; a <= r; a++) for (let b2 = -r; b2 <= r; b2++) for (let e = -r; e <= r; e++) { if (Math.max(Math.abs(a), Math.abs(b2), Math.abs(e)) !== r) continue;
      const i = i0 + a, j = j0 + b2, k = k0 + e; if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) continue; const at = cellAt(S.th, (i * ny + j) * nz + k); if (at < 0) continue;
      for (let m = S.th.at[at], me = S.th.to[at]; m < me; m++) { const t = S.th.list[m]; if (S.seen[t] === stamp) continue; S.seen[t] = stamp; closestOnTri(S.tv, t * 9, x, y, z, cp); const d = (cp[0] - x) ** 2 + (cp[1] - y) ** 2 + (cp[2] - z) ** 2;
        if (d < best) { best = d; q = [cp[0] - S.tn[t * 3] * 0.002 / s, cp[1] - S.tn[t * 3 + 1] * 0.002 / s, cp[2] - S.tn[t * 3 + 2] * 0.002 / s]; } } }
    if (q && best <= (r * c) * (r * c)) break; }
  if (!q) { let bi = -1; const P = S.P; for (let i = 0; i < S.n; i += 4) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < best) { best = d; bi = i; } }
    if (bi < 0) return null; const N = S.N; q = [P[bi * 3] - N[bi * 3] * 0.002 / s, P[bi * 3 + 1] - N[bi * 3 + 1] * 0.002 / s, P[bi * 3 + 2] - N[bi * 3 + 2] * 0.002 / s]; }
  return new THREE.Vector3(R[0] * q[0] * s + R[1] * q[1] * s + R[2] * q[2] * s + T.t[0], R[3] * q[0] * s + R[4] * q[1] * s + R[5] * q[2] * s + T.t[1], R[6] * q[0] * s + R[7] * q[1] * s + R[8] * q[2] * s + T.t[2]);
}
// the thumb shut against the side of the first finger (as it is now): swung to it, then bent until it rests on it,
// never into the thing
function tuckThumb(D, fit, S, T, s, st) {
  const th = st.th, Mod = D.h.model, pts = (list, Ms) => list.map(q => { const o = skinAt(Mod, Ms, q, [0, 0, 0]); return new THREE.Vector3(o[0], o[1], o[2]); });
  let Ms = partMaps(D, jointQs(D, st, [])); const side = pts([...fit.byPart[4], ...fit.byPart[5]], Ms), c = new THREE.Vector3(); for (const v of side) c.add(v); c.multiplyScalar(1 / Math.max(1, side.length));
  let far = 0; for (const v of side) far = Math.max(far, v.clone().sub(c).dot(D.across)); const A = c.addScaledVector(D.across, far);
  th.p = 0; th.b = [0, 0]; thumbAim(D, fit, { dig: ['side'], pt: [0.5, 0.5, 0.5] }, st, T, s, S, A); th.roll = 0;
  const gap = () => { const M2 = partMaps(D, jointQs(D, st, [])), tp = pts(fit.byPart[3], M2), ip = pts([...fit.byPart[4], ...fit.byPart[5], ...fit.byPart[6]], M2); let m = Infinity; for (const a of tp) for (const b of ip) m = Math.min(m, a.distanceToSquared(b)); return Math.sqrt(m); };
  const inT = () => { const M2 = partMaps(D, jointQs(D, st, [])); return Math.min(...[1, 2, 3].map(p => minSD(D, S, T, s, M2, fit.byPart[p])), webGap(D, fit, S, T, s, st, M2)) < GAP; };
  // (stopped by the thing on the way: halved back to where it just touches it, so it's on it, not left in the air
  // beside it (Lewis's round a beer's neck, 6mm off it))
  // (and where it comes to the first finger's side, left there: a swing back off it, then bent, carried a remade
  // thumb's tip away from the finger, 3cm out in the air (Harry's with a pizza)); a bend that takes it further off is undone
  let prev = 0; for (let p = 0.1; p <= 1.0001; p += 0.1) { th.p = p; if (inT() || gap() < 0.003) { const hit = inT(); th.p = prev; if (hit) { let a = prev, b = p; for (let h = 0; h < 6; h++) { th.p = (a + b) / 2; if (inT()) b = th.p; else a = th.p; } th.p = a; return; } th.p = p; break; } prev = p; }
  for (let it = 0, g0 = gap(); it < 16 && g0 > 0.003; it++) { const pb = th.b.slice(); th.b = [Math.min(60 * DEG, pb[0] + 4 * DEG), Math.min(80 * DEG, pb[1] + 5 * DEG)];
    const g1 = gap(); if (g1 > g0 + 1e-4) { th.b = pb; break; } g0 = g1;
    if (inT()) { const nb = th.b.slice(); let a = 0, b = 1; for (let h = 0; h < 6; h++) { const t = (a + b) / 2; th.b = [pb[0] + (nb[0] - pb[0]) * t, pb[1] + (nb[1] - pb[1]) * t]; if (inT()) b = t; else a = t; } th.b = [pb[0] + (nb[0] - pb[0]) * a, pb[1] + (nb[1] - pb[1]) * a]; break; } }
}
// the thumb, searched: swung from its rest line each of eight ways by four amounts, its pad turned to the nearest of the
// thing, then bent until it touches. The touch nearest where the hold wants it (A) wins, a smaller swing on a near tie
function searchThumb(D, fit, S, T, s, st, A, res, beat = Infinity) {
  const th = st.th, cmc = D.piv[0], v0 = new THREE.Vector3(...D.h.thumb.tip).sub(cmc), L = v0.length(), d0 = v0.clone().normalize();
  const e1 = new THREE.Vector3().crossVectors(d0, D.palm); if (e1.lengthSq() < 1e-8) e1.crossVectors(d0, D.along); e1.normalize(); const e2 = new THREE.Vector3().crossVectors(d0, e1);
  const segs = [1, 2, 3].map(p => fit.byPart[p]), tip = new THREE.Vector3(...D.h.thumb.tip), Rm = D.piv[1].distanceTo(tip) + 0.012, Ri = D.piv[2].distanceTo(tip) + 0.012;
  let trk = null, lastB = null; const sdSeg = () => { const dl = Math.abs(th.b[0] - lastB[0]) * Rm + Math.abs(th.b[1] - lastB[1]) * Ri; lastB = th.b.slice(); for (const t of trk) t.moved(dl); const Ms = partMaps(D, jointQs(D, st, [])); return trk.map(t => t.min(Ms)); };
  const lerpB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // (the ways it can swing, those whose straight tip lands nearest the aim tried first; the best of the first three that touch)
  const cands = []; for (let k = 0; k < 8; k++) for (const deg of [15, 35, 55, 75]) { const ph = k / 8 * Math.PI * 2, ax = e1.clone().multiplyScalar(Math.cos(ph)).addScaledVector(e2, Math.sin(ph));
    cands.push({ ax, deg, d: cmc.clone().addScaledVector(d0.clone().applyAxisAngle(ax, deg * DEG), L).distanceTo(A) }); }
  cands.sort((a, b) => a.d - b.d);
  let best = null, found = 0;
  for (const { ax, deg } of cands) { if (found >= 3) break;
    th.axis = ax; th.ang = deg * DEG; th.dir = d0.clone(); th.p = 1; th.b = [0, 0]; th.roll = 0; trk = [...segs, fit.web].map(l => tracker(D, S, T, s, l)); lastB = [0, 0];
    const q = new THREE.Quaternion().setFromAxisAngle(ax, th.ang), d1 = d0.clone().applyQuaternion(q), tipS = cmc.clone().addScaledVector(d1, L), near = nearestOn(S, T, s, tipS);
    if (near) { const pad = fit.padN.clone().applyQuaternion(q), want = near.clone().sub(tipS); want.addScaledVector(d1, -want.dot(d1)); pad.addScaledVector(d1, -pad.dot(d1));
      if (want.lengthSq() > 1e-10 && pad.lengthSq() > 1e-10) { let r = pad.angleTo(want); if (pad.clone().cross(want).dot(d1) < 0) r = -r; th.roll = THREE.MathUtils.clamp(r, -80 * DEG, 80 * DEG); } }
    // (m: its three bones' distances, then the web's (fitHand): never pushed half a millimetre into it)
    let m = sdSeg(); if (Math.min(m[0], m[1], m[2]) < 0 || m[3] < -0.0005) continue;      // (inside from the start)
    let hit = Math.min(m[1], m[2]) < GAP;
    for (let it = 0; it < 16 && !hit; it++) { const pb = th.b.slice(); th.b = [Math.min(60 * DEG, pb[0] + 4 * DEG), Math.min(80 * DEG, pb[1] + 5 * DEG)];
      if (th.b[0] === pb[0] && th.b[1] === pb[1]) break; m = sdSeg(); if (m[0] < 0 || m[3] < -0.0005) break;
      if (Math.min(m[1], m[2]) < GAP) { hit = true; const now = th.b.slice(); let lo = 0, hi = 1; for (let h = 0; h < 6; h++) { const t = (lo + hi) / 2; th.b = lerpB(pb, now, t); const mm = sdSeg(); if (Math.min(mm[1], mm[2]) < GAP) hi = t; else lo = t; } th.b = lerpB(pb, now, lo); } }
    if (!hit || Math.min(...sdSeg()) < -0.0005) continue;
    found++; const score = thumbTip(D, st).distanceTo(A) + 0.01 * deg / 75;
    if (!best || score < best.score) best = { score, axis: ax.clone(), ang: th.ang, roll: th.roll, b: th.b.slice() };
  }
  if (!best || best.score >= beat) return false;
  th.axis = best.axis; th.ang = best.ang; th.roll = best.roll; th.p = 1; th.b = best.b; res.contact.push({ d: 0, seg: 2 }); return true;
}
// close one finger on the thing: its three joints together at the mode's ratio; when one of its bones meets the surface,
// that joint and those behind it stop there, the rest carry on (a wrap); out of the way first if it starts inside
function closeFinger(D, fit, S, T, s, st, d, mode, res) {
  const f = st.f[d - 1];
  const segs = [0, 1, 2].map(k => fit.byPart[1 + d * 3 + k]);
  // (how far a joint's turn can move the skin beyond it, at most: from the joint to the finger's end)
  const reach = [0, 1, 2].map(k => D.piv[d * 3 + k].distanceTo(new THREE.Vector3(...D.h.fingers[DIGITS_F[d]].tip)) + 0.012);
  // (each point's floor lowered by each joint's turn times its own distance from that joint: the skin by the knuckle
  // hardly moves as the finger bends, so it's measured again far less often)
  // (spec.pads, hands made again: the end bone goes on until its PAD is on the thing. Its skin by the end joint is on the
  // thing as soon as the middle bone is, and stopped it there with the tip standing 14mm off a gun's fore-end, the finger
  // straight: only the far 60% of it is asked)
  if (_pads && D.half) { const c = fit.padL || (fit.padL = {}); if (!c[d]) { const P = D.h.model.P, a = D.piv[d * 3 + 2], t = D.h.fingers[DIGITS_F[d]].tip, ux = t[0] - a.x, uy = t[1] - a.y, uz = t[2] - a.z, l2 = ux * ux + uy * uy + uz * uz;
      c[d] = segs[2].filter(q => ((P[q * 3] - a.x) * ux + (P[q * 3 + 1] - a.y) * uy + (P[q * 3 + 2] - a.z) * uz) / l2 >= 0.4); }
    if (c[d].length >= 4) segs[2] = c[d]; }
  const padded = _pads && D.half && fit.padL && segs[2] === fit.padL[d];
  const trk = segs.map((L, k) => tracker(D, S, T, s, L, jointRad(D, fit, d, k, L, k === 2 && padded ? 'p' : ''))); let lastB = f.b.slice();
  // (a bone whose joint and those behind it have stopped doesn't move: its last measure kept, not measured again)
  const locked = [false, false, false], free = () => { let k = 0; while (k < 3 && locked[k]) k++; return k; };
  let m = null; const qs = [], dj = [0, 0, 0], pose = () => { for (let k = 0; k < 3; k++) dj[k] = Math.abs(f.b[k] - lastB[k]); lastB = f.b.slice(); for (const t of trk) t.moved(dj);
    qs.length = 0; return partMaps(D, jointQs(D, st, qs)); };
  const eval_ = () => { const Ms = pose(), k0 = free(); return trk.map((t, k) => (k < k0 && m ? m[k] : t.min(Ms))); };
  // (whether any bone still moving is within GAP of it: the halving below asks only that)
  const hits = () => { const Ms = pose(); for (let k = free(); k < 3; k++) if (trk[k].below(Ms, GAP)) return true; return false; };
  // (inside to begin with: straightened, back a little past straight if need be (a finger curled in the scan, as far
  // back as straight and a little past it: Aidan's first finger was left in a banana); still inside (a bag's body past
  // the fingers' ends): curled the other way until it's out of it)
  const b0 = f.b.slice(); m = eval_();
  if (mode.keep) { const k = m.indexOf(Math.min(...m)); if (m[k] > -0.0005 && m[k] < GAP + 0.0015) { res.contact.push({ d, seg: k }); return; } }
  // (a knuckle bent back in the scan bends that much further: its limits are from in line with the palm)
  const ln = Math.max(0, -fit.rc[d]) * DEG, full = [FULL[0] + ln, FULL[1], FULL[2]];
  const back = ln - Math.max(25, Math.min(50, fit.rc[d] + 12)) * DEG;
  for (let it = 0; it < 20 && Math.min(...m) < GAP; it++) { for (let k = 0; k < 3; k++) f.b[k] = Math.max(back, f.b[k] - 3 * DEG * mode.r[k]); m = eval_(); }
  if (Math.min(...m) < 0) { f.b = b0.slice(); m = eval_(); for (let it = 0; it < 40 && Math.min(...m) < GAP; it++) { for (let k = 0; k < 3; k++) f.b[k] = Math.min(full[k], f.b[k] + 3 * DEG * mode.r[k]); m = eval_(); } }
  let lim = mode.lim.map(x => x * DEG), touched = false; lim[0] += ln;
  // (only the bones that move are tested: a bone stops moving once its joint and those behind it have stopped)
  const hitOf = (m) => { for (let k = free(); k < 3; k++) if (m[k] < GAP) return k; return -1; };
  // (a finger that should end up on it and hasn't by the hold's own limits curls on as far as a finger goes: round a
  // thin thing, or shut into the palm beside it (tucked: never left out straight in the air))
  for (let it = 0; it < 200; it++) {
    // (each step no bigger than the skin's distance from the thing allows: never through a thin sheet (a kebab's paper)
    // between one step and the next)
    // (seq, one joint at a time: the first that's neither stopped nor as far as it goes, the ones after it waiting their turn)
    let one = -1; if (mode.seq) for (let k = 0; k < 3; k++) if (!locked[k] && f.b[k] < lim[k]) { one = k; break; }
    const goes = (k) => !locked[k] && f.b[k] < lim[k] && (!mode.seq || k === one);
    let near = Infinity, sw = 0; for (let k = free(); k < 3; k++) near = Math.min(near, m[k]); for (let k = 0; k < 3; k++) if (goes(k)) sw += mode.r[k] * reach[k];
    const STEP = sw > 0 ? Math.min(10 * DEG, Math.max(0.4 * DEG, (near - 0.8 * GAP) / sw)) : 3 * DEG;
    const prev = f.b.slice(); let moved = false;
    for (let k = 0; k < 3; k++) if (goes(k)) { f.b[k] = Math.min(lim[k], f.b[k] + STEP * mode.r[k]); moved = true; }
    if (!moved) { if (!touched && mode.need && lim !== full) { lim = full; continue; } break; }
    m = eval_(); const hit = hitOf(m);
    if (hit >= 0) {
      // (back to where it just touches: halving the step), then that bone and the joints behind it stop
      const now = f.b.slice(); let a = 0, b = 1;
      for (let h = 0; h < 7; h++) { const t = (a + b) / 2; for (let k = 0; k < 3; k++) f.b[k] = prev[k] + (now[k] - prev[k]) * t; if (hits()) b = t; else a = t; }
      for (let k = 0; k < 3; k++) f.b[k] = prev[k] + (now[k] - prev[k]) * a;
      m = eval_(); let deepest = hit; for (let k = free(); k < 3; k++) if (m[k] < GAP + 0.0005) deepest = Math.max(deepest, k);
      // (seq: the joint that was moving stops, whichever bone beyond it met the thing; the next one then has its turn, and
      // stops where it is if any bending of it would push that bone in)
      if (mode.seq) deepest = Math.max(one, 0);
      for (let k = 0; k <= deepest; k++) locked[k] = true;
      res.contact.push({ d, seg: deepest }); touched = true;
      if (locked[2]) break;
    }
  }
  if (!touched) (res.tuck || (res.tuck = [])).push(d);
}
// (the skin between two fingers goes partly with each (Lewis's middle fingertip with his ring finger), so a finger shut
// after another can pull that one off the thing or push it in: each shut again where that happened, until none moves)
function settle(D, fit, S, T, s, st, spec, res) {
  for (let pass = 0; pass < 3; pass++) {
    let redo = false;
    for (let d = 1; d < 5; d++) {
      const Ms = partMaps(D, jointQs(D, st, [])); let m = Infinity; for (let k = 0; k < 3; k++) m = Math.min(m, minSD(D, S, T, s, Ms, fit.byPart[1 + d * 3 + k]));
      const on = res.contact.some(c => c.d === d);
      if (!(m < -0.0005 || (on && m > GAP + 0.0008))) continue;
      res.contact = res.contact.filter(c => c.d !== d); if (res.tuck) res.tuck = res.tuck.filter(x => x !== d);
      closeFinger(D, fit, S, T, s, st, d, modeOf(spec, d), res); redo = true;
    }
    if (!redo) break;
  }
}
const DIGITS_F = ['thumb', 'index', 'middle', 'ring', 'little'];
const FULL = [95, 110, 85].map(x => x * DEG);      // (as far as a finger bends: knuckle, middle, end)
// (the thumb straight (as it is in the scan) along the line from its base to a point, its pad turned to face a way)
// (every way a real thumb's base goes (js/fingerrules.js thumbWays; the searches above swing it from where the scan has it, and a hold that wants it
// further round than it goes stops short at the limit, wherever that is: Tommy's stood up straight behind a pint, Ronnie's lay over the top of his),
// the nearest to where it's wanted (A) first, its pad turned to the thing and a little either way, bent until it touches. The one that ends up
// nearest A of those on it; none of them, the one least in it and least off it, if that's no more than most (metres))
function lastThumb(D, fit, S, T, s, st, spec, A, res, most, tries = 36) {
  const th = st.th, W = thumbWays(D), was = copyOf(th), cmc = D.piv[0], v0 = tipOf(D, 0).sub(cmc), L = v0.length(), d0 = v0.normalize(), f = new THREE.Vector3(...W.from), q = new THREE.Quaternion(), thinWeb = fit.thinWeb || (fit.thinWeb = fit.web.filter((x, i) => i % 2 === 0));
  // (every other point of its skin while it looks; all of them for the one it settles on)
  // (asked again for the same thing in the same place, with a little more let off: what it came to last time says it. A thumb that can't get there takes a
  // million measures to find it out, and it was asked twice)
  const said = res.lastThumb, same = said && said.A.distanceTo(A) < 1e-9 && said.T.every((v, i) => v === (i < 9 ? T.R[i] : T.t[i - 9])); if (same && said.raw > most) return false;
  // (tracked from one try to the next (tracker): how far any of it can have gone is each joint's turn since by how far the skin past it reaches)
  const thumbEnd = new THREE.Vector3(...D.h.thumb.tip), reach3 = [0, 1, 2].map(i => D.piv[i].distanceTo(thumbEnd) + 0.02), kinds = [null, null], last = [null, null];
  const at = (all = false) => { const qs = jointQs(D, st, []), Ms = partMaps(D, qs), k = all ? 1 : 0; let K = kinds[k]; if (!K) K = kinds[k] = [1, 2, 3].map(p => (all ? fit.byPart : fit.thin)[p]).concat([all ? fit.web : thinWeb]).map(l => tracker(D, S, T, s, l)); else { const L0 = last[k], go = L0[0].angleTo(qs[0]) * reach3[0] + L0[1].angleTo(qs[1]) * reach3[1] + L0[2].angleTo(qs[2]) * reach3[2]; for (const t of K) t.moved(go); } last[k] = [qs[0], qs[1], qs[2]];
    const g = K.map(t => t.min(Ms)), on = Math.min(g[1], g[2]) - GAP, inn = Math.max(0, -Math.min(g[0], g[1], g[2]), -g[3] - 0.0005); return { on, inn, sc: Math.max(0, on) + inn }; };
  for (const w of W.to) w.far = q.setFromUnitVectors(f, new THREE.Vector3(...w)) && d0.clone().applyQuaternion(q).multiplyScalar(L).add(cmc).distanceTo(A);
  let best = null, n = 0; for (const w of W.to.sort((a, b) => a.far - b.far)) { if (n++ >= tries && best && best.raw < 0.0008) break; q.setFromUnitVectors(f, new THREE.Vector3(...w)); const ang = 2 * Math.acos(Math.min(1, q.w)), ax = new THREE.Vector3(q.x, q.y, q.z); if (ax.lengthSq() < 1e-12) continue; ax.normalize();
    const d1 = d0.clone().applyQuaternion(q), tip = cmc.clone().addScaledVector(d1, L), near = nearestOn(S, T, s, tip), pad = fit.padN.clone().applyQuaternion(q); let r0 = 0;
    if (near) { const want = near.clone().sub(tip); want.addScaledVector(d1, -want.dot(d1)); pad.addScaledVector(d1, -pad.dot(d1)); if (want.lengthSq() > 1e-10 && pad.lengthSq() > 1e-10) { r0 = pad.angleTo(want); if (pad.clone().cross(want).dot(d1) < 0) r0 = -r0; r0 = THREE.MathUtils.clamp(r0, -80 * DEG, 80 * DEG); } }
    for (const dr of [0, -35, 35]) { Object.assign(th, { axis: ax.clone(), ang, dir: d0.clone(), p: 1, b: [0, 0], roll: r0 + dr * DEG }); let m = at(), pb = [0, 0], sc = m.sc;
      for (let it = 0; it < 16 && m.on > 0 && m.inn <= sc; it++) { pb = th.b; th.b = [Math.min(60 * DEG, pb[0] + 4 * DEG), Math.min(80 * DEG, pb[1] + 5 * DEG)]; if (th.b[0] === pb[0] && th.b[1] === pb[1]) break; m = at();
        if (m.on <= 0) { const nb = th.b; let a = 0, b = 1; for (let h = 0; h < 5; h++) { const t = (a + b) / 2; th.b = [pb[0] + (nb[0] - pb[0]) * t, pb[1] + (nb[1] - pb[1]) * t]; if (at().on <= 0) b = t; else a = t; } th.b = [pb[0] + (nb[0] - pb[0]) * a, pb[1] + (nb[1] - pb[1]) * a]; m = at(); break; } sc = Math.min(sc, m.sc); }
      const c = Math.max(0, m.sc - 0.0005) * 60 + thumbTip(D, st).distanceTo(A) + 1.5 * overRim(D, S, T, s, st, spec) + 0.004 * Math.abs(dr) / 35; if (!best || c < best.sc) best = { sc: c, raw: m.sc, th: copyOf(th) }; if (m.sc < 0.0005) break; } }
  if (best) { Object.assign(th, best.th); let m = at(true); for (let i = 0; i < 6 && m.inn > 0.0003; i++) { th.b = [th.b[0] - 1.5 * DEG, th.b[1] - 1.5 * DEG]; m = at(true); } best.raw = m.sc; }
  if (!best || best.raw > most) { Object.assign(th, was); res.lastThumb = { A: A.clone(), T: [...T.R, ...T.t], raw: best ? best.raw : Infinity }; return false; } res.contact.push({ d: 0, seg: 2 }); return true;
}
// (a drink: how far the thumb's end or its last joint is up over the rim, metres)
function overRim(D, S, T, s, st, spec) { if (!spec.drink) return 0; const R = T.R, m = partMaps(D, jointQs(D, st, []))[3], hi = S.box.max.y * s - 0.007; let o = 0; for (const p of [tipOf(D, 0), D.piv[2]]) { const v = aPt(m, p); o = Math.max(o, R[1] * (v.x - T.t[0]) + R[4] * (v.y - T.t[1]) + R[7] * (v.z - T.t[2]) - hi); } return o; }
// (whether the thumb's base is stopped by a real one's limits short of where its hold swung it)
const stopped = (D, st) => { const th = st.th; _q1.setFromAxisAngle(th.axis, th.ang * th.p); _v1.copy(th.dir).applyQuaternion(_q1).normalize(); return jointQs(D, st, [])[0].angleTo(_q2.setFromAxisAngle(_v1, th.roll * th.p * ROLL_AT_BASE).multiply(_q1)) > 4 * DEG; };
function placeThumb(D, fit, st, target, padTo) {
  const th = st.th, cmc = D.piv[0], d0 = tipOf(D, 0).sub(cmc).normalize(), v1 = target.clone().sub(cmc).normalize(), ax = d0.clone().cross(v1);
  th.axis = ax.lengthSq() > 1e-10 ? ax.normalize() : D.along.clone(); th.ang = Math.min(d0.angleTo(v1), 105 * DEG); th.dir = d0; th.p = 1; th.b = [0, 0]; th.roll = 0;
  const q = new THREE.Quaternion().setFromAxisAngle(th.axis, th.ang), d1 = d0.clone().applyQuaternion(q), pad = fit.padN.clone().applyQuaternion(q);
  const want = padTo.clone().addScaledVector(d1, -padTo.dot(d1)); pad.addScaledVector(d1, -pad.dot(d1));
  if (want.lengthSq() > 1e-10 && pad.lengthSq() > 1e-10) { let r = pad.angleTo(want); if (pad.clone().cross(want).dot(d1) < 0) r = -r; th.roll = THREE.MathUtils.clamp(r, -150 * DEG, 150 * DEG); }
}
// (the outward facing of the thing's surface at a point: the signed distance's slope)
function normalAt(S, T, s, p) {
  const e = 0.0015, f = (x, y, z) => sdT(S, T, s, [x, y, z]);
  const g = new THREE.Vector3(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e));
  return g.lengthSq() > 1e-14 ? g.normalize() : D_UP.clone();
}
const D_UP = new THREE.Vector3(0, 1, 0);
const thumbGap = (D, fit, S, T, s, st) => { const Ms = partMaps(D, jointQs(D, st, [])); let m = Infinity; for (let p = 1; p <= 3; p++) m = Math.min(m, minSD(D, S, T, s, Ms, fit.thin[p])); return m; };
// (that web of skin, as a gap: half a millimetre inside it reads as a touch, the palm's own touch (a millimetre and a
// half off) as well clear)
const webGap = (D, fit, S, T, s, st, Ms) => minSD(D, S, T, s, Ms || partMaps(D, jointQs(D, st, [])), fit.web) + GAP + 0.0005;
// (whether the straight way from a to b (bind space) passes through any of the thing's surface: Moller-Trumbore on the
// triangles in the cells round it)
function segHits(S, T, s, a, b) {
  const R = T.R, f = (p) => { const dx = p[0] - T.t[0], dy = p[1] - T.t[1], dz = p[2] - T.t[2]; return [(R[0] * dx + R[3] * dy + R[6] * dz) / s, (R[1] * dx + R[4] * dy + R[7] * dz) / s, (R[2] * dx + R[5] * dy + R[8] * dz) / s]; };
  const A = f(a), B = f(b), dv = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], c = S.cell, [nx, ny, nz] = S.dim, V = S.tv, stamp = ++S.stamp;
  const lo = [0, 1, 2].map(k => Math.max(0, Math.floor((Math.min(A[k], B[k]) - S.min.getComponent(k)) / c))), hi = [0, 1, 2].map((k, i) => Math.min([nx, ny, nz][i] - 1, Math.floor((Math.max(A[k], B[k]) - S.min.getComponent(k)) / c)));
  for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const at = cellAt(S.th, (i * ny + j) * nz + k); if (at < 0) continue;
    for (let m = S.th.at[at], me = S.th.to[at]; m < me; m++) { const t = S.th.list[m]; if (S.seen[t] === stamp) continue; S.seen[t] = stamp; const o = t * 9;
      const e1 = [V[o + 3] - V[o], V[o + 4] - V[o + 1], V[o + 5] - V[o + 2]], e2 = [V[o + 6] - V[o], V[o + 7] - V[o + 1], V[o + 8] - V[o + 2]];
      const pv = [dv[1] * e2[2] - dv[2] * e2[1], dv[2] * e2[0] - dv[0] * e2[2], dv[0] * e2[1] - dv[1] * e2[0]], det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]; if (Math.abs(det) < 1e-14) continue;
      const tv = [A[0] - V[o], A[1] - V[o + 1], A[2] - V[o + 2]], u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) / det; if (u < 0 || u > 1) continue;
      const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]], w = (dv[0] * qv[0] + dv[1] * qv[1] + dv[2] * qv[2]) / det; if (w < 0 || u + w > 1) continue;
      const h = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) / det; if (h >= 0 && h <= 1) return true; } }
  return false;
}
// round a glass (or a ball): the thumb's line swept, in the plane square to the thing's length (L) and a little up it
// to the height of the aim (A), from well round towards the wrist in to where it first meets the thing: its line then
// lies along the near side, as a thumb does in a power grasp, ready to bend round it. Its pad turned to the thing all
// the way. Never meeting it: wherever it came nearest
function sweepThumb(D, fit, S, T, s, st, L, A, res) {
  const cmc = D.piv[0], Lt = tipOf(D, 0).distanceTo(cmc), eA = D.along.clone().negate(); eA.addScaledVector(L, -eA.dot(L)).normalize();
  const eN = D.palm.clone().addScaledVector(L, -D.palm.dot(L)); eN.addScaledVector(eA, -eN.dot(eA)).normalize();
  const el = Math.asin(THREE.MathUtils.clamp(A.clone().sub(cmc).dot(L) / Lt, -0.7, 0.7)), G = A.clone();
  // (the ball of the thumb by a thin wall, watched: the swing can carry it through the wall in one go (a paper cup's:
  // Alfie's churros) into the hollow, where it reads as outside. Any of it whose way from where it was passes through
  // the surface has gone through it. A wall's thin where 2mm in from its face is outside again)
  const Mod = D.h.model, M0 = partMaps(D, jointQs(D, st, [])), watch = [];
  for (const q of fit.web) { const p = skinAt(Mod, M0, q, [0, 0, 0]); if (sdT(S, T, s, p) > 0.004) continue; const nr = nearestOn(S, T, s, new THREE.Vector3(...p)); if (nr && sdT(S, T, s, nr.toArray()) > 0) watch.push({ q, p }); }
  const crossed = () => { if (!watch.length) return Infinity; const Ms = partMaps(D, jointQs(D, st, [])); for (const w of watch) if (segHits(S, T, s, w.p, skinAt(Mod, Ms, w.q, _p3))) return -1; return Infinity; };
  const at = (psi) => { const dir = eN.clone().multiplyScalar(Math.cos(psi)).addScaledVector(eA, Math.sin(psi)).multiplyScalar(Math.cos(el)).addScaledVector(L, Math.sin(el)).normalize();
    const mid = cmc.clone().addScaledVector(dir, 0.6 * Lt), nr = nearestOn(S, T, s, mid);
    placeThumb(D, fit, st, cmc.clone().addScaledVector(dir, Lt), (nr || G).clone().sub(mid));
    // (hands made again: the ball of the thumb is the palm's own pad, lies on the glass from the start (the palm's on
    // it) and goes into it as the thumb comes round (it's swung with the thumb's base). Stopped by the ball at once, the
    // thumb was left where the scan had it and shut from there: stood up behind a pint's rim. The sweep is to where the
    // thumb's own two bones meet the glass; while fitHold's thumbOn allows it (_ballIn), the glass is moved off the ball
    // as it comes in, a little at a time, square to its own face there)
    if (D.half) { const Ms = partMaps(D, jointQs(D, st, []));
      if (_ballIn > 0) for (let it = 0; it < 8 && _shift < _ballIn; it++) { let m = Infinity; for (const q of fit.byPart[1]) { const p = skinAt(Mod, Ms, q, _p3), d = sdT(S, T, s, p); if (d < m) { m = d; _at.set(p[0], p[1], p[2]); } }
        if (m >= 0.6 * GAP) break; const n = normalAt(S, T, s, _at), e = Math.min(0.003, GAP - m); T.t[0] -= n.x * e; T.t[1] -= n.y * e; T.t[2] -= n.z * e; _shift += e; }
      const near = Math.min(minSD(D, S, T, s, Ms, fit.byPart[1]), webGap(D, fit, S, T, s, st, Ms)); return near < -0.0005 ? near : Math.min(minSD(D, S, T, s, Ms, fit.byPart[2]), minSD(D, S, T, s, Ms, fit.byPart[3]), crossed()); }
    return Math.min(thumbGap(D, fit, S, T, s, st), webGap(D, fit, S, T, s, st), crossed()); };
  // (the thing's moved off the ball of the thumb only for a place the thumb's kept at: one tried and found to be in the
  // thing leaves it where it was, or it ended up further out than the thumb it's left with needs: 5mm off the ball and the palm)
  const at0 = at, tr = (psi) => { if (!(_ballIn > 0)) return at0(psi); const t0 = T.t.slice(), s0 = _shift, g1 = at0(psi); if (g1 < GAP) { T.t[0] = t0[0]; T.t[1] = t0[1]; T.t[2] = t0[2]; _shift = s0; } return g1; };
  let clear = 80 * DEG, g = tr(clear); if (g < GAP) return false;
  let hit = null, best = clear, bg = g;
  for (let p = clear - 6 * DEG; p >= -45 * DEG; p -= 6 * DEG) { g = tr(p); if (g < GAP) { hit = p; break; } if (g < bg) { bg = g; best = p; } clear = p; }
  if (hit === null) { at(best); return true; }
  for (let i = 0; i < 6; i++) { const m = (clear + hit) / 2; if (tr(m) < GAP) hit = m; else clear = m; }
  at(clear); if (_ballIn > 0) _swept = { at: at0, psi: clear }; res.contact.push({ d: 0, seg: 0 }); return true;
}
// the thumb's pad put on a point of a face (A), facing into it (-nrm), as a pinching thumb's is: its two joints bent a
// little (more for a near point, less for a far one, within the job's limits), then the whole thumb turned at its base
// so its pad lands there, facing the right way. False if that would take a turn no thumb makes
function padThumb(D, fit, S, T, s, st, A, nrm, lim) {
  const th = st.th, cmc = D.piv[0], tipB = tipOf(D, 0), d0 = tipB.clone().sub(cmc).normalize(), Mod = D.h.model;
  const mid = D.piv[2].clone().lerp(tipB, 0.55), pn = fit.padN; let r = 0;
  for (const q of fit.byPart[3]) r = Math.max(r, (Mod.P[q * 3] - mid.x) * pn.x + (Mod.P[q * 3 + 1] - mid.y) * pn.y + (Mod.P[q * 3 + 2] - mid.z) * pn.z);
  const pad0 = mid.clone().addScaledVector(pn, r), A2 = A.clone().addScaledVector(nrm, GAP + 0.0005), dA = A2.distanceTo(cmc);
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const bent = (f) => { q1.setFromAxisAngle(D.ax[1], f * lim[0] * DEG); q2.setFromAxisAngle(D.ax[2], f * lim[1] * DEG);
    const p = pad0.clone().sub(D.piv[2]).applyQuaternion(q2).add(D.piv[2]).sub(D.piv[1]).applyQuaternion(q1).add(D.piv[1]);
    return { p, n: pn.clone().applyQuaternion(q2).applyQuaternion(q1) }; };
  let lo = 0, hi = 1, f = 0;
  if (bent(0).p.distanceTo(cmc) <= dA) f = 0; else if (bent(1).p.distanceTo(cmc) >= dA) f = 1;
  else { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (bent(m).p.distanceTo(cmc) > dA) lo = m; else hi = m; } f = (lo + hi) / 2; }
  const B = bent(f), R = rowsFrom(B.p.clone().sub(cmc), A2.clone().sub(cmc), B.n, nrm.clone().negate());
  const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1));
  const d1 = d0.clone().applyQuaternion(Q), sw = new THREE.Quaternion().setFromUnitVectors(d0, d1), rq = Q.clone().multiply(sw.clone().invert());
  let roll = 2 * Math.acos(THREE.MathUtils.clamp(rq.w, -1, 1)); if (roll > Math.PI) roll -= 2 * Math.PI; if (rq.x * d1.x + rq.y * d1.y + rq.z * d1.z < 0) roll = -roll;
  const ang = 2 * Math.acos(THREE.MathUtils.clamp(sw.w, -1, 1)), ax = new THREE.Vector3(sw.x, sw.y, sw.z);
  if (ang > 115 * DEG || Math.abs(roll) > 150 * DEG) return false;
  th.axis = ax.lengthSq() > 1e-12 ? ax.normalize() : D.along.clone(); th.ang = ang; th.dir = d0; th.p = 1; th.roll = roll; th.b = [f * lim[0] * DEG, f * lim[1] * DEG];
  return thumbGap(D, fit, S, T, s, st) > -0.0005 && webGap(D, fit, S, T, s, st) > GAP;
}
// onto a face: the thumb straight, along the line to just off the face over the aim (A), its pad to the face, as close
// as it can be without touching (then it bends down onto it)
function pressThumb(D, fit, S, T, s, st, A, nrm, res) {
  for (const h of [0.006, 0.011, 0.018, 0.027, 0.038, 0.052]) { placeThumb(D, fit, st, A.clone().addScaledVector(nrm, h), nrm.clone().negate()); if (thumbGap(D, fit, S, T, s, st) >= GAP && webGap(D, fit, S, T, s, st) >= GAP) return true; }
  return false;
}
function closeThumb(D, fit, S, T, s, st, spec, res, u, bendOnly = false) {
  const th = st.th, segs = [1, 2, 3].map(p => fit.byPart[p]), jn = spec.dig[0], job = THUMB[jn] || THUMB.rest;
  const eval_ = () => { const Ms = partMaps(D, jointQs(D, st, [])); return Math.min(...segs.map(L => minSD(D, S, T, s, Ms, L)), webGap(D, fit, S, T, s, st, Ms)); };
  // placed for its job: round a glass or a ball, swept in from round the near side to where it first meets it (its
  // line then lies along the side); onto a face (a pinch's far face, a handle's top), held just off it, its pad to it
  let placed = bendOnly;      // (bendOnly: left where it's swung, its two joints bent on again)
  if (bendOnly) {} else if (th.A && (jn === 'wrap' || jn === 'oppose')) placed = sweepThumb(D, fit, S, T, s, st, jn === 'wrap' && spec.m1 ? rowsMul(T.R, iAx(spec.m1[0])).normalize() : D.across.clone(), th.A, res);
  else if (th.A && jn !== 'rest') { const nrm = u || normalAt(S, T, s, th.A); placed = padThumb(D, fit, S, T, s, st, th.A, nrm, job.lim) || pressThumb(D, fit, S, T, s, st, th.A, nrm, res); }
  if (!placed) {
    // (inside from the start: left where it is, swung back out a little at most)
    if (eval_() < GAP) { th.p = 0; th.b = [0, 0]; return; }
    // the swing, in steps (none bigger than the gap left allows), to the first touch
    const R = D.piv[0].distanceTo(tipOf(D, 0)) + 0.012;
    let prev = 0, g0 = eval_(); for (let p = 0, it = 0; p < 1 && it < 200; it++) { p = Math.min(1, p + Math.min(0.05, Math.max(0.005, (g0 - 0.8 * GAP) / Math.max(1e-3, th.ang * R)))); th.p = p; g0 = eval_();
      if (g0 < GAP) { let a = prev, b = p; for (let h = 0; h < 7; h++) { th.p = (a + b) / 2; if (eval_() < GAP) b = th.p; else a = th.p; } th.p = a; res.contact.push({ d: 0, seg: 0 }); break; } prev = p; if (p >= 1) break; }
  }
  // then its two joints bend until it touches (or as far as they go): the first bone that touches stops the joint
  // behind it, the end one carries on
  const lim = job.lim.map(x => x * DEG), ev2 = () => { const Ms = partMaps(D, jointQs(D, st, [])); return [minSD(D, S, T, s, Ms, segs[1]), minSD(D, S, T, s, Ms, segs[2]), webGap(D, fit, S, T, s, st, Ms)]; };
  const base = ev2(), lk = [false, false], hitOf = (m) => (m[2] < Math.min(GAP, base[2] - 1e-4) ? 1 : !lk[0] && m[0] < Math.min(GAP, base[0] - 1e-4) ? 0 : m[1] < Math.min(GAP, base[1] - 1e-4) ? 1 : -1);
  const Rm = D.piv[1].distanceTo(new THREE.Vector3(...D.h.thumb.tip)) + 0.012, Ri = D.piv[2].distanceTo(new THREE.Vector3(...D.h.thumb.tip)) + 0.012; let mb = base;
  for (let it = 0; it < 120; it++) { const pb = th.b.slice(), k = Math.min(1, Math.max(0.15, (Math.min(lk[0] ? 1 : mb[0], mb[1]) - 0.8 * GAP) / ((lk[0] ? 0 : 3 * DEG * Rm) + 3.3 * DEG * Ri)));
    if (!lk[0]) th.b[0] = Math.min(lim[0], th.b[0] + 3 * DEG * k); th.b[1] = Math.min(lim[1], th.b[1] + 3.3 * DEG * k);
    if (th.b[0] === pb[0] && th.b[1] === pb[1]) break;
    mb = ev2(); const h0 = hitOf(mb);
    if (h0 >= 0) { const now = th.b.slice(); let a = 0, b = 1; for (let h = 0; h < 7; h++) { const t = (a + b) / 2; th.b = [pb[0] + (now[0] - pb[0]) * t, pb[1] + (now[1] - pb[1]) * t]; if (hitOf(ev2()) >= 0) b = t; else a = t; }
      th.b = [pb[0] + (now[0] - pb[0]) * a, pb[1] + (now[1] - pb[1]) * a]; res.contact.push({ d: 0, seg: 1 + h0 }); if (h0 === 1) break; lk[0] = true; } }
}


// ======================================================================= HOLDING
// (a thing's surface nobody will ask for again: a food in your own hand is fitted once, and the fit's kept for good (js/fparms.js fitFor). It's let go of there
// and then, where the last six foods fitted were held all game (17 to 24MB). Its place among the six stays taken, so what else is kept, and
// how long the next hold of anything takes to fit, is just as it was)
export function surfaceDone(key) { if (SURFS.has(key)) SURFS.set(key, undefined); }
// holdItem(rag, side, obj, type, opts): call each frame while the hand holds it (side 'lArmR' / 'lArmL'). The thing then
// rides on the hand (placed in the body's own update, after the hand: never a frame behind), and the hand takes it as
// a hand does (docs/characters/animation_principles.md): it opens wider than the thing first (the anticipation:
// Jeannerod's maximum grip aperture), the thumb already turned to oppose; then the fingers close round it one after
// another, first finger to little (the cascade); then the wrist settles it upright with a little overshoot (the
// follow-through). Let go (not called for a frame or two, or releaseItem), the fingers open off it and relax.
// opts: up (false: never kept upright), aim ({ axis: '-z', at: a point: that axis of the thing turned to it, e.g. a
// phone's screen to the eyes}), key (the surface's cache name if not the type), eat (0-1: how far it's come up to the
// mouth, for a body with no eating clip), level (in an emote: kept level as it is in play, EATEN), lips (where they are,
// where it's known better than from the head)
// HOW IT'S EATEN, in somebody else's hand as they play (opts.level): a hold of its own, turned from the thing's own so that
// it can be level at the mouth with the elbow low and out of the body, and fitted as any other. The thing's own hold stays
// for everything else (first person's, a food carried or thrown in a mode). round: any side of it's bitten, not one end.
// under: what's pinched flat by its edge has the thumb under it and the fingers on top: thumb on top, the palm's up, and no
// wrist bends far enough back to have it level at the mouth (it went in icing down). about: what lies along the palm turned
// end for end in it, and rolled so many degrees that the palm's behind it, the fingers up: flat on the palm, its end was only
// ever at the mouth with the elbow up by the ear or the hand in their own chest. lean: what stands on the palm rolled so many
// degrees into the fingers, so they're up behind it (dead flat on the palm it was only level at the mouth with the arm
// through the chest). GIVE: how far something level rocks on the fingers before the hand has to turn for it
const LEVEL = { level: true }, UNDER = { level: true, under: true }, ABOUT = { level: true, about: 100 }, NO = {}, GIVE = { pinch: 2, platform: 12, cradle: 12 };
export const EATEN = { burger: { level: true, round: true, lean: 40 }, doughnut: { level: true, round: true, under: true }, cookie: { level: true, round: true, under: true }, waffle: UNDER, swirl: UNDER, croissant: UNDER, pizza: UNDER, hotdog: ABOUT, taco: ABOUT, icedbun: ABOUT, sausageroll: { level: true, about: 110 }, pancakes: LEVEL };
const eaten = (h) => (h.opts.level && EATEN[h.type]) || NO, EATS = new Map();
export function eatSpec(h) { const E = eaten(h); if (!(E.under || E.about || E.lean)) return h.spec; let e = EATS.get(h.type); if (e && e.of === h.spec) return e.spec; const s = { ...h.spec }, o = (a) => (a[0] === '-' ? '+' : '-') + a[1];
  if (E.under) s.face = o(s.face || '-y'); else { if (E.about) s.m1 = [o(s.m1[0]), s.m1[1]]; if (E.lean) s.pt = [0.5, 0.5, 0.5]; s.roll = E.lean || -E.about; } EATS.set(h.type, e = { of: h.spec, spec: s }); return s; }
const BAKES = new Map(), _m4 = new THREE.Matrix4(), _m42 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _q5 = new THREE.Quaternion(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _s4 = new THREE.Vector3();
export const gripStats = { bakes: 0, ms: 0, worst: 0, ready: 0, made: (() => { try { return sessionStorage.getItem('rs_holdsmade') === '1' ? [] : null; } catch (e) { return null; } })() };      // (ready: taken from a file, holdsAhead)
// (sessionStorage rs_grips = '0': none of it, the way things were held before 2.31.274: placed at the hand, as it is)
const OFF = (() => { try { return sessionStorage.getItem('rs_grips') === '0'; } catch (e) { return false; } })();
export function holdItem(rag, side, obj, type, opts = {}) {
  const spec = GRIPS[type]; if (!rag || !obj || !spec || OFF) return null;
  const H = rag.holds || (rag.holds = {}); let h = H[side];
  // (its surface's name: the type, and its variant where it has one (a whisky bottle isn't a vodka bottle))
  const v = obj.userData && obj.userData.variant, key = opts.key || (v ? type + '#' + v : type) + ((obj.userData && obj.userData.nk) || '');      // (nk: a new model's shape, newitems.js)
  if (!h || h.obj !== obj || h.type !== type || h.key !== key) { if (h) endHold(rag, side, h); h = H[side] = { obj, type, spec, key, t: 0, out: 0, opts, bake: null, scale: -1, fw: 0, fv: 0 }; }
  h.opts = opts; h.seen = (rag.frameNo || 0); h.out = 0;
  // (in the hand only once the hand can be fitted to it: till then (a body still loading its hands) the caller puts it at
  // the hand itself. Taken as held before it could be fitted, nothing placed it: a pint left floating where it was last
  // put, a metre from the hand of someone walking into the pub)
  if (rag.digits && rag.digits[side]) bakeFor(rag, side, h); else simpleBake(rag, side, h);
  return placed(rag, side, h) ? h : null;
}
// (whether a hold puts its thing in the hand: fitted, and the hand's bone there to put it on: holdsPost)
function placed(rag, side, h) { const hb = rag.handBone ? rag.handBone[side] : -1; return !!(h && h.bake && hb >= 0 && rag.bones && rag.bones[hb]); }
export function releaseItem(rag, side) { const h = rag && rag.holds && rag.holds[side]; if (h) h.out = h.out || 1e-6; }
function endHold(rag, side, h) {
  const hp = rag.handPose && rag.handPose[side]; if (hp) { hp.grip = null; hp.gw = null; hp.open = 0; if (h.bake && (h.spec.up || h.opts.aim || h.spec.bite || h.spec.drink)) hp.q.identity(); }
  if (rag.holds) delete rag.holds[side];
}
// the thing's fitted place in this hand (worked out the first time, and again if it's been scaled)
function bakeFor(rag, side, h) {
  const s = Math.round(h.obj.scale.x * 20) / 20 || 1;
  if (h.bake && h.scale === s) return h.bake;
  const D = rag.digits && rag.digits[side]; if (!D) return null;
  const spec = eatSpec(h), eats = spec !== h.spec, key = rag.modelKey + '|' + side + '|' + h.key + (eats ? '~' : '') + '|' + s;
  let b = BAKES.get(key) || (!eats && aheadOf(rag.modelKey, side, h.key, s, D)) || fromAll(key, h, D, spec); if (b) BAKES.set(key, b);
  if (!b) { const S = surfaceOf(h.key, h.obj, h.spec.abs ? new THREE.Vector3(...h.spec.abs) : null); if (!S) return null; b = fitGrip(D, S, spec, s);
    if (!b || !b.T.elements.every(Number.isFinite)) { console.warn('grips: no fit for', h.type); return null; } BAKES.set(key, b);
    if (gripStats.made) gripStats.made.push({ key, type: h.type + (eats ? '~' : ''), spec: JSON.stringify(spec), looks: thingLooks(h.obj), close: thingLooks(h.obj, true), hand: handLooks(D), box: [...S.box.min.toArray(), ...S.box.max.toArray()], b });      // (tools/hands/allholds.mjs)
    gripStats.bakes++; gripStats.ms += b.ms; gripStats.worst = Math.max(gripStats.worst, b.pen); }
  h.bake = b; h.scale = s; return b;
}
// A THING'S HOLDS WORKED OUT BEFOREHAND, one for everybody's hand (assets/squad/<thing>_holds.prep, made by tools/hands/holds.mjs: S&D's bomb, in
// its carrier's hand as the shop opens and again as they plant it). Its surface and the fit were two seconds in one go on a slow phone,
// and the first tap on the shop waited for it. The same hold to the last bit (tests/bombhold.test.mjs), and never a stale one: the file says which
// spec, which shape of the thing (as it's made: its closest level) and which hand each was fitted to. Another one, no file, or not here yet: fitted
// on the spot as ever, nothing waits. (sessionStorage rs_holdfile = '0': without it)
const AHEAD = new Map(), near = (a, b, by) => !!a && !!b && a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by), r5 = (x) => Math.round(x * 1e5) / 1e5;
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>: tools/stamp.py)
// (the hand, in a few numbers: its axes, its joints, and a few points of its skin)
export function handLooks(D) { const M = D.h.model, v = [M.n, D.half ? 1 : 0, D.HL]; for (const p of [D.palm, D.along, D.across, ...D.piv]) v.push(p.x, p.y, p.z); for (let i = 0; i < 8; i++) { const q = Math.floor((i + 0.5) * M.n / 8) * 3; v.push(M.P[q], M.P[q + 1], M.P[q + 2]); } return v.map(r5); }
// (close: its closest shape only, what's held: a food's far ones come in when they like. And the thing: how many corners, and the sums of their places in its own frame)
export function thingLooks(obj, close) { const v = [0, 0, 0, 0], p = new THREE.Vector3(); const walk = (o, M) => { if (close && o.isLOD && o.levels[0]) o = o.levels[0].object; const A = o.geometry && o.geometry.attributes.position; const I = A && o.geometry.index && o.geometry.userData.once ? o.geometry.index : null;      /* (once: geo.js shareCorners) */ if (A) for (let i = 0, m = I ? I.count : A.count; i < m; i++) { p.fromBufferAttribute(A, I ? I.getX(i) : i).applyMatrix4(M); v[0]++; v[1] += p.x; v[2] += p.y; v[3] += p.z; }
  for (const c of o.children) { if (c.matrixAutoUpdate) c.updateMatrix(); walk(c, M.clone().multiply(c.matrix)); } }; walk(obj, new THREE.Matrix4()); return v.map(r5); }
export async function holdsAhead(type, obj) {
  try { if (OFF || AHEAD.has(type) || typeof DecompressionStream === 'undefined' || sessionStorage.getItem('rs_holdfile') === '0') return; AHEAD.set(type, null);
    const looks = thingLooks(obj), res = await fetch('./assets/squad/' + type + '_holds.prep' + VER); if (!res.ok) return;
    const d = readPrep(new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); if (!d) return;
    if (d.spec === JSON.stringify(GRIPS[type]) && near(d.looks, looks, 1e-3)) AHEAD.set(type, d.who); else console.warn('grips: the file\'s holds are not for this one, fitted here (node tools/hands/holds.mjs): ' + type); } catch (e) {}
}
function aheadOf(who, side, key, s, D) { const F = AHEAD.get(key), e = F && F[who + '|' + side], b = e && e.at[s]; if (!b || !near(e.hand, handLooks(D), 2.5e-4)) return null; gripStats.ready++; return { ...b, T: new THREE.Matrix4().fromArray(b.T), ms: 0 }; }
// EVERYTHING ELSE THE SQUAD HOLDS, THE SAME WAY (2.31.487): what each of them carries about a level and what's in their hands in their emotes and
// idles, in one file (assets/squad/all_holds.prep, tools/hands/allholds.mjs). Fitted as they were wanted, they were over a second of a pub's first
// frame and a stop for each new person's emote in the lobby. Checked just as the bomb's are: another shape, hand or spec, and it's fitted on the spot
// (name: another such file, for somewhere that isn't in every game: 'dingers', Dylan's things in his workshop, tools/dingers/holds.mjs)
const ALLH = [], allP = new Map(), LOOKS = new WeakMap();
export function holdsFile(name = 'all') { let P = allP.get(name); if (!P) allP.set(name, P = (async () => { try { if (OFF || typeof DecompressionStream === 'undefined' || sessionStorage.getItem('rs_holdfile') === '0') return;
  const res = await fetch('./assets/squad/' + name + '_holds.prep' + VER); if (!res.ok) { allP.delete(name); return; } ALLH.push(readPrep(new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()))); } catch (e) { allP.delete(name); } })()); return P; }
function fromAll(key, h, D, spec) { const F = ALLH.find(f => f && f.at[key]), e = F && F.at[key]; if (!e || F.spec[e.type] !== JSON.stringify(spec) || !near(e.hand || F.hand, handLooks(D), 2.5e-4)) return null;
  let l = LOOKS.get(h.obj); if (!l || l.close !== !!F.hand) { LOOKS.set(h.obj, l = thingLooks(h.obj, !!F.hand)); l.close = !!F.hand; } if (!(F.hand ? l[0] === e.looks[0] && near(e.looks.map(v => v / l[0]), l.map(v => v / l[0]), 8e-3) : near(e.looks, l, 1e-3))) return null; gripStats.ready++; if (e.box && !BOXES.get(h.key)) BOXES.set(h.key, { box: new THREE.Box3(new THREE.Vector3(...e.box), new THREE.Vector3(...e.box.slice(3))) });      // (where it's bitten goes by its size)
  const b = e.b || { q: Float32Array.from(e.q, v => v / 32767), T: e.T, pen: 0, out: 0, contact: [], tuck: [] }; return { ...b, T: new THREE.Matrix4().fromArray(b.T), ms: 0 }; }
// EVERYTHING THERE IS TO EAT AND DRINK, in one person's hand as somebody plays them (assets/squad/foods/<who>_holds.prep, tools/hands/foodholds.mjs):
// (a baguette's cuts and a pretzel's salt fall differently each time one's made: its corners counted, and the middle of them to 8 mm, is near enough)
// asked for when somebody comes in as them (js/mpsync.js), so nobody else's game stops for the first burger each of them picks up. True once it's
// in, or there isn't one, or it's been two seconds: till then what they hold is where their own screen has it
const FOODF = new Map();
export function foodHolds(who) { if (!who || who.includes(':')) return true;      // (a body that's nobody's in particular)
  let f = FOODF.get(who); if (!f) { FOODF.set(who, f = { in: false, t: performance.now() }); holdsFile('foods/' + who).finally(() => { f.in = true; }); } return f.in || performance.now() - f.t > 2000; }
// the old bodies' hold (no finger bones: one curl for the fingers): the thing against the palm, the palm turned to it,
// and, round something (a glass, a ball, a handle), the fingers curled as far as wraps them round it: a finger's
// length round a circle its radius (a pint: about half way; a thin handle: a fist). Anything else, the hold's own curl
function simpleBake(rag, side, h) {
  if (h.bake) return h.bake;
  const ax = rag.handAxes && rag.handAxes[side], c = rag.handC && rag.handC[side]; if (!ax) return null;
  const spec = h.spec, S = surfaceOf(h.key, h.obj, spec.abs ? new THREE.Vector3(...spec.abs) : null); if (!S) return null; const gp = holdPoint(spec, S);
  const w = ax.width.clone(), n = ax.palm.clone(), a = ax.along.clone(), D = { along: a, across: w, palm: n };
  // (a precision grasp's thing: on the fingers' side of the palm, its face to the palm)
  const m1 = spec.m1 || [spec.into || '+x', 'a'], m2 = spec.m2 || [spec.face || '-y', '-n'];
  const f1 = tilted(D, hAx(D, m1[1]), spec), R = new THREE.Matrix4(), Rr = rowsFrom(iAx(m1[0]), f1, iAx(m2[0]), hAx(D, m2[1]));
  R.set(Rr[0], Rr[1], Rr[2], 0, Rr[3], Rr[4], Rr[5], 0, Rr[6], Rr[7], Rr[8], 0, 0, 0, 0, 1);
  // (out from the palm by the thing's depth below its hold point, along the palm's facing)
  const ctr = (c || ax.wrist).clone(); let depth = 0.02;
  { const inv = R.clone().transpose(), d = n.clone().negate().applyMatrix4(inv); let best = 0; for (let i = 0; i < S.n; i += 7) { const x = S.P[i * 3] - gp.x, y = S.P[i * 3 + 1] - gp.y, z = S.P[i * 3 + 2] - gp.z; best = Math.max(best, -(x * d.x + y * d.y + z * d.z)); } depth = best; }
  const p = ctr.addScaledVector(n, 0.012 + depth).sub(gp.clone().applyMatrix4(R));
  R.setPosition(p);
  const round = ['wrap', 'sphere', 'handle', 'hook', 'cradle', 'trigger'].includes(spec.fam), k = rag.height || 1.7;
  const curl = round ? THREE.MathUtils.clamp(0.052 * k / Math.max(0.008, depth) / 4.5, 0.15, 1) : spec.curl || 0.35;
  h.bake = { T: R, q: null, simple: true, curl }; return h.bake;
}
// ---- each frame, inside the body's own update (ragdoll.js sync): first (before the hands are placed) the fingers and
// the wrist (turned to keep the thing upright or aimed, or to the mouth), then (after) the thing put in the hand
const HQ = () => new THREE.Quaternion(), HV = () => new THREE.Vector3(), _hT = HQ(), _hw = HQ(), _hc = HQ(), _hf = HQ(), _hQ = HQ(), _hr = HQ(), _hs = HQ(), _hn = HQ(), _ht = HQ(), _hu = HQ(), _hv = HQ(), _h1 = HQ(), _ha = HV(), _hb = HV(), _hd = HV(), _he = HV(), _hg = HV(), _hh = HV();      // (holdsPre's own, for everybody: made new each picture, they were 1 KB a hand)
const Y = new THREE.Vector3(0, 1, 0), _fx = new THREE.Quaternion(), _v7 = new THREE.Vector3(), _v8 = new THREE.Vector3(), _v9 = new THREE.Vector3();
const sstep = THREE.MathUtils.smoothstep, ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));
// (when each digit starts to close, after the hand's opened: thumb, then first finger to little; and how long it takes)
const CLOSE_AT = [0.1, 0.12, 0.145, 0.17, 0.195], CLOSE_T = 0.17, OPEN_T = 0.12, LET_GO = 0.22;
export function holdsPre(rag, dt) {
  const H = rag.holds; if (!H) return;
  for (const side in H) {
    const h = H[side], hp = rag.handPose && rag.handPose[side]; if (!hp) continue;
    // (let go: not held this frame or the last, or released: the fingers open, then it's done)
    if (!h.out && (rag.frameNo || 0) - h.seen > 2) h.out = 1e-6;
    const tick = h.lastF !== rag.frameNo; if (tick) { h.lastF = rag.frameNo; h.t += dt; if (h.out) h.out += dt; }      // (once a frame, however often the body's placed)
    const b = rag.digits && rag.digits[side] ? bakeFor(rag, side, h) : simpleBake(rag, side, h); if (!b) continue;
    const k = h.out ? Math.max(0, 1 - h.out / LET_GO) : 1;
    // the fingers: open wide, then each closing in turn; opening again off it as it's let go
    if (b.q) { hp.grip = b.q; const gw = hp.gw && hp.gw.length === 5 ? hp.gw : (hp.gw = new Float32Array(5));
      for (let d = 0; d < 5; d++) gw[d] = ease((h.t - CLOSE_AT[d]) / CLOSE_T) * k;
      hp.open = h.out ? 0.6 * Math.sin(Math.PI * Math.min(1, h.out / LET_GO)) : sstep(h.t, 0, OPEN_T); }
    else { const c = b.curl == null ? h.spec.curl || 0.4 : b.curl; hp.curl += (c * k - hp.curl) * Math.min(1, dt * 14); hp.mid = hp.curl; }
    if (h.out && k <= 0) { endHold(rag, side, h); continue; }
    // the wrist: kept so the thing stays upright (a drink), aimed (a phone at the eyes) or tipped to the mouth; eased
    // in on a spring as it's taken, a touch past and back (the follow-through)
    const o = h.opts, up = o.up === false ? null : h.spec.up, aim = o.aim;
    if (!up && !aim && !h.spec.bite && !h.spec.drink) continue;
    if (tick) { const tg = h.out ? 0 : 1, W = 15, Z = 0.62, st = Math.min(dt, 1 / 20); h.fv += (W * W * (tg - h.fw) - 2 * Z * W * h.fv) * st; h.fw += h.fv * st; }
    const part = rag.parts[side], body = part.body, bone = rag.bones[rag.list.indexOf(part)];
    // (the forearm's own line: from the elbow to the point the hand turns about at the wrist. Rolled about that line,
    // neither end of it moves: rolled about the middle of the arm's capsule instead, the wrist came 7mm off the hand
    // as an arm swung running with a pint)
    const ax = rag.handAxes && rag.handAxes[side], el = part.def.a, fl = ax ? _v7.copy(ax.wrist).sub(el).normalize() : _v7.copy(part.def.dir);
    rag.group.updateWorldMatrix(true, false); const gq = rag.group.getWorldQuaternion(_q4);
    // (the thing's turn now, in the world: the group's, the forearm's, the wrist's, its place in the hand)
    const fq = _q5.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
    const Tq = _hT.setFromRotationMatrix(b.T), wq = _hw.copy(gq).multiply(fq), cur = _hc.copy(wq).multiply(hp.q).multiply(Tq);
    const fix = _hf.identity();
    if (aim && aim.at) { const ax = axTo(aim.axis || '-z', _ha).applyQuaternion(cur), hand = rag.grip(side, _v6), want = _v5.copy(aim.at).sub(hand).normalize(); fix.setFromUnitVectors(ax, want);
      // (and turned about that line so its top is up, as a phone's shown to someone: aim.up, the thing's own axis that's its top)
      if (aim.up) { const u = axTo(aim.up, _hb).applyQuaternion(cur).applyQuaternion(fix), pu = u.addScaledVector(want, -u.dot(want)), py = _v4.copy(Y).addScaledVector(want, -want.y);
        if (pu.lengthSq() > 1e-4 && py.lengthSq() > 1e-4) { let a = pu.angleTo(py); if (_hd.copy(pu).cross(py).dot(want) < 0) a = -a; fix.premultiply(_hQ.setFromAxisAngle(want, a)); } } }
    else if (up) { const ax = axTo(up, _ha).applyQuaternion(cur); fix.setFromUnitVectors(ax, Y); }
    // (eating: as the hand comes up, a drink tipped to the lips (late: upright most of the way, then tipped as it
    // arrives, Alt Murphy et al. 2006), or the bitten end turned to the mouth (sooner: it leads the way in))
    const eat = rag.clips && rag.clips.cur === 'eat' ? 0 : (o.eat || 0);      // (an eating clip: held as it's carried, js/armpath.js takes it to the mouth from there)
    if (eat > 0.001 && (h.spec.drink || h.spec.bite)) {
      const mouth = mouthOf(rag, _v4), hand = rag.grip(side, _v6), to = _v5.copy(mouth).sub(hand).addScaledVector(_in.set(Math.sin(facing(rag)), 0, Math.cos(facing(rag))), -0.1); to.y = 0;      // (from in front: the hand's at the lips by then, and which way they were from it was anybody's guess)
       if (to.lengthSq() < 1e-6) to.set(Math.sin(facing(rag)), 0, Math.cos(facing(rag))); to.normalize();
      const after = _hr.copy(fix).multiply(cur);
      if (h.spec.drink) { const axis = _ha.crossVectors(Y, to).normalize(); fix.premultiply(_hQ.setFromAxisAngle(axis, h.spec.drink * DEG * sstep(eat, 0.3, 0.95))); }      // (its rim to them, the bottom of it out and up)
      else if (up && freeOf(h, b, rag, side).flat) { const f = _v6.copy(h.free.bite).applyQuaternion(_q1.copy(Tq).invert()).applyQuaternion(after), l = side === 'lArmR' ? 0.9 : -0.9, wx = Math.cos(facing(rag)) * l - Math.sin(facing(rag)), wz = -Math.sin(facing(rag)) * l - Math.cos(facing(rag));      // (something with a right way up: only its turn about straight up, so the icing stays on top and nothing falls out of a burger. In from the front and the hand's own side)
        fix.premultiply(_q1.setFromAxisAngle(Y, Math.atan2(f.z * wx - f.x * wz, f.x * wx + f.z * wz) * sstep(eat, 0.05, 0.8))); }
      else { const S = BOXES.get(h.key); if (S) { const gp = holdPoint(h.spec, S, _hb), bp = holdPoint({ pt: h.spec.bite }, S, _hd); const dir = bp.sub(gp).applyQuaternion(after).normalize(), want = _v5.copy(mouth).sub(hand).addScaledVector(_in, -0.1).addScaledVector(_in.set(Math.cos(facing(rag)), 0, -Math.sin(facing(rag))), side === 'lArmR' ? SIDE : -SIDE).normalize();      // (in from the hand's own side, as people do: straight in from in front takes a wrist folded right back on itself)
        fix.premultiply(_hQ.identity().slerp(_hs.setFromUnitVectors(dir, want), sstep(eat, 0.05, 0.8))); } }
    }
    _fx.identity().slerp(fix, Math.max(0, h.fw)); fix.copy(_fx);
    // the turn this needs at the wrist (in the arm's own bind frame), split into the forearm's roll and the wrist's bend:
    // as much as can be done by rolling the forearm is (as a person does), the wrist bends for the rest
    const want = _hn.copy(wq).invert().multiply(fix).multiply(wq).multiply(hp.q);
    if (!(eat > 0.001 && (h.spec.drink || h.spec.bite)) && !(aim && aim.at && aim.up)) { const fa0 = fl, lu = axTo(aim && aim.at ? aim.axis || '-z' : up || '+y', _ha).applyQuaternion(Tq);
      const u0 = _hb.copy(lu).applyQuaternion(hp.q), u1 = _hd.copy(lu).applyQuaternion(want);      // (that axis of the thing in the arm's frame: as it is, as it's wanted)
      const p0 = _he.copy(u0).addScaledVector(fa0, -u0.dot(fa0)), p1 = _hg.copy(u1).addScaledVector(fa0, -u1.dot(fa0));
      if (p0.lengthSq() > 1e-4 && p1.lengthSq() > 1e-4) { let r = p0.angleTo(p1); if (_hh.copy(p0).cross(p1).dot(fa0) < 0) r = -r;
        const rolled = _hs.setFromAxisAngle(fa0, r).multiply(hp.q), u2 = _hh.copy(lu).applyQuaternion(rolled);
        want.setFromUnitVectors(u2, u1).multiply(rolled); } }
    // (want = swing x twist: the twist about the forearm's own line, the swing what's left; the wrist bends 70 degrees at most)
    const fa = fl, dd = want.x * fa.x + want.y * fa.y + want.z * fa.z, tw = _ht.set(fa.x * dd, fa.y * dd, fa.z * dd, want.w).normalize();
    const swing = _hu.copy(want).multiply(_hv.copy(tw).invert()), ang = 2 * Math.acos(Math.min(1, Math.abs(swing.w)));
    (hp.full || (hp.full = new THREE.Quaternion())).copy(want);      // (all of it, for js/joints.js: how it's shared between the arm and the wrist is its own sum)
    if (ang > 70 * DEG) swing.slerp(_h1, 1 - 70 * DEG / ang);
    hp.q.copy(swing).multiply(tw); freeTurn(h, b, up, aim, eat, hp, rag.frameNo || 0, rag, side);
    // (the forearm rolls with it: its bone turned about its own line, the hand placed on it)
    // (turned about the elbow (its line's other end), so the bone's moved as well as turned: the bind's elbow, from the
    // bone's own middle, less the same turned)
    if (bone) { const c = rag.rig ? rag.rig.centre[rag.list.indexOf(part)] : part.def.center, d = _v8.copy(el).sub(c);
      bone.position.add(d.sub(_v9.copy(d).applyQuaternion(tw)).applyQuaternion(bone.quaternion)); bone.quaternion.multiply(tw); (h.roll || (h.roll = HQ())).copy(tw); }
  }
}
// what's held says which way it has to face, and which it needn't: a pint's as upright whichever way round it is, a burger
// goes to the mouth whichever way it's rolled. For js/joints.js (hp.free: that line, in the hand's own frame, what it
// costs to turn about it, how far it's gone to the mouth, and how far along that line the bitten end is: that's what stays at
// the mouth then, more than the palm)
// (h.free: its up and which way its bitten end is from the palm, in the hand's own frame; end: that end itself, from the wrist;
// flat: it's bitten from the side, not the top, so it can stay level all the way in)
function freeOf(h, b, rag, side) {
  let F = h.free; const S = BOXES.get(h.key); if (F && F.b === b && F.S === S) return F;      // (S: its size, known once its model's in)
  F = h.free = { b, S, up: new THREE.Vector3(), bite: new THREE.Vector3(), end: new THREE.Vector3(), at: new THREE.Vector3(), R: 0, has: false, flat: false, len: 0 }; const q = new THREE.Quaternion().setFromRotationMatrix(b.T), ax = rag.handAxes && rag.handAxes[side];
  F.up.copy(iAx(h.spec.up || '+y')).applyQuaternion(q);
  if (S && h.spec.bite) { const bp = holdPoint({ pt: h.spec.bite }, S), sc = h.obj && h.obj.scale ? h.obj.scale.x : 1; F.has = true; F.bite.copy(bp).sub(holdPoint(h.spec, S)); F.at.copy(holdPoint(h.spec, S)).multiplyScalar(sc); F.len = Math.min(0.12, F.bite.length()); F.bite.normalize().applyQuaternion(q); F.flat = !!(eaten(h).level && ax);
    // (round: whichever side of it's nearest is bitten, so it's its middle that's to be a bite away from the mouth)
    if (ax) { if (eaten(h).round) { const c = holdPoint({ pt: [0.5, h.spec.bite[1], 0.5] }, S); F.R = c.distanceTo(bp) * sc; bp.copy(c); } F.end.copy(bp).multiplyScalar(sc).applyMatrix4(b.T).sub(ax.wrist); } }
  if (S && ax && h.spec.drink) { const sc = h.obj && h.obj.scale ? h.obj.scale.x : 1, b3 = S.box, y = h.spec.up === '-y' ? 0 : 1, cx = h.spec.pt[0] > 0.9 ? 0.5 - 0.09 : 0.5; F.rim = Math.min(b3.max.x - b3.min.x, b3.max.z - b3.min.z) / 2 * sc * 0.92; F.end.copy(holdPoint({ pt: [cx, y, 0.5] }, S)).multiplyScalar(sc).applyMatrix4(b.T).sub(ax.wrist); }      // (its rim: how wide, and where its middle is from the wrist: biteOf)
  else if (S && h.spec.drink) F.len = Math.min(0.12, Math.abs(_v7.copy(holdPoint({ pt: [0.5, 1, 0.5] }, S)).sub(holdPoint(h.spec, S)).dot(iAx(h.spec.up || '+y'))));      // (a drink's rim)
  return F; }
function freeTurn(h, b, up, aim, eat, hp, f, rag, side) {
  const F = freeOf(h, b, rag, side), flat = F.flat && !!up, bites = F.has ? sstep(eat, 0.05, 0.8) : 0, o = hp.free || (hp.free = new Float64Array(15)), sips = h.spec.drink ? sstep(eat, 0.3, 0.95) : bites; hp.askF = f; hp.askW = Math.min(1, Math.max(0, h.fw)) * (up || aim ? 1 : bites);
  o[14] = 0;
  if (aim) { if (!(aim.at && !aim.up)) return; axTo(aim.axis || '-z', _v7).applyQuaternion(_q4.setFromRotationMatrix(b.T)); o[3] = 0.1; o[4] = -1; o[5] = o[9] = 0; }
  else { if (up) _v7.copy(F.up); else _v7.copy(F.bite); if (bites && up && !flat) _v7.lerp(F.bite, bites).normalize(); o[3] = 0.25; o[4] = bites; o[5] = flat ? 0 : sips * F.len; o[9] = 0; o[10] = F.len;
    if (sips > 0) { const k = rag.height / 1.68; rag.animPos('head', _v9); o[6] = _v9.x + Math.sin(facing(rag)) * 0.12 * k; o[7] = _v9.y - 0.09 * k; o[8] = _v9.z + Math.cos(facing(rag)) * 0.12 * k; if (h.opts.lips) { const l = h.opts.lips; o[6] = l.x; o[7] = l.y; o[8] = l.z; } o[9] = sips * Math.min(1, Math.max(0, h.fw));
      if (flat && F.R) { const l = side === 'lArmR' ? -FROM : FROM, n = F.R / Math.hypot(1, FROM); o[6] += (Math.cos(facing(rag)) * l + Math.sin(facing(rag))) * n; o[8] += (Math.cos(facing(rag)) - Math.sin(facing(rag)) * l) * n; } }
    if (flat) { o[11] = F.end.x; o[12] = F.end.y; o[13] = F.end.z; o[14] = F.R ? 2 : 1; } }      // (where their mouth is: main.js mouth. The arm was reached there with the palm, whatever it held going on past)
  hp.freeF = f; o[0] = _v7.x; o[1] = _v7.y; o[2] = _v7.z; }
// how what's in this hand goes to a mouth, for js/armpath.js: which way is up on it and which way its bitten end is from the
// palm, where that end (or the middle of the rim) is from the wrist, all in the hand's own frame as it was made. kind: 0 a
// drink (upright, then tipped up), 1 bitten from the top (the same, a little), 2 level all the way, 3 an end of it's bitten
// (the middle and the two ends of whatever's in that hand, from the wrist, as the hand was made: nine numbers, or null. js/armpath.js keeps them out of whoever's holding it)
const OWN = new WeakMap(); function ownBox(o) { let S = OWN.get(o); if (S) return S; const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), box = new THREE.Box3(), b = new THREE.Box3(); o.updateWorldMatrix(true, true); inv.copy(o.matrixWorld).invert(); o.traverse((c) => { const g = c.isMesh && c.geometry; if (!g || !g.attributes || !g.attributes.position) return; if (!g.boundingBox) g.computeBoundingBox(); box.union(b.copy(g.boundingBox).applyMatrix4(m.multiplyMatrices(inv, c.matrixWorld))); }); if (box.isEmpty()) return null; S = { box }; OWN.set(o, S); return S; }      // (an emote's own prop has no box of its own kept: once each)
export function heldEnds(rag, side) { const h = rag.holds && rag.holds[side], S = h && !h.out && h.bake && h.obj && (BOXES.get(h.key) || ownBox(h.obj)), ax = S && rag.handAxes && rag.handAxes[side]; if (!ax) return null; const b = h.bake; if (b.three && b.threeS === S) return b.three;
  const sc = h.obj && h.obj.scale ? h.obj.scale.x : 1, up = h.spec.up || '+y', k = 'xyz'.indexOf(up[1]), o = b.three = new Float64Array(9); b.threeS = S; for (let i = 0; i < 3; i++) { const pt = [0.5, 0.5, 0.5]; pt[k] = i === 0 ? 0.5 : i === 1 ? 0 : 1; holdPoint({ pt }, S, _v7).multiplyScalar(sc).applyMatrix4(b.T).sub(ax.wrist); o[i * 3] = _v7.x; o[i * 3 + 1] = _v7.y; o[i * 3 + 2] = _v7.z; } return o; }
export function biteOf(rag, side) { const h = rag.holds && rag.holds[side]; if (!h || h.out || !h.bake || !(h.spec.drink || h.spec.bite)) return null; const F = freeOf(h, h.bake, rag, side); if (!(F.end.lengthSq() > 0)) { if (!h.spec.drink || !rag.handC || !rag.handAxes) return null; F.rim = 0.033; F.end.copy(rag.handC[side]).sub(rag.handAxes[side].wrist).addScaledVector(F.up, 0.08); }      // (a drink whose model isn't in yet: about there)
  F.kind = h.spec.drink ? 0 : F.flat ? 2 : h.spec.up && h.spec.bite[1] > 0.9 ? 1 : 3; F.most = (h.spec.drink || 0) * DEG; return F; }
const _mo = new THREE.Vector3(), _in = new THREE.Vector3(), SIDE = 0.09, FROM = 0.9;      // (FROM: how far round to the hand's own side food comes in from, to so much from in front)
// (which way they're facing: an emote that turns them right round does it to the pose alone, emotes.js out.spin)
const facing = (rag) => rag.yaw + (rag.frameNo - rag.spunF < 2 ? rag.spun : 0);
function mouthOf(rag, out) { const k = rag.height / 1.68; rag.pos ? rag.pos('head', out) : out.set(0, 1.5, 0); return out.add(_mo.set(Math.sin(facing(rag)) * 0.1 * k, -0.07 * k, Math.cos(facing(rag)) * 0.1 * k)); }
// (level food rocks on the palm or the fingertips by as much as it can, about where it's held, before it's seen to tip)
function rock(h, at, q) { const F = h.free, u = axTo(h.spec.up, _v5).applyQuaternion(q), a = Math.acos(Math.min(1, Math.max(-1, u.y))), l = Math.hypot(u.x, u.z); if (l < 1e-4) return;
  const t = Math.min(a, (GIVE[h.spec.site] || 0) * DEG) * Math.min(1, h.fw), k = _q1.setFromAxisAngle(_v5.set(-u.z / l, 0, u.x / l), t); _v6.copy(F.at).applyQuaternion(q); at.add(_v6); at.sub(_v6.applyQuaternion(k)); q.premultiply(k); }
// after the hands: each thing into its hand (the hand bone's move of its bind, times the thing's place in it)
export function holdsPost(rag) {
  const H = rag.holds; if (!H) return;
  rag.group.updateWorldMatrix(true, false);
  for (const side in H) {
    const h = H[side], b = h.bake; if (!b || h.out) continue;      // (let go: wherever it's put next, the fingers opening off it)
    const hb = rag.handBone && rag.handBone[side]; const bone = hb >= 0 ? rag.bones[hb] : null; if (!bone) continue;
    const c = rag.rig ? rag.rig.centre[hb] : rag.parts[side].def.center;
    _m4.compose(bone.position, bone.quaternion, _s4.set(1, 1, 1)).multiply(_m42.makeTranslation(-c.x, -c.y, -c.z)).premultiply(rag.group.matrixWorld).multiply(b.T);
    const o = h.obj; _m4.decompose(_v4, _q4, _s4);
    if (h.free && h.free.flat && h.fw > 0) rock(h, _v4, _q4);
    if (o.parent && o.parent.matrixWorld && !o.parent.isScene) { o.parent.updateWorldMatrix(true, false); _m42.copy(o.parent.matrixWorld).invert(); _m4.premultiply(_m42); _m4.decompose(_v4, _q4, _s4); }
    o.position.copy(_v4); o.quaternion.copy(_q4);
    if (o.matrixAutoUpdate === false) o.updateMatrix();
  }
}
// the hand's point a thing is at now (for anyone placing something else by it)
export function holding(rag, side) { const h = rag && rag.holds && rag.holds[side]; return h && !h.out && placed(rag, side, h) ? h : null; }
