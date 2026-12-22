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
  oliver_wave: ['oliver', { uniform: 1, yaw: -6, stance: 'L', sway: 0.02, mouth: 'grin', tilt: -3, R: { hand: 'wave', to: [0.66, -0.24], bend: 1, turn: 0.12 }, L: { hand: 'pocket', to: [0.2, 0.86], turn: 0.3 } }],
  ronnie_date: ['ronnie', { yaw: 14, stance: 'R', look: [0.55, 0], tilt: 3, hold: [['roses', 1.95, 0.42, 1.12], ['bow', 0, -0.17, 1]], L: { hand: 'grip', from: -1, dy: 0.1, bend: -1, reach: [0.6, 0.7, 0.66, 0.55] }, R: { hand: 'rest', to: [0.24, 0.93] } }],
  chloe_date: ['chloe', { yaw: -14, stance: 'L', look: [-0.5, 0], tilt: -4, hold: [['clutch', 0.15, 0.62, 1]], L: { hand: 'grip', from: 1, dy: 0.28, reach: [0.42, 0.5, 0.46, 0.36] }, R: { hand: 'rest', to: [0.2, 0.94] } }],
};
