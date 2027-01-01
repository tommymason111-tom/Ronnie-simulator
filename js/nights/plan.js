// 5 NIGHTS: THE PLAN. Where everything is on the real Oysterfleet (metres, as js/levels/pub.js: x east, z south), for the rules' cameras, the pictures (tools/nights/bake.js) and what's drawn live (view.js).
// You sit in the middle of the pub facing the conservatory and the stage: the bar side's on your LEFT (east), the kitchen, the booths and the gents on your RIGHT (west).
export const DEN = { x0: -3.05, x1: 0.65, z0: -0.75, z1: 3.65, h: 2.45, eye: [-1.2, 1.32, 0.55] };
// the two doorways (along z) and the windows by them
export const DOORS = [{ x: DEN.x1, z0: 1.02, z1: 2.02, h: 2.06 }, { x: DEN.x0, z0: 1.02, z1: 2.02, h: 2.06 }], WINDOWS = [{ x: DEN.x1, z0: 2.46, z1: 3.36, y0: 0.98, y1: 2.0 }, { x: DEN.x0, z0: 2.46, z1: 3.36, y0: 0.98, y1: 2.0 }];
// A CAMERA: where it's fixed, what it points at; swing: how far it pans each way (degrees); lamp: the one light that's been left on (where, what at, how wide, colour, how bright);
// stand: where each of them is when they're on it [x, z, which way they face (degrees; 0 is south), the pose]. hide: what's taken out to see (boxes)
export const VIEWS = {
  stage: { n: '1A', name: 'THE STAGE', eye: [-2.6, 2.05, 10.9], to: [-2.6, 1.15, 15.9], swing: 15, lamp: { at: [-2.5, 2.85, 12.6], to: [-2.6, 1.15, 15.9], cone: 50, soft: 0.14, c: [1, 0.78, 0.5], i: 40 },
    stand: { ronnie: [-2.6, 15.55, 180, 'mic'], lewis: [-3.9, 15.8, 168, 'stand'], aidan: [-1.3, 15.8, 192, 'tray'] } },
  lounge: { n: '1B', name: 'THE CONSERVATORY', eye: [-7.75, 2.55, 13.7], to: [-1.6, 0.7, 10.2], swing: 18, lamp: { at: [-5.3, 2.9, 12.3], to: [-3.6, 0, 11.1], cone: 62, soft: 0.1, c: [1, 0.74, 0.44], i: 26 },
    stand: { lewis: [-3.3, 11.1, 300, 'look'], aidan: [-4.9, 11.9, 285, 'tray'], ronnie: [-1.2, 10.9, 285, 'still'] } },
  cellar: { n: '1C', name: 'THE CELLAR', eye: [2.35, 2.35, 7.15], to: [5.0, 1.05, 8.15], swing: 14, lamp: { at: [2.8, 2.62, 7.6], to: [5.1, 0.7, 8.15], cone: 46, soft: 0.1, c: [0.86, 0.5, 0.95], i: 26 },
    stand: { ben: [4.72, 8.05, 250, 'hook'] } },
  bar: { n: '2A', name: 'THE BAR', eye: [1.25, 2.45, -7.0], to: [2.0, 0.85, 1.0], swing: 13, lamp: { at: [1.8, 2.7, -3.5], to: [1.85, 0, -2.2], cone: 58, soft: 0.1, c: [1, 0.72, 0.4], i: 34 },
    stand: { lewis: [1.75, -2.5, 195, 'stand'] } },
  front: { n: '2B', name: 'RECEPTION', eye: [0.95, 2.4, -8.35], to: [3.0, 1.0, -11.8], swing: 16, lamp: { at: [3.2, 2.45, -9.9], to: [3.3, 0, -11.0], cone: 60, soft: 0.1, c: [0.75, 0.86, 1], i: 26 },
    stand: { lewis: [3.0, -10.5, 318, 'close'] } },
  staff: { n: '3', name: 'THE STAFF ROOM', eye: [6.5, 2.5, -5.5], to: [8.0, 0.85, -2.7], swing: 15, lamp: { at: [7.4, 2.7, -3.9], to: [7.9, 0, -3.2], cone: 60, soft: 0.1, c: [0.8, 0.95, 0.85], i: 24 },
    stand: { lewis: [7.35, -3.0, 210, 'still'] } },
  back: { n: '5', name: 'THE BACK ROOM', eye: [8.6, 2.35, 7.7], to: [7.95, 0.95, 3.2], swing: 14, lamp: { at: [8.05, 2.4, 5.9], to: [8.0, 0, 5.0], cone: 58, soft: 0.08, c: [0.9, 0.92, 0.7], i: 24 },
    stand: { lewis: [7.95, 5.0, 8, 'close'] } },
  kitchen: { n: '6', name: 'THE KITCHEN', off: true },
  garden: { n: '7', name: 'THE GARDEN DOOR', eye: [-8.95, 2.5, 9.5], to: [-9.0, 1.0, 15.4], swing: 10, lamp: { at: [-9.0, 2.75, 11.3], to: [-9.0, 0, 12.6], cone: 62, soft: 0.1, c: [0.62, 1, 0.72], i: 24 },
    stand: { aidan: [-9.05, 12.4, 176, 'tray'], ronnie: [-9.0, 15.2, 180, 'still'] } },
  booths: { n: '4A', name: 'THE BOOTHS', eye: [-4.1, 2.55, -0.2], to: [-7.2, 0.75, -4.6], swing: 16, lamp: { at: [-5.7, 2.65, -2.4], to: [-6.5, 0, -3.7], cone: 60, soft: 0.1, c: [1, 0.66, 0.36], i: 30 },
    stand: { aidan: [-6.5, -3.4, 40, 'stand'], ronnie: [-7.3, -5.6, 35, 'still'] } },
  gents: { n: '4B', name: 'BY THE GENTS', eye: [-4.0, 2.5, -4.9], to: [-4.75, 1.05, -8.4], swing: 14, lamp: { at: [-4.6, 2.75, -6.3], to: [-4.7, 0, -6.7], cone: 56, soft: 0.08, c: [0.72, 0.95, 1], i: 28 },
    stand: { aidan: [-4.55, -6.5, 8, 'close'], ronnie: [-4.9, -7.15, 10, 'mic'] } },
};
// by your doors: what the light shows. (Lewis and Ronnie in the doorway on the left, Aidan O at the window on the right)
export const ATDOOR = { lewis: [1.08, 1.60, 245, 'close'], aidan: [-3.5, 3.42, 142, 'window'], ronnie: [1.08, 1.6, 245, 'mic'], gold: [-1.2, 2.05, 180, 'sat'] };
// BEN'S WAY: out from behind his curtain, up along the bar and round to your left door [x, z] a second's worth at a time
export const RUN = [[3.4, 7.6], [1.9, 5.6], [1.6, 3.4], [1.45, 1.5]];
// the panels with the two buttons, by each door (the middle, and half across and up): the door's above, the light's below
export const PANEL = { z: 2.24, y: 1.27, w: 0.125, h: 0.31, door: 1.41, light: 1.13, r: 0.082 };
// each view's picture: how far it goes either side and up and down of where it points (degrees), and its size
export const PANO = { cam: { w: 116, h: 84, px: 2048, py: 1480 }, den: { w: 214, h: 92, px: 4096, py: 1760 } };
// how bright: all the cameras' lamps, the night sky, and the den's own (the lamp over the desk, the drinks fridge, the telly that's on; then what each door's light does)
export const GAIN = 0.5, SKY = [0.085, 0.13, 0.24], DENLIT = {
  main: [{ at: [-1.2, 2.36, 1.37], to: [-1.2, 0, 1.5], cone: 80, inner: 0.7, soft: 0.16, c: [1, 0.8, 0.5], i: 2.5, main: true }, { at: [-2.66, 0.5, 3.12], to: [-2.5, 0.3, 1.5], cone: 76, soft: 0.16, c: [0.62, 0.86, 1], i: 0.4 }, { at: [-1.64, 0.98, 2.78], to: [-1.3, 0.9, 1.0], cone: 74, soft: 0.1, c: [0.55, 0.75, 1], i: 0.3 }],
  left: [{ at: [0.92, 2.3, 1.85], to: [1.5, 0.5, 1.9], cone: 78, soft: 0.1, c: [1, 0.9, 0.66], i: 5 }], right: [{ at: [-3.35, 2.3, 2.15], to: [-3.95, 0.5, 2.3], cone: 78, soft: 0.1, c: [1, 0.9, 0.66], i: 5 }],
};
