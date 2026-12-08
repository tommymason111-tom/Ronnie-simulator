// BEN's emotes (group B emote overhaul, 2.31.314): NEW HAIRLINE, MY BACK, TO TURKEY!, HAIR IN THE WIND.
// Fresh back from his hair transplant in Istanbul (the running joke). Every prop is built once for the whole game
// (kitb.js once/geo/tex: shared shapes, materials and pictures), so a room full of Bens costs a few scene nodes each;
// the Turkish Airlines plane in TO TURKEY! was the heaviest emote prop in the game (about 1MB of pictures per body).
// All motion is worked out from t alone (multiplayer: everyone plays it from the emote's id and start).
import * as THREE from 'three';
import * as K from './kitb.js';
import { part, merge } from '../geo.js';
const { ramp, lin, ss, pulse, mixv, clamp01, outBack, hash, X, Y, Z } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _e = new THREE.Euler();

// ---------------------------------------------------------------- his head, as his own model has it (hair and all)
// A point on his head: th round from the front (+ to his left), ph up from the middle of his head (his hairline ~0.5
// at the front). An egg shape (HD: per 1.68m, from the head's centre, in its own frame) plus how far his hair stands
// out from it there (measured once per model off its own shape, like kitb.js faceOf: his quiff is 2cm proud at the front)
const HD = { rx: 0.089, ry: 0.117, rzF: 0.118, rzB: 0.105 }, HT = 24, HPN = 16, PHA = -0.1, PHB = Math.PI / 2, _heads = new Map(), _byGeo = new WeakMap();
const FLAT = { key: '', ex: () => 0 };
function headOf(em) {
  const r = em.c.rag, g = r && r.mesh && r.mesh.geometry; if (!g) return FLAT; let h = _byGeo.get(g); if (h) return h;
  const hd = r.parts && r.parts.head && r.parts.head.def, P = g.attributes && g.attributes.position; if (!P || !hd || !P.count) return FLAT;
  const key = P.count + '_' + P.getX(0).toFixed(4) + '_' + P.getY(P.count >> 1).toFixed(4);      // (the model, not this body's copy of it: every Ben shares one)
  h = _heads.get(key); if (h) { _byGeo.set(g, h); return h; }
  const E = new Float32Array(HT * HPN).fill(NaN), c = hd.center, k = (r.height || 1.68) / 1.68;
  for (let i = 0; i < P.count; i++) { const dx = (P.getX(i) - c.x) / k, dy = (P.getY(i) - c.y) / k, dz = (P.getZ(i) - c.z) / k; if (dy < -0.03 || dx * dx + dy * dy + dz * dz > 0.0289) continue;
    const ux = dx / HD.rx, uy = dy / HD.ry, uz = dz / (dz > 0 ? HD.rzF : HD.rzB), rho = Math.hypot(ux, uy, uz); if (rho < 0.6) continue;      // (well inside: the backs of the eyes, the mouth)
    const ti = ((Math.round(Math.atan2(ux, uz) / (2 * Math.PI) * HT) % HT) + HT) % HT, pi = Math.round((Math.asin(uy / rho) - PHA) / (PHB - PHA) * (HPN - 1)); if (pi < 0 || pi >= HPN) continue;
    const ex = (rho - 1) * Math.hypot(dx, dy, dz) / rho, j = ti * HPN + pi; if (!(E[j] >= ex)) E[j] = ex; }
  for (let pass = 0; pass < 6; pass++) for (let i = 0; i < HT; i++) for (let j = 0; j < HPN; j++) { if (!isNaN(E[i * HPN + j])) continue; let m = NaN;      // (gaps: from their neighbours)
    for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (b < 0 || b >= HPN) continue; const v = E[((a + HT) % HT) * HPN + b]; if (!isNaN(v) && !(m >= v)) m = v; } if (!isNaN(m)) E[i * HPN + j] = m; }
  const D = new Float32Array(HT * HPN); for (let i = 0; i < HT; i++) for (let j = 0; j < HPN; j++) D[i * HPN + j] = Math.max(...[i - 1, i, i + 1].map(a => E[((a + HT) % HT) * HPN + j]).map(v => isNaN(v) ? 0 : v));      // (the outside of it, round the way)
  h = { key, ex: (th, ph) => { let x = th / (2 * Math.PI) * HT; x = ((x % HT) + HT) % HT; const i0 = Math.floor(x) % HT, fx = x - Math.floor(x), i1 = (i0 + 1) % HT;
    const y = Math.max(0, Math.min(HPN - 1.0001, (ph - PHA) / (PHB - PHA) * (HPN - 1))), j0 = Math.floor(y), fy = y - j0;
    return (D[i0 * HPN + j0] * (1 - fx) + D[i1 * HPN + j0] * fx) * (1 - fy) + (D[i0 * HPN + j0 + 1] * (1 - fx) + D[i1 * HPN + j0 + 1] * fx) * fy; } };
  _heads.set(key, h); _byGeo.set(g, h); return h;
}
function scalpN(th, ph, out = new THREE.Vector3()) { const c = Math.cos(ph), z = Math.cos(th);
  return out.set(Math.sin(th) * c / HD.rx, Math.sin(ph) / HD.ry, z * c / (z > 0 ? HD.rzF : HD.rzB)).normalize(); }
// the point (head frame, per 1.68m), `lift` out from his hair there
function scalp(H, th, ph, out = new THREE.Vector3(), lift = 0) { const c = Math.cos(ph), z = Math.cos(th);
  out.set(HD.rx * Math.sin(th) * c, HD.ry * Math.sin(ph), (z > 0 ? HD.rzF : HD.rzB) * z * c);
  return out.addScaledVector(scalpN(th, ph, _v5), H.ex(th, ph) + lift); }
// that point in the world this frame (the head as the body is posed now, before it's drawn: for an arm to reach to)
function onHead(em, th, ph, lift, out, bob = 0) { const s = K.kH(em); K.headFK(em, bob, out, _hq); return out.add(scalp(headOf(em), th, ph, _v3, lift).multiplyScalar(s).applyQuaternion(_hq)); }

// ---------------------------------------------------------------- NEW HAIRLINE
// the new hairline: a dense fringe of fresh grafts along the front of his hair, a little pink at the roots (a strip
// laid on his forehead and up the front of his quiff, cut out of a picture of short dark hairs)
const graftTex = () => K.tex('ben_grafts', 512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); const R = K.rnd(11);
  for (let i = 0; i < 1500; i++) { const x = R() * w, y = 12 + R() * (h - 18), len = 8 + R() * 14, a = -Math.PI / 2 + (R() - 0.5) * 0.7;
    g.strokeStyle = `rgba(${32 + R() * 20 | 0},${20 + R() * 12 | 0},${12 + R() * 8 | 0},${0.75 + R() * 0.25})`; g.lineWidth = 1.2 + R() * 1.4; g.beginPath(); g.moveTo(x, y + len * 0.5); g.lineTo(x + Math.cos(a) * len, y + len * 0.5 + Math.sin(a) * len); g.stroke(); }
  for (let i = 0; i < 80; i++) { const x = 6 + R() * (w - 12), y = h - 9 - R() * 8; g.fillStyle = `rgba(214,74,74,${0.55 + R() * 0.3})`; g.beginPath(); g.arc(x, y, 1.6 + R() * 1.2, 0, 7); g.fill(); } });
const graftGeo = (H) => K.geo('ben_graftG' + H.key, () => { const N = 28, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const u = i / N, th = (u - 0.5) * 2.2; for (const [j, ph, lift] of [[0, 0.4, 0.002], [1, 0.66, 0.004]]) { const p = scalp(H, th, ph, _v, lift); pos.push(p.x, p.y, p.z); uv.push(u, j); } }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const graftMat = () => K.lamb('ben_graftM', { map: graftTex(), alphaTest: 0.35, side: THREE.DoubleSide });
function grafts(em, k) { const gr = em.prop('grafts', () => K.mesh(graftGeo(headOf(em)), graftMat())); gr.geometry = graftGeo(headOf(em));      // (his own model's: the shape's made once it's loaded)
  gr.visible = k > 0.01; gr.userData.k = 1.02 * k; if (gr.visible) K.wear(em, gr, 'head', 0, 0, 0); return gr; }
// a pink plastic hand mirror: the frame, the back, the glass (a soft reflection with streaks of light), the handle
const mirrorTex = () => K.tex('ben_mirror', 128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e8f2fa'); gr.addColorStop(0.5, '#a9bccb'); gr.addColorStop(1, '#5d6f7d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.85; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(18, 60); g.lineTo(60, 18); g.lineTo(74, 18); g.lineTo(18, 74); g.fill(); g.globalAlpha = 0.5; g.beginPath(); g.moveTo(30, 82); g.lineTo(82, 30); g.lineTo(88, 30); g.lineTo(30, 88); g.fill(); });
function mirrorMesh() { const g = new THREE.Group(), pink = K.phong('ben_pink', { color: 0xf27aa8, shininess: 70, specular: 0x666666 });
  g.add(K.mesh(K.geo('ben_mHandle', () => K.lathe([[0.0001, -0.055], [0.011, -0.053], [0.012, 0.03], [0.016, 0.05], [0.0001, 0.052]], 14)), pink));
  const head = new THREE.Group(); head.position.y = 0.115; g.add(head);
  head.add(K.mesh(K.geo('ben_mRim', () => new THREE.TorusGeometry(0.066, 0.008, 10, 36)), pink));
  const back = K.mesh(K.geo('ben_mBack', () => new THREE.CylinderGeometry(0.066, 0.066, 0.008, 36)), pink); back.rotation.x = Math.PI / 2; back.position.z = -0.004; head.add(back);
  const glass = K.mesh(K.geo('ben_mGlass', () => new THREE.CircleGeometry(0.062, 36)), K.phong('ben_mGlassM', { map: mirrorTex(), shininess: 120, specular: 0xffffff })); glass.position.z = 0.0015; head.add(glass);
  return g; }
// held by its handle: the handle across the fist (out of the thumb side), the glass facing back at him
const MIRROR_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0)));
const MIRROR_AT = [0, -0.022, -0.078];
export function hairline(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 4.6;
  // 0.0 the mirror up (off to his left, so you see him and it); 0.55-1.6 admiring it (head side to side), a finger
  // run along the new hairline; 1.7-3.15 his hand back through his hair, twice; 3.6 the wink and the line; 4.2 away
  const show = ramp(t, 0.05, 0.4) * (1 - ramp(t, D - 0.5, D - 0.15)), point = ramp(t, 0.55, 0.85) * (1 - ramp(t, 1.45, 1.7));
  const brushK = ramp(t, 1.6, 1.8) * (1 - ramp(t, 3.05, 3.3)), b = t > 1.7 && t < 3.14 ? ((t - 1.7) % 0.72) / 0.72 : 0;
  const u = b < 0.75 ? ss(b / 0.75) : 1 - ss((b - 0.75) / 0.25), lift = 0.006 + (b < 0.75 ? 0 : 0.05 * Math.sin(Math.PI * (b - 0.75) / 0.25));      // (over the top, then lifted off and back to the front)
  const turn = Math.sin((t - 0.4) * 2.4) * ramp(t, 0.4, 0.7) * (1 - ramp(t, 3.2, 3.5)), wink = pulse(t, 3.62, 0.14);
  em.legsStand(0.11, 0.05);
  P.chest.setFromAxisAngle(X, 0.05 + 0.06 * point).multiply(_q.setFromAxisAngle(Y, 0.1 * show));
  P.head.setFromAxisAngle(Y, 0.3 * show + 0.2 * turn).multiply(_q.setFromAxisAngle(X, -0.04 + 0.16 * brushK * Math.sin(Math.PI * u) + 0.05 * point)).multiply(_q.setFromAxisAngle(Z, 0.07 * turn));
  // left: the mirror up to his left and in front, turned to his face
  em.standArms('L', 1, [0.25, -1, 0.05], [0.2, -1, 0.12]);
  const hp = K.headFK(em, 0, _v2, _hq), mp = _v.copy(hp).add(K.dirW(em, 0.21, -0.05, 0.28, _v4).multiplyScalar(s));
  const alongL = [-0.81, 0.1, 0.57], backL = [0.57, -0.11, 0.81];
  K.reach(em, 'L', mp, [MIRROR_AT[0] + 0.115 / 1.02, MIRROR_AT[1], MIRROR_AT[2]], alongL, backL, K.dirW(em, 0.8, -1, -0.2, _v4), show);
  // right: down, then a finger along the hairline (his right temple to the middle), then his hand back over the top
  // of his head (fingers first), twice
  em.standArms('R', -1, [0.2, -1, 0.06], [0.15, -1, 0.12]);
  let alongR = [0, -1, 0.2], backR = [-1, 0, 0], kind = 'open';
  if (point > 0) { const tip = onHead(em, -0.62 + 0.5 * ss((t - 0.7) / 0.7), 0.5, 0.012, _v); alongR = [1, 0.12, -0.25]; backR = [0.1, 0.35, 1]; kind = 'point';
    K.reach(em, 'R', tip, [0.0, -0.005, -0.175], alongR, backR, K.dirW(em, -1, -0.5, 0, _v4), point); }
  if (brushK > 0) { const pp = 0.55 + u * 1.3, pt = pp <= Math.PI / 2 ? onHead(em, -0.12, pp, lift, _v) : onHead(em, -Math.PI + 0.12, Math.PI - pp, lift, _v);
    alongR = mixv([0.05, 0.82, -0.57], [0.05, -0.3, -0.95], u); backR = mixv([-0.1, 0.57, 0.82], [-0.1, 0.95, -0.3], u); kind = K.GRIP.flat;
    K.reach(em, 'R', pt, [0.0, -0.02, -0.085], alongR, backR, K.dirW(em, -1, -0.15, 0.25, _v4), brushK); }
  // the mirror, and his new hairline (on from the start: he's showing it off)
  const m = em.prop('mirror', mirrorMesh); m.visible = show > 0.02; m.userData.k = Math.max(0.01, outBack(lin(t, 0.05, 0.3)) * (1 - lin(t, D - 0.45, D - 0.2)));
  K.hold(em, m, 'L', MIRROR_AT, null, MIRROR_Q);
  grafts(em, t < D - 0.2 ? Math.min(1, t / 0.25) * (1 - lin(t, D - 0.45, D - 0.2)) : 0);
  // a gleam off it as he turns to the light
  const gl = em.prop('gleam', () => K.makePuff(1, 0xfff6c8)), gk = (t * 0.9) % 1;
  K.late(em, () => { const p = K.mouthNow(em, 0.15, 0.03, _v); K.drawPuff(gl, p, gk < 0.5 && t > 0.9 && t < D - 0.6 ? gk * 2 : 0, 0.1 * s); });
  K.face(em, { jaw: Math.max(K.talk(t, 0.95, 0.9), K.talk(t, 2.3, 0.8), K.talk(t, 3.6, 0.9), 0.25 * point), shut: 0.85 * wink, brow: 0.55 * show * (1 - wink) });
  em.at(t, 0.95, 'a', () => em.say('LOOK AT THAT. LOOK.', null, 'ting')); em.at(t, 2.3, 'b', () => em.say(' 4,000 GRAFTS ', null, 'coin'));
  em.at(t, 3.55, 'c', () => em.say('FRESH FROM TURKEY, BOYS', null, 'ding'));
  return { hand: { L: K.GRIP.pole, R: kind }, along: { L: alongL, R: alongR }, back: { L: backL, R: backR } };
}

// ---------------------------------------------------------------- MY BACK
// a tweed flat cap, made to fit his head (hair and all): the band low on the back of his head and across his
// forehead, the crown puffed out and pulled forward over the peak, a button on top; the peak stitched to the band
const tweedTex = () => K.tex('ben_tweed', 256, 256, (g, w, h) => { g.fillStyle = '#6e6253'; g.fillRect(0, 0, w, h); const R = K.rnd(5);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const her = ((x >> 3) + (y >> 2)) % 4 < 2; g.fillStyle = her ? 'rgba(160,145,120,0.35)' : 'rgba(40,34,28,0.3)'; g.fillRect(x, y, 4, 2); }
  for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(150,60,40,0.5)', 'rgba(200,190,160,0.45)', 'rgba(30,26,20,0.5)', 'rgba(90,110,80,0.4)'][i % 4]; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1); } }, { repeat: [1, 1] });
const BAND = (th) => 0.1 + 0.32 * (1 + Math.cos(th)) / 2;
function capPoint(H, th, k, out) { const p0 = BAND(th), cf = Math.max(0, Math.cos(th)), p = scalp(H, th, p0 + (Math.PI / 2 - p0) * k, out, 0.008 + 0.008 * k), puff = Math.sin(Math.PI * Math.min(1, k * 1.15));
  p.x *= 1 + 0.12 * puff; p.z = p.z * (1 + 0.1 * puff) + 0.012 * cf * cf * puff; return p; }
const capGeo = (H) => K.geo('ben_capG' + H.key, () => { const NT = 40, NK = 9, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NT; i++) { const th = -Math.PI + 2 * Math.PI * i / NT; for (let j = 0; j <= NK; j++) { const p = capPoint(H, th, j / NK, _v); pos.push(p.x, p.y, p.z); uv.push(i / NT * 4, j / NK * 1.5); } }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NK; j++) { const a = i * (NK + 1) + j, b = a + NK + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const peakGeo = (H) => K.geo('ben_peakG' + H.key, () => { const c = capPoint(H, 0, 0, new THREE.Vector3()), e = capPoint(H, 1.05, 0, new THREE.Vector3()), w = e.x, bin = Math.max(0.02, c.z - e.z), bout = bin + 0.07;
  const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(0, 2 * bout, w, 0); s.quadraticCurveTo(0, 2 * bin, -w, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 18 }); g.rotateX(Math.PI / 2 + 0.28); g.translate(0, c.y - 0.004, e.z); return g; });
function capMesh(em) { const g = new THREE.Group(), tw = K.lamb('ben_tweedM', { map: tweedTex() }), H = headOf(em);
  g.add(K.mesh(capGeo(H), tw, 'crown')); g.add(K.mesh(peakGeo(H), tw, 'peak'));
  const bt = K.mesh(K.geo('ben_capBtn', () => new THREE.SphereGeometry(0.009, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), tw, 'button'); bt.position.copy(capPoint(H, 0, 1, _v)); g.add(bt); return g; }
// a walking stick: a crook handle in dark walnut, a straight shaft, a brass collar, a black rubber foot. The grip (the
// top of the crook) is at its origin, running along x; the shaft hangs from its +x end, down -y
const caneGeo = () => K.geo('ben_cane', () => { const p = [], wood = 0x4a2c16, dark = 0x2e1a0c;
  const crook = new THREE.CatmullRomCurve3([[0.055, -0.04], [0.056, 0.0], [0.03, 0.022], [-0.02, 0.024], [-0.06, 0.01], [-0.072, -0.025], [-0.064, -0.05]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  p.push(part(new THREE.TubeGeometry(crook, 28, 0.0125, 10, false), wood));
  p.push(part(new THREE.SphereGeometry(0.0125, 10, 8), dark, [-0.064, -0.05, 0]));
  p.push(part(new THREE.CylinderGeometry(0.0115, 0.0105, 0.82, 10), wood, [0.055, -0.45, 0]));
  for (let i = 0; i < 6; i++) p.push(part(new THREE.CylinderGeometry(0.0117, 0.0117, 0.004, 10), dark, [0.055, -0.12 - i * 0.12, 0]));      // (the grain: darker rings)
  p.push(part(new THREE.CylinderGeometry(0.0128, 0.0128, 0.018, 12), 0xc9a24a, [0.055, -0.05, 0]));
  p.push(part(new THREE.CylinderGeometry(0.0125, 0.014, 0.035, 12), 0x111111, [0.055, -0.875, 0]));
  const g = merge(p); g.translate(-0.005, -0.023, 0); g.computeVertexNormals(); return g; });
const CANE_TIP = [0.05, -0.92, 0], CANE_AT = [0.0, -0.02, -0.07];
export function oldman(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.4;
  // a hunched shuffle: small slow steps, the stick going down with the right foot; a hand on the small of his back; a
  // wince on every step; straightening up for a moment (CRICK) and regretting it
  const ph = t * 0.85 * Math.PI * 2, step = Math.sin(ph), on = ramp(t, 0.05, 0.4) * (1 - ramp(t, D - 0.5, D - 0.15)), up = pulse(t, 3.25, 0.35), ow = pulse(t, 3.55, 0.12);
  const hunch = on * (1 - 0.55 * up), bob = -0.07 * s * hunch;
  r.aim('uLegL', 0.08, -1, 0.22 + 0.1 * step); r.aim('lLegL', 0.05, -1, -0.12 + 0.12 * step); r.aim('uLegR', -0.08, -1, 0.22 - 0.1 * step); r.aim('lLegR', -0.05, -1, -0.12 - 0.12 * step);
  P.pelvis.setFromAxisAngle(X, 0.18 * hunch).multiply(_q.setFromAxisAngle(Z, step * 0.03));
  P.chest.setFromAxisAngle(X, 0.5 * hunch + 0.04 * Math.abs(step)).multiply(_q.setFromAxisAngle(Z, -step * 0.04));
  P.head.setFromAxisAngle(X, -0.32 * hunch + 0.06 * ow).multiply(_q.setFromAxisAngle(Z, step * 0.05));
  em.standArms('R', -1, [0.22, -0.95, 0.25], [0.12, -0.9, 0.4]); em.standArms('L', 1, [0.25, -1, 0.05], [0.2, -1, 0.12]);
  // right: the stick, its foot on the floor ahead and to his right (it lifts and goes down again with each step)
  const lift = Math.max(0, Math.sin(ph + 0.6)) * 0.035, tip = K.at(em, -0.28, lift, 0.34 + 0.05 * Math.sin(ph + 0.6), _v);
  const alongR = [1, -0.05, 0.12], backR = [0.03, 1, -0.05];
  K.reach(em, 'R', tip, [CANE_AT[0] + CANE_TIP[0] / 1.02, CANE_AT[1] + CANE_TIP[1] / 1.02, CANE_AT[2]], alongR, backR, K.dirW(em, -0.8, 0.1, -0.6, _v4), on, bob);
  // left: the palm flat on the small of his back, fingers to his spine
  const lb = K.onBody(em, 'pelvis', 0.07, 0.11, -0.14, _v2, bob), alongL = [-0.75, -0.6, -0.1], backL = [0.1, 0.05, -1];
  K.reach(em, 'L', lb, [0.0, -0.02, -0.08], alongL, backL, K.dirW(em, 0.9, -0.2, -0.4, _v4), on, bob);
  const cane = em.prop('cane', () => K.mesh(caneGeo(), K.VCP(30, 0x332211))); cane.visible = on > 0.02; cane.userData.k = Math.max(0.01, outBack(lin(t, 0.05, 0.3)) * (1 - lin(t, D - 0.45, D - 0.2)));
  K.hold(em, cane, 'R', CANE_AT);
  K.late(em, () => { const fy = K.floorY(cane.position.x, cane.position.z), tip = _v5.set(...CANE_TIP).multiplyScalar(cane.scale.x).applyQuaternion(cane.quaternion).add(cane.position);      // (never through the floor: while his arm's still getting there, it's shorter)
    if (tip.y < fy && cane.position.y > fy) cane.scale.multiplyScalar((cane.position.y - fy) / (cane.position.y - tip.y)); });
  const cap = em.prop('cap', () => capMesh(em)), H = headOf(em); for (const [n, g] of [['crown', capGeo(H)], ['peak', peakGeo(H)]]) { const o = cap.getObjectByName(n); if (o) o.geometry = g; }
  cap.visible = t > 0.05 && t < D - 0.2; cap.userData.k = outBack(lin(t, 0.05, 0.35)) * (1 - lin(t, D - 0.45, D - 0.2)); K.wear(em, cap, 'head', 0, 0, 0);
  const pf = em.prop('puff', () => K.makePuff(6)); K.late(em, () => { K.drawPuff(pf, r.pos('head', _v3).add(_v4.set(0, 0.12 * s, 0)), lin(t, 0.02, 0.45), 0.22 * s); });
  K.face(em, { jaw: Math.max(K.talk(t, 0.6, 1.0, 0.7), K.talk(t, 1.9, 1.6), 0.4 * ow), shut: 0.25 + 0.25 * Math.max(0, -step) + 0.6 * ow, brow: -0.5 * on });
  em.at(t, 0.6, 'a', () => em.say('OOOH, ME BACK...', null, 'grunt')); em.at(t, 1.9, 'b', () => em.say('IN MY DAY THIS WAS ALL FIELDS'));
  em.at(t, 3.5, 'c', () => em.say('CRICK!', null, 'snap')); em.at(t, 3.9, 'd', () => em.say('...ARE WE NEARLY THERE?'));
  return { hand: { R: K.GRIP.pole, L: K.GRIP.flat }, along: { R: alongR, L: alongL }, back: { R: backR, L: backL }, bob };
}
// ---------------------------------------------------------------- TO TURKEY!
// the airliner, in Turkish Airlines colours: a white fuselage (windows, doors, the cockpit, TURKISH AIRLINES on both
// sides, a huge Turkish flag down the back of it), swept wings with engines under them, the red tail with the white
// disc and the bird, tailplanes, landing gear, and the steps up to the door. One of each part for the whole game.
// Built nose to +z, its left side (the door side) +x, at the size of a small airliner (PS scales it down)
const FUS = { nose: 6.3, tail: -7.05, R: 0.95 }, DOOR = 4.05;
function fusR(y) { if (y > 4.2) { const k = (FUS.nose - y) / (FUS.nose - 4.2); return FUS.R * Math.sqrt(Math.max(0, 1 - (1 - k) ** 2.2)); }
  if (y > -3.0) return FUS.R; const k = (y + 3.0) / (FUS.tail + 3.0); return Math.max(0.0005, FUS.R * (1 - k ** 1.6 * 0.92) - (k > 0.97 ? (k - 0.97) * 4 : 0)); }
const ROWS = 72, fusV = (y) => (y - FUS.tail) / (FUS.nose - FUS.tail);
const fusGeo = () => K.geo('ben_fus', () => { const pts = []; for (let i = 0; i <= ROWS; i++) { const y = FUS.tail + (FUS.nose - FUS.tail) * i / ROWS; pts.push(new THREE.Vector2(Math.max(0.0005, fusR(y)), y)); }
  const g = new THREE.LatheGeometry(pts, 40); g.rotateX(Math.PI / 2); const P = g.attributes.position;      // (lathe y to +z: the nose; the tail swept up a little)
  for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (z < -3.0) P.setY(i, P.getY(i) + ((-3.0 - z) / 4.05) ** 2 * 0.55); }
  g.computeVertexNormals(); return g; });
// the fuselage's picture: u round it (0 underneath, 0.25 the left side, 0.5 the top, 0.75 the right), v tail (0) to
// nose (1). Each side is drawn in its own turned frame (x along the plane the way it reads from that side, -y up it)
const fusTex = () => K.tex('ben_fusT', 512, 1024, (g, W, H) => {
  g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, W, H);
  for (const [a, b] of [[0.13, 0], [0.87, 1]]) { const gb = g.createLinearGradient(a * W, 0, b * W, 0); gb.addColorStop(0, 'rgba(196,200,206,0)'); gb.addColorStop(1, 'rgba(184,189,196,1)'); g.fillStyle = gb; g.fillRect(Math.min(a, b) * W, 0, 0.13 * W, H); }      // (a grey belly)
  const yOf = (up) => -Math.asin(up) / (Math.PI * 2) * W;
  for (const side of [1, -1]) {
    g.save(); const u0 = (side > 0 ? 0.25 : 0.75) * W; if (side > 0) g.setTransform(0, 1, -1, 0, u0, 0); else g.setTransform(0, -1, 1, 0, u0, H);
    const along = (y) => side > 0 ? (1 - fusV(y)) * H : fusV(y) * H;      // (from the nose on his left side, from the tail on the right: both read front to back... as seen)
    // a huge Turkish flag down the back half (the crescent and star towards the nose, as a flag is worn)
    const fh = yOf(-0.06) - yOf(0.84), fw = fh * 1.5, fc = along(-1.55), fy0 = yOf(0.84), fl = fc - fw / 2, dir = side > 0 ? 1 : -1;
    g.fillStyle = '#e30a17'; g.fillRect(fl, fy0, fw, fh); const hx = dir > 0 ? fl + fh * 0.5 : fl + fw - fh * 0.5, cy = fy0 + fh / 2;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, cy, fh * 0.25, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(hx + dir * fh * 0.0625, cy, fh * 0.2, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (dir > 0 ? Math.PI : 0) + i * Math.PI / 5, rr = i % 2 ? fh * 0.05 : fh * 0.125; g.lineTo(hx + dir * fh * 0.354 + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill();
    // windows, front door to back door (over the flag, as on a real one)
    g.fillStyle = '#1f2630'; for (let y = 3.6; y > -2.4; y -= 0.24) { if (Math.abs(y - 0.3) < 0.13) continue; g.beginPath(); g.ellipse(along(y), yOf(0.3), 5.2, 7.6, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; for (let y = 3.6; y > -2.4; y -= 0.24) { if (Math.abs(y - 0.3) < 0.13) continue; g.beginPath(); g.ellipse(along(y) - 1.5, yOf(0.3) - 2.5, 1.6, 2.4, 0, 0, 7); g.fill(); }
    // the doors (outlined, with the little window), front and back
    g.strokeStyle = '#99a1ac'; g.lineWidth = 1.6; for (const y of [DOOR, -2.75]) { const x = along(y), t = yOf(0.76), b = yOf(-0.16); g.beginPath(); g.roundRect(x - 15, t, 30, b - t, 6); g.stroke(); g.fillStyle = '#1f2630'; g.beginPath(); g.ellipse(x, yOf(0.42), 4, 5.5, 0, 0, 7); g.fill(); }
    // the cockpit windows
    g.fillStyle = '#151b23'; const cx = along(5.42); for (let i = 0; i < 4; i++) { const x0 = cx + dir * (i - 1.5) * 9 * (side > 0 ? 1 : -1); g.beginPath(); g.moveTo(x0 - 4, yOf(0.5)); g.lineTo(x0 + 4, yOf(0.5)); g.lineTo(x0 + 4, yOf(0.66)); g.lineTo(x0 - 4, yOf(0.62)); g.closePath(); g.fill(); }
    // TURKISH AIRLINES above the windows, ahead of the wing
    g.fillStyle = '#16365f'; g.font = '900 30px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TURKISH AIRLINES', along(1.7), yOf(0.6), 330);
    g.restore();
  }
}, { aniso: 8 });
const wingGeo = () => K.geo('ben_wing', () => { const s = new THREE.Shape(); s.moveTo(0, 0.9); s.lineTo(4.9, -1.3); s.lineTo(4.9, -1.9); s.lineTo(4.2, -2.0); s.lineTo(0, -1.0); s.lineTo(0, 0.9);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -0.07); g.rotateX(Math.PI / 2); return g; });      // (x out along the wing, z forward)
const tailplaneGeo = () => K.geo('ben_tplane', () => { const s = new THREE.Shape(); s.moveTo(0, 0.6); s.lineTo(2.0, -0.45); s.lineTo(2.0, -0.8); s.lineTo(0, -0.6); s.lineTo(0, 0.6);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); g.translate(0, 0, -0.04); g.rotateX(Math.PI / 2); return g; });
const finGeo = () => K.geo('ben_fin', () => { const s = new THREE.Shape(); s.moveTo(0, 2.2); s.lineTo(1.0, 2.2); s.lineTo(3.0, -0.5); s.lineTo(3.0, -1.3); s.lineTo(0, -1.3); s.lineTo(0, 2.2);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); g.translate(0, 0, -0.06); g.rotateY(-Math.PI / 2); return g; });      // (shape x to +z: the trailing edge at 0, forward from there; y up the fin)
// the logo on the tail: a white disc with the red bird in it, on both sides
const birdTex = () => K.tex('ben_bird', 256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(60, 150); g.quadraticCurveTo(110, 120, 128, 70); g.quadraticCurveTo(140, 110, 200, 92); g.quadraticCurveTo(160, 128, 150, 150); g.quadraticCurveTo(182, 160, 204, 186); g.quadraticCurveTo(160, 176, 128, 168); g.quadraticCurveTo(96, 176, 60, 150); g.fill();
  g.beginPath(); g.arc(196, 90, 9, 0, 7); g.fill(); });
const nacelleGeo = () => K.geo('ben_nac', () => { const g = K.lathe([[0.0005, -1.12], [0.16, -1.0], [0.3, -0.85], [0.44, -0.4], [0.47, 0.3], [0.46, 0.72], [0.42, 0.82], [0.38, 0.78], [0.37, 0.6]], 28); g.rotateX(Math.PI / 2); return g; });
const fanTex = () => K.tex('ben_fan', 128, 128, (g) => { g.fillStyle = '#15181c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#4a5058'; g.lineWidth = 3; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; g.beginPath(); g.moveTo(64, 64); g.quadraticCurveTo(64 + Math.cos(a + 0.4) * 40, 64 + Math.sin(a + 0.4) * 40, 64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); }
  g.fillStyle = '#c0c6cc'; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); });
const wheelGeo = () => K.vcGeo('ben_wheel', () => [part(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 20), 0x1a1a1a, [0, 0, 0], [0, 0, Math.PI / 2]), part(new THREE.CylinderGeometry(0.17, 0.17, 0.235, 14), 0xb8bcc2, [0, 0, 0], [0, 0, Math.PI / 2])]);
const strutGeo = () => K.vcGeo('ben_strut', () => [part(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), 0xa8adb3, [0, 0.5, 0]), part(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), 0x8a9096, [0.1, 0.5, 0.2], [0.35, 0, 0])]);
// the steps up to the door: a little stair truck (white sides, grey treads, handrails), the top step at the door's sill
const stairsGeo = () => K.vcGeo('ben_stairs', () => { const p = [], n = 10, run = 0.25, rise = 0.18, ty = (x) => -0.06 - (x - 0.15) / run * rise, ang = Math.atan2(rise, run), len = Math.hypot((n - 1) * run, (n - 1) * rise), mx = 0.15 + (n - 1) * run / 2;
  for (let i = 0; i < n; i++) p.push(part(new THREE.BoxGeometry(0.3, 0.05, 0.8), 0x8c9299, [0.15 + i * run, ty(0.15 + i * run), 0]));
  for (const sz of [-0.42, 0.42]) { p.push(part(new THREE.BoxGeometry(len + 0.3, 0.26, 0.04), 0xf2f2f2, [mx, ty(mx) - 0.1, sz], [0, 0, -ang])); p.push(part(new THREE.CylinderGeometry(0.02, 0.02, len + 0.2, 6), 0xc8ccd0, [mx, ty(mx) + 0.85, sz], [0, 0, Math.PI / 2 - ang]));
    for (let i = 0; i < 4; i++) { const x = 0.3 + i * 0.68; p.push(part(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), 0xc8ccd0, [x, ty(x) + 0.43, sz])); } }
  p.push(part(new THREE.BoxGeometry(1.7, 0.2, 0.95), 0xe8e8e8, [2.1, -1.8, 0])); for (const x of [1.5, 2.7]) for (const sz of [-0.42, 0.42]) p.push(part(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), 0x1a1a1a, [x, -1.83, sz], [Math.PI / 2, 0, 0]));
  return p; });
function planeMesh() {
  const g = new THREE.Group(), white = K.phong('ben_white', { color: 0xf6f6f4, shininess: 60, specular: 0x555555 }), grey = K.phong('ben_grey', { color: 0xc4c9cf, shininess: 50, specular: 0x444444 }), red = K.phong('ben_red', { color: 0xc8102e, shininess: 40, specular: 0x333333 });
  const add = (o, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.x = sx; g.add(o); return o; };
  add(K.mesh(fusGeo(), K.phong('ben_fusM', { map: fusTex(), shininess: 60, specular: 0x555555 })), 0, 2.0, 0);
  for (const sx of [1, -1]) {
    add(K.mesh(wingGeo(), white), sx * 0.7, 1.35, -0.3, 0, 0, sx * 0.06, sx);
    add(K.mesh(K.geo('ben_winglet', () => new THREE.BoxGeometry(0.06, 0.75, 0.5)), red), sx * 5.6, 2.0, -1.95, -0.3, 0, sx * -0.25);
    add(K.mesh(nacelleGeo(), grey), sx * 2.35, 0.85, 0.7);
    add(K.mesh(K.geo('ben_pylon', () => new THREE.BoxGeometry(0.12, 0.45, 1.3)), grey), sx * 2.35, 1.22, 0.3);
    add(K.mesh(K.geo('ben_fanG', () => new THREE.CircleGeometry(0.38, 24)), K.basic('ben_fanM', { map: fanTex() })), sx * 2.35, 0.85, 1.3).name = 'fan';
    add(K.mesh(tailplaneGeo(), white), sx * 0.15, 2.55, -6.15, 0, 0, sx * 0.12, sx);
    add(K.mesh(K.geo('ben_logoG', () => new THREE.CircleGeometry(0.62, 32)), K.basic('ben_logoM', { map: birdTex(), transparent: true, alphaTest: 0.5 })), sx * 0.1, 3.85, -5.05, 0, sx * Math.PI / 2, 0, sx);
  }
  add(K.mesh(finGeo(), red), 0, 2.85, -6.0);
  // gear: the nose leg and the two main legs with their wheels (they turn as it rolls)
  g.userData.wheels = [];
  for (const [x, z, n] of [[0, 4.2, 1], [-1.15, -0.55, 2], [1.15, -0.55, 2]]) { add(K.mesh(strutGeo(), K.VC()), x, 0.3, z);
    for (let i = 0; i < n; i++) g.userData.wheels.push(add(K.mesh(wheelGeo(), K.VC()), x + (n > 1 ? (i ? 0.14 : -0.14) : 0), 0.3, z)); }
  add(K.mesh(stairsGeo(), K.VC()), 0.96, 1.95, DOOR).name = 'stairs';
  return g;
}
const trFlagTex = () => K.tex('ben_trflag', 256, 170, (c) => { c.fillStyle = '#e30a17'; c.fillRect(0, 0, 256, 170); c.fillStyle = '#fff'; c.beginPath(); c.arc(85, 85, 42, 0, 7); c.fill(); c.fillStyle = '#e30a17'; c.beginPath(); c.arc(96, 85, 34, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, rr = i % 2 ? 8.5 : 21; c.lineTo(145 + Math.cos(a) * rr, 85 + Math.sin(a) * rr); } c.closePath(); c.fill(); });
// his little flag on a stick (the cloth ripples: its own few points, the rest shared)
function handFlag() { const g = new THREE.Group(), gold = K.lamb('ben_gold', { color: 0xd4af37 });
  g.add(K.mesh(K.geo('ben_fpole', () => new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6).translate(0, 0.18, 0)), gold));
  g.add(K.mesh(K.geo('ben_fknob', () => new THREE.SphereGeometry(0.012, 8, 6).translate(0, 0.435, 0)), gold));
  const cl = K.mesh(new THREE.PlaneGeometry(0.3, 0.2, 10, 1), K.lamb('ben_trflagM', { map: trFlagTex(), side: THREE.DoubleSide })); cl.position.set(0.156, 0.33, 0); cl.name = 'cloth'; g.add(cl); return g; }
const confettiMat = () => K.once('ben_confM', () => new THREE.SpriteMaterial({ map: trFlagTex(), transparent: true }));
export function turkey(em, t) {
  // the Turkish Airlines plane lands right behind him (side on), the steps come down, he waves his little flag, turns
  // and heads for them (gone in a puff); it takes off; "two weeks later" it's back, and so is he (new hairline and all)
  const r = em.c.rag, P = r.pose, s = em.kH, gone = t > 3.7 && t < 8.3;
  if (!em._benBack) { em._benBack = true; em.onStop(() => { if (r.group) r.group.visible = true; em._benBack = false; }); }
  if (r.group) r.group.visible = !gone;
  const wave = Math.sin(t * 9), cheer = ramp(t, 8.3, 8.6);
  if (t < 3.0 || t > 8.3) { em.standArms('R', -1, [0.45, 0.85, 0.1], [0.3 + wave * 0.3, 0.95, 0.1]); em.standArms('L', 1, mixv([0.2, -1, 0.1], [0.4, 0.9, 0.1], cheer), mixv([0.2, -1, 0.15], [0.3, 0.95, 0.1], cheer)); em.legsStand(0.1); P.head.setFromAxisAngle(X, -0.15); }
  else { const sw = em.walkLegs(t, 2, 0.4); em.standArms('L', 1, [0.15, -0.9, 0.5 * sw], [0.12, -0.5, 0.9]); em.standArms('R', -1, [0.45, 0.85, 0.1], [0.3 + wave * 0.3, 0.95, 0.1]); }
  const fl = em.prop('trflag', handFlag); fl.visible = !gone; K.hold(em, fl, 'R', [0.0, -0.02, -0.075], [0, 0, Math.PI / 2]);
  const pa = fl.getObjectByName('cloth').geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + 0.15; pa.setZ(i, Math.sin(x * 16 - t * 11) * 0.022 * x * 4); } pa.needsUpdate = true;
  const pl = em.prop('plane', planeMesh);
  let x, y, pitch = 0, roll = 0;
  if (t < 3.8) { const k = clamp01(t / 2.6); x = -26 * (1 - k) ** 2; y = 7 * (1 - clamp01(k * 1.25)) ** 2; pitch = -0.08 * (1 - k); roll = (1 - k) * 2; }
  else if (t < 6.2) { const k = clamp01((t - 3.8) / 2.0); x = 32 * k * k; y = 10 * (Math.max(0, k - 0.25) / 0.75) ** 1.6; pitch = 0.22 * Math.min(1, k * 3); roll = k * 2; }
  else { const k = clamp01((t - 6.2) / 1.9); x = -26 * (1 - k) ** 2; y = 7 * (1 - clamp01(k * 1.25)) ** 2; pitch = -0.08 * (1 - k); roll = (1 - k) * 2; }
  // side on behind him (so a camera in front sees it), nose to his right, the door right behind him
  const PS = 0.5; em.L((DOOR - x) * PS, 0, -2.9, pl.position); pl.position.y = K.floorY(pl.position.x, pl.position.z) + y * PS * s; pl.rotation.set(0, r.yaw - Math.PI / 2, 0); pl.rotateX(-pitch); pl.scale.setScalar(PS * s);
  for (const w of pl.userData.wheels) w.rotation.x = -roll * 12;
  for (const o of pl.children) if (o.name === 'fan') o.rotation.z = t * 40;
  const st = pl.getObjectByName('stairs'); st.visible = (t > 2.4 && t < 3.9) || t > 7.9;
  for (let i = 0; i < 10; i++) { const tx = em.prop('cf' + i, () => new THREE.Sprite(confettiMat())), k = (t * 0.55 + hash(i + 20)) % 1, a = 0.75 + (2 * Math.PI - 1.5) * (i + 0.5) / 10, rr = 0.6 + 0.45 * hash(i + 30);      // (round him, none in front of him)
    tx.visible = t > 8.3; em.L(Math.sin(a) * rr + Math.sin(k * 9 + i) * 0.08, 0, Math.cos(a) * rr, tx.position); tx.position.y = K.floorY(tx.position.x, tx.position.z) + (2.3 - k * 1.9) * s; tx.scale.set(0.14 * s, 0.093 * s, 1); }
  // gone in a puff at the steps, back in one
  const pf = em.prop('poof', () => K.makePuff(8)); K.late(em, () => { K.drawPuff(pf, r.pos('chest', _v3), t < 6 ? lin(t, 3.6, 4.05) : lin(t, 8.22, 8.7), 0.55 * s); });
  // ...with his new hairline
  grafts(em, t > 8.3 ? Math.min(1, (t - 8.3) / 0.2) : 0);
  em.at(t, 0.3, 'a', () => em.say(' MY FLIGHT\'S IN, LADS', null, 'plane')); em.at(t, 2.6, 'b', () => em.say('ISTANBUL, HERE I COME!'));
  em.at(t, 3.9, 'c', () => em.say('', null, 'plane')); em.at(t, 5.6, 'd', () => em.say('...TWO WEEKS LATER...'));
  em.at(t, 8.4, 'e', () => em.say('I\'M BACK! TEŞEKKÜRLER TURKEY!', null, 'fanfare'));
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.0), K.talk(t, 2.6, 1.0), K.talk(t, 8.4, 1.1), 0.3 * cheer), brow: 0.5 });
  return { hand: gone ? {} : { L: 'open', R: K.GRIP.pole }, spin: t < 8.3 ? Math.PI * ramp(t, 2.85, 3.3) : 0 };
}

// ---------------------------------------------------------------- HAIR IN THE WIND
// a graft: a little plug of scalp with a tuft of hair on it (one shape for all of them)
const tuftGeo = () => K.vcGeo('ben_tuft', () => { const p = [], R = K.rnd(17);
  p.push(part(new THREE.CylinderGeometry(0.011, 0.012, 0.004, 10), 0xd8a088));
  for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, rr = R() * 0.008; p.push(part(new THREE.CylinderGeometry(0.0009, 0.0013, 0.026 + R() * 0.014, 3), [0x2a1a10, 0x3a2416, 0x22140c][i % 3], [Math.cos(a) * rr, 0.015, Math.sin(a) * rr], [(R() - 0.5) * 0.7, 0, (R() - 0.5) * 0.7])); }
  return p; });
const N_TUFT = 12, TUFTS = Array.from({ length: N_TUFT }, (_, i) => { const th = (hash(i) - 0.5) * 2.0, ph = 0.62 + hash(i + 7) * 0.8;
  return { th, ph, q: new THREE.Quaternion().setFromUnitVectors(Y, scalpN(th, ph)) }; });
// bald: his scalp, shiny, over the top of his head (what's left: the sides and the back, low down). Its bottom edge
// tucks in onto his forehead's skin, so the bald dome rises out of his face rather than sitting on his quiff
const BALD = (th) => 0.47 + 0.17 * Math.sin(th) ** 2 + 0.04 * (1 - Math.cos(th));
const baldGeo = (H) => K.geo('ben_bald' + H.key, () => { const NT = 40, NK = 10, pos = [], idx = [];
  for (let i = 0; i <= NT; i++) { const th = -Math.PI + 2 * Math.PI * i / NT, p0 = BALD(th); for (let j = 0; j <= NK; j++) { const p = j ? scalp(H, th, p0 + (Math.PI / 2 - p0) * (j - 1) / (NK - 1), _v, 0.005) : scalp(H, th, p0 - 0.1, _v, 0.001); pos.push(p.x, p.y, p.z); } }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NK; j++) { const a = i * (NK + 1) + j, b = a + NK + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const baldMat = (em) => { const c = em.skin ? em.skin() : new THREE.Color(0xe2b08c);      // (his own skin, lit as his body is, with a shine)
  return K.phong('ben_bald' + c.getHexString(), { color: c.clone().multiplyScalar(0.8), emissive: c.clone().multiplyScalar(0.06), shininess: 70, specular: 0x4a4a4a }); };
const streakGeo = () => K.geo('ben_streak', () => new THREE.PlaneGeometry(0.7, 0.012));
const streakMat = () => K.once('ben_streakM', () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
export function windy(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.0, H = headOf(em);
  // 0-0.6 proud (a hand through his hair); 0.6 the gust: the grafts lift off one by one and blow away, his hair going
  // with them (bald by 2.0); 1.5 both hands on his head; 2.4 after them, grabbing at the air; it's back as it ends
  const gust = ramp(t, 0.6, 1.1), horror = ramp(t, 1.5, 1.75) * (1 - ramp(t, 2.3, 2.55)), chase = ramp(t, 2.35, 2.7) * (1 - ramp(t, D - 0.5, D - 0.2)), proud = 1 - ramp(t, 0.55, 0.8);
  const bald = ramp(t, 0.9, 2.0) * (1 - ramp(t, D - 0.55, D - 0.15));
  if (chase > 0.01) em.walkLegs(t, 2.6, 0.5 * chase); else em.legsStand(0.14, 0.05 + 0.1 * horror);
  P.chest.setFromAxisAngle(X, -0.08 * proud + 0.12 * horror - 0.1 * chase).multiply(_q.setFromAxisAngle(Z, 0.1 * gust * Math.sin(t * 6) * (1 - chase)));
  P.head.setFromAxisAngle(X, -0.12 * proud + 0.3 * horror - 0.45 * chase).multiply(_q.setFromAxisAngle(Y, 0.4 * Math.sin(t * 3.1) * chase));
  // arms: proud (a hand through his hair), then both hands flat on his head, then grabbing up and forwards at the air
  em.standArms('R', -1, mixv([0.3, -0.85, 0.2], [0.4, 0.75 + Math.sin(t * 8) * 0.2, 0.5], chase), mixv([0.25, -0.8, 0.4], [0.2, 0.9, 0.4], chase));
  em.standArms('L', 1, mixv([0.28, -0.9, 0.15], [0.4, 0.5 + Math.cos(t * 8) * 0.2, 0.6], chase), mixv([0.2, -0.9, 0.3], [0.2, 0.8, 0.5], chase));
  const proudK = proud * ramp(t, 0.02, 0.15), handR = Math.max(horror, proudK), along = {}, back = {};
  if (proudK > 0.01) { const u = ss((t - 0.1) / 0.45), pp = 0.55 + u * 1.25, pt = pp <= Math.PI / 2 ? onHead(em, -0.3, pp, 0.006, _v) : onHead(em, -Math.PI + 0.3, Math.PI - pp, 0.006, _v);      // (one hand back through it, front to back)
    along.R = mixv([0.05, 0.82, -0.57], [0.05, -0.3, -0.95], u); back.R = mixv([-0.25, 0.55, 0.8], [-0.25, 0.95, -0.3], u);
    K.reach(em, 'R', pt, [0.0, -0.02, -0.085], along.R, back.R, K.dirW(em, -1, -0.15, 0.25, _v4), proudK); }
  if (horror > 0.01) for (const [S, sx] of [['R', -1], ['L', 1]]) { const pt = onHead(em, sx * 0.8, 0.95, 0.006, _v);      // (both hands flat on his head, elbows out)
    along[S] = [-sx * 0.3, 0.5, -0.55]; back[S] = [sx * 0.8, 0.55, 0.0];
    K.reach(em, S, pt, [0.0, -0.02, -0.085], along[S], back[S], K.dirW(em, sx, 0.15, 0.1, _v4), horror); }
  // bald: his scalp comes up through his hair (the top first), and goes back as it ends
  const cap = em.prop('bald', () => K.mesh(baldGeo(H), baldMat(em))); cap.geometry = baldGeo(H);
  cap.visible = bald > 0.02; cap.userData.k = 0.9 + 0.1 * bald; if (cap.visible) K.wear(em, cap, 'head', 0, -0.006 * (1 - bald), 0);
  // the grafts: each lifts off his scalp, then off with the wind (to his right, and up), tumbling; gone by the end
  for (let i = 0; i < N_TUFT; i++) { const tf = em.prop('tuft' + i, () => K.mesh(tuftGeo(), K.VC())), T = TUFTS[i], k = (t - 0.75 - i * 0.11) / 2.2;
    tf.visible = t > 0.6 && k < 1 && t < D - 0.2; if (!tf.visible) continue; const kk = Math.max(0, k);
    K.late(em, () => { r.partQuat('head', _q2); r.pos('head', tf.position).add(scalp(H, T.th, T.ph, _v, 0.004).multiplyScalar(s).applyQuaternion(_q2)); tf.quaternion.copy(_q2).multiply(T.q);
      if (kk > 0) { tf.position.add(K.dirW(em, -kk * kk * 2.6 - hash(i + 3) * 0.4 * kk, Math.sin(kk * 7 + i) * 0.12 * kk + kk * 0.9, kk * kk * 0.5 + (hash(i + 5) - 0.5) * 0.6 * kk, _v).multiplyScalar(s));
        tf.quaternion.multiply(_q.setFromEuler(_e.set(kk * 11, kk * 7, kk * 5))); }
      tf.scale.setScalar(s * (1 - 0.3 * kk)); }); }
  // the wind (one see-through material for every streak: each one's fade is in its length)
  for (let i = 0; i < 6; i++) { const w = em.prop('wind' + i, () => K.mesh(streakGeo(), streakMat())), k = (t * 1.4 + i / 6) % 1;
    w.visible = gust > 0.2 && t < D - 0.3; if (!w.visible) continue; em.L(1.6 - k * 3.6, 0, 0.25 + Math.sin(i * 2.3) * 0.35, w.position); w.position.y = K.floorY(w.position.x, w.position.z) + (1.15 + i * 0.16) * s;
    w.rotation.set(0, r.yaw, 0); w.scale.set(s * Math.max(0.05, Math.sin(Math.PI * k)), s, s); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.25, 1.0), K.talk(t, 1.6, 0.8, 0.8), K.talk(t, 2.6, 1.8, 0.7), 0.5 * horror), shut: 0.2 * proud, brow: 0.3 * proud + 0.9 * horror + 0.5 * chase });
  em.at(t, 0.25, 'a', () => em.say('FRESH FROM ISTANBUL. NOT ONE GREY.')); em.at(t, 0.65, 'g', () => em.say('', null, 'gust'));
  em.at(t, 1.6, 'c', () => em.say('...NO. NO NO NO NO.', null, 'boing'));
  em.at(t, 2.6, 'd', () => em.say('MY GRAFTS!! COME BACK!! THAT WAS £2,000!', null, 'sadviolin'));
  const grab = chase > 0.3 ? K.GRIP.claw : 'open';
  return { hand: { L: horror > 0.3 ? K.GRIP.flat : grab, R: handR > 0.3 ? K.GRIP.flat : grab }, along, back };
}
