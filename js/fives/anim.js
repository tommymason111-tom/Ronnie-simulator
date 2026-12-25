// 5-A-SIDE: HOW EVERYBODY MOVES. One Body for each person on the pitch: their own avatar (main.js SquadPuppet: their own body, clothes and
// hands), driven by the match's state (js/fives/sim.js) and nothing else, so a live match, a replay and somebody else's phone all draw the same.
//   - running about (any speed, any direction): js/gait.js, whose planted feet are locked to the pitch. It's told how fast they're DRAWN moving
//   - kicks, passes, pokes and step-overs: the gait's own leg borrowed (its ankle sent to the ball and through it), then handed back
//   - falls, slides, dives, headers, the worm: whole-body key poses (POSES, CLIPS), crossfaded from however they were, the lowest bit of their
//     real skin kept on the floor (points()), so nobody floats and nobody sinks, whatever shape they are. No physics: a replay is the same again
//   - what the arms, chest and head do over a run (a signature move, a cheer, the keeper's stance, a mouthful): lay()
// An act is always started from the match's own clock for it (m.t), never from 0: online it can arrive part way through.
// Nothing is made per frame here.
import * as THREE from 'three';
import { Gait } from '../gait.js';
import { PITCH } from './sim.js';

const { sin, cos, abs, min, max, hypot, atan2, PI, sign, floor, sqrt, exp } = Math, D = PI / 180, TAU = PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, ramp = (t, a, b) => sm((t - a) / (b - a)), wrap = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
const bell = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
export const PARTS = ['pelvis', 'chest', 'head', 'uArmL', 'lArmL', 'uArmR', 'lArmR', 'uLegL', 'lLegL', 'uLegR', 'lLegR'];
const NP = PARTS.length, LEGS = [7, 8, 9, 10], LEG = ['uLegL', 'lLegL', 'uLegR', 'lLegR'], FN = NP * 4 + 2;      // (a pose: 11 turns, then how far each foot's pointed)
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _e = new THREE.Euler();
const IN = PITCH.W - 0.55, OUT = PITCH.W + 0.72;      // (the gate, half way along each side, from in here and from out there)
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

// ---- KEY POSES, as seen from the way they face: x to their left, y up, z ahead. p, c, h: the hips, chest and head [lean forward, turn about
// their own spine, lean to their right], degrees. al, ar: upper arm then forearm, which way each points; ll, lr: thigh then shin. fl, fr: toes
// pointed (radians). w: the lot turned over [x, y, z]. Only one of al/ar given: the other's its mirror (ll/lr the same)
const HANG = [0.14, -1, 0.05, 0.1, -1, 0.3], POST = [0.04, -1, 0.02, 0.03, -1, -0.04];
const POSES = {
  stand: {},
  // over they go, forwards
  ff1: { p: [30, 0, 4], c: [42, 0, 4], h: [10, 0, 0], al: [0.55, -0.45, 0.9, 0.3, -0.35, 1], ar: [-0.5, -0.6, 0.8, -0.25, -0.4, 1], ll: [0.05, -0.9, -0.35, 0, -0.5, -0.85], lr: [-0.05, -1, 0.1, 0, -0.8, -0.6], fl: 0.5, fr: 0.3 },
  ff2: { p: [80, 0, 3], c: [68, 0, 3], h: [45, 0, 0], al: [0.75, -0.35, 0.6, 0.2, -0.15, 1], ll: [0.1, -0.15, -1, 0.08, 0.55, -0.85], lr: [-0.1, -0.1, -1, -0.08, 0.25, -1], fl: 0.6, fr: 0.6 },
  ff3: { p: [89, 0, 0], c: [87, 0, 0], h: [78, 38, 0], al: [0.85, -0.08, 0.55, 0.1, -0.05, 1], ar: [-0.95, -0.08, 0.2, -0.4, -0.05, 1], ll: [0.14, -0.03, -1, 0.16, -0.03, -1], lr: [-0.14, 0, -1, -0.17, -0.05, -1], fl: 0.8, fr: 0.8 },
  fu1: { p: [74, 0, 0], c: [62, 0, 0], h: [25, 0, 0], al: [0.2, -1, 0.14, 0.06, -1, 0.08], ll: [0.1, -1, -0.06, 0.08, -0.1, -1], fl: 0.8, fr: 0.8 },
  fu2: { p: [20, 0, 0], c: [30, 0, 0], h: [6, 0, 0], al: [0.2, -0.75, 0.6, 0.02, -0.55, 0.8], ar: [-0.25, -1, 0.1, -0.1, -1, 0.35], ll: [0.1, -0.2, 1, 0.05, -1, -0.1], lr: [-0.08, -1, -0.05, -0.06, -0.22, -1], fr: 0.8 },
  fu3: { p: [16, 0, 0], c: [26, 0, 0], h: [8, 0, 0], al: [0.18, -0.95, 0.3, 0.05, -0.8, 0.6], ll: [0.06, -0.88, 0.5, 0.03, -0.95, -0.25], lr: [-0.06, -0.95, 0.2, -0.04, -0.85, -0.45], fr: 0.4 },
  // ...backwards
  fb1: { p: [-28, 0, 0], c: [-18, 0, 0], h: [12, 0, 0], al: [0.8, 0.1, 0.55, 0.55, 0.5, 0.6], ar: [-0.8, 0, 0.6, -0.5, 0.5, 0.7], ll: [0.1, -0.75, 0.7, 0.05, -0.8, 0.6], lr: [-0.05, -1, 0.15, -0.05, -0.9, -0.2] },
  fb2: { p: [-60, 0, 0], c: [-42, 0, 0], h: [-2, 0, 0], al: [0.9, -0.45, -0.2, 0.7, -0.7, 0.1], ll: [0.15, 0.3, 1, 0.1, -0.15, 1], lr: [-0.12, 0.12, 1, -0.1, -0.6, 0.8] },
  fb3: { p: [-88, 0, 0], c: [-85, 0, 0], h: [-74, -22, 0], al: [0.9, -0.1, -0.3, 0.75, -0.1, -0.6], ar: [-0.95, -0.1, 0.1, -0.9, -0.08, 0.4], ll: [0.12, 0.5, 0.85, 0.08, -0.85, 0.5], lr: [-0.15, -0.02, 1, -0.2, -0.04, 1], fr: 0.4 },
  // (sat up, the seat on the floor and both feet flat by it; then rocked forward over them into a squat: the seat never hangs in the air on the way)
  bu1: { p: [-24, 0, 0], c: [6, 0, 0], h: [10, 0, 0], al: [0.35, -0.85, -0.45, 0.25, -0.95, -0.15], ar: [-0.3, -0.7, 0.4, -0.08, -0.25, 0.95], ll: [0.16, 0.76, 0.62, 0.05, -0.9, 0.42], lr: [-0.22, 0.7, 0.68, -0.1, -0.85, 0.52] },
  bu2: { p: [30, 0, 0], c: [44, 0, 0], h: [8, 0, 0], al: [0.25, -0.75, 0.6, 0.04, -0.6, 0.8], ar: [-0.3, -0.8, 0.5, -0.1, -0.7, 0.7], ll: [0.18, 0.3, 0.94, 0.06, -0.95, -0.3], lr: [-0.22, 0.28, 0.94, -0.1, -0.93, -0.35] },
  // ...and over and over (tucked, lying: turned about the way they went)
  ro: { p: [86, 0, 0], c: [80, 0, 0], h: [70, 0, 0], al: [0.35, -0.6, 0.6, -0.35, -0.75, 0.5], ll: [0.1, -0.5, -0.9, 0.08, 0.1, -1], lr: [-0.1, -0.35, -0.95, -0.08, 0.2, -1], fl: 0.5, fr: 0.5 },
  // THE KNEE. Down in instalments, then hold it and roll about
  fk0: { p: [-14, 0, 0], c: [-26, 0, 0], h: [-34, 0, 0], al: [0.75, 0.75, 0.2, 0.4, 1, 0.1], ll: [0.05, -0.8, 0.6, 0.03, -0.3, 0.95], lr: [-0.05, -1, 0.1, -0.04, -0.75, -0.65] },
  fk1: { p: [-80, 0, 0], c: [-66, 0, 0], h: [-48, 0, 0], al: [0.3, 0.35, 0.9, -0.15, 0.55, 0.8], ar: [-0.32, 0.35, 0.9, 0.3, 0.5, 0.8], ll: [0.05, 0.95, 0.42, 0.02, -0.4, 0.9], lr: [-0.12, 0.25, 0.95, -0.08, -0.75, 0.65] },
  // the slide: down on one side, one leg through, the other folded under, a hand behind
  sl1: { p: [-26, 0, -5], c: [-6, 14, -6], h: [6, 0, 0], al: [0.55, -0.1, 0.7, 0.35, 0.3, 0.8], ar: [-0.5, -0.8, -0.4, -0.35, -0.95, -0.1], ll: [0.04, -0.4, 1, 0.02, -0.25, 1], lr: [-0.4, -0.45, 0.8, 0.35, -0.35, -0.9], fl: 0.1, fr: 0.6 },
  sl2: { p: [-46, 0, -8], c: [-22, 12, -8], h: [2, 0, 0], al: [0.6, 0.05, 0.6, 0.4, 0.45, 0.75], ar: [-0.55, -0.7, -0.5, -0.5, -0.8, -0.35], ll: [0.05, 0.02, 1, 0.03, -0.05, 1], lr: [-0.5, -0.08, 0.85, 0.6, -0.12, -0.78], fl: 0, fr: 0.7 },
  sl3: { p: [0, 0, 0], c: [20, 0, 0], h: [4, 0, 0], al: [0.3, -0.7, 0.55, 0.1, -0.4, 0.9], ar: [-0.35, -0.95, 0, -0.2, -1, 0.15], ll: [0.08, -0.3, 1, 0.05, -1, 0], lr: [-0.1, -0.95, -0.25, -0.05, -0.35, -0.95], fr: 0.7 },
  // the keeper, full stretch to their left
  dv0: { p: [10, 0, 0], c: [20, 0, 0], h: [0, 0, 0], al: [0.5, -0.5, 0.7, 0.3, 0.3, 1], ll: [0.2, -0.75, 0.6, 0.12, -0.9, -0.5], lr: [-0.2, -0.85, 0.45, -0.12, -0.85, -0.55], w: [0, 0, -20] },
  dv1: { p: [0, 0, 0], c: [-4, 0, -6], h: [0, 0, 14], al: [0.2, 1, 0.2, 0, 1, 0.25], ar: [-0.05, 1, 0.35, 0.14, 1, 0.25], ll: [0.03, -1, 0.05, 0, -1, -0.2], lr: [-0.3, -0.85, 0.45, -0.1, -0.7, -0.7], fl: 0.7, fr: 0.5, w: [0, 0, -72] },
  dv2: { p: [0, 0, 0], c: [2, 0, -2], h: [4, 0, 8], al: [0.12, 1, 0.3, 0, 1, 0.35], ar: [-0.05, 1, 0.45, 0.14, 1, 0.4], ll: [0.02, -1, 0.12, 0, -1, -0.25], lr: [-0.12, -0.9, 0.4, -0.05, -0.8, -0.6], fl: 0.6, fr: 0.5, w: [0, 0, -89] },
  dv3: { p: [6, 0, 0], c: [20, 0, 0], h: [26, 0, 4], al: [0.1, 0, 1, -0.2, 0.55, 0.8], ar: [-0.1, -0.1, 1, 0.22, 0.45, 0.85], ll: [0.02, -0.55, 0.85, 0, -0.9, -0.45], lr: [-0.08, -0.7, 0.7, 0, -0.8, -0.6], fl: 0.4, fr: 0.4, w: [0, 0, -87] },
  dv4: { p: [18, 0, -10], c: [34, 0, -6], h: [12, 0, 0], al: [0.2, -0.8, 0.55, -0.2, -0.2, 0.95], ll: [0.1, -1, 0, 0.05, -0.15, -1], lr: [-0.12, -0.25, 1, -0.06, -1, -0.1], fl: 0.8 },
  // the header
  hd0: { p: [-6, 0, 0], c: [-17, 0, 0], h: [-14, 0, 0], al: [0.8, -0.2, -0.35, 0.55, -0.1, 0.6], ll: [0.06, -1, -0.25, 0.04, -0.6, -0.8], lr: [-0.06, -1, -0.1, -0.04, -0.7, -0.65], fl: 0.6, fr: 0.6 },
  hd1: { p: [10, 0, 0], c: [24, 0, 0], h: [30, 0, 0], al: [0.65, -0.55, -0.35, 0.35, -0.6, 0.45], ll: [0.06, -1, 0.12, 0.04, -0.8, -0.5], lr: [-0.06, -1, -0.05, -0.04, -0.75, -0.6], fl: 0.5, fr: 0.5 },
  hd2: { p: [8, 0, 0], c: [12, 0, 0], h: [6, 0, 0], al: [0.5, -0.8, 0.2, 0.25, -0.6, 0.7], ll: [0.08, -0.92, 0.35, 0.05, -0.92, -0.35], lr: [-0.08, -0.96, 0.2, -0.05, -0.88, -0.45], fl: 0.1, fr: 0.2 },
  // SIUUU
  su0: { p: [18, 0, 0], c: [30, 0, 0], h: [0, 0, 0], al: [-0.05, -0.8, 0.55, -0.6, -0.55, 0.5], ll: [0.12, -0.78, 0.6, 0.08, -0.85, -0.5], lr: [-0.12, -0.78, 0.6, -0.08, -0.85, -0.5] },
  su1: { p: [0, 0, 0], c: [-8, 0, 0], h: [-6, 0, 0], al: [0.55, 0.8, 0.1, 0.35, 1, 0.1], ll: [0.1, -1, -0.12, 0.06, -0.65, -0.75], lr: [-0.1, -1, 0.05, -0.06, -0.75, -0.65], fl: 0.6, fr: 0.6 },
  su2: { p: [2, 0, 0], c: [-9, 0, 0], h: [-14, 0, 0], al: [0.72, -0.72, -0.3, 0.55, -0.85, -0.25], ll: [0.42, -1, 0.12, 0.32, -1, -0.12], lr: [-0.42, -1, 0.12, -0.32, -1, -0.12] },
  // THE WORM: the wave goes down the body, four poses round and round
  wm0: { p: [92, 0, 0], c: [58, 0, 0], h: [34, 0, 0], al: [0.55, -0.85, 0.2, 0.1, -0.6, 0.9], ll: [0.08, -0.05, -1, 0.08, 0.35, -0.95], lr: [-0.08, -0.05, -1, -0.08, 0.35, -0.95], fl: 0.8, fr: 0.8 },
  wm1: { p: [78, 0, 0], c: [84, 0, 0], h: [52, 0, 0], al: [0.75, -0.4, 0.5, 0.1, -0.45, 0.95], ll: [0.08, 0.28, -1, 0.08, 0.6, -0.85], lr: [-0.08, 0.28, -1, -0.08, 0.6, -0.85], fl: 0.8, fr: 0.8 },
  wm2: { p: [114, 0, 0], c: [106, 0, 0], h: [78, 0, 0], al: [0.8, 0.1, 0.5, 0.1, -0.7, 0.8], ll: [0.08, -0.4, -1, 0.08, -0.1, -1], lr: [-0.08, -0.4, -1, -0.08, -0.1, -1], fl: 0.7, fr: 0.7 },
  wm3: { p: [108, 0, 0], c: [80, 0, 0], h: [50, 0, 0], al: [0.65, -0.6, 0.4, 0.1, -0.75, 0.75], ll: [0.08, -0.4, -1, 0.08, -0.3, -1], lr: [-0.08, -0.4, -1, -0.08, -0.3, -1], fl: 0.4, fr: 0.4 },
  // sat on the crate with a pie: the sin bin
  sit: { p: [-6, 0, 0], c: [10, 0, 0], h: [14, 0, 0], al: [0.2, -0.85, 0.35, -0.1, -0.3, 0.95], ll: [0.17, -0.02, 1, 0.08, -1, 0.1], lr: [-0.17, -0.02, 1, -0.08, -1, 0.1] },
  // jumping about after a goal: knees bent, up, down again. hop: arms in the air; hug: arms round whoever scored
  hp0: { p: [16, 0, 0], c: [24, 0, 0], h: [-8, 0, 0], al: [0.55, -0.55, 0.35, 0.3, 0.6, 0.5], ll: [0.12, -0.84, 0.55, 0.06, -0.84, -0.5], lr: [-0.12, -0.84, 0.55, -0.06, -0.84, -0.5] },
  hp1: { p: [-2, 0, 0], c: [-8, 0, 0], h: [-14, 0, 0], al: [0.42, 0.95, 0.1, 0.12, 1, 0.08], ll: [0.09, -1, 0.06, 0.05, -0.86, -0.5], lr: [-0.09, -1, -0.04, -0.05, -0.9, -0.42], fl: 0.7, fr: 0.6 },
  hg0: { p: [14, 0, 0], c: [26, 0, 0], h: [-6, 0, 0], al: [0.5, -0.2, 0.85, -0.28, 0.16, 0.95], ar: [-0.42, -0.02, 0.9, 0.35, 0.05, 0.93], ll: [0.13, -0.86, 0.5, 0.06, -0.86, -0.48], lr: [-0.13, -0.86, 0.5, -0.06, -0.86, -0.48] },
  hg1: { p: [4, 0, 0], c: [10, 0, 0], h: [-10, 0, 0], al: [0.5, 0.05, 0.85, -0.3, 0.1, 0.95], ar: [-0.45, 0.12, 0.88, 0.35, 0, 0.93], ll: [0.1, -1, 0.02, 0.05, -0.85, -0.52], lr: [-0.1, -1, -0.08, -0.05, -0.8, -0.6], fl: 0.7, fr: 0.7 },
  // on their knees, arms out: a goal
  kn1: { p: [-14, 0, 0], c: [-22, 0, 0], h: [-26, 0, 0], al: [0.85, 0.25, 0.25, 0.75, 0.65, 0.2], ll: [0.16, -1, 0.3, 0.1, 0.02, -1], lr: [-0.16, -1, 0.3, -0.1, 0.02, -1], fl: 0.9, fr: 0.9 },
};
// ---- CLIPS: [when, pose, how it eases in: s smooth, o fast then slow (a landing), i slow then fast, l even]. jump: [off the floor, back down, how
// high]. loop: round again. m: its mirror's made too (a name ending ~)
const CLIPS = {
  fallF: { k: [[0.16, 'ff1', 'i'], [0.36, 'ff2', 'i'], [0.52, 'ff3', 'o']] },
  fallB: { k: [[0.15, 'fb1', 'i'], [0.34, 'fb2', 'i'], [0.5, 'fb3', 'o']] },
  fallR: { k: [[0.14, 'ff1', 'i'], [0.32, 'ro', 'l'], [0.44, 'ro+90', 'l'], [0.56, 'ro+180', 'l'], [0.7, 'ro+270', 'l'], [0.9, 'ff3', 'o']], m: 1 },
  flop: { k: [[0.16, 'fk0', 'o'], [0.34, 'fk0', 'l'], [0.52, 'fb2', 'i'], [0.68, 'fk1', 'o'], [0.95, 'fk1+28', 's'], [1.3, 'fk1-28', 's'], [1.65, 'fk1+22', 's'], [2, 'fk1', 's']] },
  upF: { k: [[0.18, 'fu1', 's'], [0.34, 'fu2', 's'], [0.46, 'fu3', 's'], [0.56, 'stand', 's']] },
  upB: { k: [[0.16, 'bu1', 's'], [0.32, 'bu2', 's'], [0.45, 'fu3', 's'], [0.56, 'stand', 's']] },
  slide: { k: [[0.12, 'sl1', 'o'], [0.26, 'sl2', 's'], [0.55, 'sl2', 'l'], [0.76, 'sl3', 's'], [0.95, 'stand', 's']], m: 1 },
  dive: { k: [[0.07, 'dv0', 'o'], [0.26, 'dv1', 's'], [0.46, 'dv2', 's'], [0.68, 'dv3', 'o'], [0.95, 'dv3', 'l'], [1.16, 'dv4', 's'], [1.36, 'fu3', 's'], [1.5, 'stand', 's']], jump: [0.05, 0.5, 1], m: 1 },
  header: { k: [[0.02, 'hd0', 'o'], [0.075, 'hd1', 's'], [0.2, 'hd1', 'l'], [0.36, 'hd2', 's'], [0.52, 'stand', 's']], jump: [-0.12, 0.34, 1] },
  siu: { k: [[0.16, 'su0', 'o'], [0.36, 'su1', 'o'], [0.56, 'su1', 'l'], [0.68, 'su2', 'o'], [1.05, 'su2', 'l']], jump: [0.18, 0.66, 0.34], spin: [0.2, 0.64, 1] },
  worm: { k: [[0.14, 'wm0', 's'], [0.28, 'wm1', 's'], [0.42, 'wm2', 's'], [0.56, 'wm3', 's']], loop: 0.56, m: 0 },
  hop: { k: [[0.1, 'hp0', 's'], [0.24, 'hp1', 'o'], [0.4, 'hp1', 'l'], [0.56, 'hp0', 's']], loop: 0.56, jump: [0.14, 0.5, 0.2] },
  hug: { k: [[0.1, 'hg0', 's'], [0.24, 'hg1', 'o'], [0.4, 'hg1', 'l'], [0.56, 'hg0', 's']], loop: 0.56, jump: [0.14, 0.5, 0.15] },
  sit: { k: [[0.01, 'sit', 'l']] },
  knees: { k: [[0.2, 'fu2', 's'], [0.34, 'kn1', 'o']] },
};
const EASE = { s: sm, l: (x) => x, o: (x) => 1 - (1 - x) * (1 - x), i: (x) => x * x };
const flip = (a) => [-a[0], a[1], a[2], -a[3], a[4], a[5]];
function mirrorPose(P) { const t = (a) => (a ? [a[0], -a[1], -a[2]] : a), { al, ar, ll, lr } = sided(P); return { p: t(P.p), c: t(P.c), h: t(P.h), al: flip(ar), ar: flip(al), ll: flip(lr), lr: flip(ll), fl: P.fr, fr: P.fl, w: t(P.w) }; }
const sided = (P) => { const al = P.al || (P.ar ? flip(P.ar) : HANG), ll = P.ll || (P.lr ? flip(P.lr) : POST); return { al, ar: P.ar || flip(al), ll, lr: P.lr || flip(ll) }; };
const turn = (a, q) => (a ? q.setFromAxisAngle(Z, a[2] * D).multiply(_q3.setFromAxisAngle(X, a[0] * D)).multiply(_q3.setFromAxisAngle(Y, a[1] * D)) : q.identity());
// a key pose worked out for one body (its own bind: arms out or arms down)
function compile(rag, name) {
  const mir = name.endsWith('~'), base = mir ? name.slice(0, -1) : name, m = /^(\w+?)([+-]\d+)$/.exec(base); let P = POSES[m ? m[1] : base]; if (!P) throw new Error('fives pose ' + name);
  if (m) P = { ...P, ...sided(P), w: [0, 0, +m[2]] }; if (mir) P = mirrorPose(P);
  const S = sided(P), out = new Float32Array(FN), W = new THREE.Quaternion().setFromEuler(_e.set(...(P.w || [0, 0, 0]).map(a => a * D)));
  const put = (i, q) => { _q2.copy(W).multiply(q).normalize().toArray(out, i * 4); }, limb = (i, a, o) => { _v.set(a[o], a[o + 1], a[o + 2]).normalize(); put(i, _q.setFromUnitVectors(rag.parts[PARTS[i]].def.dir, _v)); };
  put(0, turn(P.p, _q)); put(1, turn(P.c || P.p, _q)); put(2, turn(P.h, _q)); limb(3, S.al, 0); limb(4, S.al, 3); limb(5, S.ar, 0); limb(6, S.ar, 3); limb(7, S.ll, 0); limb(8, S.ll, 3); limb(9, S.lr, 0); limb(10, S.lr, 3);
  out[NP * 4] = P.fl || 0; out[NP * 4 + 1] = P.fr || 0; return out;
}

// the outermost points of each part of their real skin, so a body lying down lies ON the pitch: ten directions a part, once per model
const POINTS = new Map(), DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7]];
// (and each foot's own, from its ankle, which turns: the sole, its corners, the back of the heel, the ends of the toes)
const SOLE = [[0, -1, 0], [0, -0.7, 0.7], [0, -0.7, -0.7], [0, 0, 1], [0, 0, -1], [0, 0.6, 0.8], [0.5, -0.8, 0.35], [-0.5, -0.8, 0.35], [0.5, -0.8, -0.35], [-0.5, -0.8, -0.35]], FEET = ['lLegL', 'lLegR'];
export function points(rag) {
  const key = rag.modelKey || rag; let r = POINTS.get(key); if (r) return r;
  const n = PARTS.length, ND = DIRS.length, best = new Float32Array((n + 2) * ND).fill(-1e9), out = new Float32Array((n + 2) * ND * 3), feet = FEET.map(f => (rag.footAxes && rag.footAxes[f] && rag.footBone && rag.footBone[f] != null ? rag.footAxes[f].ankle : null)), defs = PARTS.map(p => rag.parts[p].def);
  for (let i = 0; i < n; i++) for (let d = 0; d < ND; d++) { const e = d % 2 ? defs[i].a : defs[i].b, t = defs[i].t || 0.06; out[(i * ND + d) * 3] = e.x - defs[i].center.x; out[(i * ND + d) * 3 + 1] = e.y - defs[i].center.y - t; out[(i * ND + d) * 3 + 2] = e.z - defs[i].center.z; }
  const geo = rag.qlod ? rag.qlod.base : rag.mesh && rag.mesh.geometry, P = geo && geo.attributes.position, SI = geo && geo.attributes.skinIndex, co = rag.rig && rag.rig.coarse;
  if (P && SI && !P.isInterleavedBufferAttribute) {
    // (which part each bone goes with: its own, or, a hand or a foot or one of the spine's, the nearest)
    const nb = co ? co.length : (rag.bones || []).length, part = new Int8Array(nb).fill(-1), list = rag.list.map(p => PARTS.indexOf(p.name)), seg = new THREE.Line3(), at = rag.rig && rag.rig.centre, nm = (rag.rig && rag.rig.names) || [];
    for (let b = 0; b < nb; b++) { const c = co ? co[b] : b, f = feet[0] && (c === rag.footBone[FEET[0]] || nm[c] === 'toe_l') ? 0 : feet[1] && (c === rag.footBone[FEET[1]] || nm[c] === 'toe_r') ? 1 : -1; if (f >= 0) { part[b] = n + f; continue; } if (c < list.length) { part[b] = list[c]; continue; } if (!at || !at[c]) continue; let bd = 1e9; for (let i = 0; i < n; i++) { seg.set(defs[i].a, defs[i].b); const q = seg.closestPointToPoint(at[c], true, _v).distanceToSquared(at[c]); if (q < bd) { bd = q; part[b] = i; } } }
    const pa = P.array, sa = SI.array;
    for (let v = 0, N = P.count; v < N; v += 2) { const i = part[sa[v * 4]]; if (i === undefined || i < 0) continue; const ft = i >= n, c = ft ? feet[i - n] : defs[i].center, x = pa[v * 3] - c.x, y = pa[v * 3 + 1] - c.y, z = pa[v * 3 + 2] - c.z;
      for (let d = 0; d < ND; d++) { const w = ft ? SOLE[d] : DIRS[d], q = x * w[0] + y * w[1] + z * w[2], k = i * ND + d; if (q > best[k]) { best[k] = q; out[k * 3] = x; out[k * 3 + 1] = y; out[k * 3 + 2] = z; } } }
  }
  // (from the middle of the shin to the ankle, for a foot that has skin of its own)
  const ank = feet.map((a, f) => { const c = defs[PARTS.indexOf(FEET[f])].center; return a && best[(n + f) * ND] > -1e8 ? [a.x - c.x, a.y - c.y, a.z - c.z] : null; });
  r = { out, n: n * ND, ND, ank }; POINTS.set(key, r); return r;
}

const FIN = { L: 'lArmL', R: 'lArmR' };
export class Body {
  constructor(p, slot) {
    this.p = p; this.c = p.c; this.slot = slot; const r = this.r = p.c.rag; this.kH = r.height / 1.68;
    this.g = this.c.gait || (this.c.gait = new Gait(this.c)); r.constrain = null;
    this.x = 0; this.z = 0; this.yaw = 0; this.yawV = 0; this.vx = 0; this.vz = 0; this.sp = 0; this.first = true; this.lk = { y: 0, p: 0 };
    this.poses = new Map(); this.act = ''; this.at = 0; this.clip = null; this.ct = 0; this.k = 1; this.kd = 0.2;      // (k: how far from the pose it's coming from into the one it's in)
    this.from = new Float32Array(FN); this.fbob = 0; this.cur = new Float32Array(FN); this.jump = 0; this.gm = 1;
    this.kick = { on: 0, t: 0, i: 0, by: 0, kind: 'kick', dir: 0 }; this.n = 0; this.w = {}; for (const k of LAYS) this.w[k] = 0;
    this.fk = r.defs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })); this.pi = PARTS.map(n => r.defs.indexOf(r.parts[n].def));
    this.palm = { L: new THREE.Vector3(), R: new THREE.Vector3() }; this.face = 0; this.shimmy = 0; this.t = slot * 0.37; this.hue = 0; this.sat = false; this.stay = null; this.emoting = null; this.hx = this.hz = 0; this.party = ''; this.turnTo = null; this.spot = null; this.lift = -1; this.wide = this.seat = this.off = 0; this.gm = null; this.hd = {};      // (hd: palmOf each hand. seat: how far along the bench, sent off after somebody else. lift: how long they've been at lifting the cup, wide: how much further out to reach for their palms to be on its handles (view.js carry). spot: stood exactly there, whatever the match says: the line-up at the end)
    // (hx, hz: how far the view's put them from the match's place for them, round whoever's scored; party: jumping about, and how)
  }
  get ready() { return !!(this.r.modelLoaded && this.r.mesh); }
  // everything this body needs worked out before play: call till it says true, a bit at a time
  *prepare() { points(this.r); yield; for (const n in CLIPS) { const C = CLIPS[n]; for (const k of C.k) { this.pose(k[1]); if (C.m) this.pose(k[1] + '~'); } yield; } }
  // every move done once out of sight, a frame of each: nothing about a body is for the first time in play. ctx: a stand-in match's
  *rehearse(ctx, sig) {
    const m = { slot: this.slot, id: (this.p.p && this.p.p.char) || '', x: this.slot, z: 0, vx: 0, vz: 0, face: 0, act: 'run', t: 0, side: this.slot > 4 ? 1 : 0, keeper: this.slot % 5 === 0, out: 0, stun: 0, sig: 0, sk: sig[1], sl: sig[2], hs: 0, dx: 1, dt: 0.3, stam: 1 };
    const go = (act, t, o) => { m.act = act; m.t = t; m.sig = act === 'sig' ? max(0.1, m.sl - t) : 0; m.sc = act === 'eat' ? 'burger' : ''; Object.assign(m, o); this.step(1 / 60, m, ctx); }; for (const a of ['run', 'kick', 'pass', 'header', 'slide', 'fall', 'up', 'sig', 'dive', 'hold', 'throw', 'poke', 'skill', 'barge', 'eat', 'cheer', 'sulk', 'run']) { go(a, 0, { vz: a === 'run' || a === 'sig' ? 4 : 0 }); go(a, 0.1, null); yield; go(a, 0.3, null); yield; }
    { go('run', 0, { stun: 0.9 }); m.stun = 0; yield; this.first = true; go('run', 0, { out: 5 }); m.out = 0; yield; go('eat', 0.1, { sc: 'can' }); yield; } go('run', 0, null); this.fresh();
  }
  // as if they'd just walked on (a new match, a replay, back from one)
  fresh() { this.first = true; this.off = 0; this.act = ''; this.at = 0; this.clip = null; this.ct = 0; this.k = 1; this.jump = 0; this.dvOn = this.siu = this.flop = false; this.kick.on = 0; this.stunMax = 0; this.hx = this.hz = 0; this.party = ''; this.lift = -1; this.wide = 0; this.turnTo = this.spot = null; this.lk.y = this.lk.p = 0; for (const k of LAYS) this.w[k] = 0; this.c.crouchK = 0; this.g.reset = true; }
  pose(n) { let p = this.poses.get(n); if (!p) this.poses.set(n, p = compile(this.r, n)); return p; }

  // ---- where they're drawn: the match's place for them, eased, moving at the speed they really move (so the feet have real ground to cover)
  place(dt, m, ctx) {
    const S = this.spot, tx = S ? S.x : m.x + (m.ox || 0) + this.hx, tz = S ? S.z : m.z + (m.oz || 0) + this.hz + (m.out > 0 ? this.seat : 0), face = this.turnTo === null ? m.face : this.turnTo; let ex = tx - this.x, ez = tz - this.z; const far = hypot(ex, ez);
    if (this.first || far > 3.6 || !(dt >= 0)) { this.first = false; this.x = tx; this.z = tz; this.yaw = face; this.yawV = 0; this.vx = S ? 0 : m.vx || 0; this.vz = S ? 0 : m.vz || 0; this.r.placeAt(tx, tz, face); this.g.reset = true; this.g.hard = far > 3.6; this.sp = hypot(this.vx, this.vz); return; }
    const px = this.x, pz = this.z, mvx = S ? 0 : m.vx || 0, mvz = S ? 0 : m.vz || 0; this.x += mvx * dt; this.z += mvz * dt; ex = tx - this.x; ez = tz - this.z; let k = 1 - exp(-11 * dt); const e = hypot(ex, ez), lim = (2.6 + e * 5) * dt; if (e * k > lim) k = lim / e;
    this.x += ex * k; this.z += ez * k;
    if (dt > 1e-4) { const q = 1 - exp(-dt * 22), nx = (this.x - px) / dt, nz = (this.z - pz) / dt; this.vx += (nx - this.vx) * q; this.vz += (nz - this.vz) * q; } this.sp = hypot(this.vx, this.vz);
    // which way they're turned: the match's way, but anybody drifting about without the ball keeps their eyes (and their front) on it: back-pedalling and side-steps
    let to = face; if (ctx.play && !ctx.has && !m.keeper && m.act === 'run' && !(m.sig > 0) && m.out <= 0) { const v = this.sp; this.side_ = this.side_ ? v < 3.1 : v < 2.3; if (this.side_) { const a = atan2(ctx.bx - this.x, ctx.bz - this.z), d = wrap(a - face); to = v < 0.5 ? a : face + clamp(d, -1.9, 1.9) * (1 - ramp(v, 2.2, 3.1)); } }
    const K = m.act === 'dive' || m.act === 'fall' ? 60 : 190, st = min(dt, 0.04), dy = wrap(to - this.yaw); this.yawV += (K * dy - 2 * sqrt(K) * this.yawV) * st; this.yawV = clamp(this.yawV, -13, 13); this.yaw = wrap(this.yaw + this.yawV * st);
  }

  // ---- what they're doing: which clip (if any) and where in it
  begin(m, ctx) {
    const was = this.act, a = m.act, t = m.t || 0; this.act = a; this.at = t; this.n++;
    if (a === 'kick' || a === 'pass' || a === 'poke' || a === 'skill') this.startKick(m, ctx, a, t);
    if (a === 'fall') { const fw = this.sp > 0.8 ? cos(atan2(this.vx, this.vz) - this.yaw) : (this.slot + this.n) % 2 ? 1 : -1, s = (this.slot + floor(m.x * 7)) & 1; this.fall = this.flop ? 'flop' : fw < -0.2 ? 'fallB' : this.sp > 4.2 && s ? (m.x > 0 ? 'fallR' : 'fallR~') : 'fallF'; this.flop = false; }
    if (a === 'slide') this.sl = (this.slot + this.n) & 1 ? 'slide' : 'slide~';
    if (a === 'dive') { this.dv = (m.dx || 1) * cos(m.face) > 0 ? 'dive' : 'dive~'; this.dvT = t; const T = m.dt || 0.35, y = ctx.by + ctx.bvy * T - 4.9 * T * T; this.air = y > 0.85 ? 0.3 + 0.42 * clamp(y - 0.85, 0, 1) : 0.06; this.dvOn = true; }
    if (a === 'header') this.air = clamp(ctx.by - this.r.height * 0.93, 0.04, 0.5);
    if (a === 'sig' && m.sk === 'rocket' && was !== 'kick' && t < 0.5) this.siu = true;
  }
  want(m, ctx) {
    const a = this.act, t = this.at;
    if (m.out > 0 && this.off === 3) { this.sat = true; return ['sit', 1]; } this.sat = false;
    if (a === 'fall') return [this.fall || 'fallF', t]; if (a === 'up') return [this.fall === 'fallB' || this.fall === 'flop' ? 'upB' : 'upF', t];
    if (a === 'slide') return [this.sl || 'slide', t]; if (a === 'header') return ['header', t];
    // (a dive goes on to the ground and back up again whatever the match calls it by then: it's a catch, and they're holding it, in mid air)
    if (this.dvOn) { if (a === 'dive' || a === 'hold' || a === 'run') { if (this.dvT < 1.5 && !(a === 'run' && this.sp > 3)) return [this.dv, this.dvT]; } this.dvOn = false; }
    if (a === 'slide_' || (this.clip && this.clip.startsWith('slide') && a === 'run' && this.ct < 0.95 && this.sp < 3.4)) return [this.clip || 'slide', this.ct];
    if (this.party && this.sp < 1.3 && (this.spot || a === 'run' || a === 'cheer')) return [this.party, this.party === 'knees' ? this.knT = this.clip === 'knees' ? this.knT + ctx.dt : 0 : ctx.pt + (this.party === 'hop' ? this.slot * 0.17 : 0)];
    if (a === 'sig') { if (m.sk === 'worm') return ['worm', this.wormT]; if (m.sk === 'rocket' && this.siu) { if (t < 1.02) return ['siu', t]; this.siu = false; } }
    return null;
  }

  // sent off, or gone for the ball: the match has them on the bench there and then. Here they take the card, trudge off to the gate and sit down (up again and stood at the gate by
  // the time they're due back); or they run out and along the outside of the fence for it, and back. Somebody else's place, handed to everything below as if it was the match's
  // off: 0 on the pitch, 1 going to the gate, 2 outside it, 3 sat down
  away(dt, m, ctx) {
    const s = m.x < 0 ? -1 : 1, bin = !m.fetch; let G = this.gm; if (!G) G = this.gm = { ...m }; if (!(dt >= 0)) dt = 0;
    if (!this.off) { Object.assign(G, m); G.sig = G.stun = G.down = G.out = G.dx = 0; G.sc = ''; this.off = 1; this.wait = bin ? 1.5 : 0.25; this.offz = ctx.bz < 0 ? -1 : 1; G.x = this.x; G.z = this.z; G.face = this.yaw; if (this.first) { this.off = bin && m.out > 1.7 && ctx.crate !== false ? 3 : 2; G.x = s * OUT; G.z = 0; } }
    const up = m.out < 1.7, z = m.z + this.seat; if (this.off === 3) { if (bin && !up) return m; this.off = 2; G.x = m.x; G.z = z; }
    let tx = s * IN, tz = 0; if (this.off === 1) { if ((this.wait -= dt) > 0) { tx = G.x; tz = G.z; } else if (hypot(tx - G.x, G.z) < 0.12) { this.off = 2; G.x = s * OUT; G.z = 0; this.first = true; } }      // (through the gate: they're the other side of it)
    if (this.off === 2) { if (!bin) { tx = s * OUT; tz = this.offz * clamp(m.out * 5 - 1.5, 0, 7.5); } else if (up) { tx = s * OUT; tz = this.seat * 0.8; } else { tx = m.x; tz = z; } }
    const dx = tx - G.x, dz = tz - G.z, d = hypot(dx, dz), v = min(bin ? 3 : 5.6, d * 6), k = d > 1e-3 ? min(1, v * dt / d) : 0; G.vx = d > 1e-3 ? dx / d * v : 0; G.vz = d > 1e-3 ? dz / d * v : 0; G.x += dx * k; G.z += dz * k; if (d > 0.3) G.face = atan2(dx, dz); else if (this.off === 2) G.face = -s * PI / 2;
    if (this.off === 2 && bin && !up && d < 0.12 && ctx.crate !== false) this.off = 3;      // (stood by it till there's something to sit on)
    if (this.off === 1 && this.wait > 0 && (m.act === 'slide' || m.act === 'fall' || m.act === 'up')) { G.act = m.act; G.t = m.t; } else { G.t = G.act === 'run' ? G.t + dt : 0; G.act = 'run'; } return G;
  }
  step(dt, m, ctx) {
    if (m.out > 0) m = this.away(dt, m, ctx); else if (this.off) { this.off = 0; this.first = true; }
    const r = this.r, c = this.c, P = r.pose; if (!r.modelLoaded) return; this.t += dt; c.t = (c.t || 0) + dt; ctx.has = ctx.owner === this.slot; this.id = m.id;
    this.place(dt, m, ctx); r.root.x = this.x; r.root.z = this.z; r.yaw = this.yaw; r.moveVel.set(this.vx, 0, this.vz);
    // the act's own clock is the match's, smoothed over its ticks
    const t = m.t || 0; if (m.act !== this.act || t < this.at - 0.12) this.begin(m, ctx); else { this.at += dt; if (abs(this.at - t) > 0.1) this.at = t; else this.at += (t - this.at) * 0.25; }
    if (this.dvOn) this.dvT += dt; if (m.act === 'sig' && m.sk === 'worm') this.wormT = (this.wormT || 0) + dt * (0.7 + 0.12 * min(6, this.sp)); else this.wormT = 0;
    // an emote off the wheel: the whole body's
    if (this.emoting && (!this.p.emote.active || this.p.emote.t > this.p.emote.dur - 0.08)) this.still(); this.eatK = 0;
    const W = this.emoting ? null : this.want(m, ctx), name = W ? W[0] : null;
    if (name !== this.clip) { this.snap(); const was = this.clip; this.clip = name; this.k = 0; this.kd = !name ? 0.2 : name.startsWith('dive') || name === 'header' ? 0.05 : name.startsWith('up') ? 0.12 : name === 'sit' ? 0.01 : 0.11; if (!name) { this.g.reset = true; this.g.vx = this.vx; this.g.vz = this.vz; this.g.vb = this.sp; if (was === 'sit') this.k = 1; } }
    if (this.k < 1) this.k = min(1, this.k + dt / this.kd); this.ct = W ? W[1] : 0;
    this.jump = 0; let spin = 0;
    if (name) { spin = this.play(name, this.ct); this.look(dt, m, ctx, 0.35); }
    else { this.g.update(dt, true, 1); this.look(dt, m, ctx, 1); this.legs(dt, m, ctx); this.lay(dt, m, ctx); }
    if (this.k < 1) this.blend(sm(this.k), name); else if (name) this.ground(1, null);
    if (spin) { r.yaw = this.yaw + spin; }
    if (this.emoting) { this.p.emote.update(dt, false); } if (this.sat) this.binned(dt); else if (this.off && this.gm && !m.fetch) this.nod(0.42);
    if (m.stun > 0) this.stunned(dt, m, ctx); else this.stunMax = 0;
    if (this.before) this.before(this, m, ctx);
    // (Tommy's own easing, js/tommyanim.js, holds his top half back from a sudden turn: in a roll it's left behind his hips, his arm 15 cm in the grass. Not while he's rolling)
    const own = r.anim2; if (own && name && name.startsWith('fallR')) { r.anim2 = false; if (r._a2) r._a2.raw = null; } r.animate(dt); r.anim2 = own; r.sync(); if (this.emoting) this.p.emote.place(); if (this.after) this.after(this, m, ctx);
    const fx = c.fx; if (fx) fx.position.set(this.x, 0, this.z);
  }

  // ---- whole-body clips
  play(name, t) {
    const mir = name.endsWith('~'), C = CLIPS[mir ? name.slice(0, -1) : name], K = C.k, n = K.length; let u = C.loop ? ((t % C.loop) + C.loop) % C.loop : t, i = 0; while (i < n && K[i][0] <= u) i++;
    const A = i === 0 ? (C.loop ? K[n - 1] : null) : K[i - 1], B = K[min(i, n - 1)], t0 = A ? (i === 0 ? 0 : A[0]) : 0, P = this.r.pose, b = this.pose(mir ? B[1] + '~' : B[1]), a = A ? this.pose(mir ? A[1] + '~' : A[1]) : this.from, e = B === A ? 1 : EASE[B[2]](clamp((u - t0) / max(1e-3, B[0] - t0), 0, 1));
    for (let j = 0; j < NP; j++) { const o = j * 4, q = P[PARTS[j]]; const s = a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] < 0 ? -e : e, r = 1 - e; q.set(a[o] * r + b[o] * s, a[o + 1] * r + b[o + 1] * s, a[o + 2] * r + b[o + 2] * s, a[o + 3] * r + b[o + 3] * s).normalize(); }
    this.toes(a[NP * 4] + (b[NP * 4] - a[NP * 4]) * e, a[NP * 4 + 1] + (b[NP * 4 + 1] - a[NP * 4 + 1]) * e); this.r.swayX = 0; this.r.shiftZ = 0;
    const J = C.jump; if (J) { const w = ((C.loop ? u : t) - J[0]) / (J[1] - J[0]); if (w > 0 && w < 1) this.jump = 4 * w * (1 - w) * J[2] * (J[2] === 1 ? this.air || 0 : 1); }
    if (name === 'worm') { this.r.handPose && this.curl(0.1); } else this.curl(name.startsWith('dive') ? 0.08 : 0.35);
    const S = C.spin; return S ? sm((t - S[0]) / (S[1] - S[0])) * TAU * S[2] : 0;
  }
  toes(l, r) { const f = this.r.footPose; if (!f) return; if (f.lLegL) f.lLegL.q.setFromAxisAngle(X, l); if (f.lLegR) f.lLegR.q.setFromAxisAngle(X, r); }
  curl(c) { const h = this.r.handPose; if (h) for (const S of ['lArmL', 'lArmR']) if (h[S]) { h[S].curl += (c - h[S].curl) * 0.3; h[S].mid = h[S].curl; if (!(this.r.holds && this.r.holds[S])) h[S].q.slerp(_q.identity(), 0.25); } }
  // how they were last drawn, to come out of
  snap() { const P = this.r.pose, f = this.r.footPose; for (let j = 0; j < NP; j++) P[PARTS[j]].toArray(this.from, j * 4); this.from[NP * 4] = f && f.lLegL ? 2 * atan2(f.lLegL.q.x, f.lLegL.q.w) : 0; this.from[NP * 4 + 1] = f && f.lLegR ? 2 * atan2(f.lLegR.q.x, f.lLegR.q.w) : 0; this.fbob = this.r.bob; this.fsw = this.r.swayX || 0; }
  blend(k, name) {
    const P = this.r.pose, F = this.from, r = this.r, gb = r.bob; for (let j = 0; j < NP; j++) { const o = j * 4, q = P[PARTS[j]]; let s = F[o] * q.x + F[o + 1] * q.y + F[o + 2] * q.z + F[o + 3] * q.w < 0 ? -k : k; const i = 1 - k; q.set(F[o] * i + q.x * s, F[o + 1] * i + q.y * s, F[o + 2] * i + q.z * s, F[o + 3] * i + q.w * s).normalize(); }
    this.ground(k, name ? null : gb); this.own();
  }
  // the lowest point of their skin on the floor (or as high off it as the jump has them). gb: the gait's own height, come into by k
  ground(k, gb) {
    const r = this.r, pt = points(r), O = pt.out, ND = pt.ND; r.bob = 0; r.computeFK(this.fk); let lo = 1e9;
    for (let i = 0; i < NP; i++) { const T = this.fk[this.pi[i]], q = T.q, a = 2 * (q.x * q.y + q.w * q.z), b = 1 - 2 * (q.x * q.x + q.z * q.z), c = 2 * (q.y * q.z - q.w * q.x); for (let d = 0, o = i * ND * 3; d < ND; d++, o += 3) { const y = T.p.y + a * O[o] + b * O[o + 1] + c * O[o + 2]; if (y < lo) lo = y; } }
    for (let f = 0; f < 2; f++) { const A = pt.ank[f]; if (!A) continue; const T = this.fk[this.pi[PARTS.indexOf(FEET[f])]], q = T.q, fp = r.footPose && r.footPose[FEET[f]], h = T.p.y + 2 * (q.x * q.y + q.w * q.z) * A[0] + (1 - 2 * (q.x * q.x + q.z * q.z)) * A[1] + 2 * (q.y * q.z - q.w * q.x) * A[2]; _q.copy(q); if (fp) _q.multiply(fp.q);
      const a = 2 * (_q.x * _q.y + _q.w * _q.z), b = 1 - 2 * (_q.x * _q.x + _q.z * _q.z), c = 2 * (_q.y * _q.z - _q.w * _q.x); for (let d = 0, o = (NP + f) * ND * 3; d < ND; d++, o += 3) { const y = h + a * O[o] + b * O[o + 1] + c * O[o + 2]; if (y < lo) lo = y; } }
    const on = 0.012 - lo + this.jump; r.bob = gb == null ? (this.k < 1 ? this.fbob + (on - this.fbob) * ramp(k, 0, 0.55) : on) : on + (gb - on) * ramp(k, 0.75, 1);      // (back to the run's own height last of all: any sooner and they rise off the grass with their legs still folded)
    if (gb == null && this.k < 1 && r.bob < on - 0.04) r.bob = on - 0.04;
  }
  // the legs are ours this frame: the gait leaves them as they are (gait.js late)
  own() { const g = this.g, r = this.r, P = r.pose; for (let i = 0; i < 4; i++) g.wq[i].copy(P[LEG[i]]); g.frame = r.frameNo; g.written = true; g.bob0 = g.bob1 = r.bob; g.sx0 = r.root.x; g.sz0 = r.root.z; g.sy0 = r.yaw; g.sw0 = r.swayX || 0; g.sh0 = r.shiftZ || 0; if (!g.pq0) g.pq0 = new THREE.Quaternion(); g.pq0.copy(P.pelvis); }

  // ---- the head: on the ball (or whatever the match says to look at), as far as a neck goes
  look(dt, m, ctx, k) {
    let x = ctx.bx, y = ctx.by, z = ctx.bz; if (ctx.lookAt >= 0 && ctx.lookAt !== this.slot) { const o = ctx.bodies[ctx.lookAt]; if (o) { x = o.x; z = o.z; y = 1.5; } }
    const dx = x - this.x, dz = z - this.z, d = max(0.35, hypot(dx, dz)); let ty = wrap(atan2(dx, dz) - this.yaw), tp = atan2(1.55 * this.kH - y, d); if (abs(ty) > 2.1) ty *= 0.3; ty = clamp(ty, -1.05, 1.05); tp = clamp(tp, -0.6, 0.62);
    if (this.lift >= 0) tp = ty = 0; if (ctx.has) { tp = clamp(tp * 0.55, 0, 0.42); ty *= 0.6; } const L = this.lk, q = 1 - exp(-dt * 9); L.y += (ty - L.y) * q; L.p += (tp - L.p) * q;
    if (k >= 1) { this.r.pose.head.setFromAxisAngle(Y, L.y).multiply(_q.setFromAxisAngle(X, L.p)); this.r.pose.chest.premultiply(_q.setFromAxisAngle(Y, L.y * 0.18)); }
  }

  // ---- a leg borrowed off the gait: a kick, a pass, a poke, a step-over
  startKick(m, ctx, a, t) {
    const K = this.kick, g = this.g; if (t > 0.3) { K.on = 0; return; } K.t = t; K.kind = a; K.on = 1; K.by = clamp(ctx.by - 0.11, 0, 0.9);
    // the leg that's behind or already coming through; stood still, their right
    const L = g.feet[0], R = g.feet[1], s = sin(this.yaw), c = cos(this.yaw), al = (f) => (f.ax - this.x) * s + (f.az - this.z) * c; let i = 1; if (this.sp > 0.8) { if (L.stance !== R.stance) i = L.stance ? 1 : 0; else i = al(L) < al(R) ? 0 : 1; } K.i = i;
    if (a === 'skill') { const d = m.dx || 0; K.spin = d === 1 || d === -1 ? d : 0; K.drag = d === 2; } const f = g.feet[i]; if (f.stance && g._hip === undefined) g.swingPoint(f, i, 0, _v); if (f.stance) g.lift(f, f.ph);
  }
  legs(dt, m, ctx) {
    const K = this.kick; if (!K.on) return; const g = this.g, r = this.r, P = r.pose; K.t += dt; const t = K.t, i = K.i, sd = i === 0 ? 1 : -1, kH = this.kH, f = g.feet[i], kind = K.kind; let x, y, z, pt, w, out = 0, D_ = 0.42;
    if (kind === 'kick') { const a = ramp(t, 0, 0.055), b = ramp(t, 0.055, 0.17), e = ramp(t, 0.17, 0.3); z = -0.34 + 0.76 * a + 0.24 * b - 0.3 * e; y = 0.3 - 0.16 * a + 0.66 * b - 0.4 * e + K.by * a * (1 - e * 0.6); x = sd * (0.1 - 0.05 * a - 0.12 * b); pt = 0.9 * a - 0.5 * e; w = ramp(t, 0, 0.025) * (1 - ramp(t, 0.27, 0.42)); }
    else if (kind === 'pass') { const a = ramp(t, 0, 0.055), b = ramp(t, 0.055, 0.16), e = ramp(t, 0.16, 0.26); z = -0.28 + 0.7 * a + 0.12 * b - 0.3 * e; y = 0.22 - 0.09 * a + 0.24 * b - 0.18 * e; x = sd * (0.12 - 0.08 * a - 0.05 * b); pt = 0; out = 0.95 * a * (1 - e); D_ = 0.34; w = ramp(t, 0, 0.025) * (1 - ramp(t, 0.2, D_)); }
    else if (kind === 'poke') { const a = ramp(t, 0, 0.09), e = ramp(t, 0.12, 0.26); z = 0.2 + 0.52 * a - 0.4 * e; y = 0.16 - 0.03 * a; x = sd * 0.06; pt = 0.35 * a; D_ = 0.32; w = ramp(t, 0, 0.04) * (1 - ramp(t, 0.18, D_)); }
    else { D_ = 0.45; if (K.spin) { this.r.yaw = this.yaw + K.spin * TAU * sm(t / 0.42) * (t < 0.42 ? 1 : 0); if (t >= D_) K.on = 0; g.update(0, true, 1); g.lastYaw = this.yaw; this.look(0, m, ctx, 1); this.roll(0.12 * K.spin * bell(t, 0, 0.12, 0.3, 0.44)); return; }
      // a drag-back: their sole on top of it, and it comes back with them, still looking where they were going
      if (K.drag) { const u = ramp(t, 0.06, 0.34); z = K.z = 0.5 - 0.2 * u; x = sd * 0.03; y = 0.235 + 0.05 * bell(t, 0, 0.05, 0.05, 0.1); pt = 0.16; w = ramp(t, 0, 0.05) * (1 - ramp(t, 0.34, D_)); const q = bell(t, 0, 0.1, 0.3, D_); P.chest.premultiply(_q.setFromAxisAngle(X, 0.16 * q)); this.arm('L', 0.8, -0.35, 0.2, 0.5, -0.1, 0.75, 0.6 * q); this.arm('R', -0.8, -0.35, 0.2, -0.5, -0.1, 0.75, 0.6 * q); }
      else { const a = t / 0.34 * TAU * 0.8 - 0.4; z = 0.42 + 0.2 * sin(a); x = sd * (0.02 - 0.2 * cos(a)); y = 0.2 + 0.05 * sin(a * 0.5); pt = 0.3; w = ramp(t, 0, 0.05) * (1 - ramp(t, 0.32, D_)); this.roll(-sd * 0.2 * sin(clamp(t / 0.4, 0, 1) * TAU)); } }
    if (t >= D_) K.on = 0; w = clamp(w, 0, 1); if (w <= 0.001) return;
    const s = sin(r.yaw), c = cos(r.yaw), wx = this.x + (x * c + z * s) * kH, wz = this.z + (-x * s + z * c) * kH, wy = 0.02 + y * kH + g.leg[i].ank.y * 0.4;
    f.ax += (wx - f.ax) * w; f.ay += (wy - f.ay) * w; f.az += (wz - f.az) * w; f.fyaw = r.yaw + (f.fyaw - r.yaw) * (1 - w) + sd * out * w;
    // the hips turn through it, the chest the other way, the far arm comes round for balance
    const hit = kind === 'kick' ? 1 : kind === 'pass' ? 0.55 : 0.3, thru = bell(t, 0, 0.06, 0.2, 0.4) * hit; P.pelvis.premultiply(_q.setFromAxisAngle(Y, -sd * 0.42 * thru)).multiply(_q.setFromAxisAngle(X, -0.2 * thru));
    const st = f.stance, fw = f.w; f.stance = false; f.w = 0.5; r.bob = g.bob0; g.solveLegs(true); f.stance = st; f.w = fw; const fp = r.footPose && r.footPose[i ? 'lLegR' : 'lLegL']; if (fp && pt) fp.q.slerp(_q.setFromAxisAngle(X, pt), w * min(1, pt * 2)); const b0 = g.bob0; this.own(); g.bob0 = b0;
    P.chest.premultiply(_q.setFromAxisAngle(Y, sd * 0.3 * thru)).premultiply(_q.setFromAxisAngle(X, (kind === 'kick' ? -0.16 : 0.04) * thru)); const F = sd > 0 ? 'R' : 'L', N = sd > 0 ? 'L' : 'R', q = -sd;
    this.arm(F, q * 0.75, -0.25, 0.6, q * 0.45, 0.1, 0.9, 0.85 * thru); this.arm(N, -q * 0.65, -0.55, -0.65, -q * 0.55, -0.5, -0.35, 0.8 * thru);
  }
  roll(a) { this.r.pose.chest.premultiply(_q.setFromAxisAngle(Z, a)); }

  // ---- the arms. Which way the upper arm and forearm point, as they face; w: how much
  arm(S, a, b, c, d, e, f, w) { if (w <= 0.002) return; const r = this.r, U = r.parts['uArm' + S].def, L = r.parts['lArm' + S].def; w = min(1, w); r.pose['uArm' + S].slerp(_q.setFromUnitVectors(U.dir, _v.set(a, b, c).normalize()), w); r.pose['lArm' + S].slerp(_q.setFromUnitVectors(L.dir, _v.set(d, e, f).normalize()), w); }
  both(a, b, c, d, e, f, w) { this.arm('L', a, b, c, d, e, f, w); this.arm('R', -a, b, c, -d, e, f, w); }
  lean(p, y, z) { const q = this.r.pose.chest; if (z) q.premultiply(_q.setFromAxisAngle(Z, z)); if (p) q.premultiply(_q.setFromAxisAngle(X, p)); if (y) q.premultiply(_q.setFromAxisAngle(Y, y)); }
  nod(p, y = 0) { this.r.pose.head.premultiply(_q.setFromAxisAngle(X, p)); if (y) this.r.pose.head.premultiply(_q.setFromAxisAngle(Y, y)); }
  // a hand to a spot (x, y, z as they face, metres up from the floor), the elbow bent the way it goes
  palmOf(n) { const r = this.r, L = r.parts[n].def, C = r.handC && r.handC[n], d = new THREE.Vector3().subVectors(C || L.b, L.a), l = d.length() + (C ? 0 : 0.05); return { d: d.normalize(), l }; }      // (from the elbow to the middle of the palm: which way, how far)
  reach(S, x, y, z, w, out = 0.6, up = false) {      // (up: too high for them, it's still straight under it, as high as they go)
    if (w <= 0.002) return; const r = this.r, P = r.pose, U = r.parts['uArm' + S].def, L = r.parts['lArm' + S].def, ch = r.parts.chest.def, sd = S === 'L' ? 1 : -1; r.computeFK(this.fk); const T = this.fk[this.pi[1]], sh = _v3;
    r.shoulderA(U, T.q, this.fk[this.pi[S === 'L' ? 3 : 5]].q, sh).sub(ch.center).applyQuaternion(T.q).add(T.p); const s = sin(r.yaw), c = cos(r.yaw), H = this.hd[S] || (this.hd[S] = this.palmOf('lArm' + S)), L1 = U.a.distanceTo(U.b), L2 = H.l, M = L1 + L2 - 0.005; let ex = 0, ey = 0, ez = 0, d = 0;
    for (let k = 0; k < 3; k++) {      // (the shoulder goes with the arm: once for the way it was, again for the way it's going)
      const ox = sh.x - r.root.x, oz = sh.z - r.root.z, hx = ox * c - oz * s, hz = ox * s + oz * c; _v.set(x - hx, y - sh.y, z - hz); if (up && _v.length() > M) _v.y = sqrt(max(0.01, M * M - _v.x * _v.x - _v.z * _v.z));
      d = clamp(_v.length(), abs(L1 - L2) + 0.02, M); _v.normalize(); const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = sqrt(max(0, L1 * L1 - a * a));
      _v2.set(sd * out, -1, -0.35).addScaledVector(_v, -_v2.dot(_v)); if (_v2.lengthSq() < 1e-5) _v2.set(sd, 0, 0); _v2.normalize(); ex = _v.x * a + _v2.x * h; ey = _v.y * a + _v2.y * h; ez = _v.z * a + _v2.z * h;
      if (!r.shoulderMoved(S, T.p, T.q, sh, _v4.set(sh.x + ex * c + ez * s, sh.y + ey, sh.z - ex * s + ez * c))) break;
    }
    P['uArm' + S].slerp(_q.setFromUnitVectors(U.dir, _v4.set(ex, ey, ez).normalize()), w); P['lArm' + S].slerp(_q.setFromUnitVectors(H.d, _v4.set(_v.x * d - ex, _v.y * d - ey, _v.z * d - ez).normalize()), w);
  }

  // ---- over the run: every layer eased in and out by its own weight
  on(k, want, dt, up = 9) { const w = this.w; w[k] += ((want ? 1 : 0) - w[k]) * (1 - exp(-dt * up)); if (w[k] < 0.004 && !want) w[k] = 0; return w[k]; }
  lay(dt, m, ctx) {
    const t = this.t, at = this.at, a = this.act, sig = m.sig > 0 && a !== 'kick' && a !== 'pass' ? m.sk : '', kH = this.kH, sp = this.sp, sg = m.sig > 0 && m.sl ? m.sl - m.sig : at; let w;
    // the keeper: set, hands out, knees bent; or holding it; or letting go of it
    const set = m.keeper && !ctx.has && ctx.play && a === 'run' && hypot(ctx.bx - this.x, ctx.bz - this.z) < 13; w = this.on('set', set, dt, 7); this.c.crouchK = w * 0.34 + (this.w.wall * 0.12) + this.w.megs * 0.3 + this.w.charge * 0.25;
    if (w) { const h = 0.1 * sin(t * 3.1 + this.slot); this.both(0.62, -0.72, 0.42, 0.42, -0.05 + h * 0.3, 0.95, w * 0.9); this.lean(0.14 * w, 0, 0); }
    w = this.on('hold', (a === 'hold' || (m.keeper && ctx.has)) && a !== 'throw', dt, 16); if (w) { const y = (1.02 + 0.02 * sin(t * 2)) * kH, z = 0.36 * kH; this.reach('L', 0.12 * kH, y, z, w); this.reach('R', -0.12 * kH, y, z, w); this.curl(0.18); }
    if (a === 'throw') { const k = ramp(at, 0, 0.06), e = ramp(at, 0.16, 0.4); this.arm('R', -0.35, 0.95 - 1.6 * k, 0.4 + 0.6 * k, -0.15, 0.8 - 1.4 * k, 0.6 + 0.4 * k, 1 - e); this.arm('L', 0.4, -0.2, 0.9, 0.3, 0.1, 1, (1 - k * 0.6) * (1 - e)); this.lean(0.3 * k * (1 - e), 0.3 * k * (1 - e), 0); }
    // winding one up: held down to shoot, the arms come out and the chest back as it fills
    w = this.on('wind', ctx.has && m.hs > 0.05 && !m.keeper, dt, 10); if (w) { const p = min(1, (m.hs || 0) / 0.7); this.arm('L', 0.85, -0.35, 0.35, 0.6, -0.1, 0.8, w * (0.35 + 0.5 * p)); this.arm('R', -0.8, -0.5, -0.45, -0.6, -0.5, 0, w * (0.35 + 0.5 * p)); this.lean(-0.12 * p * w, 0, 0); }
    if (a === 'barge') { const sd = this.bargeS || 1, k = bell(at, 0, 0.1, 0.2, 0.4); this.roll(-sd * 0.42 * k); this.lean(0.16 * k, sd * 0.3 * k, 0); this.arm(sd > 0 ? 'L' : 'R', sd * 0.25, -1, -0.1, -sd * 0.2, -0.15, 1, k); this.arm(sd > 0 ? 'R' : 'L', -sd * 0.7, -0.6, 0.3, -sd * 0.4, -0.2, 0.8, k * 0.8); }
    // celebrating, and not
    const over = ctx.phase === 'goal' || ctx.phase === 'full', won = over && ctx.goalBy >= 0 && m.side === ctx.goalBy, lost = over && ctx.goalBy >= 0 && m.side !== ctx.goalBy, ch = a === 'cheer' && !this.emoting, v = this.slot % 3, run = ramp(sp, 0.6, 1.6);
    w = this.on('plane', (ch && sp > 0.9) || (won && ctx.scorer === this.slot && sp > 1.2), dt, 8); if (w) { const b = 0.35 * sin(t * 3.2); this.arm('L', 1, 0.12 + b, 0.05, 1, 0.12 + b * 1.3, 0.1, w); this.arm('R', -1, 0.12 - b, 0.05, -1, 0.12 - b * 1.3, 0.1, w); this.roll(-b * 0.4 * w); this.nod(-0.2 * w); }
    w = this.on('cheer', (ch && sp <= 0.9) || (won && ctx.scorer !== this.slot && ctx.pt > 0.3 + this.slot * 0.04), dt, 8); if (w) { const p = t * (6.5 + v) + this.slot, b = 0.5 + 0.5 * sin(p); if (v === 0) this.both(0.42, 0.95, 0.1, 0.2 + 0.12 * sin(p), 1, 0.12, w); else if (v === 1) { this.arm('R', -0.35, 0.5 + 0.45 * b, 0.55, -0.12, 0.7 + 0.3 * b, 0.45, w); this.arm('L', 0.45, -0.75, 0.25, 0.2, -0.1, 0.95, w * 0.8); } else { const g = 0.07 + 0.14 * b; this.both(0.3, 0.2, 0.85, -0.55 + g * 2.6, 0.55, 0.7, w); } this.nod(-0.16 * w); this.curl(v === 0 ? 0.12 : 0.85); }
    // the cup, a hand on each handle: held at the chest, up over their head, and bounced about up there
    if (this.lift >= 0) { const l = this.lift, u = sm(ramp(l, 0.45, 1.15)), b = l > 1.15 ? abs(sin((l - 1.15) * 5.4)) * (0.05 + 0.02 * sin(l * 1.3)) : 0, y = (1.22 * kH) * (1 - u) + (this.r.height + 0.36) * u - 0.05 * (1 - u) - b, z = (0.36 * (1 - u) + 0.1 * u + 0.12 * bell(l, 0.45, 0.7, 0.8, 1.15)) * kH; w = ramp(l, 0, 0.25); this.lean((0.08 * (1 - u) - 0.06 * u) * w, 0, 0); this.reach('L', 0.15 + this.wide, y, z, w, 0.9, true); this.reach('R', -0.15 - this.wide, y, z, w, 0.9, true); this.curl(0.95); this.nod(-0.3 * u * w); }
    w = this.on('sulk', a === 'sulk' || (lost && !m.keeper && sp < 2.6) || (lost && m.keeper), dt, 5); if (w) { if (v === 0 || m.keeper) { this.both(0.72, -0.62, -0.28, -0.52, -0.72, 0.42, w); this.nod(0.32 * w); } else if (v === 1) { this.both(0.72, 0.62, 0.22, -0.72, 0.5, -0.05, w); this.nod(0.12 * w); this.lean(-0.06 * w, 0, 0); } else { this.both(0.16, -1, 0.02, 0.1, -1, 0.12, w); this.nod(0.5 * w); this.lean(0.16 * w, 0, 0); } }
    // ---- the sixteen signature moves (js/fives/data.js): who does what. sg: how long into it (whatever they're doing meanwhile)
    w = this.on('wall', sig === 'wall', dt, 10); if (w) { const b = sin(sg * 11) * 0.1; this.lean(-0.24 * w, b * w, 0); this.both(0.95, -0.12, 0.3, 0.75, 0.5, 0.55, w); this.nod(-0.1 * w); this.curl(0.75); }      // (BELLY BLOCK: belly out, arms wide, nothing gets by)
    w = this.on('magnet', sig === 'magnet', dt, 12); if (w) { if (m.id === 'ian') { const c1 = ramp(sg, 0.05, 0.3), c2 = ramp(sg, 0.3, 0.46), rl = sg > 0.5 ? sin(sg * 20) : 0; this.arm('R', -0.3, 0.35 + 0.4 * c1 - 0.75 * c2, 0.5 - 0.6 * c1 + 0.9 * c2, -0.12, 0.85 - 0.75 * c2, 0.2 - 0.6 * c1 + 1.2 * c2, w); this.arm('L', 0.35, -0.7, 0.55, -0.35 + 0.08 * rl, 0.1 + 0.16 * cos(sg * 20) * (sg > 0.5), 0.9, w); this.lean((0.12 * c2 - 0.14 * c1 - 0.12 * ramp(sg, 0.6, 1)) * w, 0, 0); }
      else { const p = sin(sg * 13), pull = 0.5 + 0.5 * p; this.both(0.35, -0.3 - 0.3 * pull, 0.9 - 0.4 * pull, 0.15 - 0.1 * pull, 0.1 + 0.6 * pull, 1 - 0.55 * pull, w); this.lean(0.12 * w * (1 - pull), 0, 0); this.nod(0.1 * w); this.curl(0.2 + 0.7 * pull); } }
    w = this.on('freeze', sig === 'freeze', dt, 12); if (w) { if (m.id === 'oliver') { this.arm('R', -0.22, 0.3, 0.95, -0.02, 0.45, 0.95, w); this.arm('L', 0.5, 0.45, 0.55, 0.2 + 0.2 * sin(sg * 14), 1, 0.2, w); this.lean(-0.08 * w, 0, 0); } else if (m.id === 'dylan') { const p = sin(sg * 9); this.arm('R', -0.5, -0.75, 0.35, 0.3, 0.72, 0.6, w); this.arm('L', 0.85, 0.35 + 0.35 * p, 0.3, 0.6, 0.9, 0.25 + 0.2 * p, w); this.lean(-0.16 * w, 0.1 * p, 0); this.nod(-0.18 * w); } else { const n = floor(sg * 3.4) % 5, p = 0.5 + 0.5 * sin(sg * 21); this.arm('R', -0.2, 0.05, 1, -0.06, 0.12 + 0.12 * p, 1, w); this.arm('L', 0.4, -0.7, 0.45, 0.12, 0.62, 0.75, w); this.nod(0.05, 0.12 * sin(sg * 7 + n)); } }
    w = this.on('speed', sig === 'speed', dt, 10); if (w) { if (m.id === 'harry') { const p = (sg * 1.7) % 1, s = bell(p, 0, 0.2, 0.55, 0.9); this.arm('L', 0.3, -0.45, 0.8, -0.2, 0.55, 0.8, w); this.arm('R', -0.35, -0.55, 0.65, 0.35 - 0.5 * s, 0.45, 0.85, w * 0.9); this.nod(0.24 * w); } else if (m.id === 'ethan') { const k = bell(sg, 0.05, 0.25, 0.95, 1.2); this.mouth('R', k, 0); this.nod(-0.25 * k); } else { const p = 0.5 + 0.5 * sin(sg * 2.6); this.arm('R', -0.75, 0.5, 0.15, 0.35 - 0.2 * p, 0.85, 0.1 - 0.5 * p, w * ramp(sg % 2.4, 0, 0.3) * (1 - ramp(sg % 2.4, 1.2, 1.6))); this.nod(-0.24 * w, 0.2 * sin(sg * 2.6) * w); this.lean(-0.1 * w, 0, 0); } }
    w = this.on('slick', sig === 'slick' && sg < 1.1, dt, 14); if (w) { const a1 = ramp(sg, 0, 0.22), b = ramp(sg, 0.22, 0.38), e = ramp(sg, 0.7, 1.1); this.arm('R', -0.75 + 1.05 * b, -0.1 + 0.1 * a1, 0.1 + 0.8 * b, -0.8 + 1.2 * b, 0.35 - 0.35 * b, 0.25 + 0.8 * b, w * (1 - e)); this.lean(0.12 * b * w, (-0.4 * a1 + 0.9 * b) * w * (1 - e), 0); this.arm('L', 0.8, -0.4, -0.2, 0.6, 0, 0.4, w * 0.7 * (1 - e)); }
    w = this.on('charge', sig === 'charge', dt, 10); if (w) { this.reach('R', -0.31 * kH, 0.98 * kH, 0.3 * kH, w, 1);      // (tucked in at their ribs)
       this.arm('L', 0.28, 0.02 + 0.1 * sin(t * 9), 0.98, 0.1, 0.12, 1, w); this.lean(0.3 * w, 0.14 * w, 0); this.nod(-0.05); }
    w = this.on('dance', sig === 'dance', dt, 10); if (w) this.jig(w);
    w = this.on('megs', sig === 'megs', dt, 8); if (w) { const p = sin(t * 11); this.both(0.75, -0.5, 0.1, 0.55 + 0.15 * p, -0.35, 0.6, w * 0.9); this.roll(0.12 * p * w); this.lean(0.16 * w, 0.12 * cos(t * 11) * w, 0); this.nod(0.12 * w); }
    if (sig === 'rocket' && !this.siu) { this.lean(-0.05, 0, 0); this.curl(0.9); }
    if (a === 'eat') { const k = bell(at, 0, 0.16, 0.5, 0.7); this.mouth('R', k, 0.5 + 0.5 * sin(at * 26)); }      // (last: a mouthful in the middle of a move is still a mouthful)
  }
  // a hand to their own mouth and back (k), chewing (n)
  mouth(S, k, n) {      // (where their mouth really is, however they're leaning: what's in the hand just in front of it)
    if (k <= 0) return; const r = this.r, sd = S === 'L' ? 1 : -1, q = this.kH; r.computeFK(this.fk); const T = this.fk[this.pi[2]], M = _v.set(0, -0.085 * q, 0.115 * q).applyQuaternion(T.q).add(T.p), s = sin(r.yaw), c = cos(r.yaw), dx = M.x - r.root.x, dz = M.z - r.root.z;
    this.reach(S, dx * c - dz * s + sd * 0.01, M.y - (0.03 + 0.012 * n) * q, dx * s + dz * c + (0.075 + 0.02 * n) * q, k, 1.1); this.eatK = k;
  }
  // the jig: body bolt upright, arms down by the sides, the shins flicked up and across on every step
  jig(w) {
    const P = this.r.pose, g = this.g; this.both(0.1, -1, 0, 0.07, -1, 0.02, w); P.chest.slerp(_q.setFromAxisAngle(X, -0.03), w); this.nod(-0.08 * w); this.curl(0.85);
    const r = this.r, q = w * (1 - 0.6 * ramp(this.sp, 2, 5)); for (let i = 0; i < 2; i++) { const f = g.feet[i], sd = i ? -1 : 1; if (f.stance) continue; const u = sin(PI * clamp(f.w, 0, 1)) * q, s = sin(r.yaw), c = cos(r.yaw), x = -sd * 0.12 * u * this.kH, z = 0.34 * u * this.kH; f.ax += x * c + z * s; f.az += -x * s + z * c; f.ay += 0.34 * u * this.kH; }
    r.bob = g.bob0; g.solveLegs(true); const b = g.bob0; this.own(); g.bob0 = b;
  }
  // megged: a look down between their own legs, then behind them. Frozen to the spot by somebody's nonsense: hands to their head
  stunned(dt, m, ctx) {
    this.stunMax = max(this.stunMax || 0, m.stun); const meg = this.stunMax <= 0.96, T = 0.95 - m.stun; if (this.clip) return;
    if (meg) { const a = bell(T, 0, 0.14, 0.42, 0.55), b = bell(T, 0.45, 0.62, 0.86, 0.95); this.lean(0.5 * a, 0.75 * b, 0); this.nod(0.62 * a, 0.9 * b); this.both(0.7, -0.6, 0.35 * a, 0.5, -0.6, 0.6, max(a, b) * 0.85); }
    else { const k = min(1, m.stun * 6); this.both(0.75, 0.45, 0.35, -0.75, 0.55, 0.1, 0.92 * k); this.nod(0.06, 0.16 * sin(this.t * 6)); }
  }
  // one of their own emotes (js/emotes.js), whole body. Its things are kept for the next time (rather than thrown away and made again)
  emote(id) { const e = this.p.emote; if (!e || this.emoting ) return false; this.snap(); e.start(id); if (e.active) { this.emoting = id; this.k = 0; this.kd = 0.25; } return e.active; }
  stash() { const e = this.p.emote, sp = e.spare || (e.spare = new Map()), id = e.id; for (const k in e.props) { const p = e.props[k]; p.removeFromParent(); sp.set(id + ':' + k, p); } e.props = {}; e.holding = null; }
  still() { const was = this.emoting; if (was) this.snap(); if (this.p.emote && this.p.emote.active) { this.stash(); this.p.emote.stop(); } this.emoting = null; if (was) { this.k = 0; this.kd = 0.3; this.g.reset = true; } }
  // in the sin bin: a pie in the right hand, up for a bite every few seconds, chewing on it in between
  binned(dt) { const u = (this.t * 0.31) % 1, k = bell(u, 0.05, 0.2, 0.42, 0.56), h = this.r.height; this.binT = (this.binT || 0) + dt; const y = this.r.parts.pelvis.body.position.y; this.reach('R', -0.13 * this.kH, y + 0.2 * this.kH, 0.3 * this.kH, 1 - k * 0.999, 0.5); this.mouth('R', k, 0.5 + 0.5 * sin(this.t * 24) * (k > 0.95 ? 1 : 0)); this.nod(0.12 * (1 - k) + 0.03 * sin(this.t * 9) * (u > 0.5 && u < 0.95 ? 1 : 0), 0.35 * sin(this.t * 0.4)); }
  // how high the top of their head is, as drawn (a name to go over it)
  get headY() { const r = this.r, h = r.parts.head.body.position.y + 0.13 * this.kH; return h > 0 && h < 4 ? h : r.height; }
  dispose() { this.before = null; this.still(); this.c.crouchK = 0; const r = this.r; if (r.moveVel) r.moveVel.set(0, 0, 0); this.after = null; this.poses.clear(); }
}
const LAYS = ['set', 'hold', 'wind', 'plane', 'cheer', 'sulk', 'wall', 'magnet', 'freeze', 'speed', 'slick', 'charge', 'dance', 'megs'];
export const forget = () => POINTS.clear();
export { CLIPS, POSES };
