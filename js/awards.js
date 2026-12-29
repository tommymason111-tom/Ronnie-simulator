// END-OF-GAME AWARDS: what you got up to this game, counted as you play (main.js), and the three funniest awards that
// fit stamped onto the bottom of your receipt. Each player gets their own (in multiplayer too: the receipt's lines are
// the host's, the awards are yours). Every award needs you to have actually done the thing; nothing fits, you get the
// participation medal.
import { heard, newGame } from './progress.js';      // (and for good: the trophies and the gun camos)
import { endLine, newGame as newRivals } from './rivals.js';
import { theme, rosette, rr as rrect } from './menuart.js';
import { calm } from './band.js';
export const stats = {};
export function resetAwards() { for (const k in stats) delete stats[k]; stats.t0 = performance.now(); newGame(); newRivals(); }
export function track(k, n = 1) { stats[k] = (stats[k] || 0) + n; heard(k, n); }
export function trackMax(k, v) { if (!(stats[k] >= v)) { stats[k] = v; heard(k, v); } }
resetAwards();

// [icon, title, joke, how notable (0 = doesn't apply, more = funnier to give)]
// (Search & Destroy with FOOD WEAPONS off, the default: its awards have no food in them)
const sdFood = () => false;      // (the food guns are out: sndkit.js)
const AWARDS = [
  (s) => ['\uE088', 'HOOVER OF THE YEAR', `${s.bites} bites. Dyson have been in touch.`, s.bites >= 15 ? s.bites / 15 : 0],
  (s) => ['\uE062', 'COMBO KING', `A x${s.combo} combo. Didn't stop to breathe.`, s.combo >= 6 ? s.combo / 5 : 0],
  (s) => ['\uE09F', 'CLEAN SHEET', 'Not one vegetable. Your mum is so proud. Sort of.', !s.veg && s.bites >= 8 ? 1.1 : 0],
  (s) => ['\uE03C', 'SECRET VEGAN', `Ate ${s.veg} veg. Who ARE you?`, s.veg >= 3 ? s.veg / 2.5 : 0],
  (s) => ['\uE06A', "TOMMY'S NEMESIS", `Hit Tommy ${s.tommy} times. He still hasn't caught one.`, s.tommy >= 2 ? s.tommy / 1.5 : 0],
  (s) => ['\uE064', 'SNIPER', `${s.hits} direct hits on the squad. Lethal.`, s.hits >= 4 ? s.hits / 4 : 0],
  (s) => ['\uE010', 'ARM LIKE A TREBUCHET', `Threw ${s.throws} things. Some of it was even food.`, s.throws >= 10 ? s.throws / 10 : 0],
  (s) => ['\uE0A6', 'FOOD WASTER', `Threw ${s.throws} things, ate ${s.bites || 0} bites. Ronnie's heartbroken.`, s.throws >= 6 && s.throws > (s.bites || 0) * 1.5 ? 1.3 : 0],
  (s) => ['\uE017', 'BAR FLY', `${s.drinks} drinks down. Aidan's impressed.`, s.drinks >= 4 ? s.drinks / 4 : 0],
  (s) => ['\uE0A3', 'HUMAN PUNCHBAG', `Got hit ${s.ouch} times. Lewis says that's a warm-up.`, s.ouch >= 3 ? s.ouch / 3 : 0],
  (s) => ['\uE073', 'TV LICENCE REVOKED', `Smashed ${s.tvs} telly${s.tvs > 1 ? 's' : ''}. That's coming out of your wages.`, s.tvs >= 1 ? 1.2 + s.tvs * 0.3 : 0],
  (s) => ['\uE07A', 'SHOWBOAT', `${s.emotes} emotes. Nobody asked.`, s.emotes >= 3 ? s.emotes / 3 : 0],
  (s) => ['\uE063', 'POWER HUNGRY', `${s.powers} power-ups. Never played fair in your life.`, s.powers >= 2 ? s.powers / 2 : 0],
  (s) => ['\uE07A', 'ON A DIET?', `Walked ${Math.round(s.walk)} m. Basically a marathon.`, s.walk >= 250 ? s.walk / 250 : 0],
  (s) => ['\uE082', 'COUCH POTATO', `Moved ${Math.round(s.walk || 0)} m all game. Efficient.`, (s.secs || 0) >= 60 && (s.walk || 0) < 20 ? 1 : 0],
  (s) => ['\uE091', 'ABSOLUTE UNIT', `Reached ${s.stageName || 'the top size'}. The floor's worried.`, s.stage >= 8 ? s.stage / 7 : 0],
  (s) => ['\uE091', 'SLOW AND STEADY', `${(s.secs / Math.max(1, s.bites)).toFixed(0)} seconds a bite. Savouring it.`, s.secs >= 90 && s.bites >= 1 && s.secs / s.bites > 20 ? 0.9 : 0],
  (s) => ['\uE018', 'TIP MAGNET', `£${(s.tips || 0).toFixed(2)} in tips. Lewis has already "borrowed" some.`, s.tips >= 12 ? s.tips / 12 : 0],
  (s) => ['\uE017', 'PULLS A PROPER PINT', `Served ${s.served} drinks. Aidan let every one settle.`, s.served >= 12 ? s.served / 12 : 0],
  (s) => ['', 'ID PLEASE', `Spotted ${s.carded} kids after booze. Tyler's fuming.`, s.carded >= 2 ? s.carded / 1.5 : 0],
  (s) => ['\uE09A', 'SERVED A KID', 'Gave a child a pint. Their mum wants the manager.', s.kidbooze >= 1 ? 1.4 + s.kidbooze * 0.3 : 0],
  (s) => ['\uE0A7', 'THE BOUNCER', `Broke up ${s.fights} fights. Nobody touches the Oysterfleet.`, s.fights >= 2 ? s.fights / 1.6 : 0],
  (s) => ['\uE01C', 'SMOOTH OPERATOR', `Snuck ${s.dnSneak} mouthfuls past Chloe. She suspects nothing. She suspects everything.`, s.dnSneak >= 10 ? s.dnSneak / 10 : 0],
  (s) => ['\uE067', 'IN THE DOGHOUSE', `Busted by Chloe ${s.dnBusted} times. Chester gets the bed tonight.`, s.dnBusted >= 2 ? 1 + s.dnBusted * 0.2 : 0],
  (s) => ['\uE083', 'TOILET BREAK BANDIT', `Raided ${s.dnRaid} plates while Chloe was in the loo.`, s.dnRaid >= 3 ? s.dnRaid / 3 : 0],
  // SEARCH AND DESTROY (snd.js)
  (s) => ['\uE065', 'SHARPSHOOTER', `${s.sdKills} kills. The squad are putting in a complaint.`, s.sdKills >= 3 ? s.sdKills / 3 : 0],
  (s) => ['\uE06A', 'HEADHUNTER', `${s.sdHs} headshot${s.sdHs > 1 ? 's' : ''}. Right between the eyebrows.`, s.sdHs >= 2 ? s.sdHs / 1.5 : 0],
  (s) => sdFood() ? ['\uE026', 'CHEF OF DESTRUCTION', `Planted the bomb ${s.sdPlants} time${s.sdPlants > 1 ? 's' : ''}. Something's cooking.`, s.sdPlants >= 1 ? 1.3 + s.sdPlants * 0.3 : 0] : ['\uE026', 'DEMOLITION EXPERT', `Planted the bomb ${s.sdPlants} time${s.sdPlants > 1 ? 's' : ''}. Tick tock.`, s.sdPlants >= 1 ? 1.3 + s.sdPlants * 0.3 : 0],
  (s) => ['\uE01A', 'BOMB SQUAD', sdFood() ? `Defused ${s.sdDefuses} bomb${s.sdDefuses > 1 ? 's' : ''}. Saved the chippy. Sort of.` : `Defused ${s.sdDefuses} bomb${s.sdDefuses > 1 ? 's' : ''} lying on the floor with a laptop. Hacker.`, s.sdDefuses >= 1 ? 1.4 + s.sdDefuses * 0.3 : 0],
  (s) => ['\uE06B', 'TRIGGER HAPPY', `${s.sdShots} shots fired. Some of them even hit someone.`, s.sdShots >= 150 ? s.sdShots / 150 : 0],
  (s) => sdFood() ? ['\uE000', 'SNACK RAIDER', `Grabbed ${s.sdPicks} pick-ups. Ate most of them.`, s.sdPicks >= 5 ? s.sdPicks / 5 : 0] : ['\uE076', 'SCAVENGER', `Grabbed ${s.sdPicks} pick-ups. Nothing was nailed down.`, s.sdPicks >= 5 ? s.sdPicks / 5 : 0],
  (s) => sdFood() ? ['\uE001', 'SECOND HELPINGS', `${s.sdMulti} multi-kill${s.sdMulti > 1 ? 's' : ''}. Never stops at one.`, s.sdMulti >= 1 ? 1.2 + s.sdMulti * 0.3 : 0] : ['\uE062', 'ON A ROLL', `${s.sdMulti} multi-kill${s.sdMulti > 1 ? 's' : ''}. Never stops at one.`, s.sdMulti >= 1 ? 1.2 + s.sdMulti * 0.3 : 0],
  (s) => ['\uE02D', 'MAN OF THE MATCH', `Round MVP ${s.sdMvp} times. Tommy wants an autograph.`, s.sdMvp >= 2 ? 1 + s.sdMvp * 0.2 : 0],
  (s) => ['\uE00C', 'BIG SPENDER', `Bought ${s.sdBuys} guns. Dinner money? What dinner?`, s.sdBuys >= 4 ? s.sdBuys / 4 : 0],
  // BE THE BOSS (beboss.js)
  (s) => ['\uE022', 'SIZE ISN\'T EVERYTHING', `Flattened your mates ${s.bbKnock} times. They'll remember this.`, s.bbKnock >= 4 ? 1 + s.bbKnock / 6 : 0],
  (s) => ['\uE07D', 'NO MATES LEFT', `Knocked ${s.bbOut} of them out cold. Next round's on you.`, s.bbOut >= 2 ? 1 + s.bbOut / 3 : 0],
  (s) => ['\uE0A3', 'BIG TALKER', `${s.chats} messages in the chat. Put the phone down and eat.`, s.chats >= 5 ? s.chats / 5 : 0],
];
const MEDAL = ['\uE015', 'PARTICIPATION MEDAL', 'You turned up. That counts for something.', 0];

// the awards for the game just finished (3 at most, the most notable first)
export function pickAwards(extra = {}) {
  stats.t1 = performance.now(); const s = { ...stats, ...extra }; s.secs = (performance.now() - (stats.t0 || performance.now())) / 1000;
  const got = AWARDS.map(f => { try { return f(s); } catch (e) { return null; } }).filter(a => a && a[3] > 0).sort((a, b) => b[3] - a[3]).slice(0, 3), grudge = endLine();
  if (grudge) got.splice(0, got.length, ['\uE06A', 'RIVALRY', grudge, 99], ...got.slice(0, 2));      // (rivals.js: who beat who, when it's worth saying)
  return got.length ? got : [MEDAL];
}
export const AWARD_COUNT = AWARDS.length;

// ---------------------------------------------------------------- THE RECEIPT (modes.js holds it up at the end of a game)
// The owner's pick B of 2026-12-29: the game's own picture with its name on, torn paper under it, the one number that
// matters big, a dotted line to every other figure, your own game's tiles, the awards in navy boxes with a cup, a barcode.
// It's as tall as what's on it (a short game's used to be half blank), and only ever as tall as the screen has room for:
// planReceipt works that out, drawReceipt draws it. wide: a computer or a phone on its side, two halves side by side.
// (Until 2.31.540 each mode had a till roll of its own: chalk, gingham, film, camouflage)
const RC = {
  roam: ['RONNIE SIMULATOR', 'Official receipt', 'everyone'], rp: ['RUN THE PUB', 'Shift report', 'runpub'], eat: ['EAT-OFF', 'Official weigh-in', 'eatoff'], bbq: ['IAN\'S BARBECUE', 'Grill report, well done', 'bbq'],
  dn: ['DATE NIGHT', 'The bill, table for two', 'date'], boss: ['BOSS FIGHT', 'Official fight result', 'boss'], sweep: ['SUPERMARKET SWEEP', 'Checkout 3', 'sweep'], sd: ['SEARCH & DESTROY', 'After-action report', 'snd'],
  imp: ['IMPOSTER', 'Incident report', 'imposter'], ph: ['PROP HUNT', 'Prize ticket', 'prophunt'],
};
const HD = '"Archivo Black", "Arial Black", Arial, sans-serif', TX = 'Barlow, "Segoe UI", Arial, sans-serif', NAVY = '#1b2c86', INK = '#1a2050';
const unEmoji = (s) => String(s).replace(/\p{Extended_Pictographic}|\p{Co}|[\u{1F3FB}-\u{1F3FF}]|\uFE0F|\u200D/gu, '').replace(/\s{2,}/g, ' ').trim();
// the number that matters most, the first of these it has (else the first figure on it)
const titled = (s) => (/[a-z]/.test(s) ? s : s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/([a-z]) (The|Of|And|A) /g, (m, a, b) => `${a} ${b.toLowerCase()} `));
const HEAD = ['RESULT', 'CALORIES IN THE TROLLEY', 'TAKINGS', 'FINAL SCORE', 'EAT SCORE'], WORDS = /^(MODE|FINAL SIZE|NIGHT|STAGE|YOUR TEAM)$/;
const M = 28, isList = (l) => l[1] !== '' && /^(· |\d+\. )/.test(String(l[0]));
let _mc = null; const pen = () => _mc || (_mc = document.createElement('canvas').getContext('2d'));
const fit = (c, s, maxW, size, min, font, w = 700) => { let f = size; do c.font = `${w} ${f}px ${font}`; while (c.measureText(s).width > maxW && (f -= f > 40 ? 2 : 1) >= min); return Math.max(f, min); };
// (its pictures: fetched as the first receipt's drawn, and it's drawn again as each comes. onart: modes.js)
export const art = { onart: null }; const IMG = new Map();
function pic(url) { let i = IMG.get(url); if (!i) { i = new Image(); i.decoding = 'async'; i.onload = () => { i.ok = true; if (art.onart) try { art.onart(); } catch (e) {} }; i.src = url; IMG.set(url, i); for (const k of IMG.keys()) if (IMG.size > 2 && k !== url && !/icons/.test(k)) IMG.delete(k); } return i.ok ? i : null; }
// your own numbers for the receipt's YOUR GAME row: the four that say most about how you played (anything you did; the
// time always, so there's a row even for a quiet game)
function statTiles() {
  const s = stats, secs = ((s.t1 || performance.now()) - (s.t0 || performance.now())) / 1000, out = [];      // (t1: when it ended: PLAYED went on counting each time the receipt was drawn again)
  const add = (lab, v, show) => { if (v > 0) out.push([lab, show ?? String(Math.round(v))]); };
  add('BITES', s.bites); add('BEST COMBO', s.combo >= 2 ? s.combo : 0, 'x' + s.combo); add('KILLS', s.sdKills); add('HITS', s.hits); add('THROWN', s.throws);
  add('DRINKS', s.drinks); add('SERVED', s.served); add('TIPS', s.tips >= 0.01 ? s.tips : 0, '£' + (s.tips || 0).toFixed(2)); add('GOT HIT', s.ouch); add('POWER-UPS', s.powers);
  add('WALKED', s.walk >= 1 ? s.walk : 0, Math.round(s.walk || 0) + 'm'); add('EMOTES', s.emotes);
  const t = Math.round(secs), tile = ['PLAYED', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`];
  return secs >= 5 ? [...out.slice(0, 3), tile] : out.slice(0, 4);
}
// box: { w, h (in the receipt's own units: 512 across, 1000 for a wide one), wide, exact (that height, whatever's on it: the
// headset's card) }. A room of twenty: a list of people (a team's damage '· NAME', the placings '1. NAME') longer than there's
// room for goes into two columns, and if it's still too long everything closes up a little: the end of the list, and the lines
// under it, used to fall off the bottom
export function planReceipt(lines, awards, mode, box) {
  lines = Array.isArray(lines) ? lines.filter(l => Array.isArray(l)) : []; awards = Array.isArray(awards) ? awards : [];
  const c = pen(), T = theme(mode), R = RC[T] || RC.roam, W = box.w, wide = !!box.wide, LW = wide ? Math.round(W * 0.45) : W, cw = wide ? W - LW - M * 2 : W - M * 2, ml = lines.find(l => l[0] === 'MODE'), name = unEmoji(ml && ml[1] || R[0]).toUpperCase();
  let hl = null; for (const k of HEAD) if ((hl = lines.find(l => l[0] === k && l[1] !== ''))) break; if (!hl) hl = lines.find(l => l !== ml && !isList(l) && /\d/.test(String(l[1])));
  const rec = lines.some(l => /^NEW RECORD/.test(String(l[0]))), H = hl && { v: unEmoji(hl[1]).replace(/^\d{4,}$/, (n) => (+n).toLocaleString('en-GB')), l: calm(unEmoji(hl[0])) + (rec ? ', your best yet' : '') };
  if (H) { const w = LW - M * 2; let f = fit(c, H.v, w, /\d/.test(H.v) ? 80 : 60, 20, HD, 400); H.v = [H.v]; if (f < 46 && / /.test(H.v[0])) { const v = H.v[0], at = [...v.matchAll(/ /g)].map(x => x.index).sort((p, q) => (/[.!?,]/.test(v[q - 1]) - /[.!?,]/.test(v[p - 1])) || Math.abs(p - v.length / 2) - Math.abs(q - v.length / 2))[0]; H.v = [v.slice(0, at), v.slice(at + 1)]; f = Math.min(56, ...H.v.map(x => fit(c, x, w, 56, 20, HD, 400))); } H.f = f; H.h = H.v.length * f * 0.95 + 62; }
  const base = lines.filter(l => l !== hl).map(l => { if (l[1] !== '' && l[1] !== undefined) return { l: [unEmoji(l[0]), WORDS.test(l[0]) ? titled(unEmoji(l[1])) : unEmoji(l[1])], list: isList(l), k: 1 };
    const t = unEmoji(l[0]); if (!/[a-z]/.test(t) && t.length < 30) return { head: calm(t), k: 1.1 }; const out = []; c.font = `700 20px ${TX}`; let ln = ''; for (const q of t.split(' ')) { if (ln && c.measureText(ln + ' ' + q).width > cw) { out.push(ln); ln = q; } else ln = ln ? ln + ' ' + q : q; } out.push(ln); return { q: out, h: 25 * out.length + 7 }; });
  for (const r of base) if (r.l) r.l[0] = r.list ? r.l[0] : calm(r.l[0]);
  const pairs = []; for (let i = 0; i < base.length; i++) { const r = base[i], n = base[i + 1]; if (r.list && n && n.list) { pairs.push({ pair: [r.l, n.l], k: 1 }); i++; } else pairs.push(r); }
  let tiles = statTiles(); if (tiles.length === 1) { const r = { l: [calm(tiles[0][0]), String(tiles[0][1])], k: 1 }; base.push(r); pairs.push(r); tiles = []; }      // (a quiet game: a line, not one tile right across)
  const many = base.filter(r => r.list).length > 8, FOOT = [22, 74, 146], TH = tiles.length ? 92 : 0, AW = 74;
  const q = { row: 44, pic: 236, foot: 2, n: awards.length, pair: false, z: 1, tiles: true };
  const rowsH = () => (q.pair ? pairs : base).reduce((a, r) => a + (r.h || r.k * q.row) * q.z, 0) + (base.length ? 34 : 0), left = () => q.pic + (H ? H.h : 16) + FOOT[q.foot], right = () => rowsH() + (q.tiles ? TH : 0) + q.n * AW + (wide ? M + 8 : 0), total = () => (wide ? Math.max(left(), right()) : left() + right());
  const steps = [...Array(9)].map((_, i) => () => { q.row = 44 - i * 1.5; q.pic = 236 - i * 11; }), then = (f) => steps.push(f), listy = base.some(r => r.list);
  if (many) then(() => { q.pair = true; }); then(() => { q.pic = 122; }); then(() => { q.foot = 1; }); for (let n = awards.length - 1; n > 1; n--) then(() => { q.n = n; }); if (listy) then(() => { q.pair = true; }); then(() => { q.n = Math.min(1, q.n); }); then(() => { q.pic = 96; });
  for (let z = 0.95; z > 0.7; z -= 0.05) then(() => { q.z = z; }); then(() => { q.tiles = false; }); then(() => { q.foot = 0; }); for (let z = 0.7; z > 0.5; z -= 0.04) then(() => { q.z = z; });
  for (const f of steps) { f(); if (total() <= box.h) break; }
  const h = Math.round(box.exact || wide && total() > box.h ? box.h : Math.min(box.h, total())), slack = Math.max(0, h - left() - (wide ? 0 : right())); if (wide) q.pic += slack; else if (slack) { q.pic += Math.min(40, slack); }
  return { w: W, h, wide, LW, cw, name, sub: R[1], pic: `./assets/home/m_${T === 'roam' && String(mode) === 'roam' ? 'roam' : R[2]}.webp`, head: H, rows: q.pair ? pairs : base, tiles: q.tiles ? tiles : [], foot: FOOT[q.foot], q, aw: awards.slice(0, q.n), AW, hash: lines };
}
// (the canvas's state is put back however the drawing ends. A receipt from a bad message (lines that weren't a list of
// [label, figure] pairs: mpsync.js on_end) threw half way, after the torn-paper clip and before its restore, so the
// canvas kept the clip, one more inside the last each time: 545 deep after a room's worth of them, every receipt after
// drawn under all of them, and GitHub's software graphics went down under the pile (the page started again; netfuzz,
// every run from 2.31.294 to .406, 2026-12-14). Only lists are drawn now, and the clip always goes)
// shown: how many awards have landed so far (null = all). k: pixels to a unit. Returns how many awards fitted
export function drawReceipt(c, P, shown, k = 1) { c.save(); try { c.setTransform(k, 0, 0, k, 0, 0); return paintReceipt(c, P, shown); } finally { c.restore(); } }
function paintReceipt(c, P, shown) {
  const { w, h, wide, LW, cw, q, head: H } = P, x0 = wide ? LW + M : M, x1 = x0 + cw, tooth = 32, amp = 9;
  c.clearRect(0, 0, w, h); c.beginPath(); c.moveTo(0, 22); c.arcTo(0, 0, 22, 0, 22); c.arcTo(w, 0, w, 22, 22); c.lineTo(w, h - amp); { const n = Math.round(w / tooth), d = w / n; for (let i = n - 1; i >= 0; i--) { c.lineTo(i * d + d / 2, h); c.lineTo(i * d, h - amp); } } c.closePath(); c.clip();
  c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); const sd = c.createLinearGradient(0, 0, w, 0); sd.addColorStop(0, 'rgba(120,100,60,0.12)'); sd.addColorStop(0.07, 'rgba(120,100,60,0)'); sd.addColorStop(0.93, 'rgba(120,100,60,0)'); sd.addColorStop(1, 'rgba(120,100,60,0.12)'); c.fillStyle = sd; c.fillRect(0, 0, w, h);
  // the game's own picture, its name on it, the paper torn over its foot
  const ph = q.pic, im = pic(P.pic); c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(LW, 0); c.lineTo(LW, ph - amp); { const n = Math.round(LW / tooth), d = LW / n; for (let i = n - 1; i >= 0; i--) { c.lineTo(i * d + d / 2, ph); c.lineTo(i * d, ph - amp); } } c.closePath(); c.clip();
  c.fillStyle = '#22348a'; c.fillRect(0, 0, LW, ph); if (im) { const s = Math.max(LW / im.naturalWidth, ph / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; c.drawImage(im, (LW - iw) / 2, (ph - ih) * 0.42, iw, ih); }
  const gr = c.createLinearGradient(0, ph * 0.25, 0, ph); gr.addColorStop(0, 'rgba(16,24,84,0)'); gr.addColorStop(0.72, 'rgba(16,24,84,0.8)'); gr.addColorStop(1, 'rgba(16,24,84,0.92)'); c.fillStyle = gr; c.fillRect(0, 0, LW, ph);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; fit(c, P.name, LW - 46, 41, 16, HD, 400); c.fillStyle = 'rgba(8,10,40,0.75)'; c.fillText(P.name, 24, ph - 27); c.fillStyle = '#fff6df'; c.fillText(P.name, 24, ph - 30); c.restore();
  const dash = (y, a, b) => { c.save(); c.strokeStyle = 'rgba(26,32,80,0.38)'; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); c.restore(); };
  // the number that matters
  let y = ph; if (H) { c.textAlign = 'center'; c.fillStyle = NAVY; c.font = `400 ${H.f}px ${HD}`; H.v.forEach((v, i) => c.fillText(v, LW / 2, y + 8 + H.f * (0.86 + i * 0.95))); const ly = y + 8 + H.f * (0.86 + (H.v.length - 1) * 0.95) + 37; fit(c, H.l, LW - M * 2, 22, 13, TX); c.fillText(H.l, LW / 2, ly); y += H.h; } else y += 16;
  if (wide) y = M;
  // every other figure on its dotted line
  const row = ([k0, v], a, b, yy, size) => { let f = size; const mw = b - a - 26; for (;;) { c.font = `700 ${f}px ${TX}`; if (c.measureText(k0).width + c.measureText(v).width <= mw || f <= 11) break; f--; }
    const kw = c.measureText(k0).width, vw = c.measureText(v).width; c.fillStyle = INK; c.textAlign = 'left'; c.fillText(k0, a, yy, Math.max(20, b - a - vw - 14)); c.textAlign = 'right'; c.fillText(v, b, yy); c.fillStyle = 'rgba(26,32,80,0.34)'; for (let x = a + kw + 9; x < b - vw - 9; x += 6.5) c.fillRect(x, yy - 4, 2.5, 2.5); };
  if (P.rows.length) { if (!wide) dash(y + 6, x0, x1); y += wide ? 0 : 14;
    for (const r of P.rows) { const rh = (r.h || r.k * q.row) * q.z, yy = y + rh / 2 + 7 * q.z; c.textAlign = 'left';
      if (r.pair) { const mid = (x0 + x1) / 2; row(r.pair[0], x0, mid - 11, yy, Math.round(19 * q.z)); row(r.pair[1], mid + 11, x1, yy, Math.round(19 * q.z)); }
      else if (r.head) { fit(c, r.head, cw, Math.round(21 * q.z), 12, HD, 400); c.fillStyle = NAVY; c.fillText(r.head, x0, yy + 2); }
      else if (r.q) { c.fillStyle = '#4d5688'; r.q.forEach((t, i) => { fit(c, t, cw, Math.round(20 * q.z), 11, TX); c.fillText(t, x0, y + (i * 25 + 22) * q.z); }); }
      else row(r.l, x0, x1, yy, Math.max(12, Math.round(22 * q.z)));
      y += rh; }
    y += 20; dash(y - 8, x0, x1); }
  // YOUR GAME: your own numbers (the awards' counters)
  if (P.tiles.length) { const ty = y + 2, n = P.tiles.length, gap = 9, tw = (cw - gap * (n - 1)) / n;
    P.tiles.forEach(([lab, val], i) => { const x = x0 + i * (tw + gap); c.fillStyle = 'rgba(27,44,134,0.07)'; rrect(c, x, ty, tw, 66, 13); c.fill(); c.strokeStyle = 'rgba(27,44,134,0.5)'; c.lineWidth = 2; c.stroke(); c.textAlign = 'center';
      c.fillStyle = NAVY; fit(c, val, tw - 12, 28, 12, HD, 400); c.fillText(val, x + tw / 2, ty + 35); c.fillStyle = INK; const l = calm(lab); fit(c, l, tw - 10, 17, 9, TX); c.fillText(l, x + tw / 2, ty + 56); }); y += 92; }
  // the awards: each one in its box with a cup, landing one after another (modes.js's stampAwards)
  const ic = pic('./assets/home/icons.webp');
  P.aw.forEach((a, i) => { const kk = shown == null ? 1 : Math.max(0, Math.min(1, shown - i)); if (kk <= 0) return; const s = 1 + (1 - kk) * 0.5, bh = P.AW - 11, hw = cw / 2;
    c.save(); c.translate(x0 + hw, y + 2 + i * P.AW + bh / 2); c.scale(s, s); c.globalAlpha = Math.min(1, kk * 1.6); rrect(c, -hw + 1.5, -bh / 2, cw - 3, bh, 15); c.fillStyle = '#fffdf6'; c.fill(); c.strokeStyle = NAVY; c.lineWidth = 3; c.stroke();
    if (ic) c.drawImage(ic, 4 * 132, 0, 132, 132, -hw + 13, -23, 46, 46); else rosette(c, -hw + 36, 0, 15, NAVY); c.textAlign = 'left';
    const t = unEmoji(a[1]), l = unEmoji(a[2]); c.fillStyle = NAVY; fit(c, t, cw - 88, 21, 12, HD, 400); c.fillText(t, -hw + 72, -3); c.fillStyle = INK; fit(c, l, cw - 88, 18, 11, TX); c.fillText(l, -hw + 72, 19); c.restore(); });
  // the foot: a barcode (made from what's on it), the thanks, the till and the time
  const cx = LW / 2, fy = h - P.foot; c.textAlign = 'center'; if (P.foot > 100) { let hs = 7; for (const l of P.hash) for (const ch of String(l[0]) + String(l[1])) hs = (hs * 31 + ch.charCodeAt(0)) >>> 0; c.fillStyle = '#1c1f2e'; const bw = Math.min(300, LW - 120); for (let x = cx - bw / 2; x < cx + bw / 2;) { hs = (hs * 1103515245 + 12345) >>> 0; const g = 2 + ((hs >> 8) & 3); if ((hs >> 12) & 1) c.fillRect(x, fy + 12, Math.min(g, cx + bw / 2 - x), 54); x += g + 1; } }
  if (P.foot > 40) { const d = new Date(), p2 = (n) => String(n).padStart(2, '0'); c.fillStyle = '#5b628c'; c.font = `700 18px ${TX}`; c.fillText('Thank you for eating with us.', cx, h - 47); const t = `${P.sub}. Till 4, ${p2(d.getHours())}:${p2(d.getMinutes())}, ${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`; fit(c, t, LW - M * 2, 16, 11, TX); c.fillText(t, cx, h - 25); }
  return P.aw.length;
}
