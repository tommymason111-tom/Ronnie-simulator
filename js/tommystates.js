// TOMMY'S MOVEMENT AS STATES (Tommy in layers only, sessionStorage rs_tommylayers: the owner's spec, 2026-12-16). His
// motion was one blend worked out afresh every frame from his speed; now it's a state machine, each state a pose of
// its own (the motion-captured clips, js/rig.js ClipLayer, CC0 from Quaternius' Universal Animation Library, plus a
// small move of its own), and a change of state is a cross-fade over 0.15-0.3s, measured in seconds, not frames:
//
//   idle  --moving-->  walk  --faster-->  run          (walk and run: the walk, jog and sprint clips blended by speed)
//   idle  --turning on the spot-->  turn               (half the walk's arm swing, the chest and head leading the turn)
//   walk/run  --slowed to a stand from over 1.6 m/s-->  stop  (0.4s: the chest leans back to brake, then settles) --> idle
//   any  --knocked down / limp-->  fall                (the physics has him; the in-the-air clip for the arms)
//   fall  --back on his feet-->  land                  (the landing clip, once) --> idle or walk
//
// His speed and turning are read from where his body really goes (so a player's Tommy played back from the network,
// main.js SquadPuppet.smoothPose, runs the same states as the game's own), and his feet are gait.js's (planted on the
// floor, legs reaching for them). Tests: tests/tommystates.test.mjs.
import * as THREE from 'three';

const FADE = { def: 0.22, walk_run: 0.15, run_walk: 0.2, idle_walk: 0.25, walk_idle: 0.3, stop_idle: 0.3, fall_land: 0.15, land_idle: 0.3, land_walk: 0.25, idle_turn: 0.18, turn_idle: 0.25 };
const STATES = ['idle', 'walk', 'run', 'turn', 'stop', 'fall', 'land'];
const WALK_ON = 0.35, WALK_OFF = 0.25, RUN_ON = 2.7, RUN_OFF = 2.2, TURN_ON = 1.1, TURN_OFF = 0.5, STOP_FROM = 1.6, STOP_T = 0.4, LAND_T = 0.7;
const ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export class TommyStates {
  constructor(rag) {
    this.rag = rag; this.s = 'idle'; this.t = 0; this.frame = -1; this.v = 0; this.yawV = 0; this.peak = 0;
    this.w = Object.fromEntries(STATES.map(n => [n, n === 'idle' ? 1 : 0])); this.from = null; this.fadeT = 0; this.fade = 0.2;
    this.hist = []; this.clipW = { idle: 1, walk: 0, jog: 0, run: 0, fall: 0 }; this.px = null;
  }
  go(s) {
    if (s === this.s) return; const k = this.s + '_' + s; this.fade = FADE[k] || FADE.def; this.from = { ...this.w }; this.fadeT = 0;
    this.hist.push({ from: this.s, to: s, at: +(this.clock || 0).toFixed(3), fade: this.fade }); if (this.hist.length > 64) this.hist.shift();
    this.s = s; this.t = 0;
    if (s === 'land' && this.rag.clips) this.rag.clips.play('land', 1.4, 0.15, 0.4);      // (at 0.4: the clip lands a jump on bent knees, and his legs are gait.js's, so all of it bowed him over straight legs)
  }
  // once a frame (ragdoll.js, whatever mode the body is in): where he's got to, which state, the fades
  tick(dt) {
    const r = this.rag; if (this.frame === r.frameNo) return; this.frame = r.frameNo; if (!(dt > 0)) return; dt = Math.min(dt, 0.1);
    this.clock = (this.clock || 0) + dt; this.t += dt;
    // (his speed and turning, from where he really is: smoothed over ~0.08s, whatever the frame rate)
    const x = r.root.x, z = r.root.z, y = r.yaw;
    if (this.px != null) { const e = 1 - Math.exp(-dt / 0.08), v = Math.hypot(x - this.px, z - this.pz) / dt, yv = wrap(y - this.py) / dt;
      if (v < 20) this.v += (v - this.v) * e; if (Math.abs(yv) < 30) this.yawV += (yv - this.yawV) * e; }
    this.px = x; this.pz = z; this.py = y;
    const v = this.v, limp = r.mode === 'ragdoll';
    this.peak = Math.max(v, this.peak - dt * 2.5);
    const S = this.s;
    if (limp) this.go('fall');
    else if (S === 'fall') this.go(r.mode === 'anim' ? 'land' : 'fall');
    else if (S === 'land') { if (this.t > LAND_T) this.go(v > WALK_ON ? 'walk' : 'idle'); }
    else if (S === 'stop') { if (v > WALK_ON + 0.25) this.go('walk'); else if (this.t > STOP_T) this.go('idle'); }
    else if (S === 'idle') { if (v > WALK_ON) this.go('walk'); else if (Math.abs(this.yawV) > TURN_ON) this.go('turn'); }
    else if (S === 'turn') { if (v > WALK_ON + 0.15) this.go('walk'); else if (Math.abs(this.yawV) < TURN_OFF && this.t > 0.15) this.go('idle'); }
    else if (S === 'walk') { if (v > RUN_ON) this.go('run'); else if (v < WALK_OFF) this.go(this.peak > STOP_FROM ? 'stop' : 'idle'); }
    else if (S === 'run') { if (v < WALK_OFF) this.go('stop'); else if (v < RUN_OFF) this.go('walk'); }
    // the cross-fade: from the weights as they were when the state changed, to this state alone, eased
    this.fadeT += dt; const k = this.from ? ss(this.fadeT / this.fade, 0, 1) : 1;
    for (const n of STATES) this.w[n] = this.from ? this.from[n] * (1 - k) + (n === this.s ? k : 0) : (n === this.s ? 1 : 0);
    if (k >= 1) this.from = null;
    // what the clips get: each state's own clip mix, weighed by the state's weight
    const run = ss(v, 3.4, 4.8), jog = ss(v, 1.9, 2.8) * (1 - run), walk = 1 - jog - run, W = this.w, cw = this.clipW;
    const mv = W.walk + W.run;
    // (getting up off the floor (the 'blend' back from limp) stays 'fall' till he's up, but on the standing clip's arms:
    // the in-the-air clip had them flung out as he rose)
    const up = r.mode === 'blend' ? W.fall : 0;
    cw.idle = W.idle + W.stop + W.land + W.turn * 0.55 + up; cw.walk = mv * walk + W.turn * 0.45; cw.jog = mv * jog; cw.run = mv * run; cw.fall = W.fall - up;
    return this;
  }
  // after the clips: each state's own small move (the chest and head), weighed by the state's weight
  post(P) {
    const W = this.w;
    if (W.turn > 0.01) { const a = clamp(this.yawV * 0.07, -0.22, 0.22) * W.turn; _q.setFromAxisAngle(_y, a); P.chest.premultiply(_q); _q.setFromAxisAngle(_y, a * 0.8); P.head.premultiply(_q); }
    if (W.stop > 0.01) { const f = Math.min(1, this.t / STOP_T), a = (-0.1 * Math.sin(Math.PI * f) + 0.03 * Math.sin(2 * Math.PI * f)) * W.stop; _q.setFromAxisAngle(_x, a); P.chest.premultiply(_q); }
  }
}
const _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), _x = new THREE.Vector3(1, 0, 0);      // (the pose is in the body's own frame)
