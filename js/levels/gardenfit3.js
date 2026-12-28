// LEWIS'S HOUSE, PART 3 OF THE REMODEL (docs/remodel/garden.md): the house's shell and the last plain things, brought
// up to the detail of the best things on the map. Same rules as gardenfit.js: every part says what it's made of
// (surface.js), everything merges into the level's furniture (no new materials, no extra draws).
//   windowUnit()   a uPVC (or stained timber) window in a hole: profiled frame, mullions and transom, beads and gaskets,
//                  top-hung or side-hung sashes with handles, a trickle vent, an outside sill with a drip, a window board
//   gutterRun() / downpipeRun() / pipeRun() / wallTap()   rainwater and waste pipes, any wall
//   ridgeRun()     half-round ridge or hip tiles bedded on mortar; fasciaRun() a moulded fascia, soffit and its vents
//   aerial()       a TV aerial: mast, clamps, boom, dipole box, directors and reflector, the cable
//   streak()       a rain streak that fades down a wall
// and the house's insides (doors, stairs, fridge, the corner of the L sofa, the games console, the dining table's things).
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { sp, bev, moulding, turned, cushion, WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE, PLAIN } from './surface.js';
import { put, onWall, rodG, ring, shade, knob, framedFront, mould } from './gardenfit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), X1 = V3(1, 0, 0);
const lath = (pts, seg = 16) => turned(pts, seg);
const rotX = (g) => g.rotateX(Math.PI / 2), rotZ = (g) => g.rotateZ(Math.PI / 2);
let _sd = 11; onReseed(() => { _sd = 11; }); const rnd = () => (_sd = (_sd * 16807) % 2147483647) / 2147483647;
export const reseed = (s) => { _sd = s; };

// ---------------------------------------------------------------------------------------------------- windows
// a lever window handle on a sash face (local -z out of the face at lz), pointing down
function leverHandle(P, col, lx, y, lz, s = 1) {
  P(bev(0.032, 0.075, 0.01, 0.004, 2), col, PAINT, lx, y, lz - 0.005, [0, 0, 0], { gloss: 0.6 });
  P(rotX(lath([[0.011, 0], [0.012, 0.008], [0.009, 0.016], [0, 0.017]], 10)), col, PAINT, lx, y + 0.02, lz - 0.01, [0, 0, 0], { gloss: 0.6 });
  P(bev(0.014, 0.11 * s, 0.012, 0.005, 2), col, PAINT, lx, y + 0.02 - 0.05 * s, lz - 0.024, [0, 0, 0], { gloss: 0.6 });
  P(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 8).rotateX(Math.PI / 2), 0xb0b0b0, METAL, lx, y - 0.024, lz - 0.011, [0, 0, 0], { gloss: 0.8 });
}
// a rectangle of four bars (centred at lx, y; w x h outside; bar b wide, d deep) at depth lz
function rect(P, col, kind, lx, y, lz, w, h, b, d, o = {}) {
  P(bev(w, b, d, Math.min(0.005, b / 3)), col, kind, lx, y + h / 2 - b / 2, lz, [0, 0, 0], { grain: X1, ...o }); P(bev(w, b, d, Math.min(0.005, b / 3)), col, kind, lx, y - h / 2 + b / 2, lz, [0, 0, 0], { grain: X1, ...o });
  for (const s of [-1, 1]) P(bev(b, h - 2 * b + 0.002, d, Math.min(0.005, b / 3)), col, kind, lx + s * (w / 2 - b / 2), y, lz, [0, 0, 0], { grain: UP, ...o });
}
// beads round a pane (w x h, the glass at lz) and a black gasket line, on the side `side` (-1 out, +1 in)
function beads(P, col, kind, lx, y, lz, w, h, side, o) {
  const b = 0.016, d = 0.018, z = lz + side * (d / 2 + 0.002);
  rect(P, col, kind, lx, y, z, w, h, b, d, o);
  rect(P, 0x1a1a1a, PAINT, lx, y, lz + side * 0.002, w - 2 * b + 0.006, h - 2 * b + 0.006, 0.005, 0.004, { gloss: 0.4 });
}
// the window: in a hole s0..s1 x y0..y1 of a wall along `axis` at c, t thick; `out` the outside's direction.
// panes: columns; top: the height of the top lights (0: none); open: 'top' | 'side' | 'none'
export function windowUnit(k, axis, c, s0, s1, y0, y1, { out = -1, t = 0.2, col = 0xf4f4f0, kind = PAINT, gloss = 0.45, panes = 2, top = 0, open = 'top',
  sillOut = true, sillIn = true, sillCol = null, inCol = null, handleCol = null, vent = true } = {}) {
  const W = s1 - s0, P = onWall(k, axis, c, (s0 + s1) / 2, out), o = { gloss }, hc = handleCol ?? (kind === PAINT ? 0xf0f0ee : 0xc9a24a);
  const FD = Math.min(0.068, t - 0.05), FW = 0.058, fz = -t / 2 + 0.03 + FD / 2, fOut = fz - FD / 2;      // (frame centre depth, its outer face)
  const yb = y0 + (sillOut ? 0.022 : 0), H = y1 - yb, cy = (yb + y1) / 2;
  // the frame, its members rounded like uPVC (or eased timber), and a chamfered sight line round the opening outside
  rect(P, col, kind, 0, cy, fz, W, H, FW, FD, o);
  rect(P, shade(col, 0.96), kind, 0, cy, fOut - 0.003, W - 2 * FW + 0.012, H - 2 * FW + 0.012, 0.012, 0.006, o);
  const n = Math.max(1, panes), cw = W / n, ty = top > 0 ? y1 - top : null;
  for (let i = 1; i < n; i++) P(bev(0.066, H - 2 * FW + 0.002, FD - 0.004, 0.005), col, kind, -W / 2 + i * cw, cy, fz, [0, 0, 0], { grain: UP, ...o });
  if (ty != null) P(bev(W - 2 * FW + 0.002, 0.062, FD - 0.004, 0.005), col, kind, 0, ty, fz, [0, 0, 0], { grain: X1, ...o });
  // each pane: beads and gaskets both sides; the opening ones get a sash (proud of the frame outside) and a handle inside
  for (let i = 0; i < n; i++) {
    const x0 = -W / 2 + i * cw + (i === 0 ? FW : 0.033), x1 = -W / 2 + (i + 1) * cw - (i === n - 1 ? FW : 0.033), px = (x0 + x1) / 2, pw = x1 - x0;
    const rows = ty != null ? [[yb + FW, ty - 0.031, false], [ty + 0.031, y1 - FW, true]] : [[yb + FW, y1 - FW, open === 'side']];
    for (const [ya, yc, opens0] of rows) {
      const ph = yc - ya, py = (ya + yc) / 2, opens = opens0 && (open === 'side' ? (n === 1 || i === n - 1) : open === 'top' && (n <= 2 || i % 2 === 0));
      if (opens) {      // a sash: its own rounded frame sitting in the opening, lapping the frame outside
        const sb = 0.05; rect(P, col, kind, px, py, fOut + 0.022, pw + 0.016, ph + 0.016, sb, 0.05, o);
        beads(P, col, kind, px, py, fz + 0.004, pw - 2 * sb + 0.016, ph - 2 * sb + 0.016, 1, o);
        if (open === 'side') leverHandle(P, hc, px - pw / 2 + 0.03, py, fz + FD / 2 + 0.003 - 0.016, 1);
        else leverHandle(P, hc, px, ya + 0.04, fz + FD / 2 + 0.003 - 0.016, 1);
        rect(P, 0x1a1a1a, PAINT, px, py, fOut - 0.003, pw + 0.02, ph + 0.02, 0.004, 0.004, { gloss: 0.4 });      // (the seal round it)
      } else { beads(P, col, kind, px, py, fz, pw, ph, 1, o); beads(P, col, kind, px, py, fz, pw, ph, -1, o); }
    }
  }
  if (vent && kind === PAINT && W > 0.6) { P(bev(Math.min(0.42, W * 0.45), 0.02, 0.014, 0.004), col, kind, 0, y1 - FW / 2, fz + FD / 2 + 0.007, [0, 0, 0], o);      // a trickle vent on the head, inside
    P(bev(Math.min(0.38, W * 0.4), 0.004, 0.004, 0.001), 0x2a2a2a, PAINT, 0, y1 - FW / 2, fz + FD / 2 + 0.0145); }
  // the outside sill: sloped, a nose with a drip groove under it, horns past the reveal with end caps
  if (sillOut) { const sc = sillCol ?? col;
    mould(P, sc, kind, [[0, 0], [fOut + t / 2, 0], [fOut + t / 2, 0.0175], [0, 0.022]].map(([a, b]) => [a, b]), W, 0, y0, fOut, 0, o);
    const prof = [[0, 0.0175], [0, -0.022], [0.004, -0.026], [0.012, -0.026], [0.012, -0.02], [0.017, -0.02], [0.017, -0.026], [0.044, -0.026], [0.05, -0.02], [0.05, 0.006], [0.046, 0.011]];
    mould(P, sc, kind, prof, W + 0.1, 0, y0, -t / 2, 0, o);
    for (const s of [-1, 1]) P(bev(0.006, 0.04, 0.052, 0.002), sc, kind, s * (W / 2 + 0.053), y0 - 0.006, -t / 2 - 0.027, [0, 0, 0], o); }
  // the window board inside: in the reveal, then a bullnosed nose over the wall face
  if (sillIn) { const ic = inCol ?? (kind === PAINT ? 0xf6f3ec : col), back = fz + FD / 2;
    P(bev(W, 0.022, t / 2 + 0.012 - back, 0.002), ic, kind, 0, y0 + 0.011, (back + t / 2 + 0.012) / 2, [0, 0, 0], { gloss: 0.4, grain: X1 });
    mould(P, ic, kind, [[0, 0], [0.02, 0], [0.028, 0.004], [0.032, 0.011], [0.028, 0.018], [0.02, 0.022], [0, 0.022]], W + 0.08, 0, y0, t / 2 + 0.012 + 0.0001, Math.PI, { gloss: 0.4 }); }
}

// ---------------------------------------------------------------------------------------------------- rainwater
// a run of pipe through points (world), radius r, with a fitting at every bend
export function pipeRun(k, pts, r, col, { kind = PAINT, gloss = 0.45, collars = true } = {}) {
  for (let i = 1; i < pts.length; i++) k.parts.push(sp(rodG(pts[i - 1], pts[i], r, 12), col, kind, [0, 0, 0], [0, 0, 0], { gloss }));
  if (collars) for (let i = 1; i < pts.length - 1; i++) k.parts.push(sp(new THREE.SphereGeometry(r * 1.18, 12, 8), col, kind, pts[i], [0, 0, 0], { gloss }));
}
// a pipe clip on a wall: a saddle round the pipe, two lugs screwed to the wall (axis/c the wall, d the way out of it)
export function pipeClip(k, axis, c, a, y, d, r, off, col) {
  const P = onWall(k, axis, c, a, d);
  P(ring(r + 0.004, 0.005, 16, 4), col, PAINT, 0, y, -off, [Math.PI / 2, 0, 0], { gloss: 0.4 });
  P(bev(0.012, 0.022, off - 0.002, 0.003), col, PAINT, 0, y, -off / 2 + 0.001, [0, 0, 0], { gloss: 0.4 });
  for (const s of [-1, 1]) { P(bev(0.026, 0.024, 0.006, 0.002), col, PAINT, s * (r + 0.018), y, -0.003, [0, 0, 0], { gloss: 0.4 });
    P(new THREE.CylinderGeometry(0.0042, 0.005, 0.0035, 8).rotateX(-Math.PI / 2), 0x8a8a8a, METAL, s * (r + 0.02), y, -0.00775, [0, 0, 0], { gloss: 0.7 }); }
}
// a half-round gutter along a wall's eaves: the trough with its rolled front bead, stop ends, union clips at the
// joints, fascia brackets, and outlets (with their drop) at the downpipes. wall: axis/c, the fascia face at `face`
// (out from the wall's line, toward d), a0..a1 along it, at height y (the gutter's rim)
export function gutterRun(k, axis, c, a0, a1, y, d, face, outlets = [], col = 0x1a1a1a) {
  const P = onWall(k, axis, c, (a0 + a1) / 2, d), L = a1 - a0, R = 0.058, gz = -face - R - 0.008, o = { gloss: 0.5 };
  const tr = new THREE.CylinderGeometry(R, R, L, 16, 1, true, Math.PI / 2, Math.PI); tr.rotateZ(Math.PI / 2);
  P(tr, col, PAINT, 0, y, gz, [0, 0, 0], o); P(tr.clone().scale(1, 0.96, 0.96), shade(col, 0.8), PAINT, 0, y, gz, [0, 0, 0], o);
  P(rotZ(new THREE.CylinderGeometry(0.008, 0.008, L, 8)), col, PAINT, 0, y, gz - R, [0, 0, 0], o);         // the rolled bead along the front
  for (const s of [-1, 1]) P(new THREE.CircleGeometry(R + 0.004, 14, Math.PI, Math.PI).rotateY(s * Math.PI / 2), col, PAINT, s * L / 2, y, gz, [0, 0, 0], o);
  for (let a = -L / 2 + 0.25; a < L / 2 - 0.1; a += 0.9) { const br = new THREE.TorusGeometry(R + 0.006, 0.005, 4, 12, Math.PI); br.rotateX(Math.PI); br.rotateY(Math.PI / 2);
    P(br, col, PAINT, a, y, gz, [0, 0, 0], o); P(bev(0.03, 0.05, 0.008, 0.002), col, PAINT, a, y - 0.03, -face - 0.004, [0, 0, 0], o); }
  for (let a = -L / 2 + 2.0; a < L / 2 - 0.5; a += 2.0) P(rotZ(new THREE.CylinderGeometry(R + 0.008, R + 0.008, 0.07, 14, 1, true, Math.PI / 2, Math.PI)), col, PAINT, a, y + 0.002, gz, [0, 0, 0], o);   // union clips
  for (const a of outlets) { P(lath([[0.044, 0], [0.044, 0.04], [0.05, 0.05], [0.07, 0.05], [0.07, 0.056]], 14), col, PAINT, a - (a0 + a1) / 2, y - R - 0.04, gz, [0, 0, 0], o); }
}
// a downpipe on a wall: the swan neck from the gutter outlet back to the wall, the pipe in 2m lengths with sockets,
// clips, and a shoe at the foot over a gully (its grate in a square surround)
export function downpipeRun(k, axis, c, a, top, d, gutterOut, { col = 0x1a1a1a, r = 0.034, off = 0.07, gully = true } = {}) {
  const w = (lz, y) => axis === 'x' ? [a, y, c + d * lz] : [c + d * lz, y, a];
  const yN = top - 0.3;
  pipeRun(k, [w(gutterOut, top), w(gutterOut, top - 0.08), w(off, yN), w(off, 0.16)], r, col);
  for (let y = yN - 0.05; y > 0.4; y -= 1.8) k.parts.push(sp(new THREE.CylinderGeometry(r + 0.005, r + 0.005, 0.07, 14), col, PAINT, w(off, y), [0, 0, 0], { gloss: 0.5 }));   // sockets
  for (let y = yN - 0.25; y > 0.5; y -= 1.4) pipeClip(k, axis, c, a, y, d, r, off, col);
  const sh = new THREE.CylinderGeometry(r, r * 1.15, 0.14, 14); sh.rotateX(d * (axis === 'x' ? 0.7 : 0)); sh.rotateZ(axis === 'z' ? -d * 0.7 : 0);
  k.parts.push(sp(sh, col, PAINT, w(off + 0.04, 0.11), [0, 0, 0], { gloss: 0.5 }));
  if (gully) { const G = onWall(k, axis, c, a, d), gz = -(off + 0.13);
    G(bev(0.3, 0.05, 0.3, 0.01), 0x8a8780, STONE, 0, 0.012, gz, [0, 0, 0], { gloss: 0.1 });
    G(bev(0.2, 0.006, 0.2, 0.004), 0x2a2a2a, METAL, 0, 0.038, gz, [0, 0, 0], { gloss: 0.4 });
    for (let i = -3; i <= 3; i++) G(bev(0.012, 0.006, 0.18, 0.002), 0x111111, METAL, i * 0.025, 0.041, gz, [0, 0, 0], { gloss: 0.3 }); }
}
// an outside tap on any wall: a wall plate elbow, the body, a crutch handle on its spindle, the hose connector
export function wallTap(k, axis, c, a, y, d) {
  const P = onWall(k, axis, c, a, d), BR = 0xb5913e, o = { gloss: 0.8 };
  P(lath([[0.032, 0], [0.032, 0.006], [0.02, 0.012], [0, 0.012]], 16).rotateX(-Math.PI / 2), BR, METAL, 0, y, 0, [0, 0, 0], o);
  P(rotX(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 12)), BR, METAL, 0, y, -0.045, [0, 0, 0], o);
  P(new THREE.SphereGeometry(0.022, 12, 8), BR, METAL, 0, y, -0.08, [0, 0, 0], o);
  P(new THREE.CylinderGeometry(0.013, 0.011, 0.06, 12), BR, METAL, 0, y - 0.035, -0.085, [0, 0, 0], o);
  P(lath([[0.017, 0], [0.017, 0.018], [0.014, 0.022], [0.014, 0.03], [0, 0.03]], 14).rotateX(Math.PI), 0x2a7a3a, PAINT, 0, y - 0.065, -0.085, [0, 0, 0], { gloss: 0.5 });
  P(new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8), 0xc0c0c0, METAL, 0, y + 0.04, -0.08, [0, 0, 0], o);
  for (const r of [0, Math.PI / 2]) P(bev(0.08, 0.01, 0.012, 0.004), 0xc8102e, PAINT, 0, y + 0.065, -0.08, [0, r, 0], { gloss: 0.6 });
  P(lath([[0.01, 0], [0.01, 0.008], [0, 0.012]], 10), 0xc8102e, PAINT, 0, y + 0.067, -0.08, [0, 0, 0], { gloss: 0.6 });
}
// a rain streak fading down a wall face (axis/c the face, d out of it), from y downward, `len` long
export function streak(k, axis, c, a, y, len, w, d, col, base) {
  const g = new THREE.PlaneGeometry(w, len, 1, 4); g.translate(0, -len / 2, 0); g.rotateY(Math.PI);
  const P = onWall(k, axis, c, a, d); P(g, col, PAINT, 0, y, -0.003, [0, 0, 0], { gloss: 0.08 });
  const gg = k.parts[k.parts.length - 1], ca = gg.attributes.color, A = new THREE.Color(col), Bc = new THREE.Color(base), q = new THREE.Color(), pa = gg.attributes.position;
  let ymin = Infinity, ymax = -Infinity; for (let i = 0; i < pa.count; i++) { ymin = Math.min(ymin, pa.getY(i)); ymax = Math.max(ymax, pa.getY(i)); }
  for (let i = 0; i < ca.count; i++) { const t = (pa.getY(i) - ymin) / Math.max(1e-4, ymax - ymin); q.copy(Bc).lerp(A, Math.pow(t, 1.6)); ca.setXYZ(i, q.r, q.g, q.b); }
}

// ---------------------------------------------------------------------------------------------------- roof
// half-round tiles from a to b (world points on the line the tiles sit on), bedded on a mortar strip, with a joint ring
export function ridgeRun(k, a, b, { R = 0.11, L = 0.45, col = 0x6a4434, mortar = 0x9a948a } = {}) {
  const A = V3(...a), Bv = V3(...b), d = Bv.clone().sub(A), len = d.length(), u = d.clone().normalize(), n = Math.max(1, Math.round(len / L));
  const v = UP.clone().addScaledVector(u, -UP.dot(u)).normalize(), w = u.clone().cross(v), M = new THREE.Matrix4().makeBasis(w, u, v);
  const at = (g, t) => { g.applyMatrix4(M); const p = A.clone().addScaledVector(d, t); g.translate(p.x, p.y, p.z); return g; };
  for (let i = 0; i < n; i++) {
    k.parts.push(sp(at(new THREE.CylinderGeometry(R, R, len / n - 0.012, 14, 1, true, -Math.PI / 2, Math.PI), (i + 0.5) / n), shade(col, 0.92 + ((i * 37) % 9) / 60), STONE, [0, 0, 0], [0, 0, 0], { gloss: 0.18 }));
    if (i > 0) k.parts.push(sp(at(new THREE.TorusGeometry(R + 0.004, 0.009, 4, 12, Math.PI).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2), i / n), mortar, STONE, [0, 0, 0], [0, 0, 0], { gloss: 0.05 }));
  }
  for (const s of [-1, 1]) k.parts.push(sp(at(new THREE.BoxGeometry(0.05, len, 0.08).translate(s * (R - 0.012), 0, -0.035), 0.5), mortar, STONE, [0, 0, 0], [0, 0, 0], { gloss: 0.05 }));
}
// a fascia along the eaves (a moulded uPVC board with a lip), the soffit behind it with round vents, from a0 to a1
// along a wall (axis/c the wall's outer face line, d out of it), the soffit `deep` out from the wall, its underside at y
export function fasciaRun(k, axis, c, a0, a1, y, d, deep, col = 0x2a2420, vents = true) {
  const P = onWall(k, axis, c, (a0 + a1) / 2, d), L = a1 - a0, o = { gloss: 0.4 };
  P(bev(L, 0.012, deep - 0.02, 0.003), col, PAINT, 0, y + 0.006, -(deep - 0.02) / 2, [0, 0, 0], o);
  mould(P, col, PAINT, [[0, 0], [0.02, 0], [0.024, 0.006], [0.024, 0.16], [0.03, 0.172], [0.03, 0.19], [0, 0.19]], L + 0.03, 0, y - 0.03, -deep + 0.02, 0, o);
  if (vents) for (let a = -L / 2 + 0.6; a < L / 2 - 0.3; a += 1.2) { P(lath([[0.035, 0], [0.035, 0.004], [0.028, 0.008], [0, 0.008]], 16).rotateX(Math.PI), shade(col, 1.25), PAINT, a, y, -deep / 2, [0, 0, 0], o);
    for (let i = -2; i <= 2; i++) P(bev(0.05 - Math.abs(i) * 0.008, 0.002, 0.004, 0.001), 0x0e0e0e, PAINT, a, y - 0.008, -deep / 2 + i * 0.011); }
}
// a TV aerial on a mast: the mast with its cap, two clamp brackets, the boom, the dipole box, a row of directors on
// clips, the reflector, the coax down the mast
export function aerial(k, x, y, z, h, ry = 0) {
  const P = put(k, x, z, ry, y), AL = 0xb8bcc0, o = { gloss: 0.75 };
  P(new THREE.CylinderGeometry(0.019, 0.019, h, 10), AL, METAL, 0, h / 2, 0, [0, 0, 0], o); P(lath([[0.021, 0], [0.021, 0.02], [0.012, 0.03], [0, 0.03]], 10), 0x222222, PAINT, 0, h, 0);
  for (const yy of [0.12, 0.42]) { P(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 10), 0x8a8a8a, METAL, 0, yy, 0, [0, 0, 0], o); P(bev(0.16, 0.03, 0.03, 0.004), 0x8a8a8a, METAL, 0, yy, 0.0, [0, 0, 0], o); }
  const by = h - 0.1, L = 0.9;
  P(bev(0.06, 0.07, 0.05, 0.008), 0x7a7a7a, METAL, 0, by, 0, [0, 0, 0], o);
  P(rotX(new THREE.CylinderGeometry(0.012, 0.012, L, 8)), AL, METAL, 0, by, -L / 2 + 0.15, [0, 0, 0], o);
  P(bev(0.07, 0.05, 0.08, 0.012), 0x2a2a2a, PAINT, 0, by + 0.035, -0.05, [0, 0, 0], { gloss: 0.5 });
  P(rotZ(new THREE.CylinderGeometry(0.005, 0.005, 0.36, 6)), AL, METAL, 0, by + 0.035, -0.06, [0, 0, 0], o);
  for (let i = 0; i < 9; i++) { const lz = -0.16 - i * 0.075, w = 0.26 - i * 0.012;
    P(rotZ(new THREE.CylinderGeometry(0.0035, 0.0035, w, 5)), AL, METAL, 0, by + 0.016, lz, [0, 0, 0], o); P(bev(0.02, 0.012, 0.016, 0.003), 0x1a1a1a, PAINT, 0, by + 0.012, lz); }
  for (const yy of [-0.12, -0.04, 0.04, 0.12]) P(rotZ(new THREE.CylinderGeometry(0.004, 0.004, 0.42, 5)), AL, METAL, 0, by + yy, 0.12, [0, 0, 0], o);
  for (const xx of [-0.2, 0, 0.2]) P(new THREE.CylinderGeometry(0.004, 0.004, 0.26, 5), AL, METAL, xx, by, 0.12, [0, 0, 0], o);
  P(rotX(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6)), AL, METAL, 0, by, 0.06, [0, 0, 0], o);
  k.parts.push(sp(rodG([x - 0.03 * Math.cos(ry), y + by, z + 0.03 * Math.sin(ry)], [x - 0.03 * Math.cos(ry), y + 0.02, z + 0.03 * Math.sin(ry)], 0.0035, 5), 0x111111, PAINT));
  for (const yy of [0.3, 0.7]) P(new THREE.CylinderGeometry(0.023, 0.023, 0.012, 10), 0x111111, PAINT, -0.0, yy, 0, [0, 0, 0]);
}

// ---------------------------------------------------------------------------------------------------- doors
// a uPVC door frame in a hole a0..a1 (h tall) of a wall (axis/c, t thick, out the outside): the rounded frame with its
// rebate stops, the hinge side's three butt hinges, the keep on the lock side, a low aluminium threshold with ribs
export function doorFrame(k, axis, c, a0, a1, h, out, t = 0.2, col = 0xf4f4f0) {
  const W = a1 - a0, P = onWall(k, axis, c, (a0 + a1) / 2, out), FW = 0.07, FD = 0.07, fz = -t / 2 + 0.03 + FD / 2, o = { gloss: 0.45 };
  for (const s of [-1, 1]) { P(bev(FW, h - 0.02, FD, 0.006), col, PAINT, s * (W / 2 - FW / 2), (h - 0.02) / 2 + 0.02, fz, [0, 0, 0], { grain: UP, ...o });
    P(bev(0.014, h - 0.1, 0.03, 0.004), shade(col, 0.95), PAINT, s * (W / 2 - FW - 0.007), (h - 0.1) / 2 + 0.03, fz + FD / 2 - 0.015, [0, 0, 0], o); }
  P(bev(W, FW, FD, 0.006), col, PAINT, 0, h - FW / 2, fz, [0, 0, 0], { grain: X1, ...o });
  P(bev(W - 2 * FW, 0.014, 0.03, 0.004), shade(col, 0.95), PAINT, 0, h - FW - 0.007, fz + FD / 2 - 0.015, [0, 0, 0], o);
  for (const y of [0.25, h / 2 + 0.05, h - 0.3]) { P(bev(0.012, 0.1, 0.03, 0.003), 0xd8d8d4, METAL, -W / 2 + FW + 0.006, y, fz + FD / 2 - 0.02, [0, 0, 0], { gloss: 0.8 });
    P(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 10), 0xd8d8d4, METAL, -W / 2 + FW + 0.004, y, fz + FD / 2 - 0.035, [0, 0, 0], { gloss: 0.8 }); }
  P(bev(0.014, 0.22, 0.026, 0.003), 0xb8bcc0, METAL, W / 2 - FW - 0.007, 1.0, fz, [0, 0, 0], { gloss: 0.8 });
  for (const y of [0.92, 1.0, 1.08]) P(bev(0.004, 0.02, 0.012, 0.001), 0x222222, METAL, W / 2 - FW - 0.0145, y, fz);
  P(bev(W - 0.004, 0.022, t + 0.02, 0.004), 0xb0b4b8, METAL, 0, 0.011, 0, [0, 0, 0], { gloss: 0.7, grain: X1 });       // threshold, the hole's full depth
  for (let i = -3; i <= 3; i++) P(bev(W - 0.01, 0.003, 0.004, 0.001), 0x8a8e92, METAL, 0, 0.0235, i * 0.022, [0, 0, 0], { gloss: 0.6 });
  P(bev(W - 2 * FW, 0.016, 0.012, 0.004), 0x1a1a1a, PAINT, 0, 0.03, fz - FD / 2 + 0.006, [0, 0, 0], { gloss: 0.3 });      // the weather bar
}
// a uPVC door leaf (w x h, centred at lx = 0 on the placer, its faces at lz +- T/2, hinge at local x = side * w/2): a
// glazed top (obscure glass in beads) over a raised panel, a long-plate lever handle with a key cylinder both faces,
// a letter plate with its brush if `letter`
export function doorLeaf(P, w, h, { col = 0xf4f4f0, glass = 0xc8d6dc, letter = false, side = -1, lz = 0, y0 = 0 } = {}) {
  const T = 0.056, o = { gloss: 0.45 }, rail = 0.11, gy0 = h * 0.52;
  P(bev(w, h, T, 0.008), col, PAINT, 0, y0 + h / 2, lz, [0, 0, 0], o);
  for (const f of [-1, 1]) { const z = lz + f * (T / 2);
    P(bev(w - 2 * rail, h - gy0 - rail - 0.02, 0.006, 0.002), glass, GLAZE, 0, y0 + (gy0 + h - rail) / 2, z, [0, 0, 0], { gloss: 0.9 });
    rect(P, shade(col, 0.97), PAINT, 0, y0 + (gy0 + h - rail) / 2, z + f * 0.006, w - 2 * rail + 0.03, h - gy0 - rail + 0.01, 0.018, 0.012, o);
    P(bev(w - 2 * rail, gy0 - 2 * rail + 0.06, 0.012, 0.008, 2), shade(col, 0.98), PAINT, 0, y0 + gy0 / 2 + 0.02, z + f * 0.004, [0, 0, 0], o);
    rect(P, shade(col, 0.93), PAINT, 0, y0 + gy0 / 2 + 0.02, z + f * 0.004, w - 2 * rail + 0.02, gy0 - 2 * rail + 0.08, 0.012, 0.01, o);
    const hx = -side * (w / 2 - 0.06), hz = z + f * 0.006;
    P(bev(0.04, 0.24, 0.012, 0.006, 2), 0xc9a24a, METAL, hx, y0 + 1.0, hz, [0, 0, 0], { gloss: 0.85 });
    P(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10).rotateX(Math.PI / 2), 0xc9a24a, METAL, hx, y0 + 1.06, hz + f * 0.025, [0, 0, 0], { gloss: 0.85 });
    P(bev(0.12, 0.018, 0.022, 0.008, 2), 0xc9a24a, METAL, hx + side * 0.055, y0 + 1.06, hz + f * 0.05, [0, 0, 0], { gloss: 0.85 });
    P(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 12).rotateX(Math.PI / 2), 0xd8c070, METAL, hx, y0 + 0.94, hz + f * 0.006, [0, 0, 0], { gloss: 0.9 });
    P(bev(0.004, 0.014, 0.004, 0.001), 0x2a2a2a, METAL, hx, y0 + 0.94, hz + f * 0.0115);
    if (letter) { P(bev(0.3, 0.075, 0.012, 0.006, 2), 0xc9a24a, METAL, 0, y0 + gy0 - 0.2, hz, [0, 0, 0], { gloss: 0.85 }); P(bev(0.24, 0.03, 0.006, 0.003), shade(0xc9a24a, 0.8), METAL, 0, y0 + gy0 - 0.2, hz + f * 0.008, [0, 0, 0], { gloss: 0.8 });
      for (let i = 0; i < 18; i++) P(bev(0.012, 0.03, 0.004, 0.001), 0x1a1a1a, FABRIC, -0.11 + i * 0.013, y0 + gy0 - 0.2, hz + f * 0.011, [0, 0, 0], { gloss: 0.05 }); }
  }
  for (const y of [0.25, h / 2 + 0.05, h - 0.3]) P(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 10), 0xd8d8d4, METAL, side * (w / 2 + 0.004), y0 + y, lz, [0, 0, 0], { gloss: 0.8 });   // the hinge knuckles
}
// a concrete back step: a bullnosed tread over a riser, worn in the middle, a chip off one corner (front toward local -z)
export function backStep(k, x, z, w, d, h, ry = 0) {
  const P = put(k, x, z, ry), C = 0xbab4a8;
  P(bev(w, h - 0.03, d - 0.02, 0.01), shade(C, 0.95), STONE, 0, (h - 0.03) / 2, 0.01, [0, 0, 0], { gloss: 0.08 });
  P(bev(w, 0.03, d, 0.012, 2), C, STONE, 0, h - 0.015, 0, [0, 0, 0], { gloss: 0.1 });
  P(rotZ(new THREE.CylinderGeometry(0.016, 0.016, w - 0.01, 10)), C, STONE, 0, h - 0.016, -d / 2 + 0.006, [0, 0, 0], { gloss: 0.1 });
  P(bev(w * 0.5, 0.002, d * 0.5, 0.0008, 1), shade(C, 0.86), STONE, 0, h + 0.0005, 0.02, [0, 0, 0], { gloss: 0.14 });
  P(new THREE.TetrahedronGeometry(0.025), shade(C, 0.75), STONE, w / 2 - 0.03, h - 0.018, -d / 2 + 0.02, [0.3, 0.5, 0.2]);
}

// ---------------------------------------------------------------------------------------------------- ceilings
// a smoke alarm: the mounting plate, the domed body with its vents, a test button and a red light
export function smokeAlarm(k, x, ceil, z) {
  const P = put(k, x, z, 0);
  P(lath([[0.065, 0], [0.065, 0.006], [0, 0.006]], 24).rotateX(Math.PI), 0xf2f2ee, PAINT, 0, ceil, 0, [0, 0, 0], { gloss: 0.4 });
  P(lath([[0.06, 0], [0.06, 0.022], [0.05, 0.034], [0.02, 0.04], [0, 0.041]], 24).rotateX(Math.PI), 0xf6f6f2, PAINT, 0, ceil - 0.006, 0, [0, 0, 0], { gloss: 0.4 });
  for (let i = 0; i < 12; i++) P(bev(0.004, 0.012, 0.012, 0.001), 0x9a9a96, PAINT, Math.cos(i * 0.524) * 0.058, ceil - 0.02, Math.sin(i * 0.524) * 0.058, [0, -i * 0.524, 0]);
  P(lath([[0.012, 0], [0.012, 0.004], [0, 0.005]], 12).rotateX(Math.PI), 0xe8e8e4, PAINT, 0, ceil - 0.046, 0);
  P(new THREE.SphereGeometry(0.003, 6, 4), 0xff2a1a, GLAZE, 0.025, ceil - 0.044, 0, [0, 0, 0], { gloss: 0.9 });
}
// a loft hatch: a moulded architrave round it, the hatch panel and its catch
export function loftHatch(k, x, ceil, z, w = 0.62, d = 0.62, col = 0xf4f2ec) {
  const P = put(k, x, z, 0), o = { gloss: 0.35 };
  for (const s of [-1, 1]) { P(bev(w + 0.14, 0.014, 0.07, 0.003), col, PAINT, 0, ceil - 0.007, s * (d / 2 + 0.035), [0, 0, 0], o); P(bev(0.07, 0.014, d, 0.003), col, PAINT, s * (w / 2 + 0.035), ceil - 0.007, 0, [0, 0, 0], o);
    P(rotZ(new THREE.CylinderGeometry(0.004, 0.004, w + 0.01, 6)), col, PAINT, 0, ceil - 0.016, s * (d / 2 + 0.008)); P(rotX(new THREE.CylinderGeometry(0.004, 0.004, d, 6)), col, PAINT, s * (w / 2 + 0.008), ceil - 0.016, 0); }
  P(bev(w - 0.01, 0.018, d - 0.01, 0.003), shade(col, 0.97), PAINT, 0, ceil - 0.009, 0, [0, 0, 0], o);
  P(bev(0.05, 0.012, 0.03, 0.004), 0xd8d8d4, METAL, 0, ceil - 0.024, d / 2 - 0.05, [0, 0, 0], { gloss: 0.8 });
  P(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 8), 0xd8d8d4, METAL, 0, ceil - 0.039, d / 2 - 0.05, [0, 0, 0], { gloss: 0.8 });
}
// a stippled plaster ceiling's picture (its own relief, surface.js reliefFromMaps): a fine stipple with soft swirls
export function stippleTex(canvasTex) {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h);
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const v = 200 + Math.floor(r() * 50); g.fillStyle = `rgba(${v},${v - 3},${v - 9},0.55)`; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.6, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(160,154,144,0.16)'; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { const cx = r() * w, cy = r() * h, R = 14 + r() * 22; g.beginPath(); g.arc(cx, cy, R, r() * 6, r() * 6 + 3.5); g.stroke(); } });
}

// ---------------------------------------------------------------------------------------------------- stairs
// a closed-string staircase's dressing (the steps' blocks are the level's): bullnosed treads with a scotia under the
// nosing, painted risers, a moulded string up the open side (x0) and panels on the spandrel under it. The steps climb
// toward -z: step i's front at zBot - i * go, its top at (i + 1) * rise
export function stairDress(k, { x0, x1, zBot, n, rise, go, tread = 0xb89a78, riser = 0xf2efe8, string = 0xf2efe8, ceil = 2.6 }) {
  const W = x1 - x0, xm = (x0 + x1) / 2, o = { gloss: 0.4 };
  for (let i = 0; i < n; i++) { const y = rise * (i + 1), P = put(k, xm, zBot - i * go, Math.PI);      // (local -z is +z: the step's front at lz 0)
    P(rotZ(new THREE.CylinderGeometry(0.011, 0.011, W - 0.004, 10)), tread, WOOD, 0, y - 0.011, -0.011, [0, 0, 0], { gloss: 0.45 });
    mould(P, tread, WOOD, [[0, 0], [0.011, 0], [0.009, 0.005], [0.005, 0.009], [0, 0.011]], W - 0.02, 0, y - 0.033, -0.006, 0, { gloss: 0.4 });
    P(bev(W - 0.01, rise - 0.034, 0.006, 0.002), riser, PAINT, 0, y - 0.022 - (rise - 0.034) / 2 - 0.001, -0.003, [0, 0, 0], o); }
  // the string up the open side: a board 0.24 deep just over the nosings, cut level on the floor and under the ceiling
  const line = (z) => rise + (zBot - z) * rise / go + 0.02, zA = zBot + (rise + 0.02 - 0.12) * go / rise, zB = zBot - (ceil - 0.135 - 0.12 - rise - 0.02) * go / rise;
  const sh = new THREE.Shape([new THREE.Vector2(-zA, 0), new THREE.Vector2(-zB, line(zB) - 0.12), new THREE.Vector2(-zB, line(zB) + 0.12), new THREE.Vector2(-zA, 0.24)]);
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); sg.rotateY(Math.PI / 2); sg.translate(x0 - 0.033, 0, 0); sg.deleteAttribute('uv');
  k.parts.push(sp(sg, string, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.4 }));
  // a painted skin over the steps' open side, under the string (the steps themselves are oak right through)
  const zE = zBot - n * go, V = (a, b) => new THREE.Vector2(a, b);
  const skg = new THREE.ShapeGeometry(new THREE.Shape([V(zA, 0), V(zE, 0), V(zE, ceil), V(zB, ceil), V(zB, line(zB) - 0.12)]));
  skg.rotateY(-Math.PI / 2); skg.translate(x0 - 0.001, 0, 0); skg.deleteAttribute('uv'); k.parts.push(sp(skg, string, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.4 }));
  const L2 = Math.hypot(zA - zB, line(zB) - line(zA)), ang = Math.atan2(rise, go);
  k.parts.push(sp(bev(0.044, 0.026, L2 - 0.02, 0.01, 2), string, PAINT, [x0 - 0.018, (line(zA) + line(zB)) / 2 + 0.133, (zA + zB) / 2], [ang, 0, 0], { gloss: 0.4 }));
  // framed panels on the spandrel under it, each as tall as the string allows
  const P2 = put(k, x0 - 0.002, zBot, Math.PI / 2);      // (local -z toward -x, local x up the stairs toward -z)
  for (let j = 0; j < 5; j++) { const a0 = 0.25 + j * 0.8, a1 = a0 + 0.7, top = line(zBot - a0) - 0.12 - 0.08;
    if (top < 0.55 || a1 > zBot - zB) continue; framedFront(P2, string, PAINT, (a0 + a1) / 2, (top + 0.1) / 2, 0, a1 - a0, top - 0.1, { gloss: 0.4 }); }
}

// ---------------------------------------------------------------------------------------------------- the dining room
// a table runner with a woven stripe and a knotted fringe at each end (along world z)
export function runner(k, x, y, z, w, L, col = 0xd8c8a0, stripe = 0x8a3a2a) {
  const P = put(k, x, z, 0);
  P(bev(w, 0.004, L, 0.0015), col, FABRIC, 0, y + 0.002, 0, [0, 0, 0], { gloss: 0.06, grain: V3(0, 0, 1) });
  for (const s of [-1, 1]) { for (const t of [0.04, 0.07]) P(bev(w - 0.002, 0.0045, 0.012, 0.001), stripe, FABRIC, 0, y + 0.0025, s * (L / 2 - t), [0, 0, 0], { gloss: 0.06 });
    for (let i = 0; i < 14; i++) P(bev(0.006, 0.003, 0.05, 0.001), shade(col, 0.9), FABRIC, -w / 2 + 0.012 + i * (w - 0.024) / 13, y + 0.0015, s * (L / 2 + 0.024), [0, (i % 3 - 1) * 0.08, 0]); }
  for (const lx of [-w / 2 + 0.008, w / 2 - 0.008]) P(bev(0.006, 0.0042, L - 0.02, 0.001), stripe, FABRIC, lx, y + 0.0024, 0);
}
// a footed ceramic fruit bowl with apples (stalks, leaves), an orange, a pear and a bunch of bananas
export function fruitBowl(k, x, y, z) {
  const P = put(k, x, z, 0.3, y), o = { gloss: 0.8 };
  P(lath([[0.05, 0], [0.055, 0.004], [0.045, 0.014], [0.05, 0.02], [0.12, 0.06], [0.145, 0.085], [0.14, 0.09], [0.115, 0.066], [0.04, 0.028], [0, 0.026]], 28), 0xf2eee4, GLAZE, 0, 0, 0, [0, 0, 0], o);
  P(ring(0.142, 0.004, 28, 4), 0x2a5a8a, GLAZE, 0, 0.087, 0, [Math.PI / 2, 0, 0], o);
  const apple = (lx, ly, lz, c, r = 0.036) => { P(lath([[0, 0], [0.4, 0.05], [0.85, 0.25], [1, 0.55], [0.9, 0.85], [0.55, 1.0], [0.2, 0.92], [0, 0.88]].map(([a, b]) => [a * r, b * r * 1.9]), 14), c, GLAZE, lx, ly, lz, [0.2, 0, 0.15], { gloss: 0.55 });
    P(new THREE.CylinderGeometry(0.0018, 0.0022, 0.018, 5), 0x5a3a1a, WOOD, lx + 0.004, ly + r * 1.85, lz, [0.2, 0, 0.3]); P(new THREE.SphereGeometry(0.012, 6, 3).scale(1, 0.15, 0.5), 0x3f7a2e, PLAIN, lx + 0.012, ly + r * 1.8, lz, [0.2, 0.4, 0.5]); };
  apple(-0.05, 0.03, 0.02, 0xd62828); apple(0.04, 0.03, -0.04, 0x9ccc3a); apple(0.0, 0.08, 0.0, 0xc8302a, 0.034);
  P(new THREE.SphereGeometry(0.04, 16, 12), 0xff8a1a, GLAZE, 0.05, 0.06, 0.04, [0, 0, 0], { gloss: 0.3 }); P(new THREE.SphereGeometry(0.006, 6, 4), 0x6a7a2a, PLAIN, 0.05, 0.099, 0.04);
  P(lath([[0, 0], [0.3, 0.04], [0.72, 0.22], [0.75, 0.42], [0.45, 0.68], [0.36, 0.85], [0.18, 1.0], [0, 1.02]].map(([a, b]) => [a * 0.048, b * 0.1]), 14), 0xc8c83a, GLAZE, -0.06, 0.035, -0.05, [0.35, 0, -0.4], { gloss: 0.45 });
  for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(0.11, 0.016, 6, 14, 1.4); g.scale(1, 1, 0.9 + i * 0.05); P(g, 0xf2d04a, GLAZE, 0.02 + i * 0.012, 0.106 - i * 0.004, -0.0 + i * 0.02, [Math.PI / 2 + 0.2, 0.5 + i * 0.12, -0.6], { gloss: 0.4 }); }
}
// a turned brass candlestick with a drip pan, a candle with wax drips and a wick
export function candlestick(k, x, y, z, h = 0.25) {
  const P = put(k, x, z, 0, y), BR = 0xc8a050, o = { gloss: 0.85 };
  P(lath([[0, 0], [0.05, 0], [0.05, 0.006], [0.042, 0.012], [0.02, 0.022], [0.016, 0.04], [0.022, 0.05], [0.014, 0.065], [0.012, h * 0.6], [0.02, h * 0.62], [0.014, h * 0.66], [0.012, h - 0.03], [0.03, h - 0.02], [0.032, h - 0.012], [0.016, h - 0.01], [0.016, h], [0, h]], 18), BR, METAL, 0, 0, 0, [0, 0, 0], o);
  P(new THREE.CylinderGeometry(0.0115, 0.012, 0.14, 12), 0xf8f0e0, PLAIN, 0, h + 0.07, 0, [0, 0, 0], { gloss: 0.25 });
  for (let i = 0; i < 3; i++) P(new THREE.CapsuleGeometry(0.003, 0.02 + i * 0.012, 3, 5), 0xf4ead4, PLAIN, Math.cos(i * 2.2) * 0.012, h + 0.12 - i * 0.008, Math.sin(i * 2.2) * 0.012, [0, 0, 0], { gloss: 0.3 });
  P(new THREE.CylinderGeometry(0.0012, 0.0012, 0.012, 4), 0x1a1a1a, PLAIN, 0, h + 0.146, 0, [0.2, 0, 0]);
}
// a standing photo frame leaning back on its easel leg: a moulded gilt frame, the backing board (the picture is the level's)
export function standFrame(k, x, y, z, ry, w, h, lean = 0.15, col = 0xc9a24a) {
  const P = put(k, x, z, ry, y), b = 0.022, o = { gloss: 0.6 };
  const R = (g, c, kind, lx, ly, lz, oo = o) => P(g, c, kind, lx, ly * Math.cos(lean), lz + ly * Math.sin(lean), [lean, 0, 0], oo);
  for (const s of [-1, 1]) { R(bev(w + 2 * b, b, 0.02, 0.006, 2), col, METAL, 0, h / 2 + b + s * (h / 2 + b / 2), 0); R(bev(b, h, 0.02, 0.006, 2), col, METAL, s * (w / 2 + b / 2), h / 2 + b, 0); }
  R(bev(w + 0.004, h + 0.004, 0.004, 0.001), 0x3a2a1a, WOOD, 0, h / 2 + b, 0.008, { gloss: 0.2 });
  P(bev(0.04, h * 0.85, 0.006, 0.002), 0x3a2a1a, WOOD, 0, h * 0.42, 0.07, [-0.35, 0, 0], { gloss: 0.2 });
}
// a wall clock's case: a turned bezel and back, the hands and the boss (the face is the level's picture), face toward d
export function clockCase(k, axis, c, a, y, d, R = 0.17) {
  const P = onWall(k, axis, c, a, d);
  P(lath([[R - 0.012, 0], [R + 0.004, 0], [R + 0.01, 0.012], [R + 0.008, 0.034], [R - 0.004, 0.044], [R - 0.016, 0.044], [R - 0.016, 0.036], [R - 0.008, 0.032]], 40).rotateX(-Math.PI / 2), 0x1e1e1e, PAINT, 0, y, 0, [0, 0, 0], { gloss: 0.6 });
  P(new THREE.CylinderGeometry(R - 0.004, R - 0.004, 0.012, 32).rotateX(Math.PI / 2), 0x2a2a2a, PAINT, 0, y, -0.006);
  const hand = (len, wd, ang, z, col) => P(bev(wd, len, 0.0016, 0.0006), col, PAINT, -Math.sin(ang) * len * 0.4, y + Math.cos(ang) * len * 0.4, z, [0, 0, ang], { gloss: 0.5 });
  hand(0.09, 0.012, 2.1, -0.031, 0x111111); hand(0.13, 0.008, -0.6, -0.033, 0x111111); hand(0.14, 0.002, 1.2, -0.035, 0xc62828);
  P(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 12).rotateX(Math.PI / 2), 0x111111, METAL, 0, y, -0.034, [0, 0, 0], { gloss: 0.7 });
}

// ---------------------------------------------------------------------------------------------------- the living room
// the L sofa's return at the corner: an upholstered back running along z at x (the room toward -x), a leaning back
// cushion with buttons, piping along both edges of its top
export function sofaReturn(k, x, z, len, color) {
  const P = put(k, x, z, Math.PI / 2), light = shade(color, 1.08), welt = shade(color, 0.66), F = (g, col, lx, y, lz, rot) => P(g, col, FABRIC, lx, y, lz, rot, { gloss: 0.07 });
  F(cushion(len, 0.62, 0.16, 0.05, 0.004), color, 0, 0.55, 0);
  F(cushion(len - 0.08, 0.46, 0.2, 0.08, 0.012), light, 0, 0.62, -0.14, [-0.16, 0, 0]);
  for (const lz of [-0.074, 0.074]) F(new THREE.CylinderGeometry(0.0065, 0.0065, len - 0.06, 6).rotateZ(Math.PI / 2), welt, 0, 0.855, lz);
  for (const [bx, by] of [[-0.12, 0.7], [0.12, 0.7], [0, 0.56]]) F(new THREE.SphereGeometry(0.013, 8, 6).scale(1, 1, 0.5), welt, bx, by, -0.255 + (by - 0.56) * 0.16, [-0.16, 0, 0]);
}
// a games console lying flat with its controller in front: vents, a disc slot, a power light; the pad's grips, sticks,
// face buttons, d-pad, shoulder buttons and the light bar
export function gamesConsole(k, x, y, z, ry, pad) {
  const P = put(k, x, z, ry, y), W = 0xf2f2f0, BK = 0x1a1a1c;
  P(bev(0.3, 0.05, 0.25, 0.012, 2), W, PAINT, 0, 0.033, 0, [0, 0, 0], { gloss: 0.6 });
  P(bev(0.29, 0.012, 0.24, 0.004), BK, PAINT, 0, 0.006, 0, [0, 0, 0], { gloss: 0.5 });
  for (let i = 0; i < 12; i++) P(bev(0.16, 0.002, 0.006, 0.001), 0xc8c8c4, PAINT, 0.02, 0.0585, -0.08 + i * 0.014);
  P(bev(0.13, 0.006, 0.003, 0.001), BK, PAINT, -0.04, 0.035, -0.1255); P(bev(0.014, 0.004, 0.003, 0.001), 0x4ab0ff, GLAZE, 0.11, 0.035, -0.1255, [0, 0, 0], { gloss: 0.9 });
  P(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10).rotateX(Math.PI / 2), 0xd8d8d4, PAINT, 0.13, 0.035, -0.126);
  const C = put(k, pad[0], pad[2], pad[3], pad[1]);
  C(bev(0.15, 0.03, 0.07, 0.014, 2), BK, PAINT, 0, 0.018, 0, [0, 0, 0], { gloss: 0.4 });
  for (const s of [-1, 1]) { C(new THREE.CapsuleGeometry(0.024, 0.04, 4, 8).rotateX(Math.PI / 2 - 0.4), BK, PAINT, s * 0.06, 0.024, 0.03, [0, 0, s * 0.25], { gloss: 0.4 });
    C(lath([[0.007, 0], [0.007, 0.008], [0.011, 0.012], [0.009, 0.015], [0, 0.015]], 10), 0x2a2a2c, PAINT, s * 0.03, 0.03, 0.01, [0, 0, 0], { gloss: 0.3 });
    C(bev(0.03, 0.01, 0.012, 0.004), 0x2a2a2c, PAINT, s * 0.055, 0.03, -0.032, [0, 0, 0], { gloss: 0.4 }); }
  for (const [dx, dz, c] of [[0.055, -0.012, 0x4ab04a], [0.067, 0, 0xd83a3a], [0.043, 0, 0x3a6ad8], [0.055, 0.012, 0xe8c83a]]) C(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 8), c, PAINT, dx, 0.034, dz - 0.004, [0, 0, 0], { gloss: 0.7 });
  for (const [dx, dz] of [[-0.055, -0.012], [-0.067, 0], [-0.043, 0], [-0.055, 0.012]]) C(bev(0.008, 0.004, 0.008, 0.001), 0x3a3a3c, PAINT, dx, 0.034, dz - 0.004);
  C(bev(0.05, 0.003, 0.006, 0.001), 0x4ab0ff, GLAZE, 0, 0.03, -0.034, [0, 0, 0], { gloss: 0.9 });
}

// ---------------------------------------------------------------------------------------------------- the fridge
// a bottle (lathe), standing at (x, y, z): body radius r, h tall, a neck and a cap
function bottleG(r, h, neck = 0.4, kindNeck = 'beer') {
  if (kindNeck === 'beer') return lath([[0, 0], [r * 0.9, 0], [r, h * 0.04], [r, h * 0.58], [r * 0.85, h * 0.66], [r * 0.34, h * 0.78], [r * 0.3, h * 0.94], [r * 0.36, h * 0.96], [r * 0.34, h], [0, h]], 14);
  if (kindNeck === 'squeezy') return lath([[0, 0], [r * 0.85, 0], [r, h * 0.08], [r, h * 0.7], [r * 0.7, h * 0.84], [r * 0.45, h * 0.86], [0, h * 0.86]], 14);
  return lath([[0, 0], [r * 0.92, 0], [r, h * 0.05], [r, h * 0.62], [r * 0.7, h * 0.74], [r * neck, h * 0.82], [r * neck, h], [0, h]], 14);
}
// the big fridge, wide open (X0..X1 wide, its front at ZF facing -z, the back against the wall at ZB, H tall), its
// door swung right round against the dining wall. Returns where its shelves are (y of each top).
export function fridge(k, { X0, X1, ZF, ZB, H }) {
  const WH = 0xe8e8ea, IN = 0xf6f8fa, GL = 0xcfe6ee, TR = 0xf2f4f6, T = 0.045, xm = (X0 + X1) / 2, D = ZB - ZF, P = put(k, xm, (ZF + ZB) / 2, 0), o = { gloss: 0.6 };
  // the cabinet: rounded steel sides, top and back, the kick plinth with a grille, levelling feet
  for (const s of [-1, 1]) P(bev(T, H - 0.08, D, 0.012, 2), WH, PAINT, s * ((X1 - X0) / 2 - T / 2), 0.08 + (H - 0.08) / 2, 0, [0, 0, 0], o);
  P(bev(X1 - X0, T, D, 0.012, 2), WH, PAINT, 0, H - T / 2, 0, [0, 0, 0], o); P(bev(X1 - X0 - 2 * T + 0.004, H - 0.1, T, 0.004), WH, PAINT, 0, 0.08 + (H - 0.1) / 2, D / 2 - T / 2, [0, 0, 0], o);
  P(bev(X1 - X0 - 0.01, 0.08, D - 0.04, 0.006), 0x9a9aa0, PAINT, 0, 0.04, 0.01, [0, 0, 0], { gloss: 0.3 });
  for (let i = 0; i < 9; i++) P(bev(X1 - X0 - 0.12, 0.004, 0.006, 0.001), 0x55555a, PAINT, 0, 0.018 + i * 0.006, -D / 2 + 0.018);
  for (const s of [-1, 1]) P(lath([[0.016, 0], [0.016, 0.012], [0.01, 0.016], [0.01, 0.03], [0, 0.03]], 10), 0x2a2a2a, PAINT, s * ((X1 - X0) / 2 - 0.05), -0.002, -D / 2 + 0.05);
  // the moulded liner: a bright back with a fan grille, sides with shelf runners, a light housing under the top, the
  // thermostat dial
  const iw = X1 - X0 - 2 * T, ih = H - 0.08 - T;
  P(bev(iw, ih, 0.012, 0.004), IN, PAINT, 0, 0.08 + ih / 2, D / 2 - T - 0.006, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) P(bev(0.008, ih, D - T - 0.03, 0.003), IN, PAINT, s * (iw / 2 - 0.004), 0.08 + ih / 2, -0.015 - T / 2 + 0.03, [0, 0, 0], { gloss: 0.5 });
  for (let i = 0; i < 6; i++) P(bev(0.1, 0.006, 0.004, 0.002), 0xc8ccd0, PAINT, 0, H - 0.5 - i * 0.012, D / 2 - T - 0.014);
  P(bev(0.18, 0.05, 0.08, 0.01, 2), IN, PAINT, 0, H - T - 0.03, D / 2 - T - 0.06, [0, 0, 0], { gloss: 0.5 }); P(bev(0.14, 0.006, 0.05, 0.003), 0xfafcff, GLAZE, 0, H - T - 0.056, D / 2 - T - 0.07, [0, 0, 0], { gloss: 0.9 });
  P(lath([[0.022, 0], [0.022, 0.014], [0.016, 0.018], [0, 0.018]], 16).rotateZ(Math.PI / 2), 0xdde2e6, PAINT, iw / 2 - 0.006, H - 0.2, -D / 2 + 0.12, [0, 0, 0], { gloss: 0.5 });
  P(bev(0.004, 0.03, 0.006, 0.001), 0x333333, PAINT, iw / 2 - 0.026, H - 0.2, -D / 2 + 0.12);
  // glass shelves on runners, white trims front and back; the salad drawers (see-through, handles, veg in them)
  const shelves = [0.52, 0.9, 1.28, 1.52];
  for (const y of shelves) { const fr = y === 1.52;
    P(bev(iw - 0.006, 0.02, D - T - 0.045, 0.003), fr ? IN : GL, fr ? PAINT : GLAZE, 0, y + 0.01, -0.01, [0, 0, 0], { gloss: fr ? 0.5 : 0.9 });
    P(bev(iw - 0.004, 0.026, 0.016, 0.006, 2), TR, PAINT, 0, y + 0.004, -D / 2 + T / 2 + 0.02, [0, 0, 0], { gloss: 0.5 });
    for (const s of [-1, 1]) P(bev(0.012, 0.012, D - T - 0.05, 0.003), 0xd8dce0, PAINT, s * (iw / 2 - 0.012), y - 0.006, -0.01);
    k.colliders.push({ min: V3(X0 + T, y, ZF + 0.03), max: V3(X1 - T, y + 0.02, ZB - T) }); }
  P(bev(iw - 0.006, 0.014, D - T - 0.04, 0.003), IN, PAINT, 0, 0.1, -0.01, [0, 0, 0], { gloss: 0.5 }); k.colliders.push({ min: V3(X0 + T, 0.09, ZF + 0.03), max: V3(X1 - T, 0.12, ZB - T) });
  const drawer = (lx, w) => { const dz = -D / 2 + 0.17, dd = 0.3, dh = 0.3;
    P(bev(w, dh, 0.012, 0.004), 0xdfeef2, GLAZE, lx, 0.27, dz - dd / 2, [0, 0, 0], { gloss: 0.85 });
    for (const s of [-1, 1]) P(bev(0.008, dh - 0.02, dd, 0.003), 0xe6f2f6, GLAZE, lx + s * (w / 2 - 0.004), 0.26, dz, [0, 0, 0], { gloss: 0.85 });
    P(bev(w - 0.02, 0.008, dd, 0.003), 0xe6f2f6, GLAZE, lx, 0.111, dz, [0, 0, 0], { gloss: 0.85 });
    P(bev(w * 0.5, 0.03, 0.022, 0.01, 2), TR, PAINT, lx, 0.38, dz - dd / 2 - 0.008, [0, 0, 0], { gloss: 0.5 });
    P(bev(w * 0.42, 0.012, 0.006, 0.004), 0xb8c0c4, PAINT, lx, 0.38, dz - dd / 2 - 0.02); };
  drawer(-0.2 + 0.02, 0.38); drawer(0.2, 0.36);
  // in the drawers: tomatoes on the vine, a lettuce, carrots, a pepper
  for (let i = 0; i < 4; i++) P(new THREE.SphereGeometry(0.028, 12, 8).scale(1, 0.85, 1), 0xd8301e, GLAZE, -0.3 + i * 0.045, 0.139, -D / 2 + 0.16 + (i % 2) * 0.03, [0, 0, 0], { gloss: 0.6 });
  P(lath([[0, 0], [0.06, 0.01], [0.075, 0.05], [0.065, 0.09], [0.035, 0.11], [0, 0.112]], 12), 0x7ab83a, FABRIC, -0.1, 0.116, -D / 2 + 0.2, [0.1, 0, 0.1], { gloss: 0.2 });
  for (let i = 0; i < 3; i++) P(new THREE.ConeGeometry(0.014, 0.16, 8).rotateZ(Math.PI / 2), 0xf07a1a, PLAIN, 0.17, 0.123, -D / 2 + 0.12 + i * 0.05, [0, 0.2 * i, 0.1], { gloss: 0.3 });
  P(new THREE.SphereGeometry(0.035, 12, 8).scale(1, 1.1, 1), 0xe8c81a, GLAZE, 0.28, 0.154, -D / 2 + 0.2, [0, 0, 0], { gloss: 0.7 });
}
// what's in the fridge (on the shelves at their tops) and in its door (the door's inner face at DX + 0.06, toward +x,
// running DZ0..DZ1)
export function fridgeFood(k, { ZF, ZB, DX, DZ0, DZ1 }) {
  const S = (g, c, kind, x, y, z, rot = [0, 0, 0], o = {}) => k.parts.push(sp(g, c, kind, [x, y, z], rot, o));
  // milk: three plastic pints with handles, green and blue caps, a label band
  for (let i = 0; i < 3; i++) { const x = -0.38 + i * 0.1, y = 0.92, z = 6.15;
    S(lath([[0, 0], [0.042, 0], [0.045, 0.01], [0.045, 0.15], [0.036, 0.19], [0.016, 0.21], [0.016, 0.23], [0, 0.23]], 14).scale(1, 1, 0.85), 0xfcfcfa, GLAZE, x, y, z, [0, 0, 0], { gloss: 0.5 });
    S(new THREE.TorusGeometry(0.035, 0.009, 6, 12, Math.PI), 0xfcfcfa, GLAZE, x + 0.04, y + 0.15, z, [0, 0, -Math.PI / 2], { gloss: 0.5 });
    S(new THREE.CylinderGeometry(0.019, 0.019, 0.02, 12), [0x2e8a3a, 0x1e5ad8, 0x2e8a3a][i], PAINT, x, y + 0.24, z, [0, 0, 0], { gloss: 0.6 });
    S(new THREE.CylinderGeometry(0.046, 0.046, 0.05, 14, 1, true).scale(1, 1, 0.85), [0x2e8a3a, 0x1e5ad8, 0x2e8a3a][i], PAINT, x, y + 0.09, z, [0, 0, 0], { gloss: 0.4 }); }
  // juice cartons with gable tops and screw caps
  for (const [x, c] of [[-0.08, 0xffa726], [0.03, 0xe53935]]) { const y = 0.92, z = 6.15;
    S(bev(0.09, 0.19, 0.07, 0.004), c, PAINT, x, y + 0.095, z, [0, 0, 0], { gloss: 0.4 }); S(bev(0.09, 0.05, 0.072, 0.002), 0xfafafa, PAINT, x, y + 0.08, z, [0, 0, 0], { gloss: 0.4 });
    const gab = new THREE.CylinderGeometry(0.0, 0.05, 0.035, 4, 1).rotateY(Math.PI / 4).scale(1.25, 1, 1); S(gab, c, PAINT, x, y + 0.207, z, [0, 0, 0], { gloss: 0.4 });
    S(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10), 0xfafafa, PAINT, x + 0.02, y + 0.22, z - 0.01); }
  // cans: rolled rims, ring pulls
  for (let i = 0; i < 6; i++) { const x = 0.08 + (i % 3) * 0.08, y = 0.52 + 0.02, z = 6.2 - Math.floor(i / 3) * 0.09, c = [0x1e88e5, 0xd32f2f, 0xffd400][i % 3];
    S(lath([[0, 0], [0.026, 0], [0.033, 0.01], [0.033, 0.11], [0.028, 0.12], [0.029, 0.122], [0, 0.122]], 16), c, METAL, x, y, z, [0, 0, 0], { gloss: 0.75 });
    S(new THREE.TorusGeometry(0.028, 0.0025, 4, 16), 0xc8ccd0, METAL, x, y + 0.122, z, [Math.PI / 2, 0, 0], { gloss: 0.85 }); S(bev(0.014, 0.002, 0.02, 0.001), 0xc8ccd0, METAL, x, y + 0.123, z - 0.006, [0, 0, 0], { gloss: 0.85 }); }
  // cheese in its wrap with a corner cut off; a box of eggs with the lid up
  S(bev(0.2, 0.06, 0.12, 0.006), 0xffd54f, PLAIN, -0.3, 0.57, 6.05, [0, 0, 0], { gloss: 0.3 }); S(bev(0.202, 0.03, 0.122, 0.006), 0xc8102e, PAINT, -0.3, 0.555, 6.05, [0, 0, 0], { gloss: 0.6 });
  { const x = -0.3, y = 0.54, z = 5.88; S(bev(0.24, 0.045, 0.11, 0.008), 0xd8c8a8, PAINT, x, y + 0.022, z, [0, 0, 0], { gloss: 0.05 });
    S(bev(0.24, 0.006, 0.11, 0.003), 0xd8c8a8, PAINT, x, y + 0.1, z + 0.075, [-1.2, 0, 0], { gloss: 0.05 });
    for (let i = 0; i < 6; i++) S(new THREE.SphereGeometry(0.022, 10, 8).scale(1, 1.3, 1), [0xf0e0c0, 0xe8cfa8, 0xf4e8d4][i % 3], GLAZE, x - 0.08 + (i % 3) * 0.08, y + 0.062, z - 0.025 + Math.floor(i / 3) * 0.05, [0, 0, 0], { gloss: 0.3 }); }
  // a chocolate cake on a plate, a slice gone; a pizza box with the lid not shut; ham in its tray
  { const x = 0.15, y = 1.3, z = 6.05;
    S(lath([[0, 0], [0.16, 0], [0.17, 0.012], [0.16, 0.014], [0, 0.008]], 24), 0xf6f4ee, GLAZE, x, y, z, [0, 0, 0], { gloss: 0.85 });
    S(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 24, 1, false, 0.6, 5.5), 0x6a3418, PLAIN, x, y + 0.064, z, [0, 0, 0], { gloss: 0.2 });
    S(new THREE.CylinderGeometry(0.132, 0.132, 0.012, 24, 1, false, 0.6, 5.5), 0xfff4e0, PLAIN, x, y + 0.07, z, [0, 0, 0], { gloss: 0.3 });
    S(new THREE.CylinderGeometry(0.134, 0.134, 0.016, 24, 1, false, 0.6, 5.5), 0x4a2410, GLAZE, x, y + 0.118, z, [0, 0, 0], { gloss: 0.7 });
    for (let i = 0; i < 8; i++) { const a = 0.9 + i * 0.66; S(new THREE.SphereGeometry(0.014, 8, 6), 0xd81b3a, GLAZE, x + Math.sin(a) * 0.09, y + 0.13, z + Math.cos(a) * 0.09, [0, 0, 0], { gloss: 0.8 }); } }
  { const x = -0.25, y = 1.3, z = 6.05; S(bev(0.3, 0.035, 0.3, 0.004), 0xd8c8a8, PAINT, x, y + 0.0175, z, [0, 0, 0], { gloss: 0.05 });
    S(bev(0.3, 0.006, 0.3, 0.002), 0xd8c8a8, PAINT, x, y + 0.045, z + 0.004, [-0.09, 0, 0], { gloss: 0.05 }); S(bev(0.16, 0.002, 0.1, 0.001), 0xb3261e, PAINT, x, y + 0.05, z - 0.02, [-0.09, 0, 0]);
    S(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 6, 1, false, 0, 1.2), 0xe8b04a, PLAIN, x, y + 0.04, z - 0.15, [0, 0.2, 0]); }
  { const x = -0.25, y = 0.11, z = 6.12; S(bev(0.2, 0.03, 0.14, 0.006), 0x1a1a1a, PAINT, x, y + 0.015, z, [0, 0, 0], { gloss: 0.4 });
    for (let i = 0; i < 4; i++) S(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 16).scale(1.3, 1, 1), [0xf08aa0, 0xe87a90][i % 2], PLAIN, x - 0.01 + i * 0.008, y + 0.026 + i * 0.004, z + i * 0.004, [0.1, 0, 0.12], { gloss: 0.35 });
    S(bev(0.2, 0.002, 0.14, 0.001), 0xe8f4f8, GLAZE, x, y + 0.046, z, [0, 0, 0], { gloss: 0.95 }); }
  // Lewy's protein shakes, top shelf: sports caps, a band round each
  for (let i = 0; i < 4; i++) { const x = -0.38 + i * 0.09, y = 1.54, z = 6.15;
    S(bottleG(0.035, 0.18, 0.55, 'shake'), 0x7b1fa2, GLAZE, x, y, z, [0, 0, 0], { gloss: 0.6 }); S(lath([[0.02, 0], [0.02, 0.02], [0.008, 0.03], [0, 0.032]], 12), 0x111111, PAINT, x, y + 0.18, z, [0, 0, 0], { gloss: 0.4 });
    S(new THREE.CylinderGeometry(0.037, 0.037, 0.05, 14, 1, true), 0xf2f2f2, PAINT, x, y + 0.07, z, [0, 0, 0], { gloss: 0.3 }); }
  // the door: lipped see-through bins, a dairy flap at the top, a seal round its edge, the handle outside
  const W = DZ1 - DZ0, zc = (DZ0 + DZ1) / 2;
  for (const y of [0.35, 0.8, 1.25]) { S(bev(0.112, 0.012, W - 0.12, 0.003), 0xe8f4f8, GLAZE, DX + 0.104, y, zc, [0, 0, 0], { gloss: 0.85 });
    S(bev(0.012, 0.09, W - 0.12, 0.004), 0xcfe6ee, GLAZE, DX + 0.16, y + 0.04, zc, [0, 0, 0], { gloss: 0.85 }); S(bev(0.016, 0.014, W - 0.12, 0.006, 2), 0xe2eef2, GLAZE, DX + 0.162, y + 0.088, zc, [0, 0, 0], { gloss: 0.85 }); }
  S(bev(0.13, 0.16, W - 0.12, 0.01, 2), 0xf4f6f8, PAINT, DX + 0.112, 1.66, zc, [0, 0, 0], { gloss: 0.5 }); S(bev(0.012, 0.11, W - 0.2, 0.004), 0xdfe8ec, GLAZE, DX + 0.183, 1.66, zc, [0, 0, 0], { gloss: 0.85 });
  for (let i = 0; i < 6; i++) { const z = DZ0 + 0.13 + i * 0.12, c = [0x2e7d32, 0x5d4037, 0x2e7d32, 0xf9a825, 0x2e7d32, 0x5d4037][i];
    if (c === 0xf9a825) { S(bottleG(0.03, 0.2, 0.3, 'squeezy'), c, GLAZE, DX + 0.11, 0.362, z, [0, 0, 0], { gloss: 0.5 }); S(lath([[0.017, 0], [0.017, 0.016], [0.006, 0.03], [0, 0.03]], 10), 0xd32f2f, PAINT, DX + 0.11, 0.362 + 0.172, z); }
    else { S(bottleG(0.03, 0.22), c, GLAZE, DX + 0.11, 0.362, z, [0, 0, 0], { gloss: 0.85 }); S(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 10), 0xc8a040, METAL, DX + 0.11, 0.362 + 0.222, z, [0, 0, 0], { gloss: 0.8 });
      S(new THREE.CylinderGeometry(0.0318, 0.0318, 0.05, 14, 1, true), 0xf2e8c8, PAINT, DX + 0.11, 0.362 + 0.07, z, [0, 0, 0], { gloss: 0.2 }); } }
  for (let i = 0; i < 5; i++) { const z = DZ0 + 0.15 + i * 0.14, c = [0xd32f2f, 0xffeb3b, 0xf5f5f5, 0x8d6e63, 0xd32f2f][i];
    S(bottleG(0.03, 0.15, 0.3, 'squeezy'), c, GLAZE, DX + 0.11, 0.812, z, [0, 0, 0], { gloss: 0.5 }); S(lath([[0.017, 0], [0.017, 0.016], [0.006, 0.026], [0, 0.026]], 10), i % 2 ? 0x1a1a1a : 0xffffff, PAINT, DX + 0.11, 0.812 + 0.129, z); }
  for (let i = 0; i < 4; i++) { const z = DZ0 + 0.18 + i * 0.17, c = [0xffcc80, 0xef9a9a, 0xa5d6a7, 0xfff59d][i];
    S(lath([[0, 0], [0.032, 0], [0.035, 0.008], [0.035, 0.07], [0.03, 0.078], [0.03, 0.084], [0, 0.084]], 14), c, GLAZE, DX + 0.11, 1.262, z, [0, 0, 0], { gloss: 0.8 });
    S(lath([[0.033, 0], [0.033, 0.016], [0.03, 0.02], [0, 0.02]], 14), [0xc62828, 0xf4f4f4, 0x2e7d32, 0xc9a24a][i], METAL, DX + 0.11, 1.262 + 0.08, z, [0, 0, 0], { gloss: 0.7 }); }
}
// the fridge door (swung open against the wall at x DX, from DZ0 to DZ1, H tall): steel outside with a long handle,
// the liner and its seal inside (toward +x), two hinges at the cabinet's corner
export function fridgeDoor(k, { DX, DZ0, DZ1, H, hingeX, hingeZ }) {
  const S = (g, c, kind, x, y, z, rot = [0, 0, 0], o = { gloss: 0.6 }) => k.parts.push(sp(g, c, kind, [x, y, z], rot, o)), W = DZ1 - DZ0, zc = (DZ0 + DZ1) / 2;
  S(bev(0.07, H - 0.02, W, 0.014, 2), 0xe8e8ea, PAINT, DX + 0.005, 0.08 + (H - 0.1) / 2 + 0.01, zc);
  S(bev(0.012, H - 0.2, W - 0.1, 0.006), 0xf6f8fa, PAINT, DX + 0.046, 0.08 + (H - 0.1) / 2, zc, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) { S(bev(0.02, H - 0.14, 0.03, 0.01, 2), 0x9a9ea2, PAINT, DX + 0.05, 0.08 + (H - 0.1) / 2, zc + s * (W / 2 - 0.035), [0, 0, 0], { gloss: 0.25 });
    S(bev(0.02, 0.03, W - 0.06, 0.01, 2), 0x9a9ea2, PAINT, DX + 0.05, 0.08 + (H - 0.1) / 2 + s * (H / 2 - 0.1), zc, [0, 0, 0], { gloss: 0.25 }); }
  S(bev(0.03, 0.62, 0.035, 0.012, 2), 0x9aa0a6, METAL, DX - 0.04, 1.15, DZ0 + 0.07, [0, 0, 0], { gloss: 0.8 });
  for (const y of [0.9, 1.4]) S(bev(0.03, 0.03, 0.02, 0.006), 0x9aa0a6, METAL, DX - 0.02, y, DZ0 + 0.07, [0, 0, 0], { gloss: 0.8 });
  for (const y of [0.08, H]) { S(bev(0.08, 0.016, 0.08, 0.004), 0x8a8e92, METAL, hingeX + 0.01, y, hingeZ - 0.01, [0, 0, 0], { gloss: 0.7 }); S(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 10), 0xb8bcc0, METAL, hingeX - 0.015, y, hingeZ - 0.03, [0, 0, 0], { gloss: 0.8 }); }
}
