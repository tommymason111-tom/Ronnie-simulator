// STAND-INS: how a place that's been saved ready made (readymade.js) is put up without making any of its shapes. The level's own code runs just as it always does (what's where, what's solid, the seats,
// the doors, the lights, everything that moves), but each shape it asks for is a stand-in: numbered, with nothing in it. The few hundred that end up in the place are filled from the saved file when
// it's done; the 46,000 planks and chair legs they were put together from never exist. three.js as the levels have it (levels/three.js) and part(), merge(), sp()... (geo.js, surface.js) know about them.
//   MODE.on   0  as ever: shapes are made there and then (nothing here does anything)
//             1  noting (tools/ready): made as ever, and numbered in the same order, so the tool knows which is which
//             2  ready made: stand-ins
// The numbers only mean anything because a place is made the same way every time: nothing about its shapes goes by Math.random() (dice(), below), and the saved file's stamp is of the code.
import * as THREE from 'three';

// stop(): is it still wanted? Asked at every shape (2): a place put up in the menus gives way at once to one that's played
// want: the saved shapes by number (2) · all: every shape made, so the tool can see which are left (1) · asked, a: numbers only the shapes can say, in order · cells: the patches the pieces went in, in order · sides, s: which side of its walls each thing is on (sightlines.js), in order
export const MODE = { on: 0, n: 0, want: null, all: null, asked: null, a: 0, cells: null, sides: null, s: 0, missed: null, stop: null };
// a list with nothing in it, that anything can be asked of or said to
export const NONE = { isBufferAttribute: true, count: 0, itemSize: 3, normalized: false, array: new Float32Array(0), version: 0, name: '', getX: () => 0, getY: () => 0, getZ: () => 0, getComponent: () => 0, clone() { return NONE; }, set needsUpdate(v) {} };
for (const k of ['setX', 'setY', 'setZ', 'setXY', 'setXYZ', 'setComponent', 'applyMatrix4', 'copyArray', 'set']) NONE[k] = () => NONE;

export const UNWANTED = 'not wanted any more';
const real = THREE.BufferGeometry.prototype, _c = new THREE.Color();
export class StandIn extends THREE.BufferGeometry {
  constructor(keys, indexed) { if (MODE.stop && MODE.stop()) throw new Error(UNWANTED); super(); this.isStandIn = true; this.hex = 0xffffff; for (const k of keys) this.attributes[k] = NONE; if (indexed) this.index = NONE; this.n = ++MODE.n; const w = MODE.want && MODE.want.get(this.n); if (w) w.g = this; }
  same(indexed = !!this.index) { const g = new StandIn(Object.keys(this.attributes), indexed); g.hex = this.hex; return g; }
  // (geo.js part(): its picture's places gone, and one colour)
  paint(c) { delete this.attributes.uv; this.attributes.color = NONE; this.hex = typeof c === 'number' ? c : _c.set(c).getHex(); return this; }
  painted(c) { return this.same(false).paint(c); }
  clone() { return this.isStandIn ? this.same() : real.clone.call(this); }
  toNonIndexed() { return this.isStandIn ? this.same(false) : real.toNonIndexed.call(this); }
  setAttribute(k, v) { if (!this.isStandIn) return real.setAttribute.call(this, k, v); this.attributes[k] = NONE; return this; }
  setIndex(v) { if (!this.isStandIn) return real.setIndex.call(this, v); this.index = v ? NONE : null; return this; }
  // (its box and its ball: the saved one's. Asked of one that isn't saved: the tool's told, and the level needs asked(), below)
  computeBoundingBox() { if (!this.isStandIn) return real.computeBoundingBox.call(this); const w = known(this); this.boundingBox = w ? w.box.clone() : new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); }
  computeBoundingSphere() { if (!this.isStandIn) return real.computeBoundingSphere.call(this); const w = known(this); this.boundingSphere = w ? w.sphere.clone() : new THREE.Sphere(new THREE.Vector3(), 0); }
}
const known = (g) => { const w = MODE.want && MODE.want.get(g.n); if (!w && MODE.missed) MODE.missed.push(new Error('the box of shape ' + g.n).stack); return w; };
for (const k of ['applyMatrix4', 'applyQuaternion', 'rotateX', 'rotateY', 'rotateZ', 'translate', 'scale', 'center', 'lookAt', 'computeVertexNormals', 'normalizeNormals', 'computeTangents'])
  StandIn.prototype[k] = function (...a) { return this.isStandIn ? this : real[k].apply(this, a); };

// (noting: a real shape given its number, and its copies theirs)
export function track(g) { g.n = ++MODE.n; if (MODE.all) MODE.all.push(new WeakRef(g));
  if (!Object.hasOwn(g, 'clone')) for (const k of ['clone', 'toNonIndexed']) { const was = g[k]; g[k] = function () { const q = was.call(this); return MODE.on === 1 ? track(q) : q; }; } return g; }
const standing = (g) => !!g && (g.isStandIn || MODE.on === 1 && g.n > 0);
// (whatever a shape's put together from as it's made isn't numbered)
const note = (make) => { MODE.on = 0; try { return track(make()); } finally { MODE.on = 1; } };
// a shape put together from others (merge, mergeGeometries...): made as ever, or a stand-in if any of them is one
export function together(list, make) {
  if (!MODE.on || !list.some(standing)) return make(); if (MODE.on === 1) return note(make);      // (kept: a number, not a thing)
  const g = new StandIn(Object.keys(list[0].attributes), list.every(q => q.index)), c = list[0].attributes.color; g.hex = list[0].isStandIn ? list[0].hex : c && c.count ? _c.setRGB(c.getX(0), c.getY(0), c.getZ(0)).getHex() : 0xffffff; return g;
}
// one shape made into another (sealSolid...)
export const turnedInto = (g, make) => !MODE.on || !standing(g) ? make() : MODE.on === 1 ? note(make) : g.same(false);
// a shape the level makes out of its own numbers: made as ever, or a stand-in with those lists
export const made = (keys, indexed, make) => !MODE.on ? make() : MODE.on === 1 ? note(make) : new StandIn(keys, indexed);
// numbers the level goes by that only the shapes can say (how tall a glass came out, for what it's solid as): noted, and given back in the same order
export function asked(make) { if (MODE.on === 2 && MODE.asked) return MODE.asked[MODE.a++]; const v = make(); if (MODE.on === 1) MODE.asked.push(JSON.parse(JSON.stringify(v))); return v; }      // (as it is now: a box may be moved later)

// the box round a thing in the place, in the place's own metres (three.js's Box3.setFromObject): asked, if its shape's one that's saved
export function boxOf(o, box) { if (!MODE.on || !standing(o.geometry)) return box.setFromObject(o); const a = asked(() => { box.setFromObject(o); return [...box.min.toArray(), ...box.max.toArray()]; }); box.min.fromArray(a); box.max.fromArray(a, 3); return box; }      // (kept: MODE.on is which way the levels are being built, no picture)

// a maker of the levels' that something else in the game uses too (a food's, a prop's), whose shapes are always real: even one made while a level's stand-ins are going up (dormant.js asks for foods' shapes)
export const whole = (f) => (...a) => { const on = MODE.on; MODE.on = 0; try { return f(...a); } finally { MODE.on = on; } };
// one of three.js's makers of shapes
const FLAT = new Set(['ExtrudeGeometry', 'IcosahedronGeometry', 'OctahedronGeometry', 'TetrahedronGeometry', 'DodecahedronGeometry', 'RoundedBoxGeometry']), PNU = ['position', 'normal', 'uv'];
export function maker(C, name) { const ix = !FLAT.has(name), F = function (...a) { return MODE.on === 2 ? new StandIn(PNU, ix) : MODE.on ? track(new C(...a)) : new C(...a); }; F.prototype = C.prototype; return F; }

// THE LEVELS' DICE, for whatever about a shape or a place is up to chance: Math.random() as ever, or, for a place that's saved or put up from the saved one, the same throws every time
// (reseed: every level's own dice too, as they are on a fresh page)
let seed = 1; const SEEDS = []; export const onReseed = (f) => { SEEDS.push(f); }, reseed = (n = 1) => { seed = n | 0; for (const f of SEEDS) f(); };
export function dice() { if (!MODE.on) return Math.random(); seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }      // (kept: a number)
