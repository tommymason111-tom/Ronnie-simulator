// THE FLAMETHROWER'S SMALL PARTS (docs/guns.md): as it's brought up its two sights fold up, the red lid's flipped off the switch and
// the burner's little flame lights; that flame dips and flares with every burst; the needle on the bottle falls as it's used; and to
// change bottles the tap's shut and the catch is thrown, then the other way about. Worked out from the clock, all but when it was brought up
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), span = (f, a, b) => { const k = clamp((f - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export function burnerMoves(gun, G, B, V, st, s, t, f, since) {
  const P = gun.userData.parts, R = gun.userData.rest, rl = st.rl, a = st.ready === false ? 0 : t - (s.up ?? (s.up = t)); if (st.ready === false) s.up = undefined;
  const up = span(a, 0.10, 0.34), over = Math.sin(clamp((a - 0.34) / 0.2, 0, 1) * Math.PI) * 0.07;
  if (B.sight_r) B.sight_r.rotation.x = Math.PI / 2 * (1 - up) - over; if (B.sight_f) B.sight_f.rotation.x = Math.PI / 2 * (1 - up) - over;
  if (B.flip) B.flip.rotation.z = V.flip * (span(a, 0.22, 0.40) + over); if (B.switch) B.switch.rotation.y = V.switch * span(a, 0.40, 0.46);
  // out with the tap shut, and lit again once it's open
  const lit = span(a, 0.46, 0.60) * (rl ? 1 - span(f, 0.05, 0.10) + span(f, 0.95, 0.99) : 1), burn = since >= 0 ? Math.exp(-since * 9) : 0, w = 1 + 0.13 * Math.sin(t * 31) + 0.08 * Math.sin(t * 53 + 1) + burn * (0.7 + 0.3 * Math.sin(t * 90));
  if (B.pilot) { const k = Math.max(0.0001, lit); B.pilot.scale.set(k * (0.9 + 0.1 * w), k * (0.9 + 0.1 * w), k * w); }
  // what's fixed to the bottle goes with it
  const turned = rl ? span(f, 0.03, 0.12) * (1 - span(f, 0.84, 0.94)) : 0, off = P.mag && R.mag ? P.mag.position : null, left = st.mode === undefined ? 1 : clamp(st.mag / G.mag, 0, 1), k = rl && f > 0.5 ? 1 : left;
  for (const n of ['tap', 'needle']) { const b = B[n]; if (!b) continue; if (off) { b.position.copy(b.userData.rest).add(off).sub(R.mag); b.scale.setScalar(P.mag.visible ? 1 : 0.0001); } }
  if (B.tap) B.tap.rotation.y = V.tap * turned; if (B.needle) B.needle.rotation.x = (1 - 2 * (s.fuel = s.fuel === undefined ? k : s.fuel + (k - s.fuel) * 0.14)) * 2 + 0.05 * burn * Math.sin(t * 70);
  if (B.hasp) B.hasp.rotation.z = V.hasp * (rl ? span(f, 0.10, 0.17) * (1 - span(f, 0.79, 0.83)) : 0);
}
