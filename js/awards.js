// END-OF-GAME AWARDS: what you got up to this game, counted as you play (main.js), and the three funniest awards that
// fit stamped onto the bottom of your receipt. Each player gets their own (in multiplayer too: the receipt's lines are
// the host's, the awards are yours). Every award needs you to have actually done the thing; nothing fits, you get the
// participation medal.
import { heard, newGame } from './progress.js';      // (and for good: the trophies and the gun camos)
import { endLine, newGame as newRivals } from './rivals.js';
import { theme, rosette, grain, rr as rrect, FONT } from './menuart.js';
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
  const s = { ...stats, ...extra }; s.secs = (performance.now() - (stats.t0 || performance.now())) / 1000;
  const got = AWARDS.map(f => { try { return f(s); } catch (e) { return null; } }).filter(a => a && a[3] > 0).sort((a, b) => b[3] - a[3]).slice(0, 3), grudge = endLine();
  if (grudge) got.splice(0, got.length, ['\uE06A', 'RIVALRY', grudge, 99], ...got.slice(0, 2));      // (rivals.js: who beat who, when it's worth saying)
  return got.length ? got : [MEDAL];
}
export const AWARD_COUNT = AWARDS.length;

// ---------------------------------------------------------------- THE RECEIPT (modes.js holds it up at the end of a game)
// A till roll in the mode's own look (menuart.js's theme()): a printed header (the pub's shift report on a chalkboard
// band, the eat-off's weigh-in poster, Ian's gingham, Date Night's film strip and the bill, the boss fight's hazard
// stripes, the supermarket's own stripes, Search & Destroy's camouflage), dotted leaders to every figure, the awards
// stamped on with a drawn rosette each (no emoji: they're decoration here), a barcode, torn ends. shown: how many
// awards have landed so far (null = all). Returns how many awards fitted.
const RC = {
  roam: { title: 'RONNIE SIMULATOR', sub: '*** OFFICIAL RECEIPT ***', acc: '#1e4ea8', band: 'plain' },
  rp: { title: 'THE OYSTERFLEET', sub: 'SHIFT REPORT · Z READING', acc: '#1f6b33', band: 'chalk', stain: '#8a5a2a' },
  eat: { title: 'OFFICIAL WEIGH-IN', sub: 'TALE OF THE TAPE', acc: '#b3121a', band: 'poster' },
  bbq: { title: 'IAN\'S BARBECUE', sub: 'GRILL REPORT · WELL DONE', acc: '#d9481c', band: 'gingham' },
  dn: { title: 'DATE NIGHT', sub: 'THE BILL · TABLE FOR TWO', acc: '#a0207e', band: 'film', stain: '#7a1030' },
  boss: { title: 'BOSS FIGHT', sub: 'OFFICIAL FIGHT RESULT', acc: '#c62828', band: 'hazard' },
  sweep: { title: 'SUPERMARKET SWEEP', sub: 'THANK YOU FOR SHOPPING', acc: '#00408a', band: 'stripes' },
  sd: { title: 'AFTER-ACTION REPORT', sub: 'SEARCH & DESTROY', acc: '#4b5d2a', band: 'camo' },
  imp: { title: 'THE OYSTERFLEET', sub: 'INCIDENT REPORT', acc: '#8f1015', band: 'plain' }, ph: { title: 'PROP HUNT', sub: 'PRIZE TICKET', acc: '#d62828', band: 'stripes' },
};
const unEmoji = (s) => String(s).replace(/\p{Extended_Pictographic}|\p{Co}|[\u{1F3FB}-\u{1F3FF}]|\uFE0F|\u200D/gu, '').replace(/\s{2,}/g, ' ').trim();
const STAMP_INK = ['#c8102e', '#1e4ea8', '#15803d'];
function fitLeft(c, s, x, y, maxW, size, col) { let f = size; c.font = `bold ${f}px monospace`; while (c.measureText(s).width > maxW && f > 11) { f--; c.font = `bold ${f}px monospace`; } c.fillStyle = col; c.fillText(s, x, y); return c.measureText(s).width; }
function oneLine(g, text, x, y, maxW, size, col, font) { let f = size; g.font = `900 ${f}px ${font}`; while (g.measureText(text).width > maxW && f > 10) { f--; g.font = `900 ${f}px ${font}`; } g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, x, y); }
function band(c, w, T) {
  const y0 = 16, bh = 104, A = T.acc; let k = 9; const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  c.save(); c.beginPath(); c.rect(14, y0, w - 28, bh); c.clip();
  if (T.band === 'chalk') { c.fillStyle = '#26302a'; c.fillRect(0, y0, w, bh); grain(c, 0, y0, w, bh, 2.5); c.strokeStyle = '#8a5a2a'; c.lineWidth = 8; c.strokeRect(18, y0 + 4, w - 36, bh - 8); }
  else if (T.band === 'poster') { c.fillStyle = '#111'; c.fillRect(0, y0, w, bh); c.fillStyle = A; for (let i = -2; i < 14; i++) { c.beginPath(); c.moveTo(i * 48, y0 + bh); c.lineTo(i * 48 + 24, y0 + bh); c.lineTo(i * 48 + 84, y0); c.lineTo(i * 48 + 60, y0); c.fill(); } c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, y0 + 18, w, 66); }
  else if (T.band === 'gingham') { c.fillStyle = '#fff'; c.fillRect(0, y0, w, bh); c.fillStyle = 'rgba(214,40,40,0.45)'; for (let x = 0; x < w; x += 26) c.fillRect(x, y0, 13, bh); for (let y = y0; y < y0 + bh; y += 26) c.fillRect(0, y, w, 13); c.fillStyle = 'rgba(40,20,10,0.78)'; c.fillRect(0, y0 + 20, w, 64); }
  else if (T.band === 'film') { c.fillStyle = '#120409'; c.fillRect(0, y0, w, bh); c.fillStyle = '#fbf5f8'; for (let x = 18; x < w; x += 28) { c.fillRect(x, y0 + 6, 14, 9); c.fillRect(x, y0 + bh - 15, 14, 9); } }
  else if (T.band === 'hazard') { c.fillStyle = '#f0b440'; c.fillRect(0, y0, w, bh); c.fillStyle = '#111'; for (let i = -4; i < 20; i++) { c.beginPath(); c.moveTo(i * 36, y0); c.lineTo(i * 36 + 18, y0); c.lineTo(i * 36 + 18 + bh * 0.6, y0 + bh); c.lineTo(i * 36 + bh * 0.6, y0 + bh); c.fill(); } c.fillStyle = A; c.fillRect(0, y0 + 20, w, 64); }
  else if (T.band === 'stripes') { c.fillStyle = A; c.fillRect(0, y0, w, bh); c.fillStyle = '#ffd27a'; c.fillRect(0, y0 + bh - 16, w, 8); c.fillRect(0, y0 + 6, w, 4); }
  else if (T.band === 'camo') { c.fillStyle = '#4b5d2a'; c.fillRect(0, y0, w, bh); for (let i = 0; i < 26; i++) { c.fillStyle = ['#2f3b1a', '#6b7a3c', '#3a2e1c'][i % 3]; c.beginPath(); c.ellipse(r() * w, y0 + r() * bh, 20 + r() * 30, 10 + r() * 14, r() * 3, 0, 7); c.fill(); } c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, y0 + 20, w, 64); }
  c.restore();
  const plain = T.band === 'plain'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; let f = 40; c.font = `900 ${f}px ${FONT}`; while (c.measureText(T.title).width > w - 70 && f > 20) { f -= 2; c.font = `900 ${f}px ${FONT}`; }
  if (!plain) { c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineJoin = 'round'; c.strokeText(T.title, w / 2, 66); }
  c.fillStyle = plain ? '#111' : '#fff'; c.fillText(T.title, w / 2, 66);
  c.font = '20px monospace'; c.fillStyle = plain ? '#111' : T.band === 'chalk' ? '#f5d76e' : T.band === 'stripes' ? '#ffd27a' : '#f0b440'; c.fillText(T.sub, w / 2, 96);
}
// your own numbers for the receipt's YOUR GAME row: the four that say most about how you played (anything you did; the
// time always, so there's a row even for a quiet game)
function statTiles() {
  const s = stats, secs = (performance.now() - (s.t0 || performance.now())) / 1000, out = [];
  const add = (lab, v, show) => { if (v > 0) out.push([lab, show ?? String(Math.round(v))]); };
  add('BITES', s.bites); add('BEST COMBO', s.combo >= 2 ? s.combo : 0, 'x' + s.combo); add('KILLS', s.sdKills); add('HITS', s.hits); add('THROWN', s.throws);
  add('DRINKS', s.drinks); add('SERVED', s.served); add('TIPS', s.tips >= 0.01 ? s.tips : 0, '£' + (s.tips || 0).toFixed(2)); add('GOT HIT', s.ouch); add('POWER-UPS', s.powers);
  add('WALKED', s.walk >= 1 ? s.walk : 0, Math.round(s.walk || 0) + 'm'); add('EMOTES', s.emotes);
  const t = Math.round(secs), tile = ['PLAYED', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`];
  return secs >= 5 ? [...out.slice(0, 3), tile] : out.slice(0, 4);
}
// (the canvas's state is put back however the drawing ends. A receipt from a bad message (lines that weren't a list of
// [label, figure] pairs: mpsync.js on_end) threw half way, after the torn-paper clip and before its restore, so the
// canvas kept the clip, one more inside the last each time: 545 deep after a room's worth of them, every receipt after
// drawn under all of them, and GitHub's software graphics went down under the pile (the page started again; netfuzz,
// every run from 2.31.294 to .406, 2026-12-14). Only lists are drawn now, and the clip always goes)
export function drawReceipt(c, w, h, lines, awards, shown, mode) {
  lines = Array.isArray(lines) ? lines.filter(l => Array.isArray(l)) : [];
  c.save(); try { return paintReceipt(c, w, h, lines, awards, shown, mode); } finally { c.restore(); }
}
function paintReceipt(c, w, h, lines, awards, shown, mode) {
  const T = RC[theme(mode)] || RC.roam, ink = '#161616';
  c.clearRect(0, 0, w, h);
  // the paper: torn top and bottom, a soft curl of shade down the sides, thermal-print speckle, a glass's ring on some
  c.beginPath(); c.moveTo(0, 9); for (let x = 0; x <= w; x += 16) c.lineTo(x, x / 16 % 2 ? 0 : 9); c.lineTo(w, h - 9); for (let x = w; x >= 0; x -= 16) c.lineTo(x, x / 16 % 2 ? h : h - 9); c.closePath(); c.clip();
  c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, w, h); const sd = c.createLinearGradient(0, 0, w, 0); sd.addColorStop(0, 'rgba(120,100,60,0.16)'); sd.addColorStop(0.12, 'rgba(0,0,0,0)'); sd.addColorStop(0.88, 'rgba(0,0,0,0)'); sd.addColorStop(1, 'rgba(120,100,60,0.16)'); c.fillStyle = sd; c.fillRect(0, 0, w, h);
  grain(c, 0, 0, w, h, 0.8);
  if (T.stain) { c.strokeStyle = T.stain; c.globalAlpha = 0.16; c.lineWidth = 9; c.beginPath(); c.arc(w - 92, h * 0.42, 62, 0.3, Math.PI * 2 - 0.5); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(w - 90, h * 0.42 + 3, 52, 1, Math.PI * 1.7); c.stroke(); c.globalAlpha = 1; }
  band(c, w, T);
  const d = new Date(), p2 = (n) => String(n).padStart(2, '0'); c.fillStyle = ink; c.textAlign = 'center'; c.font = '17px monospace'; c.fillText(`TILL 04 · ${p2(d.getHours())}:${p2(d.getMinutes())} · ${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`, w / 2, 140);
  // the lines: each label, a dotted leader, its figure; a heading on its own with a bar of the mode's colour
  // YOUR GAME: a row of tiles with your own numbers from the awards' counters (bites, best combo, throws...), under the lines
  const tiles = statTiles(), TH = tiles.length ? 84 : 0;
  // (a room of twenty: a list of people (a team's damage '· NAME', the placings '1. NAME') longer than the receipt has room
  // for goes into two columns, and if it's still too long everything closes up a little: the end of the list, and the
  // lines under it, used to fall off the bottom)
  const isList = (l) => l[1] !== '' && /^(· |\d+\. )/.test(String(l[0]));
  let rows = lines.map(l => ({ l, h: l[1] === '' ? 44 : 34 })); const sum = () => rows.reduce((a, r) => a + r.h, 0);
  const AW = 66, room = h - 112 - 40 - 150 - sum() - TH;
  const aw = awards.slice(0, Math.max(1, Math.min(awards.length, Math.floor(room / AW)))), awTop = h - 112 - 40 - aw.length * AW, avail = awTop - 8 - 172, span = () => sum() - (rows.length ? rows[rows.length - 1].h : 0);      // (the last line starts by awTop - 8)
  if (span() > avail) { const out = []; for (let i = 0; i < rows.length; i++) { const r = rows[i], n = rows[i + 1]; if (isList(r.l) && n && isList(n.l)) { out.push({ pair: [r.l, n.l], h: 34 }); i++; } else out.push(r); } rows = out; }
  const z = Math.max(0.55, Math.min(1, avail / Math.max(1, span())));
  const row = (k0, v, x0, x1, y, size) => { const k = unEmoji(k0), vs = unEmoji(v); c.font = `bold ${size}px monospace`; const vw = c.measureText(vs).width, kw = fitLeft(c, k, x0, y, x1 - x0 - 16 - vw, size, ink);
    c.font = `bold ${size}px monospace`; c.fillStyle = ink; c.textAlign = 'right'; c.fillText(vs, x1, y); c.textAlign = 'left';
    c.fillStyle = 'rgba(0,0,0,0.35)'; for (let x = x0 + kw + 8; x < x1 - vw - 8; x += 7) c.fillRect(x, y - 5, 2, 2); };
  let y = 172; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  for (const r of rows) { if (y > awTop - 7.5) break; const fs = Math.round(21 * z);
    if (r.pair) { const mid = w / 2; row(r.pair[0][0], r.pair[0][1], 24, mid - 10, y, Math.round(18 * z)); row(r.pair[1][0], r.pair[1][1], mid + 10, w - 24, y, Math.round(18 * z)); y += r.h * z; continue; }
    const [k0, v] = r.l;
    if (v === '') { const k = unEmoji(k0); c.fillStyle = T.acc; c.fillRect(24, y - 22 * z, 5, 26 * z); fitLeft(c, k, 36, y - 2, w - 64, Math.round(20 * z), T.acc); y += 44 * z; continue; }
    row(k0, v, 24, w - 24, y, fs); y += 34 * z; }
  if (tiles.length && y + TH - 14 <= awTop) { const n = tiles.length, gap = 8, tw = (w - 48 - gap * (n - 1)) / n, ty = y - 14;
    c.fillStyle = T.acc; c.fillRect(24, ty, 5, 18); c.textAlign = 'left'; c.font = 'bold 16px monospace'; c.fillText('YOUR GAME', 36, ty + 15);
    tiles.forEach(([lab, val], i) => { const x = 24 + i * (tw + gap), y1 = ty + 24; c.strokeStyle = T.acc; c.lineWidth = 2; rrect(c, x, y1, tw, 50, 8); c.stroke();
      c.fillStyle = T.acc; c.globalAlpha = 0.08; rrect(c, x, y1, tw, 50, 8); c.fill(); c.globalAlpha = 1; c.textAlign = 'center';
      let f = 26; c.font = `900 ${f}px ${FONT}`; while (c.measureText(val).width > tw - 10 && f > 12) { f -= 2; c.font = `900 ${f}px ${FONT}`; } c.fillStyle = ink; c.fillText(val, x + tw / 2, y1 + 28);
      f = 12; c.font = `bold ${f}px monospace`; while (c.measureText(lab).width > tw - 8 && f > 8) { f--; c.font = `bold ${f}px monospace`; } c.fillStyle = '#555'; c.fillText(lab, x + tw / 2, y1 + 44); });
    c.textAlign = 'left'; y += TH; }
  // AWARDS: each one a stamped box with a rosette, landing one after another (modes.js's stampAwards)
  const awY = Math.min(awTop, y + 4); c.textAlign = 'center'; c.font = `900 26px ${FONT}`; const hw = c.measureText('AWARDS').width; c.fillStyle = ink; c.fillText('AWARDS', w / 2, awY + 26);
  for (const sx of [-1, 1]) { const x = w / 2 + sx * (hw / 2 + 22); c.fillStyle = T.acc; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 5 : 12; c.lineTo(x + Math.cos(a) * rr, awY + 17 + Math.sin(a) * rr); } c.fill(); c.fillRect(sx < 0 ? x - 78 : x + 18, awY + 16, 60, 2); }
  aw.forEach((a, i) => { const k = shown == null ? 1 : Math.max(0, Math.min(1, shown - i)); if (k <= 0) return;
    const y0 = awY + 40 + i * AW, col = i === 0 ? T.acc : STAMP_INK.filter(x => x !== T.acc)[(i - 1) % 2], s = 1 + (1 - k) * 0.9;
    c.save(); c.translate(w / 2, y0 + AW / 2 - 4); c.rotate((i % 2 ? 0.8 : -0.8) * Math.PI / 180 * (0.5 + k)); c.scale(s, s); c.globalAlpha = Math.min(1, k * 1.6);
    c.strokeStyle = col; c.lineWidth = 4; rrect(c, -w / 2 + 22, -AW / 2 + 6, w - 44, AW - 12, 10); c.stroke(); c.lineWidth = 1.5; rrect(c, -w / 2 + 28, -AW / 2 + 12, w - 56, AW - 24, 6); c.stroke();
    rosette(c, -w / 2 + 56, -6, 15, col);
    oneLine(c, unEmoji(a[1]), -w / 2 + 84, -9, w - 128, 19, col, FONT); oneLine(c, unEmoji(a[2]), -w / 2 + 84, 12, w - 128, 14, '#333', 'monospace');
    c.restore(); });
  // the foot: a barcode (made from the lines) and the thanks
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '20px monospace'; c.fillStyle = ink; c.fillText('------------------------------------', w / 2, h - 96);
  let hs = 7; for (const [k, v] of lines) for (const ch of String(k) + String(v)) hs = (hs * 31 + ch.charCodeAt(0)) >>> 0;
  for (let x = 130; x < w - 130;) { hs = (hs * 1103515245 + 12345) >>> 0; const bw = 1 + ((hs >> 8) & 3); if ((hs >> 12) & 1) c.fillRect(x, h - 86, bw, 26); x += bw + 1; }
  c.font = '16px monospace'; c.fillText('Thank you for eating with us.', w / 2, h - 40); c.fillText('Tap PLAY AGAIN for another go.', w / 2, h - 20);
  return aw.length;
}
