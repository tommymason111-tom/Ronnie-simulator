// LEWIS'S HOUSE AND GARDEN, IN DETAIL (the remodel, docs/remodel/garden.md): the fittings modelled properly, every part
// saying what it's made of (surface.js: grain, weave, metal, glaze, paint, stone), merged into the level's furniture
// like everything else (no new materials, no extra draws).
//   ease()      eased edges on every small box the level made (a chamfer that catches the light), in place
//   tagAll()    what every part is made of (the ones a builder didn't say: guessed from the garden's own colours)
//   put()       a placer: local x right, local -z the front (like Kit.chair), turned by ry
//   cabinet()   a carcass on a recessed plinth, an overhanging top with a moulded edge, framed doors and drawers with
//               knobs or bar handles, a cornice if it's tall
//   table()     a moulded top on an apron with beads and turned legs, or round on a turned pedestal
// and the rest, one builder per thing (kitchen, living room, hall, patio, garden, garage, loo, shed, cabin).
import * as THREE from './three.js'; import { asked } from './standin.js';
import { sp, tag, bev, moulding, turned, cushion, guessKind, WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE, PLAIN } from './surface.js';
export { WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE };

const _v = new THREE.Vector3(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), X1 = V3(1, 0, 0), Z1 = V3(0, 0, 1);
export const shade = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();

// ---------------------------------------------------------------------------------------------------- eased edges
// a box with its 12 edges chamfered (c) and its 8 corners cut: 6 faces, 12 bevels, 8 corner triangles, flat-shaded
function chamferBox(hx, hy, hz, c) {
  const h = [hx, hy, hz], pos = [], nrm = [];
  const tri = (a, b, d, n) => { const e1 = _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = V3(d[0] - a[0], d[1] - a[1], d[2] - a[2]), cr = e1.clone().cross(e2);
    const L = cr.dot(n) < 0 ? [a, d, b] : [a, b, d]; for (const p of L) { pos.push(...p); nrm.push(n.x, n.y, n.z); } };
  const quad = (a, b, d, e, n) => { tri(a, b, d, n); tri(a, d, e, n); };
  const pt = (vals) => vals;
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {            // faces
    const b = (a + 1) % 3, t = (a + 2) % 3, P = (sb, st) => { const p = [0, 0, 0]; p[a] = s * h[a]; p[b] = sb * (h[b] - c); p[t] = st * (h[t] - c); return pt(p); };
    const n = V3(0, 0, 0); n.setComponent(a, s); quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n);
  }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, t = (a + 2) % 3;      // edge bevels (between axis a and b, running along t)
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const A = (st) => { const p = [0, 0, 0]; p[a] = sa * h[a]; p[b] = sb * (h[b] - c); p[t] = st * (h[t] - c); return p; };
      const B = (st) => { const p = [0, 0, 0]; p[a] = sa * (h[a] - c); p[b] = sb * h[b]; p[t] = st * (h[t] - c); return p; };
      const n = V3(0, 0, 0); n.setComponent(a, sa); n.setComponent(b, sb); n.normalize(); quad(A(-1), A(1), B(1), B(-1), n);
    } }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {      // corners
    const n = V3(sx, sy, sz).normalize();
    tri([sx * hx, sy * (hy - c), sz * (hz - c)], [sx * (hx - c), sy * hy, sz * (hz - c)], [sx * (hx - c), sy * (hy - c), sz * hz], n);
  }
  return { pos, nrm };
}
// every part made since i0 that is a plain box (36 corners) gets its edges eased, in place (the same geometry, so
// whatever remembers it still does): not walls, floors or ceilings (two sides over 0.9m), not skins (under 8mm)
export function ease(k, i0 = 0, { max = 0.9, min = 0.008, r = 0.15, cap = 0.008 } = {}) {
  let n = 0; const ax = [V3(0, 0, 0), V3(0, 0, 0), V3(0, 0, 0)], ctr = V3(0, 0, 0), m = new THREE.Matrix4(), q = V3(0, 0, 0);
  for (let i = i0; i < k.parts.length; i++) {
    const g = k.parts[i], pa = g.attributes.position; if (!pa || pa.count !== 36 || g.index || g.userData.eased || g.userData.noEase) continue;
    const na = g.attributes.normal; if (!na) continue;
    for (let f = 0; f < 3; f++) ax[f].fromBufferAttribute(na, f * 12).normalize();      // (BoxGeometry: +x, -x, +y, -y, +z, -z, 6 corners each)
    if (Math.abs(ax[0].dot(ax[1])) > 1e-3 || Math.abs(ax[0].dot(ax[2])) > 1e-3 || Math.abs(ax[1].dot(ax[2])) > 1e-3) continue;
    ctr.set(0, 0, 0); for (let j = 0; j < 36; j++) ctr.add(q.fromBufferAttribute(pa, j)); ctr.multiplyScalar(1 / 36);
    const hh = [0, 0, 0]; for (let j = 0; j < 36; j++) { q.fromBufferAttribute(pa, j).sub(ctr); for (let f = 0; f < 3; f++) hh[f] = Math.max(hh[f], Math.abs(q.dot(ax[f]))); }
    { let box = true; for (let j = 0; j < 36 && box; j++) { q.fromBufferAttribute(pa, j).sub(ctr); for (let f = 0; f < 3; f++) if (Math.abs(Math.abs(q.dot(ax[f])) - hh[f]) > 1e-4) { box = false; break; } } if (!box) continue; }      // (36 corners that aren't a box's: a 4-sided extrusion, a wedge. Left as made)
    const dims = hh.map(v => v * 2); if (dims.filter(v => v > max).length >= 2 || Math.min(...dims) < min || Math.max(...dims) < 0.03) continue;
    const c = Math.min(cap, Math.min(...dims) * r); if (c < 0.0008) continue;
    const { pos, nrm } = chamferBox(hh[0], hh[1], hh[2], c);
    m.makeBasis(ax[0], ax[1], ax[2]).setPosition(ctr);
    const P = new THREE.Float32BufferAttribute(pos, 3), N = new THREE.Float32BufferAttribute(nrm, 3); P.applyMatrix4(m); N.transformDirection(m);
    const col = g.attributes.color, cnt = pos.length / 3;
    if (col) { const C = new Float32Array(cnt * 3); for (let j = 0; j < cnt; j++) { C[j * 3] = col.getX(0); C[j * 3 + 1] = col.getY(0); C[j * 3 + 2] = col.getZ(0); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
    const sf = g.attributes.surf; if (sf) { const S = new Int8Array(cnt * 4); for (let j = 0; j < cnt; j++) S.set([sf.array[0], sf.array[1], sf.array[2], sf.array[3]], j * 4); g.setAttribute('surf', new THREE.BufferAttribute(S, 4, true)); }
    g.setAttribute('position', P); g.setAttribute('normal', N); g.userData.eased = true; g.computeBoundingBox(); g.computeBoundingSphere(); n++;
  }
  return n;
}

// ---------------------------------------------------------------------------------------------------- materials
// the garden's own colours: what they're made of (anything else is guessed from its colour: surface.js guessKind)
export const KNOWN = new Map([
  [0xf4f4f0, [PAINT, 0.45]], [0xf2f2ee, [PAINT, 0.5]], [0xf6f3ec, [PAINT, 0.35]], [0xefe8dc, [PAINT, 0.12]], [0xe4ddd0, [STONE, 0.1]],   // uPVC, units, skirting, walls, render
  [0x2a2a2e, [STONE, 0.6]], [0x9aa0a8, [METAL, 0.8]], [0xc8c8c8, [METAL, 0.85]], [0xb8bcc0, [METAL, 0.75]], [0xd8d8dc, [PAINT, 0.4]],   // worktop, sink, tap, hood, microwave
  [0x151515, [PAINT, 0.35]], [0x1a1a1a, [PAINT, 0.3]], [0x1e1e1e, [PAINT, 0.3]], [0x111111, [PAINT, 0.4]], [0x222222, [PAINT, 0.35]],
  [0x8a9098, [METAL, 0.65]], [0xc8ccd0, [METAL, 0.85]], [0x8a8a8a, [METAL, 0.55]], [0x7a7a7a, [METAL, 0.5]], [0x9a9a9a, [METAL, 0.6]],
  [0xb4b0a6, [STONE, 0.08]], [0xc8c4ba, [STONE, 0.08]], [0xbab4a8, [STONE, 0.08]], [0x7a7a72, [STONE, 0.1]], [0x8c8c82, [STONE, 0.1]], [0x9e9c94, [STONE, 0.08]],
  [0xb8b4aa, [STONE, 0.1]], [0xa8a49a, [STONE, 0.1]], [0xc4c0b6, [STONE, 0.1]], [0xc4bfb4, [STONE, 0.1]], [0xb8b3a8, [STONE, 0.1]], [0xcac5ba, [STONE, 0.1]],
  [0x3a3a3a, [STONE, 0.15]], [0x3a3634, [STONE, 0.12]], [0x55605a, [STONE, 0.12]], [0x4a3a3a, [STONE, 0.12]],   // felt roofs, slates
  [0x7a2a3a, [FABRIC, 0.06]], [0x2e5a4a, [FABRIC, 0.06]], [0x8a3a2a, [FABRIC, 0.05]], [0xb86a4a, [FABRIC, 0.05]], [0x9a8a70, [FABRIC, 0.04]], [0x3a2a1a, [FABRIC, 0.05]],
  [0x1a2a4a, [FABRIC, 0.08]], [0x6a3a1a, [LEATHER, 0.3]], [0xc8b898, [FABRIC, 0.05]], [0x3a3a3a, [STONE, 0.15]],
  [0xd8d0b4, [GLAZE, 0.8]], [0xe8e4d8, [PAINT, 0.1]], [0x2a3a2e, [PAINT, 0.5]], [0x77716a, [STONE, 0.05]], [0x5c5750, [STONE, 0.05]],
  [0x4a3020, [STONE, 0.02]], [0x4a3424, [STONE, 0.02]], [0x3a2a1c, [STONE, 0.02]],   // soil
]);
// tag every untagged part made since i0 by its colour
const _hsl = { h: 0, s: 0, l: 0 };
export function tagAll(k, i0 = 0, known = KNOWN) {
  const c = new THREE.Color();
  for (let i = i0; i < k.parts.length; i++) { const g = k.parts[i]; if (g.attributes.surf) continue; const a = g.attributes.color; if (!a) continue;
    const hex = (g.isStandIn ? c.setHex(g.hex) : c.setRGB(a.getX(0), a.getY(0), a.getZ(0))).getHex(); let r = guessKind(hex, known); if (r == null) continue;
    if (!known.has(hex) && (Array.isArray(r) ? r[0] : r) === WOOD && c.getHSL(_hsl, THREE.SRGBColorSpace).l > 0.66) r = [PAINT, 0.2];   // (a pale cream is paint, not pine)
    const [kind, gloss] = Array.isArray(r) ? r : [r, undefined]; tag(g, kind, gloss); }
}

// ---------------------------------------------------------------------------------------------------- placing
// put(k, x, z, ry)(geo, col, kind, lx, y, lz, rot?, opts?): local x right, local -z the front, everything turned by ry
export function put(k, x, z, ry = 0, y0 = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return (geo, col, kind, lx, y, lz, rot = [0, 0, 0], o = {}) => { k.parts.push(sp(geo, col, kind, [x + lx * c + lz * s, y0 + y, z - lx * s + lz * c], [rot[0], ry + rot[1], rot[2]], o)); };
}
// a round rod from a to b (world points)
export function rodG(a, b, r, seg = 8) {
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); const g = new THREE.CylinderGeometry(r, r, Math.max(L, 1e-4), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
}
export const rod = (k, a, b, r, col, kind = METAL, seg = 8, gloss) => k.parts.push(sp(rodG(a, b, r, seg), col, kind, [0, 0, 0], [0, 0, 0], gloss != null ? { gloss } : {}));
export const ring = (R, r, seg = 20, tub = 6, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, tub, seg, arc);
const lath = (pts, seg = 16) => turned(pts, seg);

// ---------------------------------------------------------------------------------------------------- joinery
// a knob (turned, on a rose), facing local -z, at the front plane lz
export function knob(P, col, lx, y, lz, s = 1) {
  const g = lath([[0.0, 0], [0.012 * s, 0], [0.008 * s, 0.006 * s], [0.007 * s, 0.012 * s], [0.016 * s, 0.022 * s], [0.014 * s, 0.03 * s], [0, 0.032 * s]], 12); g.rotateX(-Math.PI / 2);
  P(g, col, METAL, lx, y, lz, [0, 0, 0], { gloss: 0.8 });
}
// a bar handle on two stand-offs, along local x (horiz) or y
export function barHandle(P, col, lx, y, lz, L = 0.12, vert = false) {
  const b = new THREE.CylinderGeometry(0.0055, 0.0055, L, 8); if (!vert) b.rotateZ(Math.PI / 2);
  P(b, col, METAL, lx, y, lz - 0.026, [0, 0, 0], { gloss: 0.85 });
  for (const t of [-1, 1]) { const so = new THREE.CylinderGeometry(0.004, 0.0045, 0.026, 6); so.rotateX(Math.PI / 2); P(so, col, METAL, lx + (vert ? 0 : t * (L / 2 - 0.012)), y + (vert ? t * (L / 2 - 0.012) : 0), lz - 0.013, [0, 0, 0], { gloss: 0.85 }); }
}
// a framed front (a shaker door or drawer): stiles and rails standing proud, a fielded panel sunk in them, a bead
// round the opening; centred at (lx, y) on the front plane lz (facing local -z), w x h
export function framedFront(P, col, kind, lx, y, lz, w, h, { rail = 0.055, gloss, fielded = true } = {}) {
  const t = 0.018, o = { gloss }, dk = shade(col, 0.88), r = Math.min(rail, w * 0.25, h * 0.25);
  P(bev(w, r, t, 0.004), col, kind, lx, y + h / 2 - r / 2, lz - t / 2, [0, 0, 0], { ...o, grain: X1 }); P(bev(w, r, t, 0.004), col, kind, lx, y - h / 2 + r / 2, lz - t / 2, [0, 0, 0], { ...o, grain: X1 });
  for (const s of [-1, 1]) P(bev(r, h - 2 * r + 0.002, t, 0.004), col, kind, lx + s * (w / 2 - r / 2), y, lz - t / 2, [0, 0, 0], { ...o, grain: UP });
  if (fielded) { P(bev(w - 2 * r + 0.01, h - 2 * r + 0.01, 0.01, 0.003), dk, kind, lx, y, lz - 0.005, [0, 0, 0], o); P(bev(w - 2 * r - 0.04, h - 2 * r - 0.04, 0.016, 0.006, 2), col, kind, lx, y, lz - 0.008, [0, 0, 0], o); }
  else P(bev(w - 2 * r + 0.01, h - 2 * r + 0.01, 0.01, 0.003), col, kind, lx, y, lz - 0.006, [0, 0, 0], o);
}
// a run of moulding along local x (length L) at (lx, y, lz): prof [[out, up]] with out toward local -z
export function mould(P, col, kind, prof, L, lx, y, lz, ry = 0, o = {}) { P(moulding(prof, L), col, kind, lx, y, lz, [0, Math.PI + ry, 0], { grain: X1, ...o }); }
const OGEE = [[0, 0], [0.018, 0], [0.018, 0.004], [0.012, 0.01], [0.012, 0.016], [0.004, 0.022], [0, 0.022]];
const COVE = [[0, 0], [0.003, 0], [0.005, 0.005], [0.009, 0.009], [0.013, 0.011], [0.014, 0.016], [0, 0.016]];

// a cabinet: (x, z) the middle of its footprint, front toward local -z after turning by ry; w wide, d deep, h tall.
// rows: from the bottom up, [height, n, 'drawer' | 'door' | 'open'] (heights share what's left if 0)
export function cabinet(k, { x, z, ry = 0, w, d, h, col, topCol = null, rows = [[0, 2, 'door']], plinth = 0.08, knobCol = 0xc9a24a, handle = 'knob', cornice = null, kind = WOOD, gloss = 0.3, legs = false, block = true, collide = true, y0 = 0 }) {
  const P = put(k, x, z, ry, y0), tc = topCol ?? shade(col, 0.85), dk = shade(col, 0.7);
  const bodyY0 = legs ? 0.12 : Math.max(0, plinth);
  P(bev(w - 0.01, h - bodyY0 - 0.028, d - 0.02, 0.004), col, kind, 0, bodyY0 + (h - bodyY0 - 0.028) / 2, 0.01, [0, 0, 0], { gloss, grain: UP });          // carcass
  if (legs) for (const a of [-1, 1]) for (const b of [-1, 1]) P(lath([[0.012, 0], [0.016, 0.02], [0.02, 0.07], [0.022, 0.12]], 10), dk, kind, a * (w / 2 - 0.04), 0, b * (d / 2 - 0.05), [0, 0, 0], { gloss });
  else if (plinth > 0) { P(bev(w - 0.05, plinth, d - 0.08, 0.004), dk, kind, 0, plinth / 2, 0.03, [0, 0, 0], { gloss }); }                                    // recessed plinth
  // the top: overhanging, a rounded edge, a cove under its front and sides
  if (!cornice) { P(bev(w + 0.03, 0.028, d + 0.015, 0.009, 2), tc, kind, 0, h - 0.014, -0.0075, [0, 0, 0], { gloss: gloss + 0.1, grain: X1 });
    mould(P, dk, kind, COVE, w, 0, h - 0.044, -d / 2 + 0.002, 0); }
  else { P(bev(w + 0.02, 0.02, d + 0.01, 0.005), tc, kind, 0, h - 0.01, -0.005, [0, 0, 0], { gloss, grain: X1 }); mould(P, cornice, kind, OGEE, w + 0.06, 0, h, -d / 2 - 0.002, 0); }
  // the fronts
  const fixed = rows.reduce((s, r) => s + r[0], 0), free = rows.filter(r => !r[0]).length, gap = 0.004, front = -d / 2 + 0.02;
  let y = bodyY0 + 0.012; const usable = h - bodyY0 - 0.06;
  for (const [rh0, n, type] of rows) {
    const rh = rh0 || (usable - fixed) / free, fw = (w - 0.04) / n;
    if (type !== 'open') for (let i = 0; i < n; i++) { const lx = -w / 2 + 0.02 + fw * (i + 0.5);
      framedFront(P, col, kind, lx, y + rh / 2, front, fw - gap, rh - gap, { rail: type === 'drawer' ? Math.min(0.04, rh * 0.22) : 0.06, gloss, fielded: type !== 'drawer' || rh > 0.16 });
      const hy = type === 'drawer' ? y + rh / 2 : y + rh * (rh > 0.9 ? 0.45 : 0.75), hx = type === 'drawer' ? lx : lx + (n > 1 ? (i % 2 ? -1 : 1) * (fw / 2 - 0.05) : fw / 2 - 0.05);
      if (handle === 'knob') knob(P, knobCol, hx, hy, front - 0.0105); else barHandle(P, knobCol, hx, hy, front - 0.0105, type === 'drawer' ? 0.14 : 0.12, type !== 'drawer'); }
    else P(bev(w - 0.05, 0.018, d - 0.06, 0.003), col, kind, 0, y + 0.01, 0.0, [0, 0, 0], { gloss, grain: X1 });
    y += rh;
  }
  const c = Math.cos(ry), s = Math.sin(ry), hx = Math.abs(c) * w / 2 + Math.abs(s) * d / 2, hz = Math.abs(s) * w / 2 + Math.abs(c) * d / 2;
  if (block) k.blockers.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y1: y0 + h });
  if (collide) k.colliders.push({ min: V3(x - hx, y0 + h - 0.03, z - hz), max: V3(x + hx, y0 + h, z + hz) });
}

// a table: moulded top, aprons with a bead, turned legs (or round on a turned pedestal and a cross foot). Chairs,
// spawns, a collider and a footprint as kit.js Kit.table.
export function table(k, x, z, w, d, { h = 0.76, top = 0x8a5a2b, legs = 0x4a3020, chairs = 2, chairColor = 0x5a3a22, seat = null, round = false, spots = 2, ry = 0 } = {}) {
  const P = put(k, x, z, ry), G = 0.38, dk = shade(top, 0.8);
  if (round) {
    P(lath([[0, 0], [w / 2 - 0.02, 0], [w / 2, 0.008], [w / 2 + 0.004, 0.02], [w / 2, 0.032], [w / 2 - 0.01, 0.036], [0, 0.036]], 40), top, WOOD, 0, h - 0.036, 0, [0, 0, 0], { gloss: G, grain: X1 });
    P(lath([[0, 0], [w * 0.32, 0], [w * 0.32, 0.02], [w * 0.3, 0.03], [0, 0.03]], 24), dk, WOOD, 0, h - 0.066, 0, [0, 0, 0], { gloss: G });
    P(lath([[0.06, 0], [0.05, 0.04], [0.035, 0.08], [0.032, 0.2], [0.042, 0.26], [0.034, 0.3], [0.03, h - 0.24], [0.04, h - 0.18], [0.05, h - 0.12], [0.045, h - 0.066]], 14), legs, WOOD, 0, 0, 0, [0, 0, 0], { gloss: G });
    for (let i = 0; i < 4; i++) { const g = bev(w * 0.42, 0.05, 0.05, 0.012, 2), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const t = (q.getX(j) / (w * 0.21) + 1) / 2; if (q.getY(j) > 0) q.setY(j, q.getY(j) * (1 - 0.6 * t)); } g.computeVertexNormals(); g.translate(w * 0.2, 0, 0);
      P(g, legs, WOOD, 0, 0.039, 0, [0, i * Math.PI / 2 + Math.PI / 4, 0], { gloss: G, grain: X1 });
      P(lath([[0, 0], [0.022, 0], [0.024, 0.01], [0, 0.014]], 10), 0x1a1a1a, PAINT, Math.cos(i * Math.PI / 2 + Math.PI / 4) * w * 0.4, 0, -Math.sin(i * Math.PI / 2 + Math.PI / 4) * w * 0.4); }
    k.colliders.push({ min: V3(x - w / 2 * 0.7, h - 0.04, z - w / 2 * 0.7), max: V3(x + w / 2 * 0.7, h, z + w / 2 * 0.7) });
    k.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2, y1: h });
  } else {
    P(bev(w, 0.034, d, 0.012, 2), top, WOOD, 0, h - 0.017, 0, [0, 0, 0], { gloss: G, grain: w >= d ? X1 : Z1 });                         // the top, rounded edge
    for (const s of [-1, 1]) { mould(P, dk, WOOD, COVE, w - 0.04, 0, h - 0.05, s * (d / 2 - 0.02), s > 0 ? Math.PI : 0); mould(P, dk, WOOD, COVE, d - 0.04, s * (w / 2 - 0.02), h - 0.05, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
    const ax = w / 2 - 0.06, az = d / 2 - 0.06;
    for (const s of [-1, 1]) { P(bev(w - 0.16, 0.1, 0.022, 0.004), dk, WOOD, 0, h - 0.084, s * az, [0, 0, 0], { gloss: G, grain: X1 }); P(bev(0.022, 0.1, d - 0.16, 0.004), dk, WOOD, s * ax, h - 0.084, 0, [0, 0, 0], { gloss: G, grain: Z1 });   // aprons
      P(new THREE.CylinderGeometry(0.004, 0.004, w - 0.16, 6).rotateZ(Math.PI / 2), top, WOOD, 0, h - 0.13, s * (az + 0.011)); P(new THREE.CylinderGeometry(0.004, 0.004, d - 0.16, 6).rotateX(Math.PI / 2), top, WOOD, s * (ax + 0.011), h - 0.13, 0); }   // beads
    const LG = [[0.016, 0], [0.02, 0.012], [0.022, 0.03], [0.02, 0.05], [0.026, 0.07], [0.028, 0.32], [0.025, 0.38], [0.03, 0.42], [0.024, 0.46], [0.022, h - 0.2], [0.03, h - 0.17], [0.03, h - 0.034]];
    for (const a of [-1, 1]) for (const b of [-1, 1]) { P(lath(LG, 12), legs, WOOD, a * ax, 0, b * az, [0, 0, 0], { gloss: G, grain: UP }); P(bev(0.06, 0.13, 0.06, 0.006), legs, WOOD, a * ax, h - 0.1, b * az, [0, 0, 0], { gloss: G, grain: UP }); }
    k.colliders.push({ min: V3(x - w / 2, h - 0.04, z - d / 2), max: V3(x + w / 2, h, z + d / 2) });
    k.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y1: h });
  }
  const alongX = w >= d, n = chairs, len = alongX ? w : d;
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) { const t = (i + 0.5) / n - 0.5;
    k.chair(alongX ? x + t * len : x + side * (w / 2 + 0.32), alongX ? z + side * (d / 2 + 0.32) : z + t * len, alongX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2), chairColor, seat); }
  for (let i = 0; i < spots; i++) { const t = spots === 1 ? 0 : (i / (spots - 1) - 0.5) * 0.6; k.spawns.push(V3(alongX ? x + t * w : x, h + 0.08, alongX ? z : z + t * d)); }
}

// ---------------------------------------------------------------------------------------------------- the house
// which way a wall face looks: axis 'x' = a wall along x (plane z = c), 'z' = along z (plane x = c); d = the room side
// the inside of a thin open shape (a gutter, a net, a pot with no lip): the same triangles facing the other way
export function insideOf(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, A = ['position', 'normal', 'uv'].map(n => g.attributes[n]).filter(Boolean);
  for (const a of A) { const v = a.array, s = a.itemSize; for (let i = 0; i < v.length; i += 3 * s) for (let c = 0; c < s; c++) { const t = v[i + s + c]; v[i + s + c] = v[i + 2 * s + c]; v[i + 2 * s + c] = t; } }
  if (g.attributes.normal) { const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
  return g;
}
export const faceRy = (axis, d) => axis === 'x' ? (d > 0 ? Math.PI : 0) : (d > 0 ? -Math.PI / 2 : Math.PI / 2);
export const onWall = (k, axis, c, a, d, y0 = 0) => axis === 'x' ? put(k, a, c, faceRy(axis, d), y0) : put(k, c, a, faceRy(axis, d), y0);
// skirting (torus-topped board) and coving round a room, on one wall face
const SKIRT = [[0, 0], [0.018, 0], [0.018, 0.098], [0.016, 0.106], [0.011, 0.11], [0.011, 0.118], [0.006, 0.126], [0, 0.13]];
const COVING = [[0, 0], [0.004, 0.01], [0.01, 0.024], [0.02, 0.04], [0.034, 0.055], [0.05, 0.066], [0.06, 0.07], [0, 0.07]];
export function trimRun(k, axis, c, a0, a1, d, col, ceil) {
  const P = onWall(k, axis, c, (a0 + a1) / 2, d), L = a1 - a0;
  mould(P, col, PAINT, SKIRT, L, 0, 0, 0, 0, { gloss: 0.4 }); if (ceil) mould(P, col, PAINT, COVING, L, 0, ceil - 0.07, 0, 0, { gloss: 0.15 });
}
// a door architrave (both faces of an opening a0..a1 in a wall at c, t thick), with plinth blocks and a bead
export function architrave(k, axis, c, a0, a1, h, t, col, sides = [-1, 1]) {
  for (const d of sides) { const P = onWall(k, axis, c + d * t / 2, (a0 + a1) / 2, d), w = a1 - a0;
    for (const s of [-1, 1]) { P(bev(0.07, h, 0.014, 0.003), col, PAINT, s * (w / 2 + 0.035), h / 2, -0.007, [0, 0, 0], { gloss: 0.4 }); P(bev(0.045, h - 0.15, 0.01, 0.004, 2), col, PAINT, s * (w / 2 + 0.03), h / 2 + 0.075, -0.019, [0, 0, 0], { gloss: 0.4 });
      P(new THREE.CylinderGeometry(0.004, 0.004, h - 0.15, 6), col, PAINT, s * (w / 2 + 0.006), h / 2 + 0.075, -0.016); P(bev(0.08, 0.15, 0.024, 0.004), col, PAINT, s * (w / 2 + 0.035), 0.075, -0.012, [0, 0, 0], { gloss: 0.4 }); }
    P(bev(w + 0.14, 0.07, 0.014, 0.003), col, PAINT, 0, h + 0.035, -0.007, [0, 0, 0], { gloss: 0.4 }); P(bev(w + 0.1, 0.045, 0.01, 0.004, 2), col, PAINT, 0, h + 0.03, -0.019, [0, 0, 0], { gloss: 0.4 });
    P(new THREE.CylinderGeometry(0.004, 0.004, w + 0.012, 6).rotateZ(Math.PI / 2), col, PAINT, 0, h + 0.006, -0.016); }
}
// a picture frame (moulded bars, a gilt slip, the mount) on a wall face: w x h is the picture
export function frame(k, axis, c, a, y, w, h, d, col = 0x2a1a10, mount = 0xf6f2e8) {
  const P = onWall(k, axis, c, a, d), b = 0.035, kd = col === 0xc9a24a || col === 0xc8a050 ? METAL : WOOD;
  for (const s of [-1, 1]) { P(bev(w + 2 * b, b, 0.026, 0.008, 2), col, kd, 0, y + s * (h / 2 + b / 2), -0.013, [0, 0, 0], { gloss: 0.45, grain: X1 }); P(bev(b, h, 0.026, 0.008, 2), col, kd, s * (w / 2 + b / 2), y, -0.013, [0, 0, 0], { gloss: 0.45, grain: UP }); }
  for (const s of [-1, 1]) { P(bev(w + 0.012, 0.006, 0.012, 0.002), 0xc9a24a, METAL, 0, y + s * (h / 2 + 0.003), -0.016, [0, 0, 0], { gloss: 0.8 }); P(bev(0.006, h, 0.012, 0.002), 0xc9a24a, METAL, s * (w / 2 + 0.003), y, -0.016, [0, 0, 0], { gloss: 0.8 }); }
  P(bev(w + 0.01, h + 0.01, 0.006, 0.001), mount, PAINT, 0, y, -0.006, [0, 0, 0], { gloss: 0.1 });
}
// a two-sided sheet from fn(u, v) -> [x, y, z]
export function sheet(nu, nv, fn) {
  const pos = [], q = (u, v) => fn(u / nu, v / nv);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// a curtain: pleated, gathered into a tie-back at ty, hanging from rings on a pole with finials and brackets
export function curtain(k, axis, c, a0, a1, d, col, { top = 2.3, bottom = 0.015, ty = 1.1 } = {}) {
  const mid = (a0 + a1) / 2, half = (a1 - a0) / 2 + 0.4, P = onWall(k, axis, c, mid, d), dk = shade(col, 0.75), POLE = 0x6a5a3a;
  P(new THREE.CylinderGeometry(0.014, 0.014, 2 * half, 10).rotateZ(Math.PI / 2), POLE, WOOD, 0, top + 0.01, -0.12, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) { P(lath([[0, 0], [0.02, 0.004], [0.028, 0.02], [0.022, 0.04], [0.008, 0.05], [0, 0.052]], 12).rotateZ(-s * Math.PI / 2), POLE, WOOD, s * half, top + 0.01, -0.12, [0, 0, 0], { gloss: 0.5 });
    P(bev(0.02, 0.04, 0.106, 0.004), POLE, WOOD, s * (half - 0.1), top + 0.01, -0.053, [0, 0, 0], { gloss: 0.5 }); }
  for (const [a, s] of [[a0 - mid, -1], [a1 - mid, 1]]) {
    const W = 0.42, n = 6, cx0 = a + s * 0.14;
    const g = sheet(24, 16, (u, v) => { const y = top - 0.03 - v * (top - 0.03 - bottom), gather = 1 - 0.55 * Math.exp(-(((y - ty) / 0.35) ** 2)), xx = (u - 0.5) * W * gather;
      return [cx0 + xx + (y < ty ? s * 0.02 * (ty - y) : 0), y, -0.12 - 0.025 * Math.sin(u * n * Math.PI * 2) * (0.6 + 0.4 * gather) - 0.01]; });
    P(g, col, FABRIC, 0, 0, 0, [0, 0, 0], { gloss: 0.06, grain: UP });
    if (bottom < 0.5) { const b = asked(() => { g.computeBoundingBox(); return g.boundingBox; }); k.blockers.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y1: top }); }      // (floor-length: you walk round it, not through it. P put the cloth in place)
    for (let i = 0; i <= n * 2; i++) P(ring(0.022, 0.003, 10, 4).rotateY(Math.PI / 2), POLE, WOOD, cx0 - W / 2 + i * W / (n * 2), top + 0.01, -0.12, [0, 0, 0], { gloss: 0.5 });
    P(ring(0.06, 0.012, 14, 6), dk, FABRIC, cx0, ty, -0.12, [Math.PI / 2, 0, 0], { gloss: 0.08 });
    P(lath([[0, 0], [0.018, 0], [0.012, 0.02], [0.016, 0.03], [0, 0.034]], 10).rotateX(-Math.PI / 2), 0xc9a24a, METAL, a + s * 0.3, ty, 0, [0, 0, 0], { gloss: 0.8 });
  }
}
// a column radiator: rounded columns, headers, wall brackets, a thermostatic valve and a lockshield, pipes up out of
// the floor with collars, a bleed screw
export function radiator(k, axis, c, a, w, d) {
  const P = onWall(k, axis, c, a, d), n = Math.round(w / 0.07), L = n * 0.07, W = 0xf4f4f2;
  for (let i = 0; i < n; i++) P(bev(0.05, 0.56, 0.06, 0.018, 2), W, PAINT, -L / 2 + i * 0.07 + 0.035, 0.45, -0.06, [0, 0, 0], { gloss: 0.55 });
  for (const y of [0.7, 0.2]) P(new THREE.CylinderGeometry(0.02, 0.02, L, 10).rotateZ(Math.PI / 2), W, PAINT, 0, y, -0.06, [0, 0, 0], { gloss: 0.55 });
  for (const s of [-1, 1]) P(bev(0.03, 0.05, 0.03, 0.004), W, PAINT, s * L / 3, 0.62, -0.015, [0, 0, 0], { gloss: 0.4 });
  for (const s of [-1, 1]) { const x = s * (L / 2 + 0.035);
    P(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8).rotateZ(Math.PI / 2), 0xd0d0d0, METAL, s * (L / 2 + 0.015), 0.2, -0.06, [0, 0, 0], { gloss: 0.85 });
    P(lath([[0.014, 0], [0.016, 0.02], [0.012, 0.04], [0.012, 0.06]], 10), 0xd0d0d0, METAL, x, 0.14, -0.06, [0, 0, 0], { gloss: 0.85 });
    P(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), 0xd8a050, METAL, x, 0.07, -0.06, [0, 0, 0], { gloss: 0.8 });
    P(lath([[0.018, 0], [0.018, 0.004], [0.009, 0.006], [0, 0.006]], 10), W, PAINT, x, 0.0, -0.06);
    if (s > 0) { P(lath([[0.02, 0], [0.024, 0.01], [0.024, 0.07], [0.02, 0.08], [0, 0.082]], 14), 0xfafafa, PAINT, x, 0.2, -0.06, [0, 0, 0], { gloss: 0.4 });
      for (let i = 0; i < 8; i++) P(bev(0.004, 0.05, 0.006, 0.001), 0xe0e0e0, PAINT, x + Math.cos(i * 0.785) * 0.025, 0.24, -0.06 + Math.sin(i * 0.785) * 0.025); }
    else { P(lath([[0.012, 0], [0.012, 0.03], [0.008, 0.034], [0, 0.034]], 8), 0xfafafa, PAINT, x, 0.2, -0.06); P(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 6).rotateZ(Math.PI / 2), 0xd0d0d0, METAL, s * (L / 2 + 0.006), 0.7, -0.06); }
  }
}
// a light switch or a double socket on a wall face
export function switchPlate(k, axis, c, a, y, d, socket = false) {
  const P = onWall(k, axis, c, a, d), W = 0xf8f8f8;
  if (!socket) { P(bev(0.086, 0.086, 0.009, 0.004, 2), W, PAINT, 0, y, -0.0045, [0, 0, 0], { gloss: 0.55 }); P(bev(0.026, 0.04, 0.008, 0.003), 0xf0f0ee, PAINT, 0, y, -0.012, [-0.12, 0, 0], { gloss: 0.6 }); }
  else { P(bev(0.146, 0.086, 0.009, 0.004, 2), W, PAINT, 0, y, -0.0045, [0, 0, 0], { gloss: 0.55 });
    for (const s of [-1, 1]) { P(bev(0.012, 0.018, 0.006, 0.002), 0xe8e8e6, PAINT, s * 0.058, y + 0.02, -0.011);
      for (const [dx, dy] of [[-0.012, -0.008], [0.012, -0.008], [0, 0.012]]) P(bev(0.006, 0.003, 0.002, 0.0005), 0x222222, PAINT, s * 0.03 + dx, y + dy, -0.0095); } }
}
// a ceiling light: a ceiling rose, the flex, a lampholder and a drum shade round the glow at (x, y, z)
export function pendant(k, x, y, z, ceil, col = 0xf4ecd8, R = 0.16) {
  const P = put(k, x, z, 0), r2 = R * 0.82, H = R * 0.9, y0 = y - R * 0.35;
  P(lath([[0, 0], [0.012, 0], [0.04, 0.01], [0.055, 0.02], [0.06, 0.03]], 16), 0xf4f4f2, PAINT, 0, ceil - 0.03, 0, [0, 0, 0], { gloss: 0.3 });
  P(new THREE.CylinderGeometry(0.003, 0.003, ceil - 0.03 - (y + 0.07), 6), 0xf4f4f2, PAINT, 0, (ceil - 0.03 + y + 0.07) / 2, 0);
  P(lath([[0.012, 0], [0.016, 0.01], [0.016, 0.05], [0.01, 0.06], [0, 0.06]], 10), 0xf4f4f2, PAINT, 0, y + 0.01, 0, [0, 0, 0], { gloss: 0.5 });
  P(lath([[R, 0], [r2, H]], 28), col, FABRIC, 0, y0, 0, [0, 0, 0], { gloss: 0.05 }); P(lath([[r2 * 0.985, H], [R * 0.985, 0]], 28), 0xfff4dc, FABRIC, 0, y0, 0, [0, 0, 0], { gloss: 0.05 });
  for (const [r, yy] of [[R, 0], [r2, H]]) P(ring(r, 0.004, 28, 4), shade(col, 0.8), FABRIC, 0, y0 + yy, 0, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) P(new THREE.CylinderGeometry(0.0015, 0.0015, r2 - 0.016, 4).rotateZ(Math.PI / 2).translate((r2 + 0.016) / 2, 0, 0), 0x9a9a9a, METAL, 0, y0 + H - 0.01, 0, [0, i * 2.09, 0]);
}

// ---------------------------------------------------------------------------------------------------- the kitchen
const STEEL = 0xb8bec4, CHROME = 0xd8dce0, BLACKG = 0x16161a;
// an inset stainless sink (y = the worktop's surface; the run along z, the wall at +x): rim, bowl, drainer with ribs,
// plug and overflow, a mixer tap with a swan-neck spout and a lever
export function sink(k, x, z, y) {
  const P = put(k, x, z, -Math.PI / 2);      // (local -z toward the room, -x)
  P(bev(0.7, 0.006, 0.4, 0.003), STEEL, METAL, 0, y + 0.003, 0, [0, 0, 0], { gloss: 0.85 });
  P(bev(0.36, 0.003, 0.32, 0.03, 2), 0x7a8086, METAL, -0.13, y + 0.0065, 0.0, [0, 0, 0], { gloss: 0.6 });
  P(ring(0.165, 0.006, 32, 4).scale(1.1, 0.97, 1), 0xa8aeb4, METAL, -0.13, y + 0.008, 0, [Math.PI / 2, 0, 0], { gloss: 0.9 });
  P(lath([[0, 0], [0.024, 0], [0.026, 0.004], [0, 0.004]], 14), 0x9aa0a6, METAL, -0.13, y + 0.008, 0.04, [0, 0, 0], { gloss: 0.9 }); P(new THREE.CylinderGeometry(0.008, 0.008, 0.0015, 10), 0x2a2a2e, PAINT, -0.13, y + 0.0128, 0.04);
  P(bev(0.04, 0.0015, 0.012, 0.004, 2), 0x2a2a2e, PAINT, -0.13, y + 0.009, -0.13);
  for (let i = 0; i < 7; i++) P(bev(0.24, 0.004, 0.012, 0.002), CHROME, METAL, 0.2, y + 0.008, -0.12 + i * 0.04, [0, 0, 0], { gloss: 0.9 });      // the drainer's ribs
  const T = put(k, x + 0.15, z - 0.13, -Math.PI / 2, y);
  T(lath([[0.026, 0], [0.026, 0.006], [0.02, 0.012], [0.017, 0.012], [0.017, 0.2], [0, 0.2]], 16), CHROME, METAL, 0, 0.003, 0, [0, 0, 0], { gloss: 0.95 });
  T(ring(0.07, 0.012, 16, 8, Math.PI), CHROME, METAL, 0, 0.2, -0.07, [0, Math.PI / 2, 0], { gloss: 0.95 });
  T(lath([[0.012, 0], [0.014, 0.02], [0.011, 0.04], [0, 0.04]], 12).rotateX(Math.PI), CHROME, METAL, 0, 0.2, -0.14, [0, 0, 0], { gloss: 0.95 });
  T(lath([[0.018, 0], [0.018, 0.03], [0.012, 0.035], [0, 0.035]], 12), CHROME, METAL, 0, 0.21, 0.0, [Math.PI / 2, 0, 0], { gloss: 0.95 });
  T(bev(0.012, 0.012, 0.1, 0.005), CHROME, METAL, 0, 0.24, 0.05, [-0.5, 0, 0], { gloss: 0.95 });
}
// a freestanding cooker (front toward local -z at its front plane): control panel with knobs and a clock, oven door with
// a window and a bar handle, a drawer, a gas hob on top with burners and cast-iron pan supports
export function cooker(k, x, z, ry, H = 0.94) {
  const P = put(k, x, z, ry), D = 0.58, W = 0.6, f = -D / 2;
  P(bev(W, H - 0.03, D, 0.006), 0x2a2a2e, PAINT, 0, (H - 0.03) / 2, 0, [0, 0, 0], { gloss: 0.5 });
  P(bev(W - 0.02, 0.1, 0.02, 0.005), 0x1a1a1e, PAINT, 0, H - 0.09, f - 0.008, [0, 0, 0], { gloss: 0.6 });
  for (let i = 0; i < 4; i++) { const g = lath([[0.022, 0], [0.024, 0.006], [0.02, 0.022], [0.012, 0.026], [0, 0.026]], 14); g.rotateX(-Math.PI / 2); P(g, CHROME, METAL, -0.24 + i * 0.075 + (i > 1 ? 0.14 : 0), H - 0.09, f - 0.018, [0, 0, 0], { gloss: 0.9 });
    P(bev(0.004, 0.02, 0.006, 0.001), 0x111111, PAINT, -0.24 + i * 0.075 + (i > 1 ? 0.14 : 0), H - 0.08, f - 0.044); }
  P(bev(0.08, 0.035, 0.006, 0.004), 0x0a1a12, GLAZE, 0.0, H - 0.09, f - 0.019, [0, 0, 0], { gloss: 0.9 });
  framedFront(P, 0x2a2a2e, PAINT, 0, 0.5, f, W - 0.02, 0.5, { rail: 0.07, gloss: 0.55, fielded: false });
  P(bev(0.4, 0.28, 0.008, 0.02, 2), BLACKG, GLAZE, 0, 0.5, f - 0.012, [0, 0, 0], { gloss: 0.95 });
  barHandle(P, CHROME, 0, 0.71, f - 0.018, 0.42);
  framedFront(P, 0x2a2a2e, PAINT, 0, 0.14, f, W - 0.02, 0.17, { rail: 0.03, gloss: 0.55, fielded: false }); barHandle(P, CHROME, 0, 0.18, f - 0.0105, 0.3);
  P(bev(W - 0.04, 0.04, 0.02, 0.004), 0x111114, PAINT, 0, 0.02, f + 0.03);
  // the hob
  P(bev(W, 0.012, D, 0.004), 0x1a1a1e, GLAZE, 0, H - 0.006, 0, [0, 0, 0], { gloss: 0.85 });
  for (const [bx, bz, r] of [[-0.14, -0.12, 0.045], [0.14, -0.12, 0.035], [-0.14, 0.12, 0.035], [0.14, 0.12, 0.055]]) {
    P(lath([[0, 0], [r + 0.012, 0], [r + 0.01, 0.01], [r, 0.014], [0, 0.014]], 18), 0x3a3a3e, METAL, bx, H, bz, [0, 0, 0], { gloss: 0.5 });
    P(lath([[0, 0], [r * 0.8, 0], [r * 0.75, 0.006], [0, 0.008]], 16), 0x101012, PAINT, bx, H + 0.014, bz, [0, 0, 0], { gloss: 0.4 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, g = bev(0.09, 0.012, 0.012, 0.003); g.translate(r + 0.05, 0, 0); P(g, 0x1a1a1a, METAL, bx, H + 0.03, bz, [0, a, 0], { gloss: 0.3 }); }
    P(ring(r + 0.09, 0.006, 24, 4), 0x1a1a1a, METAL, bx, H + 0.03, bz, [Math.PI / 2, 0, 0], { gloss: 0.3 }); }
  P(bev(W, 0.05, 0.03, 0.006), 0x2a2a2e, PAINT, 0, H + 0.025, D / 2 - 0.015, [0, 0, 0], { gloss: 0.5 });
}
// a chimney extractor hood on the wall above the hob: a sloped canopy, baffle filters, two lights, buttons, the
// chimney up to the ceiling. (x, z) = the middle of its back at the wall, front toward local -z
export function hood(k, x, z, ry, y, ceil) {
  const P = put(k, x, z, ry), W = 0.6, D = 0.48;
  const can = lath([[0.0, 0], [0.42, 0], [0.42, 0.06], [0.17, 0.2], [0.0, 0.2]], 4); can.rotateY(Math.PI / 4); can.scale(W / 0.84 * 1.414, 1, D / 0.84 * 1.414);
  P(can, STEEL, METAL, 0, y, -D / 2, [0, 0, 0], { gloss: 0.8, grain: X1 });
  P(bev(W - 0.04, 0.006, D - 0.04, 0.004), 0x8a9096, METAL, 0, y - 0.002, -D / 2, [0, 0, 0], { gloss: 0.7 });
  for (let i = 0; i < 9; i++) P(bev(W - 0.1, 0.004, 0.012, 0.002), 0x6a7076, METAL, 0, y - 0.006, -D / 2 - 0.16 + i * 0.04, [0, 0, 0], { gloss: 0.6 });
  for (const s of [-1, 1]) P(lath([[0, 0], [0.025, 0], [0.025, 0.004], [0, 0.006]], 12).rotateX(Math.PI), 0xfff6e0, GLAZE, s * 0.22, y - 0.004, -D / 2 - 0.15, [0, 0, 0], { gloss: 0.9 });
  for (let i = 0; i < 4; i++) P(bev(0.018, 0.012, 0.004, 0.003), 0x2a2a2e, PAINT, -0.06 + i * 0.04, y + 0.03, -D + 0.002);
  const ch = (ceil - y - 0.2); P(bev(0.26, ch, 0.22, 0.004), STEEL, METAL, 0, y + 0.2 + ch / 2, -0.11, [0, 0, 0], { gloss: 0.8, grain: UP });
}
// a microwave: body, door with a dark window and a handle, a keypad and display down the right
export function microwave(k, x, y, z, ry) {
  const P = put(k, x, z, ry, y), W = 0.5, H = 0.28, D = 0.36;
  P(bev(W, H, D, 0.012, 2), 0xd8d8dc, PAINT, 0, H / 2 + 0.008, 0, [0, 0, 0], { gloss: 0.45 });
  P(bev(0.34, H - 0.03, 0.012, 0.006), 0x2a2a2e, PAINT, -0.065, H / 2 + 0.008, -D / 2 - 0.004, [0, 0, 0], { gloss: 0.6 }); P(bev(0.26, 0.17, 0.006, 0.01, 2), BLACKG, GLAZE, -0.075, H / 2 + 0.008, -D / 2 - 0.011, [0, 0, 0], { gloss: 0.95 });
  P(bev(0.016, 0.18, 0.02, 0.006), 0xc8c8cc, PAINT, 0.09, H / 2 + 0.008, -D / 2 - 0.018, [0, 0, 0], { gloss: 0.5 });
  P(bev(0.07, 0.03, 0.004, 0.003), 0x0a1a12, GLAZE, 0.19, H - 0.03, -D / 2 - 0.002, [0, 0, 0], { gloss: 0.9 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) P(bev(0.016, 0.012, 0.004, 0.003), 0xbcbcc0, PAINT, 0.17 + c * 0.022, H - 0.07 - r * 0.022, -D / 2 - 0.002);
  P(lath([[0.018, 0], [0.018, 0.012], [0, 0.014]], 12).rotateX(-Math.PI / 2), 0xbcbcc0, PAINT, 0.19, 0.06, -D / 2, [0, 0, 0], { gloss: 0.5 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) P(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 8), 0x1a1a1a, PAINT, a * 0.2, 0.004, b * 0.14);
}
// a two-slice toaster: rounded body, two slots, the lever, a browning knob, crumb tray, feet
export function toaster(k, x, y, z, ry, col = 0xc62828) {
  const P = put(k, x, z, ry, y);
  P(bev(0.28, 0.18, 0.16, 0.035, 3), col, PAINT, 0, 0.098, 0, [0, 0, 0], { gloss: 0.7 });
  for (const s of [-1, 1]) { P(bev(0.2, 0.004, 0.03, 0.012, 2), 0x111111, PAINT, 0, 0.19, s * 0.035); P(bev(0.204, 0.003, 0.036, 0.014, 2), CHROME, METAL, 0, 0.1885, s * 0.035, [0, 0, 0], { gloss: 0.9 }); }
  P(bev(0.012, 0.03, 0.04, 0.004), 0x1a1a1a, PAINT, 0.146, 0.13, 0, [0, 0, 0], { gloss: 0.5 }); P(bev(0.004, 0.09, 0.008, 0.002), 0x111111, PAINT, 0.1405, 0.11, 0);
  P(lath([[0.014, 0], [0.014, 0.01], [0, 0.012]], 10).rotateZ(-Math.PI / 2), CHROME, METAL, 0.14, 0.06, 0.03, [0, 0, 0], { gloss: 0.9 });
  P(bev(0.24, 0.006, 0.004, 0.002), CHROME, METAL, 0, 0.02, -0.081, [0, 0, 0], { gloss: 0.9 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) P(new THREE.CylinderGeometry(0.01, 0.01, 0.008, 8), 0x1a1a1a, PAINT, a * 0.11, 0.004, b * 0.06);
}
// a jug kettle on its power base: turned body, lid with a knob, the handle, the spout, the water window, the switch
export function kettle(k, x, y, z, ry) {
  const P = put(k, x, z, ry, y);
  P(lath([[0, 0], [0.085, 0], [0.09, 0.006], [0.09, 0.02], [0, 0.02]], 20), 0x2a2a2e, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
  P(lath([[0, 0], [0.08, 0], [0.086, 0.01], [0.088, 0.06], [0.082, 0.16], [0.07, 0.2], [0.066, 0.205], [0, 0.205]], 22), CHROME, METAL, 0, 0.02, 0, [0, 0, 0], { gloss: 0.9 });
  P(lath([[0, 0], [0.064, 0], [0.06, 0.012], [0.03, 0.022], [0, 0.024]], 18), 0x2a2a2e, PAINT, 0, 0.225, 0, [0, 0, 0], { gloss: 0.55 });
  P(lath([[0, 0], [0.012, 0], [0.012, 0.012], [0.008, 0.02], [0, 0.022]], 10), 0x2a2a2e, PAINT, 0, 0.245, 0, [0, 0, 0], { gloss: 0.55 });
  P(ring(0.075, 0.014, 14, 8, Math.PI * 1.1), 0x2a2a2e, PAINT, 0.09, 0.13, 0, [0, 0, -Math.PI * 0.55], { gloss: 0.5 });
  P(new THREE.ConeGeometry(0.03, 0.07, 12, 1, true).rotateZ(Math.PI / 2 + 0.6), CHROME, METAL, -0.1, 0.19, 0, [0, 0, 0], { gloss: 0.9 });
  P(bev(0.006, 0.1, 0.018, 0.003), 0x6ab4e0, GLAZE, -0.086, 0.12, 0.03, [0, 0.35, 0], { gloss: 0.9 });
  P(bev(0.02, 0.012, 0.016, 0.004), 0x1a1a1a, PAINT, 0.12, 0.05, 0, [0, 0, 0], { gloss: 0.6 });
  P(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 6).rotateX(Math.PI / 2), 0x1a1a1a, PAINT, 0.07, 0.006, 0.18);
}
// a kitchen roll on a wooden holder
export function kitchenRoll(k, x, y, z) {
  const P = put(k, x, z, 0, y);
  P(lath([[0, 0], [0.075, 0], [0.078, 0.008], [0.07, 0.014], [0, 0.014]], 18), 0x8a6a42, WOOD, 0, 0, 0, [0, 0, 0], { gloss: 0.4 });
  P(lath([[0.019, 0], [0.058, 0], [0.06, 0.004], [0.06, 0.236], [0.058, 0.24], [0.019, 0.24]], 22), 0xfafaf6, FABRIC, 0, 0.016, 0, [0, 0, 0], { gloss: 0.05 });
  P(new THREE.CylinderGeometry(0.009, 0.009, 0.29, 8), 0x8a6a42, WOOD, 0, 0.16, 0, [0, 0, 0], { gloss: 0.4 });
  P(lath([[0.009, 0], [0.016, 0.006], [0.016, 0.016], [0, 0.026]], 10), 0x8a6a42, WOOD, 0, 0.3, 0, [0, 0, 0], { gloss: 0.4 });
  P(bev(0.08, 0.1, 0.002, 0.001), 0xfafaf6, FABRIC, 0.0, 0.08, -0.061, [0.1, 0, 0]);
}
// a worktop's front edge: a rounded bullnose strip along local x, on the front of a worktop at y (its top)
export const worktopEdge = (k, x, z, ry, L, y, col) => put(k, x, z, ry)(new THREE.CylinderGeometry(0.02, 0.02, L, 10, 1, false, Math.PI, Math.PI).rotateZ(Math.PI / 2), col, STONE, 0, y - 0.02, -0.001, [0, 0, 0], { gloss: 0.6 });

// ---------------------------------------------------------------------------------------------------- the living room and hall
// a rug with a border and tasselled ends (w along x)
export function rug(k, x, z, w, d, col, border, ry = 0) {
  const P = put(k, x, z, ry);
  P(bev(w, 0.012, d, 0.006, 2), border, FABRIC, 0, 0.006, 0, [0, 0, 0], { gloss: 0.04 }); P(bev(w - 0.2, 0.004, d - 0.2, 0.002), col, FABRIC, 0, 0.013, 0, [0, 0, 0], { gloss: 0.04 });
  P(bev(w - 0.5, 0.002, d - 0.5, 0.001), shade(border, 1.1), FABRIC, 0, 0.0155, 0);
  for (const s of [-1, 1]) for (let i = 0; i < Math.round(d / 0.04); i++) P(bev(0.06, 0.003, 0.008, 0.001), 0xe8dcc0, FABRIC, s * (w / 2 + 0.028), 0.003, -d / 2 + 0.02 + i * 0.04, [0, (i % 3 - 1) * 0.12, 0]);
}
// a floor lamp: domed base, a jointed pole, a pleated drum shade with trims (the glow sits in it)
export function floorLamp(k, x, z, top = 1.65) {
  const P = put(k, x, z, 0), B = 0x222222;
  P(lath([[0, 0], [0.16, 0], [0.165, 0.008], [0.15, 0.02], [0.09, 0.04], [0.03, 0.05], [0, 0.05]], 24), B, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.6 });
  P(new THREE.CylinderGeometry(0.012, 0.014, top - 0.12, 10), 0xc9a24a, METAL, 0, (top - 0.12) / 2 + 0.04, 0, [0, 0, 0], { gloss: 0.85 });
  for (const y of [0.6, 1.1]) P(lath([[0.016, 0], [0.02, 0.01], [0.016, 0.02]], 10), 0xc9a24a, METAL, 0, y, 0, [0, 0, 0], { gloss: 0.85 });
  P(lath([[0.018, 0], [0.024, 0.02], [0.018, 0.05]], 10), 0xc9a24a, METAL, 0, top - 0.12, 0, [0, 0, 0], { gloss: 0.85 });
  const sh = lath([[0.2, 0], [0.13, 0.25]], 32), q = sh.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), f = 1 + 0.03 * Math.cos(a * 16); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); } sh.computeVertexNormals();
  P(sh, 0xf0e4c8, FABRIC, 0, top - 0.125, 0, [0, 0, 0], { gloss: 0.05 }); P(lath([[0.128, 0.25], [0.197, 0]], 32), 0xfff2d8, FABRIC, 0, top - 0.125, 0);
  for (const [r, y] of [[0.205, 0], [0.135, 0.25]]) P(ring(r, 0.005, 32, 4), 0xc9a24a, METAL, 0, top - 0.125 + y, 0, [Math.PI / 2, 0, 0], { gloss: 0.8 });
  for (let i = 0; i < 3; i++) P(new THREE.CylinderGeometry(0.002, 0.002, 0.12, 4).rotateZ(Math.PI / 2).translate(0.07, 0, 0), 0xc9a24a, METAL, 0, top + 0.12, 0, [0, i * 2.09, 0]);
  P(new THREE.CylinderGeometry(0.003, 0.003, 1.0, 5).rotateX(Math.PI / 2), 0x1a1a1a, PAINT, 0.02, 0.004, 0.55);
}
// a glazed pot with a ribbed rim, its soil, and strap leaves arching out of it
export function houseplant(k, x, z, col = 0xd8d0c0, s = 1) {
  const P = put(k, x, z, 0);
  P(lath([[0, 0], [0.1 * s, 0], [0.11 * s, 0.01], [0.15 * s, 0.24 * s], [0.165 * s, 0.26 * s], [0.165 * s, 0.29 * s], [0.155 * s, 0.3 * s], [0.14 * s, 0.27 * s], [0, 0.27 * s]], 24), col, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.8 });
  P(lath([[0, 0], [0.14 * s, 0], [0.13 * s, 0.015], [0, 0.03]], 18), 0x3a2a1c, STONE, 0, 0.26 * s, 0, [0, 0, 0], { gloss: 0.02 });
  for (let i = 0; i < 14; i++) { const a = i * 2.4, tilt = 0.15 + (i % 4) * 0.14, L = (0.45 + (i % 3) * 0.12) * s;
    const g = new THREE.ConeGeometry(0.03 * s, L, 4, 3); g.scale(1, 1, 0.2); const q = g.attributes.position; for (let j = 0; j < q.count; j++) { const t = q.getY(j) / L + 0.5; q.setZ(j, q.getZ(j) + 0.06 * s * t * t); } g.computeVertexNormals();
    g.translate(0, L / 2, 0); g.rotateZ(-tilt); g.rotateY(a); P(g, [0x3f7a2e, 0x4a8a34, 0x356a26, 0x5a9a3a][i % 4], PAINT, 0, 0.28 * s, 0, [0, 0, 0], { gloss: 0.35 }); }
}
// floating shelves with ornaments: books, a vase, a candle, a little frame (on a wall face)
export function shelves(k, axis, c, a, ys, d, L = 1.0) {
  { const ry = faceRy(axis, d), cs = Math.cos(ry), sn = Math.sin(ry), X0 = axis === 'x' ? a : c, Z0 = axis === 'x' ? c : a;      // (at head height, 22cm out: you don't walk into them)
    const q = [[-L / 2, -0.23], [L / 2, 0]].map(([lx, lz]) => [X0 + lx * cs + lz * sn, Z0 - lx * sn + lz * cs]);
    k.blockers.push({ x0: Math.min(q[0][0], q[1][0]), x1: Math.max(q[0][0], q[1][0]), z0: Math.min(q[0][1], q[1][1]), z1: Math.max(q[0][1], q[1][1]), y1: Math.max(...ys) + 0.05 }); }
  for (const y of ys) { const P = onWall(k, axis, c, a, d);
    P(bev(L, 0.032, 0.22, 0.006, 2), 0x6a4428, WOOD, 0, y, -0.11, [0, 0, 0], { gloss: 0.4, grain: X1 });
    let x = -L / 2 + 0.06;
    for (let i = 0; i < 5; i++) { const h = 0.17 + ((i * 37) % 5) * 0.012, t = 0.025 + (i % 3) * 0.006, col = [0x1e5aa8, 0x8a1a1a, 0x2e5a3a, 0xd8c8a8, 0x3a2a4a][i]; P(bev(t, h, 0.15, 0.003), col, LEATHER, x, y + 0.016 + h / 2, -0.1, [0, 0, i === 4 ? -0.2 : 0], { gloss: 0.3 }); P(bev(t - 0.006, h - 0.01, 0.002, 0.001), 0xf4ecd8, PAINT, x, y + 0.016 + h / 2, -0.176); x += t + 0.004; }
    P(lath([[0, 0], [0.04, 0], [0.05, 0.05], [0.04, 0.12], [0.02, 0.16], [0.024, 0.18], [0, 0.18]], 16), y > 1.5 ? 0xffffff : 0x2e7a8a, GLAZE, L / 2 - 0.12, y + 0.016, -0.1, [0, 0, 0], { gloss: 0.85 });
    P(lath([[0, 0], [0.03, 0], [0.03, 0.08], [0, 0.08]], 14), 0xf8f0e0, PAINT, L / 2 - 0.26, y + 0.016, -0.1, [0, 0, 0], { gloss: 0.2 }); P(new THREE.CylinderGeometry(0.0015, 0.0015, 0.012, 4), 0x111111, PAINT, L / 2 - 0.26, y + 0.1, -0.1);
  }
}
// a coat on a hook (a hanging body, collar, sleeves, a hanging loop), hung on the wall face
export function coat(k, axis, c, a, y, d, col) {
  const P = onWall(k, axis, c, a, d), dk = shade(col, 0.8);
  P(lath([[0.0, 0], [0.012, 0.004], [0.012, 0.03], [0.02, 0.04], [0, 0.045]], 10).rotateX(-Math.PI / 2), 0xc9a24a, METAL, 0, y, 0, [0, 0, 0], { gloss: 0.85 });
  const g = bev(0.34, 0.85, 0.12, 0.05, 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = (q.getY(i) + 0.425) / 0.85; q.setX(i, q.getX(i) * (0.55 + 0.45 * Math.min(1, (1 - t) * 1.6 + 0.2))); q.setZ(i, q.getZ(i) * (0.7 + 0.3 * Math.sin(t * Math.PI))); } g.computeVertexNormals();
  P(g, col, FABRIC, 0, y - 0.45, -0.075, [0, 0, 0], { gloss: 0.08 });
  P(cushion(0.2, 0.06, 0.1, 0.03, 0.01), dk, FABRIC, 0, y - 0.05, -0.07, [0.3, 0, 0], { gloss: 0.08 });
  for (const s of [-1, 1]) P(new THREE.CapsuleGeometry(0.035, 0.5, 4, 8), col, FABRIC, s * 0.13, y - 0.38, -0.075, [0, 0, s * 0.12], { gloss: 0.08 });
  for (let i = 0; i < 4; i++) P(lath([[0, 0], [0.008, 0], [0.008, 0.004], [0, 0.005]], 8).rotateX(-Math.PI / 2), 0x111111, PAINT, 0.01, y - 0.25 - i * 0.12, -0.123);
}
// a trainer (sole, rounded upper, heel, laces)
export function shoe(P, lx, y, lz, ry, col) {
  P(bev(0.1, 0.02, 0.27, 0.01, 2), 0xf4f4f4, PAINT, lx, y + 0.01, lz, [0, ry, 0], { gloss: 0.3 });
  const g = cushion(0.09, 0.07, 0.24, 0.035, 0.012); P(g, col, LEATHER, lx, y + 0.055, lz + 0.005, [0, ry, 0], { gloss: 0.35 });
  for (let i = 0; i < 4; i++) P(bev(0.05, 0.004, 0.006, 0.002), 0xffffff, FABRIC, lx - Math.sin(ry) * (-0.04 + i * 0.025), y + 0.092, lz - Math.cos(ry) * (-0.04 + i * 0.025), [0, ry, 0]);
}
// a TV remote (rounded, a grid of buttons, a red power button) lying flat, along local z
export function remote(k, x, y, z, ry, col = 0x111111) {
  const P = put(k, x, z, ry, y);
  P(bev(0.048, 0.018, 0.16, 0.008, 2), col, PAINT, 0, 0.009, 0, [0, 0, 0], { gloss: 0.5 });
  P(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), 0xc62828, PAINT, 0.012, 0.019, -0.06);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) P(bev(0.009, 0.003, 0.007, 0.002), 0x3a3a3a, PAINT, -0.012 + c * 0.012, 0.0185, -0.03 + r * 0.014);
  P(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 14), 0x2a2a2a, PAINT, 0, 0.019, 0.06);
}
// a mug with a handle, a drop of tea in it
export function mug(k, x, y, z, ry, col = 0xd32f2f) {
  const P = put(k, x, z, ry, y);
  P(lath([[0, 0], [0.036, 0], [0.04, 0.006], [0.042, 0.09], [0.038, 0.09], [0.036, 0.008], [0, 0.008]], 18), col, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  P(new THREE.CylinderGeometry(0.037, 0.037, 0.002, 16), 0x6a3a1a, GLAZE, 0, 0.065, 0, [0, 0, 0], { gloss: 0.9 });
  P(ring(0.025, 0.006, 12, 6, Math.PI), col, GLAZE, 0.04, 0.045, 0, [0, 0, -Math.PI / 2], { gloss: 0.85 });
}
// a doormat: coir with a rubber border
export function doormat(k, x, z, w, d, ry = 0, col = 0x8a6a42) {
  const P = put(k, x, z, ry);
  P(bev(w, 0.014, d, 0.006, 2), 0x2a2a2a, PAINT, 0, 0.007, 0, [0, 0, 0], { gloss: 0.2 }); P(bev(w - 0.06, 0.004, d - 0.06, 0.002), col, FABRIC, 0, 0.016, 0, [0, 0, 0], { gloss: 0.03 });
}
// a two-tier shoe rack (along local x), trainers on it
export function shoeRack(k, x, z, ry, L = 0.9) {
  const P = put(k, x, z, ry), O = 0x6a4428;
  for (const s of [-1, 1]) P(bev(0.025, 0.36, 0.3, 0.006), O, WOOD, s * (L / 2 - 0.0125), 0.18, 0, [0, 0, 0], { gloss: 0.4, grain: UP });
  P(bev(L, 0.022, 0.3, 0.008, 2), O, WOOD, 0, 0.349, 0, [0, 0, 0], { gloss: 0.4, grain: X1 });
  for (const y of [0.05, 0.19]) for (let i = 0; i < 5; i++) P(new THREE.CylinderGeometry(0.009, 0.009, L - 0.05, 8).rotateZ(Math.PI / 2), O, WOOD, 0, y, -0.12 + i * 0.06, [0, 0, 0], { gloss: 0.4 });
  const cols = [0xffffff, 0x111111, 0xf5f5f5, 0x1e5aa8];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) shoe(P, -L / 2 + 0.12 + i * 0.2 + s * 0.05, i % 2 ? 0.2 : 0.06, 0, 0.05 * s, cols[i]);
  const c = Math.cos(ry), sn = Math.sin(ry), hx = Math.abs(c) * L / 2 + Math.abs(sn) * 0.15, hz = Math.abs(sn) * L / 2 + Math.abs(c) * 0.15;
  k.blockers.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y1: 0.36 }); k.colliders.push({ min: V3(x - hx, 0.34, z - hz), max: V3(x + hx, 0.36, z + hz) });
}
// a mirror on a wall face: a moulded gilt frame and a bevelled glass that catches the light
export function mirror(k, axis, c, a, y, w, h, d, col = 0xc8a050) {
  frame(k, axis, c, a, y, w, h, d, col, 0x7a8a94);
  const P = onWall(k, axis, c, a, d);
  P(bev(w - 0.01, h - 0.01, 0.006, 0.004, 2), 0xb8d0dc, GLAZE, 0, y, -0.01, [0, 0, 0], { gloss: 0.98 });
  P(bev(w * 0.5, h * 0.03, 0.002, 0.001), 0xe8f4fa, GLAZE, -w * 0.1, y + h * 0.3, -0.0135, [0, 0, -0.6], { gloss: 1 });     // a streak of light across it
}
// a hanging sign with a word on it: a rounded plank on a twine loop from a nail (the word is a label, added by the caller)
export function plank(k, axis, c, a, y, w, h, d, col = 0xf4ece0) {
  const P = onWall(k, axis, c, a, d);
  P(bev(w, h, 0.02, 0.008, 2), col, WOOD, 0, y, -0.012, [0, 0, 0], { gloss: 0.3, grain: X1 });
  P(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 6).rotateX(Math.PI / 2), 0x8a8a8a, METAL, 0, y + h / 2 + 0.09, -0.01, [0, 0, 0], { gloss: 0.8 });   // the nail
  for (const s of [-1, 1]) P(rodG([s * w * 0.35, y + h / 2 - 0.005, -0.012], [0, y + h / 2 + 0.09, -0.012], 0.002, 4), 0xb8a070, FABRIC, 0, 0, 0);       // twine
}
// a key rack: a routed board, brass hooks, keys on rings (a fob or two)
export function keyRack(k, axis, c, a, y, d) {
  const P = onWall(k, axis, c, a, d);
  P(bev(0.32, 0.08, 0.02, 0.008, 2), 0x6a4428, WOOD, 0, y, -0.01, [0, 0, 0], { gloss: 0.4, grain: X1 });
  P(bev(0.28, 0.05, 0.004, 0.003), 0x5a3a20, WOOD, 0, y, -0.021, [0, 0, 0], { gloss: 0.4, grain: X1 });
  for (let i = 0; i < 4; i++) { const hx = -0.105 + i * 0.07;
    P(ring(0.012, 0.0025, 10, 4, Math.PI), 0xc9a24a, METAL, hx, y - 0.02, -0.03, [0, Math.PI / 2, Math.PI], { gloss: 0.85 });                // the hook
    P(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 8).rotateX(Math.PI / 2), 0xc9a24a, METAL, hx, y - 0.02, -0.024, [0, 0, 0], { gloss: 0.85 });
    if (i === 2) continue;
    P(ring(0.012, 0.0015, 12, 4), 0xb0b4b8, METAL, hx, y - 0.044, -0.04, [0, 0, 0], { gloss: 0.9 });                                            // key ring
    P(bev(0.012, 0.05, 0.003, 0.0015), [0xc9a24a, 0x9aa0a8, 0xc9a24a, 0x9aa0a8][i], METAL, hx - 0.004, y - 0.08, -0.04, [0, 0, 0.12], { gloss: 0.85 });   // key
    P(bev(0.022, 0.026, 0.006, 0.006, 2), [0xc62828, 0x1a1a1a, 0, 0x1e4ea8][i], PAINT, hx + 0.012, y - 0.07, -0.043, [0, 0, -0.15], { gloss: 0.5 }); }   // fob
}
// the stair banister: a moulded handrail up into the ceiling, turned spindles off every tread, a panelled newel post
// with a ball finial at the foot
export function banister(k, { bx, za, zc, rail, stepTop, ceil, col, spCol }) {
  const y1 = rail(za), y2 = ceil + 0.02, dz = za - zc, dy = y2 - y1, L = Math.hypot(dz, dy), ang = Math.atan2(dy, dz);
  const P = put(k, bx, 0, 0), up = [0, Math.cos(ang), Math.sin(ang)], mz = (za + zc) / 2, my = (y1 + y2) / 2;
  P(bev(0.07, 0.045, L, 0.012, 2), col, WOOD, 0, my, mz, [ang, 0, 0], { gloss: 0.5, grain: Z1 });                                           // the handrail
  P(new THREE.CylinderGeometry(0.032, 0.032, L, 14).rotateX(Math.PI / 2).scale(1, 0.7, 1), col, WOOD, 0, my + up[1] * 0.024, mz + up[2] * 0.024, [ang, 0, 0], { gloss: 0.5 });   // its rounded top
  P(bev(0.04, 0.02, L, 0.004), shade(col, 0.9), WOOD, 0, my - up[1] * 0.03, mz - up[2] * 0.03, [ang, 0, 0], { gloss: 0.5 });                 // the groove strip under it
  for (let z = 10.8 - 0.085; z > zc; z -= 0.17) {
    const yb = stepTop(z) - 0.01, yt = Math.min(rail(z) - 0.04, ceil); if (yt - yb < 0.2) continue;
    const H = yt - yb - 0.12, sp = turned([[0.011, 0], [0.015, 0.012], [0.01, 0.03], [0.0115, H * 0.25], [0.015, H * 0.5], [0.0115, H * 0.62], [0.009, H * 0.8], [0.012, H * 0.95], [0.015, H]], 10);
    P(bev(0.03, 0.07, 0.03, 0.004), spCol, PAINT, 0, yb + 0.035, z, [0, 0, 0], { gloss: 0.4 }); P(sp, spCol, PAINT, 0, yb + 0.07, z, [0, 0, 0], { gloss: 0.4 });
    P(bev(0.03, 0.05, 0.03, 0.004), spCol, PAINT, 0, yt - 0.025, z, [0, 0, 0], { gloss: 0.4 });
  }
  // the newel post
  P(bev(0.13, 0.14, 0.13, 0.01), col, WOOD, 0, 0.07, za, [0, 0, 0], { gloss: 0.5, grain: UP });
  P(bev(0.1, 0.96, 0.1, 0.008), col, WOOD, 0, 0.62, za, [0, 0, 0], { gloss: 0.5, grain: UP });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; P(bev(0.064, 0.6, 0.006, 0.003), shade(col, 0.85), WOOD, Math.sin(a) * 0.05, 0.6, za + Math.cos(a) * 0.05, [0, a, 0], { gloss: 0.5, grain: UP }); }
  P(bev(0.14, 0.04, 0.14, 0.01), col, WOOD, 0, 1.12, za, [0, 0, 0], { gloss: 0.5 }); P(bev(0.12, 0.025, 0.12, 0.008), col, WOOD, 0, 1.095, za, [0, 0, 0], { gloss: 0.5 });
  P(turned([[0.035, 0], [0.025, 0.015], [0.02, 0.025], [0.04, 0.05], [0.048, 0.08], [0.04, 0.11], [0.02, 0.13], [0, 0.135]], 16), col, WOOD, 0, 1.14, za, [0, 0, 0], { gloss: 0.55 });
  k.blockers.push({ x0: bx - 0.07, x1: bx + 0.07, z0: za - 0.07, z1: za + 0.07, y1: 1.28 });
}

// ---------------------------------------------------------------------------------------------------- the patio
// a black plastic garden armchair, moulded in one piece: a dished seat with a rolled waterfall front and a raised lip,
// a back bowed to fit you (a curved top rail and four curved slats between two uprights), arms that sweep forward off
// the uprights and roll down into the front legs, splayed legs with scuffed feet; the plastic gone a touch grey and
// chalky where the sun gets it (the arm tops, the top rail), dusty low down
export function plasticChair(k, x, z, ry, col = 0x5c6068, timber = 0x5e5148) {      // (a powder-coated metal frame with slats of old grey wood: all black, it was a hole in the picture whatever the light)
  const P = put(k, x, z, ry), o = { gloss: 0.45 }, FADE = timber, DUST = 0x34322e;
  const Q = (g, c = col, oo = o) => P(g, c, c === timber ? WOOD : PAINT, 0, 0, 0, [0, 0, 0], c === timber ? { ...oo, grain: V3(1, 0, 0) } : oo);
  const tube = (pts, r, c = col) => Q(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), pts.length * 6, r, 8, false), c);
  const bent = (w, h, d, bow, seg = 12) => { const g = bev(w, h, d, Math.min(h, d) * 0.45, 2), q = g.attributes.position;      // (a bar bowed round toward +z)
    for (let i = 0; i < q.count; i++) { const u = q.getX(i) / (w / 2); q.setZ(i, q.getZ(i) + bow * (1 - u * u)); } g.computeVertexNormals(); return g; };
  // the seat: dished, its lip standing up round the sides and back, the rolled waterfall at the front
  const seat = new THREE.BoxGeometry(0.47, 0.026, 0.43, 14, 1, 12), q = seat.attributes.position;
  for (let i = 0; i < q.count; i++) { const u = q.getX(i) / 0.235, v = q.getZ(i) / 0.215, e = Math.max(Math.abs(u), v > 0 ? v : 0);
    q.setY(i, q.getY(i) - 0.014 * (1 - u * u) * (1 - v * v) + 0.012 * Math.max(0, (e - 0.88) / 0.12)); }
  seat.computeVertexNormals(); seat.translate(0, 0.42, 0.005); Q(seat, timber, { gloss: 0.35 });
  Q(new THREE.CylinderGeometry(0.019, 0.019, 0.47, 12).rotateZ(Math.PI / 2).translate(0, 0.418, -0.212));
  Q(new THREE.CylinderGeometry(0.012, 0.012, 0.43, 8).rotateZ(Math.PI / 2).translate(0, 0.395, -0.205));      // (the stiffening rib under it)
  for (const sx of [-1, 1]) Q(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 8).rotateX(Math.PI / 2).translate(sx * 0.2, 0.398, 0.0));
  // legs: splayed, oval, with a scuffed foot each
  for (const sx of [-1, 1]) {
    tube([[sx * 0.215, 0.43, -0.2], [sx * 0.23, 0.22, -0.225], [sx * 0.245, 0.012, -0.245]], 0.019);
    tube([[sx * 0.205, 0.43, 0.19], [sx * 0.22, 0.22, 0.22], [sx * 0.238, 0.012, 0.255]], 0.019);
    for (const [fx, fz] of [[sx * 0.245, -0.245], [sx * 0.238, 0.255]]) Q(new THREE.CylinderGeometry(0.02, 0.022, 0.014, 10).translate(fx, 0.007, fz), DUST, { gloss: 0.2 });
    // the back's uprights, leaning back
    tube([[sx * 0.205, 0.42, 0.2], [sx * 0.212, 0.66, 0.235], [sx * 0.218, 0.9, 0.275]], 0.017);
    // the arm: off the upright, forward, and rolled down into the front leg
    tube([[sx * 0.21, 0.6, 0.23], [sx * 0.238, 0.625, 0.12], [sx * 0.245, 0.63, -0.08], [sx * 0.243, 0.6, -0.2], [sx * 0.232, 0.5, -0.215], [sx * 0.222, 0.43, -0.205]], 0.016);
    Q(bev(0.052, 0.016, 0.3, 0.007, 2).translate(sx * 0.243, 0.643, -0.025), FADE, { gloss: 0.3 });      // (the arm rest: flat on top, gone chalky in the sun)
  }
  // the back: a curved top rail and four curved slats, leaning with the uprights
  const lean = -0.15, at = (y) => 0.2 + (y - 0.42) * 0.157;
  Q(bent(0.46, 0.075, 0.026, 0.035).rotateX(lean).translate(0, 0.905, at(0.905) + 0.005), FADE, { gloss: 0.3 });
  for (let i = 0; i < 4; i++) { const y = 0.52 + i * 0.088; Q(bent(0.4, 0.04, 0.016, 0.03).rotateX(lean).translate(0, y, at(y) + 0.004)); }
  k.blockers.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y1: 0.9 });
}
// a traffic cone: a square foot with a lip, the tapered cone, two reflective bands
export function trafficCone(k, x, z) {
  const P = put(k, x, z, 0);
  P(bev(0.34, 0.03, 0.34, 0.03, 2), 0x111111, PAINT, 0, 0.015, 0, [0, 0, 0], { gloss: 0.3 });
  P(turned([[0.16, 0], [0.15, 0.02], [0.13, 0.03], [0.02, 0.52], [0.0, 0.52]], 20), 0xff5a1a, PAINT, 0, 0.03, 0, [0, 0, 0], { gloss: 0.55 });
  for (const [y, h] of [[0.2, 0.06], [0.33, 0.05]]) { const r0 = 0.13 - (y - 0.03) * 0.22 + 0.002, r1 = 0.13 - (y + h - 0.03) * 0.22 + 0.002;
    P(turned([[r0, 0], [r1, h]], 20), 0xf4f4f4, PAINT, 0, y, 0, [0, 0, 0], { gloss: 0.8 }); }
}
// a plastic bucket: a tapered tub with a rolled rim and a stacking ring, a wire handle in two lugs
export function bucket(k, x, z, col, y = 0) {
  const P = put(k, x, z, 0, y);
  P(turned([[0.0, 0.005], [0.115, 0.005], [0.12, 0], [0.125, 0.012], [0.15, 0.29], [0.157, 0.3], [0.155, 0.31], [0.145, 0.305], [0.112, 0.02], [0, 0.02]], 20), col, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
  P(ring(0.135, 0.006, 20, 4), shade(col, 0.85), PAINT, 0, 0.15, 0, [Math.PI / 2, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) P(bev(0.02, 0.04, 0.03, 0.006), shade(col, 0.9), PAINT, s * 0.155, 0.28, 0, [0, 0, 0], { gloss: 0.5 });
  P(ring(0.16, 0.0035, 16, 4, Math.PI), 0x888888, METAL, 0, 0.29, 0, [0, Math.PI / 2, 0], { gloss: 0.7 });
}
// a cool box: a rounded tub with grips moulded in the ends, a white lid with a raised panel, hinges, a latch, a drain bung
export function coolBox(k, x, z, ry = 0, col = 0x1e5aa8) {
  const P = put(k, x, z, ry), W = 0.7, D = 0.5;
  P(bev(W, 0.42, D, 0.04, 3), col, PAINT, 0, 0.21, 0, [0, 0, 0], { gloss: 0.5 });
  P(bev(W + 0.02, 0.06, D + 0.02, 0.03, 3), 0xf4f4f4, PAINT, 0, 0.45, 0, [0, 0, 0], { gloss: 0.5 });
  P(bev(W - 0.16, 0.012, D - 0.14, 0.02, 2), 0xe8e8e8, PAINT, 0, 0.484, 0, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) { P(bev(0.02, 0.05, 0.2, 0.01), shade(col, 0.75), PAINT, s * (W / 2 + 0.002), 0.33, 0, [0, 0, 0], { gloss: 0.4 });   // grips
    P(bev(0.08, 0.03, 0.02, 0.006), 0xd8d8d8, PAINT, s * 0.2, 0.43, D / 2 + 0.008, [0, 0, 0], { gloss: 0.5 }); }                       // hinges
  P(bev(0.1, 0.07, 0.02, 0.008), 0xf4f4f4, PAINT, 0, 0.42, -D / 2 - 0.008, [0, 0, 0], { gloss: 0.5 });                                  // the latch
  P(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10).rotateX(Math.PI / 2), 0xf4f4f4, PAINT, W * 0.35, 0.04, -D / 2 - 0.004, [0, 0, 0], { gloss: 0.5 });   // drain bung
  P(bev(W - 0.04, 0.02, D - 0.04, 0.008), shade(col, 0.6), PAINT, 0, 0.01, 0, [0, 0, 0], { gloss: 0.3 });                                // the feet rail
}
// a wooden pallet leant against a wall: top boards, three stringers, bottom boards, nails (along local z; leaning by tilt)
export function pallet(k, x, z, tilt, L = 1.0, W = 1.0) {
  const P = put(k, x, z, 0), Wd = 0xa8865a, Dk = 0x9a7a4a, c = Math.cos(tilt), s = Math.sin(tilt);
  const at = (u, v) => [u * c - v * s, u * s + v * c];      // (u along the face, up; v out of it) -> (x, y) in the lean
  for (let j = 0; j < 5; j++) { const lz = -L / 2 + 0.1 + j * (L - 0.2) / 4, [px, py] = at(W / 2, 0);
    P(bev(0.022, W, 0.1, 0.004), Wd, WOOD, px, py, lz, [0, 0, tilt - Math.PI / 2], { gloss: 0.15, grain: UP });
    for (const t of [0.12, 0.5, 0.88]) { const [nx, ny] = at(t * W, -0.012); P(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 6).rotateZ(Math.PI / 2), 0x5a5a5a, METAL, nx, ny, lz + 0.03, [0, 0, tilt - Math.PI / 2]); } }
  for (const t of [0.08, 0.5, 0.92]) { const [px, py] = at(t * W, 0.05); P(bev(0.1, 0.08, L, 0.006), Dk, WOOD, px, py, 0, [0, 0, tilt - Math.PI / 2], { gloss: 0.15, grain: Z1 }); }
  for (const lz of [-L / 2 + 0.06, 0, L / 2 - 0.06]) { const [px, py] = at(W / 2, 0.111); P(bev(0.022, W, 0.1, 0.004), Dk, WOOD, px, py, lz, [0, 0, tilt - Math.PI / 2], { gloss: 0.15, grain: UP }); }
}
// the barbecue's finer parts: steel bands round the barrel, the firebox's lid, damper and spring handle, a chimney
// cap, proper wheels on an axle, leg braces, a thermometer, tools hung off the shelf
export function bbqDetails(k, bx, bz, r, L, cy) {
  const P = put(k, bx, bz, 0), BK = 0x1a1a1a, o = { gloss: 0.35 };
  for (const s of [-1, 1]) P(ring(r + 0.004, 0.008, 22, 4, Math.PI), 0x2a2a2a, METAL, s * (L / 2 - 0.01), cy, 0, [0, Math.PI / 2, Math.PI], o);   // bands
  const fx = -L / 2 - 0.18;
  P(turned([[0, 0], [0.118, 0], [0.118, 0.012], [0.08, 0.03], [0.02, 0.04], [0, 0.04]], 16), BK, METAL, fx, cy + 0.11, 0, [0, 0, 0], o);    // firebox lid
  P(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 8), BK, METAL, fx, cy + 0.165, 0, [0, 0, 0], o);
  for (let i = 0; i < 8; i++) P(ring(0.011, 0.003, 8, 4), 0xb0b4b8, METAL, fx, cy + 0.19 + i * 0.008, 0, [Math.PI / 2, 0, 0], { gloss: 0.8 });     // the spring handle
  P(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 16).rotateX(Math.PI / 2), 0x2a2a2a, METAL, fx, cy - 0.12, -0.112, [0, 0, 0], o);            // damper
  for (let i = 0; i < 3; i++) P(bev(0.012, 0.03, 0.004, 0.002), 0x0a0a0a, PAINT, fx - 0.025 + i * 0.025, cy - 0.12, -0.116);
  P(new THREE.ConeGeometry(0.09, 0.05, 14), BK, METAL, L / 2 - 0.08, cy + 0.73, -0.1, [0, 0, 0], o);                                               // chimney cap
  for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 4), BK, METAL, L / 2 - 0.08 + s * 0.04, cy + 0.69, -0.1);
  P(turned([[0, 0], [0.03, 0], [0.032, 0.006], [0, 0.008]], 16).rotateX(-Math.PI / 2), 0xe8e8e0, GLAZE, 0.1, cy - 0.12, -0.25, [0, 0, 0], { gloss: 0.9 });   // thermometer
  P(bev(0.002, 0.022, 0.001, 0.0005), 0xc62828, PAINT, 0.1, cy - 0.12, -0.2585, [0, 0, 0.7]);
  for (const s of [-1, 1]) { P(ring(0.075, 0.022, 14, 6), 0x111111, PAINT, -0.45, 0.08, s * 0.2, [0, 0, 0], { gloss: 0.3 });                          // tyres
    P(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12).rotateX(Math.PI / 2), 0x8a8e94, METAL, -0.45, 0.08, s * 0.2, [0, 0, 0], { gloss: 0.7 }); }   // hubs
  P(new THREE.CylinderGeometry(0.01, 0.01, 0.46, 8).rotateX(Math.PI / 2), 0x5a5a5a, METAL, -0.45, 0.08, 0, [0, 0, 0], o);                           // axle
  for (const s of [-1, 1]) P(bev(0.84, 0.02, 0.02, 0.004), BK, METAL, 0, 0.4, s * 0.18, [0, 0, 0], o);                                              // leg braces
  const sx = L / 2 + 0.175;
  P(new THREE.CylinderGeometry(0.004, 0.004, 0.33, 6).rotateZ(Math.PI / 2), 0x9a9ea4, METAL, sx, cy - 0.1, -0.215, [0, 0, 0], { gloss: 0.8 });     // a tool rail
  for (const [dx, kind] of [[-0.1, 0], [0.02, 1], [0.11, 2]]) {                                                                                       // tongs, spatula, brush
    P(bev(0.012, 0.26, 0.006, 0.002), 0x9a9ea4, METAL, sx + dx, cy - 0.24, -0.222, [0, 0, 0], { gloss: 0.85 });
    P(bev(0.02, 0.08, 0.012, 0.005), 0x3a2414, WOOD, sx + dx, cy - 0.14, -0.222, [0, 0, 0], { gloss: 0.4 });
    if (kind === 1) P(bev(0.06, 0.07, 0.003, 0.004), 0x9a9ea4, METAL, sx + dx, cy - 0.4, -0.222, [0, 0, 0], { gloss: 0.85 });
    if (kind === 2) P(bev(0.03, 0.05, 0.02, 0.006), 0xc8a050, FABRIC, sx + dx, cy - 0.39, -0.226, [0, 0, 0], { gloss: 0.1 });
    if (kind === 0) P(bev(0.012, 0.2, 0.006, 0.002), 0x9a9ea4, METAL, sx + dx + 0.016, cy - 0.27, -0.222, [0, 0, 0.08], { gloss: 0.85 }); }
}
// a wall lantern: a back plate, a curled arm, four glass panes in a black frame under a pyramid cap and finial
export function wallLantern(k, x, y, z, ry = 0) {
  const P = put(k, x, z, ry, y), BK = 0x1a1a1a, o = { gloss: 0.5 };
  P(bev(0.08, 0.16, 0.02, 0.006), BK, METAL, 0, 0, -0.01, [0, 0, 0], o);
  P(ring(0.05, 0.008, 10, 4, Math.PI), BK, METAL, 0, 0.02, -0.07, [0, Math.PI / 2, 0], o);
  P(bev(0.016, 0.016, 0.1, 0.004), BK, METAL, 0, 0.07, -0.06, [0, 0, 0], o);
  const ly = -0.02, lz = -0.12;
  for (const a of [-1, 1]) for (const b of [-1, 1]) P(bev(0.012, 0.2, 0.012, 0.003), BK, METAL, a * 0.06, ly, lz + b * 0.06, [0, 0, 0], o);
  for (const yy of [ly - 0.1, ly + 0.1]) P(bev(0.14, 0.014, 0.14, 0.004), BK, METAL, 0, yy, lz, [0, 0, 0], o);
  P(bev(0.11, 0.18, 0.11, 0.004), 0xfff0c0, GLAZE, 0, ly, lz, [0, 0, 0], { gloss: 0.95 });
  P(new THREE.ConeGeometry(0.11, 0.07, 4).rotateY(Math.PI / 4), BK, METAL, 0, ly + 0.142, lz, [0, 0, 0], o);
  P(turned([[0.012, 0], [0.006, 0.02], [0.012, 0.03], [0, 0.05]], 8), BK, METAL, 0, ly + 0.175, lz, [0, 0, 0], o);
}
// a hose reel on a wall bracket: the drum and its coils across the wall, a crank, the hose hanging down to a spray gun
export function wallReel(k, x, y, z, ry = 0) {
  const P = put(k, x, z, ry, y), G = 0x2e7d32, DG = 0x1b5e20;
  P(bev(0.26, 0.3, 0.02, 0.01, 2), DG, PAINT, 0, 0, -0.01, [0, 0, 0], { gloss: 0.4 });
  for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.2, 0.2, 0.016, 24).rotateX(Math.PI / 2), G, PAINT, 0, 0, s * 0.07 - 0.1, [0, 0, 0], { gloss: 0.45 });
  P(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 14).rotateX(Math.PI / 2), DG, PAINT, 0, 0, -0.1, [0, 0, 0], { gloss: 0.45 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P(ring(0.085 + j * 0.022, 0.011, 22, 6), 0x3a8a3a, PAINT, 0, 0, -0.145 + i * 0.03, [0, 0, 0], { gloss: 0.5 });
  P(bev(0.012, 0.1, 0.012, 0.004), DG, PAINT, 0.05, 0.0, -0.19, [0, 0, 0]); P(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8).rotateX(Math.PI / 2), 0xf0c000, PAINT, 0.05, -0.05, -0.22, [0, 0, 0], { gloss: 0.5 });
  k.parts.push(sp(rodG([x + 0.15, y - 0.08, z - 0.1], [x + 0.2, 0.25, z - 0.12], 0.011, 6), 0x3a8a3a, PAINT));
  k.parts.push(sp(rodG([x + 0.2, 0.25, z - 0.12], [x + 0.26, 0.06, z - 0.2], 0.011, 6), 0x3a8a3a, PAINT));
  P(bev(0.04, 0.14, 0.035, 0.01, 2), 0xf0c000, PAINT, 0.27, 0.05 - y, -0.22, [1.3, 0, 0], { gloss: 0.5 });
}
// a close-boarded side gate (garden side toward local -z): boards with gaps, two ledges and a brace, T-hinges, a ring
// latch and a thumb latch; (x, z) = its middle at the bottom; w wide, h tall
export function sideGate(k, x, z, w, h, ry = 0, col = 0x7a4e2a, ledge = 0x5a3a20) {
  const P = put(k, x, z, ry), n = Math.round(w / 0.1), bw = w / n, o = { gloss: 0.2 };
  for (let i = 0; i < n; i++) P(bev(bw - 0.006, h - (i % 3) * 0.004, 0.022, 0.004), shade(col, 0.94 + (i % 4) * 0.03), WOOD, -w / 2 + bw * (i + 0.5), (h - (i % 3) * 0.004) / 2, 0, [0, 0, 0], { ...o, grain: UP });
  for (const y of [0.4, 1.5]) P(bev(w - 0.1, 0.1, 0.025, 0.006), ledge, WOOD, 0, y, -0.024, [0, 0, 0], { ...o, grain: X1 });
  const dx = w - 0.3, dy = 1.0, Lb = Math.hypot(dx, dy); P(bev(Lb, 0.09, 0.022, 0.006), ledge, WOOD, 0, 0.95, -0.023, [0, 0, Math.atan2(dy, dx)], { ...o, grain: X1 });   // the brace
  for (const y of [0.4, 1.5]) { P(bev(0.42, 0.03, 0.006, 0.002), 0x1a1a1a, METAL, w / 2 - 0.21, y, -0.04, [0, 0, 0], { gloss: 0.4 }); P(bev(0.03, 0.12, 0.006, 0.002), 0x1a1a1a, METAL, w / 2 + 0.01, y, -0.04, [0, 0, 0], { gloss: 0.4 });
    for (let i = 0; i < 3; i++) P(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 6).rotateX(Math.PI / 2), 0x2a2a2a, METAL, w / 2 - 0.08 - i * 0.12, y, -0.044); }   // T-hinges and screws
  P(ring(0.035, 0.005, 14, 6), 0x1a1a1a, METAL, -w / 2 + 0.15, 1.0 - 0.03, -0.026, [0, 0, 0], { gloss: 0.5 }); P(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 10).rotateX(Math.PI / 2), 0x1a1a1a, METAL, -w / 2 + 0.15, 1.0, -0.017, [0, 0, 0], { gloss: 0.5 });
  P(bev(0.18, 0.025, 0.012, 0.004), 0x1a1a1a, METAL, -w / 2 + 0.12, 1.12, -0.017, [0, 0, 0], { gloss: 0.5 }); P(bev(0.03, 0.06, 0.03, 0.004), 0x1a1a1a, METAL, -w / 2 + 0.03, 1.12, -0.025, [0, 0, 0], { gloss: 0.5 });
}
// a little cast-iron bistro table: a turned top with a rolled edge, a ringed pedestal, three scrolled feet
export function bistroTable(k, x, z, col = 0x1c1c1c) {
  const P = put(k, x, z, 0), o = { gloss: 0.35 };
  P(turned([[0, 0.7], [0.27, 0.7], [0.3, 0.705], [0.312, 0.716], [0.306, 0.728], [0.29, 0.73], [0, 0.73]], 32), col, METAL, 0, 0, 0, [0, 0, 0], o);
  P(turned([[0.04, 0.035], [0.03, 0.09], [0.022, 0.12], [0.02, 0.3], [0.03, 0.32], [0.02, 0.34], [0.018, 0.6], [0.03, 0.64], [0.06, 0.68], [0.08, 0.7]], 12), col, METAL, 0, 0, 0, [0, 0, 0], o);
  for (let i = 0; i < 3; i++) { const a = i * 2.094;
    P(bev(0.025, 0.02, 0.3, 0.006), col, METAL, Math.sin(a) * 0.15, 0.03, Math.cos(a) * 0.15, [0, a, 0], o);
    P(ring(0.035, 0.007, 12, 4, Math.PI * 1.4), col, METAL, Math.sin(a) * 0.29, 0.045, Math.cos(a) * 0.29, [0, a + Math.PI / 2, 0], o);       // the scroll at each foot
    P(ring(0.06, 0.006, 12, 4, Math.PI * 0.9), col, METAL, Math.sin(a) * 0.08, 0.6, Math.cos(a) * 0.08, [0, a + Math.PI / 2, 0], o); }  // brackets under the top
  k.blockers.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y1: 0.73 });
}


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
  P(bev(0.38, 0.03, 0.46, 0.02, 2).rotateX(-1.4), wood, WOOD, 0, 0.666, 0.24, [0, 0, 0], { gloss: 0.45, grain: UP });                                   // the lid, up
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
// a daisy: a star of petals (white, or lilac at the tips) slightly cupped round a domed yellow eye, on a short stem,
// over a little rosette of leaves flat to the lawn
export function daisy(k, x, z, col = 0xffffff, s = 1, y = 0) {
  const P = put(k, x, z, (x * 13.7 + z * 7.1) % 6.28, y), h = (0.018 + ((x * 31.3 + z * 17.9) % 1 + 1) % 1 * 0.025) * s;
  const st = new THREE.CircleGeometry(0.017 * s, 24), q = st.attributes.position;
  for (let i = 1; i < q.count; i++) { const f = (i % 2) ? 1 : 0.42; q.setXY(i, q.getX(i) * f, q.getY(i) * f); }
  st.rotateX(-Math.PI / 2); for (let i = 1; i < q.count; i++) q.setY(i, Math.hypot(q.getX(i), q.getZ(i)) * 0.18);
  st.computeVertexNormals();
  P(st, col, PLAIN, 0, h, 0, [0.15, 0, 0.1], { gloss: 0.15 });
  P(new THREE.SphereGeometry(0.0055 * s, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1), 0xf2c418, PLAIN, 0, h + 0.001, 0, [0.15, 0, 0.1], { gloss: 0.2 });
  P(new THREE.CylinderGeometry(0.0012 * s, 0.0016 * s, h, 4).translate(0, h / 2, 0), 0x4a8a2e, PLAIN, 0, 0, 0, [0.1, 0, 0.06]);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4, g = new THREE.CircleGeometry(0.009 * s, 7).scale(1.9, 0.8, 1); g.rotateX(-Math.PI / 2); g.translate(0.014 * s, 0, 0); g.rotateY(a);
    P(g, i % 2 ? 0x4e8e30 : 0x3e7a26, PLAIN, 0, 0.004, 0, [0, 0, 0], { gloss: 0.2 }); }
}
// a clump of clover: trefoils (three round leaflets with the pale chevron, on thin stalks) at a few heights, and now and
// then a white-pink flower head
export function clover(k, x, z, s = 1, y = 0, seed = 0) {
  const P = put(k, x, z, seed, y); let sd = Math.floor(seed * 1000) % 2147483646 + 1; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const n = 4 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * 0.05 * s, lx = Math.cos(a) * d, lz = Math.sin(a) * d, h = (0.012 + r() * 0.03) * s, c = [0x3e8a2c, 0x4a9634, 0x377a26][i % 3];
    P(new THREE.CylinderGeometry(0.0009 * s, 0.0012 * s, h, 3).translate(0, h / 2, 0), 0x5a8a3a, PLAIN, lx, 0, lz, [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5]);
    for (let j = 0; j < 3; j++) { const b = r() * 0.4 + j * 2.094, g = new THREE.CircleGeometry(0.0075 * s, 8).scale(1, 0.85, 1); g.rotateX(-Math.PI / 2 + 0.15); g.translate(0.0072 * s, 0, 0); g.rotateY(b);
      P(g, c, PLAIN, lx, h, lz, [0, 0, 0], { gloss: 0.25 });
      const ch = new THREE.CircleGeometry(0.0028 * s, 5).scale(1.4, 0.5, 1); ch.rotateX(-Math.PI / 2); ch.translate(0.0068 * s, 0.0006, 0); ch.rotateY(b); P(ch, 0x9acb7a, PLAIN, lx, h, lz); }
  }
  if (r() < 0.3) { const h = 0.05 * s; P(new THREE.CylinderGeometry(0.001, 0.0012, h, 3).translate(0, h / 2, 0), 0x5a8a3a, PLAIN, 0.02, 0, 0);
    P(new THREE.SphereGeometry(0.008 * s, 7, 5), 0xf0e4ea, FABRIC, 0.02, h + 0.006, 0, [0, 0, 0], { gloss: 0.1 }); P(new THREE.SphereGeometry(0.006 * s, 6, 3, 0, 6.29, Math.PI / 2, Math.PI / 2), 0xd8a8b8, FABRIC, 0.02, h + 0.005, 0); }
}
// a clump of longer grass: tapered blades fanning out from a tight base, bent over at the tips
export function grassClump(k, x, z, h = 0.14, y = 0, seed = 0, cols = [0x4a8a2e, 0x5a9a36, 0x6aa040, 0x3e7a26]) {
  const P = put(k, x, z, seed, y); let sd = Math.floor(seed * 1000) % 2147483646 + 1; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) { const L = h * (0.6 + r() * 0.6), g = new THREE.ConeGeometry(0.004, L, 3).translate(0, L / 2, 0).scale(1.8, 1, 0.35);
    const pos = g.attributes.position; for (let v = 0; v < pos.count; v++) { const t = pos.getY(v) / L; pos.setX(v, pos.getX(v) + t * t * L * 0.35); }
    g.computeVertexNormals(); P(g, cols[i % cols.length], PLAIN, (r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.02, [(r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.4], { gloss: 0.2 }); }
}
// a drinks can on its side or standing: the domed base, the body, the necked shoulder, the rolled rim, the lid with its
// ring-pull (ry: which way the tab faces)
export function drinksCan(k, x, y, z, col, ry = 0, lying = false) {
  const P = put(k, x, z, ry, y), R = 0.033, H = 0.122, rot = lying ? [0, 0, Math.PI / 2] : [0, 0, 0], ly = lying ? R : 0;
  const prof = [[0, 0.004], [0.022, 0.0], [0.029, 0.002], [R, 0.01], [R, H - 0.016], [0.028, H - 0.004], [0.027, H - 0.001], [0.0275, H], [0.026, H + 0.0015], [0.024, H - 0.002], [0, H - 0.002]];
  const g = turned(prof, 24); if (lying) g.translate(0, -R, 0);
  P(g, col, METAL, 0, ly, 0, rot, { gloss: 0.7 });
  const tab = bev(0.012, 0.0012, 0.02, 0.0005); tab.translate(0, H - 0.0005, 0.006); if (lying) tab.translate(0, -R, 0);
  P(tab, 0xc8ccd0, METAL, 0, ly, 0, rot, { gloss: 0.8 });
  const top = turned([[0, H - 0.002], [0.024, H - 0.002], [0.024, H - 0.0015], [0, H - 0.0015]], 20); if (lying) top.translate(0, -R, 0); P(top, 0xb8bcc0, METAL, 0, ly, 0, rot, { gloss: 0.8 });
}
// a magazine left open on the lawn: the cover, the block of pages a shade smaller, a dog-eared corner, a spine
export function magazine(k, x, z, ry, col = 0xfff176) {
  const P = put(k, x, z, ry);
  P(bev(0.28, 0.004, 0.4, 0.0015), col, PAPER(), 0, 0.002, 0, [0, 0, 0], { gloss: 0.6 });
  P(bev(0.272, 0.007, 0.392, 0.002), 0xf4f0e6, PAPER(), 0.002, 0.0055, 0, [0, 0, 0], { gloss: 0.15 });
  P(bev(0.006, 0.012, 0.4, 0.002), shade(col, 0.8), PAPER(), -0.138, 0.006, 0, [0, 0, 0], { gloss: 0.5 });
  P(bev(0.04, 0.002, 0.04, 0.0008), shade(col, 0.9), PAPER(), 0.118, 0.011, 0.18, [0.5, 0.78, 0], { gloss: 0.5 });
}
const PAPER = () => PLAIN;
// an outdoor table tennis table (cx, cz: its middle; top: the playing surface; L along x): the blue top with its white
// lines and an aluminium edge band, the steel undercarriage of each folding half (tube frame, legs on rubber feet, a
// brace and struts, a pair of wheels), the hinge brackets in the middle, and the net: clamp posts with knobs, the black
// mesh of cords and its white tape along the top
export function pingPongTable(k, cx, cz, top, L, W, BLUE = 0x1f5fb8) {
  const P = put(k, cx, cz, 0), ST = 0x2a2c30, AL = 0xa8acb0, WH = 0xf4f4f4, o = { gloss: 0.5 };
  P(bev(L, 0.025, W, 0.004, 2), BLUE, PAINT, 0, top - 0.0125, 0, [0, 0, 0], { gloss: 0.45 });
  for (const s of [-1, 1]) { P(bev(L - 0.004, 0.0015, 0.02, 0.0005), WH, PAINT, 0, top + 0.0005, s * (W / 2 - 0.012), [0, 0, 0], o); P(bev(0.02, 0.0015, W - 0.004, 0.0005), WH, PAINT, s * (L / 2 - 0.012), top + 0.0005, 0, [0, 0, 0], o); }
  P(bev(L - 0.04, 0.0012, 0.003, 0.0004), WH, PAINT, 0, top + 0.0004, 0, [0, 0, 0], o);                                                        // the centre line
  for (const s of [-1, 1]) { P(bev(L + 0.012, 0.04, 0.008, 0.003), AL, METAL, 0, top - 0.018, s * (W / 2 + 0.004), [0, 0, 0], { gloss: 0.7 }); P(bev(0.008, 0.04, W + 0.012, 0.003), AL, METAL, s * (L / 2 + 0.004), top - 0.018, 0, [0, 0, 0], { gloss: 0.7 }); }
  // the undercarriage, each half
  const fy = top - 0.04, legX = L / 2 - 0.3, legZ = W / 2 - 0.15;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) P(bev(L / 2 - 0.12, 0.03, 0.03, 0.006), ST, METAL, sx * (L / 4 + 0.02), fy, sz * (W / 2 - 0.08), [0, 0, 0], o);       // the side rails of its frame
    for (const ex of [0.08, L / 2 - 0.06]) P(bev(0.03, 0.03, W - 0.16, 0.006), ST, METAL, sx * ex, fy, 0, [0, 0, 0], o);                       // and its ends
    for (const sz of [-1, 1]) {
      const lx = sx * legX, lz = sz * legZ;
      P(new THREE.CylinderGeometry(0.02, 0.022, fy - 0.03, 12), ST, METAL, lx, (fy - 0.03) / 2 + 0.03, lz, [0, 0, 0], o);                        // the leg
      P(bev(0.06, 0.02, 0.06, 0.006), ST, METAL, lx, fy - 0.025, lz, [0, 0, 0], o);                                                               // its bracket under the frame
      P(turned([[0, 0], [0.03, 0], [0.032, 0.008], [0.026, 0.03], [0, 0.03]], 12), 0x161616, LEATHER, lx, 0, lz, [0, 0, 0], { gloss: 0.15 });  // a rubber foot
    }
    P(new THREE.CylinderGeometry(0.013, 0.013, 2 * legZ, 10), ST, METAL, sx * legX, 0.25, 0, [Math.PI / 2, 0, 0], o);                            // the brace between the legs
    for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(0.01, 0.01, Math.hypot(legX - 0.1, fy - 0.25), 8); P(g, ST, METAL, sx * (legX + 0.1) / 2, (fy + 0.25) / 2, sz * legZ, [0, 0, sx * Math.atan2(legX - 0.1, fy - 0.25)], o); }   // the diagonal struts
    for (const sz of [-1, 1]) { const wx = sx * (L / 2 - 0.1), wz = sz * (W / 2 - 0.04);                                                       // a wheel at each outer corner
      P(new THREE.TorusGeometry(0.045, 0.016, 8, 18), 0x141414, LEATHER, wx, 0.062, wz, [0, 0, 0], { gloss: 0.2 });
      P(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 14), 0x8a8e94, METAL, wx, 0.062, wz, [Math.PI / 2, 0, 0], { gloss: 0.6 });
      P(bev(0.012, fy - 0.07, 0.04, 0.004), ST, METAL, wx, (fy + 0.07) / 2, wz - sz * 0.03, [0, 0, 0], o); }
  }
  for (const sz of [-1, 0, 1]) P(bev(0.2, 0.035, 0.04, 0.006), 0x3a3c40, METAL, 0, fy - 0.0325, sz * (W / 2 - 0.2), [0, 0, 0], o);            // the hinge brackets
  // the net
  const nh = 0.1525, NW = W + 0.3;
  for (const s of [-1, 1]) { const z = s * (W / 2 + 0.15);
    P(bev(0.022, nh + 0.02, 0.022, 0.005), 0x111111, METAL, 0, top + nh / 2 + 0.004, z, [0, 0, 0], o);
    P(bev(0.05, 0.05, 0.13, 0.008), 0x111111, METAL, 0, top - 0.02, s * (W / 2 + 0.07), [0, 0, 0], o);                                         // the clamp round the table's edge
    P(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 10), 0x1a1a1a, METAL, 0, top - 0.056, s * (W / 2 + 0.05), [0, 0, 0], { gloss: 0.3 });      // its knob
  }
  for (let i = 0; i <= 8; i++) P(bev(0.002, 0.002, NW - 0.03, 0.0008), 0x0c0c0c, FABRIC, 0, top + 0.006 + i * (nh - 0.025) / 8, 0, [0, 0, 0], { gloss: 0.05 });   // the mesh: cords along...
  for (let z = -NW / 2 + 0.03; z < NW / 2 - 0.02; z += 0.025) P(bev(0.002, nh - 0.02, 0.002, 0.0008), 0x0c0c0c, FABRIC, 0, top + (nh - 0.02) / 2 + 0.004, z, [0, 0, 0], { gloss: 0.05 });   // ...and down
  P(bev(0.008, 0.016, NW - 0.02, 0.003), WH, FABRIC, 0, top + nh - 0.006, 0, [0, 0, 0], { gloss: 0.1 });                                         // the tape
}
// timber lawn edging: boards on edge with butt joints, square stakes driven in on the garden side, two nails each
export function lawnEdging(k, x0, x1, z, H = 0.08, col = 0x6a4a2a) {
  const n = Math.max(1, Math.round((x1 - x0) / 1.8)), seg = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const cx = x0 + (i + 0.5) * seg;
    k.parts.push(sp(bev(seg - 0.004, H, 0.022, 0.004), shade(col, 0.94 + (i % 3) * 0.05), WOOD, [cx, H / 2, z], [0, 0, 0], { gloss: 0.15, grain: X1 })); }
  for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.03, Math.max(x0 + 0.03, x0 + i * seg)), zz = z - 0.026;
    k.parts.push(sp(bev(0.03, H + 0.015, 0.03, 0.004), shade(col, 0.82), WOOD, [x, (H + 0.015) / 2, zz], [0, 0, 0], { gloss: 0.12, grain: UP }));
    for (const dx of [-0.008, 0.008]) k.parts.push(sp(new THREE.CylinderGeometry(0.003, 0.003, 0.003, 6).rotateX(Math.PI / 2), 0x5a5a5a, METAL, [x + dx, H * 0.55, z - 0.0115], [0, 0, 0], { gloss: 0.4 })); }
}
// a run of close-boarded fence's concrete gravel boards (axis 'x': the fence runs along x at z = c; 'z': along z at x = c;
// side +1 / -1: the garden's face), one between each pair of posts, against the panel's face
export function gravelBoards(k, axis, c, a0, a1, side, step = 1.8) {
  const ry = axis === 'x' ? 0 : Math.PI / 2;
  for (let t = 0; t < a1 - a0 - 0.12; t += step) { const s0 = a0 + t + 0.052, s1 = Math.min(a1, a0 + t + step) - 0.052, L = s1 - s0, m = (s0 + s1) / 2;
    k.parts.push(sp(bev(L, 0.15, 0.028, 0.006), 0x9e9a90, STONE, axis === 'x' ? [m, 0.075, c + 0.056 * side] : [c + 0.056 * side, 0.075, m], [0, ry, 0], { gloss: 0.08 })); }
}
// ---------------------------------------------------------------------------------------------------- the loo and the shed (batch 3)
// a loo roll: the paper roll (a loose tail hanging), its card core showing at the ends
export function looRoll(k, x, y, z, ry = 0, lying = false) {
  const P = put(k, x, z, ry, y), rot = lying ? [0, 0, Math.PI / 2] : [0, 0, 0], ly = lying ? 0.055 : 0.05;
  P(turned([[0.022, -0.05], [0.052, -0.05], [0.055, -0.046], [0.055, 0.046], [0.052, 0.05], [0.022, 0.05], [0.022, -0.05]], 20), 0xeee8da, FABRIC, 0, ly, 0, rot, { gloss: 0.05 });
  P(new THREE.CylinderGeometry(0.021, 0.021, 0.098, 14, 1, true), 0xa8865a, PLAIN, 0, ly, 0, rot, { gloss: 0.05 });
  if (!lying) P(bev(0.06, 0.04, 0.002, 0.0008), 0xeee8da, FABRIC, 0.0, 0.03, 0.055, [0.1, 0, 0]);
}
// a soft broom stood on its head against the wall: the wooden stock, the bristles in tufts, the varnished handle
export function broom(k, x, z, ry, lean = 0.15) {
  const P = put(k, x, z, ry);
  P(bev(0.28, 0.04, 0.06, 0.012), 0x8a5a2a, WOOD, 0, 0.1, 0, [0, 0, 0], { gloss: 0.3, grain: X1 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.009, 0.006, 0.08, 6), 0x2a2018, FABRIC, -0.12 + i * 0.03, 0.04, s * 0.012, [0, 0, 0], { gloss: 0.05 });
  P(new THREE.CylinderGeometry(0.013, 0.013, 1.3, 10), 0x6a4a2a, WOOD, 0, 0.12 + 0.65 * Math.cos(lean), -0.65 * Math.sin(lean), [-lean, 0, 0], { gloss: 0.45, grain: UP });
  P(bev(0.05, 0.04, 0.04, 0.008), 0x8a8e92, METAL, 0, 0.13, 0, [-lean, 0, 0], { gloss: 0.6 });
}
// a bare bulb on its flex: the ceiling rose, the twisted flex, the bakelite lampholder and shade ring, the bulb with its
// filament (the glow is the level's lamp)
export function bareBulb(k, x, y, z, drop = 0.3) {
  const P = put(k, x, z, 0, y);
  P(turned([[0, -0.03], [0.008, -0.03], [0.03, -0.025], [0.042, -0.01], [0.04, 0], [0, 0]], 16), 0xe8e4d8, PLAIN, 0, 0, 0, [0, 0, 0], { gloss: 0.4 });
  P(new THREE.CylinderGeometry(0.003, 0.003, drop, 5), 0x1a1a1a, PLAIN, 0, -drop / 2 - 0.03, 0);
  P(turned([[0, -0.06], [0.014, -0.06], [0.018, -0.055], [0.018, -0.01], [0.016, 0], [0, 0]], 14), 0x2a1a10, PLAIN, 0, -drop - 0.03, 0, [0, 0, 0], { gloss: 0.6 });
  P(turned([[0, -0.108], [0.026, -0.1], [0.034, -0.075], [0.03, -0.045], [0.012, -0.012], [0.013, 0], [0, 0]], 16), 0xfff4d8, GLAZE, 0, -drop - 0.09, 0, [0, 0, 0], { gloss: 0.95 });
}
// a cobweb across a corner: radial threads from the corner and the spiral rungs between them (the corner at x, y, z;
// it spans into -x (along the wall at z) and toward +z)
export function cobweb(k, x, y, z, s = 0.4, dz = 1) {
  const ends = []; for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI / 2; ends.push([x - Math.cos(a) * s, y - Math.sin(a) * s * 0.55, z + dz * Math.sin(a) * s * 0.8]); }
  for (const e of ends) k.parts.push(sp(rodG([x, y, z], e, 0.0006, 3), 0xdcdcdc, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.3 }));
  for (const f of [0.3, 0.5, 0.7, 0.88]) for (let i = 0; i < 5; i++) { const a = ends[i], b = ends[i + 1], p = (e) => [x + (e[0] - x) * f, y + (e[1] - y) * f - 0.01 * f, z + (e[2] - z) * f];
    k.parts.push(sp(rodG(p(a), p(b), 0.0005, 3), 0xd4d4d4, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.3 })); }
}
// an aluminium ladder leant on a wall (x, z: its foot centre; ry: which way it faces; lean: off upright): box-section
// stiles with rubber feet and end caps, ridged rungs riveted through
export function ladder(k, x, z, ry, H = 2.45, W = 0.38, lean = 0.12) {
  const P = put(k, x, z, ry), AL = 0xa8acb0, up = (t) => [Math.sin(lean) * H * t, Math.cos(lean) * H * t];
  for (const s of [-1, 1]) { const [lx, ly] = up(0.5);
    P(bev(0.025, H, 0.06, 0.004), AL, METAL, lx, ly, s * W / 2, [0, 0, -lean], { gloss: 0.65 });
    P(bev(0.04, 0.05, 0.07, 0.01), 0x1a1a1a, LEATHER, 0.005, 0.025, s * W / 2, [0, 0, 0], { gloss: 0.15 });
    const [tx, ty] = up(1); P(bev(0.03, 0.03, 0.065, 0.008), 0x2a2a2a, LEATHER, tx, ty, s * W / 2, [0, 0, -lean], { gloss: 0.2 }); }
  for (let i = 0; i < 8; i++) { const t = (i + 0.7) / 8.4, [lx, ly] = up(t);
    P(new THREE.CylinderGeometry(0.016, 0.016, W, 10), shade(AL, 0.92), METAL, lx, ly, 0, [Math.PI / 2, 0, 0], { gloss: 0.6 });
    for (let r = 0; r < 3; r++) P(new THREE.TorusGeometry(0.0165, 0.0012, 3, 12), 0x8a8e92, METAL, lx, ly, -W / 2 + 0.08 + r * 0.11, [0, 0, 0], { gloss: 0.5 }); }
}
// a plastic mop bucket: tapered tub with a rim and pour lip, the wire handle in its lugs, a wringer basket clipped on
export function mopBucket(k, x, z, col = 0x2a5a8a) {
  const P = put(k, x, z, 0.4);
  P(turned([[0, 0], [0.1, 0], [0.108, 0.01], [0.135, 0.27], [0.142, 0.28], [0.142, 0.3], [0.128, 0.295], [0.122, 0.04], [0, 0.04]], 22), col, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) P(bev(0.02, 0.04, 0.03, 0.006), shade(col, 0.85), PAINT, s * 0.14, 0.26, 0);
  P(new THREE.TorusGeometry(0.15, 0.003, 4, 20, Math.PI), 0x9aa0a4, METAL, 0, 0.27, 0, [0, Math.PI / 2, 0], { gloss: 0.7 });
  P(bev(0.12, 0.1, 0.08, 0.01), 0xffd400, PAINT, 0, 0.27, 0.09, [0, 0, 0], { gloss: 0.5 });
}
// the shed's joinery: corner boards up each corner, scalloped-free plain bargeboards with a finial, a four-pane window
// in a frame with its sill and putty lines, the ledged door with T-hinges, a hasp and padlock
export function shedTrim(k, { x0, x1, z0, z1, eave, ridge, col = 0x6f9380, win, door, front = true }) {      // (front: false when the z1 end is against a wall)
  const S = (g, c, kind, pos, rot = [0, 0, 0], o = {}) => k.parts.push(sp(g, c, kind, pos, rot, o));
  for (const x of [x0, x1]) for (const z of front ? [z0, z1] : [z0]) { const ox = x === x0 ? -1 : 1, oz = z === z0 ? -1 : 1;
    S(bev(0.022, eave - 0.12, 0.08, 0.004), col, WOOD, [x + ox * 0.011, (eave + 0.12) / 2, z - oz * 0.04], [0, 0, 0], { gloss: 0.25, grain: UP });      // on the side
    S(bev(0.08, eave - 0.12, 0.022, 0.004), col, WOOD, [x - ox * 0.04, (eave + 0.12) / 2, z + oz * 0.011], [0, 0, 0], { gloss: 0.25, grain: UP }); }  // on the end
  const half = (x1 - x0) / 2 + 0.15, rise = (ridge - eave) * half / ((x1 - x0) / 2), sl = Math.hypot(half, rise), ang = Math.atan2(rise, half), cx = (x0 + x1) / 2;
  for (const z of front ? [z0 - 0.165, z1 + 0.165] : [z0 - 0.165]) { for (const s of [-1, 1]) S(bev(sl, 0.13, 0.025, 0.005), col, WOOD, [cx + s * sl / 2 * Math.cos(ang), (eave + ridge) / 2 - 0.05, z], [0, 0, -s * ang], { gloss: 0.25 });
    S(bev(0.05, 0.25, 0.045, 0.01), col, WOOD, [cx, ridge - 0.02, z], [0, 0, 0], { gloss: 0.25 }); S(new THREE.ConeGeometry(0.035, 0.08, 4).rotateY(Math.PI / 4), col, WOOD, [cx, ridge + 0.14, z], [0, 0, 0], { gloss: 0.25 }); }
  if (win) { const { x, zc, y, w, h } = win, F = 0xf2f0e8;      // (a window in the x = x wall, facing -x)
    for (const [ww, hh, dz, dy] of [[w + 0.06, 0.05, 0, h / 2 + 0.025], [w + 0.06, 0.05, 0, -h / 2 - 0.025], [0.05, h, -w / 2 - 0.0, 0], [0.05, h, w / 2, 0], [0.035, h, 0, 0], [w, 0.035, 0, 0]]) S(bev(0.04, hh, ww, 0.006), F, PAINT, [x - 0.025, y + dy, zc + dz], [0, 0, 0], { gloss: 0.35 });
    S(bev(0.07, 0.03, w + 0.14, 0.008), F, PAINT, [x - 0.035, y - h / 2 - 0.065, zc], [0, 0, 0], { gloss: 0.35 }); }
  if (door) { const { xc, z, y0 = 0.12, w, h } = door, D = shade(col, 0.95);      // (a door in the z = z wall, facing -z)
    for (let i = 0; i < 6; i++) S(bev(w / 6 - 0.004, h, 0.02, 0.003), shade(D, 0.96 + (i % 2) * 0.06), WOOD, [xc - w / 2 + (i + 0.5) * w / 6, y0 + h / 2, z - 0.012], [0, 0, 0], { gloss: 0.25, grain: UP });
    for (const y of [0.25, h / 2, h - 0.2]) S(bev(w - 0.06, 0.1, 0.02, 0.004), D, WOOD, [xc, y0 + y, z - 0.03], [0, 0, 0], { gloss: 0.25, grain: X1 });
    for (const y of [0.25, h - 0.2]) { S(bev(0.32, 0.03, 0.005, 0.0015), 0x1a1a1a, METAL, [xc - w / 2 + 0.16, y0 + y, z - 0.0425], [0, 0, 0], { gloss: 0.4 }); S(bev(0.03, 0.08, 0.005, 0.0015), 0x1a1a1a, METAL, [xc - w / 2 - 0.01, y0 + y, z - 0.0425], [0, 0, 0], { gloss: 0.4 }); }
    S(bev(0.14, 0.035, 0.006, 0.002), 0x8a8e92, METAL, [xc + w / 2 - 0.08, y0 + h / 2 + 0.08, z - 0.025], [0, 0, 0], { gloss: 0.6 });
    S(bev(0.035, 0.045, 0.015, 0.006), 0xb08a30, METAL, [xc + w / 2 - 0.04, y0 + h / 2 + 0.03, z - 0.0475], [0, 0, 0], { gloss: 0.75 }); S(new THREE.TorusGeometry(0.012, 0.003, 4, 10, Math.PI), 0xb0b4b8, METAL, [xc + w / 2 - 0.04, y0 + h / 2 + 0.055, z - 0.0475], [0, 0, 0], { gloss: 0.8 }); }
}
// ---------------------------------------------------------------------------------------------------- the garage outside (batch 4)
// (all on a wall facing -x at x = wx: things stand out from it toward -x)
// a round downpipe: the pipe, its collars and brackets with screws, the offset at the top to the gutter, the shoe at the foot
export function downpipe(k, wx, z, top, col = 0x1e1e1e, off = 0.1) {
  const S = (g, kind, pos, rot = [0, 0, 0], o = { gloss: 0.45 }) => k.parts.push(sp(g, col, kind, pos, rot, o)), x = wx - off;
  S(new THREE.CylinderGeometry(0.034, 0.034, top - 0.16, 12), PAINT, [x, (top - 0.16) / 2 + 0.06, z]);
  for (const y of [0.6, 1.3, top - 0.35]) { S(new THREE.CylinderGeometry(0.038, 0.038, 0.035, 12), PAINT, [x, y, z]); S(bev(off - 0.03, 0.025, 0.03, 0.006), PAINT, [wx - (off - 0.03) / 2, y, z]);
    for (const s of [-1, 1]) k.parts.push(sp(new THREE.CylinderGeometry(0.004, 0.004, 0.004, 6).rotateZ(Math.PI / 2), 0x6a6a6a, METAL, [wx - 0.004, y, z + s * 0.025])); }
  S(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 12), PAINT, [x - 0.04, top - 0.08, z], [0, 0, 0.5]);
  S(new THREE.CylinderGeometry(0.034, 0.04, 0.1, 12), PAINT, [x - 0.02, 0.05, z], [0, 0, -0.6]);
}
// a half-round gutter along a fascia (along z at x = wx, the fascia's face), its stop ends and the brackets under it
export function gutter(k, wx, y, z0, z1, col = 0x1e1e1e) {
  const L = z1 - z0, g = new THREE.CylinderGeometry(0.055, 0.055, L, 12, 1, true, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(-Math.PI / 2);      // (the lower half: a trough, open on top, like its bead and stop ends)
  k.parts.push(sp(g, col, PAINT, [wx - 0.06, y, (z0 + z1) / 2], [0, 0, 0], { gloss: 0.5 }));
  { const gi = insideOf(new THREE.CylinderGeometry(0.052, 0.052, L, 12, 1, true, 0, Math.PI)); gi.rotateX(Math.PI / 2); gi.rotateZ(-Math.PI / 2);      // (its inside, 3mm in: what you see looking into it)
    k.parts.push(sp(gi, col, PAINT, [wx - 0.06, y, (z0 + z1) / 2], [0, 0, 0], { gloss: 0.5 })); }
  k.parts.push(sp(new THREE.TorusGeometry(0.055, 0.006, 4, 12, Math.PI).rotateZ(Math.PI), col, PAINT, [wx - 0.06, y, z0], [0, 0, 0], { gloss: 0.5 }));
  for (const z of [z0, z1]) k.parts.push(sp(new THREE.CircleGeometry(0.055, 12, Math.PI, Math.PI), col, PAINT, [wx - 0.06, y, z], [0, z === z0 ? Math.PI : 0, 0], { gloss: 0.5 }));
  for (let z = z0 + 0.3; z < z1 - 0.1; z += 0.8) k.parts.push(sp(new THREE.TorusGeometry(0.058, 0.006, 4, 10, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), col, PAINT, [wx - 0.06, y, z], [0, Math.PI / 2, 0], { gloss: 0.5 }));
}
// an electricity meter box: the cream cabinet, its hinged door with a recessed lock and the window to the meter, the
// cable duct down into the ground
export function meterBox(k, wx, y, z) {
  const S = (g, c, kind, dx, dy, dz, o = { gloss: 0.4 }) => k.parts.push(sp(g, c, kind, [wx + dx, y + dy, z + dz], [0, 0, 0], o));
  S(bev(0.12, 0.45, 0.32, 0.02, 2), 0xd8d4cc, PAINT, -0.06, 0, 0); S(bev(0.012, 0.41, 0.28, 0.006), 0xccc8c0, PAINT, -0.124, 0, 0);
  S(bev(0.006, 0.08, 0.12, 0.003), 0x6a7a80, GLAZE, -0.131, 0.08, 0, { gloss: 0.9 }); S(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 10).rotateZ(Math.PI / 2), 0x333333, METAL, -0.132, -0.08, 0.1, { gloss: 0.6 });
  S(bev(0.07, y - 0.24, 0.08, 0.01), 0x9a968e, PAINT, -0.05, -(y - 0.24) / 2 - 0.225, 0);
}
// an air brick: the terracotta block with its grid of square holes
export function airBrick(k, wx, y, z) {
  k.parts.push(sp(bev(0.02, 0.075, 0.215, 0.004), 0x8a5a42, STONE, [wx - 0.01, y, z], [0, 0, 0], { gloss: 0.1 }));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) k.parts.push(sp(bev(0.004, 0.022, 0.022, 0.002), 0x1a1210, STONE, [wx - 0.021, y - 0.016 + j * 0.032, z - 0.085 + i * 0.034]));
}
// an outside tap: the backplate, the body with its spout and hose connector, a crosshead handle, a drip on the wall
export function outsideTap(k, wx, y, z) {
  const S = (g, c, kind, dx, dy, dz, rot = [0, 0, 0], o = { gloss: 0.75 }) => k.parts.push(sp(g, c, kind, [wx + dx, y + dy, z + dz], rot, o)), BR = 0xb08a3a;
  S(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14).rotateZ(Math.PI / 2), BR, METAL, -0.006, 0, 0);
  S(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 12).rotateZ(Math.PI / 2), BR, METAL, -0.05, 0, 0);
  S(new THREE.CylinderGeometry(0.014, 0.012, 0.06, 10), BR, METAL, -0.085, -0.035, 0);
  S(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 10), 0x2a7a2a, PAINT, -0.085, -0.075, 0, [0, 0, 0], { gloss: 0.5 });
  S(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8), BR, METAL, -0.05, 0.035, 0);
  for (const r of [0, Math.PI / 2]) S(bev(0.012, 0.01, 0.07, 0.004), 0xc8c8c8, METAL, -0.05, 0.058, 0, [0, r, 0]);
}
// a bulkhead outside light: the black cast body, the ribbed lens, its cage bars
export function bulkhead(k, wx, y, z) {
  const S = (g, c, kind, dx, dy, dz, rot = [0, 0, 0], o = { gloss: 0.5 }) => k.parts.push(sp(g, c, kind, [wx + dx, y + dy, z + dz], rot, o));
  S(bev(0.06, 0.2, 0.15, 0.02, 2), 0x1a1a1a, METAL, -0.03, 0, 0); S(bev(0.03, 0.15, 0.11, 0.02, 2), 0xf8f0d0, GLAZE, -0.07, 0, 0, [0, 0, 0], { gloss: 0.9 });
  for (const dz of [-0.03, 0, 0.03]) S(bev(0.008, 0.16, 0.008, 0.002), 0x1a1a1a, METAL, -0.088, 0, dz);
  for (const dy of [-0.05, 0.05]) S(bev(0.008, 0.008, 0.12, 0.002), 0x1a1a1a, METAL, -0.088, dy, 0);
}
// a hanging basket on its scrolled wall bracket: the bracket arm and scroll, three chains to a wire basket with a moss
// liner and soil, trailing petunias and lobelia over the edge
export function hangingBasket(k, wx, y, z, seed = 1) {
  let sd = seed * 7919 + 1; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const S = (g, c, kind, pos, rot = [0, 0, 0], o = { gloss: 0.3 }) => k.parts.push(sp(g, c, kind, pos, rot, o)), BK = 0x1a1a1a, bx = wx - 0.4, by = y - 0.3;
  S(bev(0.4, 0.02, 0.015, 0.004), BK, METAL, [wx - 0.2, y, z]); S(bev(0.012, 0.12, 0.05, 0.003), BK, METAL, [wx - 0.006, y - 0.04, z]);
  S(new THREE.TorusGeometry(0.06, 0.006, 4, 14, Math.PI * 1.5), BK, METAL, [wx - 0.1, y - 0.06, z], [0, 0, Math.PI * 0.25]);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; k.parts.push(sp(rodG([wx - 0.4, y - 0.01, z], [bx + Math.cos(a) * 0.15, by + 0.1, z + Math.sin(a) * 0.15], 0.002, 3), 0x555555, METAL)); }
  S(new THREE.SphereGeometry(0.155, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x5a4a2a, FABRIC, [bx, by + 0.1, z], [0, 0, 0], { gloss: 0.05 });
  for (let i = 0; i < 6; i++) S(new THREE.TorusGeometry(0.155 * Math.cos(i * 0.25), 0.003, 3, 18), BK, METAL, [bx, by + 0.1 - Math.sin(i * 0.25) * 0.155, z], [Math.PI / 2, 0, 0]);
  S(new THREE.CircleGeometry(0.145, 16), 0x3a2a1a, PLAIN, [bx, by + 0.095, z], [-Math.PI / 2, 0, 0]);
  const FL = [0xff4f7b, 0xffffff, 0x9a4aff, 0xffd400, 0x3a5ad8];
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, rr = 0.04 + r() * 0.11, hang = rr > 0.11 ? r() * 0.14 : 0, px = bx + Math.cos(a) * (rr + hang * 0.35), pz = z + Math.sin(a) * (rr + hang * 0.35), py = by + 0.12 - hang;
    S(new THREE.SphereGeometry(0.03, 6, 4).scale(1, 0.6, 1), [0x3f8a2e, 0x4a9a34, 0x356a26][i % 3], PLAIN, [px, py, pz], [r(), r(), 0], { gloss: 0.2 });
    if (i % 3) { const c = FL[i % FL.length], f = new THREE.CircleGeometry(0.022, 5); S(f, c, FABRIC, [px, py + 0.02, pz], [-Math.PI / 2 + (r() - 0.5), r() * 6, 0], { gloss: 0.15 }); S(new THREE.SphereGeometry(0.005, 5, 3), 0xffe070, PLAIN, [px, py + 0.024, pz]); } }
}
