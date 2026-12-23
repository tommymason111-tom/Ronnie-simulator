// EVERY CHARACTER'S OWN BODY, ONE SOURCE OF TRUTH (the owner's anatomy brief, 2026-12-08; the rules are in
// CHARACTER_ANIMATION_STANDARDS.md at the repo root). Every system that poses a hand, holds something in it or builds
// arms from it (emotes, grips, first person, phones, drinks) reads this, so a character's hands, wrists, forearms and
// skin are the same in everything they do. Animations change the POSE, never the anatomy:
//   - a hand is always the character's own scanned hand, posed on its own finger joints (rig.js digitPose, from
//     js/handrig.js) and turned at its own wrist. Nothing is swapped in for it and nothing is shrunk away to hide it.
//     (Until 2.31.346 the emotes swapped in a generic WebXR hand model (assets/hands/*.glb, a flat Lambert colour
//     guessed from the texture), with the real hand scaled to nothing at the wrist: the seam, the wrong tone, the wrist
//     pinched thin by the shrinking hand's share of the skin round it, and a hand sized for an average body.)
//   - a turn of the hand past what a wrist can bend is taken up by the forearm's roll about its own line (pronation and
//     supination, as a person does), never by bending the wrist further or twisting the skin of the hand.
//
//   anatomy(rag)                 the character's measured anatomy (once per model, cached): hands, arms, skin tones
//   HAND_SHAPES                  per-digit curls by name (0 straight .. 1 a full curl): fist, finger, point, palm...
//   poseHand(rag, side, shape, w, along, back)   the character's own hand this frame: digits curled to `shape`, the
//                                fingers turned to point `along` with the back of the hand towards `back` (world
//                                directions, or null to leave the wrist as it is), all eased in by w. Call it while the
//                                body is placed (rag.handsPre, run by ragdoll.js sync before the hands go on the arms)
//   releaseHand(rag, side)       the hand back to the rest of the game (no curls, no wrist turn of ours)
//   thumbOn(rag, side, at, w)    the thumb's tip on a point of what the hand holds (a swipe on a phone's screen)
//   handFrame(rag, side, F)      the own hand as it is now: wrist, fingers' way, back, across (world, undrawn), its
//                                turn, and `s`: the kits' held-prop offsets were laid out on an average hand 0.178m from
//                                wrist to middle fingertip, so they're scaled by the character's own hand against it
//   handPoint(rag, side, p, out) a point of the hand's bind pose (model metres) where it is now (world, undrawn)
//   skinTone(rag)                one person's skin head to toe: the scans' arms and hands were photographed (or made)
//                                apart from their faces, in another light, so their skin came out another colour (Harry's
//                                rosy hands under a pale grey face, Ronnie's pink hands under a tanned one). Measured once
//                                per model from his own texture: the face's skin against the hands', and the arms' skin
//                                brought to the face's in the material (ragdoll.js: a gain per colour, on skin-coloured
//                                texels only, eased over the joints by the skin weights). No colour is picked by hand
import * as THREE from 'three';
import { lend } from './letgo.js';

// how far each digit curls for each hand shape (0 straight .. 1 a tight fist). The thumb's curl swings it across the
// palm (rig.js digitPose); pinky is the little finger. Since 2.31.360 the hands are fine enough to close all the way
// (js/handmesh.js: joined fingers parted, each joint's bend spread over the skin round it), so a fist and the middle
// finger's other fingers fold right in (rig.js takes off what a finger's already bent in its scan); before, they stopped
// short at 0.8-0.9, coarse joints and joined fingers tearing through the back of the hand in spikes (2.31.346)
export const HAND_SHAPES = {
  fist: { thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1 },
  finger: { thumb: 1, index: 1, middle: 0, ring: 1, pinky: 1 },
  palm: { thumb: 0.15, index: 0.08, middle: 0.06, ring: 0.1, pinky: 0.14 },
  goggle: { thumb: 0.45, index: 0.62, middle: 0.2, ring: 0.18, pinky: 0.15 },
  grip: { thumb: 0.6, index: 0.7, middle: 0.72, ring: 0.75, pinky: 0.78 },
  glass: { thumb: 0.42, index: 0.4, middle: 0.43, ring: 0.47, pinky: 0.52 },
  open: { thumb: 0.15, index: 0.1, middle: 0.12, ring: 0.14, pinky: 0.16 },
  point: { thumb: 0.75, index: 0, middle: 0.82, ring: 0.85, pinky: 0.88 },
  spidey: { thumb: 0.1, index: 0, middle: 0.82, ring: 0.85, pinky: 0 },
  peace: { thumb: 0.8, index: 0, middle: 0, ring: 0.85, pinky: 0.88 },
  ok: { thumb: 0.8, index: 0.95, middle: 0.04, ring: 0.06, pinky: 0.1 },
};
const DIG = ['thumb', 'index', 'middle', 'ring', 'pinky'];
// the most a wrist bends (flexion/extension, radial/ulnar together) before the forearm has to roll instead (degrees)
const WRIST_MAX = 75 * Math.PI / 180;

// HANDS SET BY EYE (the owner, 2026-12-13: "fingers are still wrong"), where a fist fitted to the hand (js/rig.js fistFit)
// still came out wrong, against a real fist: each finger's [knuckle, middle, end joint] degrees (the knuckle's from the
// hand's own line), first finger to little, per hand. Harry: his long fingers fitted to his palm curled out past it in
// loops; a real fist's knuckles bend less and its middle and end joints more (tucked in under the palm)
export const FIST_POSE = {
  harry: { L: [[80, 120, 75], [80, 120, 75], [80, 120, 75], [80, 120, 75]], R: [[80, 120, 75], [80, 120, 75], [80, 120, 75], [80, 120, 75]] },
};

// what isn't on the model: whether the forearms are bare (short sleeves) or covered to the wrist (the hands and wrist
// joins are checked against it: tests/anatomy.test.mjs)
export const STATIC = {
  tommy: { sleeves: 'short' }, ronnie: { sleeves: 'short' }, ethan: { sleeves: 'short' }, ben: { sleeves: 'short' }, lewis: { sleeves: 'short' },
  chloe: { sleeves: 'short' }, aidanw: { sleeves: 'short' }, aidan: { sleeves: 'long' }, dylan: { sleeves: 'long' }, ian: { sleeves: 'short' },
  oliver: { sleeves: 'long' }, noah: { sleeves: 'short' }, harry: { sleeves: 'long' }, alfie: { sleeves: 'short' }, connor: { sleeves: 'short' }, joe: { sleeves: 'long' },
};

const V = (a) => new THREE.Vector3(a.x, a.y, a.z);
// the skin round an axis at a point: the mean distance from the axis of the skin within a thin slice there (model metres)
function girth(pos, at, ax, keep, slice = 0.006, rmax = 0.09, count = pos.count) {
  let s = 0, n = 0; const v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < count; i++) { if (keep && !keep(i)) continue; v.fromBufferAttribute(pos, i); d.subVectors(v, at); const a = d.dot(ax); if (Math.abs(a) > slice) continue;
    const r = d.addScaledVector(ax, -a).length(); if (r > rmax) continue; s += r; n++; }
  return n > 4 ? s / n : 0;
}
const CACHE = new WeakMap();
export function anatomy(rag) {
  if (!rag || !rag.mesh || !rag.handAxes) return null;
  if (rag.anatomy && rag.anatomy.mesh === rag.mesh) return rag.anatomy;
  const geo = rag.mesh.geometry; let A = CACHE.get(geo);
  if (!A) {
    // (the scan's own points only: js/handmesh.js adds finer ones to the hands after them, thickest round the palm's edge)
    const n0 = Math.min(geo.userData.handN0 || Infinity, geo.attributes.position.count);
    const pos = geo.attributes.position, si = geo.attributes.skinIndex, kH = rag.height / 1.68, hands = {}, arms = {};
    const coarse = (i) => (rag.coarseOf ? rag.coarseOf(si.getX(i)) : si.getX(i));
    for (const S of ['L', 'R']) {
      const side = 'lArm' + S, ax = rag.handAxes[side], D = rag.digits && rag.digits[side], part = rag.parts[side], up = rag.parts['uArm' + S]; if (!ax || !part) continue;
      // (the wrist: the joint the hand turns about (js/ragdoll.js turns the hand's skin round handAxes' wrist), not where the
      // hand's own analysis (js/handrig.js) starts it: 15-41mm apart on Ethan, Ben, Ian, Alfie and Connor, which put a point
      // on a bent hand (handPoint) up to 5cm out)
      const wrist = ax.wrist.clone(), along = (D ? D.along : ax.along).clone().normalize(), palm = (D ? D.palm : ax.palm).clone();
      palm.addScaledVector(along, -palm.dot(along)).normalize(); const across = new THREE.Vector3().crossVectors(palm, along).normalize();
      const el = part.def.a.clone(), fore = wrist.clone().sub(el), fl = fore.length(); fore.normalize();
      const li = rag.list.indexOf(part), hb = rag.handBone[side];
      // (the skin on this arm: anything but the trunk's, the legs', the head's and the other arm's; a rig's twist bones count)
      const not = new Set(['pelvis', 'chest', 'head', 'uLegL', 'uLegR', 'lLegL', 'lLegR', 'uArm' + (S === 'L' ? 'R' : 'L'), 'lArm' + (S === 'L' ? 'R' : 'L')].map(n => rag.parts[n] ? rag.list.indexOf(rag.parts[n]) : -1));
      const onArm = si ? (i) => !not.has(coarse(i)) : null;
      hands[S] = { own: true, side, wrist, along, palm, across, HL: D ? D.HL : rag.handLen || 0.18 * kH, digits: !!D,
        width: 0, wristR: girth(pos, wrist, fore, onArm, 0.01, 0.09, n0), forearmR: girth(pos, el.clone().lerp(wrist, 0.55), fore, onArm, 0.02, 0.09, n0) };      // (the scans' forearms are coarse: a wider slice)
      // across the knuckles: the hand's skin a third of the way down it, from one side to the other
      { const at = wrist.clone().addScaledVector(along, hands[S].HL * 0.32), v = new THREE.Vector3(); let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < pos.count; i++) { if (onArm && !onArm(i)) continue; v.fromBufferAttribute(pos, i).sub(at); if (Math.abs(v.dot(along)) > 0.008 || Math.abs(v.dot(palm)) > 0.03) continue; const x = v.dot(across); lo = Math.min(lo, x); hi = Math.max(hi, x); }
        hands[S].width = hi > lo ? hi - lo : 0; }
      arms[S] = { upper: up ? up.def.a.distanceTo(up.def.b) : 0, fore: fl };
    }
    A = { kH, hands, arms, skin: null };
    CACHE.set(geo, A);
  }
  const who = rag.who || rag.modelKey || null;
  return (rag.anatomy = Object.assign({ mesh: rag.mesh, who }, A, STATIC[who] || {}));
}

// ------------------------------------------------------------------ one skin tone, head to toe
// (sRGB 0-255 -> linear 0-1)
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
// skin, not a sleeve, a watch, hair or a shadow: reddish, not grey, black or an orange jacket (emotes.js skinColour's test)
const skinLike = (r, g, b) => r > 35 && r >= g && g >= b * 0.95 && b / r > 0.28 && g / r > 0.45 && g / r < 0.93;
// (a texel is one whole number, red green blue: a little list of three for each was tens of MB thrown away a person as they loaded)
const sum3 = (c) => (c >> 16) + (c >> 8 & 255) + (c & 255);
// the skin's colour from a set of texels: the lighter part of them (not the stubble, brows, creases and shadows baked in), linear
function skinStat(S) {
  if (S.length < 12) return null; S.sort((p, q) => sum3(p) - sum3(q));
  const a = Math.floor(S.length * 0.35), b = Math.max(a + 1, Math.floor(S.length * 0.8)), o = [0, 0, 0];
  for (let i = a; i < b; i++) { const c = S[i]; o[0] += lin(c >> 16); o[1] += lin(c >> 8 & 255); o[2] += lin(c & 255); }
  return o.map(x => x / (b - a));
}
const TONE = new WeakMap();
// WORKED OUT ONCE A PERSON, not once a body: each new body has a shape of its own, so Imposter's thrown-out film (impeject.js)
// read the same people's pictures back off the graphics chip and went over every point of them again at every vote. Kept
// by the small picture it's read from (one a person's model, and gone when that is: ragdoll.js skinOf), under a print of
// everything else it's worked out from (of the points, every seventh number: a body that differs, in its size, the quality's
// detail or its hands, differs all over): one that's any different is worked out itself.
// Every body reads the one list of the points' numbers (lent: js/letgo.js, so a body let go of leaves it be: squad.js dispose)
const ONCE = new WeakMap();
function printOf(rag, mesh, geo, DG, HN) {
  const sum = [];
  for (const a of [...['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].map(n => geo.attributes[n]), geo.index]) { if (!a) continue; const A = a.array;
    if (!A || a.isInterleavedBufferAttribute || A.byteOffset % 4) return null;
    const W = new Uint32Array(A.buffer, A.byteOffset, A.byteLength >> 2); let h = 2166136261, k = 5381; for (let i = 0; i < W.length; i += 7) { h = Math.imul(h ^ W[i], 16777619); k = (Math.imul(k, 33) + W[i]) | 0; } sum.push(A.length, h, k); }
  const hd = rag.parts.head.def, V = (v) => v ? [v.x, v.y, v.z] : 0, c = rag.rig && rag.rig.coarse;
  return JSON.stringify([sum, !!rag.armsToned, mesh.material.map.flipY !== false, V(hd.a), V(hd.b), HN.map(H => [V(H.wr), V(H.al), V(H.pa), H.HL]), [...DG], rag.list.map(q => q.def.name), mesh.skeleton ? mesh.skeleton.bones.map(b => b.name) : 0, c ? Array.from(c) : 0]);
}
export function skinTone(rag) {
  const mesh = rag && rag.mesh, geo = mesh && mesh.geometry; if (!geo || !rag.parts || !rag.list) return null;
  let T = TONE.get(geo); if (T !== undefined) return T; T = null;
  try {
    const img = mesh.material.map && mesh.material.map.userData && mesh.material.map.userData.thumb, uv = geo.attributes.uv, pos = geo.attributes.position, nrm = geo.attributes.normal;
    const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    if (img && uv && pos && nrm && si && sw) {
      const HN = [];
      for (const S of ['L', 'R']) { const side = 'lArm' + S, D = rag.digits && rag.digits[side], ax = rag.handAxes && rag.handAxes[side]; if (D || ax) HN.push({ wr: (D ? D.wrist : ax.wrist), al: (D ? D.along : ax.along).clone().normalize(), pa: (D ? D.palm : ax.palm).clone().normalize(), HL: D ? D.HL : 0.18 }); }
      // (the fingers' bones: a palm's tone is its own, the fingers' skin is left as it is)
      const DG = new Set(); for (const S of ['L', 'R']) { const D = rag.digits && rag.digits['lArm' + S]; if (D) for (const k in D.h.roles) DG.add(D.h.roles[k]); }
      const print = printOf(rag, mesh, geo, DG, HN); let known = ONCE.get(img); if (!known) ONCE.set(img, known = new Map());
      const K = print && known.get(print); if (K) { if (K.w) geo.setAttribute('aTone', new THREE.BufferAttribute(K.w, 1)); TONE.set(geo, K.T); return K.T; }
      const px = img.__px, N = px ? 128 : img.width, read = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, N, N); return g.getImageData(0, 0, N, N).data; };      // (__px: read as the model came, ragdoll.js skinOf)
      const d = px || read(), flip = mesh.material.map.flipY !== false;
      const texAt = (uu, vv) => { const x = Math.min(N - 1, Math.max(0, Math.floor(uu * N))), y = Math.min(N - 1, Math.max(0, Math.floor((flip ? 1 - vv : vv) * N))), k = (y * N + x) * 4; return d[k] << 16 | d[k + 1] << 8 | d[k + 2]; };
      const coarse = (j) => (rag.coarseOf ? rag.coarseOf(j) : j), at = (n) => rag.parts[n] ? rag.list.indexOf(rag.parts[n]) : -2;
      const head = at('head'), bones = mesh.skeleton ? mesh.skeleton.bones : [], arm = new Map();
      // (the arm's bones: by name in a rig (its twist bones too), the ragdoll's arm parts in a plain body)
      const isArm = (j) => { const c = coarse(j); let k = arm.get(c); if (k === undefined) { const b = bones[c], n = b && b.name || '', pn = rag.list[c] && rag.list[c].def.name;
        k = /^(upperarm|forearm|lowerarm|hand|fingers|middle|thumb|index|ring|pinky|elbow|wrist)/i.test(n) || /^[ul]Arm[LR]$/.test(pn || ''); arm.set(c, k); } return k; };
      // (and the legs' (not the feet: shoes): bare legs under shorts are the same person's skin as the face too)
      const leg = new Map(), isLeg = (j) => { const c = coarse(j); let k = leg.get(c); if (k === undefined) { const b = bones[c], n = b && b.name || '', pn = rag.list[c] && rag.list[c].def.name;
        k = /^(thigh|shin|calf|knee|leg)/i.test(n) || /^[ul]Leg[LR]$/.test(pn || ''); leg.set(c, k); } return k; };
      // (the face: the front of the head from the chin to the brows (hair, brows, eyes and a cap's peak aren't skin-coloured
      // and are left out by the colour test; stubble and shadows by taking the lighter middle of what's left))
      const hd = rag.parts.head.def, hy0 = hd.a.y, hh = (hd.b ? hd.b.y : hy0 + 0.25) - hy0, fy0 = hy0 + 0.08 * hh, fy1 = hy0 + 0.6 * hh, fz = hd.a.z;
      const face = [], hand = [], legs = [], palm = [], fing = [], pw = new Float32Array(pos.count), lw = new Float32Array(pos.count), w = new Float32Array(pos.count), v = new THREE.Vector3(), u = new THREE.Vector3();
      const n = new THREE.Vector3();
      const reg = new Uint8Array(pos.count);      // (1 the face, 2 the back of a hand, 3 a leg, 4 a palm, 5 a finger's underside)
      for (let i = 0; i < pos.count; i++) {
        // (the arm's share of this point of skin: its skin weights on the arm's bones, so the change eases in over the
        // shoulder and never stops at a line)
        let a = 0, l = 0; for (let k = 0; k < 4; k++) { const wk = sw.getComponent(i, k); if (!(wk > 0)) continue; const j = si.getComponent(i, k); if (isArm(j)) a += wk; else if (isLeg(j)) l += wk; } w[i] = a; lw[i] = l;
        if (l > 0.9) { reg[i] = 3; continue; }
        if (coarse(si.getX(i)) === head && sw.getX(i) > 0.8 && nrm.getZ(i) > 0.3) { const y = pos.getY(i); if (y > fy0 && y < fy1 && pos.getZ(i) > fz) reg[i] = 1; continue; }
        if (a > 0.9) { v.fromBufferAttribute(pos, i); for (const H of HN) { const t = u.copy(v).sub(H.wr).dot(H.al); if (t > 0.01 && t < H.HL && v.distanceTo(H.wr) < H.HL && (n.fromBufferAttribute(nrm, i).dot(H.pa) < -0.3 || n.dot(H.pa) > 0.3)) { let fs = 0; for (let k = 0; k < 4; k++) if (DG.has(si.getComponent(i, k))) fs += sw.getComponent(i, k);
          reg[i] = n.dot(H.pa) < 0 ? 2 : fs > 0.7 ? 5 : 4; if (reg[i] === 4) pw[i] = Math.min(1, (n.dot(H.pa) - 0.1) / 0.4) * Math.max(0, 1 - 1.5 * fs); break; } } }      // (the back of the hand: palms are lighter)
      }
      // (the texture over each triangle of those, not only at its corners: a face has few corners and many texels)
      const ix = geo.index, nt = ix ? ix.count / 3 : pos.count / 3, BC = [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [0.45, 0.45], [0.1, 0.45], [0.45, 0.1]];
      for (let t = 0; t < nt; t++) {
        const a0 = ix ? ix.getX(t * 3) : t * 3, a1 = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, a2 = ix ? ix.getX(t * 3 + 2) : t * 3 + 2, R = reg[a0] || reg[a1]; if (!R || (reg[a0] === R) + (reg[a1] === R) + (reg[a2] === R) < 2) continue;
        for (const [b1, b2] of BC) { const b0 = 1 - b1 - b2, uu = uv.getX(a0) * b0 + uv.getX(a1) * b1 + uv.getX(a2) * b2, vv = uv.getY(a0) * b0 + uv.getY(a1) * b1 + uv.getY(a2) * b2;
          const c0 = texAt(uu, vv); if (skinLike(c0 >> 16, c0 >> 8 & 255, c0 & 255)) (R === 1 ? face : R === 2 ? hand : R === 4 ? palm : R === 5 ? fing : legs).push(c0); }
      }
      const F = skinStat(face), Hd = skinStat(hand);
      if (F && Hd) {
        // (the colour's balance in full (the scans' white balance: rosy hands under a grey face); its brightness only a
        // little (baked-in light and shade differ from part to part of a scan, and a face is lit from above))
        const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], lr = lum(F) / Math.max(1e-4, lum(Hd)), lk = Math.min(1.15, Math.max(0.87, lr));
        // (arms evened out and given their tone in the model's own picture (tools/rig/armtone.py: Chloe, Ben, Dylan, Aidan W):
        // no tint on top, which also took Ben's beige sleeves and Dylan's for skin and turned them pink)
        const gain = rag.armsToned ? [1, 1, 1] : F.map((x, k) => Math.min(1.25, Math.max(0.8, x / Math.max(1e-4, Hd[k]) / lr)) * lk);
        // (the legs the same way, when enough bare leg shows (shorts): their points carry their share as a negative weight)
        // (only texels of the face's own hue: trousers can be skin-coloured enough (Ian's olive ones), and are left alone
        // unless most of what's on the legs is skin)
        const sr = F.map(x => Math.pow(x, 1 / 2.2)), near = legs.filter(c => Math.abs((c >> 8 & 255) / (c >> 16) - sr[1] / sr[0]) < 0.08 && Math.abs((c & 255) / (c >> 16) - sr[2] / sr[0]) < 0.1);
        const Lg = near.length >= 150 && near.length >= 0.5 * legs.length ? skinStat(near) : null, lrL = Lg ? lum(F) / Math.max(1e-4, lum(Lg)) : 1, lkL = Math.min(1.15, Math.max(0.87, lrL));
        const gainL = Lg ? F.map((x, k) => Math.min(1.25, Math.max(0.8, x / Math.max(1e-4, Lg[k]) / lrL)) * lkL) : null;
        if (gainL) for (let i = 0; i < w.length; i++) if (lw[i] > 0 && !(w[i] > 0)) w[i] = -lw[i];
        // (and a palm baked darker than the rest of its hand (Ronnie's: brown under pale fingers), brought to it, its points
        // carrying 1 + their palm's share (the palm's facing, eased in round the side of the hand and up into the fingers))
        const Pm = skinStat(palm), Fg = skinStat(fing), Tg = Fg && lum(Fg) > lum(Hd) ? Fg : Hd, lrP = Pm ? lum(Tg) / Math.max(1e-4, lum(Pm)) : 1, gainP = lrP > 1.12 ? Tg.map((x, k) => Math.min(1.8, Math.max(0.8, x / Math.max(1e-4, Pm[k])))) : null;
        if (gainP) for (let i = 0; i < w.length; i++) if (pw[i] > 0 && w[i] > 0.9) w[i] = 1 + pw[i];
        T = { face: F, hand: Hd, leg: Lg, palm: Pm, fingers: Fg, gain, gainL, gainP, n: [face.length, hand.length, legs.length, palm.length, fing.length] };
        geo.setAttribute('aTone', new THREE.BufferAttribute(w, 1));
      }
      if (print) { if (known.size >= 4) known.clear(); known.set(print, { T, w: T && lend(w) }); }
    }
  } catch (e) { console.warn('skin tone', e); T = null; }
  TONE.set(geo, T); return T;
}

// ------------------------------------------------------------------ posing the character's own hand
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3();
const I = new THREE.Quaternion();
// a turn taking the frame (along a0, back b0) to (along a1, back b1)
function frameTurn(a0, b0, a1, b1, out) {
  _c.copy(b0).addScaledVector(a0, -b0.dot(a0)).normalize(); _d.crossVectors(a0, _c);
  _m.makeBasis(a0, _c, _d);
  _e.copy(b1).addScaledVector(a1, -b1.dot(a1)); if (_e.lengthSq() < 1e-8) { _e.copy(_c); _e.addScaledVector(a1, -_e.dot(a1)); } _e.normalize(); _f.crossVectors(a1, _e);
  _m2.makeBasis(a1, _e, _f).multiply(_m.transpose());
  return out.setFromRotationMatrix(_m2);
}
export function poseHand(rag, side, shape, w = 1, along = null, back = null) {
  const hp = rag.handPose && rag.handPose[side], A = anatomy(rag), S = side.slice(-1), H = A && A.hands[S]; if (!hp || !H) return;
  w = Math.max(0, Math.min(1, w));
  // the fingers: each digit's own curl
  const c = (typeof shape === 'object' && shape) ? shape : HAND_SHAPES[shape] || HAND_SHAPES.open;
  const fc = hp.fc && hp.fc.length === 5 ? hp.fc : (hp.fc = new Float32Array(5));
  for (let d = 0; d < 5; d++) fc[d] = (c[DIG[d]] ?? (d === 4 ? c.little : 0) ?? 0) * w;
  hp.ownPose = rag.frameNo || 0; hp.pw = w; hp.pwFc = fc;      // (how much of the hand the pose has: the rest is at rest, js/rig.js digitPose)
  // the wrist: turned so the fingers point along `along` and the back of the hand faces `back` (world)
  if (!along && !back) { hp.q.identity(); return; }
  const part = rag.parts[side], body = part.body; rag.group && rag.group.updateWorldMatrix(true, false);
  const bq = (rag.group ? rag.group.getWorldQuaternion(_gq) : _gq.identity()).multiply(_q.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w));
  const inv = _q2.copy(bq).invert();
  const a1 = _a.copy(along || _b.copy(H.along).applyQuaternion(bq)).normalize().applyQuaternion(inv);
  const b1 = _b.copy(back || _c.copy(H.palm).negate().applyQuaternion(bq)).applyQuaternion(inv);
  const want = frameTurn(H.along, _e.copy(H.palm).negate(), a1.clone(), b1.clone(), _q3);
  if (w < 1) want.slerp(I, 1 - w);
  // swing x twist about the forearm's own line: the twist is the forearm's roll, the swing the wrist's bend (limited)
  const fa = _d.copy(H.wrist).sub(part.def.a).normalize(), dd = want.x * fa.x + want.y * fa.y + want.z * fa.z;
  const tw = new THREE.Quaternion(fa.x * dd, fa.y * dd, fa.z * dd, want.w).normalize(), swing = want.clone().multiply(tw.clone().invert());
  if (swing.w < 0) { swing.x = -swing.x; swing.y = -swing.y; swing.z = -swing.z; swing.w = -swing.w; }
  const ang = 2 * Math.acos(Math.min(1, swing.w)); if (ang > WRIST_MAX) swing.slerp(I, 1 - WRIST_MAX / ang);
  hp.q.copy(swing).multiply(tw);
  // (the forearm rolls with it: its bone turned about its own line, through the elbow, as grips.js does)
  const li = rag.list.indexOf(part), bone = rag.bones[li];
  if (bone && rag.rig) { const cc = rag.rig.centre[li], dv = _e.copy(part.def.a).sub(cc);
    bone.position.add(dv.sub(_f.copy(dv).applyQuaternion(tw)).applyQuaternion(bone.quaternion)); bone.quaternion.multiply(tw); }
}
export function releaseHand(rag, side) { const hp = rag && rag.handPose && rag.handPose[side]; if (!hp) return; hp.fc = null; hp.curl = 0; hp.mid = 0; hp.q.identity(); hp.ownPose = 0; hp.thumbAt = null; }
// the thumb's tip put on a point of the thing the hand holds (js/grips.js: its own frame, e.g. a spot on a phone's screen),
// over whatever the grip did with it, w of the way: a thumb swiping (Harry's SWIPE RIGHT). Its two joints bend as far as
// takes the tip that far from its root, then the root swings it there. null lets it go. Set before the body's placed
export function thumbOn(rag, side, at = null, w = 1) { const hp = rag && rag.handPose && rag.handPose[side]; if (hp) { hp.thumbAt = at; hp.thumbW = w; } }
const _t0 = new THREE.Vector3(), _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3(), _tq0 = new THREE.Quaternion(), _tq1 = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tq = new THREE.Quaternion();
// (rig.js digitPose: D the hand's digits, T the held thing's place in the hand's bind, p the point on it, out the joint turns)
export function thumbIK(D, T, p, w, out, amax = 0.6) {
  if (!D || !D.h || !D.h.thumb || !(w > 0)) return; const th = D.h.thumb, C = D.piv[0], M = D.piv[1], Ij = D.piv[2], fx = D.ax[1];
  const tip = _t0.set(th.tip[0], th.tip[1], th.tip[2]), tgt = _t1.copy(p).applyMatrix4(T), want = tgt.distanceTo(C);
  // (how far the two joints bend: the one that puts the tip that far from the root, out of a few (-20 to 110 degrees: a fist's thumb bends far))
  let best = 0, bd = Infinity;
  for (let i = 0; i <= 24; i++) { const f = -0.35 + 2.35 * i / 24; _tq1.setFromAxisAngle(fx, f * 0.55); _tq2.setFromAxisAngle(fx, f * 0.8);
    _t2.copy(tip).sub(Ij).applyQuaternion(_tq2).add(Ij).sub(M).applyQuaternion(_tq1).add(M); const e = Math.abs(_t2.distanceTo(C) - want); if (e < bd) { bd = e; best = f; } }
  _tq1.setFromAxisAngle(fx, best * 0.55); _tq2.setFromAxisAngle(fx, best * 0.8);
  _t2.copy(tip).sub(Ij).applyQuaternion(_tq2).add(Ij).sub(M).applyQuaternion(_tq1).add(M).sub(C).normalize();
  _tq0.setFromUnitVectors(_t2, _t3.copy(tgt).sub(C).normalize());
  // (the root swung no more than a real thumb's base swings across a fist: a target out of reach (Ben's short thumb, Lewis's
  // long one) swung it on round the hand, stretching its web into a sheet or pointing it out in front. A fist's (amax)
  // swings further, to a target its bend reaches: held to the first, Alfie's, Connor's and Tommy's thumbs were left
  // standing out beside the fist, a claw (hands rework, 2026-12-14))
  { const a = 2 * Math.acos(Math.min(1, Math.abs(_tq0.w))), AM = bd < 0.008 ? amax : 0.6; if (a > AM) { _tq.copy(_tq0); _tq0.identity().slerp(_tq, AM / a); } }
  [_tq0, _tq1, _tq2].forEach((q, sg) => { const o = sg * 4; _tq.set(out[o], out[o + 1], out[o + 2], out[o + 3]).slerp(q, Math.min(1, w)); out[o] = _tq.x; out[o + 1] = _tq.y; out[o + 2] = _tq.z; out[o + 3] = _tq.w; });
}

// ------------------------------------------------------------------ where the hand is
// a bind-pose point of the hand where it is now (world, before the body's drawn bigger: emotes' drawProps does that)
export function handPoint(rag, side, p, out = new THREE.Vector3()) {
  const part = rag.parts[side], b = part.body, hp = rag.handPose && rag.handPose[side], A = anatomy(rag), H = A && A.hands[side.slice(-1)];
  out.copy(p); if (hp && H && hp.q.w < 0.99999) out.sub(H.wrist).applyQuaternion(hp.q).add(H.wrist);
  return out.sub(part.def.center).applyQuaternion(_q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(_a.set(b.position.x, b.position.y, b.position.z));
}
// the hand's turn now (world): the forearm's, then the wrist's
export function handQuat(rag, side, out = new THREE.Quaternion()) {
  const b = rag.parts[side].body, hp = rag.handPose && rag.handPose[side]; out.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
  return hp ? out.multiply(hp.q) : out;
}
// the hand's frame as the emote kits use it: wrist (wr), fingers' way (along = -z), back of the hand (+y), across (x),
// the turn q of that frame, and s (above)
export function handFrame(rag, side, F) {
  const A = anatomy(rag), H = A && A.hands[side.slice(-1)]; if (!H) return null;
  const q = handQuat(rag, side, _q2); handPoint(rag, side, H.wrist, F.wr);
  F.along.copy(H.along).applyQuaternion(q).normalize(); F.back.copy(H.palm).negate().applyQuaternion(q); F.back.addScaledVector(F.along, -F.back.dot(F.along)).normalize();
  const z = _a.copy(F.along).negate(); F.x.crossVectors(F.back, z).normalize();
  F.q.setFromRotationMatrix(_m.makeBasis(F.x, F.back, z)); F.s = H.HL / 0.178;
  return F;
}
