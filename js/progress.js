// WHAT YOU'VE DONE, FOR GOOD: what the gun camos (js/camos.js) and the trophies (js/trophies.js) are earned with. One small
// record per username. No pictures and no page in here.
//   the counting   only what the game itself saw happen: js/awards.js track (bites, tellies, fights...), and Search & Destroy's own
//                  news from the host of who killed who with what (js/snd.js: gunKill, gunBomb, gunRound), and how a game ended
//                  (gameDone, count). Never in developer mode or with fake players about (js/stats.js devLike). No number goes up by
//                  more in a game than a game can hold (KEYS, GUN_MAX)
//   the record     { n: { bites: 12, ... }, g: { ketchup: [kills, headshots, lives with two or more, rounds won with a kill in, bombs
//                  planted or defused, most in one life], ... }, w: { ketchup: 'stout' } (the camo on each gun), wt (when that was) }
//                  Nothing is saved about what's been unlocked: it's worked out from the numbers, so it can't be made up on its own,
//                  or lost
//   where it's kept  on the device at once (localStorage rs_rec, one for each account that's played on it, by its friends id), and,
//                  once the server takes it (its heartbeat says rec: 1), with your USERNAME: server/worker.js REC, beside PLAYER STATS.
//                  Two of them put together never lose anything: the higher number wins (merge). A server that doesn't know about it
//                  is never asked, and nobody's told. At a game's end, or a camo's put on, 45 seconds apart; else every five minutes
//   what's new     RSUI.notify, the 'trophy' class: at the top, clear of everything, and never while an attack's scene is on
// Tests: tests/trophies.test.mjs
import { devLike } from './stats.js';
import { TROPHIES, TIERS } from './trophies.js';

// each number: [the most it can ever be, the most in one game, 1: it's a best, not a total]. (server/worker.js REC has the same
// names and tops, and how fast each can go up: tests/trophies.test.mjs holds the two together)
export const KEYS = {
  bites: [1e6, 3000], combo: [500, 500, 1], size: [10, 10, 1], veg: [1e5, 500], drinks: [2e5, 800], tvs: [2e4, 100], tommy: [1e5, 500], walk: [5e7, 15000], squad: [1e5, 1],
  runpub: [1e5, 1], served: [5e5, 300], carded: [5e4, 60], fights: [5e4, 60], night: [5000, 5000, 1], sneak: [1e5, 400], raid: [1e5, 300], busted: [1e4, 10],
  ko: [5e4, 20], trolley: [200000, 200000, 1], score: [6000, 6000, 1], eatw: [1e5, 1], impw: [1e5, 1], impi: [1e5, 1], jobs: [1e5, 40],
  hid: [5e4, 12], finds: [1e5, 60], phw: [1e5, 1], bossw: [1e5, 1], pl: [5e4, 20], df: [5e4, 20] };
export const GUN_MAX = [1e5, 1e5, 5e4, 5e4, 5e4, 20];
const TRACK = { bites: 'bites', combo: 'combo', size: 'size', veg: 'veg', drinks: 'drinks', tvs: 'tvs', tommy: 'tommy', walk: 'walk', served: 'served', carded: 'carded', fights: 'fights', ko: 'ko',
  dnSneak: 'sneak', dnRaid: 'raid', dnBusted: 'busted', sdPlants: 'pl', sdDefuses: 'df' };

// ---------------------------------------------------------------- THE GUNS. Six of the mates' camos on each, mixed so all sixteen
// are about, in the order they're earned; then SILVER (all six), GOLD (a harder set) and DARK MATTER (GOLD on all thirteen)
export const LADDER = {
  ketchup: ['stout', 'tall', 'eleven', 'cheese', 'bubbles', 'worm'], brown: ['jig', 'unbox', 'scrum', 'tail', 'lake', 'turkey'], mustard: ['tail', 'cabinet', 'rage', 'greens', 'eleven', 'chester'],
  cheese: ['cheese', 'bubbles', 'jig', 'turkey', 'unbox', 'scrum'], beans: ['scrum', 'lake', 'stout', 'worm', 'tall', 'cabinet'], monstor: ['greens', 'rage', 'worm', 'cabinet', 'chester', 'jig'],
  baguette: ['tall', 'turkey', 'greens', 'lake', 'scrum', 'bubbles'], sausage: ['lake', 'eleven', 'unbox', 'stout', 'tail', 'cheese'], gravy: ['cheese', 'greens', 'chester', 'jig', 'rage', 'tall'],
  scotch: ['unbox', 'cabinet', 'stout', 'worm', 'eleven', 'turkey'], rpg: ['rage', 'bubbles', 'tail', 'chester', 'lake', 'greens'], flamer: ['worm', 'chester', 'turkey', 'rage', 'scrum', 'tail'],
  xbow: ['eleven', 'stout', 'cabinet', 'unbox', 'jig', 'bubbles'] };
export const GUN_IDS = Object.keys(LADDER);
const METAL = ['silver', 'gold', 'darkmatter'];
export const camosOf = (gun) => [...(LADDER[gun] || []), ...METAL];
export const GUN_SAY = { ketchup: '9MM PISTOL', brown: 'MACHINE PISTOL', mustard: 'REVOLVER', cheese: 'SMG', beans: 'PUMP SHOTGUN', monstor: 'ASSAULT RIFLE', baguette: 'BATTLE RIFLE', sausage: 'SNIPER RIFLE',
  gravy: 'MINIGUN', scotch: 'GRENADE LAUNCHER', rpg: 'RPG-7', flamer: 'FLAMETHROWER', xbow: 'CROSSBOW' };      // (js/sndreal.js REAL's names, here so the menus needn't fetch the guns: the test holds them together)
// (the slow and the awkward ones ask for a bit less. The two that go bang can't hit anybody in the head)
const SOFT = { scotch: 0.6, rpg: 0.6, xbow: 0.7, flamer: 0.7, sausage: 0.8, gravy: 0.8, mustard: 0.8 }, BANG = { scotch: 1, rpg: 1 };
const K = 0, H = 1, D = 2, R = 3, B = 4, L = 5;
const SAY = [(n) => `Get ${n} kills`, (n) => `Get ${n} headshots`, (n) => `Two kills in one life, ${n} times`, (n) => `Win ${n} rounds you get a kill in`, (n) => `Plant or defuse ${n} times with it out`, (n) => `${n} kills in one life`];
// (the first one comes inside a game or two; the mates' six in an evening or two on one gun; GOLD on all thirteen takes weeks)
const tasksOf = (gun) => { const s = SOFT[gun] || 1, n = (x) => Math.max(1, Math.round(x * s)), bang = BANG[gun];
  return { six: [[K, 3], [K, n(15)], bang ? [R, 3] : [H, n(6)], [D, n(5)], [R, n(10)], [B, 3]], gold: [[K, n(100)], bang ? [R, 20] : [H, n(35)], [L, bang ? 3 : 4]] }; };
const TASKS = Object.fromEntries(GUN_IDS.map(g => [g, tasksOf(g)]));

const num = (v, top) => (Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), top) : 0);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), CAMO_RE = /^[a-z]{2,12}$/;
const blank = () => ({ n: {}, g: {}, w: {}, wt: 0 });
// anything that says it's a record (off this device, or the server's) -> one that is
export function clean(r) {
  const o = blank(); if (!r || typeof r !== 'object') return o;
  for (const k in KEYS) { const v = num(r.n && r.n[k], KEYS[k][0]); if (v) o.n[k] = v; }
  for (const g of GUN_IDS) { const a = r.g && r.g[g]; if (!Array.isArray(a)) continue; const b = GUN_MAX.map((m, i) => num(a[i], m)); if (b.some(Boolean)) o.g[g] = b; }
  if (r.w && typeof r.w === 'object') for (const g of GUN_IDS) if (own(r.w, g) && CAMO_RE.test(r.w[g])) o.w[g] = r.w[g];
  o.wt = num(r.wt, 9e15); return o;
}
// two put together: the higher of every number, and the camos put on last
export function merge(a, b) {
  const o = clean(a), q = clean(b); for (const k in q.n) if (q.n[k] > (o.n[k] || 0)) o.n[k] = q.n[k];
  for (const g in q.g) o.g[g] = o.g[g] ? o.g[g].map((v, i) => Math.max(v, q.g[g][i])) : q.g[g];
  if (q.wt > o.wt) { o.w = q.w; o.wt = q.wt; } return o;
}

// ---------------------------------------------------------------- what a record has earned
const gunNums = (r, g) => r.g[g] || [0, 0, 0, 0, 0, 0], did = (a, [i, n]) => a[i] >= n;
const sixOf = (r, g) => TASKS[g].six.filter(t => did(gunNums(r, g), t)).length, goldOn = (r, g) => sixOf(r, g) === 6 && TASKS[g].gold.every(t => did(gunNums(r, g), t));
const golds = (r) => GUN_IDS.filter(g => goldOn(r, g)).length;
// a camo on a gun: { got, list: [{ say, have, need }] }, or null if that gun hasn't one
export function camoState(gun, id, r = rec()) {
  if (!own(LADDER, gun)) return null; const T = TASKS[gun], a = gunNums(r, gun), line = ([i, n]) => ({ say: SAY[i](n), have: Math.min(n, a[i]), need: n }), i = LADDER[gun].indexOf(id), six = sixOf(r, gun);
  if (i >= 0) return { got: did(a, T.six[i]), list: [line(T.six[i])] };
  if (id === 'silver') return { got: six === 6, list: [{ say: "Get all six mates' camos", have: six, need: 6 }] };
  if (id === 'gold') return { got: goldOn(r, gun), list: [...(six < 6 ? [{ say: 'Get SILVER first', have: six, need: 6 }] : []), ...T.gold.map(line)] };
  if (id === 'darkmatter') { const n = golds(r); return { got: n === GUN_IDS.length, list: [{ say: `GOLD on all ${GUN_IDS.length} guns`, have: n, need: GUN_IDS.length }] }; }
  return null;
}
export const gunCount = (gun, r = rec()) => camosOf(gun).filter(id => camoState(gun, id, r).got).length;
// a trophy: { got, have, need }
function sums(r) {
  const A = Object.values(r.g), s = (i) => A.reduce((t, a) => t + a[i], 0), g = golds(r);
  return { kills: s(K), heads: s(H), life: Math.max(0, ...A.map(a => a[L])), camos: GUN_IDS.reduce((t, x) => t + sixOf(r, x), 0), golds: g, dark: g === GUN_IDS.length ? 1 : 0 };
}
export function trophies(r = rec()) {
  const S = sums(r); let all = 0; return TROPHIES.map(t => { const v = t.key === 'all' ? all : own(S, t.key) ? S[t.key] : r.n[t.key] || 0, got = v >= t.n; if (got) all++; return { ...t, got, have: Math.min(v, t.n), need: t.n }; });
}
// everything earned, as names: 'telly', 'ketchup:stout'
const earned = (r) => new Set([...trophies(r).filter(t => t.got).map(t => t.id), ...GUN_IDS.flatMap(g => camosOf(g).filter(id => camoState(g, id, r).got).map(id => g + ':' + id))]);

// ---------------------------------------------------------------- the record on this device
const KEY = 'rs_rec'; let store = null, me = null, has = null, ver = 0, dirty = false, savedAt = 0;
const idNow = () => { try { const c = localStorage.getItem('rs_fcode') || ''; return /^[A-Z0-9]{6}$/.test(c) ? c : ''; } catch (e) { return ''; } };
function load() {
  if (!store) { store = { v: 1, by: {} }; try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1 && j.by && typeof j.by === 'object') for (const k of Object.keys(j.by).slice(0, 6)) if (/^([A-Z0-9]{6})?$/.test(k)) store.by[k] = clean(j.by[k]); } catch (e) {} }
  const id = idNow(); if (id === me && has) return;
  // (played before this phone had an account: what was done is the first one's)
  if (id && store.by['']) { store.by[id] = merge(store.by[id], store.by['']); delete store.by['']; dirty = true; }
  if (!store.by[id]) store.by[id] = blank(); me = id; has = earned(store.by[id]); ver++; pushed = '';
}
export function rec() { load(); return store.by[me]; }
export const version = () => { load(); return ver; };
function save() { dirty = false; savedAt = performance.now(); try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
// the numbers have changed: anything new earned? (quiet: they came from the server, already earned on another phone)
function changed(quiet) {
  ver++; dirty = true; const now = earned(store.by[me]), fresh = [...now].filter(x => !has.has(x)); has = now;
  if (fresh.length && !quiet) { tell(fresh); try { const l = [...new Set([...news(), ...fresh])].slice(-80); localStorage.setItem('rs_recnew', JSON.stringify(l)); } catch (e) {} }
  if (quiet || fresh.length || performance.now() - savedAt > 5000) save(); dispatchEvent(new Event('rs-rec'));
}
// (what's been got and not looked at yet: the pages mark them NEW)
export function news() { try { const l = JSON.parse(localStorage.getItem('rs_recnew') || '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string') : []; } catch (e) { return []; } }
export function seen(f) { const l = news(), k = l.filter(x => !f(x)); if (k.length !== l.length) try { localStorage.setItem('rs_recnew', JSON.stringify(k)); } catch (e) {} }

// ---------------------------------------------------------------- the counting
let pend = {}, guns = {}, game = {}, last = 0, life = {};
export function newGame() { flush(); game = {}; life = {}; }      // (js/awards.js resetAwards: a game's starting)
export function count(k, n = 1) { if (!own(KEYS, k) || !(n > 0)) return; pend[k] = KEYS[k][2] ? Math.max(pend[k] || 0, n) : (pend[k] || 0) + n; if (k !== 'walk' && performance.now() - last > 1000) flush(); }
export const heard = (k, n) => { if (own(TRACK, k)) count(TRACK[k], n); };      // (from js/awards.js track)
const gun = (g) => (own(LADDER, g) ? guns[g] || (guns[g] = [0, 0, 0, 0, 0, 0]) : null);
// a kill of mine, by the host's word. rk: how many that is this round (there's one life in a round)
export function gunKill(g, hs, rk) { const a = gun(g); if (!a) return; if (!(rk > 1)) life = {}; const n = life[g] = (life[g] || 0) + 1; a[K]++; if (hs) a[H]++; if (n === 2) a[D]++; a[L] = Math.max(a[L], n); flush(); }
export function gunBomb(g) { const a = gun(g); if (a) { a[B]++; flush(); } }
export function gunRound(won) { if (won) for (const g in life) { const a = gun(g); if (a) a[R]++; } life = {}; flush(true); }
// a game that ends with the receipt (js/main.js gameOver), on every player's own device: d, the director
export function gameDone(d) {
  try {
    const m = String(d.fullMode || d.mode || ''), won = d.boss && d.boss.result && d.boss.result.won;
    if (m === 'everyone') count('squad'); else if (/^runpub/.test(m)) { count('runpub'); if (d.runpub) count('night', d.runpub.money); } else if (m === 'boss') { if (won) count('bossw'); }
    else if (m === 'sweep') { if (d.sweep) count('trolley', d.sweep.total); } else if (/^bulkoff/.test(m)) count('score', d.stats && d.stats.bulk);
  } catch (e) { console.warn('progress', e); }
  flush(true); sync();
}
// what's waiting goes in the record, no more of anything than a game can hold
export function flush(now) {
  last = performance.now(); const P = pend, G = guns; pend = {}; guns = {}; let any = false;
  if ((Object.keys(P).length || Object.keys(G).length) && !devLike()) {
    const r = rec();
    for (const k in P) { const [top, most, best] = KEYS[k]; if (best) { const v = num(P[k], Math.min(top, most)); if (v > (r.n[k] || 0)) { r.n[k] = v; any = true; } continue; }
      const v = num(P[k], Math.max(0, most - (game[k] || 0))); if (P[k] > v && P[k] - v < 1) pend[k] = P[k] - v; if (!v) continue; game[k] = (game[k] || 0) + v; r.n[k] = Math.min(top, (r.n[k] || 0) + v); any = true; }      // (part of a metre: kept for next time)
    for (const g in G) { const a = r.g[g] || (r.g[g] = [0, 0, 0, 0, 0, 0]); G[g].forEach((v, i) => { a[i] = Math.min(GUN_MAX[i], i === L ? Math.max(a[i], v) : a[i] + v); }); any = true; }
  }
  if (any) changed(); if (now && dirty) save();
}
addEventListener('pagehide', () => flush(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true); });

// ---------------------------------------------------------------- the camo on a gun
// (developer mode: every one of them's open, to look at)
export const camoGot = (gun, id) => { const s = camoState(gun, id); return !!s && (s.got || devLike()); };
let wornV = -1, worn = {};
export function camoWorn(gun) { load(); if (wornV !== ver) { wornV = ver; worn = {}; } if (!own(worn, gun)) { const id = rec().w[gun]; worn[gun] = id && camoGot(gun, id) ? id : null; } return worn[gun]; }
export function putOn(gun, id) { const r = rec(); if (!own(LADDER, gun) || (id && !camoGot(gun, id))) return false; if (id) r.w[gun] = id; else delete r.w[gun]; r.wt = Date.now(); ver++; save(); sync(); return true; }

// ---------------------------------------------------------------- said on the screen
const NAMES = {}; export const nameCamos = (list) => { for (const c of list) NAMES[c.id] = c.name; };      // (js/camos.js has their names)
function tell(L) {
  const U = window.RSUI; if (!U || !U.notify) return; const T = Object.fromEntries(TROPHIES.map(t => [t.id, t]));
  for (const x of L) { const [a, b] = x.split(':');
    if (b) U.notify(NAMES[b] || b.toUpperCase(), { cls: 'trophy', key: 'got:' + x, sub: `New camo: ${GUN_SAY[a]}. It's in the locker`, icon: 'target', tier: b === 'gold' ? 'g' : b === 'silver' ? 's' : b === 'darkmatter' ? 'd' : 'c' });
    else U.notify(T[a].name, { cls: 'trophy', key: 'got:' + x, sub: `${TIERS[T[a].tier]} TROPHY: ${T[a].how}`, icon: 'trophy', tier: T[a].tier, pri: T[a].tier === 'p' ? 1 : 0 }); }
}

// ---------------------------------------------------------------- the server: your record goes up and comes back put together with
// the one it has. Only with a username, only once it's said it takes them, and not more than once every 45 seconds
let pushed = '', busy = false, at = -1e9, againT = 0;
export async function sync(slow) {
  const F = window.RSFriends; if (!F || !F.api || !F.state || !F.state.rec || !F.state.me || !F.state.me.u || F.state.id !== idNow() || devLike()) return false;
  const r = rec(), mine = me, s = JSON.stringify([mine, r]); if (s === pushed) return true;
  const wait = (slow ? 300000 : 45000) - (performance.now() - at); if (slow && wait > 0) return false; if (busy || wait > 0) { if (!againT) againT = setTimeout(() => { againT = 0; sync(); }, Math.max(1000, wait)); return false; }
  busy = true; at = performance.now();
  try { const j = await F.api({ a: 'rec', r: { v: 1, ...r } }); if (!j || !j.ok || !j.r || me !== mine) return false; const m = merge(r, j.r), was = JSON.stringify(r); store.by[mine] = m; pushed = JSON.stringify([mine, clean(j.r)]); if (JSON.stringify(m) !== was) changed(true); return true; }
  catch (e) { return false; } finally { busy = false; }
}
addEventListener('rs-friends', () => { if (me !== null && idNow() !== me) { load(); dispatchEvent(new Event('rs-rec')); } sync(true); });
