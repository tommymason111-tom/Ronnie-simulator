// CHLOE's emotes (group B emote overhaul, 2.31.316): UCL EARS, WAGAMAMA SPECIAL, COUNTING CALORIES, CHESTER!
// Every prop is built once for the whole game (kitb.js once/geo/tex: shared shapes, materials and pictures), so a room
// full of Chloes costs a few scene nodes each (Chester was 156 meshes and 1MB of shapes per body). All motion is worked
// out from t alone (multiplayer: everyone plays it from the emote's id and start).
import * as THREE from 'three';
import * as K from './kitb.js';
import { part, merge } from '../geo.js';
const { ramp, lin, mixv, outBack, hash, X, Y, Z, eq, inHandQ, atFor, atOf, heldAt, dirN } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
const PALM = [0, -0.025, -0.07];
const skinOf = (em) => (em.skin ? em.skin() : new THREE.Color(0xe8b896));

// ---------------------------------------------------------------- UCL EARS
// her ear: the flap, the rim curling over the top and down the back (helix), the ridge inside it, the bowl going in
// (concha), the little flap by the hole (tragus), the lobe. Built on its root (where it joins her head: it grows from
// there), the outside facing +x, the back of it towards -z. The shape holds only light and shade: the colour is her
// own skin (the material, one per skin colour)
const earGeo = () => K.geo('chl_ear', () => {
  const ext = (s, d, b) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 3, curveSegments: 16 });
  const sh = new THREE.Shape(); sh.moveTo(0, -0.018);
  sh.splineThru([[0, 0.022], [0.012, 0.04], [0.03, 0.046], [0.045, 0.035], [0.051, 0.013], [0.045, -0.008], [0.033, -0.022], [0.025, -0.036], [0.013, -0.043], [0.003, -0.036], [0, -0.018]].map(([u, v]) => new THREE.Vector2(u, v)));
  const cs = new THREE.Shape(); cs.absellipse(0.017, 0.003, 0.011, 0.015, 0, Math.PI * 2, false, 0);
  const tb = (pts, r, w) => K.tube(pts.map(([u, v]) => [u, v, w]), r, 28, 6);
  const g = merge([part(ext(sh, 0.004, 0.0028), 0xffffff),
    part(tb([[0.006, 0.034], [0.018, 0.042], [0.032, 0.042], [0.044, 0.032], [0.047, 0.013], [0.042, -0.006], [0.032, -0.019]], 0.0034, 0.0072), 0xfff0ec),
    part(tb([[0.03, -0.012], [0.036, 0.004], [0.035, 0.02], [0.027, 0.03], [0.016, 0.032]], 0.0026, 0.0068), 0xf2e2de),
    part(ext(cs, 0.0006, 0.0012), 0xc98f85, [0, 0, 0.0062]),
    part(new THREE.SphereGeometry(0.0055, 10, 8), 0xf0ded9, [0.004, 0.0, 0.0075], [0, 0, 0], [1, 1.3, 0.8]),
    part(new THREE.SphereGeometry(0.0075, 10, 8), 0xffffff, [0.017, -0.034, 0.002], [0, 0, 0], [1.2, 1, 0.7])]);
  g.rotateY(Math.PI / 2); return g; });
const earMat = (em) => { const c = skinOf(em); return K.lamb('chl_ear' + c.getHexString(), { color: c, vertexColors: true }); };
const E_ROOT = [0.073, 0.004, -0.008], E_LEN = 0.051;
const HIP_AL = (sx) => [-sx * 0.2, -0.45, 0.85], HIP_BK = (sx) => [sx * 0.95, 0.1, 0.25], CUP_AL = (sx) => [-sx * 0.2, 0.4, -0.9], CUP_BK = (sx) => [sx, 0.1, -0.15];
export function ears(em, t) {
  const r = em.c.rag, P = r.pose, D = em.dur || 5.0;
  // 0.1 her hands cupped round the backs of her ears; 0.5-2.6 they grow (boing), her hands pulling them out, standing
  // out sideways like the cup's big ears; 1.6 she lets go: hands on her hips (the cup's handles), her head going side
  // to side, the ears flapping; 4.2 they shrink back (pop)
  const g = ramp(t, 0.5, 2.6) * (1 - ramp(t, 4.2, 4.6)), cup = ramp(t, 0.1, 0.45) * (1 - ramp(t, 1.55, 1.95)), hips = ramp(t, 1.75, 2.2) * (1 - ramp(t, D - 0.45, D - 0.1));
  const wig = Math.sin((t - 1.75) * 7) * hips, flap = Math.sin(t * 6) * 0.12 * g, grow = 1 + 5.5 * g, out = 0.35 + 0.55 * g + flap, so = Math.sin(out), co = Math.cos(out), l = E_LEN * grow;
  em.legsStand(0.11); P.chest.setFromAxisAngle(Z, 0.04 * wig); P.head.setFromAxisAngle(Z, Math.sin(t * 2) * 0.1 * (1 - hips) + 0.16 * wig).multiply(_q.setFromAxisAngle(X, -0.05 * g));
  for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, [0.35, -0.85, 0.1], [0.25, -0.8, 0.35]);
  for (const [S, sx] of [['L', 1], ['R', -1]]) {      // (cupped round the back edge of the ear: it opens out and grows, the hand going with it)
    if (cup > 0) K.reach(em, S, K.onHead(em, sx * (E_ROOT[0] + so * l + 0.012), E_ROOT[1] + 0.006 * grow - 0.012, E_ROOT[2] - co * l + 0.01, _v), [0, -0.02, -0.14], CUP_AL(sx), CUP_BK(sx), K.dirW(em, sx * 0.5, -1, 0.2, _v4), cup);
    if (hips > 0) K.reach(em, S, K.onBody(em, 'pelvis', sx * 0.185, 0.1, 0.0, _v), PALM, HIP_AL(sx), HIP_BK(sx), K.dirW(em, sx, 0, -0.45, _v4), hips); }
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const e = em.prop('ear' + S, () => K.mesh(earGeo(), earMat(em)));
    e.visible = g > 0.002; K.wear(em, e, 'head', sx * E_ROOT[0], E_ROOT[1], E_ROOT[2], 0, -sx * out, 0, grow); if (sx < 0) K.late(em, () => { e.scale.x = -Math.abs(e.scale.x); }); }
  K.face(em, { jaw: Math.max(0.18 * g, K.talk(t, 1.1, 1.2, 0.5)), brow: 0.6 * ramp(t, 0.5, 1.4) * (1 - hips * 0.5), shut: 0.0 });
  em.at(t, 0.55, 'b', () => em.say('', null, 'boing')); em.at(t, 1.1, 'a', () => em.say(' UCL EARS ', null, 'anthem')); em.at(t, 4.25, 'p', () => em.say('', null, 'pop'));
  const along = {}, back = {}, hand = {};
  for (const [S, sx] of [['L', 1], ['R', -1]]) { along[S] = dirN(dirN([0.2 * sx, -0.95, 0.2], CUP_AL(sx), cup), HIP_AL(sx), hips); back[S] = dirN(dirN([sx * 0.9, 0.1, -0.3], CUP_BK(sx), cup), HIP_BK(sx), hips); hand[S] = hips > 0.5 ? K.GRIP.flat : cup > 0.5 ? K.GRIP.cradle : 'open'; }
  return { hand, along, back };
}

// ---------------------------------------------------------------- WAGAMAMA SPECIAL
// the bowl: black outside, red inside, on a foot; ramen in it (the broth, a nest of noodles, a soft egg cut in half, the
// katsu sliced and fanned out, spring onions, chilli, a sheet of nori); the red wagamama square on the front.
// Chopsticks, and the noodles hanging from them
const BOWL = [[0.0001, 0.004], [0.045, 0.004], [0.046, 0], [0.05, 0], [0.053, 0.01], [0.09, 0.03], [0.12, 0.062], [0.134, 0.098], [0.139, 0.114], [0.137, 0.118], [0.132, 0.114], [0.121, 0.082], [0.092, 0.046], [0.05, 0.024], [0.0001, 0.02]];
const bowlGeo = () => K.geo('chl_bowl', () => { const g = K.lathe(BOWL, 40), n = BOWL.length, P = g.attributes.position, col = new Float32Array(P.count * 3), a = new THREE.Color(0x151515), b = new THREE.Color(0xa3141c);
  for (let i = 0; i < P.count; i++) { const c = i % n <= 9 ? a : b; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g; });
const foodGeo = () => K.geo('chl_food', () => { const p = [], R = K.rnd(11);
  p.push(part(new THREE.CircleGeometry(0.121, 32).rotateX(-Math.PI / 2), 0xb8732e, [0, 0.083, 0]));
  for (let i = 0; i < 14; i++) { const a0 = R() * 7, r0 = 0.02 + R() * 0.07, pts = []; for (let k = 0; k < 7; k++) { const a = a0 + k * 0.7, rr = r0 + Math.sin(k + i) * 0.012; pts.push([Math.cos(a) * rr, 0.087 + R() * 0.006, Math.sin(a) * rr]); } p.push(part(K.tube(pts, 0.0032, 24, 4), 0xf3d68c)); }
  for (const [x, z] of [[0.052, 0.03], [0.012, 0.064]]) { p.push(part(new THREE.SphereGeometry(0.022, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xf8f3e6, [x, 0.093, z], [Math.PI, 0, 0], [1, 0.55, 1.3]));
    p.push(part(new THREE.CircleGeometry(0.022, 16).rotateX(-Math.PI / 2), 0xfbf7ec, [x, 0.0932, z], [0, 0, 0], [1, 1, 1.3])); p.push(part(new THREE.CircleGeometry(0.011, 14).rotateX(-Math.PI / 2), 0xf29a1c, [x, 0.094, z], [0, 0, 0], [1, 1, 1.2])); }
  for (let k = 0; k < 4; k++) p.push(part(K.rbox(0.03, 0.013, 0.065, 0.004), k % 2 ? 0xc8873a : 0xbd7c30, [-0.055 + k * 0.026, 0.095 + k * 0.002, -0.04], [-0.25, 0.3, 0]));
  for (let k = 0; k < 12; k++) p.push(part(new THREE.TorusGeometry(0.0045, 0.0016, 4, 10).rotateX(Math.PI / 2), 0x5bbf3a, [Math.cos(k * 2.3) * 0.07 * R(), 0.0945, Math.sin(k * 2.3) * 0.07 * R()]));
  for (let k = 0; k < 4; k++) p.push(part(new THREE.TorusGeometry(0.0052, 0.0017, 4, 10).rotateX(Math.PI / 2), 0xd62a1a, [-0.03 + k * 0.02, 0.0948, 0.02 - k * 0.012]));
  p.push(part(new THREE.BoxGeometry(0.07, 0.085, 0.002), 0x1c2b1c, [0.04, 0.125, -0.085], [-0.35, -0.4, 0]));
  return merge(p); });
const tagTex = () => K.tex('chl_wagatag', 256, 128, (c, w, h) => { c.fillStyle = '#d6001c'; c.fillRect(0, 0, w, h); K.txt(c, 'wagamama', w / 2, h / 2 + 2, 46, '#ffffff', { font: 'Arial, sans-serif', weight: 700, max: w - 24 }); });
const wagaTagGeo = () => K.geo('chl_wagatagG', () => { const L = 0.07 / 0.124; return new THREE.CylinderGeometry(0.1285, 0.1195, 0.032, 8, 1, true, -L / 2, L).translate(0, 0.074, 0); });
function bowlMesh() { const g = new THREE.Group(); g.add(K.mesh(bowlGeo(), K.VCP(90, 0x555555)), K.mesh(foodGeo(), K.VCP(30, 0x222222)), K.mesh(wagaTagGeo(), K.lamb('chl_wagatagM', { map: tagTex() }))); return g; }
const sticksGeo = () => K.geo('chl_sticks', () => merge([-1, 1].map(sx => part(new THREE.CylinderGeometry(0.0042, 0.0022, 0.23, 8), 0x3a2218, [sx * 0.004, 0, -0.045], [Math.PI / 2, 0, -sx * 0.028]))));
const strandGeo = () => K.geo('chl_strand', () => merge([0, 1, 2, 3].map(i => part(K.tube([[0.002 * (i - 1.5), 0, 0], [0.004 * Math.sin(i), -0.04, 0.003 * Math.cos(i)], [0.006 * Math.sin(i * 2), -0.09, 0.004 * Math.cos(i * 3)], [0.003 * (i - 1.5), -0.14, 0.002 * i]], 0.0022, 16, 4), 0xf3d68c))));
const BOWL_Q = eq([Math.PI, 0, 0]), BOWL_AT = atFor(PALM, [0, 0, 0], BOWL_Q), B_AL = [-0.3, 0.05, 0.95], B_BK = [0, -1, 0.05], B_PT = [0.06, 1.12, 0.3];
const STICK_Q = eq([-0.25, 0, 0]), STICK_AT = [-0.02, -0.012, -0.105], TIP_AT = atOf(STICK_AT, [0, 0, -0.16], STICK_Q);
const W_DIP = { al: [0.2, -0.85, 0.5], bk: [-0.75, 0.3, 0.6] }, W_EAT = { al: [0.35, 0.25, -0.9], bk: [-0.3, 0.95, 0.1] }, W_REST = { al: [0.5, -0.3, 0.8], bk: [-0.8, 0.5, 0.2] };
const WT0 = 0.25, WCYC = 1.25, WN = 4;
export function wagamama(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.4, yaw = r.yaw, tc = t - WT0, n = Math.max(0, Math.min(WN - 1, Math.floor(tc / WCYC))), live = tc >= 0 && tc < WN * WCYC, c = live ? (tc - n * WCYC) / WCYC : 0;
  // four mouthfuls: chopsticks into the bowl (0-0.25), noodles up to her mouth (0.25-0.5), slurped up (0.5-0.8, the
  // noodles getting shorter), back down
  const wD = live ? ramp(c, 0, 0.12) * (1 - ramp(c, 0.22, 0.34)) : 0, wM = live ? ramp(c, 0.3, 0.46) * (1 - ramp(c, 0.82, 0.96)) : 0, slurp = live ? lin(c, 0.5, 0.8) : 0;
  const on = ramp(t, 0.02, 0.3) * (1 - ramp(t, D - 0.45, D - 0.15));
  em.legsStand(0.1); P.chest.setFromAxisAngle(X, 0.08 + 0.06 * wM); P.head.setFromAxisAngle(X, 0.32 - 0.12 * wM + 0.05 * Math.sin(slurp * 30) * wM);
  em.standArms('L', 1, [0.22, -0.8, 0.4], [-0.3, -0.05, 0.95]); em.standArms('R', -1, [0.25, -0.8, 0.4], [-0.2, -0.1, 0.95]);
  const bp = K.at(em, ...B_PT, _v5);
  if (on > 0) K.reach(em, 'L', bp, PALM, B_AL, B_BK, K.dirW(em, 1, -0.6, -0.2, _v4), on);
  if (on > 0) K.reach(em, 'R', K.at(em, -0.1, 1.2, 0.32, _v), STICK_AT, W_REST.al, W_REST.bk, K.dirW(em, -1, -0.5, -0.2, _v4), on);
  if (wD > 0) K.reach(em, 'R', _v.copy(bp).addScaledVector(UP, 0.095 * s), TIP_AT, W_DIP.al, W_DIP.bk, K.dirW(em, -1, -0.3, -0.2, _v4), wD * on);
  if (wM > 0) K.reach(em, 'R', K.mouth(em, -0.002, 0.004, _v), TIP_AT, W_EAT.al, W_EAT.bk, K.dirW(em, -0.8, -0.8, 0.1, _v4), wM);
  let aR = dirN(W_REST.al, W_DIP.al, wD), bR = dirN(W_REST.bk, W_DIP.bk, wD); aR = dirN(aR, W_EAT.al, wM); bR = dirN(bR, W_EAT.bk, wM);
  const bowl = em.prop('bowl', bowlMesh), st = em.prop('sticks', () => K.mesh(sticksGeo(), K.VCP(60, 0x333333))), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  bowl.visible = st.visible = t < D - 0.15; bowl.userData.k = st.userData.k = k;
  K.hold(em, bowl, 'L', BOWL_AT, null, BOWL_Q); K.hold(em, st, 'R', STICK_AT, null, STICK_Q);
  // the noodles: from the chopsticks' tips, hanging straight down; slurped up
  const nd = em.prop('noodles', () => K.mesh(strandGeo(), K.VC())), len = live && c > 0.25 && c < 0.8 ? 1 - slurp : 0; nd.visible = len > 0.03 && st.visible;
  K.late(em, () => { nd.position.set(0, 0, -0.16).applyQuaternion(st.quaternion).multiplyScalar(st.scale.x).add(st.position); nd.rotation.set(Math.sin(t * 7) * 0.08, yaw, Math.sin(t * 5) * 0.06); nd.scale.set(s, s * Math.max(0.03, len), s); });
  K.face(em, { jaw: Math.max(wM * (c < 0.5 ? 0.45 * ramp(c, 0.38, 0.48) : 0.18 + 0.1 * Math.abs(Math.sin(c * 60))), 0.1), shut: 0.6 * wM * (c > 0.5 ? 1 : 0), brow: 0.2 });
  for (let i = 0; i < WN; i++) em.at(t, WT0 + (i + 0.52) * WCYC, 's' + i, () => em.say([' SLUUURP', 'KATSU CURRY. EXTRA KATSU.', 'WAGAMAMA SPECIAL ', 'NO SALAD TODAY'][i], null, 'slurp'));
  return { hand: { L: K.GRIP.cradle, R: K.GRIP.pinch }, along: { L: B_AL, R: aR }, back: { L: B_BK, R: bR } };
}

// ---------------------------------------------------------------- COUNTING CALORIES
// a little spiral notebook (a lined page headed kcal, the pink cover folded round the back, the wire along the top)
// and a pink pen. Everything she writes is on the page from the start, under strips of blank page that slide off as
// the pen goes along (each strip the page's own picture, so its lines stay put): it appears as she writes it
const PAD_W = 0.1, PAD_H = 0.14, HAND = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive', INK = '#1d2a6b';
const ENTRIES = [['Burger', '900'], ['Chips', '1,200'], ['Celery', '6'], ['Ronnie', '']], E_Y = [108, 154, 200, 292], X0 = 44, SPLIT = 150;
const CHART = [[150, 300], [163, 293], [175, 297], [188, 281], [200, 287], [214, 263], [227, 268], [241, 240], [255, 222], [270, 200]];      // (Ronnie's: a line going up, off the page)
const ROWS = E_Y.map((y, i) => i === 3 ? [X0, 216, 256, 314] : [X0, y - 24, 256, y + 20]);
const chartY = (x) => { for (let i = 1; i < CHART.length; i++) if (x <= CHART[i][0]) { const [x0, y0] = CHART[i - 1], [x1, y1] = CHART[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return CHART[CHART.length - 1][1]; };
const pageTex = () => K.tex('chl_page', 256, 360, (c, w, h) => { c.fillStyle = '#fffdf3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a9c8f0'; c.lineWidth = 2;
  for (let y = 78; y < h - 10; y += 46) { c.beginPath(); c.moveTo(8, y); c.lineTo(w - 8, y); c.stroke(); }
  c.strokeStyle = '#f08a9a'; c.beginPath(); c.moveTo(34, 18); c.lineTo(34, h); c.stroke(); K.txt(c, 'kcal', w / 2, 42, 34, '#c2185b', { font: HAND, weight: 700 }); });
const inkTex = () => K.tex('chl_ink', 256, 360, (c, w) => {
  ENTRIES.forEach(([a, b], i) => { K.txt(c, a, X0, E_Y[i], 28, INK, { font: HAND, weight: 700, align: 'left' }); if (b) K.txt(c, b, w - 14, E_Y[i], 28, INK, { font: HAND, weight: 700, align: 'right' }); });
  c.strokeStyle = '#c2185b'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); CHART.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); });
// a piece of the page ([x0, y0, x1, y1] in the picture's pixels) with that piece of a picture on it; `right`: its
// right-hand edge on its origin (a strip that shrinks towards the page's edge)
const pieceGeo = (b, z, right = false) => K.geo('chl_pc' + b.join('_') + '_' + z + (right ? 'r' : ''), () => { const [x0, y0, x1, y1] = b, w = (x1 - x0) / 256 * PAD_W, g = new THREE.PlaneGeometry(w, (y1 - y0) / 360 * PAD_H), U = g.attributes.uv;
  for (let i = 0; i < U.count; i++) U.setXY(i, (U.getX(i) ? x1 : x0) / 256, 1 - (U.getY(i) ? y0 : y1) / 360);
  return g.translate(right ? -w / 2 : ((x0 + x1) / 2 / 256 - 0.5) * PAD_W, (0.5 - (y0 + y1) / 2 / 360) * PAD_H, z); });
const padBodyGeo = () => K.geo('chl_padB', () => { const p = [part(new THREE.BoxGeometry(PAD_W, PAD_H, 0.008), 0xf2efe4, [0, 0, -0.0042]), part(new THREE.BoxGeometry(PAD_W + 0.002, PAD_H + 0.002, 0.0016), 0xe85a8a, [0, 0, -0.0092])];
  for (let i = 0; i < 11; i++) p.push(part(new THREE.TorusGeometry(0.0048, 0.0008, 4, 12), 0xb8bcc2, [-0.045 + i * 0.009, PAD_H / 2 + 0.001, -0.003], [0, Math.PI / 2, 0]));
  return merge(p); });
function padMesh() { const g = new THREE.Group(), pm = K.lamb('chl_pageM', { map: pageTex() });
  g.add(K.mesh(padBodyGeo(), K.VC()), K.mesh(pieceGeo([0, 0, 256, 360], 0.0002), pm), K.mesh(pieceGeo([0, 0, 256, 360], 0.0007), K.lamb('chl_inkM', { map: inkTex(), alphaTest: 0.35 })));
  ROWS.forEach((b, i) => { const m = K.mesh(pieceGeo(b, 0.0012, true), pm); m.name = 'mask' + i; m.position.x = PAD_W / 2; g.add(m); }); return g; }
const penGeo = () => K.geo('chl_pen', () => merge([part(new THREE.CylinderGeometry(0.0045, 0.0045, 0.1, 14), 0xe0407a, [0, 0.012, 0]), part(new THREE.CylinderGeometry(0.0049, 0.0046, 0.028, 14), 0xb02a5c, [0, -0.048, 0]),
  part(new THREE.ConeGeometry(0.0045, 0.012, 14), 0xc8ccd2, [0, -0.068, 0], [Math.PI, 0, 0]), part(new THREE.SphereGeometry(0.0012, 6, 4), 0x222222, [0, -0.0745, 0]),
  part(new THREE.BoxGeometry(0.002, 0.042, 0.003), 0xc8ccd2, [0, 0.04, 0.005]), part(new THREE.SphereGeometry(0.0042, 10, 6), 0xffffff, [0, 0.063, 0])]));
// the pad on her left palm, tipped up to her face; at the end turned round to show it off (palm out behind it). The
// pen held like a pen in her right hand, its point on the page
const PAD_CQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0.53, 0.85), new THREE.Vector3(0, 0.85, -0.53)));
const L_AL = [0, 0.53, 0.85], L_BK = [0, -0.85, 0.53], PADH_Q = inHandQ(L_AL, L_BK, PAD_CQ), PAD_AT = atFor(PALM, [0, -0.052, -0.0112], PADH_Q), L_PT = [0.08, 1.16, 0.3];
const SH_PT = [0.1, 1.28, 0.36], LQ_W = K.charHandQ(L_AL, L_BK), LQ_S = K.charHandQ([0, 0.97, -0.25], [0, -0.25, -0.97]);
const PEN_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.35, 0.94).normalize()), PEN_AT = [-0.016, -0.016, -0.1], PEN_TIP = atOf(PEN_AT, [0, -0.0745, 0], PEN_Q);
const P_AL = [0.42, -0.3, 0.85], P_BK = [-0.55, 0.8, 0.15];
const CT0 = 0.35, CSTEP = 1.0, CW = 0.75, T_SHOW = CT0 + 3 * CSTEP + CW;
export function calories(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.6;
  // four entries, a second each: the name, then the number; Ronnie's number is a line going up and off the page.
  // Then she turns the pad round to show you
  const on = ramp(t, 0.02, 0.3) * (1 - ramp(t, D - 0.45, D - 0.15)), show = ramp(t, T_SHOW, T_SHOW + 0.4);
  const i = Math.max(0, Math.min(3, Math.floor((t - CT0) / CSTEP))), u = (t - CT0 - i * CSTEP) / CW, writing = t > CT0 && u < 1 && show === 0;
  em.legsStand(0.1); P.chest.setFromAxisAngle(X, 0.1 * (1 - show)); P.head.setFromAxisAngle(X, 0.5 - 0.5 * show).multiply(_q.setFromAxisAngle(Y, Math.sin(t * 5) * 0.08 * (i % 2) * (1 - show))).multiply(_q2.setFromAxisAngle(Z, -0.12 * show));
  em.standArms('L', 1, [0.22, -0.8, 0.4], [-0.3, -0.05, 0.95]); em.standArms('R', -1, mixv([0.25, -0.8, 0.4], [0.2, -0.95, 0.1], show), mixv([-0.2, -0.1, 0.95], [0.15, -0.85, 0.45], show));
  // her left hand: the pad up in front of her, then turned round (her hand turning over as it comes up)
  const lq = _q3.slerpQuaternions(LQ_W, LQ_S, show), lal = _v2.set(0, 0, -1).applyQuaternion(lq).toArray(), lbk = _v3.set(0, 1, 0).applyQuaternion(lq).toArray();
  const lp = K.at(em, ...mixv(L_PT, SH_PT, show), _v5); if (on > 0) K.reach(em, 'L', lp, PALM, lal, lbk, K.dirW(em, 1, -0.6, -0.2, _v4), on);
  // where the page is (the pad sits where her palm is told to go), and the pen's point on it
  const pp = heldAt(em, lp, PALM, lal, lbk, PAD_AT, PADH_Q, _v6, _q2);
  const xp = u < 0.5 ? X0 + lin(u, 0, 0.5) * (SPLIT - 6 - X0) : SPLIT + lin(u, 0.55, 1) * ((i === 3 ? 270 : 244) - SPLIT);
  const yp = i === 3 && u > 0.52 ? chartY(xp) : E_Y[i] + 4 + Math.sin(t * 40) * 4, lift = writing ? (u > 0.48 && u < 0.56 ? 0.008 : 0) : 0.02;
  const tip = _v.set((xp / 256 - 0.5) * PAD_W, (0.5 - yp / 360) * PAD_H, 0.001 + lift).multiplyScalar(s).applyQuaternion(_q2).add(pp);
  if (on > 0) K.reach(em, 'R', tip, PEN_TIP, P_AL, P_BK, K.dirW(em, -1, -0.5, -0.1, _v4), on * (1 - show));
  const pad = em.prop('pad', padMesh), pen = em.prop('pen', () => K.mesh(penGeo(), K.VCP(50, 0x444444))), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  pad.visible = pen.visible = t < D - 0.15; pad.userData.k = pen.userData.k = k;
  K.hold(em, pad, 'L', PAD_AT, null, PADH_Q); K.hold(em, pen, 'R', PEN_AT, null, PEN_Q);
  // the blank strips: off each line as the pen goes along it
  for (let j = 0; j < 4; j++) { const m = pad.getObjectByName && pad.getObjectByName('mask' + j); if (!m) continue; const done = j < i || (j === i && u >= 1) || show > 0;
    const f = done ? 0 : j > i || t < CT0 ? 1 : (256 - Math.min(256, Math.max(X0, xp + 4))) / (256 - X0); m.visible = f > 0.001; m.scale.x = Math.max(0.001, f); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.4, 0.8, 0.4), K.talk(t, 1.4, 0.8, 0.4), K.talk(t, 2.4, 0.6, 0.4), K.talk(t, 3.4, 1.0, 0.5)), brow: -0.2 + 0.8 * show, shut: 0 });
  const L = ['BURGER: 900 KCAL. ', 'CHIPS: 1,200. ', 'CELERY: 6. ', 'RONNIE: OFF THE CHART '];
  for (let j = 0; j < 4; j++) em.at(t, 0.4 + j * 1.0, 'c' + j, () => em.say(L[j], null, j === 2 ? 'ting' : 'thud'));
  return { hand: { L: K.GRIP.flat, R: K.GRIP.pinch }, along: { L: lal, R: dirN(P_AL, [0.15, -0.75, 0.65], show) }, back: { L: lbk, R: dirN(P_BK, [-0.95, 0.1, 0.2], show) } };
}

// ---------------------------------------------------------------- CHESTER!
// Chester, her cockapoo: apricot curls all over (every part one lumpy, curly shape, lighter on the curls and darker
// between them), long floppy curly ears, a shorter-haired muzzle, a black nose, glossy eyes with a glint, a pink
// tongue, a red collar with a gold CHESTER tag, a curly tail. His own frame: +z ahead, y up, his paws on y = 0.
// The body, head, ears, legs and tail move separately (the legs galloping, the tail going, the ears flapping)
const COAT0 = 0xb87a3e, COAT1 = 0xeeb47a;
function curly(rx, ry, rz, bump, seed, ws = 40, hs = 28, c0 = COAT0, c1 = COAT1) {
  const g = new THREE.SphereGeometry(1, ws, hs), P = g.attributes.position, col = new Float32Array(P.count * 3), a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), X0 = x * rx, Y0 = y * ry, Z0 = z * rz;
    const n = 0.5 + 0.5 * Math.sin(X0 * 115 + seed + 2.2 * Math.sin(Y0 * 100 + seed)) * Math.sin(Z0 * 110 - seed + 2.2 * Math.sin(X0 * 95 + Y0 * 40));      // (the curls: the same at the seam's twin points)
    const d = bump * (2 * n - 1); P.setXYZ(i, x * (rx + d), y * (ry + d), z * (rz + d)); c.copy(a).lerp(b, n); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; }
const at3 = (g, x, y, z) => g.translate(x, y, z);
const dogBodyGeo = () => K.geo('chl_dogBody', () => merge([at3(curly(0.115, 0.12, 0.2, 0.012, 1, 52, 36), 0, 0.3, 0), at3(curly(0.09, 0.105, 0.085, 0.011, 2, 32, 24), 0, 0.37, 0.16)]));
const dogHeadGeo = () => K.geo('chl_dogHead', () => merge([at3(curly(0.1, 0.095, 0.1, 0.01, 11, 44, 30), 0, 0.04, 0.03), at3(curly(0.075, 0.045, 0.075, 0.013, 13, 32, 20), 0, 0.11, 0.02),
  at3(curly(0.055, 0.045, 0.065, 0.0035, 15, 28, 20, 0xd39a5e, 0xf2c892), 0, -0.005, 0.11)]));
const dogEarGeo = () => K.geo('chl_dogEar', () => at3(curly(0.034, 0.085, 0.024, 0.009, 9, 24, 20), 0, -0.065, 0));
const dogLegGeo = () => K.geo('chl_dogLeg', () => merge([at3(curly(0.036, 0.12, 0.036, 0.007, 3, 20, 20), 0, -0.12, 0), at3(curly(0.035, 0.022, 0.045, 0.003, 5, 16, 10, 0xa86e36, 0xd9a066), 0, -0.236, 0.012)]));
const dogTailGeo = () => K.geo('chl_dogTail', () => at3(curly(0.03, 0.03, 0.075, 0.008, 7, 24, 16).rotateX(-0.9), 0, 0.04, -0.04));
const dogEyeGeo = () => K.geo('chl_dogEye', () => merge([new THREE.SphereGeometry(0.022, 14, 10).scale(1.2, 0.85, 0.8).translate(0, 0.012, 0.172), ...[-1, 1].map(sx => new THREE.SphereGeometry(0.017, 14, 10).translate(sx * 0.042, 0.055, 0.105))]));
const dogGlintGeo = () => K.geo('chl_dogGlint', () => merge([-1, 1].map(sx => new THREE.SphereGeometry(0.0045, 8, 6).translate(sx * 0.037, 0.062, 0.12))));
const tongueGeo = () => K.geo('chl_tongue', () => new THREE.CapsuleGeometry(0.014, 0.03, 4, 10).scale(1, 1, 0.45).translate(0, -0.029, 0));
const collarGeo = () => K.geo('chl_collar', () => new THREE.TorusGeometry(0.074, 0.011, 8, 28).rotateX(-0.6435).translate(0, 0.425, 0.19));
const dogTagTex = () => K.tex('chl_dogtag', 64, 64, (c) => { c.fillStyle = '#d4af37'; c.beginPath(); c.arc(32, 32, 31, 0, 7); c.fill(); c.strokeStyle = '#a8862a'; c.lineWidth = 3; c.stroke(); K.txt(c, 'CHESTER', 32, 34, 11, '#5a3a00'); });
const dogTagGeo = () => K.geo('chl_dogtagG', () => new THREE.CircleGeometry(0.02, 18).rotateX(-0.3).translate(0, 0.37, 0.262));
const heartMat = () => K.once('chl_heartM', () => new THREE.SpriteMaterial({ map: K.tex('chl_heart', 64, 64, (c) => { c.fillStyle = '#ff3d6e'; c.beginPath(); c.moveTo(32, 56); c.bezierCurveTo(2, 34, 6, 6, 32, 20); c.bezierCurveTo(58, 6, 62, 34, 32, 56); c.fill(); }), transparent: true, depthWrite: false }));
function dogMesh() { const g = new THREE.Group(), coat = K.VC();
  g.add(K.mesh(dogBodyGeo(), coat), K.mesh(collarGeo(), K.lamb('chl_collarM', { color: 0xd32f2f })), K.mesh(dogTagGeo(), K.lamb('chl_dogtagM', { map: dogTagTex() })));
  const head = new THREE.Group(); head.name = 'head'; head.position.set(0, 0.45, 0.24); g.add(head);
  head.add(K.mesh(dogHeadGeo(), coat), K.mesh(dogEyeGeo(), K.phong('chl_dogBlack', { color: 0x111111, shininess: 120, specular: 0xffffff })), K.mesh(dogGlintGeo(), K.basic('chl_glint', { color: 0xffffff })));
  const tg = K.mesh(tongueGeo(), K.lamb('chl_tongueM', { color: 0xff7a9a })); tg.name = 'tongue'; tg.position.set(0, -0.03, 0.15); tg.rotation.x = 1.3; head.add(tg);
  for (const sx of [-1, 1]) { const ep = new THREE.Group(); ep.name = 'ear' + sx; ep.position.set(sx * 0.088, 0.075, 0.02); ep.add(K.mesh(dogEarGeo(), coat)); head.add(ep); }
  for (const [i, x, z] of [[0, -0.065, 0.13], [1, 0.065, 0.13], [2, -0.065, -0.13], [3, 0.065, -0.13]]) { const pv = new THREE.Group(); pv.name = 'leg' + i; pv.position.set(x, 0.26, z); pv.add(K.mesh(dogLegGeo(), coat)); g.add(pv); }
  const tail = new THREE.Group(); tail.name = 'tail'; tail.position.set(0, 0.38, -0.19); tail.add(K.mesh(dogTailGeo(), coat)); g.add(tail);
  return g; }
const DOG = 0.62;      // (his size against hers)
// held up against her, on her left: his back to her, facing out, his head up by her face (his own frame: x his left,
// y his back, z his nose)
const HELD_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
const T_RUN = 0.2, T_LEAP = 1.3, T_HELD = 1.75, HOLD_AT = [0.1, 0.1, 0.24];
// where he runs in from: her left if there's room for the run (walls, furniture), else her right, else in front, else
// just a hop (worked out once, as the emote starts, from where she's standing: the same for everyone watching)
const RUNS = [[[1.5, 0.6], [0.25, 0.45]], [[-1.5, 0.6], [-0.25, 0.45]], [[0.45, 1.5], [0.2, 0.5]], [[-0.45, 1.5], [-0.2, 0.5]], [[0.6, 0.55], [0.25, 0.45]]];
function runOf(em) { if (em._chs) return em._chs; let pick = RUNS[RUNS.length - 1];
  for (const [a, b] of RUNS) { let ok = true; for (let k = 0; k <= 6 && ok; k++) { K.onFloor(em, a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6, _v); ok = K.roomAt(em, _v.x, _v.z, 0.18, 0.08, 0.45); } if (ok) { pick = [a, b]; break; } }
  em._chs = pick; em.onStop(() => { em._chs = null; }); return pick; }
const C_RUMP = { al: [0.9, 0.15, 0.4], bk: [0.1, -0.98, 0.1] }, C_SIDE = { al: [-0.25, 0.3, 0.92], bk: [0.95, 0.1, 0.25] };
export function chester(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.0, yaw = r.yaw, ds = s * DOG;
  // 0.2 she spots him; he comes bounding in, she crouches with her arms out; 1.3 he leaps up into her arms, turning
  // as she catches him; held up by her face, swayed side to side; 2.5 he licks her face, his tail going like mad
  const cr = ramp(t, 0.15, 0.7) * (1 - ramp(t, 1.2, 1.7)), held = t >= T_HELD, leap = lin(t, T_LEAP, T_HELD), hold = ramp(t, T_LEAP, T_HELD - 0.1) * (1 - ramp(t, D - 0.3, D - 0.02));
  const sw = held ? Math.sin((t - T_HELD) * 2.4) * hold : 0, lk = ramp(t, 2.5, 2.75) * (1 - ramp(t, 4.3, 4.55)), lick = Math.max(0, Math.sin(t * 9)) * lk, bob = -0.25 * s * cr;
  for (const [S, sx] of [['L', 1], ['R', -1]]) { r.aim('uLeg' + S, sx * 0.12, -1, 0.35 * cr); r.aim('lLeg' + S, sx * 0.1, -1, -0.45 * cr); }
  P.chest.setFromAxisAngle(X, 0.3 * cr - 0.04 * hold).multiply(_q.setFromAxisAngle(Y, 0.22 * sw));
  P.head.setFromAxisAngle(X, 0.25 * cr - 0.05 * hold).multiply(_q.setFromAxisAngle(Y, 0.2 * hold + 0.1 * lk)).multiply(_q2.setFromAxisAngle(Z, -0.12 * hold - 0.1 * lk - 0.05 * lick));
  for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, mixv([0.3, -0.85, 0.3], [0.45, -0.55, 0.65], cr), mixv([0.2, -0.8, 0.5], [0.25, -0.35, 0.9], cr));
  // Chester: running in, leaping, held (all from t)
  const dog = em.prop('chester', dogMesh), hq = _q3.setFromAxisAngle(Y, yaw).multiply(P.chest).multiply(HELD_Q);
  const hc = K.onBody(em, 'chest', ...HOLD_AT, _v6, bob), hO = _v5.set(0, 0.3, 0).multiplyScalar(ds).applyQuaternion(hq).negate().add(hc);      // (where he's held: his body's middle there)
  const [RUN0, LAND] = runOf(em), from = K.onFloor(em, ...RUN0, _v), to = K.onFloor(em, ...LAND, _v2), dir = _v3.subVectors(to, from).setY(0).normalize(), runQ = _q.setFromAxisAngle(Y, Math.atan2(dir.x, dir.z));
  if (t < T_LEAP) { const k = ramp(t, T_RUN, T_LEAP), gal = t > T_RUN ? Math.abs(Math.sin(t * 12)) * 0.05 * s : 0; dog.position.lerpVectors(from, to, k); dog.position.y += gal; dog.quaternion.copy(runQ).multiply(_q2.setFromAxisAngle(X, Math.sin(t * 12) * 0.08 * (t > T_RUN ? 1 : 0))); }
  else if (!held) { const k = ramp(leap, 0, 1); dog.position.lerpVectors(to, hO, k).addScaledVector(UP, Math.sin(Math.PI * leap) * 0.2 * s); dog.quaternion.slerpQuaternions(runQ, hq, k); }
  else { dog.position.copy(hO); dog.quaternion.copy(hq); }
  const dk = Math.max(0.01, outBack(lin(t, 0, 0.2)) * (1 - lin(t, D - 0.5, D - 0.3))); dog.scale.setScalar(ds * dk); dog.visible = t < D - 0.3;
  const run = t > T_RUN && t < T_LEAP ? 1 : 0, up = t < T_LEAP ? 0 : ramp(leap, 0, 0.7), g = (n) => dog.getObjectByName && dog.getObjectByName(n);
  for (let i = 0; i < 4; i++) { const lg = g('leg' + i); if (!lg) continue; const front = i < 2, ph = t * 14 + (front ? 0 : Math.PI) + (i % 2) * 0.5;
    lg.rotation.x = run ? Math.sin(ph) * 0.7 : (front ? 0.95 + 0.08 * Math.sin(t * 3 + i) : 1.35) * up; }      // (held: his legs hanging down)
  const tail = g('tail'); if (tail) tail.rotation.y = Math.sin(t * 22) * 0.6;
  // his head: looking about as he runs; held, pitched down to look out (his body's upright), then turned to her face
  const head = g('head'); if (head) { head.rotation.order = 'ZXY'; head.rotation.set((1.3 - 0.3 * lk + 0.12 * lick) * up + (1 - up) * Math.sin(t * 6) * 0.1, 0, -1.75 * lk + 0.12 * Math.sin(t * 1.7) * up * (1 - lk)); }
  const tongue = g('tongue'); if (tongue) tongue.scale.set(1, 1 + 1.5 * lick + 0.35 * run, 1);
  for (const sx of [-1, 1]) { const e = g('ear' + sx); if (e) e.rotation.z = sx * (0.12 + (run ? 0.25 * Math.sin(t * 12) : 0.06 * Math.sin(t * 5))); }
  // her arms round him: her right under his bottom, her left hand on his side
  const dq = dog.quaternion, dp = dog.position;
  if (hold > 0) { K.reach(em, 'R', _v.set(0, 0.26, -0.24).multiplyScalar(ds).applyQuaternion(dq).add(dp), PALM, C_RUMP.al, C_RUMP.bk, K.dirW(em, -1, -0.5, -0.1, _v4), hold, bob);
    K.reach(em, 'L', _v.set(0.14, 0.27, 0.02).multiplyScalar(ds).applyQuaternion(dq).add(dp), PALM, C_SIDE.al, C_SIDE.bk, K.dirW(em, 1, -0.6, -0.3, _v4), hold, bob); }
  for (let i = 0; i < 3; i++) { const h = em.prop('hrt' + i, () => new THREE.Sprite(heartMat())), k = (t * 0.6 + i / 3) % 1; h.visible = held && dog.visible;
    if (h.visible) { h.position.copy(dp).addScaledVector(UP, (0.3 + k * 0.7) * s).add(_v.set((i - 1) * 0.22 * s + Math.sin(i * 2 + t * 3) * 0.05 * s, 0, 0)); h.scale.setScalar(0.16 * s * Math.sin(Math.PI * k)); } }
  K.face(em, { jaw: Math.max(K.talk(t, 0.2, 0.9, 0.7), K.talk(t, 1.9, 1.3, 0.6), K.talk(t, 3.4, 1.1, 0.5), 0.22 * hold), shut: Math.min(1, 0.6 * lk + 0.4 * lick), brow: 0.5 + 0.2 * cr });
  em.at(t, 0.2, 'a', () => em.say('CHESTERRRR! ')); em.at(t, 0.8, 'b', () => em.say('WOOF WOOF!', dp.clone().addScaledVector(UP, 0.55 * s), 'bark'));
  em.at(t, 1.9, 'c', () => em.say('WHO\'S A GOOD BOY?! YOU ARE!')); em.at(t, 3.4, 'd', () => em.say('*SLURP* ...EW. LOVE YOU.', null, 'slurp'));
  return { hand: { L: hold > 0.4 ? K.GRIP.flat : 'open', R: hold > 0.4 ? K.GRIP.cradle : 'open' }, along: hold > 0 ? { L: dirN([0.2, -0.6, 0.75], C_SIDE.al, hold), R: dirN([-0.2, -0.6, 0.75], C_RUMP.al, hold) } : {},
    back: hold > 0 ? { L: dirN([0.9, 0.2, -0.3], C_SIDE.bk, hold), R: dirN([-0.9, 0.2, -0.3], C_RUMP.bk, hold) } : {}, bob };
}
