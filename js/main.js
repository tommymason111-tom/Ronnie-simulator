// RONNIE SIMULATOR — Phase 1 (WebXR / three.js, runs in the Meta Quest 3 browser,
// and on phones / tablets / computers with on-screen controls).
import { getJs } from './getjs.js';
import * as THREE from 'three';
import { NEW_ON as NEW_ITEMS, inAlready, preload as preloadItems, want as newWant, pictures as newPictures } from './newitems.js';
import { STAGES, FOODS, TUNING, JUNK_TYPES, pickJunk, heightOf, widthOf, vrOn } from './config.js';
import { buildRoom } from './room.js';
import { buildGrid } from './levels/grid.js';
import { ItemManager } from './foods.js';
import { BagOpener, BAG_FOOD } from './bagopen.js';
import { Character } from './character.js';
import { bodyPush, bodyHide, bodyShow, inside as bodyInside } from './bodyspace.js';      // (nobody walks into anyone, and the camera's never inside a body)
import { bubbleSight, bubbleFade, BOX_FW, BOX_FH, sightReset, sightClear } from './bubblesight.js';      // (speech bubbles: only for people you can see)
import { bubbleDom, bubbleEl, bubbleReset } from './bubbledom.js';      // (on a screen, speech bubbles drawn by the page: sharp words)
import { Crumbs, Words, Tint, Puffs, Sauce } from './fx.js';
import { Gait } from './gait.js';
import { backRules } from './jointrules.js';
import { Player } from './player.js';
import { face, onFaceLoad, offFaceLoad } from './faces.js';      // (the eat meter's face: fetched early, redrawn when it lands)
import { Tommy, TOMMY_DEF } from './tommy.js';
import { stageLine } from './dialogue.js';
import { AttackFX } from './attackfx.js';
import { initAudio, sfx, loadSfx, sfxNewGame, sfxOff, titleAhead, setListener, setPitchScale, startLocoMusic, stopLocoMusic, setAmbience, setMuted, setHush, setRush, titleMusic, bossMusic, weatherSound, setMuffle, endAmbience, soundLoad } from './audio.js';
import { voiceLine, voicesReset, playSong, fadeSong } from './voices.js';
import { startRonnie, stopRonnie } from './ronnie.js';      // (Ronnie's own lines, in his voice)
import { opening, Band, calm } from './band.js';      // (the words that open a game, and whatever else comes up as words: the page's own band)
import { startNarrator, stopNarrator, narrator } from './narrator.js';      // (the narrator: the game's own voice)
import { DomPanel } from './vrdom.js';
import { FONT, drawLater } from './textures.js';
import { createPhysics, forgetWorld } from './physics.js';
import { setupTouch } from './touch.js';
import { Director, MODES, kcalOf, isMode, soundsOff } from './modes.js';
import { barStart } from './runpub.js';
import { SIGNS } from './barstations.js';
import { startAmbience, stopAmbience, ambience } from './ambience.js';
import { buildPub } from './levels/pub.js';
import { buildSupermarket } from './levels/supermarket.js';
import { buildRestaurant } from './levels/restaurant.js';
import { preloadModels, sooner, folkPictures, FOLK, FLOOR } from './ragdoll.js';
import { hardness } from './falls.js';
import { whoFor, urlOf, bring, whileQuick, folkIn, isIn as folkHere } from './latecomers.js';
import { prepAhead } from './bodyprep.js';
import { SQUAD } from './squad.js';
import { modelFor } from './rig.js';
import { buildGarden } from './levels/garden.js';
import { buildPlan, MapView } from './minimap.js';
import { late, breath, hurry, behind, nobodyFirst, goFirst, isIn, isFirst, after, holdFor } from './breath.js'; window.__holdFor = holdFor;
import { takeOn, letOff } from './crew.js';
import { haveReady, putUp, isReady } from './readymade.js';
import { UNWANTED } from './levels/standin.js';
import { Net, newCode } from './net.js';
import { MPSync } from './mpsync.js';
import { pcolOf, pcolDot } from './pcolors.js';      // (each player's own colour: a room can be twelve of the same character)
import { foodGlow, warmFood, foodsReady, foodOver, biteStats } from './foods.js';
import { FoodDetail } from './fooddetail.js';      // (steam off hot food, condensation on cold drinks)
import { EMOTES, CHAR_EMOTES, EmotePlayer, emoteInfo, warmEmotes, emoteStats } from './emotes.js';
import { mergeMaterialGroups, atlasSigns, viewW, viewH, forgetSigns } from './perf.js';
import { drawInTurns, FRAMES, settled } from './drawturns.js';
import { holdsFile } from './grips.js';
import { warmFirst, warmShaders, learnShaders, warmGone } from './shaderwarm.js';
import { materialViews } from './matviews.js';
import { SAFARI } from './letgo.js';
import { kitDrop } from './emotekit/common.js';
import { forgetProducts } from './levels/stock.js';
import { track, trackMax, stats as awardStats } from './awards.js';
import { gameDone, bestOf } from './progress.js';
import { roomNum, setOpts } from './roomopts.js';
import { VoiceChat } from './voicechat.js';
import { cutBlocks, hideBehindWalls, wallsAgain, letGoWalls, blockDraws } from './levels/walls.js';
import { sweep, packLevel, releaseLevelGeometry, releaseTextures, noteLevelTextures, releaseLevelCanvases, uploadNow, uploadSmall, uploadShaderPics, squeezeLevel, waitsForBlocks, freeGame, markGame, reap, clearOut, dropNow, limboSize, revive, REVIVED, idsNow } from './memory.js';
import { noteMade, putBack } from './madeplace.js';
import { restSqueezer, squeezeFolk, squeezePics } from './astc.js';
import { BIG, smallPacks, holdBig } from './weapons/baked.js';
import { weaponSky } from './weapons/mat.js';
import { openKept, restKept } from './keptsheets.js';
import { Music } from './music.js';
import { PowerUps } from './powerups.js';
import { buildMix, MIX_CSS, sndOn, setSnd } from './mixui.js';
import { haptics } from './haptics.js';
import { juice } from './juice.js';      // (flashes, shakes, pops, hit-stop: every moment reads with the sound off)
import { Imposter } from './imposter.js';
import { BossFight } from './boss.js';      // (BOSS FIGHT)
import { PropHunt } from './prophunt.js';
import { SearchDestroy, sndAhead } from './snd.js';      // (SEARCH AND DESTROY)
import { GunGame, STEPS as GG_STEPS } from './gungame.js';      // (GUN GAME: Search & Destroy's second game)
const sdMode = (m) => m === 'snd' || m === 'gungame';
import { gunsAhead, gunsInOrder, firstGuns } from './gunsahead.js';
import { holdAim, holdPlace, holdHands, holdLetGo, holdDrawn, underHand, underAfter } from './tphold.js';      // (a gun in someone else's hands: their body and it one thing)
import { svg as iconSvg, theme as modeTheme } from './menuart.js';      // (the modes' own screens: drawn icons, each mode's look)
import { createReadyCheck } from './readycheck.js';      // (READY CHECK before a room's new game)      // (PROP HUNT)
import { TVs } from './tv.js';
import { fpArms, fpProj } from './fparms.js';      // (your own character's arms and hands in first person: fparms.js)
import { flatHand, handsOver } from './fphand.js';      // (and your own hand in the corner outside Search & Destroy, food and all)
import { TVShows } from './tvshows.js';
import { SquadMember as SquadMemberMP, SQUAD as SQUAD_MP } from './squad.js';
import { TopLeftHud } from './tlhud.js';      // (each game's own top-left box on a phone or a computer: SWEEP, BARBECUE, DATE NIGHT, RUN THE PUB)
import { EatOffHud } from './eatoffhud.js';      // (THE EAT-OFF's countdown and counters, in place of the top-left box)
import * as quality from './quality.js';      // (QUALITY TIERS: the device's tier, the settings' QUALITY, the frame-rate watch)
import { setupWeather, dryFor, lightGone } from './weather.js';
import { setYou, resetYou, youName, toYou } from './youname.js';
import { preloadInkTurkey } from './inkfilm.js';      // (Ben's film: your body's picture, loaded early)      // (the lines about you: your character's name, not Ron's)      // (weather and the time of day; importing it also readies every shader for it)

// start downloading everyone's 3D model now, while the menu is still up
const MEDIA_ON = false;      // the DJ booth / music and the TVs (off for now)
after('the title', 'the pages').then(() => prepAhead([modelFor(TOMMY_DEF).url]));      // (and how Tommy's hands measure: his body's made in every game, playing or not, the moment it starts)
const MODEL_LOAD = preloadModels([modelFor(TOMMY_DEF).url, ...Object.values(SQUAD).filter(d => !d.playerOnly && d.model).map(d => modelFor(d).url)], (k, n) => window.LoadArt && window.LoadArt.bar.step(0.04 + 0.34 * k / n, 0.04 + 0.34 * Math.min(1, (k + 1) / n), 4));   // (Ronnie's body only loads if someone plays as him)
// ONE PAGE, GAME AFTER GAME (2.31.261, the owner: "everything stays within the game... like an app"). Everything below
// runs once per game (runGame): leaving it (MAIN MENU, back to the room's lobby, CHANGE on the PLAY panel) takes it all
// down again (teardown, at the bottom) and goes back to the menus on this same page, which never reloads. The renderer,
// and the squad's models already on the graphics chip, are kept from game to game. js/lifetime.js takes off whatever the
// game hooked onto the page (listeners, timers, elements, globals).
let renderer = null;
const GAME = { exit: null, pending: null, left: null, n: 0 };      // (the game that's on: how to leave it, and a leave asked for while it was still being built)
window.__gameExit = (to, o) => { if (GAME.exit) return GAME.exit(to, o); GAME.pending = [to, o]; return true; };
// (the HUD written into index.html, as it is before any game: put back like this after each one, js/lifetime.js)
try { window.__life.snap(['bagreveal', 'countdown', 'menu-btn', 'over', 'mp-chip', 'pause', 'ui'].map(id => document.getElementById(id))); } catch (e) { console.warn('hud snapshot', e); }
// ---- THE SAFETY NET (2.31.261, the owner's call): games now follow each other on this one page, so before each new one
// (menu.js go) this looks at the page's memory: the JS heap where it can be read (not on an iPhone), the graphics chip's
// shapes, pictures and shaders against how they were after the first game, and how many games this page has had (on an
// iPhone or iPad, where memory can't be read, ONE: four of an iPhone 15 Pro Max's nine closed pages on 2026-12-23 were as a
// second or third game's place loaded on the same page; it was 8). Over any of them, the page loads afresh behind the loading screen,
// straight back into the game just picked, or the room (menu.js updateNow): nobody sees it. Well under the iPhone's
// ~1.5GB (tests/lib/memsweep.mjs: 1100MB on your own, 1250MB in a room, everything counted; the heap's about half of it)
// The heap's read as the lowest of the last half minute's readings: a single reading counts the garbage nobody's
// collected yet (644MB just after a game, ~300 once it's swept up), and would start the page again for nothing.
// And a 4th different place: each place keeps its own pictures and models made once (kit.js once, pub.js paintings,
// ground.js, ...), ~35MB a place, ready for the next game there; the Pub after three others came to ~1080MB on a
// phone (tests/memsweep.test.mjs tour). The same few places over and over never starts afresh for it.
// (low: the lowest reading since the first game was up. What "after the first game" is measured against: the readings kept from
// before it, ~70MB on the menu, made a short first game look like a 284MB leak and started the page again for nothing)
const MEMNET = { games: 0, base: null, heaps: [], places: new Set(), up: false, low: 0 };
const heapNow = () => { const pm = performance.memory; return pm && pm.usedJSHeapSize ? pm.usedJSHeapSize / 1e6 : 0; };
setInterval(() => { if (renderer) try { reap(renderer); } catch (e) {}      // (what the last game made and nothing holds any more: let go of, memory.js)
  const h = heapNow(); if (h) { MEMNET.heaps.push(h); if (MEMNET.heaps.length > 8) MEMNET.heaps.shift(); if (document.body.classList.contains('ready')) MEMNET.up = true; if (MEMNET.up && !MEMNET.base) MEMNET.low = MEMNET.low ? Math.min(MEMNET.low, h) : h; } }, 4000);
window.__memNet = (room, place) => {
  const kept = KEPT && KEPT.place === place && place !== 'cage'; if (KEPT && !kept) dropPlace('somewhere else');      // (the place this game's in is here already: nothing of it's made again, and what it holds is meant to be here)
  const now = heapNow(), heap = now ? Math.min(now, ...MEMNET.heaps) : 0;
  if (renderer) try { reap(renderer); } catch (e) {}
  const m = renderer ? renderer.info.memory : null, prog = renderer ? renderer.info.programs.length : 0;
  let cap = heap ? 16 : navigator.maxTouchPoints > 1 ? 1 : 8; try { const c = +sessionStorage.getItem('rs_memcap'); if (c > 0) cap = c; } catch (e) {}      // (rs_memcap: tests)
  const out = { heap: Math.round(heap), geo: m ? m.geometries : 0, tex: m ? m.textures : 0, prog, games: MEMNET.games, places: MEMNET.places.size, limbo: limboSize(), blank: REVIVED.blank, blanks: [...REVIVED.names], why: '' };
  if (!MEMNET.games) return out;      // (never before the first game)
  if (!MEMNET.base && m) MEMNET.base = { geo: m.geometries - (kept ? KEPT.P.geos.size : 0), tex: m.textures - (kept ? KEPT.P.texs.size : 0), prog, heap: heap ? Math.max(heap, MEMNET.low ? Math.min(MEMNET.low, now) : now) : 0 };      // (as it was after the first game: what every game after it should come back to)
  const b = MEMNET.base, budget = room ? 1250 : 1100; if (kept) { out.geo -= KEPT.P.geos.size; out.tex -= KEPT.P.texs.size; if (cap < 4) cap = 4; }      // (an iPhone started its page again before every game after the first: it was a second PLACE going on top of the first that closed it. In the same place, kept: before every fifth)
  if (MEMNET.games >= cap) out.why = MEMNET.games + ' games on this page';
  else if (heap && heap > budget / 2) out.why = 'memory ' + out.heap + 'MB';
  else if (heap && b && b.heap && heap - b.heap > 250) out.why = 'memory up ' + Math.round(heap - b.heap) + 'MB';
  else if (place && !MEMNET.places.has(place) && MEMNET.places.size >= 3) out.why = 'a 4th place on this page';
  else if (b && (out.geo > b.geo + 600 || out.tex > b.tex + 250 || prog > Math.max(b.prog, 250) + 150)) out.why = 'graphics memory up';      // (programs: a place's own lights and haze make its own set, ~65 to ~220 (shaderwarm.js): a ceiling, not the first game's)
  return out;
};
(async () => { for (;;) {
  // wait for the start screen: where are we playing, and what mode?
  const SEL = await (window.ronnieMenu || Promise.resolve({ place: 'pub', mode: 'everyone' }));
  const left = new Promise(r => { GAME.left = r; }); window.__crashGame = ++GAME.n; MEMNET.games++; MEMNET.places.add(SEL.place); GAME.busy = true;      // (busy: from its loading to its end)
  hurry(true);      // (nobody's touching anything till it's in: hideLoading ends it)
  try { await runGame(SEL); }
  catch (e) { hurry(false); letOff(); { const fv = window.__first !== undefined && document.getElementById('fv'); if (fv) { fv.remove(); document.body.classList.remove('fives', 'trolley', 'fives-scr'); } } { const n = window.ronnieMP && window.ronnieMP.net; if (n && n.release) n.release(); } if (e && e.no3d) return; console.error('game', e); try { window.__crash && window.__crash('caught', e, { where: 'starting the game' }); } catch (er) {} try { window.__life.end(); } catch (er) {}
    // (it broke while it was being built: the loading screen's still up, so the page starts again behind it, into the same game. Never again and again)
    let again = false; try { again = sessionStorage.getItem('rs_buildfail') === SEL.place + '/' + SEL.mode; sessionStorage.setItem('rs_buildfail', SEL.place + '/' + SEL.mode); } catch (er) {}
    // (in a room, back into the room and its game, not on your own: the owner's iPhone, in a room of two, was put out of it
    // just as its loading finished, 2026-12-07: menu.js __startAgain)
    if (!again && !(window.__startAgain && window.__startAgain(SEL.place, SEL.mode, 'the game broke while it was built'))) { window.__noNavCount = (window.__noNavCount || 0) + 1; location.replace(window.__gameUrl ? window.__gameUrl(SEL.place, SEL.mode) : location.pathname + '?go=1&place=' + encodeURIComponent(SEL.place) + '&mode=' + encodeURIComponent(SEL.mode)); }
    return; }
  try { sessionStorage.removeItem('rs_buildfail'); } catch (e) {}
  await left; GAME.exit = null;
} })();
// the last game's world, swept up before anything else is made (memory.js clearOut): as a game ends, and again behind the
// loading screen before the next one's built (then for 1.5s at most). As one ends it's done in the gaps, nobody waiting on it: the menus never stop for it. (window.__swept: whoever else wants to start on a clean page)
function sweepUp(ms = 0) { return (window.__swept = (ms ? new Promise(r => setTimeout(r, ms)) : Promise.resolve()).then(() => clearOut(renderer, [window.__lastScene, window.__lastStage], ms ? { ms: 8000, each: SAFARI ? 4 : 8, nap: 40, stop: () => GAME.busy } : {})).catch(() => -1)); }
// WHILE THEY'RE ON THE MENUS (the owner, 25 Dec: "everything spawns in before you even look at it"): what the game that's picked needs first comes before everybody else's
// models and the voices, straight after the menus' own pictures (js/ahead.js): the place's own things, its food, then its people, in the order runGame asks for them (and the place itself, when it's saved ready made: readymade.js, upAhead below). Somewhere else
// picked: that one's, once it's stayed picked for a second. (tests/firstgame.test.mjs, the 'menus' part)
// (what to get ready: what's picked. Or RACE A MATE, for somebody who played that last and hasn't picked anything since the page opened: the menus always open on the pub, and by the time they've found the race it's up. In a room it's whatever the host picks)
let RACED = (() => { try { return JSON.parse(localStorage.getItem('rs_menu') || '{}').mode === 'trolley'; } catch (e) { return false; } })(); const wanted = () => { const C = window.MenuCore, p = C && C.pick && !GAME.busy && !C.going() && !C.gone() && C.pick(), N = window.ronnieMP && window.ronnieMP.net; if (!p || !p.place) return null; if (RACED && (p.place !== 'pub' || p.mode !== 'everyone' || N && N.connected)) RACED = false; return RACED ? { place: 'shop', mode: 'trolley' } : p; };
let aheadOf = '', aheadSeen = ''; const menuFirst = window.__straight === false && !GAME.busy ? goFirst('this game', 30000) : null; async function gameAhead(now) {
  const p = wanted(); if (!p || !p.mode) return;
  const k = p.place + ' ' + p.mode; if (k !== aheadSeen && !now && !isRace(p.mode)) { aheadSeen = k; return; } if (k === aheadOf) return; aheadOf = aheadSeen = k;
  const M = window.ronnieMP, N = M && M.net, salad = p.mode === 'salad' || p.place === 'bowl', trolley = p.mode === 'trolley', fives = salad || trolley || p.mode === 'fives' || p.place === 'cage', folk = whoFor(salad ? 'salad' : fives && !trolley ? 'fives' : p.mode, p.place, { me: (N && N.char) || (M && M.char && M.char().id) || 'ronnie', room: N && N.connected ? [...N.players.values()].map(q => q.char).filter(Boolean) : [] });
  const first = goFirst('this game', 45000), quiet = goFirst('the people', 90000), theirs = [...folk.now, ...folk.then.slice(0, fives ? 10 : folk.some)]; sooner([...folk.now, ...folk.then].map(urlOf));
  try { if (trolley) { const R = haveReady(p.place, true), [F] = await Promise.all([getJs('trolley/index.js').then(m => m.ready(!!(KEPT && KEPT.kit))).catch(() => null), NEW_ITEMS && preloadItems(p.place), R && Promise.race([R.here, new Promise(r => setTimeout(r, 25000))])]); if (F) await F.rest; return; }      // (all the race is made of, side by side, so it can be put up behind the lobby: upAhead)
    if (fives) { await getJs(salad ? 'salad/index.js' : 'fives/index.js').then(m => m.ready()).catch(() => {}); return; } if (!NEW_ITEMS) return;  await preloadItems(p.place); { const R = KEEPS.has(p.place) && haveReady(p.place, true); if (R) await Promise.race([R.here, new Promise(r => setTimeout(r, 25000))]); } if (!sdMode(p.mode)) await preloadItems(p.place, [...JUNK_TYPES, ...FIRST_FOOD]); }
  finally { first(); bring(theirs); const t0 = performance.now(); (async () => { while (performance.now() - t0 < 50000 && !GAME.busy && aheadOf === k && !theirs.every(folkHere)) await new Promise(r => setTimeout(r, 200)); quiet(); })(); }
}
after('the title', 'the pages').then(() => { const go = (now) => gameAhead(now).catch(e => console.warn('ahead', e)); go(true); if (menuFirst && !aheadOf) menuFirst(); let n = 0; setInterval(() => { const p = wanted(); if (++n % 4 && !(p && isRace(p.mode))) return; go(); upTick(); }, 250, false); });      // (RACE A MATE's begun on as it's picked; anything else once it's stayed picked for a second)
const FIRST_FOOD = ['burger', 'pizza', 'doughnut', 'can', 'burger', 'doughnut', 'hotdog', 'fries', 'chicken', 'kebab', 'cookie', 'taco', 'pizza', 'burger'];      // (what a small place starts with)
// THE PLACE IS KEPT FROM ONE GAME TO THE NEXT (the owner, 25 Dec: "everything to happen instantly within 2.5 seconds"). Leaving a game ends it exactly as ever: its people, food, modes, sound,
// timers and hooks all go, and what it left in the place comes out again (js/madeplace.js putBack: the place is put back piece by piece as it was the moment it was made). The place itself stays,
// and PLAY in the same place walks straight back in. The making of it (makePlace, below runGame) was most of the wait. ONE at most; let go of when somewhere else is played, after KEEP_MS, when the
// page has been away for half a minute, when memory's short or the graphics have gone. Not for KICK ABOUT, ROCKET LEAGUE, the developer's rooms or a headset: those load as they always did, and so
// does anything this can't take on. window.__keepPlace = false: never (tests, a before-and-after); true: in developer mode too
const isMatch = (m) => m === 'fives' || m === 'salad' || m === 'trolley';      // (one match on at a time, run by its own index.js and held as director.fives: KICK ABOUT, ROCKET LEAGUE, RACE A MATE)
const isRace = (m) => m === 'trolley';
const KEEPS = new Set(['pub', 'shop', 'garden', 'bedroom', 'restaurant']), KEEP_MS = 240000; let KEPT = null, keptT = 0, heapT = 0, awayAt = 0;
const developing = () => { try { return !!window.__fakes || !!sessionStorage.getItem('rs_fakes') || (sessionStorage.getItem('rs_dev') === '1' && window.__keepPlace !== true); } catch (e) { return false; } };
const canKeep = () => window.__keepPlace !== false && !window.__glLost && !window.__needReload && !vrOn() && !(renderer && renderer.xr.isPresenting) && !developing(), keepable = (W) => !!(W.race ? W.kit : W.P) && canKeep();      // (kit: RACE A MATE's Lidl with the whole race got ready in it, js/trolley/index.js ahead. It's put by again as a game of it ends: park)
// (short of memory: what the page holds once the game that's just ended has been swept up, as the safety net reads it (__memNet, above))
function keepPlace(W) { dropPlace(); KEPT = W; clearTimeout(keptT); keptT = setTimeout(() => dropPlace('kept long enough'), KEEP_MS);
  clearTimeout(heapT); heapT = setTimeout(() => { const h = heapNow(); if (KEPT && h && Math.min(h, ...MEMNET.heaps.slice(-3)) > 520) dropPlace('memory ' + Math.round(h) + 'MB'); }, 15000); }
// (the one that's been kept, if it's where this game is and it's fit to be played in: otherwise it goes, before anything else is made)
function takePlace(SEL) {
  const W = KEPT; if (!W) return null; let why = W.place !== SEL.place ? 'somewhere else' : isRace(SEL.mode) !== !!W.race ? 'another Lidl' : isMatch(SEL.mode) && !W.race ? 'a match' : W.tier !== quality.buildTier() ? 'another quality' : !keepable(W) ? 'not now' : '';
  if (!why) try { const was = REVIVED.blank; revive(renderer, W.scene); if (REVIVED.blank !== was) why = 'something missing: ' + REVIVED.last; } catch (e) { why = String(e); }
  if (why) { dropPlace(why); return null; }
  KEPT = null; clearTimeout(keptT); clearTimeout(heapT); window.__placeKept = (window.__placeKept || 0) + 1; return W;
}
// (what's the place's, on the graphics chip: noted, made while it was being made, or in it now)
function placeOwn({ P, since, top, scene, also = [] }) {
  const now = new Set(); scene.traverse(o => { if (o.geometry) now.add(o.geometry); for (const m of [].concat(o.material || [])) if (m) { now.add(m); for (const k in m) if (m[k] && m[k].isTexture) now.add(m[k]); if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) now.add(v); } } });
  return (kind, x) => (x.id >= since[kind] && x.id < top[kind]) || now.has(x) || P.geos.has(x) || P.mats.has(x) || P.texs.has(x) || also.some(([a, b]) => x.id >= a[kind] && x.id < b[kind]);
}
// (gone: just as a game's own world goes when it ends)
function dropPlace(why) {
  const W = KEPT; if (!W) return; KEPT = null; clearTimeout(keptT); clearTimeout(heapT); if (/long enough|away|memory/.test(why || '')) UPS.rest = why; if (why) console.log('the place kept from the last game: gone (' + why + ')');
  try { if (W.kit) { const k = W.kit; W.kit = null; k.drop(); } letPlaceGo(W, [], [...W.rts], true); if (W.room.drop) W.room.drop(); forgetSigns(); if (!GAME.busy) GAME.clear = sweepUp(300); } catch (e) { console.warn('letting the place go', e); }
}
// THE PLACE PUT UP WHILE THEY'RE STILL IN THE MENUS (owner, 28 Dec: "Aim for 1 second or less", from PLAY to playing). One that's saved ready made (readymade.js) takes so little putting up that the one
// that's picked goes up in the lobby, in the gaps, as soon as its file's here: made, sent to the graphics chip, its shaders built, and kept as the last game's place is (KEPT, above), so PLAY walks straight
// in. Somewhere else picked, or played: it stops where it is and goes. PLAY before it's done: runGame waits for the making of it and does the rest itself. The same limits as a kept place (canKeep, KEEP_MS,
// away, memory), and once it's been let go of for one of those it isn't put up again until somebody touches the screen (never, for memory). An iPhone, whose memory can't be read, only has a second place put
// up on a fresh page. If the page is ever closed in the middle of it, it's not done again this visit. (window.__upStats: tests/upahead.test.mjs)
const UPS = window.__upStats = { n: 0, done: 0, off: 0, ms: 0, rest: '', bad: new Set() }; let UP = null, upSaw = '', upN = 0;
try { if (sessionStorage.getItem('rs_upping')) { sessionStorage.removeItem('rs_upping'); sessionStorage.setItem('rs_noup', '1'); } } catch (e) {}
document.addEventListener('pointerdown', () => { if (UPS.rest && !/memory/.test(UPS.rest)) UPS.rest = ''; }, { capture: true, passive: true });
function upTick() {
  const p = wanted(); if (!p || document.querySelector('#loadscreen.on') || isFirst('their car')) return; const race = isRace(p.mode); if (UP && (UP.place !== p.place || UP.race !== race)) UP.stop();      // (behind the loading screen and no game going: the phone closed one, and it's on its way back in. Nothing else gets in the way of that. Nor of somebody stood waiting for their car, js/garage3d.js)
  const k = p.place + (race ? ' race' : ''); if (k !== upSaw) { upSaw = k; upN = 0; if (!race) return; } if (++upN < 2 && !race || UP || UPS.rest || UPS.bad.has(k) || document.hidden || isMatch(p.mode) && !race || !KEEPS.has(p.place) || !isReady(p.place) || KEPT && KEPT.place === p.place && !!KEPT.race === race || !canKeep() || !inAlready(p.place)) return;
  if (!heapNow() && MEMNET.games && !MEMNET.places.has(p.place)) return; try { if (sessionStorage.getItem('rs_noup')) return; } catch (e) {}
  const R = haveReady(p.place, true); if (R && R.whole) upAhead(p.place, race).catch(e => console.warn('ahead', e));
}
async function upAhead(place, race = false) {
  let end = null, W = null, cam = null; const up = UP = { place, race, off: false, wanted: false, done: new Promise(r => { end = r; }), stop() { up.off = true; isIn('a walk-up'); if (cam) warmGone(W.scene, cam); }, want() { up.wanted = true; isIn('a walk-up'); if (cam) warmGone(W.scene, cam); } }, off = () => up.off || document.hidden, enough = () => off() || up.wanted && !race, t0 = performance.now(), step = window.__crashStep, mark = (k) => performance.mark('up: ' + k); mark('begun');
  UPS.n++; behind(true); try { sessionStorage.setItem('rs_upping', place); } catch (e) {}
  try {
    if (KEPT) dropPlace('somewhere else picked'); await GAME.clear; if (enough()) return; window.__crashStep = 'lobby: putting up the ' + place;
    if (!renderer) renderer = makeRenderer(); asNew(); renderer.domElement.style.display = 'none'; if (quality.PHONE) await squeezePics(renderer, newPictures().map(t => [[t], 'level']), () => !enough()); if (enough()) return; mark('its models\' pictures');
    W = await makePlace(place, off, race); mark('made'); const { scene, room, levelMeshes } = W; renderer.shadowMap.enabled = !!room.shadows; if (room.shadows) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    cam = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 40); cam.position.set(room.start.x, 1.6, room.start.z); cam.rotation.set(0, room.start.yaw || 0, 0);
    quality.attach({ renderer, scene, camera: cam, room }); quality.detach(); hideBehindWalls(renderer, scene, room, levelMeshes); letGoWalls(); if (race) W.rts = new Set([...renderer.__rtUsed].filter(rt => !W.rts0.has(rt))); else await noted(W); mark('noted');
    // (what's left, in the game's own order, and no further than PLAY: runGame goes on from wherever this got to)
    if (!enough() && quality.PHONE) { await squeezeLevel(renderer, levelMeshes, () => !enough()); if (!enough()) W.squeezed = true; mark('pictures small'); }
    if (race) { const F = await getJs('trolley/index.js').then(m => m.ready()); if (enough()) return; W.weather.begin(false, 'sunny', true); await W.weather.shaded; if (enough()) return; W.kit = await F.ahead({ scene, room, weather: W.weather, renderer, send: (how) => sendFresh(W, cam, off, how) }, off); mark('the race'); if (W.kit) { await noted(W); UPS.done++; } else if (!off()) throw new Error('the race'); return; }      // (the country, everybody's cars and the lot: PLAY goes straight to it. Wanted in the middle, it's finished off first)
    if (!enough()) await sendFresh(W, cam, enough); mark('sent'); if (!enough()) { releaseTextures(renderer, scene); releaseLevelCanvases(renderer); await foodsReady(foodFor(room)); if (!sdMode(window.MenuCore.pick().mode)) await foodPictures(enough); }      // (Search & Destroy clears it all away)
    mark('food');
    if (!enough()) await warmFirst(renderer, scene, cam); mark('shaders'); if (!enough()) UPS.done++;
  } catch (e) { if (!off()) { console.warn('the ' + place + ' put up ahead', e); UPS.bad.add(place + (race ? ' race' : '')); } up.off = true; }      // (one that can't be: not asked for over and over)
  finally { behind(false); if (cam) warmGone(W.scene, cam); UPS.ms = performance.now() - t0; if (off()) UPS.off++; if (W) { keepPlace(W); if (off()) dropPlace('not wanted any more'); } if (window.__crashStep === 'lobby: putting up the ' + place) window.__crashStep = step; try { sessionStorage.removeItem('rs_upping'); } catch (e) {} UP = null; end(); }
}
// (how a place is now, with nobody in it yet: how it's put back)
async function noted(W) { W.P = noteMade(W.scene, W.room); W.rts = new Set([...renderer.__rtUsed].filter(rt => !W.rts0.has(rt))); if (!W.top || W.race) W.top = idsNow(); if (late()) await breath(); }
// (the food's pictures: small and sent, as runGame has them by the time any of it's put out. What they've got to is on the pictures themselves)
async function foodPictures(stop) {
  const L = newPictures(); if (quality.PHONE) await squeezePics(renderer, L.map(t => [[t], 'level']), () => !stop());
  for (const t of L) { if (late()) await breath(); if (stop() || window.__glLost) return; if ((t.image.width || 0) * (t.image.height || 0) > 250000) { await settled(renderer, 4000); if (stop()) return; } if (!renderer.properties.get(t).__webglTexture) renderer.initTexture(t); }
}
const foodFor = (room) => [...(room.startFood || []), ...(room.big ? JUNK_TYPES : [])];
function letPlaceGo(W, more, rts, only = false) {
  const { scene } = W; warmGone(scene); lightGone(scene); window.__lastScene = new WeakRef(scene); window.__lastFree = freeGame([scene, ...more], rts, renderer, { place: W.top && ((kind, x) => x.id >= W.since[kind] && x.id < W.top[kind]), only });
  takeApart([scene]); scene.background = null; scene.environment = null; renderer.renderLists.dispose();
}
function takeApart(roots) { const all = []; for (const r of roots) if (r && r.traverse) r.traverse(x => all.push(x)); for (const x of all) x.removeFromParent(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { awayAt = performance.now(); setTimeout(() => { if (document.hidden && KEPT && performance.now() - awayAt > 29000) dropPlace('away'); }, 30000); } else if (KEPT && awayAt && performance.now() - awayAt > 30000) dropPlace('away'); });
async function runGame(SEL) {
const got = (k) => performance.mark('run: ' + k);      // (how far a load had got, for a test or a trace that finds it slow)
// (RACE A MATE on your own: its own first page is there as PLAY's pressed, and everything below goes on behind it: menu.js go, js/trolley/index.js front)
RACED = false; let FRONT = null; const tapped = !!(navigator.userActivation && navigator.userActivation.hasBeenActive), frontIn = window.__first ? window.__first.then(f => { FRONT = f; }) : null; window.__first = null;
if (UP) { if (UP.place === SEL.place && UP.race === isRace(SEL.mode) && (UP.race || !isMatch(SEL.mode))) UP.want(); else UP.stop(); await UP.done; }      // (being put up already: it's finished off, or stopped)
const kept = takePlace(SEL), saved = !kept && readyFor(SEL) ? haveReady(SEL.place) : null;
nobodyFirst();      // (the title's Ronnie, half made: nothing of the game's waits for him, breath.js)
// (KICK ABOUT: its code comes in while the people do, and none of the food, the plan of the place or the rest of a normal game is made for it)
// (ROCKET LEAGUE, js/salad/index.js, is held and treated just as KICK ABOUT is: a match with its own cars or people, camera and page. MATCH: whose files)
const saladOn = SEL.mode === 'salad' || SEL.place === 'bowl', trolleyOn = SEL.mode === 'trolley', MATCH = saladOn ? 'salad/index.js' : trolleyOn ? 'trolley/index.js' : 'fives/index.js', fivesOn = saladOn || trolleyOn || SEL.mode === 'fives' || SEL.place === 'cage'; let FIVES = null;
const R0 = window.ronnieMP && window.ronnieMP.net, folk = whoFor(saladOn ? 'salad' : fivesOn && !trolleyOn ? 'fives' : SEL.mode, SEL.place, { me: (R0 && R0.char) || (window.ronnieMP && window.ronnieMP.char().id) || 'ronnie', room: R0 && R0.connected ? [...R0.players.values()].map(p => p.char).filter(Boolean) : [] }), t0Folk = performance.now();
let firstFood = null; const theirs = goFirst('this game', trolleyOn ? 1e8 : 20000), quiet = goFirst('the people', trolleyOn ? 1e8 : 90000); sooner([...folk.now, ...folk.then].map(urlOf)); FOLK.small = BIG.small = null; BIG.lean = quality.PHONE;      // (RACE A MATE: nobody's own body and no voices, 60 MB the race hasn't a use for, till it's over: exitGame)
 const fivesIn = fivesOn ? getJs(MATCH).then(m => m.ready(!!(kept && kept.kit))).then(m => { FIVES = m; }).catch(e => { console.error('fives', e); }) : null;
// ...and make sure everyone's actually arrived before the game starts (so nobody's invisible)
{ const st = document.getElementById('status'); let done = false;
  setTimeout(() => { if (!done && st) st.textContent = 'Getting the squad ready…'; }, 400);
  window.__ls && window.__ls('squad');
  if (sdMode(SEL.mode)) setTimeout(() => (SEL.mode === 'snd' ? gunsAhead(firstGuns()) : gunsInOrder(GG_STEPS)), 0);      // (Search & Destroy's guns and their pictures: made a gun at a time while the level comes in)
  newWant.food = !sdMode(SEL.mode) && !fivesOn; const newItems = NEW_ITEMS && (!fivesOn || trolleyOn) ? preloadItems(SEL.place) : null; firstFood = newItems && !fivesOn && newItems.then(() => preloadItems(SEL.place, [...JUNK_TYPES, ...FIRST_FOOD])); const inA = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
  // ONE LOT AFTER ANOTHER (js/breath.js, js/latecomers.js), or they all share a phone's line: the place's own things, its food, then this game's people, those it
  // can't start without first, then everybody else and the voices. The place is begun as soon as its own things are here, and the rest comes while it's made
  if (NEW_ITEMS) await inA(newItems, 15000);      // (the new item models a place shows from the start, when they're on: newitems.js)
  if (fivesIn) await inA(fivesIn, 15000);
  const go = () => { if (trolleyOn) return; theirs(); bring([...folk.now, ...folk.then]); }; if (firstFood) { firstFood.then(go); await inA(firstFood, 500); } else go();
  if (folk.all) await inA(MODEL_LOAD, 25000); else await whileQuick(kept ? folk.now : [...folk.now, ...folk.then]); done = true;      // (the place is up already: nobody's got on with while they come, so only for those it can't start without)
  // (the place is built in one go next: tick the step and let it be drawn first. The loading animations keep going
  // while it builds; in the headset the page's frames are paused, so don't wait long for one)
  if (GAME.n > 1) { window.__crashStep = 'loading: clearing up'; window.__crashBeat && window.__crashBeat(); }
  const crew = kept || saved ? null : takeOn();      // (the workers for the level's sums, ready by the time they're wanted: crew.js. Not for a place that's saved ready made: they've been done)
  got('models'); await GAME.clear; window.__sweptIn = kept ? 0 : await sweepUp(); await crew;      // (the last game's: gone before this one's made. With the place kept there's only its people and food to go, and nothing big to make: they go in the gaps)
  if (window.__ls) { window.__ls('place'); await new Promise(r => { let d = false; const go = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 60); }); } }

// ---------------- renderer / scene ----------------
// (a device or browser that can't do 3D at all: say so on the loading screen, instead of LOADING for ever)
if (!renderer) renderer = makeRenderer();      // (made the first time a game starts, then kept for every game after: makeRenderer, after runGame)
asNew(); renderer.domElement.style.display = '';
got('cleared'); if (quality.PHONE) await squeezeFolk(renderer, folkPictures()); got('people\'s pictures');      // (everybody's skin and surface detail, a quarter of the size on the chip and their spare copies gone, before the place is built on top: astc.js. A computer keeps its big ones)
goFirst('the place', 60000);      // (whoever's file comes from here on is unpacked when it's made: ragdoll.js)
if (quality.PHONE) { FOLK.small = () => squeezeFolk(renderer, folkPictures()); BIG.small = (pics) => squeezeFolk(renderer, pics); smallPacks(); }      // (and made small as they come, till this game ends)
let picMs = performance.now(); if (quality.PHONE && NEW_ITEMS) await squeezePics(renderer, newPictures().map(t => [[t], 'level'])); picMs = performance.now() - picMs;      // (and the new objects' pictures: newitems.js)
{ const B = document.body.classList, on = ['fives', 'trolley', 'fives-scr'].filter(c => B.contains(c)); B.remove(...on); window.__life.begin(); B.add(...on); }      // (RACE A MATE's first page may be up already: how the page looks with that on it isn't how it's put back.)  (from here on, whatever this game hooks onto the page is noted, and taken off when it ends)
GAME.xr = xrSnap(renderer);      // (and on the renderer's VR parts, which outlast it too: xrRestore when it ends)

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 40);
camera.position.set(0, 1.6, 0);
// What the room says while the place is made is kept for the game (net.js hold), let go at the very end of runGame. Nothing between here and there may start anything (a timer, a model)
// that leans on what's made further down
const heldNet = window.ronnieMP && window.ronnieMP.net; if (heldNet) heldNet.hold();
// THE PLACE: the one the last game here was played in, as it was made (keepPlace), or made now (makePlace)
got('things\' pictures'); const W = kept || await makePlace(SEL.place, null, trolleyOn), { scene, room, tvShows, weather, learnShader, levelMeshes } = W; if (kept) markGame();
FLOOR.at = room.floorAt || null;
renderer.shadowMap.enabled = !!room.shadows; if (room.shadows) renderer.shadowMap.type = THREE.PCFSoftShadowMap;      // sunny places get real sun shadows
const photos = () => room.familyPhotos && !W.photos && setTimeout(() => getJs('portraits.js').then(m => m.paintPhotos(renderer, room.familyPhotos)).then(() => { W.photos = true; }).catch(e => console.warn('photos', e)), 400);   // family photos from the models
quality.attach({ renderer, scene, camera, room }, !!kept);      // (the tier's picture, shadows and detail: quality.js)
if (kept) wallsAgain(room); else hideBehindWalls(renderer, scene, room, levelMeshes);      // (what's behind a wall, or out of the picture, isn't drawn: levels/walls.js)
if (!kept && room.warm) await room.warm(renderer, scene, camera);      // (a place that puts itself on the chip a piece at a time, every shader made: levels/cage.js)
if (!kept && KEEPS.has(SEL.place) && !fivesOn) await noted(W);
if (window.__onMade) window.__onMade(scene, room);      // (the place is made, and nobody's in it yet: tests)
weather.begin(!!(heldNet && heldNet.connected && !heldNet.host), trolleyOn ? 'sunny' : null);      // (this game's sky: rolled here, or the host's: weather.js)
await weather.shaded;      // (and its sun's shadows drawn, before anybody's in it: sunlight.js)
// (RACE A MATE, and it wasn't got ready behind the lobby: all of it now, in one go)
let KIT = W.kit || null; W.kit = null; if (trolleyOn && !KIT) { await fivesIn; if (quality.PHONE && !W.squeezed) { await squeezeLevel(renderer, levelMeshes, () => true); W.squeezed = true; } got('the race'); if (FIVES) KIT = await FIVES.ahead({ scene, room, weather, renderer, send: (how) => sendFresh(W, camera, () => false, how) }).catch(e => { console.warn('the race ahead', e); return null; }); if (KIT) await noted(W); }
room.camera = camera;              // (the level's light pool follows whoever's looking)
if (late()) await breath();
got('place'); const player = new Player(renderer, scene, camera); if (late()) await breath();
fpArms.attach(camera, renderer, scene);
player.rig.position.set(room.start.x, 0, room.start.z);
player.rig.rotation.y = room.start.yaw;
const items = new ItemManager(scene, room);
let warmGen = 0;      // (the warm-ups asked for, the last one's the one that counts: warmAll, below)
{ const before = scene.onBeforeRender; scene.onBeforeRender = function (r, sc, cam, ...a) { if (before) before.call(this, r, sc, cam, ...a); try { items.syncDraw(cam); } catch (e) { console.warn('food draw', e); } }; }      // (all the food drawn a shape at a time: foods.js syncDraw)
{ const t0 = performance.now(), n = items.densify(); console.log('food spots', room.spawns.length, '(+' + n + ')', Math.round(performance.now() - t0) + 'ms'); }
if (late()) await breath();
player.items = items;
for (const gm of room.games || []) gm.attach(items, player);     // darts, table tennis... (words hooked up below)
const physics = createPhysics(room); if (late()) await breath();
const tommy = new Tommy(scene, room, physics);
player.setPhysics(physics);
const cast = [tommy];          // Tommy + whichever squad members the mode brings
player.cast = cast;
player.onWhiff = (who, at) => whiff(who, at);
player.room = room;
const crumbs = new Crumbs(scene);
const sauce = new Sauce(scene);      // (sauce drops off a bite, splats where they land: fx.js)
const puffs = new Puffs(scene);      // (dust, hit puffs and sparkles: one pooled draw, fx.js)
{ const _fp = new THREE.Vector3(); Gait.onLand = (x, y, z, k) => puffs.emit('dust', _fp.set(x, y + 0.03, z), k > 1.4 ? 3 : 2); }
const words = new Words(scene); words.camera = camera; words.under = () => { const f = director.fives; if (!f || !f.hud || !f.hud.head) return 0; if (f.replay) return -1; f.wordT = f.t; return f.hud.head; };      // (so words can keep out of each other's way on the screen)
// someone appearing in front of you for an attack: a puff where they were, a puff where they land, a zap
Character.onBlink = (from, to) => { try { const W = ['#ffffff', '#d8e4ff', '#b8ffb0', '#f0b440']; crumbs.burst(from.clone().setY(1.0), W, 26, 1.4); crumbs.burst(to.clone().setY(1.0), W, 34, 1.6); sfx('blink', to, 0.7);
  words.show('POOF!', to.clone().setY(2.1), '#ffffff', 0.16, 0.7); } catch (e) {} };
// (where an attacker mustn't appear: on top of a player. character.js blinkTo)
// personal space (bodyspace.js): your head's pushed out of everyone else's body (player.js clampHead), not while you're
// held for an attack, thrown, lying down or on a date (you're put where you are)
player.bodyPush = (x, y, z, r) => (player.locked || player.throwAnim || player.lyingDown || director.date) ? null : bodyPush(x, y, z, r, Character.ALL, selfBody && selfBody.c);
Character.crowd = () => { const out = [player.head]; try { for (const p of net.players.values()) if (p.avatar && p.avatar.headPos) out.push(p.avatar.headPos()); } catch (e) {} return out; };
// (an attack on you holds you still (player.js lockOn): your own emote stops, there and then, on everyone's game)
player.onLock = () => { const E = selfBody && selfBody.emote; if (E && E.active) { E.stop(); selfBody.emo0 = null; net.send({ t: 'emote', x: 1 }); } };
for (const gm of room.games || []) gm.words = words;
const attackFx = new AttackFX(scene, camera, player);
const tint = new Tint(camera);
const foodDetail = new FoodDetail(scene);
juice.init({ camera, scene, rects: () => noteRects(), player, renderer, crumbs, puffs, sauce, words, fx: attackFx, solo: () => { try { return !mp.on && player.flatMode; } catch (e) { return false; } } });

// ---------------- game state ----------------
sfxOff(...soundsOff(SEL.mode));      // (before the food goes out below: each bit of it asks for its own bites. audio.js)
setAmbience(SEL.place, () => ambience.own() === 'lidl');   // (Lidl's tannoy, heard in the shop) starts as soon as sound is allowed (first tap)
startAmbience(room, room.placeId, () => player.head);      // each area's background recordings, crossfading as you walk about (ambience.js)
const G = {
  bulk: 0, stage: 0, eaten: 0, swats: 0,
  locoT: 0, stoutT: 0, gagT: 0, lastBite: -1, lastEatLine: -10, lastLand: 0,
  scaleFrom: 1, scaleTo: 1, scaleT: 1,
  wristDirty: true, wristT: 0, fps: 72, fpsFrames: 0, fpsT: 0,
};
const clock = new THREE.Clock();
let time = 0;

// food never appears right next to a player (you, or anyone in the room)
items.viewer = player.head;   // (food outlines show near you)
items.avoid = () => { const out = [player.head]; try { for (const p of net.players.values()) if (p.pose && p.pose.h) out.push({ x: p.pose.h[0], z: p.pose.h[2] }); } catch (e) {} return out; };   // (net isn't set up yet while the first food goes out)
// starting food: one of each on the snack station, more around the room
got('player'); if (firstFood) { await Promise.race([firstFood, new Promise(r => setTimeout(r, 15000))]); if (quality.PHONE && picMs < 3800) await squeezePics(renderer, newPictures().map(t => [[t], 'level']), undefined, 4000 - picMs); }      // (the food's own models, asked for after the place's: here before any of it's put out, their pictures made small like the rest, in what's left of the same four seconds)
if (fivesIn) await fivesIn; else await foodsReady(foodFor(room));      // (their shapes first, a food at a time)
if (!fivesOn) for (const t of room.startFood || []) { if (late()) await breath(); items.spawn(t, items.freeSpawn()); }
// special things placed by the level (the poop in the Oysterfleet toilet)
const placeExtras = () => (room.extraItems || []).forEach(e => { if (items.items.some(i => i.type === e.type && !i.dead)) return; const it = items.spawn(e.type, e.pos); it.spawnScale = 1; it.obj.scale.setScalar(1); });
if (!fivesOn) placeExtras();
// fruit machines pay out in food: a little burst of it, flying out of the tray at you
room.onPayout = (m) => {
  sfx('jackpot', m.front, 1); words.show('JACKPOT!', m.front.clone().add({ x: 0, y: 0.7, z: 0 }), '#f0b440', 0.22, 1.4);
  for (let i = 0; i < 4; i++) setTimeout(() => {
    const dir = _a.set(player.head.x - m.tray.x, 0, player.head.z - m.tray.z).normalize();
    const it = items.spawn(i % 2 ? m.win.food : pickJunk(), m.tray.clone(), new THREE.Vector3(dir.x * 2.2 + (Math.random() - 0.5) * 0.8, 2.2 + Math.random(), dir.z * 2.2 + (Math.random() - 0.5) * 0.8));
    it.spawnScale = 1; it.obj.scale.setScalar(1); sfx('coin', m.tray, 0.8);
  }, 150 + i * 160);
};
// big places: loads more food, every kind, and it keeps topping up
if (fivesOn) { items.minFood = 0; items.topUpEvery = 1e9; }      // (KICK ABOUT: no food about, its own scran comes over the fence)
else if (room.big) {
  // spread round every table, counter and bench in the place (each spot used once before any doubles up)
  const spots = room.spawns.slice().sort(() => Math.random() - 0.5);
  items.topUpEvery = 0.4;
  for (let i = 0; i < 140; i++) { if (late()) await breath(); items.spawn(JUNK_TYPES[i % JUNK_TYPES.length], i < spots.length && items.items.every(it => it.pos.distanceToSquared(spots[i]) > 0.3 * 0.3) ? spots[i] : items.freeSpawn()); }
  items.respawnDelay = 1.5;
  items.minFood = 150;
  // (the new item models, when they're on: drinks on the pub's tables, a mix of every can, bottle and pint: newitems.js)
  if (NEW_ITEMS && SEL.place === 'pub') { const D = ['can', 'can', 'beer', 'cider', 'pint', 'lager', 'lager', 'crushed']; for (let i = 0; i < 24; i++) items.spawn(D[i % D.length], items.freeSpawn()); }
}
else {
  [['burger', 0], ['pizza', 1], ['doughnut', 2], ['can', 3]].forEach(([t, i]) => items.spawn(t, room.spawns[i]));
  FIRST_FOOD.forEach(t => items.spawn(t, items.freeSpawn()));
}

// everybody it can't start without, and whoever's come while the place was made (latecomers.js folkIn); then the voices, once this game's people have the line no longer
got('food'); isIn('the place'); await folkIn(folk, Math.max(performance.now() + 6000, t0Folk + 40000)); if (folk.some || (fivesOn && !saladOn && !trolleyOn)) folkIn({ now: folk.now, then: folk.then, some: fivesOn ? 10 : 99 }, performance.now() + 60000).then(quiet); else quiet();
got('people'); if (late()) await breath();      // (the last turn: from here to the end of runGame in one go)
if (sdMode(SEL.mode)) after('the people').then(() => { if (!gone) tommy.load(); }); else if (!fivesOn) tommy.load(); photos();      // (he's not in Search & Destroy: after everybody who is)

// ---------------- events ----------------
// a chair picked up: the space it stood in is free again
room.takenBlocker = (b) => { physics.removeBox(b.x0, b.x1, b.z0, b.z1); const i = room.blockers.indexOf(b); if (i >= 0) room.blockers.splice(i, 1); };
room.backBlocker = (b) => { if (room.blockers.includes(b)) return; room.blockers.push(b); physics.addBox(b.x0, b.x1, b.z0, b.z1, b.y1); };
// A NEW GAME IN THE SAME PLACE (GAME MODE, RESTART ROUND) finds the place as it was made: the chairs, the bottles and the shop's displays that were picked up are back where
// they stood, the mess in the garden too, and a smashed telly's mended. They used to stay as the last game left them, and a chair thrown about was gone for good after Search & Destroy
function tidyPlace() {
  for (const k of ['dormant', 'clutter']) if (room[k] && room[k].putBack) try { room[k].putBack(items); } catch (e) { console.warn('tidy ' + k, e); }
  for (const tv of room.tvs || []) if (tv.broken && tv.whole) { const m = tv.label.material, crack = m.map; m.map = tv.whole; tv.whole = null; tv.broken = false; m.needsUpdate = true; if (crack) crack.dispose(); }
}
// a telly hit by something thrown: the screen cracks and goes dark, glass sprays out, a shower of sparks
items.onTvSmash = (tv, p, u, v) => { track('tvs');
  sfx('smash', p, 1);
  const c = document.createElement('canvas'); c.width = 256; c.height = 144; const g = c.getContext('2d');
  g.fillStyle = '#060708'; g.fillRect(0, 0, 256, 144);
  for (let i = 0; i < 7; i++) { g.fillStyle = ['#ff2a6a', '#2affd4', '#f0b440', '#3a6aff'][i % 4]; g.globalAlpha = 0.5; g.fillRect(Math.random() * 256, 0, 2 + Math.random() * 4, 144); }   // dead pixel lines
  g.globalAlpha = 1;
  const hx = THREE.MathUtils.clamp(u, 0.05, 0.95) * 256, hy = (1 - THREE.MathUtils.clamp(v, 0.05, 0.95)) * 144;
  g.strokeStyle = 'rgba(230,240,255,0.85)'; g.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + Math.random() * 0.3; let x = hx, y = hy; g.beginPath(); g.moveTo(x, y);
    for (let s2 = 0; s2 < 6; s2++) { x += Math.cos(a + (Math.random() - 0.5) * 0.6) * (14 + Math.random() * 20); y += Math.sin(a + (Math.random() - 0.5) * 0.6) * (14 + Math.random() * 20); g.lineTo(x, y); } g.stroke(); }
  for (let r = 8; r < 70; r += 14 + Math.random() * 10) { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, rr = r * (0.8 + Math.random() * 0.4); i ? g.lineTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr) : g.moveTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr); } g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(hx, hy, 5, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  tv.whole = tv.whole || tv.label.material.map; tv.label.material.map = t; tv.label.material.needsUpdate = true;      // (whole: put back by the next game here, tidyPlace)
  const out = p.clone().addScaledVector(tv.n, 1.2); out.y -= 0.6;
  attackFx.spray(p, out, 0xdfeff8, 14); attackFx.spray(p, p.clone().addScaledVector(tv.n, 0.8).setY(p.y + 0.3), 0xffd060, 10);
  words.show('SMASH!', p.clone().addScaledVector(tv.n, 0.3), '#ffffff', 0.12, 1.4);
  G.tvsSmashed = (G.tvsSmashed || 0) + 1; director.onTvSmash && director.onTvSmash(tv); if (typeof tvs !== 'undefined') tvs.smashed();
};
items.onLand = (it, speed) => {
  if (time - G.lastLand < 0.08) return;
  G.lastLand = time;
  // what it's made of decides what it sounds like landing (a full drink sloshes; a glass hitting hard shatters)
  const d = it.def, v = Math.min(1, speed / 4), glassy = /pint|glass|wine|beer|cider|spirit/.test(it.type) || !!d.lager;      // (lager: the new pints, newitems.js)
  if (glassy && speed > 6.5) sfx('shatter', it.pos, v);
  else if (d.drink && !it.empty && speed > 2.5) { sfx(glassy ? 'hit_glass' : it.type === 'can' || d.crushed ? 'can' : 'hit_plastic', it.pos, v); sfx('slosh', it.pos, v * 0.8); }
  else sfx(it.type === 'can' || d.crushed ? 'can' : glassy ? 'hit_glass' : it.type === 'mug' ? 'hit_ceramic' : d.chair ? 'hit_wood' : d.mag || d.bag || d.mat ? 'hit_cardboard' : d.condiment || it.type === 'cup' || it.type === 'soft' ? 'hit_plastic' : d.prop ? 'hit_metal' : 'hit_soft', it.pos, v);
};
// PHYSICS FEEL: a hard landing kicks up a little puff of dust ; a heavy one right by you jolts the view
{ const _land = items.onLand;
  items.onLand = (it, speed) => { _land(it, speed);
    if (speed > 3.2) { const at = it.pos.clone(); at.y = Math.max(0.02, at.y - it.radius * 0.8);
      puffs.emit(speed > 6 ? 'hit' : 'dust', at, Math.min(8, 2 + Math.round(speed * 0.8)));
      if ((it.def.mass || 0) >= 1 && it.pos.distanceTo(player.head) < 3) player.shake(Math.min(0.8, speed / 8)); } }; }
items.onSpawn = () => sfx('spawn', null, 0.15);
player.onGrab = (it, h) => {
  // Supermarket Sweep: straight into the trolley
  if (director.running && director.mode === 'sweep' && !it.incoming && !it.def.prop) { const h = it.heldBy; if (h) h.held = null; it.heldBy = null; director.sweepGrab(it); return; }
  sfx('pickup', it.pos, 0.3); juice.pop(it.pos, 'pickup', [0xffffff, 0xffe066, 0xfff4c0], 10, false);      // (a little sparkle as it comes into your hand)
  if (it.def.bag && !it.opened) { bagOpen.start(it, h); return; }      // (a Lidl bag: up in front of you, open, gone: bagopen.js)
  if (it.incoming) {
    words.show('CAUGHT!', it.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), '#a8d08d', 0.22);
    if (it.foodPass) { director.onCaught(); it.thrower && setTimeout(() => it.thrower.say('caught', 4), 400); }
    it.incoming = false;
  }
};
// Lidl bags: pick one up and it comes up in front of you, opens and what's in it comes out; then it's gone (bagopen.js).
// The card that says what was in it, in the middle of the screen as the bag goes (on a phone or a computer; a headset's
// shown it in the air): not over an attack card (that's in the middle too)
const bagOpen = new BagOpener({ player, items, scene, crumbs, words,
  quiet: () => !!attackFx.cardShowing,
  card(found) {
    const el = document.getElementById('bagreveal'); if (!el) return;
    el.innerHTML = `<div class="bagbox" id="bagbox"><div class="bagtitle">IN THE BAG...</div><div class="bagfound">${found.map((t, i) => `<div class="bf" style="animation-delay:${0.12 + i * 0.12}s"><b>${BAG_FOOD[t]}</b><i>${FOODS[t].label}</i></div>`).join('')}</div></div>`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(bagOpen.cardT); bagOpen.cardT = setTimeout(() => el.classList.remove('show'), 2400 + found.length * 160);
  } });
// you can only hold one thing at a time
function holdingMsg(it) { const n = (it.def.label || it.type).replace(/^Bottle off the back bar$/, 'bottle').toLowerCase(), a = /^[aeiou]/.test(n) ? 'an' : 'a';
  const t = `You're already holding ${/s$/.test(n) && !/ss$/.test(n) ? 'some' : a} ${n}!`; touch.hint(t); words.show(t.toUpperCase(), player.head.clone().addScaledVector(player.fwd, 0.8).add({ x: 0, y: -0.15, z: 0 }), '#f0b440', 0.07 * player.scale, 1.4); }
player.onBlocked = (it) => holdingMsg(it);
player.onRelease = (it, h, sp) => { if (sp > 1.2 || h && h.isFlat) track('throws'); if (sp > 2.5) sfx('throw', it.pos, Math.min(1, sp / 6)); if (sp > 1.2) try { mp.swing(h && h.handedness === 'left' ? 'L' : 'R', 'throw'); } catch (e) {} };

// anyone throwing anything at Ronnie
function onThrow(start, vel, type, who, spec) {
  const b = items.spawn(type, start, vel);
  b.incoming = true; b.thrower = who; b.foodPass = !!(spec && spec.food); b.temp = !b.foodPass || true;
  b.spin.set(6, 3, 2);
  return b;
}
tommy.onThrow = onThrow;
tommy.onTrip = (t) => director.stun(t, 'tommy');
tommy.onTripAnnounce = (t) => director.announce(t, 'trip');
tommy.cardUp = () => !!(attackFx && attackFx.cardT >= 0);      // (his throw waits till the attack card's gone)
tommy.canTrip = () => director.canAttack(tommy, 'trip');   // he waits his turn like everyone else

const SNACK_SFX = { burger: 'chomp', pizza: 'chomp', doughnut: 'squish', hotdog: 'munch', fries: 'crunch', kebab: 'chomp', chicken: 'crunch', taco: 'crunch', crisps: 'crunch', choc: 'snap', cookie: 'crunch', icecream: 'lick', sausageroll: 'munch', croissant: 'munch', baguette: 'munch', muffin: 'squish', painchoc: 'munch', swirl: 'lick', icedbun: 'squish', pretzel: 'crunch', nuggets: 'crunch', pasty: 'munch', onionrings: 'crunch', burrito: 'munch', waffle: 'crunch', pancakes: 'squish', churros: 'crunch', cupcake: 'squish'};
const SNACK_WORD = { burger: ['CHOMP!', 'MUNCH!', 'NOM!'], pizza: ['CRUNCH!', 'MUNCH!'], doughnut: ['SQUISH!', 'NOM NOM!'],
  hotdog: ['CHOMP!', 'DOG DOWN!'], fries: ['CRUNCH!', 'CHIPPY!'], kebab: ['DONER!', 'CHOMP!', '3AM VIBES!'], chicken: ['CRUNCH!', 'FINGER LICKIN!'], taco: ['CRUNCH!', 'TACO TIME!'],
  crisps: ['CRUNCH!', 'RUSTLE!'], choc: ['SNAP!', 'NOM!'], cookie: ['CRUNCH!', 'NOM!'], icecream: ['BRAIN FREEZE!', 'SLURP!'], sausageroll: ['FLAKY!', 'CHOMP!'],
  croissant: ['FLAKY!', 'OUI OUI!'], baguette: ['CRUNCH!', 'OH LA LA!'], muffin: ['SQUISH!', 'CHOC!'], painchoc: ['FLAKY!', 'MAGNIFIQUE!'], swirl: ['SWIRL!', 'NOM!'], icedbun: ['STICKY!', 'NOM!'], pretzel: ['TWISTED!', 'CRUNCH!'],
  nuggets: ['NUGGIES!', 'CRUNCH!'], pasty: ['PROPER PASTY!', 'CHOMP!'], onionrings: ['RING RING!', 'CRUNCH!'], burrito: ['BURRITO!', 'CHOMP!'], waffle: ['WAFFLE!', 'CRUNCH!'],
  pancakes: ['STACKED!', 'SYRUPY!'], churros: ['OLE!', 'CRUNCH!'], cupcake: ['SQUISH!', 'SPRINKLES!'] };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion();
const SAUCE = [0xd32f2f, 0xb71c1c, 0xffc107, 0xffffff];      // (a thrown food's splash: ketchup, mustard, mayo)

// ---------------- eat meter feedback: every bite punches the meter, a "+N" floats up from your mouth, quick bites in
// a row build a COMBO (its own rising sound, a badge with a draining timer on the meter, bigger and brighter the
// higher it goes), and the bar slides up to its new level instead of jumping
const COMBO_GAP = 2.4, COMBO_TIERS = [[2, '#a8d08d', 'COMBO'], [4, '#00e5ff', 'NICE'], [7, '#f0b440', 'GREEDY'], [11, '#ff9a1f', 'UNSTOPPABLE'], [16, '#ff3b8b', 'BOTTOMLESS'], [25, '#c77dff', 'LEGENDARY']];
const CHARGE_GOLD = 4, CHARGE_FIRE = 8, CHARGE_COL = ['#ffffff', '#ffb300', '#ff4500'], CHARGE_SPARK = [null, [0xffd400, 0xffb300, 0xffffff], [0xff4500, 0xffb300, 0xffe066, 0xff1f00]];
function comboTier(n) { let t = null; for (const x of COMBO_TIERS) if (n >= x[0]) t = x; return t; }
function eatFeedback(amount) {
  G.combo = time - (G.comboAt ?? -99) < COMBO_GAP ? (G.combo || 0) + 1 : 1; G.comboAt = time; G.bestCombo = Math.max(G.bestCombo || 0, G.combo);
  player.wristKick(0.16 + Math.min(0.14, G.combo * 0.012));
  const up = _b.copy(player.mouth).addScaledVector(player.fwd, 0.35 * player.scale).add({ x: 0.06 * player.scale, y: 0.09 * player.scale, z: 0 });
  // (the bites charge up: white, then gold, then FIRE; reaching fire bursts and kicks)
  const charge = G.combo >= CHARGE_FIRE ? 2 : G.combo >= CHARGE_GOLD ? 1 : 0;
  words.show('+' + Math.max(1, Math.round(amount)), up, CHARGE_COL[charge], (0.075 + charge * 0.012) * player.scale, 0.9, 'eatN', 'pop');
  if (G.combo === CHARGE_FIRE) { juice.pop(null, 'fire'); juice.shake(0.3, 'fire'); sfx('combo_fire', null, 0.8); }
  else if (G.combo === CHARGE_GOLD) juice.pop(null, 'gold');
  const tier = comboTier(G.combo);
  if (tier) { sfx('combo', null, 0.5 + Math.min(0.5, G.combo * 0.04));
    if (G.combo === tier[0] || G.combo % 5 === 0) words.show(`x${G.combo} ${tier[2]}!`, _c.copy(player.head).addScaledVector(player.fwd, 0.9 * player.scale).add({ x: 0, y: 0.18 * player.scale, z: 0 }), tier[1], (0.11 + Math.min(0.08, G.combo * 0.004)) * player.scale, 1.1, 'combo'); }
  G.wristDirty = true;
}
function addBulk(n) {
  G.bulk = Math.max(STAGES[G.stage].bulk, G.bulk + n);
  while (G.stage < STAGES.length - 1 && G.bulk >= STAGES[G.stage + 1].bulk) stageUp();
  G.wristDirty = true;
}

function bite(it, hand) {
  if (time - G.lastBite < TUNING.biteCooldown) return;
  G.lastBite = time;
  if (!player.canEat) {          // on a diet / fizzed up / flat on the floor
    words.show(player.fx.noEat > 0 ? 'NOT ALLOWED!' : 'CAN\'T!', _b.copy(player.head).addScaledVector(player.fwd, 0.7 * player.scale), '#ff5252', 0.1 * player.scale, 0.8);
    return;
  }
  const fx = _a.copy(player.mouth).addScaledVector(player.fwd, 0.12 * player.scale);
  if (it.def.prop) { words.show(toYou(it.def.leftover ? 'THAT\'S RUBBISH, RON' : it.def.dart ? 'THAT\'S A DART, RON' : it.def.mag ? 'THAT\'S A MAGAZINE, RON' : it.def.bag ? 'THAT\'S A BAG, RON' : 'THAT\'S A BAT, RON'), _b.copy(player.head).addScaledVector(player.fwd, 0.7 * player.scale), '#ff5252', 0.08 * player.scale, 1); return; }
  if (it.def.veg) { gag(it); return; }
  if (it.def.poop) { poopOver(it); return; }
  it.setBites(it.bitesLeft - 1);      // (a real bite out of it: foods.js)
  if (it.nid && mp.on && !mp.host && it.bitesLeft > 0) net.send({ t: 'bite', nid: it.nid, left: it.bitesLeft });
  sfx(SNACK_SFX[it.type] || 'chomp', fx, 1, 'bite_' + it.type);
  juice.sauce(fx, it.type, player.fwd);      // (and its sauce, if it has one)
  const w = SNACK_WORD[it.type] || SNACK_WORD.burger;      // (every food says something, even ones without their own words: a missing one stopped the game)
  words.show(w[Math.floor(Math.random() * w.length)], _b.copy(player.head).addScaledVector(player.fwd, 0.7 * player.scale).add({ x: 0, y: 0.05, z: 0 }), '#f0b440', 0.12 * player.scale, 1.0, 'eat');
  hand && hand.pulse(0.9, 70);
  const amount = (it.def.bulk / it.def.bites) * bulkMul();
  addBulk(amount);
  eatFeedback(amount);
  track('bites'); if (it.def.drink) track('drinks'); trackMax('combo', G.combo);      // (the end-of-game awards)
  director.onAte(it, amount);
  if (it.bitesLeft <= 0) {
    setTimeout(() => sfx('gulp', null, 1), 220);
    for (const h of player.hands) if (h.held === it) h.held = null; if (player.flatHolder && player.flatHolder.held === it) player.flatHolder.held = null;      // (all gone: empty hand)
    items.remove(it);
    if (!it.foodPass && !it.fromClutter && !room.big) items.queueRespawn(it.type);     // (big places top themselves up, away from everyone)
    G.eaten++;
    director.onFinished(it);
    if (time - G.lastEatLine > 7 && Math.random() < 0.6) { G.lastEatLine = time; setTimeout(() => tommy.say('eat'), 700); }
  } else {
    it.obj.scale.setScalar(it.eatScale);
  }
  juice.bite(it, kcalOf(it) * amount / (it.def.bulk || 1), null, G.combo, it.bitesLeft <= 0);      // (the chomp, the phone's big crumbs, the KCAL sticker)
}

function bulkMul() { return (G.locoT > 0 ? TUNING.locoMultiplier : 1) * (G.stoutT > 0 ? 2 : 1) * (powerups ? powerups.mul() : 1); }

// HOOVER MODE: a bit of food sucked into the mouth, all of it in one go
function hooverEat(it) {
  if (it.dead) return;
  const amount = it.def.bulk * bulkMul();
  addBulk(amount); director.onAte(it, amount);
  const fx = _a.copy(player.mouth).addScaledVector(player.fwd, 0.12 * player.scale);
  sfx(SNACK_SFX[it.type] || 'chomp', fx, 0.8, 'bite_' + it.type); sfx('pop', fx, 0.5);
  words.show('SHLUUURP!', _b.copy(player.head).addScaledVector(player.fwd, 0.7 * player.scale).add({ x: (Math.random() - 0.5) * 0.3, y: 0.1, z: 0 }), '#00e5ff', 0.09 * player.scale, 0.7);
  for (const h of player.hands) if (h.held === it) h.held = null; if (player.flatHolder && player.flatHolder.held === it) player.flatHolder.held = null;
  items.remove(it);
  juice.bite(it, kcalOf(it) * amount / (it.def.bulk || 1), null, G.combo, true);      // (the phone's big crumbs and the KCAL sticker, as a bite's)
  if (!it.foodPass && !it.fromClutter && !it.temp && !room.big) items.queueRespawn(it.type);
  G.eaten++; director.onFinished(it);
}

// Harry's pass lands in Ronnie's mouth: the whole thing goes down in one, +50%
function eatWhole(it) {
  const amount = it.def.bulk * 1.5 * bulkMul();
  addBulk(amount); director.onAte(it, amount); director.onCaught();
  const fx = _a.copy(player.mouth).addScaledVector(player.fwd, 0.12 * player.scale);
  sfx('chomp', fx, 1, 'bite_' + it.type); setTimeout(() => sfx('gulp', null, 1), 200);
  juice.sauce(fx, it.type, player.fwd, true);
  words.show('IN THE MOUTH! x1.5', _b.copy(player.head).addScaledVector(player.fwd, 0.75 * player.scale).add({ x: 0, y: 0.08, z: 0 }), '#f0b440', 0.13 * player.scale, 1.3);
  player.hands.forEach(h => h.pulse(0.8, 90));
  items.remove(it);
  juice.bite(it, kcalOf(it) * amount / (it.def.bulk || 1), null, G.combo, true);
  G.eaten++;
  if (it.thrower) setTimeout(() => it.thrower.say('caught', 4), 500);
}

// Ronnie tried to eat the poop. Red screen, GAME OVER, start again.
function poopOver(it) {
  if (G.poopT > 0) return;
  items.remove(it);
  G.poopT = 4.5;
  if (sfx('crunch', null, 0.9, 'bite_' + it.type)) setTimeout(() => sfx('bleurgh', null, 1), 300); else sfx('bleurgh', null, 1);      // (its own recorded bite first, when there is one)
  player.hands.forEach(h => h.pulse(1, 400));
  showBanner("NOOO, DON'T EAT THAT!", 'GAME OVER');
  setTimeout(() => tommy.say('RONNIE! THAT WAS FROM THE TOILET! Game over. GAME OVER.', 5), 700);
  setTimeout(() => {
    director.end();
    resetRonnie();
    setTimeout(placeExtras, 6000);
  }, 3500);
}

function gag(veg) {
  const thrower = veg.thrower; track('veg');
  director.onVegEaten();
  items.remove(veg);
  G.gagT = TUNING.gagTime;
  addBulk(veg.def.bulk || FOODS.broccoli.bulk);
  if (sfx('crunch', null, 0.9, 'bite_' + veg.type)) setTimeout(() => sfx('bleurgh', null, 1), 300); else sfx('bleurgh', null, 1);      // (its own recorded bite first, when there is one)
  words.show('BLEURGH!', _b.copy(player.head).addScaledVector(player.fwd, 0.8 * player.scale), '#a8d08d', 0.15 * player.scale, 1.4);
  player.hands.forEach(h => h.pulse(1, 200));
  setTimeout(() => (thrower && thrower !== tommy && thrower.banks.vegEaten ? thrower : tommy).say('vegEaten'), 600);
}

// How close the nearest bit of an item is to Ronnie's mouth (not its centre: a
// pizza held by the crust has its middle a long way from the tip you bite).
const _bc = new THREE.Vector3();
function mouthGap(it) {
  if (it.bsR === undefined) {
    let m = null; it.obj.traverse(o => { if (!m && o.isMesh && o.geometry) m = o; });
    const g = m && m.geometry; if (g && !g.boundingSphere) g.computeBoundingSphere();
    it.bsC = g ? g.boundingSphere.center.clone() : new THREE.Vector3(); it.bsR = g ? g.boundingSphere.radius : it.radius;
    if (it.type === 'can') { it.bsC.set(0, 0, 0); it.bsR = 0.08; }
  }
  it.obj.updateMatrixWorld(true);
  _bc.copy(it.bsC).applyMatrix4(it.obj.matrixWorld);
  return Math.max(0, _bc.distanceTo(player.mouth) - it.bsR * 0.8 * it.obj.scale.x);
}

function drinkUpdate(it, hand, dt) {
  if (it.empty) return;
  _a.set(0, 1, 0).applyQuaternion(it.obj.quaternion);
  const tilt = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(_a.y, -1, 1)));
  const near = mouthGap(it) < (TUNING.mouthRadius + 0.03) * player.scale;
  if (!near) return;
  if (!it.opened) { it.opened = true; if (it.type === 'can' || it.def.beer || it.type === 'cider') sfx('psst', it.pos, 1, 'open_' + it.type); else if (it.def.spirit) sfx('pop', it.pos, 0.6, 'open_spirit');      // (the ring pull, the cap, the cork: each its own recording)
    hand && hand.pulse(0.6, 120); }
  if (tilt < TUNING.chugTiltDeg) return;
  const before = it.chug;
  it.chug += dt;
  if (Math.floor(before / 0.3) !== Math.floor(it.chug / 0.3)) { sfx(it.def.shake || it.type === 'soft' ? 'slurp' : 'glug', null, 0.9, 'drink_' + (it.def.sfx || it.type));      // (a straw slurps; a can, a glass, a bottle glugs)
    hand && hand.pulse(0.4, 40); }
  it.setLevel(Math.floor(it.chug / TUNING.chugTime * 4));      // (a glass's level goes down as you drink it)
  if (it.chug >= TUNING.chugTime) finishDrink(it);
}

function finishDrink(it) {
  it.empty = true;
  sfx('gulp', null, 1); setTimeout(() => sfx('ahh', null, 0.8), 380);      // (down in one, then the breath out)
  const say = (who, bank) => who && setTimeout(() => who.say(bank, 4), 900);
  const at = _b.copy(player.head).addScaledVector(player.fwd, 0.9 * player.scale);
  let amount = it.def.bulk;
  if (it.def.stout) {          // Aidan's pint: STOUT MODE — cosy amber slow-mo, x2 Bulk
    const settled = it.placedAt && performance.now() - it.placedAt > 10000;
    if (settled) { amount += 15; words.show('PATIENCE BONUS', at.clone().add({ x: 0, y: 0.15, z: 0 }), '#f3e6c8', 0.12 * player.scale, 1.6); }
    G.stoutT = 10; G.wristDirty = true;
    words.show('STOUT MODE!', at, '#f3e6c8', 0.15 * player.scale, 1.6);
    say(it.placedBy, settled ? 'drank' : 'snap');
  } else if (it.def.shake) {   // Lewis's protein: makes you grow FASTER
    amount *= 1.5;
    words.show('BULKING!', at, '#e53935', 0.15 * player.scale, 1.6);
    say(it.placedBy || cast.find(c => c.id === 'lewis'), 'shake');
  } else if (it.def.beer || it.def.lager) {    // a lager from Lewis's mess (or a pint of it: newitems.js)
    words.show(['CHEERS!', 'GET IT DOWN YA!', 'WARM. STILL GOOD.'][Math.floor(Math.random() * 3)], at, '#f0b440', 0.13 * player.scale, 1.4);
  } else {
    setTimeout(() => sfx('trumpet', null, 1), 250);
    startLoco();
    words.show('MANGO LOCO!', at, '#ff9a1f', 0.15 * player.scale, 1.6);
    if (!it.fromClutter) items.queueRespawn('can', 8);
    setTimeout(() => tommy.say('drink'), 900);
  }
  addBulk(amount);
  director.onAte(it, amount); director.onFinished(it);
  G.eaten++;
}
function finishCan(it) { finishDrink(it); }

function startLoco() {
  G.locoT = TUNING.locoDuration;
  startLocoMusic(TUNING.locoDuration);
  room.hemi.color.set(0xffb070);
  G.wristDirty = true;
}

function stageUp() {
  G.stage++; trackMax('size', G.stage + 1);
  const st = STAGES[G.stage];
  G.scaleFrom = player.scale; G.scaleTo = st.scale; G.scaleT = 0;
  player.setBelly(st.belly);
  setPitchScale(1 / Math.pow(st.scale, 0.8));
  sfx('bwoomp', null, 1); sfx('stageup', null, 1);      // (its own sound: the fanfare is a game starting)
  player.wristKick(0.45); G.meterFlash = 1;
  showBanner(`STAGE ${G.stage + 1}`, stageNameOf(G.stage).toUpperCase()); if (renderer.xr.isPresenting) bannerSlam = true; else juice.shake(0.6, 'slam');      // (the name slams in: below)
  // the big moment: a beat of slow-mo, the belly bounces (squash and stretch), the meter bursts, a golden blink
  juice.slow(0.5, 0.3, 'stageup'); player.bellyVel = (player.bellyVel || 0) + 3; juice.flash(0xffe066, 0.3, 0.5, 'stageup');
  if (player.wrist) juice.pop(player.wrist.getWorldPosition(new THREE.Vector3()), 'meter', [0xffd400, 0x39ff14, 0xffffff], 40, false);
  player.hands.forEach(h => h.pulse(1, 300));
  tommy.say(stageLine(G.stage + 1), 5);      // (dialogue.js: in Run the Pub it's about the stock he's drunk)
}

// ---------------- stage-up banner ----------------
const bannerCanvas = document.createElement('canvas'); bannerCanvas.width = bannerCanvas.height = 0;      // (1.6MB: its size when a banner's first shown)
const bannerTex = new THREE.CanvasTexture(bannerCanvas); bannerTex.colorSpace = THREE.SRGBColorSpace; bannerTex.version = 0;
const _bnUp = new THREE.Vector3();
const banner = new THREE.Sprite(new THREE.SpriteMaterial({ map: bannerTex, transparent: true, depthTest: false, depthWrite: false }));
banner.renderOrder = 15; banner.visible = false; scene.add(banner);
let bannerT = 0, bannerSlam = false;
// (on a phone or a computer it's THE WORDS, the page's own band (js/band.js, the owner's pick of 2026-12-29). Only a headset
// has it in the world, below. o: { t, l } its own words for the band (the narrator still knows it by top and big), tone, secs)
function showBanner(top, big, o = {}) {
  if (attackFx.inScene) return attackFx.whenClear(() => showBanner(top, big, o));      // (an attack's scene is on: the banner waits for it, js/attackscene.js)
  if (!renderer.xr.isPresenting) { banner.visible = false; bannerT = 0; const stage = /^STAGE \d/.test(top);
    if ((window.__devMode || window.__devPending) && /^FREE ROAM/.test(top)) return opening.show({ t: 'Developer mode', l: 'Tap >_ DEV for everything', tone: 'green', secs: 3.2 });
    if (!stage) narrator.banner(top, big);
    opening.show(stage ? { t: big, l: calm(top), ...o } : { t: top, l: calm(big), ...o }); return; }
  if (!bannerCanvas.width) { bannerCanvas.width = 1024; bannerCanvas.height = 384; }
  const g = bannerCanvas.getContext('2d'), w = 1024, h = 384;
  g.clearRect(0, 0, w, h);
  // developer mode: its own start-up message, as a terminal would print it
  if ((window.__devMode || window.__devPending) && /^FREE ROAM/.test(top)) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#39ff14'; g.shadowBlur = 24;
    g.fillStyle = 'rgba(0,10,2,0.85)'; g.fillRect(40, 30, w - 80, 300); g.strokeStyle = '#a8d08d'; g.lineWidth = 6; g.strokeRect(40, 30, w - 80, 300);
    g.font = '900 64px "Courier New", monospace'; g.fillStyle = '#39ff14'; g.fillText('>_ DEVELOPER MODE', w / 2, 120); g.font = '900 40px "Courier New", monospace'; g.fillStyle = '#b8ffb0'; g.fillText('SYSTEM ONLINE · TAP  >_ DEV', w / 2, 230); g.shadowBlur = 0;
    bannerTex.needsUpdate = true; bannerT = 3.2; banner.visible = true; return; }
  bannerSlam = false; if (!/^STAGE \d/.test(top)) narrator.banner(top, big);      // (the narrator reads it out, if it has a clip: narrator.js. Not a stage: Ronnie and Tommy have that covered)
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // (each line is shrunk to fit; a long one that would get too small goes over two lines instead of running off the edge)
  const fit = (text, max, min, room) => { let f = max; g.font = `900 ${f}px ${FONT}`; while (g.measureText(text).width > room && f > min) { f -= 2; g.font = `900 ${f}px ${FONT}`; } return g.measureText(text).width <= room ? f : 0; };
  const lines = (text, max, comfy, floor, room) => { const one = fit(text, max, comfy, room); if (one) return { f: one, l: [text] };
    const words = String(text).split(' '); let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '); g.font = `900 ${max}px ${FONT}`; const wd = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || wd < best.wd) best = { wd, l: [a, b] }; }
    if (!best) { let f = comfy; g.font = `900 ${f}px ${FONT}`; while (g.measureText(text).width > room && f > 12) { f -= 2; g.font = `900 ${f}px ${FONT}`; } return { f, l: [text] }; }
    let f = max; g.font = `900 ${f}px ${FONT}`; while (best.l.some(x => g.measureText(x).width > room) && f > floor) { f -= 2; g.font = `900 ${f}px ${FONT}`; } return { f, l: best.l }; };
  const T = lines(top, 70, 40, 24, w - 60); g.font = `900 ${T.f}px ${FONT}`; g.lineWidth = Math.max(8, T.f * 0.23); g.strokeStyle = '#060a22'; g.fillStyle = '#f6e7c8';
  T.l.forEach((x, i) => { const y = T.l.length === 1 ? 90 : 62 + i * T.f * 1.0; g.strokeText(x, w / 2, y); g.fillText(x, w / 2, y); });
  const Bg = lines(big, 130, 72, 30, w - 60); g.font = `900 ${Bg.f}px ${FONT}`; g.lineWidth = Math.max(10, Bg.f * 0.17); g.fillStyle = '#f0b440';
  Bg.l.forEach((x, i) => { const y = Bg.l.length === 1 ? 240 : 240 + (i - 0.5) * Bg.f * 1.05; g.strokeText(x, w / 2, y); g.fillText(x, w / 2, y); });
  bannerTex.needsUpdate = true;
  bannerT = 2.6; banner.visible = true; banner.userData.nudge = 0; banner.userData.fit = 1;
}

// ---------------- broccoli & thrown food ----------------
// Distance from point p to the segment a→b (the path an item moved this frame).
const _seg = new THREE.Vector3(), _ap = new THREE.Vector3();
function segDist(p, a, b) {
  _seg.subVectors(b, a); _ap.subVectors(p, a);
  const l2 = _seg.lengthSq();
  const t = l2 > 1e-8 ? THREE.MathUtils.clamp(_ap.dot(_seg) / l2, 0, 1) : 0;
  return _ap.addScaledVector(_seg, -t).length();
}
function vegAndHits(dt) {
  for (let i = items.items.length - 1; i >= 0; i--) {
    const it = items.items[i];
    if (it.dead || it.heldBy || it.resting) continue;
    // food passes (Harry): straight into the mouth if you let them
    if (it.incoming && it.foodPass) {
      if (segDist(player.mouth, it.prev, it.pos) < 0.15 * player.scale + it.radius) { eatWhole(it); continue; }
    }
    // veg coming at you
    else if (it.incoming) {
      let handled = false;
      for (const h of player.hands) {
        if (!h.tracked) continue;
        const reach = (h.held ? h.held.radius + 0.05 : 0.1) * Math.max(1, player.scale) + it.radius;
        const hp = h.held ? h.held.pos : h.palm;
        if (segDist(hp, it.prev, it.pos) > reach) continue;
        if (h.speed > TUNING.swatSpeed) {        // SWAT
          it.vel.copy(h.vel).multiplyScalar(1.6); it.vel.y += 1.2;
          it.spin.set(20, 14, 9);
          sfx('thwack', it.pos, 1);
          words.show('THWACK!', it.pos.clone().add({ x: 0, y: 0.15, z: 0 }), '#a8d08d', 0.22 * player.scale);
          G.swats++; G.wristDirty = true; director.onSwat();
          setTimeout(() => tommy.say('vegSwat'), 450);
        } else {                                  // BLOCK
          it.vel.multiplyScalar(-0.3);
          sfx('thud', it.pos, 0.8);
          words.show('BLOCKED!', it.pos.clone().add({ x: 0, y: 0.12, z: 0 }), '#ffffff', 0.16 * player.scale);
        }
        h.pulse(1, 90);
        it.incoming = false; it.thrownByPlayer = true; it.swatted = true;
        handled = true; break;
      }
      if (!handled && segDist(player.head, it.prev, it.pos) < 0.17 * player.scale + it.radius) { gag(it); continue; }
    }
    // anything Ronnie throws at someone hits their ragdoll: light hits shove, hard ones knock them out
    if (it.thrownByPlayer && !it.remoteOwner && it.vel.lengthSq() > 1.5 * 1.5) {      // (something another player threw: their game does its hits, and tells the host)
      _b.addVectors(it.prev, it.pos).multiplyScalar(0.5);
      let part = null, who = null;
      for (const c of cast) { const pt = c.partAt(it.pos, it.radius) || c.partAt(_b, it.radius); if (!pt) continue;
        if (c.attackImmune) { if (it.whiffed !== c) { it.whiffed = c; whiff(c, it.pos); } continue; }      // (they're attacking you: it sails past them)
        part = pt; who = c; break; }
      if (part) {
        const veg = !!it.def.veg;
        const mass = it.def.mass * (it.empty ? 0.3 : 1);
        _a.copy(it.vel).multiplyScalar(mass * 6);        // cartoon physics: food hits 6x harder than real life
        const res = who.hitBy(part, it.pos, _a, veg); track('hits'); if (who === tommy) track('tommy');
        hitSfx('splat', it.pos, res === 'ko' ? 1 : 0.6);
        // it connects: a beat of hit-stop, a splash of sauce, a ding (yours), a pop
        juice.stop(res === 'ko' ? 80 : 60, 'throwhit'); sfx('throw_ding', null, 0.6); crumbs.burst(it.pos, veg ? [0x7cff6a, 0x2e7d32, 0xffffff] : SAUCE, 28, 2.2); if (!veg) juice.sauce(it.pos, it.type, null, true); puffs.emit('hit', it.pos, 7); juice.pop(null, 'throwhit');
        if (res === 'ko') words.show(veg ? 'RETURN TO SENDER!' : ['SPLAT!', 'WALLOP!', 'POW!'][Math.floor(Math.random() * 3)], it.pos.clone().add({ x: 0, y: 0.3, z: 0 }), veg ? '#a8d08d' : '#ff5a36', 0.25, 1.3);
        else words.show('SPLAT!', it.pos.clone().add({ x: 0, y: 0.2, z: 0 }), '#ff9a36', 0.16, 0.9);
        it.vel.multiplyScalar(-0.25);
        it.thrownByPlayer = false;
      }
    }
  }
}

// a hit sound here that the other players hear too, from where it happened (louder the nearer they are)
function hitSfx(name, pos, vol = 1) { sfx(name, pos, vol); try { mp.sfxOut(name, pos, vol); } catch (e) {} }
// someone attacking you can't be hit (the owner, 2.31.219): the slap, punch or food goes past them, a WHIFF and a whoosh, nothing else
function whiff(who, at) { track('whiffs'); }      // (no WHIFF! word or whoosh any more: the owner, 2026-12-07; they still can't be hit)
// ---------------- slaps (VR hands swinging into Tommy) ----------------
function slaps() {
  for (const h of player.hands) {
    if (!h.tracked || h.held || h.heldPart || h.speed < 1.6) continue;
    let part = null, who = null;
    for (const c of cast) { part = c.partAt(h.palm, 0.05 * player.scale); if (part) { who = c; break; } }
    if (!part) continue;
    const res = who.slap(part, h.palm, h.vel);
    if (!res) continue;
    if (res === 'whiff') { h.pulse(0.2, 30); whiff(who, h.palm); continue; }
    mp.swing(h.handedness === 'left' ? 'L' : 'R');
    h.pulse(1, 80);
    hitSfx(res === 'ko' ? 'punch' : 'slap', h.palm, 1);
    words.show(res === 'ko' ? 'WALLOP!' : 'SLAP!', h.palm.clone().add({ x: 0, y: 0.25, z: 0 }), '#ff5a36', 0.2, 1);
  }
}

// ---------------- phone / tablet / computer controls ----------------
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
const touch = setupTouch({
  canvas: renderer.domElement,
  onUserGesture: () => initAudio(),
  onMove: (x, z) => { if (player.flatMode) { player.flatMove.x = x; player.flatMove.z = z; } },
  onLook: (dx, dy) => { if (G.over) return;      // (the game's over: you're looking at your receipt)
    if (!player.flatMode) return;
    if (emoteOrbit(dx, dy)) return;      // (your emote's camera: a drag spins it round you instead)
    if (player.locked) return;      // (someone's attacking you: you watch it. player.js lockOn)
    player.faceGoal = null; player.flatYaw -= dx; player.flatPitch = THREE.MathUtils.clamp(player.flatPitch - dy, -1.35, 1.35);
  },
  onEat: () => { const h = player.flatHolder?.held; if (h && h.def.gun && director.runpub && director.runpub.bar) { director.runpub.bar.toggleFlavour(); return; } if (h) player.flatEat(); },
  onThrow: () => player.flatThrow(),
  onEmote: (id) => { track('emotes'); mp.emote(id); },
  onPinch: (f) => emoteZoom(f),      // (a pinch or the mouse wheel during your emote: its camera comes in or goes out)
  onZoom: (dir) => { player.zoom = dir === undefined ? !player.zoom : dir; return player.zoom; },
  onSprint: () => { player.sprint = !player.sprint; sfx(player.sprint ? 'sprint' : 'walk', null, 0.4); return player.sprint; },
  onTap: (x, y) => {
    if (!player.flatMode) return;
    if (director.prophunt) { director.prophunt.tap(x, y); return; }
    if (director.snd) { director.snd.tap(x, y); return; }      // (SEARCH AND DESTROY: a tap on a phone is a shot at what you tapped)      // (PROP HUNT: a tap is a seeker's check, or a hider becoming what they tapped)
    ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const ray = raycaster.ray, reach = 3 * player.scale;
    // (buttons on things, a sign, a machine: you have to be stood by them, not just looking at them from across the room)
    const away = (p) => Math.hypot(p.x - player.head.x, p.z - player.head.z);
    if (director.tapBubble(ray)) return;
    if (director.boss && director.boss.tap(ray)) return;      // (BOSS FIGHT: holding food, tap the boss to throw it there)
    if (MEDIA_ON && music.tap(ray, reach)) return;                       // the music button on the speakers / DJ deck
    if (director.runpub && director.runpub.tapGive && director.runpub.tapGive(ray)) return;   // Run the Pub: holding a drink, tap someone to give it to them
    if (director.runpub && director.runpub.bar && director.runpub.bar.tap(ray)) return;   // Run the Pub: the tap, the coffee machine, the soft-drink gun
    if (MEDIA_ON && tvs.hitTV(ray, reach)) return;                        // a telly: put a video on it
    // the lightbox sign in Lewis's cabin: tap it to write your own message
    if (room.lightbox) { const lb = room.lightbox, lp = lb.mesh.getWorldPosition(_b);
      const along = _a.subVectors(lp, ray.origin).dot(ray.direction);
      if (along > 0 && ray.distanceSqToPoint(lp) < 0.18 * 0.18) {
        if (away(lp) > 2.0) { touch.hint('Walk up to the sign to change it'); return; }
        const t = window.prompt('What should the lightbox say? (use | for a new line, 3 lines max)', lb.text.replace(/\n/g, ' | '));
        if (t !== null) { lb.set(t.replace(/\s*\|\s*/g, '\n')); sfx('toggle', lp, 0.6); }
        return;
      } }
    // the PLAY / STOP signs over the little games
    for (const gm of room.games || []) if (gm.button && gm.button.visible) {
      const along = _a.subVectors(gm.button.position, ray.origin).dot(ray.direction);
      if (along > 0 && ray.distanceSqToPoint(gm.button.position) < 0.16 * 0.16 * 4) {
        if (away(gm.button.position) > 2.2) { touch.hint('Walk up to it to play'); return; }
        gm.toggle(); return;
      }
    }
    // tap a fruit machine to play it
    for (const m of room.machines || []) {
      const along = _a.subVectors(m.front, ray.origin).dot(ray.direction);
      if (along > 0 && ray.distanceSqToPoint(m.screen) < 0.4 * 0.4) {
        if (away(m.front) > 1.5) { touch.hint('Walk up to the machine to play it'); return; }
        if (director.imposter) { director.imposter.useMachine && director.imposter.useMachine(); return; }      // (Imposter: it's your job, not a go on it)
        if (m.spin()) sfx('reels', m.front, 1);
        return;
      }
    }
    // nearest thing along the tap: food or a bit of Tommy (the mess lying about wakes up into real food first)
    room.clutter && room.clutter.wakeRay(items, ray, reach + 1);
    room.dormant && room.dormant.wakeRay(items, ray, reach + 1);
    let best = null, bd = Infinity;
    for (const it of items.items) {
      if (it.heldBy) continue;
      const along = _a.subVectors(it.pos, ray.origin).dot(ray.direction);
      if (along > 0 && along < bd && ray.distanceSqToPoint(it.pos) < (it.radius + 0.07) ** 2) { bd = along; best = it; }
    }
    let part = null, who = null;
    for (const c of cast) for (const p of c.rag.list) {
      const b = p.body.position; _b.set(b.x, b.y, b.z);
      const along = _a.subVectors(_b, ray.origin).dot(ray.direction);
      if (along > 0 && along < bd && ray.distanceSqToPoint(_b) < (p.radius + 0.04) ** 2) { bd = along; part = p; who = c; best = null; }
    }
    // tap another player = punch them (players can't be picked up or thrown)
    for (const p of net.players.values()) { const av = p.avatar; if (!av) continue; const hd = av.headPos();
      for (const pt of [hd, hd.clone().add({ x: 0, y: -0.45, z: 0 })]) { const along = _a.subVectors(pt, ray.origin).dot(ray.direction);
        if (along > 0 && along < bd && ray.distanceSqToPoint(pt) < 0.3 * 0.3) { if (along > reach) { touch.hint(`Get closer to punch ${p.name}!`); return; } mp.punch(p, _a.copy(ray.direction).multiplyScalar(4.5), pt.clone()); return; } } }
    if (part) {                         // tap someone = slap them
      if (bd > reach && who.state !== 'clinging') { touch.hint(`Get closer to slap ${who.name}!`); return; }
      const pos = part.body.position; _b.set(pos.x, pos.y, pos.z);
      const res = who.slap(part, _b, _a.copy(ray.direction).multiplyScalar(4.2)); mp.swing('R');
      if (res === 'whiff') whiff(who, _b);
      else if (res) { hitSfx(res === 'ko' ? 'punch' : 'slap', _b, 1); words.show(res === 'ko' ? 'WALLOP!' : 'SLAP!', _b.clone().add({ x: 0, y: 0.3, z: 0 }), '#ff5a36', 0.22, 1); }
      return;
    }
    if (!best) return;
    if (best.incoming) {           // tap incoming broccoli = swat
      best.vel.copy(ray.direction).multiplyScalar(5); best.vel.y += 2; best.vel.x += (Math.random() - 0.5) * 4;
      best.incoming = false; best.thrownByPlayer = true;
      sfx('thwack', best.pos, 1); words.show('THWACK!', best.pos.clone(), '#a8d08d', 0.22);
      G.swats++; G.wristDirty = true; director.onSwat(); setTimeout(() => tommy.say('vegSwat'), 450);
      return;
    }
    if (bd > reach) { touch.hint('Too far — walk closer with the joystick'); return; }
    if (player.flatHolder.held && player.flatHolder.held !== best) { holdingMsg(player.flatHolder.held); return; }
    player.flatGrab(best);
  },
});
touch.setEmotes(EMOTES, () => charEmotes(), () => charEmoteTitle());
// darts: zoom in on the board (button, wheel or Z) while you're holding a dart: your view leans in towards it
let zoomShown = null;
function updateZoom() {
  const held = player.flatHolder?.held, db = room.dartboard, can = !!(player.flatMode && held && held.def.dart && db && db.playing);
  if (!can) player.zoom = false;
  if (can) { const d = camera.getWorldPosition(_a).distanceTo(db.c) + (player.zoomLean || 0); player.zoomDist = Math.max(0, Math.min(1.6, d - 0.75)); }   // stop short of the board
  if (zoomShown !== can + '|' + !!player.zoom) { zoomShown = can + '|' + !!player.zoom; touch.setZoomAvailable(can, !!player.zoom); }
}
// in multiplayer the stages are named after who you're playing as (Snacky Lewis, Chunky Chloe...)
function stageNameOf(i) { let on = false; try { on = net.connected; } catch (e) {} const base = STAGES[i].name, c = on && net.char && net.char !== 'ronnie' ? (net.char === 'tommy' ? 'Tommy' : (SQUAD_MP[net.char] && SQUAD_MP[net.char].name)) : null; return c ? base.replace('Ronnie', c) : base; }
let sprintShown = null;
function updateTouchUI() {
  if (sprintShown !== !!player.sprint) { sprintShown = !!player.sprint; touch.setSprint(sprintShown); }      // (the button follows the player, whoever stopped the sprint)
  const held = player.flatHolder?.held;
  const gun = held && held.def.gun && director.runpub && director.runpub.bar;
  touch.setEatLabel(gun ? (director.runpub.bar.gunFlavour ? 'FANTA \uE006' : 'COKE \uE006') : held && held.def.drink ? 'DRINK' : 'EAT', gun || (!!held && !held.empty && !held.def.prop));
  touch.setThrowEnabled(!!held);
  touch.setEmoteAvailable(!!net.connected && !director.boss);      // (not in the Boss Fight: nothing to dance for, and the screen's busy)
  // the buttons each mode needs: SUPERMARKET SWEEP grabs into the trolley (nothing to eat or throw); RUN THE PUB has no
  // food, so EAT only shows for the soda gun or a drink in your hand, THROW only while you're holding something;
  // BOSS FIGHT is mostly throwing, so THROW is the big button
  const m = director.mode, sweep = m === 'sweep', pub = !!director.runpub, boss = !!director.boss, snd = !!director.snd;      // (SEARCH AND DESTROY: guns only, its own buttons)
  const key = `${sweep || snd || (pub && !gun && !(held && held.def.drink)) ? 1 : 0}${sweep || snd || (pub && !held) || m === 'date' || bagOpen.busy ? 1 : 0}${boss ? 1 : 0}`;      // (DATE NIGHT: sat at the table, nothing to throw)
  if (key !== G.uiKey) { G.uiKey = key; const b = document.body.classList; b.toggle('ui-noeat', key[0] === '1'); b.toggle('ui-nothrow', key[1] === '1'); b.toggle('ui-throwbig', key[2] === '1'); b.toggle('ui-boss', key[2] === '1'); }
}
function mpAfterStart() { if (director.remote) mp.becomeClient(); }
// back to the start of the map (in multiplayer, spread out a little so nobody spawns inside anyone else)
function respawnPlayer() {
  const s = room.start, ids = [net.id, ...net.players.keys()].filter(Boolean).sort(), i = net.connected ? Math.max(0, ids.indexOf(net.id)) : 0;
  const a = s.yaw + Math.PI / 2, off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.75, spot = room.nav && room.nav.spread ? room.nav.spread(s.x, s.z, s.yaw, Math.max(12, i + 1), 0.75, room.indoors ? ((x, z) => room.indoors(x, z) === room.indoors(s.x, s.z)) : null)[i] : null;      // (walkable spots round the start: nav.js)
  player.flatDrop && player.flatDrop(); for (const h of player.hands) if (h.held) { h.held.heldBy = null; h.held = null; }
  // RUN THE PUB (and its warm-up): every one of you starts behind the bar, facing the punters (runpub.js barStart)
  const bar = room.placeId === 'pub' && /^runpub/.test(warm ? warm.mode : director.mode) ? barStart(room, i) : null;
  if (bar) player.rig.position.set(bar.x, 0, bar.z); else if (spot) player.rig.position.set(spot.x, 0, spot.y); else player.rig.position.set(s.x + Math.sin(a) * off, 0, s.z + Math.cos(a) * off); player.rig.rotation.y = bar ? bar.yaw : s.yaw;
  if (player.flatMode) { player.flatYaw = 0; player.flatPitch = bar ? -0.04 : -0.22;      // (behind the bar: level, out over the room and its crowd)
    // (flat view only, a headset's view is never turned: look towards where the opening crowd is, not the empty far end)
    const ps = bar && director.runpub ? director.runpub.punters.filter(c => !c.disposed && Math.hypot(c.pos.x - bar.x, c.pos.z - bar.z) < 20) : [];
    if (ps.length > 1) { const cx = ps.reduce((t, c) => t + c.pos.x, 0) / ps.length - bar.x, cz = ps.reduce((t, c) => t + c.pos.z, 0) / ps.length - bar.z;
      player.flatYaw = Math.atan2(-cx, -cz) - bar.yaw; player.flatYaw -= Math.round(player.flatYaw / (2 * Math.PI)) * 2 * Math.PI; player.flatYaw = Math.max(-0.75, Math.min(0.75, player.flatYaw)); } }      // (never more than ~45 degrees off across the bar)
  player.resetHandHistory && player.resetHandHistory();
}
// a new game, for this player: off the end screen / pause menu, the mode started fresh, back at the start
function newGame(id, why) {
  window.__crashStep = 'new game: ' + id;
  try { if (window.__crashBeat) window.__crashBeat(); } catch (e) {}      // (written down now: if the phone closes the game while this mode starts, the next load says so)
  // (only the games this place has: Run the Pub needs the pub's bar and seats, the sweep needs Lidl. A game from anywhere
  // else (another player's restart message, a stray call) starts this place's own first game instead of crashing)
  { const ok = PLACE_GAMES[room.placeId]; if (ok && !ok.includes(id)) { console.warn('not a game for ' + room.placeId + ': ' + id); id = ok[0]; } }
  // (RACE A MATE's Lidl is cut open for its track, and holds only what the track can see: trolley/open.js. Into it from another game, or out of it into one, the place is made again)
  if (room.placeId === 'shop' && (id === 'trolley') !== !!room.opened && window.__startAgain) { noteGame(id); if (window.__startAgain('shop', id, 'another Lidl')) return; }
  player.sprint = false;      // (a new game starts at a walk: updateTouchUI puts the SPRINT button right)
  if (G.over) { G.over = false; player.menuLock = false; player.noTurn = false; document.body.classList.remove('gameover'); delete document.body.dataset.mt; pauseEl.classList.remove('show-end'); if (player.flatMode) touch.show(true); if (player.wrist) player.wrist.visible = true;
    const rc = director.receipt; if (rc && rc.parent === camera) { camera.remove(rc); rc.visible = false; receiptSync(); } }
  setPaused(false); attackFx.removeAll(); SEL.mode = id; if (warm) { warm = null; warmUI.draw(); } noteGame(id);
  const tag = document.getElementById('ready-tag'); if (tag && PAUSE_MODES[id]) tag.textContent = tag.textContent.replace(/·.*$/, '· ' + PAUSE_MODES[id][1]);
  for (const q of net.players.values()) if (q.avatar && q.avatar.fresh) try { q.avatar.fresh(); } catch (e) { console.warn('fresh', e); }      // (nobody left lying about by the last game: SquadPuppet.fresh)
  if (selfBody && selfBody.fresh) try { selfBody.fresh(); } catch (e) {}
  sfxNewGame(); tidyPlace(); director.start(id); mpAfterStart(); rewarm(); if (director.imposter) director.imposter.needSpawn = 2; else { respawnPlayer(); if (director.snd) director.snd.toStart(); }      // (S&D: back to my team's start, never the pub door)
  setTimeout(() => { try { sweep(scene); } catch (e) {} }, 1500);      // (Imposter puts everyone round the bell)
  if (why) showBanner(why, (PAUSE_MODES[id] ? PAUSE_MODES[id][1] : id.toUpperCase()));
}
// the host changes the game (or restarts it): everyone in the room starts the new one together, from the start
// (in a room with other people, the host's new game waits for everyone to ready up first: readycheck.js)
// THE TOP-LEFT BOX, made to fit the mode: the eat meter where eating's the game, with the mode's own bits under it
// (the clock, BUSTED by Chloe, off the grill...); SUPERMARKET SWEEP (a trolley) and BOSS FIGHT (the boss) get boxes of
// their own. null: the plain mode line.
// THE ATTACKER ARROW: while someone's attacking you (their card is up, or they're coming over), a small brass arrow under
// the middle of the screen points at them, relative to where you're looking (ahead = up, behind = down), live as you turn.
// In a headset it's drawn on the wrist box instead (player.js). RS.atkArrow: { on, deg } for the tests.
const _aw = new THREE.Vector3(), _af = new THREE.Vector3(); let atkEl = null; const atkState = { on: false, deg: 0 };
function attackArrow() {
  const who = !G.over && director.attackerOnMe ? director.attackerOnMe() : null; let deg = null;
  if (who) { const p = who.headPos ? who.headPos(_aw) : who.root && who.root.position; if (p) { camera.getWorldPosition(_af); const vx = p.x - _af.x, vz = p.z - _af.z; camera.getWorldDirection(_af);
    const fx = _af.x, fz = _af.z, fl = Math.hypot(fx, fz) || 1; deg = Math.atan2(vx * (-fz / fl) + vz * (fx / fl), vx * (fx / fl) + vz * (fz / fl)) * 180 / Math.PI; } }
  { const m = director.fullMode || director.mode; if (m !== G.acMode && window.PlayPoster) { G.acMode = m; document.body.style.setProperty('--hud-ac', window.PlayPoster.info(m).ac); } }
  const vr = renderer.xr.isPresenting; atkState.on = deg !== null; if (deg !== null) atkState.deg = deg;
  if (!vr) { if (!atkEl && deg !== null) { atkEl = document.createElement('div'); atkEl.id = 'atk-arrow'; atkEl.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3L41 41 24 31 7 41z" fill="#f0b440" stroke="#060a22" stroke-width="3.5" stroke-linejoin="round"/><path d="M24 11L33 33 24 27z" fill="#ffe2a0"/></svg>'; document.body.appendChild(atkEl); }
    if (atkEl) { atkEl.classList.toggle('on', deg !== null && !document.body.classList.contains('paused')); if (deg !== null) atkEl.style.transform = `rotate(${deg.toFixed(1)}deg)`; } }
  else if (atkEl) atkEl.classList.remove('on');
  const wd = vr && deg !== null ? Math.round(deg / 6) * 6 : null; if (wd !== G.atkWd) { G.atkWd = wd; G.wristDirty = true; }
}
function hudExtras() {
  if (warm) return { chips: [{ t: net.host ? '\uE004 YOU START IT' : '\uE00B WAITING FOR THE HOST', c: net.host ? '#a8d08d' : '#f0b440', pulse: true }, { t: `\uE009 ${net.players.size + 1}`, c: '#9fd8ff' }] };
  const d = director; if (d.snd && !window.__devMode && !window.__devPending) return d.snd.hudExtras();      // (SEARCH AND DESTROY: health, money, ammo, the bomb; a guest's too)
  if (window.__devMode || window.__devPending || !d.running || (d.remote && !d.bbqm) || d.imposter || d.prophunt || d.runpub) return null;      // (IAN'S BARBECUE: a guest's box too, from the host's word)
  const t = Math.max(0, d.timeLeft || 0), clock = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, m = d.mode, low = t > 0 && t <= 30;      // (the last 30 seconds: red, pulsing)
  const T = () => ({ t: '\uE00B ' + clock, c: low ? '#ff5252' : '#ffffff', pulse: low });
  if (m === 'bbq' && d.bbqm) return d.bbqm.hudExtras(T);
  const kcal = (n) => Math.round(n).toLocaleString('en-GB');
  if (d.boss) { const b = d.boss; if (!b.id) return { chips: [{ t: '\uE022 GET READY...', c: '#ff6b6b', pulse: true }] };
    return { box: { col: '#ff3b3b', label: `\uE022 ${String(b.def.name).toUpperCase()}`, big: Math.ceil(b.pct * 100) + '%', sub: 'BOSS HEALTH', bar: { k: b.pct, col: '#ff3b3b' },
      chips: [{ t: b.out > 0 ? `\uE0A3 OUT ${Math.ceil(b.out)}s` : ('\uE028'.repeat(Math.max(0, b.hearts)) || '\uE065'), c: '#ff6b6b' }, { t: `\uE063 POWER x${b.power.toFixed(1)}`, c: '#f0b440' }] } }; }
  if (m === 'sweep' && d.sweep) return { box: { col: '#f0b440', label: '\uE00C IN YOUR TROLLEY', big: kcal(d.sweep.total), unit: 'kcal', sub: `${d.sweep.items} ITEM${d.sweep.items === 1 ? '' : 'S'}`, bar: { k: t / (MODES.sweep.time || 90), col: low ? '#ff5252' : '#a8d08d', text: clock + ' LEFT' } } };
  if (m === 'everyone') { if (!player.flatMode) { const ac = d.attackClock(); return { chips: [{ t: '\uE05A ' + ac, c: /PROGRESS|ANY SECOND/.test(ac) ? '#ff5252' : '#f0b440', pulse: /PROGRESS/.test(ac) }] }; } return { chips: [{ t: `\uE000 ${G.eaten} EATEN`, c: '#f0b440' }] }; }      // (a phone or computer has the red NEXT ATTACK bar at the top; a headset's wrist shows it here. The eat meter shows what's eaten: 2.31.113)
  if (m === 'date' && d.date) { const c = Math.min(3, d.date.catches || 0); return { chips: [T(), { t: '\uE067'.repeat(c) + '\uE068'.repeat(3 - c), c: '#fff' }, d.date.look ? { t: '\uE07E LOOKING!', c: '#ff5252', pulse: true } : { t: '\uE0A1 EAT NOW!', c: '#a8d08d' }] }; }
  if (/^bulkoff/.test(m)) { const vs = eatOffVs();      // (a phone or computer has the eat-off's own HUD instead (eatoffhud.js): this is the headset's wrist)
    return { box: { col: t <= 10 ? '#ff3b3b' : t <= 30 ? '#ffb020' : '#a8d08d', label: `\uE00B EAT-OFF · ${stageNameOf(G.stage).toUpperCase()}`, big: String(Math.ceil(t)), unit: 'SECONDS', bar: { k: t / (MODES[m].time || 60), col: t <= 10 ? '#ff3b3b' : t <= 30 ? '#ffb020' : '#a8d08d' },
      chips: [{ t: `\uE000 ${G.eaten}`, c: '#f0b440' }, { t: `\uE062 ${kcal((d.stats && d.stats.kcal) || 0)} kcal`, c: '#ff7a2f' }, ...(vs ? [{ t: `${vs.me >= vs.them ? '\uE066 ' : ''}YOU ${vs.me} · ${vs.them}`, c: vs.me >= vs.them ? '#a8d08d' : '#ff6b6b' }] : [])] } }; }
  if (m === 'roam') return { chips: [{ t: `\uE000 ${G.eaten} EATEN`, c: '#f0b440' }] };      // (free roam: nothing to count down; the mode's name over the box says the rest)
  return null;
}
// THE EAT-OFF: the score to beat while you eat (PLAYER 1's, for player two; the leader's, in a ranked room), or null
function eatOffVs() { const d = director, me = Math.round((d.stats && d.stats.bulk) || 0);
  if (d.mode === 'bulkoff2' && d.player2 && d.player2.stage === 2) return { me, them: d.player2.p1 || 0, name: 'PLAYER 1' };
  if (d.mode === 'bulkoffr' && d.rkLive && d.rkLive.size) { let b = null; for (const r of d.rkLive.values()) if (!b || r.s > b.s) b = r; return { me, them: b.s, name: b.n.toUpperCase() }; }
  if (d.mode === 'bulkoff' || d.mode === 'bulkoff2') { let best = 0; try { best = +(localStorage.getItem('rs_best_bulkoff') || localStorage.getItem('rs_best_ch' + 'onkoff') || 0) || 0; } catch (e) {} best = Math.max(best, bestOf('score')); return { me, them: best, name: 'YOUR BEST' }; }      // (on your own: your best ever, the score to beat)
  return null; }
// RANKED EAT-OFF: everyone in the room in order (the top-left ladder, eatoffhud.js)
function eatOffRows() { const d = director; if (d.mode !== 'bulkoffr' || !net.connected) return null; const me = Math.round((d.stats && d.stats.bulk) || 0);
  const rows = [{ id: 'me', n: 'YOU', s: me, c: meterFace(), me: true, col: pcolOf(net, 'me') }]; for (const [id, q] of net.players) { const r = d.rkLive && d.rkLive.get(id); rows.push({ id, n: r ? r.n : String(q.name || 'Player').slice(0, 16), s: r ? r.s : 0, c: q.char || 'ronnie', col: pcolOf(net, id) }); }      // (everyone in the room from the start, on 0 until their first score comes in)
  return rows.sort((a, b) => b.s - a.s || (a.me ? -1 : 1)); }
const eoHud = new EatOffHud();
// THE TOP-LEFT BOX, game by game (tlhud.js, the owner's picks): what it shows, or null (the eat meter, or the game's own)
// (window.__rpWaiting: tests/hudoverlap.test.mjs's customers waiting at the bar, RUN THE PUB's box at its widest)
const tlHud = new TopLeftHud();
function tlState() {
  const d = director; if (!player.flatMode || renderer.xr.isPresenting || warm || window.__devMode || window.__devPending || !d.running || G.over) return null;
  const t = Math.max(0, d.timeLeft || 0), m = d.mode, total = (MODES[m] && MODES[m].time) || 0;
  if (m === 'sweep' && d.sweep) { const o = d.cast.find(c => c.id === 'oliver'), dd = o && !o.down ? (o.distToPlayer ?? 99) : 99;
    return { kind: 'sweep', kcal: d.sweep.total, items: d.sweep.items, caught: d.sweep.caught || 0, t, total, sec: dd < 1.2 ? 5 : dd < 2.2 ? 4 : dd < 3.6 ? 3 : dd < 5.5 ? 2 : dd < 9 ? 1 : 0 }; }
  if (m === 'bbq' && d.bbqm && d.bbqm.tlState) return { kind: 'bbq', t, total, ...d.bbqm.tlState() };
  if (m === 'date' && d.date && d.date.state === 'play') { const dn = d.date, c = Math.min(3, dn.catches || 0);
    if (c > (G.dnC ?? c)) G.dnBust = 1.6; G.dnC = c;
    return { kind: 'date', t, look: dn.look !== false, warn: !!dn.warned, bust: G.dnBust > 0, strikes: c, k: dn.look !== false ? Math.min(1, (c + 0.35) / 3) : Math.max(0, (dn.t || 0) / (dn.awayDur || 4)) }; }
  if (m === 'runpub' && d.runpub) { const rp = d.runpub, nm = PAUSE_MODES[d.fullMode] ? PAUSE_MODES[d.fullMode][1] : 'RUN THE PUB';
    return { kind: 'pub', t, total, night: (nm.split(' · ')[1] || 'FRIDAY NIGHT'), money: G.moneyShown ?? rp.money, rating: rp.rating || 0, served: rp.served || 0, waiting: window.__rpWaiting ?? (rp.punters ? rp.punters.filter(c => c.rp && c.rp.phase === 'waiting').length : 0), tab: rp.tab || [] }; }
  return null; }
function hostNewGame(id) { if (window.RSLocks && window.RSLocks.blocks && !window.__devMode && window.RSLocks.blocks(id, room.placeId, !!net.connected)) { showBanner('LOCKED', 'that game is locked for now'); return; }      // (MODE LOCKS: menu.js)
  if (window.__rc && net.connected && net.host && net.players.size) { setPaused(false); weather.ahead(); window.__rc.begin(id); return; } startForAll(id); }
// (told the moment it changes, not once its opening's over: a page loaded again in those seconds came back into the game before it, Free Roam mostly)
function noteGame(m) { if (!m || m === G.notedMode) return; G.notedMode = m; try { window.__gameNow && window.__gameNow(room.placeId, m); } catch (e) {} }
function startForAll(id) { if (!warm) weather.roll(); warm = null;      // (a new game, a new sky; not from the warm-up into its own game. Whoever's hosting, and the rest are told: weather.js)
  newGame(id); if (net.connected && net.host) net.send({ t: 'restart', mode: id }); warmUI.draw(); }
function startFlat() {
  initAudio();
  player.enterFlat();
  document.body.classList.add('flat');
  touch.show(true);
  startOnce();
}
// the game starts once: pressing PLAY again, or going into VR after starting flat, must never restart it (an Imposter
// game already dealt would drop the host back to the lobby, still being asked to ring the bell)
let gameBegun = false;
function startOnce() { window.__gameOn = true; titleMusic(false, 0.8);      // (the menus' tune fades into the game's own sound: menu.js titleTune)
  if (gameBegun && director.running) return; gameBegun = true; const m = isMode(window.__pendingWarm) ? window.__pendingWarm : chosenMode(); window.__pendingWarm = null; if (needsWarm(m)) { enterWarm(m); return; } director.start(m); mpAfterStart(); rewarm(); if (director.mode === 'runpub') respawnPlayer(); }
// THE WARM-UP (multiplayer): everyone arrives in the map first and can walk about (free roam: no clock, no attacks, no
// boss yet) until the host presses START on their screen; then the game begins for everyone together. Imposter and Prop
// Hunt have their own START already, and free roam needs none. The host tells late arrivals with 'warm'.
let warm = null;
const inRoom = () => !!(window.ronnieMP && window.ronnieMP.role);
function needsWarm(m) { let skip = false; try { skip = sessionStorage.getItem('rs_nowarm') === '1'; } catch (e) {}
  if (!inRoom() || /^(roam|imposter|prophunt|snd|fives|salad|trolley)/.test(m) || window.__devMode || skip) return false;
  // (a guest joining a game that's already going: the host said whether it's still the warm-up; from the lobby, everyone's in it together)
  if (window.ronnieMP.role === 'join' && window.__setupWarm === false && !window.__pendingWarm) return false;
  return true; }      // (rs_nowarm: the test pages that test the modes themselves)
function enterWarm(mode) {
  warm = { mode, sayT: 0 }; SEL.mode = mode; noteGame(mode); director.start('roam'); mpAfterStart(); rewarm(); respawnPlayer();
  showBanner(renderer.xr.isPresenting && net.host ? 'WARM-UP · MENU BUTTON → START' : 'WARM-UP', (PAUSE_MODES[mode] ? PAUSE_MODES[mode][1] : mode.toUpperCase()) + ' NEXT'); warmUI.draw(); }
function warmStart() {
  if (!warm || !net.host) return; const mode = warm.mode; warm = null; warmUI.draw();
  startForAll(mode); sfx('whistle_ref', null, 1); }      // (no GO! card: the game puts everyone where they start straight away)
const warmUI = (() => {
  const st = document.createElement('style'); st.textContent = `
#warm-bar { position: fixed; left: max(10px, env(safe-area-inset-left)); top: calc(max(10px, env(safe-area-inset-top)) + 48px); z-index: 21; display: none; flex-direction: column; align-items: flex-start; gap: 5px; pointer-events: none; max-width: min(260px, 66vw); text-align: left; }      /* (a corner, not across the screen) */
body.flat #warm-bar.on { display: flex; } body.gameover #warm-bar, body.paused #warm-bar { display: none !important; }
#warm-bar .wl { font: 900 12px Arial, sans-serif; letter-spacing: 1px; color: #f0b440; background: rgba(10,14,40,0.88); border: 2px solid rgba(240,180,64,0.7); border-radius: 12px; padding: 5px 12px; box-shadow: 0 4px 14px rgba(0,0,0,0.45); }
#warm-bar button { pointer-events: auto; font: 900 15px "Arial Black", Arial, sans-serif; padding: 8px 18px; border-radius: 16px; border: 3px solid #111; background: #f0b440; color: #0b1238; box-shadow: 0 5px 0 #8a5a14, 0 0 22px rgba(240,180,64,0.4); animation: wbpulse 1s ease-in-out infinite alternate; cursor: pointer; }
#warm-bar button:active { transform: translateY(3px); box-shadow: 0 2px 0 #5a7a44; }
@keyframes wbpulse { to { box-shadow: 0 5px 0 #8a5a14, 0 0 34px rgba(240,180,64,0.7); } }
#warm-bar .ww { font: 800 13px Arial, sans-serif; color: #fff; background: rgba(0,0,0,0.6); border-radius: 12px; padding: 7px 14px; }`;
  document.head.appendChild(st);
  const esc = (t) => String(t == null ? '' : t).replace(/[<>&"]/g, '');
  const el = document.createElement('div'); el.id = 'warm-bar'; document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target.closest('button')) { initAudio(); warmStart(); } });
  let key = '';
  const pw = document.getElementById('pause-warm'); if (pw) pw.addEventListener('click', () => { setPaused(false); initAudio(); warmStart(); });      // (the pause menu's START: the way in from a headset)
  const draw = () => { const on = !!warm && director.running; el.classList.toggle('on', on); document.body.classList.toggle('warming', on);
    if (pw) { pw.style.display = on && net.host ? '' : 'none'; if (on) pw.textContent = '\uE004 START ' + (PAUSE_MODES[warm.mode] ? PAUSE_MODES[warm.mode][1] : warm.mode.toUpperCase()); }
    if (!on) { key = ''; return; }
    const name = PAUSE_MODES[warm.mode] ? PAUSE_MODES[warm.mode][1] : warm.mode.toUpperCase(), n = net.players.size + 1, k = `${net.host}|${name}|${n}|${net.hostName}`; if (k === key) return; key = k;
    el.dataset.mt = modeTheme(warm.mode);
    el.innerHTML = `<div class="wl"><b>WARM-UP</b>${n} IN THE GAME · ${esc(name)} NEXT</div>` + (net.host ? `<button type="button">${iconSvg('play')} START ${esc(name)}</button>` : `<div class="ww">${iconSvg('wait')} Have a wander: ${esc(net.hostName || 'the host')} starts it when everyone's here</div>`); };
  return { draw };
})();

// once a game's people are in: build their shaders (and their shadows') now, not the first time each is seen (shaderwarm.js)
// (a character's model has just loaded: once the last of a batch is in, build its shaders too)
{ let t = null; window.__onModelReady = () => { if (director.fives) return;      /* (KICK ABOUT readies its own people: js/fives/warm.js) */ clearTimeout(t); window.__shaderWarm = null; ++warmGen; t = setTimeout(rewarm, 500); }; }
// (then your own first-person arms and what they'd hold through their lens (fparms.js warmUp): built with the level's,
// not the first time a hand's wanted in play (food picked up, a knock-down), and counted in the same warm-up. The last
// one asked for says when it's done (warmGen, up top): an earlier one's arms finishing later never says so for it)
const fpWarm = () => { if (fivesOn || !player.flatMode || renderer.xr.isPresenting) return Promise.resolve();
  const seen = new Set(), things = []; for (const it of items.items) { if (it.dead || !it.obj || seen.has(it.type)) continue; seen.add(it.type); things.push(it.obj); }
  return fpArms.warmUp(net.char || 'ronnie', things).catch(() => {}); };
function warmAll() { const gen = ++warmGen; return warmShaders(renderer, scene, camera).then(r => fpWarm().then(() => r)).then(r => { if (gen === warmGen) window.__shaderWarm = r; return r; }); }
function rewarm() { window.__shaderWarm = null; ++warmGen; setTimeout(() => { if (fivesOn || renderer.xr.isPresenting || window.__glLost) { window.__shaderWarm = { skipped: true }; return; }      /* (KICK ABOUT readies all it shows itself, js/fives/warm.js: 45 stand-ins built side by side with it held up its line-up) */ warmAll().catch(() => {}); }, 300); }
function chosenMode() { const m = ['classic', 'intervention', 'veggie', 'catch'].includes(SEL.mode) || !SEL.mode ? 'everyone' : SEL.mode; return /^(imposter|prophunt)/.test(m) && !(window.ronnieMP && window.ronnieMP.role) ? 'everyone' : m; }   // old links still work
{ const pf = document.getElementById('play-flat'); pf.addEventListener('click', startFlat); pf.disabled = false; pf.innerHTML = (window.PlayPoster ? window.PlayPoster.label('play') : 'PLAY'); }

// ---------------- Enter VR ----------------
const vrBtn = document.getElementById('enter-vr');
const status = document.getElementById('status');
async function setupVR() {
  // (the VR button only shows on something that can actually do VR: a headset, or a computer with one plugged in)
  status.textContent = '';
  if (!vrOn() || !('xr' in navigator)) { vrBtn.hidden = true; window.__menuVRSession = null; return; }      // (VR is paused: config.js VR_ENABLED)
  const ok = await navigator.xr.isSessionSupported('immersive-vr').catch(() => false);
  if (!ok) { vrBtn.hidden = true; return; }
  vrBtn.hidden = false; vrBtn.disabled = false; vrBtn.innerHTML = (window.PlayPoster ? window.PlayPoster.label('vr') : 'PLAY IN VR'); document.body.classList.add('vr-capable');
  const pf = document.getElementById('play-flat'); if (pf) pf.innerHTML = (window.PlayPoster ? window.PlayPoster.label('screen') : 'PLAY ON SCREEN');
  let session = null;
  const begin = async (handed) => {
    initAudio();
    if (session) { session.end(); return; }
    try {
      if (handed) { session = handed; if (window.__menuVRRelease) window.__menuVRRelease(); }     // already in the headset from the menu
      else session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] });
      session.addEventListener('end', () => { session = null; vrBtn.innerHTML = (window.PlayPoster ? window.PlayPoster.label('vr') : 'PLAY IN VR'); document.body.classList.remove('in-vr'); camera.position.set(0, 1.6, 0); });
      await renderer.xr.setSession(session);
      // a session carried on from the menu already has its controllers: they never "connect" again, so the hands
      // wouldn't show until a controller went to sleep and woke up. Tell the game about them straight away.
      if (session.inputSources && session.inputSources.length) { try { const ev = new Event('inputsourceschange'); ev.added = [...session.inputSources]; ev.removed = []; session.dispatchEvent(ev); } catch (e) { console.warn('controllers', e); } }
      if (player.flatMode) { player.flatDrop(); player.flatMode = false; if (player.flatGrip) player.flatGrip.visible = false; touch.show(false); document.body.classList.remove('flat'); }
      vrBtn.innerHTML = (window.PlayPoster ? window.PlayPoster.label('exit') : 'EXIT VR');
      document.body.classList.add('in-vr');
      startOnce();
    } catch (err) {
      status.textContent = 'Could not start VR: ' + err.message;
      if (handed) { try { handed.end(); } catch (e) {} status.textContent = 'Press PLAY IN VR to carry on in the headset.'; }
      session = null;
    }
  };
  vrBtn.addEventListener('click', () => begin());
  // pressed PLAY on the floating menu in VR: carry straight on in the same session
  const handed = window.__menuVRSession; window.__menuVRSession = null;
  if (handed) begin(handed);
}
setupVR();
document.getElementById('sound').addEventListener('click', () => { initAudio(); sfx('chomp'); });

// Keep at least ~75° of horizontal view, so portrait phones aren't looking through a letterbox.
function fitCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  const hHalf = Math.tan(THREE.MathUtils.degToRad(37.5));
  camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(hHalf / aspect)), 60, 100); camera.userData.fov0 = camera.fov;      // (fov0: unzoomed, for your arms' lens: fparms.js)
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
fitCamera();
window.addEventListener('resize', fitCamera);
// ---------------- getting ready in quiet moments ----------------
// Things that take a while to make the first time (each of the belly's looks) are made beforehand, one piece at a time,
// while nothing much is happening (before PLAY, or when a frame finishes early), not the moment they're needed (growing
// a size stopped the game dead for a third of a second on a phone)
{ const jobs = fivesOn ? [] : [() => player.bellyModel ? player.bellyModel.warm() : true, warmFood];      // (KICK ABOUT: no belly of yours to see, no food about to be bitten)
      // (no belly yet: keep the job for later)
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 3000 }) : (f) => setTimeout(() => f({ timeRemaining: () => 8 }), 400);
  let lastDone = performance.now();
  const tick = (dl) => { if (!jobs.length) return; const ready = document.body.classList.contains('ready');      // (while the loading screen's still up, any gap counts: nothing's being played yet)
    // (a device that never has a quiet moment (every frame runs long): one piece anyway every 1.5s, so the looks still get
    // made before they're wanted instead of waiting forever and the game stopping dead at the next size)
    if (ready && dl.timeRemaining() <= 6 && performance.now() - lastDone > 1500) { try { if (!jobs[0]()) jobs.shift(); } catch (e) { jobs.shift(); } lastDone = performance.now(); }
    else if (!ready || dl.timeRemaining() > 6 || !player.flatMode && !renderer.xr.isPresenting) { lastDone = performance.now();
      // (as many pieces as fit in the spare time the browser gives us, not one per quarter second: on a slow device that
      // took so long the belly could still be unmade when you grew)
      let n = 0; do { try { if (!jobs[0]()) jobs.shift(); } catch (e) { jobs.shift(); } n++; } while (jobs.length && n < 20 && (dl.timeRemaining() > 6 || !ready && n < 4)); }
    if (jobs.length) setTimeout(() => idle(tick), 60); };
  setTimeout(() => idle(tick), 300); }
// ---------------- memory (phones close a page that uses too much: see memory.js) ----------------
// once, just after the level's ready: draw the whole level into a single pixel, so every shape and picture is sent to the
// graphics chip now (and their spare copies let go of straight away), instead of bit by bit as you walk round and film
// emotes from new angles (memory creeping up the longer you played, and a stutter each time a new room came into view).
// Drawn in one plain stand-in material (a handful of tiny programs, built once), the pictures sent on their own: drawn in
// their own materials, this one frame built every shader the level needs in one go (23 to 29 on a first Search & Destroy,
// a hitch and a peak for a phone: tests/shaderburst.test.mjs). Those are built a beat later, a few at a time (shaderwarm.js)
// (sendFresh, below runGame: in turns, js/drawturns.js, and only what's not been sent yet: once behind the loading screen, then again a beat into the
// game for whoever's turned up since)
async function warmUpload(how = null) { G.sending = (G.sending || 0) + 1; try { await sendFresh(W, camera, () => gone, how); } finally { G.sending--; } }
{ let released = false, ticks = 0;
  setInterval(() => {
    if (!document.body.classList.contains('ready') || window.__glLost || G.sending || G.firstHeld) return; ticks++;      // (nor while the shapes and pictures are still going up, in turns: one emptied before its turn went up blank, and the graphics error it left turned the glow off)
           // (nothing's let go of while the 3D context is lost: its objects belong to the old one)
    try {
      if (ticks === 1 && window.__ls) { const was = window.__crashStep; window.__ls('food'); if (/^playing/.test(was || '')) window.__crashStep = was; }      // (already playing: a phone that closes the page an hour on isn't 'loading: food')
      if (ticks === 1 && !fivesOn && !renderer.xr.isPresenting) { warmUpload().catch(e => console.warn('warm', e)); return; }
      // (every shader built a beat later, in the background (shaderwarm.js): not in the same moment as every picture and
      // shape going to the chip, with their spare copies still held. Both at once was the peak an iPhone closed the page at)
      if (ticks === 2 && fivesOn) window.__shaderWarm = { skipped: true }; else if (ticks === 2 && !renderer.xr.isPresenting) warmAll().catch(e => console.warn('shaders', e));      // (one asked for since, a game's start: that one says when it's all done)
      if (!released && ticks > 2) { if (!releaseLevelGeometry(levelMeshes, 150)) released = true; }
      { releaseTextures(renderer, scene); releaseLevelCanvases(renderer); }      // (from the first beat: what warmUpload just sent lets go of its spare copy now)
      sweep(scene);
    } catch (e) { console.warn('memory', e); }
  }, 2000); }

// ---------------- modes ----------------
function resetRonnie() {
  player.clearEffects(); G.fxTintT = 0; attackFx.removeAll(); powerups && powerups.reset();
  G.combo = 0; G.comboAt = -99; G.bestCombo = 0; G.fillShown = null; G.meterFlash = 0;
  G.bulk = 0; G.stage = 0; G.eaten = 0; G.swats = 0; G.locoT = 0; G.stoutT = 0; G.gagT = 0;
  G.scaleFrom = player.scale; G.scaleTo = 1; G.scaleT = player.scale === 1 ? 1 : 0;
  player.setBelly(STAGES[0].belly); setPitchScale(1); stopLocoMusic(); room.hemi.color.set(0xc9d6ff);
  for (const it of items.items.slice()) if (it.temp || it.incoming || it.empty || it.def.veg || it.def.stout || it.def.shake) items.remove(it);
  tommy.state = 'idle'; if (tommy.rag.mode !== 'anim') tommy.rag.placeAt(tommy.pos.x, tommy.pos.z, tommy.rag.yaw); tommy.attackTimer = 12;
  G.wristDirty = true;
}
const director = new Director({
  scene, room, physics, player, items, words, G, tommy, cast, onThrow, addBulk, resetRonnie, fx: attackFx, crumbs,
  showBanner: (a, b, o) => showBanner(a, b, o),
  onGameOver: (lines) => gameOver(lines), placeReceipt: () => placeReceipt(), receiptBox: () => receiptBox(), receiptAt: (at) => receiptAt(at),
  // IMPOSTER (multiplayer): the whole game lives in imposter.js
  makeImposter: (n) => new Imposter({ scene, room, player, net, mp, words, renderer, camera, items, tommy, weather, selfBody: () => selfBody, showBanner: (a, b, o) => showBanner(a, b, o),
    restart: () => hostNewGame(director.fullMode), leave: () => leaveGame() }, n),
  // BOSS FIGHT: the whole fight lives in boss.js
  makeBoss: () => new BossFight({ selfBody: () => selfBody, scene, room, physics, player, items, words, crumbs, G, cast, director, net, mp, camera, renderer, fx: attackFx, hint: (t) => touch.hint(t), showBanner: (a, b) => showBanner(a, b) }),
  // PROP HUNT (multiplayer): the whole game lives in prophunt.js
  makePropHunt: () => new PropHunt({ scene, room, player, net, mp, words, renderer, camera, items, selfBody: () => selfBody, showBanner: (a, b, o) => showBanner(a, b, o), leave: () => leaveGame(), makePuppet: (p) => net.makeAvatar ? net.makeAvatar(p) : null }),
  // SEARCH AND DESTROY (solo with bots, or a room): the whole game lives in snd.js; its bots are drawn like other players
  makeSnd: () => new (director.gg ? GunGame : SearchDestroy)({ scene, room, player, net, mp, words, renderer, camera, items, crumbs, director, banner, selfBody: () => selfBody, showBanner: (a, b, o) => showBanner(a, b, o), makePuppet: (p) => net.makeAvatar ? net.makeAvatar(p) : null }),
  // KICK ABOUT (the cage, solo with bots or a room): the whole game lives in js/fives/index.js, which is only fetched for it
  makeFives: () => { const front = FIVES && FRONT; if (FIVES) FRONT = null; if (FIVES) return FIVES.start({ kit: KIT, front, scene, room, player, net, mp, renderer, items, director, touch, weather, makePuppet: (p) => net.makeAvatar ? net.makeAvatar(p) : null, send: warmUpload, leave: () => leaveGame(), ids: idsNow, ours: (a, b) => W.also.push([a, b]), again: () => hostNewGame(saladOn ? 'salad' : trolleyOn ? 'trolley' : 'fives'), pause: () => setPaused(true) });
    getJs(MATCH).then(m => m.ready()).then(m => { FIVES = m; if (!gone && isMatch(director.mode) && !director.fives) director.start(director.mode); }).catch(e => console.error('fives', e)); return null; },
  hint: (t) => touch.hint(t),
  stageName: () => stageNameOf(G.stage), stageNo: () => G.stage,
  // points that pop bubbles / press board buttons: palms, fingertips and held food
  popPoints: (fingers) => {
    const pts = [];
    if (!renderer.xr.isPresenting) return pts;
    for (const h of player.hands) {
      if (!h.tracked) continue;
      pts.push(h.palm);
      if (h.held) pts.push(h.held.pos);
      if (fingers && h.isHand && h.hand.joints['index-finger-tip']) pts.push(h.hand.joints['index-finger-tip'].getWorldPosition(new THREE.Vector3()));
      if (fingers && !h.isHand) pts.push(h.pos.clone().addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(h.quat), 0.08));
    }
    return pts;
  },
});
// what characters need to know about Ronnie each frame
const ctx = {
  head: player.head, fwd: player.fwd, mouth: player.mouth, player,
  handPos: () => {
    if (player.flatMode) return player.flatAnchorPos();
    const h = player.hands.filter(h => h.tracked).sort((a, b) => b.palm.y - a.palm.y)[0];
    return h ? h.palm.clone() : player.head.clone().addScaledVector(player.fwd, 0.4);
  },
  // Dylan grabs onto whichever hand is closest
  attachPoint: (who) => {
    const tip = who.rag.tip('lArmR', new THREE.Vector3());
    if (player.flatMode) return tip.distanceTo(player.flatAnchorPos()) < 0.5 ? { body: player.flatBody, speed: 0 } : null;
    let best = null, bd = 0.45;
    for (const h of player.hands) if (h.tracked && h.body && h.palm.distanceTo(tip) < bd) { bd = h.palm.distanceTo(tip); best = h; }
    return best ? { body: best.body, get speed() { return best.speed; } } : null;
  },
};

// ---------------- chat (multiplayer): a button under PAUSE, a box to type in, and a little log under the Eat Meter
function wrapText(g, text, maxW) { const words = text.split(' '), out = []; let ln = ''; for (const w of words) { const t = ln ? ln + ' ' + w : w; if (g.measureText(t).width > maxW && ln) { out.push(ln); ln = w; } else ln = t; } if (ln) out.push(ln); return out; }
const chatUI = (() => {
  const st = document.createElement('style'); st.textContent = `
/* (PAUSE, CHAT and VOICE stay on top in the corner, over Search & Destroy's full-screen shop and scoreboard too, whose tops
   start under them on a phone) */
body.sd-pick-on :is(#menu-btn, #chat-btn, #vc-bar), body.sd-board-on :is(#menu-btn, #chat-btn, #vc-bar) { z-index: 62 !important; }
#chat-btn { position: fixed; top: calc(max(10px, env(safe-area-inset-top)) + 40px); right: max(10px, env(safe-area-inset-right)); z-index: 20; display: none; font: 900 12px Arial, sans-serif; padding: 8px 12px; border-radius: 12px; border: 0; background: rgba(0,0,0,0.6); color: #fff; }
body.flat.mpon #chat-btn { display: block; }
body.compact-ui #chat-box { top: calc(max(10px, env(safe-area-inset-top)) + 56px); }
#chat-box { position: fixed; left: 50%; top: max(10px, env(safe-area-inset-top)); transform: translateX(-50%); z-index: 45; display: none; gap: 6px; background: var(--pop-bg, rgba(10,12,30,0.92)); padding: 8px; border-radius: var(--m-r-card, 16px); border: var(--m-edge-box, 3px solid #f0b440); width: min(520px, 92vw); box-sizing: border-box; }      /* (index.html's tokens: a pop-up box, a box to type in, SEND the brass button, X outlined) */
#chat-box.on { display: flex; } #chat-box input { flex: 1; min-width: 0; font: 700 16px Arial; padding: 9px 10px; border-radius: var(--m-r-chip, 10px); border: var(--m-edge-line, 0); background: rgba(6,10,34,0.9); color: var(--m-cream, #111); } #chat-box input::placeholder { color: var(--m-cream2, #777); opacity: 0.8; }
#chat-box button { font: 900 13px Arial; letter-spacing: 0.5px; border: 0; border-radius: var(--m-r-chip, 10px); padding: 0 12px; background: var(--m-brass-grad, #a8d08d); color: var(--m-ink, #111); box-shadow: 0 3px 0 var(--m-brass-sh, transparent); } #chat-box button.x { background: var(--m-fill, #444); color: var(--m-cream, #fff); border: var(--m-edge-line, 0); box-shadow: none; }
#chat-btn { position: fixed; }
body.compact-ui #menu-btn, body.compact-ui #chat-btn, body.compact-ui #vc-bar button { width: 54px; height: 54px; padding: 0; border-radius: 50%; font: 27px/50px Arial, sans-serif; box-sizing: border-box; text-align: center; background: var(--m-hud-bg, radial-gradient(circle at 50% 30%, #2c43a4, #0b1236 75%)); border: var(--m-edge-hud, 2px solid rgba(240,180,64,0.85)); box-shadow: var(--m-sh-hud, 0 3px 10px rgba(0,0,0,0.4)); color: #fff3d6; }
body.compact-ui :is(#menu-btn, #chat-btn, #vc-bar button) i.rsi svg { filter: drop-shadow(0 1px 0 rgba(6,10,34,0.95)); }      /* (2.31.119: navy and brass with a cream icon (icons.js hud*), easy to see; 54px, up from 46, the owner) */
body.compact-ui #vc-bar { gap: 6px; } body.hud-col #vc-bar { flex-direction: column; }      /* (hud-col: the corner's buttons stacked down the edge, layout()) */ body.compact-ui #vc-bar #vc-btn { position: relative; }
body.compact-ui #vc-bar #vc-btn.on { border-color: #a8d08d; box-shadow: 0 0 0 2px rgba(168,208,141,0.35), 0 3px 10px rgba(0,0,0,0.4); } body.compact-ui #vc-bar #vc-mute.on { border-color: #ff6b5e; }
body.compact-ui #menu-btn:active, body.compact-ui #chat-btn:active, body.compact-ui #vc-bar button:active { transform: scale(0.92); }
#chat-badge { position: absolute; top: -8px; right: -8px; min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box; border-radius: 10px; background: #ff3b3b; color: #fff; font: 900 12px/16px Arial, sans-serif; border: 2px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.5); animation: cbpop .3s cubic-bezier(.2,1.6,.4,1); } #chat-badge[hidden] { display: none; } @keyframes cbpop { from { transform: scale(0); } }
#chat-log { position: fixed; z-index: 19; pointer-events: none; display: none; flex-direction: column; gap: 3px; max-width: 46vw; }
body.flat.mpon #chat-log { display: flex; }
#chat-log div { font: 700 12px Arial, sans-serif; color: #fff; background: rgba(0,0,0,0.55); padding: 3px 8px; border-radius: 8px; text-shadow: 0 1px 2px #000; transition: opacity .6s; }
#chat-log div b { color: #f0b440; }`;
  document.head.appendChild(st);
  const btn = document.createElement('button'); btn.id = 'chat-btn'; btn.textContent = '\uE0B2 CHAT'; document.body.appendChild(btn);
  const box = document.createElement('div'); box.id = 'chat-box'; box.innerHTML = '<input id="chat-in" maxlength="90" placeholder="Say something…" enterkeyhint="send" autocomplete="off"><button id="chat-send">SEND</button><button class="x" id="chat-x">\uE04C</button>'; document.body.appendChild(box);
  const log = document.createElement('div'); log.id = 'chat-log'; document.body.appendChild(log);
  const inp = box.querySelector('input');
  const close = () => { box.classList.remove('on'); inp.blur(); };
  const send = () => { if (mp.chat(inp.value)) inp.value = ''; close(); };
  btn.innerHTML = '\uE0B2<span class="cb-l"> CHAT</span><span id="chat-badge" hidden>0</span>'; let unread = 0;
  const badge = () => { const b = btn.querySelector('#chat-badge'); b.hidden = !unread; b.textContent = unread > 9 ? '9+' : String(unread); };
  btn.addEventListener('click', () => { box.classList.add('on'); unread = 0; badge(); setTimeout(() => inp.focus(), 30); });
  box.querySelector('#chat-send').addEventListener('click', send); box.querySelector('#chat-x').addEventListener('click', close);
  inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') send(); if (e.key === 'Escape') close(); });
  inp.addEventListener('keyup', (e) => e.stopPropagation());
  const add = (name, text, mine) => { if (!mine && !box.classList.contains('on')) { unread++; badge(); } const d = document.createElement('div'); d.innerHTML = `<b></b> `; d.querySelector('b').textContent = name + ':'; d.appendChild(document.createTextNode(text)); log.appendChild(d);
    while (log.children.length > 5) log.firstChild.remove(); setTimeout(() => { d.style.opacity = '0'; setTimeout(() => { d.remove(); layout(); }, 700); }, 15000); layout(); };
  // THE SCREEN'S EDGES, laid out so nothing sits on anything else (phones especially):
  //   left column:  the Eat Meter (drawn in 3D), then the room chip, then the chat lines
  //   right column: PAUSE, CHAT, VOICE, then who's talking
  //   middle:       the NEXT ATTACK pill and the hints go below whichever columns they'd otherwise run into
  const R = (el) => { if (!el) return null; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return null; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; };
  // the top-left box this mode shows: a game's own (#tl-hud, the eat-off's #eo-hud: sized by a CSS scale) or else the eat
  // meter (a 3D box: player.wristFit). Each grows from its top-left corner. -> its rect at full size (fit 1), set(fit),
  // rect(fit) (where it is at that size), or null
  const topBox = () => {
    for (const [id, v, on] of [['tl-hud', '--tlfit', (e) => e.classList.contains('on')], ['eo-hud', '--eofit', () => document.body.classList.contains('eo-on')], ['fv-score', '--fvfit', () => document.body.classList.contains('fives')]]) {      // (KICK ABOUT's score, js/fives/hud.js)
      const el = document.getElementById(id); if (!el || !on(el)) continue; const r = R(el); if (!r) continue;
      const f0 = parseFloat(el.style.getPropertyValue(v)) || 1;
      return { left: r.left, top: r.top, right: r.left + r.width / f0, bottom: r.top + r.height / f0, set: (f) => { if (Math.abs(f - f0) > 0.002) el.style.setProperty(v, f.toFixed(3)); }, rect: () => R(el) };
    }
    if (!player.wrist || !player.wrist.visible || player.wristParent !== player.camera || !player.wristNat) return null;
    const n = player.wristNat(), w = n.right - n.left, h = n.bottom - n.top;
    return { ...n, set: (f) => { player.wristFit = f; }, rect: (f) => ({ left: n.left, top: n.top, right: n.left + w * f, bottom: n.top + h * f }) }; };
  const over = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const inset = (k) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;visibility:hidden;padding-${k}:env(safe-area-inset-${k})`; document.body.appendChild(d); const v = parseFloat(getComputedStyle(d)['padding' + k[0].toUpperCase() + k.slice(1)]) || 0; d.remove(); return v; };
  let insets = null; const ins = () => insets || (insets = { t: inset('top'), r: inset('right'), l: inset('left'), b: inset('bottom') }); addEventListener('resize', () => { insets = null; }); G.safe = ins;
  const safeT = () => ins().t, safeR = () => ins().r, safeL = () => ins().l, safeB = () => ins().b;
  // the corner's buttons: icons only on a phone (in a row), words as well on a bigger screen
  const labels = () => { const c = document.body.classList.contains('compact-ui'), mb = document.getElementById('menu-btn'); if (mb) { mb.textContent = c ? '\uE04E' : '\uE04E PAUSE'; mb.setAttribute('aria-label', 'Pause'); }
    const cb = document.getElementById('chat-btn'); const cl = cb && cb.querySelector('.cb-l'); if (cl) cl.textContent = c ? '' : ' CHAT'; if (cb) cb.setAttribute('aria-label', 'Chat');
    window.__vcDraw && window.__vcDraw(); };
  const layout = () => {
    const narrow = innerWidth < 760 || innerHeight < 500, gap = 6, $ = (id) => document.getElementById(id);      // (a phone either way up)
    const put = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto'; el.style.transform = 'none'; };
    const unput = (el) => { el.style.left = ''; el.style.top = ''; el.style.right = ''; el.style.transform = ''; };
    const placed = [];      // (everything already laid out: nothing after it may sit on it)
    { const ws = player.wristSafe || (player.wristSafe = {}); ws.t = safeT(); ws.l = safeL(); }      // (the eat meter keeps inside the notch too)
    // the right column first: PAUSE, then CHAT and VOICE in a room, Run the Pub's orders, the eat-off's score
    let ry = null, rightLeft = innerWidth;
    // (a phone: PAUSE, CHAT and VOICE as one row of round icons in the corner, not a tall stack of wide buttons)
    const compact = narrow; if (document.body.classList.contains('compact-ui') !== compact) { document.body.classList.toggle('compact-ui', compact); labels(); }
    const side = compact && innerWidth >= 760;      // (a phone on its side: little height, so the room chip joins the row along the top)
    const ROW = ['menu-btn', 'chat-btn', 'vc-bar'];
    // THE TOP BAR (the owner's rule, 2026-12-06: no UI on a button and no button on UI; where they'd meet, the layout makes
    // room): the top-left box (a game's own, or the eat meter) gets the width the corner's buttons leave it, however many
    // are showing (PAUSE on your own; PAUSE, CHAT, VOICE and MUTE in a room). It shrinks to fit, to 0.8 at most; if that's
    // not enough on an upright phone, the buttons stack down the right-hand edge instead of along the top and the box
    // takes the width they leave (shrinking again only if it must, never under 0.6). Ian's Barbecue's grill clock in a
    // room on an iPhone: the voice button sat on its KO stars.
    const box = topBox(), btns = ['menu-btn', 'chat-btn', 'vc-btn', 'vc-mute'].map(id => R($(id))).filter(Boolean);
    const na = $('nextAttack'), nz = na && na.style.display === 'block' && na.classList.contains('ring') ? na.offsetWidth : 0;
    const xr0 = innerWidth - Math.max(10, safeR()), top0 = Math.max(10, safeT()), upright = compact && !side && innerHeight > innerWidth;
    let stack = false;
    if (compact && box && btns.length > 1 && upright) { const rowW = btns.reduce((s, b) => s + b.width, 0) + gap * (btns.length - 1), rowB = top0 + Math.max(...btns.map(b => b.height));
      stack = box.top < rowB && (xr0 - rowW - gap - box.left) / (box.right - box.left) < 0.8; }
    if (document.body.classList.contains('hud-col') !== stack) document.body.classList.toggle('hud-col', stack);
    if (compact) { let xr = xr0, yc = top0, top = null, rowH = 0;
      for (const id of ROW) { const el = $(id), r = R(el); if (!r) continue;
        if (stack) put(el, xr0 - r.width, yc);
        else { if (top === null) { top = top0; rowH = r.height; } put(el, xr - r.width, top + Math.max(0, (rowH - r.height) / 2)); }
        const r2 = R(el); xr = r2.left - gap; yc = r2.bottom + gap; rightLeft = Math.min(rightLeft, r2.left); placed.push(r2); ry = Math.max(ry || 0, r2.bottom + gap); } }
    else for (const id of ['menu-btn', 'chat-btn', 'vc-bar']) { const el = $(id); if (el && el.dataset.rowed) { unput(el); } }
    // (CHAT's typing box, with the corner's buttons stacked down the edge of an upright phone: beside them, not on CHAT and
    // VOICE; 2.31.369)
    { const cb = $('chat-box'), col = stack ? ROW.map(id => R($(id))).filter(Boolean) : [];
      if (cb && col.length) { const l = Math.round(Math.max(10, safeL())), w = Math.round(Math.min(...col.map(r => r.left)) - gap - l); cb.style.left = l + 'px'; cb.style.transform = 'none'; cb.style.width = w + 'px'; }
      else if (cb && cb.style.width) { cb.style.left = ''; cb.style.transform = ''; cb.style.width = ''; } }
    // (the box's size: the room left beside whichever corner buttons are level with it)
    let m = null;
    if (box) { const btnR = ['menu-btn', 'chat-btn', 'vc-bar'].map(id => R($(id))).filter(b => b && b.top < box.bottom && b.bottom > box.top && b.right > box.left);
      let f = btnR.length ? Math.max(0.6, Math.min(1, (Math.min(...btnR.map(b => b.left)) - gap - box.left) / (box.right - box.left))) : 1;
      // (the round clock's in the middle: the box makes a bit of room for it where a bit is all it takes. A wide one (Ian's Barbecue) keeps its size, and the clock goes under it)
      const nf = nz ? (innerWidth / 2 - nz / 2 - gap - box.left) / (box.right - box.left) : 1; if (nf >= 0.78) f = Math.min(f, nf);
      box.set(f); m = box.rect(f); }
    if (m) placed.push(m);
    // THE NEXT ATTACK (attackfx.js drawClock): the round clock at the top in the middle, level with the box and PAUSE. In a room on an
    // upright phone that's where the corner's buttons are, so it goes just under them, and under a wide box; a computer or a phone on
    // its side: beside what's in the way if there's room, before under it. Everything else keeps off it
    let naR = null;
    // SEARCH & DESTROY'S AND GUN GAME'S SCOREBOARD (js/sndhud.js; it's drawn in em, 30.2 by 10.2, so its size is one number). An upright
    // phone on your own: the top left, beside PAUSE, as wide as that leaves it. In a room the corner's three buttons (and the room chip)
    // have that row, so it's under them, all the width. A phone on its side, a tablet, a computer: the middle of the top
    const sb = $('sd-top'), sbr0 = R(sb); let sbR = null;
    if (sbr0) { const L = Math.max(10, safeL()), up = innerHeight > innerWidth && innerWidth < 700, chip = $('mp-chip'), chipOn = !!chip && chip.classList.contains('on'), beside = rightLeft - gap - 2 - L, own = up && !chipOn && beside >= 214;
      const top = up && !own ? Math.max(top0, ry || 0) : top0, em = up ? Math.min(own ? beside / 30.2 : (innerWidth - 2 * L) / 30.2, innerHeight < 620 && !own ? 8.6 : 10) : innerHeight < 520 ? 7.7 : innerWidth >= 1100 ? 11 : 10, w = 30.2 * em;
      const x = up ? L : Math.round(Math.max(L, Math.min(innerWidth / 2 - w / 2, rightLeft - gap - 2 - w))), fs = em.toFixed(2) + 'px'; if (sb.style.fontSize !== fs) sb.style.fontSize = fs; put(sb, x, Math.round(top)); sbR = { left: x, right: x + w, top, bottom: top + 10.2 * em }; placed.push(sbR);
      { const q = R($('chat-box')); sb.classList.toggle('undr', !!q && q.left < sbR.right && q.right > sbR.left && q.top < sbR.bottom && q.bottom > sbR.top); } }      // (typing: the box opens where the scoreboard is, so it's out of sight till you've sent it, not half behind it)
    // (Run the Pub's two boxes, Imposter's jobs and a boss's bars go under the box on an upright phone: the round clock there pushed them into the middle of the screen, so it's under them, at the left edge)
    const naLow = nz && !side && innerHeight > innerWidth && innerWidth < 700 && (!!R($('rp-orders')) || !!R($('imp-tasks')) || !!R($('boss-hud')));
    if (nz && !naLow) { const w = nz, L0 = Math.round(innerWidth / 2 - w / 2), at = (x, y) => ({ left: x, right: x + w, top: y, bottom: y + w }), clear = (r) => !placed.some(p => p.left < r.right + gap && p.right > r.left - gap && p.top < r.bottom + gap && p.bottom > r.top - gap); let r = at(L0, top0);
      if (!clear(r) && !upright && m && clear(at(Math.round(m.right + gap + 2), top0)) && m.right + gap + 2 + w < rightLeft - gap) r = at(Math.round(m.right + gap + 2), top0);
      for (let k = 0; k < 6 && !clear(r); k++) r = at(L0, Math.max(...placed.filter(p => p.left < r.right + gap && p.right > r.left - gap && p.top < r.bottom + gap && p.bottom > r.top - gap).map(p => p.bottom)) + gap + 1);
      put(na, r.left, Math.round(r.top)); naR = r; placed.push(r); }
    player.wristPin = naR && m && naR.left - m.right < 60 && naR.top < m.bottom ? naR.left - 8 : 0;
    const rpTight = compact && innerWidth < innerHeight && !(innerWidth >= 760);
    for (const id of compact ? (rpTight ? ['snackscore'] : ['rp-orders', 'snackscore']) : ['menu-btn', 'chat-btn', 'vc-bar', 'rp-orders', 'snackscore']) { const el = $(id), r = R(el); if (!r) continue;
      if (ry !== null) el.style.top = ry + 'px'; const r2 = R(el); ry = r2.bottom + gap; rightLeft = Math.min(rightLeft, r2.left); placed.push(r2); }
    for (const id of ['menu-btn', 'chat-btn', 'vc-bar']) { const el = $(id), v = compact ? '1' : ''; if (el && el.dataset.rowed !== v) el.dataset.rowed = v; }
    let rightBottom = ry === null ? 0 : ry;
    const drop = (el) => { let r = R(el); for (let k = 0; k < 8 && r; k++) { const hit = placed.find(p => over(r, p)); if (!hit) break; el.style.top = (hit.bottom + gap) + 'px'; r = R(el); } return r; };
    let chipLeftB = 0, chipB = 0;
    // THE ROOM CHIP (5 · CODE): top centre, level with PAUSE / CHAT / VOICE. An upright phone has no room in the
    // middle (the top-left box and the buttons meet there), so it goes just under the buttons, in their corner
    // (RUN THE PUB in a room on an upright phone, the buttons stacked: its TO DO and ORDERS need the room under the box,
    // so the chip shrinks to its head count (the code's in its list) and goes down the edge with the buttons)
    // (and anywhere else the place under the box would be down in the middle of the screen: the eat-off's tall box on a
    // 375x667 phone put the chip at y 195-232, in the clear middle; 2.31.403)
    { const chip = $('mp-chip'), pop = $('roster-pop'), naLo = !!naR && !!m && naR.top > m.bottom - 4, mini = !!chip && !m ? !!sbR && upright && sbR.bottom + gap + chip.offsetHeight > innerHeight * 0.3 : !!chip && (stack ? !!R($('rp-orders')) || m.bottom + gap + chip.offsetHeight > innerHeight * 0.3 || naLo : !!naR && !side && innerHeight > innerWidth && innerWidth - 160 < naR.right + gap && naR.bottom + gap + 38 > innerHeight * 0.3);      // (or the round clock's under the box, where it goes; a small phone: it'd be under the clock then, in the middle of the screen. SEARCH & DESTROY and GUN GAME on a small phone: under the scoreboard, its code's end was in the middle of the screen)
      if (chip && chip.classList.contains('mini') !== mini) chip.classList.toggle('mini', mini);
      const cr0 = R(chip);
      if (chip && cr0 && chip.classList.contains('on')) {
        const mb = R($('menu-btn')), rowT = mb ? mb.top : Math.max(10, safeT()), rowH = mb ? mb.height : cr0.height, upright = compact && !side && innerHeight > innerWidth;
        if (!upright) { let cx = Math.round(sbR ? Math.max(10, safeL()) : innerWidth / 2 - cr0.width / 2); if (m && cx < m.right + gap) cx = Math.round(m.right + gap); if (naR && cx < naR.right + gap && cx + cr0.width > naR.left - gap) cx = naR.right + gap + cr0.width <= rightLeft - gap ? Math.round(naR.right + gap) : m && naR.left - gap - cr0.width >= m.right + gap ? Math.round(naR.left - gap - cr0.width) : cx;      // (beside the round clock)
          if (cx + cr0.width > rightLeft - gap) cx = Math.round(rightLeft - gap - cr0.width);
          put(chip, cx, Math.round(rowT + (rowH - cr0.height) / 2)); }
        else if (!m) { put(chip, Math.round(Math.max(10, safeL())), Math.round(rowT + (rowH - cr0.height) / 2)); }      // (no top-left box: the room code takes that corner)
        else if (mini) put(chip, Math.round(xr0 - cr0.width), Math.round(rightBottom));
        else if (stack) put(chip, Math.round(rightLeft - gap - cr0.width), Math.round(m.bottom + gap));      // (the buttons stacked down the edge: beside them, under the box)
        else put(chip, Math.round(innerWidth - Math.max(10, safeR()) - cr0.width), Math.round(rightBottom));
        let cr = drop(chip); if (cr) { placed.push(cr); if (mini && m) { rightLeft = Math.min(rightLeft, cr.left); rightBottom = cr.bottom + gap; } else chipB = cr.bottom; if (upright && m && !stack) rightBottom = Math.max(rightBottom, cr.bottom + gap); if (upright && !m) chipLeftB = cr.bottom + gap; if (pop && R(pop)) put(pop, Math.max(6, Math.min(cr.left, innerWidth - R(pop).width - 6)), cr.bottom + 4); } }
      else if (chip) { unput(chip); if (pop) unput(pop); } }
    // (THE EAT-OFF's box, eatoffhud.js, is the top-left box: topBox() above, and everything goes under it)
    // the Boss Fight's health bar: along the top, under the corner's buttons on a phone (they're a row now: it gets the width)
    const bh = $('boss-hud'); let bhr = null;
    if (bh) { if (bh.dataset.top0 === undefined) bh.dataset.top0 = bh.style.top || ''; bh.style.top = bh.dataset.top0;
      // (on a phone the boss's name and bars sit beside the corner's buttons and the co-op strip goes full width under them)
      const rsv = compact && rightLeft < innerWidth ? Math.max(0, Math.round(innerWidth - rightLeft + gap - Math.max(8, safeR()))) + 'px' : '0px'; if (bh.style.getPropertyValue('--bhr') !== rsv) bh.style.setProperty('--bhr', rsv);
      bhr = R(bh);
      if (bhr) { const head = R(bh.querySelector('.bh-head')) || bhr, hits = placed.filter(p => over(head, p));
        if (hits.length) { bh.style.top = (Math.max(...hits.map(p => p.bottom)) + gap) + 'px'; bhr = R(bh); }      // (under the corner's buttons only if its name and bars would sit on them)
        // (the co-op strip and the rest step down just past the buttons, not the whole bar)
        const tm = bh.querySelector('.bh-team'), cur = parseFloat(bh.style.getPropertyValue('--bht')) || 0; let tr = R(tm);
        if (tr) { const th = placed.filter(p => p.left < tr.right && p.right > tr.left && p.top < tr.bottom + cur && p.bottom > tr.top - cur), need = th.length ? Math.max(0, Math.max(...th.map(p => p.bottom)) + gap - (tr.top - cur)) : 0;
          if (Math.abs(need - cur) > 0.5) { bh.style.setProperty('--bht', need + 'px'); bhr = R(bh); } }
        placed.push(bhr); } }
    // then the left column, under the Eat Meter: a game's own panel (Imposter's jobs, Prop Hunt's feed, Run the Pub's
    // events), the room chip, the chat lines. Anything that would land on something already there steps down below it
    // (Search & Destroy's notes: top left, just under anything already placed that they'd sit on (the scoreboard, the room chip), a gap between; then nothing goes on them)
    let sdN = null; { const el = $('sd-left'); if (el && el.getClientRects().length) { if (el.style.top) el.style.top = ''; let r = el.getBoundingClientRect(); for (let k = 0; k < 4; k++) { const hits = placed.filter(p => p.left < r.right && p.right > r.left && p.top < r.bottom && p.bottom + gap > r.top); if (!hits.length) break; el.style.top = Math.round(Math.max(...hits.map(p => p.bottom)) + gap) + 'px'; r = el.getBoundingClientRect(); } placed.push(r); sdN = r; } }
    let y = Math.max(m ? m.bottom + gap : Math.max(10, safeT()), chipLeftB); const x = m ? Math.max(6, m.left) : Math.max(10, safeL());
    if (bhr && bhr.left < x + 200) y = Math.max(y, bhr.bottom + gap);      // (nothing on the left goes up under the boss's bar)
    // RUN THE PUB on an upright phone: TO DO (left) and ORDERS (right) side by side under the box, short versions of both
    // (body.rp-tight), and never further down than 30% of the screen: the middle stays clear for the game and its banners
    const rpO = $('rp-orders'), rpE = $('rp-events'), tight = compact && !side && innerHeight > innerWidth && !!R(rpO);
    if (document.body.classList.contains('rp-tight') !== tight) document.body.classList.toggle('rp-tight', tight);
    // (with the corner's buttons stacked down the edge, the two go beside them, under the box and the room chip)
    if (tight) { const m8 = Math.max(8, safeL()), half = Math.floor(((stack ? rightLeft - gap : innerWidth - m8) - m8 - gap) / 2), top = Math.round(Math.max(m ? m.bottom : 0, naR ? naR.bottom : 0, stack ? chipB : rightBottom - gap) + gap), cap = Math.max(40, Math.floor(innerHeight * 0.3) - top);
      for (const [el, left] of [[rpE, m8], [rpO, m8 + half + gap]]) { if (!el || !R(el)) continue; put(el, left, top); el.style.width = half + 'px'; el.style.maxHeight = cap + 'px'; el.style.overflow = 'hidden'; el.style.boxSizing = 'border-box'; el.dataset.tight = '1'; placed.push(R(el)); }
      y = Math.max(y, top + cap + gap); }
    else for (const el of [rpO, rpE]) if (el && el.dataset.tight) { el.dataset.tight = ''; el.style.width = ''; el.style.maxHeight = ''; el.style.overflow = ''; if (el === rpO) { el.style.width = 'min(230px,52vw)'; unput(el); el.style.right = 'max(10px,env(safe-area-inset-right))'; el.style.top = '62px'; } }
    for (const id of ['ph-top', 'imp-tasks', 'ph-feed', 'rp-events']) { const el = $(id); if (!el) continue; if (id === 'rp-events' && (tight || R($('rp-orders')))) continue;      /* (Run the Pub's TO DO: placed by layout on an upright phone (beside ORDERS), otherwise by pubjobs.js (under ORDERS). Both moving it, it jumped between the two: the flicker) */ if (!narrow || side) { unput(el); const r0 = R(el) && drop(el); if (r0) placed.push(r0); continue; } /* (on its side, a phone's left edge is the joystick's: these keep their own place) */ if (!R(el)) continue; put(el, x, y); const r = drop(el); if (r) { y = r.bottom + gap; placed.push(r); } }
    if (naLow) { if (bhr) y = Math.max(y, bhr.bottom + gap); put(na, x, Math.round(y)); const r = { left: x, right: x + nz, top: y, bottom: y + nz }; placed.push(r); y = r.bottom + gap; }
    // (a mode's small map, minimap.js: under the box; on a phone on its side there's no room above SPRINT there, so it goes beside the box, the box's height)
    // (an upright phone narrower than ~360, the 320-wide iPhone SE: a little smaller, so it stays right of the middle of the screen)
    { const el = $('mm-mini'), upr = true, mz = upright ? Math.max(64, Math.min(96, Math.floor(innerWidth * 0.3 - Math.max(10, safeR()) - 1))) : 96;
      if (el && R(el) && upr) { el.style.width = el.style.height = mz + 'px'; put(el, Math.round(innerWidth - Math.max(10, safeR()) - mz), Math.round(rightBottom + 2)); const r2 = drop(el); if (r2) { placed.push(r2); rightBottom = r2.bottom + gap; }
        { const fd = $('sd-feed'); if (fd && R(fd)) { fd.style.top = Math.round(rightBottom) + 'px'; fd.style.right = Math.max(12, safeR() + 4) + 'px'; fd.style.left = 'auto';
          // (an upright phone: never down into the middle of the screen (the round's banner's there): the newest kills are on top, the oldest cut off below, 2.31.283)
          if (innerHeight > innerWidth) { fd.style.maxHeight = Math.max(30, Math.round(innerHeight * 0.3 - rightBottom - 2)) + 'px'; fd.style.overflow = 'hidden'; const fh = fd.clientHeight + 1; for (const c of fd.children) { const v = c !== fd.firstElementChild && c.offsetTop + c.offsetHeight > fh ? 'hidden' : ''; if (c.style.visibility !== v) c.style.visibility = v; } /* (one there's only room for half of isn't shown at all) */ } else { fd.style.maxHeight = ''; fd.style.overflow = ''; }
          { const am = R($('sd-ammo')), fr = R(fd); if (am && fr && over(fr, am)) fd.style.right = Math.round(innerWidth - am.left + gap) + 'px'; } } } }      // (top right, under the corner's buttons; Search & Destroy's kill feed under the map; on a phone on its side, the ammo box is just below the map: the feed steps left of it)
      else if (el && R(el)) { el.style.width = el.style.height = ''; put(el, x, y); let r2 = R(el); const ctl = ['btn-sprint', 'btn-emote', 'btn-crouch', 'knob'].map(i => R($(i))).filter(Boolean);
      if (r2 && m && ctl.some(c => over(r2, c))) { const sz = Math.round(Math.max(64, Math.min(r2.width, m.bottom - m.top))); el.style.width = el.style.height = sz + 'px'; put(el, Math.round(m.right + gap), Math.round(m.top)); r2 = R(el); if (r2) placed.push(r2); }
      else if (r2) { y = r2.bottom + gap; placed.push(r2); } } }
    // (S&D's lane, under its scoreboard and left of the map: who you've got, and the small messages. sndui.js laneTick)
    if (sbR && director.snd && director.snd.laneAt) { const y0 = Math.round(sbR.bottom + 8), mm = $('mm-mini'), mr = mm && mm.getClientRects().length ? mm.getBoundingClientRect() : null, cx = (sbR.left + sbR.right) / 2; Object.assign(director.snd.laneAt, { x0: Math.max(8, safeL()), x1: mr && mr.top < y0 + 84 && mr.bottom > y0 && mr.left > cx ? mr.left - 8 : innerWidth - Math.max(8, safeR()), y: y0, cx, notes: sdN && { x1: sdN.right, y0: sdN.top, y1: sdN.bottom }, log: null });
      const c = $('sd-count'); if (c && c.style.getPropertyValue('--ly') !== y0 + 'px') c.style.setProperty('--ly', y0 + 'px'); }
    // (measured shown: R() can't see a hidden box, so a line hidden for want of room was found fitting the next time and
    // shown, then hidden again: it blinked on and off in the middle of an upright phone, every other layout; 2.31.403)
    if (net.connected && window.__fvHud && document.body.classList.contains('fives')) window.__fvHud.corner(log, gap);      // (KICK ABOUT: it has its own place for them, and its screens' headings make room for the buttons: js/fives/hud.js)
    else if (net.connected) { log.style.left = x + 'px'; log.style.top = y + 'px'; if (log.style.visibility) log.style.visibility = ''; let lr = log.children.length ? drop(log) : null;
      // (never down into the touch controls: on a landscape phone there's little room, so the oldest lines go first)
      // (the touch buttons it would run into: a phone on its side has SPRINT up beside it, so the lines go below any it'd
      // start on, never on top of one; then only as many lines as fit above the next; none fit and it waits out of sight)
      const ctls = [...['btn-sprint', 'btn-emote', 'knob'].map(id => R($(id))), R(document.querySelector('#sd-ui .guns'))].filter(r => r && r.width);      // (S&D's SHOP: over SPRINT on an upright phone, sndui.js)
      if (lr) for (let k = 0; k < 3; k++) { const on = ctls.find(r => r.left < lr.right && r.right > lr.left && r.top <= lr.top + 4 && r.bottom > lr.top); if (!on) break; log.style.top = (on.bottom + gap) + 'px'; lr = R(log); }
      let ctl = innerHeight; for (const r of ctls) if (lr && r.left < lr.right && r.right > lr.left && r.top > lr.top) ctl = Math.min(ctl, r.top);
      if (lr && upright && lr.left < innerWidth * 0.7 && lr.right > innerWidth * 0.3) ctl = Math.min(ctl, Math.floor(innerHeight * 0.3));      // (and out of the middle of an upright phone: the owner's rule)
      while (lr && log.children.length > 1 && lr.bottom > ctl - gap) { log.firstChild.remove(); lr = R(log); }
      const fits = !lr || lr.bottom <= ctl - gap + 1; log.style.visibility = fits ? '' : 'hidden'; if (!fits) lr = null;
      if (lr && log.children.length) { y = lr.bottom + gap; placed.push(lr); }
      if (lr && director.snd && director.snd.laneAt) director.snd.laneAt.log = { x1: lr.right, y0: lr.top, y1: lr.bottom }; }
    // the middle: the attack pill, hints, Prop Hunt's and Imposter's banners: below anything they'd run into
    let mid = naR ? naR.bottom + gap : 0; if (bhr && bhr.top < innerHeight * 0.3) mid = Math.max(mid, bhr.bottom + gap);      // (BOSS FIGHT: its health bar is along the top, so these go under it)
    const lane = (el) => { if (!el) return; if (el.dataset.top0 === undefined) el.dataset.top0 = el.style.top; el.style.top = el.dataset.top0; let r = R(el); if (!r) return;
      if (r.top < mid) { el.style.top = mid + 'px'; r = R(el); }
      // (not an upright phone: beside what it would sit on (the eat-off's wide box) where there's room, not under it, where
      // an attack card has to go: the card and the NEXT ATTACK pill met on a phone on its side)
      if (el.dataset.l0 === undefined) { el.dataset.l0 = el.style.left; el.dataset.x0 = el.style.transform; }
      if (el.style.left !== el.dataset.l0) { el.style.left = el.dataset.l0; el.style.transform = el.dataset.x0; r = R(el); }
      if (!upright) { const hit = placed.filter(p => over(r, p)), x = hit.length ? Math.round(Math.max(...hit.map(p => p.right)) + gap) : 0, at = { left: x, right: x + r.width, top: r.top, bottom: r.bottom };
        if (hit.length && at.right <= rightLeft - gap && !placed.some(p => over(at, p))) { el.style.left = x + 'px'; el.style.transform = 'none'; r = R(el); } }
      r = drop(el) || r; mid = r.bottom + gap; placed.push(r); };
    if (na && !nz && na.style.left) unput(na);      // (words only, the small strip: placed with the rest here)
    for (const id of ['warm-bar', 'nextAttack', 'imp-alert', 'hint', 'dev-tag']) if (id !== 'nextAttack' || !nz) lane($(id));      // (PROP HUNT's card is top left now, in the column above)
    // RUN THE PUB's new job (pubjobs.js, up for 4s, the middle allowed): under everything already along the top. At its CSS
    // place it sat on the NEXT ATTACK pill on a phone on its side and on TO DO and ORDERS on an upright one, whenever a job
    // came up while they were there (2.31.403). Its box at full size (offsetWidth/Height: it pops in from 0.6 about its
    // middle, so it's never bigger than that); left where it is while it fades out
    { const jp = $('rp-jobpop');
      if (jp && jp.classList.contains('on') && getComputedStyle(jp).display !== 'none') { if (jp.style.top) jp.style.top = '';
        const w = jp.offsetWidth, h = jp.offsetHeight, x0 = innerWidth / 2 - w / 2; let top = Math.max(parseFloat(getComputedStyle(jp).top) || 0, mid);
        for (let k = 0; k < 12; k++) { const b = { left: x0, right: x0 + w, top, bottom: top + h }, hit = placed.filter(p => over(b, p)); if (!hit.length) break; top = Math.max(...hit.map(p => p.bottom)) + gap; }
        jp.style.top = Math.round(top) + 'px'; placed.push({ left: x0, right: x0 + w, top: Math.round(top), bottom: Math.round(top) + h }); } }
    // THE DEV PANEL (developer mode, over the game while you play) and its >_ DEV button, bottom middle: the button steps up
    // clear of the touch buttons (it sat on THROW above an iPhone's bottom inset); the panel goes between it (and any touch
    // button under it: THROW, on a phone on its side) and whatever's along the top
    { const tc = ['btn-sprint', 'btn-emote', 'btn-crouch', 'btn-eat', 'btn-throw', 'knob'].map(i => R($(i))).filter(o => o && o.width > 2);
      const db = $('dev-btn'); let dbR = null;
      if (db) { if (db.style.bottom) db.style.bottom = ''; dbR = R(db);
        if (dbR) { let up = 0; const at = (u) => ({ left: dbR.left, right: dbR.right, top: dbR.top - u, bottom: dbR.bottom - u });
          while (up < innerHeight * 0.5 && tc.some(o => over(at(up), o))) up += 4;
          if (up) { db.style.bottom = Math.round(innerHeight - dbR.bottom + up) + 'px'; dbR = R(db); } if (dbR) placed.push(dbR); } }
      // (worked out from its CSS place, never by clearing its own style to measure: that jerked its list back while you scrolled it)
      const dp = $('dev-panel');
      if (dp && dp.classList.contains('on')) { const r = R(dp);
        if (r) { const cap = Math.min(innerHeight * 0.62, 520), nb = innerHeight - Math.max(14, safeB()) - 52; let bot = Math.min(nb, dbR ? dbR.top - gap : nb);
          for (const o of tc) if (o.left < r.right && o.right > r.left && o.top < bot + gap && o.bottom > bot - cap) bot = Math.min(bot, o.top - gap);
          let top = bot - cap; for (const o of placed) if (o !== dbR && o.left < r.right && o.right > r.left && o.bottom > top && o.top < bot - 40) top = Math.max(top, o.bottom + gap);
          const h = Math.round(Math.max(120, bot - top)), b = Math.round(innerHeight - bot) + 'px';
          if (dp.style.bottom !== b) dp.style.bottom = b; if (dp.style.maxHeight !== h + 'px') dp.style.maxHeight = h + 'px';
          dp.classList.toggle('short', h < 330); } } }      // (short (a phone on its side): its tabs in two tight rows, so the list under them has room)
    if (window.RSUI && window.RSUI.room) window.RSUI.room(placed, mid);      // (the notifications go in the room this leaves: js/uistate.js)
  };
  window.__layoutHud = layout;
  setInterval(() => { try { if (player.flatMode && !document.hidden && document.body.classList.contains('flat')) layout(); } catch (e) {} }, 300);      // (as well as from the game loop: some modes' loops don't come by here every frame)
  let layT = 0;
  return { add, update() { document.body.classList.toggle('mpon', !!net.connected); if (player.flatMode && (layT = (layT + 1) % 4) === 0) layout(); }, layout, get typing() { return box.classList.contains('on'); } };
})();

// ---------------- main loop ----------------
function elasticOut(t) { return t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1; }

// ---------------- pause menu (the button on phones / computers) ----------------
let paused = false;
// FREE ROAM's map (minimap.js): you and everyone else in the room, under the top-left box (tap it, or M, for the big one)
let roamMap = null;
function roamMapTick() {
  if (!(room.plan && director.mode === 'roam')) { if (roamMap) { roamMap.dispose(); roamMap = null; } return; }
  if (!roamMap) roamMap = new MapView(room.plan, { title: 'FREE ROAM', key: '\uE052 YOU · \uE055 EVERYONE ELSE', marks: () => { const out = [];
    for (const p of net.players.values()) { const h = p.pose && p.pose.h; if (Array.isArray(h) && isFinite(h[0]) && isFinite(h[2])) out.push({ k: 'mate', x: h[0], z: h[2], col: '#3da5ff', t: String(p.name || '').slice(0, 14) }); }
    const d = camera.getWorldDirection(new THREE.Vector3()); out.push({ k: 'me', x: player.head.x, z: player.head.z, col: '#a8d08d', yaw: Math.atan2(-d.x, -d.z), t: 'YOU' }); return out; } });
  const d = camera.getWorldDirection(new THREE.Vector3()); roamMap.update(player.flatMode && !renderer.xr.isPresenting && !paused && !document.body.classList.contains('gameover'), player.head, Math.atan2(-d.x, -d.z));
}
const pauseEl = document.getElementById('pause');
// ---------------- the end of a game: you're held looking at the receipt (your final score), everything else goes,
// and the only way on is MAIN MENU (or, in multiplayer, back to the room's lobby with the same people)
function gameOver(lines) {
  if (G.over) return;
  weather.ahead();      // (the next game's sky: weather.js)
  if (paused && !renderer.xr.isPresenting) setPaused(false);      // (a menu left open as the game ends (multiplayer carries on while you're in it): it closes, so the receipt and its buttons aren't under it)
  G.over = true; gameDone(director); player.menuLock = true; player.noTurn = true; player.flatMove = { x: 0, z: 0 };
  document.body.classList.add('gameover'); touch.show(false); if (player.wrist) player.wrist.visible = false;
  const leaveTxt = net.connected ? iconSvg('back') + ' RETURN TO LOBBY' : iconSvg('home') + ' MAIN MENU';
  document.body.dataset.mt = modeTheme(director.fullMode || director.mode); if (window.PlayPoster) document.body.style.setProperty('--hud-ac', window.PlayPoster.info(director.fullMode || director.mode).ac);      // (the buttons wear the mode's look: index.html's MODE THEMES)
  document.getElementById('over-leave').innerHTML = leaveTxt; document.getElementById('end-leave').innerHTML = leaveTxt;
  // multiplayer: the host can start the same game again for everyone, right from here (nobody goes back to the menu)
  for (const id of ['over-again', 'end-again']) { const el = document.getElementById(id); el.style.display = !net.connected || net.host ? '' : 'none'; el.innerHTML = iconSvg('play') + (net.connected ? ' <span>PLAY AGAIN <small>(EVERYONE)</small></span>' : ' PLAY AGAIN'); }
  setTimeout(placeReceipt, 30);
  try { sessionStorage.setItem('rs_was_host', net.connected && net.host ? '1' : ''); } catch (e) {}
  const best = (lines || []).find(l => l[1] !== '' && l[1] !== undefined); document.getElementById('end-where').textContent = best ? `${best[0]}: ${best[1]}` : 'Here\'s how you did';
  const rc = director.receipt; if (rc) { camera.add(rc); rc.renderOrder = 999; rc.material.depthTest = false; rc.material.depthWrite = false; rc.rotation.set(0, 0, 0); placeReceipt(); rc.visible = true; }
  if (renderer.xr.isPresenting) { setPaused(true); pauseEl.classList.add('show-end'); }
}
// the receipt: as big as fits on this screen, between a little gap at the top and the buttons at the bottom (any phone,
// either way up, a computer); in the headset, a card in front of you
function placeReceipt() { const rc = director.receipt; if (!rc || !G.over) return;
  if (renderer.xr.isPresenting) { rc.position.set(-0.3, -0.05, -0.8); rc.scale.setScalar(0.62); return; }
  rc.scale.setScalar(0.6); rc.position.set(0, 0, -0.62);      // (on a phone or a computer it isn't drawn in the room at all: it's on the page, receiptAt)
  const B = receiptBox(), was = director.rcAt; if (!was || !B || B.key !== was.box.key) { if (director.lastLines) { const k = director.receiptT; director.showReceipt(director.lastLines); director.receiptT = k; } } else receiptAt(was); }
// THE RECEIPT ON THE PAGE (#rs-rcpt, css/ingame.css), sharp whatever the picture behind it is drawn at, over the game with the
// lights down. receiptBox(): the room there is for it: under the corner's buttons and over #over's on anything upright; a computer
// or a phone on its side: the wide one, beside them. In the receipt's own units (512 across, 1000 for the wide one), s screen
// pixels to a unit, k canvas pixels. receiptAt(): put there, at the height it came out
function receiptBox() {
  if (!G.over || renderer.xr.isPresenting || !player.flatMode) return null; const W = innerWidth, H = innerHeight, rect = (id) => { const e = document.getElementById(id); if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 ? q : null; };
  const sf = G.safe ? G.safe() : { t: 0, l: 0 }, ov = rect('over'), side = W > H && H <= 520, sl = sf.l, cor = ['menu-btn', 'chat-btn', 'vc-bar', 'mp-chip'].map(rect).filter(q => q && q.top < H * 0.5), dpr = Math.min(3, devicePixelRatio || 1); let x, y, w, h, s, wide = W > H * 1.05;
  const bot = side || !ov ? H - 12 - (ov || side ? 0 : 76) : ov.top - 12;
  if (!wide) { w = Math.min(W - 24, 480); s = w / 512; x = (W - w) / 2; y = Math.max(12, sf.t, ...cor.map(q => q.bottom + 16)); h = bot - y; }      // (16: a note beside PAUSE is a little taller than PAUSE)
  else { let x1 = W - 12, x0 = 12 + sl; y = Math.max(12, sf.t); for (const q of cor) if (q.left > W * 0.6) x1 = Math.min(x1, q.left - 10); else y = Math.max(y, q.bottom + 8); if (side && ov) x1 = Math.min(x1, ov.left - 12); h = bot - y; s = Math.min((x1 - x0) / 1000, h / 560, 1.05); w = 1000 * s; x = Math.max(x0, Math.min((W - w) / 2, x1 - w)); }
  h = Math.max(120, h); const k = Math.min(s * dpr, wide ? 1.7 : 2.1), uh = Math.min(h / s, wide ? 640 : 1300); return { w: wide ? 1000 : 512, h: uh, wide, k, s, x, y, ph: h, key: [Math.round(x), Math.round(y), Math.round(w), Math.round(h), k.toFixed(2)].join() };
}
let rcEl = null;
function receiptAt(at) {
  if (!at) return; if (!rcEl || !rcEl.isConnected) { rcEl = document.createElement('div'); rcEl.id = 'rs-rcpt'; document.body.appendChild(rcEl); }
  const c = director.rc, B = at.box, y = B.y + Math.max(0, B.ph - at.h) * 0.4; if (c.parentNode !== rcEl) { rcEl.textContent = ''; rcEl.appendChild(c); c.setAttribute('role', 'img'); } c.setAttribute('aria-label', 'Your receipt: ' + (director.lastLines || []).map(l => (l[1] === '' ? l[0] : l[0] + ' ' + l[1])).join(', '));
  Object.assign(c.style, { left: B.x + 'px', top: y + 'px', width: at.w + 'px', height: at.h + 'px' });
  if (window.RSUI) window.RSUI.receipt = [B.x, y, B.x + at.w, y + at.h];      // (where it is on the screen: the notifications keep off it)
}
// (up only while the director's receipt is: Search & Destroy's own board has the end to itself first)
let rcN = 0; function receiptSync() { const now = performance.now(); if (G.over && now - rcN > 300) { rcN = now; placeReceipt(); }      // (the room there is changes: turned round, a room's buttons come up)
  const on = !!(G.over && director.receipt && director.receipt.visible && director.rcAt && !renderer.xr.isPresenting); if (rcEl && rcEl.classList.contains('on') !== on) rcEl.classList.toggle('on', on); }
window.addEventListener('resize', () => setTimeout(placeReceipt, 60));
const leaveGame = () => exitGame(net.connected && net.code ? 'lobby' : 'title');      // (MAIN MENU at the end: the title, or the room's lobby. No reload: exitGame, at the bottom)
document.getElementById('over-leave').addEventListener('click', leaveGame);
for (const id of ['over-again', 'end-again']) document.getElementById(id).addEventListener('click', () => { if (net.connected && !net.host) return; initAudio(); const m = curMode(); if (director.mode === 'bulkoff2') SEL.mode = 'bulkoff2'; if (net.connected) hostNewGame(m); else startForAll(m); });
document.getElementById('end-leave').addEventListener('click', leaveGame);
renderer.xr.addEventListener('sessionend', () => { if (vrEC) vrEmoteView(false); if (G.over) { setPaused(false); } });
function setPaused(on) {
  if (!on && G.over && renderer.xr.isPresenting) return;        // (no un-pausing back into a finished game)
  // (a menu open: you stay put until you close it, even in multiplayer where the game carries on)
  paused = on; player.menuLock = on; pauseEl.classList.toggle('on', on); document.body.classList.toggle('paused', on);      // (body.paused: anything that floats over the game (the dev button, the voice bar...) steps aside for the menu)
  pauseEl.classList.toggle('in-vr', renderer.xr.isPresenting); if (!on) { pauseEl.classList.remove('show-chars', 'show-ctrls', 'show-modes', 'show-music', 'show-tv', 'show-set', 'show-mix'); delete pauseEl.dataset.from; vrPause && vrPause.close(); }
  if (on) { const guest = !!(net.connected && !net.host);   // multiplayer: only the host changes the game or restarts it
    document.getElementById('pause-mode').style.display = ''; document.getElementById('pause-receipt').style.display = director.lastLines && !renderer.xr.isPresenting ? '' : 'none';      /* (the same menu for everyone: a guest's GAME MODE asks the host for one) */ { const b = document.getElementById('pause-restart'); b.style.display = ''; b.textContent = guest ? 'ASK FOR A RESTART' : 'START AGAIN'; document.getElementById('pause-mode').textContent = guest ? 'ASK FOR A GAME' : 'CHANGE GAME'; }      // (its drawn icon is its data-ic: no second one in the words, 2.31.119)      // (a guest can't restart it, but can ask the host) document.getElementById('pause-char').style.display = net.connected ? '' : 'none';
    const t = document.getElementById('ready-tag'); document.getElementById('pause-where').textContent = [...titled(t ? t.textContent : '').split(' · ').reverse(), playedFor()].filter(Boolean).join(', ') + (guest ? '. The host picks the game' : ''); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }
  if (!on) pauseViewEnd();
  { const now = performance.now(); if (on && !G.pauseAt) G.pauseAt = now; else if (!on && G.pauseAt) { G.pausedFor = (G.pausedKey === awardStats.t0 ? G.pausedFor || 0 : 0) + (net.connected ? 0 : now - Math.max(G.pauseAt, awardStats.t0 || 0)); G.pausedKey = awardStats.t0; G.pauseAt = 0; } }
  setMuted(on);
}
// (the line under PAUSED: the game, the place, how long you've been at it (not the time it's been paused))
const titled = (s) => String(s || '').toLowerCase().replace(/(^|[\s·(&-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/([a-z]) (The|Of|And) /g, (m, a, b) => `${a} ${b.toLowerCase()} `);
function playedFor() { const t0 = awardStats.t0; if (!t0) return ''; const s = Math.round((performance.now() - t0 - (G.pausedKey === t0 ? G.pausedFor || 0 : 0)) / 1000); return s < 1 || s > 86400 ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} in`; }
// BEHIND THE PAUSE MENU, on your own (the owner, 2026-12-29: "This should scroll through the maps areas like the start of the game in
// the background and then live feed in multiplayer"): the camera of the wait before PLAY (menuShot: a slow turn round one spot of the
// map, then another), with the game itself stopped where it was. Nothing of the game's moves: only that camera, the lamps near it and
// the sky over it, and they're put back for yours before the next frame of the game. What's yours (your hands, the food in them, the
// words by your head) is out of the picture meanwhile
const pauseShot = { on: false, hid: [] };
function pauseView(dt) {
  if (!pauseShot.on) { pauseShot.on = true; pauseShot.hid = [player.rig, ...words.live.map(w => w.s)].filter(o => o && o.visible); for (const o of pauseShot.hid) o.visible = false; document.body.classList.add('pause-tour'); if (director.fives && director.fives.aside) director.fives.aside(true); newMenuShot(); }
  turnMenuShot(dt, true);
}
function pauseViewEnd() {
  if (!pauseShot.on) return; pauseShot.on = false; for (const o of pauseShot.hid) o.visible = true; pauseShot.hid = []; document.body.classList.remove('pause-tour'); if (director.fives && director.fives.aside) try { director.fives.aside(false); } catch (e) { console.warn('pause', e); }
  try { room.camera = camera; if (room.updateLightPool) for (let i = 0; i < 10; i++) room.updateLightPool(0.05); weather.update(0, camera); } catch (e) { console.warn('pause', e); }
}
document.getElementById('menu-btn').addEventListener('click', () => setPaused(true));
document.getElementById('pause-resume').addEventListener('click', () => { initAudio(); setPaused(false); });
// START AGAIN (once, on the pause menu: it was in its SETTINGS a second time): the host restarts it for everyone; a guest asks the host
// (a message in the chat, over their head, at most once every 10 seconds)
const restartTap = () => { if (net.connected && !net.host) { const n = performance.now(); if (n - (G.askRestartAt || -1e9) < 10000) { showBanner('ALREADY ASKED', 'the host decides'); return; } G.askRestartAt = n; mp.chat('\uE006 Can we restart the round?'); setPaused(false); showBanner('ASKED THE HOST', 'to restart the round'); return; } hostNewGame(curMode()); };
document.getElementById('pause-restart').addEventListener('click', restartTap);
function curMode() { return director.mode ? director.fullMode : chosenMode(); }
// the FPS / ping display (switched on and off from the pause menu; remembered on this device)
const statsEl = document.createElement('div'); statsEl.id = 'net-stats';
statsEl.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(6px,env(safe-area-inset-bottom));z-index:60;pointer-events:auto;cursor:pointer;background:rgba(0,0,0,0.72);color:#fff;font:700 12px/1.2 ui-monospace,Menlo,monospace;padding:4px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.35);display:none;white-space:nowrap';
document.body.appendChild(statsEl);
let showStats = false; try { showStats = localStorage.getItem('rs_stats2') === '1'; } catch (e) {}
const statsBtn = () => { const b = document.getElementById('pause-stats'); if (b) b.setAttribute('aria-checked', showStats ? 'true' : 'false'); statsEl.style.display = showStats ? 'block' : 'none'; };      // (a switch, as on the Settings card)
document.getElementById('pause-stats')?.addEventListener('click', () => { showStats = !showStats; try { localStorage.setItem('rs_stats2', showStats ? '1' : '0'); } catch (e) {} statsBtn(); });
statsBtn();
statsEl.addEventListener('click', () => { showStats = false; try { localStorage.setItem('rs_stats2', '0'); } catch (e) {} statsBtn(); });   // (tap the readout to hide it; it's off for everyone until the pause menu's FPS / PING button turns it on)
setInterval(() => { if (!showStats) return; const n = (window.ronnieMP && window.ronnieMP.net) || null, on = n && n.connected;
  const ping = on ? Math.round(n.rtt || 0) : null, col = ping === null ? '#fff' : ping < 80 ? '#a8d08d' : ping < 160 ? '#f0b440' : '#ff5252';
  statsEl.innerHTML = `FPS <b style="color:${G.fps >= 50 ? '#a8d08d' : G.fps >= 28 ? '#f0b440' : '#ff5252'}">${G.fps}</b>` + (performance.now() - loadedAt < 30000 ? ` · LOADED <b style="color:${loadedIn <= 2.5 ? '#a8d08d' : loadedIn <= 8 ? '#f0b440' : '#ff5252'}">${loadedIn.toFixed(1)}s</b>` : on ? ` · PING <b style="color:${col}">${ping}ms</b> · ${n.players.size + 1} IN ROOM` : ' · SOLO') + ((q) => q.slow ? ` · SOUND <b style="color:#ff5252">-${q.behind}%</b>` : '')(soundLoad()); }, 500);      // (SOUND: only if the phone's ever fallen behind with it, and by how much last time: audio.js keepingUp)
// SOUND & FEEL: the sound mix and the buzz (mixui.js)
{ const st = document.createElement('style'); st.textContent = MIX_CSS; document.head.appendChild(st); }
// SETTINGS (sound, sound & feel, controls, FPS): their own page; its pages come back to it
document.getElementById('pause-settings').addEventListener('click', () => { pauseSnd(); pauseEl.classList.add('show-set'); });
document.getElementById('pause-set-back').addEventListener('click', () => { pauseEl.classList.remove('show-set'); }); document.getElementById('pause-set-go').addEventListener('click', () => { initAudio(); setPaused(false); });      // (its X goes back to the menu, BACK TO IT to the game)
const backToSettings = () => { if (pauseEl.dataset.from === 'set') { pauseSnd(); pauseEl.classList.add('show-set'); delete pauseEl.dataset.from; } };
document.getElementById('pause-mix').addEventListener('click', () => { buildMix(document.getElementById('pause-mix-body')); pauseEl.dataset.from = 'set'; pauseEl.classList.remove('show-set'); pauseEl.classList.add('show-mix'); });
document.getElementById('pause-mix-back').addEventListener('click', () => { pauseEl.classList.remove('show-mix'); backToSettings(); });
// the buzz: VR controllers' rumble while in the headset, and where your head is (only your own sounds buzz)
haptics.hookShake((k) => player.shake(k));
haptics.hook((strength, ms) => { if (!renderer.xr.isPresenting) return false; for (const h of player.hands) if (h.source && h.pulse) h.pulse(strength, Math.max(20, ms)); return true; }, () => player.head);
function pauseSnd() { const b = document.getElementById('pause-sound'), on = sndOn('master'); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.querySelector('.set-lab').dataset.ic = on ? 'sound' : 'mute'; }      // (a switch: on is sound on. The same one as in the menus' SETTINGS: SOUND AND FEEL's first slider, mixui.js)
document.getElementById('pause-sound').addEventListener('click', () => { setSnd('master', !sndOn('master')); pauseSnd(); });
document.getElementById('pause-quit').addEventListener('click', () => {
  if (net.connected && !renderer.xr.isPresenting && !window.confirm('Leave the game? You\'ll drop out of the room.')) return;     // (multiplayer: no leaving by accident)
  exitGame('title', { leaveRoom: true }); });
// THE PHONE'S BACK (menu.js keeps one spare step in the page's history for it, 2.31.261): a page of the pause menu goes
// back to the one before, the pause menu closes, and in the game it opens. On the PLAY panel: CHANGE (on your own)
window.__gameBack = () => {
  if (G.over || renderer.xr.isPresenting) return;      // (the receipt: its own buttons)
  if (!document.body.classList.contains('flat')) { if (!net.connected) document.getElementById('ui-change').click(); return; }
  if (!paused) { setPaused(true); return; }
  const sub = [...pauseEl.querySelectorAll('button[id$="-back"]')].find(b => b.offsetParent !== null);
  if (sub) sub.click(); else setPaused(false);
};
// the tap that opened a menu (the music, a TV) mustn't also press whatever button it lands on in that menu
document.getElementById('pause').addEventListener('click', (e) => { if (performance.now() - (window.__menuOpenAt || 0) < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
document.getElementById('pause-controls').addEventListener('click', () => {
  const touchy = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
  document.querySelectorAll('#pause .clist').forEach(l => l.classList.toggle('on', l.dataset.d === (renderer.xr.isPresenting ? 'vr' : director.fives ? (saladOn ? 'sb' : trolleyOn ? 'tr' : 'fv') + (director.fives.padB ? 'pad' : touchy ? 'touch' : 'pc') : touchy ? 'touch' : 'pc')));      // (KICK ABOUT's buttons are its own, and ROCKET LEAGUE's)
  if (pauseEl.classList.contains('show-set')) { pauseEl.dataset.from = 'set'; pauseEl.classList.remove('show-set'); }
  pauseEl.classList.add('show-ctrls');
});
// change game mode from the pause menu (only the games this place has)
const PAUSE_MODES = {
  everyone: ['\uE009', 'THE WHOLE SQUAD', 'Everyone takes turns attacking you while you eat'],
  bulkoff: ['\uE00B', 'EAT-OFF · 1 PLAYER', '60 seconds. Eat everything'],
  bulkoff2: ['\uE02C', 'EAT-OFF · 2 PLAYERS', 'Pass-and-play: who eats more?'],
  bulkoffr: ['\uE015', 'RANKED EAT-OFF', 'Everyone at once, 60 seconds: your online rating is on the line'],
  sweep: ['\uE00C', 'SUPERMARKET SWEEP', 'Grab the most calories. Dodge security'],
  bbq: ['\uE035', "IAN'S BARBECUE", 'Get big enough to fight off Ian\'s healthy burgers'],
  date: ['\uE069', 'DATE NIGHT', '\uE007 Story mode: one night out, film by film'],
  roam: ['\uE07A', 'FREE ROAM · WITH THE SQUAD', 'Have a look round. Everyone\'s about, nobody attacks'],
  roam0: ['\uE079', 'FREE ROAM · JUST YOU', 'The place to yourself: no NPCs at all'],
  runpub1: ['\uE084', 'RUN THE PUB · QUIET NIGHT', 'Easy: a few regulars, plenty of patience'],
  runpub: ['\uE017', 'RUN THE PUB · FRIDAY NIGHT', 'Behind the bar: serve the punters, sort out the trouble'],
  runpub3: ['\uE062', 'RUN THE PUB · CUP FINAL', 'Hard: rammed, impatient, kicking off. Big tips though'],
  imposter: ['\uE019', 'IMPOSTER · 1 IMPOSTER', 'Multiplayer: do your jobs, find the imposter, vote them out'],
  imposter2: ['\uE019', 'IMPOSTER · 2 IMPOSTERS', 'Multiplayer: two imposters among you (7+ players)'],
  boss: ['\uE022', 'BOSS FIGHT', 'A giant mate: eat to power up, throw food to bring them down'],      // (BOSS FIGHT)
  bossme: ['\uE022', 'BOSS FIGHT · YOU\'RE THE BOSS', 'You\'re the giant. The squad bring the food'],      // (on your own: beboss.js)
  fives: ['\uE08E', 'KICK ABOUT', 'Six a side on the Astro: pass, shoot, nutmeg, eat a pie'],      // (KICK ABOUT)
  salad: ['\uE08D', 'ROCKET LEAGUE', 'Car football in a salad bowl: boost, jump, score'],      // (ROCKET LEAGUE)
  trolley: ['\uE0B6', 'RACE A MATE', 'Three laps in your own car: slide, boost, throw the food'],      // (RACE A MATE)
  prophunt: ['\uE01C', 'PROP HUNT', 'Multiplayer: hide as a keg, a bin, a gnome... seekers find them'],      // (PROP HUNT)
  snd: ['\uE026', 'SEARCH & DESTROY', 'Multiplayer: two teams, one bomb: buy a gun, plant or defuse the bomb'],      // (SEARCH AND DESTROY)
  gungame: ['\uE0B5', 'GUN GAME', 'Everybody for themselves: every kill gives you the next gun, first through them all wins'],      // (GUN GAME)
};
const PLACE_GAMES = { pub: ['everyone', 'runpub1', 'runpub', 'runpub3', 'imposter', 'imposter2', 'boss', 'bossme', 'prophunt', 'snd', 'gungame', 'bulkoff', 'bulkoff2', 'bulkoffr', 'roam', 'roam0'], bedroom: ['everyone', 'bulkoff', 'bulkoff2', 'bulkoffr', 'roam', 'roam0'], shop: ['sweep', 'trolley', 'prophunt', 'snd', 'gungame', 'roam', 'roam0'], garden: ['bbq', 'boss', 'bossme', 'prophunt', 'snd', 'gungame', 'roam', 'roam0'], restaurant: ['date', 'roam', 'roam0'], cage: ['fives'], bowl: ['salad'] };
const modeTitle = () => { const m = director.fullMode; return (PAUSE_MODES[m] && PAUSE_MODES[m][1]) || (m === 'classic' ? 'CLASSIC' : m === 'intervention' ? 'THE SQUAD' : (m || '').toUpperCase()); };
// GAME MODE (pause menu): the title menu's game picker (menu.js makePicker): the same 4:3 game cards, its choices
// (the night, the players, the bots) and START in the panel under it. A guest's START asks the host for it instead
let pausePick = null, pauseSel = null;
function showPauseModes() {
  const guest = () => !!(net.connected && !net.host), nm = (id) => (PAUSE_MODES[id] ? PAUSE_MODES[id][1] : String(id).toUpperCase());
  if (!pausePick && window.__modePick) pausePick = window.__modePick.make(document.getElementById('pause-mode-list'), {
    room: () => !!net.connected, place: () => room.placeId, playing: () => director.fullMode, getMode: () => pauseSel, setMode: (id) => { pauseSel = id; },
    canBots: () => !!(net.connected && net.host), bots: () => (window.__roomOpts ? window.__roomOpts.botDiff : 'normal'),
    setBots: (v) => { if (!net.connected || !net.host) return; setOpts({ botDiff: v }); net.send({ t: 'ropts', o: { ...window.__roomOpts }, lock: window.ronnieMP && window.ronnieMP.locked ? 1 : 0 }); },
    goLabel: (id) => guest() ? 'ASK THE HOST FOR ' + nm(id) : (id === director.fullMode ? 'RESTART ' : 'PLAY ') + nm(id),
    go: (id) => {
      if (guest()) { const n = performance.now(); if (n - (G.askModeAt || -1e9) < 8000) { showBanner('ALREADY ASKED', 'the host decides'); return; } G.askModeAt = n; mp.chat(`\uE080 Can we play ${nm(id)}?`); pauseEl.classList.remove('show-modes'); setPaused(false); showBanner('ASKED THE HOST', 'for ' + nm(id)); return; }
      SEL.mode = id;
      try { const st = JSON.parse(localStorage.getItem('rs_menu') || '{}'); st.mode = id; localStorage.setItem('rs_menu', JSON.stringify(st)); } catch (e) {}
      initAudio(); hostNewGame(id);
    } });
  pauseSel = director.fullMode;
  if (pausePick) { pausePick.close(); pausePick.render(); }
  pauseEl.classList.add('show-modes');
}
document.getElementById('pause-mode').addEventListener('click', showPauseModes);
// LAST RECEIPT (pause menu): the last game's receipt again, as big as fits, for as long as you like (it went too quickly
// at the end of an eat-off, and once it had gone there was no getting it back)
function showLastReceipt() { const rc = director.rc; if (!rc || !director.lastLines) return;
  let v = document.getElementById('rc-view'); if (!v) { v = document.createElement('div'); v.id = 'rc-view'; v.innerHTML = '<img alt="Your receipt"><button type="button">\uE04C CLOSE</button>'; document.body.appendChild(v); v.querySelector('button').addEventListener('click', () => v.classList.remove('on')); }
  v.querySelector('img').src = rc.toDataURL('image/png'); v.classList.add('on'); }
document.getElementById('pause-receipt').addEventListener('click', showLastReceipt); window.__showReceipt = showLastReceipt;
// multiplayer: change who you're playing as without leaving the game (body, name on the HUD, emotes all switch)
function showPauseChars() {
  const grid = document.getElementById('pause-char-grid');      // (anyone can be anyone: two players the same character is fine, 2.31.283)
  const ids = ['ronnie', 'tommy', ...Object.keys(SQUAD).filter(id => id !== 'ronnie' && !/^p\d+$/.test(id) && SQUAD[id].model)];
  const nm = (id) => id === 'tommy' ? 'Tommy' : (SQUAD[id] && SQUAD[id].name) || id;
  grid.innerHTML = ids.map(id => `<button class="alt${id === net.char ? ' cur' : ''}" data-id="${id}"><img src="./assets/portraits/${window.FACE_D || ''}${id}.webp${window.FACE_V || ''}" alt="">${nm(id).toUpperCase()}</button>`).join('');
  grid.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; const id = b.dataset.id; if (id === net.char) { pauseEl.classList.remove('show-chars'); return; }
    mp.setChar(id); try { localStorage.setItem('rs_mp_char', id); } catch (e) {} if (selfBody) { selfBody.dispose(); selfBody = null; } G.wristDirty = true; try { preloadInkTurkey(id); } catch (e) {}
    words.show(`YOU'RE ${nm(id).toUpperCase()} NOW`, player.head.clone().addScaledVector(player.fwd, 1.1), '#f0b440', 0.1, 1.6); pauseEl.classList.remove('show-chars'); initAudio(); setPaused(false); }));
  pauseEl.classList.add('show-chars');
}
document.getElementById('pause-char').addEventListener('click', showPauseChars);
document.getElementById('pause-chars-back').addEventListener('click', () => pauseEl.classList.remove('show-chars'));
document.getElementById('pause-modes-back').addEventListener('click', () => pauseEl.classList.remove('show-modes'));
document.getElementById('pause-ctrls-back').addEventListener('click', () => { pauseEl.classList.remove('show-ctrls'); backToSettings(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && player.flatMode && !(G.over && !paused)) setPaused(!paused); });
document.addEventListener('visibilitychange', () => { if (document.hidden && player.flatMode && !paused && !G.over) setPaused(true); });      /* (not over a finished game's receipt) */   // switching apps pauses

// the loading screen goes once the first frame of the level has been drawn
let loadShown = true;
let loadedIn = 0, loadedAt = -1e9;      // (how long PLAY took to get into this game, seconds: on the FPS display for its first half a minute)
function hideLoading() { if (window.__playAt) { loadedIn = (performance.now() - window.__playAt) / 1000; loadedAt = performance.now(); window.__playAt = 0; } hurry(false); const step = () => { window.__crashStep = 'playing ' + (director.fullMode || director.mode || ''); }; step(); net.loading = 0;      /* (loaded: its pings stop saying so, net.js) */ try { sessionStorage.removeItem('rs_back'); } catch (e) {}      /* (back in the game after the phone closed it: index.html) */ if (!loadShown) return; loadShown = false; if (sdMode(SEL.mode)) loadSfx('guns');      /* (the guns' sounds asked for the moment loading's done, not at PLAY: on 4G the last of them came after GO) */ const ls = document.getElementById('loadscreen'); if (ls && ls.classList.contains('on')) { window.__ls && window.__ls('go'); step();      /* (__ls says 'loading: go': every crash in a game was being reported as one in the loading) */ setTimeout(() => { ls.classList.add('fade'); setTimeout(() => ls.classList.remove('on', 'fade'), 320); }, trolleyOn ? 0 : 220); } }
const menuCam = new THREE.PerspectiveCamera(70, 1, 0.05, 40), menuShot = { t: 0, yaw: 0, dir: 1 };
// ---------------- the pause menu in the headset ----------------
// The phone's pause menu, drawn on a panel that floats in front of you: point a controller (or your hand) at a
// button and pull the trigger (or pinch). It mirrors whatever the phone menu is showing (main page, controls,
// game modes), and pressing a button presses the real one, so the two never disagree.
// VR menus: the real page (the pause menu, the dev menu) on a panel in front of you, exactly as it looks on a phone or
// a computer (vrdom.js): point and pull the trigger to tap, hold it and move to drag, the stick to scroll
const vrPointers = () => player.hands.filter(h => h.source && h.ctrl).map(h => { const gp = h.source.gamepad; return { obj: h.ctrl, down: !!(gp && gp.buttons[0] && gp.buttons[0].pressed), stickY: gp && gp.axes ? (gp.axes[3] || 0) : 0, h }; });
const vrLasers = (() => { const ls = [0, 1].map(() => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffd400, depthTest: false })); l.renderOrder = 61; l.visible = false; return l; });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd400, depthTest: false })); dot.renderOrder = 62; dot.visible = false; scene.add(dot);
  return { show(ptrs) { dot.visible = false; ptrs.forEach((p, i) => { const l = ls[i]; if (!l) return; if (l.parent !== p.obj) p.obj.add(l); l.visible = true; l.scale.z = p.hit ? p.hit.distance : 1.5; if (p.hit) { dot.position.copy(p.hit.point); dot.visible = true; } }); },
    hide() { ls.forEach(l => { l.visible = false; }); dot.visible = false; } }; })();
function vrMenu(getEl, width) {
  const panel = new DomPanel(scene, { width, renderOrder: 60 });
  const back = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 10), new THREE.MeshBasicMaterial({ color: 0x080c28, transparent: true, opacity: 0.55, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  back.renderOrder = 59; back.visible = false; scene.add(back);
  const _fd = new THREE.Vector3();
  // always in front of you: it follows your head (gently), wherever you are and whichever way you turn
  function follow(snap) {
    _fd.set(player.fwd.x, 0, player.fwd.z); if (_fd.lengthSq() < 1e-6) _fd.set(0, 0, -1); _fd.normalize();
    const want = player.head.clone().addScaledVector(_fd, 1.0); want.y = player.head.y - 0.12;
    if (snap || panel.mesh.position.distanceTo(want) > 1.5) panel.mesh.position.copy(want); else panel.mesh.position.lerp(want, 0.08);
    panel.mesh.lookAt(player.head.x, panel.mesh.position.y, player.head.z); back.position.copy(player.head);
  }
  return {
    open() { if (panel.open) return; panel.show(getEl); back.visible = true; follow(true); },
    close() { if (!panel.open) return; panel.hide(); back.visible = false; vrLasers.hide(); },
    update(dt) { if (!panel.open) return; follow(false); const ptrs = vrPointers(); panel.update(dt, ptrs); vrLasers.show(ptrs); },
    get open_() { return panel.open; }, panel,
  };
}
var vrPause = vrMenu(() => [...document.querySelectorAll('#pause .box')].find(b => getComputedStyle(b).display !== 'none'), 0.95);
// developer mode in VR: B brings up the dev menu (the same one as on a phone or a computer), B again (or its CLOSE) puts it away
const vrDev = (() => { const m = vrMenu(() => document.getElementById('dev-panel'), 1.0); let bWas = false;
  return { update(dt) {
    const h = player.hands.find(h => h.source && h.handedness === 'right' && h.source.gamepad), gp = h && h.source.gamepad, b = !!(gp && gp.buttons[5] && gp.buttons[5].pressed);
    const dp = document.getElementById('dev-panel'), on = !!(dp && dp.classList.contains('on'));
    if (!window.__devMode || !renderer.xr.isPresenting || paused) { if (m.open_) m.close(); bWas = b; return; }
    if (b && !bWas) { const btn = document.getElementById('dev-btn'); if (btn) btn.click(); }      // (the dev button: opens / closes the dev menu, as on a phone)
    bWas = b;
    const nowOn = !!(dp && dp.classList.contains('on'));
    if (nowOn && !m.open_) { m.open(); player.menuLock = true; } else if (!nowOn && m.open_) { m.close(); player.menuLock = paused; }
    void on; m.update(dt);
  }, get open() { return m.open_; }, menu: m }; })();
// Quest: the left menu button (or Y) pauses; so does the Quest's own menu coming up over the game
let menuHeld = false;
function vrMenuButtons() {
  let down = false;
  for (const h of player.hands) { const gp = h.source && h.source.gamepad; if (!gp || h.handedness !== 'left') continue;
    gp.buttons.forEach((b, i) => { if (b && b.pressed && ![0, 1, 2, 3, 4, 6].includes(i)) down = true; }); }      // (5 = Y; anything past the usual ones = the menu button)
  if (down && !menuHeld) { if (paused) { initAudio(); setPaused(false); } else setPaused(true); }
  menuHeld = down;
}
// leaving the headset with the game paused: the headset menu goes (and its dark backdrop), the phone/computer pause
// menu shows instead; coming back in, the menu's in front of you again
renderer.xr.addEventListener('sessionend', () => { vrPause.close(); pauseEl.classList.remove('in-vr'); player.menuLock = paused; player.noTurn = false; player.wheelOpen = false; });
renderer.xr.addEventListener('sessionstart', () => { if (paused) pauseEl.classList.add('in-vr'); });
// developer mode, putting the headset on: the dev menu (which opens by itself on a phone or computer) starts closed, so
// you can walk about straight away. B brings it up
renderer.xr.addEventListener('sessionstart', () => { if (!window.__devMode) return; const dp = document.getElementById('dev-panel'), btn = document.getElementById('dev-btn'); if (dp && btn && dp.classList.contains('on')) btn.click(); });
renderer.xr.addEventListener('sessionstart', () => { const s = renderer.xr.getSession(); s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible' && !paused && director.running) setPaused(true); }); });

// VR emote wheel (multiplayer): press B once to open it (it stays open in front of you), push the right stick at an
// emote and press A or the trigger to do it. One slot flips between DEFAULT EMOTES and your character's own. B again
// closes it.
const charEmotes = () => CHAR_EMOTES[net.char] || [];
const charEmoteTitle = () => `${((SQUAD[net.char] && SQUAD[net.char].name) || 'MY').toUpperCase()}'S EMOTES`;
const vrEmote = (() => {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = 0; const g = cv.getContext('2d');      // (a headset's: its size when it's first opened)
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.version = 0;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  mesh.renderOrder = 61; mesh.visible = false; scene.add(mesh);
  let open = false, sel = -1, drawn = '', page = 0, bWas = false, okWas = false;
  // page -1: pick a set first (DEFAULT EMOTES or your character's), then 0 / 1: that set's wheel (with a way back)
  const slots = () => { const own = charEmotes();
    if (page < 0) return [{ id: '__def', icon: '\uE0A4', name: 'DEFAULT EMOTES' }, { id: '__own', icon: own[0] ? own[0].icon : '\uE02D', name: charEmoteTitle() }];
    const list = page === 0 ? EMOTES : own; return own.length ? [...list, { id: '__back', icon: '\uE005', name: 'BACK' }] : list; };
  const draw = () => { const L = slots(), key = page + '|' + sel + '|' + L.length; if (drawn === key) return; drawn = key; if (!cv.width) cv.width = cv.height = S; g.clearRect(0, 0, S, S); const n = L.length, c = S / 2;
    g.fillStyle = 'rgba(20,28,90,0.9)'; g.beginPath(); g.arc(c, c, 250, 0, Math.PI * 2); g.fill(); g.lineWidth = 8; g.strokeStyle = '#f0b440'; g.stroke();
    const r = n === 2 ? 100 : n > 6 ? 72 : 84;
    L.forEach((e, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, two = page < 0, x = two ? c + (i ? 112 : -112) : c + Math.cos(a) * 165, y = two ? c + 40 : c + Math.sin(a) * 165, pg = e.id.startsWith('__');
      g.fillStyle = i === sel ? '#ff4fa3' : pg ? '#3a2a7a' : '#1c2c8c'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.lineWidth = 6; g.strokeStyle = i === sel ? '#fff' : '#f0b440'; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${r * 0.7}px serif`; g.fillText(e.icon, x, y - 14); g.fillStyle = '#fff';
      let f = 20; do { g.font = `900 ${f}px Arial`; f--; } while (g.measureText(e.name).width > r * 1.8 && f > 10); g.fillText(e.name, x, y + r * 0.52); });
    g.fillStyle = '#f0b440'; g.font = '900 24px Arial'; g.textAlign = 'center'; g.fillText(page < 0 ? 'WHICH EMOTES?' : page === 0 ? 'DEFAULT EMOTES' : charEmoteTitle(), c, page < 0 ? c - 120 : c - 22);
    g.fillStyle = '#fff'; g.font = '900 17px Arial'; if (page >= 0) { g.fillText(sel < 0 ? 'STICK TO PICK' : 'A / TRIGGER TO GO', c, c + 10); g.fillText('B TO CLOSE', c, c + 34); } else { g.fillText('STICK LEFT / RIGHT, THEN A', c, c + 175); } tex.needsUpdate = true; };
  const place = () => { const f = new THREE.Vector3(player.fwd.x, 0, player.fwd.z).normalize(); mesh.position.copy(player.head).addScaledVector(f, 0.55).add({ x: 0, y: -0.08, z: 0 }); mesh.lookAt(player.head); };
  const close = () => { open = false; mesh.visible = false; player.noTurn = false; player.wheelOpen = false; };
  return { update() {
    const h = player.hands.find(h => h.source && h.handedness === 'right' && h.source.gamepad), gp = h && h.source.gamepad;
    const bDown = !!(gp && gp.buttons[5] && gp.buttons[5].pressed), ok = !!(gp && ((gp.buttons[4] && gp.buttons[4].pressed) || (gp.buttons[0] && gp.buttons[0].pressed)));
    if (!net.connected || !renderer.xr.isPresenting || paused || window.__devMode) { if (open) close(); bWas = bDown; okWas = ok; return; }      // (developer mode: B is the dev menu, which has the emotes)
    if (bDown && !bWas) { if (open) close(); else { open = true; sel = -1; drawn = ''; page = charEmotes().length ? -1 : 0; player.noTurn = true; player.wheelOpen = true; } }
    bWas = bDown;
    if (open) {
      place(); mesh.visible = true; const L = slots();
      const ax = gp && (gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0]) || 0, ay = gp && (gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1]) || 0;
      if (page < 0) { if (Math.abs(ax) > 0.55) { const i = ax < 0 ? 0 : 1; if (i !== sel) { sel = i; h && h.pulse && h.pulse(0.3, 20); } } }
      else if (Math.hypot(ax, ay) > 0.55) { let a = Math.atan2(ay, ax) + Math.PI / 2; const n = L.length; a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); const i = Math.round(a / (2 * Math.PI / n)) % n; if (i !== sel) { sel = i; h && h.pulse && h.pulse(0.3, 20); } }
      if (ok && !okWas && sel >= 0) { const e = L[sel]; if (e.id === '__def' || e.id === '__own' || e.id === '__back') { page = e.id === '__def' ? 0 : e.id === '__own' ? 1 : -1; sel = -1; drawn = ''; h && h.pulse && h.pulse(0.5, 30); } else { close(); track('emotes'); mp.emote(e.id); } }
      if (open) draw();
    }
    okWas = ok;
  }, get open() { return open; } };
})();
// multiplayer as one of the squad (or Tommy): you see your own character's body when you look down, not Ronnie's belly
let selfBody = null, selfBodyErrs = 0;
function selfBodyUpdate(dt) {
  const want = net.connected && net.char && net.char !== 'ronnie';
  if (!want || !selfBody) { if (vrEC) vrEmoteView(false); ecK = 0; ecLock = null; ecRet = false; }
  if (!want) { if (selfBody) { selfBody.dispose(); selfBody = null; player.hideBelly = false; } return; }
  if (!selfBody) { selfBody = net.makeAvatar({ char: net.char, name: '', self: true }); player.hideBelly = !!selfBody; if (!selfBody) return; }
  if (selfBody.c.rag) selfBody.c.rag.keepNear = true;      // (your own body is only ever seen up close (an emote, a film shot, a headset looking at it from out front): always its full-detail model, quality.js)
  const q = camera.getWorldQuaternion(new THREE.Quaternion()), side = (k) => player.hands.find(h => h.handedness === k && h.tracked);
  const R0 = side('right'), L0 = side('left'), rh = player.flatMode ? player.flatAnchorPos() : (R0 ? R0.palm : player.head), lh = player.flatMode ? player.head : (L0 ? L0.palm : player.head);
  const live = { h: [player.head.x, player.head.y, player.head.z], q: [q.x, q.y, q.z, q.w], rh: [rh.x, rh.y, rh.z], l: [lh.x, lh.y, lh.z], flat: player.flatMode ? 1 : 0, st: G.stage };
  emoteWalkOff(dt); emoteCamTick(dt);
  const vr = renderer.xr.isPresenting && !player.flatMode, emo = !!((selfBody.emote && selfBody.emote.active) || selfBody.film);      // (film: S&D's winning kill, you in it: all of you)
  vrEmoteView(vr && emo, live);
  if (selfBody.c.rag) selfBody.c.rag.hideHead = !(emo && player.flatMode && !renderer.xr.isPresenting) && !vrEC && !(ecRet && ecK > 0.3);      // (the head's back before this frame's pose is made, so the emote camera's first frame has it: emoteCam() used to put it back only after)
  selfBody.update(dt, player.vrEmoteHold ? { ...player.vrEmoteHold, st: G.stage } : live);
  // in VR your own arms aren't drawn on your body (your real hands are right there: the body's copy of them only lagged
  // behind and jittered about). Everyone else still sees them, smoothed. They're back for an emote, watched from out front
  const r = selfBody.c.rag, hideArms = !emo;      // (your own body's arms and hands: never on your own screen (phone, computer or headset): you've got the hand that eats and grabs. Shown in an emote, when the camera's round the front)
  if (!r.partHide) r.partHide = {};      // (this used to sit inside the comment above: a body without it threw every frame)
  for (const n of ['uArmL', 'lArmL', 'uArmR', 'lArmR']) r.partHide[n] = hideArms;
  if (!r.handHide) return;
  if (hideArms) { r.handHide.lArmL = r.handHide.lArmR = true; selfBody.armsHid = true; } else if (selfBody.armsHid) { r.handHide.lArmL = r.handHide.lArmR = false; selfBody.armsHid = false; }
}
// walking off mid-emote stops it, there and then, on everyone's game: 0.6m from where it started (phone / computer), or
// 0.4s of real stick (a headset's held still while you watch it from out front). A nudge doesn't
function emoteWalkOff(dt) {
  const sb = selfBody, E = sb && sb.emote; if (!E || !E.active) { if (sb) sb.emo0 = null; return; }
  const o = sb.emo0 || (sb.emo0 = { x: player.head.x, z: player.head.z, held: 0 }); let st = 0;
  if (player.flatMode) st = player.flatMove ? Math.hypot(player.flatMove.x, player.flatMove.z) : 0;
  else for (const h of player.hands) { const gp = h.handedness === 'left' && h.source && h.source.gamepad; if (gp) st = Math.hypot(gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0, gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0); }
  o.held = st > 0.5 ? o.held + dt : 0;
  if (o.held > 0.4 || (player.flatMode && Math.hypot(player.head.x - o.x, player.head.z - o.z) > 0.6)) { E.stop(); sb.emo0 = null; net.send({ t: 'emote', x: 1 }); }
}
// VR: your own emote, watched from out front. When it starts, your body stays where it was (and that's where everyone
// else sees you), and you're stood a couple of metres in front of it, facing it, until it's over; then you're back in it
let vrEC = null;
function vrEmoteView(on, live) {
  const sb = selfBody;
  if (on && !vrEC && sb) {
    const r = sb.c.rag, f = sb.fwd(), big = r.group ? r.group.scale.y : 1, ei = sb.emote.id && emoteInfo(sb.emote.id), dist = 2.5 * big * ((ei && ei.cam) || 1), a = 0.3, side = new THREE.Vector3(f.z, 0, -f.x);
    const look = new THREE.Vector3(r.root.x, 1.1 * big, r.root.z), want = emoteBestSpot(look, f, dist, 1.1 * big);
    vrEC = { pos: player.rig.position.clone(), rot: player.rig.rotation.y };
    player.vrEmoteHold = { h: live.h.slice(), q: live.q.slice(), rh: live.rh.slice(), l: live.l.slice(), flat: 0 };
    player.emoteLock = true;
    // turn so you face your body, then slide across so your head's on the spot
    const yawOf = (v) => Math.atan2(-v.x, -v.z), fw = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
    player.rig.rotation.y += yawOf(look.clone().sub(want)) - yawOf(fw); player.rig.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3()); player.rig.position.x += want.x - eye.x; player.rig.position.z += want.z - eye.z;
    player.rig.updateMatrixWorld(true); player.resetHandHistory && player.resetHandHistory();
    if (sb.c.rag) sb.c.rag.hideHead = false;
  } else if (!on && vrEC) {
    player.rig.position.copy(vrEC.pos); player.rig.rotation.y = vrEC.rot; player.rig.updateMatrixWorld(true);
    player.resetHandHistory && player.resetHandHistory();
    vrEC = null; player.vrEmoteHold = null; player.emoteLock = false;
  }
}
// the last line of defence: anything at an impossible position (NaN or Infinity: from a bad message, or a division by
// zero somewhere) goes back to where it last was, standing still. A NaN in the physics spreads to everything it touches
// and the whole room goes blank, so it's stopped here, every frame, and reported the first time
const _goodPos = new WeakMap(); let nanSeen = false, _rigGood = null;
const fin3 = (v) => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
function nanGuard() {
  const bodies = physics.world.bodies;
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i], p = b.position, q = b.quaternion;
    if (fin3(p) && fin3(b.velocity) && Number.isFinite(q.w) && fin3(q)) { let g = _goodPos.get(b); if (!g) _goodPos.set(b, g = [p.x, p.y, p.z]); else { g[0] = p.x; g[1] = p.y; g[2] = p.z; } continue; }
    const g = _goodPos.get(b) || [0, -50, 0]; p.set(g[0], g[1], g[2]); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); if (!(Number.isFinite(q.w) && fin3(q))) q.set(0, 0, 0, 1);
    if (b.previousPosition) b.previousPosition.copy(p); if (b.interpolatedPosition) b.interpolatedPosition.copy(p);
    if (!nanSeen) { nanSeen = true; try { window.__crash && window.__crash('caught', new Error('physics body at an impossible position (put back)')); } catch (e) {} }
  }
  const rp = player.rig.position;
  if (fin3(rp)) (_rigGood || (_rigGood = rp.clone())).copy(rp);
  else { rp.copy(_rigGood || new THREE.Vector3(0, 0, 0)); if (!nanSeen) { nanSeen = true; try { window.__crash && window.__crash('caught', new Error('player at an impossible position (put back)')); } catch (e) {} } }
}
const _losE = new THREE.Vector3(), _losH = new THREE.Vector3(), _losM = new THREE.Vector3();
let powerups = null, fpErrs = 0;
function newMenuShot() {
  const spots = room.tommySpots || [];
  let s = { x: room.start.x, y: room.start.z };
  // a spot with a clear view (nothing right in front of the lens: a bush, a pillar)
  const meshes = scene.children.filter(o => o.isMesh && !o.isInstancedMesh && o.visible && o.material && !o.material.transparent && !o.userData.cpuFreed), rc = new THREE.Raycaster();
  // (and nobody stood in front of it: a face filled the screen. The spot with the most room, if there's somebody by them all)
  const near = (c) => { let d = 99; for (const w of Character.ALL) if (w.rag && w.rag.mesh) d = Math.min(d, Math.hypot(w.pos.x - c.x, w.pos.z - c.y)); return d; }; let far = -1e9, looks = 0;
  for (let tries = 0; tries < 16 && looks < 6 && spots.length; tries++) {
    const c = spots[Math.floor(Math.random() * spots.length)], y = (room.floorAt ? room.floorAt(c.x, c.y) : 0) + 1.65, d = near(c); let ok = true;
    if (d < 2.8) { if (d - 100 > far) { s = c; far = d - 100; } continue; }
    for (const b of room.blockers || []) if (c.x > b.x0 - 1 && c.x < b.x1 + 1 && c.y > b.z0 - 1 && c.y < b.z1 + 1 && (b.y1 ?? 2) > 1.2) { ok = false; break; }      // (the level's own shapes: by their footprints)
    if (ok) looks++; for (let a = 0; a < 6 && ok; a++) { rc.set(_b.set(c.x, y, c.y), new THREE.Vector3(Math.sin(a * 1.047), 0, Math.cos(a * 1.047))); rc.far = 1.0; if (rc.intersectObjects(meshes, false).length) ok = false; }
    if (ok) { s = c; break; } if (d - 50 > far) { s = c; far = d - 50; }
  }
  menuShot.t = 6.5; menuShot.yaw = Math.random() * Math.PI * 2; menuShot.dir = Math.random() < 0.5 ? -1 : 1;
  menuCam.position.set(s.x, (room.floorAt ? room.floorAt(s.x, s.y) : 0) + 1.65, s.y);
}
// (still: the pause menu's: the place's own clock and the weather's stand still, the lamps follow the camera)
function turnMenuShot(dt, still = false) {
  if (KIT && KIT.view) { KIT.wait(dt); renderer.render(scene, KIT.cam); return; }      // (RACE A MATE: the start line, behind PLAY)
  if ((menuShot.t -= dt) <= 0) newMenuShot();
  menuShot.yaw += dt * 0.09 * menuShot.dir;
  menuCam.rotation.set(-0.12, menuShot.yaw, 0, 'YXZ');
  if (menuCam.aspect !== camera.aspect || (still && menuCam.fov !== menuShot.fov)) { menuCam.aspect = camera.aspect; menuShot.fov = menuCam.fov = still ? (camera.aspect < 1 ? 72 : 60) : camera.fov; menuCam.updateProjectionMatrix(); }
  room.camera = menuCam; room.update(still ? 0 : dt); if (still && room.updateLightPool) room.updateLightPool(dt); room.camera = camera;
  weather.update(still ? 0 : dt, menuCam);      // (weather.js)
  renderer.render(scene, menuCam);
}
function frame(simDt) {
  foodGlow(performance.now() / 1000);
  chatUI.update(); music.update(Math.min(0.05, 1 / 60)); tvs.update(1 / 60); pauseEl.classList.toggle('playing', !!(music.state.playing && music.state.key));
  if (renderer.xr.isPresenting && simDt == null) { vrMenuButtons(); vrEmote.update(); vrDev.update(1 / 60); }
  if (paused && simDt == null && net.connected) { if (renderer.xr.isPresenting) { vrPause.open(); vrPause.update(1 / 60); } }
  else if (paused && simDt == null) { const pd = Math.min(clock.getDelta(), 0.05); if (director.fives) director.fives.resting(); if (renderer.xr.isPresenting) { vrPause.open(); vrPause.update(1 / 60); renderer.render(scene, camera); } else pauseView(pd); return; }    // frozen until RESUME
  fpArms.hide();      // (your first-person arms: only in a frame that poses them, just before it's drawn, below)
  const rawDt = simDt ?? Math.min(clock.getDelta(), 0.05), dt = juice.scale(rawDt);      // (hit-stop and slow-mo: juice.js)
  juice.update(rawDt);
  if (!director.fives) try { selfBodyUpdate(dt); } catch (e) { if (!selfBodyErrs++) { window.__crash && window.__crash('frame', e, { where: 'self body' }); console.warn('self body', e); } }      // (with the real frame time: a fixed 1/60 made your own body's emotes run slow and its physics bodies run away)
  time += dt;
  // (the game that's on, told to the menu when it changes, for the page's address or the room's mark: a page Safari loads
  // again comes back into this place and game, menu.js __gameNow. The warm-up counts as the game that's coming)
  { const m = (warm && warm.mode) || director.fullMode || director.mode; if (director.running !== false) noteGame(m); }
  for (const f of (window.RS && window.RS.onFrame) || []) try { f(dt); } catch (e) { console.warn('onFrame', e); }      // (developer mode's test bench)
  const xr = renderer.xr.isPresenting;
  if (G.over || rcEl) receiptSync(); opening.tick(dt); if (opening.on && director.fives) opening.place(noteObstacles(), [], viewW(), viewH());      // (the words that open a game: js/band.js. KICK ABOUT and the cars don't come by arbitrateNotes, which finds them their place in the others)
  if (loadShown && !G.lsFirst) { G.lsFirst = true; const pa = window.__lsPlaceAt; if (pa) try { localStorage.setItem('rs_lsbuild', Math.min(30, (performance.now() - pa) / 1000).toFixed(1)); } catch (e) {} window.LoadArt && window.LoadArt.bar.step(0.9, 0.97, 0.6); }      // (the level's built and drawing: the pint's nearly full; how long the build took, for next time's pint)
  if (loadShown && time > 0.15) hideLoading();
  if (!xr) updateZoom();      // a couple of frames in: the level's there

  // WAITING (before PLAY): nothing runs, no people, no physics, no food. Just a slow turn round one spot in the map,
  // cutting to a different part of it every few seconds.
  if (!xr && !player.flatMode && simDt == null) {
    turnMenuShot(dt); return;
  }

  if (director.fives) { fivesFrame(dt, simDt); return; }      // (KICK ABOUT: just the match, the place and the weather. None of the food, bodies and physics of the other games)

  // growth tween (0.6s elastic "boing")
  if (G.scaleT < 1) {
    G.scaleT = Math.min(1, G.scaleT + dt / 0.6);
    player.setScale(G.scaleFrom + (G.scaleTo - G.scaleFrom) * elasticOut(G.scaleT));
  }

  { const rp = player.rig.position, lw = G.lastWalk || (G.lastWalk = rp.clone()), d = Math.hypot(rp.x - lw.x, rp.z - lw.z); if (d < 2 && director.running && !G.over) track('walk', d); lw.copy(rp); }      // (how far you walked: the awards)
  player.update(dt, time); player.updateFace(dt);
  net.update(dt, player, G, scene);

  // touch the cabin lightbox in VR to flick to the next message
  if (xr && room.lightbox) { const lp = room.lightbox.mesh.getWorldPosition(_b); for (const h of player.hands) if (h.tracked && h.palm.distanceTo(lp) < 0.14) { if (!room.lightbox.cool) { room.lightbox.next(); sfx('toggle', lp, 0.6); h.pulse && h.pulse(0.5, 50); } room.lightbox.cool = 1; } if (room.lightbox.cool) room.lightbox.cool = Math.max(0, room.lightbox.cool - dt) || 0; }
  // press a game's PLAY sign by touching it (headset hands)
  if (xr) for (const gm of room.games || []) if (gm.button && gm.button.visible) for (const h of player.hands) if (h.tracked && h.palm.distanceTo(gm.button.position) < 0.2) { gm.toggle(); h.pulse && h.pulse(0.6, 60); }
  // play a fruit machine by touching it (headset hands)
  if (room.machines && xr && !director.imposter && !director.prophunt) for (const h of player.hands) if (h.tracked) for (const m of room.machines) if (h.palm.distanceTo(m.front) < 0.35 && m.spin()) { sfx('reels', m.front, 1); h.pulse && h.pulse(0.6, 80); }
  // eating & drinking held food (VR hands, or the on-screen hand)
  for (const h of player.flatMode ? [player.flatHolder] : player.hands) {
    const it = h.held;
    if (!it || it.dead) continue;
    if (it.def.drink) { drinkUpdate(it, h, dt); continue; }
    if (!it.def.prop && mouthGap(it) < TUNING.mouthRadius * player.scale) bite(it, h);
  }

  // A FULL-SCREEN CUT SCENE ON YOUR OWN (Ben's trip to Turkey): the world behind it stops dead (nobody walks about,
  // talks or throws anything, the timer waits, nothing's heard) until it's over. In a room the others carry on playing,
  // so it keeps running there
  const held = !!(attackFx.inCutscene && !net.connected);
  setHush(held);
  { const ink = attackFx.inScene; for (const c of Character.ALL) if (c.bubble) { if (ink) { if (c.bubble.visible) { c.bubble.visible = false; c.inkHid = true; } } else if (c.inkHid) { c.inkHid = false; if (c.speakT > 0) c.bubble.visible = true; } } }      // (Ben's ink film: no speech bubbles over it, back after if still talking)
  if (held) { attackFx.update(dt); if (player.flatMode) { updateTouchUI(); touch.busy(true); } G.fpsFrames++; G.fpsT += dt; if (G.fpsT >= 1) { G.fps = Math.round(G.fpsFrames / G.fpsT); G.fpsFrames = 0; G.fpsT = 0; }
    if (simDt == null) renderer.render(scene, camera); return; }
  bagOpen.update(dt);      // (a Lidl bag being opened: after you've moved, bagopen.js)
  items.update(dt); foodDetail.update(dt, items.items, player.head);
  if (!(director.snd && director.snd.warmHeld && director.snd.warmHeld())) warmEmotes(1);      // (everyone's emote hands and props made beforehand, a millisecond a frame: emotes.js. Not while S&D's bomb goes off or its round changes over: snd.js warmHeld)
  vegAndHits(dt);
  if (xr) slaps();
  physics.step(dt * (director.snd && director.snd.rep ? director.snd.rep.k : 1));      // (S&D's winning kill, seen again: whoever goes down in it goes down as slowly as the rest: sndreplay.js)
  nanGuard();
  if (room.nav) room.nav.spent = 0;      // (each frame's path finding allowance: nav.js)
  for (const c of cast) c.update(dt, mp.ctxFor(c, ctx));
  mp.update(dt);
  // people don't walk through each other (or through Ronnie)
  for (let i = 0; i < cast.length; i++) {
    const a = cast[i].rag; if (a.mode === 'ragdoll') continue;
    const dxp = a.root.x - player.head.x, dzp = a.root.z - player.head.z, dp = Math.hypot(dxp, dzp), minP = 0.45 * player.scale;
    if (dp < minP && dp > 1e-3) { a.root.x += dxp / dp * (minP - dp); a.root.z += dzp / dp * (minP - dp); }
    for (let j = i + 1; j < cast.length; j++) {
      const b = cast[j].rag; if (b.mode === 'ragdoll') continue;
      const dx = b.root.x - a.root.x, dz = b.root.z - a.root.z, d = Math.hypot(dx, dz);
      if (d < 0.55 && d > 1e-3) { const p = (0.55 - d) / 2 / d; a.root.x -= dx * p; a.root.z -= dz * p; b.root.x += dx * p; b.root.z += dz * p; }
    }
  }
  director.update(dt, ctx);
  try { powerups && powerups.update(dt, time); } catch (e) { window.__crash && window.__crash('frame', e, { where: 'powerups' }); console.error('powerups', e); }
  tvShows.update(dt, camera);
  attackFx.update(dt);
  if (player.flatMode) { updateTouchUI(); touch.busy(!!(attackFx.cut && (!attackFx.cut.overlay || attackFx.inScene))); }

  // timers & tint
  if (G.locoT > 0) {
    G.locoT -= dt; if (Math.floor((G.locoT + dt) * 10) !== Math.floor(G.locoT * 10)) G.wristDirty = true;
    if (G.locoT <= 0) { G.locoT = 0; stopLocoMusic(); room.hemi.color.set(0xc9d6ff); G.wristDirty = true; }
  }
  if (G.stoutT > 0) { G.stoutT -= dt; if (Math.floor((G.stoutT + dt) * 10) !== Math.floor(G.stoutT * 10)) G.wristDirty = true; }
  if (G.gagT > 0) G.gagT -= dt;
  if (G.poopT > 0) { G.poopT -= dt; tint.set(0xff0000, 0.5 * Math.min(1, G.poopT)); }
  else if (G.fxTintT > 0) { G.fxTintT -= dt; tint.set(G.fxTint, G.fxTintOp * Math.min(1, G.fxTintT)); }
  else if (G.gagT > 0) tint.set(0x2bd62b, 0.35 * Math.min(1, G.gagT));
  else if (G.stoutT > 0) tint.set(0x8a5a1a, 0.18);
  else if (G.locoT > 0) tint.set(0xff8a00, 0.13 + Math.sin(time * 8) * 0.03);
  else tint.set(0xff8a00, 0);
  tint.update(dt);

  crumbs.update(dt); sauce.update(dt);
  puffs.update(dt);
  words.update(dt);
  room.update(dt);
  weather.update(dt, camera);      // weather and the time of day (weather.js)
  for (const gm of room.games || []) { gm.allowed = director.mode === 'roam'; gm.update(dt, player); }     // darts / table tennis: Free Roam only
  roamMapTick();      // (free roam's map: minimap.js)

  if (bannerT > 0) {
    bannerT -= dt;
    const k = 2.6 - bannerT;
    let pop = k < 0.08 ? k / 0.08 * 1.15 : 1.15 - Math.min(0.15, (k - 0.08));      // (up in 80 ms, like the words: fx.js)
    if (bannerSlam) { pop = k < 0.14 ? 2.3 - k / 0.14 * 1.3 : 1 + 0.1 * Math.exp(-(k - 0.14) * 9) * Math.cos((k - 0.14) * 30);      // (a stage name SLAMS in: huge, down hard, a wobble)
      if (k >= 0.14 && !banner.slammed) { banner.slammed = true; juice.shake(0.6, 'slam'); } if (k < 0.14) banner.slammed = false; }
    let bs = renderer.xr.isPresenting ? 0.6 : 1;        // (headset: smaller, so it's all in the middle of your view)
    if (!renderer.xr.isPresenting) { const D = 1.3, seen = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect; bs = Math.min(1, seen * 0.94 / (1.2 * 1.15)); }      // (a portrait phone: shrunk to fit across the screen, never off its edges)
    if (!renderer.xr.isPresenting) bs *= banner.userData.fit || 1;      // (no clear place for it at full size: arbitrateNotes shrinks it)
    banner.scale.set(1.2 * pop * player.scale * bs, 0.45 * pop * player.scale * bs, 1);
    banner.position.copy(player.head).addScaledVector(player.fwd, 1.3 * player.scale);
    if (!renderer.xr.isPresenting && camera.aspect < 1) banner.position.addScaledVector(_bnUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize(), 0.25 * 2.6 * player.scale * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));      // (an upright phone: up to a quarter of the way down the screen, so its middle stays clear)
    if (banner.userData.nudge && !renderer.xr.isPresenting) banner.position.addScaledVector(_bnUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize(), banner.userData.nudge);      // (arbitrateNotes slid it clear of the panels)
    banner.material.opacity = bannerT < 0.4 ? bannerT / 0.4 : 1;
    if (bannerT <= 0) banner.visible = false;
  }
  arbitrateNotes(dt);

  // fps (shown on the wrist so you can check you're at 72)
  G.fpsFrames++; G.fpsT += dt;
  if (G.fpsT >= 1) { G.fps = Math.round(G.fpsFrames / G.fpsT); G.fpsFrames = 0; G.fpsT = 0; G.wristDirty = true;
}
  G.wristT -= dt;
  if (director.running && director.mode !== 'classic' && Math.floor(director.timeLeft) !== G.lastHudSec) { G.lastHudSec = Math.floor(director.timeLeft); G.wristDirty = true;
    if (G.lastHudSec < 5 && director.timeLeft > 0) juice.flash(0xff3030, 0.2, 0.45, 'tick'); }      // (the last five seconds: a red blink each one, with the sound off too)
  // the last 30 seconds: the music and the sounds speed up (audio.js setRush), the clock pulses (hudExtras)
  { const rush = director.running && director.mode !== 'classic' && director.timeLeft > 0 && director.timeLeft <= 30; if (rush !== !!G.rush) { G.rush = rush; setRush(rush ? 1.08 : 1); try { music.el.playbackRate = rush ? 1.08 : 1; } catch (e) {} } }
  // the counters roll up to their new values (the Bulk, Run the Pub's takings), ticking as they go
  { const tick = () => sfx('tick', null, 0.07); G.bulkShown = juice.roll('bulk', G.bulk, dt, tick); if (director.runpub) G.moneyShown = juice.roll('money', director.runpub.money, dt, tick);
    if (juice.rolling('bulk', G.bulk) || (director.runpub && juice.rolling('money', director.runpub.money))) { G.wristDirty = true; if (G.wristT > 1 / 30) G.wristT = 1 / 30; } }
  { const hl = director.hud(); if (hl !== G.lastHudLine) { G.lastHudLine = hl; G.wristDirty = true; } if ((director.imposter || director.prophunt || director.snd) && (G.impHudT = (G.impHudT || 0) - dt) <= 0) { G.impHudT = 0.25; G.wristDirty = true; } }   // e.g. the attack countdown ticking
  // (the meter's moving parts: the bar sliding to its level, the combo timer draining, the flash, the near-full glow:
  // redrawn quicker while any of them is moving)
  { const max0 = G.stage === STAGES.length - 1, c0 = STAGES[G.stage].bulk, n0 = max0 ? c0 : STAGES[G.stage + 1].bulk, want = max0 ? 1 : Math.max(0, Math.min(1, (G.bulk - c0) / (n0 - c0)));
    if (G.fillShown == null || want < G.fillShown - 0.5) G.fillShown = want; else G.fillShown += (want - G.fillShown) * Math.min(1, dt * 9);
    if (G.meterFlash > 0) G.meterFlash = Math.max(0, G.meterFlash - dt * 2.2);
    const comboLive = G.combo >= 2 && time - G.comboAt < COMBO_GAP; if (!comboLive && G.combo >= 2 && time - G.comboAt >= COMBO_GAP) { G.combo = 0; G.wristDirty = true; }
    if (Math.abs(want - G.fillShown) > 0.002 || G.meterFlash > 0 || comboLive || (!max0 && want > 0.85)) { G.wristDirty = true; if (G.wristT > 1 / 30) G.wristT = 1 / 30; } }
  // (the top-left box's mode bits, the clock and the like: redrawn when they change)
  if ((G.hxT = (G.hxT || 0) - dt) <= 0) { G.hxT = 0.25; const k = JSON.stringify(hudExtras()); if (k !== G.hxK) { G.hxK = k; G.wristDirty = true; } }
  if (warm && (warm.sayT -= dt) <= 0) { warm.sayT = 1; warmUI.draw(); }
  // the warm-up: no top-left box (no FREE ROAM over it), and nobody but the narrator talks
  if (!!warm !== !!globalThis.RS_HUSH) { globalThis.RS_HUSH = !!warm; if (!warm && player.wrist && player.flatMode) player.wrist.visible = true; }
  if (warm && player.wrist && player.flatMode && player.wrist.visible) player.wrist.visible = false;
  // (the Boss Fight has its own big health bar: the top-left box would only say the same again, so it's not shown)
  if (player.wrist && player.flatMode && !G.over) { const tl = tlState(); if (G.dnBust > 0) G.dnBust -= dt; tlHud.update(tl); const hide = !!(tl || director.mode === 'date' || director.boss || director.prophunt || (/^bulkoff/.test(director.mode) && !warm));      // (THE EAT-OFF: its own clock and counters instead, eatoffhud.js)
    if (hide) { if (player.wrist.visible) { player.wrist.visible = false; G.meterHid = true; } } else if (G.meterHid) { player.wrist.visible = true; G.meterHid = false; } }
  { const d = director, eo = /^bulkoff/.test(d.mode) && player.flatMode && !renderer.xr.isPresenting && !warm,      /* (developer mode's test rooms too: the owner tries it there) */ vs = eo ? eatOffVs() : null, tier = G.combo >= 2 && time - G.comboAt < COMBO_GAP ? comboTier(G.combo) : null;
    eoHud.update(dt, { on: eo, running: d.running && d.timeLeft > 0, t: d.timeLeft || 0, total: (MODES[d.mode] && MODES[d.mode].time) || 60, eaten: G.eaten, kcal: (d.stats && d.stats.kcal) || 0, type: d.lastAte, combo: tier ? G.combo : 0, comboCol: tier && tier[1],
      stage: `${d.mode === 'bulkoff2' && d.player2 ? 'PLAYER ' + d.player2.stage + ' · ' : ''}SIZE ${G.stage + 1} · ${stageNameOf(G.stage).toUpperCase()}`, me: vs ? vs.me : Math.round((d.stats && d.stats.bulk) || 0), them: vs ? vs.them : null, themName: vs && vs.name, meFace: meterFace(), themFace: null, rows: eo ? eatOffRows() : null }); }
  attackArrow();
  { const fid = meterFace(); if (fid !== G.meterFaceId) { G.meterFaceId = fid; face(fid); G.wristDirty = true; } }      // (the eat meter's face: fetched as soon as you're who you are)
  if (G.wristDirty && G.wristT <= 0) {
    G.wristDirty = false; G.wristT = 0.1;
    const max = G.stage === STAGES.length - 1;
    const cur = STAGES[G.stage].bulk, next = max ? cur : STAGES[G.stage + 1].bulk;
    const tierNow = G.combo >= 2 && time - G.comboAt < COMBO_GAP ? comboTier(G.combo) : null;
    player.drawWrist({
      stage: G.stage, stages: STAGES.length, name: stageNameOf(G.stage), face: meterFace(), bulk: G.bulkShown ?? G.bulk, next, max,
      fill: G.fillShown ?? (max ? 1 : (G.bulk - cur) / (next - cur)), loco: G.locoT, combo: tierNow ? { n: G.combo, col: tierNow[1], word: tierNow[2], left: 1 - (time - G.comboAt) / COMBO_GAP } : null, flash: G.meterFlash || 0, glow: !max && (G.bulk - cur) / (next - cur) > 0.85 ? 0.5 + 0.5 * Math.sin(time * 9) : 0, stout: G.stoutT, eaten: G.eaten, swats: G.swats, fps: G.fps,
      modeLine: (window.__devMode || window.__devPending) ? 'TEST BENCH · NO RANDOM ATTACKS' : director.hud(), title: (window.__devMode || window.__devPending) ? 'DEVELOPER MODE' : warm ? 'WARM-UP · ' + (PAUSE_MODES[warm.mode] ? PAUSE_MODES[warm.mode][1] : warm.mode.toUpperCase()) + ' NEXT' : modeTitle(), dev: !!(window.__devMode || window.__devPending),
      pub: director.runpub ? { ...director.runpub.hudState(director.timeLeft), money: G.moneyShown ?? director.runpub.money } : null,
      imp: director.imposter ? director.imposter.hudState() : null,
      custom: director.prophunt ? (g2, w, h) => director.prophunt.drawWrist(g2, w, h) : null,      // (PROP HUNT draws its own wrist)
      extras: hudExtras(),      // (what this mode shows under the meter, or a box of its own: SWEEP, BOSS FIGHT)
      mini: director.mode === 'roam' && player.flatMode && !renderer.xr.isPresenting && !warm && !window.__devMode && !window.__devPending,      // (FREE ROAM on a screen: just the face and what you've eaten)
      atkDeg: G.atkWd ?? null, accent: window.PlayPoster ? window.PlayPoster.info(director.fullMode || director.mode).ac : null,      // (the attacker arrow, in a headset; the mode's own accent)
    });
  }

  // (out of anyone who moved into you since you moved: the room's players, the squad and the modes' bots all move after you in a frame)
  if (player.bodyPush && !player.ghost && !renderer.xr.isPresenting) player.clampHead(true);
  _b.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(_q));
  setListener(player.head, player.fwd, _b);

  // (the Boss Fight's intro shot: its camera starts near you, so your own body, and anyone else right by the camera, is
  // left out of that shot: it used to fill the screen with the back of your own character)
  const cineC = simDt == null && director.boss && director.boss.cineCam(), cineHid = [];
  if (cineC) { const cp = cineC.position, groups = [selfBody && selfBody.c && selfBody.c.rag.group, ...[...net.players.values()].map(q => q.avatar && q.avatar.c && q.avatar.c.rag.group), ...cast.filter(c => c !== director.boss.c && c.rag).map(c => c.rag.group)];
    for (const gr of groups) { if (!gr || !gr.visible) continue; const near = gr === (selfBody && selfBody.c && selfBody.c.rag.group) || (() => { const w = gr.getWorldPosition(new THREE.Vector3()); return Math.hypot(w.x - cp.x, w.z - cp.z) < 1.5; })(); if (near) { gr.visible = false; cineHid.push(gr); } } }
  const dateC = simDt == null && director.date ? director.date.cineCam() : null;      // (DATE NIGHT's film shots, on a phone or a computer: datenight.js)
  const view = simDt == null ? (cineC || dateC || (director.boss && director.boss.viewCam()) || (director.prophunt && director.prophunt.viewCam()) || (director.snd && director.snd.viewCam()) || (director.imposter && ((director.imposter.replay && director.imposter.replay.cam) || (director.imposter.film && director.imposter.film.cam))) || (window.__devCam && window.__devCam()) || emoteCam() || camera) : camera, emoView = view === thirdCam;      // (the camera this frame is drawn with: the levels of detail and shadow casters are picked for it)
  // (Search & Destroy's shop: its showcase covers the whole screen while it's up, so the world isn't drawn under it at all;
  // while it fades in or out it's drawn over the world. sndshop.js. Not a frame of play for AUTO's frame-rate watch)
  const shopV = simDt == null && director.snd && director.snd.shopLevel ? director.snd.shopLevel() : 0;
  // your own arms and hands (fparms.js): posed last, on whatever they're holding where it is now, so nothing lags
  try { flatHand(player, net.char || 'ronnie', renderer.xr.isPresenting || fpHidden(view), dt, items); } catch (e) { if (!fpErrs++) { window.__crash && window.__crash('frame', e, { where: 'fp hand' }); console.warn('fp hand', e); } }
  try { fpArms.frame(dt, player.flatMode && !renderer.xr.isPresenting); } catch (e) { fpArms.hide(); fpArms.errs = fpErrs + 1; if (!fpErrs++) { window.__crash && window.__crash('frame', e, { where: 'fp arms' }); console.warn('fp arms', e); } }
  try { quality.frame(simDt, !!(shopV || emoView || vrEC || paused || G.over || loadShown || cineC || dateC || attackFx.inCutscene || attackFx.cut || (director.imposter && (director.imposter.replay || director.imposter.film)) || (director.snd && director.snd.rep && director.snd.rep.on)), view); } catch (e) { console.warn('quality', e); }      // (levels of detail, and AUTO's frame-rate watch)      // (emoView, vrEC: watching your own emote is a shot, like a film: the frame-rate watch doesn't count it, so it never steps the game's quality down)
  if (simDt == null) { if (shopV < 1) { fpHide(view); bodyHide(view, Character.ALL, selfBody && selfBody.c); try { renderer.render(scene, view); } finally { fpShow(); bodyShow(); } } if (shopV > 0) try { director.snd.shopDraw(renderer, shopV < 1); } catch (e) { console.warn('shop', e); } }      /* (__devCam: developer mode MODELS camera) */      // (Imposter's replay, the BOSS FIGHT entrance and a PROP HUNT hider's view of their prop have their own cameras)
  for (const gr of cineHid) gr.visible = true;
  learnShader();      // (a shader built during play: remember its kind, so next time it's built up front)
}
// KICK ABOUT's frame (js/fives/index.js): the room's words, the match, the place, drawn through the match's own camera (not at all
// while one of its full screens covers everything)
function fivesFrame(dt, simDt) {
  if (player.wrist && player.wrist.visible) { player.wrist.visible = false; G.meterHid = true; }      // (no eat meter: nobody's eating)
  const f = director.fives; net.update(dt, player, G, scene); mp.update(dt); director.update(dt, ctx); room.update(dt); const cam = f.viewCam(), hid = f.covered; weather.update(dt, cam);
  G.fpsFrames++; G.fpsT += dt; if (G.fpsT >= 1) { G.fps = Math.round(G.fpsFrames / G.fpsT); G.fpsFrames = 0; G.fpsT = 0; }
  cam.updateMatrixWorld(); _a.setFromMatrixPosition(cam.matrixWorld); _c.set(0, 0, -1).transformDirection(cam.matrixWorld); _b.set(0, 1, 0).transformDirection(cam.matrixWorld); setListener(_a, _c, _b);
  try { quality.frame(simDt, hid || paused || f.still, cam); } catch (e) { console.warn('quality', e); }
  if (simDt == null && !hid) renderer.render(scene, cam); else if (simDt == null && paused) turnMenuShot(dt, true);      // (paused in a room over one of its full screens: the place going round behind the menu)
  learnShader();
}
// your own emote, on a phone or a computer: the camera swings round in front of you so you can watch your character do
// it (your own head shows while it does), then eases back to your eyes when it's done. While it plays you can move it
// (owner 2026-12-06): drag to orbit round yourself (all the way round, from just under eye level up to high above), pinch
// or the mouse wheel to zoom. It's only your camera: nothing is sent, and the drag isn't movement (the stick still walks
// you off). Left alone for a few seconds it drifts gently back to its height and distance. Walls pull it in, never through.
const thirdCam = new THREE.PerspectiveCamera(55, 1, 0.05, 200); let ecK = 0, ecLock = null, ecRet = false;
const _avQ = new THREE.Quaternion(), _avE = new THREE.Euler(), _proneQ = new THREE.Quaternion(), _X1 = new THREE.Vector3(1, 0, 0);
const _ecV = new THREE.Vector3(), _ecM = new THREE.Matrix4(), _ecUp = new THREE.Vector3(0, 1, 0), EC_PMIN = -0.05, EC_PMAX = 1.2;
const emoteCamOn = () => { const sb = selfBody; return !!(sb && player.flatMode && !renderer.xr.isPresenting && sb.emote && sb.emote.active); };
// the drag / pinch / wheel on the 3D view, while your emote camera's up: true = used (so it doesn't turn your view)
function emoteOrbit(dx, dy) { if (!ecLock || !emoteCamOn()) return false; ecLock.ty -= dx * 1.3; ecLock.tp = THREE.MathUtils.clamp(ecLock.tp + dy * 1.1, EC_PMIN, EC_PMAX); ecLock.idle = 0; return true; }
function emoteZoom(f) { if (!ecLock || !emoteCamOn() || !(f > 0)) return false; ecLock.td = THREE.MathUtils.clamp(ecLock.td * f, ecLock.dMin, ecLock.dMax); ecLock.idle = 0; return true; }
// every frame (selfBodyUpdate, with the real frame time): where the emote camera wants to be
function emoteCamTick(dt) {
  const sb = selfBody, flat = player.flatMode && !renderer.xr.isPresenting, on = emoteCamOn();
  if (!flat || !sb) { ecK = 0; ecLock = null; } else if (on) ecK = Math.min(1, ecK + dt * 3); else ecK = ecLock ? Math.max(0, ecK - dt * 2.6) : 0;
  ecRet = !on && ecK > 0;
  if (!on) { if (sb) sb.emYaw = null; if (!ecRet) ecLock = null; return; }
  // where it starts and what it looks at are worked out once, when the emote starts (no following the bob of the body)
  if (!ecLock || ecLock.em !== sb.emote.id || (sb.emote.t || 0) < ecLock.lastT) {
    // (you face exactly where you were looking, and the camera goes out in front of that: your body could still be
    // turning to catch up with your view, and the camera went round the side)
    _avE.setFromQuaternion(camera.getWorldQuaternion(_avQ), 'YXZ'); const hy = _avE.y + Math.PI; sb.yaw = hy; sb.yawV = 0; sb.emYaw = hy;
    const r = sb.c.rag, f = new THREE.Vector3(Math.sin(hy), 0, Math.cos(hy)), ch = r.drawn ? r.drawn(r.pos('chest', new THREE.Vector3())) : r.pos('chest', new THREE.Vector3());
    const big = r.group ? r.group.scale.y : 1, ei = sb.emote.id && emoteInfo(sb.emote.id), dist = 2.9 * big * ((ei && ei.cam) || 1);
    const look = new THREE.Vector3(r.root.x, Math.max(0.6, ch.y * 0.85), r.root.z), want = emoteBestSpot(look, f, dist, 1.55 * big);
    // (as an orbit round what it looks at: the spot before any wall pulled it in, so the same wall gives the same spot)
    const yaw = Math.atan2(want.x - look.x, want.z - look.z), pitch = THREE.MathUtils.clamp(Math.atan2(1.55 * big - look.y, dist), EC_PMIN, EC_PMAX), d3 = dist / Math.cos(pitch);
    ecLock = { em: sb.emote.id, lastT: 0, look, yaw, pitch, dist: d3, ty: yaw, tp: pitch, td: d3, p0: pitch, d0: d3, idle: 0, dMin: Math.min(1.2 * big, d3), dMax: Math.max(5 * big, d3 * 1.2), pos: null, q: new THREE.Quaternion() }; }
  const L = ecLock; L.lastT = sb.emote.t || 0; L.idle += dt;
  if (L.idle > 3) { const g = Math.min(1, dt * 0.6); L.tp += (L.p0 - L.tp) * g; L.td += (L.d0 - L.td) * g; }      // (left alone: drift gently back to the start's height and distance, not round)
  const k = 1 - Math.exp(-dt * 10); L.yaw += (L.ty - L.yaw) * k; L.pitch += (L.tp - L.pitch) * k; L.dist += (L.td - L.dist) * k;
  const hz = Math.cos(L.pitch) * L.dist; _ecV.set(L.look.x + Math.sin(L.yaw) * hz, Math.max(0.35, L.look.y + Math.sin(L.pitch) * L.dist), L.look.z + Math.cos(L.yaw) * hz);
  emoteCamSpot(L.look, _ecV);
  // (right up against a wall on this side: no room for a camera there, so it rises up over you until it can see you)
  for (let p = L.pitch + 0.1; ecClear < Math.min(0.9, L.dist * 0.5) && p < 1.5; p += 0.1) { const h2 = Math.cos(p) * L.dist; _ecV.set(L.look.x + Math.sin(L.yaw) * h2, L.look.y + Math.sin(p) * L.dist, L.look.z + Math.cos(L.yaw) * h2); emoteCamSpot(L.look, _ecV); }      // (a wall or the furniture in the way: in along the line towards you, never through it)
  if (!L.pos) L.pos = _ecV.clone(); else { L.pos.lerp(_ecV, 1 - Math.exp(-dt * 14)); emoteCamSpot(L.look, L.pos); }      // (the eased spot too: easing round a corner could cut through it)
  _ecM.lookAt(L.pos, L.look, _ecUp); L.q.setFromRotationMatrix(_ecM);
}
// NOTHING FIRST-PERSON IN VIEW DURING YOUR EMOTE (owner 2026-12-06): your food hand, S&D's gun and hands, Prop Hunt's
// gun, Run the Pub's plate (on a phone, a computer or in a headset's hand) are hidden for the drawing only, the whole time
// the emote plays and its camera's out, then put straight back: the game's own state (weapon, ammo, aim) never changes.
// Anything first-person on the camera or in a hand is tagged userData.fp where it's made.
const _fpHid = [];
// And whenever the frame's drawn from any camera but your own eyes (developer mode's MODELS camera, a replay, a film
// shot): your first-person hand is 40cm in front of your eyes, and drawn from behind you it floated in the shot, a spare
// hand over whoever was in front of you (the owner's Connor with a pint, 2026-12-07)
function fpHidden(view) { const sb = selfBody; return !!(ecK > 0 || vrEC || (sb && sb.emote && sb.emote.active) || (view && view !== camera)); }
function fpHide(view) {
  _fpHid.length = 0; if (!fpHidden(view)) return _fpHid;
  const hide = (o) => { if (o && o.visible) { o.visible = false; _fpHid.push(o); } };
  hide(player.flatGrip); for (const o of player.camera.children) if (o.userData.fp) hide(o);
  for (const h of player.hands) for (const g of [h.ctrl, h.grip]) if (g) for (const o of g.children) if (o.userData.fp) hide(o);
  return _fpHid;
}
function fpShow() { for (const o of _fpHid) o.visible = true; _fpHid.length = 0; }
// the camera to draw with (null: your own eyes): from your eyes out to the emote camera's spot and back, eased
function emoteCam() {
  if (!ecLock || !ecLock.pos || !(ecK > 0) || !selfBody || !player.flatMode || renderer.xr.isPresenting) return null;
  const s = ecK * ecK * (3 - 2 * ecK); camera.getWorldPosition(thirdCam.position).lerp(ecLock.pos, s); camera.getWorldQuaternion(thirdCam.quaternion).slerp(ecLock.q, s);
  thirdCam.aspect = camera.aspect; thirdCam.fov = camera.fov; thirdCam.updateProjectionMatrix(); thirdCam.updateMatrixWorld();
  return thirdCam;
}
// the emote camera mustn't end up behind a wall or inside the furniture (a chair back filling the screen): come in along
// the line towards you until the view's clear (walls and solid things from the room's colliders, tables and chairs from
// its footprints), but never closer than about a metre
let ecClear = 0; const _ecBox = new THREE.Box3(), _ecHit = new THREE.Vector3(), _ecRay = new THREE.Ray();
// where to watch your own emote from: out in front, a little to one side. If a wall or the furniture is in the way there
// (you're stood by a wall: the view came right in to your nose), try round the other side, then further round, and take
// whichever spot sees you from furthest away (the ones nearer straight-on win if they're nearly as good)
function emoteBestSpot(look, f, dist, y) {
  const side = new THREE.Vector3(f.z, 0, -f.x); let best = null;
  for (const [i, a] of [0, 0.3, -0.3, 0.75, -0.75, 1.25, -1.25, 1.8, -1.8, 2.4, -2.4, Math.PI].entries()) {      // (straight in front of you first; from behind only if there's no room in front: facing a wall in a narrow spot, every front spot came in to a metre, through the wall)
    const w = new THREE.Vector3(look.x, y, look.z).addScaledVector(f, Math.cos(a) * dist).addScaledVector(side, Math.sin(a) * dist);
    emoteCamSpot(look, w); const clear = Math.hypot(w.x - look.x, w.z - look.z), d = clear - i * 0.04;
    if (clear >= Math.min(dist, 1.7) * 0.95) return w;      // (the first one, from straight in front, round, that sees you properly: in front wins whenever it can)
    if (!best || d > best.d) best = { d, w }; }
  return best.w;
}
function emoteCamSpot(look, want) {
  const dir = want.clone().sub(look), d = dir.length(); if (d < 1e-3) return want; dir.normalize(); _ecRay.set(look, dir); let best = d, wall = Infinity;
  for (const c of room.colliders || []) { _ecBox.min.copy(c.min); _ecBox.max.copy(c.max); if (_ecBox.containsPoint(look)) continue;      // walls and solid things right across the line
    if (_ecRay.intersectBox(_ecBox, _ecHit)) { const t = _ecHit.distanceTo(look); wall = Math.min(wall, t); if (t < best) best = t - 0.25; } }
  for (const b of room.blockers || []) { if (!((b.y1 ?? 1) > 0.3)) continue; _ecBox.min.set(b.x0, -1, b.z0); _ecBox.max.set(b.x1, b.y1 ?? 1, b.z1); if (_ecBox.containsPoint(look)) continue;      // (and every footprint up to its height: a car's windscreen, a window in a wall, a bar's top)
    if (_ecRay.intersectBox(_ecBox, _ecHit)) { const t = _ecHit.distanceTo(look); wall = Math.min(wall, t); if (t < best) best = t - 0.25; } }
  // furniture right where the lens would be (it fills the bottom of the picture): step in until there's half a metre clear
  const near = (x, z) => (room.blockers || []).some(b => (b.y1 ?? 2) > 0.3 && x > b.x0 - 0.45 && x < b.x1 + 0.45 && z > b.z0 - 0.45 && z < b.z1 + 0.45)
    || (room.dormant ? room.dormant.entries : []).some(e => !e.woken && e.type === 'chair' && Math.hypot(e.pos.x - x, e.pos.z - z) < 0.75)      // (the pub's stools and chairs: pick-up-able, so not in the footprints)
    || items.items.some(it => !it.dead && it.type === 'chair' && Math.hypot(it.pos.x - x, it.pos.z - z) < 0.75);
  let t = best; while (t > 0.9 && near(look.x + dir.x * t, look.z + dir.z * t)) t -= 0.1;
  t = Math.max(Math.min(0.9, Math.max(0.3, best)), t);      // (no nearer than 0.9m, unless a wall's nearer than that: never into it)
  t = Math.min(t, Math.max(0.05, wall - 0.08)); ecClear = Math.min(t, d); if (t < d) want.copy(look).addScaledVector(dir, t);      // (and never past a wall, however close: stood right up against one, the 0.3m floor put the camera through it)
  return want;
}
// (one bad frame must never stop the game: log it, still draw, carry on with the next)
let frameErrs = 0;
// (THE FIRST FRAME waits, behind the loading screen, till everything it draws has been sent to the chip and its programs are built,
// in turns: in one go it stopped the page for 5 s. Never held longer than 12 s, whatever happens)
let firstHeld = !renderer.xr.isPresenting; G.firstHeld = firstHeld;
// (a phone: the level's pictures a quarter of the size before any of that (memory.js squeezeLevel), or they'd all go up plain. It has a limit of its own)
let squeezed = !quality.PHONE || !firstHeld || W.squeezed; const small = async () => { const turn = GAME.n, on = () => GAME.busy && GAME.n === turn; try { await squeezeLevel(renderer, levelMeshes, on); } catch (e) { console.warn('squeeze', e); } squeezed = W.squeezed = true; };
const firstReady = async () => { const mark = (k) => performance.mark('first: ' + k); mark('start'); if (KIT) { await breath(); releaseTextures(renderer, scene); mark('done'); return; }      // (the race: it's all been drawn once already)
  await Promise.all([breath(), holdsFile()]); if (gone) return; await warmUpload(); mark('sent'); releaseTextures(renderer, scene); if (gone || window.__glLost) return; newMenuShot(); menuCam.rotation.set(-0.12, menuShot.yaw, 0, 'YXZ'); menuCam.aspect = camera.aspect; menuCam.fov = camera.fov; menuCam.updateProjectionMatrix(); { const into = trolleyOn ? (await getJs('roomlight.js')).offPage() : null; try { await warmFirst(renderer, scene, menuCam, into); } finally { if (into) into.dispose(); } } mark('done'); };
if (firstHeld) (squeezed ? Promise.resolve() : small()).then(() => Promise.race([firstReady().catch(e => console.warn('first frame', e)), new Promise(r => setTimeout(r, 30000))]))      // (the warm-up has limits of its own, shaderwarm.js: this is only for one that never ends. At 12 s a slow device ran out in the garden, and had all that was left to do in one 10 s stop)
  .then(() => { firstHeld = G.firstHeld = false; if (gone) return; fitCamera(); FRAMES.on = true; clock.getDelta(); straightIn(); });
// RACE A MATE goes straight to its own first page, which has its own GO: no card with a second PLAY in between (the owner, 2 Jan: "I need this to be instant"). Only if they've tapped since the page was loaded, or a phone gives no sound
async function straightIn() { if (!trolleyOn || !KIT || renderer.xr.isPresenting || document.body.classList.contains('vr-capable') || !tapped) return; await frontIn; if (gone) return; const pf = document.getElementById('play-flat'); if (!pf || player.flatMode) return; hideLoading(); pf.click(); }
const mainLoop = () => { if (window.__glLost || firstHeld && !renderer.xr.isPresenting) return; try { FRAMES.next(); frame(); } catch (e) { window.__crash && window.__crash('frame', e); if (frameErrs++ < 5) console.error('frame', e); try { renderer.render(scene, camera); } catch (e2) {} } }; renderer.setAnimationLoop(mainLoop);

// Debug handle for testing in a desktop browser console.
// ---------------- multiplayer: the room was set up on the menu (SOLO / MULTIPLAYER), this carries it on ----------------
const net = (window.ronnieMP && window.ronnieMP.net) || new Net();
if (sdMode(SEL.mode) && !vrOn()) sndAhead(net.char || 'ronnie', SEL.mode === 'gungame');      // (Search & Destroy: your own arms and the bomb, made now and not as PLAY's tapped)
const NET_ON0 = { ...net.on };      // (the menus' own handlers for the room: put back when this game ends, exitGame)
function meterFace() { try { return net.connected && net.char ? net.char : 'ronnie'; } catch (e) { return 'ronnie'; } }      // (whose face the eat meter shows)
const faceLanded = () => { G.wristDirty = true; }; onFaceLoad(faceLanded);
setYou(meterFace, (id) => id === 'tommy' ? 'Tommy' : (SQUAD_MP[id] && SQUAD_MP[id].name) || (SQUAD[id] && SQUAD[id].name));      // (who the lines about you name: youname.js. Tommy isn't in SQUAD: his name was missing, and Ben's film called him Ron)
attackFx.victim = () => { const id = meterFace(); return { id, name: youName(id) }; };
setTimeout(() => after('the pages', 'the people').then(() => { try { if (!(window.InkFolk && window.InkFolk.resting)) preloadInkTurkey(meterFace()); } catch (e) {} }), 4000);      // (your ink body for Ben's film, ready long before he turns up)      // (Ben's ink film is about you)      // (a face picture landed: redraw the meter so it's never left on the placeholder)
net.char = net.char || (window.ronnieMP && window.ronnieMP.char().id) || 'ronnie';
{ const $ = (id) => document.getElementById(id);
  const chip = () => { const n = net.players.size + 1, re = net.status === 'reconnecting';
    const ph = innerWidth < 760 || innerHeight < 500, el = $('mp-chip');
    el.textContent = re ? `\uE060 RECONNECTING…` : ph ? `\uE009 ${n}` : `\uE009 ROOM ${net.code} · ${n} PLAYER${n > 1 ? 'S' : ''}${net.host ? ' · HOST' : ''}`;
    if (!re && ph) { const cc = document.createElement('span'); cc.className = 'cc'; cc.textContent = ` · ${net.code}${net.host ? ' \uE066' : ''}`; el.appendChild(cc); }      // (.cc: hidden when the chip's just its head count, #mp-chip.mini)
    $('mp-chip').classList.toggle('on', net.connected || re); $('mp-chip').classList.toggle('re', re);
    if (window.RSUI && window.RSUI.status) window.RSUI.status('net', re ? 'RECONNECTING…' : null, { cls: 'connection', sub: 'Hang on: the room carries on without you for a moment' }); };      // (a connection warning: not only the chip's words)
  // the host tells anyone who joins late which place and game to load
  // (and the room's options, and whether it's locked or full: only the lobby did that, so anyone could walk into a locked
  // room's game, and a late arrival played by the normal rules, not the room's)
  const roomDoor = (m) => { const R = window.ronnieMP || {}; if (!net.host || !R.role || !window.__roomOpts) return true;
    const shut = R.locked && !m.mate; if (shut || net.players.size + 1 > Math.min(net.max || 20, roomNum('max'))) { net.send({ t: 'kick', to: m.id, why: shut ? 'locked' : 'full' }); return false; }
    net.send({ t: 'ropts', to: m.id, o: { ...window.__roomOpts }, lock: R.locked ? 1 : 0 }); return true; };
  // (sentDefs cleared: someone new needs the looks of everyone already about, e.g. Run the Pub's crowd, sent again)
  // (the game being played, for someone joining or coming back: while it's still loading the director's on its own
  // 'classic', no game a guest can load (a guest whose page started again behind its loading screen comes back then))
  const hostMode = () => { const d = director.fullMode || director.mode; return (warm && warm.mode) || (d && d !== 'classic' ? d : SEL.mode); };
  net.on.join = (m) => { chip(); mp.sentDefs.clear(); if (m.quiet) { net.send({ t: 'hi', to: m.id, name: net.name, char: net.char, ...(window.RSFriends ? window.RSFriends.hiInfo() : {}) }); return; } if (!roomDoor(m)) return; if (net.host && !G.over) net.send({ t: 'setup', to: m.id, warm: warm ? 1 : 0, place: room.placeId, mode: hostMode(), sky: weather.skyName }); window.__rc && window.__rc.joined(m.id); words.show((m.name || 'A mate') + ' JOINED!', player.head.clone().addScaledVector(player.fwd, 1.2), '#f0b440', 0.12, 1.6); };
  // someone waiting in the room asking what's on (they missed the start, or came back to the lobby): the host tells them
  // (not once the game's over: they'd load into a finished game on their own. They keep asking, and come in to the next one. Behind a loading screen (b: js/menu.js rejoin) they're told there's none on)
  net.on.whatgame = (m, p) => { if (net.host && p && p.id && !G.over) net.send({ t: 'setup', to: p.id, place: room.placeId, mode: hostMode(), warm: warm ? 1 : 0, sky: weather.skyName }); else if (net.host && p && p.id && m.b) net.send({ t: 'pick', to: p.id, place: room.placeId, mode: hostMode() }); };
  net.on.leave = () => { chip(); window.__rc && window.__rc.left(); };
  // (back in after a dropped line: the game that's on asks the host how things stand there and then, not at the next frame drawn. After
  // whatever else the room's welcome says: hosting may have moved on)
  net.on.status = (s) => { chip(); if (s === 'connected') queueMicrotask(() => { for (const d of [director.prophunt, director.imposter, director.snd]) if (d && d.askBack) d.askBack(); }); };
  // (out of the room for good: the game carries on, on your own, and says so instead of the room chip just going)
  net.on.gone = (why) => { chip(); try { sessionStorage.removeItem('rs_inroom'); } catch (e) {} showBanner('\uE060 ' + (why === 'replaced' ? 'OPEN ON ANOTHER TAB' : 'LOST THE ROOM'), why === 'replaced' ? 'THIS ROOM IS OPEN SOMEWHERE ELSE' : 'PLAYING ON YOUR OWN NOW'); };
  window.__rc = createReadyCheck({ net, start: (id) => startForAll(id), modeName: (id) => (PAUSE_MODES[id] ? PAUSE_MODES[id][1] : String(id).toUpperCase()), inVR: () => renderer.xr.isPresenting, portrait: (ch) => './assets/portraits/' + (window.FACE_D || '') + String(ch || 'ronnie').replace(/[^a-z0-9_]/gi, '') + '.webp' + (window.FACE_V || '') });
  // a new host (the old one left, or handed it over): everyone's told who; if it's you, your game takes over running
  // everything (the squad, the food, the game) from exactly where it was
  net.on.host = (m, was) => { chip();
    if (m.id === net.id && (m.why === 'given' || (m.why === 'left' && G.over)) && m.from) { G.gotHostFrom = m.from; G.gotHostAt = performance.now(); }      // (handed it while they're away, or they went back to the lobby first at the end: theirs again when they're back)
    if (m.id === net.id) G.handedOffAt = 0;
    if (m.id === net.id && !was) { mp.becomeHost(); window.__rc && window.__rc.becameHost(); director.imposter && director.imposter.becomeHost && director.imposter.becomeHost(); director.prophunt && director.prophunt.becomeHost(); director.snd && director.snd.becomeHost(); showBanner('\uE066 YOU\'RE THE HOST NOW', m.why === 'given' ? 'HANDED BACK TO YOU' : 'THE HOST LEFT: YOU\'RE RUNNING THE GAME'); }
    else if (m.id !== net.id) showBanner('\uE066 ' + String(m.name || 'SOMEONE').toUpperCase() + ' IS THE HOST', m.why === 'given' ? 'HOSTING WAS HANDED OVER' : 'THE HOST LEFT');
    if (was && m.id !== net.id) mp.becomeGuest && mp.becomeGuest();
    // (we were the host, and the room took us out for a moment (this page held up: building the level, the phone locked)
    // and gave hosting to someone: ask for it back, as a page back from a reload does (menu.js rejoin). Whoever has it
    // hands it straight back if they're waiting in the lobby (menu.js hostBack); one already running the game keeps it.
    // Left alone, a mate whose page had started again sat in the lobby as the host, and never got into the game)
    if (was && m.id !== net.id && m.why === 'back') { let n = 0; const ask = () => { if (net.host || G.over || ++n > 20) return; net.send({ t: 'hostBack' }); setTimeout(ask, 3000); }; ask(); } };
  // your progress (how big you've got, what you've eaten), kept by the room: drop out and come back, and it's yours again
  // the host's phone locked or went to another app: a phone stops the page, so everyone's game would stop with it.
  // Hand hosting on to the next player before it does (the room tells everyone; it can be handed back later)
  // (only to a real player: the developer's fake players run on this very page, so they'd be hosting a game nobody's
  // running: the food went and nothing could be eaten. And back it comes when you return, see hostBack)
  const handOff = () => { if (!net.connected || !net.host || !net.players.size || G.over) return; const next = [...net.players.values()].find(p => !/^BOT /.test(p.name || '')); if (next) { net.send({ t: 'giveHost', to: next.id }); G.handedOffAt = performance.now(); } };
  // back after a moment away (another app, the lock button): ask for hosting back. Whoever it went to gives it back if
  // they only had it because you'd gone (within 2 minutes)
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; const ask = () => { if (net.connected && !net.host && G.handedOffAt && performance.now() - G.handedOffAt < 120000) net.send({ t: 'hostBack' }); };
    ask(); setTimeout(ask, 2500); });
  net.on.hostBack = (m, p) => { if (net.host && p && p.id && G.gotHostFrom === p.id && performance.now() - (G.gotHostAt || 0) < 120000) { G.gotHostFrom = null; net.send({ t: 'giveHost', to: p.id }); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden && !renderer.xr.isPresenting) handOff(); });
  window.addEventListener('pagehide', handOff);
  setInterval(() => { if (net.connected) try { localStorage.setItem('rs_mp_last', JSON.stringify({ code: net.code, t: Date.now() })); } catch (e) {} }, 5000);      // (the home screen's REJOIN button)
  setInterval(() => { if (net.connected && director.running) net.send({ t: 'save', d: { bulk: Math.round(G.bulk * 10) / 10, stage: G.stage, eaten: G.eaten, swats: G.swats }, c: net.char }); }, 2000);
  let restored = false; const restore = () => { const sv = net.saved; if (restored || !net.back || !sv || !director.running) return; restored = true;
    if (sv.bulk > G.bulk) addBulk(sv.bulk - G.bulk); G.eaten = Math.max(G.eaten, sv.eaten || 0); G.swats = Math.max(G.swats, sv.swats || 0); G.wristDirty = true;
    words.show('WELCOME BACK!', player.head.clone().addScaledVector(player.fwd, 1.2), '#a8d08d', 0.14, 2); };
  setInterval(restore, 1500);
  // tap the room chip: who's in the room, and who each of them is playing as
  { const pop = document.createElement('div'); pop.id = 'roster-pop'; document.body.appendChild(pop);
    const st = document.createElement('style'); st.textContent = `#mp-chip { cursor: pointer; pointer-events: auto; } #mp-chip.mini .cc { display: none; } #mp-chip::after { content: ''; display: inline-block; width: 0.8em; height: 0.8em; margin-left: 0.3em; vertical-align: -0.05em; background: var(--rsi-down) center / contain no-repeat; }
#roster-pop { display: none; position: fixed; z-index: 46; top: calc(max(10px, env(safe-area-inset-top)) + 34px); left: 50%; transform: translateX(-50%); width: min(300px, 86vw); background: rgba(12,16,52,0.96); border: 3px solid #f0b440; border-radius: 16px; padding: 10px; color: #fff; font: 700 13px Arial, sans-serif; max-height: calc(100vh - max(10px, env(safe-area-inset-top)) - 60px); overflow-y: auto; overscroll-behavior: contain; }
#roster-pop.on { display: block; } #roster-pop h4 { margin: 0 0 6px; font: 900 14px "Arial Black", Arial; color: #f0b440; text-align: center; }
#roster-pop .p { display: flex; align-items: center; gap: 8px; padding: 5px 6px; border-radius: 10px; background: rgba(255,255,255,0.08); margin: 4px 0; }
#roster-pop img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 2px solid #f0b440; flex: none; } #roster-pop b { display: block; } #roster-pop small { color: #c9d3ff; }`; document.head.appendChild(st);
    const charName = (c) => (c === 'tommy' ? 'Tommy' : (SQUAD[c] && SQUAD[c].name) || 'Ronnie'), esc = (t) => String(t || '').replace(/</g, '&lt;');
    const row = (name, c, tags, id) => `<div class="p"><img src="./assets/portraits/${window.FACE_D || ''}${c || 'ronnie'}.webp${window.FACE_V || ''}" onerror="this.style.visibility='hidden'" style="border-color:${pcolOf(net, id) || '#f0b440'}"><div><b style="color:${pcolOf(net, id) || '#fff'}">${pcolDot(net, id)}${window.RSSig ? window.RSSig.html(net, id) : ''}${esc(name)}${tags}</b><small>playing as ${esc(charName(c))}</small></div></div>`;
    const draw = () => { const orig = net.orig && net.orig !== net.id && net.players.get(net.orig);
      pop.innerHTML = `<h4>\uE009 ROOM ${esc(net.code)} · ${net.players.size + 1}/${net.max || 20}</h4>` + row(net.name || 'You', net.char, ' (you)' + (net.host ? ' · \uE066 HOST' : ''), 'me') + [...net.players.values()].map(p => row(p.name || 'Player', p.char, p.host ? ' · \uE066 HOST' : '', p.id)).join('')
        + (net.host && orig ? `<button id="give-host" style="margin-top:8px;width:100%;padding:10px;border:0;border-radius:12px;background:#f0b440;color:#111;font:900 13px 'Arial Black',Arial;cursor:pointer">\uE066 GIVE HOST BACK TO ${esc(orig.name || 'THEM').toUpperCase()}</button>` : '');
      const gb = pop.querySelector('#give-host'); if (gb) gb.onclick = (e) => { e.stopPropagation(); net.send({ t: 'giveHost', to: net.orig }); pop.classList.remove('on'); }; };
    $('mp-chip').addEventListener('click', (e) => { e.stopPropagation(); draw(); pop.classList.toggle('on'); });
    document.addEventListener('pointerdown', (e) => { if (pop.classList.contains('on') && !pop.contains(e.target) && e.target.id !== 'mp-chip') pop.classList.remove('on'); }, true); }
  net.on.setup = () => {};
  // everyone on the same version: whoever's behind updates (straight back into the same room)
  const vNum = (v) => String(v || '0').split('.').map(Number).reduce((a, n) => a * 1000 + (n || 0), 0);
  // (a mate on a newer version: never a reload in the middle of a game. It's noted, and the update's put on behind the
  // next loading screen, straight back into this room: menu.js updateNow)
  net.on.ver = (m) => { if (vNum(m.v) > vNum(window.GAME_BUILD) && !window.__updateReady) { window.__updateReady = String(m.v); showBanner('YOUR MATE HAS A NEWER VERSION', 'IT UPDATES AFTER THIS GAME'); } };
  const sayVer = () => net.send({ t: 'ver', v: window.GAME_BUILD }); if (net.connected) sayVer(); const j0 = net.on.join; net.on.join = (m) => { j0 && j0(m); sayVer(); };
// ---------------- VOICE CHAT (multiplayer, off until you turn it on): the button under CHAT, who's talking down the
// left side and on their name tags; the squad go quiet while anyone's on it (voicechat.js)
const voice = new VoiceChat(net); window.__voice = voice;
{ const vOn = (m, p) => voice.onMsg(m, p); net.on.vc = vOn; net.on.rtc = vOn;
  const l0 = net.on.leave; net.on.leave = (m) => { l0 && l0(m); if (m && m.id != null) voice.left(m.id); };
  const j1 = net.on.join; net.on.join = (m) => { j1 && j1(m); if (voice.on && m && m.id != null) net.send({ t: 'vc', to: m.id, on: 1, m: voice.muted ? 1 : 0 }); };
  const st = document.createElement('style'); st.textContent = `
#vc-bar { position: fixed; top: calc(max(10px, env(safe-area-inset-top)) + 78px); right: max(10px, env(safe-area-inset-right)); z-index: 20; display: none; gap: 6px; }
body.flat.mpon #vc-bar { display: flex; } body:not(.mpon) #pause-voice { display: none; } body.gameover #vc-list { display: none !important; }      /* (PAUSE, CHAT and VOICE stay in the corner at the end too: the owner wants them always there) */
#vc-bar button { font: 900 12px Arial, sans-serif; padding: 8px 12px; border-radius: 12px; border: 2px solid rgba(240,180,64,0.85); background: radial-gradient(circle at 50% 30%, #2c43a4, #0b1236 75%); color: #fff3d6; cursor: pointer; }
#vc-bar #vc-btn.on { border-color: #a8d08d; } #vc-bar #vc-btn.talk { box-shadow: 0 0 0 3px #a8d08d, 0 0 14px #a8d08d; }
#vc-bar #vc-mute { display: none; } #vc-bar.on #vc-mute { display: block; } #vc-bar #vc-mute.on { border-color: #ff6b5e; }
#vc-list { position: fixed; left: max(10px, env(safe-area-inset-left)); top: 42%; z-index: 19; display: none; flex-direction: column; gap: 5px; pointer-events: none; }
body.mpon #vc-list.any { display: flex; }
#vc-list div { display: flex; align-items: center; gap: 6px; font: 800 12px Arial, sans-serif; color: #fff; background: rgba(0,0,0,0.55); padding: 4px 9px 4px 4px; border-radius: 999px; border: 2px solid transparent; transition: border-color .12s, transform .12s, background .12s; }
#vc-list div img { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; background: #222; }
/* (more than ten in the voice chat, twenty in a room, 2.31.293: faces only, two a row, so the list stays down the left edge, clear of the middle and the stick) */
body.mpon #vc-list.any.many { display: grid; grid-template-columns: repeat(2, auto); gap: 4px; justify-content: start; top: 25%; } #vc-list.many div { padding: 2px 5px 2px 2px; gap: 3px; font-size: 10px; } #vc-list.many div span { display: none; } #vc-list.many div img { width: 20px; height: 20px; } @media (max-height: 500px) { body.mpon #vc-list.any.many { grid-template-columns: repeat(4, auto); } }
#vc-list div.talk { border-color: #a8d08d; background: rgba(20,90,30,0.8); transform: scale(1.08); } #vc-list div.mute { opacity: 0.6; }
#vc-err { position: fixed; left: 50%; top: 30%; transform: translateX(-50%); z-index: 46; display: none; max-width: min(360px, 90vw); font: 800 14px Arial, sans-serif; color: #fff; background: rgba(120,20,20,0.95); padding: 12px 14px; border-radius: 14px; text-align: center; }`;
  document.head.appendChild(st);
  const bar = document.createElement('div'); bar.id = 'vc-bar'; bar.innerHTML = '<button id="vc-btn" type="button">\uE0B1 VOICE: OFF</button><button id="vc-mute" type="button" aria-label="Mute my microphone">\uE0B0</button>'; document.body.appendChild(bar);
  const list = document.createElement('div'); list.id = 'vc-list'; document.body.appendChild(list);
  const err = document.createElement('div'); err.id = 'vc-err'; document.body.appendChild(err);
  const btn = bar.querySelector('#vc-btn'), mute = bar.querySelector('#vc-mute'); window.__vcDraw = () => draw();
  const draw = () => { const c = document.body.classList.contains('compact-ui'); btn.classList.toggle('on', voice.on); bar.classList.toggle('on', voice.on); btn.textContent = c ? (voice.starting ? '…' : voice.on ? '\uE0B0' : '\uE0B1') : voice.starting ? '\uE0B0 …' : voice.on ? '\uE0B0 VOICE: ON' : '\uE0B1 VOICE: OFF'; btn.setAttribute('aria-label', voice.on ? 'Voice chat on' : 'Voice chat off');
    mute.classList.toggle('on', voice.muted); mute.textContent = voice.muted ? (c ? '\uE0B1' : '\uE0B1 MUTED') : '\uE0B0';
    const rows = []; if (voice.on) rows.push({ id: 'me', name: (net.name || 'You') + ' (you)', char: net.char, m: voice.muted });
    for (const [id, o] of voice.remoteOn) { const p = net.players.get(id); rows.push({ id, name: p ? p.name || 'Player' : 'Player', char: p && p.char, m: o.muted }); }
    list.innerHTML = rows.map(r => `<div data-v="${String(r.id).replace(/"/g, '')}" class="${r.m ? 'mute' : ''}"><img src="./assets/portraits/${window.FACE_D || ''}${r.char === 'ronnie' || !r.char ? 'ronnie' : r.char}.webp${window.FACE_V || ''}" alt="">${r.m ? '\uE06D ' : '\uE06C '}${pcolDot(net, r.id)}${window.RSSig ? window.RSSig.html(net, r.id) : ''}<span></span></div>`).join('');
    [...list.children].forEach((d, i) => { d.querySelector('span').textContent = rows[i].name; d.querySelector('img').onerror = function () { this.style.visibility = 'hidden'; }; });
    list.classList.toggle('any', rows.length > 0); list.classList.toggle('many', rows.length > 10);
    // (a notification (js/uistate.js): it used to sit over the middle of the screen, and under the pause menu (where VOICE is
    // switched on from) it was hidden, so the reason the mic didn't start never showed)
    if (voice.err && window.RSUI && window.RSUI.notify) { window.RSUI.notify('\uE06C ' + voice.err, { cls: 'system', key: 'vc' }); voice.err = ''; }
    else if (voice.err) { err.textContent = '\uE06C ' + voice.err; err.style.display = 'block'; clearTimeout(err._t); err._t = setTimeout(() => { err.style.display = 'none'; voice.err = ''; }, 4500); } };
  const pv = document.getElementById('pause-voice');
  if (pv) pv.addEventListener('click', () => btn.click());      // (the pause menu has it too: that's the way in from VR)
  voice.onChange = () => { draw(); if (pv) { const on = voice.on && !voice.muted; pv.textContent = voice.on ? (voice.muted ? 'Voice chat muted' : 'Voice chat on') : 'Voice chat off'; pv.dataset.ic = on ? 'micon' : 'micoff'; pv.setAttribute('aria-pressed', on ? 'true' : 'false'); } };      // (our mic: green when it's on, red with a line through it when it's not, and the word: the owner, 2026-12-29)
  voice.onChange();
  btn.addEventListener('click', async () => { if (voice.on) { voice.stop(); sfx('mic_off', null, 0.6); } else { draw(); if (await voice.start()) sfx('mic_on', null, 0.6); } draw(); });
  mute.addEventListener('click', () => { voice.setMuted(!voice.muted); });
  // who's talking: their tag glows, their row down the side lights up, your button glows when it's you
  voice.onLevels = (lv) => { for (const p of net.players.values()) if (p.avatar && p.avatar.setSpeaking) p.avatar.setSpeaking(lv.get(p.id) || 0);
    btn.classList.toggle('talk', (lv.get('me') || 0) > 0);
    for (const d of list.children) { const v = lv.get(d.dataset.v === 'me' ? 'me' : d.dataset.v) || 0; d.classList.toggle('talk', v > 0); } };
}
  // the host started a new game (changed the mode, or restarted): everyone starts it, back at the start of the map
  net.on.restart = (m) => { if (net.host || !isMode(m.mode)) return;
    // (still on the PLAY screen, as a slow first load leaves a guest: the game is started once, by PLAY, straight into this
    // mode. Starting it here as well built it twice, then PLAY put the guest back in a warm-up the others had left)
    if (!gameBegun) { SEL.mode = m.mode; window.__pendingWarm = null; window.__setupWarm = false; return; }
    newGame(m.mode, warm ? 'GO!' : 'NEW GAME'); };
  net.on.warm = (m, p) => { if (net.host || !p || !p.host || !isMode(m.mode)) return; if (!gameBegun) { window.__pendingWarm = m.mode; return; } if (!warm && director.running) enterWarm(m.mode); else if (warm) warm.mode = m.mode; warmUI.draw(); };      // (still loading: remembered for when the game starts)
  setInterval(() => { if (warm && net.host && net.connected) net.send({ t: 'warm', mode: warm.mode }); }, 1500);      // (on a timer, not the game's frames: it keeps going while the host's page is in the background)
  if (net.connected) chip();
}
// the shared game (food and people): see mpsync.js
const mp = new MPSync({ net, scene, room, physics, player, items, cast, director, words, fx: attackFx, G, tommy });
bagOpen.mp = mp; mp.onBag = (m) => bagOpen.remote(m);      // (someone else's Lidl bag opening)
weather.attachNet(net);      // (in a room the host's weather and time are everyone's: weather.js)
// who's close enough to hear the squad talk (character.js only lets people chat near a player): you, and when you're
// running the game for a room, everyone in it too (their games show the lines you send them)
Character.hearers = () => { const a = [player.head]; if (net.connected && mp.host) for (const p of net.players.values()) if (p.avatar && !p.avatar.gone) a.push(p.avatar.pos); return a; };
director.startRemote = (id) => { if (!net.host && gameBegun && director.mode && (PAUSE_MODES[id] || /^imposter/.test(id))) newGame(id, 'NEW GAME'); };      // (not before PLAY: 'restart' / 'warm' say what PLAY starts, once; this only catches a game up after)
// power-ups turn up in the eating games (not Run the Pub, the Sweep or Imposter)
loadSfx('power'); powerups = new PowerUps({ scene, room, items, player, sfx, words, net, mp, eatWhole: (it) => hooverEat(it),
  enabled: () => director.running && !G.over && !['runpub', 'sweep', 'imposter', 'prophunt', 'snd'].includes(director.mode) && !/^imposter/.test(director.mode) && roomNum('powerups') > 0,      // (every Imposter: imposter2-4 too)
  held: () => paused,      // (the pause menu open: in a room the game runs on behind it, and a power-up's clock with it; on your own nothing runs)
  noSpawn: () => director.mode === 'date' });      // (DATE NIGHT: sat at the table all night, no power-ups turn up)
mp.selfBody = () => selfBody;      // (your emotes play on your own body too)
mp.onChat = (text, p) => { chatUI.add(p ? (p.name || 'PLAYER') : 'YOU', text, !p); };      // (typed chat is read, never spoken: the owner's call)
mp.onChatBlocked = (why) => words.show(why || 'NOT NOW', player.head.clone().addScaledVector(player.fwd, 0.8), '#ff5252', 0.07, 1.4);
// music from the speakers (the DJ booth, the hi-fi, the tannoy): only the host picks, everyone hears it
// (switched off for now, with the TVs: MEDIA_ON brings both back. The speakers and tellies stay as scenery.)
const music = new Music({ scene, room, net, player, words, hint: (t) => touch.hint(t), ui: {
  open() { window.__menuOpenAt = performance.now(); initAudio(); setPaused(true); pauseEl.classList.add('show-music'); setMuted(false); music.render(); },
  say(t) { const m = document.getElementById('mus-msg'); if (m) { m.textContent = t; clearTimeout(m._t); m._t = setTimeout(() => { m.textContent = ''; }, 2600); } },
} });
document.getElementById('mus-close').addEventListener('click', () => { initAudio(); setPaused(false); });
// the tellies: tap / poke one to put a video on it (only the host chooses in multiplayer)
if (!MEDIA_ON && music.button) music.button.visible = false;
const tvs = new TVs({ scene, room, net, player, hint: (t) => touch.hint(t), ui: {
  open() { window.__menuOpenAt = performance.now(); initAudio(); setPaused(true); pauseEl.classList.add('show-tv'); setMuted(false); tvs.render(); },
  say(t) { const m = document.getElementById('tv-msg'); if (m) { m.textContent = t; clearTimeout(m._t); m._t = setTimeout(() => { m.textContent = ''; }, 2800); } },
} });
document.getElementById('tv-close').addEventListener('click', () => { initAudio(); setPaused(false); });
mp.start();
if (window.ronnieMP && window.ronnieMP.role && !net.host) director.remote = true;      // (the room's word on who hosts, not how you came in: a guest who was handed hosting in the lobby runs the game)
// someone playing as a squad member: their own body, moved by where their head and hands are
// (never the old stand-in body: no character yet, no body yet. An id this game doesn't know, Ronnie: Aidan O went out as
// 'aidano' from 2.31.105 to 2.31.123, and everyone else saw a white capsule with Ronnie's head on it)
const CHAR_ALIAS = { aidano: 'aidan' };
net.makeAvatar = (p) => { if (!p.char) return null; p.char = CHAR_ALIAS[p.char] || p.char; if (p.char !== 'tommy' && !SQUAD_MP[p.char]) p.char = 'ronnie'; return new SquadPuppet(p); };   // (Ronnie too: his full-body model)
// which way a pose faces (its yaw), and a phone player's hand as it sits relative to them: [right-ish, up, forward-ish]
const _Y = new THREE.Vector3(0, 1, 0), _rest = new THREE.Vector3(), _tagTop = new THREE.Vector3(), _ride = new THREE.Vector3(), _ride2 = new THREE.Vector3(), _rideQ = new THREE.Quaternion(), STRODE = 0.35;
function yawOfQ(q) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(q[0], q[1], q[2], q[3])); return Math.atan2(f.x, f.z); }
function localHand(m) { const v = new THREE.Vector3(m.rh[0] - m.h[0], m.rh[1] - m.h[1], m.rh[2] - m.h[2]).applyAxisAngle(_Y, -yawOfQ(m.q)); return [v.x, v.y, v.z]; }
// the squad's faces for the name tags (loaded once each; every tag waiting on one is redrawn when it arrives)
const PORTRAITS = new Map();
function portrait(ch, onload) { if (!ch) return null; let e = PORTRAITS.get(ch);
  if (!e) { const img = new Image(); e = { img, wait: [] }; PORTRAITS.set(ch, e); img.onload = () => { const w = e.wait; e.wait = []; for (const f of w) try { f(); } catch (er) {} }; img.onerror = () => { e.wait = []; }; img.src = `./assets/portraits/${window.FACE_D || ''}${ch}.webp${window.FACE_V || ''}`; }
  if (!e.img.complete && onload && e.wait.length < 30) e.wait.push(onload); return e.img; }
// (a slerp from a to b just as they're signed: the way round the caller chose, not always the shorter one)
function slerpAsIs(out, a, b, t) {
  const c = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w)), th = Math.acos(c), s = Math.sin(th);
  const ka = s < 1e-4 ? 1 - t : Math.sin((1 - t) * th) / s, kb = s < 1e-4 ? t : Math.sin(t * th) / s;
  return out.set(a.x * ka + b.x * kb, a.y * ka + b.y * kb, a.z * ka + b.z * kb, a.w * ka + b.w * kb).normalize();
}
class SquadPuppet {
  constructor(p) { this.charId = p.char; this.c = p.char === 'tommy' ? (() => { const t = new Tommy(scene, room, physics); t.load(); return t; })() : new SquadMemberMP(scene, room, physics, p.char, [0, 0, 0], director); this.c.attacks = false; this.c.mpPuppet = true; this.c.active = false; if (this.c.prop) { scene.remove(this.c.prop); this.c.prop = null; }   /* (a player's or bot's body holds what they really hold: the character's own prop (Aidan's pint) was never placed in their hand, and stood in the middle of the pub floor) */ this.pos = new THREE.Vector3(); this.yaw = 0; this.rh = new THREE.Vector3(); this.lh = new THREE.Vector3(); this.first = true; this.c.name = p.name || this.c.name;
    // a name tag over their head (so you can tell a real player from the squad): their name, and who they're playing as
    this.p = p; this.tagC = document.createElement('canvas'); this.tagC.width = 400; this.tagC.height = 120; this.tagTex = new THREE.CanvasTexture(this.tagC); this.tagTex.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tagTex, depthTest: false, transparent: true })); this.tag.scale.set(0.56, 0.168, 1); this.tag.renderOrder = 12; this.tag.userData.remoteRonnie = !p.self; scene.add(this.tag); this.drawTag();
    this.down = 0; this.hT = {}; this.armW = { R: 0, L: 0 }; this.armT = { R: 0, L: 0 }; this.prevH = { R: new THREE.Vector3(), L: new THREE.Vector3() }; this.swingT = 0;
    this.c.rag.constrain = null;      // (a real player: where they are is where they are. Pushing them out of the tables made them jump about as they walked past)
    if (p.self) {               // your own body (seen from inside it): no head in the way, no name tag, no bumping into it
      this.tag.visible = false; this.c.rag.hideHead = true; for (const pt of this.c.rag.list) { pt.body.collisionResponse = false; } }
    this.emote = new EmotePlayer(this.c, scene, (txt, at, snd, sid) => { if (snd) sfx(snd, this.c.headPos(new THREE.Vector3()), 0.8, sid); if (!txt || !at) return;
      // a voiced character (Tommy, Ronnie) reads out his emote's words: they pop up as his clip starts (voices.js waits for anyone already talking; one key per word, so a later word never replaces an earlier one)
      const p = at.clone().add({ x: 0, y: this.p.self ? 0.15 : 0.38, z: 0 }), show = () => words.show(txt, p, '#f0b440', 0.22, 0.8);
      if (!voiceLine(this.p.char, txt, this.p.self ? null : this.c.headPos(new THREE.Vector3()), { key: 'em_' + (this.p.id || this.p.name) + '_' + txt, pri: 3, onStart: show })) show(); },
      () => { const key = 'song_' + (this.p.id || this.p.name); playSong(this.p.self ? null : this.c.headPos(new THREE.Vector3()), key); return () => fadeSong(key); },
      (l) => { if (!this.c.say(l, 4)) this.emote.say(l); }); this.emote.char = p.char; }      // (Dylan's song: from where he stands, for everyone who sees the emote)      // (above the name tag, never on it)
  // where they were a moment ago, played back smoothly. Every pose says when it was SENT (their clock), so it's played
  // back with the timing it was made with, not the uneven timing it arrived with (the network bunches them up and
  // spreads them out: following arrival times made hands and heads speed up and stall). How far behind to play grows
  // on a jittery connection and shrinks on a steady one. Between poses it follows a smooth curve (not straight lines
  // with a corner at every update), and if the next pose is late it carries on the way it was going for a moment.
  smoothPose(pose) {
    const buf = this.p.buf; if (!buf || buf.length < 2) return pose;
    const J = this.jit || (this.jit = { off: null, dev: 25, gap: 67, D: 110, seen: null, at: 0 }), now = performance.now(), last = buf[buf.length - 1];
    const T = (e) => e.ts != null && J.off != null ? e.ts + J.off : e.t;          // a pose's time on our clock
    if (last !== J.seen) {
      if (last.ts != null) { const o = last.t - last.ts, off0 = J.off;          // (their clock -> ours: the quickest trip seen, creeping up slowly so a drifting clock can't strand it)
        J.off = J.off == null ? o : Math.min(o, J.off + (now - (J.at || now)) * 0.002);
        // (every pose moves on our clock with it, so the playback clock goes with them: where they're drawn doesn't change.
        // A pose that came quicker than any before moved them all 10-30ms earlier at once, and the body hopped 2cm ahead)
        if (off0 != null && J.pt != null) J.pt += J.off - off0;
        const late = o - J.off, L = J.lt || (J.lt = []); L.push(late); if (L.length > 60) L.shift();
        // (how late a pose usually is: most of the last 3 seconds' worth, not the worst. A phone network's odd hiccup (a 4G
        // handover) is ridden out by the catching up below, not by drawing everyone a third of a second behind from then on)
        if (L.length >= 8) { const so = L.slice().sort((x, y) => x - y); J.dev = so[Math.floor(so.length * 0.85)]; }
        const prev = J.seen; if (prev && prev.ts != null && last.ts > prev.ts) J.gap += (Math.min(120, last.ts - prev.ts) - J.gap) * 0.1; }
      J.seen = last; J.at = now; }
    J.D += (Math.min(300, Math.max(55, J.gap * 1.05 + J.dev + 10)) - J.D) * 0.02;      // (eased, so the playback never jumps)
    // the playback clock: normally just "now, a moment ago". If the poses stop coming (a stall: a lost packet holds up
    // everything behind it), it slows down smoothly as it runs out instead of freezing, then catches up a little faster
    // than real time when they arrive, instead of jumping
    const want = now - J.D, Tl = T(last);
    if (J.pt == null || Math.abs(want - J.pt) > 3000) { J.pt = want; J.rv = 1; J.xo = J.xb = null; }
    // (behind after a hiccup: catches up faster the further behind it is, a quick glide rather than a long drag or a jump)
    else { const rate = 1 + Math.max(-0.5, Math.min(0.6, (want - J.pt) / 300)), ahead = Tl - J.pt, go = ahead < 0 ? this.steady(buf, J, last) : 0, lim = 40 + 110 * go, cap = ahead < -lim ? Math.max(0, 1 + (ahead + lim) / 80) : 9;      // (out of poses: carries on the way they were going for a moment, then eases to a stop. It used to start slowing 50ms before running out, every time a pose was a little late: a stutter)
      // (its speed changes by at most 4x real time a second, and never past the poses it has: after a stall, every late pose
      // arriving at once, it went from stood still to 1.6x real time in one frame, the body from 0 to 3.8m/s, and running,
      // the gait leant into it and flung the arms out: the hands at 12m/s)
      const dtp = Math.max(0, now - (J.pn || now)), rv = J.rv ?? 1; J.rv = Math.min(cap, Math.max(rv - dtp * 0.004, Math.min(rv + dtp * 0.004, rate)));
      J.pt += dtp * J.rv; }
    J.pn = now;
    // (an offset being let out: the difference between a guess and where they really were, fading over ~0.1s)
    const xFade = (res) => { const xo = xFade.at(); if (!xo) return res; const add = (a) => a.map((v, n) => v + xo[n]); return { ...res, h: add(res.h), rh: add(res.rh), l: add(res.l) }; };
    xFade.at = () => { if (!J.xo) return null; const kx = Math.exp(-Math.max(0, now - (J.xn ?? now)) / 120); J.xn = now; J.xo = J.xo.map(v => v * kx); if (Math.hypot(...J.xo) < 1e-4) J.xo = null; return J.xo; };
    // a long gap between two of their poses: nothing changed (a game only sends what's changed: they stood still), or their
    // game froze for a moment. Nothing happened in it, so they're held where they were until just before the next pose
    // and the clock skips across it. (Played out as time, someone who stood still a second and set off was drawn a second
    // late, then sped up to catch up)
    const IDLE = 250, n = buf.length;
    for (let j = n - 1; j > 0; j--) { const tA = T(buf[j - 1]), tB = T(buf[j]); if (tB <= J.pt) break;
      if (tB - tA > IDLE && J.pt > tA && J.pt < tB - J.gap) { J.pt = Math.max(J.pt, Math.min(want, tB - J.gap)); J.rv = Math.max(J.rv ?? 1, 1); break; } }      // (stood still: they set off from standing, at full speed straight away (the clock had run out of poses and stopped while they stood))
    const rt = J.pt;
    let i = n - 2; while (i > 0 && T(buf[i]) > rt) i--;
    this.p.keepFrom = (buf[Math.max(0, i - 1)] || {}).ts;      // (the buffer keeps these: net.js pushPose)
    const a = buf[i], b = buf[i + 1], tb = T(b), held = tb - T(a) > IDLE, ta = held ? tb - J.gap : T(a), span = Math.max(1, tb - ta);
    let k = (rt - ta) / span;
    if (k < 0) return a.m;
    const A = a.m, B = b.m, e0 = buf[i - 1] || a, e3 = buf[i + 2] || b, P0 = e0.m, P3 = e3.m;
    // late (past the newest pose): carry on the way it was going for a moment (at most 120ms: the playback clock eases to a
    // stop just there too, so when poses come again they carry on from where this left them, no jump). Which way and how
    // fast is taken over at least 40ms of poses, and never faster than a person moves: from just the last two, sent a
    // few milliseconds apart after a hitch, a millimetre of wobble came out as metres a second and threw them across the room
    if (k > 1) { const most = 120 + 110 * this.steady(buf, J, last), ex = Math.min(rt - tb, most); let j = i; while (j > 0 && tb - T(buf[j]) < 40) j--;
      const o = buf[j], to = T(o), dtv = Math.max(40, tb - to);
      const on = (key, vmax) => B[key].map((v, n) => { const vel = Math.max(-vmax, Math.min(vmax, (v - o.m[key][n]) / dtv)); return v + vel * ex; });
      const q2 = new THREE.Quaternion(...B.q);
      J.xb = { b, o, dtv, most };      // (the guess it's carrying on with, to take over from smoothly when the poses come again)
      return xFade({ ...B, h: on('h', 0.006), rh: on('rh', 0.004), l: on('l', 0.004), q: [q2.x, q2.y, q2.z, q2.w], fcv: null, rl: B.flat ? localHand(B) : null }); }
    // between two poses: a smooth curve through them, its slopes scaled by the real time between each pair (they don't
    // arrive evenly: assuming they did bent the curve out past the poses when one gap was short and the next long)
    const s0 = Math.max(1, tb - T(e0)), s3 = Math.max(1, T(e3) - ta), f1 = held ? 0 : e0 === a ? 1 : span / s0, f2 = e3 === b ? 1 : span / s3;      // (held still: it sets off from a standstill)
    const cr = (p0, p1, p2, p3) => p1.map((v, j) => { const m1 = (p2[j] - p0[j]) * f1, m2 = (p3[j] - v) * f2, k2 = k * k, k3 = k2 * k;
        return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2[j] + (k3 - k2) * m2; });
    const q = new THREE.Quaternion(...A.q).slerp(new THREE.Quaternion(...B.q), Math.min(1, k));
    // (hand tracking's finger curls too: blended between the two poses, not stepping from one to the next 20 times a second)
    let fcv = null; if (typeof B.fc === 'string' && typeof A.fc === 'string' && A.fc.length === B.fc.length) { const kk = Math.min(1, k); fcv = [];
      for (let j = 0; j < B.fc.length; j++) { const x = B.fc.charCodeAt(j) - 48, y = A.fc.charCodeAt(j) - 48; fcv.push(x < 0 || x > 9 ? null : y < 0 || y > 9 ? x / 9 : (y + (x - y) * kk) / 9); } }
    // (a phone player's hand, in front of them: blended where it is to them (in front, to the right), not where it is in the
    // room. In the room, turning round took it straight across, through their head, and up came the arm to eat)
    let rl = null; if (B.flat && A.flat) { const la = localHand(A), lb = localHand(B), kk = Math.min(1, k); rl = la.map((v, j) => v + (lb[j] - v) * kk); }
    const res = { ...B, h: cr(P0.h, A.h, B.h, P3.h), rh: cr(P0.rh, A.rh, B.rh, P3.rh), l: cr(P0.l, A.l, B.l, P3.l), q: [q.x, q.y, q.z, q.w], fcv, rl };
    // (back on their poses after running out: the guess it carried on with (a straight line) was a little off their real way
    // (a curve): the difference is let out over a moment, not jumped in a frame (2cm, after every phone network hiccup)
    if (J.xb) { const X = J.xb, tX = T(X.b), ex = Math.max(0, Math.min(rt - tX, X.most)), xo = (J.xo && xFade.at()) || [0, 0, 0];
      const e = X.b.m.h.map((v, n) => v + Math.max(-0.006, Math.min(0.006, (v - X.o.m.h[n]) / X.dtv)) * ex + xo[n] - res.h[n]);      // (where the guess has them now, less where they really were)
      J.xb = null; J.xo = Math.hypot(...e) < 1 ? e : null; J.xn = now; }
    return xFade(res);
  }
  // going along steadily, the same way at the same speed for the last quarter of a second (1), or not (0): somebody who is goes on being drawn that way for 0.15s with
  // no word from them, not 0.04. A late update a second or two made a steady walk slow right down, and hurry to catch up, over and over
  steady(buf, J, last) {
    if (J.sv === last) return J.sk; J.sv = last; J.sk = 0; const t = (e) => e.ts ?? e.t, n = buf.length, tl = t(last); let i = n - 1, j; while (i > 0 && tl - t(buf[i]) < 90) i--; j = i; while (j > 0 && t(buf[i]) - t(buf[j]) < 90) j--;
    const a = buf[j], b = buf[i], d1 = tl - t(b), d2 = t(b) - t(a); if (d1 < 60 || d2 < 60 || d1 > 250 || d2 > 250) return 0;
    const vx = (last.m.h[0] - b.m.h[0]) / d1, vz = (last.m.h[2] - b.m.h[2]) / d1, ux = (b.m.h[0] - a.m.h[0]) / d2, uz = (b.m.h[2] - a.m.h[2]) / d2, v = Math.hypot(vx, vz), e = Math.hypot(vx - ux, vz - uz);
    return J.sk = v > 0.0004 && v < 0.007 ? 1 - THREE.MathUtils.smoothstep(e / v, 0.12, 0.35) : 0;
  }
  // Imposter: a body (flat out where they were killed), hidden (a ghost, or down a trapdoor), or an imposter's mate (red tag)
  impVis(v) { const r = this.c.rag; if (r.group) r.group.visible = v; if (this.c.fx) this.c.fx.visible = v; if (this.c.prop) this.c.prop.visible = v && !this.emote.active; this.tag.visible = v && !this.p.self && !this.noTag; if (!v) { if (this.c.bubble) this.c.bubble.visible = false; this.emote.active && this.emote.stop && this.emote.stop(); } }
  // Imposter: a body, laid out on its back like the chalk outline at a crime scene: one arm up by the head, the other
  // down by the side, the legs apart, the head lolled to one side. It drops into it (no flailing ragdoll)
  layOut(dt) {
    const r = this.c.rag; if (this.emote.active) this.emote.stop(); if (r.mode !== 'anim') r.setMode('anim');
    this.layK = Math.min(1, (this.layK || 0) + dt * 2.2); const k = this.layK * this.layK * (3 - 2 * this.layK), kH = r.height / 1.68;
    for (const n in r.pose) r.pose[n].identity();
    r.aim('uArmL', 0.75, 0.66, 0.05); r.aim('lArmL', 0.55, 0.83, 0.05);       // (his left arm flung up by his head)
    r.aim('uArmR', -0.82, -0.57, 0.05); r.aim('lArmR', -0.62, -0.78, 0.05);   // (the right one down and out)
    r.aim('uLegL', 0.36, -0.93, 0.02); r.aim('lLegL', 0.42, -0.9, 0.02); r.aim('uLegR', -0.22, -0.97, 0.02); r.aim('lLegR', -0.36, -0.93, 0.05);
    r.pose.head.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.6);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2 * k);
    for (const n in r.pose) r.pose[n].premultiply(q);
    r.bob = -0.8 * kH * k; r.animate(dt); r.sync();
  }
  // SEARCH AND DESTROY: defusing, flat on the front by the bomb, up on the elbows, typing on a laptop (snd.js sets
  // prone: { x, z, yaw }, where the hips go and which way they face). Gets down into it and back up when it's cleared
  proneOut(dt) {
    const r = this.c.rag, P = this.prone; if (P) this.proneAt = P; const A = this.proneAt; if (!A) { this.proneK = 0; return; }
    if (this.emote.active) this.emote.stop(); if (r.mode !== 'anim') r.setMode('anim');
    this.proneK = THREE.MathUtils.clamp((this.proneK || 0) + (P ? dt : -dt) * 2.5, 0, 1); const k = this.proneK * this.proneK * (3 - 2 * this.proneK), kH = r.height / 1.68, t = (this.c.t += dt);
    for (const n in r.pose) r.pose[n].identity();
    // (posed stood up facing +z, then the whole body tipped forward onto its front: here +z is the floor, +y is ahead)
    r.pose.chest.setFromAxisAngle(_X1, -0.45); r.pose.head.setFromAxisAngle(_X1, -0.95);      // (up on the elbows, looking at the screen)
    for (const [S, sx, ph] of [['L', 1, 0], ['R', -1, Math.PI]]) { const tap = Math.max(0, Math.sin(t * 17 + ph)) * 0.12;
      r.aim('uArm' + S, sx * 0.3, 0.3, 1); r.aim('lArm' + S, -sx * 0.35, 1, 0.04 + tap); }      // (elbows on the floor, hands on the keys)
    r.aim('uLegL', 0.1, -1, 0.1); r.aim('lLegL', 0.12, -1, 0.06); r.aim('uLegR', -0.1, -1, 0.1); r.aim('lLegR', -0.12, -1, 0.06);      // (legs out straight behind, toes down)
    const q = _proneQ.setFromAxisAngle(_X1, Math.PI / 2 * k); for (const n in r.pose) r.pose[n].premultiply(q);
    r.bob = -0.66 * kH * k; r.root.x = this.pos.x + (A.x - this.pos.x) * k; r.root.z = this.pos.z + (A.z - this.pos.z) * k; r.yaw = A.yaw;
    if (!P && k <= 0) { this.proneAt = null; this.yaw = A.yaw; }
    r.animate(dt); r.sync(); this.c.fx.position.set(r.root.x, 0, r.root.z); this.placeTag(dt);
  }
  update(dt, pose) {
    if (this.film && pose !== this.filmPose) return;      // (borrowed by Imposter's throw-out film: it moves this body till it's done, impeject.js)
    // (Imposter: someone out of sight, moved every third frame, a different third for each: imposter.js thinFar)
    if (this.thin && !this.film && !this.first && !(this.down > 0) && !this.impBody) { this.thinDt = (this.thinDt || 0) + dt; if ((this.thinN = (this.thinN ?? this.thin) + 1) % 3) return; dt = Math.min(0.1, this.thinDt); this.thinDt = 0; }
    else if (this.thinDt) { dt = Math.min(0.1, dt + this.thinDt); this.thinDt = 0; }
    if (!this.impBody) this.layK = 0;
    if (this.impRed !== this.tagRed) { this.tagRed = this.impRed; this.drawTag(); }
    if (this.impHidden && !this.film) { if (!this.impOff) { this.impOff = true; this.impVis(false); } return; }
    if (this.impOff) { this.impOff = false; this.impVis(true); }
    if (this.impBody && !this.film) { this.layOut(dt); this.tag.visible = false; return; }
    if (this.prone || this.proneK > 0) { this.proneOut(dt); return; }
    if (!this.film) pose = this.smoothPose(pose);
    // fatter every stage they go up (seen by everyone)
    { const want = Math.min(1, (pose.st || 0) / (STAGES.length - 1)); this.fatNow = (this.fatNow || 0) + (want - (this.fatNow || 0)) * Math.min(1, dt * 3); this.c.rag.fat = Math.min(1, this.fatNow * 1.3);
      // ...and drawn bigger: a little taller (their head is up there: heightOf) and much wider (widthOf, 3x at the top)
      const sNow = this.sNow = (this.sNow || 1) + ((pose.s || 1) - (this.sNow || 1)) * Math.min(1, dt * 3), f = this.fatNow;
      this.c.rag.bulk = (sNow > 1.001 || f > 0.001) ? { h: heightOf(sNow), w: widthOf(sNow, f) } : null; }
    // (a last touch of smoothing on the body: light on a steady connection (it's all lag there), more on a jittery one)
    const J0 = this.jit, kr = J0 ? 25 + 35 * THREE.MathUtils.clamp(1 - (J0.dev - 30) / 60, 0, 1) : 25;
    const c = this.c, r = c.rag, k = this.first || this.p.self ? 1 : Math.min(1, dt * kr);      // (your own body: exactly where you are. Smoothed like everyone else's it trailed behind you, and walking backwards you saw it out in front)
    // (no body moves faster than a person can: where the playback's own target jumps (its guess corrected as a late pose
    // comes in after a hiccup), the jump is taken up and let out over a moment, the whole body and its hands together.
    // A real jump (a respawn: 2m or more) still snaps straight there)
    const tH = _a.set(...pose.h), off = this.hOff || (this.hOff = new THREE.Vector3());
    if (this.lastH && !this.first && !this.p.self) { const d = _c.copy(tH).sub(this.lastH), L = d.length(), lim = 4 * Math.max(dt, 1 / 120) + 0.005; if (L >= 2) { off.set(0, 0, 0); if (this.upHold != null) { this.upHold = null; if (r.mode === 'blend') { r.setMode('anim'); this.first = true; } } } else if (L > lim) off.addScaledVector(d, -(1 - lim / L)); }
    (this.lastH || (this.lastH = new THREE.Vector3())).copy(tH);
    // (up off the floor where they landed: held there while they get up, then walking (not sliding) over to where they really are)
    if (this.upHold != null) { if ((this.upHold -= dt) > 0) off.set(this.upAt.x - tH.x, 0, this.upAt.z - tH.z);
      else { const L = Math.hypot(off.x, off.z); this.upV = Math.min(2, (this.upV || 0) + 6 * dt, L / 0.25); const st = this.upV * dt; if (L <= st + 1e-3) { off.set(0, 0, 0); this.upHold = null; } else off.multiplyScalar(1 - st / L); } }
    else off.multiplyScalar(Math.exp(-dt / 0.15));
    tH.add(off);
    const prev = this.pos.clone(); this.pos.lerp(tH, k); if (pose.flat) { this.rh.lerp(_b.set(...pose.rh).add(off), k); this.lh.lerp(_b.set(...pose.l).add(off), k); } else { this.rh.set(...pose.rh).add(off); this.lh.set(...pose.l).add(off); }
    // knocked flat: a limp ragdoll (like the NPCs), then up again where they landed
    if (this.down > 0) { if (this.down > 1e5) this.wasDead = true; this.down -= dt; r.sync(); const pl = r.parts.pelvis.body.position; c.fx.position.set(pl.x, 0, pl.z);
      if (this.down <= 0) { c.state = 'idle'; c.setIdlePose(c.t); r.pose.head.identity(); r.getUp(0.9); { const q = this.emNext; this.emNext = null; if (q && performance.now() - q.at < 6000) this.emote.start(q.id); }
        // (up where they landed, then walking over to where they really are: the body was carried across the floor to its
        // spot as it got up, a knocked bot to wherever it had got to meanwhile, 2.31.373. Shot dead last round: up at the new
        // round's spawn at once, not slid across the map. Further than a walk back: carried there getting up, as before. No hit
        // throws anyone that far since 2.31.428 (ragdoll.js intoRoom: the 10-36m flights were the wall planes): it's for a bot
        // that ran on 8m+ while its body lay)
        const dead = this.wasDead; this.wasDead = false;
        if (this.p.self) {} else if (!dead && Math.hypot(r.root.x - (tH.x - off.x), r.root.z - (tH.z - off.z)) < 8) { this.upHold = 0.9; this.upV = 0; this.upAt = { x: r.root.x, z: r.root.z }; this.pos.x = r.root.x; this.pos.z = r.root.z; }
        else if (dead) { r.setMode('anim'); this.first = true; this.upHold = null; } }
      this.placeTag(dt); return; }
    // (which way they face, from their head's turn alone: worked out from the look direction, it went wild whenever they
    // looked down at food or up at the ceiling, and their own emote camera ended up round the side or behind them)
    const q = _avQ.set(...pose.q), f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); (this.lookQ || (this.lookQ = new THREE.Quaternion())).copy(q); _avE.setFromQuaternion(q, 'YXZ'); let yaw = _avE.y + Math.PI;      // (f: where they look, for the head's nod below)
    if (this.emote && this.emote.active && this.p && this.p.self && this.emYaw != null) yaw = this.emYaw;      // (your own emote: you stay facing where you were when it started, so the camera in front of you stays in front of you)
    let dy = yaw - this.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    // (turning on a spring: speeds up and slows down smoothly. Eased straight in, a quick about-turn was fastest in its very
    // first frame, the hands swinging round at 8 m/s)
    if (this.first) { this.yaw = yaw; this.yawV = 0; } else { const K = 110, st = Math.min(dt, 0.05); this.yawV = (this.yawV || 0) + (K * dy - 2 * Math.sqrt(K) * (this.yawV || 0)) * st; this.yaw += this.yawV * st; }
    const speed = Math.hypot(this.pos.x - prev.x, this.pos.z - prev.z) / Math.max(dt, 1e-3);
    if (this.first) { r.placeAt(this.pos.x, this.pos.z, this.yaw); this.first = false; this.prevH.R.copy(this.rh); this.prevH.L.copy(this.lh); }
    if (pose.flat && pose.rl) this.rh.copy(this.pos).add(_b.set(pose.rl[0], pose.rl[1], pose.rl[2]).applyAxisAngle(_Y, this.yaw));      // (their hand, turned with their body as it's drawn)
    r.root.x = this.pos.x; r.root.z = this.pos.z; r.yaw = this.yaw;
    if (this.p.self) { r.root.x -= Math.sin(this.yaw) * 0.2; r.root.z -= Math.cos(this.yaw) * 0.2; }      // (just behind your eyes, so looking down you see your chest, belly and legs)
    // walking or standing: from a smoothed speed (a network update arriving a little early or late made it flicker
    // across the line every frame), with a gap between "starts walking" and "stops", and the two poses blended over a
    // moment, not swapped: the arms and legs snapped from one pose to the other, the arms most of all
    { const sp = this.spd = this.spd == null ? speed : this.spd + (speed - this.spd) * (1 - Math.exp(-dt * 6));
      if (this.walking ? sp < 0.15 : sp > 0.3) this.walking = !this.walking;
      const ww = this.walkW = (this.walkW || 0) + ((this.walking ? 1 : 0) - (this.walkW || 0)) * (1 - Math.exp(-dt * 7));
      // (stood, walking, running or sprinting at whatever speed they really go, blended by speed inside gait.js: their feet
      // planted on the floor and stepping, so a sprint is a sprint and nothing pops from one to the other)
      c.setIdlePose(c.t += dt); if (ww > 0.005) c.walkPose(dt, sp, ww); }
    // an emote off the wheel: the whole body does it (a VR player's arms stay their own real arms)
    // (a VR player's emote is the whole body too: their real arms would only fight it and flail about)
    // (holding a gun as it starts: the upper body eases off the aim and the arms off the grips as the emote comes in (tphold.js),
    // not thrown straight back to standing in its first frame)
    if (this.emote.active && this.tpHold) { if (this.tpHold.w > 0) holdAim(this, dt); holdLetGo(this, dt, false); }
    const em = this.emote.active ? this.emote.update(dt, false) : 0;
    if (em > 0) { if (this.tpHold) this.tpHold.emN = this.tpHold.n; r.animate(dt); r.sync(); this.emote.place(); c.fx.position.set(this.pos.x, 0, this.pos.z); this.placeTag(dt); return; }
    // a VR player's arms are their real arms: shoulder to elbow to hand, wherever they hold them.
    // A phone player's arm hangs naturally and only comes up to hit something (a swing or punch we were told
    // about) or to eat (hand up at the mouth), then drops back down
    const head = this.pos, chest = r.pos('chest', new THREE.Vector3());
    if (this.swingT > 0) this.swingT -= dt;
    if (!em) r.pose.head.setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.clamp(-Math.asin(f.y) + (pose.flat && r.clips ? r.clips.nod() : 0), -0.6, 0.6));
    // a gun in their hands (S&D: tphold.js): the upper body turned to the aim, before the flinch leans the lot
    { const H = this.tpHold; if (!em && H && H.emN >= H.n - 2 && H.gm && r.mode === 'anim') H.gm.visible = true; }      // (the first two pictures out of an emote: the mode shows the gun again only after this, so the arms hung for a picture between the emote and the gun)
    const hw = em ? 0 : holdAim(this, dt);
    // (the flinch before the arms: leant after them, a bot shot holding the S&D gun took its hands 15cm off it, 2.31.294)
    if (!em && c.flinchDir) c.applyFlinch(dt);      // (a hit: the flinch, leaning off the shot, on top of the pose (Search & Destroy: snd.js hitReact); it was only ever applied to the squad, so a player never showed it)
    backRules(r);      // (the back no further than one goes, before anything's reached for from it: js/jointrules.js)
    // ...then the gun placed from the chest as it's posed now, and both arms on its grips from this frame's shoulders: the
    // body, the arms, the hands and the gun one thing (it used to be placed from their head and look, and swung round ahead of
    // the body in a turn, rose to the face at a sprint and was carried behind the hips: 2.31.348)
    let held = null; if (hw > 0) { this.fkNow = r.computeFK(this.fkNow || r.defs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); held = holdPlace(this, this.fkNow, dt); if (held) holdHands(this, 1, dt); }      // (the hands on it whenever it's shown: only the chest eases into the hold)
    this.holdIK = !!held;
    // (a phone player carrying something: their arm's worked out from this picture's chest too, and goes with it as they walk, `carried`)
    const carries = !held && pose.flat && r.mode === 'anim' && performance.now() - (this.carry || -1e9) < 250; if (carries) this.fkNow = r.computeFK(this.fkNow || r.defs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.strode(carries, dt);
    for (let [side, h] of [['R', this.rh], ['L', this.lh]]) {
      if (held) { const tg = held[side], wv = side === 'R' ? held.wR : held.wL; if (tg && wv > 0.001) { this.ikDt = dt; const un = side === 'L' ? held.under : null;      // (the new hands' left: under the gun, tphold.js underOf)
          // (his own pass that keeps his arms out of his torso (js/tommyanim.js clearArms) turned the whole arm out at the shoulder
          // after this: the hand 10-19cm off the gun. Told the wrist's held (pinArm): it swings the elbow round instead, and the hand's turned again)
          // (and anyone whose shoulders come down with their arms (ragdoll.js girdle): nearer the body, the arm can be turned out)
          if (un) { this.reachArm(side, un.aim || un.wrist, wv, held.oL, un.l2); underHand(this, un, wv); if (wv > 0.6) { this._pinUn = un; this.pinArm(side, un.l2, this._pinFix || (this._pinFix = (sw) => underAfter(this, this._pinUn, sw))); } }
          else { this.reachArm(side, tg, wv, side === 'R' ? held.oR : held.oL); if (wv > 0.6) this.pinArm(side, this._reachL2, null); } continue; } }
      if (pose.flat && side === 'L') continue;                 // (phone players only have the one hand)
      // a VR hand: smoothed, with a little dead zone (a still hand is a still arm: tracking jitter and the uneven updates
      // made the arms flap about), and nothing taken from a hand that isn't really there (an untracked controller sends
      // wherever it last was, or nowhere: the arm went flying after it)
      if (!pose.flat) { const ok = h.distanceTo(head) < 1.15 * (pose.s || 1) && h.y > 0.15; const ft = this.hT[side] || (this.hT[side] = h.clone());
        if (!ok) { this.armT[side] = Math.min(this.armT[side], 0); this.armW[side] += (0 - this.armW[side]) * Math.min(1, dt * 5); continue; }
        // (a "one euro" filter: held still, it's heavily smoothed so tracking wobble never shows; moving, the smoothing
        // drops away with speed so a wave or a punch comes through at full size, straight away)
        const F = this.hF || (this.hF = {}), f = F[side] || (F[side] = { v: 0 });
        if (h.distanceTo(ft) > 0.6) { ft.copy(h); f.v = 0; }
        else { const sp = h.distanceTo(ft) / Math.max(dt, 1e-3); f.v += (sp - f.v) * (1 - Math.exp(-dt * 2 * Math.PI * 1.0));
          const fc = 1.6 + 6 * f.v, a = 1 - Math.exp(-dt * 2 * Math.PI * fc); ft.lerp(h, a); } }
      const hv = h.distanceTo(this.prevH[side]) / Math.max(dt, 1e-3); this.prevH[side].copy(h);
      const atMouth = h.distanceTo(head) < 0.28, swinging = !pose.flat && hv > 2.2;
      // (a phone player's bite or sip, on a rigged body (js/rig.js): the clip's for the head, the jaw and the chest. The arm keeps to what
      // it was doing, carrying something or hung at their side, and js/armpath.js takes the hand to the mouth from there and back. Their
      // own hand isn't followed up there: it goes in a quarter of a second, and through wherever this body's stomach happens to be)
      const fed = pose.flat && side === 'R' && !!r.clips; if (fed) { const cl = r.clips, rest = this.restH || (this.restH = new THREE.Vector3(-0.18, -0.21, 0.4)), eats = cl.cur === 'eat';
        // (on its way up to their face, there, or coming back: the arm keeps to where the hand last rested. Once it's been still, or a third of a second after, it's followed again)
        const md = h.distanceTo(head), st = Math.max(dt, 1e-3), was = this.restP || (this.restP = new THREE.Vector3(9, 9, 9)), d = _rest.copy(h).sub(head).applyAxisAngle(_Y, -this.yaw).distanceTo(was), near = (was.length() - _rest.length()) / st > 0.4 && d < 5; was.copy(_rest);
        this.restT = eats || md < 0.46 || near ? 0.35 : d < 0.4 * st ? 0 : Math.max(0, (this.restT || 0) - dt);
        if (this.restT > 0) h = _rest.copy(rest).applyAxisAngle(_Y, this.yaw).add(head); else { rest.copy(_rest); r.restF = r.frameNo; }
        if (atMouth && !cl.busy()) cl.play('eat', 1.6, 0.35); cl.stay = atMouth && !!(r.holds && r.holds.lArmR && r.holds.lArmR.spec.drink);
        if (cl.busy() && cl.cur !== 'eat') { const w = this.armW[side] = Math.min(this.armW[side], 1 - cl.curW); if (this.armV) this.armV[side] = 0; if (w > 0.01) { this.ikDt = dt; this.reachArm(side, h, w); } continue; } }
      const punching = this.swingT > 0 && (side === (this.swingSide || 'R') || !pose.flat);
      // (and up to carry what they're holding (mpsync.js placeHeld: it's in this hand), not hung at their side)
      // (a gun their body holds (tphold.js) is its own business: with it hidden (an emote, getting up, a plant) the arm hangs.
      // Raised to the hand the network last sent, it stretched a metre out to the side as they got up off the floor)
      if (!pose.flat || (atMouth && !fed) || swinging || punching || (this.gunArm && side === 'R' && !this.tpHold) || (side === 'R' && performance.now() - (this.carry || -1e9) < 250)) this.armT[side] = 0.45;
      else this.armT[side] -= dt;
      let want = this.armT[side] > 0 ? 1 : 0;
      if (!pose.flat) this.armW[side] += (want - this.armW[side]) * Math.min(1, dt * (want ? 14 : 5));
      else { // (a phone player's arm: on a spring, and already starting up as the hand nears the mouth, so it rises and
        // drops smoothly: switched on all at once the whole arm swung up in a frame or two, a big jerk on everyone else's screen)
        const md = h.distanceTo(head); want = Math.max(want, THREE.MathUtils.smoothstep(0.47 - md, 0, 0.17));      // (their hand rests 0.49m from their head: the arm stays down until it's on its way up)
        const sv = this.armV || (this.armV = { R: 0, L: 0 }), K = 90, st = Math.min(dt, 0.05);
        sv[side] += (K * (want - this.armW[side]) - 2 * Math.sqrt(K) * sv[side]) * st; this.armW[side] = THREE.MathUtils.clamp(this.armW[side] + sv[side] * st, 0, 1); }
      const w = this.armW[side]; if (w < 0.01) continue;
      if (!pose.flat) { this.ikDt = dt; this.reachArm(side, this.hT[side], w); continue; }
      // (eating: the hand goes to their mouth with the elbow bent, like a real arm, not the whole arm swung straight up)
      if (!punching) { if (h.distanceTo(chest) > 1.2) continue; this.ikDt = dt; if (carries && side === 'R') { this.holdIK = 'carry'; this.reachArm(side, this.carried(h).clone(), w); this.holdIK = false; continue; } this.reachArm(side, atMouth && !fed && !this.p.self ? this.mouth(_b, pose) : h, w); continue; }
      let d;
      if (pose.flat && punching && !atMouth) { const k = 1 - this.swingT / 0.38; d = new THREE.Vector3(side === 'R' ? 0.1 : -0.1, 0.2 + 0.25 * (1 - k), 0.6 + k); }   // a phone player's jab: cocked, then straight out in front
      else { d = h.clone().sub(chest).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.yaw); if (d.length() > 1.2 || d.lengthSq() < 1e-6) continue; }
      d.normalize();
      for (const n of ['uArm' + side, 'lArm' + side]) { const rest = r.pose[n].clone(); r.aim(n, d.x, d.y, d.z); r.pose[n].copy(rest.slerp(r.pose[n], w)); }
    }
    holdLetGo(this, dt, !!held);      // (a gun just put away: the arms come off its grips over a fifth of a second, tphold.js)
    // hand tracking: their real fingers (sent only by players using it): how bent the fingers are, and the middle one
    if (!em && pose.fc && r.handPose) for (const [side, o] of [['R', 0], ['L', 5]]) { const hp = r.handPose['lArm' + side], s5 = pose.fc.slice(o, o + 5); if (!hp || s5[1] === '-') continue;
      const d = (i) => pose.fcv && pose.fcv[o + i] != null ? pose.fcv[o + i] : (s5.charCodeAt(i) - 48) / 9, curl = (d(1) + d(3) + d(4)) / 3, mid = d(2); hp.curl += (curl - hp.curl) * Math.min(1, dt * 15); hp.mid += (mid - hp.mid) * Math.min(1, dt * 15); hp.netF = r.frameNo; }      // (netF: gait.js leaves these fingers alone)
    // (a punch is thrown with a fist: hands made again (rig.js D.half) shut as the arm's drawn back and let go after it;
    // not a hand that's holding something. netF: gait.js leaves these fingers alone meanwhile)
    if (this.swingT > 0 && this.swingKind === 'punch' && !em && r.handPose && r.digits) { const n = 'lArm' + (this.swingSide || 'R'), hp = r.handPose[n], Dg = r.digits[n];
      if (hp && Dg && Dg.half && !hp.fc && !(r.holds && r.holds[n])) { const k = Math.min(1, dt * 22); hp.curl += (1 - hp.curl) * k; hp.mid += (1 - hp.mid) * k; hp.netF = r.frameNo; } }
    r.animate(dt); r.sync(); if (held) holdDrawn(this); if (this.emote.active) this.emote.place();      // (its last moment too, w at 0: what it holds stays in the hand)
    c.fx.position.set(this.pos.x, 0, this.pos.z); this.placeTag(dt);
  }
  headPos() { return this.c.headPos(new THREE.Vector3()); }
  fwd() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  // where this body's hand goes to eat: just in front of its own mouth, from its own head (its height, its size), not
  // from the player's eyes: a phone's camera is at 1.6m whoever you play, so a 1.91m Lewis fed his chin and a short one
  // his forehead. (Your own body, seen from inside, still eats at your eyes: that's where your food is)
  mouth(out, pose) { const r = this.c.rag, k = (r.height / 1.68) * (pose.s || 1);
    return r.animPos('head', out).addScaledVector(this.fwd(), 0.12 * k).add(_c.set(0, -0.1 * k, 0)); }
  handPos() { return this.rh.clone(); }
  // two-bone reach: put the palm on the target, with the elbow bending down and out like a real arm
  // this arm's hand is holding on to something this frame, d along the forearm from the elbow (rag.armPin: js/tommyanim.js clearArms)
  pinArm(side, d, fix) { const r = this.c.rag, pn = r.armPin || (r.armPin = {}), p = pn[side] || (pn[side] = { f: -9, d: 0, fix: null }); p.f = r.frameNo || 0; p.d = d; p.fix = fix || null; }
  // WHAT THEY'RE CARRYING GOES WITH THEM AS THEY WALK. Where their own screen has the hand is a place in the air, and a chest that rises, turns and leans with every stride
  // comes and goes from it: the elbow was let out and taken in to make it up, found a better place to be in the middle of a step and went over to it, and a pint tipped 20 degrees.
  // So the hand keeps its place by their chest through a stride (STRODE of it: how far the chest is from its own middle of the last half second), and the arm hardly works at all
  strode(on, dt) { const R = this.stR || (this.stR = { n: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), p1: new THREE.Vector3(), q1: new THREE.Quaternion() }), r = this.c.rag; if (!on) { R.n = 0; return; } const F = this.fkNow[r.list.indexOf(r.parts.chest)], y = _rideQ.setFromAxisAngle(_Y, -r.yaw);
    R.p1.copy(F.p).sub(r.root); R.p1.y -= FLOOR.at ? FLOOR.at(r.root.x, r.root.z) : 0; R.p1.applyQuaternion(y); R.q1.copy(y).multiply(F.q); if (!R.n++) { R.p.copy(R.p1); R.q.copy(R.q1); } else { const k = 1 - Math.exp(-dt / 0.5); R.p.lerp(R.p1, k); R.q.slerp(R.q1, k); } }
  carried(h) { const R = this.stR, r = this.c.rag, o = _ride.copy(h).sub(r.root).applyAxisAngle(_Y, -r.yaw), b = _ride2.copy(o).sub(R.p).applyQuaternion(_rideQ.copy(R.q).invert()).applyQuaternion(R.q1).add(R.p1); return o.lerp(b, STRODE).applyAxisAngle(_Y, r.yaw).add(r.root); }
  reachArm(side, target, w, out = 0.6, l2 = 0) {
    const r = this.c.rag, U = r.parts['uArm' + side], L = r.parts['lArm' + side], kH = r.height / 1.68, Yax = new THREE.Vector3(0, 1, 0);
    // the shoulder: where the animation last put the upper arm (not where the physics has carried it on to since)
    // (holding the S&D gun: where this frame's pose puts it, as the gun's placed from this frame's chest (tphold.js). From
    // last frame's, the hands were a frame behind the gun running, 8cm at a sprint: 2.31.294)
    const fi = this.holdIK && this.fkNow ? r.list.indexOf(U) : -1, F = fi >= 0 ? this.fkNow[fi] : null;
    const q = F ? F.q.clone() : r.animQuat('uArm' + side, new THREE.Quaternion());
    const S = U.def.a.clone().sub(U.def.center).applyQuaternion(q).add(F ? F.p : r.animPos('uArm' + side, new THREE.Vector3()));
    const L1 = U.def.a.distanceTo(U.def.b), L2 = l2 || Math.max(0.12, L.def.a.distanceTo(L.def.b) - 0.085 * kH); this._reachL2 = L2;     // upper arm; forearm to the palm (l2: to the wrist, when that's what's reached to)
    const fwd = this.fwd(), outw = new THREE.Vector3(side === 'L' ? 1 : -1, 0, 0).applyAxisAngle(Yax, this.yaw);
    const chd = r.parts.chest, cF = F ? this.fkNow[r.list.indexOf(chd)] : null, cq = r.girdle && (cF ? cF.q : r.animQuat('chest', new THREE.Quaternion())), cp = r.girdle && (cF ? cF.p : r.animPos('chest', new THREE.Vector3()));
    let D, dir, a, hh, perp, E;
    const span = () => { const toT = target.clone().sub(S); D = THREE.MathUtils.clamp(toT.length(), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.005); dir = toT.normalize();
      a = (L1 * L1 - L2 * L2 + D * D) / (2 * D); hh = Math.sqrt(Math.max(0, L1 * L1 - a * a)); };
    // (a shoulder that comes down with its arm (ragdoll.js girdle): worked out again from where the arm that reaches has it)
    for (let n = 0; n < 5; n++) {
      span();
      const hint = new THREE.Vector3(0, -1, 0).addScaledVector(outw, out).addScaledVector(fwd, -0.35);         // elbows go down, out and back
      perp = hint.addScaledVector(dir, -hint.dot(dir)); if (perp.lengthSq() < 1e-6) perp.copy(outw); perp.normalize();
      E = S.clone().addScaledVector(dir, a).addScaledVector(perp, hh);
      if (!r.girdle || !r.shoulderMoved(side, cp, cq, S, E)) break;
    }
    const T = S.clone().addScaledVector(dir, D);
    let du = E.clone().sub(S).applyAxisAngle(Yax, -this.yaw).normalize(), dl = T.clone().sub(E).applyAxisAngle(Yax, -this.yaw).normalize();
    // (eased from last frame, so the elbow never flicks from one side to the other)
    const ik = this.ik || (this.ik = {}); let prev = ik[side];
    // (reaching again after a while (a gun drawn after an emote, a plant, getting up): eased from where the arm is now, not
    // from where the elbow was the last time it reached, a second or more ago: the elbow swung across in a frame or two)
    // (counted in this arm's own frames: by the clock, a slow frame (a phone's hiccup) started a reach afresh part way through)
    const fr = r.frameNo || 0, at = ik['fr' + side], cont = at != null && fr - at <= 1; ik['fr' + side] = fr;
    { if (prev && (at == null || fr - at > 6)) { const u0 = U.def.dir.clone().applyQuaternion(r.pose['uArm' + side]).normalize(), l0 = L.def.dir.clone().applyQuaternion(r.pose['lArm' + side]).normalize();
        const dB = dir.clone().applyAxisAngle(Yax, -this.yaw), p0 = u0.clone().addScaledVector(dB, -u0.dot(dB));
        prev = ik[side] = { u: u0, l: l0, p: p0.lengthSq() > 1e-6 ? p0.normalize() : null }; } }
    const ke = prev ? 1 - Math.exp(-(this.ikDt || 1 / 72) * 30) : 1, pb = perp.clone().applyAxisAngle(Yax, -this.yaw);
    if (prev && this.holdIK && prev.p) {
      // (on the S&D gun only the way the elbow points is eased: the arm's still solved to end right on the grip, so a hand on
      // a gun swinging up or down, or into the sprint, stays on it, not a hand's width behind it, 2.31.294)
      // (the shoulder again, for the arm with its elbow there: left where the elbow it's eased towards had it, Chloe's right
      // hand was 9 to 11mm off a rifle's grip)
      // (carrying something, the elbow's brought round to hang under the arm. On a gun `pb` is eased towards itself, and stays the way it pointed when they took hold: js/tphold.js
      // has the say there. Left like that, the second pint they picked up was carried with the elbow up level with the shoulder)
      const to = this.holdIK === 'carry' ? _ride.copy(pb) : pb; pb.copy(prev.p).lerp(to, ke);
      for (let n = 0; n < 5; n++) { const dB = dir.clone().applyAxisAngle(Yax, -this.yaw); pb.addScaledVector(dB, -pb.dot(dB)); if (pb.lengthSq() <= 1e-6) break;
        pb.normalize(); const Eb = dB.clone().multiplyScalar(a).addScaledVector(pb, hh); du = Eb.clone().normalize(); dl = dB.multiplyScalar(D).sub(Eb).normalize();
        if (!r.girdle || !r.shoulderMoved(side, cp, cq, S, Eb.applyAxisAngle(Yax, this.yaw).add(S))) break; span(); }
    } else if (prev) { du = prev.u.lerp(du, ke).normalize(); dl = prev.l.lerp(dl, ke).normalize(); }
    ik[side] = { u: du.clone(), l: dl.clone(), p: pb };
    // (part way from the animation's arm to the reach: along the same way round as last frame. Taken the short way each
    // frame, an arm whose animation and reach are half a turn apart (Lewis's, raised to eat) flipped to the other way
    // round for a frame now and then: his forearm jumped 30cm and back, 2.31.282). Only if this arm reached last frame: asked
    // of either arm, the left going on a gun as it's drawn, a frame after the right, took the way round it had the last time it
    // reached, a second or more ago: as often as not the long way, and swung round through it, the forearm thrown 10-17cm a
    // frame (a bot standing up from a plant, 2.31.382)
    const fresh = cont;
    for (const [n, d] of [['uArm' + side, du], ['lArm' + side, dl]]) { const rest = r.pose[n].clone(); r.aim(n, d.x, d.y, d.z); const tg = r.pose[n];
      const pr = ik['r' + n], pt = ik['t' + n];
      if (fresh && pr && pr.dot(rest) < 0) rest.set(-rest.x, -rest.y, -rest.z, -rest.w);
      if (fresh && pt ? pt.dot(tg) < 0 : rest.dot(tg) < 0) tg.set(-tg.x, -tg.y, -tg.z, -tg.w);
      ik['r' + n] = rest.clone(); ik['t' + n] = tg.clone(); slerpAsIs(tg, rest, tg, w); }
  }
  swing(side = 'R', kind = '') { this.swingT = 0.38; this.swingSide = side; this.swingKind = kind;
    // (a rigged body (js/rig.js) throws with a motion-captured overhand throw, its right arm: the clip is right-handed)
    if (kind === 'throw' && side === 'R' && this.c.rag.clips && this.c.rag.clips.play('throw', 1.15)) this.swingT = 0; }
  // NAME TAG: their character's face, their name, who they're playing as (and if they're the host), how big they've
  // got (the pips along the bottom), how good their connection is (the bars), and a green glow while they're talking
  drawTag() { const x = this.tagC.getContext('2d'), p = this.p, nm = (p.name || 'PLAYER').toUpperCase(), W = 400, H = 120; this.tagName = p.name; this.tagKey = this.tagState(); x.clearRect(0, 0, W, H);
    // (a player's own colour (pcolors.js) on their tag: their name in it, the tag's edge in it. In a team mode (Search &
    // Destroy) the tag keeps the team's colour and theirs is a dot by the name: 2.31.283, a room can be twelve Aidans)
    const pc = this.pcolNow(), team = this.tagTeam || null;
    const talk = this.speaking > 0.05, edge = this.tagRed ? '#ff3b3b' : talk ? '#a8d08d' : team || pc || (p.host ? '#f0b440' : '#5b7cff');
    x.fillStyle = 'rgba(10,14,30,0.86)'; x.beginPath(); x.roundRect(5, 5, W - 10, H - 10, 26); x.fill(); x.lineWidth = talk ? 9 : 6; x.strokeStyle = edge; x.stroke();
    // their face
    const img = portrait(p.char, () => this.drawTag()), cx = 62, cy = H / 2, r = 42;
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = '#1e2a5a'; x.fill(); x.clip(); if (img && img.complete && img.naturalWidth) x.drawImage(img, cx - r, cy - r, r * 2, r * 2); x.restore();
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.lineWidth = 4; x.strokeStyle = edge; x.stroke();
    if (p.host) { x.font = '30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('\uE066', cx + 30, cy - 34); }
    if (talk) { x.font = '28px sans-serif'; x.textAlign = 'center'; x.fillText('\uE06C', cx - 32, cy + 32); }
    // the name and who they are
    const tx = 118, tw = W - tx - 62, dot = team && pc ? 30 : 0; x.textAlign = 'left'; x.textBaseline = 'middle';
    if (dot) { x.beginPath(); x.arc(tx + 11, 38, 11, 0, Math.PI * 2); x.fillStyle = pc; x.fill(); x.lineWidth = 3; x.strokeStyle = '#0a0e1e'; x.stroke(); }      // (their own colour, by their name)
    x.fillStyle = team ? '#fff6e0' : pc || '#f0b440'; let f = 40; do { x.font = `900 ${f}px Arial`; f -= 2; } while (x.measureText(nm).width > tw - dot && f > 16); x.fillText(nm, tx + dot, 38, tw - dot);      // (a very long name squeezes in rather than run into the bars)
    const who = p.char === 'tommy' ? 'Tommy' : SQUAD_MP[p.char]?.name || this.c.name;
    x.fillStyle = this.tagRed ? '#ff6b6b' : '#c9d3ff'; f = 21; const sub = (this.tagRed ? (team ? 'ENEMY · ' : '\uE019 IMPOSTER · ') : p.host ? 'HOST · ' : '') + 'as ' + who; do { x.font = `700 ${f}px Arial`; f--; } while (x.measureText(sub).width > tw + 50 && f > 12); x.fillText(sub, tx, 70, tw + 50);
    // how big they've got: ten pips
    const st = Math.max(0, Math.min(10, (p.pose && p.pose.st || 0) + 1));
    for (let i = 0; i < 10; i++) { x.fillStyle = i < st ? (i >= 7 ? '#ff5a36' : i >= 4 ? '#ffb020' : '#a8d08d') : 'rgba(255,255,255,0.18)'; x.beginPath(); x.roundRect(tx + i * 22, 90, 18, 12, 4); x.fill(); }
    // their connection: three bars (green: fine; yellow: a bit behind; red: struggling)
    const q = this.tagNet || 3, col = q >= 3 ? '#a8d08d' : q === 2 ? '#f0b440' : '#ff3b3b';
    for (let i = 0; i < 3; i++) { x.fillStyle = i < q ? col : 'rgba(255,255,255,0.2)'; const bh = 10 + i * 9; x.fillRect(W - 52 + i * 12, 44 - bh / 2 + 6, 8, bh); }
    this.tagTex.needsUpdate = true; }
  // what the tag shows (redrawn only when this changes)
  pcolNow() { return this.p.bot ? null : pcolOf(net, this.p.self ? 'me' : this.p.id); }
  tagState() { const p = this.p; return [p.name, p.char, this.pcolNow(), this.tagTeam || '', p.host ? 1 : 0, this.tagRed ? 1 : 0, this.speaking > 0.05 ? 1 : 0, p.pose && p.pose.st || 0, this.tagNet || 3].join('|'); }
  // a chat message: a black speech bubble over their head (black, so you can tell it from the squad's white ones)
  chat(text) {
    if (!this.p.self) this.drawChat(text, 0);      // (typed chat isn't spoken)
  }
  sayLine(text) { if (!voiceLine(this.p.char, text, this.c.headPos(new THREE.Vector3()), { key: 'chat_' + (this.p.id || this.p.name), onStart: (dur) => this.drawChat(text, dur) })) this.drawChat(text, 0); }      // (one of their character's own lines, with its clip: ronnie.js)
  drawChat(text, dur = 0) { this.c.showChat(text, dur); }      // (their own bubble, shown and moved like everyone's: character.js showChat)
  placeTag(dt = 0) {
    // (their speech bubble: its anchor the top of their head as it's drawn, over their name tag (the tag's top, below),
    // its time running out: nothing else runs this body)
    { const c = this.c, u = c.bubble && c.bubble.userData; if (u) { const t = c.headTop(_tagTop); t.y = Math.max(t.y, 0.3); u.head.copy(t); if (!c.bubble.visible) c.bubble.position.copy(t); u.tagTop = null; if (dt) c.tickBubble(dt); } }
    if (this.p.self) return; if (this.noTag || this.noTagWas) { this.tag.visible = !this.noTag; this.noTagWas = this.noTag; }      // (noTag: Imposter has no names over anyone)
    if (this.p.name !== this.tagName) this.c.name = this.p.name || this.c.name;
    { const pc = this.pcolNow(); if (pc || this.tagTeam) { this.c.color = this.tagTeam || pc; this.c.nameDot = this.tagTeam && pc ? pc : null; } }      // (their speech bubble's name tab: their colour, or their team's with their dot)
    const now = performance.now(); if (!(now < this.tagCheck)) { this.tagCheck = now + 400; const age = now - (this.p.at || now); this.tagNet = age < 600 ? 3 : age < 1600 ? 2 : 1; if (this.tagState() !== this.tagKey) this.drawTag(); }
    const h = this.c.rag.drawn(this.c.headPos(new THREE.Vector3())), d = h.distanceTo(player.head), k = THREE.MathUtils.clamp(d / 5, 1, 2.4);      // (further away, a bit bigger, so you can still read it)
    this.tag.scale.set(0.56 * k, 0.168 * k, 1); this.tag.position.set(h.x, h.y + 0.34 + 0.084 * k, h.z); this.tag.material.opacity = d > 30 ? Math.max(0, 1 - (d - 30) / 10) : 1;
    if (this.tagLOS) {      // (Imposter: a name's never seen through a wall, it'd give away where everyone is: a line from your eye to their head or chest, against the level's boxes, every 0.12s, as speech bubbles do (bubblesight.js))
      const nw = performance.now(); if (!(nw < this.losAt)) { this.losAt = nw + 120; _losE.copy(player.head); _losH.copy(h); _losM.copy(h); _losM.y -= 0.3; const ok = sightClear(room, _losE, _losH) || sightClear(room, _losE, _losM); if (ok) this.losOut = 0; else this.losOut = (this.losOut || 0) + 1; this.losOk = ok || this.losOut < 3; }
      if (this.losOk === false) this.tag.visible = false; else if (!this.noTag && !this.impOff) this.tag.visible = true; }
    if (this.tag.visible && this.tag.material.opacity > 0.05 && this.c.bubble) this.c.bubble.userData.tagTop = this.tag.position.y + this.tag.scale.y / 2; }      // (a speech bubble sits over the tag, never on it)
  // voice chat: how loud they are right now (0..1). The tag glows green, a mic shows, and their name pulses a little
  setSpeaking(v) { const was = this.speaking > 0.05; this.speaking = v; if ((v > 0.05) !== was && !this.p.self) this.drawTag(); }
  flinch(v) { this.c.flinch(v.clone ? v.clone() : new THREE.Vector3(v.x, 0, v.z), 1); }
  // a proper hit: go limp and fly, same as the NPCs (a light one is just a flinch)
  // (at: where it landed. b: how whoever hit them saw it, in three numbers, so every phone sees the same fall: js/falls.js fallSent. Null from an older game)
  knock(v, s, at, b = null) {
    if (this.down > 0) { const b = this.c.rag.parts.chest; this.c.rag.hit(b, b.body.position, new THREE.Vector3(v.x, 0, v.z).normalize().multiplyScalar(s * 2.2)); return; }
    if (s <= 3.2) { this.flinch(v); return; }
    const c = this.c; this.emote.stop(); this.down = 2.4;
    c.floored('hit', { part: at || b ? '' : 'head', at, x: v.x, z: v.z, k: hardness(s, 3.1, 7.5), ...b });
  }
  doEmote(id) { if (this.down > 0) { this.emNext = { id, at: performance.now() }; return; } this.emNext = null; this.emote.start(id); }      // (on the floor: they do it as they get up. An emote's never refused: the owner, 2027-01-02)
  // a new game in the same room (newGame: the host changes the game, PLAY AGAIN): nothing the last game did to this body
  // carries over. Shot dead in Search & Destroy (down for the round: 1e6), an Imposter body, ghost or red IMPOSTER tag,
  // flat at the bomb, hidden, no tag: the owner's room went from a game to THE WHOLE SQUAD with people lying on the floor
  // and red IMPOSTER tags (2.31.295). Up where they are, drawn from their next pose
  fresh() {
    this.impBody = this.impHidden = this.impRed = this.impLaid = false; this.layK = 0; this.prone = this.proneAt = null; this.proneK = 0;
    this.tagTeam = null; this.noTag = false; this.thin = 0; this.gunHold = null; this.tpHold = null; this.holdIK = false;
    if (this.impOff) { this.impOff = false; this.impVis(true); }
    const c = this.c, r = c.rag; if (!r) return;
    this.upHold = null; this.wasDead = false; if (this.down > 0 || r.mode !== 'anim') { this.down = 0; c.state = 'idle'; if (c.setIdlePose) c.setIdlePose(c.t || 0); if (r.pose && r.pose.head) r.pose.head.identity(); r.setMode('anim'); this.first = true; }
    if (r.group) r.group.visible = true; if (c.fx) c.fx.visible = true;
  }
  dispose() { scene.remove(this.tag); this.tagTex.dispose(); this.emote.dispose(); this.c.dispose(); }
}
// NOTIFICATIONS DON'T PILE UP (a phone or computer): every frame, the things that pop up on the screen are sorted out
// in order: the attack card first (while it's up, the banner and the hint make way), then what's fixed in place (the
// banner, the eat meter, the page's notices along the top), then the floating words (eating, combos), which slide up
// until they're clear or fade out quickly. (The snack word, the +N and the combo used to land on each other, words ran
// into the eat meter.) The speech bubbles first of all, only placed: each at its own spot over its speaker, never moved
// (2.31.262, the owner's call: the HUD and these notes are drawn over them; they may overlap, the nearest on top).
const _nv = new THREE.Vector3(), _np = new THREE.Vector3(), _ncp = new THREE.Vector3();
function noteBox(o, w, h) {      // a sprite / small plane facing the camera: its box on the screen (null: off the screen)
  o.getWorldPosition(_np); _nv.copy(_np).project(camera); if (_nv.z > 1) return null;
  const W = viewW(), H = viewH(), d = Math.max(0.05, _ncp.distanceTo(_np)), ppm = H / (2 * Math.tan(camera.fov * Math.PI / 360) * d), cx = (_nv.x + 1) / 2 * W, cy = (1 - _nv.y) / 2 * H;
  return { x0: cx - w * ppm / 2, x1: cx + w * ppm / 2, y0: cy - h * ppm / 2, y1: cy + h * ppm / 2, ppm };
}
// (the corners of each mesh's own box, not the world-aligned box round it: the eat meter and the card are stuck to a tilting
// camera, and a box round the tilted plane ran far past the real thing)
function meshCorners(m, f) { m.updateWorldMatrix(true, true); let any = false;
  m.traverse(o => { if (!o.isMesh || !o.geometry || !o.visible) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; if (!bb || bb.isEmpty()) return;
    for (const X of [bb.min.x, bb.max.x]) for (const Y of [bb.min.y, bb.max.y]) for (const Z of [bb.min.z, bb.max.z]) { _nv.set(X, Y, Z).applyMatrix4(o.matrixWorld); any = true; if (f(_nv) === false) return; } });
  return any; }
function meshBox(m) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ok = true; const W = viewW(), H = viewH();
  const any = meshCorners(m, (v) => { v.project(camera); if (v.z > 1) { ok = false; return false; } const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  return any && ok ? { x0, y0, x1, y1 } : null; }
// the eat meter's box on the screen: only the part that's drawn on (FREE ROAM's little face is a corner of it)
function wristBox() { const r = meshBox(player.wrist), u = player.wristUsed; if (!r || !u || !player.flatMode || renderer.xr.isPresenting) return r; return { x0: r.x0, y0: r.y0, x1: r.x0 + (r.x1 - r.x0) * u[0], y1: r.y0 + (r.y1 - r.y0) * u[1] }; }
const noteHit = (a, b, m = 4) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
const CARD_AVOID = ['menu-btn', 'chat-btn', 'mm-mini', 'btn-sprint', 'btn-emote', 'btn-eat', 'btn-throw', 'knob', 'vc-bar', 'net-stats', 'pause-voice'];
const NOTE_DOM = ['bagbox', 'tl-hud', 'eo-hud', 'nextAttack', 'hint', 'imp-alert', 'ph-top', 'ph-pop', 'pu', 'pu-hud', 'warm-bar', 'boss-hud', 'rp-jobpop', 'rp-note', 'rp-orders', 'rp-events', 'imp-tasks', 'ph-feed', 'mp-chip', 'chat-log', 'sd-top', 'sd-left', 'sd-feed', 'sd-ammo', 'sd-kill', 'sd-pop', 'ron-cap', 'dev-tag'];      // (Search & Destroy's score bar, notes, kill feed and ammo box too: its SEARCH & DESTROY banner, up as the shop shut, sat on its notes, feed and map, 2026-12-06)
// (the notifications (js/uistate.js): the cards and banners keep off them, and they keep off every box here too)
NOTE_DOM.push('rs-notes'); if (window.RSUI && window.RSUI.avoid) window.RSUI.avoid([...CARD_AVOID, ...NOTE_DOM]);
// (what a floating word keeps off: every HUD panel and button, the minimap too. Speech bubbles keep off nothing since
// 2.31.262 (the owner's call): the HUD's drawn over them)
const WORD_AVOID = [...new Set([...NOTE_DOM, ...CARD_AVOID, 'stick'])];
// the page's boxes that a card or banner must not sit on (the corner's buttons, the touch buttons, the panels and pills, the eat meter)
function noteObstacles(words) { const obs = [];      // (words: for the big words, which Search & Destroy's kill plate and small message make room for, under them: sndui.js laneTick)
  for (const id of [...CARD_AVOID, ...NOTE_DOM]) { if (words && (id === 'sd-kill' || id === 'sd-pop')) continue; const e = document.getElementById(id); if (!e || !e.getClientRects().length) continue; const c = getComputedStyle(e); if (c.visibility === 'hidden' || +c.opacity < 0.2) continue; const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2) obs.push({ x0: q.left, y0: q.top, x1: q.right, y1: words && e.dataset.tight ? Math.max(q.bottom, q.top + (parseFloat(e.style.maxHeight) || 0)) : q.bottom }); }      // (RUN THE PUB's lists on an upright phone: the words keep off all the room they may take, or TO DO grew into them as they moved out of its way)
  for (const e of document.querySelectorAll('#dn .dn-title.on, #dn .dn-ready.on, #dn .dn-res.on, #boss-intro.on.plate .bi-q, #boss-intro.on.plate .bi-plate')) { const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2) obs.push({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); }
  if (player.wrist && player.wrist.visible) { const q = wristBox(); if (q) obs.push(q); }
  if (director.fives) for (const e of document.querySelectorAll('#fv-score, #sb-qc, #tr-top, #tr-map, #fv .me_, #fv .qm, #fv .fv-b, #fv .fv-msg.on')) { const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2 && e.checkVisibility({ visibilityProperty: true })) obs.push({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); }      // (a match's own: the score, quick chat, the map, the buttons)
  if (director.snd && opening.on && opening.mid) for (const e of document.querySelectorAll('#sd-ui button:not([hidden]), #sd-foot.on, #sd-hp.on')) { const q = e.getBoundingClientRect(); if (q.width > 2) obs.push({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); }      // (YOU'RE OUT and ROUND WON, in the middle: clear of its buttons too)
  return obs; }
// a speech bubble's box, its tail too (half its height again under it, near enough)
const NOWHERE = { x0: -1e6, y0: -1e6, x1: -1e6, y1: -1e6 };
function bubbleBox(s) { const r = noteBox(s, s.scale.x * BOX_FW, s.scale.y * BOX_FH); if (r) r.y1 += (r.y1 - r.y0) * 0.42; return r; }
// a box that's already been slid up by up0 px: the smallest slide (up, or down first) that leaves it on the screen and clear of obs -> { up, r }
function slideClear(r, up0, obs, downFirst) { const H = viewH(), base = { x0: r.x0, x1: r.x1, y0: r.y0 + up0, y1: r.y1 + up0 }, at = (u) => ({ x0: base.x0, x1: base.x1, y0: base.y0 - u, y1: base.y1 - u }), ok = (u) => { const b = at(u); return b.y0 >= 2 && b.y1 <= H - 2 && !obs.some(q => noteHit(b, q, 14)); };
  let best = 0; if (!ok(0)) for (let d = 8, f = false; d <= H && !f; d += 8) for (const u of downFirst ? [-d, d] : [d, -d]) if (ok(u)) { best = u; f = true; break; }
  return { up: best, r: at(best), clear: ok(best) }; }
// SOMEONE ELSE'S ATTACK, IN A ROOM (the owner, 2.31.335: "the notification of the attack should come up slightly smaller
// underneath the eat o meter on the top left. Make sure it doesn't overlap the meter at all"): the biggest card that fits
// down the left edge under the meter, a gap clear of it and of every other part of the HUD, and never in the clear middle
// of the screen (x 30-70%, y 30-70%). -> { r: its box in px, pin: where attackfx.js puts it (camera space, 0.75m out) }
function smallCardSpot() {
  // (not the ATTACK IN PROGRESS pill: the same attack's news, it steps out of sight while the card's on it, as it does for your own)
  const na = attackFx.cdEl && attackFx.cdEl.getBoundingClientRect(), isPill = (q) => na && Math.abs(q.x0 - na.left) < 1 && Math.abs(q.y0 - na.top) < 1 && Math.abs(q.x1 - na.right) < 1;
  const W = viewW(), H = viewH(), m = player.wrist && player.wrist.visible ? wristBox() : null, obs = noteObstacles().filter(q => !isPill(q)), GAP = 8;
  // (it's the page's own: sized by its words, so worked out again only when something round it has changed)
  const rk = (q) => q ? [q.x0, q.y0, q.x1, q.y1].map(Math.round).join(',') : '-', key = [W, H, attackFx.miniSeq, rk(m), ...obs.map(rk)].join('|'), C = smallCardSpot.c;
  if (C && C.key === key) return C.R;
  const left = Math.max(8, m ? m.x0 : 8), top = Math.max(8, m ? m.y1 + GAP : 8), mid = { x0: W * 0.3, x1: W * 0.7, y0: H * 0.3, y1: H * 0.7 };
  let R = null;
  // (right under the meter first, as big as fits there; only if nothing fits there, further down the edge)
  find: for (const slack of [36, H]) for (let w = Math.min(W * 0.52, 290); w >= 130; w *= 0.9) { const h = attackFx.miniFit(w);
    for (let y = top; y + h <= H - 8 && y <= top + slack; y += 6) { const r = { x0: left, x1: left + w, y0: y, y1: y + h };
      if (noteHit(r, mid, 0) || (m && noteHit(r, m, GAP - 1)) || obs.some(q => noteHit(r, q, 4))) continue;
      R = { r }; break find; } }
  smallCardSpot.c = { key, R }; return R; }
// YOUR OWN ATTACK CARD, the page's own (js/attackcards.js): in the middle at its full size if it's clear there; if not, the
// nearest clear place, a bit smaller if that's what it takes. It stays put once it's found one, unless something comes up in it
function bigCardSpot(P) {
  const H = viewH(), na = attackFx.cdEl && H < 500 ? attackFx.cdEl.getBoundingClientRect() : null, obs = noteObstacles().filter(q => !(na && Math.abs(q.x0 - na.left) < 1 && Math.abs(q.y0 - na.top) < 1));      // (a short screen: the NEXT ATTACK pill steps out of the way instead)
  const at = P.fix, clear = (b) => b.y0 >= 2 && b.y1 <= H - 2 && !obs.some(q => noteHit(b, q, 8));
  if (at && at.w === innerWidth && at.h === innerHeight && clear(P.box())) return P.box();
  let best = null; for (const f of [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.45]) { const sl = slideClear(P.boxAt(f, 0), 0, obs, false); if (!sl.clear) continue; if (!best) best = { f, up: sl.up }; if (Math.abs(sl.up) < H * 0.14) { best = { f, up: sl.up }; break; } }
  P.place(best || { f: 0.45, up: 0 }); return P.box(); }
function arbitrateNotes(dt = 1 / 60) {
  { const ft = player.flatMode && !renderer.xr.isPresenting ? Math.tan(camera.fov * Math.PI / 360) : 0; for (const c of Character.ALL) if (c.bubble) c.bubble.userData.fovT = ft; }
  // (whose speech bubbles show at all: only those you can see, faded in and out: bubblesight.js)
  camera.updateMatrixWorld(); camera.getWorldPosition(_ncp);
  const vr = renderer.xr.isPresenting, talk = bubbleSight(Character.ALL, dt, room, vr ? renderer.xr.getCamera() : camera, vr);
  for (const s of talk) s.userData.place && s.userData.place(_ncp);      // (each at its own spot over its speaker, never moved: the HUD's drawn over it, the nearest on top; placed again for each eye as it's drawn)
  bubbleFade(talk);
  const placed = [], card = attackFx.card && attackFx.card.visible && attackFx.card.parent && attackFx.card.parent.visible; let cardR = null;
  if (!player.flatMode || renderer.xr.isPresenting) { if (banner.visible && card) { banner.visible = false; bannerT = 0; } bubbleDom(Character.ALL, talk, null); return; }      // (in a headset too: the card and a banner are in the same place in front of you)
  const notes3d = [];      // (the 3D notes' boxes: a bubble's page picture never sits over one, its sprite's drawn under it there: bubbledom.js)
  if (attackFx.cardSmall && attackFx.cardT >= 0 && player.flatMode && !renderer.xr.isPresenting) { const R = smallCardSpot(); if (R) { if (attackFx.cardPin !== R.r) attackFx.placeMini(R.r); placed.push(R.r); cardR = R.r; } else attackFx.cardPin = null; }      // (someone else's attack: under the eat meter)
  else if (attackFx.up && attackFx.page.cur) { if (opening.on) opening.cut(); const h = document.getElementById('hint'); if (h && h.classList.contains('on')) h.classList.remove('on');
    cardR = bigCardSpot(attackFx.page); placed.push(cardR); notes3d.push(cardR); }
  else if (card) { if (opening.on) opening.cut(); const h = document.getElementById('hint'); if (h && h.classList.contains('on')) h.classList.remove('on');
    // (the card may sit in the middle, but never on anything: if it would be, it slides up or down to the nearest clear place)
    let r = meshBox(attackFx.card); const now = r;
    if (r && !renderer.xr.isPresenting) { const ppm = viewH() / (2 * Math.tan(camera.fov * Math.PI / 360) * 0.75), sl = slideClear(r, (attackFx.cardNudge || 0) * ppm, noteObstacles(), false); attackFx.cardNudge = sl.up / ppm; r = sl.r; }
    // (a slide only moves the card next frame, so this frame it's still where it was: the words keep clear of both places,
    // or one drawn this frame sat on the card for a frame)
    if (r) { placed.push(r); notes3d.push(r); } if (now && now !== r) { placed.push(now); notes3d.push(now); } cardR = r; }
  // (THE NEXT ATTACK pill: the card slides clear of it, but on a short screen (a phone on its side, the top bar full) there's
  // no clear place for the card: then the pill, the same attack's news, steps out of sight until the card's gone)
  { const na = attackFx.cdEl; if (na) { let hide = false; if (cardR) { const q = na.style.display !== 'none' && na.getBoundingClientRect();
      if (q && q.width > 2) hide = noteHit(cardR, { x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }, 0); }
    if (na.classList.contains('by-card') !== hide) na.classList.toggle('by-card', hide); } }
  // THE WORDS (js/band.js): clear of every panel, button and clock, and of whoever's talking. Where there's no room for both
  // (or a bubble comes along while it's up), the bubble waits, its time stopped with it, until the band's shut: the two are
  // never on each other (the owner, 2026-12-29: "so you can't read either")
  let banR = null; if (opening.on && document.querySelector('#dn .dn-title')?.classList.contains('on')) opening.cut();      // (Date Night's film title says it already)
  if (opening.on) { const obs = noteObstacles(true); if (cardR) obs.push(cardR);      // (someone else's little card, top left)
    opening.place(obs, talk.filter(s => s.userData.seeK > 0.02).map(bubbleBox).filter(Boolean), viewW(), viewH()); banR = opening.box(); if (banR) placed.push(banR); }
  opening.hold = false;      // (it waits to open until a bubble that has to go has gone)
  for (const s of talk) { const u = s.userData, on = !!banR && noteHit(bubbleBox(s) || NOWHERE, banR, opening.shown ? 12 : 3); if (!on && !u.hushK) continue;
    if (on && !u.hushK && u.seeK < 0.35) u.hushK = 1; if (on && u.hushK < 1) opening.hold = true; u.hushK = Math.max(0, Math.min(1, (u.hushK || 0) + (on ? dt : -dt) / 0.14)); s.material.opacity *= 1 - u.hushK;
    if (on) { const c = [...Character.ALL].find(q => q.bubble === s); if (c && c.speakT > 0 && (u.hushT = (u.hushT || 0) + dt) < 5) c.speakT += dt; } else u.hushT = 0; }
  // RONNIE'S CAPTION (ronnie.js finds it a gap every 0.3s): a card or banner that's come up on it since, with nowhere clear
  // to go, has it wait out of sight (his voice still plays) until it's gone (a phone on its side: the card on his line)
  { const rc = document.getElementById('ron-cap'); if (rc) { let hide = false; if (rc.classList.contains('on') && (cardR || banR)) { const q = rc.getBoundingClientRect(), b = { x0: q.left, y0: q.top, x1: q.right, y1: q.bottom };
      hide = q.width > 2 && ((!!cardR && noteHit(cardR, b, 0)) || (!!banR && noteHit(banR, b, 0))); } if (rc.classList.contains('by-card') !== hide) rc.classList.toggle('by-card', hide); } }
  if (player.wrist && player.wrist.visible) { const r = wristBox(); if (r) placed.push(r); }
  // THE ATTACKER ARROW (under the middle, 64% down): never under the card or the banner, or on a panel: it steps below
  // what's in the way, beside it or above; nowhere clear, it waits out of sight (a phone on its side: the card covered it)
  { const el = atkEl; if (el && el.classList.contains('on')) { const W = viewW(), H = viewH(), a = 29, box = (x, y) => ({ x0: x - a, x1: x + a, y0: y - a, y1: y + a }), busy = [...placed, ...noteObstacles()];
      const ok = (q) => q.x0 >= 4 && q.y0 >= 4 && q.x1 <= W - 4 && q.y1 <= H - 4 && !busy.some(b => noteHit(q, b, 6));
      const x0 = W / 2, y0 = H * 0.64; let at = box(x0, y0);
      if (!ok(at)) { const hit = busy.filter(b => noteHit(at, b, 6)), c = [[x0, Math.max(...hit.map(b => b.y1)) + a + 8], [Math.max(...hit.map(b => b.x1)) + a + 8, y0], [Math.min(...hit.map(b => b.x0)) - a - 8, y0], [x0, Math.min(...hit.map(b => b.y0)) - a - 8]].map(([x, y]) => box(x, y));
        at = c.find(ok) || null; }
      const top = at && at.y0 !== y0 - a ? Math.round(at.y0 + a) + 'px' : '', left = at && at.x0 !== x0 - a ? Math.round(at.x0 + a) + 'px' : '', vis = at ? '' : 'hidden';
      if (el.style.top !== top) el.style.top = top; if (el.style.left !== left) el.style.left = left; if (el.style.visibility !== vis) el.style.visibility = vis; if (at) placed.push(at); } }
  for (const sg of SIGNS) if (sg.visible && sg.parent && sg.parent.visible) { const r = noteBox(sg, sg.scale.x, sg.scale.y); if (r) placed.push(r); }      // (the bar's name signs: GUINNESS TAP: a floating word never sits on one)
  // (only while a word's up: measuring all of these every frame, with nothing to keep off them, was half a millisecond)
  if (words.live.some(w => w.t / w.life <= 0.85)) for (const id of WORD_AVOID) { const e = document.getElementById(id); if (!e || !e.getClientRects().length) continue; const c = getComputedStyle(e); if (c.visibility === 'hidden' || +c.opacity < 0.2) continue; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) placed.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); }
  // the floating words, oldest first: slide up clear of everything placed; no room (or off the top), they go quickly
  for (const w of words.live) { if (w.t / w.life > 0.85) continue; let r = noteBox(w.s, w.s.scale.x * 0.92, w.s.scale.y * 0.8); if (!r) continue;
    // (an upright phone: never in the middle of the screen either (the owner's rule): DOG DOWN! sat 44% down)
    const ws = viewH() > viewW() ? [...placed, { x0: viewW() * 0.3, x1: viewW() * 0.7, y0: viewH() * 0.3, y1: viewH() * 0.7 }] : placed;
    const y0w = w.s.position.y, nb = () => noteBox(w.s, w.s.scale.x * 0.92, w.s.scale.y * 0.8), bad = (r) => !r || r.y0 < 0 || r.y1 > viewH() || ws.some(q => noteHit(r, q));
    for (let k = 0; k < 6; k++) { let up = 0; for (const q of ws) if (noteHit(r, q)) up = Math.max(up, r.y1 - q.y0 + 6); if (!up) break; w.s.position.y += up / r.ppm; r = nb(); if (!r) break; }
    // (no room above (the top's busy: the eat-off's clock and counters, where CHOMP! landed behind the clock): just
    // under what's in the way instead, if that's clear)
    if (bad(r)) { w.s.position.y = y0w; r = nb(); for (let k = 0; r && k < 4; k++) { let dn = 0; for (const q of placed) if (noteHit(r, q)) dn = Math.max(dn, q.y1 - r.y0 + 6); if (!dn) break; w.s.position.y -= dn / r.ppm; r = nb(); } }
    if (bad(r)) { w.s.visible = false; w.life = w.t; continue; }      // (no room for it: gone at once, not fading on top of something)
    placed.push(r); notes3d.push(r); }
  // the speech bubbles' own page pictures, sharp (bubbledom.js), under the HUD and these notes
  bubbleDom(Character.ALL, talk, camera, notes3d, viewW(), viewH(), dt);
}
// (tests: where every notification on the screen is, in pixels: the 3D ones (the banner, the attack card, floating words,
// speech bubbles, the eat meter) and the page ones. -> [{ k, x0, y0, x1, y1 }])
function noteRects() {
  const out = [], W = innerWidth, H = innerHeight, v = new THREE.Vector3(), cp = camera.getWorldPosition(new THREE.Vector3()), tanH = Math.tan(camera.fov * Math.PI / 360);
  camera.updateMatrixWorld();
  const visibleUp = (o) => { for (let e = o; e; e = e.parent) if (!e.visible) return false; return true; };
  const px = (p) => { v.copy(p).project(camera); return v.z < 1 ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] : null; };
  const sprite = (k, sp, w, h) => { if (!sp || !visibleUp(sp) || (sp.material && sp.material.opacity < 0.2)) return; const c = px(sp.getWorldPosition(new THREE.Vector3())); if (!c) return; const d = Math.max(0.05, cp.distanceTo(sp.getWorldPosition(new THREE.Vector3()))), ppm = H / (2 * tanH * d);
    out.push({ k, x0: c[0] - w * ppm / 2, x1: c[0] + w * ppm / 2, y0: c[1] - h * ppm / 2, y1: c[1] + h * ppm / 2 }); };
  const mesh = (k, m) => { if (!m || !visibleUp(m) || (m.material && m.material.opacity < 0.2)) return; const r = meshBox(m); if (r) out.push({ k, ...r }); };
  if (banner.visible) sprite('banner', banner, banner.scale.x, banner.scale.y);
  { const b = !renderer.xr.isPresenting && opening.box(); if (b && !paused && !G.over) out.push({ k: 'banner', dom: 'rs-words', ...b }); }
  mesh('attack card', attackFx.card); if (attackFx.up && attackFx.page.cur) out.push({ k: 'attack card', dom: 'atk-card', ...attackFx.page.box() }); { const e = attackFx.miniEl; if (e && e.style.display !== 'none' && +e.style.opacity > 0.2) { const q = e.getBoundingClientRect(); out.push({ k: 'attack card', dom: 'atk-mini', x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); } } if (attackFx.cdMesh && player.flatMode === false) mesh('countdown', attackFx.cdMesh);
  for (const w of words.live) if (w.t / w.life < 0.85) sprite('word', w.s, w.s.scale.x * 0.92, w.s.scale.y * 0.8);      // (the text in the picture, not its empty margins)
  for (const c of Character.ALL) if (c.bubble && c.bubble.visible) sprite('speech ' + c.id, c.bubble, c.bubble.scale.x * BOX_FW, c.bubble.scale.y * BOX_FH);
  if (player.wrist && player.wrist.visible && player.flatMode && visibleUp(player.wrist)) { const r = wristBox(); if (r) out.push({ k: 'eat meter', ...r }); }
  for (const sg of SIGNS) sprite('sign', sg, sg.scale.x, sg.scale.y);
  if (G.over && director.receipt && director.receipt.visible && !renderer.xr.isPresenting) { out.length = 0; const q = window.RSUI && window.RSUI.receipt; if (q && director.rcAt) out.push({ k: 'receipt', x0: q[0], y0: q[1], x1: q[2], y1: q[3] }); else mesh('receipt', director.receipt); }      // (it's drawn over everything in the world: a banner or bubble left behind it can't be seen)
  for (const id of ['tl-hud', 'nextAttack', 'hint', 'imp-alert', 'ph-top', 'ph-pop', 'pu', 'pu-hud', 'warm-bar', 'boss-hud', 'rp-jobpop', 'rp-note']) { const e = document.getElementById(id); if (!e || !e.getClientRects().length) continue; const c = getComputedStyle(e); if (c.visibility === 'hidden' || +c.opacity < 0.2) continue; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) out.push({ k: '#' + id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); }
  return out.filter(r => r.x1 > 0 && r.x0 < W && r.y1 > 0 && r.y0 < H);
}
window.RS = { get made() { return W; },  get squeezing() { return !squeezed; }, warmUpload, fpArms, fpProj, fpHand: flatHand, bodySpace: { inside: bodyInside, hide: bodyHide, show: bodyShow, chars: () => Character.ALL }, emoteStats, bubbleEl, bagOpen, atkArrow: atkState, juice, crumbs, sauce, puffs, foodDetail, biteStats, notes: () => noteRects(), bite: (it) => { G.lastBite = -99; bite(it, null); }, drink: (it, dt) => drinkUpdate(it, null, dt), showBanner: (a, b, o) => showBanner(a, b, o), attackFx, words, warm: () => warm && warm.mode, warmStart: () => warmStart(), hudExtras: () => hudExtras(), emoteCamAt: () => { const c = emoteCam(); return c ? c.position.toArray() : null; }, draw: () => frame(), emoteCamState: () => ecLock && { yaw: ecLock.yaw, pitch: ecLock.pitch, dist: ecLock.dist, k: ecK, look: ecLock.look.toArray() }, selfBody: () => selfBody, onFrame: [], vrPanels: () => ({ pause: vrPause.panel, dev: vrDev.menu.panel }), resetSelfBody: () => { if (selfBody) { selfBody.dispose(); selfBody = null; } }, emoteCamSpot, emoteBestSpot, newGame: (m) => newGame(m), time: () => time, room, roomSpawns: () => room.spawns, floorAt: room.floorAt, powerups, net, mp, music, tvs, tvShows, THREE, G, player, items, tommy, cast, director, addBulk, scene, renderer, physics, startFlat, shot: () => { renderer.render(scene, emoteCam() || camera); return renderer.domElement.toDataURL('image/jpeg', 0.8); }, sim: (secs, step = 1 / 30) => { for (let t = 0; t < secs; t += step) frame(step); } };   // (sim: run the game without drawing, for tests)
window.RS.ambience = ambience; window.RS.ronnie = startRonnie(window.RS); window.RS.narrator = startNarrator(window.RS);      // (the player, Ronnie, says his own lines: ronnie.js)
window.RS.opening = opening; window.RS.menuCam = menuCam; window.RS.loop = mainLoop; window.RS.Band = Band;
window.RS.hint = (t) => touch.hint(t);      // (the game's hint along the middle: tests/uistate)
// developer mode (Settings cog -> DEVELOPER MODE): the test bench comes up once you press PLAY. (Only for this visit:
// starting the page again goes back to normal)
{ let dev = false; try { dev = sessionStorage.getItem('rs_dev') === '1'; } catch (e) {}      /* (kept: an update reloading this page mid-game used to drop you into a normal free roam; the title screen clears it) */ window.__devPending = dev;
  // (2.31.351, the owner: "sometimes the dev button doesn't show up right away". It came 400ms after PLAY, and only once
  // devmode.js had been fetched then: a frame or more of the game, often many on a phone, with no >_ DEV. Now the file's
  // fetched while the level loads, and the bench is set up in PLAY's own tap, after the game's own PLAY (added before this),
  // so it's there on the game's first frame. In the rare case the file's still on its way, the moment it lands)
  // (a dev game that came back in a mode of its own (the page started again, in Boss Fight say): it stays in that mode)
  if (dev && !/^roam/.test(SEL.mode || 'roam')) window.__devKeep = SEL.mode;
  if (dev) { let on = false, M = null, want = false; const P = getJs('devmode.js').then(m => { M = m; if (want) go(); }).catch(e => console.warn('dev', e));
    const go = () => { want = true; if (on || !M) return; on = true; try { M.startDev(window.RS); } catch (e) { console.warn('dev', e); } };
    window.__devReady = P;      // (tests)
    for (const id of ['play-flat', 'enter-vr']) { const b = document.getElementById(id); if (b) b.addEventListener('click', go); } } }

// ---------------- LEAVING THE GAME (2.31.261, the owner: "it stays on the game the whole time, like an app") ----------------
// MAIN MENU, back to the room's lobby, QUIT, CHANGE on the PLAY panel: this game is taken down here and the menus come
// back on this same page. Nothing reloads: a room stays connected (the lobby's own handlers come back, NET_ON0), the
// renderer and the squad's models stay on the graphics chip for the next game, and everything the game made (its
// level on the chip, its sounds, its people, its listeners and timers: js/lifetime.js) goes.
let gone = false;
function exitGame(to = 'title', o = {}) {
  if (gone) return false; gone = true; let race = null; if (W.race && W.P && canKeep()) try { const f = director.fives; race = f && f.park ? f.park() : null; } catch (e) { console.warn('the race put by', e); } const stays = W.race ? !!race : keepable(W);      // (the place is kept for the next game: keepPlace. And the race in it)
  window.__crashStep = 'leaving the game'; window.__crashBeat && window.__crashBeat();
  const took = window.__lastExit = {}, step = (k, f) => { const t0 = performance.now(); try { f(); took[k] = Math.round(performance.now() - t0); } catch (e) { console.warn('leaving the game: ' + k, e); try { window.__crash && window.__crash('caught', e, { where: 'leaving the game: ' + k }); } catch (er) {} } };
  step('loop', () => { renderer.setAnimationLoop(null); FRAMES.on = false; while (FRAMES.q.length) FRAMES.next(); }); step('tune', titleAhead);      // (the menus' tune, if the game let go of it: audio.js)
  step('vr', () => { const s = renderer.xr.getSession(); if (s) s.end().catch(() => {}); });
  step('modes', () => { const d = director; FOLK.small = BIG.small = null; BIG.lean = false; holdBig([]); quiet(); if (trolleyOn) theirs(); if (KIT) { KIT.drop(); KIT = null; } d.running = false; for (const k of ['late', 'imposter', 'boss', 'prophunt', 'snd', 'fives', 'bbqm', 'date']) if (d[k]) { step(k, () => d[k].dispose()); d[k] = null; }
    if (d.runpub) { step('runpub', () => d.runpub.cleanup()); d.runpub = null; } });
  step('cast', () => { for (const c of cast.slice(1)) step('cast ' + c.id, () => c.dispose()); cast.length = 1; step('tommy', () => tommy.dispose()); Character.ALL.clear(); });
  if (stays) step('tidy', tidyPlace);
  step('self', () => { if (selfBody) { selfBody.dispose(); selfBody = null; } });
  step('room people', () => { for (const p of net.players.values()) if (p.avatar) { step('avatar', () => p.avatar.dispose()); p.avatar = null; } net.makeAvatar = null; });
  step('room', () => { if (window.ronnieMP && window.ronnieMP.net === net) { for (const k of Object.keys(net.on)) if (!(k in NET_ON0)) delete net.on[k]; Object.assign(net.on, NET_ON0); } });
  step('voice chat', () => { if (window.__voice) window.__voice.dispose(); });
  step('music', () => music.dispose());
  step('tvs', () => { if (tvs && tvs.el) { tvs.el.pause(); tvs.el.removeAttribute('src'); } });
  step('map', () => { if (roamMap) { roamMap.dispose(); roamMap = null; } });
  step('sound', () => { stopLocoMusic(); bossMusic(false); weatherSound({}); setMuffle(0); setHush(false); setRush(false); setPitchScale(1); setMuted(false); stopAmbience(); endAmbience(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} });
  step('services', () => { juice.reset(); quality.detach(); stopNarrator(); stopRonnie(); haptics.hook(null, null); if (haptics.hookShake) haptics.hookShake(null); Character.onBlink = null; Character.crowd = null; Gait.onLand = null;
    Character.hearers = null; FLOOR.at = null; MPSync.cur = null; resetYou(); offFaceLoad(faceLanded); xrRestore(GAME.xr); GAME.xr = null; forgetWorld(); sightReset(); voicesReset(); if (!stays) forgetSigns(); bubbleReset(); handsOver(); foodOver(); fpArms.release(); warmGone(scene, camera); warmGone(scene, menuCam); kitDrop(); letGoWalls(); });
  // (the level and everything else this game drew, let go of on the graphics chip; then the world taken apart, so
  // nothing that still looks at it (a cache, a list) finds it in one piece)
  step('graphics', () => { const mine = [banner, director.receipt, menuCam, thirdCam];
    if (stays) { weather.end(); const out = putBack(W.P, W.from); if (race) { race.forget(out); for (const t of race.rts()) W.rts.add(t); } const place = placeOwn(W); window.__lastScene = new WeakRef(player.rig); window.__lastFree = freeGame([...out, camera, ...mine], [...renderer.__rtUsed].filter(rt => !W.rts.has(rt)), renderer, { stays: place }); takeApart([...out, camera, ...mine]); renderer.renderLists.dispose(); }
    else letPlaceGo(W, [camera, ...mine], [...renderer.__rtUsed]);
    renderer.__rtUsed.clear(); if (stays) for (const rt of W.rts) renderer.__rtUsed.add(rt); });
  step('canvas', () => { renderer.domElement.style.display = 'none'; });
  step('place', () => { if (!stays && room.drop) room.drop(); });
  step('page', () => { window.__lastLife = window.__life.end(); });
  GAME.exit = null; GAME.busy = false; hurry(false); window.__gameOn = false; if (stays) { W.kit = race; keepPlace(W); }
  step('menu', () => { if (window.__menuBack) window.__menuBack(to, o); });
  if (GAME.left) GAME.left();
  GAME.clear = sweepUp(300);      // (once this one's really over: nothing above still has hold of it)
  return true;
}
GAME.exit = exitGame;
if (heldNet) heldNet.release();
if (GAME.pending) { const [to, o] = GAME.pending; GAME.pending = null; exitGame(to, o); }
}      // (runGame)

// (what's not been sent to the graphics chip yet: runGame's warmUpload, and a place put up from the menus, upAhead. stop(): is it over?)
const UPLOAD_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); UPLOAD_MAT.userData.keep = true;
async function sendFresh({ scene, uploaded, sentPic }, camera, stop, how = null) {      // (how: smaller turns, each one finished before the next; trolley/index.js)
  // (of the people, only who's in view: the rest go up as each is first seen, as they always did. All of them at once was 45MB more on the
  // chip behind the loading screen, some of them never met: tests/quickmem.test.mjs)
  camera.updateMatrixWorld(); const see = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const fresh = new Set(); scene.traverseVisible(o => { if (o.geometry && o.material && !uploaded.has(o) && !(o.isSkinnedMesh && o.frustumCulled && !see.intersectsObject(o))) fresh.add(o); });
  try { await drawInTurns(renderer, scene, camera, { only: fresh, all: true, dot: true, mat: UPLOAD_MAT, gone: stop, ...how }); if (stop()) return; } catch (e) { console.warn('warm', e); }
  // (the pictures: what the stand-in doesn't send. Those of everything it drew, as before)
  const pics = new Map(), pic = (t, o) => { if (!t || !t.isTexture || t.isRenderTargetTexture || t.isVideoTexture || !(t.version > 0) || sentPic.get(t) === t.version) return; const l = pics.get(t); if (l) l.push(o); else pics.set(t, [o]); };
  try { for (const o of fresh) { uploaded.add(o); for (const m of [].concat(o.material || [])) if (m) { for (const k in m) pic(m[k], o); if (m.uniforms) for (const k in m.uniforms) pic(m.uniforms[k] && m.uniforms[k].value, o); } } }
  catch (e) { console.warn('warm pictures', e); }
  // (still on something in the world? Asked again after every wait: Search & Destroy clears the food away as it starts, and throws its pictures
  // away (foods.js restFood), while these are being sent. The food's, still on the list, went up all the same, for nobody, and nothing was left to
  // let go of them: up to 78MB on the chip in a Search & Destroy after a game with food, tests/sndpics.test.mjs)
  const has = (m, t) => { for (const k in m) if (m[k] === t) return true; if (m.uniforms) for (const k in m.uniforms) if (m.uniforms[k] && m.uniforms[k].value === t) return true; return false; };
  const worn = (t, by) => by.some(o => { let r = o; while (r.parent) r = r.parent; return r === scene && [].concat(o.material || []).some(m => m && has(m, t)); });
  for (const [t, by] of pics) { if (late()) await breath(); if (stop() || window.__glLost) return; if (!t.image || t.image.complete === false) continue;
    // (a big one goes up once the chip's done with what it's been given: sent on top of that, the page stood waiting in the sending, 1.2 to 1.8 s for one 1024 picture)
    if ((t.image.width || 0) * (t.image.height || 0) > 250000) { await settled(renderer, 4000); if (stop() || window.__glLost) return; }
    if (!worn(t, by)) { for (const o of by) uploaded.delete(o); continue; }      // (put back later: sent then)
    try { renderer.initTexture(t); sentPic.set(t, t.version); } catch (e) { console.warn('warm picture', e); } }
}
// the window's size now, and the renderer's settings as a new game expects them (the last game's place can
// have changed them: its sun's shadows, the weather's exposure, the quality's picture)
function asNew() {
renderer.setPixelRatio(quality.pixelRatio()); renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = true;
renderer.localClippingEnabled = false; renderer.clippingPlanes = []; renderer.autoClear = true; renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(null);
}

// ---------------- THE PLACE, MADE: everything the game's played in, before anybody or anything of the game is put in it. One can be kept from one game to the next (keepPlace, above runGame)
const BUILD = { bedroom: buildRoom, pub: buildPub, shop: buildSupermarket, restaurant: buildRestaurant, garden: buildGarden, grid: buildGrid,
  cage: (s) => getJs('levels/cage.js').then(m => m.buildCage(s)).catch(e => { console.warn('cage', e && e.message); return buildGrid(s); }),      // (KICK ABOUT's cage: fetched only by a game that's in it)
  bowl: (s) => getJs('levels/bowl.js').then(m => m.buildBowl(s, m.first(window.ronnieMP && window.ronnieMP.net && window.ronnieMP.net.connected ? roomNum('sbar') : -1))).catch(e => { console.warn('bowl', e && e.message); return buildGrid(s); }) };      // (ROCKET LEAGUE's bowl: the same)
const readyFor = ({ place }) => !!BUILD[place] && NEW_ITEMS;      // (a place's shapes are the same at every quality; they were saved with the new objects in)
// (off: put up from the menus (upAhead): is it still wanted? From its file or not at all, and what it's let go of by is what's in it: the lobby goes on making things of its own meanwhile)
async function makePlace(place, off = null, race = false) {
const go = (scene) => { if (off && off()) { warmGone(scene); lightGone(scene); freeGame([scene], [], renderer, { place: () => false, only: true }); takeApart([scene]); throw new Error(UNWANTED); } }, NONE = { geo: 0, mat: 0, tex: 0 };
const t0 = performance.now(), scene = new THREE.Scene();
scene.background = new THREE.Color(0x9db7ff);
drawLater(true); if (quality.PHONE) openKept(); if (!off) try { window.__howto && window.__howto.dropCache && window.__howto.dropCache(); } catch (e) {}      // (the level's signs drawn as they're needed, and the menu's place pictures let go: not held at the peak of the build (textures.js, howto.js))
if (place !== 'shop') dropNow(forgetProducts());      // (Lidl's sheet of products, kept for the next game there: not while we're somewhere else)
const since = off ? NONE : markGame(), from = new THREE.Object3D().id, rts0 = new Set(renderer.__rtUsed);      // (what this game's level makes from here on is its own: memory.js freeGame lets it go when the game ends)
// THE LEVEL'S MADE A STEP AT A TIME (breath.js): the page draws, and hears you, between one step and the next, all the way
// down to the food
// (saved ready made: its shapes come from its file, everything else about it is made as ever, readymade.js; or all of it's made, in a scene of its own)
performance.mark('place: begun'); dryFor(BUILD[place] ? place : 'bedroom'); let room = null; if (race) scene.userData.race = true;      // (RACE A MATE lights Lidl itself: js/levels/roomlight.js keeps out of it)
 if (race && place === 'shop') await getJs('levels/packaging.js').then(m => m.atlasAhead(late, breath)).catch(e => console.warn('trolley', e));
 if (readyFor({ place })) { try { room = await putUp(place, BUILD[place], scene, off); } catch (e) { if (!off) console.warn('ready made', e); } if (!room && off) { drawLater(false); go(scene); throw new Error(UNWANTED); } if (!room) { takeApart([scene]); await takeOn(); } }
if (!room) room = await (BUILD[place] || buildRoom)(scene); if (late()) await breath();
performance.mark('place: made'); const tvShows = new TVShows(scene, room);      // (the tellies show programmes: before the signs are packed, so their screens stay their own)
{ const was = REVIVED.blank, bad = revive(renderer, scene), n = REVIVED.blank - was, msg = n && `memory: wanted again after its game (${GAME.was || '?'}, then ${place}), ${n} of them, ${bad ? 'started again' : 'made do'}: ${REVIVED.last}`; if (bad) throw new Error(msg); if (n) try { window.__crashNote && window.__crashNote(msg, { where: 'memory' }); } catch (e) {} } GAME.was = place;      // (something a cache kept from the last game on this page that went with it: reported, and shown soft or flat if it can be, or else the page starts again behind the loading screen, where there was no last game (the catch above). memory.js)
await atlasSigns(scene, { onSheet: async (t) => await uploadSmall(renderer, t) || (quality.PHONE && waitsForBlocks(t)) || uploadNow(renderer, t), stop: off }); restSqueezer(renderer); restKept(); drawLater(false); go(scene); if (late()) await breath(); mergeMaterialGroups(scene); if (race) await getJs('trolley/open.js').then(m => m.openUp(scene, room)).catch(e => console.warn('trolley', e));      // (RACE A MATE's ways through, cut in this one only: js/trolley/open.js)
      // (fewer draws, same picture: see perf.js. Each sheet goes to the chip as it's made: memory.js)
performance.mark('place: signs'); const learnShader = learnShaders(renderer, scene);
const levelMeshes = []; scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) levelMeshes.push(o); });      // (the level itself: see memory.js. Not a model that's landed while it was being made: the table tennis player's hand)
go(scene); await packLevel(levelMeshes); await cutBlocks(levelMeshes); letOff(); releaseLevelGeometry(levelMeshes, Infinity); noteLevelTextures(levelMeshes); uploadShaderPics(renderer, levelMeshes);      // (each piece's spare copy goes the moment it's first sent to the graphics chip: the peak while loading is what phones close a page for)
performance.mark('place: packed'); go(scene); const weather = await setupWeather({ renderer, scene, room, place: BUILD[place] ? place : 'bedroom' }); weather.onSky(weaponSky);      // WEATHER + DAY/NIGHT (weather.js): its map of the level, sky, rain; weather.update(dt) each frame
room.plan = ['pub', 'shop', 'garden'].includes(place) ? await buildPlan(renderer, scene, room).catch(e => { console.warn('map', e); return null; }) : null;      // (THE MAP: the level from above, made now while it's empty: minimap.js)
performance.mark('place: map'); go(scene); room.placeId = BUILD[place] ? place : 'bedroom';
room.start = room.start || { x: 0.05, z: 0.45, yaw: 0 };
// Tommy turns up a few metres from where you start
if (room.big) room.tommySpots.sort((a, b) => Math.abs(Math.hypot(a.x - room.start.x, a.y - room.start.z) - 3) - Math.abs(Math.hypot(b.x - room.start.x, b.y - room.start.z) - 3));
const W = { place, race, kit: null, also: [], scene, room, tvShows, weather, learnShader, levelMeshes, since, from, rts0, tier: quality.buildTier(), P: null, rts: null, top: off ? NONE : null, squeezed: false, uploaded: new WeakSet(), sentPic: new WeakMap() }; W.ms = performance.now() - t0; return W;
}

// the renderer's VR parts (the session's events, the controllers and hands) outlast a game: what one hangs on them
// (listeners, models) comes off again when it ends, or the old game is held by them, and the next one hears its events
function xrParts(r) { const a = [r.xr]; for (let i = 0; i < 2; i++) a.push(r.xr.getController(i), r.xr.getControllerGrip(i), r.xr.getHand(i)); return a; }
function xrSnap(r) { return xrParts(r).map(o => ({ o, L: Object.fromEntries(Object.entries(o._listeners || {}).map(([k, v]) => [k, v.slice()])), kids: o.children ? o.children.slice() : null })); }
function xrRestore(snap) { for (const { o, L, kids } of snap || []) { o._listeners = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.slice()]));
  if (kids) { for (const c of o.children.slice()) if (!kids.includes(c)) o.remove(c); if (o.parent) o.removeFromParent(); } } }
// THE RENDERER: made once, for the page's life (2.31.261). Made out here, not in runGame, so nothing of the first game is
// held by its hooks (a closure made inside runGame keeps that whole game alive)
function makeRenderer() {
let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: quality.antialias(), powerPreference: 'high-performance' }); }
catch (e) {
  const ls = document.getElementById('loadscreen');
  if (ls) { const t = ls.querySelector('.lst'), h = document.getElementById('ls-hint');
    if (t) t.textContent = 'NO 3D ON THIS BROWSER';
    if (h) h.textContent = "This browser can't show 3D right now. Try Chrome or Safari, switch on hardware acceleration in its settings, or close some tabs and restart it."; ls.classList.add('on', 'no3d'); }
  window.__crash && window.__crash('context', e, { where: 'no webgl' });
  e.no3d = true; throw e;
}
renderer.setPixelRatio(quality.pixelRatio());      // (HIGH: the screen's own, up to 1.75, as always)
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(1);
document.getElementById('app').appendChild(renderer.domElement);
blockDraws(renderer); renderer.__views = materialViews(renderer);      // (a material drawn two ways in a frame keeps a shader for each: matviews.js)
// (every picture drawn into off the screen (shadows, the map, mirrors...) is noted, so a game's own are let go of when it ends: exitGame)
renderer.__rtUsed = new Set(); { const srt = renderer.setRenderTarget.bind(renderer); renderer.setRenderTarget = (rt, a, b) => { if (rt) renderer.__rtUsed.add(rt); return srt(rt, a, b); }; }
// iPhones can take the graphics chip's memory back (the app in the background, or short of memory). three.js can't
// rebuild a whole level after that, so start the page again cleanly rather than leave a black or frozen screen
// While it's gone nothing is drawn at all: the 3D models' data was handed to the graphics card and let go of (to save a
// phone's memory), so a context that comes back empty can't be filled again, and every frame drawn then threw
window.__glLost = false;
// (the context is lost at once but its 'lost' event comes a moment later: a shader first used in between asked WebGL
// for its log, got null instead of text, and three.js threw "Cannot read properties of null (reading 'trim')")
{ const gl = renderer.getContext(); for (const f of ['getShaderInfoLog', 'getProgramInfoLog']) { const o = gl[f].bind(gl); gl[f] = (x) => o(x) ?? ''; } }
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); window.__glLost = true; console.warn('graphics context lost'); dropPlace('the graphics gone'); }, false);
renderer.domElement.addEventListener('webglcontextrestored', () => { window.__glLost = true;      // (a phone that dropped the graphics while the game was in the background: start again, back in your room, or the same place and game)
  // (in the menus, with no game on: not now. The next game's loading screen starts the page again behind it: menu.js)
  if (!GAME.busy) { window.__needReload = 'graphics'; return; }
  // (behind the loading screen, back into the room and its game, or this place and game on your own: menu.js __startAgain)
  try { const sel = window.__crashSel || {}, R = window.RS || {}, pl = (R.room && R.room.placeId) || sel.place, md = (R.director && R.director.fullMode) || sel.mode;
    if (pl && md && window.__startAgain && window.__startAgain(pl, md, 'graphics')) return; } catch (e) {}
  window.__noNavCount = (window.__noNavCount || 0) + 1;
  try { const n = window.ronnieMP && window.ronnieMP.net, sel = window.__crashSel || {}, R = window.RS || {};
    if (n && n.connected && n.code) { location.href = location.pathname + '?lobby=' + encodeURIComponent(n.code) + '&u=' + Date.now(); return; }
    const pl = (R.room && R.room.placeId) || sel.place, md = (R.director && R.director.fullMode) || sel.mode;
    if (pl && md) { location.href = (window.__gameUrl ? window.__gameUrl(pl, md) : location.pathname + '?go=1&place=' + encodeURIComponent(pl) + '&mode=' + encodeURIComponent(md)) + '&u=' + Date.now(); return; } } catch (e) {}      // (developer mode too: menu.js gameUrl)
  location.reload(); }, false);
return renderer;
}
