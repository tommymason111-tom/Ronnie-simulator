// IMPOSTER'S OWN SCREENS on the 512x512 panel (phone, computer and the headset alike: impgames.js's Panel): the pub
// after dark, as a police case. THE LINE-UP (the vote: everyone's mugshot card against the height chart) and the CASE
// FILE at the end (the verdict stamped on it, the imposters' polaroids clipped on, every suspect's role and what
// happened to them, the jobs tally and the MVP). Drawn with menuart.js; the hit boxes stay where imposter.js says.
import { draw as sigDraw } from './signal.js';      // (signal bars on the mugshots)
import { icon, rr, say, grain, layer, paper, stamp, tape, polaroid, clip, tally, ring, button, face, shade, FONT, MONO } from './menuart.js';

const INK = '#2b1b10', PAPER = '#e9d6a7', RED = '#c4161c', BLUE = '#1e4ea8';
// the desk under it all: dark wood, a lamp's pool of light, one dark edge (the only frame: no outline round it on the page)
function desk(g, glow = 'rgba(255,214,140,0.22)') {
  g.drawImage(layer('imp-desk' + glow, 512, 512, (x) => {
    const wd = x.createLinearGradient(0, 0, 512, 512); wd.addColorStop(0, '#3a2416'); wd.addColorStop(1, '#170d07'); x.fillStyle = wd; rr(x, 4, 4, 504, 504, 30); x.fill();
    x.save(); rr(x, 4, 4, 504, 504, 30); x.clip();
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(0,0,0,${0.08 + (i % 3) * 0.05})`; x.lineWidth = 1 + (i % 4); x.beginPath(); const y = i * 21 + (i % 2) * 6; x.moveTo(0, y); x.bezierCurveTo(170, y + 8, 340, y - 10, 512, y + 4); x.stroke(); }
    grain(x, 0, 0, 512, 512, 2); const l = x.createRadialGradient(256, 150, 20, 256, 220, 380); l.addColorStop(0, glow); l.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = l; x.fillRect(0, 0, 512, 512); x.restore();
    x.lineWidth = 8; x.strokeStyle = '#120a05'; rr(x, 4, 4, 504, 504, 30); x.stroke(); x.lineWidth = 1.5; x.strokeStyle = 'rgba(214,170,90,0.55)'; rr(x, 10, 10, 492, 492, 25); x.stroke();
  }), 0, 0);
}
const fateOf = (r) => r.left ? 'LEFT THE PUB' : r.alive ? 'ALIVE' : r.killedBy ? `KILLED BY ${r.killedBy}` : r.votes ? `VOTED OUT (${r.votes})` : 'THROWN OUT';

// THE CASE FILE. d: { mine, side, why, imps: [{ name, img }], rows: [{ name, img, imp, alive, killedBy, left, kills, jobs, votes, me }],
//   jobs: { done, total }, mvp: { name, img, what } | null, host, playB, lobbyB }
const SETTLED = new WeakMap();
export function caseFile(g, d, t) {
  // (it doesn't change once the stamp's down and the photos are in: drawn once more into a picture that's shown from then on)
  const key = d.host ? 'h' : 'g', done = SETTLED.get(d); if (done && done.key === key) { g.drawImage(done.cv, 0, 0); return; }
  if (t > 0.5 && [...d.imps, ...d.rows, d.mvp].every(p => !p || !p.img || p.img.complete)) { const cv = document.createElement('canvas'); cv.width = cv.height = 512; drawCase(cv.getContext('2d'), d, 1); SETTLED.set(d, { key, cv }); g.drawImage(cv, 0, 0); return; }
  drawCase(g, d, t);
}
function drawCase(g, d, t) {
  const imp = d.side === 'imposter', sideCol = imp ? RED : BLUE;
  desk(g, imp ? 'rgba(255,120,100,0.22)' : 'rgba(170,200,255,0.22)');
  g.drawImage(layer('imp-file', 512, 512, (x) => {
    paper(x, 34, 12, 190, 34, { col: shade(PAPER, -0.06), r: 8 }); paper(x, 18, 30, 476, 468, { col: PAPER, r: 8 });
    x.strokeStyle = 'rgba(120,80,30,0.25)'; x.lineWidth = 1; for (let y = 178; y < 420; y += 22) { x.beginPath(); x.moveTo(30, y); x.lineTo(482, y); x.stroke(); }
    say(x, 'CASE No. 0417 · THE OYSTERFLEET', 129, 30, { size: 12, col: INK, maxW: 176, font: MONO, weight: 700 });
    tape(x, 400, -8, 530, 52, { w: 20 });
  }), 0, 0);
  say(g, 'INCIDENT REPORT · LAST ORDERS', 34, 60, { size: 13, col: shade(INK, 0.25), align: 'left', maxW: 290, font: MONO, weight: 700 });
  const vf = say(g, imp ? 'THE IMPOSTERS WIN' : 'THE FAITHFUL WIN', 34, 92, { size: 30, col: INK, align: 'left', maxW: 272 });
  g.font = `900 ${vf}px ${FONT}`; g.fillStyle = sideCol; g.fillRect(34, 110, Math.min(272, g.measureText(imp ? 'THE IMPOSTERS WIN' : 'THE FAITHFUL WIN').width), 4);
  say(g, String(d.why || ''), 34, 128, { size: 14, col: INK, align: 'left', maxW: 300, font: MONO, weight: 700 });
  // the verdict, stamped (it slams down)
  const k = Math.min(1, t / 0.35), sc = 1 + (1 - k) * 1.4; g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.translate(420, 116); g.scale(sc, sc);
  stamp(g, d.mine ? 'VICTORY' : 'DEFEAT', 0, 0, { size: 21, col: d.mine ? BLUE : RED, rot: -0.22, paperCol: PAPER }); g.restore();
  // the imposters' polaroids, clipped on
  say(g, d.imps.length > 1 ? 'THE IMPOSTERS WERE:' : 'THE IMPOSTER WAS:', 34, 147, { size: 13, col: INK, align: 'left', maxW: 210, font: MONO, weight: 700 });
  const n = Math.max(1, d.imps.length), pw = n > 3 ? 48 : n > 2 ? 62 : n > 1 ? 80 : 92, span = 216;      // (four imposters: four smaller photos, 2.31.338)
  d.imps.forEach((p, i) => { const cx = 34 + span * (i + 0.5) / n, cy = 222; polaroid(g, p.img, cx, cy, pw, { rot: [-0.07, 0.06, -0.03, 0.05][i % 4], caption: p.name, ring: RED }); clip(g, cx - 6 + (i % 2 ? 10 : -8), cy - pw * 0.6 - 3, 34); });
  // the jobs and the MVP
  const jx = 262, jw = 220; say(g, 'JOBS DONE', jx, 158, { size: 13, col: INK, align: 'left', maxW: 120, font: MONO, weight: 700 }); say(g, `${d.jobs.done}/${d.jobs.total}`, jx + jw, 158, { size: 16, col: INK, align: 'right', maxW: 90 });
  g.fillStyle = 'rgba(60,35,10,0.18)'; rr(g, jx, 170, jw, 16, 4); g.fill(); g.fillStyle = imp ? '#8a6a3a' : '#2e7d32'; rr(g, jx, 170, jw * Math.min(1, d.jobs.done / Math.max(1, d.jobs.total)), 16, 4); g.fill();
  for (let i = 1; i < 10; i++) { g.fillStyle = 'rgba(43,27,16,0.25)'; g.fillRect(jx + jw * i / 10, 172, 1, 12); }
  if (d.jobs.done && d.jobs.done <= 30) tally(g, d.jobs.done, jx + 2, 194, 18, INK, 6.2);
  if (d.mvp) { const my = 238; g.fillStyle = 'rgba(255,248,225,0.6)'; rr(g, jx, my - 6, jw, 52, 8); g.fill(); g.strokeStyle = 'rgba(43,27,16,0.35)'; g.lineWidth = 1.5; g.setLineDash([4, 3]); rr(g, jx, my - 6, jw, 52, 8); g.stroke(); g.setLineDash([]);
    icon(g, 'star', jx + 18, my + 8, 22, '#c8901a'); say(g, 'MOST VALUABLE', jx + 34, my + 8, { size: 11, col: shade(INK, 0.2), align: 'left', maxW: 120, font: MONO, weight: 700 });
    face(g, d.mvp.img, jx + 18, my + 30, 12, { ring: INK, lw: 2 }); say(g, d.mvp.name, jx + 36, my + 30, { size: 15, col: INK, align: 'left', maxW: 110 }); say(g, d.mvp.what, jx + jw - 8, my + 30, { size: 12, col: sideCol, align: 'right', maxW: 70 }); }
  // every suspect: their role, what happened to them, what they did
  const top = 292; if (d.rival) say(g, d.rival, 478, top - 10, { size: 13, col: RED, align: 'right', maxW: 310 });      // (rivals.js)
  say(g, 'THE SUSPECTS', 34, top - 10, { size: 13, col: INK, align: 'left', maxW: 200, font: MONO, weight: 700 }); g.fillStyle = INK; g.fillRect(34, top, 444, 2);
  const rows = d.rows, cols = rows.length > 14 ? 3 : rows.length > 5 ? 2 : 1, per = Math.ceil(rows.length / cols), rh = Math.min(28, 124 / Math.max(1, per)), cw = 444 / cols;
  rows.forEach((r, i) => { const c = Math.floor(i / per), x = 34 + c * cw, y = top + 6 + (i % per) * rh + rh / 2, fs = Math.min(15, rh * 0.58), dead = !r.alive;
    if (r.me) { g.fillStyle = 'rgba(255,212,0,0.28)'; g.fillRect(x - 2, y - rh / 2 + 1, cw - 6, rh - 2); }
    face(g, r.img, x + rh / 2 - 1, y, rh / 2 - 2, { ring: r.imp ? RED : INK, lw: 2, grey: dead });
    const pill = r.imp ? 'IMPOSTER' : 'FAITHFUL', px = x + rh + 2;
    const dx = r.col ? 12 : 0; if (r.col) { g.beginPath(); g.arc(px + 5, y, 4.5, 0, Math.PI * 2); g.fillStyle = r.col; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.stroke(); }      // (their own colour, pcolors.js) 
    const nameW = (cols === 1 ? 128 : cols === 3 ? cw - rh - 52 : cw - rh - 120) - dx; say(g, r.name + (r.me ? ' (YOU)' : ''), px + dx, y, { size: fs, col: dead ? shade(INK, 0.35) : INK, align: 'left', maxW: nameW });
    const qx = px + nameW + 6, qw = cols === 1 ? 74 : cols === 3 ? 24 : 56; g.fillStyle = r.imp ? RED : BLUE; rr(g, qx, y - fs * 0.62, qw, fs * 1.24, 5); g.fill(); say(g, cols === 1 ? pill : r.imp ? 'IMP' : cols === 3 ? 'OK' : 'GOOD', qx + qw / 2, y + 1, { size: Math.min(11, fs * 0.8), col: '#fff', maxW: qw - 6 });
    if (cols === 1) { say(g, fateOf(r), qx + qw + 8, y, { size: Math.min(12, fs * 0.85), col: dead ? RED : '#2e6b2e', align: 'left', maxW: 128, font: MONO, weight: 700 });
      say(g, r.imp ? `${r.kills} KILL${r.kills === 1 ? '' : 'S'}` : `${r.jobs} JOB${r.jobs === 1 ? '' : 'S'}`, 478, y, { size: Math.min(13, fs * 0.9), col: INK, align: 'right', maxW: 64 }); }
    else if (cols === 2) say(g, r.imp ? `${r.kills} KILLS` : r.left ? 'LEFT' : r.alive ? `${r.jobs} JOBS` : r.killedBy ? 'DEAD' : 'OUT', x + cw - 8, y, { size: Math.min(12, fs * 0.85), col: dead ? RED : INK, align: 'right', maxW: 44 });
    if (dead && !r.left) { g.strokeStyle = RED; g.lineWidth = 2; g.beginPath(); g.moveTo(px - 2, y + 1); g.lineTo(px + Math.min(nameW, 90), y + 1); g.stroke(); } });
  // the way on
  if (d.host) button(g, d.playB, 'PLAY AGAIN', { ic: 'play', bg: '#2b6b3a', ink: '#f6ecd0', size: 21 });
  else say(g, 'THE HOST CAN PLAY AGAIN', d.playB.x + d.playB.w / 2, d.playB.y + d.playB.h / 2, { size: 14, col: shade(INK, 0.2), maxW: d.playB.w, font: MONO, weight: 700 });
  button(g, d.lobbyB, 'LOBBY', { ic: 'back', bg: '#4a3628', ink: '#f6ecd0', size: 21 });
}

// THE LINE-UP (the vote). d: { title, sub, left, list: [{ id, name, img, alive, me, sel, mine, voted, votes, team }], res, ghost, myVote, pick, skipped,
//   skipB, okB, card(i) }
// (9 to 20 players: a small mugshot card, 118x66: the face, the name under it, the stamps and votes beside the face)
function smallCard(g, p, b, d) {
  g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = !p.alive ? '#8d877b' : p.sel ? '#fff4cf' : '#efe5cc'; rr(g, b.x, b.y, b.w, b.h, 6); g.fill(); g.restore();
  if (p.team) { g.lineWidth = 3; g.strokeStyle = RED; rr(g, b.x, b.y, b.w, b.h, 6); g.stroke(); }
  g.fillStyle = '#fff'; g.fillRect(b.x + 5, b.y + 4, 42, 42); g.fillStyle = '#555'; g.fillRect(b.x + 7, b.y + 6, 38, 38); if (p.img && p.img.complete && p.img.naturalWidth) { if (!p.alive) g.filter = 'grayscale(1) brightness(0.7)'; g.drawImage(p.img, b.x + 7, b.y + 6, 38, 38); g.filter = 'none'; }
  if (!p.alive) { g.strokeStyle = RED; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x + 9, b.y + 8); g.lineTo(b.x + 43, b.y + 42); g.moveTo(b.x + 43, b.y + 8); g.lineTo(b.x + 9, b.y + 42); g.stroke(); }
  say(g, p.name + (p.me ? ' (YOU)' : ''), b.x + 6, b.y + 56, { size: 12, col: !p.alive ? '#4a4438' : INK, align: 'left', maxW: b.w - 12 });
  sigDraw(g, p.sig, b.x + b.w - 19, b.y + 44, 8);
  if (!p.alive) stamp(g, 'DEAD', b.x + b.w - 33, b.y + 25, { size: 11, col: RED, rot: -0.2, paperCol: '#8d877b' });
  else if (p.mine) stamp(g, 'VOTED', b.x + b.w - 33, b.y + 25, { size: 10, col: '#1d7a2c', rot: -0.15, paperCol: '#efe5cc' });
  if (p.voted && !d.res) { g.fillStyle = '#1d7a2c'; g.beginPath(); g.arc(b.x + b.w - 8, b.y + 8, 8, 0, 7); g.fill(); icon(g, 'check', b.x + b.w - 8, b.y + 8, 11, '#fff'); }
  if (d.res && p.votes) { const n = Math.min(p.votes, 4); tally(g, p.votes, b.x + b.w - 8 - n * 5.5 - (p.votes > 4 ? 8 : 0), b.y + 32, 16, RED, 5.5); }
  if (p.sel) ring(g, b.x, b.y, b.w, b.h, '#e0161c', 4);
}
export function lineUp(g, d, t) {
  desk(g, 'rgba(140,170,255,0.18)');
  g.drawImage(layer('imp-wall', 512, 512, (x) => {
    const w = x.createLinearGradient(0, 84, 0, 440); w.addColorStop(0, '#4a4f5c'); w.addColorStop(1, '#2c3039'); x.fillStyle = w; rr(x, 14, 84, 484, 356, 14); x.fill();
    x.save(); rr(x, 14, 84, 484, 356, 14); x.clip(); grain(x, 14, 84, 484, 356, 1.2);
    for (let y = 96, i = 0; y < 440; y += 16, i++) { x.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.1)'; x.fillRect(14, y, i % 4 === 0 ? 484 : 26, i % 4 === 0 ? 2 : 1); if (i % 4 === 0) say(x, `${7 - i / 4}'`, 492, y - 7, { size: 10, col: 'rgba(255,255,255,0.45)', align: 'right', maxW: 30 }); }
    x.restore();
    x.fillStyle = '#120a05'; rr(x, 14, 14, 484, 62, 12); x.fill(); x.strokeStyle = 'rgba(214,170,90,0.6)'; x.lineWidth = 1.5; rr(x, 18, 18, 476, 54, 9); x.stroke();
  }), 0, 0);
  say(g, d.res ? 'THE VOTES ARE IN' : 'WHO IS THE IMPOSTER?', 30, 36, { size: 24, col: '#f3e3b8', align: 'left', maxW: 350 });
  say(g, d.sub, 30, 60, { size: 13, col: '#ffab40', align: 'left', maxW: 350, font: MONO, weight: 700 });
  // the clock: a red LED box
  const hot = d.left < 15 && !d.res; g.fillStyle = '#1d0303'; rr(g, 398, 24, 92, 42, 8); g.fill(); g.strokeStyle = hot ? '#ff3b3b' : '#6a1a1a'; g.lineWidth = 2; rr(g, 398, 24, 92, 42, 8); g.stroke();
  icon(g, 'clock', 420, 45, 22, hot ? '#ff5252' : '#ff9a8a'); say(g, d.res ? '--' : `${d.left}s`, 466, 46, { size: 22, col: hot && Math.floor(t * 2) % 2 ? '#ff9a8a' : '#ff3b3b', maxW: 54 });
  d.list.forEach((p, i) => { const b = d.card(i); if (b.y > 440) return;
    if (b.c) return smallCard(g, p, b, d);
    // the mugshot card
    g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = !p.alive ? '#8d877b' : p.sel ? '#fff4cf' : '#efe5cc'; rr(g, b.x, b.y, b.w, b.h, 6); g.fill(); g.restore();
    g.fillStyle = 'rgba(196,22,28,0.55)'; g.fillRect(b.x + 4, b.y + 9, b.w - 8, 1.5); g.fillStyle = 'rgba(30,78,168,0.18)'; for (let ly = b.y + 22; ly < b.y + b.h - 4; ly += 11) g.fillRect(b.x + 60, ly, b.w - 66, 1);
    if (p.team) { g.lineWidth = 3; g.strokeStyle = RED; rr(g, b.x, b.y, b.w, b.h, 6); g.stroke(); }
    g.fillStyle = '#fff'; g.fillRect(b.x + 6, b.y + 4, 48, 48); g.fillStyle = '#555'; g.fillRect(b.x + 8, b.y + 6, 44, 44); if (p.img && p.img.complete && p.img.naturalWidth) { if (!p.alive) g.filter = 'grayscale(1) brightness(0.7)'; g.drawImage(p.img, b.x + 8, b.y + 6, 44, 44); g.filter = 'none'; }
    if (!p.alive) { g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.moveTo(b.x + 10, b.y + 8); g.lineTo(b.x + 50, b.y + 48); g.moveTo(b.x + 50, b.y + 8); g.lineTo(b.x + 10, b.y + 48); g.stroke(); }
    say(g, p.name + (p.me ? ' (YOU)' : ''), b.x + 62, b.y + 30, { size: 16, col: !p.alive ? '#4a4438' : INK, align: 'left', maxW: 126 });
    sigDraw(g, p.sig, b.x + 63, b.y + 45, 8);
    if (!p.alive) stamp(g, 'DEAD', b.x + b.w - 34, b.y + 30, { size: 12, col: RED, rot: -0.2, paperCol: '#8d877b' });
    else if (p.mine) stamp(g, 'VOTED', b.x + b.w - 36, b.y + 30, { size: 11, col: '#1d7a2c', rot: -0.15, paperCol: '#efe5cc' });
    if (p.voted && !d.res) { g.fillStyle = '#1d7a2c'; g.beginPath(); g.arc(b.x + b.w - 6, b.y + 6, 10, 0, 7); g.fill(); icon(g, 'check', b.x + b.w - 6, b.y + 6, 14, '#fff'); }
    if (d.res && p.votes) tally(g, p.votes, b.x + b.w - 8 - Math.min(5, p.votes) * 6.5 - (p.votes > 5 ? 10 : 0), b.y + 18, 20, RED, 6.5);
    if (p.sel) ring(g, b.x, b.y, b.w, b.h, '#e0161c', 4);
  });
  if (d.res) { say(g, 'SKIPPED', 200, 476, { size: 20, col: '#e8dcc0', align: 'right', maxW: 140 }); if (d.skipped) tally(g, d.skipped, 214, 464, 24, '#e8dcc0', 7); else say(g, 'NONE', 214, 476, { size: 18, col: '#e8dcc0', align: 'left', maxW: 80 }); return; }
  if (d.ghost) { icon(g, 'ghost', 112, 476, 26, '#cfe0ff'); say(g, 'GHOSTS CAN\'T VOTE', 132, 476, { size: 20, col: '#cfe0ff', align: 'left', maxW: 300 }); return; }
  if (d.myVote) { icon(g, 'check', 40, 476, 24, '#9cff9c'); say(g, d.myVote === 'skip' ? 'YOU SKIPPED · WAITING FOR THE OTHERS' : `YOU VOTED ${d.myName} · WAITING`, 58, 476, { size: 17, col: '#9cff9c', align: 'left', maxW: 430 }); return; }
  if (d.talk > 0) { icon(g, 'clock', 40, 476, 24, '#ffab40'); say(g, `TALK IT THROUGH · VOTING OPENS IN ${d.talk}s`, 58, 476, { size: 17, col: '#ffab40', align: 'left', maxW: 430 }); return; }      // (talk first, 2.31.345)
  button(g, d.skipB, 'SKIP VOTE', { ic: 'cross', bg: '#5b5246', ink: '#f3e3b8', size: 18 });
  button(g, d.okB, d.pick ? `VOTE ${d.pickName}` : 'PICK SOMEONE', { ic: 'ballot', bg: d.pick ? '#b3121a' : '#3e3832', ink: d.pick ? '#fff' : '#a89c86', size: 17 });
}
