// DYLAN'S EMOTES (group A): js/emotes.js hands each its turn (airguitar(em, t) ...). Built with js/emotekit/common.js.
//   airguitar  DON'T LOOK BACK (his own recording, js/dylansong.js): Liam at the mic. A real handheld wireless vocal mic in
//              his right fist, its grille 6-8 cm off his lips; his other hand behind his back; chin up into it; round
//              shades, an olive fishtail parka (cut from his own body). His jaw goes with his own voice (VOX: how loud he's singing, 25 times a second), his head and body
//              with the song: swaying on the beat, pushing up into the loud bits, leaning right back into the big "Sooo"
// vocalMic() and roundShades() are the Oasis attack's too (js/squad.js).
import * as THREE from 'three';
import * as K from './common.js';
import { SONG } from '../dylansong.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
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
const BEAT = 60 / 82;      // (the song's tempo)
export function airguitar(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = !!em.warm;
  const mic = em.prop('mic', vocalMic), shades = em.prop('shades', roundShades), puff = K.puff(em, 'puff', 8);
  const parka = em.prop('parka', () => K.garment(em, 'parka', parkaSpec(r))), on = ramp(t, 0.05, 0.5) * (1 - ramp(t, 12.75, 13.05));
  // ---- the song: how loud now, and the rise into a loud bit (a push up into the mic)
  const v = vox(t), vNext = vox(t + 0.08), push = Math.max(0, vNext - vox(t - 0.12));
  const big = ramp(t, 11.45, 11.9) * (1 - ramp(t, 12.75, 13.05));      // (the big "Sooo")
  const sway = Math.sin(t * Math.PI / BEAT) * (0.05 + 0.03 * v), shift = Math.sin(t * Math.PI / (2 * BEAT));
  const bounce = Math.abs(Math.sin(t * Math.PI / BEAT)) * 0.03;
  // ---- his body: feet planted wide, shoulders rounded in at the mic, his chin up into it; swaying on the beat, pushing
  // up into the loud lines, right back into the big note
  em.legsStand(0.13 + 0.02 * big, bounce);
  P.pelvis.setFromAxisAngle(X, 0.08 - 0.06 * big).multiply(_q.setFromAxisAngle(Z, sway * 0.6)).multiply(_q2.setFromAxisAngle(Y, shift * 0.06));
  P.chest.setFromAxisAngle(X, 0.24 + 0.06 * v + 0.1 * push - 0.18 * big).multiply(_q.setFromAxisAngle(Z, sway)).multiply(_q2.setFromAxisAngle(Y, -shift * 0.04));
  P.head.setFromAxisAngle(X, -0.34 - 0.1 * v - 0.16 * push - 0.12 * big).multiply(_q.setFromAxisAngle(Z, -sway * 1.4)).multiply(_q2.setFromAxisAngle(Y, Math.sin(t * 0.9) * 0.08));
  // his left hand behind his back; out to the side, open, for the big note
  em.standArms('L', 1, [0.2, -0.85, -0.4], [-0.86, -0.25, -0.3]);
  // ---- the mic in his right fist: its grille just off his lips, square on to his mouth, wherever his head goes
  // (his head where this frame puts it: the pose so far, his hips lowered by the bob)
  const bob = -0.03 * kH, hf = warm ? null : K.fk(em, 'head', bob * (em.w ?? 1));
  const q = hf ? hf.q : r.partQuat('head', new THREE.Quaternion()), hp = hf ? hf.p : r.parts.head.body.position, head = new THREE.Vector3(hp.x, hp.y, hp.z);
  const mouth = new THREE.Vector3(0, -0.06 * kH, 0.1 * kH).applyQuaternion(q).add(head);
  const dn = 0.75 - 0.2 * big, out = new THREE.Vector3(Math.sin(r.yaw) * Math.cos(dn), -Math.sin(dn), Math.cos(r.yaw) * Math.cos(dn));      // (from his lips out to the mic: in front, coming up from below; higher for the big note)
  // (the grille's middle from his lips: 6.5-8 cm (its front 4-5.5), never touching; brought up from his chest to start,
  // and away again at the end, so it never swings through his chin on the way)
  const gap = 0.074 * kH + 0.008 * Math.sin(t * 1.7) + 0.14 * kH * (1 - ramp(t, 0.1, 0.5) + ramp(t, 12.4, 12.75));
  // (his arm put so the grille lands there, the mic turned so its line runs to his lips: learnt as he sings, where the
  // grille was from the point his arm was put at last frame (till then, where it is on Dylan), and how far his hand's
  // middle is off the mic's line (6cm: the hand's middle isn't on the handle))
  const M = em._mic || (em._mic = { dg: null, ao: null }); if (!M.on) { M.on = true; em.onStop(() => { em._mic = null; }); }
  const want = mouth.clone().addScaledVector(out, gap), gripAt = want.clone().sub(M.dg || _v.set(-0.038 * kH, 0.04 * kH, 0.016 * kH).applyQuaternion(q));
  if (!warm) K.reach(em, 'R', gripAt, 0.075, 1, [0.35, 1], bob * (em.w ?? 1));
  const held = K.hold(em, 'R', mic, 'vocalmic', { aim: { at: M.ao ? mouth.add(M.ao) : mouth, axis: '+z' } });
  if (held) K.late(em, () => { mic.updateWorldMatrix(true, false);
    const off = mic.worldToLocal(r.grip('lArmR', _v3)); off.z = 0; off.applyQuaternion(mic.getWorldQuaternion(_q)); if (M.ao) M.ao.lerp(off, 0.5); else M.ao = off.clone();
    if ((em.w ?? 1) < 0.97 || t < 0.4) return;      // (learnt once his arm's all the way up and his wrist's settled)
    const dg = mic.localToWorld(_v2.set(0, 0, 0)).sub(gripAt); if (dg.length() > 0.25) dg.setLength(0.25);
    if (M.dg) M.dg.lerp(dg, 0.5); else M.dg = dg.clone(); });
  if (!warm && big > 0.01) K.reach(em, 'L', em.L(0.55, 1.22 + 0.06 * Math.sin(t * 3), 0.25, _v3), 0.06, big, [0.9, 0.3], bob * (em.w ?? 1));
  mic.visible = true;
  // ---- his parka and shades on
  K.wear(em, parka, on);
  { const D = parka.userData.plan || (parka.userData.plan = planOf(r)); K.under(em, 0x2c3019, D.hem - 0.015 * kH, D.neck + 0.03 * kH, on); }
  if (!warm) K.pin(em, shades, 'head', shadeAt(r), null);
  if (shades.parent) shades.scale.setScalar(kH);
  K.puffAt(puff, r.parts.chest.body.position, 0.8 * kH, t < 1 ? (t - 0.02) / 0.45 : (t - 12.7) / 0.4);
  // ---- his face: eyes narrowed (Liam), mouth with his voice, brows up into the loud bits
  K.face(em, { jaw: 0.08 + 1.55 * v + 0.35 * big, blink: 0.42 - 0.2 * big, brow: 0.5 * v + 0.6 * big - 0.15 });
  // ---- the recording (dylansong.js) starts with the emote and each line is his bubble as it's sung (cut off if the emote is)
  em.at(t, 0, 'song', () => { const stop = em.onSong && em.onSong(); if (stop) em.onStop(stop); });
  SONG.lines.forEach(([at, l], i) => em.at(t, at, 'l' + i, () => em.onLyric ? em.onLyric(l) : em.say(l)));
  return { hand: { L: big > 0.5 ? 'open' : 'grip', R: held ? undefined : 'grip' }, bob };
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
