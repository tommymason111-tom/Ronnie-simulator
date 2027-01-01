// A 3D PAGE'S OWN LITTLE RENDERER, STARTED WITHOUT STOPPING THE PAGE: the people in the lobby (js/lobby3d.js) and the guns in
// the locker (js/camopage.js). A renderer's first shaders and first picture were 0.3 to 4 s of the page standing still on a
// machine that hadn't built them before: asking a shader for its inputs waits for it to be built, and showing the first picture
// waits for everything the graphics chip's been given. So both are done here a bit at a time, and nothing's asked of the chip
// while it's busy (js/drawturns.js settled).
//   shadersIn(r, scene, cam, gone, into)   every shader that scene needs, ready to draw with (into: it's a thing going into that scene, by its lights)
//   onChip(r, scene, cam, gone, into, by, turn)  those, then every picture it's drawn with sent, if it isn't there, one a turn (by: runs whatever touches the renderer. turn: whose turns, breath.js turns). The chip may still be at it
//                                    after
//   await dotIn(r, scene, cam, off, gone)   one dot of it drawn where nobody sees (off: offPage()), and the chip left to catch up: a thing's first draw is what makes
//                                    the chip get it ready, 0.3 s and more, and on the page's own canvas the page waits for it. dispose() off when done with
//   roomLight(r, gone)               a room's soft light for its shiny things (a render target: its .texture is scene.environment);
//                                    null if the page was left meanwhile (gone())
//   onLoan(r, env, back)             a renderer somebody else's page draws with for a while (the locker's guns, with the people's: a second
//                                    graphics context of their own stopped the page till the chip had finished the people, 6 s on a slow one)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { settled } from './drawturns.js';

const wait = (ms) => new Promise(r => setTimeout(r, ms)), never = () => false;
export async function shadersIn(r, scene, cam, gone = never, into = null) { const L = started(r, scene, cam, into); await built(r, L, gone); }
// (not the world's own light, wx: every lit material has it to hand, so the map being put up behind the menus had its shade sent to the people's chip too, and nothing ever took it off)
export async function onChip(r, scene, cam, gone = never, into = null, by = (f) => f(), turn = null) {
  await by(() => shadersIn(r, scene, cam, gone, into)); const T = new Set(), add = (t) => { if (t && t.isTexture && !t.isRenderTargetTexture && t.image) T.add(t); };
  scene.traverse(o => { for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) add(v); for (const [k, u] of Object.entries(r.properties.get(m).uniforms || {})) if (!k.startsWith('wx')) add(u && u.value); } });
  for (const t of T) { const p = r.properties.get(t); if (p.__webglTexture && p.__version === t.version) T.delete(t); } const open = (t) => t.image.decode ? t.image.decode().catch(() => {}) : null; if (turn) await Promise.all([...T].map(open));      // (each opened takes a picture of the page's own: together, where that's a quarter of a second)
  for (const t of T) { if (!turn) await open(t); await (turn ? turn() : wait(0)); if (gone()) return; by(() => r.initTexture(t)); }
}
// (drawn on as if it was the page's own canvas, so with the very same shaders)
export function offPage(stencilBuffer = false) { const t = new THREE.WebGLRenderTarget(8, 8, { samples: 4, colorSpace: THREE.SRGBColorSpace, stencilBuffer }); t.isXRRenderTarget = true; t.scissor.set(0, 0, 1, 1); t.scissorTest = true; return t; }
export async function dotIn(r, scene, cam, off, gone = never) { if (gone() || r.getContext().isContextLost()) return; const was = r.getRenderTarget(); r.setRenderTarget(off); try { r.render(scene, cam); } finally { r.setRenderTarget(was); } await settled(r, 4000); }
// (three.js's compileAsync would do, but it throws where nobody can catch it if the page is left meanwhile)
const started = (r, scene, cam, into = null) => { const had = new Set(r.info.programs || []); r.compile(scene, cam, into); return (r.info.programs || []).filter(q => !had.has(q)); };
async function built(r, L, gone) { if (!L.length) return;
  for (const t0 = performance.now(); performance.now() - t0 < 8000 && L.some(q => q.program && !q.isReady());) { await wait(8); if (gone()) return; }
  await settled(r, 8000); let t = 0; for (const q of L) { if (performance.now() - t > 30) { await wait(0); t = performance.now(); } if (gone() || r.getContext().isContextLost()) return; if (q.program) q.getUniforms(); }      // (where they can't be built off to the side, this is what waits for them: once, they've all been asked for by now. It was once for each, and a chip that's a second behind took a second for every shader. Then straight through them, while it's got nothing else to do. No program: whatever wanted it has been let go of since)
}

// A PHOTOGRAPHER'S STUDIO, for metal: a dark room with a long soft box overhead to the left, a tall one behind to the right and two thin strips, so a slide or a barrel has bright lines that run along it as it turns
export function studio() {
  const sc = new THREE.Scene(), g = new THREE.BoxGeometry(), M = [], box = (c, k, x, y, z, w, h, d, side = THREE.FrontSide) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side }); M.push(m); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(w, h, d); sc.add(o); return o; };
  box(0x8d9ac4, 0.16, 0, 0, 0, 20, 20, 20, THREE.BackSide); box(0xfff2e0, 9, -2.5, 7.5, 2.5, 7, 0.2, 2.0); box(0x8fa4e8, 1.4, 0, -7, 2, 9, 0.2, 6);
  // (all the way round, tall and soft with dark between them: black steel only gives back a thirtieth of what it sees, so there's to be one in it whichever way it's turned)
  for (let i = 0; i < 7; i++) { const a = (i + 0.25) / 7 * Math.PI * 2, b = box([0xffffff, 0xffd09a, 0xf6f8ff, 0xc4d4ff, 0xffffff, 0xffdcb0, 0xdbe5ff][i], i % 2 ? 5 : 15, Math.sin(a) * 8.4, 0.6, Math.cos(a) * 8.4, 1.5, 7, 0.2); b.rotation.y = a; }
  sc.dispose = () => { g.dispose(); for (const m of M) m.dispose(); }; return sc;
}
export async function roomLight(r, gone = never, room = new RoomEnvironment()) {
  const pm = new THREE.PMREMGenerator(r), extra = [], tone = r.toneMapping; await settled(r, 8000);
  try {      // (the shaders it's made with, ahead: the same ones, so drawn into the same kind of picture. The one that softens it is three.js's own, made ready the way fromScene does)
    const eye = new THREE.PerspectiveCamera(), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), wall = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide })), soft = new THREE.Scene(); extra.push(rt, wall.geometry, wall.material);
    if (pm._setSize && pm._allocateTargets) { pm._setSize(256); extra.push(pm._allocateTargets()); if (pm._blurMaterial && pm._lodPlanes) soft.add(new THREE.Mesh(pm._lodPlanes[0], pm._blurMaterial)); }
    room.add(wall); r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); const L = [...started(r, room, eye), ...started(r, soft, eye)]; r.setRenderTarget(null); r.toneMapping = tone; room.remove(wall); await built(r, L, gone);
  } catch (e) { console.warn('room light', e); r.setRenderTarget(null); r.toneMapping = tone; }
  const env = gone() ? null : pm.fromScene(room, 0.04); pm.dispose(); room.dispose(); for (const x of extra) x.dispose(); if (env) await settled(r, 8000); if (env && gone()) { env.dispose(); return null; } return env;
}

// how a renderer lets go of a shape, a material and a picture, found from three of its own nobody sees. Something's own dispose()
// would take it off every other renderer it's on too: these, called with { target: it }, take it off this one alone
const HANDS = new WeakMap();      // (one lot a renderer: finding them builds a shader, and every loan waited for that)
export function letGo(r) {
  if (HANDS.has(r)) return HANDS.get(r); const own = (o) => ((o._listeners || {}).dispose || [])[0], tex = new THREE.DataTexture(new Uint8Array(4), 1, 1), geo = new THREE.BufferGeometry(), mat = new THREE.ShaderMaterial({ visible: false }), m = new THREE.Mesh(geo, mat), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
  tex.needsUpdate = true; r.initTexture(tex); geo.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); m.frustumCulled = false; sc.add(m); r.compile(sc, cam); r.render(sc, cam);
  const f = { geo: own(geo), mat: own(mat), tex: own(tex) }; tex.dispose(); geo.dispose(); mat.dispose(); HANDS.set(r, f); return f;
}
// { r, cv, env, letGo, back } and
//   room(w, h)                       the canvas made at least that many dots, if it isn't (it nearly always is: making it bigger waits for the chip)
//   draw(scene, cam, w, h, light, dot)   into the top left w by h dots of it (dot: only the corner one), and the renderer left as it was found
//   await pixels(w, h)               what's just been drawn there (asked for in the same breath) as ImageData, once the chip's done with it, or null: copying
//                                    the canvas onto another one waits for it
//   info()                           what's been added to it since
export function onLoan(r, env, back) {
  const cv = r.domElement, v = new THREE.Vector4(), q = new THREE.Vector4(), hand = letGo(r), I = r.info, count = () => [I.memory.textures, I.memory.geometries, I.programs.length], had = count(), fits = (w, h) => cv.width >= w && cv.height >= h;
  const L = { r, cv, env, letGo: hand, over: false, fits, back() { if (L.over) return; L.over = true; back(); },
    async room(w, h) { if (fits(w, h)) return; await settled(r, 8000); if (L.over || fits(w, h)) return; const k = r.getPixelRatio(); r.setSize(Math.ceil(Math.max(w, cv.width) / k), Math.ceil(Math.max(h, cv.height) / k), false); },
    draw(sc, cam, w, h, light = 1, dot = false) {
      const k = r.getPixelRatio(), y = (cv.height - h) / k, was = r.toneMappingExposure, test = r.getScissorTest(), auto = r.autoClear; r.getViewport(v); r.getScissor(q);
      try { r.toneMappingExposure = light; r.autoClear = false; r.setViewport(0, y, w / k, h / k); if (dot) r.setScissor(0, (cv.height - 1) / k, 1 / k, 1 / k); else r.setScissor(0, y, w / k, h / k); r.setScissorTest(true); r.clear(); r.render(sc, cam); }
      finally { r.toneMappingExposure = was; r.autoClear = auto; r.setViewport(v); r.setScissor(q); r.setScissorTest(test); } },
    async pixels(w, h) {
      const gl = r.getContext(), n = w * h * 4, B = gl.PIXEL_PACK_BUFFER, b = gl.createBuffer(), P = new Uint8Array(n), im = new ImageData(w, h), D = im.data; let any = false;
      gl.bindBuffer(B, b); gl.bufferData(B, n, gl.STREAM_READ); gl.readPixels(0, cv.height - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(B, null); await settled(r, 8000);
      if (!gl.isContextLost()) { gl.bindBuffer(B, b); gl.getBufferSubData(B, 0, P); gl.bindBuffer(B, null); gl.deleteBuffer(b); }
      for (let y = 0; y < h; y++) for (let x = 0, i = (h - 1 - y) * w * 4, o = y * w * 4; x < w; x++, i += 4, o += 4) { const a = P[i + 3]; if (!a) continue; any = true; D[o] = P[i] * 255 / a; D[o + 1] = P[i + 1] * 255 / a; D[o + 2] = P[i + 2] * 255 / a; D[o + 3] = a; }      // (bottom row first, and its colours already dimmed by how see-through they are)
      return any ? im : null; },
    info() { const n = count(); return { frame: I.render.frame, draws: I.render.calls, tris: I.render.triangles, tex: n[0] - had[0], geos: n[1] - had[1], programs: n[2] - had[2] }; } };
  return L;
}
