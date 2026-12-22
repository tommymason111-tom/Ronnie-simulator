// SUNNY PLACES: THE SHADOWS OF WHAT DOESN'T MOVE ARE KEPT (round 2 of the performance work, 2026-12-22; docs/perf/baseline.md).
// The sun's shadow map was drawn from nothing every frame: every wall, fence and table of the garden drawn a second time,
// more than half of all its triangles, for shadows that never change. Now what's stood still is drawn into a map of its
// own, once; each frame starts from a copy of that (colour and depth) and only what moves is drawn onto it (people, food
// in the air, leaves in the wind). The nearest thing to the sun wins whichever order they're drawn in, so the map is the
// same to the byte (tests/sunstill.test.mjs). Every kept thing is looked at every frame: moved, hidden, changed or gone,
// and the kept map is drawn again without it that same frame. Anything new is drawn every frame till it's stood still a while.
// Off with sessionStorage rs_sunstill = '0'. Costs one more map the size of the sun's (quality.js spec().shadow).
import * as THREE from 'three';

const EVERY = 30, AGAIN = 64;      // (looked over for things standing still every so many frames; one that's moved waits longer each time, up to AGAIN looks)
const ON = (() => { try { return sessionStorage.getItem('rs_sunstill') !== '0'; } catch (e) { return true; } })();
let W = null, BAD = false;      // the world: { scene, sun, still: Map(object > its state), seen: Map, map, valid, key }
export const stats = { kept: 0, rebuilds: 0, copies: 0, full: 0 };

const plainShadow = THREE.Object3D.prototype.onBeforeShadow;
// could this one's shadow be kept at all? (a body's skin, leaves that sway and anything with a hand in its own shadow: never)
function could(o) {
  if (!o.castShadow || !o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || o.onBeforeShadow !== plainShadow || o.morphTargetInfluences) return false;
  const d = o.customDepthMaterial; if (d && (d.userData.wxSway || Object.hasOwn(d, 'onBeforeCompile'))) return false;
  const g = o.geometry; return !!(g && g.attributes && g.attributes.position && !g.attributes.position.isInterleavedBufferAttribute);
}
// everything its shadow is made from, as it is now
function state(o) {
  const g = o.geometry, im = o.isInstancedMesh ? o.instanceMatrix : null, mats = Array.isArray(o.material) ? o.material : [o.material], refs = [g, g.attributes.position, g.index, im, o.customDepthMaterial, o.material], n = [...o.matrixWorld.elements];
  n.push(g.attributes.position.version, g.index ? g.index.version : 0, g.drawRange.start, g.drawRange.count, im ? im.version : 0, im ? o.count : 0, o.layers.mask, g.groups.length);
  for (const m of mats) { refs.push(m, m && m.map, m && m.alphaMap); if (m) { const t = m.map; n.push(m.visible ? 1 : 0, m.side, m.shadowSide === null ? -1 : m.shadowSide, m.alphaTest, m.alphaTest > 0 && t ? t.version : 0, t ? t.offset.x : 0, t ? t.offset.y : 0, t ? t.repeat.x : 0, t ? t.repeat.y : 0); } }
  return { refs, n };
}
// still exactly so? (asked of every kept thing every frame: nothing made)
function sameState(o, s) {
  const e = o.matrixWorld.elements, n = s.n, r = s.refs, g = o.geometry; for (let i = 0; i < 16; i++) if (e[i] !== n[i]) return false;
  if (g !== r[0] || g.attributes.position !== r[1] || g.index !== r[2] || (o.isInstancedMesh ? o.instanceMatrix : null) !== r[3] || o.customDepthMaterial !== r[4] || o.material !== r[5]) return false;
  if (g.attributes.position.version !== n[16] || (g.index ? g.index.version : 0) !== n[17] || g.drawRange.start !== n[18] || g.drawRange.count !== n[19] || (r[3] ? r[3].version : 0) !== n[20] || (r[3] ? o.count : 0) !== n[21] || o.layers.mask !== n[22] || g.groups.length !== n[23]) return false;
  const arr = Array.isArray(o.material), c = arr ? o.material.length : 1; if (6 + c * 3 !== r.length) return false;
  for (let i = 0, q = 24; i < c; i++) { const m = arr ? o.material[i] : o.material; if (m !== r[6 + i * 3]) return false; if (!m) continue; const t = m.map;
    if (t !== r[7 + i * 3] || m.alphaMap !== r[8 + i * 3]) return false;
    if ((m.visible ? 1 : 0) !== n[q] || m.side !== n[q + 1] || (m.shadowSide === null ? -1 : m.shadowSide) !== n[q + 2] || m.alphaTest !== n[q + 3] || (m.alphaTest > 0 && t ? t.version : 0) !== n[q + 4] || (t ? t.offset.x : 0) !== n[q + 5] || (t ? t.offset.y : 0) !== n[q + 6] || (t ? t.repeat.x : 0) !== n[q + 7] || (t ? t.repeat.y : 0) !== n[q + 8]) return false; q += 9; }
  return true;
}
const shown = (o, scene) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
const KEY = new Float64Array(35);
function keyOf(sun, camera) { const c = sun.shadow.camera; KEY.set(c.projectionMatrix.elements, 0); KEY.set([sun.shadow.mapSize.x, sun.shadow.mapSize.y, camera.layers.mask], 16);
  const a = sun.matrixWorld.elements, b = sun.target.matrixWorld.elements; for (let i = 0; i < 16; i++) KEY[19 + i] = i < 8 ? a[8 + i] : b[i]; return KEY; }

function look() {      // (what's stood still since the last look joins the kept ones, all at once)
  const seen = new Map(); let joined = 0; W.looks++;
  W.scene.traverseVisible(o => { if (W.still.has(o) || !could(o)) return; const s = W.seen.get(o), w = W.moved.get(o);
    if (s && sameState(o, s) && !(w && W.looks < w.until)) { W.still.set(o, s); joined++; } else seen.set(o, s && sameState(o, s) ? s : state(o)); });
  W.seen = seen; if (joined) W.valid = false;
}
function drop(o) { W.still.delete(o); W.valid = false; const w = W.moved.get(o) || { n: 1, until: 0 }; w.n = Math.min(AGAIN, w.n * 2); w.until = W.looks + w.n; W.moved.set(o, w); }

export function keepStill(renderer) {
  const sm = renderer.shadowMap; if (sm.__still) return; sm.__still = true; const draw = sm.render;
  sm.render = function (lights, scene, camera) {
    const all = () => { if (W && scene === W.scene) stats.full++; return draw.call(this, lights, scene, camera); };
    if (!W || BAD || !ON || scene !== W.scene || !sm.enabled || sm.needsUpdate || (sm.autoUpdate === false) || sm.type === THREE.VSMShadowMap) return draw.call(this, lights, scene, camera);
    const sun = W.sun, sh = sun.shadow; if (lights.length !== 1 || lights[0] !== sun || !sh.map || sh.autoUpdate === false) return all();
    // (the sun, its reach or its map changed (a computer's follows the view: quality.js fitShadow): drawn whole till it's still)
    const k = keyOf(sun, camera); let moved = false; for (let i = 0; i < 35; i++) if (W.key[i] !== k[i]) { moved = true; break; }
    if (moved) { W.key.set(k); W.valid = false; }
    if (++W.n % EVERY === 0) look();
    for (const [o, s] of W.still) if (!o.castShadow || !shown(o, scene) || !could(o) || !sameState(o, s)) drop(o);
    stats.kept = W.still.size; if (moved || !W.still.size) return all();
    const hidden = [], hide = (o) => { o.castShadow = false; hidden.push(o); }, back = () => { for (const o of hidden) o.castShadow = true; hidden.length = 0; };
    const real = sh.map, clear = renderer.clear;
    try {
      if (!W.valid) {      // the still things, into their own map
        if (W.map && (W.map.width !== real.width || W.map.height !== real.height)) { W.map.dispose(); W.map = null; }
        if (!W.map) { W.map = new THREE.WebGLRenderTarget(real.width, real.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); W.map.texture.name = 'sun, still'; }
        scene.traverseVisible(o => { if (o.castShadow && o.isObject3D && !o.isLight && !W.still.has(o)) hide(o); });
        sh.map = W.map; try { draw.call(this, lights, scene, camera); } finally { sh.map = real; back(); }
        W.valid = true; stats.rebuilds++;
      }
      // this frame: a copy of that where the map would be wiped, then what moves
      for (const o of W.still.keys()) hide(o);
      let copied = false; renderer.clear = () => { copied = copy(renderer, W.map, real); if (!copied) clear.call(renderer); };
      try { draw.call(this, lights, scene, camera); } finally { renderer.clear = clear; back(); }
      if (copied) { stats.copies++; return; }
      BAD = true; console.warn('sunstill: this device can\'t copy the shadow map, drawn whole every frame');
    } catch (e) { sh.map = real; renderer.clear = clear; back(); BAD = true; console.warn('sunstill', e); }
    return all();
  };
}
let tried = null;      // (asked once a graphics context whether the copy worked: asking waits for the chip)
function copy(renderer, from, to) {
  const gl = renderer.getContext(), a = renderer.properties.get(from).__webglFramebuffer, b = renderer.properties.get(to).__webglFramebuffer; if (!a || !b || !gl.blitFramebuffer) return false;
  if (tried !== a) while (gl.getError()) if (gl.isContextLost()) return false;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a);
  gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b);      // (as three.js left it: it doesn't know we touched it)
  if (tried !== a) { if (gl.getError()) return false; tried = a; }
  return true;
}
export function start(scene, sun) { stop(); if (sun && sun.castShadow && sun.shadow) W = { scene, sun, still: new Map(), seen: new Map(), moved: new WeakMap(), map: null, valid: false, key: new Float64Array(35), n: 0, looks: 0 }; }
export function stop() { if (W && W.map) W.map.dispose(); W = null; tried = null; stats.kept = 0; }
