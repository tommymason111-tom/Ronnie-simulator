// CLOSE UP, OUTSIDE THE ASTRO, for KICK ABOUT's opening: the cafe's front, the cars in full, the car park's kerb, grass at the edges of the paths. Made ahead (tools/cage/outside.mjs),
// a file of its own, and only there while it's wanted: the match has none of it. It's put up with the ground's own pictures and light (js/levels/cage.js), so a sky that's rolled lights it too.
//   fetchOutside()                 the file, ahead
//   const o = await makeOutside(renderer, scene, camera)      on the chip and drawn once where nobody sees, hidden; or null (no file, or no ground)
//   o.show(on)   o.spots           { hatch: { front, yaw, inside, counter }, door, walks: { path1: [[x, z], ...], ... }, doors: [[x, z, the car's yaw, boot x, boot z], ...] in the order of cage.spots.cars }
//   o.dispose()                    off the chip, the plain cars back
//   o.motors                       the cars: js/levels/motors.js (`take` gets you one to drive in)
import * as THREE from 'three';
import { cage, built, caughtUp } from './cage.js';
import { makeMotors } from './motors.js';
import { breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';
const MADE = 'd06d3c30b1';      // (tools/cage/build.mjs writes it)
let file = null;
export const fetchOutside = () => file || (file = fetch('./assets/cage/outside.bin?v=' + MADE).then(r => { if (!r.ok) throw new Error('outside.bin ' + r.status); return r.arrayBuffer(); }).catch(e => { file = null; console.warn('outside', e); return null; }));      // (kept: the file's bytes, let go of as soon as they're built)
// five blades: bent outwards, a triangle each and a second one for the bend
function blades() { const P = [], I = []; for (let i = 0; i < 5; i++) { const t = i * 2.51, c = Math.cos(t), s = Math.sin(t), r = 0.1 + 0.05 * i, w = 0.085, h = 1 - i * 0.11, k = P.length / 3; P.push(c * r - s * w, 0, s * r + c * w, c * r + s * w, 0, s * r - c * w, c * (r + 0.16) - s * w * 0.6, h * 0.6, s * (r + 0.16) + c * w * 0.6, c * (r + 0.16) + s * w * 0.6, h * 0.6, s * (r + 0.16) - c * w * 0.6, c * (r + 0.5), h, s * (r + 0.5)); I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); } return [P, I]; }
export async function makeOutside(renderer, scene, camera) {
  const buf = await fetchOutside(); if (!buf || !cage.on) return null; file = null; const n = new Uint32Array(buf, 4, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))); head.at = 8 + n; await breath(); if (!cage.on) return null;
  const list = cage.add(head, buf, [['near', 'world', {}, 0], ['marks', 'ground', {}, 0.52], ['lights', 'glow', {}, 7]]), [P, I] = blades(), all = new Float32Array(buf, head.at + head.tufts.g, head.tufts.n * 4), hs = new Uint8Array(buf, head.at + head.tufts.h, head.tufts.n), LOTS = 4, pos = new THREE.Float32BufferAttribute(P, 3);
  for (let k = 0; k < LOTS; k++) { const a = Math.floor(head.tufts.n * k / LOTS), b = Math.floor(head.tufts.n * (k + 1) / LOTS), g = new THREE.InstancedBufferGeometry(), box = new THREE.Box3(), p = new THREE.Vector3(); for (let i = a; i < b; i++) box.expandByPoint(p.set(all[i * 4], 0, all[i * 4 + 1])); g.setAttribute('position', pos.clone()); g.setIndex(I); g.setAttribute('aG', new THREE.InstancedBufferAttribute(all.slice(a * 4, b * 4), 4)); g.setAttribute('aH', new THREE.InstancedBufferAttribute(hs.slice(a, b), 1, true)); g.instanceCount = b - a; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); list.push(cage.put('tuft', g, { side: THREE.DoubleSide }, 0.6)); }
  // (the cars close by are proper ones, motors.js; the ground's plain ones give way to them: no paint, and its shader folds it up)
  await breath(); const plain = cage.cars(), motors = makeMotors(head, buf, plain); list.push(...motors.list); const cars = plain.map((m, k) => { const was = m.geometry, full = new THREE.InstancedBufferGeometry(); for (const a in was.attributes) if (a !== 'aT') full.setAttribute(a, was.attributes[a]); full.setIndex(was.index); full.setAttribute('aT', new THREE.InstancedBufferAttribute(new Uint8Array(buf, head.at + head.motors.plain[k], was.instanceCount * 4).slice(), 4, true)); full.instanceCount = was.instanceCount; full.boundingSphere = was.boundingSphere; return { m, was, full }; });
  let on = false, gone = false; const o = { list, motors, spots: head.spots, show(v) { if (gone || on === !!v) return; on = !!v; for (const m of list) m.visible = on; for (const c of cars) c.m.geometry = on ? c.full : c.was; }, dispose() { if (gone) return; o.show(false); gone = true; cage.forget(list); for (const m of list) { scene.remove(m); m.geometry.dispose(); } motors.dispose(); for (const c of cars) { for (const a in c.was.attributes) if (a !== 'aT') c.full.deleteAttribute(a); c.full.setIndex(null); c.full.dispose(); } } };      // (the cars' places belong to the plain ones: kept)
  const all_ = [...list, ...cars.map(c => c.m)], lost = () => !cage.on && (gone = true); o.show(true); for (const m of all_) { await breath(); if (lost()) return null; renderer.compile(m, camera, scene); }
  o.show(false); await built(renderer, all_); if (lost()) return null; o.show(true); for (const m of all_) { await breath(); if (lost()) return null; await drawInTurns(renderer, scene, camera, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1 }); await caughtUp(renderer); } o.show(false); return o;
}
