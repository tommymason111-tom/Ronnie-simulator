// RIVALRIES: the game keeps count of who beats who ("Ben has knocked you out 14 times", the owner, 2026-12-28). Each
// player's own phone counts its own side, against each other real player, by their USERNAME identity (the friends id their
// game says in its "hi", friends.js fromHi), whoever they're playing as. Nobody without a username is counted, and nothing
// is in developer mode or with fake players about (stats.js devLike). Kept on the device (localStorage rs_rivals), the 60
// most recent. Nothing is sent: every mode already tells every phone who did what.
//   record(net, their id in the room, what) as it happens · endLine() one line for the end of a game, or '' ·
//   list() / line(id) for the pages that show them. No imports but stats.js: tests/rivals.test.mjs runs it in Node.
import { devLike } from './stats.js';

export const CAP = 60, TOP = 99999;
const STORE = 'rs_rivals', ID_RE = /^[A-HJ-NP-Z2-9]{6}$/, UN_RE = /^[A-Za-z0-9_]{3,16}$/;      // (friends.js's own)
// [yours, theirs, what it's called, when they've done it to you, when you've done it to them]
export const KINDS = [
  ['ko', 'kod', 'Knock-outs', (u, n) => `${u} has knocked you out ${n} times`, (u, n) => `That's ${n} times you've put ${u} on the floor`],
  ['sdk', 'sdd', 'Search & Destroy', (u, n) => `${u} has shot you ${n} times. Move about a bit`, (u, n) => `${n} kills on ${u}. It's a bit much now`],
  ['phc', 'phd', 'Prop Hunt', (u, n) => `${u} has found you ${n} times. Worst pint ever`, (u, n) => `You've found ${u} ${n} times. Hides like a bus`],
  ['imk', 'imd', 'Imposter kills', (u, n) => `${u} has done you in ${n} times`, (u, n) => `You've done ${u} in ${n} times. No witnesses`],
  ['imv', 'imvd', 'Imposter votes', (u, n) => `${u} has voted you out ${n} times. Personal`, (u, n) => `You've voted ${u} out ${n} times. On a hunch`],
  ['fvw', 'fvl', 'Kick About', (u, n) => `${u} has beaten you ${n} times at Kick About`, (u, n) => `You've beaten ${u} ${n} times at Kick About`],
  ['rlw', 'rll', 'Rocket League', (u, n) => `${u} has beaten you ${n} times in the cars`, (u, n) => `${n} wins over ${u} in the cars. Take the bus, mate`],
  ['trw', 'trl', 'Trolley Racing', (u, n) => `${u} has beaten you ${n} times in the trolleys`, (u, n) => `You've beaten ${u} ${n} times in the trolleys. Mind the tins`],
  ['bow', 'bol', 'Boss fights', (u, n) => `${u} has beaten you ${n} times in the boss fight`, (u, n) => `You've beaten ${u} ${n} times in the boss fight. Giant or not`],
  ['eow', 'eol', 'Eat-offs', (u, n) => `${u} has out-eaten you ${n} times`, (u, n) => `You've out-eaten ${u} ${n} times. Big unit`],
];
export const KEYS = KINDS.flatMap(k => [k[0], k[1]]);

const num = (v) => (Number.isFinite(v) && v > 0 ? Math.min(TOP, Math.floor(v)) : 0);
function load() {
  let a; try { a = JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (e) { a = []; }
  return (Array.isArray(a) ? a : []).filter(r => r && ID_RE.test(r.id) && UN_RE.test(r.u) && r.c && typeof r.c === 'object')
    .map(r => ({ id: r.id, u: r.u, at: num(r.at), c: Object.fromEntries(KEYS.filter(k => num(r.c[k])).map(k => [k, num(r.c[k])])) })).slice(0, CAP);
}
const save = (a) => { try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {} };
export const totals = (r) => ({ you: KINDS.reduce((s, k) => s + (r.c[k[0]] || 0), 0), them: KINDS.reduce((s, k) => s + (r.c[k[1]] || 0), 0) });
// the ones there's most history with first
export const list = () => load().map(r => ({ ...r, ...totals(r) })).sort((a, b) => (b.you + b.them) - (a.you + a.them) || b.at - a.at);
export const one = (id) => list().find(r => r.id === id) || null;

// ---------------------------------------------------------------- this game
let now = new Map(), said = null;      // (friends id -> the keys that went up this game; the end's line, once it's been picked)
const lastAt = new Map();      // (the same thing from the same person twice in a moment is one: two messages, or somebody's game sending a flood)
export function newGame() { now = new Map(); said = null; lastAt.clear(); }

// net: the room; id: their id in it; key: one of KEYS
export function record(net, id, key) {
  if (!net || !KEYS.includes(key) || devLike()) return false;
  let p = net.players && net.players.get(id); if (!p && net.players) for (const x of net.players.values()) if (String(x.id) === String(id)) { p = x; break; }
  if (!p || typeof p.fc !== 'string' || typeof p.fu !== 'string' || !ID_RE.test(p.fc) || !UN_RE.test(p.fu)) return false;
  const F = typeof window !== 'undefined' && window.RSFriends; if (F && F.code && F.code() === p.fc) return false;      // (you, on another device)
  const t = Date.now(), seen = p.fc + key; if (t - (lastAt.get(seen) || 0) < 3000) return false; lastAt.set(seen, t);
  const a = load(), r = a.find(x => x.id === p.fc) || { id: p.fc, c: {} };
  r.u = p.fu; r.at = t; r.c[key] = Math.min(TOP, (r.c[key] || 0) + 1);
  save([r, ...a.filter(x => x !== r)].sort((x, y) => y.at - x.at).slice(0, CAP));      // (the longest since, out)
  let g = now.get(r.id); if (!g) now.set(r.id, g = new Set()); g.add(key); said = null;
  return true;
}

// one line for the end of this game, when something in it is worth saying; else ''
export function endLine() {
  if (said !== null) return said;
  let best = 0, line = ''; const say = (w, s) => { if (w > best) { best = w; line = s; } };
  const all = load();
  for (const [id, keys] of now) {
    const r = all.find(x => x.id === id); if (!r) continue;
    const u = r.u, T = totals(r);
    for (const [mine, theirs, , onYou, onThem] of KINDS) {
      const a = r.c[mine] || 0, b = r.c[theirs] || 0;
      if (keys.has(mine)) {
        if (a === 1 && b >= 3) say(1000 + b, `You've finally got one back on ${u}`);
        else if (a === b && a >= 3) say(900 + a, `All square with ${u} again: ${a} each`);
        else if (a === b + 1 && b >= 2) say(800 + a, `You've gone ahead of ${u}. Don't mention it`);
        else if (a - b >= 5) say(300 + a, `${u} is starting to take it personally`);
        else if (a >= 3) say(100 + a, onThem(u, a));
      }
      if (keys.has(theirs)) {
        if (b === a + 1 && a >= 2) say(700 + b, `${u}'s gone ahead of you. Unacceptable`);
        else if (b >= 10 && b % 5 === 0) say(600 + b, `${b} times now. ${u} owes you a pint`);
        else if (b >= 3) say(200 + b, onYou(u, b));
      }
    }
    if (T.you + T.them >= 25 && keys.size) say(50, `${u} and you: ${T.you}-${T.them}. Get a room`);
  }
  return (said = line);
}
if (typeof window !== 'undefined') window.RSRivals = { list, one, record, endLine, newGame, KINDS };
