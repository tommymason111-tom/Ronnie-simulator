// Who stands how in the loading screens: name -> [who, pose] (see cast.mjs)
const burger = { L: { hand: 'grip', from: 1, dy: 0.34, up: 0.0, reach: [0.5, 0.64, 0.6, 0.46] }, R: { hand: 'grip', from: -1, dy: 0.34, reach: [0.5, 0.64, 0.6, 0.46] } };
export const POSES = {
  ronnie_burger: ['ronnie', { yaw: 14, stance: 'R', look: [0.45, 0.1], tilt: 3, hold: [['burger', 0.1, 0.36, 1.25]], ...burger }],
  tommy_pint: ['tommy', { yaw: -14, stance: 'L', look: [-0.5, -0.1], tilt: -3, mouth: 'grin', hold: [['pint', -0.42, 0.44, 1]], R: { hand: 'grip', from: -1, dy: 0.32 }, L: { hand: 'rest', to: [0.2, 0.93] } }],
  lewis_wave: ['lewis', { yaw: 6, stance: 'L', sway: -0.02, mouth: 'grin', L: { hand: 'wave', to: [0.62, -0.28], bend: 1, turn: 0.12 }, R: { hand: 'pocket', to: [0.2, 0.86], turn: 0.3 } }],
  connor_pint: ['connor', { yaw: 14, stance: 'R', look: [0.45, 0], tilt: 3, mouth: 'grin', hold: [['pint', 0.3, 0.44, 1.04]], L: { hand: 'grip', from: 1, dy: 0.32 }, R: { hand: 'rest', to: [0.2, 0.93] } }],
  ethan_burger: ['ethan', { yaw: -14, stance: 'L', look: [-0.45, 0.1], tilt: -3, hold: [['burger', -0.1, 0.36, 1.25]], ...burger }],
  chloe_wave: ['chloe', { yaw: -6, stance: 'R', sway: 0.02, tilt: 4, R: { hand: 'wave', to: [0.62, -0.26], bend: 1, turn: 0.12 }, L: { hand: 'rest', to: [0.16, 0.95] } }],
  lewis_tea: ['lewis', { yaw: 12, stance: 'R', look: [0.5, 0], tilt: 2, mouth: 'grin', hold: [['mug', 0.28, 0.36, 1.45]], L: { hand: 'grip', from: 1, dy: 0.3, reach: [0.42, 0.5, 0.46, 0.36] }, R: { hand: 'pocket', to: [0.2, 0.86], turn: 0.3 } }],
  ian_rod: ['ian', { yaw: -10, stance: 'L', look: [-0.45, 0], tilt: -3, mouth: 'grin', hold: [['rod', 2.35, 0.3, 1]], L: { hand: 'grip', from: -1, dy: 0.1, bend: -1, reach: [0.6, 0.7, 0.66, 0.55] }, R: { hand: 'rest', to: [0.3, 0.9] } }],
  aidan_trolley: ['aidan', { uniform: 1, yaw: 14, stance: 'R', look: [0.45, 0], tilt: 2, hold: [['grip', 2.45, 0.42, 1.1]], L: { hand: 'grip', from: -1, dy: 0.05, bend: -1, reach: [0.6, 0.7, 0.66, 0.55] }, R: { hand: 'rest', to: [0.24, 0.92] } }],
  oliver_wave: ['oliver', { uniform: 1, yaw: -6, stance: 'L', sway: 0.02, mouth: 'grin', tilt: -3, R: { hand: 'wave', to: [0.66, -0.24], bend: 1, turn: 0.12 }, L: { hand: 'rest', to: [0.26, 0.92] } }],
  ronnie_date: ['ronnie', { yaw: 14, stance: 'R', look: [0.55, 0], tilt: 3, hold: [['roses', 1.95, 0.42, 1.12], ['bow', 0, -0.17, 1]], L: { hand: 'grip', from: -1, dy: 0.1, bend: -1, reach: [0.6, 0.7, 0.66, 0.55] }, R: { hand: 'rest', to: [0.24, 0.93] } }],
  joe_burger: ['joe', { yaw: -14, stance: 'L', look: [-0.45, 0.1], tilt: -3, hold: [['burger', -0.1, 0.36, 1.25]], ...burger }],
  chloe_date: ['chloe', { yaw: -14, stance: 'L', look: [-0.5, 0], tilt: -4, hold: [['clutch', 0.15, 0.62, 1]], L: { hand: 'grip', from: 1, dy: 0.28, reach: [0.42, 0.5, 0.46, 0.36] }, R: { hand: 'rest', to: [0.2, 0.94] } }],
};

// What each of them does while you wait: name -> { frames: [changes to the pose...], seq: [[frame, ms]...], blink: ms between
// blinks }. Frame 0 is always the pose itself. (Only the part of the picture that changes is kept for each frame.)
const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const ups = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(ease(i / n)));      // (from the pose, t = 0, to the far end, t = 1)
const there = (n, step, rest, held) => [[0, rest], ...Array.from({ length: n - 1 }, (_, i) => [i + 1, step]), [n, held], ...Array.from({ length: n - 1 }, (_, i) => [n - 1 - i, step])];
const wave = (s, x, y) => { const f = [0, 0.5, 1, -0.5, -1]; return { frames: f.map(k => ({ [s]: { hand: 'wave', to: [x + 0.075 * k, y + 0.02 * Math.abs(k)], bend: 1, turn: 0.12 + 0.3 * k } })), seq: [[0, 900], ...[0, 1, 2].flatMap(() => [[1, 80], [2, 110], [1, 80], [0, 70], [3, 80], [4, 110], [3, 80], [0, 70]])] }; };
const sip = (n, hold, step, rest, held) => ({ frames: ups(n, hold), seq: there(n, step, rest, held) });
// (what's held going up to the mouth: past the middle, the elbows low and the hands in front of the face)
const up = (n, arms, at) => ups(n, (t) => ({ hold: [at(t)], ...(t > 0.3 ? { front: 1, ...Object.fromEntries(Object.entries(arms).map(([s, a]) => [s, { ...a, elbow: [lerp(0.62, 0.36, t), 0.86] }])) } : {}) }));
const hello = (s) => { const f = [[0, 0], [0.42, 0.72, 'rest', 0], [0.6, 0.38, 'rest', -0.1], [0.62, -0.02, 'wave', 0.1], [0.68, -0.14, 'wave', 0.42], [0.55, -0.16, 'wave', -0.2]]; return { frames: f.map(([x, y, hand, turn]) => hand ? { [s]: { hand, to: [x, y], bend: 1, turn } } : {}), seq: [[0, 2600], [1, 80], [2, 80], [3, 80], ...[0, 1, 2].flatMap(() => [[4, 130], [3, 80], [5, 130], [3, 80]]), [2, 80], [1, 80]] }; };
const eat = (n, arms, at, step, rest, held) => ({ frames: up(n, arms, at), seq: there(n, step, rest, held) });
const P = (n) => POSES[n][1], both = (n) => ({ L: P(n).L, R: P(n).R });
export const LIFE = {
  ronnie_burger: { ...eat(5, both('ronnie_burger'), t => ['burger', lerp(0.1, 0.05, t), lerp(0.36, -0.2, t), 1.25], 75, 2100, 800), blink: 3700 },
  tommy_pint: { ...eat(6, { R: P('tommy_pint').R }, t => ['pint', lerp(-0.42, -0.1, t), lerp(0.44, -0.16, t), 1], 80, 2700, 1000), blink: 4300 },
  lewis_wave: { ...wave('L', 0.62, -0.28), blink: 4100 },
  connor_pint: { ...eat(6, { L: P('connor_pint').L }, t => ['pint', lerp(0.3, 0.1, t), lerp(0.44, -0.16, t), 1.04], 80, 3100, 1100), blink: 4600 },
  ethan_burger: { ...eat(5, both('ethan_burger'), t => ['burger', lerp(-0.1, -0.05, t), lerp(0.36, -0.2, t), 1.25], 75, 2500, 700), blink: 3500 },
  joe_burger: { ...eat(5, both('joe_burger'), t => ['burger', lerp(-0.1, -0.05, t), lerp(0.36, -0.2, t), 1.25], 75, 2300, 750), blink: 4000 },
  chloe_wave: { ...wave('R', 0.62, -0.26), blink: 3600 },
  lewis_tea: { ...eat(5, { L: P('lewis_tea').L }, t => ['mug', lerp(0.28, 0.1, t), lerp(0.36, -0.14, t), 1.45], 85, 3000, 1100), blink: 4100 },
  ian_rod: { ...hello('R'), blink: 3900 },
  aidan_trolley: { ...hello('R'), blink: 4400 },
  oliver_wave: { ...wave('R', 0.66, -0.24), blink: 3800 },
  ronnie_date: { ...sip(4, t => ({ hold: [['roses', lerp(1.95, 2.0, t), lerp(0.42, 0.2, t), 1.12], ['bow', 0, -0.17, 1]] }), 85, 2200, 1300), blink: 3700 },
  chloe_date: { ...sip(4, t => ({ tilt: lerp(-4, 5, t) }), 90, 1700, 1500), blink: 0 },
};
