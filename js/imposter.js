// IMPOSTER: a multiplayer game at the Oysterfleet, played like Among Us.
//   - The host's game deals the roles: one to four IMPOSTERS (the host picks; impsFor caps it at one for every three
//     players), everyone else is THE FAITHFUL.
//   - The faithful each get five jobs round the pub (pour a Guinness, change the barrel, unblock the toilet...): every
//     job anyone finishes fills the TASK BAR. Fill it and the faithful win.
//   - The imposter has fake jobs to look busy, a KILL button (30 seconds between kills, counting down on the button),
//     SABOTAGE (lights out, or the keg pressure: fix it in time or the imposters win) and the TRAPDOORS to sneak about.
//   - Find a body: REPORT it. Or ring the LAST ORDERS bell in the middle of the pub (one emergency meeting each).
//     Everyone's brought to the middle; 90 seconds to talk and vote (or skip). The most votes (more than SKIP, no tie)
//     is thrown out of the pub, and everyone sees whether they were the imposter.
//   - Killed (or thrown out): you're a ghost. You see who did it, you can still do your jobs, watch everyone, and only
//     talk to other ghosts.
//   - Faithful win: every imposter thrown out, or the task bar full. Imposters win: as many imposters as faithful left,
//     or the keg goes up.
// The HOST's game is the referee (roles, kills, meetings, votes, who's won); everyone's game shows it.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { count, flush, sync } from './progress.js';      // (the trophies)
import { barsOf } from './signal.js';
import { record as rival, endLine } from './rivals.js';
import { reportGame } from './stats.js';      // (PLAYER STATS, at the end of a game)
import { pintGeo, pintMat } from './pint.js';
import { vcLambert } from './geo.js';
import { Panel, makeGame, rr, txt } from './impgames.js';
import { FONT } from './textures.js';
import { REST } from './levels/oysterRestaurant.js';
import { CARPARK } from './levels/carpark.js';
import { roomNum } from './roomopts.js';
import { ImpReplay } from './impreplay.js';
import { caseFile, lineUp } from './impscreens.js';      // (the vote and the end card: the case file look)
import { svg } from './menuart.js';
import { pcolOf } from './pcolors.js';      // (each player's own colour on the scoreboards: a room can be twelve Aidans)
import { faceHTML } from './tlhud.js';      // (the crew roster's faces)
import { EjectFilm, FILM_T } from './impeject.js';
import { myKeys, keyWith, fp, seal, open, openAny } from './impseal.js';      // (each player's role sealed for them alone, 2.31.345)
import { sightClear } from './bubblesight.js';
import { foodRest, restFood } from './foods.js';
import { foodHands } from './fphand.js';

// (the host's room options set some of these at the start of each game: roomopts.js)
export function impOpts() { IMP.KILL_CD = roomNum('kcd'); IMP.TASKS_EACH = roomNum('jobs'); IMP.MEET_T = roomNum('meet'); IMP.EMERGS = roomNum('emerg'); IMP.EJECTS = !!roomNum('ejects'); }
export const IMP = { EMERGS: 1, EJECTS: true, KILL_CD: 30, START_CD: 15, KILL_R: 1.8, REPORT_R: 2.6, USE_R: 1.55, MEET_T: 90, EMERG_CD: 15, TASKS_EACH: 5, SAB_CD: 30, CRIT_T: 45, MIN_PLAYERS: 3,
  KILL_GAP: 7, STAGGER: 6, TALK_T: 20 };      // (2.31.345: nobody kills for 7s after any kill; the 2nd imposter's first kill 6s after the 1st's; 20s of talk before the vote opens)
// how many imposters a game of n players gets when the host asked for `want` (1 or 2, 2.31.345): one for every three
// players (at least one), so 2 needs 7 players. Never more than IMP_MAX (the owner's cap)
export const IMP_MAX = 2;
export function impsFor(n, want) { return Math.max(1, Math.min(IMP_MAX, want | 0 || 1, Math.floor((n - 1) / 3))); }
// every player's key (impseal.js): their public half, as they sent it (imKey)
const PKS = new Map();
const REQS = ['imK', 'imT', 'imM', 'imV', 'imS', 'imF'];      // (what a player asks the host for)
const V = (x, z) => new THREE.Vector3(x, 0, z);
const hesc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));      // (a username in the page's HTML)
const CENTRE = V(0.9, -0.2);
const SEATS = [[2.2, -0.2], [1.89, 0.64], [1.12, 1.08], [-0.1, 0.63], [-0.4, -0.21], [1.14, -1.48], [1.91, -1.02], [3.15, 0.62], [2.74, 1.35], [2.09, 1.88], [1.31, 2.17], [-1.36, 0.6], [-1.5, -0.22], [-0.28, -2.29], [1.35, -2.56], [2.13, -2.26]];
// the jobs: where (stand here), what it's called, which room, which minigame
export const TASKS = [
  // kit: where the job's kit is in the pub, when it isn't on its own little stand beside the spot: [x, y, z, facing],
  // or the pub's own thing (a real fruit machine) with nothing extra built ('none')
  { id: 'guinness', name: 'Pour a perfect Guinness', room: 'THE BAR', at: [1.7, -5.9], kit: [2.55, 1.08, -5.9, -Math.PI / 2], kind: 'hold' },
  { id: 'barrel', name: 'Change the barrel', room: 'CELLAR HATCH', at: [4.5, -7.6], kind: 'coupler', o: { title: 'CHANGE THE BARREL' } },
  { id: 'till', name: 'Take a card payment', room: 'THE BAR', at: [1.7, -4.2], kit: [2.5, 1.08, -4.2, -Math.PI / 2], kind: 'swipe', o: { title: 'TAKE A CARD PAYMENT', need: 2 } },
  { id: 'jukebox', name: 'Fix the DJ decks wiring', room: 'DJ BOOTH', at: [-1.0, -7.6], kit: [-1.26, 0, -8.45, 0, 'none'], kind: 'wires', o: { title: 'FIX THE DJ DECKS WIRING', n: 6 } },      // (the pub's own DJ booth)
  { id: 'fruit', name: 'Empty the fruit machine', room: 'PUB FLOOR', at: [0.0, -3.48], kit: [-0.63, 0, -3.48, Math.PI / 2, 'none'], kind: 'reels', o: { title: 'EMPTY THE FRUIT MACHINE' } },
  { id: 'toilet', name: 'Unblock the toilet', room: 'MEN\'S TOILETS', at: [-7.97, -11.8], kind: 'plunge' },
  { id: 'looroll', name: 'Restock the loo roll', room: 'WOMEN\'S TOILETS', at: [-2.5, -12.5], kind: 'catch', o: { title: 'RESTOCK THE LOO ROLL', icon: '\uE083' } },
  { id: 'bookings', name: 'Sort the bookings', room: 'RECEPTION', at: [1.75, -11.65], kit: [2.27, 0.795, -11.6, -Math.PI / 2], kind: 'order' },      // (behind the desk, on the staff worktop)
  { id: 'fryer', name: 'Clean the fryer', room: 'KITCHEN', at: [-12.95, -4.7], kind: 'temp', o: { title: 'CLEAN THE FRYER' } },
  { id: 'dishes', name: 'Wash the pots', room: 'KITCHEN', at: [-13.2, -1.3], kind: 'sort', o: { title: 'WASH THE POTS' } },
  { id: 'empties', name: 'Collect the empties', room: 'RAISED BOOTHS', at: [-7, -4], kind: 'whack', o: { title: 'COLLECT THE EMPTIES', icon: '\uE017' } },
  { id: 'tables', name: 'Wipe the tables', room: 'CONSERVATORY', at: [-4, 11], kind: 'scrub', o: { title: 'WIPE THE TABLES', n: 10 } },
  { id: 'slots', name: 'Reset the slot machine', room: 'GAMBLING ROOM', at: [7.8, 10.32], kit: [8.42, 0, 10.32, -Math.PI / 2, 'none'], kind: 'code' },
  { id: 'keg', name: 'Check the keg pressure', room: 'KEG ROOM', at: [9.55, 5.05], kit: [10.3, 0, 5.05, -Math.PI / 2], kind: 'dial', o: { title: 'CHECK THE KEG PRESSURE', need: 4 } },      // (in the keg room, against the side wall)
  { id: 'rota', name: 'Clock in for your shift', room: 'STAFF ROOM', at: [9.95, -3.4], kit: [10.42, 0, -3.4, -Math.PI / 2], kind: 'simon', o: { title: 'CLOCK IN FOR YOUR SHIFT' } },
  { id: 'cutlery', name: 'Lay the tables', room: 'RESTAURANT', at: [-16.6, -3.0], kind: 'place', o: { title: 'LAY THE TABLES', icon: '\uE001' } },
  { id: 'candles', name: 'Light the candles', room: 'RESTAURANT', at: [-16.6, 5.0], kind: 'light', o: { title: 'LIGHT THE CANDLES', icon: '\uE02A' } },
  { id: 'parasol', name: 'Put the parasols up', room: 'BEER GARDEN', at: [0.25, 37.0], kind: 'raise', o: { title: 'PUT THE PARASOL UP' } },
  { id: 'gglasses', name: 'Clear the garden glasses', room: 'BEER GARDEN', at: [5.6, 37.0], kind: 'stacker', o: { title: 'CLEAR THE GARDEN GLASSES', icon: '\uE013' } },
  { id: 'carglass', name: 'Sweep up the glass by Lewis\'s car', room: 'CAR PARK', at: [7.9, -12.7], kit: [8.35, 0, -10.88, 0, 'none'], kind: 'sweep', o: { title: 'SWEEP UP THE GLASS', icon: '\uE0AA' } },
  { id: 'barrier', name: 'Fix the car park barrier', room: 'CAR PARK', at: [8.6, -22.0], kit: [8.3, 0, -22.6, 0, 'none'], kind: 'pipes', o: { title: 'FIX THE CAR PARK BARRIER' } },
  // (the restaurant and the garden)
  { id: 'wine', name: 'Open the wine', room: 'RESTAURANT', at: [-15.5, -2.2], kit: [-14.85, 0.94, -2.2, -Math.PI / 2], kind: 'wine', o: { title: 'OPEN THE WINE' } },      // (behind the restaurant bar, on the back counter)
  { id: 'napkins', name: 'Fold the napkins', room: 'RESTAURANT', at: [-19.6, -13.25], kit: [-19.73, 0.95, -14.1, 0], kind: 'fold', o: { title: 'FOLD THE NAPKINS' } },      // (at the waiter's station)
  { id: 'bulbs', name: 'Change the chandelier bulbs', room: 'RESTAURANT', at: [-23.0, -2.1], kit: [-22.25, 0, -2.05, 0], kind: 'bulbs', o: { title: 'CHANGE THE BULBS' } },
  { id: 'bbq', name: 'Flip the burgers on the BBQ', room: 'BEER GARDEN', at: [-5.0, 41.3], kit: [-5.0, 0, 41.95, Math.PI], kind: 'grill', o: { title: 'FLIP THE BURGERS', need: 6 } },
  { id: 'baskets', name: 'Water the hanging baskets', room: 'BEER GARDEN', at: [6.3, 17.3], kit: [6.3, 0, 16.12, 0], kind: 'water', o: { title: 'WATER THE HANGING BASKETS' } },
  { id: 'stream', name: 'Fish the litter out of the stream', room: 'BEER GARDEN', at: [3.8, 19.9], kit: [4.6, 0, 19.95, 0], kind: 'net', o: { title: 'FISH OUT THE LITTER', need: 8 } },
];
const TASK = Object.fromEntries(TASKS.map(t => [t.id, t]));
// the jobs a game deals from: the pub grows with the room (2.31.345). Up to 6 players: the pub's inside rooms; 7-12: the
// restaurant, the conservatory and the gambling room too; 13+: the beer garden and the car park as well
const INNER = new Set(['THE BAR', 'CELLAR HATCH', 'DJ BOOTH', 'PUB FLOOR', 'MEN\'S TOILETS', 'WOMEN\'S TOILETS', 'RECEPTION', 'KITCHEN', 'RAISED BOOTHS', 'KEG ROOM', 'STAFF ROOM']), MID = new Set(['RESTAURANT', 'CONSERVATORY', 'GAMBLING ROOM']);
export function taskPool(n) { const ok = (t) => INNER.has(t.room) || (n > 6 && MID.has(t.room)) || n > 12, ids = TASKS.filter(ok).map(t => t.id); return ids.length >= IMP.TASKS_EACH ? ids : TASKS.map(t => t.id); }
const TASK_SIGN = { guinness: '\uE017 POUR A GUINNESS', barrel: '\uE049 CHANGE THE BARREL', till: '\uE018 CARD MACHINE', jukebox: '\uE06C DJ DECKS', fruit: '\uE043 FRUIT MACHINE', toilet: '\uE083 BLOCKED TOILET', looroll: '\uE083 LOO ROLL',
  bookings: '\uE007 BOOKINGS', fryer: '\uE014 THE FRYER', empties: '\uE017 EMPTIES', tables: '\uE09F WIPE TABLES', slots: '\uE095 SLOT MACHINE', keg: '\uE00B KEG PRESSURE', rota: '\uE00B CLOCK IN',
  dishes: '\uE042 WASH THE POTS', cutlery: '\uE001 LAY THE TABLES', candles: '\uE02A CANDLES', parasol: '\uE0AE PARASOLS', gglasses: '\uE013 GARDEN GLASSES', carglass: '\uE08D SWEEP THE GLASS', barrier: '\uE05A THE BARRIER',
  wine: '\uE013 OPEN THE WINE', napkins: '\uE083 FOLD NAPKINS', bulbs: '\uE09B CHANDELIER BULBS', bbq: '\uE000 THE BBQ', baskets: '\uE08B HANGING BASKETS', stream: '\uE03F LITTER IN THE STREAM' };
// trapdoors (the imposter's vents): hop between them unseen
export const VENTS = [{ name: 'CELLAR HATCH', at: [5.08, -7.81] }, { name: 'KITCHEN', at: [-12.6, -0.4] }, { name: 'GAMBLING ROOM', at: [6.5, 12.5] }, { name: 'MEN\'S TOILETS', at: [-6.53, -13.1] }];
export const FUSE = { name: 'FUSE BOX · STAFF ROOM', at: [9.0, -0.7], kit: [9.0, 0, -0.07, Math.PI] };      // (on the staff room's right-hand wall as you come in)
export const VALVES = [{ name: 'KEG ROOM VALVE', at: [8.1, 4.5] }, { name: 'KITCHEN VALVE', at: [-11.6, -2.0] }];
// SECURITY (like the cameras in Among Us): a desk in the staff room with a bank of monitors. Sit at it and you watch four
// live feeds, each a camera on a wall covering PART of an area (never the whole pub). You can't move while you watch,
// and while anyone's watching, every camera's red light blinks for everyone (so they know they might be seen).
export const SECURITY = { at: [7.15, -3.0], desk: [6.47, -3.0] };
export const CAMS = [
  { name: 'THE BAR', at: [-9.2, 2.6, 7.4], look: [0.5, 0.6, -3.0] },
  { name: 'CAR PARK', at: [6.4, 3.0, -9.3], look: [11.5, 0, -17] },
  { name: 'BEER GARDEN', at: [9.8, 3.2, 16.6], look: [0, 0.4, 28] },
  { name: 'KITCHEN', at: [-14.0, 2.5, 1.7], look: [-11.6, 0.6, -6.5] },
];
// the monitors: four live feeds (each re-filmed a few times a second, in turn), with a slight security-camera look:
// a little washed out and green, scanlines, grain, a REC light and the time. Tap a feed to blow it up, tap again to go back
const FW = 236, FH = 152, FEED_RTS = new WeakMap();
// each feed's camera and its render target: the targets are made once per renderer and kept (not made on every open)
const feedCam = (c) => { const cam = new THREE.PerspectiveCamera(64, FW / FH, 0.1, 70); cam.position.set(...c.at); cam.lookAt(...c.look); cam.updateMatrixWorld(); return cam; };
const feedRTs = (renderer, n) => { let a = FEED_RTS.get(renderer); if (!a) FEED_RTS.set(renderer, a = []);
  while (a.length < n) { const rt = new THREE.WebGLRenderTarget(FW, FH); rt.texture.colorSpace = THREE.SRGBColorSpace; a.push(rt); } return a; };
export function disposeCamFeeds(renderer) { warmGen++; const a = FEED_RTS.get(renderer); if (a) for (const rt of a) rt.dispose(); FEED_RTS.delete(renderer); }
// the wall cameras' own models (userData.secCam) are hidden while a feed is filmed (its lens sat right in front of the
// feed camera: a big black disc with the red light in the middle of every picture); everyone still sees them in the
// world. The world is drawn with the feeds' settings (no fog, into a target) while you're filming it
const secProps = (scene) => { const out = []; scene.traverse(o => { if (o.userData && o.userData.secCam) out.push(o); }); return out; };
const asFeed = (renderer, scene, rt, hide, fn) => { const xr = renderer.xr.enabled, fog = scene.fog, prev = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate, vis = hide.map(o => o.visible);
  try { renderer.xr.enabled = false; scene.fog = null; renderer.shadowMap.autoUpdate = false; for (const o of hide) o.visible = false; renderer.setRenderTarget(rt); return fn(); }      // (the shadows: this frame's own, already drawn)
  finally { renderer.setRenderTarget(prev); scene.fog = fog; renderer.shadowMap.autoUpdate = sh; hide.forEach((o, i) => { o.visible = vis[i]; }); renderer.xr.enabled = xr; } };
// built in the background from the lobby on (and again as play starts, for anyone's new bits): the programs for
// drawing the world into a feed (no fog, into a target: every material's own variant, ~50 of them) and the targets.
// Built on the first open, that was a long freeze. A few at a time with a breath between (shaderwarm.js's way)
let warmGen = 0, warmP = Promise.resolve();
const progsReady = async (renderer, maxMs = 4000) => { const t0 = performance.now();
  for (;;) { let pending = 0; for (const q of renderer.info.programs || []) { try { if (q.isReady && !q.isReady()) pending++; } catch (e) {} }
    if (!pending || performance.now() - t0 > maxMs) return; await new Promise(r => setTimeout(r, 30)); } };
export function warmCamFeeds({ renderer, scene, cams = CAMS }) {
  const gen = warmGen;
  return (warmP = warmP.then(async () => {
    if (gen !== warmGen) return;
    const rts = feedRTs(renderer, cams.length), hide = secProps(scene), cam = feedCam(cams[0]), skip = new Set(); for (const h of hide) h.traverse(o => skip.add(o));
    const one = new Map(); scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || skip.has(o)) return;
      const k = [].concat(o.material).map(m => m && m.id).join(',') + (o.isInstancedMesh ? 'i' : '') + (o.instanceColor ? 'c' : '') + (o.isSkinnedMesh ? 's' : '') + (o.isBatchedMesh ? 'b' : '') + (o.morphTargetInfluences ? 'm' : '') + (o.receiveShadow ? 'r' : '');
      if (!one.has(k)) one.set(k, o); });
    let made = 0;
    for (const o of one.values()) { if (gen !== warmGen || renderer.xr.isPresenting) return; const n = renderer.info.programs.length;
      try { asFeed(renderer, scene, rts[0], hide, () => renderer.compile(o, cam, scene)); } catch (e) { console.warn('cam feeds warm-up', e); }
      made += renderer.info.programs.length - n;
      if (made >= 4) { made = 0; await progsReady(renderer); await new Promise(r => setTimeout(r, 16)); } }
    await progsReady(renderer);
  }).catch(e => console.warn('cam feeds warm-up', e)));
}
export function makeCamFeeds({ renderer, scene, cams = CAMS }) {
  const rts = feedRTs(renderer, cams.length), hide = secProps(scene), feeds = cams.map((c, i) => { const cam = feedCam(c), rt = rts[i]; const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH;
    return { c, i, cam, rt, buf: new Uint8Array(FW * FH * 4), cv, img: cv.getContext('2d').createImageData(FW, FH), ready: false, pbo: null, sync: null }; });
  let next = 0, acc = 0;
  // the picture is read back without waiting on the graphics chip (the old read stopped the game every time a feed was
  // filmed, 16 times a second): copied into a buffer of its own, picked up a frame or two later when it's there, then
  // tinted and shown. (Not three.js's readRenderTargetPixelsAsync: it leaves its buffer bound, and every later read
  // anywhere in the game would go wrong.) No WebGL2: read the ordinary way
  const gl = renderer.getContext(), gl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const film = (f) => { if (f.sync) return;
    asFeed(renderer, scene, f.rt, hide, () => { renderer.clear(); renderer.render(scene, f.cam);
      if (!gl2) { renderer.readRenderTargetPixels(f.rt, 0, 0, FW, FH, f.buf); return; }
      renderer.setRenderTarget(f.rt);
      if (!f.pbo) { f.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, f.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, f.buf.byteLength, gl.STREAM_READ); } else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, f.pbo);
      gl.readPixels(0, 0, FW, FH, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      f.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); });
    if (!gl2) show(f); };
  const collect = () => { for (const f of feeds) { if (!f.sync) continue; const st = gl.clientWaitSync(f.sync, 0, 0);
    if (st === gl.TIMEOUT_EXPIRED) continue; gl.deleteSync(f.sync); f.sync = null; if (st === gl.WAIT_FAILED) continue;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, f.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, f.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); show(f); } };
  const show = (f) => { const src = f.buf, d = f.img.data;
    for (let y = 0; y < FH; y++) { const sr = (FH - 1 - y) * FW * 4, dr = y * FW * 4;
      for (let x = 0; x < FW * 4; x += 4) { const r = src[sr + x], gg = src[sr + x + 1], b = src[sr + x + 2], l = 0.3 * r + 0.59 * gg + 0.11 * b, n = (Math.random() - 0.5) * 14;
        d[dr + x] = r * 0.72 + l * 0.22 + n; d[dr + x + 1] = gg * 0.72 + l * 0.3 + 8 + n; d[dr + x + 2] = b * 0.7 + l * 0.2 + n; d[dr + x + 3] = 255; } }
    f.cv.getContext('2d').putImageData(f.img, 0, 0); f.ready = true; };
  const box = (i) => ({ x: 14 + (i % 2) * 248, y: 62 + Math.floor(i / 2) * 188, w: 236, h: 152 }), STOP = { x: 56, y: 436, w: 400, h: 64 };
  const s = { title: '\uE070 SECURITY', zoom: -1, done: false, feeds, bigClose: '\uE04C STOP WATCHING' };
  s.down = (x, y) => { if (x > STOP.x - 10 && x < STOP.x + STOP.w + 10 && y > STOP.y - 8 && y < STOP.y + STOP.h + 8) { s.quit = true; sfx('tap', null, 0.4); return; } if (s.zoom >= 0) { s.zoom = -1; return; } for (let i = 0; i < feeds.length; i++) { const b = box(i); if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h + 30) { s.zoom = i; sfx('tap', null, 0.4); } } };
  s.move = () => {}; s.up = () => {};
  s.update = (dt) => { if (gl2) collect(); acc += dt; if (acc < 0.06) return; acc = 0; if (s.zoom >= 0) { film(feeds[s.zoom]); return; } film(feeds[next]); next = (next + 1) % feeds.length; };
  s.dispose = () => { for (const f of feeds) { if (f.sync) gl.deleteSync(f.sync); if (f.pbo) gl.deleteBuffer(f.pbo); f.sync = f.pbo = null; } };      // (the targets are kept for the next open: disposeCamFeeds at the game's end)
  const feedDraw = (g, f, b, t) => { g.fillStyle = '#05080a'; g.fillRect(b.x, b.y, b.w, b.h);
    if (f.ready) g.drawImage(f.cv, b.x, b.y, b.w, b.h); else { for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < 0.5 ? '#333' : '#777'; g.fillRect(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 3, 2); } }
    g.fillStyle = 'rgba(0,0,0,0.14)'; for (let y = b.y; y < b.y + b.h; y += 3) g.fillRect(b.x, y, b.w, 1);                       // scanlines
    const vg = g.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, b.h * 0.3, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(b.x, b.y, b.w, b.h);
    const band = (t * 40 + f.i * 37) % (b.h + 30) - 15; g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(b.x, b.y + Math.max(0, band), b.w, Math.max(0, Math.min(10, b.y + b.h - (b.y + band))));      // a slow rolling band
    const k = b.w / 236; g.font = `700 ${Math.round(11 * k)}px "Courier New", monospace`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = 'rgba(230,255,230,0.85)';
    const now = new Date(); g.fillText(`CAM ${f.i + 1}  ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`, b.x + 6 * k, b.y + 5 * k);
    if (Math.floor(t * 2) % 2) { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(b.x + b.w - 30 * k, b.y + 11 * k, 5 * k, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,90,90,0.95)'; g.fillText('REC', b.x + b.w - 23 * k, b.y + 5 * k);
    g.strokeStyle = '#3a4a3a'; g.lineWidth = 3; g.strokeRect(b.x, b.y, b.w, b.h); };
  s.draw = (g, t) => { const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#1d2128'); bg.addColorStop(1, '#0d1014'); g.fillStyle = bg; rr(g, 4, 4, 504, 504, 30); g.fill();
    g.lineWidth = 8; g.strokeStyle = '#5a6a7a'; rr(g, 4, 4, 504, 504, 30); g.stroke(); txt(g, s.zoom >= 0 ? `\uE070 CAM ${s.zoom + 1} · ${feeds[s.zoom].c.name}` : '\uE070 SECURITY CAMERAS', 256, 30, 26, '#e8f0ff'); if (s.zoom < 0) txt(g, 'TAP A CAMERA TO MAKE IT BIG', 256, 52, 12, '#7f8f9f');
    if (s.zoom >= 0) { feedDraw(g, feeds[s.zoom], { x: 16, y: 62, w: 480, h: 310 }, t); txt(g, 'TAP THE PICTURE TO GO BACK TO ALL FOUR', 256, 396, 17, '#9fb0c0'); }
    else { feeds.forEach((f, i) => { const b = box(i); feedDraw(g, f, b, t); g.fillStyle = '#0d1014'; g.fillRect(b.x, b.y + b.h, b.w, 26); txt(g, `${f.c.name}`, b.x + b.w / 2, b.y + b.h + 13, 15, '#c8d8c8'); }); }
    // the big red STOP WATCHING button along the bottom (easy to see and to hit, on a phone and in VR)
    const pulse = 0.5 + 0.5 * Math.sin(t * 4); g.fillStyle = '#7a1010'; rr(g, STOP.x, STOP.y + 5, STOP.w, STOP.h, 32); g.fill();
    g.fillStyle = '#d32f2f'; rr(g, STOP.x, STOP.y, STOP.w, STOP.h, 32); g.fill(); g.lineWidth = 4; g.strokeStyle = `rgba(240,180,64,${0.6 + 0.4 * pulse})`; rr(g, STOP.x, STOP.y, STOP.w, STOP.h, 32); g.stroke();
    txt(g, '\uE04C  STOP WATCHING', 256, STOP.y + STOP.h / 2 + 1, 28, '#ffffff'); };
  return s;
}
const SAB = { lights: { name: 'LIGHTS OUT', icon: '\uE09B' }, keg: { name: 'KEG PRESSURE', icon: '\uE049', crit: true } };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const now = () => performance.now() / 1000;
const portraits = {};
const portrait = (c) => { const id = c || 'ronnie'; if (!portraits[id]) { const im = new Image(); im.src = `./assets/portraits/${window.FACE_D || ''}${id}.webp${window.FACE_V || ''}`; portraits[id] = im; } return portraits[id]; };

const _kx = new THREE.Vector3(1, 0, 0);      // (the knife's blade points along its +x)
// the WATCH orbit (Imposter's ghost, Search & Destroy's spectator): the eye D from the pivot, on the far side from where
// the look (yaw, pitch) points, so the pivot's always dead ahead; never lower than minY
export function orbitEye(yaw, pitch, piv, D, minY, out = new THREE.Vector3()) {
  const c = Math.cos(pitch); return out.set(piv.x + Math.sin(yaw) * c * D, Math.max(minY, piv.y - Math.sin(pitch) * D), piv.z + Math.cos(yaw) * c * D);
}
const _cE = new THREE.Vector3(), _cP = new THREE.Vector3(), _cM = new THREE.Matrix4(), _cF = new THREE.Frustum(), _cS = new THREE.Sphere();
const SEEN_AT = [[0, 0], [0, -0.35], [1, -0.3], [-1, -0.3], [0, -1.1], [1, -1], [-1, -1], [0, 0.25]];      // (thinFar: across, up)
export class Imposter {
  // g: { scene, room, player, net, mp, words, renderer, camera, items, tommy, avatarOf(id), selfBody(), charName(c), showBanner, restart(), leave() }
  constructor(g, nImp) {
    this.g = g; this.nImp = nImp; this.net = g.net; this.me = g.net.id; this.host = !!g.net.host;
    this.phase = 'waiting'; this.players = new Map(); this.bodies = []; this.bar = { done: 0, total: 1 }; this.sab = null; this.killCD = IMP.START_CD; this.sabCD = 10; this.emergCD = IMP.EMERG_CD;
    this.meeting = null; this.vented = null; this.spect = null; this.btnWas = {}; this.H = null; this.ghostTags = new Map(); this.alarmT = 0;
    this.grp = new THREE.Group(); g.scene.add(this.grp);
    this.panel = new Panel({ scene: g.scene, player: g.player, renderer: g.renderer });
    this.buildProps(); this.buildUI(); this.camWarm = warmCamFeeds({ renderer: g.renderer, scene: g.scene });      // (the cameras can be watched from the lobby on)
    // no food in this one: none at all, ever (the host's game takes it all away, and keeps it that way)
    this.clearFood(); foodRest.hold = this; if (g.items) restFood(g.items); foodHands();      // (and none made ready in the background till this is over, as in Search & Destroy: a few milliseconds of every frame, and the ~79MB of close-ups let go of)
    // the vision: you only see so far (further as an imposter; hardly at all with the lights out)
    this.fog0 = g.scene.fog; g.scene.fog = new THREE.Fog(0x05060a, 1e4, 2e4); g.scene.userData.fogLock = true;
    // nobody hits anybody, and you can only talk in meetings (ghosts only to ghosts)
    const mp = g.mp; mp.noPunch = true;
    mp.chatGate = () => { const me = this.mine(); if (!me || !me.alive) return { ok: true, ghost: true }; if (this.phase === 'meeting' || this.phase === 'waiting' || this.phase === 'over') return { ok: true }; return { ok: false, why: 'SHH! YOU CAN ONLY TALK IN MEETINGS' }; };
    mp.chatRecvGate = (m) => { const me = this.mine(); return !m.g || !me || !me.alive || this.phase === 'over'; };
    // voice chat the same (2.31.345): during play nobody's heard but ghosts, by ghosts; in a meeting everyone hears the
    // living, and ghosts are only heard by ghosts. Both ends: what you're not allowed to hear is never sent to you
    this.voiceGate = { hear: (id) => this.voiceOk(id, true), send: (id) => this.voiceOk(id, false) }; if (window.__voice) window.__voice.gate = this.voiceGate;
    // the host's referee messages, and everyone's moves
    this.handlers = {};
    const on = (k, f) => { this.handlers[k] = f; this.net.on[k] = (m, p) => { try { f(m, p); } catch (e) { console.error('imposter', k, e); } }; };
    for (const k of REQS) on(k, (m, p) => { if (this.host && p) this.hostIn(k, m, p.id); });
    for (const k of ['imStart', 'imDead', 'imBar', 'imMeet', 'imVoted', 'imRes', 'imRound', 'imSabOn', 'imSabOff', 'imFixed', 'imWin', 'imLobby', 'imSync', 'imNo', 'imJoin', 'imGone', 'imRef', 'imWho']) on(k, (m) => { if (!this.host && (!m.to || m.to === this.me)) this.apply(k, m); });
    // (everyone's key; a request sealed for the host: only the host can read what it is, 2.31.345)
    on('imKey', (m, p) => { if (!p || typeof m.pk !== 'string' || !/^[0-9a-f]{16,600}$/.test(m.pk)) return; PKS.set(p.id, m.pk);
      if (this.host && this.dealMsg && this.phase !== 'waiting' && this.phase !== 'over' && this.dealMsg.list.some(q => q.id === p.id)) { const t = now(), w = (this.keyResent || (this.keyResent = new Map())); if (t - (w.get(p.id) || -9) > 1) { w.set(p.id, t); this.net.send({ t: 'imStart', to: p.id, ...this.dealMsg, r: this.dealRoles(p.id) }); } } });
    on('imQ', (m, p) => { if (!this.host || !p || typeof m.x !== 'string') return; const o = PKS.has(p.id) ? open(keyWith(myKeys(), PKS.get(p.id)), m.x) : null;
      if (!o || typeof o.k !== 'string') { this.net.send({ t: 'imNo', to: p.id, why: 'SAY THAT AGAIN?', key: 1 }); return; }
      if (o.k === 'imMe') this.hostMe(o, p.id); else if (REQS.includes(o.k)) this.hostIn(o.k, o, p.id); });
    // a game that starts after the deal (pressed PLAY late): ask the host for where things are
    on('imHello', (m, p) => { if (this.host && p) { this.hostBack(p.id); this.hostHello(p.id); } });
    on('imVent', (m, p) => { const pl = p && this.players.get(p.id); if (pl) { pl.vent = !!m.in; } });
    this.camWatchers = new Set(); on('imCams', (m, p) => { if (!p) return; if (m.on) this.camWatchers.add(p.id); else this.camWatchers.delete(p.id); });
    this.leaveWas = this.net.on.leave; this.net.on.leave = (m) => { this.leaveWas && this.leaveWas(m); this.camWatchers && this.camWatchers.delete(m.id); if (this.host) this.hostLeft(m.id); };
    this.respawnRing();
    // the lobby: everyone wanders round the pub until the host rings the bell (3 or more players)
    this.needSpawn = 2; this.lobbyT = 0; g.player.noGrab = true; g.player.flatDrop && g.player.flatDrop(); for (const h of g.player.hands || []) if (h.held) { h.held.heldBy = null; h.held = null; }
    this.sendKey(true); if (!this.host) { this.helloAt = now(); this.net.send({ t: 'imHello' }); }
  }
  // ------------------------------------------------------------------ who's who
  mine() { return this.players.get(this.me); }
  amImp() { const m = this.mine(); return !!(m && m.imp); }
  alive(id) { const p = this.players.get(id); return !!(p && p.alive); }
  // may I hear (hear) / talk to (!hear) player id, by voice?
  voiceOk(id, hear) { const me = this.mine(), ph = this.phase; if (!me || ph === 'waiting' || ph === 'over') return true;
    const P = this.players.get(id), meUp = me.alive && !me.left, them = !P || (P.alive && !P.left);
    if (ph === 'meeting' || ph === 'eject') return hear ? (them || !meUp) && !!P : (meUp || !them) && !!P;
    return !meUp && !them && !!P; }
  nameOf(id) { const p = this.players.get(id); return p ? p.name : 'Someone'; }
  posOf(id) {
    if (id === this.me) return this.g.player.head;
    const p = this.net.players.get(id); if (!p) return null;
    if (p.avatar && p.avatar.pos) return p.avatar.pos; return p.pose && p.pose.h ? new THREE.Vector3(...p.pose.h) : null;
  }
  roster() { const list = [{ id: this.net.id, name: this.net.name || 'You', char: this.net.char }]; for (const p of this.net.players.values()) list.push({ id: p.id, name: p.name || 'Player', char: p.char }); return list.sort((a, b) => String(a.id).localeCompare(String(b.id))); }
  hd(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

  // ------------------------------------------------------------------ sealed notes (impseal.js, 2.31.345)
  // Every phone sends its key's public half (imKey); the host seals each player's own note: your role (and, for an
  // imposter, who the others are), who killed you, a refusal. Requests to the host go sealed too (imQ), so nobody's
  // phone sees who asked for a kill. The host's own key is in imLobby / imStart / imWho (hk).
  sendKey(force) { const t = now(); if (!force && t - (this.keyAt || -9) < 1.5) return; this.keyAt = t; this.net.send({ t: 'imKey', pk: myKeys().pk }); }
  keyOf(id) { return id === this.me ? null : keyWith(myKeys(), PKS.get(id)); }
  hostKey() { return this.hk ? keyWith(myKeys(), this.hk) : null; }
  sealTo(id, o, pad) { if (id === this.me) return null; const k = this.keyOf(id); return k ? seal(k, o, pad) : null; }
  // host -> everyone, one note in it for each of `ids` (the rest dummies: always `n` notes, unlabelled, shuffled)
  notes(ids, o, n = ids.length, pad = 80) { const out = ids.map(id => this.sealTo(id, o, pad) || seal(null, o, pad)); while (out.length < n) out.push(seal(null, o, pad)); return shuffle(out); }
  mineOf(list) { return openAny(this.hostKey(), list); }
  setHk(hk) { if (typeof hk !== 'string' || !hk || hk === this.hk) return; this.hk = hk; const q = this.q || []; this.q = []; for (const [k, m] of q) this.ask(k, m); }
  // ------------------------------------------------------------------ the host: dealing, refereeing
  send(k, m, local) { m.t = k; this.net.send(m); this.apply(k, local ? { ...m, ...local } : m); }        // (host: tell everyone, and do it here too; `local`: what only the host's own game hears)
  ask(k, m) { if (this.host) { if (k === 'imMe') return; return this.hostIn(k, m, this.me); }      // (anyone: ask the referee, sealed)
    const key = this.hostKey(); if (!key) { (this.q || (this.q = [])).push([k, m]); if (this.q.length > 12) this.q.shift(); this.sendKey(); return; }
    this.net.send({ t: 'imQ', x: seal(key, { ...m, k }, k === 'imMe' ? 900 : 160) }); }
  // `force` (tests, the dev room): { imps: [ids] } to deal those as the imposters
  hostDeal(force) {
    impOpts(); const list = this.roster();
    if (list.length < IMP.MIN_PLAYERS) { this.send('imLobby', this.lobbyMsgOut()); this.toast(`NEED ${IMP.MIN_PLAYERS}+ PLAYERS (${list.length} HERE)`); return; }
    const n = impsFor(list.length, this.nImp);      // (the host's pick, capped by the room: impsFor)
    const imps = force && Array.isArray(force.imps) ? force.imps.filter(id => list.some(p => p.id === id)).slice(0, n) : shuffle(list.map(p => p.id)).slice(0, n), pool = taskPool(list.length), tasks = {};
    for (const p of list) tasks[p.id] = shuffle(pool).slice(0, IMP.TASKS_EACH);
    // (the imposters' first kills a few seconds apart: never two straight off, 2.31.345)
    this.roles = { imps }; const small = list.length < 4;
    this.H = { killCD: new Map(imps.map((id, i) => [id, IMP.START_CD + i * IMP.STAGGER])), emerg: new Map(list.map(p => [p.id, IMP.EMERGS])), emergCD: IMP.EMERG_CD - 1, sabCD: 14, votes: null, gap: 0, small, ready: true, refT: 0 };
    const tot = list.filter(p => !imps.includes(p.id)).reduce((a, p) => a + tasks[p.id].length, 0);
    this.dealMsg = { list, tasks, n, tot, small: small ? 1 : 0, gid: Math.random().toString(36).slice(2, 10), hk: myKeys().pk };
    this.send('imStart', { ...this.dealMsg, r: this.dealRoles() });
  }
  // each player's role, sealed for them alone (same size, imposter or not)
  roleOf(id) { const imps = this.roles ? this.roles.imps : []; return imps.includes(id) ? { imp: 1, imps, cd: Math.max(0, Math.ceil((this.H && this.H.killCD.get(id)) || 0)) } : { imp: 0 }; }
  dealRoles(only) { const r = {}; if (!this.dealMsg || (this.H && !this.H.ready)) return r;      // (a new host still hearing who's who: an imposter would be told it's faithful. They ask again, imRef)
    for (const p of this.dealMsg.list) { if (only && p.id !== only) continue; const s = this.sealTo(p.id, this.roleOf(p.id), 240); if (s) r[p.id] = s; } return r; }
  lobbyMsgOut() { const ks = {}; for (const p of this.roster()) if (PKS.has(p.id)) ks[p.id] = fp(PKS.get(p.id)); return { n: this.roster().length, hk: myKeys().pk, ks }; }
  // someone's game started late (or came back, or joined the room mid-game): the deal again (just their role in it),
  // then everything that's happened since. Someone who wasn't dealt in joins the faithful with jobs of their own
  hostHello(id) {
    if (!this.dealMsg) { this.net.send({ t: 'imLobby', ...this.lobbyMsgOut() }); return; }
    if (!this.dealMsg.list.some(p => p.id === id)) { if (this.phase === 'over' || this.phase === 'waiting') return; this.hostJoin(id); }
    this.net.send({ t: 'imStart', to: id, ...this.dealMsg, r: this.dealRoles(id) });
    const P = this.players.get(id), imp = !!(P && P.realImp), dead = [...this.players.values()].filter(p => !p.alive && !p.left).map(p => p.id), gone = [...this.players.values()].filter(p => p.left).map(p => p.id), kb = {};
    for (const p of this.players.values()) if (!p.alive && p.killedBy && (imp || p.id === id)) kb[p.id] = p.killedBy;      // (your own killer; an imposter knows them all)
    // (and for a game that's back after its line dropped: the bodies still lying about, a meeting and its votes, the result)
    const bodies = this.bodies.filter(b => !b.cleared).map(b => [b.id, Math.round(b.at.x * 100) / 100, Math.round(b.at.z * 100) / 100, null, b.found ? 1 : 0]), M = this.meeting;
    const meet = M && (this.phase === 'meeting' || this.phase === 'eject') ? { by: M.by, body: M.body || null, left: Math.max(0, M.end - now()), talk: Math.max(0, (M.open || 0) - now()), seats: M.seats || null, voted: [...M.voted], res: M.res ? this.pubRes(M.res) : null } : null;
    this.net.send({ t: 'imSync', to: id, dead, gone, bar: this.taskCount(), phase: this.phase === 'intro' ? 'intro' : 'play', ph: this.phase, bodies, meet, win: this.phase === 'over' ? this.winMsg || null : null,
      x: this.sealTo(id, { kb, done: P ? [...P.done] : [] }, 400) || undefined, sab: this.sab ? { k: this.sab.k, left: this.sab.until ? this.sab.until - now() : 0, fixed: Object.keys(this.sab.fixed || {}) } : null });
  }
  // a player who wasn't dealt in (joined the room mid-game): one of the faithful, with jobs, round the bell (2.31.345)
  hostJoin(id) {
    const np = this.net.players.get(id); if (!np || !this.H) return; const p = { id, name: np.name || 'Player', char: np.char }, tasks = shuffle(taskPool(this.dealMsg.list.length + 1)).slice(0, IMP.TASKS_EACH);
    this.dealMsg = { ...this.dealMsg, list: [...this.dealMsg.list, p], tasks: { ...this.dealMsg.tasks, [id]: tasks }, tot: this.dealMsg.tot + tasks.length };
    this.H.emerg.set(id, IMP.EMERGS); this.send('imJoin', { p, tasks, tot: this.dealMsg.tot });
  }
  hostIn(k, m, from) {
    const H = this.H; if (!H || this.phase === 'over') return;
    const P = this.players.get(from); if (!P) return;
    // a request turned down: said to whoever asked (sealed: nobody else can tell what was asked for), and undone on their screen
    const no = (why, undo) => { if (from === this.me) { this.lastNo = why; this.toast(why); if (undo === 'vote' && this.meeting) this.meeting.myVote = null; }
      else if (this.keyOf(from)) this.net.send({ t: 'imNo', s: this.notes([from], { why, undo: undo || null }, 1, 120) }); else this.net.send({ t: 'imNo', to: from, why, undo: undo || null, key: 1 }); };
    if (k === 'imK') {          // a kill
      const v = this.players.get(m.v);
      if (!P.realImp || !P.alive) return no(!H.ready ? 'THE NEW HOST IS CATCHING UP' : 'YOU CAN\'T KILL');
      if (this.phase !== 'play') return no('NOT NOW');
      if (!v || !v.alive || v.left || v.realImp) return no('THEY\'RE NOT THERE TO KILL');
      if ((H.killCD.get(from) || 0) > 0) return no(`KILL READY IN ${Math.ceil(H.killCD.get(from))}s`);
      if (H.gap > 0) return no(`TOO SOON AFTER THE LAST KILL (${Math.ceil(H.gap)}s)`);
      const a = this.posOf(from), b = this.posOf(m.v); if (!a || !b || this.hd(a, b) > IMP.KILL_R + 0.6) return no('NOBODY CLOSE ENOUGH');
      if (!this.canSee(a, b)) return no('THEY\'RE ON THE OTHER SIDE OF A WALL');
      H.killCD.set(from, IMP.KILL_CD); H.gap = IMP.KILL_GAP;
      const imps = this.roles.imps.filter(id => id !== from && this.alive(id));
      this.send('imDead', { v: m.v, p: [Math.round(b.x * 100) / 100, Math.round(b.z * 100) / 100], s: this.notes([m.v, ...imps], { k: from }, 1 + IMP_MAX, 60) }, { k: from }); this.hostCheck();
    } else if (k === 'imT') {   // a job done
      if (!TASK[m.task] || !P.tasks.includes(m.task) || P.realImp) return no('THAT\'S NOT YOUR JOB');
      if (P.done.has(m.task)) return;
      P.done.add(m.task); this.send('imBar', { done: this.taskCount(), s: this.notes([from], { task: m.task }, 1, 60) }, { who: from, task: m.task }); this.hostCheck();
    } else if (k === 'imM') {   // a meeting: a body reported, or the bell rung
      if (this.phase !== 'play') return no('NOT NOW'); if (!P.alive) return no('GHOSTS CAN\'T CALL MEETINGS');
      if (!m.body) { const why = (H.emerg.get(from) || 0) <= 0 ? 'YOU\'VE USED YOUR EMERGENCY MEETING' : H.emergCD > 0.5 ? `THE BELL'S READY IN ${Math.ceil(H.emergCD)}s` : (this.sab && SAB[this.sab.k].crit) ? 'NOT DURING AN EMERGENCY!' : null;
        if (why) return no(why); H.emerg.set(from, H.emerg.get(from) - 1); }
      else { const b = this.bodies.find(b => b.id === m.body && !b.found && !b.cleared); if (!b) return no('NOBODY TO REPORT'); const a = this.posOf(from); if (a && (this.hd(a, b.at) > IMP.REPORT_R + 0.8 || !this.canSee(a, V(b.at.x, b.at.z).setY(0.9)))) return no('GET CLOSER TO THE BODY'); }
      // (talk first, then vote: TALK_T seconds before the vote opens, 2.31.345; a little longer for a big room)
      const alive = [...this.players.values()].filter(p => p.alive && !p.left).length, talk = Math.min(IMP.TALK_T, Math.round(IMP.MEET_T / 3)), dur = IMP.MEET_T + 2 * Math.max(0, alive - 8);
      H.votes = new Map(); H.meetEnd = now() + dur; H.voteOpen = now() + talk;
      const seats = {}; this.roster().forEach((p, i) => { seats[p.id] = i; });
      this.send('imMeet', { by: from, body: m.body || null, dur, talk, seats, emerg: m.body ? null : H.emerg.get(from) });
    } else if (k === 'imV') {   // a vote
      if (this.phase !== 'meeting' || !H.votes) return no('THE VOTE\'S CLOSED', 'vote'); if (!P.alive) return no('GHOSTS CAN\'T VOTE', 'vote'); if (H.votes.has(from)) return;
      if (H.voteOpen && now() < H.voteOpen - 0.3) return no(`VOTING OPENS IN ${Math.ceil(H.voteOpen - now())}s`, 'vote');
      const tgt = m.v === 'skip' ? 'skip' : this.players.get(m.v) && this.players.get(m.v).alive && !this.players.get(m.v).left ? m.v : null; if (!tgt) return no('THEY\'RE OUT OF THE GAME: VOTE AGAIN', 'vote');
      H.votes.set(from, tgt); this.send('imVoted', { who: from });
      if ([...this.players.values()].filter(p => p.alive && !p.left).every(p => H.votes.has(p.id))) this.hostEndMeeting();
    } else if (k === 'imS') {   // sabotage
      if (!P.realImp) return no('YOU CAN\'T SABOTAGE'); if (this.phase !== 'play') return no('NOT NOW'); if (this.sab) return no('ALREADY SABOTAGED');
      if (H.sabCD > 0) return no(`SABOTAGE READY IN ${Math.ceil(H.sabCD)}s`); if (!SAB[m.k]) return;
      H.sabCD = IMP.SAB_CD; this.send('imSabOn', { k: m.k, dur: SAB[m.k].crit ? IMP.CRIT_T : 0 });
    } else if (k === 'imF') {   // fixing it: the living, at the fuse box or the valve (ghosts can't, 2.31.345)
      if (!this.sab || this.sab.k !== m.k) return; if (!P.alive) return no('GHOSTS CAN\'T FIX THINGS');
      const at = m.k === 'lights' ? FUSE.at : VALVES[m.part] && VALVES[m.part].at, a = this.posOf(from); if (!at) return;
      if (a && this.hd(a, V(...at)) > IMP.USE_R + 1.2) return no('GET TO THE ' + (m.k === 'lights' ? 'FUSE BOX' : 'VALVE'));
      if (m.k === 'lights') this.send('imSabOff', { k: m.k, by: from });
      else { this.sab.fixed[m.part] = true; this.send('imFixed', { k: m.k, part: m.part }); if (VALVES.every((_, i) => this.sab.fixed[i])) this.send('imSabOff', { k: m.k, by: from }); }
    }
  }
  // can a see b (eyes to head or chest)? the level's walls in the way: no (kills and reports never go through a wall, 2.31.345)
  canSee(a, b) { const room = this.g.room, e = new THREE.Vector3(a.x, a.y > 0.5 ? a.y : 1.6, a.z), h = new THREE.Vector3(b.x, b.y > 0.3 ? b.y : 0.9, b.z);
    return sightClear(room, e, h) || sightClear(room, e, h.clone().setY(Math.max(0.6, h.y - 0.6))); }
  taskCount() { let n = 0; for (const p of this.players.values()) if (!p.realImp && !p.left) n += p.done.size; return Math.max(n, this.host ? 0 : this.bar.done); }
  taskTotal() { let n = 0; for (const p of this.players.values()) if (!p.realImp && !p.left) n += p.tasks.length; return Math.max(1, n); }
  pubRes(r) { return IMP.EJECTS ? r : { ...r, wasImp: undefined, impsLeft: undefined }; }      // (the role of who went: only said when the room says so)
  hostEndMeeting() {
    const H = this.H; if (!H.votes || this.phase !== 'meeting') return;
    const tally = new Map(); for (const v of H.votes.values()) tally.set(v, (tally.get(v) || 0) + 1);
    let top = null, best = 0, tie = false; for (const [id, n] of tally) { if (id === 'skip') continue; if (n > best) { best = n; top = id; tie = false; } else if (n === best) tie = true; }
    const skip = tally.get('skip') || 0, ej = top && !tie && best > skip ? top : null, wasImp = !!(ej && this.players.get(ej).realImp);
    const impsLeft = [...this.players.values()].filter(p => p.realImp && p.alive && p.id !== ej && !p.left).length;
    const res = { votes: [...H.votes.entries()], ej, wasImp, tie: !ej && (tie || (best > 0 && best === skip)), impsLeft };
    this.send('imRes', this.pubRes(res), res);
    H.votes = null; H.resumeT = 2.6 + FILM_T + 0.5;      // (the result, then the film: impeject.js)
  }
  // who's won? (why: the reason, when it's not the usual one). Just three of you (small): the imposter has to get you both
  hostCheck(why) {
    if (this.phase === 'over' || !this.H || !this.H.ready) return;
    const live = [...this.players.values()].filter(p => p.alive && !p.left), imps = live.filter(p => p.realImp).length, faith = live.length - imps;
    if (imps === 0) return this.hostWin('faithful', why || 'EVERY IMPOSTER HAS BEEN THROWN OUT');
    if (this.taskCount() >= this.taskTotal()) return this.hostWin('faithful', 'EVERY JOB IN THE PUB IS DONE');
    if (this.H.small ? faith === 0 : imps >= faith) return this.hostWin('imposter', this.H.small ? 'NOBODY LEFT TO STOP THEM' : 'THE IMPOSTERS OUTNUMBER THE FAITHFUL');
  }
  // the end: now everyone may know who was who, and who killed who
  hostWin(side, why) { const kb = {}, jobs = {}; for (const p of this.players.values()) { if (p.killedBy) kb[p.id] = p.killedBy; jobs[p.id] = p.done.size; }
    this.send('imWin', { side, why, imps: [...this.roles.imps], kb, jobs });
    // (PLAYER STATS: who was who, who won, their kills and jobs, stats.js)
    reportGame(this.net, 'imposter', [...this.players.values()].map(p => { const imp = this.roles.imps.includes(p.id); return { id: p.id, imp: imp ? 1 : 0, w: (side === 'imposter') === imp ? 1 : 0, ik: Object.values(kb).filter(k => k === p.id).length, jobs: jobs[p.id] || 0 }; })); }
  // someone's dropped out: they get 30 seconds to come back (a phone that lost signal, a reload) and carry on exactly
  // where they were (their role, their jobs, alive or dead). After that they've left: out of the game
  hostLeft(id) { const p = this.players.get(id); if (!p || p.left) return; clearTimeout(p.awayT); p.away = true;
    p.awayT = setTimeout(() => { if (p.away && this.host) this.hostGone(id); }, 30000); }
  hostBack(id) { const p = this.players.get(id); if (p && p.away) { p.away = false; clearTimeout(p.awayT); } }
  // we're the host now (hosting moved on: the old host's phone locked, or it dropped out). The referee's notebook comes
  // with it: the old host's own (it answers imWho with it), else the last imRef everyone heard (emergency meetings, the
  // bell, sabotage) and each player's own answer (their role, their kill cooldown, their vote), sealed (2.31.345)
  becomeHost() { if (this.host) return; this.host = true; const list = [...this.players.values()], R = this.ref || {}, M = this.meeting, mine = this.mine();
    this.roles = { imps: [...(this.impList || [])] };
    this.H = { killCD: new Map(), emerg: new Map(list.map(p => [p.id, R.e && Number.isFinite(R.e[p.id]) ? R.e[p.id] : IMP.EMERGS])), emergCD: Number.isFinite(R.ec) ? R.ec : 5, sabCD: Number.isFinite(R.sc) ? R.sc : 15, gap: Number.isFinite(R.gap) ? R.gap : 0,
      votes: this.phase === 'meeting' ? new Map() : null, meetEnd: M ? M.end : now() + 30, voteOpen: M ? M.open || 0 : 0, resumeT: this.phase === 'eject' ? 3 : 0, ready: this.phase === 'waiting' || this.phase === 'over', small: !!(this.deal && this.deal.small), refT: 0, heard: new Set([this.me]) };
    if (mine && mine.imp) this.H.killCD.set(this.me, Math.max(0, this.killCD)); if (this.H.votes && M && M.myVote) this.H.votes.set(this.me, M.myVote);
    if (this.deal) this.dealMsg = { ...this.deal, hk: myKeys().pk };
    this.hk = myKeys().pk; this.send('imWho', { hk: this.hk });
    clearTimeout(this.readyT); this.readyT = setTimeout(() => { if (this.H && !this.H.ready) { this.H.ready = true; this.hostCheck(); } }, 5000);
    for (const p of list) if (p.id !== this.me && !this.net.players.has(p.id) && !p.left) this.hostLeft(p.id);      // (the old host, and anyone else not here: the usual 30 seconds)
    this.lobbyT = 0; }
  // a player's answer to imWho (sealed): the old host's whole notebook, or their own part of it
  hostMe(o, from) {
    const H = this.H; if (!H || !this.host) return; const P = this.players.get(from), mark = (ids) => { for (const id of Array.isArray(ids) ? ids : []) { const q = this.players.get(id); if (q && !this.roles.imps.includes(id)) { this.roles.imps.push(id); q.realImp = true; } } };
    const F = o.full && typeof o.full === 'object' ? o.full : null;
    if (F) { mark(F.imps); for (const [id, t] of Array.isArray(F.kcd) ? F.kcd : []) if (Number.isFinite(t)) H.killCD.set(id, t);
      for (const [id, n] of Array.isArray(F.emerg) ? F.emerg : []) if (Number.isFinite(n)) H.emerg.set(id, n);
      if (H.votes && Array.isArray(F.votes)) for (const [id, v] of F.votes) if (this.alive(id) && !H.votes.has(id)) H.votes.set(id, v);
      for (const k of ['emergCD', 'sabCD', 'gap']) if (Number.isFinite(F[k])) H[k] = F[k]; }
    if (P && o.imp) { mark([from]); mark(o.imps); if (!H.killCD.has(from)) H.killCD.set(from, Math.max(0, Math.min(IMP.KILL_CD, Number(o.cd) || 0))); }
    if (P && H.votes && typeof o.vote === 'string' && !H.votes.has(from) && P.alive) H.votes.set(from, o.vote);
    if (P && Array.isArray(o.done)) for (const t of o.done) if (P.tasks.includes(t)) P.done.add(t);
    H.heard && H.heard.add(from);
    if (!H.ready && [...this.players.values()].every(p => p.left || !this.net.players.has(p.id) && p.id !== this.me || H.heard.has(p.id))) { H.ready = true; this.hostCheck(); }
  }
  becomeGuest() { if (this.host && this.H) { const H = this.H;      // (hosting handed on: keep the notebook to pass to the new host when it asks)
      this.oldH = { imps: [...((this.roles && this.roles.imps) || [])], kcd: [...H.killCD], emerg: [...H.emerg], votes: H.votes ? [...H.votes] : null, emergCD: H.emergCD, sabCD: H.sabCD, gap: H.gap }; }
    this.host = false; this.H = null; }
  hostGone(id) { const p = this.players.get(id); if (!p || p.left) return; if (this.phase === 'meeting' && this.H && this.H.votes) { this.H.votes.delete(id); }
    this.send('imGone', { id }); this.hostCheck(p.realImp ? 'THE IMPOSTER LEFT THE PUB' : null); }      // (everyone told, 2.31.345: before, only the host knew)
  hostUpdate(dt) {
    if (this.phase === 'waiting') { if ((this.lobbyT -= dt) <= 0) { this.lobbyT = 2; this.send('imLobby', this.lobbyMsgOut()); } return; }
    const H = this.H; if (!H || this.phase === 'over') return;
    if (this.phase === 'play') { for (const [id, t] of H.killCD) H.killCD.set(id, t - dt); H.emergCD -= dt; if (!this.sab) H.sabCD -= dt; if (H.gap > 0) H.gap -= dt;
      if (this.sab && this.sab.until && now() > this.sab.until) this.hostWin('imposter', 'THE KEG BLEW UP. THE CELLAR\'S GONE.'); }
    // (the notebook's public part, every 2 seconds: whoever's host next carries on from it)
    if ((H.refT -= dt) <= 0) { H.refT = 2; this.send('imRef', { e: Object.fromEntries(H.emerg), ec: Math.round(H.emergCD * 10) / 10, sc: Math.round(H.sabCD * 10) / 10, gap: Math.round(Math.max(0, H.gap) * 10) / 10, hk: myKeys().pk }); }
    if (this.phase === 'meeting' && H.votes && now() > H.meetEnd) this.hostEndMeeting();
    if (H.resumeT > 0) { H.resumeT -= dt; if (H.resumeT <= 0) { this.hostCheck(); if (this.phase !== 'over') { for (const id of H.killCD.keys()) H.killCD.set(id, IMP.KILL_CD); H.emergCD = IMP.EMERG_CD; H.sabCD = Math.max(H.sabCD, 10); H.gap = 0; this.send('imRound', {}); } } }
  }

  // ------------------------------------------------------------------ everyone: what the referee says happened
  // my role from a deal: the host knows; everyone else opens their own sealed note
  roleIn(m) { if (this.host && this.roles) return this.roleOf(this.me); const r = m.r && m.r[this.me]; return r ? open(keyWith(myKeys(), m.hk), r) : null; }
  takeRole(role) {
    const me = this.mine(); if (!me || !role) return false; this.roleOk = true;
    if (role.imp) { const ids = Array.isArray(role.imps) ? role.imps : [this.me]; for (const id of ids) { const q = this.players.get(id); if (q) { q.imp = true; q.realImp = true; } } me.imp = true; me.realImp = true;
      this.impList = ids.slice(); if (Number.isFinite(role.cd)) this.killCD = role.cd; this.bar.total = this.deal ? this.deal.tot : this.bar.total; }
    this.showRole(); this.syncPuppets(); return true;
  }
  apply(k, m) {
    const g = this.g;
    if (k === 'imLobby') { const ok = m.n >= IMP.MIN_PLAYERS; this.lobbyN = m.n; this.setHk(m.hk); if (!this.host && m.ks && typeof m.ks === 'object' && m.ks[this.me] !== fp(myKeys().pk)) this.sendKey();
      const k = impsFor(m.n, this.nImp), cut = k < this.nImp ? ` (${this.nImp} NEED ${3 * this.nImp + 1}+)` : '';
      this.lobbyMsg = ok ? `${m.n} IN THE PUB · ${k} IMPOSTER${k > 1 ? 'S' : ''}${cut}${m.n < 4 ? ' · JUST THREE: THE IMPOSTER HAS TO GET YOU BOTH' : ''}. ${this.host ? 'YOU\'RE THE HOST: RING THE LAST ORDERS BELL IN THE MIDDLE TO START!' : 'WAITING FOR THE HOST TO RING THE BELL...'}` : `WAITING FOR PLAYERS: ${m.n} HERE (${IMP.MIN_PLAYERS}+ NEEDED). HAVE A WANDER ROUND.`; return; }
    if (k === 'imStart') {
      if (!Array.isArray(m.list) || !m.tasks || typeof m.tasks !== 'object') return;
      // (the deal we're already playing: back after the line dropped, it's the host's imSync that brings us up to date, not
      // a fresh deal: no role card again, not sent back round the bell, nothing we've done forgotten. A role we didn't
      // have yet (our key reached the host after the deal) is taken now)
      const key = m.gid ? 'g' + m.gid : JSON.stringify([m.list.map(p => p && p.id), m.tasks]);      // (a game's own id: someone who joined mid-game is in the list now, it's still the same game)
      this.setHk(m.hk);
      if (key === this.dealKey && this.phase !== 'waiting' && this.phase !== 'over') { if (!this.roleOk) this.takeRole(this.roleIn(m)); return; }
      this.dealKey = key; this.winMsg = null; this.deal = { list: m.list, tasks: m.tasks, n: m.n, tot: m.tot, small: m.small, gid: m.gid };
      impOpts(); (this.replay || (this.replay = new ImpReplay(this))).reset(); this.replayDone = false; this.players.clear(); this.bodies.forEach(b => this.dropBody(b)); this.bodies = []; this.lobbyMsg = null; this.jobsAt = null; this.ref = null;
      for (const p of m.list) this.players.set(p.id, { id: p.id, name: p.name, char: p.char, alive: true, imp: false, realImp: false, tasks: m.tasks[p.id] || [], done: new Set(), left: false });
      if (this.host && this.roles) for (const id of this.roles.imps) { const q = this.players.get(id); if (q) q.realImp = true; }
      this.impList = []; this.nImpsNow = m.n; this.bar = { done: 0, total: Number.isFinite(m.tot) ? m.tot : 0 }; this.roleOk = false;
      this.killCD = IMP.START_CD; this.sabCD = 14; this.emergCD = IMP.EMERG_CD; this.emergLeft = IMP.EMERGS; this.sab = null; this.spect = null; this.setVent(null);
      this.phase = 'intro'; this.introT = 5; this.introAt = now(); clearInterval(this.introI); this.introI = setInterval(() => this.introTick(0), 250); this.respawnRing();
      if (!this.takeRole(this.roleIn(m))) { this.sendKey(true); this.syncPuppets(); }      // (no role for us in it: our key hadn't reached the host. It sends it again once it has)
      return;
    }
    if (k === 'imJoin') { const p = m.p; if (!p || typeof p.id !== 'string' || this.players.has(p.id) || !Array.isArray(m.tasks)) return;
      this.players.set(p.id, { id: p.id, name: String(p.name || 'Player'), char: p.char, alive: true, imp: false, realImp: false, tasks: m.tasks, done: new Set(), left: false });
      if (this.deal) this.deal = { ...this.deal, list: [...this.deal.list, p], tasks: { ...this.deal.tasks, [p.id]: m.tasks }, tot: m.tot };
      if (Number.isFinite(m.tot)) this.bar.total = m.tot; if (p.id !== this.me) this.toast(`${String(p.name || 'SOMEONE').toUpperCase()} JOINED THE FAITHFUL`); this.syncPuppets(); return; }
    if (k === 'imDead') {
      const v = this.players.get(m.v); if (!v || !Array.isArray(m.p)) return; const kk = m.k || (this.mineOf(m.s) || {}).k || null;      // (who did it: only the victim and the imposters can open that)
      v.alive = false; v.killedBy = kk; this.replay && this.replay.event('kill', { v: m.v, k: kk, p: m.p });
      const body = { id: m.v, at: V(m.p[0], m.p[1]), char: v.char, found: false, by: kk }; this.bodies.push(body); this.makeBody(body);
      if (kk === this.me) { this.killCD = IMP.KILL_CD; this.teleport(m.p[0], m.p[1]); } else if (this.amImp()) this.killCD = Math.max(this.killCD, IMP.KILL_GAP);      // (a kill: nobody kills again for a few seconds)
      if (m.v === this.me) this.iDied(kk, 'killed');
      this.syncPuppets(); return;
    }
    if (k === 'imSync') { this.sync(m); return; }
    if (k === 'imBar') { this.bar.done = m.done; const n = m.who ? { task: m.task, who: m.who } : this.mineOf(m.s), who = n && (n.who || this.me), p = who && this.players.get(who);
      if (p && n.task) p.done.add(n.task); if (who === this.me && n && TASK[n.task]) this.burst(V(...TASK[n.task].at).setY(1.3), [0xffd400, 0x39ff14, 0xffffff], 26); return; }
    if (k === 'imMeet') { this.replay && this.replay.event(m.body ? 'report' : 'meeting', { by: m.by }); this.startMeeting(m); return; }
    if (k === 'imVoted') { if (this.meeting) this.meeting.voted.add(m.who); sfx('vote', null, 0.6); return; }
    if (k === 'imRes') { if (this.voteLog && this.voteLog.game !== this.dealKey) this.voteLog = null; (this.voteLog || (this.voteLog = { game: this.dealKey, list: [] })).list.push(...(Array.isArray(m.votes) ? m.votes : [])); this.showResult(m); return; }
    if (k === 'imRound') { this.endMeeting(); return; }
    if (k === 'imSabOn') { this.replay && this.replay.event('sab', { k: m.k }); this.sab = { k: m.k, until: m.dur ? now() + m.dur : 0, fixed: {} }; this.sabCD = IMP.SAB_CD; this.sabAlert(true); return; }
    if (k === 'imFixed') { if (this.sab) this.sab.fixed[m.part] = true; sfx('fixed', null, 0.7); return; }
    if (k === 'imSabOff') { if (this.sab) { this.sab = null; this.sabAlert(false); } if (this.panel.open && this.panel.cur && this.panel.cur.sabFix) this.panel.close(true); return; }
    if (k === 'imWin') { this.reveal(m); this.winMsg = m; this.win(m); return; }
    if (k === 'imNo') { if (m.key) this.sendKey(true); const n = m.why ? m : this.mineOf(m.s); if (!n || typeof n.why !== 'string') return; this.lastNo = n.why; this.toast(n.why); if (n.undo === 'vote' && this.meeting && !this.meeting.res) this.meeting.myVote = null; return; }
    if (k === 'imGone') { const p = this.players.get(m.id); if (!p || p.left) return; p.left = true; p.alive = false; if (this.meeting && this.meeting.pick === m.id) this.meeting.pick = null; this.toast(`${String(p.name).toUpperCase()} LEFT THE PUB`); this.syncPuppets(); return; }
    if (k === 'imRef') { this.ref = m; this.setHk(m.hk); if (m.e && Number.isFinite(m.e[this.me])) this.emergLeft = m.e[this.me];
      // (the host says this every 2 seconds of a game. A phone whose line was down as the bell rang never heard the deal, and one whose
      // key was lost on the way never got its role: neither asked again, and it stood in the lobby, or roleless, all game)
      if (this.phase === 'waiting') { if (now() - (this.helloAt || -9) > 3) { this.helloAt = now(); this.net.send({ t: 'imHello' }); } } else if (this.phase !== 'over' && !this.roleOk && this.mine()) this.sendKey();
      return; }
    if (k === 'imWho') { this.hk = null; this.setHk(m.hk); if (this.host) return; this.sendKey(true); const me = this.mine(), M = this.meeting;      // (a new host: tell it what's ours, sealed)
      this.ask('imMe', { imp: me && me.imp ? 1 : 0, imps: me && me.imp ? this.impList : undefined, cd: me && me.imp ? Math.max(0, this.killCD) : undefined, vote: M && !M.res && M.myVote ? M.myVote : undefined, done: me ? [...me.done] : [], full: this.oldH || undefined }); this.oldH = null; return; }
  }
  // the end of the game: who was who, and who killed who, for everyone (the case file, the replay)
  reveal(m) { if (!Array.isArray(m.imps)) return; this.impList = m.imps.slice(); for (const p of this.players.values()) p.realImp = m.imps.includes(p.id);
    const kb = m.kb && typeof m.kb === 'object' ? m.kb : {}; for (const id in kb) { const p = this.players.get(id); if (p && typeof kb[id] === 'string') p.killedBy = kb[id]; }
    if (this.replay && this.replay.events) for (const e of this.replay.events) if (e.kind === 'kill' && !e.k && kb[e.v]) e.k = kb[e.v];
    for (const b of this.bodies) if (!b.by && kb[b.id]) b.by = kb[b.id];
    this.jobsAt = m.jobs && typeof m.jobs === 'object' ? m.jobs : null; }

  // the role card's five seconds, by the clock: a frame counts as 0.05s at most, so on a phone drawing 5 a second it was 20
  // seconds of NOT NOW, and with none drawn it never ended. (A timer too, for a page that isn't drawing; `introOver`: what's drawn, at the next frame)
  introTick(dt) {
    // (not while the loading screen's still over it, main.js firstHeld, 30s at the most: it'd be gone before it was ever seen)
    if (this.phase === 'intro' && window.RS && window.RS.G && window.RS.G.firstHeld) { this.introAt = now(); return; }
    if (this.phase === 'intro') { const t = now(); this.introT -= Math.max(dt, t - this.introAt); this.introAt = t; if (this.introT > 0) return; this.phase = 'play'; this.introOver = true; }
    clearInterval(this.introI);
  }
  // where things are, from the host: for a game that started late, and for one back after its line dropped mid-game (kills,
  // jobs, bodies, a meeting, the votes, a sabotage, the result said while it was away were never heard: the dead walked
  // about alive on that phone, it missed the meeting, and its jobs bar was wrong until the next game)
  sync(m) {
    const obj = (o) => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, mine = obj(m.x ? open(this.hostKey(), m.x) : null), kb = obj(mine.kb), ej = m.ph === 'eject' && m.meet && m.meet.res ? m.meet.res.ej : null;
    if (Array.isArray(m.dead)) for (const id of m.dead) { const p = this.players.get(id); if (!p || !p.alive || (id === ej && this.phase !== 'eject')) continue;      // (one thrown out at the meeting we're about to see: the result does it)
      p.alive = false; if (kb[id]) p.killedBy = kb[id];
      if (id === this.me && this.phase !== 'waiting') this.iDied(kb[id] || null, kb[id] ? 'killed' : 'ejected'); }
    if (Array.isArray(m.gone)) for (const id of m.gone) { const p = this.players.get(id); if (p) { p.left = true; p.alive = false; } }
    const me = this.mine(); if (me && Array.isArray(mine.done)) for (const t of mine.done) me.done.add(t); if (typeof m.bar === 'number') this.bar.done = m.bar;
    if (Array.isArray(m.bodies)) { const on = new Set(m.bodies.map(b => Array.isArray(b) && b[0]));
      for (const b of this.bodies) if (!b.cleared && !on.has(b.id)) { b.cleared = true; this.dropBody(b); }      // (cleared away at a meeting we missed)
      for (const e of m.bodies.slice(0, 30)) { if (!Array.isArray(e) || !this.players.get(e[0]) || !isFinite(e[1]) || !isFinite(e[2])) continue; const had = this.bodies.find(b => b.id === e[0] && !b.cleared);
        if (had) { had.found = had.found || !!e[4]; continue; } const v = this.players.get(e[0]), body = { id: e[0], at: V(e[1], e[2]), char: v.char, found: !!e[4], by: kb[e[0]] || null }; this.bodies.push(body); this.makeBody(body); } }
    const ph = typeof m.ph === 'string' ? m.ph : m.phase;
    if (ph === 'play' || ph === 'intro') { if (this.phase === 'meeting' || this.phase === 'eject') this.endMeeting(); if (ph === 'play' && this.phase === 'intro') { this.phase = 'play'; this.introT = 0; } }
    const sab = m.sab && typeof m.sab === 'object' && typeof m.sab.k === 'string' ? m.sab : null;
    if (sab && ph !== 'meeting' && ph !== 'eject') { if (!this.sab || this.sab.k !== sab.k) { this.sab = { k: sab.k, until: sab.left ? now() + sab.left : 0, fixed: {} }; this.sabAlert(true); } else if (sab.left) this.sab.until = now() + sab.left;
      if (Array.isArray(sab.fixed)) for (const i of sab.fixed) this.sab.fixed[i] = true; }
    else if (!sab && this.sab) { this.sab = null; this.sabAlert(false); }
    const M = m.meet && typeof m.meet === 'object' ? m.meet : null;
    if (M && (ph === 'meeting' || ph === 'eject')) {
      if (this.phase !== 'meeting' && this.phase !== 'eject') this.startMeeting({ by: M.by, body: M.body || null, dur: Number(M.left) || 0, talk: Number(M.talk) || 0, seats: obj(M.seats), emerg: null });
      const mt = this.meeting; if (mt) { mt.end = now() + (Number(M.left) || 0); mt.open = now() + (Number(M.talk) || 0); if (Array.isArray(M.voted)) for (const id of M.voted) mt.voted.add(id); }
      if (ph === 'eject' && M.res && typeof M.res === 'object' && this.phase === 'meeting') { this.apply('imRes', M.res); }
    }
    if (ph === 'over' && m.win && typeof m.win === 'object' && this.phase !== 'over') { this.reveal(m.win); this.winMsg = m.win; this.win(m.win); }
    this.setFog(); this.syncPuppets();
  }
  // ------------------------------------------------------------------ the pub: the bell, the markers, the trapdoors
  buildProps() {
    const g = this.g, room = g.room, fy = (x, z) => room.floorAt ? room.floorAt(x, z) : 0;
    const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
    // the LAST ORDERS bell: a round pedestal, a big red button under a glass dome, a brass bell on a post, a sign
    const b = new THREE.Group(); b.position.set(CENTRE.x, fy(CENTRE.x, CENTRE.z), CENTRE.z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.95, 24), lam(0x5a2e14)); ped.position.y = 0.475; b.add(ped);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 28), lam(0x7a4020)); top.position.y = 0.97; b.add(top);
    const btnM = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 24), lam(0xd81b2a, { emissive: 0x550000 })); btnM.position.y = 1.03; b.add(btnM); this.bigBtn = btnM;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.25, shininess: 120, depthWrite: false })); dome.position.y = 1.0; b.add(dome);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), lam(0xc9a24a)); post.position.set(0.32, 1.45, 0); b.add(post);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), lam(0xc9a24a)); arm.rotation.z = Math.PI / 2; arm.position.set(0.2, 1.93, 0); b.add(arm);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshPhongMaterial({ color: 0xd4af37, shininess: 90, side: THREE.DoubleSide })); bell.position.set(0.08, 1.92, 0); b.add(bell); this.bell = bell;
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#1a0f0a'; rr(x, 0, 0, 512, 160, 24); x.fill(); x.lineWidth = 10; x.strokeStyle = '#d4af37'; rr(x, 5, 5, 502, 150, 22); x.stroke();
    txt(x, '\uE01B LAST ORDERS! \uE01B', 256, 52, 44, '#f0b440'); txt(x, 'EMERGENCY MEETING', 256, 112, 38, '#ff5252');
    const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true })); sign.scale.set(0.9, 0.28, 1); sign.position.y = 2.3; b.add(sign);
    this.grp.add(b); this.bellGrp = b;
    // trapdoors (only an imposter sees them glow)
    this.ventMeshes = VENTS.map(v => { const m = new THREE.Group(); m.position.set(v.at[0], fy(v.at[0], v.at[1]) + 0.012, v.at[1]);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.8), lam(0x3a2414)); m.add(lid);
      for (let i = -1; i <= 1; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.025, 0.03), lam(0x241408)); s.position.set(0, 0.01, i * 0.22); m.add(s); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14), lam(0x888888)); ring.rotation.x = Math.PI / 2; ring.position.set(0.28, 0.02, 0); m.add(ring);
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 32), new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.01; glow.name = 'glow'; m.add(glow);
      this.grp.add(m); return m; });
    // the job markers: a "!" over every job you've still to do, a ring on the floor where you stand to do it
    const mk = (col) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x2 = cv.getContext('2d'); x2.fillStyle = col; x2.beginPath(); x2.arc(64, 64, 56, 0, 7); x2.fill(); x2.lineWidth = 8; x2.strokeStyle = '#000'; x2.stroke(); txt(x2, '!', 64, 70, 90, '#000'); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
    this.markTex = { task: mk('#f0b440'), fix: mk('#ff3b3b') };
    this.marks = new Map();
    const addMark = (key, at, kind) => { const gr = new THREE.Group(); gr.position.set(at[0], fy(at[0], at[1]), at[1]);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.markTex[kind], depthTest: false, transparent: true })); s.scale.setScalar(0.32); s.position.y = 2.55; s.renderOrder = 20; gr.add(s);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 32), new THREE.MeshBasicMaterial({ color: kind === 'fix' ? 0xff3b3b : 0xffd400, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; gr.add(ring);
      gr.visible = false; this.grp.add(gr); this.marks.set(key, gr); };
    for (const t of TASKS) addMark(t.id, t.at, 'task');
    addMark('fuse', FUSE.at, 'fix'); VALVES.forEach((v, i) => addMark('valve' + i, v.at, 'fix'));
    // every job has its own station, so you can see where it is: the kit for the job on a little stand, and a sign
    // hanging over it with its name (the fuse box and the two keg valves too)
    for (const t of TASKS) this.grp.add(this.station(t.id, t.at, TASK_SIGN[t.id], t.kit));
    // security: the desk against the staff room wall, four monitors on it, a chair; and the four cameras round the place
    { const D = new THREE.Group(); D.position.set(SECURITY.desk[0], 0, SECURITY.desk[1]); D.rotation.y = Math.PI / 2; const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); D.add(o); return o; };
      add(new THREE.BoxGeometry(1.4, 0.05, 0.62), lam(0x3a3f48), 0, 0.76, 0); for (const x of [-0.66, 0.66]) add(new THREE.BoxGeometry(0.05, 0.74, 0.58), lam(0x2a2e35), x, 0.37, 0);
      const scr = document.createElement('canvas'); scr.width = 256; scr.height = 160; { const g = scr.getContext('2d'); g.fillStyle = '#0b1a12'; g.fillRect(0, 0, 256, 160); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(160,255,170,${Math.random() * 0.25})`; g.fillRect(Math.random() * 256, Math.random() * 160, 2, 1); } g.fillStyle = '#7dff8a'; g.font = '700 22px monospace'; g.fillText('CAM', 14, 34); g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(230, 22, 7, 0, 7); g.fill(); }
      const st = new THREE.CanvasTexture(scr); st.colorSpace = THREE.SRGBColorSpace;
      for (let i = 0; i < 4; i++) { const x = (i % 2 ? 0.27 : -0.27), y = 1.08 + Math.floor(i / 2) * 0.34; add(new THREE.BoxGeometry(0.5, 0.31, 0.05), lam(0x111111), x, y, -0.2); const m = add(new THREE.PlaneGeometry(0.46, 0.27), new THREE.MeshBasicMaterial({ map: st, toneMapped: false }), x, y, -0.172); m.userData.screen = true; }
      add(new THREE.BoxGeometry(0.06, 0.32, 0.06), lam(0x222222), 0, 0.92, -0.22); add(new THREE.BoxGeometry(0.44, 0.02, 0.15), lam(0x222222), 0, 0.79, 0.1);
      add(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 16), lam(0x1a1a1a), 0, 0.47, 0.62); add(new THREE.BoxGeometry(0.44, 0.48, 0.06), lam(0x1a1a1a), 0, 0.75, 0.85); add(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 8), lam(0x555555), 0, 0.22, 0.62);
      this.grp.add(D); this.secDesk = D;
      this.grp.add(this.station('security', SECURITY.at, '\uE070 SECURITY', [SECURITY.desk[0], 0, SECURITY.desk[1], Math.PI / 2, 'none']));
      this.camLeds = CAMS.map(c => { const g = new THREE.Group(); g.position.set(...c.at); g.lookAt(...c.look); g.userData.secCam = true;
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.3), lam(0xe8e8e8)); body.position.z = 0.05; g.add(body);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.36), lam(0xd0d0d0)); hood.position.set(0, 0.08, 0.06); g.add(hood);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 16), lam(0x111111)); lens.rotation.x = Math.PI / 2; lens.position.z = 0.21; g.add(lens);
        const glass = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), new THREE.MeshBasicMaterial({ color: 0x1a3a5a })); glass.position.z = 0.232; g.add(glass);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0x330000 })); led.position.set(0.055, 0.035, 0.205); g.add(led);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), lam(0x9aa0a6)); arm.position.set(0, 0.04, -0.18); arm.rotation.x = Math.PI / 2; g.add(arm);
        this.grp.add(g); return led; }); }
    this.grp.add(this.station('fuse', FUSE.at, '\uE063 FUSE BOX', FUSE.kit)); VALVES.forEach((v, i) => this.grp.add(this.station('valve', v.at, '\uE049 ' + v.name)));
    // a frying pan for the kill (it comes down on their head)
    // the kill: a small kitchen knife (blade along +x: the point at the end, the handle back at the origin)
    this.knife = new THREE.Group(); {
      const steel = new THREE.MeshPhongMaterial({ color: 0xe6ebf0, shininess: 140, specular: 0xffffff, emissive: 0x2a2a2a }), add = (geo, m, x, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); this.knife.add(o); return o; };
      const blade = new THREE.Shape(); blade.moveTo(0, -0.012); blade.lineTo(0.13, -0.012); blade.quadraticCurveTo(0.16, -0.008, 0.175, 0.012); blade.lineTo(0, 0.016); blade.closePath();
      const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.003, bevelEnabled: false }); bg.translate(0.105, 0, -0.0015); this.knifeBlade = add(bg, steel, 0);
      add(new THREE.BoxGeometry(0.11, 0.024, 0.016), lam(0x1d1d1d), 0.05); for (const x of [0.025, 0.075]) add(new THREE.CylinderGeometry(0.004, 0.004, 0.018, 6), steel, x, 0, 0).rotation.x = Math.PI / 2;      // the handle and its rivets
      add(new THREE.BoxGeometry(0.008, 0.032, 0.02), steel, 0.105);      // the bolster
      this.knifeBlood = add(new THREE.BoxGeometry(0.06, 0.02, 0.0045), lam(0x8e0a14), 0.25, 0.003); this.knifeBlood.visible = false; }      // (after the first stab: blood on the end of the blade)
    this.knife.visible = false; this.grp.add(this.knife);
  }
  // the bodies: the player's own character, flat out on the floor, cartoon style (X eyes, stars going round, a splat)
  makeBody(b) {
    const g = this.g, live = this.avatar(b.id), fy = g.room.floorAt ? g.room.floorAt(b.at.x, b.at.z) : 0;
    b.grp = new THREE.Group(); b.grp.position.set(b.at.x, fy, b.at.z); this.grp.add(b.grp);
    // lined up with the body (it lies on its back along its own facing, head behind where it stood)
    const yaw = live && live.c && live.c.rag ? live.c.rag.yaw : Math.random() * 6.28;
    // the body is their own character. Your own death, and anyone with no model of their own to lay out (Ronnie has no
    // first-person body), get a model of the character made for the body: it was a blue blob
    let av = live;
    if (!live || !live.layOut || b.id === this.me) { try { b.pup = this.net.makeAvatar && this.net.makeAvatar({ id: 'body_' + b.id, name: '', char: b.char || 'ronnie' }); if (b.pup && b.pup.emote) b.pup.emote.never = true; } catch (e) { b.pup = null; }
      if (b.pup) { b.pup.impBody = true; b.pup.layK = 0; b.pup.tag.visible = false; b.pup.c.rag.placeAt(b.at.x, b.at.z, yaw); av = b.pup; } }
    const kH = av && av.c && av.c.rag ? av.c.rag.height / 1.68 : 1; b.grp.rotation.y = yaw;
    // the pool of blood: dark, glossy, an irregular spread that seeps out from under the body over a few seconds
    { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); const blob = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rr = r * (0.82 + 0.18 * Math.sin(a * 3 + cx) + 0.1 * Math.sin(a * 7 + cy)); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); };
      blob(128, 120, 92, '#5a0008'); blob(150, 150, 60, '#5a0008'); blob(96, 90, 54, '#5a0008'); blob(124, 118, 70, '#7a000c'); blob(140, 140, 40, '#8e0a14');
      x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.ellipse(110, 96, 22, 8, -0.5, 0, 7); x.fill();
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      b.pool = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * kH, 1.5 * kH), new THREE.MeshPhongMaterial({ map: t, transparent: true, shininess: 120, specular: 0x552222, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      b.pool.renderOrder = 3; b.pool.rotation.x = -Math.PI / 2; b.pool.position.set(0, 0.012, -0.3 * kH); b.pool.scale.setScalar(0.05); b.grp.add(b.pool); b.poolT = 0; }
    // the white tape outline round where they lie, like a crime scene
    { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const x = cv.getContext('2d'); x.lineCap = x.lineJoin = 'round';
      const fig = (w, col) => { x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w; x.beginPath(); x.arc(128, 46, 24 + w / 2 - 6, 0, 7); x.fill();
        const seg = (pts) => { x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); x.stroke(); };
        x.lineWidth = w + 34; seg([[128, 78], [128, 176]]); x.lineWidth = w + 16;
        seg([[146, 92], [196, 60], [224, 22]]); seg([[110, 92], [64, 132], [44, 182]]); seg([[138, 176], [170, 240], [196, 304]]); seg([[118, 176], [104, 244], [92, 306]]); };
      fig(10, '#ffffff'); x.globalCompositeOperation = 'destination-out'; fig(0, '#000'); x.globalCompositeOperation = 'source-over';
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1.25 * kH, 1.56 * kH), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
      o.renderOrder = 4; o.rotation.x = -Math.PI / 2; o.position.set(0, 0.014, 0.08 * kH); b.grp.add(o); b.outline = o; }      // (centred on the whole body: head at -0.7, feet at +0.9 from the hips)
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); txt(x, '\uE04C  \uE04C', 128, 64, 70, '#fff'); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    b.eyes = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); b.eyes.scale.set(0.34, 0.17, 1); b.eyes.renderOrder = 21; b.grp.add(b.eyes);
    b.stars = []; for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd400 : 0xffffff })); b.grp.add(s); b.stars.push(s); }
    if (!av) { const blob = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.9, 4, 10), new THREE.MeshLambertMaterial({ color: 0x5b6cff })); blob.rotation.z = Math.PI / 2; blob.position.y = 0.2; b.grp.add(blob); }
    // the pan coming down
    // the knife: two quick stabs from the killer's side, then out and gone
    { const kp = b.by ? this.posOf(b.by) : null; let dx = kp ? kp.x - b.at.x : Math.sin(yaw), dz = kp ? kp.z - b.at.z : Math.cos(yaw); const l = Math.hypot(dx, dz) || 1;
      this.knT = 0.001; this.knHits = 0; this.knAt = b.at.clone().setY(fy + 1.18 * kH); this.knDir = new THREE.Vector3(dx / l, 0.25, dz / l).normalize(); this.knifeBlood.visible = false; }
    sfx('kill', b.at, 1); setTimeout(() => sfx('body_fall', b.at, 0.8), 120);
  }
  // one job's station: the kit for it (pub stuff), on the spot, and its sign hanging above
  station(id, at, label, kit) {
    const g = new THREE.Group(), room = this.g.room, fy = room.floorAt ? room.floorAt(at[0], at[1]) : 0; g.position.set(at[0], fy, at[1]);
    const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), steel = new THREE.MeshPhongMaterial({ color: 0xb8bcc2, shininess: 90 }), dark = lam(0x1d1d1d), wood = lam(0x6a4426);
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r1, r2, h, n = 16) => new THREE.CylinderGeometry(r1, r2, h, n);
    const stand = (h = 0.9) => { add(C(0.04, 0.04, h, 10), dark, 0, h / 2, 0); add(C(0.2, 0.22, 0.03, 18), dark, 0, 0.015, 0); add(B(0.42, 0.04, 0.32), wood, 0, h, 0); return h + 0.02; };
    // the kit: a little bit of the pub for each job (kept off to the side of where you stand)
    const k = new THREE.Group(); k.position.set(0.55, 0, 0); g.add(k);
    const onTop = !!kit, none = kit && kit[4] === 'none'; if (kit) { k.position.set(kit[0] - at[0], kit[1], kit[2] - at[1]); k.rotation.y = kit[3] || 0; } if (none) k.visible = false;      /* (on the bar / on a wall / the pub's own machine) */ const kadd = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); k.add(o); return o; };
    const top = () => { if (onTop) return 0; kadd(C(0.04, 0.04, 0.9, 10), dark, 0, 0.45, 0); kadd(C(0.2, 0.22, 0.03, 18), dark, 0, 0.015, 0); kadd(B(0.44, 0.04, 0.34), wood, 0, 0.92, 0); return 0.94; };
    if (id === 'guinness') { const y = top();      // a proper Guinness font on the bar: black column, the gold harp, a chrome spout, the tap handle, a drip tray, a pint settling
      kadd(C(0.045, 0.05, 0.04, 18), dark, 0, y + 0.02, -0.05); kadd(C(0.032, 0.032, 0.36, 16), dark, 0, y + 0.2, -0.05); kadd(new THREE.SphereGeometry(0.034, 14, 8), dark, 0, y + 0.38, -0.05);
      kadd(new THREE.CircleGeometry(0.03, 18), lam(0xd4af37, { emissive: 0x332200 }), 0, y + 0.3, -0.017); kadd(B(0.012, 0.012, 0.09), steel, 0, y + 0.27, -0.005); kadd(C(0.007, 0.005, 0.05, 8), steel, 0, y + 0.245, 0.04);
      kadd(B(0.016, 0.08, 0.016), dark, 0, y + 0.43, -0.03, -0.3); kadd(B(0.16, 0.012, 0.11), lam(0x2a2a2a), 0, y + 0.006, 0.04);
      kadd(pintGeo(), pintMat(), 0, y + 0.087, 0.04); }      // (the game's one pint: pint.js)
    else if (id === 'barrel' || id === 'keg' || id === 'valve') { for (const dx of id === 'barrel' ? [-0.18, 0.18] : [0]) { kadd(C(0.2, 0.2, 0.6, 20), steel, dx, 0.3, 0); for (const yy of [0.08, 0.52]) kadd(new THREE.TorusGeometry(0.2, 0.015, 6, 20), steel, dx, yy, 0, Math.PI / 2); kadd(C(0.05, 0.05, 0.06, 10), lam(id === 'valve' ? 0xd81b2a : 0x2a6df4), dx, 0.63, 0); }
      if (id === 'keg') { kadd(C(0.02, 0.02, 0.6, 8), dark, 0.32, 0.3, 0); kadd(C(0.09, 0.09, 0.03, 20), lam(0xffffff), 0.32, 0.66, 0, Math.PI / 2); kadd(B(0.01, 0.07, 0.005), lam(0xd81b2a), 0.32, 0.68, 0.017, 0, 0, 0.6); } }
    else if (id === 'till' && onTop) {      // the card machine on the bar: in its cradle, the screen lit, a receipt curling out
      kadd(B(0.1, 0.03, 0.14), dark, 0, 0.015, 0); kadd(B(0.08, 0.025, 0.17), lam(0x2b2f36), 0, 0.045, 0.01, -0.35); kadd(B(0.06, 0.004, 0.05), lam(0x39ff14, { emissive: 0x226622 }), 0, 0.068, -0.03, -0.35);
      for (let i = 0; i < 9; i++) kadd(B(0.012, 0.004, 0.01), lam(0xdddddd), -0.02 + (i % 3) * 0.02, 0.062, 0.02 + Math.floor(i / 3) * 0.02, -0.35); kadd(B(0.05, 0.002, 0.08), lam(0xfafafa), 0, 0.06, -0.1, 0.5); }
    else if (id === 'rota' && onTop) {      // the staff cupboard on the back wall: two doors, the clock-in machine on the front, the rota pinned up
      kadd(B(1.0, 1.9, 0.45), lam(0x8a6a48), 0, 0.95, 0); for (const sx of [-0.25, 0.25]) { kadd(B(0.48, 1.8, 0.02), lam(0x9c7a54), sx, 0.95, 0.235); kadd(C(0.01, 0.01, 0.14, 8), steel, sx > 0 ? 0.03 : -0.03, 1.0, 0.255); }
      kadd(B(0.18, 0.24, 0.08), dark, 0.25, 1.35, 0.28); kadd(B(0.12, 0.05, 0.005), lam(0x39ff14, { emissive: 0x115511 }), 0.25, 1.42, 0.322); kadd(B(0.03, 0.08, 0.01), lam(0x888888), 0.25, 1.28, 0.322);
      kadd(B(0.32, 0.42, 0.005), lam(0xf5f0e0), -0.22, 1.45, 0.247); for (let i = 0; i < 6; i++) kadd(B(0.26, 0.012, 0.002), lam(0x555555), -0.22, 1.6 - i * 0.055, 0.25); }
    else if (id === 'till' || id === 'rota') { const y = top(); kadd(B(0.12, 0.18, 0.06), dark, 0, y + 0.09, 0, -0.3); kadd(B(0.09, 0.06, 0.005), lam(0x39ff14, { emissive: 0x115511 }), 0, y + 0.14, 0.033, -0.3); if (id === 'rota') kadd(B(0.3, 0.3, 0.02), lam(0xf5f0e0), 0, y + 0.45, -0.1); }
    else if (id === 'jukebox' || id === 'slots' || id === 'fruit') { const col = id === 'jukebox' ? 0xc62828 : id === 'slots' ? 0x2c3e8f : 0x6a1b9a; kadd(B(0.6, 1.4, 0.45), lam(col), 0, 0.7, 0); kadd(C(0.3, 0.3, 0.45, 20, 1, false, 0, Math.PI), lam(col), 0, 1.4, 0, Math.PI / 2, 0, Math.PI / 2);
      kadd(B(0.46, 0.4, 0.01), lam(0xffd400, { emissive: 0x664400 }), 0, 1.0, 0.23); for (let i = 0; i < 3; i++) kadd(B(0.1, 0.14, 0.012), lam(0xffffff), -0.13 + i * 0.13, 1.0, 0.235); if (id === 'fruit') kadd(C(0.12, 0.1, 0.14, 14), lam(0xd4af37), 0, 0.07, 0.4); }
    else if (id === 'toilet') { kadd(C(0.18, 0.13, 0.38, 18), lam(0xf8f8f8), 0, 0.19, 0); kadd(B(0.36, 0.38, 0.16), lam(0xf8f8f8), 0, 0.52, -0.18); kadd(new THREE.TorusGeometry(0.16, 0.03, 8, 18), lam(0xf8f8f8), 0, 0.39, 0, Math.PI / 2);
      kadd(C(0.012, 0.012, 0.6, 8), lam(0xb5651d), 0.25, 0.42, 0.1); kadd(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xd32f2f), 0.25, 0.1, 0.1, Math.PI); }
    else if (id === 'looroll') { kadd(B(0.5, 0.04, 0.4), steel, 0, 0.3, 0); for (const yy of [0.04, 0.3, 0.56]) kadd(B(0.5, 0.02, 0.4), steel, 0, yy, 0); for (let i = 0; i < 12; i++) kadd(C(0.055, 0.055, 0.11, 14), lam(0xffffff), -0.17 + (i % 4) * 0.115, (i < 4 ? 0.1 : i < 8 ? 0.37 : 0.63), -0.09 + (Math.floor(i / 2) % 2) * 0.18); }
    else if (id === 'bookings' && onTop) { kadd(B(0.42, 0.02, 0.28), lam(0x7a1f3d), 0, 0.01, 0); kadd(B(0.4, 0.022, 0.26), lam(0xfff8dc), 0, 0.022, 0); kadd(B(0.006, 0.024, 0.26), lam(0x5a1028), 0, 0.024, 0); for (let i = 0; i < 6; i++) kadd(B(0.15, 0.002, 0.006), lam(0x555555), -0.1 + (i % 2) * 0.2, 0.034, -0.09 + Math.floor(i / 2) * 0.07); kadd(C(0.005, 0.005, 0.14, 6), lam(0x1a1a1a), 0.12, 0.04, 0.06, 0, 0.6, Math.PI / 2); }      // (the bookings ledger, open on the worktop, a pen on it)
    else if (id === 'bookings') { kadd(B(0.08, 1.0, 0.08), wood, 0, 0.5, 0); kadd(B(0.5, 0.04, 0.36), wood, 0, 1.02, 0, -0.35); kadd(B(0.44, 0.02, 0.3), lam(0xfff8dc), 0, 1.05, 0.01, -0.35); kadd(B(0.005, 0.03, 0.3), lam(0x7a1f3d), 0, 1.06, 0.01, -0.35); }
    else if (id === 'fryer') { kadd(B(0.55, 0.9, 0.55), steel, 0, 0.45, 0); kadd(B(0.45, 0.02, 0.45), lam(0xd9a03a), 0, 0.905, 0); kadd(B(0.22, 0.12, 0.2), new THREE.MeshBasicMaterial({ color: 0x333333, wireframe: true }), 0.1, 0.98, 0); kadd(C(0.01, 0.01, 0.35, 6), dark, 0.1, 1.05, 0.25, Math.PI / 2 - 0.4); }
    else if (id === 'empties') { const y = top(); kadd(C(0.18, 0.18, 0.02, 20), steel, 0, y + 0.01, 0); for (let i = 0; i < 6; i++) kadd(C(0.035, 0.028, 0.14, 10, 1, true), new THREE.MeshPhongMaterial({ color: 0xddeeff, transparent: true, opacity: 0.5 }), Math.cos(i) * 0.1, y + 0.08, Math.sin(i) * 0.1); }
    else if (id === 'tables') { kadd(B(0.4, 0.5, 0.3), lam(0xffd400), 0, 0.3, 0); kadd(C(0.12, 0.1, 0.22, 14), lam(0x1565c0), 0.05, 0.66, 0); kadd(C(0.035, 0.035, 0.18, 10), lam(0x29b6ff), -0.12, 0.64, 0.05); kadd(B(0.04, 0.05, 0.03), lam(0xffffff), -0.12, 0.76, 0.05); }
    else if (id === 'fuse') { if (!onTop) kadd(B(0.06, 1.3, 0.06), dark, 0, 0.65, 0); kadd(B(0.5, 0.6, 0.14), lam(0x7a7f87), 0, 1.4, 0.07); kadd(B(0.44, 0.54, 0.01), lam(0xd8d8d8), 0, 1.4, 0.145); kadd(B(0.18, 0.12, 0.003), lam(0xffd400), 0, 1.58, 0.152); for (let i = 0; i < 6; i++) kadd(B(0.04, 0.07, 0.03), lam(i === 2 ? 0xd81b2a : 0x222222), -0.15 + i * 0.06, 1.36, 0.16);
      kadd(C(0.015, 0.015, 1.4, 8), lam(0x444444), 0.2, 0.7, 0.03); }
    else if (id === 'dishes') { kadd(B(1.0, 0.9, 0.6), steel, 0, 0.45, 0); kadd(B(0.8, 0.05, 0.45), lam(0x5f6368), 0, 0.88, 0); kadd(C(0.012, 0.012, 0.3, 8), steel, 0, 1.05, -0.22); kadd(C(0.01, 0.01, 0.18, 8), steel, 0, 1.2, -0.13, Math.PI / 2);
      for (let i = 0; i < 4; i++) { kadd(C(0.13 - i * 0.015, 0.11 - i * 0.015, 0.1, 18), lam(0x3a3a3a), 0.2 - i * 0.02, 0.95 + i * 0.1, 0.02); } kadd(B(0.05, 0.08, 0.05), lam(0x2e7d32), -0.35, 0.95, -0.15); kadd(B(0.09, 0.03, 0.06), lam(0xffd400), -0.3, 0.93, 0.1); }
    else if (id === 'cutlery') { kadd(B(0.6, 0.04, 0.4), lam(0x5a3a22), 0, 0.85, 0); for (const sx of [-0.25, 0.25]) for (const sz of [-0.16, 0.16]) kadd(C(0.015, 0.015, 0.85, 8), lam(0x5a3a22), sx, 0.42, sz);
      kadd(B(0.3, 0.05, 0.22), lam(0x7a5a3a), 0, 0.9, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) kadd(B(0.012, 0.004, 0.16), steel, -0.11 + i * 0.075 + j * 0.006, 0.93, 0); kadd(B(0.24, 0.06, 0.18), lam(0xffffff), 0, 0.88, 0.25); }
    else if (id === 'candles') { const y = top(); kadd(C(0.1, 0.12, 0.02, 18), lam(0xd4af37), 0, y + 0.01, 0); kadd(C(0.012, 0.015, 0.2, 10), lam(0xd4af37), 0, y + 0.11, 0); for (let i = 0; i < 3; i++) { const a = i * 2.09; kadd(C(0.008, 0.008, 0.08, 8), lam(0xd4af37), Math.cos(a) * 0.06, y + 0.22, Math.sin(a) * 0.06, 0, 0, Math.cos(a) * 0.6); kadd(C(0.016, 0.016, 0.12, 12), lam(0xfdf6e3), Math.cos(a) * 0.09, y + 0.31, Math.sin(a) * 0.09); } }
    else if (id === 'parasol') { kadd(C(0.22, 0.25, 0.08, 18), lam(0x333333), 0, 0.04, 0); kadd(C(0.02, 0.02, 2.2, 10), lam(0xc8c8c8), 0, 1.1, 0); kadd(C(0.07, 0.02, 1.2, 12), lam(0x2e7d32), 0, 1.6, 0); kadd(new THREE.TorusGeometry(0.07, 0.01, 6, 16), lam(0xffffff), 0, 1.2, 0, Math.PI / 2); kadd(C(0.008, 0.008, 0.18, 6), lam(0x555555), 0.05, 1.0, 0, 0, 0, 1.2); }
    else if (id === 'gglasses') { kadd(B(1.2, 0.05, 0.5), wood, 0, 0.74, 0); for (const sx of [-0.5, 0.5]) kadd(B(0.05, 0.74, 0.5), wood, sx, 0.37, 0); for (let i = 0; i < 5; i++) kadd(C(0.035, 0.028, 0.14, 10, 1, true), new THREE.MeshPhongMaterial({ color: 0xddeeff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), -0.4 + i * 0.2, 0.84, (i % 2) * 0.12 - 0.06); kadd(B(0.36, 0.12, 0.26), lam(0x6d4c2a), 0.3, 0.83, 0.1); }
    else if (id === 'wine') {      // on the back counter: an open bottle of red, the waiter's friend corkscrew beside it, three glasses, a cloth
      kadd(C(0.036, 0.036, 0.22, 14), lam(0x16341a), -0.12, 0.11, -0.02); kadd(C(0.013, 0.032, 0.08, 12), lam(0x16341a), -0.12, 0.26, -0.02); kadd(C(0.014, 0.014, 0.05, 10), lam(0x7a1020), -0.12, 0.31, -0.02);
      kadd(B(0.062, 0.07, 0.004), lam(0xf4ecd8), -0.12, 0.1, 0.016); kadd(B(0.012, 0.012, 0.11), steel, 0.02, 0.006, 0.07, 0, 0.4); kadd(B(0.02, 0.012, 0.05), lam(0x5a2e18), 0.04, 0.008, 0.03, 0, 0.4);
      const gm = new THREE.MeshPhongMaterial({ color: 0xe6f2f4, transparent: true, opacity: 0.45, shininess: 90, side: THREE.DoubleSide });
      for (let i = 0; i < 3; i++) { const x = 0.06 + i * 0.09, z = -0.06; kadd(C(0.03, 0.03, 0.004, 14), gm, x, 0.002, z); kadd(C(0.004, 0.004, 0.08, 6), gm, x, 0.044, z); kadd(C(0.034, 0.018, 0.07, 14, 1, true), gm, x, 0.12, z); if (i === 0) kadd(C(0.026, 0.02, 0.025, 14), lam(0x6a0f22), x, 0.1, z); }
      kadd(B(0.16, 0.006, 0.1), lam(0xf8f8f4), -0.02, 0.003, 0.12, 0, 0.3); }
    else if (id === 'napkins') {      // on the waiter's station: a burgundy napkin folded into a bishop's mitre, two more lying flat waiting
      const lin = lam(0x7a1424); kadd(B(0.1, 0.012, 0.1), lin, 0, 0.006, 0.02); kadd(B(0.1, 0.012, 0.1), lin, 0, 0.018, 0.02, 0, 0.3);
      kadd(new THREE.ConeGeometry(0.05, 0.14, 4), lin, 0, 0.1, -0.05, 0, Math.PI / 4); }
    else if (id === 'bulbs') {      // an aluminium stepladder opened up under the chandelier, a box of new candle bulbs on the floor beside it
      const al = new THREE.MeshPhongMaterial({ color: 0xc8ccd0, shininess: 70 });
      for (const sx of [-0.2, 0.2]) { kadd(B(0.035, 1.5, 0.05), al, sx, 0.74, -0.18, 0.22); kadd(B(0.035, 1.5, 0.05), al, sx, 0.74, 0.18, -0.22); }      // (front and back legs lean in to meet at the top)
      for (let i = 0; i < 4; i++) { const y = 0.3 + i * 0.32; kadd(B(0.4, 0.025, 0.11), al, 0, y, -0.18 - (0.74 - y) * 0.224 - 0.03); }      // the treads, on the front legs
      kadd(B(0.44, 0.04, 0.26), lam(0xe0e0e0), 0, 1.47, 0); kadd(B(0.46, 0.05, 0.03), lam(0xd32f2f), 0, 1.5, 0.12);
      kadd(B(0.24, 0.12, 0.16), lam(0xd8c090), 0.45, 0.06, 0.1); for (let i = 0; i < 4; i++) kadd(new THREE.SphereGeometry(0.022, 8, 6), lam(0xf4f0e0), 0.37 + i * 0.05, 0.13, 0.1); }
    else if (id === 'bbq') {      // a big black barbecue: the firebox on legs, the lid propped open, the grill with burgers on, glowing coals, a side shelf with buns, the gas bottle
      const blk2 = lam(0x1a1a1a), glow = new THREE.MeshBasicMaterial({ color: 0xff5a10 });
      kadd(B(0.9, 0.3, 0.5), blk2, 0, 0.85, 0); for (const sx of [-0.4, 0.4]) for (const sz of [-0.2, 0.2]) kadd(C(0.02, 0.02, 0.7, 8), blk2, sx, 0.35, sz);
      kadd(B(0.8, 0.02, 0.4), glow, 0, 0.96, 0); for (let i = 0; i < 12; i++) kadd(B(0.008, 0.012, 0.42), lam(0x555555), -0.38 + i * 0.07, 1.0, 0);
      kadd(B(0.9, 0.42, 0.05), blk2, 0, 1.2, -0.27, -0.25); kadd(B(0.3, 0.03, 0.03), steel, 0, 1.38, -0.3);
      for (let i = 0; i < 5; i++) kadd(C(0.05, 0.05, 0.022, 14), lam(i % 2 ? 0x5a2e14 : 0x7a3e1a), -0.3 + i * 0.15, 1.02, (i % 2) * 0.12 - 0.04);
      kadd(B(0.3, 0.03, 0.4), wood, 0.62, 0.92, 0); for (let i = 0; i < 3; i++) kadd(new THREE.SphereGeometry(0.05, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xe0a050), 0.6, 0.94, -0.12 + i * 0.12);
      kadd(C(0.11, 0.11, 0.45, 14), lam(0x2e6ad8), -0.62, 0.23, 0.05); kadd(C(0.03, 0.03, 0.06, 8), steel, -0.62, 0.48, 0.05); kadd(B(0.12, 0.2, 0.012), lam(0x111111), 0.0, 0.85, 0.256); }
    else if (id === 'baskets') {      // on the pub's back wall: a black bracket, a hanging basket full of trailing flowers, the outside tap, a green watering can
      kadd(B(0.04, 0.3, 0.04), dark, 0, 1.85, 0.02); kadd(B(0.04, 0.04, 0.42), dark, 0, 2.0, 0.21); for (const a of [0, 2.1, 4.2]) kadd(C(0.004, 0.004, 0.4, 4), lam(0x555555), Math.cos(a) * 0.08, 1.8, 0.4 + Math.sin(a) * 0.08, Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2);
      kadd(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam(0x3a2a1a), 0, 1.62, 0.42); kadd(new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x3a8a2a), 0, 1.6, 0.42);
      for (let i = 0; i < 12; i++) { const a = i * 0.52; kadd(new THREE.SphereGeometry(0.04, 8, 6), lam([0xe8407a, 0xffffff, 0xa040e8, 0xff8a20][i % 4]), Math.cos(a) * 0.17, 1.68 + (i % 3) * 0.03, 0.42 + Math.sin(a) * 0.17); }
      for (let i = 0; i < 6; i++) { const a = i; kadd(C(0.008, 0.004, 0.35, 4), lam(0x2e7a1e), Math.cos(a) * 0.18, 1.42, 0.42 + Math.sin(a) * 0.18); }
      kadd(B(0.08, 0.05, 0.08), steel, 0.55, 0.6, 0.04); kadd(C(0.012, 0.012, 0.08, 8), steel, 0.55, 0.55, 0.09); kadd(B(0.07, 0.02, 0.02), lam(0xc62828), 0.55, 0.64, 0.04);
      kadd(C(0.1, 0.11, 0.24, 14), lam(0x2e7d32), 0.45, 0.12, 0.42); kadd(C(0.015, 0.015, 0.3, 8), lam(0x2e7d32), 0.6, 0.22, 0.42, 0, 0, -0.9); kadd(C(0.04, 0.03, 0.04, 10), lam(0x1b5e20), 0.73, 0.32, 0.42, 0, 0, -0.9);
      kadd(new THREE.TorusGeometry(0.08, 0.012, 6, 14, Math.PI), lam(0x1b5e20), 0.45, 0.24, 0.42); }
    else if (id === 'stream') {      // a long-handled litter net leaning on the rail, a green wheelie bin, a couple of cans already fished out
      kadd(C(0.012, 0.012, 2.0, 8), lam(0x8a6a3a), 0, 0.9, 0.2, 0.5, 0, 0); kadd(new THREE.TorusGeometry(0.16, 0.012, 6, 18), lam(0xdddddd), 0, 1.75, 0.65, 0.5 + Math.PI / 2, 0, 0);
      kadd(new THREE.ConeGeometry(0.15, 0.25, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, 1.78, 0.75, 0.5 + Math.PI, 0, 0);
      kadd(B(0.5, 0.9, 0.55), lam(0x2e7d32), 0.65, 0.48, -0.1); kadd(B(0.54, 0.05, 0.6), lam(0x1b5e20), 0.65, 0.95, -0.15, -0.3); for (const sx of [0.45, 0.85]) kadd(C(0.07, 0.07, 0.05, 12), dark, sx, 0.07, -0.37, 0, 0, Math.PI / 2);
      kadd(C(0.03, 0.03, 0.11, 10), lam(0xc62828), 0.25, 0.03, 0.15, 0, 0, Math.PI / 2); kadd(C(0.03, 0.03, 0.11, 10), lam(0x1e88e5), 0.3, 0.03, 0.3, 0, 0.8, Math.PI / 2); }
    // the sign: hanging over the spot, double-sided, the job's name
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#1a0f0a'; rr(x, 4, 4, 504, 120, 26); x.fill(); x.lineWidth = 8; x.strokeStyle = '#d4af37'; rr(x, 8, 8, 496, 112, 22); x.stroke(); txt(x, label, 256, 66, 44, '#f0b440', 'center', 470);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true })); sign.scale.set(0.95, 0.24, 1); if (kit) { const d = Math.hypot(k.position.x, k.position.z), pull = d > 1e-3 ? Math.min(0.45, d) / d : 0; sign.position.set(k.position.x * (1 - pull), Math.max(2.05, kit[1] + 0.95), k.position.z * (1 - pull)); } else sign.position.set(0.55, 2.05, 0); g.add(sign);
    void stand; void add; return g;
  }
  dropBody(b) { if (b.grp) this.grp.remove(b.grp); if (b.pup) { try { b.pup.dispose(); } catch (e) {} b.pup = null; } }
  avatar(id) { if (id === this.me) return this.g.selfBody(); const p = this.net.players.get(id); return p && p.avatar; }
  // PEOPLE YOU CAN'T SEE ARE MOVED EVERY THIRD FRAME (main.js SquadPuppet.update, av.thin): with 20 in the pub, working out
  // everyone's walk and hands was over half of each frame's JavaScript, most of it for people behind you or behind a wall.
  // All still drawn as ever. Not while anything else is looking: the film, the replay, the security cameras
  thinFar() {
    const cam = this.g.camera, all = this.phase === 'over' || (this.film && this.film.t >= 0) || this.camsGame || this.g.renderer.xr.isPresenting || (this.replay && this.replay.playing), nw = performance.now(); let k = 0;
    if (!all) { _cF.setFromProjectionMatrix(_cM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); _cE.setFromMatrixPosition(cam.matrixWorld); }
    for (const np of this.net.players.values()) { const av = np.avatar; if (!av || !av.pos) continue; k++; if (all) { av.thin = 0; continue; }
      const p = av.pos; _cS.center.set(p.x, p.y - 0.7, p.z); _cS.radius = 2;
      if (Math.hypot(p.x - _cE.x, p.z - _cE.z) < 3) { av.thin = 0; continue; }
      if (!_cF.intersectsSphere(_cS)) { av.thin = k; continue; }      // (off the screen, with room to spare)
      if (!(nw < av.sightAt)) { av.sightAt = nw + 90 + Math.random() * 40; av.walled = !this.seen(_cE, av); }
      av.thin = av.walled ? k : 0; }
  }
  // is any of them in sight (head, chest, knees and either side of them)?
  seen(e, av) { const p = av.pos, d = Math.hypot(p.x - e.x, p.z - e.z) || 1, sx = -(p.z - e.z) / d * 0.6, sz = (p.x - e.x) / d * 0.6, room = this.g.room;      // (p.y: their eyes)
    for (const [k, h] of SEEN_AT) if (sightClear(room, e, _cP.set(p.x + sx * k, Math.max(0.3, p.y + h), p.z + sz * k))) return true; return false; }
  // every player's character in the right state: alive (normal), a body (flat on the floor), a ghost (gone, unless
  // you're a ghost too), down a trapdoor (gone)
  syncPuppets() {
    const meDead = !(this.mine() && this.mine().alive), noTag = false;
    // name tags stay over everyone (2.31.295: a room can be several of the same character; their name and colour, never the role: impRed stays off). Hidden bodies hide theirs (impVis)
    for (const np of this.net.players.values()) if (np.avatar) np.avatar.noTag = noTag || !!np.avatar.film;
    for (const p of this.players.values()) {
      const av = this.avatar(p.id); if (!av) continue;
      const body = this.bodies.find(b => b.id === p.id && !b.cleared);
      av.impBody = !!body; av.impHidden = !body && (!p.alive || p.vent) && !(p.id === this.me);
      av.tagLOS = true; av.impRed = false;      // (never a red / IMPOSTER tag: the role stays secret)
      if (p.id === this.me) av.impHidden = !p.alive;
      if (body && body.pup) { av.impHidden = true; av.impBody = false; }
      if (body && !av.impLaid) { av.impLaid = true; av.layK = 0; }      // (it lays itself out: see SquadPuppet.layOut)
      if (!body && av.impLaid) { av.impLaid = false; if (av.down > 0) av.down = 0.01; }
    }
    // ghosts see ghosts
    for (const p of this.players.values()) {
      const gp = this.ghostPups && this.ghostPups.get(p.id), want = meDead && !p.alive && p.id !== this.me && !(gp && gp.c && gp.c.rag && gp.c.rag.mesh); let s = this.ghostTags.get(p.id);      // (the floats there until their ghost is ready)
      if (want && !s) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d'); x.font = '150px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = 0.8; x.fillText('\uE07F', 128, 110); x.globalAlpha = 1;      // (no name: no names over anyone in Imposter)
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0.75, depthWrite: false })); s.scale.setScalar(0.6); this.grp.add(s); this.ghostTags.set(p.id, s); }
      if (s) s.visible = want;
    }
  }
  // ------------------------------------------------------------------ the buttons
  buildUI() {
    const st = document.createElement('style'); st.id = 'imp-style';
    st.textContent = `body.imposter #btn-eat, body.imposter #btn-throw, body.imposter #pu-hud { display: none !important; }
#imp-ui { position: fixed; right: max(12px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); display: none; flex-direction: column; align-items: flex-end; gap: 10px; z-index: 45; pointer-events: none; }
body.imposter.flat #imp-ui { display: flex; }
#imp-ui .row { display: flex; gap: 10px; }
#imp-ui button { pointer-events: auto; width: 86px; height: 86px; border-radius: 50%; border: 4px solid #fff; color: #fff; font: 900 13px "Arial Black", Arial; text-shadow: 0 2px 3px #000; box-shadow: 0 4px 0 rgba(0,0,0,0.4); display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.05; padding: 0; }
#imp-ui button b { font-size: 30px; display: block; } #imp-ui button[hidden] { display: none; } #imp-ui button.off { filter: grayscale(1) brightness(0.55); }
#imp-ui .use { background: #2a6df4; } #imp-ui .rep { background: #f4511e; } #imp-ui .kill { background: #c62828; width: 100px; height: 100px; } #imp-ui .sab { background: #6a1b9a; } #imp-ui .vent { background: #4e342e; } #imp-ui .map, #imp-ui .spec { background: #37474f; width: 70px; height: 70px; font-size: 11px; }
body.imposter.flat .imp-hide-flat { display: none !important; }
#imp-tasks { position: fixed; left: max(10px, env(safe-area-inset-left)); top: max(46px, calc(env(safe-area-inset-top) + 40px)); z-index: 44; width: min(372px, 46vw); box-sizing: border-box; background: linear-gradient(180deg, rgba(34,53,138,.94), rgba(18,29,88,.94) 55%, rgba(6,10,34,.94)); border: 2px solid rgba(240,180,64,.85); border-radius: 12px; padding: 6px 9px 7px; color: #fff3d6; font: 700 12px Arial; pointer-events: none; display: none; box-shadow: 0 4px 12px rgba(0,0,0,.45); }
body.imposter.flat #imp-tasks { display: block; } #imp-tasks.imp { border-color: #ff5252; } #imp-tasks.ghost { border-color: #9fb3d9; } #imp-tasks.sab { box-shadow: 0 0 0 3px #ff3b3b, 0 4px 12px rgba(0,0,0,.45); }
@media (max-aspect-ratio: 1/1) { body.compact-ui #imp-tasks { width: min(372px, calc(100vw - 20px)); } }
@media (max-height: 500px) { #imp-tasks { padding: 4px 8px 5px; width: min(340px, 40vw); } #imp-tasks .crew { gap: 3px; } #imp-tasks p { margin: 0; line-height: 1.15; } #imp-tasks .crew { margin: 1px 0 3px; } #imp-tasks h5 { margin-bottom: 2px; } }      /* (a phone on its side: tighter lines, so the list ends above SPRINT) */
/* (2.31.171, the owner's pick: docs/mockups/topleft.html option 1 CREW ROSTER: who you are and the crew left, everyone's face (out: greyed and crossed; your fellow imposter ringed red), the squad's jobs bar, then your own jobs) */
#imp-tasks h5 { margin: 0 0 4px; font: 900 11px 'Arial Black', Arial; letter-spacing: .05em; display: flex; justify-content: space-between; gap: 6px; } #imp-tasks h5 small { font: 900 10px Arial; color: #c9d3ff; align-self: center; white-space: nowrap; }
#imp-tasks .crew { display: flex; flex-wrap: wrap; gap: 5px; margin: 2px 0 5px; } #imp-tasks .crew .m { position: relative; display: inline-flex; } #imp-tasks .crew .m.out .tl-fc { filter: grayscale(1) brightness(.5); }
#imp-tasks .crew .m .x { position: absolute; inset: 3px; display: grid; place-items: center; } #imp-tasks .crew .m .x svg { width: 100%; height: 100%; }
#imp-tasks .jb { display: flex; align-items: center; gap: 6px; font: 900 10px 'Arial Black', Arial; letter-spacing: .04em; margin: 0 0 4px; white-space: nowrap; }
#imp-tasks .bar { flex: 1; height: 8px; border-radius: 4px; background: rgba(255,243,214,.18); position: relative; overflow: hidden; } #imp-tasks .bar i { position: absolute; inset: 0 auto 0 0; background: #a8d08d; border-radius: 4px; transition: width .4s; }
#imp-tasks p { margin: 2px 0; line-height: 1.25; } #imp-tasks.fit1 p { margin: 1px 0; line-height: 1.15; } #imp-tasks.fit1 h5 { margin-bottom: 2px; } #imp-tasks.fit1 .crew { gap: 3px; margin: 1px 0 3px; } #imp-tasks.fit1 .jb { margin-bottom: 2px; } #imp-tasks.fit3 p { font-size: 11px; line-height: 1.1; }      /* (the box fitting itself above the middle: drawTasks) */ #imp-tasks p.d { color: #a8d08d; text-decoration: line-through; } #imp-tasks p.note { color: #ff8a8a; font-weight: 900; } #imp-tasks .sabl { margin-top: 5px; background: #b00; border-radius: 8px; padding: 3px 6px; font: 900 12px Arial; text-align: center; }
#imp-ui .cd { position: absolute; font: 900 34px "Arial Black", Arial; } #imp-ui button { position: relative; }
#imp-splash { position: fixed; inset: 0; z-index: 66; display: none; align-items: center; justify-content: center; flex-direction: column; background: radial-gradient(circle, rgba(0,0,0,0.55), rgba(0,0,0,0.92)); color: #fff; text-align: center; pointer-events: none; font-family: "Arial Black", Arial; }
#imp-splash.on { display: flex; } #imp-splash h1 { font-size: clamp(34px, 9vw, 80px); margin: 0; letter-spacing: 2px; } #imp-splash p { font-size: clamp(15px, 3.6vw, 26px); margin: 10px 18px; } #imp-splash .imgs { display: flex; gap: 12px; margin-top: 12px; } #imp-splash img { width: 92px; height: 92px; border-radius: 50%; border: 4px solid currentColor; object-fit: cover; }
#imp-alert { position: fixed; left: 50%; top: max(70px, env(safe-area-inset-top)); transform: translateX(-50%); z-index: 44; display: none; padding: 8px 18px; border-radius: 14px; background: rgba(150,0,0,0.85); border: 3px solid #fff; color: #fff; font: 900 16px "Arial Black", Arial; text-align: center; pointer-events: none; animation: impflash 0.8s infinite alternate; }
#imp-alert.on { display: block; } @keyframes impflash { from { background: rgba(150,0,0,0.85); } to { background: rgba(255,40,40,0.95); } }
#imp-map { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 70; display: none; pointer-events: none; } #imp-map-close { position: absolute; top: 6px; right: 6px; z-index: 2; pointer-events: auto; font: 900 17px system-ui, sans-serif; color: #111; background: #f0b440; border: 3px solid #111; border-radius: 12px; padding: 7px 14px; box-shadow: 0 3px 0 #111; cursor: pointer; } #imp-map-close:active { transform: translateY(2px); box-shadow: 0 1px 0 #111; } #imp-map.on { display: block; } @media (max-width: 500px) { #imp-map-close { font-size: 14px !important; padding: 5px 10px !important; } }
#imp-map canvas { display: block; width: auto; height: auto; max-width: calc(100vw - 16px); max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); border-radius: 16px; border: 4px solid #f0b440; box-shadow: 0 10px 40px rgba(0,0,0,0.7); }
#imp-sabm { position: fixed; inset: 0; z-index: 67; display: none; align-items: center; justify-content: center; gap: 16px; background: rgba(0,0,0,0.55); flex-wrap: wrap; } #imp-sabm.on { display: flex; }
#imp-sabm button { width: 150px; height: 150px; border-radius: 22px; border: 4px solid #fff; background: #6a1b9a; color: #fff; font: 900 16px "Arial Black", Arial; } #imp-sabm button b { display: block; font-size: 48px; }`;
    document.head.appendChild(st); this.style = st;
    const ui = document.createElement('div'); ui.id = 'imp-ui';
    ui.innerHTML = `<div class="row"><button class="map">\uE092<br>MAP</button><button class="spec" hidden>\uE07E<br>WATCH</button></div>
<div class="row"><button class="vent" hidden><b>\uE0AC</b>TRAP<br>DOOR</button><button class="sab" hidden><b>\uE063</b>SABO-<br>TAGE</button></div>
<div class="row"><button class="rep" hidden><b>\uE01E</b>REPORT</button><button class="kill" hidden><b>\uE042</b>KILL<span class="cd"></span></button><button class="use"><b>\uE07B</b>USE</button></div>`;
    document.body.appendChild(ui); this.ui = ui; document.body.classList.add('imposter');
    const B = (c) => ui.querySelector('.' + c); this.B = { use: B('use'), rep: B('rep'), kill: B('kill'), sab: B('sab'), vent: B('vent'), map: B('map'), spec: B('spec') };
    const tap = (el, f) => { el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); f(); }); };
    tap(this.B.use, () => this.doUse()); tap(this.B.rep, () => this.doReport()); tap(this.B.kill, () => this.doKill()); tap(this.B.sab, () => this.openSab()); tap(this.B.vent, () => this.doVent()); tap(this.B.map, () => this.toggleMap()); tap(this.B.spec, () => this.doSpectate());
    this.splash = document.createElement('div'); this.splash.id = 'imp-splash'; document.body.appendChild(this.splash);
    this.tasksEl = document.createElement('div'); this.tasksEl.id = 'imp-tasks'; document.body.appendChild(this.tasksEl);
    this.alertEl = document.createElement('div'); this.alertEl.id = 'imp-alert'; document.body.appendChild(this.alertEl);
    this.mapEl = document.createElement('div'); this.mapEl.id = 'imp-map'; this.mapCv = document.createElement('canvas'); this.mapCv.width = 600; this.mapCv.height = 780; this.mapEl.appendChild(this.mapCv); { const cb = document.createElement('button'); cb.id = 'imp-map-close'; cb.textContent = '\uE04C CLOSE'; cb.addEventListener('click', (e) => { e.stopPropagation(); this.toggleMap(false); }); this.mapEl.appendChild(cb); } document.body.appendChild(this.mapEl);
    this.sabEl = document.createElement('div'); this.sabEl.id = 'imp-sabm'; this.sabEl.innerHTML = Object.entries(SAB).map(([k, s]) => `<button data-k="${k}"><b>${s.icon}</b>${s.name}${s.crit ? '<br><small>CRITICAL</small>' : ''}</button>`).join('') + '<button data-k="x" style="background:#444;width:90px;height:90px"><b>\uE04C</b></button>';
    document.body.appendChild(this.sabEl);
    this.sabEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); const b = e.target.closest('button'); this.sabEl.classList.remove('on'); if (b && b.dataset.k !== 'x') this.ask('imS', { k: b.dataset.k }); });
    // keys on a computer: E use, R report, Q kill, X sabotage, V trapdoor, M map
    this.onKey = (e) => { if (e.repeat || /input|textarea/i.test(e.target.tagName)) return; const k = e.key.toLowerCase();
      if (k === 'e') this.doUse(); else if (k === 'r') this.doReport(); else if (k === 'q') this.doKill(); else if (k === 'x') this.openSab(); else if (k === 'v') this.doVent(); else if (k === 'm') this.toggleMap(); else return; e.stopPropagation(); };
    window.addEventListener('keydown', this.onKey, true);
  }
  // ------------------------------------------------------------------ what's near me (for the buttons)
  near() {
    const me = this.mine(), h = this.g.player.head, out = {}; if (this.phase === 'waiting') { if (this.hd(h, CENTRE) < 1.6) out.use = { kind: 'start' }; return out; }
    if (!me || this.phase !== 'play' || this.vented) { if (this.vented) out.vent = this.vented; return out; }
    // a job, a fix, the bell
    if (this.sab && me.alive) { if (this.sab.k === 'lights' && this.hd(h, V(...FUSE.at)) < IMP.USE_R) out.use = { kind: 'fix', k: 'lights' };
      if (this.sab.k === 'keg') VALVES.forEach((v, i) => { if (!this.sab.fixed[i] && this.hd(h, V(...v.at)) < IMP.USE_R) out.use = { kind: 'fix', k: 'keg', part: i }; }); }
    if (!out.use) for (const id of me.tasks) { if (me.done.has(id)) continue; if (this.hd(h, V(...TASK[id].at)) < IMP.USE_R) { out.use = { kind: 'task', id }; break; } }
    if (!out.use && me.alive && this.hd(h, V(...SECURITY.at)) < IMP.USE_R) out.use = { kind: 'cams' };
    if (!out.use && me.alive && this.hd(h, CENTRE) < 1.6) out.use = { kind: 'bell' };
    if (me.alive) for (const b of this.bodies) if (!b.found && !b.cleared && this.hd(h, b.at) < IMP.REPORT_R && this.canSee(h, V(b.at.x, b.at.z).setY(0.9))) { out.body = b; break; }      // (never through a wall, 2.31.345)
    if (me.imp && me.alive) { let best = null, bd = IMP.KILL_R; for (const p of this.players.values()) { if (p.id === this.me || !p.alive || p.realImp || p.vent) continue; const q = this.posOf(p.id); if (!q) continue; const d = this.hd(h, q); if (d < bd && this.canSee(h, q)) { bd = d; best = p; } } out.victim = best;
      for (const v of VENTS) if (this.hd(h, V(...v.at)) < 1.0) { out.vent = v; break; } }
    return out;
  }
  doUse() {
    if (this.panel.open || (this.phase !== 'play' && this.phase !== 'waiting')) return; const n = this.near();
    if (!n.use) { if (n.body) return this.doReport(); return; }
    const u = n.use, me = this.mine();
    if (u.kind === 'start') { if (!this.host) return this.toast('THE HOST RINGS THE BELL TO START'); for (let i = 0; i < 3; i++) setTimeout(() => sfx('emergency', null, 1), i * 220); this.hostDeal(); return; }
    if (u.kind === 'bell') { if (this.emergLeft <= 0) return this.toast('YOU\'VE USED YOUR EMERGENCY MEETING'); if (this.emergCD > 0) return this.toast(`THE BELL'S READY IN ${Math.ceil(this.emergCD)}s`); if (this.sab && SAB[this.sab.k].crit) return this.toast('NOT DURING AN EMERGENCY! FIX THE KEG!'); for (let i = 0; i < 4; i++) setTimeout(() => sfx('alarm', null, 1), i * 160); this.toast('\uE01B DING DING DING!'); this.ask('imM', {}); return; }
    if (u.kind === 'fix') { const game = u.k === 'lights' ? makeGame('switches', { title: 'FIX THE LIGHTS' }) : makeGame('crank', { title: VALVES[u.part].name, hint: 'RELEASE THE PRESSURE', turns: 2 }); game.sabFix = true;
      this.panel.show(game, { onDone: () => this.ask('imF', { k: u.k, part: u.part }) }); return; }
    if (u.kind === 'cams') { this.openCams(); return; }
    if (u.kind === 'task') { const t = TASK[u.id];
      this.panel.show(makeGame(t.kind, t.o), { onDone: () => { if (me.imp) { me.done.add(u.id); this.toast('(FAKE JOB: YOU\'RE THE IMPOSTER)'); return; } this.ask('imT', { task: u.id }); this.toast(`\uE04A ${t.name.toUpperCase()}`); } }); }
  }
  // tapping the pub's real fruit machine in Imposter: if emptying it is one of your jobs (and you're close), that opens it
  useMachine() { const me = this.mine(); if (!me || this.phase !== 'play') return; if (!me.tasks.includes('fruit') || me.done.has('fruit')) return this.toast('NOT YOUR JOB');
    const n = this.near(); if (n.use && n.use.kind === 'task' && n.use.id === 'fruit') this.doUse(); else this.toast('GET A BIT CLOSER TO THE MACHINE'); }
  // sit at the security desk: the four feeds, until you close them (or a meeting's called, or you die)
  openCams() { if (this.camsGame) return; const game = this.camsGame = makeCamFeeds({ renderer: this.g.renderer, scene: this.g.scene });
    this.camWatchers.add(this.me); this.net.send({ t: 'imCams', on: true }); sfx('crt_on', null, 0.6);
    this.panel.show(game, { onClose: () => this.closeCams() }); }
  closeCams() { const g = this.camsGame; if (!g) return; this.camsGame = null; g.dispose(); this.camWatchers.delete(this.me); this.net.send({ t: 'imCams', on: false }); }
  doReport() { if (this.phase !== 'play') return; const n = this.near(); if (n.body) this.ask('imM', { body: n.body.id }); }
  doKill() { const n = this.near(); if (!this.amImp() || this.phase !== 'play') return; if (this.killCD > 0) { this.toast(`KILL READY IN ${Math.ceil(this.killCD)}s`); return; } if (!n.victim) { this.toast('NOBODY CLOSE ENOUGH'); return; } this.ask('imK', { v: n.victim.id }); }
  openSab() { if (!this.amImp() || this.phase !== 'play') return; if (this.sab) return this.toast('ALREADY SABOTAGED'); if (this.sabCD > 0) return this.toast(`SABOTAGE READY IN ${Math.ceil(this.sabCD)}s`);
    if (this.g.renderer.xr.isPresenting) { this.panel.show(this.sabScreen()); return; } this.sabEl.classList.add('on'); }
  sabScreen() { const ks = Object.keys(SAB), box = (i) => ({ x: 40 + i * 226, y: 150, w: 206, h: 220 });
    return { draw: (g) => { g.fillStyle = '#1d0a2a'; rr(g, 4, 4, 504, 504, 30); g.fill(); txt(g, 'SABOTAGE', 256, 60, 40, '#e040fb'); ks.forEach((k, i) => { const b = box(i); g.fillStyle = '#6a1b9a'; rr(g, b.x, b.y, b.w, b.h, 20); g.fill(); g.font = '80px serif'; g.textAlign = 'center'; g.fillText(SAB[k].icon, b.x + b.w / 2, b.y + 90); txt(g, SAB[k].name, b.x + b.w / 2, b.y + 170, 22); }); txt(g, 'B TO CLOSE', 256, 450, 20, '#ccc'); },
      down: (x, y) => { ks.forEach((k, i) => { const b = box(i); if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) { this.panel.close(true); this.ask('imS', { k }); } }); } }; }
  doVent() {
    if (!this.amImp()) return;
    if (this.vented) { const i = VENTS.indexOf(this.vented), nxt = VENTS[(i + 1) % VENTS.length]; this.teleport(nxt.at[0], nxt.at[1]); this.vented = nxt; sfx('vent', null, 0.6); return; }
    const n = this.near(); if (!n.vent) return; this.setVent(n.vent);
  }
  // down a trapdoor: nobody sees you; press again to pop out at the next one, USE (or walking off) to climb out
  setVent(v) { const was = this.vented; this.vented = v; if (!!was === !!v) return; if (v && this.replay) this.replay.event('vent', { who: this.me }); const me = this.mine(); if (me) me.vent = !!v; this.net.send({ t: 'imVent', in: !!v }); sfx('vent', null, 0.8);
    this.g.player.menuLock = !!v; if (v) this.teleport(v.at[0], v.at[1]); this.syncPuppets(); }
  doSpectate() { const live = [...this.players.values()].filter(p => p.alive && p.id !== this.me); if (!live.length) { this.spect = null; return; } const i = live.findIndex(p => p.id === this.spect); this.spect = i + 1 >= live.length ? null : live[i + 1].id; this.toast(this.spect ? `WATCHING ${this.nameOf(this.spect).toUpperCase()}` : 'FREE GHOST'); }
  toast(s) { this.g.words && this.g.words.show(s, this.g.player.head.clone().addScaledVector(this.g.player.fwd, 0.8).add({ x: 0, y: 0.1, z: 0 }), '#f0b440', 0.07, 1.4); }
  // move myself (keeps a VR player's place in their play space)
  // a place round the bell: the sixteen seats, then (twenty in a room, 2.31.293) the free floor nearby furthest from
  // everyone already placed (the same on every game: it's worked out from the pub's own floor plan)
  seat(i) { i = Math.max(0, i | 0); if (i < SEATS.length) return SEATS[i];
    const X = this.extraSeats || (this.extraSeats = []), nav = this.g.room && this.g.room.nav;
    while (X.length <= i - SEATS.length) { const all = [...SEATS, ...X]; let best = null, bd = 0;
      if (nav) for (let k = 0; k < nav.free.length; k++) { if (!nav.free[k]) continue; const c = nav.center(k); if (Math.hypot(c.x - CENTRE.x, c.y - CENTRE.z) > 3) continue;
        const d = Math.min(...all.map(q => Math.hypot(q[0] - c.x, q[1] - c.y))); if (d > bd) { bd = d; best = [Math.round(c.x * 100) / 100, Math.round(c.y * 100) / 100]; } }
      X.push(best || SEATS[X.length % SEATS.length]); }
    return X[i - SEATS.length]; }
  teleport(x, z, yaw) { const P = this.g.player, cam = P.camera.getWorldPosition(new THREE.Vector3()); P.rig.position.x += x - cam.x; P.rig.position.z += z - cam.z; P.head.x = x; P.head.z = z; if (yaw !== undefined && P.flatMode) { P.flatYaw = yaw - P.rig.rotation.y; } }
  respawnRing() { const list = this.roster(), i = Math.max(0, list.findIndex(p => p.id === this.me)), s = this.seat(i); this.teleport(s[0], s[1], Math.atan2(CENTRE.x - s[0], CENTRE.z - s[1]) + Math.PI); }

  // ------------------------------------------------------------------ the big moments
  showRole() {
    const me = this.mine(), imps = [...this.players.values()].filter(p => p.imp && p.realImp);
    const sp = this.splash, n = this.nImpsNow, small = !!(this.deal && this.deal.small);      // (a game of three: the imposter has to get both, 2.31.345)
    if (me && me.imp) { sp.style.color = '#b3121a'; sp.style.setProperty('--sp-ac', sp.style.color); sp.innerHTML = `<i class="mt-tape a" aria-hidden="true"><span>${'CRIME SCENE · DO NOT CROSS · '.repeat(12)}</span></i><div class="card"><div class="tab">CASE FILE · TOP SECRET</div><p class="k">SHHHHH! YOU ARE ${imps.length > 1 ? 'AN' : 'THE'}</p><h1>${svg('knife')}IMPOSTER</h1><p>${imps.length > 1 ? `One of ${imps.length}. ` : ''}Kill the faithful without getting caught. Look busy.${small ? ' Just three of you: get them both before their jobs are done.' : ''}</p><div class="imgs${imps.length > 2 ? ' many' : ''}">${imps.map(p => `<img src="./assets/portraits/${window.FACE_D || ''}${p.char || 'ronnie'}.webp${window.FACE_V || ''}" title="${hesc(p.name)}">`).join('')}</div>${imps.length > 1 ? `<p>Your fellow imposter${imps.length > 2 ? 's' : ''}: <b>` + imps.filter(p => p.id !== this.me).map(p => hesc(p.name)).join(', ') + '</b></p>' : ''}</div><i class="mt-tape b" aria-hidden="true"><span>${'POLICE LINE · DO NOT CROSS · '.repeat(12)}</span></i>`; sfx('sinister', null, 0.8); }
    else { sp.style.color = '#1e4ea8'; sp.style.setProperty('--sp-ac', sp.style.color); sp.innerHTML = `<i class="mt-tape a" aria-hidden="true"><span>${'CRIME SCENE · DO NOT CROSS · '.repeat(12)}</span></i><div class="card"><div class="tab">CASE FILE · WITNESS</div><p class="k">YOU ARE</p><h1>THE FAITHFUL</h1><p>There ${n > 1 ? 'are' : 'is'} <b>${n} IMPOSTER${n > 1 ? 'S' : ''}</b> among us</p><p>Do your jobs round the pub. Report bodies. Vote them out.</p>${small ? '<p>Just three of you: get every job done before they get you both.</p>' : ''}</div><i class="mt-tape b" aria-hidden="true"><span>${'POLICE LINE · DO NOT CROSS · '.repeat(12)}</span></i>`; sfx('crewmate', null, 0.8); }
    sp.classList.add('on'); clearTimeout(this.splashT); this.splashT = setTimeout(() => sp.classList.remove('on'), 4800);
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(me && me.imp ? 'SHHH! YOU ARE' : 'YOU ARE', me && me.imp ? 'THE IMPOSTER' : 'THE FAITHFUL');
  }
  iDied(by, how) {
    this.panel.close(true); this.setVent(null);
    const sp = this.splash, k = this.players.get(by);
    sp.style.color = '#ff5252'; sp.style.setProperty('--sp-ac', sp.style.color); sp.innerHTML = how === 'killed' ? `<p>\uE019 STABBED! \uE019</p><h1>YOU WERE KILLED</h1><div class="imgs"><img src="./assets/portraits/${window.FACE_D || ''}${k ? k.char || 'ronnie' : 'ronnie'}.webp${window.FACE_V || ''}"></div><p>by <b>${k ? k.name.toUpperCase() : 'SOMEONE'}</b></p><p style="color:#cfe0ff">You're a ghost \uE07F Finish your jobs, watch the others. Only ghosts can hear you now.</p>`
      : `<h1>THROWN OUT</h1><p style="color:#cfe0ff">You're a ghost \uE07F Only ghosts can hear you now.</p>`;
    sp.classList.add('on'); clearTimeout(this.splashT); this.splashT = setTimeout(() => sp.classList.remove('on'), 5500);
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(how === 'killed' ? 'KILLED BY' : 'THROWN OUT', how === 'killed' ? (k ? k.name.toUpperCase() : '?') : 'YOU\'RE A GHOST');
    sfx('ghost', null, 0.8); this.setFog(); this.syncPuppets();
  }
  startMeeting(m) {
    this.bellT = 0.001;
    this.phase = 'meeting'; document.body.classList.add('imp-meeting'); this.panel.close(true); this.setVent(null); this.sabEl.classList.remove('on'); this.toggleMap(false); this.spect = null;
    if (this.sab) { this.sab = null; this.sabAlert(false); }
    const body = m.body ? this.bodies.find(b => b.id === m.body) : null; if (body) body.found = true;
    this.meeting = { by: m.by, body: m.body, end: now() + m.dur, open: now() + (Number(m.talk) || 0), voted: new Set(), myVote: null, pick: null, res: null, seats: m.seats || null };
    if (m.by === this.me && !m.body) this.emergLeft = m.emerg ?? 0;
    // everyone round the bell
    const s = this.seat((m.seats && m.seats[this.me]) ?? 0); this.teleport(s[0], s[1], Math.atan2(CENTRE.x - s[0], CENTRE.z - s[1]) + Math.PI);
    for (let i = 0; i < 3; i++) setTimeout(() => sfx('emergency', null, 1), i * 260); sfx('alarm', null, 0.6);
    const sp = this.splash; sp.style.color = m.body ? '#ffab40' : '#f0b440'; sp.style.setProperty('--sp-ac', sp.style.color);
    sp.style.color = m.body ? '#b3121a' : '#8a5a00'; sp.style.setProperty('--sp-ac', sp.style.color);
    sp.innerHTML = m.body ? `<i class="mt-tape a" aria-hidden="true"><span>${'CRIME SCENE · DO NOT CROSS · '.repeat(12)}</span></i><div class="card"><div class="tab">CASE FILE · NEW EVIDENCE</div><h1>${svg('horn')}BODY REPORTED</h1><p><b>${this.nameOf(m.by).toUpperCase()}</b> found <b>${this.nameOf(m.body).toUpperCase()}</b></p></div><i class="mt-tape b" aria-hidden="true"><span>${'POLICE LINE · DO NOT CROSS · '.repeat(12)}</span></i>` : `<div class="card"><div class="tab">THE OYSTERFLEET · THE BELL</div><h1>${svg('bell')}LAST ORDERS!</h1><p><b>${this.nameOf(m.by).toUpperCase()}</b> called an EMERGENCY MEETING</p></div>`;
    sp.classList.add('on'); clearTimeout(this.splashT); this.splashT = setTimeout(() => { sp.classList.remove('on'); if (this.phase === 'meeting') this.panel.show(this.voteScreen(), { canClose: false }); }, 2600);
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(m.body ? 'BODY REPORTED' : 'LAST ORDERS!', 'MEETING');
  }
  // the voting screen: everyone's face; tap one, then VOTE (or SKIP); dead people crossed out; for who's voted
  voteScreen() {
    const M = this.meeting, list = this.roster().map(r => this.players.get(r.id)).filter(Boolean), me = this.mine();
    const many = list.length > 8;      // (9 to 20 players: four columns of small cards, five rows, so all of them fit on the wall)
    const card = (i) => many ? { x: 12 + (i % 4) * 124, y: 90 + Math.floor(i / 4) * 70, w: 118, h: 66, c: true } : { x: 22 + (i % 2) * 238, y: 92 + Math.floor(i / 2) * 64, w: 228, h: 56 };
    const skipB = { x: 22, y: 452, w: 150, h: 46 }, okB = { x: 330, y: 452, w: 160, h: 46 };
    return {
      draw: (g) => {
        const tally = new Map(); if (M.res) for (const [, v] of M.res.votes) tally.set(v, (tally.get(v) || 0) + 1);
        lineUp(g, { res: M.res, left: Math.max(0, Math.ceil(M.end - now())), talk: M.res ? 0 : Math.max(0, Math.ceil((M.open || 0) - now())), sub: M.body ? `${this.nameOf(M.by).toUpperCase()} FOUND ${this.nameOf(M.body).toUpperCase()}'S BODY` : `${this.nameOf(M.by).toUpperCase()} RANG THE LAST ORDERS BELL`,
          list: list.map(p => ({ id: p.id, name: p.name.toUpperCase(), img: portrait(p.char), alive: p.alive, me: p.id === this.me, sel: M.pick === p.id, mine: M.myVote === p.id, voted: M.voted.has(p.id), votes: tally.get(p.id) || 0, sig: barsOf(this.net, p.id === this.me ? 'me' : p.id), team: this.amImp() && p.realImp && p.imp })),
          skipped: tally.get('skip') || 0, ghost: !me || !me.alive, myVote: M.myVote, myName: M.myVote && M.myVote !== 'skip' ? this.nameOf(M.myVote).toUpperCase() : '', pick: M.pick, pickName: M.pick ? this.nameOf(M.pick).toUpperCase() : '', skipB, okB, card }, now());
      },
      down: (x, y) => {
        if (M.res || !me || !me.alive || M.myVote) return; const In = (b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
        list.forEach((p, i) => { const b = card(i); if (In(b) && p.alive) { M.pick = M.pick === p.id ? null : p.id; sfx('tap', null, 0.4); } });
        if ((M.open || 0) > now()) return;      // (the vote's not open yet: talk first)
        if (In(skipB)) { M.myVote = 'skip'; this.ask('imV', { v: 'skip' }); sfx('vote', null, 0.6); }
        if (In(okB) && M.pick) { M.myVote = M.pick; this.ask('imV', { v: M.pick }); sfx('vote', null, 0.6); }
      },
    };
  }
  showResult(m) {
    const M = this.meeting; if (!M) return; M.res = m; this.phase = 'eject';
    // RIVALRIES: thrown out: who voted for you; or you were one of those who put them out
    if (m.ej && !M.counted && Array.isArray(m.votes)) { M.counted = true; const V = m.votes.filter(Array.isArray);
      if (m.ej === this.me) { for (const [from, t] of V) if (t === this.me && from !== this.me) rival(this.net, from, 'imvd'); }
      else if (V.some(([from, t]) => from === this.me && t === m.ej)) rival(this.net, m.ej, 'imv'); }
    if (!this.panel.open) this.panel.show(this.voteScreen(), { canClose: false });
    // thrown out of the pub: a film everyone watches together (impeject.js), its cast made now while the votes show
    if (this.film) this.film.stop(); let film = null; try { film = this.film = new EjectFilm(this, m, { reveal: IMP.EJECTS }); } catch (e) { console.warn('eject film', e); }
    setTimeout(() => { if (this.phase !== 'eject' || this.film !== film || !film) return; try { film.start(); } catch (e) { console.warn('eject film', e); film.stop(); } }, 2600);
    if (m.ej) { const p = this.players.get(m.ej); if (p) { p.alive = false; if (m.wasImp !== undefined) p.realImp = !!m.wasImp; if (m.ej === this.me) { if (film) film.onEnd = () => this.iDied(null, 'ejected'); else setTimeout(() => this.iDied(null, 'ejected'), (2.6 + FILM_T) * 1000); } } }      // (you're a ghost once you've seen yourself thrown out)
  }
  endMeeting() {
    if (this.film) this.film.stop();
    this.panel.close(true); this.meeting = null; this.phase = 'play'; document.body.classList.remove('imp-meeting');
    for (const b of this.bodies) { b.cleared = true; this.dropBody(b); } this.syncPuppets();
    this.killCD = IMP.KILL_CD; this.emergCD = IMP.EMERG_CD; this.sabCD = Math.max(this.sabCD, 10);
    this.toast('BACK TO WORK');
  }
  sabAlert(on) {
    const el = this.alertEl; if (!on) { el.classList.remove('on'); this.setFog(); this.toast('FIXED \uE04A'); return; }
    sfx('lightsout', null, 1); this.setFog();
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(SAB[this.sab.k].icon + ' SABOTAGE', SAB[this.sab.k].name);
  }
  setFog() { const me = this.mine(), f = this.g.scene.fog || (this.g.scene.fog = new THREE.Fog(0x05060a, 5, 13)); if (!me || !me.alive || this.phase === 'over' || this.phase === 'waiting') { f.near = 1e4; f.far = 2e4; this.dim(false); return; } const dark = this.sab && this.sab.k === 'lights' && !me.imp; f.near = dark ? 0.6 : me.imp ? 7 : 5; f.far = dark ? 2.8 : me.imp ? 18 : 13; this.dim(dark); }
  // lights out: every light in the pub drops right down (and the glowing signs with it), the fog closes in black; back
  // up when someone fixes the fuse box. (Not for the imposters: they can see in the dark)
  dim(on) {
    if (!!on === !!this.dimmed) return; this.dimmed = !!on; const sc = this.g.scene; sc.userData.wxDim = !!on;      // (the weather's own lights (the sun) dim themselves: weather.js)
    if (on) { this.lightsWas = []; sc.traverse(o => { if (o.isLight && !o.userData.wx) { this.lightsWas.push([o, o.intensity]); o.intensity *= o.isAmbientLight || o.isHemisphereLight ? 0.12 : 0.08; } });
      this.bgWas = sc.background; if (sc.background && sc.background.isColor) sc.background = new THREE.Color(0x020306); f2(this.g.renderer, 0.45); }
    else { for (const [o, v] of this.lightsWas || []) o.intensity = v; this.lightsWas = null; if (this.bgWas !== undefined) { sc.background = this.bgWas; this.bgWas = undefined; } f2(this.g.renderer, 1); }
    function f2(r, k) { if (r.__expo0 === undefined) r.__expo0 = r.toneMappingExposure; r.toneMappingExposure = r.__expo0 * k; }
  }
  win(m) {
    if (this.film) this.film.stop();
    this.phase = 'over'; this.panel.close(true); this.setVent(null); this.sabEl.classList.remove('on'); this.alertEl.classList.remove('on'); this.phase = 'over'; this.setFog();
    // first the game's best moment, played back (impreplay.js); then the result
    if (!this.replayDone && this.replay) { this.replayDone = true; if (this.replay.play(() => this.win(m))) return; }
    const imps = (this.impList || []).map(id => this.players.get(id)).filter(Boolean), me = this.mine(), mine = me && (m.side === 'imposter' ? this.impList.includes(this.me) : !this.impList.includes(this.me));
    if (me && this.rivDone !== this.dealKey) { this.rivDone = this.dealKey; for (const p of this.players.values()) if (p.id !== this.me && p.killedBy === this.me) rival(this.net, p.id, 'imk'); if (me.killedBy) rival(this.net, me.killedBy, 'imd'); }
    if (me) { count('jobs', me.done ? me.done.size : 0); if (mine) count(m.side === 'imposter' ? 'impi' : 'impw'); flush(true); sync(); }      // (the trophies)
    sfx(mine ? 'victory' : 'sadviolin', null, 1);
    const playB = { x: 40, y: 430, w: 200, h: 56 }, lobbyB = { x: 272, y: 430, w: 200, h: 56 };
    // the case file: every suspect's role, what happened to them, what they did (kills, jobs, the votes that threw them out), the MVP
    const all = [...this.players.values()], votes = new Map(); for (const [, v] of (this.voteLog && this.voteLog.game === this.dealKey ? this.voteLog.list : [])) votes.set(v, (votes.get(v) || 0) + 1);
    const rows = all.map(p => ({ id: p.id, name: p.name.toUpperCase(), img: portrait(p.char), col: pcolOf(this.net, p.id === this.me ? 'me' : p.id), imp: (this.impList || []).includes(p.id), alive: p.alive && !p.left, left: p.left, killedBy: p.killedBy ? this.nameOf(p.killedBy).toUpperCase() : '',
      kills: all.filter(q => q.killedBy === p.id).length, jobs: p.done ? p.done.size : 0, votes: votes.get(p.id) || 0, me: p.id === this.me })).sort((a, b) => (b.imp - a.imp) || (b.alive - a.alive));
    const win = rows.filter(r => r.imp === (m.side === 'imposter')), best = win.sort((a, b) => (m.side === 'imposter' ? b.kills - a.kills : b.jobs - a.jobs) || (b.alive - a.alive))[0];
    const mvp = best ? { name: best.name, img: best.img, what: m.side === 'imposter' ? `${best.kills} KILL${best.kills === 1 ? '' : 'S'}` : `${best.jobs} JOB${best.jobs === 1 ? '' : 'S'}` } : null;
    const card = { mine, side: m.side, why: m.why, imps: imps.map(p => ({ name: p.name.toUpperCase(), img: portrait(p.char) })), rows, jobs: this.bar, mvp, rival: endLine(), host: this.host, playB, lobbyB }, t0 = now();
    this.panel.show({ draw: (g) => { card.host = this.host; caseFile(g, card, now() - t0);
    }, down: (x, y) => { const In = (b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; if (this.host && In(playB)) { this.panel.close(true); this.g.restart(); } else if (In(lobbyB)) this.g.leave(); } }, { canClose: false });
  }
  // ------------------------------------------------------------------ the map (phone / computer)
  toggleMap(on) { const want = on === undefined ? !this.mapEl.classList.contains('on') : on; this.mapEl.classList.toggle('on', want); if (want) this.drawMap(); }
  // a cartoon plan of the Oysterfleet: every room coloured and named, the bar, the bell in the middle, your jobs (yellow,
  // ticked when done), the fixes when something's sabotaged, trapdoors (imposters only) and you. Redrawn as you move.
  drawMap() {
    // the whole Oysterfleet: the pub, the restaurant off to the left, the conservatory and the beer garden out the back.
    // On a landscape screen it's turned on its side (so it fills the screen), on a portrait one it's upright
    const land = false, c = this.mapCv,      // (always upright: north at the top, the long way down the screen, on phones held either way)
      Bx = [-29.6, 16.8], Bz = [-24.4, 42.6], TOP = 44, PAD = 14;
    const W = land ? 1100 : 720, H = land ? 760 : 1040, S = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); if (c.width !== W * S || c.height !== H * S) { c.width = W * S; c.height = H * S; c.style.aspectRatio = W + ' / ' + H; }
    const x = c.getContext('2d'); x.setTransform(S, 0, 0, S, 0, 0); const sc = land ? Math.min((W - PAD * 2) / (Bz[1] - Bz[0]), (H - TOP - PAD) / (Bx[1] - Bx[0])) : Math.min((W - PAD * 2) / (Bx[1] - Bx[0]), (H - TOP - PAD) / (Bz[1] - Bz[0]));
    const ox = land ? (W - (Bz[1] - Bz[0]) * sc) / 2 : (W - (Bx[1] - Bx[0]) * sc) / 2;
    // world (X, Z) -> map: upright = north up; on its side = the garden off to the right, the restaurant at the bottom
    const P = (X, Z) => land ? [ox + (Z - Bz[0]) * sc, TOP + (Bx[1] - X) * sc] : [ox + (X - Bx[0]) * sc, TOP + (Z - Bz[0]) * sc];
    x.fillStyle = '#2f6b33'; x.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { x.fillStyle = i % 2 ? '#357a3a' : '#2a5f2e'; x.fillRect((i * 97) % W, (i * 53) % H, 6, 6); }
    // floors: tiles in the kitchens and loos, boards in the bar, carpet in the restaurant and booths (drawn faintly over the room's colour)
    const FLOOR = { "MEN'S": 'tile', "WOMEN'S": 'tile', DISABLED: 'tile', KITCHEN: 'tile', 'R. KITCHEN': 'tile', RESTAURANT: 'carpet', 'RAISED BOOTHS': 'carpet', 'STAFF ROOM': 'boards', 'KEG ROOM': 'grate', RECEPTION: 'boards', CONSERVATORY: 'tile', GAMBLING: 'carpet', DECK: 'deck', 'GARDEN BAR': 'boards' };
    const pats = this.mapPats || (this.mapPats = {}), pat = (kind) => { if (pats[kind]) return pats[kind]; const t = document.createElement('canvas'); t.width = t.height = 16; const g = t.getContext('2d');
      if (kind === 'tile') { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 16, 16); }
      else if (kind === 'boards') { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 8, 16, 1); g.fillRect(6, 0, 1, 8); g.fillRect(13, 8, 1, 8); }
      else if (kind === 'deck') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 1, 16); g.fillRect(8, 0, 1, 16); }
      else if (kind === 'carpet') { g.fillStyle = 'rgba(255,220,150,0.16)'; for (const [a, b] of [[3, 3], [11, 11], [11, 3], [3, 11]]) { g.beginPath(); g.arc(a, b, 1.6, 0, 7); g.fill(); } }
      else if (kind === 'grate') { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 16); g.moveTo(16, 0); g.lineTo(0, 16); g.stroke(); }
      return (pats[kind] = x.createPattern(t, 'repeat')); };
    const ICON = { RESTAURANT: '\uE001', 'R. KITCHEN': '\uE042', KITCHEN: '\uE042', "MEN'S": '', "WOMEN'S": '', DISABLED: '', RECEPTION: '\uE01B', 'STAFF ROOM': '\uE040', 'KEG ROOM': '\uE049', 'RAISED BOOTHS': '\uE082', CONSERVATORY: '\uE089', GAMBLING: '\uE095', DECK: '\uE08A', 'GARDEN BAR': '\uE013' };
    const poly = (pts, col, name, sz = 15, edge = '#2b1a10') => { x.fillStyle = col; x.strokeStyle = edge; x.lineWidth = 4; x.beginPath(); pts.forEach(([X, Z], i) => { const [u, v] = P(X, Z); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); x.fill();
      if (FLOOR[name]) { x.save(); x.clip(); x.fillStyle = pat(FLOOR[name]); x.fillRect(0, 0, W, H); x.restore(); x.beginPath(); pts.forEach(([X, Z], i) => { const [u, v] = P(X, Z); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); }
      x.save(); x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 6; x.stroke(); x.restore();
      if (name) { let cx = 0, cz = 0, u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [X, Z] of pts) { cx += X; cz += Z; const [u, v] = P(X, Z); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
        const [u, v] = P(cx / pts.length, cz / pts.length); labels.push([(ICON[name] && (u1 - u0) > 60 ? ICON[name] + ' ' : '') + name, u, v, sz, u1 - u0, v1 - v0]); } };
    // every room's name, written last (so the next room along never paints over it) and always whole: it gets smaller
    // to fit inside its room, and goes onto two lines if it's still too wide
    const nameBoxes = [];      // (where the room names went: the job tags keep off them)
    const labels = [], fitLabel = (name, u, v, sz, bw, bh) => { const maxW = Math.max(30, bw - 10), maxH = Math.max(14, bh - 6), words = name.split(' ');
      for (let f = sz; f >= 8; f--) { x.font = `900 ${f}px ${FONT}`;
        if (x.measureText(name).width <= maxW && f <= maxH) return draw([name], u, v, f);
        if (words.length > 1 && f * 2.1 <= maxH) { let best = null; for (let i = 1; i < words.length; i++) { const L = [words.slice(0, i).join(' '), words.slice(i).join(' ')], w = Math.max(...L.map(l => x.measureText(l).width)); if (!best || w < best[1]) best = [L, w]; }
          if (best[1] <= maxW) return draw(best[0], u, v, f); } }
      x.font = `900 8px ${FONT}`; draw(words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name], u, v, 8); },
      draw = (lines, u, v, f) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = Math.max(3, f / 4); x.strokeStyle = 'rgba(0,0,0,0.8)'; x.fillStyle = '#fff';
        lines.forEach((l, i) => { const y = v + (i - (lines.length - 1) / 2) * f * 1.08; x.strokeText(l, u, y); x.fillText(l, u, y); const w = x.measureText(l).width; nameBoxes.push([u - w / 2, y - f / 2, u + w / 2, y + f / 2]); }); };
    const room = (x0, x1, z0, z1, col, name, sz) => poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], col, name, sz);
    // the beer garden: paving, the stream with its bridge, the deck, the octagonal bar in the middle
    room(-10, 10.68, 16.08, 42.4, '#8e8a84', ''); room(-10, 10.68, 16.08, 20.3, '#4a3a30', 'DECK', 13); room(-10, 10.68, 20.5, 23.0, '#7fc4e8', ''); room(-6.2, -5.0, 20.3, 23.2, '#6a4a30', ''); room(5.6, 6.8, 20.3, 23.2, '#6a4a30', '');
    { const cx = 1.87, cz = 32.3, r = 3.0, pts = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } poly(pts, '#3a2a22', 'GARDEN BAR', 13); }
    { const [u, v] = P(0, 39.5); txt(x, '\uE08A BEER GARDEN', u, v, 17, '#fff'); nameBoxes.push([u - 75, v - 10, u + 75, v + 10]); }
    // the car park out the front: the tarmac, the bays, Lewis's car
    poly(CARPARK, '#3d3f43', '', 12, '#1a1a1a'); { const [u, v] = P(11.5, -17.5); txt(x, '\uE08D CAR PARK', u, v, 15, '#fff'); nameBoxes.push([u - 60, v - 9, u + 60, v + 9]); }
    for (const zz of [-21.9, -19.4, -16.9, -14.4, -11.9, -9.4, -6.9]) { const [a1, b1] = P(12.0, zz), [a2, b2] = P(16.4, zz); x.strokeStyle = '#ddd'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a1, b1); x.lineTo(a2, b2); x.stroke(); }
    { const pts = [[7.3, -10.0], [9.4, -10.0], [9.4, -11.8], [7.3, -11.8]]; poly(pts, '#c8102e', '', 10, '#111'); }
    // the restaurant
    poly(REST.main, '#5a2a1e', 'RESTAURANT', 17); poly(REST.kitchen, '#e0e0e0', 'R. KITCHEN', 11); poly(REST.hall, '#b49a7a', '', 10);
    // the pub
    room(-9.72, 6.12, -8.88, 7.92, '#7a3b3b', '');
    room(-9.72, -3.48, -8.88, -0.24, '#8d5a3a', 'RAISED BOOTHS', 13);
    room(-10.2, -4.44, -16.08, -12.24, '#9fb7c9', "MEN'S", 13); room(-9.24, -5.88, -12.24, -8.88, '#b4c6d6', 'DISABLED', 10); room(-5.88, -4.44, -12.24, -8.88, '#c9b8a0', '', 10);
    room(-4.44, 0.36, -15.12, -8.88, '#d9b8cc', "WOMEN'S", 13); room(0.36, 5.64, -14.16, -8.88, '#c8c0a8', 'RECEPTION', 13);
    room(6.12, 10.68, -6.84, 0, '#a8b0bd', 'STAFF ROOM', 12); room(7.08, 10.68, 0, 7.92, '#8a9aa8', 'KEG ROOM', 12); room(5.64, 7.08, -1.2, 7.92, '#9a8a7a', '', 10);
    room(-14.4, -9.72, -8.88, 2.04, '#e0e0e0', 'KITCHEN', 13); room(-14.4, -9.72, 2.04, 5.16, '#c9b8a0', '', 10); room(-9.72, 4.68, 7.92, 16.08, '#e8dcc0', 'CONSERVATORY', 14); room(4.68, 9.0, 7.92, 15.48, '#2c3e8f', 'GAMBLING', 12);
    // the bar
    poly([[2.2, -8.6], [3.0, -8.6], [3.0, -0.6], [4.6, -0.6], [4.6, 6.2], [3.8, 6.2], [3.8, 0.2], [2.2, 0.2]], '#c98a48', '', 12, '#5a2e14'); { const [u, v] = P(3.6, 2.6); txt(x, 'THE BAR', u, v, 12, '#fff'); nameBoxes.push([u - 30, v - 8, u + 30, v + 8]); }
    // every table, counter, booth and fixture, from the level's own solid boxes (low and inside the map: not walls or the roof)
    { const cols = (this.g.room && this.g.room.colliders) || []; x.fillStyle = 'rgba(30,16,8,0.32)'; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1;
      for (const c of cols) { if (c.max.y > 1.6 || c.min.y > 1.2) continue; const w = c.max.x - c.min.x, d = c.max.z - c.min.z; if (w > 6 || d > 6 || w * d < 0.04) continue;
        if (c.max.x < Bx[0] || c.min.x > Bx[1] || c.max.z < Bz[0] || c.min.z > Bz[1]) continue;
        const [u0, v0] = P(c.min.x, c.min.z), [u1, v1] = P(c.max.x, c.max.z); const ux = Math.min(u0, u1), vy = Math.min(v0, v1), uw = Math.abs(u1 - u0), vh = Math.abs(v1 - v0), tall = c.max.y > 0.95;
        x.fillStyle = 'rgba(0,0,0,0.22)'; rr(x, ux + 1.5, vy + 2, uw, vh, Math.min(4, uw / 3, vh / 3)); x.fill();      // (a little shadow)
        x.fillStyle = tall ? 'rgba(70,60,55,0.75)' : 'rgba(120,72,36,0.7)'; rr(x, ux, vy, uw, vh, Math.min(4, uw / 3, vh / 3)); x.fill(); if (uw > 6 && vh > 6) { x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 1; x.stroke(); } } }
    for (const L of labels) fitLabel(...L);
    { const [u, v] = P(0, 39.5); txt(x, '\uE08A BEER GARDEN', u, v, 17, '#fff'); } { const [u, v] = P(11.5, -17.5); txt(x, '\uE08D CAR PARK', u, v, 15, '#fff'); } { const [u, v] = P(3.6, 2.6); txt(x, 'THE BAR', u, v, 12, '#fff'); }      // (again, on top of the furniture)
    const dot = (X, Z, r, col, edge, label, lsz = 13, lcol = '#111') => { const [u, v] = P(X, Z); x.fillStyle = col; x.strokeStyle = edge || '#111'; x.lineWidth = 3; x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); if (edge) x.stroke(); if (label) txt(x, label, u, v + 1, lsz, lcol); };
    // the bell, the jobs, the fixes, the trapdoors, you
    dot(CENTRE.x, CENTRE.z, 12, '#d81b2a', '#fff', '\uE01B', 13);
    const me = this.mine();
    if (me) { const h0 = this.g.player.head; let near = null, nd = 1e9;
      for (const id of me.tasks) { const t = TASK[id]; if (me.done.has(id)) continue; const dd = Math.hypot(t.at[0] - h0.x, t.at[1] - h0.z); if (dd < nd) { nd = dd; near = t; } }
      // the way to your nearest job: a dashed line, and a ring pulsing round it
      if (near) { const [a1, b1] = P(h0.x, h0.z), [a2, b2] = P(near.at[0], near.at[1]); x.save(); x.setLineDash([10, 8]); x.lineDashOffset = -performance.now() / 40; x.strokeStyle = 'rgba(240,180,64,0.85)'; x.lineWidth = 4; x.beginPath(); x.moveTo(a1, b1); x.lineTo(a2, b2); x.stroke(); x.restore();
        const k = (performance.now() / 900) % 1; x.strokeStyle = `rgba(240,180,64,${1 - k})`; x.lineWidth = 4; x.beginPath(); x.arc(a2, b2, 12 + k * 22, 0, 7); x.stroke(); }
      me.tasks.forEach((id, i) => { const t = TASK[id], d = me.done.has(id); dot(t.at[0], t.at[1], 11, d ? '#a8d08d' : '#f0b440', '#111', d ? '\uE04A' : String(i + 1)); });
      // each job's name on a little dark tag next to its dot: below it, or above, right or left if that spot's taken
      // (by another job's dot or tag), so two jobs close together never write over each other
      const taken = me.tasks.map(id => { const [u, v] = P(TASK[id].at[0], TASK[id].at[1]); return [u - 13, v - 13, u + 13, v + 13]; }).concat(nameBoxes), hit = (b) => taken.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) || b[0] < 2 || b[2] > W - 2 || b[1] < TOP || b[3] > H - 2;
      me.tasks.forEach((id, i) => { const t = TASK[id]; if (me.done.has(id)) return; const [u, v] = P(t.at[0], t.at[1]), nm = (t.name || id).toUpperCase();
        x.font = `900 11px ${FONT}`; const tw = Math.min(150, x.measureText(nm).width) + 10, th = 17;
        const spots = [[u - tw / 2, v + 14], [u - tw / 2, v - 14 - th], [u + 15, v - th / 2], [u - 15 - tw, v - th / 2], [u - tw / 2, v + 14 + th + 2], [u - tw / 2, v - 16 - th * 2]];
        let at = spots.find(([a, b]) => !hit([a, b, a + tw, b + th])) || spots[0]; taken.push([at[0], at[1], at[0] + tw, at[1] + th]);
        x.fillStyle = 'rgba(0,0,0,0.78)'; rr(x, at[0], at[1], tw, th, 6); x.fill(); x.strokeStyle = '#f0b440'; x.lineWidth = 1.5; x.stroke();
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f0b440'; x.fillText(nm, at[0] + tw / 2, at[1] + th / 2 + 1, 150); }); }
    if (this.sab) for (const pnt of this.sab.k === 'lights' ? [FUSE] : VALVES) dot(pnt.at[0], pnt.at[1], 13, '#ff3b3b', '#fff', '\uE05A', 14, '#fff');
    for (const c of CAMS) { const [u, w] = P(c.at[0], c.at[2]), [lu, lw] = P(c.look[0], c.look[2]), a0 = Math.atan2(lw - w, lu - u), L = Math.min(70, Math.hypot(lu - u, lw - w));
      x.fillStyle = this.camWatchers && this.camWatchers.size ? 'rgba(255,60,60,0.28)' : 'rgba(255,255,255,0.16)'; x.beginPath(); x.moveTo(u, w); x.arc(u, w, L, a0 - 0.5, a0 + 0.5); x.closePath(); x.fill(); x.fillStyle = '#222'; x.fillRect(u - 5, w - 4, 10, 8); }
    { const [u, w] = P(SECURITY.at[0], SECURITY.at[1]); x.font = '18px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('\uE070', u, w); }
    if (this.amImp()) for (const v of VENTS) { const [u, w] = P(v.at[0], v.at[1]); x.fillStyle = '#4e342e'; x.strokeStyle = '#ff3b3b'; x.lineWidth = 3; x.fillRect(u - 8, w - 8, 16, 16); x.strokeRect(u - 8, w - 8, 16, 16); }
    const Pl = this.g.player, h = Pl.head, [hu, hv] = P(h.x, h.z), [fu, fv] = P(h.x + Pl.fwd.x, h.z + Pl.fwd.z), a = Math.atan2(fu - hu, -(fv - hv));
    x.save(); x.translate(hu, hv); x.rotate(a); x.fillStyle = '#4fc3ff'; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -15); x.lineTo(11, 11); x.lineTo(0, 5); x.lineTo(-11, 11); x.closePath(); x.fill(); x.stroke(); x.restore();
    x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(0, 0, W, TOP - 4); x.font = `900 22px ${FONT}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#f0b440'; x.fillText('\uE092 THE OYSTERFLEET', 14, TOP / 2 - 1); const titleW = x.measureText('\uE092 THE OYSTERFLEET').width;      // (left: the CLOSE button sits over the right of the header)
    // how it's going: your jobs and the team's bar, top right; what the marks mean, bottom left
    if (me) { const mine = me.tasks.length ? `${me.tasks.filter(id => me.done.has(id)).length}/${me.tasks.length} JOBS` : ''; const team = this.bar && this.bar.total ? ` · TEAM ${Math.round(100 * this.bar.done / this.bar.total)}%` : '';
      x.font = `900 15px ${FONT}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#a8d08d'; x.fillText(this.amImp() ? '\uE019 FAKE YOUR JOBS' : mine + team, 14 + titleW + 16, TOP / 2 - 1); }
    { const items = [['#f0b440', '1', 'YOUR JOB'], ['#a8d08d', '\uE04A', 'DONE'], ['#d81b2a', '\uE01B', 'MEETING BELL'], ['#ff3b3b', '\uE05A', 'SABOTAGE: FIX'], ['#222', '\uE070', 'CAMERAS']].concat(this.amImp() ? [['#4e342e', '', 'TRAPDOOR (VENT)']] : []);
      const LH = 22, bx = 10, by = H - 10 - items.length * LH - 12; x.fillStyle = 'rgba(0,0,0,0.6)'; rr(x, bx, by, 190, items.length * LH + 12, 10); x.fill();
      items.forEach(([col, ic, t], i) => { const yy = by + 6 + i * LH + LH / 2; x.fillStyle = col; x.beginPath(); x.arc(bx + 16, yy, 8, 0, 7); x.fill(); x.font = '11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; if (ic) x.fillText(ic, bx + 16, yy + 1);
        x.font = `800 12px ${FONT}`; x.textAlign = 'left'; x.fillText(t, bx + 32, yy); }); }
  }

  // ------------------------------------------------------------------ every frame
  clearFood() { const it = this.g.items; if (!it) return; it.minFood = 0; it.respawnQueue.length = 0; for (const f of it.items.slice()) if (!f.def.prop) it.remove(f); }
  // which part of the pub a spot's in (the nearest job's room)
  roomNear(p) { let best = null, bd = 1e9; for (const t of TASKS) { const d = Math.hypot(t.at[0] - p[0], t.at[1] - p[1]); if (d < bd) { bd = d; best = t.room; } } return bd < 9 ? best : null; }
  askBack() { const n = this.net.drops || 0; if (this.netDrops == null) this.netDrops = n;
    else if (n !== this.netDrops && this.net.status === 'on') { this.netDrops = n; if (!this.host && this.phase !== 'waiting' && this.phase !== 'over') this.net.send({ t: 'imHello', to: this.net.hostId || undefined }); } }      // (main.js calls it the moment we're back in, too: waiting for the next frame, a phone that's slow to draw one stayed on its old round)
  update(dt) {
    const g = this.g, P = g.player, xr = g.renderer.xr.isPresenting;
    if (this.replay) { if (this.phase === 'play') this.replay.record(dt); this.replay.update(dt); }
    if (this.film) try { this.film.update(dt); } catch (e) { console.warn('eject film', e); this.film && this.film.stop(); }      // (a broken film never holds up the game)
    if (this.needSpawn > 0 && --this.needSpawn === 0) this.respawnRing();          // (a frame in: everyone starts round the bell)
    for (const np of this.net.players.values()) if (np.avatar && np.avatar.emote && !np.avatar.emote.never) np.avatar.emote.never = np.avatar.impNever = true;      // (nobody else's emote props made ahead in here (emotes.js warmEmotes): with 13 in the pub that was over 100MB, on phones already near their limit. An emote still plays: its props are made when it starts)
    if (this.host) this.hostUpdate(dt);
    // (back after the line dropped mid-game: ask the host how things stand (sync above). Counted while hosting too: a host
    // whose line drops is back as a player (hosting moved on), and has to ask the same)
    this.askBack();
    if ((this.foodT = (this.foodT || 0) - dt) <= 0) { this.foodT = 1; this.clearFood(); }
    this.panel.update(dt);
    if (this.camsGame && (this.panel.cur !== this.camsGame || !(this.mine() && this.mine().alive))) { if (this.panel.cur === this.camsGame) this.panel.close(true); this.closeCams(); }
    if (this.camLeds) { const on = this.camWatchers.size > 0 && Math.floor(performance.now() / 450) % 2 === 0; for (const l of this.camLeds) l.material.color.setHex(on ? 0xff2020 : 0x330000); }
    { const mt = this.phase === 'meeting'; if (document.body.classList.contains('imp-meeting') !== mt) document.body.classList.toggle('imp-meeting', mt); }      // (the meeting: PAUSE, CHAT and VOICE over the vote screen, however the meeting started or ended)
    if (this.phase === 'intro') this.introTick(dt);
    if (this.introOver) { this.introOver = false; this.setFog(); this.warmGhosts(); this.camWarm = warmCamFeeds({ renderer: this.g.renderer, scene: this.g.scene }); }
    this.updateGhosts(dt);
    const me = this.mine(), alive = !!(me && me.alive);
    if (this.phase === 'play') { if (this.killCD > 0) this.killCD -= dt; if (this.sabCD > 0 && !this.sab) this.sabCD -= dt; if (this.emergCD > 0) this.emergCD -= dt; }
    // meeting: nobody moves (you're round the bell)
    if (this.phase === 'meeting' || this.phase === 'eject') { P.flatMove = { x: 0, z: 0 }; }
    if (this.vented) { P.flatMove = { x: 0, z: 0 }; const v = this.vented; if (this.hd(P.head, V(...v.at)) > 0.4) this.teleport(v.at[0], v.at[1]); }
    // ghost watching someone: stand just behind them
    // WATCH: locked on them, and your look turns the camera round them (they're the pivot): drag / the right stick / the
    // mouse to go round, up over them or down low. It starts behind them, looking the way they look
    if (this.spect && (!me || !me.alive)) { const q = this.posOf(this.spect), pl = this.net.players.get(this.spect);
      if (q && this.alive(this.spect) && P.flatMode) {
        if (this.spectWas !== this.spect) { this.spectWas = this.spect; const qq = pl && pl.pose && pl.pose.q ? new THREE.Quaternion(...pl.pose.q) : null, f = qq ? new THREE.Vector3(0, 0, -1).applyQuaternion(qq).setY(0).normalize() : new THREE.Vector3(0, 0, -1); P.flatYaw = Math.atan2(-f.x, -f.z) - P.rig.rotation.y; P.flatPitch = -0.3; }
        P.flatPitch = THREE.MathUtils.clamp(P.flatPitch, -1.25, 0.3);
        const base = P.rig.position.y, e = orbitEye(P.flatYaw + P.rig.rotation.y, P.flatPitch, { x: q.x, y: q.y - 0.3, z: q.z }, 2.3, base + 0.35);
        this.teleport(e.x, e.z); P.camLift = e.y - (base + 1.6);
      } else { this.spect = null; } }
    if (!this.spect && (this.spectWas || P.camLift)) { this.spectWas = null; P.camLift = 0; }
    // markers: my jobs still to do; the fixes when something's sabotaged
    for (const [key, m] of this.marks) {
      let on = false; if (this.phase === 'play' && me) { if (TASK[key]) on = me.tasks.includes(key) && !me.done.has(key); else if (key === 'fuse') on = !!(this.sab && this.sab.k === 'lights'); else on = !!(this.sab && this.sab.k === 'keg' && !this.sab.fixed[Number(key.slice(5))]); }
      m.visible = on; if (on) { m.children[0].position.y = 2.55 + Math.sin(performance.now() / 300) * 0.06; m.children[1].scale.setScalar(1 + Math.sin(performance.now() / 250) * 0.06); }
    }
    for (const vm of this.ventMeshes) vm.getObjectByName('glow').visible = this.amImp() && alive;
    this.bigBtn.material.emissive.setHex(this.phase === 'play' && Math.sin(performance.now() / 300) > 0 ? 0x990000 : 0x330000);
    this.animFx(dt);
    // bodies: stars round the head; the pan coming down on a fresh one
    for (const b of this.bodies) { if (b.cleared || !b.grp) continue; if (b.pup) b.pup.update(dt, null); const av = b.pup || this.avatar(b.id), hp = av && av.c && av.c.headPos ? av.c.headPos(new THREE.Vector3()) : null;
      const at = hp ? b.grp.worldToLocal(hp.clone()) : new THREE.Vector3(0, 0.25, 0); b.eyes.position.copy(at).add({ x: 0, y: 0.18, z: 0 });
      // line the outline and the pool up with where the body actually came to rest (hips to head)
      if (av && av.c && av.c.rag && (b.alignT = (b.alignT || 0) + dt) < 1.6) { const r = av.c.rag, pv = r.pos('pelvis', new THREE.Vector3()), hd = r.pos('head', new THREE.Vector3()), dx = hd.x - pv.x, dz = hd.z - pv.z;
        if (b.alignT > 0.5 && Math.hypot(dx, dz) > 0.25 && isFinite(pv.x)) { b.grp.rotation.y = Math.atan2(-dx, -dz); b.grp.position.x = pv.x; b.grp.position.z = pv.z; } }
      if (b.pool && b.poolT < 1) { b.poolT = Math.min(1, b.poolT + dt / 2.8); b.pool.scale.setScalar(0.05 + 0.95 * Math.sqrt(b.poolT)); }
      b.stars.forEach((s, i) => { const a = performance.now() / 400 + i * Math.PI / 2; s.position.set(at.x + Math.cos(a) * 0.22, at.y + 0.3, at.z + Math.sin(a) * 0.22); s.rotation.y += dt * 4; }); }
    if (this.knT > 0) this.animKnife(dt);
    // ghosts (only other ghosts see them): float where they are
    for (const [id, s] of this.ghostTags) { if (!s.visible) continue; const q = this.posOf(id); if (q) s.position.set(q.x, q.y + 0.1 + Math.sin(performance.now() / 500) * 0.05, q.z); }
    // the critical sabotage: alarm, countdown
    if (this.sab) { const crit = this.sab.until, left = crit ? Math.max(0, Math.ceil(this.sab.until - now())) : 0;
      this.alertEl.classList.add('on'); this.alertEl.innerHTML = crit ? `\uE049 KEG PRESSURE! ${left}s<br><small>FIX BOTH VALVES: KEG ROOM ${this.sab.fixed[0] ? '\uE04A' : '\uE04B'} · KITCHEN ${this.sab.fixed[1] ? '\uE04A' : '\uE04B'}</small>` : '\uE09B LIGHTS OUT!<br><small>FIX THE FUSE BOX IN THE STAFF ROOM</small>';
      if (crit && (this.alarmT -= dt) <= 0) { this.alarmT = 1.1; sfx('alarm', null, 0.5); } }
    this.syncTick = (this.syncTick || 0) - dt; if (this.syncTick <= 0) { this.syncTick = 0.5; this.syncPuppets(); }
    this.thinFar();
    // VR buttons: right A = use / report, left X = kill, left Y = sabotage, left grip-click (stick) = trapdoor
    if (xr) { const pad = (hand) => { const h = (P.hands || []).find(h => h.source && h.handedness === hand); return h && h.source.gamepad; }, R = pad('right'), L = pad('left');
      const press = (key, gp, i) => { const on = !!(gp && gp.buttons[i] && gp.buttons[i].pressed), was = this.btnWas[key]; this.btnWas[key] = on; return on && !was; };
      if (!this.panel.open) { if (press('a', R, 4)) { const n = this.near(); if (n.body && !n.use) this.doReport(); else this.doUse(); } if (press('x', L, 4)) this.doKill(); if (press('y', L, 5)) { if (this.near().vent || this.vented) this.doVent(); else this.openSab(); } } }
    else { this.drawButtons(me, alive); this.drawTasks(); if (this.mapEl.classList.contains('on') && (this.mapT = (this.mapT || 0) - dt) <= 0) { this.mapT = 0.2; this.drawMap(); } if (P.wrist && P.flatMode) P.wrist.visible = false; }
  }
  // phone / computer: the job list top left (role, the task bar, your jobs, what's sabotaged)
  // (it fits itself, 2.31.338: on a phone held upright the box ends above the middle of the screen, the owner's rule. A
  // room of thirteen to twenty, seven jobs each, three or four imposters made it run into the middle: tighter steps,
  // fit1 tighter lines and the faces in one row, fit2 the jobs you've done folded into one line, fit3 smaller words.
  // The step's kept until what's in the box changes shape, so the faces don't flicker)
  drawTasks() {
    if ((this.taskT = (this.taskT || 0) - 1) > 0) return; this.taskT = 8;
    const st = this.hudState(), el = this.tasksEl, up = innerHeight > innerWidth && el.getClientRects().length > 0;      // (shown, on an upright screen)
    const shape = [st.role, st.imp, !!st.sab, (st.crew || []).length, st.tasks.length, st.tasks.filter(t => t.done).length > 0, innerWidth, innerHeight].join('|');
    if (shape !== this.fitKey) { this.fitKey = shape; this.fitLv = 0; }
    for (;;) { this.renderTasks(st, this.fitLv); if (!up || this.fitLv >= 3 || el.getBoundingClientRect().bottom <= innerHeight * 0.3 - 2) break; this.fitLv++; }
  }
  renderTasks(st, lv) {
    const el = this.tasksEl, esc = (t) => String(t).replace(/</g, '&lt;');
    el.className = (st.role === 'IMPOSTER' ? 'imp' : st.role === 'GHOST' ? 'ghost' : '') + (lv ? ' fit' + Math.min(3, lv) + (lv > 1 ? ' fit1' : '') + (lv > 2 ? ' fit2' : '') : ''); if (st.sab) el.classList.add('sab');
    let h, crewH = '';
    if (!st.role) h = `<h5>\uE019 IMPOSTER</h5><p>${esc(st.msg || 'GETTING READY...')}</p>`;
    else { const k = Math.min(100, Math.round(st.bar.done / Math.max(1, st.bar.total) * 100)), I = window.Icons, crew = st.crew || [], left = crew.filter(c => c.alive).length;
      const mates = crew.filter(c => c.imp && !c.me).map(c => esc(String(c.name).split(' ')[0]).toUpperCase());
      const who = st.role === 'GHOST' ? '<span style="color:#9fb3d9">\uE07F YOU\'RE A GHOST</span>' : st.role === 'IMPOSTER' ? `<span style="color:#ff5252">\uE019 ${mates.length ? 'YOU + ' + mates.join(' + ') + ' · IMPOSTERS' : 'YOU\'RE THE IMPOSTER'}</span>` : '<span style="color:#a8d08d">\uE0A0 YOU ARE FAITHFUL</span>';
      let sz = crew.length > 9 ? (innerHeight < 500 ? 22 : 24) : 28; if (lv) sz = Math.max(16, Math.min(sz, Math.floor((el.clientWidth - 18 + 3) / Math.max(1, crew.length)) - 3 - 4));      // (fit1: one row)
      h = `<h5>${who}<small>${st.meeting !== null ? '\uE076 MEETING ' + st.meeting + 's' : st.kill !== null ? (st.kill > 0 ? '\uE042 KILL IN ' + st.kill + 's' : '\uE042 KILL READY') : `CREW LEFT ${left}/${crew.length}`}</small></h5>`
        + '<div class="crew"></div>'; crewH = `${crew.map(c => `<span class="m${c.alive ? '' : ' out'}">${faceHTML(c.char, sz, c.alive ? (c.imp && !c.me ? '2px solid #ff5252' : c.me ? '2px solid #fff3d6' : '2px solid #f0b440') : '2px solid #555')}${c.alive ? '' : `<span class="x">${I ? I.svg('cross', '#ff5252') : ''}</span>`}</span>`).join('')}`;
      h += `<div class="jb"><span>SQUAD JOBS</span><div class="bar"><i style="width:${k}%"></i></div><span>${k}%</span></div>`
        + (st.imp && lv < 2 ? '<p class="note">Kill the faithful. Fake jobs to look busy:</p>' : '')
        + st.tasks.filter(t => !(lv >= 2 && t.done)).map(t => `<p class="${t.done ? 'd' : ''}">${t.done ? '\uE04A' : '•'} <b>${esc(t.room)}</b>: ${esc(t.name)}</p>`).join('')
        + (lv >= 2 && st.tasks.some(t => t.done) ? `<p class="d">\uE04A ${st.tasks.filter(t => t.done).length} ${st.imp ? 'FAKE ' : ''}JOB${st.tasks.filter(t => t.done).length > 1 ? 'S' : ''} DONE</p>` : '')
        + (st.sab ? `<div class="sabl">\uE05A ${esc(st.sab)} \uE05A</div>` : ''); }
    if (h !== this.tasksHtml) { this.tasksHtml = h; const keep = el.querySelector('.crew'); el.innerHTML = h; const c = el.querySelector('.crew'); if (c && keep) c.replaceWith(keep); }
    { const c = el.querySelector('.crew'); if (c && c.__h !== crewH) { c.__h = crewH; c.innerHTML = crewH; } }      // (the faces only when someone's out or in: not every second, or the pictures flicker)
  }
  drawButtons(me, alive) {
    const n = this.near(), B = this.B, play = this.phase === 'play', imp = this.amImp();
    B.use.classList.toggle('off', !n.use || !(play || this.phase === 'waiting')); B.use.querySelector('b').textContent = n.use ? (n.use.kind === 'bell' ? '\uE01B' : n.use.kind === 'fix' ? '\uE01A' : n.use.kind === 'cams' ? '\uE070' : '\uE07B') : '\uE07B';
    B.rep.hidden = !(n.body && alive && play);
    B.kill.hidden = !(imp && alive); B.kill.classList.toggle('off', this.killCD > 0 || !n.victim || !play); B.kill.querySelector('.cd').textContent = this.killCD > 0 && play ? Math.ceil(this.killCD) : '';
    B.sab.hidden = !(imp && play); B.sab.classList.toggle('off', !!this.sab || this.sabCD > 0);
    B.vent.hidden = !(imp && alive && (n.vent || this.vented)); B.vent.querySelector('b').textContent = this.vented ? '\uE051' : '\uE0AC';
    B.spec.hidden = !(me && !me.alive && this.phase === 'play');
  }
  // what goes in the box top left (and on your wrist in VR)
  hudState() {
    const me = this.mine(), left = this.meeting ? Math.max(0, Math.ceil(this.meeting.end - now())) : 0;
    return { phase: this.phase, msg: this.lobbyMsg, role: !me ? null : !me.alive ? 'GHOST' : me.imp ? 'IMPOSTER' : 'FAITHFUL', imp: !!(me && me.imp),
      bar: this.bar, tasks: me ? me.tasks.map(id => ({ name: TASK[id].name, room: TASK[id].room, done: me.done.has(id) })) : [],
      kill: me && me.imp && me.alive ? Math.ceil(Math.max(0, this.killCD)) : null, meeting: this.phase === 'meeting' ? left : null,
      sab: this.sab ? (this.sab.until ? `\uE049 KEG! ${Math.max(0, Math.ceil(this.sab.until - now()))}s` : '\uE09B LIGHTS OUT') : null,
      alive: [...this.players.values()].filter(p => p.alive).length, total: this.players.size,
      crew: [...this.players.values()].map(p => ({ name: p.name, char: p.char || 'ronnie', alive: p.alive && !p.left, imp: !!p.imp, me: p.id === this.me })) };      // (the top-left CREW ROSTER: everyone's face; imp is only ever set for your fellow imposters)
  }
  // THE KILL: the knife comes in from the killer's side, two stabs (a flash of the blade, blood, a word), then it's pulled
  // out and goes. ~1.1s, over the body as it drops
  animKnife(dt) {
    const t = (this.knT += dt), K = this.knife, d = this.knDir, at = this.knAt;
    const seg = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a))), ease = (u) => u * u * (3 - 2 * u);
    let off = 0.6, sc = 1, tilt = 0;
    if (t < 0.16) { off = 0.6; sc = ease(seg(0, 0.16, t)); tilt = 0.5 * (1 - sc); }
    else if (t < 0.28) off = 0.6 - 0.52 * ease(seg(0.16, 0.28, t));      // stab one
    else if (t < 0.4) off = 0.08 + 0.32 * ease(seg(0.28, 0.4, t));
    else if (t < 0.5) off = 0.4 - 0.34 * ease(seg(0.4, 0.5, t));      // stab two
    else if (t < 0.78) off = 0.06 + 0.6 * ease(seg(0.5, 0.78, t));      // pulled out
    else { off = 0.66; sc = 1 - ease(seg(0.78, 1.1, t)); tilt = -0.9 * (1 - sc); }
    const hit = (n, tt, word) => { if (this.knHits < n && t >= tt) { this.knHits = n; const p = at.clone().addScaledVector(d, 0.05);
        this.burst(p, [0x8e0a14, 0xc4121e, 0x5a0008, 0xffffff], 22, 2.2); this.knifeBlood.visible = true; this.knifeBlade.material.emissive && this.knifeBlade.material.emissive.setHex(0x666666);
        this.g.words && this.g.words.show(word, p.clone().add({ x: 0, y: 0.45, z: 0 }), '#ff5252', 0.2, 1); } };
    hit(1, 0.27, 'STAB!'); hit(2, 0.49, 'SHANK!');
    if (this.knifeBlade.material.emissive) { const e = this.knifeBlade.material.emissive; e.multiplyScalar(Math.max(0, 1 - dt * 10)); if (e.r < 0.165) e.setHex(0x2a2a2a); }
    const KS = 1.6;      // (a small kitchen knife, but big enough to see from across the room)
    K.visible = t < 1.1 && sc > 0.01; K.scale.setScalar(Math.max(0.01, sc) * KS);
    K.position.copy(at).addScaledVector(d, off + 0.28 * KS);      // (the knife is 0.28 from the end of its handle to its point: the point's at the chest when off is 0)
    const back = d.clone().negate(); K.quaternion.setFromUnitVectors(_kx, back); K.rotateX(tilt + Math.sin(t * 30) * 0.05 * (t < 0.6 ? 1 : 0));
    if (t > 1.1) { this.knT = 0; K.visible = false; }
  }
  // a burst of little bits (sparkles for a job done, stars for a BONK): they fly out, fall and fade
  burst(at, cols, n = 20, speed = 2.2) {
    this.fx = this.fx || [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(i % 3 ? new THREE.OctahedronGeometry(0.03) : new THREE.TetrahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true }));
      m.position.copy(at); const a = Math.random() * Math.PI * 2, u = Math.random(); m.userData.v = new THREE.Vector3(Math.cos(a) * speed * (0.4 + u), 1.5 + Math.random() * 2.2, Math.sin(a) * speed * (0.4 + u)); m.userData.t = 0; this.grp.add(m); this.fx.push(m); }
  }
  animFx(dt) {
    if (this.fx) this.fx = this.fx.filter(m => { const u = m.userData; u.t += dt; u.v.y -= 6 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += dt * 8; m.rotation.y += dt * 6; m.material.opacity = Math.max(0, 1 - u.t / 1.1); if (u.t > 1.1) { this.grp.remove(m); m.geometry.dispose(); return false; } return true; });
    // the bell: it swings and rings when a meeting's called
    if (this.bellT > 0) { this.bellT += dt; const k = Math.max(0, 1 - this.bellT / 3); this.bell.rotation.z = Math.sin(this.bellT * 18) * 0.6 * k; this.bigBtn.position.y = 1.03 - (this.bellT < 0.3 ? 0.03 : 0); if (this.bellT > 3) { this.bellT = 0; this.bell.rotation.z = 0; } }
    // the pan: a big swing round from behind, a trail behind it, and on the hit a burst of stars and a flash
    /* (the knife: animKnife) */
  }
  // ------------------------------------------------------------------ ghosts (like Among Us)
  // Dead, you're a ghost: you float through walls (player.js), a little quicker, anywhere in the map, and you see every
  // other ghost as a see-through, pale blue copy of their character, walking about where they really are (their body
  // stays where it fell). The living never see a ghost at all: these copies are only ever made on a ghost's own game
  updateGhosts(dt) {
    const me = this.mine(), meDead = !!(me && !me.alive) && this.phase !== 'over' && this.phase !== 'waiting', P = this.g.player;
    P.ghost = meDead;
    const G = this.ghostPups || (this.ghostPups = new Map());
    for (const p of this.players.values()) {
      const want = meDead && !p.alive && !p.left && p.id !== this.me, np = this.net.players.get(p.id); let gp = G.get(p.id);
      if (want && !gp && np && np.pose && this.net.makeAvatar) { gp = this.net.makeAvatar(np); if (!gp) continue; G.set(p.id, gp); gp.noTag = true; if (gp.emote) gp.emote.never = true;
        for (const pt of gp.c.rag.list) pt.body.collisionResponse = false; }      // (nothing bumps into a ghost)
      if (!want && gp) { gp.dispose(); G.delete(p.id); continue; }
      if (!gp) continue;
      if (np && np.pose) gp.update(dt, np.pose);
      if ((gp.ghostT = (gp.ghostT || 0) - dt) <= 0) { gp.ghostT = 0.5; this.ghostify(gp.c.rag.group); }      // (and anything new on them: an emote's bits, a bigger belly)
    }
    for (const [id, gp] of G) if (!this.players.has(id)) { gp.dispose(); G.delete(id); }
    // you, a ghost: a cold blue edge round your view
    if (!this.ghostEl) { const d = this.ghostEl = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .8s;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(120,170,255,0.38) 100%)'; document.body.appendChild(d); }
    this.ghostEl.style.opacity = meDead ? '1' : '0';
  }
  // a see-through, pale blue version of a material (made once, kept: the graphics chip's program for it stays built)
  ghostMat(m) {
    const C = this.ghostMats || (this.ghostMats = new Map()); let c = C.get(m.uuid); if (c) return c;
    c = m.clone(); c.transparent = true; c.opacity = 0.42; c.depthWrite = false; if (c.color) c.color.lerp(new THREE.Color(0xbfe0ff), 0.55); if (c.emissive) c.emissive.setHex(0x1a2a48);
    c.userData.keep = true; c.userData.ghost = true; C.set(m.uuid, c); C.set(c.uuid, c); return c;
  }
  ghostify(root) {
    if (!root) return;
    root.traverse(o => { if (!o.isMesh || !o.material) return; const ms = [].concat(o.material); if (ms.every(m => m.userData && m.userData.ghost)) return;
      const gs = ms.map(m => this.ghostMat(m)); o.material = Array.isArray(o.material) ? gs : gs[0]; o.castShadow = false; });
  }
  // built while the game's starting (not the moment someone dies: building a program mid-game is a stutter): the ghost
  // version of every material on everyone's character
  warmGhosts() {
    try { const R = this.g.renderer, tmp = [], avs = [...this.players.keys()].map(id => this.avatar(id)).filter(Boolean);
      for (const av of avs) { const g = av.c && av.c.rag && av.c.rag.group; if (!g) continue;
        g.traverse(o => { if (!o.isMesh || !o.material) return; const mats = [].concat(o.material).map(m => this.ghostMat(m));
          let t; if (o.isSkinnedMesh && o.skeleton) { t = new THREE.SkinnedMesh(o.geometry, mats.length > 1 ? mats : mats[0]); t.bind(o.skeleton, o.bindMatrix); } else t = new THREE.Mesh(o.geometry, mats.length > 1 ? mats : mats[0]);
          if (o.geometry && o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length) t.updateMorphTargets();
          t.layers.set(31); t.frustumCulled = false; t.raycast = () => {}; this.grp.add(t); tmp.push(t); }); }
      if (tmp.length) R.compile(this.g.scene, this.g.player.camera);
      for (const t of tmp) this.grp.remove(t);
    } catch (e) { console.warn('ghost warm-up', e); }
  }
  dispose() {
    if (foodRest.hold === this) foodRest.hold = null;
    clearTimeout(this.readyT); clearInterval(this.introI); if (window.__voice && window.__voice.gate === this.voiceGate) window.__voice.gate = null;
    if (this.film) this.film.stop();
    if (this.replay && this.replay.playing) { this.replay.playing.onDone = null; this.replay.stop(); }      // (a new game while the kill replay played: its stand-ins went, and everyone it hid came back. Left, they stayed hidden, 2.31.295)
    document.body.classList.remove('imp-meeting');
    for (const gp of (this.ghostPups || new Map()).values()) gp.dispose(); this.ghostPups = null; if (this.ghostEl) { this.ghostEl.remove(); this.ghostEl = null; } this.g.player.ghost = false; this.g.player.camLift = 0;
    this.dim(false); if (this.camsGame) { this.camsGame.dispose(); this.camsGame = null; } disposeCamFeeds(this.g.renderer);
    this.panel.close(true); this.panel.wrap.remove(); this.g.scene.remove(this.panel.mesh, this.panel.dot); this.g.scene.remove(this.grp);
    for (const el of [this.ui, this.splash, this.alertEl, this.mapEl, this.sabEl, this.style, this.tasksEl]) el && el.remove(); if (this.g.player.wrist && this.g.player.flatMode) this.g.player.wrist.visible = true;
    document.body.classList.remove('imposter'); window.removeEventListener('keydown', this.onKey, true);
    for (const k in this.handlers) delete this.net.on[k]; this.net.on.leave = this.leaveWas;
    const mp = this.g.mp; mp.noPunch = false; mp.chatGate = null; mp.chatRecvGate = null; this.g.player.noGrab = false;
    this.g.scene.fog = this.fog0 || null; this.g.scene.userData.fogLock = false; this.g.player.menuLock = false;
    for (const p of this.players.values()) { const av = this.avatar(p.id); if (av) { av.impBody = av.impHidden = av.impRed = av.tagLOS = false; av.impLaid = false; } }
    for (const np of this.net.players.values()) if (np.avatar) { np.avatar.noTag = false; np.avatar.thin = 0; if (np.avatar.impNever) np.avatar.impNever = np.avatar.emote.never = false; }      // (name tags back)
  }
}
