// AIDAN W's emotes (group B emote overhaul, 2.31.319): THE KNEE, BEARD GROWTH, TROPHY CABINET, OUR YEAR. He's mainly
// the knee and Spurs (the owner). Every prop is built once and shared by every Aidan W (the scarf's shape alone is his
// own: it's worked out each frame from where his hands are); all motion is worked out from t alone (multiplayer:
// everyone plays it from the emote's id and start).
import * as THREE from 'three';
import * as K from './kitb.js';
import * as C from './common.js';
import { part, merge } from '../geo.js';
const { ramp, lin, mixv, outBack, inCubic, X, Y, Z, dirN } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const PALM = [0, -0.025, -0.07], FIST = [0, -0.03, -0.075];
const rotX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];      // (a hand's way, turned with him as he goes over on his back: emotes.js turns his body, not what the emote says)
// a prop stood up along `dir` (world) from `base`, its +z kept as near `fwd` as it can be
function stand(o, base, dir, fwd, sc) { _by.copy(dir).normalize(); _bx.crossVectors(_by, fwd); if (_bx.lengthSq() < 1e-6) _bx.set(1, 0, 0); _bx.normalize(); _bz.crossVectors(_bx, _by);
  o.position.copy(base); o.quaternion.setFromRotationMatrix(_m.makeBasis(_bx, _by, _bz)); o.scale.setScalar(sc); }

// ---------------------------------------------------------------- THE KNEE
// an underarm crutch: two aluminium rails bowed out round the hand grip, a padded top, the grip with its bolt, the leg
// below with its row of adjusting holes, a ridged rubber foot. Its own frame: the foot's tip on the origin, up +y, the
// rails either side of the grip along z
const CR_GRIP = 0.8;
const crutchGeo = () => K.geo('aw_crutch', () => { const p = [], al = 0xc9cdd3, dk = 0x2a2a2a;
  for (const sz of [-1, 1]) p.push(part(K.tube([[0, 0.5, sz * 0.008], [0, 0.6, sz * 0.03], [0, 0.8, sz * 0.043], [0, 1.0, sz * 0.042], [0, 1.16, sz * 0.034], [0, 1.228, sz * 0.03]], 0.0085, 28, 8), al));
  p.push(part(new THREE.CylinderGeometry(0.0105, 0.0105, 0.56, 12), al, [0, 0.29, 0]), part(new THREE.CylinderGeometry(0.0165, 0.0145, 0.06, 14), al, [0, 0.52, 0]));
  for (let i = 0; i < 7; i++) p.push(part(new THREE.CylinderGeometry(0.0032, 0.0032, 0.0225, 8), dk, [0, 0.31 + i * 0.026, 0], [0, 0, Math.PI / 2]));
  p.push(part(new THREE.CylinderGeometry(0.0185, 0.0165, 0.055, 16), dk, [0, 0.0275, 0]));
  for (let i = 0; i < 3; i++) p.push(part(new THREE.TorusGeometry(0.0183, 0.0022, 4, 16), 0x161616, [0, 0.012 + i * 0.013, 0], [Math.PI / 2, 0, 0]));
  p.push(part(new THREE.CylinderGeometry(0.0135, 0.0135, 0.086, 14), dk, [0, CR_GRIP, 0], [Math.PI / 2, 0, 0]));
  for (const sz of [-1, 1]) p.push(part(new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 6), 0x9aa0a6, [0, CR_GRIP, sz * 0.053], [Math.PI / 2, 0, 0]));
  p.push(part(K.rbox(0.05, 0.03, 0.17, 0.012), 0x34373c, [0, 1.245, 0]));
  return merge(p); });
// a hinged knee brace: a royal blue sleeve round the knee, the hole for the kneecap, black straps above and below it
// (grey stitched edges), a metal hinge either side. Its frame: the knee joint on the origin, the shin down -y, the kneecap +z
const braceGeo = () => K.geo('aw_brace', () => { const p = [], R = (y) => 0.071 + 0.05 * y;
  p.push(part(K.lathe([-0.1, -0.05, 0, 0.05, 0.1].map(y => [R(y), y]), 32), 0x2c5ca6));
  for (const y of [-0.075, 0.075]) p.push(part(K.lathe([[R(y) + 0.0005, y - 0.016], [R(y) + 0.0035, y - 0.013], [R(y) + 0.0035, y + 0.013], [R(y) + 0.0005, y + 0.016]], 32), 0x1b1d21));
  for (const y of [-0.075, 0.075]) for (const e of [-1, 1]) p.push(part(new THREE.TorusGeometry(R(y) + 0.0038, 0.0009, 3, 28), 0x7c8187, [0, y + e * 0.0135, 0], [Math.PI / 2, 0, 0]));
  p.push(part(new THREE.TorusGeometry(0.023, 0.0055, 8, 22), 0x1f4683, [0, 0.004, R(0) + 0.001]), part(new THREE.CircleGeometry(0.0185, 18), 0x14294d, [0, 0.004, R(0) - 0.002]));
  for (const sx of [-1, 1]) { p.push(part(K.rbox(0.008, 0.19, 0.016, 0.003), 0x8d939a, [sx * (R(0) + 0.004), 0, 0]), part(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 18), 0x7f858c, [sx * (R(0) + 0.008), 0, 0], [0, 0, Math.PI / 2]));
    for (const y of [-0.07, 0.07]) p.push(part(new THREE.CylinderGeometry(0.003, 0.003, 0.004, 8), 0x6d7278, [sx * (R(y) + 0.009), y, 0], [0, 0, Math.PI / 2])); }
  return merge(p); });
const FOOT = (sx) => [sx * 0.34, 0.2], ARMPIT = (sx) => [-sx * 0.045, -0.085, -0.015], ARM0 = (sx) => [sx * 0.155, 1.275, -0.035];
const FALLTO = (sx) => sx > 0 ? [0.85, 0, -0.5] : [-0.9, 0, 0.45];      // (which way each crutch goes over: the slipping one out in front)
const G_AL = [0, -1, 0.08], G_BK = (sx) => [sx, 0.05, 0];
const T_SLIP = 2.55, T_LET = 2.8, T_DOWN = 3.15;
const KR_AL = [0.05, 0.4, 0.92], KR_BK = [-1, 0, 0.05], KL_AL = [-0.95, -0.1, 0.2], KL_BK = [0.05, 0.72, 0.7];      // (his hands round the knee, as he'd be stood up)
const _f = new THREE.Vector3(), _d0 = new THREE.Vector3(), _ax = new THREE.Vector3();
export function knee(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 6.0, yaw = r.yaw;
  // hop... hop... on the crutches, the bad knee (his right) bent up behind him in its brace; 2.55 the right crutch slips
  // out, he wobbles, lets go and goes over backwards; the crutches clatter down either side; on his back, both hands
  // round the knee, rocking
  const fall = ramp(t, T_LET - 0.05, T_DOWN), slip = inCubic(lin(t, T_SLIP, T_LET + 0.05)), hk = 1 - ramp(t, T_LET - 0.05, T_LET + 0.1), lieT = t - T_DOWN;
  const hop = t < T_SLIP ? Math.max(0, Math.sin(t * 6.5)) : 0, wob = Math.sin((t - T_SLIP) * 22) * 0.07 * ramp(t, T_SLIP, T_SLIP + 0.1) * (1 - fall);
  const kl = ramp(t, T_DOWN + 0.05, T_DOWN + 0.45) * (1 - ramp(t, D - 0.55, D - 0.15)), rock = lieT > 0 ? Math.sin(lieT * 5) * 0.07 * kl : 0;
  if (fall < 0.5) { const b = 1 - hop; r.aim('uLegL', 0.08, -1, 0.03 + 0.05 * b); r.aim('lLegL', 0.06, -1, -0.04 - 0.08 * b); r.aim('uLegR', -0.1, -0.95, 0.3); r.aim('lLegR', -0.06, -0.5, -0.86); }
  else { const u = mixv([-0.08, -0.45, 0.89], [-0.08, 0.32, 0.94], kl), l = mixv([-0.05, -0.75, -0.66], [-0.05, -0.95, -0.3], kl); r.aim('uLegR', ...u); r.aim('lLegR', ...l); r.aim('uLegL', 0.08, -1, 0.12); r.aim('lLegL', 0.06, -1, 0.05); }
  P.chest.setFromAxisAngle(X, (0.16 + 0.06 * hop) * (1 - fall) + (0.3 + 0.3 * kl) * fall).multiply(_q.setFromAxisAngle(Z, wob));
  P.head.setFromAxisAngle(X, 0.1 * (1 - fall) + 0.5 * ramp(t, T_DOWN, T_DOWN + 0.4)).multiply(_q.setFromAxisAngle(Y, lieT > 0 ? 0.15 * Math.sin(lieT * 3) : 0));
  const bob = (t < T_SLIP ? 0.035 * s * hop : 0) - 0.78 * s * fall, flip = -Math.PI / 2 * fall + rock;
  for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, mixv([0.2, -0.95, 0.15], [0.55, 0.75, -0.2], fall), mixv([0.15, -0.9, 0.35], [0.3, 0.8, 0.2], fall));
  // the crutches: stood on their feet, their tops in his armpits (hands on the grips); let go, over sideways about the
  // foot, a bounce, flat on the floor
  const fw = K.facing(em, _f), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const c = em.prop('crutch' + S, () => K.mesh(crutchGeo(), K.VCP(70, 0x777777))); c.visible = t < D - 0.15;
    const sl = sx < 0 ? slip : 0, fz = FOOT(sx), F = K.onFloor(em, fz[0] + sx * 0.32 * sl, fz[1] + 0.3 * sl, _v2), sc = s * k;
    if (t < T_LET) { const T = K.shoulder(em, S, bob, _v3).add(K.dirW(em, ...ARMPIT(sx), _v4).multiplyScalar(s)); stand(c, F, T.sub(F), fw, sc); }
    else { const a0 = ARM0(sx), A = K.at(em, a0[0], a0[1], a0[2], _v3), d0 = _d0.subVectors(A, F).normalize(), h = K.dirW(em, ...FALLTO(sx), _v4).normalize();
      const pm = Math.acos(Math.max(-1, Math.min(1, d0.dot(h)))), u = lin(t, T_LET, T_LET + 0.5), ph = pm * u * u - (u >= 1 ? 0.12 * K.bounces(lin(t, T_LET + 0.5, T_LET + 0.95), 2, 0.35) : 0);
      _ax.crossVectors(d0, h).normalize(); F.y += 0.034 * s * Math.min(1, ph / pm); stand(c, F, d0.applyAxisAngle(_ax, ph), fw, sc); }
    if (hk > 0) K.reach(em, S, _v.set(0, CR_GRIP * sc, 0).applyQuaternion(c.quaternion).add(c.position), FIST, G_AL, G_BK(sx), K.dirW(em, sx * 0.7, 0, -0.7, _v4), hk, bob); }
  // the brace, on his right knee all the way through
  const br = em.prop('brace', () => K.mesh(braceGeo(), K.VCP(18, 0x222222))); br.visible = t < D - 0.1; br.userData.k = Math.max(0.01, outBack(lin(t, 0, 0.25)) * (1 - lin(t, D - 0.35, D - 0.1)));
  { const ld = r.parts.lLegR.def; K.wear(em, br, 'lLegR', (ld.a.x - ld.center.x) / s, (ld.a.y - ld.center.y) / s, (ld.a.z - ld.center.z) / s); }
  // on his back, curled up round it: his right hand round the outside of the knee (fingers over the top), his left over
  // the kneecap
  if (kl > 0) { const kn = K.kneeFK(em, 'R', bob, _v5);
    K.reach(em, 'R', _v.set(-0.07, 0.01, 0.0).multiplyScalar(s).applyAxisAngle(UP, yaw).add(kn), PALM, KR_AL, KR_BK, K.dirW(em, -0.9, 0.1, -0.4, _v4), kl, bob);
    K.reach(em, 'L', _v.set(0.0, 0.045, 0.045).multiplyScalar(s).applyAxisAngle(UP, yaw).add(kn), PALM, KL_AL, KL_BK, K.dirW(em, 0.9, 0.2, -0.2, _v4), kl, bob); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 0.8, 0.35), K.talk(t, T_SLIP + 0.05, 0.5, 0.8), K.talk(t, 3.6, 1.6, 0.85), 0.3 * kl), shut: 0.75 * kl, brow: lieT > 0 ? -0.9 * kl : t > T_SLIP ? 1.0 : -0.3 });
  em.at(t, 0.3, 'a', () => em.say('*HOBBLE* *HOBBLE*')); em.at(t, T_SLIP + 0.05, 'b', () => em.say('WHOA—', null, 'boing')); em.at(t, T_DOWN, 'c', () => em.say('', null, 'thud'));
  em.at(t, T_LET + 0.5, 'e', () => em.say('', null, 'clack')); em.at(t, 3.6, 'd', () => em.say('ARGH! THE KNEE! IT\'S GONE AGAIN!', null, 'sadviolin'));
  const out = { bob, flip, full: true };
  if (hk > 0.5) Object.assign(out, { hand: { L: K.GRIP.pole, R: K.GRIP.pole }, along: { L: G_AL, R: G_AL }, back: { L: G_BK(1), R: G_BK(-1) } });
  else if (kl > 0.5) Object.assign(out, { hand: { L: K.GRIP.claw, R: K.GRIP.claw }, along: { L: rotX(KL_AL, flip), R: rotX(KR_AL, flip) }, back: { L: rotX(KL_BK, flip), R: rotX(KR_BK, flip) } });
  else out.hand = { L: 'open', R: 'open' };
  return out;
}

// ---------------------------------------------------------------- BEARD GROWTH
// his beard grows out of the one he's got, in its gingery browns. Round his jaw and chin, the moustache, up to his
// sideburns: made off his own face (the skin there, pushed out from inside his jaw: a little at the cheeks, most at the
// chin; a hairy edge; not over his lips), out from under the skin as it grows. Then the long part off his chin, down
// over his chest and belly: shaped each frame round him as he is (his belly too, however big it's got)
const BEARD = [0xb8a898, 0xd8ccc0, 0xf0e8e0, 0xffffff];      // (tints on top of the picture's browns: a lock a bit darker or lighter)
const curlNoise = (x, y, z, f) => Math.sin(x * f + 1.3 * Math.sin(y * f * 0.7)) * Math.sin(y * f * 1.1 + z * f * 0.6) * Math.sin(z * f + x * 0.8 * f);
const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const _hA = new THREE.Color(BEARD[1]), _hB = new THREE.Color(BEARD[3]), _hC = new THREE.Color(BEARD[0]);
function hairColour(col, n, i) { return col.copy(_hA).lerp(n > 0 ? _hB : _hC, Math.min(1, Math.abs(n) * 1.3)).offsetHSL(0, 0, ((i * 7919) % 13) / 13 * 0.04 - 0.02); }
// hair: wavy strands top to bottom, all the browns (it tiles both ways)
const strandTex = () => K.tex('aw_strands', 256, 256, (c, w, h) => { c.fillStyle = '#7a4426'; c.fillRect(0, 0, w, h); const R = K.rnd(5), cols = ['#4a2310', '#5e2f16', '#7a4424', '#93552c', '#a8693a', '#c08050'];
  for (let i = 0; i < 1100; i++) { const x0 = R() * w, f = 2 * Math.PI * (1 + Math.floor(R() * 3)) / h, ph = R() * 6.3, amp = 1 + R() * 3.5; c.strokeStyle = cols[Math.floor(R() * cols.length)]; c.globalAlpha = 0.4 + R() * 0.55; c.lineWidth = 0.7 + R() * 1.4;
    for (const o of [-w, 0, w]) { if ((o < 0 && x0 < w - amp - 2) || (o > 0 && x0 > amp + 2)) continue; c.beginPath(); for (let y = 0; y <= h; y += 8) { const x = x0 + o + Math.sin(y * f + ph) * amp; y ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }      // (again past an edge only if it crosses it)
  c.globalAlpha = 1; }, { repeat: [1, 1] });
const beardMat = () => K.lamb('aw_beardM', { map: strandTex(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
// how much of a place on his head is beard (0-1; the head's frame, per 1.68m; m: his mouth's height)
function beardZone(x, y, z, m) { const ax = Math.abs(x);
  const top = ax >= 0.072 ? -0.015 : ax > 0.034 ? m + 0.026 + (-0.015 - m - 0.026) * Math.pow((ax - 0.034) / 0.038, 0.8) : m + 0.024 + 0.002 * ax / 0.034;
  const lips = (x / 0.027) ** 2 + ((y - m) / 0.0115) ** 2, ear = y > -0.07 ? K.ramp(ax, 0.084, 0.078) : 1;
  return K.ramp(z, -0.016, 0.002) * K.ramp(y, top + 0.004, top - 0.004) * K.ramp(lips, 0.85, 1.3) * K.ramp(y, -0.163, -0.153) * ear; }
const C_JAW = [0, -0.085, 0];      // (inside his jaw: the beard grows out from here)
function jawGeo(em) { const r = em.c.rag, src = r.mesh && r.mesh.geometry; if (!src || !src.index || !r.parts.head) return null;
  return K.geo('aw_beardJaw_' + src.attributes.position.count, () => { const P = src.attributes.position, N = src.attributes.normal, I = src.index, n = P.count, hd = r.parts.head.def, k = (r.height || 1.68) / 1.68, m = K.faceOf(em).mouth;      // (every body of his has its own copy of his model: keyed by the model, not the copy)
    const si = src.attributes.skinIndex, sw = src.attributes.skinWeight, hi = r.defs ? r.defs.findIndex(d => d.name === 'head') : -1, ni = r.bones ? r.bones.findIndex(b => b.name === 'neck') : -1;      // (his chin is on the neck's bones)
    const headShare = (i) => { if (!si || !sw || hi < 0 || !r.coarseOf) return 1; let t = 0; for (let j = 0; j < 4; j++) { const c = r.coarseOf(si.getComponent(i, j)); if (c === hi || c === ni) t += sw.getComponent(i, j); } return t; };
    const W = new Float32Array(n).fill(-1), rel = (i, o) => o.set((P.getX(i) - hd.center.x) / k, (P.getY(i) - hd.center.y) / k, (P.getZ(i) - hd.center.z) / k);
    for (let i = 0; i < n; i++) { rel(i, _v); if (_v.y < -0.175 || _v.y > 0.002 || _v.z < -0.03 || Math.abs(_v.x) > 0.11) continue; W[i] = beardZone(_v.x, _v.y, _v.z, m) * K.ramp(headShare(i), 0.45, 0.8); }
    const map = new Int32Array(n).fill(-1), tri = []; let nv = 0;
    for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (W[a] < 0 || W[b] < 0 || W[c] < 0 || Math.max(W[a], W[b], W[c]) < 0.02) continue;
      for (const q of [a, b, c]) { if (map[q] < 0) map[q] = nv++; tri.push(map[q]); } }
    const p0 = new Float32Array(nv * 3), p1 = new Float32Array(nv * 3), n0 = new Float32Array(nv * 3), col = new Float32Array(nv * 4), uv = new Float32Array(nv * 2), cc = new THREE.Color();
    for (let i = 0; i < n; i++) { const j = map[i]; if (j < 0) continue; rel(i, _v); const { x, y, z } = _v, w = Math.max(0, W[i]);
      // which way it grows: out from inside his jaw (so it never folds over itself), a little along the skin
      _v2.set(x - C_JAW[0], y - C_JAW[1], z - C_JAW[2]).normalize().multiplyScalar(0.65); _v3.set(N.getX(i), N.getY(i), N.getZ(i)); _v2.addScaledVector(_v3, 0.35).normalize();
      const lips = (x / 0.027) ** 2 + ((y - m) / 0.0115) ** 2, nn = curlNoise(x, y, z, 210);
      const T = (0.009 + 0.014 * K.ramp(y, m + 0.02, m - 0.035)) * (y > m + 0.008 && Math.abs(x) < 0.036 ? 1.2 : 1) * (0.55 + 0.45 * K.ramp(lips, 1.2, 2.8)) * Math.pow(w, 0.6) * (1 + 0.28 * nn);
      p0.set([x - _v2.x * 0.002, y - _v2.y * 0.002, z - _v2.z * 0.002], j * 3);      // (to begin with: just under his skin)
      p1.set([x + _v2.x * (0.0012 + T), y + _v2.y * (0.0012 + T), z + _v2.z * (0.0012 + T)], j * 3); n0.set([_v3.x, _v3.y, _v3.z], j * 3);
      hairColour(cc, nn, i); col.set([cc.r, cc.g, cc.b, Math.min(1, Math.max(0, w + 0.34 * (hash(x * 50, y * 50, z * 50) - 0.5)))], j * 4); uv.set([Math.atan2(x, z + 0.02) * 1.6, y * 7], j * 2); }
    const g = new THREE.BufferGeometry(); g.setIndex(tri); g.setAttribute('position', new THREE.BufferAttribute(p1, 3)); g.computeVertexNormals(); const n1 = g.attributes.normal.array.slice();
    g.setAttribute('position', new THREE.BufferAttribute(p0, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n0, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.morphAttributes.position = [new THREE.BufferAttribute(p1, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(n1, 3)]; g.computeBoundingSphere(); return g; }); }
// the front of his body (bind pose, the chest's frame, per 1.68m): 1cm steps down from just under his chin; with his
// belly's swell (the fat morph) as well
const _bodies = new Map(), BY0 = 0.2, BN = 80;
function bodyOf(em) { const r = em.c.rag, src = r.mesh && r.mesh.geometry; if (!src || !r.parts.chest) return null; const key = src.attributes.position.count; let b = _bodies.get(key); if (b) return b;
  const P = src.attributes.position, M = src.morphAttributes.position && src.morphAttributes.position[0], rl = src.morphTargetsRelative, cd = r.parts.chest.def, k = (r.height || 1.68) / 1.68;
  const Z0 = new Float32Array(BN).fill(-1), Z1 = new Float32Array(BN).fill(-1);
  for (let i = 0; i < P.count; i++) { const x = (P.getX(i) - cd.center.x) / k; if (Math.abs(x) > 0.1) continue; const bi = Math.round((BY0 - (P.getY(i) - cd.center.y) / k) * 100); if (bi < 0 || bi >= BN) continue;
    const z = (P.getZ(i) - cd.center.z) / k, z1 = M ? (rl ? z + M.getZ(i) / k : (M.getZ(i) - cd.center.z) / k) : z; if (z > Z0[bi]) Z0[bi] = z; if (z1 > Z1[bi]) Z1[bi] = z1; }
  for (const Z of [Z0, Z1]) { for (let i = 0; i < BN; i++) if (Z[i] < -0.5) Z[i] = Math.max(Z[Math.max(0, i - 1)], Z[Math.min(BN - 1, i + 1)]); const c = Z.slice(); for (let i = 0; i < BN; i++) Z[i] = Math.max(c[Math.max(0, i - 1)], c[i], c[Math.min(BN - 1, i + 1)]); }
  b = { Z0, Z1 }; _bodies.set(key, b); return b; }
function bodyZ(B, y, fat) { if (!B) return -1; const f = Math.max(0, Math.min(BN - 1.001, (BY0 - y) * 100)), i = Math.floor(f), u = f - i; if (y > BY0) return -1;
  const a = B.Z0[i] + (B.Z0[i + 1] - B.Z0[i]) * u, b = B.Z1[i] + (B.Z1[i + 1] - B.Z1[i]) * u; return a + (b - a) * Math.min(1.5, fat); }
const smax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;
// the long part: rows down it; round each, the front (rounded, its locks rippling) and the flat back on him
const LR = 22, LF = 12, LB = 6, LN = LF + LB + 1;
function longMesh() { const g = new THREE.BufferGeometry(), n = LR * LN, idx = [], col = new Float32Array(n * 4), uv = new Float32Array(n * 2), c = new THREE.Color();
  for (let i = 0; i < LR - 1; i++) for (let j = 0; j < LN - 1; j++) { const a = i * LN + j, b = a + 1, d = a + LN, e = d + 1; idx.push(a, d, b, b, d, e); }
  for (let i = 0; i < LR; i++) for (let j = 0; j < LN; j++) { const q = i * LN + j; hairColour(c, Math.sin(j * 2.3 + i * 0.7) * Math.cos(i * 1.3 - j), q);
    col.set([c.r, c.g, c.b, i < LR - 1 ? 1 : 0.1 + 0.8 * hash(j % (LN - 1), 3, 7)], q * 4); uv.set([j / (LN - 1) * 2.2, i / (LR - 1) * 3.2], q * 2); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return new THREE.Mesh(g, beardMat()); }
// its row i: how far down (y), half its width, how thick, where its back is (z, the chest's frame)
const ROW = { y: 0, hw: 0, th: 0, zb: 0 };
function rowAt(i, L, g, A, B, fat, zPrev) { const v = i / (LR - 1), y = A.y - v * L;
  ROW.y = y; ROW.hw = (0.058 + 0.042 * g * Math.sin(Math.PI * Math.min(1, v * 1.2))) * (1 - 0.78 * Math.pow(v, 2.4)); ROW.th = (0.032 + 0.03 * g * Math.sin(Math.PI * v * 0.9)) * (1 - 0.6 * Math.pow(v, 3));
  const bz = bodyZ(B, y, fat), zh = A.z - 0.028; ROW.zb = Math.max(zPrev, bz < -0.5 ? zh : smax(zh, bz + 0.013, 0.03)); return ROW; }      // (it hangs: never tucks back in under his belly)
const _A = new THREE.Vector3(), _cq = new THREE.Quaternion(), _cqi = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _cp = new THREE.Vector3();
function shapeLong(em, lm, L, g, t) { const r = em.c.rag, s = K.kH(em), B = bodyOf(em), fat = (r.mesh && r.mesh.morphTargetInfluences && r.mesh.morphTargetInfluences[0]) || 0;
  r.partQuat('chest', _cq); r.pos('chest', _cp); _cqi.copy(_cq).invert(); r.partQuat('head', _hq);
  r.pos('head', _A).add(_v.set(0, -0.125 * s, 0.062 * s).applyQuaternion(_hq)).sub(_cp).applyQuaternion(_cqi).divideScalar(s);      // (under his chin, inside the beard there)
  const pos = lm.geometry.attributes.position, a = pos.array; let zp = -1;
  for (let i = 0; i < LR; i++) { const R = rowAt(i, L, g, _A, B, fat, zp), v = i / (LR - 1), sw = Math.sin(t * 2.1) * 0.012 * v * v * g; zp = R.zb;
    for (let j = 0; j < LN; j++) { const jj = j % (LN - 1); let x, z;
      if (jj <= LF) { const sx = -1 + 2 * jj / LF; x = sx * R.hw + Math.sin(i * 1.7 + jj * 2.1) * 0.003 * v; z = R.zb + R.th * Math.sqrt(Math.max(0, 1 - sx * sx)) + 0.004 * Math.sin(sx * 11 + i * 0.9) * (1 - sx * sx); }
      else { const sx = 1 - 2 * (jj - LF) / LB; x = sx * R.hw * 0.94; z = R.zb; }
      _v.set(x + sw, R.y, z).multiplyScalar(s).applyQuaternion(_cq).add(_cp); a.set([_v.x, _v.y, _v.z], (i * LN + j) * 3); } }
  pos.needsUpdate = true; lm.geometry.computeVertexNormals(); lm.geometry.computeBoundingSphere(); lm.position.set(0, 0, 0); lm.quaternion.identity(); lm.scale.setScalar(1); }
// where his palm goes on the front of it: u 0 at his chin, 1 at the end
function strokeAt(em, u, L, g, off, out) { const r = em.c.rag, F = K.faceOf(em), yc = F.mouth - 0.032, d = u * (L + 0.03);
  if (d < 0.03 || !r.parts.chest) return K.onHead(em, -0.004, yc - d * 0.6, F.z(yc) + 0.004 + 0.022 * g + 0.016 + off, out);
  const hd = r.parts.head.def, cd = r.parts.chest.def, k = (r.height || 1.68) / 1.68, A = _v6.set((hd.center.x - cd.center.x) / k, (hd.center.y - cd.center.y) / k - 0.125, (hd.center.z - cd.center.z) / k + 0.062);
  const i = Math.min(LR - 1, (d - 0.03) / Math.max(0.01, L) * (LR - 1)), B = bodyOf(em), fat = (r.mesh && r.mesh.morphTargetInfluences && r.mesh.morphTargetInfluences[0]) || 0;
  let zp = -1; for (let q = 0; q <= Math.floor(i); q++) zp = rowAt(q, L, g, A, B, fat, zp).zb; const R = rowAt(i, L, g, A, B, fat, zp);
  return K.onBody(em, 'chest', -0.004, R.y, R.zb + R.th + 0.016 + off, out); }
function beardMesh(em) { const g = new THREE.Group(), j = jawGeo(em); if (j) g.add(K.mesh(j, beardMat(), 'jaw')); return g; }
export function beard(em, t) {
  const r = em.c.rag, P = r.pose, D = em.dur || 6.4;
  // stroking his chin as it comes through, then down the beard as it grows (in spurts), longer and bushier, to his belly;
  // 4.4 fists on his hips, chest out, admiring it
  const grow = K.ss(ramp(t, 0.5, 4.3)), proud = ramp(t, 4.4, 4.8) * (1 - ramp(t, D - 0.5, D - 0.15)), g = Math.min(1, grow + Math.max(0, Math.sin(t * 9)) * 0.03 * (grow > 0 && grow < 1 ? 1 : 0));
  const L = 0.02 + g * 0.48, on = ramp(t, 0.05, 0.4) * (1 - proud), ph = ((t + 0.25) / 1.35) % 1, down = ph < 0.62, u = down ? K.ss(ph / 0.62) : 1 - K.ss((ph - 0.62) / 0.38);
  em.legsStand(0.12 + proud * 0.06); P.chest.setFromAxisAngle(X, -0.12 * proud); P.head.setFromAxisAngle(X, 0.1 * (1 - proud) - 0.22 * proud + Math.sin(t * 2) * 0.03).multiply(_q.setFromAxisAngle(Y, Math.sin(t * 1.3) * 0.25 * proud));
  em.standArms('L', 1, [0.3, -0.85, 0.25], [0.1, -0.7, 0.5]); em.standArms('R', -1, [0.3, -0.85, 0.25], [0.1, -0.7, 0.5]);
  // the beard: the part round his face out of his skin; the long part down him
  const bd = em.prop('beard', () => beardMesh(em)); bd.visible = t < D - 0.1; bd.userData.k = 1;
  let jaw = bd.getObjectByName('jaw'); if (!jaw) { const j = jawGeo(em); if (j) { jaw = K.mesh(j, beardMat(), 'jaw'); bd.add(jaw); } }
  if (jaw && jaw.morphTargetInfluences) jaw.morphTargetInfluences[0] = g * (1 - ramp(t, D - 0.45, D - 0.12));
  K.wear(em, bd, 'head', 0, 0, 0);
  const lm = em.prop('beardLong', longMesh), out = 1 - ramp(t, D - 0.45, D - 0.12); lm.visible = g > 0.03 && t < D - 0.1 && !!bodyOf(em);
  if (lm.visible) K.late(em, () => { if (lm.parent) shapeLong(em, lm, 0.02 + (L - 0.02) * out, g * out, t); });
  // his right hand down the front of it (further down the longer it is), the palm on it going down, off it coming back up
  if (on > 0) K.reach(em, 'R', strokeAt(em, u, L, g, down ? 0 : 0.035, _v4), PALM, ST_AL, ST_BK, K.dirW(em, -0.8, -0.4, 0.2, _v5), on);
  if (proud > 0) for (const [S, sx] of [['L', 1], ['R', -1]]) K.reach(em, S, K.onBody(em, 'pelvis', sx * 0.2, 0.1, -0.01, _v), FIST, [-sx * 0.3, -0.6, 0.75], [sx * 0.95, 0.2, 0.2], K.dirW(em, sx, 0.1, -0.3, _v4), proud);
  K.face(em, { jaw: Math.max(K.talk(t, 1.2, 0.9, 0.4), K.talk(t, 2.3, 0.7, 0.4), K.talk(t, 3.3, 0.9, 0.4), K.talk(t, 4.6, 1.2, 0.6)), brow: 0.2 + 0.5 * proud, shut: 0.3 * on * (down ? 1 : 0) });
  em.at(t, 0.3, 'a', () => em.say('*strokes chin*')); em.at(t, 1.2, 'b', () => em.say('NO-SHAVE NOVEMBER...', null, 'grow')); em.at(t, 2.3, 'c', () => em.say('...DECEMBER...', null, 'grow'));
  em.at(t, 3.3, 'd', () => em.say('...THE WHOLE YEAR', null, 'grow')); em.at(t, 4.6, 'e', () => em.say(' BEHOLD. THE BEARD.', null, 'cheer'));
  const hand = { L: proud > 0.5 ? K.GRIP.fist : 'open', R: proud > 0.5 ? K.GRIP.fist : on > 0.5 ? K.GRIP.claw : 'open' };
  return proud > 0.5 ? { hand, along: { L: [-0.3, -0.6, 0.75], R: [0.3, -0.6, 0.75] }, back: { L: [0.95, 0.2, 0.2], R: [-0.95, 0.2, 0.2] } } : on > 0.5 ? { hand, along: { R: ST_AL }, back: { R: ST_BK } } : { hand };
}
const ST_AL = [0.7, -0.62, -0.2], ST_BK = [0.05, 0.25, 1];      // (stroking: his fingers across the front of it and down, the back of his hand out)

// ---------------------------------------------------------------- TROPHY CABINET
// a tall, narrow glass-fronted display cabinet in dark wood (plinth, cornice, THFC TROPHIES on a navy board), its glass
// shelves bare: one small silver cup, 2008, under the cobwebs. Its frame: the floor at its middle, the glass door +z,
// hinged on its +x side (away from him), the knob by him. A tumbleweed rolls out
const CW = 0.62, CH = 1.75, CD = 0.38;
const cabGeo = () => K.geo('aw_cab', () => { const p = [], wd = 0x4a2e1b, dk = 0x23160d, lt = 0x6b4630;
  p.push(part(new THREE.BoxGeometry(CW + 0.04, 0.1, CD + 0.03), dk, [0, 0.05, 0.005]));
  for (const sx of [-1, 1]) p.push(part(new THREE.BoxGeometry(0.03, CH - 0.14, CD), wd, [sx * (CW / 2 - 0.015), 0.1 + (CH - 0.14) / 2, 0]));
  p.push(part(new THREE.BoxGeometry(CW, 0.04, CD), wd, [0, CH - 0.06, 0]), part(new THREE.BoxGeometry(CW + 0.06, 0.05, CD + 0.05), lt, [0, CH - 0.02, 0.01]), part(new THREE.BoxGeometry(CW + 0.03, 0.025, CD + 0.03), wd, [0, CH - 0.055, 0.005]));
  p.push(part(new THREE.BoxGeometry(CW - 0.06, CH - 0.14, 0.015), 0x1d120b, [0, 0.1 + (CH - 0.14) / 2, -CD / 2 + 0.008]), part(new THREE.BoxGeometry(CW - 0.06, 0.02, CD - 0.02), wd, [0, 0.11, 0]));
  for (const y of [0.52, 0.95]) p.push(part(new THREE.BoxGeometry(CW - 0.06, 0.012, CD - 0.06), 0xb9c9cf, [0, y, -0.01]));      // (glass shelves, a hint of green at the edge)
  p.push(part(new THREE.BoxGeometry(CW - 0.06, 0.012, CD - 0.06), 0xb9c9cf, [0, 1.36, -0.01]), part(new THREE.BoxGeometry(CW, 0.13, 0.03), wd, [0, CH - 0.145, CD / 2 - 0.015]));
  // the cup: a little silver one with two handles on a black base, on the middle shelf
  const cup = K.lathe([[0.0001, 0], [0.028, 0], [0.028, 0.018], [0.02, 0.022], [0.007, 0.03], [0.006, 0.055], [0.012, 0.062], [0.03, 0.08], [0.036, 0.11], [0.034, 0.112], [0.0001, 0.1]], 24);
  p.push(part(new THREE.BoxGeometry(0.06, 0.03, 0.06), 0x111111, [0.08, 0.966 + 0.015, -0.03]), part(cup, 0xd9dde2, [0.08, 0.996, -0.03]));
  for (const sx of [-1, 1]) p.push(part(new THREE.TorusGeometry(0.016, 0.0035, 6, 14, Math.PI), 0xd9dde2, [0.08 + sx * 0.034, 1.085, -0.03], [0, 0, -sx * Math.PI / 2]));
  return merge(p); });
const doorGeo = () => K.geo('aw_cabDoor', () => { const p = [], wd = 0x5a3824, W = CW - 0.02, H = CH - 0.32;
  p.push(part(new THREE.BoxGeometry(0.035, H, 0.025), wd, [-0.0175, H / 2, 0]), part(new THREE.BoxGeometry(0.035, H, 0.025), wd, [-W + 0.0175, H / 2, 0]));
  p.push(part(new THREE.BoxGeometry(W, 0.035, 0.025), wd, [-W / 2, 0.0175, 0]), part(new THREE.BoxGeometry(W, 0.035, 0.025), wd, [-W / 2, H - 0.0175, 0]));
  p.push(part(new THREE.SphereGeometry(0.012, 12, 8), 0xc9a24a, [-W + 0.03, H * 0.52, 0.025]), part(new THREE.CylinderGeometry(0.005, 0.006, 0.014, 10), 0xc9a24a, [-W + 0.03, H * 0.52, 0.014], [Math.PI / 2, 0, 0]));
  for (const y of [0.15, H - 0.15]) p.push(part(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 10), 0xc9a24a, [0.002, y, -0.004]));
  return merge(p); });
const glassGeo = () => K.geo('aw_cabGlass', () => new THREE.PlaneGeometry(CW - 0.08, CH - 0.39).translate(-(CW - 0.02) / 2, (CH - 0.32) / 2, 0.002));
const plaqueTex = () => K.tex('aw_thfc', 512, 96, (c, w, h) => { c.fillStyle = '#132257'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a24a'; c.lineWidth = 6; K.rrect(c, 6, 6, w - 12, h - 12, 10); c.stroke();
  K.txt(c, 'THFC TROPHIES', w / 2, h / 2 + 3, 52, '#ffffff', { max: w - 60 }); });
const plaqueGeo = () => K.geo('aw_thfcG', () => new THREE.PlaneGeometry(CW - 0.08, 0.1).translate(0, CH - 0.145, CD / 2 + 0.0015));
const tagGeo = () => K.geo('aw_2008G', () => new THREE.PlaneGeometry(0.05, 0.022).translate(0, 0.981, -0.03 + 0.0305));
const tagTex = () => K.tex('aw_2008', 128, 56, (c, w, h) => { c.fillStyle = '#c9a24a'; c.fillRect(0, 0, w, h); K.txt(c, '2008', w / 2, h / 2 + 2, 40, '#111111'); });
// cobwebs: a web picture (spokes and a spiral, see-through between) in the top corners and over the cup
const webTex = () => K.tex('aw_web', 256, 256, (c, w, h) => { c.strokeStyle = 'rgba(235,235,235,0.95)'; c.lineWidth = 2.2; const cx = 8, cy = 8;
  for (let a = 0; a <= 8; a++) { const t = (a / 8) * Math.PI / 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(t) * 250, cy + Math.sin(t) * 250); c.stroke(); }
  c.lineWidth = 1.6; for (let k = 1; k < 10; k++) { c.beginPath(); for (let a = 0; a <= 8; a++) { const t = (a / 8) * Math.PI / 2, rr = k * 24 + Math.sin(a * 2 + k) * 4 - (a % 2) * 5; const x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } });
const webGeo = () => K.geo('aw_webG', () => { const pl = (w, h, x, y, z, ry, rz) => new THREE.PlaneGeometry(w, h).translate(w / 2, -h / 2, 0).rotateZ(rz).rotateY(ry).translate(x, y, z);
  return merge([pl(0.2, 0.2, -CW / 2 + 0.03, CH - 0.09, -0.06, 0.5, 0), pl(0.2, 0.2, CW / 2 - 0.03, CH - 0.09, -0.06, -0.5, -Math.PI / 2), pl(0.13, 0.13, 0.03, 1.34, 0.0, 0.2, 0), pl(0.12, 0.12, -CW / 2 + 0.03, 0.95, 0.0, 0.7, Math.PI / 2)]); });
function cabMesh() { const g = new THREE.Group(); g.add(K.mesh(cabGeo(), K.VCP(30, 0x333333)), K.mesh(plaqueGeo(), K.lamb('aw_thfcM', { map: plaqueTex() }), 'plq')); const tg = K.mesh(tagGeo(), K.lamb('aw_2008M', { map: tagTex() }), 'tag'); tg.position.x = 0.08; g.add(tg);
  g.add(K.mesh(webGeo(), K.lamb('aw_webM', { map: webTex(), alphaTest: 0.4, side: THREE.DoubleSide })));
  const d = new THREE.Group(); d.name = 'door'; d.position.set(CW / 2 - 0.01, 0.13, CD / 2 + 0.013); d.add(K.mesh(doorGeo(), K.VCP(30, 0x333333)), K.mesh(glassGeo(), K.phong('aw_glass', { color: 0xdcefff, transparent: true, opacity: 0.16, depthWrite: false, shininess: 120, specular: 0xffffff, side: THREE.DoubleSide }))); g.add(d); return g; }
// the tumbleweed: a ball of dry, tangled, thin twigs
const tumbleGeo = () => K.geo('aw_tumble', () => { const p = [], R = K.rnd(7), cols = [0x9c7a4a, 0xb8955e, 0x7d5f36, 0xa88656];
  for (let i = 0; i < 30; i++) { const a = R() * Math.PI * 2, b = Math.acos(2 * R() - 1), rr = i < 22 ? 0.13 + R() * 0.03 : 0.05 + R() * 0.06, pts = [];
    const ax = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), v0 = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
    for (let k = 0; k <= 5; k++) { const v = v0.clone().applyAxisAngle(ax, k * 0.45).multiplyScalar(rr * (1 + Math.sin(k * 2 + i) * 0.08)); pts.push([v.x, v.y, v.z]); }
    p.push(part(K.tube(pts, 0.0032, 10, 3), cols[i % 4])); }
  return merge(p); });
const CAB_AT = [0.57, 0.04];      // (beside him, a touch ahead; the emote camera stands back for it: CHAR_EMOTES cam)
function cabSide(em) { if (em._aws) return em._aws; let pick = 1;
  for (const sd of [1, -1]) { let ok = true; for (const [x, z] of [[0, 0], [-0.3, -0.18], [0.3, -0.18], [-0.3, 0.2], [0.3, 0.2], [0.3, 0.9]]) { K.onFloor(em, sd * (CAB_AT[0] + x), CAB_AT[1] + z, _v); if (!K.roomAt(em, _v.x, _v.z, 0.05, 0.1, 1.6)) { ok = false; break; } } if (ok) { pick = sd; break; } }
  em._aws = pick; em.onStop(() => { em._aws = null; }); return pick; }
export function spurs(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.0, yaw = r.yaw, sd = cabSide(em), S = sd > 0 ? 'L' : 'R';
  // 0.3 "let's have a look at the trophies": he reaches for the knob; 0.8 the door swings open (a puff of dust); peers
  // in; 1.6 a tumbleweed rolls out across the floor in front of him, he watches it go; 2.6 nothing since 2008 (a shrug,
  // palms up), then he slumps, shaking his head
  const reachK = ramp(t, 0.3, 0.75) * (1 - ramp(t, 1.3, 1.65)), open = ramp(t, 0.8, 1.45), peer = ramp(t, 1.2, 1.6) * (1 - ramp(t, 3.2, 3.8)), slump = ramp(t, 3.5, 4.0);
  const watch = ramp(t, 1.8, 2.2) * (1 - ramp(t, 3.4, 3.8)), tw = lin(t, 1.6, 4.4), shrug = ramp(t, 2.65, 2.95) * (1 - ramp(t, 3.55, 3.9)), shake = Math.sin((t - 3.6) * 9) * 0.22 * ramp(t, 3.6, 3.8) * (1 - ramp(t, 4.4, 4.7));
  em.legsStand(0.1); P.chest.setFromAxisAngle(Y, sd * (0.35 * peer + 0.15 * reachK)).multiply(_q.setFromAxisAngle(X, 0.12 * peer + 0.18 * slump));
  P.head.setFromAxisAngle(Y, sd * 0.6 * peer - sd * 0.9 * watch * (tw > 0.4 ? Math.min(1, tw * 1.4) : tw)).multiply(_q.setFromAxisAngle(X, 0.15 + 0.2 * slump)).multiply(_q.setFromAxisAngle(Z, -0.16 * shrug)).multiply(_q.setFromAxisAngle(Y, shake));
  em.standArms('L', 1, [0.25, -0.95, 0.12], [0.15, -0.95, 0.25]); em.standArms('R', -1, [0.25, -0.95, 0.12], [0.15, -0.95, 0.25]);
  const cab = em.prop('cab', cabMesh), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15))); cab.visible = t < D - 0.15;
  K.onFloor(em, sd * CAB_AT[0], CAB_AT[1], cab.position); cab.rotation.set(0, yaw, 0); cab.scale.set(sd * s * k, s * k, s * k);      // (the other way round on his right, hinges on the far side; the writing turned back the right way)
  for (const nm of ['plq', 'tag']) { const o = cab.getObjectByName(nm); if (o) o.scale.x = sd; }
  const door = cab.getObjectByName('door'); if (door) door.rotation.y = open * 1.75;
  // his hand on the knob (it goes round with the door)
  if (reachK > 0) { const a = open * 1.75, kx = -(CW - 0.02) + 0.03, ky = 0.13 + (CH - 0.32) * 0.52, kz = 0.06;      // (the knob on the door, his fist just in front of it)
    const lx = CW / 2 - 0.01 + kx * Math.cos(a) + kz * Math.sin(a), lz = CD / 2 + 0.013 - kx * Math.sin(a) + kz * Math.cos(a);
    _v.set(sd * lx, ky, lz).multiplyScalar(s * k).applyAxisAngle(UP, yaw).add(cab.position);
    K.reach(em, S, _v, FIST, [sd * 0.15, -0.3, 0.94], [-sd * 0.2, 0.95, 0.1], K.dirW(em, sd * 0.8, -0.5, -0.2, _v4), reachK); }
  // dust off the shelves as it opens
  const pf = C.puff(em, 'dust', 10); C.puffAt(pf, _v.set(0, 1.05 * s, (CD / 2 + 0.08) * s).applyAxisAngle(UP, yaw).add(cab.position), 0.55 * s, lin(t, 1.0, 1.9));
  // the shrug: palms up, out at his sides
  if (shrug > 0) for (const [H, sx] of [['L', 1], ['R', -1]]) K.reach(em, H, K.at(em, sx * 0.43, 1.1, 0.3, _v), PALM, SH_AL(sx), SH_BK, K.dirW(em, sx * 0.5, -0.85, -0.25, _v4), shrug);
  // the tumbleweed: off the bottom shelf, out onto the floor, rolling away across in front of him
  const tb = em.prop('tumble', () => K.mesh(tumbleGeo(), K.VC())); tb.visible = t > 1.6 && t < 4.45; tb.userData.k = 1;
  if (tb.visible) { const R0 = 0.166 * s, d = tw * 3.2, ox = sd * CAB_AT[0] - sd * Math.max(0, d - 0.55), oz = CAB_AT[1] + Math.min(d, 0.55) + 0.0;
    const hop = Math.abs(Math.sin(d * 5)) * 0.09 * s * Math.max(0.3, 1 - tw);
    K.onFloor(em, ox, oz, tb.position); tb.position.y += R0 + hop + (d < 0.35 ? (0.12 - d * 0.34) * s : 0); tb.scale.setScalar(s * (t < 1.75 ? lin(t, 1.6, 1.75) : 1 - lin(t, 4.25, 4.45)) + 0.001);
    const dir = d < 0.55 ? K.dirW(em, 0, 0, 1, _v3) : K.dirW(em, -sd, 0, 0, _v3); _v2.crossVectors(UP, dir).normalize(); tb.quaternion.setFromAxisAngle(_v2, d / 0.15); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.2, 0.45), K.talk(t, 2.6, 1.4, 0.4), 0.25 * peer * (1 - slump)), brow: 0.4 * peer - 0.5 * slump, shut: 0.2 * slump });
  em.at(t, 0.3, 'a', () => em.say('LET\'S HAVE A LOOK AT THE TROPHIES ')); em.at(t, 1.5, 'b', () => em.say('...', null, 'whistle')); em.at(t, 2.6, 'c', () => em.say('...NOTHING SINCE 2008.', null, 'sadviolin'));
  const hand = { L: 'open', R: 'open' }; hand[S] = reachK > 0.5 ? K.GRIP.claw : 'open';
  if (shrug > 0.5) return { hand, along: { L: SH_AL(1), R: SH_AL(-1) }, back: { L: SH_BK, R: SH_BK } };
  return reachK > 0.5 ? { hand, along: { [S]: [sd * 0.15, -0.3, 0.94] }, back: { [S]: [-sd * 0.2, 0.95, 0.1] } } : { hand };
}

const SH_AL = (sx) => [sx * 0.45, 0.05, 0.89], SH_BK = [0, -1, 0.1];      // (the shrug: fingers forward and out, palms up)

// ---------------------------------------------------------------- OUR YEAR
// a knitted Spurs bar scarf (navy, white bars at the ends, white edging, THIS IS OUR YEAR, tasselled ends), held up
// over his head: the middle between his hands, the ends hanging off them. Its shape is worked out every frame from his
// hands (a little sag between them for its length, the ends hanging, never through the floor)
const SN = 40, SW = 0.18, SL = 1.5, U_R = 0.28, U_L = 0.72;
const scarfTex = () => K.tex('aw_scarf', 1024, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const f0 = 26, x0 = f0, x1 = w - f0;
  c.fillStyle = '#132257'; c.fillRect(x0, 0, x1 - x0, h); c.fillStyle = '#ffffff';
  for (const [a, b] of [[0.02, 0.06], [0.09, 0.12], [0.15, 0.17]]) { c.fillRect(x0 + a * w, 0, (b - a) * w, h); c.fillRect(x1 - b * w, 0, (b - a) * w, h); }
  c.fillRect(x0, 9, x1 - x0, 5); c.fillRect(x0, h - 14, x1 - x0, 5);
  K.txt(c, 'THIS IS OUR YEAR', w / 2, h / 2 + 2, 62, '#ffffff', { max: (U_L - U_R) * w - 40 });
  c.globalAlpha = 0.18; for (let y = 2; y < h; y += 6) for (let x = x0 + ((y / 6) % 2) * 3; x < x1; x += 6) { c.fillStyle = (x + y) % 12 < 6 ? '#000000' : '#ffffff'; c.fillRect(x, y, 3, 2); } c.globalAlpha = 1;      // (the knit)
  for (const [a, b] of [[0, x0], [x1, w]]) for (let y = 4; y < h - 4; y += 8) { c.fillStyle = (y / 8) % 2 ? '#ffffff' : '#132257'; c.fillRect(a, y, b - a, 4); } });
function scarfMesh() { const g = new THREE.BufferGeometry(), n = (SN + 1) * 2, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i <= SN; i++) { uv.set([i / SN, 0, i / SN, 1], i * 4); if (i < SN) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return new THREE.Mesh(g, K.lamb('aw_scarfM', { map: scarfTex(), alphaTest: 0.5, side: THREE.DoubleSide })); }
const PTS = Array.from({ length: SN + 1 }, () => new THREE.Vector3());
const HOLD_AL = (sx) => [-sx * 0.15, 0.98, 0.1], HOLD_BK = [0, 0.15, -1], DOWN_AL = (sx) => [-sx * 0.2, -0.7, 0.7], DOWN_BK = (sx) => [sx * 0.3, 0.6, -0.75];
export function year(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.0;
  // 0.2 up over his head, bouncing, singing; 2.6 the hope drains out: arms down, head down; 3.5 one hand lets go, the
  // scarf trailing on the floor from the other
  const up = ramp(t, 0.15, 0.55), sag = ramp(t, 2.6, 3.5), rel = ramp(t, 3.5, 3.9), bounce = Math.abs(Math.sin(t * 7)) * (1 - ramp(t, 2.3, 2.7)) * up;
  em.legsStand(0.1, 0.25 * bounce); P.head.setFromAxisAngle(X, -0.3 * up * (1 - sag) + 0.5 * sag); P.chest.setFromAxisAngle(X, -0.05 * up * (1 - sag) + 0.25 * sag);
  for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, mixv([0.2, -0.95, 0.1], [0.3, -0.85, 0.2], sag), mixv([0.15, -0.95, 0.2], [0.1, -0.8, 0.5], sag));
  const bob = -0.04 * s * bounce, held = {};
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const w = S === 'L' ? 1 - rel : 1;
    const hi = K.at(em, sx * (0.26 + 0.02 * bounce), 1.97 - 0.04 * bounce, 0.1, _v), lo = K.at(em, sx * (S === 'L' ? 0.17 : 0.2), S === 'L' ? 0.98 : 0.95, S === 'L' ? 0.28 : 0.22, _v2), p = _v3.lerpVectors(hi, lo, sag);
    held[S] = { al: dirN(HOLD_AL(sx), DOWN_AL(sx), sag), bk: dirN(HOLD_BK, DOWN_BK(sx), sag) };
    if (up * w > 0) K.reach(em, S, p, FIST, held[S].al, held[S].bk, K.dirW(em, sx * 0.8, -0.3 + 0.3 * sag, -0.4 * (1 - sag) + 0.3 * sag, _v4), Math.min(1, up) * w, bob); }
  const sc = em.prop('yscarf', scarfMesh); sc.visible = t < D - 0.12; sc.userData.k = 1;
  const k = Math.max(0.01, outBack(lin(t, 0.0, 0.35)) * (1 - lin(t, D - 0.4, D - 0.12)));
  K.late(em, () => { if (!sc.parent) return; const fw = K.facing(em, _v6), pA = gripAt(em, 'L', _v4), pB = gripAt(em, 'R', _v5), L = SL * s * k, Le = U_R * L, Lm = (U_L - U_R) * L, d = pA.distanceTo(pB), h = d < Lm ? Math.sqrt(3 * d * (Lm - d) / 8) : 0;
    const fy = K.floorY(pB.x, pB.z) + 0.012 * s, swing = Math.sin(t * 7) * 0.03 * s * (1 - sag);
    for (let i = 0; i <= SN; i++) { const u = i / SN, p = PTS[i];
      if (u <= U_R) p.copy(pB).addScaledVector(UP, -(U_R - u) * L).addScaledVector(_v.set(-fw.z, 0, fw.x), swing * (U_R - u) / U_R);
      else if (u >= U_L) p.copy(pA).addScaledVector(UP, -(u - U_L) * L).addScaledVector(_v.set(fw.z, 0, -fw.x), swing * (u - U_L) / (1 - U_L));
      else { const w = (u - U_R) / (U_L - U_R); p.lerpVectors(pB, pA, w).addScaledVector(UP, -4 * h * w * (1 - w)); }
      if (rel > 0 && u > U_R) { const drop = (u - U_R) * L, y = pB.y - drop; _v.copy(pB); if (y < fy) _v.addScaledVector(fw, fy - y); _v.y = Math.max(fy, y); p.lerp(_v, rel); }
      if (p.y < K.floorY(p.x, p.z) + 0.012 * s) p.y = K.floorY(p.x, p.z) + 0.012 * s; }
    const pos = sc.geometry.attributes.position, nor = sc.geometry.attributes.normal, hw = SW * 0.5 * s * k;
    // (its face: to the front in the air; flat on its back where it lies on the floor)
    for (let i = 0; i <= SN; i++) { const p = PTS[i], T = _v.subVectors(PTS[Math.min(SN, i + 1)], PTS[Math.max(0, i - 1)]).normalize(), fl = 1 - lin(p.y - K.floorY(p.x, p.z), 0.014 * s, 0.06 * s);
      const W = _v2.crossVectors(_v3.copy(fw).lerp(UP, fl), T); if (W.lengthSq() < 1e-6) W.crossVectors(UP, T); if (W.lengthSq() < 1e-6) W.set(-fw.z, 0, fw.x); W.normalize(); const N = _v3.crossVectors(T, W).normalize();
      pos.setXYZ(i * 2, p.x - W.x * hw, p.y - W.y * hw, p.z - W.z * hw); pos.setXYZ(i * 2 + 1, p.x + W.x * hw, p.y + W.y * hw, p.z + W.z * hw); nor.setXYZ(i * 2, N.x, N.y, N.z); nor.setXYZ(i * 2 + 1, N.x, N.y, N.z); }
    pos.needsUpdate = nor.needsUpdate = true; sc.geometry.computeBoundingBox(); sc.geometry.computeBoundingSphere(); sc.position.set(0, 0, 0); sc.quaternion.identity(); sc.scale.setScalar(1); });
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.0, 0.8), K.talk(t, 1.5, 1.0, 0.7), K.talk(t, 2.8, 1.6, 0.35)), brow: 0.5 * up * (1 - sag) - 0.2 * sag, shut: 0.25 * sag });
  em.at(t, 0.3, 'a', () => em.say(' THIS IS OUR YEAR! ', null, 'cheer')); em.at(t, 1.5, 'b', () => em.say('WE\'RE GONNA WIN THE LEAGUE...', null, 'stomp')); em.at(t, 2.8, 'c', () => em.say('...IT\'S THE HOPE THAT KILLS YOU.', null, 'sadviolin'));
  return { hand: { L: rel > 0.5 ? 'open' : K.GRIP.fist, R: K.GRIP.fist }, along: { L: held.L.al, R: held.R.al }, back: { L: held.L.bk, R: held.R.bk }, bob };
}
// where the scarf goes through his fist (the jointed hand as it's drawn this frame)
const _HF = { L: null, R: null };
function gripAt(em, S, out) { const F = K.handFrame(em, S, _HF[S] || (_HF[S] = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }));
  return out.set(...FIST).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); }
