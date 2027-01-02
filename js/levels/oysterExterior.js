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
import { canvasTex } from './kit.js';
import { bev } from './surface.js';
import { shell, WHITE } from './oysterShell.js';
import { REST_WIN } from './oysterRestaurant.js';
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

// ---- WHERE IT ALL STANDS (metres, the pub's own coordinates; worked out from the owner's five pictures from the air, each corner found in two or more of them: true to about
// half a metre. What's indoors is as it was, 6 m longer to the front than the real one, so everything from the front door to the road is that much further out)
export const HOTEL = { x: [7.4, -4.2, -15.8, -27.4], n: -44, s: -27.6, arch: [-13.2, -8.8] };      // its three blocks' sides, the front wall, the back one; the way through under the middle one
export const ANNEX = { x0: -34.4, x1: -27.4, z0: -42, z1: -31 };
const Y0 = 2.95;

export async function buildExterior(k, scene, { blk, brick = null }) {
  if (late()) await breath(); const BRICK = brick || photoBrickTex(), BOARD = boardTex(), TILE = tileTex();
  const sh = shell(k, scene, { brick: BRICK, board: BOARD, tile: TILE, dark: () => tileTex(['#6a5244', '#735a4a', '#604a3e', '#7a6252', '#584438']) }), { col, B, BV, TB, roof, hipped, flat, win, gothic, oriel, door, pipe, solar, face, beam, tube } = sh;
  const BLACK = 0x161616, BK = 0x1a1b1d, air = (x0, x1, y0, y1, z0, z1) => k.colliders.push({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) });
  const wallUV = (q) => [(q[0] + q[2]) / 1.2, q[1] / 1.2];
  const wallX = (kind, x0, x1, y0, y1, z, nz) => face(kind, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], wallUV, [0, 0, nz]), wallZ = (kind, z0, z1, y0, y1, x, nx) => face(kind, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], wallUV, [nx, 0, 0]);
  // (where the boards stop and the brick starts: a black board along the foot of them, standing off the brick)
  const foot = (x0, z0, x1, z1, y = 3.0) => { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0); B(X ? Math.abs(x1 - x0) + 0.06 : 0.06, 0.16, X ? 0.06 : Math.abs(z1 - z0) + 0.06, (x0 + x1) / 2, y, (z0 + z1) / 2, 0x141518); };

  // ---------------------------------------------------------------- THE PUB: two tall blocks side by side, three floors under two steep roofs (an M from the front and the back)
  const NE = { x0: -1.8, x1: 6.28, z0: -14.34, z1: 8.04 }, NW = { x0: -9.88, x1: -1.8, z0: -16.24, z1: 8.04 };
  const rNE = roof({ ax: 'z', a0: NE.z0, a1: NE.z1, c0: NE.x0, c1: NE.x1, e0: 9, ry: 12.2, walls: 2.98, sides: [0, 1], eaves: [0, 1] });
  const rNW = roof({ ax: 'z', a0: NW.z0, a1: NW.z1, c0: NW.x0, c1: NW.x1, e0: 9, ry: 12.2, walls: 2.98, sides: [1, [[NW.z0, NE.z0]]], eaves: [1, [[NW.z0 - 0.3, NE.z0 - 0.2]]] });
  if (late()) await breath(); solar(rNE, 1, -13.4, 1.15, 5, 2); solar(rNE, 1, 2.9, 1.15, 4, 2); solar(rNW, 1, -15.2, 1.3, 10, 2); solar(rNW, 1, -3.4, 1.3, 10, 2);
  for (const [x, z] of [[NE.x1, NE.z0], [NW.x0, NW.z0], [NW.x0, NW.z1], [NE.x1, NE.z1], [NW.x1, NW.z0]]) B(0.1, 6.0, 0.1, x + (x > 0 ? 0.01 : x < -5 ? -0.01 : 0.01), 6.0, z + (z > 0 ? 0.01 : -0.01), 0x141414);      // (the corner boards)
  foot(NW.x0, NW.z0, NW.x1, NW.z0); foot(NE.x0, NE.z0, NE.x1, NE.z0); foot(NE.x1, NE.z0, NE.x1, -12.22); foot(NW.x0, -16.2, NW.x0, -8.9);
  // (the left block's corner hangs out over the ground floor's: its white underside, and the post it stands on)
  B(NW.x1 + 4.44, 0.05, 1.1, (NW.x1 - 4.44) / 2, 2.96, -15.68, 0xe8e4dc); B(0.16, 2.95, 0.16, -1.92, 1.475, -16.1, BK); blk(-2.04, -16.22, -1.8, -15.98, 2.95);
  // the front: two wide windows at the top of the left block and two under them, one in the right one's gable; round the corner over the porch, one above the other
  for (const x of [-7.75, -3.95]) { win(x, NW.z0, 0, -1, 7.65, 1.9, 1.05, 3, { open: x < -5 ? [0] : [2] }); win(x, NW.z0, 0, -1, 4.6, 1.05, 1.05, 2, { open: [1] }); }
  win(2.24, NE.z0, 0, -1, 7.55, 1.0, 1.1, 1, { open: [0] }); win(NE.x1, -13.2, 1, 0, 7.45, 1.35, 1.1, 2, { open: [1] }); win(NE.x1, -13.2, 1, 0, 4.6, 1.35, 1.1, 2, { open: [0] }); win(NW.x1, -15.3, 1, 0, 7.6, 0.8, 1.0, 1);
  win(NW.x0, -12.6, -1, 0, 7.6, 0.9, 1.05, 1); win(NW.x0, 6.4, -1, 0, 7.6, 0.9, 1.05, 1, { open: [0] }); win(NW.x0, 7.0, -1, 0, 4.7, 0.6, 0.6, 1);
  if (late()) await breath();      // the back, over the flat roofs
  win(-6.5, NW.z1, 0, 1, 7.55, 2.0, 1.0, 3, { open: [1] }); win(-3.9, NW.z1, 0, 1, 7.55, 0.9, 1.0, 1); win(-8.7, NW.z1, 0, 1, 4.5, 0.9, 1.15, 1, { open: [0] }); win(-6.9, NW.z1, 0, 1, 4.5, 0.9, 1.15, 1);
  win(3.9, NE.z1, 0, 1, 7.55, 1.8, 1.0, 2, { open: [0] }); win(1.4, NE.z1, 0, 1, 7.55, 0.9, 1.0, 1); win(4.4, NE.z1, 0, 1, 4.5, 1.2, 1.15, 2);
  // (the steakhouse's board on the brick by the door, under the bridge)
  BV(1.75, 0.95, 0.05, -2.05, 1.75, -15.27, 0x101011, 0, 0.015); k.label("Angela's\nSTEAKHOUSE RESTAURANT", 1.68, 0.88, [-2.05, 1.75, -15.3], [0, Math.PI, 0], { bg: '#101011', fg: '#d8b25a', border: '#8a6a2c', size: 90 });
  // the ground floor at the front: the toilets' frosted ones
  for (const x of [-9.2, -7.3, -5.4]) win(x, -16.2, 0, -1, 2.0, 0.85, 0.62, 1, { open: x < -9 ? [0] : [] }); for (const x of [-3.5, -0.6]) win(x, -15.24, 0, -1, 2.0, 0.85, 0.62, 1);
  air(NW.x0, NE.x1, 3.4, 12, NE.z0, NE.z1); air(NW.x0, NW.x1, 3.4, 12, NW.z0, NE.z0);

  // ---------------------------------------------------------------- THE WING ON THE CAR PARK: its end wall's the one you drive past, a clipped gable with a gutter along the top of it;
  // the eave's high at the front, where the gold name is, and comes right down to the ground floor at the back
  if (late()) await breath(); const EW = { x0: 6.28, x1: 10.84, z0: -12.22, z1: 5.2 }, RC = -5.2;      // (right up beside the porch, and 4 m further out than it: the owner, 2027-01-02)
  const rE = roof({ ax: 'x', a0: 3.3, a1: EW.x1, c0: EW.z0, c1: EW.z1, e0: 5.6, e1: 3.35, rc: RC, ry: 11.6, hip1: 9.2, end0: false, walls: 2.98, sides: [[[EW.x0, EW.x1]], [[EW.x0, EW.x1]]], eaves: [[[EW.x0 + 0.05, EW.x1 + 0.3]], [[EW.x0 + 0.05, EW.x1 + 0.3]]] });
  solar(rE, 0, 6.75, 1.0, 4, 2); foot(EW.x1, EW.z0, EW.x1, EW.z1); foot(EW.x0, EW.z0, EW.x1, EW.z0); flat([[EW.x0, EW.z1], [EW.x1, EW.z1], [EW.x1, 8.24], [EW.x0, 8.24]], 3.12, { edges: [1, 2] });
  for (const [z, w, h] of [[RC - 1.0, 0.72, 1.05], [RC + 1.7, 0.72, 1.05], [RC + 2.8, 0.55, 0.9]]) win(EW.x1, z, 1, 0, 8.35, w, h, 1, { open: z < RC ? [0] : [], top: 0.4 });
  { const r = roof({ ax: 'z', a0: -2.4, a1: 1.1, c0: 6.7, c1: 8.3, e0: 8.2, ry: 9.05, end0: false, o: 0.18, og: 0.24, walls: 6.3 }); void r; win(7.5, 1.1, 0, 1, 7.55, 1.1, 1.05, 2, { open: [0] }); }      // (the dormer on its back slope)
  air(EW.x0, EW.x1, 3.4, 9, EW.z0, EW.z1);
  // what's on that wall: the black cable tray along the top of the brick with its loops, the downpipe from the gutter in the middle of the gable, the doors, the notices, the bins' picket pen
  { const X = EW.x1 + 0.02, G = 0x2a2c30; B(0.05, 0.1, 19.0, X + 0.02, 2.86, -2.0, 0x1c1d20); for (let z = -11.2; z < 7.6; z += 0.9) B(0.02, 0.16, 0.05, X + 0.05, 2.87, z, 0x101113);
    for (const [z0, z1, y] of [[1.2, 7.5, 2.6], [-4.9, 1.1, 2.74], [-8.6, -6.9, 2.3]]) { let p = null; for (let i = 0; i <= 10; i++) { const t = i / 10, q = [X + 0.02, y - Math.sin(t * Math.PI) * 0.09, z0 + (z1 - z0) * t]; if (p) tube(p, q, 0.014, i % 2 ? 0x8d9096 : 0x85888e, 5); p = q; } }
    pipe(X - 0.02, RC + 0.5, 0, 9.0, 1, 0); pipe(X - 0.02, EW.z0 + 0.25, 0, 5.3, 1, 0);
    door(X, 5.3, 1, 0, { w: 0.95, h: 2.1, c: 0x241f1d, plank: 7 }); door(X, -3.5, 1, 0, { w: 0.8, h: 2.05, c: 0x1f1c1b, plank: 6 }); door(X, -6.3, 1, 0, { w: 0.78, h: 2.05, c: 0x2a2422, leaves: 2, plank: 6 }); door(X, 7.25, 1, 0, { w: 0.5, h: 1.5, c: 0x2a2624, plank: 3, step: 0.2 });
    if (late()) await breath(); const note = (t, w, h, y, z, o) => k.label(t, w, h, [X + 0.04 + (o.off || 0), y, z], [0, Math.PI / 2, 0], { border: null, size: 54, ...o });
    note('DANGER\nHIGH VOLTAGE', 0.24, 0.24, 1.72, 5.3, { bg: '#ffd21a', fg: '#111', border: '#111', off: 0.06 }); note('FIRE DOOR\nKEEP SHUT', 0.2, 0.13, 1.45, 5.3, { bg: '#1f5fb0', fg: '#fff', off: 0.06, size: 70 });
    note('POLITE NOTICE\nPARKING IS FOR PATRONS\nOF THE OYSTERFLEET ONLY', 0.5, 0.56, 2.15, 0.4, { bg: '#f6c9d6', fg: '#8c1034', border: '#fff' }); note('CCTV IN\nOPERATION', 0.2, 0.26, 1.72, 0.4, { bg: '#fff', fg: '#222' });
    note('DELIVERIES\nRING BELL', 0.34, 0.42, 1.6, -6.65, { bg: '#f4f4f0', fg: '#333', off: 0.06 }); note('KITCHEN\nNO ENTRY', 0.34, 0.4, 1.75, -11.2, { bg: '#b3202c', fg: '#fff' });
    // the electric car's charger, its lead coiled on a hook
    BV(0.14, 0.42, 0.26, X + 0.08, 1.35, 6.62, 0x16181b, 0, 0.03); B(0.01, 0.1, 0.14, X + 0.155, 1.44, 6.62, 0x2a6a4a); { const g = new THREE.TorusGeometry(0.13, 0.016, 6, 18); g.rotateY(Math.PI / 2); g.translate(X + 0.09, 1.02, 6.62); col(g, 0x101214); } note('EV CHARGING', 0.24, 0.12, 1.72, 6.62, { bg: '#f4f4f0', fg: '#1b6a3a', size: 70 });
    // two bulkhead lamps over the doors, and a floodlight up by the gutter
    for (const z of [-3.5, 5.3]) { BV(0.1, 0.1, 0.26, X + 0.06, 2.42, z, 0xe8e6dc, 0, 0.03); k.halo(X + 0.14, 2.42, z, 0.5, 0xfff0cc); }
    // the bins' pen: black palings on rails, leaning a bit, a bin behind them
    for (let i = 0; i < 11; i++) { const z = -9.35 + i * 0.16; B(0.02, 1.35 + (i * 0.37 % 1) * 0.07, 0.11, X + 0.95, 0.72, z, i % 3 ? 0x1a1a1c : 0x222225); } for (let i = 0; i < 6; i++) for (const z of [-9.42, -7.6]) B(0.11, 1.38, 0.02, X + 0.08 + i * 0.16, 0.71, z, 0x1b1b1d);
    for (const y of [0.35, 1.1]) B(0.04, 0.07, 1.8, X + 0.92, y, -8.51, 0x141416); BV(0.6, 1.02, 0.56, X + 0.42, 0.55, -8.9, 0x3a3d42, 0, 0.04); BV(0.64, 0.07, 0.6, X + 0.42, 1.09, -8.9, 0x2a2c30, 0, 0.02); BV(0.56, 1.0, 0.56, X + 0.42, 0.54, -8.12, 0x4a2c1c, 0, 0.04); BV(0.6, 0.07, 0.6, X + 0.42, 1.08, -8.12, 0x3a2216, 0, 0.02);
    blk(10.6, -9.48, X + 0.98, -7.54, 1.45); void G; }

  // ---------------------------------------------------------------- over the kitchens: the low wing to the restaurant (clipped the same, its tiles coming down nearly to your head at the back), and the
  // flat-topped bit in front of it
  if (late()) await breath(); roof({ ax: 'x', a0: -14.4, a1: -8.1, c0: -8.9, c1: 5.3, e0: 5.6, e1: 3.3, rc: -1.9, ry: 10.3, hip0: 8.3, end1: false, walls: 2.98, sides: [[[-14.4, -9.88]], [[-14.4, -9.88]]], eaves: [[[-14.7, -9.95]], [[-14.7, -9.95]]] });
  for (const z of [-3.1, -0.9]) win(-14.4, z, -1, 0, 7.6, 0.85, 1.0, 1, { open: z < -2 ? [0] : [] }); win(-14.4, -5.6, -1, 0, 5.3, 0.6, 0.6, 1);
  roof({ ax: 'z', a0: -1.4, a1: 1.5, c0: -12.95, c1: -11.35, e0: 8.15, ry: 9.0, end0: false, o: 0.18, og: 0.24, walls: 6.4 }); win(-12.15, 1.5, 0, 1, 7.5, 1.1, 0.95, 2, { open: [1] });
  wallX('board', -13.5, NW.x0, 3.0, 6.3, -14.62, -1); wallZ('board', -14.62, -8.9, 3.0, 6.3, -13.5, -1); flat([[-13.5, -14.62], [NW.x0, -14.62], [NW.x0, -8.9], [-13.5, -8.9]], 6.3, { edges: [0, 3] }); foot(-13.5, -14.62, NW.x0, -14.62); win(-11.7, -14.62, 0, -1, 4.7, 1.0, 1.05, 2, { open: [0] });
  flat([[-16.88, -14.58], [-13.5, -14.58], [-13.5, -8.88], [-14.4, -8.88], [-13.9, -9.7]], 3.12, { edges: [0] });
  air(-14.4, NW.x0, 3.4, 9, -14.6, 5.3);

  // ---------------------------------------------------------------- the back: flat roofs over the conservatory and the gambling room, and the eight-sided tower up on them, its windows all round
  flat([[-9.95, 8.04], [4.72, 8.04], [4.72, 16.32], [-9.95, 16.32]], 3.14, { edges: [2, 3] }); flat([[4.72, 8.04], [9.14, 8.04], [9.14, 15.62], [4.72, 15.62]], 3.12, { edges: [1, 2] });
  if (late()) await breath(); { const cx = -1.6, cz = 10.9, R = 3.5, P = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; P.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
    for (let i = 0; i < 8; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 8], mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = (mx - cx) / Math.hypot(mx - cx, mz - cz), nz = (mz - cz) / Math.hypot(mx - cx, mz - cz); if (mz < 8.3) continue;
      face('board', [[ax, 3.1, az], [bx, 3.1, bz], [bx, 6.5, bz], [ax, 6.5, az]], (q) => [Math.hypot(q[0] - ax, q[2] - az) / 1.2, q[1] / 1.2], [nx, 0, nz]); const u = [bx - ax, bz - az], L = Math.hypot(...u);
      if (nz > 0.9) { for (const s of [-0.62, 0.62]) win(mx + u[0] / L * s, mz + u[1] / L * s, nx, nz, 4.95, 1.0, 1.2, 1, { open: s > 0 ? [0] : [] }); } else if (nz > -0.1) win(mx, mz, nx, nz, 4.95, Math.abs(nx) > 0.9 ? 0.95 : 1.35, 1.2, Math.abs(nx) > 0.9 ? 1 : 2, { open: nx > 0 ? [0] : [] });
      B(0.1, 3.4, 0.1, ax, 4.8, az, 0x141414, Math.atan2(nx, nz)); }
    hipped({ pts: P, ye: 6.5, top0: [cx, cz - 0.3], yt: 9.05, o: 0.4, kind: 'tile', rd: [0x93452a, 0x7c3820] }); air(cx - 3.2, cx + 3.2, 3.2, 8, 8, cz + 3.2); }
  // (the plant on the flat roof: two air conditioners on rubber feet, vents)
  for (const [x, z] of [[6.0, 9.4], [7.5, 9.4]]) { BV(0.95, 0.72, 0.36, x, 3.55, z, 0xd4d4cc, 0, 0.03); { const g = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 20); g.rotateX(Math.PI / 2); g.translate(x - 0.15, 3.55, z + 0.19); col(g, 0x2a2c2e); } for (const d of [-0.35, 0.35]) B(0.12, 0.08, 0.5, x + d, 3.16, z, 0x1a1a1a); }
  for (const [x, z] of [[-7.5, 9.6], [3.6, 10.4], [6.6, 13.2]]) { const g = new THREE.CylinderGeometry(0.11, 0.11, 0.5, 12); g.translate(x, 3.38, z); col(g, 0x8a8e92); const h = new THREE.ConeGeometry(0.2, 0.14, 12); h.translate(x, 3.7, z); col(h, 0x7a7e82); }

  // ---------------------------------------------------------------- THE RESTAURANT'S ROOFS: grey slate, hipped, one over the dining room and one over the side room, white eaves over the pointed windows
  if (late()) await breath(); hipped({ pts: [[-26.26, -14.5], [-14.87, -14.5], [-12.45, -10.2], [-12.45, 5.16], [-14.2, 5.16], [-17.6, 10.34], [-27.42, 10.34], [-29.3, 6.76], [-29.3, -10.92]], ye: 3.22, top0: [-21.8, -7.1], top1: [-21.8, 2.9], yt: 7.9, o: 0.36 });
  hipped({ pts: [[-39.1, -8.62], [-29.2, -8.62], [-29.2, 3.34], [-39.1, 3.34]], ye: 3.16, top0: [-34.2, -3.5], top1: [-34.2, -1.8], yt: 6.5, o: 0.36 });
  for (const [x, z, nx, nz, w, y0, y1, kind] of REST_WIN) { const X = x + nx * 0.13, Z = z + nz * 0.13; if (kind === 'frost') win(X, Z, nx, nz, (y0 + y1) / 2, w + 0.1, y1 - y0 + 0.1, w > 1 ? 3 : 1, { top: 0 }); else if (kind === 'exit') door(X, Z, nx, nz, { w: w + 0.05, h: y1, c: 0xf0f0ec, frame: 0xf4f4f0, plank: 1, glass: true }); else gothic(X, Z, nx, nz, y0, w, y1 - y0, Math.max(2, Math.round(w / 0.62))); }

  // ---------------------------------------------------------------- THE HOTEL: three blocks in a row facing the road, black boards over brick, orange roofs with the sun panels on, the first and the last clipped
  // at both ends; the way through to the back under the middle one
  const H = HOTEL, HE = 5.6, HR = 10.6, rH = [];
  for (let i = 0; i < 3; i++) { if (late()) await breath(); const hip = i === 1 ? null : 8.75; rH.push(roof({ ax: 'z', a0: H.n, a1: H.s, c0: H.x[i + 1], c1: H.x[i], e0: HE, ry: HR, hip0: hip, hip1: hip, walls: 2.9, sides: [i === 2 ? 1 : 0, i === 0 ? 1 : 0], eaves: [i === 2 ? 1 : 0, i === 0 ? 1 : 0] })); }
  if (late()) await breath(); solar(rH[0], 1, -42.6, 2.0, 12, 3); for (const i of [1, 2]) { solar(rH[i], 1, -43.2, 2.3, 5, 2); solar(rH[i], 1, -33.0, 2.3, 4, 2); }
  for (const vx of [H.x[1], H.x[2]]) { roof({ ax: 'x', a0: vx - 3.4, a1: vx + 3.4, c0: -37.6, c1: -34.0, e0: 6.7, ry: 8.5, end0: false, end1: false, o: 0.05, eaves: [0, 0] }); const g = new THREE.CylinderGeometry(0.2, 0.24, 1.1, 12); g.translate(vx + 0.5, 8.6, -34.6); col(g, 0xe8e8e4); const c = new THREE.ConeGeometry(0.32, 0.22, 12); c.translate(vx + 0.5, 9.25, -34.6); col(c, 0xd8d8d4); }      // (the little roofs across the valleys, and their white vents)
  for (const x of [H.x[1], H.x[2]]) for (const [z, n] of [[H.n, -1], [H.s, 1]]) pipe(x, z, 0, HE - 0.1, 0, n); for (const [x, z, nx, nz] of [[7.4, -43.7, 1, 0], [7.4, -32.1, 1, 0], [7.4, -27.9, 1, 0], [-27.4, -43.7, -1, 0]]) pipe(x, z, 0, HE - 0.25, nx, nz);
  // the brick under them: the front and the back, the way through left open; the end by the drive brick by the corner, then boards right down to the ground
  const [A0, A1] = H.arch, bi = 0.06; for (const [x0, x1] of [[H.x[3], A0], [A1, H.x[0]]]) { wallX('board', x0, x1, 0.5, 2.95, H.n, -1); wallX('brick', x0 - 0.02, x1 + 0.02, 0, 0.5, H.n - 0.03, -1); B(x1 - x0 + 0.06, 0.05, 0.1, (x0 + x1) / 2, 0.52, H.n - 0.03, 0x141414); }
  for (const [z, n] of [[H.s - bi, 1]]) { wallX('brick', H.x[3] + bi, A0, 0, 2.95, z, n); wallX('brick', A1, H.x[0] - bi, 0, 2.95, z, n); foot(H.x[3], z - n * -0.05, H.x[0], z - n * -0.05, 2.92); }
  wallZ('brick', -32.1, H.s - bi, 0, 2.95, H.x[0] - bi, 1); wallZ('board', H.n + bi, -32.1, 0.12, 2.95, H.x[0] - 0.01, 1); wallZ('brick', H.n + bi, -32.1, 0, 0.2, H.x[0] + 0.02, 1); wallZ('brick', H.n + bi, H.s - bi, 0, 2.95, H.x[3] + bi, -1); foot(H.x[0], -32.1, H.x[0], H.s, 2.92); foot(H.x[3], H.n, H.x[3], H.s, 2.92);
  // the way through: brick either side, a timber ceiling, a lamp each end, the hotel's own door in it
  for (const [x, n] of [[A0, 1], [A1, -1]]) wallZ('brick', H.n + bi, H.s - bi, 0, 2.95, x, n); for (let x = A0 + 0.1; x < A1; x += 0.2) B(0.19, 0.03, H.s - H.n - 0.1, x, 2.78, (H.n + H.s) / 2, Math.round(x * 5) % 2 ? 0x4a2c20 : 0x54331f); for (const z of [H.n + 0.03, H.s - 0.03]) B(A1 - A0, 0.26, 0.14, (A0 + A1) / 2, 2.84, z, 0x1a1a1c);
  for (const z of [-41.5, -35.8, -30.0]) { BV(0.7, 0.07, 0.14, (A0 + A1) / 2, 2.73, z, 0xf4f2e6, 0, 0.02); k.halo((A0 + A1) / 2, 2.62, z, 0.8, 0xfff0cc); }
  door(A1, -36.6, -1, 0, { w: 0.9, h: 2.1, c: 0x7a1a2e, frame: 0xf2f2ee, leaves: 2, plank: 1, glass: true, step: 0.06 }); if (late()) await breath(); k.label('THE OYSTERFLEET HOTEL\nRECEPTION', 1.7, 0.34, [A1 - 0.03, 2.46, -36.6], [0, -Math.PI / 2, 0], { bg: '#7a1a2e', fg: '#f4f0e6', border: null, size: 60 }); door(A0, -32.0, 1, 0, { w: 0.9, h: 2.05, c: 0x23201f });
  // its windows: pairs of casements along the first floor, a pair high in each gable, the oriels under their little tiled gables
  const pr = (L, z, n, y, w, h, p = 1) => { for (const [x, o] of L) win(x, z, 0, n, y, w, h, p, { open: o ? [p - 1] : [] }); };
  if (late()) await breath(); for (const x of [5.3, -10, -21.6]) oriel(x, H.n, 0, -1, 4.35); for (const x of [-10, -21.6]) oriel(x, H.s, 0, 1, 4.35); oriel(H.x[0], -35.2, 1, 0, 4.35); if (late()) await breath();
  pr([[2.5, 1], [1.0, 0], [-1.6, 1], [-3.0, 0], [-17.1, 0], [-18.5, 1], [-25.6, 0]], H.n, -1, 4.35, 0.85, 1.2); pr([[-6.5, 1], [-13.6, 0]], H.n, -1, 4.35, 1.5, 1.2, 2); pr([[2.35, 0], [0.85, 1], [-9.25, 0], [-10.75, 1], [-20.85, 1], [-22.35, 0]], H.n, -1, 7.75, 0.85, 1.2);
  if (late()) await breath(); pr([[5.6, 1], [-2.6, 1], [-17.2, 0], [-18.7, 1], [-25.4, 1]], H.s, 1, 4.35, 0.85, 1.2); pr([[-6.6, 0], [-13.5, 1]], H.s, 1, 4.35, 1.5, 1.2, 2); pr([[2.35, 1], [0.85, 0], [-9.25, 1], [-10.75, 0], [-20.85, 0], [-22.35, 1]], H.s, 1, 7.75, 0.85, 1.2);
  if (late()) await breath(); pr([[5.4, 0], [1.2, 0], [-2.4, 1], [-6.5, 0], [-15.0, 0], [-18.2, 1], [-21.6, 0], [-25.0, 0]], H.n, -1, 1.55, 1.25, 1.25, 2); pr([[5.6, 1], [3.4, 0], [-2.0, 1], [-4.9, 0], [-7.4, 1], [-15.0, 1], [-17.6, 0], [-20.2, 1], [-23.4, 0], [-25.9, 0]], H.s - bi, 1, 1.55, 0.95, 1.25);
  for (const z of [-40.5, -36.6, -32.0]) win(H.x[3], z, -1, 0, 4.35, 0.85, 1.2, 1);
  // the end by the drive: the black door with its step, the lamp over it, the notices, a satellite dish and a floodlight by the corner
  { const X = H.x[0]; door(X, -32.85, 1, 0, { w: 0.92, h: 2.08, c: 0x18181a, step: 0.16 }); BV(0.1, 0.1, 0.28, X + 0.07, 2.52, -32.85, 0xe8e6dc, 0, 0.03); k.halo(X + 0.15, 2.5, -32.85, 0.5, 0xfff0cc); if (late()) await breath();
    k.label('FIRE EXIT\nKEEP CLEAR', 0.24, 0.24, [X + 0.11, 1.95, -32.85], [0, Math.PI / 2, 0], { bg: '#ffd21a', fg: '#111', border: '#111', size: 60 }); k.label('POLITE NOTICE\nPARKING FOR PATRONS\nOF THE OYSTERFLEET ONLY', 0.62, 0.66, [X + 0.03, 1.75, -35.4], [0, Math.PI / 2, 0], { bg: '#f6c9d6', fg: '#8c1034', border: '#fff', size: 50 });
    { const g = new THREE.SphereGeometry(0.34, 18, 8, 0, Math.PI * 2, 0, 0.75); g.scale(1, 0.55, 1); g.rotateZ(-Math.PI / 2 - 0.35); g.rotateY(0.5); g.translate(X + 0.18, 3.5, -28.6); col(g, 0x3a3d42); tube([X, 3.3, -28.6], [X + 0.3, 3.42, -28.6], 0.02, 0x2a2c30); tube([X + 0.25, 3.25, -28.6], [X + 0.52, 3.5, -28.45], 0.012, 0x2a2c30); BV(0.06, 0.06, 0.06, X + 0.53, 3.52, -28.44, 0x2a2c30); }
    BV(0.12, 0.2, 0.3, X + 0.2, 3.2, -29.9, 0x1c1e22, 0, 0.02); B(0.01, 0.15, 0.25, X + 0.265, 3.19, -29.9, 0xfff3d0); tube([X, 3.2, -29.9], [X + 0.16, 3.2, -29.9], 0.02, 0x1c1e22); k.halo(X + 0.34, 3.15, -29.9, 1.1, 0xfff0cc); }
  for (const [x0, x1] of [[H.x[3], A0], [A1, H.x[0]]]) { blk(x0, H.n, x1, H.s, 9); air(x0, x1, 0, 9, H.n, H.s); } air(H.x[3], H.x[0], 2.75, 9, H.n, H.s);
  // the annex on its far end: one floor of brick under a big hipped roof with its top cut off flat
  if (late()) await breath(); { const a = ANNEX, b = 0.02; wallX('brick', a.x0, a.x1, 0, 3.3, a.z0, -1); wallX('brick', a.x0, a.x1, 0, 3.3, a.z1, 1); wallZ('brick', a.z0, a.z1, 0, 3.3, a.x0, -1); void b; hipped({ pts: [[a.x0, a.z0], [a.x1, a.z0], [a.x1, a.z1], [a.x0, a.z1]], ye: 3.3, top0: [-30.9, -36.5], yt: 6.5, o: 0.4, kind: 'tile', rd: [0x93452a, 0x7c3820], flatTop: 2.3 });
    win(-32.6, a.z0, 0, -1, 1.6, 1.3, 1.2, 2); win(-29.4, a.z0, 0, -1, 1.6, 1.3, 1.2, 2, { open: [0] }); for (const x of [-32.8, -30.9, -29.0]) win(x, a.z1, 0, 1, 1.7, 1.0, 1.1, 1); for (const z of [-39.6, -36.5, -33.4]) win(a.x0, z, -1, 0, 1.6, 1.3, 1.2, 2); blk(a.x0, a.z0, a.x1, a.z1, 6); air(a.x0, a.x1, 0, 6, a.z0, a.z1); }

  // ---------------------------------------------------------------- THE BRIDGE between them over the back yard: black boards, six double windows each side, orange tiles; its height on a white plate
  if (late()) await breath(); const BX0 = -0.72, BX1 = 1.78; { const z0 = H.s, z1 = NE.z0, m = (z0 + z1) / 2, L = z1 - z0;
    roof({ ax: 'z', a0: z0, a1: z1, c0: BX0, c1: BX1, e0: 5.42, ry: 6.45, end0: false, end1: false, walls: 2.9, o: 0.24 }); B(BX1 - BX0, 0.08, L, (BX0 + BX1) / 2, 2.88, m, 0x1d1b1a); for (const x of [BX0, BX1]) B(0.14, 0.2, L, x, 2.92, m, 0x141416);
    for (let z = z0 + 1; z < z1; z += 1.1) B(BX1 - BX0, 0.1, 0.08, (BX0 + BX1) / 2, 2.8, z, 0x191817);
    for (const [x, n] of [[BX1, 1], [BX0, -1]]) for (let i = 0; i < 6; i++) { const z = z0 + 1.0 + (L - 2.0) * (i + 0.5) / 6; win(x, z, n, 0, 4.74, 1.78, 1.06, 2, { top: 0, glass: 'pale' }); B(0.05, 2.3, 0.05, x + n * 0.03, 4.1, z - (L - 2) / 12, 0x141416); }
    k.label('HEADROOM 2.7 m', 0.9, 0.42, [BX1 + 0.05, 3.5, m], [0, Math.PI / 2, 0], { bg: '#f4f4f2', fg: '#222', border: '#999', size: 64 }); k.label('HEADROOM 2.7 m', 0.9, 0.42, [BX0 - 0.05, 3.5, m], [0, -Math.PI / 2, 0], { bg: '#f4f4f2', fg: '#222', border: '#999', size: 64 });
    for (const z of [-25, -19.5]) { BV(0.5, 0.07, 0.14, 0.53, 2.82, z, 0xf4f2e6, 0, 0.02); k.halo(0.53, 2.7, z, 0.9, 0xfff0cc); } air(BX0, BX1, 2.8, 6, z0, z1); }

  // ---------------------------------------------------------------- the gold name on the boards over the porch's roof, and the blue plaque on the brick under it
  if (late()) await breath(); { const t = canvasTex(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowOffsetY = 4; g.shadowBlur = 4;
      const gold = g.createLinearGradient(0, 0, 0, h); gold.addColorStop(0, '#ecc08c'); gold.addColorStop(0.5, '#d29a62'); gold.addColorStop(1, '#e2b07a'); g.fillStyle = gold;
      let fs = 150; do { g.font = `700 ${fs}px Georgia, "Times New Roman", serif`; fs -= 4; } while (g.measureText('OYSTERFLEET').width > w - 40); g.fillText('OYSTERFLEET', w / 2, 130); g.font = '700 92px Georgia, serif'; g.fillText('HOTEL', w / 2, 290); g.font = '700 86px Georgia, serif'; g.fillText('PUB & RESTAURANT', w / 2, 420); });
    if (late()) await breath(); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.75), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(8.5, 4.3, EW.z0 - 0.05); m.rotation.y = Math.PI; scene.add(m); }
  { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1d4f9c'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 22px Georgia, serif'; ['THE OYSTERFLEET', '—', 'A HOUSE OF', 'GOOD CHEER', 'SINCE 1820'].forEach((s, i) => g.fillText(s, 128, 72 + i * 28)); });
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), new THREE.MeshLambertMaterial({ map: t })); m.position.set(7.95, 2.3, EW.z0 - 0.03); m.rotation.y = Math.PI; scene.add(m); }
  for (const [x, z, y1, nx, nz] of [[6.5, EW.z0, 5.3, 0, -1], [NE.x1, NE.z0 + 0.2, 8.7, 1, 0], [NW.x0, NW.z0 + 0.25, 8.7, -1, 0], [NW.x0, 7.8, 8.7, -1, 0]]) pipe(x, z, nx < 0 && z > 0 ? 3.2 : 0, y1, nx, nz);
  // the tall block hangs over the angled wall by the side door: a black post carries the corner; its white underside; the short wall at the back of the recess is brick like the rest
  blk(5.72, -12.2, 10.84, -6.9, 3.2); blk(5.0, -10.4, 5.72, -8.9, 3.0); blk(4.2, -9.4, 5.0, -8.9, 3.0); k.colliders.push({ min: new THREE.Vector3(5.72, 0, -12.2), max: new THREE.Vector3(10.84, 3.4, -6.9) });      // (the wing's ground floor here is the kitchen's stores: shut)
  { const P = [[4.2, -14.3], [6.2, -14.3], [6.2, -12.1], [5.64, -12.1], [5.64, -13.2], [4.2, -14.16]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2); g.translate(0, Y0 - 0.02, 0); col(g, 0xe8e4dc); }

  // (the hotel's own walls, as walls.js knows them: what's behind one isn't drawn. Each side's tried by tools/walls.mjs like any other)
  // (one thin box to each flat piece of wall, where it's really drawn: the boards and the brick under them aren't quite in line)
  { const H = HOTEL, [A0, A1] = H.arch, T = k.tallTurned = k.tallTurned || [], X = (x0, x1, z, n, y0, y1) => T.push([x1 - x0, y1 - y0, 0.1, (x0 + x1) / 2, (y0 + y1) / 2, z - n * 0.05, 0]), Z = (z0, z1, x, n, y0, y1) => T.push([0.1, y1 - y0, z1 - z0, x - n * 0.05, (y0 + y1) / 2, (z0 + z1) / 2, 0]);
    for (const [a, b] of [[H.x[3], A0], [A1, H.x[0]]]) { X(a, b, H.n, -1, 0.5, 5.6); X(a + 0.06, b - 0.06, H.s - 0.06, 1, 0, 2.95); } X(H.x[3], H.x[0], H.s, 1, 2.9, 5.6);
    Z(H.n + 0.06, H.s - 0.06, H.x[3] + 0.06, -1, 0, 2.95); Z(H.n, H.s, H.x[3], -1, 2.9, 5.6); Z(-32.1, H.s - 0.06, H.x[0] - 0.06, 1, 0, 2.95); Z(H.n + 0.06, -32.1, H.x[0] - 0.01, 1, 0.12, 2.95); Z(H.n, H.s, H.x[0], 1, 2.9, 5.6); }

  // (for the porch: what's solid behind it, and the pieces of its own little roof)
  const solidAt = (x, y, z) => y > Y0 && x > NE.x0 - 0.01 && x < NE.x1 + 0.01 && z > NE.z0 - 0.01 && z < NE.z1 && y < 9;
  const clear = (a0, a1, ok) => { const R = []; let s = null; const st = 0.04; for (let a = a0; a <= a1 + 1e-6; a += st) { const c = ok(Math.min(a, a1)); if (c && s === null) s = a; if (!c && s !== null) { if (a - st - s > 0.15) R.push([s, a - st]); s = null; } } if (s !== null && a1 - s > 0.15) R.push([s, a1]); return R; };
  const halfRound = (r, L, side, open = true, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, L, seg, 1, open, 0, Math.PI); g.rotateZ(side > 0 ? Math.PI / 2 : -Math.PI / 2); return g; };
  const poly = (kind, pts, uvOf) => { const P = [], U = []; for (const [a, b, c] of pts[3] ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) for (const i of [a, b, c]) { P.push(...pts[i]); U.push(...uvOf(pts[i])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); sh.bag(kind).push(g); };
  function eave(put, a0, a1, cs, side, yr) { const L = a1 - a0, am = (a0 + a1) / 2, cg = cs + side * 0.09; put(new THREE.BoxGeometry(L, 0.22, 0.05).translate(am, yr - 0.1, cs), WHITE); put(halfRound(0.065, L, -1).translate(am, yr - 0.05, cg), BLACK); for (const a of [a0 + 0.004, a1 - 0.004]) put(halfRound(0.07, 0.008, -1, false).translate(a, yr - 0.05, cg), BLACK); }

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
    const ye = 2.62, yr = 3.82, ov = 0.12, half = SW + 0.3, d0 = -0.1, d1 = DP + ov, k2 = (yr - ye) / half, th = Math.atan(k2);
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
    { const RZ = new THREE.Matrix4().makeRotationY(Math.PI / 2), put = (g, c) => { g.applyMatrix4(RZ); g.applyMatrix4(M); col(g, c); };      // (the eave frame's a = d, c = s)
      for (const sg of [-1, 1]) eave(put, 0.04, d1, sg * half, sg, ye, true, true);
      const r0 = (clear(0.02, d1, (d) => !inTall(0, yr - 0.03, d))[0] || [0.02, d1])[0], rg = halfRound(0.07, d1 - r0, 1, false); rg.translate((d1 + r0) / 2, yr - 0.01, 0); put(rg, 0x8a3a20);
      for (let d = r0 + 0.45; d < d1 - 0.1; d += 0.45) { const c2 = halfRound(0.076, 0.03, 1); c2.translate(d, yr - 0.01, 0); put(c2, 0x7e341c); } }
    // the maroon awning over the front of it, in place of a gable: a big triangle leaning back to the ridge, a cheek each side and a valance along the bottom; the O, "Hotel & Pub"
    { const t = canvasTex(512, 320, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8a2036'); q.addColorStop(1, '#6e1528'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,220,220,0.03)' : 'rgba(0,0,0,0.05)'; g.fillRect(0, i * 1.25, w, 1); }
        oLogo(g, w / 2, 138, 50, '#f4e9e6'); g.fillStyle = '#f4f0e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 54px "Trebuchet MS", Arial, sans-serif'; g.fillText('Hotel & Pub', w / 2, 248); });
      const W2 = half - 0.02, yb = ye - 0.1, A = [-W2, yb, DP + 0.78], C = [W2, yb, DP + 0.78], T = [0, yr + 0.02, DP + 0.26], A1 = [-W2, yb, DP], C1 = [W2, yb, DP], v = 0.17, dn = (q) => [q[0], q[1] - v, q[2]], P = [], U = [];
      const tri = (...q) => { for (const [p, uv] of q) { P.push(...toW(...p)); U.push(...uv); } }, flat2 = (a, b, c) => tri([a, [0.02, 0.05]], [b, [0.1, 0.05]], [c, [0.05, 0.12]]);
      tri([A, [1, 0.1]], [C, [0, 0.1]], [T, [0.5, 1]]); flat2(A1, A, T); flat2(C, C1, T); for (const [a, b] of [[A, C], [A1, A], [C, C1]]) { flat2(dn(a), dn(b), b); flat2(dn(a), b, a); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })));
      for (const sg of [-1, 1]) { const p = toW(sg * (half - 0.04), ye - 0.24, DP + 0.02), q = toW(sg * (half - 0.04), ye - 0.24, DP + 0.76); tube(p, q, 0.014, 0x2a2c30); } }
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
    { const bx = 5.76, bz = -12.75; B(0.4, 0.04, 0.04, bx + 0.1, 2.3, bz, BLACK); const bk = new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bk.translate(bx + 0.25, 1.98, bz); col(bk, 0x2a1a10); B(0.01, 0.3, 0.01, bx + 0.25, 2.13, bz, 0x222222);
      for (let i = 0; i < 22; i++) { const g = new THREE.IcosahedronGeometry(0.045, 0); g.rotateY(rnd() * 6); g.translate(bx + 0.25 + (rnd() - 0.5) * 0.3, 1.97 + rnd() * 0.08, bz + (rnd() - 0.5) * 0.35); col(g, [0xe8457a, 0xf4f4f4, 0x9b4fd1, 0x2e6b2a, 0x3f8a32][Math.floor(rnd() * 5)]); } }
  }

  return { BRICK, sh };
}
