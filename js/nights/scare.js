// 5 NIGHTS: THE JUMP SCARES (docs/modes/nights.md). scare(body, t, yaw) -> what's put up t seconds in: the pose (folk.js), where you're looking, the light on them. No blood, no flashing, no colour changes: it's all in the face, and the face is theirs.
// THE FACES: stood there, straight at you; then the scream, and it's a scream every time, all ten of them (the owner, 2027-01-02: the mouth open on every jump, the smirk only for when they're near you: near.js). Their mouths differ a little: how wide it is at the corners, how far the lips go back, which way the head's gone
export const FACE = {
  stare: { hea: [0.08, 0, 0.05], jaw: 0, lid: -1.15, lip: [0, 0.05, 0, 0.45], warp: [0, 0, 0.05, 0], light: [0.16, 0.24, 0.10] },
  ronnie: { hea: [-0.10, 0, 0.10], jaw: 0.62, lid: -1.2, lip: [0.85, -0.10, 0, 0.3], warp: [0.05, 0, 0.06, 0], light: [0.12, -0.20, 0.02] },
  lewis: { hea: [-0.12, 0, -0.20], jaw: 0.58, lid: -1.2, lip: [0.95, 0.02, 0, 0.3], warp: [0.05, 0, 0.06, 0], light: [-0.14, 0.20, 0.04] },
  aidan: { hea: [-0.08, 0, 0.24], jaw: 0.60, lid: -1.2, lip: [0.80, -0.06, 0, 0.3], warp: [0.05, 0, 0.06, 0], light: [0.15, 0.12, 0.02] },
  ben: { hea: [-0.14, 0, -0.08], jaw: 0.64, lid: -1.2, lip: [0.90, 0, 0, 0.3], warp: [0.05, 0, 0.06, 0], light: [-0.10, -0.20, 0.02] },
  gold: { hea: [-0.06, 0, 0.14], jaw: 0.62, lid: -1.2, lip: [0.85, -0.05, 0, 0.3], warp: [0.05, 0, 0.06, 0], light: [0.12, 0.20, 0.06] },
};
// (the eyes: on you till it opens its mouth, and then both of them together straight up under the lids, till there's hardly anything but white. Never to the side, never one each way)
export const UPWARD = -0.62;
import { DEN } from './plan.js';
import { ARMS, serve, ask } from './folk.js';
const { PI, sin, cos, min, max, abs, floor, pow } = Math, D = PI / 180;
// how long each goes on; STILL: stood there first, not a sound (then the scream, and it's as long as the scream is)
export const STILL = 0.55, LASTS = { lewis: 1.35, aidan: 1.35, ben: 1.3, ronnie: 1.45, gold: 2.0 };
const at01 = (x) => max(0, min(1, x)), snap = (t, a, d = 0.05) => { const k = at01((t - a) / d); return k * k * (3 - 2 * k); };
const h1 = (n) => { const x = sin(n * 127.1) * 43758.5; return x - floor(x); }, jit = (t, k) => h1(floor(t * 24) + k * 31) * 2 - 1;
// how it goes for you: still, then three jerks and a stop after each, like something with cogs in. [when, how far off]
const GO = [[0, 1.62], [STILL, 0.86], [STILL + 0.15, 0.52], [STILL + 0.50, 0.36]];
// HOW: by CAST's id. side: leans in from one side. up: comes up from under the table. round: stood with its back to you, and the head goes right round. down: off the ceiling, upside down. far: stood down the pub in the dark, and then it isn't
export const HOW = { ronnie: 'up', lewis: 'side', aidan: 'round', spare: 'down', oldron: 'round', oldlew: 'side', oldaid: 'up', oldben: 'far', ben: 'far', gold: 'up' };
// THE SHAKE (the owner's, 2027-01-02: slight). The picture only, never what's on the glass: from the lunge, most at the scream's first beat, gone in under a second. across: how much of the screen's width (0.0125: 1.25 %), roll: degrees, hz: how quick, lasts: seconds
export const SHAKE = { ronnie: { across: 0.0140, roll: 0.60, hz: 7.0, lasts: 0.85 }, lewis: { across: 0.0125, roll: 0.80, hz: 8.0, lasts: 0.75 }, aidan: { across: 0.0115, roll: 0.70, hz: 9.0, lasts: 0.65 }, ben: { across: 0.0150, roll: 0.55, hz: 6.5, lasts: 0.95 }, gold: { across: 0.0100, roll: 0.40, hz: 5.0, lasts: 1.0 } };
// -> [across, up (both a share of the screen's width), roll (degrees)]: smooth, and never more than it says above
export function shake(who, t) {
  const s = SHAKE[who], u = t - STILL; if (!s || u <= 0 || u >= s.lasts) return [0, 0, 0];
  const e = snap(u, 0, 0.05) * pow(1 - u / s.lasts, 1.8), w = u * s.hz * 2 * PI, n = (a, b) => 0.68 * sin(w * a + b) + 0.32 * sin(w * a * 1.73 + b * 2.1);
  return [s.across * e * n(1, 1.2), s.across * 0.7 * e * n(0.87, 2.9), s.roll * e * n(0.74, 0.9)];
}
export function scare(who, t, yaw, id = who) {
  const e = DEN.eye, a = yaw * D, f = [-sin(a), 0, cos(a)], r = [-cos(a), 0, -sin(a)], put = (d, x, y) => [e[0] + f[0] * d + r[0] * x, e[1] + y, e[2] + f[2] * d + r[2] * x];
  const how = HOW[id] || 'up', d0 = how === 'far' ? 3.3 : GO[0][1]; let d = d0; for (let i = 1; i < GO.length; i++) d += (GO[i][1] - (i > 1 ? GO[i - 1][1] : d0)) * snap(t, GO[i][0], i === 1 && how === 'far' ? 0.13 : 0.06); const u = t - STILL, A = FACE.stare, C = FACE[who] || FACE.ronnie;
  // the mouth's open as it starts for you, as wide as it goes by the time it's halfway, and it stays open. Then the eyes go
  const on = snap(t, STILL - 0.03, 0.13), up = snap(t, STILL + 0.16, 0.34), lr = (p, q) => p + (q - p) * on, mix = (k) => A[k].map((v, i) => lr(v, C[k][i]));
  // (screaming: the jaw shudders with it, never shut by more than a little; the head works from side to side)
  const sh = u > 0 ? (u < 0.7 ? 1 : 0.55) : 0, sway = on * 0.07 * sin(u * 7.3) * min(1, max(0, u) * 2), hea = mix('hea'), jaw = lr(A.jaw, C.jaw) + on * 0.035 * sin(t * 41) * sh;
  const o = { cam: { yaw, pitch: 0, roll: 0, zoom: 1 }, main: 0.30 - 0.16 * on, rest: 0.45 - 0.25 * on, low: 1 - 0.55 * on, gold: who === 'gold' }; let x = 0, y = 0, roll = 0, L = ARMS.HANG, R = ARMS.HANG, back = 0;
  // each comes in their own way, over the table, before the face is in yours
  const inn = snap(t, STILL - 0.02, 0.12), H = u > 0 ? ARMS.UP : ARMS.HANG, G = u > 0 ? ARMS.REACH : ARMS.HANG; L = R = G; if (how === 'side') { x = -0.34 * (1 - inn); roll = 0.55 * (1 - inn); L = H; R = ARMS.HANG; } else if (how === 'round') { back = PI; hea[0] *= inn; L = R = ARMS.HANG; } else if (how === 'down') { y = 0.50 * (1 - snap(t, 0.10, 0.30)) - 0.005; L = R = H; } else if (how === 'far') L = G; else y = -0.46 * (1 - snap(t, 0.02, 0.38)); if (who === 'ben') R = ARMS.HOOK;
  if (how === 'round') d -= 0.06 * inn;
  // (Aidan, this year's and last year's: the pint's in the picture with him and screaming as well, in front of his chest, under his chin. So he stops a bit further off and higher up; and after his head's come round, the rest of him does)
  const pint = who === 'aidan' && id !== 'spare', turn = pint && back ? snap(t, STILL + 0.03, 0.20) : 0; if (pint) { d += (id === 'oldaid' ? 0.10 : 0.13) * inn; y += 0.055 * inn; }
  const card = id === 'ronnie'; if (card) { d += 0.06 * inn; y += 0.03 * inn; }
  const l = mix('light'); l[2] = min(l[2], d - 0.26); const q = 0.34 * (0.35 + 0.65 * min(1, d / 0.62));      // (never past the end of their nose: it goes black down one side)
  o.face = put(d, x + jit(t, 1) * 0.006 * sh, y + 0.02 * on + jit(t, 2) * 0.006 * sh); o.add = { at: [e[0] + r[0] * l[0] + f[0] * l[2], e[1] + l[1], e[2] + r[2] * l[0] + f[2] * l[2]], c: [0.95 * q, 0.86 * q, 0.72 * q] };
  // (from the waist: its legs stay the other side of the table)
  const over = how === 'down' || (back && !turn) ? 0 : (back ? turn : 1) * 0.85 * at01((1.66 - d) / 1.1);
  o.P = { at: [o.face[0], 0, o.face[2]], yaw: -yaw + (back ? 180 * turn : 180), tip: how === 'down' ? [0, 0, PI] : null, tipAt: [0, 1, 0], pel: [over * 0.5, 0, 0], che: [0.05 + over * 0.5, 0, 0], legs: [[-over * 0.5, 0, 0], [-over * 0.5, 0, 0]], hea: [hea[0] - over * 0.92 + jit(t, 4) * 0.02 * sh, hea[1] + sway * 0.6 + (back ? PI * (0.12 + 0.88 * inn - turn) : 0), hea[2] + sway + roll], jaw: max(0, jaw), lid: lr(A.lid, C.lid), eye: [0, 1].map(() => [UPWARD * up, 0, 0]), look: { x: e[0], y: e[1], z: e[2] }, eyes: 1 - 0.85 * up, lip: mix('lip'), warp: mix('warp'), L, R, glow: 0, fing: [0.5 * on, 0.5 * on, 0.3 * on] };
  if (pint) { const k = back ? turn : 1, m = (p, q) => p + (q - p) * k, go = snap(t, STILL - 0.02, 0.30); o.P.hold = [serve(put(m(d + 0.02, d - 0.055 * inn - 0.24 * min(1, max(0, d - 0.43))), m(-0.33, 0.26 - 0.221 * go), m(y - 0.20, -0.212 - 0.07 * (1 - go)) + jit(t, 7) * 0.004 * sh), [f[0] * m(0.3, -1) + r[0] * m(-1, -0.5), 0, f[2] * m(0.3, -1) + r[2] * m(-1, -0.5)], 1, 0.7), null]; o.P.fing = [0.12, 0.5 * on, 0]; }
  // (and this year's Ronnie has the card machine up at you, under his chin: £5.60, would you like to add a tip)
  if (card) { const go = snap(t, 0.10, 0.34), k = snap(t, STILL - 0.02, 0.16); o.P.R = ARMS.CARD; o.P.hold = [null, ask(put(d + 0.02 - 0.15 * k, 0.005 + 0.010 * k + jit(t, 8) * 0.004 * sh, y - 0.34 + 0.06 * go + 0.035 * k + jit(t, 7) * 0.005 * sh), r, f)]; }
  return o; }
