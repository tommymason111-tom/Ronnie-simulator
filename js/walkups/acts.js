// WHAT EACH OF THE SIXTEEN DOES AS THEY'RE PICKED (js/walkups.js plays them; docs/walkups.md says who does what and how to change one).
//   move: whose turn (js/walkups/moves.js), flip: the other way round, speed; z, x: how far back and to the side they start (metres); late: over 1, more of the coming up is at the end
//   lead: when the eyes go (at), how quickly (s) and how far over the shoulder (deg); arms: how much of the recorded arms' swing
//   at: when they start to do their own thing, dur: all of it, f(em, H, s, n): the thing, s seconds in, n long (H: js/idles/kit.js), face(s, t): what their face does
import * as THREE from 'three';
import * as K from '../idles/kit.js';
const { ramp, span, go, front, onBody, mouth, face, v3, lerp, FIST, LOOSE, POINT, OPEN, THUMB, CUP, PALM, TIPS, Y, X, Z } = K, _q = new THREE.Quaternion();
const nod = (em, part, p, y = 0, r = 0) => em.c.rag.pose[part].premultiply(_q.setFromEuler(new THREE.Euler(p, y, r, 'YXZ')));
// how much of the hands is this (the rest is how they hang): in as it starts, out as it ends
const hands = (s, n) => span(s, 0, 0.22, n - 0.24, n);

// RONNIE: caught at it. A look over his shoulder, round he strolls, the last of it wiped off his mouth with the back of his hand, and a thumb at himself: the man himself
function ronnie(em, H, s, n) {
  const up = ramp(s, 0, 0.5), at = ramp(s, 0.46, 0.8), me = ramp(s, 0.78, 1.22), tap = 0.022 * (Math.sin(Math.PI * K.ramp(s, 1.26, 1.5)) ), off = 1 - ramp(s, n - 0.62, n - 0.06), up_ = span(s, 0.1, 0.5, 0.75, 1.1), chin = span(s, 0.95, 1.3, n - 0.6, n);
  nod(em, 'chest', -0.05 * chin, 0.05 * up_ - 0.05 * chin); nod(em, 'head', 0.1 * up_ - 0.1 * chin + 0.09 * Math.sin(Math.PI * ramp(s, 1.2, 1.55)), 0.06 * up_, 0.05 * chin);
  const m = mouth(em, 0, 0.012, v3()).add(K.at(em, lerp(0.035, -0.045, at), 0, 0).sub(K.at(em, 0, 0, 0)));
  go(em, H, 'R', up * (me < 1 ? 1 : off), m, [0, 0.014, -0.055], [0.93, 0.28, 0.12], [0.05, 0.1, -1], [-1, -0.75, 0.35], K.CUP);
  go(em, H, 'R', me * off, front(em, -0.015, 0.385, 0.1 + tap), [0.02, -0.01, -0.07], [0.95, 0.05, 0.25], [0, 1, 0.12], [-1, -0.45, 0.1], THUMB);
  return { hw: hands(s, n) };
}

export const ACTS = {
  ronnie: { move: 'cool', z: 0.6, at: 1.62, dur: 4.2, lead: { at: 0.05, s: 0.4, deg: 64 }, f: ronnie, face: (s) => ({ smile: 0.55 * span(s, 0.9, 1.3, 2.2, 2.58), brow: 0.35 * span(s, 1.1, 1.3, 1.7, 2.1), shut: 0 }) },
};
