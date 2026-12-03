// THE TELLY: every TV in a level shows real (made-up) programmes: the football, the news, game shows, adverts. Each
// programme is a little drawing on a 256x144 canvas that moves over 10-30s (no footage, no real channels, teams,
// players or tunes: all invented). Each TV plays one, cuts through a blip of static to another (never the same one
// twice running, never what another TV is showing). A screen is only redrawn ~12 times a second, and only while it's
// near and in view; a smashed TV (or one showing a video, tv.js) is left alone.
import * as THREE from 'three';

export const W = 256, H = 144;
const F = 'Arial, Helvetica, sans-serif', FPS = 12, NEAR = 22, BLIP = 0.45;

// ------------------------------------------------------------------ drawing helpers
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const pick = (a, s, i = 0) => a[Math.floor(hash(s + i * 7.13) * a.length) % a.length];
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
function box(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function dot(g, c, x, y, r) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, 7); g.fill(); }
// (mw: squeezed narrower rather than running off the screen; 0 for none)
function txt(g, s, x, y, px, c = '#fff', al = 'left', b = 'bold', mw = W - 8) { g.font = `${b} ${px}px ${F}`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; if (mw) g.fillText(s, x, y, mw); else g.fillText(s, x, y); }
function line(g, c, w, ...p) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
// a strip along the bottom with words running through it
function ticker(g, t, words, bg = '#c8102e', label = 'NEWS') {
  box(g, '#111', 0, H - 15, W, 15); g.font = `bold 10px ${F}`; const s = words.join('   •   '), sw = g.measureText(s).width + 60, x = 52 + W - ((t * 38) % (sw + W - 52));
  g.save(); g.beginPath(); g.rect(50, H - 15, W - 50, 15); g.clip(); txt(g, s, x, H - 7.5, 10, '#fff', 'left', 'bold', 0); g.restore();
  box(g, bg, 0, H - 15, 50, 15); txt(g, label, 25, H - 7.5, 9, '#fff', 'center');
}
// the channel's own little badge in the corner
function badge(g, name, c = 'rgba(255,255,255,0.75)') { g.font = `bold 9px ${F}`; const w = g.measureText(name).width + 8; box(g, 'rgba(0,0,0,0.35)', W - w - 4, 4, w, 13); txt(g, name, W - w / 2 - 4, 10.5, 9, c, 'center'); }
// a caption across the lower third
function caption(g, top, sub, c = '#1d3fa8', y = H - 42) { box(g, c, 8, y, W - 16, 15); txt(g, top, 13, y + 7.5, 10, '#fff', 'left', 'bold', W - 26); if (sub) { box(g, 'rgba(255,255,255,0.92)', 8, y + 15, W - 16, 12); txt(g, sub, 13, y + 21, 8.5, '#111', 'left', 'bold', W - 26); } }
// a person from the chest up (studio shots): suit, skin, hair; their mouth moves while they talk
function person(g, x, y, sc, { suit = '#223', skin = '#f1c7a5', hair = '#3a2a1a', tie = '#c8102e', t = 0, talk = 1, bald = false, wide = 1, seed = 0 } = {}) {
  g.fillStyle = suit; g.beginPath(); g.ellipse(x, y + 26 * sc, 22 * sc * wide, 16 * sc, 0, Math.PI, 0); g.fill(); box(g, suit, x - 22 * sc * wide, y + 26 * sc, 44 * sc * wide, 30 * sc);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 6 * sc, y + 11 * sc); g.lineTo(x + 6 * sc, y + 11 * sc); g.lineTo(x, y + 24 * sc); g.fill();
  if (tie) { g.fillStyle = tie; g.beginPath(); g.moveTo(x - 2 * sc, y + 13 * sc); g.lineTo(x + 2 * sc, y + 13 * sc); g.lineTo(x + 3 * sc, y + 26 * sc); g.lineTo(x - 3 * sc, y + 26 * sc); g.fill(); }
  box(g, skin, x - 4 * sc, y + 6 * sc, 8 * sc, 7 * sc);
  g.fillStyle = skin; g.beginPath(); g.ellipse(x, y, 10 * sc * Math.sqrt(wide), 12 * sc, 0, 0, 7); g.fill();
  if (!bald) { g.fillStyle = hair; g.beginPath(); g.ellipse(x, y - 6 * sc, 10.5 * sc * Math.sqrt(wide), 7 * sc, 0, Math.PI, 0); g.fill(); }
  const blink = hash(Math.floor(t * 3) + seed) > 0.9 ? 0.3 : 1.6;
  box(g, '#222', x - 5 * sc, y - 2 * sc, 2.4 * sc, blink * sc); box(g, '#222', x + 2.6 * sc, y - 2 * sc, 2.4 * sc, blink * sc);
  const m = talk ? (0.6 + Math.abs(Math.sin(t * 13 + seed)) * 2.6) * sc : 0.8 * sc;
  g.fillStyle = '#7a2a2a'; g.beginPath(); g.ellipse(x, y + 6 * sc, 3.2 * sc, m, 0, 0, 7); g.fill();
}
// a tiny footballer on a wide shot: kit colour, running legs
function fig(g, x, y, c, t, run = 1, s = 1) {
  const l = Math.sin(t * 14 + x) * 2.2 * run * s;
  line(g, '#222', 1.4 * s, x - 1 * s, y + 3 * s, x - 1 * s + l, y + 8 * s); line(g, '#222', 1.4 * s, x + 1 * s, y + 3 * s, x + 1 * s - l, y + 8 * s);
  box(g, c, x - 2.5 * s, y - 3 * s, 5 * s, 7 * s); dot(g, '#f0c8a0', x, y - 5 * s, 2.2 * s);
}
// the pitch from the gantry (scrolls with ox)
function pitch(g, ox = 0, mud = 0) {
  for (let i = -1; i < 12; i++) { const x = i * 28 - (ox % 56); box(g, i % 2 ? '#2f8f3c' : '#36a046', x, 0, 28, H); }
  if (mud) { g.globalAlpha = mud; for (let i = 0; i < 9; i++) dot(g, '#5a4020', (hash(i) * 400 - ox * 0.5) % 300, 30 + hash(i + 9) * 100, 10 + hash(i + 3) * 18); g.globalAlpha = 1; }
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.2; g.strokeRect(-ox * 0.5 + 10, 18, 420, H - 30);
  line(g, 'rgba(255,255,255,0.85)', 1.2, 220 - ox * 0.5, 18, 220 - ox * 0.5, H - 12); g.beginPath(); g.arc(220 - ox * 0.5, H / 2 + 3, 20, 0, 7); g.stroke();
}
function bug(g, a, b, sa, sb, clock, c1 = '#c8102e', c2 = '#1d3fa8') {
  box(g, 'rgba(10,10,20,0.85)', 6, 5, 108, 14); box(g, c1, 6, 5, 4, 14); box(g, c2, 110, 5, 4, 14);
  txt(g, a, 13, 12, 9); txt(g, `${sa}-${sb}`, 52, 12, 9, '#ffd400', 'center'); txt(g, b, 64, 12, 9); box(g, '#eee', 116, 5, 32, 14); txt(g, clock, 132, 12, 9, '#111', 'center');
}
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function studio(g, c1, c2) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function desk(g, c = '#d8dde8', y = 104) { box(g, c, 0, y, W, H - y); box(g, 'rgba(0,0,0,0.2)', 0, y, W, 3); }
function lights(g, t, n, y, cols, r = 3) { for (let i = 0; i < n; i++) dot(g, (Math.floor(t * 6) + i) % 2 ? cols[0] : cols[1], 8 + i * (W - 16) / (n - 1), y, r); }

// ------------------------------------------------------------------ the made-up world
const TEAMS = [['KRF', 'KINGS ROAD FC', '#c8102e'], ['SEL', 'SELHURST EAGLES', '#1d3fa8'], ['OYS', 'OYSTERFLEET UTD', '#0e7a4a'], ['CAN', 'CANVEY ATHLETIC', '#f0c000'], ['PLR', 'PIE LANE ROVERS', '#7a1f3d'],
  ['CHT', 'CHIPPY TOWN', '#ff6d00'], ['SRC', 'SAUSAGE ROLL CITY', '#5b8fd6'], ['GRA', 'GRAVY ALBION', '#6b3a1a'], ['KBV', 'KEBAB VILLA', '#7b2cbf'], ['BWA', 'BURGER WANDERERS', '#222222']];
const teams = (s) => { const a = Math.floor(hash(s) * TEAMS.length); let b = Math.floor(hash(s + 1) * TEAMS.length); if (b === a) b = (b + 1) % TEAMS.length; return [TEAMS[a], TEAMS[b]]; };
const HEADLINES = ['LOCAL BARMAN EATS ENTIRE PUB', 'CARVERY CLOSES AFTER "ONE RONNIE TOO MANY"', 'SEAGULL ARRESTED FOR CHIP THEFT', 'LIDL RUNS OUT OF SCOTCH EGGS AGAIN',
  'IAN\'S BARBECUE DECLARED A HEALTH HAZARD (TOO HEALTHY)', 'MAN "JUST POPPING OUT" FOR A KEBAB, SIX HOURS AGO', 'PUB QUIZ ENDS IN ROW OVER CAPITAL OF WALES', 'ROUNDABOUT REOPENS AFTER SAUSAGE ROLL SPILL',
  'BAKERY QUEUE NOW VISIBLE FROM SPACE', 'GYM REPORTS RECORD LOW ATTENDANCE', 'LEWIS ASKS PUB FOR "PROTEIN PINT"', 'CHIP SHOP SAYS "NO MORE CREDIT, RONNIE"', 'DYLAN BANNED FROM KARAOKE NIGHT, AGAIN',
  'FRYER AT THE OYSTERFLEET FINALLY GIVEN A DAY OFF', 'SCIENTISTS: "A DOUBLE CHEESEBURGER IS NOT A SIDE"', 'CANVEY LAKE FISH "HAVE SEEN THINGS"', 'TRAFFIC CHAOS AS ICE CREAM VAN REVERSES', 'MAN FINISHES ALL-YOU-CAN-EAT; RESTAURANT APPEALS'];
const heads = (s, n = 4) => Array.from({ length: n }, (_, i) => pick(HEADLINES, s, i + 1));
const NAMES = ['DEREK', 'BARRY', 'SHARON', 'KEV', 'TRACEY', 'GARY', 'DENISE', 'NIGEL', 'BEV', 'TERRY', 'LORRAINE', 'MICK'];

// ------------------------------------------------------------------ THE PROGRAMMES: { id, kind, len (s), draw(g, t, seed) }
export const SHOWS = [
  // ---------------- FOOTBALL
  { id: 'live-match', kind: 'football', len: 26, draw(g, t, s) { const [a, b] = teams(s), ox = 60 + Math.sin(t * 0.25) * 50; pitch(g, ox);
    const bx = 130 + Math.sin(t * 0.9) * 70 + Math.sin(t * 2.3) * 12, by = 75 + Math.sin(t * 1.3) * 35;
    for (let i = 0; i < 11; i++) { const tx = bx + Math.sin(i * 2.1 + t * 0.7) * (40 + i * 6), ty = 72 + Math.cos(i * 1.7 + t * 0.6) * 45; fig(g, cl(tx, 4, W - 4), cl(ty, 26, H - 10), i < 6 ? a[2] : b[2], t + i); }
    dot(g, '#fff', bx, by, 2.2); const gl = Math.floor(t / 9) % 3, mins = 34 + t * 0.9;
    bug(g, a[0], b[0], (s % 3) + (gl > 1 ? 1 : 0), Math.floor(s / 3) % 3, mmss(mins * 60), a[2], b[2]); badge(g, 'CHONK SPORTS 1'); } },
  { id: 'goal-replay', kind: 'football', len: 16, draw(g, t, s) { const [a] = teams(s), k = (t % 5.3) / 5.3, slow = ease(cl(k * 1.3));
    pitch(g, 280); box(g, '#ddd', 170, 30, 4, 80); box(g, '#ddd', 170, 30, 70, 3); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.6; for (let i = 0; i < 12; i++) { line(g, 'rgba(255,255,255,0.5)', 0.6, 174 + i * 6, 33, 174 + i * 6 + (slow > 0.85 ? 8 : 0), 110); }
    const bx = 30 + slow * 160, by = 100 - Math.sin(slow * Math.PI) * 55 + slow * 10; fig(g, 30 + slow * 25, 100, a[2], t * 0.3, 0.4, 1.6); fig(g, 160, 70 + Math.sin(slow * 3) * 20, '#ffd400', t * 0.3, 0.2, 1.6); dot(g, '#fff', bx, by, 3);
    if (slow > 0.9) txt(g, 'GOAL!', W / 2, 50, 30, '#ffd400', 'center', '900');
    box(g, '#c8102e', 8, 8, 52, 14); txt(g, 'REPLAY', 34, 15, 9, '#fff', 'center'); txt(g, 'SLOW-MO · ANGLE ' + (1 + Math.floor(t / 5.3) % 3), 66, 15, 8); badge(g, 'CHONK SPORTS 1'); } },
  { id: 'penalties', kind: 'football', len: 22, draw(g, t, s) { const [a, b] = teams(s), n = Math.floor(t / 4.2), k = (t % 4.2) / 4.2, side = n % 2, team = side ? b : a;
    box(g, '#36a046', 0, 0, W, H); box(g, '#2a7a36', 0, 0, W, 40); box(g, '#fff', 58, 20, 140, 4); box(g, '#fff', 58, 20, 4, 70); box(g, '#fff', 194, 20, 4, 70);
    for (let i = 0; i < 14; i++) line(g, 'rgba(255,255,255,0.35)', 0.6, 62 + i * 10, 24, 62 + i * 10, 90); line(g, '#fff', 1.4, 20, 90, 236, 90);
    const dir = hash(s + n) > 0.5 ? 1 : -1, save = hash(s + n + 4) > 0.66, kd = save ? dir : -dir, kk = ease(cl((k - 0.45) * 3));
    g.save(); g.translate(128 + kd * kk * 40, 70); g.rotate(kd * kk * 1.2); box(g, '#ffd400', -6, -12, 12, 18); dot(g, '#f0c8a0', 0, -16, 4); g.restore();
    const bk = cl((k - 0.4) * 3), bx = 128 + dir * bk * 48, by = 120 - bk * 62; dot(g, '#fff', bx, by, 3.5); fig(g, 128 - 10 * (1 - cl(k * 3)), 128, team[2], t, k < 0.4 ? 1 : 0, 2);
    if (k > 0.75) txt(g, save ? 'SAVED!' : 'SCORES!', W / 2, 112, 18, save ? '#ff5a5a' : '#ffd400', 'center', '900');
    box(g, 'rgba(0,0,0,0.75)', 0, 0, W, 14); txt(g, a[0], 6, 7, 9); txt(g, b[0], 130, 7, 9);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const m = i * 2 + j; dot(g, m < n ? (hash(s + m + 4) > 0.66 ? '#ff4040' : '#3ae060') : '#666', (j ? 160 : 36) + i * 12, 7, 3.5); } } },
  { id: 'pundits', kind: 'football', len: 24, draw(g, t, s) { studio(g, '#0b1d3a', '#1d3f7a'); box(g, 'rgba(120,200,255,0.15)', 20, 10, W - 40, 60); for (let i = 0; i < 6; i++) box(g, 'rgba(255,255,255,0.08)', 30 + i * 36, 14, 28, 52);
    const who = Math.floor(t / 4) % 3; [70, 128, 186].forEach((x, i) => person(g, x, 70, 1.15, { t, talk: who === i, suit: ['#1a1a1a', '#5a5a66', '#2a3a5a'][i], hair: ['#222', '#888', '#6b4a2a'][i], bald: i === 1 && s % 2, skin: ['#f1c7a5', '#e0b090', '#8a5a3a'][i], tie: i === 2 ? null : '#c8102e', seed: i * 3 }));
    desk(g, '#e8ecf4', 108); txt(g, 'THE PANEL', W / 2, 120, 12, '#0b1d3a', 'center', '900');
    caption(g, pick(['"HE\'S GOT TO DO BETTER THERE"', '"THEY WANTED IT MORE"', '"IT\'S A FUNNY OLD GAME"', '"THE LADS GAVE 110%"'], s, Math.floor(t / 6)), null, '#0b1d3a', 12); } },
  { id: 'highlights', kind: 'football', len: 22, draw(g, t, s) { const n = Math.floor(t / 5.5), [a, b] = teams(s + n * 3), k = (t % 5.5) / 5.5; pitch(g, k * 120 + n * 90);
    for (let i = 0; i < 8; i++) fig(g, 30 + i * 28 + Math.sin(t + i) * 8, 40 + (i * 37) % 80, i % 2 ? a[2] : b[2], t + i);
    dot(g, '#fff', 40 + k * 180, 60 + Math.sin(k * 6) * 20, 2.2); bug(g, a[0], b[0], Math.floor(hash(s + n) * 4), Math.floor(hash(s + n + 2) * 3), 'FT', a[2], b[2]);
    if (k < 0.08) box(g, '#fff', 0, 0, W, H); box(g, 'rgba(0,0,0,0.6)', 0, H - 18, W, 18); txt(g, 'THE BIG HIGHLIGHTS SHOW', W / 2, H - 9, 9, '#fff', 'center'); } },
  { id: 'sunday-league', kind: 'football', len: 18, draw(g, t, s) { const k = (t % 6) / 6; box(g, '#7a9a6a', 0, 0, W, H); pitch(g, 0, 0.8); box(g, '#9ab0c0', 0, 0, W, 16);
    box(g, '#eee', 200, 30, 3, 70); box(g, '#eee', 200, 30, 50, 3); const kb = ease(cl(k * 2)), fumble = cl((k - 0.5) * 2.5);
    const kx = 196 - fumble * 4, bx = k < 0.5 ? 40 + kb * 150 : 190 + fumble * 18, by = k < 0.5 ? 70 : 70 + Math.sin(fumble * 9) * 10;
    g.save(); g.translate(kx, 72); g.rotate(fumble * 1.8); box(g, '#2a9a2a', -7, -12, 14, 20); dot(g, '#f0c8a0', 0, -16, 5); g.restore(); dot(g, '#fff', bx, by, 3.5);
    if (k > 0.8) txt(g, 'OWN GOAL!', W / 2 - 30, 40, 20, '#ff5a5a', 'center', '900'); caption(g, 'SUNDAY LEAGUE HOWLERS', `${pick(NAMES, s)}, 47, BUTCHER · "THE SUN WAS IN MY EYES"`, '#5a3a1a'); badge(g, 'REPEATS 7'); } },
  { id: 'touchline-rage', kind: 'football', len: 16, draw(g, t, s) { box(g, '#36a046', 0, 70, W, H); box(g, '#555', 0, 0, W, 70); for (let i = 0; i < 40; i++) dot(g, ['#c8102e', '#1d3fa8', '#eee', '#222'][i % 4], (i * 23) % W, 10 + (i * 17) % 50, 4);
    box(g, '#fff', 0, 96, W, 2); const j = Math.abs(Math.sin(t * 5)) * 10, arm = Math.sin(t * 9) * 1.2;
    g.save(); g.translate(128, 100 - j); box(g, '#222', -14, -36, 28, 40); dot(g, '#e8a888', 0, -44, 10); box(g, '#ff3a3a', -6, -40, 12, 3);
    g.strokeStyle = '#222'; g.lineWidth = 6; g.beginPath(); g.moveTo(-12, -30); g.lineTo(-28, -50 + arm * 10); g.moveTo(12, -30); g.lineTo(28, -50 - arm * 10); g.stroke(); g.restore();
    const say = pick(['REF!!!', 'THAT\'S A JOKE!', 'ARE YOU BLIND?!', 'OFFSIDE!!', 'HE DIVED!'], s, Math.floor(t / 2)); box(g, '#fff', 160, 20, 86, 22); txt(g, say, 203, 31, 10, '#c8102e', 'center', '900');
    caption(g, 'TOUCHLINE CAM', `${pick(TEAMS, s)[1]} BOSS "NOT HAPPY"`, '#c8102e'); badge(g, 'CHONK SPORTS 2'); } },
  { id: 'var-check', kind: 'football', len: 18, draw(g, t, s) { pitch(g, 120); for (let i = 0; i < 5; i++) fig(g, 60 + i * 34, 60 + (i % 2) * 20, i % 2 ? '#c8102e' : '#1d3fa8', 0, 0, 1.6);
    g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 2); box(g, '#2060ff', 0, 0, W, H); g.globalAlpha = 1; const lx = 110 + Math.sin(t * 0.8) * 30; line(g, '#ff3aff', 1.6, lx, 0, lx + 20, H); line(g, '#3affff', 1.6, lx + 6, 0, lx + 26, H);
    box(g, '#111', 0, 0, W, 22); txt(g, 'VAR CHECK', 8, 11, 12, '#3affff', 'left', '900'); txt(g, t < 13 ? 'POSSIBLE PENALTY' + '.'.repeat(1 + Math.floor(t * 2) % 3) : '', 90, 11, 10);
    if (t > 13) { box(g, '#111', 50, 55, 156, 34); txt(g, hash(s) > 0.5 ? 'NO PENALTY' : 'PENALTY', W / 2, 72, 18, hash(s) > 0.5 ? '#ff5a5a' : '#3ae060', 'center', '900'); } } },
  { id: 'tactics', kind: 'football', len: 20, draw(g, t, s) { box(g, '#1e6a32', 20, 10, 216, 124); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(26, 16, 204, 112); line(g, '#fff', 1.5, 128, 16, 128, 128);
    const k = ease((t % 6.5) / 6.5); for (let i = 0; i < 6; i++) { const x = 50 + (i % 3) * 30 + k * (i < 3 ? 40 : 10), y = 30 + Math.floor(i / 3) * 50 + (i % 3) * 12; dot(g, '#c8102e', x, y, 6); txt(g, String(i + 2), x, y, 7, '#fff', 'center'); }
    for (let i = 0; i < 5; i++) dot(g, '#1d3fa8', 160 + (i % 2) * 30, 30 + i * 20, 6); g.setLineDash([4, 3]); line(g, '#ffd400', 2, 80, 64, 80 + k * 90, 64 - k * 30); g.setLineDash([]);
    person(g, 24, 112, 0.9, { t, suit: '#333', hair: '#555' }); caption(g, 'THE TACTICS TRUCK', pick(['"WE PARK THE BUS, THEN WE EAT THE BUS"', '"FALSE NINE, REAL PIE"', '"GEGENPRESS... THE CHIPPY DOOR"'], s), '#1e6a32', 4); } },
  { id: 'deadline-day', kind: 'football', len: 22, draw(g, t, s) { studio(g, '#ffd400', '#e0a800'); box(g, '#111', 0, 0, W, 22); txt(g, 'TRANSFER DEADLINE DAY', 8, 11, 11, '#ffd400', 'left', '900');
    const left = Math.max(0, 3599 - t * 7); box(g, '#111', 176, 28, 72, 22); txt(g, mmss(left), 212, 39, 14, '#ff3a3a', 'center', '900');
    box(g, '#556', 18, 30, 150, 74); for (let i = 0; i < 4; i++) box(g, '#8899aa', 24 + i * 36, 40, 28, 40); person(g, 92, 74, 1, { t, suit: '#1d3fa8', hair: '#c8a050' });
    for (let i = 0; i < 5; i++) dot(g, ['#c8102e', '#1d3fa8'][i % 2], 30 + i * 28, 104 + Math.abs(Math.sin(t * 6 + i)) * -6, 5);
    ticker(g, t, [`DONE DEAL: ${pick(TEAMS, s)[1]} SIGN A ROUND MAN FROM THE PUB`, 'FEE "TWO PIES AND A PINT"', 'MEDICAL "WENT AS WELL AS IT COULD"', 'AGENT SPOTTED AT THE CHIPPY'], '#111', 'DEAL'); badge(g, 'CHONK SPORTS 2'); } },
  { id: 'league-table', kind: 'football', len: 18, draw(g, t, s) { studio(g, '#101830', '#203060'); box(g, '#c8102e', 0, 0, W, 18); txt(g, 'THE TABLE', 8, 9, 11, '#fff', 'left', '900');
    const order = [...TEAMS].sort((p, q) => hash(s + p[0].charCodeAt(1)) - hash(s + q[0].charCodeAt(1))), off = Math.max(0, (t - 3) * 6) % 140;
    g.save(); g.beginPath(); g.rect(0, 20, W, H - 20); g.clip(); order.forEach((tm, i) => { const y = 32 + i * 14 - off; box(g, i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)', 6, y - 6, W - 12, 13); box(g, tm[2], 22, y - 4, 6, 9);
      txt(g, String(i + 1), 12, y, 9); txt(g, tm[1], 32, y, 9); txt(g, String(38 - i * 3 - (s % 3)), 240, y, 9, '#ffd400', 'right'); }); g.restore(); badge(g, 'CHONK SPORTS 2'); } },
  { id: 'free-kick', kind: 'football', len: 16, draw(g, t, s) { const k = (t % 5.2) / 5.2; pitch(g, 200); box(g, '#eee', 220, 34, 3, 70); const jump = k > 0.4 && k < 0.6 ? -8 : 0;
    for (let i = 0; i < 4; i++) fig(g, 120, 50 + i * 9 + jump, '#1d3fa8', 0, 0, 1.4); fig(g, 40, 80, '#c8102e', t, k < 0.35 ? 1 : 0, 1.6);
    const bk = cl((k - 0.35) * 2.5), bx = 46 + bk * 176, by = 84 - Math.sin(bk * Math.PI) * 48 + bk * -12 + Math.sin(bk * 4) * 4; dot(g, '#fff', bx, by, 2.6);
    if (k > 0.82) txt(g, 'TOP BINS!', W / 2, 30, 18, '#ffd400', 'center', '900'); caption(g, 'FREE KICK', `${pick(NAMES, s)} STEPS UP`, '#c8102e'); badge(g, 'CHONK SPORTS 1'); } },
  { id: 'archive', kind: 'football', len: 18, draw(g, t, s) { g.filter = 'grayscale(1) sepia(0.4)'; pitch(g, t * 12); for (let i = 0; i < 10; i++) fig(g, (i * 31 + t * 10) % W, 40 + (i * 29) % 80, i % 2 ? '#222' : '#ddd', t + i); dot(g, '#fff', (60 + t * 14) % W, 70, 2.4); g.filter = 'none';
    for (let i = 0; i < 30; i++) box(g, 'rgba(255,255,255,0.3)', hash(i + Math.floor(t * 12)) * W, hash(i * 3 + Math.floor(t * 12)) * H, 1, 1 + hash(i) * 6);
    box(g, 'rgba(0,0,0,0.6)', 0, H - 18, W, 18); txt(g, `FROM THE ARCHIVE · ${1950 + Math.floor(hash(s) * 30)} · "THE MUD BOWL"`, W / 2, H - 9, 9, '#eee', 'center'); } },
  { id: 'interview', kind: 'football', len: 18, draw(g, t, s) { box(g, '#eee', 0, 0, W, H); const sp = ['PIE BARN', 'KEBAB KING', 'CHIPPY TOWN', 'GRAVY.CO'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) txt(g, sp[(x + y) % 4], 4 + x * 56 + (y % 2) * 20, 12 + y * 34, 9, ['#c8102e', '#1d3fa8', '#0e7a4a', '#ff6d00'][(x + y) % 4], 'left', '900');
    person(g, 128, 64, 1.9, { t, suit: pick(TEAMS, s)[2], tie: null, hair: '#2a1a0a', seed: 2 }); box(g, '#222', 86, 92, 8, 22); dot(g, '#c8102e', 90, 90, 6);
    caption(g, `${pick(NAMES, s)} · MAN OF THE MATCH`, pick(['"THE BOYS DUG DEEP. I\'M STARVING"', '"ALL CREDIT TO THE KEBAB VAN"', '"WE GO AGAIN. AFTER A PIE"'], s), '#0b1d3a'); badge(g, 'CHONK SPORTS 1'); } },
  { id: 'the-fans', kind: 'football', len: 14, draw(g, t, s) { const [a] = teams(s); box(g, '#333', 0, 0, W, H); for (let r = 0; r < 6; r++) for (let i = 0; i < 14; i++) { const x = i * 19 + (r % 2) * 9, y = 26 + r * 22 - Math.abs(Math.sin(t * 7 + i + r * 2)) * 6;
      box(g, (i + r) % 3 ? a[2] : '#eee', x, y, 14, 16); dot(g, '#e8b898', x + 7, y - 4, 5); }
    const sx = (t * 50) % (W + 80) - 40; box(g, a[2], sx, 10, 70, 10); txt(g, a[1], sx + 35, 15, 6, '#fff', 'center'); caption(g, 'THE ATMOSPHERE IS ELECTRIC', `${a[1]} FANS IN FULL VOICE`, a[2]); badge(g, 'CHONK SPORTS 1'); } },

  // ---------------- NEWS
  { id: 'newsreader', kind: 'news', len: 26, draw(g, t, s) { studio(g, '#0a2a5a', '#06183a'); for (let i = 0; i < 9; i++) box(g, 'rgba(120,180,255,0.10)', i * 30, 0, 14, 104);
    box(g, '#c8102e', 160, 20, 86, 50); txt(g, 'TONIGHT', 203, 34, 9, '#fff', 'center'); dot(g, '#ffd400', 203, 54, 8);
    person(g, 90, 62, 1.4, { t, suit: '#1a1a2a', hair: s % 2 ? '#2a1a0a' : '#b88a40', tie: s % 2 ? '#c8102e' : null, seed: 1 }); desk(g, '#c8d4e8', 100);
    caption(g, pick(HEADLINES, s, Math.floor(t / 8)), `${pick(NAMES, s, 5)} REPORTS`, '#0a2a5a', 100); ticker(g, t, heads(s)); badge(g, 'OYSTER NEWS'); } },
  { id: 'weather', kind: 'news', len: 22, draw(g, t, s) { box(g, '#4aa0e0', 0, 0, W, H);
    g.fillStyle = '#4a9a4a'; g.beginPath(); g.moveTo(120, 10); g.bezierCurveTo(150, 15, 140, 40, 160, 60); g.bezierCurveTo(185, 80, 180, 110, 170, 130); g.lineTo(110, 132); g.bezierCurveTo(120, 110, 100, 90, 110, 70); g.bezierCurveTo(95, 50, 105, 25, 120, 10); g.fill();
    g.beginPath(); g.ellipse(78, 70, 16, 22, 0.3, 0, 7); g.fill();
    for (let i = 0; i < 6; i++) { const x = (i * 60 + t * 12 + hash(s + i) * 50) % (W + 80) - 40, y = 20 + hash(i + s) * 90; g.fillStyle = 'rgba(240,240,250,0.9)'; g.beginPath(); g.ellipse(x, y, 22, 10, 0, 0, 7); g.ellipse(x + 12, y - 6, 14, 9, 0, 0, 7); g.fill();
      if (hash(s + i * 2) > 0.5) for (let j = 0; j < 4; j++) line(g, '#3a6aff', 1.2, x - 12 + j * 7, y + 10 + ((t * 30 + j * 5) % 10), x - 14 + j * 7, y + 15 + ((t * 30 + j * 5) % 10)); }
    dot(g, '#ffd400', 200, 30, 10 + Math.sin(t * 3)); [[132, 40], [150, 100], [118, 80], [80, 70]].forEach(([x, y], i) => { box(g, '#fff', x - 9, y - 7, 18, 14); txt(g, String(4 + Math.floor(hash(s + i) * 14)), x, y, 10, '#111', 'center', '900'); });
    person(g, 220, 100, 1.1, { t, suit: '#c8102e', tie: null, hair: '#6b3a1a' }); caption(g, 'THE WEATHER', pick(['RAIN, THEN MORE RAIN, THEN A BIT OF SUN', 'BARBECUE WEATHER (IAN\'S ALREADY UP)', 'WINDY: HOLD ON TO YOUR CHIPS'], s), '#0a2a5a', H - 28); badge(g, 'OYSTER NEWS'); } },
  { id: 'breaking', kind: 'news', len: 18, draw(g, t, s) { studio(g, '#3a0000', '#1a0000'); const fl = Math.floor(t * 2) % 2; box(g, fl ? '#ff1a1a' : '#b00000', 0, 30, W, 36); txt(g, 'BREAKING NEWS', W / 2, 48, 24, '#fff', 'center', '900');
    box(g, '#fff', 0, 70, W, 30); g.font = `900 12px ${F}`; txt(g, pick(HEADLINES, s), W / 2, 85, 12, '#111', 'center', '900', W - 12);
    for (let i = 0; i < 3; i++) box(g, 'rgba(255,255,255,0.15)', ((t * 120 + i * 100) % (W + 60)) - 60, 0, 40, 30); ticker(g, t, heads(s + 3), '#ff1a1a', 'LIVE'); badge(g, 'OYSTER NEWS 24'); } },
  { id: 'traffic', kind: 'news', len: 20, draw(g, t, s) { box(g, '#e8e4d8', 0, 0, W, H); line(g, '#9a9a9a', 10, 0, 50, W, 70); line(g, '#9a9a9a', 10, 60, 0, 120, H); line(g, '#9a9a9a', 8, 0, 120, W, 100);
    g.beginPath(); g.arc(98, 64, 14, 0, 7); g.strokeStyle = '#9a9a9a'; g.lineWidth = 8; g.stroke();
    for (let i = 0; i < 22; i++) { const k = ((i / 22) + t * (i % 3 ? 0.004 : 0.02)) % 1; box(g, ['#c8102e', '#1d3fa8', '#eee', '#222', '#ffd400'][i % 5], k * W - 3, 50 + k * 20 - 3, 6, 5); }
    for (let i = 0; i < 10; i++) dot(g, '#ff2a2a', 30 + i * 22, 52 + i * 2.2, 3); txt(g, 'A13', 30, 40, 9, '#111'); txt(g, 'CANVEY WAY', 140, 116, 9, '#111');
    caption(g, 'TRAFFIC & TRAVEL', pick(['ICE CREAM VAN REVERSING: DELAYS OF 40 MINUTES', 'EVERYONE PARKED. JUST... PARKED.', 'MOBILITY SCOOTER IN THE FAST LANE'], s), '#e07000', 4); } },
  { id: 'squirrel', kind: 'news', len: 18, draw(g, t, s) { box(g, '#9ad0f0', 0, 0, W, 90); box(g, '#5aa04a', 0, 90, W, 54); box(g, '#6b4a2a', 150, 60, 8, 50); box(g, '#8a6a3a', 120, 52, 70, 8);
    box(g, '#d8a060', 160, 44, 20, 8); const hop = Math.abs(Math.sin(t * 4)) * 6, sx = 100 + Math.sin(t * 0.7) * 50;
    g.fillStyle = '#9a5a2a'; g.beginPath(); g.ellipse(sx, 44 - hop, 9, 7, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(sx - 10, 36 - hop, 7, 12, -0.5, 0, 7); g.fill(); dot(g, '#9a5a2a', sx + 8, 38 - hop, 5); dot(g, '#111', sx + 10, 37 - hop, 1.2);
    caption(g, 'THE SQUIRREL OF SEAVIEW ROAD', pick(['"IT HAD MY SAUSAGE ROLL. IT LOOKED ME DEAD IN THE EYE."', 'BIRD TABLE RAIDED FOR 14TH DAY RUNNING', 'POLICE "AWARE OF THE SQUIRREL"'], s), '#0a2a5a'); ticker(g, t, heads(s + 5)); badge(g, 'OYSTER NEWS'); } },
  { id: 'live-reporter', kind: 'news', len: 20, draw(g, t, s) { box(g, '#4a5060', 0, 0, W, H); box(g, '#2e5a3a', 0, 20, W, 70); txt(g, 'THE OYSTERFLEET', 60, 34, 10, '#d4af37', 'center', '900');
    for (let i = 0; i < 4; i++) box(g, '#ffd890', 18 + i * 28, 48, 16, 20); box(g, '#555', 0, 90, W, 54);
    person(g, 170, 70, 1.6, { t, suit: '#2a2a3a', tie: null, hair: '#3a2a1a', seed: 4 }); box(g, '#222', 140, 92, 6, 18); dot(g, '#1d3fa8', 143, 90, 5);
    for (let i = 0; i < 40; i++) line(g, 'rgba(220,230,255,0.5)', 0.8, (i * 37 + t * 60) % W, (i * 53 + t * 200) % H, (i * 37 + t * 60) % W - 2, (i * 53 + t * 200) % H + 6);
    box(g, '#c8102e', 8, 8, 30, 12); txt(g, 'LIVE', 23, 14, 9, '#fff', 'center'); caption(g, 'OUTSIDE THE OYSTERFLEET', pick(['WHERE THE CRISP CLIP WAS "EMPTIED IN MINUTES"', 'STAFF "BRACED" FOR CARVERY NIGHT'], s), '#0a2a5a'); badge(g, 'OYSTER NEWS'); } },
  { id: 'markets', kind: 'news', len: 18, draw(g, t, s) { box(g, '#0a0f1a', 0, 0, W, H); for (let i = 0; i < 6; i++) line(g, '#1a2a3a', 1, 0, 20 + i * 18, W, 20 + i * 18);
    g.strokeStyle = '#3ae060'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < 180; x += 3) { const v = 70 - Math.sin(x * 0.05 + s) * 20 - Math.sin(x * 0.17 + t) * 6 - x * 0.12; x ? g.lineTo(10 + x, v) : g.moveTo(10, v); } g.stroke();
    const rows = [['PIE INDEX', 4.2], ['CHIPS', 1.8], ['KEBABS', -0.6], ['GRAVY', 12.5], ['SALAD', -38.0]]; rows.forEach(([n, v], i) => { const y = 20 + i * 18, vv = (v + Math.sin(t + i) * 0.3).toFixed(1); txt(g, n, 196, y, 8); txt(g, (vv > 0 ? '\uE052' : '\uE053') + vv + '%', 250, y + 8, 8, vv > 0 ? '#3ae060' : '#ff4040', 'right'); });
    ticker(g, t, ['SALAD SHARES CRASH AS RONNIE ENTERS THE PUB', 'GRAVY HITS RECORD HIGH', 'ANALYSTS: "BUY CHIPS"'], '#0a6a3a', 'MONEY'); badge(g, 'OYSTER BUSINESS'); } },
  { id: 'vox-pop', kind: 'news', len: 18, draw(g, t, s) { const who = Math.floor(t / 6); box(g, '#9ab0c8', 0, 0, W, H); box(g, '#b8a888', 0, 80, W, 64); for (let i = 0; i < 5; i++) box(g, ['#c8a080', '#a88060', '#d8c0a0'][i % 3], i * 56, 20, 50, 60);
    person(g, 128, 66, 1.9, { t, suit: ['#6a2a8a', '#2a6a3a', '#8a6a2a'][who % 3], tie: null, hair: ['#aaa', '#2a1a0a', '#d8a040'][who % 3], wide: 1 + (who % 2) * 0.3, seed: who });
    caption(g, `${pick(NAMES, s, who)}, ${30 + Math.floor(hash(s + who) * 50)}, SHOPPER`, pick(['"I SAW HIM EAT A WHOLE QUICHE. STANDING UP."', '"THEY SHOULD PUT A STATUE OF HIM UP. AN EDIBLE ONE."', '"IN MY DAY A PIE WAS A PIE"', '"I DON\'T KNOW WHAT YOU\'RE ON ABOUT, LOVE"'], s, who), '#0a2a5a'); badge(g, 'OYSTER NEWS'); } },
  { id: 'scooter-chase', kind: 'news', len: 20, draw(g, t, s) { box(g, '#5a6a50', 0, 0, W, H); const oy = (t * 18) % 40;
    for (let i = -1; i < 5; i++) { box(g, '#7a7a7a', 100, i * 40 - oy, 56, 40); box(g, '#eee', 126, i * 40 - oy + 10, 3, 18); box(g, '#4a7a3a', 20, i * 40 - oy + 5, 50, 30); box(g, '#8a5a4a', 190, i * 40 - oy + 4, 40, 32); }
    const sx = 118 + Math.sin(t * 1.5) * 8; box(g, '#c8102e', sx - 4, 70, 8, 12); dot(g, '#f0c8a0', sx, 68, 3); for (let i = 0; i < 2; i++) { const px = 140 + i * 6, py = 100 + Math.sin(t + i) * 4; box(g, '#fff', px - 5, py, 10, 16); box(g, (Math.floor(t * 6) + i) % 2 ? '#1d3fa8' : '#ff3a3a', px - 3, py, 6, 3); }
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1; g.beginPath(); g.arc(sx, 76, 18 + Math.sin(t * 4) * 2, 0, 7); g.stroke();
    box(g, '#c8102e', 8, 8, 30, 12); txt(g, 'LIVE', 23, 14, 9, '#fff', 'center'); caption(g, 'HELICOPTER PURSUIT', 'MOBILITY SCOOTER, 4MPH, "NOT STOPPING FOR ANYONE"', '#0a2a5a'); badge(g, 'OYSTER NEWS 24'); } },
  { id: 'ducks', kind: 'news', len: 18, draw(g, t, s) { box(g, '#9ad0f0', 0, 0, W, 50); box(g, '#5aa04a', 0, 50, W, 20); box(g, '#555', 0, 70, W, 50); box(g, '#5aa04a', 0, 120, W, 24); for (let i = 0; i < 8; i++) box(g, '#eee', i * 34, 93, 18, 3);
    for (let i = 0; i < 6; i++) { const x = 60 + i * 18 + Math.sin(t * 2 + i) * 2, y = 70 + ((t * 6 + i * 6) % 50), w = Math.sin(t * 10 + i) * 0.3; g.save(); g.translate(x, y); g.rotate(w); g.fillStyle = i ? '#d8c08a' : '#6a5a3a'; g.beginPath(); g.ellipse(0, 0, 6, 4, 0, 0, 7); g.fill(); dot(g, i ? '#d8c08a' : '#1a6a3a', 4, -4, 3); box(g, '#ff9a20', 6, -5, 3, 2); g.restore(); }
    for (let i = 0; i < 3; i++) box(g, ['#c8102e', '#eee', '#1d3fa8'][i], 10 + i * 30, 80, 24, 12); box(g, '#c8102e', 200, 75, 40, 20);
    caption(g, 'DUCKS BRING HIGH STREET TO A HALT', '"NOBODY HONKED. WELL, THE DUCKS DID."', '#0a2a5a', 6); } },
  { id: 'press-conf', kind: 'news', len: 20, draw(g, t, s) { studio(g, '#203050', '#101828'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(g, j % 2 ? '#1d3fa8' : '#eee', 20 + i * 60 + j * 14, 10, 10, 6);
    person(g, 128, 54, 1.5, { t, suit: '#1a1a1a', hair: '#888', seed: 6 }); box(g, '#6a4a2a', 90, 86, 76, 58); txt(g, 'THE COUNCIL', 128, 100, 9, '#d4af37', 'center', '900');
    for (let i = 0; i < 5; i++) { box(g, '#222', 104 + i * 12, 74, 3, 14); dot(g, ['#c8102e', '#1d3fa8', '#ffd400', '#0e7a4a', '#7b2cbf'][i], 105 + i * 12, 72, 4); }
    if (hash(Math.floor(t * 5) + s) > 0.75) { g.globalAlpha = 0.6; box(g, '#fff', 0, 0, W, H); g.globalAlpha = 1; }
    caption(g, 'COUNCIL STATEMENT', pick(['"THE ALL-YOU-CAN-EAT BUFFET WILL REOPEN. WITH LIMITS."', '"THE POTHOLE IS UNDER REVIEW"', '"NOBODY IS BANNED FROM THE BAKERY. YET."'], s), '#203050'); badge(g, 'OYSTER NEWS'); } },
  { id: 'late-news', kind: 'news', len: 16, draw(g, t, s) { box(g, '#000', 0, 0, W, H); const k = cl(t / 4); g.save(); g.translate(W / 2, 60); g.rotate(t * 0.4);
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); box(g, 'rgba(60,140,255,' + (0.2 + 0.5 * k) + ')', 26, -2, 18, 4); } g.restore(); dot(g, '#c8102e', W / 2, 60, 18 * k + 4);
    txt(g, 'THE NEWS AT', W / 2, 98, 12, '#fff', 'center', '900'); txt(g, 'TEN-ISH', W / 2, 116, 18, '#ffd400', 'center', '900');
    if (t > 8) { box(g, '#000', 0, 0, W, H); person(g, 128, 60, 1.5, { t, suit: '#111', hair: '#222' }); desk(g, '#2a3a5a', 100); caption(g, pick(HEADLINES, s, 2), null, '#c8102e', 112); } badge(g, 'OYSTER 1'); } },
  { id: 'cat-tree', kind: 'news', len: 16, draw(g, t, s) { box(g, '#bfe0f8', 0, 0, W, H); box(g, '#6a9a4a', 0, 110, W, 34); box(g, '#6b4a2a', 110, 40, 16, 70); g.fillStyle = '#3a8a3a'; g.beginPath(); g.ellipse(118, 40, 60, 34, 0, 0, 7); g.fill();
    const sw = Math.sin(t * 2) * 3; g.fillStyle = '#ff9a30'; g.beginPath(); g.ellipse(150 + sw, 30, 10, 7, 0, 0, 7); g.fill(); dot(g, '#ff9a30', 160 + sw, 24, 6); line(g, '#ff9a30', 2, 140 + sw, 30, 132 + sw, 22 + Math.sin(t * 5) * 3);
    box(g, '#c8102e', 190, 70, 60, 40); box(g, '#ddd', 180, 30, 4, 80); for (let i = 0; i < 6; i++) box(g, '#ddd', 176, 35 + i * 12, 12, 2);
    caption(g, 'FIRE CREW CALLED TO CAT', pick(['CAT "FINE, JUST WANTED A BIT OF ME TIME"', 'CAT REFUSES TO COME DOWN WITHOUT A KEBAB'], s), '#0a2a5a', 112); badge(g, 'OYSTER NEWS'); } },

  // ---------------- GAME SHOWS
  { id: 'quiz-ladder', kind: 'game', len: 28, draw(g, t, s) { studio(g, '#1a0a3a', '#000010'); const q = Math.floor(t / 7), k = (t % 7) / 7;
    const Q = [['WHAT IS A "SPARE RIB"?', ['A RIB', 'A SIDE', 'A STARTER', 'ALL OF THEM']], ['HOW MANY CHIPS IN A PORTION?', ['12', '40', 'NOT ENOUGH', '3']], ['WHICH IS A VEGETABLE?', ['KETCHUP', 'CHIPS', 'CRISPS', 'ALL']], ['BEST PIE?', ['STEAK', 'CHICKEN', 'MINCE', 'THE NEXT ONE']]][Math.floor(hash(s + q) * 4)];
    box(g, '#2a1a6a', 6, 6, 172, 22); txt(g, Q[0], 92, 17, Math.min(10, 1500 / Q[0].length), '#fff', 'center');
    Q[1].forEach((a, i) => { const x = 6 + (i % 2) * 88, y = 34 + Math.floor(i / 2) * 22, pickd = k > 0.55 && i === Math.floor(hash(s + q + 2) * 4); box(g, pickd ? (k > 0.8 ? '#2aa02a' : '#ff9a00') : '#2a1a6a', x, y, 84, 18); txt(g, 'ABCD'[i] + ': ' + a, x + 4, y + 9, 8); });
    const lad = ['£1,000,000', '£500,000', '£250,000', '£64,000', '£16,000', '£4,000', '£1,000', '£500', '£100']; lad.forEach((m, i) => { const on = i === lad.length - 1 - (q + 3); box(g, on ? '#ff9a00' : 'rgba(255,255,255,0.05)', 184, 6 + i * 11, 66, 10); txt(g, m, 247, 11 + i * 11, 7.5, on ? '#000' : '#ffd400', 'right'); });
    person(g, 60, 112, 0.9, { t, suit: '#111', hair: '#888', talk: k < 0.5 }); person(g, 130, 112, 0.9, { t, suit: '#5a3a8a', tie: null, hair: '#3a2a1a', talk: k > 0.5, seed: 2 });
    for (let i = 0; i < 2; i++) dot(g, Math.floor(t * 3) % 2 ? '#ff2a2a' : '#7a0000', 96 + i * 70, 128, 4); txt(g, 'WHO WANTS A MILLION CHIPS?', 217, 132, 7, '#ffd400', 'center', '900', 70); } },
  { id: 'wheel', kind: 'game', len: 18, draw(g, t, s) { studio(g, '#3a0a5a', '#10001a'); lights(g, t, 14, 8, ['#ffd400', '#7a5a00']);
    const sp = t < 10 ? 8 * t - 0.4 * t * t : 40, ang = sp + hash(s) * 6, segs = ['£500', 'BANKRUPT', '£50', 'A PIE', '£1000', 'LOSE A TURN', '£200', 'CHIPS', '£100', 'SPIN AGAIN'];
    g.save(); g.translate(100, 80); g.rotate(ang); segs.forEach((n, i) => { g.fillStyle = n === 'BANKRUPT' ? '#111' : ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa'][i % 5]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 56, i * Math.PI / 5, (i + 1) * Math.PI / 5); g.fill();
      g.save(); g.rotate((i + 0.5) * Math.PI / 5); txt(g, n, 52, 0, 6.5, '#fff', 'right'); g.restore(); }); g.restore(); dot(g, '#ffd400', 100, 80, 7);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(160, 80); g.lineTo(172, 74); g.lineTo(172, 86); g.fill(); const seg = segs[((Math.floor(-ang / (Math.PI / 5)) % 10) + 10) % 10];
    box(g, '#000', 176, 60, 72, 40); txt(g, t > 10 ? seg : 'SPIN!', 212, 80, 10, '#ffd400', 'center', '900'); txt(g, 'WHEEL OF', 212, 114, 9, '#fff', 'center', '900'); txt(g, 'FORTUNE COOKIE', 212, 126, 9, '#fff', 'center', '900', 76); } },
  { id: 'wall-of-lights', kind: 'game', len: 20, draw(g, t, s) { box(g, '#05050f', 0, 0, W, H); const cols = 14, rows = 6;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = hash(c * 7 + r * 13 + Math.floor(t * 5)), on = v > 0.55 - Math.sin(t * 0.8) * 0.2; box(g, on ? ['#ff2a6a', '#2affd4', '#ffd400', '#3a6aff'][(c + r) % 4] : '#16162a', 8 + c * 17, 8 + r * 15, 14, 12); }
    const k = (t % 5) / 5; const by = 8 + k * 90, bx = 30 + Math.abs(((k * 6) % 2) - 1) * 190; dot(g, '#fff', bx, by, 5); box(g, '#111', 0, 100, W, 44);
    for (let i = 0; i < 7; i++) { box(g, '#2a2a4a', 6 + i * 35, 104, 32, 16); txt(g, ['£1', '£50', '£10K', '£5', '-£10K', '£100', '£1K'][i], 22 + i * 35, 112, 8, '#ffd400', 'center'); }
    caption(g, `THE WALL · ${pick(NAMES, s)} NEEDS £50K FOR A NEW FRYER`, null, '#7b2cbf', 125); badge(g, 'GOLDEN TELLY'); } },
  { id: 'cook-off', kind: 'game', len: 24, draw(g, t, s) { box(g, '#d8d0c0', 0, 0, W, H); box(g, '#9a9a9a', 0, 80, W, 64); box(g, '#555', 0, 78, W, 4);
    for (let i = 0; i < 2; i++) { const x = 70 + i * 116; box(g, '#222', x - 30, 70, 60, 8); g.fillStyle = '#333'; g.beginPath(); g.ellipse(x, 66, 24, 7, 0, 0, 7); g.fill(); dot(g, ['#c8902a', '#e85a2a'][i], x + Math.sin(t * 5 + i) * 6, 64, 6);
      for (let j = 0; j < 3; j++) { const k = (t * 0.7 + j / 3 + i * 0.2) % 1; g.globalAlpha = 1 - k; dot(g, '#fff', x - 8 + j * 8 + Math.sin(k * 6) * 3, 54 - k * 40, 4 + k * 6); g.globalAlpha = 1; }
      person(g, x, 30, 0.9, { t: t + i, suit: '#fff', tie: null, hair: ['#2a1a0a', '#c88040'][i], talk: Math.floor(t / 3) % 2 === i, seed: i }); box(g, '#fff', x - 8, 8, 16, 10); }
    const left = Math.max(0, 90 - t * 3.5); box(g, '#111', 104, 92, 48, 18); txt(g, mmss(left), 128, 101, 11, left < 20 ? '#ff3a3a' : '#3ae060', 'center', '900');
    caption(g, 'CHEF OFF!', pick(['"IT\'S A DECONSTRUCTED FRY-UP, CHEF"', 'THE JUDGES WANT MORE GRAVY', '"YOU\'VE BURNT THE SALAD"'], s, Math.floor(t / 8)), '#c8102e', 116); badge(g, 'FOOD ZONE'); } },
  { id: 'dating', kind: 'game', len: 22, draw(g, t, s) { studio(g, '#ff4a9a', '#7a0a4a'); for (let i = 0; i < 8; i++) { const y = (i * 30 - t * 14) % 160 + 150; g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc((i * 47) % W, y - 160, 5, 0, 7); g.arc((i * 47) % W + 7, y - 160, 5, 0, 7); g.lineTo((i * 47) % W + 3.5, y - 150); g.fill(); }
    box(g, '#fff', 128, 10, 3, 110); [40, 80, 100].forEach((x, i) => { box(g, 'rgba(0,0,0,0.25)', x - 14, 50, 28, 10); g.fillStyle = 'rgba(40,0,30,0.85)'; g.beginPath(); g.ellipse(x, 40 + Math.sin(t + i) * 2, 9, 11, 0, 0, 7); g.fill(); box(g, 'rgba(40,0,30,0.85)', x - 12, 52, 24, 40); txt(g, String(i + 1), x, 102, 10, '#fff', 'center', '900'); });
    person(g, 200, 64, 1.4, { t, suit: '#ffd400', tie: null, hair: '#6b3a1a', talk: Math.floor(t / 4) % 2 }); const q = pick(['"NUMBER TWO: WHAT\'S YOUR IDEA OF A STARTER?"', '"NUMBER ONE: CHIPPY OR KEBAB?"', '"NUMBER THREE: WOULD YOU SHARE YOUR CHIPS?"'], s, Math.floor(t / 7));
    caption(g, 'PICK A DATE!', q, '#c8106a'); badge(g, 'LOVE TV'); } },
  { id: 'darts', kind: 'game', len: 22, draw(g, t, s) { box(g, '#101010', 0, 0, W, H); const cx = 90, cy = 70; for (let r = 56; r > 0; r -= 8) { for (let i = 0; i < 20; i++) { g.fillStyle = (i + r / 8) % 2 ? (r % 16 ? '#111' : '#c8102e') : (r % 16 ? '#f0e0b0' : '#0e7a4a'); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, i * Math.PI / 10, (i + 1) * Math.PI / 10); g.fill(); } }
    dot(g, '#0e7a4a', cx, cy, 6); dot(g, '#c8102e', cx, cy, 3); const n = Math.floor(t / 2) % 4;
    for (let i = 0; i < Math.min(3, n); i++) { const dx = cx + (hash(s + i) - 0.5) * 10, dy = cy - 34 + (hash(s + i + 1) - 0.5) * 8; box(g, '#ddd', dx, dy - 1, 14, 2); box(g, '#ffd400', dx + 12, dy - 3, 5, 6); }
    box(g, '#1a1a3a', 160, 10, 90, 70); txt(g, pick(NAMES, s), 166, 22, 9); txt(g, String(501 - (Math.floor(t / 8) * 180) % 360), 244, 22, 10, '#ffd400', 'right', '900'); txt(g, pick(NAMES, s, 3), 166, 40, 9); txt(g, '321', 244, 40, 10, '#ffd400', 'right', '900');
    if (n === 3) { txt(g, 'ONE HUNDRED', 205, 100, 11, '#ffd400', 'center', '900'); txt(g, 'AND EIGHTY!', 205, 116, 13, '#ff3a3a', 'center', '900'); } badge(g, 'CHONK SPORTS 3'); } },
  { id: 'snooker', kind: 'game', len: 24, draw(g, t, s) { box(g, '#3a1a0a', 0, 0, W, H); box(g, '#0d6a2e', 14, 12, 228, 120); for (const [x, y] of [[14, 12], [128, 10], [242, 12], [14, 132], [128, 134], [242, 132]]) dot(g, '#000', x, y, 6);
    const k = (t % 6) / 6, hit = cl((k - 0.3) * 2), cbx = 60 + hit * 110, cby = 72 - hit * 10; for (let i = 0; i < 10; i++) { const r = Math.floor(Math.sqrt(i * 2)), x = 180 + r * 7, y = 72 + (i - r * r / 2) * 6 - r * 3; dot(g, '#c8102e', x + (hit > 0.95 && i === 0 ? (k - 0.78) * 300 : 0), y + (hit > 0.95 && i === 0 ? -(k - 0.78) * 260 : 0), 3.5); }
    [['#ffd400', 70, 40], ['#0e7a4a', 70, 104], ['#7a4a2a', 70, 72], ['#1d3fa8', 128, 72], ['#ff69b4', 168, 72], ['#111', 220, 72]].forEach(([c, x, y]) => dot(g, c, x, y, 3.5)); dot(g, '#fff', cbx, cby, 3.5);
    if (k < 0.3) line(g, '#c8a060', 2.5, 60 - 8 - (0.3 - k) * 60, 72 + 2, 60 - 80, 76 + 6);
    box(g, 'rgba(0,0,0,0.75)', 0, H - 16, W, 16); txt(g, `${pick(NAMES, s)} ${24 + Math.floor(t)}`, 8, H - 8, 9); txt(g, `${pick(NAMES, s, 4)} 61`, 248, H - 8, 9, '#fff', 'right'); txt(g, 'FRAME 3', W / 2, H - 8, 8, '#ffd400', 'center'); badge(g, 'CHONK SPORTS 3'); } },
  { id: 'car-boot-cash', kind: 'game', len: 22, draw(g, t, s) { box(g, '#9ad0f0', 0, 0, W, 60); box(g, '#7ab04a', 0, 60, W, 84); for (let i = 0; i < 3; i++) { box(g, ['#c8102e', '#1d3fa8', '#eee'][i], 10 + i * 84, 50, 60, 26); box(g, '#333', 18 + i * 84, 70, 10, 10); box(g, '#333', 52 + i * 84, 70, 10, 10); }
    const item = pick(['A CHINA PIG', 'A DECANTER', 'A SIGNED PIE TIN', 'A BRASS OWL'], s, Math.floor(t / 11)); box(g, '#f0e8d8', 90, 84, 76, 40); dot(g, '#d8a0a0', 128, 100, 10 + Math.sin(t * 2));
    const price = Math.max(1, Math.round(40 + Math.sin(t * 0.9 + s) * 35)); box(g, '#111', 176, 86, 70, 24); txt(g, '£' + price, 211, 98, 14, price > 40 ? '#3ae060' : '#ff4040', 'center', '900');
    box(g, '#c8102e', 6, 86, 74, 14); txt(g, 'RED TEAM', 43, 93, 8, '#fff', 'center'); box(g, '#1d3fa8', 6, 102, 74, 14); txt(g, 'BLUE TEAM', 43, 109, 8, '#fff', 'center');
    caption(g, 'CAR BOOT CASH', `"${item}. PAID £30. IT'S WORTH... "`, '#5a3a1a', 4); badge(g, 'DAYTIME 1'); } },
  { id: 'family-quiz', kind: 'game', len: 24, draw(g, t, s) { studio(g, '#0a3a8a', '#041a4a'); box(g, '#ffd400', 6, 6, W - 12, 18); txt(g, 'WE ASKED 100 PEOPLE: NAME A THING YOU EAT AT 3AM', W / 2, 15, 7.5, '#111', 'center', '900');
    const A = [['CHEESE', 38], ['A KEBAB', 24], ['CEREAL', 15], ['CHIPS', 12], ['A WHOLE PIZZA', 7], ['ANOTHER KEBAB', 4]];
    A.forEach(([a, n], i) => { const x = 10 + (i % 2) * 120, y = 30 + Math.floor(i / 2) * 24, open = t > 3 + i * 3; box(g, open ? '#1d6aff' : '#06205a', x, y, 116, 20); g.strokeStyle = '#ffd400'; g.strokeRect(x, y, 116, 20);
      if (open) { txt(g, a, x + 4, y + 10, 8.5); txt(g, String(n), x + 112, y + 10, 10, '#ffd400', 'right', '900'); } else txt(g, String(i + 1), x + 58, y + 10, 10, '#ffd400', 'center', '900'); });
    const xs = Math.min(3, Math.floor(t / 7)); for (let i = 0; i < xs; i++) { txt(g, 'X', 90 + i * 30, 116, 24, '#ff2a2a', 'center', '900'); } txt(g, 'FAMILY FEUDS', 248, 134, 8, '#ffd400', 'right', '900'); } },
  { id: 'letters', kind: 'game', len: 30, draw(g, t, s) { studio(g, '#0a3a6a', '#06203a'); const word = pick(['GRAVYBOAT', 'PORKPIES', 'CHIPBUTTY', 'CRUMPETS', 'DOUGHNUTS'], s), sh = (word + 'XQ').split('').sort((a, b) => hash(s + a.charCodeAt(0)) - hash(s + b.charCodeAt(0)));
    sh.slice(0, 9).forEach((c, i) => { box(g, '#fff', 10 + i * 26, 20, 22, 24); if (t > i * 0.6) txt(g, c, 21 + i * 26, 32, 14, '#0a3a6a', 'center', '900'); });
    const k = cl((t - 6) / 20); g.save(); g.translate(W / 2, 82); dot(g, '#fff', 0, 0, 30); g.strokeStyle = '#0a3a6a'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); line(g, '#0a3a6a', 1, 26, 0, 30, 0); }
    g.fillStyle = 'rgba(30,140,255,0.6)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + k * Math.PI); g.fill(); g.rotate(-Math.PI / 2 + k * Math.PI); line(g, '#111', 2, 0, 0, 26, 0); g.restore();
    if (t > 26) { box(g, '#ffd400', 50, 116, 156, 18); txt(g, word, W / 2, 125, 12, '#111', 'center', '900'); } badge(g, 'THE CLOCK'); } },
  { id: 'the-drop', kind: 'game', len: 18, draw(g, t, s) { studio(g, '#001a2a', '#003a5a'); for (let r = 0; r < 6; r++) for (let c = 0; c < 9 - (r % 2); c++) dot(g, '#9ad0ff', 40 + c * 22 + (r % 2) * 11, 20 + r * 16, 2.5);
    const k = (t % 6) / 6; let x = 128; const y = 10 + k * 100; for (let i = 0; i < Math.floor(k * 6); i++) x += (hash(s + i + Math.floor(t / 6) * 10) > 0.5 ? 11 : -11); x += Math.sin(k * 40) * 3; dot(g, '#ffd400', x, y, 5);
    ['£0', '£10', '£100', '£1K', 'PIE', '£1K', '£100', '£10', '£0'].forEach((p, i) => { box(g, i % 2 ? '#1d3fa8' : '#c8102e', 30 + i * 22, 118, 20, 20); txt(g, p, 40 + i * 22, 128, 6.5, '#fff', 'center'); }); badge(g, 'THE DROP'); } },
  { id: 'talent', kind: 'game', len: 22, draw(g, t, s) { box(g, '#05050a', 0, 0, W, H); for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,240,180,${0.12 + 0.06 * Math.sin(t * 2 + i)})`; g.beginPath(); g.moveTo(60 + i * 70, 0); g.lineTo(100 + Math.sin(t + i) * 20, 120); g.lineTo(150 + Math.sin(t + i) * 20, 120); g.lineTo(90 + i * 70, 0); g.fill(); }
    box(g, '#2a1a4a', 0, 110, W, 34); const sway = Math.sin(t * 3) * 4; g.save(); g.translate(128 + sway, 70); box(g, '#ffd400', -10, -10, 20, 34); dot(g, '#f0c8a0', 0, -18, 9); line(g, '#ffd400', 4, 8, -4, 18, -18 + Math.sin(t * 6) * 6); box(g, '#222', 16, -24, 4, 8); g.restore();
    for (let i = 0; i < 4; i++) { const x = 40 + i * 58, buzz = t > 6 + i * 4 && hash(s + i) > 0.4; box(g, '#111', x - 18, 116, 36, 22); txt(g, 'X', x, 127, 14, buzz ? '#ff2a2a' : '#3a0a0a', 'center', '900'); }
    for (let i = 0; i < 4; i++) { const k = ((t * 0.6 + i * 0.25) % 1); txt(g, '\uE06E', 150 + k * 60, 60 - k * 40 + i * 5, 12, `rgba(255,255,255,${1 - k})`); } caption(g, `GOT TALENT? · ${pick(NAMES, s)} SINGS "AN ODE TO CHIPS"`, null, '#7b2cbf', 6); } },
  { id: 'boxes', kind: 'game', len: 24, draw(g, t, s) { studio(g, '#1a1a1a', '#3a3a3a'); for (let i = 0; i < 12; i++) { const x = 10 + (i % 6) * 40, y = 22 + Math.floor(i / 6) * 38, open = t > 2 + i * 1.6 && hash(s + i) > 0.3;
      box(g, open ? '#555' : '#d4af37', x, y, 34, 32); txt(g, open ? ['1p', '£5', '£250', '£50K', 'A PIE', '10p'][Math.floor(hash(s + i * 2) * 6)] : String(i + 1), x + 17, y + 16, open ? 8 : 12, open ? '#fff' : '#111', 'center', '900'); }
    if (Math.floor(t / 6) % 2) { box(g, '#111', 60, 100, 136, 30); dot(g, '#c8102e', 76, 115, 6); txt(g, 'THE BANKER: £' + (1000 + Math.floor(hash(s + Math.floor(t / 6)) * 9000)), 140, 115, 9, '#ffd400', 'center', '900'); }
    else caption(g, 'DEAL OR NO MEAL', `${pick(NAMES, s)}: "NO MEAL!"`, '#c8102e', 100); badge(g, 'CH. FORE'); } },
  { id: 'eat-off', kind: 'game', len: 20, draw(g, t, s) { studio(g, '#3a1a00', '#1a0a00'); box(g, '#8a5a2a', 0, 96, W, 48);
    [70, 186].forEach((x, i) => { const n = Math.max(0, 6 - Math.floor(t * (0.25 + i * 0.07))); for (let j = 0; j < n; j++) { box(g, '#d8a050', x - 30 + j * 10, 88 - (j % 2) * 4, 9, 8); box(g, '#6a3a1a', x - 30 + j * 10, 92 - (j % 2) * 4, 9, 2); }
      person(g, x, 48, 1.2, { t, suit: ['#c8102e', '#1d3fa8'][i], tie: null, hair: '#2a1a0a', wide: 1.4 + i * 0.2, seed: i }); txt(g, String(6 - n), x, 110, 14, '#ffd400', 'center', '900'); });
    box(g, '#111', 104, 8, 48, 18); txt(g, mmss(Math.max(0, 60 - t * 3)), 128, 17, 10, '#ff3a3a', 'center', '900'); caption(g, 'THE BIG EAT-OFF', 'BURGERS IN 60 SECONDS · RONNIE WATCHING CLOSELY', '#ff6d00', 118); badge(g, 'FOOD ZONE'); } },

  // ---------------- EVERYTHING ELSE
  { id: 'ad-pie', kind: 'extra', len: 12, draw(g, t, s) { studio(g, '#ffd400', '#ff9a00'); const b = Math.abs(Math.sin(t * 4)) * 10; g.fillStyle = '#c8802a'; g.beginPath(); g.ellipse(80, 80 - b, 40, 20, 0, 0, 7); g.fill(); g.fillStyle = '#e8a850'; g.beginPath(); g.ellipse(80, 72 - b, 40, 14, 0, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; g.globalAlpha = 1 - k; dot(g, '#fff', 70 + i * 10, 56 - b - k * 30, 4 + k * 4); g.globalAlpha = 1; }
    txt(g, 'PIE BARN', 190, 40, 20, '#c8102e', 'center', '900'); txt(g, '2 FOR £3', 190, 70, 18, '#111', 'center', '900'); txt(g, '"IT\'S PIE O\'CLOCK"', 190, 96, 9, '#111', 'center'); box(g, '#c8102e', 0, H - 14, W, 14); txt(g, 'PIES MAY CONTAIN PIE', W / 2, H - 7, 7, '#fff', 'center'); } },
  { id: 'ad-kebab', kind: 'extra', len: 12, draw(g, t, s) { box(g, '#111', 0, 0, W, H); for (let i = 0; i < 10; i++) box(g, `hsl(${(t * 80 + i * 36) % 360},90%,50%)`, i * 26, 0, 26, 6); g.save(); g.translate(70, 76); g.rotate(Math.sin(t) * 0.1);
    box(g, '#8a5a2a', -10, -46, 20, 92); for (let i = 0; i < 8; i++) box(g, i % 2 ? '#6a3a1a' : '#a8703a', -14 + Math.sin(t * 3 + i) * 2, -44 + i * 11, 28, 9); box(g, '#ccc', -2, -54, 4, 110); g.restore();
    const z = 1 + Math.sin(t * 6) * 0.08; g.save(); g.translate(180, 52); g.scale(z, z); txt(g, 'KEBAB KING', 0, 0, 18, '#ffd400', 'center', '900'); g.restore(); txt(g, 'OPEN TILL 4AM', 180, 80, 11, '#fff', 'center'); txt(g, 'FREE CAN WITH EVERY LARGE', 180, 98, 8, '#3ae060', 'center'); } },
  { id: 'test-card', kind: 'extra', len: 10, draw(g, t, s) { ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'].forEach((c, i) => box(g, c, i * W / 7, 0, W / 7 + 1, 100)); for (let i = 0; i < 8; i++) box(g, `rgb(${i * 32},${i * 32},${i * 32})`, i * 32, 100, 32, 18);
    box(g, '#111', 0, 118, W, 26); dot(g, '#fff', W / 2, 50, 26); dot(g, '#c8102e', W / 2, 50, 20); txt(g, 'RS', W / 2, 50, 14, '#fff', 'center', '900'); txt(g, 'PLEASE STAND BY' + (Math.floor(t * 2) % 2 ? '' : ' ...'), W / 2, 131, 11, '#fff', 'center', '900');
    box(g, '#111', 196, 4, 56, 14); txt(g, '03:' + mmss(840 + t), 224, 11, 9, '#fff', 'center'); } },
  { id: 'shopping', kind: 'extra', len: 22, draw(g, t, s) { studio(g, '#e8f0ff', '#a8c0e8'); const it = pick([['THE DELUXE CHIP FRYER', '#888'], ['THE GRAVY FOUNTAIN', '#7a4a1a'], ['THE ELASTIC-WAIST TROUSER', '#2a3a6a']], s);
    g.save(); g.translate(80, 66); g.scale(Math.cos(t * 1.5), 1); box(g, it[1], -30, -30, 60, 56); box(g, '#ddd', -24, -24, 48, 10); dot(g, '#c8102e', 18, 18, 4); g.restore(); box(g, '#555', 40, 98, 80, 6);
    box(g, '#c8102e', 140, 14, 108, 22); txt(g, 'NOW ONLY', 194, 25, 10, '#fff', 'center', '900'); txt(g, '£' + (19 + (s % 30)) + '.99', 194, 52, 22, '#c8102e', 'center', '900'); txt(g, '£' + (89 + (s % 30)) + '.99', 194, 74, 10, '#666', 'center'); line(g, '#c8102e', 1.5, 170, 74, 218, 74);
    const left = Math.max(1, 47 - Math.floor(t * 2)); box(g, '#111', 140, 86, 108, 18); txt(g, `ONLY ${left} LEFT!`, 194, 95, 10, left < 10 ? '#ff3a3a' : '#ffd400', 'center', '900');
    caption(g, it[0], 'CALL 0800 000 000 · LINES OPEN NOW-ISH', '#1d3fa8', 112); badge(g, 'SHOP TV'); } },
  { id: 'horses', kind: 'extra', len: 24, draw(g, t, s) { box(g, '#9ad0f0', 0, 0, W, 30); box(g, '#3a9a3a', 0, 30, W, H - 30); const ox = (t * 60) % 40; for (let i = -1; i < 8; i++) { box(g, '#fff', i * 40 - ox, 36, 3, 14); } box(g, '#fff', 0, 40, W, 2);
    const names = ['GRAVY TRAIN', 'PIE IN THE SKY', 'CHIPPY\'S LAD', 'SECOND DINNER', 'BIG RON\'S BELLY'];
    names.forEach((n, i) => { const x = 40 + Math.sin(t * 0.3 + hash(s + i) * 6) * 50 + i * 6 + hash(s + i) * 30, y = 56 + i * 15, b = Math.abs(Math.sin(t * 9 + i)) * 3;
      g.fillStyle = ['#5a3a1a', '#222', '#8a5a2a', '#c8a070', '#3a2a1a'][i]; g.beginPath(); g.ellipse(x, y - b, 14, 5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 13, y - 5 - b, 6, 3, -0.6, 0, 7); g.fill();
      line(g, g.fillStyle, 1.5, x - 8, y - b, x - 10 + Math.sin(t * 14 + i) * 3, y + 7); line(g, g.fillStyle, 1.5, x + 8, y - b, x + 10 - Math.sin(t * 14 + i) * 3, y + 7); box(g, ['#c8102e', '#ffd400', '#1d3fa8', '#eee', '#0e7a4a'][i], x - 3, y - 11 - b, 6, 5); });
    const order = names.map((n, i) => [n, Math.sin(t * 0.3 + hash(s + i) * 6) * 50 + i * 6 + hash(s + i) * 30]).sort((a, b) => b[1] - a[1]); box(g, 'rgba(0,0,0,0.7)', 0, 0, W, 14);
    txt(g, order.slice(0, 3).map((o, i) => `${i + 1}. ${o[0]}`).join('  '), 6, 7, 8); } },
  { id: 'nature', kind: 'extra', len: 20, draw(g, t, s) { box(g, '#bfe0f8', 0, 0, W, 70); box(g, '#e8d8a8', 0, 70, W, 74); box(g, '#4a90c8', 0, 58, W, 12);
    box(g, '#fff', 110, 100, 40, 20); for (let i = 0; i < 8; i++) box(g, '#f0c040', 114 + i * 4, 98 - (i % 3), 3, 12);
    for (let i = 0; i < 3; i++) { const k = (t * 0.25 + i / 3) % 1, x = 40 + i * 70 + Math.sin(t + i) * 20 - (i === 1 ? 0 : 0), y = i === 1 ? 92 + Math.abs(Math.sin(t * 2)) * -4 : 30 + Math.sin(t * 3 + i) * 10, f = Math.sin(t * 12 + i) * 6;
      g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(x, y, 10, 6, 0, 0, 7); g.fill(); dot(g, '#f4f4f4', x + 8, y - 4, 4); box(g, '#ffb020', x + 11, y - 5, 5, 2); g.fillStyle = '#aaa'; g.beginPath(); g.moveTo(x - 2, y - 2); g.lineTo(x - 16, y - 8 + f); g.lineTo(x + 4, y - 2); g.fill(); dot(g, '#111', x + 9, y - 5, 1); }
    caption(g, 'PLANET CHIPS', pick(['"THE GULL WAITS. THE GULL IS PATIENT."', '"NO CHIP IS SAFE ON THIS STRETCH OF COAST"', '"AND HERE, THE MOMENT OF THEFT"'], s, Math.floor(t / 7)), '#2a5a2a', 6); } },
  { id: 'ad-gym', kind: 'extra', len: 12, draw(g, t, s) { box(g, '#111', 0, 0, W, H); const k = Math.abs(Math.sin(t * 2)); box(g, '#444', 40, 60 - k * 30, 120, 6); box(g, '#c8102e', 30, 48 - k * 30, 12, 30); box(g, '#c8102e', 158, 48 - k * 30, 12, 30);
    person(g, 100, 80 - k * 4, 1.1, { t, suit: '#ffd400', tie: null, hair: '#3a2a1a', talk: 0 }); txt(g, 'PUMP\'D GYM', 210, 40, 14, '#ffd400', 'center', '900'); txt(g, 'JOIN TODAY', 210, 62, 10, '#fff', 'center');
    txt(g, '(WE KNOW YOU WON\'T)', 210, 80, 8, '#888', 'center'); box(g, '#ffd400', 0, H - 16, W, 16); txt(g, 'FIRST MONTH FREE · SECOND MONTH ALSO NEVER USED', W / 2, H - 8, 8, '#111', 'center', '900'); } },
  { id: 'cartoon', kind: 'extra', len: 18, draw(g, t, s) { box(g, '#7ad0ff', 0, 0, W, 100); box(g, '#7ad04a', 0, 100, W, 44); dot(g, '#ffe040', 220, 24, 14);
    const cx = ((t * 40) % (W + 80)) - 40, dy = Math.abs(Math.sin(t * 6)) * 10; g.fillStyle = '#ff9ad0'; g.beginPath(); g.ellipse(cx, 96 - dy, 18, 14, 0, 0, 7); g.fill(); dot(g, '#fff', cx + 6, 88 - dy, 5); dot(g, '#111', cx + 7, 88 - dy, 2);
    const ex = cx + 60 + Math.sin(t * 2) * 6; g.fillStyle = '#8a8aff'; g.beginPath(); g.ellipse(ex, 96 - Math.abs(Math.sin(t * 6 + 1)) * 12, 14, 18, 0, 0, 7); g.fill(); dot(g, '#c8a050', ex + 10, 80, 6);
    box(g, '#fff', 20, 14, 120, 18); txt(g, pick(['"COME BACK WITH MY SANDWICH!"', '"NOT THE TRIFLE!"', '"I\'LL GET YOU, BLOB!"'], s, Math.floor(t / 6)), 80, 23, 8, '#111', 'center', '900'); badge(g, 'KIDS TV'); } },
];

// ------------------------------------------------------------------ the TVs themselves
let NOISE = null;      // one sheet of static, drawn at a random spot for the channel-change blip
function noise() {
  if (NOISE) return NOISE; NOISE = document.createElement('canvas'); NOISE.width = W; NOISE.height = H * 2;
  const g = NOISE.getContext('2d'), im = g.createImageData(W, H * 2); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return NOISE;
}
// draw one programme at time t into a 2D context (also used by the tests)
export function drawShow(g, show, t, seed = 0) { g.save(); g.clearRect(0, 0, W, H); show.draw(g, Math.max(0, t), seed); g.restore(); }

const _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _sp = new THREE.Sphere(), _v = new THREE.Vector3();
export class TVShows {
  // every screen in the level: the pub's (room.tvs, which can be smashed) and furniture.js's tellies (userData.tv)
  constructor(scene, room) {
    this.tvs = []; this.clock = 0;
    const add = (mesh, src) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = mesh.material, old = m.map; m.map = tex; if (m.color) m.color.setHex(0xffffff); m.needsUpdate = true; if (old) old.dispose(); mesh.userData.live = true;      // (drawn on as it plays: never packed onto a sign sheet, perf.js)
      mesh.geometry.computeBoundingSphere(); this.tvs.push({ mesh, src, c, g: c.getContext('2d'), tex, show: null, t: 0, blip: 0, last: null, seed: 0, drawT: 0 }); };
    for (const t of room.tvs || []) add(t.label, t);
    scene.traverse(o => { if (o.userData && o.userData.tv && o.material) add(o, null); });
    for (const tv of this.tvs) { this.next(tv); tv.t = Math.random() * tv.show.len * 0.7; tv.blip = 0; this.draw(tv); }
  }
  // a new programme, not the one just on and not what any other telly is showing
  next(tv) {
    const busy = new Set(this.tvs.map(o => o.show)), all = SHOWS.filter(p => p !== tv.show && !busy.has(p));
    tv.last = tv.show; tv.show = all[Math.floor(Math.random() * all.length)] || SHOWS[0]; tv.seed = Math.floor(Math.random() * 1000); tv.t = 0; tv.blip = BLIP;
  }
  alive(tv) { return !(tv.src && tv.src.broken) && tv.mesh.material.map === tv.tex; }      // (smashed: its map is the broken glass now; a video on it: tv.js's)
  draw(tv) {
    const g = tv.g; if (tv.blip > 0) { g.drawImage(noise(), 0, -Math.floor(Math.random() * H), W, H * 2); }
    else drawShow(g, tv.show, tv.t, tv.seed);
    tv.tex.needsUpdate = true; tv.drawT = 1 / FPS;
  }
  update(dt, camera) {
    this.clock += dt; let fr = null;
    for (const tv of this.tvs) {
      if (!this.alive(tv)) continue;
      if (tv.blip > 0) tv.blip -= dt; else if ((tv.t += dt) > tv.show.len) this.next(tv);
      if ((tv.drawT -= dt) > 0) continue;
      // only a telly you could see gets drawn: near, facing you, in view
      const mesh = tv.mesh; mesh.getWorldPosition(_v); const d = camera.getWorldPosition(_sp.center).distanceTo(_v); if (d > NEAR) continue;
      if (!fr) { camera.updateMatrixWorld(); fr = _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
      _sp.center.copy(_v); _sp.radius = mesh.geometry.boundingSphere.radius; if (!fr.intersectsSphere(_sp)) continue;
      this.draw(tv);
    }
  }
}
