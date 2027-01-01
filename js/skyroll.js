// THE SKY FOR A GAME (the owner, 2027-01-01: "I just want it random so it's either sunny, night time, rainy, etc you shouldn't be able to change it").
// Rolled once as a game starts, by whoever's hosting, and the same for everybody in it till it's over. Nothing on any screen picks it or changes it.
//   rollSky(rand)    -> a name out of SKIES, never either of the last two this page had. ?sky=rain in the address (tests, films) says which instead
//   SKIES[name]      { type: a kind of weather (js/weather.js WEATHERS), tod: the time of day it stays at (0 midnight, 0.5 midday), odds }
//   SKY              the one for the game that's coming: coming() rolls it (whoever's hosting), word() is what to tell somebody who turns up part way, hear(name) is what the host said with 'we're starting' (menu.js, 'setup'), take() hands it to the
//                    game as it starts (js/weather.js begin), null if nobody's said
//   pitchSky(name)   the same sky as 5-A-SIDE's cage has it: dusk or night, wet or dry
// A place with its own way of doing light (the football ground, the arenas, the race track) reads the same name and does its own version of it.
// No golden hour and no sunset (the owner, 2027-01-01: "Don't want that golden hour lighting on everything, the original was fine"): plain daylight's the usual one, and what anything unknown comes out as.
export const SKIES = {
  sunny: { type: 'clear', tod: 0.42, odds: 6 },         // high sun, short crisp shadows
  night: { type: 'clear', tod: 0.9, odds: 3 },          // moon and stars, every lamp on
  overcast: { type: 'overcast', tod: 0.5, odds: 1.5 },  // no sun: soft light, dark corners do the work
  rain: { type: 'rain', tod: 0.56, odds: 2 },
  wetnight: { type: 'rain', tod: 0.88, odds: 1.5 },     // lamps in the puddles
  storm: { type: 'storm', tod: 0.6, odds: 1 },
  fog: { type: 'fog', tod: 0.3, odds: 1 },
};
const KEY = 'rs_skies', names = Object.keys(SKIES);
const last = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((n) => SKIES[n]); } catch (e) { return []; } };
// (ok: only a sky it says yes to, for a game that can't have any but those)
export function rollSky(rand = Math.random, ok = null) {
  try { const q = new URLSearchParams(location.search).get('sky'); if (q && Object.hasOwn(SKIES, q)) return q; } catch (e) {}
  const was = last(), from = names.filter((n) => !was.includes(n) && (!ok || ok(n))); let k = rand() * from.reduce((a, n) => a + SKIES[n].odds, 0), got = from[from.length - 1];
  for (const n of from) { k -= SKIES[n].odds; if (k < 0) { got = n; break; } }
  try { sessionStorage.setItem(KEY, JSON.stringify([got, ...was].slice(0, 2))); } catch (e) {}
  return got;
}
// what came over the line from a host: one of ours, or the plain one
export const skyOf = (n) => (typeof n === 'string' && Object.hasOwn(SKIES, n) ? n : 'sunny');
let next = null;
export const isWet = (n) => { const t = SKIES[skyOf(n)].type; return t === 'rain' || t === 'storm'; };
export const SKY = { word: () => next || SKY.now() || SKY.coming(), coming: () => next || (next = rollSky()), hear: (n) => { next = n === undefined ? null : skyOf(n); }, take: () => { const n = next; next = null; return n; }, now: () => (typeof window !== 'undefined' && window.__weather ? window.__weather.skyName : null) };
export const pitchSky = (n) => { const s = SKIES[skyOf(n)]; return { dusk: s.tod > 0.24 && s.tod < 0.8, rain: s.type === 'rain' || s.type === 'storm' }; };
if (typeof window !== 'undefined') window.RSSky = SKY;      // (menu.js isn't a module)
