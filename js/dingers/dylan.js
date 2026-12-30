// DYLAN, IN HIS WORKSHOP (js/garage3d.js stands him in it, behind the car on the right). The game's own Dylan: his body, his hands and skin (js/squad.js, js/ragdoll.js), nothing swapped in.
//   const D = await make({ r, turn, gone })   r: the renderer he'll be drawn with. turn(): awaited between the pieces he's made of (js/breath.js turns), so the page never stops for more than one of
//                                             them. gone(): the page was left meanwhile. null: left, or his model didn't come
//   D.group                      put this in the scene: his feet at 0, 0, 0, facing +z, 1.0 tall. There's a bench behind him: its edge 0.55 up, 0.12 behind his heels (he leans on it, and what he
//                                picks up is on it). His shadow on the floor's in there too. No lights: they're the room's
//   D.tick(dt, look, loud)       every frame he's seen. loud: 0..1, how loud his voice is this moment (0: not talking): his mouth, his head, his brows and now and then a hand go with it. look: where he looks when he's nothing better to look at (a Vector3 in the scene: you, or the car; while it drives in, the car)
//   D.act(name)                  one of js/dingers/acts.js's ACTS, now, whatever he's in the middle of: false if there's no such one. Hanging about he picks his own (IDLE), a different one each time
//   D.busy()                     is he in the middle of one he was asked for (or that he can't be cut out of nicely: none)
//   D.doing()                    its name, or ''
//   D.head(v)                    just over the top of his head, in the scene (his speech bubble's place)
//   D.dispose()                  all of it back
//   D.hush = true                none of his little sounds
// HOW HE MOVES. Every frame he's stood there first (stand: breathing, his weight on one foot and then the other, where he's looking), then whatever he's up to is put on top, going from that and
// back to it (MOVES, below: each worked out from its own clock). Cut from one to another, he carries on from exactly where every bit of him was, as fast as it was going, and it's brought in to the
// new one (Ease). His feet are put on the floor last of all, by his legs, so they stay where they're stood whatever the rest of him does. What was in his hand when he's cut short is slung on the bench.
// REDUCED MOTION: he stands still, and does the small ones only (CALM).
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { SquadMember, SQUAD } from '../squad.js';
import { Character } from '../character.js';
import { modelFor } from '../rig.js';
import { fetchModel, skinsAgain, SKINS_ON } from '../ragdoll.js';
import { EmotePlayer } from '../emotes.js';
import { anatomy } from '../anatomy.js';
import { holdsFile } from '../grips.js';
import { letGo as handsOf } from '../roomlight.js';
import { sfx } from '../audio.js';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import * as I from '../idles/kit.js';
import { ACTS, IDLE, STOP_AT } from './acts.js';
import { looks, thing, THINGS } from './props.js';

const { ramp, span, go, grab, carry, at, v3, wide, PALM, LOOSE, OPEN, POINT, CUP } = I, { onHead, onBody, mouth, dirW, pulse } = B;
const { sin, cos, abs, max, min, exp, PI } = Math, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, rnd = (a, b) => a + Math.random() * (b - a);
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), SIDES = [['L', 1], ['R', -1]];
const ROOM = { bounds: { x0: -50, x1: 50, y0: 0, y1: 6, z0: -50, z1: 50 }, blockers: [], tables: [], seats: [], spawns: [[0, 0, 0]], tommySpots: [new THREE.Vector2(0, 0)] };
const BENCH = { y: 0.55 * 1.68, z: -0.27 };      // (its top, and how far back a hand goes to it, for somebody 1.68 tall)

// ================================================================ STOOD THERE
// B, his body this frame, all of it numbers an act adds to: x, y, z where his hips are from where they'd be (to his left, up, forward); p., c., h.: his hips, chest and head turned: n nod (+ forward),
// y round (+ to his left), t tilt (+ to his right); fL, fR his feet: x, z along the floor, up, heel (+ up on his toes, - toes up), yaw (+ to his left)
const foot0 = (sx) => ({ x: 0, z: 0, up: 0, heel: 0, yaw: sx * 0.1 });
const body0 = () => ({ x: 0, y: 0, z: 0, pn: 0, py: 0, pt: 0, cn: 0, cy: 0, ct: 0, hn: 0, hy: 0, ht: 0, fL: foot0(1), fR: foot0(-1) });
const BK = ['x', 'y', 'z', 'pn', 'py', 'pt', 'cn', 'cy', 'ct', 'hn', 'hy', 'ht'], FK = ['x', 'z', 'up', 'heel', 'yaw'], EX = ['jaw', 'shut', 'brow', 'smile', 'sad', 'angry', 'surprise'], DG = ['thumb', 'index', 'middle', 'ring', 'pinky'];

// HIS VOICE (tick's loud: his clip's own loudness, as it's heard). k: is he talking, eased in and out; j: his jaw, which is quick; n: a nod on each loud bit, which isn't (two springs that don't bounce, one
// after the other); slow: how worked up he is
function voice(em, dt, loud) {
  const V = em.vo, l = clamp(+loud || 0, 0, 1), E = (r) => 1 - exp(-dt * r); V.on = l > 0.04 ? 0.45 : max(0, V.on - dt); V.k += ((V.on > 0 ? 1 : 0) - V.k) * E(V.on > 0 ? 7 : 4); V.j += (l - V.j) * E(l > V.j ? 26 : 17); V.slow += (l - V.slow) * E(2.2);
  V.n0 += (max(0, l - V.slow * 0.85) - V.n0) * E(9); V.n += (V.n0 - V.n) * E(9); V.t += dt * (0.4 + V.slow); if (V.k < 0.002 && !(V.on > 0)) V.k = V.j = V.n = V.n0 = 0;
}
// ...what it does to his head and chest, on top of whatever they're doing (less of it in the middle of something)
function spoken(em, b) { const V = em.vo; if (!(V.k > 0)) return; const a = V.k * (em.calm ? 0.35 : em.dur ? 0.5 : 1), s = V.t; b.hn += a * (0.42 * V.n - 0.03); b.hy += a * (0.045 * sin(s * 2.3) + 0.03 * sin(s * 3.9 + 1)); b.ht += a * (0.055 * sin(s * 1.7 + 0.6) + 0.03 * V.n); b.cn += a * 0.045 * V.n; b.cy += a * 0.03 * sin(s * 1.9); }
// ...and his hands, stood there with nothing in them: one of them (or both) comes up open, goes with what he's saying, and drops again
function talking(em, H, dt) {
  const V = em.vo, G = V.g; if (!em.calm && V.on > 0 && (V.wait -= dt) <= 0 && !G.k) { G.w = (G.w + 1 + Math.floor(Math.random() * 3)) % 4; G.k = 1e-4; G.t = 0; G.d = rnd(1.0, 1.9); } if (!G.k) return;
  G.t += dt; const down = G.t > G.d || !(V.on > 0) && G.t > 0.5; if (down && !G.down) G.down = G.t; const k = ramp(G.t, 0, 0.42) * (G.down ? 1 - ramp(G.t, G.down, G.down + 0.55) : 1); G.k = max(k, 1e-4); if (G.down && G.t > G.down + 0.55) { G.k = G.down = 0; V.wait = rnd(0.5, 1.8); return; }
  const u = V.n, O = { thumb: 0.02, index: 0.1, middle: 0.16, ring: 0.2, pinky: 0.22 }, side = (S, y, x, z) => { const sx = S === 'L' ? 1 : -1; go(em, H, S, k, at(em, sx * (x + 0.05 * u), y - 0.05 * u, z + 0.05 * u, v3()), PALM, [sx * (0.12 + 0.35 * u), 0.22 - 0.2 * u, 0.95], [sx * 0.62, -0.72 + 0.25 * u, 0.1], [sx * 0.8, -1, -0.15], O); };
  if (G.w === 0) side('R', 1.08, 0.27, 0.34); else if (G.w === 1) side('L', 1.07, 0.27, 0.34); else if (G.w === 2) { side('R', 1.05, 0.24, 0.36); side('L', 1.04, 0.25, 0.35); }
  else go(em, H, 'R', k, at(em, -0.25, 1.17 - 0.07 * u, 0.36 + 0.04 * u, v3()), PALM, [0.1, 0.5 - 0.5 * u, 0.85], [-0.75, 0.4, 0.3], [-0.85, -1, -0.05], { thumb: 0.42, index: 0.5, middle: 0.4, ring: 0.36, pinky: 0.34 });      // (finger and thumb together: a point made)
}

function stand(em, dt) {
  const S = em.st, b = body0(), q = em.calm ? 0 : 1; S.t += dt; if (em.vo.k > 0.3 && S.at) S.gl = 0;      // (talking: his eyes are on whoever he's talking to)
  // his weight: on one foot for a few seconds, then over to the other
  if ((S.left -= dt) < 0) { S.on = -S.on; S.left = rnd(4.5, 9); S.how = rnd(0.75, 1.1); } S.w += (S.on * S.how - S.w) * (1 - exp(-dt * 2.1)); S.ws += (S.w - S.ws) * (1 - exp(-dt * 4)); const w = S.ws * q, br = sin(S.t * 1.7) * q;
  b.x = 0.026 * w; b.y = -0.012 - 0.004 * w * w; b.pt = 0.042 * w; b.ct = -0.034 * w; b.ht = 0.02 * w + 0.015 * sin(S.t * 0.37) * q; b.py = 0.035 * w; b.cy = -0.02 * w; b.cn = 0.012 - 0.009 * br; b.hn = 0.006 * br; b.pn = -0.01;
  (w > 0 ? b.fR : b.fL).yaw *= 1 + 0.9 * abs(w);
  // where he's looking: at you (or wherever he's told), down at the car, and back. His eyes go with his head: he blinks as it turns
  if ((S.gl -= dt) < 0) { S.at = S.at ? 0 : 1; S.gl = S.at ? rnd(1.1, 2.4) : rnd(2.6, 5.5); S.off = [rnd(-0.12, 0.12), rnd(-0.03, 0.05)]; S.blink = 1; }
  if (em.vo.on > 0 && S.gl < 1) S.gl = 1; const to = angles(em, em.vo.k > 0.3 && em.isCar ? YOU : S.at && q ? (em.isCar ? YOU : CAR) : em.eye), k = 1 - exp(-dt * (S.at ? 3.4 : 4.6)); S.vy += (clamp(to[0] * 0.92, -1, 1) + (q ? S.off[0] : 0) - S.vy) * k; S.vn += (clamp(to[1] * 0.8, -0.3, 0.5) + (q ? S.off[1] : 0) - S.vn) * k; S.hy += (S.vy - S.hy) * (1 - exp(-dt * 9)); S.hn += (S.vn - S.hn) * (1 - exp(-dt * 9));
  b.hy += S.hy; b.hn += S.hn; b.cy += 0.24 * S.hy; b.py += 0.08 * S.hy; return b;
}
const CAR = v3(-0.55, 0.7, 1.9), YOU = v3(0.1, 1.5, 4);      // (the car, roughly: in front of him and to his right. In his own metres)
// which way a spot is from his eyes: round, and down
function angles(em, p) { const h = em.eyes, dx = p.x - h.x, dy = p.y - h.y, dz = p.z - h.z; return [Math.atan2(dx, max(0.05, dz)), -Math.atan2(dy, Math.hypot(dx, dz))]; }
// his head round to a spot, k of the way, his chest a bit of the way with it
function gaze(em, b, p, k, chest = 0.25) { if (!(k > 0)) return; const [y, n] = angles(em, p); b.hy = lerp(b.hy, clamp(y, -1.15, 1.15), k); b.hn = lerp(b.hn, clamp(n, -0.45, 0.75), k); b.cy = lerp(b.cy, clamp(y, -1.2, 1.2) * chest, k); }
const lean = (b, w, k = 1) => { b.x += (0.04 * w - b.x) * k; b.pt += (0.05 * w - b.pt) * k; b.ct += (-0.04 * w - b.ct) * k; };      // (his weight over onto one foot: + his left)
const crouch = (b, d) => { b.y -= d; b.z -= d * 0.35; b.pn += d * 1.1; b.cn += d * 0.7; };      // (his knees bent, d metres of it)

// his hips, chest and head as B has them: before his arms go anywhere
function set(em, b) { if (em.fresh) { em.fresh = false; spoken(em, b); } const r = em.c.rag, P = r.pose, k = em.kH; I.turn(P, 'pelvis', b.pn, b.py, b.pt); I.turn(P, 'chest', b.cn, b.cy, b.ct); I.turn(P, 'head', b.hn, b.hy, b.ht); r.swayX = b.x * k; r.shiftZ = b.z * k; r.bob = b.y * k - 0.02; em.b = b; }
// both arms at his sides, hanging from wherever his shoulders are: what every act starts from
function hang(em) {
  const H = { hand: {}, along: {}, back: {} }, w = em.st.ws, s = em.st.t; for (const [S, sx] of SIDES) { const l = 0.02 * w * sx, o = em.calm ? 0 : 0.012 * sin(s * 0.9 + sx);
    em.standArms(S, sx, [0.21 + l, -1, 0.035 + o], [0.1 + l * 0.6, -1, 0.17 + o]); H.hand[S] = LOOSE; H.along[S] = [-sx * 0.02, -1, 0.2]; H.back[S] = [sx, 0.02, 0.3]; } return H;
}
const face = (em, f) => { em.F = f; };
// something of his picked up off the bench behind him with one hand at the start and put back at the end (D: how long it all is), a look over his shoulder at it: how much of it there is
const off = (t, D, a = 0.34) => span(t, a, a + 0.1, D - 0.46, D - 0.36);
function reachBack(em, b, S, t, D) { const sx = S === 'L' ? 1 : -1, k = max(span(t, 0, 0.32, 0.46, 0.85), span(t, D - 0.85, D - 0.46, D - 0.34, D)); b.cy += sx * -0.34 * k; b.py += sx * -0.1 * k; b.hy = lerp(b.hy, sx * -0.0 + sx * 0.95, 0.85 * k); b.hn = lerp(b.hn, 0.42, 0.85 * k); b.x += sx * 0.018 * k; return k; }
function bench(em, H, S, t, D, curl = CUP) { const sx = S === 'L' ? 1 : -1; go(em, H, S, max(span(t, 0.02, 0.34, 0.42, 0.74), span(t, D - 0.8, D - 0.44, D - 0.36, D - 0.04)), at(em, sx * 0.24, BENCH.y + 0.06, BENCH.z, v3()), PALM, [sx * 0.1, -0.35, -0.9], [sx * 0.75, 0.6, -0.1], [sx * 0.75, 0.25, -0.75], curl);
  go(em, H, S, span(t, 0.43, 0.9, D - 0.92, D - 0.45), at(em, sx * (I.wide(em) + 0.17), 1.04, 0.12, v3()), PALM, [0, -0.2, 0.98], [sx, 0.1, 0.05], [sx * 0.8, -0.4, -0.8], curl); }
// (once he has it: how far into his own business with it that hand is)
const mine = (t, D, a = 0.56, z = 0.62) => span(t, a, a + 0.62, D - z - 0.6, D - z);

// a finger of his (d: 1 first .. 4 little, 0 thumb), f of the way from its knuckle to its tip, in the hand's own frame (js/idles/kit.js): straight, as a hand held flat has them
function finger(em, S, d, f) {
  const r = em.c.rag, D = r.digits && r.digits['lArm' + S], N = anatomy(r).hands[S]; if (!D) return [0, 0, -0.12]; const j = D.piv.slice(d * 3, d * 3 + 3), n = ['thumb', 'index', 'middle', 'ring', 'little'][d], e = (d ? D.h.fingers[n] : D.h.thumb).tip, tip = v3(...e), P = [...j, tip], u = f * 3, i = min(2, Math.floor(u)), p = P[i].clone().lerp(P[i + 1], u - i).sub(N.wrist);
  const z = N.along.clone().negate(), y = N.palm.clone().negate(), x = v3().crossVectors(y, z), u1 = em.kH * 1.02; return [p.dot(x) / u1, p.dot(y) / u1, p.dot(z) / u1];
}
// a spot in a hand's own frame, where it is once the hand's point `on` is at pt, turned al, bk
function inHand(em, pt, on, al, bk, p, out = v3()) { const q = B.handQ(em, al, bk, new THREE.Quaternion()), s = em.kH * 1.02; return out.set(p[0] - on[0], p[1] - on[1], p[2] - on[2]).multiplyScalar(s).applyQuaternion(q).add(pt); }
const noise = (em, t, when, key, name, vol = 0.5) => em.at(t, when, key, () => { if (!em.quiet) sfx(name, null, vol * 0.5); });

// ================================================================ WHAT HE GETS UP TO
// each: how long it takes (secs), and what he's doing t seconds in: his body first (b, then set), then his arms and what's in them; the hands' shapes and turns handed back
const MOVES = {
  // ---------------------------------------------------------------- hanging about
  // a brew: off the bench, blown on, a proper sip, and the breath after it
  tea: [5.8, (em, t, b, D) => {
    const m = em.thing('mug', off(t, D)), out = mine(t, D), near = span(t, 1.05, 1.5, 2.95, 3.35), sip = span(t, 1.75, 2.15, 2.75, 3.1), a = sip * (0.25 + 0.42 * ramp(t, 2.1, 2.6)), ah = span(t, 3.15, 3.6, 4.1, 4.6), up = span(t, 4.15, 4.4, 4.65, 5.0), blow = span(t, 1.3, 1.42, 1.62, 1.74);
    reachBack(em, b, 'R', t, D); lean(b, 1, out); b.cn += 0.05 * near - 0.05 * sip - 0.075 * ah; b.hn = lerp(b.hn, 0.3, near * (1 - sip)); b.hn = lerp(b.hn, 0.02, sip); b.hn = lerp(b.hn, -0.2, ah); b.hy *= 1 - 0.8 * max(near, ah); b.hn += 0.1 * pulse(t, 4.5, 0.12); b.ht += 0.06 * ah; b.y -= 0.005 * ah;
    em.shutUp = max(near * 0.6, sip); set(em, b); const H = hang(em); bench(em, H, 'R', t, D); const h = grab(em, H, 'R', m, 'mug', 'dd_mug');
    carry(em, H, 'R', out, h, { to: at(em, -0.13, 1.15 + 0.07 * up, 0.33 + 0.04 * up, v3()), dir: [0, 1, 0], bk: [-0.8, 0.1, 0.5], pole: [-0.75, -1, -0.1] });
    carry(em, H, 'R', near, h, { to: at(em, -0.055, 1.32, 0.27, v3()), dir: [0, 1, 0], bk: [-0.75, 0.1, 0.55], pole: [-0.8, -1, 0] });
    if (sip > 0) { const s = em.kH, to = mouth(em, -0.006, 0.004, v3()).add(dirW(em, 0, sin(a) * 0.04 * s, cos(a) * 0.04 * s, v3())); carry(em, H, 'R', sip, h, { p: [0, 0.047, 0], to: I.settle(em, m, [0, 0.047, 0], to, sip, 'dr'), dir: [0, cos(a), -sin(a)], bk: [-0.8, 0, 0.5], pole: [-0.9, -0.75, 0.1] }); }
    noise(em, t, 2.3, 'sip', 'dd_sip', 0.5); noise(em, t, 3.3, 'ah', 'dd_ahh', 0.5); noise(em, t, 0.4, 'c', 'dd_mug', 0.35); noise(em, t, D - 0.42, 'd', 'dd_mug', 0.6);
    face(em, { shut: 0.35 * near + 0.5 * sip + 0.95 * span(t, 3.2, 3.45, 3.95, 4.2), jaw: 0.12 * blow + 0.14 * sip + 0.5 * span(t, 3.3, 3.45, 3.7, 4.0), surprise: 0.35 * blow, brow: 0.3 * ah, smile: 0.65 * span(t, 3.4, 3.8, 5.0, 5.5) }); return H;
  }],
  // the big spanner: slung round like a guitar, one proper windmill of a chord with his head back, and it's put away as if nobody saw
  guitar: [5.7, (em, t, b, D) => {
    const g = em.thing('spanner', off(t, D)), out = mine(t, D), wind = span(t, 1.3, 1.9, 1.94, 2.34), hit = ramp(t, 2.02, 2.34), ring = hit * (1 - ramp(t, 3.7, 4.2)), shake = ring * sin((t - 2.26) * 26) * exp(-max(0, t - 2.26) * 1.5), cool = span(t, 3.7, 3.95, 4.4, 4.7);
    reachBack(em, b, 'L', t, D); lean(b, -1, out * (1 - 0.6 * ring)); b.hy = lerp(b.hy, 0.55, out * (1 - ring) * (1 - cool)); b.hn = lerp(b.hn, 0.3, out * (1 - ring) * (1 - cool));
    b.cn += -0.07 * wind - 0.2 * ring; b.pn += -0.04 * ring; b.z += 0.05 * ring; b.y -= 0.03 * ring; b.hn = lerp(b.hn, -0.62, ring * (1 - cool)); b.hy = lerp(b.hy, 0.12, ring); b.ct += 0.08 * out + 0.05 * shake; b.cy += -0.16 * wind + 0.12 * ring; b.hn += 0.14 * (pulse(t, 4.05, 0.13) + pulse(t, 4.4, 0.13)); b.fL.x += 0.05 * out; b.fL.z += 0.03 * out;
    const st = span(t, 1.0, 1.12, 1.18, 1.3); b.fL.up += 0.03 * st; b.fL.heel += 0.25 * st + 0.02 * ring;
    set(em, b); const H = hang(em); bench(em, H, 'L', t, D); const h = grab(em, H, 'L', g, 'dd_neck', 'dd_neck');
    const neck = [0.9, 0.36 + 0.12 * ring + 0.015 * shake, 0.16], P = at(em, 0.3 + 0.008 * shake, 1.17 + 0.06 * ring, 0.3, v3());
    carry(em, H, 'L', out, h, { p: [0, 0.15, 0], to: P, ax: [0, 1, 0], dir: neck, bk: [0.2, -0.85, -0.1], pole: [0.65, -1, -0.25] });
    // (his other hand: a plectrum's worth of finger and thumb. Up over his shoulder, down across the strings, and out past his hip)
    const n = v3(...neck).normalize(), on = P.clone().addScaledVector(n, -0.33 * em.kH), y = 0.05 - 0.17 * hit * (1 - 0.4 * ramp(t, 2.45, 2.95)), k = span(t, 0.85, 1.3, D - 1.35, D - 0.75);
    go(em, H, 'R', k, on.clone().add(dirW(em, -0.02, y * em.kH, 0.06 * em.kH, v3())), [0.012, -0.03, -0.12], [0.62, -0.5 - 0.35 * hit * ring, 0.45], [-0.35, 0.5, 0.85], [-0.95, -0.35, -0.25], PLEC);
    go(em, H, 'R', wind, at(em, -0.36, 1.66, 0.16, v3()), [0.012, -0.03, -0.12], [0.35, 0.85, 0.1], [-0.6, 0.2, -0.75], [-1, -0.1, -0.1], PLEC);
    noise(em, t, 2.2, 'strum', 'dd_strum', 0.75); noise(em, t, 0.42, 'c', 'dd_spanner', 0.3); noise(em, t, D - 0.42, 'd', 'dd_spanner', 0.45);
    face(em, { shut: 0.95 * ring * (1 - cool), jaw: 1.1 * ring * (1 - cool), brow: 0.6 * ring - 0.3 * wind, angry: 0.35 * wind, smile: 0.5 * cool + 0.25 * out }); return H;
  }],
  // the oily rag out of his back pocket: wiped down each finger of his other hand in turn, from the knuckle off the end, a look at the hand, near enough, and it's tucked away
  rag: [6.2, (em, t, b, D) => {
    const g = em.thing('rag', off(t, D, 0.38)), out = mine(t, D, 0.55, 0.66), p0 = 1.15, EACH = 0.62, u = (t - p0) / EACH, i = clamp(Math.floor(u), 0, 4), f = clamp(u - i, 0, 1), wipe = ramp(t, 0.95, 1.2) * (1 - ramp(t, p0 + EACH * 5, p0 + EACH * 5 + 0.32)), see = span(t, 4.25, 4.45, 4.75, 5.05), held = span(t, 0.6, 1.1, D - 1.4, D - 0.75);
    lean(b, 1, out); b.hn = lerp(b.hn, 0.5, held); b.hy = lerp(b.hy, -0.1 + 0.05 * sin(u * 2), held); b.cn += 0.045 * held; b.ht += 0.05 * see; b.hn += -0.08 * see; b.cy += -0.04 * wipe * sin(f * PI);
    const fin = [2, 1, 3, 4, 0][i], turnOver = see * 0.9, H0 = [[0.86, 0.12, 0.46], [0.05 + 0.1 * turnOver, -0.72 + 1.3 * turnOver, 0.66]], Hp = at(em, -0.13, 1.12 + 0.012 * sin(t * 2.1), 0.33, v3());
    set(em, b); const H = hang(em); go(em, H, 'R', held, Hp, PALM, ...H0, [-0.9, -0.95, 0.05], { thumb: i === 4 && wipe > 0.5 ? 0 : 0.1, index: fin === 1 ? 0.02 : 0.16, middle: fin === 2 ? 0.02 : 0.18, ring: fin === 3 ? 0.02 : 0.2, pinky: fin === 4 ? 0.04 : 0.24 });
    I.fetch(em, H, 'L', t, D, I.PINCH); const h = grab(em, H, 'L', g, 'dd_ragpinch', 'dd_ragpinch');
    // (down it with the cloth round it, off the end, and a hop back to the next one's knuckle)
    const dn = ramp(f, 0.12, 0.74), hop = f > 0.74 ? ramp(f, 0.74, 1) : 0, n = min(4, i + 1), fn = [2, 1, 3, 4, 0][n], A = inHand(em, Hp, PALM, ...H0, finger(em, 'R', fin, lerp(0.3, 1.12, dn))), C = inHand(em, Hp, PALM, ...H0, finger(em, 'R', fn, 0.3)); if (hop > 0) A.lerp(C, hop).y += 0.05 * sin(hop * PI) * em.kH;
    const R = at(em, 0.17, 1.17, 0.34, v3()).lerp(A, wipe);
    carry(em, H, 'L', out, h, { p: [0, -0.02, 0], to: R, dir: [0.2 * wipe, 1, -0.1], bk: [0.55, 0.1, 0.75], pole: [0.95, -0.7, -0.1] });
    for (let j = 0; j < 5; j++) noise(em, t, p0 + EACH * j + 0.08, 'w' + j, 'dd_rag', 0.35);
    face(em, { shut: 0.34 * held * (1 - see), brow: -0.12 * wipe + 0.4 * see, smile: 0.45 * see, jaw: 0.05 * wipe }); return H;
  }],
  // hands behind his back, leant in, chin up to a microphone that isn't there, a bit of a swagger from foot to foot; the last long note, a look down his nose at you, and he's just a man in a garage
  liam: [5.9, (em, t, b, D) => {
    const on = span(t, 0.05, 0.7, D - 0.7, D - 0.05), sw = sin(t * 2.1) * on, a = max(span(t, 1.0, 1.15, 1.9, 2.15), span(t, 2.4, 2.55, 3.9, 4.25)), long = span(t, 2.75, 3.0, 3.8, 4.1), look = span(t, 4.3, 4.6, 4.95, 5.3);
    b.fL.x += 0.035 * on; b.fR.x -= 0.035 * on; b.fL.yaw += 0.16 * on; b.fR.yaw -= 0.16 * on; const s1 = span(t, 0.12, 0.2, 0.24, 0.34), s2 = span(t, 0.3, 0.38, 0.42, 0.52); b.fL.up += 0.02 * (s1 + span(t, D - 0.55, D - 0.48, D - 0.44, D - 0.34)); b.fR.up += 0.02 * (s2 + span(t, D - 0.36, D - 0.3, D - 0.26, D - 0.16));
    b.x += 0.022 * sw; b.y -= 0.028 * on; b.z -= 0.035 * on; b.pn += 0.1 * on; b.cn += 0.17 * on + 0.03 * long; b.ct += 0.035 * sw; b.cy += 0.05 * sw; b.hy = lerp(b.hy, 0.05 * sw + 0.1, on * (1 - look)); b.hn = lerp(b.hn, -0.33 - 0.1 * a - 0.07 * long, on * (1 - look * 0.65)); b.ht += -0.1 * on - 0.03 * sw + 0.12 * look; b.hn += 0.03 * long * sin(t * 24);
    set(em, b); const H = hang(em); for (const [S, sx] of SIDES) { go(em, H, S, on, onBody(em, 'pelvis', sx * 0.135, 0.09, -0.215, v3()), PALM, [-sx * 0.85, -0.5, -0.1], [sx * 0.25, 0.1, -1], [sx, -0.1, -0.75], CUP);
      go(em, H, S, ramp(t, 0.35, 0.8) * (1 - ramp(t, D - 0.8, D - 0.35)), onBody(em, 'pelvis', sx * 0.03, sx > 0 ? 0.06 : 0.035, sx > 0 ? -0.2 : -0.24, v3()), [0, -0.01, -0.08], [-sx * 0.86, -0.5, 0], [-sx * 0.1, 0.05, -1], [sx, -0.2, -0.7], sx > 0 ? { thumb: 0.5, index: 0.5, middle: 0.5, ring: 0.5, pinky: 0.5 } : CUP); }
    face(em, { shut: 0.42 * on * (1 - look) + 0.3 * long, jaw: a * (0.35 + 0.4 * abs(sin(t * 5.4)) * (1 - long)) + 0.35 * long, brow: 0.35 * long - 0.2 * on + 0.5 * look, angry: 0.2 * on * (1 - look), smile: 0.4 * look }); return H;
  }],
  // the job sheet and a pen: read down it, a long look at the car, back to the sheet, and that one's ticked
  clipboard: [6.4, (em, t, b, D) => {
    const g = em.thing('board', off(t, D)), n = em.thing('pen', span(t, 0.5, 0.6, D - 0.5, D - 0.4)), out = mine(t, D), pen = span(t, 0.62, 1.15, D - 1.2, D - 0.66), car = span(t, 2.15, 2.45, 3.45, 3.75), tick = span(t, 3.85, 4.1, 4.62, 4.85), read = out * (1 - car), nod = pulse(t, 5.0, 0.13);
    reachBack(em, b, 'L', t, D); b.cy -= 0.12 * span(t, 0.4, 0.6, 0.7, 1.0); lean(b, -1, out); b.hn = lerp(b.hn, 0.44 + 0.06 * sin(t * 1.4), read); b.hy = lerp(b.hy, 0.12 + 0.07 * sin(t * 4.2) * (1 - tick), read); gaze(em, b, em.isCar ? em.eye : CAR, car, 0.2); b.ht += 0.09 * car - 0.04 * read; b.hn += 0.12 * nod; b.cn += 0.03 * read; b.hn += 0.06 * pulse(t, 3.2, 0.14);
    set(em, b); const H = hang(em); bench(em, H, 'L', t, D); { const tt = clamp(t - 0.08, 0, D); go(em, H, 'R', max(span(tt, 0.05, 0.38, 0.5, 0.85), span(t, D - 0.8, D - 0.45, D - 0.38, D - 0.04)), at(em, -0.26, 0.95, -0.12, v3()), PALM, [0.1, -0.7, -0.6], [-0.9, 0.2, -0.2], [-0.8, 0.1, -0.8], I.PINCH); }
    const h = grab(em, H, 'L', g, 'dd_board', 'dd_board'), y = v3(-0.08, 0.7, 0.7).normalize(), z = v3(-0.12, 0.72, -0.68), x = v3().crossVectors(y, z).normalize(); z.crossVectors(x, y); const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), low = car * 0.05, C = at(em, 0.05, 1.14 - low, 0.36, v3());
    carry(em, H, 'L', out, h, { p: [0, 0.03, 0], to: C, q: Q, pole: [0.75, -1, -0.15] });
    const hp = grab(em, H, 'R', n, 'dd_pen', 'dd_pen'), on = (px, py, up) => v3(px, py - 0.03, 0.004 + up).multiplyScalar(em.kH).applyQuaternion(Q).add(C), k1 = ramp(t, 4.12, 4.24), k2 = ramp(t, 4.26, 4.46), T0 = on(lerp(lerp(-0.082, -0.075, k1), -0.055, k2), lerp(lerp(0.052, 0.04, k1), 0.066, k2), 0.03 * (1 - span(t, 4.02, 4.12, 4.46, 4.6)));
    carry(em, H, 'R', pen, hp, { to: at(em, -0.2, 1.13, 0.31, v3()), ax: [0, 0, 1], dir: [-0.35, 0.8, -0.35], bk: [-0.8, 0.1, 0.4], pole: [-0.8, -1, 0] });
    carry(em, H, 'R', tick, hp, { p: [0, 0, -0.0405], to: I.settle(em, n, [0, 0, -0.0405], T0, tick, 'nib'), ax: [0, 0, 1], dir: [-0.45, 0.7, -0.45], bk: [-0.75, -0.1, 0.6], pole: [-0.95, -0.8, 0.05] });
    noise(em, t, 4.12, 'tk', 'dd_tick', 0.55); noise(em, t, 0.42, 'c', 'dd_board', 0.35); noise(em, t, D - 0.42, 'd', 'dd_board', 0.5);
    face(em, { shut: 0.3 * read + 0.12 * car, brow: -0.25 * read * (1 - tick) + 0.45 * car, smile: 0.55 * span(t, 4.5, 4.75, 5.5, 5.9), jaw: 0.08 * car }); return H;
  }],
  // a stretch, and the dodgy one goes: he stops dead, looks down at it, up again, and carries on as if nobody heard
  knee: [5.2, (em, t, b, D) => {
    const dip = span(t, 0.3, 1.02, 3.35, 3.95), set1 = span(t, 0.05, 0.4, 1.04, 1.2), froze = span(t, 1.03, 1.27, 3.2, 3.7), jolt = t > 1.04 ? exp(-(t - 1.04) * 9) * sin((t - 1.04) * 46) : 0, down = span(t, 1.75, 2.1, 2.75, 3.1), away = span(t, 3.55, 3.85, 4.5, 4.85), calm = ramp(t, 3.3, 3.8);
    lean(b, 0.4, dip); crouch(b, 0.13 * dip + 0.006 * jolt); b.fL.x += 0.02 * dip; b.fR.x -= 0.02 * dip; b.fR.yaw -= 0.12 * dip; b.cn += 0.02 * dip - 0.05 * froze + 0.12 * down; b.cy -= 0.08 * down; b.hn = lerp(b.hn, -0.06, dip * (1 - down)); b.hy = lerp(b.hy, 0, froze * (1 - down)); b.hn = lerp(b.hn, 0.72, down); b.hy = lerp(b.hy, -0.24, down);
    b.hy = lerp(b.hy, 0.62, away); b.hn = lerp(b.hn, -0.14, away); b.ht += 0.06 * away; b.ht += 0.03 * jolt; const eyes = span(t, 1.2, 1.3, 1.5, 1.7); b.hy += 0.02 * eyes * sin(t * 30);
    set(em, b); const H = hang(em); hips(em, H, set1);      // (hands on his hips for it; it clicks: they're out at his sides, every finger of them)
    for (const [S, sx] of SIDES) go(em, H, S, froze * (1 - 0.35 * down * (sx > 0 ? 1 : 0)), at(em, sx * 0.43, 1.0 + 0.015 * jolt, 0.2, v3()), PALM, [sx * 0.75, 0.05, 0.6], [sx * 0.1, 1, -0.05], [sx * 0.7, -0.35, -0.8], { thumb: -0.1, index: -0.05, middle: 0, ring: 0, pinky: -0.05 });
    go(em, H, 'R', span(t, 3.75, 4.05, 4.5, 4.95), onBody(em, 'pelvis', -0.17, 0.0, 0.09, v3()), PALM, [0.15, -0.95, 0.3], [-0.75, 0.1, 0.6], [-1, 0.2, -0.5], OPEN);
    noise(em, t, 1.04, 'click', 'dd_knee', 0.9);
    face(em, { surprise: 0.95 * span(t, 1.05, 1.12, 1.9, 2.3), brow: 0.6 * froze * (1 - calm) - 0.1 * set1, jaw: 0.1 * set1 + 0.12 * span(t, 1.06, 1.12, 1.7, 2.1) + 0.3 * away, shut: 0.2 * down, smile: 0.0, sad: 0.4 * down }); if (away > 0) { em.F.jaw = 0.16 * away; em.F.surprise = max(em.F.surprise, 0.4 * away); } return H;      // (whistling)
  }],
  // a soap bubble off the car wash, wandering past: his head goes with it, a finger comes up slowly, and it's gone. Pleased with that
  bubble: [5.6, (em, t, b, D) => {
    const POP = 3.42, u = ramp(t, 0, POP) * 0.25 + 0.75 * clamp(t / POP, 0, 1), P = at(em, 0.86 - 1.0 * u + 0.03 * sin(t * 2.3), 1.06 + 0.42 * Math.sqrt(u) + 0.028 * sin(t * 2.9), 0.5 - 0.03 * u, v3()), g = em.thing('bubble', t < POP ? ramp(t, 0.05, 0.4) : 0), d = em.thing('drops', t >= POP && t < POP + 0.42 ? 1 : 0); g.position.copy(P); g.rotation.set(0, sin(t) * 0.4, 0.2 * sin(t * 1.7)); g.scale.multiply(_u.set(1 + 0.05 * sin(t * 7), 1 - 0.05 * sin(t * 7), 1));
    if (d.visible) { const w = t - POP; d.position.copy(at(em, 0.86 - 1.0 + 0.03 * sin(POP * 2.3), 1.48 + 0.028 * sin(POP * 2.9), 0.47, v3())).y -= 1.9 * w * w; d.scale.setScalar(em.kH * (1 + 3.4 * Math.sqrt(w))); d.userData.in.scale.setScalar(1); d.rotation.y = w; }
    const see = span(t, 0.25, 0.7, POP + 0.05, POP + 0.5), up = span(t, 1.9, 2.75, POP + 0.35, POP + 1.05), jab = span(t, POP - 0.17, POP, POP + 0.12, POP + 0.4), ha = span(t, POP + 0.04, POP + 0.2, D - 0.7, D - 0.2);
    gaze(em, b, P, see, 0.3); lean(b, lerp(1, -1, ramp(t, 0.4, 2.6)), see); b.cn += 0.05 * up * (1 - ha) + 0.03 * jab; b.hn += -0.03 * up + 0.1 * pulse(t, POP + 0.05, 0.1) + 0.1 * pulse(t, POP + 0.75, 0.15); b.ht += 0.08 * see * (1 - 2 * u) + 0.06 * ha;
    set(em, b); const H = hang(em), F = P.clone().add(_u.set(-0.035, -0.035, -0.055 * (1 - jab) - 0.035).multiplyScalar(em.kH).add(_v.set(0, 0, 0.01)));      // (the tip of his finger, a hair's breadth off it, then on it)
    if (t >= POP) F.copy(at(em, 0.86 - 1.0 + 0.03 * sin(POP * 2.3) - 0.03, 1.45 + 0.028 * sin(POP * 2.9), 0.46 - 0.05 * (1 - jab), v3()));
    go(em, H, 'R', up, F, I.INDEX('R'), [0.3, 0.62, 0.72], [-0.35, 0.72, -0.6], [-0.75, -1, -0.05], POINT);
    noise(em, t, POP, 'pop', 'dd_pop', 0.7);
    face(em, { brow: 0.5 * see + 0.5 * pulse(t, POP + 0.04, 0.12), jaw: 0.1 * up * (1 - ha), shut: 0.6 * pulse(t, POP + 0.05, 0.08), smile: 0.2 * see + 0.7 * ha, surprise: 0.3 * up * (1 - ha) }); return H;
  }],
  // back onto the bench, hands on its edge, one foot over the other, and a nod along to whatever's going round his head
  lean: [7.6, (em, t, b, D) => {
    const back = span(t, 0.1, 0.85, D - 1.0, D - 0.3), hold = span(t, 0.2, 0.8, D - 1.15, D - 0.55), x = span(t, 0.95, 1.5, D - 1.6, D - 1.1), fwd = span(t, 0.35, 0.7, D - 0.6, D - 0.25), tune = span(t, 2.0, 2.4, D - 2.2, D - 1.7), be = sin((t - 2.0) * 6.2);
    b.x += (0.045 * x - b.x) * back; b.pt *= 1 - back; b.ct *= 1 - back; b.z += -0.205 * back; b.y += -0.055 * back; b.pn += -0.16 * back; b.cn += 0.12 * back; b.hn += 0.02 * back + 0.05 * tune * be; b.ht += 0.06 * back + 0.03 * tune * sin((t - 2) * 3.1); b.cy += 0.03 * tune * be;
    // (a step out in front with the left one, the right one over it, resting on its toe)
    b.fL.z += 0.1 * fwd; b.fL.up += 0.03 * sin(PI * clamp((t - 0.35) / 0.35, 0, 1)) + 0.03 * sin(PI * clamp((t - (D - 0.6)) / 0.35, 0, 1)); b.fL.yaw *= 1 - 0.6 * back;
    b.fR.x += 0.35 * x; b.fR.z += 0.074 * x + 0.07 * sin(PI * x); b.fR.up += 0.085 * sin(PI * clamp((t - 0.95) / 0.55, 0, 1)) + 0.085 * sin(PI * clamp((t - (D - 1.6)) / 0.5, 0, 1)); b.fR.heel += 0.85 * x + 0.05 * x * tune * be; b.fR.yaw += 0.2 * x;
    set(em, b); const H = hang(em); for (const [S, sx] of SIDES) go(em, H, S, hold, at(em, sx * 0.295, 0.935, -0.335, v3()), PALM, [sx * 0.3, -0.12, 0.95], [sx * 0.12, 1, 0.12], [sx * 0.7, 0.2, -0.9], { thumb: 0.1, index: 0.42, middle: 0.46, ring: 0.48, pinky: 0.5 });
    go(em, H, 'R', tune * 0.0, at(em, 0, 1, 0.3, v3()), PALM, [0, 0, 1], [0, 1, 0], [-1, -1, 0], null); noise(em, t, 0.62, 'b', 'dd_bench', 0.4);
    face(em, { smile: 0.32 * back, brow: 0.2 * tune * be, shut: 0.35 * tune, jaw: 0.1 * tune * max(0, be) }); return H;
  }],
  // ---------------------------------------------------------------- people
  // a nod and a lifted hand
  hello: [2.3, (em, t, b, D) => {
    const up = span(t, 0.06, 0.56, 1.5, 2.15), w = sin((t - 0.55) * 9.5) * span(t, 0.5, 0.65, 1.25, 1.5); gaze(em, b, em.eye, span(t, 0, 0.22, D - 0.4, D), 0.2);
    lean(b, 1, up); b.hn += -0.09 * span(t, 0.05, 0.25, 0.45, 0.62) + 0.17 * pulse(t, 0.82, 0.15) - 0.03 * pulse(t, 1.12, 0.14); b.ht += 0.07 * up; b.cn -= 0.03 * up;
    set(em, b); const H = hang(em); go(em, H, 'R', up, at(em, -0.33 + 0.012 * w, 1.33, 0.2, v3()), PALM, [-0.12 + 0.2 * w, 1, 0.12], [0.25, 0.1, -1], [-0.7, -1, -0.15], { thumb: 0, index: 0.05, middle: 0.07, ring: 0.1, pinky: 0.12 });
    face(em, { smile: 0.75 * up, brow: 0.55 * span(t, 0.08, 0.25, 0.8, 1.2), jaw: 0.12 * span(t, 0.5, 0.65, 0.9, 1.1), shut: 0 }); return H;
  }],
  // arms wide: it's only you!
  helloBig: [2.9, (em, t, b, D) => {
    const dip = span(t, 0.0, 0.28, 0.3, 0.52), up = span(t, 0.2, 0.7, 1.75, 2.6), sh = sin((t - 0.6) * 9) * span(t, 0.55, 0.7, 1.2, 1.55), top = span(t, 0.3, 0.55, 0.75, 1.1);
    gaze(em, b, em.eye, span(t, 0, 0.18, D - 0.4, D), 0.4); crouch(b, 0.045 * dip); b.y += 0.008 * top; b.fL.heel += 0.12 * top; b.fR.heel += 0.12 * top; b.cn += 0.07 * dip - 0.15 * up; b.pn -= 0.03 * up; b.z += 0.03 * up; b.hn += 0.12 * dip - 0.12 * up; b.ct += 0.025 * sh; b.ht += 0.07 * up; b.x += 0.012 * sh;
    set(em, b); const H = hang(em); I.both(em, H, dip * 0.7, [0.2, 1.05, 0.26], PALM, [-0.5, -0.5, 0.7], [0.5, 0.3, 0.8], [0.9, -0.6, -0.3], CUP);
    for (const [S, sx] of SIDES) go(em, H, S, up, at(em, sx * 0.6, 1.36 + 0.02 * sh * sx, 0.24, v3()), PALM, [sx * 0.72, 0.62, 0.22], [sx * 0.15, -0.35, -0.95], [sx * 0.45, -1, -0.35], { thumb: -0.1, index: 0.02, middle: 0.05, ring: 0.06, pinky: 0.02 });
    face(em, { smile: 1.0 * up, brow: 0.8 * span(t, 0.1, 0.3, 1.2, 1.7), jaw: 0.5 * span(t, 0.25, 0.45, 1.0, 1.4), shut: 0.15 * up }); return H;
  }],
  // hang on: it's him. A look at him, down at his own clothes (the front of his shirt held out to be sure), up again, and a finger from the one of them to the other
  himself: [4.5, (em, t, b, D) => {
    const jolt = span(t, 0.06, 0.2, 0.5, 0.8), dn = span(t, 0.62, 0.95, 1.6, 1.85), again = span(t, 1.7, 1.86, D - 0.4, D), pl = span(t, 0.6, 1.0, 1.62, 2.0), pt = span(t, 1.72, 2.14, 3.75, 4.35), you = span(t, 2.16, 2.5, 2.62, 2.96) + span(t, 3.02, 3.36, 3.5, 3.84), ha = span(t, 2.3, 2.7, D - 0.5, D - 0.05);
    gaze(em, b, em.eye, max(span(t, 0, 0.12, 0.62, 0.95), again), 0.15); b.z -= 0.035 * jolt; b.cn -= 0.07 * jolt; b.hn += -0.05 * jolt; b.fR.z -= 0; b.hn = lerp(b.hn, 0.62, dn); b.hy = lerp(b.hy, 0.04, dn); b.cn += 0.05 * dn; b.cn += 0.05 * you; b.z += 0.02 * you; b.ht += 0.13 * again * (1 - ha) - 0.04 * ha; b.hn += 0.07 * ha * abs(sin((t - 2.4) * 5)); lean(b, -0.8, again);
    set(em, b); const H = hang(em); for (const [S, sx] of SIDES) go(em, H, S, pl, I.front(em, sx * 0.095, 0.27, 0.045 + 0.05 * span(t, 0.95, 1.15, 1.45, 1.6), v3()), [0, -0.03, -0.115], [-sx * 0.85, 0.02, -0.42], [sx * 0.3, 0.3, 0.9], [sx * 0.95, -0.7, -0.1], I.PINCH);
    const me = onBody(em, 'chest', -0.04, 0.09, 0.16, v3()); go(em, H, 'R', pt, me, I.INDEX('R'), [0.62, 0.05, -0.78], [-0.5, 0.75, 0.25], [-0.95, -0.35, 0.35], POINT);
    go(em, H, 'R', you, at(em, -0.13, 1.3, 0.5, v3()), I.INDEX('R'), [0.05, 0.08, 1], [-0.35, 0.93, 0], [-0.85, -0.8, -0.1], POINT);
    face(em, { surprise: 0.85 * jolt + 0.3 * span(t, 1.8, 1.95, 2.2, 2.5), brow: 0.6 * max(jolt, span(t, 1.75, 1.95, 2.4, 2.8)) - 0.2 * dn, jaw: 0.2 * jolt + 0.35 * ha * abs(sin(t * 7)), smile: 0.95 * ha, shut: 0.15 * dn }); return H;
  }],
  // two fingers off his eyebrow
  bye: [2.1, (em, t, b, D) => {
    const up = span(t, 0.03, 0.5, 0.8, 1.05), out = span(t, 0.7, 1.02, 1.4, 1.98), wink = span(t, 0.78, 0.88, 1.12, 1.28); gaze(em, b, em.eye, span(t, 0, 0.2, D - 0.4, D), 0.2); lean(b, 1, span(t, 0.1, 0.5, 1.5, 2)); b.hn += 0.1 * up - 0.11 * span(t, 0.74, 0.9, 1.0, 1.3); b.ht += 0.1 * up + 0.04 * out; b.cn += 0.02 * up - 0.03 * out;
    const TWO = { thumb: 0.75, index: 0.02, middle: 0.02, ring: 0.92, pinky: 0.95 }; set(em, b); const H = hang(em); go(em, H, 'R', max(up, out), onHead(em, -0.085, 0.075, 0.1, v3()), [0, -0.012, -0.165], [0.72, 0.6, -0.1], [-0.55, 0.72, 0.1], [-1, -0.75, 0.1], TWO);
    go(em, H, 'R', out, at(em, -0.29, 1.6, 0.44, v3()), [0, -0.012, -0.165], [-0.22, 0.86, 0.42], [-0.1, 0.42, -0.9], [-0.85, -1, 0.05], TWO);      // (his palm to you: it's a salute, not the other thing)
    face(em, { smile: 0.75 * max(up, out), brow: 0.3 * up, shut: 0.45 * wink, jaw: 0.08 * wink }); return H;
  }],
  // ---------------------------------------------------------------- picks
  // hands out to it: ta-da
  builds: [2.9, (em, t, b, D) => {
    const w = span(t, 0.0, 0.36, 0.4, 0.7), o = span(t, 0.32, 0.8, 2.0, 2.75), hit = pulse(t, 0.82, 0.13), you = span(t, 0.75, 1.05, D - 0.5, D), sh = sin((t - 0.7) * 13) * span(t, 0.7, 0.8, 1.2, 1.5); gaze(em, b, em.isCar ? em.eye : CAR, span(t, 0.0, 0.25, 0.7, 1.0), 0.2); gaze(em, b, YOU, you, 0.1);
    lean(b, lerp(1.1, -1, ramp(t, 0.25, 0.8)), max(w, o)); crouch(b, 0.03 * w + 0.018 * hit); b.cy += 0.22 * w - 0.26 * o; b.cn += 0.04 * w - 0.03 * o; b.ct += 0.06 * o; b.ht += -0.09 * o; b.fL.heel += 0.3 * o; b.fL.yaw -= 0.1 * o;
    set(em, b); const H = hang(em); go(em, H, 'L', w, at(em, 0.2, 1.12, 0.26, v3()), PALM, [-0.8, 0.1, 0.5], [0.2, 0.6, 0.75], [0.9, -0.7, 0], CUP); go(em, H, 'R', w, at(em, 0.02, 1.16, 0.3, v3()), PALM, [0.8, 0.15, 0.45], [-0.2, 0.6, 0.75], [-0.9, -0.7, 0.1], CUP);
    const F = { thumb: -0.08, index: 0.03, middle: 0.07, ring: 0.1, pinky: 0.1 }; go(em, H, 'R', o, at(em, -0.56, 1.3 + 0.012 * sh, 0.36, v3()), PALM, [-0.8, 0.22, 0.52], [0.1, -0.95, 0.15], [-0.35, -1, -0.3], F); go(em, H, 'L', o, at(em, -0.02, 1.13 + 0.012 * sh, 0.42, v3()), PALM, [-0.72, 0.15, 0.66], [0.1, -0.95, 0.2], [0.75, -0.9, 0.1], F);
    face(em, { smile: 0.95 * o, brow: 0.65 * span(t, 0.3, 0.5, 1.4, 1.9), jaw: 0.32 * span(t, 0.45, 0.6, 0.95, 1.3) }); return H;
  }],
  // a tin of OOMPA ORANGE: shaken by his ear till it sounds right, then two passes of it, up in the air. Lovely
  spray: [5.6, (em, t, b, D) => {
    const g = em.thing('tin', off(t, D)), out = mine(t, D), ear = span(t, 0.95, 1.35, 2.15, 2.45), sh = sin((t - 1.3) * 31) * span(t, 1.3, 1.4, 2.0, 2.12), aim = span(t, 2.3, 2.75, 4.05, 4.5), a = ramp(t, 2.78, 3.3) - ramp(t, 3.42, 3.94), on = span(t, 2.78, 2.86, 3.24, 3.32) + span(t, 3.4, 3.48, 3.88, 3.96), nod = pulse(t, 4.35, 0.13) + 0.6 * pulse(t, 4.7, 0.12);
    reachBack(em, b, 'R', t, D); lean(b, lerp(1, lerp(1, -1, a), aim), out); b.hy = lerp(b.hy, 0.32, ear); b.hn = lerp(b.hn, 0.08, ear); b.ht += 0.17 * ear; b.cy += lerp(-0.2, 0.2, a) * aim; b.hy = lerp(b.hy, lerp(-0.42, 0.22, a), aim); b.hn = lerp(b.hn, 0.02, aim); b.hn += 0.13 * nod; b.cn += -0.04 * aim; b.ct += 0.015 * sh;
    set(em, b); const H = hang(em); bench(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'dd_tin', 'dd_tin');
    carry(em, H, 'R', out, h, { to: at(em, -0.2, 1.12, 0.34, v3()), ax: [0, 1, 0], dir: [0, 1, 0.1], bk: [-0.95, 0.05, 0.2], pole: [-0.8, -1, -0.1] });
    carry(em, H, 'R', ear, h, { to: at(em, -0.27, 1.45 + 0.03 * sh, 0.13, v3()), ax: [0, 1, 0], dir: [0.12, 1, 0.12 + 0.12 * sh], bk: [-0.95, 0, 0.3], pole: [-0.8, -1, 0.1] });
    carry(em, H, 'R', aim, h, { to: at(em, lerp(-0.42, 0.06, a), 1.34 + 0.03 * sin(a * PI), 0.5, v3()), ax: [0, 1, 0], dir: [0, 1, 0.05], bk: [-0.85, 0, lerp(-0.62, -0.05, a)], pole: [-0.75, -1, 0] });
    const m = em.thing('mist', on); if (on > 0.01) I.late(em, () => { g.updateWorldMatrix(true, false); m.position.set(0, 0.11, 0.012).applyMatrix4(g.matrixWorld); g.getWorldQuaternion(m.quaternion).multiply(_q.setFromAxisAngle(Z, t * 9)); m.userData.in.scale.set(0.6 + 0.4 * on, 0.6 + 0.4 * on, 0.35 + 0.65 * on); });
    noise(em, t, 1.38, 'r1', 'dd_rattle', 0.7); noise(em, t, 1.72, 'r2', 'dd_rattle', 0.6); noise(em, t, 2.78, 's1', 'dd_spray', 0.55); noise(em, t, 3.4, 's2', 'dd_spray', 0.55); noise(em, t, D - 0.42, 'd', 'dd_tin', 0.45);
    face(em, { shut: 0.3 * ear + 0.35 * aim, brow: 0.45 * ear - 0.3 * aim, smile: 0.3 * ear + 0.75 * span(t, 4.0, 4.3, 5.0, 5.4), jaw: 0.08 * ear, angry: 0.12 * aim }); return H;
  }],
  // the whole car in a square of his fingers, one eye shut; then two raps on its bonnet with his knuckles. Solid
  body: [4.6, (em, t, b, D) => {
    const f = span(t, 0.08, 0.64, 1.7, 2.25), k = span(t, 1.8, 2.42, 3.2, 3.75), n = max(pulse(t, 2.62, 0.08), pulse(t, 2.96, 0.08)), ok = span(t, 3.15, 3.45, D - 0.55, D - 0.1), mv = 0.05 * sin((t - 0.6) * 2.6) * span(t, 0.6, 0.8, 1.6, 1.8), c = em.isCar ? em.eye : CAR, [cy] = angles(em, c), sy = sin(clamp(cy, -0.6, 0.3)), cs = cos(clamp(cy, -0.6, 0.3));
    gaze(em, b, c, max(f, k) * (1 - ok), 0.35); gaze(em, b, YOU, ok, 0.1); b.ht += 0.12 * f; b.cn += -0.03 * f + 0.27 * k; b.pn += 0.15 * k; b.z -= 0.07 * k; b.y -= 0.035 * k; b.hn += -0.08 * k; lean(b, -1, max(f * 0.4, k)); b.hn += 0.11 * pulse(t, 3.65, 0.14); b.cy -= 0.12 * k; b.z += 0.01 * mv;
    set(em, b); const H = hang(em); for (const [S, sx] of SIDES) go(em, H, S, f, at(em, 0, 1.475, 0, v3()).add(_u.set(sx * 0.135 + mv, 0, 0.4).multiplyScalar(em.kH).applyAxisAngle(Y, Math.atan2(sy, cs) * 0.8)), PALM, [sx * 0.05, 1, 0.05], [sx * 0.12, 0.05, -1], [sx, -0.85, -0.05], { thumb: -0.12, index: -0.02, middle: 0.86, ring: 0.92, pinky: 0.95 });
    go(em, H, 'R', k, at(em, -0.33, 1.07 - 0.075 * n, 0.52 + 0.02 * n, v3()), [0, 0.01, -0.09], [0.1, -0.05 - 0.45 * n, 0.98], [-0.2, 0.97, 0.1 + 0.4 * n], [-0.9, -0.35, -0.35], I.FIST);
    go(em, H, 'L', k, onBody(em, 'pelvis', wide(em) + 0.005, 0.12, 0.03, v3()), PALM, [-0.42, -0.42, 0.8], [0.88, 0.1, 0.45], [1, 0.05, -0.55], I.ONTO);
    noise(em, t, 2.62, 'k1', 'dd_knock', 0.6); noise(em, t, 2.96, 'k2', 'dd_knock', 0.6);
    face(em, { shut: 0.5 * f + 0.1 * k, brow: -0.1 * f + 0.45 * ok, smile: 0.25 * f + 0.8 * ok, jaw: 0.12 * n }); return H;
  }],
  // three good pulls on the ratchet, a hand to his ear, and he's heard what he likes
  engine: [5.8, (em, t, b, D) => {
    const g = em.thing('ratchet', off(t, D)), out = mine(t, D), w = span(t, 0.95, 1.4, 2.6, 3.05), c = clamp((t - 1.35) / 0.42, 0, 2.99), f = c % 1, tw = t < 1.35 ? 0 : f < 0.42 ? ramp(f, 0, 0.42) : 1 - ramp(f, 0.42, 1), ear = span(t, 2.75, 3.4, 4.1, 4.72), grin = span(t, 3.75, 4.0, 5.1, 5.6), S = at(em, 0.05, 1.08, 0.42, v3());
    reachBack(em, b, 'R', t, D); lean(b, 1, w); b.cn += 0.1 * w + 0.03 * w * tw; b.pn += 0.04 * w; b.hn = lerp(b.hn, 0.42, w); b.hy = lerp(b.hy, 0.04, w); b.cy += w * (0.1 - 0.2 * tw); b.y -= (0.02 + 0.01 * tw) * w; const cr = em.isCar ? em.eye : CAR; gaze(em, b, cr, ear * 0.75, 0.3); b.hy += 0.34 * ear * (1 - grin * 0.6); b.ht += 0.14 * ear; b.cn += 0.12 * ear; b.cy -= 0.1 * ear; b.z -= 0.02 * ear; lean(b, -1, ear); b.hn += 0.1 * (pulse(t, 4.25, 0.13) + pulse(t, 4.6, 0.13));
    set(em, b); const H = hang(em); bench(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'dd_ratchet', 'dd_ratchet');
    carry(em, H, 'R', out, h, { p: [0, 0, 0], to: at(em, -0.23, 1.06, 0.3, v3()), dir: [0.45, 0.85, 0.3], bk: [-0.85, 0.2, 0.45], pole: [-0.8, -1, -0.1] });
    const A = -0.35 - 0.95 * tw, d = [Math.cos(A) * 0.98, -sin(A) * 0.0 + sin(-A) * -0.9 + 0.35, 0.05]; void d; const hd = v3(cos(0.5 - 0.95 * tw), sin(0.5 - 0.95 * tw), 0.1);      // (the way its handle lies: swung down and back up about the nut)
    carry(em, H, 'R', w, h, { p: [0, 0.118, 0.055], to: S, dir: hd.toArray(), bk: [-0.35, 0.8, 0.1], pole: [-0.9, -0.75, -0.1] });
    go(em, H, 'L', w, S.clone().add(_u.set(0.034, 0.004, -0.02).multiplyScalar(em.kH)), [0, -0.03, -0.12], [-0.72, 0.05, 0.6], [0.55, 0.15, -0.6], [0.9, -0.85, 0], { thumb: 0.4, index: 0.45, middle: 0.5, ring: 0.55, pinky: 0.6 });
    go(em, H, 'L', ear, onHead(em, 0.09, -0.006, -0.008, v3()), [0.006, -0.02, -0.1], [-0.3, 0.8, -0.5], [0.8, 0.1, -0.45], [1, -0.5, 0.3], { thumb: 0.1, index: 0.24, middle: 0.26, ring: 0.28, pinky: 0.32 });
    for (let j = 0; j < 3; j++) noise(em, t, 1.55 + 0.42 * j, 'r' + j, 'dd_ratchet', 0.5); noise(em, t, D - 0.42, 'd', 'dd_spanner', 0.35);
    face(em, { shut: 0.3 * w + 0.5 * ear * (1 - grin), brow: -0.35 * w + 0.5 * ear, angry: 0.18 * w * tw, smile: 0.95 * grin, jaw: 0.1 * w * tw + 0.15 * ear }); return H;
  }],
  // a tyre rolls up. A kick at it: it wasn't worth it. Nothing's wrong with his foot
  wheel: [5.6, (em, t, b, D) => {
    const HIT = 1.7, i = 1 - ramp(t, 0.05, 1.0), o = ramp(t, D - 1.4, D - 0.3), g = em.thing('tyre', span(t, 0.02, 0.14, D - 0.42, D - 0.3)), w = t - HIT, dx = 1.1 * (1 - Math.sqrt(max(0, 1 - i * i * 0.999))) + 1.1 * o * o + (w > 0 ? 0.075 * exp(-w * 2.1) * sin(w * 6.2) : 0), tip = w > 0 ? 0.1 * exp(-w * 3) * sin(w * 15) : 0, tx = -0.66 - dx;
    g.position.copy(at(em, tx, 0, 0.2, v3())); g.rotation.set(tip, 0.3, 0); { const m = g.userData.in, R = 0.235, a = dx / R; m.rotation.z = a; m.position.set(R * sin(a), R - cos(a) * R, 0).multiplyScalar(g.userData.k); }
    const see = span(t, 0.15, 0.5, 1.9, 2.3), wind = span(t, 0.95, 1.32, 1.36, 1.6), kick = span(t, 1.36, HIT, HIT + 0.03, 2.15), ow = span(t, HIT + 0.05, HIT + 0.25, 3.0, 3.6), up = span(t, 1.9, 2.25, 2.95, 3.4), shk = sin((t - 2.2) * 23) * span(t, 2.2, 2.35, 2.75, 2.95), cool = span(t, 3.45, 3.85, D - 0.7, D - 0.2);
    _w.set(tx, 0.35, 0.3); gaze(em, b, _w, see * (1 - ow), 0.25); lean(b, 1.6, max(span(t, 0.85, 1.2, 2.0, 2.4), up)); b.x += 0.03 * max(wind, kick, up); b.ct += -0.09 * kick - 0.03 * wind; b.cn += 0.12 * ow; b.hn = lerp(b.hn, 0.5, ow * 0.8); b.hy = lerp(b.hy, -0.25, ow * 0.8); b.ht += 0.08 * ow; b.y -= 0.02 * max(kick, up); gaze(em, b, YOU, cool, 0.1); b.hn += -0.05 * cool;
    // (his weight's on his left one: the other's drawn in, swung out sideways into it, and brought back to be shaken)
    b.fR.x += 0.09 * wind - 0.155 * kick - 0.03 * up; b.fR.z += -0.03 * wind + 0.05 * kick + 0.11 * up; b.fR.up += 0.07 * wind + 0.085 * kick + 0.15 * up; b.fR.heel += 0.3 * wind - 0.1 * kick + (0.12 + 0.16 * shk) * up; b.fR.yaw += -0.3 * wind - 1.0 * kick + (0.06 * shk - 0.1) * up;
    set(em, b); const H = hang(em); hips(em, H, max(span(t, 0.35, 0.8, 1.35, 1.6), cool)); for (const [S, sx] of SIDES) go(em, H, S, span(t, 1.3, 1.6, 3.0, 3.5), at(em, sx * 0.4, 1.06 + 0.02 * shk * sx, 0.24, v3()), PALM, [sx * 0.7, -0.05, 0.68], [sx * 0.2, 0.95, 0], [sx * 0.7, -0.5, -0.8], { thumb: -0.05, index: 0.05, middle: 0.12, ring: 0.16, pinky: 0.1 });
    noise(em, t, HIT, 'hit', 'dd_thud', 0.8);
    face(em, { shut: 0.9 * span(t, HIT + 0.02, HIT + 0.1, 2.3, 2.6), sad: 0.8 * ow, jaw: 0.4 * span(t, HIT + 0.02, HIT + 0.1, 2.1, 2.6), brow: 0.4 * ow + 0.3 * cool, smile: 0.5 * cool + 0.15 * see * (1 - ow) }); return H;
  }],
  // both hands on a wheel: left a bit, a big one to the right, and back in a straight line, his elbow out
  inside: [5.4, (em, t, b, D) => {
    const g = em.thing('wheel', off(t, D)), g2 = em.thing('wheel2', t > 1.12 && t < D - 1.55 ? 1 : 0), out = mine(t, D), two = span(t, 0.95, 1.4, D - 1.38, D - 0.93), s = 0.42 * span(t, 1.45, 1.8, 1.95, 2.35) - 0.6 * span(t, 2.1, 2.7, 3.05, 3.65) + 0.05 * sin(t * 5.1) * span(t, 3.5, 3.7, 4, 4.2), nod = pulse(t, 3.95, 0.14);
    reachBack(em, b, 'R', t, D); b.x *= 1 - out; crouch(b, 0.05 * out); b.pn -= 0.05 * out; b.cn -= 0.06 * out; b.ct += -0.2 * s * out; b.x += 0.06 * s * out; b.pt += -0.03 * s; b.hy = lerp(b.hy, 0.6 * s, out); b.hn = lerp(b.hn, 0.02, out); b.ht += -0.1 * s * out; b.hn += 0.12 * nod;
    set(em, b); const H = hang(em); bench(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'dd_rimR', 'dd_rimR'), C = at(em, 0.02 * s, 1.16, 0.36, v3()), Q = new THREE.Quaternion().setFromAxisAngle(X, 0.42).multiply(_q.setFromAxisAngle(Z, s)), rim = (sx) => v3(sx * 0.165, 0, 0).multiplyScalar(em.kH).applyQuaternion(Q).add(C);
    carry(em, H, 'R', out, h, { p: [-0.165, 0, 0], to: I.settle(em, g, [-0.165, 0, 0], rim(-1), out, 'rr'), q: Q, pole: [-0.95, -0.7, -0.1] });
    go(em, H, 'L', span(t, 0.5, 0.95, D - 1.0, D - 0.5), at(em, 0.33, 1.13, 0.27, v3()), PALM, [-0.2, 0.2, 0.95], [0.9, 0.1, 0.1], [0.9, -0.8, -0.1], { thumb: -0.15, index: 0.05, middle: 0.06, ring: 0.06, pinky: 0.06 }); const h2 = g2.visible ? grab(em, H, 'L', g2, 'dd_rimL', 'dd_rimL') : (K.letGo(em, 'L'), em.seats.wheel2); carry(em, H, 'L', two, h2, { p: [0.165, 0, 0], to: rim(1), q: Q, pole: [0.95, -0.7, -0.1] });
    noise(em, t, D - 0.42, 'd', 'dd_spanner', 0.3);
    face(em, { smile: 0.45 * out + 0.4 * nod, brow: 0.35 * abs(s) - 0.12 * out, jaw: 0.25 * span(t, 2.3, 2.6, 3.0, 3.4), shut: 0.12 * out }); return H;
  }],
  // ---------------------------------------------------------------- answers
  yes: [2.0, (em, t, b, D) => {
    const up = span(t, 0.04, 0.42, 1.3, 1.9), hit = pulse(t, 0.46, 0.12), nod = pulse(t, 0.6, 0.15) + 0.7 * pulse(t, 0.98, 0.14); gaze(em, b, em.eye, span(t, 0, 0.2, D - 0.4, D), 0.2); lean(b, -1, up); b.hn += -0.06 * span(t, 0.15, 0.35, 0.4, 0.6) + 0.2 * nod; b.cn += 0.03 * nod; b.ht += 0.05 * up;
    set(em, b); const H = hang(em); go(em, H, 'R', up, at(em, -0.32, 1.25 + 0.025 * hit, 0.42, v3()), PALM, [0.55, 0.08, 0.8], [-0.8, 0.02, 0.6], [-0.85, -1, 0], I.THUMB); face(em, { smile: 0.85 * up, brow: 0.45 * span(t, 0.2, 0.4, 0.9, 1.3), shut: 0.4 * pulse(t, 0.62, 0.16), jaw: 0.08 * up }); return H;
  }],
  // the chef's kiss
  love: [2.7, (em, t, b, D) => {
    const up = span(t, 0.03, 0.56, 1.0, 1.3), out = span(t, 0.92, 1.32, 1.8, 2.55), kiss = span(t, 0.62, 0.76, 0.88, 1.0), BUD = { thumb: 0.42, index: 0.56, middle: 0.52, ring: 0.56, pinky: 0.64 }; gaze(em, b, em.eye, span(t, 0, 0.2, D - 0.4, D), 0.2); b.hn = lerp(b.hn, 0.14, up); b.hn += -0.2 * out; b.ht += 0.05 * up + 0.05 * out; b.cn += 0.04 * up - 0.09 * out; lean(b, 1, max(up, out)); b.z += 0.02 * out; em.shutUp = up;
    set(em, b); const H = hang(em); go(em, H, 'R', max(up, out), mouth(em, -0.004, 0.012 - 0.008 * kiss, v3()), [-0.004, -0.05, -0.135], [0.5, 0.58, -0.64], [-0.5, 0.75, 0.3], [-0.75, -1, 0.3], BUD);
    go(em, H, 'R', out, at(em, -0.4, 1.46, 0.42, v3()), PALM, [-0.45, 0.85, 0.3], [-0.1, -0.3, -0.95], [-0.75, -1, 0.05], { thumb: -0.12, index: -0.05, middle: -0.03, ring: -0.03, pinky: -0.06 });
    noise(em, t, 0.93, 'k', 'dd_kiss', 0.45); face(em, { shut: 0.95 * span(t, 0.35, 0.55, 1.2, 1.5), surprise: 0.4 * kiss, jaw: 0.3 * out * (1 - ramp(t, 1.4, 1.9)), smile: 0.95 * out, brow: 0.5 * out + 0.2 * up }); return H;
  }],
  // the long breath in through his teeth: hands on his hips, a slow shake of his head at it. That'll cost you
  tut: [4.4, (em, t, b, D) => {
    const on = span(t, 0.05, 0.6, D - 0.65, D - 0.05), inn = span(t, 0.65, 1.7, 1.95, 2.5), no = sin((t - 1.95) * 4.4) * span(t, 1.95, 2.2, 3.35, 3.75), car = span(t, 0.1, 0.45, 1.75, 2.1); gaze(em, b, em.isCar ? em.eye : CAR, car, 0.3); gaze(em, b, YOU, on * (1 - car) * 0.6, 0.1);
    lean(b, 1, on); b.fR.yaw -= 0.15 * on; b.cn += -0.1 * inn + 0.05 * span(t, 2.2, 2.7, 3.4, 3.9); b.y += 0.004 * inn - 0.008 * on; b.hn += -0.17 * inn + 0.09 * span(t, 2.0, 2.4, 3.4, 3.9); b.hy += 0.3 * no; b.cy += 0.05 * no; b.ht += 0.09 * inn + 0.05 * no;
    set(em, b); const H = hang(em); hips(em, H, on); noise(em, t, 0.75, 'in', 'dd_teeth', 0.55);
    face(em, { smile: 0.0, sad: 0.35 * inn + 0.5 * span(t, 1.9, 2.2, 3.5, 3.9), jaw: 0.2 * inn, shut: 0.4 * inn + 0.35 * abs(no), brow: 0.55 * inn, angry: 0.1 * on }); return H;
  }],
  // his chin in his hand, his other arm under its elbow, his eyes all the way round it; then he's got it
  think: [5.2, (em, t, b, D) => {
    const on = span(t, 0.05, 0.65, D - 0.7, D - 0.1), idea = span(t, 3.45, 3.72, D - 0.75, D - 0.1), c = em.isCar ? em.eye : CAR, u = ramp(t, 0.7, 1.7) - ramp(t, 2.0, 3.2) * 1.0, th = t < 4 ? on * (1 - idea) : 0; _w.copy(c).add(_u.set(lerp(-0.75, 0.8, u), 0.05 * sin(t * 2), 0)); gaze(em, b, _w, th, 0.3); gaze(em, b, YOU, idea, 0.1);
    lean(b, lerp(-1, 1, u), on * 0.8); b.ht += (0.12 - 0.2 * u) * th; b.cn += 0.04 * th - 0.03 * idea; em.shutUp = 0.65 * th; b.hn += -0.05 * idea + 0.08 * pulse(t, 3.95, 0.13);
    set(em, b); const H = hang(em), chin = mouth(em, -0.05, 0.006, v3()); go(em, H, 'R', t < 4 ? on : 0, chin, [0, -0.026, -0.108], [0.42, 0.72, -0.42], [-0.35, 0.1, 0.95], [-0.42, -1, 0.35], { thumb: 0.12, index: 0.3 + 0.12 * pulse(t, 1.3, 0.12) + 0.12 * pulse(t, 2.5, 0.12), middle: 0.52, ring: 0.58, pinky: 0.62 });
    const el = K.endAt(em, 'lArmR', 'a', 0, v3()).add(_u.set(0.02, -0.075, 0.015).multiplyScalar(em.kH)); go(em, H, 'R', idea, at(em, -0.24, 1.42, 0.34, v3()), PALM, [0.0, 1, 0.12], [-0.45, 0.15, -0.88], [-0.55, -1, 0.1], POINT);
    go(em, H, 'L', span(t, 0.2, 0.75, D - 0.85, D - 0.2), el, PALM, [-0.95, -0.02, 0.3], [0.1, -1, 0.15], [0.9, -0.8, -0.1], OPEN);
    face(em, { shut: 0.3 * th, brow: -0.3 * th + 0.9 * idea, smile: 0.75 * idea, jaw: 0.2 * span(t, 3.55, 3.7, 3.95, 4.2), sad: 0.1 * th }); return H;
  }],
  // somebody's leant on the horn: off the floor, hands on his ears, a look at who it was, and he has to laugh
  horn: [3.6, (em, t, b, D) => {
    const jump = t < 0.06 ? 0 : t < 0.36 ? sin(PI * (t - 0.06) / 0.3) : 0, land = span(t, 0.33, 0.42, 0.5, 0.85), ears = span(t, 0.05, 0.46, 1.3, 1.85), duck = span(t, 0.1, 0.34, 1.1, 1.6), look = span(t, 0.95, 1.2, 1.7, 2.0), ha = span(t, 1.55, 1.85, 3.0, 3.5), he = ha * abs(sin((t - 1.6) * 8.5));
    b.x *= 1 - ears; b.y += 0.05 * jump; b.fL.up += 0.055 * jump; b.fR.up += 0.05 * jump; b.fL.heel += 0.3 * jump; b.fR.heel += 0.36 * jump; crouch(b, 0.05 * land + 0.035 * duck); b.cn += 0.12 * duck; b.hn = lerp(b.hn, 0.16, duck * (1 - look)); b.hy = lerp(b.hy, 0.0, duck * (1 - look)); gaze(em, b, em.isCar ? em.eye : CAR, look, 0.2); gaze(em, b, YOU, ha, 0.1);
    b.cn += 0.1 * ha + 0.04 * he; b.hn += -0.1 * ha + 0.05 * he; b.ht += 0.1 * ha; lean(b, 1, ha); b.y -= 0.006 * he;
    set(em, b); const H = hang(em); for (const [S, sx] of SIDES) go(em, H, S, ears, onHead(em, sx * 0.086, -0.012, 0.004, v3()), [0, -0.022, -0.085], [-sx * 0.1, 0.86, -0.5], [sx * 0.97, 0.1, 0.02], [sx, -0.3, 0.3], { thumb: 0.15, index: 0.14, middle: 0.16, ring: 0.18, pinky: 0.2 });
    go(em, H, 'L', ha, I.front(em, 0.05, 0.17, 0.028, v3()), PALM, [-0.95, -0.05, 0.15], [0.12, 0.05, 1], [0.95, -0.5, 0.1], I.ONTO); go(em, H, 'R', span(t, 1.8, 2.15, 2.75, 3.3), at(em, -0.3, 1.2 + 0.02 * he, 0.5, v3()), I.INDEX('R'), [-0.22, 0.12, 0.96], [-0.3, 0.93, 0], [-0.8, -0.85, -0.1], POINT);
    face(em, { surprise: 0.9 * span(t, 0.05, 0.1, 0.3, 0.45) + 0.3 * look, shut: 0.95 * span(t, 0.2, 0.32, 0.85, 1.1) + 0.45 * ha, jaw: 0.45 * span(t, 0.05, 0.12, 0.5, 0.8) + 0.2 * ha + 0.45 * he, sad: 0.4 * duck * (1 - ha), smile: 1.0 * ha, brow: 0.6 * look + 0.3 * ha }); return H;
  }],
  // ---------------------------------------------------------------- the car
  // in it comes: beckoned with both hands, left a bit, left a bit, and STOP (at STOP_AT). That'll do
  wavein: [2.8, (em, t, b, D) => {
    const S0 = STOP_AT, k = span(t, 0.0, 0.4, 1.12, 1.5), c = sin((t - 0.1) * 12), beck = 0.5 - 0.5 * c, lf = span(t, 1.12, 1.46, S0 - 0.42, S0), fl = 0.5 + 0.5 * sin((t - 1.3) * 14), stop = span(t, S0 - 0.4, S0, S0 + 0.28, D - 0.02), nod = pulse(t, S0 + 0.36, 0.14), jolt = span(t, S0 - 0.06, S0 + 0.02, S0 + 0.08, S0 + 0.3);
    gaze(em, b, em.eye, span(t, 0, 0.18, D - 0.2, D), 0.35); lean(b, lerp(-0.6, 0.9, ramp(t, 1.0, 1.5)), 0.8 * span(t, 0, 0.3, D - 0.5, D)); b.cn += 0.05 * k - 0.05 * k * beck - 0.05 * stop; b.hn += -0.03 * k * beck + 0.2 * nod; b.cy += 0.1 * lf; b.ht += -0.09 * lf + 0.04 * k; b.z -= 0.02 * k * beck; b.y -= 0.012 * k; b.z -= 0.012 * jolt;
    set(em, b); const H = hang(em); for (const [S, sx] of SIDES) { const p = beck; go(em, H, S, k, at(em, sx * (0.25 - 0.02 * p), 1.16 + 0.13 * p, 0.46 - 0.15 * p, v3()), PALM, [-sx * 0.12, 0.35 + 0.75 * p, 0.95 - 1.05 * p], [sx * 0.12, -0.85 + 0.75 * p, 0.42 + 0.6 * p], [sx * 0.85, -1, -0.05], { thumb: 0.05, index: 0.06 + 0.36 * p, middle: 0.08 + 0.4 * p, ring: 0.1 + 0.42 * p, pinky: 0.14 + 0.42 * p }); }
    go(em, H, 'R', lf * (1 - stop), at(em, -0.24, 1.12, 0.36, v3()), PALM, [0.25, 0.25, 0.9], [-0.8, 0.5, 0.1], [-0.85, -1, -0.05], CUP);
    go(em, H, 'L', lf, at(em, 0.36 + 0.11 * fl, 1.27, 0.38 - 0.02 * fl, v3()), PALM, [0.25 + 0.75 * fl, 0.75 - 0.5 * fl, 0.4], [-0.8 + 0.55 * fl, 0.55 + 0.35 * fl, -0.35], [0.6, -1, -0.2], { thumb: 0.05, index: 0.04, middle: 0.05, ring: 0.06, pinky: 0.08 });
    go(em, H, 'R', stop, at(em, -0.21, 1.36, 0.5, v3()), PALM, [-0.02, 1, 0.02], [0, 0.03, -1], [-0.8, -1, 0], { thumb: -0.08, index: 0, middle: 0, ring: 0, pinky: 0 });
    face(em, { brow: 0.35 * k + 0.45 * jolt, shut: 0.15 * k + 0.3 * lf, jaw: 0.18 * k * beck + 0.22 * lf * fl + 0.3 * jolt, smile: 0.25 * k + 0.8 * ramp(t, S0 + 0.1, S0 + 0.35) }); return H;
  }],
  // that wasn't there a second ago: at it, at you, at it again, and that'll do nicely
  swap: [1.4, (em, t, b, D) => {
    const c = em.isCar ? em.eye : CAR, a = span(t, 0.0, 0.12, 0.26, 0.4), y = span(t, 0.28, 0.42, 0.52, 0.62), d = span(t, 0.54, 0.68, D - 0.35, D), pop = span(t, 0.48, 0.78, 0.92, 1.32), grin = span(t, 0.8, 1.0, 1.25, D); gaze(em, b, c, a, 0.12); gaze(em, b, YOU, y, 0.05); gaze(em, b, c, d, 0.3); b.cn += 0.09 * pop - 0.05 * y; b.hn += 0.05 * pop + 0.09 * pulse(t, 1.12, 0.1); b.z += 0.02 * pop; b.y -= 0.015 * pop; b.ht += 0.1 * grin;
    set(em, b); const H = hang(em); for (const [S, sx] of SIDES) go(em, H, S, 0.85 * pop, at(em, sx * 0.33, 1.05, 0.27, v3()), PALM, [sx * 0.42, 0.15, 0.85], [sx * 0.45, 0.85, -0.1], [sx * 0.75, -0.7, -0.6], { thumb: -0.05, index: 0.04, middle: 0.06, ring: 0.08, pinky: 0.06 });
    face(em, { surprise: 0.9 * span(t, 0.56, 0.66, 0.85, 1.0), brow: 0.4 * a + 0.8 * pop, jaw: 0.3 * span(t, 0.56, 0.66, 0.85, 1.05), smile: 1.0 * grin }); return H;
  }],
  // no you don't: arms folded, a finger wagged out of them
  locked: [3.1, (em, t, b, D) => {
    const f = span(t, 0.12, 0.7, D - 0.75, D - 0.35), wag = span(t, 0.78, 1.08, 1.95, 2.3), s = sin((t - 0.95) * 11.5) * span(t, 0.95, 1.08, 1.8, 1.98); gaze(em, b, em.eye, f, 0.12);
    lean(b, -1, f); b.cn += -0.045 * f; b.hn += -0.05 * f + 0.03 * wag; b.hy += -0.085 * s; b.ht += 0.05 * f; b.z -= 0.01 * f;
    set(em, b); const H = hang(em); I.both(em, H, max(span(t, 0, 0.3, 0.45, 0.6), span(t, D - 0.62, D - 0.5, D - 0.38, D)), [0.3, 1.06, 0.26], PALM, [0.1, -0.5, 0.8], [0.9, 0.1, 0.3], [0.9, -0.7, -0.4], LOOSE); folded(em, H, f);
    go(em, H, 'R', wag, at(em, -0.2 + 0.028 * s, 1.36, 0.3, v3()), PALM, [0.05 + 0.26 * s, 1, 0.18], [0.2, 0.18, -1], [-0.6, -1, 0.05], POINT);
    face(em, { brow: 0.45 * wag - 0.15 * f, smile: 0.35 * f, sad: 0.15 * wag, shut: 0.2 * f + 0.3 * wag, jaw: 0.08 * abs(s) }); return H;
  }],
};
// hands on his hips
function hips(em, H, k) { for (const [S, sx] of SIDES) go(em, H, S, k, onBody(em, 'pelvis', sx * (wide(em) + 0.005), 0.12, 0.03, v3()), PALM, [-sx * 0.42, -0.42, 0.8], [sx * 0.88, 0.1, 0.45], [sx, 0.05, -0.55], I.ONTO); }
const PLEC = { thumb: 0.45, index: 0.62, middle: 0.72, ring: 0.8, pinky: 0.85 };
// his arms folded: his left forearm across the bottom of his chest, his right one over it with its hand on his left arm, his left hand tucked under
function folded(em, H, f) {
  go(em, H, 'L', f, at(em, -0.13, 1.115, 0.2, v3()), [0, -0.015, -0.07], [-0.97, 0.12, -0.12], [0.05, 0.35, 0.95], [0.85, -0.8, 0.15], { thumb: 0.15, index: 0.22, middle: 0.24, ring: 0.26, pinky: 0.3 });
  go(em, H, 'R', f, at(em, 0.15, 1.17, 0.25, v3()), [0, -0.015, -0.07], [0.96, 0.05, -0.28], [0.2, 0.25, 0.95], [-0.85, -0.8, 0.15], { thumb: 0.2, index: 0.3, middle: 0.32, ring: 0.34, pinky: 0.38 });
}
const SHH = { tea: 1, liam: 1, guitar: 1 };      // (of the ones he picks himself, the ones nobody does while he's talking)
const CALM = { guitar: 'tea', helloBig: 'hello', wheel: 'tut', inside: 'yes', horn: 'yes', spray: 'yes', lean: 'liam' }, CALM_IDLE = ['rag', 'tea', 'clipboard'];

// ================================================================ FROM ONE TO ANOTHER
// everything about him in a row of numbers, and nine turns (his trunk's three, his hands' two and his arms' four): where it all was, how fast it was going. Cut: the gap between that and what's now
// wanted is taken over, going the way it was going, and closed without a stop or a jump (a spring that doesn't bounce)
const NS = BK.length + FK.length * 2 + EX.length + DG.length * 2, ARMS = ['uArmL', 'lArmL', 'uArmR', 'lArmR'], TRUNK = ['pelvis', 'chest', 'head'];
const rot = (q, o) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(s, q.w); return s < 1e-7 ? o.set(0, 0, 0) : o.set(q.x, q.y, q.z).multiplyScalar(a / s); }, unrot = (v, q) => { const a = v.length(); return a < 1e-7 ? q.identity() : q.setFromAxisAngle(_u.copy(v).divideScalar(a), a); };
const _q = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _u = v3(), _v = v3(), _w = v3(), _x = v3();
const FAST = 5.7;      // (radians a second either half of an arm gets round at the most: 4 m/s or so at his hand. He's a mechanic, not a boxer)
class Ease {
  constructor() { this.s = new Float64Array(NS); this.sv = new Float64Array(NS); this.so = new Float64Array(NS); this.sg = new Float64Array(NS); this.now = new Float64Array(NS); this.R = Array.from({ length: 9 }, () => ({ q: new THREE.Quaternion(), v: v3(), o: v3(), g: v3(), w: 10, d: v3(0, -1, 0) })); this.t = 9; this.first = true; }
  // raw: em.b, em.F, H and his arms' pose as the act has them; cut: it's just been changed. Afterwards they're as he's to be
  go(em, H, dt, cut) {
    const n = this.now, b = em.b, F = em.F, P = em.c.rag.pose; let i = 0; for (const k of BK) n[i++] = b[k]; for (const f of [b.fL, b.fR]) for (const k of FK) n[i++] = f[k]; for (const k of EX) n[i++] = F[k] || 0; for (const S of ['L', 'R']) for (const k of DG) n[i++] = H.hand[S][k];
    if (cut && !this.first) for (let j = 0; j < NS; j++) { this.so[j] = this.s[j] - n[j]; this.sg[j] = this.sv[j]; } if (cut) this.t = 0; this.t += dt; const t = this.t, W = 9, e = exp(-W * t), on = t < 2.5;
    for (let j = 0; j < NS; j++) { const o = on ? (this.so[j] + (this.sg[j] + W * this.so[j]) * t) * e : 0, v = n[j] + o; this.sv[j] = dt > 0 ? (v - this.s[j]) / dt : 0; this.s[j] = n[j] = v; }
    // (the feet: one that's down stays down where it's let go of till it's lifted, never slid: see feet())
    i = 0; for (const k of BK) b[k] = n[i++]; for (const f of [b.fL, b.fR]) for (const k of FK) f[k] = n[i++]; for (const k of EX) F[k] = clamp(n[i++], k === 'brow' ? -1 : 0, 2.2); for (const S of ['L', 'R']) { const c = {}; for (const k of DG) c[k] = clamp(n[i++], -0.2, 1.05); H.hand[S] = c; }
    set(em, b);
    this.R.forEach((R, j) => { const arm = j > 4, part = j < 3 ? TRUNK[j] : arm ? ARMS[j - 5] : null, S = j === 3 ? 'L' : 'R'; let q;
      if (j < 3) q = P[part]; else if (!arm) q = B.charHandQ(H.along[S], H.back[S]); else { const d = _v.copy(em.c.rag.parts[part].def.dir).applyQuaternion(P[part]).normalize(); q = null; R.raw = R.raw ? R.raw.copy(d) : d.clone(); }
      if (arm) {      // (an arm goes by the way each half of it points: round by the front of him, if it's a long way round)
        if (cut && !this.first) { _w.copy(R.d); const a = _w.angleTo(R.raw); if (a > 2.2) { _x.set(part.endsWith('L') ? 0.4 : -0.4, 0.1, 1).normalize(); _q.setFromUnitVectors(_x, _w); _q1.setFromUnitVectors(R.raw, _x); rot(_q.multiply(_q1), R.o); } else rot(_q.setFromUnitVectors(R.raw, _w), R.o); R.g.copy(R.v); R.w = clamp(17 / max(0.1, R.o.length()), 6.2, 10); }
        const o = on ? _x.copy(R.g).addScaledVector(R.o, R.w).multiplyScalar(t).add(R.o).multiplyScalar(exp(-R.w * t)) : _x.set(0, 0, 0), d = _v.copy(R.raw).applyQuaternion(unrot(o, _q)).normalize(); if (dt > 0) { _q.setFromUnitVectors(R.d, d); rot(_q, R.v); if (!this.first && R.v.length() > FAST * dt) d.copy(R.d).applyQuaternion(unrot(R.v.setLength(FAST * dt), _q)); R.v.divideScalar(dt); } R.d.copy(d); em.c.rag.aim(part, d.x, d.y, d.z); return; }
      if (cut && !this.first) { rot(_q.copy(R.q).multiply(_q1.copy(q).invert()), R.o); R.g.copy(R.v); R.w = clamp(17 / max(0.1, R.o.length()), 6.2, 10); }
      if (on) { _x.copy(R.g).addScaledVector(R.o, R.w).multiplyScalar(t).add(R.o).multiplyScalar(exp(-R.w * t)); q.premultiply(unrot(_x, _q)); }
      if (dt > 0) rot(_q.copy(q).multiply(_q1.copy(R.q).invert()), R.v).divideScalar(dt); R.q.copy(q); if (j > 2) { H.along[S] = _u.set(0, 0, -1).applyQuaternion(q).toArray(); H.back[S] = _u.set(0, 1, 0).applyQuaternion(q).toArray(); } });
    this.first = false;
  }
}
// HIS ELBOWS THE RIGHT WAY ROUND: an arm put where it points (rag.aim) isn't rolled any way in particular. (This only softens the corner at the point of a tightly bent elbow, it doesn't cure it: the corner's
// there in the game's own idles on his body too, and what makes it isn't known.) Each half's rolled
// till it bends the way an elbow does (a straight arm: left alone). His hands don't move: they're turned the way they're told whatever his forearm does
const _M = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _dv = [v3(), v3()], _hg = v3();
function elbows(r) {
  for (const [S] of SIDES) { const P = ['uArm' + S, 'lArm' + S]; P.forEach((n, i) => _dv[i].copy(r.parts[n].def.dir).applyQuaternion(r.pose[n]).normalize()); const k = ramp(_dv[0].angleTo(_dv[1]), 0.15, 0.6); if (!(k > 0)) continue; _hg.crossVectors(_dv[0], _dv[1]).normalize();
    P.forEach((n, i) => { const d = r.parts[n].def.dir; _u.copy(d).normalize(); _w.crossVectors(_u, Z).normalize(); _M.makeBasis(_u, _w, _x.crossVectors(_u, _w)).transpose(); _u.copy(_dv[i]); _M2.makeBasis(_u, _hg, _x.crossVectors(_u, _hg)).multiply(_M); r.pose[n].slerp(_q2.setFromRotationMatrix(_M2), k); }); }
}
// his feet, last: his ankles where they are when he's stood, moved as B says, his knees over his toes, his soles flat
// (one leg: his ankle put exactly on `to`, his knee towards pole. The ankle isn't on the shin's own line, so it's the line from his knee to it that's worked with)
const _k = v3(), _d = v3(), _p = v3(), _h = v3();
function leg(em, S, to, an, pole) {
  const r = em.c.rag, ud = r.parts['uLeg' + S].def, ld = r.parts['lLeg' + S].def, L1 = ud.a.distanceTo(ld.a), L2 = ld.a.distanceTo(an); K.onPart(em, 'pelvis', ud.a, 0, _h); _d.copy(to).sub(_h); const l = min(_d.length(), (L1 + L2) * 0.9995); _d.normalize(); const c = clamp((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1);
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); _k.copy(_d).multiplyScalar(c).addScaledVector(_p, Math.sqrt(1 - c * c)); r.aim('uLeg' + S, _k.x, _k.y, _k.z); _k.normalize().multiplyScalar(L1).add(_h); _h.addScaledVector(_d, l).sub(_k).normalize(); _d.copy(_h);      // (_h: the way from his knee to his ankle)
  for (let i = 0; i < 4; i++) { r.aim('lLeg' + S, _d.x, _d.y, _d.z); _p.copy(an).sub(ld.a).normalize().applyQuaternion(r.pose['lLeg' + S]); _d.applyQuaternion(_q.setFromUnitVectors(_p, _h)); } r.aim('lLeg' + S, _d.x, _d.y, _d.z);
}
const BALL = [0, -0.0865, 0.211], HEEL = [0, -0.0865, -0.066];
function feet(em) {
  const r = em.c.rag, k = em.kH, b = em.b; for (const [S, sx] of SIDES) { const f = sx > 0 ? b.fL : b.fR, n = 'lLeg' + S, an = _v.copy(B.ankleRest(em, S)).clone(), q = _q1.setFromAxisAngle(Y, f.yaw).clone().multiply(_q2.setFromAxisAngle(X, f.heel)), pv = f.heel >= 0 ? BALL : HEEL;
    // (turned about the toe of it or its heel, whichever's on the floor)
    const p = v3(pv[0], pv[1], pv[2]).multiplyScalar(k), to = p.clone().sub(p.applyQuaternion(_q2)).applyQuaternion(_q1).add(an).add(_u.set(f.x * k, f.up * k, f.z * k));
    leg(em, S, to, an, _w.set(sx * 0.1 + sin(f.yaw) * 0.6, 0.05, 1));
    const fp = r.footPose && r.footPose[n]; if (fp) fp.q.copy(r.pose[n]).invert().multiply(q); }
}

// ================================================================ HIM
export async function make({ r, turn, gone = () => false }) {
  const def = SQUAD.dylan, url = modelFor(def).url; try { await Promise.all([fetchModel(url), holdsFile('dingers')]); } catch (e) { console.warn('dingers: no Dylan', e); return null; } await turn(); if (gone()) return null;
  const group = new THREE.Group(), stage = new THREE.Group(), world = new CANNON.World(); group.name = 'dylan'; group.add(stage); group.userData.dylan = true;
  const c = new SquadMember(stage, ROOM, { world }, 'dylan', [0, 0, 0], null), rag = c.rag; Character.ALL.delete(c); c.attacks = false; c.mpPuppet = true; c.active = false; rag.constrain = null; rag.turns = turn; if (c.prop) { stage.remove(c.prop); c.prop = null; } stage.remove(c.bubble, ...c.stars); rag.placeAt(0, 0, 0);
  let L = null, pics = null; const T = new Map(), off = () => { for (const k of ['addBodyEvent', 'removeBodyEvent']) if (world[k]) world[k].body = null; const sk = rag.mesh && rag.mesh.skeleton, bl = []; c.fx.traverse(o => { for (const m of [].concat(o.material || [])) if (m.map) bl.push(m.map); }); try { c.dispose(); } catch (e) { console.warn('dingers: away', e); } if (sk) sk.dispose(); if (!overGame(r) && !r.getContext().isContextLost()) { const f = handsOf(r).tex; for (const t of bl) if (t.hasEventListener('dispose', f)) f({ target: t }); } group.removeFromParent(); for (const g of T.values()) g.userData.in.geometry.dispose(); T.clear(); if (L) L.done(); L = null; if (pics) pics(); pics = null; };
  for (const t0 = performance.now(); !(rag.mesh && rag.digits && rag.pose) && performance.now() - t0 < 25000 && !gone();) await new Promise(f => setTimeout(f, 16));
  if (gone() || !rag.mesh || !rag.digits) { off(); return null; }
  rag.legIK = null;      // (his feet are this file's: feet())
  await turn(true); try { pics = await skinOn(r, rag, url, turn, gone); } catch (e) { console.warn('dingers: his skin', e); off(); return null; } if (gone() || !pics) { off(); return null; }

  // the one who does it all: the emotes' own tools go by one of these (js/emotes.js EmotePlayer), with nothing of theirs made ready for him
  const em = Object.assign(Object.create(EmotePlayer.prototype), { c, scene: stage, id: 'dingers', t: 0, w: 1, dur: 0, props: {}, marks: {}, holding: null, glasses: null, post: null, out: null, F: {}, b: null, eye: v3(0, 1.5, 3), eyes: v3(0, 1.5, 0.05), isCar: false, quiet: false, calm: !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches,
    fresh: false, shutUp: 0, vo: { k: 0, j: 0, n: 0, n0: 0, slow: 0, on: 0, t: 0, wait: 0.15, g: { k: 0, t: 0, d: 1, w: -1, down: 0 } },
    st: { t: rnd(0, 20), on: Math.random() < 0.5 ? 1 : -1, how: 1, left: rnd(3, 7), w: 0, ws: 0, at: 0, gl: rnd(1.5, 3), off: [0, 0], vy: 0, vn: 0, hy: 0, hn: 0, blink: 0 } });
  const slung = new Map(); em.thing = (name, k = 1) => { const g = T.get(name); g.userData.k = max(0.01, k); g.scale.setScalar(em.kH); g.visible = k > 0.01; em.used.add(name); if (k > 0.01) slung.delete(name); g.userData.in.scale.setScalar(g.userData.k); return g; }; em.used = new Set();
  L = looks(); for (const n of THINGS) { await turn(); if (gone()) { off(); return null; } const g = thing(n, L); T.set(n, g); stage.add(g); if (n === 'wheel') { const o = new THREE.Group(), m = new THREE.Mesh(g.userData.in.geometry, L.shiny); m.layers.set(31); o.add(m); o.userData.in = m; o.visible = false; T.set('wheel2', o); stage.add(o); } }      // (wheel2: the same wheel for his other hand to be fitted round, never drawn)
  r.initTexture(L.map);
  // (his fingers fitted round each of them now, one at a time, not in the middle of picking it up: out of a file, tools/dingers/holds.mjs, or worked out here if that's not for these)
  em.seats = {}; em.marks = {}; em.fits = 0; for (const [n, S, k] of [['mug', 'R', 'dd_mug'], ['spanner', 'L', 'dd_neck'], ['board', 'L', 'dd_board'], ['pen', 'R', 'dd_pen'], ['tin', 'R', 'dd_tin'], ['ratchet', 'R', 'dd_ratchet'], ['wheel', 'R', 'dd_rimR'], ['wheel2', 'L', 'dd_rimL'], ['rag', 'L', 'dd_ragpinch']]) {
    await turn(true); if (gone()) { off(); return null; } const g = em.thing(n, 1), t0 = performance.now(); em.seats[n] = grab(em, null, S, g, n === 'mug' ? 'mug' : k, k); em.fits = max(em.fits, performance.now() - t0); K.letGo(em, S); g.visible = false; }

  const ease = new Ease(), bag = []; let act = '', asked = false, t = 0, wait = rnd(2, 3.5), last = '', cut = true, dead = false, scale = 1, low = 0;
  const pre = () => { if (em.out) em.gestures(em.out, 1); };
  // (whatever's in his hands, if the next thing isn't the same: slung on the bench behind him)
  const drop = () => { for (const [n, g] of T) if (g.visible) { const S = ['L', 'R'].find(S => rag.holds && rag.holds['lArm' + S] && rag.holds['lArm' + S].obj === g); if (!slung.has(n) && n !== 'wheel2') slung.set(n, { t: 0, S, p: g.position.clone(), q: g.quaternion.clone(), k: g.userData.k }); if (S) K.letGo(em, S); } };
  const stop = () => { drop(); act = ''; asked = false; t = 0; wait = em.calm ? rnd(9, 16) : rnd(2.2, 5); em.marks = {}; cut = true; em.vo.wait = rnd(0.1, 0.5); em.vo.g.k = em.vo.g.down = 0; };
  function begin(name, by) { if (em.calm && CALM[name]) name = CALM[name]; if (!MOVES[name]) return false;
    drop(); em.vo.g.k = em.vo.g.down = 0;
    act = last = name; asked = by; t = 0; em.marks = {}; cut = true; return true; }
  const next = () => { const from = em.calm ? CALM_IDLE : IDLE; if (!bag.length) { bag.push(...from.filter(n => MOVES[n])); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.length > 1 && bag[bag.length - 1] === last) bag.unshift(bag.pop()); } return bag.pop(); };
  function sling(dt) { for (const [n, s] of slung) { const g = T.get(n), u = (s.t += dt) / 0.36, sx = s.S === 'L' ? 1 : -1; if (u >= 1 || !s.S && u > 0.4) { g.visible = false; slung.delete(n); continue; } g.visible = true; g.scale.setScalar(em.kH);
    if (!s.S) { g.userData.in.scale.setScalar(max(0.01, s.k * (1 - u / 0.4))); continue; } const e = u * u * (3 - 2 * u); _v.set(sx * 0.42, 1.12, 0.02).multiplyScalar(2 * e * (1 - e)).addScaledVector(s.p, (1 - e) * (1 - e)).addScaledVector(_u.set(sx * 0.22, BENCH.y + 0.05, -0.34), e * e); g.position.copy(_v); g.quaternion.copy(s.q).premultiply(_q.setFromAxisAngle(X, -1.4 * e)); g.userData.in.scale.setScalar(max(0.01, s.k * (1 - ramp(u, 0.75, 1)))); } }
  // (the rag's tail: down, and behind wherever his hand's going)
  const was = v3(), tail = v3(0, -1, 0), swing = (dt) => { const g = T.get('rag'); if (!g.visible) { was.set(NaN, 0, 0); return; } _u.set(0, -1, 0); if (dt > 0 && was.x === was.x) _u.addScaledVector(_v.copy(g.position).sub(was).divideScalar(dt), -0.16); was.copy(g.position); tail.lerp(_u.setLength(1), 1 - exp(-dt * 11)).normalize(); g.userData.hang(_v.copy(tail).applyQuaternion(_q.copy(g.quaternion).invert())); };
  function step(dt, loud) {
    voice(em, dt, loud); const V = em.vo; if (V.on > 0) { if (!act) wait = max(wait, 1.4); else if (!asked && SHH[act] && V.k > 0.4) stop(); }      // (nobody starts on his tea in the middle of a sentence)
    if (!act) { if ((wait -= dt) <= 0) { const n = next(); if (n) begin(n, false); } } else { t += dt; if (t >= MOVES[act][0]) stop(); }
    em.t = t; em.dur = act ? MOVES[act][0] : 0; em.post = null; em.F = {}; em.used.clear(); em.fresh = true; em.shutUp = 0; headAt(em, em.eyes); const b = stand(em, dt), M = act && MOVES[act]; let H;
    if (M) H = M[1](em, t, b, M[0]); else { set(em, b); H = hang(em); talking(em, H, dt); face(em, {}); }
    for (const [n, g] of T) if (!em.used.has(n) && !slung.has(n)) g.visible = false; for (const S of ['L', 'R']) { const h = rag.holds && rag.holds['lArm' + S]; if (h && !h.out && !h.obj.visible) K.letGo(em, S); }
    { const v = V.k * (1 - em.shutUp), F = em.F; F.jaw = max(F.jaw || 0, 0.85 * V.j * v); F.brow = (F.brow || 0) + (0.12 * V.slow + 0.9 * V.n) * V.k; F.smile = max(F.smile || 0, 0.1); } ease.go(em, H, dt, cut); cut = false; elbows(rag); feet(em); em.out = H; rag.handsPre = pre;
    const k = rag.rig && rag.rig.skin && rag.rig.skin.face; if (k && em.st.blink) { em.st.blink = 0; if (k.bt < 0) k.nextBlink = 0; }
    rag.emoteFace = em.F; rag.animate(dt); rag.sync(); if (em.post) for (const f of em.post) f(); sling(dt); swing(dt); c.fx.position.set(em.b.x * 0.5, 0, em.b.z * 0.5);
  }
  // (his whole stage is worked out at its own size and at 0: nothing in his body or hands has to know how big he's drawn, or where)
  const inside = (f) => { const p = stage.parent; stage.parent = null; stage.position.y = 0; stage.scale.setScalar(1); stage.updateMatrixWorld(true); try { f(); } finally { stage.parent = p; stage.scale.setScalar(scale); stage.position.y = -low * scale; stage.matrixWorldNeedsUpdate = true; } };
  { const P = rag.mesh.geometry.attributes.position; let y0 = 9, y1 = 0; for (let i = 0; i < P.count; i++) { const y = P.getY(i); y0 = min(y0, y); y1 = max(y1, y); } low = y0; scale = 1 / (y1 - y0); }
  const D = {
    group, em, rag, things: T, MOVES,
    tick(dt, look, loud = 0) { if (dead) return; dt = clamp(dt || 0, 0, 0.1); if (look) { group.updateWorldMatrix(true, false); em.eye.copy(look); group.worldToLocal(em.eye).divideScalar(scale); em.isCar = em.eye.y < 1.2; } inside(() => step(dt, loud)); },
    act: (name) => !dead && ACTS.includes(name) && begin(name, true), busy: () => !!act && asked, doing: () => act,
    head(v = v3()) { group.updateWorldMatrix(true, false); rag.pos('head', v); v.y += 0.2 * em.kH; return group.localToWorld(v.multiplyScalar(scale)); },
    set hush(v) { em.quiet = !!v; }, get hush() { return em.quiet; }, get time() { return t; },
    dispose() { if (dead) return; dead = true; act = ''; off(); },
  };
  D.tick(0); await turn(); return D;
}
const headAt = (em, o) => { const b = em.b; return b ? o.set(b.x * 1.1 + b.ct * -0.5, 1.5 + b.y, 0.06 + b.z + b.cn * 0.5) : o; };

// HIS PICTURES ON THIS RENDERER. Over a game they're the game's own, up already. In the lobby (js/lobby3d.js) the renderer's the lobby's: if he's one of the people in it, his are up there, and they're
// shared; if he isn't, they're sent up for him here (a copy: a picture's own spare goes with the first renderer that takes it), off the game's while it still has its spare, or read again from the model
const overGame = (r) => !!window.RS && window.RS.renderer === r;
async function skinOn(r, rag, url, turn, gone) {
  if (overGame(r)) return () => {};
  let on = SKINS_ON.get(r); if (!on) SKINS_ON.set(r, on = { ours: new Map(), held: new Set(), used: () => new Set() }); const kept = on.ours.get('dylan') || {}, body = [].concat(rag.mesh.material)[0], mats = new Set(); rag.group.traverse(o => { for (const m of [].concat(o.material || [])) mats.add(m); });
  const SL = ['map', 'normalMap', 'alphaMap'], full = (t) => { const i = t && t.image; return !!i && t.userData.stand !== 1 && (t.isDataTexture ? !!i.data : !!i.width); }, was = SL.map(k => body[k]); let fresh = null;
  if (SL.some((k, i) => was[i] && !kept[k] && !full(was[i]))) { fresh = await skinsAgain(url, gone); if (!fresh) return null; await turn(true); } if (gone()) return null;
  for (let i = 0; i < 3; i++) { const t = was[i], k = SL[i]; if (!t || kept[k]) continue; const f = full(t) ? t : fresh[k]; if (!f) continue; const im = f.image, n = f.isDataTexture ? new THREE.DataTexture(im.data, im.width, im.height, f.format, f.type) : new THREE.Texture(im); for (const p of ['colorSpace', 'flipY', 'wrapS', 'wrapT', 'channel', 'magFilter', 'minFilter', 'generateMipmaps', 'rotation', 'anisotropy']) n[p] = f[p]; for (const p of ['offset', 'repeat', 'center']) n[p].copy(f[p]);
    n.userData = { ...t.userData }; n.onUpdate = sent(n, im.width, im.height); n.needsUpdate = true; kept[k] = n; }
  on.ours.set('dylan', kept); const mine = [...new Set(Object.values(kept))]; for (const t of mine) on.held.add(t);
  for (const m of mats) { let any = false; for (const s of ['map', 'emissiveMap', 'normalMap', 'alphaMap']) { const i = was.indexOf(m[s]); if (m[s] && i >= 0 && kept[SL[i]]) { m[s] = kept[SL[i]]; any = true; } } if (!any) continue;
    const f = m.onBeforeCompile, key = 'lob|' + m.customProgramCacheKey(); m.customProgramCacheKey = () => key; m.onBeforeCompile = function (sh, q) { f.call(this, sh, q); if (sh.uniforms.uDetail) { sh.uniforms.uDetail = { value: null }; sh.uniforms.uDetStr = { value: 0 }; } }; m.needsUpdate = true; }      // (ULTRA's cloth detail is a picture on the game's own renderer: off here, as in the lobby)
  for (const t of mine) { await turn(true); if (gone()) break; r.initTexture(t); }
  return () => { for (const t of mine) on.held.delete(t); const used = on.used(); if (mine.some(t => used.has(t))) return; const f = r.getContext().isContextLost() ? null : handsOf(r).tex; for (const t of mine) if (f && t.hasEventListener('dispose', f)) f({ target: t }); if (on.ours.get('dylan') === kept) on.ours.delete('dylan'); };
}
const sent = (n, width, height) => () => { n.source.data = { data: null, width, height }; };
