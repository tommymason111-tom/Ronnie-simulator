// KICK ABOUT's facts (docs/fives.md): everybody's card and signature move, the bots' levels, the options, the Cup's sides. No three.js, no page
// card: PAC SHO PAS DRI DEF EAT. sig: name, what kind it is (js/fives/sim.js _sig), how long it lasts
export const CARDS = { __proto__: null,      // (nobody's called constructor: another phone's word is looked up in here)
  ronnie: { c: [41, 88, 62, 55, 70, 99], joke: 'Covers every blade of grass. Usually by lying on it.', sig: ['BELLY BLOCK', 'wall', 3.2] },
  tommy: { c: [74, 71, 78, 76, 66, 45], joke: 'It\'s his ball. He will take it home.', sig: ['MY BALL', 'magnet', 0.9] },
  chloe: { c: [82, 80, 79, 81, 60, 38], joke: 'Counts your passes and your calories.', sig: ['COUNTING CALORIES', 'freeze', 1.8] },
  lewis: { c: [86, 90, 58, 84, 40, 40], joke: 'Every day\'s leg day. No day\'s passing day.', sig: ['SIUUU', 'rocket', 8] },
  harry: { c: [78, 70, 66, 79, 50, 50], joke: 'Longest he\'s stayed at one club: eleven days.', sig: ['SWIPE RIGHT', 'speed', 4] },
  aidan: { c: [58, 74, 72, 68, 61, 77], joke: 'Just the one half, then he\'s off. Still on.', sig: ['SPILT PINT', 'slick', 5] },
  noah: { c: [72, 60, 55, 48, 92, 85], joke: 'Has been told it\'s football. Twice.', sig: ['TRY TIME', 'charge', 2.6] },
  oliver: { c: [70, 66, 74, 72, 63, 60], joke: 'Films the free kick, then takes it.', sig: ['GOING LIVE', 'freeze', 1.6] },
  dylan: { c: [62, 72, 80, 75, 45, 58], joke: 'Plays the second album\'s best football.', sig: ['ENCORE', 'freeze', 2] },
  connor: { c: [76, 69, 73, 83, 55, 66], joke: 'Quick feet. All from the jig.', sig: ['IRISH JIG', 'dance', 4] },
  ethan: { c: [71, 79, 70, 72, 52, 80], joke: 'Plays like FIFA. Rages like it too.', sig: ['PEPSI MAX', 'speed', 5] },
  ian: { c: [35, 58, 76, 50, 78, 72], joke: 'Shouts at the ref, the ball and the lake.', sig: ['GONE FISHING', 'magnet', 1.3] },
  alfie: { c: [80, 77, 75, 91, 44, 48], joke: 'Your legs are open. He\'s noticed.', sig: ['THE NUTMEG', 'megs', 4.5] },
  aidanw: { c: [49, 73, 81, 70, 57, 55], joke: 'The knee\'s fine. The knee\'s not fine.', sig: ['THE KNEE', 'flop', 1.4] },
  ben: { c: [66, 75, 77, 74, 58, 54], joke: 'New hair. Same first touch.', sig: ['HAIR IN THE WIND', 'speed', 4.5] },
  joe: { c: [63, 61, 59, 65, 64, 62], joke: 'Best worm in Ireland. Nobody\'s checked.', sig: ['THE WORM', 'worm', 2.6] },
};
// how many a side, and on the pitch (docs/kickabout.md): use these, never the number
export const SIDE = 6, MEN = SIDE * 2;
export const STAT = ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'EAT'];
const FALL = { c: [65, 65, 65, 65, 65, 65], joke: '', sig: ['HAVE IT', 'rocket', 6] };
export const cardOf = (id) => CARDS[id] || FALL;
export const overall = (id) => { const [p, s, a, d, f, e] = cardOf(id).c, t = [p, s, a, d, f].sort((x, y) => y - x); return Math.round(t[0] * 0.3 + t[1] * 0.25 + t[2] * 0.2 + t[3] * 0.13 + t[4] * 0.07 + e * 0.05); };
// bots: how fast they think (s), how wrong their kicks are, how often they go in, how good the keeper is, how quick they are (hardly different: it's the rest that makes them better).
// see: how much of the game they read, 0 to 1 (lanes about to shut, who's about to be free, passes to step in on); late: how long before they notice somebody's run off them (s);
// look: how many spots they weigh up before standing in one; off: how far out of place they stand when defending (m); step: how often the one standing off steps in;
// lag: how long ago they last saw what a person with the ball's doing (s); foot: how long a sharp turn close to them leaves them standing (s), as going in and missing does; back: how quick they are going backwards in front of them, of their best; nick: how much less often they get it off them, and twice that off somebody going across them at speed. sim.js track()
export const LEVELS = [
  { name: 'SUNDAY LEAGUE', think: 0.42, err: 1.9, tackle: 0.22, keep: -0.18, pace: 0.95, see: 0, late: 0.7, look: 2, off: 1.2, step: 0.55, lag: 0.36, foot: 0.7, back: 0.76, nick: 0.11 },
  { name: 'DECENT', think: 0.33, err: 1.36, tackle: 0.34, keep: -0.05, pace: 0.935, see: 0.34, late: 0.55, look: 4, off: 1.15, step: 0.44, lag: 0.26, foot: 0.57, back: 0.8, nick: 0.09 },
  { name: 'SEMI-PRO', think: 0.27, err: 1.26, tackle: 0.37, keep: -0.04, pace: 0.935, see: 0.48, late: 0.35, look: 6, off: 0.65, step: 0.5, lag: 0.24, foot: 0.49, back: 0.87, nick: 0.065 },
  { name: 'RONNIE\'S ON FIRE', think: 0.2, err: 0.98, tackle: 0.46, keep: 0.06, pace: 0.97, see: 0.8, late: 0.1, look: 8, off: 0.1, step: 0.66, lag: 0.225, foot: 0.42, back: 0.93, nick: 0.04 },
];
// where the five outfielders stand (two at the back, two in the middle, one up): across (-1..1), and up the pitch (0 = own goal line, 1 = theirs). Somebody's place is where they are in their side's list, 0 the keeper: the sides screen moves people about in it (js/fives/pitch.js)
export const ROLE = [null, [-0.4, 0.22], [0.4, 0.22], [-0.66, 0.5], [0.66, 0.5], [0.04, 0.76]];
// a goal's celebration, in seconds from it going in: the camera's on the ball in the net, then it turns to whoever scored (and GOAL! is off the screen by the time it's on them), then they do their own one (js/fives/view.js)
export const GOAL = { turn: 1.25, own: 2.3 };
export const OPTS = { mins: 4, level: 1, rush: false, scran: false, rain: false, golden: true, pens: true, goalT: 5 };
export const SCRAN = ['pie', 'burger', 'can'];
// the Cup's sides (you're the first): names, and who's in them (the keeper first). Whoever's in yours is swapped out of theirs (cup.js)
export const CUP = [['YOUR LOT', null], ['LIDL MIDDLE AISLE', ['oliver', 'harry', 'joe', 'ben', 'ethan', 'ian']], ['AFC ONE MORE PINT', ['aidan', 'ian', 'dylan', 'connor', 'tommy', 'chloe']], ['DYNAMO KEBAB', ['ethan', 'aidan', 'noah', 'lewis', 'harry', 'joe']],
  ['INTER MY NAN', ['ben', 'chloe', 'oliver', 'alfie', 'dylan', 'tommy']], ['SPORTING LUNCH', ['noah', 'ronnie', 'aidan', 'ethan', 'joe', 'dylan']], ['REAL SOCIABLE', ['tommy', 'dylan', 'aidanw', 'chloe', 'lewis', 'connor']], ['PIE EATERS ATHLETIC', ['ian', 'noah', 'ronnie', 'aidanw', 'alfie', 'oliver']]];
