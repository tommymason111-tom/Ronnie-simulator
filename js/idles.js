// THE LOBBY'S AND LOCKER'S IDLES (the owner, 2026-12-23): nobody stands there like a statue while they wait. Only there: js/lobby3d.js
// loads this, a match never does.
//   STANDING: three calm ways of standing, one picked at random for each person (a new one now and then), each started at its own
//     moment and going at its own pace, so no two are in step (Stand, below). Never up and down: the owner had the bobbing taken out.
//   THEIR OWN: two or three little things only they do (js/idles/<group>.js), one every so often, never the same twice running. Each
//     is an emote as far as the body's concerned (js/emotes.js EmotePlayer: same hands, same props, all of it tidied up after), but
//     it's silent, small and not on anybody's wheel.
//       export const A = { ronnie: [{ id: 'i_ronnie_snack', dur: 5, f(em, t) { ...sets em.c.rag.pose...; return { hand: { L, R } }; } }] };
import * as THREE from 'three';
import { addIdles } from './emotes.js';
import { A } from './idles/a.js';
import { B } from './idles/b.js';
import { C } from './idles/c.js';
import { D } from './idles/d.js';
import { E } from './idles/e.js';
import { F } from './idles/f.js';
import { G } from './idles/g.js';
import { H } from './idles/h.js';

export const OWN = { ...A, ...B, ...C, ...D };
for (const more of [E, F, G, H]) for (const c in more) OWN[c] = [...(OWN[c] || []), ...more[c]];      // (four or five more each)
for (const l of Object.values(OWN)) addIdles(l);

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), _q = new THREE.Quaternion();
const rnd = (a, b) => a + Math.random() * (b - a), ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const add = (P, part, ax, a) => { if (P[part] && a) P[part].premultiply(_q.setFromAxisAngle(ax, a)); };
// (each: s, their own clock, already at their own pace; k, how far in it is; onto the plain standing pose)
const WAYS = [
  // the weight easing from one hip to the other, the shoulders answering it
  (P, s, k) => { const w = Math.sin(s * 0.6) * k; add(P, 'pelvis', Z, 0.04 * w); add(P, 'chest', Z, -0.085 * w); add(P, 'head', Z, 0.055 * w); add(P, 'head', Y, 0.12 * Math.sin(s * 0.31) * k); add(P, 'uArmL', Z, (w > 0 ? 0.09 : 0.04) * w); add(P, 'uArmR', Z, (w < 0 ? 0.09 : 0.04) * w); add(P, 'chest', X, 0.018 * Math.sin(s * 1.5) * k); },
  // a look about: round one way, a while, then the other
  (P, s, k) => { const a = Math.sin(s * 0.42), y = Math.sign(a) * ease((Math.abs(a) - 0.25) / 0.5) * k; add(P, 'head', Y, 0.38 * y); add(P, 'chest', Y, 0.09 * y); add(P, 'chest', X, 0.02 * Math.sin(s * 1.4) * k); add(P, 'head', X, 0.03 * Math.sin(s * 0.9) * k); },
  // breathing deep, the shoulders and forearms loosening as it goes out, the head tipping slowly from side to side
  (P, s, k) => { const b = Math.sin(s * 1.25), l = Math.sin(s * 0.41); add(P, 'chest', X, -0.035 * b * k); add(P, 'head', X, 0.05 * b * k); add(P, 'chest', Y, 0.07 * l * k); add(P, 'uArmL', Z, 0.055 * b * k); add(P, 'uArmR', Z, -0.055 * b * k); add(P, 'lArmL', X, -0.05 * (1 + b) * k); add(P, 'lArmR', X, -0.05 * (1 + b) * k); add(P, 'head', Z, 0.075 * Math.sin(s * 0.53) * k); add(P, 'head', Y, -0.1 * l * k); },
];
export class Stand {
  constructor(ch) { this.list = (OWN[ch] || []).map(e => e.id); this.s = rnd(0, 40); this.rate = rnd(0.85, 1.15); this.way = Math.floor(Math.random() * WAYS.length); this.k = 0; this.left = rnd(9, 20); this.next = rnd(4, 14); this.last = null; }
  // the way they're standing, onto the pose (every frame, not while an emote's on). still: walking or turned: fades out
  pose(P, dt, still) {
    this.s += dt * this.rate; this.left -= dt; const want = still && this.left > 0 ? 1 : 0; this.k += Math.sign(want - this.k) * Math.min(Math.abs(want - this.k), dt / 0.9);
    if (this.left <= 0 && this.k <= 0) { this.way = (this.way + 1 + Math.floor(Math.random() * (WAYS.length - 1))) % WAYS.length; this.left = rnd(9, 20); }
    if (this.k > 0) WAYS[this.way](P, this.s, ease(this.k));
  }
  // one of their own due? its id, or null
  due(dt) { if (!this.list.length || (this.next -= dt) > 0) return null; const l = this.list.filter(x => x !== this.last || this.list.length === 1); this.next = rnd(9, 22); return (this.last = l[Math.floor(Math.random() * l.length)]); }
  wait() { this.next = Math.max(this.next, rnd(5, 9)); }
}
