// Where everybody stands in the lobby from higher up (js/lobbyfit.js high) and where their names, words and a notice go: sums only,
// no browser, so every size and every number of people is looked at in a few seconds. The page itself: newlobby.test.mjs (crowd)
//   the camera   the ground comes out where the bake says it is (tools/home/high.json), to a pixel
//   people       feet on the ground the pictures keep clear, nobody off the sides, everybody's face clear of everybody in front
//   names        a place for each, at the longest a name goes: off every face, button, INVITE box and each other
//   words        four talking at once and a notice up: a bubble each
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { checker } from './lib/game.mjs';
export default async function run() {
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), C = checker('lobbyfit'), yes = (c, m) => { C.ok(c, m); return !!c; }, w = {}; vm.runInNewContext(fs.readFileSync(ROOT + '/js/lobbyfit.js', 'utf8'), { window: w }); const F = w.LobbyFit;
const T = JSON.parse(fs.readFileSync(ROOT + '/tools/home/high.json', 'utf8'));
for (const wide of [false, true]) { const t = T[wide ? 'wide' : 'tall'], v = F.high({ wide, n: 10, W: t.W, H: t.H, floor: Math.max(...t.ten.map(q => q[1])), top: 0, air: 0 }); C.ok(Math.abs(v.w - t.W) < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1.5, `the picture isn't where it was drawn: ${JSON.stringify([v.x, v.y, v.w, v.h])}`);
  for (const [x, y, , , k] of t.ten) C.ok(v.at.some(q => Math.abs(q.x - x) < 9 && Math.abs(q.y - y) < 3 && Math.abs(q.k - k) < 1.5), `${wide ? 'wide' : 'tall'}: nobody at the table's ${x}, ${y}`); }
// [name, the lobby's own pixels across and down, wide, on its side]: phone, small phone, tablet, computer, phone on its side, and shapes between
const SIZES = [['phone', 390, 844], ['small', 390, 693], ['tablet', 529, 761], ['pc', 1280, 720, 1], ['side', 844, 390, 1, 1], ['iphone in Safari', 393, 708], ['tall', 390, 900], ['squat', 390, 640], ['iPhone SE in Safari', 434, 640], ['small on its side', 720, 392, 1, 1], ['laptop', 1024, 760, 1], ['long', 932, 430, 1, 1]];
// what's said, wrapped at each width the page tries (js/lobbyui.js speak), in letters as wide as an iPhone's
const SAY = ['ONE DAY OLDER!', 'I CAN SEE MY HOUSE FROM HERE', 'GLAD ALL OVER, GLAD ALL OVER', 'NEXT STOP: ISTANBUL. NEW HAIR, LADS'].map(t => { const L = [160, 132, 205, 116].map(m => { const L = [0], W = t.split(' '); for (const x of W) { const c = x.length * 9.6; if (L[L.length - 1] && L[L.length - 1] + 4 + c > m - 27) L.push(c); else L[L.length - 1] += (L[L.length - 1] ? 4 : 0) + c; } return { w: Math.ceil(Math.max(...L) + 27), h: Math.round(L.length * 15.4 + 20), cut: Math.max(...L) > m - 27, thin: W.length > 3 && W.length / L.length < 1.3 }; }).filter(q => !q.cut), G = L.filter(q => !q.thin); return G.length ? G : L; });
const HT = [1.79, 1.72, 1.87, 1.6, 1.78, 1.75, 1.8, 1.68, 1.83, 1.77]; 
for (const [name, W, H, wide, low] of SIZES) for (const n of [5, 6, 7, 8, 9, 10, 15, 20]) {
  const cap = n <= 6 ? 6 : n <= 8 ? 8 : 10, px = low ? 27 : wide ? 56 : Math.max(41, Math.min(55, 50 + (H - 749) * 0.055)), lh = px * 1.5, top = low ? 8 : wide ? 16 : 60, fl = wide ? (low ? 64 : 84) + 32 : 184, at = `${name} ${n}`;
  // (the round buttons with their words, two a side, one under the other)
  const btns = []; for (const x of [low ? 8 : 10, W - (low ? 66 : 82)]) for (let i = 0; i < 2; i++) btns.push({ x: x < W / 2 ? x : x, y: low ? 54 + i * 64 : 62 + i * 69, w: x < W / 2 ? 76 : low ? 60 : 72, h: 60 });
  const v = F.high({ wide: !!wide, n: cap, W, H, floor: H - fl, top: top + lh + (wide ? (low ? 2 : 10) : 40), walls: btns }), who = v.at.slice(0, Math.min(n, 10)).map((q, i) => { const k = q.k / 100, HH = HT[i] * q.k * q.r, y = q.y - (HT[i] - 0.14) * q.k * q.r; return { x: q.x, y: q.y, k, H: HH, z: 6 - q.row, row: q.row, hx: q.x, hy: y, f: { x: q.x - 10.5 * k, y: y - 14.5 * k, w: 21 * k, h: 26.5 * k }, b: { x: q.x - 24 * k, y: q.y - HH, w: 48 * k, h: HH, z: 6 - q.row } }; });
  C.ok(v.x <= 0.5 && v.x + v.w >= W - 0.5 && v.y + v.h >= H - 0.5, `${at}: the picture stops short of the page`);
  who.forEach((q, i) => { C.ok(q.y >= v.ground - 1, `${at}: ${i}'s feet are off the ground`); C.ok(q.b.x >= 0 && q.b.x + q.b.w <= W, `${at}: ${i} is off the side`); C.ok(q.b.y > (low ? 2 : top + lh * 0.9), `${at}: ${i}'s head is up in the name of the game (${Math.round(q.b.y)})`);
    who.forEach((o, j) => { if (o.z > q.z) C.ok(!F.hit(q.f, { x: o.x - 24 * o.k, y: o.y - o.H, w: 48 * o.k, h: o.H }) , `${at}: ${j} is stood in front of ${i}'s face`); }); });
  // what's on the page already: the name of the game, the round buttons with their words, the bottom ones, INVITE boxes, SEE EVERYONE
  const lw = px * 3.2, walls = [{ x: W / 2 - lw / 2, y: top, w: lw, h: lh + px * 0.17 }, { x: 14, y: 8, w: 120, h: 44 }, { x: W - 160, y: 8, w: 146, h: 44 }, { x: 0, y: H - fl + (wide ? 32 : 28), w: W, h: fl }];
  walls.push(...btns); if (n > 10) walls.push({ x: W / 2 - 90, y: low ? 58 : top + lh + 2, w: 180, h: 32 });
  who.forEach((q, i) => { for (const b of walls) C.ok(!F.hit(q.f, b), `${at}: ${i}'s face is behind a button`); });
  const slots = []; for (let i = n; i < cap; i++) { const s = v.at[i], k = s.k / 100, sw = Math.max(46, Math.min(76, 52 * k)), sh = sw * 1.36; slots.push({ x: s.x - sw / 2, y: s.y - 172 * k * s.r + 6, w: sw, h: sh }); } walls.push(...slots);
  const tags = who.map((q, i) => ({ w: i % 3 === 0 ? (wide ? 150 : 104) : i % 3 === 1 ? 38 : wide ? 110 : 84, h: wide ? 20 : 17, i })), faces = who.map(q => q.f), L = F.names({ tags, who, walls: [...walls, ...faces], W });
  L.forEach((q, i) => { if (!yes(!!q, `${at}: no room for ${i}'s name`)) return; for (const b of [...walls, ...faces, ...L.slice(i + 1).filter(Boolean)]) C.ok(!F.hit(q, b), `${at}: ${i}'s name is on something`); C.ok(q.x >= 0 && q.x + q.w <= W, `${at}: ${i}'s name runs off`); C.ok(q.y < who[i].y - who[i].H * 0.3, `${at}: ${i}'s name is down at their feet: ${((who[i].y - q.y) / who[i].H).toFixed(2)}`); C.ok(Math.abs(q.x + q.w / 2 - who[i].x) < q.w / 2 + 24 * who[i].k, `${at}: ${i}'s name is nowhere near them`); });
  const put = [...walls, ...faces, ...L.filter(Boolean)], bod = who.map(q => q.b), nt = F.notice({ shapes: [[Math.min(W - 24, 330), 40], [250, 58], [190, 58], [140, 76]].map(([w, h]) => ({ w, h })), walls: put, bodies: bod, W, H, top: 4 }); C.ok(!!nt, `${at}: no room for a notice`); if (nt) put.push(nt);
  const who4 = [0, 1, Math.min(n - 2, 4), Math.min(n, 10) - 1], said = F.talk(who4.map((i, k4) => ({ m: { x: who[i].hx, y: who[i].hy + who[i].f.h * 0.2 }, shapes: SAY[k4], faces: faces.filter((_, j) => j !== i) })), { walls: put, bodies: bod, W, H });
  const sure = SIZES.findIndex(q => q[0] === name) < 5; if (!sure) C.ok(said.filter(Boolean).length >= 2, `${at}: only ${said.filter(Boolean).length} of 4 can get a word in`);      // (four long ones at once on a very short page: one waits its turn)
  said.forEach((q, k) => { if (!sure && !q) return; if (yes(!!q, `${at}: no room for what ${who4[k]} says`)) for (const b of [...put, ...said.slice(k + 1).filter(Boolean)]) C.ok(!F.hit(q, b), `${at}: what ${who4[k]} says is over something`); });
}
return C;
}
if (process.argv[1] && process.argv[1].endsWith('lobbyfit.test.mjs')) console.log((await run()).fails.join('\n'));
