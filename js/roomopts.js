// CUSTOM ROOM OPTIONS: the host sets up the room their way in the lobby (how long a game lasts, how often the squad
// attacks, power-ups, how much food, whether players can punch each other, how many can join). The host sends them to
// everyone (and to anyone who joins); the game reads them when it starts. Playing on your own, they're the normal ones.
export const OPT_DEFS = [
  { k: 'len', ico: '\uE00B', name: 'GAME LENGTH', vals: [['short', 'SHORT', 0.6], ['normal', 'NORMAL', 1], ['long', 'LONG', 1.6]], def: 'normal' },
  { k: 'attacks', ico: '\uE0A8', name: 'SQUAD ATTACKS', vals: [['off', 'OFF', 0], ['chill', 'CHILL', 1.8], ['normal', 'NORMAL', 1], ['chaos', 'CHAOS', 0.45]], def: 'normal' },
  { k: 'powerups', ico: '\uE063', name: 'POWER-UPS', vals: [['off', 'OFF', 0], ['on', 'ON', 1]], def: 'on' },
  { k: 'food', ico: '\uE000', name: 'FOOD ABOUT', vals: [['less', 'LESS', 0.5], ['normal', 'NORMAL', 1], ['loads', 'LOADS', 1.6]], def: 'normal' },
  { k: 'pvp', ico: '\uE07D', name: 'PUNCH EACH OTHER', vals: [['off', 'OFF', 0], ['on', 'ON', 1]], def: 'on' },
  { k: 'botDiff', ico: '\uE027', name: 'BOT DIFFICULTY', vals: [['easy', 'EASY', 0], ['normal', 'NORMAL', 1], ['hard', 'HARD', 2]], def: 'normal' },
  { k: 'max', ico: '\uE009', name: 'MAX PLAYERS', vals: [['4', '4', 4], ['6', '6', 6], ['8', '8', 8], ['12', '12', 12], ['16', '16', 16], ['20', '20', 20]], def: '20' },
  // Imposter's own (Among Us style lobby settings)
  { k: 'kcd', ico: '\uE019', name: 'IMPOSTER: KILL COOLDOWN', vals: [['20', '20s', 20], ['30', '30s', 30], ['45', '45s', 45]], def: '30', imp: true, grp: 'imposter' },
  { k: 'jobs', ico: '\uE01A', name: 'IMPOSTER: JOBS EACH', vals: [['3', '3', 3], ['5', '5', 5], ['7', '7', 7]], def: '5', imp: true, grp: 'imposter' },
  { k: 'meet', ico: '\uE076', name: 'IMPOSTER: MEETING TIME', vals: [['60', '60s', 60], ['90', '90s', 90], ['120', '120s', 120]], def: '90', imp: true, grp: 'imposter' },
  { k: 'emerg', ico: '\uE01B', name: 'IMPOSTER: EMERGENCY MEETINGS EACH', vals: [['1', '1', 1], ['2', '2', 2], ['3', '3', 3]], def: '1', imp: true, grp: 'imposter' },
  { k: 'ejects', ico: '\uE01E', name: 'IMPOSTER: SAY WHO WAS THE IMPOSTER', vals: [['off', 'OFF', 0], ['on', 'ON', 1]], def: 'on', imp: true, grp: 'imposter' },
  // BE THE BOSS (js/beboss.js): bbid is somebody in the room, its choices the players there now (only shown when the host's naming them)
  { k: 'bbwho', ico: '\uE022', name: "BOSS FIGHT: WHO'S THE BOSS", vals: [['squad', 'THE SQUAD', 0], ['us', 'ONE OF US', 1], ['pick', 'HOST PICKS', 2]], def: 'squad', grp: 'boss' },
  { k: 'bbid', ico: '\uE07A', name: 'BOSS FIGHT: WHICH ONE OF YOU', get vals() { return roomFolk(); }, def: '', grp: 'boss', only: () => roomOpts.bbwho === 'pick' },
  // KICK ABOUT's own (js/fives/index.js roomO: the same things as its own options screen, and either changes the other)
  { k: 'fvmin', ico: '\uE08E', name: 'KICK ABOUT: HOW LONG', vals: [['2', '2 MIN', 2], ['4', '4 MIN', 4], ['6', '6 MIN', 6]], def: '4', grp: 'fives' },
  { k: 'fvlev', ico: '\uE027', name: 'KICK ABOUT: THE BOTS', vals: [['0', 'SUNDAY', 0], ['1', 'DECENT', 1], ['2', 'SEMI-PRO', 2], ['3', 'ON FIRE', 3]], def: '1', grp: 'fives' },
  { k: 'fvsid', ico: '\uE009', name: 'KICK ABOUT: SIDES, GAME TO GAME', vals: [['shuffle', 'SHUFFLE', 0], ['keep', 'KEEP', 1], ['pick', 'PICK', 2]], def: 'shuffle', grp: 'fives' },
  { k: 'fvsky', ico: '\uE084', name: 'KICK ABOUT: TIME OF DAY', vals: [['night', 'NIGHT', 0], ['dusk', 'DUSK', 1]], def: 'night', grp: 'fives' },
  { k: 'fvrain', ico: '\uE087', name: 'KICK ABOUT: RAIN', vals: [['off', 'OFF', 0], ['on', 'ON', 1]], def: 'off', grp: 'fives' },
  { k: 'fvscr', ico: '\uE000', name: 'KICK ABOUT: SCRAN', vals: [['off', 'OFF', 0], ['on', 'ON', 1]], def: 'off', grp: 'fives' },
  { k: 'fvrush', ico: '\uE0A7', name: 'KICK ABOUT: RUSH KEEPERS', vals: [['off', 'OFF', 0], ['on', 'ON', 1]], def: 'off', grp: 'fives' },
  { k: 'fvgold', ico: '\uE002', name: 'KICK ABOUT: GOLDEN GOAL', vals: [['off', 'OFF', 0], ['on', 'ON', 1]], def: 'on', grp: 'fives' },
  // ROCKET LEAGUE's own (js/salad/index.js deal)
  { k: 'sbn', ico: '\uE009', name: 'ROCKET LEAGUE: A SIDE, AT LEAST', vals: [['1', '1', 1], ['2', '2', 2], ['3', '3', 3], ['4', '4', 4], ['5', '5', 5]], def: '3', grp: 'salad' },
  { k: 'sbmode', ico: '\uE0A7', name: 'ROCKET LEAGUE: THE GAME', vals: [['0', 'NORMAL', 0], ['1', 'HEAT SEEKER', 1], ['2', 'POWER-UPS', 2], ['3', 'BEACH BALL', 3], ['4', 'MOON GOLF', 4], ['5', 'DODGEMS', 5], ['6', 'BUTTER', 6], ['7', 'CHAOS', 7], ['8', 'MY SILLY RULES', 8]], def: '0', grp: 'salad' },
  { k: 'sbar', ico: '\uE0A7', name: 'ROCKET LEAGUE: WHERE', vals: [['0', 'SALAD BOWL', 0], ['1', 'OYSTERFLEET', 1], ['2', 'WATERSIDE', 2], ['3', 'ANY OF THEM', 3]], def: '0', grp: 'salad' },
  { k: 'sbmin', ico: '\uE00B', name: 'ROCKET LEAGUE: HOW LONG', vals: [['2', '2 MIN', 2], ['3', '3 MIN', 3], ['5', '5 MIN', 5]], def: '5', grp: 'salad' },
  { k: 'sblev', ico: '\uE027', name: 'ROCKET LEAGUE: THE BOTS', vals: [['0', 'LEARNER', 0], ['1', 'SUNDAY', 1], ['2', 'BOY RACER', 2], ['3', 'NO LICENCE', 3]], def: '1', grp: 'salad' },
  // TROLLEY RACING's own (js/trolley/index.js deal)
  { k: 'trlev', ico: '\uE027', name: 'TROLLEY RACING: THE COMPUTER', vals: [['0', 'STEADY', 0], ['1', 'PROPER', 1], ['2', 'BLACK FRIDAY', 2]], def: '1', grp: 'trolley' },
];
// the list as the lobby shows it (menu.js, lobbyui.js): everybody's first, then the picked game's own, then the other games' own. head: a game's name, over its first
const GAMES = { imposter: 'IMPOSTER', boss: 'BOSS FIGHT', fives: 'KICK ABOUT', salad: 'ROCKET LEAGUE', trolley: 'TROLLEY RACING' };
export function optList(mode) {
  const own = Object.keys(GAMES).sort((a, b) => (b === mode) - (a === mode)), L = OPT_DEFS.filter(d => !d.grp).map(d => ({ d, name: d.name, head: '' }));
  for (const g of own) OPT_DEFS.filter(d => d.grp === g && (!d.only || d.only())).forEach((d, i) => L.push({ d, name: d.name.replace(/^[^:]+: /, ''), head: i ? '' : GAMES[g] })); return L;
}
// (you first, then everybody else in the room; their names as plain words)
function roomFolk() { const m = typeof window !== 'undefined' && window.ronnieMP, n = m && m.net; if (!n || !n.id || !n.players) return []; const nm = (s) => String(s || 'A MATE').replace(/[^\p{L}\p{N} ._'-]/gu, '').replace(/'/g, '\u2019').slice(0, 12).toUpperCase() || 'A MATE';
  return [[String(n.id), nm(n.name || 'YOU'), 0], ...[...n.players.values()].filter(p => !/^BOT /.test(p.name || '')).map(p => [String(p.id), nm(p.name), 0])]; }
const DEFAULTS = Object.fromEntries(OPT_DEFS.map(d => [d.k, d.def]));
export const roomOpts = { ...DEFAULTS };
// MODE LOCKS (menu.js window.RSLocks): the room's locked games travel with its options. Read by a host (every send spreads
// roomOpts), it's the room's list plus the host's own; a guest keeps what the host sent, and a guest made host keeps it too
let roomLocks = '';
const lockList = (v) => String(v || '').split(',').filter(x => /^[a-z0-9]{1,16}$/.test(x)).slice(0, 40);
Object.defineProperty(roomOpts, 'locks', { enumerable: true,
  get() { const m = window.ronnieMP, own = m && m.net && m.net.host && window.RSLocks ? window.RSLocks.global() : [];
    return [...new Set(lockList(roomLocks).concat(own))].join(','); },
  set(v) { const was = roomLocks; roomLocks = lockList(v).join(','); if (was !== roomLocks) { try { window.dispatchEvent(new Event('rs-locks')); } catch (e) {} } } });
// only known options with known values get in (a message from anyone could carry anything)
export function setOpts(o) {
  if (!o || typeof o !== 'object') return roomOpts;
  for (const d of OPT_DEFS) { const v = o[d.k]; if (typeof v === 'string' && (d.k === 'bbid' ? /^[\w-]{0,64}$/.test(v) : d.vals.some(x => x[0] === v))) roomOpts[d.k] = v; }
  if (typeof o.locks === 'string' && o.locks.length < 400) roomOpts.locks = o.locks;
  return roomOpts;
}
export function resetOpts() { Object.assign(roomOpts, DEFAULTS); roomOpts.locks = ''; }
// the number that goes with an option's current value (a multiplier, a count, 0 for off)
export function optNum(k) { const d = OPT_DEFS.find(x => x.k === k); const v = d && d.vals.find(x => x[0] === roomOpts[k]); return v ? v[2] : 1; }
// ...and the other way round: set the one that goes with this number (js/fives/index.js)
export function setNum(k, n) { const d = OPT_DEFS.find(x => x.k === k), v = d && d.vals.find(x => x[2] === +n); if (v) roomOpts[k] = v[0]; }
export const optOn = (k) => optNum(k) !== 0;
// only a room game uses them (solo is always the normal game)
export function inRoom() { const m = window.ronnieMP; return !!(m && m.net && m.net.connected); }
export const roomNum = (k) => inRoom() ? optNum(k) : (OPT_DEFS.find(x => x.k === k).vals.find(x => x[0] === DEFAULTS[k]) || [0, 0, 1])[2];
window.__roomOpts = roomOpts;
