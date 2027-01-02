// KICK ABOUT: YOUR TEAM'S KIT, the facts (no three.js and no page in here, so it runs in Node: tests/fiveskit.test.mjs). A kit is { n: the team's name, c: [main, second,
// trim] (numbers into COLS), p: the pattern (PATS), s: the badge's shape (SHAPES), i: the picture on it (PICS) }. The shirt itself is js/fives/kit.js, the page it's
// made on js/fives/kitpage.js, and who wears whose is js/fives/index.js kits(). Everything's drawn by us: no real club, no real sponsor.
//   pack / unpack   how it's kept (localStorage rs_fkit) and sent between phones: [name, main, second, trim, pattern, shape, picture]. Whatever comes back
//                   from unpack is safe to draw, or it's null: seven things, whole numbers that are in the lists, the name plain letters and cut to length
//   settle(a, b)    two sides that are too alike: the second one changes (swapped round, then its trim, then a plain spare). The same answer on every phone
//   brights(a, b)   each side's colour for words and dots on a dark ground: light enough to read, and never the same as the other side's
export const COLS = [['TANGERINE', '#ff7a0a'], ['SKY', '#12a5ff'], ['KETCHUP', '#d8202a'], ['CLARET', '#7a1734'], ['MUSTARD', '#f2b705'], ['MUSHY PEA', '#8fce2e'], ['LETTUCE', '#1f8a3b'], ['MINT SAUCE', '#0c6b62'],
  ['BLUEBERRY', '#2546d6'], ['MIDNIGHT', '#17235c'], ['BEETROOT', '#6d2a8f'], ['CANDY FLOSS', '#ff7eb6'], ['GRAVY', '#6b3f1d'], ['TIN FOIL', '#a9b1be'], ['MAYO', '#f7f5ee'], ['BURNT TOAST', '#1d1e25']];
// (how much of the shirt's the second colour goes with each: settle() weighs them by it)
export const PATS = [['PLAIN', 0], ['STRIPES', 0.5], ['HOOPS', 0.5], ['HALVES', 0.5], ['SASH', 0.2], ['CHECKS', 0.5], ['CHEST BAND', 0.2], ['SLEEVES', 0.22]];
const C = Object.fromEntries(COLS.map(([n], i) => [n, i])), P = Object.fromEntries(PATS.map(([n], i) => [n, i]));
export const NAME_MAX = 16;

// ---------------------------------------------------------------- the badge: a shape, and a picture in the middle of it (x, y, how big), all in a 64 by 64 box
export const SHAPES = [['SHIELD', 'M32 3l25 6v24c0 14-11 23-25 28C18 56 7 47 7 33V9z', 32, 30, 0.6], ['ROUND', 'M32 3a29 29 0 1 0 .1 0z', 32, 32, 0.64], ['DIAMOND', 'M32 2l29 30-29 30L3 32z', 32, 32, 0.5],
  ['BEER MAT', 'M13 5h38q8 0 8 8v38q0 8-8 8H13q-8 0-8-8V13q0-8 8-8z', 32, 32, 0.68], ['PENNANT', 'M4 5h56L32 62z', 32, 23, 0.5], ['NUT', 'M32 2l26 15v30L32 62 6 47V17z', 32, 32, 0.62]];
const INK = '#15162b';
// (each: its bits from the back, [where, colour, how thick its outline is if it isn't the usual, the outline's colour])
export const PICS = [
  ['PINT', [['M17 17h30l-4 41H21z', '#f7a91c'], ['M15 19c-3-7 4-12 9-9 4-6 13-5 15 0 6-3 12 3 9 9-2 5-7 5-9 2-3 4-8 4-10 1-3 3-13 4-14-3z', '#fff9ea'], ['M26 28l2 22', '', 3, '#ffd98a']]],
  ['BURGER', [['M9 28C9 15 20 9 32 9s23 6 23 19z', '#e8a03f'], ['M6 30q5-4 52 0 2 5-4 6-5 5-9 0-5 5-10 0-5 5-10 0-5 5-9 0-10 1-10-6z', '#74c948'], ['M9 38h46v8H9z', '#6d3a1d'], ['M9 46h46q0 10-9 10H18q-9 0-9-10z', '#e8a03f'], ['M22 18l3-1M33 15h3M42 20l3 1', '', 3, '#fff0cc']]],
  ['PIE', [['M10 33h44l-6 21H16z', '#c3cad8'], ['M4 33q0-7 8-9Q17 12 32 12t20 12q8 2 8 9-2 5-8 4H12q-6 1-8-4z', '#e09a42'], ['M24 20l2 8M32 18v9M40 20l-2 8', '', 3, '#7b4415']]],
  ['CABIN', [['M12 29h40v26H12z', '#b0713a'], ['M12 38h40M12 47h40', '', 2, '#6e3f1b'], ['M25 36h14v19H25z', '#3c2413', 2.5], ['M32 7l29 23-5 6-24-19L8 36l-5-6z', '#5d3318'], ['M36 46h.1', '', 4, '#ffd45a']]],
  ['TROLLEY', [['M15 18h43l-6 24H21z', '#e3e9f3'], ['M25 18l3 24M36 18v24M47 18l-3 24M17 30h38', '', 2.4, '#7e8aa3'], ['M4 10h9l9 36h30', '', 5, INK], ['M4 10h9l9 36h30', '', 2.2, '#e23b34'], ['M26 50a4 4 0 1 0 .1 0zM47 50a4 4 0 1 0 .1 0z', '#3a4056']]],
  ['EGG', [['M11 35C5 23 17 11 29 15c8-8 25-3 25 9 9 6 6 20-4 22-5 11-19 12-25 5-9 2-16-6-14-16z', '#ffffff'], ['M33 24a9.500 9.500 0 1 0 .1 0z', '#ffb21a', 2], ['M29 30q1-3 4-3', '', 2.6, '#fff0b8']]],
  ['FISH', [['M5 32c9-17 30-19 41-5l13-9q-4 14 0 28l-13-9C35 51 14 49 5 32z', '#4cb8e0'], ['M24 22q6 10 0 20', '', 2.6, INK], ['M15 28h.1', '', 5, INK], ['M31 32q5-4 9 0', '', 2.6, '#c8f0ff']]],
  ['CHIPS', [['M17 12h7v24h-7zM25 7h7v28h-7zM33 10h7v26h-7zM41 14h6v22h-6z', '#ffd65c', 2.6], ['M12 28q20 9 40 0l-6 30H18z', '#e2382e'], ['M26 33l1 24M38 33l-1 24', '', 3.4, '#fff']]],
  ['MIC', [['M29 27l9 9L17 57q-5 3-9-1t-1-9z', '#454b66'], ['M42 7a14 14 0 1 0 .1 0z', '#d3d9e6'], ['M31 15l18 18M37 9l17 17M30 26L48 9M37 33l18-17', '', 2, '#7c869e'], ['M27 26l11 11', '', 5, '#ffc93d']]],
  ['PLASTER', [['M10 39L39 10q8-5 14 1t1 14L25 54q-8 5-14-1t-1-14z', '#f3bc8e'], ['M24 31l9-9 9 9-9 9z', '#fff4e2', 2.5, '#a86c40'], ['M17 45h.1M24 50h.1M42 17h.1M48 24h.1', '', 4, '#a86c40']]],
  ['SAUSAGE', [['M9 25c4-5 12-3 13 3 4 9 15 10 22 4 6-5 14 0 13 7-2 7-14 14-25 13C16 51 5 38 9 25z', '#b9532b'], ['M18 36q6 8 15 9', '', 3, '#f09a68'], ['M40 4v11M46 4v11M52 4v11M40 15q6 5 12 0M46 18v16', '', 6, INK], ['M40 4v11M46 4v11M52 4v11M40 15q6 5 12 0M46 18v16', '', 2.6, '#dfe5ef']]],
  ['PHONE', [['M19 4h26q5 0 5 5v46q0 5-5 5H19q-5 0-5-5V9q0-5 5-5z', '#2a2e4a'], ['M19 11h26v38H19z', '#ffe0ea', 0], ['M32 43C17 33 20 21 27 21q4 0 5 5 1-5 5-5c7 0 10 12-5 22z', '#ee3a6a', 2], ['M29 54.500h6', '', 2.6, '#c9d0e2']]],
  ['BALL', [['M32 5a27 27 0 1 0 .1 0z', '#ffffff'], ['M32 21l10 7-4 12H26l-4-12z', '#1d1e2c', 1], ['M32 21V6M42 28l15-4M38 40l9 13M26 40l-9 13M22 28L7 24', '', 3, '#1d1e2c'], ['M24 7l8 5 8-5zM57 22l-3 9 5 5zM7 22l3 9-5 5zM43 56l3-9 6 0zM21 56l-3-9-6 0z', '#1d1e2c', 0]]],
  ['CROWN', [['M7 49V17l13 13L32 9l12 21 13-13v32z', '#ffcb38'], ['M7 47h50v9H7z', '#e8a01c'], ['M20 51.500h.1M32 51.500h.1M44 51.500h.1', '', 5, '#e23b34']]],
  ['KEBAB', [['M32 3v58', '', 6, INK], ['M32 3v58', '', 2.6, '#cfd6e4'], ['M15 12h34l-9 40H24z', '#9a5226'], ['M17 21q15 5 30 0M19 31q13 5 26 0M22 41q10 4 20 0', '', 3, '#d58a4c']]],
  ['TEA', [['M44 24h6q8 0 8 9t-8 9h-6', '', 8, INK], ['M44 24h6q8 0 8 9t-8 9h-6', '', 3.4, '#fff'], ['M9 18h36v29q0 9-9 9H18q-9 0-9-9z', '#ffffff'], ['M9 18h36v7H9z', '#b4682f', 2], ['M20 12q-4-4 0-8M32 12q-4-4 0-8', '', 3, '#fff']]],
];
const I = Object.fromEntries(PICS.map(([n], i) => [n, i])), SH = Object.fromEntries(SHAPES.map(([n], i) => [n, i]));

// ---------------------------------------------------------------- the teams that are there already: RANDOM's, and the computer's
const K = (n, a, b, c, p, s, i) => ({ n, c: [C[a], C[b], C[c]], p: P[p], s: SH[s], i: I[i] });
export const READY = [
  K('GRAVY ROVERS', 'GRAVY', 'MUSTARD', 'MAYO', 'HOOPS', 'SHIELD', 'PIE'), K('SOGGY CHIPS UTD', 'MUSTARD', 'KETCHUP', 'MAYO', 'STRIPES', 'BEER MAT', 'CHIPS'), K('LAST ORDERS FC', 'BURNT TOAST', 'MUSTARD', 'MUSTARD', 'HALVES', 'ROUND', 'PINT'),
  K('WONKY TROLLEYS', 'TIN FOIL', 'KETCHUP', 'BURNT TOAST', 'SASH', 'NUT', 'TROLLEY'), K('CABIN FEVER', 'LETTUCE', 'GRAVY', 'MAYO', 'CHECKS', 'SHIELD', 'CABIN'), K('SALAD DODGERS', 'CANDY FLOSS', 'BURNT TOAST', 'MAYO', 'CHEST BAND', 'ROUND', 'BURGER'),
  K('FULL ENGLISH FC', 'MAYO', 'MUSTARD', 'KETCHUP', 'CHECKS', 'ROUND', 'EGG'), K('GONE FISHING FC', 'MINT SAUCE', 'SKY', 'MUSTARD', 'CHEST BAND', 'DIAMOND', 'FISH'), K('SECOND ALBUM FC', 'BEETROOT', 'BURNT TOAST', 'CANDY FLOSS', 'STRIPES', 'PENNANT', 'MIC'),
  K('KNEE TROUBLE', 'SKY', 'MAYO', 'MIDNIGHT', 'SLEEVES', 'BEER MAT', 'PLASTER'), K('THE SWIPE RIGHTS', 'CANDY FLOSS', 'MAYO', 'BEETROOT', 'HALVES', 'NUT', 'PHONE'), K('BIG BONED ROVERS', 'CLARET', 'TANGERINE', 'MAYO', 'SLEEVES', 'SHIELD', 'SAUSAGE'),
  K('KEBAB O\'CLOCK', 'TANGERINE', 'BURNT TOAST', 'MAYO', 'STRIPES', 'ROUND', 'KEBAB'), K('HALF TIME TEAS', 'MIDNIGHT', 'TANGERINE', 'MAYO', 'HOOPS', 'BEER MAT', 'TEA'), K('ALL THE GEAR', 'BLUEBERRY', 'MUSHY PEA', 'MAYO', 'SASH', 'DIAMOND', 'BALL'),
  K('ABSOLUTE SCENES', 'MUSHY PEA', 'BEETROOT', 'MAYO', 'CHEST BAND', 'NUT', 'CROWN')];
// (what a side wears when nobody on it has made one: the bibs, as they always were; and the Cup's seven, by their names in js/fives/data.js)
export const BIBS = [K('ORANGES', 'TANGERINE', 'MAYO', 'MAYO', 'PLAIN', 'ROUND', 'BALL'), K('BLUES', 'SKY', 'MAYO', 'MAYO', 'PLAIN', 'ROUND', 'BALL')];
export const CUPKITS = Object.fromEntries([K('LIDL MIDDLE AISLE', 'TIN FOIL', 'BEETROOT', 'MAYO', 'STRIPES', 'SHIELD', 'TROLLEY'), K('AFC ONE MORE PINT', 'BURNT TOAST', 'MUSTARD', 'MUSTARD', 'SASH', 'ROUND', 'PINT'), K('DYNAMO KEBAB', 'CLARET', 'MUSTARD', 'MAYO', 'CHECKS', 'NUT', 'KEBAB'),
  K('INTER MY NAN', 'CANDY FLOSS', 'BEETROOT', 'MAYO', 'HOOPS', 'BEER MAT', 'TEA'), K('SPORTING LUNCH', 'MUSHY PEA', 'GRAVY', 'MAYO', 'SASH', 'SHIELD', 'BURGER'), K('REAL SOCIABLE', 'MUSTARD', 'BEETROOT', 'BEETROOT', 'SLEEVES', 'DIAMOND', 'CROWN'), K('PIE EATERS ATHLETIC', 'GRAVY', 'MAYO', 'MUSTARD', 'STRIPES', 'SHIELD', 'PIE')].map(k => [k.n, k]));
// one of the ready ones, or (one time in three) something nobody's ever thought of. not: a name that's had just now
const ONE = ['SOGGY', 'BIG BONED', 'WONKY', 'LUKEWARM', 'SUSPICIOUS', 'HUNGOVER', 'EXTRA LARGE', 'SWEATY', 'UNFIT', 'GREASY'], TWO = ['ROVERS', 'UTD', 'TOWN', 'PASTIES', 'HOBNOBBERS', 'KNEES', 'ALBION', 'WANDERERS', 'SOCKS', 'DUMPLINGS'];
export function random(not = '', r = Math.random) {
  const pick = (l) => l[Math.floor(r() * l.length)]; if (r() > 0.34) return copy(pick(READY.filter(k => k.n !== not)));
  let n = ''; for (let k = 0; k < 30 && (!n || n.length > NAME_MAX || n === not); k++) n = pick(ONE) + ' ' + pick(TWO); if (n.length > NAME_MAX) n = 'SWEATY SOCKS'; const a = Math.floor(r() * COLS.length); let b = a, t = a;
  for (let k = 0; k < 60 && far(a, b) < 0.3; k++) b = Math.floor(r() * COLS.length); for (let k = 0; k < 60 && far(a, t) < 0.3; k++) t = Math.floor(r() * COLS.length);
  return { n, c: [a, b, t], p: Math.floor(r() * PATS.length), s: Math.floor(r() * SHAPES.length), i: Math.floor(r() * PICS.length) }; }
export const copy = (k) => ({ n: k.n, c: k.c.slice(), p: k.p, s: k.s, i: k.i });

// ---------------------------------------------------------------- kept, sent, and heard from somebody else
// (letters, numbers and a bit of punctuation, whatever the language: no angle brackets, nothing you can't see, no pile of accents, no emojis)
export const tidy = (n) => (typeof n === 'string' ? [...n.slice(0, 200).normalize('NFC').replace(/[^\p{L}\p{N} .,!?'&+/()#:-]/gu, '').replace(/ +/g, ' ').trimStart().toUpperCase()].slice(0, NAME_MAX).join('') : '');
export const nameOfKit = (k) => String((k && k.n) || '').trim() || 'NO NAME FC';
export const pack = (k) => [k.n, k.c[0], k.c[1], k.c[2], k.p, k.s, k.i];
export function unpack(v) {
  if (!Array.isArray(v) || v.length !== 7 || typeof v[0] !== 'string') return null; const top = [COLS.length, COLS.length, COLS.length, PATS.length, SHAPES.length, PICS.length];
  for (let j = 0; j < 6; j++) if (!Number.isInteger(v[j + 1]) || v[j + 1] < 0 || v[j + 1] >= top[j]) return null;
  return { n: tidy(v[0]).trim() || 'NO NAME FC', c: [v[1], v[2], v[3]], p: v[4], s: v[5], i: v[6] }; }
const KEY = 'rs_fkit';
const read = () => { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j && typeof j === 'object' && unpack(j.k) ? { k: unpack(j.k), at: Number.isSafeInteger(j.at) && j.at > 0 ? j.at : 1 } : null; } catch (e) { return null; } };
export const mine = () => { const j = read(); return j && j.k; };
export function keep(k, at = Date.now()) { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, k: pack(k), at })); } catch (e) {} }
// WITH YOUR USERNAME, once the server takes it: its heartbeat says kit: 1 (server/worker.js; js/friends.js state.kit), and one that doesn't is never asked. Whichever phone
// changed it last is the one that counts. -> true: it's come back different from what was here
let busy = false;
export async function sync() {
  const F = typeof window !== 'undefined' && window.RSFriends, S = F && F.state; if (!S || !F.api || !S.kit || !S.me || !S.me.u || busy) return false; busy = true;
  try { const m = read(), j = await F.api({ a: 'kit', ...(m ? { kit: pack(m.k), at: m.at } : {}) }), k = j && j.ok && unpack(j.kit), at = j && j.at, now = read(); if (!k || !Number.isSafeInteger(at) || (now && now.at >= at)) return false; keep(k, at); return true; } catch (e) { return false; } finally { busy = false; } }

// ---------------------------------------------------------------- colours: how far apart two of them look (0 the same, 1 black and white), to everybody: people who can't tell red from green too
const lin = (h) => [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const lab = ([r, g, b]) => { const l = Math.cbrt(Math.max(0, 0.4122 * r + 0.5363 * g + 0.0515 * b)), m = Math.cbrt(Math.max(0, 0.2119 * r + 0.6807 * g + 0.1074 * b)), s = Math.cbrt(Math.max(0, 0.0883 * r + 0.2817 * g + 0.63 * b)); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 2 * (1.978 * l - 2.4286 * m + 0.4506 * s), 2 * (0.0259 * l + 0.7828 * m - 0.8087 * s)]; };
const redGreen = ([r, g, b]) => [0.3673 * r + 0.8606 * g - 0.228 * b, 0.2801 * r + 0.6725 * g + 0.0474 * b, -0.0118 * r + 0.0429 * g + 0.9689 * b];
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), LAB = new Map(), labs = (h) => { let v = LAB.get(h); if (!v) { const q = lin(h); LAB.set(h, v = [lab(q), lab(redGreen(q))]); } return v; };
export const farHex = (a, b) => { const p = labs(a), q = labs(b); return Math.min(gap(p[0], q[0]), 1.25 * gap(p[1], q[1])); };
const hex = (i) => COLS[i][1], far = (a, b) => farHex(hex(a), hex(b));
export const light = (h) => { const [r, g, b] = lin(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// two whole shirts: how much colour there is to move, and how far, to make one into the other
export function apart(k, q) { const a = PATS[k.p][1], b = PATS[q.p][1], D = (i, j) => far(k.c[i], q.c[j]), cost = (x) => x * D(0, 0) + (1 - a - x) * D(0, 1) + (1 - b - x) * D(1, 0) + (a + b - 1 + x) * D(1, 1); return Math.min(cost(Math.max(0, 1 - a - b)), cost(Math.min(1 - a, 1 - b))); }
export const ALIKE = 0.27;
const SPARE = [['MAYO', 'BURNT TOAST'], ['BURNT TOAST', 'MAYO'], ['MUSTARD', 'MIDNIGHT'], ['SKY', 'MIDNIGHT'], ['KETCHUP', 'MAYO'], ['TANGERINE', 'BURNT TOAST']].map(l => l.map(n => C[n]));
// (and nobody has sleeves or stripes the other side's shirts are made of: orange arms are one of the orange ones, at a glance across a pitch)
// (and two shirts that are both mostly orange are, with black stripes down one of them or not)
const mixed = (k, q) => far(k.c[0], q.c[0]) < 0.09 || (PATS[k.p][1] > 0 && far(k.c[1], q.c[0]) < 0.09) || (PATS[q.p][1] > 0 && far(q.c[1], k.c[0]) < 0.09);
export function settle(a, b) {
  let k = copy(b), changed = false; if (apart(a, b) >= ALIKE && PATS[b.p][1] > 0 && far(b.c[1], a.c[0]) < 0.09) { const c = [b.c[2], C.MAYO, C['BURNT TOAST']].find(x => far(x, a.c[0]) >= 0.2 && far(x, b.c[0]) >= 0.2), q = c === undefined ? null : { ...k, c: [b.c[0], c, c] }; if (q && !mixed(a, q) && apart(a, q) >= ALIKE) { k = q; changed = true; } }
  if (!changed && (apart(a, b) < ALIKE || mixed(a, b))) { const [m, s, t] = b.c, tries = [[s, m, t], [t, m, s], [s, t, t], [t, s, s], ...SPARE.map(([x, y]) => [x, y, y])]; let best = null, bd = -1;
    for (const c of tries) { const q = { ...b, c }, d = apart(a, q) - (mixed(a, q) ? 0.2 : 0); if (d > bd) { bd = d; best = c; } if (d >= ALIKE) break; } k.c = best.slice(); changed = true; }
  if (k.n === a.n) k.n = [...k.n].slice(0, NAME_MAX - 2).join('').trim() + ' B'; return { k: [a, k], changed }; }
// (two teams with one name, both off the same RANDOM: the second lot are the B team)
const up = (h, to = 0.42) => { let v = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); for (let n = 0; n < 24 && light('#' + v.map(x => x.toString(16).padStart(2, '0')).join('')) < to; n++) v = v.map(x => Math.round(x + (255 - x) * 0.12)); return '#' + v.map(x => x.toString(16).padStart(2, '0')).join(''); };
export function brights(a, b) {
  // (a dark shirt: whichever of its other colours is a bright one, or its own made lighter)
  const col = (h) => { const [, x, y] = lab(lin(h)); return Math.hypot(x, y) > 0.12; }, of = (k) => { const m = hex(k.c[0]), L = [...(PATS[k.p][1] ? [k.c[1]] : []), k.c[2]].map(hex).filter(h => light(h) >= 0.2); return light(m) >= 0.2 ? [m, ...L, '#ffffff', '#ffd45a', '#8fd0ff'] : [...L.filter(col), up(m), ...L, '#ffffff', '#ffd45a', '#8fd0ff']; }, A = of(a), B = of(b); let best = null, bs = 1e9;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) { const s = i + j + (farHex(A[i], B[j]) < 0.2 ? 20 : 0); if (s < bs) { bs = s; best = [A[i], B[j]]; } } return best; }
// the two in goal: a plain shirt each, nothing like either side's or each other's (or the grass), so you can see who can use their hands. The badge is still the team's
export function keepers(a, b) { const L = ['MUSTARD', 'CANDY FLOSS', 'SKY', 'BEETROOT', 'TIN FOIL', 'MIDNIGHT', 'KETCHUP', 'MAYO'].map(n => C[n]), on = [a, b].flatMap(k => [[k.c[0], 1], ...(PATS[k.p][1] ? [[k.c[1], 0.6]] : [])]), got = [];
  for (const k of [a, b]) { let best = L[0], bs = -1; for (const c of L) { if (got.includes(c)) continue; const d = Math.min(...on.map(([x, w]) => far(c, x) / w), ...got.map(x => far(c, x))), s = Math.min(d, 0.34) - L.indexOf(c) * 0.004; if (s > bs) { bs = s; best = c; } } got.push(best); const t = light(hex(best)) > 0.25 ? C['BURNT TOAST'] : C.MAYO; got.k = [...(got.k || []), { ...copy(k), c: [best, t, t], p: 0 }]; } return got.k; }
// the number's colour and the line round it: the trim's if it shows on what it's on, or white or black
export function ink(k) { const on = [hex(k.c[0]), ...([1, 2, 3, 4, 5].includes(k.p) ? [hex(k.c[1])] : [])], ok = (h, n) => on.every(o => contrast(h, o) >= n); const f = [k.c[2], ...(on.length > 1 ? [] : [k.c[1]]), C.MAYO, C['BURNT TOAST']].map(hex).find(h => ok(h, 2.4)) || (on.reduce((s, h) => s + light(h), 0) / on.length > 0.3 ? hex(C['BURNT TOAST']) : hex(C.MAYO)); return { fill: f, line: light(f) > 0.25 ? '#14151f' : '#fbfaf4', wide: on.length > 1 }; }
// what words go in on a ground of the main colour
export const wordsOn = (h) => (contrast(h, '#ffffff') >= 2.6 ? '#ffffff' : '#171522');
// the few letters there's room for: the bulbs over the goals (four), the score on a small phone
export const code = (n) => { const w = String(n).replace(/^(THE|AFC|FC) /, '').replace(/[^\p{L}\p{N}]/gu, ''); return w.slice(0, 4) || 'TEAM'; };

// ---------------------------------------------------------------- drawn: in a page (svg) and on a canvas, off the one list
// (the middle of the badge has to show up on the shirt it's on)
export function badgeCols(k) { const m = hex(k.c[0]), o = [k.c[1], k.c[2], C.MAYO, C['BURNT TOAST']].map(hex), f = o.find(h => farHex(h, m) >= 0.24) || o[2], e = [m, ...o].find(h => farHex(h, f) >= 0.24) || o[3]; return { field: f, edge: e }; }
function badgeBits(k) { const [, d, x, y, z] = SHAPES[k.s], { field, edge } = badgeCols(k); return { d, field, edge, pic: PICS[k.i][1], x: x - 32 * z, y: y - 32 * z, z }; }
const line = (b) => { const w = b[2] === undefined ? 3.6 : b[2]; return w ? [w * (b[1] ? 2 : 1), b[3] || INK] : null; };      // (a filled bit's outline is half hidden under it)
export function badge(k, at = '') { const b = badgeBits(k); return `<svg class="bdg" viewBox="0 0 64 64" aria-hidden="true"${at}><path d="${b.d}" fill="${b.edge}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${b.d}" fill="${b.field}" transform="translate(4.800 4.600)scale(.85)"/><g transform="translate(${b.x.toFixed(2)} ${b.y.toFixed(2)})scale(${b.z})" stroke-linejoin="round" stroke-linecap="round">${b.pic.map(q => { const l = line(q); return `<path d="${q[0]}" fill="${q[1] || 'none'}"${l ? ` stroke="${l[1]}" stroke-width="${l[0]}"${q[1] ? ' paint-order="stroke"' : ''}` : ''}/>`; }).join('')}</g></svg>`; }
export function drawBadge(g, k, x, y, size) {
  const b = badgeBits(k), s = size / 64, p = new Path2D(b.d); g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = INK; g.fillStyle = b.edge; g.fill(p); g.stroke(p); g.save(); g.translate(4.8, 4.6); g.scale(0.85, 0.85); g.fillStyle = b.field; g.fill(p); g.restore();
  g.translate(b.x, b.y); g.scale(b.z, b.z); for (const q of b.pic) { const w = new Path2D(q[0]), l = line(q); if (l) { g.lineWidth = l[0]; g.strokeStyle = l[1]; g.stroke(w); } if (q[1]) { g.fillStyle = q[1]; g.fill(w); } } g.restore(); }
// the shirt laid flat (the page's patterns, the button that opens it): the same sums as the real one's (js/fives/kit.js), near enough
let ids = 0; const BODY = 'M22 8q10 7 20 0l13 6 8 17-10 5-4-7v31H15V29l-4 7-10-5 8-17z';
export function shirt(k, pattern = k.p) {
  const [m, s, t] = k.c.map(hex), id = 'fvsh' + (ids = (ids + 1) % 1e6), R = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`; let q = '';
  if (pattern === P.STRIPES) q = [16, 28.4, 40.8].map(x => R(x + 1, 0, 5.2, 64)).join(''); else if (pattern === P.HOOPS) q = [14, 28, 42, 56].map(y => R(0, y, 64, 7)).join(''); else if (pattern === P.HALVES) q = R(32, 0, 32, 64); else if (pattern === P.SASH) q = '<path d="M12 10l9-4 32 42-3 12z"/>';
  else if (pattern === P.CHECKS) q = Array.from({ length: 30 }, (_, i) => ((i % 5) + Math.floor(i / 5)) % 2 ? R(15 + (i % 5) * 7, 10 + Math.floor(i / 5) * 9, 7, 9) : '').join(''); else if (pattern === P['CHEST BAND']) q = R(14, 27, 36, 11); else if (pattern === P.SLEEVES) q = '<path d="M0 0h20l-5 30L0 40zM64 0H44l5 30 15 10z"/>';
  return `<svg class="shirt" viewBox="0 0 64 64" aria-hidden="true"><clipPath id="${id}"><path d="${BODY}"/></clipPath><g clip-path="url(#${id})"><rect width="64" height="64" fill="${m}"/><g fill="${s}">${q}</g><path d="M22 8q10 7 20 0M1 31l10 5M63 31l-10 5" fill="none" stroke="${t}" stroke-width="5"/></g><path d="${BODY}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></svg>`; }
