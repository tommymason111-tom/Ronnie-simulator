// LEWIS'S GARDEN CABIN, THE AAA OVERHAUL (docs/maps/garden_overhaul.md): the boards it's built of, drawn properly.
// The cabin's walls were a 256px floorboard picture (nail heads and all) tiled every 1.2m on the inside and 0.9m on the
// outside, starting again at every window and door, so the boards stepped at each opening and the same knots marched
// along the walls. Now each side has its own picture of real boards over a whole wall's height:
//   pineBoards()    inside: honey-orange tongue-and-groove pine (the reference's colour), 16 boards of 15cm up a 2.4m
//                   wall and 3.6m along: each board its own tone, long grain with the odd cathedral figure, knots with
//                   their rings, a V-groove between boards, a butt joint here and there
//   logLap()        outside: stained log-lap cladding, each board rounded (lit on its belly, shadowed where the next
//                   overlaps), the stain weathered paler and patchier, a few rain streaks
//   boardUVs()      lays a picture onto the walls by where they are in the world, so every board runs on unbroken past
//                   the windows and the door, inside and out
// (reliefFromMaps gives both their relief from the same pictures: the grooves and laps read as cut, not painted.)
import * as THREE from './three.js'; import { asked } from './standin.js';
import { canvasTex, fitText } from '../textures.js';
import { sp, PLAIN, METAL } from './surface.js';
import { mergeGeometries } from './three.js';

export const BOARD_U = 3.6, BOARD_V = 2.4;      // one picture covers 3.6m along the boards and 2.4m up them

const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const css = (c, a = 1) => `rgba(${c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',')},${a})`;

// draw fn(x) at x, and again a picture's width either side when it reaches over the edge (the picture repeats)
const wrapX = (W, x, reach, fn) => { fn(x); if (x + reach > W) fn(x - W); if (x - reach < 0) fn(x + W); };

function boards(g, W, H, { base, seed, ext }) {
  let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const B = rgbOf(base), N = 16, bh = H / N, KU = 1 / 1.5;      // (a knot drawn 1/1.5 as wide: the picture is 3.6m by 2.4m)
  g.fillStyle = css(B); g.fillRect(0, 0, W, H);
  for (let b = 0; b < N; b++) {
    const y0 = b * bh, yc = y0 + bh / 2;
    // the row's boards: one long board, or two butted at a joint (boards come 2.4-4.8m long)
    const cuts = r() < 0.45 ? [r() * W] : [];
    const tone = () => { const t = (ext ? 0.84 : 0.86) + r() * (ext ? 0.3 : 0.26), warm = (r() - 0.5) * (ext ? 0.08 : 0.14);
      return [B[0] * t * (1 + warm * 0.5), B[1] * t * (1 - warm * 0.15), B[2] * t * (1 - warm * 1.2)]; };
    const c0 = tone();
    g.fillStyle = css(c0); g.fillRect(0, y0, W, bh);
    const joints = [];
    if (cuts.length) { const j0 = cuts[0], c1 = tone(), len = W * (0.4 + r() * 0.35); joints.push(j0, (j0 + len) % W);      // (a board of its own between two joints)
      g.fillStyle = css(c1); wrapX(W, j0, len, (x) => g.fillRect(x, y0, len, bh)); }
    // heartwood streaks and sapwood: long soft bands of a darker or paler tone along the board
    for (let i = 0; i < 3; i++) { const yy = y0 + 4 + r() * (bh - 8), hh = 3 + r() * 10, dark = r() < 0.6;
      const grd = g.createLinearGradient(0, yy - hh, 0, yy + hh); const c = dark ? [B[0] * 0.62, B[1] * 0.52, B[2] * 0.4] : [Math.min(255, B[0] * 1.18), Math.min(255, B[1] * 1.2), Math.min(255, B[2] * 1.25)];
      grd.addColorStop(0, css(c, 0)); grd.addColorStop(0.5, css(c, 0.1 + r() * 0.12)); grd.addColorStop(1, css(c, 0));
      g.fillStyle = grd; g.fillRect(0, Math.max(y0, yy - hh), W, Math.min(y0 + bh, yy + hh) - Math.max(y0, yy - hh)); }
    // the grain: long fine lines, gently waving (whole waves across the picture, so it repeats without a seam)
    g.save(); g.beginPath(); g.rect(0, y0, W, bh); g.clip();
    const lines = 26 + Math.floor(r() * 10);
    for (let i = 0; i < lines; i++) {
      const yy = y0 + (i + r() * 0.8) * bh / lines, a1 = 0.6 + r() * 2.2, k1 = 1 + Math.floor(r() * 3), p1 = r() * 6.283, a2 = r() * 0.9, k2 = 4 + Math.floor(r() * 5), p2 = r() * 6.283;
      g.strokeStyle = css([B[0] * 0.42, B[1] * 0.3, B[2] * 0.2], (ext ? 0.08 : 0.07) + r() * 0.13); g.lineWidth = 0.5 + r() * (r() < 0.15 ? 2.2 : 0.9);
      g.beginPath(); for (let x = 0; x <= W; x += 16) { const y = yy + a1 * Math.sin(x / W * 6.283 * k1 + p1) + a2 * Math.sin(x / W * 6.283 * k2 + p2); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    }
    // cathedral figure: the growth rings cut through, nested arches along the board
    if (r() < 0.5) { const cx = r() * W, len = 110 + r() * 160, dir = r() < 0.5 ? 1 : -1, n = 5 + Math.floor(r() * 4);
      wrapX(W, cx, len * 1.6, (x) => { for (let i = 0; i < n; i++) { const f = 1 + i * 0.32, hy = (bh * 0.1 + i * bh * 0.055);
        g.strokeStyle = css([B[0] * 0.45, B[1] * 0.3, B[2] * 0.18], 0.16 + r() * 0.12); g.lineWidth = 0.8 + r() * 1.4;
        g.beginPath(); g.moveTo(x - dir * len * f, yc - hy); g.bezierCurveTo(x + dir * len * 0.2 * f, yc - hy, x + dir * len * 0.2 * f, yc + hy, x - dir * len * f, yc + hy); g.stroke(); } }); }
    // knots: a dark core with its rings, the grain swirling round it (pine's well known for them; not every board has one)
    const knots = r() < 0.55 ? 1 + (r() < 0.3 ? 1 : 0) : 0;
    for (let q = 0; q < knots; q++) { const kx = r() * W, ky = y0 + bh * (0.25 + r() * 0.5), rr = 3.5 + r() * 6, dead = r() < 0.3;
      wrapX(W, kx, rr * 4, (x) => {
        for (let i = 5; i >= 1; i--) { g.strokeStyle = css([B[0] * 0.5, B[1] * 0.34, B[2] * 0.2], 0.12 + 0.04 * (5 - i)); g.lineWidth = 1 + r() * 0.8;
          g.beginPath(); g.ellipse(x, ky, (rr + i * 3.2) * KU * 1.7, rr * 0.8 + i * 1.6, 0, 0, 6.283); g.stroke(); }
        const grd = g.createRadialGradient(x, ky, 0, x, ky, rr); const core = dead ? [52, 28, 14] : [B[0] * 0.5, B[1] * 0.32, B[2] * 0.18];
        grd.addColorStop(0, css(core, 0.95)); grd.addColorStop(0.7, css(core, 0.8)); grd.addColorStop(1, css(core, 0));
        g.fillStyle = grd; g.save(); g.translate(x, ky); g.scale(KU * 1.25, 0.85); g.beginPath(); g.arc(0, 0, rr, 0, 6.283); g.fill(); g.restore();
        if (dead) { g.strokeStyle = 'rgba(20,10,4,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, ky, rr * KU * 1.25, rr * 0.85, 0, 0, 6.283); g.stroke(); }
      }); }
    // pores and tiny marks
    for (let i = 0; i < 90; i++) { g.fillStyle = css([B[0] * 0.4, B[1] * 0.28, B[2] * 0.2], 0.08 + r() * 0.1); g.fillRect(r() * W, y0 + r() * bh, 1 + r() * 5, 0.8); }
    g.restore();
    if (ext) {
      // log lap: the board rounded, the board above lapping over its top (a shadow under the lap), a belly in the light
      const grd = g.createLinearGradient(0, y0, 0, y0 + bh);
      grd.addColorStop(0, 'rgba(10,5,2,0.55)'); grd.addColorStop(0.1, 'rgba(10,5,2,0.18)'); grd.addColorStop(0.42, 'rgba(255,236,205,0.12)');
      grd.addColorStop(0.62, 'rgba(255,236,205,0.05)'); grd.addColorStop(0.9, 'rgba(10,5,2,0.2)'); grd.addColorStop(1, 'rgba(10,5,2,0.42)');
      g.fillStyle = grd; g.fillRect(0, y0, W, bh);
      g.fillStyle = 'rgba(8,4,2,0.8)'; g.fillRect(0, y0, W, 2.5);
    } else {
      // tongue and groove: the V between boards (the chamfer under the board above in shadow, this one's catching the light)
      g.fillStyle = 'rgba(28,12,4,0.75)'; g.fillRect(0, y0, W, 2.2);
      g.fillStyle = 'rgba(40,18,6,0.28)'; g.fillRect(0, y0 + 2.2, W, 1.4);
      g.fillStyle = 'rgba(255,226,180,0.2)'; g.fillRect(0, y0 + 3.6, W, 1.6);
      g.fillStyle = 'rgba(40,18,6,0.22)'; g.fillRect(0, y0 + bh - 1.6, W, 1.6);
    }
    // the butt joint: end grain drinks the stain (a darker end either side), a hairline gap
    for (const joint of joints) wrapX(W, joint, 8, (x) => { g.fillStyle = 'rgba(30,14,5,0.22)'; g.fillRect(x - 6, y0 + 2, 12, bh - 2);
      g.fillStyle = 'rgba(16,8,3,0.85)'; g.fillRect(x - 0.9, y0 + 2, 1.8, bh - 2); g.fillStyle = 'rgba(255,230,190,0.16)'; g.fillRect(x + 0.9, y0 + 2, 1.2, bh - 2); });
  }
  if (ext) {
    // weather: the stain gone paler and greyer in patches, a few rain streaks (whole picture height, so they repeat cleanly)
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, rx = 40 + r() * 140, ry = 30 + r() * 120;
      wrapX(W, x, rx, (xx) => { const grd = g.createRadialGradient(xx, y, 0, xx, y, rx); grd.addColorStop(0, `rgba(196,182,160,${0.05 + r() * 0.07})`); grd.addColorStop(1, 'rgba(196,182,160,0)');
        g.fillStyle = grd; g.save(); g.translate(xx, y); g.scale(1, ry / rx); g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.fill(); g.restore(); }); }
    for (let i = 0; i < 14; i++) { const x = r() * W, w = 2 + r() * 7;
      const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, 'rgba(30,22,14,0)'); grd.addColorStop(0.5, `rgba(30,22,14,${0.04 + r() * 0.06})`); grd.addColorStop(1, 'rgba(30,22,14,0)');
      g.fillStyle = grd; wrapX(W, x, w, (xx) => g.fillRect(xx, 0, w, H)); }
  }
}

export const pineBoards = (base = '#b8682e', seed = 11) => canvasTex(1024, 1024, (g, w, h) => boards(g, w, h, { base, seed, ext: false }), { later: true });
export const logLap = (base = '#86482a', seed = 23) => canvasTex(1024, 1024, (g, w, h) => boards(g, w, h, { base, seed, ext: true }), { later: true });

// lay a boards picture over kit texBox walls by where they stand (u along the wall, v up it): every board runs on past
// the openings at the same height, inside and out. Only meshes whose picture is `tex`.
export function boardUVs(meshes, tex) {
  let n = 0;
  for (const m of meshes) {
    if (!m.material || m.material.map !== tex) continue;
    const g = m.geometry, pa = g.attributes.position, nr = g.attributes.normal, uv = g.attributes.uv; if (!uv) continue;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i) + m.position.x, y = pa.getY(i) + m.position.y, z = pa.getZ(i) + m.position.z;
      if (Math.abs(nr.getY(i)) > 0.5) uv.setXY(i, x / BOARD_U, z / BOARD_V);
      else if (Math.abs(nr.getX(i)) > 0.5) uv.setXY(i, z / BOARD_U, y / BOARD_V);
      else uv.setXY(i, x / BOARD_U, y / BOARD_V);
    }
    uv.needsUpdate = true; n++;
  }
  return n;
}

// ---------------------------------------------------------------------------------------------------- fallen leaves
// a few leaves where the wind leaves them: yellowed willow leaves (long, narrow) under the willow's crown, broad ones
// from next door's trees in the corners. Each lies where it fell, curled at its edges and arched a little along its
// midrib, its own colour. spots: [x, z, radius, count, 'willow' | 'broad']; at(x, z) the ground's height; skip(x, z)
// true where something stands (none under a pot's foot).
export function fallenLeaves(k, spots, { at = () => 0, skip = () => false, seed = 5 } = {}) {
  let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const COLS = { willow: [0xc8b44a, 0xb4a63e, 0xa49c3a, 0xd2ba58, 0x96883a, 0xbfa846], broad: [0x8a5a2a, 0xa0702e, 0x6e4a22, 0xb08236, 0x7a6a30, 0x94622c] };
  for (const [cx, cz, rad, n, kind] of spots) for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (skip(x, z)) continue;
    const wil = kind === 'willow', L = wil ? 0.075 + r() * 0.04 : 0.05 + r() * 0.035, W = wil ? L * 0.17 : L * 0.72, curl = (0.25 + r() * 0.6) * W, arch = (r() - 0.3) * 0.12 * L;
    const pos = [], idx = [], S = 6;
    for (let s = 0; s <= S; s++) { const t = s / S, lx = (t - 0.5) * L, hw = W / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * (wil ? 1 : 1.08))), wil ? 0.7 : 0.55), y0 = arch * (1 - 4 * (t - 0.5) ** 2);
      pos.push(lx, y0 + curl * 0.5, -hw, lx, y0, 0, lx, y0 + curl * 0.5, hw); }
    for (let s = 0; s < S; s++) { const o = s * 3; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); }
    // the stalk
    pos.push(-L / 2 - 0.012, 0.001, -0.0012, -L / 2 - 0.012, 0.001, 0.0012, -L / 2 + 0.002, 0.0005, 0); const q = pos.length / 3; idx.push(q - 3, q - 1, q - 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const lowest = Math.min(0, arch);      // (its edges curl up off the ground; the midrib's lowest point touches it)
    k.parts.push(sp(g, COLS[kind][Math.floor(r() * COLS[kind].length)], PLAIN, [x, at(x, z) + 0.0025 - lowest, z], [0, r() * 6.283, (r() - 0.5) * 0.12], { gloss: 0.18 }));
  }
}

// the plaque on the side gate (the garden side): a house with two dogs has one. Black aluminium with a brushed sheen,
// an inset white rule, a paw print and the words; screwed to the boards at its corners, its 2mm edge standing off them.
// (It replaces a plain white SIDE GATE label: the brief's homes carry words only where real ones would.)
export function gatePlaque(k, x, y, z, ry = Math.PI) {
  const w = 0.3, h = 0.13, W = 512, H = Math.round(W * h / w / 4) * 4, SC = 0.02;      // (SC: the screws' inset)
  const tex = canvasTex(W, H, (g) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#222222'); gr.addColorStop(0.55, '#161616'); gr.addColorStop(1, '#1d1d1d');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(255,255,255,${0.01 + 0.014 * (((i * 37) % 7) / 7)})`; g.fillRect(0, (i * 53) % H, W, 1); }      // (brushed)
    const m = H * 0.2, r = H * 0.07; g.strokeStyle = '#e9e8e1'; g.lineWidth = H * 0.022;
    g.beginPath(); g.roundRect(m * 0.62, m * 0.62, W - 1.24 * m, H - 1.24 * m, r); g.stroke();
    g.fillStyle = '#0a0a0a'; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.arc(W / 2 + sx * (W / 2 - SC / w * W), H / 2 + sy * (H / 2 - SC / h * H), H * 0.04, 0, Math.PI * 2); g.fill(); }
    const px = W * 0.17, py = H * 0.55, ps = H * 0.15; g.fillStyle = '#e9e8e1';      // a paw print
    g.beginPath(); g.ellipse(px, py + ps * 0.42, ps * 0.66, ps * 0.52, 0, 0, Math.PI * 2); g.fill();
    for (const [dx, dy, a] of [[-0.7, -0.4, -0.4], [-0.25, -0.9, -0.12], [0.25, -0.9, 0.12], [0.7, -0.4, 0.4]]) { g.beginPath(); g.ellipse(px + dx * ps, py + dy * ps, ps * 0.22, ps * 0.3, a, 0, Math.PI * 2); g.fill(); }
    fitText(g, 'PLEASE SHUT THE GATE', W * 0.3, H * 0.22, W * 0.6, H * 0.56, H * 0.27, { color: '#e9e8e1', minSize: 14 });
  }, { later: true });
  const fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);      // (its face's normal, and its right)
  k.label('PLEASE SHUT THE GATE', w, h, [x + fx * 0.003, y, z + fz * 0.003], [0, ry, 0], { tex });
  k.parts.push(sp(new THREE.BoxGeometry(w, h, 0.002), 0x1a1a1a, METAL, [x + fx * 0.001, y, z + fz * 0.001], [0, ry, 0], { gloss: 0.45 }));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const ox = sx * (w / 2 - SC), oy = sy * (h / 2 - SC);
    k.parts.push(sp(new THREE.SphereGeometry(0.0045, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).rotateX(Math.PI / 2), 0xb8bab6, METAL, [x + rx * ox + fx * 0.003, y + oy, z + rz * ox + fz * 0.003], [0, ry, 0], { gloss: 0.6 })); }
}


// a full black bin bag, tied (the owner: "a black bin bag full of rubbish"): a heavy sack slumped on the floor, wider
// at the foot, oval, the rubbish inside pressing out through the plastic (a pizza box's corner with its creases running
// off it, a can on its side, a bottle, softer lumps), crinkled where it's slack, the top gathered into sharp folds up
// to the neck; the neck tied in a knot, its two ears flopped over. Black and glossy (its own shiny material: rubbishBags),
// paler where the plastic's pulled thin over something hard, darker down in the folds. Its bottom sits flat at y.
// Geometry goes into `out` (one mesh for all the bags) or, without it, the level's furniture.
const _bc = new THREE.Color(), _bs = new THREE.Color(0x3c3e44), _bk = new THREE.Color(0x0c0c0e);
const _vn = (x, y, h) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const r = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7 + h * 74.7) * 43758.5453; return q - Math.floor(q); };
  return r(xi, yi) * (1 - u) * (1 - v) + r(xi + 1, yi) * u * (1 - v) + r(xi, yi + 1) * (1 - u) * v + r(xi + 1, yi + 1) * u * v; };      // (value noise, 0..1)
export function rubbishBag(k, x, z, { y = 0, s = 1, yaw = 0, seed = 1, lean = [0, 0], snap = null, press = 0.003, out = null } = {}) {
  let sd = Math.round(seed * 1000); sd ^= sd >>> 16; sd = Math.imul(sd, 0x85ebca6b); sd ^= sd >>> 13; sd = Math.imul(sd, 0xc2b2ae35); sd ^= sd >>> 16;      // (the seed mixed: bags side by side differ)
  sd = (sd >>> 0) % 2147483646 + 1; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const NU = 96, NV = 60, H = 0.62 * s, TOPY = 0.62;
  // the profile up the side (metres at s = 1), from the bottom's middle to the neck: a heavy foot, a full belly, a
  // shoulder pulled in to the neck
  const prof = new THREE.SplineCurve([[0, 0], [0.17, 0], [0.232, 0.006], [0.27, 0.03], [0.288, 0.08], [0.292, 0.16], [0.284, 0.25], [0.262, 0.34], [0.222, 0.43],
    [0.16, 0.51], [0.095, 0.567], [0.05, 0.6], [0.033, TOPY]].map(([a, b]) => new THREE.Vector2(a * s, b * s)));
  const PTS = prof.getSpacedPoints(NV - 1);
  // what's inside, pressing out: [kind, angle, height, size, tilt]
  const items = [['box', r() * 6.28, 0.2 + r() * 0.12, 0.07, r() * 1.2], ['can', r() * 6.28, 0.12 + r() * 0.2, 0.04, r() * 3], ['bottle', r() * 6.28, 0.18 + r() * 0.15, 0.04, r() * 3]];
  const lumps = []; for (let i = 0; i < 11; i++) lumps.push([r() * 6.28, 0.04 + r() * 0.42, 0.05 + r() * 0.08, (r() < 0.8 ? 1 : -0.7) * (0.014 + r() * 0.028)]);
  const ovA = r() * 3.14, ov = 0.06 + r() * 0.04, nF = 9 + Math.floor(r() * 4), fAmp = []; for (let i = 0; i < nF; i++) fAmp.push(0.6 + r() * 0.8);
  const wph = r() * 100, cx = Math.cos(yaw), sx = Math.sin(yaw), sa0 = r() * 6.28, sl = 0.02 + r() * 0.025;      // (and it's slumped a little to one side)
  lean = [lean[0] + Math.cos(sa0) * sl, lean[1] + Math.sin(sa0) * sl];
  const pos = [], col = [], idx = [];
  for (let i = 0; i < NV; i++) { const p = PTS[i], yy = p.y / s, R = p.x, top = Math.max(0, Math.min(1, (yy - 0.36) / (TOPY - 0.36)));
    for (let j = 0; j <= NU; j++) { const a = j / NU * Math.PI * 2;
      let d = 0, hard = 0, fold = 0;
      if (R > 0.02 * s && yy > 0.003) {
        const ru = R / s;      // (round the side at this height, metres: angles to arc lengths)
        for (const [la, ly, lw, amp] of lumps) { const du = Math.atan2(Math.sin(a - la), Math.cos(a - la)) * ru, dy = yy - ly; d += amp * Math.exp(-(du * du + dy * dy) / (lw * lw)) * (1 - top); }
        for (const [kind, ia, iy, sz, tl] of items) { const du = Math.atan2(Math.sin(a - ia), Math.cos(a - ia)) * ru, dy = yy - iy;
          const u = du * Math.cos(tl) + dy * Math.sin(tl), v = -du * Math.sin(tl) + dy * Math.cos(tl); let e = 0;
          if (kind === 'box') e = Math.max(0, 1 - (Math.abs(u) + Math.abs(v)) / 0.16) * sz;                       // (a corner: four straight creases running off it)
          else { const L = kind === 'can' ? 0.055 : 0.1, w = kind === 'can' ? 0.034 : 0.03, along = Math.max(0, 1 - Math.max(0, Math.abs(u) - L) / 0.035);
            e = Math.sqrt(Math.max(0, 1 - (v / w) ** 2)) * along * sz; if (kind === 'bottle' && u > L * 0.35) e *= 0.62; }   // (a can on its side, a bottle: rounded ridges)
          if (e > 0) { d += e * (1 - top); hard = Math.max(hard, e / sz * (1 - top)); } }
        const slack = 1 - Math.min(1, hard * 1.6);
        // crinkles where it's slack: ridged noise, long up and down, sharp on top
        const cr = 1 - Math.abs(2 * _vn(a * ru * 9 + wph, yy * 4.5, seed) - 1), cr2 = 1 - Math.abs(2 * _vn(a * ru * 22 - wph, yy * 13, seed + 3) - 1);
        d += slack * (1 - 0.6 * top) * (0.0055 * cr * cr + 0.0025 * cr2 * cr2) * s;
        d += 0.005 * Math.sin(yy * 80 + a * 2) * Math.exp(-((yy - 0.055) ** 2) / 0.0018) * slack;          // (the foot slumped in folds)
        // the gathered top: sharp folds round to the neck, each its own depth, twisting a little as they rise
        const t = a * nF / (Math.PI * 2) + 0.35 * top + 0.08 * Math.sin(yy * 9 + seed), fi = Math.floor(t), tw = Math.abs(t - fi - 0.5) * 2;
        fold = top * top * (3 - 2 * top); d += (tw - 0.62) * 0.36 * ru * fold * fAmp[((fi % nF) + nF) % nF] * s;
        hard = Math.min(1, hard); }
      const oval = 1 + ov * Math.cos(2 * (a - ovA)) * (1 - 0.7 * top);
      const rr = R * oval + d, lf = (p.y / H) ** 2, px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
      pos.push(x + px * cx - pz * sx + lean[0] * lf * s, y + p.y, z + px * sx + pz * cx + lean[1] * lf * s);
      _bc.copy(_bk).lerp(_bs, Math.min(1, hard * 0.95)); _bc.multiplyScalar(0.8 + 0.4 * _vn(a * 3 + 7, yy * 3, seed));
      if (fold > 0) { const t = a * nF / (Math.PI * 2) + 0.35 * top, tw = Math.abs(t - Math.floor(t) - 0.5) * 2; _bc.multiplyScalar(1 - 0.45 * fold * Math.max(0, 0.6 - tw)); }   // (dark down in the folds)
      if (yy < 0.02) _bc.multiplyScalar(0.6);
      col.push(_bc.r, _bc.g, _bc.b); } }
  for (let i = 0; i + 1 < NV; i++) for (let j = 0; j < NU; j++) { const A = i * (NU + 1) + j, B = A + 1, C = A + NU + 1, D = C + 1; idx.push(A, C, B, B, C, D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  { const nm = g.attributes.normal; for (let i = 0; i < NV; i++) { const a = i * (NU + 1), b = a + NU;      // (the seam: one normal both sides, no line down the gloss)
      const v = new THREE.Vector3(nm.getX(a) + nm.getX(b), nm.getY(a) + nm.getY(b), nm.getZ(a) + nm.getZ(b)).normalize(); nm.setXYZ(a, v.x, v.y, v.z); nm.setXYZ(b, v.x, v.y, v.z); } }
  const body = sp(g, 0x111111, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.78 }), oc = body.attributes.color, ps = [body];
  for (let i = 0; i < oc.count; i++) { const v = idx[i]; oc.setXYZ(i, col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); }
  // the knot round the top of the neck (a lumpy ring), the gathered plastic above it, and the two ears flopped over
  const top = PTS[NV - 1], nx = x + lean[0] * s, nz = z + lean[1] * s, ny = y + top.y;
  { const kg = new THREE.TorusGeometry(0.026 * s, 0.017 * s, 10, 20), q = kg.attributes.position;
    for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), f = 1 + 0.18 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 7); q.setXYZ(i, q.getX(i) * f, q.getY(i) * f, q.getZ(i) * (0.85 + 0.25 * Math.sin(a * 2 + seed))); }
    kg.computeVertexNormals(); ps.push(sp(kg, 0x101012, PLAIN, [nx, ny + 0.012 * s, nz], [Math.PI / 2 + 0.15, 0, yaw], { gloss: 0.75 })); }
  { const tg = new THREE.CylinderGeometry(0.012 * s, 0.03 * s, 0.035 * s, 14, 3), q = tg.attributes.position;      // (the bunched plastic above the knot, pleated, closed over the top)
    for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), f = 1 + 0.3 * Math.abs(Math.sin(a * 4 + seed)); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); }
    tg.computeVertexNormals(); ps.push(sp(tg, 0x0e0e10, PLAIN, [nx, ny + 0.034 * s, nz], [0, yaw, 0], { gloss: 0.75 })); }
  for (const sg of [-1, 1]) {      // (an ear: the bag's top corner, a flattened, tapering flap: up out of the knot, then flopped over and down)
    const NA = 16, NB = 7, ep = [], ei = [], ang = yaw + sg * 1.35 + (r() - 0.5) * 0.6, L = (0.13 + r() * 0.04) * s, ca = Math.cos(ang), sa = Math.sin(ang), ph = r() * 6;
    for (let i = 0; i <= NA; i++) { const u = i / NA, w = (0.042 * (1 - 0.65 * u) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.85) / 0.15) ** 2)) + 0.004) * s;
      const ox = (0.015 + 0.62 * u) * L, oy = (0.06 + 0.45 * u - 1.05 * u * u) * L, tw = (u * 0.5 + 0.15) * sg;
      for (let j = 0; j <= NB; j++) { const v = (j / NB) * 2 - 1, bx = v * w * Math.cos(tw), by = v * w * Math.sin(tw) * 0.5, cup = 0.008 * s * (1 - v * v) * (1 - 0.5 * u);
        const crk = 0.003 * s * Math.sin(u * 19 + v * 3 + ph) * Math.sin(v * 5 + u * 7);      // (crinkled)
        const lx = ox + by * 0.4, lz = bx; ep.push(nx + lx * ca - lz * sa, ny + 0.045 * s + oy + by + cup + crk, nz + lx * sa + lz * ca); } }
    const n1 = ep.length / 3; for (let i = 0; i < n1; i++) ep.push(ep[i * 3], ep[i * 3 + 1] - 0.0016 * s, ep[i * 3 + 2]);      // (its underside, a plastic's thickness lower)
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const A = i * (NB + 1) + j, B = A + 1, C = A + NB + 1, D = C + 1; ei.push(A, B, C, B, D, C, n1 + A, n1 + C, n1 + B, n1 + B, n1 + C, n1 + D); }      // (the top sheet faces up, the underside down: each seen from its own side)
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setIndex(ei); eg.computeVertexNormals();
    ps.push(sp(eg, 0x121214, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.75 })); }
  // set against a wall (snap: the planes it leans on, x0/x1/z0/z1): moved till its fullest bulge just squashes on them
  const bb = new THREE.Box3(); { const b = asked(() => { for (const q of ps) { q.computeBoundingBox(); bb.union(q.boundingBox); } return bb; }); bb.min.copy(b.min); bb.max.copy(b.max); }
  let dx = 0, dz = 0;
  if (snap) { if (snap.x0 != null) dx = snap.x0 - press - bb.min.x; else if (snap.x1 != null) dx = snap.x1 + press - bb.max.x;
    if (snap.z0 != null) dz = snap.z0 - press - bb.min.z; else if (snap.z1 != null) dz = snap.z1 + press - bb.max.z; }
  for (const q of ps) { if (dx || dz) { q.translate(dx, 0, dz); if (!q.isStandIn) q.computeBoundingBox(); } (out || k.parts).push(q); }
  bb.translate(new THREE.Vector3(dx, 0, dz));
  return { x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z, h: bb.max.y - y, x: (bb.min.x + bb.max.x) / 2, z: (bb.min.z + bb.max.z) / 2 };
}
// the bags' own material: black plastic, glossy (the room's reflections run over it), one mesh for all of them
export function rubbishBags(scene, geos) {
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos.map(g => { const q = g.clone(); q.deleteAttribute('surf'); return q; })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, envMapIntensity: 1.2 }));
  m.receiveShadow = true; m.userData.bags = true; scene.add(m); return m;      // (whether it casts a shadow: garden.js's pass at the end, as for everything)
}
