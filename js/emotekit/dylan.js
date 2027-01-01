// DYLAN'S EMOTES (group A): js/emotes.js hands each its turn (airguitar(em, t) ...). Built with js/emotekit/common.js.
//   airguitar  DON'T LOOK BACK (his own recording, js/dylansong.js): Liam at the mic. A real handheld wireless vocal mic in
//              his right fist, its grille 6-8 cm off his lips; his other hand behind his back; chin up into it; round
//              shades, an olive fishtail parka (cut from his own body). His jaw goes with his own voice (VOX: how loud he's singing, 25 times a second), his head and body
//              with the song: swaying on the beat, pushing up into the loud bits, leaning right back into the big "Sooo"
// Made again on 31 December 2026 (js/emotekit/beats.js): each one's beats are written above it.
// vocalMic() and roundShades() are the Oasis attack's too (js/squad.js).
import * as THREE from 'three';
import * as K from './common.js';
import { SONG } from '../dylansong.js';
import { floorAt } from './space.js';
import * as B from './beats.js';
import { REST, FIST, SPLAY, SCOOP, POINT, HOOK } from './act.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const NOWAY = {}, _bt = [0, 0, 0];      // (a hand left to what it's holding)
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();

// ===================================================================== THE MIC
// A handheld wireless vocal mic at its real size (22.6 cm long, a 51 mm ball): a ball grille of fine woven wire with the dark
// foam windscreen showing through it, the ring it screws onto, a tapered matte handle with its maker's badge, the on/off
// switch and its light, the battery cup. No cable. The grille's centre at 0, the handle down -z; userData.head: the grille's
// centre, userData.grip: where the fist goes (all metres, its own frame)
const MIC = { r: 0.0255, ring0: -0.0178, ring1: -0.031, end: -0.2262 };
const lathe = (key, pts, seg = 32) => K.geo(key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
const meshTex = () => K.tex('dm-mesh', 64, 64, (g, w, h) => {      // (woven wire on the diagonal: white the wire, black the gaps)
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3.2; g.lineCap = 'square';
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * 16 + h, 0); g.lineTo(i * 16, h); g.stroke(); }
}, { color: false, repeat: true });
export function vocalMic() {
  const g = new THREE.Group(), b = new THREE.Group(); b.rotation.x = Math.PI / 2; g.add(b);      // (made upright (+y), laid along +z)
  const silver = K.mat.std(0xc9cdd3, { metal: 0.85, rough: 0.3 }), ringM = K.mat.std(0xb2b7bf, { metal: 0.9, rough: 0.36 });
  const matte = K.mat.std(0x17181b, { metal: 0.38, rough: 0.46 }), cupM = K.mat.std(0x222326, { metal: 0.42, rough: 0.38 }), dark = K.mat.std(0x0c0c0d, { rough: 0.7 });
  // the grille: the woven ball over the foam
  const mt = meshTex(); if (mt.repeat.x === 1) mt.repeat.set(14, 5);
  const grilleM = K.mat.std(0xd2d6dc, { metal: 0.85, rough: 0.32, alphaMap: mt, transparent: true, opacity: 1, side: THREE.FrontSide });
  const th = Math.acos(MIC.ring0 / MIC.r);
  const grille = new THREE.Mesh(K.geo('dm-grille', () => new THREE.SphereGeometry(MIC.r, 40, 22, 0, Math.PI * 2, 0, th)), grilleM); grille.renderOrder = 1; b.add(grille);
  const foam = new THREE.Mesh(K.geo('dm-foam', () => new THREE.SphereGeometry(MIC.r * 0.9, 20, 14)), K.mat.std(0x2c2d31, { rough: 0.95 })); b.add(foam);
  // (the wire's own edge where the ball meets the ring, and the ring)
  b.add(new THREE.Mesh(lathe('dm-ring', [[0.0172, -0.031], [0.0181, -0.0305], [0.0187, -0.0292], [0.0187, -0.0196], [0.0192, -0.0186], [0.0184, -0.0172]]), ringM));
  // the handle, the seam and the battery cup
  b.add(new THREE.Mesh(lathe('dm-handle', [[0.0141, -0.1668], [0.0141, -0.1646], [0.0146, -0.1632], [0.0146, -0.155], [0.0151, -0.13], [0.0159, -0.095], [0.0166, -0.06], [0.0171, -0.037], [0.0168, -0.031]]), matte));
  b.add(new THREE.Mesh(lathe('dm-cup', [[0, MIC.end], [0.004, MIC.end], [0.0104, -0.2257], [0.0138, -0.2232], [0.0149, -0.218], [0.0152, -0.21], [0.0151, -0.172], [0.0147, -0.1668]]), cupM));
  b.add(new THREE.Mesh(lathe('dm-seam', [[0.0137, -0.1672], [0.0142, -0.1668], [0.0142, -0.1646], [0.0137, -0.1642]], 24), dark));
  // (the badge just under the ring, the switch and its light low on the handle, above and below the fist; on the side
  // that's out of the palm when held)
  const badge = K.arcText('WAVELINE', 0.0042, 0.01645, { lit: true, color: '#c4c8ce', px: 64 }); badge.position.y = -0.0405; badge.rotation.y = Math.PI; b.add(badge);
  const model = K.arcText('WX-58', 0.0032, 0.01605, { lit: true, color: '#8d9198', px: 48, weight: 700 }); model.position.y = -0.0472; model.rotation.y = Math.PI; b.add(model);
  const sw = new THREE.Group(); sw.position.set(0, -0.1575, -0.0146); b.add(sw);
  sw.add(new THREE.Mesh(K.geo('dm-swbase', () => new THREE.BoxGeometry(0.0072, 0.0135, 0.0016)), dark));
  const knob = new THREE.Mesh(K.geo('dm-swknob', () => new THREE.BoxGeometry(0.0052, 0.004, 0.0022)), K.mat.std(0x3a3c40, { rough: 0.5, metal: 0.2 })); knob.position.set(0, 0.0034, -0.001); sw.add(knob);
  const led = new THREE.Mesh(K.geo('dm-led', () => new THREE.SphereGeometry(0.0011, 8, 6)), K.mat.basic(0x3dff6a)); led.position.set(0, -0.1478, -0.0148); b.add(led);
  K.shine(g);
  g.userData.head = new THREE.Vector3(0, 0, 0); g.userData.grip = new THREE.Vector3(0, 0, -0.105); g.name = 'vocalmic';
  return g;
}
// (a fist round the middle of the handle: the grille out past the thumb and first finger (grips.js 'w' runs little
// finger to first), the badge and switch side out of the palm)
K.defineGrip('vocalmic', 'wrap', { abs: [0, 0, -0.105], m1: ['+z', 'w'], m2: ['-y', '-n'] });

// ===================================================================== THE SHADES
// Liam's round shades: two round dark lenses that catch the light, thin wire rims, a bridge, the arms back to the ears.
// Their middle (the bridge) at 0, looking down +z, 1 = a 1.68m head
export function roundShades() {
  const g = new THREE.Group(), wire = K.mat.std(0xb8a36a, { metal: 0.9, rough: 0.3 }), lens = K.mat.std(0x16131c, { metal: 0.55, rough: 0.12 });
  const ring = K.geo('ds-rim', () => new THREE.TorusGeometry(0.0222, 0.0011, 6, 36)), glass = K.geo('ds-lens', () => new THREE.CircleGeometry(0.0218, 32));
  const rodG = K.geo('ds-rod', () => new THREE.CylinderGeometry(0.0009, 0.0009, 1, 6));
  const rod = (a, b) => { const m = new THREE.Mesh(rodG, wire), d = _v.subVectors(b, a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.position.addVectors(a, b).multiplyScalar(0.5); g.add(m); };
  for (const sx of [-1, 1]) {
    const l = new THREE.Mesh(glass, lens); l.position.set(sx * 0.0315, 0, 0); g.add(l);
    const rm = new THREE.Mesh(ring, wire); rm.position.copy(l.position); g.add(rm);
    // (the end piece out from the rim to the hinge, then the arm: back along his temple, out over the top of his ear,
    // and the hook down behind it; splayed out to clear his head all the way back, as a real pair is)
    const P = [[0.0537, 0.003, 0], [0.0631, 0.0041, -0.0061], [0.0672, 0.0122, -0.0509], [0.0759, 0.0244, -0.1141], [0.0723, -0.0041, -0.1405]].map(([x, y, z]) => new THREE.Vector3(sx * x, y, z));
    for (let i = 0; i < P.length - 1; i++) rod(P[i], P[i + 1]);
    const hinge = new THREE.Mesh(K.geo('ds-hinge', () => new THREE.BoxGeometry(0.004, 0.0028, 0.0034)), wire); hinge.position.copy(P[1]); g.add(hinge);
  }
  const bridge = new THREE.Mesh(K.geo('ds-bridge', () => new THREE.TorusGeometry(0.0095, 0.001, 6, 12, Math.PI)), wire); bridge.position.set(0, -0.003, -0.002); g.add(bridge);
  K.shine(g); g.name = 'roundshades';
  return g;
}

// ===================================================================== THE PARKA
// Liam's olive parka: cut from Dylan's own body (js/emotekit/common.js garment), so it fits him and moves with him:
// zipped up to the neck, sleeves to the wrists, down to his hips. A darker binding at the hem, cuffs and collar, the zip and its placket, two flap pockets with studs, the drawcord channel, the yoke seam, a mod target
// on the back
const OLIVE = '#5b6139', OLIVE_DK = '#454a2a';
let _cotton = null;
const cotton = () => _cotton || (_cotton = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = OLIVE; g.fillRect(0, 0, 64, 64);
  let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 700; i++) { const v = R(); g.fillStyle = v < 0.5 ? `rgba(20,24,8,${0.05 + 0.08 * R()})` : `rgba(210,215,170,${0.03 + 0.05 * R()})`; g.fillRect(Math.floor(R() * 64), Math.floor(R() * 64), 1 + Math.floor(R() * 3), 1); }
  return c; })());
export function parkaSpec(rag) {
  const kH = rag.height / 1.68, D = {}; for (const d of rag.defs) D[d.name] = d;
  const hem = D.uLegL.a.y + 0.025 * kH, neck = D.head.a.y;
  const arms = { L: [D.uArmL, D.lArmL], R: [D.uArmR, D.lArmR] }, lenL = D.lArmL.a.distanceTo(D.lArmL.b);
  const cuffs = [D.lArmL, D.lArmR].map(d => d.a.clone().lerp(d.b, 0.57));      // (where each sleeve ends)
  const seg = (p, a, b) => { const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z; let t = ((p.x - a.x) * ex + (p.y - a.y) * ey + (p.z - a.z) * ez) / (ex * ex + ey * ey + ez * ez); const tc = t < 0 ? 0 : t > 1 ? 1 : t;
    return [Math.hypot(a.x + ex * tc - p.x, a.y + ey * tc - p.y, a.z + ez * tc - p.z), t]; };
  return {
    cut: (p, w) => {
      const A = arms[p.x * D.uArmL.a.x > 0 ? 'L' : 'R'], [du] = seg(p, A[0].a, A[0].b), [dl, tl] = seg(p, A[1].a, A[1].b);
      const arm = w.uArmL + w.uArmR + w.lArmL + w.lArmR, inArm = arm > 0.35 && Math.min(du, dl) < 0.075 * kH;      // (his arm: the sleeve, to just short of his wrist)
      return Math.min(inArm ? (0.57 - tl) * lenL : p.y - hem, neck + 0.04 * kH - p.y, (0.35 - w.hand) * 0.2, (0.45 - w.head) * 0.2);
    },
    hole: (len, c) => len < 0.5 * kH && c.y < neck - 0.06 * kH && cuffs.every(q => q.distanceTo(c) > 0.07 * kH),      // (the scan's flaps under his arms closed over; never a cuff or the collar)
    island: (a, c) => a > 0.0005 && c.y > hem && c.y < neck,      // (the scan's flaps over his chest and shoulder blades keep their cloth)
    off: (p) => 0.017 + 0.01 * ss((p.y - neck + 0.15 * kH) / (0.12 * kH)), size: 1024, seam: 'front', color: OLIVE, inner: '#3b4024', shininess: 7, specular: 0x161812, bumpScale: 1.2,
    rim: { r: 0.0042, w: 0.0085, color: OLIVE_DK, stitch: '#2c3019' },
    paint: (g, P) => {
      g.fillStyle = g.createPattern(cotton(), 'repeat'); g.fillRect(0, 0, P.w, P.h);
      const m = P.ppm, top = P.Y1, X0 = P.frontX(0);
      // (the placket and the zip, straight down the middle of the front)
      g.fillStyle = 'rgba(30,34,14,0.45)'; g.fillRect(X0 - 0.028 * m, 0, 0.056 * m, P.h);
      g.fillStyle = OLIVE_DK; g.fillRect(X0 - 0.0075 * m, 0, 0.015 * m, P.h);
      g.fillStyle = '#9a9c94'; for (let y = 0; y < P.h; y += Math.max(2, 0.0034 * m)) { g.fillRect(X0 - 0.005 * m, y, 0.0045 * m, 0.0017 * m); g.fillRect(X0 + 0.0005 * m, y + 0.0017 * m, 0.0045 * m, 0.0017 * m); }
      g.fillStyle = '#b8bab2'; g.fillRect(X0 - 0.004 * m, P.y(neck + 0.03 * kH), 0.008 * m, 0.026 * m);      // (its puller, at the top)
      // (two flap pockets low on the front, each with its stud)
      for (const sx of [-1, 1]) { const cx = P.frontX(sx * 0.105 * kH), y0 = hem + 0.05 * kH, y1 = hem + 0.2 * kH, w2 = 0.075 * kH * m;
        g.fillStyle = 'rgba(25,28,10,0.28)'; g.fillRect(cx - w2, P.y(y1), w2 * 2, P.y(y0) - P.y(y1));
        g.fillStyle = OLIVE; g.fillRect(cx - w2 - 2, P.y(y1 + 0.006), w2 * 2 + 4, 0.05 * kH * m); g.fillStyle = 'rgba(15,18,5,0.5)'; g.fillRect(cx - w2 - 2, P.y(y1 + 0.006) + 0.05 * kH * m, w2 * 2 + 4, 2);
        g.fillStyle = '#7d8070'; g.beginPath(); g.arc(cx, P.y(y1 - 0.012 * kH), 0.0055 * m, 0, Math.PI * 2); g.fill(); }
      // (the drawcord channel round the hem, and the yoke across his shoulders at the back)
      g.fillStyle = 'rgba(20,22,8,0.55)'; for (const yy of [hem + 0.03 * kH, hem + 0.045 * kH]) for (let x = 0; x < P.w; x += 5) g.fillRect(x, P.y(yy), 3, 1);
      for (let x = P.backX(-0.2 * kH); x < P.backX(0.2 * kH); x += 5) g.fillRect(x, P.y(neck - 0.13 * kH), 3, 1);
      // (a mod target on the back: blue, white, red)
      const bx = P.backX(0), by = P.y(D.chest.center.y + 0.02 * kH), R0 = 0.085 * kH * m;
      for (const [rr, c] of [[1, '#1d3f8f'], [0.66, '#f2f0e8'], [0.34, '#c8202a']]) { g.fillStyle = c; g.beginPath(); g.arc(bx, by, R0 * rr, 0, Math.PI * 2); g.fill(); }
    },
    bump: (g, P) => {
      g.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = 0; y < P.h; y += 2) g.fillRect(0, y, P.w, 1);
      const m = P.ppm, X0 = P.frontX(0); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(X0 - 0.028 * m, 0, 1.5, P.h); g.fillRect(X0 + 0.028 * m, 0, 1.5, P.h);
    },
  };
}

// ===================================================================== DON'T LOOK BACK
// how loud his voice is in his recording (the singing band, 350-2800 Hz), 25 times a second from the start: 'a' quiet .. 'z' loud
const VOX = 'iokihgghszzxsvuvsyuumuwplljjjkkkjkknqqplkhhfeehinjhhjihihiiilpkiggfgimmnnklnxzpllmnqtqppsrqqpqqqonrmoihgffffeeeeeeefeeeeeeeeeeeefffehhijlollrnmnqrnnnolijnmrsroommplhhikmmipnmnlkihggnqsllljihgggffffffffhgghikqumqrqpsokhghiiighlrsssruutqqpnonmqsmlhhghhhhggggggffggfggghggggffggfggghggghfffggggffhgfhjpyzzzzzvzxwuvzurqoqqrtuvsvtn';
export function vox(t) {      // 0..1, eased between samples
  const f = Math.max(0, t * 25), i = Math.floor(f), k = f - i, a = VOX.charCodeAt(Math.min(VOX.length - 1, i)) - 97, b = VOX.charCodeAt(Math.min(VOX.length - 1, i + 1)) - 97;
  return Math.max(0, Math.min(1, ((a + (b - a) * k) - 5) / 20));      // ('f' and below: not singing)
}
const BEAT = 60 / 82, bt = (n) => n * 60 / 82;      // (the song's tempo; the time of a beat)
// the beats: knees soft, a heel tapping every beat, his weight rolling from one leg to the other every two, his left hand behind his back (Liam). It comes round and strums the air at his hip;
// "don't look back": a step in, an arm out to you, a look over his shoulder and a shake of the head at it, a finger wagged; "I heard you say": a hand to his ear, leaning out to
// the crowd; a swagger from side to side, strumming; down into his knees, and right back into the big one, up on his toes, his arm out wide; down, a nod, done
const LB = { go: [[0, 0, 0, 0], [0.05, 0.04, -0.015, -0.02], [bt(2), -0.045, -0.010, 0.01], [bt(4), 0.045, -0.013, 0], [bt(6), -0.05, -0.010, 0], [5.0, 0, -0.022, -0.02], [5.22, 0.045, -0.010, 0.13], [6.3, -0.01, -0.015, 0.09], [7.1, 0.03, -0.010, 0.1], [7.9, 0.05, -0.015, 0.05], [8.5, 0.085, -0.018, 0.02], [9.35, -0.03, -0.015, 0], [bt(14), 0.06, -0.013, 0], [bt(15), -0.07, -0.013, 0], [bt(15.75), 0.02, -0.030, -0.03], [11.62, 0, 0.012, -0.035, 7], [12.7, 0, -0.015, 0.02], [12.95, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.05, 4, 8, 0], [bt(2), 5, -10, 0], [bt(4), 4, 12, 0], [bt(6), 5, -10, 0], [5.0, 9, -14, 0], [5.24, 1, 12, 0], [6.3, 3, 24, 0], [7.1, 3, -8, 0], [7.95, 6, 16, 4], [9.3, 4, -14, 0], [bt(14), 4, 18, 0], [bt(15), 4, -18, 0], [bt(15.75), 14, 0, 0], [11.62, -9, 6, 0, 7], [12.65, 8, 0, 0], [12.95, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.06, 9, 6, 0], [bt(2), 11, -8, 4], [bt(4), 10, 9, -4], [bt(6), 11, -6, 4], [5.02, 16, -8, 0], [5.26, 5, 8, 0], [6.32, 6, 24, 5], [7.12, 9, -10, 0], [7.98, 10, 16, 12], [9.32, 9, -12, 0], [bt(14), 8, 12, -5], [bt(15), 8, -12, 5], [bt(15.75), 20, 0, 0], [11.62, -17, 4, 0, 7], [12.2, -20, -8, 3], [12.66, 14, 0, 0], [12.95, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.04, -12, 6, 0], [bt(2), -16, -12, -4], [bt(4), -15, 14, 4], [bt(6), -16, -10, -4], [5.02, -4, 0, 0], [5.24, -17, 4, 0], [6.28, -9, 38, 5], [7.05, -12, -6, 0], [7.96, -10, 18, 13], [9.3, -14, -12, -4], [bt(14), -13, 14, 4], [bt(15), -13, -14, -4], [bt(15.75), -2, 0, 0], [11.64, -20, 4, 0, 8], [12.2, -21, -9, -5], [12.68, 6, 0, 0], [12.95, 0, 0, 0]],
  L: [[0.1, 0.32, 0.06, 0, 0.05], [5.1, 5.34, 0.01, 0.2, 0.07], [9.2, 9.5, -0.01, -0.2, 0.05], [bt(13), bt(13.45), 0.06, 0.02, 0.05], [bt(14.7), bt(15.1), -0.05, -0.02, 0.05], [12.5, 12.75, -0.07, 0, 0.04]],
  R: [[0.4, 0.62, -0.06, 0, 0.05], [8.35, 8.62, 0.05, 0.04, 0.04], [bt(12.6), bt(13), -0.03, -0.04, 0.05], [bt(14), bt(14.5), -0.05, 0.04, 0.06], [bt(15.2), bt(15.6), 0.03, -0.04, 0.05], [12.68, 12.9, 0.06, 0, 0.04]] };
// (his left arm: behind his back; round to strum; out to you; the finger; his ear; strumming again; wide for the big one)
const LBL = { a: [[0, 3, 8, 12, 0.1], [0.08, -34, 14, 62, 0.9], [bt(3), 26, 12, 74, 0.35, 10], [4.98, 10, 14, 50, 0.2], [5.2, 86, 14, 12, 0, 12], [5.75, 78, 40, 16, 0], [6.3, 60, 34, 60, 0.1], [6.95, 52, 12, 112, 0], [7.88, 74, 44, 118, -0.2], [9.25, 24, 14, 76, 0.35], [bt(15.75), 14, 20, 60, 0.2], [11.6, 58, 74, 16, 0, 7], [12.6, 20, 20, 44, 0.1], [12.9, 3, 8, 12, 0.1]],
  b: [[0, 1, 0, 0.12], [0.1, 0.2, 0.1, 1], [bt(3), 0.75, 0.55, 0.35], [5.2, 0.7, 0.7, 0], [6.3, 0.8, 0.5, 0], [6.95, 0.1, 0.2, -1], [7.88, 0.8, 0.1, 0.55], [9.25, 0.75, 0.55, 0.35], [11.6, 0.15, -1, -0.1], [12.7, 1, 0, 0.12]],
  h: [[0, REST], [0.1, HOOK], [bt(3) - 0.1, SCOOP], [5.2, SPLAY], [6.25, REST], [6.9, POINT], [7.86, SCOOP], [9.3, HOOK], [11.62, SPLAY], [12.6, REST]] };
export function airguitar(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = !!em.warm;
  const mic = em.prop('mic', vocalMic), shades = em.prop('shades', roundShades), puff = K.puff(em, 'puff', 8);
  const parka = em.prop('parka', () => K.garment(em, 'parka', parkaSpec(r))), on = ramp(t, 0.05, 0.5) * (1 - ramp(t, 12.75, 13.05));
  // ---- the song: how loud now, and the rise into a loud bit (a push up into the mic)
  const v = vox(t), push = Math.max(0, vox(t + 0.08) - vox(t - 0.12));
  const big = ramp(t, 11.55, 11.95) * (1 - ramp(t, 12.5, 12.8)), live = ramp(t, 0.1, 0.5) * (1 - ramp(t, 12.4, 12.7)) * (1 - 0.6 * big);      // (the big "Sooo")
  // ---- the groove: down on every beat, the heel he's not stood on tapping it; a roll of the shoulders under it, his head a moment after
  const q2 = (d) => 0.5 + 0.5 * Math.cos(2 * Math.PI * (t - d) / BEAT), roll = (d) => Math.sin(Math.PI * (t - d) / BEAT), no = Math.sin((t - 6.4) * 9.5) * bump(t, 6.4, 6.65, 7.45, 7.75), strum = Math.max(bump(t, bt(3) + 0.2, bt(3) + 0.5, 4.85, 5.05), bump(t, 9.4, 9.7, bt(15.6), bt(15.9)));
  const G = B.body(em, t, LB, { x: 0.022 * roll(0) * live, y: (-0.026 * q2(0) + 0.012 * push) * live, hf: 2.5 * q2(0.03) * live, hs: -3 * roll(0.03) * live, hy: 4 * roll(0.05) * live, cf: (4 * q2(0.08) + 4 * v - 5 * push) * live, cs: 5 * roll(0.08) * live, cy: -5 * roll(0.1) * live, nf: (5 * q2(0.13) - 5 * v - 6 * push) * live - 3 * big * v, ns: -5 * roll(0.14) * live, ny: 12 * no },
    (F) => { const tap = 0.34 * Math.max(0, 1 - q2(-0.06) * 1.5) * live; F[t > 5.1 && t < 9.4 ? 'R' : 'L'].th += tap; F.L.th += 0.42 * big; F.R.th += 0.42 * big; F.bob += 0.045 * kH * big; });
  // ---- his left arm, strumming the air from the elbow (down on the beat, up off it)
  const st = Math.sin(4 * Math.PI * t / BEAT + 0.6) * strum, wag = Math.sin((t - 6.9) * 13) * bump(t, 6.95, 7.1, 7.6, 7.8);
  B.arm(em, G, 'L', LBL, { e: 17 * st + 5 * wag, f: -5 * st, i: 0.3 * wag, w: -0.45 * st, o: 4 * roll(0.1) * live });
  if (!warm) { const ear = bump(t, 7.9, 8.3, 9.0, 9.35); B.touch(em, G, 'L', B.onHead(em, G, 0.115, -0.005, 0.035, _v3), ear, [1.1, 0.15], [-0.25, 0.85, -0.2], [0.5, 0.05, 0.8]); }
  // ---- the mic in his right fist: its grille just off his lips, square on to his mouth, wherever his head goes
  // (his head where this frame puts it: the pose so far, his hips lowered by the bob)
  const bob = G.bob, hf = warm ? null : K.fk(em, 'head', bob * (em.w ?? 1));
  const q = hf ? hf.q : r.partQuat('head', new THREE.Quaternion()), hp = hf ? hf.p : r.parts.head.body.position, head = new THREE.Vector3(hp.x, hp.y, hp.z);
  const mouth = new THREE.Vector3(0, -0.06 * kH, 0.1 * kH).applyQuaternion(q).add(head);
  const dn = 0.62 - 0.12 * big, out = new THREE.Vector3(-Math.sin(0.5) * Math.cos(dn), -Math.sin(dn), Math.cos(0.5) * Math.cos(dn)).applyQuaternion(q);      // (from his lips out to the mic: in front of his face and a little to his right, coming up from below, whichever way his head's turned)
  // (the grille's middle from his lips: 6.5-8 cm (its front 4-5.5), never touching; brought up from his chest to start,
  // and away again at the end, so it never swings through his chin on the way)
  const gap = 0.074 * kH + 0.14 * kH * (1 - ramp(t, 0.1, 0.5) + ramp(t, 12.4, 12.75));
  // (his arm put so the grille lands there, the mic turned so its line runs to his lips: learnt as he sings, where the
  // grille was from the point his arm was put at last frame (till then, where it is on Dylan), and how far his hand's
  // middle is off the mic's line (6cm: the hand's middle isn't on the handle)). Kept in his head's own frame, so it's still right as he turns)
  const M = em._mic || (em._mic = { dg: null, ao: null }); if (!M.on) { M.on = true; em.onStop(() => { em._mic = null; }); }
  const hq = q.clone(), want = mouth.clone().addScaledVector(out, gap), gripAt = want.clone().sub(_v.copy(M.dg || _v2.set(0.06 * kH, -0.005 * kH, -0.06 * kH)).applyQuaternion(hq));
  if (!warm) K.reach(em, 'R', gripAt, 0.075, 1, [0.4 + 0.3 * v + 0.5 * big + 0.14 * roll(0.05), 1 - 0.4 * big], bob * (em.w ?? 1));
  const held = K.hold(em, 'R', mic, 'vocalmic', { aim: { at: M.ao ? mouth.clone().add(_v2.copy(M.ao).applyQuaternion(hq)) : mouth, axis: '+z' } });
  if (held) K.late(em, () => { mic.updateWorldMatrix(true, false); const iq = hq.clone().invert();
    const off = mic.worldToLocal(r.grip('lArmR', _v3)); off.z = 0; off.applyQuaternion(mic.getWorldQuaternion(_q)).applyQuaternion(iq); if (M.ao) M.ao.lerp(off, 0.5); else M.ao = off.clone();
    if ((em.w ?? 1) < 0.97 || t < 0.26) return;      // (learnt once his arm's all the way up and his wrist's settled)
    const dg = mic.localToWorld(_v2.set(0, 0, 0)).sub(gripAt).applyQuaternion(iq); if (dg.length() > 0.25) dg.setLength(0.25);
    if (M.dg) M.dg.lerp(dg, 0.5); else M.dg = dg.clone(); });
  mic.visible = true;
  // ---- his parka and shades on
  K.wear(em, parka, on);
  { const D = parka.userData.plan || (parka.userData.plan = planOf(r)); K.under(em, 0x2c3019, D.hem - 0.015 * kH, D.neck + 0.03 * kH, on); }
  if (!warm) K.pin(em, shades, 'head', shadeAt(r), null);
  if (shades.parent) shades.scale.setScalar(kH);
  K.puffAt(puff, r.parts.chest.body.position, 0.8 * kH, t < 1 ? (t - 0.02) / 0.45 : (t - 12.7) / 0.4);
  // ---- his face: eyes narrowed (Liam), mouth with his voice, brows up into the loud bits
  K.face(em, { jaw: 0.08 + 1.55 * v + 0.35 * big, blink: 0.42 - 0.2 * big, brow: 0.5 * v + 0.6 * big - 0.15 + 0.5 * bump(t, 7.9, 8.2, 8.9, 9.2) });
  // ---- the recording (dylansong.js) starts with the emote and each line is his bubble as it's sung (cut off if the emote is)
  em.at(t, 0, 'song', () => { const stop = em.onSong && em.onSong(); if (stop) em.onStop(stop); });
  SONG.lines.forEach(([at, l], i) => em.at(t, at, 'l' + i, () => em.onLyric ? em.onLyric(l) : em.say(l)));
  return B.done(em, G, { hand: { L: G.hand.L, R: held ? undefined : 'grip' }, along: { L: G.along.L }, back: { L: G.back.L } });
}
// (the parka's hem and collar heights for this body, bind pose)
function planOf(rag) { const kH = rag.height / 1.68, D = {}; for (const d of rag.defs) D[d.name] = d; return { hem: D.uLegL.a.y + 0.025 * kH, neck: D.head.a.y }; }
// where his shades sit (bind pose, the body's own frame): 1.4cm in front of his eyes, centred on his nose: a scan's face can
// be off the middle of its bones (Dylan's is 1.5cm to his left), so his nose is found (the furthest forward under his eyes)
export function shadeAt(rag) {
  if (rag.__shadeAt) return rag.__shadeAt;
  const H = rag.defs.find(d => d.name === 'head'), kH = rag.height / 1.68, eyeY = H.a.y + 0.097 * kH, P = rag.mesh && rag.mesh.geometry && rag.mesh.geometry.attributes.position;
  let cx = H.a.x, bz = -Infinity;
  if (P) for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i); if (y < eyeY && y > eyeY - 0.06 * kH && Math.abs(x - H.a.x) < 0.04 * kH) { const z = P.getZ(i); if (z > bz) { bz = z; cx = x; } } }
  return (rag.__shadeAt = new THREE.Vector3(cx, eyeY, H.a.z + 0.096 * kH));
}

// ===================================================================== BLOWING BUBBLES
// West Ham's song: a tub of bubble mix in his left hand, the wand in his right. He dips it, lifts it to his lips and blows a
// stream of bubbles that drift up and away (each a soap film: clear, the colours swirling round its rim, the light on it),
// sings, they all pop, and the score comes up on the ground's board: 0-3. His West Ham scarf on throughout.
const CLARET = '#7a263a', SKY = '#1bb1e7';
const WAND = { ring: 0.146, r: 0.0145, grip: 0.012 };      // (the ring's middle, its radius, where the fist goes: metres along +z)
K.defineGrip('bubblewand', 'wrap', { abs: [0, 0, WAND.grip], m1: ['+z', 'w'], m2: ['-y', '-n'], dig: ['top', 'close', 'close', 'close', 'close'] });      // (a fist round its end, the thumb along it toward the ring)
const keepM = (m) => { m.userData.keep = true; return m; };
// a soap film standing up: thin and silvery-gold at its top, banded magenta, blue, green below as it drains
const filmTex = () => K.tex('dy-film', 128, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  for (const [k, c] of [[0, 'rgba(255,250,235,0.10)'], [0.2, 'rgba(255,222,140,0.24)'], [0.34, 'rgba(255,120,205,0.32)'], [0.46, 'rgba(120,140,255,0.32)'], [0.58, 'rgba(90,230,200,0.32)'], [0.7, 'rgba(255,240,120,0.3)'], [0.84, 'rgba(255,110,190,0.34)'], [1, 'rgba(90,210,190,0.36)']]) gr.addColorStop(k, c);
  g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(${i % 2 ? '255,160,230' : '140,255,220'},0.14)`; g.lineWidth = 3; g.beginPath(); g.arc(w * (0.3 + 0.08 * i), h * (0.45 + 0.05 * i), w * (0.15 + 0.05 * i), 0.3 * i, 0.3 * i + 2.2); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(w * 0.34, h * 0.3, w * 0.1, h * 0.05, -0.6, 0, Math.PI * 2); g.fill();
});
// the wand: a claret plastic stick, a knob at its end, the ring (ridged round its inside to hold the film) and the film
export function bubbleWand() {
  const g = new THREE.Group(); g.name = 'bubblewand';
  const pl = K.mat.phong(0x8a2340, { shininess: 80, specular: 0x4a3038 }), ridge = K.mat.phong(0xb03a5a, { shininess: 60 });
  g.add(new THREE.Mesh(K.geo('dy-wand-stick', () => new THREE.CylinderGeometry(0.0034, 0.0042, 0.142, 10).rotateX(Math.PI / 2).translate(0, 0, 0.059)), pl));
  g.add(new THREE.Mesh(K.geo('dy-wand-knob', () => new THREE.SphereGeometry(0.0062, 12, 8).scale(1, 1, 1.4).translate(0, 0, -0.013)), pl));
  g.add(new THREE.Mesh(K.geo('dy-wand-ring', () => new THREE.TorusGeometry(WAND.r, 0.0027, 8, 40).rotateX(Math.PI / 2).translate(0, 0, WAND.ring)), pl));
  g.add(new THREE.Mesh(K.geo('dy-wand-ridge', () => new THREE.TorusGeometry(WAND.r - 0.0026, 0.0012, 3, 48).rotateX(Math.PI / 2).translate(0, 0, WAND.ring)), ridge));
  const film = new THREE.Mesh(K.geo('dy-wand-film', () => new THREE.CircleGeometry(WAND.r - 0.0018, 32).rotateX(Math.PI / 2).translate(0, 0, WAND.ring)),
    K.mat.basic(0xffffff, { map: filmTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  film.visible = false; film.renderOrder = 2; g.add(film); g.userData.film = film;
  return g;
}
// the tub: a short bottle of see-through blue plastic with its screw neck, the mix inside, its label round it
const tubLabel = () => K.tex('dy-tub-label', 512, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dff3ff'); gr.addColorStop(1, '#9fd6f7'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  let s = 11; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, rr = 4 + R() * 12; g.strokeStyle = `hsla(${R() * 360},90%,60%,0.8)`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - rr * 0.35, y - rr * 0.35, rr * 0.22, 0, Math.PI * 2); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 58px Arial, sans-serif'; g.lineJoin = 'round';
  for (const x of [w * 0.25, w * 0.75]) { g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText('BUBBLES', x, h * 0.5); g.fillStyle = CLARET; g.fillText('BUBBLES', x, h * 0.5); }
});
export function bubbleTub() {
  const g = new THREE.Group(); g.name = 'bubbletub';
  const shell = [[0.0001, 0], [0.021, 0], [0.0252, 0.002], [0.026, 0.006], [0.026, 0.08], [0.0252, 0.087], [0.0222, 0.092], [0.0205, 0.094]];
  for (let i = 0; i < 4; i++) shell.push([0.0216, 0.096 + i * 0.003], [0.0205, 0.0975 + i * 0.003]);      // (the screw thread round its neck)
  shell.push([0.0205, 0.108], [0.0192, 0.1084]);
  const body = new THREE.Mesh(lathe('dy-tub', shell, 32), K.mat.phong(0x3f9be0, { transparent: true, opacity: 0.42, shininess: 100, specular: 0x888888, depthWrite: false }));
  body.renderOrder = 1; g.add(body);
  g.add(new THREE.Mesh(K.geo('dy-tub-mix', () => new THREE.CylinderGeometry(0.0244, 0.0244, 0.066, 24).translate(0, 0.036, 0)), K.mat.phong(0xa9def5, { shininess: 70, specular: 0x666666 })));
  g.add(new THREE.Mesh(K.geo('dy-tub-band', () => new THREE.CylinderGeometry(0.0264, 0.0264, 0.05, 40, 1, true, Math.PI, Math.PI * 2).translate(0, 0.045, 0)), K.mat.phong(0xffffff, { map: tubLabel(), shininess: 40 })));
  g.userData.mouth = new THREE.Vector3(0, 0.108, 0);
  return g;
}
// a bubble: a soap film seen through (all but clear in its middle, more of it toward its rim), the colours swirling round
// its rim, the window's light on it. Drawn facing you, as a ball always is
const bubbleTex = () => K.tex('dy-bubble', 256, 256, (g, w, h) => {
  const c = w / 2, R = w / 2 - 3;
  const gr = g.createRadialGradient(c, c, 0, c, c, R);
  gr.addColorStop(0, 'rgba(255,255,255,0.02)'); gr.addColorStop(0.7, 'rgba(235,245,255,0.05)'); gr.addColorStop(0.92, 'rgba(225,240,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill();
  const o = document.createElement('canvas'); o.width = w; o.height = h; const q = o.getContext('2d');
  const cg = q.createConicGradient ? q.createConicGradient(0.6, c, c) : q.createLinearGradient(0, 0, w, h);
  ['#ff4fd0', '#ffcf4a', '#59f59a', '#4ccfff', '#8f63ff', '#ff4fd0'].forEach((col, i, a) => cg.addColorStop(i / (a.length - 1), col));
  q.fillStyle = cg; q.fillRect(0, 0, w, h);
  const mk = q.createRadialGradient(c, c, R * 0.5, c, c, R);
  mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(0.5, 'rgba(0,0,0,0.08)'); mk.addColorStop(0.86, 'rgba(0,0,0,0.5)'); mk.addColorStop(0.96, 'rgba(0,0,0,0.68)'); mk.addColorStop(1, 'rgba(0,0,0,0)');
  q.globalCompositeOperation = 'destination-in'; q.fillStyle = mk; q.fillRect(0, 0, w, h); g.drawImage(o, 0, 0);
  g.save(); g.translate(c - R * 0.42, c - R * 0.42); g.rotate(-0.6); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 8; g.fillStyle = 'rgba(255,255,255,0.85)';
  K.rrect(g, -R * 0.17, -R * 0.11, R * 0.15, R * 0.22, R * 0.04); g.fill(); K.rrect(g, R * 0.02, -R * 0.11, R * 0.15, R * 0.22, R * 0.04); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(c + R * 0.52, c + R * 0.5, R * 0.07, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, R - 1.5, 0, Math.PI * 2); g.stroke();
});
// (one popping: a ring of droplets where it was)
const popTex = () => K.tex('dy-bubble-pop', 128, 128, (g, w) => {
  const c = w / 2; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + (i % 3) * 0.13, rr = c * (0.72 + 0.2 * ((i * 7) % 5) / 4); g.fillStyle = `rgba(255,255,255,${0.55 + 0.3 * (i % 2)})`; g.beginPath(); g.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 1.8 + (i % 3), 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, c * 0.78, 0, Math.PI * 2); g.stroke();
});
let _bm = null;
const bubMats = () => _bm || (_bm = { bub: keepM(new THREE.SpriteMaterial({ map: bubbleTex(), depthWrite: false })), pop: keepM(new THREE.SpriteMaterial({ map: popTex(), depthWrite: false })) });
const BUB = { n: 18, t0: 1.42, dt: 0.081, grow: 0.14, pop: 3.3 };
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function bubbleFlock() { const g = new THREE.Group(); g.name = 'bubbles'; const M = bubMats(); for (let i = 0; i < BUB.n; i++) { const s = new THREE.Sprite(M.bub); s.visible = false; g.add(s); } g.userData.o = []; return g; }
// the ground's LED scoreboard: the score in amber dots, FULL TIME in red under it
const boardTex = () => K.tex('dy-whu-board', 512, 224, (g, w, h) => {
  g.fillStyle = '#2a2c31'; K.rrect(g, 0, 0, w, h, 16); g.fill(); g.fillStyle = '#050506'; K.rrect(g, 10, 10, w - 20, h - 20, 9); g.fill();
  const cols = 100, rows = 42, cw = (w - 36) / cols, ch = (h - 36) / rows, s = document.createElement('canvas'); s.width = cols; s.height = rows; const q = s.getContext('2d', { willReadFrequently: true });
  q.fillStyle = '#000'; q.fillRect(0, 0, cols, rows); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.font = 'bold 15px Arial, sans-serif'; q.fillText('WEST HAM 0-3', cols / 2, 12); q.font = 'bold 11px Arial, sans-serif'; q.fillText('FULL TIME', cols / 2, 31);
  const d = q.getImageData(0, 0, cols, rows).data;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = d[(y * cols + x) * 4] > 110; g.fillStyle = on ? (y < 22 ? '#ffb21e' : '#ff4430') : 'rgba(255,170,40,0.08)';
    g.beginPath(); g.arc(18 + (x + 0.5) * cw, 18 + (y + 0.5) * ch, Math.min(cw, ch) * (on ? 0.44 : 0.3), 0, Math.PI * 2); g.fill(); }
});
function scoreBoard() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: boardTex(), depthWrite: false })); s.name = 'whu-board'; s.visible = false; return s; }
// his West Ham scarf: round his neck, its two ends down his front (one longer), claret and sky blue bars, WEST HAM down
// each end, a fringe at the ends; thick knit
function scarfSpec(rag) {
  const kH = rag.height / 1.68, D = {}; for (const d of rag.defs) D[d.name] = d;
  const neck = D.head.a.y, ax = D.head.a.x, az = D.head.a.z, b0 = neck - 0.045 * kH, b1 = neck + 0.028 * kH, rr = 0.082 * kH;      // (round his neck: from its foot to under his jaw)
  const ends = [{ x0: -0.098 * kH, x1: -0.014 * kH, y0: D.pelvis.b.y - 0.01 * kH }, { x0: 0.006 * kH, x1: 0.09 * kH, y0: D.pelvis.b.y + 0.07 * kH }];
  return {
    cut: (p, w, n) => {
      if (w.uArmL + w.uArmR + w.lArmL + w.lArmR > 0.25 || w.head > 0.85) return -1;
      let best = Math.min(rr - Math.hypot(p.x - ax, p.z - az), p.y - b0, b1 - p.y);
      for (const e of ends) best = Math.max(best, Math.min(p.x - (ax + e.x0), ax + e.x1 - p.x, p.y - e.y0, b0 + 0.025 * kH - p.y, (n.z - 0.15) * 0.2));
      return best;
    },
    off: (p) => (p.y > b0 - 0.01 ? 0.02 : 0.024), size: 1024, seam: 'back', color: CLARET, inner: '#4e1525', shininess: 4, specular: 0x140a0c, bumpScale: 1.4,
    rim: { r: 0.0035, w: 0.006, color: CLARET, stitch: '#3e0f1d' }, island: 0.002,
    paint: (g, P) => {
      const m = P.ppm; g.fillStyle = CLARET; g.fillRect(0, 0, P.w, P.h);
      // (the band round his neck: a sky-blue stripe through it)
      g.fillStyle = SKY; g.fillRect(0, P.y(neck - 0.005 * kH), P.w, 0.014 * kH * m);
      g.fillStyle = '#f3efe6'; g.fillRect(0, P.y(neck - 0.005 * kH) - 2, P.w, 2); g.fillRect(0, P.y(neck - 0.005 * kH) + 0.014 * kH * m, P.w, 2);
      for (const e of ends) { const xa = P.frontX(ax + e.x0), xb = P.frontX(ax + e.x1), X0 = Math.min(xa, xb), W = Math.abs(xb - xa), cx = X0 + W / 2;
        // (down from its top: WEST HAM on claret, then sky-blue and claret bars, white lines between)
        const top = b0 - 0.005 * kH, words = top - 0.17 * kH;
        g.save(); g.translate(cx, P.y((top + words) / 2)); g.rotate(Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(0.05 * kH * m)}px Arial, sans-serif`;
        g.fillStyle = '#f3efe6'; g.fillText('WEST HAM', 0, 0, 0.16 * kH * m); g.restore();
        let k = 0; for (let y = words; y > e.y0 + 0.035 * kH; k++) { const hh = (k % 2 ? 0.05 : 0.032) * kH; g.fillStyle = k % 2 ? CLARET : SKY; g.fillRect(X0, P.y(y), W, hh * m);
          g.fillStyle = '#f3efe6'; g.fillRect(X0, P.y(y) - 1, W, 2); y -= hh; }
        // (the fringe: tassels of each colour, darker between)
        const f0 = P.y(e.y0 + 0.035 * kH), f1 = P.y(e.y0); g.fillStyle = '#2a0b14'; g.fillRect(X0, f0, W, f1 - f0);
        for (let x = X0 + 1, i = 0; x < X0 + W - 1; x += 0.007 * kH * m, i++) { g.fillStyle = [CLARET, SKY, '#f3efe6'][i % 3]; g.fillRect(x, f0, 0.0045 * kH * m, f1 - f0); }
      }
    },
    bump: (g, P) => { g.fillStyle = 'rgba(255,255,255,0.16)'; for (let x = 0; x < P.w; x += 4) g.fillRect(x, 0, 2, P.h); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < P.h; y += 3) g.fillRect(0, y, P.w, 1); },
  };
}
// the beats: a sway over the tub, bent down to it, the wand stirred round in it; up with it, a big breath in, right back on his heels; and blown, leaning into it, turning from his left right
// round to his right and folding as his breath runs out; back on one leg to watch them go, swaying, conducting them with the wand; three pops and he ducks from each; he looks up at the
// score, and everything goes: shoulders, knees, head; a shake of it, and he scuffs at the floor
const BB = { go: [[0, 0, 0, 0], [0.02, 0.05, -0.02, 0], [0.32, 0.035, -0.055, 0.02], [0.9, -0.035, 0.012, -0.04], [1.32, 0.05, -0.02, 0.05], [1.9, 0.01, -0.035, 0.075], [2.4, -0.04, -0.06, 0.085], [2.88, -0.055, 0, -0.035], [3.1, 0.05, 0, -0.02], [3.28, 0, -0.1, -0.02, 14], [3.62, -0.045, -0.02, -0.02], [3.9, 0, 0, -0.02], [4.12, 0.03, -0.05, 0.03, 7], [4.55, 0.05, -0.02, 0], [5.15, 0.02, -0.02, 0], [5.4, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.02, 4, 8, 0], [0.3, 17, 6, 0], [0.88, -8, 4, 0], [1.3, 7, 20, 0], [1.75, 10, 2, 0], [2.3, 15, -20, 0], [2.86, -6, -12, 0], [3.08, -5, 8, 0], [3.28, 18, 0, 0, 14], [3.6, 2, 8, 0], [3.9, -4, 0, 0], [4.12, 11, 0, 0, 7], [4.5, 9, -12, 0], [5.1, 3, 0, 0], [5.4, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.04, 4, -6, 5], [0.32, 15, 6, 0], [0.86, -15, 0, 0], [1.3, 6, 10, 0], [1.75, 13, 0, 0], [2.3, 22, -12, 0], [2.86, -11, -8, 4], [3.08, -10, 8, -5], [3.28, 20, 0, 0, 14], [3.6, 0, 10, 0], [3.9, -10, 0, 0], [4.14, 34, 0, 0, 7], [4.55, 30, -10, -5], [5.1, 6, 0, 0], [5.4, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.0, 3, 8, 6], [0.28, 20, 8, 0], [0.86, -13, 0, 0], [1.3, -2, 8, 0], [1.75, 0, 0, 0], [2.3, 2, -10, 0], [2.84, -26, -16, 5], [3.08, -28, 6, -5], [3.28, 16, 0, 0, 15], [3.58, -10, 18, 0], [3.84, -34, 0, 3], [4.16, 34, 0, 0, 7], [4.75, 24, -10, 6], [5.1, 4, 0, 0], [5.4, 0, 0, 0]],
  L: [[0.05, 0.26, 0.05, 0.01, 0.04], [1.2, 1.4, 0, 0.08, 0.05], [3.3, 3.45, 0.01, -0.1, 0.07], [5.05, 5.25, -0.06, 0.01, 0.04]], R: [[0.6, 0.8, -0.04, 0, 0.03], [2.74, 2.96, -0.04, -0.1, 0.06], [3.44, 3.58, 0.02, 0.06, 0.06], [4.5, 4.68, 0, 0.13, 0.05], [4.7, 4.92, 0, -0.17, 0.02], [5.2, 5.38, 0.06, 0.08, 0.04]] };
const BTUB = [[0, 0.16, 1.0, 0.26], [0.04, 0.09, 1.08, 0.33], [0.88, 0.24, 1.05, 0.24], [1.3, 0.3, 1.08, 0.22], [2.3, 0.26, 1.0, 0.3], [2.86, 0.36, 1.12, 0.2], [3.28, 0.16, 1.3, 0.34, 14], [3.6, 0.3, 1.08, 0.24], [4.1, 0.2, 0.86, 0.3, 7], [5.1, 0.22, 0.92, 0.22]];
export function bubbles(em, t) {
  const r = em.c.rag, kH = em.kH, warm = em.warm, D = em.dur || 5.6;
  const wand = em.prop('wand', bubbleWand), tub = em.prop('tub', bubbleTub), flock = em.prop('bubbles', bubbleFlock), board = em.prop('board', scoreBoard);
  const scarf = em.prop('scarf', () => K.garment(em, 'whu-scarf', scarfSpec(r))), on = ramp(t, 0.05, 0.4) * (1 - ramp(t, D - 0.3, D - 0.05));
  // ---- the story: dip (0.3-0.95), up to his lips (to 1.3), blowing (1.36-2.9), watching them go up, they pop (3.3), slump
  const dipK = bump(t, 0.5, 0.6, 0.76, 0.86), up = ramp(t, 0.9, 1.3), watch = ramp(t, 2.88, 3.14), look = bump(t, 2.85, 3.15, 3.4, 3.7), slump = ramp(t, 3.95, 4.4), stir = bump(t, 0.5, 0.58, 0.78, 0.86) * Math.sin(t * 34);
  const pops = [0, 0.13, 0.27].reduce((a, d) => { const x = t - 3.3 - d; return a + (x > 0 && x < 0.13 ? Math.sin(Math.PI * x / 0.13) : 0); }, 0), lilt = Math.sin((t - 2.9) * 11) * bump(t, 2.9, 3.05, 3.2, 3.3), shake = Math.sin((t - 4.35) * 9.5) * bump(t, 4.35, 4.5, 4.95, 5.15), puffs = Math.sin((t - 1.36) * 15) * bump(t, 1.4, 1.55, 2.6, 2.85), swy = Math.sin(t * 3.1);
  const G = B.body(em, t, BB, { y: -0.022 * pops + 0.004 * puffs, cf: 7 * pops + 1.6 * puffs, nf: 9 * pops + 3 * lilt, ny: 15 * shake + 1.5 * stir, cy: 5 * shake + 2 * stir, cs: 5 * lilt + 1.5 * swy, hs: -4 * lilt, x: 0.025 * lilt + 0.006 * swy, ns: 5 * lilt, hy: 2 * stir });
  // ---- where things are: his lips (his head where this frame puts it), the floor, his way
  const hf = warm ? null : K.fk(em, 'head', G.bob), q = hf ? hf.q : r.partQuat('head', new THREE.Quaternion()), hp = hf ? hf.p : r.parts.head.body.position;
  const head = new THREE.Vector3(hp.x, hp.y, hp.z), mouth = new THREE.Vector3(0, -0.06 * kH, 0.1 * kH).applyQuaternion(q).add(head), hfwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  const fy = floorAt(r.root.x, r.root.z), Lw = (x, y, z) => B.on(em, G, 'chest', x, y, z, new THREE.Vector3());
  const left = B.way(em, G, 1, 0, 0), fwd = B.way(em, G, 0, 0, 1), upV = Y;
  const M = em._bub || (em._bub = { mouth: null, res: null, ao: null }); if (!M.on && !warm) { M.on = true; em.onStop(() => { em._bub = null; }); }
  // ---- the tub, in his left hand: in front of him to dip into, then down by his side
  const tb0 = B.track(t - 0.04, BTUB, 3, _bt, 10, 0.74), tubAt = Lw(tb0[0] + 0.02 * lilt, tb0[1] + 0.012 * stir - 0.03 * pops, tb0[2]);
  if (!warm) K.reach(em, 'L', tubAt, 0.075, 1, [0.75, 1], G.bob);
  const heldT = K.hold(em, 'L', tub, 'can');
  if (heldT) K.late(em, () => { tub.updateWorldMatrix(true, false); M.mouth = tub.localToWorld(new THREE.Vector3(0, 0.1, 0)); });
  // ---- the wand, in his right: the ring down into the mix, up to just off his lips (square on to them), blowing, then down
  const tubTop = M.mouth || tubAt.clone().add(_v.set(0, 0.07, 0.02));
  const rest = Lw(-0.1, 1.16, 0.32), over = tubTop.clone().addScaledVector(upV, 0.05), inMix = tubTop.clone().addScaledVector(upV, -0.045);
  const lips = mouth.clone().addScaledVector(hfwd, 0.072 * kH).addScaledVector(upV, -0.026 * kH + 0.006 * Math.sin(t * 2.7)), chest = Lw(-0.34 + 0.09 * lilt, 1.56 + 0.05 * Math.abs(lilt), 0.36).lerp(Lw(-0.1, 1.5, 0.4), bump(t, 3.24, 3.34, 3.5, 3.72)), side = Lw(-0.2 + 0.03 * shake, 0.84, 0.3);
  const ring = rest.clone().lerp(over, ramp(t, 0.26, 0.5)).lerp(inMix, dipK).lerp(lips, up).lerp(chest, watch).lerp(side, slump);
  ring.addScaledVector(left, 0.007 * stir * dipK);      // (stirred round in it)
  // (the stick's way, from his fist to the ring: down into the tub, out level on the way up, then up to the ring at his lips)
  const dDip = left.clone().multiplyScalar(0.4).addScaledVector(upV, -0.88).addScaledVector(fwd, 0.12).normalize(), dUp = upV.clone().multiplyScalar(0.9).addScaledVector(hfwd, -0.25).addScaledVector(left, 0.15).normalize();
  const dir = dDip.clone().lerp(fwd, ramp(t, 0.84, 1.05)).normalize().lerp(dUp, ramp(t, 1.0, 1.3)).normalize().lerp(_v3.copy(fwd).multiplyScalar(0.9).addScaledVector(upV, -0.35).normalize(), slump).normalize();
  const res = M.res || _v2.set(0, 0, 0), gripAt = ring.clone().addScaledVector(dir, -(WAND.ring - WAND.grip)).sub(res);
  if (!warm) K.reach(em, 'R', gripAt, 0.075, 1, [0.7 + 0.35 * up * (1 - watch), 1 - 0.3 * up * (1 - watch)], G.bob);
  const heldW = K.hold(em, 'R', wand, 'bubblewand', { aim: { at: ring.clone().addScaledVector(dir, 0.25).add(M.ao || _v3.set(0, 0, 0)), axis: '+z' } });
  if (heldW) { const want = ring.clone(); K.late(em, () => {
    wand.updateWorldMatrix(true, false);
    // (how far his hand's middle is off the stick's line: aimed by it. Where the ring came out from where it was meant to be: put right)
    const off = wand.worldToLocal(r.grip('lArmR', _v3)); off.z = 0; off.applyQuaternion(wand.getWorldQuaternion(_q)); if (M.ao) M.ao.lerp(off, 0.5); else M.ao = off.clone();
    if ((em.w ?? 1) < 0.97) return;
    const err = wand.localToWorld(_v2.set(0, 0, WAND.ring)).sub(want), nr = M.res ? M.res.clone() : new THREE.Vector3(); nr.addScaledVector(err, 0.5); if (nr.length() > 0.12) nr.setLength(0.12); M.res = nr; }); }
  if (wand.userData.film) wand.userData.film.visible = t > 0.8 && t < 2.92;
  // ---- the bubbles: each grows out of the ring as he blows, lets go, drifts off ahead and up on his breath; all pop at 3.3
  if (!warm) K.late(em, () => {
    wand.updateWorldMatrix(true, false); const rw = wand.localToWorld(_v.set(0, 0, WAND.ring)), M2 = bubMats(), O = flock.userData.o;
    for (let i = 0; i < BUB.n; i++) { const s = flock.children[i], tb = BUB.t0 + i * BUB.dt, tau = t - tb, tp = BUB.pop + 0.022 * i + 0.05 * rnd(i, 9);
      if (tau < 0 || t > tp + 0.07) { s.visible = false; continue; }
      const rad = (0.014 + 0.026 * rnd(i, 1) ** 2) * kH; s.visible = true;
      if (tau < BUB.grow || !O[i]) { const k = ss(Math.max(0, tau) / BUB.grow); s.position.copy(rw).addScaledVector(hfwd, rad * k); s.scale.setScalar(2 * rad * Math.max(0.05, k)); s.material = M2.bub;
        if (tau >= BUB.grow * 0.9) O[i] = { o: s.position.clone(), f: hfwd.clone().setY(Math.max(0.1, hfwd.y + 0.15)).normalize() }; continue; }
      const T = tau - BUB.grow, b = O[i], kd = 1.3, sp = (0.5 + 0.4 * rnd(i, 2)) * kH, drift = (1 - Math.exp(-kd * T)) / kd;
      s.position.copy(b.o).addScaledVector(b.f, sp * drift).addScaledVector(left, (rnd(i, 3) - 0.5) * 0.36 * T + 0.025 * Math.sin(T * 2.3 + i))
        .addScaledVector(upV, (0.09 + 0.16 * rnd(i, 4)) * T + 0.02 * Math.sin(T * 1.7 + i * 2));
      const popping = t > tp; s.material = popping ? M2.pop : M2.bub; s.scale.setScalar(2 * rad * (popping ? 1.3 : 1 + 0.04 * Math.sin(T * 14 + i))); }
  });
  flock.visible = true;
  // ---- the score comes up when they pop: flickering on, over his head
  if (!warm) { const sb = t - BUB.pop, k = sb < 0 ? 0 : sb < 0.2 ? (Math.floor(sb * 40) % 2) : 1; board.visible = k > 0 && t < D - 0.05; board.material.opacity = 1 - ramp(t, D - 0.4, D - 0.08);
    board.position.copy(em.L(0, 2.28, 0.2, _v)); board.position.y += fy; board.position.y += 0.04 * Math.sin(t * 3); board.scale.set(1.04 * kH, 0.455 * kH, 1); }
  // ---- his scarf
  K.wear(em, scarf, on);
  // ---- his face: singing, lips pursed to blow, made up watching them, mouth open as they go, gutted
  const sing = (a, b) => bump(t, a, a + 0.08, b - 0.08, b) * (0.35 + 0.75 * Math.abs(Math.sin(t * 8.6)));
  const blow = bump(t, 1.3, 1.4, 2.82, 2.92);
  K.face(em, { jaw: sing(0.3, 1.25) + 0.16 * blow + sing(2.95, 3.28) + 1.2 * bump(t, 3.3, 3.38, 3.7, 3.9) + 0.7 * sing(3.9, 5.2), blink: 0.25 * slump, brow: 0.35 * blow + 0.7 * look + 0.6 * bump(t, 3.3, 3.38, 3.7, 3.9) - 0.9 * slump });
  // ---- the words and sounds
  em.at(t, 0.3, 'a', () => em.say(' I\'M FOREVER BLOWING BUBBLES...')); em.at(t, 0.6, 'dip', () => em.say('', null, 'bubble'));
  em.at(t, 2.95, 'b', () => em.say(' PRETTY BUBBLES IN THE AIR...'));
  em.at(t, BUB.pop, 'c', () => em.say('*POP POP POP*', null, 'pop')); em.at(t, BUB.pop + 0.13, 'c2', () => em.say('', null, 'pop')); em.at(t, BUB.pop + 0.27, 'c3', () => em.say('', null, 'pop'));
  em.at(t, 3.9, 'd', () => em.say('...THEY FLY SO HIGH, THEY NEARLY REACH THE SKY... THEN LOSE 3-0.', null, 'sadviolin'));
  return B.done(em, G, { hand: { L: heldT ? undefined : 'grip', R: heldW ? undefined : 'grip' }, along: NOWAY, back: NOWAY });
}

// ===================================================================== OOMPA LOOMPA
// Orange all over, bright green hair (painted onto his own model), in white dungarees (baggy breeches gathered under the
// knee, the bib and its straps) over a brown top; the little side-step and knee bob, the arms swinging across together, on
// the beat of the words
function oompaPlan(rag) { const kH = rag.height / 1.68, D = {}; for (const d of rag.defs) D[d.name] = d; return { kH, D, ax: D.head.a.x, az: D.head.a.z, knee: D.lLegL.a.y, waist: D.pelvis.b.y + 0.012 * kH, bibTop: D.chest.a.y + 0.27 * kH, neck: D.head.a.y, cz: D.chest.center.z }; }
function dungSpec(rag) {
  const pl = oompaPlan(rag), { kH, knee, waist, bibTop, cz, neck, ax, az } = pl, sx = 0.115 * kH, sw = 0.02 * kH, D = pl.D, segd = (p, a, b) => { const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * ex + (p.y - a.y) * ey + (p.z - a.z) * ez) / (ex * ex + ey * ey + ez * ez))); return Math.hypot(a.x + ex * k - p.x, a.y + ey * k - p.y, a.z + ez * k - p.z); }, cuff = knee - 0.055 * kH;
  return {
    cut: (p, w) => {
      const arm = w.uArmL + w.uArmR + w.lArmL + w.lArmR; if (w.head > 0.3 || arm > (Math.abs(Math.abs(p.x) - sx) < sw * 1.6 ? 0.85 : 0.3)) return -1;      // (his straps run over the top of his shoulders, which go partly with his arms)
      for (const L of [D.lArmL, D.lArmR]) if (segd(p, L.a, _v.copy(L.b).sub(L.a).multiplyScalar(1.5).add(L.a)) < 0.075 * kH) return -1;      // (his forearms and hands, hanging by his hips)
      const legs = Math.min(p.y - cuff, waist - p.y);      // (the breeches: his hips and legs to just under the knee)
      const bib = Math.min(p.y - waist + 0.02 * kH, bibTop - p.y, 0.1 * kH - Math.abs(p.x), p.z - cz - 0.02 * kH);      // (the bib, on his front)
      const strap = Math.min(sw - Math.abs(Math.abs(p.x) - sx), p.y - waist + 0.02 * kH, Math.max(Math.hypot(p.x - ax, p.z - az) - 0.105 * kH, neck - 0.075 * kH - p.y));      // (its straps: up from the bib, over his shoulders, down his back)
      return Math.max(legs, bib, strap);
    },
    off: (p, w) => { const leg = w.uLegL + w.uLegR + w.lLegL + w.lLegR; return 0.016 + 0.03 * leg * ss((p.y - cuff) / (0.12 * kH)) * (1 - 0.35 * ss((p.y - waist + 0.1 * kH) / (0.1 * kH))); },      // (baggy, gathered at the knee)
    size: 1024, seam: 'back', color: '#f4f1e8', inner: '#d9d4c4', shininess: 6, specular: 0x1a1a18, bumpScale: 1.1,
    rim: { r: 0.004, w: 0.009, color: '#ebe7da', stitch: '#bdb6a2' },
    paint: (g, P) => {
      const m = P.ppm; g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, P.w, P.h);
      let s = 5; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < P.w * P.h / 90; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,110,90,0.06)' : 'rgba(255,255,255,0.08)'; g.fillRect(R() * P.w, R() * P.h, 1 + R() * 3, 1); }      // (twill)
      const st = (x0, y0, x1, y1) => { g.setLineDash([3, 3]); g.strokeStyle = 'rgba(150,135,105,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
      // (the waistband: a seam round him, stitched either side)
      const yw = P.y(waist); g.fillStyle = 'rgba(140,128,100,0.18)'; g.fillRect(0, yw - 0.03 * kH * m, P.w, 0.03 * kH * m); st(0, yw, P.w, yw); st(0, yw - 0.03 * kH * m, P.w, yw - 0.03 * kH * m);
      // (the bib's pocket, and the buttons where its straps meet it and at his hips)
      const bx = P.frontX(0), by0 = P.y(bibTop - 0.04 * kH), pw = 0.075 * kH * m, ph = 0.06 * kH * m;
      g.fillStyle = 'rgba(140,128,100,0.15)'; g.fillRect(bx - pw / 2, by0, pw, ph); st(bx - pw / 2, by0, bx + pw / 2, by0); st(bx - pw / 2, by0, bx - pw / 2, by0 + ph); st(bx + pw / 2, by0, bx + pw / 2, by0 + ph); st(bx - pw / 2, by0 + ph, bx + pw / 2, by0 + ph);
      for (const [x, y] of [[-0.105, bibTop - 0.015 * kH], [0.105, bibTop - 0.015 * kH], [-0.12, waist - 0.015 * kH], [0.12, waist - 0.015 * kH]]) { const cx = P.frontX(x * kH), cy = P.y(y), rr = 0.009 * kH * m;
        g.fillStyle = '#3a3226'; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill(); g.fillStyle = '#7a6c55'; g.beginPath(); g.arc(cx - rr * 0.25, cy - rr * 0.25, rr * 0.5, 0, Math.PI * 2); g.fill(); }
      // (the fly, the side seams down his legs, the gathers at the cuffs)
      st(bx + 0.012 * kH * m, yw, bx + 0.012 * kH * m, P.y(waist - 0.17 * kH));
      for (const x of [P.x(P.Href / 2), P.x(-P.Href / 2)]) st(x, yw, x, P.h);
      const yc = P.y(cuff + 0.035 * kH); g.fillStyle = 'rgba(120,108,85,0.25)'; for (let x = 0; x < P.w; x += 0.012 * kH * m) g.fillRect(x, yc, 1.5, P.y(cuff) - yc);
    },
    bump: (g, P) => { g.fillStyle = 'rgba(255,255,255,0.08)'; for (let y = 0; y < P.h; y += 3) g.fillRect(0, y, P.w, 1); g.fillStyle = 'rgba(0,0,0,0.3)'; const yw = P.y(pl.waist); g.fillRect(0, yw - 1, P.w, 2); },
  };
}
// (the hands an emote's gestures are made with are models of their own, coloured like his skin: orange with him)
const ORANGE = new THREE.Color().setRGB(0.92, 0.16, 0.012), _tc = new THREE.Color();
function tintHands(em, col, k) {
  if (em.warm || !em.mh) return;
  const each = (f) => { for (const S of ['L', 'R']) em.mh[S] && em.mh[S].root.traverse(o => { if (o.isMesh && o.material && o.material.color) f(o.material); }); };
  if (!em._tint) { em._tint = true; em.onStop(() => { each(m => { if (m.userData.c0) { m.color.copy(m.userData.c0); m.emissive.copy(m.userData.e0); } }); em._tint = false; }); }
  each(m => { if (!m.userData.c0) { m.userData.c0 = m.color.clone(); m.userData.e0 = m.emissive.clone(); } m.color.copy(m.userData.c0).lerp(col, k * (em.w ?? 1)); m.emissive.copy(m.userData.e0).lerp(_tc.copy(col).multiplyScalar(0.18), k * (em.w ?? 1)); });
}
// the beats (0.95 s to a line of the song, a foot down on every half of one): out to the left and close, out to the right and close, down into both knees on each, his arms swinging across him together,
// bent at the elbow; round on the spot in four stamps, an arm up, then the other; a kick each side; and a stop: knees together, one hand on his hip, a finger out at you, his head on one side
const OB = 0.95, OH = OB / 2;
const OO = { heels: 0.8,
  go: [[0, 0, 0, 0], [0.0, -0.04, -0.03, 0], [0.24, 0.075, -0.01, 0], [0.72, 0.13, -0.01, 0], [1.19, 0.055, -0.01, 0], [1.66, 0, -0.01, 0], [2.14, 0.01, -0.01, 0], [2.6, 0, -0.01, 0], [3.1, 0.05, 0, -0.01], [3.58, -0.05, 0, -0.01], [4.02, 0, -0.05, 0], [4.24, 0.05, -0.015, 0.02], [4.75, -0.03, -0.03, 0.02], [5.1, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.02, 4, -8, 0], [0.24, 2, 14, 0], [0.72, 2, -12, 0], [1.19, 2, -16, 0], [1.66, 2, 10, 0], [1.98, 2, 46, 0], [2.24, 2, 0, 0], [2.46, 2, -46, 0], [2.74, 2, 0, 0], [3.1, -5, 12, 0], [3.58, -5, -12, 0], [4.02, 9, 0, 0], [4.24, 2, 12, 5], [4.75, 5, -4, -4], [5.05, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.24, -2, 10, 6], [0.72, -2, -10, -6], [1.19, -2, -14, -6], [1.66, -2, 10, 6], [1.98, -4, 14, -8], [2.46, -4, -14, 8], [3.1, -5, -10, 5], [3.58, -5, 10, -5], [4.02, 11, 0, 0], [4.24, -4, -10, -7], [4.75, 3, 0, 5], [5.05, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.22, -3, -8, -12], [0.7, -3, 8, 12], [1.17, -3, 10, 12], [1.64, -3, -10, -12], [2.0, -8, 6, -9], [2.48, -8, -6, 9], [3.1, -5, 0, -12], [3.58, -5, 0, 12], [4.02, 13, 0, 0], [4.26, -5, 4, 15], [4.75, 3, 0, -14], [5.05, 0, 0, 0]],
  L: [[0.24, 0.47, 0.17, 0, 0.09], [1.66, 1.89, -0.17, 0, 0.09], [1.98, 2.14, -0.02, 0.08, 0.08, 45], [2.24, 2.4, 0.02, -0.08, 0.08, -45], [2.5, 2.66, 0, -0.05, 0.08, -30], [2.74, 2.88, 0, 0.05, 0.07, 30]],
  R: [[0.72, 0.95, 0.15, 0, 0.09], [1.19, 1.42, -0.15, 0, 0.09], [2.0, 2.1, 0, -0.05, 0.05, 30], [2.18, 2.32, 0, 0.05, 0.06, -30], [2.42, 2.58, 0.02, 0.08, 0.08, -45], [2.72, 2.85, -0.02, -0.08, 0.08, 45], [4.05, 4.26, 0.05, 0.03, 0.09], [4.95, 5.12, -0.05, -0.03, 0.04]] };
const OARM = (S) => ({ a: [[0, 3, 8, 12, 0.1], [0.02, 22, 26, 82, 0.1], ...(S === 'L' ? [[1.98, 150, 26, 40, 0], [2.28, 24, 26, 84, 0.1], [4.02, 30, 14, 96, 0.2], [4.2, -22, 44, 84, 0.5, 11]] : [[2.46, 150, 26, 40, 0], [2.78, 24, 26, 84, 0.1], [4.02, 24, 14, 110, 0.2], [4.24, 82, 4, 14, 0.05, 15], [4.75, 74, 8, 40, 0.05]]), [5.02, 3, 8, 12, 0.1]],
  b: [[0, 1, 0, 0.12], [0.05, 0.85, 0.5, 0.1], ...(S === 'L' ? [[1.98, 0.3, 0.2, -1], [2.28, 0.85, 0.5, 0.1], [4.16, 0.9, 0.15, 0.4]] : [[2.46, 0.3, 0.2, -1], [2.78, 0.85, 0.5, 0.1], [4.24, 0.6, 0.8, 0]]), [5.02, 1, 0, 0.12]], h: [[0, REST], [0.04, FIST], ...(S === 'L' ? [[1.96, SPLAY], [2.24, FIST], [4.2, SCOOP]] : [[2.44, SPLAY], [2.74, FIST], [4.16, POINT]]), [5.05, REST]] });
const OARMS = { L: OARM('L'), R: OARM('R') };
export function oompa(em, t, paintRag) {
  const r = em.c.rag, kH = em.kH, warm = em.warm, D = em.dur || 5.4, turn = ramp(t, 0, 0.4), on = ramp(t, 0.05, 0.45) * (1 - ramp(t, D - 0.35, D - 0.05));
  // turning orange and the hair dyed bright green: painted onto his own model (a plain tint if there's no model)
  if (!warm && !paintRag(em, { uOrange: turn * em.w, uHair: turn * em.w })) { const mat = r.mesh && r.mesh.material; if (mat && mat.color && !em.orange) { const o = em.orange = mat.color.clone(); em.onStop(() => { mat.color.copy(o); em.orange = null; }); }
    if (mat && mat.color) mat.color.copy(em.orange).lerp(new THREE.Color(0xff7a10), 0.9 * turn * em.w); }
  // his dungarees and brown top (his own top painted under them)
  const dung = em.prop('dungarees', () => K.garment(em, 'oompa-dungarees', dungSpec(r))), pl = oompaPlan(r);
  K.wear(em, dung, on); K.under(em, 0x3b2417, pl.waist - 0.04 * kH, pl.neck + 0.02 * kH, on); tintHands(em, ORANGE, turn);
  const puff = K.puff(em, 'puff', 8); K.puffAt(puff, r.parts.chest.body.position, 0.9 * kH, t < 1 ? (t - 0.02) / 0.45 : (t - (D - 0.4)) / 0.4);
  // down into his knees as each foot lands, up on his toes between; his arms swinging across together, a moment behind
  const live = ramp(t, 0.1, 0.35) * (1 - ramp(t, 4.0, 4.15)), dn = (d) => 0.5 + 0.5 * Math.cos(2 * Math.PI * (t - d) / OH), sw = (d) => Math.cos(Math.PI * (t - d) / OB) * live * (1 - 0.7 * bump(t, 1.9, 2.05, 2.75, 2.95)), bob = Math.sin((t - 4.3) * 13) * bump(t, 4.35, 4.5, 4.8, 4.95);
  const G = B.body(em, t, OO, { y: (0.012 - 0.075 * dn(0.05)) * live + 0.008 * bob, cf: 5 * dn(0.09) * live, nf: 7 * dn(0.13) * live + 5 * bob, cy: -9 * sw(0.06), hs: 2 * sw(0) }, (F, Gb) => {
    for (const [w, S] of [[3.1, 'R'], [3.58, 'L']]) { const x = (t - w) / 0.42; if (x > 0 && x < 1) B.swing(em, Gb, S, bump(x, 0, 0.35, 0.6, 1), 58 * Math.sin(Math.PI * Math.min(1, x * 1.05)), 22, 14, 20); } });      // (a kick each side)
  for (const [S, sx] of [['L', 1], ['R', -1]]) B.arm(em, G, S, OARMS[S], { i: sx * 0.85 * sw(0.1), f: -10 * sx * sw(0.06), o: 7 * sx * sw(0.08), e: -8 * dn(0.1) * live + 8 * bob * (S === 'R' ? 1 : 0) });
  if (!warm) { const h = bump(t, 4.2, 4.46, 4.86, 5.08), d = r.parts.pelvis.def; B.touch(em, G, 'L', K.onPart(em, 'pelvis', _v3.set(r.parts.uLegL.def.a.x + 0.075 * kH, r.parts.uLegL.def.a.y + 0.12 * kH, d.center.z + 0.03 * kH), G.bob, _v2), h, [1.3, 0.05], [-0.35, -0.55, 0.76], [0.9, 0.15, 0.4]); }
  K.face(em, { jaw: 0.25 + 0.9 * bump(t, 0.45, 0.5, 4.2, 4.4) * Math.abs(Math.sin(t * 7.5)), brow: 0.9, blink: 0.1 });
  const LY = [' OOMPA LOOMPA', 'DOOMPETY DOO ', 'I\'VE GOT ANOTHER', 'PUZZLE FOR YOU '];
  LY.forEach((l, i) => em.at(t, 0.5 + i * OB, 'o' + i, () => em.say(l, null, i % 2 ? 'boing' : 'pop')));
  for (let i = 0; i < 5; i++) em.at(t, OB * (i + 0.5), 'st' + i, () => em.say('', null, 'thud'));      // (his feet down on the beat)
  return B.done(em, G);
}

// ===================================================================== ACL EXPLOSION
// A kick, his knee goes ("UH OH"), swells up like a balloon, and BANG: his own lower leg (cut from his scan: his skin, sock
// and shoe) flies off, tumbles and bounces across the floor, the bits fly, he hops on the other leg with the stump, and
// goes over on his back
const ACL = { bang: 1.25 }, FULL = { full: true }, lerp = (a, b, k) => a + (b - a) * k, fly = (t, a, b) => (t <= a || t >= b ? 0 : 4 * (t - a) * (b - t) / ((b - a) ** 2));      // (fly: off the floor and down again under gravity)
const LEGS = new Map(), SKINC = new Map();
// his lower leg from his own model: every triangle wholly below the knee on his right, in the knee's frame (bind pose); its
// cut end capped. Made once for each body, at the start of the first go (a few milliseconds)
function legGeo(rag) {
  const src = rag.mesh.geometry, key = (rag.modelKey || 'body') + '|' + src.uuid; let G = LEGS.get(key); if (G) return G;
  const d = rag.parts.lLegR.def, kn = d.a, mid = (rag.parts.uLegL.def.a.x + rag.parts.uLegR.def.a.x) / 2, cutY = kn.y - 0.012 * rag.height / 1.68;
  const Pa = src.attributes.position, Na = src.attributes.normal, Ua = src.attributes.uv, ix = src.index, n = Pa.count, sideR = rag.parts.uLegR.def.a.x < mid;
  const ok = new Uint8Array(n); for (let i = 0; i < n; i++) ok[i] = Pa.getY(i) < cutY && ((Pa.getX(i) < mid) === sideR) ? 1 : 0;
  const map = new Int32Array(n).fill(-1), pos = [], nrm = [], uv = [], idx = [], tri = ix ? ix.count : n;
  const vid = (i) => { if (map[i] < 0) { map[i] = pos.length / 3; pos.push(Pa.getX(i) - kn.x, Pa.getY(i) - kn.y, Pa.getZ(i) - kn.z); if (Na) nrm.push(Na.getX(i), Na.getY(i), Na.getZ(i)); if (Ua) uv.push(Ua.getX(i), Ua.getY(i)); } return map[i]; };
  for (let k = 0; k < tri; k += 3) { const a = ix ? ix.getX(k) : k, b = ix ? ix.getX(k + 1) : k + 1, c = ix ? ix.getX(k + 2) : k + 2; if (ok[a] && ok[b] && ok[c]) idx.push(vid(a), vid(b), vid(c)); }
  G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nrm.length) G.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); else G.computeVertexNormals();
  if (uv.length) G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeBoundingSphere(); G.userData.shared = true; G.userData.keep = true;
  // (the cut end: how wide it is, for its cap; and the points it lands on: the knee end, the heel, the toe)
  let cr = 0, toe = new THREE.Vector3(0, -0.4, 0.1), heel = new THREE.Vector3(0, -0.4, -0.05), lowY = 0;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (y > -0.04) cr = Math.max(cr, Math.hypot(x, z)); lowY = Math.min(lowY, y); }
  for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1]; if (y < lowY + 0.03) { if (pos[i + 2] > toe.z) toe.set(pos[i], y, pos[i + 2]); if (pos[i + 2] < heel.z) heel.set(pos[i], y, pos[i + 2]); } }
  G.userData.cap = { r: Math.max(0.035, Math.min(0.07, cr)), y: cutY - kn.y }; G.userData.keys = [[new THREE.Vector3(0, 0, 0), 0.045], [d.b.clone().sub(kn), 0.04], [toe, 0.012], [heel, 0.012]];
  LEGS.set(key, G); return G;
}
// the colour of his skin at the knee, from his model's own picture (its little copy)
function kneeSkin(rag) {
  const key = rag.modelKey || 'body'; let c = SKINC.get(key); if (c) return c; c = new THREE.Color(0xe0a882);
  try { const img = rag.mesh.material.map && rag.mesh.material.map.userData.thumb, g = img && img.getContext && img.getContext('2d'), src = rag.mesh.geometry, P = src.attributes.position, U = src.attributes.uv, kn = rag.parts.lLegR.def.a;
    if (g && U) { const d = g.getImageData(0, 0, img.width, img.height).data; let R = 0, G = 0, B = 0, n = 0;      // (chip: no, js/ragdoll.js skinOf makes the small copy to be read)
      for (let i = 0; i < P.count && n < 300; i++) { const y = P.getY(i); if (y > kn.y - 0.06 || y < kn.y - 0.17 || Math.abs(P.getX(i) - kn.x) > 0.06 || P.getZ(i) < kn.z + 0.01) continue; const px = Math.min(img.width - 1, Math.max(0, Math.floor(U.getX(i) * img.width))), py = Math.min(img.height - 1, Math.max(0, Math.floor(U.getY(i) * img.height))), k = (py * img.width + px) * 4; R += d[k]; G += d[k + 1]; B += d[k + 2]; n++; }
      if (n > 8) c = new THREE.Color().setRGB(R / n / 255, G / n / 255, B / n / 255, THREE.SRGBColorSpace); } } catch (e) { /* (the default) */ }
  SKINC.set(key, c); return c;
}
// the cut end of a leg (a stump's, or the leg's own): the flesh, the bone's end, the skin's edge round it; made 1 across, along -y
function legEnd(up) {
  const g = new THREE.Group(), flesh = K.mat.phong(0xa61e2c, { shininess: 45, specular: 0x442222 }), bone = K.mat.phong(0xf1e8d4, { shininess: 30 });
  g.add(new THREE.Mesh(K.geo('dy-end-flesh', () => new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.32, 1)), flesh));
  const bg = K.geo('dy-end-bone', () => new THREE.SphereGeometry(0.3, 12, 8).scale(1.25, 0.9, 1));
  for (const x of [-0.22, 0.22]) { const b = new THREE.Mesh(bg, bone); b.position.set(x, -0.18, 0); g.add(b); }      // (the bone's end through it: its two knuckles)
  if (up) g.rotation.x = Math.PI;      // (the leg's own: facing up its length)
  return g;
}
function aclLeg() { const g = new THREE.Group(); g.name = 'acl-leg'; const m = new THREE.Mesh(new THREE.BufferGeometry(), K.mat.lam(0xe6e6e6)); m.name = 'acl-leg-skin'; g.add(m); g.userData.mesh = m; const e = legEnd(true); e.name = 'acl-leg-end'; g.add(e); g.userData.end = e; g.visible = false; return g; }
function aclBits() {
  const g = new THREE.Group(); g.name = 'acl-bits';
  const red = new THREE.InstancedMesh(K.geo('dy-bit-drop', () => new THREE.SphereGeometry(0.016, 8, 6)), K.mat.lam(0xc0102a, { emissive: 0x300000 }), 22);
  const star = new THREE.InstancedMesh(K.geo('dy-bit-star', () => new THREE.OctahedronGeometry(0.022)), K.mat.lam(0xffd400, { emissive: 0x554400 }), 9);
  for (const im of [red, star]) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(im); } g.userData.red = red; g.userData.star = star; g.visible = false; return g;
}
const _m4 = new THREE.Matrix4(), _s3 = new THREE.Vector3(), _e = new THREE.Euler();
// the beats: a step up to it, his leg back, and through the kick, right up; he comes down on it and it gives: he stares at it, off it, both hands round a knee that's blowing up, shaking; BANG,
// and he's thrown up and back, hopping on the one he's got left, his arms going round to keep him up; over on to his backside and his back, his good leg in the air; hands round the
// stump, rolling to one side and the other, his heel digging at the floor; sat up to look at it, a point at where it's gone, back down, thumping the floor; rocks back, up on his one foot, and it's back
const AH = [[1.27, 1.55, 0.17], [1.62, 1.8, 0.07], [1.86, 2.02, 0.06]], UPAT = 5.35;      // (each hop on his left: off, down, how high; on his way up again)
const AC = { heels: 0.6,
  go: [[0, 0, 0, 0], [0.0, -0.04, -0.03, -0.04], [0.16, 0.06, -0.02, 0.05], [0.42, 0.08, 0.01, 0.05], [0.66, -0.01, -0.08, 0.02, 13], [0.86, 0.085, -0.025, -0.02], [1.24, 0.1, 0, -0.06, 13], [1.6, 0.1, -0.02, -0.12], [1.84, 0.1, -0.02, -0.17]],
  hips: [[0, 0, 0, 0], [0.02, 6, -14, 0], [0.26, -10, 16, 0, 12], [0.62, 13, 0, 5], [0.84, 7, -6, -5], [1.24, -14, 0, -6, 15], [1.6, 2, -8, -6], [1.84, -6, 10, -4], [2.0, -34, 0, 0, 9], [2.26, -74, 0, 0, 10], [3.0, -50, 0, 0, 8], [3.5, -76, 0, 0, 10], [4.35, -52, 0, 0, 8], [4.85, -76, 0, 0], [UPAT - 0.1, -84, 0, 0], [UPAT + 0.04, 10, 0, 0, 10], [UPAT + 0.42, 4, 0, -4], [UPAT + 0.72, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.04, 8, -16, 0], [0.28, -12, -22, -5, 12], [0.62, 18, 6, 0], [0.86, 24, -8, 0], [1.24, -24, 0, 0, 15], [1.52, 16, -12, 6], [1.8, -8, 14, -6], [2.0, 14, 0, 0], [2.24, -36, 0, 0, 11], [2.98, 22, 0, 0, 8], [3.48, -38, 0, 0, 11], [4.33, 26, 0, 0, 8], [4.85, -36, 0, 0, 11], [UPAT, 34, 0, 0, 10], [UPAT + 0.42, 0, 8, 6], [UPAT + 0.72, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.0, 14, 6, 0], [0.3, -4, 8, 0], [0.6, 30, -8, 0], [0.86, 24, -12, 0], [1.22, -26, 0, 0, 15], [1.52, 26, -10, 0], [1.82, -8, 6, 6], [2.02, 30, 0, 0], [2.3, -20, 0, 0, 12], [2.96, 18, -10, 0], [3.5, -34, 14, 0, 12], [3.9, -26, -20, 0], [4.32, -4, -34, 0], [4.86, -34, 6, 0, 12], [UPAT, 16, 0, 0], [UPAT + 0.4, 14, -10, 0], [UPAT + 0.7, 0, 0, 0]],
  L: [[0.04, 0.22, 0.04, 0.13, 0.05], [0.68, 0.86, 0.01, -0.13, 0.05]], R: [[0.12, 0.3, 0, -0.16, 0.05], [0.34, 0.66, -0.02, 0.18, 0]] };
const AARM = { L: { a: [[0, 3, 8, 12, 0.1], [0.04, -20, 24, 30, 0], [0.28, 74, 40, 24, 0, 14], [0.62, 20, 50, 40, 0], [0.84, 44, 12, 40, 0.3], [1.24, 158, 36, 30, 0, 16], [1.52, 30, 86, 24, 0, 11], [1.76, 120, 60, 30, 0, 11], [2.0, 60, 60, 20, 0], [2.3, 120, 40, 60, 0.3], [5.3, 100, 20, 30, 0], [UPAT + 0.36, 50, 78, 26, 0], [UPAT + 0.66, 3, 8, 12, 0.1, 10]], b: [[0, 1, 0, 0.12], [0.3, 0.6, 0.7, 0], [0.84, 0.5, 0.4, 0.7], [1.24, 0.4, 0.2, -0.8], [1.5, 0.3, 0.9, 0], [2.3, 0.6, 0.6, 0.3], [UPAT + 0.36, 0.3, 0.9, 0], [UPAT + 0.66, 1, 0, 0.12]], h: [[0, REST], [0.3, SPLAY], [0.86, SCOOP], [1.24, SPLAY], [2.3, HOOK], [5.3, SPLAY], [UPAT + 0.6, REST]] },
  R: { a: [[0, 3, 8, 12, 0.1], [0.08, 36, 20, 50, 0], [0.32, -40, 34, 24, 0, 14], [0.66, 26, 46, 44, 0], [0.86, 40, 10, 44, 0.3], [1.24, 146, 48, 36, 0, 16], [1.58, 60, 80, 30, 0, 11], [1.84, 24, 80, 24, 0, 11], [2.04, 70, 50, 20, 0], [2.32, 120, 40, 60, 0.3], [4.36, 112, 34, 14, 0, 12], [4.84, 120, 60, 40, 0], [5.3, 96, 26, 30, 0], [UPAT + 0.4, 66, 70, 34, 0], [UPAT + 0.68, 3, 8, 12, 0.1, 10]], b: [[0, 1, 0, 0.12], [0.3, 0.6, 0.7, 0], [0.86, 0.5, 0.4, 0.7], [1.24, 0.4, 0.2, -0.8], [1.56, 0.3, 0.9, 0], [2.3, 0.6, 0.6, 0.3], [4.36, 0.4, 0.9, 0], [UPAT + 0.4, 0.3, 0.9, 0], [UPAT + 0.68, 1, 0, 0.12]], h: [[0, REST], [0.3, SPLAY], [0.9, SCOOP], [1.24, SPLAY], [2.3, HOOK], [4.34, POINT], [4.84, SPLAY], [UPAT + 0.6, REST]] } };
const _ae = {};
export function acl(em, t) {
  const r = em.c.rag, kH = em.kH, warm = em.warm, off = t >= ACL.bang && t < em.dur - 0.26, gone = t >= ACL.bang, swell = ramp(t, 0.6, ACL.bang);
  const fall = t < 2.02 ? 0 : t < 2.34 ? ((t - 2.02) / 0.32) ** 1.6 : 1, rise = ramp(t, UPAT - 0.04, UPAT + 0.36), low = fall * (1 - rise), hopY = AH.reduce((a, [p, q, h]) => a + h * fly(t, p, q), 0) + 0.045 * fly(t, UPAT + 0.44, UPAT + 0.6);
  const shake = Math.sin(t * 46) * swell * (gone ? 0 : 1) * bump(t, 0.7, 1.0, 1.24, 1.26), rock = Math.sin((t - 2.5) * 5.6) * bump(t, 2.45, 2.7, 2.95, 3.1) + 0.9 * Math.sin((t - 3.55) * 6.2) * bump(t, 3.55, 3.75, 4.2, 4.35), dig = Math.sin((t - 2.45) * 9) * bump(t, 2.5, 2.7, 4.2, 4.4), bang = [3.68, 3.94, 4.2].reduce((a, w) => a + bump(t, w - 0.12, w - 0.04, w - 0.03, w + 0.05), 0), thump = bump(t, 3.5, 3.6, 4.2, 4.32);
  const hipY = r.parts.uLegL.def.a.y / kH, A = _ae; A.y = hopY + 0.008 * shake - (hipY - 0.12) * low + 0.03 * fly(t, 2.34, 2.5) + 0.03 * low * Math.max(0, dig); A.z = -0.16 * low; A.hf = -3 * dig * low + 2 * shake; A.hy = 9 * rock; A.hs = 6 * rock; A.cy = 13 * rock; A.cs = 7 * rock; A.cf = 2.5 * shake; A.ny = 16 * rock; A.nf = 3 * shake + 5 * dig * low; A.x = 0.02 * rock;
  const G = B.body(em, t, AC, A, (F, Gb) => {
    // the kick: back, and through, right up
    const k = bump(t, 0.14, 0.26, 0.6, 0.72); if (k > 0) B.swing(em, Gb, 'R', k, lerp(-26, 84, ramp(t, 0.27, 0.46)) - 30 * ramp(t, 0.5, 0.66), lerp(78, 8, ramp(t, 0.3, 0.44)), 5, 30);
    // held up off the floor as it blows up; and what's left of it, waving about
    const w = ramp(t, 0.78, 0.98) * (1 - ramp(t, em.dur - 0.62, em.dur - 0.3)); if (w > 0) B.swing(em, Gb, 'R', w, t < 2 ? 46 + 6 * shake + (gone ? 26 * Math.sin((t - 1.25) * 13) * (1 - fall) : 0) : lerp(46 + 74 * low + 10 * rock, 40, rise), gone ? lerp(40, 86, low) : 62 + 5 * shake, 6 + 8 * low, 20);
    for (const [p, q, h] of AH) { const u = fly(t, p, q); F.L.up += h * kH * u; F.L.th += 0.6 * u; } F.L.z -= (0.05 * (ramp(t, 1.27, 1.55) + ramp(t, 1.62, 1.8) + ramp(t, 1.86, 2.02)) * (1 - rise)) * kH; F.L.up += 0.045 * kH * fly(t, UPAT + 0.44, UPAT + 0.6);
    // over: his good leg flies up, comes down with its foot flat, and digs at the floor
    if (low > 0.02) { const u = bump(t, 2.06, 2.26, 2.34, 2.62), up2 = bump(t, UPAT - 0.32, UPAT - 0.16, UPAT - 0.12, UPAT + 0.04); F.L.th = 0; F.L.z += (0.5 - 0.02 * dig) * kH * low; F.L.x += 0.03 * kH * low; F.L.up += (0.05 * Math.max(0, dig) + 0.09 * bang * 0.4) * kH * low; B.swing(em, Gb, 'L', Math.max(u, up2), 128, 50, 6, 20); } });
  for (const S of ['L', 'R']) B.arm(em, G, S, AARM[S], { f: 6 * shake, e: 5 * shake });
  if (!warm) { const grab = { L: Math.max(bump(t, 0.82, 1.0, 1.2, 1.26) * 0.9, bump(t, 2.3, 2.5, thump > 0 ? 3.42 : 5.1, thump > 0 ? 3.54 : 5.25) - 0), R: Math.max(bump(t, 0.86, 1.04, 1.2, 1.26) * 0.9, bump(t, 2.36, 2.56, 4.28, 4.42)) }; grab.L = Math.max(bump(t, 0.82, 1.0, 1.2, 1.26) * 0.9, bump(t, 2.3, 2.5, 3.44, 3.56), bump(t, 4.3, 4.44, 5.06, 5.2));
    for (const [S, sx] of [['L', 1], ['R', -1]]) if (grab[S] > 0) { const d = r.parts.uLegR.def, w = gone ? 0.07 : 0.085 + 0.02 * swell; B.touch(em, G, S, K.onPart(em, 'uLegR', _v2.copy(d.a).lerp(d.b, gone ? 0.72 : 0.96).add(_v3.set(sx * w, 0, 0.035).multiplyScalar(kH)), G.bob, _v2), grab[S], [1, 0.4], [-0.5, gone ? 0.25 : -0.55, 0.65], [0.85, 0.1, 0.45]); }
    // (thumping the floor beside him)
    if (thump > 0) B.touch(em, G, 'L', em.L(0.42 + G.x, 0.06 + 0.3 * bang, G.z - 0.26, _v2).add(_v3.set(0, floorAt(r.root.x, r.root.z), 0)), thump, [0.9, -0.1], [0.75, -0.05, 0.5], [0, 1, 0]); }
  // ---- his lower leg gone from him (it's the one flying)
  if (!warm) { if (!r.partHide) r.partHide = {}; r.partHide.lLegR = off; if (!em._aclHide) { em._aclHide = true; em.onStop(() => { if (r.partHide) r.partHide.lLegR = false; em._aclHide = false; }); } }
  const leg = em.prop('leg', aclLeg), stump = em.prop('stump', () => { const s = legEnd(false); s.name = 'acl-stump'; return s; }), bits = em.prop('bits', aclBits), puff = K.puff(em, 'puff', 10);
  const knee = em.prop('knee', () => new THREE.Mesh(K.geo('dy-knee', () => new THREE.SphereGeometry(0.05, 20, 14)), K.mat.phong(0xe0a882)));
  if (!warm && !leg.userData.ready) { const G = legGeo(r), skin = kneeSkin(r); leg.userData.mesh.geometry = G; leg.userData.mesh.material = K.mat.lam(0xe6e6e6, { map: r.mesh.material.map }); leg.userData.ready = true;
    const c = G.userData.cap; leg.userData.end.scale.set(c.r, c.r, c.r); leg.userData.end.position.set(0, c.y, 0);
    const kc = skin.clone().lerp(new THREE.Color(0xd2585a), 0.15); knee.material = K.mat.phong(kc.getHex(), { shininess: 80, specular: 0x777070, emissive: kc.clone().multiplyScalar(0.2).getHex() }); }
  const fy = floorAt(r.root.x, r.root.z);
  // (all placed once his body's moved this frame: on his knee as it's drawn)
  if (!warm) K.late(em, () => {
    const U = r.parts.uLegR, ub = U.body, uq = _q.set(ub.quaternion.x, ub.quaternion.y, ub.quaternion.z, ub.quaternion.w), kp = _v.copy(U.def.b).sub(U.def.center).applyQuaternion(uq).add(ub.position);
    const Lp = r.parts.lLegR, lb = Lp.body, lq = _q2.set(lb.quaternion.x, lb.quaternion.y, lb.quaternion.z, lb.quaternion.w), cr = leg.userData.ready ? leg.userData.mesh.geometry.userData.cap.r : 0.05 * kH;
    // the knee swelling up (shiny, tight, wobbling) till it goes
    knee.visible = t > 0.6 && !gone; if (knee.visible) { knee.position.copy(kp).add(_v2.set(0, -0.005, 0.03 * kH).applyQuaternion(lq)); knee.scale.setScalar(kH * (0.75 + 1.5 * swell + Math.sin(t * 30) * 0.06 * swell)); }
    // the stump: the cut end on his knee, along his thigh
    stump.visible = off; if (off) { stump.position.copy(kp); stump.quaternion.copy(uq); stump.scale.setScalar(cr * 1.02); }
    // the leg: from where it was when it went, a real throw (the same steps for everyone: 120 a second from the bang)
    const S = leg.userData; if (!off) { leg.visible = false; if (!gone) S.s = null; }
    else { if (!S.s) { const p0 = _v2.copy(Lp.def.a).sub(Lp.def.center).applyQuaternion(lq).add(lb.position), right = new THREE.Vector3(-Math.cos(r.yaw), 0, Math.sin(r.yaw)), f = new THREE.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw));
          const v = right.clone().multiplyScalar(0.95).addScaledVector(f, 0.55).add(_v3.set(0, 3.0, 0)), ax = new THREE.Vector3(0, 1, 0).cross(v).setY(0).normalize();
          S.s = { p: p0.clone(), q: lq.clone(), v, ax, w: 11, n: 0, landed: false }; bits.userData.p0 = p0.clone(); }
      const s = S.s, N = Math.min(600, Math.floor((t - ACL.bang) * 120)), dt = 1 / 120, keys = leg.userData.ready ? leg.userData.mesh.geometry.userData.keys : [[new THREE.Vector3(), 0.045]];
      for (; s.n < N; s.n++) { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.q.premultiply(_q.setFromAxisAngle(s.ax, s.w * dt));
        let low = Infinity; for (const [k, rad] of keys) low = Math.min(low, _v3.copy(k).applyQuaternion(s.q).add(s.p).y - rad);
        if (low < fy) { s.p.y += fy - low; if (s.v.y < 0) { if (!s.landed && s.v.y < -1) { s.landed = true; s.thud = true; } s.v.y = -s.v.y * (s.v.y < -1.2 ? 0.34 : 0); s.v.x *= 0.62; s.v.z *= 0.62; s.w *= 0.5; } }
        if (s.landed && s.v.lengthSq() < 0.09) { s.v.multiplyScalar(0.9); s.w *= 0.85;      // (come to rest lying down: its length along the floor)
          const a = _v3.set(0, -1, 0).applyQuaternion(s.q), ah = _v2.set(a.x, 0, a.z); if (ah.lengthSq() > 1e-6) { ah.normalize(); s.q.premultiply(_q.setFromUnitVectors(a, ah).slerp(_q2.identity(), 1 - 0.05)); } } }
      leg.visible = true; leg.position.copy(s.p); leg.quaternion.copy(s.q); leg.scale.setScalar(1);
      if (s.thud) { s.thud = false; em.say('', null, 'thud'); } }
    // the bits: red drops and stars thrown out of the knee, splatting on the floor
    bits.visible = gone && t < em.dur - 0.1; if (bits.visible && bits.userData.p0) { const p0 = bits.userData.p0, tau = t - ACL.bang;
      for (const [im, n, isStar] of [[bits.userData.red, 22, false], [bits.userData.star, 9, true]]) { for (let i = 0; i < n; i++) { const a = i * 2.4 + (isStar ? 1 : 0), h = 0.7 + 1.1 * rnd(i, isStar ? 5 : 6), u = 1.1 + 2.2 * rnd(i, isStar ? 7 : 8);
          const g = 9.8, y0 = p0.y - fy, th = (u + Math.sqrt(u * u + 2 * g * Math.max(0, y0))) / g, tt = Math.min(tau, th), landed = tau >= th;
          _v2.set(p0.x + Math.cos(a) * h * tt, p0.y + u * tt - 0.5 * g * tt * tt, p0.z + Math.sin(a) * h * tt); if (landed) _v2.y = fy + 0.004;
          const sc = isStar ? (tau < 0.9 ? 1 - tau / 0.9 : 0) : 1; _s3.set(sc, sc, sc); if (landed && !isStar) _s3.set(1.8, 0.16, 1.8);
          _q2.setFromEuler(_e.set(tau * 9 + i, tau * 7, 0)); im.setMatrixAt(i, _m4.compose(_v2, landed ? _q2.identity() : _q2, _s3)); }
        im.instanceMatrix.needsUpdate = true; } }
    K.puffAt(puff, t > em.dur - 0.5 ? kp : bits.userData.p0 || kp, 0.7 * kH, t > em.dur - 0.5 ? (t - em.dur + 0.32) / 0.3 : (t - ACL.bang) / 0.5);
  });
  // ---- his face: worried as it swells, screaming at the bang, then flat out
  K.face(em, { jaw: 0.4 * swell * (gone ? 0 : 1) + 2 * bump(t, ACL.bang, ACL.bang + 0.05, 1.8, 2.1) + (0.75 + 0.25 * dig) * low, blink: (0.45 + 0.3 * rock) * low, brow: (gone ? 1.4 * bump(t, ACL.bang, ACL.bang + 0.05, 1.8, 2.1) : 1.2 * swell) - 0.8 * low, sad: 0.6 * low, surprise: bump(t, ACL.bang, ACL.bang + 0.05, 1.7, 2.0) });
  em.at(t, 0.65, 'w', () => em.say('UH OH...', null, 'boing')); em.at(t, ACL.bang, 'p', () => em.say(' BANG! ', null, 'pop')); em.at(t, ACL.bang + 0.05, 'q', () => em.say('', null, 'smash'));
  em.at(t, 1.8, 'r', () => em.say('...THAT\'S NOT MEANT TO DO THAT', null, 'boing')); em.at(t, 2.8, 's', () => em.say('ACL: GONE. LEG: ALSO GONE.', null, 'sadviolin'));
  return B.done(em, G, FULL);
}
