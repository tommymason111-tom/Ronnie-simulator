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
import { part } from '../geo.js'; import { mergeGeometries } from './three.js';
import { canvasTex } from './kit.js';
import { bev } from './surface.js';
import { shell, WHITE } from './oysterShell.js';
import { REST_WIN } from './oysterRestaurant.js';
import { late, breath } from '../breath.js';
import { fleetLook } from './fleetlook.js';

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
    g.fillStyle = '#bbb1a2'; g.fillRect(0, 0, w, h);                    // the mortar: pale, a bit grey
    const ch = 32, bw = 92, cols = ['#be9168', '#c79a72', '#b3845c', '#cda37a', '#a9734f', '#bf9368', '#cdab84', '#a06a4a', '#c3976b', '#b8865f'];      // (a sandy brown stock brick, as the photos have it in daylight)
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
    for (let i = 0; i < n; i++) { const y = i * bh, base = 97 + Math.floor(rnd() * 20);      // (black stain gone thin and grey in the weather: the sun shows every board. Any darker and it's a hole)
     
      g.fillStyle = `rgb(${base + 2},${base + 1},${base})`; g.fillRect(0, y, w, bh);
      // a feather-edged board: thin where it tucks under the one above, thick at its foot, which stands proud of the next
      for (let yy = 0; yy < bh; yy++) { hg.fillStyle = grey(0.18 + 0.62 * Math.pow(yy / (bh - 1), 0.9)); hg.fillRect(0, y + yy, w, 1); }
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '142,138,132' : '40,39,40'},${0.15 + rnd() * 0.2})`; g.fillRect(rnd() * w, y + 3 + rnd() * (bh - 8), 20 + rnd() * 60, 1); }   // grain
      for (let k = 0; k < 26; k++) { hg.fillStyle = `rgba(0,0,0,${0.05 + hr() * 0.08})`; hg.fillRect(hr() * w, y + 3 + hr() * (bh - 8), 20 + hr() * 70, 1); }       // (the grain, raised by the weather)
      g.fillStyle = 'rgba(158,156,152,0.6)'; g.fillRect(0, y, w, 2);               // the top edge catching the light
      g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(0, y + bh - 4, w, 4);        // the shadow under the overlap
      if (rnd() < 0.5) { const jx = rnd() * w; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(jx, y, 2, bh); hg.fillStyle = grey(0.1); hg.fillRect(jx, y, 2, bh); }   // a butt joint now and then
    }
  });
  t.userData.nrm = nrmFrom(hc, 1.6); return t;
}
export function tileTex(dull = null) {
  const [hc, hg] = hCanvas(256, 256, 0.1);
  const t = canvasTex(256, 256, (g, w, h) => {
    const rows = 12, rh = h / rows, tw = 34, cols = dull || ['#a0705a', '#aa7a63', '#93644f', '#b08470', '#87594a', '#a4745e', '#966a56', '#9c7764'];
    g.fillStyle = '#51392e'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let x = -((r % 2) * tw / 2); x < w; x += tw) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x + 1, r * rh, tw - 2, rh - 1);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, r * rh + rh - 4, tw - 2, 3);                  // the shadow at the bottom of each tile
      if (rnd() < 0.24) { g.fillStyle = rnd() < 0.5 ? 'rgba(140,136,96,0.34)' : 'rgba(50,40,34,0.3)'; g.beginPath(); g.arc(x + rnd() * tw, r * rh + rnd() * rh, 2 + rnd() * 4, 0, 7); g.fill(); }   // a bit of lichen
      // the tile in relief: rising down the course to its lapped foot, cambered across, a little twist of its own
      const tilt = (hr() - 0.5) * 0.08, y0 = Math.floor(r * rh);
      for (let yy = 0; yy < Math.ceil(rh) - 1; yy++) for (let c = 0; c < tw - 2; c += 2) { const a = c / (tw - 3); hg.fillStyle = grey(0.25 + 0.5 * yy / rh + 0.12 * Math.sin(Math.PI * a) + tilt * (a - 0.5)); hg.fillRect(x + 1 + c, y0 + yy, 2, 1); }
    }
  });
  t.userData.nrm = nrmFrom(hc, 1.8); return t;
}
// the porch's stained glass: an arched light, a border of blue panes round it, clear glass in lead squares, and a round of white, green and plum near the top (the owner's pictures)
function stainedTex() {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#221915'; g.fillRect(0, 0, w, h); const m = 8, top = 10, R = w / 2 - m, cy = top + R, arch = (q) => { g.beginPath(); g.moveTo(m + q, h - m - q * 0.4); g.lineTo(m + q, cy); g.arc(w / 2, cy, R - q, Math.PI, 0); g.lineTo(w - m - q, h - m - q * 0.4); g.closePath(); };
    g.save(); arch(0); g.clip(); { const q = g.createLinearGradient(0, 0, w * 0.4, h); q.addColorStop(0, '#1c1f6e'); q.addColorStop(0.5, '#24359c'); q.addColorStop(1, '#2b2470'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${i % 3 ? '60,90,220' : '20,10,60'},${0.1 + rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 40, 20 + rnd() * 50); } }
    const b = 34; g.save(); arch(b); g.clip(); { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#4c5c62'); q.addColorStop(0.35, '#39464c'); q.addColorStop(0.62, '#6c7a80'); q.addColorStop(0.72, '#3a444a'); q.addColorStop(1, '#2c3338'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,205,212,0.35)'; g.beginPath(); g.moveTo(20, 300); g.quadraticCurveTo(130, 250, 250, 318); g.lineTo(250, 336); g.quadraticCurveTo(120, 280, 20, 330); g.fill(); g.fillStyle = 'rgba(30,60,40,0.4)'; g.fillRect(0, 350, w, 60); }
    const r = 76, ry = 86, yc = cy + 22, qd = [[-1, -1, '#cfd8d2'], [0, -1, '#3a1d3a'], [0, 0, '#22409a'], [-1, 0, '#1f4a36']]; g.save(); g.beginPath(); g.ellipse(w / 2, yc, r, ry, 0, 0, 7); g.clip(); for (const [x, y, c] of qd) { g.fillStyle = c; g.fillRect(w / 2 + x * r, yc + y * ry, r, ry); } g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, yc + 24, w, 14); g.restore();
    g.restore();
    // the lead: pale where the light's on it
    g.strokeStyle = '#8f999c'; g.lineWidth = 3.4; const ln = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }; arch(b); g.stroke(); g.beginPath(); g.ellipse(w / 2, yc, r, ry, 0, 0, 7); g.stroke(); ln(w / 2, top, w / 2, h - m); ln(m, yc, w - m, yc); for (const x of [w / 2 - 44, w / 2 + 44]) ln(x, yc + ry * 0.8, x, h - m); for (let y = yc + 96; y < h - 20; y += 78) ln(m, y, w - m, y); ln(m, h - m - 20, w - m, h - m - 20);
    for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; ln(w / 2 + Math.cos(a) * (R - b), cy + Math.sin(a) * (R - b), w / 2 + Math.cos(a) * R, cy + Math.sin(a) * R); } g.restore();
    g.strokeStyle = '#1b1310'; g.lineWidth = 7; arch(-2); g.stroke();
  });
}
// the O logo: a white circle-and-swirl "O"
function oLogo(g, cx, cy, r, col = '#fff') { g.save(); g.translate(cx, cy); g.transform(1, 0, -0.12, 1, 0, 0); g.strokeStyle = col; g.fillStyle = col;
  const ring = (w0, w1) => { for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, b = (i + 1.3) / 72 * Math.PI * 2, t = 0.5 - 0.5 * Math.cos(a - Math.PI * 0.05); g.lineWidth = r * (w0 + (w1 - w0) * t); g.beginPath(); g.ellipse(0, 0, r * 0.62, r, 0, a, b); g.stroke(); } }; ring(0.035, 0.13);      // (thicker down its left side)
  g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(r * 0.44, -r * 0.94); g.quadraticCurveTo(-r * 0.1, -r * 0.9, -r * 0.14, -r * 0.3); g.quadraticCurveTo(-r * 0.15, r * 0.05, -r * 0.05, r * 0.22); g.stroke(); g.restore(); }

// ---- WHERE IT ALL STANDS (metres, the pub's own coordinates; worked out from the owner's pictures taken from the car park, 2027-01-02: where each one was taken from and every corner in it
// found together, so they all agree to about 1% of the picture's width; tests/oysterfront.test.mjs holds the sizes. What's indoors is as it was, 5.7 m longer to the back than the real one)
// their notices: a pink board with the rest small under it; the yellow triangle on the electric cupboard
let PT = null; const politeTex = () => PT ??= canvasTex(450, 320, (g, w, h) => { g.fillStyle = '#f4eef1'; g.fillRect(0, 0, w, h); g.fillStyle = '#d98fb2'; g.fillRect(8, 8, w - 16, 142); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fbf3f7'; g.font = '800 68px Arial, sans-serif'; g.fillText('POLITE', w / 2, 47); g.fillText('NOTICE', w / 2, 113); g.fillStyle = '#4d4a5c'; g.font = '700 32px Arial, sans-serif'; ['PARKING IS RESTRICTED', 'FOR PATRONS OF THE', 'OYSTERFLEET ONLY'].forEach((t, i) => g.fillText(t, w / 2, 186 + i * 44, w - 30)); });
const voltsTex = () => canvasTex(128, 212, (g, w, h) => { g.fillStyle = '#f6f3e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c71c'; g.fillRect(5, 5, w - 10, 132); g.strokeStyle = '#1a1812'; g.lineJoin = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, 24); g.lineTo(112, 120); g.lineTo(16, 120); g.closePath(); g.stroke(); g.fillStyle = '#1a1812'; g.beginPath(); g.moveTo(70, 50); g.lineTo(50, 86); g.lineTo(63, 86); g.lineTo(56, 112); g.lineTo(80, 76); g.lineTo(66, 76); g.closePath(); g.fill(); g.textAlign = 'center'; g.font = '800 24px Arial, sans-serif'; g.fillText('DANGER', w / 2, 166); g.font = '700 15px Arial, sans-serif'; g.fillText('HIGH VOLTAGE', w / 2, 192); });
// (the shelter's clear plastic sheets, gone a bit cloudy: the garden's greens and the seats' brown through them)
const perspexTex = () => canvasTex(256, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#7d8284'); s.addColorStop(0.45, '#8d8c82'); s.addColorStop(0.75, '#6f685c'); s.addColorStop(1, '#4c4844'); g.fillStyle = s; g.fillRect(0, 0, w, h); for (const [x, y, rx, ry, c] of [[30, 70, 34, 30, '150,92,88'], [84, 84, 26, 22, '120,132,88'], [150, 82, 44, 26, '140,128,86'], [214, 70, 30, 34, '64,62,60'], [120, 20, 70, 16, '176,182,184'], [226, 18, 44, 14, '160,166,168']]) { g.save(); g.translate(x, y); g.scale(rx / 40, ry / 40); const q = g.createRadialGradient(0, 0, 4, 0, 0, 40); q.addColorStop(0, `rgba(${c},0.75)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-40, -40, 80, 80); g.restore(); } g.fillStyle = 'rgba(40,38,36,0.5)'; g.fillRect(w * 0.52, 0, 5, h); g.strokeStyle = 'rgba(232,236,238,0.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(206, 0); g.lineTo(176, h); g.moveTo(60, 0); g.lineTo(38, h); g.stroke(); });
export const HOTEL = { x: [8.18, -3.42, -15.02, -26.62], n: -42.14, s: -26.57, arch: [-12.24, -8.24] };      // its three blocks' sides, the front wall, the back one; the way through under the middle one
export const ANNEX = { x0: -33.62, x1: -26.62, z0: -40.1, z1: -29.1 };
export const PUB = { ne: { x0: 0, x1: 6.28, z0: -15.29, z1: 2.74 }, nw: { x0: -6.55, x1: 0, z0: -15.29, z1: 2.74 }, wing: { x0: 6.28, x1: 10.84, z0: -12.22, z1: 2.34 }, bridge: [3.95, 5.69], yb: 3.2, porch: { a: 9.31, b: -15.11, az: -13.92, bx: 7.9 } };      // the two tall blocks, the wing on the car park, the bridge's sides; where the boards start; the porch's two fronts and where the doorway cuts its corner off
const Y0 = PUB.yb;

export async function buildExterior(k, scene, { blk, brick = null }) {
  if (late()) await breath(); const LOOK = await fleetLook() || {}, BRICK = brick || LOOK.brick || photoBrickTex(), BOARD = LOOK.boards || boardTex(), TILE = LOOK.tiles || tileTex();
  const sh = shell(k, scene, { brick: BRICK, board: BOARD, tile: TILE, porch: LOOK.porch || BRICK, dark: () => tileTex(['#6a5244', '#735a4a', '#604a3e', '#7a6252', '#584438']) }), { col, B, BV, TB, roof, hipped, flat, win, gothic, oriel, door, pipe, solar, face, beam, tube } = sh;
  const BLACK = 0x55575b, BK = 0x34353a, CORNER = 0x67686b, air = (x0, x1, y0, y1, z0, z1) => k.colliders.push({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) });
  const wallUV = (q) => [(q[0] + q[2]) / 1.2, q[1] / 1.2];
  const wallX = (kind, x0, x1, y0, y1, z, nz) => face(kind, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], wallUV, [0, 0, nz]), wallZ = (kind, z0, z1, y0, y1, x, nx) => face(kind, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], wallUV, [nx, 0, 0]);
  // (where the boards stop and the brick starts: a black board along the foot of them, standing off the brick)
  const foot = (x0, z0, x1, z1, y = 3.0) => { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0); B(X ? Math.abs(x1 - x0) + 0.05 : 0.05, 0.05, X ? 0.06 : Math.abs(z1 - z0) + 0.06, (x0 + x1) / 2, y, (z0 + z1) / 2, 0x58595c); };

  // ---------------------------------------------------------------- THE PUB: two tall blocks side by side, three floors under two steep roofs (an M from the front and the back)
  const NE = PUB.ne, NW = PUB.nw, YB = PUB.yb, RD = [0x86664a, 0x6e5440];      // (the ridge tiles gone brown with moss)
  const rNE = roof({ ax: 'z', a0: NE.z0, a1: NE.z1, c0: NE.x0, c1: NE.x1, e0: 9.15, ry: 12.2, o: 0.19, og: 0.16, box: true, rd: RD, walls: YB - 0.02, sides: [0, 1], eaves: [0, 1] });
  const rNW = roof({ ax: 'z', a0: NW.z0, a1: NW.z1, c0: NW.x0, c1: NW.x1, e0: 9.15, ry: 12.2, o: 0.19, og: 0.16, box: true, rd: RD, walls: YB - 0.02, sides: [1, 0], eaves: [1, 0] });
  if (late()) await breath(); const fl = { flat: true }; solar(rNE, 1, -14.9, 2.28, 4, 2, fl); solar(rNE, 1, -3.35, 2.28, 3, 2, fl); solar(rNW, 1, -14.75, 2.28, 6, 2, fl); solar(rNW, 1, -3.0, 2.28, 3, 2, fl);
  for (const [x, z] of [[NE.x1, NE.z0], [NW.x0, NW.z0], [NW.x0, NW.z1], [NE.x1, NE.z1]]) B(0.07, 6.0, 0.07, x + (x > 0 ? -0.01 : 0.01), YB + 3.0, z + (z > 0 ? -0.01 : 0.01), CORNER);      // (the corner boards)
  foot(NW.x0, NW.z0, NE.x1, NE.z0, YB); foot(NE.x1, NE.z0, NE.x1, PUB.wing.z0, YB); foot(NW.x0, NW.z0, NW.x0, -8.9, YB);
  // the front, flat right across both: the right block's narrow ones, two wide ones at the top of the left one and two under them; round the corner over the porch, one above the other
  win(4.79, NE.z0, 0, -1, 8.28, 0.86, 1.14, 1, { open: [0], top: 0.42 }); win(1.15, NE.z0, 0, -1, 8.1, 0.86, 1.14, 1); win(1.15, NE.z0, 0, -1, 5.0, 0.86, 1.14, 1, { open: [0] });
  for (const x of [-1.75, -4.75]) { win(x, NW.z0, 0, -1, 8.1, 2.0, 1.12, 3, { open: x < -3 ? [0] : [2] }); win(x + 0.35, NW.z0, 0, -1, 5.0, 1.05, 1.12, 2, { open: [1] }); }
  win(NE.x1, -13.575, 1, 0, 8.4, 1.72, 1.1, 2, { open: [0], top: 0.45 }); win(NE.x1, -13.575, 1, 0, 5.05, 1.72, 1.14, 2, { open: [1], top: 0.45 });
  win(NW.x0, -12.6, -1, 0, 7.9, 0.9, 1.05, 1); win(NW.x0, 6.4, -1, 0, 7.9, 0.9, 1.05, 1, { open: [0] }); win(NW.x0, 7.0, -1, 0, 4.9, 0.6, 0.6, 1);
  if (late()) await breath();      // the back, over the flat roofs
  win(-4.35, NW.z1, 0, 1, 7.95, 2.1, 1.12, 3, { open: [] }); win(-1.5, NW.z1, 0, 1, 8.0, 1.0, 0.72, 1, { open: [0] }); win(-5.55, NW.z1, 0, 1, 4.95, 0.85, 1.25, 1);
  win(4.85, NE.z1, 0, 1, 7.95, 2.0, 1.12, 3, { open: [] }); win(2.2, NE.z1, 0, 1, 8.0, 1.0, 0.72, 1); win(5.5, NE.z1, 0, 1, 4.95, 0.75, 1.2, 1);
  // the ground floor at the front: one straight wall of brick from the porch right along under the bridge to the toilets' black boards, its two little windows propped open, the thick black downpipe from the
  // valley between the two roofs, and the steakhouse's board with a lamp over each end of it
  { const z = NE.z0, W = 0.13, xs = NE.x1, xw = -3.55; TB('brick', xs - xw, YB, W, (xs + xw) / 2, YB / 2, z + W / 2 + 0.01); for (const x of [-0.86, -2.8]) win(x, z, 0, -1, 1.95, 0.72, 0.95, 1, { open: [0], top: 0.55 });
    { const px = 0.02; tube([px, 0, z - 0.09], [px, 9.0, z - 0.09], 0.055, BLACK, 10); for (const y of [0.5, 1.7, 2.9, 4.4, 5.9, 7.4]) { const g = new THREE.CylinderGeometry(0.068, 0.068, 0.07, 10); g.translate(px, y, z - 0.09); col(g, BLACK); B(0.16, 0.03, 0.08, px, y, z - 0.04, BLACK); } }
    BV(2.42, 1.18, 0.05, 2.02, 2.2, z - 0.03, 0x2c2c2f, 0, 0.012); { const t = canvasTex(768, 374, (g, w, h) => { g.fillStyle = '#45444a'; g.fillRect(0, 0, w, h); const gd = g.createLinearGradient(0, 60, 0, 190); gd.addColorStop(0, '#a8946e'); gd.addColorStop(1, '#86704c'); g.fillStyle = gd; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 150px "Times New Roman", Georgia, serif'; g.fillText("Angela's", w / 2, 130); g.font = '400 30px "Times New Roman", Georgia, serif'; g.letterSpacing = '9px'; g.fillText('STEAKHOUSE RESTAURANT', w / 2, 236); g.letterSpacing = '0px'; g.strokeStyle = '#a67c46'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.3, 282); g.lineTo(w * 0.7, 282); g.stroke(); }), m = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.14), new THREE.MeshLambertMaterial({ map: t })); m.position.set(2.02, 2.2, z - 0.06); m.rotation.y = Math.PI; scene.add(m); }
    for (const x of [1.25, 2.8]) { tube([x, 2.95, z], [x, 3.02, z - 0.34], 0.012, 0x141414); const g = new THREE.CylinderGeometry(0.05, 0.11, 0.16, 12, 1, true); g.rotateX(-0.7); g.translate(x, 2.96, z - 0.4); col(g, 0x141414); }
    // the way in to the rooms: a dark door up a step, its maroon plate, a lamp over it, the entry phone and a notice beside it, a white pipe
    door(4.75, z, 0, -1, { w: 0.98, h: 2.06, c: 0x54443c, frame: 0x3c312b, step: 0.05, plank: 4 }); k.label('HOTEL\nRESIDENTS ONLY', 0.52, 0.42, [4.78, 1.83, z - 0.1], [0, Math.PI, 0], { bg: '#8a2244', fg: '#f4e6ea', border: null, size: 50 });
    BV(0.36, 0.1, 0.09, 4.69, 2.56, z - 0.05, 0xf0efe8, 0, 0.02); k.halo(4.69, 2.5, z - 0.16, 0.5, 0xfff0cc); BV(0.14, 0.34, 0.06, 5.94, 1.5, z - 0.03, 0x2c2e32, 0, 0.012); B(0.1, 0.1, 0.01, 5.94, 1.58, z - 0.065, 0x8d949c); k.label('PLEASE RING\nFOR RECEPTION', 0.2, 0.28, [5.55, 1.66, z - 0.01], [0, Math.PI, 0], { bg: '#f4f4f0', fg: '#333', border: '#999', size: 46 });
    tube([4.06, 0, z - 0.05], [4.06, YB, z - 0.05], 0.04, 0xe6e2d8, 8);
    // the corner: the two white cameras on their bracket, a cream box on the boards over them, the downpipe
    for (const [dx, a] of [[0.1, 0.55], [0.02, -0.25]]) { const g = bev(0.13, 0.13, 0.4, 0.02); g.rotateX(0.32); g.rotateY(a + Math.PI); g.translate(6.1 + dx, 3.2, z - 0.24); col(g, 0xe4e3dc); } tube([6.14, 3.1, z], [6.14, 3.12, z - 0.16], 0.02, 0xd8d6ce); BV(0.15, 0.24, 0.1, 5.96, 4.29, z - 0.05, 0xe2dccb, 0, 0.02); }
  // the toilets, out beyond it: one low floor of black boards with a flat top
  { const x0 = -10.32, x1 = -3.55, z0 = -16.24, H0 = 2.95; wallX('board', x0, x1, 0, H0, z0, -1); wallZ('board', z0, NW.z0, 0, H0, x1, 1); wallZ('board', z0, -14.57, 0, H0, x0, -1); B(x1 - x0 + 0.1, 0.16, 0.05, (x0 + x1) / 2, 0.08, z0 - 0.02, 0x121213); flat([[x0, z0], [x1, z0], [x1, NW.z0], [NW.x0, NW.z0], [NW.x0, -8.9], [x0, -8.9]], 3.1, { edges: [0, 1, 5] });
    for (const x of [-9.2, -7.3, -5.4]) win(x, z0, 0, -1, 2.0, 0.85, 0.62, 1, { open: x < -9 ? [0] : [] }); tube([x1 + 0.06, 0, z0 + 0.2], [x1 + 0.06, 2.9, z0 + 0.2], 0.035, 0xd8d5cc, 8); k.cyl(0.24, 0.2, 0.62, x1 + 0.5, 0.31, NW.z0 - 0.5, 0x1a1b1d, 14); k.cyl(0.25, 0.25, 0.05, x1 + 0.5, 0.64, NW.z0 - 0.5, 0x121314, 14);
    { const g = new THREE.SphereGeometry(0.3, 18, 8, 0, Math.PI * 2, 0, 0.8); g.scale(1, 0.55, 1); g.rotateX(-Math.PI / 2 - 0.3); g.translate(x1 + 0.35, 2.95, NW.z0 - 0.32); col(g, 0xb9bcc0); tube([x1 + 0.35, 2.8, NW.z0], [x1 + 0.35, 2.9, NW.z0 - 0.28], 0.018, 0x8a8e94); } }
  air(NW.x0, NE.x1, 3.4, 12, NE.z0, NE.z1);

  // ---------------------------------------------------------------- THE WING ON THE CAR PARK: its end wall's the one you drive past, a clipped gable with a gutter along the top of it;
  // the eave's high at the front, where the gold name is, and comes right down to the ground floor at the back
  if (late()) await breath(); const EW = PUB.wing, RC = -6.3;      // (right up beside the porch, and 4.5 m further out than the front it's built on to: the owner, 2027-01-02)
  const rE = roof({ ax: 'x', a0: 3.3, a1: EW.x1, c0: EW.z0, c1: EW.z1, e0: 6.26, e1: 4.2, rc: RC, ry: 11.7, hip1: 9.55, o: 0.19, og: 0.16, box: true, rd: RD, end0: false, walls: YB - 0.02, sides: [[[EW.x0, EW.x1]], 0], eaves: [[[EW.x0 + 0.05, EW.x1 + 0.3]], [[EW.x0 + 0.05, EW.x1 + 0.3]]] });
  solar(rE, 0, 6.85, 0.95, 3, 2); foot(EW.x1, EW.z0, EW.x1, EW.z1, YB); foot(EW.x0, EW.z0, EW.x1, EW.z0, YB); wallX('brick', EW.x0, EW.x1, 2.9, 4.3, EW.z1, 1); for (const [x, z] of [[EW.x1, EW.z0], [EW.x1, EW.z1]]) B(0.07, z < 0 ? 3.1 : 1.1, 0.07, x - 0.01, z < 0 ? YB + 1.55 : YB + 0.55, z + (z < 0 ? 0.01 : -0.01), CORNER);
  for (const [z, w] of [[-8.31, 0.9], [-5.85, 0.9], [-4.385, 0.65]]) win(EW.x1, z, 1, 0, 8.41, w, 1.14, 1, { open: z < -8 ? [0] : [], top: 0.45 });
  { const r = roof({ ax: 'z', a0: -4.4, a1: -1.0, c0: 6.5, c1: 8.1, e0: 8.9, ry: 9.75, end0: false, o: 0.18, og: 0.24, walls: 6.9 }); void r; win(7.3, -1.0, 0, 1, 8.25, 1.1, 1.05, 2, { open: [0] }); }      // (the dormer on its back slope)
  air(EW.x0, EW.x1, 3.4, 9, EW.z0, EW.z1);
  // behind it, one low floor: black boards set back a little over a black deck, then the smokers' shelter with its glass bricks
  { const x = 10.82, z0 = EW.z1, z1 = 8.24, zs = 5.35; let PX = null; flat([[EW.x0, z0], [EW.x1, z0], [EW.x1, zs], [EW.x1, z1], [EW.x0, z1]], 3.12, { edges: [] }); wallZ('board', z0, zs, 0.2, 2.64, x, 1); B(0.05, 0.15, zs - z0 + 0.03, x + 0.05, 2.7, (z0 + zs) / 2, 0xe4e2dc); BV(0.14, 0.2, zs - z0 + 0.16, x + 0.05, 2.87, (z0 + zs) / 2 + 0.04, 0x75777a, 0, 0.03); wallZ('board', zs - 0.05, z1, 2.5, 3.1, x + 0.005, 1); BV(0.12, 0.09, z1 - zs + 0.1, x - 0.02, 3.13, (zs + z1) / 2, 0x4c4e52, 0, 0.02); { const ze = z1 - 0.06; face('board', [[EW.x0 + 2.9, 0, ze], [x, 0, ze], [x, 3.1, ze], [EW.x0 + 2.9, 3.1, ze]], (q) => [q[0] / 1.2, q[1] / 1.2], [0, 0, 1]); }
    for (let i = 0; i < 3; i++) B(0.145, 0.05, z1 - z0 + 0.1, x + 0.08 + i * 0.155, 0.2, (z0 + z1) / 2 + 0.05, i % 2 ? 0x44464a : 0x4c4e52); B(0.03, 0.18, z1 - z0 + 0.1, x + 0.44, 0.09, (z0 + z1) / 2 + 0.05, 0x3c3e42);      // (the decking step along it)
    const Z = (a, b, y0, y1, c, d = 0.06, off = 0.04) => B(d, y1 - y0, b - a, x + off, (y0 + y1) / 2, (a + b) / 2, c); Z(zs, z1, 0.1, 2.6, 0x2c2d30, 0.02, 0.0); for (const [z, w] of [[zs + 0.06, 0.06], [(zs + z1) / 2, 0.035], [z1 - 0.16, 0.16]]) Z(z - w, z + w, 0.1, 2.56, 0x4a4b4f, 0.12); for (let y = 0.3; y < 1.05; y += 0.19) { const g = new THREE.CylinderGeometry(0.1, 0.1, z1 - zs - 0.3, 8); g.rotateX(Math.PI / 2); g.translate(x + 0.01, y, (zs + z1) / 2); col(g, 0x55565a); }
    Z(zs, z1, 1.03, 1.1, 0x4a4b4f, 0.14); Z(zs, z1, 1.77, 1.84, 0x4a4b4f, 0.14); BV(0.3, 0.07, z1 - zs + 0.2, x + 0.05, 2.58, (zs + z1) / 2 + 0.05, 0x55575b, 0, 0.02); tube([x + 0.16, 2.5, z1 - 0.3], [x + 0.16, 0.25, z1 - 0.3], 0.03, 0x8a6a64, 8); tube([x + 0.1, 2.52, z1 + 0.2], [x + 0.16, 2.4, z1 - 0.3], 0.03, 0x8a6a64, 8);
    const gb = canvasTex(512, 256, (g, w, h) => { const n = 5, m = 3, cw = w / n, ch = h / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const blue = [2, 5, 12, 11][(i * 3 + j) % 4] === i + j * n || (i === 0 && j === 1) || (i === 2 && j === 0) || (i === 1 && j === 2) || (i === 4 && j === 2), q = g.createLinearGradient(i * cw, j * ch, (i + 1) * cw, (j + 1) * ch); q.addColorStop(0, blue ? '#16329c' : '#8d9a98'); q.addColorStop(0.5, blue ? '#0f2274' : '#6f7c7c'); q.addColorStop(1, blue ? '#1b3cb4' : '#98a5a2'); g.fillStyle = q; g.fillRect(i * cw, j * ch, cw, ch); g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 3; for (let t = 0; t < 4; t++) g.strokeRect(i * cw + 10 + t * 8, j * ch + 10 + t * 7, cw - 20 - t * 16, ch - 20 - t * 14); g.strokeStyle = '#6f86cf'; g.lineWidth = 5; g.strokeRect(i * cw, j * ch, cw, ch); } });
    const P = []; for (const z of [(zs + (zs + z1) / 2) / 2, ((zs + z1) / 2 + z1) / 2]) P.push(new THREE.PlaneGeometry((z1 - zs) / 2 - 0.16, 0.66).rotateY(Math.PI / 2).translate(x + 0.035, 1.435, z)); scene.add(new THREE.Mesh(mergeGeometries(P), new THREE.MeshLambertMaterial({ map: gb })));
    for (const z of [(zs + (zs + z1) / 2) / 2, ((zs + z1) / 2 + z1) / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry((z1 - zs) / 2 - 0.16, 0.66).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ map: PX ??= perspexTex() })); m.position.set(x + 0.035, 2.18, z); m.name = 'outside: the shelter\'s sheets'; scene.add(m); } blk(10.6, z0, x + 0.46, z1 + 0.1, 0.22); }
  // what's on that wall: the black cable tray along the foot of the boards, its pipe up to the top, the downpipe from the gutter, the doors, the notices, the bins' picket pen
  { const X = EW.x1 + 0.02, G = 0x2a2c30; for (let i = 0; i < 5; i++) B(0.018, 0.018, 8.3, X + 0.07, 3.3 + i * 0.045, -2.7, i % 2 ? 0x101113 : 0x1c1d20); for (let z = 1.3; z > -6.8; z -= 0.62) B(0.05, 0.25, 0.03, X + 0.045, 3.39, z, 0x24262a); for (let i = 0; i < 5; i++) { B(0.018, 5.9, 0.018, X + 0.06, 6.4, -6.86 - i * 0.032, i % 2 ? 0x101113 : 0x1c1d20); } for (let y = 3.7; y < 9.3; y += 0.45) B(0.03, 0.025, 0.19, X + 0.04, y, -6.93, 0x6a6e74);
    // (the fairy lights' wire along the foot of the boards, a white bulb every so often; the grey conduit under them with its loop down to the small box)
    for (let z = EW.z0 + 0.3; z < 2.0; z += 0.55) { const g = new THREE.SphereGeometry(0.022, 6, 5); g.translate(X + 0.07, 3.27, z); col(g, 0xf4f6ff); } tube([X + 0.05, 3.28, EW.z0 + 0.1], [X + 0.05, 3.28, 2.2], 0.01, 0x101113, 5);
    { const q = [[2.3, 3.0], [1.4, 2.93], [0.4, 2.95], [-0.6, 2.84], [-1.4, 2.9], [-2.1, 2.86], [-2.45, 2.8], [-2.58, 2.6], [-2.6, 1.9], [-2.6, 0.95]]; for (let i = 1; i < q.length; i++) tube([X + 0.03, q[i - 1][1], q[i - 1][0]], [X + 0.03, q[i][1], q[i][0]], 0.02, 0x9b9b98, 6); }
    { const q = [[-6.9, 3.16], [-8.9, 3.12], [-9.25, 3.02], [-9.32, 2.8], [-9.32, 1.9]]; for (let i = 1; i < q.length; i++) tube([X + 0.05, q[i - 1][1], q[i - 1][0]], [X + 0.05, q[i][1], q[i][0]], 0.04, 0x1a1b1e, 7); for (let i = 0; i < 7; i++) { const r = 0.2 + i * 0.05, g = new THREE.TorusGeometry(r, 0.012, 5, 14, Math.PI); g.rotateY(Math.PI / 2); g.translate(X + 0.06 + i * 0.01, 1.98 + (i % 3) * 0.03, -9.45 - i * 0.06); col(g, i % 3 ? 0x17181a : 0x9a9c9e); } }
    pipe(X - 0.02, -6.6, 0, 9.35, 1, 0); BV(0.16, 0.34, 0.16, X + 0.07, 3.03, -6.22, 0xe0d8c4, 0, 0.02); pipe(EW.x1 - 0.24, EW.z0, 0, 6.0, 0, -1);
    door(X, 0.635, 1, 0, { w: 0.91, h: 2.1, c: 0x51423c, plank: 7, step: 0.05 }); door(X, -5.37, 1, 0, { w: 0.86, h: 2.1, c: 0x554842, plank: 7, step: 0.04 }); door(X, -7.84, 1, 0, { w: 0.8, h: 2.1, c: 0x5a4e49, leaves: 2, plank: 7, step: 0.04 });
    for (const [z, w] of [[0.635, 1.12], [-5.37, 1.06], [-7.84, 1.78]]) face('brick', [[X - 0.006, 2.21, z + w / 2], [X - 0.006, 2.21, z - w / 2], [X - 0.006, 2.43, z - w / 2], [X - 0.006, 2.43, z + w / 2]], (q) => [q[1] / 1.2 + z, q[2] / 1.2], [1, 0, 0]);      // (a row of bricks on end over each door)
    if (late()) await breath(); const note = (t, w, h, y, z, o) => k.label(t, w, h, [X + 0.04 + (o.off || 0), y, z], [0, Math.PI / 2, 0], { border: null, size: 54, ...o });
    k.label('volts', 0.2, 0.33, [X + 0.1, 1.68, 0.6], [0, Math.PI / 2, 0], { tex: voltsTex() }); note('FIRE DOOR\nKEEP LOCKED\nTHANK YOU', 0.28, 0.2, 1.37, 0.6, { bg: '#1f5fd0', fg: '#fff', off: 0.06, size: 70 }); BV(0.02, 0.1, 0.24, X + 0.09, 0.42, 0.6, 0xa8842e, 0, 0.005);
    k.label('polite', 0.9, 0.64, [X + 0.04, 2.1, -3.26], [0, Math.PI / 2, 0], { tex: politeTex() }); note('CCTV IN\nOPERATION', 0.16, 0.3, 1.6, -3.33, { bg: '#f2f0ea', fg: '#333' });
    note('DELIVERIES\nRING BELL', 0.5, 0.46, 1.5, -7.48, { bg: '#f4f4f0', fg: '#aaa', off: 0.07 }); note('NO RESPONSIBILITY\nCAN BE ACCEPTED\nFOR DAMAGE TO OR\nTHEFT FROM VEHICLES', 0.33, 0.3, 1.77, -11.95, { bg: '#e98a8e', fg: '#fff6f4' });
    // the electric car's charger by the far corner, its lead coiled under it, and its sign
    BV(0.14, 0.4, 0.26, X + 0.08, 1.12, 2.0, 0x16181b, 0, 0.03); B(0.01, 0.1, 0.14, X + 0.155, 1.2, 2.0, 0x2a6a4a); { const g = new THREE.TorusGeometry(0.12, 0.014, 6, 18); g.rotateY(Math.PI / 2); g.translate(X + 0.09, 0.82, 1.96); col(g, 0x101214); } note('ELECTRIC VEHICLE\nCHARGING ONLY', 0.34, 0.2, 1.58, 2.02, { bg: '#eef2f4', fg: '#3a5a86', size: 60 });
    // a bulkhead lamp over the middle door, two little black cameras, a white box with a lead, and the rusty bracket by the corner
    BV(0.1, 0.1, 0.3, X + 0.06, 2.5, -5.4, 0xf0efe8, 0, 0.03); k.halo(X + 0.16, 2.45, -5.4, 0.5, 0xfff0cc); for (const [y, z] of [[2.72, -10.43], [3.0, -9.55], [2.55, -2.2]]) { BV(0.13, 0.12, 0.1, X + 0.07, y, z, 0x17181a, 0, 0.02); } BV(0.08, 0.13, 0.18, X + 0.04, 2.55, -11.4, 0xeceae2, 0, 0.015); tube([X + 0.03, 2.5, -11.3], [X + 0.03, 3.2, -11.05], 0.012, 0x17181a, 5);
    // the bins' pen: black palings on rails, leaning a bit, two bins behind them
    for (let i = 0; i < 13; i++) { const z = -11.5 + i * 0.187; B(0.02, 1.92 + (i * 0.37 % 1) * 0.1, 0.12, X + 0.95, 1.0, z, i % 3 ? 0x1a1a1c : 0x222225); } for (let i = 0; i < 6; i++) for (const z of [-11.58, -9.2]) B(0.11, 1.9, 0.02, X + 0.08 + i * 0.16, 0.98, z, 0x1b1b1d);
    for (const y of [0.5, 1.6]) B(0.04, 0.07, 2.4, X + 0.92, y, -10.38, 0x141416); BV(0.6, 1.02, 0.56, X + 0.42, 0.55, -10.9, 0x3a3d42, 0, 0.04); BV(0.64, 0.07, 0.6, X + 0.42, 1.09, -10.9, 0x2a2c30, 0, 0.02); BV(0.56, 1.0, 0.56, X + 0.42, 0.54, -10.05, 0x4a2c1c, 0, 0.04); BV(0.6, 0.07, 0.6, X + 0.42, 1.08, -10.05, 0x3a2216, 0, 0.02);
    blk(10.6, -11.62, X + 0.98, -9.12, 2.0); void G; }

  // ---------------------------------------------------------------- over the kitchens: the low wing to the restaurant (clipped the same, its tiles coming down nearly to your head at the back), and the
  // flat-topped bit in front of it
  if (late()) await breath(); roof({ ax: 'x', a0: -14.0, a1: -4.6, c0: -11.9, c1: 2.3, e0: 5.6, e1: 3.3, rc: -4.9, ry: 10.3, hip0: 8.3, end1: false, walls: 2.98, sides: [[[-14.4, NW.x0]], [[-14.4, NW.x0]]], eaves: [[[-14.7, NW.x0 - 0.05]], [[-14.7, NW.x0 - 0.05]]] });
  for (const z of [-6.1, -3.9]) win(-14.4, z, -1, 0, 7.6, 0.85, 1.0, 1, { open: z < -5 ? [0] : [] }); win(-14.4, -8.6, -1, 0, 5.3, 0.6, 0.6, 1);
  roof({ ax: 'z', a0: -4.4, a1: -1.5, c0: -12.95, c1: -11.35, e0: 8.15, ry: 9.0, end0: false, o: 0.18, og: 0.24, walls: 6.4 }); win(-12.15, -1.5, 0, 1, 7.5, 1.1, 0.95, 2, { open: [1] });
  wallX('board', -13.5, -10.3, 3.0, 6.3, -14.62, -1); wallZ('board', -14.62, -8.9, 3.0, 6.3, -13.5, -1); wallZ('board', -14.62, -8.9, 3.0, 6.3, -10.3, 1); flat([[-13.5, -14.62], [-10.3, -14.62], [-10.3, -8.9], [-13.5, -8.9]], 6.3, { edges: [0, 1, 3] }); foot(-13.5, -14.62, -10.3, -14.62); win(-11.9, -14.62, 0, -1, 4.7, 1.0, 1.05, 2, { open: [0] });
  flat([[-16.88, -14.58], [-13.5, -14.58], [-13.5, -8.88], [-14.4, -8.88], [-13.9, -9.7]], 3.12, { edges: [0] });
  air(-14.4, NW.x0, 3.4, 9, -14.6, 2.3);

  // ---------------------------------------------------------------- the back: flat roofs over the conservatory and the gambling room, and the eight-sided tower up on them, its windows all round
  flat([[-14.4, 2.2], [NW.x0, 2.2], [NW.x0, NW.z1 - 0.1], [4.72, NW.z1 - 0.1], [4.72, 16.32], [-9.95, 16.32], [-9.95, 8.24], [-10.32, 8.24], [-10.32, 5.3], [-14.4, 5.3]], 3.14, { edges: [4, 5, 7] }); flat([[4.72, NE.z1 - 0.1], [6.28, NE.z1 - 0.1], [6.28, 8.2], [9.14, 8.2], [9.14, 15.62], [4.72, 15.62]], 3.12, { edges: [3, 4] });
  // (it stands against both gables, half an octagon drawn out sideways: a window in each end and each corner, three along the front; its roof runs up to a point in the valley between them)
  if (late()) await breath(); { const zg = NE.z1, zf = 6.06, cu = 1.5, xe = 4.77, xw = -4.3, P = [[xe, zg], [xe, zf - cu], [xe - cu, zf], [xw + cu, zf], [xw, zf - cu], [xw, zg]], WN = [[[0.56, 0.82, 1]], [[0.5, 0.9, 1]], [[0.16, 0.78, 1], [0.5, 1.7, 2], [0.84, 0.78, 1]], [[0.5, 0.95, 1]], [[0.5, 0.72, 1]]];
    for (let i = 0; i < 5; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L; face('board', [[ax, 3.1, az], [bx, 3.1, bz], [bx, 6.6, bz], [ax, 6.6, az]], (q) => [Math.hypot(q[0] - ax, q[2] - az) / 1.2, q[1] / 1.2], [nx, 0, nz]);
      for (const [t, w, n] of WN[i]) win(ax + (bx - ax) * t, az + (bz - az) * t, nx, nz, 5.2, w, 1.18, n); if (i) B(0.07, 3.5, 0.07, ax, 4.85, az, CORNER, Math.atan2(nx, nz)); }
    hipped({ pts: [...P, [xw, zg - 0.6], [xe, zg - 0.6]], ye: 6.68, top0: [0.2, zg + 0.1], yt: 9.15, o: 0.34, kind: 'tile', rd: RD }); air(xw, xe, 3.2, 7.5, zg, zf); }
  // (the plant on the flat roof: two air conditioners on rubber feet, vents)
  for (const [x, z] of [[6.55, 3.05], [3.4, 9.4]]) { BV(0.95, 0.72, 0.36, x, 3.55, z, 0xd4d4cc, 0, 0.03); { const g = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 20); g.rotateX(Math.PI / 2); g.translate(x - 0.15, 3.55, z + 0.19); col(g, 0x2a2c2e); } for (const d of [-0.35, 0.35]) B(0.12, 0.08, 0.5, x + d, 3.16, z, 0x1a1a1a); }
  // (on the wing's back wall: another on brackets, its pipes going along to the corner; the telly aerial)
  { const z = EW.z1, x = 8.55, y = 4.08; BV(0.92, 0.74, 0.32, x, y, z + 0.34, 0xd8d8d0, 0, 0.03); { const g = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 20); g.rotateX(Math.PI / 2); g.translate(x - 0.14, y, z + 0.51); col(g, 0x3a3c3e); for (let i = -3; i <= 3; i++) B(0.56, 0.012, 0.02, x - 0.14, y + i * 0.075, z + 0.53, 0xb8b8b0); } for (const d of [-0.32, 0.32]) { B(0.04, 0.04, 0.5, x + d, y - 0.39, z + 0.25, 0x3c3e42); B(0.04, 0.4, 0.04, x + d, y - 0.55, z + 0.03, 0x3c3e42); }
    for (const [dy, c] of [[0, 0x1c1d20], [0.07, 0xe0ddd4]]) { const q = [[x + 0.46, y - 0.2 + dy, z + 0.3], [x + 0.75, y - 0.28 + dy, z + 0.06], [x + 1.2, y - 0.46 + dy, z + 0.06], [EW.x1 - 0.1, y - 0.55 + dy, z + 0.06]]; for (let i = 1; i < q.length; i++) tube(q[i - 1], q[i], 0.022, c, 6); }
    tube([7.05, 4.5, z + 0.1], [7.05, 6.05, z + 0.1], 0.02, 0x8a8e92, 6); tube([6.6, 5.7, z + 0.1], [7.75, 5.95, z + 0.1], 0.012, 0xa4a8ac, 5); for (let i = 0; i < 8; i++) { const a = i / 7, L = 0.34 - a * 0.12; tube([6.66 + a * 1.04, 5.71 + a * 0.225 - L, z + 0.1], [6.66 + a * 1.04, 5.71 + a * 0.225 + L, z + 0.1], 0.007, 0xb0b4b8, 4); } }
  for (const [x, z] of [[-7.5, 9.6], [1.6, 12.4], [6.6, 13.2]]) { const g = new THREE.CylinderGeometry(0.11, 0.11, 0.5, 12); g.translate(x, 3.38, z); col(g, 0x8a8e92); const h = new THREE.ConeGeometry(0.2, 0.14, 12); h.translate(x, 3.7, z); col(h, 0x7a7e82); }

  // ---------------------------------------------------------------- THE RESTAURANT'S ROOFS: grey slate, hipped, one over the dining room and one over the side room, white eaves over the pointed windows
  if (late()) await breath(); hipped({ pts: [[-26.26, -14.5], [-14.87, -14.5], [-12.45, -10.2], [-12.45, 5.16], [-14.2, 5.16], [-17.6, 10.34], [-27.42, 10.34], [-29.3, 6.76], [-29.3, -10.92]], ye: 3.22, top0: [-21.8, -7.1], top1: [-21.8, 2.9], yt: 7.9, o: 0.36, parts: { 7: [[0, 0.19], [0.87, 1]] } });
  hipped({ pts: [[-39.1, -8.62], [-29.56, -8.62], [-29.56, 3.34], [-39.1, 3.34]], ye: 3.16, top0: [-34.2, -3.5], top1: [-34.2, -1.8], yt: 6.5, o: 0.36, parts: { 1: [] } });
  for (const [x, z, nx, nz, w, y0, y1, kind] of REST_WIN) { const X = x + nx * 0.13, Z = z + nz * 0.13; if (kind === 'frost') win(X, Z, nx, nz, (y0 + y1) / 2, w + 0.1, y1 - y0 + 0.1, w > 1 ? 3 : 1, { top: 0 }); else if (kind === 'exit') door(X, Z, nx, nz, { w: w + 0.05, h: y1, c: 0xf0f0ec, frame: 0xf4f4f0, plank: 1, glass: true }); else gothic(X, Z, nx, nz, y0, w, y1 - y0, Math.max(2, Math.round(w / 0.62))); }

  // ---------------------------------------------------------------- THE HOTEL: three blocks in a row facing the road, black boards over brick, orange roofs with the sun panels on, the first and the last clipped
  // at both ends; the way through to the back under the middle one
  const H = HOTEL, HE = 5.64, HR = 10.91, HB = 2.77, rH = [];
  for (let i = 0; i < 3; i++) { if (late()) await breath(); const hip = i === 1 ? null : 8.81; rH.push(roof({ ax: 'z', a0: H.n, a1: H.s, c0: H.x[i + 1], c1: H.x[i], e0: HE, ry: HR, hip0: hip, hip1: hip, walls: HB - 0.02, o: 0.19, og: 0.16, box: true, rd: RD, sides: [i === 2 ? 1 : 0, i === 0 ? 1 : 0], eaves: [i === 2 ? 1 : 0, i === 0 ? 1 : 0] })); }
  if (late()) await breath(); solar(rH[0], 1, -40.88, 1.75, 8, 2, { flat: true }); solar(rH[0], 1, -40.12, 3.89, 7, 2, { flat: true }); for (const i of [1, 2]) { solar(rH[i], 1, -41.3, 2.3, 3, 3, { flat: true }); solar(rH[i], 1, -32.2, 2.3, 3, 3, { flat: true }); }
  for (const vx of [H.x[1], H.x[2]]) { roof({ ax: 'x', a0: vx - 3.4, a1: vx + 3.4, c0: -36.1, c1: -32.5, e0: 6.7, ry: 8.5, end0: false, end1: false, o: 0.05, eaves: [0, 0] }); const g = new THREE.CylinderGeometry(0.2, 0.24, 1.1, 12); g.translate(vx + 0.5, 8.6, -33.1); col(g, 0xe8e8e4); const c = new THREE.ConeGeometry(0.32, 0.22, 12); c.translate(vx + 0.5, 9.25, -33.1); col(c, 0xd8d8d4); }      // (the little roofs across the valleys, and their white vents)
  for (const x of [H.x[1], H.x[2]]) for (const [z, n] of [[H.n, -1], [H.s, 1]]) pipe(x, z, 0, HE - 0.1, 0, n); for (const [x, z, nx, nz] of [[H.x[0], H.n + 0.3, 1, 0], [H.x[0], -37.4, 1, 0], [H.x[0], -31.27, 1, 0], [H.x[0], H.s - 0.14, 1, 0], [3.71, H.s, 0, 1], [H.x[3], H.n + 0.3, -1, 0]]) pipe(x, z, 0, HE - 0.25, nx, nz);
  // the brick under them: the front and the back, the way through left open; the end by the drive brick by the corner, then boards right down to the ground
  const [A0, A1] = H.arch, bi = 0.06; for (const [x0, x1] of [[H.x[3], A0], [A1, H.x[0]]]) { wallX('brick', x0 === A1 ? x0 : x0 + bi, x1 === A0 ? x1 : x1 - bi, 0, HB, H.n + bi, -1); foot(x0, H.n, x1, H.n, HB + 0.02); }
  for (const [z, n] of [[H.s - bi, 1]]) { wallX('brick', H.x[3] + bi, A0, 0, HB, z, n); wallX('brick', A1, H.x[0] - bi, 0, HB, z, n); foot(H.x[3], z - n * -0.05, H.x[0], z - n * -0.05, HB + 0.02); }
  wallZ('brick', -31.27, H.s - bi, 0, HB, H.x[0] - bi, 1); wallZ('board', -37.4, -31.27, 0.12, HB, H.x[0] - 0.01, 1); wallZ('brick', -37.4, -31.27, 0, 0.2, H.x[0] + 0.02, 1); wallZ('brick', H.n + bi, -37.4, 0, HB, H.x[0] - bi, 1); wallZ('brick', H.n + bi, H.s - bi, 0, HB, H.x[3] + bi, -1); foot(H.x[0], H.n, H.x[0], H.s, HB + 0.02); foot(H.x[3], H.n, H.x[3], H.s, HB + 0.02);
  // the way through: brick either side, a timber ceiling, a lamp each end, the hotel's own door in it
  for (const [x, n] of [[A0, 1], [A1, -1]]) wallZ('brick', H.n + bi, H.s - bi, 0, HB, x, n); for (let x = A0 + 0.1; x < A1; x += 0.2) B(0.19, 0.03, H.s - H.n - 0.1, x, 2.7, (H.n + H.s) / 2, Math.round(x * 5) % 2 ? 0x4a2c20 : 0x54331f); for (const z of [H.n + 0.03, H.s - 0.03]) B(A1 - A0, 0.26, 0.14, (A0 + A1) / 2, 2.72, z, 0x1a1a1c);
  for (const z of [-39.9, -34.3, -28.8]) { BV(0.7, 0.07, 0.14, (A0 + A1) / 2, 2.65, z, 0xf4f2e6, 0, 0.02); k.halo((A0 + A1) / 2, 2.62, z, 0.8, 0xfff0cc); }
  door(A1, -35.0, -1, 0, { w: 0.9, h: 2.1, c: 0x7a1a2e, frame: 0xf2f2ee, leaves: 2, plank: 1, glass: true, step: 0.06 }); if (late()) await breath(); k.label('THE OYSTERFLEET HOTEL\nRECEPTION', 1.7, 0.34, [A1 - 0.03, 2.42, -35.0], [0, -Math.PI / 2, 0], { bg: '#7a1a2e', fg: '#f4f0e6', border: null, size: 60 }); door(A0, -30.6, 1, 0, { w: 0.9, h: 2.05, c: 0x23201f });
  // its windows: pairs of casements along the first floor, a pair high in each gable, the oriels under their little tiled gables
  const pr = (L, z, n, y, w, h, p = 1) => { for (const [x, o] of L) win(x, z, 0, n, y, w, h, p, { open: o ? [p - 1] : [] }); };
  if (late()) await breath(); for (const x of [6.1, -9.2, -20.8]) oriel(x, H.n, 0, -1, 4.42, 1.46, 1.34); for (const x of [-9.2, -22.9]) oriel(x, H.s, 0, 1, 4.6); oriel(H.x[0], -34.33, 1, 0, 5.03); if (late()) await breath();
  pr([[3.3, 1], [1.74, 0], [-0.45, 1], [-2.0, 0], [-15.9, 0], [-17.7, 1], [-24.8, 0]], H.n, -1, 4.5, 0.85, 1.28); pr([[-5.7, 1], [-12.7, 0]], H.n, -1, 4.5, 1.5, 1.28, 2); pr([[3.24, 0], [1.65, 1], [-8.47, 0], [-9.97, 1], [-20.0, 1], [-21.65, 0]], H.n, -1, 7.95, 0.85, 1.2);
  if (late()) await breath(); pr([[6.74, 1]], H.s, 1, 5.02, 0.96, 1.34); pr([[-1.8, 1], [-16.4, 0], [-17.9, 1], [-25.4, 1]], H.s, 1, 4.6, 0.85, 1.2); pr([[-5.8, 0], [-12.7, 1]], H.s, 1, 4.6, 1.5, 1.2, 2); pr([[2.62, 0], [1.05, 0], [-8.47, 1], [-9.97, 0], [-20.07, 0], [-21.57, 1]], H.s, 1, 8.15, 0.78, 1.12);
  if (late()) await breath(); pr([[6.2, 0], [2.0, 0], [-1.6, 1], [-5.7, 0], [-14.2, 0], [-17.4, 1], [-20.8, 0], [-24.2, 0]], H.n, -1, 1.55, 1.25, 1.25, 2); win(6.64, H.s - bi, 0, 1, 1.85, 1.24, 1.16, 1, { glass: 'pale' }); win(1.72, H.s - bi, 0, 1, 1.85, 1.1, 1.16, 1, { glass: 'pale' }); pr([[-1.43, 1], [-6.05, 1], [-14.3, 1], [-16.6, 0], [-22.5, 0], [-25.1, 0]], H.s - bi, 1, 1.85, 1.05, 1.16);
  { const z = H.s - bi; TB('brick', 0.45, HB, 0.16, 2.95, HB / 2, z + 0.06); pipe(3.3, z, 0, HE - 0.3, 0, 1); }
  for (const z of [-38.9, -35.0, -30.6]) win(H.x[3], z, -1, 0, 4.35, 0.85, 1.2, 1);
  // the end by the drive: the black door with its step, the lamp over it, the notices, a satellite dish and a floodlight by the corner
  { const X = H.x[0]; door(X, -32.0, 1, 0, { w: 0.94, h: 1.98, c: 0x3b3c3f, frame: 0x45464a, step: 0, plank: 5 }); B(0.3, 0.05, 1.2, X + 0.15, 0.2, -32.0, 0x4c4e52); B(0.03, 0.14, 1.2, X + 0.29, 0.13, -32.0, 0x3c3e42); BV(0.1, 0.13, 0.4, X + 0.07, 2.36, -32.05, 0xe8e0b8, 0, 0.03); k.halo(X + 0.16, 2.3, -32.05, 0.5, 0xfff0cc); BV(0.09, 0.17, 0.17, X + 0.05, 2.65, -31.9, 0xece4c0, 0, 0.02); B(0.03, 0.2, 0.16, X + 0.03, 2.58, -32.44, 0x2a2b2d); if (late()) await breath();
    k.label('FIRE EXIT\nKEEP CLEAR', 0.21, 0.22, [X + 0.085, 2.02, -32.02], [0, Math.PI / 2, 0], { bg: '#c79a3a', fg: '#4a3a18', border: '#8a6a28', size: 60 }); k.label('polite', 1.0, 0.8, [X + 0.03, 2.13, -34.86], [0, Math.PI / 2, 0], { tex: politeTex() });
    { const g = new THREE.SphereGeometry(0.36, 20, 9, 0, Math.PI * 2, 0, 0.75); g.scale(1, 0.55, 1); g.rotateZ(-Math.PI / 2 - 0.35); g.rotateY(0.5); g.translate(X + 0.2, 3.27, -27.56); col(g, 0x33363b); tube([X, 3.1, -27.56], [X + 0.3, 3.2, -27.56], 0.02, 0x2a2c30); tube([X + 0.25, 3.02, -27.56], [X + 0.54, 3.27, -27.4], 0.012, 0x2a2c30); BV(0.06, 0.06, 0.06, X + 0.55, 3.29, -27.39, 0x2a2c30); }
    BV(0.12, 0.2, 0.3, X + 0.3, 2.95, -28.54, 0x1c1e22, 0, 0.02); B(0.01, 0.15, 0.25, X + 0.365, 2.94, -28.54, 0x8d8f8c); tube([X, 2.95, -28.54], [X + 0.26, 2.95, -28.54], 0.02, 0x1c1e22); 
    for (const z of [-30.07, -30.54]) { const g = new THREE.CylinderGeometry(0.085, 0.06, 0.17, 12); g.rotateZ(-1.1); g.rotateY(z < -30.3 ? 0.5 : -0.3); g.translate(X + 0.15, 5.4, z); col(g, 0x1b1c1f); tube([X, 5.42, z], [X + 0.1, 5.42, z], 0.018, 0x1b1c1f); } }
  for (const [x0, x1] of [[H.x[3], A0], [A1, H.x[0]]]) { blk(x0, H.n, x1, H.s, 9); air(x0, x1, 0, 9, H.n, H.s); } air(H.x[3], H.x[0], 2.75, 9, H.n, H.s);
  // the annex on its far end: one floor of brick under a big hipped roof with its top cut off flat
  if (late()) await breath(); { const a = ANNEX, b = 0.02; wallX('brick', a.x0, a.x1, 0, 3.3, a.z0, -1); wallX('brick', a.x0, a.x1, 0, 3.3, a.z1, 1); wallZ('brick', a.z0, a.z1, 0, 3.3, a.x0, -1); void b; hipped({ pts: [[a.x0, a.z0], [a.x1, a.z0], [a.x1, a.z1], [a.x0, a.z1]], ye: 3.3, top0: [-30.9, -36.5], yt: 6.5, o: 0.4, kind: 'tile', rd: [0x93452a, 0x7c3820], flatTop: 2.3 });
    win(-32.6, a.z0, 0, -1, 1.6, 1.3, 1.2, 2); win(-29.4, a.z0, 0, -1, 1.6, 1.3, 1.2, 2, { open: [0] }); for (const x of [-32.8, -30.9, -29.0]) win(x, a.z1, 0, 1, 1.7, 1.0, 1.1, 1); for (const z of [-39.6, -36.5, -33.4]) win(a.x0, z, -1, 0, 1.6, 1.3, 1.2, 2); blk(a.x0, a.z0, a.x1, a.z1, 6); air(a.x0, a.x1, 0, 6, a.z0, a.z1); }

  // ---------------------------------------------------------------- THE BRIDGE between them over the back yard: black boards, six double windows each side, orange tiles; its height on a white plate
  if (late()) await breath(); const [BX0, BX1] = PUB.bridge; { const z0 = H.s, z1 = NE.z0, m = (z0 + z1) / 2, L = z1 - z0;      // (it starts right at the corner of the pub's front)
    roof({ ax: 'z', a0: z0, a1: z1, c0: BX0, c1: BX1, e0: 5.6, ry: 6.7, end0: false, end1: false, walls: 3.14, o: 0.14, box: true, rd: RD }); B(BX1 - BX0, 0.08, L, (BX0 + BX1) / 2, 3.13, m, 0x1d1b1a); for (const x of [BX0, BX1]) B(0.14, 0.12, L, x, 3.16, m, 0x4a4b4e);
    for (let z = z0 + 1; z < z1; z += 1.1) B(BX1 - BX0, 0.1, 0.08, (BX0 + BX1) / 2, 3.06, z, 0x191817); for (const z of [z0 + 0.04, z1 - 0.04]) for (const s of [-1, 1]) beam([(BX0 + BX1) / 2 + s * 1.02, 5.79, z], [(BX0 + BX1) / 2, 6.76, z], 0.1, 0.03, 0xdcd9d2);      // (the pale flashing where its roof meets each wall)
    for (const [x, n] of [[BX1, 1], [BX0, -1]]) { for (let i = 0; i < 6; i++) { const z = -16.83 - i * 1.634; win(x, z, n, 0, 5.0, 1.56, 1.1, 2, { top: 0, glass: 'pale' }); B(0.035, 2.4, 0.045, x + n * 0.03, 4.35, z + 0.817, 0x4a4b4e); } B(0.035, 2.4, 0.045, x + n * 0.03, 4.35, -25.82, 0x4a4b4e); }
    for (const [x, a] of [[BX1 + 0.05, Math.PI / 2], [BX0 - 0.05, -Math.PI / 2]]) k.label("HEADROOM\n10'0  3.04m", 0.76, 0.38, [x, 3.71, -20.83], [0, a, 0], { bg: '#eceae6', fg: '#8d8d90', border: '#c9c9cc', size: 64 });
    for (const z of [-24, -18.5]) { BV(0.5, 0.07, 0.14, (BX0 + BX1) / 2, 3.03, z, 0xf4f2e6, 0, 0.02); k.halo((BX0 + BX1) / 2, 2.92, z, 0.9, 0xfff0cc); } air(BX0, BX1, 3.0, 6.3, z0, z1); }

  // ---------------------------------------------------------------- the gold name on the boards over the porch's roof, and the blue plaque on the brick under it
  if (late()) await breath(); { const PW = 2.72, PH = 1.14, x1 = 9.6, y1 = 5.82, t = canvasTex(1024, 430, (g, w, h) => { g.clearRect(0, 0, w, h); g.textBaseline = 'alphabetic'; const X = (x) => (x1 - x) / PW * w, Y = (y) => (y1 - y) / PH * h;
      const gold = g.createLinearGradient(0, 0, 0, h); gold.addColorStop(0, '#ecc9a4'); gold.addColorStop(0.5, '#e0b88e'); gold.addColorStop(1, '#e8c29c');
      // a line of it from one place to another, its capitals so high: cut out letters standing off the boards, so each has a dark edge under it
      const line = (txt, xa, xb, y0, cap, big = '') => { g.font = '900 100px Georgia, "Times New Roman", serif'; g.textAlign = 'left'; g.lineJoin = 'round'; const k0 = cap / PH * h / 69, k2 = 1.28, W = [...txt].reduce((a, c, i) => a + g.measureText(c).width * (big.includes(String(i)) ? k2 : 1), 0), kx = (X(xb) - X(xa)) / W; let u = 0; [...txt].forEach((c, i) => { const q = big.split(',').includes(String(i)) ? k2 : 1; for (const [dx, dy, f] of [[3, 5, 'rgba(0,0,0,0.75)'], [1.5, 2.5, '#6d4f2c'], [0, 0, gold]]) { g.save(); g.translate(X(xa) + u * kx + dx, Y(y0) + dy); g.scale(kx * q, k0 * q); g.fillStyle = g.strokeStyle = f; g.lineWidth = 8; g.fillText(c, 0, 0); g.strokeText(c, 0, 0); g.restore(); } u += g.measureText(c).width * (big.split(',').includes(String(i)) ? k2 : 1); }); };
      line('OYSTERFLEET', 9.51, 6.97, 5.44, 0.235, '0,10'); line('HOTEL', 8.66, 7.86, 5.1, 0.2); line('PUB & RESTAURANT', 9.36, 7.14, 4.79, 0.19); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x1 - PW / 2, y1 - PH / 2, EW.z0 - 0.06); m.rotation.y = Math.PI; scene.add(m); }
  // (the black box and pipe under it, and the wire that runs down beside the porch's roof)
  { const z = EW.z0 - 0.03; BV(0.07, 0.09, 0.05, 9.66, 4.22, z - 0.01, 0x2c2d30, 0, 0.01); tube([9.66, 4.2, z - 0.01], [9.68, 2.46, z - 0.01], 0.012, 0x2a2b2e, 6); BV(0.1, 0.16, 0.07, 9.68, 2.44, z - 0.02, 0x17181a, 0, 0.01); let p = null; for (let i = 0; i <= 12; i++) { const a = i / 12, q = [9.64 - a * 3.3, 4.12 - Math.sin(a * Math.PI) * 0.12 + a * 0.15, z - 0.03]; if (p) tube(p, q, 0.01, 0x121315, 5); p = q; } for (let x = 10.7; x > 9.2; x -= 0.42) { const g = new THREE.SphereGeometry(0.022, 6, 5); g.translate(x, 3.29, z - 0.03); col(g, 0xf4f6ff); } tube([10.8, 3.3, z - 0.02], [9.2, 3.3, z - 0.02], 0.01, 0x101113, 5); tube([10.9, 2.1, z - 0.01], [9.5, 2.12, z - 0.01], 0.012, 0x17181a, 5); tube([10.84, 3.2, z - 0.01], [10.84, 2.1, z - 0.01], 0.012, 0x17181a, 5); }
  { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1d4f9c'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 22px Georgia, serif'; ['THE OYSTERFLEET', '—', 'A HOUSE OF', 'GOOD CHEER', 'SINCE 1820'].forEach((s, i) => g.fillText(s, 128, 72 + i * 28)); });
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), new THREE.MeshLambertMaterial({ map: t })); m.position.set(10.05, 2.62, EW.z0 - 0.055); m.rotation.y = Math.PI; scene.add(m); }
  for (const [x, z, y1, nx, nz] of [[NE.x1, NE.z0 + 0.12, 9.0, 1, 0], [NW.x0, NW.z0 + 0.25, 9.0, -1, 0], [NW.x0, 7.8, 9.0, -1, 0]]) pipe(x, z, nx < 0 ? 3.2 : 0, y1, nx, nz);
  // the lobby between the porch and the pub's own door (which is set in the angled wall behind): brick all round, the way through in the front of the tall block, a ceiling, a mat
  blk(5.72, -12.2, 10.84, -6.9, 3.2); blk(5.0, -10.4, 5.72, -8.9, 3.0); blk(4.2, -9.4, 5.0, -8.9, 3.0); k.colliders.push({ min: new THREE.Vector3(5.72, 0, -12.2), max: new THREE.Vector3(10.84, 3.4, -6.9) });      // (the wing's ground floor here is the kitchen's stores: shut)
  { const x = NE.x1, W = 0.13, zN = NE.z0, oa = -14.74, ob = -13.4, wz = (a, b, y0, y1) => TB('brick', W, y1 - y0, b - a, x - W / 2 + 0.005, (y0 + y1) / 2, (a + b) / 2); wz(zN + 0.01, oa, 0, YB); wz(ob, EW.z0, 0, YB); wz(oa, ob, 2.16, YB); for (const z of [oa + 0.05, ob - 0.05]) B(W + 0.06, 2.16, 0.1, x - W / 2, 1.08, z, 0x211815); B(W + 0.06, 0.1, ob - oa, x - W / 2, 2.13, (oa + ob) / 2, 0x211815);
    TB('brick', 0.12, 2.96, 1.0, 4.14, 1.48, -14.67); blk(x - W, zN, x + 0.01, oa + 0.02, 3.2); blk(x - W, ob - 0.02, x + 0.01, EW.z0, 3.2);
    const P = [[4.2, zN + 0.14], [x - 0.05, zN + 0.14], [x - 0.05, -12.14], [5.64, -12.14], [5.64, -13.2], [4.2, -14.16]], sh2 = new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b))), c = new THREE.ShapeGeometry(sh2); c.rotateX(Math.PI / 2); c.translate(0, 2.94, 0); col(c, 0xe8e4dc); { const f = new THREE.ShapeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, -b)))); f.rotateX(-Math.PI / 2); f.translate(0, 0.02, 0); col(f, 0x4a2e28); B(1.3, 0.016, 1.0, 5.45, 0.03, -13.9, 0x26201e); }
    { const g = new THREE.CylinderGeometry(0.15, 0.17, 0.07, 18); g.translate(5.5, 2.9, -14.3); col(g, 0xf4efe0); k.halo(5.5, 2.8, -14.3, 0.9, 0xffe8c0); }
    // (the front wall itself, and the shut-off corner behind it)
    blk(-3.6, zN - 0.02, x, zN + 0.16, 3.2); blk(-10.34, -16.26, -3.53, zN, 3.0); for (let a = 0.3; a < 2.2; a += 0.16) blk(a, zN, a + 0.17, -12.44 - (a - 0.3), 3.2); blk(2.2, zN, 4.2, -14.24, 3.2); k.colliders.push({ min: new THREE.Vector3(0.3, 0, zN), max: new THREE.Vector3(4.2, 3.2, -14.24) }); }

  // (the hotel's own walls, as walls.js knows them: what's behind one isn't drawn. Each side's tried by tools/walls.mjs like any other)
  // (one thin box to each flat piece of wall, where it's really drawn: the boards and the brick under them aren't quite in line)
  { const H = HOTEL, [A0, A1] = H.arch, T = k.tallTurned = k.tallTurned || [], X = (x0, x1, z, n, y0, y1) => T.push([x1 - x0, y1 - y0, 0.1, (x0 + x1) / 2, (y0 + y1) / 2, z - n * 0.05, 0]), Z = (z0, z1, x, n, y0, y1) => T.push([0.1, y1 - y0, z1 - z0, x - n * 0.05, (y0 + y1) / 2, (z0 + z1) / 2, 0]);
    for (const [a, b] of [[H.x[3], A0], [A1, H.x[0]]]) { X(a, b, H.n, -1, 0.5, 5.6); X(a + 0.06, b - 0.06, H.s - 0.06, 1, 0, 2.95); } X(H.x[3], H.x[0], H.s, 1, 2.9, 5.6);
    Z(H.n + 0.06, H.s - 0.06, H.x[3] + 0.06, -1, 0, 2.95); Z(H.n, H.s, H.x[3], -1, 2.9, 5.6); Z(-32.1, H.s - 0.06, H.x[0] - 0.06, 1, 0, 2.95); Z(H.n + 0.06, -32.1, H.x[0] - 0.01, 1, 0.12, 2.95); Z(H.n, H.s, H.x[0], 1, 2.9, 5.6); }

  // ---------------------------------------------------------------- the entrance porch: it fills the corner between the front and the wing, a tiled roof sloping up from each of its two fronts, the doorway cut
  // across its outer corner under a maroon awning of its own (the owner's pictures, 2027-01-02: "an extended bit of the entrance on the left too")
  if (late()) await breath(); { const { a: XA, b: ZB, az, bx } = PUB.porch, xi = NE.x1, zi = EW.z0, OAK = 0x2a1f1a, OAK2 = 0x342722, D = [(XA + bx) / 2, (az + ZB) / 2], Ld = Math.hypot(XA - bx, az - ZB), L = [(XA - bx) / Ld, (az - ZB) / Ld], N = [L[1], -L[0]], ry = Math.atan2(N[0], N[1]);
    const P = (s, d) => [D[0] + L[0] * s + N[0] * d, D[1] + L[1] * s + N[1] * d], db = (w, h, dd, s, y, d, c, r = 0) => { const [x, z] = P(s, d); if (r) BV(w, h, dd, x, y, z, c, ry, r); else B(w, h, dd, x, y, z, c, ry); };      // (the doorway's own space: s along it to the left, d out of it)
    const SILL = 1.02, HEAD = 2.16, yE = 2.44, yT = 4.09;
    // the floor: dark red quarry tiles; a worn mat inside the door
    { const g = new THREE.ShapeGeometry(new THREE.Shape([[xi, zi], [XA, zi], [XA, az], [bx, ZB], [xi, ZB]].map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.03, 0); col(g, 0x54332a); db(1.3, 0.016, 0.8, 0.02, 0.04, -0.75, 0x26201e); db(Ld - 0.3, 0.05, 0.12, 0.05, 0.02, 0.02, 0x3c3430); }
    // the two fronts: old red bricks laid every way up to the sill, black oak over them, two arched lights of stained glass in each. u runs along the front from the building out
    const glass = stainedTex(), gm = new THREE.MeshLambertMaterial({ map: glass, side: THREE.DoubleSide }), panes = [];
    for (const [len, at, nx, nz] of [[zi - az, (u, o) => [XA + o, zi - u], 1, 0], [bx - xi, (u, o) => [xi + u, ZB - o], 0, -1]]) { const along = nx ? (w, d) => [d, w] : (w, d) => [w, d], bx3 = (u0, u1, y0, y1, o, d, c, kind) => { const [x, z] = at((u0 + u1) / 2, o - d / 2), [w, dd] = along(u1 - u0, d); if (kind) TB(kind, w, y1 - y0, dd, x, (y0 + y1) / 2, z, 0, 1.2); else B(w, y1 - y0, dd, x, (y0 + y1) / 2, z, c); };
      const e = len - 0.22, j = nx ? 0.18 : 0.06; bx3(nx ? 0.0 : 0.0, e, 0, SILL, 0.0, 0.2, 0, 'porch'); bx3(0, e, SILL, SILL + 0.1, 0.03, 0.24, OAK); bx3(0, e, HEAD, yE - 0.02, 0.01, 0.18, OAK); bx3(0, j, 0, yE - 0.1, 0.03, 0.2, OAK2); const m = (j + e) / 2; bx3(m - 0.05, m + 0.05, SILL + 0.1, HEAD, 0.02, 0.14, OAK2); bx3(e - 0.03, e + 0.01, SILL + 0.1, HEAD, 0.02, 0.14, OAK2);
      for (const [a, b] of [[j, m - 0.05], [m + 0.05, e - 0.03]]) { const g = new THREE.PlaneGeometry(b - a, HEAD - SILL - 0.1); g.rotateY(Math.atan2(nx, nz)); const [x, z] = at((a + b) / 2, -0.03); g.translate(x, (SILL + 0.1 + HEAD) / 2, z); panes.push(g); const q = at((a + b) / 2, 0.0); (k.wxWindows = k.wxWindows || []).push({ x: q[0], z: q[1], nx, nz, y: 1.64, w: b - a - 0.06, h: 0.96 }); }
      { const [x, z] = at(len - 0.11, -0.1); BV(0.22, yE - 0.05, 0.22, x, (yE - 0.05) / 2, z, OAK2, 0, 0.018); }      // (the square post at the doorway)
      // the eave: a white board, its soffit, the black gutter; the box of plants hung under the lights
      const a = at(0, 0.16), b = at(len + (nx ? 0.06 : -0.02), 0.16); sh.eave([a[0], yE + 0.01, a[1]], [b[0], yE + 0.01, b[1]], [nx, 0, nz], 0.17); { const [x, z] = at(m + (nx ? -0.02 : 0.06), 0.12); planter(x, z, nx, nz, nx ? 0.8 : 0.66); } }
    scene.add(new THREE.Mesh(mergeGeometries(panes), gm));
    // the roof. Its two slopes run up to a flat lead top in the corner and meet in a short hip; from there a level ridge runs out to the awning, with a valley each side of it
    if (late()) await breath(); { const xe = XA + 0.19, ze = ZB - 0.18, xt = 7.58, zt = -13.44, yr = 3.7, f = (yT - yr) / (yT - yE), HP = [xt + (xe - xt) * f, yr, zt + (ze - zt) * f], VA = [xe, yE, -13.95], VB = [7.83, yE, ze], [ex, ez] = P(0.02, 0.27), ER = [ex, yr, ez], up = [0, 1, 0], t = 1.2;
      const ka = Math.hypot(1, (yT - yE) / (xe - xt)), kb = Math.hypot(1, (yT - yE) / (zt - ze)), uvD = (q) => [((q[0] - D[0]) * N[0] + (q[2] - D[1]) * N[1]) / t, (q[1] - yE) * 1.3 / t];
      face('tile', [[xe, yE, zi], VA, HP, [xt, yT, zt], [xt, yT, zi]], (q) => [q[2] / t, (xe - q[0]) * ka / t], [1, 1, 0]); face('tile', [[xi, yE, ze], VB, HP, [xt, yT, zt], [xi, yT, zt]], (q) => [q[0] / t, (q[2] - ze) * kb / t], [0, 1, -1]);
      face('tile', [HP, ER, VA], uvD, [L[0], 1, L[1]]); face('tile', [HP, ER, VB], uvD, [-L[0], 1, -L[1]]);
      { const g = new THREE.ShapeGeometry(new THREE.Shape([[xi, zi], [xt, zi], [xt, zt], [xi, zt]].map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, yT - 0.01, 0); col(g, 0x8d9297); }
      // (lead: along both top edges, down the valleys, and the pale mortar where each slope meets a wall; the steps of lead in the brick beside it)
      const lead = (p, q, w = 0.14, c = 0xa9adb1) => beam([p[0], p[1] + 0.02, p[2]], [q[0], q[1] + 0.02, q[2]], w, 0.035, c); lead([xt, yT, zi], [xt, yT, zt], 0.16); lead([xi, yT, zt], [xt, yT, zt], 0.16); lead(HP, VA, 0.09, 0x8f9498); lead(HP, VB, 0.09, 0x8f9498); lead([xe, yE, zi - 0.05], [xt, yT, zi - 0.05], 0.12, 0xb7b0a4); lead([xi + 0.05, yE, ze], [xi + 0.05, yT, zt], 0.12, 0xcfccc4);
      for (let i = 0; i < 8; i++) { const q = (i + 0.5) / 8, y = yE + (yT - yE) * q; if (y < YB) B(0.2, 0.12, 0.012, xe + (xt - xe) * q + 0.1, y + 0.1, zi - 0.012, 0x7d8388); }
      sh.ridge([xt, yT + 0.02, zt], [HP[0], HP[1] + 0.03, HP[2]], 0x6a4a3c, 0x5a3e32); sh.ridge([HP[0], HP[1] + 0.02, HP[2]], [ER[0], ER[1] + 0.02, ER[2]], 0x7c5a44, 0x66483a); for (const V of [VA, VB]) beam([ER[0], ER[1] - 0.02, ER[2]], [V[0], V[1] + 0.02, V[2]], 0.09, 0.07, 0x8a7a62);
      // (the boarding under it, seen from inside the porch)
      { const g = new THREE.ShapeGeometry(new THREE.Shape([[xi, zi], [XA, zi], [XA, az], [bx, ZB], [xi, ZB]].map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2); g.translate(0, yE - 0.1, 0); col(g, 0x3a2c25); }
      // the awning: maroon canvas on a frame, a triangle to the front and a cheek folding back to the tiles each side, a loose edge hanging along the bottom; the O, "Hotel & Pub"
      if (late()) await breath(); { const tx = canvasTex(1024, 640, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#b45568'); q.addColorStop(0.55, '#ae4a5e'); q.addColorStop(1, '#a44458'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(255,225,225,0.022)' : 'rgba(0,0,0,0.035)'; const x = (i * 197.3) % w, y = (i * 331.7) % h; g.beginPath(); g.ellipse(x, y, 20 + i % 50, 5 + i % 13, (i % 7) * 0.4, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, h * 0.915, w, 3);
          oLogo(g, w / 2 + 6, 300, 118, '#ead2dc'); g.fillStyle = '#e6d3da'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '300 126px "Century Gothic", "Avenir Next", Futura, "Trebuchet MS", Arial, sans-serif'; g.fillText('Hotel & Pub', w / 2 + 6, 505, 800); });
        const W2 = 0.97, yb = 2.57, v = 0.19, df = 0.64, A = [...P(W2, df)], C = [...P(-W2, df)], T = P(0.02, 0.62), FA = [A[0], yb, A[1]], FC = [C[0], yb, C[1]], FT = [T[0], yr + 0.02, T[1]], RA = [VA[0] + 0.02, yE + 0.07, VA[2] - 0.01], RC2 = [VB[0] + 0.01, yE + 0.07, VB[2] - 0.02], RT = [ER[0], yr + 0.05, ER[2]], Q = [], U = [], dn = (q) => [q[0] + N[0] * 0.01, q[1] - v, q[2] + N[1] * 0.01], tri = (...q) => { for (const [p, uv] of q) { Q.push(...p); U.push(...uv); } };
        tri([FA, [0, 0.085]], [FC, [1, 0.085]], [FT, [0.5, 1]]); const plain = (a, b, c, m = 0.03) => tri([a, [m, 0.9]], [b, [m + 0.05, 0.9]], [c, [m + 0.03, 0.97]]), lit = (a, b, c, e) => { plain(a, b, c); plain(a, c, e); }; lit(RA, FA, FT, RT); lit(FC, RC2, RT, FT); { const n = 12; for (const [a, b] of [[FA, FC], [RA, FA], [FC, RC2]]) for (let i = 0; i < n; i++) { const at2 = (s) => { const w = a === FA ? Math.sin(s * 21) * 0.012 : 0; return [a[0] + (b[0] - a[0]) * s + N[0] * w, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s + N[1] * w]; }, p = at2(i / n), q = at2((i + 1) / n), pd = dn(p), qd = dn(q); pd[1] += Math.sin(i * 1.9) * 0.008; qd[1] += Math.sin((i + 1) * 1.9) * 0.008; tri([pd, [i / n, 0.0]], [qd, [(i + 1) / n, 0.0]], [q, [(i + 1) / n, 0.08]]); tri([pd, [i / n, 0.0]], [q, [(i + 1) / n, 0.08]], [p, [i / n, 0.08]]); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide, color: new THREE.Color(1.5, 2.05, 1.8) })));
        for (const [p, q] of [[FA, FC], [FA, FT], [FC, FT], [RA, FA], [RC2, FC], [RT, FT]]) tube([p[0] - N[0] * 0.03, p[1] - 0.03, p[2] - N[1] * 0.03], [q[0] - N[0] * 0.03, q[1] - 0.03, q[2] - N[1] * 0.03], 0.013, 0x8f9296, 6); } }
    // the doorway: a black beam over it, and its two doors folded back inside: oak, glass over carved panels, the licence and the card stickers on the glass
    db(Ld - 0.1, 0.24, 0.16, 0, HEAD + 0.1, -0.05, OAK); db(Ld - 0.3, 0.1, 0.12, 0, HEAD - 0.06, -0.08, OAK2); for (const sg of [1, -1]) { const s = sg * 0.74, dm = -0.52; db(0.05, 2.0, 0.82, s, 1.05, dm, 0x35241c, 0.008); for (const f of [-1, 1]) { const S = s + f * 0.027; db(0.008, 0.86, 0.6, S, 1.5, dm, 0x39424a); for (let i = 0; i < 9; i++) db(0.014, 0.72, 0.034, S, 0.56, dm - 0.3 + i * 0.075, i % 2 ? 0x4a3226 : 0x3e2a20); db(0.014, 0.05, 0.68, S, 0.98, dm, 0x2c1e18); db(0.03, 0.2, 0.05, S + f * 0.01, 1.06, dm - 0.33, 0x8a7440); }
      if (sg < 0) for (const [y, d2, h, c] of [[1.8, 0.06, 0.13, 0x4a5a62], [1.64, 0.1, 0.1, 0x9a6a58], [1.5, 0.08, 0.08, 0x5a7c92], [1.2, 0.04, 0.17, 0xa2ae4a]]) db(0.006, h, 0.1, s + 0.033, y, dm + d2, c); for (const dd of [-0.34, -0.17, 0, 0.17, 0.34]) { const [x, z] = P(s, dm + dd); k.blockers.push({ x0: x - 0.04, x1: x + 0.04, z0: z - 0.04, z1: z + 0.04, y1: 2.06, pad: 0.12 }); } }
    k.label('FIRE DOOR\nKEEP SHUT', 0.2, 0.36, [xi + 0.02, 1.5, -14.42], [0, Math.PI / 2, 0], { bg: '#e9e4e2', fg: '#a8242c', border: null, size: 54 });
    { const [x, z] = P(0, -0.9), g = new THREE.CylinderGeometry(0.16, 0.18, 0.08, 18); g.translate(x, yE - 0.15, z); col(g, 0xf4efe0); k.halo(x, yE - 0.25, z, 0.9, 0xffe0b0); }
    // (the black pipe down the corner by the wing; a wire over the roof with its white bulbs)
    tube([XA + 0.1, 0, zi - 0.1], [XA + 0.1, yE - 0.1, zi - 0.1], 0.045, BLACK, 10); { let p = null; for (let i = 0; i <= 10; i++) { const a = i / 10, q = [7.9 - a * 1.55, yT + 0.32 - Math.sin(a * Math.PI) * 0.1, zi - 0.1 - a * 2.4]; if (p) tube(p, q, 0.009, 0x131416, 5); p = q; if (i % 3 === 1) { const g = new THREE.SphereGeometry(0.022, 6, 5); g.translate(q[0], q[1] - 0.02, q[2]); col(g, 0xf4f6ff); } } }
    // you walk through the doorway, not its walls
    blk(XA - 0.2, az, XA + 0.02, zi, 2.4); blk(xi, ZB - 0.02, bx, ZB + 0.2, 2.4); }
  // a black trough on brackets under a window, full: spiky grass at the back, grey eucalyptus, lime and green leaves, silver strings hanging over the front
  function planter(cx, cz, nx, nz, w) { const ux = nx ? 0 : 1, uz = nx ? 1 : 0, at = (s, y, d) => [cx + ux * s + nx * d, y, cz + uz * s + nz * d], put = (g, c) => col(g, c), leaf = (L2, W2, p, yaw, lift, roll, c) => { const g = new THREE.BufferGeometry(), v = []; const a = [0, 0, 0], b = [L2 * 0.45, 0.012, W2 / 2], d = [L2 * 0.45, 0.012, -W2 / 2], e = [L2, -L2 * 0.12, 0]; for (const t of [[a, b, d], [b, e, d]]) for (const q of t) v.push(...q); for (const t of [[a, d, b], [b, d, e]]) for (const q of t) v.push(...q); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.rotateX(roll); g.rotateZ(lift); g.rotateY(yaw); g.translate(...p); put(g, c); };
    { const g = new THREE.BoxGeometry(nx ? 0.2 : w, 0.2, nx ? w : 0.2), q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) { q.setX(i, q.getX(i) * 0.84); q.setZ(i, q.getZ(i) * 0.84); } g.computeVertexNormals(); g.translate(cx, 0.94, cz); put(g, 0x18191b); } for (const s of [-w * 0.34, w * 0.34]) B(nx ? 0.16 : 0.03, 0.03, nx ? 0.03 : 0.16, ...at(s, 0.84, -0.02), 0x111214);
    for (let i = 0; i < 46; i++) { const h = 0.42 + rnd() * 0.34, g = new THREE.ConeGeometry(0.006, h, 3, 1, true); g.translate(0, h / 2, 0); g.rotateZ((rnd() - 0.5) * 0.9); g.rotateY(rnd() * 6.3); g.translate(...at((rnd() - 0.5) * 0.24, 1.0, -0.02 + (rnd() - 0.5) * 0.06)); put(g, [0x55643a, 0x66713f, 0x47583a, 0x7a7a4c][i & 3]); }
    for (let i = 0; i < 11; i++) { const s0 = (i / 10 - 0.5) * w * 0.86, a = (rnd() - 0.5) * 0.7, L2 = 0.2 + rnd() * 0.16; for (let j = 0; j < 9; j++) { const t = (j + 1) / 9, g = new THREE.CircleGeometry(0.019 + rnd() * 0.012, 6); g.rotateX((rnd() - 0.5) * 1.4); g.rotateY(Math.atan2(nx, nz) + (rnd() - 0.5) * 1.4); g.translate(...at(s0 + a * t * L2 + (j & 1 ? 0.018 : -0.018), 1.02 + t * L2, 0.02 + t * 0.04)); put(g, [0x7f958c, 0x8aa096, 0x6d857e, 0x93a79c][(i + j) & 3]); const b = g.clone(); b.scale(1, 1, 1); } }
    for (let i = 0; i < 26; i++) leaf(0.13 + rnd() * 0.09, 0.055 + rnd() * 0.03, at((rnd() - 0.5) * w * 0.8, 1.03 + rnd() * 0.05, 0.03 + rnd() * 0.05), rnd() * 6.3, 0.25 + rnd() * 0.5, (rnd() - 0.5) * 0.7, [0xa9c25e, 0xbccf7a, 0x8fb04c, 0xcdd6a2][i & 3]); for (let i = 0; i < 30; i++) leaf(0.17 + rnd() * 0.12, 0.022, at((rnd() - 0.5) * w * 0.9, 1.03, 0.02 + rnd() * 0.06), rnd() * 6.3, 0.5 + rnd() * 0.6, 0, [0x6f9440, 0x5b8236, 0x86a84c][i % 3]);
    for (let i = 0; i < 13; i++) { const s = (i / 12 - 0.5) * w * 0.94, n = 5 + Math.floor(rnd() * 8); for (let j = 0; j < n; j++) { const g = new THREE.CircleGeometry(0.012 + rnd() * 0.007, 5); g.rotateY(Math.atan2(nx, nz) + (rnd() - 0.5)); g.translate(...at(s + (rnd() - 0.5) * 0.024, 1.03 - j * 0.032, 0.115 + Math.min(j, 2) * 0.006)); put(g, [0xb4beb6, 0xc6cec6, 0x9aa89e][j % 3]); } } }

  return { BRICK, sh };
}
