// The 3D Ronnie on the start screen: his real scanned head, eating.
//
// How the mouth works (worked out from the scan):
//   - his lips meet along a line at y ≈ 0.4595 (model units; the head is ~2.5x
//     life size), from x = -0.066 to +0.066, dipping ~3mm at the corners
//   - the jaw hinges at the joint just in front of the ear (TMJ): (0, 0.50, 0.09)
//   - when he opens, the lower jaw rotates down about that hinge and slides a
//     touch forward; chewing adds a small side-to-side grind
// At load the mesh is CUT exactly along the lip line (each triangle crossing it
// is split, with separate vertices above and below), and every vertex is skinned
// to two bones: head and jaw. Lower lip, chin and jaw follow the jaw fully; the
// cheeks blend so the skin stretches; the neck and everything behind the jaw
// stays still. Behind the lips there's a dark mouth, top and bottom teeth and a
// tongue, so when he opens you see inside rather than through his head.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { itemSoon } from './foods.js';
import { breath, goFirst } from './breath.js';
import { settled } from './drawturns.js';
import { onChip } from './roomlight.js';
import { foodStand, specOf, ready } from './newitems.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { DomPanel } from './vrdom.js';
import { vrOn } from './config.js';

const LIP_Y = 0.4595, MOUTH_HW = 0.066, PIVOT = new THREE.Vector3(0, 0.50, 0.09);
const lipY = (x) => LIP_Y - 0.003 * Math.min(1, (x / MOUTH_HW) ** 2);
const MOUTH = new THREE.Vector3(0, LIP_Y - 0.004, 0.355);      // just in front of the lips
const FOOD_SCALE = 2.0;                                      // food is real size; his head is ~2.4x life size
const FOODS = ['burger', 'pizza', 'doughnut', 'hotdog', 'chicken', 'kebab', 'cookie', 'icecream', 'fries', 'sausageroll', 'taco', 'can'];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ANGER, in the geometry (the scan has no blendshapes or face bones, only the head and the jaw), built from the FACS action units
// for anger. The vertices around each landmark (found by picking points on the head; the face's midline is x .005) are moved,
// symmetrically about it, so the painted brows, lids and lips move with them:
//   AU4  brow lowerer (corrugator): the inner brows drop and draw together, the outer brows barely move, a bunch forward, and two
//        vertical creases between the brows (darkened in the colour, vCrease)
//   (the eyes themselves are left alone: the owner wants the opening the same size at every stage; only the brows move)
//   AU23/24 lips tightened and pressed: the upper lip down, the lower up, the corners drawn down and in; the chin raiser (AU17) sets the jaw
//   AU9/10 (top stage only): the nose wrinkles up (creases at its sides), the nostrils flare, the upper lip lifts, teeth showing
// uFace: x = AU4/7, y = AU23/24/17, z = AU9/10. Nothing changes at 0.
const ANGRY_GLSL = `{
  float dx = transformed.x - 0.005, ax = abs(dx), sx = dx < 0.0 ? -1.0 : 1.0, y0 = transformed.y, fr = smoothstep(0.17, 0.27, transformed.z); vec2 P = vec2(ax, y0);
  vec2 b = (P - vec2(0.075, 0.682)) / vec2(0.060, 0.016); float brow = exp(-dot(b, b)), inner = smoothstep(0.12, 0.03, ax);
  transformed.y -= brow * (0.006 + 0.022 * inner) * uFace.x * fr; transformed.x -= sx * brow * (0.004 + 0.014 * inner) * uFace.x * fr; transformed.z += brow * 0.004 * uFace.x * fr;
  vec2 ul = (P - vec2(0.0, 0.478)) / vec2(0.075, 0.012), ll = (P - vec2(0.0, 0.452)) / vec2(0.075, 0.012), c = (P - vec2(0.074, 0.466)) / vec2(0.030, 0.020), ch = (P - vec2(0.0, 0.395)) / vec2(0.05, 0.03);
  transformed.y -= exp(-dot(ul, ul)) * 0.006 * uFace.y * fr; transformed.y += exp(-dot(ll, ll)) * 0.006 * uFace.y * fr;
  transformed.y -= exp(-dot(c, c)) * 0.010 * uFace.y * fr; transformed.x -= sx * exp(-dot(c, c)) * 0.004 * uFace.y * fr; transformed.y += exp(-dot(ch, ch)) * 0.007 * uFace.y * fr;
  vec2 ns = (P - vec2(0.048, 0.583)) / vec2(0.022, 0.028), nr = (P - vec2(0.031, 0.530)) / vec2(0.016, 0.012);
  transformed.y += exp(-dot(ns, ns)) * 0.006 * uFace.z * fr; transformed.x -= sx * exp(-dot(ns, ns)) * 0.003 * uFace.z * fr; transformed.x += sx * exp(-dot(nr, nr)) * 0.006 * uFace.z * fr;
  transformed.y += exp(-dot(ul, ul)) * 0.010 * uFace.z * fr;
  float cx = (ax - 0.018) / 0.008, cy = (y0 - 0.69) / 0.025, wx = (ax - 0.045) / 0.012, wy = (y0 - 0.60) / 0.03;
  // SLEEP (uFace.w): the eyes close. The vertices round each eye squash down onto the line of the lid, so the painted eye shrinks to a slit, and the lid is shaded
  vec2 se = vec2((ax - 0.09) / 0.034, (y0 - 0.637) / 0.02); float sg = exp(-dot(se, se)) * uFace.w * fr;
  transformed.y = mix(transformed.y, 0.631 + (y0 - 0.631) * 0.1, sg);
  vCrease = fr * (uFace.x * exp(-cx * cx - cy * cy) + uFace.z * exp(-wx * wx - wy * wy)) + 0.9 * sg;
}`;
// (what his own renderer hooked onto: three.js hangs a 'dispose' listener on everything it draws, and the food on his
// tray is the game's own (foods.js), kept from game to game. Left on, each one held his whole renderer, its canvas and
// all of him after he'd gone: every return to the title kept another (2.31.261 on, games no longer start on a fresh
// page). Noted while he draws, taken off when he goes)
let HOOKS = null;
{ const P = THREE.EventDispatcher.prototype, add = P.addEventListener;
  P.addEventListener = function (type, fn) { if (HOOKS && type === 'dispose') HOOKS.push([this, fn]); return add.call(this, type, fn); }; }
// layout (the new title, lobbyui.js): a function giving { mid: where his face sits down the box (0 top, 1 bottom), wide: how much of
// his world the box shows across, ry: how far up and down the food goes } so he's smaller, in the middle, with six bits of food in a ring
export async function startHero(holder, { onTap, onEat, onFeed, onSpit, onGrab, sfx, onDead, layout } = {}) {
  const W = () => holder.clientWidth || 300, H = () => holder.clientHeight || 300;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }), hooks = [];
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W(), H(), false);
  renderer.xr.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  // (left: nobody wants him any more, a game's begun. onShow: waits while he isn't being drawn, the title's behind another screen say (idle: five seconds of that will do); false once he's
  // stopped. noted: whatever has his renderer look at the food, with what it hooks on noted: HOOKS)
  let running = true, stopped = false, showing = false, idle = false, restT = 0, waiting = []; const left = () => stopped || !!(document.getElementById('start') || holder).classList.contains('gone');
  const wake = () => { const w = waiting; waiting = []; for (const f of w) f(); }, onShow = async (rest = false) => { while (!stopped && !((showing || here) && (running || rest && idle))) await new Promise(r => waiting.push(r)); return !stopped; };
  const noted = (f) => { HOOKS = hooks; try { return f(); } finally { HOOKS = null; } };
  const canvas = renderer.domElement; canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab';
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e8, 0x6a7aa8, 1.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(0.8, 1.6, 2.2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9ab8ff, 1.6); rim.position.set(-1.6, 1.2, -1); scene.add(rim);
  // everything of his lives in `world`: identity on the menu, shrunk to life size in VR
  const world = new THREE.Group(); scene.add(world);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
  camera.position.set(0, 0.6, 2.05); camera.lookAt(0, 0.56, 0);
  // the new title's framing: the lens is set so `wide` of his world fills the box across, and the picture's slid so his face is at `mid`
  const EYE_Y = 0.56, DIST = 2.05, RING = [[-0.8, 1], [0.8, 0.94], [-0.84, -0.8], [0.84, -0.76], [-0.9, 0.06], [0.9, 0.1]]; let L = null, diving = null, reframe = false;
  // (only while he's showing: a hidden box has no size, and he'd be framed for a square)
  const shown = () => holder.clientWidth > 0 && holder.clientHeight > 0;
  function frameUp() { if (!shown()) { reframe = true; if (L) return; } else reframe = false; L = layout(); const w = W(), h = H(); L.off = (0.5 - L.mid) * h; L.tray = 1.5 * Math.min(L.wide, 1.3);
    camera.aspect = w / h; camera.fov = 2 * Math.atan(L.wide / 2 * h / w / DIST) * 180 / Math.PI; camera.near = 0.02; camera.position.set(0, 0.6, DIST); camera.lookAt(0, EYE_Y, 0); camera.setViewOffset(w, h, 0, L.off, w, h);
    SPOTS.forEach((p, i) => { const r = RING[i % 6]; p.set(r[0] * 0.334 * Math.min(L.wide, L.spread || 1.75), EYE_Y + r[1] * L.ry, 0.24); }); fadeU.value.set(0.07, 0.25); }

  // ---- his looks: skin, the inside of his mouth, his tongue ----
  // (blank: one dot, read by the chip the way the picture it stands in for will be: some build that into the shader too)
  const blank = (sharp, colour = true) => { const t = new THREE.DataTexture(new Uint8Array([200, 190, 255, 255]), 1, 1); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = sharp; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xb8434f, roughness: 0.5 });
  const mat = new THREE.MeshStandardMaterial({ map: blank(1), normalMap: blank(1, false), roughness: 0.75, metalness: 0 });
  // only his body fades out, right at the bottom of the shirt (the food never fades)
  mat.transparent = true;
  const fadeU = { value: new THREE.Vector2(-1, -0.9) };
  const faceU = { value: new THREE.Vector4(0, 0, 0, 0) };      // his temper on his face: x brows (lowered, drawn in), y mouth corners (a frown), z eyes (lids narrowed)
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBodyY;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvBodyY = transformed.y;\n' + ANGRY_GLSL);
    sh.vertexShader = sh.vertexShader.replace('varying float vBodyY;', 'varying float vBodyY;\nvarying float vCrease;\nuniform vec4 uFace;');
    sh.vertexShader = sh.vertexShader.replace('varying float vBodyY;', 'varying float vBodyY;\nattribute vec4 aClean;\nvarying vec4 vClean;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClean = aClean;');
    sh.uniforms.uFace = faceU;
    sh.uniforms.uFade = fadeU;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBodyY;\nvarying float vCrease;\nvarying vec4 vClean;\nuniform vec2 uFade;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, vClean.a));').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a = opacity;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vClean.rgb * (1.0 + 0.07 * (fract(sin(dot(floor(vMapUv * 1024.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5)), vClean.a);\ndiffuseColor.rgb *= 1.0 - 0.38 * clamp(vCrease, 0.0, 1.0);').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(uFade.x, uFade.y, vBodyY);');
  };
  const dark = new THREE.MeshBasicMaterial({ color: 0x2a0606, side: THREE.BackSide });
  let fi = Math.floor(Math.random() * FOODS.length);
  let fc = 0; const nextType = () => (++fc % 7 === 0 ? 'broccoli' : FOODS[fi++ % FOODS.length]);      // (now and then a bad one: he spits it out)
  // (what's round him to begin with. here: its models are all in already, back from a game: it's made alongside him, so he comes with it)
  const first = Array.from({ length: layout ? 6 : 3 }, nextType), here = first.every(t => { const q = specOf(t); return q && ready(q.model); }), food = foodStand(blank(8), blank(4)); let foodIn = null;
  // HIS SHADERS, WHILE HIS HEAD'S ON ITS WAY: they were most of the wait for his first picture (over half a second of the page standing still, on a slow machine many), and
  // they go by what kind of thing's drawn, not by its points. So two triangles of each kind, him first and then the food, are drawn into one dot nobody sees
  let lost = false, healing = false, deadT = 0, still = false;      // (still: he holds still, the page doesn't, while the chip's making the food's first shader ready: a frame drawn meanwhile would wait for it)
  const oneDot = () => { const k = 1 / renderer.getPixelRatio(); renderer.setScissor(0, 0, k, k); renderer.setScissorTest(true); try { noted(() => renderer.render(scene, camera)); } finally { renderer.setScissorTest(false); } };
  const standIns = async (mats, rt = null) => { const G = new THREE.Group(), F = (a, n) => new THREE.Float32BufferAttribute(a, n), six = (v) => [].concat(...Array(6).fill(v));
    for (const m of mats) { const g = new THREE.BufferGeometry(), own = m === mat; g.setAttribute('position', F([-9, -9, 0, 9, -9, 0, 0, 9, 0, 9, -9, 0, -9, -9, 0, 0, 9, 0], 3)); g.setAttribute('normal', F(six([0, 0, 1]), 3)); g.setAttribute('uv', F(six([0.5, 0.5]), 2));
      if (m === food) { g.setAttribute('color', F(six([1, 1, 1]), 3)); g.setAttribute('surf', F(six([0.4, 0.4]), 2)); } if (own) { g.setAttribute('aClean', F(six([1, 1, 1, 0]), 4)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(six([0, 1, 0, 0]), 4)); g.setAttribute('skinWeight', F(six([1, 0, 0, 0]), 4)); } else g.setIndex([0, 1, 2, 3, 4, 5]);
      const o = own ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m); if (own) { const A = new THREE.Bone(), B = new THREE.Bone(); A.add(B); o.add(A); o.bind(new THREE.Skeleton([A, B])); } o.frustumCulled = false; G.add(o); }
    await onChip(renderer, G, camera, left, scene, noted); await dotOf(G, rt); for (const o of G.children) { o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); } };
  // (one thing alone drawn into one dot, and the chip let finish. rt: into that, and he holds still meanwhile; else his own canvas, before it's on the page)
  const dotOf = async (G, rt) => { if (left() || lost) return; world.visible = false; scene.add(G); if (rt) { still = true; renderer.setRenderTarget(rt); }
    try { oneDot(); } finally { if (rt) renderer.setRenderTarget(null); scene.remove(G); world.visible = true; } try { await settled(renderer, 4000); } finally { still = false; } };
  let off = null; const offPage = () => { if (!off) { off = new THREE.WebGLRenderTarget(8, 8, { samples: 4, colorSpace: THREE.SRGBColorSpace }); off.isXRRenderTarget = true; } return off; };      // (drawn on as if it was his canvas, so with the same shaders)
  const oops = (e) => console.warn('his shaders', e); let line = standIns([mat, dark, tongueMat]).catch(oops); if (here && food) line = foodIn = line.then(() => standIns([food])).catch(oops); const early = line;      // (line: one after another)

  const file = await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync('./assets/ronnie_head.glb'), none = () => {}, over = left() ? none : goFirst('ronnie'), fed = left() ? none : goFirst('his food', 6000);      // (a game's begun meanwhile: it waits for nobody)
  const gltf = await new GLTFLoader().parseAsync(file, './assets/');
  let src = null; gltf.scene.traverse(o => { if (!src && o.isMesh) src = o; });
  src.updateWorldMatrix(true, false);
  const old = src.material;
  const skin = [old.map, old.normalMap].filter(Boolean), sent = (async () => { if (old.map) old.map.colorSpace = THREE.SRGBColorSpace; for (const t of skin) { await settled(renderer, 4000); if (left() || lost) return; noted(() => renderer.initTexture(t)); } })().catch(e => console.warn('his skin', e));      // (on its way to the chip while his neck's done)
  await breath(); let geo = bare(src.geometry.clone()).applyMatrix4(src.matrixWorld); await breath(); geo = await cutLips(geo); await healSeam(geo); geo = await cleanNeck(geo, old.map); await breath();
  mat.map = old.map; mat.normalMap = old.normalMap || null; if (!old.normalMap) mat.needsUpdate = true; if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
  // HIS GRAPHICS LOST AND BACK (an iPhone does this when the app's put away, or memory runs short). His face picture is
  // an ImageBitmap, and after a lost graphics context Safari can hand back an empty one: it went up blank and he
  // vanished, leaving only the inside of his mouth and the food (2.31.239). So: his picture is decoded afresh from the
  // model's own JPEG (kept, ~370KB) every time the graphics come back, his skin never takes its see-through-ness from
  // the picture (only the fade at his shirt does), and if the graphics never come back he's rebuilt from scratch (onDead).
  let skinJpeg = null;
  try { const ti = gltf.parser.associations.get(old.map); const tx = ti && gltf.parser.json.textures[ti.textures];
    const bv = tx && gltf.parser.json.images[tx.source].bufferView;
    if (bv !== undefined) skinJpeg = new Blob([await gltf.parser.getDependency('bufferView', bv)], { type: gltf.parser.json.images[tx.source].mimeType || 'image/jpeg' }); } catch (e) {}
  gltf.parser = null;      // (the loader, with the whole file still in its hands, 3.3MB: nothing's asked of it after this)
  const redecodeSkin = async () => { const t = mat.map; if (!skinJpeg || !t) return false;
    let im = null;
    try { im = typeof createImageBitmap !== 'undefined' ? await createImageBitmap(skinJpeg, { premultiplyAlpha: 'none' }) : null; } catch (e) { im = null; }
    if (!im) { im = new Image(); const u = URL.createObjectURL(skinJpeg); im.src = u; try { await im.decode(); } finally { URL.revokeObjectURL(u); } }
    if (!skinJpeg) { try { im.close && im.close(); } catch (e) {} return false; }      // (stopped meanwhile)
    const was = t.image; t.image = im; t.needsUpdate = true; if (was && was !== im && was.close) { try { was.close(); } catch (e) {} }
    return true; };

  // ---- skeleton: head (root) + jaw hinged at the TMJ ----
  const rootBone = new THREE.Bone(), jaw = new THREE.Bone();
  jaw.position.copy(PIVOT); rootBone.add(jaw);
  skinJaw(geo); await breath(); geo.computeBoundingSphere();
  const head = new THREE.SkinnedMesh(geo, mat); head.boundingSphere = geo.boundingSphere.clone();      // (as he's made, the same: three.js asks for it bone by bone and point by point, a tenth of a second and more, only to put him in order of distance)
  head.add(rootBone); head.bind(new THREE.Skeleton([rootBone, jaw]));
  head.frustumCulled = false;
  const bust = new THREE.Group(); bust.add(head); world.add(bust);
  geo.computeBoundingBox(); const BOTTOM_Y = geo.boundingBox.min.y;

  // ---- inside the mouth ----
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), dark);
  cavity.scale.set(0.085, 0.068, 0.09); cavity.position.set(0, LIP_Y - 0.014, 0.224); head.add(cavity); const CAVE = cavity.scale.clone(), cavePos = cavity.position.clone();
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), tongueMat);
  tongue.scale.set(0.034, 0.012, 0.04); tongue.position.set(0, LIP_Y - 0.022 - PIVOT.y, 0.276 - PIVOT.z); jaw.add(tongue);

  // ---- food: a few bits floating round him that you can drag to his mouth ----
  const SPOTS = [new THREE.Vector3(-0.31, 0.27, 0.32), new THREE.Vector3(0.31, 0.29, 0.32), new THREE.Vector3(0.34, 0.74, 0.2)];
  if (layout) for (let i = 0; i < 3; i++) SPOTS.push(new THREE.Vector3());
  const box3 = new THREE.Box3(), size3 = new THREE.Vector3();      // (how big the food round him is drawn. On the new title a long bit (a hot dog) is drawn smaller, so it turns round without going off the side)
  const TRAY = (o) => { if (!L) return 1.55; if (!o.userData.rad) { const k = o.scale.x, q = o.quaternion.clone(); o.scale.setScalar(1); o.quaternion.identity(); box3.setFromObject(o).getSize(size3); o.userData.rad = Math.max(0.02, Math.hypot(size3.x, size3.z) / 2, size3.y / 2); o.scale.setScalar(k); o.quaternion.copy(q); } return Math.min(L.tray, 0.118 * Math.min(L.wide, 1.3) / o.userData.rad); };
  // A PIECE, WITHOUT STOPPING THE PAGE: its place on the tray is kept by an empty one while it's made (its model fetched, its shape worked out a bit at
  // a time, its shader and picture on the chip), then it pops in. Six of them made at once was the most of a second, the first thing anybody saw
  const makeFood = (type) => { const o = new THREE.Group(); Object.assign(o.userData, { type, wait: true, pop: 0 }); o.scale.setScalar(0.01); world.add(o); o.userData.made = serve(o).catch(e => { console.warn('the title\'s food', e); return false; }); return o; };
  const foodReady = () => foodIn || !food ? foodIn : (foodIn = line = line.then(async () => { if (await onShow()) await standIns([food], offPage()); }).catch(oops));
  async function serve(place) { const type = place.userData.type, shader = type === 'can' ? null : foodReady(), it = await itemSoon(type, 0, () => onShow(true)); if (!it) return false; await shader; const o = it.obj, m = o.children[0];      // (no golden food: the owner took it out)
    if (m) m.scale.setScalar(1);      // (no in-game glow or extra size on the title screen)
    await onChip(renderer, m && m.isLOD ? m.levels[0].object : o, camera, left, scene, noted); if (!await onShow()) return false; if (type === 'can') { o.position.set(0, EYE_Y, 0); o.scale.setScalar(1); await (line = line.then(() => dotOf(o, showing ? offPage() : null)).catch(oops)); }      // (the one that isn't food)
    if (!await onShow()) return false; const i = tray.indexOf(place); if (i < 0) return false;
    Object.assign(o.userData, { type, bites: type === 'can' ? 1 : 3, home: place.userData.home, pop: showing ? 0 : 1, wait: false }); o.position.copy(place.position); o.scale.setScalar(showing ? 0.01 : TRAY(o)); world.remove(place); world.add(o); tray[i] = o; return true; }
  if (layout) frameUp();
  const tray = SPOTS.map((p, i) => { const o = makeFood(first[i]); o.position.copy(p); o.userData.home = p; return o; }); Promise.all(tray.map(o => o.userData.made)).then(fed);

  // ---- animation state ----
  const knock = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, z: { x: 0, v: 0 } }; let asleep = false, sleepK = 0;
  let dragPts = [], lookT = 0, moodK = 0, moodT = 0, hangry = 0, spitT = 0, jawOpen = 0, jawTarget = 0, grind = 0, t = 0, eating = null, dragging = null, idleT = 2.5, lookX = 0, lookY = 0, nod = 0, talkT = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.38), hit = new THREE.Vector3();

  // eat: bring the food to his mouth, open, bite (a third disappears), chew, repeat, swallow
  function eat(o) {
    if (eating || diving) return;
    eating = { o, phase: 'bring', t: 0, from: o.position.clone(), bites: o.userData.bites, chew: 0 };
    o.userData.home && (o.userData.homeless = true);
    if (o.userData.type === 'broccoli') {      // a vegetable: in, then straight back out with a disgusted face (no bite, no chomp)
      o.visible = false; spitT = 0.9; crumbs(MOUTH.clone().add(new THREE.Vector3(0, -0.02, 0.1)), 0x4caf3c); eating.phase = 'swallow'; eating.t = 0; onSpit && onSpit(); return;
    }
    onFeed && onFeed(o.userData.type);
  }
  function updateEat(dt) {
    const e = eating; if (!e) return;
    e.t += dt;
    const bitePos = MOUTH.clone().add(new THREE.Vector3(0.025, -0.035, 0.07));
    const EAT_ROT = new THREE.Euler(-0.55, 0.5, 0.15);
    if (e.phase === 'bring') {
      const u = smooth(0, 1, e.t / 0.3);
      e.o.position.lerpVectors(e.from, bitePos, u); e.o.scale.setScalar(TRAY(e.o) + (FOOD_SCALE - TRAY(e.o)) * u);
      e.o.quaternion.slerp(new THREE.Quaternion().setFromEuler(EAT_ROT), Math.min(1, dt * 8));
      jawTarget = 0.12 * u;
      if (u >= 1) { e.phase = e.o.userData.type === 'can' ? 'drink' : 'open'; e.t = 0; }
    } else if (e.phase === 'open') {            // wide open, lean in a little
      jawTarget = 0.30; nod = 0.06;
      e.o.position.lerp(MOUTH.clone().add(new THREE.Vector3(0.02, -0.03, 0.045)), Math.min(1, dt * 10));
      if (e.t > 0.16) { e.phase = 'bite'; e.t = 0; }
    } else if (e.phase === 'bite') {            // CHOMP: snap shut, a chunk goes
      jawTarget = 0;
      if (e.t > 0.06 && !e.bitten) {
        e.bitten = true; e.bites--; sfx && sfx('chomp');
        const s = FOOD_SCALE * (0.35 + 0.65 * e.bites / e.o.userData.bites); e.o.scale.setScalar(s);
        crumbs(e.o.position);
      }
      e.o.position.lerp(bitePos.clone().add(new THREE.Vector3(0.01, -0.02, 0.03)), Math.min(1, dt * 8));
      if (e.t > 0.12) { e.phase = 'chew'; e.t = 0; e.bitten = false; nod = 0; }
    } else if (e.phase === 'chew') {            // 3 chews: the jaw drops a little and grinds side to side
      const cyc = e.t * 2 * Math.PI * 2.8;
      jawTarget = 0.035 + 0.07 * Math.max(0, Math.sin(cyc)); grind = 0.045 * Math.sin(cyc * 0.5);
      if (e.bites <= 0) { e.o.visible = false; }
      if (e.t > 0.55) {
        grind = 0;
        if (e.bites > 0) { e.phase = 'open'; e.t = 0; }
        else { e.phase = 'swallow'; e.t = 0; sfx && sfx('gulp'); onEat && onEat(e.o.userData.type); if (renderer.xr.isPresenting) say(['NOM!', 'MUNCH!', 'GULP!', 'YUM!'][Math.floor(Math.random() * 4)], 1.2); }
      }
    } else if (e.phase === 'drink') {           // the MONSTER: lips on the can, tipped back further and further, glug glug glug
      const u = Math.min(1, e.t / 1.3);
      jawTarget = 0.07; nod = -0.05 * u;
      e.o.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.1 - 1.0 * u, 0.15, 0)), Math.min(1, dt * 10));
      const top = new THREE.Vector3(0, 0.06 * FOOD_SCALE, 0).applyQuaternion(e.o.quaternion);
      e.o.position.lerp(MOUTH.clone().add(new THREE.Vector3(0, -0.01, 0.03)).sub(top), Math.min(1, dt * 12));
      if ((e.glugT = (e.glugT || 0) - dt) <= 0) { e.glugT = 0.32; sfx && sfx('gulp', 'can'); }
      if (u >= 1) { e.o.visible = false; e.phase = 'swallow'; e.t = 0; nod = 0; onEat && onEat('can'); sfx && sfx('ahh'); if (renderer.xr.isPresenting) say('AAAH!'); }
    } else if (e.phase === 'swallow') {         // gulp: a little nod
      jawTarget = 0; nod = 0.05 * Math.sin(Math.min(1, e.t / 0.4) * Math.PI);
      if (e.t > 0.32) {
        const o = e.o, home = o.userData.home;
        if (home) { world.remove(o); const n = makeFood(nextType()); n.userData.home = home; n.position.copy(home); tray[tray.indexOf(o)] = n; }
        else world.remove(o);
        eating = null; idleT = 0.7 + Math.random() * 0.8;
      }
    }
  }
  // crumbs: little bits that fall from the bite
  const crumbList = [];
  function crumbs() {}      // (no crumbs any more: the owner took them out, 2.31.231)

  // ---- input: drag food to his mouth, tap him to talk ----
  const toNdc = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  let downAt = null, moved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (diving) return; toNdc(e); downAt = { x: e.clientX, y: e.clientY }; moved = 0;
    ray.setFromCamera(ndc, camera);
    // grab the nearest food under the finger (generous: within ~45px)
    let best = null, bd = 1e9; const r = canvas.getBoundingClientRect();
    for (const o of tray) { if (!o.visible || o.userData.wait || (eating && eating.o === o)) continue; const p = o.position.clone().project(camera); const dx = (p.x - ndc.x) * r.width / 2, dy = (p.y - ndc.y) * r.height / 2, d = Math.hypot(dx, dy); if (d < 48 && d < bd) { bd = d; best = o; } }
    if (best) { dragging = best; dragPts = []; onGrab && onGrab(); try { canvas.setPointerCapture(e.pointerId); } catch (er) {} canvas.style.cursor = 'grabbing'; e.preventDefault(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (downAt) moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
    toNdc(e);
    lookX = ndc.x; lookY = L ? ndc.y - (1 - 2 * L.mid) : ndc.y; lookT = t;      // (measured from his face, wherever it is in the box)
    if (!dragging) return;
    dragPts.push([performance.now(), e.clientX, e.clientY]); if (dragPts.length > 6) dragPts.shift();
    ray.setFromCamera(ndc, camera); if (ray.ray.intersectPlane(plane, hit)) dragging.position.lerp(hit, 0.7);
    dragging.rotation.set(dragging.userData.type === 'can' ? 0.15 : 0.85, 0.3, 0, 'YXZ');
    // close to his mouth: he opens up for it, and takes it
    const d = dragging.position.distanceTo(MOUTH);
    jawTarget = Math.max(jawTarget, 0.25 * smooth(0.25, 0.08, d));
    if (d < 0.09) { const o = dragging; dragging = null; canvas.style.cursor = 'grab'; eat(o); }
  });
  // where his mouth is on the screen (the page's pixels), for flicking food at it
  const mouthPx = () => { const r = canvas.getBoundingClientRect(), p = MOUTH.clone().applyMatrix4(world.matrixWorld).project(camera), q = MOUTH.clone().add(new THREE.Vector3(0.1, 0, 0)).applyMatrix4(world.matrixWorld).project(camera);
    return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, r: Math.max(34, Math.abs((q.x - p.x) / 2 * r.width) * 1.25) }; };
  const foodPx = (o) => { const r = canvas.getBoundingClientRect(), p = o.position.clone().applyMatrix4(world.matrixWorld).project(camera); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, r: 38 }; };
  let hinted = null;      // (the piece glowing to show what to feed him: its own copies of the materials, pulsed in the loop)
  // tapped: he's knocked back from where he was hit (the further out and the harder he's wound up, the more)
  const knockFrom = (nx, ny) => { const m = 1 + Math.min(3, moodK) * 0.35; knock.y.v += -nx * 2.6 * m; knock.z.v += nx * 1.2 * m; knock.x.v += (ny - 0.1) * 1.4 * m; };
  const up = (e) => {
    if (dragging) {
      const o = dragging; dragging = null; canvas.style.cursor = 'grab';
      // a flick: let go at speed on a line that passes his mouth and he takes it
      const b = dragPts[dragPts.length - 1], a = dragPts.find(q => b && b[0] - q[0] <= 300 && q !== b) || dragPts[0];
      if (b && a && !eating) { const m = mouthPx(), dt = Math.max(16, b[0] - a[0]) / 1000, vx = (b[1] - a[1]) / dt, vy = (b[2] - a[2]) / dt, sp = Math.hypot(vx, vy);
        if (sp > 450) { const tt = ((m.x - b[1]) * vx + (m.y - b[2]) * vy) / (sp * sp), px = b[1] + vx * tt, py = b[2] + vy * tt; if (tt > 0 && tt < 1.2 && Math.hypot(px - m.x, py - m.y) <= m.r * 1.3) eat(o); } }
    }
    else if (downAt && moved < 10) { toNdc(e); const m = L ? mouthPx() : null; if (!m || Math.hypot(e.clientX - m.x, e.clientY - m.y) < m.r * 4) { knockFrom(ndc.x, L ? ndc.y - (1 - 2 * L.mid) : ndc.y); talkT = 1.4; onTap && onTap(); } }      // a tap on him
    downAt = null;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { dragging = null; downAt = null; });
  const deadCheck = () => { clearTimeout(deadT); if (!lost || stopped) return;
    deadT = setTimeout(() => { if (lost && !stopped && !document.hidden) onDead && onDead(); }, 2500); };      // (lost and never given back: start him again)
  canvas.addEventListener('webglcontextlost', () => { lost = true; deadCheck(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; clearTimeout(deadT); healing = true; redecodeSkin().catch(() => {}).finally(() => { healing = false; }); });      // (not drawn till his face is back: the emptied picture never goes up)
  document.addEventListener('visibilitychange', deadCheck);

  // ======================= VR: meet him in the headset =======================
  // His head is ~2.4x life size, so in VR `world` shrinks to S and floats ~0.75m
  // in front of you at eye height. A floating panel next to him picks the place
  // and mode, and PLAY hands the same headset session over to the game.
  const S = 0.42;
  const vrRoom = new THREE.Group(); vrRoom.visible = false; scene.add(vrRoom);
  {
    const sky = new THREE.SphereGeometry(15, 32, 16), col = [], c = new THREE.Color(), top = new THREE.Color(0x1f4fbf), bot = new THREE.Color(0x3a2a6a);
    const pa = sky.attributes.position; for (let i = 0; i < pa.count; i++) { c.lerpColors(bot, top, THREE.MathUtils.clamp(pa.getY(i) / 15 + 0.35, 0, 1)); col.push(c.r, c.g, c.b); }
    sky.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    vrRoom.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false })));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshStandardMaterial({ color: 0x2a2050, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; vrRoom.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 48), new THREE.MeshBasicMaterial({ color: 0xffd400 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; ring.name = 'ring'; vrRoom.add(ring);
    // the big logo behind him
    const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 300; const lg = lc.getContext('2d');
    lg.textAlign = 'center'; lg.font = '900 150px Impact, "Arial Black", sans-serif';
    for (const [txt, y] of [['RONNIE', 135], ['SIMULATOR', 280]]) {
      lg.font = (y > 200 ? '900 120px' : '900 150px') + ' Impact, "Arial Black", sans-serif';
      for (let k = 8; k > 0; k--) { lg.fillStyle = k > 4 ? '#7a2a00' : '#ff7a00'; lg.fillText(txt, 512 + k, y + k); }
      lg.fillStyle = '#ffd400'; lg.fillText(txt, 512, y);
    }
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.4), new THREE.MeshBasicMaterial({ map: lt, transparent: true }));
    logo.name = 'logo'; vrRoom.add(logo);
  }
  // the menu panel: a live copy of whichever page of the phone menu is showing (same buttons, same steps, same
  // order), so VR and the phone are always the same menu. Point at a row and pull the trigger to press the real
  // button. Boxes you type in (your name, a room code) bring up a keyboard on the panel.
  const PW = 640, PH = 1000;
  const pc = document.createElement('canvas'); pc.width = PW; pc.height = PH; const pg = pc.getContext('2d');
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5 * PH / PW), new THREE.MeshBasicMaterial({ map: ptex, transparent: true }));
  panel.visible = false; scene.add(panel);
  let hover = -1, drawnKey = '', rows = [], scroll = 0, maxScroll = 0, kb = null;
  // THE VR MENU IS THE REAL MENU: the page itself (the same screens, carousels and buttons as on a phone or a computer),
  // on a big panel straight in front of you (vrdom.js). Point and pull the trigger to tap, hold it and move to swipe
  const menu = new DomPanel(scene, { width: 1.35, skip: 'canvas[data-hero], #rain', renderOrder: 6 });
  canvas.dataset.hero = '1';
  const SEL = 'h2, #intro-pic, .sub, .scene.cur, .flip, .mate, .rp, input, button, #mp-status2, #room-msg, #name-msg, #mus-msg, #room-code, .where';
  const txt = (el) => (el.tagName === 'INPUT' ? (el.value || el.placeholder || '') : el.textContent || '').trim().replace(/\s+/g, ' ');
  function items() {
    const scr = document.querySelector('#start .screen.on') || document.querySelector('.screen.on'); if (!scr) return [];
    const out = [];
    for (const el of scr.querySelectorAll(SEL)) {
      if (el.id === 'title-vr' || el.type === 'file' || el.closest('[hidden]')) continue;
      if (el.closest('.scene') && !el.closest('.scene.cur')) continue;
      if (out.some(o => o.contains(el))) continue;            // (a button inside a card that's already listed)
      if (!el.getClientRects().length) continue;              // hidden on the phone page too
      if (!txt(el) && el.tagName !== 'INPUT' && el.tagName !== 'CANVAS') continue;
      out.push(el);
    }
    return out;
  }
  const KEYS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  function drawPanel(force) {
    const els = kb ? [] : items();
    const sig = kb ? 'kb|' + kb.el.value + '|' + hover : els.map(e => (e.tagName === 'CANVAS' ? 'cv' + e.dataset.v : '') + txt(e).slice(0, 50) + (e.matches('.sel, .cur, .on, .picked') ? '*' : '')).join('|') + '|' + hover + '|' + scroll;
    if (!force && sig === drawnKey) return; drawnKey = sig;
    const g = pg; g.clearRect(0, 0, PW, PH); rows = [];
    const rr = (x, y, w, h, r, fill, stroke, lw = 5) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };
    const fit = (t, max, size, w = 900) => { let f = size; do { g.font = `${w} ${f}px "Arial Black", Arial, sans-serif`; f -= 2; } while (g.measureText(t).width > max && f > 11); };
    rr(4, 4, PW - 8, PH - 8, 34, 'rgba(22,30,110,0.96)', '#ffd400', 7);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const btn = (r, label, hot, col) => { rr(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, 18, hot ? '#ffe866' : col, hot ? null : '#fff', 3); g.fillStyle = hot || col === '#39ff14' || col === '#ffd400' ? '#111' : '#fff'; fit(label, r.x1 - r.x0 - 24, 30); g.fillText(label, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 + 1); };
    if (kb) {                                                        // the keyboard
      g.fillStyle = '#ffd400'; fit('TYPE IT IN', PW - 60, 44); g.fillText('TYPE IT IN', PW / 2, 60);
      rr(40, 110, PW - 80, 90, 18, '#fff'); g.fillStyle = '#111'; fit(kb.el.value || ' ', PW - 120, 46); g.fillText(kb.el.value || '', PW / 2, 156);
      let y = 240; const kw = (PW - 60) / 10;
      for (const line of KEYS) { const x0 = (PW - line.length * kw) / 2; [...line].forEach((ch, i) => { const r = { x0: x0 + i * kw + 3, y0: y, x1: x0 + (i + 1) * kw - 3, y1: y + 86, key: ch }; rows.push(r); btn(r, ch, hover === rows.length - 1, '#3b2f9a'); }); y += 96; }
      for (const [k, l, x0, x1, col] of [['SPACE', '␣ SPACE', 30, 250, '#3b2f9a'], ['DEL', '\uE005 DELETE', 262, 452, '#7a2a3a'], ['DONE', '\uE04A DONE', 464, PW - 30, '#39ff14']]) { const r = { x0, y0: y + 10, x1, y1: y + 106, key: k }; rows.push(r); btn(r, l, hover === rows.length - 1, col); }
      ptex.needsUpdate = true; return;
    }
    // the page, top to bottom (scrolls if it's long)
    const top = 16, bottom = PH - 120;
    g.save(); g.beginPath(); g.rect(0, top, PW, bottom - top); g.clip();
    let y = top + 10 - scroll, col = 0, tileY = 0;
    const tiles = (el) => el.matches('.mate, .flip');
    for (const el of els) {
      if (!tiles(el) && col) { col = 0; y = tileY + 128; }
      const t = txt(el), on = el.matches('.sel, .cur, .on, .picked');
      if (tiles(el)) {                                             // cards in a grid, three across
        const w = (PW - 60) / 3; if (col === 0) tileY = y; const r = { x0: 30 + col * w + 4, y0: tileY, x1: 30 + (col + 1) * w - 4, y1: tileY + 118, el };
        rows.push(r); const hot = hover === rows.length - 1;
        rr(r.x0, r.y0, r.x1 - r.x0, 118, 16, hot ? '#ffe866' : on ? '#39ff14' : 'rgba(255,255,255,0.12)', on ? '#fff' : null, 3);
        const name = (el.querySelector("b, h3, .name") || el).textContent.trim(), sub = el.matches(".mate") ? (el.querySelector(".atk") || { textContent: "" }).textContent.trim() : "";
        g.fillStyle = hot || on ? '#111' : '#fff'; fit(name, w - 20, 26); g.fillText(name, (r.x0 + r.x1) / 2, r.y0 + 44);
        if (sub) { g.fillStyle = hot || on ? '#333' : '#c9d3ff'; fit(sub, w - 20, 16, 700); g.fillText(sub, (r.x0 + r.x1) / 2, r.y0 + 84); }
        col = (col + 1) % 3; if (!col) y = tileY + 128; continue;
      }
      if (el.tagName === 'H2') { g.fillStyle = '#ffd400'; fit(t, PW - 60, 52); g.fillText(t, PW / 2, y + 34); y += 74; continue; }
      if (el.id === 'room-code') { g.fillStyle = '#ffd400'; fit(t, PW - 60, 64); g.fillText(t, PW / 2, y + 40); y += 84; continue; }
      if (el.matches('.scene')) { const h3 = (el.querySelector('h3') || el).textContent.trim(), p = (el.querySelector('p') || { textContent: '' }).textContent.trim();
        rr(30, y, PW - 60, 150, 20, 'rgba(255,255,255,0.14)', '#ffd400', 4); g.fillStyle = '#fff'; fit(h3, PW - 100, 40); g.fillText(h3, PW / 2, y + 48);
        g.fillStyle = '#c9d3ff'; fit(p.length > 70 ? p.slice(0, 68) + '…' : p, PW - 100, 20, 700); g.fillText(p.length > 70 ? p.slice(0, 68) + '…' : p, PW / 2, y + 104); y += 164; continue; }
      if (el.matches('.rp')) { rr(30, y, PW - 60, 60, 14, 'rgba(255,255,255,0.1)'); g.fillStyle = '#fff'; fit(t, PW - 100, 24, 700); g.fillText(t, PW / 2, y + 30); y += 68; continue; }
      if (el.tagName === 'INPUT') { const r = { x0: 40, y0: y, x1: PW - 40, y1: y + 84, el }; rows.push(r); const hot = hover === rows.length - 1;
        rr(r.x0, r.y0, r.x1 - r.x0, 84, 18, '#fff', hot ? '#ffd400' : '#999', hot ? 7 : 3); g.fillStyle = el.value ? '#111' : '#888'; fit(t || '…', PW - 120, 36); g.fillText(t || '…', PW / 2, y + 44); y += 96; continue; }
      if (el.id === 'intro-prev' || el.id === 'intro-next') { const L = el.id === 'intro-prev', r = { x0: L ? 30 : PW / 2 + 6, y0: y, x1: L ? PW / 2 - 6 : PW - 30, y1: y + 78, el }; rows.push(r);       // side by side
        btn(r, t, hover === rows.length - 1, '#4a3aa8'); if (!L || !els.some(e => e.id === 'intro-next')) y += 90; continue; }
      if (el.tagName === 'BUTTON') { const big = el.matches('.bigbtn, .playbtn, #go, .resume'); const h = big ? 104 : 78, r = { x0: 30, y0: y, x1: PW - 30, y1: y + h, el }; rows.push(r);
        btn(r, t, hover === rows.length - 1, big ? '#39ff14' : el.matches('.backbtn') ? '#2a2a5a' : '#4a3aa8'); y += h + 12; continue; }
      if (el.id === 'intro-pic') { const w = PW - 60, h = w * el.height / el.width; try { g.drawImage(el, 30, y, w, h); } catch (e) {} y += h + 12; continue; }      // the page's picture (a map, the squad...)
      if (el.closest('#intro-lines')) {                            // how-to-play lines: big, wrapped, in a box each
        g.font = '700 28px "Arial Black", Arial, sans-serif'; const ws = t.split(' '), ls = []; let ln = '';
        for (const w of ws) { const tr = ln ? ln + ' ' + w : w; if (g.measureText(tr).width > PW - 110 && ln) { ls.push(ln); ln = w; } else ln = tr; } if (ln) ls.push(ln);
        const h = ls.length * 36 + 24; rr(30, y, PW - 60, h, 16, 'rgba(255,255,255,0.12)'); g.fillStyle = '#fff'; g.textAlign = 'left';
        ls.forEach((l, j) => g.fillText(l, 52, y + 30 + j * 36)); g.textAlign = 'center'; y += h + 10; continue; }
      // plain text
      // plain text: wrapped onto as many lines as it needs (long lines used to be cut short with "…")
      if (!t) continue; g.fillStyle = el.matches('#name-msg, #mus-msg') ? '#ff9a9a' : '#c9d3ff'; g.font = '700 22px "Arial Black", Arial, sans-serif';
      { const ws = t.split(' '), ls = []; let ln = ''; for (const w of ws) { const tr = ln ? ln + ' ' + w : w; if (g.measureText(tr).width > PW - 60 && ln) { ls.push(ln); ln = w; } else ln = tr; } if (ln) ls.push(ln); ls.forEach((l, j) => g.fillText(l, PW / 2, y + 16 + j * 28)); y += 10 + ls.length * 28; }
    }
    if (col) y = tileY + 128;
    g.restore();
    maxScroll = Math.max(0, y + scroll - bottom + 10); scroll = Math.min(scroll, maxScroll);
    rows = rows.filter(r => r.y1 > top && r.y0 < bottom);      // (only what's on the panel can be pressed)
    // along the bottom: scroll, and leave VR
    const by = PH - 104;
    if (maxScroll > 0) { for (const [k, l, x0, x1] of [['UP', '\uE052', 30, 150], ['DOWN', '\uE053', 162, 282]]) { const r = { x0, y0: by, x1, y1: by + 84, key: k }; rows.push(r); btn(r, l, hover === rows.length - 1, '#3b2f9a'); } }
    { const r = { x0: maxScroll > 0 ? 300 : 160, y0: by, x1: PW - (maxScroll > 0 ? 30 : 160), y1: by + 84, key: 'EXIT' }; rows.push(r); btn(r, 'EXIT VR', hover === rows.length - 1, '#7a2a3a'); }
    ptex.needsUpdate = true;
  }
  const btnAt = (uv) => { const x = uv.x * PW, y = (1 - uv.y) * PH; return rows.findIndex(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1); };
  // something to point at for "tap him to talk" (cheaper than raycasting the skinned scan)
  const headProxy = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  headProxy.position.set(0, 0.52, 0.06); bust.add(headProxy);

  const xray = new THREE.Raycaster(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const ctrls = [];
  const cmf = new XRControllerModelFactory(), hmf = new XRHandModelFactory();
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.8 }));
    line.scale.z = 2; c.add(line); c.userData.line = line;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd400 })); dot.visible = false; scene.add(dot); c.userData.dot = dot;
    c.addEventListener('selectstart', () => { c.userData.sel = true; press(c, true); });
    c.addEventListener('selectend', () => { c.userData.sel = false; release(c); });
    c.addEventListener('connected', (e) => { c.userData.src = e.data; });
    c.addEventListener('squeezestart', () => press(c, false));
    c.addEventListener('squeezeend', () => release(c));
    c.addEventListener('disconnected', () => release(c));
    scene.add(c); ctrls.push(c);
    const grip = renderer.xr.getControllerGrip(i); grip.add(cmf.createControllerModel(grip)); scene.add(grip);
    const hand = renderer.xr.getHand(i); hand.add(hmf.createHandModel(hand, 'mesh')); scene.add(hand);
  }
  const freeFood = () => tray.filter(o => o.visible && !o.userData.held && !(eating && eating.o === o) && o.userData.pop >= 1);
  const foodOf = (obj) => { while (obj) { if (tray.includes(obj)) return obj; obj = obj.parent; } return null; };
  function press(c, select) {
    if (!running || !renderer.xr.isPresenting || c.userData.held) return;
    c.updateMatrixWorld(); v1.setFromMatrixPosition(c.matrixWorld);
    // reach out and grab food that's right there...
    let best = null, bd = 0.13;
    for (const o of freeFood()) { const d = o.getWorldPosition(v2).distanceTo(v1); if (d < bd) { bd = d; best = o; } }
    // ...or point at it, at the panel, or at him
    if (!best) {
      xray.setFromXRController(c);
      if (menu.open && xray.intersectObject(menu.mesh, false).length) return;      // (the menu takes that trigger: vrdom.js)
      const hits = xray.intersectObjects([...freeFood(), headProxy], true);
      const h = hits[0];
      if (h && h.object === panel) { const i = btnAt(h.uv); if (i >= 0) panelPress(i); return; }
      if (h && h.object === headProxy) { talkT = 1.4; say(onTap && onTap()); return; }
      if (h) best = foodOf(h.object);
    }
    if (best) { best.userData.held = c; c.userData.held = best; c.attach(best); sfx && sfx('tap'); }
  }
  function release(c) {
    const o = c.userData.held; if (!o) return;
    c.userData.held = null; o.userData.held = null; world.attach(o);
  }
  function panelPress(i) {
    const r = rows[i]; if (!r) return; sfx && sfx('tap');
    if (r.key === 'EXIT') { renderer.xr.getSession() && renderer.xr.getSession().end(); return; }
    if (r.key === 'UP') scroll = Math.max(0, scroll - 320); else if (r.key === 'DOWN') scroll = Math.min(maxScroll, scroll + 320);
    else if (kb && r.key) { const el = kb.el, max = el.maxLength > 0 ? el.maxLength : 20;
      if (r.key === 'DONE') { kb = null; el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }
      else { if (r.key === 'DEL') el.value = el.value.slice(0, -1); else if (el.value.length < max) el.value += r.key === 'SPACE' ? ' ' : r.key; el.dispatchEvent(new Event('input', { bubbles: true })); } }
    else if (r.el) { if (r.el.tagName === 'INPUT') kb = { el: r.el }; else { r.el.click(); scroll = 0; } }
    hover = -1; drawnKey = ''; drawPanel(true);
  }
  let vrPlace = false, handing = false, vrSession = null, pollT = 0, placeWait = 0;
  function placeVR() {
    const cam = renderer.xr.getCamera(); cam.updateMatrixWorld();
    const p = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    // the headset only reports where your head is after a frame or two: until then it says the floor, which put
    // Ronnie and the menu under the floor. Wait for a real height (or ~1s, then assume a standing 1.6m)
    if (p.y < 0.5 && placeWait++ < 60) return;
    if (p.y < 0.5) p.y = 1.6;
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1); dir.normalize();
    const right = new THREE.Vector3(-dir.z, 0, dir.x);
    const floorY = 0;
    world.scale.setScalar(S);
    world.position.copy(p).addScaledVector(dir, 0.95).addScaledVector(right, -0.95); world.position.y = p.y - 0.56 * S;      // (Ronnie off to your left...)
    world.rotation.set(0, Math.atan2(-dir.x, -dir.z) - 0.55, 0);      // (turned to face you from the side)
    vrRoom.position.set(p.x, floorY, p.z);
    const ring = vrRoom.getObjectByName('ring'); ring.position.set(world.position.x - p.x, 0.005, world.position.z - p.z);
    const logo = vrRoom.getObjectByName('logo'); logo.position.set(dir.x * 5, (p.y - floorY) + 1.5, dir.z * 5); logo.lookAt(0, logo.position.y, 0);
    menu.place(p, dir, 1.3, -0.12, 0.12);      // (...and the menu straight ahead)
    vrPlace = false;
  }
  function vrFrame(dt) {
    if (vrPlace) placeVR();
    // he looks at you
    const cam = renderer.xr.getCamera(); v1.setFromMatrixPosition(cam.matrixWorld); world.worldToLocal(v1);
    lookX = THREE.MathUtils.clamp(Math.atan2(v1.x, v1.z) / 0.35, -1.5, 1.5);
    lookY = THREE.MathUtils.clamp(0.1 + Math.atan2(v1.y - 0.56, v1.z) / 0.15, -1, 1);
    const mouthW = world.localToWorld(MOUTH.clone());
    let hv = -1;
    for (const c of ctrls) {
      const o = c.userData.held, line = c.userData.line, dot = c.userData.dot;
      dot.visible = false; line.scale.z = 2;
      if (o) {
        line.visible = false;
        o.position.lerp(v2.set(0, -0.01, -0.06), Math.min(1, dt * 10));     // pulls in to your hand
        const d = o.getWorldPosition(v2).distanceTo(mouthW);
        jawTarget = Math.max(jawTarget, 0.25 * smooth(0.16, 0.05, d));
        if (d < 0.07 && !eating) { release(c); eat(o); }
        continue;
      }
      line.visible = true;
    }
    void hv;
    const ptrs = ctrls.map(c => { const gp = c.userData.src && c.userData.src.gamepad; return { obj: c, down: !!c.userData.sel && !c.userData.held, stickY: gp && gp.axes ? (gp.axes[3] || 0) : 0, c }; });
    menu.update(dt, ptrs);
    // Ronnie lives in the gap on the title screen made for him (exactly where he is on a phone); on the other screens
    // he's not there (same as the phone)
    { const onTitle = (document.querySelector('#start .screen.on') || {}).dataset?.s === 'title', hb = document.querySelector('#start .herobox');
      world.visible = onTitle || !menu.rect;
      if (onTitle && menu.rect && hb) { const r = hb.getBoundingClientRect(), mr = menu.rect, u = (r.left + r.width / 2 - mr.left) / mr.width, v = 1 - (r.top + r.height * 0.5 - mr.top) / mr.height;
        menu.mesh.updateMatrixWorld(); v1.set(u - 0.5, v - 0.5, 0).applyMatrix4(menu.mesh.matrixWorld); v2.set(0, 0, 1).transformDirection(menu.mesh.matrixWorld);
        world.position.copy(v1).addScaledVector(v2, 0.16); world.position.y -= 0.52 * S; world.rotation.set(0, Math.atan2(v2.x, v2.z), 0); } }
    for (const p of ptrs) { const dot = p.c.userData.dot, line = p.c.userData.line; if (p.hit && !p.c.userData.held) { line.scale.z = p.hit.distance; dot.position.copy(p.hit.point); dot.visible = true; } }
  }
  async function enterVR() {
    if (!vrOn() || !navigator.xr || renderer.xr.isPresenting) return;      // (VR is paused: config.js VR_ENABLED)
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] });
    vrSession = s;
    s.addEventListener('end', () => {
      vrSession = null;
      if (handing) return;                     // the game has it now
      for (const c of ctrls) release(c);
      world.position.set(0, 0, 0); world.rotation.set(0, 0, 0); world.scale.setScalar(1);
      vrRoom.visible = false; panel.visible = false; menu.hide(); lookX = lookY = 0;
      fadeU.value.set(-1, -0.9);                // re-fit the flat fade next frame
      document.body.classList.remove('hero-vr');
      if (!holderVisible()) pause();
    });
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(s);
    vrRoom.visible = true; panel.visible = false; vrPlace = true; placeWait = 0; drawnKey = ''; kb = null; scroll = 0; menu.show(() => document.getElementById('start'));
    fadeU.value.set(BOTTOM_Y, BOTTOM_Y + 0.12);
    document.body.classList.add('hero-vr');
    running = true; renderer.setAnimationLoop(frame);
  }
  const holderVisible = () => !!holder.offsetParent;
  // a speech bubble over his head (VR only: the page's bubble is behind the headset)
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 160; const bg = bc.getContext('2d');
  const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
  const bubble = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.1125), new THREE.MeshBasicMaterial({ map: btex, transparent: true, depthTest: false }));
  bubble.visible = false; bubble.userData.t = 0; bubble.renderOrder = 5; scene.add(bubble);
  function say(txt, sec = 2.2) {
    if (!txt) return;
    bg.clearRect(0, 0, 512, 160); bg.beginPath(); bg.roundRect(6, 6, 500, 120, 40); bg.moveTo(230, 124); bg.lineTo(256, 156); bg.lineTo(282, 124);
    bg.fillStyle = '#fff'; bg.fill(); bg.lineWidth = 6; bg.strokeStyle = '#2a1208'; bg.stroke();
    bg.fillStyle = '#2a1208'; bg.textAlign = 'center'; bg.textBaseline = 'middle';
    let f = 46; do { bg.font = `900 ${f}px "Arial Black", Impact, sans-serif`; f -= 2; } while (bg.measureText(txt).width > 470 && f > 14);
    bg.fillText(txt, 256, 68); btex.needsUpdate = true;
    world.localToWorld(bubble.position.set(0, 0.98, 0.1)); bubble.userData.t = sec;
  }

  // the loading screen's picture of the place (loadart.js) on a panel in front of you while the level loads in the headset
  // (the page's own frames are paused in VR, so it's drawn from here, about 15 times a second)
  let lsPanel = null, lsTex = null, lsT = 0;
  function showLoadArt() {
    const c = document.getElementById('ls-art'); if (!c || !window.LoadArt || c.width < 10) return;
    lsTex = new THREE.CanvasTexture(c); lsTex.colorSpace = THREE.SRGBColorSpace;
    lsPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ map: lsTex, depthTest: false })); lsPanel.renderOrder = 4; scene.add(lsPanel);
    const cp = renderer.xr.getCamera(), at = v1.setFromMatrixPosition(cp.matrixWorld), fw = new THREE.Vector3(0, 0, -1).applyQuaternion(cp.quaternion); fw.y = 0; fw.normalize();
    lsPanel.position.copy(at).addScaledVector(fw, 1.3); lsPanel.position.y = at.y - 0.05; lsPanel.lookAt(at.x, lsPanel.position.y, at.z);
  }

  // ---- the loop ----
  let last = performance.now();
  function frame(now) {
    if (!running) return;
    if (still && !renderer.xr.isPresenting) { last = now; return; }
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt;     // (XR frame times can run on a different clock)
    const inVR = renderer.xr.isPresenting;
    if (layout && reframe && !diving && !inVR && shown()) { frameUp(); for (const o of tray) if (o !== dragging && !(eating && eating.o === o)) o.position.copy(o.userData.home); }
    if (!inVR && (!layout || shown()) && (renderer.domElement.width !== Math.round(W() * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(H() * renderer.getPixelRatio()) || fadeU.value.x < -0.5)) {
      renderer.setSize(W(), H(), false); camera.aspect = W() / H(); if (layout && !diving) frameUp(); else camera.updateProjectionMatrix();
      if (!layout) { const rb = new THREE.Raycaster(); rb.setFromCamera(new THREE.Vector2(0, -1), camera); const hb = new THREE.Vector3();
      if (rb.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.1), hb)) fadeU.value.set(hb.y + 0.004, hb.y + 0.055); }
    }
    // (he never eats by himself: food only goes in when the player feeds him, by dragging it or flicking it onto his mouth)
    if (!eating && !dragging && talkT <= 0 && spitT <= 0) jawTarget = moodK > 2.4 ? 0.03 : 0;      // (top stage: gritted teeth)
    if (inVR) vrFrame(dt);
    if (lsPanel && (lsT += dt) > 0.066) { lsT = 0; const c = document.getElementById('ls-art'); if (c && c.width > 10) { window.LoadArt._frame(); lsTex.needsUpdate = true; } else lsPanel.visible = false; }
    if (bubble.userData.t > 0) { bubble.userData.t -= dt; bubble.visible = inVR && bubble.userData.t > 0; if (bubble.visible) { const cp = renderer.xr.getCamera(); bubble.lookAt(v1.setFromMatrixPosition(cp.matrixWorld)); } }
    if (talkT > 0) { talkT -= dt; jawTarget = 0.06 + 0.06 * Math.abs(Math.sin(t * 13)); if (talkT <= 0) jawTarget = 0; }
    updateEat(dt);
    // MOOD: the more annoyed he is, the redder he goes and the more he shakes with rage; hangry is a sickly green-yellow and a growl
    moodK += (moodT - moodK) * Math.min(1, dt * 3);
    { const m = Math.min(3, Math.max(0, moodK)) / 3, k = (v) => Math.min(1, Math.max(0, v)); mat.color.setRGB(1, 1 - 0.14 * m - 0.1 * hangry, 1 - 0.22 * m - 0.22 * hangry);
      faceU.value.set(k(moodK / 2.0), k((moodK - 1.0) / 1.6), k((moodK - 2.2) / 0.7), sleepK); }
    if (moodK > 1.5) { const a = (moodK - 1.5) * 0.012; bust.rotation.z = Math.sin(t * 45) * a; bust.position.x = Math.sin(t * 61) * a * 0.8; } else { bust.rotation.z = 0; bust.position.x *= 0.8; }
    if (spitT > 0) { spitT -= dt; jawTarget = 0.3; nod = -0.04; if (spitT <= 0) { jawTarget = 0; nod = 0; } }
    // in through his mouth (PLAY on the new title): it opens wide, the camera goes in and the food flies past
    if (diving) { const d = diving; d.t += dt; jawTarget = 0.5; nod = -0.04; lookX = lookY = 0; const u = smooth(0.12, 1, d.t / 0.95), v = u * u;
      camera.position.lerpVectors(d.from, new THREE.Vector3(0, LIP_Y - 0.03, 0.345), v); camera.lookAt(0, EYE_Y + (LIP_Y - 0.02 - EYE_Y) * smooth(0, 0.7, u), 0); if (L) camera.setViewOffset(W(), H(), 0, L.off * (1 - smooth(0, 0.8, u)), W(), H());
      for (const o of tray) o.position.add(new THREE.Vector3(o.position.x * 3, (o.position.y - 0.5) * 3, 1).multiplyScalar(dt * 1.6)); if (d.t > 0.86 && !d.said) { d.said = true; d.done && d.done(); } }
    { const k = smooth(0.32, 0.5, jawOpen); cavity.scale.set(CAVE.x, CAVE.y + 0.085 * k, CAVE.z + 0.03 * k); cavity.position.set(cavePos.x, cavePos.y - 0.075 * k, cavePos.z - 0.03 * k); }      // (the inside of his mouth drops with the jaw, only when it's open that far)
    // jaw follows its target quickly but not instantly (muscle), slides forward a touch as it opens
    jawOpen += (jawTarget - jawOpen) * Math.min(1, dt * (diving ? 9 : 18));
    jaw.rotation.set(jawOpen, grind, grind * 0.4);
    jaw.position.set(PIVOT.x, PIVOT.y - jawOpen * 0.01, PIVOT.z + jawOpen * 0.03);
    // head: breathing bob, looks at your finger/mouse, leans in for bites, nods to swallow
    if (t - lookT > 1.2) { lookX *= Math.max(0, 1 - dt * 2.5); lookY *= Math.max(0, 1 - dt * 2.5); }      // (he looks back at you when your finger stops moving)
    sleepK += ((asleep ? 1 : 0) - sleepK) * Math.min(1, dt * (asleep ? 1.6 : 7)); faceU.value.w = sleepK; 
    for (const a of ['x', 'y', 'z']) { const k = knock[a]; k.v += (-k.x * 160 - k.v * 11) * dt; k.x += k.v * dt; }      // (the knock-back: a spring, so he wobbles back to square)
    if (asleep) { lookX *= 0.9; lookY *= 0.9; }
    const ty = THREE.MathUtils.clamp(lookX, -1, 1) * 0.22 * (1 - sleepK) + knock.y.x, tx = -THREE.MathUtils.clamp(lookY, -1, 1) * 0.07 * (1 - sleepK) - 0.035 + nod * 3 + 0.2 * sleepK + knock.x.x;      // (square on to the screen: a touch up, never down)
    bust.rotation.y += (ty - bust.rotation.y) * Math.min(1, dt * 3);
    bust.rotation.x += (tx - bust.rotation.x) * Math.min(1, dt * 4);
    bust.position.y = Math.sin(t * (1.6 - 0.9 * sleepK)) * (0.004 + 0.007 * sleepK) + knock.x.x * 0.02; bust.scale.y = 1 + 0.012 * sleepK * Math.sin(t * 0.9);      // (asleep: slow deep breaths)
    bust.rotation.z += knock.z.x;
    if (hinted) { const k = 0.5 + 0.5 * Math.sin(t * 7); for (const m of hinted.mats) m.emissive.setRGB(0.55 * k, 0.4 * k, 0.08 * k); hinted.o.scale.setScalar(TRAY(hinted.o) * (1 + 0.1 * k)); }
    // tray food bobs and spins; new food pops in
    for (const o of tray) {
      if (diving || o === dragging || o.userData.held || (eating && eating.o === o)) continue;
      if (o.userData.pop < 1 && !o.userData.wait) { o.userData.pop = Math.min(1, o.userData.pop + dt * 3); o.scale.setScalar(TRAY(o) * (1 - Math.pow(1 - o.userData.pop, 3))); }
      const h = o.userData.home; o.position.lerp(new THREE.Vector3(h.x, h.y + Math.sin(t * 2 + h.x * 9) * 0.015, h.z), Math.min(1, dt * 6));
      o.userData.spin = (o.userData.spin || Math.random() * 6) + dt * 0.7;
      o.rotation.set(o.userData.type === 'can' ? 0.15 : 0.85, o.userData.spin, 0, 'YXZ');
    }
    for (let i = crumbList.length - 1; i >= 0; i--) { const c = crumbList[i]; c.userData.life -= dt; c.userData.v.y -= 1.4 * dt; c.position.addScaledVector(c.userData.v, dt); c.rotation.x += dt * 9; if (c.userData.life <= 0) { world.remove(c); crumbList.splice(i, 1); } }
    if (!lost && !healing) noted(() => renderer.render(scene, camera));
  }
  // (HIS FIRST PICTURE: his shaders built, his skin sent and one dot of him drawn before a whole frame's asked for. All in the first frame, the page stood still
  // for over half a second while the chip caught up, on a slow one for many)
  await early; await sent; await breath(); try { if (!left() && !lost) { oneDot(); await settled(renderer, 4000); } } catch (e) { console.warn('his first picture', e); }
  last = performance.now(); showing = true; over(); holder.appendChild(canvas); wake(); lost = lost || renderer.getContext().isContextLost(); if (lost) deadCheck(); renderer.setAnimationLoop(frame);
  function pause() { if (renderer.xr.isPresenting) return; fed(); clearTimeout(restT); restT = setTimeout(() => { idle = true; wake(); }, 5000);      // (the page he's behind has the first of it: his food's shapes are finished after that, ready for when he's back)
    if (diving) { diving = null; jawOpen = jawTarget = nod = 0; for (const o of tray) o.position.copy(o.userData.home); reframe = !!layout; }      // (he's himself again next time)
    for (const c of crumbList) world.remove(c); crumbList.length = 0; if (eating) { world.remove(eating.o); eating = null; jawTarget = 0; }      // (nothing left over, mid-bite, when the menu moves on)
    if (running) { running = false; renderer.setAnimationLoop(null); } }
  function resume() { if (!running && !stopped) { clearTimeout(restT); idle = false; reframe = !!layout; running = true; last = performance.now(); renderer.setAnimationLoop(frame); wake(); } }
  // PLAY in VR: keep drawing him in the headset while the level loads, until the
  // game takes the session over (window.__menuVRRelease, called by main.js)
  let disposed = false;
  window.__menuVRRelease = () => { if (!handing) return; running = false; renderer.setAnimationLoop(null); window.__menuVRRelease = null; };
  return {
    ready: true,
    canvas,
    stop() {
      canvas.remove(); stopped = true; clearTimeout(restT); wake(); fed(); skinJpeg = null; clearTimeout(deadT); document.removeEventListener('visibilitychange', deadCheck);
      if (handing && renderer.xr.isPresenting) { panel.visible = false; menu.hide(); say('LOADING…', 30); showLoadArt(); return; }
      if (disposed) return; disposed = true;      // (stopped again, back from a game (menu.js __menuBack): the VR hand-off's renderer goes then)
      running = false; renderer.setAnimationLoop(null); canvas.width = canvas.height = 1;      // (tiny first: once its context's lost an iPhone keeps the picture it had till it gets round to the canvas)
      renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
      for (const [t, f] of hooks) t.removeEventListener('dispose', f); hooks.length = 0;
      // (he's never drawn again once the game's begun (leaving it loads the page afresh): his model's pictures, decoded
      // on the side, let go now, not held all through the level's build (13MB, 2.31.225))
      gltf.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of Object.keys(m)) { const t = m[k];
        if (t && t.isTexture && typeof ImageBitmap !== 'undefined' && t.image instanceof ImageBitmap) { t.dispose(); t.image.close(); } } });
      // (and his own shapes' arrays, ~8MB: only his head and the model it came from, never the food (shared with the game's))
      const drop = (g) => { if (g && g.attributes) for (const a of [...Object.values(g.attributes), g.index]) if (a && a.array && !a.isInterleavedBufferAttribute) { a.array = new a.array.constructor(0); a.count = 0; } };
      drop(geo); gltf.scene.traverse(o => drop(o.geometry));
      // (the food round him: put down, not emptied. He's held till the title's next wanted, and with him went six foods' close-ups, ~20MB,
      // through a match that has no food in it: foods.js restFood)
      for (const o of tray) { world.remove(o); o.clear(); } tray.length = 0; eating = dragging = null;
    },
    pause, resume,
    enterVR,
    _vrPanel: () => { drawPanel(true); return { png: pc.toDataURL(), rows: rows.map(r => r.key || (r.el && (r.el.id || r.el.className || r.el.tagName))) }; }, _vrPress: (i) => panelPress(i),   // (for testing the VR menu without a headset)
    handOff() { if (!renderer.xr.isPresenting) return; handing = true; window.__menuVRSession = renderer.xr.getSession(); panel.visible = false; menu.hide(); },
    _menu: menu,
    get inVR() { return renderer.xr.isPresenting; },
    talk(sec = 1.4) { talkT = sec; },
    // go in through his mouth: done() is called as it goes dark, just before the end
    dive(done) { if (diving || renderer.xr.isPresenting) return; if (eating) { eating.o.visible = false; eating = null; } dragging = null; grind = 0; diving = { t: 0, done, from: camera.position.clone() }; },
    knock(nx = 0, ny = 0) { knockFrom(nx, ny); },
    sleep(on) { asleep = !!on; },
    get asleep() { return asleep; },
    // where his mouth is on the screen (the page's pixels), for the drag-and-flick feeding
    mouthScreen: () => mouthPx(),
    // the pieces round him you can feed him, and a glow on one of them (the hint): hintFood(true) picks a free one, hintScreen() says where it is
    trayScreen() { return tray.map(o => ({ ...foodPx(o), type: o.userData.type, free: o.visible && o.userData.pop >= 1 && !o.userData.held && !(eating && eating.o === o) })); },
    hintFood(on) {
      if (hinted) { for (const m of hinted.mats) { m.emissive.setHex(0); } hinted.o.userData.glow = 0; hinted = null; }
      if (!on) return true; const o = tray.find(f => f.visible && f.userData.pop >= 1 && !f.userData.held && f.userData.type !== 'broccoli' && !(eating && eating.o === f)); if (!o) return false;
      const mats = []; o.traverse(m => { if (m.isMesh && m.material && m.material.emissive && m.name !== 'ink') { m.material = m.material.clone(); mats.push(m.material); } });
      hinted = { o, mats }; o.userData.glow = 1; return true; },
    hintScreen() { return hinted && hinted.o.visible && !hinted.o.userData.held ? foodPx(hinted.o) : null; },
    mood(level, hg = 0) { moodT = level; hangry = hg; },
    get busy() { return !!eating; },
    eatNow() { if (!eating) eat(tray[0]); },
    get lost() { return lost; },
    _debug: { head, redecodeSkin, get knock() { return Math.max(Math.abs(knock.x.x), Math.abs(knock.y.x), Math.abs(knock.z.x)); }, get sleepK() { return sleepK; }, nextTypes: (n) => { const r = []; for (let k = 0; k < n; k++) r.push(nextType()); return r; }, setFood(i, type) { const old = tray[i]; world.remove(old); const n = makeFood(type); n.userData.home = old.userData.home; n.position.copy(old.userData.home); tray[i] = n; return n.userData.made.then(ok => { const o = tray[i]; if (ok) { o.userData.pop = 1; o.scale.setScalar(TRAY(o)); } return ok; }); }, geo, faceU, bust, pick(sx, sy) { const r = canvas.getBoundingClientRect(); ndc.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObject(head)[0]; return h ? head.worldToLocal(h.point.clone()).toArray() : null; }, mat, set open(v) { jawTarget = v; talkT = 99; jawOpen = v; }, camera, tray, world, panel, renderer, MOUTH },
  };
}

// (his head's made a bit at a time: breath.js)
const bare = (g) => { g.boundingBox = g.boundingSphere = null; return g; };      // (its bounds aren't wanted till it's done)
// (a turn can take a slow machine longer than the work it came after: so, twice what the last one cost, never under 50 ms, never over 120)
let turned = 0, slice = 50; const turn = async () => { const t = performance.now(); if (t - turned > slice) { await breath(); turned = performance.now(); slice = Math.min(120, Math.max(50, (turned - t) * 2)); } };

// THE NECK, CLEANED: under the jaw, across the neck and out over the shoulders the scan's texture is a mess (islands of other
// parts, pale streaks, dark specks, a ragged edge where the beard meets the neck, stretched grey triangles by the collar). For every
// vertex in that band (head-local y .245 to .40) the colour is the MEDIAN of the texture colours sampled at all the vertices
// within a small radius (so streaks and specks, which are a few outliers, drop out, while the real shading and the beard's fade
// stay), kept as a vertex colour (aClean, with its weight) that the shader mixes over the texture, with a little texel grain
// put back. The weight fades in from the collar and out through the chin so the beard grades naturally into the neck.
async function cleanNeck(g, map) {
  const img = map && map.image, P = g.attributes.position, UV = g.attributes.uv; if (!img || !UV || !img.width) return g;
  const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true });
  const data = new Uint8ClampedArray(W * H * 4); try { cx.drawImage(img, 0, 0); for (let y = 0; y < H; y += 256) { await turn(); data.set(cx.getImageData(0, y, W, Math.min(256, H - y)).data, y * W * 4); } } catch (e) { return g; }      // (a strip at a time)
  const N = P.count, Y0 = 0.245, Y1 = 0.40, R = 0.022, key = (x, y, z) => Math.round(x / R) + ',' + Math.round(y / R) + ',' + Math.round(z / R);
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const uniq = new Map(), pos = [];      // (a corner's position -> its sampled colours, the corners sharing it)
  for (let i = 0; i < N; i++) { if (!(i & 255)) await turn(); const y = P.getY(i); if (y < Y0 - 0.01 || y > Y1 + 0.01) continue;
    const k = P.getX(i).toFixed(4) + P.getY(i).toFixed(4) + P.getZ(i).toFixed(4); let e = uniq.get(k);
    if (!e) { e = { x: P.getX(i), y, z: P.getZ(i), c: [], corners: [] }; uniq.set(k, e); pos.push(e); }
    const px = Math.min(W - 1, Math.max(0, Math.round(UV.getX(i) * (W - 1)))), py = Math.min(H - 1, Math.max(0, Math.round(UV.getY(i) * (H - 1)))), o = (py * W + px) * 4;
    e.c.push(data[o], data[o + 1], data[o + 2]); e.corners.push(i); }
  const grid = new Map(); for (const e of pos) { const k = key(e.x, e.y, e.z); (grid.get(k) || grid.set(k, []).get(k)).push(e); }
  const clean = new Float32Array(N * 4), lin = (v) => Math.pow(v / 255, 2.2);
  // (the middle one of a list of colours: counted, 0 to 255, not sorted)
  const seen = new Uint32Array(256), med = (a) => { seen.fill(0); for (const v of a) seen[v]++; let k = 0; for (let n = a.length >> 1; (n -= seen[k]) >= 0;) k++; return k; }; let at = 0;
  for (const e of pos) { if (!(at++ & 15)) await turn();
    const w = sm(Y0 + 0.01, Y0 + 0.045, e.y) * (1 - sm(0.365, Y1, e.y)); if (w <= 0.001) continue;
    const gx = Math.round(e.x / R), gy = Math.round(e.y / R), gz = Math.round(e.z / R), r = [], gg = [], b = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const l = grid.get((gx + dx) + ',' + (gy + dy) + ',' + (gz + dz)); if (!l) continue;
      for (const q of l) { if ((q.x - e.x) ** 2 + (q.y - e.y) ** 2 + (q.z - e.z) ** 2 > R * R) continue; for (let m = 0; m < q.c.length; m += 3) { r.push(q.c[m]); gg.push(q.c[m + 1]); b.push(q.c[m + 2]); } } }
    if (r.length < 6) continue;
    const cr = lin(med(r)), cg = lin(med(gg)), cb = lin(med(b));
    for (const i of e.corners) { clean[i * 4] = cr; clean[i * 4 + 1] = cg; clean[i * 4 + 2] = cb; clean[i * 4 + 3] = w; }
  }
  g.setAttribute('aClean', new THREE.BufferAttribute(clean, 4)); return g;
}

// THE NECK SEAM: the scan's head and body are joined by a ring of thin zig-zag triangles round the neck and across the shoulders
// (head-local y .288 to .306), and they are mapped to scraps of other texture, so a pale stitched line shows across the tee and the
// neck. Each of those triangles takes one flat colour from the nearest texture position of the surface just above or below it, so the
// skin runs on into skin and the tee into tee with no line. (Geometry untouched, nothing lost.)
async function healSeam(g) {
  const P = g.attributes.position, UV = g.attributes.uv; if (!UV) return g;
  const Y0 = 0.288, Y1 = 0.306, n = P.count / 3, band = [], cand = [];
  for (let t = 0; t < n; t++) { if (!(t & 511)) await turn(); const a = t * 3, y = (P.getY(a) + P.getY(a + 1) + P.getY(a + 2)) / 3;
    if (y > Y0 && y < Y1) band.push(t); else if (y > Y0 - 0.05 && y < Y1 + 0.05) cand.push(a); }
  for (const t of band) { await turn(); const a = t * 3, cx = (P.getX(a) + P.getX(a + 1) + P.getX(a + 2)) / 3, cy = (P.getY(a) + P.getY(a + 1) + P.getY(a + 2)) / 3, cz = (P.getZ(a) + P.getZ(a + 1) + P.getZ(a + 2)) / 3;
    let best = -1, bd = 1e9; for (const c of cand) { const dx = P.getX(c) - cx, dy = P.getY(c) - cy, dz = P.getZ(c) - cz, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = c; } }
    if (best >= 0) { const u = UV.getX(best), v = UV.getY(best); for (let k = 0; k < 3; k++) UV.setXY(a + k, u, v); } }
  UV.needsUpdate = true; return g;
}

// ---------------------------------------------------------------------------
// Split every triangle that crosses the lip line (inside the mouth's width) so
// the top and bottom lips become separate edges that can pull apart.
async function cutLips(g) {
  if (g.index) g = g.toNonIndexed();
  const names = Object.keys(g.attributes), src = names.map(n => g.attributes[n]);
  const out = names.map(() => []);
  const n = g.attributes.position.count;
  const P = g.attributes.position;
  const side = (i) => P.getY(i) - lipY(P.getX(i));          // > 0 above the lips, < 0 below
  const push = (vals) => vals.forEach((arr, k) => out[k].push(...arr));
  const vert = (i) => src.map(a => { const r = []; for (let c = 0; c < a.itemSize; c++) r.push(a.array[i * a.itemSize + c]); return r; });
  const mix = (A, B, t) => A.map((a, k) => a.map((v, c) => v + (B[k][c] - v) * t));
  const lowerFlag = [];                                     // which output vertices are the bottom lip's copy
  for (let f = 0; f < n; f += 3) { if (f % 192 === 0) await turn();
    const ids = [f, f + 1, f + 2], s = ids.map(side), V = ids.map(vert);
    const xs = ids.map(i => P.getX(i)), zs = ids.map(i => P.getZ(i));
    const inMouth = Math.max(...xs.map(Math.abs)) < MOUTH_HW && Math.min(...zs) > 0.26;
    const pos = s.filter(v => v >= 0).length;
    if (!inMouth || pos === 0 || pos === 3) { V.forEach(v => push(v)); ids.forEach((_, k) => lowerFlag.push(s[k] < 0 ? 1 : 0)); continue; }
    // one vertex alone on one side
    const lone = s.findIndex((v, k) => (v >= 0) !== (s[(k + 1) % 3] >= 0) && (v >= 0) !== (s[(k + 2) % 3] >= 0));
    const a = lone, b = (lone + 1) % 3, c = (lone + 2) % 3;
    const tab = s[a] / (s[a] - s[b]), tac = s[a] / (s[a] - s[c]);
    const pab = mix(V[a], V[b], tab), pac = mix(V[a], V[c], tac);
    const aLow = s[a] < 0 ? 1 : 0, bLow = 1 - aLow;
    // the lone vertex's side: (a, pab, pac); the other side: (pab, b, c), (pab, c, pac)  (same winding)
    push(V[a]); push(pab); push(pac); lowerFlag.push(aLow, aLow, aLow);
    push(pab); push(V[b]); push(V[c]); lowerFlag.push(bLow, bLow, bLow);
    push(pab); push(V[c]); push(pac); lowerFlag.push(bLow, bLow, bLow);
  }
  const ng = new THREE.BufferGeometry();
  names.forEach((nm, k) => ng.setAttribute(nm, new THREE.Float32BufferAttribute(out[k], src[k].itemSize)));
  ng.userData.lower = Uint8Array.from(lowerFlag);
  return ng;
}

// Two-bone skin: 0 = head, 1 = jaw.
function skinJaw(g) {
  const P = g.attributes.position, n = P.count, low = g.userData.lower;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x), ly = lipY(Math.min(ax, MOUTH_HW));
    // how far "down" this is, relative to the lips: hard split between the lips, a
    // wide soft band out at the cheeks so the skin stretches instead of tearing
    const inside = 1 - smooth(MOUTH_HW - 0.004, MOUTH_HW + 0.03, ax);
    const soft = 1 - smooth(ly - 0.045, ly + 0.02, y);
    // lips: open fully in the middle and taper to closed at the corners (both
    // copies of a cut vertex end up with the same weight at the corner, so the
    // opening is lens-shaped, not a slot)
    const k = 1 - smooth(0.03, MOUTH_HW - 0.004, ax);
    const hard = low[i] ? soft + (1 - soft) * k : soft * (1 - k);
    let w = hard * inside + soft * (1 - inside);
    if (inside > 0.99 && Math.abs(y - ly) > 0.025) w = y < ly ? 1 : 0;
    // only the jaw: not the neck under it, not behind the jaw angle, not the ears
    const jawLineY = 0.40 - (z - 0.08) * (0.07 / 0.26);              // chin (z .34, y .33) to jaw angle (z .08, y .40)
    w *= smooth(jawLineY - 0.045, jawLineY - 0.005, y);              // fades out down the neck
    w *= smooth(0.04, 0.13, z);                                       // nothing behind the jaw joint
    w *= 1 - smooth(0.20, 0.27, ax);                                  // nor the far sides of the face
    si[i * 4] = 0; si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.computeBoundingSphere();
}
