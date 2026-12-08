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
import { lidlLogo } from '../brands.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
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
  return { cut: (p, w) => { const t = ((p.x - a.x) * ax.x + (p.y - a.y) * ax.y + (p.z - a.z) * ax.z) / L2; return Math.min((t - 0.3) * L, (0.52 - t) * L, (w.uArmL - 0.6) * 0.2); },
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
  const on = ramp(t, 0.05, 0.5) * (1 - ramp(t, 4.42, 4.76));
  // ---- the beats
  const shrug = bump(t, 0.05, 0.2, 0.32, 0.48), tug = bump(t, 0.45, 0.62, 0.86, 1.0), watch = bump(t, 0.95, 1.1, 1.42, 1.58), scan = bump(t, 1.3, 1.45, 1.8, 1.95);
  const reach = bump(t, 1.45, 1.64, 1.66, 1.8), up = ramp(t, 1.66, 1.96) * (1 - ramp(t, 3.98, 4.2)), back = bump(t, 4.0, 4.2, 4.3, 4.48);
  const bigger = bump(t, 3.72, 3.9, 4.25, 4.45), talk = LINES.some(([a, l]) => t > a && t < a + 0.15 + l.length * 0.026);
  // ---- his body: feet apart, chest out; the shrug into it, leaning in to tug it straight; leaning back from the big man
  em.legsStand(0.1 + 0.1 * ramp(t, 0.1, 0.5) - 0.03 * bigger, 0.06 * bigger + 0.05 * tug);
  P.pelvis.setFromAxisAngle(X, 0.03 + 0.05 * tug - 0.06 * bigger);
  P.chest.setFromAxisAngle(X, -0.06 * ramp(t, 0.3, 0.7) + 0.14 * tug - 0.12 * bigger + 0.05 * up).multiply(_q.setFromAxisAngle(Y, 0.1 * up - 0.1 * watch)).multiply(_q2.setFromAxisAngle(Z, 0.05 * shrug));
  const glance = Math.sin(Math.max(0, t - 1.3) * 7.5) * 0.6 * scan;
  P.head.setFromAxisAngle(Y, glance + 0.22 * up - 0.1 * watch + 0.15 * bigger).multiply(_q.setFromAxisAngle(X, 0.22 * tug + 0.2 * up * (1 - bigger) - 0.14 * bigger - 0.05 * shrug));
  // arms at his sides; shrugged out as it goes on
  em.standArms('R', -1, [0.2 + 0.3 * shrug, -0.9, 0.1], [0.14 + 0.2 * shrug, -0.9, 0.28]);
  em.standArms('L', 1, [0.2 + 0.3 * shrug, -0.9, 0.1], [0.14 + 0.2 * shrug, -0.9, 0.28]);
  const q = r.partQuat('head', new THREE.Quaternion()), hp = r.parts.head.body.position, head = new THREE.Vector3(hp.x, hp.y, hp.z);
  const fwd = new THREE.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw)), left = new THREE.Vector3(Math.cos(r.yaw), 0, -Math.sin(r.yaw));
  const mouth = new THREE.Vector3(0, -0.06 * kH, 0.1 * kH).applyQuaternion(q).add(head);
  const V = vestPlan(r);
  // the tug: both hands to the front of it at the hem, pulling it down
  if (tug > 0.01 && !warm) { const G = vest.userData.G.ready ? vest.userData.G : null;
    for (const [S, sx] of [['L', 1], ['R', -1]]) { const p = G ? G.near(_v.set(sx * 0.1 * kH, V.hem + 0.03 * kH, 0.6)).p : _v.set(sx * 0.1 * kH, V.hem + 0.03 * kH, 0.2 * kH);
      blendReach(em, S, loc(em, p.x / kH, (p.y - 0.03 * kH * ramp(t, 0.62, 0.86)) / kH, p.z / kH + 0.03, new THREE.Vector3()), 0.035, tug, [0.9, 0.5]); } }
  // "I'm watching you": two fingers to his eyes, then out at you
  if (watch > 0.01) { const eyes = new THREE.Vector3(0, 0.03 * kH, 0.2 * kH).applyQuaternion(q).add(head), you = head.clone().addScaledVector(fwd, 0.55 * kH).addScaledVector(left, -0.1 * kH).add(_v.set(0, -0.04 * kH, 0));
    blendReach(em, 'R', eyes.lerp(you, ramp(t, 1.18, 1.32)), 0.02, watch, [0.7, 0.4]); }
  // ---- the kit on him: the mic's clip on his left brace, the radio on his left hip, the card in the armband, the patch
  if (!warm) {
    const G = vest.userData.G.ready ? vest.userData.G : (vest.userData.near(_v.set(0, 0, 0)), vest.userData.G), B = band.userData.G.ready ? band.userData.G : (band.userData.near(_v.set(0, 0, 0)), band.userData.G);
    if (!clipAt.userData.b) {
      const f = G.frame(frontS(G.P, 0.125 * kH), V.U2 + 0.12 * kH), f2 = G.near(_v.set(0.45 * kH, (V.L1 + V.L2) / 2 + 0.035 * kH, 0.03 * kH)), f3 = G.frame(frontS(G.P, -0.062 * kH), V.U2 + 0.062 * kH);
      const U = r.defs.find(d => d.name === 'uArmL'), c = U.a.clone().lerp(U.b, 0.41), f4 = B.near(c.clone().add(_v.set(0.3, 0, 0.03)));
      clipAt.userData.b = onSurface(f.p, f.n, 0.0125 + 0.0045); radAt.userData.b = onSurface(f2.p, f2.n, 0.0215); patch.userData.b = onSurface(f3.p, f3.n, 0.0016); card.userData.b = onSurface(f4.p, f4.n, 0.0024);
    }
    K.pin(em, clipAt, 'chest', clipAt.userData.b.p, clipAt.userData.b.q); K.pin(em, radAt, 'pelvis', radAt.userData.b.p, radAt.userData.b.q);
    K.pin(em, patch, 'chest', patch.userData.b.p, patch.userData.b.q); K.pin(em, card, 'uArmL', card.userData.b.p, card.userData.b.q);
    if (radio.parent !== radAt) { radAt.add(radio); radio.position.set(0, 0, 0); radio.quaternion.identity(); }
  }
  // ---- the mic: his hand to its clip, off it and up to his mouth (its grille to his lips), talking; then back on
  const held = up > 0.02 && t < 4.1;
  if (!warm) {
    if (held) {
      if (mic.parent !== em.scene) em.scene.attach(mic); mic.userData.wasHeld = true;
      const at = mouth.clone().addScaledVector(fwd, 0.06 * kH).addScaledVector(left, 0.01 * kH).add(_v.set(0, -0.01 * kH, 0)), from = clipAt.getWorldPosition(new THREE.Vector3());
      blendReach(em, 'L', from.lerp(at, up), 0.075, 1, [0.35, 1]);
      K.hold(em, 'L', mic, 'spkmic', { aim: { at: mouth, axis: '+z' } });
    } else {
      if (mic.parent !== clipAt) { if (mic.parent === em.scene) K.letGo(em, 'L'); clipAt.attach(mic); mic.userData.t0 = mic.userData.wasHeld ? t : -9; mic.userData.wasHeld = false; mic.userData.p0 = mic.position.clone(); mic.userData.q0 = mic.quaternion.clone(); }
      { const k = ss((t - (mic.userData.t0 ?? -9)) / 0.22); mic.position.copy(mic.userData.p0 || _v.set(0, 0, 0)).multiplyScalar(1 - k); mic.quaternion.copy(mic.userData.q0 || _q.identity()).slerp(_q.identity(), k); }

      const rw = Math.max(reach, back); if (rw > 0.01) blendReach(em, 'L', clipAt.getWorldPosition(new THREE.Vector3()).addScaledVector(fwd, 0.015 * kH), 0.06, rw, [0.6, 0.85]);
    }
  }
  K.wear(em, vest, on); K.wear(em, band, on);
  // (each piece of kit there once the hi-vis has come up past it, and gone as it goes)
  radio.visible = on > 0.3; patch.visible = on > 0.75; mic.visible = on > 0.8; lead.visible = on > 0.8; card.visible = on > 0.9;
  // the lead: from the radio's top up to the bottom of the mic, wherever it is
  K.late(em, () => { if (!lead.visible) return; radio.updateWorldMatrix(true, false); mic.updateWorldMatrix(true, false); lead.userData.set(radio.localToWorld(_v.copy(radio.userData.jack)), mic.localToWorld(_v2.copy(mic.userData.lead)), 0.035 * kH); });
  // a puff as it goes on, and as it comes off
  K.puffAt(puff, r.parts.chest.body.position, kH * 0.9, t < 1 ? (t - 0.02) / 0.5 : (t - 4.4) / 0.45);
  // ---- his face: deadly serious, eyes narrowed; talking into it; then his eyes go wide
  const jaw = talk ? 0.5 + 0.6 * Math.abs(Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0;
  K.face(em, { jaw: jaw + 0.2 * bigger, blink: 0.42 * (1 - bigger) * ramp(t, 0.4, 0.8), brow: -0.75 * (1 - bigger) + 1.3 * bigger });
  // ---- the words, over the radio (its squelch and beep)
  LINES.forEach(([at, l], i) => em.at(t, at, 's' + i, () => em.say(l, null, 'radio')));
  return { hand: { L: held ? undefined : tug > 0.3 ? 'grip' : undefined, R: watch > 0.3 ? (t < 1.22 ? 'peace' : 'point') : tug > 0.3 ? 'grip' : undefined } };
}
// its place on the cloth: its back at p (normal n), upright, out by `depth`
function onSurface(p, n, depth) { _v.copy(Y).addScaledVector(n, -Y.dot(n)).normalize(); _v2.crossVectors(_v, n).normalize(); _m.makeBasis(_v2, _v, n); return { p: p.clone().addScaledVector(n, depth), q: new THREE.Quaternion().setFromRotationMatrix(_m) }; }
// a hand reaching for a point, k of the way from where its arm was put
function blendReach(em, S, at, tip, k, hint) {
  const cur = em.reachTo(S, at, tip, { get: true, hint }); if (!cur) return; const r = em.c.rag, U = r.pose['uArm' + S], L = r.pose['lArm' + S]; if (!U || !L) return;
  const u0 = U.clone(), l0 = L.clone(); r.aim('uArm' + S, ...cur[0]); r.aim('lArm' + S, ...cur[1]); if (k < 0.999) { U.copy(u0.slerp(U, k)); L.copy(l0.slerp(L, k)); }
}
