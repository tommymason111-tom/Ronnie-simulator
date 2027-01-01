// THE TWO LAUNCHERS' SMALL PARTS (docs/guns.md; moves.js hands over to this, and does the trigger, the safety and the sling's loop itself):
// the GRENADE LAUNCHER's drum turning a quarter for every shot, swinging out on its arm, dropping its empties and taking four new ones, one at
// a time; the ROCKET LAUNCHER's hammer, its button, its front sight and its rocket. Worked out from the clock, like the rest.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const span = (f, a, b) => smooth((f - a) / (b - a)), bump = (f, a, b) => f <= a || f >= b ? 0 : Math.sin((f - a) / (b - a) * Math.PI), Q = Math.PI / 2;
// the four going in: when the first starts and how long each has, in a reload's own time (0 to 1); how much of that the round takes to go home
export const FILL = { from: 0.32, each: 0.095, n: 4, home: 0.72 };
// where the round in the hand is (from the drum's middle swung out), and how many are in already: anim.js puts the hand with it
export function filling(f) { const u = (f - FILL.from) / FILL.each; if (u < 0 || u >= FILL.n) return { on: false, n: u < 0 ? 0 : FILL.n }; const n = Math.floor(u), k = u - n, come = span(k, 0, 0.42), push = span(k, 0.36, FILL.home), go = span(k, FILL.home, 1); return { on: k < FILL.home, n: n + (k >= FILL.home ? 1 : 0), dx: -0.05 * (1 - come + go), dy: -0.075 * (1 - come + go), dz: 0.1 * (1 - push), turn: n + go }; }
// a rocket put in from the front: brought up under the tube's end, lined up, pushed home; the hand goes with it (anim.js)
export function rocketIn(f, M, rest, mag, out) {
  const come = span(f, 0.14, 0.36), push = span(f, 0.38, 0.5), away = 1 - come; mag.visible = f > 0.14; out.shell = false; out.tilt = span(f, 0, 0.14) * (1 - span(f, 0.84, 1)) * 0.6; out.roll = -out.tilt * 0.3;
  mag.position.set(rest.x - 0.10 * away, rest.y - 0.30 * away, rest.z - 0.085 * (1 - push) + 0.10 * away); mag.rotation.x = -0.35 * away;
  out.hand = f > 0.05 && f < 0.64 ? [M.magAt.x + mag.position.x - rest.x - 0.012, M.magAt.y + mag.position.y - rest.y - 0.046, M.magAt.z + mag.position.z - rest.z] : null; out.on = out.hand ? 'mag' : 'grip'; }
export const launcher = {
  // the drum: turned on a quarter after each shot; what's been fired has no nose left in front, and its case stays till it's tipped out
  scotch(B, V, s, st, { f, rl, fired, since }) {
    const n = s.turned || 0; if (!s.spent) s.spent = [0, 0, 0, 0]; if (fired && s.was !== st.lastShot) { s.spent[(4 - n % 4) % 4] = 1; s.turned = n + 1; s.hot = true; } if (!rl && st.mag === 4) s.spent.fill(0);
    const F = rl ? filling(f) : null, was = s.hot ? smooth((since - 0.12) / 0.26) : 1, over = s.hot && since > 0.38 ? Math.exp(-(since - 0.38) * 26) * Math.sin((since - 0.38) * 60) * 0.03 : 0;
    if (rl && f > 0.9) s.spent.fill(0); B.drum.rotation.z = ((s.turned || 0) - 1 + was) * Q + over + (F ? (F.turn ?? F.n) * Q : 0);
    B.thumb.position.z = B.thumb.userData.rest.z + V.thumb * (rl ? Math.max(bump(f, 0.01, 0.13), 0.6 * bump(f, 0.8, 0.88)) : 0);
    const at = (4 - (s.turned || 0) % 4) % 4; for (let i = 0; i < 4; i++) { const S = B['shell' + i], N = B['nose' + i], k = (at - i + 8) % 4, drop = clamp((f - 0.17 - i * 0.012) * (rl ? rl.T : 0), 0, 1), gone = rl ? f > 0.3 && k >= F.n : false, out = rl && f <= 0.3;      // (k: how many go in before this one)
      S.scale.setScalar(gone ? 0.0001 : 1); N.scale.setScalar(gone || (s.spent[i] && !(rl && f > 0.3)) ? 0.0001 : 1); for (const b of [S, N]) b.position.z = b.userData.rest.z + (out ? 0.16 * drop * drop * 4 : 0); } },
  // the rocket launcher: the hammer falls with the shot and is thumbed back as the next rocket's in; the button through its housing is pushed across; the front sight springs up as it's shouldered
  rpg(B, V, s, st, { f, rl, fired, dt, spring }) {
    const up = st.mode !== undefined && st.ready === false ? 0 : 1, cock = rl ? span(f, 0.8, 0.88) : st.mag === 0 || (fired && s.was !== st.lastShot) || s.fell ? 0 : 1; if (fired) s.fell = true; if ((rl && f > 0.8) || (st.mag > 0 && !fired)) s.fell = false;
    const h = fired ? (s.ham = { x: 0, v: 0 }) : spring(s, 'ham', cock, 60, 0.62, dt); B.hammer.rotation.x = V.hammer * h.x; B.button.position.x = B.button.userData.rest.x + V.button * spring(s, 'but', up, 46, 0.6, dt).x; B.leaf.rotation.x = V.leaf * (1 - spring(s, 'leaf', up, 26, 0.34, dt).x);
    const o = s.loop; if (B.loop2 && o) B.loop2.rotation.x = spring(s, 'loop2', o.x, 13, 0.16, dt).x; },
};
