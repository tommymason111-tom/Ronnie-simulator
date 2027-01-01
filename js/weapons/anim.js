// THE GUNS' MOVING PARTS (js/weapons): where the magazine, the action (slide, charging handle, pump, bolt, cylinder)
// and the spinning barrels are this moment, for any gun, from its config (sndkit.js gunModel: actK, actLen, magAt,
// magDir, cylAt, actAt...) and what the gun's doing (st: the reload rl {k, t0, T, pre, n, per}, the pump or bolt
// between shots cyc {k, t0, T}, the last shot, rounds left, the barrels' spin). The same for your own gun, a headset's
// and everyone else's (sndguns.js poseParts is this). It also moves the gun's hand_L node to where the other hand is.
// Returns what the holder needs: the gun's tilt/roll/lift for a reload, the other hand's spot (gun space), whether a
// shotgun shell is in that hand, how far the magazine is out.
import { moveParts, MOVES } from './moves.js';
import { filling, rocketIn } from './moves3.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const span = (f, a, b) => smooth((f - a) / (b - a));       // 0 before a, 1 after b, eased between
const bump = (f, a, b) => f <= a || f >= b ? 0 : Math.sin((f - a) / (b - a) * Math.PI);      // 0 -> 1 -> 0 between a and b

// A SWING (the ping pong bat, js/gungame.js), k 0..1 through it: back over the shoulder, round and down across the middle, and
// back to where it was. How far it's turned, about the grip, and moved, in its holder's own way of looking
export function swingAt(k) { const w = span(k, 0, 0.2) * (1 - span(k, 0.2, 0.42)), s = span(k, 0.22, 0.44) * (1 - span(k, 0.6, 1)); return { rx: 0.75 * w - 1.2 * s, ry: -0.7 * w + 0.8 * s, rz: -0.3 * w + 0.55 * s, x: 0.05 * w - 0.2 * s, y: 0.05 * w + 0.05 * s, z: 0.05 * w - 0.2 * s }; }

export function poseGun(gun, G, st, t) {
  const U = gun.userData, M = U.model, P = U.parts, out = { tilt: 0, roll: 0, lift: 0, hand: null, shell: false, magOff: 0, on: 'grip' };
  // (a launcher's rocket, a crossbow's bolt: the round itself sits on the gun, so it's gone once it's fired, back as the next goes in)
  if (P.mag) { P.mag.position.copy(U.rest.mag); P.mag.rotation.set(0, 0, 0); P.mag.visible = !M.hideMag && !(M.shell && st.mag === 0); }
  if (P.act) { P.act.position.copy(U.rest.act); P.act.rotation.set(0, 0, 0); }
  const rl = st.rl, f = rl ? clamp((t - rl.t0) / rl.T, 0, 1) : 0, mo = M.magDir;
  if (rl && P.mag && U.bones && MOVES[U.gun] && MOVES[U.gun].rocket) rocketIn(f, M, U.rest.mag, P.mag, out);      // (a rocket launcher: its one round, from the front)
  else if (rl && rl.k === 'shell') {      // one at a time: tipped over, a shell from below into the loading port each time, then the pump
    const pre = rl.pre / rl.T, endS = (rl.pre + rl.n * rl.per) / rl.T; out.tilt = span(f, 0, pre) * (1 - span(f, endS, 1)); out.roll = -out.tilt * 0.5;
    if (f > pre && f < endS) { const per = rl.per / rl.T, u = ((f - pre) % per) / per; out.shell = u < 0.75; out.hand = [M.magAt.x + 0.01, M.magAt.y - 0.14 * (1 - span(u, 0.1, 0.55)) + 0.02 * span(u, 0.55, 0.75), M.magAt.z + 0.02]; out.on = 'shell'; }
    const pf = bump(f, endS, 1); if (P.act) P.act.position.z += pf * M.actLen; if (pf > 0) { out.hand = [M.fore.x, M.fore.y, M.fore.z + pf * M.actLen]; out.on = 'pump'; }
  } else if (rl && rl.k === 'cyl') {      // the cylinder swings out, the speedloader in, the cylinder back
    const sw = span(f, 0.06, 0.18) * (1 - span(f, 0.72, 0.84)); out.tilt = sw * 0.6; out.lift = bump(f, 0.18, 0.34) * 0.5;
    const C = U.bones && MOVES[U.gun] && MOVES[U.gun].crane; let cx = -sw * M.actLen, cy = 0;      // (a rebuilt one hangs on an arm, and goes round its hinge)
    if (C && P.act) { const a = sw * C.turn, x = C.mid[0] - C.at[0], y = C.mid[1] - C.at[1]; P.act.rotation.z = a; cx = C.at[0] + x * Math.cos(a) - y * Math.sin(a) - C.mid[0]; cy = C.at[1] + x * Math.sin(a) + y * Math.cos(a) - C.mid[1]; }
    else if (P.act) { P.act.position.x -= sw * M.actLen; P.act.rotation.z = sw * 1.1; }
    if (C && C.one) { const F = filling(f), h = [M.cylAt.x + cx + (F.dx || 0), M.cylAt.y + cy + (F.dy || 0), M.cylAt.z + 0.0525 + (F.dz ?? 0.1)]; P.mag.visible = F.on; P.mag.position.set(...h); out.on = F.turn === undefined ? f > 0.1 && f < 0.9 ? 'cyl' : 'grip' : 'mag'; const a = [M.cylAt.x - 0.06, M.cylAt.y - 0.06, M.cylAt.z + 0.04], b = [h[0] - 0.034, h[1] - 0.02, h[2] + 0.03], k = span(f, 0.26, 0.32) * (1 - span(f, 0.70, 0.76)); out.hand = f > 0.1 && f < 0.9 ? a.map((v, i) => v + (b[i] - v) * k) : null; } else {      // (a launcher's drum: one at a time, four of them)
    const ld = span(f, 0.36, 0.6), on = f > 0.34 && f < 0.66; if (P.mag) { P.mag.visible = on; P.mag.position.set(M.cylAt.x + cx - 0.12 * (1 - ld), M.cylAt.y + cy - 0.18 * (1 - ld), M.cylAt.z + (C ? 0.0194 + 0.046 * (1 - span(f, 0.5, 0.6)) : 0.06)); }
    out.hand = on ? [P.mag.position.x, P.mag.position.y - 0.02, P.mag.position.z + 0.03] : f > 0.1 && f < 0.9 ? [M.cylAt.x - 0.06, M.cylAt.y - 0.06, M.cylAt.z + 0.04] : null; out.on = on ? 'mag' : out.hand ? 'cyl' : 'grip'; }
  } else if (rl) {      // a magazine (or the gatling's box): out, a new one in, then the action worked
    out.tilt = span(f, 0, 0.14) * (1 - span(f, 0.86, 1)); out.roll = out.tilt * (rl.k === 'box' ? -0.3 : 0.6);
    const outK = span(f, 0.22, 0.4), inK = span(f, 0.58, 0.76), d = f < 0.5 ? outK : 1 - inK; out.magOff = d;
    if (P.mag) { P.mag.position.addScaledVector(mo, d * 0.28); P.mag.visible = !(f > 0.42 && f < 0.56); }
    out.hand = f < 0.15 ? null : f < 0.42 ? [M.magAt.x + mo.x * d * 0.28, M.magAt.y + mo.y * d * 0.28, M.magAt.z + mo.z * d * 0.28] : f < 0.56 ? [M.magAt.x, M.magAt.y - 0.35, M.magAt.z + 0.05] : f < 0.8 ? [M.magAt.x + mo.x * d * 0.28, M.magAt.y + mo.y * d * 0.28, M.magAt.z + mo.z * d * 0.28] : null;
    if (out.hand) out.on = 'mag';
    const rk = bump(f, 0.8, 0.94); if (P.act && rl.k !== 'box') { if (M.act === 'bolt') { P.act.rotation.z = span(f, 0.8, 0.84) * (1 - span(f, 0.9, 0.94)) * 1.1; P.act.position.z += bump(f, 0.83, 0.91) * M.actLen; } else P.act.position.z += rk * M.actLen; }
    if (rk > 0 && M.act !== 'none') { out.hand = [M.actAt ? M.actAt.x + 0.03 : M.fore.x, (M.actAt ? M.actAt.y : M.fore.y), (M.actAt ? M.actAt.z : M.fore.z) + rk * M.actLen]; out.on = M.act === 'bolt' ? 'bolt' : 'act'; }
  }
  // between shots: the pump, the bolt, a pistol's slide blowing back
  const cy = st.cyc; if (cy && P.act && !rl) { const k = clamp((t - cy.t0) / cy.T, 0, 1);
    if (cy.k === 'pump') { const b = bump(k, 0.15, 0.9); P.act.position.z += b * M.actLen; out.hand = [M.fore.x, M.fore.y, M.fore.z + b * M.actLen]; out.on = 'pump'; }
    else { P.act.rotation.z = span(k, 0.05, 0.25) * (1 - span(k, 0.75, 0.95)) * 1.1; P.act.position.z += bump(k, 0.22, 0.78) * M.actLen; out.hand = k > 0.05 && k < 0.95 ? [M.actAt.x + 0.04, M.actAt.y, M.actAt.z + bump(k, 0.22, 0.78) * M.actLen] : null; if (out.hand) out.on = 'bolt'; } }
  if (P.act && M.act === 'slide' && !rl) { const k = (t - (st.lastShot || -9)) / 0.07; if (k >= 0 && k < 1) P.act.position.z += (1 - k) * M.actLen; if (st.mag === 0 && !rl) P.act.position.z += M.actLen; }      // (slide locked back when it's empty)
  if (P.spin) P.spin.rotation.z += (st.spinK || 0) * 0.66;
  // the other hand's node: on the gun's grip_L at rest, or where the hand is
  const N = U.nodes, hL = N && N.hand_L, gL = N && N.grip_L; if (hL) { if (out.hand) hL.position.set(out.hand[0], out.hand[1], out.hand[2]); else if (gL) hL.position.copy(gL.position); else if (M.fore) hL.position.copy(M.fore); hL.userData.on = out.hand ? out.on : 'grip'; }
  if (U.bones) moveParts(gun, G, st, t);      // (a rebuilt gun's small parts)
  return out;
}
