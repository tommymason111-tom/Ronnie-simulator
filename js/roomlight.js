// A 3D PAGE'S OWN LITTLE RENDERER, STARTED WITHOUT STOPPING THE PAGE: the people in the lobby (js/lobby3d.js) and the guns in
// the locker (js/camopage.js). A renderer's first shaders and first picture were 0.3 to 4 s of the page standing still on a
// machine that hadn't built them before: asking a shader for its inputs waits for it to be built, and showing the first picture
// waits for everything the graphics chip's been given. So both are done here a bit at a time, and nothing's asked of the chip
// while it's busy (js/drawturns.js settled).
//   shadersIn(r, scene, cam, gone)   every shader that scene needs, ready to draw with
//   roomLight(r, gone)               a room's soft light for its shiny things (a render target: its .texture is scene.environment);
//                                    null if the page was left meanwhile (gone())
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { settled } from './drawturns.js';

const wait = (ms) => new Promise(r => setTimeout(r, ms)), never = () => false;
export async function shadersIn(r, scene, cam, gone = never) { const L = started(r, scene, cam); await built(r, L, gone); }
// (three.js's compileAsync would do, but it throws where nobody can catch it if the page is left meanwhile)
const started = (r, scene, cam) => { const had = new Set(r.info.programs || []); r.compile(scene, cam); return (r.info.programs || []).filter(q => !had.has(q)); };
async function built(r, L, gone) {
  for (const t0 = performance.now(); performance.now() - t0 < 8000 && L.some(q => !q.isReady());) { await wait(8); if (gone()) return; }
  await settled(r, 8000); for (const q of L) { await wait(0); if (gone() || r.getContext().isContextLost()) return; q.getUniforms(); }      // (one at a time: where they can't be built off to the side, this is what waits for each)
}

export async function roomLight(r, gone = never) {
  const room = new RoomEnvironment(), pm = new THREE.PMREMGenerator(r), extra = [], tone = r.toneMapping; await settled(r, 8000);
  try {      // (the shaders it's made with, ahead: the same ones, so drawn into the same kind of picture. The one that softens it is three.js's own, made ready the way fromScene does)
    const eye = new THREE.PerspectiveCamera(), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), wall = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide })), soft = new THREE.Scene(); extra.push(rt, wall.geometry, wall.material);
    if (pm._setSize && pm._allocateTargets) { pm._setSize(256); extra.push(pm._allocateTargets()); if (pm._blurMaterial && pm._lodPlanes) soft.add(new THREE.Mesh(pm._lodPlanes[0], pm._blurMaterial)); }
    room.add(wall); r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); const L = [...started(r, room, eye), ...started(r, soft, eye)]; r.setRenderTarget(null); r.toneMapping = tone; room.remove(wall); await built(r, L, gone);
  } catch (e) { console.warn('room light', e); r.setRenderTarget(null); r.toneMapping = tone; }
  const env = gone() ? null : pm.fromScene(room, 0.04); pm.dispose(); room.dispose(); for (const x of extra) x.dispose(); if (env) await settled(r, 8000); if (env && gone()) { env.dispose(); return null; } return env;
}
