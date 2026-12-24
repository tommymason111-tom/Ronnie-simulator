// THE LEVEL DRAWN ONCE, A PART AT A TIME, while it loads (the weather's map of it, weather.js; the players' map, minimap.js):
// the first draw of a level sends every shape in it to the graphics chip, half a second and more in one go. Here a few
// shapes are drawn, the screen gets a turn (breath.js), then a few more, into the same picture: the same picture.
import * as THREE from 'three';
import { late, breath } from './breath.js';

const POINTS = 200000, MESHES = 80;
// o.only: these things alone; o.all: sprites, lines and dots too; o.meshes: how many a turn; o.dot: drawn into a single pixel,
// nothing left out for being out of view (it's the sending that counts); o.mat: all in this material; o.settle: each turn's
// finished by the chip before the next is asked for; o.until: no more after this moment
// o.every: hidden things too (each shown just for its own turn), with whatever levels of detail they have
// WHILE THE GAME'S ON (FRAMES.on: main.js, from its first frame) a turn into one pixel is drawn just before a frame of the
// game's own, which goes over it: drawn between two frames, it would be put up by itself, a blank flash
export const FRAMES = { on: false, q: [], next() { const f = this.q.shift(); if (f) f(); } };
export async function drawInTurns(renderer, scene, cam, o = {}) {
  const L = [], rt = renderer.getRenderTarget(), one = (m) => [].concat(m.material)[0] || {};
  (o.every ? scene.traverse : scene.traverseVisible).call(scene, m => { if ((m.isMesh || o.all && (m.isSprite || m.isPoints || m.isLine)) && m.geometry && m.material && m.layers.test(cam.layers) && (!o.only || o.only.has(m))) L.push(m); });
  // (three.js's own order, to the last tie: two surfaces in the same place show whichever was drawn first)
  cam.updateMatrixWorld(); const view = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), v = new THREE.Vector3(), deep = new Map();
  if (!o.dot) for (const m of L) { const at = m.boundingSphere !== undefined ? m : m.geometry; if (!at.boundingSphere) at.computeBoundingSphere(); deep.set(m, v.copy(at.boundingSphere.center).applyMatrix4(m.matrixWorld).applyMatrix4(view).z); }
  L.sort((a, b) => { const t = one(a).transparent ? 1 : 0, u = one(b).transparent ? 1 : 0, z = o.dot ? 0 : deep.get(a) - deep.get(b);
    return t - u || a.renderOrder - b.renderOrder || (t ? -z : one(a).id - one(b).id || z) || a.id - b.id; });
  const pts = (m) => { const P = m.geometry.attributes.position; return P ? P.count : 0; }, most = o.meshes || MESHES;
  for (let i = 0; i < L.length;) { if (late()) await breath(); if (o.until && performance.now() > o.until) return;
    const turn = new Set(); let n = 0; do { n += pts(L[i]); turn.add(L[i]); i++; } while (i < L.length && turn.size < most && n + pts(L[i]) < POINTS);
    if (o.dot && FRAMES.on) await new Promise(r => { let done = false; const go = () => { if (done) return; done = true; if (FRAMES.on) try { drawTurn(turn); } catch (e) { console.warn('a turn', e); } r(); };
      FRAMES.q.push(go); setTimeout(go, 150); });      // (no frames coming, the page out of sight say: drawn anyway. The game's over: not at all)
    else drawTurn(turn);
    if (o.settle) await settled(renderer); if (o.gone && o.gone()) return; }
  // (everything else out of the camera's sight just while this turn's drawn, then all put back: a frame of the game's own
  // between two turns finds the scene as it was. By layer, not hidden: what hangs from a thing would be hidden too)
  function drawTurn(turn) {
    const auto = renderer.autoClear, mat = scene.overrideMaterial, hid = [], cull = [], shown = [], lods = [], sm = renderer.shadowMap, was = renderer.getRenderTarget(), shUp = sm.autoUpdate;
    if (o.every) for (const m of turn) for (let x = m; x && x !== scene; x = x.parent) { if (!x.visible) { shown.push(x); x.visible = true; } if (x.isLOD && x.autoUpdate) { lods.push(x); x.autoUpdate = false; } }
    scene.traverseVisible(m => { if (!m.isMesh && !m.isSprite && !m.isPoints && !m.isLine) return; if (!turn.has(m)) { hid.push(m, m.layers.mask); m.layers.mask = 0; } else if (o.dot && m.frustumCulled) { cull.push(m); m.frustumCulled = false; } });
    try { renderer.autoClear = !!o.dot; if (o.mat) scene.overrideMaterial = o.mat; if (o.dot) { sm.autoUpdate = false; sm.needsUpdate = [...turn].some(m => m.castShadow);      /* (the sun's shadow picture only for a turn with something in it that casts one) */ renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); }
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
    } finally { renderer.setRenderTarget(was); if (o.dot) { renderer.setScissorTest(false); sm.autoUpdate = shUp; sm.needsUpdate = true; } renderer.autoClear = auto; scene.overrideMaterial = mat; for (let k = 0; k < hid.length; k += 2) hid[k].layers.mask = hid[k + 1];
      for (const m of cull) m.frustumCulled = true; for (const x of shown) x.visible = false; for (const x of lods) x.autoUpdate = true; }
  }
}
// the chip has caught up with everything asked of it (asked now and then, never waited on)
export async function settled(renderer, most = 1500) {
  if (window.__noBreath) return; const gl = renderer.getContext(), f = gl.fenceSync && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; gl.flush();
  for (const t0 = performance.now(); performance.now() - t0 < most;) { await new Promise(r => setTimeout(r, 4)); const s = gl.clientWaitSync(f, 0, 0); if (s !== gl.TIMEOUT_EXPIRED) break; }
  gl.deleteSync(f);
}
// the same for a run of things sent one after another: each waits for the one BEFORE LAST to be done, so there's always one on the
// chip while the next is got ready (waiting for each in turn left it idle in between: 1 to 2 s on a level's load)
export function inTurnOf(renderer, most = 1500) {
  let last = null; return async () => { const was = last; last = settled(renderer, most); if (was) await was; };
}
// what was drawn, read back without the page standing waiting for the chip to finish. (Where that can't be done: waiting)
export async function readBack(renderer, rt, w, h, buf) {
  try { await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h, buf); } catch (e) { renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf); }
}
