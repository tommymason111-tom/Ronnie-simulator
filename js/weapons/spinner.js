// THE MINIGUN'S SMALL PARTS (docs/guns.md): the barrels turn with the motor (up to speed and down again: sndguns.js says how fast), and
// with every shot the toothed wheel goes round one tooth and each round in the belt climbs into the next one's place. To change tins the
// lid's thrown up, the old tin goes by its handle with its belt, the new one's hung on and the lid's shut over it. BELT is tools/weapons/make/gravy.py's
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), span = (f, a, b) => { const k = clamp((f - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const BELT = [[-0.0995, 0.0995], [-0.0995, 0.1120], [-0.0998, 0.1245], [-0.0968, 0.1365], [-0.0885, 0.1445], [-0.0765, 0.1440], [-0.0665, 0.1370], [-0.0570, 0.1290]];      // (the first is out of sight, in the tin)
export function spinMoves(gun, B, V, st, s, t, f, since, fired) {
  const P = gun.userData.parts, R = gun.userData.rest, rl = st.rl; if (B.barrels) B.barrels.rotation.z = (B.barrels.rotation.z + (st.spinK || 0) * 0.66) % (Math.PI * 2);
  if (fired && s.was !== st.lastShot) s.teeth = ((s.teeth || 0) + 1) % 7;
  const u = since >= 0 && since < 0.06 ? since / 0.06 : 1, off = P.mag && R.mag ? P.mag.position : null, seen = !P.mag || P.mag.visible, left = st.mode === undefined || (rl && f > 0.5) ? 99 : st.mag;
  if (B.sprocket) B.sprocket.rotation.z = -((s.teeth || 0) - 1 + u) * Math.PI * 2 / 7;
  for (let i = 0; i < 7; i++) { const b = B['round' + i]; if (!b) continue; const p = BELT[i], q = BELT[i + 1], r = b.userData.rest; b.position.set(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, r.z); if (off) b.position.add(off).sub(R.mag); b.scale.setScalar(seen && 6 - i < left ? 1 : 0.0001); }
  if (B.lid) { const o = rl ? span(f, 0.05, 0.13) * (1 - span(f, 0.80, 0.86)) : 0; B.lid.rotation.z = V.lid * o - (rl && f > 0.86 && f < 0.93 ? 0.09 * Math.sin((f - 0.86) / 0.07 * Math.PI) : 0) + (since >= 0 && since < 0.05 ? -0.02 * Math.sin(since * 120) : 0); }
  if (B.handle) { const o = rl ? span(f, 0.12, 0.20) * (1 - span(f, 0.76, 0.84)) : 0; B.handle.rotation.z = V.handle * o; if (off) { B.handle.position.copy(B.handle.userData.rest).add(off).sub(R.mag); B.handle.scale.setScalar(seen ? 1 : 0.0001); } }
  if (B.catch) { const a = t - (s.up ?? (s.up = t)); B.catch.rotation.x = V.catch * (1 - span(a, 0.18, 0.26)); }
}
