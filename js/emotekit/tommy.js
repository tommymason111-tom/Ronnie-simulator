// TOMMY'S EMOTES (group A): js/emotes.js hands each its turn (ball(em, t) ...). Built with js/emotekit/common.js.
// (his attack's ball, ballthrow in js/emotes.js and its flight in js/tommy.js, is still hairyBall there)
//
// MY BALL (5.8s): his hand down the front of his shorts, a struggle (tugs, leant back, knees going, wincing: NNNGH... IT'S
// STUCK...), POP: out it comes, held up to be admired (THE FINAL BALL.), thrown up and caught twice (a dip, a flick, up
// and back down under gravity into his waiting hand, watched all the way), then tucked back where it came from.
// ONE DAY OLDER (4.0s): a birthday badge (I'M 1 DAY OLDER) pinned on his chest; he looks down at it and polishes it,
// one finger up (ONE. WHOLE. DAY.), taps the badge twice, points at you (RESPECT YOUR ELDERS, RONNIE.), hands on hips.
// JUST TRYING TO HELP (4.4s): the innocent shrug (palms up, head on one side, eyebrows up) and a halo over his head...
// which shorts out (zap, a puff of smoke) the moment he adds ...AND I'M OLDER THAN YOU.
// EAT YOUR GREENS (4.6s): a fork with a floret of broccoli on it flown about in swoops like an aeroplane (his other arm
// the wing, banking with it, his lips buzzing), brought in to land at your mouth (EAT YOUR GREENS!, his own mouth open to
// show you how), a wait... and he eats it himself.
import * as THREE from 'three';
import * as K from './common.js';
import { anatomy } from '../anatomy.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';
const lam = (c, o) => K.mat.lam(c, o), phong = (c, o) => K.mat.phong(c, o);
const mesh = (g, m) => new THREE.Mesh(g, m), mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const state = (em, key) => (em.marks[key] || (em.marks[key] = {}));
// (a point on the front of him (bind pose: x to his left, y up), where it is this frame on that part, and its outward normal)
function onFront(em, part, x, y, bob, out, n) { const r = em.c.rag, S = K.surface(r, x, y, 0.03 * em.kH); K.onPart(em, part, S.p, bob, out); if (n) n.copy(S.n).applyQuaternion(K.fk(em, part, bob).q); return out; }
// (text squeezed to fit a width)
function fitText(g, txt, x, y, size, maxW, weight = '900') { let s = size; do { g.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (g.measureText(txt).width > maxW && s > 8); g.fillText(txt, x, y); }

// ===================================================================== MY BALL
// the ball: skin (wrinkled, a seam down the middle, mottled, faint veins), curly hairs rooted in it; one shape for everyone
const BALL_R = 0.045, PALM = 0.013, PALM_AT = 0.085;      // (PALM: from the middle of his hand to the skin of his palm, PALM_AT: from his wrist to the middle of his palm)
const ballGeo = () => K.geo('tm-ball', () => { const R = BALL_R, g = new THREE.SphereGeometry(R, 36, 26), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 260) * Math.sin(v.y * 240) * Math.sin(v.z * 280), seam = Math.exp(-Math.pow(v.x / R * 7, 2)) * (v.z > 0 ? 1 : 0.5);
    v.multiplyScalar(1 + n * 0.03 + Math.sin(v.y * 90 + v.z * 40) * 0.018 - seam * 0.035); v.y *= 1.1; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; });
const hairGeo = () => K.geo('tm-ballhair', () => { const R = BALL_R, pts = [], up = new THREE.Vector3(0, 1, 0), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  for (let k = 0; k < 150; k++) {
    const z = K.rnd(k) * 2 - 1, a = K.rnd(k + 300) * Math.PI * 2, rr = Math.sqrt(1 - z * z), n = new THREE.Vector3(rr * Math.cos(a), z * 1.1, rr * Math.sin(a));
    t1.crossVectors(n, Math.abs(n.y) < 0.9 ? up : X).normalize(); t2.crossVectors(n, t1);
    const root = n.clone().multiplyScalar(R * 0.97), L = R * (0.2 + K.rnd(k + 600) * 0.24), curl = K.rnd(k + 900) * 6.28; let prev = root.clone();
    for (let j = 1; j <= 5; j++) { const s = j / 5, c = curl + s * 4.5, q = root.clone().addScaledVector(n, L * s * 0.55).addScaledVector(t1, Math.cos(c) * L * 0.28 * s).addScaledVector(t2, Math.sin(c) * L * 0.28 * s); pts.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g; });
const ballTex = () => K.tex('tm-ballskin', 256, 128, (g, w, h) => {
  g.fillStyle = '#d6b294'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = K.rnd(i) * w, y = K.rnd(i + 500) * h, r = 2 + K.rnd(i + 900) * 7; g.fillStyle = `rgba(${150 + (K.rnd(i + 1300) * 40 | 0)},${86 + (K.rnd(i + 1700) * 30 | 0)},78,0.13)`; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, Math.PI * 2); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(112,82,150,0.3)'; g.lineWidth = 1 + K.rnd(i + 2000) * 1.5; let x = K.rnd(i + 2100) * w, y = K.rnd(i + 2200) * h; g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 4; j++) { const nx = x + (K.rnd(i * 7 + j + 2300) - 0.5) * 60, ny = y + (K.rnd(i * 7 + j + 2400) - 0.5) * 40; g.quadraticCurveTo((x + nx) / 2 + (K.rnd(i * 7 + j + 2500) - 0.5) * 20, (y + ny) / 2, nx, ny); x = nx; y = ny; } g.stroke(); }
  for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(118,78,58,0.24)'; g.lineWidth = 1; const x = K.rnd(i + 3000) * w, y = K.rnd(i + 3100) * h; g.beginPath(); g.moveTo(x - 8, y); g.quadraticCurveTo(x, y + (K.rnd(i + 3200) - 0.5) * 6, x + 8, y + (K.rnd(i + 3300) - 0.5) * 4); g.stroke(); }
});
const HAIR = K.keepMat(new THREE.LineBasicMaterial({ color: 0x2a180c }));
export function ballModel() { const g = new THREE.Group(); g.name = 'tball'; g.add(mesh(ballGeo(), lam(0xffffff, { map: ballTex(), emissive: 0x24130a })), new THREE.LineSegments(hairGeo(), HAIR)); return g; }
const FLAT = { thumb: 0.1, index: 0.03, middle: 0.03, ring: 0.04, pinky: 0.05 };
// each throw: [let go, caught]. His hand: a dip before it goes, a flick up as it goes, a give as it lands in it (y, m)
const TOSS = [[2.35, 3.2], [3.55, 4.4]];
const handOff = (t) => TOSS.reduce((s, [a, z]) => s - 0.06 * bump(t, a - 0.32, a - 0.15, a - 0.15, a) + 0.08 * bump(t, a - 0.12, a, a, a + 0.16) - 0.05 * bump(t, z - 0.03, z + 0.04, z + 0.04, z + 0.28), 0);
export function ball(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, st = warm ? {} : state(em, 'ball');
  const b = em.prop('tball', ballModel);
  // ---- the beats: the hand in; the struggle (sharp tugs); POP (the hand flying out); it shown; the throws; tucked back in
  const reach = ramp(t, 0.15, 0.5) * (1 - ramp(t, 1.68, 1.8)), strain = bump(t, 0.55, 0.72, 1.6, 1.7);
  const jerk = t > 0.6 && t < 1.7 ? Math.pow(Math.abs(Math.sin((t - 0.6) * 8.5)), 4) : 0, pt = t - 1.7, pop = pt > 0 ? Math.exp(-6 * pt) * Math.sin(Math.min(pt * 9, Math.PI)) : 0;
  const show = ramp(t, 1.72, 2.05) * (1 - ramp(t, 4.95, 5.15)), tuck = ramp(t, 4.95, 5.25) * (1 - ramp(t, 5.45, 5.75)), out = t > 1.7 && t < 5.22;
  const ti = TOSS.findIndex(([a, z]) => t >= a && t < z), up = ti >= 0;
  b.visible = out;
  // ---- the ball: in his hand (a whole-hand hold round it), or up in the air between his hands' let-go and catch
  const bob = (-0.02 * strain - 0.015 * jerk) * kH;
  let look = null, hAl = null, hBk = null;
  if (!warm && out) {
    b.scale.setScalar(kH * (1 + 0.04 * Math.sin(t * 9)));      // (it throbs, a bit)
    if (up) { const [a, z] = TOSS[ti], s = st['t' + ti] || (st['t' + ti] = {});
      if (st.held) { K.letGo(em, 'R'); st.held = false; } if (b.parent !== em.scene) em.scene.attach(b);
      if (!s.p0) { s.p0 = b.position.clone(); s.r0 = b.rotation.x; }      // (where it left his hand: it lands back where his hand will be, the flick and the give allowed for)
      const T = z - a, k = (t - a) / T, p1 = _a.copy(s.p0).addScaledVector(Y, (handOff(z) - handOff(a)) * kH);
      b.position.lerpVectors(s.p0, p1, k).addScaledVector(Y, 4.9 * T * T * k * (1 - k)); b.rotation.x = s.r0 + 9 * (t - a);
      look = b.position;
    } else if (tuck > 0.5 || t < 1.87) { if (st.held) { K.letGo(em, 'R'); const h = r.holds && r.holds.lArmR; if (h) h.out = 0.999; st.held = false; }      // (the grip done with there and then, his hand still on its way: ending on its own 0.2s on, it turned his flat hand edge on for a frame)
       if (b.parent !== em.scene) em.scene.attach(b); look = b.position;      // (under his palm, pushed in: placed below)
    } else { st.held = K.hold(em, 'R', b, 'apple', { key: 'apple#tball' }); look = st.held ? b.position : null; }
  }
  // ---- his body: bent to it; leant back and knees going with each tug; watching the ball (up, and back down)
  let lk = 0; if (look) { const hp = K.fk(em, 'head', bob).p, dx = look.x - hp.x, dz = look.z - hp.z; lk = Math.atan2(look.y - hp.y, Math.max(0.15, Math.hypot(dx, dz))); }
  const lookUp = Math.max(0, lk), lookDn = Math.max(0, -lk);
  em.legsStand(0.12 + 0.04 * strain, 0.25 * strain + 0.12 * jerk);
  // (doubled over it while his hand's down there, hips tucked under, that shoulder dipped and turned in: his arm's 49cm from the shoulder to
  // the palm, and stood up straight the front of his shorts is 60 from it)
  const on = Math.max(reach, tuck), popped = t > 1.68 ? 1 - ramp(t, 1.74, 1.88) : 0;      // (popped: out it comes, under his palm, before his hand closes round it)
  P.pelvis.setFromAxisAngle(X, -0.24 * on - 0.04 * jerk);
  P.chest.setFromAxisAngle(X, 0.8 * on - 0.08 * jerk - 0.1 * pop - 0.1 * lookUp * show).multiply(_q.setFromAxisAngle(Z, 0.22 * on + Math.sin(t * 13) * 0.04 * strain)).multiply(_q.setFromAxisAngle(Y, 0.3 * on));
  const headDown = look ? -Math.max(-0.5, Math.min(1.0, lk)) * 0.8 : 0.75 * reach + 0.1 * strain;
  P.head.setFromAxisAngle(X, headDown + 0.1 * (1 - show) * tuck).multiply(_q.setFromAxisAngle(Z, 0.14 * strain * (0.5 + jerk)));
  K.face(em, { jaw: Math.max(0.12 * strain * (1 - jerk), 0.55 * pop, 0.28 * lookUp * show), blink: Math.max(0.75 * strain * jerk, 0.3 * strain), brow: Math.max(0.9 * pop, 0.45 * show * (1 - lookDn)) });
  // ---- his arms: the right one down the front of his shorts / up in front of him / back down; the left out for balance
  em.standArms('R', -1, [0.15, -0.9, 0.3], [-0.2, -0.5, 0.8]);
  em.standArms('L', 1, mixv([0.25, -1, 0.05], [0.45, -0.6, 0.3], strain), mixv([0.2, -1, 0.1], [0.6, -0.2, 0.5], strain));
  if (!warm) {
    // (the front of his shorts at the top of his legs, well under the waistband: the palm flat on it, fingers down, a cloth's thickness off, tugging
    // out and up; tucking it back, the ball between them till it's gone in. Placed by the wrist, as the hand's turned to lie on him)
    const n = onFront(em, 'pelvis', -0.01 * kH, r.parts.uLegL.def.a.y - 0.075 * kH, bob, _c, _b) && _b, thick = PALM + 1.3 * BALL_R * tuck * (1 - ramp(t, 5.12, 5.24));
    n.lerp(_a.set(0, 0, 1).applyQuaternion(K.fk(em, 'pelvis', bob).q), 0.8).normalize();      // (which way his front faces there, folds in the cloth apart)
    const al = K.leftOf(r, _a).multiplyScalar(0.42).addScaledVector(Y, -0.9); al.addScaledVector(n, -al.dot(n)).normalize();
    const palm = _c.addScaledVector(n, (thick + 0.03 * jerk) * kH).addScaledVector(Y, 0.02 * jerk * kH);
    const inT = palm.addScaledVector(al, -PALM_AT * kH);
    const H = K.onFloor(em, -0.12, 1.18 + handOff(t) / kH, 0.34, _d), at = _e.copy(inT).lerp(H, Math.max(show, Math.min(1, pop * 2)) * (1 - tuck)).addScaledVector(K.fwdOf(r, _f), 0.3 * bump(t, 1.69, 1.74, 1.79, 1.95) * kH);      // (out in front of him as it pops, not up through his belly)
    K.reach(em, 'R', at, THREE.MathUtils.lerp(0.075, r.handLen || 0.165 * kH, on), ramp(t, 0.15, 0.5) * (1 - ramp(t, 5.45, 5.75)), [0.6 + 0.4 * on, 0.6 - 0.3 * on], bob);      // (in, out, up and back in: never dropped in between)
    if (out && (tuck > 0.5 || t < 1.87)) { const p = _f.copy(at).addScaledVector(al, PALM_AT * kH).addScaledVector(n, -(PALM + 0.8 * BALL_R) * kH);      // (the ball under his palm: out it comes with it; and from where his hand had it, back in between his palm and his shorts)
      if (t < 1.87) b.position.copy(p); else { const o = st.off || (st.off = b.position.clone().sub(p)); b.position.copy(p).addScaledVector(o, 1 - ramp(tuck, 0.5, 0.85)); } }
    // (it's his own front he's holding: his arm isn't kept off it as it is the rest of the time (tommyanim.js clearArms turned the whole arm
    // out at the shoulder, and left the hand 30cm out to his side))
    // (eased off well before and after his hand's there, or it jumped 15 to 29cm in a frame as that came on and went off)
    const by = Math.max(ramp(on, 0, 0.4), bump(t, 1.6, 1.68, 1.72, 1.95), t > 5.3 ? 1 - ramp(t, 5.5, 5.8) : 0);
    if (by > 0.01) { const f = r.frameNo || 0, ar = r.armRoom || (r.armRoom = { f: 0, u: 0, l: 0 }); ar.f = f; ar.u = 0.14 * by; ar.l = 0.18 * by;
      // (the hand turned flat to him as it gets there, from the way his forearm has it, and back as it leaves)
      const A = anatomy(r), h = A && A.hands.R, k = Math.max(ramp(on, 0.2, 0.9), popped);
      if (h && (on > 0.01 || popped > 0)) { _q2.setFromAxisAngle(Y, -r.yaw); hAl = _f.copy(h.along).applyQuaternion(P.lArmR).lerp(al.applyQuaternion(_q2), k).normalize().toArray(); hBk = _f.copy(h.palm).negate().applyQuaternion(P.lArmR).lerp(n.applyQuaternion(_q2), k).normalize().toArray(); } }
  }
  if (!warm && t >= 5.22 && st.held) { K.letGo(em, 'R'); st.held = false; }
  // ---- the lines and the sounds
  em.at(t, 0.7, 'n', () => em.say('NNNGH...', null, 'grunt')); em.at(t, 1.2, 'o', () => em.say('IT\'S STUCK...'));
  em.at(t, 1.7, 'p', () => em.say('POP!', null, 'pop')); em.at(t, 2.0, 'a', () => em.say('THE FINAL BALL.'));
  TOSS.forEach(([a, z], i) => { em.at(t, a, 'w' + i, () => em.say('', null, 'whoosh')); em.at(t, z, 'c' + i, () => em.say('', null, 'slap')); });
  em.at(t, 5.2, 'in', () => em.say('', null, 'squish'));
  return { hand: { L: strain > 0.3 ? 'grip' : 'open', R: st.held ? undefined : hAl ? FLAT : up ? 'open' : undefined }, along: hAl && !st.held ? { R: hAl } : undefined, back: hBk && !st.held ? { R: hBk } : undefined, bob };
}

// ===================================================================== ONE DAY OLDER
// the badge: a big round birthday badge (a rolled tin rim, the printed face: I'M 1 DAY OLDER, stars) on two ribbon tails
const badgeTex = () => K.tex('tm-badge', 256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w * 0.42, h * 0.36, 10, w / 2, h / 2, w * 0.52); gr.addColorStop(0, '#fff7b0'); gr.addColorStop(0.55, '#ffd23f'); gr.addColorStop(1, '#f2a100'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const star = (x, y, R) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  g.fillStyle = '#ff4f8b'; for (const [x, y, s] of [[0.16, 0.5, 11], [0.84, 0.5, 11], [0.3, 0.86, 7], [0.7, 0.86, 7], [0.3, 0.13, 6], [0.7, 0.13, 6]]) star(x * w, y * h, s);
  g.strokeStyle = '#c2185b'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 9, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#c2185b'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitText(g, 'I\'M', w / 2, h * 0.24, 38, 120); fitText(g, '1 DAY', w / 2, h * 0.49, 86, 170); fitText(g, 'OLDER', w / 2, h * 0.73, 50, 150);
});
const badgeGeo = () => K.bake('tm-badge', () => {
  const tail = (sx) => { const s = new THREE.Shape(), w = 0.016, L = 0.058; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, -L); s.lineTo(0, -L + 0.01); s.lineTo(-w / 2, -L); s.closePath();
    return new THREE.ShapeGeometry(s).rotateZ(sx * 0.2).translate(sx * 0.009, -0.004, -0.0006); };
  return [[new THREE.TorusGeometry(0.0362, 0.0022, 8, 56).translate(0, 0, 0.003), 0], [new THREE.CylinderGeometry(0.0365, 0.0365, 0.0036, 56).rotateX(Math.PI / 2).translate(0, 0, 0.0018), 0],
    [new THREE.CircleGeometry(0.0358, 56).translate(0, 0, 0.0046), 1], [tail(1), 2], [tail(-1), 2]];
});
export function badgeModel() { const g = new THREE.Group(); g.name = 'badge';
  g.add(mesh(badgeGeo(), [phong(0xdadada, { shininess: 120, specular: 0x888888 }), phong(0xffffff, { map: badgeTex(), shininess: 70, specular: 0x555555 }), phong(0x1565c0, { shininess: 60, side: THREE.DoubleSide })])); return g; }
export function older(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, D = em.dur || 4.0;
  const bd = em.prop('badge', badgeModel);
  // ---- the beats: the badge on (it pops on); looked down at, polished; ONE. WHOLE. DAY. (a finger up, a jab on each word);
  // two taps on it; pointed at you; hands on his hips, a nod
  const on = ss((t - 0.06) / 0.16) * (1 + 0.3 * Math.sin(Math.min(1, Math.max(0, t - 0.06) / 0.32) * Math.PI)) * (1 - ramp(t, D - 0.3, D - 0.08));
  const admire = bump(t, 0.12, 0.3, 0.85, 1.05), polish = bump(t, 0.22, 0.4, 0.82, 1.0), one = bump(t, 0.9, 1.12, 1.78, 1.92);
  const jab = [1.0, 1.32, 1.62].reduce((m, w) => m + Math.exp(-14 * Math.max(0, t - w)) * (t > w ? 1 : 0) * Math.min(1, (t - w) * 30), 0);
  const tap = bump(t, 1.9, 2.02, 2.3, 2.42), taps = [2.06, 2.24].reduce((m, w) => Math.max(m, Math.exp(-Math.pow((t - w) / 0.045, 2))), 0);
  const point = bump(t, 2.38, 2.58, 3.2, 3.42), hips = ramp(t, 3.25, 3.55), nod = t > 3.55 ? Math.sin((t - 3.55) * 9) * Math.exp(-3 * (t - 3.55)) : 0;
  // ---- the badge, on his chest (left side), on his shirt
  const b0 = warm ? null : K.surface(r, 0.135 * kH, r.parts.chest.def.center.y + 0.045 * kH, 0.03 * kH);
  if (!warm) { bd.scale.setScalar(kH * Math.max(0.001, on)); bd.visible = on > 0.01;
    const at = _a.copy(b0.p).addScaledVector(b0.n, 0.002 * kH); K.pin(em, bd, 'chest', at, _q.setFromUnitVectors(Z, b0.n)); }
  // ---- him: chest puffed, chin up, head on one side, smug (eyebrows up, eyes half shut)
  em.legsStand(0.13, 0.02);
  P.pelvis.setFromAxisAngle(X, -0.03);
  P.chest.setFromAxisAngle(X, -0.12 + 0.06 * admire).multiply(_q.setFromAxisAngle(Y, -0.12 * point));
  P.head.setFromAxisAngle(X, 0.45 * admire - 0.14 * (1 - admire) + 0.08 * jab + 0.2 * tap + 0.12 * nod).multiply(_q.setFromAxisAngle(Z, 0.14 * (one + point + hips) * (1 - admire)));
  K.face(em, { jaw: 0.08 * jab, blink: 0.38 * (1 - admire) + 0.2 * admire, brow: 0.6 * (one + point) + 0.25 * hips + 0.3 * admire });
  // ---- his hands: L polishing the badge (little circles), then on his hip; R one finger up beside his face, tapping the
  // badge, pointing out at you, then on its hip
  em.standArms('L', 1, [0.25, -1, 0.05], [0.2, -1, 0.1]); em.standArms('R', -1, [0.25, -1, 0.05], [0.2, -1, 0.1]);
  if (!warm) {
    const n = _b, bp = onFront(em, 'chest', b0.p.x, b0.p.y, 0, _c, n), rub = 0.012 * kH;
    const pol = _d.copy(bp).addScaledVector(n, 0.03 * kH).add(_e.set(Math.cos(t * 16) * rub, Math.sin(t * 16) * rub * 0.8, 0));
    const hipY = r.parts.uLegL.def.a.y + 0.07 * kH;
    const hipL = onFront(em, 'pelvis', 0.15 * kH, hipY, 0, _e, null);
    K.reach(em, 'L', polish > hips ? pol : hipL.addScaledVector(K.leftOf(r, _a), 0.03 * kH), 0.05, Math.max(polish, hips), [0.8, 0.5]);
    // R: finger up / on the badge / out at you / hip
    const up = K.onFloor(em, -0.2, 1.56 - 0.03 * jab, 0.2, _a), tapAt = _d.copy(bp).addScaledVector(n, (0.012 + 0.04 * (1 - taps)) * kH);
    const ptAt = K.onFloor(em, -0.16, 1.42, 0.66, _c);
    const hipR = onFront(em, 'pelvis', -0.15 * kH, hipY, 0, _e, null).addScaledVector(K.leftOf(r, _b), -0.03 * kH);
    // (one place to the next, never back down to his side in between: up, onto the badge, out at you, his hip)
    const k2 = ramp(t, 1.8, 2.0), k3 = ramp(t, 2.32, 2.52), k4 = ramp(t, 3.2, 3.45);
    const at = up.lerp(tapAt, k2).lerp(ptAt, k3).lerp(hipR, k4);
    K.reach(em, 'R', at, 0.05 * k4, ramp(t, 0.9, 1.12), k2 > 0.5 && k3 < 0.5 ? [0.6, 0.5] : [0.9, 0.7]);
  }
  em.at(t, 0.08, 'on', () => em.say('', null, 'ting'));
  em.at(t, 1.0, 'a', () => em.say('ONE. WHOLE. DAY.')); [2.06, 2.24].forEach((w, i) => em.at(t, w, 't' + i, () => em.say('', null, 'tap')));
  em.at(t, 2.45, 'b', () => em.say('RESPECT YOUR ELDERS, RONNIE.'));
  // (the hand: the finger out from it going up till it's on his hip; turned for each: palm out, onto the badge, at you)
  const ph = t < 0.95 || t > 3.32 ? 0 : t < 1.9 ? 1 : t < 2.42 ? 2 : 3;
  return { hand: { L: 'open', R: ph ? 'point' : 'open' }, back: ph === 1 ? { R: [0, 0, -1] } : ph === 2 ? { R: [0, 1, 0] } : ph === 3 ? { R: [-1, 0.2, 0] } : undefined,
    along: ph === 1 ? { R: [0, 1, 0] } : ph === 2 ? { R: [0.4, -0.2, -1] } : ph === 3 ? { R: [0, 0.1, 1] } : undefined, bob: -0.005 * kH * hips };
}

// ===================================================================== JUST TRYING TO HELP
// the halo: a gold ring with a glow round it (the glow a ring too, flat, added light), over his head
const haloGlowTex = () => K.tex('tm-haloglow', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,230,120,0)'); gr.addColorStop(0.42, 'rgba(255,230,120,0.0)'); gr.addColorStop(0.68, 'rgba(255,224,110,0.85)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const GLOW = { m: null };
export function haloModel() { const g = new THREE.Group(); g.name = 'halo';
  g.add(mesh(K.geo('tm-halo', () => new THREE.TorusGeometry(0.12, 0.011, 12, 64).rotateX(Math.PI / 2)), K.mat.std(0xffcf40, { emissive: 0xffb300, emissiveIntensity: 0.85, metalness: 0.5, roughness: 0.3 })));
  const gm = GLOW.m || (GLOW.m = K.keepMat(new THREE.MeshBasicMaterial({ map: haloGlowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
  const gl = mesh(K.geo('tm-haloglow', () => new THREE.PlaneGeometry(0.42, 0.42).rotateX(-Math.PI / 2)), gm); gl.name = 'glow'; g.add(gl); return g; }
export function help(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm;
  const halo = em.prop('halo', haloModel), smoke = K.puff(em, 'hsmoke', 7);
  // ---- the beats: shrug (palms up, innocent), the halo; a bigger one (head wobbling); ...AND I'M OLDER THAN YOU (a finger
  // up, smug: the halo flickers and shorts out); a last little shrug
  const s1 = bump(t, 0.2, 0.45, 1.1, 1.35), s2 = bump(t, 1.4, 1.62, 2.15, 2.35) * 1.2, s3 = bump(t, 3.3, 3.5, 4.0, 4.25) * 0.8, sh = Math.max(s1, s2, s3);
  const older = bump(t, 2.35, 2.55, 3.15, 3.35), wob = s2 > 0.1 ? Math.sin((t - 1.4) * 11) * 0.12 * s2 : 0;
  const glowOn = ramp(t, 0.38, 0.6), out = t > 2.62, flick = t > 2.42 && t < 2.62 && Math.sin(t * 95) > -0.2;
  // ---- him: elbows in, forearms out, palms up; his head on one side, eyes up (innocent); then smug
  em.legsStand(0.11, 0.02);
  P.chest.setFromAxisAngle(X, -0.08 * sh - 0.05 * older).multiply(_q.setFromAxisAngle(Z, 0.04 * wob));
  P.head.setFromAxisAngle(X, 0.1 * sh - 0.12 * glowOn * (1 - older) - 0.1 * older).multiply(_q.setFromAxisAngle(Z, 0.26 * sh + wob + 0.12 * older));
  K.face(em, { jaw: 0.05, blink: 0.4 * older + 0.06, brow: 0.85 * sh * (1 - older) + 0.5 * older });
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const k = S === 'R' ? sh * (1 - older) : sh;
    em.standArms(S, sx, mixv([0.22, -1, 0.06], [0.3, -0.92, 0.15], k), mixv([0.2, -1, 0.12], [0.78, 0.06, 0.58], k)); }
  if (!warm && older > 0.01) K.reach(em, 'R', K.onFloor(em, -0.2, 1.55, 0.2, _a), 0, older, [0.9, 0.7]);
  // ---- the halo over his head (with his head, a little tipped with it); the smoke when it goes
  halo.visible = glowOn > 0.01 && !out && !(t > 2.42 && !flick); smoke.visible = false;
  if (!warm) K.late(em, () => { const h = r.parts.head, b = h.body, hq = _q2.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), hp = _b.set(b.position.x, b.position.y, b.position.z);
    const top = hp.addScaledVector(_c.set(0, 1, 0).applyQuaternion(hq), 0.13 * kH).addScaledVector(Y, (0.075 + 0.008 * Math.sin(t * 3.2)) * kH);
    halo.position.copy(top); halo.quaternion.identity().slerp(hq, 0.45); halo.scale.setScalar(kH * (0.6 + 0.4 * glowOn));
    const gl = halo.getObjectByName('glow'); if (gl) gl.visible = !flick || t < 2.42;
    if (out && t < 3.1) K.puffAt(smoke, top, 0.28 * kH, (t - 2.6) / 0.5); });
  em.at(t, 0.4, 'a', () => em.say('I\'M JUST TRYING TO HELP, RON ')); em.at(t, 0.42, 'h', () => em.say('', null, 'ting'));
  em.at(t, 2.4, 'b', () => em.say('...AND I\'M OLDER THAN YOU.')); em.at(t, 2.43, 'z', () => em.say('', null, 'zap'));
  return { hand: { L: 'palm', R: older > 0.3 ? 'point' : 'palm' }, back: older > 0.3 ? { L: [0, -1, 0], R: [0, 0, -1] } : { L: [0, -1, 0], R: [0, -1, 0] },
    along: older > 0.3 ? { R: [0, 1, 0] } : undefined, bob: -0.012 * sh * kH };
}

// ===================================================================== EAT YOUR GREENS
// the fork (steel: the handle, its neck, four tines curving up) with a floret of broccoli on it (its stalk on the tines,
// the head in little lumps, two greens); along +z, the floret's end
const forkGeo = () => K.bake('tm-fork', () => {
  const handle = K.slab(0.017, 0.0035, 0.115, 0.0075, 0.0012).translate(0, 0, -0.05), neck = new THREE.BoxGeometry(0.0075, 0.003, 0.03).translate(0, 0.001, 0.022);
  const head = K.slab(0.024, 0.0028, 0.02, 0.005, 0.0008).translate(0, 0.002, 0.044), parts = [[handle, 0], [neck, 0], [head, 0]];
  for (let i = 0; i < 4; i++) parts.push([new THREE.BoxGeometry(0.0034, 0.0026, 0.034).translate(0, 0, 0.017).rotateX(-0.12).translate(-0.0081 + i * 0.0054, 0.0028, 0.052), 0]);
  return parts; });
const floretGeo = () => K.bake('tm-floret', () => {
  const parts = [[new THREE.CylinderGeometry(0.0055, 0.0075, 0.026, 8).translate(0, 0.013, 0), 0]];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = i ? 0.011 + (i % 2) * 0.004 : 0, y = 0.03 + (i ? 0 : 0.005) - rr * 0.25;
    parts.push([K.lump(0.0095 + (i % 3) * 0.0015, 1, i).translate(Math.cos(a) * rr, y, Math.sin(a) * rr), 1 + (i % 2)]); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26; parts.push([new THREE.CylinderGeometry(0.0022, 0.003, 0.016, 5).rotateZ(Math.cos(a) * 0.6).rotateX(Math.sin(a) * 0.6).translate(Math.cos(a) * 0.004, 0.024, Math.sin(a) * 0.004), 0]); }
  return parts; });
export function forkModel() { const g = new THREE.Group(); g.name = 'fork';
  g.add(mesh(forkGeo(), phong(0xd8dde2, { shininess: 140, specular: 0xbbbbbb })));
  const fl = mesh(floretGeo(), [lam(0x9cc96b), lam(0x2e6b2a), lam(0x3f8a35)]); fl.name = 'floret'; fl.position.set(0, 0.006, 0.07); fl.rotation.x = -0.25; g.add(fl); return g; }
K.defineGrip('fork', 'pinch', { pf: [1, 2], pre: [40, 45, 18], face: '+y', into: '+z', abs: [0, 0, -0.07], depth: 0, dig: ['pinch', 'pinch', 'pinch', 'loose', 'loose'] });
const FLORET = [0, 0.04, 0.075];      // (the floret's top, in the fork's frame: what goes in a mouth)
// the flight: swoops either side (a figure of eight, 1.5 times round), in his own frame (x to his left, y up, z ahead)
const W = Math.PI * 2 * 1.5 / 1.9;
const flight = (t, out) => { const s = Math.max(0, t - 0.4); return out.set(-0.1 + 0.31 * Math.sin(W * s), 1.33 + 0.13 * Math.sin(2 * W * s), 0.42 + 0.07 * Math.cos(W * s)); };
const _f = new THREE.Vector3(), _g = new THREE.Vector3(), _h = new THREE.Vector3();
export function broccoli(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, D = em.dur || 4.6, st = warm ? {} : state(em, 'broc'), c = st.c || (st.c = new THREE.Vector3());
  const fork = em.prop('fork', forkModel);
  // ---- the beats: the fork up; the flight (swoops, banking); in to land at your mouth (EAT YOUR GREENS!, his mouth open to
  // show you); the wait; into his own mouth (chomp: the floret off the fork), chewing, a gulp
  const flyK = ramp(t, 0.1, 0.45) * (1 - ramp(t, 2.3, 2.6)), land = bump(t, 2.3, 2.6, 3.4, 3.6), self = bump(t, 3.38, 3.72, 4.05, 4.4), eaten = t > 3.86;
  const chew = t > 3.9 && t < 4.4 ? Math.max(0, Math.sin((t - 3.9) * 17)) : 0, bank = Math.cos(W * Math.max(0, t - 0.4)) * flyK;
  // ---- the fork: in his right hand, its tines along the way it's flying; at you; at his mouth
  if (!warm) {
    fork.scale.setScalar(kH * Math.max(0.001, ramp(t, 0.02, 0.22) * (1 - ramp(t, D - 0.25, D - 0.05)))); fork.visible = t < D - 0.06;
    const fl = fork.getObjectByName('floret'); if (fl) fl.visible = !eaten;
    // (which way it points: along the flight; out at you; into his mouth from his right, below and in front of it)
    const hand = K.endAt(em, 'lArmR', 'b', 0, _b), v = flight(t + 0.04, _c).sub(flight(t - 0.04, _d)).multiply(_h.set(1, 0.45, 1)).normalize();      // (its nose dipped and lifted, but less: a toy plane, not a dart)
    const dir = em.L(v.x, v.y, v.z, _f).sub(em.L(0, 0, 0, _e)).normalize().lerp(K.fwdOf(r, _e), Math.max(land, 1 - flyK)).normalize();
    const inW = em.L(0.45, 0.25, -0.85, _g).sub(em.L(0, 0, 0, _e)).normalize(), lipsW = K.lipsFK(em, 0, _a);
    if (self > 0.01) dir.lerp(inW, self).normalize();
    st.held = K.hold(em, 'R', fork, 'fork', { key: 'fork#tm', aim: { at: _c.copy(hand).add(dir), axis: '+z' } });
    K.toLips(em, c, fork, _d.set(...FLORET), ramp(self, 0.6, 1) * (eaten ? 0 : 1));
    // ---- his right hand along the flight, in to your mouth (a jiggle: come on), to his own (the fork's length back from it)
    const fp = flight(t, _d), at = K.onFloor(em, fp.x, fp.y, fp.z, _d);
    at.lerp(K.onFloor(em, -0.06, 1.47 + 0.012 * Math.sin(t * 15) * land, 0.62, _e), land);
    if (self > 0.01) at.lerp(_h.copy(lipsW).addScaledVector(inW, -0.17 * kH).add(c), self);
    em.standArms('R', -1, [0.2, -0.6, 0.6], [0.1, 0.2, 1]);
    K.reach(em, 'R', at, 0.03, Math.max(flyK, land, self), self > 0.3 ? [0.5, 0.9] : [0.7, 0.5]);
  }
  // ---- him: the other arm out as the wing, banking with it; leant in to land it; his lips buzzing as it flies
  em.legsStand(0.12, 0.03 + 0.06 * land);
  P.chest.setFromAxisAngle(Z, -0.12 * bank).multiply(_q.setFromAxisAngle(X, 0.12 * land + 0.06 * self));
  P.head.setFromAxisAngle(X, 0.1 * land + 0.12 * self - 0.05 * flyK).multiply(_q.setFromAxisAngle(Z, -0.08 * bank));
  em.standArms('L', 1, mixv(mixv([0.25, -1, 0.05], [0.97, -0.08 + 0.25 * bank, 0.1], flyK), [0.3, -0.9, 0.25], land), mixv(mixv([0.2, -1, 0.1], [0.98, -0.02 + 0.25 * bank, 0.05], flyK), [0.3, -0.5, 0.75], land));
  K.face(em, { jaw: Math.max((0.12 + 0.06 * Math.sin(t * 38)) * flyK, 0.72 * land * (1 - ramp(t, 3.3, 3.45)), 0.55 * self * (1 - ramp(t, 3.82, 3.9)), 0.3 * chew), blink: 0.55 * chew + 0.1, brow: 0.7 * land + 0.25 * flyK });
  em.at(t, 0.3, 'a', () => em.say(' HERE COMES THE AEROPLANE, RON...')); em.at(t, 0.4, 'p', () => em.say('', null, 'plane'));
  em.at(t, 2.6, 'b', () => em.say(' EAT YOUR GREENS!', null, 'plane'));
  em.at(t, 3.86, 'c', () => em.say('', null, 'chomp')); em.at(t, 4.0, 'm', () => em.say('', null, 'munch')); em.at(t, 4.38, 'g', () => em.say('', null, 'gulp'));
  return { hand: { L: flyK > 0.5 ? 'open' : 'open', R: st.held ? undefined : 'grip' } };
}
