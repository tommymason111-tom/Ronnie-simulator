// ROCKET LEAGUE: THE MODES AND THE SILLY RULES (docs/salad.md). Plain numbers, no imports: the match (sim.js) reads them, so do the garage (hud.js) and a room (index.js).
// The owner, 2026-12-27: "a few modes ... normal mode, heat seaker and power up mode" and "a custom game with silly match rules make there be lots of options".
//   RULES   one line each: key, what it's called, what you can pick [value, name] (the first is as normal), what it says about it
//   play({ mode, rules })   what the match goes by, all of it filled in and safe: play().ball, .bounce ...
export const MODES = [
  { id: 'normal', name: 'NORMAL', line: 'Car football. No funny business' },
  { id: 'heat', name: 'HEAT SEEKER', line: 'Touch the ball and it flies itself at their goal, quicker every time. Endless boost' },
  { id: 'power', name: 'POWER-UPS', line: 'Everybody gets a daft one every ten seconds. The top button uses it' },
  { id: 'custom', name: 'SILLY RULES', line: 'Your game, your rules, all of them bad' },
];
export const RULES = [
  { k: 'ball', name: 'BALL', of: [[1, 'NORMAL'], [0.6, 'TINY'], [1.6, 'BIG'], [2.6, 'MASSIVE']], line: 'How big the ball is' },
  { k: 'grow', name: 'GROWING BALL', of: [[0, 'NO'], [1, 'YES']], line: 'It gets bigger every second till somebody scores' },
  { k: 'bounce', name: 'BOUNCE', of: [[0.6, 'NORMAL'], [0, 'NONE'], [0.85, 'BOUNCY'], [1.02, 'MENTAL']], line: 'How much the ball bounces' },
  { k: 'air', name: 'BALL WEIGHT', of: [[1, 'NORMAL'], [0.3, 'BALLOON'], [2.2, 'CONKER']], line: 'How quickly the ball comes down' },
  { k: 'kick', name: 'HITS', of: [[1, 'NORMAL'], [0.5, 'SOFT'], [2, 'HARD'], [3.2, 'CANNON']], line: 'How hard a car hits it' },
  { k: 'top', name: 'BALL SPEED', of: [[60, 'NORMAL'], [18, 'SLOW'], [90, 'SILLY']], line: 'The fastest the ball can go' },
  { k: 'grav', name: 'GRAVITY', of: [[1, 'NORMAL'], [0.35, 'THE MOON'], [0.6, 'LOW'], [2, 'HEAVY']], line: 'For the cars and the ball' },
  { k: 'speed', name: 'CARS', of: [[1, 'NORMAL'], [0.7, 'SUNDAY DRIVERS'], [1.35, 'FAST'], [1.75, 'TOO FAST']], line: 'How fast everybody goes' },
  { k: 'boost', name: 'BOOST', of: [[1, 'NORMAL'], [2, 'ENDLESS'], [0, 'NONE']], line: 'What\'s in the tank' },
  { k: 'push', name: 'BOOST POWER', of: [[1, 'NORMAL'], [1.7, 'STRONG'], [3, 'ROCKET']], line: 'How hard the boost pushes' },
  { k: 'jump', name: 'JUMPS', of: [[1, 'NORMAL'], [2, 'ENDLESS'], [0, 'NONE']], line: 'Endless: keep pressing, keep going up' },
  { k: 'grip', name: 'FLOOR', of: [[1, 'GRASS'], [0.12, 'BUTTER']], line: 'Butter: nobody can turn' },
  { k: 'steer', name: 'STEERING', of: [[1, 'NORMAL'], [-1, 'BACKWARDS']], line: 'Left is right. Bots cope' },
  { k: 'wreck', name: 'WRITE-OFFS', of: [[1, 'NORMAL'], [2, 'ANY TOUCH'], [3, 'MATES TOO'], [0, 'OFF']], line: 'What it takes to scrap somebody' },
  { k: 'back', name: 'BACK AFTER', of: [[3, '3 SECS'], [1, '1 SEC'], [8, '8 SECS']], line: 'How long a write-off\'s gone for' },
  { k: 'shunt', name: 'BUMPS', of: [[1, 'NORMAL'], [2.5, 'BUMPER CARS'], [0, 'NONE']], line: 'How far you\'re sent when you\'re hit' },
  { k: 'magnet', name: 'THE BALL', of: [[0, 'NORMAL'], [1, 'LIKES YOU'], [-1, 'HATES YOU']], line: 'It comes to the nearest car, or runs from it' },
  { k: 'quake', name: 'EARTHQUAKES', of: [[0, 'NO'], [1, 'YES']], line: 'Everything jumps every twelve seconds' },
  { k: 'wind', name: 'SEA BREEZE', of: [[0, 'NO'], [1, 'YES']], line: 'The wind off the estuary pushes the ball about' },
  { k: 'far', name: 'LONG SHOTS', of: [[1, 'ONE GOAL'], [2, 'COUNT DOUBLE'], [3, 'COUNT TRIPLE']], line: 'Hit from your own half' },
  { k: 'first', name: 'FIRST TO', of: [[0, 'NO LIMIT'], [1, '1'], [3, '3'], [5, '5'], [10, '10']], line: 'The game ends there' },
  { k: 'lots', name: 'POWER-UPS', of: [[0, 'NO'], [1, 'YES']], line: 'And those as well' },
];
const BY = Object.fromEntries(RULES.map(r => [r.k, r]));
export const NORMAL = Object.freeze(Object.fromEntries(RULES.map(r => [r.k, r.of[0][0]])));
// what somebody's picked, made safe: { k: which one of its list }, only the ones that aren't as normal
export const clean = (o) => { const R = {}; if (o && typeof o === 'object') for (const r of RULES) { const i = +o[r.k]; if (Number.isInteger(i) && i > 0 && i < r.of.length) R[r.k] = i; } return R; };
export const mode = (id) => (MODES.some(m => m.id === id) ? id : 'normal');
export function play(o = {}) {
  const P = { ...NORMAL, heat: false, power: false }, id = mode(o.mode); if (id === 'custom') { const R = clean(o.rules); for (const k in R) P[k] = BY[k].of[R[k]][0]; } if (id === 'heat') { P.heat = true; P.boost = 2; } if (id === 'power' || P.lots) P.power = true; return P;
}
// a few to start from, and a throw of the dice (r: a number from 0 to 1, each time it's asked)
export const READY = [
  ['BEACH BALL', { ball: 3, air: 1, bounce: 2 }], ['MOON GOLF', { ball: 1, grav: 1, kick: 2 }], ['DODGEMS', { wreck: 1, back: 1, shunt: 1, boost: 1 }], ['BUTTER', { grip: 1, speed: 2, magnet: 1 }], ['CHAOS', { grav: 2, speed: 3, boost: 1, jump: 1, quake: 1, bounce: 3, grow: 1, lots: 1 }],
];
export const dice = (r) => { const R = {}, L = RULES.filter(q => q.k !== 'first'); for (let i = 0; i < 6; i++) { const q = L[Math.floor(r() * L.length)]; R[q.k] = 1 + Math.floor(r() * (q.of.length - 1)); } if (R.wreck === 3 && R.speed === 1) delete R.speed; return R; };
