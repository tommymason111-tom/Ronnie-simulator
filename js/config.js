// RONNIE SIMULATOR — Phase 1 tuning.
// Names, rig scales and food Bulk values come from the design doc
// (sections 18.1, 18.3 and 19). The Bulk thresholds are scaled down for
// Phase 1 so you can reach Ronnie XL in a few minutes of eating —
// change BULK_THRESHOLDS to the doc's 0/100/250/450/700/1000 for the full grind.

// VR is PAUSED (owner, 2026-12-03), not removed: every VR entry point (the title's QUEST icon and ENTER VR, PLAY IN VR,
// the HEADSET how-to tab) is hidden and nothing asks navigator.xr for a session, so a Quest browser gets the flat game.
// All the VR code stays. Turn it back on here, or for one tab with sessionStorage rs_vr = '1' (dev panel: VR tab).
export const VR_ENABLED = false;
export const vrOn = () => { if (VR_ENABLED) return true; try { return sessionStorage.getItem('rs_vr') === '1'; } catch (e) { return false; } };

export const STAGES = [            // ten stages: the top one takes the food the old sixth stage did, and is MUCH bigger
  { name: 'Little Ronnie',    bulk: 0,   scale: 1.00, belly: 1.00 },
  { name: 'Snacky Ronnie',    bulk: 25,  scale: 1.06, belly: 1.20 },
  { name: 'Chunky Ronnie',    bulk: 55,  scale: 1.12, belly: 1.45 },
  { name: 'Big Ronnie',       bulk: 90,  scale: 1.19, belly: 1.70 },
  { name: 'Very Big Ronnie',  bulk: 130, scale: 1.27, belly: 1.95 },
  { name: 'Huge Ronnie',      bulk: 175, scale: 1.35, belly: 2.20 },
  { name: 'Massive Ronnie',   bulk: 225, scale: 1.44, belly: 2.45 },
  { name: 'Colossal Ronnie',  bulk: 280, scale: 1.53, belly: 2.65 },
  { name: 'Mega Ronnie',      bulk: 340, scale: 1.63, belly: 2.85 },
  { name: 'Ronnie XXXL',      bulk: 400, scale: 1.75, belly: 3.00 },
];
// a stage's `scale` is how BIG he is (reach, eating, throwing...), not how tall: bigger means wider and fatter, only a
// little taller, so the top stage (about +7.5%: a few cm more clearance under the 1.98m pub door frames than +9% gave) still walks under every 2.0m+ door frame
export const heightOf = (s) => 1 + ((s || 1) - 1) * 0.10;
// how wide a body is drawn at size s, fat f (0..1): grows a lot more than the height (3x at the top stage)
export const widthOf = (s, f) => (s || 1) * (1 + 0.75 * (f || 0));

export const FOODS = {
  burger:   { label: 'Burger',      bulk: 15, bites: 3, radius: 0.06, mass: 0.5 },
  pizza:    { label: 'Pizza slice', bulk: 12, bites: 2, radius: 0.07, mass: 0.3 },
  doughnut: { label: 'Doughnut',    bulk: 10, bites: 2, radius: 0.055, mass: 0.2 },
  can:      { label: 'MONSTER Energy', bulk: 20, bites: 1, radius: 0.04, mass: 0.5, drink: true },
  broccoli: { label: 'Broccoli',    bulk: -15, bites: 1, radius: 0.05, mass: 0.2, veg: true },
  carrot:   { label: 'Carrot',      bulk: -8,  bites: 1, radius: 0.045, mass: 0.15, veg: true },
  celery:   { label: 'Celery',      bulk: -10, bites: 1, radius: 0.05, mass: 0.1, veg: true },
  sprout:   { label: 'Brussels sprout', bulk: -5, bites: 1, radius: 0.03, mass: 0.05, veg: true },
  hotdog:   { label: 'Hot dog',     bulk: 14, bites: 3, radius: 0.06, mass: 0.3 },
  fries:    { label: 'Chips',       bulk: 12, bites: 3, radius: 0.05, mass: 0.2 },
  kebab:    { label: 'Doner kebab', bulk: 18, bites: 3, radius: 0.06, mass: 0.4 },
  chicken:  { label: 'Fried chicken', bulk: 13, bites: 2, radius: 0.05, mass: 0.2 },
  taco:     { label: 'Taco',        bulk: 11, bites: 2, radius: 0.06, mass: 0.2 },
  crisps:   { label: 'Crisps',      bulk: 8,  bites: 2, radius: 0.06, mass: 0.1 },
  choc:     { label: 'Chocolate bar', bulk: 9, bites: 2, radius: 0.06, mass: 0.1 },
  cookie:   { label: 'Cookie',      bulk: 6,  bites: 1, radius: 0.045, mass: 0.05 },
  icecream: { label: 'Ice cream',   bulk: 10, bites: 2, radius: 0.045, mass: 0.15 },
  sausageroll: { label: 'Sausage roll', bulk: 11, bites: 2, radius: 0.05, mass: 0.15 },
  nuggets:  { label: 'Chicken nuggets', bulk: 14, bites: 3, radius: 0.055, mass: 0.25 },
  pasty:    { label: 'Cornish pasty', bulk: 16, bites: 3, radius: 0.06, mass: 0.3 },
  onionrings: { label: 'Onion rings', bulk: 11, bites: 2, radius: 0.06, mass: 0.15 },
  burrito:  { label: 'Burrito', bulk: 17, bites: 3, radius: 0.06, mass: 0.35 },
  waffle:   { label: 'Waffle', bulk: 13, bites: 2, radius: 0.06, mass: 0.15 },
  pancakes: { label: 'Pancake stack', bulk: 15, bites: 3, radius: 0.055, mass: 0.25 },
  churros:  { label: 'Churros', bulk: 12, bites: 2, radius: 0.05, mass: 0.15 },
  cupcake:  { label: 'Cupcake', bulk: 10, bites: 2, radius: 0.04, mass: 0.1 },
  apple:    { label: 'Apple',       bulk: -6, bites: 1, radius: 0.038, mass: 0.15, veg: true },
  pear:     { label: 'Pear',        bulk: -6, bites: 1, radius: 0.04, mass: 0.15, veg: true },
  orange:   { label: 'Orange',      bulk: -6, bites: 1, radius: 0.038, mass: 0.15, veg: true },
  banana:   { label: 'Banana',      bulk: -7, bites: 1, radius: 0.05, mass: 0.12, veg: true },
  tomato:   { label: 'Tomato',      bulk: -5, bites: 1, radius: 0.034, mass: 0.1, veg: true },
  cucumber: { label: 'Cucumber',    bulk: -8, bites: 1, radius: 0.05, mass: 0.2, veg: true },
  pepper:   { label: 'Pepper',      bulk: -6, bites: 1, radius: 0.04, mass: 0.12, veg: true },
  cauliflower: { label: 'Cauliflower', bulk: -12, bites: 1, radius: 0.045, mass: 0.2, veg: true },
  poop:     { label: 'Poop', bulk: 0, bites: 1, radius: 0.045, mass: 0.2, poop: true },
  beer:     { label: 'Bottle of lager', bulk: 15, bites: 1, radius: 0.035, mass: 0.4, drink: true, beer: true, booze: true },
  dart:     { label: 'Dart', bulk: 0, bites: 1, radius: 0.025, mass: 0.02, dart: true, prop: true },
  bat:      { label: 'Table tennis bat', bulk: 0, bites: 1, radius: 0.02, mass: 0.1, bat: true, prop: true },
  pint:     { label: 'GUINNESS STOUT', bulk: 20, bites: 1, radius: 0.045, mass: 0.6, drink: true, stout: true, booze: true },
  shake:    { label: 'Protein shake', bulk: 25, bites: 1, radius: 0.04, mass: 0.5, drink: true, shake: true },
  // the Lidl bakery
  croissant: { label: 'Croissant', bulk: 11, bites: 2, radius: 0.05, mass: 0.1, bake: true },
  baguette:  { label: 'Baguette', bulk: 16, bites: 4, radius: 0.06, mass: 0.25, bake: true },
  muffin:    { label: 'Chocolate muffin', bulk: 13, bites: 2, radius: 0.045, mass: 0.12, bake: true },
  painchoc:  { label: 'Pain au chocolat', bulk: 12, bites: 2, radius: 0.045, mass: 0.1, bake: true },
  swirl:     { label: 'Cinnamon swirl', bulk: 12, bites: 2, radius: 0.05, mass: 0.1, bake: true },
  icedbun:   { label: 'Iced finger bun', bulk: 12, bites: 2, radius: 0.045, mass: 0.12, bake: true },
  pretzel:   { label: 'Pretzel', bulk: 10, bites: 2, radius: 0.05, mass: 0.1, bake: true },
  // things to throw
  magazine:  { label: 'Magazine', bulk: 0, bites: 1, radius: 0.06, mass: 0.2, prop: true, mag: true },
  lidlbag:   { label: 'Lidl bag', bulk: 0, bites: 1, radius: 0.09, mass: 0.4, prop: true, bag: true },
  // the pub: bottles off the back bar, condiments and beer mats off the tables, the chairs themselves
  spirit:    { label: 'Bottle off the back bar', bulk: 18, bites: 1, radius: 0.04, mass: 0.8, drink: true, spirit: true },
  condiment: { label: 'Condiment', bulk: 0, bites: 1, radius: 0.035, mass: 0.3, prop: true, condiment: true },
  beermat:   { label: 'Beer mat', bulk: 0, bites: 1, radius: 0.03, mass: 0.01, prop: true, mat: true, flat: true },
  chair:     { label: 'Pub chair', bulk: 0, bites: 1, radius: 0.3, mass: 5.0, prop: true, chair: true, big: true },
  // behind the bar (Run the Pub): glasses and cups to fill, and what goes in them
  glass:     { label: 'Empty pint glass', bulk: 0, bites: 1, radius: 0.042, mass: 0.3, prop: true, vessel: 'glass' },
  mug:       { label: 'Empty mug', bulk: 0, bites: 1, radius: 0.04, mass: 0.3, prop: true, vessel: 'mug' },
  cup:       { label: 'Empty cup', bulk: 0, bites: 1, radius: 0.038, mass: 0.1, prop: true, vessel: 'cup' },
  cider:     { label: 'Bottle of cider', bulk: 14, bites: 1, radius: 0.035, mass: 0.4, drink: true, booze: true },
  wine:      { label: 'Glass of wine', bulk: 10, bites: 1, radius: 0.04, mass: 0.25, drink: true, booze: true },
  coffee:    { label: 'Coffee', bulk: 4, bites: 1, radius: 0.04, mass: 0.3, drink: true },
  soft:      { label: 'Soft drink', bulk: 8, bites: 1, radius: 0.038, mass: 0.3, drink: true },
  sodagun:   { label: 'Soft-drink gun', bulk: 0, bites: 1, radius: 0.04, mass: 0.4, prop: true, gun: true },
};

// the new item models' new things (js/newitems.js), only while they're switched on (sessionStorage rs_newitems = '1'): a
// pint of lager (Foster's, Corona, Madrí: its sounds a pint's), a crushed can (rubbish to throw)
try { if (sessionStorage.getItem('rs_newitems') === '1') Object.assign(FOODS, {
  lager: { label: 'Pint of lager', bulk: 15, bites: 1, radius: 0.045, mass: 0.6, drink: true, lager: true, booze: true, sfx: 'pint' },
  crushed: { label: 'Crushed can', bulk: 0, bites: 1, radius: 0.04, mass: 0.05, prop: true, crushed: true, sfx: 'can' } }); } catch (e) {}

export const TUNING = {
  gravity: -9.81,
  biteCooldown: 0.45,      // seconds between bites
  mouthRadius: 0.11,       // metres (multiplied by Ronnie's scale)
  grabRadius: 0.13,        // metres (multiplied by Ronnie's scale)
  chugTime: 1.2,           // seconds of tilted can at mouth to finish it
  chugTiltDeg: 60,         // can must tilt more than this to chug
  locoDuration: 10,        // MANGO LOCO MODE seconds
  locoMultiplier: 3,       // x3 Bulk during LOCO MODE
  throwBoost: 1.35,        // thrown objects fly a bit further than real life
  swatSpeed: 1.6,          // hand speed (m/s) needed to swat veg
  gagTime: 2.0,            // green screen tint after veg gets in
  respawnDelay: 3.5,
  firstAttackDelay: 25,    // seconds before Tommy's first broccoli
  attackInterval: [16, 26],// seconds between broccoli attacks
  broccoliSpeed: 3.0,      // m/s horizontal — slow enough to react, fast enough to sting
  snapTurnDeg: 30,
  moveSpeed: 2.6,          // smooth locomotion m/s
};

// Room: 5m x 4.5m, ceiling 2.6m (section 39.1). Origin at room centre on the floor.
export const ROOM = { w: 5, d: 4.5, h: 2.6 };

// Everything healthy the squad can lob at Ronnie, and the junk food that lies around.
export const VEG_TYPES = ['broccoli', 'carrot', 'celery', 'sprout', 'apple', 'pear', 'orange', 'banana', 'tomato', 'cucumber', 'pepper', 'cauliflower'];
export const BAKERY_TYPES = ['croissant', 'baguette', 'muffin', 'painchoc', 'swirl', 'icedbun', 'pretzel', 'doughnut', 'cookie', 'sausageroll'];
export const JUNK_TYPES = ['burger', 'pizza', 'doughnut', 'hotdog', 'fries', 'kebab', 'chicken', 'taco', 'crisps', 'choc', 'cookie', 'icecream', 'sausageroll', 'nuggets', 'pasty', 'onionrings', 'burrito', 'waffle', 'pancakes', 'churros', 'cupcake'];
// a thrower's favourite about a third of the time, otherwise anything healthy
export function pickVeg(fav) { return fav && Math.random() < 0.35 ? fav : VEG_TYPES[Math.floor(Math.random() * VEG_TYPES.length)]; }
export function pickJunk() { return JUNK_TYPES[Math.floor(Math.random() * JUNK_TYPES.length)]; }
