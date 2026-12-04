
// ---------------------------------------------------------------------------------------------------- the garden
// a flower pot: a tapered body on a foot ring, a rolled rim band, the soil level sunk inside (potSoil sits at 0.25 s)
export function flowerPot(k, x, z, s, col) {
  const P = put(k, x, z, 0), dk = shade(col, 0.85);
  P(turned([[0, 0], [0.1 * s, 0], [0.108 * s, 0.006 * s], [0.104 * s, 0.016 * s], [0.112 * s, 0.022 * s], [0.152 * s, 0.232 * s], [0.168 * s, 0.236 * s], [0.172 * s, 0.25 * s], [0.172 * s, 0.284 * s], [0.164 * s, 0.292 * s], [0.152 * s, 0.288 * s], [0.146 * s, 0.26 * s], [0.14 * s, 0.245 * s], [0, 0.245 * s]], 24),
    col, col === 0xd0c8b8 || col === 0x3a6a9a || col === 0x8fb070 ? GLAZE : STONE, 0, 0, 0, [0, 0, 0], { gloss: col === 0xb8603a || col === 0xa8552f || col === 0xc87a4a ? 0.08 : 0.75 });
  P(ring(0.172 * s, 0.003 * s, 24, 4), dk, STONE, 0, 0.236 * s, 0, [Math.PI / 2, 0, 0], { gloss: 0.1 });       // the line under the rim
}
// a stepping stone: a worn irregular slab, a little proud of the lawn
export function stepStone(k, x, z, r, col, seed = 0) {
  const g = turned([[0, 0], [r + 0.02, 0], [r + 0.015, 0.03], [r, 0.045], [r - 0.02, 0.05], [0, 0.052]], 18), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), f = 1 + 0.07 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 7 + seed * 2.3); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f * 0.92); }
  g.computeVertexNormals(); k.parts.push(sp(g, col, STONE, [x, 0, z], [0, seed, 0], { gloss: 0.08 }));
}
// a solar garden light: a stake, a stem, a frosted lens, a cap with its little solar panel
export function solarLight(k, x, z) {
  const P = put(k, x, z, 0), BK = 0x1a1a1a;
  P(turned([[0, 0], [0.008, 0.06], [0.012, 0.08], [0.012, 0.3], [0, 0.3]], 8), BK, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
  P(turned([[0.012, 0.3], [0.035, 0.31], [0.04, 0.315], [0, 0.315]], 14), BK, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
  P(turned([[0.032, 0.315], [0.036, 0.33], [0.036, 0.36], [0.034, 0.365]], 14), 0xf4f0e0, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.9 });
  P(turned([[0.045, 0.36], [0.05, 0.37], [0.046, 0.385], [0, 0.39]], 16), BK, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
  P(bev(0.05, 0.004, 0.05, 0.002), 0x1a2a4a, GLAZE, 0, 0.39, 0, [0, 0, 0], { gloss: 0.95 });
  for (const t of [-1, 1]) P(bev(0.05, 0.0015, 0.002, 0.0005), 0x8a9aaa, METAL, 0, 0.3925, t * 0.008);
}
// a fence post cap: a pyramid weathering cap on a square post top (x, y = the post's top, z)
export function postCap(k, x, y, z, w, col) {
  k.parts.push(sp(bev(w + 0.03, 0.02, w + 0.03, 0.005), col, WOOD, [x, y + 0.01, z], [0, 0, 0], { gloss: 0.2 }));
  k.parts.push(sp(new THREE.ConeGeometry((w + 0.03) * 0.72, 0.05, 4, 1).rotateY(Math.PI / 4), col, WOOD, [x, y + 0.045, z], [0, 0, 0], { gloss: 0.2 }));
}
// an old toilet pan (front toward local -z): a footed pedestal, the bowl with its rim and the water in it, a wooden
// seat and the lid up against the cistern pipe, hinges, the bolts at the foot
export function looPan(k, x, z, ry, col = 0xd8d0b4, wood = 0x6a4a2a) {
  const P = put(k, x, z, ry), o = { gloss: 0.8 };
  P(turned([[0, 0], [0.14, 0], [0.145, 0.012], [0.11, 0.05], [0.1, 0.2], [0.13, 0.3], [0, 0.3]], 20).scale(1, 1, 1.15), col, GLAZE, 0, 0, 0.02, [0, 0, 0], o);
  P(turned([[0.0, 0.28], [0.16, 0.3], [0.2, 0.38], [0.205, 0.41], [0.19, 0.415], [0.15, 0.36], [0.06, 0.3], [0, 0.29]], 24).scale(1, 1, 1.18), col, GLAZE, 0, 0, -0.02, [0, 0, 0], o);
  P(new THREE.CylinderGeometry(0.075, 0.075, 0.004, 16).scale(1, 1, 1.2), 0xb8b898, GLAZE, 0, 0.33, -0.03, [0, 0, 0], { gloss: 0.95 });      // the water
  const seat = new THREE.TorusGeometry(0.17, 0.028, 6, 24); seat.rotateX(Math.PI / 2); seat.scale(1, 0.5, 1.18); P(seat, wood, WOOD, 0, 0.43, -0.02, [0, 0, 0], { gloss: 0.45 });
  P(bev(0.38, 0.03, 0.46, 0.02, 2), wood, WOOD, 0, 0.68, 0.24, [-1.4, 0, 0], { gloss: 0.45, grain: Z1 });                                   // the lid, up
  for (const t of [-1, 1]) { P(bev(0.03, 0.02, 0.05, 0.006), 0xb0b4b8, METAL, t * 0.1, 0.43, 0.2, [0, 0, 0], { gloss: 0.8 });           // hinges
    P(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), 0xb0b4b8, METAL, t * 0.12, 0.006, 0.0, [0, 0, 0], { gloss: 0.8 }); }               // the bolt caps
  k.blockers.push({ x0: x - 0.22, x1: x + 0.22, z0: z - 0.22, z1: z + 0.22, y1: 0.45 });
}
// an old cast-iron high-level cistern (front toward local -z), ribbed, on scrolled brackets, a lever arm
export function cistern(k, x, y, z, ry, col = 0x2a3a2e) {
  const P = put(k, x, z, ry, y), o = { gloss: 0.4 };
  P(bev(0.46, 0.24, 0.2, 0.02, 2), col, METAL, 0, 0, 0, [0, 0, 0], o);
  P(bev(0.48, 0.03, 0.22, 0.01, 2), shade(col, 0.8), METAL, 0, 0.13, 0, [0, 0, 0], o);
  for (let i = 0; i < 5; i++) P(bev(0.012, 0.18, 0.012, 0.004), shade(col, 1.15), METAL, -0.16 + i * 0.08, 0, -0.105, [0, 0, 0], o);
  P(bev(0.22, 0.04, 0.04, 0.01), shade(col, 1.15), METAL, 0, -0.08, -0.105, [0, 0, 0], o);
  for (const t of [-1, 1]) P(ring(0.06, 0.012, 10, 4, Math.PI / 2), 0x222222, METAL, t * 0.17, -0.12, 0.02, [0, Math.PI / 2, Math.PI], { gloss: 0.4 });
}
