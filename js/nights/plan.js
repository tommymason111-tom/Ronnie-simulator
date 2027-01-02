// 5 NIGHTS: THE PLAN. Where everything is on the real Oysterfleet (metres, as js/levels/pub.js: x east, z south), for the rules' cameras, the pictures (tools/nights/bake.js) and what's drawn live (view.js).
// You sit where the DJ booth is (the owner, 2027-01-02: the watch has been set up in place of it), your back to the wall, looking down the pub (south): the bar's on your LEFT, the toilets on your RIGHT; ahead: the kitchen and the restaurant off to the right, the conservatory straight on, the gambling room off to the left.
// Everything round the seat is written down as if the table stood at the middle of the floor, and put in the booth by SEAT (how far along z): move that and it all goes with it
export const SEAT = -8.65; const S = (p) => [p[0], p[1], p[2] + SEAT, ...p.slice(3)], L_ = (l) => ({ ...l, at: S(l.at), to: S(l.to) }), G_ = (p) => [p[0], p[1] + SEAT, ...p.slice(2)];
export const DEN = { x0: -3.05, x1: 0.65, z0: -0.75 + SEAT, z1: 3.65 + SEAT, h: 2.45, eye: S([-1.2, 1.32, 0.55]) };
// the two gaps in what's stacked round you (along z): open, as is the way straight ahead (the second game's rules: no doors. The owner, 2027-01-01). PIN: the noticeboard behind the table: where its middle is, how it's turned, and where the poster is on it
export const DOORS = [{ x: DEN.x1, z0: 1.02 + SEAT, z1: 2.02 + SEAT, h: 2.06 }, { x: DEN.x0, z0: 1.02 + SEAT, z1: 2.02 + SEAT, h: 2.06 }], PIN = { at: S([0.42, 1.74, 3.42]), ry: Math.PI + 0.62, poster: [-0.3, 0.02] };
// the table you're sat at, close enough that whoever's over the other side of it can lean right across (z0: your edge, z1: theirs): telly, lamp, fan: where each is. POST: what each gap's button is on (how far out from the gap, its middle, half its width)
export const TABLE = { x0: -2.15, x1: -0.25, z0: 1.20 + SEAT, z1: 1.96 + SEAT, y: 0.74, telly: G_([-1.88, 1.56, 0.42]), lamp: S([-0.44, 1.04, 1.62]), fan: G_([-0.73, 1.78]) }, POST = { x: -0.205, z: 2.30 + SEAT, w: 0.115 };
// A CAMERA: where it's fixed, what it points at; swing: how far it pans each way (degrees); lamp: the one light that's been left on (where, what at, how wide, colour, how bright);
// stand: where each of them is when they're on it [x, z, which way they face (degrees; 0 is south), the pose]. hide: what's taken out to see (boxes)
export const VIEWS = {
  bar: { n: '01', name: 'DOWN THE BAR', eye: [1.25, 2.45, -7.0], to: [2.0, 0.85, 1.0], swing: 13, lamp: { at: [1.8, 2.7, -3.5], to: [1.85, 0, -2.2], cone: 58, soft: 0.1, c: [1, 0.72, 0.4], i: 34 },
    stand: { lewis: [1.75, -2.5, 195, 'stand'], spare: [1.9, -3.1, 190, 'hung'], oldlew: [1.55, -3.6, 190, 'close'] } },
  gents: { n: '02', name: 'THE TOILETS', eye: [-4.75, 2.4, -9.15], to: [-5.35, 1.15, -12.2], swing: 13, lamp: { at: [-5.15, 2.5, -10.9], to: [-5.2, 0, -11.3], cone: 62, soft: 0.1, c: [0.72, 0.95, 1], i: 20 },
    stand: { aidan: [-5.2, -11.0, 8, 'close'], spare: [-5.25, -11.4, 8, 'hung'], oldaid: [-5.3, -11.6, 12, 'still'] } },
  front: { n: '03', name: 'RECEPTION', eye: [0.95, 2.4, -8.35], to: [3.0, 1.0, -11.8], swing: 16, lamp: { at: [3.2, 2.45, -9.9], to: [3.3, 0, -11.0], cone: 60, soft: 0.1, c: [0.75, 0.86, 1], i: 26 },
    stand: { aidan: [2.72, -10.62, 318, 'tray'], oldron: [2.7, -10.9, 322, 'card'] } },
  booths: { n: '04', name: 'THE BOOTHS', eye: [-4.9, 2.5, -0.6], to: [-7.2, 0.75, -4.6], swing: 16, lamp: { at: [-5.7, 2.65, -2.4], to: [-6.5, 0, -3.7], cone: 60, soft: 0.1, c: [1, 0.66, 0.36], i: 30 },
    stand: { aidan: [-6.5, -3.4, 40, 'stand'], lewis: [-7.3, -5.6, 35, 'still'], oldaid: [-6.0, -2.6, 40, 'close'] } },
  // (the two that watch the gaps by your elbows, from outside)
  left: { n: '05', name: 'YOUR LEFT', eye: [1.75, 2.3, -3.9], to: [1.15, 0.95, -7.1], swing: 9, lamp: { at: [1.3, 2.6, -6.2], to: [1.2, 0, -6.9], cone: 58, soft: 0.06, c: [1, 0.86, 0.6], i: 20 },
    stand: { lewis: [1.2, -6.9, 8, 'close'], half: [1.15, -6.6, 8, 'stand'], oldlew: [1.25, -6.8, 6, 'look'] } },
  right: { n: '06', name: 'YOUR RIGHT', eye: [-5.4, 2.3, -4.6], to: [-3.85, 0.95, -7.3], swing: 9, lamp: { at: [-4.2, 2.6, -6.4], to: [-3.9, 0, -7.1], cone: 58, soft: 0.06, c: [0.8, 0.94, 1], i: 20 },
    stand: { aidan: [-3.95, -7.0, 330, 'tray'], spare: [-3.9, -7.1, 330, 'hung'], oldaid: [-3.9, -7.1, 330, 'look'] } },
  lounge: { n: '07', name: 'THE CONSERVATORY', eye: [-7.75, 2.55, 13.7], to: [-1.6, 0.7, 10.2], swing: 18, lamp: { at: [-5.3, 2.9, 12.3], to: [-3.6, 0, 11.1], cone: 62, soft: 0.1, c: [1, 0.74, 0.44], i: 26 },
    stand: { lewis: [-3.3, 11.1, 300, 'look'], spare: [-4.2, 11.5, 295, 'hung'], oldron: [-1.2, 10.9, 285, 'still'], oldlew: [-4.9, 11.9, 285, 'close'] } },
  back: { n: '08', name: 'THE BACK ROOM', eye: [8.6, 2.35, 7.7], to: [7.95, 0.95, 3.2], swing: 14, lamp: { at: [8.05, 2.4, 5.9], to: [8.0, 0, 5.0], cone: 58, soft: 0.08, c: [0.9, 0.92, 0.7], i: 24 },
    stand: { oldron: [7.95, 4.55, 8, 'still'], oldlew: [8.6, 5.2, 345, 'slump'], oldaid: [8.0, 5.85, 24, 'slump'], oldben: [8.65, 4.2, 0, 'hook'] } },
  // (`stage` is only what the rules call where they start. There's no stage: they're bar staff, they start behind the bar. The owner, 2027-01-01)
  stage: { n: '09', name: 'BEHIND THE BAR', eye: [2.75, 2.0, 4.1], to: [5.6, 1.32, 4.1], swing: 13, lamp: { at: [3.6, 2.7, 4.1], to: [5.7, 1.1, 4.1], cone: 64, soft: 0.14, c: [1, 0.78, 0.5], i: 24 },
    stand: { ronnie: [5.55, 4.1, 270, 'card'], lewis: [5.6, 3.3, 282, 'stand'], aidan: [5.6, 4.92, 258, 'tray'] } },
  rest: { n: '10', name: 'THE RESTAURANT', eye: [-15.7, 2.6, 4.5], to: [-20.9, 0.7, -0.3], swing: 15, lamp: { at: [-18.3, 3.6, 2.1], to: [-18.9, 0, 1.8], cone: 66, soft: 0.1, c: [1, 0.74, 0.44], i: 50 },
    stand: { ronnie: [-18.3, 2.4, 50, 'card'], spare: [-19.3, 1.9, 54, 'hung'] } },
  kitchen: { n: '11', name: 'BEN\'S KITCHEN', eye: [-10.92, 2.3, -5.0], to: [-11.42, 1.24, -8.7], swing: 15, lamp: { at: [-11.5, 2.72, -6.4], to: [-11.55, 0.8, -8.6], cone: 62, soft: 0.14, c: [1, 0.86, 0.66], i: 22 },
    stand: { ben: [-11.3, -8.1, 8, 'hook'] } },
  games: { n: '12', name: 'THE GAMBLING ROOM', eye: [5.25, 2.45, 8.5], to: [7.3, 0.9, 14.2], swing: 14, lamp: { at: [6.9, 2.7, 11.2], to: [6.9, 0, 12.0], cone: 62, soft: 0.1, c: [0.86, 0.72, 1], i: 24 },
    stand: { spare: [6.9, 12.3, 196, 'heap'], half: [6.3, 11.0, 200, 'stand'] } },
};
// by your elbows: what the gaps' lights show. HALLAT: straight ahead, down the pub, in the torch. FACE: in with you, the other side of nothing (how far from you; the mask's for this)
export const ATDOOR = { lewis: [0.30, -7.15, 238, 'close'], half: [0.26, -7.23, 239, 'stand'], aidan: [-2.72, -7.13, 122, 'close'], spare: [-2.78, -7.13, 122, 'hung'], gold: [-1.2, -6.23, 180, 'sat'] };
export const HALLAT = { ronnie: [-1.05, -4.30, 180, 'close'], oldron: [-1.05, -4.35, 180, 'card'], oldlew: [-1.0, -4.15, 180, 'look'], oldben: [-1.62, -3.15, 176, 'lunge'], gold: [-1.15, -4.35, 180, 'close'] }, FACE = 1.02;
// BEN'S KITCHEN (peep: where he stands to look out between the curtains): what's put in the real one (tools/nights/set.js): his curtain over the far doorway [x from, x to, z, how high], the order rail [x, y, z, tickets]. RUN: his way to you when his tune's run out: out of the kitchen door on your right, and straight at you [x, z] (he's only heard)
export const KITCHEN = { curtain: [-12.16, -10.93, -8.70, 2.08], rail: [-10.72, 1.62, -8.66, 5], peep: [-11.66, -9.02] }, RUN = [[-10.4, 0.4], [-7.4, 0.7], [-3.6, -2.2], [-1.6, -6.6]];
// the button for each gap's light, on a post by it (the middle of it, half its height; how big the button is)
export const PANEL = { z: 2.29 + SEAT, y: 1.24, w: 0.155, h: 0.19, light: 1.24, r: 0.125 };
// each view's picture: how far it goes either side and up and down of where it points (degrees), and its size
export const PANO = { cam: { w: 116, h: 84, px: 2048, py: 1480 }, den: { w: 214, h: 92, px: 4096, py: 1760 }, film: { w: 84, h: 88, px: 2304, py: 2414 } };
// (the intro's own pictures: narrower, and so finer)
export const panoOf = (n) => n === 'den' ? PANO.den : DAYS[n] ? PANO.film : PANO.cam;
// how bright: all the cameras' lamps, the night sky, and the den's own (the lamp over the desk, the drinks fridge, the telly that's on; then what each door's light does)
export const GAIN = 0.5, SKY = [0.085, 0.13, 0.24], DENLIT = {
  main: [L_({ at: [-1.2, 2.36, 1.45], to: [-1.2, 0, 1.6], cone: 80, inner: 0.7, soft: 0.16, c: [1, 0.8, 0.5], i: 2.6, main: true }), L_({ at: [-2.66, 0.5, 3.12], to: [-2.5, 0.3, 1.5], cone: 76, soft: 0.16, c: [0.62, 0.86, 1], i: 0.4 }), L_({ at: [-1.84, 0.98, 1.50], to: [-1.3, 0.9, 0.2], cone: 78, soft: 0.1, c: [0.55, 0.75, 1], i: 0.3 }), L_({ at: [-0.44, 1.07, 1.62], to: [-0.52, 3, 1.58], cone: 80, inner: 0.8, soft: 0.03, c: [1, 0.66, 0.34], i: 0.5 }), L_({ at: [-0.44, 1.05, 1.62], to: [-0.44, 0, 1.62], cone: 66, inner: 0.8, soft: 0.03, c: [1, 0.66, 0.34], i: 0.4 }),
    // (and what's been left on round the pub: over the near end of the bar on your left, the toilets' doorway on your right, a long way off the conservatory. Straight ahead's black, till there's a torch down it)
    { at: [4.3, 2.6, -3.6], to: [4.7, 0.9, -3.4], cone: 74, soft: 0.16, c: [1, 0.62, 0.28], i: 9 }, { at: [-5.15, 2.45, -9.6], to: [-5.2, 0, -8.6], cone: 74, soft: 0.16, c: [0.6, 0.9, 1], i: 7 }, { at: [-3.4, 2.7, 11.6], to: [-3.4, 0, 11.4], cone: 66, soft: 0.16, c: [0.5, 1, 0.66], i: 7 }],
  left: [L_({ at: [0.92, 2.3, 1.85], to: [1.5, 0.5, 1.9], cone: 78, soft: 0.1, c: [1, 0.9, 0.66], i: 5 })], right: [L_({ at: [-3.35, 2.3, 2.15], to: [-3.95, 0.5, 2.3], cone: 78, soft: 0.1, c: [1, 0.9, 0.66], i: 5 })],
  torch: [L_({ at: [-1.15, 1.34, 2.7], to: [-1.25, 1.2, 7], cone: 27, inner: 0.3, soft: 0.02, c: [1, 0.94, 0.8], i: 26 })],
}, TORCHAT = [0.36, 0.28];      // (how much of the den's picture the torch's layer covers: from, how much)

// what falls on somebody who's near you, over and above the lamp overhead: the little lamp on the table (warm, from below), the telly (blue, from the other side; it flickers), the lights that are on over the bar behind them
export const FACELIT = [L_({ at: [-0.50, 1.00, 1.60], to: [-1.2, 1.35, 1.9], cone: 100, inner: 0.9, c: [1, 0.60, 0.30], i: 1.15 }), L_({ at: [-1.76, 1.00, 1.50], to: [-1.1, 1.3, 1.7], cone: 95, inner: 0.9, c: [0.36, 0.58, 1], i: 0.85 }), L_({ at: [1.3, 2.7, 4.6], to: [-1.0, 1.4, 1.9], cone: 60, inner: 0.9, c: [1, 0.66, 0.36], i: 11 })];
// (the torch, as it falls on somebody: from your hand. The picture's own is from past the table, so that the table's not all you see)
export const TORCHLIVE = L_({ at: [-1.42, 1.12, 0.80], to: [-1.1, 1.25, 7], cone: 30, inner: 0.35, c: [1, 0.94, 0.8], i: 17 });
// THE INTRO's own cameras (intro.js; baked with the sun out, every light on and the chairs down: `day` in tools/nights/set.js). extra: lamps that are only in the picture; more: the other lamps, baked in and shining on people as well
const WARM = [1, 0.84, 0.62], DAYL = [1, 0.96, 0.90], dl = (at, to, i, c = DAYL, cone = 78) => ({ at, to, cone, soft: 0.5, c, i });
// (day: what comes in at the windows, and what comes back up off the floor onto the ceiling. PANES are the windows themselves, white with it: [x0, y0, z0, x1, y1, z1])
const DAYC = [0.86, 0.95, 1.0], up = (x, z, i) => ({ at: [x, 0.5, z], to: [x, 2.8, z + 0.01], cone: 84, soft: 0.5, c: [1, 0.93, 0.84], i });
const WINDOWS = [{ at: [1.0, 2.1, 7.5], to: [1.0, 0.2, 3.0], cone: 74, soft: 0.5, c: DAYC, i: 170 }, { at: [-3.1, 1.9, 6.0], to: [0.5, 0.2, 4.2], cone: 74, soft: 0.5, c: DAYC, i: 120 }];
export const PANES = [[-0.85, 1.1, 8.06, 2.75, 2.7, 8.08], [-3.72, 1.1, 3.6, -3.70, 2.5, 7.9]];
const BAR = { haze: [2, 7.95, 60, 0.8], sun: [-0.45, 0.75, 0.5], extra: [{ at: [-2.6, 1.9, 4.6], to: [5, 1.3, 4.2], cone: 60, soft: 0.5, c: DAYC, i: 330 }, up(2.6, 4.2, 26), up(6.1, 4.2, 12)], lamp: dl([3.4, 2.7, 4.2], [5.5, 1.0, 4.1], 90), more: [dl([4.7, 2.7, 1.9], [5.9, 0.9, 2.6], 60), dl([4.7, 2.7, 6.3], [5.9, 0.9, 5.6], 60), dl([1.2, 2.7, 4.3], [3.2, 0, 4.2], 46)] };
const FLOOR = { haze: [2, 7.95, 60, 0.8], sun: [-0.45, 0.75, 0.5], extra: [...WINDOWS, up(1.4, 0.5, 30), up(-1.6, 4.0, 30), up(1.2, 5.4, 26)], lamp: dl([1.8, 2.75, -2.0], [1.9, 0, -1.0], 90), more: [dl([1.2, 2.75, 1.6], [1.0, 0, 2.2], 100), dl([-1.8, 2.75, -1.0], [-1.9, 0, -0.6], 90), dl([3.6, 2.7, 4.1], [5.0, 0.6, 4.1], 80)] };
// (haze: what's past there, [x or z, where it starts, where it's all you see, how lit what's there is]: a garden of a bright day, as a camera indoors sees it. beyond: the room on the far side of a window, lit)
const CONS = { sun: [-0.5, 0.8, 0.35], haze: [2, 16.3, 44, 2.6], beyond: [2, 7.85, 0.55], extra: [{ at: [-4.6, 2.2, 15.7], to: [-4.4, 0.3, 11.0], cone: 76, soft: 0.6, c: DAYC, i: 105 }, { at: [0.4, 2.2, 15.7], to: [-1.0, 0.3, 11.0], cone: 76, soft: 0.6, c: DAYC, i: 105 }, up(-4.4, 12.0, 34), up(-0.8, 12.0, 30)], lamp: dl([-5.3, 2.9, 12.6], [-3.8, 0, 11.4], 46), more: [dl([-1.5, 2.9, 12.4], [-1.5, 0, 11.6], 46)] };
const REST = { extra: [up(-23, -6.8, 90), up(-25.5, 0.5, 60), up(-23, 7.0, 50)], sun: [0.5, 0.75, 0.45], lamp: dl([-17.9, 3.4, 2.4], [-18.3, 0, 1.9], 190, DAYL, 82), more: [dl([-20.6, 3.4, -0.5], [-20.8, 0, -1.0], 190, DAYL, 82), dl([-22.5, 3.4, 2.5], [-23.0, 0, 2.0], 190, DAYL, 82), dl([-17.5, 3.4, -3.0], [-18.0, 0, -3.5], 170, DAYL, 82)] };
export const SUN = [5.5, 4.9, 3.9], DAYSKY = [1.3, 1.55, 1.9], AIR = [1.9, 2.3, 2.8], DAYS = {
  dbar: { ...BAR, eye: [1.45, 2.05, 4.62], to: [5.6, 1.34, 4.12] },
  dfloor: { ...FLOOR, eye: [1.7, 1.42, -3.4], to: [2.8, 1.16, 1.6] },
  dcons: { ...CONS, eye: [-6.9, 1.6, 13.5], to: [-2.2, 1.15, 10.9] },
  drest: { ...REST, eye: [-16.2, 1.6, 4.2], to: [-20.6, 1.0, -0.2] },
  // EVERY SHOT OF THE INTRO HAS ITS OWN PLACE TO STAND (the owner, 2027-01-02: no angle twice, unless it's the same shot going on). BAR, FLOOR: how the rooms are lit
  dron: { ...BAR, eye: [4.12, 1.60, 5.15], to: [5.55, 1.42, 4.02] }, dpour: { ...BAR, eye: [4.30, 1.72, 2.55], to: [5.45, 1.20, 4.15] }, dsing: { ...BAR, eye: [3.75, 1.95, 6.55], to: [5.60, 1.28, 4.0] }, dsmile: { ...BAR, eye: [4.42, 1.44, 4.10], to: [5.55, 1.56, 4.10] },
  dlew: { ...CONS, eye: [-5.95, 1.50, 10.15], to: [-4.55, 1.28, 12.3] }, dkids: { ...CONS, eye: [-1.10, 1.12, 12.75], to: [-3.6, 0.92, 10.9] },
  dcarry: { ...FLOOR, eye: [1.30, 1.05, 3.05], to: [2.75, 1.10, 0.1] }, dserve: { ...FLOOR, eye: [-0.55, 1.55, -2.6], to: [2.2, 1.16, 0.35] }, dpest: { ...FLOOR, eye: [2.75, 1.46, 1.25], to: [1.95, 1.22, -1.1] },
  // (the pub of an afternoon, all of it going on at once: who's in, the bar from behind it, four friends by the window, dinner)
  dbusy: { ...FLOOR, eye: [-3.05, 2.25, 6.9], to: [2.9, 0.85, 1.2] }, dqueue: { ...FLOOR, extra: [...FLOOR.extra, up(6.1, 4.2, 18)], eye: [5.90, 1.74, 1.85], to: [4.75, 1.28, 4.9] }, dcheers: { ...CONS, eye: [-4.30, 1.50, 11.85], to: [-4.05, 1.00, 15.0] }, ddine: { ...REST, eye: [-20.75, 1.52, 2.55], to: [-23.1, 0.92, 0.3] },
  ddoor: { haze: [2, -14.6, -24, 1.6], eye: [1.35, 1.35, -8.45], to: [2.85, 1.12, -11.2], sun: [0.3, 0.75, -0.5], lamp: dl([3.2, 2.45, -9.9], [3.3, 0, -11.0], 70), more: [dl([2.2, 2.45, -10.4], [2.3, 0, -10.8], 50)] },
  dbens: { ...REST, eye: [-21.3, 1.46, 2.9], to: [-18.9, 1.24, 0.4] },
  dshut: { eye: [1.45, 1.92, 1.55], to: [5.6, 1.30, 4.15], lamp: BAR.lamp, more: BAR.more },
  // (and the one off somebody's phone, of an evening: the way through to the back, past the end of the bar)
  dback: { eye: [3.0, 1.52, 8.0], to: [7.2, 0.72, 7.05], lamp: { at: [5.4, 2.7, 7.4], to: [6.0, 0, 7.3], cone: 76, soft: 0.14, c: WARM, i: 60 }, more: [{ at: [8.0, 2.4, 6.6], to: [8.0, 0, 6.2], cone: 76, soft: 0.1, c: [0.85, 0.94, 1], i: 34 }, { at: [3.2, 2.7, 7.0], to: [3.8, 0, 7.4], cone: 76, soft: 0.14, c: WARM, i: 40 }] },
};
