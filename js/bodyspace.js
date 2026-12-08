// Personal space (2.31.356, the owner: "it must NOT be possible to see inside another player's model"). Two parts:
//  1. bodyPush: you can't walk into anyone. Your head is pushed out of every other standing body (other players, fake
//     players, the squad, Tommy) on your own phone, every frame, before the walls have their say (player.js clampHead),
//     so nobody's ever shoved through a wall. Each phone moves only itself, against the others as it draws them, so a
//     room never fights over who goes where. Not while you're a ghost (Imposter, Prop Hunt, S&D's dead float through),
//     never against anyone lying down, hidden (a Prop Hunt prop, a vent) or mid-attack on you (they come right up).
//  2. bodyHide: the backstop, for anything that still gets that close (a lag spike, a teleport, a knock-back, pinned
//     against a wall): a body the camera (or its near plane) is inside is left out of that one drawing. Any camera:
//     your eyes, the emote orbit, spectating. Nothing else changes; the body's back the next frame you're out of it.
import * as THREE from 'three';

const _p = new THREE.Vector3(), _h = new THREE.Vector3(), _c = new THREE.Vector3(), _l = new THREE.Vector3(), _r = new THREE.Vector3();
const CALM = new Set(['idle', 'walk', 'enter']);      // (an NPC in any other state is busy with you: attacking, clinging, held, knocked down)
const NEAR = 0.08;      // the camera's near plane reaches this far round its middle (0.05m away, 70° wide on an upright phone), and a bit

// where a body is drawn: pelvis, chest, head, and the two shins, with its sizes (bulk widens it: a bigger player)
function shape(c) {
  const r = c && c.rag; if (!r || !r.parts || !r.parts.head || !r.parts.pelvis || !r.mesh) return null;
  const g = r.group; if (!g || !g.visible) return null;
  const W = g.scale.x || 1, fat = 1 + 0.35 * Math.max(0, r.fat || 0);
  const at = (n, out) => r.parts[n] ? r.drawn(r.animPos(n, out)) : null;
  at('pelvis', _p); at('head', _h); if (!at('chest', _c)) _c.copy(_p).lerp(_h, 0.5);
  if (!isFinite(_p.x + _p.y + _p.z + _h.x + _h.y + _h.z)) return null;
  const R = (n, d) => (r.parts[n] && r.parts[n].def && r.parts[n].def.r) || d;
  return { W, headR: R('head', 0.11) * W * 1.3, bodyR: Math.max(R('chest', 0.2), R('pelvis', 0.17)) * W * fat, legR: R('lLegL', 0.07) * W * 1.2,
    upright: _h.y - _p.y > 0.3 * (r.height || 1.68) / 1.68 * (g.scale.y || 1), k: (r.height || 1.68) / 1.68 * (g.scale.y || 1) };
}
// how far a point is from the segment a-b (3D, or flat on the floor)
function segDist(px, py, pz, a, b, flat) {
  const dx = b.x - a.x, dy = flat ? 0 : b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz;
  const t = L > 1e-9 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (flat ? 0 : (py - a.y) * dy) + (pz - a.z) * dz) / L)) : 0;
  const qx = a.x + dx * t - px, qy = flat ? 0 : a.y + dy * t - py, qz = a.z + dz * t - pz;
  return { d: Math.hypot(qx, qy, qz), qx: a.x + dx * t, qz: a.z + dz * t };
}
// can you walk into this one (are they a solid, standing body)?
export function solid(c) {
  if (!c || c.disposed || c.ghost || c.benched) return false;
  if (!c.mpPuppet && !c.netDriven && c.state && !CALM.has(c.state)) return false;
  if (c.netDriven && (c.down || c.netAtk)) return false;
  return true;
}
// push the point (x, z) (your head, at height y, r wide) out of every solid body in chars, skipping `skip`. Returns how far
// it moved it (out.x, out.z), or null if nobody's there
export function bodyPush(x, y, z, r, chars, skip, out = { x: 0, z: 0 }) {
  let px = x, pz = z, hit = false;
  for (let pass = 0; pass < 2; pass++) for (const c of chars) {
    if (c === skip || !solid(c)) continue;
    const s = shape(c); if (!s || !s.upright) continue;
    if (y < _p.y - 1.1 * s.k || y > _h.y + 0.6 * s.k) continue;      // (you're on a table above them, or well below)
    const R = r + Math.max(s.bodyR, s.headR + 0.04) + 0.04, q = segDist(px, 0, pz, _p, _h, true);
    if (q.d >= R) continue;
    hit = true;
    if (q.d < 1e-4) { const yw = (c.rag && c.rag.yaw) || 0; px = q.qx + Math.sin(yw) * R; pz = q.qz + Math.cos(yw) * R; continue; }      // (dead centre: out in front of them)
    px = q.qx + (px - q.qx) / q.d * R; pz = q.qz + (pz - q.qz) / q.d * R;
  }
  if (!hit) return null;
  out.x = px - x; out.z = pz - z; return out;
}
// is the point p (a camera) inside c's body, near plane included? (head, chest, legs)
export function inside(c, p) {
  const s = shape(c); if (!s) return false;
  const m = NEAR;
  if (Math.hypot(p.x - _h.x, p.y - _h.y, p.z - _h.z) < s.headR + m) return true;
  if (segDist(p.x, p.y, p.z, _p, _c, false).d < s.bodyR + m) return true;
  if (segDist(p.x, p.y, p.z, _c, _h, false).d < Math.min(s.bodyR, s.headR) + m) return true;      // (the neck)
  const r = c.rag; for (const n of ['lLegL', 'lLegR']) if (r.parts[n]) { r.drawn(r.animPos(n, n === 'lLegL' ? _l : _r)); }
  if (r.parts.lLegL && segDist(p.x, p.y, p.z, _p, _l, false).d < s.legR + m) return true;
  if (r.parts.lLegR && segDist(p.x, p.y, p.z, _p, _r, false).d < s.legR + m) return true;
  return false;
}
// the backstop: hide (for this drawing only) every body the camera's in. Put back with bodyShow
const _hid = [], _cp = new THREE.Vector3();
export function bodyHide(view, chars, skip) {
  _hid.length = 0; if (!view) return _hid;
  view.updateWorldMatrix(true, false); view.getWorldPosition(_cp);
  for (const c of chars) { if (c === skip || !c || c.disposed) continue;
    const g = c.rag && c.rag.group; if (!g || !g.visible) continue;
    if (inside(c, _cp)) { g.visible = false; _hid.push(g); } }
  bodyHide.last = _hid.length;
  return _hid;
}
export function bodyShow() { for (const g of _hid) g.visible = true; _hid.length = 0; }
