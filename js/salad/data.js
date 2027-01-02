// ROCKET LEAGUE's facts (docs/salad.md): everybody's car, the pads, the bots' levels, the options. No three.js, no page

// everybody's own car: its name, its two colours, its joke, its horn (js/salad/sound.js), its boost trail and what a goal of theirs does (js/salad/fx.js). They all drive the same: it's fair
export const CARS = {
  ronnie: { name: 'THE F40', c: ['#d40d12', '#0d0d0f'], joke: 'No radio, no carpets. Still found somewhere for a kebab.', horn: 'airhorn', trail: 'chilli', bang: 'kebab' },      // (ronnie5: garage.js firstOf)
  tommy: { name: 'THE COUNTRYMAN', c: ['#474644', '#0d0d10'], joke: 'Goes anywhere. Mostly Tesco.', horn: 'toot', trail: 'smoke', bang: 'broccoli' },      // (tommy5: garage.js firstOf)
  chloe: { name: 'THE DREAM', c: ['#e0a530', '#f4f1e8'], joke: 'Woke up and it was still there. So was the lettuce.', horn: 'toot', trail: 'petals', bang: 'lettuce' },
  lewis: { name: 'THE BATMOBILE', c: ['#1b1c1f', '#c8ccd2'], joke: 'He\'s Batman. At night. In a vest.', horn: 'boost', trail: 'flames', bang: 'protein' },      // (lewis5: garage.js firstOf)
  harry: { name: 'GOING TO THE DATE SPOT', c: ['#b3082a', '#ffe3df'], joke: 'Table for two. Booster seat for one.', horn: 'smooch', trail: 'hearts', bang: 'hearts' },
  aidan: { name: 'THE BARREL', c: ['#9c5a26', '#0d0b0c'], joke: 'Just the one lap.', horn: 'burp', trail: 'froth', bang: 'pints' },
  noah: { name: 'THE WRECKING BALL', c: ['#3b3f47', '#f2a900'], joke: 'Came in for a quick look. Left through the kitchen.', horn: 'reverse', trail: 'dust', bang: 'bricks' },
  oliver: { name: 'THE SECURITY BUGGY', c: ['#ffe21a', '#1a3f9e'], joke: 'Seen you on camera four. Posted it.', horn: 'reverse', trail: 'likes', bang: 'flash' },      // (oliver4: garage.js firstOf)
  dylan: { name: 'CHAMPAGNE SUPERNIBLET', c: ['#17171a', '#d9b25a'], joke: 'Anyway, here\'s Dylan.', horn: 'riff', trail: 'notes', bang: 'rubbish' },      // (dylan2: garage.js firstOf)
  connor: { name: 'THE ROUND', c: ['#0f6b3f', '#f5f0dc'], joke: 'Just the one. Then just the one more.', horn: 'fiddle', trail: 'clover', bang: 'stout' },
  ethan: { name: 'THE CAN', c: ['#05070c', '#1a3fa8'], joke: 'Do not shake before driving.', horn: 'psst', trail: 'fizz', bang: 'fizz' },
  ian: { name: 'THE BOAT', c: ['#0f4fae', '#b5682a'], joke: 'Never been on the lake. Never been off the drive.', horn: 'ship', trail: 'bubbles', bang: 'fish' },
  alfie: { name: 'THE BOY RACER', c: ['#034694', '#f5f6f8'], joke: 'The celery\'s the aerial. Don\'t ask.', horn: 'airhorn', trail: 'confetti', bang: 'fireworks' },
  aidanw: { name: 'THE MOBILITY SCOOTER', c: ['#b71c1c', '#c8ccd2'], joke: 'The knee\'s fine. The knee\'s not fine.', horn: 'bell', trail: 'sparks', bang: 'crutches' },
  ben: { name: 'THE HAIR TRANSPLANT', c: ['#e3a983', '#54331f'], joke: 'Four thousand grafts. Nought to sixty.', horn: 'snip', trail: 'hair', bang: 'wigs' },
  joe: { name: 'THE WORM', c: ['#f7a9b4', '#a8364f'], joke: 'Best in Ireland. Won\'t go in the garage.', horn: 'squelch', trail: 'slime', bang: 'worms' },
};
const FALL = { name: 'THE HIRE CAR', c: ['#9aa3ad', '#40464d'], joke: 'Excess applies.', horn: 'toot', trail: 'smoke', bang: 'fireworks' };
export const carOf = (id) => CARS[id] || FALL;

// where the boost is: [x, z, big]. The big ones (a can of MONSTER: all of it) half way and in the corners; the small ones (chips: 12) on the lines people drive. The real thing's own spots
const four = (x, z, big) => [[x, z, big], [-x, z, big], [x, -z, big], [-x, -z, big]];
export const PADS = [[35.84, 0, 1], [-35.84, 0, 1], ...four(30.72, 40.96, 1), [0, 42.4, 0], [0, -42.4, 0], ...four(17.92, 41.84, 0), ...four(9.4, 33.08, 0), [0, 28.16, 0], [0, -28.16, 0], ...four(35.84, 24.84, 0), ...four(17.88, 23, 0), ...four(20.48, 10.36, 0), [0, 10.24, 0], [0, -10.24, 0], [10.24, 0, 0], [-10.24, 0, 0]];

// where a kick-off starts from, for side 1 (side 0 the other way round): x, z, and they all face the ball. The first's nearest and goes for it
export const STARTS = [[-20.48, 25.6], [20.48, 25.6], [-2.56, 38.4], [2.56, 38.4], [0, 46.08]];
// HEAT SEEKER's: a row in front of each goal, ten metres apart, facing up the pitch (the owner, 2026-12-29: "in a row like the actual game"). The ball's in one side's half, off to one side, and pops up at them on GO (its place, how fast)
export const ROW = { gap: 10, z: 46.2, ball: [10, 22.2], pop: [6.5, 0.65] };
export const BACKS = [[23.04, 46.08], [26.88, 46.08], [-23.04, 46.08], [-26.88, 46.08]];      // (back from being a write-off)

// bots. think: how often they look (s); err: how far out their aim is (m); wait: how late they see a change (s); boost: how much of it they use on purpose, 0 to 1; air: how high they'll go for it (m);
// turn: how hard they steer; flip: how often they flip into it; wits: how well they share out who goes and who stays
export const LEVELS = [
  { name: 'LEARNER', think: 0.34, err: 1.5, wait: 0.3, boost: 0.25, air: 1.6, top: 0.74, flip: 0.1, wits: 0.25, lead: 0.2 },
  { name: 'SUNDAY DRIVER', think: 0.22, err: 0.85, wait: 0.18, boost: 0.55, air: 2.6, top: 0.86, flip: 0.35, wits: 0.6, lead: 0.6 },
  { name: 'BOY RACER', think: 0.13, err: 0.45, wait: 0.08, boost: 0.8, air: 3.6, sky: 6, top: 0.95, flip: 0.65, wits: 0.85, lead: 0.9 },
  { name: 'NO LICENCE', think: 0.08, err: 0.2, wait: 0, boost: 1, air: 5.5, sky: 11, top: 1, flip: 0.9, wits: 1, lead: 1 },
];
export const OPTS = { mins: 5, level: 1, gold: true, goalT: 5 };      // (goalT: how long a goal's cheered and shown again, s)
export const POINTS = { goal: 100, assist: 50, save: 50, shot: 20, touch: 2, demo: 25 };

// how tight it turns, one over the radius (m): tight when it's slow, wide when it's quick
export const bend = (v) => (v < 5 ? 0.69 - 0.0584 * v : v < 10 ? 0.561 - 0.0326 * v : v < 15 ? 0.43 - 0.0195 * v : v < 17.5 ? 0.3025 - 0.011 * v : 0.18 - 0.004 * v);
