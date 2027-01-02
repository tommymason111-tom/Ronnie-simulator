// Locomotion for every body in the game (the squad, Tommy, punters, staff, other players, bots, your own body): standing,
// walking, jogging and sprinting, with starts, stops and turns, worked out from how people really move.
//
// It's the base layer: legs, hips and the trunk come from here every frame, and anything else (an emote, a seat, a
// punter's clip, a gun held up in Search & Destroy) can pose the arms, or the whole body, over the top of it.
//
// How it works
//  - One phase runs round a stride (0..1). The left foot lands at 0, the right at 0.5. Each foot is on the ground for the
//    first `duty` of its half of the cycle and in the air for the rest.
//  - A foot on the ground is LOCKED where it landed (in the world), and the leg reaches it with two-bone IK
//    (hip -> knee -> ankle), so nothing slides. It rolls heel -> flat -> ball the way a real foot does (the "three
//    rockers": the foot pivots on the heel after heel strike, the shin rolls over the flat foot, then the heel lifts and
//    it pivots on the ball until toe-off).
//  - A foot in the air swings from where it took off to where it will land. Where it lands is planned from the speed:
//    half a stance length ahead of where the hip will be, so the foot is under the body at mid-stance. Its path follows
//    the hip and knee angle curves of a real swing (so a sprint gets the heel kicked up behind and the knee driven high),
//    pinned to the exact take-off and landing spots.
//  - How fast the feet cycle (cadence) and how long they stay down (duty factor) come from tables of real speed data,
//    scaled for leg length (dynamic similarity), so a walk blends into a jog and a sprint with no pop.
//  - Everything that isn't a foot on the ground is A REAL PERSON'S (js/strides.js: one recorded stride walking, one jogging,
//    one running, as numbers over the stride): how far the hips go from side to side (2 cm), drop, turn, rise and surge, the
//    chest turning and leaning against them, the head nearly still, the arms, the thigh, knee and foot coming through, how the
//    foot rolls. Each is played at the step's own moment, blended by speed, and made smaller for a shorter stride, so the parts
//    keep their timing. (The owner, 1 January 2027: "the characters currently move weird side to side still when walking": it was
//    worked out from formulas, 4 to 7 cm each way for anybody broad, the hips dragged down 8 cm every step by feet planted too
//    far ahead.) tools/studio/gamewalk makes the numbers, films before and now, and measures anybody beside the recording.
//  - Everybody has the same walk underneath, on their own bones. A broad body's feet are a touch further apart; nobody waddles,
//    bounces or wobbles. Backwards is the walk run backwards; sideways the feet step apart and together and never cross.
//
// Where the numbers come from
//  - The body's and the legs' movement: recordings of a real person walking, jogging and running (the CMU motion capture
//    library, free to use), turned into the numbers of js/strides.js by tools/studio/gamewalk/make.py.
//  - How long and how quick the steps are (the tables below): walk-run transition near Froude number 0.5 (~2.1 m/s for a
//    0.9 m leg) and ~135-140 steps/min (R. McN. Alexander; Tudor-Locke et al. 2020); ~100-120 steps/min walking, ~160-170
//    jogging, ~180-200 fast running; stance from ~60% of a stride walking to ~40% jogging and under 30% sprinting (Novacheck,
//    Gait & Posture 7, 1998).
import * as THREE from 'three';
import { FLOOR } from './ragdoll.js';
import { WALK, JOG, RUN } from './strides.js';
import { ease, legFront, limb } from './jointrules.js';      // (how far a knee and an ankle go, for everybody)

const D = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const frac = (x) => x - Math.floor(x);
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const TOES = 34 * D, SOFTLY = 6 * D, tipped = (p) => SOFTLY * (Math.log1p(Math.exp((p - TOES) / SOFTLY)) - Math.log1p(Math.exp(-TOES / SOFTLY)));      // (a foot tipped p over its ball: how much of it the toes go up with)
const minJerk = (w) => w * w * w * (10 - 15 * w + 6 * w * w);       // (a foot in the air: sets off and arrives smoothly)

// ---- curves: [x, value, x, value, ...], a smooth curve through the points (flat at every peak and trough, so a peak in
// the data is a peak in the curve, never overshot) ----
function curve(pts, k = 1) {
  const n = pts.length / 2, xs = new Float64Array(n), ys = new Float64Array(n), ms = new Float64Array(n);
  for (let i = 0; i < n; i++) { xs[i] = pts[i * 2]; ys[i] = pts[i * 2 + 1] * k; }
  for (let i = 0; i < n; i++) {
    if (i === 0) ms[i] = (ys[1] - ys[0]) / (xs[1] - xs[0]);
    else if (i === n - 1) ms[i] = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]);
    else { const a = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]), b = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]); ms[i] = a * b <= 0 ? 0 : (ys[i + 1] - ys[i - 1]) / (xs[i + 1] - xs[i - 1]); }
  }
  return { xs, ys, ms, n };
}
export function ev(c, x) {
  const xs = c.xs, n = c.n; if (x <= xs[0]) return c.ys[0]; if (x >= xs[n - 1]) return c.ys[n - 1];
  let i = 0; while (x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * c.ys[i] + (t3 - 2 * t2 + t) * h * c.ms[i] + (-2 * t3 + 3 * t2) * c.ys[i + 1] + (t3 - t2) * h * c.ms[i + 1];
}
const mix3 = (w, r, s, run, spr) => w * (1 - run) + (r * (1 - spr) + s * spr) * run;
// ---- a recorded stride (js/strides.js): waves over the stride, and the leg at 64 moments of it ----
// (OFF: when a foot stops being held where it's planted: up on the tip of the shoe, a twentieth of a stride before the recording has it clear of the floor.
// Held till then it was 9 cm behind the recorded one as it came up, and trailed the whole swing)
const GAITS = [WALK, JOG, RUN], OFF = [WALK.duty - 0.045, JOG.duty - 0.025, RUN.duty - 0.02], HM = new Float64Array(11), MOM = 64;
// the waves' own values at a moment of the stride; then any channel's: what it does round its middle
function waves(ph) { const c = Math.cos(TAU * ph), s = Math.sin(TAU * ph); HM[0] = 1; HM[1] = c; HM[2] = s; for (let k = 3; k < 11; k += 2) { HM[k] = c * HM[k - 2] - s * HM[k - 1]; HM[k + 1] = s * HM[k - 2] + c * HM[k - 1]; } }
function wave(c) { let v = 0; for (let i = 1; i < c.length; i++) v += c[i] * HM[i]; return v; }
function moment(t, x) { x = (x - Math.floor(x)) * MOM; const i = Math.floor(x), f = x - i, a = t[(i + MOM - 1) % MOM], b = t[i % MOM], c = t[(i + 1) % MOM], d = t[(i + 2) % MOM]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
// the trunk's channels: turned (y), tipped (p), dropped (r): hips, chest, head; where the hips are; and the two arms'
const CHAN = ['py', 'pp', 'pr', 'cy', 'cp', 'cr', 'hy', 'hp', 'hr', 'x', 'y', 'z'], ARMC = ['fw', 'ou', 'el', 'cr'], ARMS = ['aL', 'aR'], newTrunk = () => ({ py: 0, pp: 0, pr: 0, cy: 0, cp: 0, cr: 0, hy: 0, hp: 0, hr: 0, x: 0, y: 0, z: 0 });
const _by = { x: 0, z: 0 }, _bk = newTrunk(), _arm = new Float64Array(4);

// ---- the tables ----
// Cadence (steps a minute) against speed (m/s, for a 0.9 m leg). Walking ~100-120, the walk-run change at ~2.1 m/s and
// ~135-140 steps/min, jogging ~160-170, fast running ~180-200.
export const CADENCE = curve([0, 70, 0.5, 82, 1.0, 102, 1.25, 110, 1.45, 116, 1.65, 124, 1.9, 137, 2.15, 145, 2.5, 150, 3.0, 156, 3.5, 161, 4.0, 172, 5.0, 196, 6.0, 210, 8.0, 240]);
// Duty factor (the part of a stride a foot is on the ground): ~0.6 walking (double support), dropping under 0.5 the moment
// it's a run (a flight phase), ~0.35 jogging, under 0.3 fast running.
export const DUTY = curve([0, 0.64, 1.0, 0.585, 1.45, 0.56, 1.9, 0.545, 2.15, 0.345, 2.5, 0.312, 3.0, 0.285, 3.4, 0.268, 4.0, 0.25, 5.0, 0.226, 6.5, 0.208]);
// (crouched (Search & Destroy): how far the hips sit back as they go down, for a body 1.68m tall)
const HALF = 0.55, FOOT_OUT = 60 * D, OUT = 5 * D, REACH = 0.992, FAR = 0.9985, CK_BACK = 0.1, CK_FRONT = 0.15, CK_BEHIND = 0.16, HIP_ROLL = 45 * D, ANKLE_UP = 25 * D, PI = Math.PI;

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _H = new THREE.Vector3(), _T = new THREE.Vector3(), _K = new THREE.Vector3(), _P = new THREE.Vector3(), _n = new THREE.Vector3(), _u = new THREE.Vector3(), _s = new THREE.Vector3();
const _X = new THREE.Vector3(1, 0, 0), _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1);
const _F = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const _rk = { x: 0, y: 0, z: 0 }, _rk2 = { x: 0, y: 0, z: 0, yaw: 0 }, _fk = { al: 0, up: 0 };
const LEG = ['uLegL', 'lLegL', 'uLegR', 'lLegR'], SIDES = ['L', 'R'], FOREARMS = ['lArmL', 'lArmR'], SHINS = ['lLegL', 'lLegR'];

function makeFoot(side) {
  return { side, stance: true, ph: 0, phL: 0, w: 0,
    px: 0, py: 0, pz: 0, pyaw: 0,                  // where it's planted (the ankle with the foot flat; x, z in the world as drawn)
    tip: 0, toe: 0, toe0: 0, was: null, Hx: 0, Hy: 0, Hz: 0, Hf: -9, ovx: 0, ovy: 0, ovz: 0, ovp: 0, new: false, dp: 0, dpT: 0, dpF: -1,
    tx: 0, ty: 0, tz: 0, tyaw: 0,                  // where it'll land
    x0: 0, y0: 0, z0: 0, pitch0: 0, ank0: 0,       // where it took off from
    ax: 0, ay: 0, az: 0, pitch: 0, fyaw: 0,        // this frame: the ankle, the foot's pitch (+ = toes down) and which way it points
    rigid: 0, ankRel: 0 };
}

export class Gait {
  // where the player is looking from (Character.update keeps it): a long way off, a body skips the second placing of its
  // legs each frame (a planted foot may shift by one frame's step there, never building up: not visible that far away)
  static eye = null;
  static onLand = null;      // (x, y, z, how fast: 1 a jog, 2 a sprint) a foot landing at a run
  constructor(c) {
    this.c = c; const r = this.r = c.rag; r.legIK = this;
    this.ph = 0.05; this.frame = -1; this.lastT = null; this.stride = 0; this.reset = true; this.hard = true;
    this.vx = 0; this.vz = 0; this.vb = 0; this.acc = 0; this.accL = 0; this.yawRate = 0; this.lastYaw = 0; this.lx = 0; this.lz = 0;
    this.run = 0; this.spr = 0; this.duty = 0.66; this.f = 0; this.moveW = 0; this.idleW = 1; this.heavy = 0; this.shift = 0; this.need = false;
    this.meas = 0; this.mvT = 0; this.lean = 0; this.brake = 0; this.push = 0; this.rise = 0; this.riseV = 0; this.flY = null; this.flX = 0; this.flZ = 0; this.over = 0; this.overF = -1; this.ov = 0; this.ovY = 0; this.turn = 0; this.turnW = 0; this.tb = false; this.ly = r.yaw || 0; this.bank = 0; this.back = 0; this.side = 0; this.fat = 0; this.armK = 0; this.pk = 0; this.reach = REACH; this.quick = 1; this.calm = 1; this.low = 0; this.high = 0; this.hem = { x: 0, z: 0, vx: 0, vz: 0, on: false }; this.gw = [1, 0, 0]; this.ga = [0, 0, 0]; this.tr = newTrunk(); this.still = true;
    this.feet = [makeFoot(1), makeFoot(-1)];
    this.wq = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
    this.written = false; this.curlF = -1;
    this.gk = undefined; this.geom();
  }
  // the leg's measurements, from the body's bind pose (and its feet, once the model's loaded)
  geom() {
    const r = this.r, P = r.parts, kH = r.height / 1.68; this.gk = r.footAxes;
    const pel = P.pelvis.def; this.pelA = pel.a.clone(); this.kH = kH;
    this.leg = ['L', 'R'].map((S) => {
      const u = P['uLeg' + S].def, l = P['lLeg' + S].def, fa = r.footAxes && r.footAxes['lLeg' + S];
      const ank = fa ? fa.ankle.clone() : l.b.clone(), sole = fa ? fa.sole : Math.min(0, l.b.y - 0.04 * kH);
      const fo = r.footAxes && r.footAxes['lLeg' + (S === 'L' ? 'R' : 'L')];
      // (a pair of feet are as long as each other: today's Ronnie's right heel, 4 mm off the floor in his scan, was measured 4.5 cm short, and his hips came down 2 cm on to it every stride)
      const heelZ = fa ? fo && fa.heel - fo.heel > 0.02 * kH ? fo.heel : fa.heel : ank.z - 0.055 * kH, ballZ = fa ? fa.ball : ank.z + 0.12 * kH;
      return { hip: u.a.clone(), knee: u.b.clone(), ank, L1: u.a.distanceTo(u.b), L2: l.a.distanceTo(ank),
        vT: u.b.clone().sub(u.a).normalize(), vS: ank.clone().sub(l.a).normalize(),
        heel: new THREE.Vector3(0, sole - ank.y, heelZ - ank.z), ball: new THREE.Vector3(0, sole - ank.y, ballZ - ank.z), foot: !!fa,
        joint: new THREE.Vector3(0, (fa && fa.ballY != null ? fa.ballY : sole + 0.03 * kH) - ank.y, ballZ - ank.z), tip: new THREE.Vector3(0, sole - ank.y, (fa ? fa.toe - 0.012 : ballZ + 0.07 * kH) - ank.z) };      // (joint: where the toes bend; tip: the front of the shoe)
    });
    this.legLen = this.leg[0].hip.y; this.Lg = this.leg[0].L1 + this.leg[0].L2; this.mid = this.leg[0].hip.clone().add(this.leg[1].hip).multiplyScalar(0.5); this.up0 = this.leg[0].ank.y + this.Lg - this.mid.y;      // (the middle of the hips; and how much higher they'd be with both legs right under them, straight)
    // (landing on its heel, a foot with a short heel has its ankle that much lower, and the leg has further to reach: it lands a little nearer, 1 to 3 cm, as a share
    // of the stride. Reached for as far as anybody's, the hips were pulled down a centimetre and a half after it, every step: Joe, Chloe, Aidan W, Lewis)
    this.near = clamp((0.108 * this.Lg - Math.abs(this.leg[0].heel.z)) * 0.9, 0, 0.035) / (WALK.S * this.Lg);
    this.norm = Math.sqrt(0.9 / Math.max(0.3, this.legLen));        // (dynamic similarity: a short leg at the same speed is going "faster")
  }
  // which way round the floor is at a point
  floorAt(x, z) { return FLOOR.at ? FLOOR.at(x, z) : 0; }

  // Run once a frame, from setIdlePose / walkPose (the first call in a frame moves things on; any more just pose again)
  // walking: the walk owns the trunk and arms (blend < 1 eases them in over whatever's posed already: another player's
  // body setting off from a fidget). Stood (setIdlePose), they're eased in by how fast they're really going
  update(dt, walking = false, blend = 1) {
    this.blend = clamp(blend, 0, 1);
    const r = this.r, c = this.c;
    if (r.footAxes !== this.gk) { this.geom(); this.reset = true; }
    if (dt == null) { const t = c.t || 0; dt = this.lastT == null ? 0 : clamp(t - this.lastT, 0, 0.1); this.lastT = t; } else this.lastT = c.t;
    if (this.frame !== r.frameNo) { this.frame = r.frameNo; this.advance(clamp(dt, 0, 0.1)); }
    this.poseBody(walking);
    this.solve();
    if (r.clips) r.clips.apply(this, dt);      // (a rigged body's motion-captured chest, head and arms: rig.js)
    if (r.holds || this.cw) this.carry(dt);
    if (r.anim2) { const h = r.armHang || (r.armHang = { f: 0, L: { q: new THREE.Quaternion(), k: 0 }, R: { q: new THREE.Quaternion(), k: 0 } }); h.f = r.frameNo; h.L.q.copy(r.pose.uArmL); h.R.q.copy(r.pose.uArmR); }      // (where his arms hang, or swing as he walks: js/tommyanim.js hung)
  }
  // a drink (or anything else kept upright as it's held: grips.js) carried the way people carry one, standing or on the
  // move: the upper arm hung a touch forward, the elbow bent about square, the forearm out in front and level, hardly
  // swinging. Left swinging with the walk, a forearm pointing at the floor had the wrist bent up to 70 degrees sideways
  // (further than a wrist goes) to keep the glass upright, the skin by it pulled apart. Eased in as it's taken,
  // out as it's let go; handed over to a one-off (eating, an emote) as that eases in
  carry(dt) {
    const r = this.r, P = r.pose, cw = this.cw || (this.cw = { L: 0, R: 0 }), one = r.clips && r.clips.cur && r.clips.cur !== 'eat' ? r.clips.curW || 0 : 0, h = this.heavy;
    for (const S of SIDES) {
      const hd = r.holds && r.holds['lArm' + S], on = hd && !hd.out && hd.spec && hd.spec.up && !(hd.opts && hd.opts.up === false) ? 1 : 0;
      cw[S] += (on - cw[S]) * Math.min(1, (dt || 0) * 8); if (cw[S] < 0.001) { cw[S] = 0; continue; }
      const sx = S === 'L' ? 1 : -1, ab = (10 + 28 * h) * D, k = cw[S] * 0.9 * (1 - one), U = r.parts['uArm' + S], L = r.parts['lArm' + S]; if (!U || !L || k < 0.001) continue;
      _q2.setFromUnitVectors(U.def.dir, _v.set(sx * Math.sin(ab), -Math.cos(ab), 0.3).normalize()); P['uArm' + S].slerp(_q2, k);
      _q2.setFromUnitVectors(L.def.dir, _v.set(sx * (0.05 + 0.2 * h), 0.1, 1).normalize()); P['lArm' + S].slerp(_q2, k);
    }
  }

  // the body's scale as drawn (a player's stage, a boss): the planning's done as drawn, the legs solved in the body
  scales() { const g = this.r.group, o = this._sc || (this._sc = [1, 1]); o[0] = g ? g.scale.x || 1 : 1; o[1] = g ? g.scale.y || 1 : 1; return o; }

  // how far out from the middle each foot lands, moving: as a person their size does (a broad body's legs are further apart), running nearly in a line. Stepping
  // sideways, each far enough to its own side that one comes up to the other and never crosses it
  outBy(wide, side) { const b = Math.max(WALK.wide * this.Lg, 0.58 * wide) * mix3(1, 0.5, 0.42, this.run, this.spr) + 0.02 * this.fat * this.kH; return b + Math.max(0, 0.065 * this.kH + 0.25 * this.stride - b) * side; }
  // (the legs turned to go sideways, and the hips only half as far: one hip's ahead of the other the way they're going, and its foot with it)
  hipAhead(foot) { return this.turn ? foot.side * Math.abs(this.leg[0].hip.x) * Math.sin(this.turn * HALF) * this.moveW : 0; }
  neutral(foot, rx, rz, yaw, out) {
    const leg = this.leg[foot.side > 0 ? 0 : 1], kH = this.kH, h = this.heavy, run = this.run, mw = this.moveW, wide = Math.abs(leg.ank.x);
    const on = this.outBy(wide, this.side);
    const x = foot.side * (wide + 0.01 * kH + 0.07 * h * kH + (on - wide - 0.01 * kH - 0.07 * h * kH) * mw);
    const z = leg.ank.z + (this.mid.z - leg.ank.z) * mw + (foot.side > 0 ? CK_FRONT : -CK_BEHIND) * kH * clamp(this.c.crouchK || 0, 0, 1) * (1 - mw) + this.hipAhead(foot);      // (down in a crouch, one foot's put out in front, flat, and the other behind, up on its ball: side by side, both ankles would have to bend twice as far as they go)
    const [sx] = this._s;
    const s = Math.sin(yaw), cy = Math.cos(yaw);
    out.x = rx + (x * cy + z * s) * sx; out.z = rz + (-x * s + z * cy) * sx;
    out.yaw = yaw + foot.side * (0.12 * h * (1 - mw) + OUT * mw * (1 - run * 0.6));
    return out;
  }

  doReset() {
    const r = this.r; this.reset = false; this._s = this.scales(); if (this.hard) this.turn = this.turnW = this.yo = 0; this.ly = r.yaw + this.turn;
    for (const f of this.feet) {
      const n = this.neutral(f, r.root.x, r.root.z, this.ly, _rk);
      f.px = f.tx = f.ax = n.x; f.pz = f.tz = f.az = n.z; f.pyaw = f.tyaw = f.fyaw = n.yaw;
      f.py = f.ty = f.ay = this.floorAt(n.x, n.z) + 0.02 + this.leg[0].ank.y; f.stance = true; f.pitch = 0; f.w = 0;
    }
    this.lx = r.root.x; this.lz = r.root.z; this.lastYaw = r.yaw;
    // (only the feet are put back under them: how fast they were going, and so how the arms and trunk move, carries on
    // smoothly. Another player catching up after a stall jumps a metre or two, and their arms snapped down to their sides)
    if (this.hard) { this.ph = 0.05; this.vx = this.vz = this.vb = 0; this.idleW = 1; this.moveW = 0; this.stride = 0; this.still = true; this.hard = false; }
  }

  // ---- moving on: speed, the phase, the feet ----
  advance(dt) {
    // (how far the hips were lowered last frame, as it was drawn, and how fast they were coming back up)
    this.dropFall = Math.max(0, ((this.dropFinal || 0) - (this.dropPrev || 0)) / Math.max(1e-3, this.dtLast || dt)); this.dropRise = Math.max(0, ((this.dropPrev || 0) - (this.dropFinal || 0)) / Math.max(1e-3, this.dtLast || dt));
    this.dtLast = dt; this.dropPrev = this.dropFinal || 0;
    const r = this.r, c = this.c, root = r.root;
    this._s = this.scales(); const [sx, sy] = this._s;
    // (the way they'll be facing when they're drawn: the squad are turned to you, then back to the way they're going, in every picture (character.js turnTo, faceTheWay), and
    // this comes between the two. Gone by as it stood, up to 30 degrees out, they walked straight ahead with their hips turned 40 degrees to one side)
    this.uy = r.yaw; this.fy = r.yaw + (this.yo || 0);
    const jump = Math.hypot(root.x - this.lx, root.z - this.lz);
    // (placed somewhere new, getting up or sat down: start again stood still; only a jump on its own (another player's body
    // catching up after a stall) keeps how fast they were going)
    if (r.mode !== 'anim' || !r._lastP || c.seated) this.hard = true;
    if (this.reset || this.hard || jump > 1.2 * sx) this.doReset();
    // how fast and which way: what they're asked to walk at (the squad), or else how far they really went (other players)
    // (what they're asked to walk at is exact, unless they're not really getting there: walking into a wall or a table,
    // where the feet would otherwise stride along on the spot)
    let vx = this.vx, vz = this.vz; const mv = r.anim2 && c.loco ? c.loco.mv : r.moveVel;      // (Tommy: how his movement controller really moves him, not what's asked of it: js/tommyanim.js)
    if (dt > 0) { vx = (root.x - this.lx) / dt; vz = (root.z - this.lz) / dt; }
    // (how fast they really went, smoothed over a few frames: one frame's movement over the next frame's time is noisy
    // when frame times vary)
    if (dt > 0) this.meas += (Math.hypot(vx, vz) - this.meas) * (1 - Math.exp(-dt / 0.25));
    const m2 = mv ? mv.x * mv.x + mv.z * mv.z : 0;
    if (m2 > 1e-6 && (this.meas > 0.4 * Math.sqrt(m2) || this.mvT < 0.4)) { vx = mv.x; vz = mv.z; }
    this.mvT = m2 > 1e-6 ? (this.mvT || 0) + dt : 0;
    const k = dt > 0 ? 1 - Math.exp(-dt / 0.1) : 0;
    this.vx += (vx - this.vx) * k; this.vz += (vz - this.vz) * k;
    this.lx = root.x; this.lz = root.z;
    // UP AND DOWN A STEP: the floor under them is 10 cm higher in the next picture, and the whole body was with it. So they're where they were, and go up (or down) over the
    // next half a step, as the leg straightens: rise, how far off the floor's own height they still are
    { const f = this.floorAt(r.root.x, r.root.z), jump = this.flY == null || this.reset || Math.abs(f - this.flY) > 0.45 || Math.abs(r.root.x - this.flX) + Math.abs(r.root.z - this.flZ) > 0.8; if (jump) this.rise = this.riseV = 0; else this.rise += this.flY - f; this.flY = f; this.flX = r.root.x; this.flZ = r.root.z;
      // (going down, they sink as the foot goes down to the next one, and aren't left hanging off it: to: the lower of the two)
      let to = 0; if (FLOOR.at) for (const ft of this.feet) { const u = ft.stance ? 1 : ft.tx ? sstep(0.1, 0.7, ft.w) : 0; if (!u) continue; const d = (ft.stance ? this.floorAt(ft.px, ft.pz) : this.floorAt(ft.tx, ft.tz)) - f; if (d < 0 && d > -0.45) to = Math.min(to, d * u); }
      if (this.rise || this.riseV || to) { const W = 11, x = this.rise - to, g = this.riseV + W * x, e = Math.exp(-W * dt); this.riseV = (this.riseV - W * g * dt) * e; this.rise = to + (x + g * dt) * e; if (!to && Math.abs(this.rise) < 1e-4 && Math.abs(this.riseV) < 1e-3) this.rise = this.riseV = 0; } }
    if (dt > 0) { const yr = wrap(this.fy - this.lastYaw) / dt; this.yawRate += (clamp(yr, -8, 8) - this.yawRate) * (1 - Math.exp(-dt / 0.15)); }
    this.lastYaw = this.fy;
    const vd = Math.hypot(this.vx, this.vz), vb = vd / sx, vn = vd / sy * this.norm;
    if (dt > 0) { const a = (vb - this.vb) / dt; this.acc += (clamp(a, -12, 12) - this.acc) * (1 - Math.exp(-dt / 0.2)); const b = clamp(-a, 0, 14); this.brake += (b - this.brake) * (1 - Math.exp(-dt / (b > this.brake ? 0.04 : 0.1))); const u = clamp(a, 0, 14); this.push += (u - this.push) * (1 - Math.exp(-dt / (u > this.push ? 0.03 : 0.12))); }      // (brake: how hard they're slowing, known quickly: where the next foot goes hangs on it)
    // (the shirt's hem carries on by half a centimetre as they stop dead, and settles: js/rig.js syncSkin 5. Nothing else about clothes moves on its own, and going steadily it's exactly nought)
    { const h = this.hem, d = dt > 0 && vb < this.vb - 0.6 * dt ? Math.min(1, (this.vb - vb) / dt * 0.16) * 0.0055 * this.kH * sstep(0.9, 0.3, vb) : 0; if (d || h.on) { const tx = vd > 1e-3 ? this.vx / vd * d : 0, tz = vd > 1e-3 ? this.vz / vd * d : 0, n = Math.ceil(Math.min(dt, 0.1) * 120), q = Math.min(dt, 0.1) / Math.max(1, n);
      for (let i = 0; i < n; i++) { h.vx += (170 * (tx - h.x) - 13 * h.vx) * q; h.vz += (170 * (tz - h.z) - 13 * h.vz) * q; h.x += h.vx * q; h.z += h.vz * q; } h.on = d > 0 || Math.abs(h.x) + Math.abs(h.z) > 5e-5 || Math.abs(h.vx) + Math.abs(h.vz) > 1e-3; if (!h.on) h.x = h.z = h.vx = h.vz = 0; r.hem = h; } }
    this.vb = vb; this.vn = vn;
    // (going backwards, how much (eased): a foot then lands on its ball and leaves from its heel, the walk's roll run backwards.
    // Rolled as walking forwards, the foot out in front was tipped onto its toes past what the ankle bends, and slid)
    // GOING SIDEWAYS OR CORNERWISE, people turn their hips and legs to go that way and keep their chest and eyes to the front: up to 60 degrees of it (and no foot points further than that off the way they face, FOOT_OUT), half in
    // the hips and half at the top of the legs, so what's left is nearly a walk, or a jog, forwards (or backwards). Kept square to the front, full speed sideways
    // was star jumps: the feet a metre apart, five steps a second. Slow, it's a plain side step
    { const on = vb > 0.15 ? sstep(0.35, 1.0, vb) * (1 - clamp(c.crouchK || 0, 0, 1)) : 0; let w = 0; if (on > 0) { const a = wrap(Math.atan2(this.vx, this.vz) - this.fy), m = Math.abs(a); if (m > 1.9) this.tb = true; else if (m < 1.45) this.tb = false; w = clamp(this.tb ? wrap(a - PI) : a, -FOOT_OUT, FOOT_OUT) * on; }
      // (and the body coming round after them - the squad's do, round a corner - comes round to where the legs are: they don't go on round ahead of it)
      { const y = wrap(this.fy - (this.tyaw ?? this.fy)), k = (v) => (v * y > 0 ? v - Math.sign(v) * Math.min(Math.abs(v), Math.abs(y)) : v); this.tyaw = this.fy; this.turn = k(this.turn); this.turnW = k(this.turnW); }
      this.turnW += (w - this.turnW) * (dt > 0 ? 1 - Math.exp(-dt / 0.07) : 0); this.turn += (this.turnW - this.turn) * (dt > 0 ? 1 - Math.exp(-dt / 0.09) : 0); if (Math.abs(this.turn) < 1e-4 && !w) this.turn = 0; this.ly = this.fy + this.turn; }
    if (vb > 0.15) this.back += (sstep(0.2, 0.6, -(this.vx * Math.sin(this.ly) + this.vz * Math.cos(this.ly)) / vd) - this.back) * (dt > 0 ? 1 - Math.exp(-dt / 0.15) : 0);
    const g = c.cfg && c.cfg.body && c.cfg.body.girth || 1;
    this.heavy = clamp(Math.max(r.fat || 0, c.heavy || 0, (g - 1.1) * 1.8), 0, 1);
    this.reach = REACH + (FAR - REACH) * this.moveW;      // (how straight a leg goes, of its whole length: a knee just off straight standing, a shade straighter as it reaches out to land)
    this.fat = clamp(Math.max(r.fat || 0, c.heavy || 0), 0, 1);      // (grown, a stage at a time, or a boss: not how somebody's made)
    // (walk / jog / sprint by speed, eased: a speed that jumps about (another player's after a stall) never snaps the arms)
    // (setting off hard, they're running from the first step: where their speed's got to in a tenth of a second. Still walking, at a jogger's speed, they strode out and the hips dropped 5 cm)
    const go = sstep(3, 8, this.push), kb = dt > 0 ? 1 - Math.exp(-dt / (0.2 - 0.14 * go)) : 0, vr = vn + 0.1 * this.push * go * this.norm / sy;
    this.run += (sstep(1.9, 2.15, vr) - this.run) * kb; this.spr += (sstep(3.4, 4.8, vn) - this.spr) * (dt > 0 ? 1 - Math.exp(-dt / 0.2) : 0);
    this.moveW += (sstep(0.05, 0.55, vb) - this.moveW) * (dt > 0 ? 1 - Math.exp(-dt / 0.12) : 0);
    // (and how much of it's sideways, and which way: eased, as going backwards is)
    if (vb > 0.15) { const lv = Math.abs(this.vx * Math.cos(this.ly) - this.vz * Math.sin(this.ly)) / vd; this.side += (sstep(0.5, 0.95, lv) - this.side) * (dt > 0 ? 1 - Math.exp(-dt / 0.15) : 0); }
    // heavier: shorter, quicker steps (the same speed); sideways too
    let f = ev(CADENCE, vn) / 120 * this.norm * (1 + 0.12 * this.fat + 0.9 * this.side + (0.14 + 0.12 * this.run) * this.back);      // (backwards too)
    this.duty = clamp(ev(DUTY, vn) * (1 - 0.08 * this.side), 0.2, 0.7);
    const feet = this.feet, anySwing = !feet[0].stance || !feet[1].stance;
    // (a planted foot pivots on its ball as the body turns over it: never more than ~40 degrees off the way the body faces.
    // Left where it was through a quick turn (or a body turned round on the spot by whatever it's doing), it pointed
    // back the way they'd come and its knee, which follows the foot, twisted round behind the leg)
    for (const ft of feet) if (ft.stance) { const t = this.turn, tw = wrap(ft.pyaw - this.ly), tn = clamp(tw, Math.max(-0.7, -FOOT_OUT - t), Math.min(0.7, FOOT_OUT - t)); if (Math.abs(tw - tn) > 1e-6) { const ny = this.ly + tn;
      // (round its ball, which stays put, as a real foot pivots; round the ankle the whole foot slid 1cm a frame)
      { const bz = this.leg[ft.side > 0 ? 0 : 1].ball.z * (this._s || this.scales())[0];
        ft.px += bz * (Math.sin(ft.pyaw) - Math.sin(ny)); ft.pz += bz * (Math.cos(ft.pyaw) - Math.cos(ny)); }
      ft.pyaw = ny; ft.tyaw = ft.pyaw; } }
    // stood still: only step when a foot's been left behind (turning on the spot, a shove) or one's still in the air
    let err = 0;
    // (a foot they've stopped on, up to 20 cm out in front of them, stays where it is, as people stand when they've stopped: it was picked up again and put back)
    if (vb < 0.3) for (const ft of feet) { const n = this.neutral(ft, root.x, root.z, this.ly, _rk), dx = ft.px - n.x, dz = ft.pz - n.z, fw = (dx * Math.sin(this.ly) + dz * Math.cos(this.ly)) / sx / this.kH, sd = (dx * Math.cos(this.ly) - dz * Math.sin(this.ly)) / sx / this.kH, z = fw > 0 && !((c.crouchK || 0) > 0.02) ? Math.max(0, fw - 0.14) : fw; err = Math.max(err, Math.hypot(sd, z), Math.abs(wrap(n.yaw - ft.pyaw)) * 0.25); }
    { const ck = c.crouchK || 0; if (Math.abs(ck - (this.ckL || 0)) > 0.02) { this.ckL = ck; this.ckT = 1.2; } else if (this.ckT > 0) this.ckT -= dt; }
    const was = this.still; this.need = vb > 0.07 || anySwing || err > (this.ckT > 0 ? 0.03 : 0.13);        // (just gone down or got up: both feet to where they belong for it, not left half way)
    if (this.need && vb < 0.45) f = Math.max(f, 0.85);        // (a step on the spot is a brisk one)
    // (setting off from standing: straight into a step, with the foot that's further behind, as a person does. It was wherever in the stride they'd
    // last stopped, and they slid off for up to half a stride before a foot came up)
    this.still = !this.need;
    if (was && this.need && !anySwing) { const a = vb > 0.07 ? Math.atan2(this.vx, this.vz) : this.ly, sn = Math.sin(a), cs = Math.cos(a), at = (q) => q.px * sn + q.pz * cs, far = (q) => { const n = this.neutral(q, root.x, root.z, this.ly, _rk); return Math.hypot(n.x - q.px, n.z - q.pz) + 0.25 * Math.abs(wrap(n.yaw - q.pyaw)); };
      const L = vb > 0.07 ? at(feet[0]) < at(feet[1]) - 0.01 : far(feet[0]) > far(feet[1]); this.ph = frac((L ? 0 : 0.5) + this.duty - 0.03); }
    // (stopped with a foot left behind: it's brought up at once, not when its turn comes round)
    const hurry = this.need && vb < 0.3 && (anySwing || err > 0.13) ? anySwing ? 1.5 : 2.5 : 1;
    this.f = f;
    // (and a planted foot's turn to lift comes when the body's gone as far past it as it ever goes, whatever they're doing: setting off, or speeding up, the
    // steps come quicker till the feet have caught up. Going steadily it's the same thing. Left to the clock, the first step was left so far behind that the hips dropped 4 cm)
    let q = 1; if (vb > 0.15 && this.stride > 0.05) { const end = (this.duty - this.share()) * this.stride * sx; for (const ft of feet) if (ft.stance) { const p = frac(this.ph + (ft.side > 0 ? 0 : 0.5)), nn = this.side > 0.01 ? this.neutral(ft, root.x, root.z, this.ly, _rk) : null, gone = -((ft.px - root.x) * this.vx + (ft.pz - root.z) * this.vz) / vd + (nn ? ((nn.x - root.x) * this.vx + (nn.z - root.z) * this.vz) / vd * this.side : 0) + (this.turn ? this.hipAhead(ft) * sx * (Math.sin(this.ly) * this.vx + Math.cos(this.ly) * this.vz) / vd * (1 - this.side) : 0), left = this.duty - p; if (left > 0.01) q = Math.max(q, left * this.stride * sx / Math.max(0.12 * this.stride * sx, end - gone)); } }
    this.quick += (Math.max(hurry, q > 1.06 ? Math.min(q, 2) : 1) - this.quick) * (dt > 0 ? 1 - Math.exp(-dt / 0.05) : 0);
    this.dph = this.need ? f * this.quick * dt : 0; if (this.need) this.ph = frac(this.ph + this.dph);
    this.idleW += ((vb < 0.07 && !anySwing ? 1 : 0) - this.idleW) * (dt > 0 ? 1 - Math.exp(-dt / 0.2) : 0);
    // the stride they're taking, in their own legs, against the recorded ones: everything in a stride is that much smaller, or bigger
    this.stride = vb / Math.max(0.3, f); const sl = this.stride / this.Lg; this.gw[0] = 1 - this.run; this.gw[1] = this.run * (1 - this.spr); this.gw[2] = this.run * this.spr;
    this.ga[0] = clamp(sl / WALK.S, 0, 1.18); this.ga[1] = clamp(sl / JOG.S, 0, 1.15); this.ga[2] = clamp(sl / RUN.S, 0, 1.2);
    // (sd is never over 1: dead sideways it came out a rounding hair over, the square root below had no answer, and the body was gone for good)
    // (stepping out to the side, or cornerwise, a leg reaches further than it does ahead: the hips ride that much lower, steadily, rather than being hauled down each step)
    { const w = Math.abs(this.leg[0].ank.x), hx = Math.abs(this.leg[0].hip.x), L1 = (0.988 - 0.045 * this.side) * this.Lg, h = (x, z) => L1 - Math.sqrt(Math.max(0.2 * L1 * L1, L1 * L1 - x * x - z * z)), sd = vd > 1e-3 ? Math.min(1, Math.abs(this.vx * Math.cos(this.ly) - this.vz * Math.sin(this.ly)) / vd) : 0, A = this.share() * this.stride, o = this.outBy(w, this.side) - hx, x = sd * A + o, z2 = Math.sqrt(1 - sd * sd) * A;
      this.low += ((sd > 0.02 ? Math.max(0, h(Math.max(0, x), z2) - h(Math.abs(this.outBy(w, 0) - hx), A)) : 0) + this.gw[0] * Math.max(0, this.ga[0] - 1) * 0.12 * this.Lg - this.low) * (dt > 0 ? 1 - Math.exp(-dt / 0.15) : 0); }
    // (stopping, the hips come up to where they stand no quicker than the feet come in under them)
    this.high += (Math.min(1, this.ga[0]) - this.high) * (dt > 0 ? 1 - Math.exp(-dt / (this.ga[0] < this.high ? 0.28 : 0.08)) : 0);
    this.amp = this.gw[0] * this.ga[0] + this.gw[1] * this.ga[1] + this.gw[2] * this.ga[2]; this.pk = clamp(0.3 + 0.7 * this.amp, 0, 1.05);
    this.armK = this.moveW * (this.run + (1 - this.run) * clamp(0.2 + 0.8 * this.ga[0], 0, 1)) * (1 - 0.45 * this.side) * Math.abs(1 - 2 * this.back * (1 - 0.15));
    // leaning into a speed-up, back out of a slow-down, a little; into a turn taken at speed (v·ω/g: a few degrees walking)
    this.accL += (clamp(Math.atan(this.acc / 9.81) * 0.3, -0.06, 0.1) * (1 - this.back) * (1 - this.side) - this.accL) * (dt > 0 ? 1 - Math.exp(-dt / 0.18) : 0);
    { const b = 0.05 + 0.17 * this.run; this.bank += (clamp(vb * this.yawRate / 9.81 * 0.55, -b, b) * this.moveW - this.bank) * (dt > 0 ? 1 - Math.exp(-dt / 0.15) : 0); }
    this.lean += (this.accL * this.moveW - this.lean) * (dt > 0 ? 1 - Math.exp(-dt / 0.1) : 0);
    // (where each ankle was from its own hip as it was last drawn, and how fast that was changing: a foot coming up off the floor carries on from there)
    for (const ft of feet) { const o = ft.was; if (!o) { ft.was = { x: 0, y: 0, z: 0, p: 0, vx: 0, vy: 0, vz: 0, vp: 0, f: -9 }; continue; } const on = dt > 0 && jump < 1.2 * sx && r.frameNo - ft.Hf < 3 && ft.Hf === o.f + 1, x = ft.ax - ft.Hx, y = ft.ay - ft.Hy, z = ft.az - ft.Hz, q = this.dtWas || 0.016;
      o.vx = on ? (x - o.x) / q : 0; o.vy = on ? (y - o.y) / q : 0; o.vz = on ? (z - o.z) / q : 0; o.vp = on ? (ft.pitch - o.p) / q : 0; o.x = x; o.y = y; o.z = z; o.p = ft.pitch; o.f = ft.Hf; } this.dtWas = Math.max(1e-3, dt);
    const Tst = this.duty / Math.max(0.3, f);
    for (const ft of feet) {
      const phf = frac(this.ph + (ft.side > 0 ? 0 : 0.5)), prev = ft.ph; ft.ph = phf;
      if (ft.stance) {
        // at full stretch behind (the hips would have to drop to keep it down) or left behind altogether: up it comes now,
        // as a real leg does when it runs out of reach (so a fast run spends less of its stride on the ground)
        const far = ft.stretch || Math.hypot(ft.px - root.x, ft.pz - root.z) / sx > (this.leg[0].L1 + this.leg[0].L2) * 1.05;
        // (a planted foot the body has turned well away from (over ~60 degrees: a sharp turn) is stepped round now, while
        // the other's down, never left pointing back with its knee twisted round behind)
        // (or one left out to the side of where it belongs, the body having turned or been pushed off it: the leg splayed)
        const nn = this.neutral(ft, root.x, root.z, this.ly, _rk2), lat = ((ft.px - nn.x) * Math.cos(this.ly) - (ft.pz - nn.z) * Math.sin(this.ly)) / sx;
        const other = feet[ft.side > 0 ? 1 : 0], twisted = other.stance && (Math.abs(wrap(ft.pyaw - this.ly)) > 0.5 || Math.abs(lat) > (0.16 + 0.12 * sstep(0.3, 0.8, vb)) * this.kH + 0.6 * this.stride * sstep(0.1, 0.6, Math.abs(this.vx * Math.cos(this.ly) - this.vz * Math.sin(this.ly)) / Math.max(0.1, vd)));
        // (Tommy: never lifted with too little of the stride left to swing in (under ~0.15 of it): late in the stride it
        // waits for the next one, unless it's at full stretch. Lifted at 0.96 the foot flew to where it lands in 2 frames)
        const late = r.anim2 && phf > 0.85 && !far;
        if ((this.need || twisted) && (phf >= this.duty || far || twisted) && !late) this.lift(ft, phf);
      } else {
        const wrapped = phf < prev - 0.3;
        ft.w = wrapped ? 1 : Math.max(ft.w, clamp((phf - ft.phL) / Math.max(0.05, 1 - ft.phL), 0, 1));
        if (ft.w < (this.brake > 0.8 ? 0.97 : 0.85)) this.target(ft, phf, f, Tst);
        // (which way it swings, turned to over a few frames, not flipped in one: setting off with a foot in the air, its
        // swing went from towards where it was stepping to the way they set off all at once and the shin popped 6-10cm)
        { const a = this.swingAng(ft); ft.sdA = ft.sdA == null ? a : ft.sdA + wrap(a - ft.sdA) * (dt > 0 ? 1 - Math.exp(-dt / 0.06) : 0); }
        if (ft.w >= 1) this.land(ft);
      }
    }
  }
  lift(ft, phf) { ft.stance = false; ft.phL = clamp(phf - Math.min(this.dph || 0, 0.06), 0, 0.97); ft.w = clamp((phf - ft.phL) / (1 - ft.phL), 0, 0.5); ft.x0 = ft.ax; ft.y0 = ft.ay; ft.z0 = ft.az; ft.pitch0 = ft.pitch; ft.toe0 = ft.toe || 0; ft.ank0 = ft.ankRel; this.target(ft, phf, this.f, this.duty / Math.max(0.3, this.f)); ft.sdA = this.swingAng(ft, true); ft.dyw = wrap(ft.tyaw - ft.pyaw);
    // (it came up during this picture, not at the start of the next one: held where it was for a picture, the whole leg jolted every step. So it starts from where
    // it was, from its own hip, the last time they were drawn, going as fast as it was going: o0 and ov, what that is over the swing's own start)
    const i = ft.side > 0 ? 0 : 1, sx = this._s[0], o = ft.was, e = 0.03, Ts = (1 - ft.phL) / Math.max(0.3, this.f) * e; this.swingPoint(ft, i, e, _P); const hp = this._hip, x1 = _P.x, y1 = _P.y, z1 = _P.z; this.swingPoint(ft, i, 0, _P);
    if (o && o.f >= 0 && this.r.frameNo - o.f < 3) { ft.o0x = o.x - (_P.x - hp.x); ft.o0y = o.y - (_P.y - hp.y); ft.o0z = o.z - (_P.z - hp.z); ft.ovx = clamp(o.vx - (x1 - _P.x) / Ts, -3, 3); ft.ovy = clamp(o.vy - (y1 - _P.y) / Ts, -2, 2); ft.ovz = clamp(o.vz - (z1 - _P.z) / Ts, -3, 3); ft.ovp = clamp(o.vp - (this.roll(e, true) - this.roll(0, true)) / Ts, -12, 12); }
    else { const hy = hp.y - this.dropMin(), dx = (ft.ax - hp.x) / sx, dy = ft.ay - hy, dz = (ft.az - hp.z) / sx, k = Math.min(1, (this.leg[i].L1 + this.leg[i].L2) * 0.995 / Math.hypot(dx, dy, dz)); ft.o0x = hp.x + dx * k * sx - _P.x; ft.o0y = hy + dy * k - _P.y; ft.o0z = hp.z + dz * k * sx - _P.z; ft.ovx = ft.ovy = ft.ovz = ft.ovp = 0; } }
  // which way a foot swings (an angle: sin, cos = x, z): towards where it'll land stepping on the spot, the way they're
  // going once they're moving, blended between the two by speed (it switched at 0.25 m/s)
  // (stepping on the spot, whether it's far enough to swing towards is settled as it lifts: the landing place drifting past 5cm part way
  // turned the swing right round from forwards to backwards, and the shin was thrown 11cm out sideways in a frame, 2 January 2027)
  swingAng(ft, up) {
    const ex = ft.tx - ft.x0, ez = ft.tz - ft.z0, l = Math.hypot(ex, ez), on = l > 0.05 * this.kH; if (up || ft.toLand == null) ft.toLand = on;
    const aS = !ft.toLand ? this.ly : on || up || ft.sdA == null ? Math.atan2(ex, ez) : ft.sdA;
    const kv = sstep(0.1, 0.4, this.vb); if (kv <= 0 || Math.hypot(this.vx, this.vz) < 1e-6) return aS;
    return aS + wrap(Math.atan2(this.vx, this.vz) - aS) * kv;
  }
  // the swinging ankle w of the way through its swing, by the swing curves, from where the hip is now (x, z as drawn)
  swingPoint(ft, i, w, out) {
    const r = this.r, P = r.pose, root = r.root, sx = this._s[0], leg = this.leg[i], yaw = r.yaw, sn = Math.sin(yaw), cs = Math.cos(yaw);
    _H.copy(leg.hip).sub(this.pelA).applyQuaternion(P.pelvis).add(this.pelA);
    const sz = r.shiftZ || 0, sw = r.swayX || 0, by = 0.02 + r.bob + this.floorAt(root.x, root.z);
    const hx = sn * sz + cs * sw + _H.x * cs + _H.z * sn, hz = cs * sz - sn * sw - _H.x * sn + _H.z * cs;
    // which way it swings: the way they're going (or towards where it'll land, stepping on the spot), eased (swingAng)
    const sa = ft.sdA != null ? ft.sdA : this.swingAng(ft), dx = Math.sin(sa), dz = Math.cos(sa);
    const ls = Math.sin(this.ly), lc = Math.cos(this.ly), amp = clamp(this.amp, 0.3, 1.1) * (0.4 + 0.6 * Math.max(0, dx * ls + dz * lc)), bk = this.back;
    this.swingFK(w, leg, amp, _fk); let ox = dx * _fk.al, oz = dz * _fk.al, up = _fk.up;
    // (backwards, a leg comes through as it does forwards, run backwards: off the heel in front of them, down on the ball behind)
    if (bk > 0.001) { this.swingFK(1 - w, leg, clamp(this.amp, 0.3, 1), _fk); ox += (ls * _fk.al - ox) * bk; oz += (lc * _fk.al - oz) * bk; up += (_fk.up - up) * bk; }
    const hp = this._hip || (this._hip = { x: 0, y: 0, z: 0 }); hp.x = root.x + hx * sx; hp.y = by + _H.y; hp.z = root.z + hz * sx;
    out.x = hp.x + ox * sx; out.z = hp.z + oz * sx; out.y = hp.y + up;
    return out;
  }
  land(ft) {
    ft.stance = true; ft.new = true; ft.w = 0; ft.up = 0; ft.upF = -1; ft.px = ft.tx; ft.pz = ft.tz; ft.py = ft.ty; ft.pyaw = ft.tyaw;
    // (a running foot near you kicks up a little dust: main.js's puffs)
    const e = Gait.eye; if (Gait.onLand && this.run > 0.45 && e && Math.abs(ft.px - e.x) + Math.abs(ft.pz - e.z) < 16) Gait.onLand(ft.px, this.floorAt(ft.px, ft.pz), ft.pz, this.run + this.spr);
  }
  // how far they'll have gone in t seconds, round the corner they're turning, and slowing as they are (stopping, the last step's a short one)
  onBy(t) { const b = this.brake, v = Math.max(0.02, this.vb - 0.1 * b), k = sstep(0.8, 2.5, b);      // (vb's a tenth of a second behind)
    if (k > 0 && t > 0) t += ((t < v / b ? v * t - 0.5 * b * t * t : v * v / (2 * b)) / Math.max(0.05, this.vb) - t) * k; const th = clamp(this.yawRate * (t * 0.5 + 0.1), -1.1, 1.1) * sstep(0.3, 0.8, this.vb), c = Math.cos(th) * t, s = Math.sin(th) * t; _by.x = this.vx * c + this.vz * s; _by.z = this.vz * c - this.vx * s; return _by; }
  // how much of a stride ahead of the middle of the hips a foot lands
  share() { const g = this.gw, land = g[0] * (WALK.land - this.near) + g[1] * JOG.land + g[2] * RUN.land, l = land + (this.duty * 0.7 - 1.4 * land) * this.back; return l + (this.duty * 0.5 - l) * this.side; }
  // where the foot in the air will land
  target(ft, phf, f, Tst) {
    const r = this.r, tr = Math.max(0, 1 - phf) / Math.max(0.3, f), ahead = this.vb > 0.07 ? tr + this.share() / Math.max(0.3, f) : 0, yawT = this.ly + clamp(this.yawRate * (tr + 0.5 * (ahead - tr)), -0.8, 0.8);
    // (share: as far ahead of the middle of the hips as the recorded person's lands: a quarter of a stride walking, a fifteenth running, nearly under them, so they
    // push off a long way behind. Half a step walking, as it was, had them striding out with the hips dragged down after the back foot. Backwards, where it
    // would have left from; sideways, half and half)
    // (and round the corner they're going round, not straight on: turning round, each foot landed up to 27 cm across the other and the hips dropped 8 cm)
    // (and stopping, it lands where they'll come to rest, a few centimetres ahead: the one short step people stop on. Landed a whole step ahead of somebody who'd
    // stopped, the hips hung off it 7 cm low till it was stepped back again)
    const by = this.onBy(ahead), n = this.neutral(ft, r.root.x + by.x, r.root.z + by.z, yawT, _rk), st = sstep(0.8, 2.5, this.brake) * sstep(0.1, 0.5, this.vb) * (1 - this.side) * (1 - this.back), fw = 0.05 * this.kH * st * this._s[0] / Math.max(0.05, Math.hypot(this.vx, this.vz));
    n.x += this.vx * fw; n.z += this.vz * fw;
    // (late in its swing where it'll land is only moved as fast as a foot can be: 4.5 m/s)
    if (ft.w > 0.5 && ft.tx !== 0) { const dx = n.x - ft.tx, dz = n.z - ft.tz, d = Math.hypot(dx, dz), m = 4.5 * (this.dtLast || 0.016) * this._s[0]; if (d > m) { n.x = ft.tx + dx * m / d; n.z = ft.tz + dz * m / d; } }
    ft.tx = n.x; ft.tz = n.z; ft.tyaw = n.yaw; ft.ty = this.floorAt(n.x, n.z) + 0.02 + this.leg[0].ank.y;
  }

  // the pitch a foot lands at: the one its stance starts with (a walk's heel, a backwards walk's ball; less as they stop).
  // (landing at the full one as they stopped, the next frame's flatter stance put the ankle 3-7cm somewhere else: the shin popped)
  landPitch() { return this.roll(0, false); }
  // how a foot's tipped (+ = toes down, radians) u of the way through its time on the floor, or through the air: the recorded person's, flatter for a shorter
  // step and as they stop, run backwards going backwards, hardly at all going sideways
  roll(u, air) { const b = this.back; let p = this.legAt('fp', u, air); if (b > 0.001) p += (this.legAt('fp', 1 - u, air) * 0.9 - p) * b; return p * D * this.pk * (1 - 0.6 * this.side) * (1 - this.idleW) * Math.min(1, this.moveW * 2 + 0.3); }
  // the recorded leg (its thigh th, knee kn or foot fp, degrees), u of the way through its time on the floor or in the air, for how fast they're going
  legAt(k, u, air) { let v = 0; for (let i = 0; i < 3; i++) { const w = this.gw[i]; if (w < 1e-4) continue; const G = GAITS[i]; v += w * moment(G.leg[k], air ? OFF[i] + u * (1 - OFF[i]) : u * OFF[i]); } return v; }
  // the ankle of a planted foot, rolled to `pitch` round its heel (toes up) or its ball (heel up)
  rocker(ft, leg, px, py, pz, yaw, pitch, out) {
    const C = pitch < 0 ? leg.heel : leg.ball, cp = Math.cos(pitch), sp = Math.sin(pitch);
    const ry = C.y * cp - C.z * sp, rz = C.y * sp + C.z * cp;
    const dy = C.y - ry, dz = C.z - rz, sx = this._s[0];
    out.x = px + dz * Math.sin(yaw) * sx; out.z = pz + dz * Math.cos(yaw) * sx; out.y = py + dy;
    return out;
  }
  // the same for a foot walking: heel up, it goes over the joint the toes bend at, the toes flat on the floor where they are, until they've bent about 34
  // degrees; then up on to the tip of the shoe with them (tip: how far they're tipped), the way a real one leaves the floor. Turned over the floor under its ball, the
  // ankle stayed 4 cm low and behind, which straightened the knee, and the hips were hauled down after it every step
  roller(ft, leg, px, py, pz, yaw, pitch, out) {
    if (pitch <= 0) { ft.tip = 0; return this.rocker(ft, leg, px, py, pz, yaw, pitch, out); }
    const t = ft.tip = tipped(pitch), J = leg.joint, T = leg.tip, ct = Math.cos(t), st = Math.sin(t), cp = Math.cos(pitch), sp = Math.sin(pitch), ry = J.y - T.y, rz = J.z - T.z, sx = this._s[0];
    const y = T.y + ry * ct - rz * st - (J.y * cp - J.z * sp), z = T.z + ry * st + rz * ct - (J.y * sp + J.z * cp);
    out.x = px + z * Math.sin(yaw) * sx; out.z = pz + z * Math.cos(yaw) * sx; out.y = py + y; return out;
  }
  // AN ANKLE ONLY BENDS SO FAR (js/jointrules.js): with the hips come over a planted foot, or down in a crouch, the heel comes
  // up and they're on the ball of it, by as much as keeps the ankle to its 25 degrees, eased into over the last ten. Worked
  // out here, before the hips are lowered to what the legs reach: a heel that's up needs them lowered less, so the knee stays
  // as straight as it was. pitch: the foot's by where it is in its step -> what it has to be
  heelUp(ft, leg, pitch) {
    const r = this.r, root = r.root, sx = this._s[0], yaw = r.yaw, sn = Math.sin(yaw), cs = Math.cos(yaw), sz = r.shiftZ || 0, sw = r.swayX || 0; _H.copy(leg.hip).sub(this.pelA).applyQuaternion(r.pose.pelvis).add(this.pelA); _H.x += sw; _H.z += sz;
    const hx = root.x + (_H.x * cs + _H.z * sn) * sx, hy = 0.02 + r.bob + this.floorAt(root.x, root.z) + _H.y, hz = root.z + (-_H.x * sn + _H.z * cs) * sx, fs = Math.sin(ft.pyaw), fc = Math.cos(ft.pyaw), L1 = leg.L1, L2 = leg.L2, top = (L1 + L2) * this.reach;
    let p = pitch, t = 0, most = 0;
    for (let i = 0; i < 6; i++) {
      this.roller(ft, leg, ft.px, ft.py, ft.pz, ft.pyaw, p, _rk2); const x = (hx - _rk2.x) / sx, y = hy - _rk2.y, z = (hz - _rk2.z) / sx, f = x * fs + z * fc, d = clamp(Math.sqrt(x * x + y * y + z * z), Math.abs(L1 - L2) + 0.01, top);
      const b = Math.atan2(f, Math.sqrt(Math.max(1e-6, x * x + y * y + z * z - f * f))) + Math.acos(clamp((L2 * L2 + d * d - L1 * L1) / (2 * L2 * d), -1, 1)) - p;      // (how far the shin's over the foot)
      if (i === 0) { t = ease(b, -PI, ANKLE_UP); if (b - t < 0.001) return pitch; most = 1.6 * (b - ANKLE_UP + 10 * D); }
      if (Math.abs(b - t) < 0.002) break; p = pitch + clamp(p - pitch + (b - t) * 1.2, 0, Math.min(most, 1.1));
    }
    return p;
  }
  // A LEG BEHIND NEVER LOCKS STRAIGHT: as it trails, the heel comes up by what keeps the knee about as bent as the recorded one is then (walking, two or three
  // degrees of heel; jogging, ten). Locked at the knee and then let go as it lifted, the thigh jolted 7 degrees in a picture every step
  trail(ft, leg, pitch, u) {
    const r = this.r, root = r.root, sx = this._s[0], sn = Math.sin(r.yaw), cs = Math.cos(r.yaw), sz = r.shiftZ || 0, sw = r.swayX || 0, L = leg.L1 + leg.L2; _H.copy(leg.hip).sub(this.pelA).applyQuaternion(r.pose.pelvis).add(this.pelA); _H.x += sw; _H.z += sz;
    const hx = root.x + (_H.x * cs + _H.z * sn) * sx, hy = 0.02 + r.bob + this.floorAt(root.x, root.z) + _H.y, hz = root.z + (-_H.x * sn + _H.z * cs) * sx;
    const kn = (this.legAt('kn', u, false) * (1 - this.back) + (this.back > 0.01 ? this.legAt('kn', 1 - u, false) * this.back : 0)) * D * clamp(0.35 + 0.6 * this.amp, 0, 0.9), most = Math.sqrt(leg.L1 * leg.L1 + leg.L2 * leg.L2 + 2 * leg.L1 * leg.L2 * Math.cos(Math.max(9 * D, kn))), soft = 0.005 * L; let p = pitch;
    for (let i = 0; i < 3; i++) { this.roller(ft, leg, ft.px, ft.py, ft.pz, ft.pyaw, p, _rk2); const x = (hx - _rk2.x) / sx, y = hy - _rk2.y, z = (hz - _rk2.z) / sx, d = Math.sqrt(x * x + y * y + z * z), over = (d - most) / soft;
      if (!i) { if (over < -5) break; const bk = sstep(0, 0.22, (x * sn + z * cs) / L) * (1 - this.side), ow = this.vb > 0.25 ? sstep(0.22, 0.34, (x * this.vx + z * this.vz) / (this.vb * L)) : 0; this._tw = ow * (1 - bk); this._tk = Math.max(bk, ow) * (1 - this.idleW); this._te = soft * (over > 20 ? over : Math.log1p(Math.exp(over))); this._td = d; if (this._tk <= 0) break; }      // (how far behind them it is; or left behind some other way, them going off sideways or back: they come right up onto the ball of it, as the hips would have to drop 7 cm for a flat one)
      const e = this._te * this._tk - (this._td - d); p = clamp(p + e / 0.15, pitch, pitch + 0.28 + 0.4 * this._tw); }
    return Math.min(p, 1.2);
  }
  // the swing's shape, from the hip and knee curves: ankle along / up from the hip, in the leg's own plane
  swingFK(w, leg, amp, out) {
    // (somebody grown huge lifts their knees less: a belly stops a high knee in real life, and a thigh driven up into it folded the shorts up through the shirt)
    let a = this.legAt('th', w, true) * D * amp; if (a > 0) a *= 1 - 0.45 * this.fat;
    const kn = this.legAt('kn', w, true) * D * (0.5 + 0.5 * Math.min(1, amp)) * (1 - 0.15 * this.fat);
    out.al = leg.L1 * Math.sin(a) + leg.L2 * Math.sin(a - kn); out.up = -leg.L1 * Math.cos(a) - leg.L2 * Math.cos(a - kn);
    return out;
  }

  // ---- this frame's pose: hips, trunk, arms ----
  poseBody(walking) {
    const r = this.r, c = this.c, P = r.pose, kH = this.kH, mw = this.moveW, T = this.trunk(), L = this.Lg * 0.01;
    // the hips: turned, tipped and dropped as the recorded person's are
    const ck = clamp(c.crouchK || 0, 0, 1);      // (crouched: set by a mode, e.g. Search & Destroy; the hips go down, the feet stay planted, so the knees bend)
    P.pelvis.setFromAxisAngle(_Y, T.py * D * mw + this.turn * (1 - HALF)).multiply(_q.setFromAxisAngle(_X, T.pp * D * mw + 22 * D * ck)).multiply(_q.setFromAxisAngle(_Z, T.pr * D * mw - this.bank * 0.8 - this.shift * 0.045 * (1 - mw)));
    // where the middle of them is: over towards the foot that's down by as much as a person's goes, highest as they pass over it, a touch ahead of steady
    // and a touch behind. (Worked out at the hip joints: turned about the point they hang from, they'd have gone further)
    const m = this.mid, a = this.pelA, d = _v.copy(m).sub(a).applyQuaternion(P.pelvis).add(a).sub(m); if (mw < 1e-4 && !ck) d.set(0, 0, 0); else if (ck > 0) d.multiplyScalar(mw * (1 - ck));
    const tc = Math.cos(this.turn), ts = Math.sin(this.turn), Tx = T.x * tc + T.z * ts, Tz = T.z * tc - T.x * ts;      // (side to side and forwards: as their legs are going)
    r.swayX = Tx * L * mw - d.x + this.bank * this.leg[0].hip.y * 0.6 - this.shift * 0.022 * kH * (1 - mw);
    r.bob = (T.y * L + (this.up0 - 0.0075 * this.Lg) * this.high - this.low) * mw - d.y - 0.008 * kH * Math.abs(this.shift) * (1 - mw) - 0.3 * kH * ck + this.rise;
    // (crouched, the hips sit back as well as down, as a person's do: straight down, the shins tipped past what an ankle
    // bends and the feet were tipped onto their toes about the ankle, sliding 1cm a frame and lifting off the floor as they
    // crouched and stood. Last frame's taken back off first, unless something else has set it since)
    // (stopped with one foot in front, their weight goes on over it, a third of the way, as a person's does: 10 cm at most, 7 once they're stood; not in an emote)
    { const f0 = this.feet[0], f1 = this.feet[1], n = this.leg[0].ank.z, sn = Math.sin(this.ly), cs = Math.cos(this.ly), at = (f) => (f.ax - r.root.x) * sn + (f.az - r.root.z) * cs, em = r.frameNo - (r.emoF ?? -9) < 3 ? 1 - (r.emoW || 0) : 1;
      const want = clamp((Math.max(at(f0), at(f1)) / this._s[0] - n) * 0.3, 0, 0.1 * kH) * (1 - sstep(0.4, 1.1, this.vb)) * (1 - ck) * em * this.ov; if (this.overF !== this.frame) { this.overF = this.frame;
        // (only where a walk has just come to a stop: somebody stood there, turning to look at you, steps round under themselves. With it, they went 7 cm forwards and back again)
        if (this.vb > 0.4) { this.ov = 1; this.ovY = this.fy; } else if (this.ov && Math.abs(wrap(this.fy - this.ovY)) > 0.1) this.ov = 0;
        this.over += (want - this.over) * (1 - Math.exp(-(this.dtLast || 0.016) / (this.ov ? 0.11 : 0.35))); if (this.over < 2e-4 && want === 0) this.over = 0; } }
    const sh = (mw < 1e-4 ? 0 : Tz * L * mw - d.z) - CK_BACK * kH * ck + this.over;
    if (sh || this.ckSh) { if (r.shiftZ === this.ckShW) r.shiftZ -= this.ckSh; this.ckSh = sh; r.shiftZ = (r.shiftZ || 0) + sh; this.ckShW = r.shiftZ; }
    r.jiggle = 0;      // (nothing wobbles as they walk: the owner, 1 January 2027)
    this.upper(walking);
  }
  // the recorded person's trunk at this moment of the stride, for how fast and which way they're going: each channel its middle and what it does round it.
  // Backwards, it's the same stride run backwards
  trunk() {
    const o = this.tr; this.trunkAt(this.ph, o); const b = this.back; if (b > 0.001) { this.trunkAt(frac(this.duty - this.ph), _bk); for (const k of CHAN) o[k] += (_bk[k] - o[k]) * b; }
    const z = this.vb > 0.5 ? 1 : sstep(0.05, 0.5, this.vb); this.calm += (z - this.calm) * (1 - Math.exp(-(this.dtLast || 0.016) / 0.06)); const q = (1 - 0.7 * this.side) * this.calm, h = (1 - 0.5 * this.side) * this.calm; o.py *= q; o.cy *= q; o.hy *= q; o.pr *= h; o.cr *= h; o.hr *= h; o.x *= h; if (b > 0.001) { const p = 1 - 0.5 * b; o.pp *= p; o.cp *= p; } return o;
  }
  trunkAt(ph, o) {
    waves(ph); for (const k of CHAN) o[k] = 0;
    for (let i = 0; i < 3; i++) { const w = this.gw[i]; if (w < 1e-4) continue; const t = GAITS[i].t, A = this.ga[i], half = 0.4 + 0.6 * Math.min(1, A);
      o.py += w * A * wave(t.py); o.cy += w * A * wave(t.cy); o.hy += w * A * wave(t.hy); o.pr += w * half * wave(t.pr); o.cr += w * half * wave(t.cr); o.hr += w * half * wave(t.hr);
      o.pp += w * (half * t.pp[0] + A * wave(t.pp)); o.cp += w * (half * t.cp[0] + A * wave(t.cp)); o.hp += w * (t.hp[0] + A * wave(t.hp)); o.x += w * wave(t.x); o.z += w * A * wave(t.z);
      const v = i ? A * Math.sqrt(A) : A * A; o.y += w * ((i ? 0.15 + 0.85 * A : v) * t.y[0] + v * wave(t.y)); }
  }
  upper(walking) {
    const r = this.r, c = this.c, P = r.pose, run = this.run, mw = this.moveW, h = this.heavy;
    if (mw < 0.002 && !walking) { this.curlTo(0.3); return; }      // (standing: fingers softly curled, never a flat board)
    const T = this.tr, thor = T.cy * D * mw;
    // the chest: turns against the hips and stays nearly upright over them; a little into a speed-up and a turn
    _q.setFromAxisAngle(_Y, thor).multiply(_q2.setFromAxisAngle(_X, T.cp * D * mw + this.lean)).multiply(_qi.setFromAxisAngle(_Z, T.cr * D * mw - this.bank * 0.5));
    const W = walking ? this.blend : mw;
    if (W > 0.999) P.chest.copy(_q); else P.chest.slerp(_q, W);
    // the arms (a body with the recorded ones to play has them from js/rig.js ClipLayer, over these): how far forward and out, and how bent, as the
    // recorded person's; held clear of a belly
    waves(this.back > 0.5 ? frac(this.duty - this.ph) : this.ph); const K = this.armK, belly = 28 * D * h;
    for (let n = 0; n < 2; n++) { const S = SIDES[n], sx = n ? -1 : 1, v = _arm; v[0] = v[1] = v[2] = v[3] = 0;
      for (let i = 0; i < 3; i++) { const w = this.gw[i]; if (w > 1e-4) { const A = GAITS[i][ARMS[n]]; for (let j = 0; j < 4; j++) { const c = A[ARMC[j]]; v[j] += w * (c[0] + wave(c)); } } }
      const fw = v[0] * D * K, ou = (7 + (v[1] - 7) * K) * D * (1 - 0.3 * h) + belly, el = (12 + (v[2] - 12) * K) * D, cr = (v[3] * K - 3 * (1 - K)) * D - belly * 0.6, so = Math.sin(ou), co = Math.cos(ou), a2 = fw + el, sc = Math.sin(cr), cc = Math.cos(cr);
      _v.set(sx * so, -co * Math.cos(fw), co * Math.sin(fw)); const u0 = _v.x, u1 = _v.y, u2 = _v.z; _v.set(-sx * sc, -cc * Math.cos(a2), cc * Math.sin(a2));
      if (W > 0.999) { r.aim('lArm' + S, _v.x, _v.y, _v.z); r.aim('uArm' + S, u0, u1, u2); }
      else { _q2.copy(P['lArm' + S]); r.aim('lArm' + S, _v.x, _v.y, _v.z); P['lArm' + S].copy(_q2.slerp(P['lArm' + S], W)); _q2.copy(P['uArm' + S]); r.aim('uArm' + S, u0, u1, u2); P['uArm' + S].copy(_q2.slerp(P['uArm' + S], W)); }
    }
    // hands: relaxed walking, a loose fist running
    this.curlTo(0.3 + (0.32 * run - 0.1) * mw);
    // the head stays level and looks where it's going (it's posed on its own, not carried by the chest)
    if (walking) { const he = this.he || (this.he = { yaw: 0, pitch: 0 }), h0 = c.headExtra && c.headExtra !== he ? c.headExtra : null;
      const y = T.hy * D * mw, pt = -0.02 + T.hp * D * mw;
      he.yaw = h0 ? (h0.yaw || 0) + (y - (h0.yaw || 0)) * W : y; he.pitch = h0 ? (h0.pitch || 0) + (pt - (h0.pitch || 0)) * W : pt; c.headExtra = he; }
  }
  // (anything posed after this, an emote's hands or a VR player's own fingers, sets its own curl over the top)
  // The fingers, eased from wherever they are. Not while another player's own fingers are coming in over the network
  // (main.js marks the frame it set them: netF): written over every frame, a tracked hand's fingers snapped. Anything
  // posed after this (an emote's hands) sets its own curl over the top
  curlTo(want) {
    const hp = this.r.handPose; if (!hp || this.curlF === this.frame) return; this.curlF = this.frame;
    for (const n of FOREARMS) { const p = hp[n]; if (!p || (p.netF != null && this.r.frameNo - p.netF < 3)) continue;
      p.curl += (want - p.curl) * 0.15; p.mid += (want - p.mid) * 0.15; }      // (the middle finger with the rest: left straight, every body stood giving the finger, its skin torn from the ring finger's beside it)
  }


  // ---- the legs: each ankle where it should be this frame, then two-bone IK, then the foot ----
  solve() {
    const r = this.r, P = r.pose;
    this.place();
    this.bob0 = r.bob; this.solveLegs(true); this.bob1 = r.bob; this.dropFinal = this.dropNow;
    this.sx0 = r.root.x; this.sz0 = r.root.z; this.sy0 = r.yaw; this.sw0 = r.swayX || 0; this.sh0 = r.shiftZ || 0; (this.pq0 || (this.pq0 = new THREE.Quaternion())).copy(P.pelvis);
    // (what we wrote, to know next time if anyone's posed the legs over us)
    for (let i = 0; i < 4; i++) this.wq[i].copy(P[LEG[i]]);
    this.written = true;
  }
  // (how low the hips still are: a foot just lifted counts in solveLegs' lowering early in its swing, so they're held there
  // while it's out of reach of anything higher; taking them as higher pulled the foot up ~2 cm the frame it lifted)
  dropMin() { return this.dropPrev || 0; }
  // where each ankle is this frame (planted ones where they're planted, rolled; swinging ones carried with the hips)
  place() {
    const r = this.r, [sx] = this._s || this.scales(), kH = this.kH;
    const yaw = r.yaw, sy_ = Math.sin(yaw), cy_ = Math.cos(yaw);
    this.ly = yaw + this.turn;      // (turned since the step was worked out, in the same picture)
    // where each ankle is this frame (as drawn), and its pitch
    for (let i = 0; i < 2; i++) {
      const ft = this.feet[i], leg = this.leg[i];
      if (ft.stance) {
        const u = clamp(ft.ph / Math.max(0.05, this.duty), 0, 1);
        let pitch = this.roll(u, false);
        if (!leg.foot) pitch = clamp(ft.rigid, -0.5, 0.6);        // (no ankle in this body: the whole foot rolls as the shin tips)
        else { const p = this.heelUp(ft, leg, pitch), f = r.frameNo; if (ft.upF !== f) { ft.upF = f; ft.upWas = ft.up || 0; }
          // (and it goes back down no faster than ~2.5 rad/s: a runner's heel, up in the middle of a step, dropped just as the leg needed its length to push off, and the foot was dragged)
          ft.up = Math.max(p - pitch, ft.upWas - 2.5 * (this.dtLast || 0.016)); pitch = this.trail(ft, leg, Math.min(Math.max(p, 1.1), pitch + ft.up), u);
          // (as it lands it's tipped as it was in the air, and what holding it there adds eases in: a foot down on its ball behind, walking backwards, jolted to where its stance has it)
          if (ft.new) { ft.new = false; ft.dp = this.roll(u, false) - pitch; ft.dpT = 0; ft.dpF = f; } if (ft.dp) { if (ft.dpF !== f) { ft.dpF = f; ft.dpT += this.dtLast || 0.016; } const k = ft.dpT / 0.07; if (k > 7) ft.dp = 0; else pitch += ft.dp * (1 + k) * Math.exp(-k); } }
        if (leg.foot) this.roller(ft, leg, ft.px, ft.py, ft.pz, ft.pyaw, pitch, _rk); else this.rocker(ft, leg, ft.px, ft.py, ft.pz, ft.pyaw, pitch, _rk);
        ft.ax = _rk.x; ft.ay = _rk.y; ft.az = _rk.z; ft.pitch = pitch; ft.toe = pitch > 0 ? ft.tip : pitch; ft.fyaw = ft.pyaw; { const tw = wrap(ft.fyaw - this.ly), tn = clamp(tw, Math.max(-0.75, -FOOT_OUT - this.turn), Math.min(0.75, FOOT_OUT - this.turn)); if (tn !== tw) ft.fyaw = this.ly + tn; }
      } else {
        // in the air: the hip's own swing (the hip and knee curves, so it's always in reach: the heel kicks up behind, the
        // knee drives through), carried along with the hips, eased from where it took off to where it'll land
        const w = ft.w, s = minJerk(w), s0 = 1 - minJerk(Math.min(1, w / 0.6));
        const hs = leg.foot ? this.landPitch() : clamp(ft.rigid, -0.5, 0.6);
        const tip0 = ft.tip || 0; if (leg.foot) this.roller(ft, leg, ft.tx, ft.ty, ft.tz, ft.tyaw, hs, _rk); else this.rocker(ft, leg, ft.tx, ft.ty, ft.tz, ft.tyaw, hs, _rk); const tip1 = ft.tip || 0; ft.tip = tip0;
        const x1 = _rk.x, y1 = _rk.y, z1 = _rk.z, tr = (1 - w) * (1 - ft.phL) / Math.max(0.3, this.f);
        this.swingPoint(ft, i, 1, _P); const by = this.onBy(tr), o1x = x1 - _P.x - by.x, o1y = y1 - _P.y, o1z = z1 - _P.z - by.z;
        this.swingPoint(ft, i, w, _P);
        // (carrying on from how fast it was going as it came up: ovx)
        const since = w * (1 - ft.phL) / Math.max(0.3, this.f), go = since * Math.exp(-since / 0.05) * s0, out = 0.05 * this.fat * kH * Math.sin(Math.PI * w) * ft.side;       // (round the belly)
        ft.ax = _P.x + ft.o0x * s0 + o1x * s + out * cy_ * sx + (ft.ovx || 0) * go;
        ft.az = _P.z + ft.o0z * s0 + o1z * s - out * sy_ * sx + (ft.ovz || 0) * go;
        ft.ay = _P.y + ft.o0y * s0 + o1y * s + (ft.ovy || 0) * go;
        // (sideways it's a plain step out, or one up to the other: from where it stood to where it goes, low over the floor. Swung like a leg going forwards, turned
        // to the side, it whipped out and back at 9 m/s and the hips jolted after it)
        if (this.side > 0.001 && leg.foot && !ft.free) { const q = 0.5 * s + 0.5 * w * w * (3 - 2 * w), u = Math.sin(Math.PI * w), h = (0.045 + 0.02 * Math.min(1, this.amp)) * kH * u * Math.sqrt(u), k = this.side; ft.ax += (ft.x0 + (x1 - ft.x0) * q - ft.ax) * k; ft.az += (ft.z0 + (z1 - ft.z0) * q - ft.az) * k; ft.ay += (ft.y0 + (y1 - ft.y0) * q + h - ft.ay) * k; }
        // how it's tipped on the way: the recorded foot's, from how it was as it came up. And never through the floor: whichever of its heel and ball is lower
        // clears it by a centimetre and a half in the middle of the swing, eased into, as the recorded person's does
        if (leg.foot) { ft.pitch = this.roll(w, true) + (ft.pitch0 - this.roll(0, true)) * (1 - sstep(0, 0.5, w)) + (ft.ovp || 0) * go * 0.8;
          { const q = 1 - sstep(0, 0.3, w), e = sstep(0.8, 1, w); ft.toe = ft.pitch + (ft.pitch > 0 ? (Math.min(ft.toe0, ft.pitch) - ft.pitch) * q + (Math.min(tip1, ft.pitch) - ft.pitch) * e : 0); }      // (the toes straighten as it comes through)
          const cp = Math.cos(ft.pitch), sp = Math.sin(ft.pitch), bl = leg.ball.y * cp - leg.ball.z * sp, hl = leg.heel.y * cp - leg.heel.z * sp, low = ft.ay - this.over_(ft) - 0.02 + Math.min(bl, hl) - 0.009 * Math.log1p(Math.exp(-Math.abs(bl - hl) / 0.009)), want = (0.016 - 0.013 * sstep(0.4, 0.8, w)) * kH * Math.sqrt(Math.sin(Math.PI * w)) - low; ft.ay += 0.5 * (want + Math.sqrt(want * want + 1e-4)) * sstep(0, 0.12, w) * (1 - sstep(0.88, 1, w)); }
        else ft.ay = Math.max(ft.ay, ft.y0 + (y1 - ft.y0) * s + 0.035 * kH * Math.sin(Math.PI * w));
        // (down in a crouch the shin leans right over and the toes hang from it: the ankle's lifted by what it takes to carry them over the floor, or they skimmed along it the whole step)
        { const ck = clamp(this.c.crouchK || 0, 0, 1); if (ck > 0.05 && ft.pitch > 0 && !ft.free) { const by = -leg.ball.y, bz = leg.ball.z, up = this.floorAt(ft.ax, ft.az) + 0.02 + leg.ank.y - by + Math.hypot(by, bz) * Math.cos(Math.atan2(bz, by) - ft.pitch) + 0.03 * kH; if (up > ft.ay) ft.ay += Math.min(up - ft.ay, 0.08 * kH) * ck * sstep(0, 0.25, w) * (1 - sstep(0.7, 1, w)); } }
        // (and never further from its hip than the leg goes, eased up to: the hips aren't hauled down after a foot that's in the air, till it's about to land)
        if (leg.foot && !ft.free) { const hp = this._hip, Ll = leg.L1 + leg.L2, sf = 0.004 * Ll, hy = hp.y - this.dropMin(), dx = (ft.ax - hp.x) / sx, dy = ft.ay - hy, dz = (ft.az - hp.z) / sx, d = Math.hypot(dx, dy, dz), q = (this.reach * Ll - d) / sf; if (q < 5) { const k0 = (this.reach * Ll - sf * (q < -20 ? 0 : Math.log1p(Math.exp(q)))) / d, k = k0 + (1 - k0) * sstep(0.68, 0.92, w) * (1 - this.side); ft.ax = hp.x + dx * k * sx; ft.ay = hy + dy * k; ft.az = hp.z + dz * k * sx; } }
        // (turned from the way it took off by the shortest way, kept going the way it started: turning round on the run, the
        // way it lands passed half a turn from the way it lifted, the shortest way flipped to the other side mid-swing, the
        // foot's yaw jumped ~170 degrees and the knee that points with it swung round: the leg popped 40cm in a frame)
        ft.dyw = ft.dyw == null ? wrap(ft.tyaw - ft.pyaw) : ft.dyw + wrap(ft.tyaw - ft.pyaw - ft.dyw);
        ft.fyaw = ft.pyaw + ft.dyw * s; { const tw = wrap(ft.fyaw - this.ly), tn = clamp(tw, Math.max(-0.8, -FOOT_OUT - this.turn), Math.min(0.8, FOOT_OUT - this.turn)); if (tn !== tw) ft.fyaw = this.ly + tn; }      // (a foot in the air points near the way the body faces too)
      }
    }
  }
  // the floor a foot in the air has to clear: the highest of what's under its heel, its ankle and its toes, and what its toes come to next (a step up: it went through the
  // front of it), gone up to and down from as quickly as a foot's lifted, not all at once
  over_(ft) { const s = Math.sin(ft.fyaw), c = Math.cos(ft.fyaw), k = this._s[0] * this.kH, dt = this.dtLast || 0.016, t = ft.flF === this.frame ? 0 : dt; let m = this.floorAt(ft.ax, ft.az); if (FLOOR.at) { const q = 0.18 * k, x = ft.ax + s * q, z = ft.az + c * q; m = Math.max(m, this.floorAt(x, z), this.floorAt(x + this.vx * 0.15, z + this.vz * 0.15), this.floorAt(ft.ax - s * 0.07 * k, ft.az - c * 0.07 * k)); }
    if (ft.flF !== this.frame) { const on = ft.flF === this.frame - 1 && Math.abs(m - ft.fl) < 0.45; ft.fl = on ? ft.fl + clamp(m - ft.fl, -1.2 * t, 1.6 * t) : this.floorAt(ft.px, ft.pz); ft.flF = this.frame; } return ft.fl; }
  // two-bone IK for both legs from the ankle spots; lowers the hips if a leg can't reach (no stretched legs, no sliding)
  solveLegs(dropOk) {
    const r = this.r, P = r.pose, root = r.root, [sx] = this._s || this.scales();
    const yaw = r.yaw, sn = Math.sin(yaw), cs = Math.cos(yaw), sz = r.shiftZ || 0, sw = r.swayX || 0;
    const bx = root.x + sn * sz + cs * sw, bz = root.z + cs * sz - sn * sw;
    let by = 0.02 + r.bob + (FLOOR.at ? FLOOR.at(root.x, root.z) : 0);
    // (which way they're going, in the body's own frame: a planted foot "behind" is behind along that, not along the way
    // they face. Walking backwards the leg about to lift is the one out in front: taken as the leading leg, the hips were
    // hauled down 15-20cm after it and the foot dragged 1-2cm a frame along the floor till it was let go)
    const gv = this.vb > 0.25, gx = this.vx * cs - this.vz * sn, gz = this.vx * sn + this.vz * cs;
    // hips and ankles in the body's own frame
    for (let pass = 0; pass < 2; pass++) {
      let drop = 0;
      for (let i = 0; i < 2; i++) {
        const ft = this.feet[i], leg = this.leg[i];
        _H.copy(leg.hip).sub(this.pelA).applyQuaternion(P.pelvis).add(this.pelA);
        const wx = root.x + (ft.ax - root.x) / sx - bx, wz = root.z + (ft.az - root.z) / sx - bz;
        _T.set(wx * cs - wz * sn, ft.ay - by, wx * sn + wz * cs);
        ft.lx = _T.x; ft.ly = _T.y; ft.lz = _T.z; ft.hx = _H.x; ft.hy = _H.y; ft.hz = _H.z;
        if (pass === 0) ft.stretch = false;
        // (a foot about to land counts more and more over the end of its swing, not all at once)
        // (and one just lifted, too, early in its swing: the hips rise no faster than it can follow them up, so the leg
        // that lifted off stretched never goes straight and then snaps bent a few frames into its swing)
        const wk = ft.stance ? 1 : Math.max(sstep(0.75, 1, ft.w), leg.foot && !ft.free ? 0 : 1 - sstep(0.15, 0.35, ft.w));
        if (wk > 0) { const L = (leg.L1 + leg.L2) * this.reach, dh2 = (_T.x - _H.x) ** 2 + (_T.z - _H.z) ** 2;
          let need = dh2 < L * L ? _H.y - (_T.y + Math.sqrt(L * L - dh2)) : 0.3 * this.kH;
          // (a planted foot that's somehow miles out of reach (another player catching up after a stall): lifted and put
          // back down under them rather than hauling the hips down after it)
          if (pass === 0 && ft.stance && need > 0.15 * this.kH) ft.stretch = true;
          const behind = ft.stance && (gv ? (_T.x - _H.x) * gx + (_T.z - _H.z) * gz < 0 : _T.z < _H.z);
          if (behind) { need = Math.min(need, 0.085 * this.kH);       // (a trailing leg never drags the hips right down: it's about to lift)
            // (and lifts a couple of frames early rather than late: near full stretch what it needs grows fast)
            const dh = Math.sqrt(dh2) + this.vb * 0.012, nAhead = dh < L ? _H.y - (_T.y + Math.sqrt(L * L - dh * dh)) : 1;
            if (pass === 0 && nAhead > (0.075 - 0.045 * this.run) * this.kH) ft.stretch = true;      // (running, sooner: both feet are off the floor half the time anyway)
            // (running, with the heel up: it's in reach until the very last, then all at once it isn't, and the hips only come down so fast. Lifted while it still reaches, not dragged a frame)
            if (pass === 0 && this.run > 0.5 && (ft.up > 0.05 || ft.pitch > 0.3)) { const st = this.dtLast || 0.016, dn = Math.sqrt(dh2) + this.vb * st; if (dn >= L || _H.y - (_T.y + Math.sqrt(L * L - dn * dn)) > (this.dropPrev || 0) + 0.004) ft.stretch = true; } }
          drop = Math.max(drop, need * wk); }
        // (stopping, a foot coming down where they'll stand: the hips come down to where they'll need to be for it as it comes, not all at once as it lands)
        if (!ft.stance && !ft.free && this.moveW < 0.98) { const L = (leg.L1 + leg.L2) * this.reach, tx = root.x + (ft.tx - root.x) / sx - bx - (_H.x * cs + _H.z * sn), tz = root.z + (ft.tz - root.z) / sx - bz - (_H.z * cs - _H.x * sn), d2 = tx * tx + tz * tz; if (d2 < 0.9 * L * L) drop = Math.max(drop, (_H.y - (ft.ty - by + Math.sqrt(L * L - d2))) * sstep(0.15, 1, ft.w) * (1 - this.moveW)); }
      }
      // (lowered no faster than ~2 m/s more than last frame: a foot left far behind (another player catching up after a stall)
      // is lifted and put down again under them, never the whole body dropping a quarter of a metre in one frame)
      if (pass === 0) this.dropNow = 0;
      // (and let back up no faster than ~1.2 m/s: when a stretched leg lifts off, the hips rise smoothly, never pop up)
      if (pass === 0 && dropOk) { const dp = this.dropPrev || 0, st = this.dtLast || 0.016;
        // (rising, eased both ways: speeding up at no more than ~8 m/s/s up to ~1.2 m/s, and slowing over the last centimetres
        // instead of stopping dead. A rise that started or stopped all at once put a corner in the hips' path, and every bone
        // above them and every knee shook with it, the frame a trailing foot lifted and the frame the hips got back up)
        const want = Math.min(drop, 0.3 * this.kH), rise = dp - want;
        const d = Math.max(0, rise > 0 ? dp - st * Math.min((this.dropRise || 0) + 8 * st, 1.2 + 0.002 / st, rise * 0.3 / st) : Math.min(want, dp + Math.min(2 * st + 0.004, (this.dropFall || 0) * st + 35 * st * st)));      // (and lowered no quicker than somebody's knees give: a leg that runs out all at once, going the other way in a tenth of a second, jolted them down a whole step in one picture)
        if (d > 1e-4) { this.dropNow = d; r.bob -= d; by -= d; continue; } }
      break;
    }
    for (let i = 0; i < 2; i++) {
      const ft = this.feet[i], leg = this.leg[i], S = i === 0 ? 'L' : 'R';
      _H.set(ft.hx, ft.hy, ft.hz); _T.set(ft.lx, ft.ly, ft.lz); ft.Hx = root.x + (bx - root.x + _H.x * cs + _H.z * sn) * sx; ft.Hz = root.z + (bz - root.z - _H.x * sn + _H.z * cs) * sx; ft.Hy = by + this.dropNow + _H.y; ft.Hf = r.frameNo;      // (the hip as drawn, before any lowering)
      const L1 = leg.L1, L2 = leg.L2;
      _n.subVectors(_T, _H); let d = _n.length(); if (d < 1e-6) { _n.set(0, -1, 0); d = 1e-6; } else _n.multiplyScalar(1 / d);
      d = clamp(d, Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.9995);
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      // the knee points where the foot does (out a little round a belly), as far as its hip turns that way: past 25 degrees
      // from the way the hips face it's less and less of it, and the foot does the rest. Which way that is goes round with
      // the leg as it swings up, as a thigh's front does: a leg out flat ahead has its knee on top (told to point straight
      // ahead, along the leg, a kick's knee had no way to point and fell out sideways: joint-faults.md 5)
      const fy = ft.fyaw - r.yaw, pw = P.pelvis, py = 2 * Math.atan2(pw.y, pw.w), kw = this.moveW * (1 - this.side), ky = py + ease(fy - ft.side * OUT * (1 - this.run * 0.6) * kw + (this.heavy ? Math.atan(ft.side * 0.25 * this.heavy) * (1 - 0.85 * kw) : 0) - py, -HIP_ROLL, HIP_ROLL, 20 * D);
      legFront(_qi.identity(), _n, _v3, _P); _v3.multiplyScalar(Math.cos(ky)).addScaledVector(_P, Math.sin(ky));
      _K.copy(_H).addScaledVector(_n, a).addScaledVector(_v3, hh);
      _u.subVectors(_K, _H).normalize(); _s.copy(_H).addScaledVector(_n, d).sub(_K).normalize();
      limb(P['uLeg' + S], leg.vT, _u, _P.copy(_v3).multiplyScalar(a / L1).addScaledVector(_n, -hh / L1), 0);
      limb(P['lLeg' + S], leg.vS, _s, _P.copy(_v3).multiplyScalar((d - a) / L2).addScaledVector(_n, hh / L2), 0);
      // the foot: flat on the floor (or rolled to its pitch) whatever the shin's doing, within what an ankle can do
      _v.copy(_Z).applyQuaternion(P['lLeg' + S]); const rigid = Math.atan2(-_v.y, Math.hypot(_v.x, _v.z)); ft.rigid = rigid;
      if (!ft.stance && (ft.free || !leg.foot)) {        // in the air (somebody else's kick, or a body with no feet of its own: js/fives/anim.js. Anybody else's is place()'s): the ankle points the toes after toe-off, comes back to neutral, then sets for landing
        const w = ft.w, hs = this.landPitch();
        const rel = ft.ank0 * (1 - sstep(0, 0.55, w)), gw = sstep(0.6, 1, w);
        ft.pitch = (rigid + rel) * (1 - gw) + hs * gw;
        // (and no further down than keeps the ball of it off the floor: stepping in a crouch, a foot square on a shin that's leaning right over went toes first into it)
        if (!ft.free) { const by = -leg.ball.y, bz = leg.ball.z, q = Math.hypot(by, bz), k = (by + Math.max(0, ft.ay - this.floorAt(ft.ax, ft.az) - 0.02 - leg.ank.y)) / q; if (k < 1) ft.pitch = Math.min(ft.pitch, Math.atan2(bz, by) - Math.acos(k)); }
      }
      ft.ankRel = ft.pitch - rigid;
      const fp = r.footPose && r.footPose['lLeg' + S];
      if (fp) { let wasQ = null; fp.toe = ft.toe || 0; fp.toeF = leg.foot && !ft.free && dropOk ? r.frameNo : -9;      // (how the toes are tipped: js/rig.js syncRig. A tackle's or a fall's feet, put down by js/fives/anim.js, have them flat)
        // (Tommy coming out of a fall: eased from how the foot lay, once a frame (the legs are solved twice a frame), by the
        // frame's own time, never the 0.1s gap the gait saw across the fall)
        if (r.anim2 && r.mode !== 'anim') { if (fp.f !== r.frameNo) { fp.f = r.frameNo; (fp.q0 || (fp.q0 = new THREE.Quaternion())).copy(fp.q); } wasQ = _qb.copy(fp.q0); } _F.setFromAxisAngle(_Y, fy).multiply(_q.setFromAxisAngle(_X, ft.pitch));
        fp.q.copy(P['lLeg' + S]).invert().multiply(_F); if (ft.free) fp.q.slerp(_F.setFromAxisAngle(_Y, clamp(wrap(fy - ky), -0.5, 0.5)), ft.free);      // (a kicking foot, up off the floor (js/fives/anim.js): square on its own shin, turned out from the knee as far as an ankle goes)
        // (how far an ankle goes is js/jointrules.js's: past it the heel comes up off the floor. Held here to 49 degrees whichever way, the foot was tipped into the floor and off sideways)
        // (Tommy getting up: the ankle comes in with the rest of him, not set flat to the floor in one frame off a shin
        // that's still lying down: his feet snapped ~50 degrees on the first frame up)
        if (wasQ) fp.q.copy(wasQ.slerp(fp.q, 1 - Math.exp(-Math.min(1 / 30, r.lastDt || 1 / 60) / 0.12))); }
    }
  }
  // Called by the ragdoll just before it places the body (after the walking's moved it): the legs again, from where it
  // really is now, if nobody's posed over them. Otherwise the feet ease back to plain
  late() {
    const r = this.r;
    if (this.frame !== r.frameNo || !this.written) { this.relax(); return; }
    this.yo = wrap(r.yaw - this.uy);
    const eye = Gait.eye; if (eye && (r.root.x - eye.x) ** 2 + (r.root.z - eye.z) ** 2 > 256) { if (this.yo) for (const ft of this.feet) ft.fyaw += this.yo; return; }      // (far off: their legs go round with them, as they are)
    const P = r.pose; for (let i = 0; i < 4; i++) { const a = P[LEG[i]], b = this.wq[i]; if (a.x !== b.x || a.y !== b.y || a.z !== b.z || a.w !== b.w) { this.relax(); return; } }
    // (nothing's moved since the legs were solved this frame (stood about, most of a crowd): they're right as they are)
    if (r.root.x === this.sx0 && r.root.z === this.sz0 && r.yaw === this.sy0 && r.bob === this.bob1 && (r.swayX || 0) === this.sw0 && (r.shiftZ || 0) === this.sh0 && r.pose.pelvis.equals(this.pq0)) return;
    if (r.bob === this.bob1) r.bob = this.bob0;        // (the hips' own height again, before this frame's lowering, if nobody's changed it)
    if (!this.feet[0].stance || !this.feet[1].stance || Math.abs(wrap(r.yaw - this.sy0)) > 0.02) this.place();       // (a swinging foot goes with the hips, which have moved on; and a planted one turns with a body that's been turned since, or it was left pointing 70 degrees off for a picture)
    this.solveLegs(true); this.bob1 = r.bob; this.dropFinal = this.dropNow;
    for (let i = 0; i < 4; i++) this.wq[i].copy(P[LEG[i]]);
  }
  owns(name) { const i = LEG.indexOf(name); if (i < 0 || !this.written || this.frame !== this.r.frameNo) return false; const a = this.r.pose[name], b = this.wq[i]; return a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w; }
  relax() {
    const r = this.r; if (this.ckSh) { if (r.shiftZ === this.ckShW) r.shiftZ -= this.ckSh; this.ckSh = 0; } if (r.swayX) r.swayX *= 0.8; if (Math.abs(r.swayX) < 1e-4) r.swayX = 0; r.jiggle = 0;
    if (r.footPose) for (const n in r.footPose) { const q = r.footPose[n].q; if (q.w < 0.99999) q.slerp(_qi.identity(), 0.2); }
  }
}

// A body copied part by part from someone else's game (the host's squad on a guest's): no gait runs here, so its feet are
// set from its shins: flat on the floor when they're down there, the ankle easing back to plain in the air
const _qs = new THREE.Quaternion(), _qf = new THREE.Quaternion();
export function netFeet(r) {
  if (!r.footPose || !r.footAxes) return;
  for (const name of SHINS) {
    const fp = r.footPose[name], fa = r.footAxes[name], part = r.parts[name]; if (!fp || !fa || !part) continue;
    const b = part.body, q = b.quaternion; _qs.set(q.x, q.y, q.z, q.w);
    _v.copy(fa.ankle).sub(part.def.center).applyQuaternion(_qs);
    const ay = b.position.y + _v.y, fl = FLOOR.at ? FLOOR.at(b.position.x + _v.x, b.position.z + _v.z) : 0;
    const down = 1 - sstep(0.04, 0.12, ay - (fl + 0.02 + fa.ankle.y));
    _v.copy(_Z).applyQuaternion(_qs); const yaw = Math.atan2(_v.x, _v.z);
    _qf.setFromAxisAngle(_Y, yaw); _qf.premultiply(_q.copy(_qs).invert());          // (flat, pointing where the shin does)
    fp.q.copy(_qi.identity()).slerp(_qf, down);
    const ang = 2 * Math.acos(clamp(Math.abs(fp.q.w), 0, 1)); if (ang > 0.85) fp.q.slerp(_qi.identity(), 1 - 0.85 / ang);
  }
}
