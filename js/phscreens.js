// PROP HUNT'S OWN SCREENS on the 512x512 panel (impgames.js's Panel: phone, computer and the headset): the fairground's
// shooting gallery at night. A striped tent along the top, a gilt frame with bulbs chasing round it, the wooden counter
// at the bottom. The round's scores are prize tickets, the final scores a prize stand with the awards as rosettes.
// Drawn with menuart.js; the hit boxes stay where prophunt.js says.
import { icon, rr, say, grain, layer, tent, bulbs, ribbon, ticket, rosette, button, face } from './menuart.js';

const GOLD = '#e9b649', CREAM = '#fff3dc', RED = '#d62828', INK = '#2a1458';
// the gallery behind every Prop Hunt screen (t: seconds, the bulbs chase)
export function gallery(g, t) {
  g.drawImage(layer('ph-gallery', 512, 512, (x) => {
    const bg = x.createRadialGradient(256, 150, 30, 256, 300, 420); bg.addColorStop(0, '#53308f'); bg.addColorStop(1, '#130a2c'); x.fillStyle = bg; rr(x, 4, 4, 504, 504, 30); x.fill();
    x.save(); rr(x, 4, 4, 504, 504, 30); x.clip();
    for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(255,240,200,${0.12 + (i % 4) * 0.07})`; x.beginPath(); x.arc((i * 131 + 17) % 512, 66 + (i * 71) % 360, 0.8 + (i % 3) * 0.6, 0, 7); x.fill(); }
    const wd = x.createLinearGradient(0, 448, 0, 512); wd.addColorStop(0, '#9a5422'); wd.addColorStop(1, '#4a2208'); x.fillStyle = wd; x.fillRect(0, 448, 512, 64);
    x.fillStyle = 'rgba(255,220,160,0.35)'; x.fillRect(0, 448, 512, 2); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, 458 + i * 9, 512, 1); }
    grain(x, 0, 0, 512, 512, 1.2); tent(x, 4, 4, 504, 30, [RED, CREAM]);
    x.restore();
    x.lineWidth = 8; x.strokeStyle = GOLD; rr(x, 4, 4, 504, 504, 30); x.stroke(); x.lineWidth = 2; x.strokeStyle = '#7a4e12'; rr(x, 9, 9, 494, 494, 26); x.stroke();
  }), 0, 0);
  bulbs(g, 16, 16, 480, 480, 22, t, { gap: 30, size: 3.4 });
}
const roleIcon = (g, role, x, y, s) => { if (role === 'seeker') icon(g, 'target', x, y, s, RED); else if (role === 'hider') icon(g, 'hide', x, y, s, '#1d9a58'); else if (role === 'ghost') icon(g, 'ghost', x, y, s, '#7a86a8'); else icon(g, 'eye', x, y, s, '#9a8fb8'); };
const coin = (g, x, y, r, s) => { g.fillStyle = '#9a6a12'; g.beginPath(); g.arc(x, y + 2, r, 0, 7); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff1b8'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r - 3, 0, 7); g.stroke(); say(g, s, x, y + 1, { size: Math.min(16, r), col: '#3a2400', maxW: r * 1.7 }); };

// the end of a round. d: { r, of, seekersWin, why, rows: [{ name, img, role ('seeker' | 'hider' | 'ghost' | 'spec'), round, total, me }], footer }
export function roundCard(g, d, t) {
  gallery(g, t);
  g.fillStyle = CREAM; rr(g, 196, 46, 120, 22, 11); g.fill(); say(g, `ROUND ${d.r} OF ${d.of}`, 256, 58, { size: 13, col: '#7a0f0f', maxW: 110 });
  ribbon(g, d.seekersWin ? 'THE SEEKERS WIN' : 'THE HIDERS WIN', 256, 96 + Math.sin(t * 4) * 1.5, 320, { col: d.seekersWin ? '#d9481c' : '#1d9a58', size: 26 });
  say(g, String(d.why || ''), 256, 134, { size: 15, col: CREAM, maxW: 440 });
  say(g, 'PLAYER', 44, 158, { size: 11, col: GOLD, align: 'left', maxW: 100 }); say(g, 'ROUND', 380, 158, { size: 11, col: GOLD, maxW: 60 }); say(g, 'TOTAL', 456, 158, { size: 11, col: GOLD, maxW: 60 });
  const n = d.rows.length, rh = Math.min(30, 266 / Math.max(1, n));
  d.rows.forEach((r, i) => { const k = Math.min(1, t * 2.2 - i * 0.12); if (k <= 0) return; const y = 176 + i * rh;
    g.save(); g.globalAlpha = k; g.translate((1 - k) * 60, 0);
    ticket(g, 24, y - rh / 2 + 1, 464, rh - 3, { col: r.me ? '#ffe9a8' : CREAM, edge: r.me ? '#c8901a' : 'rgba(122,15,15,0.5)' });
    g.strokeStyle = 'rgba(122,15,15,0.35)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(340, y - rh / 2 + 4); g.lineTo(340, y + rh / 2 - 6); g.stroke(); g.setLineDash([]);
    const fr = rh / 2 - 4; face(g, r.img, 44, y - 1, fr, { ring: INK, lw: 1.5, grey: r.role === 'ghost' }); roleIcon(g, r.role, 44 + fr + 13, y - 1, Math.min(18, rh * 0.62));
    const dx = r.col ? 13 : 0; if (r.col) { g.beginPath(); g.arc(44 + fr + 31, y - 1, 5, 0, Math.PI * 2); g.fillStyle = r.col; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.stroke(); }      // (their own colour, pcolors.js) 
    say(g, r.name + (r.me ? ' (YOU)' : ''), 44 + fr + 26 + dx, y - 1, { size: Math.min(16, rh * 0.56), col: INK, align: 'left', maxW: 230 - dx });
    say(g, (r.round > 0 ? '+' : '') + r.round, 380, y - 1, { size: Math.min(17, rh * 0.6), col: r.round > 0 ? '#1d7a2c' : r.round < 0 ? '#c4161c' : '#8a7fa8', maxW: 60 });
    coin(g, 456, y - 1, Math.min(13, rh * 0.44), String(r.total));
    g.restore(); });
  icon(g, 'clock', 120, 478, 20, CREAM); say(g, d.footer, 136, 479, { size: 16, col: CREAM, align: 'left', maxW: 340 });
}

// the end of the game. d: { ranked: [{ name, img, pts, me }], aw: [[title, who, what]], host, playB, lobbyB }
export function finalCard(g, d, t) {
  gallery(g, t);
  ribbon(g, 'PROP HUNT · FINAL SCORES', 256, 62, 340, { col: RED, size: 20 });
  // the prize stand: 2nd, 1st, 3rd
  const base = 270; for (const [i, x, hgt, col] of [[1, 136, 66, '#c0c7d6'], [0, 256, 92, GOLD], [2, 376, 48, '#d08a4a']]) { const r = d.ranked[i]; if (!r) continue;
    const k = Math.min(1, Math.max(0, t * 1.6 - (2 - i) * 0.3)), hh = hgt * k;
    g.save(); rr(g, x - 54, base - hh, 108, hh, 6); g.clip(); for (let s = 0; s < 8; s++) { g.fillStyle = s % 2 ? CREAM : RED; g.fillRect(x - 54 + s * 13.5, base - hh, 13.5, hh); } g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - 54, base - 8, 108, 8); g.restore();
    g.fillStyle = col; rr(g, x - 58, base - hh - 6, 116, 10, 4); g.fill();
    if (hh > 26) { g.fillStyle = col; g.beginPath(); g.arc(x, base - hh / 2 + 2, 15, 0, 7); g.fill(); say(g, String(i + 1), x, base - hh / 2 + 3, { size: 18, col: '#3a2400', maxW: 26 }); }
    if (k > 0.5) { const cy = base - hh - 44 + (i === 0 ? Math.sin(t * 4) * 3 : 0); face(g, r.img, x, cy, 30, { ring: col, lw: 4 }); if (i === 0) icon(g, 'crown', x, cy - 42, 30, GOLD);
      say(g, r.name, x, base - hh - 2 - 12, { size: 13, col: '#fff', maxW: 112, edge: 4 }); say(g, r.pts + ' PTS', x, base + 14, { size: 14, col, maxW: 112, edge: 3 }); } }
  // everyone else, as tickets
  d.ranked.slice(3, 9).forEach((r, i) => { const x = i % 2 ? 270 : 26, y = 288 + Math.floor(i / 2) * 18; ticket(g, x, y, 216, 15, { col: r.me ? '#ffe9a8' : CREAM, edge: 'rgba(122,15,15,0.4)' });
    say(g, `${i + 4}. ${r.name}`, x + 12, y + 8, { size: 11, col: INK, align: 'left', maxW: 150 }); say(g, String(r.pts), x + 206, y + 8, { size: 11, col: '#7a0f0f', align: 'right', maxW: 50 }); });
  // the awards: a rosette each
  const top = d.ranked.length > 3 ? 364 : 330; d.aw.slice(0, 4).forEach((a, i) => { const x = i % 2 ? 380 : 136, y = top + Math.floor(i / 2) * 40;
    g.fillStyle = 'rgba(20,10,44,0.7)'; rr(g, x - 116, y - 17, 232, 36, 8); g.fill(); g.strokeStyle = 'rgba(233,182,73,0.6)'; g.lineWidth = 1.5; rr(g, x - 116, y - 17, 232, 36, 8); g.stroke();
    rosette(g, x - 96, y - 3, 11, [RED, '#1e4ea8', '#1d9a58', '#c8901a'][i % 4]);
    say(g, a[0], x - 78, y - 6, { size: 12, col: GOLD, align: 'left', maxW: 186 }); say(g, `${a[1]} · ${a[2]}`, x - 78, y + 9, { size: 11, col: '#fff', align: 'left', maxW: 186 }); });
  if (d.host) button(g, d.playB, 'PLAY AGAIN', { ic: 'play', bg: RED, ink: CREAM, edge: '#3a0505', size: 21 });
  else say(g, 'THE HOST CAN PLAY AGAIN', d.playB.x + d.playB.w / 2, d.playB.y + d.playB.h / 2, { size: 14, col: CREAM, maxW: d.playB.w });
  button(g, d.lobbyB, 'LOBBY', { ic: 'back', bg: '#3a2470', ink: CREAM, edge: '#120830', size: 21 });
}
