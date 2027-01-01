// OLIVER'S EMOTES (group A): js/emotes.js hands each its turn (security(em, t) ...). Built with js/emotekit/common.js.
//
// LIDL SECURITY (4.8s): a real UK security hi-vis on his own body (EN ISO 20471 class 2 style: fluorescent yellow knit,
// two 50mm silver reflective bands round it and braces over the shoulders, black binding and zip, SECURITY in black
// across the back and on the chest, a Lidl patch), a black armband with his licence card in its clear pocket (a made-up
// design, not the real one), the radio on his hip with its coiled lead up to the speaker-mic clipped on his chest. He
// shrugs it on, tugs it straight, does the "I'm watching you" fingers, glances round the shop, unclips the mic and
// calls it in (the lines on the radio, the squelch and the beep), then sees how big the man is.
import * as THREE from 'three';
import * as K from './common.js';
import * as W from './footwork.js';
import * as B from './kitb.js';
import * as A from './act.js';
import { lidlLogo } from '../brands.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { floorAt, anyHit } from './space.js';

const { hands, feet, shape, spring, REST, HOOK, SPLAY, SCOOP, FIST, POINT } = A;
const _kl = new THREE.Vector3(), _kr = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4();
const FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';

// ===================================================================== THE HI-VIS
const HV = '#d6f00c', HV_DARK = '#9fb40a', TAPE = '#c4c8cc';
const pat = (key, w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
let _knit = null, _prism = null;
const knit = () => _knit || (_knit = pat('knit', 6, 6, (g) => { g.fillStyle = HV; g.fillRect(0, 0, 6, 6); g.fillStyle = 'rgba(70,90,0,0.16)'; g.fillRect(0, 0, 2, 2); g.fillRect(3, 3, 2, 2); g.fillStyle = 'rgba(255,255,220,0.12)'; g.fillRect(3, 0, 1, 1); g.fillRect(0, 3, 1, 1); }));
const prism = () => _prism || (_prism = pat('prism', 4, 4, (g) => { g.fillStyle = TAPE; g.fillRect(0, 0, 4, 4); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, 0, 2, 2); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(2, 2, 2, 2); }));
// where everything on it goes, for this body (bind pose, metres)
function vestPlan(rag) {
  const kH = rag.height / 1.68, D = {}; for (const d of rag.defs) D[d.name] = d;
  const hip = D.uLegL.a.y, neck = D.head.a.y, cz = D.chest.a.z, JL = D.uArmL.a, JR = D.uArmR.a;
  const hem = hip - 0.03 * kH, pit = Math.min(JL.y, JR.y) - 0.21 * kH;
  const U2 = pit - 0.045 * kH, U1 = U2 - 0.05 * kH, L1 = hem + 0.065 * kH, L2 = L1 + 0.05 * kH;
  const arm = (u, l) => [u.a.clone(), u.b.clone(), l.b.clone()];      // (shoulder, elbow, hand)
  return { kH, hip, neck, nz: D.head.a.z, cz, JL, JR, hem, pit, U1, U2, L1, L2, brace: 0.125 * kH, bw: 0.05 * kH, armL: arm(D.uArmL, D.lArmL), armR: arm(D.uArmR, D.lArmR) };
}
export function vestSpec(rag) {
  const V = vestPlan(rag), kH = V.kH;
  // (the armholes: at the side, past a line straight down the front and back from the shoulder, and
  // above an oval round the shoulder joint seen from the side; both cross the skin steeply, so the edge is clean)
  const hole = (p, j) => { if (Math.sign(p.x) !== Math.sign(j.x)) return 1; const t = (p.y - (j.y - 0.05 * kH)) / (0.16 * kH), dz = (p.z - j.z) / (0.2 * kH), x0 = Math.abs(j.x) - 0.02 * kH;
    return Math.max(x0 - Math.abs(p.x), (Math.sqrt(t * t + dz * dz) - 1) * 0.08); };
  // (the arm itself, bone by bone: the scan's arm hangs against his side and its skin weights blur into the body's (the elbow's
  // even count as body). Inside an arm's reach is arm, except the body's own side under it, facing out: the vest's side panel)
  const _o = new THREE.Vector3(), _o2 = new THREE.Vector3();
  const seg = (p, a, b, o, open) => { const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z; let t = ((p.x - a.x) * ex + (p.y - a.y) * ey + (p.z - a.z) * ez) / (ex * ex + ey * ey + ez * ez); if (open && t < 0) return 9; t = t < 0 ? 0 : t > 1 ? 1 : t; o.set(a.x + ex * t, a.y + ey * t, a.z + ez * t); return o.distanceTo(p); };
  const armOf = (p, n) => { const A = Math.sign(p.x) === Math.sign(V.JL.x) ? V.armL : V.armR, d1 = seg(p, A[0], A[1], _o, true), d2 = seg(p, A[1], A[2], _o2), up = d1 < d2, o = up ? _o : _o2, r = (up ? 0.075 : 0.048) * kH;
    return Math.max(Math.min(d1, d2) - r - 0.012 * kH, Math.min((n.x * Math.sign(p.x) - 0.25) * 0.1, Math.abs(o.x) - 0.3 * r - Math.abs(p.x))); };
  return {
    cut: (p, w, n) => {
      const arm = w.uArmL + w.uArmR + w.lArmL + w.lArmR + w.hand;
      const front = p.z > V.cz ? Math.abs(p.x) - 0.008 * kH : 1;      // (open down the middle of the front: the zip)
      const vee = V.neck - 0.21 * kH + Math.abs(p.x) * 1.55 + Math.max(0, V.cz + 0.04 * kH - p.z) * 4 - p.y;      // (a V down the front to the zip, fading out round the sides)
      const collar = Math.max(Math.hypot(p.x, p.z - V.nz) - 0.1 * kH, V.neck - 0.08 * kH - p.y);      // (round the neck: the straps go over the shoulders beside it)
      const armSide = p.y < V.pit + 0.03 * kH && Math.abs(p.x) > Math.min(Math.abs(V.JL.x), Math.abs(V.JR.x)) - 0.045 * kH ? (0.45 - arm) * 0.2 : 1;      // (below the armpit: the arm's own skin, by its weights)
      return Math.min(p.y - V.hem, armSide, hole(p, V.JL), hole(p, V.JR), armOf(p, n), vee, collar, front, (0.3 - w.head) * 0.2);
    },
    hole: (len, c) => len < 0.45 * kH || (c.y < V.pit + 0.06 * kH && len < 1.1 * kH),      // (the scan's folds and gaps over his shoulder blades and under his arms: closed up)
    smoothCut: 8, island: (a, c) => a > 0.001 && c.y > V.pit && Math.abs(c.x) < Math.abs(V.JL.x) - 0.02 * kH,      // (the scan's flaps over his shoulder blades get cloth too)
    off: 0.013, size: 1024, seam: 'front', color: HV, inner: '#bdd40c', shininess: 14, specular: 0x2c2c2c, bumpScale: 0.9,
    rim: { r: 0.0034, w: 0.0062, color: '#1b1b1b', stitch: '#4a4a4a' },
    paint: (g, P) => {
      g.fillStyle = g.createPattern(knit(), 'repeat'); g.fillRect(0, 0, P.w, P.h);
      const band = (y0, y1, x0 = 0, x1 = P.w) => { g.fillStyle = g.createPattern(prism(), 'repeat'); g.fillRect(x0, P.y(y1), x1 - x0, P.y(y0) - P.y(y1));
        g.fillStyle = 'rgba(40,40,40,0.35)'; for (const yy of [y0 + 0.003, y1 - 0.003]) for (let x = x0; x < x1; x += 7) g.fillRect(x, P.y(yy), 4, 1); };
      band(V.L1, V.L2); band(V.U1, V.U2);
      // (the braces: up the front from the top band, over the shoulders, down the back to it)
      const top = P.Y1 + 0.02;
      for (const d of [-V.brace, V.brace]) { for (const X0 of [P.frontX(d - V.bw / 2), P.backX(d - V.bw / 2)]) { const X1 = X0 + V.bw * P.ppm; band(V.U2 - 0.001, top, X0, X1); } }
      // (over each shoulder: the brace's top runs across from the front to the back)
      const over = 0.05 * kH;
      g.fillStyle = g.createPattern(prism(), 'repeat');
      for (const [a, b] of [[P.frontX(V.brace - V.bw / 2), P.backX(-V.brace + V.bw / 2)], [P.backX(V.brace - V.bw / 2), P.frontX(-V.brace + V.bw / 2)]]) { const x0 = Math.min(a, b), x1 = Math.max(a, b); g.fillRect(x0, P.y(top), x1 - x0, P.y(P.Y1 - over) - P.y(top)); }
      // SECURITY across the back between the bands, as big as fits; and on his left chest
      const word = (txt, cx, cy, cap, maxW) => { let px = cap * P.ppm / 0.72; g.font = `900 ${px}px ${FONT}`; let w = g.measureText(txt).width; if (w > maxW * P.ppm) { px *= maxW * P.ppm / w; g.font = `900 ${px}px ${FONT}`; w = g.measureText(txt).width; }
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#121212'; g.fillText(txt, cx, P.y(cy)); return w / P.ppm; };
      const mid = (V.L2 + V.U1) / 2, gap = V.U1 - V.L2;
      word('SECURITY', P.backX(0), mid, Math.min(0.075 * kH, gap * 0.6), 0.34 * kH);
      word('SECURITY', P.frontX(0.155 * kH), mid, Math.min(0.03 * kH, gap * 0.3), 0.2 * kH);
    },
    bump: (g, P) => {      // (the knit, the tape's edges stitched down, the hem)
      g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < P.h; y += 2) g.fillRect(0, y, P.w, 1);
      g.fillStyle = 'rgba(0,0,0,0.5)'; for (const yy of [V.L1, V.L2, V.U1, V.U2]) for (let x = 0; x < P.w; x += 4) g.fillRect(x, P.y(yy), 2, 1);
    },
    spec: (g, P) => {      // (the tape shines (retro-reflective), the knit hardly)
      g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, P.w, P.h); g.fillStyle = '#f0f0f0';
      for (const [y0, y1] of [[V.L1, V.L2], [V.U1, V.U2]]) g.fillRect(0, P.y(y1), P.w, P.y(y0) - P.y(y1));
      for (const d of [-V.brace, V.brace]) for (const X0 of [P.frontX(d - V.bw / 2), P.backX(d - V.bw / 2)]) g.fillRect(X0, 0, V.bw * P.ppm, P.y(V.U2));
    },
  };
}
// the armband round his upper left arm: black elastic, a bound edge top and bottom
export function bandSpec(rag) {
  const kH = rag.height / 1.68, U = rag.defs.find(d => d.name === 'uArmL'), a = U.a, ax = U.b.clone().sub(U.a), L2 = ax.lengthSq(), L = Math.sqrt(L2);
  return { cut: (p, w) => { const t = ((p.x - a.x) * ax.x + (p.y - a.y) * ax.y + (p.z - a.z) * ax.z) / L2; let o = 1; for (const k in w) o -= w[k]; return Math.min((t - 0.3) * L, (0.52 - t) * L, (w.uArmL + Math.max(0, o) - 0.6) * 0.2); },      // (o: moved by a bone that's none of the game's own parts: a new body's upper arm has one for its twist)
    off: 0.006, size: 128, color: '#151515', inner: '#202020', shininess: 8, specular: 0x111111, rim: { r: 0.0026, w: 0.0035, color: '#0c0c0c', stitch: '#2a2a2a' }, smooth: 2 };
}

// ===================================================================== THE KIT
const lam = (c, o) => K.mat.lam(c, o), std = (c, o) => K.mat.std(c, o);
function rbox(w, h, d, r, seg = 3) {      // (a box with rounded edges: a rounded rectangle pushed out, its edges bevelled)
  return K.geo('rbox|' + [w, h, d, r].join('|'), () => { const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
    s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r); s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - r * 1.2, bevelEnabled: true, bevelThickness: r * 0.6, bevelSize: r * 0.5, bevelSegments: seg, curveSegments: 4 }); g.translate(0, 0, -(d - r * 1.2) / 2); g.computeVertexNormals(); return g; });
}
const plane = (w, h) => K.geo('pl|' + w + '|' + h, () => new THREE.PlaneGeometry(w, h));
// the radio: a two-way handheld (a made-up make), stubby antenna, two knobs, its grille, a little screen, belt clip behind
function radioModel() {
  const g = new THREE.Group(), body = std(0x1d1e20, { rough: 0.62, metal: 0.05 }), rub = std(0x0e0e0e, { rough: 0.85 });
  const b = new THREE.Mesh(rbox(0.056, 0.105, 0.034, 0.008), body); g.add(b);
  const face = new THREE.Mesh(plane(0.048, 0.094), lam(0xffffff, { map: radioTex(), transparent: true })); face.position.z = 0.0172; g.add(face);
  const ant = new THREE.Mesh(K.geo('r-ant', () => { const c = new THREE.CylinderGeometry(0.0042, 0.0065, 0.075, 10); c.translate(0, 0.0375, 0); return c; }), rub); ant.position.set(-0.015, 0.0525, -0.002); g.add(ant);
  const tip = new THREE.Mesh(K.geo('r-tip', () => new THREE.SphereGeometry(0.0043, 10, 6)), rub); tip.position.set(-0.015, 0.1275, -0.002); g.add(tip);
  for (const [x, r, h] of [[0.006, 0.0058, 0.014], [0.019, 0.0048, 0.011]]) { const k = new THREE.Mesh(K.geo('r-knob' + r, () => new THREE.CylinderGeometry(r, r, h, 14)), std(0x111111, { rough: 0.5, map: knurl() })); k.position.set(x, 0.0525 + h / 2, 0); g.add(k); }
  const ptt = new THREE.Mesh(rbox(0.006, 0.03, 0.016, 0.0025, 2), rub); ptt.position.set(-0.0295, 0.012, 0); g.add(ptt);
  const clip = new THREE.Mesh(rbox(0.03, 0.07, 0.004, 0.0018, 2), std(0x2a2b2d, { rough: 0.4, metal: 0.4 })); clip.position.set(0, 0.006, -0.0195); g.add(clip);
  g.userData.jack = new THREE.Vector3(0.019, 0.05, -0.008);
  return g;
}
let _rt = null, _kn = null, _mt = null, _lic = null;
const knurl = () => _kn || (_kn = K.tex('knurl', 32, 8, (g, w, h) => { g.fillStyle = '#151515'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 2, h); }));
function radioTex() {
  return _rt || (_rt = K.tex('radioface', 192, 376, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // (the screen, the keys, the speaker's slots, the make)
    g.fillStyle = '#0b0c0d'; K.rrect(g, 18, 22, w - 36, 64, 8); g.fill(); g.fillStyle = '#5d7a52'; K.rrect(g, 26, 30, w - 52, 48, 5); g.fill();
    g.fillStyle = '#1d2a19'; g.font = `bold 30px "Courier New", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CH 07', w / 2, 55);
    g.fillStyle = '#2b2c2e'; for (let i = 0; i < 3; i++) { K.rrect(g, 22 + i * 52, 100, 42, 22, 6); g.fill(); }
    g.fillStyle = '#0a0a0a'; for (let y = 146; y < h - 70; y += 14) { K.rrect(g, 24, y, w - 48, 7, 3.5); g.fill(); }
    g.fillStyle = '#c9cdd2'; g.font = `900 26px ${FONT}`; g.fillText('TX-7', w / 2, h - 40);
  }));
}
// the speaker-mic: a rounded block with its grille, the big talk button on its side, the clip behind
function micModel() {
  const g = new THREE.Group(), body = std(0x1b1c1e, { rough: 0.6, metal: 0.05 });
  const b = new THREE.Mesh(rbox(0.052, 0.074, 0.024, 0.009), body); g.add(b);
  const face = new THREE.Mesh(plane(0.042, 0.064), lam(0xffffff, { map: micTex(), transparent: true })); face.position.z = 0.0122; g.add(face);
  const ptt = new THREE.Mesh(rbox(0.006, 0.032, 0.014, 0.0025, 2), std(0x0d0d0d, { rough: 0.85 })); ptt.position.set(-0.026, 0.006, 0); g.add(ptt);
  const clip = new THREE.Mesh(rbox(0.022, 0.05, 0.004, 0.0016, 2), std(0x2a2b2d, { rough: 0.4, metal: 0.4 })); clip.position.set(0, 0.008, -0.0135); g.add(clip);
  const boot = new THREE.Mesh(K.geo('m-boot', () => new THREE.CylinderGeometry(0.0045, 0.006, 0.012, 10)), std(0x101010, { rough: 0.8 })); boot.position.set(0, -0.041, -0.002); g.add(boot);
  g.userData.lead = new THREE.Vector3(0, -0.046, -0.002);
  return g;
}
const micTex = () => _mt || (_mt = K.tex('spkmic', 168, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#090909'; for (let y = 0; y < 7; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(24 + x * 24, 30 + y * 22, 6.5, 0, 7); g.fill(); }
  g.fillStyle = '#c9cdd2'; g.font = `900 20px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TX-7', w / 2, h - 34); }));
// his licence: a made-up card (not the real one), in the armband's clear pocket
function licenceTex() {
  return _lic || (_lic = K.tex('licence', 512, 324, (g, w, h) => {
    g.fillStyle = '#f6f7f9'; K.rrect(g, 0, 0, w, h, 26); g.fill();
    g.save(); K.rrect(g, 0, 0, w, h, 26); g.clip();
    g.fillStyle = '#1c3d8f'; g.fillRect(0, 0, w, 62); g.fillStyle = '#d2232a'; g.fillRect(0, h - 14, w, 14); g.restore();
    const fit = (txt, x, y, px, maxW, col, weight = 900, align = 'left') => { g.font = `${weight} ${px}px ${FONT}`; let tw = g.measureText(txt).width; if (tw > maxW) { px = Math.floor(px * maxW / tw); g.font = `${weight} ${px}px ${FONT}`; } g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(txt, x, y); };
    fit('SECURITY LICENCE', w / 2, 32, 34, w - 40, '#ffffff', 900, 'center');
    // (his photo: the cap, the glasses, the beard)
    g.fillStyle = '#c9d2de'; g.fillRect(24, 80, 132, 168);
    g.fillStyle = '#e2b48f'; g.beginPath(); g.ellipse(90, 160, 40, 50, 0, 0, 7); g.fill();
    g.fillStyle = '#5a3f2a'; g.beginPath(); g.ellipse(90, 190, 38, 26, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#141414'; g.beginPath(); g.ellipse(90, 118, 46, 20, 0, Math.PI, 0); g.fill(); g.fillRect(44, 116, 92, 10); g.fillRect(90, 120, 58, 8);
    g.strokeStyle = '#141414'; g.lineWidth = 4; for (const x of [72, 108]) { g.beginPath(); g.ellipse(x, 154, 14, 11, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(86, 154); g.lineTo(94, 154); g.stroke();
    g.fillStyle = '#2b2b2b'; g.fillRect(24, 232, 132, 16);
    fit('DOOR SUPERVISOR', 176, 100, 30, w - 196, '#1c3d8f');
    fit('OLIVER', 176, 146, 40, w - 196, '#111111');
    fit('LICENCE NO', 176, 190, 18, w - 196, '#555c66', 700); fit('1013 6767 4201 0711', 176, 214, 24, w - 196, '#111111', 700);
    fit('EXPIRES 08 DEC 2029', 176, 252, 20, w - 196, '#111111', 700);
    const hg = g.createLinearGradient(w - 104, 260, w - 34, 300); for (const [k, c] of [[0, '#ff6ad5'], [0.3, '#ffe066'], [0.6, '#5ef2c4'], [1, '#7aa7ff']]) hg.addColorStop(k, c);
    g.fillStyle = hg; K.rrect(g, w - 104, 262, 70, 40, 8); g.fill();
  }));
}
function cardModel() {
  const g = new THREE.Group();
  const card = new THREE.Mesh(K.geo('lic-card', () => { const s = new THREE.Shape(); const w = 0.0856, h = 0.054, r = 0.0035; s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const geo = new THREE.ShapeGeometry(s, 4), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return geo; }), lam(0xffffff, { map: licenceTex() }));
  g.add(card);
  const sleeve = new THREE.Mesh(rbox(0.094, 0.062, 0.003, 0.0012, 1), std(0xe8f0ff, { rough: 0.08, metal: 0, transparent: true, opacity: 0.22, depthWrite: false })); sleeve.position.z = 0.0008; sleeve.renderOrder = 2; g.add(sleeve);
  return K.shine(g);
}
function patchModel() {      // (an embroidered Lidl patch, its edge overlocked)
  const t = K.tex('lidlpatch', 192, 192, (g, w, h) => { g.fillStyle = '#1b1b1b'; K.rrect(g, 0, 0, w, h, 20); g.fill(); lidlLogo(g, w / 2, h / 2, w * 0.86); });
  const m = new THREE.Mesh(rbox(0.058, 0.058, 0.0028, 0.006, 1), lam(0x222222)); const f = new THREE.Mesh(plane(0.056, 0.056), lam(0xffffff, { map: t, transparent: true })); f.position.z = 0.0016; m.add(f); return m;
}

// ===================================================================== THE EMOTE
K.defineGrip('spkmic', 'wrap', { pt: [0.5, 0.42, 0.5], m1: ['+y', 'w'], m2: ['-z', '-n'], spread: [0, 0, 2, 4] });
const LINES = [[1.95, 'CODE RED. AISLE FOUR.'], [2.62, 'A MAN EATING CRISPS. OPEN. NOT PAID.'], [3.28, 'I\'M GOING IN. OVER.'], [3.86, '...HE\'S BIGGER THAN ME. OVER.']];
// a point in his own frame (1.68m-tall metres: +x his left, +z ahead, y up from his feet) in the world
const loc = (em, x, y, z, out) => { const r = em.c.rag, k = em.kH, s = Math.sin(r.yaw), c = Math.cos(r.yaw); return out.set(r.root.x + (x * c + z * s) * k, r.root.y + y * k, r.root.z + (-x * s + z * c) * k); };
// (a picture position on the front, d metres right of its middle as you look at it, as the garment's own s)
const frontS = (P, d) => (P.seam === 'back' ? d : d > 0 ? -P.Href + d : P.Href + d);
export function security(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = !!em.warm;
  // ---- the clothes and the kit (made once per body, in spare moments: emotes.js warmEmotes)
  const vest = em.prop('vest', () => K.garment(em, 'secvest', vestSpec(r)));
  const band = em.prop('band', () => K.garment(em, 'armband', bandSpec(r)));
  const radio = em.prop('radio', radioModel), mic = em.prop('spkmic', micModel), card = em.prop('card', cardModel), patch = em.prop('patch', patchModel);
  const lead = em.prop('lead', () => K.cord({ coil: 0.0055, turns: 22, r: 0.0019, color: 0x141414 }));
  const clipAt = em.prop('clipAt', () => new THREE.Object3D()), radAt = em.prop('radAt', () => new THREE.Object3D());
  const puff = K.puff(em, 'puff');
  const on = ramp(t, 0.05, 0.5) * (1 - ramp(t, 5.2, 5.5)), s = W.stood(em), ST = (q) => [q[0], q[1], q[2] * kH, q[3] * kH, ...q.slice(4)];
  // ---- the beats (how he moves made again 31 December 2026; what's said, when, and the kit as they were):
  //   0.05 on it goes: a shrug of one shoulder into it, then the other, his feet going out wide
  //   0.45 tugged straight, twice, with a dip of his knees
  //   0.98 a step in: two fingers to his eyes, and out at you
  //   1.4  a look down the shop, one way and the other, his weight going with it, a thumb in his belt
  //   1.65 the mic off its clip and up; side-on to call it in; then half round the other way, a finger jabbed at you down by his hip
  //   3.28 HE'S GOING IN: two big strides, chest out
  //   3.8  he's stopped dead, and his head goes up, and up: back he goes, a hand up, easy, mate
  //   4.5  the mic back on its clip, a tug at the hem, nothing to see here
  const shrug = bump(t, 0.03, 0.2, 0.36, 0.5), roll = Math.sin((t - 0.05) * 21) * shrug, tug = bump(t, 0.42, 0.56, 0.9, 1.04), yank = bump(t, 0.56, 0.64, 0.66, 0.76) + bump(t, 0.76, 0.83, 0.85, 0.96), watch = bump(t, 0.95, 1.1, 1.42, 1.58), jab = spring(t, 1.18, 20, 0.5) * (1 - ramp(t, 1.4, 1.56)), scan = bump(t, 1.34, 1.5, 1.86, 2.02);
  const reach = bump(t, 1.45, 1.64, 1.66, 1.8), up = ramp(t, 1.66, 1.96) * (1 - ramp(t, 4.52, 4.74)), back = bump(t, 4.54, 4.74, 4.8, 5.0), belt = bump(t, 1.44, 1.66, 2.36, 2.54), sly = bump(t, 2.5, 2.68, 3.12, 3.28), poke = bump(t, 2.66, 2.74, 2.78, 2.88) + bump(t, 2.9, 2.98, 3.02, 3.12), stride = bump(t, 3.22, 3.36, 3.72, 3.84), easy = bump(t, 3.84, 4.02, 4.56, 4.8);
  const bigger = bump(t, 3.72, 3.9, 4.62, 4.86), talk = LINES.some(([a, l]) => t > a && t < a + 0.15 + l.length * 0.026), jolt = spring(t, 3.78, 17, 0.5) * (1 - ramp(t, 4.0, 4.3)), word = (d) => Math.sin((t - d) * 13) * (talk ? 1 : 0) * ramp(t, 1.95, 2.1);
  const Hd = (d) => 0.55 * ramp(t - d, 1.94, 2.24) - 0.95 * ramp(t - d, 2.46, 2.8) + 0.4 * ramp(t - d, 3.16, 3.42), h = Hd(0.03), hc = Hd(0);
  const L = [[0.08, 0.26, 0.02, 0, 0, 0.07, 1.25], [1.42, 1.6, 0.03, 0.03, 0.15, 0.07, 1.15], [1.96, 2.14, 0.02, 0.02, 0.5, 0.06], [2.6, 2.78, 0, 0.03, -0.25, 0.06, 1.1], [3.5, 3.72, 0, 0.32, 0, 0.12, 1.1], [3.86, 4.02, 0.02, 0.1, 0, 0.09, 1.1], [4.26, 4.42, 0.02, -0.08, 0, 0.06, 1.15], [5.12, 5.3, 0, 0, 0, 0.05]].map(ST), R = [[0.28, 0.44, -0.02, 0, 0, 0.07, 1.25], [0.96, 1.14, 0, 0.14, 0, 0.07, 1.1], [1.64, 1.82, 0, 0.02, 0.05, 0.06, 1.15], [2.1, 2.28, 0, 0, 0.5, 0.06], [2.44, 2.62, 0, 0, -0.3, 0.06, 1.15], [3.26, 3.48, 0, 0.22, 0, 0.12, 1.1], [4.02, 4.2, 0, -0.04, 0, 0.09, 1.1], [4.42, 4.58, 0, -0.08, 0, 0.05, 1.15], [5.28, 5.46, 0, 0, 0, 0.05]].map(ST);
  const glance = Math.sin(Math.max(0, t - 1.38) * 9.2) * scan, wt = W.steps(_of, s, t, L, R, kH), w = Math.max(-1, Math.min(1, 0.85 * wt + 0.6 * roll + 0.7 * glance - 0.5 * watch + 0.7 * bump(t, 2.24, 2.36, 2.42, 2.54) - 0.7 * sly + 0.35 * word(0) - 0.3 * easy));
  W.over(_of, s, w, 1.05); _of.shift += kH * (0.05 * jab * watch - 0.05 * jolt - 0.03 * easy); _of.bob = kH * (0.012 - 0.045 * yank - 0.02 * tug - 0.03 * watch - 0.012 * Math.abs(roll) - 0.03 * stride * Math.abs(Math.sin((t - 3.26) * Math.PI / 0.23)) - 0.03 * jolt - 0.02 * easy - 0.01 * Math.abs(word(0.02)));
  W.pose(P.pelvis, h, 5 * tug + 4 * watch + 6 * stride - 4 * easy, 7 * roll + 9 * glance - 6 * watch, -6 * w);
  W.pose(P.chest, hc, 12 * tug + 7 * yank - 6 * shrug + 12 * watch * (1 - 0.3 * jab) + 5 * sly + 9 * stride - 12 * jolt - 8 * easy + 3 * word(0), 13 * roll + 13 * glance - 9 * watch + 8 * jab * watch + 7 * sly + 7 * Math.sin((t - 3.26) * Math.PI / 0.23) * stride, 8 * w + 9 * roll);
  const hq = Math.sin(Math.min(1, Math.max(0, (t - 3.84) / 0.5)) * Math.PI / 2) * bigger;      // (up, and up)
  W.pose(P.head, hc, 15 * tug - 5 * shrug + 8 * yank + 4 * watch + 7 * up * (1 - bigger) + 5 * word(0.05) - 7 * stride - 24 * hq, 12 * roll + 32 * glance + 6 * watch - 16 * sly * 0 - 5 * up * (1 - bigger) + 24 * bump(t, 2.5, 2.7, 3.1, 3.3), 4 * roll + 9 * bump(t, 2.0, 2.2, 2.4, 2.6) - 8 * sly + 5 * easy);
  const bob = W.plant(em, s, _of);
  // ---- arms at his sides; rolled back into it as it goes on; the right on his belt, jabbing at you, swinging as he strides, up flat at the big man
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const a = S === 'R', sw = Math.sin((t - 3.3) * Math.PI / 0.23) * sx; W.armOn(em, S, sx, hc, 6 + 4 * glance, 12, 18); W.armTo(em, S, sx, hc, [0.62 + 0.2 * sx * roll, -0.66, -0.36 - 0.25 * sx * roll], [0.45, -0.5, 0.55], shrug);
    if (a) { W.armTo(em, S, sx, hc, [0.74, -0.62, -0.28], [-0.62, -0.46, 0.46], belt); W.armTo(em, S, sx, hc, [0.5, -0.8, 0.12 + 0.2 * poke], [0.05, -0.12 + 0.1 * poke, 0.9], sly); W.armTo(em, S, sx, hc, [0.34, -0.85, 0.55 * sw], [0.1, -0.45 + 0.35 * sw, 0.5 + 0.4 * sw], stride); W.armTo(em, S, sx, hc, [0.46, -0.55, 0.62], [0.12, 0.62, 0.75], easy); }
    hang(em, S, sx, hc, a ? easy : 0); }
  const head = W.real(em, () => B.onHead(em, 0, 0, 0, new THREE.Vector3(), bob)), fwd = W.spin([0, 0, 1], r.yaw + hc), left = W.spin([1, 0, 0], r.yaw + hc), vf = new THREE.Vector3(...fwd), vl = new THREE.Vector3(...left);
  const mouth = W.real(em, () => B.onHead(em, 0, -0.06, 0.1, new THREE.Vector3(), bob));
  const V = vestPlan(r), O = _oh.hand; shape(O.L, REST, REST, 0); shape(O.R, REST, FLAT, easy); shape(O.R, O.R, POINT, sly);
  // the tug: both hands to the front of it at the hem, pulling it down, twice
  const hem = Math.max(tug, bump(t, 4.86, 5.0, 5.08, 5.22));
  if (hem > 0.01 && !warm) { const G = vest.userData.G.ready ? vest.userData.G : null;
    for (const [S, sx] of [['L', 1], ['R', -1]]) { const p = G ? G.near(_v.set(sx * 0.1 * kH, V.hem + 0.03 * kH, 0.6)).p : _v.set(sx * 0.1 * kH, V.hem + 0.03 * kH, 0.2 * kH), at = W.real(em, () => K.onPart(em, 'pelvis', p, bob, new THREE.Vector3())).addScaledVector(vf, 0.03 * kH); at.y += kH * (0.02 - 0.05 * yank);
      go(em, S, at, 0.035, hem, [0.9, 0.5], bob, hc); W.hand(_oh, S, [-sx * 0.3, -0.75, 0.3], [sx * 0.45, 0.25, 0.85], hem); shape(O[S], O[S], HOOK, hem); } }
  // "I'm watching you": two fingers to his eyes, then out at you
  if (watch > 0.01) { const eyes = W.real(em, () => B.onHead(em, -0.01, 0.03, 0.15, new THREE.Vector3(), bob)), you = head.clone().addScaledVector(vf, 0.6 * kH).addScaledVector(vl, -0.1 * kH).add(_v.set(0, -0.06 * kH, 0)), k = ramp(t, 1.18, 1.3);
    go(em, 'R', eyes.lerp(you, Math.min(1.06, k * (0.6 + 0.4 * jab))), 0.02, watch, [0.7, 0.4], bob, hc); const l = W.fore(em, 'R'); W.hand(_oh, 'R', [lerp(0.5, l.x, k), lerp(0.25, l.y, k), lerp(-0.85, l.z, k)], [lerp(-0.35, -0.2, k), lerp(0.85, 0.95, k), lerp(0.3, 0.1, k)], watch); shape(O.R, O.R, PEACE, watch * (1 - ramp(t, 1.5, 1.6))); }
  // ---- the kit on him: the mic's clip on his left brace, the radio on his left hip, the card in the armband, the patch
  if (!warm) {
    const G = vest.userData.G.ready ? vest.userData.G : (vest.userData.near(_v.set(0, 0, 0)), vest.userData.G), B = band.userData.G.ready ? band.userData.G : (band.userData.near(_v.set(0, 0, 0)), band.userData.G);
    // (each on the cloth where it's meant, the nearest bit of it if there's none just there, and where the cloth would be if there's none at all: a miss never stops him)
    if (!clipAt.userData.b) {
      const any = (g, f, x, y, z, nx) => f || (g.verts && (f = g.near(_v.set(x, y, z))) && f.n.lengthSq() > 0.1 ? f : { p: new THREE.Vector3(x, y, nx ? z : V.cz + 0.14 * kH), n: new THREE.Vector3(nx || 0, 0, nx ? 0 : 1) });
      const f = any(G, G.frame(frontS(G.P, 0.125 * kH), V.U2 + 0.12 * kH), 0.125 * kH, V.U2 + 0.12 * kH, 0.6), f2 = any(G, null, 0.45 * kH, (V.L1 + V.L2) / 2 + 0.035 * kH, 0.03 * kH, 1), f3 = any(G, G.frame(frontS(G.P, -0.062 * kH), V.U2 + 0.062 * kH), -0.062 * kH, V.U2 + 0.062 * kH, 0.6);
      // (the card on the outside of his arm, whichever way his arm hangs in his own model: straight down, or held out to the side)
      const U = r.defs.find(d => d.name === 'uArmL'), c = U.a.clone().lerp(U.b, 0.41), d = U.b.clone().sub(U.a).normalize(), o = new THREE.Vector3(-d.y, d.x, 0).normalize(), f4 = any(B, null, c.x + 0.3 * o.x, c.y + 0.3 * o.y, c.z + 0.03, 1); f4.p.addScaledVector(d, -_v2.copy(f4.p).sub(c).dot(d)); f4.n.addScaledVector(d, -f4.n.dot(d)).normalize();      // (in the middle of the band, flat along his arm)
      clipAt.userData.b = onSurface(f.p, f.n, 0.0125 + 0.0045); radAt.userData.b = onSurface(f2.p, f2.n, 0.0215); patch.userData.b = onSurface(f3.p, f3.n, 0.0016); card.userData.b = onSurface(f4.p, f4.n, 0.005, d.negate());
    }
    K.pin(em, clipAt, 'chest', clipAt.userData.b.p, clipAt.userData.b.q); K.pin(em, radAt, 'pelvis', radAt.userData.b.p, radAt.userData.b.q);
    K.pin(em, patch, 'chest', patch.userData.b.p, patch.userData.b.q); K.pin(em, card, 'uArmL', card.userData.b.p, card.userData.b.q);
    if (radio.parent !== radAt) { radAt.add(radio); radio.position.set(0, 0, 0); radio.quaternion.identity(); }
    K.offAtEnd(em, radio, mic);      // (on their clips when it ends: taken off them too, not left hanging on them)
  }
  // ---- the mic: his hand to its clip, off it and up to his mouth (its grille to his lips), talking; then back on
  const held = up > 0.02 && t < 4.64;
  if (!warm) {
    if (held) {
      if (mic.parent !== em.scene) em.scene.attach(mic); mic.userData.wasHeld = true;
      const at = mouth.clone().addScaledVector(vf, 0.06 * kH).addScaledVector(vl, 0.01 * kH).add(_v.set(0, -0.01 * kH, 0)), from = clipAt.getWorldPosition(new THREE.Vector3());
      go(em, 'L', from.lerp(at, up), 0.075, 1, [0.35, 1], bob, hc);
      K.hold(em, 'L', mic, 'spkmic', { aim: { at: mouth, axis: '+z' } });
    } else {
      if (mic.parent !== clipAt) { if (mic.parent === em.scene) K.letGo(em, 'L'); clipAt.attach(mic); mic.userData.t0 = mic.userData.wasHeld ? t : -9; mic.userData.wasHeld = false; mic.userData.p0 = mic.position.clone(); mic.userData.q0 = mic.quaternion.clone(); }
      { const k = ss((t - (mic.userData.t0 ?? -9)) / 0.22); mic.position.copy(mic.userData.p0 || _v.set(0, 0, 0)).multiplyScalar(1 - k); mic.quaternion.copy(mic.userData.q0 || _q.identity()).slerp(_q.identity(), k); }

      const rw = Math.max(reach, back); if (rw > 0.01) go(em, 'L', clipAt.getWorldPosition(new THREE.Vector3()).addScaledVector(vf, 0.015 * kH), 0.06, rw, [0.6, 0.85], bob, hc);
    }
  }
  K.wear(em, vest, on); K.wear(em, band, on);
  // (each piece of kit there once the hi-vis has come up past it, and gone as it goes)
  radio.visible = on > 0.3; patch.visible = on > 0.75; mic.visible = on > 0.8; lead.visible = on > 0.8; card.visible = on > 0.9;
  // the lead: from the radio's top up to the bottom of the mic, wherever it is
  K.late(em, () => { if (!lead.visible) return; radio.updateWorldMatrix(true, false); mic.updateWorldMatrix(true, false); lead.userData.set(radio.localToWorld(_v.copy(radio.userData.jack)), mic.localToWorld(_v2.copy(mic.userData.lead)), 0.035 * kH); });
  // a puff as it goes on, and as it comes off
  K.puffAt(puff, r.parts.chest.body.position, kH * 0.9, t < 1 ? (t - 0.02) / 0.5 : (t - 5.18) / 0.45);
  // ---- his face: deadly serious, eyes narrowed; talking into it; then his eyes go wide
  const jaw = talk ? 0.5 + 0.6 * Math.abs(Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0;
  K.face(em, { jaw: jaw + 0.2 * bigger, blink: 0.42 * (1 - bigger) * ramp(t, 0.4, 0.8), brow: -0.75 * (1 - bigger) + 1.3 * bigger });
  // ---- the words, over the radio (its squelch and beep)
  LINES.forEach(([at, l], i) => em.at(t, at, 's' + i, () => em.say(l, null, 'radio')));
  const mine = !held && Math.max(reach, back) < 0.3; if (!mine && !held) shape(O.L, O.L, HOOK, 1);
  return { hand: { L: held ? undefined : O.L, R: O.R }, along: { L: mine ? _oh.along.L : undefined, R: _oh.along.R }, back: { L: mine ? _oh.back.L : undefined, R: _oh.back.R }, bob };
}
// its place on the cloth: its back at p (normal n), upright, out by `depth`
function onSurface(p, n, depth, up = Y) { _v.copy(up).addScaledVector(n, -up.dot(n)).normalize(); _v2.crossVectors(_v, n).normalize(); _m.makeBasis(_v2, _v, n); return { p: p.clone().addScaledVector(n, depth), q: new THREE.Quaternion().setFromRotationMatrix(_m) }; }
// ===================================================================== MY HONEST REACTION, GOING LIVE, UNBOXING
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _qa = new THREE.Quaternion();
// (a point in his own frame, x to his left, y up from the floor under him, z ahead, in the world: metres for a 1.68m man)
const Lw = (em, x, y, z, out = new THREE.Vector3()) => { const r = em.c.rag; em.L(x, y, z, out); out.y += floorAt(r.root.x, r.root.z); return out; };
const fwdOf = (r, out = new THREE.Vector3()) => out.set(Math.sin(r.yaw), 0, Math.cos(r.yaw)), leftOf = (r, out = new THREE.Vector3()) => out.set(Math.cos(r.yaw), 0, -Math.sin(r.yaw));
// where a part's end ('a', 'b') or middle is this frame, from the pose so far (the hips lowered by bob)
function endAt(em, part, end, bob, out = new THREE.Vector3()) {
  const r = em.c.rag, P = r.parts[part]; if (em.warm || !P) return out.set(r.root.x, r.root.y, r.root.z);
  const f = K.fk(em, part, bob), d = P.def; return out.copy(end === 'a' ? d.a : end === 'b' ? d.b : d.center).sub(d.center).applyQuaternion(f.q).add(f.p);
}
// ...and after the body's moved (K.late): a point `back` metres in from the end of his forearm (its end is his fingertips:
// ~0.03 in is between his finger and thumb, ~0.075 his palm)
function tipNow(r, S, back, out) { const p = r.parts['lArm' + S], d = p.def, b = p.body; out.copy(d.b).sub(d.center); const L = out.length();
  return out.multiplyScalar((L - back) / L).applyQuaternion(_qa.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(_c.set(b.position.x, b.position.y, b.position.z)); }
// a squat with his feet kept where they stood: each thigh tipped forward a (radians from straight down) and out by o, the
// shin from the knee back to the ankle's own spot, the hips lowered just as far as that takes them (returned: the bob, m)
function squat(r, a, o) {
  let bob = 0;
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const U = r.parts['uLeg' + S].def, Lo = r.parts['lLeg' + S].def, L1 = U.a.distanceTo(U.b), L2 = Lo.a.distanceTo(Lo.b);
    const u = _a.set(sx * o * Math.sin(a), -Math.cos(a), Math.sin(a)).normalize(), an = _b.copy(Lo.b).sub(U.a);
    const dx = an.x - u.x * L1, dz = an.z - u.z * L1, dy = -Math.sqrt(Math.max(0.0004, L2 * L2 - dx * dx - dz * dz));
    r.aim('uLeg' + S, u.x, u.y, u.z); r.aim('lLeg' + S, dx, dy, dz);
    bob = Math.min(bob, an.y - (u.y * L1 + dy));
  }
  return bob;
}
// keyframes for a hand: where it starts, then each [from, to, where] it moves on to (where: a function, asked only once it's on its way)
function chain(t, keys, out) { out.copy(keys[0]()); for (let i = 1; i < keys.length; i++) { const [a, b, f] = keys[i]; if (t <= a) break; out.lerp(f(), ramp(t, a, b)); } return out; }
// parts made into one shape with a group a material (one draw each), once for everyone: make() gives [[geometry, material no.], ...]
function bake(key, make) {
  return K.geo(key, () => { const by = [];
    for (const [g0, i] of make()) { const g = g0.index ? g0.toNonIndexed() : g0; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); g.clearGroups(); (by[i] || (by[i] = [])).push(g); }
    const out = mergeGeometries(by.map(gs => mergeGeometries(gs, false)), true); out.computeBoundingSphere(); return out; });
}
// a slab with rounded corners (r) and eased edges (bv): w x h, d thick, centred
function slab(w, h, d, r, bv) {
  const s = new THREE.Shape(), x = w / 2 - bv, y = h / 2 - bv, q = Math.max(0.0004, r - bv);
  s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
  const dd = Math.max(0.0001, d - 2 * bv), g = new THREE.ExtrudeGeometry(s, { depth: dd, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelSegments: 2, curveSegments: 6 }); return g.translate(0, 0, -dd / 2);
}
const cyl = (r, d, n = 18) => new THREE.CylinderGeometry(r, r, d, n).rotateX(Math.PI / 2);
// a lump (screwed-up paper, a ball of tape): an icosahedron dented at random (the same dent wherever its corners meet: no cracks)
function lump(r, detail) { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 1271.1 + y * 3117.7 + z * 747.3) * 43758.5453, k = 0.76 + 0.44 * (h - Math.floor(h)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g; }
const rnd = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
const keepM = (m) => { m.userData.keep = true; return m; };

// ===================================================================== HOW HE MOVES (all four made again, 31 December 2026)
const _of = feet(), _oh = hands(), _ov = new THREE.Vector3(), _ow = new THREE.Vector3(), { lerp } = A;
// a point that goes with him: x to his left, y up from the floor, z ahead of his hips, when he's facing h and stood on o (metres for a 1.68m man)
const pt = (em, o, h, x, y, z, out = new THREE.Vector3()) => { const v = W.spin([x, 0, z], h), k = em.kH; em.L(v[0] + o.sway / k, 0, v[2] + o.shift / k, out); out.y = floorAt(em.c.rag.root.x, em.c.rag.root.z) + y * k + o.bob; return out; };
// common.js reach, worked out from where his hips will really be, and the arm turned with him
const go = (em, S, at, tip, k, hint, bob, h = 0) => { if (em.warm || k <= 0.001) return; const P = em.c.rag.pose, u = P['uArm' + S].clone(), l = P['lArm' + S].clone(); W.real(em, () => K.reach(em, S, at, tip, 1, hint, bob)); if (h) W.roll(em.c.rag, S, h); if (k < 1) { P['uArm' + S].copy(u.slerp(P['uArm' + S], k)); P['lArm' + S].copy(l.slerp(P['lArm' + S], k)); } };
// an arm's hand carried on from the forearm, the back of it out to the side and a bit forward (how a hand hangs), or its palm to the front as it goes up
const hang = (em, S, sx, h, open = 0) => { const l = W.fore(em, S), hi = Math.max(0, l.y), b = W.spin([sx * (1 - 0.8 * hi), 0.06, 0.16 - 1.1 * hi * open + 0.5 * hi * (1 - open)], h); W.hand(_oh, S, [l.x, l.y, l.z], b); };
const PEACE = { thumb: 0.95, index: 0, middle: 0, ring: 1, pinky: 1 }, FLAT = { thumb: 0.18, index: 0.06, middle: 0.06, ring: 0.08, pinky: 0.1 };

// ===================================================================== MY HONEST REACTION
// The meme: hands folded low in front of him, one over the other, head tipped forward, looking at you from under his cap.
//   0.0  he's heard it: back off it on his right foot, his hands half up
//   0.42 both feet stamped together and his hands come round and go over one another, the right on the left, just as the boom lands (0.5)
//   0.85 three slow nods, from the knees up: he's taking it in
//   1.9  "well...": a step out on to his left, both palms turned up, a look off to one side; over on to his right, a look to the other
//   2.85 feet together again, and his hands over one another the other way, left on right; a slow shake of the head, rocking
//   3.95 a step in at you, chin down, two more nods; back to how he stood
export function folded(em, k, bob = 0, top = -1) {      // (top -1: the right hand on top, 1: the left)
  if (em.warm || k <= 0) return; const r = em.c.rag, kH = em.kH, y = r.parts.uLegL.def.a.y + FOLD.y * kH, S = K.surface(r, 0, y, 0.05 * kH), p = W.real(em, () => K.onPart(em, 'pelvis', S.p, bob, _fo)), f = _ff.set(0, 0, 1).applyQuaternion(r.pose.pelvis).setY(0).normalize().applyAxisAngle(Y, r.yaw), l = _fl.set(f.z, 0, -f.x), a = 0.5 + 0.5 * top;      // (a: how far the left one's the one on top)
  // (his elbows out and a little forward: his forearms come round the front of his belly, never through his fleece, whichever's underneath)
  for (const [H, sx, on] of [['L', 1, a], ['R', -1, 1 - a]]) W.reachTo(em, H, _fh.copy(p).addScaledVector(l, sx * lerp(-0.03, -0.018, on) * kH).addScaledVector(f, lerp(FOLD.lz, FOLD.rz, on) * kH).setY(p.y + FOLD.up * on * kH), [0, -0.02, -0.09], [-sx * 0.86, -0.46, 0.1], [sx * 0.12, lerp(0.22, 0.34, on), 1], [sx * 0.95, -0.35, 0.6], k, bob);
}
const FOLD = { y: 0.0, lz: 0.095, rz: 0.134, up: 0.016 }, _fo = new THREE.Vector3(), _ff = new THREE.Vector3(), _fl = new THREE.Vector3(), _fh = new THREE.Vector3();
export function honest(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, s = W.stood(em), ST = (q) => [q[0], q[1], q[2] * kH, q[3] * kH, ...q.slice(4)];
  const back = bump(t, 0.0, 0.17, 0.3, 0.46), boom = spring(t, 0.43, 16, 0.5) * (1 - ramp(t, 0.7, 1.0)), f1 = ramp(t, 0.36, 0.58) * (1 - ramp(t, 1.84, 2.04)), f2 = ramp(t, 2.82, 3.08) * (1 - ramp(t, 4.86, 5.14)), well = bump(t, 1.86, 2.1, 2.68, 2.92), other = ramp(t, 2.3, 2.52) * (1 - ramp(t, 2.78, 2.94)), inn = bump(t, 3.9, 4.16, 4.72, 4.98);
  const NOD = [0.84, 1.18, 1.52, 4.14, 4.44], nod = (d) => { let v = 0; for (const a of NOD) { const u = (t - d - a) / 0.34; if (u > 0 && u < 1) v += Math.sin(Math.PI * u) ** 1.3; } return v; }, shake = (d) => Math.sin((t - d - 3.1) * Math.PI / 0.27) * bump(t, 3.06, 3.2, 3.76, 3.92), rock = Math.sin((t - 3.1) * Math.PI / 0.54) * bump(t, 3.02, 3.2, 3.74, 3.96);
  const L = [[0.5, 0.66, 0, 0, 0, 0.06, 0.42], [1.88, 2.08, 0.1, 0.03, 0.12, 0.07, 1.1], [2.8, 3.0, 0, 0, 0, 0.08, 0.5], [4.12, 4.28, 0, 0.12, 0, 0.05, 0.7], [4.94, 5.12, 0, 0, 0, 0.05]].map(ST), R = [[0.02, 0.2, -0.03, -0.12, -0.08, 0.06, 1.15], [0.3, 0.46, 0, 0, 0, 0.1, 0.42], [2.06, 2.24, -0.02, 0, -0.1, 0.05, 1.25], [2.96, 3.12, 0, 0, 0, 0.06, 0.5], [3.92, 4.1, 0, 0.14, 0, 0.07, 0.7], [4.76, 4.92, 0, 0, 0, 0.06]].map(ST);
  const wt = W.steps(_of, s, t, L, R, kH), w = Math.max(-1, Math.min(1, 0.85 * wt - 0.6 * back + 0.75 * well * (1 - 1.9 * other) + 0.95 * rock));
  W.over(_of, s, w, 1.1); _of.shift += kH * (-0.03 * back - 0.018 * nod(0) + 0.05 * inn); _of.bob = kH * (0.012 - 0.03 * back - 0.05 * boom - 0.052 * nod(0) - 0.02 * well - 0.016 * inn - 0.012 * Math.abs(rock));
  _of.R.th = Math.max(_of.R.th, 0.3 * Math.max(0, w) * well); _of.L.th = Math.max(_of.L.th, 0.3 * Math.max(0, -w) * well);
  W.pose(P.pelvis, 0, -4 * back + 5 * boom + 9 * nod(0) + 4 * inn, -9 * back + 8 * well * (1 - 2 * other) + 5 * rock, -5 * w);
  W.pose(P.chest, 0, -11 * back + 7 * boom + 11 * nod(0.04) - 5 * well + 13 * inn, -12 * back + 9 * well * (1 - 2 * other) - 9 * shake(0.07), 8 * w + 3 * boom);
  W.pose(P.head, 0, -9 * back + 15 * (f1 + f2) + 9 * boom + 15 * nod(0.08) - 6 * inn - 3 * well, 14 * back + 27 * well * (1 - 2 * other) + 21 * shake(0), -5 * w + 6 * well * (1 - 2 * other));
  const bob = W.plant(em, s, _of);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const mine = S === 'L' ? 1 - other : 0.35 + 0.65 * other, up = Math.max(back, 0);
    W.armOn(em, S, sx, 0, 6 - 8 * back, 10 + 3 * boom, 16); W.armTo(em, S, sx, 0, [0.42, -0.72, 0.42], [0.16, 0.66, 0.72], up); W.armTo(em, S, sx, 0, [0.4, -0.86, 0.1 + 0.12 * mine], [0.58, 0.06 + 0.3 * mine, 0.8], well); hang(em, S, sx, 0, up);
    if (well > 0) W.hand(_oh, S, [sx * 0.66, 0.12 + 0.2 * mine, 0.72], [sx * 0.12, -0.96, -0.1], well);      // (both palms turned up)
    const top = t < 2.5 ? -1 : 1, on = S === 'L' ? top > 0 : top < 0, k = Math.max(f1, f2);
    W.hand(_oh, S, [-sx * 0.86, -0.46, 0.1], [sx * 0.12, on ? 0.34 : 0.22, 1], k); shape(_oh.hand[S], REST, SPLAY, up); shape(_oh.hand[S], _oh.hand[S], SCOOP, well); shape(_oh.hand[S], _oh.hand[S], on ? { thumb: 0.22, index: 0.2, middle: 0.22, ring: 0.24, pinky: 0.27 } : { thumb: 0.3, index: 0.12, middle: 0.13, ring: 0.15, pinky: 0.17 }, k); }
  folded(em, Math.max(f1, f2), bob, t < 2.5 ? -1 : 1);
  K.face(em, { jaw: 0.35 * back + 0.02 + 0.12 * well, blink: 0.3 * (f1 + f2) * (1 - 0.9 * boom) + 0.7 * bump(t, 1.3, 1.38, 1.42, 1.52) + 0.7 * bump(t, 3.5, 3.58, 3.62, 3.72), brow: 0.7 * back - 0.25 * (f1 + f2) + 0.7 * well - 0.3 * inn });
  em.at(t, 0.5, 'a', () => em.say('MY HONEST REACTION'));
  return { hand: _oh.hand, along: _oh.along, back: _oh.back, bob };
}

// ===================================================================== GOING LIVE
// A phone at its real size (71.6 x 147.6 x 7.8mm): the titanium frame, glass both sides, the camera block (three lenses in
// their rings, the flash, the sensor), the buttons; baked into one shape for everyone. The screen on its +z: his live
const PH = { w: 0.0716, h: 0.1476, d: 0.0078, r: 0.0105 };
const phoneGeo = () => bake('ol-phone', () => {
  const z = PH.d / 2, P = [[slab(PH.w, PH.h, PH.d, PH.r, 0.0012), 0], [slab(PH.w - 0.0016, PH.h - 0.0016, 0.0006, PH.r - 0.0008, 0.0002).translate(0, 0, z + 0.0001), 1],
    [slab(PH.w - 0.0016, PH.h - 0.0016, 0.0006, PH.r - 0.0008, 0.0002).translate(0, 0, -z - 0.0001), 2], [slab(0.0305, 0.0305, 0.0018, 0.0075, 0.0005).translate(0.0165, 0.0515, -z - 0.0009), 2]];
  for (const [x, y] of [[0.0095, 0.0585], [0.0095, 0.0445], [0.0232, 0.0515]]) P.push([cyl(0.0058, 0.0016).translate(x, y, -z - 0.0022), 0], [cyl(0.0043, 0.0006).translate(x, y, -z - 0.0031), 3]);
  P.push([cyl(0.0019, 0.0006, 12).translate(0.0232, 0.0612, -z - 0.0021), 4], [cyl(0.0016, 0.0006, 10).translate(0.0232, 0.0419, -z - 0.0021), 3]);
  for (const [x, y, h] of [[-PH.w / 2 - 0.0003, 0.03, 0.019], [PH.w / 2 + 0.0003, 0.041, 0.011], [PH.w / 2 + 0.0003, 0.026, 0.011], [PH.w / 2 + 0.0003, 0.056, 0.006]]) P.push([new THREE.BoxGeometry(0.0012, h, 0.0028).translate(x, y, 0), 0]);
  return P; });
const phoneMats = () => [K.mat.phong(0x5b5e64, { shininess: 110, specular: 0xb4b4b4 }), K.mat.phong(0x060607, { shininess: 160, specular: 0xffffff }), K.mat.phong(0x2c2f35, { shininess: 60, specular: 0x4a4a4a }),
  K.mat.phong(0x090b12, { shininess: 200, specular: 0xffffff }), K.mat.lam(0xfff3cf, { emissive: 0x3a3012 })];
function heartPath(g, cx, cy, s) { g.beginPath(); g.moveTo(cx, cy + s * 0.38); g.bezierCurveTo(cx - s * 0.78, cy - s * 0.12, cx - s * 0.36, cy - s * 0.74, cx, cy - s * 0.28); g.bezierCurveTo(cx + s * 0.36, cy - s * 0.74, cx + s * 0.78, cy - s * 0.12, cx, cy + s * 0.38); g.closePath(); }
// his live on it: him (in silhouette, lit from his lamp), LIVE, how many are watching, the comments coming up, the hearts
const liveTex = () => K.tex('ol-live', 256, 528, (g, w, h) => {
  g.save(); K.rrect(g, 0, 0, w, h, 34); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#8a6f58'); bg.addColorStop(0.5, '#5a4637'); bg.addColorStop(1, '#241c16'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const lamp = g.createRadialGradient(w * 0.85, h * 0.2, 4, w * 0.85, h * 0.2, 120); lamp.addColorStop(0, 'rgba(255,226,170,0.75)'); lamp.addColorStop(1, 'rgba(255,226,170,0)'); g.fillStyle = lamp; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1d1714'; g.beginPath(); g.ellipse(w * 0.48, h * 0.36, 62, 80, 0, 0, Math.PI * 2); g.fill(); g.fillRect(w * 0.4, h * 0.45, w * 0.17, h * 0.1);
  g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.04, h * 0.6, w * 0.48, h * 0.57); g.quadraticCurveTo(w * 0.94, h * 0.6, w, h * 0.66); g.lineTo(w, h); g.fill();
  g.strokeStyle = 'rgba(255,214,160,0.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(w * 0.48, h * 0.36, 62, 80, 0, -1.2, 0.5); g.stroke();
  g.textBaseline = 'middle';
  g.fillStyle = '#ff1f4b'; K.rrect(g, 14, 18, 60, 28, 6); g.fill(); g.fillStyle = '#fff'; g.font = `900 17px ${FONT}`; g.fillText('LIVE', 22, 33);
  g.fillStyle = 'rgba(0,0,0,0.45)'; K.rrect(g, 80, 18, 88, 28, 6); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(96, 32, 9, 6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(96, 32, 3.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 16px Arial, sans-serif'; g.fillText('12.4K', 110, 33); g.font = 'bold 22px Arial, sans-serif'; g.fillText('×', w - 30, 31);
  g.fillStyle = 'rgba(0,0,0,0.38)'; K.rrect(g, 14, 54, 112, 30, 15); g.fill(); g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(29, 69, 11, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 14px Arial, sans-serif'; g.fillText('OLIVER', 46, 69);
  const C = [['dylan', 'W STREAM'], ['ronnie', 'is that a meal deal'], ['tommy', 'GOING VIRAL'], ['chloe', 'turn the flash off']];
  C.forEach(([u, m], i) => { const y = h - 186 + i * 36; g.font = 'bold 13px Arial, sans-serif'; const uw = g.measureText(u).width; g.font = '13px Arial, sans-serif'; const mw = g.measureText(m).width;
    g.fillStyle = 'rgba(0,0,0,0.4)'; K.rrect(g, 12, y - 14, 26 + uw + mw, 28, 13); g.fill(); g.font = 'bold 13px Arial, sans-serif'; g.fillStyle = '#ffd54a'; g.fillText(u, 20, y); g.font = '13px Arial, sans-serif'; g.fillStyle = '#fff'; g.fillText(m, 26 + uw, y); });
  g.fillStyle = 'rgba(255,255,255,0.22)'; K.rrect(g, 12, h - 44, 170, 32, 16); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '13px Arial, sans-serif'; g.fillText('Add comment...', 26, h - 28);
  g.fillStyle = '#ff2d55'; heartPath(g, w - 36, h - 30, 32); g.fill(); g.fillStyle = '#ff6fae'; heartPath(g, w - 46, h - 84, 18); g.fill(); g.fillStyle = '#b36bff'; heartPath(g, w - 30, h - 112, 14); g.fill();
  g.restore();
});
const heartTex = () => K.tex('ol-heart', 64, 64, (g, w) => { g.fillStyle = 'rgba(0,0,0,0.25)'; heartPath(g, w / 2, w / 2 + 6, 50); g.fill(); g.fillStyle = '#fff'; heartPath(g, w / 2, w / 2 + 4, 46); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(w * 0.35, w * 0.37, 6, 3.5, -0.7, 0, Math.PI * 2); g.fill(); });
const glowTex = () => K.tex('ol-glow', 64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,252,240,0.75)'); gr.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
let _hm = null, _gm = null;
const heartMats = () => _hm || (_hm = [0xff2d55, 0xff5fa2, 0xa86bff, 0xff9a3c].map(c => keepM(new THREE.SpriteMaterial({ map: heartTex(), color: c, depthWrite: false }))));
const glowMat = () => _gm || (_gm = keepM(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false })));
const scrMat = () => K.mat.basic(0xffffff, { map: liveTex(), transparent: true });
export function phoneModel() {
  const g = new THREE.Group(); g.name = 'phone'; g.add(new THREE.Mesh(phoneGeo(), phoneMats()));
  const scr = new THREE.Mesh(plane(PH.w - 0.0034, PH.h - 0.0034), scrMat()); scr.position.z = PH.d / 2 + 0.0005; scr.name = 'screen'; g.add(scr); g.userData.scr = scr;
  return g;
}
// the hearts: a stream of them off his phone from when he's live, and a burst as it goes viral
const HEART_T = [...Array.from({ length: 12 }, (_, i) => 0.75 + i * 0.19), ...Array.from({ length: 8 }, (_, i) => 3.0 + i * 0.035)];
function heartFlock() { const g = new THREE.Group(); g.name = 'hearts'; const M = heartMats(); HEART_T.forEach((_, i) => { const s = new THREE.Sprite(M[i % M.length]); s.visible = false; g.add(s); }); return g; }
function glowSprite() { const s = new THREE.Sprite(glowMat()); s.name = 'flash'; s.visible = false; return s; }
export function live(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, s = W.stood(em), ST = (q) => [q[0], q[1], q[2] * kH, q[3] * kH, ...q.slice(4)];
  const phone = em.prop('phone', phoneModel), glow = em.prop('glow', glowSprite), hearts = em.prop('hearts', heartFlock);
  // ---- the beats (made again 31 December 2026):
  //   0.0  a look down at his pocket, the phone out of it and up at arm's length, stepping back to get himself in
  //   0.5  LIVE: waving at them, bouncing on his knees
  //   1.0  round to his left with it, three little steps, to get what's behind him in; the first picture at 2.0: a hip out, the peace sign, chin up
  //   2.2  round the other way; the second at 3.0, leaning right over, and it goes viral: a knee up, his fist going
  //   3.55 bent right over the phone, thumbing down what they've said, rocking; 4.75 back in his pocket
  const up = ramp(t, 0.12, 0.5), look = ramp(t, 3.66, 3.96), away = ramp(t, 4.62, 4.96), viral = ramp(t, 3.02, 3.14) * (1 - look), pocket0 = bump(t, 0.0, 0.1, 0.16, 0.36) + bump(t, 4.56, 4.78, 4.86, 5.1);
  const wave = bump(t, 0.36, 0.52, 1.2, 1.42), pz1 = bump(t, 1.58, 1.8, 2.16, 2.36), pz2 = bump(t, 2.62, 2.82, 3.1, 3.24), peace = Math.min(1, pz1 + pz2), fist = bump(t, 3.1, 3.24, 3.62, 3.84), scroll = ramp(t, 3.9, 4.08) * (1 - ramp(t, 4.5, 4.68));
  const snap = bump(t, 1.94, 2.0, 2.06, 2.2) + bump(t, 2.94, 3.0, 3.06, 3.2), flash = (t > 1.99 && t < 2.08) || (t > 2.99 && t < 3.08), shown = t > 0.1 && t < 4.96, fwd = fwdOf(r), left = leftOf(r);
  const H = (d) => 0.34 * ramp(t - d, 0.98, 1.5) - 1.02 * ramp(t - d, 2.26, 2.76) + 0.68 * ramp(t - d, 3.52, 3.9), h = H(0.02), hc = H(0);      // (which way he's facing: his shoulders first, his hips after)
  const L = [[0.28, 0.46, 0.02, -0.07, 0, 0.06, 1.1], [0.98, 1.16, 0.02, -0.02, 0.2, 0.06], [1.34, 1.52, 0.04, 0, 0.42, 0.07], [2.4, 2.58, 0, 0, -0.3, 0.07], [2.68, 2.84, 0, 0, -0.56, 0.05, 1.15], [3.16, 3.44, 0, 0.02, -0.5, 0.2, 1.05], [3.68, 3.86, 0, 0, 0, 0.06]].map(ST), R = [[0.12, 0.3, -0.02, -0.07, 0, 0.06, 1.1], [1.16, 1.34, 0, -0.02, 0.3, 0.06], [1.5, 1.68, 0, 0, 0.3, 0.05, 1.2], [2.24, 2.42, 0, 0, 0, 0.07], [2.56, 2.72, 0, 0, -0.5, 0.06, 1.1], [3.44, 3.7, 0, 0.02, -0.2, 0.17, 1.05], [3.84, 4.02, 0, 0, 0, 0.05]].map(ST);
  const beat = (d) => Math.abs(Math.sin((t - d - 0.42) * Math.PI / 0.28)) * bump(t, 0.42, 0.56, 1.0, 1.16), sway = Math.sin((t - 3.9) * Math.PI / 0.42) * bump(t, 3.84, 4.02, 4.46, 4.66), pump = (d) => bump(t - d, 3.14, 3.26, 3.3, 3.42) + bump(t - d, 3.42, 3.54, 3.58, 3.7);
  const wt = W.steps(_of, s, t, L, R, kH), w = Math.max(-1, Math.min(1, 0.85 * wt - 0.5 * pocket0 + 0.9 * pz1 - 0.95 * pz2 + 0.7 * sway + 0.35 * Math.sin((t - 0.42) * Math.PI / 0.28) * bump(t, 0.42, 0.56, 1.0, 1.16)));
  W.over(_of, s, w, 1.1); _of.shift += kH * (-0.03 * snap + 0.02 * look); _of.bob = kH * (0.012 - 0.035 * pocket0 - 0.035 * beat(0) - 0.03 * peace + 0.028 * snap - 0.035 * look - 0.03 * (1 - pump(0)) * fist);
  _of.R.th = Math.max(_of.R.th, 0.42 * pz1); _of.L.th = Math.max(_of.L.th, 0.42 * pz2);
  W.pose(P.pelvis, h, 2 * look + 3 * beat(0) - 3 * peace, 7 * sway, -7 * w); W.pose(P.chest, hc, 9 * pocket0 - 6 * up * (1 - look) + 4 * beat(0.04) - 5 * snap - 6 * fist + 13 * look, -10 * pocket0 * up + 6 * wave * Math.sin(t * 11) * 0.7 - 7 * fist, 9 * w - 3 * pocket0 + 5 * pump(0.03));
  const H2 = W.look(em, _ov.copy(pt(em, _of, hc, -0.24, 1.68, 0.5)), hc), lk = up * (1 - look);
  W.pose(P.head, hc, 24 * pocket0 + Math.max(-14, H2.down * 0.7) * lk - 5 * snap + 24 * look * (1 - away) - 7 * fist, Math.max(-34, H2.yaw * 0.85) * lk - 12 * pocket0 - 4 * look, 9 * pz1 - 10 * pz2 + 7 * wave * Math.sin(t * 11 + 0.5) + 3 * sway);
  const bob = W.plant(em, s, _of), put = (S) => hang(em, S, S === 'L' ? 1 : -1, hc);
  // ---- the phone: out of his pocket, up at arm's length a little to his right, its screen on his face, out further for each picture; down to his chest to look at
  W.armOn(em, 'R', -1, hc, 6, 12, 18); put('R'); W.armOn(em, 'L', 1, hc, 4 - 10 * up * (1 - ramp(t, 0.5, 0.8)), 12 + 7 * up, 20 + 12 * look); put('L');
  const head = warm ? new THREE.Vector3() : W.real(em, () => B.onHead(em, 0, 0.0, 0.07, new THREE.Vector3(), bob));
  if (!warm) {
    const selfie = pt(em, _of, hc, -0.22 - 0.05 * pz2 + 0.012 * Math.sin(t * 1.7), 1.68 + 0.03 * snap + 0.02 * beat(0.05), 0.46 + 0.02 * snap), chest = pt(em, _of, hc, -0.05 + 0.02 * sway, 1.2, 0.3), pocket = pt(em, _of, hc, -0.2, 0.9, 0.06);
    go(em, 'R', pocket.clone().lerp(selfie, up).lerp(chest, look).lerp(pocket, away), 0.075, Math.min(1, ramp(t, 0, 0.12)) * (1 - ramp(t, 4.98, 5.18)), [0.6 - 0.3 * look, -0.8 + 1.8 * Math.max(look, 1 - up)], bob, hc);
    // ---- the other hand: waving at it, from the elbow, the hand after; the peace sign by his face for each; a fist going; then a finger down the screen
    const wv = Math.sin((t - 0.4) * Math.PI / 0.14), wv2 = Math.sin((t - 0.45) * Math.PI / 0.14);
    W.armTo(em, 'L', 1, hc, [0.78, -0.22 + 0.05 * wv, 0.5], [0.26 + 0.34 * wv, 0.92, 0.28], wave); hang(em, 'L', 1, hc, wave); if (wave > 0) { const l = W.fore(em, 'L'), a = W.spin([0.26 + 0.55 * wv2, 0.9, 0.2], hc); W.hand(_oh, 'L', [l.x * 0.4 + a[0] * 0.6, l.y * 0.4 + a[1] * 0.6, l.z * 0.4 + a[2] * 0.6], W.spin([0, 0.1, -1], hc), wave); }
    for (const [k, out] of [[pz1, 0], [pz2, 1]]) if (k > 0) { W.armTo(em, 'L', 1, hc, [0.84, -0.3 + 0.25 * out, 0.42], [-0.1 + 0.2 * out, 0.94, 0.3], k); W.hand(_oh, 'L', W.spin([0.16 + 0.12 * out, 0.97, 0.12], hc), W.spin([0.1, 0.15, -1], hc), k); }
    if (fist > 0) { const a = pump(0.02); W.armTo(em, 'L', 1, hc, [0.72, lerp(-0.55, 0.3, a), 0.45], [lerp(0.1, -0.05, a), lerp(0.35, 1, a), lerp(0.85, 0.2, a)], fist); const l = W.fore(em, 'L'); W.hand(_oh, 'L', [l.x, l.y, l.z], W.spin([0.75, 0.1, 0.5], hc), fist); }
    if (scroll > 0.01) { phone.updateWorldMatrix(true, false); const f = ((t - 3.9) / 0.3) % 1, at = phone.localToWorld(_a.set(0.004, -0.035 + 0.06 * ss(Math.min(1, f / 0.55)) * (1 - ss((f - 0.6) / 0.4)), PH.d / 2 + 0.012 + 0.014 * bump(f, 0.55, 0.65, 0.85, 1))); go(em, 'L', at, 0.0, scroll, [0.7, 0.6], bob, hc); const l = W.fore(em, 'L'); W.hand(_oh, 'L', [l.x, l.y, l.z], W.spin([0.55, 0.75, 0.2], hc), scroll); }
  }
  const O = _oh.hand; shape(O.L, REST, SPLAY, wave); shape(O.L, O.L, PEACE, peace); shape(O.L, O.L, FIST, fist); shape(O.L, O.L, POINT, scroll);
  let held = false;
  phone.visible = shown;
  if (!warm) {
    if (shown) held = K.hold(em, 'R', phone, 'phoneb', { key: 'phoneb#live', aim: { at: head, axis: '+z' } });
    else if (phone.userData.held) K.letGo(em, 'R');
    phone.userData.held = shown;
    if (phone.userData.scr) phone.userData.scr.material = flash ? K.mat.basic(0xffffff) : scrMat();
    // after the body's moved: the flash's glow in front of the screen; the hearts off the top of the phone, up and away
    K.late(em, () => {
      phone.updateWorldMatrix(true, false);
      const top = phone.localToWorld(_b.set(0, PH.h * 0.45, PH.d / 2 + 0.01));
      glow.visible = flash && shown; if (glow.visible) { glow.position.copy(phone.localToWorld(_a.set(0, 0, PH.d / 2 + 0.035))); glow.scale.setScalar(0.3 * kH); }
      const H = hearts.userData; if (!H.o) H.o = [];
      hearts.children.forEach((s, i) => { const a = (t - HEART_T[i]) / 1.4;
        if (a < 0 || a > 1 || (!H.o[i] && !shown)) { s.visible = false; if (a < 0) H.o[i] = null; return; }
        if (!H.o[i]) H.o[i] = top.clone();
        const o = H.o[i], side = (rnd(i) - 0.5) * 0.24 * kH * a + Math.sin(a * 7 + i * 1.3) * 0.03 * kH * a;
        s.visible = true; s.position.set(o.x + left.x * side, o.y + 0.45 * kH * (1 - (1 - a) * (1 - a)), o.z + left.z * side);
        s.scale.setScalar(0.065 * kH * (0.8 + 0.4 * rnd(i + 7)) * Math.min(1, a * 8) * (1 - ss((a - 0.7) / 0.3)));
      });
    });
  }
  // ---- his face: talking to them, eyebrows up; the pout for the pictures; going viral; reading the comments
  const talk = (t > 0.5 && t < 1.5) || (t > 3.05 && t < 3.6); void fwd;
  K.face(em, { jaw: talk ? 0.3 + 0.45 * Math.abs(Math.sin(t * 14)) : 0.06, blink: 0.08 + 0.3 * Math.min(1, peace) + 0.15 * look, brow: 0.5 + 0.5 * viral - 0.3 * look, smile: 0.3 * wave + 0.5 * fist });
  em.at(t, 0.5, 'a', () => em.say('\uE056 LIVE')); em.at(t, 2.0, 'b', () => em.say('\uE06F', null, 'shutter')); em.at(t, 3.0, 'c', () => em.say('\uE06F GONE VIRAL', null, 'shutter'));
  return { hand: { L: O.L, R: !shown ? O.R : held ? undefined : 'grip' }, along: shown ? { L: _oh.along.L } : _oh.along, back: shown ? { L: _oh.back.L } : _oh.back, bob };
}

// ===================================================================== UNBOXING
// The unboxing video: his phone on a tripod in its ring light, filming him. The parcel (kraft card with its print, the
// shipping label, the tape along its top, four flaps, screwed-up paper packed inside) drops in front of him; he squats to
// it, rips the tape off and screws it up, opens it up, lifts out what's in it and stands holding it up high with the fake
// shock face... it's a spatula. Deadpan; tosses it back in the box
const BX = { L: 0.38, H: 0.36, D: 0.3, t: 0.005 }, FW = BX.D / 2 - 0.004, TOP = BX.H + BX.t + 0.0008;      // (FW: the end flaps' depth; TOP: the tape)
const SP_AT = new THREE.Vector3(0.1, 0.29, 0.02);      // (the spatula lying on the paper in it, along the box, its handle to his right)
const kraft = () => K.tex('ol-kraft', 128, 128, (g, w, h) => { g.fillStyle = '#b88c58'; g.fillRect(0, 0, w, h); let s = 3; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? `rgba(90,60,25,${0.05 + 0.07 * R()})` : `rgba(235,200,150,${0.04 + 0.06 * R()})`; g.fillRect(R() * w, R() * h, 1 + R() * 4, 1); }
  g.fillStyle = 'rgba(80,55,25,0.06)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h); }, { repeat: true });
const stampTex = () => K.tex('ol-stamp', 256, 160, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = 'rgba(196,30,36,0.9)'; g.lineWidth = 5; K.rrect(g, 6, 6, w - 12, h - 12, 8); g.stroke();
  g.font = `900 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FRAGILE', w / 2 + 22, 50);
  g.lineWidth = 4; g.beginPath(); g.moveTo(26, 22); g.quadraticCurveTo(26, 60, 42, 62); g.quadraticCurveTo(58, 60, 58, 22); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(42, 62); g.lineTo(42, 84); g.moveTo(31, 86); g.lineTo(53, 86); g.stroke();
  g.font = 'bold 19px Arial, sans-serif'; g.fillText('HANDLE WITH CARE', w / 2, 100); g.font = 'bold 17px Arial, sans-serif'; g.fillText('↑↑  THIS WAY UP  ↑↑', w / 2, 128); });
const labelTex = () => K.tex('ol-label', 256, 170, (g, w, h) => { g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(0, 0, w, 30); g.fillStyle = '#f7f5ef'; g.font = `900 20px ${FONT}`; g.textBaseline = 'middle'; g.fillText('PRIORITY  24H', 12, 16);
  g.fillStyle = '#111'; g.font = 'bold 15px Arial, sans-serif'; g.fillText('DELIVER TO: OLIVER', 12, 46); g.font = '13px Arial, sans-serif'; g.fillText('THE SQUAD, UK', 12, 64); g.fillText('1 PARCEL  0.3KG', 150, 64);
  for (let x = 12, i = 0; x < w - 14; i++) { const bw = 1 + (i * 7 % 4); g.fillRect(x, 78, bw, 58); x += bw + 1 + (i * 3 % 3); }
  g.font = 'bold 13px Arial, sans-serif'; g.fillText('TRK 4417 0982 3316 GB', 12, 152); });
const boxGeo = () => bake('ol-box', () => { const { L, H, D, t } = BX, P = [], b = (w, h, d, x, y, z) => P.push([new THREE.BoxGeometry(w, h, d).translate(x, y, z), 0]);
  b(L, t, D, 0, t / 2, 0); b(L, H, t, 0, H / 2, D / 2 - t / 2); b(L, H, t, 0, H / 2, -D / 2 + t / 2); b(t, H, D - 2 * t, L / 2 - t / 2, H / 2, 0); b(t, H, D - 2 * t, -L / 2 + t / 2, H / 2, 0);
  // (inside: screwed-up brown paper packed round it)
  for (const [x, y, z] of [[-0.09, 0.2, -0.06], [0.09, 0.2, -0.065], [-0.08, 0.2, 0.065], [0.09, 0.19, 0.06], [0, 0.13, 0]]) P.push([lump(0.066, 1).scale(1.15, 0.85, 1.05).translate(x, y, z), 1]);
  return P; });
function parcel() {
  const g = new THREE.Group(); g.name = 'parcel'; const card = K.mat.lam(0xffffff, { map: kraft() }), { L, H, D, t } = BX;
  g.add(new THREE.Mesh(boxGeo(), [card, K.mat.lam(0xe9d3a8, { map: kraft() })]));
  const st = new THREE.Mesh(plane(0.25, 0.156), K.mat.lam(0xffffff, { map: stampTex(), transparent: true })); st.position.set(0, H * 0.5, -D / 2 - 0.0006); st.rotation.y = Math.PI; g.add(st);
  const flap = (w, d, px, pz, y, mx, mz) => { const p = new THREE.Group(); p.position.set(px, y, pz); const m = new THREE.Mesh(K.geo(`ol-flap|${w}|${d}`, () => new THREE.BoxGeometry(w, t, d)), card); m.position.set(mx, 0, mz); p.add(m); g.add(p); return p; };
  const fF = flap(L, D / 2, 0, D / 2, H + t / 2, 0, -D / 4), fB = flap(L, D / 2, 0, -D / 2, H + t / 2, 0, D / 4), fR = flap(FW, D - 0.004, L / 2, 0, H - t / 2, -FW / 2, 0), fLe = flap(FW, D - 0.004, -L / 2, 0, H - t / 2, FW / 2, 0);
  const lab = new THREE.Mesh(plane(0.15, 0.1), K.mat.lam(0xffffff, { map: labelTex() })); lab.rotation.x = -Math.PI / 2; lab.position.set(0.07, t / 2 + 0.0005, D / 4 - 0.005); fB.add(lab);
  // the tape: the part still stuck down, the part peeled up to his fingers, then screwed up in a ball
  const tm = K.mat.phong(0xb98d4e, { shininess: 80, specular: 0x5a4a30, transparent: true, opacity: 0.9 }), strip = K.geo('ol-tape', () => new THREE.BoxGeometry(1, 0.0008, 0.048).translate(0.5, 0, 0));
  const stuck = new THREE.Mesh(strip, tm), peeled = new THREE.Mesh(strip, tm), ball = new THREE.Mesh(K.geo('ol-tapeball', () => lump(0.021, 0)), tm);
  stuck.position.set(-L / 2, TOP, 0); stuck.scale.x = L; peeled.visible = ball.visible = false; g.add(stuck, peeled, ball);
  Object.assign(g.userData, { flaps: [fF, fB, fR, fLe], stuck, peeled, ball });
  return g;
}
// a black nylon kitchen spatula (32cm): the handle (oval, its hanging hole), the steel collar, the slotted blade, along +z
const spatGeo = () => bake('ol-spat', () => {
  const hd = new THREE.CylinderGeometry(0.0085, 0.0105, 0.2, 14); hd.scale(1.25, 1, 0.78); hd.rotateX(Math.PI / 2); hd.translate(0, 0, 0.055);
  const s = new THREE.Shape(); s.moveTo(-0.011, 0); s.lineTo(0.011, 0); s.lineTo(0.043, 0.072); s.quadraticCurveTo(0.046, 0.098, 0.034, 0.1); s.lineTo(-0.034, 0.1); s.quadraticCurveTo(-0.046, 0.098, -0.043, 0.072); s.closePath();
  for (const x of [-0.017, 0, 0.017]) { const h = new THREE.Path(); h.moveTo(x - 0.0032, 0.03); h.lineTo(x - 0.0032, 0.084); h.lineTo(x + 0.0032, 0.084); h.lineTo(x + 0.0032, 0.03); h.closePath(); s.holes.push(h); }
  const bl = new THREE.ExtrudeGeometry(s, { depth: 0.0028, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, 0.0014, 0).rotateX(-0.12).translate(0, 0, 0.168);
  return [[hd, 0], [bl, 0], [new THREE.CylinderGeometry(0.0072, 0.0086, 0.024, 14).rotateX(Math.PI / 2).translate(0, 0, 0.162), 1],
    [new THREE.CircleGeometry(0.0036, 14).rotateX(-Math.PI / 2).translate(0, 0.0084, -0.028), 2], [new THREE.CircleGeometry(0.0036, 14).rotateX(Math.PI / 2).translate(0, -0.0084, -0.028), 2]]; });
export function spatulaModel() { const g = new THREE.Group(); g.name = 'spatula';
  g.add(new THREE.Mesh(spatGeo(), [K.mat.phong(0x1d1d20, { shininess: 45, specular: 0x3a3a3a }), K.mat.phong(0xbfc3ca, { shininess: 120, specular: 0xffffff }), K.mat.basic(0x060606)])); return g; }
// a tripod (three legs, the centre column), a ring light on it and his phone in its clamp in the middle, filming
const tripodGeo = () => bake('ol-tripod', () => { const P = [], Yv = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3, foot = new THREE.Vector3(Math.cos(a) * 0.27, 0.012, Math.sin(a) * 0.27), hd = new THREE.Vector3(0, 0.8, 0), d = foot.clone().sub(hd), len = d.length();
    const g = new THREE.CylinderGeometry(0.0075, 0.0055, len, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, d.normalize())); g.translate((foot.x + hd.x) / 2, (foot.y + hd.y) / 2, (foot.z + hd.z) / 2); P.push([g, 0]);
    P.push([new THREE.CylinderGeometry(0.011, 0.011, 0.016, 10).translate(foot.x, 0.008, foot.z), 0]); }
  P.push([new THREE.CylinderGeometry(0.014, 0.012, 0.05, 10).translate(0, 0.8, 0), 0], [new THREE.CylinderGeometry(0.009, 0.009, 0.2, 10).translate(0, 0.92, 0), 0], [new THREE.BoxGeometry(0.05, 0.035, 0.05).translate(0, 1.0, 0), 0]);
  P.push([new THREE.TorusGeometry(0.13, 0.017, 8, 48).translate(0, 1.13, -0.009), 0], [new THREE.TorusGeometry(0.13, 0.013, 10, 48).translate(0, 1.13, 0), 1]);
  P.push([new THREE.BoxGeometry(0.24, 0.012, 0.01).translate(0, 1.13, -0.012), 0], [new THREE.BoxGeometry(0.012, 0.034, 0.018).translate(PH.w / 2 + 0.006, 1.13, -0.002), 0], [new THREE.BoxGeometry(0.012, 0.034, 0.018).translate(-PH.w / 2 - 0.006, 1.13, -0.002), 0]);
  return P; });
function tripod() { const g = new THREE.Group(); g.name = 'tripod'; g.add(new THREE.Mesh(tripodGeo(), [K.mat.phong(0x1c1d20, { shininess: 40, specular: 0x333333 }), K.mat.basic(0xfff4e0)]));
  const ph = phoneModel(); ph.position.set(0, 1.13, PH.d / 2 + 0.001); g.add(ph); return g; }
// where it all goes, worked out once a go from where he stood (rounded: the same on every screen): the box in front of him (a
// wall right there: closer in), the camera off to his front left, out of the way of anyone watching from in front (or wherever
// else there's room: none, no camera)
function unboxPlan(em) {
  const s0 = em._olBox; if (s0 && s0.marks === em.marks) return s0;
  const r = em.c.rag, k = em.kH, x = Math.round(r.root.x * 4) / 4, z = Math.round(r.root.z * 4) / 4, yaw = Math.round(r.yaw / (Math.PI / 24)) * (Math.PI / 24), s = Math.sin(yaw), c = Math.cos(yaw), fy = floorAt(r.root.x, r.root.z);
  const room = em.warm || !em.scene || !em.scene.isScene ? null : em.c.room;
  const free = (d, side, hl, hw, h) => { if (!room) return true; const px = x + s * d + c * side, pz = z + c * d - s * side; return !anyHit(room, px, pz, yaw, hl, hw, fy + 0.04, fy + h) && Math.abs(floorAt(px, pz) - fy) < 0.12; };
  let bd = 0.36; for (const d of [0.44, 0.4]) if (free(d * k, 0, BX.D / 2 + 0.02, BX.L / 2 + 0.02, BX.H + 0.1)) { bd = d; break; }
  let cd = 0, cx = 0; for (const [d, sd] of [[0.8, 0.62], [0.65, 0.75], [1.0, 0.45], [0.8, -0.62], [1.0, -0.45]]) if (free(d * k, sd * k, 0.3, 0.3, 1.3)) { cd = d; cx = sd; break; }
  return (em._olBox = { marks: em.marks, bd, cd, cx });
}
// a flap's free edge (the middle of it), the box's own frame: f 0..3 (towards him, away, his right, his left), opened a
const flapEdge = (f, a, out) => (f === 0 ? out.set(0, BX.H + BX.t / 2 + (BX.D / 2) * Math.sin(a), BX.D / 2 - (BX.D / 2) * Math.cos(a)) : f === 1 ? out.set(0, BX.H + BX.t / 2 + (BX.D / 2) * Math.sin(a), -BX.D / 2 + (BX.D / 2) * Math.cos(a))
  : f === 2 ? out.set(BX.L / 2 - FW * Math.cos(a), BX.H - BX.t / 2 + FW * Math.sin(a), 0) : out.set(-BX.L / 2 + FW * Math.cos(a), BX.H - BX.t / 2 + FW * Math.sin(a), 0));
// the tape's end in his fingers, peeled p of the way (the box's frame): pulled up and back over it, to his right
const tapeEnd = (p, out) => out.set(BX.L / 2 - BX.L * p + BX.L * p * Math.cos(1.2), TOP + BX.L * p * Math.sin(1.2), 0.03 * p);
export function unbox(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm;
  const box = em.prop('box', parcel), spat = em.prop('spatula', spatulaModel), cam = em.prop('tripod', tripod), puffB = K.puff(em, 'puff'), puffC = K.puff(em, 'puff2', 8);
  const pl = unboxPlan(em), U = box.userData;
  // ---- the beats
  const fall = Math.min(1, Math.max(0, (t - 0.04) / 0.36)), land = bump(t, 0.4, 0.43, 0.47, 0.62), gone = ramp(t, 5.06, 5.2);
  const down = ramp(t, 0.5, 1.0) * (1 - ramp(t, 2.32, 2.85)), peel = ramp(t, 1.05, 1.4), crumple = ramp(t, 1.4, 1.55);
  const open1 = ramp(t, 1.78, 2.02), open2 = ramp(t, 2.0, 2.18), shock = bump(t, 2.7, 2.84, 3.4, 3.62), dead = ramp(t, 3.45, 3.85);
  const toCam = pl.cd > 0 ? Math.atan2(pl.cx, pl.cd) : 0.6, camLook = bump(t, 0.25, 0.4, 0.8, 0.95) + bump(t, 3.65, 3.85, 4.35, 4.55);
  // ---- the box: dropped in from above, landing with a thud (dust, a squash); the camera on its tripod; both gone in a puff at the end
  const bp = Lw(em, 0, 0, pl.bd); bp.y = floorAt(bp.x, bp.z); const drop = 2.3 * kH * (1 - fall * fall);
  box.position.set(bp.x, bp.y + drop, bp.z); box.rotation.set(0, r.yaw + Math.PI + 0.35 * (1 - fall), 0); box.visible = t > 0.04 && gone < 0.999;
  box.scale.set((1 + 0.05 * land) * (1 - gone), (1 - 0.08 * land) * (1 - gone), (1 + 0.05 * land) * (1 - gone)); box.updateMatrixWorld(true);
  const BL = (v) => box.localToWorld(v);
  cam.visible = pl.cd > 0 && t > 0.1 && gone < 0.999;
  const cp = pl.cd > 0 ? Lw(em, pl.cx, 0, pl.cd) : bp.clone(); cp.y = floorAt(cp.x, cp.z);
  if (pl.cd > 0) { cam.position.copy(cp); cam.rotation.set(0, Math.atan2(r.root.x - cp.x, r.root.z - cp.z), 0); cam.scale.setScalar(Math.max(1e-3, ramp(t, 0.1, 0.24) * (1 - gone))); }
  K.puffAt(puffB, _a.set(bp.x, bp.y + (t < 2 ? 0.04 : 0.2), bp.z), (t < 2 ? 0.6 : 0.9) * kH, t < 2 ? (t - 0.39) / 0.45 : (t - 5.0) / 0.45);
  K.puffAt(puffC, _b.set(cp.x, cp.y + 0.9 * kH, cp.z), 1.1 * kH, pl.cd > 0 ? (t < 2 ? (t - 0.08) / 0.45 : (t - 5.0) / 0.45) : -1);
  // its flaps: the long ones on top open out first, then the end ones under them
  const F = U.flaps; if (F) { F[0].rotation.x = 2.45 * open1; F[1].rotation.x = -2.45 * open1; F[2].rotation.z = -2.25 * open2; F[3].rotation.z = 2.25 * open2; }
  // ---- him (how he moves made again 31 December 2026; the parcel, the tape, what's said and when as they were):
  //   0.1  a jump back as it drops in front of him; HEY GUYS: round to the camera, waving, bouncing
  //   0.55 feet out wide either side of it and down he goes, in to it, his right heel up
  //   1.05 RIIIP: the tape hauled up and back with all of him; screwed up, slung off to his side
  //   1.75 the flaps flung open, two and two; right in with his head and his arm
  //   2.3  up with it, on his toes, high as he can; back off it two steps, a hand to his cheek, from it to the camera
  //   3.5  it's a spatula: everything drops, his shoulders, his knees, his face; 4.05 lobbed back in the box
  //   4.2  like and subscribe: a step round to the camera, pointing, twice; 5.05 all gone
  const s = W.stood(em), ST = (q) => [q[0], q[1], q[2] * kH, q[3] * kH, ...q.slice(4)], tc = Math.max(-0.7, Math.min(0.7, toCam)), face = (d) => 0.55 * tc * (bump(t - d, 0.26, 0.44, 0.62, 0.84) + 0.8 * bump(t - d, 3.05, 3.2, 3.36, 3.52) + bump(t - d, 4.16, 4.4, 4.92, 5.14)), h = face(0.03), hc = face(0);
  const L = [[0.1, 0.27, 0.01, -0.09, 0, 0.1], [0.6, 0.78, 0.03, 0.02, 0.15, 0.07, 1.4], [2.42, 2.58, 0, -0.02, 0, 0.06, 1.15], [3.04, 3.2, 0.01, -0.14, 0.12, 0.07, 1.15], [3.54, 3.72, 0, -0.04, 0, 0.05, 1.05], [4.22, 4.42, 0.05 * Math.sign(tc), 0.0, 0.5 * tc, 0.07, 1.1], [5.04, 5.2, 0, 0, 0, 0.05]].map(ST), R = [[0.14, 0.31, -0.01, -0.1, 0, 0.09], [0.48, 0.64, -0.03, 0, -0.1, 0.07, 1.4], [2.56, 2.72, 0, -0.03, 0, 0.06, 1.15], [2.86, 3.02, -0.01, -0.2, 0, 0.08, 1.15], [3.7, 3.88, 0, -0.02, 0.05, 0.05, 1.05], [4.4, 4.58, 0, 0, 0.45 * tc, 0.06, 1.1], [5.18, 5.34, 0, 0, 0, 0.05]].map(ST);
  const wv = (d) => Math.sin((t - d - 0.3) * Math.PI / 0.13), hey = bump(t, 0.3, 0.42, 0.6, 0.76), rip = bump(t, 1.03, 1.3, 1.36, 1.52), dig0 = bump(t, 0.86, 0.98, 1.02, 1.12), sling = bump(t, 1.5, 1.6, 1.68, 1.84), fl1 = bump(t, 1.74, 1.9, 1.94, 2.06), fl2 = bump(t, 1.98, 2.1, 2.12, 2.22), dive = bump(t, 2.08, 2.26, 2.3, 2.46), tip = spring(t, 2.44, 11, 0.62) * (1 - ramp(t, 2.84, 2.98)), slump = spring(t, 3.46, 12, 0.55) * (1 - ramp(t, 4.1, 4.3)), lob = bump(t, 3.92, 4.04, 4.06, 4.22), dot = bump(t, 4.36, 4.46, 4.5, 4.62) + bump(t, 4.64, 4.74, 4.78, 4.9), pt2 = bump(t, 4.2, 4.38, 4.88, 5.08), shiver = Math.sin(t * 46) * shock;
  const wt = W.steps(_of, s, t, L, R, kH), w = Math.max(-1, Math.min(1, 0.85 * wt * (1 - 0.5 * down) + 0.35 * wv(0) * hey - 0.45 * rip * down - 0.5 * sling + 0.4 * fl1 + 0.55 * slump + 0.5 * pt2 * Math.sign(tc)));
  W.over(_of, s, w, 1); _of.shift += kH * (-0.1 * down + 0.05 * (dig0 + dive) - 0.05 * rip + 0.03 * lob); _of.bob = kH * (0.012 - 0.05 * bump(t, 0.28, 0.36, 0.4, 0.52) - 0.02 * hey * Math.abs(wv(0)) - 0.4 * down + 0.07 * rip - 0.03 * (dig0 + dive) + 0.03 * fl1 + 0.055 * tip - 0.04 * shock - 0.05 * slump - 0.035 * lob - 0.035 * dot);
  _of.R.th = Math.max(_of.R.th, 0.62 * down, 0.55 * tip); _of.L.th = Math.max(_of.L.th, 0.1 * down, 0.55 * tip);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const a = sx * lerp(0.05, 0.62, down); (_of[S].knee = S === 'L' ? _kl : _kr).set(Math.sin(a), 0, Math.cos(a)); }
  W.pose(P.pelvis, h, 15 * down + 6 * (dig0 + dive) - 8 * rip - 3 * tip + 3 * slump, -10 * rip - 8 * sling + 6 * fl1 - 6 * shock, -5 * w);
  W.pose(P.chest, hc, 22 * down + 12 * dig0 + 15 * dive - 30 * rip - 12 * fl1 - 7 * tip - 11 * shock + 13 * slump + 9 * lob - 4 * hey + 5 * dot, -24 * rip - 20 * sling + 8 * fl1 - 11 * fl2 - 12 * tip - 7 * shock + 1.2 * shiver - 10 * lob + 4 * wv(0.03) * hey, 7 * w - 6 * tip + 6 * slump);
  const inBox = down * (1 - rip) * (1 - sling), toSpat = bump(t, 2.44, 2.66, 3.02, 3.18), toCamH = (bump(t, 0.28, 0.42, 0.62, 0.8) + bump(t, 3.04, 3.18, 3.4, 3.54) + bump(t, 3.72, 3.9, 3.98, 4.06) + bump(t, 4.16, 4.36, 4.94, 5.14)) * (toCam - hc) * 57.3 * 0.72;
  W.pose(P.head, hc, 17 * inBox + 12 * dive - 6 * rip - 27 * toSpat - 3 * shock + 24 * bump(t, 3.48, 3.64, 3.74, 3.9) + 12 * bump(t, 3.98, 4.1, 4.24, 4.36) + 6 * dot + 4 * hey, toCamH - 24 * toSpat - 14 * rip - 26 * sling - 8 * slump, 6 * wv(0.05) * hey + 9 * slump - 6 * shock);
  const bob = W.plant(em, s, _of);
  W.armOn(em, 'R', -1, hc, 4 - 6 * slump, 12, 20); W.armOn(em, 'L', 1, hc, 4 - 6 * slump, 12, 20);
  // ---- his hands (the box's own frame for what's on it): his right on the tape's end, peeling it, screwing it up, flicking it
  // away; the far flaps; in for what's in it, up high with it, down to look at it, tossing it back; his left waving at the
  // camera, holding the box, the near flaps, to his cheek, pointing at the camera
  const held = !warm && t >= 2.3 && t < 4.1, grabbed = !warm && t >= 2.3;
  if (!warm) {
    const kneeR = () => W.real(em, () => endAt(em, 'uLegR', 'b', bob)).add(_a.set(0, 0.07 * kH, 0)), kneeL = () => W.real(em, () => endAt(em, 'uLegL', 'b', bob)).add(_a.set(0, 0.07 * kH, 0));
    const R = chain(t, [kneeR, [0.88, 1.05, () => BL(tapeEnd(0, new THREE.Vector3()))], [1.05, 1.06, () => BL(tapeEnd(peel, new THREE.Vector3()))], [1.55, 1.66, () => BL(new THREE.Vector3(BX.L / 2 + 0.26, 0.66, 0.12))],
      [1.66, 1.8, () => BL(flapEdge(1, 2.45 * open1, new THREE.Vector3()).add(_b.set(0, 0.02, -0.02)))], [1.96, 2.06, () => BL(flapEdge(2, 2.25 * open2, new THREE.Vector3()).add(_b.set(0.015, 0.02, 0)))],
      [2.1, 2.3, () => BL(SP_AT.clone().add(_b.set(-0.01, 0.035, 0)))], [2.32, 2.85, () => pt(em, _of, hc, -0.26 + 0.004 * shiver, 2.0, 0.26)], [3.45, 3.85, () => pt(em, _of, hc, -0.12, 1.26 - 0.06 * slump, 0.4)],
      [3.95, 4.05, () => pt(em, _of, hc, -0.17, 1.1, 0.3)], [4.05, 4.14, () => pt(em, _of, hc, -0.1, 1.06, 0.56)]], new THREE.Vector3());
    go(em, 'R', R, t > 0.95 && t < 1.42 ? 0.03 : 0.075, ramp(t, 0.5, 0.88) * (1 - ramp(t, 4.15, 4.45)), [0.55, 0.8], bob, hc);
    if (pt2 > 0) W.armTo(em, 'R', -1, hc, [0.74, -0.62, -0.28], [-0.62, -0.46, 0.46], pt2);      // (his right on his hip for the last of it)
    const cheek = () => W.real(em, () => B.onHead(em, 0.1, -0.05, 0.05, new THREE.Vector3(), bob));
    const Lh = chain(t, [() => pt(em, _of, hc, 0.22, 0.88, 0.08), [0.28, 0.45, () => pt(em, _of, hc, 0.36 + 0.09 * wv(0), 1.6 - 0.02 * Math.abs(wv(0)), 0.28)], [0.8, 1.0, kneeL], [1.0, 1.12, () => BL(new THREE.Vector3(-BX.L / 2 + 0.03, BX.H + 0.03, 0.06))],
      [1.66, 1.8, () => BL(flapEdge(0, 2.45 * open1, new THREE.Vector3()).add(_b.set(0, 0.02, 0.02)))], [1.96, 2.06, () => BL(flapEdge(3, 2.25 * open2, new THREE.Vector3()).add(_b.set(-0.015, 0.02, 0)))],
      [2.12, 2.28, () => BL(new THREE.Vector3(-BX.L / 2 + 0.02, BX.H + 0.035, 0.04))], [2.32, 2.62, () => pt(em, _of, hc, 0.24, 0.92, 0.1)], [2.66, 2.82, cheek], [3.4, 3.7, () => pt(em, _of, hc, 0.24, 0.92, 0.1)],
      [4.2, 4.36, () => pt(em, _of, hc, 0.22 + 0.04 * dot, 1.34 - 0.04 * dot, 0.44 + 0.14 * dot)]], new THREE.Vector3());
    go(em, 'L', Lh, 0.075, ramp(t, 0.28, 0.45) * (1 - ramp(t, 4.92, 5.16)), [0.7, 0.8], bob, hc);
  }
  // ---- the spatula: in the box till he takes it, his fist round it, eased in to his grip; tossed back in, the box's again
  const S = spat.userData;
  if (!warm) {
    K.offAtEnd(em, spat);      // (in the parcel when it ends: taken out of it too)
    if (!grabbed) { if (spat.parent !== box) box.add(spat); spat.position.copy(SP_AT); spat.quaternion.setFromAxisAngle(Y, -Math.PI / 2); }
    else if (held) { if (spat.parent !== em.scene) { em.scene.attach(spat); S.p0 = spat.position.clone(); S.q0 = spat.quaternion.clone(); }
      const aim = Lw(em, -0.3, 2.9, 0.5).lerp(Lw(em, 0.35, 1.45, 0.75), dead);
      S.inHand = K.hold(em, 'R', spat, 'spatula', { aim: { at: aim, axis: '+z' } });
      if (t < 2.42 && S.p0) { const k = ramp(t, 2.3, 2.42); K.late(em, () => { spat.position.lerpVectors(S.p0, spat.position, k); spat.quaternion.slerpQuaternions(S.q0, _qa.copy(spat.quaternion), k); }); }
    } else {
      if (!S.rel) { K.letGo(em, 'R'); S.rel = { t, p: spat.position.clone(), q: spat.quaternion.clone() }; }
      const a = Math.min(1, (t - S.rel.t) / 0.22);
      if (a < 1) K.late(em, () => { const to = BL(SP_AT.clone()), q1 = _qa.copy(box.quaternion).multiply(_q.setFromAxisAngle(Y, -Math.PI / 2 + 0.5));
        spat.position.lerpVectors(S.rel.p, to, ss(a)).y += 0.2 * kH * 4 * a * (1 - a); spat.quaternion.slerpQuaternions(S.rel.q, q1, ss(a)); });
      else if (spat.parent !== box) { box.attach(spat); spat.position.copy(SP_AT); spat.quaternion.setFromAxisAngle(Y, -Math.PI / 2 + 0.5); }
    }
  }
  // ---- the tape (after the body's moved, from where his fingers really are): stuck down behind where it's peeled to, the
  // peeled part from there up to his fingers; screwed up into a ball in his fist; flicked away, landing by the box
  if (!warm) K.late(em, () => {
    const { stuck, peeled, ball } = U, xf = BX.L / 2 - BX.L * peel; if (!stuck) return;
    stuck.visible = peel < 0.995; stuck.scale.x = Math.max(1e-3, xf + BX.L / 2);
    const tip = box.worldToLocal(tipNow(r, 'R', 0.03, _a)), fr = _b.set(xf, TOP, 0);
    if (t > 1.62 && !U.thrown) U.thrown = { p: U.lastTip ? U.lastTip.clone() : tip.clone() };
    U.lastTip = (U.lastTip || new THREE.Vector3()).copy(tip);
    peeled.visible = peel > 0.002 && crumple < 0.97; if (peeled.visible) { fr.lerp(tip, crumple); const d = _c.copy(tip).sub(fr), L = d.length(); peeled.position.copy(fr); peeled.quaternion.setFromUnitVectors(X, d.normalize()); peeled.scale.x = Math.max(1e-3, L); }
    ball.visible = crumple > 0.4 && gone < 0.999;
    if (ball.visible) { if (!U.thrown) { ball.position.copy(tip); ball.scale.setScalar(ss((crumple - 0.4) / 0.6)); }
      else { const a = Math.min(1, (t - 1.62) / 0.34), to = _c.set(BX.L / 2 + 0.32, 0.018, 0.14); ball.position.lerpVectors(U.thrown.p, to, a).y += 0.22 * 4 * a * (1 - a); ball.rotation.set(a * 9, a * 5, 0); ball.scale.setScalar(1); } }
  });
  // ---- his face: hello to the camera; concentrating; the fake shock (mouth wide, eyebrows up); then nothing
  const talk = (t > 0.3 && t < 1.0) || (t > 3.7 && t < 4.9);
  K.face(em, { jaw: (talk ? 0.3 + 0.45 * Math.abs(Math.sin(t * 15)) : 0.05) * (1 - shock) + shock, blink: 0.38 * dead * (1 - shock), brow: 0.5 * camLook * (1 - dead) - 0.25 * down * (1 - shock) + 1.4 * shock - 0.45 * dead });
  em.at(t, 0.3, 'a', () => em.say('HEY GUYS! UNBOXING TIME \uE076')); em.at(t, 0.4, 'l', () => em.say('', bp.clone(), 'thud')); em.at(t, 1.05, 'b', () => em.say('*RIIIP*', null, 'rip'));
  em.at(t, 1.96, 'k', () => em.say('', BL(new THREE.Vector3(BX.L / 2 + 0.32, 0.02, 0.14)), 'tap')); em.at(t, 2.8, 'c', () => em.say('\uE0A3 OH. MY. GOD.', null, 'fanfare'));
  em.at(t, 3.7, 'd', () => em.say('...IT\'S A SPATULA. LIKE AND SUBSCRIBE.')); em.at(t, 4.32, 'e', () => em.say('', BL(SP_AT.clone()), 'tap'));
  const hR = held ? (S.inHand ? undefined : 'grip') : t > 0.95 && t < 1.42 ? 'ok' : t >= 1.42 && t < 1.64 ? 'fist' : t >= 2.15 && t < 2.3 ? 'open' : t >= 4.1 ? 'open' : t > 0.5 ? 'palm' : undefined;
  const hL = t < 0.28 ? undefined : t < 0.8 ? 'open' : t > 4.24 && t < 5.0 ? 'point' : 'palm';
  return { hand: { L: hL, R: hR }, bob };
}
