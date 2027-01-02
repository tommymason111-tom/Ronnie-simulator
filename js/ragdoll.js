// Character ragdoll: 11 rigid bodies (pelvis, chest, head, upper/lower arms,
// upper/lower legs) with realistic joints.
//
// Standing / walking ('anim' mode): the bodies are kinematic and follow an
// animated pose exactly (forward kinematics), so characters look and move like
// normal people — no wobble, no flop.
// Knocked out / grabbed ('ragdoll' mode): the bodies go dynamic and it is a
// normal limp ragdoll — elbows and
// knees are hinges that only bend the right way, every joint has swing and
// twist limits, and joint friction + damping make it drop like a heavy body
// instead of rippling like jelly. Getting up ('blend' mode) smoothly blends from
// wherever the body landed back into the animated pose.
//
// The visual model can be Tommy's scanned mesh (auto-skinned to one bone per
// body) or a procedural character built from shapes (see squad.js).
import { prepAhead } from './bodyprep.js';
import * as THREE from 'three';
const _hm = new THREE.Matrix4(), _hm2 = new THREE.Matrix4(), _hm3 = new THREE.Matrix4(), _hp = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _hs = new THREE.Vector3();
// a rotation q about the point p, as a matrix
const _pmR = new THREE.Matrix4(), _pmT = new THREE.Matrix4();
const pivotM = (p, q) => _hm3.makeTranslation(p.x, p.y, p.z).multiply(_pmR.makeRotationFromQuaternion(q)).multiply(_pmT.makeTranslation(-p.x, -p.y, -p.z));
import * as CANNON from 'cannon-es';
import { animPost, selfContact } from './tommyanim.js';
import { TommyStates } from './tommystates.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
// (Tommy's scan is shipped compressed: meshopt, quantized ints. Every attribute is turned back into plain floats before the skinning works on it, but for
// the bones' numbers: whole ones, so they're kept as such, in half the room (they were 14MB of the squad's shapes))
function toFloat(geo) { for (const k of Object.keys(geo.attributes)) { const a = geo.attributes[k]; if (a.array instanceof Float32Array && !a.normalized && !a.isInterleavedBufferAttribute) continue;
    const whole = k === 'skinIndex'; if (whole && a.array instanceof Uint16Array && !a.isInterleavedBufferAttribute) continue;
    const n = a.count, sz = a.itemSize, out = new (whole ? Uint16Array : Float32Array)(n * sz); for (let i = 0; i < n; i++) for (let c = 0; c < sz; c++) out[i * sz + c] = a.getComponent(i, c);
    geo.setAttribute(k, new THREE.BufferAttribute(out, sz)); }
  return geo; }
import { characterGroup, GROUP } from './physics.js';
import { fallStep, wayUp, upFirst, upNext } from './falls.js';      // (how they go down: a hit's fall)
import { skinCaps, charGeo, charMat, shellGeo, forgetBody } from './quality.js';      // (QUALITY TIERS: quality.js)
import { rigOf, bindRig, bindRigSteps, useClips, syncRig, rigWorld, ownShoulders, rebindDigits } from './rig.js';      // (a model with its own skeleton)
import { holdsPre, holdsPost, foodHolds } from './grips.js';      // (things held in the hands: their fit and place)
import { skinTone } from './anatomy.js';      // (one skin tone head to toe: the arms' brought to the face's)
import { handMesh, bodyCopy, wholeBones } from './handmesh.js';      // (each character's own hands made fine enough to bend: joined fingers parted, joints spread)
import { readHands, gz } from './handdata.js';
import { jointRules } from './jointrules.js';
import { after, goFirst } from './breath.js';
import { fetchHands2, hands2, hands2On } from './hands2.js';      // (hands made again as one skin, behind a switch: Tommy first)
import { remade, readFromSteps, isLent, letGo } from './letgo.js';
import { armsWithin, armLive, armsPosing } from './joints.js';      // (what an arm can and can't do, for everybody)
import { swellAt, bellyLine, SW } from './armpath.js';      // (...and how it gets from one place to another: it puts itself in joints.js ARMS.path)
import { addLayers } from './layers.js';      // (a model in layers: its shirt and overshirt on the body's skeleton)      // (the finished hands, made beforehand)
const HANDMESH_OFF = () => { try { return sessionStorage.getItem('rs_handmesh') === '0'; } catch (e) { return false; } };      // (sessionStorage rs_handmesh=0: the scans' hands as they were)

// A hands file done with: once a model's finished shape is made it's kept (handmesh.js, hands2.js MADE) and every body's a copy of that, so the
// file's own lists are the same points a second time (~2MB a person). Its header stays (hands2.js reads it). Wanted again: fetched again (loadModel)
const spendHands = (rd) => { if (!rd || rd.spent || globalThis.__HANDS_BUILD || globalThis.__HANDS2_BUILD) return; rd.spent = true; rd.changed = rd.keep = rd.extraT = rd.attrs = null; };
// THE MODEL'S OWN POINTS ONCE, NOT TWICE: the finished shape starts with every one of them (the hands' moved, its new ones after), so once it's kept the model's
// own lists are read out of it (letgo.js readFrom: ~1.3MB a person, 15 of them about). The next body's copy of the model, and a portrait's, are what they were, to the
// bit. Done after the body's up, two or three ms at a time, one person after another
const ONES = []; let oneT = 0; const oneSet = (raw, done) => { if (globalThis.__HANDS_BUILD || globalThis.__HANDS2_BUILD) return; for (const k of ['position', 'normal', 'uv', 'skinIndex']) { const a = raw.attributes[k], b = done.attributes[k]; if (a && b && a.itemSize === b.itemSize && !Object.getOwnPropertyDescriptor(a, 'array').get && isLent(b.array)) ONES.push(readFromSteps(a, b.array)); } if (!oneT) oneT = setTimeout(oneTurn, 50); };
function oneTurn() { const t = performance.now(); oneT = 0; while (ONES.length && performance.now() - t < 2) try { if (ONES[0].next().done) ONES.shift(); } catch (e) { ONES.shift(); console.warn('one set', e); } if (ONES.length) oneT = setTimeout(oneTurn, 10); }
// (a new body's shape (js/bodies.js), its hands made in the file already: kept once for the model all the same, every body of it a copy of that)
const KEPT = new WeakMap(), keptBody = (rig, geo) => { const n = geo.attributes.position.count; let c = KEPT.get(rig); if (!c || c.n !== n) KEPT.set(rig, c = { n, geo: wholeBones(geo) }); return bodyCopy(c.geo); };
const SHAPED = new WeakMap();      // (a model's rig -> its finished shape's kept: 2 hands2.js has it, 1 handmesh.js)

// Every model is downloaded once (shared by every character that uses it), started as early as possible
// (while you're still on the menu), and retried if the connection drops, so nobody turns up invisible.
const MODELS = new Map();
// raised floors: the level can tell the ragdolls how high the floor is at (x, z)
export const FLOOR = { at: null };
// Every model downloads at once, but only one's unpacked at a time (two until 2027-01-01: one's 35 MB less at the worst moment of loading KICK ABOUT, and the squad's in within a quarter of a second of when it was) (2.31.224): unpacking decodes a model's pictures at
// full size until packPictures packs them, and the whole squad unpacked side by side held ~400MB of decoded pictures at
// once (tests/memsweep: the biggest single thing in an iPhone's memory while loading). One at a time: ~35MB at most,
// the same pictures, packed the same way.
const UNPACK = { busy: 0, wait: [] };
const unpackSlot = () => new Promise(r => { if (UNPACK.busy < 1) { UNPACK.busy++; r(); } else UNPACK.wait.push(r); });
const unpackDone = () => { const n = UNPACK.wait.shift(); if (n) n(); else UNPACK.busy--; };
const HERE = new Set();      // (the models that have arrived)
// (a model's whole download, and the loader's own copy of what's in it, given back the moment it's unpacked: its shapes and pictures are copies by then. Left for the browser to sweep up, six MB a person
// stood there till the whole squad was in: 535 MB at the peak of loading KICK ABOUT. tests/bodyback.test.mjs)
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>: tools/stamp.py)
// (a model's finished hands: handdata.js's fetchHands, with the file and what it unzips to given back once read. It's here and not there as a change to that file says every pair of hands wants making again: tools/hands/build.mjs)
async function fetchHands(url) {
  try { if (typeof DecompressionStream === 'undefined' || !/_rig\.glb(\?|$)/.test(url)) return null; const res = await fetch(url.split('?')[0].replace(/\.glb$/, '.hands') + VER); if (!res.ok) return null;
    const zip = new Uint8Array(await res.arrayBuffer()), all = await gz(zip, true), r = readHands(all); letGo(zip, all); return r; } catch (e) { return null; }
}
const handBack = (data, g) => { const x = g.parser && g.parser.extensions && g.parser.extensions.KHR_binary_glTF; letGo(data, x && x.body); };
// their pictures, for js/astc.js to hold smaller on the chip (main.js, behind the loading screen): each person's skin, and their surface detail
export const folkPictures = () => [...HERE].flatMap(g => [[g.__skin && g.__skin.packed && g.__skin.map, 'skin'], [g.__normal, 'relief']]).filter(([t]) => t && t.isDataTexture);
const titleFirst = () => after('ronnie', 'his food');
// HOW FAR EACH PERSON'S GOT: 0 not asked for, 1 asked for, 2 their file's here, 3 in, their hands and all (js/latecomers.js goes by it).
// 'the place' (breath.js): a level's being made, the most memory the page ever holds: whoever's file comes meanwhile is unpacked once it's done.
// FOLK.small(g): while a game's on, on a phone, their pictures made small on the chip before anybody has them (main.js). One at a time
const GOT = new Map(), LAND = new Map(); let QUEUE = []; export const howFar = (url) => GOT.get(url) || 0, inLine = (url) => { const i = QUEUE.indexOf(url); return i < 0 ? 1e6 : i; };
export const FOLK = { small: null, line: Promise.resolve() };
const smallOne = (g) => { const f = FOLK.small; if (!f) return null; const did = (FOLK.line = FOLK.line.then(() => f(g)).catch((e) => console.warn('small', e))); return Promise.race([did, new Promise(r => setTimeout(r, 2500))]); };      // (a slow chip: they don't wait long for it, it's finished with them there)
export function fetchModel(url) {
  if (!MODELS.has(url)) { GOT.set(url, 1);
    prepAhead([url]);      // (and their hands as measured, a small file beside it, in every game and the lobby: it was only Search & Destroy that asked, and everywhere else each person's were measured again as they came, tens of MB of numbers thrown away a person. js/bodyprep.js; never waited for. tests/prepall.test.mjs)
    const p = (async () => {
      let err;
      for (let i = 0; i < 4; i++) {
        try {
          const res = await fetch(url); if (!res.ok) throw new Error('model ' + res.status + ' ' + url);
          const data = await res.arrayBuffer(), hands = titleFirst().then(() => fetchHands(url)); GOT.set(url, 2); if (LAND.has(url)) LAND.get(url)();      // (its finished hands, made beforehand: js/handdata.js, tools/hands/build.mjs)
          await titleFirst(); await after('the place'); await unpackSlot();      // (the title's before anybody: breath.js)
          try { const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder); const g = await ld.parseAsync(data, THREE.LoaderUtils.extractUrlBase(url)); handBack(data, g); g.parser = null; g.__url = url; packPictures(g); g.__hands = hands; g.__hands2 = hands2On(url) ? fetchHands2(url) : null; HERE.add(g); await smallOne(g); hands.then(() => { if (GOT.has(url)) GOT.set(url, 3); }); return g; }      // (the loader keeps the whole download and its pieces too: only the model's needed)
          finally { unpackDone(); } }
        catch (e) { err = e; await new Promise(r => setTimeout(r, 600 * (i + 1))); }
      }
      MODELS.delete(url); GOT.delete(url); throw err;
    })();
    MODELS.set(url, p);
  }
  return MODELS.get(url).then(g => (blankOf(g).length ? skinBack(g).then(() => g, () => g) : g));
}
// NOBODY DRAWN BLACK (the owner's iPad, 2026-12-22: Ronnie at Date Night a solid black shape, everyone else right). A model's skin is
// kept from game to game, its spare copy let go of once it's on the graphics chip. If the chip's own copy then goes too (a game ending
// used to let go of the skin of anybody whose model had come during it: memory.js freeGame; or whatever else, one day), there's
// nothing left to send, and a picture of nothing is black. So it's looked at each time somebody's made: a skin that's nowhere is
// read from the model again first. And if one ever is sent up empty, the little copy of it goes up in its place at once, and
// the real one as soon as it's read. tests/blackbody.test.mjs
const onSomeChip = (t) => !!(t._listeners && t._listeners.dispose && t._listeners.dispose.some(f => !f.__ours));      // (three.js hangs one on every picture it's sent up, one a renderer, and takes it off as it lets go. __ours: ifLost's, below)
const isBlank = (t) => !!t && t.isDataTexture && (t.userData.stand === 1 || (!(t.image && t.image.data) && !onSomeChip(t)));      // (stand: only its little copy's up)
const blankOf = (g) => [g.__skin && g.__skin.map, g.__normal].filter(isBlank);
const little = (t) => { const th = t.userData.thumb, px = th && th.getContext('2d').getImageData(0, 0, th.width, th.height).data; return px ? { data: px, width: th.width, height: th.height } : { data: new Uint8Array([128, 128, 255, 255]), width: 1, height: 1 }; };
// (let go of with nothing left to send: its little copy's put in its place there and then, before anybody's drawn. It used to wait until the
// empty one had been drawn once: one frame of a solid black Tommy, whenever he next came into view, 2026-12-22)
function ifLost(t) { const f = () => { if (t.image && t.image.data) return; try { const im = little(t); t.image = im; t.userData.stand = 1; t.needsUpdate = true; } catch (e) { /* (sentUp, then) */ } }; f.__ours = true; t.addEventListener('dispose', f); }
function sentUp(t, gltf, w, h) {      // (just been sent to the chip: the spare copy goes)
  if (globalThis.__HANDS2_KEEPTEX && t.image && t.image.data) return;      // (tools/hands/build2.mjs reads it, so it stays there)
  const again = () => { skinBack(gltf).catch((e) => console.warn('skin again', gltf.__url, e)); };
  if (!gltf.__url || (t.image && t.image.data)) { t.image = { data: null, width: w, height: h }; if (gltf.__url && t.userData.stand === 1) again(); return; }      // (stand: that was its little copy going up, so the real one's wanted)
  t.userData.stand = 1; SKINS.empty++; queueMicrotask(() => { try { if (t.image.data) return; putBack(t, little(t)); } catch (e) { /* the real one's coming */ } again(); });
}
const putBack = (t, im) => { t.image = im; t.dispose(); t.needsUpdate = true; };      // (the picture first: ifLost)
export const SKINS = { empty: 0, again: 0 };      // (how often each has happened: the tests)
function skinBack(gltf) {
  if (gltf.__back) return gltf.__back;
  return (gltf.__back = (async () => { const k = await skinsAgain(gltf.__url); SKINS.again++; if (!k) return;
    for (const [t, f] of [[gltf.__skin && gltf.__skin.map, k.map], [gltf.__normal, k.normalMap]]) if (t && f && f.image && f.image.data && isBlank(t)) { t.userData.stand = 0; putBack(t, { data: f.image.data, width: f.image.width, height: f.image.height }); }
  })().finally(() => { gltf.__back = null; }));
}
// (whose skins are on which renderer besides the game's: { ours: who -> their pictures there, held: the ones somebody else on it is using too, used(): everything the lobby's people have on }.
// The lobby's people, js/lobby3d.js, and Dylan in his workshop, js/dingers/dylan.js, who's drawn by the lobby's: one set of pictures between them)
export const SKINS_ON = new WeakMap();
// (the lobby's 3D people, js/lobby3d.js, are drawn by a renderer of their own, and a skin's spare copy goes the moment one renderer has it
// (skinOf, phoneNormal below; memory.js). After a game there's none left for the lobby: the model's pictures read again, for whoever asks to keep)
export async function skinsAgain(url, off = () => false) {      // (off: true once nobody wants them any more, a game loading: never unpacked on top of its own)
  const res = await fetch(url); if (!res.ok) throw new Error('model ' + res.status + ' ' + url); const data = await res.arrayBuffer(); await unpackSlot();
  try { if (off()) return null; const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder); const g = await ld.parseAsync(data, THREE.LoaderUtils.extractUrlBase(url)); let src = null; g.scene.traverse(o => { if (o.isMesh && !src) src = o; });
    const m = src.material, k = skinOf(g, m); return { map: k.map, alphaMap: k.alphaMap, normalMap: phoneNormal(g, m.normalMap) }; } finally { unpackDone(); }
}
// A character's picture and its cut-out mask (the eye openings; the model keeps it in its occlusion slot) made into
// ONE picture: the mask goes in the colour picture's spare alpha channel. Drawn exactly the same (the mask is cut at
// the same 0.5 either way, and filtered the same), but one picture on the graphics chip instead of two, and the
// originals let go of. Done once per model, shared by everything that shows that person.
// phones (an iPhone above all) get the characters' skins at 1024 x 1024: still sharper than a phone screen ever shows a
// character, and less than half the memory each (with the whole squad about, 1536 x 1536 was ~95MB more than this)
const SKIN_MAX = () => skinCaps().skin;      // (HIGH: as above. The other tiers: quality.js)
// ...and their surface detail (the normal map) at 512 on a phone: you can't tell at phone size, and it's a quarter of the memory.
// Kept as its bytes (like the skin above), never as a canvas: an iPhone let go of that canvas's picture before the game
// first drew the character (or Safari's canvas limit refused it: crash.js's stand-in draws nothing), and an empty surface
// detail bends every point's light by its triangle's slant instead: in the sun, faces split down the nose and shirts went
// to hard light and dark triangles (the owner, Lewis's garden, 2.31.270). A picture that comes out empty isn't used.
// tests/charlight.test.mjs
const ctx2d = (c, o) => { const g = c.getContext('2d', o); return g && !g.refused ? g : null; };      // (null: refused, crash.js)
function phoneNormal(gltf, n) {
  const NM = skinCaps().normal; if (!n || NM >= 1e8) return n || null; if (gltf.__normal !== undefined) return gltf.__normal;
  try { const im = n.image; if (!im || !im.width || im.width <= NM) return (gltf.__normal = n);
    const c = document.createElement('canvas'); c.width = c.height = NM; const g = ctx2d(c, { willReadFrequently: true });
    if (!g) return (gltf.__normal = n);      // (no canvas to spare: the full-size one, as a computer has it)
    g.drawImage(im, 0, 0, NM, NM); const px = g.getImageData(0, 0, NM, NM).data; c.width = c.height = 1;
    let top = 0; for (let i = 0; i < px.length && !top; i += 4 * 97) top = px[i + 2] * px[i + 3];      // (blue and alpha: a real one is 128-255 blue, solid)
    try { im.close && im.close(); } catch (e) {} n.dispose();
    if (!top) return (gltf.__normal = null);      // (its picture was already empty: no surface detail beats a broken one)
    const t = new THREE.DataTexture(px, NM, NM, THREE.RGBAFormat); t.flipY = n.flipY; t.wrapS = n.wrapS; t.wrapT = n.wrapT; t.channel = n.channel; t.colorSpace = n.colorSpace;
    t.offset.copy(n.offset); t.repeat.copy(n.repeat); t.rotation = n.rotation; t.center.copy(n.center); t.anisotropy = 4; t.userData.keep = true;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    t.onUpdate = () => sentUp(t, gltf, NM, NM); ifLost(t);      // (on the chip: the spare copy goes)
    return (gltf.__normal = t); } catch (e) { return (gltf.__normal = n); }
}
export function skinOf(gltf, old) {
  if (gltf.__skin) return gltf.__skin;
  const m = old.map, a = old.aoMap, mi = m && m.image; let out = { map: m || null, alphaMap: a || null, thumb: null };
  try {
    if (mi && mi.width) { const th = document.createElement('canvas'); th.width = th.height = 128; const tg = ctx2d(th, { willReadFrequently: true }); if (tg) { tg.drawImage(mi, 0, 0, 128, 128); out.thumb = th; } }      // (a little copy: emotes read skin colour from it. Kept off the graphics chip, as it's read back below: asked of the chip, the whole page stopped till it had caught up, up to half a second a person as a game loads)
    const same = m && a && a.image && a.image.width && a.channel === m.channel      // (m: a model whose picture didn't decode (out of memory) has none, 2.31.224)
      && a.offset.equals(m.offset) && a.repeat.equals(m.repeat) && a.rotation === m.rotation;
    // (a model with no mask at all (the new-head models, 2026-12-13: colour and surface detail only) packed too: its
    // colour alone, made phone-sized. Left out, each held its full-size decoded picture (a 4096 one is 64MB) all through
    // the level's build, the whole squad ~450MB on an iPhone: the crash the packing was made for)
    const bare = m && !a;
    if (mi && mi.width && (same || bare)) {
      const k = Math.min(1, SKIN_MAX() / Math.max(mi.width, mi.height)), w = Math.round(mi.width * k), h = Math.round(mi.height * k), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = ctx2d(c, { willReadFrequently: true }); if (!g) { c.width = c.height = 1; throw new Error('canvas refused'); }      // (the originals, unpacked: never a blank, see-through body)
      g.drawImage(mi, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data;
      if (!bare) { g.clearRect(0, 0, w, h); g.drawImage(a.image, 0, 0, w, h); const al = g.getImageData(0, 0, w, h).data;
        for (let i = 3; i < px.length; i += 4) px[i] = al[i - 2]; }              // (the mask's green, as three.js reads it)
      else for (let i = 3; i < px.length; i += 4) px[i] = 255;
      c.width = c.height = 1;
      // (and the little copy's numbers, while the page has the graphics' answer anyway: asked for later, as a body's made in the middle of a round (anatomy.js skinTone, emotes.js skinColour), the
      // whole game stood still till the graphics had caught up)
      if (out.thumb) try { out.thumb.__px = out.thumb.getContext('2d').getImageData(0, 0, 128, 128).data; } catch (e) {}
      const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat);
      t.colorSpace = THREE.SRGBColorSpace; t.flipY = m.flipY; t.wrapS = m.wrapS; t.wrapT = m.wrapT; t.channel = m.channel;
      t.offset.copy(m.offset); t.repeat.copy(m.repeat); t.rotation = m.rotation; t.center.copy(m.center);
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
      { const lw = Math.min(256, w), lh = Math.max(1, Math.round(h * lw / w)), L = new Uint8Array(lw * lh);      // (its brightness, small, kept: handmesh.js picks the fingers' skin by it, after the picture's gone to the chip)
        // (each small texel the darkest of the picture's under it: the scans' pictures are cut into small pieces, and a point
        // on a piece's edge or on a dark fleck in it read as bright, and painted a remade finger dark (Noah's little finger))
        for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { let m = 255; for (let yy = Math.floor(y * h / lh), y1 = Math.max(yy + 1, Math.floor((y + 1) * h / lh)); yy < y1; yy++) for (let xx = Math.floor(x * w / lw), x1 = Math.max(xx + 1, Math.floor((x + 1) * w / lw)); xx < x1; xx++) { const o = (yy * w + xx) * 4, l = 0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]; if (l < m) m = l; } L[y * lw + x] = m; }
        t.userData.lum = { w: lw, h: lh, data: L }; }
      t.userData.keep = true; t.userData.solid = !!bare; t.userData.thumb = out.thumb; t.needsUpdate = true;      // (solid: no see-through in it, so it can be squeezed: astc.js)
      t.onUpdate = () => sentUp(t, gltf, w, h); ifLost(t);      // (on the chip: the spare copy goes)
      out = { map: t, alphaMap: null, packed: true, thumb: out.thumb };
      for (const im of bare ? [mi] : [mi, a.image]) try { im.close && im.close(); } catch (e) {}
    }
  } catch (e) { console.warn('skin', e); }
  if (out.map) out.map.userData.thumb = out.thumb;
  return (gltf.__skin = out);
}
// A model's pictures packed the moment it arrives (skinOf: colour and mask in one picture; phoneNormal: the phone-sized
// surface detail), not when its character is first made: every model is downloaded on the menu, and until it was made
// into a character each one held three full-size decoded pictures (~12MB, Ronnie's ~37MB), the whole squad's ~250MB,
// all through the level's build (an iPhone closed the page there, "loading: place", 2.31.211). Packed: ~5MB a model.
// The same pictures, made the same way: only sooner.
function packPictures(gltf) {
  try { let src = null; gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; }); const m = src && src.material;
    if (!m || Array.isArray(m) || !m.map) return;
    skinOf(gltf, m); phoneNormal(gltf, m.normalMap); } catch (e) { console.warn('pack pictures', e); }
}
// everybody's, ahead of any game (each: one more's arrived, for the loading screen's pint). Not till the title's Ronnie and the menus' pictures are here (js/ahead.js),
// and three at a time, so whoever's picked in the lobby meanwhile (fetchModel) comes soon. A game's begun: still three at a time, behind the
// place's own things ('this game', main.js runGame), the people that game wants first (sooner). All at once, as it was, every one of the
// fifteen (50 MB) took a share of a phone's line from the few the first picture needs: 70 s to get into the pub on 4G
export function preloadModels(urls, each) {
  let n = 0; const L = QUEUE = urls.slice(); return new Promise((ok) => { if (!L.length) { ok(); return; }
    // (the next one once this one's file is here (or it's taking an age: one that's stuck never holds up the rest), not whole: a place is being made meanwhile and nobody's unpacked till it is ('the place'). No more than four files waiting like that, for three seconds past it at most: one that's stuck never holds up the rest)
    const get = (u) => new Promise((r) => { LAND.set(u, r); setTimeout(r, 12000); const got = () => { r(); n++; if (each) each(n, urls.length); if (n === urls.length) ok(); }; fetchModel(u).then(got, got); }).then(() => LAND.delete(u));
    const waiting = () => { let k = 0; for (const v of GOT.values()) if (v === 2) k++; return k; };
    for (let i = 0; i < 3; i++) (async () => { await after('the title', 'the pages'); for (;;) { await after('this game'); for (let k = 0; k < 100 && waiting() >= 4; k++) { await after('the place'); await new Promise(r => setTimeout(r, 30)); } if (i === 2) await after('the people'); if (!L.length) return; await get(L.shift()); } })(); });      // (two at a time while a game's people are coming: the first of them are here sooner)
}
export function sooner(urls) { const on = new Set(QUEUE), first = [...new Set(urls)].filter(u => on.has(u)), was = new Set(first); QUEUE.splice(0, QUEUE.length, ...first, ...QUEUE.filter(u => !was.has(u))); }
const legSide = (d) => d.name.includes('Leg') ? (d.name.endsWith('L') ? 1 : -1) : 0;

// Bind pose (T-pose), measured from Tommy's model: metres, faces +Z, his left is +X.
// Other characters scale it by height (h), shoulder width (sw) and girth.
//  a→b: bone segment   r: thickness for skinning   half: box size
//  joint: 'cone' (ball joint with swing limit) or 'hinge' (elbow/knee)
//  twist: max twist (rad)   hinge: [axis, min, max]
// A skeleton measured from a model in any pose (arms down, T-pose, arms forward).
// All values in metres on the model; left side given, right side mirrored.
//  sh/el/ha: shoulder, elbow, fingertip   hipX/hipY/kneeY (kneeX/kneeZ, ankX): legs   neckY/topY/headZ: head
//  chestW/chestD/pelvisW: half sizes   arm/leg: limb thickness (half)   zOff: body depth offset
function boundDefs(b) {
  const z = b.zOff || 0, mir = (p, s) => [s * p[0], p[1], p[2]];
  const gx = b.girth || 1, h = b.h;
  const hipY = b.hipY, kneeY = b.kneeY ?? hipY * 0.55, ankY = 0.04 * h / 1.68;
  // (legs straight down from the hips, unless the bind says where the knee and ankle are: a rigged scan stood with its
  // feet apart has its leg bones along its legs, and the parts must hinge where they do)
  const kneeX = b.kneeX ?? b.hipX, ankX = b.ankX ?? kneeX;
  // (and how far forward the knee is: in the middle of the knee, as the rig's skin was made round it. At the body's depth
  // it was on the front of the knee for most of the squad (up to 4.5cm), so the shin swung round the kneecap: 2.31.281)
  const kneeZ = b.kneeZ ?? z;
  const arm = (side, s) => [
    { name: 'uArm' + side, parent: 'chest', a: mir(b.sh, s), b: mir(b.el, s), r: b.arm * 1.25, t: b.arm, mass: 2.2 * gx, joint: 'cone', cone: 2.4, twist: 1.0 },
    { name: 'lArm' + side, parent: 'uArm' + side, a: mir(b.el, s), b: mir(b.ha, s), r: b.arm, t: b.arm * 0.85, mass: 1.6 * gx, joint: 'hinge', bend: 'fwd', lim: [0, 2.5] },
  ];
  const leg = (side, s) => [
    { name: 'uLeg' + side, parent: 'pelvis', a: [s * b.hipX, hipY, z], b: [s * kneeX, kneeY, kneeZ], r: b.leg * 1.1, t: b.leg, mass: 6 * gx, joint: 'cone', cone: 1.05, twist: 0.5 },
    { name: 'lLeg' + side, parent: 'uLeg' + side, a: [s * kneeX, kneeY, kneeZ], b: [s * ankX, ankY, z + 0.03], r: b.leg * 0.85, t: b.leg * 0.8, mass: 4 * Math.sqrt(gx), joint: 'hinge', bend: 'back', lim: [-0.05, 2.4] },
  ];
  const pelB = hipY + 0.14 * h / 1.68;
  const defs = [
    { name: 'pelvis', a: [0, hipY - 0.04 * h / 1.68, z], b: [0, pelB, z], r: b.pelvisW * 1.05, half: [b.pelvisW, (pelB - hipY + 0.04 * h / 1.68) / 2, b.chestD * 0.95], mass: 10 * gx },
    { name: 'chest', parent: 'pelvis', a: [0, pelB, z], b: [0, b.neckY - 0.02, z], r: b.chestW * 1.15, half: [b.chestW, (b.neckY - 0.02 - pelB) / 2, b.chestD], mass: 14 * gx, joint: 'cone', cone: 0.45, twist: 0.4 },
    { name: 'head', parent: 'chest', a: [0, b.neckY, b.headZ ?? z], b: [0, b.topY, b.headZ ?? z], r: 0.11 * h / 1.68, sphere: 0.12 * h / 1.68, mass: 4.5, joint: 'cone', cone: 0.6, twist: 0.7 },
    ...arm('L', 1), ...arm('R', -1), ...leg('L', 1), ...leg('R', -1),
  ];
  const k = h / 1.68;
  for (const d of defs) d.mass *= k * k * k;
  return defs;
}

export function partDefs(opts = {}) {
  if (opts.bind) return boundDefs({ h: opts.h, girth: opts.girth, ...opts.bind });
  const { h = 1.68, sw = 1, girth = 1, limb = 1 } = opts;
  const k = h / 1.68, gx = girth, sh = sw;
  const arm = (side, s) => [
    { name: 'uArm' + side, parent: 'chest', a: [s(0.21 * sh), 1.35, 0], b: [s(0.21 * sh + 0.29), 1.35, 0], r: 0.065 * limb, t: 0.052 * limb, mass: 2.2 * limb, joint: 'cone', cone: 2.4, twist: 1.0 },
    { name: 'lArm' + side, parent: 'uArm' + side, a: [s(0.21 * sh + 0.29), 1.35, 0], b: [s(0.21 * sh + 0.63), 1.33, 0], r: 0.05 * limb, t: 0.045 * limb, mass: 1.6 * limb, joint: 'hinge', bend: 'fwd', lim: [0, 2.5] },
  ];
  const leg = (side, s) => [
    { name: 'uLeg' + side, parent: 'pelvis', a: [s(0.10 * gx), 0.84, 0], b: [s(0.10 * gx), 0.47, 0], r: 0.085 * limb * Math.sqrt(gx), t: 0.078 * limb * Math.sqrt(gx), mass: 6 * gx, joint: 'cone', cone: 1.4, twist: 0.6 },
    { name: 'lLeg' + side, parent: 'uLeg' + side, a: [s(0.10 * gx), 0.47, 0], b: [s(0.10 * gx), 0.04, 0.03], r: 0.065 * limb, t: 0.065 * limb, mass: 4 * Math.sqrt(gx), joint: 'hinge', bend: 'back', lim: [-0.05, 2.4] },
  ];
  const defs = [
    { name: 'pelvis', a: [0, 0.80, 0], b: [0, 0.98, 0], r: 0.17 * gx, half: [0.16 * gx, 0.1, 0.11 * gx], mass: 10 * gx },
    { name: 'chest', parent: 'pelvis', a: [0, 0.98, 0], b: [0, 1.38, 0], r: 0.2 * Math.max(gx, sh * 0.95), half: [0.17 * Math.max(gx, sh), 0.19, 0.11 * gx], mass: 14 * gx * sh, joint: 'cone', cone: 0.45, twist: 0.4 },
    { name: 'head', parent: 'chest', a: [0, 1.40, 0.02], b: [0, 1.66, 0.02], r: 0.11, sphere: 0.12, mass: 4.5, joint: 'cone', cone: 0.6, twist: 0.7 },
    ...arm('L', (x) => x), ...arm('R', (x) => -x), ...leg('L', (x) => x), ...leg('R', (x) => -x),
  ];
  // scale everything by height (keeps Tommy exactly as measured when h = 1.68)
  for (const d of defs) {
    d.a = d.a.map(v => v * k); d.b = d.b.map(v => v * k);
    d.r *= k; if (d.t) d.t *= k; if (d.half) d.half = d.half.map(v => v * k); if (d.sphere) d.sphere *= k;
    d.mass *= k * k * k;
  }
  return defs;
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _gv = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gq2 = new THREE.Quaternion();
const _cv = new CANNON.Vec3(), _cv2 = new CANNON.Vec3(), _sq = new THREE.Quaternion();
const Y_AXIS = new THREE.Vector3(0, 1, 0);

// PUT TOGETHER BEHIND SOMETHING: while a game has the screen covered (Search & Destroy's PICKING TEAMS and its shop: snd.js bodyRest), the bodies
// being made rest a frame between the pieces of it, one body's piece at a time: half a second and more each in one go. rest(shown, rag) -> a promise, or
// null: now, all in one go, as everywhere else (shown: it's on the screen already, all but its skin's tone). Never your own arms (they outlast the
// game). A body with turns of its own (rag.turns: the lobby's people, js/lobby3d.js, breath.js turns) takes those. Somebody gone in the meantime (they left, or the game did) is never finished: nothing of them turns up in whatever comes next
export const BEHIND = { rest: null };
const NEVER = () => new Promise(() => {}), behind = (rag, shown = false) => { if (rag.gone && !rag.fp) return NEVER(); const p = rag.turns ? rag.turns() : BEHIND.rest && !rag.fp ? BEHIND.rest(shown, rag) : null; return p && p.then(() => (rag.gone ? new Promise(() => {}) : null)); };

// a body's belly swell, point by point (addBellyMorph: what's what)
function swellOf({ pos, si, sw, torso, coarse, S }) {
  const n = pos.count, d = new Float32Array(n * 3), P = pos.array, { kH, y0, y1, W } = S; if (!P || P.length < n * 3) return d;      // (a body that's been let go of)
  const share = torsoShare(si, sw, torso, coarse), lo = y0 - 0.12 * kH, hi = y1 - 0.05 * kH;
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1];
    if (y < lo || y > hi || Math.abs(x) > W * 2.2) continue;                              // (not the arms hanging by the sides)
    swellAt(S, x, y, P[i * 3 + 2], share(i));
    d[i * 3] = SW[0]; d[i * 3 + 1] = SW[1]; d[i * 3 + 2] = SW[2];                          // (wider at the waist and hips, a round belly out the front, and a bit deeper behind: js/armpath.js swellAt)
  }
  return d;
}
// how much of a point of the skin is the torso's own, 0 to 1
function torsoShare(si, sw, torso, coarse) { if (!si || !sw) return () => 1; const I = si.array, Q = sw.array, is = new Uint8Array(Math.max(256, coarse ? coarse.length : 0)); for (let b = 0; b < is.length; b++) is[b] = torso.has(coarse ? coarse[b] : b) ? 1 : 0;
  if (sw.normalized || si.isInterleavedBufferAttribute || sw.isInterleavedBufferAttribute) return (i) => { let t = 0; for (let j = 0; j < 4; j++) if (is[si.getComponent(i, j)]) t += sw.getComponent(i, j); return t; };
  return (i) => { const j = i * 4; return is[I[j]] * Q[j] + is[I[j + 1]] * Q[j + 1] + is[I[j + 2]] * Q[j + 2] + is[I[j + 3]] * Q[j + 3]; }; }
// (made out here, not in addBellyMorph: a maker made in there would keep hold of the whole body, and the lobby's stage with it (tests/lobbyheld))
const swellList = (o) => remade(new THREE.BufferAttribute(swellOf(o), 3), () => swellOf(o));
export class Ragdoll {
  constructor(scene, physics, bodyOpts = {}) {
    this.scene = scene;
    this.physics = physics;
    this.world = physics.world;
    this.defs = partDefs(bodyOpts);
    { const rm = (() => { try { return sessionStorage.getItem('rs_remake'); } catch (e) { return null; } })();      // (sessionStorage rs_remake: '0' every scan's own fingers, '1' every hand's remade)
      this.remakeFingers = rm === '0' ? null : rm === '1' ? true : bodyOpts.remakeFingers || null; }      // (a scan whose fingers came out as splinters: made again round, js/handmesh.js rebuildFingers)
    this.bindOpts = bodyOpts.bind || null;      // (a rigged body's joints: rig.js bindRig puts the elbow and wrist where the bind says)
    this.height = bodyOpts.h || 1.68;
    // (a scan made at any size and stood with its arms up, e.g. Tommy's: fit scales it to h, softShoulders blends the
    // shoulders over a wide band so they stretch when the arm comes down, smooth = passes of seam smoothing: smoothWeights)
    this.fitModel = !!bodyOpts.fit; this.softShoulders = !!bodyOpts.softShoulders; this.smooth = bodyOpts.smooth || 0;
    this.parts = {};
    this.list = [];
    this.mode = 'anim';         // 'anim' | 'ragdoll' | 'blend'
    this.strength = 0;          // ragdoll mode only: 0 = limp, >0 = weak flailing muscles (when held)
    this.root = new THREE.Vector3();      // feet position (anim mode)
    this.bob = 0;               // extra hip height (walk bob)
    this.shiftZ = 0;            // the hips moved forward (+) / back (-) along the way they face (sitting back in a chair)
    this.swayX = 0;             // the hips moved to their left (+) / right (-): the weight over one foot (gait.js)
    this.frameNo = 0;           // (counts the frames this body's been placed: gait.js moves on once a frame)
    this.constrain = null;      // (root) => keeps the root out of walls / furniture
    this._fk = this.defs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));
    this._from = this.defs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));
    this.yaw = 0;
    this.moveVel = new THREE.Vector3();   // desired walking velocity (world)
    this.standHeight = 0.9 * this.height / 1.68;
    this.joints = [];
    this.pose = {};             // part name -> target local quaternion (THREE)
    this.yawQ = new THREE.Quaternion();
    this.group = new THREE.Group();
    scene.add(this.group);
    this.ready = false;
    for (const d of this.defs) {
      d.a = new THREE.Vector3(...d.a); d.b = new THREE.Vector3(...d.b);
      d.center = d.a.clone().add(d.b).multiplyScalar(0.5);
      d.dir = d.b.clone().sub(d.a).normalize();
      this.pose[d.name] = new THREE.Quaternion();
    }
    const cy = (n) => this.defs.find(d => d.name === n).center;
    this.standHeight = cy('pelvis').y + 0.01;
    this.chestUp = cy('chest').y - cy('pelvis').y;
    this.headUp = cy('head').y - cy('chest').y;
    this.buildBodies();
    this._ctrl = () => { if (!(this.fall && this.fall.on)) this.control(); };
    this.world.addEventListener('preStep', this._ctrl);
    // (going down (js/falls.js), its muscles pull after a step: the next one squares it with the joints before anything moves. preStep's after the joints'
    // been worked out and straight before the bodies move: the elbows and knees came 15 degrees and more off their hinges)
    this._post = () => { if (this.fall && this.fall.on && this.mode === 'ragdoll' && !this.resting) { fallStep(this); this.control(); } };
    this.world.addEventListener('postStep', this._post);
  }

  buildBodies() {
    const cg = characterGroup();
    for (const d of this.defs) {
      const body = new CANNON.Body({
        mass: d.mass,
        // a character's own parts pass through each other, except the two legs, which
        // collide so they can't cross through each other when the body falls
        collisionFilterGroup: cg.group | (legSide(d) === 1 ? GROUP.LLEG : legSide(d) === -1 ? GROUP.RLEG : 0),
        collisionFilterMask: cg.mask | (legSide(d) === 1 ? GROUP.RLEG : legSide(d) === -1 ? GROUP.LLEG : 0),
        linearDamping: 0.08, angularDamping: 0.45,
      });
      if (d.sphere) body.addShape(new CANNON.Sphere(d.sphere));
      else if (d.t) {          // limb: a box along the bone, whatever direction it points in the bind pose
        const len = d.a.distanceTo(d.b);
        d.half = [d.t, len / 2, d.t];
        _q.setFromUnitVectors(Y_AXIS, d.dir);
        body.addShape(new CANNON.Box(new CANNON.Vec3(d.t, len / 2, d.t)), new CANNON.Vec3(0, 0, 0), new CANNON.Quaternion(_q.x, _q.y, _q.z, _q.w));
      } else body.addShape(new CANNON.Box(new CANNON.Vec3(...d.half)));
      body.position.set(d.center.x, d.center.y, d.center.z);
      body.part = d.name;
      body.ragdoll = this;
      body.type = CANNON.Body.KINEMATIC;
      this.world.addBody(body);
      const p = { def: d, body, name: d.name, radius: d.sphere || Math.max(...d.half) };
      this.parts[d.name] = p; this.list.push(p);
    }
    for (const d of this.defs) {
      if (!d.parent) continue;
      const parent = this.parts[d.parent].def, A = this.parts[d.parent].body, B = this.parts[d.name].body;
      const pivotA = new CANNON.Vec3(d.a.x - parent.center.x, d.a.y - parent.center.y, d.a.z - parent.center.z);
      const pivotB = new CANNON.Vec3(d.a.x - d.center.x, d.a.y - d.center.y, d.a.z - d.center.z);
      let c, axis;
      if (d.joint === 'hinge') {
        // elbows and knees: a hinge, plus angle limits enforced in limits().
        // The axis is sideways to the bone, so a positive angle bends the elbow
        // forward and the knee backward, whatever pose the model was made in.
        axis = new THREE.Vector3().crossVectors(d.dir, _v.set(0, 0, 1));
        if (axis.lengthSq() < 1e-4) axis.set(d.dir.y > 0 ? -1 : 1, 0, 0);
        axis.normalize();
        if (d.bend === 'back') axis.negate();
        d.hinge = [axis.toArray(), d.lim[0], d.lim[1]];
        const ca = new CANNON.Vec3(axis.x, axis.y, axis.z);
        c = new CANNON.HingeConstraint(A, B, { pivotA, pivotB, axisA: ca, axisB: ca.clone(), collideConnected: false });
      } else {
        // ball joints: cannon's cone limit for swing; twist is limited in limits()
        // (cannon's own twist limit also blocks swing, so it's left wide open)
        axis = d.dir.clone();
        const ca = new CANNON.Vec3(axis.x, axis.y, axis.z);
        c = new CANNON.ConeTwistConstraint(A, B, { pivotA, pivotB, axisA: ca, axisB: ca.clone(), angle: d.cone, twistAngle: Math.PI, collideConnected: false });
      }
      // (its end stop, for a body going down (limits): one equation among the joint's own, asleep unless the joint's near an end)
      const stop = c.motorEquation || new CANNON.RotationalMotorEquation(A, B, 1e6); stop.enabled = false; if (!c.motorEquation) c.equations.push(stop);
      for (const eq of c.equations) { eq.setSpookParams(5e7, 3, this.physics.STEP); }   // stiff joints: no stretching
      this.world.addConstraint(c);
      this.joints.push({ c, A, B, stop, def: d, axis, hinge: d.joint === 'hinge' ? d.hinge : null, twist: d.twist || 0 });
    }
    this.jointsOn = true; this.syncJoints();
  }
  // The joints only matter while the body is a ragdoll (physics moving it). While it's being animated every part is
  // placed by the animation, so the joints are taken out of the physics world: solving them was most of the physics
  // cost (every character's ten-odd joints, sixteen passes, every step, for nothing)
  syncJoints() {
    const want = this.mode === 'ragdoll' && !this.resting; if (want === this.jointsOn) return; this.jointsOn = want;
    for (const j of this.joints) { if (want) this.world.addConstraint(j.c); else this.world.removeConstraint(j.c); }
  }

  // Remove this ragdoll from the physics world (used when a squad member leaves).
  dispose() {
    this.gone = true;
    for (const j of this.joints) this.world.removeConstraint(j.c);
    for (const p of this.list) this.world.removeBody(p.body);
    this.world.removeEventListener('preStep', this._ctrl); this.world.removeEventListener('postStep', this._post);
    this.scene.remove(this.group); forgetBody(this);
  }

  // Joint limits (hinge range, twist) + joint friction. Runs every substep, muscles or not.
  limits() {
    const limp = true, down = !!(this.fall && this.fall.on), was = this.stopsOn; this.stopsOn = down; if (was && !down) for (const j of this.joints) j.stop.enabled = false;
    const push = this.lay ? 1 - this.lay.calm : 1;      // (push: a dead body quietening down (restWhenStill): the limits let go, as an arm folded past one was flung to and fro by it for good)
    for (const j of this.joints) {
      const qa = j.A.quaternion, qb = j.B.quaternion;
      _q.set(qa.x, qa.y, qa.z, qa.w).invert();
      _q2.set(qb.x, qb.y, qb.z, qb.w);
      _q.multiply(_q2);                                  // child relative to parent (identity at bind)
      if (_q.w < 0) { _q.x = -_q.x; _q.y = -_q.y; _q.z = -_q.z; _q.w = -_q.w; }
      const ax = j.axis;
      let ang = 2 * Math.atan2(_q.x * ax.x + _q.y * ax.y + _q.z * ax.z, _q.w);   // rotation about the joint axis
      let lo, hi;
      // (an elbow or a knee flung so far past one end that it's nearer the other the long way round is brought back the way it went: it was
      // pushed on round, and lay there bent the wrong way)
      if (j.hinge) { lo = j.hinge[1]; hi = j.hinge[2]; if (ang < (lo + hi) / 2 - Math.PI) ang += 2 * Math.PI; else if (ang > (lo + hi) / 2 + Math.PI) ang -= 2 * Math.PI; } else { lo = -j.twist; hi = j.twist; }
      // joint axis in world space (on the child: a twist leaves the bone axis where it is)
      _v.copy(ax).applyQuaternion(_q2.set(qb.x, qb.y, qb.z, qb.w));
      const wa = j.A.angularVelocity, wb = j.B.angularVelocity;
      const rel = (wb.x - wa.x) * _v.x + (wb.y - wa.y) * _v.y + (wb.z - wa.z) * _v.z;
      let fix = 0;
      const by = (hi - ang) * 30, from = (lo - ang) * 30;
      // (going down (js/falls.js): the end stop's part of the joint, so it holds whatever they land on: never closing on an end faster than it can stop
      // there, and brought back from past it. A push given here is only as good as what the floor does next: a knee went 12 to 28 degrees the wrong
      // way as somebody landed. A twist can't be told once a limb's swung nearly right round, so it's let be there)
      if (down) { const s = j.stop, sure = j.hinge ? 1 : Math.min(1, 4 * (_q.w * _q.w + (_q.x * ax.x + _q.y * ax.y + _q.z * ax.z) ** 2)), top = ang > hi - 0.3 || rel > by, end = !top && (ang < lo + 0.3 || rel < from);
        s.enabled = (top || end) && sure > 0.3; if (s.enabled) { s.axisA.set(_v.x, _v.y, _v.z); s.axisB.copy(s.axisA); s.targetVelocity = -(top ? by : from) * 0.6; s.maxForce = top ? 1e6 : 0; s.minForce = top ? 0 : -1e6; } }
      else if (ang > hi) fix = Math.min(0, by - rel);
      else if (ang < lo) fix = Math.max(0, from - rel);
      fix *= push; if (fix) {
        const ia = 1 / j.A.mass, ib = 1 / j.B.mass, sum = ia + ib;
        wb.x += _v.x * fix * ib / sum; wb.y += _v.y * fix * ib / sum; wb.z += _v.z * fix * ib / sum;
        wa.x -= _v.x * fix * ia / sum; wa.y -= _v.y * fix * ia / sum; wa.z -= _v.z * fix * ia / sum;
      }
      if (limp) {   // joint friction: neighbouring parts resist spinning against each other
        const f = 0.07, ia = 1 / j.A.mass, ib = 1 / j.B.mass, sum = ia + ib;
        const dx = (wb.x - wa.x) * f, dy = (wb.y - wa.y) * f, dz = (wb.z - wa.z) * f;
        wb.x -= dx * ib / sum; wb.y -= dy * ib / sum; wb.z -= dz * ib / sum;
        wa.x += dx * ia / sum; wa.y += dy * ia / sum; wa.z += dz * ia / sum;
      }
    }
  }

  // Use a pre-built skinned geometry (procedural characters): skinIndex already set.
  setMesh(geo, mat) {
    this.bones = this.defs.map(d => { const b = new THREE.Bone(); b.position.copy(d.center); this.group.add(b); return b; });
    this.mesh = new THREE.SkinnedMesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    this.group.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.bones), this.mesh.matrixWorld);
    this.ready = true;
    this.sync();
  }

  async loadModel(url) {
    const gltf = await fetchModel(url); let handsPre = await gltf.__hands;      // (the finished hands, if made beforehand)
    let gap = behind(this); if (gap) await gap;
    let hands2Pre = hands2On(url) ? await (gltf.__hands2 || (gltf.__hands2 = fetchHands2(url))) : null;      // (and the hands made again as one skin, if switched on: js/hands2.js)
    let src = null;
    gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; });
    // (the files' lists go once the finished shape's made from them (below). It isn't there after all: the files again, never hands made another way)
    { const R = rigOf(src), at = (R && SHAPED.get(R)) || 0; if (hands2Pre && hands2Pre.spent && at < 2) hands2Pre = await (gltf.__hands2 = fetchHands2(url)); if (handsPre && handsPre.spent && !at) handsPre = await (gltf.__hands = fetchHands(url)); }
    src.updateWorldMatrix(true, false);
    const quantN = src.geometry.attributes.normal && !(src.geometry.attributes.normal.array instanceof Float32Array);      // (squashed into a few bits: too rough to light)
    const geo = toFloat(src.geometry.clone());
    if (quantN) { const { mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js'); const keep = geo.attributes.uv; geo.deleteAttribute('normal');
      // smooth normals across the texture seams (welded by position for the sums, then copied back to every vertex)
      const welded = mergeVertices(geo.clone().deleteAttribute('uv'), 1e-5); welded.computeVertexNormals();
      const map = new Map(), wp = welded.attributes.position, wn = welded.attributes.normal, key = (x, y, z) => Math.round(x * 1e5) + ',' + Math.round(y * 1e5) + ',' + Math.round(z * 1e5);
      for (let i = 0; i < wp.count; i++) map.set(key(wp.getX(i), wp.getY(i), wp.getZ(i)), i);
      const gp = geo.attributes.position, N = new Float32Array(gp.count * 3);
      for (let i = 0; i < gp.count; i++) { const j = map.get(key(gp.getX(i), gp.getY(i), gp.getZ(i))); if (j != null) { N[i * 3] = wn.getX(j); N[i * 3 + 1] = wn.getY(j); N[i * 3 + 2] = wn.getZ(j); } else N[i * 3 + 1] = 1; }
      geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (keep) geo.setAttribute('uv', keep); }
    geo.applyMatrix4(src.matrixWorld);
    // a model made at any size (Tommy's scan is 1 unit tall): stood on the floor, centred on the torso, scaled to his height
    // by the top of the HEAD (his hands are up above it in the scan)
    if (this.fitModel) { geo.computeBoundingBox(); const b0 = geo.boundingBox, pa = geo.attributes.position, mx0 = (b0.min.x + b0.max.x) / 2;
      let top = -Infinity; const bw = b0.max.y - b0.min.y; for (let i = 0; i < pa.count; i++) if (Math.abs(pa.getX(i) - mx0) < 0.07 * bw) top = Math.max(top, pa.getY(i));
      const hh = top > b0.min.y ? top - b0.min.y : bw, k0 = this.height / hh;
      let cx = 0, cn = 0, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < pa.count; i++) { const y = (pa.getY(i) - b0.min.y) / hh, x = pa.getX(i) - mx0;
        if (y > 0.5 && y < 0.72 && Math.abs(x) < 0.16 * hh) { cx += pa.getX(i); cn++; }
        if (y > 0.7 && y < 0.79 && Math.abs(x) < 0.08 * hh) { z0 = Math.min(z0, pa.getZ(i)); z1 = Math.max(z1, pa.getZ(i)); } }
      cx = cn ? cx / cn : mx0; const cz = z1 > z0 ? (z0 + z1) / 2 : (b0.min.z + b0.max.z) / 2;
      geo.translate(-cx, -b0.min.y, -cz); geo.scale(k0, k0, k0); }
    if (this.turns) await behind(this); const old = src.material;
    // a little self-lighting from his own texture softens the low-poly facets under harsh lights
    const skin = skinOf(gltf, old);
    const mat = new THREE.MeshLambertMaterial({ map: skin.map, normalMap: phoneNormal(gltf, old.normalMap), color: 0xe6e6e6, emissive: 0x3a3a3a, emissiveMap: skin.map, side: old.side || THREE.FrontSide });   // (double-sided if the model says so)
    if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
    // the eye openings are cut out with a smooth mask (stored in the model's occlusion slot; packed into the picture's alpha)
    if (old.aoMap) { mat.alphaMap = skin.alphaMap; mat.alphaTest = 0.5; mat.side = THREE.DoubleSide; }   // double-sided: steep views into a socket never see through his head
    mat.map && (mat.map.anisotropy = 4);
    if (this.softShoulders) mat.side = THREE.DoubleSide;      // (an arms-up scan's shoulder folds over as the arm comes down: its inside shows, not a hole)
    // emote paint: dye the hair (dark texels on the top of the head), turn the skin orange, put a navy coat on (clothes
    // between the knees and the neck), all from the model's own texture. Heights are bind-pose fractions of the model.
    geo.computeBoundingBox(); const bb = geo.boundingBox, hgt = bb.max.y - bb.min.y;
    const paint = this.paint = { uToneGain: { value: new THREE.Vector3(1, 1, 1) }, uToneGainL: { value: new THREE.Vector3(1, 1, 1) }, uToneGainP: { value: new THREE.Vector3(1, 1, 1) }, uGrey: { value: 0 }, uOrange: { value: 0 }, uHair: { value: 0 }, uHairCol: { value: new THREE.Color(0x39ff14) }, uCoat: { value: 0 }, uCoatCol: { value: new THREE.Color(0x14213d) },
      uHairY: { value: bb.max.y - hgt * 0.065 }, uCoatY: { value: new THREE.Vector2(bb.min.y + hgt * 0.3, bb.min.y + hgt * 0.84) }, uCoatTop: { value: new THREE.Vector4(0, 0, 0, 1e3) } };      // (uCoatTop: a second colour from this height up, w)
    this.paintBB = { min: bb.min.y, h: hgt };
    // (eyeballs baked into the model, e.g. Tommy's (tools/tommy_eyes.py): their picture is the corner of his texture below
    // eyeV and left of eyeU, and the skin paint and ULTRA's cloth detail (quality.js) leave it alone)
    const eye = old.userData || {}; if (eye.eyeV > 0 && eye.eyeU > 0) mat.defines = { RS_EYEV: eye.eyeV.toFixed(5), RS_EYEU: eye.eyeU.toFixed(5) };
    if (mat.normalMap) mat.defines = { ...mat.defines, RS_RG: '' };      // (it may be held as two numbers, not three: js/astc.js)
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, paint);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBindY; attribute float aTone; varying float vTone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindY = position.y; vTone = aTone;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBindY; varying float vTone; uniform vec3 uToneGain, uToneGainL, uToneGainP; float rsToneK = 0.0; vec3 rsToneG = vec3(1.0); uniform float uOrange, uHair, uHairY, uCoat, uGrey; uniform vec3 uHairCol, uCoatCol; uniform vec2 uCoatY; uniform vec4 uCoatTop;')
        .replace('#include <map_fragment>', `#include <map_fragment>
        // (one skin head to toe: the arms' skin brought to the face's, js/anatomy.js skinTone; skin-coloured texels only)
        // (the legs' skin too: their weight is negative)
        if (abs(vTone) > 0.002) { vec3 c0 = diffuseColor.rgb; float l0 = dot(c0, vec3(0.299, 0.587, 0.114)); rsToneG = vTone > 0.0 ? uToneGain * mix(vec3(1.0), uToneGainP, clamp(vTone - 1.0, 0.0, 1.0)) : uToneGainL;
          rsToneK = min(abs(vTone), 1.0) * smoothstep(0.015, 0.05, c0.r - c0.b) * step(c0.g, c0.r) * smoothstep(0.015, 0.04, l0);
          diffuseColor.rgb *= mix(vec3(1.0), rsToneG, rsToneK); }
        #ifdef RS_EYEV
        if (uOrange + uHair + uCoat > 0.0 && (vMapUv.y < RS_EYEV || vMapUv.x > RS_EYEU)) {
        #else
        if (uOrange + uHair + uCoat > 0.0) {
        #endif
        vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.299, 0.587, 0.114));
          float skin = smoothstep(0.03, 0.1, c.r - c.b) * step(c.g, c.r) * smoothstep(0.12, 0.25, lum);
          float hair = uHair * smoothstep(uHairY - 0.015, uHairY + 0.015, vBindY) * (1.0 - smoothstep(0.1, 0.22, lum));
          float coat = uCoat * (1.0 - skin) * smoothstep(uCoatY.x - 0.02, uCoatY.x + 0.02, vBindY) * (1.0 - smoothstep(uCoatY.y - 0.02, uCoatY.y + 0.02, vBindY));
          c = mix(c, vec3(1.0, 0.17, 0.01) * (0.45 + lum * 1.1), uOrange * mix(0.8, 1.0, skin));
          c = mix(c, uHairCol * (0.75 + lum * 2.0), hair);
          c = mix(c, mix(uCoatCol, uCoatTop.rgb, step(uCoatTop.w, vBindY)) * (0.7 + lum * 0.8), coat);
          diffuseColor.rgb = c; }
        // (just hit by another player in a room: a grey blink while they can't be hit again. mpsync.js guardFlash)
        if (uGrey > 0.0) { float gl = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42 + gl * 0.5), uGrey); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance *= mix(vec3(1.0), rsToneG, rsToneK);\n        totalEmissiveRadiance = mix(totalEmissiveRadiance, diffuseColor.rgb * 0.3, clamp(uOrange + uHair + uCoat, 0.0, 1.0));\n        totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0.32), uGrey * 0.7);');
    };

    charMat(mat);      // (ULTRA's skin and cloth detail: quality.js)
    // a model with its own skeleton (tools/rig: smooth weights, twist bones): no cutting into pieces, its bones ride on
    // the parts (rig.js). (A piece at a time: measured on a stand-in that reads as this body, and put on in one go at the end, so
    // nothing ever finds this one half done)
    const rig = rigOf(src); if (rig) { gap = behind(this); if (gap) { await gap; const T = Object.create(this); for (const _ of bindRigSteps(T, rig, geo)) { gap = behind(this); if (gap) await gap; } Object.assign(this, T); useClips(this); if (this.turns) await behind(this); } else bindRig(this, rig, geo); this.rigged = true; this.armsToned = !!rig.tone; this.allToned = !!rig.own; if (rig.own) foodHolds(this.modelKey);      /* (a new body's holds are all in its own file, the bomb's too: nobody else's are fetched for it) */      /* (tools/rig/armtone.py) */ let geoH = geo; if (rig.hands) rebindDigits(this, rig, geo, { L: rig.hands.L.made, R: rig.hands.R.made }, geo.attributes.position.count), geoH = keptBody(rig, geo), SHAPED.set(rig, SHAPED.get(rig) || 1), oneSet(src.geometry, geoH);      /* (a new body's hands are made already, finer than these: js/bodies.js) */ else if (!HANDMESH_OFF()) try { const two = hands2On(url) && hands2(this, rig, geo, hands2Pre, { rebuild: this.remakeFingers, url, map: mat.map }); geoH = two || handMesh(this, rig, geo, { rebuild: this.remakeFingers, pre: handsPre && !handsPre.spent ? handsPre : null, url, map: mat.map }); if (geoH !== geo) { SHAPED.set(rig, two ? 2 : SHAPED.get(rig) || 1); if (two) spendHands(hands2Pre); spendHands(handsPre); oneSet(src.geometry, geoH); } } catch (e) { console.warn('handmesh', e); } if (geoH.attributes.color) mat.vertexColors = true;      /* (hands made again: the new skin's own colours, js/hands2.js) */ for (const _ of ownShoulders(this, geoH)) { gap = behind(this); if (gap) await gap; } this.finishModel(geoH, mat, false); if (rig.layers) try { addLayers(this, gltf, src, mat, rig, toFloat); this.states = new TommyStates(this); } catch (e) { console.warn('layers', e); } gap = behind(this, true); if (gap) await gap; { const T = skinTone(this); if (T) { paint.uToneGain.value.fromArray(T.gain); if (T.gainL) paint.uToneGainL.value.fromArray(T.gainL); if (T.gainP) paint.uToneGainP.value.fromArray(T.gainP); } } return; }

    // ---- automatic skinning: weight each vertex by closeness to each bone segment ----
    const pos = geo.attributes.position, n = pos.count;
    const skinIndex = new Uint16Array(n * 4), skinWeight = new Float32Array(n * 4);
    const ds = new Float32Array(this.defs.length);
    const parentIdx = this.defs.map(d => d.parent ? this.defs.findIndex(e => e.name === d.parent) : -1);
    const adjacent = (i, j) => parentIdx[i] === j || parentIdx[j] === i;
    const headIdx = this.defs.findIndex(d => d.name === 'head'), chestIdx = this.defs.findIndex(d => d.name === 'chest');
    const kH = this.height / 1.68, neckY = this.defs[headIdx].a.y;
    const shoulderX = Math.abs(this.defs.find(d => d.name === 'uArmL').a.x);
    const armSh = this.defs.map(d => d.name.startsWith('uArm') || d.name.startsWith('lArm') ? this.defs.find(e => e.name === 'uArm' + d.name.slice(-1)).a : null);
    const sideOf = this.defs.map(d => d.name.includes('Leg') ? (d.name.endsWith('L') ? 1 : -1) : 0);
    const pelvisIdx = this.defs.findIndex(d => d.name === 'pelvis'), hipJointY = this.defs.find(d => d.name === 'uLegL').a.y;
    const nrm = geo.attributes.normal, _n = new THREE.Vector3(), _c = new THREE.Vector3();
    const slotK = new Int32Array(this.defs.length + 2), slotW = new Float64Array(this.defs.length + 2);      // (one vertex's bones and weights)
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(pos, i);
      if (nrm) _n.fromBufferAttribute(nrm, i);
      let best = 0;
      for (let k = 0; k < this.defs.length; k++) {
        const d = this.defs[k];
        ds[k] = segDist(_v, d.a, d.b) - d.r;
        // skin belongs to a bone only if it faces away from it: stops the side of
        // the torso being glued to an arm hanging against it (and vice versa)
        // (only where arms meet the torso — elsewhere inside-facing folds would be mis-assigned)
        const nearSide = Math.abs(_v.x) < shoulderX + 0.06 * kH && _v.y > hipJointY - 0.1 * kH;
        if (nrm && nearSide && (d.name === 'chest' || d.name === 'pelvis' || d.name.includes('Arm'))) {
          closestOnSeg(_v, d.a, d.b, _c); _c.subVectors(_v, _c);
          const l = _c.length();
          if (l > 0.01 && _n.dot(_c) / l < -0.3) ds[k] += 0.25;
        }
        // the pelvis only owns skin above the tops of the thighs (shorts follow the legs)
        if (k === pelvisIdx && _v.y < hipJointY - 0.03 * kH && Math.abs(_v.x) > 0.03 * kH) ds[k] += 0.3;
        // arms don't own collars / hoods: nothing inboard of the shoulder joint, at or above it
        if (armSh[k] && _v.y > armSh[k].y - 0.08 * kH && Math.abs(_v.x) < Math.abs(armSh[k].x) - 0.035 * kH) ds[k] += 1;
        // thighs never own the torso (belly, shirt hem) above the hips
        if (sideOf[k] && this.defs[k].name.startsWith('uLeg') && _v.y > hipJointY + 0.05 * kH) ds[k] += 1;
        // legs never own skin from the other side of the body (legs pressed together)
        if (sideOf[k] && sideOf[k] * _v.x < -0.005) ds[k] += 1;
        if (ds[k] < ds[best]) best = k;
      }
      // blend smoothly with the bones joined to the nearest one
      // (worked in two small reused buffers, not new arrays for every vertex: a model has tens of thousands of vertices
      // and every squad member is skinned while the level loads, so the throwaway arrays were a lot of
      // garbage while the level loads. Same weights, same order, to the last bit as the arrays gave)
      const sigma = 0.025;
      let total = 0, ns = 1; slotK[0] = best; slotW[0] = 1;
      for (let k = 0; k < this.defs.length; k++) {
        if (k === best || !adjacent(k, best)) continue;
        let w = Math.exp(-(ds[k] - ds[best]) / sigma);
        // only blend near the joint the two bones share (arms hanging against the
        // torso must not be glued to the chest along their whole length)
        const joint = parentIdx[k] === best ? this.defs[k].a : this.defs[best].a;
        // (a scan made with its arms UP: the shoulder skin stretches a long way when the arm comes down, so arm and chest blend
        // over a much wider, softer band there; the top of the shoulder, in from the joint, stays with the chest)
        const shJ = this.softShoulders && ((this.defs[k].name.startsWith('uArm') && this.defs[best].name === 'chest') || (this.defs[best].name.startsWith('uArm') && this.defs[k].name === 'chest'));
        if (shJ) w = Math.exp(-(ds[k] - ds[best]) / 0.09);
        if (shJ && this.defs[k].name.startsWith('uArm') && _v.y > this.defs[k].a.y - 0.01 * kH && Math.abs(_v.x) < Math.abs(this.defs[k].a.x) + 0.02 * kH) w *= 0.15;
        w *= Math.max(0, 1 - _v.distanceTo(joint) / ((shJ ? 0.2 : 0.09) * kH));
        if (w > 0.02) { slotK[ns] = k; slotW[ns] = w; ns++; }
      }
      // (arms-up scan, over the top of the shoulder: the arm turns a long way down, and skin half on the chest and half on the
      // arm ends up halfway between, standing out as a fin. So up there it goes over from chest to arm across a short band
      // just inside the shoulder joint, by how far out it is: the shoulder folds over like a real one)
      if (this.softShoulders && (this.defs[best].name.startsWith('uArm') || best === chestIdx)) {
        const side = _v.x >= 0 ? 'L' : 'R', ka = this.defs.findIndex(d => d.name === 'uArm' + side), sj = this.defs[ka].a, ax = Math.abs(_v.x), sx = Math.abs(sj.x);
        if (_v.y > sj.y - 0.02 * kH && ax > sx - 0.07 * kH && ax < sx + 0.12 * kH && _v.y < neckY + 0.06 * kH) {
          const wa = THREE.MathUtils.smoothstep(ax, sx - 0.02 * kH, sx + 0.035 * kH);
          ns = 0; if (wa > 0.01) { slotK[ns] = ka; slotW[ns] = wa; ns++; } if (wa < 0.99) { slotK[ns] = chestIdx; slotW[ns] = 1 - wa; ns++; }
        }
      }
      // the head is rigid: everything above the jaw follows the head bone 100%
      // (so the face moves exactly with the eyes, which are attached to that bone);
      // only a short band across the neck blends between chest and head
      // (decided by position, not by nearest bone: the chest's thick capsule used to
      // claim the chin and mouth, splitting the face in two when the head turned)
      const headA = this.defs[headIdx].a, rh = Math.hypot(_v.x - headA.x, _v.z - headA.z);
      const inHead = rh < 0.14 * kH && !this.defs[best].name.includes('Arm');
      if (best === headIdx || best === chestIdx || inHead) {
        const y = _v.y, lo = neckY - 0.045 * kH, hi = neckY + 0.025 * kH;
        if ((best === headIdx || inHead) && y >= hi) { ns = 1; slotK[0] = headIdx; slotW[0] = 1; }
        else if (y > lo && y < hi && Math.abs(_v.x) < 0.12 * kH) { const t = (y - lo) / (hi - lo); ns = 2; slotK[0] = headIdx; slotW[0] = t; slotK[1] = chestIdx; slotW[1] = 1 - t; }
        else if (best === chestIdx) { let m = 0; for (let j = 0; j < ns; j++) if (slotK[j] !== headIdx) { slotK[m] = slotK[j]; slotW[m] = slotW[j]; m++; } ns = m; }
      }
      // heaviest first (a stable sort, as Array.sort is: equal weights keep their order), the top four kept
      for (let j = 1; j < ns; j++) { const kk = slotK[j], ww = slotW[j]; let q = j - 1; while (q >= 0 && slotW[q] < ww) { slotK[q + 1] = slotK[q]; slotW[q + 1] = slotW[q]; q--; } slotK[q + 1] = kk; slotW[q + 1] = ww; }
      if (ns > 4) ns = 4;
      for (let j = 0; j < ns; j++) total += slotW[j];
      for (let j = 0; j < ns; j++) { skinIndex[i * 4 + j] = slotK[j]; skinWeight[i * 4 + j] = slotW[j] / total; }
    }
    // Elbows and knees bend smoothly: across a band either side of the joint the skin blends from the upper bone to
    // the lower one by how far along the limb it is (nearest-bone weights left sharp creases and spikes there)
    for (const [up, lo] of [['uArmL', 'lArmL'], ['uArmR', 'lArmR'], ['uLegL', 'lLegL'], ['uLegR', 'lLegR']]) {
      const iu = this.defs.findIndex(d => d.name === up), il = this.defs.findIndex(d => d.name === lo); if (iu < 0 || il < 0) continue;
      const J = this.defs[il].a, dir = this.defs[il].dir.clone().add(this.defs[iu].dir).normalize(), r = (up.startsWith('uArm') ? 0.075 : 0.085) * kH;
      for (let i = 0; i < n; i++) { const b0 = skinIndex[i * 4]; if (b0 !== iu && b0 !== il) continue;
        _v.fromBufferAttribute(pos, i); const sAlong = _v.clone().sub(J).dot(dir); if (Math.abs(sAlong) > r * 1.6) continue;
        const w = THREE.MathUtils.smoothstep(sAlong, -r, r);
        skinIndex[i * 4] = il; skinWeight[i * 4] = w; skinIndex[i * 4 + 1] = iu; skinWeight[i * 4 + 1] = 1 - w; skinIndex[i * 4 + 2] = skinIndex[i * 4 + 3] = 0; skinWeight[i * 4 + 2] = skinWeight[i * 4 + 3] = 0;
        if (w > 0.5) continue; skinIndex[i * 4] = iu; skinWeight[i * 4] = 1 - w; skinIndex[i * 4 + 1] = il; skinWeight[i * 4 + 1] = w;      // (the bigger share first)
      }
    }
    // Scans made with arms down have the arms fused to the torso/hips where they
    // touched. Cut triangles that bridge body parts which aren't joined (e.g.
    // forearmhip), and joined parts away from their joint (upper armside of
    // chest), so nothing stretches when the limbs move.
    if (geo.index) {
      const idx = geo.index.array, keep = [];
      // first, tidy the labels: skin that's mostly surrounded by arm (e.g. the palm
      // where it pressed against the thigh) becomes arm too, so it moves with the hand
      {
        const nb = Array.from({ length: n }, () => []);
        for (let f = 0; f < idx.length; f += 3) for (let e = 0; e < 3; e++) { const p = idx[f + e], q = idx[f + (e + 1) % 3]; nb[p].push(q); nb[q].push(p); }
        const arm = this.defs.map(d => d.name.startsWith('lArm') || d.name.startsWith('uArm'));
        const handTips = this.defs.filter(d => d.name.startsWith('lArm')).map(d => d.b);
        for (let it = 0; it < 4; it++) {
          const changes = [];
          for (let i = 0; i < n; i++) {
            const me = skinIndex[i * 4];
            if (arm[me] || this.defs[me].name === 'head') continue;
            _v.fromBufferAttribute(pos, i);
            if (!handTips.some(t => _v.distanceTo(t) < 0.11 * kH)) continue;   // only the palm area
            const cnt = {};
            for (const q of nb[i]) { const b = skinIndex[q * 4]; cnt[b] = (cnt[b] || 0) + 1; }
            let bestB = me, bestC = cnt[me] || 0;
            for (const b in cnt) if (arm[b] && cnt[b] > bestC) { bestB = +b; bestC = cnt[b]; }
            if (bestB !== me) changes.push([i, bestB]);
          }
          for (const [i, b] of changes) { skinIndex[i * 4] = b; skinWeight[i * 4] = 1; for (let j = 1; j < 4; j++) { skinIndex[i * 4 + j] = 0; skinWeight[i * 4 + j] = 0; } }
          if (!changes.length) break;
        }
      }
      const near = (a, b, cx, cy, cz) => {
        const j = parentIdx[b] === a ? this.defs[b].a : this.defs[a].a;
        return Math.hypot(cx - j.x, cy - j.y, cz - j.z) < 0.11 * kH;
      };
      const isArm = this.defs.map(d => d.name.includes('Arm'));
      const shoulder = (a, b) => this.defs[a].name.startsWith('uArm') && this.defs[b].name === 'chest';
      const core = this.defs.map(d => d.name === 'pelvis' || d.name === 'chest' || d.name.startsWith('uLeg'));
      const hipTop = this.defs.find(d => d.name === 'pelvis').a.y + 0.02 * kH;
      let cut = 0; this._cutTris = [];
      for (let f = 0; f < idx.length; f += 3) {
        const a = skinIndex[idx[f] * 4], b = skinIndex[idx[f + 1] * 4], c = skinIndex[idx[f + 2] * 4];
        let ok = true;
        if (a !== b || b !== c) {
          const cx = (pos.getX(idx[f]) + pos.getX(idx[f + 1]) + pos.getX(idx[f + 2])) / 3;
          const cy = (pos.getY(idx[f]) + pos.getY(idx[f + 1]) + pos.getY(idx[f + 2])) / 3;
          const cz = (pos.getZ(idx[f]) + pos.getZ(idx[f + 1]) + pos.getZ(idx[f + 2])) / 3;
          for (const [p, q] of [[a, b], [b, c], [a, c]]) {
            if (p === q) continue;
            if (core[p] && core[q] && !(sideOf[p] && sideOf[q] && sideOf[p] !== sideOf[q])) continue;   // shirt hems over the hips stay joined (but the two legs come apart)
            if (adjacent(p, q) && (shoulder(p, q) || shoulder(q, p))) continue;        // the armpit: the skin stretches with the arm, never tears open
            if (!adjacent(p, q) || ((isArm[p] || isArm[q]) && !near(p, q, cx, cy, cz))) { ok = false; break; }
          }
        }
        if (ok) keep.push(idx[f], idx[f + 1], idx[f + 2]); else { cut++; this._cutTris.push(idx[f], idx[f + 1], idx[f + 2]); }
      }
      if (cut) geo.setIndex(keep);
      this.cutTriangles = cut;
    }
    if (this.smooth && geo.index) this.smoothWeights(geo, skinIndex, skinWeight, this.smooth);
    this.solidifyPieces(geo, skinIndex, skinWeight);
    this.measureHands(geo, skinIndex, skinWeight);
    this.splitHands(geo, skinIndex, skinWeight);
    try { this.splitFeet(geo, skinIndex, skinWeight); } catch (e) { console.warn('feet', e); this.footAxes = null; }
    this.bellyRides(geo, skinIndex, skinWeight);
    this.weldWeights(geo, skinIndex, skinWeight);
    const sk = this.capCuts(geo, skinIndex, skinWeight);
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sk.skinIndex, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sk.skinWeight, 4));

    this.finishModel(geo, mat, true);
  }
  finishModel(geo, mat, makeBones) {
    // ---- one bone per body, all siblings, bind = T-pose ----
    if (makeBones) { this.bones = this.defs.map(d => { const b = new THREE.Bone(); b.position.copy(d.center); this.group.add(b); return b; });
      for (const eb of this.extraBones || []) { const b = new THREE.Bone(); b.position.copy(this.parts[eb.name].def.center); this.group.add(b); this.bones.push(b); } }
    this.addBellyMorph(geo);
    this.mesh = new THREE.SkinnedMesh(charGeo(this, geo), mat);      // (the tier's levels of detail: quality.js)
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    this.group.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.bones), this.mesh.matrixWorld);
    if (geo.morphAttributes.position) { this.mesh.updateMorphTargets(); this.mesh.morphTargetInfluences[0] = 0; }
    this.ready = true;
    this.modelLoaded = true;
    this.sync();
    try { window.__onModelReady && window.__onModelReady(); } catch (e) {}      // (main.js builds its shaders, and its shadow's, straight away)
    // (clothes going wrong must never fail the model: that used to put a second, made-up body inside this one)
    if (this.wantUniform) try { this.wearUniform(); } catch (e) { console.warn('uniform', e); }
    if (this.wantShoes) try { this.wearShoes(this.wantShoes); } catch (e) { console.warn('shoes', e); }
  }

  // A Lidl staff uniform: a navy polo shirt (short sleeves, yellow trim) and navy trousers made from
  // the body itself (the torso, upper arms and legs of the skin, pushed out a little and skinned to
  // the same bones, so it moves exactly with them), a Lidl badge on the chest and a name badge.
  // The head, forearms, hands and shoes stay as they are.
  // Trainers: a shell round each foot made from the model's own foot (so it fits and moves with the leg):
  // the upper in `color` with a slight sheen, a darker sole.
  wearShoes(color = 0x111111) {
    this.wantShoes = color;
    if (!this.modelLoaded || this.shoes) return;
    const src = shellGeo(this), pos = src.attributes.position, nrm = src.attributes.normal, n = pos.count;
    if (!nrm) return;
    const si = src.attributes.skinIndex, D = this.defs, kH = this.height / 1.68, v = new THREE.Vector3();
    const legs = D.map((d, i) => d.name.startsWith('lLeg') ? i : -1).filter(i => i >= 0).concat(Object.values(this.footBone || {}));      // (the feet have their own bones)
    let minY = Infinity; for (let i = 0; i < n; i++) if (legs.includes(this.coarseOf(si.getX(i)))) minY = Math.min(minY, pos.getY(i));
    const top = minY + 0.11 * kH, sole = minY + 0.028 * kH;
    const kind = new Uint8Array(n);
    for (let i = 0; i < n; i++) { if (!legs.includes(this.coarseOf(si.getX(i)))) continue; const y = pos.getY(i); if (y < top) kind[i] = 1; }
    const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3), up = new THREE.Color(color), dark = new THREE.Color(0x3a3a3a), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const y = pos.getY(i), off = (y < sole ? 0.016 : 0.011) * kH;
      P[i * 3] = pos.getX(i) + nrm.getX(i) * off; P[i * 3 + 1] = Math.max(minY - 0.004, pos.getY(i) + nrm.getY(i) * off); P[i * 3 + 2] = pos.getZ(i) + nrm.getZ(i) * off;
      c.copy(y < minY + 0.018 * kH ? dark : up); c.multiplyScalar(0.92 + 0.08 * Math.sin(i * 7.31));
      C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', nrm.clone()); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.setAttribute('skinIndex', si.clone()); geo.setAttribute('skinWeight', src.attributes.skinWeight.clone());
    const idx = src.index ? src.index.array : Array.from({ length: n }, (_, i) => i), keep = [];
    for (let f = 0; f < idx.length; f += 3) { const a = idx[f], b = idx[f + 1], cc = idx[f + 2]; if (kind[a] + kind[b] + kind[cc] >= 2) keep.push(a, b, cc); }
    for (const i of keep) if (!kind[i]) P[i * 3 + 1] = Math.min(P[i * 3 + 1], top);          // a clean line round the ankle, no spikes
    geo.setIndex(keep);
    const shell = new THREE.SkinnedMesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 40, specular: 0x333333 })); shell.frustumCulled = false;
    this.group.add(shell); shell.bind(this.mesh.skeleton, this.mesh.bindMatrix);
    this.shoes = shell;
  }

  wearUniform(name = '') {
    this.wantUniform = true; this.uniformName = name || this.uniformName || '';
    if (!this.modelLoaded || this.uniform) return;
    const src = shellGeo(this), pos = src.attributes.position, nrm = src.attributes.normal, n = pos.count;
    if (!nrm) return;
    const si = src.attributes.skinIndex, D = this.defs, kH = this.height / 1.68;
    const ix = (nm) => D.findIndex(d => d.name === nm), head = ix('head'), chest = ix('chest'), pelvis = ix('pelvis');
    const neckY = D[head].a.y, hipY = D[ix('uLegL')].a.y, beltY = hipY + 0.07 * kH, collarY = neckY - 0.045 * kH;
    const v = new THREE.Vector3(), segT = (d) => { const ab = v.clone().sub(d.a), L = d.b.distanceTo(d.a); return L > 1e-4 ? ab.dot(d.dir) / L : 0; };
    // per vertex: 0 = not clothing, 1 = shirt, 2 = trousers; plus a trim flag
    const kind = new Uint8Array(n), trim = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i);
      const b = this.coarseOf(si.getX(i)), d = D[b]; if (!d) continue;      // (the hands have their own bones now: no uniform on them)
      const nm = d.name;
      if (b === head) continue;
      if (b === chest) {       // everything but a round neck opening (the shoulders stay covered right up to the top)
        const r = Math.hypot(v.x - D[head].a.x, v.z - D[head].a.z);
        if (v.y > collarY && r < 0.095 * kH) continue;
        if (v.y > collarY - 0.06 * kH && r < 0.11 * kH && v.y > collarY - 0.06 * kH + (r - 0.06 * kH) * 0.6) trim[i] = 1;
        kind[i] = v.y > beltY ? 1 : 2; continue;
      }
      if (b === pelvis) { kind[i] = v.y > beltY ? 1 : 2; continue; }
      if (nm.startsWith('uArm')) { kind[i] = 1; continue; }
      if (nm.startsWith('lArm')) { const t = segT(d); if (t < 0.8) { kind[i] = 1; if (t > 0.72) trim[i] = 1; } continue; }   // long sleeves, a cuff at the wrist
      if (nm.startsWith('uLeg')) { kind[i] = 2; continue; }
      if (nm.startsWith('lLeg')) { if (segT(d) < 0.86) kind[i] = 2; continue; }
    }
    // the shell: the same vertices, pushed out along their normals (shirt a touch looser than the trousers)
    const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3);
    const NAVY = new THREE.Color(0x1b2a52), DARK = new THREE.Color(0x141b33), YEL = new THREE.Color(0xffd400), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const off = (kind[i] === 2 ? 0.011 : 0.014) * kH;
      P[i * 3] = pos.getX(i) + nrm.getX(i) * off; P[i * 3 + 1] = pos.getY(i) + nrm.getY(i) * off; P[i * 3 + 2] = pos.getZ(i) + nrm.getZ(i) * off;
      c.copy(kind[i] === 2 ? DARK : NAVY);
      const shade = 0.97 + 0.03 * Math.sin(i * 12.9898); c.multiplyScalar(shade);     // a little weave
      C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', nrm.clone());
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.setAttribute('skinIndex', si.clone()); geo.setAttribute('skinWeight', src.attributes.skinWeight.clone());
    const idx = src.index ? src.index.array : Array.from({ length: n }, (_, i) => i), keep = [];
    for (let f = 0; f < idx.length; f += 3) { const a = idx[f], b = idx[f + 1], cc = idx[f + 2]; if ((kind[a] ? 1 : 0) + (kind[b] ? 1 : 0) + (kind[cc] ? 1 : 0) >= 2) keep.push(a, b, cc); }   // (2 of 3: smoother edges)
    geo.setIndex(keep);
    if (src.morphAttributes.position) { geo.morphAttributes.position = src.morphAttributes.position; geo.morphTargetsRelative = src.morphTargetsRelative; }     // (the shirt grows with the belly)
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0b0f1c, side: THREE.DoubleSide });
    const shell = new THREE.SkinnedMesh(geo, mat); shell.frustumCulled = false; if (geo.morphAttributes.position) shell.updateMorphTargets();
    this.group.add(shell); shell.bind(this.mesh.skeleton, this.mesh.bindMatrix);
    // badges on the chest: the Lidl logo over the heart, a name badge on the other side
    const front = (sx) => {     // the front of the chest at this side, just under the collar
      let best = null;
      for (let i = 0; i < n; i++) { if (kind[i] !== 1) continue; v.fromBufferAttribute(pos, i);
        if (v.y < neckY - 0.2 * kH || v.y > neckY - 0.11 * kH || Math.abs(v.x - sx * 0.065 * kH) > 0.03 * kH) continue;
        if (!best || v.z > best.z) best = v.clone(); }
      return best;
    };
    const cb = this.bones[chest], cc = D[chest].center;
    const badge = (tex, w, h, p) => { if (!p) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(w * kH, h * kH), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      m.position.set(p.x - cc.x, p.y - cc.y, p.z - cc.z + 0.018 * kH); cb.add(m); };
    // a proper polo collar: a yellow-edged navy band round the neck opening, on the chest bone
    { const na = D[head].a, ring = new THREE.TorusGeometry(0.097 * kH, 0.014 * kH, 8, 28); ring.rotateX(Math.PI / 2); ring.scale(1, 1, 0.9);
      const col = new THREE.Mesh(ring, new THREE.MeshLambertMaterial({ color: 0x1b2a52, emissive: 0x0b0f1c }));
      col.position.set(na.x - cc.x, collarY + 0.012 * kH - cc.y, na.z - cc.z - 0.004 * kH); col.rotation.x = 0.18; cb.add(col);
      const edge = new THREE.Mesh(new THREE.TorusGeometry(0.106 * kH, 0.004 * kH, 6, 28), new THREE.MeshLambertMaterial({ color: 0xffd400, emissive: 0x332a00 }));
      edge.geometry.rotateX(Math.PI / 2); edge.scale.set(1, 1, 0.9); edge.position.copy(col.position).add(new THREE.Vector3(0, 0.012 * kH, 0)); edge.rotation.x = 0.18; cb.add(edge);
      // placket: two buttons down the front
      for (let k = 0; k < 2; k++) { const fp = front(0); if (!fp) break; const bt = new THREE.Mesh(new THREE.SphereGeometry(0.006 * kH, 6, 4), new THREE.MeshLambertMaterial({ color: 0xffd400 })); bt.position.set(fp.x - cc.x, fp.y + 0.03 * kH - k * 0.035 * kH - cc.y, fp.z - cc.z + 0.016 * kH); cb.add(bt); } }
    badge(UNIFORM_TEX.logo(), 0.075, 0.075, front(1));
    badge(UNIFORM_TEX.name(this.uniformName), 0.075, 0.03, front(-1));
    this.uniform = shell;
  }

  // Keep every loose piece of the scan in one piece. Scans contain small
  // separate fragments (and splitting arms from the body leaves slivers); if a
  // fragment's vertices follow different bones it tears apart and drifts around
  // the body. Each separate piece is found (vertices welded by position), the
  // main body is left alone, every other piece follows a single bone rigidly
  // (whichever bone most of it already followed), and tiny specks are removed.
  // Where each hand really is on the scan: the middle of the hand's own skin
  // (wrist to fingertips), so held things sit in the palm, not off the fingertips.
  measureHands(geo, skinIndex, skinWeight) {
    const pos = geo.attributes.position, kH = this.height / 1.68, v = new THREE.Vector3(), dir = new THREE.Vector3();
    this.handC = {};
    for (const name of ['lArmL', 'lArmR']) {
      const k = this.defs.findIndex(d => d.name === name), d = this.defs[k];
      dir.subVectors(d.b, d.a).normalize();
      const len = 0.15 * kH, sum = new THREE.Vector3(); let n = 0;
      for (let i = 0; i < pos.count; i++) {
        if (skinIndex[i * 4] !== k || skinWeight[i * 4] < 0.5) continue;
        v.fromBufferAttribute(pos, i);
        const along = v.clone().sub(d.b).dot(dir);       // 0 at the fingertips, negative toward the elbow
        if (along < -len || along > 0.03 * kH || v.distanceTo(d.b) > len * 1.3) continue;
        sum.add(v); n++;
      }
      if (n > 20) this.handC[name] = sum.multiplyScalar(1 / n);
    }
  }
  // A "fat" shape for the scanned model (used for players getting bigger in multiplayer): the lower front of the
  // torso swells into a round belly that pushes out and sags a little, the waist and hips widen, love handles at the
  // sides. Stored as a morph (0 = as scanned, 1 = the biggest) so it rides along with the skinning.
  // The skin that joined two parts that move apart (an arm pressed against the side, the palm on the thigh) used to be
  // cut out, which left holes in the body when the arms swung. Instead it's put back, stuck fast to the body (the
  // chest, the hips, or a thigh): the body stays whole and the limb just moves away from it.
  // Copies of the same point (where the texture has a seam) must move together, or the skin splits open along the
  // seam when a limb moves: every copy gets the same (averaged) bone weights.
  weldWeights(geo, skinIndex, skinWeight) {
    const pos = geo.attributes.position, n = pos.count, groups = new Map();
    for (let i = 0; i < n; i++) { const key = `${Math.round(pos.getX(i) * 4000)},${Math.round(pos.getY(i) * 4000)},${Math.round(pos.getZ(i) * 4000)}`; const g = groups.get(key); if (g) g.push(i); else groups.set(key, [i]); }
    let fixed = 0;
    for (const g of groups.values()) {
      if (g.length < 2) continue;
      let same = true; for (const i of g) for (let j = 0; j < 4; j++) if (skinIndex[i * 4 + j] !== skinIndex[g[0] * 4 + j] || Math.abs(skinWeight[i * 4 + j] - skinWeight[g[0] * 4 + j]) > 1e-3) same = false;
      if (same) continue;
      // only copies on joined parts (a seam on the arm, the shoulder...): a palm resting on a thigh in the scan shares
      // points with the thigh, and averaging those made a strip of skin stretch from the hand to the leg
      const doms = [...new Set(g.map(i => skinIndex[i * 4]))], par = (b) => { const d = this.defs[b]; return d && d.parent ? this.defs.findIndex(e => e.name === d.parent) : -1; };
      if (doms.some(a => doms.some(b => a !== b && par(a) !== b && par(b) !== a))) continue;
      const acc = new Map(); for (const i of g) for (let j = 0; j < 4; j++) { const w = skinWeight[i * 4 + j]; if (w > 0) acc.set(skinIndex[i * 4 + j], (acc.get(skinIndex[i * 4 + j]) || 0) + w); }
      const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((t, x) => t + x[1], 0);
      for (const i of g) for (let j = 0; j < 4; j++) { skinIndex[i * 4 + j] = top[j] ? top[j][0] : 0; skinWeight[i * 4 + j] = top[j] ? top[j][1] / tot : 0; }
      fixed++;
    }
    this.weldedSeams = fixed;
  }
  capCuts(geo, skinIndex, skinWeight) {
    const tris = this._cutTris || []; this._cutTris = null; if (!tris.length || !geo.index) return { skinIndex, skinWeight };
    const D = this.defs, n = geo.attributes.position.count, rank = (b) => { const nm = D[b] ? D[b].name : ''; return nm === 'chest' ? 5 : nm === 'pelvis' ? 4 : nm.startsWith('uLeg') ? 3 : nm === 'head' ? 2 : nm.startsWith('lLeg') ? 1 : 0; };
    const dup = new Map(), extra = [], newTris = [];
    for (let f = 0; f < tris.length; f += 3) {
      const vs = [tris[f], tris[f + 1], tris[f + 2]], ls = vs.map(v => skinIndex[v * 4]);
      if (ls.some(l => !D[l] || D[l].name.startsWith('lArm'))) continue;      // (skin where a hand touched the thigh is just dropped: put back, it hung off the leg like a strip)
      let target = ls[0]; for (const l of ls) if (rank(l) > rank(target)) target = l;
      if (rank(target) === 0) { target = ls.find((l, i) => ls.indexOf(l) !== i) ?? ls[0]; }        // (no body part in it: whichever two of them share)
      for (const v of vs) {
        if (skinIndex[v * 4] === target && skinWeight[v * 4] > 0.99) { newTris.push(v); continue; }
        const key = v * 64 + target; let nv = dup.get(key); if (nv === undefined) { nv = n + extra.length; dup.set(key, nv); extra.push([v, target]); }
        newTris.push(nv);
      }
    }
    const m = n + extra.length;
    for (const name of Object.keys(geo.attributes)) {
      const at = geo.attributes[name], k = at.itemSize, arr = new at.array.constructor(m * k);
      for (let v = 0; v < n; v++) for (let c = 0; c < k; c++) arr[v * k + c] = at.getComponent(v, c);          // (works for interleaved data too)
      extra.forEach(([v], j) => { for (let c = 0; c < k; c++) arr[(n + j) * k + c] = at.getComponent(v, c); });
      geo.setAttribute(name, new THREE.BufferAttribute(arr, k, at.normalized));
    }
    const si = new Uint16Array(m * 4), sw = new Float32Array(m * 4); si.set(skinIndex); sw.set(skinWeight);
    extra.forEach(([, t], j) => { si[(n + j) * 4] = t; sw[(n + j) * 4] = 1; });
    geo.setIndex(Array.from(geo.index.array).concat(newTris));
    this.cappedTriangles = tris.length / 3;
    return { skinIndex: si, skinWeight: sw };
  }

  addBellyMorph(geo) {
    const ch = this.parts.chest && this.parts.chest.def, pe = this.parts.pelvis && this.parts.pelvis.def; if (!ch || !pe) return;
    const pos = geo.attributes.position, kH = this.height / 1.68;
    const y0 = pe.a.y, y1 = ch.b.y, zc = ch.center.z, W = (ch.half ? ch.half[0] : 0.17) * 1.25;
    // (only the torso's own skin swells forwards and down: the belly's push is shared out by how much each point is skinned
    // to the pelvis and chest. The tops of the thighs used to get it too, and since it rides along with the thigh, a high
    // knee (a sprint, sitting down) turned that forward push upwards, straight through the shirt: a big tear at the hips)
    const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, torso = new Set(this.rig ? this.rig.torso : ['pelvis', 'chest'].map(n => this.defs.findIndex(d => d.name === n)));
    // (it's on the chip once he's been drawn: the list here is dropped then, and worked out again, the same, for an emote that asks: letgo.js)
    const S = this.swell = bellyLine({ kH, y0, y1, zc, W }, pos.array, pos.count, torsoShare(si, sw, torso, this.rig && this.rig.coarse));
    geo.morphAttributes.position = [swellList({ pos, si, sw, torso, coarse: this.rig && this.rig.coarse, S })]; geo.morphTargetsRelative = true;
  }
  // Give each scanned hand (wrist to fingertips) its own bone that normally just follows the forearm, so a hand
  // can be tucked away inside the forearm (scaled to nothing) while a posed gesture hand stands in for it (emotes).
  splitHands(geo, skinIndex, skinWeight) {
    const pos = geo.attributes.position, kH = this.height / 1.68, v = new THREE.Vector3(), dir = new THREE.Vector3();
    this.handBone = {}; this.handHide = { lArmL: false, lArmR: false }; this.handLen = 0.165 * kH;
    this.extraBones = []; this.handAxes = {}; this.handPose = {};
    const handVerts = {};
    ['lArmL', 'lArmR'].forEach((name) => {
      const k = this.defs.findIndex(d => d.name === name); if (k < 0) return; const d = this.defs[k], nb = this.defs.length + this.extraBones.length;
      dir.subVectors(d.b, d.a).normalize(); const list = [];
      for (let i = 0; i < pos.count; i++) {
        if (skinIndex[i * 4] !== k) continue;
        v.fromBufferAttribute(pos, i); if (v.clone().sub(d.b).dot(dir) < -this.handLen) continue;      // (up the arm from the wrist)
        for (let sl = 0; sl < 4; sl++) if (skinIndex[i * 4 + sl] === k) skinIndex[i * 4 + sl] = nb;
        list.push(i);
      }
      if (list.length) { this.handBone[name] = nb; this.extraBones.push({ kind: 'hand', name }); handVerts[name] = list; }
    });
    // the fingers of the model's own hand: two more bones per hand (the middle finger, and the rest), hinged across
    // the knuckles, so a hand can make a fist or flip someone off with its own fingers
    for (const name of Object.keys(handVerts)) try { this.splitFingers(geo, name, handVerts[name], pos, skinIndex, skinWeight, dir.subVectors(this.parts[name].def.b, this.parts[name].def.a).normalize().clone()); } catch (e) { console.warn('fingers', e); }
  }
  // The lower front of the torso (the belly just above each hip joint) takes a share of the thigh on its side, as a real
  // belly is pushed up by a knee coming up. Stood still it changes nothing (every bone is where it was bound); with the
  // knee driven up (a sprint, sitting down) the belly above it lifts and folds with it, where before the thigh swung
  // forward through it and the shorts tore up through the shirt (worst with a big belly: see addBellyMorph)
  bellyRides(geo, skinIndex, skinWeight) {
    const D = this.defs, ix = (n) => D.findIndex(d => d.name === n), pel = ix('pelvis'), chest = ix('chest'), uL = ix('uLegL'), uR = ix('uLegR'); if (pel < 0 || uL < 0 || uR < 0) return;
    const pos = geo.attributes.position, kH = this.height / 1.68, hipY = D[uL].a.y, hipZ = (D[uL].a.z + D[uR].a.z) / 2, v = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      let t = 0; for (let j = 0; j < 4; j++) { const b = skinIndex[i * 4 + j]; if (b === pel || b === chest) t += skinWeight[i * 4 + j]; }
      if (t < 0.5) continue;
      v.fromBufferAttribute(pos, i); const dy = v.y - hipY;
      if (dy < -0.05 * kH || dy > 0.17 * kH) continue;
      const band = THREE.MathUtils.smoothstep(dy, -0.05 * kH, 0.0) * (1 - THREE.MathUtils.smoothstep(dy, 0.06 * kH, 0.17 * kH));
      const front = THREE.MathUtils.smoothstep(v.z - hipZ, 0.0, 0.08 * kH), w = 0.65 * band * front * Math.min(1, t);
      if (w < 0.01) continue;
      const sL = THREE.MathUtils.clamp(0.5 + v.x / (0.12 * kH), 0, 1), add = [[uL, w * sL], [uR, w * (1 - sL)]];
      for (let j = 0; j < 4; j++) skinWeight[i * 4 + j] *= 1 - w;
      for (const [b, aw] of add) { if (aw < 0.005) continue;
        let slot = -1; for (let j = 0; j < 4; j++) if (skinIndex[i * 4 + j] === b && skinWeight[i * 4 + j] > 0) slot = j;
        if (slot < 0) { let lo = 1e9; for (let j = 0; j < 4; j++) if (skinWeight[i * 4 + j] < lo) { lo = skinWeight[i * 4 + j]; slot = j; } skinIndex[i * 4 + slot] = b; skinWeight[i * 4 + slot] = aw; }
        else skinWeight[i * 4 + slot] += aw; }
      let tot = 0; for (let j = 0; j < 4; j++) tot += skinWeight[i * 4 + j]; for (let j = 0; j < 4; j++) skinWeight[i * 4 + j] /= tot || 1;
      // (heaviest first, as everything else expects: the first slot is the bone the point "belongs" to)
      for (let a = 1; a < 4; a++) for (let c = a; c > 0 && skinWeight[i * 4 + c] > skinWeight[i * 4 + c - 1]; c--) { const ti = skinIndex[i * 4 + c], tw = skinWeight[i * 4 + c]; skinIndex[i * 4 + c] = skinIndex[i * 4 + c - 1]; skinWeight[i * 4 + c] = skinWeight[i * 4 + c - 1]; skinIndex[i * 4 + c - 1] = ti; skinWeight[i * 4 + c - 1] = tw; }
      n++;
    }
    this.bellyRiders = n;
  }
  // Give each scanned foot its own bone, hinged at the ankle, so it can stay flat on the floor while the shin rolls over it
  // and roll heel to toe (gait.js). Measured from the model: the sole (the lowest point of the leg's own skin), the ankle
  // (the middle of the leg just above the foot, ~7.5 cm up for someone 1.68 m tall), the back of the heel and the toes.
  // The skin across the ankle blends from the shin to the foot, as at the knee.
  splitFeet(geo, skinIndex, skinWeight) {
    const pos = geo.attributes.position, kH = this.height / 1.68, n = pos.count;
    this.footAxes = {}; this.footPose = {}; this.footBone = {};
    for (const name of ['lLegL', 'lLegR']) {
      const k = this.defs.findIndex(d => d.name === name); if (k < 0) continue;
      let minY = Infinity; for (let i = 0; i < n; i++) if (skinIndex[i * 4] === k && skinWeight[i * 4] > 0.5) { const y = pos.getY(i); if (y < minY) minY = y; }
      if (!isFinite(minY)) continue;
      const ankY = minY + 0.075 * kH;
      // the leg's middle just above the foot
      let cx = 0, cz = 0, cn = 0; for (let i = 0; i < n; i++) { if (skinIndex[i * 4] !== k) continue; const y = pos.getY(i); if (y > minY + 0.11 * kH && y < minY + 0.16 * kH) { cx += pos.getX(i); cz += pos.getZ(i); cn++; } }
      if (cn < 8) continue; cx /= cn; cz /= cn;
      // the foot: the leg's skin below the top of the ankle; the heel and toes from the part of it near the floor
      let heel = Infinity, toe = -Infinity, fn = 0;
      for (let i = 0; i < n; i++) { if (skinIndex[i * 4] !== k) continue; const y = pos.getY(i); if (y > minY + 0.045 * kH) continue; const z = pos.getZ(i); if (Math.abs(pos.getX(i) - cx) > 0.09 * kH) continue; if (z < heel) heel = z; if (z > toe) toe = z; fn++; }
      if (fn < 8 || !(toe - heel > 0.12 * kH)) continue;
      const nb = this.defs.length + this.extraBones.length, lo = ankY - 0.015 * kH, hi = ankY + 0.03 * kH;
      for (let i = 0; i < n; i++) {
        if (skinIndex[i * 4] !== k) continue; const y = pos.getY(i); if (y > hi) continue;
        const w = 1 - THREE.MathUtils.smoothstep(y, lo, hi);       // (1 = all foot, below the ankle)
        if (w > 0.5) { skinIndex[i * 4] = nb; skinWeight[i * 4] = w; skinIndex[i * 4 + 1] = k; skinWeight[i * 4 + 1] = 1 - w; }
        else { skinIndex[i * 4] = k; skinWeight[i * 4] = 1 - w; skinIndex[i * 4 + 1] = nb; skinWeight[i * 4 + 1] = w; }
        skinIndex[i * 4 + 2] = skinIndex[i * 4 + 3] = 0; skinWeight[i * 4 + 2] = skinWeight[i * 4 + 3] = 0;
      }
      this.footBone[name] = nb; this.extraBones.push({ kind: 'foot', name });
      // the ball of the foot is ~72% of the way from the heel to the toes
      this.footAxes[name] = { ankle: new THREE.Vector3(cx, ankY, cz), sole: minY, heel, toe, ball: heel + (toe - heel) * 0.72 };
      this.footPose[name] = { q: new THREE.Quaternion() };
    }
    if (!Object.keys(this.footAxes).length) { this.footAxes = null; this.footPose = null; }
  }
  splitFingers(geo, name, list, pos, skinIndex, skinWeight, armDir) {
    const kH = this.height / 1.68, v = new THREE.Vector3(), hc = new THREE.Vector3();
    for (const i of list) hc.add(v.fromBufferAttribute(pos, i)); hc.multiplyScalar(1 / list.length);
    // the hand's shape: longest spread = along the fingers, next = across the knuckles, least = through the palm
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const i of list) { v.fromBufferAttribute(pos, i).sub(hc); const a = [v.x, v.y, v.z]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[r][c] += a[r] * a[c]; }
    const mul = (x) => new THREE.Vector3(C[0][0] * x.x + C[0][1] * x.y + C[0][2] * x.z, C[1][0] * x.x + C[1][1] * x.y + C[1][2] * x.z, C[2][0] * x.x + C[2][1] * x.y + C[2][2] * x.z);
    const eig = (seed, not) => { let x = seed.clone(); for (let it = 0; it < 60; it++) { if (not) x.addScaledVector(not, -x.dot(not)); x = mul(x).normalize(); } if (not) { x.addScaledVector(not, -x.dot(not)).normalize(); } return x; };
    const along = eig(armDir.clone().add(new THREE.Vector3(0.1, 0.05, 0.02)).normalize()); if (along.dot(armDir) < 0) along.negate();
    let width = eig(new THREE.Vector3(0.3, 0.2, 1).normalize(), along), palm = new THREE.Vector3().crossVectors(along, width).normalize();
    // which way the palm faces: in towards the body (arms down) or down (arms out)
    const inward = new THREE.Vector3(-Math.sign(hc.x) || 1, 0, 0);
    if (Math.abs(palm.y) > Math.abs(palm.x)) { if (palm.y > 0) palm.negate(); } else if (palm.dot(inward) < 0) palm.negate();
    width.crossVectors(palm, along).normalize();
    if (width.z < 0) { width.negate(); }           // (+width = the thumb / index finger side: forwards, for arms hanging down)
    let aMin = 1e9, aMax = -1e9; for (const i of list) { const t = v.fromBufferAttribute(pos, i).sub(hc).dot(along); aMin = Math.min(aMin, t); aMax = Math.max(aMax, t); }
    const fl = Math.min(0.085 * kH, (aMax - aMin) * 0.47), knA = aMax - fl, blend = 0.012 * kH;
    const fing = list.filter(i => v.fromBufferAttribute(pos, i).sub(hc).dot(along) > knA - blend);
    let uMin = 1e9, uMax = -1e9; for (const i of fing) { const u = v.fromBufferAttribute(pos, i).sub(hc).dot(width); uMin = Math.min(uMin, u); uMax = Math.max(uMax, u); }
    const hb = this.handBone[name], restB = this.defs.length + this.extraBones.length, midB = restB + 1;
    for (const i of fing) {
      v.fromBufferAttribute(pos, i).sub(hc); const t = v.dot(along), un = (v.dot(width) - uMin) / Math.max(1e-6, uMax - uMin);
      const w = THREE.MathUtils.smoothstep(t, knA - blend, knA + blend), fb = un > 0.5 && un < 0.73 ? midB : restB;
      skinIndex[i * 4] = fb; skinWeight[i * 4] = w; skinIndex[i * 4 + 1] = hb; skinWeight[i * 4 + 1] = 1 - w; skinIndex[i * 4 + 2] = skinIndex[i * 4 + 3] = 0; skinWeight[i * 4 + 2] = skinWeight[i * 4 + 3] = 0;
    }
    // the middle finger comes away from the ones either side of it (scanned fingers are often joined up)
    if (geo.index) { const idx = geo.index.array, keep = [], isF = new Set(fing);
      for (let f = 0; f < idx.length; f += 3) { const a = idx[f], b = idx[f + 1], c = idx[f + 2];
        if (isF.has(a) && isF.has(b) && isF.has(c)) { const ba = skinIndex[a * 4], bb = skinIndex[b * 4], bc = skinIndex[c * 4];
          if ((ba === midB || bb === midB || bc === midB) && !(ba === midB && bb === midB && bc === midB) && [a, b, c].every(q => v.fromBufferAttribute(pos, q).sub(hc).dot(along) > knA + blend * 0.4)) continue; }
        keep.push(a, b, c); }
      geo.setIndex(keep); }
    const knuckle = hc.clone().addScaledVector(along, knA).addScaledVector(palm, 0.006 * kH), wristP = hc.clone().addScaledVector(along, aMin + 0.01 * kH);
    // which way round the knuckle line curls the fingers in towards the palm
    const curlSign = new THREE.Vector3().crossVectors(width, along).dot(palm) > 0 ? 1 : -1;
    this.handAxes[name] = { along, width, palm, knuckle, wrist: wristP, curlSign };
    this.handPose[name] = { q: new THREE.Quaternion(), curl: 0, mid: 0 };
    this.extraBones.push({ kind: 'fingers', name }, { kind: 'middle', name });
  }
  // world position of the middle of a hand (falls back to just short of the fingertips)
  grip(name, out) {
    const p = this.parts[name], d = p.def, b = p.body;
    if (this.handC && this.handC[name]) out.copy(this.handC[name]);
    else out.copy(d.b).lerp(d.a, 0.07 * (this.height / 1.68) / d.a.distanceTo(d.b));
    out.sub(d.center);
    _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    return out.applyQuaternion(_q).add(_v2.set(b.position.x, b.position.y, b.position.z));
  }
  // the forearm's orientation (bind pose = identity)
  partQuat(name, out) { const q = this.parts[name].body.quaternion; return out.set(q.x, q.y, q.z, q.w); }

  // SMOOTHED SEAMS (modelBody.smooth: passes): each vertex's weights averaged with its neighbours' a few times, between
  // parts that are joined, so a hard seam bends over a band of skin instead of stretching one row of triangles
  // (the head is left as it is)
  smoothWeights(geo, skinIndex, skinWeight, passes) {
    const n = geo.attributes.position.count, idx = geo.index.array, D = this.defs, B = D.length;
    const nb = Array.from({ length: n }, () => new Set()); for (let f = 0; f < idx.length; f += 3) for (let e = 0; e < 3; e++) { const p = idx[f + e], q = idx[f + (e + 1) % 3]; nb[p].add(q); nb[q].add(p); }
    const par = D.map(d => d.parent ? D.findIndex(e => e.name === d.parent) : -1), joined = (a, b) => a === b || par[a] === b || par[b] === a;
    const fixed = (k) => k >= B || D[k].name === 'head';
    let W = new Float32Array(n * B), W2 = new Float32Array(n * B);
    for (let v = 0; v < n; v++) for (let j = 0; j < 4; j++) { const k = skinIndex[v * 4 + j], w = skinWeight[v * 4 + j]; if (w > 0 && k < B) W[v * B + k] += w; }
    const skip = new Uint8Array(n); for (let v = 0; v < n; v++) for (let j = 0; j < 4; j++) if (skinWeight[v * 4 + j] > 0.01 && fixed(skinIndex[v * 4 + j])) skip[v] = 1;
    for (let it = 0; it < passes; it++) {
      W2.set(W);
      for (let v = 0; v < n; v++) { if (skip[v]) continue; let main = 0; for (let k = 1; k < B; k++) if (W[v * B + k] > W[v * B + main]) main = k;
        const acc = W2.subarray(v * B, v * B + B); for (let k = 0; k < B; k++) acc[k] = W[v * B + k];
        for (const q of nb[v]) { if (skip[q]) continue; for (let k = 0; k < B; k++) if (W[q * B + k] && joined(k, main)) acc[k] += W[q * B + k]; }
        let t = 0; for (let k = 0; k < B; k++) t += acc[k]; for (let k = 0; k < B; k++) acc[k] /= t || 1; }
      const tmp = W; W = W2; W2 = tmp;
    }
    for (let v = 0; v < n; v++) { if (skip[v]) continue; const ks = []; for (let k = 0; k < B; k++) if (W[v * B + k] > 0.01) ks.push(k); ks.sort((a, b) => W[v * B + b] - W[v * B + a]); ks.length = Math.min(4, ks.length);
      let t = 0; for (const k of ks) t += W[v * B + k]; for (let j = 0; j < 4; j++) { const k = ks[j]; skinIndex[v * 4 + j] = k ?? 0; skinWeight[v * 4 + j] = k == null ? 0 : W[v * B + k] / t; } }
  }
  solidifyPieces(geo, skinIndex, skinWeight) {
    if (!geo.index) return;
    const pos = geo.attributes.position, n = pos.count, idx = geo.index.array;
    const parent = new Int32Array(n); for (let i = 0; i < n; i++) parent[i] = i;
    const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    const unite = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
    const seen = new Map();
    for (let i = 0; i < n; i++) {
      const key = `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
      const j = seen.get(key); if (j === undefined) seen.set(key, i); else unite(i, j);
    }
    for (let f = 0; f < idx.length; f += 3) { unite(idx[f], idx[f + 1]); unite(idx[f], idx[f + 2]); }
    const tris = new Map();                       // piece root -> triangle count
    for (let f = 0; f < idx.length; f += 3) { const r = find(idx[f]); tris.set(r, (tris.get(r) || 0) + 1); }
    let main = -1, best = 0;
    for (const [r, c] of tris) if (c > best) { best = c; main = r; }
    // small pieces (buttons, strings, flaps, fragments) move rigidly with the bone
    // nearest their middle; big separate parts (leggings, a sleeve) keep normal skinning
    const box = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i); if (r === main) continue;
      let b = box.get(r); if (!b) box.set(r, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], x); b[4] = Math.max(b[4], y); b[5] = Math.max(b[5], z);
    }
    const kH = this.height / 1.68, boneOf = new Map(), c = new THREE.Vector3();
    for (const [r, b] of box) {
      if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > 0.22 * kH) continue;
      c.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
      let best = 0, bd = 1e9;
      this.defs.forEach((d, k) => { const dd = segDist(c, d.a, d.b) - d.r; if (dd < bd) { bd = dd; best = k; } });
      boneOf.set(r, best);
    }
    for (let i = 0; i < n; i++) {
      const b = boneOf.get(find(i)); if (b === undefined) continue;
      skinIndex[i * 4] = b; skinWeight[i * 4] = 1;
      for (let j = 1; j < 4; j++) { skinIndex[i * 4 + j] = 0; skinWeight[i * 4 + j] = 0; }
    }
    // drop specks (a handful of triangles) — scan noise that would only ever float
    const minTris = Math.max(12, best * 0.0015);
    const keep = [];
    let dropped = 0, pieces = 0;
    for (let f = 0; f < idx.length; f += 3) {
      const r = find(idx[f]);
      if (r !== main && tris.get(r) < minTris) { dropped++; continue; }
      keep.push(idx[f], idx[f + 1], idx[f + 2]);
    }
    for (const [r, c] of tris) if (r !== main && c >= minTris) pieces++;
    if (dropped) geo.setIndex(keep);
    this.pieceInfo = { pieces, dropped };
  }

  // ---- THE SHOULDER GIRDLE (a body whose bind says, squad.js rig.bind `girdle`). A scan stands in a T-pose, its collarbones
  // and shoulder blades up with its arms; as a real arm comes down they come down with it (about a third of the way: the
  // arm two degrees to the girdle's one). Left up, the shoulders stay as flat and wide as in the T-pose, like pads. The
  // collarbone turns about its inner end (the rig's sternoclavicular joint): `girdle` degrees down with the arm hanging,
  // none with it straight out or above (as scanned), and the shoulder joint and the skin (rig.js clavicle_*) go with it.
  // Anything that needs to know where an arm hangs from asks here, never def.a itself.
  // how far down (radians) for an arm pointing along `y` of the chest's own up (-1: hanging)
  girdleTurn(y) { const G = this.girdle, t = (Math.acos(Math.min(1, Math.max(-1, -y))) - G.from) / (G.to - G.from); return t <= 0 ? G.a : t >= 1 ? 0 : G.a * (1 - t * t * (3 - 2 * t)); }
  // a part's joint on its parent, in the bind's frame (metres): the shoulder's where the girdle has it for a chest turned
  // qc and an upper arm turned qu (both in one frame). No qu: an arm held out in front (guns, first person)
  shoulderA(d, qc, qu, out) { const G = this.girdle; if (!G || !G.sc[d.name]) return out.copy(d.a);
    return this.shoulderAt(d, qu ? _gv.copy(d.dir).applyQuaternion(qu).applyQuaternion(_gq.copy(qc).invert()).y : G.held, out); }
  // (the same, for an arm whose way against the chest's up is known)
  shoulderAt(d, y, out) { const G = this.girdle, c = G.sc[d.name], a = this.girdleTurn(y) * (c.x < 0 ? 1 : -1), s = Math.sin(a), k = Math.cos(a), x = d.a.x - c.x, h = d.a.y - c.y;
    return out.set(c.x + x * k - h * s, c.y + x * s + h * k, d.a.z); }
  // a reach worked out from shoulder `sh` (world) has its upper arm going to `el` (world): sh moved to where the shoulder
  // is for an arm going that way (cp, cq: the chest). False when it was there already (the reach is done)
  shoulderMoved(S, cp, cq, sh, el) { const G = this.girdle; if (!G) return false; const d = this.parts['uArm' + S].def;
    const y = _gv.copy(el).sub(sh).normalize().applyQuaternion(_gq.copy(cq).invert()).y;
    this.shoulderAt(d, y, _gv).sub(this.parts.chest.def.center).applyQuaternion(cq).add(cp); if (_gv.distanceToSquared(sh) < 2.5e-7) return false; sh.copy(_gv); return true; }

  // Forward kinematics: world transform of every part for the current pose,
  // root (feet) position and yaw.
  computeFK(out) {
    this.yawQ.setFromAxisAngle(Y_AXIS, this.yaw);
    const base = _v2.set(this.root.x, 0.02 + this.bob + (FLOOR.at ? FLOOR.at(this.root.x, this.root.z) : 0), this.root.z);
    if (this.shiftZ) { base.x += Math.sin(this.yaw) * this.shiftZ; base.z += Math.cos(this.yaw) * this.shiftZ; }
    if (this.swayX) { base.x += Math.cos(this.yaw) * this.swayX; base.z -= Math.sin(this.yaw) * this.swayX; }      // (the hips over the foot that's down: gait.js)
    this.defs.forEach((d, i) => {     // parents always come first in defs
      const o = out[i];
      o.q.copy(this.yawQ).multiply(this.pose[d.name]);
      if (!d.parent) _v.copy(d.a).applyQuaternion(this.yawQ).add(base);
      else {
        const pi = this.defs.indexOf(this.parts[d.parent].def), pd = this.defs[pi];
        this.shoulderA(d, out[pi].q, o.q, _v).sub(pd.center).applyQuaternion(out[pi].q).add(out[pi].p);
      }
      o.p.copy(d.center).sub(d.a).applyQuaternion(o.q).add(_v);
    });
    return out;
  }

  // Spawn / teleport: stand at (x, z) facing yaw, animated.
  placeAt(x, z, yaw) {
    this.yaw = yaw; this.root.set(x, 0, z); this._lastP = null; this.constrainForget && this.constrainForget();
    this.setMode('anim');
    this.animate(0);
    for (const p of this.list) { p.body.velocity.setZero(); p.body.angularVelocity.setZero(); }
  }

  // Switch between animated (kinematic) and ragdoll (dynamic) bodies.
  setMode(mode, strength = 0) {
    this.strength = mode === 'ragdoll' ? strength : 0; if (this.fall) { this.fall.on = false; if (this.stopsOn) { this.stopsOn = false; for (const j of this.joints) j.stop.enabled = false; } }
    if (mode === this.mode) { this.stir(); return; } this.resting = false; if (this.lay) { this.lay = null; this.damp(0); }      // (knocked down again as it lay: limp again, or the speed it's given would slide it off for good)
    const dyn = mode === 'ragdoll'; if (dyn) { this._lastP = null; this.fkReady = false; this.intoRoom(); if (this.physics.soon) this.physics.soon(); }
    for (const p of this.list) {
      const b = p.body;
      b.type = dyn ? CANNON.Body.DYNAMIC : CANNON.Body.KINEMATIC;
      if (!dyn) { b.velocity.setZero(); b.angularVelocity.setZero(); }
      b.updateSolveMassProperties(); b.wakeUp();
    }
    if (mode === 'blend') {
      this.list.forEach((p, i) => { const b = p.body; this._from[i].p.set(b.position.x, b.position.y, b.position.z); this._from[i].q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); });
      this.blendT = 0;
      // (how far each part lay off its parent's joint (the physics' joints give a little), faded out as it gets up; and how
      // low the body lay: blendFK)
      const F = this._from, E = this._fromErr || (this._fromErr = this.defs.map(() => new THREE.Vector3()));
      this.defs.forEach((d, i) => { const pi = this.parentIx(i); if (pi < 0) { E[i].set(0, 0, 0); return; }
        this.shoulderA(d, F[pi].q, F[i].q, _v).sub(this.defs[pi].center).applyQuaternion(F[pi].q).add(F[pi].p);
        E[i].copy(F[i].p).sub(_v.add(_v2.copy(d.center).sub(d.a).applyQuaternion(F[i].q))); });
      this._lowFrom = this.lowest(F);
    }
    this.mode = mode; this.syncJoints();
  }

  // Going limp, never inside the room's walls. The physics' walls, floor and ceiling are endless planes (physics.js), and
  // a part that starts past one is pushed back out at ~20x its depth a second, however deep: an animated body that had
  // walked or been put past a wall and went limp there was fired back across the map (0.6m past a wall: 20m, 5m past:
  // 36m at 110m/s, 2.31.428). It starts against the wall instead: the whole body moved back in together, by as far as
  // its furthest part was through, so no joint is pulled apart (nothing moves at all unless a part was through a wall)
  intoRoom() {
    const W = this.physics && this.physics.walls; if (!W) return;
    let lx = Infinity, ly = Infinity, lz = Infinity, hx = -Infinity, hy = -Infinity, hz = -Infinity;
    for (const p of this.list) { const b = p.body; b.updateAABB(); const lo = b.aabb.lowerBound, hi = b.aabb.upperBound;
      if (lo.x < lx) lx = lo.x; if (lo.y < ly) ly = lo.y; if (lo.z < lz) lz = lo.z; if (hi.x > hx) hx = hi.x; if (hi.y > hy) hy = hi.y; if (hi.z > hz) hz = hi.z; }
    const fit = (lo, hi, a, b) => lo < a ? a - lo : hi > b ? Math.max(b - hi, a - lo) : 0;      // (never past the other side: a body taller than the room stays on the floor)
    const dx = fit(lx, hx, W.x0, W.x1), dy = fit(ly, hy, W.y0, W.y1 ?? Infinity), dz = fit(lz, hz, W.z0, W.z1);
    if (!(dx || dy || dz) || !Number.isFinite(dx + dy + dz)) return;
    for (const p of this.list) { const b = p.body; b.position.x += dx; b.position.y += dy; b.position.z += dz;
      for (const o of [b.previousPosition, b.interpolatedPosition]) if (o) { o.x += dx; o.y += dy; o.z += dz; }
      b.aabbNeedsUpdate = true; }
  }

  // Start getting up: stand where the hips landed, facing where the body faces, the way they'd get up from how they lie.
  getUp(duration = 0.9) {
    const pel = this.parts.pelvis.body;
    this.root.set(pel.position.x, 0, pel.position.z);
    // a clear spot to stand on, picked while still on the floor (out of the furniture, even when they were knocked out of a
    // seat); the blend below then carries the body there smoothly, never a jump once they're up
    this.constrainForget && this.constrainForget();
    if (this.constrain) this.constrain(this.root, true);
    // (which way up they are, and so how they get up and which way they'll face: on their back their feet, on their front where
    // their head was: js/falls.js)
    this.via = wayUp(this); this.yaw = this.via.yaw;
    this.blendDur = duration;
    this.setMode('blend');
  }

  // Drive the bodies from the animation (anim / blend modes). Call once per frame.
  animate(dt) {
    armsPosing(this); this.lastDt = dt;      // (a detailed rig's springs step by it: rig.js)
    if (this.mode === 'ragdoll') { if (this.states) this.states.tick(dt); this.frameNo = (this.frameNo || 0) + 1; return; }
    if (this.constrain) this.constrain(this.root, false, true);
    // the legs again from where the body really is now it's moved this frame (gait.js: planted feet stay planted)
    if (this.legIK) this.legIK.late();
    if (this.anim2 && !this.fp) animPost(this, dt);      // (Tommy: jumps eased, arms kept out of his torso: js/tommyanim.js)
    jointRules(this);      // (nobody's knee, ankle, back or neck past what a real one does: js/jointrules.js)
    this.frameNo = (this.frameNo || 0) + 1;
    const fk = this.computeFK(this._fk);
    let k = 1;
    if (this.mode === 'blend') {
      this.blendT += dt;
      const t = Math.min(1, this.blendT / this.blendDur);
      k = t * t * (3 - 2 * t);
    }
    const last = this._lastP || (this._lastP = this.list.map(() => null)); this.fkReady = true;
    const B = k < 1 ? this.blendFK(fk, k) : fk;
    this.list.forEach((p, i) => {
      const b = p.body;
      const P = B[i].p, Q = B[i].q;
      // its speed is how far the ANIMATION moved it since last frame, never measured from where the body is now: the physics
      // step carries a moving body on past its spot, and measuring from there fed back on itself (an arm overshooting further
      // each frame, then swinging metres either side of the body; worst at a headset's 72/90 frames a second)
      const L = last[i];
      if (dt > 0 && L && L.distanceToSquared(P) < 1) b.velocity.set((P.x - L.x) / dt, (P.y - L.y) / dt, (P.z - L.z) / dt); else b.velocity.set(0, 0, 0);
      (last[i] || (last[i] = P.clone())).copy(P);
      b.position.set(P.x, P.y, P.z);
      b.quaternion.set(Q.x, Q.y, Q.z, Q.w);
      b.angularVelocity.setZero();
    });
    if (this.mode === 'blend' && k >= 1) { this.via = null; this.setMode('anim'); }
  }

  // GETTING UP (blend mode, k 0..1): the body moves as one. Each part turns from how it lay to the pose at its own joint
  // (how it's bent from its parent, so a knee or an elbow only ever bends between the two), and hangs off its parent's
  // joint; the hips go straight from where they lay to where they stand. Each part used to slide from where it lay to
  // where it stands on its own: halfway up the joints were 13-20cm apart (the head off the neck, the arms off the
  // shoulders, the skin stretched between). Lifted if need be, so its lowest point never goes under the line from how
  // low it lay to how low it stands (the legs swinging down under a body coming up went through the floor)
  blendFK(fk, k) {
    const D = this.defs, F = this._from, E = this._fromErr, B = this._bl || (this._bl = D.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })));
    // (by way of the shapes a person gets up through from there: sat up, or hands and knees, or up on a hand, then a crouch: js/falls.js wayUp)
    const V = this.via, t = V ? Math.min(1, this.blendT / this.blendDur) : 0, v = V ? upFirst(t) : 0, w = V ? upNext(t) : 0;
    for (let i = 0; i < D.length; i++) { const d = D[i], o = B[i], pi = this.parentIx(i);
      if (pi < 0) { o.q.copy(F[i].q).slerp(fk[i].q, k); if (v > 0) o.q.slerp(V.a.q[i], v); if (w > 0) o.q.slerp(V.b.q[i], w); o.p.copy(F[i].p).lerp(fk[i].p, k); continue; }
      _q.copy(F[pi].q).invert().multiply(F[i].q); _q2.copy(fk[pi].q).invert().multiply(fk[i].q); _q.slerp(_q2, k); if (v > 0 && V.a.has[i]) _q.slerp(V.a.q[i], v); if (w > 0 && V.b.has[i]) _q.slerp(V.b.q[i], w);
      o.q.copy(B[pi].q).multiply(_q);
      this.shoulderA(d, B[pi].q, o.q, _v).sub(D[pi].center).applyQuaternion(B[pi].q).add(B[pi].p);
      o.p.copy(d.center).sub(d.a).applyQuaternion(o.q).add(_v);
      if (E) o.p.addScaledVector(E[i], 1 - k);
    }
    const lo = this.lowest(B), ref = this._lowFrom + (this.lowest(fk) - this._lowFrom) * k;
    if (isFinite(ref) && (lo < ref || V)) for (const o of B) o.p.y += ref - lo;      // (down onto it too: on their hands and knees their hips aren't as high as halfway to stood)
    return B;
  }
  parentIx(i) { const d = this.defs[i]; return d._pi ?? (d._pi = d.parent ? this.defs.indexOf(this.parts[d.parent].def) : -1); }
  // the lowest end of any bone, for these places of the parts ([{ p, q }] in defs' order)
  lowest(T) { let lo = Infinity; this.defs.forEach((d, i) => { for (const e of [d.a, d.b]) lo = Math.min(lo, _v2.copy(e).sub(d.center).applyQuaternion(T[i].q).y + T[i].p.y); }); return lo; }

  // Helper: target local rotation that points a limb (bind direction) along dir.
  aim(name, x, y, z) {
    const d = this.parts[name].def;
    _v.set(x, y, z).normalize();
    this.pose[name].setFromUnitVectors(d.dir, _v);
  }

  // ---- ragdoll mode: joint limits every substep, plus weak flailing muscles when held ----
  control() {
    if (this.mode !== 'ragdoll' || this.resting) return;
    this.yawQ.setFromAxisAngle(Y_AXIS, this.yaw);
    this.limits();
    // (the arms' joints with the girdle, as it moves)
    if (this.girdle) for (const j of this.joints) { if (!this.girdle.sc[j.def.name]) continue; const a = j.A.quaternion, b = j.B.quaternion, c = this.parts.chest.def.center;
      this.shoulderA(j.def, _gq2.set(a.x, a.y, a.z, a.w), _q.set(b.x, b.y, b.z, b.w), _v); j.c.pivotA.set(_v.x - c.x, _v.y - c.y, _v.z - c.z); }
    if (this.anim2 && !this.fp && !(this.lay && this.lay.calm >= 1)) selfContact(this);      // (Tommy limp: his arms land against his torso, not through it)
    const s = this.strength;
    if (s <= 0.001) return;
    for (const p of this.list) {
      const b = p.body;
      if (p.grabbed) continue;
      _q.copy(this.yawQ).multiply(this.pose[p.name]);
      _q2.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert();
      _q.multiply(_q2);
      if (_q.w < 0) { _q.x = -_q.x; _q.y = -_q.y; _q.z = -_q.z; _q.w = -_q.w; }
      const sinHalf = Math.sqrt(_q.x * _q.x + _q.y * _q.y + _q.z * _q.z);
      const ang = 2 * Math.atan2(sinHalf, _q.w);
      let tx = 0, ty = 0, tz = 0;
      if (sinHalf > 1e-5) { const f = ang * 12 / sinHalf; tx = _q.x * f; ty = _q.y * f; tz = _q.z * f; }
      const w = b.angularVelocity, k = 0.3 * s;
      w.x += (tx - w.x) * k; w.y += (ty - w.y) * k; w.z += (tz - w.z) * k;
    }
  }

  // the bone (a driver) a skin index stands for: a detailed rig's skin bones each belong to one (rig.js)
  coarseOf(b) { const c = this.rig && this.rig.coarse; return c ? c[b] : b; }
  sync() {
    if (!this.bones) return; if (this.resting) { if (this.restDrawn) return; this.restDrawn = true; }
    // (thrown about by the physics: drawn between its last two steps, as far as the frame is into the next (physics.js
    // alpha), so it moves as smoothly as the frames come, not in the steps' 1, 2, 1, 2 a frame)
    const a = this.mode === 'ragdoll' ? Math.min(1, Math.max(0, this.physics.alpha || 0)) : 1;
    this.list.forEach((p, i) => {
      const b = p.body, bone = this.bones[i], P0 = b.previousPosition, Q0 = b.previousQuaternion;
      if (a < 1 && P0 && Q0 && P0.distanceTo(b.position) < 0.5) {
        bone.position.set(P0.x + (b.position.x - P0.x) * a, P0.y + (b.position.y - P0.y) * a, P0.z + (b.position.z - P0.z) * a);
        _sq.set(Q0.x, Q0.y, Q0.z, Q0.w); bone.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); bone.quaternion.copy(_sq.slerp(bone.quaternion, a));
      } else { bone.position.set(b.position.x, b.position.y, b.position.z); bone.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); }
      bone.scale.setScalar(1);
    });
    // getting fatter (players in multiplayer, as they go up the stages): the belly and waist swell, mostly forwards,
    // the hips and thighs thicken; 0 = as they are, 1 = the biggest
    // (plus a wobble when a heavy body lands on each step: gait.js)
    const fatNow = Math.max(0, (this.fat || 0) * (1 + (this.jiggle || 0)));
    if (this.mesh && this.mesh.morphTargetInfluences) this.mesh.morphTargetInfluences[0] = fatNow;
    if (this.uniform && this.uniform.morphTargetInfluences) this.uniform.morphTargetInfluences[0] = fatNow;     // (the belly: see addBellyMorph)
    if (this.fat > 0.001) for (const name of ['uLegL', 'uLegR']) { const part = this.parts[name]; if (!part) continue; const k = 1 + 0.22 * this.fat; this.bones[this.list.indexOf(part)].scale.set(k, 1, k); }   // thicker thighs
    if (this.hideHead) { const hb = this.bones[this.list.indexOf(this.parts.head)]; hb && hb.scale.setScalar(0.001); }   // (your own body, seen from inside your head)
    // (a head swollen up, an emote's gag (Noah's ONE BITE): bigger from his chin up. headBig: 1 as it is; never the head you look out of)
    else if (this.headBig && this.headBig !== 1) { const p = this.parts.head, hb = this.bones[this.list.indexOf(p)]; if (hb) { hb.scale.setScalar(this.headBig); hb.position.add(_hp.copy(p.def.center).sub(p.def.a).setY(p.def.center.y - p.def.a.y + 0.08).multiplyScalar(this.headBig - 1).applyQuaternion(hb.quaternion)); } }
    // a limb that's come off (an emote): it shrinks away into the joint it hung from, leaving a stump
    if (this.partHide) for (const name in this.partHide) { if (!this.partHide[name]) continue; const part = this.parts[name], bone = part && this.bones[this.list.indexOf(part)]; if (!bone) continue;
      const b = part.body, c = part.def.center, a = part.def.a;
      _hm.compose(_hp.set(b.position.x, b.position.y, b.position.z), _hq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), _hs.set(1, 1, 1)).multiply(_hm2.makeTranslation(-c.x, -c.y, -c.z))
        .multiply(_hm3.makeTranslation(a.x, a.y, a.z).multiply(_pmR.makeScale(0.001, 0.001, 0.001)).multiply(_pmT.makeTranslation(-a.x, -a.y, -a.z))).multiply(_hm2.makeTranslation(c.x, c.y, c.z));
      _hm.decompose(bone.position, bone.quaternion, bone.scale); }
    // (anything held: the wrist and forearm turned to keep it upright, or to bring it to the mouth: grips.js)
    // (an emote's hand shapes, on his own hands: js/anatomy.js poseHand, the forearms' final turns known by now)
    if (this.handsPre) this.handsPre(this);
    if (this.holds) holdsPre(this, Math.min(1 / 15, Math.max(0, this.lastDt || 1 / 60)));
    // (whoever posed them: both arms inside what a real one does, js/joints.js)
    armsWithin(this);
    // the hands (and their fingers) ride on the forearms, turned at the wrist and curled at the knuckles as posed
    if (this.extraBones) this.extraBones.forEach((eb, j) => {
      const bone = this.bones[this.defs.length + j]; if (!bone) return; const b = this.parts[eb.name].body, c = this.parts[eb.name].def.center, ax = this.handAxes && this.handAxes[eb.name], hp = this.handPose && this.handPose[eb.name];
      _hm.compose(_hp.set(b.position.x, b.position.y, b.position.z), _hq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), _hs.set(1, 1, 1)).multiply(_hm2.makeTranslation(-c.x, -c.y, -c.z));
      // a foot: turned at the ankle (gait.js keeps it flat on the floor, rolls it heel to toe); gone with its leg if that's gone
      if (eb.kind === 'foot') { const fa = this.footAxes[eb.name], fp = this.footPose[eb.name];
        if (fp && fp.q.w < 0.99999) _hm.multiply(pivotM(fa.ankle, fp.q));
        if (this.partHide && this.partHide[eb.name]) { const w = this.parts[eb.name].def.a; _hm.multiply(_hm3.makeTranslation(w.x, w.y, w.z).multiply(_pmR.makeScale(0.001, 0.001, 0.001)).multiply(_pmT.makeTranslation(-w.x, -w.y, -w.z))); }
        _hm.multiply(_hm2.makeTranslation(c.x, c.y, c.z)); _hm.decompose(bone.position, bone.quaternion, bone.scale); return; }
      if (ax && hp) { const A = armLive(this, eb.name);
        if (A) _hm.compose(_hp.set(A.pw[0], A.pw[1], A.pw[2]), _hq.set(A.qh[0], A.qh[1], A.qh[2], A.qh[3]), _hs.set(1, 1, 1)).multiply(_hm2.makeTranslation(-ax.wrist.x, -ax.wrist.y, -ax.wrist.z));
        else if (hp.q.w < 0.99999) _hm.multiply(pivotM(ax.wrist, hp.q));
        const curl = this.digits ? 0 : eb.kind === 'fingers' ? hp.curl : eb.kind === 'middle' ? hp.mid : 0;      // (a rig's digits bend at their own joints: rig.js)
        if (curl) _hm.multiply(pivotM(ax.knuckle, _hq2.setFromAxisAngle(ax.width, curl * 1.55 * ax.curlSign)));
      }
      // a hand that's hidden (a gesture hand stands in for it) shrinks away into the wrist, not the middle of the arm
      if (this.handHide[eb.name]) { const w = ax ? ax.wrist : this.parts[eb.name].def.b; _hm.multiply(_hm3.makeTranslation(w.x, w.y, w.z).multiply(_pmR.makeScale(0.001, 0.001, 0.001)).multiply(_pmT.makeTranslation(-w.x, -w.y, -w.z))); }
      _hm.multiply(_hm2.makeTranslation(c.x, c.y, c.z)); _hm.decompose(bone.position, bone.quaternion, bone.scale);
    });
    if (this.rig) syncRig(this);      // (the rig's own bones: spine, neck, twists, toes, and a detailed rig's skin bones)
    this.applyScale();
    if (this.rig) rigWorld(this);
    if (this.holds) holdsPost(this);      // (and the things in the hands, on them)
    this.cullBounds();
  }
  // only drawn while it's in view: each frame, a ball round where the body really is (from its parts, with room for the
  // flesh, the belly and the hands), so the graphics chip can skip a character behind you or out of the way. Characters
  // used to be drawn wherever they were (an animated body's own bounds don't move with it): with twelve players, every
  // phone drew all eleven others every frame, looking at them or not. Nothing in view looks any different
  cullBounds() {
    if (!this.mesh || !this.list.length) return;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const p of this.list) { const q = p.body.position; if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; if (q.z < z0) z0 = q.z; if (q.z > z1) z1 = q.z; }
    const S = this._cs || (this._cs = new THREE.Sphere()); S.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    let r = 0; for (const p of this.list) r = Math.max(r, S.center.distanceTo(p.body.position));
    S.radius = r + 0.5 * (this.height / 1.68) * (1 + Math.max(0, this.fat || 0));
    if (!Number.isFinite(S.radius) || !Number.isFinite(S.center.x)) { S.center.set(0, 0, 0); S.radius = 1e6; }      // (never hidden by a bad number)
    if (!this._skin || this._skinN !== this.group.children.length) { this._skinN = this.group.children.length; this._skin = []; this.group.traverse(o => { if (o.isSkinnedMesh) this._skin.push(o); }); }
    for (const m of this._skin) { m.boundingSphere = S; m.frustumCulled = true; }
  }
  // how big the body is drawn, around where it stands: bulk (a player's stage in multiplayer: taller and much wider)
  // times an emote's stretch (tall and thin...)
  applyScale() {
    const g = this.group; if (!g) return; const B = this.bulk, S = this.stretchS, W = (B ? B.w : 1) * (S ? S[0] : 1), H = (B ? B.h : 1) * (S ? S[1] : 1);
    if (W === 1 && H === 1) { if (g.scale.x !== 1 || g.scale.y !== 1) { g.scale.set(1, 1, 1); g.position.set(0, 0, 0); } return; }
    g.scale.set(W, H, W); g.position.set(this.root.x * (1 - W), 0, this.root.z * (1 - W));
  }
  // a world point on the body (from the physics) moved to where it's drawn when the body is drawn bigger
  drawn(v) { const g = this.group; if (!g || (g.scale.x === 1 && g.scale.y === 1)) return v; v.x = this.root.x + (v.x - this.root.x) * g.scale.x; v.y *= g.scale.y; v.z = this.root.z + (v.z - this.root.z) * g.scale.z; return v; }
  // the wrist (where the hand starts) and the way the forearm points, in the world
  wrist(name, out, dirOut) {
    const p = this.parts[name], d = p.def, b = p.body; _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    dirOut.copy(d.dir).applyQuaternion(_q).normalize();
    return this.tip(name, out).addScaledVector(dirOut, -(this.handLen || 0.165 * this.height / 1.68));
  }

  // ---- queries ----
  pos(name, out) { const b = this.parts[name].body.position; return out.set(b.x, b.y, b.z); }
  animPos(name, out) { const i = this.list.indexOf(this.parts[name]), L = this._lastP && this._lastP[i]; if (this.fkReady && L) return out.copy(L); return this.pos(name, out); }
  animQuat(name, out) { const i = this.list.indexOf(this.parts[name]), T = this.mode === 'blend' && this._bl ? this._bl : this._fk; if (this.fkReady && T && T[i]) return out.copy(T[i].q); return this.partQuat(name, out); }      // (getting up: as drawn, blendFK)
  vel(name, out) { const b = this.parts[name].body.velocity; return out.set(b.x, b.y, b.z); }
  // world point at the end of a limb (e.g. the hand)
  tip(name, out) {
    const p = this.parts[name], d = p.def, b = p.body;
    out.copy(d.b).sub(d.center);
    _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    return out.applyQuaternion(_q).add(_v2.set(b.position.x, b.position.y, b.position.z));
  }
  upright() { const q = this.parts.chest.body.quaternion; _q.set(q.x, q.y, q.z, q.w); return _v.set(0, 1, 0).applyQuaternion(_q).y; }
  speed() { const v = this.parts.chest.body.velocity; return Math.hypot(v.x, v.y, v.z); }

  // Nearest body part to a point (within its own size + extra).
  nearestPart(point, extra = 0) {
    let best = null, bd = Infinity;
    for (const p of this.list) {
      const b = p.body.position;
      const d = Math.hypot(point.x - b.x, point.y - b.y, point.z - b.z) - p.radius - extra;
      if (d < 0 && d < bd) { bd = d; best = p; }
    }
    return best;
  }

  hit(part, point, impulse) {
    if (this.mode !== 'ragdoll') return; this.stir(); if (this.fall && this.fall.land >= 0) this.fall.on = false;      // (hit again as they lie: limp, not held still)
    const b = part.body;
    _cv.set(impulse.x, impulse.y, impulse.z);
    _cv2.set(point.x - b.position.x, point.y - b.position.y, point.z - b.position.z);
    b.applyImpulse(_cv, _cv2);
  }

  // Push the whole body (e.g. a big launch)
  shove(vx, vy, vz) { this.stir(); if (this.fall && this.fall.land >= 0) this.fall.on = false; for (const p of this.list) { p.body.velocity.x += vx; p.body.velocity.y += vy; p.body.velocity.z += vz; } }

  // A LIMP BODY THAT STAYS WHERE IT FELL (the dead in Search & Destroy, down till the next round: snd.js fall). It falls as it
  // always did. Once its middle has come to rest (or three seconds on) what's left of its movement is damped away over a
  // second (in a corner or a heap the arms could go on flapping all round), and as soon as no part of it moves it's left as it lies:
  // out of the physics (joints and contacts with the floor: five of the dead were about a third of a guest's frame, till the
  // round ended), and drawn from the skin it has, not worked out again every frame. A hit or a shove stirs it, and
  // getting up (setMode) ends it. Asked each frame by whoever wants it
  restWhenStill(dt) {
    if (this.mode !== 'ragdoll' || this.resting) return;
    const L = this.lay || (this.lay = { t: 0, next: 0, calm: 0, full: 0, at: null }); L.t += dt;
    if (L.calm > 0 && L.calm < 1) { L.calm = Math.min(1, L.calm + dt); this.damp(L.calm); }
    if ((L.next += dt) < 0.5) return; L.next = 0;
    const was = L.at; L.at = this.list.map(p => { const a = p.body.position, q = p.body.quaternion; return [a.x, a.y, a.z, q.x, q.y, q.z, q.w]; }); if (!was) return;
    let all = 0, mid = 0, turn = 1; L.at.forEach((n, i) => { const o = was[i], d = Math.hypot(n[0] - o[0], n[1] - o[1], n[2] - o[2]), k = this.list[i].name; if (d > all) all = d; if ((k === 'pelvis' || k === 'chest') && d > mid) mid = d; turn = Math.min(turn, Math.abs(n[3] * o[3] + n[4] * o[4] + n[5] * o[5] + n[6] * o[6])); });
    const v = this.parts.pelvis.body.velocity, slow = Math.hypot(v.x, v.y, v.z) < 1; if (!L.calm && slow && (mid < 0.05 || (L.t >= 3 && mid < 0.5))) L.calm = 0.01;      // (slow: not at the top of a throw)
    if (L.calm >= 1) L.full += 0.5;
    if (!(slow && all < 0.01 && turn > 0.9994) && !(L.full && all < 0.03) && L.full < 2) return;      // (a centimetre and four degrees in half a second; quietened down, three centimetres; two seconds of that at the most)
    this.restNow();
  }
  restNow() { this.lay = this.lay || { t: 0, next: 0, calm: 1, full: 0, at: null }; this.resting = true; this.restDrawn = false; this.limp(false); }
  stir() { if (!this.lay) return; const up = this.resting; this.resting = false; this.lay = null; this.damp(0); if (up) this.limp(true); }
  damp(k) { for (const p of this.list) { p.body.linearDamping = 0.08 + (0.9999 - 0.08) * k; p.body.angularDamping = 0.45 + (0.9999 - 0.45) * k; } }      // (k 0: as made, buildBodies)
  limp(on) {
    for (const p of this.list) { const b = p.body; b.type = on ? CANNON.Body.DYNAMIC : CANNON.Body.KINEMATIC; b.velocity.setZero(); b.angularVelocity.setZero(); b.previousPosition.copy(b.position); b.previousQuaternion.copy(b.quaternion); b.updateSolveMassProperties(); }
    this.syncJoints();
  }
}

function closestOnSeg(p, a, b, out) {
  out.subVectors(b, a);
  const l2 = out.lengthSq();
  const t = l2 > 0 ? Math.max(0, Math.min(1, _v2.subVectors(p, a).dot(out) / l2)) : 0;
  return out.multiplyScalar(t).add(a);
}

function segDist(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const apx = p.x - a.x, apy = p.y - a.y, apz = p.z - a.z;
  const l2 = abx * abx + aby * aby + abz * abz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / l2)) : 0;
  const dx = apx - abx * t, dy = apy - aby * t, dz = apz - abz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// ---- Lidl uniform badges ----
const UNIFORM_TEX = {
  _logo: null,
  logo() {
    if (this._logo) return this._logo;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffd400'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill();
    g.strokeStyle = '#e53935'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.stroke();
    g.fillStyle = '#1e4ea8'; g.font = '900 38px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Lidl', 64, 67);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (this._logo = t);
  },
  name(nm) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, 256, 26);
    g.fillStyle = '#ffd400'; g.font = '900 20px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIDL', 128, 14);
    g.fillStyle = '#111'; g.font = '900 40px Arial, sans-serif'; g.fillText((nm || 'STAFF').toUpperCase(), 128, 62);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
};
