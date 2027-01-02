// GIVING THE SCREEN A TURN WHILE A PLACE IS MADE (2.31.477). A place was built in one go: 14 s on an
// iPhone and 16-20 s on an iPad with the page stopped dead behind the loading screen (crash reports: "hang: game stopped
// for 14s"). Now the build is written as a list of small steps, and between them: if (late()) await breath();
//   late()    has the page been held for `slice` ms since its last turn? (costs a clock read)
//   breath()  let the browser draw, answer a touch, and hear the room; then carry on
// Keep a step between two of those as short as you can (a few tens of ms on a computer); tests/loadstops.test.mjs fails when
// any one stop goes over about a second.
// A message to ourselves, not a timer: timers are held to 4 ms each, and to a second in a page that's out of sight. Every
// eighth turn is a timer all the same, so a browser that serves messages first can't starve everything else.
// How long to work between two turns goes by what the last ones cost (2.31.486): a turn can take a slow machine far longer
// than the 24 ms of work it came after, and a place took 6 minutes and more to make in 5,000 turns (two games on one
// GitHub machine; live's took 3 to 4 in one go). So, behind a game's loading screen (hurry:
// main.js): three times what a turn costs, never under SLICE, never over MOST, or than the turn itself where a turn's longer than that (a page whose turns take 2 s
// is as good as stopped already, and at 250 ms a go it'd be all day), a second at most. A place put up behind the lobby (behind: main.js upAhead): as long as a turn
// costs, so half of it's still theirs. Anywhere else (the menus): SLICE.
const SLICE = 24, MOST = 250;
let since = 0, n = 0, wait = null, slice = SLICE, quick = false, half = false;
export const hurry = (on) => { quick = on; slice = SLICE; };
export const behind = (on) => { half = on; if (!quick) slice = SLICE; };
const port = typeof MessageChannel !== 'undefined' ? (() => { const c = new MessageChannel(); c.port1.onmessage = () => { const w = wait; wait = null; if (w) for (const r of w) r(); }; return c.port2; })() : null;
// (how long there is to work between two turns, once turns are dear: 0 while they're cheap. For whoever cuts its own work up: astc.js)
export const dear = () => slice > SLICE * 1.7 ? slice : 0;
export const late = () => performance.now() - since > slice;
// SOMEBODY'S WALKING UP on the squad page (js/lobby3d.js says goFirst('a walk-up')): what's being got ready behind it, a place or their garage, waits till they've done. Two and a half
// seconds (eight at the most, on a machine that slow); another pick, leaving the page and PLAY all end it there and then. null: nobody is
export const aside = (mine = true) => (mine && !quick && FIRST[WALK]) || null;
export const asideHere = () => aside(half);
// (holdFor: PLAY's been tapped with a place half made behind it. Nothing more of it till what the tap's for is on the screen: RACE A MATE's first page, js/menu.js go. A second and a half at most)
let held = null; export const holdFor = (p) => { const q = held = Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, 1500))]).then(() => { if (held === q) held = null; }); return q; };
export function breath() {
  if (typeof window !== 'undefined') window.__turns = (window.__turns || 0) + 1;      // (work being got on with: menu.js, the watch on a load after the phone closed it)
  if (typeof window !== 'undefined' && window.__noBreath) return Promise.resolve();      // (a test comparing the build with itself: nothing else gets in between)
  const t = performance.now(); const q = aside(half); if (q) return q.then(() => { since = performance.now(); });
  return new Promise(r => { if (!port || ++n % 8 === 0) setTimeout(r, 0); else if (wait) wait.push(r); else { wait = [r]; port.postMessage(0); } }).then(() => { const cost = performance.now() - t; return held ? held.then(() => cost) : cost; }).then((cost) => { since = performance.now(); const most = Math.max(MOST, Math.min(1000, cost)); if (quick) slice = Math.min(most, Math.max(SLICE, slice * 0.8, cost * 3)); else if (half) slice = Math.min(most, Math.max(SLICE, slice * 0.8, cost)); });
}
// something long made with turns of its own in between: const turn = turns(); then await turn() between its steps (turn(true): one now, late or not; the first of all is).
// A turn can take a slow machine longer than the work it came after: so, twice what the last one cost, never under 50 ms, never over 120
export function turns() { let since = 0, slice = 50; return async (now = false) => { const t = performance.now(); if (!now && t - since <= slice) return; await breath(); since = performance.now(); slice = Math.min(120, Math.max(50, (since - t) * 2)); }; }
// a list gone through with turns in between
export async function each(list, f) { for (let i = 0; i < list.length; i++) { if (late()) await breath(); f(list[i], i); } }
// WHO'S FIRST ON THE TITLE: Ronnie, from his head's arrival to his first picture, then the food round him (ronnieHero.js). Everything else goes on downloading, but
// the food's models aren't unpacked till he's in (newitems.js), nor the squad's bodies till the food is too (ragdoll.js): he was made in one go once, and nothing else
// got a look in; made in turns, all of it took one between each two of his, and he came later.
// goFirst(who, most) says so and gives what to call when it's over (it's over after `most` ms anyway); await after(who, ...) waits for that.
// Before them comes who has the line, one lot after another: 'the title', 'the pages' (js/ahead.js).
// nobodyFirst(): a game's begun (main.js runGame), and nobody waits for him any more, him half made or not
const FIRST = {}, WALK = 'a walk-up';
export function goFirst(who, most = 4000) { let end; const p = new Promise(r => { end = () => { if (FIRST[who] === p) delete FIRST[who]; r(); }; }); p.end = end; if (FIRST[who]) FIRST[who].end(); FIRST[who] = p; setTimeout(end, most); return end; }
export const isFirst = (who) => !!FIRST[who];
export const isIn = (who) => { if (FIRST[who]) FIRST[who].end(); };      // (said from somewhere else than where it was begun)
export const nobodyFirst = () => { for (const who in FIRST) FIRST[who].end(); };
// (looked at again each time: one lot begun again as the last of the same name ends, a game picked on the menus and then played say, is waited for too)
export async function after(...who) { for (let w; (w = who.map(k => FIRST[k]).filter(Boolean)).length;) await Promise.all(w); }
// (a page opening on its title, which index.html knows before anything's loaded: these two are in the queue from the start. Their longest is a line that's stuck altogether)
if (typeof window !== 'undefined' && window.__straight === false) { goFirst('the title', 45000); goFirst('the pages', 90000); }
