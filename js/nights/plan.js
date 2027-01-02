// 5 NIGHTS: THE PLAN. Where everything is on the real Oysterfleet (metres, as js/levels/pub.js: x east, z south), for the rules' cameras, the pictures (tools/nights/bake.js) and what's drawn live (view.js).
// You sit in the middle of the pub at a table in the open (no office: the owner, 2027-01-01), facing the conservatory: the bar side's on your LEFT (east), the kitchen, the booths and the gents on your RIGHT (west).
export const DEN = { x0: -3.05, x1: 0.65, z0: -0.75, z1: 3.65, h: 2.45, eye: [-1.2, 1.32, 0.55] };
// the two gaps in what's stacked round you (along z): open, as is the way straight ahead (the second game's rules: no doors. The owner, 2027-01-01). PIN: the noticeboard behind the table: where its middle is, how it's turned, and where the poster is on it
export const DOORS = [{ x: DEN.x1, z0: 1.02, z1: 2.02, h: 2.06 }, { x: DEN.x0, z0: 1.02, z1: 2.02, h: 2.06 }], PIN = { at: [0.42, 1.74, 3.42], ry: Math.PI + 0.62, poster: [-0.3, 0.02] };
// A CAMERA: where it's fixed, what it points at; swing: how far it pans each way (degrees); lamp: the one light that's been left on (where, what at, how wide, colour, how bright);
// stand: where each of them is when they're on it [x, z, which way they face (degrees; 0 is south), the pose]. hide: what's taken out to see (boxes)
export const VIEWS = {
  bar: { n: '01', name: 'DOWN THE BAR', eye: [1.25, 2.45, -7.0], to: [2.0, 0.85, 1.0], swing: 13, lamp: { at: [1.8, 2.7, -3.5], to: [1.85, 0, -2.2], cone: 58, soft: 0.1, c: [1, 0.72, 0.4], i: 34 },
    stand: { lewis: [1.75, -2.5, 195, 'stand'], spare: [1.9, -3.1, 190, 'hung'], oldlew: [1.55, -3.6, 190, 'close'] } },
  gents: { n: '02', name: 'BY THE GENTS', eye: [-4.0, 2.5, -4.9], to: [-4.75, 1.05, -8.4], swing: 14, lamp: { at: [-4.6, 2.75, -6.3], to: [-4.7, 0, -6.7], cone: 56, soft: 0.08, c: [0.72, 0.95, 1], i: 28 },
    stand: { aidan: [-4.55, -6.5, 8, 'close'], spare: [-4.8, -6.9, 8, 'hung'], oldaid: [-4.95, -7.1, 12, 'still'] } },
  front: { n: '03', name: 'RECEPTION', eye: [0.95, 2.4, -8.35], to: [3.0, 1.0, -11.8], swing: 16, lamp: { at: [3.2, 2.45, -9.9], to: [3.3, 0, -11.0], cone: 60, soft: 0.1, c: [0.75, 0.86, 1], i: 26 },
    stand: { aidan: [3.0, -10.5, 318, 'tray'], oldron: [2.7, -10.9, 322, 'mic'] } },
  booths: { n: '04', name: 'THE BOOTHS', eye: [-4.1, 2.55, -0.2], to: [-7.2, 0.75, -4.6], swing: 16, lamp: { at: [-5.7, 2.65, -2.4], to: [-6.5, 0, -3.7], cone: 60, soft: 0.1, c: [1, 0.66, 0.36], i: 30 },
    stand: { aidan: [-6.5, -3.4, 40, 'stand'], lewis: [-7.3, -5.6, 35, 'still'], oldaid: [-6.0, -2.6, 40, 'close'] } },
  // (the two that watch the gaps by your elbows, from outside)
  left: { n: '05', name: 'YOUR LEFT', eye: [1.5, 2.25, -1.15], to: [1.05, 0.95, 1.9], swing: 9, lamp: { at: [1.2, 2.6, 0.6], to: [1.15, 0, 1.3], cone: 56, soft: 0.06, c: [1, 0.86, 0.6], i: 20 },
    stand: { lewis: [1.15, 1.25, 180, 'close'], half: [1.1, 0.95, 180, 'stand'], oldlew: [1.2, 1.1, 182, 'look'] } },
  right: { n: '06', name: 'YOUR RIGHT', eye: [-3.75, 2.25, 4.6], to: [-3.6, 0.95, 1.5], swing: 9, lamp: { at: [-3.75, 2.6, 3.0], to: [-3.7, 0, 2.2], cone: 56, soft: 0.06, c: [0.8, 0.94, 1], i: 20 },
    stand: { aidan: [-3.7, 2.1, 0, 'tray'], spare: [-3.7, 2.3, 0, 'hung'], oldaid: [-3.72, 2.2, 0, 'look'] } },
  lounge: { n: '07', name: 'THE CONSERVATORY', eye: [-7.75, 2.55, 13.7], to: [-1.6, 0.7, 10.2], swing: 18, lamp: { at: [-5.3, 2.9, 12.3], to: [-3.6, 0, 11.1], cone: 62, soft: 0.1, c: [1, 0.74, 0.44], i: 26 },
    stand: { lewis: [-3.3, 11.1, 300, 'look'], spare: [-4.2, 11.5, 295, 'hung'], oldron: [-1.2, 10.9, 285, 'still'], oldlew: [-4.9, 11.9, 285, 'close'] } },
  back: { n: '08', name: 'THE BACK ROOM', eye: [8.6, 2.35, 7.7], to: [7.95, 0.95, 3.2], swing: 14, lamp: { at: [8.05, 2.4, 5.9], to: [8.0, 0, 5.0], cone: 58, soft: 0.08, c: [0.9, 0.92, 0.7], i: 24 },
    stand: { oldron: [7.95, 4.55, 8, 'still'], oldlew: [8.6, 5.2, 345, 'slump'], oldaid: [8.0, 5.85, 24, 'slump'], oldben: [8.65, 4.2, 0, 'hook'] } },
  // (`stage` is only what the rules call where they start. There's no stage: they're bar staff, they start behind the bar. The owner, 2027-01-01)
  stage: { n: '09', name: 'BEHIND THE BAR', eye: [2.75, 2.0, 4.1], to: [5.6, 1.32, 4.1], swing: 13, lamp: { at: [3.6, 2.7, 4.1], to: [5.7, 1.1, 4.1], cone: 64, soft: 0.14, c: [1, 0.78, 0.5], i: 24 },
    stand: { ronnie: [5.55, 4.1, 270, 'mic'], lewis: [5.6, 3.3, 282, 'stand'], aidan: [5.6, 4.92, 258, 'tray'] } },
  garden: { n: '10', name: 'THE GARDEN DOOR', eye: [-8.95, 2.5, 9.5], to: [-9.0, 1.0, 15.4], swing: 10, lamp: { at: [-9.0, 2.75, 11.3], to: [-9.0, 0, 12.6], cone: 62, soft: 0.1, c: [0.62, 1, 0.72], i: 24 },
    stand: { ronnie: [-9.05, 12.4, 176, 'mic'], spare: [-9.3, 13.4, 178, 'hung'], half: [-8.5, 12.2, 184, 'stand'] } },
  cellar: { n: '11', name: 'THE CELLAR', eye: [2.35, 2.35, 7.15], to: [5.0, 1.05, 8.15], swing: 14, lamp: { at: [2.8, 2.62, 7.6], to: [5.1, 0.7, 8.15], cone: 46, soft: 0.1, c: [0.86, 0.5, 0.95], i: 26 },
    stand: { ben: [4.72, 8.05, 250, 'hook'] } },
  staff: { n: '12', name: 'THE STAFF ROOM', eye: [6.5, 2.5, -5.5], to: [8.0, 0.85, -2.7], swing: 15, lamp: { at: [7.4, 2.7, -3.9], to: [7.9, 0, -3.2], cone: 60, soft: 0.1, c: [0.8, 0.95, 0.85], i: 24 },
    stand: { spare: [7.55, -3.1, 210, 'heap'] } },
};
// by your elbows: what the gaps' lights show. HALLAT: straight ahead, down the pub, in the torch. FACE: in with you, the other side of nothing (how far from you; the mask's for this)
export const ATDOOR = { lewis: [0.30, 1.50, 238, 'close'], half: [0.26, 1.42, 239, 'stand'], aidan: [-2.72, 1.52, 122, 'close'], spare: [-2.78, 1.52, 122, 'hung'], gold: [-1.2, 1.9, 180, 'sat'] };
export const HALLAT = { ronnie: [-1.05, 4.35, 180, 'close'], oldron: [-1.05, 4.3, 180, 'mic'], oldlew: [-1.0, 4.5, 180, 'look'], oldben: [-1.62, 5.5, 176, 'lunge'], gold: [-1.15, 4.3, 180, 'close'] }, FACE = 1.02;
// BEN'S WAY, when his tune's run out: up out of the cellar and straight at you [x, z] (he's only heard)
export const RUN = [[3.4, 7.6], [1.9, 5.6], [-0.4, 4.6], [-1.2, 2.0]];
// the button for each gap's light, on a post by it (the middle of it, half its height; how big the button is)
export const PANEL = { z: 2.29, y: 1.24, w: 0.155, h: 0.19, light: 1.24, r: 0.125 };
// each view's picture: how far it goes either side and up and down of where it points (degrees), and its size
export const PANO = { cam: { w: 116, h: 84, px: 2048, py: 1480 }, den: { w: 214, h: 92, px: 4096, py: 1760 } };
// how bright: all the cameras' lamps, the night sky, and the den's own (the lamp over the desk, the drinks fridge, the telly that's on; then what each door's light does)
export const GAIN = 0.5, SKY = [0.085, 0.13, 0.24], DENLIT = {
  main: [{ at: [-1.2, 2.36, 1.37], to: [-1.2, 0, 1.5], cone: 80, inner: 0.7, soft: 0.16, c: [1, 0.8, 0.5], i: 3.6, main: true }, { at: [-2.66, 0.5, 3.12], to: [-2.5, 0.3, 1.5], cone: 76, soft: 0.16, c: [0.62, 0.86, 1], i: 0.4 }, { at: [-1.95, 0.98, 2.78], to: [-1.3, 0.9, 1.0], cone: 74, soft: 0.1, c: [0.55, 0.75, 1], i: 0.3 },
    // (and what's been left on round the pub: over the bar on your left, the way to the gents. Straight ahead's black, till there's a torch down it)
    { at: [5.0, 2.6, 4.1], to: [5.4, 0.9, 4.0], cone: 74, soft: 0.16, c: [1, 0.62, 0.28], i: 9 }, { at: [-7.2, 2.6, 3.0], to: [-7.2, 0, 3.2], cone: 70, soft: 0.16, c: [0.5, 1, 0.66], i: 6 }],
  left: [{ at: [0.92, 2.3, 1.85], to: [1.5, 0.5, 1.9], cone: 78, soft: 0.1, c: [1, 0.9, 0.66], i: 5 }], right: [{ at: [-3.35, 2.3, 2.15], to: [-3.95, 0.5, 2.3], cone: 78, soft: 0.1, c: [1, 0.9, 0.66], i: 5 }],
  torch: [{ at: [-1.15, 1.34, 2.7], to: [-1.25, 1.2, 7], cone: 27, inner: 0.3, soft: 0.02, c: [1, 0.94, 0.8], i: 26 }],
}, TORCHAT = [0.36, 0.28];      // (how much of the den's picture the torch's layer covers: from, how much)
