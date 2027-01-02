// 5 NIGHTS: THE JUMP SCARES (docs/modes/nights.md). scare(body, t, yaw) -> what's put up t seconds in: the pose (folk.js), where you're looking, the light on them. No blood, no flashing, no colour changes: it's all in the face, and the face is theirs.
// WHOSE FACE DOES WHAT: [stood there, as it goes for you, once it's on you]. The names are FACE's, below. The owner's pick (2027-01-01): a mix of the stare, the grin and nobody home. This one line changes it
export const FACES = { ronnie: ['stare', 'grin', 'nobody'], lewis: ['stare', 'grin', 'nobody'], aidan: ['stare', 'grin', 'nobody'], ben: ['stare', 'grin', 'nobody'], gold: ['stare', 'grin', 'grin'] };
// (warp: [long, wrung, eyes, shaking], lip: [lips back off the teeth, corners pulled, gone off, pupils]: folk.js. off: how far each eye's gone from looking at you. light: where from, off your own eyes)
export const FACE = {
  stare: { hea: [0.10, 0, 0.07], jaw: 0, lid: [-1.15, -1.15], lip: [0, 0.10, 0, 0.45], warp: [0, 0, 0.05, 0], light: [0.16, 0.24, 0.10] },
  grin: { hea: [0.07, 0, -0.14], jaw: 0, lid: [-1.15, -1.15], lip: [0.66, 0.80, 0, 0.6], warp: [0, 0, 0.07, 0], light: [-0.09, -0.24, 0.04] },
  nobody: { hea: [-0.02, 0.06, 0.40], jaw: 0.30, skew: 0.13, lid: [-1.1, -0.42], off: [[-0.40, 0.20], [0.16, -0.38]], lip: [0.55, -0.14, 0, 0.15], warp: [0.03, 0, 0.05, 0], light: [0.10, -0.14, -0.02] },
};
import { DEN } from './plan.js';
import { ARMS } from './folk.js';
const { PI, sin, cos, min, max, abs, floor, pow } = Math, D = PI / 180;
// how long each goes on; STILL: stood there first, not a sound (then the scream, and it's as long as the scream is)
export const STILL = 0.55, LASTS = { lewis: 1.35, aidan: 1.35, ben: 1.3, ronnie: 1.45, gold: 2.0 };
const at01 = (x) => max(0, min(1, x)), snap = (t, a, d = 0.05) => { const k = at01((t - a) / d); return k * k * (3 - 2 * k); };
const h1 = (n) => { const x = sin(n * 127.1) * 43758.5; return x - floor(x); }, jit = (t, k) => h1(floor(t * 24) + k * 31) * 2 - 1;
// how it goes for you: still, then three jerks and a stop after each, like something with cogs in. [when, how far off]
const GO = [[0, 1.16], [STILL, 0.70], [STILL + 0.17, 0.48], [STILL + 0.52, 0.31]];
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
  const e = DEN.eye, a = yaw * D, f = [-sin(a), 0, cos(a)], r = [-cos(a), 0, -sin(a)], gold = who === 'gold', put = (d, x, y) => [e[0] + f[0] * d + r[0] * x, e[1] + y, e[2] + f[2] * d + r[2] * x];
  const how = HOW[id] || 'up', d0 = how === 'far' ? 3.3 : GO[0][1]; let d = d0; for (let i = 1; i < GO.length; i++) d += (GO[i][1] - (i > 1 ? GO[i - 1][1] : d0)) * snap(t, GO[i][0], i === 1 && how === 'far' ? 0.13 : 0.05); const u = t - STILL, N = FACES[gold ? 'gold' : who], A = FACE[N[0]], B = FACE[N[1]], C = FACE[N[2]], z3 = [0, 0, 0], z4 = [0, 0, 0, 0];
  // the face goes in jerks, as the rest of it does. on: the grin, spreading a bit at a time with its eyes still on you. hm: then it's on you, and there's nobody in there: the head drops over on one side, past where it should stop, and back a bit; the eyes drift off after it
  const on = 0.42 * snap(t, STILL, 0.04) + 0.33 * snap(t, STILL + 0.17, 0.04) + 0.25 * snap(t, STILL + 0.34, 0.04), t3 = STILL + 0.74, hm = 1.16 * snap(t, t3, 0.06) - 0.16 * snap(t, t3 + 0.10, 0.08), dr = 0.35 * snap(t, t3 + 0.06, 0.05) + 0.35 * snap(t, t3 + 0.20, 0.05) + 0.3 * snap(t, t3 + 0.34, 0.05), hk = min(1, hm), lr = (p, q, r_, k) => { const v = p + (q - p) * on; return v + (r_ - v) * k; }, mix = (k, z, m = hk) => z.map((_, i) => lr((A[k] || z)[i], (B[k] || z)[i], (C[k] || z)[i], m));
  // (after it's landed: its head knocks from one side to the other in steps, its jaw chattering)
  const beat = u > 1.02 ? 1 + floor((u - 1.02) / 0.22) : 0, sh = u > 0 ? (u < 0.7 ? 1 : 0.45) : 0, k = gold ? 0.25 : 1, tilt = beat ? [0.06, -0.13, 0.09, -0.07][beat % 4] * k : 0, hea = mix('hea', z3, hm), chat = hk > 0 && !gold ? hk * (0.05 * abs(sin(u * 23)) - 0.26 * (beat ? pow(1 - at01((u - 1.02 - (beat - 1) * 0.22) / 0.10), 2) : 0)) : 0; if (beat) d += [0, 0.03, -0.02, 0.02][beat % 4] * k;      // (its jaw snaps to at every knock, and drops again)
 
  const o = { cam: { yaw, pitch: 0, roll: 0, zoom: 1 }, main: 0.14 - 0.06 * hk + 0.5 * (u > 0 ? 0 : 0.5), rest: 0.3 - 0.18 * hk, hot: 0, wob: 0, dark: 0, gold }; let x = 0, y = 0, roll = 0, L = ARMS.HANG, R = ARMS.HANG;
  // each comes in their own way, before the face is in yours
  const inn = snap(t, STILL - 0.02, 0.10); const H = u > 0 ? ARMS.UP : ARMS.HANG, G = u > 0 ? ARMS.REACH : ARMS.HANG; let back = 0; L = R = G; if (how === 'side') { x = -0.34 * (1 - inn); roll = 0.62 * (1 - inn); L = H; R = ARMS.HANG; } else if (how === 'round') { back = PI; hea[0] *= inn; L = R = ARMS.HANG; } else if (how === 'down') { y = 0.50 * (1 - snap(t, 0.10, 0.30)) - 0.005 - 0.055 * hk; L = R = H; } else if (how === 'far') L = G; else y = -0.42 * (1 - snap(t, 0.02, 0.38)); if (who === 'ben') R = ARMS.HOOK;
  if (how === 'round') d -= (0.11 - 0.07 * snap(t, STILL + 0.72, 0.10)) * inn;      // (and back again as the head drops: any nearer and you're up their nose)
  x -= 0.010 * on + 0.008 * hk; y += 0.012 * hk; d -= 0.01 * hk;
  const l = mix('light', z3); l[2] = min(l[2], d - 0.28);      // (never past the end of their nose: it goes black down one side)
  const q = 0.42 * (0.35 + 0.65 * min(1, d / 0.62)); o.face = put(d, x + jit(t, 1) * 0.008 * sh, y + jit(t, 2) * 0.008 * sh); o.add = { at: [e[0] + r[0] * l[0] + f[0] * l[2], e[1] + l[1], e[2] + r[2] * l[0] + f[2] * l[2]], c: [0.95 * q, 0.88 * q, 0.76 * q] };
  o.face = put(d, x + jit(t, 1) * 0.008 * sh, y + jit(t, 2) * 0.008 * sh);      // (where the middle of its head goes: index.js puts it there, whichever way it's leaning)
  o.P = { at: [o.face[0], 0, o.face[2]], yaw: -yaw + (back ? 0 : 180), tip: how === 'down' ? [0, 0, PI] : null, tipAt: [0, 1, 0], che: [0.07, 0, 0], neck: mix('neck', z3), hea: [hea[0] + jit(t, 4) * 0.03 * sh, hea[1] + jit(t, 7) * 0.04 * sh + (back ? PI * (0.12 + 0.88 * inn) : 0), hea[2] + tilt + roll], jaw: max(0, lr(A.jaw, B.jaw, C.jaw, hk) + chat), skew: (C.skew || 0) * hk, lid: [0, 1].map(i => lr(A.lid[i], B.lid[i], C.lid[i], dr)), eye: [0, 1].map(i => C.off ? [C.off[i][0] * dr, C.off[i][1] * dr, 0] : z3), look: { x: e[0], y: e[1], z: e[2] }, eyes: 1 - (C.off ? dr : 0), lip: mix('lip', z4), warp: mix('warp', z4), L, R, glow: 0 }; return o; }
