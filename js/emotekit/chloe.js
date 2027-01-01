// CHLOE's emotes (group B emote overhaul, 2.31.316): UCL EARS, WAGAMAMA SPECIAL, COUNTING CALORIES, CHESTER!
// Every prop is built once for the whole game (kitb.js once/geo/tex: shared shapes, materials and pictures), so a room
// full of Chloes costs a few scene nodes each (Chester was 156 meshes and 1MB of shapes per body). All motion is worked
// out from t alone (multiplayer: everyone plays it from the emote's id and start).
import * as THREE from 'three';
import * as K from './kitb.js';
import { part, merge } from '../geo.js';
import * as A from './act.js';
import { step, still, feet, hands, turnBy, REST, SPLAY } from './act.js';
import { stood } from './moves.js';
import { onPart } from './common.js';
import { keys, bodyKeys, armKeys, HANG, hop, body, arm, turned } from './keys.js';
const { ramp, lin, outBack, X, Y, eq, inHandQ, atFor, atOf, heldAt, dirN } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const PALM = [0, -0.025, -0.07];
const bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
// (how she moves: light, up on her toes, a hip out and her head over to one side; none of the lads' stamping)
// a spot in front of her (metres from where she's stood, on a 1.68m body) that goes with her chest wherever it goes
const near = (em, x, y, z, bob, out) => { const s = em.kH; return em.warm ? K.at(em, x, y, z, out) : onPart(em, 'chest', out.set(x * s, y * s, z * s), bob, out); };
const HC = hands(), FC = feet();
const skinOf = (em) => (em.skin ? em.skin() : new THREE.Color(0xe8b896));

// ---------------------------------------------------------------- UCL EARS
// her ear: the flap, the rim curling over the top and down the back (helix), the ridge inside it, the bowl going in
// (concha), the little flap by the hole (tragus), the lobe. Built on its root (where it joins her head: it grows from
// there), the outside facing +x, the back of it towards -z. The shape holds only light and shade: the colour is her
// own skin (the material, one per skin colour)
const earGeo = () => K.geo('chl_ear', () => {
  const ext = (s, d, b) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 3, curveSegments: 16 });
  const sh = new THREE.Shape(); sh.moveTo(0, -0.018);
  sh.splineThru([[0, 0.022], [0.012, 0.04], [0.03, 0.046], [0.045, 0.035], [0.051, 0.013], [0.045, -0.008], [0.033, -0.022], [0.025, -0.036], [0.013, -0.043], [0.003, -0.036], [0, -0.018]].map(([u, v]) => new THREE.Vector2(u, v)));
  const cs = new THREE.Shape(); cs.absellipse(0.017, 0.003, 0.011, 0.015, 0, Math.PI * 2, false, 0);
  const tb = (pts, r, w) => K.tube(pts.map(([u, v]) => [u, v, w]), r, 28, 6);
  const g = merge([part(ext(sh, 0.004, 0.0028), 0xffffff),
    part(tb([[0.006, 0.034], [0.018, 0.042], [0.032, 0.042], [0.044, 0.032], [0.047, 0.013], [0.042, -0.006], [0.032, -0.019]], 0.0034, 0.0072), 0xfff0ec),
    part(tb([[0.03, -0.012], [0.036, 0.004], [0.035, 0.02], [0.027, 0.03], [0.016, 0.032]], 0.0026, 0.0068), 0xf2e2de),
    part(ext(cs, 0.0006, 0.0012), 0xc98f85, [0, 0, 0.0062]),
    part(new THREE.SphereGeometry(0.0055, 10, 8), 0xf0ded9, [0.004, 0.0, 0.0075], [0, 0, 0], [1, 1.3, 0.8]),
    part(new THREE.SphereGeometry(0.0075, 10, 8), 0xffffff, [0.017, -0.034, 0.002], [0, 0, 0], [1.2, 1, 0.7])]);
  g.rotateY(Math.PI / 2); return g; });
const earMat = (em) => { const c = skinOf(em); return K.lamb('chl_ear' + c.getHexString(), { color: c, vertexColors: true }); };
const E_ROOT = [0.073, 0.004, -0.008], E_LEN = 0.051;
const HIP_AL = (sx) => [-sx * 0.2, -0.45, 0.85], HIP_BK = (sx) => [sx * 0.95, 0.1, 0.25], CUP_AL = (sx) => [-sx * 0.2, 0.4, -0.9], CUP_BK = (sx) => [sx, 0.1, -0.15];
// THE BEATS: a dip and both hands to her ears, ever so innocent; one's pulled, and she goes with it; the other; down, and both of them out as far as they'll go, up on her toes; ta-da, her arms
// flung off them and a hip out, a hand on each: the cup. Side to side with it; then right in at you, a hand behind one of them (sorry, can't hear you); her best side, and the other one. POP:
// off the floor, both hands to her ears: gone? a feel of each; and she laughs, and lets them go.
const EA_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.17,   2,   0,  -6,   4,  4,  2,   8,  6,  2,  12,  4,  4,  0],
  [0.40,  -3,  -1,  -1,  -3, -5, -3,  -6, -6, -2,  -6, -8,-10,  5],      // (who, me?)
  [0.72,   7,   1,  -8,   4,  5,  6,   8,  8, 11,   6,  6, 18,  0],      // (one)
  [0.90,   0,   0,  -3,   0,  0,  0,   2,  0,  0,   0,  0,  0,  3],
  [1.10,  -8,   1,  -8,   4, -5, -6,   8, -8,-11,   6, -6,-19,  0],      // (the other)
  [1.32,   0,   3, -12,   9,  0,  0,  18,  0,  0,  12,  0,  0,  0],      // (down...)
  [1.56,   0,  -3,   2,  -9,  0,  0, -18,  0,  0, -18,  0,  0, 18],      // (...and out)
  [1.76,   3,   2,  -8,   5,  4,  2,  11,  4,  0,  10,  4,  4,  0],
  [2.00,   8,  -1,  -3,  -3,-10,  9,  -6,-14, -7,  -6, -4, 12,  0],      // (ta-da: a hip out)
  [2.30,  -8,   1,  -5,   0, 11, -9,  -3, 15,  7,   0, 14,-14,  0],
  [2.60,   8,   0,  -4,  -2,-11,  9,  -5,-15, -7,  -2,-14, 14,  0],
  [2.80,   1,   4,  -6,   4, -2,  0,  10,  0,  0,   2,  2,  4,  0],
  [3.04,  -3,  11, -10,  11, 10, -2,  25, 20, -4,  -2, 26,-12,  0],      // (can't hear you)
  [3.24,  -4,  12,  -7,   9, 13, -3,  21, 24, -5,  -6, 32,-18,  0],
  [3.42,  -2,  10, -10,  11,  9, -2,  25, 18, -3,   0, 24,-10,  0],
  [3.66,   7,  -3,  -2,  -6,-20,  6, -11,-32, -4, -10,-46,  8,  4],      // (her best side)
  [3.80,   4,  -2,  -7,   0, -4,  2,   0, -6,  0,   4,-10,  0,  0],
  [4.00,  -7,  -3,  -2,  -6, 20, -6, -11, 32,  4, -10, 46, -8,  4],      // (the other)
  [4.18,  -2,   1, -10,   8,  4,  0,  14,  6,  0,   8, 10,  0,  0],
  [4.34,   0,  -4,   0,  -6,  0,  0, -14,  0,  0, -14,  0,  0,  0],      // (POP)
  [4.50,   1,   2, -12,  10,  0,  0,  22,  0,  0,  14,  0,  0,  0],
  [4.66,   4,   1,  -6,   5,  4,  3,  13,  6,  4,   8, 12, 14,  0],      // (gone?)
  [4.84,  -4,   1,  -7,   5, -4, -3,  12, -6, -4,   8,-12,-14,  0],
  [5.02,   1,  -4,  -2,  -5,  0,  1, -12,  2,  2, -16,  4,  8,  5],      // (and she laughs)
  [5.18,   0,   0,  -5,   2,  0,  0,   5,  0,  0,   6,  0,  2,  0],
  [5.38,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const EA_L = armKeys([[0.00, ...HANG], [0.2, 40, 30, 90, 0, 0, 0], [1.6, 90, 64, 70, -10, 0, 0], [1.8, 70, 84, 26, -40, -40, -18], [1.96, 30, 66, 50, -20, 0, 10], [2.2, 6, 44, 70, 0, 0, 0], [4.12, 6, 44, 70, 0, 0, 0], [4.3, 60, 70, 70, -40, -20, -10], [4.5, 90, 50, 110, 0, 0, 0], [4.86, 80, 50, 110, 0, 0, 0], [5.04, 40, 46, 76, -40, -56, -10], [5.2, 24, 26, 50, -10, -20, 6], [5.37, ...HANG]]);
const EA_R = armKeys([[0.00, ...HANG], [0.22, 40, 30, 90, 0, 0, 0], [1.6, 90, 64, 70, -10, 0, 0], [1.82, 70, 84, 26, -40, -40, -18], [1.98, 30, 66, 50, -20, 0, 10], [2.22, 6, 44, 70, 0, 0, 0], [2.84, 40, 60, 90, 0, 0, 0], [3.5, 60, 60, 90, 0, 0, 0], [3.66, 6, 44, 70, 0, 0, 0], [4.12, 6, 44, 70, 0, 0, 0], [4.32, 60, 70, 70, -40, -20, -10], [4.52, 90, 50, 110, 0, 0, 0], [4.86, 80, 50, 110, 0, 0, 0], [5.06, 40, 46, 76, -40, -56, -10], [5.22, 24, 26, 50, -10, -20, 6], [5.37, ...HANG]]);
export function ears(em, t) {
  // they grow from 0.5 to 2.6 (boing), her hands pulling them out, standing out sideways like the cup's big ears; flap as her head goes; 4.2 they shrink back (pop)
  const s = stood(em), F = still(FC), k = em.kH, g = ramp(t, 0.5, 2.6) * (1 - ramp(t, 4.2, 4.46)), flap = Math.sin(t * 6) * 0.1 * g, grow = 1 + 5.5 * g, out = 0.35 + 0.55 * g + flap, so = Math.sin(out), co = Math.cos(out), l = E_LEN * grow;
  step(F.L, t, 1.74, 1.92, 0.09 * k, 0, 0.05 * k); step(F.R, t, 2.06, 2.24, 0.02 * k, 0.03 * k, 0.06 * k); step(F.L, t, 2.36, 2.54, 0, 0, 0.06 * k); step(F.R, t, 2.78, 2.96, -0.02 * k, 0.16 * k, 0.06 * k); step(F.R, t, 3.46, 3.62, 0, -0.19 * k, 0.06 * k); step(F.L, t, 3.78, 3.94, 0, 0, 0.05 * k);
  hop(F, t, 4.24, 4.44, 0.06 * k); step(F.L, t, 5.04, 5.2, -0.09 * k, 0, 0.05 * k);
  const bob = body(em, t, EA_B, F, s), both = bump(t, 0.12, 0.42, 1.58, 1.74), feel = bump(t, 4.3, 4.48, 4.84, 5.0), hark = bump(t, 2.82, 3.02, 3.42, 3.58), on = bump(t, 1.92, 2.16, 4.12, 4.28);
  arm(em, HC, 'L', 1, EA_L(t)); arm(em, HC, 'R', -1, EA_R(t));
  for (const [S, sx] of [['L', 1], ['R', -1]]) {      // (cupped round the back edge of the ear: it opens out and grows, the hand going with it)
    const cup = Math.max(both, feel, sx < 0 ? hark : 0), hips = on * (sx < 0 ? 1 - bump(t, 2.72, 2.84, 3.56, 3.72) : 1);
    if (cup > 0) K.reach(em, S, K.onHead(em, sx * (E_ROOT[0] + so * l + 0.012), E_ROOT[1] + 0.006 * grow - 0.012, E_ROOT[2] - co * l + 0.01, _v, bob), [0, -0.02, -0.14], CUP_AL(sx), CUP_BK(sx), K.dirW(em, sx * 0.5, -1, 0.2, _v4), cup, bob);
    if (hips > 0) K.reach(em, S, K.onBody(em, 'pelvis', sx * 0.185, 0.1, 0.0, _v, bob), PALM, HIP_AL(sx), HIP_BK(sx), K.dirW(em, sx, 0, -0.45, _v4), hips, bob);
    turned(HC, S, CUP_AL(sx), CUP_BK(sx), cup); turned(HC, S, HIP_AL(sx), HIP_BK(sx), hips);
    A.shape(HC.hand[S], REST, K.GRIP.cradle, cup); A.shape(HC.hand[S], HC.hand[S], K.GRIP.flat, hips); A.shape(HC.hand[S], HC.hand[S], SPLAY, Math.max(bump(t, 1.64, 1.76, 1.86, 2.0), bump(t, 4.96, 5.06, 5.14, 5.3))); }
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const e = em.prop('ear' + S, () => K.mesh(earGeo(), earMat(em)));
    e.visible = g > 0.002; K.wear(em, e, 'head', sx * E_ROOT[0], E_ROOT[1], E_ROOT[2], 0, -sx * out, 0, grow); if (sx < 0) K.late(em, () => { e.scale.x = -Math.abs(e.scale.x); }); }
  K.face(em, { jaw: Math.max(0.18 * g, K.talk(t, 1.1, 1.2, 0.5), 0.5 * bump(t, 4.26, 4.34, 4.5, 4.7), 0.35 * bump(t, 4.9, 5.0, 5.14, 5.3)), brow: Math.max(0.6 * bump(t, 0.5, 1.4, 1.9, 2.3), 0.5 * hark, 0.9 * bump(t, 4.26, 4.34, 4.8, 5.0), 0.3 * g), shut: 0.7 * bump(t, 1.28, 1.4, 1.56, 1.7) + 0.6 * bump(t, 4.92, 5.02, 5.12, 5.25) });
  em.at(t, 0.55, 'b', () => em.say('', null, 'boing')); em.at(t, 1.1, 'a', () => em.say(' UCL EARS ', null, 'anthem')); em.at(t, 4.25, 'p', () => em.say('', null, 'pop'));
  return { hand: HC.hand, along: HC.along, back: HC.back, bob };
}

// ---------------------------------------------------------------- WAGAMAMA SPECIAL
// the bowl: black outside, red inside, on a foot; ramen in it (the broth, a nest of noodles, a soft egg cut in half, the
// katsu sliced and fanned out, spring onions, chilli, a sheet of nori); the red wagamama square on the front.
// Chopsticks, and the noodles hanging from them
const BOWL = [[0.0001, 0.004], [0.045, 0.004], [0.046, 0], [0.05, 0], [0.053, 0.01], [0.09, 0.03], [0.12, 0.062], [0.134, 0.098], [0.139, 0.114], [0.137, 0.118], [0.132, 0.114], [0.121, 0.082], [0.092, 0.046], [0.05, 0.024], [0.0001, 0.02]];
const bowlGeo = () => K.geo('chl_bowl', () => { const g = K.lathe(BOWL, 40), n = BOWL.length, P = g.attributes.position, col = new Float32Array(P.count * 3), a = new THREE.Color(0x151515), b = new THREE.Color(0xa3141c);
  for (let i = 0; i < P.count; i++) { const c = i % n <= 9 ? a : b; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g; });
const foodGeo = () => K.geo('chl_food', () => { const p = [], R = K.rnd(11);
  p.push(part(new THREE.CircleGeometry(0.121, 32).rotateX(-Math.PI / 2), 0xb8732e, [0, 0.083, 0]));
  for (let i = 0; i < 14; i++) { const a0 = R() * 7, r0 = 0.02 + R() * 0.07, pts = []; for (let k = 0; k < 7; k++) { const a = a0 + k * 0.7, rr = r0 + Math.sin(k + i) * 0.012; pts.push([Math.cos(a) * rr, 0.087 + R() * 0.006, Math.sin(a) * rr]); } p.push(part(K.tube(pts, 0.0032, 24, 4), 0xf3d68c)); }
  for (const [x, z] of [[0.052, 0.03], [0.012, 0.064]]) { p.push(part(new THREE.SphereGeometry(0.022, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xf8f3e6, [x, 0.093, z], [Math.PI, 0, 0], [1, 0.55, 1.3]));
    p.push(part(new THREE.CircleGeometry(0.022, 16).rotateX(-Math.PI / 2), 0xfbf7ec, [x, 0.0932, z], [0, 0, 0], [1, 1, 1.3])); p.push(part(new THREE.CircleGeometry(0.011, 14).rotateX(-Math.PI / 2), 0xf29a1c, [x, 0.094, z], [0, 0, 0], [1, 1, 1.2])); }
  for (let k = 0; k < 4; k++) p.push(part(K.rbox(0.03, 0.013, 0.065, 0.004), k % 2 ? 0xc8873a : 0xbd7c30, [-0.055 + k * 0.026, 0.095 + k * 0.002, -0.04], [-0.25, 0.3, 0]));
  for (let k = 0; k < 12; k++) p.push(part(new THREE.TorusGeometry(0.0045, 0.0016, 4, 10).rotateX(Math.PI / 2), 0x5bbf3a, [Math.cos(k * 2.3) * 0.07 * R(), 0.0945, Math.sin(k * 2.3) * 0.07 * R()]));
  for (let k = 0; k < 4; k++) p.push(part(new THREE.TorusGeometry(0.0052, 0.0017, 4, 10).rotateX(Math.PI / 2), 0xd62a1a, [-0.03 + k * 0.02, 0.0948, 0.02 - k * 0.012]));
  p.push(part(new THREE.BoxGeometry(0.07, 0.085, 0.002), 0x1c2b1c, [0.04, 0.125, -0.085], [-0.35, -0.4, 0]));
  return merge(p); });
const tagTex = () => K.tex('chl_wagatag', 256, 128, (c, w, h) => { c.fillStyle = '#d6001c'; c.fillRect(0, 0, w, h); K.txt(c, 'wagamama', w / 2, h / 2 + 2, 46, '#ffffff', { font: 'Arial, sans-serif', weight: 700, max: w - 24 }); });
const wagaTagGeo = () => K.geo('chl_wagatagG', () => { const L = 0.07 / 0.124; return new THREE.CylinderGeometry(0.1285, 0.1195, 0.032, 8, 1, true, -L / 2, L).translate(0, 0.074, 0); });
function bowlMesh() { const g = new THREE.Group(); g.add(K.mesh(bowlGeo(), K.VCP(90, 0x555555)), K.mesh(foodGeo(), K.VCP(30, 0x222222)), K.mesh(wagaTagGeo(), K.lamb('chl_wagatagM', { map: tagTex() }))); return g; }
const sticksGeo = () => K.geo('chl_sticks', () => merge([-1, 1].map(sx => part(new THREE.CylinderGeometry(0.0042, 0.0022, 0.23, 8), 0x3a2218, [sx * 0.004, 0, -0.045], [Math.PI / 2, 0, -sx * 0.028]))));
const strandGeo = () => K.geo('chl_strand', () => merge([0, 1, 2, 3].map(i => part(K.tube([[0.002 * (i - 1.5), 0, 0], [0.004 * Math.sin(i), -0.04, 0.003 * Math.cos(i)], [0.006 * Math.sin(i * 2), -0.09, 0.004 * Math.cos(i * 3)], [0.003 * (i - 1.5), -0.14, 0.002 * i]], 0.0022, 16, 4), 0xf3d68c))));
const BOWL_Q = eq([Math.PI, 0, 0]), BOWL_AT = atFor(PALM, [0, 0, 0], BOWL_Q), B_AL = [-0.3, 0.05, 0.95], B_BK = [0, -1, 0.05];
const STICK_Q = eq([-0.25, 0, 0]), STICK_AT = [-0.02, -0.012, -0.105], TIP_AT = atOf(STICK_AT, [0, 0, -0.16], STICK_Q);
const W_DIP = { al: [0.75, -0.6, 0.25], bk: [0.25, 0.65, 0.7] }, W_EAT = { al: [0.76, 0.24, -0.6], bk: [-0.45, 0.82, 0.35] }, W_REST = { al: [0.5, -0.3, 0.8], bk: [-0.8, 0.5, 0.2] };
const WT0 = 0.25, WCYC = 1.25, WN = 4;
// THE BEATS, four mouthfuls and never the same twice. The first: her nose right down in it, up it comes with her chin after it, and a little bounce off her knees to get the last of it in. The
// second she dances: hips one way, shoulders the other, the chopsticks going. The third's lifted right up, turned away with her eyes shut: heaven. The fourth she hunches over, her shoulder
// to you (it's hers), a look at you out of the corner of her eye; a shake of the head (no salad); and a happy little sigh over what's left.
const WA_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.16,   3,  -2,  -3,  -3,  4,  3,  -6,  4,  2,   4,  0,  6,  4],
  [0.42,  -3,   4,  -9,   9, -4, -2,  20, -6, -2,  30, -4, -5,  0],      // (in for it)
  [0.70,   2,  -3,  -1,  -4,  4,  2,  -6,  5,  2,  -8,  4,  7,  7],      // (up it comes)
  [0.88,   1,   1,  -7,   4,  2,  1,  10,  3,  1,  14,  2,  4,  0],
  [1.05,  -1,   2, -11,   7,  0,  0,  15,  0,  0,  20,  0, -3,  0],      // (slurp)
  [1.27,   1,  -3,   1,  -5,  0,  0, -10,  0,  0, -14,  0,  6, 13],      // (and the last of it)
  [1.44,   5,   0,  -6,   2, -6,  6,   5,  6, -3,  10,  6, 10,  0],
  [1.68,  -6,   4,  -9,   9,  6, -5,  19,  2,  2,  29,  0, -6,  0],
  [1.94,   3,   0,  -3,   0, -6,  4,   4,  4, -4,   2,  0,  8,  0],
  [2.13,  -6,   1,  -8,   4,  9, -7,  10, -8,  5,  14, -6, -8,  0],      // (and she dances)
  [2.32,   7,   0,  -5,   2, -9,  8,   6, 10, -6,  10,  8, 10,  0],
  [2.50,  -7,  -1,  -8,   2, 10, -8,   4,-12,  6,   4,-12,-14,  0],
  [2.68,   7,  -1,  -4,  -1,-10,  8,   0, 12, -6,  -4, 14, 14,  0],
  [2.93,  -1,   4, -10,   9,  0,  0,  20,  0,  0,  30,  0, -4,  0],
  [3.22,   4,  -4,   0,  -6, 12,  4, -13, 22,  4, -16, 20, 10, 10],      // (right up)
  [3.42,   4,  -3,  -4,  -3, 12,  4,  -4, 22,  4, -10, 22,  8,  0],
  [3.60,   2,  -2,  -8,   1,  6,  2,   2, 14,  2,   2, 14,  4,  0],
  [3.84,  -3,  -5,  -2,  -7, -4, -3, -14,  0, -3, -20,  0,-12,  6],      // (heaven)
  [4.02,   0,   0,  -6,   3, -6,  0,   8, -8,  0,  10, -8, -2,  0],
  [4.24,  -5,   2, -12,  10,-20, -3,  22,-36, -3,  28,-34, -6,  0],      // (it's hers)
  [4.52,  -3,   0,  -6,   4,-18, -2,  12,-32, -4,   8,-30,  2,  0],
  [4.70,  -5,   0, -10,   6,-20, -4,  16,-36, -5,  14, 10, -8,  0],      // (a look out of the corner of her eye)
  [4.94,  -4,   1,  -8,   5,-16, -3,  14,-30, -4,  12, 14, -6,  0],
  [5.14,   3,  -2,  -3,  -2,  2,  3,  -4,  4,  3,  -4,-14,  6,  0],      // (no salad)
  [5.27,   2,  -2,  -5,   0,  2,  2,   0,  4,  2,   0, 15,  4,  0],
  [5.40,   1,  -1,  -4,   0,  0,  1,   2,  0,  0,   4,-10, -2,  0],
  [5.58,  -2,  -3,  -1,  -4, -2, -2,  -8, -2, -2,  -8,  2,-10,  4],
  [5.78,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
// the bowl, and her chopsticks when they're not in it (to her left, up, ahead)
const WA_BOWL = keys([[0, 0.1, 0.98, 0.295], [0.3, 0.06, 1.12, 0.335], [1.27, 0.06, 1.14, 0.335], [2.13, 0.1, 1.1, 0.335], [2.32, 0.02, 1.14, 0.345], [2.5, 0.1, 1.11, 0.335], [2.68, 0.02, 1.14, 0.345], [2.95, 0.06, 1.1, 0.335], [3.84, 0.07, 1.15, 0.315], [4.24, 0.03, 1.12, 0.295], [5.0, 0.03, 1.12, 0.295], [5.3, 0.08, 1.13, 0.335], [5.58, 0.08, 1.15, 0.325], [5.78, 0.1, 0.98, 0.295]]);
const WA_ST = keys([[0, -0.14, 1.0, 0.24], [0.3, -0.1, 1.22, 0.32], [1.4, -0.16, 1.26, 0.32], [2.4, -0.2, 1.3, 0.3], [2.55, -0.28, 1.4, 0.28], [2.72, -0.18, 1.28, 0.32], [3.84, -0.2, 1.3, 0.28], [5.06, -0.22, 1.34, 0.3], [5.2, -0.14, 1.32, 0.34], [5.34, -0.26, 1.34, 0.3], [5.56, -0.16, 1.24, 0.3], [5.78, -0.14, 1.0, 0.24]]);
export function wagamama(em, t) {
  const s = em.kH, D = em.dur || 5.8, yaw = em.c.rag.yaw, tc = t - WT0, n = Math.max(0, Math.min(WN - 1, Math.floor(tc / WCYC))), live = tc >= 0 && tc < WN * WCYC, c = live ? (tc - n * WCYC) / WCYC : 0;
  // four mouthfuls: chopsticks into the bowl (0-0.25), noodles up to her mouth (0.25-0.5), slurped up (0.5-0.8, the
  // noodles getting shorter), back down
  const wD = live ? ramp(c, 0, 0.12) * (1 - ramp(c, 0.22, 0.34)) : 0, wM = live ? ramp(c, 0.3, 0.46) * (1 - ramp(c, 0.82, 0.96)) : 0, slurp = live ? lin(c, 0.5, 0.8) : 0;
  const on = ramp(t, 0.02, 0.3) * (1 - ramp(t, D - 0.45, D - 0.15));
  const st0 = stood(em), F = still(FC), k0 = s;
  step(F.L, t, 1.3, 1.46, 0.06 * k0, 0, 0.05 * k0); step(F.R, t, 2.17, 2.32, 0, 0, 0.06 * k0); step(F.L, t, 2.35, 2.5, 0, 0, 0.06 * k0); step(F.R, t, 2.53, 2.68, 0, 0, 0.06 * k0); step(F.L, t, 3.04, 3.2, 0, -0.07 * k0, 0.05 * k0); step(F.R, t, 4.04, 4.2, -0.04 * k0, -0.1 * k0, 0.05 * k0); step(F.R, t, 4.98, 5.14, 0.04 * k0, 0.1 * k0, 0.05 * k0); step(F.L, t, 5.42, 5.58, -0.06 * k0, 0.07 * k0, 0.05 * k0);
  const bob = body(em, t, WA_B, F, st0), bq = WA_BOWL(t), sq = WA_ST(t);
  arm(em, HC, 'L', 1, HANG); arm(em, HC, 'R', -1, HANG);
  const bp = near(em, bq[0], bq[1], bq[2], bob, _v5);
  const lift = live ? Math.max(1 - ramp(c, 0.32, 0.46), n < WN - 1 ? ramp(c, 0.7, 0.92) : 0) : tc < 0 ? ramp(t, 0.06, 0.24) : 0;      // (down into the bowl from over it: from beside it the tips went through the side)
  if (on > 0) K.reach(em, 'L', bp, PALM, B_AL, B_BK, K.dirW(em, 1, -0.6, -0.2, _v4), on, bob);
  if (on > 0) K.reach(em, 'R', near(em, sq[0], sq[1] + 0.14 * lift, sq[2], bob, _v), STICK_AT, W_REST.al, W_REST.bk, K.dirW(em, -1, -0.5, -0.2, _v4), on, bob);
  const bw = em.prop('bowl', bowlMesh);      // (into what's in the bowl where it really is: leaning, it's lower than her hand was asked for)
  if (wD > 0) K.reach(em, 'R', (bw.userData.k ? _v.set(0, 0.09 * bw.scale.x, 0).applyQuaternion(bw.quaternion).add(bw.position) : _v.copy(bp).addScaledVector(UP, 0.095 * s)), TIP_AT, W_DIP.al, W_DIP.bk, K.dirW(em, -1, 0.1, -0.15, _v4), wD * on, bob);
  if (wM > 0) K.reach(em, 'R', K.mouth(em, -0.002, 0.004, _v, bob), TIP_AT, W_EAT.al, W_EAT.bk, K.dirW(em, -1, -0.55, -0.1, _v4), wM, bob);      // (from the side: her face isn't hidden behind her own arm)
  let aR = dirN(W_REST.al, W_DIP.al, wD), bR = dirN(W_REST.bk, W_DIP.bk, wD); aR = dirN(aR, W_EAT.al, wM); bR = dirN(bR, W_EAT.bk, wM);
  const bowl = em.prop('bowl', bowlMesh), st = em.prop('sticks', () => K.mesh(sticksGeo(), K.VCP(60, 0x333333))), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  bowl.visible = st.visible = t < D - 0.15; bowl.userData.k = st.userData.k = k;
  K.hold(em, bowl, 'L', BOWL_AT, null, BOWL_Q); K.hold(em, st, 'R', STICK_AT, null, STICK_Q);
  // the noodles: from the chopsticks' tips, hanging straight down; slurped up
  const nd = em.prop('noodles', () => K.mesh(strandGeo(), K.VC())), len = live && c > 0.25 && c < 0.8 ? 1 - slurp : 0; nd.visible = len > 0.03 && st.visible;
  K.late(em, () => { nd.position.set(0, 0, -0.16).applyQuaternion(st.quaternion).multiplyScalar(st.scale.x).add(st.position); nd.rotation.set(Math.sin(t * 7) * 0.08, yaw, Math.sin(t * 5) * 0.06); 
    // (no longer than down to what's in the bowl: they came out through the bottom of it as she picked them up)
    const q = _v5.set(0, 0.083 * bowl.scale.x, 0).applyQuaternion(bowl.quaternion).add(bowl.position).sub(nd.position), out = Math.hypot(q.x, q.z) / s;
    const room = (-q.y / s - 0.075 * ramp(out, 0.06, 0.11)) / 0.14, L = Math.min(len, room); nd.visible = nd.visible && L > 0.04; nd.scale.set(s, s * Math.max(0.03, L), s); });
  K.face(em, { jaw: Math.max(wM * (c < 0.5 ? 0.45 * ramp(c, 0.38, 0.48) : 0.18 + 0.1 * Math.abs(Math.sin(c * 60))), 0.1), shut: Math.max(0.6 * wM * (c > 0.5 ? 1 : 0), 0.9 * bump(t, 3.66, 3.8, 3.92, 4.06)) * (1 - bump(t, 4.56, 4.66, 4.96, 5.1)), brow: 0.2 - 0.6 * bump(t, 4.56, 4.66, 4.9, 5.1) + 0.3 * bump(t, 5.4, 5.5, 5.6, 5.7), smile: 0.5 * bump(t, 1.3, 1.5, 2.6, 2.8) + 0.5 * bump(t, 3.7, 3.84, 4.0, 4.1) + 0.5 * bump(t, 5.4, 5.5, 5.62, 5.76) });
  for (let i = 0; i < WN; i++) em.at(t, WT0 + (i + 0.52) * WCYC, 's' + i, () => em.say([' SLUUURP', 'KATSU CURRY. EXTRA KATSU.', 'WAGAMAMA SPECIAL ', 'NO SALAD TODAY'][i], null, 'slurp'));
  turned(HC, 'L', B_AL, B_BK, on); turned(HC, 'R', aR, bR, on); A.shape(HC.hand.L, REST, K.GRIP.cradle, on); A.shape(HC.hand.R, REST, K.GRIP.pinch, on);
  return { hand: HC.hand, along: HC.along, back: HC.back, bob };
}

// ---------------------------------------------------------------- COUNTING CALORIES
// a little spiral notebook (a lined page headed kcal, the pink cover folded round the back, the wire along the top)
// and a pink pen. Everything she writes is on the page from the start, under strips of blank page that slide off as
// the pen goes along (each strip the page's own picture, so its lines stay put): it appears as she writes it
const PAD_W = 0.1, PAD_H = 0.14, HAND = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive', INK = '#1d2a6b';
const ENTRIES = [['Burger', '900'], ['Chips', '1,200'], ['Celery', '6'], ['Ronnie', '']], E_Y = [108, 154, 200, 292], X0 = 44, SPLIT = 150;
const CHART = [[150, 300], [163, 293], [175, 297], [188, 281], [200, 287], [214, 263], [227, 268], [241, 240], [255, 222], [270, 200]];      // (Ronnie's: a line going up, off the page)
const ROWS = E_Y.map((y, i) => i === 3 ? [X0, 216, 256, 314] : [X0, y - 24, 256, y + 20]);
const chartY = (x) => { for (let i = 1; i < CHART.length; i++) if (x <= CHART[i][0]) { const [x0, y0] = CHART[i - 1], [x1, y1] = CHART[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return CHART[CHART.length - 1][1]; };
const pageTex = () => K.tex('chl_page', 256, 360, (c, w, h) => { c.fillStyle = '#fffdf3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a9c8f0'; c.lineWidth = 2;
  for (let y = 78; y < h - 10; y += 46) { c.beginPath(); c.moveTo(8, y); c.lineTo(w - 8, y); c.stroke(); }
  c.strokeStyle = '#f08a9a'; c.beginPath(); c.moveTo(34, 18); c.lineTo(34, h); c.stroke(); K.txt(c, 'kcal', w / 2, 42, 34, '#c2185b', { font: HAND, weight: 700 }); });
const inkTex = () => K.tex('chl_ink', 256, 360, (c, w) => {
  ENTRIES.forEach(([a, b], i) => { K.txt(c, a, X0, E_Y[i], 28, INK, { font: HAND, weight: 700, align: 'left' }); if (b) K.txt(c, b, w - 14, E_Y[i], 28, INK, { font: HAND, weight: 700, align: 'right' }); });
  c.strokeStyle = '#c2185b'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); CHART.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); });
// a piece of the page ([x0, y0, x1, y1] in the picture's pixels) with that piece of a picture on it; `right`: its
// right-hand edge on its origin (a strip that shrinks towards the page's edge)
const pieceGeo = (b, z, right = false) => K.geo('chl_pc' + b.join('_') + '_' + z + (right ? 'r' : ''), () => { const [x0, y0, x1, y1] = b, w = (x1 - x0) / 256 * PAD_W, g = new THREE.PlaneGeometry(w, (y1 - y0) / 360 * PAD_H), U = g.attributes.uv;
  for (let i = 0; i < U.count; i++) U.setXY(i, (U.getX(i) ? x1 : x0) / 256, 1 - (U.getY(i) ? y0 : y1) / 360);
  return g.translate(right ? -w / 2 : ((x0 + x1) / 2 / 256 - 0.5) * PAD_W, (0.5 - (y0 + y1) / 2 / 360) * PAD_H, z); });
const padBodyGeo = () => K.geo('chl_padB', () => { const p = [part(new THREE.BoxGeometry(PAD_W, PAD_H, 0.008), 0xf2efe4, [0, 0, -0.0042]), part(new THREE.BoxGeometry(PAD_W + 0.002, PAD_H + 0.002, 0.0016), 0xe85a8a, [0, 0, -0.0092])];
  for (let i = 0; i < 11; i++) p.push(part(new THREE.TorusGeometry(0.0048, 0.0008, 4, 12), 0xb8bcc2, [-0.045 + i * 0.009, PAD_H / 2 + 0.001, -0.003], [0, Math.PI / 2, 0]));
  return merge(p); });
function padMesh() { const g = new THREE.Group(), pm = K.lamb('chl_pageM', { map: pageTex() });
  g.add(K.mesh(padBodyGeo(), K.VC()), K.mesh(pieceGeo([0, 0, 256, 360], 0.0002), pm), K.mesh(pieceGeo([0, 0, 256, 360], 0.0007), K.lamb('chl_inkM', { map: inkTex(), alphaTest: 0.35 })));
  ROWS.forEach((b, i) => { const m = K.mesh(pieceGeo(b, 0.0012, true), pm); m.name = 'mask' + i; m.position.x = PAD_W / 2; g.add(m); }); return g; }
const penGeo = () => K.geo('chl_pen', () => merge([part(new THREE.CylinderGeometry(0.0045, 0.0045, 0.1, 14), 0xe0407a, [0, 0.012, 0]), part(new THREE.CylinderGeometry(0.0049, 0.0046, 0.028, 14), 0xb02a5c, [0, -0.048, 0]),
  part(new THREE.ConeGeometry(0.0045, 0.012, 14), 0xc8ccd2, [0, -0.068, 0], [Math.PI, 0, 0]), part(new THREE.SphereGeometry(0.0012, 6, 4), 0x222222, [0, -0.0745, 0]),
  part(new THREE.BoxGeometry(0.002, 0.042, 0.003), 0xc8ccd2, [0, 0.04, 0.005]), part(new THREE.SphereGeometry(0.0042, 10, 6), 0xffffff, [0, 0.063, 0])]));
// the pad on her left palm, tipped up to her face; at the end turned round to show it off (palm out behind it). The
// pen held like a pen in her right hand, its point on the page
const PAD_CQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0.53, 0.85), new THREE.Vector3(0, 0.85, -0.53)));
const L_AL = [0, 0.53, 0.85], L_BK = [0, -0.85, 0.53], PADH_Q = inHandQ(L_AL, L_BK, PAD_CQ), PAD_AT = atFor(PALM, [0, -0.052, -0.0112], PADH_Q);
const LQ_W = K.charHandQ(L_AL, L_BK), LQ_S = K.charHandQ([0, 0.97, -0.25], [0, -0.25, -0.97]);
const PEN_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.35, 0.94).normalize()), PEN_AT = [-0.016, -0.016, -0.1], PEN_TIP = atOf(PEN_AT, [0, -0.0745, 0], PEN_Q);
const P_AL = [0.42, -0.3, 0.85], P_BK = [-0.55, 0.8, 0.15];
const CT0 = 0.35, CSTEP = 1.0, CW = 0.75, T_SHOW = CT0 + 3 * CSTEP + CW;
// THE BEATS: a hip out and her pad up, writing; a full stop jabbed on it and a look at you over the top (nine hundred); the other hip; twelve HUNDRED: right back off it on her heels; celery, a
// dainty little line and a shrug; Ronnie: her nose nearly on the page, and the line goes up, and she goes up with it, off the top, on her toes; a step in at you with it, held out: see?; a tap of
// the pen on it; then the pen hand on her hip and a slow shake of the head.
const CAL_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.20,   4,  -2,  -2,  -2,  4,  4,  -4,  5,  0,  10,  4,  6,  4],
  [0.44,   7,   1,  -6,   4,  7,  7,   9,  4, -5,  30,  0,  7,  0],      // (a hip out, writing)
  [0.72,   6,   2,  -7,   5,  5,  6,  12,  2, -4,  34, -4,  4,  0],
  [1.00,   7,   2,  -6,   4,  7,  7,  10,  6, -5,  31,  5,  7,  0],
  [1.13,   6,   3, -10,   8,  6,  5,  18,  6, -3,  34,  4,  4,  0],      // (full stop)
  [1.26,   1,  -4,  -2,  -5,  0,  0, -10,  0,  0, -10, 12,-12,  0],      // (nine hundred)
  [1.44,  -7,   1,  -6,   4, -7, -7,   9, -6,  5,  29,  0, -7,  0],      // (the other hip)
  [1.74,  -6,   2,  -7,   5, -5, -6,  12, -3,  4,  34,  4, -4,  0],
  [2.02,  -7,   2,  -6,   4, -7, -7,  10, -7,  5,  30, -5, -7,  0],
  [2.12,  -6,   3,  -9,   7, -6, -5,  17, -6,  3,  33, -4, -4,  0],
  [2.26,   1,  -9,  -3,  -9,  2,  1, -21,  3,  1, -22,  4,  6,  0],      // (twelve HUNDRED)
  [2.44,   5,   0,  -6,   3,  7,  6,   8,  6, -4,  28,  2,  6,  0],
  [2.70,   6,   2,  -4,   4,  6,  6,  11,  3, -5,  32, -3, 10,  0],      // (celery)
  [2.98,   5,   1,  -6,   3,  7,  6,   8,  6, -4,  28,  4,  6,  0],
  [3.16,  -4,  -2,   0,  -4, -6, -5,  -8, -8,  6,  -6,-14,-16,  5],      // (a shrug)
  [3.38,   0,   4, -12,  10,  0,  0,  22,  0,  0,  38,  0,  0,  0],      // (Ronnie)
  [3.62,   2,   5, -13,  11,  2,  1,  25,  2,  0,  40, -3,  3,  0],
  [3.80,   0,   3,  -9,   6,  0,  0,  15,  2,  0,  26,  2,  0,  0],
  [4.05,  -2,  -3,   2,  -8, -4, -2, -14, -6, -3, -16,  4, -8, 17],      // (up, and off the top)
  [4.22,   0,  -2, -10,   6,  6,  0,  10, 10,  0,  10,  4,  0,  0],
  [4.46,  -4,  10,  -7,   6,-12, -3,  11,-20, -4,  -6, -8,-10,  0],      // (see?)
  [4.64,  -4,   7,  -3,   2,-10, -3,   3,-16, -2,   4,  6,  6,  0],
  [4.78,  -3,   9,  -8,   7, -6, -3,  14,-10, -3,  16, 10,  4,  0],      // (there, look)
  [4.94,  -4,   7,  -3,   2, -8, -4,   3,-14,  0,  -4,  0, -6,  0],
  [5.16,  -8,   5,  -5,  -1,-10, -9,  -4,-14,  7,  -6,-16,-10,  0],      // (and a shake of the head)
  [5.36,  -7,   5,  -7,   1, -8, -8,   0,-12,  6,   2, 14, -6,  0],
  [5.56,  -8,   4,  -5,  -1,-10, -9,  -3,-14,  7,   2,-16, -8,  0],
  [5.76,  -4,   2,  -4,   2, -4, -4,   4, -6,  2,   8,  8,  0,  0],
  [6.17,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const CAL_PAD = keys([[0, 0.1, 1.0, 0.24], [0.28, 0.08, 1.16, 0.3], [4.05, 0.08, 1.18, 0.3], [4.24, 0.12, 1.16, 0.22], [4.46, 0.15, 1.33, 0.32], [4.64, 0.17, 1.28, 0.29], [4.78, 0.17, 1.28, 0.28], [5.16, 0.19, 1.3, 0.3], [5.6, 0.19, 1.27, 0.3], [5.9, 0.12, 1.1, 0.28], [6.17, 0.1, 1.0, 0.24]]);
const CAL_R = armKeys([[0.00, ...HANG], [0.24, 42, 20, 96, 26, 10, 0], [0.44, 42, 20, 98, 26, 10, 0], [1.08, 50, 30, 90, 0, 0, 0], [1.25, 44, 56, 62, -44, -50, -14], [1.42, 46, 36, 86, 0, 0, 0], [2.06, 50, 30, 90, 0, 0, 0], [2.23, 62, 74, 54, -50, -50, -16], [2.33, 56, 66, 70, -50, -50, 4], [2.46, 46, 36, 86, 0, 0, 0], [2.98, 50, 30, 90, 0, 0, 0], [3.15, 34, 44, 84, -44, -66, -10], [3.34, 46, 34, 86, 0, 0, 0], [3.9, 60, 30, 90, 0, 0, 0], [4.1, 50, 40, 90, 0, 0, 0], [4.3, 40, 52, 76, -20, -20, 0], [4.5, 34, 44, 84, -20, -30, 0], [5.0, 20, 46, 76, 0, 0, 0], [5.66, 6, 44, 70, 0, 0, 0], [5.86, 16, 26, 50, 0, 0, 6], [6.15, ...HANG]]);
export function calories(em, t) {
  const s = em.kH, D = em.dur || 6.2;
  // four entries, a second each: the name, then the number; Ronnie's number is a line going up and off the page.
  // Then she turns the pad round to show you
  const on = ramp(t, 0.02, 0.38) * (1 - ramp(t, D - 0.45, D - 0.15)), show = ramp(t, T_SHOW, T_SHOW + 0.4);
  const i = Math.max(0, Math.min(3, Math.floor((t - CT0) / CSTEP))), u = (t - CT0 - i * CSTEP) / CW, writing = t > CT0 && u < 1 && show === 0;
  const st0 = stood(em), F = still(FC);
  step(F.L, t, 0.24, 0.42, 0.06 * s, 0, 0.05 * s); step(F.R, t, 1.26, 1.44, 0, 0.03 * s, 0.05 * s); step(F.L, t, 2.12, 2.28, 0, -0.1 * s, 0.05 * s); step(F.L, t, 2.34, 2.5, 0, 0.1 * s, 0.05 * s); step(F.R, t, 3.0, 3.16, 0, -0.03 * s, 0.06 * s); step(F.L, t, 4.26, 4.44, -0.05 * s, 0.2 * s, 0.06 * s); step(F.R, t, 4.96, 5.14, -0.05 * s, 0.05 * s, 0.05 * s); step(F.L, t, 5.72, 5.9, -0.01 * s, -0.2 * s, 0.05 * s); step(F.R, t, 5.9, 6.06, 0.05 * s, -0.05 * s, 0.05 * s);
  const bob = body(em, t, CAL_B, F, st0), pq = CAL_PAD(t), says = bump(t, 1.1, 1.22, 1.28, 1.42) + bump(t, 2.1, 2.21, 2.3, 2.44) + bump(t, 3.04, 3.14, 3.2, 3.35), tap = bump(t, 4.54, 4.7, 4.86, 5.0), hip = bump(t, 4.96, 5.16, 5.6, 5.78);
  arm(em, HC, 'L', 1, HANG); arm(em, HC, 'R', -1, CAL_R(t));
  // her left hand: the pad up in front of her, then turned round (her hand turning over as it comes up)
  const lq = _q3.slerpQuaternions(LQ_W, LQ_S, show), lal = _v2.set(0, 0, -1).applyQuaternion(lq).toArray(), lbk = _v3.set(0, 1, 0).applyQuaternion(lq).toArray();
  const lp = near(em, pq[0], pq[1], pq[2], bob, _v5); if (on > 0) K.reach(em, 'L', lp, PALM, lal, lbk, K.dirW(em, 1 - 0.3 * show, -0.6 - 0.5 * show, -0.2, _v4), on, bob);
  // where the page is (the pad sits where her palm is told to go), and the pen's point on it
  const pp = heldAt(em, lp, PALM, lal, lbk, PAD_AT, PADH_Q, _v6, _q2);
  const xp = u < 0.5 ? X0 + lin(u, 0, 0.5) * (SPLIT - 6 - X0) : SPLIT + lin(u, 0.55, 1) * ((i === 3 ? 270 : 244) - SPLIT);
  const yp = i === 3 && u > 0.52 ? chartY(xp) : E_Y[i] + 4 + Math.sin(t * 40) * 4, lift = writing ? (u > 0.48 && u < 0.56 ? 0.008 : 0) : t < CT0 ? 0.03 : show > 0 ? 0.02 : 0.05 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 1) / (CSTEP / CW - 1))));      // (and up off it in between)
  const tip = _v.set((xp / 256 - 0.5) * PAD_W, (0.5 - yp / 360) * PAD_H, 0.001 + lift).multiplyScalar(s).applyQuaternion(_q2).add(pp);
  if (on > 0) K.reach(em, 'R', tip, PEN_TIP, P_AL, P_BK, K.dirW(em, -1, -0.5, -0.1, _v4), on * ramp(t, 0.2, 0.42) * (1 - show) * (1 - says), bob);
  // (the pen's point tapped on the page as she shows it; then that hand on her hip, the pen still in it)
  const TAP_AL = [0.6, 0.35, 0.5], TAP_BK = [-0.5, 0.2, 0.8]; if (tap > 0) K.reach(em, 'R', _v.set(0.02, -0.02 + 0.0, 0.012 + 0.035 * (1 - bump(t, 4.7, 4.78, 4.8, 4.88))).multiplyScalar(s).applyQuaternion(_q2).add(pp), PEN_TIP, TAP_AL, TAP_BK, K.dirW(em, -1, -0.4, 0.1, _v4), tap, bob);
  if (hip > 0) K.reach(em, 'R', K.onBody(em, 'pelvis', -0.2, 0.1, 0.0, _v, bob), PALM, HIP_AL(-1), HIP_BK(-1), K.dirW(em, -1, 0, -0.45, _v4), hip, bob);
  const pad = em.prop('pad', padMesh), pen = em.prop('pen', () => K.mesh(penGeo(), K.VCP(50, 0x444444))), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  pad.visible = pen.visible = t < D - 0.15; pad.userData.k = pen.userData.k = k;
  K.hold(em, pad, 'L', PAD_AT, null, PADH_Q); K.hold(em, pen, 'R', PEN_AT, null, PEN_Q);
  // the blank strips: off each line as the pen goes along it
  for (let j = 0; j < 4; j++) { const m = pad.getObjectByName && pad.getObjectByName('mask' + j); if (!m) continue; const done = j < i || (j === i && u >= 1) || show > 0;
    const f = done ? 0 : j > i || t < CT0 ? 1 : (256 - Math.min(256, Math.max(X0, xp + 4))) / (256 - X0); m.visible = f > 0.001; m.scale.x = Math.max(0.001, f); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.4, 0.8, 0.4), K.talk(t, 1.4, 0.8, 0.4), K.talk(t, 2.4, 0.6, 0.4), K.talk(t, 3.4, 1.0, 0.5)), brow: -0.2 + 0.8 * show + 0.7 * bump(t, 1.14, 1.24, 1.32, 1.42) + 1.0 * bump(t, 2.14, 2.24, 2.36, 2.44) - 0.5 * bump(t, 5.1, 5.25, 5.6, 5.8), shut: 0.5 * bump(t, 5.1, 5.25, 5.6, 5.8) });
  const L = ['BURGER: 900 KCAL. ', 'CHIPS: 1,200. ', 'CELERY: 6. ', 'RONNIE: OFF THE CHART '];
  for (let j = 0; j < 4; j++) em.at(t, 0.4 + j * 1.0, 'c' + j, () => em.say(L[j], null, j === 2 ? 'ting' : 'thud'));
  turned(HC, 'L', lal, lbk, on); turned(HC, 'R', P_AL, P_BK, on * (1 - show) * (1 - says)); turned(HC, 'R', TAP_AL, TAP_BK, tap); turned(HC, 'R', HIP_AL(-1), HIP_BK(-1), hip); A.shape(HC.hand.L, REST, K.GRIP.flat, on); A.shape(HC.hand.R, REST, K.GRIP.pinch, on);
  return { hand: HC.hand, along: HC.along, back: HC.back, bob };
}

// ---------------------------------------------------------------- CHESTER!
// Chester, her cockapoo: apricot curls all over (every part one lumpy, curly shape, lighter on the curls and darker
// between them), long floppy curly ears, a shorter-haired muzzle, a black nose, glossy eyes with a glint, a pink
// tongue, a red collar with a gold CHESTER tag, a curly tail. His own frame: +z ahead, y up, his paws on y = 0.
// The body, head, ears, legs and tail move separately (the legs galloping, the tail going, the ears flapping)
const COAT0 = 0xb87a3e, COAT1 = 0xeeb47a;
function curly(rx, ry, rz, bump, seed, ws = 40, hs = 28, c0 = COAT0, c1 = COAT1) {
  const g = new THREE.SphereGeometry(1, ws, hs), P = g.attributes.position, col = new Float32Array(P.count * 3), a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), X0 = x * rx, Y0 = y * ry, Z0 = z * rz;
    const n = 0.5 + 0.5 * Math.sin(X0 * 115 + seed + 2.2 * Math.sin(Y0 * 100 + seed)) * Math.sin(Z0 * 110 - seed + 2.2 * Math.sin(X0 * 95 + Y0 * 40));      // (the curls: the same at the seam's twin points)
    const d = bump * (2 * n - 1); P.setXYZ(i, x * (rx + d), y * (ry + d), z * (rz + d)); c.copy(a).lerp(b, n); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; }
const at3 = (g, x, y, z) => g.translate(x, y, z);
const dogBodyGeo = () => K.geo('chl_dogBody', () => merge([at3(curly(0.115, 0.12, 0.2, 0.012, 1, 52, 36), 0, 0.3, 0), at3(curly(0.09, 0.105, 0.085, 0.011, 2, 32, 24), 0, 0.37, 0.16)]));
const dogHeadGeo = () => K.geo('chl_dogHead', () => merge([at3(curly(0.1, 0.095, 0.1, 0.01, 11, 44, 30), 0, 0.04, 0.03), at3(curly(0.075, 0.045, 0.075, 0.013, 13, 32, 20), 0, 0.11, 0.02),
  at3(curly(0.055, 0.045, 0.065, 0.0035, 15, 28, 20, 0xd39a5e, 0xf2c892), 0, -0.005, 0.11)]));
const dogEarGeo = () => K.geo('chl_dogEar', () => at3(curly(0.034, 0.085, 0.024, 0.009, 9, 24, 20), 0, -0.065, 0));
const dogLegGeo = () => K.geo('chl_dogLeg', () => merge([at3(curly(0.036, 0.12, 0.036, 0.007, 3, 20, 20), 0, -0.12, 0), at3(curly(0.035, 0.022, 0.045, 0.003, 5, 16, 10, 0xa86e36, 0xd9a066), 0, -0.236, 0.012)]));
const dogTailGeo = () => K.geo('chl_dogTail', () => at3(curly(0.03, 0.03, 0.075, 0.008, 7, 24, 16).rotateX(0.9), 0, 0.045, -0.032));      // (its root in his rump, the end up and back)
const dogEyeGeo = () => K.geo('chl_dogEye', () => merge([new THREE.SphereGeometry(0.022, 14, 10).scale(1.2, 0.85, 0.8).translate(0, 0.012, 0.172), ...[-1, 1].map(sx => new THREE.SphereGeometry(0.017, 14, 10).translate(sx * 0.042, 0.055, 0.105))]));
const dogGlintGeo = () => K.geo('chl_dogGlint', () => merge([-1, 1].map(sx => new THREE.SphereGeometry(0.0045, 8, 6).translate(sx * 0.037, 0.062, 0.12))));
const tongueGeo = () => K.geo('chl_tongue', () => new THREE.CapsuleGeometry(0.014, 0.03, 4, 10).scale(1, 1, 0.45).translate(0, -0.029, 0));
const collarGeo = () => K.geo('chl_collar', () => new THREE.TorusGeometry(0.074, 0.011, 8, 28).rotateX(-0.6435).translate(0, 0.425, 0.19));
const dogTagTex = () => K.tex('chl_dogtag', 64, 64, (c) => { c.fillStyle = '#d4af37'; c.beginPath(); c.arc(32, 32, 31, 0, 7); c.fill(); c.strokeStyle = '#a8862a'; c.lineWidth = 3; c.stroke(); K.txt(c, 'CHESTER', 32, 34, 11, '#5a3a00'); });
const dogTagGeo = () => K.geo('chl_dogtagG', () => new THREE.CircleGeometry(0.02, 18).rotateX(-0.3).translate(0, 0.37, 0.262));
const heartMat = () => K.once('chl_heartM', () => new THREE.SpriteMaterial({ map: K.tex('chl_heart', 64, 64, (c) => { c.fillStyle = '#ff3d6e'; c.beginPath(); c.moveTo(32, 56); c.bezierCurveTo(2, 34, 6, 6, 32, 20); c.bezierCurveTo(58, 6, 62, 34, 32, 56); c.fill(); }), transparent: true, depthWrite: false }));
function dogMesh() { const g = new THREE.Group(), coat = K.VC();
  g.add(K.mesh(dogBodyGeo(), coat), K.mesh(collarGeo(), K.lamb('chl_collarM', { color: 0xd32f2f })), K.mesh(dogTagGeo(), K.lamb('chl_dogtagM', { map: dogTagTex() })));
  const head = new THREE.Group(); head.name = 'head'; head.position.set(0, 0.45, 0.24); g.add(head);
  head.add(K.mesh(dogHeadGeo(), coat), K.mesh(dogEyeGeo(), K.phong('chl_dogBlack', { color: 0x111111, shininess: 120, specular: 0xffffff })), K.mesh(dogGlintGeo(), K.basic('chl_glint', { color: 0xffffff })));
  const tg = K.mesh(tongueGeo(), K.lamb('chl_tongueM', { color: 0xff7a9a })); tg.name = 'tongue'; tg.position.set(0, -0.03, 0.15); tg.rotation.x = 1.3; head.add(tg);
  for (const sx of [-1, 1]) { const ep = new THREE.Group(); ep.name = 'ear' + sx; ep.position.set(sx * 0.088, 0.075, 0.02); ep.add(K.mesh(dogEarGeo(), coat)); head.add(ep); }
  for (const [i, x, z] of [[0, -0.065, 0.13], [1, 0.065, 0.13], [2, -0.065, -0.13], [3, 0.065, -0.13]]) { const pv = new THREE.Group(); pv.name = 'leg' + i; pv.position.set(x, 0.26, z); pv.add(K.mesh(dogLegGeo(), coat)); g.add(pv); }
  const tail = new THREE.Group(); tail.name = 'tail'; tail.position.set(0, 0.38, -0.19); tail.add(K.mesh(dogTailGeo(), coat)); g.add(tail);
  return g; }
const DOG = 0.62;      // (his size against hers)
// held up against her, on her left: his back to her, facing out, his head up by her face (his own frame: x his left,
// y his back, z his nose)
const HELD_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
const T_RUN = 0.2, T_LEAP = 1.3, T_HELD = 1.75, HOLD_AT = [0.115, 0.06, 0.285];
// where he runs in from: her left if there's room for the run (walls, furniture), else her right, else in front, else
// just a hop (worked out once, as the emote starts, from where she's standing: the same for everyone watching)
const RUNS = [[[1.5, 0.6], [0.25, 0.45]], [[-1.5, 0.6], [-0.25, 0.45]], [[0.45, 1.5], [0.2, 0.5]], [[-0.45, 1.5], [-0.2, 0.5]], [[0.6, 0.55], [0.25, 0.45]]];
function runOf(em) { if (em._chs) return em._chs; let pick = RUNS[RUNS.length - 1];
  for (const [a, b] of RUNS) { let ok = true; for (let k = 0; k <= 6 && ok; k++) { K.onFloor(em, a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6, _v); ok = K.roomAt(em, _v.x, _v.z, 0.18, 0.08, 0.45); } if (ok) { pick = [a, b]; break; } }
  em._chs = pick; em.onStop(() => { em._chs = null; }); return pick; }
const C_RUMP = { al: [0.78, 0.3, 0.5], bk: [-0.3, -0.72, 0.62] }, C_SIDE = { al: [-0.25, 0.3, 0.92], bk: [0.95, 0.1, 0.25] };
// THE BEATS: is that...? up on her toes, her hands to her face; it IS: from one foot to the other, she can't keep still; down with her arms open, her hands going, come ON then; he lands on her and
// she's back two steps with him; a great squeeze, rocked one way and the other, foot to foot; he's at her face: her head back out of it, squirming, a foot kicked up behind her; oh go on then,
// her nose to his; and one last cuddle.
const CH_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.18,   0,  -2,   2,  -5,  0,  0, -12,  0,  0, -12,  0,  4, 16],      // (is that...?)
  [0.34,   5,   1,  -7,   5,  4,  5,  12,  4,  4,   6,  0,  8,  0],
  [0.50,  -5,   1,  -2,   0, -4, -5,   0, -4, -4,  -4,  0, -8,  6],      // (it IS)
  [0.66,   5,   2,  -7,   6,  4,  5,  14,  4,  4,   4,  0,  8,  0],
  [0.80,  -3,   2,  -5,   6, -3, -2,  16, -2, -2,   0,  0, -6,  0],
  [1.02,   0,   4, -23,  18,  0,  0,  36,  0,  0,  -8,  0,  4,  0],      // (come ON then)
  [1.16,   2,   3, -19,  15,  3,  2,  31,  4,  2, -12,  0, -6,  0],
  [1.30,  -1,   4, -24,  19,  0,  0,  37,  0,  0, -10,  0,  4,  0],
  [1.52,   0,   2, -15,   9,  0,  0,  16,  0,  0,   0,  0,  0,  0],
  [1.76,   0, -11,  -9,  -6,  2,  0, -13,  2,  0,   4,  4,  0,  0],      // (he lands)
  [1.98,   3, -13,  -5,  -9,  4,  2, -20,  6,  3, -10, 10,  6,  0],
  [2.18,  -4, -11,  -8,   0, -8, -4,  -2,-12, -6,  10, 10, -4,  0],      // (a squeeze, rocked)
  [2.46,   7, -11,  -5,  -3, 10,  6,  -6, 20,  8,   4, 24, 12,  0],
  [2.74,  -8, -11,  -6,  -3,-10, -7,  -6,-20, -9,   4, -6,-10,  0],
  [3.00,  -3, -14,  -3,  -8, -4, -4, -17, -6, -9, -12,-16,-20,  0],      // (ugh: her face)
  [3.20,  -6, -12,  -9,  -2, -8, -6,  -6,-14,-12,   0,-24,-22,  0],
  [3.42,  -1, -15,  -2,  -9,  0, -3, -19,  0, -8, -16,-10,-16,  0],
  [3.64,  -6, -12,  -8,  -3, -8, -6,  -8,-14,-12,   2,-26,-20,  0],
  [3.88,  -2, -14,  -3,  -8, -2, -3, -17, -2, -8, -12,-12,-18,  0],
  [4.14,   2, -10,  -7,   0,  4,  2,   0,  6,  2,   8, 20,  2,  0],      // (go on then)
  [4.38,   3, -10,  -4,  -2,  8,  4,  -3, 12,  4,  10, 30, 10,  0],
  [4.62,  -4,  -5,  -7,   2, -6, -4,   3,-10, -5,  10, 16, -6,  0],      // (and one more)
  [4.86,   4,  -2,  -4,  -2,  6,  4,  -5, 10,  6,   2, 18, 12,  0],
  [5.08,   0,   0,  -5,   2,  0,  0,   5,  0,  0,   6,  4,  0,  0],
  [5.38,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const CH_A = (d) => armKeys([[0.00, ...HANG], [0.13 + d, 30, 26, 56, 0, 0, 4], [0.3 + d, 66, 34, 130, -16, -16, -4], [0.44 + d, 56, 30, 138, -12, -16, 6], [0.57 + d, 66, 36, 128, -18, -16, -4], [0.69 + d, 52, 34, 126, -14, -10, 6], [0.82 + d, 30, 40, 70, -10, -20, 0], [1.02 + d, 52, 46, 40, 0, -50, -10], [1.1 + d, 50, 40, 62, 10, -56, 20], [1.19 + d, 54, 48, 38, 0, -50, -12], [1.28 + d, 50, 40, 60, 10, -56, 18], [1.42 + d, 64, 44, 44, 0, -40, 0], [1.7, 50, 30, 90, 20, 0, 0], [4.94, 40, 30, 90, 20, 0, 0], [5.1, 34, 44, 60, -20, -40, -6], [5.24, 16, 20, 36, 0, 0, 4], [5.37, ...HANG]]), CH_L = CH_A(0), CH_R = CH_A(0.03);
export function chester(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.4, yaw = r.yaw, ds = s * DOG;
  // 0.2 she spots him; he comes bounding in, she crouches with her arms out; 1.3 he leaps up into her arms, turning
  // as she catches him; held up by her face, swayed side to side; 2.5 he licks her face, his tail going like mad
  const cr = ramp(t, 0.15, 0.7) * (1 - ramp(t, 1.2, 1.7)), held = t >= T_HELD, leap = lin(t, T_LEAP, T_HELD), hold = ramp(t, T_LEAP, T_HELD - 0.1) * (1 - ramp(t, D - 0.5, D - 0.22));
  const lk = ramp(t, 2.5, 2.9) * (1 - ramp(t, 4.3, 4.55)), lick = Math.max(0, Math.sin(t * 9)) * lk, side = Math.sign(runOf(em)[0][0]), see = bump(t, 0.1, 0.3, 0.9, 1.34), st0 = stood(em), F = still(FC);
  const tap1 = (S, a, b, up) => step(F[S], t, a, b, 0, 0, up * s);
  tap1('R', 0.26, 0.4, 0.07); tap1('L', 0.42, 0.56, 0.08); tap1('R', 0.58, 0.72, 0.07); step(F.L, t, 0.78, 0.94, 0.07 * s, 0, 0.05 * s); step(F.R, t, 1.62, 1.77, 0, -0.16 * s, 0.05 * s); step(F.L, t, 1.8, 1.96, -0.04 * s, -0.15 * s, 0.06 * s); tap1('R', 2.3, 2.46, 0.05); tap1('L', 2.56, 2.72, 0.05);
  const kick = bump(t, 2.9, 3.06, 3.18, 3.36), kick2 = bump(t, 3.52, 3.66, 3.76, 3.92); F.L.up += 0.2 * s * (kick + kick2); F.L.z -= 0.16 * s * (kick + kick2); F.L.th += 0.8 * (kick + kick2);
  step(F.R, t, 4.42, 4.58, 0, 0.16 * s, 0.05 * s); step(F.L, t, 4.68, 4.84, -0.03 * s, 0.15 * s, 0.05 * s);
  const bob = body(em, t, CH_B, F, st0); turnBy(P.chest, 0, 14 * side * see, 0); turnBy(P.head, 0, 34 * side * see, 0);      // (her eyes on him as he comes)
  arm(em, HC, 'L', 1, CH_L(t)); arm(em, HC, 'R', -1, CH_R(t));
  // Chester: running in, leaping, held (all from t)
  const dog = em.prop('chester', dogMesh), hq = _q3.setFromAxisAngle(Y, yaw).multiply(P.chest).multiply(HELD_Q);
  const hc = K.onBody(em, 'chest', ...HOLD_AT, _v6, bob), hO = _v5.set(0, 0.3, 0).multiplyScalar(ds).applyQuaternion(hq).negate().add(hc);      // (where he's held: his body's middle there)
  const [RUN0, LAND] = runOf(em), from = K.onFloor(em, ...RUN0, _v), to = K.onFloor(em, ...LAND, _v2), dir = _v3.subVectors(to, from).setY(0).normalize(), runQ = _q.setFromAxisAngle(Y, Math.atan2(dir.x, dir.z));
  if (t < T_LEAP) { const k = ramp(t, T_RUN, T_LEAP), gal = t > T_RUN ? Math.abs(Math.sin(t * 12)) * 0.05 * s : 0; dog.position.lerpVectors(from, to, k); dog.position.y += gal; dog.quaternion.copy(runQ).multiply(_q2.setFromAxisAngle(X, Math.sin(t * 12) * 0.08 * (t > T_RUN ? 1 : 0))); }
  else if (!held) { const k = ramp(leap, 0, 1); dog.position.lerpVectors(to, hO, k).addScaledVector(UP, Math.sin(Math.PI * leap) * 0.2 * s); dog.quaternion.slerpQuaternions(runQ, hq, k); }
  else { dog.position.copy(hO); dog.quaternion.copy(hq); }
  const dk = Math.max(0.01, outBack(lin(t, 0, 0.2)) * (1 - lin(t, D - 0.5, D - 0.3))); dog.scale.setScalar(ds * dk); dog.visible = t < D - 0.3;
  const run = t > T_RUN && t < T_LEAP ? 1 : 0, up = t < T_LEAP ? 0 : ramp(leap, 0, 0.7), g = (n) => dog.getObjectByName && dog.getObjectByName(n);
  for (let i = 0; i < 4; i++) { const lg = g('leg' + i); if (!lg) continue; const front = i < 2, ph = t * 14 + (front ? 0 : Math.PI) + (i % 2) * 0.5;
    lg.rotation.x = run ? Math.sin(ph) * 0.7 : (front ? 0.95 + 0.08 * Math.sin(t * 3 + i) : 1.35) * up; }      // (held: his legs hanging down)
  const tail = g('tail'); if (tail) tail.rotation.y = Math.sin(t * 22) * 0.6;
  // his head: looking about as he runs; held, pitched down to look out (his body's upright), then turned to her face
  const head = g('head'); if (head) { head.rotation.order = 'ZXY'; head.rotation.set((1.3 - 0.3 * lk + 0.12 * lick) * up + (1 - up) * Math.sin(t * 6) * 0.1, 0, -1.75 * lk + 0.12 * Math.sin(t * 1.7) * up * (1 - lk)); }
  const tongue = g('tongue'); if (tongue) tongue.scale.set(1, 1 + 1.5 * lick + 0.35 * run, 1);
  for (const sx of [-1, 1]) { const e = g('ear' + sx); if (e) e.rotation.z = sx * (0.12 + (run ? 0.25 * Math.sin(t * 12) : 0.06 * Math.sin(t * 5))); }
  // her arms round him: her right under his near side (under the middle of him it was straight, and through her), her left hand on his side
  const dq = dog.quaternion, dp = dog.position;
  if (hold > 0) { K.reach(em, 'R', _v.set(-0.09, 0.2, -0.13).multiplyScalar(ds).applyQuaternion(dq).add(dp), PALM, C_RUMP.al, C_RUMP.bk, K.dirW(em, -0.8, -0.65, 0.2, _v4), hold, bob);
    K.reach(em, 'L', _v.set(0.14, 0.27, 0.02).multiplyScalar(ds).applyQuaternion(dq).add(dp), PALM, C_SIDE.al, C_SIDE.bk, K.dirW(em, 1, -0.6, -0.3, _v4), hold, bob); }
  for (let i = 0; i < 3; i++) { const h = em.prop('hrt' + i, () => new THREE.Sprite(heartMat())), k = (t * 0.6 + i / 3) % 1; h.visible = held && dog.visible;
    if (h.visible) { h.position.copy(dp).addScaledVector(UP, (0.3 + k * 0.7) * s).add(_v.set((i - 1) * 0.22 * s + Math.sin(i * 2 + t * 3) * 0.05 * s, 0, 0)); h.scale.setScalar(0.16 * s * Math.sin(Math.PI * k)); } }
  K.face(em, { jaw: Math.max(K.talk(t, 0.2, 0.9, 0.7), K.talk(t, 1.9, 1.3, 0.6), K.talk(t, 3.4, 1.1, 0.5), 0.22 * hold), shut: Math.min(1, 0.6 * lk + 0.4 * lick), brow: 0.5 + 0.2 * cr });
  em.at(t, 0.2, 'a', () => em.say('CHESTERRRR! ')); em.at(t, 0.8, 'b', () => em.say('WOOF WOOF!', dp.clone().addScaledVector(UP, 0.55 * s), 'bark'));
  em.at(t, 1.9, 'c', () => em.say('WHO\'S A GOOD BOY?! YOU ARE!')); em.at(t, 3.4, 'd', () => em.say('*SLURP* ...EW. LOVE YOU.', null, 'slurp'));
  turned(HC, 'L', C_SIDE.al, C_SIDE.bk, hold); turned(HC, 'R', C_RUMP.al, C_RUMP.bk, hold); A.shape(HC.hand.L, REST, SPLAY, 0.6 * bump(t, 0.84, 1.0, 1.4, 1.6)); A.shape(HC.hand.R, HC.hand.L, K.GRIP.cradle, hold); A.shape(HC.hand.L, HC.hand.L, K.GRIP.flat, hold);
  return { hand: HC.hand, along: HC.along, back: HC.back, bob };
}
