// Game modes (design doc Parts 4–6), all playable in Ronnie's bedroom:
//   CLASSIC            — eat, grow, Tommy roasts you and lobs broccoli
//   SQUAD INTERVENTION — an Intervention Meter fills as you eat; when it's full
//                        a squad member tries their move. Every one fails.
//                        Ends with the receipt: "INTERVENTIONS SUCCESSFUL: 0"
//   VEGGIE WAR         — the squad attacks in waves of veg; swat, block, eat
//   CATCH & BULK      — Harry "throws the food away" — catch it in your mouth
//   BULK-OFF          — 60 seconds, eat as much as you can (1 player or 2 player pass-and-play)
// Modes are picked on the start screen or from GAME MODE in the pause menu
// (press a button with your hand, or tap it on a phone).
import * as THREE from 'three';
import { SquadMember, SQUAD, wormLen } from './squad.js';
import { soonest, isIn, inSight, firstLook, Latecomers } from './latecomers.js';
import { DINER_SEATS } from './levels/restaurant.js';
import { canvasTex, FONT } from './textures.js';
import { sfx, playTune, shout, loadSfx, sfxOff } from './audio.js';
import { Item } from './foods.js';
import { pintInHand, setPintLevel } from './pint.js';
import { tinderFlame } from './brands.js';
// Aidan's pint at your lips: its rim just under the middle of your view, the glass tipped up away to the right
const BEER_RIM = new THREE.Vector3(-0.88, -0.4, 0.26).normalize(), BEER_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), BEER_RIM);
const BEER_AT = new THREE.Vector3(-0.01, -0.085, -0.2).addScaledVector(BEER_RIM, -0.075), _bp = new THREE.Vector3(), _bq = new THREE.Quaternion(), _be = new THREE.Euler();
import { TURKEY_LEN } from './cutscenes.js';
import { BbqMode } from './bbqmode.js';
import { pickVeg, pickJunk, FOODS } from './config.js';
import { RunPub } from './runpub.js';
import { SpriteLayer } from './perf.js';
import { resetAwards, pickAwards, track, planReceipt, drawReceipt, art } from './awards.js';
import { record as rival, endLine } from './rivals.js';
import { count, flush, bestOf } from './progress.js';
import { roomNum } from './roomopts.js';
import { submitScore, postRanked, scoreId } from './leaderboard.js';
import { reportGame, statMode } from './stats.js';      // (PLAYER STATS: a room's game, at its end)
import { DateNight } from './datenight.js';      // (DATE NIGHT: the films and their games)
import { ronnie } from './ronnie.js';      // (Ronnie's own lines)
import { narrator } from './narrator.js';      // (the narrator reads the attack cards out)
import { attackBy, ATTACK, playSong } from './voices.js';
import { SONG } from './dylansong.js';      // (an attack's lines cut in over anyone talking)
import { juice } from './juice.js';
import { toYou } from './youname.js';      // (lines about you: your character's name)
const _glowP = new THREE.Vector3();

export const MODES = {
  everyone:     { name: 'THE WHOLE SQUAD', desc: 'Everyone\'s here. Eat while they take turns to stop you.', time: 0 },
  classic:      { name: 'CLASSIC', desc: 'Eat, grow, dodge Tommy\'s broccoli.', time: 0, hidden: true },
  intervention: { name: 'SQUAD INTERVENTION', desc: 'Everyone tries to stop you. Nobody can.', time: 240, hidden: true },
  veggie:       { name: 'VEGGIE WAR', desc: 'The squad attacks with veg. Survive 2½ minutes.', time: 150, hidden: true },
  catch:        { name: 'CATCH & EAT', desc: 'Catch Harry\'s throws in your mouth.', time: 70, hidden: true },
  bulkoff:     { name: 'EAT-OFF', desc: '60 seconds. Eat everything.', time: 60 },
  bulkoff2:    { name: 'EAT-OFF 2P', desc: 'Pass-and-play: who eats more in 60s?', time: 60 },
  bulkoffr:    { name: 'RANKED EAT-OFF', desc: 'Everyone in the room at once: most eaten in 60s wins, your rating on the line.', time: 60 },
  sweep:        { name: 'SUPERMARKET SWEEP', desc: '90 seconds, one trolley. Grab the most calories. Dodge Oliver.', time: 90, place: 'shop' },
  bbq:          { name: "IAN'S BARBECUE", desc: 'Round Lewis\'s house. Ian\'s forcing healthy burgers on you: get big enough to fight back.', time: 180, place: 'garden' },
  roam:         { name: 'FREE ROAM', desc: 'Have a look round. Everyone\'s here, nobody attacks.', time: 0 },
  runpub:       { name: 'RUN THE PUB', desc: 'Behind the bar at the Oysterfleet. Serve the punters, break up the fights, don\'t drink the stock.', time: 360, place: 'pub' },
  date:         { name: 'DATE NIGHT', desc: 'Eat when Chloe looks away. 3 catches and it\'s salad.', time: 180, place: 'restaurant' },
  imposter:     { name: 'IMPOSTER', desc: 'Multiplayer at the Oysterfleet. Do your jobs, find the imposter, vote them out.', time: 0, place: 'pub', mp: true, hidden: true },
  imposter2:    { name: 'IMPOSTER', desc: 'Multiplayer at the Oysterfleet, with two imposters.', time: 0, place: 'pub', mp: true, hidden: true },
  boss:         { name: 'BOSS FIGHT', desc: 'A giant mate. Eat to power up, throw food to bring them down. Solo or co-op.', time: 0, places: ['pub', 'garden'] },      // (BOSS FIGHT: boss.js)
  // 5-A-SIDE (the cage only; solo with bots or a room): see js/fives/index.js
  fives:        { name: '5-A-SIDE', desc: 'Five a side in the cage, with the squad. Pass, shoot, nutmeg, eat a pie.', time: 0, place: 'cage' },
  // ROCKET LEAGUE (the bowl only; solo with bots or a room): see js/salad/index.js. (this.fives holds it too: one match at a time)
  salad:        { name: 'ROCKET LEAGUE', desc: 'Car football in a giant salad bowl. Everybody has their own car. Boost, jump, bury it.', time: 0, place: 'bowl' },
  // 5 NIGHTS AT THE OYSTERFLEET (on your own): see js/nights/index.js. (this.fives holds it as well)
  nights:       { name: '5 NIGHTS', desc: 'You\'re the night watch. Four animatronic barmen, two doors, eleven cameras, and not enough electric to last till six.', time: 0, place: 'pub' },
  // RACE A MATE (Lidl only; solo with the squad or a room): see js/trolley/index.js. (this.fives holds it as well)
  trolley:      { name: 'RACE A MATE', desc: 'Three laps in your own car from ROCKET LEAGUE: the lane, the wood, the front, and through Lidl. Slide the bends, bump everybody, throw the food.', time: 0, place: 'shop' },
  // PROP HUNT (multiplayer: the pub, Lidl, Lewis's): see prophunt.js
  prophunt:     { name: 'PROP HUNT', desc: 'Multiplayer hide and seek. Hiders turn into things, seekers find them.', time: 0, mp: true, hidden: true },
  // SEARCH AND DESTROY (the pub, Lidl, Lewis's; solo with bots or a room): see snd.js
  snd:          { name: 'SEARCH & DESTROY', desc: 'Two teams, one bomb. Pick a gun each round, plant or defuse the bomb.', time: 0, places: ['pub', 'shop', 'garden'] },
  // GUN GAME (the same three, its second game; on your own with bots or a room): see gungame.js. The director's mode is 'snd' with gg on
  gungame:      { name: 'GUN GAME', desc: 'Everybody for themselves. Every kill gives you the next gun: first through them all wins.', time: 0, places: ['pub', 'shop', 'garden'] },
};
// a mode id the director can start, its variants included (Run the Pub's nights 'runpub1' / 'runpub3', Free Roam's 'roam0'):
// what a room's 'restart' / 'warm' name. (Checking MODES alone dropped the nights: a guest never got the host's QUIET NIGHT
// or CUP FINAL, nor any PLAY AGAIN of one)
// the recordings a game can't play: not fetched, nor kept decoded, till another starts (audio.js sfxOff)
export const soundsOff = (id) => id === 'snd' || id === 'gungame' || id === 'fives' || id === 'salad' || id === 'trolley' || id === 'nights' ? ['food', 'power'] : [];
export const isMode = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(MODES, id.replace(/^(runpub)[13]$/, '$1').replace(/^roam0$/, 'roam').replace(/^bossme$/, 'boss'));
// which modes each place offers (also used by the start screen)
export function modesFor(place) {
  const only = { shop: ['sweep', 'trolley', 'snd', 'gungame', 'roam'], garden: ['bbq', 'boss', 'snd', 'gungame', 'roam'], restaurant: ['date', 'roam'], grid: ['roam'], cage: ['fives'], bowl: ['salad'] }[place];      // (boss: BOSS FIGHT)     // these places have one game each (and free roam)
  if (only) return only;
  return Object.keys(MODES).filter(id => {
    const m = MODES[id];
    if (m.hidden) return false;
    if (m.place && m.place !== place) return false;
    if (m.places && !m.places.includes(place)) return false;
    if (m.big && place === 'bedroom') return false;
    return true;
  });
}
const ATTACKS = {
  tommy:  [{ key: 'trip', icon: '\uE059', title: 'TOMMY HAS ATTACKED YOU WITH HIS FINAL BALL', sub: 'DOWN FOR 2.5 SECONDS' }],
  noah:   [{ key: 'tackle', icon: '\uE08F', title: 'TACKLED BY NOAH!', sub: 'FLOORED!', sfx: 'tackle' }],
  aidan:  [{ key: 'beer', icon: '\uE017', title: 'AIDAN O FORCES YOU TO HAVE ONE MORE BEER!', sub: 'DIZZY!', sfx: 'glass' }],
  harry:  [{ key: 'dating', icon: '\uE028', title: 'HARRY DISTRACTS YOU WITH HIS DATING HISTORY', sub: 'STUCK LISTENING!', sfx: 'kiss' }],
  ethan:  [{ key: 'pepsi', icon: '\uE03F', title: 'ETHAN HITS YOU WITH A PEPSI MAX ATTACK!', sub: 'FIZZED! NO EATING!', sfx: 'psst' }],
  connor: [{ key: 'jig', icon: '\uE089', title: 'CONNOR GIVES YOU AN IRISH JIG ATTACK!', sub: 'DANCE, RONNIE!', sfx: 'clap' }],
  lewis:  [{ key: 'siu', icon: '\uE08E', title: 'LEWIS IS RONALDO! YOU SIUUU WITH HIM!', sub: 'SIUUUUUUU!', sfx: 'siu', style: 'portugal' }],
  ian:    [{ key: 'bbq', icon: '\uE03C', title: 'IAN FIRES UP THE HEALTHY BARBECUE!', sub: 'INCOMING GRILLED VEG!', sfx: 'sizzle' },
           { key: 'rod', icon: '\uE09F', title: 'IAN CATCHES YOU ON HIS FISHING ROD!', sub: 'HOOKED FOR 5 SECONDS' }],
  chloe:  [{ key: 'diet', icon: '\uE00F', title: 'CHLOE PUTS YOU ON A DIET!', sub: 'NO EATING!', sfx: 'powerdown' }],
  aidanw: [{ key: 'knee', icon: '\uE01F', title: 'AIDAN W\'S KNEE IS PLAYING UP!', sub: 'YOU HAVE TO HEAR ALL ABOUT IT' }],
  oliver: [{ key: 'flash', icon: '\uE06F', title: 'OLIVER BLINDS YOU WITH HIS CAMERA FLASH!', sub: 'GONE VIRAL!' }],
  dylan:  [{ key: 'oasis', icon: '\uE06C', title: 'DYLAN SINGS YOU OASIS', sub: 'STUCK LISTENING! WITH FEELING!', sfx: 'strum' }],
  alfie:  [{ key: 'nutmeg', icon: '\uE08E', title: 'ALFIE NUTMEGS YOU!', sub: 'SPUN ROUND!' }],
  ben:    [{ key: 'turkey', icon: '\uE08C', title: 'BEN TAKES YOU TO TURKEY!', sub: 'TO GET YOUR HAIRLINE DONE' }],
  joe:    [{ key: 'worm', icon: '\uE07A', title: 'JOE MAKES YOU WATCH HIS WORM!', sub: 'NOBODY EATS DURING THE WORM', sfx: 'boing' }],
};
const ANNOUNCE_T = 2;
// what each thing's worth in calories: the Supermarket Sweep's score (the trolley's total), the eat-off's calorie counter
export const kcalOf = (it) => KCAL[it.type] ?? Math.round((it.def.bulk || 0) * 25);
export const KCAL = { nuggets: 430, pasty: 480, onionrings: 380, burrito: 600, waffle: 310, pancakes: 520, churros: 360, cupcake: 300, spirit: 230, can: 160, burger: 550, pizza: 290, doughnut: 260, hotdog: 330, fries: 420, kebab: 900, chicken: 380, taco: 230, crisps: 180, choc: 250, cookie: 210, icecream: 270, sausageroll: 330, pint: 210, shake: 320, beer: 150, croissant: 230, baguette: 650, muffin: 420, painchoc: 280, swirl: 340, icedbun: 300, pretzel: 290 };
const kc = (n) => Math.round(n).toLocaleString('en-GB') + ' kcal';
const TROLLEY_PARTS = 12;
// a shopping trolley (the basket is open on top so you can see what's in it)
function makeTrolley() {
  const g = new THREE.Group(), steel = new THREE.MeshLambertMaterial({ color: 0xb8bec6 }), blue = new THREE.MeshLambertMaterial({ color: 0x1e4ea8 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(0.6, 0.02, 0.8), steel, 0, 0.55, 0);                       // basket floor
  add(new THREE.BoxGeometry(0.6, 0.35, 0.02), steel, 0, 0.72, 0.4); add(new THREE.BoxGeometry(0.6, 0.35, 0.02), steel, 0, 0.72, -0.4);
  add(new THREE.BoxGeometry(0.02, 0.35, 0.8), steel, 0.3, 0.72, 0); add(new THREE.BoxGeometry(0.02, 0.35, 0.8), steel, -0.3, 0.72, 0);
  add(new THREE.BoxGeometry(0.64, 0.05, 0.05), blue, 0, 0.98, -0.46);                  // handle (on Ronnie's side)
  add(new THREE.BoxGeometry(0.03, 0.55, 0.03), steel, 0.28, 0.28, -0.38); add(new THREE.BoxGeometry(0.03, 0.55, 0.03), steel, -0.28, 0.28, -0.38);
  add(new THREE.BoxGeometry(0.03, 0.55, 0.03), steel, 0.25, 0.28, 0.38); add(new THREE.BoxGeometry(0.03, 0.55, 0.03), steel, -0.25, 0.28, 0.38);
  const wheel = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10); wheel.rotateZ(Math.PI / 2);
  add(wheel, blue, 0.26, 0.05, -0.36); add(wheel, blue, -0.26, 0.05, 0.36);
  g.children.forEach(m => { m.castShadow = false; });
  return g;
}     // how long the attack pop-up shows before the attack lands
const LEGACY_KEY = { tommy: 'trip', noah: 'tackle' };
// props held in front of Ronnie's face
function datingPhone() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 480;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.19, 0.01), new THREE.MeshBasicMaterial({ color: 0x111111 })));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.17), new THREE.MeshBasicMaterial({ map: tex })); scr.position.z = 0.006; grp.add(scr);
  const names = ['STACEY, 27', 'JADE, 25', 'KELLY, 29', 'AMBER, 26', 'CHANTELLE, 28'], bios = ['"No time-wasters"', '"6ft only"', '"Must love dogs"', '"Here for a good time"', '"Swipe left if you know Harry"'];
  let last = -1;
  grp.userData.redraw = (t) => {
    const i = Math.floor(t / 1.1) % names.length, k = (t % 1.1) / 1.1; if (i === last && k < 0.75) return; last = i;
    const g = cv.getContext('2d');
    g.fillStyle = '#ff4f7b'; g.fillRect(0, 0, 256, 480);
    tinderFlame(g, 78, 34, 13, '#fff'); g.fillStyle = '#fff'; g.font = 'bold 28px Arial'; g.textAlign = 'center'; g.fillText('tinder', 138, 42);
    const x = k > 0.75 ? (k - 0.75) * 4 * -300 : 0;
    g.fillStyle = '#fff'; g.fillRect(24 + x, 60, 208, 300);
    g.fillStyle = ['#e8b48a', '#f2c9a0', '#c98a5a', '#ffd9b8', '#e0a070'][i]; g.beginPath(); g.arc(128 + x, 170, 60, 0, 7); g.fill();
    g.fillStyle = '#5a3a22'; g.beginPath(); g.arc(128 + x, 150, 62, Math.PI, 0); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 24px Arial'; g.fillText(names[i], 128 + x, 280); g.font = 'italic 17px Arial'; g.fillText(bios[i], 128 + x, 310);
    g.fillStyle = '#fff'; g.font = 'bold 40px Arial'; g.fillText('\uE04B', 70, 430); g.fillText('\uE028', 186, 430);
    g.font = 'bold 18px Arial'; g.fillText(k > 0.75 ? 'UNMATCHED' : 'IT\'S A MATCH?', 128, 470);
    tex.needsUpdate = true;
  };
  grp.userData.redraw(0);
  return grp;
}
function saladBowl() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })));
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.025, 0), new THREE.MeshLambertMaterial({ color: [0x4caf3c, 0x7cb342, 0xe53935, 0x2e7d32][i % 4] })); m.position.set(Math.cos(i * 2.4) * 0.05 * (i % 3) / 2, -0.01, Math.sin(i * 2.4) * 0.05 * (i % 3) / 2); g.add(m); }
  return g;
}
function football() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#111'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc((i * 37) % 128, (i * 23) % 64, 7, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv);
  return new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshLambertMaterial({ map: t }));
}
const TABLE_TALK = [
  'Don\'t look now, but Ronnie\'s on a DATE.',
  'Is that Chloe with him? Fair play. Brave girl.',
  'Ten quid says he eats off our table before the mains.',
  'He\'s looking at the dessert trolley again. He\'s looking at it like it\'s the love of his life.',
  'Should we say hello? No. No, let him have this.',
  'What\'s everyone having? I\'m having whatever Ronnie doesn\'t get to first.',
  'Did you see the bill last time he came here? They had to staple two receipts together.',
  'He\'s smiling at Chloe. He\'s smiling at the bread. He\'s smiling at the bread more.',
  'Shh! Chloe\'s looking over!',
  'I give it four minutes before he\'s on our side of the room.',
  'Pass the bread. Quick. Before you-know-who sees it.',
  'This place is lovely. Shame about who they let in. Joking, Ron! JOKING.',
  'Who\'s paying tonight? Not Ronnie. Ronnie\'s paying in instalments.',
  'Look at him trying to use the small fork. Bless him.',
  'Starters are tiny here. Ronnie\'s had nine.',
  'If Chloe goes to the toilet, he\'s going for the trolley. Guaranteed.',
  'If Joe does the worm in here, we don\'t know him. Agreed? Agreed.',
];
const DATING = [
  'So there was this girl from Basildon. Three dates. Turned out she was my cousin\'s ex. And my other cousin\'s ex.',
  'Matched with someone, she said "you look different in person". I said "so do you". We never spoke again.',
  'Took a girl to Nando\'s. She ordered extra hot. I ordered lemon and herb. She left. Fair.',
  'One date, she brought her mum. Her MUM, Ronnie. Her mum liked me more, to be honest.',
  'I got ghosted by someone I hadn\'t even messaged yet. That\'s a skill, that is.',
  'Went on a date to the cinema. Fell asleep. Woke up, she\'d gone, and so had my popcorn.',
  'She said she was 5\'8". She was 5\'8" in heels. On a step. In a photo.',
  'Last one swiped right, then unmatched me while I was typing "hey". Mid-"hey", Ronnie.',
  'My longest relationship was eleven days. Twelve if you count the day she was telling everyone.',
  'Speed dating in Southend. Every single one of them asked if I knew you. Every single one.',
];
const VEG_OF = { connor: 'sprout', ethan: 'broccoli', ian: 'pepper', alfie: 'apple', ben: 'carrot', tommy: 'broccoli', chloe: 'broccoli', lewis: 'broccoli', harry: 'sprout', noah: 'carrot', dylan: 'celery', oliver: 'sprout', aidan: 'carrot', aidanw: 'tomato', joe: 'carrot' };
const _v = new THREE.Vector3();

export class Director {
  // g: { scene, room, physics, player, items, words, G, tommy, cast, showBanner, resetRonnie, onBite }
  constructor(g) {
    this.g = g;
    this.mode = 'classic';
    this.timeLeft = 0;
    this.running = false;
    this.bubbles = [];
    this.log = [];
    this.used = new Map();
    this.buildReceipt();
  }

  get cast() { return this.g.cast; }
  get fullMode() { return this.bossMe && this.mode === 'boss' ? 'bossme' : this.noNpc && this.mode === 'roam' ? 'roam0' : this.mode === 'runpub' && this.rpDiff && this.rpDiff !== 2 ? 'runpub' + this.rpDiff : this.gg && this.mode === 'snd' ? 'gungame' : this.mode; }     // (what the host tells everyone: 'roam0' isn't 'roam')

  // ------------------------------------------------------------------ starting / ending
  start(id) {
    this.noNpc = id === 'roam0'; if (this.noNpc) id = 'roam';
    if (/^runpub\d$/.test(id)) { this.rpDiff = +id.slice(6); id = 'runpub'; } else if (id === 'runpub') this.rpDiff = 2;      // (Run the Pub: a quiet night, a Friday, the cup final)          // (Free Roam, just you: nobody else about)
    this.bossMe = id === 'bossme' && !(this.mp && this.mp.net && this.mp.net.connected); if (id === 'bossme') id = 'boss';      // (BE THE BOSS on your own: beboss.js. In a room it's the host's options that say)
    const g = this.g, m = MODES[id];
    if (!m) return; sfxOff(...soundsOff(id)); this.gg = id === 'gungame'; if (this.gg) id = 'snd';      // (GUN GAME: Search & Destroy's guns, maps and referee, by its own rules: gungame.js)
    if (id === 'bulkoffr') this.rankedWire();
    this.rkLive = null; this.lastAte = null;
    resetAwards(); this.awardsFor = null; this.awardShown = null; this.awardsStamped = false;      // (the end-of-game awards count this game only)
    if (this.imposter) { this.imposter.dispose(); this.imposter = null; }
    if (this.boss) { this.boss.dispose(); this.boss = null; }      // (BOSS FIGHT: boss.js)
    if (this.prophunt) { this.prophunt.dispose(); this.prophunt = null; }      // (PROP HUNT)
    if (this.snd) { this.snd.dispose(); this.snd = null; }      // (SEARCH AND DESTROY)
    if (this.fives) { this.fives.dispose(); this.fives = null; }      // (5-A-SIDE)
    if (this.bbqm) { this.bbqm.dispose(); this.bbqm = null; }      // (IAN'S BARBECUE: bbqmode.js)
    if (this.date) { this.date.dispose(); this.date = null; }      // (DATE NIGHT: datenight.js)
    if (this.late) { this.late.dispose(); this.late = null; }      // (whoever's still to come in: latecomers.js)
    this.hideTommy(false);
    this.mode = id; globalThis.RS_MODE = id; this.running = true; this.used.clear(); this.pending = null; this.lastHit = null;
    this.timeLeft = m.time > 0 && id !== 'imposter' && !/^bulkoff/.test(id) ? Math.round(m.time * roomNum('len')) : m.time;      // (a room's GAME LENGTH: short, normal, long; the eat-off is always 60 seconds)
    this.stats = { kcal: 0, bulk: 0, veg: 0, swats: 0, popped: 0, roasted: 0, caught: 0, thrown: 0, attempts: 0, fails: [] };
    this.meter = 0; this.nextIntervener = 0; this.waveT = 2.5; this.spawned = 0;
    this.guilt = null;
    this.receipt.visible = false;
    this.bubbles.forEach(b => this.removeBubble(b)); this.bubbles = [];
    g.resetRonnie();
    // cast: Tommy always, plus the squad this mode needs
    for (const c of g.cast.slice(1)) c.dispose();
    g.cast.length = 1;
    this.roamActs = this.roamPool = null;      // (free roam's spots know who's on each: left, they kept its whole squad, bodies and all, through every game after it in the same place, ~27MB. tests/castgone.test.mjs)
    const tommy = g.tommy;
    tommy.attacks = id === 'classic';
    tommy.directed = false; tommy.tripping = 0;
    tommy.active = true; tommy.attacks = tommy.attacks && id !== 'bbq';
    let squad = [];
    const big = !!g.room.big, everyone = Object.keys(SQUAD).filter(s => !/^p\d+$/.test(s) && !SQUAD[s].playerOnly && !(this.mp && this.mp.takenChars().has(s)));   // (anyone a player is playing as stays out)
    if (id === 'intervention') squad = big ? shuffle(everyone) : shuffle(everyone).slice(0, 4);
    else if (id === 'everyone') squad = big ? soonest(everyone) : soonest(everyone).slice(0, 5);
    else if (id === 'date') squad = ['chloe', ...shuffle(everyone.filter(s => s !== 'chloe'))];   // the whole squad is out for dinner too
    else if (id === 'veggie') squad = shuffle(['chloe', 'lewis', 'harry', 'noah', 'dylan', 'oliver', 'connor', 'ethan', 'ian', 'alfie', 'ben', 'joe']).slice(0, big ? 6 : 3);
    else if (id === 'catch') squad = ['harry'];
    else if (id === 'sweep') squad = ['oliver', 'aidanw'];        // both work at Lidl (Aidan W can't chase you: knee)
    else if (id === 'bbq') squad = ['ian', 'lewis', ...shuffle(everyone.filter(s => s !== 'ian' && s !== 'lewis')).slice(0, 4)];
    else if (id === 'roam') squad = this.noNpc ? [] : big ? soonest(everyone) : soonest(everyone).slice(0, 6);   // everyone about, nobody attacking
    else if (id === 'runpub') squad = ['lewis', 'ben', 'aidan', 'connor', 'chloe'];      // the staff (punters and drop-ins come later)
    else if (id === 'classic') squad = [];
    else squad = [];
    if (this.remote) squad = [];                   // (multiplayer: the host's game brings the people)
    // (somebody whose model isn't here yet (a first visit, on 4G) comes in when it is, from round a corner: latecomers.js. Never there and not drawn)
    if (id === 'roam' || id === 'everyone') { const later = squad.filter(s => !isIn(s)); if (later.length) { squad = squad.filter(isIn); this.late = new Latecomers(this, later); } }
    // (and of those who are here, only who you'd see as it begins is put together there and then, and in Lidl whoever's working. All fifteen in one go stopped the game for over a second just as it began, 5 s on a slow phone. __castNow: the tests of something else, which want everybody there from the off)
    const look = (id === 'roam' || id === 'everyone') && squad.length > 3 && !window.__castNow ? firstLook(g.room, g.player.camera) : null, soon = [];      // (free roam's: startRoam says who, once it's known where everybody'll be)
    if (look && id === 'roam') { const lidl = g.room.name === 'Lidl', staff = (s) => s === 'oliver' || s === 'aidanw'; if (lidl) squad.sort((a, b) => staff(b) - staff(a)); soon.push(...squad.splice(lidl ? 5 : 1)); }
    // spawn spots: the nearest free hang-out spots around Ronnie (not on top of him)
    const head = g.player.head;
    const spots = g.room.tommySpots.filter(s => Math.hypot(s.x - head.x, s.y - head.z) > 1.6)
      .sort((a, b) => Math.hypot(a.x - head.x, a.y - head.z) - Math.hypot(b.x - head.x, b.y - head.z));
    squad = squad.filter((sid, i) => {
      const s = spots[(i + 1) % spots.length]; if (look && id === 'everyone' && !inSight(look, g.room, s.x, s.y)) { soon.push(sid); (this.late = this.late || new Latecomers(this, [])).keep(sid, s.x, s.y); return false; }
      const c = new SquadMember(g.scene, g.room, g.physics, sid, [s.x, s.y, Math.atan2(head.x - s.x, head.z - s.y)], this);
      this.hook(c);
      g.cast.push(c); return true;
    }); this.roster = squad;
    if (soon.length) { this.late = this.late || new Latecomers(this, []); this.late.left.unshift(...soon); this.late.soon = soon; }
    if (this.runpub) { this.runpub.cleanup(); this.runpub = null; }
    const SHORT = { snd: 'PLANT IT. DEFUSE IT. NO RESPAWNS', prophunt: 'HIDE AS ANYTHING. FIND THEM ALL', imposter: 'THERE IS AN IMPOSTER AMONG US', imposter2: 'THERE ARE TWO IMPOSTERS AMONG US', runpub: 'SERVE THE PUNTERS', sweep: 'GRAB THE GREEN GLOWS! DODGE OLIVER & AIDAN W', bbq: 'DON\'T LET IAN FEED YOU', classic: 'EAT EVERYTHING', everyone: 'EVERYONE IS HERE', intervention: 'NOBODY CAN STOP YOU', veggie: 'SWAT THE VEG', catch: 'CATCH IT IN YOUR MOUTH', bulkoff: '60 SECONDS', roam: 'HAVE A LOOK ROUND', bulkoff2: 'PLAYER ' + (this.player2 && this.player2.stage === 1 ? 2 : 1), date: 'DON\'T GET CAUGHT' };
    // (the line under it on a phone or a computer (js/band.js), where it's not just SHORT without the shouting: the narrator knows SHORT)
    const LINE = { everyone: 'Everyone’s here to stop you eating', sweep: 'Fill the trolley. Dodge Oliver and Aidan W', bbq: 'Don’t let Ian feed you', bulkoff: '60 seconds. Eat everything', bulkoffr: '60 seconds. Eat everything', bulkoff2: `Player ${this.player2 && this.player2.stage === 1 ? 2 : 1}. 60 seconds`, date: 'Eat when she’s not looking' };
    if (id !== 'boss' && id !== 'snd' && id !== 'fives' && id !== 'salad' && id !== 'trolley' && id !== 'nights') g.showBanner(m.name, SHORT[id] || 'EAT EVERYTHING', { l: LINE[id] });      // (S&D shows it at your team's start: snd.js)      // (the boss fight has its own entrance)
    if (id === 'bulkoff2') { this.player2 = this.player2 && this.player2.stage === 1 ? { stage: 2, p1: this.player2.p1 } : { stage: 1 }; }
    else this.player2 = null;
    // IMPOSTER (multiplayer, the Oysterfleet): no food, no squad, no Tommy: see imposter.js
    if (/^imposter2?$/.test(id)) { tommy.attacks = false; tommy.directed = false; tommy.active = false; this.pending = null; this.hideTommy(true); if (g.fx) g.fx.setCountdown(null);
      this.imposter = g.makeImposter ? g.makeImposter(Number(id.slice(8)) || 1) : null; sfx('gamestart', null, 1); return; }
    // BOSS FIGHT (the pub's car park or beer garden at random, Lewis's garden): no squad, Tommy sits it out, the fight lives in boss.js (host and joiners alike)
    if (id === 'boss') { tommy.attacks = false; tommy.directed = false; tommy.active = false; this.pending = null; this.hideTommy(true); if (g.fx) g.fx.setCountdown(null); this.removeTrolley();
      this.boss = g.makeBoss ? g.makeBoss() : null; return; }
    // PROP HUNT (multiplayer, the pub / Lidl / Lewis's): no food, no squad, no Tommy: see prophunt.js
    if (id === 'prophunt') { tommy.attacks = false; tommy.directed = false; tommy.active = false; this.pending = null; this.hideTommy(true); if (g.fx) g.fx.setCountdown(null); this.removeTrolley();
      this.prophunt = g.makePropHunt ? g.makePropHunt() : null; sfx('gamestart', null, 1); return; }
    // SEARCH AND DESTROY (the pub / Lidl / Lewis's): no food, no squad, no Tommy, guns: see snd.js
    if (id === 'snd') { tommy.attacks = false; tommy.directed = false; tommy.active = false; this.pending = null; this.hideTommy(true); if (g.fx) g.fx.setCountdown(null); this.removeTrolley();
      this.snd = g.makeSnd ? g.makeSnd() : null; sfx('gamestart', null, 1); return; }
    // 5-A-SIDE (the cage): no food, no squad about, no Tommy; everything's in js/fives/index.js, on every game in a room
    if (id === 'fives' || id === 'salad' || id === 'trolley' || id === 'nights') { tommy.attacks = false; tommy.directed = false; tommy.active = false; this.pending = null; this.hideTommy(true); if (g.fx) g.fx.setCountdown(null); this.removeTrolley();
      this.fives = g.makeFives ? g.makeFives() : null; return; }
    this.nextUp = null; if ((id === 'everyone' || id === 'intervention') && g.fx && g.fx.packCards) g.fx.packCards(Object.values(ATTACKS).flat().map(a => a.key));      // (their cards' pieces are fetched now, still packed: js/attackcards.js)
    if (id === 'bbq') this.bbqm = new BbqMode(this);      // (IAN'S BARBECUE: bbqmode.js, on every game in a room)
    if (this.remote) { tommy.attacks = false; tommy.directed = false; if (g.fx) g.fx.setCountdown(null); if (id === 'sweep') this.startSweep(true); else this.removeTrolley(); if (id === 'runpub') g.items.minFood = 0; return; }      // (Run the Pub has no food about: kept so if hosting comes here mid-shift, or the pub filled with 150 bits of food)      // (a guest in the sweep: their own trolley and score; the host runs the food and the squad)
    if (id === 'date') this.startDate();
    if (g.room.name === 'Lidl' && (id === 'sweep' || id === 'roam')) this.setupLidlStaff(id);    // uniforms, and people on the tills
    if (id === 'sweep') this.startSweep();
    if (id !== 'sweep') this.removeTrolley();
    if (id === 'everyone') { this.nextChaos = 18; tommy.attacks = true; tommy.directed = true; }
    if (id === 'runpub') { tommy.attacks = false; tommy.directed = false; this.pending = null; this.runpub = new RunPub(this); this.runpub.start(); }
    if (id === 'roam') { tommy.attacks = false; tommy.directed = false; this.pending = null; if (g.fx) { g.fx.setCountdown(null); g.fx.hideCard && g.fx.hideCard(); } this.startRoam(); }
    this.nextAttackT = (id === 'everyone' ? 12 : 15) * (roomNum('attacks') || 1);
    if (g.fx) g.fx.setCountdown(null);
    tommy.say({
      runpub: 'You\'re behind the bar tonight, Ron. Serve the punters. Do NOT drink the stock.',
      everyone: 'The whole squad\'s out tonight, Ron. Everyone\'s watching what you eat. I\'m just trying to help.',
      sweep: 'Supermarket Sweep! Ninety seconds, Ron. Oliver\'s on security. He takes it VERY seriously.',
      bbq: 'Ian\'s barbecue, Ron. He\'s got tofu burgers and he\'s not afraid to use them. Eat. Get BIG.',
      date: 'Date night! I\'m over here on my own table. Behave, Ron. She\'s watching. Mostly.',
      intervention: 'Right, Ron. The whole squad\'s here. It\'s an intervention. I\'m just trying to help.',
      veggie: 'VEGGIE WAR. Everyone, positions. Aim for the mouth.',
      catch: 'Harry\'s going to throw the food AWAY from you. In theory.',
      bulkoff: 'Sixty seconds, Ron. Show me what you\'ve got. Actually, don\'t.',
      bulkoffr: 'Ranked Eat-Off! Sixty seconds, everyone. Your reputation is on the line. What\'s left of it.',
      bulkoff2: this.player2 && this.player2.stage === 2 ? 'Player two! Beat that. Please don\'t.' : 'Eat-Off! Player one, sixty seconds. Go.',
      classic: 'Back to normal then. Normal for you.',
      roam: 'Free roam, Ron. Have a wander. Nobody\'s attacking you. Today.',
    }[id], this.noNpc ? 0 : 5);
    if (this.noNpc) { this.hideTommy(true); tommy.active = false; }
    sfx('gamestart', null, 1);
  }

  // Tommy sits Imposter out (out of sight, out of the way)
  hideTommy(on) { const t = this.g.tommy; if (!t || !t.rag) return; if (on && !this.tommyAway) { this.tommyAway = { x: t.pos.x, z: t.pos.z, yaw: t.rag.yaw }; t.rag.placeAt(-40, 40, 0); if (t.rag.group) t.rag.group.visible = false; if (t.fx) t.fx.visible = false; }
    else if (!on && this.tommyAway) { const a = this.tommyAway; this.tommyAway = null; if (t.rag.group) t.rag.group.visible = true; if (t.fx) t.fx.visible = true; t.rag.placeAt(a.x, a.z, a.yaw); t.active = true; } }

  hook(c) {
    c.onThrow = this.g.onThrow;
    c.onEvent = (name, who) => {
      if (name === 'acted' && this.mode === 'intervention' && this.current === who) this.current = null;
    };
    c.othersNear = (s) => this.cast.some(o => o !== c && Math.hypot(o.pos.x - s.x, o.pos.z - s.y) < 0.6);
  }

  end() {
    if (!this.running || this.mode === 'classic' || this.fives) return;      // (5-A-SIDE, ROCKET LEAGUE and RACE A MATE have a full time of their own, never the receipt)
    this.running = false;
    if (this.g.fx) this.g.fx.setCountdown(null);
    const g = this.g, st = this.stats, m = MODES[this.mode];
    const lines = [];
    lines.push(['MODE', m.name]);
    lines.push(['EAT SCORE', Math.round(st.bulk)]);
    lines.push(['FINAL SIZE', g.stageName()]);
    if (this.mode === 'intervention') {
      lines.push(['INTERVENTIONS ATTEMPTED', st.attempts]);
      lines.push(['INTERVENTIONS SUCCESSFUL', 0]);
      for (const f of st.fails) lines.push([f, '']);
      lines.push(['Tommy: just tried to help.', '']);
    } else if (this.mode === 'veggie') {
      lines.push(['VEG SWATTED', st.swats]);
      lines.push(['VEG EATEN (VEG-O-METER)', st.veg]);
      lines.push([st.veg === 0 ? 'CLEAN SHEET! NOT ONE VEG.' : st.veg < 3 ? 'Barely touched a vegetable.' : 'Tommy: "We had him."', '']);
    } else if (this.mode === 'date' && this.date) {      // (DATE NIGHT: datenight.js)
      this.date.stop(); lines.push(...this.date.summary());
    } else if (this.mode === 'sweep') {
      const sw = this.sweep, best = Math.max(+(safeGet('rs_best_sweep_kcal') || 0), bestOf('trolley')), total = Math.round(sw.total);
      lines.length = 1;
      lines.push(['ITEMS IN THE TROLLEY', sw.items]);
      lines.push(['CALORIES IN THE TROLLEY', kc(total)]);
      lines.push(['CAUGHT BY OLIVER', sw.caught]);
      if (total > best) { safeSet('rs_best_sweep_kcal', total); lines.push(['NEW RECORD!', kc(total)]); } else lines.push(['BEST EVER', kc(best)]);
      lines.push([total >= 2500 ? `That's ${(total / 2500).toFixed(1)} days' worth. Before tea.` : toYou('Barely a snack, Ron.'), '']);
      lines.push(['Oliver: "That\'s going on my story."', '']);
    } else if (this.mode === 'bbq' && this.bbqm) {
      this.bbqm.end(); lines.push(...this.bbqm.summary());
    } else if (this.mode === 'runpub' && this.runpub) {
      lines.length = 1; lines.push(...this.runpub.summary());
    } else if (this.mode === 'boss' && this.boss) {      // (BOSS FIGHT: boss.js)
      lines.length = 0; lines.push(...this.boss.summary());
    } else if (this.mode === 'snd' && this.snd) {      // (SEARCH AND DESTROY: snd.js)
      lines.length = 0; lines.push(...this.snd.summary());
    } else if (this.mode === 'catch') {
      lines.push(['CATCHES', `${st.caught} / ${st.thrown}`]);
      lines.push(['Harry: "Terrible decision."', '']);
    } else if (this.mode.startsWith('bulkoff')) {
      const best = Math.max(+(safeGet('rs_best_bulkoff') || safeGet('rs_best_ch' + 'onkoff') || 0), bestOf('score'));      // (on any device: progress.js)
      const score = Math.round(st.bulk);
      if (this.mode === 'bulkoffr' && this.mp && this.mp.on) setTimeout(() => this.rankedEnd(score), 0);      // (everyone's scores in, the ratings, the placings)
      lines.push(['FOOD EATEN', g.G.eaten || 0]); lines.push(['CALORIES', kc(st.kcal || 0)]);
      if (score > best) { safeSet('rs_best_bulkoff', score); lines.push(['NEW RECORD!', score]); }
      else lines.push(['BEST EVER', best]);
      if (this.mode === 'bulkoff2') {
        if (this.player2.stage === 1) { this.player2.p1 = score; lines.push(['PLAYER 1', score]); lines.push(['Pass to PLAYER 2, then pause:', '']); lines.push(['GAME MODE, EAT-OFF 2 PLAYERS', '']); }
        else {
          const p1 = this.player2.p1, p2 = score;
          lines.push(['PLAYER 1', p1]); lines.push(['PLAYER 2', p2]);
          lines.push([p1 === p2 ? 'IT\'S A DRAW. BOTH HUGE.' : (p1 > p2 ? 'PLAYER 1 WINS!' : 'PLAYER 2 WINS!'), '']);
          this.player2 = null;
        }
      }
    }
    // online: your score goes up on the leaderboard (the eat-off, the sweep, a Run the Pub night); its rank is added to the receipt
    const board = this.mode === 'bulkoff' ? ['eatoff', Math.round(st.bulk)] : this.mode === 'sweep' && this.sweep ? ['sweep', Math.round(this.sweep.total)] : this.mode === 'runpub' && this.runpub ? [this.fullMode, Math.round(this.runpub.money)] : null;
    if (board && !(this.mp && this.mp.on && !this.mp.host && this.mode === 'runpub')) submitScore(board[0], board[1]).then(r => { if (!r || this.lastLines !== lines) return; lines.push([r.best ? 'NEW ONLINE BEST! RANK' : 'ONLINE RANK', '#' + r.rank]); const k = this.receiptT; this.showReceipt(lines); this.receiptT = k; });
    this.showReceipt(lines);
    if (!this.player2) { this.receiptT = 1e9; this.g.onGameOver && this.g.onGameOver(lines); }
    else this.receiptT = 60;      // (an eat-off's PLAYER 1 receipt: a minute to read it and pass the phone, and LAST RECEIPT in the pause menu after)      // (the final scoreboard: stays up till you leave; not between the two players' goes of an eat-off)
    this.statsEnd();
    if (this.mp && this.mp.on && this.mp.host) { this.mp.net.send({ t: 'end', lines }); this.mp.net.send({ t: 'endGame' }); }      // (the game's over: the room forgets everyone's progress)
    g.tommy.say({
      intervention: 'Another intervention, another failure. I\'ll tell your mum you were good. I\'ll lie.',
      veggie: 'Well done, Ron. You ate the level. The WHOLE level.',
      sweep: 'Time! Put the trolley down, Ron. PUT IT DOWN.',
      bbq: 'Ian says you\'re not invited next year. He says that every year.',
      catch: 'Harry\'s retiring. From throwing. And dating, hopefully.',
      date: 'Romance isn\'t dead, Ron. You ate it.',
      runpub: 'Last orders! ...Ron, last orders means for THEM, not you.',
      bulkoff: 'Time! ...the scales have left the building.',
      bulkoff2: 'Time! ...both of you are a disgrace. I\'m very proud.',
      bulkoffr: 'Time! Let\'s see who the biggest disgrace is.',
    }[this.mode], 5);
    sfx('timeup', null, 1);
    // squad goes quiet
    for (const c of this.cast.slice(1)) c.active = false;
  }

  // ------------------------------------------------------------------ per frame
  update(dt, ctx) {
    if (this.mode === 'bulkoffr' && this.mp && this.mp.net && this.rkWired !== this.mp.net) this.rankedWire();      // (guests answer the host's "what did you score?")
    if (this.mode === 'bulkoffr' && this.running && this.mp && this.mp.on && (this.rkLT = (this.rkLT || 0) - dt) <= 0) { this.rkLT = 1; this.mp.net.send({ t: 'rkL', s: Math.round(this.stats.bulk), pid: scoreId(), c: this.mp.net.char || 'ronnie' }); }      // (everyone's score as it goes, once a second: the eat-off's YOU vs THE LEADER)
    const g = this.g;
    if (this.imposter) { this.imposter.update(dt); return; }
    if (this.boss) { this.boss.update(dt, ctx); this.updateBubbles(dt, ctx); if (this.receipt.visible) { this.receiptT -= dt; if (this.receiptT <= 0) this.receipt.visible = false; } return; }      // (BOSS FIGHT: boss.js)
    if (this.prophunt) { this.prophunt.update(dt); return; }      // (PROP HUNT)
    if (this.snd) { this.snd.update(dt); if (this.receipt.visible) { this.receiptT -= dt; if (this.receiptT <= 0) this.receipt.visible = false; } return; }      // (SEARCH AND DESTROY)
    if (this.fives) { this.fives.update(dt); return; }      // (5-A-SIDE)
    if (this.bbqm) this.bbqm.update(dt, ctx);      // (IAN'S BARBECUE: bbqmode.js)
    if (this.remote) { if (this.mode === 'sweep' && this.sweep) { this.trolleyFollow(dt); this.othersTrolleys(dt); } this.updateBubbles(dt, ctx); if (this.receipt.visible) { this.receiptT -= dt; if (this.receiptT <= 0) this.receipt.visible = false; } if (g.fx && !this.bbqm) g.fx.setCountdown(this.hostHud && this.hostHud.includes('NEXT ATTACK') ? this.hostHud.split('·').pop().trim() : null); return; }
    if (this.hold) { const h = this.hold; if (!this.pending || h.who.disposed || performance.now() > h.until) this.hold = null; else this.faceAttacker(h.who); }
    if (this.pending) {                       // an announced attack that hasn't landed yet
      const pd = this.pending, P = g.player;
      if (!(g.fx && g.fx.inScene)) { pd.t -= dt; pd.age = (pd.age || 0) + dt; }      // (an attack's scene is playing: the next one waits, card and all, js/attackscene.js)
      // the card: up for 2 seconds, then away. The attack only lands once it's completely gone (never hidden behind it)
      if (pd.age >= ANNOUNCE_T && g.fx && g.fx.cardShowing) g.fx.hideCard();
      if (pd.t <= 0 && g.fx && g.fx.cardT >= 0 && pd.age < ANNOUNCE_T + 3) { /* still sliding away */ }
      else if (pd.t <= 0) {
        if (P.knock || P.throwAnim || (g.fx && (g.fx.inCutscene || g.fx.inScene))) { if ((pd.wait += dt) > 12) { this.pending = null; g.fx && g.fx.hideCard(); } }
        else this.stun(pd.who, pd.key);
      }
    }
    this.updateBubbles(dt, ctx);
    if (this.receipt.visible) { this.receiptT -= dt; if (this.receiptT <= 0) this.receipt.visible = false; }
    if (!this.running) return;
    if (this.timeLeft > 0) {
      const before = Math.ceil(this.timeLeft);
      this.timeLeft -= dt;
      if (Math.ceil(this.timeLeft) !== before && this.timeLeft <= 5 && this.timeLeft > 0) sfx('tick', null, 0.6);
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.end(); return; }
    }
    const idle = (c) => c.state === 'idle' && !c.down;
    if (this.late) this.late.update(dt);
    this.updateTills(dt);
    switch (this.mode) {
      case 'date': this.updateDate(dt, ctx); break;
      case 'roam': this.updateRoam(dt); break;
      case 'runpub': this.runpub && this.runpub.update(dt); break;
      case 'sweep': this.updateSweep(dt, ctx); break;
      case 'bbq': break;      // (bbqmode.js)
      case 'everyone':
      case 'intervention':
        this.updateAttacks(dt);
        break;
      case 'veggie': {
        // waves: 1 attacker → 2 at once → everyone
        const elapsed = MODES.veggie.time - this.timeLeft;
        const wave = elapsed < 45 ? 1 : elapsed < 100 ? 2 : 3;
        this.waveT -= dt;
        if (this.waveT <= 0) {
          this.waveT = wave === 1 ? 3.6 : wave === 2 ? 3.2 : 2.6;
          const ready = shuffle(this.cast.filter(idle));
          const n = wave === 3 ? ready.length : wave;
          ready.slice(0, n).forEach((c, i) => setTimeout(() => {
            if (!idle(c) || !this.running) return;
            c.startThrow({ item: pickVeg(VEG_OF[c.id] || 'broccoli'), speed: c.id === 'harry' ? 3.8 : 3.0, windup: 0.75, line: Math.random() < 0.4 ? 'vegThrow' : null, spread: 0.05 });
          }, i * 350));
          if (elapsed > 44 && elapsed < 46.7 && !this.waveTwo) { this.waveTwo = true; g.showBanner('WAVE 2', 'TWO AT ONCE'); }
          if (elapsed > 99 && elapsed < 101.7 && !this.waveThree) { this.waveThree = true; g.showBanner('FINAL WAVE', 'EVERYONE!'); }
        }
        break;
      }
      case 'catch': {
        const harry = this.cast.find(c => c.id === 'harry');
        this.waveT -= dt;
        if (harry && idle(harry) && this.waveT <= 0 && this.stats.thrown < 20) {
          this.waveT = 2.6;
          this.stats.thrown++;
          harry.startThrow({ item: pickJunk(), speed: 3.0, windup: 0.6, food: true, line: this.stats.thrown === 1 ? 'intervene' : null });
        }
        break;
      }
    }
  }

  // ------------------------------------------------------------------ events from the game
  onAte(item, bulk) {
    if (!this.running) return;
    if (this.boss) this.boss.onAte(item, bulk);      // (BOSS FIGHT: eating powers you up)
    if (this.mode === 'date') this.dateEat();
    ronnie.ate(item);      // (Ronnie says something about it now and then: ronnie.js)
    if (this.bbqm) this.bbqm.onAte(item);
    this.stats.bulk += Math.max(0, bulk); this.stats.kcal += kcalOf(item) * Math.max(0, bulk) / (item.def.bulk || 1); this.lastAte = item.type;      // (the eat-off's calorie counter: a bite is its share of the food's calories, power-ups multiply them too)
    if (this.mode === 'intervention') { this.meter = Math.min(1, this.meter + Math.max(0, bulk) / 30); this.nextAttackT -= Math.max(0, bulk) / 6; }   // the more you eat, the sooner they intervene
    for (const c of this.cast) c.onRonnieAte && c.onRonnieAte(item);
  }
  // the whole item has gone (last bite / drink finished)
  onFinished(item) {
    if (this.boss) this.boss.onFinished(item);      // (BOSS FIGHT: a whole bit of food eaten = a heart back)
    if (this.guilt && !item.def.veg) {
      const who = this.guilt; this.guilt = null;
      this.g.addBulk((item.def.bulk || 10) * 0.5);
      this.stats.bulk += (item.def.bulk || 10) * 0.5;
      this.g.words.show('GUILT BONUS x1.5', this.g.player.head.clone().addScaledVector(this.g.player.fwd, 0.8).add({ x: 0, y: 0.15, z: 0 }), '#B57BFF', 0.13);
      sfx('sadviolin', null, 0.8);
      setTimeout(() => who.say('guilt', 4), 500);
    }
  }
  onVegEaten() { if (this.running) this.stats.veg++; }
  onSwat() { if (this.running) this.stats.swats++; }
  onCaught() { if (this.running) this.stats.caught++; }
  get intervening() { return this.mode === 'intervention' && this.running; }

  // ------------------------------------------------------------------ squad API
  nameNextFood(who) { this.guilt = who; }
  placeOnStation(type, who) {
    const st = this.g.room.spawns, free = st.slice(0, 5).find(p => this.g.items.items.every(it => it.pos.distanceToSquared(p) > 0.12 * 0.12)) || st[0];
    const it = this.g.items.spawn(type, free);
    it.temp = false; it.placedAt = performance.now(); it.placedBy = who;
    sfx('plate_down', free, 0.5);
  }
  // Each person's signature move on Ronnie: a banner saying exactly what happened,
  // and a short stun (dizzy, frozen, thrown, hooked...).
  // Each person's signature attack on Ronnie: an animated card saying exactly what
  // happened, props and effects, and a short stun (dizzy, frozen, thrown, hooked...).
  // 1) the pop-up: says what's about to happen (shown ~3.5s before the attack lands)
  announce(who, key) {
    const g = this.g, fx = g.fx;
    key = LEGACY_KEY[key] || key || (ATTACKS[who.id] || [])[0]?.key;
    const A = Object.values(ATTACKS).flat().find(a => a.key === key); if (!A) return;
    const vs = who.mpTarget && who.mpTarget.id ? who.mpTarget.name : (this.mp && this.mp.on ? (this.mp.net.name || 'the host') : null);
    if (this.mp && this.mp.on && this.mp.host) this.mp.net.send({ t: 'announce', who: who.id, key, target: vs, targetId: who.mpTarget && who.mpTarget.id });
    const tid = who.mpTarget && who.mpTarget.id; this.showAnnounce(who, key, tid ? vs : (this.mp && this.mp.on ? 'YOU' : null));
    if (!tid) this.faceAttacker(who);
    if (!tid && g.player && !(g.player.atkLocks || []).some(l => l.key === 'npc_' + who.id)) this.lockMe(who, key);      // (Tommy's own trip, not started by launch: held all the same)
    // (Tommy's trip and Noah's tackle land when they reach you, a few seconds on: you stand still and keep facing them until they do, not walking about
    // with your back to them. The hit puts the frozen time right for the knockdown, stun())
    if (!tid && (key === 'trip' || key === 'tackle') && g.player && g.player.fx) { g.player.fx.frozen = Math.max(g.player.fx.frozen || 0, ANNOUNCE_T + 4.5); this.hold = { who, until: performance.now() + (ANNOUNCE_T + 5) * 1000 }; }
    // (everyone else sees a target over the head of whoever's getting it)
    if (tid && fx && fx.markTarget) fx.markTarget(() => { const pl = this.mp.net.players.get(tid); return pl && pl.avatar && pl.avatar.headPos ? pl.avatar.headPos() : null; }, who.name || who.id, (SQUAD[who.id] && SQUAD[who.id].color) || '#ff1744', ANNOUNCE_T + 5);
    sfx('attack_in', null, 0.7); loadSfx('atk_' + key);      // (this attack's own recorded hit, in before it lands: audio.js)
    this.markUsed(who, key);
    // the attack WILL happen once the pop-up has been up for ANNOUNCE_T seconds. Noah's
    // tackle and Tommy's trip land when they reach you, with this as a backstop.
    this.pending = { who, key, t: ANNOUNCE_T + (key === 'tackle' || key === 'trip' ? 4 : 0), wait: 0 };
  }
  // an attack on YOU starts: one quick eased turn of the flat view to their head (never in VR, never in Date Night's
  // films); your next look drag takes over (main.js onLook)
  faceAttacker(who) {
    const P = this.g.player; if (!P || !P.flatMode || P.renderer?.xr.isPresenting || this.date || !who || !who.headPos) return;
    const v = new THREE.Vector3(), h = who.headPos(v); P.faceToward(h.x, h.z, 0.3, h.y); P.faceGoal.of = () => !who.disposed && who.rag && who.headPos(v);
  }
  // the attack card (on everyone's screen in multiplayer: "LEWIS IS ATTACKING JAKE")
  showAnnounce(who, key, vsName = null) {
    const g = this.g, fx = g.fx;
    const A = Object.values(ATTACKS).flat().find(a => a.key === key); if (!A) return;
    attackBy('npc_' + who.id, ANNOUNCE_T + 8); narrator.say(A.title.replace(/!+$/, '') + '!', { now: true, pri: ATTACK });
    if (fx) fx.showCard({ key, vs: vsName, name: who.name || who.id, title: A.title, sub: A.sub, icon: A.icon, style: A.style, color: A.style === 'portugal' ? '#da291c' : (SQUAD[who.id] && SQUAD[who.id].color) || '#1f4fbf' });
    else g.showBanner(A.title, A.sub);
    if (this.remote) { sfx('attack_in', null, 0.7); setTimeout(() => fx && fx.hideCard(), (ANNOUNCE_T + 0.3) * 1000); }
  }
  // 2) the attack itself: the pop-up goes, and the effects and animation play
  stun(who, key, fromNet = false) {
    const g = this.g, P = g.player, G = g.G, fx = g.fx;
    if (!fromNet && this.mp && this.mp.on && this.mp.host && this.mp.sendStun(who, key)) { this.pending = null; if (fx) fx.hideCard(); return; }   // (aimed at another player: it lands on their game)
    key = LEGACY_KEY[key] || key || (ATTACKS[who.id] || [])[0]?.key;
    const A = Object.values(ATTACKS).flat().find(a => a.key === key); if (!A) return;
    // (one attack lands once: Tommy's trip and Noah's tackle have a backstop timer as well as the moment they reach you,
    // and when both went off you went down twice, the second time straight after getting up)
    const now = performance.now(), lh = this.lastHit;
    if (lh && lh.who === who && lh.key === key && (key === 'trip' || key === 'tackle') && now - lh.t < 9000) {      // (only those two: for anyone else it threw away a real second go, e.g. Dylan's set off twice in a row)
      if (this.pending && this.pending.who === who && this.pending.key === key) this.pending = null; return; }
    const prev = this.pending && this.pending.key === key ? this.pending : null;
    this.pending = null;
    // Ronnie's busy (on the floor, mid-air, in Ben's film): hold the attack until he isn't
    if (P.knock || P.throwAnim || (fx && (fx.inCutscene || fx.inScene))) { this.pending = { who, key, t: 0, wait: prev ? prev.wait : 0 }; return; }
    if (fx) fx.hideCard();
    this.lastHit = { who, key, t: now };
    if (who.ball) { who.ball = null; if (who.ballMesh) who.ballMesh.visible = false; }      // (Tommy's ball, still on its way: it's done its job)
    sfx(A.sfx || 'thud', null, 1, 'atk_' + A.key); track('ouch');
    if (key !== 'bbq') juice.knock('attack:' + key);      // (it lands: stars, a red blink, a jolt; juice.js. Ian's barbecue lands later, as food)
    const tint = (color, t, op = 0.3) => { G.fxTint = color; G.fxTintT = t; G.fxTintOp = op; };
    const away = { x: P.head.x - who.pos.x, z: P.head.z - who.pos.z };
    const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
    switch (key) {
      case 'trip': P.dropAll(); P.knockDown(away, 2.5); P.fx.frozen = 3.6; break;          // (Tommy's final ball: flat on your back for a couple of seconds)
      case 'tackle': P.dropAll(); P.knockDown(away, 2); P.fx.frozen = 3.1; fx.cutscene('tackle', 1.9); break;
      case 'beer': {          // Aidan's arm comes in with a pint, brings it up to your lips, tips it, and down it goes
        P.dropAll();
        const L = (SQUAD.aidan || {}).look || {}, rig = pintInHand({ skin: L.skin, sleeve: L.top2 || L.top, cuff: L.top }), pint = rig.getObjectByName('pint');
        if (who.prop) { who.pintGiven = true; setTimeout(() => { who.pintGiven = false; }, 2900); }      // (his own pint's the one coming at you)
        const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
        let gulps = 0;
        fx.camProp(rig, 2.75, [0.26, -0.42, -0.62], (t, o) => {
          // in from down to the right (0-0.5s), up to your lips (to 0.8s), tipped right up as it drains (to 2.05s), then away
          const inn = ss(t / 0.5), up = ss((t - 0.45) / 0.35), tip = ss((t - 0.75) / 1.15), away = ss((t - 2.15) / 0.5), drink = Math.max(0, Math.min(1, (t - 0.85) / 1.15));
          // (on its way: upright in his hand; drinking: the rim at your lips, the glass tipped up and off to the right, so
          // you see down its side as it drains, the bottom rising)
          const k = tip * (1 - away);
          _bp.set(0.26 - 0.23 * inn - 0.03 * up + 0.22 * away, -0.42 + 0.3 * inn + 0.05 * up - 0.3 * away, -0.62 + 0.3 * inn + 0.13 * up - 0.12 * away);
          _bq.setFromEuler(_be.set(Math.sin(t * 14) * 0.015 * up, -0.35 * (1 - inn), -0.25 * (1 - inn)));
          o.position.lerpVectors(_bp, BEER_AT, k); o.quaternion.slerpQuaternions(_bq, BEER_Q, k);
          setPintLevel(pint, 1 - drink * 0.96, 2.2 * k);
          while (gulps < 3 && t > 1.05 + gulps * 0.38) { gulps++; sfx('gulp', null, 0.7 + gulps * 0.1); }
        });
        // on top of the world, but properly in front of / behind each other: after everything else is drawn (the very
        // end of the see-through pass) the depth is cleared, then his hand and the pint are drawn with the depth test on,
        // so his fingers really wrap round the glass. The glass itself only faintly tinted, so the stout reads black
        { const clear = new THREE.Mesh(new THREE.PlaneGeometry(0.001, 0.001), new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false }));
          clear.renderOrder = 1e6; clear.frustumCulled = false; clear.onBeforeRender = (r) => r.clearDepth(); clear.position.set(0, 0, -0.3); rig.add(clear);
          rig.traverse(o => { if (!o.isMesh || o === clear || !o.material) return; const m = o.material; m.depthTest = true; m.transparent = true;
            if (o.name === 'glass') { m.opacity = 0.09; m.depthWrite = false; o.renderOrder = 1e6 + 2; } else { m.depthWrite = true; o.renderOrder = 1e6 + 1; } }); }
        // the head on your top lip after: a creamy Guinness moustache along the bottom of your view
        setTimeout(() => { const tache = new THREE.Group(), cream = new THREE.MeshLambertMaterial({ color: 0xf1e4c2 });
          for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012 + (i % 3) * 0.003, 10, 8), cream); b.position.set((i - 4) * 0.014, -Math.abs(i - 4) * 0.0018 + (i % 2) * 0.002, 0); b.scale.set(1.25, 0.7, 0.6); tache.add(b); }
          const ty = -Math.min(0.09, Math.tan(THREE.MathUtils.degToRad((fx.camera.fov || 70) / 2)) * 0.16 * 0.8);      // (just in at the bottom of the view, whatever the screen's shape)
          fx.camProp(tache, 3.4, [0, ty, -0.16], (t, o) => { const k = Math.min(1, t / 0.15) * (1 - Math.max(0, (t - 2.6) / 0.8)); o.scale.setScalar(Math.max(0.001, k)); });
          g.words.show('*GULP*', P.head.clone().addScaledVector(P.fwd, 0.6).add(P3(-0.12, 0.05, 0)), '#f1e4c2', 0.08, 1.0); }, 1950);
        setTimeout(() => { sfx('burp', null, 0.8); P.effect('dizzy', 7); tint(0x8a5a1a, 7, 0.12); fx.cutscene('beer', 6.5); g.words.show('HIC!', P.head.clone().addScaledVector(P.fwd, 0.6).add(P3(0.15, 0.1, 0)), '#f0b440', 0.09, 1.2); }, 2500);
        break;
      }
      case 'dating': {        // Harry's phone shoved in your face, swiping through his matches
        P.effect('frozen', 5.5); this.storyTime(who);
        fx.cutscene('dating', 5.5);
        break;
      }
      case 'pepsi': {         // shake, shake, FSSSHHH: a fizz spray right in the face
        P.effect('noEat', 5); P.effect('slow', 5);
        setTimeout(() => {
          sfx('fizz', null, 1); for (let i = 0; i < 10; i++) setTimeout(() => fx.spray(who.rag.grip('lArmR', P3(0, 0, 0)), P.head, i % 2 ? 0x2a1608 : 0x9ad4ff, 8), i * 90);
          setTimeout(() => { fx.cutscene('pepsi', 4.2); sfx('fizz', null, 0.8); }, 450);      // ...and then the whole screen fills up with it
        }, 300);
        break;
      }
      case 'jig': P.effect('jig', 6.5); who.jig = 6.5; playTune('jig', 6.5); fx.cutscene('jig', 6.5); shout('Come on Ronnie, give us a jig!', { rate: 1.1, pitch: 1.1, volume: 0.5 }); break;
      case 'siu': {           // Lewis does the Ronaldo celebration and you do it with him
        P.dropAll();
        setTimeout(() => { P.effect('siu', 3.2); }, 250);
        setTimeout(() => { fx.cutscene('siu', 2.6); shout('Siuuuuuuu!', { rate: 0.55, pitch: 1.3, volume: 0.9 }); }, 900);
        break;
      }
      case 'rod': P.effect('tether', 5, { r: 0.45 }); who.reeling = 5; sfx('cast', null, 0.8); fx.cutscene('rod', 5); break;
      case 'bbq': break;      // Ian sets up the barbecue and throws the food himself (squad.js)
      case 'diet': {          // a sad salad held up in front of you
        P.effect('noEat', 6); tint(0x6aaa3a, 6, 0.1);
        fx.cutscene('diet', 4.5);
        break;
      }
      case 'flash': {         // FLASH: blinding white, and a shutter noise
        sfx('shutter', null, 1);
        const at = who.rag.grip('lArmR', P3(0, 0, 0)); fx.flash(at);
        fx.cutscene('flash', 3.2); setTimeout(() => { P.effect('slow', 3); }, 120);
        break;
      }
      case 'knee': P.effect('frozen', 5.5); P.effect('noEat', 5.5); fx.cutscene('knee', 5.5); who.say(['It\'s like a knife, Ron. A knife made of knee.', 'Physio says ice it. I say tell it to Spurs. Same result.', 'The knee\'s gone, Ron. Gone. Like our title chances.'][Math.floor(Math.random() * 3)], 5); break;
      case 'oasis': P.effect('frozen', SONG.len); who.strumming = SONG.len; playSong(null, 'song_attack'); fx.cutscene('oasis', SONG.len); break;      // (Dylan's own recording of the song, dylansong.js)
      case 'nutmeg': {        // the ball rolls through your legs; you spin round to look
        sfx('whistle', null, 0.8);
        const ball = football(), from = who.rag.grip('lArmR', P3(0, 0, 0)), end = P3(P.head.x + away.x * 0.6, 0.11, P.head.z + away.z * 0.6);
        from.y = 0.11; ball.position.copy(from);
        fx.worldProp(ball, 1.2, (t, o) => { const u = Math.min(1, t / 0.9); o.position.lerpVectors(from, end, u); o.rotation.x += 0.4; });
        setTimeout(() => { P.effect('spin', 1.4, { turns: 3, speed: 16 }); P.effect('dizzy', 6, { amp: 2.8 }); fx.dizzyStars(6); tint(0xffd400, 6, 0.08); fx.cutscene('nutmeg', 3.5); g.words.show('WHOA-OA-OA!', P.head.clone().addScaledVector(P.fwd, 0.7), '#f0b440', 0.1, 1.5); }, 450);
        break;
      }
      case 'worm': { const n = wormLen() * 0.78; P.effect('frozen', n); P.effect('noEat', n); fx.cutscene('worm', n); break; }      // (Joe's worm, squad.js wormStep: you're stuck there till he's on his knees telling you he nailed it)
      case 'turkey': P.effect('frozen', TURKEY_LEN + 0.4); P.dropAll(); sfx('plane', null, 1); fx.cutscene('turkey', TURKEY_LEN); break;
    }
  }
  // which attack does this person do next? (not one they've done, until everyone's had a go)
  nextAttack(c) {
    const list = ATTACKS[c.id] || [];
    const used = this.used.get(c.id) || new Set();
    return list.find(a => !used.has(a.key)) || null;
  }
  markUsed(c, key) { if (!this.used.has(c.id)) this.used.set(c.id, new Set()); this.used.get(c.id).add(key); }
  // pick someone who still has an attack left; once nobody has, everyone's available again
  // The attack clock (The Whole Squad + Squad Intervention): a countdown to the next
  // attack, shown at the top of the screen. It never stops: if nobody's free it
  // keeps checking every moment, and anyone stuck mid-attack gets un-stuck.
  updateAttacks(dt) {
    const g = this.g;
    for (const c of this.cast) {                     // watchdog: nobody stays "mid-attack" forever
      if (c.state === 'act') { c.actT = (c.actT || 0) + dt; if (c.actT > 30) { c.cancelAction && c.cancelAction(); c.state = 'idle'; c.stateT = 0; c.actT = 0; c.approach = 0; c.announceT = 0; c.signT = 0; } }
      else c.actT = 0;
    }
    if (this.current) { this.currentT += dt; if (this.currentT > 25 || this.current.state !== 'act') this.current = null; }
    if (this.attackInProgress()) { g.fx && g.fx.setCountdown('ATTACK IN PROGRESS!'); return; }
    if (!roomNum('attacks')) { g.fx && g.fx.setCountdown(null); return; }      // (the room's set SQUAD ATTACKS: OFF)
    this.nextAttackT -= dt;
    if (this.nextAttackT > 0 && this.nextAttackT < 3.5 && !this.nextUp) this.chooseNext();
    if (this.nextAttackT > 0) { g.fx && g.fx.setCountdown(`NEXT ATTACK IN ${Math.ceil(this.nextAttackT)}`); return; }
    g.fx && g.fx.setCountdown('NEXT ATTACK: ANY SECOND...');
    // anyone who's up and about can be picked (wherever they are: they walk over)
    const pool = this.freeNow(), n = this.nextUp; this.nextUp = null;
    const pick = n && pool.includes(n.c) && (this.nextAttack(n.c) || {}).key === n.attack.key ? n : this.pickAttacker(pool);      // (whoever was chosen a moment ago, if they still can)
    if (!pick || !this.launch(pick)) return;        // nobody free right now: try again next frame
    sfx('notify', null, 0.6);
    this.nextAttackT = (this.mode === 'everyone' ? 14 + Math.random() * 6 : 16) * roomNum('attacks');      // (CHILL: further apart; CHAOS: one after another)
    if (this.mode === 'intervention') {
      const c = pick.c;
      this.nextIntervener++; this.meter = 0; this.current = c; this.currentT = 0;
      this.stats.attempts++; this.stats.fails.push(`${c.name}: ${c.failLine || 'tried to help'}`);
    }
  }

  attackClock() { return this.attackInProgress() ? 'ATTACK IN PROGRESS!' : this.nextAttackT > 0 ? `NEXT ATTACK IN ${Math.ceil(this.nextAttackT)}s` : 'NEXT ATTACK: ANY SECOND!'; }

  freeNow() { const g = this.g; return this.cast.filter(c => !c.down && !c.benched && !(c.upAt != null && c.t - c.upAt < 6) && (c.state === 'idle' || c.state === 'walk' || c.state === 'enter') && (c !== g.tommy || g.tommy.attacks)); }
  // who's next is settled a few seconds before (they appear and their card's up on the very same frame), so its pieces are
  // unpacked and put together a bit at a time while nothing's happening: on your game, or on the game of whoever it'll be
  // aimed at (js/attackcards.js warm)
  chooseNext() {
    const n = this.nextUp = this.pickAttacker(this.freeNow()); if (!n) return;
    const T = this.mp && this.mp.on && this.mp.host ? this.mp.aimNext(n.attack.key) : null; if (!(T && T.id) && this.g.fx && this.g.fx.warmCard) this.g.fx.warmCard(n.attack.key);
  }
  // start the picked attack: Tommy trips, the squad intervene
  attackList() { return Object.entries(ATTACKS).flatMap(([who, l]) => l.map(a => [who, a])); }      // (developer mode)
  launch(pick) {
    const { c, attack } = pick;
    const ok = c === this.g.tommy ? c.startTrip() : c.intervene(attack.key);
    if (ok) { if (this.mp && this.mp.on && this.mp.host) this.mp.pickTarget(c); else if (this.g.fx && this.g.fx.coming) this.g.fx.coming(c); }
    if (ok && !(c.mpTarget && c.mpTarget.id)) this.lockMe(c, attack.key);      // (it's you they're after: held still, watching. Someone else in a room: their own game holds them, mpsync.js on_coming)
    if (ok) this.markUsed(c, attack.key);      // counts as their go from the moment they're picked
    return ok;
  }
  // you're held still facing them from the moment they appear until their attack's over (player.js lockOn): their
  // card, the wait while it's up, the move. Let go the moment it ends, or they're gone, the game's over, a mode
  // without attacks has taken over, or the hard stop
  lockMe(who, key) {
    const P = this.g.player; if (!P || !P.lockOn || !who || !who.headPos) return;
    const v = new THREE.Vector3(), G = this.g.G;
    P.lockOn('npc_' + who.id, () => {
      if (who.disposed || who.benched || (G && G.over) || (who.mpTarget && who.mpTarget.id) || this.imposter || this.prophunt || this.snd || this.boss) return null;
      return !who.down && (who.busyAttacking || (this.pending && this.pending.who === who)) ? who.headPos(v) : null; }, key === 'oasis' ? 26 : 16);
  }
  // only the attack itself (walk up, pop-up, the move) holds the clock; follow-ups like
  // Oliver filming or Harry's food passes carry on while the next countdown runs
  // whoever's attacking YOU right now (their card is up, or they're on their way over): main.js points an arrow at them
  attackerOnMe() { const mine = (c) => c && !(c.mpTarget && c.mpTarget.id) && !c.disposed;
    if (this.pending && mine(this.pending.who)) return this.pending.who; return this.cast.find(c => c.busyAttacking && mine(c)) || null; }
  attackInProgress() { return !!this.pending || this.cast.some(c => c.busyAttacking); }
  // everyone in the room who can attack Ronnie (Tommy only when he's on the attack)
  attackers() { return this.cast.filter(c => !c.benched && (ATTACKS[c.id] || []).length && (c !== this.g.tommy || this.g.tommy.attacks)); }
  // the round is over only when EVERY attacker in the room has used every attack;
  // until then nobody repeats (even if the ones who haven't gone yet are busy)
  refreshRound() { if (this.attackers().every(c => !this.nextAttack(c))) this.used.clear(); }
  canAttack(c, key) { this.refreshRound(); const u = this.used.get(c.id); return !(u && u.has(key)); }
  pickAttacker(pool) {
    this.refreshRound();
    const ready = pool.filter(c => this.nextAttack(c));
    if (!ready.length) return null;         // whoever's left isn't free right now: try again later
    const c = ready[Math.floor(Math.random() * ready.length)];
    return { c, attack: this.nextAttack(c) };
  }
  // Harry's dating history, one disaster at a time, while Ronnie stands there
  storyTime(harry) {
    const s = shuffle(DATING.slice()).slice(0, 3);
    s.forEach((line, i) => setTimeout(() => harry.say(line, 5), i * 1700));
  }

  tackled(noah) {
    const g = this.g;
    const big = g.G.stage >= 2;
    // Ronnie goes down every time (even Big Ronnie: Noah's a prop forward)
    this.stun(noah, 'tackle');
    if (big) { g.words.show('BOING!', noah.pos.clone().add({ x: 0, y: 1.2, z: 0 }), '#f0b440', 0.25); sfx('boing', noah.pos, 1); }
    setTimeout(() => noah.say('tackled', 4), 600);
  }
  clinging(dylan, on) {
    if (on) { this.g.words.show('SHAKE HIM OFF!', this.g.player.head.clone().addScaledVector(this.g.player.fwd, 0.8), '#FF6D00', 0.16, 2); }
    else this.g.words.show('SHAKEN OFF!', dylan.pos.clone().add({ x: 0, y: 1, z: 0 }), '#FF6D00', 0.18);
  }

  // ------------------------------------------------------------------ SUPERMARKET SWEEP
  // Everything you pick up goes straight into your trolley (which rolls along in
  // front of you). Bigger and better food is worth more. Oliver's on security:
  // if he catches you, three things come back out of the trolley.
  startSweep(guest = false) {
    const g = this.g;
    this.sweep = { items: 0, total: 0, caught: 0, cool: 3, list: [] };
    if (!this.trolley) this.trolley = makeTrolley();
    this.trolley.visible = true; this.trolley.children.slice(TROLLEY_PARTS).forEach(m => this.trolley.remove(m));
    g.scene.add(this.trolley);
    if (guest) { g.player.speedMul = 1.7; return; }
    g.items.minFood = 140; g.items.respawnDelay = 0.5; g.items.topUpEvery = 0.25; g.items.vegShare = 0.2; this.clearGlows();
    g.player.speedMul = 1.7;                                   // it's a SWEEP: you leg it round the shop
    // fill the shelves straight away: food on every free spot, and some fruit and veg as traps
    // (topped up to the same amount every sweep, counting what's already lying about: it filled 170 spots every time,
    // so each sweep in a session left ~100 more food in the shop than the last, and the game got slower and slower.
    // The amounts are what the first sweep always had: ~275 bits of junk food and ~35 fruit and veg traps)
    const live = g.items.items.filter(it => !it.dead && !it.def.prop && !it.def.drink && !it.heldBy), VEG = ['apple', 'banana', 'orange', 'broccoli', 'carrot', 'pear', 'tomato'];
    const todo = shuffle([...Array(Math.max(0, 35 - live.filter(it => it.def.veg).length)).fill(true), ...Array(Math.max(0, 275 - live.filter(it => !it.def.veg).length)).fill(false)]);
    for (const sp of shuffle(g.room.spawns)) { if (!todo.length) break; if (!g.items.items.every(it => it.pos.distanceToSquared(sp) > 0.04)) continue;   // (not every spot: keeps it smooth on the headset)
      const veg = todo.pop(); const it = g.items.spawn(veg ? VEG[Math.floor(Math.random() * VEG.length)] : pickJunk(), sp); if (veg) it.shelf = true; }
    setTimeout(() => g.showBanner('GREEN GLOW = TROLLEY', 'FRUIT & VEG COST YOU (DON\'T TRUST THE GLOW)'), 3500);
    const oli = this.cast.find(c => c.id === 'oliver');
    if (oli) { oli.active = false; setTimeout(() => oli.say('Store security. Walk, don\'t run. And DEFINITELY don\'t eat the stock, Ron.', 5), 1800); }
    const aw = this.cast.find(c => c.id === 'aidanw');
    if (aw) { aw.active = false; setTimeout(() => aw.say('I\'m on shift too, Ron. I\'ll catch you. Slowly. It\'s the knee.', 5), 5200); }
    this.sweep.awCool = 3;
  }
  removeTrolley() { if (this.trolley) { this.trolley.visible = false; this.g.scene.remove(this.trolley); } if (this.otherTrolleys) { for (const o of this.otherTrolleys.values()) this.g.scene.remove(o.g); this.otherTrolleys.clear(); } if (this.g.items) { this.g.items.minFood = this.g.room.big ? 150 : 0; this.g.items.topUpEvery = 1; this.g.items.vegShare = 0; } if (this.g.player) this.g.player.speedMul = 1; this.clearGlows(); }
  // the game calls this when Ronnie picks something up during the sweep
  sweepGrab(it) {
    if (!this.running || this.mode !== 'sweep') return false;
    const g = this.g, sw = this.sweep, price = KCAL[it.type] || 200;
    if (it.def.veg) {           // fruit and veg: not what we're here for. It costs you.
      const lose = Math.min(2, sw.list.length);
      let lost = 0; for (let i = 0; i < lose; i++) { const m = sw.list.pop(); this.trolley.remove(m); sw.items--; lost += m.userData.kcal || 0; }
      sw.total = Math.max(0, sw.total - lost);
      g.words.show(lost ? `HEALTHY?! -${kc(lost)}` : 'HEALTHY?! NO THANKS', it.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), '#ff5252', 0.16, 1.1);
      sfx('bleurgh', it.pos, 0.8); g.items.remove(it); g.items.queueRespawn(it.type, 2);
      return true;
    }
    sw.items++; sw.total += price;
    g.words.show(`+${kc(price)}`, it.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), '#f0b440', 0.16, 0.9);
    sfx('coin', it.pos, 0.8);
    // a copy goes into the basket, stacking up
    const m = new Item(it.type).obj; m.scale.setScalar(0.8);
    const n = this.trolley.children.length - TROLLEY_PARTS;
    m.position.set(-0.22 + (n % 4) * 0.15, 0.62 + Math.floor(n / 12) * 0.08, -0.2 + (Math.floor(n / 4) % 3) * 0.18);
    m.rotation.set(Math.random(), Math.random() * 6, Math.random());
    m.userData.kcal = price; m.userData.type = it.type; this.trolley.add(m); sw.list.push(m);
    g.items.remove(it); g.items.queueRespawn(it.type, 1.2);
    return true;
  }
  // the trolley rolls along in front of Ronnie
  trolleyFollow(dt) { const P = this.g.player; if (!this.trolley || !P) return;
    const f = new THREE.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), want = P.head.clone().addScaledVector(f, 0.75); want.y = 0;
    this.trolley.position.lerp(want, Math.min(1, dt * 8)); this.trolley.rotation.y = Math.atan2(f.x, f.z);
    // (multiplayer) what's in it, for everyone else's game: sent when it changes, at most twice a second
    const net = this.mp && this.mp.on && this.mp.net; if (!net || !this.sweep) return;
    const types = (this.sweep.list || []).map(m => m.userData.type).filter(Boolean).slice(-36), key = types.join(','), now = performance.now(), ago = now - (this.swSentAt || 0);
    if ((key !== this.swSent && ago > 500) || ago > 4000) { this.swSent = key; this.swSentAt = now; net.send({ t: 'swT', l: types }); } }
  // MULTIPLAYER: everyone else's trolley, rolling along in front of them, with what they've got in it
  othersTrolleys(dt) {
    const net = this.mp && this.mp.on && this.mp.net; if (!net) return;
    if (this.swWired !== net) { this.swWired = net; net.on.swT = (m, p) => { if (!p || !Array.isArray(m.l)) return; p.swList = m.l.filter(t => typeof t === 'string' && Object.prototype.hasOwnProperty.call(FOODS, t)).slice(0, 36); }; }
    const live = new Set();
    for (const p of net.players.values()) { const av = p.avatar; if (!av || !av.headPos || av.impHidden) continue; live.add(p.id);
      const T = this.otherTrolleys || (this.otherTrolleys = new Map()); let o = T.get(p.id);
      if (!o) { o = { g: makeTrolley(), shown: '' }; T.set(p.id, o); this.g.scene.add(o.g); }
      const hd = av.headPos(), f = av.fwd ? av.fwd() : new THREE.Vector3(0, 0, -1); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
      const want = hd.clone().addScaledVector(f, 0.75); want.y = 0; if (o.g.position.lengthSq() === 0) o.g.position.copy(want); else o.g.position.lerp(want, Math.min(1, dt * 8)); o.g.rotation.y = Math.atan2(f.x, f.z);
      const key = (p.swList || []).join(','); if (key !== o.shown) { o.shown = key; o.g.children.slice(TROLLEY_PARTS).forEach(m => o.g.remove(m));
        (p.swList || []).forEach((t, n) => { const m = new Item(t).obj; m.scale.setScalar(0.8); m.position.set(-0.22 + (n % 4) * 0.15, 0.62 + Math.floor(n / 12) * 0.08, -0.2 + (Math.floor(n / 4) % 3) * 0.18); m.rotation.set(n * 1.3, n * 2.1, n * 0.7); o.g.add(m); }); } }
    if (this.otherTrolleys) for (const [id, o] of this.otherTrolleys) if (!live.has(id)) { this.g.scene.remove(o.g); this.otherTrolleys.delete(id); }
  }
  updateSweep(dt, ctx) {
    const g = this.g, P = g.player, sw = this.sweep; if (!sw) return;
    this.trolleyFollow(dt); this.othersTrolleys(dt);
    // glows: green on the food you want in the trolley; fruit and veg flicker red AND green (trust nothing)
    const t = performance.now() / 1000;
    // (all drawn together as one layer: perf.js SpriteLayer. A sprite each was a draw each: ~170 in Lidl)
    const L = this.glowLayer || (this.glowLayer = new SpriteLayer(g.scene, { map: glowTex(), opacity: 0.85, renderOrder: 4, max: 1024 }));
    L.begin();
    for (const it of g.items.items) {
      if (it.dead || it.incoming || it.def.prop || it.heldBy || !it.obj.visible || !it.obj.parent) continue;
      if (!it.glow) { it.glow = true; this.glows.add(it); }
      const at = it.obj.parent === L.scene ? it.obj.position : it.obj.getWorldPosition(_glowP);
      if (it.def.veg) { const k = (Math.sin(t * 3.1 + it.pos.x * 7) + Math.sin(t * 5.3 + it.pos.z * 5)) > 0.2; L.push(at, 0.28, k ? 0x39ff14 : 0xff2a2a); }
      else L.push(at, 0.27 + Math.sin(t * 4 + it.pos.x * 3) * 0.03, 0x39ff14);
    }
    L.end();
    // the countdown, big at the top of the screen (and what's in the trolley so far)
    if (g.fx && g.player && g.player.flatMode) g.fx.setCountdown(null);      // (a phone or computer: the corner's trolley box says all this)
    else if (g.fx) { const tl = Math.max(0, Math.ceil(this.timeLeft)); g.fx.setCountdown(`\uE00B ${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}  ·  \uE00C ${sw.items} ITEMS  ·  \uE062 ${kc(sw.total)}${tl <= 10 ? '  ·  HURRY!' : ''}`); }
    // Aidan W hobbles after you too (the knee: he's slow, but he never stops, and he moans the whole way)
    const aw = this.cast.find(c => c.id === 'aidanw'); sw.awCool -= dt;
    if (aw && !aw.down) {
      if (aw.state === 'idle' || aw.state === 'walk') { aw.chaseT = (aw.chaseT || 0) - dt; if (aw.chaseT <= 0) { aw.chaseT = 1.4; aw.goTo(P.head.x, P.head.z, 0.75, 'idle'); } }
      if (aw.speakT <= 0 && Math.random() < dt / 9) aw.say(['Ron. RON. Slow down, my knee!', 'I\'m gaining on you. Emotionally.', 'Stop, thief! ...ow. Ow ow ow.', 'This is a workplace injury waiting to happen. It\'s already happened. It\'s my knee.'][Math.floor(Math.random() * 4)], 2);
      if (aw.distToPlayer < 0.85 && sw.awCool <= 0 && sw.items > 0) {
        sw.awCool = 7; sw.caught++;
        const lose = Math.min(2, sw.list.length);
        for (let i = 0; i < lose; i++) { const m = sw.list.pop(); this.trolley.remove(m); sw.items--; sw.total = Math.max(0, sw.total - (m.userData.kcal || 0)); }
        g.showBanner('CAUGHT BY AIDAN W!', `-${lose} ITEMS (HE'S SITTING DOWN NOW)`); sfx('error', null, 1);
        aw.say(['Got you! Right, I need a sit down.', 'Caught you, Ron. Worth it. Not for my knee.', 'Spurs never win anything. I just did.'][sw.caught % 3], 4);
      }
    }
    // Oliver chases you round the shop
    const oli = this.cast.find(c => c.id === 'oliver'); sw.cool -= dt;
    if (oli && !oli.down) {
      if (oli.state === 'idle' || oli.state === 'walk') { oli.chaseT = (oli.chaseT || 0) - dt; if (oli.chaseT <= 0) { oli.chaseT = 1.0; oli.goTo(P.head.x, P.head.z, 1.9, 'idle'); } }
      if (oli.distToPlayer < 0.85 && sw.cool <= 0 && sw.items > 0) {
        sw.cool = 6; sw.caught++;
        const lose = Math.min(3, sw.list.length);
        for (let i = 0; i < lose; i++) { const m = sw.list.pop(); this.trolley.remove(m); sw.items--; sw.total = Math.max(0, sw.total - (m.userData.kcal || 0)); }
        g.showBanner('CAUGHT BY OLIVER!', `-${lose} ITEMS`); sfx('error', null, 1);
        oli.say(['Bag check! These are coming with me.', 'Caught on camera, Ron. Literally. 40k views already.', 'Sir. SIR. Those aren\'t paid for.'][sw.caught % 3], 4);
      }
    }
  }

  clearGlows() { if (this.glowLayer) this.glowLayer.clear(); if (!this.glows) { this.glows = new Set(); return; } for (const it of this.glows) it.glow = null; this.glows.clear(); }

  // ------------------------------------------------------------------ FREE ROAM
  // Everyone spread right round the place, each doing their own thing (on the sofa, at the darts,
  // by the barbecue, on their phone, having a drink, chatting), and every so often someone gets up
  // and wanders off to do something else.
  // FREE ROAM: everyone's off doing their own thing. Each of them keeps a loose routine: sit down at a table for a
  // bit, prop up the bar, wander off somewhere, go and chat to someone else (they face each other and natter),
  // play darts or table tennis where there is one. They walk everywhere on proper paths, and change what they're
  // doing every so often, so the place always feels alive.
  // the places there are to be and what's done at each, for this many people: this.roamActs, and this.roamPool, anywhere at all
  roamSpots(people) {
    const g = this.g, room = g.room; let acts = (room.activities || []).map(a => ({ ...a }));
    const pool = room.nav ? room.nav.sampleSpots(70, 1.2) : room.tommySpots.slice();
    if (acts.length < people + 3) {
      // spread spots right across the map (farthest-point sampling over the free hang-out spots)
      const picked = [], head = g.player.head;
      let cur = pool.reduce((b, s) => Math.hypot(s.x - head.x, s.y - head.z) > Math.hypot(b.x - head.x, b.y - head.z) ? s : b, pool[0]);
      while (cur && picked.length < people + 4 - acts.length) {
        picked.push(cur);
        let best = null, bd = -1; for (const s of pool) { const d = Math.min(...picked.map(p => Math.hypot(p.x - s.x, p.y - s.y)), ...acts.map(a => Math.hypot(a.x - s.x, a.z - s.y))); if (d > bd) { bd = d; best = s; } }
        if (bd < 0.9) break; cur = best;
      }
      const POSES = ['phone', 'drink', 'watch', 'chat', 'stand', 'phone', 'drink'];
      picked.forEach((s, i) => acts.push({ x: s.x, z: s.y, yaw: Math.random() * 6.28, pose: POSES[i % POSES.length] }));
    }
    // seats at the tables, and places at the bar
    const chairs = shuffle((room.chairsAt || []).slice()).slice(0, 36);
    for (const [x, z, ry] of chairs) acts.push({ x, z, yaw: ry + Math.PI, pose: 'sit', seat: true });
    for (const b of room.barSpots || []) acts.push({ x: b.x, z: b.z, yaw: b.yaw, pose: 'drink', bar: true });
    this.roamPool = pool;
    this.roamActs = shuffle(acts);
  }
  startRoam() {
    const g = this.g, room = g.room, squad = this.cast.filter(c => c !== g.tommy && !c.tillJob); this.roamSpots(squad.length + (this.late ? this.late.left.length : 0));
    for (const c of squad) { const a = this.roamActs.find(a => !a.who && !a.seat); if (!a) break; this.takeAct(c, a, true); c.roamT = 8 + Math.random() * 20; }
    // (who's here but not put together yet: in the picture from where you start, now; anybody else in a moment, in the place that's theirs: latecomers.js)
    const L = this.late, soon = L && L.soon || []; if (L) L.soon = null; if (soon.length) { const look = firstLook(room, g.player.camera);
      for (const id of soon) { const a = this.roamActs.find(a => !a.who && !a.seat); if (!a) break; if (!inSight(look, room, a.x, a.z)) { L.keep(id, a.x, a.z, a); continue; }
        L.left.splice(L.left.indexOf(id), 1); const c = new SquadMember(g.scene, room, g.physics, id, [a.x, a.z, a.yaw || 0], this); this.hook(c); g.cast.push(c); if (this.roster) this.roster.push(id); this.takeAct(c, a, true); c.roamT = 8 + Math.random() * 20; } }
  }
  // (the host left while their squad was still coming in, a few ms a frame: whoever isn't about yet comes in on the new host's, latecomers.js)
  // Free Roam's new host had no places to go either, so all the squad ever did again was stand there (2.31.537): each carries on from where they are, and one by one they find something else to do
  roamOn() { const g = this.g, T = g.room.tills || [], squad = this.cast.filter(c => c !== g.tommy); this.roamSpots(Object.keys(SQUAD).length);
    for (const c of squad) { const { x, z } = c.rag.root, off = (a) => Math.hypot(a.x - x, a.z - z), till = g.room.big && T.findIndex(t => Math.hypot(t - 0.74 - x, 10.3 - z) < 0.5);
      if (T.length && till >= 0) { c.tillJob = { x: T[till] - 0.74, z: 10.3, yaw: Math.PI / 2 }; c.stayPut = true; c.tillT = 6 + Math.random() * 14; continue; }      // (Lidl: they work there)
      let a = this.roamActs.find(a => !a.who && off(a) < 0.25); if (!a) this.roamActs.push(a = { x, z, yaw: c.faceYaw ?? 0, pose: c.seated ? 'sit' : 'stand', temp: true }); a.who = c; c.roamAct = a; c.roamGoing = false; c.roamT = 2 + Math.random() * 18; } }
  whoElse() { if (this.mode === 'roam' && this.running && !this.noNpc && !this.roamActs) this.roamOn(); if (!/^(roam|everyone)$/.test(this.mode) || !this.running || this.noNpc || this.late) return; const n = this.g.room.big ? 99 : this.mode === 'roam' ? 6 : 5, about = this.cast.length - 1;
    const more = Object.keys(SQUAD).filter(s => !/^p\d+$/.test(s) && !SQUAD[s].playerOnly && !(this.mp && this.mp.takenChars().has(s)) && !this.cast.some(c => c.id === s)).slice(0, Math.max(0, n - about)); if (more.length) this.late = new Latecomers(this, soonest(more)); }
  takeAct(c, a, now) {
    for (const o of this.roamActs) if (o.who === c) o.who = null;
    if (c.chatWith) { const o = c.chatWith; c.chatWith = null; if (o.chatWith === c) { o.chatWith = null; o.roamT = Math.min(o.roamT, 2 + Math.random() * 3); } }
    a.who = c; c.roamAct = a; c.active = false; c.lookOverride = null; c.seated = false; c.activity = null; c.faceYaw = null;
    if (now) this.settleAct(c); else { c.roamGoing = true; c.goTo(a.x, a.z, a.pace || (0.85 + Math.random() * 0.3)); }
  }
  settleAct(c) {
    const a = c.roamAct; c.roamGoing = false;
    c.state = 'idle'; c.stateT = 0;
    if (a.seat || a.pose === 'lounge' || Math.hypot(c.pos.x - a.x, c.pos.z - a.z) > 0.5) c.rag.placeAt(a.x, a.z, a.yaw);   // (into the chair; or they couldn't quite get there)
    c.faceYaw = a.yaw;
    c.seated = a.pose === 'sit' || a.pose === 'lounge'; c.activity = a.pose === 'stand' || a.pose === 'wander' ? null : a.pose;
    if (a.partner) { const o = a.partner; c.faceYaw = Math.atan2(o.pos.x - c.pos.x, o.pos.z - c.pos.z); }
  }
  // what next? (sometimes a chat with someone, sometimes a wander, otherwise somewhere new to sit or stand)
  nextRoam(c) {
    const others = this.cast.filter(o => o !== c && o !== this.g.tommy && o.roamAct && !o.roamGoing && !o.down && !o.chatWith && !o.seated && !o.stayPut && o.state === 'idle' && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 14);
    const r = Math.random();
    if (r < 0.3 && others.length) {                         // go and talk to someone: stand in front of them, both turn to face
      const o = others[Math.floor(Math.random() * others.length)], op = o.pos;
      const a0 = Math.random() * 6.28; let spot = null;
      for (let k = 0; k < 8 && !spot; k++) { const a = a0 + k * 0.785, x = op.x + Math.sin(a) * 0.95, z = op.z + Math.cos(a) * 0.95, nav = this.g.room.nav; if (!nav || nav.free[nav.idx(x, z)]) spot = { x, z }; }
      if (spot) {
        const act = { x: spot.x, z: spot.z, yaw: Math.atan2(op.x - spot.x, op.z - spot.z), pose: 'chat', partner: o, temp: true };
        this.roamActs.push(act); this.takeAct(c, act, false);
        c.chatWith = o; o.chatWith = c; o.faceYaw = Math.atan2(spot.x - op.x, spot.z - op.z); o.activity = 'chat'; o.roamT = Math.max(o.roamT, 14);
        c.roamT = 12 + Math.random() * 10; return; }
    }
    if (r < 0.5 && this.roamPool && this.roamPool.length) {   // a wander: off somewhere else for a look round
      const s = this.roamPool[Math.floor(Math.random() * this.roamPool.length)];
      const act = { x: s.x, z: s.y, yaw: Math.random() * 6.28, pose: Math.random() < 0.5 ? 'wander' : 'phone', temp: true };
      this.roamActs.push(act); this.takeAct(c, act, false); c.roamT = 7 + Math.random() * 8; return;
    }
    const free = this.roamActs.filter(a => !a.who && !a.temp); if (!free.length) return;
    free.sort((p, q) => Math.hypot(p.x - c.pos.x, p.z - c.pos.z) - Math.hypot(q.x - c.pos.x, q.z - c.pos.z));
    const a = free[Math.floor(Math.random() * Math.min(8, free.length))];
    this.takeAct(c, a, false); c.roamT = (a.seat ? 25 : 15) + Math.random() * 20;
  }
  updateRoam(dt) {
    if (!this.roamActs) return;
    this.roamActs = this.roamActs.filter(a => !a.temp || a.who);           // (one-off spots go once nobody's using them)
    for (const c of this.cast) {
      if (!c.roamAct || c.down) continue;
      const sits = c.roamAct.pose === 'sit' || c.roamAct.pose === 'lounge';
      if (c.roamGoing && c.state === 'idle') { if (!c.backTo(c.roamAct.x, c.roamAct.z, c.roamAct.yaw, sits)) continue; this.settleAct(c); }      // (knocked over on the way: up, and on they walk)
      if (c.roamGoing || c.state !== 'idle') continue;
      // knocked out of their seat? back into it
      // (measured at their feet, where they were put: the hips of someone sat back in a deep sofa or lying on a lounger are
      // well off the spot, and measuring those sent them 'back' to it every frame, up and down for ever)
      if ((c.seated || c.goingBack) && Math.hypot(c.rag.root.x - c.roamAct.x, c.rag.root.z - c.roamAct.z) > 0.3) { c.goingBack = true; if (!c.backTo(c.roamAct.x, c.roamAct.z, c.roamAct.yaw, sits)) continue; c.goingBack = false; this.settleAct(c); }
      if (c.chatWith && c.chatWith.chatWith === c) { const o = c.chatWith; c.faceYaw = Math.atan2(o.pos.x - c.pos.x, o.pos.z - c.pos.z); c.activity = 'chat';
        if ((c.chatTalkT = (c.chatTalkT || 3 + Math.random() * 4) - dt) <= 0) { c.chatTalkT = 5 + Math.random() * 6; if (o.speakT <= 0 && Math.hypot(c.pos.x - this.g.player.head.x, c.pos.z - this.g.player.head.z) < 9) c.say('chatter', 1); } }
      if (c.stayPut) continue;          // (the knee)
      if ((c.roamT -= dt) <= 0) this.nextRoam(c);
    }
  }

  // ------------------------------------------------------------------ LIDL STAFF
  // Oliver and Aidan W work here (uniforms on), and three of the squad are on the tills.
  setupLidlStaff(id) {
    const g = this.g, TILLS = g.room.tills || [-3.45, -0.99, 1.53], first = (c) => c.def.name.split(' ')[0];
    for (const c of this.cast) if (c.id === 'oliver' || c.id === 'aidanw') c.rag.wearUniform(c.id === 'aidanw' ? 'Aidan W' : first(c));
    let workers;
    if (id === 'roam') workers = shuffle(this.cast.filter(c => c !== g.tommy && c.id !== 'oliver' && c.id !== 'aidanw')).slice(0, 3);
    else workers = shuffle(Object.keys(SQUAD).filter(s => !SQUAD[s].playerOnly && !['oliver', 'aidanw', 'tommy'].includes(s) && !this.cast.some(c => c.id === s))).slice(0, 3).map(sid => {
      const c = new SquadMember(g.scene, g.room, g.physics, sid, [TILLS[0] - 0.74, 10.3, Math.PI / 2], this); this.hook(c); g.cast.push(c); return c; });
    workers.forEach((c, i) => {
      const x = TILLS[i] - 0.74, z = 10.3, yaw = Math.PI / 2;        // at the till on the cashier's side, facing the belt
      c.tillJob = { x, z, yaw }; c.stayPut = true; c.active = false; c.lookOverride = null; c.seated = false; c.activity = null; c.roamAct = null;
      c.rag.placeAt(x, z, yaw); c.faceYaw = yaw; c.state = 'idle'; c.tillT = 6 + Math.random() * 14;
      c.rag.wearUniform(first(c));
    });
  }
  updateTills(dt) {
    const LINES = ['Unexpected item in bagging area. It\'s you, Ron.', 'Do you need a bag? You need a bigger bag.', 'Card or cash? Or crumbs?', 'Can you put the doughnuts on the belt, Ron? Not in your mouth.', 'Next customer please. Not you again.', 'Clubcard? Wrong shop. Lidl Plus? Didn\'t think so.', 'Is that a whole cake or a big biscuit?', 'Till 3, price check on a sausage roll. He\'s eaten it.'];
    for (const c of this.cast) {
      if (!c.tillJob || c.down) continue;
      const t = c.tillJob;
      if (c.state === 'idle' && c.rag.mode === 'anim' && Math.hypot(c.pos.x - t.x, c.pos.z - t.z) > 0.35 && !c.backTo(t.x, t.z, t.yaw)) continue;
      c.faceYaw = t.yaw; c.stayPut = true; c.active = false;
      if ((c.tillT -= dt) <= 0) { c.tillT = 14 + Math.random() * 20; if (c.state === 'idle' && Math.hypot(c.pos.x - this.g.player.head.x, c.pos.z - this.g.player.head.z) < 7) c.say(LINES[Math.floor(Math.random() * LINES.length)], 4); }
    }
  }

  // IAN'S BARBECUE (Lewis's house): the whole game lives in bbqmode.js

  // ------------------------------------------------------------------ DATE NIGHT
  // A run of little films with Chloe (her phone, the waiter, the loo, the lads coming over), each with its own game,
  // and the normal game between them: the whole thing lives in datenight.js
  startDate() { this.date = new DateNight(this); this.date.start(); }
  // Everyone else is out for dinner as well: random groups of 2-4 at random tables,
  // sat down, chatting to each other (mostly about Ronnie being on a date).
  seatDiners() {
    const diners = shuffle(this.cast.filter(c => c.id !== 'chloe' && c !== this.g.tommy));
    const tables = shuffle(DINER_SEATS.map((t, i) => i));
    this.dinerGroups = [];
    let ti = 0;
    // different every night: tables of 2-4, and now and then someone on their own (at the places laid: the restaurant's
    // tables for two have two)
    while (diners.length && ti < tables.length) {
      const left = tables.length - ti, r = Math.random(), laid = DINER_SEATS[tables[ti++]];
      let n = r < 0.22 ? 1 : r < 0.6 ? 2 : r < 0.85 ? 3 : 4;
      n = Math.min(laid.length, diners.length, Math.max(n, Math.ceil(diners.length / left)));
      const group = [];
      for (const s of shuffle(laid.slice()).slice(0, n)) {
        const c = diners.shift(), yaw = s.yaw;
        c.seat = { x: s.x, z: s.z, yaw };
        c.active = false; c.seated = true; c.faceYaw = yaw; c.lookOverride = 0; c.state = 'idle'; c.quietT = 0;
        c.rag.placeAt(c.seat.x, c.seat.z, yaw);
        group.push(c);
      }
      this.dinerGroups.push(group);
    }
    this.chatT = 2;
  }
  updateDiners(dt) {
    if (!this.dinerGroups) return;
    for (const grp of this.dinerGroups) for (const c of grp) {
      if (c.lookT > 0 && (c.lookT -= dt) <= 0) c.lookOverride = 0;
      // knocked off their chair? back in it once they're up
      if (c.state === 'idle' && c.rag.mode === 'anim' && Math.hypot(c.pos.x - c.seat.x, c.pos.z - c.seat.z) > 0.25 && c.backTo(c.seat.x, c.seat.z, c.seat.yaw, true)) { c.seated = true; c.faceYaw = c.seat.yaw; }
    }
    if ((this.chatT -= dt) > 0) return;
    this.chatT = 2.5 + Math.random() * 3;
    const all = this.dinerGroups[Math.floor(Math.random() * this.dinerGroups.length)];
    const grp = all.filter(c => !c.down && c.speakT <= 0);
    if (all.length === 1 && grp.length === 1) {          // table for one: chatting away to themselves
      grp[0].say(SOLO_TALK[Math.floor(Math.random() * SOLO_TALK.length)], 1);
      grp[0].lookOverride = (Math.random() - 0.5) * 1.2; grp[0].lookT = 3;
      return;
    }
    if (grp.length < 2) return;
    const who = grp[Math.floor(Math.random() * grp.length)];
    const own = who.def.banks.chatter || [];
    const line = Math.random() < 0.55 ? TABLE_TALK[Math.floor(Math.random() * TABLE_TALK.length)] : own[Math.floor(Math.random() * own.length)];
    if (!line) return;
    who.say(line.replace(/Ronnie, |, Ronnie|, Ron\b/g, ''), 1);
    // the others at the table turn their heads to the one talking
    for (const o of grp) if (o !== who) {
      const to = Math.atan2(who.pos.x - o.pos.x, who.pos.z - o.pos.z);
      let rel = to - o.rag.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      o.lookOverride = Math.max(-0.8, Math.min(0.8, rel)); o.lookT = 4;
    }
  }
  updateDate(dt, ctx) { this.updateDiners(dt); if (this.date) this.date.update(dt, ctx); }
  dateEat() { if (this.date) this.date.onEat(); }

  // ------------------------------------------------------------------ roast bubbles (unused for now)
  spawnBubble(pos, word, who) {
    const grp = new THREE.Group();
    const ball = new THREE.Mesh(BUBBLE_GEO, BUBBLE_MAT);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleWord(word), transparent: true, depthWrite: false }));
    label.scale.set(0.2, 0.07, 1);
    grp.add(ball, label);
    grp.position.copy(pos);
    this.g.scene.add(grp);
    this.bubbles.push({ grp, word, who, t: 0, phase: Math.random() * 6, vel: new THREE.Vector3() });
    sfx('bubble', pos, 0.3);
  }
  removeBubble(b) { this.g.scene.remove(b.grp); b.grp.children[1].material.dispose(); }
  updateBubbles(dt, ctx) {
    const g = this.g, p = g.player;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.t += dt;
      // drift toward Ronnie's face, wobbling
      _v.copy(p.head).sub(b.grp.position); const d = _v.length(); _v.normalize();
      b.vel.lerp(_v.multiplyScalar(0.55), Math.min(1, dt * 1.5));
      b.grp.position.addScaledVector(b.vel, dt);
      b.grp.position.y += Math.sin(b.t * 3 + b.phase) * 0.004;
      const s = 1 + Math.sin(b.t * 5 + b.phase) * 0.04; b.grp.children[0].scale.set(s, 1 / s, s);
      let popped = false;
      for (const pt of g.popPoints()) if (pt.distanceTo(b.grp.position) < 0.13 * Math.max(1, p.scale)) { popped = true; break; }
      if (!popped) for (const it of g.items.items) if (!it.heldBy && it.vel.lengthSq() > 1 && it.pos.distanceTo(b.grp.position) < 0.14) { popped = true; break; }
      if (popped || b.tapped) {
        this.stats && this.running && this.stats.popped++;
        g.words.show('POP!', b.grp.position.clone(), '#FF8FC7', 0.13, 0.7);
        sfx('pop', b.grp.position, 0.9);
        this.removeBubble(b); this.bubbles.splice(i, 1); continue;
      }
      if (d < 0.2 * p.scale || b.t > 20) {    // it got you: the roast lands
        if (d < 0.2 * p.scale) {
          this.stats && this.running && this.stats.roasted++;
          g.words.show(b.word, p.head.clone().addScaledVector(p.fwd, 0.6), '#FF8FC7', 0.14, 1.2);
          sfx('roast', null, 0.6);
          if (b.who && Math.random() < 0.4) b.who.say('chatter', 2);
        }
        this.removeBubble(b); this.bubbles.splice(i, 1);
      }
    }
  }
  tapBubble(ray) {
    for (const b of this.bubbles) if (ray.distanceSqToPoint(b.grp.position) < 0.12 * 0.12) { b.tapped = true; return true; }
    return false;
  }


  // ------------------------------------------------------------------ receipt
  buildReceipt() {
    this.rc = document.createElement('canvas'); this.rc.width = this.rc.height = 0;      // (1.8MB: its size when there's a receipt to show)
    this.rtex = new THREE.CanvasTexture(this.rc); this.rtex.colorSpace = THREE.SRGBColorSpace; this.rtex.version = 0;
    this.receipt = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.88), new THREE.MeshBasicMaterial({ map: this.rtex, transparent: true }));
    this.receipt.visible = false;
    this.g.scene.add(this.receipt);
  }
  showReceipt(lines) {
    // (awards.js's planReceipt and drawReceipt. The awards go at the bottom: yours, whoever's lines these are)
    const all = this.awardsFor || (this.awardsFor = pickAwards({ stage: this.g.stageNo ? this.g.stageNo() : 0, stageName: this.g.stageName ? this.g.stageName() : '' }));
    // (at the end of a game on a phone or a computer it's on the page (main.js receiptBox: the room there is for it, and how
    // sharp), as tall as what's on it; in the headset, or player 1's in an eat-off for two, the card held up in the room)
    const box = this.g.receiptBox ? this.g.receiptBox() : null, P = planReceipt(lines, all, this.fullMode || this.mode, box || { w: 512, h: 900, exact: true }), k = box ? box.k : 1, w = Math.round(P.w * k), h = Math.round(P.h * k);
    if (this.rc.width !== w || this.rc.height !== h) { this.rc.width = w; this.rc.height = h; this.rtex.dispose(); }
    const awards = { length: drawReceipt(this.rc.getContext('2d'), P, this.awardShown, k) }; art.onart = () => { if (this.receipt.visible && this.lastLines && !this.stamping) { const t = this.receiptT; this.showReceipt(this.lastLines); this.receiptT = t; } };      // (its pictures have come: drawn again)
    this.receipt.material.visible = !box; if (box) { this.rcAt = { w: P.w * box.s, h: P.h * box.s, box }; this.g.receiptAt && this.g.receiptAt(this.rcAt); } else { this.rcAt = null; this.rtex.needsUpdate = true; }
    // hold it up in front of Ronnie
    const p = this.g.player;
    if (this.receipt.parent !== this.g.scene) { this.g.placeReceipt && this.g.placeReceipt(); }      // (on the end screen it's held on the camera (main.js gameOver): a redraw (the awards stamping on, the online rank, the ranked placings) placed it in world space as the camera's child, out of sight a moment after the end: the receipt that flashed and went)
    else { this.receipt.position.copy(p.head).addScaledVector(_v.set(p.fwd.x, 0, p.fwd.z).normalize(), 1.1 * p.scale);
    this.receipt.position.y = p.head.y - 0.12 * p.scale;
    this.receipt.scale.setScalar(0.8 * p.scale);
    this.receipt.lookAt(p.head.x, this.receipt.position.y, p.head.z); }
    this.receipt.visible = true;
    this.receiptT = 25;
    this.lastLines = lines;
    if (!this.awardsStamped && !this.stamping) this.stampAwards(lines, awards.length);
  }
  // ---- RANKED EAT-OFF (multiplayer): the host asks every game for its score, sends the match to the leaderboard server
  // for the ratings, and tells everyone the placings (with the rating change, when the server has them)
  rankedWire() {
    const net = this.mp && this.mp.net; if (!net || this.rkWired === net) return; this.rkWired = net;
    net.on.rkask = (m, p) => { if (p && p.host) net.send({ t: 'rk', to: p.id, s: Math.round(this.stats.bulk), pid: scoreId(), n: net.name || 'Ronnie', c: net.char || 'ronnie' }); };
    net.on.rkL = (m, p) => { if (p && Number.isFinite(+m.s)) (this.rkLive || (this.rkLive = new Map())).set(p.id, { n: String(p.name || 'Player').slice(0, 16), s: Math.max(0, Math.min(1e6, Math.round(+m.s))), pid: /^[a-z0-9]{6,12}$/.test(m.pid) ? m.pid : '', c: String(m.c || '').slice(0, 12) }); };
    net.on.rk = (m, p) => { if (this.rkRows && p && Number.isFinite(+m.s)) { this.rkRows.set(p.id, { pid: String(m.pid || ''), n: String(m.n || 'Player').slice(0, 16), c: String(m.c || 'ronnie').slice(0, 12), s: Math.max(0, Math.round(+m.s)) }); this.rkCheck && this.rkCheck(); } };
    net.on.rkres = (m, p) => { if (p && p.host && Array.isArray(m.rows)) { this.rkRows = null; this.showRanked(m.rows.slice(0, 20)); } };      // (the host's word: a guest's own wait ends)
  }
  // The host's game waits for the answers themselves: from 3.5s on (the awards get their moment first, as before), it
  // goes once everyone who was playing (they sent their score as it went, rkL: not fake players, or someone who came in
  // after) and is still in the room has answered. It used to go at 3.5s whatever had come: a slow phone's answer can take
  // seconds (4s seen), and the match went off with the host alone and no ratings. 10s at the most, for someone gone
  // quiet. A guest's game waits for the host's placings (rkres); only if none come in 20s does it show its own idea of
  // them (the scores as they went, no ratings). It used to show itself alone at 3.5s, first of one ("YOU WON THE RANKED
  // EAT-OFF!"), until the host's word came
  rankedEnd(score) {
    const net = this.mp && this.mp.net; if (!net) return; this.rankedWire();
    const mine = new Map([[net.id, { pid: scoreId(), n: net.name || 'Ronnie', c: net.char || 'ronnie', s: score }]]); this.rkRows = this.rkIds = mine; net.send({ t: 'rkask' });
    const t0 = performance.now(), host = !!net.host, live = this.rkLive;
    const waitFor = () => live ? [...live.keys()].filter(id => net.players.has(id)) : [];
    const go = async () => {
      if (this.rkRows !== mine) { clearInterval(iv); return; }      // (done already, the host's word came, or another game since)
      const t = performance.now() - t0; if (host ? t < 3500 || (t < 10000 && !waitFor().every(id => mine.has(id))) : t < 20000) return;
      clearInterval(iv); this.rkRows = null; this.rkCheck = null;
      // (anybody still here who hasn't answered goes in with their score as it last went: nobody's missing. An older
      // version's rkL says no pid: their id in the room is their device's)
      if (live) for (const [id, v] of live) if (!mine.has(id) && net.players.has(id)) mine.set(id, { pid: v.pid || id, n: v.n, c: v.c || net.players.get(id).char || 'ronnie', s: v.s });
      const rows = [...mine.values()];
      const res = host && rows.length >= 2 ? await postRanked(rows, `${net.code}-${Math.round(performance.timeOrigin + performance.now())}`) : null;
      const out = res && res.rows ? res.rows : rows.sort((a, b) => b.s - a.s).map((r, i) => ({ ...r, place: i + 1 }));
      if (host) net.send({ t: 'rkres', rows: out }); this.showRanked(out);
      const idOf = new Map([...mine].map(([id, r]) => [r.pid, id]));      // (the boards' name for somebody -> who they are in the room)
      if (host) reportGame(net, 'bulkoffr', out.map(r => ({ id: idOf.get(r.pid) || r.pid, w: r.place === 1 ? 1 : 0, e: r.s })));      // (PLAYER STATS: the host's game only, stats.js)
    };
    const iv = setInterval(go, 250); this.rkCheck = host ? go : null;
  }
  // PLAYER STATS for a room's game that ends here (stats.js; S&D, Imposter, Prop Hunt and the ranked eat-off send their own,
  // with more in): the boss fight's damage and result, everything else a game played
  statsEnd() {
    const mp = this.mp, net = mp && mp.on && mp.host && mp.net, sm = statMode(this.fullMode || this.mode);
    if (!net || !sm || ['snd', 'gungame', 'imposter', 'prophunt', 'eatoff'].includes(sm)) return;
    const ids = [net.id, ...(net.players ? net.players.keys() : [])];
    if (sm === 'boss') { const B = this.boss; if (!B) return; const won = !!(B.result && B.result.won);
      reportGame(net, 'boss', ids.map(id => ({ id, w: won !== (String(id) === B.be.bp) ? 1 : 0, dmg: id === net.id ? (B.stats && B.stats.dmg) || 0 : ((B.players && B.players.get(id)) || {}).dmg || 0 }))); return; }
    reportGame(net, this.fullMode || this.mode, ids.map(id => ({ id })));
  }
  showRanked(rows) {
    const me = scoreId(), lines = (this.lastLines || []).filter(l => !l[2]), mine = rows.find(r => r.pid === me);
    // RIVALRIES: who you out-ate and who out-ate you (the room's own ids: by the boards' name for them, else their name if only one has it)
    const net = this.mp && this.mp.net;
    if (mine && net && net.players) for (const r of rows) { if (r === mine || r.s === mine.s) continue;
      let id = r.pid && [...(this.rkIds || [])].find(([, x]) => x.pid === r.pid)?.[0]; if (!id) { const same = [...net.players.values()].filter(p => p.name === r.n); if (same.length === 1) id = same[0].id; }
      if (id && id !== net.id) rival(net, id, mine.place < r.place ? 'eow' : 'eol'); }
    const grudge = endLine(); if (grudge) lines.push([`\uE06A ${grudge}`, '', 1]);
    lines.push(['\uE015 RANKED RESULT', '', 1]); const big = rows.length > 10;      // (a big room: the placings in two columns (awards.js), each with its score and the rating's change)
    for (const r of rows) lines.push([`${r.place}. ${String(r.n).toUpperCase()}${r.pid === me ? ' (YOU)' : ''}`, `${r.s}${r.r != null ? (big ? ` (${r.d >= 0 ? '+' : ''}${r.d})` : ` · ${r.r} (${r.d >= 0 ? '+' : ''}${r.d})`) : ''}`, 1]);
    const k = this.receiptT; this.showReceipt(lines); this.receiptT = k;
    if (mine) { if (mine.place === 1 && rows.length > 1) { count('eatw'); flush(true); } const o = ['1ST', '2ND', '3RD'][mine.place - 1] || mine.place + 'TH'; this.g.showBanner(mine.place === 1 ? '\uE015 YOU WON THE RANKED EAT-OFF!' : `\uE015 YOU CAME ${o}`, mine.r != null ? `RATING ${mine.r} (${mine.d >= 0 ? '+' : ''}${mine.d})` : 'THE RATINGS AREN\'T SWITCHED ON YET'); sfx(mine.place === 1 ? 'award' : 'notify', null, 0.8); }
  }
  // the awards land one by one, each with a thump: redraw the receipt a few times a second while they come in
  stampAwards(lines, n) {
    this.stamping = true; this.awardsStamped = true; this.awardShown = 0; sfx('drumroll', null, 0.6); const t0 = performance.now(), gap = 0.75, start = 0.9;
    const tick = () => {
      if (!this.receipt.visible || this.lastLines !== lines) { this.stamping = false; this.awardShown = null; return; }
      const t = (performance.now() - t0) / 1000, was = this.awardShown;
      this.awardShown = Math.max(0, Math.min(n, (t - start) / gap)); const landed = Math.floor(this.awardShown), before = Math.floor(was);
      if (landed > before) { sfx('award', null, 0.8); try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} }
      const keepT = this.receiptT; this.showReceipt(lines);
      if (this.awardShown >= n) { this.stamping = false; this.awardShown = null; this.showReceipt(lines); this.receiptT = keepT; return; }
      this.receiptT = keepT;      // (redrawing it doesn't restart its timer: the end-of-game one stays up)
      setTimeout(tick, 70);
    };
    setTimeout(tick, 70);
  }

  hud() {
    if (this.imposter || this.prophunt || this.fives) return null;
    if (this.snd) return this.snd.hudLine();      // (SEARCH AND DESTROY)
    if (this.boss) return this.boss.hud();      // (BOSS FIGHT)
    if (this.remote) return this.hostHud || null;
    if (!this.running || this.mode === 'classic') return null;
    const t = this.timeLeft, mm = Math.floor(t / 60), ss = String(Math.floor(t % 60)).padStart(2, '0');
    const name = MODES[this.mode].name;
    let extra = '';
    if (this.mode === 'intervention') extra = this.attackClock();
    else if (this.mode === 'veggie') extra = `Swats ${this.stats.swats} · Veg ${this.stats.veg}`;
    else if (this.mode === 'catch') extra = `Caught ${this.stats.caught}/${this.stats.thrown}`;
    else if (this.mode === 'sweep' && this.sweep) extra = `Trolley ${this.sweep.items} · ${kc(this.sweep.total)}`;
    else if (this.mode === 'bbq' && this.bbqm) extra = this.bbqm.hudLine();
    else if (this.mode === 'runpub' && this.runpub) extra = this.runpub.hud();
    else if (this.mode === 'date' && this.date) extra = `Busted ${this.date.catches}/3 · ${this.date.look ? 'SHE\'S LOOKING!' : 'EAT NOW!'}`;
    else if (this.mode === 'everyone') return `THE WHOLE SQUAD · ${this.attackClock()}`;
    else extra = `Eat ${Math.round(this.stats.bulk)}`;
    return `${name} ${mm}:${ss} · ${extra}`;
  }
}

const BUBBLE_GEO = new THREE.SphereGeometry(0.1, 20, 14);
const BUBBLE_MAT = new THREE.MeshPhongMaterial({ color: 0xffc8f0, transparent: true, opacity: 0.35, shininess: 120, specular: 0xffffff, depthWrite: false });
const wordTexCache = new Map();
function bubbleWord(word) {
  if (!wordTexCache.has(word)) wordTexCache.set(word, canvasTex(256, 96, (c, w, h) => {
    c.font = `900 56px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#7a1f5a'; c.strokeText(word, w / 2, h / 2); c.fillStyle = '#fff'; c.fillText(word, w / 2, h / 2);
  }, { mips: false }));
  const t = wordTexCache.get(word);
  return t;
}
const SOLO_TALK = [
  'Table for one. Just me and the breadsticks. Lovely.',
  'No, you\'re right. You\'re right. I said that. I did say that.',
  '...and THEN I said to myself, I said, have the dessert. So I did.',
  'Shall I have the soup? I shouldn\'t. I will. I won\'t. I will.',
  'Me? I\'m fine. I\'m having a lovely time. On my own. By choice.',
  'Right, who ordered the lasagne. Me. I did. Brilliant.',
  'They\'ve all left me on my own again. Good. More bread for me.',
  'Is he eating off other people\'s tables? He is, isn\'t he. Classic Ron.',
];
let _glowTex = null;
function glowTex() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.15)'); gr.addColorStop(0.62, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');   // a glowing ring round it
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _glowTex = new THREE.CanvasTexture(c); return _glowTex;
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
