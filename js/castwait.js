// HOW LONG A GAME WAITS FOR ITS PEOPLE (main.js waitCast). Not by the clock on the wall: a page held up drawing a level for half a minute
// thought nothing had come for half a minute, gave up, and Date Night opened with eleven people nobody could see (GitHub, 2026-12-22). And
// a dozen models coming down together on a slow line all land at the end, so "nobody new for 25 seconds" is no sign of being stuck either.
// So: the page's own time (a look every half second, never counted as more than one), and any sign of life counts, a piece of a download,
// one being unpacked. tests/castwait.test.mjs
//   look(now, stirs, busy) -> 'wait'; 'go' = start without them (only games that can: Free Roam and the like, Search & Destroy);
//   'again' = nothing's moving at all: ask for the stuck ones afresh (ragdoll.js unstick: a few goes, then a stand-in body)
export const QUIET = 25, MOST = 60;
export function patience({ keep = false, now = 0, stirs = 0 } = {}) {
  let last = now, seen = stirs, quiet = 0, all = 0;
  return { look(now, stirs, busy) { const s = Math.min(1, Math.max(0, (now - last) / 1000)); last = now; all += s;
    if (stirs !== seen || busy) { seen = stirs; quiet = 0; } else quiet += s;
    if (keep) { if (quiet < QUIET) return 'wait'; quiet = 0; return 'again'; }
    return quiet >= QUIET || all >= MOST ? 'go' : 'wait'; } };
}
