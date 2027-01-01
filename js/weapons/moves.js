// THE SMALL PARTS OF THE REBUILT GUNS (docs/guns.md): the trigger under the finger, the bolt behind the port going back with every
// shot, the port's cover springing open, the catches, the selector, the sling's loop swinging. anim.js poseGun moves the magazine
// and the action (the reload's own timings, which the hands follow) and then hands over to this, which never moves a hand.
// MOVES[gun]: what each bone does, in metres and radians about its own pivot. Only the swinging and springing ones remember
// anything from one frame to the next; the rest are worked out from the clock, so a slow phone sees the same as a quick one
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const span = (f, a, b) => smooth((f - a) / (b - a)), bump = (f, a, b) => f <= a || f >= b ? 0 : Math.sin((f - a) / (b - a) * Math.PI);
//   trigger [x]: turned this far when it's pulled       bolt { back, t }: how far, and how long there and back takes      cover: how far it turns to shut
//   slide { back, t }: a pistol's, which the barrel follows a little way and tips down at the back      hammer [cocked, pushed right down by the slide]     slidestop: up, holding the slide back
//   act { latch }: the catch on the handle, folded out while it's pulled     magbutton [dx]  boltcatch: pressed / rocked     selector: where it points for each way of firing     loop: most it swings
export const MOVES = {
  monstor: { trigger: -0.30, bolt: { back: 0.058, t: 0.078 }, cover: 2.60, latch: 0.42, magbutton: -0.0022, boltcatch: 0.14, selector: { safe: 0, semi: -Math.PI / 3, burst: -Math.PI * 2 / 3, auto: -Math.PI }, loop: 1.15 },
  sausage: { trigger: -0.26, turn: 1.1, striker: 0.006, legs: 0.035, zoom: -1.9, safety: -1.15, paddle: 0.22, T: 0.5 },
  beans: { trigger: -0.26, pumped: 0.875, lifter: 0.20, safety: 0.0016, release: 0.16, loop: 1.2, T: 0.5 },
  cheese: { trigger: -0.28, bolt: { back: 0.042, t: 0.062 }, latch: 0.35, selector: { safe: 0.5, semi: 0, auto: -0.5 }, paddle: 0.26, loop: 1.2 },
  brown: { trigger: -0.24, trigblade: -0.10, slide: { back: 0.032, t: 0.085 }, barrel: { back: 0.003, tip: 0.026 }, hammer: [0.62, 0.84], slidestop: 0.085, magbutton: 0.0015, selector: { safe: 0.6, semi: 0, burst: -0.6, auto: -0.6 } },
  baguette: { trigger: -0.30, bolt: { back: 0.058, t: 0.09 }, cover: 2.60, latch: 0.42, magbutton: -0.0022, boltcatch: 0.14, selector: { safe: 0, semi: -Math.PI / 3, burst: -Math.PI * 2 / 3, auto: -Math.PI }, loop: 1.15 },
  xbow: { trigger: -0.26, bow: { limb: 0.24, wheel: 3.6, claw: 0.7 }, safety: 1.0, T: 0.4 },
  scotch: { trigger: -0.30, crane: { at: [-0.045, -0.008], mid: [0, 0.041], turn: 1.5, z: 0.053, far: 0.10 }, rounds: 4, latch: 0.005, safety: 1.0, loop: 1.15, T: 0.5 },
  rpg: { trigger: -0.30, cock: 0.55, leaf: 1.5, safety: 0.0022, loop: 1.15, T: 0.4 },
  flamer: { trigger: -0.30, tap: -1.45, needle: 2.0, clip: -1.15, T: 0.4 },
  gravy: { trigger: -0.30, flap: 1.9, T: 0.4 },
  mustard: { trigger: -0.34, crane: { at: [-0.009, 0.0205], mid: [0, 0.0445], turn: 1.75 }, hammer: 0.60, latch: -0.0022, rod: 0.021, T: 0.48 },
  ketchup: { trigger: -0.24, trigblade: -0.10, slide: { back: 0.032, t: 0.085 }, barrel: { back: 0.003, tip: 0.026 }, hammer: [0.62, 0.84], slidestop: 0.085, magbutton: 0.0015 },
};
// a part on a spring: from where it was towards `to`, W how stiff, Z how soon it stops (under 1 it bounces)
const spring = (s, k, to, W, Z, dt) => { const o = s[k] || (s[k] = { x: to, v: 0 }); for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 0.008) { const h = Math.min(left, 0.008); o.v += (W * W * (to - o.x) - 2 * Z * W * o.v) * h; o.x += o.v * h; } return o; };
// A CROSSBOW'S BOW: d 1 drawn back (as it's modelled) .. 0 let go. The limbs swing out about where they're held, carrying the wheels, which
// wind the string in; the string and the cables are turned and drawn out or in so each still reaches from its wheel to where it's hooked
const BOW = { root: [0.046, -0.449], cam: [0.175, -0.372], string: [0.1617, -0.3474], cable: [0.169, -0.386], latch: [0, -0.049], slide: [0.007, -0.392] };
export function bowPose(d, V, put) { const a = V.limb * (1 - d), S = Math.sin(a), C = Math.cos(a), sw = (p) => { const x = p[0] - BOW.root[0], z = p[1] - BOW.root[1]; return [BOW.root[0] + x * C + z * S, BOW.root[1] - x * S + z * C]; }, cam = sw(BOW.cam), k = 1 - d;
  const line = (n, from, to, a0, b0) => { const ux = to[0] - from[0], uz = to[1] - from[1], vx = b0[0] - a0[0], vz = b0[1] - a0[1]; put(n, from[0] - a0[0], from[1] - a0[1], Math.atan2(ux, uz) - Math.atan2(vx, vz), Math.hypot(ux, uz) / Math.hypot(vx, vz)); };
  put('limb', 0, 0, a, 1); put('wheel', 0, 0, V.wheel * k, 1);
  const st = [cam[0] + (BOW.string[0] - BOW.cam[0]) * (1 - k), cam[1] + (BOW.string[1] - BOW.cam[1]) * (1 - k) + 0.027 * k]; line('string', st, [0, BOW.latch[1] + (st[1] + 0.004 - BOW.latch[1]) * k], BOW.string, BOW.latch); line('cable', sw(BOW.cable), BOW.slide, BOW.cable, BOW.slide); }
// how far back the bolt is, `a` seconds after a shot: thrown back quick, stopped, and home a bit slower
export const boltAt = (a, T) => { const k = a / T; return k <= 0 || k >= 1 ? 0 : k < 0.38 ? 1 - (1 - k / 0.38) ** 2 : k < 0.48 ? 1 : 1 - ((k - 0.48) / 0.52) ** 1.7; };

export function moveParts(gun, G, st, t) {
  const U = gun.userData, B = U.bones, V = MOVES[U.gun]; if (!B || !V) return; const s = U.mv || (U.mv = { t, shut: true, was: -9 }), dt = clamp(t - s.t, 0, 0.1); s.t = t;
  const rl = st.rl, f = rl ? clamp((t - rl.t0) / rl.T, 0, 1) : 0, since = t - (st.lastShot ?? -9), fired = since >= 0 && since < 0.1, T = V.T || (V.bolt || V.slide).t, empty = st.mag === 0 && since > T * 0.4, act = B.act ? B.act.position.z - B.act.userData.rest.z : 0;
  // the trigger: down for as long as it's held, and for each shot of anyone you can only see fire
  if (B.trigger) B.trigger.rotation.x = V.trigger * clamp(spring(s, 'trig', st.trig || (fired && since < 0.06) ? 1 : 0, 90, 0.9, dt).x, 0, 1.05);
  // the bolt: with every shot; held back on an empty magazine; pulled back by the handle, and let go from furthest back
  if (B.bolt && V.bolt) { const P = V.bolt.back, pulled = rl && f > 0.79 && f < 0.96, home = pulled ? 1 - clamp((f - 0.872) * rl.T / 0.05, 0, 1) ** 1.8 : 0, held = empty && !(rl && f > 0.872) ? 1 : 0;
    B.bolt.position.z = B.bolt.userData.rest.z + P * Math.max(rl ? 0 : boltAt(since, V.bolt.t), held, pulled ? (f < 0.872 ? clamp(act / P, 0, 1) : home) : 0);
    if (B.boltcatch) B.boltcatch.rotation.z = V.boltcatch * spring(s, 'bc', held ? 1 : 0, 120, 0.7, dt).x; }
  // a pump: the bolt goes back with it, behind the port, the spoon underneath lifts the next one as it comes home, the catch lets it go
  if (V.pumped) { const k = clamp(act / U.model.actLen, 0, 1); s.going = act > (s.acted || 0) + 1e-5 ? 1 : act < (s.acted || 0) - 1e-5 ? -1 : k > 0 ? s.going || 0 : 0; s.acted = act; B.bolt.position.z = B.bolt.userData.rest.z + act * V.pumped; B.lifter.rotation.x = V.lifter * spring(s, 'lift', k > 0.02 && s.going < 0 ? 1 : 0, 70, 0.55, dt).x; B.release.rotation.x = V.release * spring(s, 'rel', k > 0.01 ? 1 : 0, 110, 0.6, dt).x; }
  // a revolver: the hammer falls with the shot, and is thumbed back again with the cylinder turning a sixth under it; out to reload, the rod shoves the empties out, the new six go in
  if (V.crane && V.rod) { const n = s.turned || 0; if (fired && s.was !== st.lastShot) { s.turned = (n + 1) % 6; s.hot = true; } const k = s.hot ? smooth((since - 0.1) / 0.2) : 1, out = rl ? span(f, 0.02, 0.07) * (1 - span(f, 0.84, 0.9)) : 0, up = (st.mode === undefined || st.ready === false ? 0 : 1) * (1 - out), was = s.hot ? k : 1;
    B.hammer.rotation.x = V.hammer * (fired && since < 0.1 ? 0 : spring(s, 'ham', up * k, 60, 0.62, dt).x); if (fired && since < 0.1 && s.ham) { s.ham.x = 0; s.ham.v = 0; }
    B.drum.rotation.z = ((s.turned || 0) - 1 + was) * Math.PI / 3; B.latch.position.z = B.latch.userData.rest.z + V.latch * (rl ? bump(f, 0.01, 0.14) : 0);
    const push = rl ? span(f, 0.2, 0.25) * (1 - span(f, 0.28, 0.33)) : 0, gone = rl ? f > 0.34 && f < 0.6 : false, fall = rl ? Math.max(0, f - 0.24) * rl.T : 0; B.rod.position.z = B.rod.userData.rest.z + V.rod * push; const c = B.cases; c.scale.setScalar(gone ? 0.0001 : 1); c.position.z = c.userData.rest.z + (rl && f < 0.34 ? V.rod * span(f, 0.2, 0.25) + fall * 0.5 : 0); }
  // a grenade launcher: a quarter turn after each shot, the fired ones' noses gone from their holes; swung out to reload, the empties slide out and drop, and it's full as it swings back
  if (V.rounds) { const n = V.rounds, got = rl ? f > 0.6 : false, gone = rl ? f > 0.34 && f < 0.6 : false; if (fired && s.was !== st.lastShot) { s.turned = (s.turned || 0) + 1; s.shots = Math.min(n, (s.shots || 0) + 1); } if (got || st.mag === n) s.shots = 0;
    B.drum.rotation.z = spring(s, 'drum', (s.turned || 0) * Math.PI * 2 / n, 34, 0.55, dt).x; const c = B.cases, fall = rl && f < 0.34 ? Math.max(0, f - 0.22) * rl.T : 0; c.scale.setScalar(gone ? 0.0001 : 1); c.position.z = c.userData.rest.z + fall * 0.35;
    for (let i = 0; i < n; i++) B['nose_' + i].scale.setScalar((((s.turned || 0) - 1 - i) % n + n) % n < (s.shots || 0) ? 0.0001 : 1); B.latch.position.z = B.latch.userData.rest.z - V.latch * (rl ? bump(f, 0.01, 0.14) : 0); }
  // a pistol's slide: thrown back and home by each shot, locked back on the last one until the new magazine's in and it's let go; the barrel unlocks with it, the hammer's pushed down by it
  if (V.slide && B.act) { const P = V.slide.back, z0 = B.act.userData.rest.z; if (!rl) s.lock = empty; const on = rl ? (s.lock && f < 0.872 ? 1 : clamp(act / P, 0, 1)) : Math.max(boltAt(since, T), empty ? 1 : 0), go = rl && f >= 0.872 && f < 0.96 ? Math.min(on, 1 - clamp((f - 0.872) * rl.T / 0.05, 0, 1) ** 1.8) : on; B.act.position.z = z0 + P * go;
    if (B.barrel) { const u = clamp(go * P / 0.006, 0, 1); B.barrel.position.z = B.barrel.userData.rest.z + V.barrel.back * u; B.barrel.rotation.x = V.barrel.tip * smooth(u); }
    if (B.hammer) { const fell = since >= 0 && since < 0.014 && go < 0.3; B.hammer.rotation.x = fell ? 0 : Math.max(V.hammer[0], V.hammer[1] * clamp(go * 3, 0, 1)); }
    if (B.slidestop) B.slidestop.rotation.x = V.slidestop * spring(s, 'ss', go > 0.97 && (rl ? s.lock : empty) ? 1 : 0, 130, 0.7, dt).x; }
  // a bolt worked by hand: its tail doesn't turn with it, and the striker inside is cocked as the handle's lifted, and falls with the shot
  if (B.shroud && B.act) { const up = B.act.rotation.z; B.shroud.rotation.z = -up; if (up > 0.2) s.cock = 1; if (s.cock === undefined) s.cock = 1; if (fired && s.was !== st.lastShot) s.cock = 0; B.striker.position.z = B.striker.userData.rest.z + V.striker * Math.max(s.cock ? 1 : 0, smooth(up / V.turn)); }
  // a minigun: the barrels turn (as quick as they always did), the motor's fan goes round far quicker than the barrels, the toothed wheel pulls a round in for each that leaves; the cover's lifted to lay the new belt in
  if (V.flap) { s.round = ((s.round || 0) + (st.spinK || 0) * 0.66) % (Math.PI * 2); B.spin.rotation.z = s.round; s.fan = ((s.fan || 0) + (st.spinK || 0) * 1.7) % (Math.PI * 2); B.fan.rotation.z = s.fan; if (fired || st.mag > 0) s.belt = ((s.belt || 0) + (st.spinK || 0) * 0.56) % (Math.PI * 2); B.sprocket.rotation.z = -(s.belt || 0); B.cover.rotation.z = -V.flap * (rl ? span(f, 0.10, 0.20) * (1 - span(f, 0.80, 0.86)) : 0); }
  // a crossbow: the string's away in a blink and the whole bow hums; hauled back to its catch at the start of the reload
  if (V.bow) { const gone = Math.max(0, since), pull = rl ? span(f, 0.06, 0.06 + 0.5 * (rl.pre || 0.3) / rl.T + 0.08) : 0, up = rl ? pull : st.mag === 0 || (fired && st.mag === undefined) ? 0 : 1, d = rl || up ? up : 1 - clamp(gone / 0.018, 0, 1) - (gone > 0.018 ? 0.10 * Math.exp(-(gone - 0.018) * 9) * Math.sin((gone - 0.018) * 120) : 0);
    bowPose(d, V.bow, (n, x, z, ry, s1) => { for (const q of ['l', 'r']) { const b = B[n + '_' + q], k = q === 'l' ? -1 : 1, r = b.userData.rest; b.position.set(r.x + x * k, r.y, r.z + z); b.rotation.y = ry * k; b.scale.set(s1, 1, s1); } }); B.claw.rotation.x = V.bow.claw * (1 - smooth((d - 0.9) / 0.1)); }
  // a rocket launcher: the hammer on the back of it falls with the shot and is thumbed back once the next one's in; the leaf sight up front stands up as it's brought up
  if (V.cock) { const o = spring(s, 'ham', rl ? (f > 0.88 ? 1 : 0) : st.mag === 0 || (fired && since < 0.1) ? 0 : 1, 90, 0.6, dt); if (fired && since < 0.05) { o.x = 0; o.v = 0; } B.hammer.rotation.x = V.cock * o.x; B.leaf.rotation.x = V.leaf * spring(s, 'leaf', st.mode === undefined || st.ready === false ? 1 : 0, 26, 0.45, dt).x; }
  // a flamethrower: the tap's open for as long as it's lit, the dial's needle shakes and falls as the bottle empties, its clips are thrown open to change it
  if (V.tap) { const lit = fired || since < 0.16 && since >= 0, cap = G && G.mag || 60; B.tap.rotation.x = V.tap * spring(s, 'tap', lit ? 1 : 0, 42, 0.7, dt).x; const left = rl && f > 0.16 ? (f > 0.72 ? 1 : 0) : clamp((st.mag ?? cap) / cap, 0, 1);
    B.needle.rotation.z = V.needle * (1 - 2 * spring(s, 'dial', left, 16, 0.4, dt).x) + (lit ? 0.05 * Math.sin(t * 71) : 0); B.clip.rotation.z = V.clip * spring(s, 'clip', rl && f > 0.07 && f < 0.76 ? 1 : 0, 60, 0.5, dt).x; }
  if (B.safety) B.safety[V.pumped || V.cock ? 'position' : 'rotation'].x = (V.pumped || V.cock ? B.safety.userData.rest.x : 0) + V.safety * spring(s, 'safe', st.mode === undefined || st.ready === false ? 1 : 0, 46, 0.6, dt).x;
  if (B.paddle) B.paddle.rotation.x = V.paddle * (rl ? Math.max(bump(f, 0.15, 0.27), 0.5 * bump(f, 0.7, 0.77)) : 0);
  if (B.zoom) B.zoom.rotation.z = V.zoom * smooth(st.ads || 0);
  for (const q of ['leg_l', 'leg_r']) if (B[q]) { const o = spring(s, q, 0, q === 'leg_l' ? 74 : 66, 0.1, dt); if (fired && s.was !== st.lastShot) o.v += 2.6; B[q].rotation.x = Math.abs(o.x) * V.legs / 0.03; }      // (the folded legs rattle)
  if (B.trigblade) B.trigblade.rotation.x = V.trigblade * clamp(s.trig.x * 3, 0, 1);
  // the port's cover: shut till it's first fired or cocked, then flung open on its spring, and it bounces
  if (fired || Math.abs(act) > 0.004) s.shut = false; if (B.cover && V.cover) { const o = spring(s, 'cov', s.shut ? 1 : 0, 62, 0.28, dt); if (o.x < -0.05) { o.x = -0.05; o.v *= -0.4; } if (fired && s.was !== st.lastShot) o.v += 2.2; B.cover.rotation.z = V.cover * o.x; }
  if (B.latch && B.act && !V.rounds) B.latch.rotation.y = -V.latch * smooth(Math.abs(act) / 0.006) * (act > 0.001 ? 1 : 0);
  // the magazine: its catch pressed just before it drops, and pressed again by the new one going past it.
  if (B.magbutton) B.magbutton.position.x = B.magbutton.userData.rest.x + V.magbutton * (rl ? Math.max(bump(f, 0.15, 0.27), 0.5 * bump(f, 0.7, 0.77)) : 0);
  if (B.selector) { if (!s.sel) s.sel = { x: V.selector.safe, v: 0 }; B.selector.rotation.x = spring(s, 'sel', V.selector[st.mode] ?? V.selector.auto, 46, 0.6, dt).x; }      // (off SAFE as it's brought up, then wherever you've set it)
  // the sling's loop: hangs straight down however the gun's held, late to follow, and every shot sets it going
  if (B.loop) { const e = gun.matrixWorld.elements, p = s.p || (s.p = [e[12], e[13], e[14], 0, 0, 0]), a = [0, -9.8, 0];
    if (dt > 0.001) for (let i = 0; i < 3; i++) { const v = clamp((e[12 + i] - p[i]) / dt, -8, 8), q = clamp((v - p[3 + i]) / dt, -24, 24); p[i] = e[12 + i]; p[3 + i] = v; a[i] -= q * 0.5; }
    const k = Math.hypot(e[4], e[5], e[6]) || 1, y = (a[0] * e[4] + a[1] * e[5] + a[2] * e[6]) / k, z = (a[0] * e[8] + a[1] * e[9] + a[2] * e[10]) / k, o = spring(s, 'loop', clamp(Math.atan2(-z, -y), -V.loop, V.loop), 15, 0.13, dt);
    if (fired && s.was !== st.lastShot) o.v += 9; if (Math.abs(o.x) > V.loop) { o.x = Math.sign(o.x) * V.loop; o.v *= -0.35; } B.loop.rotation.x = o.x; if (B.loop2) B.loop2.rotation.x = o.x * 0.9; }
  if (fired) s.was = st.lastShot;
}
