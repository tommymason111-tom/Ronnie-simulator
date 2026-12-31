// TOMMY'S EMOTES (group A): js/emotes.js hands each its turn (ball(em, t) ...). Built with js/emotekit/common.js.
// (his attack's ball, ballthrow in js/emotes.js and its flight in js/tommy.js, is still hairyBall there)
//
// MY BALL (5.8s): his hand down the front of his shorts, a struggle (tugs, leant back, knees going, wincing: NNNGH... IT'S
// STUCK...), POP: out it comes, held up to be admired (THE FINAL BALL.), thrown up and caught twice (a dip, a flick, up
// and back down under gravity into his waiting hand, watched all the way), then tucked back where it came from.
// ONE DAY OLDER (4.0s): a birthday badge (I'M 1 DAY OLDER) pinned on his chest; he looks down at it and polishes it,
// one finger up (ONE. WHOLE. DAY.), taps the badge twice, points at you (RESPECT YOUR ELDERS, RONNIE.), hands on hips.
// JUST TRYING TO HELP (4.4s): the innocent shrug (palms up, head on one side, eyebrows up) and a halo over his head...
// which shorts out (zap, a puff of smoke) the moment he adds ...AND I'M OLDER THAN YOU.
// EAT YOUR GREENS (4.6s): a fork with a floret of broccoli on it flown about in swoops like an aeroplane (his other arm
// the wing, banking with it, his lips buzzing), brought in to land at your mouth (EAT YOUR GREENS!, his own mouth open to
// show you how), a wait... and he eats it himself.
import * as THREE from 'three';
import * as K from './common.js';
import * as A from './act.js';
import { ramp, bump, turnBy, step, still, feet, hands, REST, SPLAY, SCOOP } from './act.js';
import { stood } from './moves.js';
import { keys, bodyKeys, armKeys, HANG, FLAT, body, arm, handOn, turned, onHip, put } from './keys.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const { ss } = A, { max, min, sin, PI } = Math;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _g = new THREE.Vector3(), _h = new THREE.Vector3(), PZ = [0, 0, 0];
const FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';
const lam = (c, o) => K.mat.lam(c, o), phong = (c, o) => K.mat.phong(c, o);
const mesh = (g, m) => new THREE.Mesh(g, m), mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const state = (em, key) => (em.marks[key] || (em.marks[key] = {}));
// (a point on the front of him (bind pose: x to his left, y up), where it is this frame on that part, and its outward normal)
function onFront(em, part, x, y, bob, out, n) { const r = em.c.rag, S = K.surface(r, x, y, 0.03 * em.kH); K.onPart(em, part, S.p, bob, out); if (n) n.copy(S.n).applyQuaternion(K.fk(em, part, bob).q); return out; }
// (his arms let this near his own trunk this frame (metres in from where they're kept off it: tommyanim.js clearArms), k of
// the way: a hand that's meant to be on him was turned out at the shoulder, well off what it was touching)
function touching(em, k, u = 0.05, l = 0.12) { if (em.warm) return; const r = em.c.rag, a = r.armRoom || (r.armRoom = { f: 0, u: 0, l: 0 }); a.f = r.frameNo || 0; a.u = u * k; a.l = l * k; }
// (text squeezed to fit a width)
function fitText(g, txt, x, y, size, maxW, weight = '900') { let s = size; do { g.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (g.measureText(txt).width > maxW && s > 8); g.fillText(txt, x, y); }

// ===================================================================== MY BALL
const BALL_AT = { x: 0.045, y: -0.11, z: 0.03 };      // (where his palm grabs: from the middle, his hip joints' height and the cloth, metres)
const GRAB = { thumb: 0.3, index: 0.42, middle: 0.45, ring: 0.48, pinky: 0.5 };      // (cupped round it)
// the ball: skin (wrinkled, a seam down the middle, mottled, faint veins), curly hairs rooted in it; one shape for everyone
const BALL_R = 0.045;
const ballGeo = () => K.geo('tm-ball', () => { const R = BALL_R, g = new THREE.SphereGeometry(R, 36, 26), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 260) * Math.sin(v.y * 240) * Math.sin(v.z * 280), seam = Math.exp(-Math.pow(v.x / R * 7, 2)) * (v.z > 0 ? 1 : 0.5);
    v.multiplyScalar(1 + n * 0.03 + Math.sin(v.y * 90 + v.z * 40) * 0.018 - seam * 0.035); v.y *= 1.1; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; });
const hairGeo = () => K.geo('tm-ballhair', () => { const R = BALL_R, pts = [], up = new THREE.Vector3(0, 1, 0), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  for (let k = 0; k < 150; k++) {
    const z = K.rnd(k) * 2 - 1, a = K.rnd(k + 300) * Math.PI * 2, rr = Math.sqrt(1 - z * z), n = new THREE.Vector3(rr * Math.cos(a), z * 1.1, rr * Math.sin(a));
    t1.crossVectors(n, Math.abs(n.y) < 0.9 ? up : X).normalize(); t2.crossVectors(n, t1);
    const root = n.clone().multiplyScalar(R * 0.97), L = R * (0.2 + K.rnd(k + 600) * 0.24), curl = K.rnd(k + 900) * 6.28; let prev = root.clone();
    for (let j = 1; j <= 5; j++) { const s = j / 5, c = curl + s * 4.5, q = root.clone().addScaledVector(n, L * s * 0.55).addScaledVector(t1, Math.cos(c) * L * 0.28 * s).addScaledVector(t2, Math.sin(c) * L * 0.28 * s); pts.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g; });
const ballTex = () => K.tex('tm-ballskin', 256, 128, (g, w, h) => {
  g.fillStyle = '#d6b294'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = K.rnd(i) * w, y = K.rnd(i + 500) * h, r = 2 + K.rnd(i + 900) * 7; g.fillStyle = `rgba(${150 + (K.rnd(i + 1300) * 40 | 0)},${86 + (K.rnd(i + 1700) * 30 | 0)},78,0.13)`; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, Math.PI * 2); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(112,82,150,0.3)'; g.lineWidth = 1 + K.rnd(i + 2000) * 1.5; let x = K.rnd(i + 2100) * w, y = K.rnd(i + 2200) * h; g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 4; j++) { const nx = x + (K.rnd(i * 7 + j + 2300) - 0.5) * 60, ny = y + (K.rnd(i * 7 + j + 2400) - 0.5) * 40; g.quadraticCurveTo((x + nx) / 2 + (K.rnd(i * 7 + j + 2500) - 0.5) * 20, (y + ny) / 2, nx, ny); x = nx; y = ny; } g.stroke(); }
  for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(118,78,58,0.24)'; g.lineWidth = 1; const x = K.rnd(i + 3000) * w, y = K.rnd(i + 3100) * h; g.beginPath(); g.moveTo(x - 8, y); g.quadraticCurveTo(x, y + (K.rnd(i + 3200) - 0.5) * 6, x + 8, y + (K.rnd(i + 3300) - 0.5) * 4); g.stroke(); }
});
const HAIR = K.keepMat(new THREE.LineBasicMaterial({ color: 0x2a180c }));
export function ballModel() { const g = new THREE.Group(); g.name = 'tball'; g.add(mesh(ballGeo(), lam(0xffffff, { map: ballTex(), emissive: 0x24130a })), new THREE.LineSegments(hairGeo(), HAIR)); return g; }
// each throw: [let go, caught]
const TOSS = [[2.35, 3.2], [3.55, 4.4]];
// THE BEATS: a look each way (is anybody watching?), his right foot out and his hand in; tugged at three times, a different way each time (his left hand on his knee to pull against;
// round the other way; a leg up off the floor), every one with a dip before it; POP, and it sends him back a step; shown to you; down and up and it's thrown, his eyes on it and his
// feet under it, given to as it lands; thrown again and he couldn't care less, a hand on his hip, looking at you, till he has to lunge for it; phew; back in, a wriggle, home.
const BALL_B = bodyKeys([
  //  t   sway shift bob   hips        chest         head         heels
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.17,   3,   0,  -1,   0,  8,  2,   4, 12, -2,   2, 34,  3,  0],
  [0.38,   5,  -1,  -3,   4, -6,  3,  12,-10,  2,   6,-32, -3,  0],
  [0.60,  -1,  -4,  -7,  12,  2,  0,  38, 12,-10,  36,  4, -6,  0],
  [0.70,  -2,  -5, -10,  14,  2,  0,  42, 14,-12,  38,  6, -6,  0],      // (down...
  [0.84,   1,   3,  -2, -10,  0, -3,  28,  9,-15,   4, -8,-16,  7],      // and up on it: one)
  [0.99,   3,  -4, -10,  12, 10,  2,  41, 22, -8,  36, 18,  6,  0],
  [1.12,  -2,   2,  -3,  -8,-12,  3,  30, -6,-16,   8,-22, 15,  6],      // (two)
  [1.27,  -5,  -4, -11,  12, -4,  0,  42, 10,-12,  40,  4,  4,  0],
  [1.42,  -8,   1,  -4,  -6, -8, -5,  30,  4,-18,   6, 10, -8,  0],      // (three, a leg up)
  [1.55,  -8,   0,  -6,  -4, -4, -4,  34,  8,-17,  20, 16,-12,  0],
  [1.66,  -7,   2,  -4,  -8, -8, -5,  28,  2,-18,   0,  4,-10,  0],
  [1.80,  -4, -11,  -4, -12, -10, 2, -16,-16,  4, -18,-24, -6,  0],      // (POP)
  [1.96,   0, -12,  -9,   4, -2,  0,   8, -8,  0,   4,-18, -4,  0],
  [2.12,   4,  -8,  -2,   0,  8,  3,  -6,  4, -3,  -8,-20,  4,  0],
  [2.24,   2,  -6, -12,  12,  2,  0,  20, -4, -2,  18,-10,  0,  0],
  [2.35,  -1,  -3,   2,  -6, -2, -1,  -6, -8,  2, -16, -4,  0, 16],      // (thrown)
  [2.50,  -2,  -4,   0,  -2, -2,  0,  -9, -4,  0, -10, -3,  0,  8],
  [2.72,   3,  -2,  -4,   2,  4,  3,  -4,  6, -3,   0, -4,  4,  0],
  [2.96,  -4,   1,  -4,   4, -4, -3,   0, -6,  3,   0,  2, -4,  0],
  [3.18,  -2,   2,  -2,   4, -2,  0,   4, -6,  1,   0, -2,  0,  0],
  [3.31,  -4,   0, -13,  14, -5,  0,  24,-10, -2,  22, -4, -4,  0],      // (caught)
  [3.41,  -2,   1,  -9,   8,  0,  0,  12, -2,  0,   4, 10,  4,  0],
  [3.47,  -1,   1, -12,  12,  0,  0,  18,  0, -1,  14,  2,  2,  0],
  [3.56,   0,   3,   2,  -6,  0,  1,  -7,  0,  2, -12,  0,  0, 17],      // (thrown)
  [3.72,   5,   0,  -1,  -4,  8,  5,  -8, 14, -4,  -4, 24,  6,  0],
  [3.90,   7,  -1,  -2,  -3, 10,  7,  -5, 16, -7,  -3, 28, 10,  0],      // (couldn't care less)
  [4.06,   6,   0,  -3,  -2,  8,  6,  -2, 12, -6,  -2, 20, 12,  0],
  [4.18,   2,   0,  -6,   4, -4,  0,   6,-10,  0, -26,-18,  0,  0],      // (oh no)
  [4.40, -14,   5, -13,  10,-14, -6,  20,-24,-10,   4,-28, -8,  0],      // (got it)
  [4.52, -15,   5, -16,  14,-16, -6,  28,-26,-12,  26,-26, -8,  0],
  [4.72,  -4,   1,  -3,  -2, -2,  1,  -8, -4,  2, -10,  6,  6,  0],
  [4.86,   3,   0,  -4,   2,  6,  3,   8,  8, -2,   6, 30,  4,  0],
  [5.00,   0,  -3,  -6,  10,  0,  0,  32,  6, -8,  22,-26, -2,  0],
  [5.20,  -2,  -5, -11,  14,  0,  0,  43, 13,-12,  38,  4, -6,  0],      // (back in)
  [5.34,   5,   1,  -5,  -6,  8, 10,  24, 12,-12,  10,  8, 10,  0],
  [5.47,  -5,   0,  -4,  -4, -8,-10,  16,  4,-10,   4,-10,-10,  0],
  [5.60,   3,   0,  -2,  -2,  3,  4,   6,  2, -3,  -2,  8,  5,  0],
  [5.78,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
// where his right hand goes when it isn't down there (across to his left, up, ahead: his own frame, metres)
const BALL_R_AT = keys([[1.68, -0.02, 0.84, 0.24], [1.83, -0.34, 1.5, 0.4], [1.98, -0.27, 1.24, 0.42], [2.12, -0.2, 1.43, 0.42], [2.25, -0.13, 0.98, 0.36], [2.35, -0.11, 1.27, 0.38], [2.46, -0.12, 1.36, 0.36], [2.7, -0.15, 1.14, 0.35], [3.0, -0.1, 1.19, 0.38], [3.2, -0.12, 1.15, 0.38], [3.31, -0.13, 0.92, 0.36], [3.41, -0.12, 1.06, 0.38],
  [3.48, -0.11, 0.96, 0.37], [3.56, -0.1, 1.27, 0.38], [3.66, -0.13, 1.34, 0.36], [3.9, -0.27, 1.0, 0.26], [4.12, -0.26, 1.03, 0.28], [4.27, -0.24, 1.2, 0.34], [4.4, -0.4, 1.09, 0.42], [4.52, -0.42, 0.86, 0.42], [4.72, -0.2, 1.36, 0.42], [4.88, -0.1, 1.1, 0.42], [5.0, -0.02, 0.98, 0.36]]);
const BALL_L = armKeys([
  [0.00, ...HANG], [0.2, 14, 12, 34, 10, 10, 8], [0.42, 24, 22, 46, 0, 40, 10], [0.7, 34, 26, 36, 0, 60, 10], [1.0, 30, 40, 30, -10, 40, 0], [1.16, 14, 62, 52, -20, 50, 10], [1.3, 26, 40, 40, 0, 50, 10],
  [1.46, 20, 84, 34, -10, 60, -10], [1.58, 26, 74, 46, -10, 50, 14], [1.68, 16, 88, 40, -10, 60, -10], [1.82, -16, 58, 60, -20, 30, 20], [1.98, 24, 34, 60, 0, 10, 0], [2.14, 44, 16, 74, 10, -70, 0], [2.25, 6, 22, 40, 0, -10, 6], [2.37, -22, 34, 34, 0, 20, 10],
  [2.56, 40, 34, 84, 0, -20, -10], [2.78, 66, 30, 78, 0, -40, -16], [3.02, 50, 24, 88, 10, -60, 0], [3.2, 40, 20, 78, 20, -70, 0], [3.33, 22, 28, 60, 10, -40, 10], [3.46, 8, 22, 46, 0, 0, 10], [3.58, -18, 30, 30, 0, 20, 10], [3.8, 0, 34, 70, 0, 0, 0],
  [4.1, 0, 36, 70, 0, 0, 0], [4.26, 30, 60, 60, -10, 40, 0], [4.42, -6, 82, 26, -20, 50, -14], [4.56, -10, 66, 40, -20, 40, 10], [4.74, 36, 18, 108, 40, 20, 14], [4.9, 24, 16, 80, 30, 10, 0], [5.06, 24, 30, 50, 0, 40, 10], [5.24, 22, 42, 46, -10, 50, 10], [5.4, 4, 34, 62, 0, 20, 10], [5.54, 12, 16, 40, 10, 10, 6], [5.76, ...HANG]]);
const H1 = hands(), F1 = feet();
const palmDown = [0.42, -0.9, -0.05], backOut = [-0.1, 0.15, 1];
const toss = (t) => { for (const [a, z] of TOSS) if (t >= a && t < z) { const k = (t - a) / (z - a); return 4.9 * (z - a) * (z - a) * k * (1 - k); } return 0; };      // (how far up it is)
export function ball(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, st = warm ? {} : state(em, 'ball'), s = stood(em);
  const b = em.prop('tball', ballModel), out = t > 1.7 && t < 5.22, ti = TOSS.findIndex(([a, z]) => t >= a && t < z), up = ti >= 0;
  b.visible = out;
  // ---- his feet: the right one out to brace himself; the left up in the air for the third go; sent back a step by the POP; two little ones to get under the ball; a lunge; home
  const F = still(F1), k = kH, { L, R } = F;
  step(R, t, 0.3, 0.52, -0.1 * k, 0.02 * k, 0.06 * k); const kick = bump(t, 1.32, 1.46, 1.6, 1.74); L.up += 0.17 * k * kick; L.z -= 0.13 * k * kick; L.th += 0.75 * kick;
  step(R, t, 1.71, 1.9, 0, -0.2 * k, 0.07 * k); step(L, t, 1.86, 2.04, 0.02 * k, -0.06 * k, 0.05 * k); step(L, t, 2.56, 2.74, -0.06 * k, 0.05 * k, 0.05 * k); step(R, t, 2.8, 3.0, 0.05 * k, 0.12 * k, 0.05 * k);
  step(R, t, 4.17, 4.38, -0.24 * k, 0.12 * k, 0.07 * k); step(R, t, 4.56, 4.76, 0.24 * k, -0.06 * k, 0.05 * k); step(R, t, 5.22, 5.38, 0.05 * k, 0, 0.05 * k); step(L, t, 5.36, 5.52, 0.04 * k, 0.01 * k, 0.05 * k);
  const bob = body(em, t, BALL_B, F, s);
  // (his eyes on it, up and down again; not the second time, till it's nearly on him)
  const see = up ? (ti ? ramp(t, 4.08, 4.2) : ramp(t, TOSS[0][0], TOSS[0][0] + 0.1)) * (1 - ramp(t, TOSS[ti][1] - 0.06, TOSS[ti][1] + 0.1)) : 0; if (see > 0) turnBy(P.head, -58 * see * min(1, toss(t) / 0.85), 0, 0);
  const tug = bump(t, 0.72, 0.84, 0.86, 0.96) + bump(t, 1.0, 1.12, 1.14, 1.24) + bump(t, 1.3, 1.42, 1.66, 1.7), pop = bump(t, 1.68, 1.76, 1.86, 2.1), oh = bump(t, 4.1, 4.18, 4.3, 4.42);
  K.face(em, { jaw: max(0.14 * tug, 0.7 * pop, 0.3 * see, 0.6 * oh, 0.25 * bump(t, 4.44, 4.56, 4.7, 4.9)), blink: max(0.75 * tug, bump(t, 3.88, 3.93, 3.95, 4.0)), brow: max(0.9 * pop, 0.5 * see, 0.45 * bump(t, 2.0, 2.15, 2.25, 2.4), 0.9 * oh, 0.5 * bump(t, 3.6, 3.75, 4.0, 4.1)) - 0.6 * tug, smile: 0.5 * bump(t, 1.95, 2.1, 4.05, 4.12) + 0.5 * ramp(t, 4.5, 4.7) * (1 - ramp(t, 4.95, 5.1)) });
  // ---- his left arm: on his knee to pull against, out to balance, shown at the ball, on his hip as if it's nothing
  arm(em, H1, 'L', 1, BALL_L(t));
  if (!warm) { const kn = bump(t, 0.5, 0.68, 0.9, 1.04); if (kn > 0) { const U = r.parts.uLegL.def; _a.copy(U.a).lerp(U.b, 0.8); _a.z += 0.085 * kH; _a.x += 0.035 * kH; K.reach(em, 'L', K.onPart(em, 'uLegL', _a, bob, _a), 0.07, kn, [1, 0.3], bob); turned(H1, 'L', [-0.3, -0.75, 0.5], [0.3, 0.45, 0.85], kn); }
    onHip(em, H1, 'L', 1, bump(t, 3.62, 3.82, 4.06, 4.2), bob); }
  A.shape(H1.hand.L, REST, SPLAY, max(0.7 * bump(t, 1.3, 1.45, 1.8, 2.0), 0.9 * bump(t, 4.2, 4.35, 4.6, 4.75), 0.5 * bump(t, 2.5, 2.7, 3.1, 3.3)));
  // ---- his right: over his crotch, held on to (the tugs lift it a little, never off him); up out with it; and wherever the ball needs it
  const dig = max(ramp(t, 0.22, 0.56) * (1 - ramp(t, 1.69, 1.8)), ramp(t, 4.98, 5.2) * (1 - ramp(t, 5.42, 5.62)));
  em.standArms('R', -1, [0.16, -1, 0.1], [0.14, -1, 0.24]);
  if (!warm) {
    const yW = r.parts.uLegL.def.a.y + BALL_AT.y * kH, n = _b, inT = onFront(em, 'pelvis', BALL_AT.x * kH, yW, bob, _c, n);
    inT.addScaledVector(K.fwdOf(r, n), (BALL_AT.z + 0.012 * tug) * kH).addScaledVector(Y, 0.02 * tug * kH); touching(em, max(dig, 0.35 * bump(t, 4.7, 4.95, 5.1, 5.3)), 0.12, 0.25);
    const go = ramp(t, 1.7, 1.8) * (1 - ramp(t, 4.98, 5.2)), p = BALL_R_AT(t), at = _e.copy(inT).lerp(K.onFloor(em, p[0], p[1], p[2], _d), go);
    K.reach(em, 'R', at, 0.075 - 0.03 * dig, ramp(t, 0.18, 0.54) * (1 - ramp(t, 5.44, 5.72)), [0.6, 0.6], bob);
    // ---- the ball: in his cupped hand, the palm up under it, or up in the air between the hand's letting go and its catch (his hand stays as it held it)
    if (out) { b.scale.setScalar(kH * (1 + 0.04 * sin(t * 9))); const palm = K.endAt(em, 'lArmR', 'b', bob, _a);
      st.held = K.hold(em, 'R', b, 'apple', { key: 'apple#tball', aim: { at: palm.addScaledVector(Y, 1).addScaledVector(K.fwdOf(r, _g), 0.12 + 0.6 * pop), axis: '-x' } });
      if (up) { const [a, z] = TOSS[ti], q = st['t' + ti] || (st['t' + ti] = {}), kk = (t - a) / (z - a), pz = BALL_R_AT(z, PZ), to = K.onFloor(em, pz[0], pz[1], pz[2], _h);
        if (!q.off) q.to = to.clone();
        K.late(em, () => { if (b.parent !== em.scene) em.scene.attach(b); if (!q.p0) q.p0 = b.position.clone(); _a.copy(b.position); _f.copy(q.to).setY(q.to.y + 0.05 * kH);
          b.position.lerpVectors(q.p0, _f, kk).addScaledVector(Y, toss(t)); b.position.lerp(_a, ramp(kk, 0.84, 1)); b.quaternion.premultiply(_q.setFromAxisAngle(X, PI * 2 * kk)); }); } }
  }
  if (!warm && t >= 5.22 && st.held) { K.letGo(em, 'R'); st.held = false; }
  em.at(t, 0.7, 'n', () => em.say('NNNGH...', null, 'grunt')); em.at(t, 1.2, 'o', () => em.say('IT\'S STUCK...'));
  em.at(t, 1.7, 'p', () => em.say('POP!', null, 'pop')); em.at(t, 2.0, 'a', () => em.say('THE FINAL BALL.'));
  TOSS.forEach(([a, z], i) => { em.at(t, a, 'w' + i, () => em.say('', null, 'whoosh')); em.at(t, z, 'c' + i, () => em.say('', null, 'slap')); });
  em.at(t, 5.2, 'in', () => em.say('', null, 'squish'));
  handOn(em, H1, 'R', -1, 0, 6); turned(H1, 'R', palmDown, backOut, dig);
  return { hand: { L: H1.hand.L, R: st.held ? undefined : A.shape(H1.hand.R, REST, GRAB, ramp(t, 0.2, 0.5) * (1 - ramp(t, 5.4, 5.6))) }, along: H1.along, back: H1.back, bob };
}

// ===================================================================== ONE DAY OLDER
// the badge: a big round birthday badge (a rolled tin rim, the printed face: I'M 1 DAY OLDER, stars) on two ribbon tails
const badgeTex = () => K.tex('tm-badge', 256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w * 0.42, h * 0.36, 10, w / 2, h / 2, w * 0.52); gr.addColorStop(0, '#fff7b0'); gr.addColorStop(0.55, '#ffd23f'); gr.addColorStop(1, '#f2a100'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const star = (x, y, R) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  g.fillStyle = '#ff4f8b'; for (const [x, y, s] of [[0.16, 0.5, 11], [0.84, 0.5, 11], [0.3, 0.86, 7], [0.7, 0.86, 7], [0.3, 0.13, 6], [0.7, 0.13, 6]]) star(x * w, y * h, s);
  g.strokeStyle = '#c2185b'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 9, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#c2185b'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitText(g, 'I\'M', w / 2, h * 0.24, 38, 120); fitText(g, '1 DAY', w / 2, h * 0.49, 86, 170); fitText(g, 'OLDER', w / 2, h * 0.73, 50, 150);
});
const badgeGeo = () => K.bake('tm-badge', () => {
  const tail = (sx) => { const s = new THREE.Shape(), w = 0.016, L = 0.058; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, -L); s.lineTo(0, -L + 0.01); s.lineTo(-w / 2, -L); s.closePath();
    return new THREE.ShapeGeometry(s).rotateZ(sx * 0.2).translate(sx * 0.009, -0.004, -0.0006); };
  return [[new THREE.TorusGeometry(0.0362, 0.0022, 8, 56).translate(0, 0, 0.003), 0], [new THREE.CylinderGeometry(0.0365, 0.0365, 0.0036, 56).rotateX(Math.PI / 2).translate(0, 0, 0.0018), 0],
    [new THREE.CircleGeometry(0.0358, 56).translate(0, 0, 0.0046), 1], [tail(1), 2], [tail(-1), 2]];
});
export function badgeModel() { const g = new THREE.Group(); g.name = 'badge';
  g.add(mesh(badgeGeo(), [phong(0xdadada, { shininess: 120, specular: 0x888888 }), phong(0xffffff, { map: badgeTex(), shininess: 70, specular: 0x555555 }), phong(0x1565c0, { shininess: 60, side: THREE.DoubleSide })])); return g; }
// THE BEATS: the badge lands on him and knocks him back a touch; he pulls his shirt out to see it and gives it a rub; ONE. (a step in, a finger up) WHOLE. DAY. (his weight, his head and
// the other shoulder each time, higher every word); chest stuck out, two taps on it; wound up and pointed right at you with a big step, a wag of the finger, his head going with it; back
// to where he was, hands on his hips, a nod: that's that.
const OLD_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.11,   0,  -4,  -1,  -5,  0,  0, -10,  4,  0,  -6,  4,  0,  4],      // (it's on)
  [0.26,   3,  -2,  -3,   2,  4,  3,   5,  6,  2,  30, 12,  6,  0],
  [0.42,   5,  -2,  -5,   5,  7,  4,  12, 12,  4,  36, 16, 10,  0],      // (a rub)
  [0.58,   2,  -2,  -6,   6,  2,  1,  14,  6,  1,  33, 18,  3,  0],
  [0.73,   5,  -2,  -4,   4,  7,  4,   9, 13,  5,  35, 13, 12,  0],
  [0.87,   2,  -5,  -8,   9, -6,  0,  14,-12, -2,  12,  2,  0,  0],
  [1.00,  -4,   3,   1,  -5, -4, -3,  -8, -6,  4, -10,-10,-10,  8],      // (ONE.)
  [1.16,  -2,   3,  -6,   5,  0,  0,   5,  2,  1,   6, -2,  0,  0],
  [1.32,   5,   5,   1,  -5,  6,  4,  -9, 12, -5,  -9,  8, 12,  9],      // (WHOLE.)
  [1.47,   1,   5,  -7,   6,  0,  0,   6,  0,  0,   8,  2,  2,  0],
  [1.62,  -5,   8,   2,  -6, -6, -4, -12,-10,  6, -14, -8,-12, 12],      // (DAY.)
  [1.80,   0,   3,  -5,   4,  2,  0,   0,  6,  0,   6,  8,  2,  0],
  [1.96,   3,   1,  -1,  -7,  4,  3, -16,  8,  2,   8, 14,  7,  0],
  [2.06,   1,  -2,  -4,  -1,  4,  1,  -6, 10,  1,  16, 14,  3,  0],      // (tap)
  [2.15,   3,   1,  -1,  -7,  4,  3, -16,  7,  3,   4, 10,  9,  0],
  [2.24,   1,  -2,  -4,  -2,  4,  1,  -7, 10,  1,  15, 13,  3,  0],      // (tap)
  [2.38,  -3,  -8,  -7,   7,-12, -2,   6,-24, -4,   4,  4, -4,  0],      // (wound up)
  [2.54,   3,  15,  -9,  10, 12,  3,  20, 26,  5,   6, -4,  6,  0],      // (YOU.)
  [2.66,   2,  11,  -7,   6,  8,  1,  12, 18,  2,  -2,  2,  4,  0],
  [2.80,   4,  12,  -8,   7, 10,  3,  14, 22,  4,   2,-16, 10,  0],
  [2.94,   0,  11,  -7,   6,  6, -1,  12, 14, -1,   0, 14, -8,  0],
  [3.08,   3,  12,  -8,   7, 10,  2,  14, 20,  3,   4,-12,  6,  0],
  [3.24,  -5,   6,  -5,   2,  0, -3,   2,  4,  1,  -4,  4, -6,  0],
  [3.42,   5,   0,  -2,  -3,  5,  5, -10,  6, -3, -10, -8,  8,  0],
  [3.56,   1,   0,   0,  -5,  0,  0, -14,  0,  0, -13,  2,  0,  5],
  [3.66,  -2,   0,  -4,   0, -2, -2,  -6, -2,  2,  14,  0, -4,  0],      // (a nod)
  [3.80,  -4,   0,  -1,  -3, -4, -4,  -9, -4,  4,  -8, -6, -6,  0],
  [3.97,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const OLD_R = armKeys([
  [0.00, ...HANG], [0.12, 14, 16, 30, 10, 0, 0], [0.3, 40, 16, 80, 40, 30, 0], [0.8, 30, 22, 80, 40, 30, 10], [0.9, 26, 34, 112, -26, 40, 14], [1.0, 48, 38, 112, -30, 58, 0], [1.16, 32, 38, 122, -30, 52, 10], [1.32, 56, 38, 108, -28, 58, -6], [1.47, 36, 40, 122, -30, 52, 12], [1.62, 70, 44, 98, -26, 60, -10],
  [1.8, 50, 26, 110, 10, 50, 4], [2.3, 40, 30, 110, 20, 40, 6], [2.4, 14, 40, 122, -6, 30, 10], [2.54, 88, 6, 6, 0, 50, 0], [2.66, 82, 9, 20, 0, 40, 8], [2.8, 86, 14, 12, -14, 46, -8], [2.94, 82, 0, 20, 14, 40, 10], [3.08, 85, 12, 12, -10, 46, -6], [3.24, 46, 26, 60, 0, 20, 10], [3.42, 6, 34, 76, 0, 0, 0], [3.74, 0, 34, 70, 0, 0, 0], [3.95, ...HANG]]);
const OLD_L = armKeys([
  [0.00, ...HANG], [0.12, 20, 14, 40, 20, 0, 0], [0.3, 14, 30, 110, 40, 0, 0], [0.8, 14, 34, 108, 40, 0, 0], [1.02, 0, 36, 74, 0, 0, 0], [1.7, 0, 36, 66, 0, 0, 0], [1.95, -10, 28, 50, 0, -20, -10], [2.06, 0, 26, 56, -10, -40, -10], [2.24, -6, 30, 52, -12, -40, -14], [2.38, 40, 20, 56, 10, 10, 10], [2.54, -34, 30, 34, 0, 20, 16], [2.7, -24, 28, 46, 0, 10, 8],
  [2.94, -28, 32, 40, 0, 20, 12], [3.1, -14, 28, 54, 0, 10, 8], [3.3, 4, 36, 74, 0, 0, 0], [3.72, 0, 34, 70, 0, 0, 0], [3.95, ...HANG]]);
const H2 = hands(), F2 = feet(), POINTS = { thumb: 0.75, index: 0, middle: 0.96, ring: 1, pinky: 1 };
export function older(em, t) {
  const r = em.c.rag, kH = em.kH, warm = em.warm, D = em.dur || 4.0, s = stood(em), F = still(F2), k = kH;
  const bd = em.prop('badge', badgeModel);
  step(F.R, t, 0.86, 1.02, -0.02 * k, 0.15 * k, 0.06 * k); step(F.L, t, 2.36, 2.55, 0.02 * k, 0.32 * k, 0.09 * k); step(F.L, t, 3.12, 3.32, -0.02 * k, -0.32 * k, 0.07 * k); step(F.R, t, 3.34, 3.52, 0.02 * k, -0.15 * k, 0.06 * k);
  const bob = body(em, t, OLD_B, F, s);
  // ---- the badge, on his chest (left side), on his shirt
  const on = ss((t - 0.06) / 0.16) * (1 + 0.3 * Math.sin(Math.min(1, Math.max(0, t - 0.06) / 0.32) * Math.PI)) * (1 - ramp(t, D - 0.3, D - 0.08));
  const b0 = warm ? null : K.surface(r, 0.135 * kH, r.parts.chest.def.center.y + 0.045 * kH, 0.03 * kH);
  if (!warm) { bd.scale.setScalar(kH * max(0.001, on)); bd.visible = on > 0.01; K.pin(em, bd, 'chest', _a.copy(b0.p).addScaledVector(b0.n, 0.002 * kH), _q.setFromUnitVectors(Z, b0.n)); }
  const word = bump(t, 0.94, 1.0, 1.06, 1.18) + bump(t, 1.26, 1.32, 1.38, 1.5) + bump(t, 1.56, 1.62, 1.7, 1.84), tap = max(bump(t, 2.0, 2.06, 2.07, 2.15), bump(t, 2.18, 2.24, 2.25, 2.33));
  const rub = bump(t, 0.24, 0.38, 0.76, 0.86), at2 = bump(t, 1.84, 1.98, 2.28, 2.38), hipsL = max(bump(t, 0.98, 1.2, 1.7, 1.9), bump(t, 3.24, 3.46, 3.7, 3.92)), hipR = bump(t, 3.26, 3.48, 3.7, 3.92);
  K.face(em, { jaw: 0.22 * word + 0.3 * bump(t, 2.42, 2.52, 2.62, 2.9), blink: 0.42 * bump(t, 1.86, 2.0, 2.3, 2.4) + 0.35 * ramp(t, 3.4, 3.56) * (1 - ramp(t, 3.8, 3.95)) + 0.2 * rub, brow: 0.4 * bump(t, 0.06, 0.14, 0.3, 0.5) + 0.7 * bump(t, 0.9, 1.0, 1.8, 2.0) + 0.5 * bump(t, 3.3, 3.5, 3.8, 3.95) - 0.5 * bump(t, 2.4, 2.52, 3.0, 3.2), smile: 0.5 * rub + 0.55 * ramp(t, 3.35, 3.55) * (1 - ramp(t, 3.8, 3.97)) });
  // ---- his arms: his left pulls the shirt out by its edge, then it's on his hip; his right rubs, counts, taps and points
  arm(em, H2, 'L', 1, OLD_L(t)); arm(em, H2, 'R', -1, OLD_R(t));
  if (!warm) {
    const n = _b, bp = onFront(em, 'chest', b0.p.x, b0.p.y, bob, _c, n); touching(em, max(rub, at2), 0.1, 0.2);
    if (rub > 0) { K.reach(em, 'L', onFront(em, 'chest', b0.p.x - 0.035 * kH, b0.p.y - 0.15 * kH, bob, _d, null).addScaledVector(n, 0.03 * kH), 0.08, bump(t, 0.14, 0.32, 0.68, 0.92), [1, 0.4], bob); handOn(em, H2, 'L', 1, 10, 10); turned(H2, 'L', [-0.75, 0.5, 0.35], [0.3, -0.1, 1], bump(t, 0.14, 0.32, 0.68, 0.92));
      K.reach(em, 'R', _d.copy(bp).addScaledVector(n, 0.035 * kH).add(_e.set(Math.cos(t * 17) * 0.016 * kH, Math.sin(t * 17) * 0.014 * kH, 0)), 0.045, rub, [0.9, 0.5], bob); handOn(em, H2, 'R', -1, 60, 20); turned(H2, 'R', [0.85, 0.3, 0.1], [0, 0.15, 1], rub); }
    if (at2 > 0) { K.reach(em, 'R', _d.copy(bp).addScaledVector(n, (0.012 + 0.06 * (1 - tap)) * kH), 0, at2, [0.8, 0.5], bob); handOn(em, H2, 'R', -1, 40, 10); turned(H2, 'R', [0.55, -0.1, -0.85], [-0.3, 0.9, 0.2], at2); }
    onHip(em, H2, 'L', 1, hipsL, bob); onHip(em, H2, 'R', -1, hipR, bob);
  }
  em.at(t, 0.08, 'on', () => em.say('', null, 'ting'));
  em.at(t, 1.0, 'a', () => em.say('ONE. WHOLE. DAY.')); [2.06, 2.24].forEach((w, i) => em.at(t, w, 't' + i, () => em.say('', null, 'tap')));
  em.at(t, 2.45, 'b', () => em.say('RESPECT YOUR ELDERS, RONNIE.'));
  A.shape(H2.hand.L, REST, SCOOP, 0.8 * hipsL); A.shape(H2.hand.R, REST, POINTS, ramp(t, 0.84, 0.96) * (1 - ramp(t, 3.14, 3.28))); if (rub > 0) A.shape(H2.hand.L, REST, GRAB, rub);
  return { hand: H2.hand, along: H2.along, back: H2.back, bob };
}

// ===================================================================== JUST TRYING TO HELP
// the halo: a gold ring with a glow round it (the glow a ring too, flat, added light), over his head
const haloGlowTex = () => K.tex('tm-haloglow', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,230,120,0)'); gr.addColorStop(0.42, 'rgba(255,230,120,0.0)'); gr.addColorStop(0.68, 'rgba(255,224,110,0.85)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const GLOW = { m: null };
export function haloModel() { const g = new THREE.Group(); g.name = 'halo';
  g.add(mesh(K.geo('tm-halo', () => new THREE.TorusGeometry(0.12, 0.011, 12, 64).rotateX(Math.PI / 2)), K.mat.std(0xffcf40, { emissive: 0xffb300, emissiveIntensity: 0.85, metalness: 0.5, roughness: 0.3 })));
  const gm = GLOW.m || (GLOW.m = K.keepMat(new THREE.MeshBasicMaterial({ map: haloGlowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
  const gl = mesh(K.geo('tm-haloglow', () => new THREE.PlaneGeometry(0.42, 0.42).rotateX(-Math.PI / 2)), gm); gl.name = 'glow'; g.add(gl); return g; }
// THE BEATS: up come his palms, his shoulders and his knees give (me?), the halo; he looks up at it, chuffed; hands together under his chin, swaying; a bigger shrug, a step out to the
// side, his head wobbling; then he leans right in, a finger up (...AND I'M OLDER THAN YOU): the halo shorts out, he ducks, looks up, wafts the smoke away; oh well.
const HELP_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.16,   1,   0,  -5,   6,  2,  0,  10,  2,  0,  12,  4,  0,  0],
  [0.36,  -3,  -2,   0,  -4, -4, -3,  -9, -4,  4,   2, -6, 16,  5],      // (me?)
  [0.52,  -4,  -2,  -3,   1, -3, -3,  -4, -4,  5,   6, -4, 20,  0],
  [0.70,  -2,  -2,  -2,  -2, -2, -1,  -7, -1,  2,   2,  2, 12,  0],
  [0.90,   3,  -3,  -1,  -5,  5,  3, -11,  6, -2, -30,  6, -4,  0],      // (look at that)
  [1.08,   4,  -2,  -3,   0,  6,  4,  -4,  8, -3, -20,  8, -8,  0],
  [1.24,  -5,   0,  -5,   5, -7, -5,   6, -9,  6,   8, -8, 18,  0],      // (butter wouldn't melt)
  [1.42,   5,   0,  -5,   5,  7,  5,   6,  9, -6,   8,  8,-18,  0],
  [1.54,   2,  -1,  -8,   8,  3,  2,  14,  4, -2,  16,  4, -6,  0],
  [1.70,   7,  -2,   0,  -5,  6,  5, -13,  8, -5,  -2,  4,-20,  6],      // (a bigger one)
  [1.86,   5,  -2,  -5,   3,  3,  3,  -5,  4, -3,   5, -8, -4,  0],
  [2.00,   7,  -1,  -3,   0,  5,  5,  -8,  7, -4,   2, 10,-18,  0],
  [2.14,   4,  -1,  -5,   3,  2,  2,  -4,  2, -2,   6, -6,  0,  0],
  [2.30,   1,  -8,  -5,   2, -8,  0,  -4,-14,  0,  -4,  4,  4,  0],
  [2.44,  -5,  12,  -8,  10,  6, -3,  22, 14,  4,   2, -6,-10,  0],      // (older than you)
  [2.55,  -4,  10,  -6,   6,  4, -3,  16, 10,  3, -10, -4,-12,  0],
  [2.64,  -5,  11,  -7,   8,  6, -3,  19, 12,  4,  -4, -6,-10,  0],
  [2.75,  -3,   2, -17,  18, -6,  0,  34, -8, -4,  38,-10,  6,  0],      // (what was that?)
  [2.92,   0,  -2,  -9,   6, -2,  0,  12, -4,  0, -18, -6,  4,  0],
  [3.10,   3,  -3,  -3,  -2,  5,  3,  -6,  8, -2, -30,  4, -6,  0],      // (oh)
  [3.26,   1,  -3,  -4,   0, -2,  1,  -5, -4,  0, -24, -6,  0,  0],
  [3.42,   3,  -2,  -4,   2,  4,  3,   0,  6, -2,  -8, 10, -4,  0],
  [3.58,  -4,  -2,  -1,  -3, -4, -4, -10, -5,  5,  -2, -8, 18,  4],      // (oh well)
  [3.76,  -3,  -1,  -5,   4, -2, -2,   2, -3,  3,   8, -4, 12,  0],
  [3.98,   3,   0,  -1,  -1,  3,  3,  -4,  3, -2,  -3,  6, -4,  0],
  [4.34,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
// (palms up either side: his right's up first and higher, his left after it, then the other way about)
const HELP_R = armKeys([
  [0.00, ...HANG], [0.16, 24, 12, 40, 20, 20, 10], [0.34, 26, 34, 86, -50, -78, -14], [0.5, 18, 28, 76, -44, -70, 2], [0.68, 22, 32, 82, -48, -76, -10], [0.9, 10, 22, 56, -30, -56, 0], [1.08, 34, 18, 100, 40, 0, 0], [1.44, 38, 22, 104, 40, 0, 0], [1.54, 30, 16, 80, 10, -30, 10], [1.72, 34, 44, 80, -56, -82, -18], [1.86, 22, 32, 72, -46, -72, 6],
  [2.0, 32, 42, 80, -54, -80, -16], [2.14, 22, 32, 74, -44, -70, 4], [2.3, 12, 42, 118, -24, 20, 10], [2.44, 58, 44, 100, -26, 58, -8], [2.55, 44, 42, 112, -28, 54, 8], [2.64, 60, 44, 98, -26, 58, -8], [2.76, 62, 46, 112, 10, 70, 30], [2.92, 40, 40, 100, -10, 50, 14], [3.1, 14, 26, 60, 0, 10, 8], [3.4, 16, 20, 54, 0, 0, 6], [3.58, 26, 34, 84, -50, -78, -14], [3.76, 16, 26, 72, -40, -66, 4], [3.98, 18, 18, 48, -10, -20, 6], [4.32, ...HANG]]);
const HELP_L = armKeys([
  [0.00, ...HANG], [0.2, 18, 10, 34, 20, 20, 10], [0.4, 20, 28, 78, -44, -74, -12], [0.56, 24, 36, 84, -50, -78, 0], [0.74, 18, 28, 78, -46, -72, -10], [0.92, 8, 20, 50, -24, -50, 0], [1.08, 34, 18, 100, 40, 0, 0], [1.44, 38, 22, 104, 40, 0, 0], [1.56, 26, 14, 76, 10, -30, 10], [1.76, 28, 38, 90, -50, -80, -14], [1.93, 34, 46, 76, -56, -84, -6],
  [2.06, 24, 34, 86, -48, -74, -14], [2.2, 14, 30, 60, -20, -40, 6], [2.38, 30, 22, 50, 0, 10, 8], [2.5, -26, 32, 50, 0, 20, 14], [2.64, -20, 30, 56, 0, 10, 10], [2.76, 78, 50, 104, 20, 80, 24], [2.92, 90, 30, 96, 10, 80, 10], [3.04, 108, 40, 60, -10, 80, -20], [3.16, 104, 12, 70, 20, 80, 24], [3.28, 108, 40, 60, -10, 80, -20], [3.4, 80, 22, 74, 10, 60, 14], [3.62, 20, 28, 78, -44, -74, -12], [3.82, 14, 22, 66, -36, -60, 6], [4.02, 12, 14, 40, 0, -10, 6], [4.32, ...HANG]]);
const H3 = hands(), F3 = feet();
export function help(em, t) {
  const r = em.c.rag, kH = em.kH, warm = em.warm, s = stood(em), F = still(F3), k = kH;
  const halo = em.prop('halo', haloModel), smoke = K.puff(em, 'hsmoke', 7);
  step(F.L, t, 1.52, 1.7, 0.13 * k, 0.02 * k, 0.06 * k); step(F.R, t, 2.28, 2.45, -0.02 * k, 0.24 * k, 0.07 * k); step(F.R, t, 2.7, 2.86, 0.02 * k, -0.24 * k, 0.06 * k); step(F.L, t, 3.5, 3.68, -0.13 * k, -0.02 * k, 0.05 * k);
  const bob = body(em, t, HELP_B, F, s);
  const glowOn = ramp(t, 0.38, 0.6), out = t > 2.62, flick = t > 2.42 && t < 2.62 && Math.sin(t * 95) > -0.2, pray = bump(t, 1.0, 1.2, 1.46, 1.58), told = bump(t, 2.3, 2.44, 2.66, 2.74);
  K.face(em, { jaw: 0.1 * bump(t, 0.3, 0.4, 1.0, 1.1) + 0.2 * told + 0.5 * bump(t, 2.64, 2.72, 2.9, 3.05), blink: 0.45 * told + 0.8 * bump(t, 2.62, 2.7, 2.76, 2.86) + bump(t, 1.26, 1.3, 1.32, 1.36) + bump(t, 1.38, 1.42, 1.44, 1.48), brow: 0.85 * bump(t, 0.2, 0.36, 2.1, 2.3) + 0.4 * told + 0.8 * bump(t, 2.86, 2.98, 3.8, 4.1), smile: 0.4 * bump(t, 0.7, 0.9, 1.5, 1.7) + 0.5 * told });
  arm(em, H3, 'L', 1, HELP_L(t)); arm(em, H3, 'R', -1, HELP_R(t));
  // (his hands flat together under his chin, going with his chest)
  if (!warm && pray > 0) { const c = r.parts.chest.def, at = K.onPart(em, 'chest', _a.set(0, c.b.y - 0.2 * kH, c.center.z + 0.26 * kH), bob, _a), l = K.leftOf(r, _b);
    for (const [S, sx] of [['L', 1], ['R', -1]]) { K.reach(em, S, _c.copy(at).addScaledVector(l, sx * 0.004 * kH), 0.075, pray, [1, 0.5], bob); handOn(em, H3, S, sx, 0, 0); turned(H3, S, [-sx * 0.16, 0.8, 0.58], [sx, 0.1, 0], pray); } }
  for (const S of ['L', 'R']) A.shape(H3.hand[S], REST, SCOOP, max(bump(t, 0.2, 0.36, 0.9, 1.05), bump(t, 1.56, 1.7, 2.1, 2.3), bump(t, 3.44, 3.58, 3.8, 4.1)));
  if (pray > 0.4) for (const S of ['L', 'R']) A.shape(H3.hand[S], H3.hand[S], FLAT, (pray - 0.4) / 0.6); if (told > 0.01) A.shape(H3.hand.R, H3.hand.R, POINTS, told * 1.4); A.shape(H3.hand.L, H3.hand.L, FLAT, bump(t, 2.8, 2.92, 3.3, 3.44));
  // ---- the halo over his head (with his head, a little tipped with it); the smoke when it goes
  halo.visible = glowOn > 0.01 && !out && !(t > 2.42 && !flick); smoke.visible = false;
  if (!warm) K.late(em, () => { const h = r.parts.head, b = h.body, hq = _q2.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), hp = _b.set(b.position.x, b.position.y, b.position.z);
    const top = hp.addScaledVector(_c.set(0, 1, 0).applyQuaternion(hq), 0.13 * kH).addScaledVector(Y, (0.075 + 0.008 * Math.sin(t * 3.2)) * kH);
    halo.position.copy(top); halo.quaternion.identity().slerp(hq, 0.45); halo.scale.setScalar(kH * (0.6 + 0.4 * glowOn));
    const gl = halo.getObjectByName('glow'); if (gl) gl.visible = !flick || t < 2.42;
    if (out && t < 3.1) K.puffAt(smoke, top, 0.28 * kH, (t - 2.6) / 0.5); });
  em.at(t, 0.4, 'a', () => em.say('I\'M JUST TRYING TO HELP, RON ')); em.at(t, 0.42, 'h', () => em.say('', null, 'ting'));
  em.at(t, 2.4, 'b', () => em.say('...AND I\'M OLDER THAN YOU.')); em.at(t, 2.43, 'z', () => em.say('', null, 'zap'));
  return { hand: H3.hand, along: H3.along, back: H3.back, bob };
}

// ===================================================================== EAT YOUR GREENS
// the fork (steel: the handle, its neck, four tines curving up) with a floret of broccoli on it (its stalk on the tines,
// the head in little lumps, two greens); along +z, the floret's end
const forkGeo = () => K.bake('tm-fork', () => {
  const handle = K.slab(0.017, 0.0035, 0.115, 0.0075, 0.0012).translate(0, 0, -0.05), neck = new THREE.BoxGeometry(0.0075, 0.003, 0.03).translate(0, 0.001, 0.022);
  const head = K.slab(0.024, 0.0028, 0.02, 0.005, 0.0008).translate(0, 0.002, 0.044), parts = [[handle, 0], [neck, 0], [head, 0]];
  for (let i = 0; i < 4; i++) parts.push([new THREE.BoxGeometry(0.0034, 0.0026, 0.034).translate(0, 0, 0.017).rotateX(-0.12).translate(-0.0081 + i * 0.0054, 0.0028, 0.052), 0]);
  return parts; });
const floretGeo = () => K.bake('tm-floret', () => {
  const parts = [[new THREE.CylinderGeometry(0.0055, 0.0075, 0.026, 8).translate(0, 0.013, 0), 0]];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = i ? 0.011 + (i % 2) * 0.004 : 0, y = 0.03 + (i ? 0 : 0.005) - rr * 0.25;
    parts.push([K.lump(0.0095 + (i % 3) * 0.0015, 1, i).translate(Math.cos(a) * rr, y, Math.sin(a) * rr), 1 + (i % 2)]); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26; parts.push([new THREE.CylinderGeometry(0.0022, 0.003, 0.016, 5).rotateZ(Math.cos(a) * 0.6).rotateX(Math.sin(a) * 0.6).translate(Math.cos(a) * 0.004, 0.024, Math.sin(a) * 0.004), 0]); }
  return parts; });
export function forkModel() { const g = new THREE.Group(); g.name = 'fork';
  g.add(mesh(forkGeo(), phong(0xd8dde2, { shininess: 140, specular: 0xbbbbbb })));
  const fl = mesh(floretGeo(), [lam(0x9cc96b), lam(0x2e6b2a), lam(0x3f8a35)]); fl.name = 'floret'; fl.position.set(0, 0.006, 0.07); fl.rotation.x = -0.25; g.add(fl); return g; }
K.defineGrip('fork', 'pinch', { pf: [1, 2], pre: [40, 45, 18], face: '+y', into: '+z', abs: [0, 0, -0.07], depth: 0, dig: ['pinch', 'pinch', 'pinch', 'loose', 'loose'] });
const FLORET = [0, 0.028, 0.075];      // (the floret's top, in the fork's frame: what goes in a mouth)
// the flight: swoops either side (a figure of eight, 1.5 times round), in his own frame (x to his left, y up, z ahead)
const W = Math.PI * 2 * 1.5 / 1.9;
const flight = (t, out) => { const s = Math.max(0, t - 0.4); return out.set(-0.1 + 0.35 * Math.sin(W * s), 1.2 + 0.14 * Math.sin(2 * W * s), 0.45 + 0.05 * Math.cos(W * s)); };
// THE BEATS: the fork's shown, and it's off: he flies it from one side to the other, going with it: his weight right over one leg, the other up behind him, down as it dives and up as it climbs,
// his left arm the wing; round and in to land with a big step, his own mouth open to show you, a hand under it for the drips; come on, a nod, a jiggle... no? a look at it, a shrug, back a
// step, and he eats it: his head goes in for it, a chew that goes all the way down him, a rub of the belly, gulp.
const BROC_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.18,  -4,  -2,  -4,   4, -4, -2,   8, -6,  2,  10,-12, -4,  0],
  [0.40,  -3,   0,  -8,   6, -6, -2,  10, -8,  4,   4,-10,  4,  0],
  [0.56,   5,   1,  -6,   6,  6,  5,   8,  8, 10,   0, 14, 10,  0],
  [0.74,  11,   0,   0,   4, 14,  8,   4, 22, 14,  -4, 30, 14,  4],      // (over to his left, a leg up)
  [0.90,   9,   1,  -5,   6, 10,  4,  10, 14,  2,   6, 20,  2,  0],
  [1.06,  -2,   3, -12,  12, -2,  0,  20,  0, -4,  12,  0, -4,  0],      // (diving across)
  [1.22, -10,   1,  -6,   6,-12, -6,   8,-14,-12,   0,-18,-12,  0],
  [1.37, -13,   0,   0,   3,-16, -9,   2,-24,-15,  -5,-32,-15,  4],      // (over to his right)
  [1.53, -10,   1,  -5,   6,-10, -4,  10,-14, -2,   6,-20, -2,  0],
  [1.69,   2,   3, -12,  12,  2,  0,  20,  2,  4,  12,  2,  4,  0],
  [1.85,  10,   1,  -6,   6, 12,  6,   8, 16, 12,   0, 20, 12,  0],
  [2.00,  12,   0,   0,   3, 15,  9,   2, 22, 14,  -6, 28, 14,  4],
  [2.16,   7,  -3,  -4,   2,  6,  3,   0,  8,  2,  -6, 10,  2,  0],
  [2.32,   0,  -8,  -5,   0, -4,  0,  -6, -6, -2,  -8,  0, -6,  0],      // (lined up)
  [2.56,  -3,  15, -14,  12,  6, -2,  24, 14,  2,   2, -2, -6,  0],      // (landed)
  [2.70,  -2,  12, -10,   8,  4, -1,  18, 10,  1,  -4,  0,  2,  0],
  [2.84,   0,  14, -12,  10,  5,  0,  22, 12, -1,   8,  4,  8,  0],      // (come on)
  [2.98,  -2,  12,  -9,   7,  3, -1,  17,  8,  2, -10,  0, -4,  0],
  [3.12,   1,  15, -13,  11,  6,  0,  24, 13, -2,   8, -4,-12,  0],      // (come ON)
  [3.27,  -1,  11,  -8,   5,  3,  0,  12,  6,  1,  -6,  2,  0,  0],
  [3.42,   2,   3,  -4,   0, -2,  2,  -4, -6, -2,  12,-16,  8,  0],      // (a look at it)
  [3.58,   5,  -2,  -1,  -4, -4,  4, -10, -8, -3,  -2,  4,-12,  0],      // (fine)
  [3.74,   1,  -2,  -5,   4, -4,  0,   6,-12, -3,   4,-10,  2,  0],
  [3.86,  -1,   1,  -7,   8, -4, -1,  18,-10, -4,  22,-12, -4,  0],      // (chomp)
  [3.98,   3,  -3,  -1,  -4,  2,  3,  -8,  2, -2, -14,  6,  6,  5],
  [4.12,  -4,  -2,  -5,   2, -4, -4,  -3, -6,  4,   4, -6, -8,  0],
  [4.26,   4,  -2,  -2,  -2,  4,  4,  -5,  6, -4,  -2,  8,  8,  0],
  [4.40,  -2,  -1,  -4,   3, -2, -2,   2, -2,  2,  10, -2, -4,  0],
  [4.57,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
// (his left arm: the wing, up as he banks away from it and down as he banks to it; under the fork as it lands; up in a shrug; on his belly)
const BROC_L = armKeys([
  [0.00, ...HANG], [0.2, 20, 26, 60, 0, 20, 0], [0.42, 4, 74, 24, -10, 70, -6], [0.58, 0, 80, 14, -10, 80, -10], [0.76, 6, 62, 22, 0, 70, 10], [0.92, 4, 72, 18, -10, 76, -6], [1.08, -8, 88, 10, -20, 80, -12], [1.24, -4, 106, 12, -20, 84, -14], [1.39, 4, 116, 22, -10, 80, 14], [1.55, 0, 100, 14, -20, 82, 6], [1.71, -8, 84, 10, -20, 80, -10], [1.87, 0, 68, 18, -10, 74, -8], [2.02, 6, 58, 28, 0, 66, 12], [2.18, 4, 66, 26, -10, 70, 0],
  [2.34, -14, 46, 50, 0, 40, 10], [2.56, 48, 16, 68, 24, -74, 0], [2.72, 40, 18, 78, 24, -70, 6], [2.86, 50, 14, 66, 26, -76, 0], [3.0, 40, 18, 80, 24, -70, 8], [3.14, 52, 14, 64, 26, -78, 0], [3.3, 36, 22, 74, 0, -70, 0], [3.44, 18, 22, 70, -30, -66, 6], [3.6, 24, 34, 86, -50, -80, -14], [3.76, 18, 24, 64, -10, -30, 8], [3.9, 22, 22, 88, 40, 0, 10], [4.4, 20, 22, 84, 40, 0, 10], [4.55, ...HANG]]);
const H4 = hands(), F4 = feet(), PL = [0, 0, 0];
export function broccoli(em, t) {
  const r = em.c.rag, kH = em.kH, warm = em.warm, D = em.dur || 4.6, st = warm ? {} : state(em, 'broc'), c = st.c || (st.c = new THREE.Vector3()), s = stood(em), F = still(F4), k = kH;
  const fork = em.prop('fork', forkModel);
  const flyK = ramp(t, 0.1, 0.45) * (1 - ramp(t, 2.3, 2.56)), land = bump(t, 2.3, 2.56, 3.3, 3.5), self = bump(t, 3.34, 3.7, 4.0, 4.36), eaten = t > 3.86;
  // ---- his feet: his right leg up behind him as he goes left, his left as he goes right; a big step in to land it, and back
  step(F.L, t, 0.42, 0.58, 0.1 * k, 0, 0.05 * k); const up = (S, x) => { S.up += 0.15 * k * x; S.z -= 0.16 * k * x; S.th += 0.8 * x; };
  up(F.R, bump(t, 0.58, 0.74, 0.78, 0.96)); up(F.L, bump(t, 1.2, 1.36, 1.41, 1.58)); up(F.R, bump(t, 1.84, 1.98, 2.02, 2.2));
  step(F.R, t, 2.34, 2.56, 0.02 * k, 0.32 * k, 0.09 * k); step(F.R, t, 3.36, 3.56, -0.02 * k, -0.32 * k, 0.07 * k); step(F.L, t, 3.98, 4.14, -0.1 * k, 0, 0.05 * k);
  const bob = body(em, t, BROC_B, F, s);
  const chew = t > 3.92 && t < 4.4 ? max(0, sin((t - 3.92) * 19)) : 0;
  K.face(em, { jaw: max((0.12 + 0.06 * sin(t * 38)) * flyK, 0.75 * land * (1 - 0.35 * bump(t, 2.9, 2.96, 3.0, 3.06)), 0.8 * bump(t, 3.6, 3.78, 3.82, 3.88), 0.32 * chew), blink: 0.55 * bump(t, 3.9, 4.0, 4.2, 4.36), brow: 0.75 * land + 0.35 * flyK + 0.6 * bump(t, 3.46, 3.58, 3.66, 3.8), smile: 0.45 * flyK + 0.5 * bump(t, 3.95, 4.05, 4.4, 4.55) });
  arm(em, H4, 'L', 1, BROC_L(t));
  // ---- the fork: in his right hand, its tines along the way it's flying; at you; at his mouth
  em.standArms('R', -1, [0.2, -0.6 - 0.4 * (1 - ramp(t, 0.02, 0.3)), 0.6 * ramp(t, 0.02, 0.3)], [0.1, -1 + 1.2 * ramp(t, 0.02, 0.3) * (1 - ramp(t, 4.3, 4.55)), 1]);
  if (!warm) {
    fork.scale.setScalar(kH * max(0.001, ramp(t, 0.02, 0.22) * (1 - ramp(t, D - 0.25, D - 0.05)))); fork.visible = t < D - 0.06;
    const fl = fork.getObjectByName('floret'); if (fl) fl.visible = !eaten;
    // (which way it points: along the flight; out at you; into his mouth from his right, below and in front of it)
    const hand = K.endAt(em, 'lArmR', 'b', bob, _b), v = flight(t + 0.04, _c).sub(flight(t - 0.04, _d)).multiply(_h.set(1, 0.3, 1)); v.z += 0.02; v.normalize();      // (its nose dipped and lifted, but less: a toy plane, not a dart)
    const dir = em.L(v.x, v.y, v.z, _f).sub(em.L(0, 0, 0, _e)).normalize().lerp(K.fwdOf(r, _e), max(land, 1 - flyK)).normalize();
    const inW = em.L(0.55, 0.42, -0.72, _g).sub(em.L(0, 0, 0, _e)).normalize(), lipsW = K.lipsFK(em, bob, _a);
    if (self > 0.01) dir.lerp(inW, self).normalize();
    st.held = K.hold(em, 'R', fork, 'fork', { key: 'fork#tm', aim: { at: _c.copy(hand).add(dir), axis: '+z' } });
    if (self < 0.9) c.set(0, 0, 0); if (c.length() > 0.08 * kH) c.setLength(0.08 * kH); K.toLips(em, c, fork, _d.set(...FLORET), 0.6 * ramp(self, 0.9, 1) * (eaten ? 0 : 1));      // (only once he's all but there: put right from further off, it ran away with his arm)
    // ---- his right hand along the flight, in to your mouth (a jiggle: come on), to his own (the fork's length back from it)
    const fp = flight(t, _d), at = K.onFloor(em, fp.x, fp.y, fp.z, _d), poke = bump(t, 2.74, 2.84, 2.86, 2.98) + bump(t, 3.02, 3.12, 3.14, 3.27);
    at.lerp(K.onFloor(em, -0.12 - 0.02 * poke, 1.19 + 0.015 * sin(t * 15) * land, 0.74 + 0.07 * poke, _e), land); at.lerp(K.onFloor(em, -0.16, 1.32, 0.42, _e), bump(t, 3.34, 3.46, 3.54, 3.72));
    if (self > 0.01) at.lerp(_h.copy(lipsW).addScaledVector(inW, -0.17 * kH).add(c), self);
    PL[0] = -0.8 + 0.3 * self; PL[1] = -0.6 - 0.1 * self; PL[2] = 0.5 * self; put(em, 'R', at, 0.03, max(flyK, land, self), PL, bob);      // (his elbow comes round in front as he eats: the fork goes in from ahead of him)
    // (his left on his belly: a rub)
    const rub = bump(t, 3.94, 4.08, 4.32, 4.48); if (rub > 0) { K.reach(em, 'L', onFront(em, 'chest', 0.03 * kH, r.parts.chest.def.a.y + 0.03 * kH, bob, _a, _b).addScaledVector(_b, 0.03 * kH).add(_e.set(Math.cos(t * 16) * 0.035 * kH, sin(t * 16) * 0.03 * kH, 0)), 0.075, rub, [1, 0.4], bob); turned(H4, 'L', [-0.95, 0, 0.25], [0.2, 0.1, 1], rub); }
  }
  em.at(t, 0.3, 'a', () => em.say(' HERE COMES THE AEROPLANE, RON...')); em.at(t, 0.4, 'p', () => em.say('', null, 'plane'));
  em.at(t, 2.6, 'b', () => em.say(' EAT YOUR GREENS!', null, 'plane'));
  em.at(t, 3.86, 'c', () => em.say('', null, 'chomp')); em.at(t, 4.0, 'm', () => em.say('', null, 'munch')); em.at(t, 4.38, 'g', () => em.say('', null, 'gulp'));
  A.shape(H4.hand.L, REST, FLAT, flyK); if (flyK < 0.5) A.shape(H4.hand.L, H4.hand.L, SCOOP, bump(t, 2.4, 2.56, 3.7, 3.9));
  return { hand: { L: H4.hand.L, R: st.held ? undefined : 'grip' }, along: H4.along, back: H4.back, bob };
}
