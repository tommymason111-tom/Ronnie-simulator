// Small shared helpers for the close-up food models (foodmodels.js and foodveg.js both use them; kept here so neither
// has to import the other).
import * as THREE from 'three';
import { part } from './geo.js';

const _up = new THREE.Vector3(0, 1, 0), _nv = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion();
// tiny flat specks stuck on a surface (an apple's pale pores, a pear's freckles, a pastry's blisters): n points picked off
// g's own surface (it needs normals), each a flattened dot lying on it. rnd is the model's own seeded random (so the
// food comes out the same every time). Returns the painted pieces; the caller gives them their surface (surf).
export function specks(g, n, size, col, ok = () => true, rnd = Math.random, flat = 0.25) {
  const q = g.attributes.position, nm = g.attributes.normal, out = []; let tries = 0;
  while (out.length < n && tries++ < n * 40) { const i = Math.floor(rnd() * q.count); _p.fromBufferAttribute(q, i); if (!ok(_p)) continue; _nv.fromBufferAttribute(nm, i).normalize();
    const s = size * (0.6 + 0.65 * rnd()), d = new THREE.SphereGeometry(s, 6, 3); d.scale(0.8 + 0.7 * rnd(), flat, 1); d.rotateY(rnd() * 3); d.applyQuaternion(_q.setFromUnitVectors(_up, _nv)); d.translate(_p.x, _p.y, _p.z);
    out.push(part(d, col)); }
  return out;
}
// a capsule (round ends, straight middle) along y, like THREE.CapsuleGeometry but with its straight middle divided into
// hs rings (three r170's own capsule has no height segments: one long strip down the middle, so painted detail, specks
// and crinkles can't show there)
export function capsule(r, len, cs = 8, rs = 16, hs = 1) {
  const pts = [];
  for (let i = 0; i <= cs; i++) { const a = -Math.PI / 2 + i / cs * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, -len / 2 + Math.sin(a) * r)); }
  for (let i = 1; i < hs; i++) pts.push(new THREE.Vector2(r, -len / 2 + len * i / hs));
  for (let i = 0; i <= cs; i++) { const a = i / cs * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, len / 2 + Math.sin(a) * r)); }
  pts[0].x = 0; pts[pts.length - 1].x = 0;
  return new THREE.LatheGeometry(pts, rs);
}
