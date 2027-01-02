// EACH WAY A MATERIAL'S DRAWN KEEPS ITS OWN SHADER. three.js remembers one shader a material, so a material drawn two ways in
// a frame had its settings (150 of them, and a long text key) worked out again at every change-over, 50 times a frame in the
// pub: see-through things seen from both sides (three.js draws their backs, then their fronts, marking the material changed
// each time) and one material on both single things and rows of them (surface.js). Here each way is drawn with its own stand-in:
// an object that IS the material (it reads everything from it, live) but for its side, its number and its version, so three.js
// keeps a shader and its values for each. The same draws, in the same order, with the same shaders.
// (Not for a material with shader code of its own, whose values may be set from outside, unless that code says it has none: noValues)
import * as THREE from 'three';

const plain = THREE.Material.prototype.onBeforeCompile; let ids = 1e9;
const kindOf = (o) => (o.isInstancedMesh ? (o.instanceColor ? 3 : 1) : 0) | (o.isSkinnedMesh ? 4 : 0);

export function materialViews(renderer) {
  const draw = renderer.renderBufferDirect, OF = new WeakMap(), state = { on: true, made: 0 }; let lastM = -1, lastO = -1;      // (numbers, not the things: nothing of a finished game's held on to)
  // key: the kind of thing it's on, and which of the two goes it is (8: the backs, 16: the fronts)
  const view = (m, r, key) => { let v = r.v[key]; if (v) return v; state.made++;
    const own = { id: { value: ids++ }, _listeners: { value: undefined, writable: true }, version: { get: () => m.version - r.goes } }; if (key & 24) own.side = { value: key & 8 ? THREE.BackSide : THREE.FrontSide };
    if (!r.v.length) m.addEventListener('dispose', () => { for (const q of r.v) if (q) q.dispatchEvent({ type: 'dispose' }); });
    return (r.v[key] = Object.create(m, own)); };
  renderer.renderBufferDirect = function (camera, scene, geometry, m, o, group) {
    if (!state.on || m.isShaderMaterial || (m.onBeforeCompile !== plain && !m.onBeforeCompile.noValues)) { lastM = -1; return draw.call(this, camera, scene, geometry, m, o, group); }
    const kind = kindOf(o); let r = OF.get(m), key = kind; if (!r) OF.set(m, r = { home: kind, two: false, goes: 0, v: [] });
    // (its two goes are known by a back then a front of the same thing; from then on each marks it changed once, and only that's taken off)
    if (m.transparent && !m.forceSinglePass) {
      if (r.two && (m.side === THREE.BackSide || (m.side === THREE.FrontSide && lastM === m.id && lastO === o.id))) { r.goes++; key |= m.side === THREE.BackSide ? 8 : 16; }
      else if (m.side === THREE.FrontSide && lastM === m.id && lastO === o.id) r.two = true;
      lastM = m.side === THREE.BackSide ? m.id : -1; lastO = o.id;
    } else lastM = -1;
    return draw.call(this, camera, scene, geometry, key === r.home ? m : view(m, r, key), o, group);
  };
  return state;
}
