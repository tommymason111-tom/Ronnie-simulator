// THE LOBBY'S PEOPLE, LIVE (js/lobbyui.js: the home screen and the locker). The game's own bodies: the same models, skins,
// standing and walking, and the same emotes with their props, words and sounds (squad.js, tommy.js, ragdoll.js, emotes.js).
// A picture of them (assets/home s_*) only stands in for the moment a model takes to arrive.
//
//   const S = makeStage(canvas, { word, lost, pic })     word(id, text): something said in an emote; lost(): the phone took the graphics away;
//                                                   pic(ch): the address of their picture (whoever's model isn't up is drawn as that while there's scenery about)
//   S.set([{ id, ch, x, y, k, z, hide }], ms)       who's here: feet at x, y (CSS pixels from the canvas's top left), k pixels a metre,
//                                                   z further = nearer. ms: walk there over this long (from: { x, y } for somebody new)
//   S.play(id, emote, { vol, done }) / S.stop(id) / S.playing(id)
//   S.turn(id, yaw) / S.yaw(id) / S.spin(id, from)  turned by a finger; round once and back to the front
//   S.knock(id, side)                               a slight hit, and straight back
//   S.ready(id), S.onReady(f)                       their model's up, so their picture can go
//   S.set([{ id, ch, x, y, k, z, v }], ms)          who's in, their feet (x, y) and size (k: pixels a metre) on the page, and v: where the camera is from them
//                                                   ({ X across, d off, h up: metres, p: radians down}: js/lobbyfit.js high), or null: straight in front, as with four or fewer
//   S.plates([{ i, x, y, k, z, big, who, dom, v }], ms)   what they stand on (js/lobbyplate.js): i: which place, x, y: its middle, k: pixels a metre, big: yours, who: whose it is
//                                                   ('' for one that's waiting for somebody: its lights are off till they've stepped up), dom: the page is showing a picture of it for now, v: as above
//   S.plated                                        they can be drawn: the pictures of the empty ones can go (told: onReady('plates'))
//   S.tread(dir, seconds)                          the street's sliding past: everybody walks on the spot
//   S.head(id)                                      the middle of their head, now: { x, y, k } (CSS pixels, and pixels a metre)
//   S.behind([{ x, y, w, h }])                      boxes on the page an emote's scenery goes behind (the INVITE boxes), CSS pixels
//   S.size(w, h, ratio), S.pause(), S.resume(), S.dispose()
//   await S.lend(taken)                             nobody on show: another page draws with this renderer (js/roomlight.js onLoan; the locker's GUN CAMOS), or null.
//   S.rest(on)                                      a whole page of the menus is over them: nothing's moved or drawn till it's shut, and they're there the moment it is
//   S.recall()                                      wanted back, this moment: taken() lets go of what it drew, and the canvas is as it was (resume and dispose do it too)
//
// NOBODY'S EVER COVERED BY SOMEBODY ELSE'S EMOTE. Its scenery (Ben's plane, Harry's van, a goal, a wall of trophies: anything big,
// or that's left their hands) is drawn behind everybody, however many are in and however many are at it at once, but still right with the
// person doing it: Ben goes up his steps and is hidden once he's inside. The chip's stencil does it, with no second picture: each
// person's body leaves their number behind, and scenery is only drawn where there's nobody, or its own person (people, below).
//
// Everybody stands in a scene of their own, in the middle of an empty floor (so nothing in the body or emote code has to know
// it's on a menu), and each is drawn onto the one canvas through a camera of their own, the furthest back first. One graphics
// context for everyone, given back before a game loads (menu.js go, LobbyUI.away). The models fetched stay in ragdoll.js's
// cache, where the game finds them. Their skins are copied for this renderer, never sent up from the game's own: a skin's spare
// copy goes with the first renderer that takes it, and whoever came second drew that person as a black shape (own, below).
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { roomLight, onLoan, shadersIn, offPage, dotIn, letGo as handsOf } from './roomlight.js';
import { settled } from './drawturns.js';
import { turns, after } from './breath.js';
import { SquadMember, SQUAD } from './squad.js';
import { Tommy, TOMMY_DEF } from './tommy.js';
import { modelFor, loadClips } from './rig.js';
import { fetchModel, skinsAgain, SKINS_ON } from './ragdoll.js';
import { EmotePlayer, emoteInfo, CHAR_EMOTES, warmEmotes, isIdle } from './emotes.js';
import { Stand } from './idles.js';      // (how they stand and what they get up to while they wait)
import { forgetWorld } from './physics.js';
import { holdsFile } from './grips.js'; holdsFile();      // (how each of them holds what's in their emotes, from a file: never worked out while you watch)
import { makePlates } from './lobbyplate.js';
import { sfx } from './audio.js';
import { voiceLine, playSong, fadeSong } from './voices.js';

const TALL = 9, UP = 1.55, FAR = 14;      // (each person's window: this many metres square, its middle this far off the floor, seen from this far off. Room for a jump, a flag, Harry's van)
const ROOM = { bounds: { x0: -50, x1: 50, y0: 0, y1: 6, z0: -50, z1: 50 }, blockers: [], tables: [], seats: [], spawns: [[0, 0, 0]], tommySpots: [new THREE.Vector2(0, 0)] };
const ARM = 7;      // (how fast an idle may turn an arm, radians a second)
const TIP = Math.asin(window.LobbyFit ? window.LobbyFit.PLATE.lean : 0.17), DOWN = { X: 0, h: FAR * Math.sin(TIP), d: FAR * Math.cos(TIP), p: TIP };      // (a plate's camera: far enough up to see the top of it)
const LOW = { X: 0, h: UP, d: FAR, p: 0 };      // (the camera from somebody when it's straight in front)
const lerp = THREE.MathUtils.lerp, ease = (t) => 1 - Math.pow(1 - t, 3), who = (ch) => (ch === 'tommy' || SQUAD[ch] ? ch : 'ronnie');

// their model fetched and unpacked before the lobby opens
// (a picture's on the chip: its spare copy goes. Made out here, holding the picture and its size and nothing else: made in the stage, it held the whole
// stage, and the numbers it was copied from, for as long as memory.js had the picture noted, which is till a game's running: tests/lobbyheld.test.mjs)
const sentUp = (n, width, height) => () => { n.source.data = { data: null, width, height }; };
export const ahead = (ch) => { loadClips(); return fetchModel(modelFor(who(ch) === 'tommy' ? TOMMY_DEF : SQUAD[who(ch)]).url).catch(() => {}); };
export const emoteOf = (ch, i) => ((CHAR_EMOTES[ch] || [])[i] || {}).id;

export function makeStage(canvas, { word = () => {}, lost = () => {}, pic = null } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });      // (stencil: it shares the depth buffer's own 32 bits, so it costs nothing)
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.autoClear = false; r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;      // (only the locker's own person, and its guns, have a light that casts: shade())
  let envRT = null, loan = null; const glow = roomLight(r, () => dead).then(e => { envRT = e; }).catch(e => console.warn('lobby3d: no light', e));      // (nobody's made or drawn till it's there and the chip's done: the first picture on a cold phone stood the page still, 4 s of it on a slow machine)
  // (how this renderer lets go of a picture: found from a tiny one of its own. A skin's own dispose() would take it off the game's renderer too)
  const probe = new THREE.DataTexture(new Uint8Array(4), 1, 1); probe.needsUpdate = true; r.initTexture(probe); const letGo = (probe._listeners && probe._listeners.dispose || [])[0]; probe.dispose();
  const world = new CANNON.World(), men = new Map(), queue = []; let W = 1, H = 1, on = false, raf = 0, last = 0, dead = false, busy = false, ours = new Map(), told = () => {}, moved = () => {}, boxes = [], tread = null, resting = false;
  const onLost = (e) => { e.preventDefault(); if (!dead) lost(); }; canvas.addEventListener('webglcontextlost', onLost);

  // ---- the plates: one of each kind in a scene of its own, drawn once for everybody who has one
  const pads = new Map(), calm = !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; let plates = null;
  glow.then(async () => {
    if (dead || !envRT) return; const gone = () => dead, P = makePlates(), turn = turns(); for (const b of [1, 0]) { const sc = P.scene(b); light(sc); sc.environmentIntensity = 0.85; for (const o of sc.children) if (o.isDirectionalLight) o.intensity *= 0.8; }
    try { for (const t of P.textures) { await turn(true); if (dead) return P.dispose(); r.initTexture(t); } for (const b of [1, 0]) { await after('their car'); if (dead) return P.dispose(); P.set(b, { lit: 1, foot: 1 }); await shadersIn(r, P.scene(b), upCam, gone); } } catch (e) { console.warn('lobby3d: plates', e); } if (dead) return P.dispose();
    plates = P; told('plates');
  });
  function stepPad(q, dt) {
    if (q.go) { const f = q.go, t = Math.min(1, (f.t += dt) / f.s), e = ease(t); for (const k of ['x', 'y', 'k']) q[k] = lerp(f[k], f.to[k], e); if (f.w !== f.to.w) q.w = t >= 1 ? f.to.w : { X: lerp(f.w.X, f.to.w.X, e), h: lerp(f.w.h, f.to.w.h, e), d: lerp(f.w.d, f.to.w.d, e), p: lerp(f.w.p, f.to.w.p, e) }; if (t >= 1) q.go = null; }
    const m = q.who && men.get(q.who), on = !m || !m.up ? (q.who && q.dom ? 1 : 0) : Math.max(0, 1 - Math.abs(m.x - q.x) / (0.5 * q.k)); q.foot = on; q.lit += Math.max(-dt * 2.5, Math.min(dt * 2.5, (on > 0.5 ? 1 : 0) - q.lit)); if (q.dom) q.lit = 1;
  }
  function drawPad(q, now, mark = 0) { plates.set(q.big, { lit: q.lit, foot: q.foot, t: calm ? 0 : now / 1000, mark }); r.clearDepth(); r.render(plates.scene(q.big), aim(q, q.w, upCam, upCam)); }

  function light(sc) {      // a key from the front, a warm edge from the pub's windows and a blue one from the night
    const add = (l, x, y, z) => { l.position.set(x, y, z); sc.add(l); if (l.target) sc.add(l.target); };
    add(new THREE.HemisphereLight(0xfff4e8, 0x5a6ab0, 1.25), 0, 1, 0); add(new THREE.DirectionalLight(0xfff1dc, 2.2), 1.2, 2.4, 2.6); add(new THREE.DirectionalLight(0xffc868, 1.7), -2.2, 1.8, -1.8); add(new THREE.DirectionalLight(0x7fa0ff, 1.3), 2.2, 1.5, -1.8);
    sc.environment = envRT.texture; sc.environmentIntensity = 0.32;
  }
  // the one stood in the locker, big and turned by finger: a photographer's light. A warm key from the upper left that casts (under the chin, the arms and the hem, and off their feet onto the
  // plinth), a cool fill that doesn't, and an edge of light down both sides of them (EDGE: gold on the far side, blue on the near one), so they stand off the backdrop. Plus the plinth's polish: mirror()
  const SPOT = ['lock'], shade = (sc) => {
    const [hemi, key, warm, cool] = sc.children.filter(o => o.isLight), c = key.shadow.camera; hemi.intensity = 0.14; hemi.color.set(0xdfe6ff); hemi.groundColor.set(0x6a5a7c); sc.environmentIntensity = 0.1;
    key.color.set(0xfff0dc); key.intensity = 2.8; key.position.set(-2.9, 4.0, 2.5); key.target.position.set(0, 0.95, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 2.6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; key.shadow.intensity = 0.95;
    warm.position.set(2.3, 1.9, -1.5); warm.intensity = 1.8; cool.color.set(0x86a4ff); cool.position.set(2.6, 1.0, 2.4); cool.intensity = 0.24;
    Object.assign(c, { left: -1.25, right: 1.25, top: 1.35, bottom: -1.35, near: 1.5, far: 8 }); c.updateProjectionMatrix();
    const f = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.72, color: 0x2a1204, depthWrite: false })); f.scale.set(0.62, 1, 0.5); f.position.y = 0.003; f.receiveShadow = true; f.name = 'their shadow'; sc.add(f);
    const u = f.userData.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF: { value: [new THREE.Vector4(), new THREE.Vector4()] } }, vertexShader: 'varying vec2 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec2 vP; uniform vec4 uF[2]; void main() { float a = 0.0; for (int i = 0; i < 2; i++) { vec2 d = vP - uF[i].xy; float s = sin(uF[i].z), c = cos(uF[i].z); d = vec2(c * d.x - s * d.y, s * d.x + c * d.y) / vec2(0.085, 0.18); a = max(a, uF[i].w * smoothstep(1.0, 0.25, length(d))); } gl_FragColor = vec4(0.09, 0.035, 0.01, a * 0.8); }' }));
    u.scale.set(1.3, 1, 1.1); u.position.y = 0.004; u.name = 'under their feet'; u.userData.noMirror = true; sc.add(u); return f; };
  const EDGE = `{ vec3 eN = normalize(vNormal), eV = normalize(vViewPosition); float eF = pow(1.0 - clamp(dot(eN, eV), 0.0, 1.0), 2.4), eR = smoothstep(0.22, 0.80, eN.x + eN.y * 0.25), eL = smoothstep(0.15, 0.85, -eN.x + eN.y * 0.15);
    outgoingLight += vec3(1.0, 0.60, 0.20) * 6.2 * eR * eF * (0.24 + 0.6 * diffuseColor.rgb) + vec3(0.30, 0.48, 1.0) * 2.2 * eL * eF * diffuseColor.rgb; }
#include <opaque_fragment>`;
  const casts = (m) => { if (m.floor) m.sc.traverse(o => { if (o.isMesh && o !== m.floor && !o.castShadow) { const q = [].concat(o.material)[0]; if (q && !q.transparent) o.castShadow = o.receiveShadow = true; } }); };
  function build(m) {
    const sc = m.sc = new THREE.Scene(), phys = { world }; light(sc); if (SPOT.includes(m.id)) m.floor = shade(sc); m.cam = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(TALL / 2 / FAR)), 1, 1, 60);
    let c; if (m.ch === 'tommy') { c = new Tommy(sc, ROOM, phys); c.load(); } else c = new SquadMember(sc, ROOM, phys, m.ch, [0, 0, 0], null);
    m.c = c; c.attacks = false; c.mpPuppet = true; c.active = false; c.rag.constrain = null; if (c.prop) { sc.remove(c.prop); c.prop = null; }
    c.rag.placeAt(0, 0, m.yaw); c.rag.turns = turns();      // (put together with the page given a turn between the pieces: a quarter of a second in one go)
    const key = 'lob_' + m.id;
    m.em = new EmotePlayer(c, sc, (txt, at, snd, sid) => { if (snd) sfx(snd, null, 0.8 * m.vol, sid); if (!txt || !at) return; const show = () => word(m.id, txt); if (!voiceLine(m.ch, txt, null, { key: key + txt, pri: 3, vol: m.vol, onStart: show })) show(); },
      () => { playSong(null, key, m.vol); return () => fadeSong(key); }, (l) => word(m.id, l));
    m.em.char = m.ch; m.st = new Stand(m.ch); m.t0 = performance.now();
  }
  // their skin, a copy of their own: off the game's while it still has its spare one, or read again from the model after a game
  async function own(m) {
    const mats = new Set(), g = m.c.rag; g.group.traverse(o => { for (const x of [].concat(o.material || [])) mats.add(x); }); for (const x of [].concat(g.mesh.material)) mats.add(x);
    const SL = ['map', 'emissiveMap', 'normalMap', 'alphaMap'], has = (t) => { const i = t.image; return !!i && t.userData.stand !== 1 && (t.isDataTexture ? !!i.data : Object.getPrototypeOf(i) !== Object.prototype && !(typeof ImageBitmap !== 'undefined' && i instanceof ImageBitmap && !i.width)); }, body = [].concat(g.mesh.material)[0], slot = (t) => (t === body.map ? 'map' : t === body.normalMap ? 'normalMap' : 'alphaMap'), kept = ours.get(m.ch) || {};      // (two of the same person: one skin between them)
    let fresh = null; const made = new Map(), all = [...mats].flatMap(x => SL.map(k => x[k])).filter(t => t && (t === body.map || t === body.normalMap || t === body.alphaMap)); if (all.some(t => !has(t) && !kept[slot(t)])) { fresh = await skinsAgain(modelFor(m.ch === 'tommy' ? TOMMY_DEF : SQUAD[m.ch]).url, () => m.gone); if (!fresh) return; }
    const copy = (t) => { if (!t || !all.includes(t)) return t; let n = made.get(t) || kept[slot(t)]; if (n) return n; const f = has(t) ? t : t === body.map ? fresh.map : t === body.normalMap ? fresh.normalMap : fresh.alphaMap; if (!f) return null;
      const i = f.image; n = f.isDataTexture ? new THREE.DataTexture(i.data, i.width, i.height, f.format, f.type) : new THREE.Texture(i); for (const k of ['colorSpace', 'flipY', 'wrapS', 'wrapT', 'channel', 'magFilter', 'minFilter', 'generateMipmaps', 'rotation', 'anisotropy']) n[k] = f[k]; for (const k of ['offset', 'repeat', 'center']) n[k].copy(f[k]);
      n.userData = { ...t.userData }; n.onUpdate = sentUp(n, i.width, i.height); n.needsUpdate = true; made.set(t, n); kept[slot(t)] = n; return n; };
    const next = [...mats].map(x => [x, SL.map(k => copy(x[k]))]); if (m.gone) return; ours.set(m.ch, kept);
    // (ULTRA's skin and cloth detail is a picture on the game renderer's own chip (quality.js): switched off here)
    for (const [x, T] of next) { SL.forEach((k, i) => { if (x[k] !== T[i]) x[k] = T[i]; }); const f = x.onBeforeCompile, key = 'lob|' + x.customProgramCacheKey(); if (m.floor) { const k2 = key + '|edge'; x.customProgramCacheKey = () => k2; } else x.customProgramCacheKey = () => key; x.onBeforeCompile = function (sh, q) { f.call(this, sh, q); if (m.floor) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', EDGE); if (sh.uniforms.uDetail) { sh.uniforms.uDetail = { value: null }; sh.uniforms.uDetStr = { value: 0 }; } }; x.needsUpdate = true; }
    try { await ahead1(m, new Set(next.flatMap(([, T]) => T))); } catch (e) { console.warn('lobby3d: ahead', m.ch, e); } if (!m.gone) m.skin = 2;
  }
  // their skin and their shaders on the chip, and one dot of them drawn out of sight, before they're ever drawn on the page (js/roomlight.js): their first
  // picture stood the page still for 0.4 s, somebody quick on PLAY saw the lobby stop dead as they turned up
  let off = null, hush = false, drawn = false;      // (hush: no picture of the lobby's while the dot's drawn, or the page would wait for that instead. drawn: there's something on the canvas)
  async function ahead1(m, T) { const gone = () => dead || m.gone, sc = m.sc, cam = m.cam, turn = turns(); casts(m); for (const t of T) if (t) { await turn(true); if (gone()) return; r.initTexture(t); }
    await shadersIn(r, sc, cam, gone); if (gone()) return; hush = true; try { await dotIn(r, sc, cam, off || (off = offPage(true)), gone); } finally { hush = false; } }
  const ahead0 = (yaw) => Math.cos(yaw) > 0.8;      // (facing us, near enough)
  const still = (m) => { if (m && m.em && m.em.active && isIdle(m.em.id)) { m.em.stop(); m.st.wait(); } };      // (one of their own idles put away: they're wanted for something)
  function step(m, dt) {
    const c = m.c, g = c.rag; if (!g.mesh || !g.pose) return; if (!m.skin) { m.skin = 1; own(m).catch((e) => { console.warn('lobby3d', m.ch, e); m.bad = true; told(m.id); }); }
    // where they are on the screen, and how fast that is on their own two feet
    const idl = m.em.active && isIdle(m.em.id); if (idl && (tread || m.go || m.bye || m.sv || m.rnd || !ahead0(m.yaw))) still(m);      // (off somewhere: whatever they were up to is put away)
    let sp = tread && !m.em.active ? tread.dir * 1.5 : 0; if (m.go && m.up) { const f = m.go, t = Math.min(1, (f.t += dt) / f.s), e = f.walk ? t : ease(t), x = m.x; m.x = lerp(f.x, f.to.x, e); m.y = lerp(f.y, f.to.y, e); m.k = lerp(f.k, f.to.k, e); if (f.w !== f.to.w) m.w = t >= 1 ? f.to.w : { X: lerp(f.w.X, f.to.w.X, e), h: lerp(f.w.h, f.to.w.h, e), d: lerp(f.w.d, f.to.w.d, e), p: lerp(f.w.p, f.to.w.p, e) }; sp = (m.x - x) / m.k / dt; if (t >= 1) { m.go = null; if (m.bye) { drop(m); return; } } }
    m.sp = lerp(m.sp, sp, 1 - Math.exp(-dt * 12)); const v = Math.abs(m.sp); m.ww = lerp(m.ww, v > 0.25 ? 1 : 0, 1 - Math.exp(-dt * 9)); if (m.ww < 0.004) m.ww = 0;
    if (m.sv) { m.yaw += m.sv * dt; m.sv *= Math.exp(-dt * 3.2); if (Math.abs(m.sv) < 0.02) m.sv = 0; }      // (let go of mid-turn: carries on a little)
    if (m.rnd) { m.rnd.t = Math.min(1, m.rnd.t + dt / 1.1); m.yaw = lerp(m.rnd.a, m.rnd.b, ease(m.rnd.t)); if (m.rnd.t >= 1) m.rnd = null; }
    m.face = lerp(m.face, v > 0.25 ? Math.sign(m.sp) * 1.15 : 0, 1 - Math.exp(-dt * 8));
    g.root.x = 0; g.root.z = 0; g.yaw = m.yaw + m.face; c.setIdlePose(c.t += dt); if (m.ww) c.walkPose(dt, Math.min(3.4, v), m.ww); g.pose.head.identity();
    // (how they stand: faded out under an emote or a walk, and back in after. One of their own: only stood still, facing us)
    const calm = m.up && !m.em.active && !m.was && !m.ww && !m.go && !tread; m.st.pose(g.pose, dt, calm); if (calm && !m.sv && !m.rnd && ahead0(m.yaw)) { const id = m.st.due(dt); if (id) m.em.start(id); }
    if (m.em.active) m.em.update(m.em.t < 0.1 ? Math.min(0.05, dt) : dt, false); else if (c.flinchDir) c.applyFlinch(dt);
    // (one of their own: no arm turns faster than a real one, so an elbow that has to come round comes round, it doesn't flip across in a frame.
    // Put away halfway: the arms come down, they don't jump)
    if (m.em.active && isIdle(m.em.id)) { const L = m.held || (m.held = {}), on = m.ease === 1; for (const k in g.pose) { const q = g.pose[k], h = L[k]; if (!h) L[k] = q.clone(); else if (on && /Arm/.test(k)) q.copy(h.rotateTowards(q, ARM * dt)); else h.copy(q); } m.ease = 1; }
    else if (m.ease > 0) { m.ease = Math.max(0, m.ease - dt / 0.3); const w = m.ease * m.ease * (3 - 2 * m.ease); for (const k in g.pose) if (m.held[k]) g.pose[k].slerp(m.held[k], w); }
    g.animate(Math.min(0.05, dt)); g.sync(); if (m.em.active) m.em.place(); else if (m.was) { m.was = false; const f = m.done; m.done = null; if (f) f(); }
    c.fx.position.set(0, 0, 0);
    if (!m.up && ++m.n > 2 && m.skin === 2 && (g.clips || performance.now() - m.t0 > 4000)) { m.up = true; told(m.id); }      // (stood properly, not in the pose the model was made in)
  }
  // ---- scenery: what an emote's brought that isn't in their hands or on them. Big (over 40 cm from its middle), or small but gone from
  // reach (a ball kicked off), or puffs and sparkles. Clothes and glasses, a phone, a burger: those stay with the person
  const _b = new THREE.Box3(), _s = new THREE.Sphere(), _p = new THREE.Vector3(), HANDS = ['lArmL', 'lArmR', 'head', 'chest'];
  function size(p) { const u = p.userData; if (u.lobR === undefined || u.lobN !== p.children.length) { u.lobN = p.children.length; let soft = false, worn = false; p.traverse(o => { if (o.isSprite || o.isPoints || o.isInstancedMesh) soft = true; }); worn = !!(p.isSkinnedMesh && p.userData.G); u.lobSoft = soft; u.lobWorn = worn; u.lobR = 0; }
    _b.setFromObject(p); if (_b.isEmpty()) return 0; _b.getBoundingSphere(_s); return _s.radius; }
  function scenery(m) {
    const L = []; if (!m.em.active) return L; const g = m.c.rag, kH = m.em.kH;
    for (const k in m.em.props) { const p = m.em.props[k]; if (!p.visible || p.parent !== m.sc) continue; const R = size(p), u = p.userData; if (u.lobWorn) continue;
      let far = u.lobSoft || R > 0.4 * kH; if (!far && R) { let d = 9; for (const h of HANDS) if (g.parts[h]) d = Math.min(d, g.pos(h, _p).distanceTo(_s.center)); far = d > R + 0.32 * kH; }
      if (far) L.push(p); }
    return L;
  }
  // somebody whose model isn't up is a picture on the page, under all this: while there's scenery about they're drawn in here too, in the
  // very same spot, so it goes behind them as well. (The page has the picture already: nothing's fetched for it)
  const flats = new Map();
  function flat(ch) { let f = flats.get(ch); if (f || !pic) return f; f = { ok: false }; flats.set(ch, f); const im = new Image(); im.onload = () => { if (dead) return; const t = f.tex = new THREE.Texture(im), h = 2.06, w = h * im.naturalWidth / im.naturalHeight; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      f.sc = new THREE.Scene(); f.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.045, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, toneMapped: false })); f.sc.add(f.mesh); f.ok = true; }; im.src = pic(ch); return f; }
  // ---- the camera. Straight in front of each of them, looking at a square of the page round them; or, from higher up, the one the picture
  // of the place was drawn through, the whole page's, and they're stood on its ground. Halfway between while it's going up or coming down:
  // their feet are always where the page says (x, y), k pixels to a metre there
  const straight = (w) => w === LOW || (w.d === FAR && w.h === UP && !w.X && !w.p);
  function eye(at, w) { const cs = Math.cos(w.p), sn = Math.sin(w.p); return { cs, sn, f: at.k * (w.d * cs + w.h * sn), cx: at.x - at.k * w.X, cy: at.y - at.k * (w.h * cs - w.d * sn) }; }
  function seen(at, w, p) { const e = eye(at, w), a = p.y - w.h, b = p.z - w.d, z = -a * e.sn - b * e.cs, k = e.f / z; return { x: e.cx + (p.x + w.X) * k, y: e.cy - (a * e.cs - b * e.sn) * k, k }; }
  function aim(at, w, low, high) {
    if (straight(w)) { const px = TALL * at.k; low.position.set(0, UP, FAR); low.lookAt(0, UP, 0); r.setViewport(at.x - px / 2, H - (at.y - UP * at.k) - px / 2, px, px); return low; }
    const e = eye(at, w), n = 1, q = n / e.f; high.position.set(-w.X, w.h, w.d); high.rotation.set(-w.p, 0, 0); high.projectionMatrix.makePerspective(-e.cx * q, (W - e.cx) * q, e.cy * q, (e.cy - H) * q, n, 90); high.projectionMatrixInverse.copy(high.projectionMatrix).invert(); r.setViewport(0, 0, W, H); return high;
  }
  const upCam = new THREE.PerspectiveCamera();
  const flatCam = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(TALL / 2 / FAR)), 1, 1, 60);
  const see = (o) => { let v = o.material; v = v && [].concat(v); return !!v && v.every(x => x.transparent); };
  // (everybody's own plate is drawn just before they are, and is theirs as far as scenery goes: nobody else's van goes over it)
  // the plinth's polish: whoever's on it again, upside down, only where the plinth's top is, and dim
  const disc = (() => { const sc = new THREE.Scene(), g = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), M = (o) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, ...o })), cut = M({ colorWrite: false }), dim = M({ color: 0, transparent: true, opacity: 0.26, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor }); sc.add(cut, dim); for (const o of [cut, dim]) o.scale.set(0.66, 1, 0.55); return { sc, cut, dim, done() { g.dispose(); cut.material.dispose(); dim.material.dispose(); } }; })();
  function mirror(m, cam) {
    const gl = r.getContext(), st = r.state.buffers.stencil, sc = m.sc, key = sc.children.find(o => o.isLight && o.castShadow), hid = sc.children.filter(o => o.visible && (o === m.floor || o.userData.noMirror)), test = (f, op) => { st.setLocked(false); st.setTest(true); st.setMask(0xff); st.setFunc(f, 77, 0xff); st.setOp(gl.KEEP, gl.KEEP, op); st.setLocked(true); };
    test(gl.ALWAYS, gl.REPLACE); disc.cut.visible = true; disc.dim.visible = false; r.render(disc.sc, cam);
    test(gl.EQUAL, gl.KEEP); for (const o of hid) o.visible = false; key.castShadow = false; sc.scale.y = -1; r.clearDepth(); r.render(sc, cam); sc.scale.y = 1; key.castShadow = true; for (const o of hid) o.visible = true; disc.cut.visible = false; disc.dim.visible = true; r.render(disc.sc, cam);
    test(gl.ALWAYS, gl.ZERO); disc.cut.visible = true; disc.dim.visible = false; r.render(disc.sc, cam); st.setLocked(false); st.setTest(false); sc.updateMatrixWorld(true); r.clearDepth();
  }
  const foot = new THREE.Vector3(), feet = (m) => { const u = m.floor.userData.contact.material.uniforms.uF.value, g = m.c.rag; ['lLegL', 'lLegR'].forEach((k, i) => { const b = g.footBone && g.mesh && g.mesh.skeleton.bones[g.footBone[k]]; if (!b) return u[i].set(0, 0, 0, 0); b.getWorldPosition(foot); u[i].set(foot.x, foot.z + 0.05, 0, Math.max(0, 1 - Math.max(0, foot.y - 0.11) / 0.12)); }); };
  function people(list, now = performance.now()) {
    const L0 = plates ? [...pads.values()].filter(q => !q.dom && !(men.get(q.who) || {}).hide) : [], own = new Map(L0.filter(q => list.some(m => m.id === q.who)).map(q => [q.who, q])), spare = L0.filter(q => !own.has(q.who)).sort((a, b) => a.z - b.z);
    const gl = r.getContext(), st = r.state.buffers.stencil, col = r.state.buffers.color, on = (f, ref, op) => { st.setTest(true); st.setMask(0xff); st.setFunc(f, ref, 0xff); st.setOp(gl.KEEP, gl.KEEP, op); st.setLocked(true); }, off = () => { st.setLocked(false); st.setTest(false); };
    const sets = list.map(m => (m.up && !m.bad ? scenery(m) : [])), any = sets.some(l => l.length); let no = 200;
    if (any && boxes.length) { const k = r.getPixelRatio(); st.setMask(0xff); gl.enable(gl.SCISSOR_TEST); gl.clearStencil(255); for (const b of boxes) { gl.scissor(Math.round(b.x * k), Math.round((H - b.y - b.h) * k), Math.round(b.w * k), Math.round(b.h * k)); gl.clear(gl.STENCIL_BUFFER_BIT); } gl.clearStencil(0); gl.disable(gl.SCISSOR_TEST); }
    const pad = (q) => drawPad(q, now, any ? no - 1 : 0);
    list.forEach((m, i) => {
      while (spare.length && spare[0].z <= m.z) { pad(spare.shift()); no--; } if (own.has(m.id)) pad(own.get(m.id));
      const F = !m.up || m.bad, at = F && m.go ? m.go.to : m, cam = aim(at, at.w || m.w, F ? flatCam : m.cam, upCam), L = sets[i], draw = () => r.render(F ? flat(m.ch).sc : m.sc, cam); r.clearDepth(); if (m.floor && !F) { feet(m); if (!any) mirror(m, cam); } if (!any) { draw(); return; }
      no--; if (!L.length) { on(gl.ALWAYS, no, gl.REPLACE); draw(); off(); return; }
      const set = new Set(L), rest = m.sc.children.filter(o => o.visible && !o.isLight && !set.has(o)), show = (A, v) => { for (const o of A) o.visible = v; };
      // where the scenery is, with nothing drawn yet: so what's inside it or behind it of the person isn't drawn
      const clear = []; for (const p of L) p.traverseVisible(o => { if (o.material && !o.children.length && see(o)) clear.push(o); });
      show(rest, false); show(clear, false); col.setMask(false); col.setLocked(true); draw(); col.setLocked(false); col.setMask(true); show(clear, true); show(rest, true);
      // the person, and what's in their hands
      show(L, false); on(gl.ALWAYS, no, gl.REPLACE); draw(); off(); show(L, true);
      // the scenery, where nobody else is (everyone drawn before this has a higher number; whoever comes after goes on top)
      show(rest, false); on(gl.GEQUAL, no, gl.KEEP); draw(); off(); show(rest, true);
    });
    for (const q of spare) { pad(q); no--; }
  }
  function frame(now) {
    raf = on ? requestAnimationFrame(frame) : 0; if (!on || dead || hush) return; if (!envRT) { last = now; return; }
    const dt = Math.min(0.25, Math.max(0.001, (now - last) / 1000)); last = now;      // (a real quarter of a second, not the game's twentieth: walking in, turning round and emotes take as long on a slow phone as on a quick one)
    const idle = resting && drawn;      // (nobody can see them: only whoever's still on their way is got ready)
    if (queue.length && !busy) { const m = queue.shift(); if (men.get(m.id) === m && !m.gone) { busy = true; try { build(m); } catch (e) { console.warn('lobby3d', m.ch, e); m.bad = true; }
      const wait = () => { if (dead || m.gone || m.bad || m.up || (m.hide && m.c.rag.mesh) || performance.now() - m.t0 > 20000) busy = false; else setTimeout(wait, 60); }; wait(); } }      // (one model at a time: a phone unpacks each in one go. Somebody out of sight is never up: the next one waited 20 s for them, gone to the locker as the lobby opened)
    if (idle && !busy) return; if (tread && (tread.t -= dt) <= 0) tread = null;
    const list = [...men.values()].filter(m => m.c && !m.bad && !m.hide).sort((a, b) => a.z - b.z), up = [];
    for (const m of list) { try { step(m, dt); } catch (e) { console.warn('lobby3d', m.ch, e); m.bad = true; told(m.id); continue; } if (m.up && !m.gone) up.push(m); }
    if (up.some(m => m.em.active)) for (const m of men.values()) if ((!m.up || m.bad) && !m.hide && !m.bye && !(m.go && m.go.walk) && (flat(m.ch) || {}).ok) up.push(m);
    for (const q of pads.values()) stepPad(q, dt); const some = up.length > 0 || (!!plates && pads.size > 0);
    if (drawn || some) r.clear(); drawn = some; people(up.sort((a, b) => a.z - b.z), now); moved();      // (nobody to draw, and nobody was: the canvas is left alone)
    if (!busy && !queue.length && list.length) try { warmEmotes(list.some(m => m.em && m.em.active) ? 0.5 : 3); } catch (e) { /* (props made ahead: only ever a head start) */ }
  }
  const skins = (m) => { const s = new Set(); if (m.sc) m.sc.traverse(o => { for (const t of [].concat(o.material || [])) for (const v of Object.values(t)) if (v && v.isTexture) s.add(v); }); s.delete(envRT.texture); return s; };
  const held = new Set(); SKINS_ON.set(r, { ours, held, used: () => { const s = new Set(); for (const q of men.values()) if (q.c) for (const t of skins(q)) s.add(t); return s; } });      // (held: Dylan's, while he's in his workshop: js/dingers/dylan.js. One set between the two of him)
  function drop(m) { if (m.gone) return; m.gone = true; if (men.get(m.id) === m) men.delete(m.id); if (m.floor) { const u = m.floor.userData.contact; for (const o of [m.floor, u]) { o.geometry.dispose(); o.material.dispose(); } for (const o of m.sc.children) if (o.isLight && o.castShadow) o.dispose(); } if (!m.c) return; const T = skins(m); try { m.em.dispose(); fadeSong('lob_' + m.id); } catch (e) { /* gone anyway */ } try { m.c.dispose(); } catch (e) { console.warn('lobby3d: away', e); }
    const used = new Set(held); for (const q of men.values()) if (q.c) for (const t of skins(q)) used.add(t); if (letGo) for (const t of T) if (!used.has(t) && t.hasEventListener('dispose', letGo)) letGo({ target: t }); for (const k of Object.values(ours.get(m.ch) || {})) if (!used.has(k)) { ours.delete(m.ch); break; } m.c = m.em = m.sc = null; }
  function hand(taken, now) {
    if (now && on) S.pause(); if (dead || on || !envRT || r.getContext().isContextLost()) return null; S.recall();
    const css = canvas.style.cssText, w = canvas.width, h = canvas.height, L = onLoan(r, envRT.texture, () => { loan = null; canvas.remove(); canvas.style.cssText = css; if (W > 1 && (canvas.width !== w || canvas.height !== h)) r.setSize(W, H, false); }); loan = { L, taken }; return L;
  }
  const S = {
    set(list, ms = 0) { for (const m of [...men.values()]) { const q = list.find(q => q.id === m.id); if (!q && ms && m.up && !m.hide && !m.bye) { m.bye = true; m.go = { x: m.x, y: m.y, k: m.k, w: m.w, to: { x: m.x < canvas.clientWidth / 2 ? -120 : canvas.clientWidth + 120, y: m.y, k: m.k, w: m.w }, t: 0, s: 0.9, walk: 1 }; men.delete(m.id); m.id = 'bye' + m.id + performance.now(); men.set(m.id, m); } else if (!q ? !m.bye : q.ch !== m.ch) drop(m); }
      for (const q of list) { let m = men.get(q.id); const to = { x: q.x, y: q.y, k: q.k, w: q.v || LOW }; if (!m) { m = { id: q.id, ch: q.ch, n: 0, vol: 1, up: false, yaw: 0, face: 0, sp: 0, ww: 0, ...to }; men.set(q.id, m); queue.push(m); if (ms && q.from) m.go = { x: q.from.x, y: q.y, k: q.k, w: to.w, to, t: 0, s: ms / 1000, walk: 1 }; if (m.go) m.x = q.from.x; }
        else if (ms && !m.up && m.go && m.go.walk) Object.assign(m.go, { y: to.y, k: to.k, w: to.w, to });      // (still waiting for their model: they walk to where they stand now)
        else if (ms && m.up && !m.hide && (Math.abs(to.x - (m.go ? m.go.to.x : m.x)) > 0.5 || Math.abs(to.y - (m.go ? m.go.to.y : m.y)) > 0.5 || Math.abs(to.k - (m.go ? m.go.to.k : m.k)) > 0.5)) m.go = { x: m.x, y: m.y, k: m.k, w: m.w, to, t: 0, s: straight(m.w) === straight(to.w) ? 0.7 : 0.9 }; else if (!m.go || !ms || !m.up) { m.go = null; Object.assign(m, to); }
        m.z = q.z || 0; m.hide = !!q.hide; if (m.hide) S.stop(q.id); } },
    plates(list, ms = 0) {
      for (const i of [...pads.keys()]) if (!list.some(q => q.i === i)) pads.delete(i);
      for (const p of list) { const to = { x: p.x, y: p.y, k: p.k, w: p.v || DOWN }; let q = pads.get(p.i); if (!q) pads.set(p.i, q = { ...to, lit: p.who ? 1 : 0, foot: p.foot || 0, go: null }); else { const at = q.go ? q.go.to : q; if (ms && (Math.abs(to.x - at.x) > 0.5 || Math.abs(to.y - at.y) > 0.5 || Math.abs(to.k - at.k) > 0.5)) q.go = { x: q.x, y: q.y, k: q.k, w: q.w, to, t: 0, s: q.w === to.w ? 0.7 : 0.9 }; else if (!ms) { q.go = null; Object.assign(q, to); } }
        q.z = p.z || 0; q.big = !!p.big; q.who = p.who || ''; q.dom = !!p.dom; } },
    rest(on) { resting = !!on; },      // a whole page is over them: they're not moved or drawn, and what's on the canvas stays there
    get plated() { return !!plates; },
    here(id) { const m = men.get(id); if (m && m.go && !m.up) { Object.assign(m, m.go.to); m.go = null; } },
    turn(id, yaw, v = 0) { const m = men.get(id); if (m) { still(m); m.rnd = null; m.yaw = yaw; m.sv = v; } }, yaw: (id) => { const m = men.get(id); return m ? m.yaw : 0; },
    spin(id) { const m = men.get(id); if (m) { still(m); m.sv = 0; m.yaw = 0; m.rnd = { a: -Math.PI * 2, b: 0, t: 0 }; } }, front(id) { const m = men.get(id); if (m) { m.sv = 0; m.rnd = { a: Math.atan2(Math.sin(m.yaw), Math.cos(m.yaw)), b: 0, t: 0.4 }; } },
    tread(dir, s = 0) { tread = s > 0 ? { dir, t: s } : null; },      // everybody walks on the spot, this way (1: to the right), for so long
    knock(id, side = 1) { const m = men.get(id); still(m); if (m && m.up && !m.em.active) m.c.flinch(new THREE.Vector3(side, 0, -0.35), 0.42); },
    play(id, emote, { vol = 1, done = null } = {}) { const m = men.get(id); if (!m || !m.up || m.bad || !emoteInfo(emote)) return false; m.vol = vol; m.em.start(emote); m.st.wait(); m.was = true; m.done = done; return true; },
    stop(id) { const m = men.get(id); if (m && m.em && m.em.active) { m.em.stop(); fadeSong('lob_' + id); } }, playing: (id) => { const m = men.get(id); return !!(m && m.em && m.em.active && !isIdle(m.em.id)); },
    ready: (id) => { const m = men.get(id); return !!(m && m.up && !m.bad); }, failed: (id) => { const m = men.get(id); return !!(m && m.bad); }, onReady(f) { told = f; }, onFrame(f) { moved = f; }, men, canvas,
    head(id) { const m = men.get(id); if (!m || !m.up || m.bad || m.hide || !m.c) return null; return seen(m, m.w, m.c.headPos(new THREE.Vector3())); }, behind(b) { boxes = b || []; }, people,
    size(w, h, ratio) { W = w; H = h; r.setPixelRatio(ratio); r.setSize(w, h, false); },
    // (a second context, for the guns, was seconds of the page standing still while the chip finished these people)
    // now: this moment, not when the chip's caught up: for whatever's been got ready on it already (chip(), below), or null
    lend(taken, now) { return now ? hand(taken, true) : glow.then(() => settled(r, 8000)).then(() => hand(taken)); },
    // something of another page's got ready on the chip while the people are still up (js/garage3d.js), so that page has it as it opens. { r, busy(): somebody's model is on its way and comes first,
    // still(f): f's awaited with nobody drawn, so whatever it has the chip do, they stand still for it and the page doesn't; dot(scene, cam, gone): drawn once where nobody sees, like that }. null: lent
    // already, or it isn't there yet
    chip() { if (dead || loan || !envRT || r.getContext().isContextLost()) return null; handsOf(r); const still = async (f) => { hush = on; try { await f(); } finally { hush = false; } }; return { r, busy: () => busy || queue.length > 0 || hush, still, dot: (sc, cam, gone) => still(() => dotIn(r, sc, cam, off || (off = offPage(true)), gone)) }; },
    recall() { if (!loan) return; const { L, taken } = loan; try { taken(); } catch (e) { console.warn('lobby3d: lent', e); } L.back(); },
    pause() { if (!on) return; on = false; cancelAnimationFrame(raf); raf = 0; for (const m of [...men.values()]) if (m.bye) drop(m); else S.stop(m.id); if (envRT) r.clear(); }, resume() { if (on || dead) return; S.recall(); on = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    dispose() { if (dead) return; S.recall(); S.pause(); dead = true; 
      const one = [...men.values()].find(m => m.sc); if (one && typeof WeakRef !== 'undefined') window.__lastStage = new WeakRef(one.sc);      // (main.js sweepUp: swept up before a game's built)
      for (const m of [...men.values()]) drop(m); for (const k of ['addBodyEvent', 'removeBodyEvent']) if (world[k]) world[k].body = null;      // (the last body in and out of it, which cannon-es keeps, and their whole stage with them: once everybody's out, or the last one's noted all over again)
      queue.length = 0; for (const f of flats.values()) if (f.ok) { f.tex.dispose(); f.mesh.geometry.dispose(); f.mesh.material.dispose(); } flats.clear(); pads.clear(); if (plates) plates.dispose(); plates = null; if (envRT) envRT.dispose(); if (off) off.dispose(); disc.done(); canvas.removeEventListener('webglcontextlost', onLost);
      canvas.width = canvas.height = 1; r.dispose(); try { r.forceContextLoss(); } catch (e) { /* already lost */ } forgetWorld(); },      // (the canvas made tiny FIRST: once its context's lost, an iPhone keeps the picture it had, ~50MB, till it gets round to the canvas)
    // (the tests: how bright somebody is, drawn this moment, from their knees to the top of their head. 0-255; a black shape is under 10)
    lit(id) { const m = men.get(id), g = r.getContext(), k = r.getPixelRatio(), w = Math.round(0.24 * m.k * k), h = Math.round(1.1 * m.k * k), px = new Uint8Array(w * h * 4), cam = aim(m, m.w, m.cam, upCam); r.clear(); r.render(m.sc, cam); g.readPixels(Math.round(m.x * k - w / 2), Math.round((H - m.y + 0.55 * m.k) * k), w, h, g.RGBA, g.UNSIGNED_BYTE, px); let n = 0, t = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) { n++; t += px[i] + px[i + 1] + px[i + 2]; } return n ? Math.round(t / n / 3) : -1; },
    get stats() { return { on, dead, calls: r.info.render.calls, tris: r.info.render.triangles, geo: r.info.memory.geometries, tex: r.info.memory.textures, men: men.size }; },
  };
  return S;
}
