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
  // the Cage (Kick About): their own clothes, a bib over them (football.mjs)
  ronnie_pie: ['ronnie', { yaw: 14, stance: 'R', look: [0.45, 0.1], tilt: 3, bib: { c: 'orange', n: 9 }, hold: [['pie', 0.1, 0.36, 1.25]], ...burger }],
  tommy_ball: ['tommy', { yaw: -10, look: [0.1, 0.75], tilt: 2, mouth: 'grin', bib: { c: 'blue', n: 7 }, legs: { L: { x: 0.05, y: 0.3, z: 0.3, p: 0.5 } }, L: { hand: 'rest', to: [0.5, 0.74], bend: 1 }, R: { hand: 'rest', to: [0.5, 0.74], bend: 1 } }],
  ben_goal: ['ben', { yaw: 0, look: [-0.2, 0.2], mouth: 'grin', bib: { c: 'orange', n: 1 }, legs: { L: { x: 0.12 }, R: { x: 0.12 } }, L: { hand: 'wave', to: [0.72, 0.34], elbow: [0.75, 0.72], glove: '#c9f03a' }, R: { hand: 'wave', to: [0.72, 0.34], elbow: [0.75, 0.72], glove: '#c9f03a' } }],
  dylan_ball: ['dylan', { yaw: 10, stance: 'R', look: [0.4, 0], tilt: 3, mouth: 'grin', bib: { c: 'orange', n: 10 }, ball: [0.22, 0.12, 14], legs: { L: { x: 0.12, y: 0.215, z: 0.2, p: 0.1 } }, L: { hand: 'fist', to: [0.12, 0.6], bend: 1 }, R: { hand: 'rest', to: [0.24, 0.93] } }],
  harry_phone: ['harry', { rot: 5.5, yaw: 10, sway: 0.03, look: [-0.1, 0.8], tilt: 5, mouth: 'grin', bib: { c: 'blue' }, legs: { L: { x: -0.06 }, R: { x: -0.36, z: 0.1, y: 0.02, p: -0.5 } }, hold: [['phone', 0.1, 0.3, 1.1]], L: { hand: 'grip', from: 1, dy: 0.28, reach: [0.5, 0.6, 0.56, 0.44] }, R: { hand: 'pocket', to: [0.2, 0.86], turn: 0.3 } }],
  aidanw_tea: ['aidanw', { yaw: -12, stance: 'L', look: [-0.45, 0], tilt: -3, hold: [['mug', -0.24, 0.36, 1.45]], R: { hand: 'grip', from: -1, dy: 0.3, reach: [0.42, 0.5, 0.46, 0.36] }, L: { hand: 'rest', to: [0.2, 0.93] } }],
  // Lewis's cabin, of an evening: sat on his chairs (lewisplace.mjs), and Harry at the oche
  lewis_can: ['lewis', { yaw: -24, elev: 14, tilt: 3, mouth: 'grin', look: [-0.45, 0], sit: { h: 0.42, z: 0.4, out: 0.06, k: 0.3, L: { out: 0.12 } }, hold: [['can', -0.35, 0.32, 1.35]], R: { hand: 'grip', from: -1, dy: 0.3 }, L: { hand: 'rest', to: [0.56, 0.42], bend: 1, turn: 0.5 } }],
  ethan_pizza: ['ethan', { yaw: -18, elev: 14, look: [-0.4, 0.1], tilt: -3, sit: { h: 0.44, z: 0.42, out: 0.1, k: 0.4 }, hold: [['slice', 0.05, 0.2, 1.5]], L: { hand: 'grip', from: 1, dy: 0.3 }, R: { hand: 'rest', to: [0.36, 0.76], bend: 1 } }],
  oliver_sat: ['oliver', { yaw: 20, elev: 14, tilt: 3, mouth: 'grin', sit: { h: 0.44, z: 0.4, out: 0.06 }, look: [0, 0.8], hold: [['phone', 0.1, 0.4, 1.1]], R: { hand: 'grip', from: -1, dy: 0.3 }, L: { hand: 'rest', to: [0.3, 0.8], bend: 1 } }],
  harry_dart: ['harry', { yaw: -38, stance: 'R', look: [-0.7, 0], tilt: -3, hold: [['dart', -2.3, -0.18, 1.05]], R: { hand: 'grip', from: 1, dy: 0.2, reach: [0.5, 0.42, 0.36, 0.3] }, L: { hand: 'rest', to: [0.2, 0.93] } }],
  // and out on his lawn: the barbecue (Ian's), the queue for it, a bat and a ball, a lolly
  ian_tongs: ['ian', { yaw: 14, stance: 'R', look: [0.3, 0.5], tilt: 3, mouth: 'grin', hold: [['tongs', 1.95, 0.4, 1]], L: { hand: 'grip', from: -1, dy: 0.1, bend: -1, reach: [0.6, 0.7, 0.66, 0.55] }, R: { hand: 'rest', to: [0.24, 0.9] } }],
  ronnie_plate: ['ronnie', { yaw: -14, stance: 'L', look: [-0.6, 0.15], tilt: -3, hold: [['plate', 0.1, 0.4, 1.75]], L: { hand: 'grip', from: 1, dy: 0.24, reach: [0.3, 0.42, 0.4, 0.3] }, R: { hand: 'grip', from: -1, dy: 0.24, reach: [0.3, 0.42, 0.4, 0.3] } }],
  lewis_bat: ['lewis', { yaw: 12, stance: 'R', look: [0.55, 0.1], tilt: 3, mouth: 'grin', hold: [['bat', 1.5, 0.5, 1.35]], L: { hand: 'grip', from: -1, dy: 0.12, bend: 1 }, R: { hand: 'pocket', to: [0.2, 0.86], turn: 0.3 } }],
  chloe_lolly: ['chloe', { yaw: -10, stance: 'R', look: [-0.35, 0], tilt: 4, hold: [['lolly', -1.95, 0.36, 1.35]], R: { hand: 'grip', from: 1, dy: 0.1, bend: -1, reach: [0.6, 0.7, 0.66, 0.55] }, L: { hand: 'rest', to: [0.16, 0.95] } }],
  // inside the Oysterfleet: Ronnie's elbow on the bar, Dylan behind it pulling a pint, Joe on a bar stool, Connor at the fruit machine, Aidan with his pint
  ronnie_bar: ['ronnie', { yaw: -12, stance: 'R', sway: 0.02, look: [-0.5, 0], tilt: -3, hold: [['pint', -0.46, 0.4, 1.02]], R: { hand: 'grip', from: -1, dy: 0.32 }, L: { hand: 'rest', to: [0.74, 0.5], elbow: [0.42, 0.93], turn: 0.1 } }],
  dylan_bar: ['dylan', { cut: 0.4, yaw: 6, look: [0.1, 0.7], tilt: 3, mouth: 'grin', hold: [['pump', 1.75, -0.34, 1], ['glass', 0.55, 0.34, 1]], L: { hand: 'grip', of: 0, from: 1, dy: 0.1, bend: 1 }, R: { hand: 'grip', of: 1, from: -1, dy: 0.2 } }],
  joe_stool: ['joe', { sit: 0.07, yaw: 8, look: [0.45, 0], tilt: 3, mouth: 'grin', legs: { L: { x: 0.05, y: 0.27, z: 0.36, p: 0.15 }, R: { x: 0.07, y: 0.2, z: 0.4, p: 0.1 } }, hold: [['pint', 0.34, 0.5, 1.02]], L: { hand: 'grip', from: 1, dy: 0.32 }, R: { hand: 'rest', to: [0.18, 0.78] } }],
  connor_fruity: ['connor', { yaw: 14, stance: 'L', look: [0.6, 0.5], tilt: 5, mouth: 'grin', hold: [['pint', -0.5, 0.5, 1.04]], R: { hand: 'grip', from: -1, dy: 0.32 }, L: { hand: 'point', to: [0.92, 0.42], bend: 1 } }],
  aidan_pint: ['aidan', { yaw: -12, stance: 'L', look: [-0.45, 0], tilt: -3, mouth: 'grin', hold: [['pint', -0.36, 0.44, 1.02]], R: { hand: 'grip', from: -1, dy: 0.32 }, L: { hand: 'pocket', to: [0.2, 0.86], turn: 0.3 } }],
  // its beer garden: Ethan, Ben and Oliver sat at the picnic tables, Harry with a round, Tommy's elbow on a barrel
  ethan_table: ['ethan', { sit: 0.3, yaw: 12, look: [0.5, 0], tilt: 3, mouth: 'grin', legs: { L: { x: 0.06, z: 0.42 }, R: { x: 0.06, z: 0.42 } }, hold: [['pint', -0.55, 0.42, 1.02]], R: { hand: 'grip', from: -1, dy: 0.32 }, L: { hand: 'rest', to: [0.26, 0.66], elbow: [0.75, 0.8] } }],
  ben_table: ['ben', { sit: 0.3, yaw: -12, look: [-0.5, 0], tilt: -4, mouth: 'grin', legs: { L: { x: 0.06, z: 0.42 }, R: { x: 0.06, z: 0.42 } }, hold: [['pint', 0.6, 0.42, 1.02]], L: { hand: 'grip', from: 1, dy: 0.32 }, R: { hand: 'rest', to: [0.26, 0.66], elbow: [0.75, 0.8] } }],
  harry_round: ['harry', { yaw: -8, stance: 'R', look: [-0.35, 0.1], tilt: -2, mouth: 'grin', hold: [['pint', -1.5, 0.78, 1.02], ['pint', 1.5, 0.78, 1.02]], R: { hand: 'grip', of: 0, from: -1, dy: 0.32 }, L: { hand: 'grip', of: 1, from: 1, dy: 0.32 } }],
  tommy_barrel: ['tommy', { yaw: -10, stance: 'R', sway: 0.02, look: [-0.3, 0], tilt: -3, mouth: 'grin', R: { hand: 'wave', to: [0.62, -0.26], bend: 1, turn: 0.12 }, L: { hand: 'rest', to: [0.7, 0.52], elbow: [0.42, 0.93], turn: 0.1 } }],
  oliver_table: ['oliver', { sit: 0.3, yaw: 12, look: [0.4, 0], tilt: 3, mouth: 'grin', legs: { L: { x: 0.06, z: 0.42 }, R: { x: 0.06, z: 0.42 } }, hold: [['pint', -0.5, 0.42, 1.02]], R: { hand: 'grip', from: -1, dy: 0.32 }, L: { hand: 'rest', to: [0.26, 0.66], elbow: [0.75, 0.8] } }],
  // Lidl's Middle Aisle: nobody came in for any of this (shopping.mjs)
  lewis_paddle: ['lewis', { yaw: -10, stance: 'L', look: [-0.4, 0], tilt: -3, mouth: 'grin', hold: [['paddle', 2.2, 0.3, 1]], L: { hand: 'grip', from: -1, dy: 0.3, elbow: [0.62, 0.8] }, R: { hand: 'pocket' } }],
  ian_weld: ['ian', { front: 1, yaw: 8, stance: 'R', look: [0.35, 0], tilt: 2, mouth: 'grin', hold: [['drill', -1.75, 0.3, 1], ['weldup', 0, -1.18, 1]], R: { hand: 'grip', of: 0, from: -1, dy: 0.3 }, L: { hand: 'rest', to: [0.3, 0.7], elbow: [0.75, 0.75] } }],
  chloe_socks: ['chloe', { yaw: -8, stance: 'R', look: [0.45, 0], tilt: 4, hold: [['socks', 2.3, 0.1, 1]], L: { hand: 'grip', from: 1, dy: 0.1 }, R: { hand: 'pocket' } }],
  aidan_placard: ['aidan', { uniform: 1, yaw: -8, stance: 'L', look: [-0.35, 0.1], tilt: -2, hold: [['placard', -2.35, 0.28, 1]], R: { hand: 'grip', from: -1, dy: 0.2 }, L: { hand: 'rest', to: [0.3, 0.68], elbow: [0.75, 0.75] } }],
  ethan_ring: ['ethan', { front: 1, yaw: 6, stance: 'L', look: [0.2, 0], tilt: 3, mouth: 'grin', hold: [['ring', 0, 0.98, 1], ['snorkel', 0, -0.72, 1]], R: { hand: 'wave', to: [0.62, -0.26], bend: 1, turn: 0.12 }, L: { hand: 'rest', to: [0.5, 0.52], elbow: [0.8, 0.6] } }],
  // the tills: Oliver on till 3 (filming), Ronnie's big shop, Alfie on bags, Aidan W with one pint of milk
  oliver_till: ['oliver', { uniform: 1, cut: 0.4, yaw: -6, look: [0.4, -0.1], tilt: 3, mouth: 'grin', hold: [['loo', -1.1, 0.72, 1], ['phone', 1.55, -0.12, 1.25]], R: { hand: 'grip', of: 0, from: -1, dy: 0.1 }, L: { hand: 'grip', of: 1, from: 1, dy: 0.3 } }],
  ronnie_shop: ['ronnie', { yaw: 14, stance: 'R', look: [0.5, 0], tilt: 3, mouth: 'grin', hold: [['grip', 2.45, 0.62, 1]], L: { hand: 'grip', from: -1, dy: 0.2 }, R: { hand: 'rest', to: [0.3, 0.7], elbow: [0.75, 0.75] } }],
  alfie_bags: ['alfie', { yaw: -10, stance: 'L', look: [-0.45, 0], tilt: -4, mouth: 'grin', hold: [['bag', -1.95, 0.86, 1], ['bag', 1.95, 0.86, 1]], R: { hand: 'grip', of: 0, from: -1, dy: 0 }, L: { hand: 'grip', of: 1, from: 1, dy: 0 } }],
  aidanw_milk: ['aidanw', { yaw: 10, stance: 'R', look: [0.45, -0.1], tilt: 4, hold: [['milk', 0.3, 0.42, 1]], L: { hand: 'grip', from: 1, dy: 0.3 }, R: { hand: 'rest', to: [0.3, 0.7], elbow: [0.75, 0.75] } }],
  // La Grande Portion, their table: Ronnie with his knife and fork ready, Chloe with a glass of red, Noah with what he's really ordered under a cloche, Alfie with the pepper mill
  ronnie_dine: ['ronnie', { yaw: 20, elev: 12, tilt: 3, look: [0.6, 0], sit: { h: 0.47, z: 0.4, out: 0.08, k: 0.4 }, hold: [['fork', 0.62, 0.52, 1.2], ['knife', -0.62, 0.52, 1.2], ['bow', 0, -0.17, 1]], L: { hand: 'grip', of: 0, from: 1, dy: 0.2, elbow: [0.62, 0.82] }, R: { hand: 'grip', of: 1, from: -1, dy: 0.2, elbow: [0.5, 0.86] } }],
  chloe_dine: ['chloe', { yaw: -22, elev: 12, tilt: -3, look: [-0.5, 0], sit: { h: 0.47, z: 0.4, out: 0.03, k: 0.12 }, hold: [['wine', -2.1, 0.3, 1.3]], R: { hand: 'grip', from: 1, dy: 0.22, elbow: [0.45, 0.9] }, L: { hand: 'rest', to: [0.2, 0.72], bend: 1 } }],
  noah_cloche: ['noah', { staff: 'waiter', yaw: 14, stance: 'R', look: [0.8, 0.1], tilt: 2, mouth: 'grin', hold: [['tray', 0.12, 0.66, 1.9], ['cloche', 0.12, 0.14, 1.9]], L: { hand: 'grip', of: 0, from: 1, dy: 0.2, reach: [0.3, 0.4, 0.4, 0.3], elbow: [0.5, 0.86] }, R: { hand: 'grip', of: 1, from: -1, dy: 0.05, elbow: [0.5, 0.86] } }],
  alfie_mill: ['alfie', { staff: 'waiter', yaw: -14, stance: 'L', look: [-0.5, 0.1], tilt: -3, mouth: 'grin', hold: [['mill', -2.0, 0.55, 1.2], ['milltop', -2.0, -0.42, 1.2]], R: { hand: 'grip', of: 0, from: 1, dy: 0.1, elbow: [0.5, 0.85] }, L: { hand: 'grip', of: 1, from: 1, dy: 0.1, elbow: [0.1, 0.95] } }],
  // and its kitchen: Ben with table 6's order, Connor's flamb\u00e9, Lewis with the one salad, Aidan W on the washing up
  ben_order: ['ben', { staff: 'chef', hat: 'toque', yaw: 6, cut: 0.82, look: [0, 0.2], tilt: 3, hold: [['order', 0, 0.3, 1.15]], L: { hand: 'grip', from: 1, dy: -0.1, elbow: [0.6, 0.82], reach: [0.3, 0.36, 0.34, 0.28] }, R: { hand: 'grip', from: -1, dy: -0.1, elbow: [0.6, 0.82], reach: [0.3, 0.36, 0.34, 0.28] } }],
  connor_pan: ['connor', { staff: 'cook', hat: 'skull', cut: 0.82, yaw: -10, look: [-0.65, 0.05], tilt: 5, hold: [['pan', -1.7, -0.02, 1.15]], R: { hand: 'grip', from: 1, dy: 0.05, elbow: [0.45, 0.9] }, L: { hand: 'wave', to: [0.62, -0.2], bend: 1 } }],
  lewis_salad: ['lewis', { staff: 'waiter', yaw: 12, stance: 'R', look: [0.6, 0.15], tilt: -3, hold: [['salad', 0.1, 0.4, 1.75]], L: { hand: 'grip', of: 0, from: 1, dy: 0.2, reach: [0.3, 0.4, 0.4, 0.3], elbow: [0.5, 0.86] }, R: { hand: 'grip', of: 0, from: -1, dy: 0.2, reach: [0.3, 0.4, 0.4, 0.3], elbow: [0.5, 0.86] } }],
  aidanw_wash: ['aidanw', { staff: 'cook', cut: 0.82, yaw: -8, look: [-0.1, 0.6], tilt: -3, hold: [['dish', 0.1, 0.3, 1.3], ['brush', -0.35, 0.2, 1.2]], L: { hand: 'grip', of: 0, from: 1, dy: 0.1, glove: '#f2c21a', reach: [0.3, 0.4, 0.4, 0.3] }, R: { hand: 'grip', of: 1, from: -1, dy: 0.1, glove: '#f2c21a' } }],
  // the Cage's touchline: a manager who's far too keen, and what he's got to work with
  ian_boss: ['ian', { yaw: -16, stance: 'L', look: [-0.6, -0.5], tilt: -5, mouth: 'open', hold: [['clipb', 1.12, 0.62, 1], ['whistle', 0, 0.3, 1]], L: { hand: 'grip', of: 0, from: 1, dy: 0.1, reach: [0.5, 0.6, 0.56, 0.44] }, R: { hand: 'point', to: [0.72, -0.56], bend: 1 } }],
  lewis_sub: ['lewis', { yaw: -14, elev: 14, tilt: -6, mouth: 'smirk', look: [-0.8, 0], bib: { c: 'blue', n: 5 }, sit: { h: 0.44, z: 0.4, out: 0.06, k: 0.4 }, R: { hand: 'fist', to: [0.4, -0.34], elbow: [0.94, 0.12] }, L: { hand: 'rest', to: [0.3, 0.8], bend: 1 } }],
  oliver_sub: ['oliver', { yaw: -14, elev: 14, tilt: -13, blink: 1, bib: { c: 'blue', n: 12 }, sit: { h: 0.44, z: 0.46, out: 0.02, k: 0.3 }, L: { hand: 'rest', to: [0.12, 0.74], bend: 1 }, R: { hand: 'rest', to: [0.12, 0.76], bend: 1 } }],
  connor_orange: ['connor', { yaw: 12, stance: 'R', look: [0.55, 0], tilt: 3, mouth: 'grin', bib: { c: 'blue', n: 8 }, hold: [['wedge', 0.5, 0.26, 1.3]], L: { hand: 'grip', from: 1, dy: 0.26, reach: [0.4, 0.5, 0.46, 0.36] }, R: { hand: 'fist', to: [0.14, 0.6], bend: 1 } }],
  joe_flag: ['joe', { yaw: 12, stance: 'R', look: [0.5, -0.9], tilt: 4, mouth: 'open', bib: { c: 'blue', n: 3 }, lean: 9, hold: [['cflag', 1.75, 0.16, 1]], L: { hand: 'grip', from: -1, dy: 0.1, bend: -1, reach: [0.6, 0.7, 0.66, 0.55] }, R: { hand: 'fist', to: [0.16, 0.62], bend: 1 } }],
  // and its gates: everybody late, with everything
  chloe_board: ['chloe', { yaw: 12, stance: 'L', look: [0.6, 0], tilt: 3, mouth: 'open', R: { hand: 'point', to: [0.9, -0.2], bend: 1 }, L: { hand: 'fist', to: [0.12, 0.6], bend: 1 } }],
  ethan_spin: ['ethan', { yaw: 8, stance: 'R', look: [0.55, -0.7], tilt: 3, mouth: 'grin', bib: { c: 'blue', n: 6 }, L: { hand: 'point', to: [0.5, -0.36], elbow: [0.92, 0.34] }, R: { hand: 'rest', to: [0.24, 0.92] } }],
  alfie_kit: ['alfie', { yaw: 10, stance: 'R', look: [0.45, 0], tilt: 4, mouth: 'open', bib: { c: 'orange', n: 2 }, hold: [['holdall', -2.05, 0.86, 1], ['holdall2', 2.05, 0.86, 1]], R: { hand: 'grip', of: 0, from: -1, dy: 0 }, L: { hand: 'grip', of: 1, from: 1, dy: 0 } }],
  aidan_boot: ['aidan', { yaw: -12, elev: 14, tilt: -4, look: [-0.2, 0.7], mouth: 'flat', bib: { c: 'orange', n: 11 }, sit: { h: 0.44, z: 0.42, out: 0.06, k: 0.4 }, hold: [['boot', -2.35, 0.3, 1]], R: { hand: 'grip', from: 1, dy: 0, bend: 1, reach: [0.5, 0.6, 0.56, 0.44] }, L: { hand: 'rest', to: [0.3, 0.78], bend: 1 } }],
  dylan_knee: ['dylan', { yaw: -10, stance: 'L', look: [-0.4, 0], tilt: -3, mouth: 'grin', bib: { c: 'blue', n: 10 }, hold: [['knee', -0.5, 2.05, 1]], R: { hand: 'wave', to: [0.6, -0.2], bend: 1, turn: 0.12 }, L: { hand: 'fist', to: [0.12, 0.6], bend: 1 } }],
};

// What each of them does while you wait: name -> { frames: [changes to the pose...], seq: [[frame, ms]...], blink: ms between
// blinks }. Frame 0 is always the pose itself. (Only the part of the picture that changes is kept for each frame.)
const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const ups = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(ease(i / n)));      // (from the pose, t = 0, to the far end, t = 1)
const there = (n, step, rest, held) => [[0, rest], ...Array.from({ length: n - 1 }, (_, i) => [i + 1, step]), [n, held], ...Array.from({ length: n - 1 }, (_, i) => [n - 1 - i, step])];
const wave = (s, x, y) => { const f = [0, 0.5, 1, -0.5, -1]; return { frames: f.map(k => ({ [s]: { hand: 'wave', to: [x + 0.075 * k, y + 0.02 * Math.abs(k)], bend: 1, turn: 0.12 + 0.3 * k } })), seq: [[0, 900], ...[0, 1, 2].flatMap(() => [[1, 80], [2, 110], [1, 80], [0, 70], [3, 80], [4, 110], [3, 80], [0, 70]])] }; };
const sip = (n, hold, step, rest, held) => ({ frames: ups(n, hold), seq: there(n, step, rest, held) });
const till = (ms, o) => ({ ...o, seq: [...o.seq, [0, ms - o.seq.reduce((a, q) => a + q[1], 0)]] });      // (and then wait, so that everybody at one table keeps the same time)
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
  ronnie_pie: { ...eat(5, both('ronnie_pie'), t => ['pie', lerp(0.1, 0.05, t), lerp(0.36, -0.2, t), 1.25], 75, 1900, 800), blink: 3700 },
  // (keepy-uppies, foot to foot: the ball itself is js/loadscene/cage.js's, on the same clock: KEEPY)
  tommy_ball: { frames: [{}, { legs: { L: { x: 0.03, y: 0.12, z: 0.18, p: 0.2 } } }, { legs: {} }, { legs: { R: { x: 0.03, y: 0.12, z: 0.18, p: 0.2 } } }, { legs: { R: { x: 0.05, y: 0.3, z: 0.3, p: 0.5 } } }], seq: [[0, 90], [1, 90], [2, 440], [3, 90], [4, 180], [3, 90], [2, 440], [1, 90], [0, 90]], blink: 0 },
  ben_goal: { frames: [{}, ...[[0.5, 0.4, 0.72, 0.8], [0.27, 0.42, 0.66, 0.86], [0.075, 0.4, 0.62, 0.88]].map(([x, y, ex, ey]) => { const a = { hand: 'wave', to: [x, y], elbow: [ex, ey], glove: '#c9f03a', turn: -0.9 * (1 - x / 0.72) }; return { L: a, R: a }; })], seq: [[0, 1700], [1, 70], [2, 60], [3, 110], [2, 80], [3, 110], [2, 80], [3, 110], [2, 60], [1, 70]], blink: 3900 },
  dylan_ball: { ...hello('R'), blink: 4200 },
  harry_phone: { ...sip(4, t => ({ tilt: lerp(5, -3, t), look: [lerp(-0.1, -0.5, t), lerp(0.8, -0.1, t)] }), 80, 2400, 1400), blink: 0 },
  aidanw_tea: { ...eat(5, { R: P('aidanw_tea').R }, t => ['mug', lerp(-0.24, -0.08, t), lerp(0.36, -0.14, t), 1.45], 85, 2800, 1100), blink: 4000 },
  lewis_can: { ...eat(5, { R: P('lewis_can').R }, t => ['can', lerp(-0.35, -0.12, t), lerp(0.32, -0.17, t), 1.35], 85, 3400, 1000), blink: 4100 },
  ethan_pizza: { ...eat(5, { L: P('ethan_pizza').L }, t => ['slice', lerp(0.05, -0.02, t), lerp(0.2, -0.05, t), 1.5], 75, 2300, 700), blink: 3500 },
  oliver_sat: { ...sip(4, t => ({ tilt: lerp(3, -4, t), look: [lerp(0, -0.55, t), lerp(0.8, -0.1, t)] }), 80, 3000, 1700), blink: 0 },
  // (one dart, thrown and stuck in: the dart in the air is js/loadscene/cabin.js's, on the same clock: DART)
  harry_dart: { frames: [{}, { hold: [['dart', -2.0, -0.26, 1.05]] }, { hold: [['dart', -1.6, -0.36, 1.05]] }, { hold: [['dart', -2.5, -0.2, 1.05]] }, { hold: [], R: { hand: 'rest', to: [0.93, 0.02], bend: 1, turn: 0.5 } }, { hold: [], R: { hand: 'rest', to: [0.8, 0.42], bend: 1, turn: 0.2 } }, { hold: [], R: { hand: 'rest', to: [0.42, 0.8], bend: 1 } }], seq: [[0, 1100], [1, 80], [2, 260], [1, 45], [3, 45], [4, 1000], [5, 90], [6, 1500], [5, 90]], blink: 4300 },
  ian_tongs: { ...sip(4, t => ({ hold: [['tongs', lerp(1.95, 2.05, t), lerp(0.4, 0.14, t), 1]], look: [lerp(0.3, 0.5, t), lerp(0.5, -0.4, t)] }), 90, 2000, 1500), blink: 3900 },
  ronnie_plate: { ...sip(4, t => ({ hold: [['plate', 0.1, lerp(0.4, 0.3, t), 1.75]], look: [lerp(-0.6, 0.1, t), lerp(0.15, -0.1, t)], tilt: lerp(-3, 2, t) }), 90, 2600, 1200), blink: 0 },
  // (tapping a ball up off the bat: the ball itself is js/loadscene/lawn.js's, on the same clock: TAP)
  lewis_bat: { frames: ups(2, t => ({ hold: [['bat', 1.5, lerp(0.5, 0.43, t), 1.35]] })), seq: [[2, 60], [1, 50], [0, 430], [1, 60]], blink: 0 },
  chloe_lolly: { ...sip(5, t => ({ hold: [['lolly', lerp(-1.95, -0.62, t), lerp(0.36, 0.08, t), 1.35]], ...(t > 0.3 ? { front: 1, R: { ...P('chloe_lolly').R, elbow: [lerp(0.5, 0.75, t), 0.85] } } : {}) }), 85, 2500, 900), blink: 3600 },
  ronnie_bar: { ...eat(6, { R: P('ronnie_bar').R }, t => ['pint', lerp(-0.46, -0.12, t), lerp(0.4, -0.16, t), 1.02], 80, 2600, 1300), blink: 3700 },
  dylan_bar: { ...sip(4, t => ({ hold: [['pump', lerp(1.75, 1.65, t), lerp(-0.34, 0.1, t), 1], ['glass', 0.55, 0.34, 1]] }), 110, 700, 500), blink: 4200 },
  joe_stool: { ...eat(6, { L: P('joe_stool').L }, t => ['pint', lerp(0.34, 0.12, t), lerp(0.5, -0.16, t), 1.02], 80, 3300, 1000), blink: 4000 },
  connor_fruity: { ...sip(3, t => ({ L: { hand: 'point', to: [lerp(0.92, 0.85, t), lerp(0.42, 0.32, t)], bend: 1 }, tilt: lerp(5, 3, t) }), 70, 520, 260), blink: 4600 },
  aidan_pint: { ...eat(6, { R: P('aidan_pint').R }, t => ['pint', lerp(-0.36, -0.1, t), lerp(0.44, -0.16, t), 1.02], 80, 2900, 1100), blink: 4400 },
  ethan_table: { ...eat(6, { R: P('ethan_table').R }, t => ['pint', lerp(-0.55, -0.12, t), lerp(0.42, -0.16, t), 1.02], 80, 3000, 1000), blink: 3500 },
  ben_table: { ...eat(6, { L: P('ben_table').L }, t => ['pint', lerp(0.6, 0.12, t), lerp(0.42, -0.16, t), 1.02], 80, 2300, 1200), blink: 3900 },
  harry_round: { ...sip(4, t => ({ hold: [['pint', -1.5, lerp(0.78, 0.8, t), 1.02], ['pint', lerp(1.5, 1.72, t), lerp(0.78, -0.3, t), 1.02]], tilt: lerp(-2, 4, t) }), 80, 1700, 1100), blink: 4100 },
  tommy_barrel: { ...wave('R', 0.62, -0.26), blink: 4300 },
  oliver_table: { ...eat(6, { R: P('oliver_table').R }, t => ['pint', lerp(-0.5, -0.12, t), lerp(0.42, -0.16, t), 1.02], 80, 2700, 900), blink: 3800 },
  lewis_paddle: { ...sip(4, t => ({ tilt: lerp(-3, 5, t), look: [lerp(-0.4, 0.5, t), lerp(0, -0.35, t)] }), 85, 2300, 1600), blink: 0 },
  // (the mask comes down, has a look round, goes back up)
  ian_weld: { frames: [{}, { hold: [['drill', -1.75, 0.3, 1], ['weldmid', 0, -1.0, 1]] }, { hold: [['drill', -1.75, 0.3, 1], ['welddown', 0, -0.74, 1]] }], seq: [[0, 3100], [1, 90], [2, 1900], [1, 90]], blink: 0 },
  chloe_socks: { ...sip(4, t => ({ hold: [['socks', lerp(2.3, 2.4, t), lerp(0.1, -0.35, t), 1]], tilt: lerp(4, -4, t) }), 85, 1900, 1500), blink: 0 },
  aidan_placard: { ...sip(4, t => ({ tilt: lerp(-2, 5, t), look: [lerp(-0.35, 0.45, t), 0.1] }), 90, 2600, 1300), blink: 0 },
  ethan_ring: { ...wave('R', 0.62, -0.26), blink: 0 },
  oliver_till: { ...sip(5, t => ({ hold: [['loo', lerp(-1.1, 0.1, t), 0.72, 1], ['phone', 1.55, -0.12, 1.25]] }), 85, 1300, 700), blink: 3800 },
  ronnie_shop: { ...hello('R'), blink: 3700 },
  alfie_bags: { ...sip(4, t => ({ tilt: lerp(-4, 4, t), look: [lerp(-0.45, 0.3, t), 0] }), 90, 1900, 1400), blink: 0 },
  aidanw_milk: { ...sip(4, t => ({ tilt: lerp(4, -4, t), look: [lerp(0.45, -0.5, t), lerp(-0.1, 0.1, t)] }), 90, 1700, 1700), blink: 0 },
  // (the date, all on one clock, nine seconds: Chloe looks at Ronnie; she looks round at the other waiter; up goes the cloche; down it comes before she looks back)
  ronnie_dine: { ...till(9000, sip(3, t => ({ look: [lerp(0.6, -0.7, t), lerp(0, -0.3, t)], tilt: lerp(3, -5, t), hold: [['fork', 0.62, lerp(0.52, 0.42, t), 1.2], ['knife', -0.62, lerp(0.52, 0.42, t), 1.2], ['bow', 0, -0.17, 1]] }), 80, 3900, 2420)), blink: 0 },
  chloe_dine: { ...till(9000, sip(4, t => ({ look: [lerp(-0.5, 0.62, t), 0], tilt: lerp(-3, 5, t), hold: [['wine', -2.1, lerp(0.3, 0.1, t), 1.3]] }), 70, 3200, 3700)), blink: 0 },
  noah_cloche: { ...till(9000, sip(5, t => ({ hold: [['tray', 0.12, 0.66, 1.9], ['cloche', lerp(0.12, -1.15, t), lerp(0.14, -0.3, t) - 0.12 * Math.sin(Math.PI * t), 1.9]], R: { ...P('noah_cloche').R, elbow: [lerp(0.5, 0.75, t), lerp(0.86, 0.5, t)] }, look: [lerp(0.8, 0.5, t), lerp(0.1, 0.5, t)], tilt: lerp(2, 5, t) }), 75, 3700, 2500)), blink: 0 },
  alfie_mill: { ...sip(3, t => ({ hold: [['mill', -2.0, 0.55, 1.2], ['milltop', lerp(-2.0, -1.86, t), lerp(-0.42, -0.37, t), 1.2]] }), 90, 420, 260), blink: 4300 },
  ben_order: { frames: [{}, { look: [0, 0.5] }, { look: [0, 0.8], tilt: 4 }, { look: [0, 1.05], tilt: 5 }, { look: [0, 0], tilt: 0 }, { look: [0, 0], tilt: -5 }], seq: [[0, 800], [1, 700], [2, 800], [3, 1100], [4, 90], [5, 1900], [4, 90]], blink: 0 },
  connor_pan: { ...sip(3, t => ({ hold: [['pan', lerp(-1.7, -1.74, t), lerp(-0.02, -0.08, t), 1.15]], tilt: lerp(5, 8, t), L: { hand: 'wave', to: [lerp(0.62, 0.66, t), lerp(-0.2, -0.27, t)], bend: 1 } }), 80, 700, 420), blink: 3300 },
  lewis_salad: { ...sip(4, t => ({ look: [lerp(0.6, -0.1, t), lerp(0.15, 0.75, t)], tilt: lerp(-3, 4, t) }), 90, 2600, 1500), blink: 3900 },
  aidanw_wash: { ...sip(4, t => ({ hold: [['dish', 0.1, 0.3, 1.3], ['brush', lerp(-0.35, -0.02, t), lerp(0.2, 0.34, t), 1.2]] }), 70, 120, 100), blink: 4100 },
  // (POKE: the ball on the dugout's roof, js/loadscene/cageside.js, rolls off on the same clock)
  ian_boss: { frames: [{}, { R: { ...P('ian_boss').R, to: [0.78, -0.46] } }, { R: { ...P('ian_boss').R, to: [0.66, -0.64] } }, { R: { hand: 'rest', to: [0.62, 0.3], bend: 1, turn: 0.4 }, look: [-0.2, 0], tilt: -1 }], seq: [[0, 700], ...[0, 1, 2].flatMap(() => [[1, 110], [0, 90], [2, 120], [0, 90]]), [0, 900], [1, 90], [3, 1100], [1, 90]], blink: 0 },
  lewis_sub: { ...sip(3, t => ({ R: { ...P('lewis_sub').R, to: [lerp(0.4, 0.27, t), lerp(-0.34, -0.3, t)], elbow: [lerp(0.94, 0.9, t), lerp(0.12, -0.04, t)] } }), 70, 1300, 520), blink: 0 },
  oliver_sub: { ...sip(4, t => ({ tilt: lerp(-13, -8, t) }), 260, 900, 700), blink: 0 },
  connor_orange: { ...eat(5, both('connor_orange'), t => ['wedge', lerp(0.5, 0.05, t), lerp(0.26, -0.32, t), 1.3], 85, 2100, 620), blink: 4100 },
  joe_flag: { frames: ups(3, t => ({ lean: lerp(9, 6, t), hold: [['cflag', lerp(1.75, 1.85, t), lerp(0.16, 0.02, t), 1]] })), seq: [[0, 1500], [1, 60], [2, 60], [3, 220], [2, 80], [1, 80]], blink: 0 },
  chloe_board: { frames: [{}, { R: { ...P('chloe_board').R, to: [0.94, -0.12] } }, { R: { ...P('chloe_board').R, to: [0.88, -0.3] } }, { look: [-0.7, 0], tilt: -2 }], seq: [[0, 1100], [1, 100], [0, 80], [2, 110], [0, 80], [1, 100], [0, 900], [3, 1300]], blink: 3700 },
  ethan_spin: { ...sip(3, t => ({ tilt: lerp(3, -2, t), look: [lerp(0.55, -0.1, t), lerp(-0.7, 0, t)] }), 90, 2300, 1100), blink: 0 },
  alfie_kit: { ...sip(4, t => ({ tilt: lerp(4, -4, t), look: [lerp(0.45, -0.4, t), 0] }), 90, 1700, 1300), blink: 0 },
  aidan_boot: { ...sip(4, t => ({ hold: [['boot', lerp(-2.35, -2.2, t), lerp(0.3, -0.1, t), 1]], look: [lerp(-0.2, -0.75, t), lerp(0.7, 0.1, t)], tilt: lerp(-4, 3, t) }), 90, 1500, 1500), blink: 3300 },
  dylan_knee: { ...wave('R', 0.6, -0.2), blink: 4200 },
};
