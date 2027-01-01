// NO FIRST-TIME STUTTERS: the graphics chip has to build a little program (a "shader") for every different kind of
// material the first time it draws one. Built in the middle of play, that's a freeze (tens to hundreds of milliseconds
// on a phone or a headset, each time something new turns up: a power-up, an attack's effects, an emote's props).
// Here they're all built while the level loads instead, in the background (the browser builds them in parallel):
//   - everything already in the level, and
//   - one tiny invisible stand-in for every kind of material the game uses later (SIGS below, plus any new kind this
//     device has met before: remembered in localStorage, so next time it's ready up front too).
// The stand-ins' materials are kept (never let go of), so those programs stay built for the whole game (letting go of
// the last material using one throws the program away, and it was built all over again the next time).
// Nothing here changes how anything looks.
import * as THREE from 'three';
import { late, breath } from './breath.js';
import { drawInTurns, settled } from './drawturns.js';

const KEY = 'rs_shader_sigs', MAX_LEARNT = 80, BATCH = 4, NO_KIDS = Object.freeze([]);
// first letter: the material (L Lambert, B Basic, P Phong, S sprite, K line); then m: picture, v: vertex colours,
// d: two-sided, b: inside-out (back side), t: see-through, i: instanced (c: per-instance colour), a: alpha test,
// f0: not in the haze, n: no tone mapping. (Each of these is a different program to the graphics chip)
const SIGS = [
  'Lvs',      // (s: skinned. Run the Pub's punters: their bodies are drawn in their own vertex colours, and they only turn up once the night's started)
  'L', 'Lm', 'Lv', 'Lvd', 'Ld', 'Lmd', 'Li', 'Lmi', 'Lvi', 'Lic', 'Lma', 'Lt', 'Lmt', 'Lvt', 'Ldt', 'Lmdt', 'Lmv', 'Lmvt',      // (Lmv, Lmvt: the shop's atlas and its decals)
  'B', 'Bm', 'Bv', 'Bd', 'Bmd', 'Bi', 'Bmi', 'Bic', 'Bma', 'Bf0', 'Bmf0', 'Bt', 'Bmt', 'Bmtn', 'Bdt', 'Bmdt', 'Bbt', 'Bmbt', 'Bvt', 'Bmtf0', 'Btf0', 'Bmtic', 'Bmdtic',
  'P', 'Pm', 'Pv', 'Pd', 'Pt', 'Pmt', 'Pic', 'Lmtic',      // (Pic, Lmtic: the sauce drops and splats, fx.js)
  'Sm', 'Smf0', 'S',
  'K', 'Kt',
];
const sigOf = (o, m) => {
  const t = m.isMeshLambertMaterial ? 'L' : m.isMeshBasicMaterial ? 'B' : m.isMeshPhongMaterial ? 'P' : m.isSpriteMaterial ? 'S' : m.isLineBasicMaterial ? 'K' : null;
  if (!t || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || o.isSkinnedMesh || o.morphTargetInfluences) return null;     // (custom and skinned ones are warmed by being in the level)
  return t + (m.map ? 'm' : '') + (m.vertexColors ? 'v' : '') + (m.side === THREE.DoubleSide ? 'd' : '') + (m.side === THREE.BackSide ? 'b' : '') + (m.transparent && t !== 'S' ? 't' : '') + (o.isInstancedMesh ? 'i' : '') + (o.isInstancedMesh && o.instanceColor ? 'c' : '') + (m.alphaTest > 0 ? 'a' : '') + (m.fog === false ? 'f0' : '') + (m.toneMapped === false ? 'n' : '');
};
let tex = null;
function probeTex() { if (!tex) { const c = document.createElement('canvas'); c.width = c.height = 4; tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.keep = true; } return tex; }
function probe(sig) {
  const t = sig[0], has = (c) => sig.slice(1).includes(c), f0 = sig.includes('f0');
  probeTex();
  const o = { side: has('d') ? THREE.DoubleSide : has('b') ? THREE.BackSide : THREE.FrontSide, vertexColors: has('v'), alphaTest: has('a') ? 0.5 : 0, transparent: has('t'), toneMapped: !has('n') }; if (has('m')) o.map = tex; if (f0) o.fog = false;
  let obj, mat;
  if (t === 'S') { mat = new THREE.SpriteMaterial({ map: has('m') ? tex : null, fog: !f0 }); obj = new THREE.Sprite(mat); }
  else if (t === 'K') { mat = new THREE.LineBasicMaterial({ transparent: has('t') }); obj = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.01, 0)]), mat); }
  else {
    mat = new (t === 'L' ? THREE.MeshLambertMaterial : t === 'B' ? THREE.MeshBasicMaterial : THREE.MeshPhongMaterial)(o);
    const g = new THREE.PlaneGeometry(0.01, 0.01); if (has('v')) g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3));
    if (has('s')) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(g.attributes.position.count * 4).fill(0), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 4).fill(0).map((v, i) => i % 4 ? 0 : 1), 4));
      const bone = new THREE.Bone(); obj = new THREE.SkinnedMesh(g, mat); obj.add(bone); obj.bind(new THREE.Skeleton([bone])); }
    else if (has('i')) { obj = new THREE.InstancedMesh(g, mat, 1); obj.setMatrixAt(0, new THREE.Matrix4()); if (has('c')) obj.setColorAt(0, new THREE.Color(1, 1, 1)); }
    else obj = new THREE.Mesh(g, mat);
  }
  mat.userData.keep = true; obj.frustumCulled = false; obj.raycast = () => {}; obj.layers.set(31);      // (on a layer no camera draws: built, never drawn)
  return obj;
}
async function waitReady(renderer, maxMs = 6000) {
  const t0 = performance.now();
  for (;;) { let pending = 0;
    for (const p of renderer.info.programs || []) { try { if (p.isReady && !p.isReady()) pending++; } catch (e) {} }
    if (!pending || performance.now() - t0 > maxMs) return; await new Promise(r => setTimeout(r, 30)); }
}
// a breath, once the ones building are built, with nothing new made meanwhile by anyone else (the game's own frames build
// programs too, a dozen in one when a game starts: never a batch straight after theirs, all in one go to the chip)
async function calm(renderer) {
  for (let i = 0; i < 5; i++) { const n = renderer.info.programs.length; await waitReady(renderer); await new Promise(r => setTimeout(r, 16)); if (renderer.info.programs.length === n) return; }
}
const learnt = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
let KEEP = [];      // (the stand-ins' materials, held so their programs are never thrown away)
// (a game on the same page after another (2.31.261 on: no reload between games): each warm-up's stand-ins take over from
// the last one's, once they're built. A program's made for a place's lights and haze, so the last place's stand-ins held
// a whole set of programs nothing would use again: four places in a row held ~225 programs, the first one ~65 (the
// memory safety net, main.js __memNet, started the page afresh for it). Let go of only once the new ones are built,
// so the same place again keeps its programs as they are)
const handOver = (now) => { for (const m of KEEP) if (!now.includes(m)) try { m.dispose(); } catch (e) {} KEEP = now; };

// build every shader the level and the game will need, without stopping the page. Resolves when done (or at once if
// the browser can't do it in the background: then it's done the ordinary way, still before play)
// One at a time: asked again while one's going (the level's, a game's start, a body just loaded: main.js rewarm), the
// next goes once it's done, with a breath between (asked again for the same scene while it waits: that one does for
// both). Each takes a few at a time, but up to three going at once took theirs side by side: 8 to 12 in one go, now and
// then 16 or more with a frame's own (tests/shaderburst.test.mjs). Each one asked for resolves once all of them are done
// (with the last one's result), so "warmed" still means everything's built
let tail = Promise.resolve(), queued = null;
// (the game's over: what's still to build for its world is dropped, and nothing of it is held here)
const GONE = new WeakSet();
export function warmGone(scene, camera = null) { GONE.add(camera || scene); if (queued && queued.scene === scene) queued = null; }      // (camera: just that game's gone (its camera), the place is kept: main.js keepPlace)
const gone = (scene, camera) => GONE.has(scene) || GONE.has(camera);
export function warmShaders(renderer, scene, camera) {
  const w = queued; if (w && w.renderer === renderer && w.scene === scene && w.camera === camera) return w.all;
  const q = queued = { renderer, scene, camera };
  q.p = tail.catch(() => {}).then(() => calm(renderer)).then(() => { if (queued === q) queued = null; return warmOnce(renderer, scene, camera); });
  tail = q.p;
  q.all = (async () => { let p = q.p, r = await p; while (tail !== p) { p = tail; r = await p.catch(() => r); } return r; })();
  return q.all;
}
// one thing for each material on each kind of thing: what makes a program of its own
function oneOfEach(scene, all, only = null, one = new Map()) {
  (all ? scene.traverse : scene.traverseVisible).call(scene, o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || only && !only(o)) return;
    const k = [].concat(o.material).map(m => m && m.id).join(',') + (o.isInstancedMesh ? 'i' : '') + (o.instanceColor ? 'c' : '') + (o.isSkinnedMesh ? 's' : '') + (o.isBatchedMesh ? 'b' : '') + (o.morphTargetInfluences ? 'm' : '') + (o.receiveShadow ? 'r' : '');
    if (!one.has(k)) one.set(k, o); });
  return one;
}
// (the same for js/weather.js, which puts the puddles in everything between one game and the next: every kind of thing there is, each with its key; and one of them built, by itself)
export const kindsOf = (scene) => [...oneOfEach(scene, true)];
export function buildOne(renderer, scene, camera, o) { const kids = o.children; o.children = NO_KIDS; try { renderer.compile(o, camera, scene); } catch (e) { console.warn('shader, one', e); } finally { o.children = kids; } }
// renderer.compile takes the number of clipping planes from whatever was drawn last: after something cut by two of them (the
// photos on the walls, portraits.js), every program was built for two, never used, and built again in the first real frame. A plain dot drawn
// (into a picture of its own) puts it back to none
let dot = null;
export function unclip(renderer) {
  if (renderer.xr.isPresenting) return;
  if (!dot) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial()); m.frustumCulled = false; m.material.userData.keep = m.geometry.userData.keep = true; const scene = new THREE.Scene(); scene.add(m); dot = { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), rt: new THREE.WebGLRenderTarget(1, 1) }; dot.rt.texture.userData.keep = true; }
  const rt = renderer.getRenderTarget(), up = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate, cut = renderer.localClippingEnabled; renderer.localClippingEnabled = true; renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
  try { renderer.setRenderTarget(dot.rt); renderer.render(dot.scene, dot.cam); } finally { renderer.localClippingEnabled = cut; renderer.setRenderTarget(rt); renderer.shadowMap.autoUpdate = up; renderer.shadowMap.needsUpdate = need; }
}
// everything in the scene made ready, a few at a time (trolley/index.js: what's come in since the level's own warm-up)
export const fewAtATime = async (renderer, scene, camera) => await compileEach(renderer, scene, camera, oneOfEach(scene, false)) && (await waitReady(renderer), true);
// their programs asked for, a few at a time (false: the game's gone meanwhile)
async function compileEach(renderer, scene, camera, one) {
  let made = 0; await settled(renderer, 4000); if (gone(scene, camera)) return false; unclip(renderer);      // (its first go builds the dot's own shader and asks about it on the spot: with the chip still busy sending the level up, 1.4 s of the page waiting for the answer)
  for (const o of one.values()) for (const m of [].concat(o.material)) { if (!m) continue; if (late()) await breath();
    const n = renderer.info.programs.length, kids = o.children, mats = o.material; o.children = NO_KIDS; o.material = m;
    try { renderer.compile(o, camera, scene); } catch (e) { console.warn('shader warm-up', e); } finally { o.children = kids; o.material = mats; }
    made += renderer.info.programs.length - n;
    if (made >= BATCH) { made = 0; await calm(renderer); unclip(renderer); } if (gone(scene, camera)) return false; }
  return true;
}
// BEFORE A LEVEL'S FIRST FRAME (2.31.477): that frame built every program it needed, one after another with the page stopped
// (5 s of a pub's loading). They're built here instead, a few at a time in the background, then each is drawn with once, into
// one pixel behind the loading screen, a few a turn (a phone's chip finishes making a program the first time it draws with it)
// Only what's in the first view is drawn: drawing the rest too sent ~40 MB of a pub's pictures and shapes to the chip that
// may never be looked at, at the very moment a phone has least to spare (their programs are built all the same)
// (2027-01-01: two a turn and up to 30 s, and up to 20 s for them to be built (Lidl's are the longest), the page free all the while. At 6 s and one a turn, 14 to 23 of a pub's were left over on a slow machine and all landed on the first frame, one stop of up to 8.7 s)
const VIEW_MS = 30000;
// into: a target off the page to draw them in (roomlight.js offPage): the page never waits for the chip to put one up
export async function warmFirst(renderer, scene, camera, into = null) {
  scene.updateMatrixWorld(); camera.updateMatrixWorld(); const see = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const one = oneOfEach(scene, false, o => !o.frustumCulled || o.isSprite || see.intersectsObject(o)), first = new Set(one.values()); oneOfEach(scene, false, null, one);
  for (const [k, o] of oneOfEach(scene, true, o => o.isSkinnedMesh)) if (!one.has(k)) { one.set(k, o); first.add(o); }      // (the people: that frame's the one that shows them)
  if (renderer.shadowMap.enabled) for (const o of oneOfEach(scene, false, o => o.castShadow).values()) first.add(o);      // (the sun's shadows: that frame draws them whether they're in view or not. Left to it, a 4.5 s stop in the garden)
  if (!await compileEach(renderer, scene, camera, one)) return; await waitReady(renderer, 20000); await settled(renderer, 4000); if (gone(scene, camera)) return;      // (changing the canvas's size waits for the chip: once it's caught up, that's no wait)
  // (one thing for each program, not each material: it's the program's first use that costs, and most materials share one.
  // And one for each kind of shadow program: three.js picks those by these)
  const used = new Set(), draw = new Set(); for (const o of first) { let fresh = false;
    for (const m of [].concat(o.material)) { const q = m && renderer.properties.get(m).currentProgram, cast = m && o.castShadow && renderer.shadowMap.enabled && 'shadow' + [o.isInstancedMesh, o.isSkinnedMesh, m.side, m.shadowSide, m.alphaTest > 0, !!m.map, !!m.alphaMap, o.customDepthMaterial && o.customDepthMaterial.id];
      for (const k of [q ? q.id : m, cast]) if (k && !used.has(k)) { used.add(k); fresh = true; } }
    if (fresh) draw.add(o); }
  // (the canvas made tiny for it: at its real size each turn put a whole blank screen up, 200 ms of a software-drawn page's time)
  const was = renderer.getSize(new THREE.Vector2()), o = { all: true, dot: true, meshes: window.__warmTurn || 2, settle: true, into }; renderer.setSize(4, 4, false);
  try { await drawInTurns(renderer, scene, camera, Object.assign(o, { every: true, only: draw, until: performance.now() + VIEW_MS })); warmFirst.last = { things: one.size, view: first.size, drawn: draw.size, over: o.over || 0 }; }
  finally { const now = renderer.getSize(new THREE.Vector2()); if (now.x === 4 && now.y === 4 && !gone(scene, camera)) renderer.setSize(was.x, was.y, false); }      // (turned round meanwhile: main.js fitCamera has already sized it)
}
const dropped = (grp, mine) => { grp.removeFromParent(); for (const o of grp.children) if (o.geometry) o.geometry.dispose(); for (const m of mine) try { m.dispose(); } catch (e) {} return { skipped: true }; };
async function warmOnce(renderer, scene, camera) {
  if (gone(scene, camera)) return { skipped: true };
  const sigs = [...new Set([...SIGS, ...learnt()])];
  const grp = new THREE.Group(); grp.name = 'shader warm-up';
  const mine = [];
  for (const s of sigs) { try { const o = probe(s); grp.add(o); mine.push(o.material); } catch (e) {} }
  grp.position.copy(camera.getWorldPosition(new THREE.Vector3())); scene.add(grp); grp.updateMatrixWorld(true);
  const t0 = performance.now();
  // (renderer.compile starts every program building; with the browser's parallel shader building that doesn't wait for
  // them. Then they're waited for here, gently. Not three.js's compileAsync: its own waiting threw, outside anyone's
  // reach, if a material it was waiting on was let go of meanwhile, e.g. starting a new game straight away)
  // A few at a time (BATCH), with a breath between: on a first visit nothing's built yet, and all of them in one go
  // (~45 programs in one long task, or all building side by side) is a big moment for a phone's graphics on top of the
  // level going up (an iPhone closed the page loading a first Search & Destroy: tests/shaderburst.test.mjs).
  // One of each material on each kind of thing: the same programs renderer.compile(scene) made, just spread out
  const one = oneOfEach(scene, true);
  // (each thing alone, a material at a time: renderer.compile builds everything under what it's handed, so a model's root
  // took the whole model's programs in one go, 22 at once now and then on a first visit (whenever the level's first frame
  // hadn't built them before the warm-up got there), and a thing with a list of materials all of them (12 at once). Its
  // branch and the rest of its list are let go of just while it's built, and put straight back: compile doesn't wait)
  if (!await compileEach(renderer, scene, camera, one)) return dropped(grp, mine);
  await waitReady(renderer); if (gone(scene, camera)) return dropped(grp, mine);
  // sunny places draw shadows too, with their own programs: one hidden 1-pixel frame with everything in it builds them
  if (renderer.shadowMap.enabled && !renderer.xr.isPresenting) {
    // (stand-ins that cast shadows too, one for each kind of shadow program: plain, instanced, a body with a skeleton,
    // and cut-out pictures (alpha test), each one- and two-sided: whatever turns up mid-game casting a shadow)
    // (and plain pictures: three.js hands the caster's picture and side to its one shared shadow material, so they're programs
    // of their own there too. That material only picks a new program when the kind of thing changes (plain, instanced,
    // skeleton), so the kinds take turns here: one after another of the same kind would all reuse the first one's program,
    // and the rest were built mid-game. The picture is made here if no stand-in above needed one)
    const sg = new THREE.Group(); sg.position.copy(grp.position); scene.add(sg);
    for (const cut of [0, 1, 2]) for (const side of [THREE.FrontSide, THREE.DoubleSide]) for (const kind of ['m', 'i', 's']) {
      const mat = new THREE.MeshLambertMaterial({ side, map: cut ? probeTex() : null, alphaTest: cut === 2 ? 0.5 : 0, vertexColors: false }); mat.userData.keep = true; mine.push(mat);
      const g = new THREE.BoxGeometry(0.01, 0.01, 0.01); let o;
      if (kind === 'i') { o = new THREE.InstancedMesh(g, mat, 1); o.setMatrixAt(0, new THREE.Matrix4()); }
      else if (kind === 's') { const n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(n * 4).fill(0), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(n * 4).fill(0).map((v, k) => k % 4 ? 0 : 1), 4));
        o = new THREE.SkinnedMesh(g, mat); const bone = new THREE.Bone(); o.add(bone); o.bind(new THREE.Skeleton([bone])); }
      else o = new THREE.Mesh(g, mat);
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; sg.add(o); }
    sg.updateMatrixWorld(true);
    // (one of each material and kind, and one of each that casts a shadow, hidden ones too: a few a turn. All of them in one
    // hidden frame stopped the page for 5 s in the garden, just as the game began: tests/loadstops.test.mjs)
    const of = new Set([...oneOfEach(scene, true).values(), ...oneOfEach(scene, true, o => o.castShadow).values()].filter(o => o.name !== 'food batch'));
    try { await drawInTurns(renderer, scene, camera, { only: of, all: true, every: true, dot: true, meshes: 3, gone: () => gone(scene, camera) }); } catch (e) { console.warn('shadow warm-up', e); }
    scene.remove(sg); sg.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); });
  }
  scene.remove(grp); for (const o of grp.children) if (o.geometry) o.geometry.dispose();
  handOver(mine);
  const ms = Math.round(performance.now() - t0);
  return { programs: renderer.info.programs.length, sigs: sigs.length, ms };
}
// watch for any program built during play: remember what kind of material needed it, so next time it's warmed up front
export function learnShaders(renderer, scene) {
  let n = renderer.info.programs.length;
  return () => {
    const now = renderer.info.programs.length; if (now <= n) { n = now; return; } n = now;
    const have = new Set(learnt()), add = [];
    scene.traverseVisible(o => { if (!o.material) return; for (const m of [].concat(o.material)) { const s = sigOf(o, m); if (s && !SIGS.includes(s) && !have.has(s)) { have.add(s); add.push(s); } } });
    if (add.length) try { localStorage.setItem(KEY, JSON.stringify([...have].slice(-MAX_LEARNT))); } catch (e) {}
  };
}
