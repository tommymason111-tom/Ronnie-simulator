// 5 NIGHTS: THE JUMP SCARES (docs/modes/nights.md). scare(body, t, yaw) -> what's put up t seconds in: the pose (folk.js), where you're looking, the light on them. No blood, no flashing, no colour changes: it's all in the face, and the face is theirs.
// WHOSE FACE DOES WHAT: [stood there, as it goes for you]. The names are FACE's, below, and docs/nights/faces.jpg has all five on all four. THE OWNER'S TO PICK: this is a stand-in till they do, and it's this one line to change
export const FACES = { ronnie: ['stare', 'jaw'], lewis: ['stare', 'jaw'], aidan: ['stare', 'jaw'], ben: ['stare', 'jaw'] };
// (warp: [long, wrung, eyes, shaking], lip: [snarl, corners pulled, gone off, pupils]: folk.js. light: where from, off your own eyes)
export const FACE = {
  stare: { hea: [0.30, 0, 0.10], jaw: 0, lid: -1.15, lip: [0, 0.15, 0, 1], warp: [0, 0, 0.16, 0], light: [0, 0.42, 0.18] },
  grin: { hea: [0.16, 0, -0.20], jaw: 0.07, lid: -1.15, lip: [0.75, 0.72, 0, 1], warp: [0, 0, 0.20, 0], light: [-0.3, -0.25, 0.1] },
  jaw: { hea: [-0.16, 0, 0.14], neck: [0, 0.07, 0.05], jaw: 0.62, lid: -1.15, lip: [0.35, -0.1, 0, 1], warp: [0.26, 0, 0.30, 0], light: [0, -0.3, 0.12] },
  nobody: { hea: [0.02, 0.10, 0.45], jaw: 0.34, skew: 0.16, lid: [-1.1, -0.25], eye: [[-0.62, 0.25], [0.25, -0.45]], lip: [0.2, -0.4, 0, 0.4], warp: [0.12, 0.05, 0.10, 0], blind: 1, light: [0.35, 0.1, 0.1] },
  snarl: { hea: [0.34, 0, -0.08], neck: [0, 0.05, 0.05], jaw: 0.30, lid: -0.80, lip: [1.25, 0.35, 0, 1], warp: [0.06, 0, 0.12, 0], light: [0, -0.35, 0.15] },
};
import { DEN } from './plan.js';
import { ARMS } from './folk.js';
const { PI, sin, cos, min, max, abs, floor, pow } = Math, D = PI / 180;
// how long each goes on; STILL: stood there first, not a sound (then the scream, and it's as long as the scream is)
export const STILL = 0.55, LASTS = { lewis: 1.35, aidan: 1.35, ben: 1.3, ronnie: 1.45, gold: 2.0 };
const at01 = (x) => max(0, min(1, x)), snap = (t, a, d = 0.05) => { const k = at01((t - a) / d); return k * k * (3 - 2 * k); };
const h1 = (n) => { const x = sin(n * 127.1) * 43758.5; return x - floor(x); }, jit = (t, k) => h1(floor(t * 24) + k * 31) * 2 - 1;
// how it goes for you: still, then three jerks and a stop after each, like something with cogs in. [when, how far off]
const GO = [[0, 1.16], [STILL, 0.84], [STILL + 0.17, 0.66], [STILL + 0.52, 0.52]];
// HOW: by CAST's id. side: leans in from one side. up: comes up from under the table. round: stood with its back to you, and the head goes right round. down: off the ceiling, upside down. far: stood down the pub in the dark, and then it isn't
export const HOW = { ronnie: 'up', lewis: 'side', aidan: 'round', spare: 'down', oldron: 'round', oldlew: 'side', oldaid: 'up', oldben: 'far', ben: 'far', gold: 'up' };
export function scare(who, t, yaw, id = who) {
  const e = DEN.eye, a = yaw * D, f = [-sin(a), 0, cos(a)], r = [-cos(a), 0, -sin(a)], gold = who === 'gold', put = (d, x, y) => [e[0] + f[0] * d + r[0] * x, e[1] + y, e[2] + f[2] * d + r[2] * x];
  const how = HOW[id] || 'up', d0 = how === 'far' ? 3.3 : GO[0][1]; let d = d0; for (let i = 1; i < GO.length; i++) d += (GO[i][1] - (i > 1 ? GO[i - 1][1] : d0)) * snap(t, GO[i][0], i === 1 && how === 'far' ? 0.13 : 0.05); const u = t - STILL, on = snap(t, STILL, 0.04), [n0, n1] = gold ? ['stare', 'grin'] : FACES[who], A = FACE[n0], B = FACE[n1], F = u > 0 ? B : A, mix = (k, z) => { const p = A[k] || z, q = B[k] || z; return z.map((_, i) => p[i] + (q[i] - p[i]) * on); };
  // (after it's landed: its head knocks from one side to the other in steps, its jaw chattering)
  const beat = u > 0.52 ? 1 + floor((u - 0.52) / 0.24) : 0, sh = u > 0 ? (u < 0.7 ? 1 : 0.45) : 0, k = gold ? 0.25 : 1, tilt = beat ? [0.20, -0.26, 0.34, -0.17][beat % 4] * k : 0, hea = mix('hea', [0, 0, 0]), chat = u > 0 && !gold ? 0.07 * abs(sin(u * 23)) - 0.34 * (beat ? pow(1 - at01((u - 0.52 - (beat - 1) * 0.24) / 0.10), 2) : 0) : 0; if (beat) d += [0, 0.055, -0.02, 0.035][beat % 4] * k;      // (its jaw snaps to at every knock, and drops again)
 
  const o = { cam: { yaw, pitch: 0, roll: jit(t, 9) * 0.02 * sh, zoom: 1 }, main: 0.14 + 0.5 * (1 - on) * 0.5, rest: 0.3, hot: 0, wob: 0, dark: 0, gold }; let x = 0, y = 0, roll = 0, L = ARMS.HANG, R = ARMS.HANG;
  // each comes in their own way, before the face is in yours
  const inn = snap(t, STILL - 0.02, 0.10); const H = u > 0 ? ARMS.UP : ARMS.HANG, G = u > 0 ? ARMS.REACH : ARMS.HANG; let back = 0; L = R = G; if (how === 'side') { x = -0.34 * (1 - inn); roll = 0.62 * (1 - inn); L = H; R = ARMS.HANG; } else if (how === 'round') { back = PI; hea[0] *= inn; L = R = ARMS.HANG; } else if (how === 'down') { y = 0.50 * (1 - snap(t, 0.10, 0.30)) + 0.06; L = R = H; } else if (how === 'far') L = G; else y = -0.42 * (1 - snap(t, 0.02, 0.38)); if (who === 'ben') R = ARMS.HOOK;
  const l = F.light, q = 0.42; o.add = { at: [e[0] + r[0] * l[0] + f[0] * l[2], e[1] + l[1], e[2] + r[2] * l[0] + f[2] * l[2]], c: [0.95 * q, 0.88 * q, 0.76 * q] };
  o.face = put(d, x + jit(t, 1) * 0.008 * sh, y + jit(t, 2) * 0.008 * sh);      // (where the middle of its head goes: index.js puts it there, whichever way it's leaning)
  o.P = { at: [o.face[0], 0, o.face[2]], yaw: -yaw + (back ? 0 : 180), tip: how === 'down' ? [0, 0, PI] : null, tipAt: [0, 1, 0], che: [0.07, 0, 0], neck: mix('neck', [0, 0, 0]), hea: [hea[0] + jit(t, 4) * 0.03 * sh, hea[1] + jit(t, 7) * 0.04 * sh + (back ? PI * (0.12 + 0.88 * inn) : 0), hea[2] + tilt + roll], jaw: (A.jaw + (B.jaw - A.jaw) * on) + chat, skew: F.skew || 0, lid: F.lid, eye: F.eye, look: F.blind ? null : { x: e[0], y: e[1], z: e[2] }, eyes: 1, lip: mix('lip', [0, 0, 0, 0]), warp: mix('warp', [0, 0, 0, 0]), L, R, glow: 0 }; return o; }
