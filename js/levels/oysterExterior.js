// The Oysterfleet from outside, built from the photo of the real one: a ground floor of soft orange-red brick (a few
// buff ones mixed in), black-stained timber weatherboarding on the floors above, steep roofs of orange clay tiles with
// white fascias, white bargeboards up the gables, black gutters and downpipes, white uPVC windows with top openers.
// From the car park: a tall three-storey gabled block over the entrance; to its left (the car park side) "OYSTERFLEET /
// HOTEL / PUB & RESTAURANT" in gold serif letters on the boarding, a round blue plaque on the brick under it; to its
// right a long first-floor walkway with a band of windows, on black posts, leading to the hotel: a separate two-storey
// block with gabled dormers, its own front door. The entrance porch sticks out: its own little orange-tiled gable with
// white bargeboards, a big maroon triangular "Hotel & Pub" sign with the O logo filling the gable, a maroon ENTRANCE
// board under it, dark timber posts, brick dwarf walls with arched leaded windows (blue stained glass round the
// edges), window boxes of flowers, hanging baskets, the doors pinned open. A maroon A-board out on the pavement. Right
// of it: a side door with a maroon sign, a black railing, a white sign board. All the way round (front, sides and
// back) the same: brick below, black boarding above, orange tiles on top.
// Everything here is outside the building or above its ceiling, so the inside is just as it was.
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { part } from '../geo.js';
import { mergeGeometries } from './three.js';
import { canvasTex } from './kit.js';
import { bev, turned } from './surface.js';
import { late, breath } from '../breath.js';

let sd = 11; onReseed(() => { sd = 11; hs = 7; }); const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

// ---- textures (each covers 1.2m square of wall / roof), each with its relief: a normal map drawn from a height
// picture made in the same pass (the same bricks, boards and tiles), hung on the picture as userData.nrm so every
// material that shows it (here, the pub's brick faces, the restaurant's outside) gets the same relief (surface.js
// reliefFromMaps): mortar raked back from rounded brick arrises, each weatherboard a wedge with its lap's shadow line,
// each clay tile cambered and lapped over the course below. One normal map per picture, shared by every wall.
function nrmFrom(hc, S) {      // (heights 0..1 in a canvas -> a wrapped Sobel -> a normal map, rows the same way up as the picture)
  const N = hc.width, M = hc.height, H = hc.getContext('2d').getImageData(0, 0, N, M).data, out = new Uint8Array(N * M * 4), at = (x, y) => H[((((y + M) % M) * N + ((x + N) % N)) << 2)] / 255;
  for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
    const nx = (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1) - at(x + 1, y - 1) - 2 * at(x + 1, y) - at(x + 1, y + 1)) * S,
      ny = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) * S;
    const l = Math.hypot(nx, ny, 1), o = ((M - 1 - y) * N + x) << 2; out[o] = (nx / l * 0.5 + 0.5) * 255; out[o + 1] = (ny / l * 0.5 + 0.5) * 255; out[o + 2] = (1 / l * 0.5 + 0.5) * 255; out[o + 3] = 255;
  }
  const t = new THREE.DataTexture(out, N, M, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// a height canvas the size of a picture, cleared to a level (kept off the graphics chip: nrmFrom reads it straight back, and asked of the chip the
// whole page stopped till it had caught up, 4.8 s for the walls on a slow machine)
const grey = (v) => { const n = Math.max(0, Math.min(255, Math.round(v * 255))); return `rgb(${n},${n},${n})`; };
const hCanvas = (w, h, v) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = grey(v); g.fillRect(0, 0, w, h); return [c, g]; };
let hs = 7; const hr = () => (hs = (hs * 16807) % 2147483647) / 2147483647;      // (the relief's own wobble: the colours' sequence untouched)
export function photoBrickTex() {      // (one per level: buildExterior hands it back for the pub's and the restaurant's own brick faces)
  const [hc, hg] = hCanvas(512, 512, 0.12);
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#cdbfae'; g.fillRect(0, 0, w, h);                    // the mortar: pale, a bit grey
    const ch = 32, bw = 92, cols = ['#c0683a', '#b65c33', '#cc7445', '#a9532f', '#c97b4e', '#b9643c', '#d08655', '#9e4b2b', '#c4a074', '#bf6d41'];
    for (let r = 0; r < h / ch; r++) for (let x = -((r % 2) * bw / 2); x < w; x += bw) {
      const c = cols[Math.floor(rnd() * cols.length)]; g.fillStyle = c; g.fillRect(x + 2, r * ch + 2, bw - 4, ch - 4);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '60,25,10' : '235,190,150'},${0.08 + rnd() * 0.12})`; g.fillRect(x + 2 + rnd() * (bw - 6), r * ch + 2 + rnd() * (ch - 6), 2 + rnd() * 5, 1 + rnd() * 3); }
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 2, r * ch + ch - 4, bw - 4, 2);          // (a little shadow under each)
      // the brick's face in relief: stepped in at its arrises (rounded, worn), a slight swell of its own, pits and chips
      const f = 0.7 + hr() * 0.12; for (let e = 0; e < 3; e++) { hg.fillStyle = grey(f - (2 - e) * 0.16); hg.fillRect(x + 2 + e, r * ch + 2 + e, bw - 4 - 2 * e, ch - 4 - 2 * e); }
      hg.fillStyle = grey(f + 0.06); hg.fillRect(x + 6 + hr() * 8, r * ch + 6, bw - 30, ch - 13);
      for (let i = 0; i < 9; i++) { hg.fillStyle = grey(f - 0.1 - hr() * 0.2); hg.beginPath(); hg.arc(x + 5 + hr() * (bw - 10), r * ch + 5 + hr() * (ch - 10), 0.8 + hr() * 1.6, 0, 7); hg.fill(); }
      if (hr() < 0.3) { hg.fillStyle = grey(0.3); hg.beginPath(); const cx = hr() < 0.5 ? x + 3 : x + bw - 3, cy = r * ch + (hr() < 0.5 ? 3 : ch - 3); hg.arc(cx, cy, 2 + hr() * 3, 0, 7); hg.fill(); }      // a chipped corner
    }
  });
  t.userData.nrm = nrmFrom(hc, 2.2); return t;
}
export function boardTex() {
  const [hc, hg] = hCanvas(256, 256, 0.3);
  const t = canvasTex(256, 256, (g, w, h) => {
    const n = 8, bh = h / n;
    for (let i = 0; i < n; i++) { const y = i * bh, base = 50 + Math.floor(rnd() * 11);      // (black stain gone thin and grey in the weather: the sun shows every board. Any darker and it's a hole)
     
      g.fillStyle = `rgb(${base},${base + 1},${base + 3})`; g.fillRect(0, y, w, bh);
      // a feather-edged board: thin where it tucks under the one above, thick at its foot, which stands proud of the next
      for (let yy = 0; yy < bh; yy++) { hg.fillStyle = grey(0.18 + 0.62 * Math.pow(yy / (bh - 1), 0.9)); hg.fillRect(0, y + yy, w, 1); }
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '104,100,94' : '24,23,24'},${0.15 + rnd() * 0.2})`; g.fillRect(rnd() * w, y + 3 + rnd() * (bh - 8), 20 + rnd() * 60, 1); }   // grain
      for (let k = 0; k < 26; k++) { hg.fillStyle = `rgba(0,0,0,${0.05 + hr() * 0.08})`; hg.fillRect(hr() * w, y + 3 + hr() * (bh - 8), 20 + hr() * 70, 1); }       // (the grain, raised by the weather)
      g.fillStyle = 'rgba(112,110,108,0.55)'; g.fillRect(0, y, w, 2);               // the top edge catching the light
      g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(0, y + bh - 4, w, 4);        // the shadow under the overlap
      if (rnd() < 0.5) { const jx = rnd() * w; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(jx, y, 2, bh); hg.fillStyle = grey(0.1); hg.fillRect(jx, y, 2, bh); }   // a butt joint now and then
    }
  });
  t.userData.nrm = nrmFrom(hc, 1.6); return t;
}
export function tileTex() {
  const [hc, hg] = hCanvas(256, 256, 0.1);
  const t = canvasTex(256, 256, (g, w, h) => {
    const rows = 12, rh = h / rows, tw = 34, cols = ['#b5552f', '#c0623a', '#a84a2a', '#c96d42', '#9f4426', '#b85d36', '#a3502e'];
    g.fillStyle = '#5a2414'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let x = -((r % 2) * tw / 2); x < w; x += tw) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x + 1, r * rh, tw - 2, rh - 1);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, r * rh + rh - 4, tw - 2, 3);                  // the shadow at the bottom of each tile
      if (rnd() < 0.18) { g.fillStyle = 'rgba(150,140,80,0.35)'; g.beginPath(); g.arc(x + rnd() * tw, r * rh + rnd() * rh, 2 + rnd() * 4, 0, 7); g.fill(); }   // a bit of lichen
      // the tile in relief: rising down the course to its lapped foot, cambered across, a little twist of its own
      const tilt = (hr() - 0.5) * 0.08, y0 = Math.floor(r * rh);
      for (let yy = 0; yy < Math.ceil(rh) - 1; yy++) for (let c = 0; c < tw - 2; c += 2) { const a = c / (tw - 3); hg.fillStyle = grey(0.25 + 0.5 * yy / rh + 0.12 * Math.sin(Math.PI * a) + tilt * (a - 0.5)); hg.fillRect(x + 1 + c, y0 + yy, 2, 1); }
    }
  });
  t.userData.nrm = nrmFrom(hc, 1.8); return t;
}
function leadedTex() {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#2b2620'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.moveTo(6, h - 6); g.lineTo(6, 52); g.quadraticCurveTo(w / 2, -10, w - 6, 52); g.lineTo(w - 6, h - 6); g.closePath(); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfe8ec'); gr.addColorStop(1, '#b9c6cc'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f5fb0'; g.fillRect(6, 0, 14, h); g.fillRect(w - 20, 0, 14, h); g.fillRect(0, 44, w, 12); g.fillRect(0, h - 22, w, 16);   // the blue border panes
    g.fillStyle = '#2f7ad0'; for (let y = 60; y < h - 22; y += 26) { g.fillRect(6, y, 14, 10); g.fillRect(w - 20, y, 14, 10); }
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(24, 64, 10, h - 100);                          // a glint
    g.strokeStyle = '#3a3530'; g.lineWidth = 2; for (let i = -10; i < 20; i++) { g.beginPath(); g.moveTo(i * 16, 56); g.lineTo(i * 16 + 200, 256); g.stroke(); g.beginPath(); g.moveTo(i * 16 + 200, 56); g.lineTo(i * 16, 256); g.stroke(); }   // the diamond leading
    g.restore();
    g.strokeStyle = '#3a2416'; g.lineWidth = 8; g.beginPath(); g.moveTo(6, h - 6); g.lineTo(6, 52); g.quadraticCurveTo(w / 2, -10, w - 6, 52); g.lineTo(w - 6, h - 6); g.closePath(); g.stroke();
  });
}
// the O logo: a white circle-and-swirl "O"
function oLogo(g, cx, cy, r, col = '#fff') { g.strokeStyle = col; g.lineWidth = r * 0.22; g.beginPath(); g.ellipse(cx, cy, r * 0.78, r, 0, 0, Math.PI * 2); g.stroke();
  g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(cx - r * 0.2, cy - r * 0.55); g.quadraticCurveTo(cx + r * 0.35, cy - r * 0.2, cx - r * 0.05, cy + r * 0.55); g.stroke(); }

export async function buildExterior(k, scene, { blk, ceiled = () => false }) {      // (ceiled(x, z): a room with a ceiling there, pub.js)
  if (late()) await breath(); const BRICK = photoBrickTex(), BOARD = boardTex(), TILE = tileTex();
  // geometry batched by what it's made of (one mesh each in the end): coloured bits go to the kit's merge
  const tex = { brick: [], board: [], tile: [] };
  const col = (geo, c) => k.parts.push(part(geo, c));
  const B = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); col(g, c); };
  const BV = (w, h, d, x, y, z, c, ry = 0, r = 0.012) => { const g = bev(w, h, d, r); if (ry) g.rotateY(ry); g.translate(x, y, z); col(g, c); };      // (the same with rounded edges)
  // a textured box (UVs in metres, so the bricks / boards / tiles keep their real size), optionally turned
  const TB = (kind, w, h, d, x, y, z, ry = 0, rep = 1.2) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const n = f * 4 + i; uv.setXY(n, uv.getX(n) * dims[f][0] / rep, uv.getY(n) * dims[f][1] / rep); }
    if (ry) g.rotateY(ry); g.translate(x, y, z); tex[kind].push(g.toNonIndexed()); };
  // a flat polygon (three points or four) with UVs from two axes (metres)
  const poly = (kind, pts, uvOf) => { const P = [], U = []; const tri = (a, b, c) => { for (const p of [a, b, c]) { P.push(...p); U.push(...uvOf(p)); } };
    tri(pts[0], pts[1], pts[2]); if (pts[3]) tri(pts[0], pts[2], pts[3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); tex[kind].push(g); };
  const WHITE = 0xf4f4f0, BLACK = 0x161616, GLASS = 0x26323c, SKY = 0x8ea6ba;

  // Every roof is noted first (VOL: its footprint and the height of its slopes over it) and built once they all are
  // (later), so where one roof's eaves, gables or ridge would run on into another block (the bar's front eave into the
  // tall block, the walkway's ends into the walls it dies into, a dormer's back into the hotel's slope) they stop at it.
  // (Below the first floor a block counts 13cm wider: the pub's brick faces stand out from its walls.)
  const VOL = [], later = [];
  const solidAt = (x, y, z, me) => VOL.some(v => { if (v === me || y < v.y0) return false; const p = y < Y0 + 0.05 ? 0.13 : 0.01;
    return x > v.x0 - p && x < v.x1 + p && z > v.z0 - p && z < v.z1 + p && y < v.top(Math.min(v.x1, Math.max(v.x0, x)), Math.min(v.z1, Math.max(v.z0, z))); });
  // the stretches of a line (a from a0 to a1) that are clear of every other block
  const clear = (a0, a1, ok) => { const R = []; let s = null; const st = 0.04;
    for (let a = a0; a <= a1 + 1e-6; a += st) { const c = ok(Math.min(a, a1)); if (c && s === null) s = a; if (!c && s !== null) { if (a - st - s > 0.15) R.push([s, a - st]); s = null; } }
    if (s !== null && a1 - s > 0.15) R.push([s, a1]); return R; };
  // a half-round, open or closed, along local x, its round side up (+1) or down (-1)
  const halfRound = (r, L, side, open = true, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, L, seg, 1, open, 0, Math.PI); g.rotateZ(side > 0 ? Math.PI / 2 : -Math.PI / 2); return g; };
  const RY = new THREE.Matrix4().makeRotationY(-Math.PI / 2);      // (local (a, y, c) of a roof whose ridge runs along z -> the world: x = -c, z = a)
  const FINIAL = [[0.034, -0.3], [0.034, -0.02], [0.05, 0], [0.05, 0.03], [0.03, 0.05], [0.042, 0.11], [0.03, 0.17], [0.012, 0.2], [0.001, 0.23]];
  // a gutter along local a (a0..a1) on the eave at c = cs (side: which way is out), its rim at yr: a half-round with a
  // beaded front edge, stop-ends where it stops, and brackets every 0.8m screwed to the fascia
  function eave(put, a0, a1, cs, side, yr, len0 = true, len1 = true) {
    const L = a1 - a0, am = (a0 + a1) / 2, cg = cs + side * 0.09;
    put(new THREE.BoxGeometry(L, 0.22, 0.05).translate(am, yr - 0.1, cs), WHITE);                                       // the fascia
    put(halfRound(0.065, L, -1).translate(am, yr - 0.05, cg), BLACK);                                                   // the gutter
    put(new THREE.CylinderGeometry(0.011, 0.011, L, 6).rotateZ(Math.PI / 2).translate(am, yr - 0.05, cg + side * 0.066), BLACK);   // its beaded edge
    for (const [a, on] of [[a0 + 0.004, len0], [a1 - 0.004, len1]]) if (on) put(halfRound(0.07, 0.008, -1, false).translate(a, yr - 0.05, cg), BLACK);   // stop-ends
    const n = Math.max(2, Math.round(L / 0.8));
    for (let i = 0; i <= n; i++) { const a = a0 + 0.12 + (L - 0.24) * i / n;
      put(halfRound(0.072, 0.028, -1).translate(a, yr - 0.05, cg), BLACK);                                               // the bracket's strap under it
      put(new THREE.BoxGeometry(0.028, 0.07, 0.008).translate(a, yr - 0.1, cs + side * 0.029), BLACK); }                  // and its back plate on the fascia
  }
  // a pitched roof over a rectangle: two tiled slopes, boarded gables, white bargeboards with a bead and a finial at
  // the top, white fascias and soffits, black half-round gutters, half-round ridge tiles lapped every 45cm
  function roof(x0, x1, z0, z1, ye, ridge, pitchDeg, o = 0.32, oe = o, y0 = -1) {      // (o: out past the eaves; oe: out past the gables; y0: where it stands, for a dormer)
    const t = Math.tan(pitchDeg * Math.PI / 180), X = ridge === 'x', hs0 = (X ? z1 - z0 : x1 - x0) / 2, m0 = X ? (z0 + z1) / 2 : (x0 + x1) / 2;
    const v = { x0, x1, z0, z1, y0, top: (x, z) => ye + (hs0 - Math.abs((X ? z : x) - m0)) * t };
    VOL.push(v); later.push(() => roofBuild(v, x0, x1, z0, z1, ye, X, pitchDeg, o, oe));
  }
  function roofBuild(v, x0, x1, z0, z1, ye, X, pitchDeg, o, oe) {
    const p = pitchDeg * Math.PI / 180, t = Math.tan(p);
    const A0 = X ? x0 : z0, A1 = X ? x1 : z1, C0 = X ? z0 : -x1, C1 = X ? z1 : -x0;      // (local: a along the ridge, c across it)
    const W = (a, y, c) => (X ? [a, y, c] : [-c, y, a]), L2 = (q) => (X ? [q[0], q[2]] : [q[2], -q[0]]);
    const sol = (a, y, c) => { const [x, , z] = W(a, y, c); return solidAt(x, y, z, v); };
    const put = (g, c) => { if (!X) g.applyMatrix4(RY); col(g, c); };
    const hs = (C1 - C0) / 2, cm = (C0 + C1) / 2, yr = ye + hs * t, yo = ye - o * t, sl = (hs + o) / Math.cos(p), aL = A0 - oe, aR = A1 + oe;
    // the slopes (tile UVs: along the ridge, and down the slope)
    poly('tile', [W(aL, yo, C0 - o), W(aR, yo, C0 - o), W(aR, yr, cm), W(aL, yr, cm)], (q) => { const [a, c] = L2(q); return [a / 1.2, Math.hypot(c - (C0 - o), q[1] - yo) / 1.2]; });
    poly('tile', [W(aR, yo, C1 + o), W(aL, yo, C1 + o), W(aL, yr, cm), W(aR, yr, cm)], (q) => { const [a, c] = L2(q); return [a / 1.2, Math.hypot(c - (C1 + o), q[1] - yo) / 1.2]; });
    for (const a of [A0, A1]) poly('board', [W(a, ye, C0), W(a, ye, C1), W(a, yr, cm)], (q) => [L2(q)[1] / 1.2, q[1] / 1.2]);          // the gables
    // bargeboards up both rakes at both ends (where the gable's out in the open), a bead along their foot, a finial at the top
    for (const [a, sa] of [[aL, -1], [aR, 1]]) { let any = false;
      for (const [cs, s2] of [[C0 - o, -1], [C1 + o, 1]]) {
        const ym = (yo + yr) / 2 - 0.08, cmid = (cs + cm) / 2; if (sol(a, ym, cmid) || sol(a - sa * 0.1, ym, cmid)) continue; any = true;
        const bb = (g, dy) => { g.translate(0, dy, 0); g.rotateX(s2 < 0 ? -p : p); g.translate(a + sa * 0.02, ym, cmid); put(g, WHITE); };
        bb(new THREE.BoxGeometry(0.05, 0.24, sl), 0); bb(bev(0.075, 0.035, sl, 0.012), -0.1); }
      if (any) { const f = turned(FINIAL, 8); f.translate(a + sa * 0.035, yr + 0.06, cm); put(f, WHITE); } }
    // the eaves both sides: fascia, gutter, soffit back to the wall (only where they're out in the open)
    for (const [cs, side, cw] of [[C0 - o, -1, C0], [C1 + o, 1, C1]]) {
      for (const [ra, rb] of clear(aL, aR, (a) => !sol(a, yo - 0.08, cs) && !sol(a, yo - 0.08, cs + side * 0.12) && !sol(a, yo - 0.2, cw + side * 0.02))) {
        eave(put, ra, rb, cs, side, yo, true, true);
        const sw = Math.abs(cw - cs) - 0.025; if (ye > Y0 + 0.5) put(new THREE.BoxGeometry(rb - ra, 0.02, sw).translate((ra + rb) / 2, yo - 0.18, cw - side * 0.001 + side * sw / 2), WHITE);   // the soffit
      }
    }
    // the ridge: half-round tiles lapped every 45cm, along whatever of it is out in the open
    for (const [ra, rb] of clear(aL, aR, (a) => !sol(a, yr - 0.06, cm))) {
      put(halfRound(0.09, rb - ra, 1, false).translate((ra + rb) / 2, yr - 0.02, cm), 0x8a3a20);
      for (let a = ra + 0.45; a < rb - 0.1; a += 0.45) put(halfRound(0.096, 0.035, 1).translate(a, yr - 0.02, cm), 0x7e341c);
    }
  }
  // a lean-to: one tiled slope from the low side up to the high side ('x+': rising towards +x); no overhang where it
  // meets the pub's wall at its far end (oz1)
  function leanTo(x0, x1, z0, z1, ylo, yhi, o = 0, oz1 = 0) {      // (its low side's against the restaurant's taller wall: flashed in, no eave)
    VOL.push({ x0, x1, z0, z1, y0: -1, top: (x) => ylo + (yhi - ylo) * (x - x0) / (x1 - x0) });
    poly('tile', [[x0 - o, ylo, z1 + oz1], [x0 - o, ylo, z0 - o], [x1, yhi, z0 - o], [x1, yhi, z1 + oz1]], ([x, y, z]) => [z / 1.2, Math.hypot(x - (x0 - o), y - ylo) / 1.2]);
    for (const z of [z0, z1]) poly('board', [[x0, Y0, z], [x1, Y0, z], [x1, yhi, z], [x0, ylo, z]], ([x, y]) => [x / 1.2, y / 1.2]);
  }

  // ---------------------------------------------------------------- the upper storeys and roofs
  // Seen from the car park, left to right (as in the photos): the two-storey wing with the gold name on the tall
  // block's side, the porch, the tall three-storey block over the entrance with its gable to the front, the long
  // first-floor glazed walkway, and the hotel at the end of it: a separate two-storey block with gabled dormers, its
  // ridge along the road. Every eave of the pub and the hotel is at one height (5.6m), the walkway's lower (5.0m), the
  // tall block's 8.3m; the hotel's back slope and the bar's front slope meet in a valley; the walkway dies into the
  // walls at either end. (The upper floors only: the ground floor, inside, is just as it was.)
  const HX0 = -13.4, HX1 = -4.44, HZ0 = -16.2, WZ0 = -15.75;      // the hotel's west and east ends, its front; the walkway's front
  // a block: its footprint, where the boarding starts and stops, which way the ridge runs, how steep
  const blocks = [
    { x0: 1.4, x1: 6.12, z0: -14.24, z1: -7.2, y1: 8.3, ridge: 'z', pitch: 52 },           // the tall block over the entrance
    { x0: 6.12, x1: 10.68, z0: -6.84, z1: 7.92, y1: 5.6, ridge: 'z', pitch: 40 },          // right wing (staff room, keg room, back room)
    { x0: -9.72, x1: 6.12, z0: -8.88, z1: 0.36, y1: 5.6, ridge: 'x', pitch: 32 },          // the bar and the pub floor, front half
    { x0: -9.72, x1: 6.12, z0: 0.36, z1: 7.92, y1: 5.6, ridge: 'x', pitch: 32 },           // ...back half
    { x0: HX0, x1: HX1, z0: HZ0, z1: -8.88, y1: 5.6, ridge: 'x', pitch: 40 },              // the hotel (over the men's toilets and the restaurant's kitchen)
  ];
  // (the ground floor's ceiling is at 3m (pub.js H), and nothing of the floors above comes down past it: the boarding
  // starts just over it and the band only runs round the outside. They were solid slabs down to 2.93m, so from inside
  // the pub its ceiling was their underside: 250m2 of plain board with the ceiling's lamps buried in it, and the Ladies'
  // ceiling black (map audit 'lid', 2.31.225))
  const Y0 = 2.95, FL = 3.006;
  for (const b of blocks) {
    const W = b.x1 - b.x0, D = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    if (late()) await breath(); TB('board', W, b.y1 - FL, D, cx, (FL + b.y1) / 2, cz);
    roof(b.x0, b.x1, b.z0, b.z1, b.y1, b.ridge, b.pitch); b.vol = VOL[VOL.length - 1];
    // a white band where the brick stops and the boarding starts: along each side that has the open air on one side of it
    // (not across a room: where there are rooms both sides it's indoors), 3cm proud, its inner half in the wall's top
    // (10cm deep: 3 proud, 7 in, over the wall it stands on)
    const open = (x, z) => !ceiled(x, z);
    for (const [z, s] of [[b.z0, -1], [b.z1, 1]]) for (const [a0, a1] of clear(b.x0 - 0.03, b.x1 + 0.03, (x) => open(x, z + s * 0.15) || open(x, z - s * 0.15))) band(a1 - a0, 0.1, (a0 + a1) / 2, z - s * 0.02);
    for (const [x, s] of [[b.x0, -1], [b.x1, 1]]) for (const [a0, a1] of clear(b.z0 - 0.03, b.z1 + 0.03, (z) => open(x + s * 0.15, z) || open(x - s * 0.15, z))) band(0.1, a1 - a0, x - s * 0.02, (a0 + a1) / 2);
  }
  function band(w, d, x, z) { B(w, 0.08, d, x, Y0 + 0.02, z, 0xe8e4dc); }
  // black corner boards up every corner of the boarding that stands out in the open (not where a block meets another)
  later.push(() => { for (const b of blocks) for (const [x, sx] of [[b.x0, -1], [b.x1, 1]]) for (const [z, sz] of [[b.z0, -1], [b.z1, 1]]) {
    const ym = (Y0 + b.y1) / 2; if (solidAt(x + sx * 0.2, ym, z - sz * 0.1, b.vol) || solidAt(x - sx * 0.1, ym, z + sz * 0.2, b.vol) || solidAt(x + sx * 0.2, ym, z + sz * 0.2, b.vol)) continue;
    B(0.1, b.y1 - Y0 - 0.07, 0.1, x + sx * 0.02, (Y0 + 0.06 + b.y1 - 0.01) / 2, z + sz * 0.02, 0x141414); } });
  // the hotel's ground floor: brick, out in front of the restaurant's kitchen (the men's toilets' own front wall carries
  // on along the same line); solid, and food bounces off it
  TB('brick', -10.2 - HX0, 3.0, -14.57 - HZ0, (HX0 - 10.2) / 2, 1.5, (HZ0 - 14.57) / 2);      // (up to the band's middle, as the pub's walls go: its top isn't level with the brick faces' (2.95), and the band hides the 6mm under the boarding)
  k.colliders.push({ min: new THREE.Vector3(HX0, 0, HZ0), max: new THREE.Vector3(-10.2, 8.8, -14.5) }, { min: new THREE.Vector3(-10.2, 0, HZ0), max: new THREE.Vector3(HX1, 8.8, HZ0 + 0.06) });
  // the walkway: black boarding on the first floor with a band of windows along the front, its own tiled roof, its
  // floor out past the brick below on black posts (a covered way under it); behind it, a flat roof over the ground floor
  { const z0 = WZ0, z1 = -12.2, x0 = HX1, x1 = 1.4;
    TB('board', x1 - x0, 5.0 - FL, z1 - z0, (x0 + x1) / 2, (FL + 5.0) / 2, (z0 + z1) / 2); roof(x0, x1, z0, z1, 5.0, 'x', 30, 0.28, 0.12);
    B(x1 - x0 - 0.12, 0.1, -15.24 - z0, (x0 + 0.12 + x1) / 2, 2.93, (z0 - 15.24) / 2, 0x1c1c1c); B(x1 - x0 - 0.1, 0.12, 0.05, (x0 + 0.12 + x1 + 0.02) / 2, 3.0, z0 - 0.02, 0xe8e4dc);      // (from the hotel wall's brick face)
    for (const x of [x0 + 0.2, -1.55, 1.0]) { B(0.16, 2.9, 0.16, x, 1.45, z0 + 0.1, 0x1a1a1a); blk(x - 0.12, z0 - 0.02, x + 0.12, z0 + 0.22, 2.9); }
    k.colliders.push({ min: new THREE.Vector3(x0, 2.9, z0), max: new THREE.Vector3(x1, 6.0, -15.12) });
    const fr = new THREE.BoxGeometry(x1 - x0, 0.12, -8.88 - z1); fr.translate((x0 + x1) / 2, FL + 0.06, (z1 - 8.88) / 2); col(fr, 0x45484e);       // (the flat roof: over the Ladies' ceiling)
    B(x1 - x0, 0.16, 0.1, (x0 + x1) / 2, 3.1, z1 + 0.05, 0xe8e4dc); }
  // the restaurant kitchen's corner past the hotel's end gets a flat roof too (like the restaurant's own)
  { const P = [[-16.88, -14.45], [HX0, -14.45], [HX0, -8.88], [-14.4, -8.88], [-13.8, -9.78]], sh = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh);
    g.rotateX(-Math.PI / 2); g.translate(0, 3.1, 0); col(g, 0x45484e); B(HX0 + 16.74, 0.14, 0.26, (HX0 - 16.74) / 2, 3.1, -14.45 - 0.04, 0xe8e4dc); }
  // the tall block's upper floors overhang the angled wall by the side door: a black post carries the corner, and the
  // short wall at the back of the recess is brick like the rest
  B(0.18, FL, 0.18, 6.02, FL / 2, -9.05, 0x1a1a1a); blk(5.88, -9.19, 6.16, -8.91, 2.95);
  // (and its white soffit, where the band's slab used to show from under the overhang: out to the walls' middles, so none
  // of it's over the entrance inside)
  { const P = [[4.2, -14.24], [6.12, -14.24], [6.12, -8.88], [3.72, -8.88], [5.64, -11.28], [5.64, -13.2], [4.2, -14.16]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2); g.translate(0, Y0 - 0.02, 0); col(g, 0xe8e4dc); }
  TB('brick', 6.12 - 3.72, Y0, 0.04, (3.72 + 6.12) / 2, Y0 / 2, -8.88 - 0.12);
  // single-storey bits get lean-to roofs: the kitchen against the pub; the gambling room a little gable of its own
  leanTo(-13.8, -9.72, -8.88, 2.04, 3.0, 4.6);
  roof(4.68, 9.0, 7.92, 15.48, 3.0, 'z', 35);

  // ---------------------------------------------------------------- windows: white uPVC casements with top openers
  // on a wall facing (nx, nz) at the point (x, z): w x h, its middle at height y. Panes: how many side by side
  const win = (x, z, nx, nz, y, w, h, panes = 2, frosted = false) => {
    const ux = -nz, uz = nx, ry = Math.atan2(-uz, ux), at = (s, d) => [x + ux * s + nx * (d - 0.03), z + uz * s + nz * (d - 0.03)];      // (d - 0.03: the glass's back on the wall)
    (k.wxWindows = k.wxWindows || []).push({ x: x + nx * 0.032, z: z + nz * 0.032, nx, nz, y, w, h });      // (weather.js: lit up at night)
    { const [px, pz] = at(0, 0.031); B(w, h, 0.04, px, y, pz, frosted ? 0xdfe8ec : GLASS, ry); }
    if (!frosted) { const [px, pz] = at(0, 0.045); B(w * 0.94, h * 0.3, 0.02, px, y + h * 0.3, pz, SKY, ry); }            // the sky in the top half
    const fr = (ww, hh, s, yy) => { const [px, pz] = at(s, 0.07); BV(ww, hh, 0.07, px, yy, pz, WHITE, ry); };
    fr(w + 0.1, 0.07, 0, y + h / 2); fr(w + 0.1, 0.07, 0, y - h / 2); fr(0.07, h + 0.1, -w / 2, y); fr(0.07, h + 0.1, w / 2, y);
    for (let i = 1; i < panes; i++) fr(0.06, h, -w / 2 + i * w / panes, y);
    fr(w, 0.06, 0, y + h * 0.22);                                                                           // the transom: the top openers above it
    for (let i = 0; i < panes; i++) { const sc = -w / 2 + (i + 0.5) * w / panes, [px, pz] = at(sc, 0.11); BV(0.08, 0.018, 0.018, px, y + h * 0.22 - 0.035, pz, 0xe8e8e4, ry, 0.006); }   // the openers' handles, on the transom
    { const [px, pz] = at(0, 0.11); BV(w * 0.6, 0.022, 0.012, px, y + h / 2, pz, 0xe8e8e4, ry, 0.005); }        // the trickle vent in the head
    { const [px, pz] = at(0, 0.1); BV(w + 0.2, 0.05, 0.14, px, y - h / 2 - 0.06, pz, WHITE, ry, 0.01); const [qx, qz] = at(0, 0.16); B(w + 0.2, 0.014, 0.016, qx, y - h / 2 - 0.09, qz, WHITE, ry); }        // the sill and its drip
  };
  // the tall block: two up the middle floor, one at the top (centred under the gable), and its sides: the top floor
  // both sides, the floor below only where nothing's against it (the name's on the car park side, the walkway's on the other)
  for (const x of [2.55, 4.95]) win(x, -14.24 - 0.02, 0, -1, 4.35, 0.95, 1.1);
  win(3.75, -14.24 - 0.02, 0, -1, 6.95, 0.9, 1.0);
  if (late()) await breath(); for (const z of [-12.6, -9.4]) { win(6.12 + 0.02, z, 1, 0, 6.95, 0.9, 1.0); win(1.4 - 0.02, z, -1, 0, 6.95, 0.9, 1.0); }
  win(1.4 - 0.02, -9.9, -1, 0, 4.35, 0.95, 1.1);
  // the hotel: four bays, the same columns on both floors, gabled dormers over the middle two; a window in each gable
  const HC = [0, 1, 2, 3].map(i => HX0 + (HX1 - HX0) * (i + 0.5) / 4);
  if (late()) await breath(); for (const x of HC) win(x, HZ0 - 0.02, 0, -1, 4.3, 1.0, 1.15);
  if (late()) await breath(); for (const x of HC.slice(0, 3)) win(x, HZ0 - 0.02, 0, -1, 1.55, 1.0, 1.15);
  for (const x of [HC[1], HC[2]]) { TB('board', 1.5, 1.4, 2.4, x, 6.55, HZ0 + 2.0); roof(x - 0.75, x + 0.75, HZ0 + 0.8, HZ0 + 3.2, 7.25, 'z', 45, 0.14, 0.14, 5.85); win(x, HZ0 + 0.8 - 0.02, 0, -1, 6.72, 0.85, 0.72); }
  if (late()) await breath(); for (const z of [-14.2, -10.9]) win(HX0 - 0.02, z, -1, 0, 4.3, 1.0, 1.15);
  win(HX0 - 0.02, (HZ0 - 8.88) / 2, -1, 0, 6.9, 0.6, 0.75, 1); win(HX1 + 0.02, -11.3, 1, 0, 6.9, 0.6, 0.75, 1);
  // the hotel's front door, in the last bay: a maroon door with a fanlight, a little canopy, the board over it
  { const x = HC[3], z = HZ0 - 0.02; B(1.06, 2.3, 0.08, x, 1.15, z - 0.02, WHITE); B(0.9, 2.05, 0.06, x, 1.03, z - 0.05, 0x7a1a2e); B(0.84, 0.28, 0.04, x, 2.15, z - 0.07, SKY);
    B(0.04, 0.04, 0.1, x + 0.32, 1.05, z - 0.1, 0xc9a24a); B(1.5, 0.08, 0.7, x, 2.55, z - 0.35, WHITE); B(1.5, 0.04, 0.66, x, 2.5, z - 0.35, BLACK);
    if (late()) await breath(); k.label('THE OYSTERFLEET HOTEL', 1.5, 0.24, [x, 2.73, z - 0.03], [0, Math.PI, 0], { bg: '#7a1a2e', fg: '#f4f0e6', border: null, size: 70 }); k.halo(x, 2.4, z - 0.4, 0.7, 0xffd890); }
  // the right wing: the big windows at the front (like the photo's), then all down its side and on the back
  if (late()) await breath(); for (const x of [7.25, 9.55]) win(x, -6.84 - 0.02, 0, -1, 4.3, 1.5, 1.35, 3);
  if (late()) await breath(); for (const z of [-4.2, -0.8, 2.6, 6.0]) win(10.68 + 0.02, z, 1, 0, 4.3, 1.3, 1.25, 2);
  win(8.4, 7.92 + 0.02, 0, 1, 4.3, 1.3, 1.25, 2);
  // the back of the pub (seen over the conservatory from the garden)
  if (late()) await breath(); for (const x of [-8.2, -5.4, -2.6, 0.2, 3.0]) win(x, 7.92 + 0.02, 0, 1, 4.3, 1.1, 1.15, 2);
  // the ground floor under the walkway: the frosted toilet windows in white frames (the hotel has its own, above)
  if (late()) await breath(); for (const x of [-3.2, -1.6]) win(x, -15.12 - 0.12, 0, -1, 2.0, 0.75, 0.6, 2, true);
  // the walkway's band of windows: wide white frames, narrow black piers between, all along the front
  if (late()) await breath(); for (let i = 0; i < 5; i++) win(HX1 + (1.4 - HX1) * (i + 0.5) / 5, WZ0 - 0.02, 0, -1, 4.12, 1.0, 0.95, 2);

  // ---------------------------------------------------------------- downpipes, the name, the plaque
  const pipe = (x, z, yTop, ox = 0, oz = -1) => { const g = new THREE.CylinderGeometry(0.04, 0.04, yTop, 10); g.translate(x, yTop / 2, z); col(g, BLACK);
    for (let y = 0.6; y < yTop; y += 1.2) { { const br = new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12); br.translate(x, y, z); col(br, BLACK); } const sk = new THREE.CylinderGeometry(0.046, 0.046, 0.05, 10); sk.translate(x, y + 0.08, z); col(sk, BLACK); }   // a collar bracket, a socket at each joint
    { const hd = new THREE.CylinderGeometry(0.09, 0.05, 0.16, 10); hd.translate(x, yTop - 0.25, z); col(hd, BLACK); }   // the hopper head at the top
    const sh = new THREE.CylinderGeometry(0.05, 0.04, 0.2, 8); sh.translate(x + ox * 0.02, 0.1, z + oz * 0.02); col(sh, BLACK); };   // (the shoe: off the wall, the pipes are set right against it)
  if (late()) await breath(); for (const [x, z, yt, ox = 0, oz = -1] of [[HX0 + 0.16, HZ0 - 0.1, 5.25], [HX1 - 0.16, HZ0 - 0.1, 5.25], [6.29, -7.01, 5.25], [10.5, -6.97, 5.25], [10.81, 7.86, 5.25, 1, 0], [-9.9, 7.98, 5.25, 0, 1]]) pipe(x, z, yt, ox, oz);
  // OYSTERFLEET / HOTEL / PUB & RESTAURANT in gold serif capitals on the tall block's side, the first floor facing the car park (left of the porch, as in the photos)
  if (late()) await breath(); { const t = canvasTex(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowOffsetY = 4; g.shadowBlur = 4;
      const gold = g.createLinearGradient(0, 0, 0, h); gold.addColorStop(0, '#f2d27a'); gold.addColorStop(0.5, '#c9a24a'); gold.addColorStop(1, '#e8c46a'); g.fillStyle = gold;
      let fs = 150; do { g.font = `700 ${fs}px Georgia, "Times New Roman", serif`; fs -= 4; } while (g.measureText('OYSTERFLEET').width > w - 40); g.fillText('OYSTERFLEET', w / 2, 130); g.font = '700 92px Georgia, serif'; g.fillText('HOTEL', w / 2, 290); g.font = '700 86px Georgia, serif'; g.fillText('PUB & RESTAURANT', w / 2, 420); });
    if (late()) await breath(); const m = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.0), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(6.12 + 0.07, 4.25, -11.0); m.rotation.y = Math.PI / 2; scene.add(m); }
  // the blue plaque, on the brick under the name
  { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1d4f9c'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 22px Georgia, serif'; ['THE OYSTERFLEET', '—', 'A HOUSE OF', 'GOOD CHEER', 'SINCE 1820'].forEach((s, i) => g.fillText(s, 128, 72 + i * 28)); });
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), new THREE.MeshLambertMaterial({ map: t })); m.position.set(5.64 + 0.15, 2.1, -11.75); m.rotation.y = Math.PI / 2; scene.add(m); }

  // ---------------------------------------------------------------- the entrance porch
  // built out from the door (on the angled corner), facing the car park. s: across the porch; d: out from the door
  { const dx0 = 4.2, dz0 = -14.16, dx1 = 5.64, dz1 = -13.2, L = Math.hypot(dx1 - dx0, dz1 - dz0), ux = (dx1 - dx0) / L, uz = (dz1 - dz0) / L, nx = uz, nz = -ux;   // (n: out of the building)
    const cx = (dx0 + dx1) / 2, cz = (dz0 + dz1) / 2, ry = Math.atan2(-uz, ux), out = Math.atan2(nx, nz), P = (s, d) => [cx + ux * s + nx * d, cz + uz * s + nz * d];
    const M = new THREE.Matrix4().makeRotationY(ry).setPosition(cx, 0, cz);      // porch space (x = s, y, z = -d) to the world
    const pb = (w, h, dd, s, y, d, c) => { const [x, z] = P(s, d); B(w, h, dd, x, y, z, c, ry); };
    const pt = (kind, w, h, dd, s, y, d) => { const [x, z] = P(s, d); TB(kind, w, h, dd, x, y, z, ry, kind === 'brick' ? 1.2 : 1.2); };
    const SW = 1.12, DP = 1.95, OAK = 0x3a2416, MAROON = 0x7a1a2e;
    // a piece in porch space (s across, y up, d out), turned and placed: g built round its own middle
    const pg = (g, s, y, d, c) => { g.translate(s, y, -d); g.applyMatrix4(M); col(g, c); };
    const ye = 2.62, yr = 3.72, ov = 0.28, half = SW + 0.3, d0 = -0.1, d1 = DP + ov, k2 = (yr - ye) / half, th = Math.atan(k2);
    // the floor: red quarry tiles on a slab, a step down to the pavement in front
    pb(2 * SW + 0.22, 0.06, DP + 0.02, 0, 0.03, (DP + 0.02) / 2, 0x7a3326); pb(2 * SW + 0.3, 0.03, 0.28, 0, 0.015, DP + 0.16, 0x8a8680);
    // brick dwarf walls on the slab, down both sides and across the front either side of the doorway, under a rounded coping
    for (const s of [-SW, SW]) { pt('brick', 0.22, 0.86, DP - 0.25, s, 0.49, 0.05 + (DP - 0.25) / 2); BV(0.28, 0.06, DP - 0.25, ...P(s, 0.05 + (DP - 0.25) / 2).flatMap((v, i) => i ? [0.95, v] : [v]), 0xc8c0b2, ry, 0.02); }
    for (const sg of [-1, 1]) { const a = 0.57, b = SW + 0.11, s = sg * (a + b) / 2; pt('brick', b - a, 0.86, 0.22, s, 0.49, DP - 0.09);
      BV(b - a + 0.03, 0.06, 0.28, ...P(s + sg * 0.015, DP - 0.09).flatMap((v, i) => i ? [0.95, v] : [v]), 0xc8c0b2, ry, 0.02); }
    // the oak frame: corner and middle posts on the coping, door posts to the floor, a head beam over the front, deep
    // plates down the sides carrying the rafters, curved knee braces in the corners and either side of the doorway
    for (const s of [-SW, SW]) { for (const d of [0.12, DP / 2, DP - 0.06]) { pg(bev(0.14, 1.26, 0.14, 0.012), s, 1.61, d, OAK); pg(bev(0.17, 0.05, 0.17, 0.01), s, 1.005, d, OAK); } }
    for (const s of [-0.5, 0.5]) { pg(bev(0.14, 2.18, 0.14, 0.012), s, 1.15, DP - 0.06, OAK); pg(bev(0.152, 0.12, 0.152, 0.01), s, 0.12, DP - 0.06, OAK); }
    pg(bev(2 * SW + 0.14, 0.18, 0.16, 0.012), 0, 2.33, DP - 0.06, OAK);
    for (const [s, sg] of [[-SW, 1], [SW, -1], [-0.5, 1], [0.5, -1]]) { const g = bev(0.36, 0.07, 0.08, 0.01); g.rotateZ(sg * Math.PI / 4); pg(g, s + sg * 0.17, 2.1, DP - 0.06, OAK); }
    for (const s of [-SW, SW]) pg(bev(0.16, 0.46, DP - 0.17, 0.012), s, 2.47, 0.05 + (DP - 0.17) / 2, OAK);
    const inTall = (s, y, d) => { const [x, z] = P(s, d); return solidAt(x, Math.max(y, Y0 + 0.06), z, null); };      // (the porch's back runs in under the tall block's first floor)
    { const rb0 = clear(0, d1 - 0.07, (d) => !inTall(0, yr - 0.05, d))[0] || [0, d1 - 0.07]; pg(new THREE.BoxGeometry(0.05, 0.16, rb0[1] - rb0[0]), 0, yr - 0.11, (rb0[0] + rb0[1]) / 2, OAK); }
    for (const sg of [-1, 1]) for (let d = 0.12; d < d1 - 0.1; d += 0.42) { const a = 0.03, b = half - 0.07; if ([a, (a + b) / 2, b].some(q => inTall(sg * q, yr - k2 * q, d))) continue; const Lr = (b - a) / Math.cos(th), g = new THREE.BoxGeometry(Lr, 0.12, 0.05);
      g.rotateZ(-sg * th); const sm = sg * (a + b) / 2, ym = yr - k2 * (a + b) / 2 - 0.065 / Math.cos(th); pg(g, sm, ym, d, OAK); }
    // the leaded windows, arched at the top, between the posts: either side of the door and two down each side
    const lead = leadedTex(), lm = new THREE.MeshLambertMaterial({ map: lead, side: THREE.DoubleSide });
    const lw = (s, d, w, face) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.18), lm); const [x, z] = P(s, d); m.position.set(x, 1.6, z); m.rotation.y = face; scene.add(m); };
    lw(-(SW + 0.5) / 2, DP - 0.09, SW - 0.07 - 0.57, out); lw((SW + 0.5) / 2, DP - 0.09, SW - 0.07 - 0.57, out);
    for (const s of [-SW, SW]) for (const [a, b] of [[0.19, DP / 2 - 0.07], [DP / 2 + 0.07, DP - 0.13]]) lw(s, (a + b) / 2, b - a, out + (s < 0 ? -Math.PI / 2 : Math.PI / 2));
    // window boxes of flowers on the front coping, trailing stems over their fronts; hanging baskets off the corner posts
    const flowers = (x, z, y, n, r, ws, wd) => { for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(r * (0.6 + rnd() * 0.6), 0).rotateY(rnd() * 6).rotateX(rnd() * 6), a = (rnd() - 0.5) * 2 * ws, b = (rnd() - 0.5) * 2 * wd; g.translate(x + ux * a + nx * b, y + rnd() * 0.05, z + uz * a + nz * b); col(g, [0xe8457a, 0xf4f4f4, 0x9b4fd1, 0xd8243a, 0xffb3d1, 0xffd400][Math.floor(rnd() * 6)]); }
      for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(r * (0.8 + rnd() * 0.5), 0).rotateY(rnd() * 6).rotateX(rnd() * 6), a = (rnd() - 0.5) * 2 * ws, b = (rnd() - 0.5) * 2 * wd; g.translate(x + ux * a + nx * b, y - 0.02 + rnd() * 0.04, z + uz * a + nz * b); col(g, [0x2e6b2a, 0x3f8a32, 0x245a22][Math.floor(rnd() * 3)]); } };
    for (const sg of [-1, 1]) { const s = sg * (0.57 + SW - 0.07) / 2, w = SW - 0.07 - 0.57 - 0.006; pg(bev(w, 0.16, 0.2, 0.012), s, 1.06, DP + 0.08, 0x2a2a2a); pg(new THREE.BoxGeometry(w - 0.04, 0.01, 0.16), s, 1.135, DP + 0.08, 0x3a2a1c);
      const [x, z] = P(s, DP + 0.08); flowers(x, z, 1.12, 16, 0.045, w / 2 - 0.05, 0.06);
      for (let i = 0; i < 5; i++) { const hh = 0.25 + rnd() * 0.15, g = new THREE.CylinderGeometry(0.012, 0.008, hh, 4); pg(g, s - 0.2 + i * 0.1, 1.14 - hh / 2 + 0.01, DP + 0.185, 0x3f8a32); } }
    for (const sg of [-1, 1]) { const s = sg * (SW + 0.07 + 0.18); pg(new THREE.BoxGeometry(0.36, 0.03, 0.03), s, 2.15, DP - 0.06, BLACK);
      pg(new THREE.BoxGeometry(0.03, 0.06, 0.1), sg * (SW + 0.085), 2.15, DP - 0.06, BLACK);      // (its back plate on the post)
      const bs = sg * (SW + 0.34); pg(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), bs, 2.035, DP - 0.06, 0x222222);
      const bk = new THREE.SphereGeometry(0.18, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); pg(bk, bs, 1.935, DP - 0.06, 0x2a1a10);
      const [x, z] = P(bs, DP - 0.06); flowers(x, z, 1.94, 14, 0.05, 0.1, 0.1); }
    // half-barrel planters of pink flowers either side of the door, out on the pavement
    for (const s of [-SW - 0.42, SW + 0.42]) { const [x, z] = P(s, DP + 0.35); k.cyl(0.3, 0.25, 0.55, x, 0.28, z, 0x5a3a22, 14); for (const y of [0.1, 0.46]) k.cyl(0.305, 0.3, 0.04, x, y, z, 0x2a2a2a, 14);
      flowers(x, z, 0.55, 18, 0.07, 0.17, 0.17); blk(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.6); }
    // the doors: pinned back open against the door posts, inside: panelled oak, glazed above, brass plates and handles
    for (const sg of [-1, 1]) { const s = sg * 0.47, dm = DP - 0.13 - 0.23;
      pg(bev(0.045, 2.0, 0.46, 0.006), s, 1.06, dm, 0x5a3418); for (const dd of [-0.2, 0, 0.2]) { const [x, z] = P(s, dm + dd); k.blockers.push({ x0: x - 0.04, x1: x + 0.04, z0: z - 0.04, z1: z + 0.04, y1: 2.06, pad: 0.15 }); }   // (the leaf is solid: a row of posts; a slim margin for the squad's paths, nav.js, or the doorway closes)
      for (const f of [-1, 1]) { pg(new THREE.BoxGeometry(0.004, 0.62, 0.32), s + f * 0.0245, 1.62, dm, 0x8ea6ba); pg(bev(0.01, 0.62, 0.3, 0.004), s + f * 0.026, 0.62, dm, 0x6a4020);
        pg(new THREE.BoxGeometry(0.006, 0.18, 0.06), s + f * 0.025, 1.05, dm - 0.17, 0xc9a24a); } }
    // the ENTRANCE board on the head beam; the lantern under the gable, hung from the ridge board on a rod
    pb(2 * SW - 0.1, 0.2, 0.04, 0, 2.52, DP - 0.04, MAROON);
    if (late()) await breath(); { const [x, z] = P(0, DP - 0.015); k.label('ENTRANCE', 1.6, 0.17, [x, 2.52, z], [0, out, 0], { bg: '#7a1a2e', fg: '#f4f0e6', border: null, size: 110 }); }
    if (late()) await breath(); { const d = DP * 0.55; pg(new THREE.BoxGeometry(0.18, 0.03, 0.18), 0, 2.035, d, BLACK); pg(bev(0.15, 0.22, 0.15, 0.01), 0, 2.16, d, BLACK); pg(new THREE.BoxGeometry(0.12, 0.17, 0.12), 0, 2.16, d, 0xffe8a8);
      pg(new THREE.ConeGeometry(0.13, 0.1, 4).rotateY(Math.PI / 4), 0, 2.32, d, BLACK); pg(new THREE.CylinderGeometry(0.008, 0.008, yr - 0.19 - 2.37, 5), 0, (yr - 0.19 + 2.37) / 2, d, BLACK);
      const [x, z] = P(0, d); k.halo(x, 2.16, z, 0.8, 0xffd890); }
    // the roof: a little gable of orange tiles on exposed rafters and a ridge board, white bargeboards with a bead and a
    // finial, gutters both sides, half-round ridge tiles; the big maroon "Hotel & Pub" sign filling the front
    const toW = (s, y, d) => { const v = new THREE.Vector3(s, y, -d).applyMatrix4(M); return [v.x, v.y, v.z]; };
    for (const sg of [-1, 1]) poly('tile', [toW(sg * half, ye, d0), toW(sg * half, ye, d1), toW(0, yr, d1), toW(0, yr, d0)].map((p, i) => p), (p) => { const v = new THREE.Vector3(...p).sub(new THREE.Vector3(cx, 0, cz)); return [v.dot(new THREE.Vector3(nx, 0, nz)) / 1.2, (p[1] - ye) / 0.7 / 1.2 * 1.6]; });
    const sl = Math.hypot(half, yr - ye);
    for (const sg of [-1, 1]) for (const [hh, dd, yo2, c] of [[0.26, 0.06, -0.1, WHITE], [0.035, 0.085, -0.26, WHITE]]) { const g = hh > 0.1 ? new THREE.BoxGeometry(sl + 0.08, hh, dd) : bev(sl + 0.08, hh, dd, 0.012); g.rotateZ(sg * -th); pg(g, sg * half / 2, (ye + yr) / 2 + yo2, d1 + 0.01, c); }
    pg(turned(FINIAL, 8), 0, yr + 0.08, d1 + 0.03, WHITE);
    { const RZ = new THREE.Matrix4().makeRotationY(Math.PI / 2), put = (g, c) => { g.applyMatrix4(RZ); g.applyMatrix4(M); col(g, c); };      // (the eave frame's a = d, c = s)
      for (const sg of [-1, 1]) eave(put, 0.04, d1, sg * half, sg, ye, true, true);
      const r0 = (clear(0.02, d1, (d) => !inTall(0, yr - 0.03, d))[0] || [0.02, d1])[0], rg = halfRound(0.07, d1 - r0, 1, false); rg.translate((d1 + r0) / 2, yr - 0.01, 0); put(rg, 0x8a3a20);
      for (let d = r0 + 0.45; d < d1 - 0.1; d += 0.45) { const c2 = halfRound(0.076, 0.03, 1); c2.translate(d, yr - 0.01, 0); put(c2, 0x7e341c); } }
    // the sign: a maroon triangle with a white edge, the O, "Hotel & Pub"
    { const t = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#7a1a2e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f0e6'; g.lineWidth = 10; g.beginPath(); g.moveTo(14, h - 8); g.lineTo(w / 2, 10); g.lineTo(w - 14, h - 8); g.closePath(); g.stroke();
        oLogo(g, w / 2, 130, 44); g.fillStyle = '#f4f0e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 52px "Trebuchet MS", Arial, sans-serif'; g.fillText('Hotel & Pub', w / 2, 212); });
      const sw2 = half - 0.08, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-sw2, ye + 0.02, 0, sw2, ye + 0.02, 0, 0, yr - 0.08, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); const [x, z] = P(0, DP + 0.14); m.position.set(x, 0, z); m.rotation.y = out; scene.add(m); }
    // you walk round it and through it, not into its walls
    const wallBlk = (s0, d0b, s1, d1b) => { for (let f = 0; f <= 1.0001; f += 0.1) { const [x, z] = P(s0 + (s1 - s0) * f, d0b + (d1b - d0b) * f); blk(x - 0.13, z - 0.13, x + 0.13, z + 0.13, 2.4); } };
    wallBlk(-SW, 0.05, -SW, DP); wallBlk(SW, 0.05, SW, DP); wallBlk(-SW, DP - 0.09, -0.68, DP - 0.09); wallBlk(0.68, DP - 0.09, SW, DP - 0.09);      // (the doorway clear of them: the bots path through it)
    // the maroon A-board out on the pavement, to the left of the porch
    { const [x, z] = P(-SW - 1.05, 1.0), ab = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#7a1a2e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f0e6'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
        oLogo(g, w / 2, 90, 40); g.fillStyle = '#f4f0e6'; g.textAlign = 'center'; g.font = '400 34px "Trebuchet MS", Arial'; g.fillText('Hotel & Pub', w / 2, 172); g.font = '700 22px Arial'; ['FOOD SERVED DAILY', '12 – 9PM', '', 'SUNDAY ROASTS', 'RONNIE: ONE (1) EACH'].forEach((s, i) => g.fillText(s, w / 2, 222 + i * 30)); });
      for (const sg of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.85), new THREE.MeshLambertMaterial({ map: ab, side: THREE.DoubleSide })); m.position.set(x + nx * sg * 0.12, 0.47, z + nz * sg * 0.12); m.rotation.set(0, out, 0); m.rotateX(sg * 0.14); scene.add(m); }
      blk(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.9); }
  }

  // ---------------------------------------------------------------- right of the porch: the side door, its railing, the signs
  { const z = -14.16 - 0.12, x = 2.95;
    B(0.92, 2.05, 0.06, x, 1.03, z - 0.01, 0x5a3418); B(1.02, 2.15, 0.08, x, 1.07, z, 0x3a2416);
    for (const yy of [0.5, 1.45]) B(0.7, 0.6, 0.02, x, yy, z - 0.045, 0x6a4020); B(0.14, 0.04, 0.04, x - 0.35, 1.05, z - 0.06, 0xc9a24a);
    k.label('PRIVATE · STAFF ONLY', 0.5, 0.3, [3.72, 1.55, z - 0.04], [0, Math.PI, 0], { bg: '#7a1a2e', fg: '#f4f0e6', border: null, size: 54 });
    { const a = -3 * Math.PI / 4; k.label('THE LIGHTHOUSE BAR\nSPORTS · POOL · DARTS\nALL WELCOME', 1.0, 0.62, [1.21, 1.7, -13.31], [0, a, 0], { bg: '#fbfaf6', fg: '#1b3a5a', border: '#8a8a8a', size: 46 }); }
    // the black railing out from the wall beside the door
    for (let zz = z - 0.12; zz >= -15.0; zz -= 0.3) { const g = new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6); g.translate(2.3, 0.5, zz); col(g, BLACK); }
    B(0.04, 0.04, 0.75, 2.3, 1.0, -14.65, BLACK); B(0.03, 0.03, 0.75, 2.3, 0.55, -14.65, BLACK);
    blk(2.22, -15.05, 2.38, -14.28, 1.1);
    // a hanging basket by the downpipe
    { const bx = 5.8, bz = -11.15; B(0.4, 0.04, 0.04, bx + 0.1, 2.3, bz, BLACK); const bk = new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bk.translate(bx + 0.25, 1.98, bz); col(bk, 0x2a1a10); B(0.01, 0.3, 0.01, bx + 0.25, 2.13, bz, 0x222222);
      for (let i = 0; i < 22; i++) { const g = new THREE.IcosahedronGeometry(0.045, 0); g.rotateY(rnd() * 6); g.translate(bx + 0.25 + (rnd() - 0.5) * 0.3, 1.97 + rnd() * 0.08, bz + (rnd() - 0.5) * 0.35); col(g, [0xe8457a, 0xf4f4f4, 0x9b4fd1, 0x2e6b2a, 0x3f8a32][Math.floor(rnd() * 5)]); } }
  }

  if (late()) await breath(); for (const f of later) { if (late()) await breath(); f(); }      // (the roofs, now every block's known)

  // ---------------------------------------------------------------- finish: one mesh per material
  for (const [kind, map] of [['brick', BRICK], ['board', BOARD], ['tile', TILE]]) { if (!tex[kind].length) continue;
    map.wrapS = map.wrapT = THREE.RepeatWrapping; const g = mergeGeometries(tex[kind].map(x => x.index ? x.toNonIndexed() : x), false);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map, side: kind === 'board' || kind === 'tile' ? THREE.DoubleSide : THREE.FrontSide })); scene.add(m); }
  return { BRICK };
}
