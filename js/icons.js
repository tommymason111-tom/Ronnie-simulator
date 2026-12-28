// THE GAME'S ICONS (no emojis anywhere: the owner's rule, 2026-12-03). One hand-drawn set, in the fight poster's style
// (js/playposter.js): chunky shapes, warm fills, a dark ink outline, on a 48x48 grid. A plain script, loaded straight
// after crash.js, so everything after it can use window.Icons.
//
// An icon in a string is ONE character from the Private Use Area (U+E000 + its place in NAMES below; append only, never
// reorder): the game's words keep their icons wherever they go, and nothing that shows words needs to know about them:
//   - the page (DOM): any text with an icon character is wrapped as it appears (a MutationObserver):
//     <i class="rsi"><b>char</b><svg/></i>. The char stays (hidden, font-size 0) so textContent doesn't change.
//   - any 2D canvas (the VR panels, speech bubbles, cards, sprites): fillText / strokeText / measureText draw and measure
//     the icon characters as icons (CanvasRenderingContext2D is patched; plain words take the old path untouched).
//   - spoken lines: voices.js cleanLine drops them (\p{Co}), so the clips' hashes don't change.
// In code, write an icon as its escape (' BURGER') or Icons.c('burger'). Icons.svg(name) gives a whole <svg>,
// Icons.draw(ctx, name, x, y, size) paints one on a canvas, Icons.plain(s) drops the icon characters (attributes,
// <option>s, document.title, anything not drawn by us). tests/noemoji.test.mjs keeps emojis out.
(function () {
const INK = '#1b1433', CREAM = '#fff3d6';
// a line drawn in a colour with an ink edge (the arrows, ticks, crosses)
const L = (d, col = 'currentColor', w = 4.5) => `<path d="${d}" fill="none" stroke-width="${w + 3.4}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
const rays = (cx, cy, r0, r1, n, rot = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = rot + i * Math.PI * 2 / n; d += `M${(cx + Math.cos(a) * r0).toFixed(1)} ${(cy + Math.sin(a) * r0).toFixed(1)}L${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}`; } return d; };
const gear = () => { let d = ''; const n = 8; for (let i = 0; i < n * 2; i++) { const a0 = (i - 0.5) * Math.PI / n, a1 = (i + 0.5) * Math.PI / n, r = i % 2 ? 15 : 20; const p = (a) => `${(24 + Math.cos(a) * r).toFixed(1)} ${(24 + Math.sin(a) * r).toFixed(1)}`; d += (i ? 'L' : 'M') + p(a0) + 'L' + p(a1); } return d + 'z'; };
const HEART = 'M24 42S5 30 5 17a10 10 0 0 1 19-4 10 10 0 0 1 19 4c0 13-19 25-19 25z';
const face = (bits, col = '#f3cdb4') => `<circle cx="24" cy="24" r="19" fill="${col}"/>${bits}`;
const BURGER = `<path d="M8 22c0-9 7-14 16-14s16 5 16 14z" fill="#e8a64a"/><path d="M14 14l2 1M22 11l2 1M30 14l2 1" stroke="#fff3d6" stroke-width="2"/><path d="M6 25h36l-3 5-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#7fae52"/><rect x="8" y="29" width="32" height="6" rx="3" fill="#6b3a22"/><path d="M9 36h30v1a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z" fill="#e8a64a"/><path d="M13 17c2-4 6-6 10-6" stroke="#fff8" stroke-width="2" fill="none"/>`;
const STAR = 'M24 4l6 12.5 13.5 1.8-9.8 9.5 2.4 13.5L24 34.8l-12.1 6.5 2.4-13.5-9.8-9.5L18 16.5z';
const ICONS = {
  // ---- the fight poster's own (js/playposter.js)
  burger: BURGER,
  forks: `<g transform="rotate(38 24 24)"><path d="M18 4v9a6 6 0 0 0 12 0V4h-3v8h-1.5V4h-3v8H21V4z" fill="#dfe4ee"/><rect x="22" y="19" width="4" height="25" rx="2" fill="#dfe4ee"/></g><g transform="rotate(-38 24 24)"><path d="M18 4v9a6 6 0 0 0 12 0V4h-3v8h-1.5V4h-3v8H21V4z" fill="#dfe4ee"/><rect x="22" y="19" width="4" height="25" rx="2" fill="#c43a3a"/></g>`,
  trophy: `<path d="M15 11H9a6 6 0 0 0 7 9M33 11h6a6 6 0 0 1-7 9" fill="none"/><path d="M14 6h20v10a10 10 0 0 1-20 0z" fill="#e8b04a"/><rect x="21" y="25" width="6" height="7" fill="#c98a28"/><rect x="14" y="32" width="20" height="9" rx="2" fill="#7a4a24"/><path d="M18 10v6a6 6 0 0 0 3 5" stroke="#fff8" stroke-width="2" fill="none"/>`,
  sizes: `<path d="M3 43h42" fill="none"/><ellipse cx="9" cy="37" rx="5" ry="6" fill="#f3cdb4"/><ellipse cx="21" cy="33" rx="7" ry="10" fill="#f3cdb4"/><ellipse cx="36" cy="27" rx="10" ry="16" fill="#f3cdb4"/><circle cx="7.5" cy="35" r=".8" fill="${INK}"/><circle cx="10.5" cy="35" r=".8" fill="${INK}"/><circle cx="19" cy="29" r="1" fill="${INK}"/><circle cx="23" cy="29" r="1" fill="${INK}"/><circle cx="32" cy="21" r="1.3" fill="${INK}"/><circle cx="40" cy="21" r="1.3" fill="${INK}"/>`,
  play: `<path d="M15 9l25 15-25 15z" fill="currentColor" stroke="currentColor"/>`,
  back: `<path d="M22 11L9 24l13 13M10 24h29" fill="none" stroke="currentColor" stroke-width="5"/>`,
  swap: `<path d="M10 20a14 14 0 0 1 25-7" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M37 5v10H27" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M38 28a14 14 0 0 1-25 7" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M11 43V33h10" fill="none" stroke="currentColor" stroke-width="4.5"/>`,
  book: `<path d="M24 13c-5-4-12-4-18-3v26c6-1 13-1 18 3z" fill="#fff3d6"/><path d="M24 13c5-4 12-4 18-3v26c-6-1-13-1-18 3z" fill="#efd9a8"/><path d="M24 13v26" fill="none"/><path d="M10 17c3-1 7-1 10 1M10 23c3-1 7-1 10 1M28 18c3-2 7-2 10-1M28 24c3-2 7-2 10-1" fill="none" stroke-width="1.8"/>`,
  speaker: `<path d="M7 18h8l11-9v30l-11-9H7z" fill="#fff3d6"/><path d="M32 17a9 9 0 0 1 0 14M37 12a16 16 0 0 1 0 24" fill="none" stroke="currentColor" stroke-width="3.5"/>`,
  people: `<circle cx="17" cy="16" r="7" fill="#f3cdb4"/><path d="M4 40a13 13 0 0 1 26 0z" fill="#7a9ad8"/><circle cx="32" cy="18" r="6.5" fill="#e5b08e"/><path d="M22 41a12 12 0 0 1 22 0z" fill="#c46a5a"/>`,
  crowd: `<circle cx="11" cy="20" r="5.5" fill="#e5b08e"/><circle cx="37" cy="20" r="5.5" fill="#f1c3a5"/><path d="M2 40a9 9 0 0 1 18 0zM28 40a9 9 0 0 1 18 0z" fill="#6a7ab8"/><circle cx="24" cy="16" r="7" fill="#f3cdb4"/><path d="M12 42a12 12 0 0 1 24 0z" fill="#d9901a"/>`,
  clock: `<rect x="20" y="3" width="8" height="5" rx="1.5" fill="#c98a28"/><path d="M36 10l4 4" fill="none" stroke-width="3.5"/><circle cx="24" cy="27" r="17" fill="#fff3d6"/><circle cx="24" cy="27" r="12" fill="none" stroke-width="1.5" stroke-dasharray="1.5 4.8"/><path d="M24 27V17M24 27l7 4" fill="none" stroke="#c43a3a" stroke-width="3"/><circle cx="24" cy="27" r="2" fill="${INK}"/>`,
  trolley: `<path d="M3 9h7l5 22h23l4-15H12" fill="#9ec3ea"/><path d="M14 21h26M16 26h22" fill="none" stroke-width="1.8"/><path d="M15 31l-2 5h26" fill="none"/><circle cx="17" cy="41" r="3.5" fill="#fff3d6"/><circle cx="34" cy="41" r="3.5" fill="#fff3d6"/>`,
  guard: `<path d="M9 27c0-11 7-18 15-18s15 7 15 18z" fill="#2a3a7a"/><path d="M5 27h38l-4 7H9z" fill="#141c4c"/><path d="M24 12l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" fill="#e8b04a" stroke-width="1.8"/><path d="M13 39h22" fill="none" stroke-width="3"/>`,
  grill: `<path d="M5 22h38a19 15 0 0 1-38 0z" fill="#3a3a48"/><path d="M5 22h38" fill="none"/><path d="M15 34l-5 11M33 34l5 11M24 37v8" fill="none"/><rect x="9" y="13" width="18" height="6" rx="3" fill="#b8562a"/><rect x="25" y="14" width="14" height="5" rx="2.5" fill="#8a3a22"/><path d="M15 9q-2-3 0-6M30 10q-2-3 0-6" fill="none" stroke="#fff3d6aa" stroke-width="2"/>`,
  salad: `<path d="M5 22h38a19 17 0 0 1-38 0z" fill="#fff3d6"/><path d="M8 22c0-6 5-9 9-7 2-5 9-6 12-2 4-3 11 0 11 9" fill="#7fae52"/><circle cx="19" cy="18" r="3" fill="#d8464a"/><rect x="27" y="15" width="7" height="7" rx="1" fill="#efe6c8"/><path d="M12 28q12 6 24 0" fill="none" stroke-width="1.8"/>`,
  flex: `<path d="M7 41c-3-9-1-18 5-24l4-7c1-2 4-3 6-1l1 2-4 7c5-2 10 0 12 4 5-1 10 3 10 9 0 6-6 10-13 10z" fill="#f3cdb4"/><path d="M19 26q5 4 9-1" fill="none" stroke-width="2"/><path d="M33 31q2 3 0 6" fill="none" stroke-width="2"/>`,
  eye: `<path d="M3 24c6-9 13-14 21-14s15 5 21 14c-6 9-13 14-21 14S9 33 3 24z" fill="#fff"/><circle cx="29" cy="23" r="8" fill="#8a5ac8"/><circle cx="30" cy="23" r="3.5" fill="${INK}" stroke="none"/><circle cx="27" cy="20.5" r="1.6" fill="#fff" stroke="none"/>`,
  strikes: `<path d="M4 15l10 10M14 15L4 25M19 15l10 10M29 15l-10 10M34 15l10 10M44 15l-10 10" fill="none" stroke="#d8464a" stroke-width="4.5"/><path d="M4 34h40" fill="none" stroke="#fff3d6" stroke-width="2.6" stroke-dasharray="3 4"/>`,
  wine: `<path d="M13 5h22c1 11-3 19-11 19S12 16 13 5z" fill="#fff3d6"/><path d="M13.6 12h20.8c-1 7-5 11-10.4 11S14.6 19 13.6 12z" fill="#8a1f3a" stroke="none"/><path d="M24 24v14M15 42c3-3 15-3 18 0z" fill="#fff3d6"/><path d="M17 8q-1 6 2 10" fill="none" stroke="#fff" stroke-width="2"/>`,
  fries: `<path d="M14 18l-3-12M19 17l-1-13M24 17V3M29 17l1-12M34 18l3-11" fill="none" stroke="#e8b04a" stroke-width="5"/><path d="M8 17h32l-4 27H12z" fill="#c43a3a"/><path d="M15 26q9 6 18 0" fill="none" stroke="#fff3d6" stroke-width="2.4"/>`,
  medal: `<path d="M12 3l7 17h10l7-17h-8l-4 9-4-9z" fill="#5a7ad8"/><circle cx="24" cy="31" r="13" fill="#cd8a4a"/><circle cx="24" cy="31" r="8.5" fill="#e6aa6a" stroke-width="1.8"/><path d="M24 25l1.9 3.8 4.1.5-3 2.9.8 4.1-3.8-2.1-3.8 2.1.8-4.1-3-2.9 4.1-.5z" fill="#fff3d6" stroke-width="1.4"/>`,
  pass: `<rect x="5" y="8" width="18" height="32" rx="4" fill="#22358a"/><rect x="8" y="12" width="12" height="22" rx="1.5" fill="#fff3d6" stroke-width="1.6"/><path d="M27 18q8-6 15 2" fill="none" stroke-width="3"/><path d="M43 13l-1 8-7-2" fill="none" stroke-width="3"/><path d="M42 30q-8 6-15-2" fill="none" stroke-width="3"/><path d="M26 35l1-8 7 2" fill="none" stroke-width="3"/>`,
  pint: `<path d="M11 10h26l-3 33H14z" fill="#d9901a"/><path d="M10 6c2-3 6-2 8-1 2-2 6-2 8 0 3-2 8-1 10 1 2 1 2 5 1 6H11c-2-1-2-4-1-6z" fill="#fff3d6"/><path d="M16 18l1.5 20" fill="none" stroke="#fff8" stroke-width="2.4"/>`,
  coin: `<circle cx="24" cy="24" r="19" fill="#e8b04a"/><circle cx="24" cy="24" r="14" fill="none" stroke-width="1.8"/><path d="M29 16c-2-3-8-3-9 1-1 3 1 6 1 9 0 3-2 5-4 7h13M16 26h10" fill="none" stroke-width="3"/>`,
  knife: `<path d="M8 40L31 13c3-3 8-4 10-2-1 5-6 11-13 18l-5 5z" fill="#dfe4ee"/><path d="M8 40l5 5 6-6-5-5z" fill="#6b3a22"/><path d="M28 19l-8 9" fill="none" stroke="#fff" stroke-width="2"/>`,
  spanner: `<path d="M36 4a10 10 0 0 0-11 13L6 36a4.3 4.3 0 0 0 6 6l19-19A10 10 0 0 0 44 12l-6 6-6-2-2-6 6-6z" fill="#b8c2d6"/><circle cx="9.5" cy="38.5" r="1.8" fill="${INK}"/>`,
  bell: `<path d="M24 5a3 3 0 0 1 3 3v1c7 2 10 8 10 16v8l4 5H7l4-5v-8c0-8 3-14 10-16V8a3 3 0 0 1 3-3z" fill="#e8b04a"/><path d="M19 38a5 5 0 0 0 10 0" fill="#c98a28"/><path d="M16 18q2-5 6-6" fill="none" stroke="#fff8" stroke-width="2"/><path d="M42 12q3 4 2 9M6 12q-3 4-2 9" fill="none" stroke-width="2.4"/>`,
  mask: `<path d="M7 9c11 4 23 4 34 0 2 14-1 32-17 34C8 41 5 23 7 9z" fill="#fff3d6"/><path d="M13 19q4-3 8 0M27 19q4-3 8 0" fill="none" stroke-width="3"/><path d="M14 28q10 10 20 0q-10 4-20 0z" fill="#8a3a5a"/><path d="M11 13q0 10 3 15" fill="none" stroke="#fff" stroke-width="2"/>`,
  magnifier: `<path d="M30 30l11 11" fill="none" stroke="#6b3a22" stroke-width="8"/><path d="M30 30l11 11" fill="none" stroke="#9a5a32" stroke-width="3.5"/><circle cx="20" cy="20" r="13" fill="#bfe0f4"/><path d="M13 16a8 8 0 0 1 6-6" fill="none" stroke="#fff" stroke-width="2.6"/>`,
  horn: `<path d="M5 20v8l8 1 26 12V7L13 19z" fill="#e8b04a"/><rect x="3" y="19" width="6" height="10" rx="2" fill="#c98a28"/><path d="M39 7c3 4 4 9 4 17s-1 13-4 17" fill="#c98a28"/><path d="M15 23l20-9" fill="none" stroke="#fff8" stroke-width="2"/>`,
  feet: `<path d="M12 6c5 0 7 5 6 11-1 5-2 8-6 8s-5-4-5-9c0-6 2-10 5-10z" fill="#fff3d6"/><ellipse cx="12" cy="31" rx="4.5" ry="4" fill="#fff3d6"/><path d="M34 15c5 0 7 5 6 11-1 5-2 8-6 8s-5-4-5-9c0-6 2-10 5-10z" fill="#fff3d6"/><ellipse cx="34" cy="40" rx="4.5" ry="4" fill="#fff3d6"/>`,
  dove: `<path d="M6 26c6 0 10-4 14-8 6-6 14-6 18-2l6-1-4 4c0 10-8 17-19 17-6 0-11-3-15-10z" fill="#fff"/><path d="M18 26c4-9 10-14 16-14-4 4-6 10-6 16" fill="#e8eef8"/><circle cx="38" cy="18" r="1.3" fill="${INK}"/><path d="M16 34l-4 8M22 35l-1 8" fill="none" stroke-width="2"/><path d="M44 15l-4-6" fill="none" stroke="#7fae52" stroke-width="2.6"/>`,
  infinity: `<path d="M24 24c-4-5-7-9-12-9a9 9 0 0 0 0 18c5 0 8-4 12-9s7-9 12-9a9 9 0 0 1 0 18c-5 0-8-4-12-9z" fill="none" stroke-width="9"/><path d="M24 24c-4-5-7-9-12-9a9 9 0 0 0 0 18c5 0 8-4 12-9s7-9 12-9a9 9 0 0 1 0 18c-5 0-8-4-12-9z" fill="none" stroke="#7dc0e8" stroke-width="4.5"/>`,
  monster: `<path d="M10 14L6 3l11 7M38 14l4-11-11 7" fill="#fff3d6"/><path d="M8 26c0-12 7-18 16-18s16 6 16 18v6c0 7-7 11-16 11S8 39 8 32z" fill="#c8323c"/><path d="M14 22l7 3M34 22l-7 3" fill="none" stroke-width="3"/><circle cx="18" cy="27" r="2.4" fill="#fff3d6" stroke-width="1.6"/><circle cx="30" cy="27" r="2.4" fill="#fff3d6" stroke-width="1.6"/><path d="M15 34h18l-2 5H17z" fill="#2a0a12"/><path d="M18 34l1.5 2.5 1.5-2.5M27 34l1.5 2.5 1.5-2.5" fill="#fff3d6" stroke-width="1"/>`,
  throw: `<path d="M3 16h12M2 24h10M3 32h12" fill="none" stroke="#fff3d6" stroke-width="3"/><g transform="translate(14 8) scale(.68)">${BURGER}</g>`,
  coop: `<circle cx="13" cy="17" r="6.5" fill="#f3cdb4"/><path d="M2 41a11 11 0 0 1 22 0z" fill="#7a9ad8"/><circle cx="35" cy="17" r="6.5" fill="#e5b08e"/><path d="M24 41a11 11 0 0 1 22 0z" fill="#c46a5a"/><path d="M24 6v10M19 11h10" fill="none" stroke="#e8b04a" stroke-width="3.5"/>`,
  blaster: `<path d="M4 15h30l4 3h6v7h-6l-3 2H17l-2 14H6l3-16H4z" fill="#e0832a"/><rect x="10" y="12" width="10" height="4" rx="1.5" fill="#3a3a48"/><path d="M20 26l2 5h5" fill="none" stroke-width="2.4"/><path d="M8 19h24" fill="none" stroke="#fff8" stroke-width="2"/>`,
  bomb: `<circle cx="22" cy="28" r="15" fill="#2a2a38"/><rect x="18" y="10" width="9" height="6" rx="1.5" fill="#5a5a6a" transform="rotate(20 22 13)"/><path d="M26 11q4-6 10-4" fill="none" stroke-width="2.4"/><path d="M38 3l1.5 3.5 3.5 1.5-3.5 1.5L38 13l-1.5-3.5L33 8l3.5-1.5z" fill="#e8b04a" stroke-width="1.6"/><path d="M14 22a9 9 0 0 1 6-5" fill="none" stroke="#fff8" stroke-width="2.6"/>`,
  robot: `<path d="M24 4v6" fill="none"/><circle cx="24" cy="4" r="2.5" fill="#d8464a"/><rect x="9" y="10" width="30" height="24" rx="6" fill="#b8c2d6"/><rect x="14" y="16" width="20" height="10" rx="4" fill="#22358a"/><circle cx="19.5" cy="21" r="2.2" fill="#7dc0e8" stroke="none"/><circle cx="28.5" cy="21" r="2.2" fill="#7dc0e8" stroke="none"/><path d="M17 30h14" fill="none" stroke-width="2"/><rect x="14" y="34" width="20" height="9" rx="3" fill="#8a93b0"/>`,
  heart: `<path d="${HEART}" fill="#d8464a"/><path d="M11 15a5 5 0 0 1 6-4" fill="none" stroke="#fff" stroke-width="2.6"/>`,
  house: `<path d="M5 22L24 6l19 16" fill="#c8563a"/><path d="M9 20v22h30V20L24 8z" fill="#fff3d6"/><path d="M5 22L24 6l19 16" fill="none"/><rect x="20" y="29" width="8" height="13" fill="#6b3a22"/><rect x="12" y="25" width="6" height="6" fill="#7dc0e8" stroke-width="1.8"/><rect x="31" y="25" width="6" height="6" fill="#7dc0e8" stroke-width="1.8"/>`,
  candle: `<path d="M24 2c6 6 7 10 7 13a7 7 0 0 1-14 0c0-3 1-7 7-13z" fill="#e8b04a"/><path d="M24 9c3 4 3 5 3 6a3 3 0 0 1-6 0c0-1 0-2 3-6z" fill="#fff3d6" stroke="none"/><rect x="16" y="22" width="16" height="18" rx="3" fill="#fff3d6"/><path d="M20 22v6" fill="none" stroke="#e8dcc0" stroke-width="3"/><path d="M8 43h32" fill="none" stroke-width="4"/>`,
  bed: `<path d="M4 12v32M44 26v18" fill="none" stroke-width="3.5"/><rect x="4" y="26" width="40" height="11" rx="2" fill="#5a7ad8"/><rect x="7" y="19" width="12" height="7" rx="3" fill="#fff3d6"/><path d="M19 26c2-4 18-4 25 0" fill="#7a9ad8"/>`,
  vs: `<circle cx="24" cy="24" r="19" fill="#e39a35"/><path d="M10 17l5 15 5-15" fill="none" stroke="#fff3d6" stroke-width="4"/><path d="M36 18c-2-2-8-2-9 1-1 5 10 3 9 9-1 4-8 4-10 1" fill="none" stroke="#fff3d6" stroke-width="4"/>`,
  star: `<path d="${STAR}" fill="#e8b04a"/>`,
  starOff: `<path d="${STAR}" fill="#ffffff18" stroke="#fff3d655"/>`,
  headset: `<path d="M5 18c0-4 3-6 7-6h24c4 0 7 2 7 6v12c0 4-3 6-7 6h-7l-3-4h-4l-3 4h-7c-4 0-7-2-7-6z" fill="#3a3f58"/><rect x="9" y="17" width="12" height="10" rx="4" fill="#7dc0e8"/><rect x="27" y="17" width="12" height="10" rx="4" fill="#7dc0e8"/><path d="M11 19h4" fill="none" stroke="#fff" stroke-width="2"/>`,
  screen: `<rect x="4" y="7" width="40" height="27" rx="3" fill="#3a3f58"/><rect x="8" y="11" width="32" height="19" rx="1.5" fill="#7dc0e8" stroke-width="1.8"/><path d="M24 34v7M15 42h18" fill="none" stroke-width="3.5"/><path d="M12 15h6" fill="none" stroke="#fff" stroke-width="2"/>`,
  grid: `<rect x="5" y="5" width="38" height="38" rx="3" fill="#e9ebee"/><path d="M5 17.7h38M5 30.3h38M17.7 5v38M30.3 5v38" fill="none" stroke-width="1.8"/>`,
  term: `<rect x="3" y="7" width="42" height="34" rx="4" fill="#0b1a0e"/><path d="M10 18l7 6-7 6M21 31h12" fill="none" stroke="#7fc08a" stroke-width="3.5"/>`,
  // ---- food and drink
  pizza: `<path d="M6 10q18-8 36 0L24 44z" fill="#e8b04a"/><path d="M6 10q18-8 36 0l-2.5 5q-15.5-6-31 0z" fill="#c98a28"/><circle cx="19" cy="21" r="3" fill="#c43a3a"/><circle cx="29" cy="22" r="3" fill="#c43a3a"/><circle cx="24" cy="31" r="2.6" fill="#c43a3a"/>`,
  hotdog: `<path d="M5 26c0-6 4-9 9-9h20c5 0 9 3 9 9s-4 10-9 10H14c-5 0-9-4-9-10z" fill="#e8a64a"/><rect x="2" y="20" width="44" height="9" rx="4.5" fill="#b8462a"/><path d="M9 24.5q3-3 6 0t6 0 6 0 6 0 6 0" fill="none" stroke="#e8b04a" stroke-width="2.4"/>`,
  chicken: `<path d="M27 5c9-1 16 6 15 14s-9 12-16 10L19 36z" fill="#c8783a"/><path d="M20 35l-6 6" fill="none" stroke-width="8"/><path d="M20 35l-6 6" fill="none" stroke="#fff3d6" stroke-width="4"/><circle cx="10" cy="41" r="3.4" fill="#fff3d6"/><circle cx="14" cy="45" r="3.4" fill="#fff3d6"/><path d="M30 11q6 0 8 5" fill="none" stroke="#fff8" stroke-width="2"/>`,
  doughnut: `<path fill-rule="evenodd" d="M6 25a18 18 0 1 0 36 0a18 18 0 1 0-36 0zM18.5 25a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0z" fill="#e8a64a"/><path fill-rule="evenodd" d="M9 23a15 14 0 1 0 30 0a15 14 0 1 0-30 0zM18 24.5a6 5.5 0 1 0 12 0a6 5.5 0 1 0-12 0z" fill="#d86a9a"/><path d="M14 18l2-2M30 14l2 1M33 26l2 2M15 30l1 2M24 13l1-2" fill="none" stroke="#fff3d6" stroke-width="2"/>`,
  cake: `<path d="M12 26h24l-4 17H16z" fill="#c8783a"/><path d="M17 27l2 15M24 27v15M31 27l-2 15" fill="none" stroke-width="1.8"/><path d="M10 26c-2-7 4-11 8-10 1-6 11-8 13-2 6-1 10 5 7 12z" fill="#f3b6c8"/><circle cx="24" cy="8" r="3.5" fill="#c43a3a"/>`,
  cookie: `<circle cx="24" cy="24" r="18" fill="#d9a05a"/><g stroke="none" fill="#5a3218"><circle cx="17" cy="18" r="2.6"/><circle cx="29" cy="15" r="2.2"/><circle cx="31" cy="28" r="2.8"/><circle cx="19" cy="31" r="2.4"/><circle cx="25" cy="23" r="1.8"/></g>`,
  icecream: `<path d="M15 22l9 23 9-23z" fill="#d9a05a"/><path d="M18 27l12 6M20 34l8-6" fill="none" stroke-width="1.6"/><circle cx="24" cy="15" r="10" fill="#f3e4c8"/><circle cx="16" cy="21" r="5" fill="#f3b6c8"/><circle cx="32" cy="21" r="5" fill="#f3b6c8"/>`,
  pastry: `<path d="M5 31c2-10 10-17 19-17s17 7 19 17c-4 3-8 1-10-1-3 3-15 3-18 0-2 2-6 4-10 1z" fill="#e0a052"/><path d="M17 16l3 13M24 14v15M31 16l-3 13" fill="none" stroke-width="2"/>`,
  bread: `<path d="M6 38L34 8c3-3 8-2 9 1s0 6-3 9L12 44c-3 2-6 1-7-1s-1-3 1-5z" fill="#d9a05a"/><path d="M14 33l6-2M21 26l6-2M28 19l6-2" fill="none" stroke-width="2.2"/>`,
  veg: `<path d="M20 28l-3 15h14l-3-15z" fill="#a8cc7a"/><circle cx="15" cy="20" r="8" fill="#4f8a3a"/><circle cx="33" cy="20" r="8" fill="#4f8a3a"/><circle cx="24" cy="13" r="9" fill="#5f9a46"/><circle cx="24" cy="25" r="6" fill="#4f8a3a"/>`,
  chilli: `<path d="M34 10c-6 2-6 8-9 15-3 8-9 14-19 16 12 4 24-2 29-12 3-6 3-13-1-19z" fill="#c43a3a"/><path d="M34 10c1-3 4-5 7-5" fill="none" stroke="#4f8a3a" stroke-width="3.5"/><path d="M30 18q-2 8-8 14" fill="none" stroke="#fff8" stroke-width="2"/>`,
  wrap: `<path d="M9 33c0-10 6-17 15-17s15 7 15 17" fill="#7fae52"/><circle cx="17" cy="22" r="3" fill="#c43a3a"/><circle cx="30" cy="21" r="3" fill="#c43a3a"/><path d="M3 38a21 21 0 0 1 42 0z" fill="#e8b04a"/><path d="M10 34q14-10 28 0" fill="none" stroke="#c98a28" stroke-width="2"/>`,
  can: `<path d="M30 3l-4 11" fill="none" stroke-width="3"/><path d="M12 14h24l-3 30H15z" fill="#c43a3a"/><rect x="10" y="10" width="28" height="5" rx="2" fill="#fff3d6"/><path d="M14.5 25h19" fill="none" stroke="#fff3d6" stroke-width="3"/>`,
  coffee: `<path d="M9 16h26v14a10 10 0 0 1-10 10h-6A10 10 0 0 1 9 30z" fill="#fff3d6"/><path d="M35 20h3a5 5 0 0 1 0 10h-4" fill="none" stroke-width="3"/><path d="M6 44h32" fill="none" stroke-width="3"/><path d="M17 4q-2 4 0 7M25 4q-2 4 0 7" fill="none" stroke="#fff3d6aa" stroke-width="2"/>`,
  cheese: `<path d="M4 30L32 12l12 8v16H4z" fill="#e8c04a"/><path d="M4 30h40" fill="none"/><g stroke="none" fill="#c99a28"><circle cx="14" cy="36" r="2.5"/><circle cx="30" cy="34" r="3"/><circle cx="36" cy="25" r="2"/></g>`,
  egg: `<path d="M31 31l13 12" fill="none" stroke="#3a3a48" stroke-width="5"/><circle cx="20" cy="22" r="16" fill="#3a3a48"/><path d="M11 22c0-6 4-9 9-9s10 3 9 9-5 9-9 9-9-3-9-9z" fill="#fff"/><circle cx="21" cy="22" r="4" fill="#e8b04a"/>`,
  fruit: `<path d="M24 14c-4-3-14-3-16 7-2 9 4 21 10 21 3 0 4-1 6-1s3 1 6 1c6 0 12-12 10-21-2-10-12-10-16-7z" fill="#c43a3a"/><path d="M24 14q0-6 4-9" fill="none"/><path d="M26 9q6-5 11-1-5 5-11 1z" fill="#7fae52"/><path d="M13 22q0-4 3-6" fill="none" stroke="#fff8" stroke-width="2"/>`,
  choc: `<rect x="10" y="5" width="28" height="38" rx="2" fill="#6b3a22"/><path d="M10 17h28M24 5v12" fill="none" stroke="#4a2410" stroke-width="2"/><path d="M10 25l28-8v26H10z" fill="#c43a3a"/><path d="M15 34h18" fill="none" stroke="#fff3d6" stroke-width="2.4"/>`,
  crisps: `<path d="M11 6h26l-2 6 3 24-3 6H13l-3-6 3-24z" fill="#d8464a"/><path d="M11 6l2 6h22l2-6M13 36h22" fill="none" stroke-width="1.8"/><circle cx="24" cy="24" r="7" fill="#e8b04a"/>`,
  milk: `<path d="M13 8h22l-3 34H16z" fill="#fff"/><path d="M14 18h20" fill="none" stroke-width="2"/><path d="M18 22l1 16" fill="none" stroke="#dfe4ee" stroke-width="2.4"/>`,
  noodles: `<path d="M30 3L20 22M39 5L26 22" fill="none" stroke="#c98a28" stroke-width="3"/><path d="M5 22h38a19 17 0 0 1-38 0z" fill="#fff3d6"/><path d="M11 22q3-5 6 0t6 0 6 0 6 0" fill="none" stroke="#e8b04a" stroke-width="2.4"/><path d="M5 22h38" fill="none"/><path d="M14 30h20" fill="none" stroke="#c43a3a" stroke-width="2.4"/>`,
  bottle: `<rect x="19" y="3" width="10" height="7" rx="2" fill="#c43a3a"/><path d="M19 10h10v4c4 2 6 5 6 9v17a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V23c0-4 2-7 6-9z" fill="#d8464a"/><rect x="17" y="25" width="14" height="10" rx="2" fill="#fff3d6"/>`,
  barrel: `<path d="M12 6h24c3 6 3 30 0 36H12c-3-6-3-30 0-36z" fill="#9a5a32"/><path d="M9.5 14h29M9 34h30" fill="none" stroke="#3a3a48" stroke-width="3"/><path d="M18 8c-2 8-2 25 0 32" fill="none" stroke="#fff6" stroke-width="2"/>`,
  // ---- signs and controls
  tick: L('M8 25l10 10L40 12', '#8fc46a', 5.5),
  cross: L('M12 12l24 24M36 12L12 36', '#d8464a', 5.5),
  close: L('M13 13l22 22M35 13L13 35', 'currentColor', 5),
  plus: L('M24 9v30M9 24h30', 'currentColor', 5),
  pause: `<rect x="11" y="9" width="9" height="30" rx="2" fill="currentColor"/><rect x="28" y="9" width="9" height="30" rx="2" fill="currentColor"/>`,
  stop: `<rect x="11" y="11" width="26" height="26" rx="3" fill="currentColor"/>`,
  left: `<path d="M33 9L8 24l25 15z" fill="currentColor" stroke="currentColor"/>`,
  arrow: `<path d="M26 11l13 13-13 13M38 24H9" fill="none" stroke="currentColor" stroke-width="5"/>`,
  up: `<path d="M24 11l17 24H7z" fill="currentColor"/>`,
  down: `<path d="M24 37L7 13h34z" fill="currentColor"/>`,
  right: `<path d="M37 24L13 41V7z" fill="currentColor"/>`,
  dot: `<circle cx="24" cy="24" r="12" fill="currentColor"/>`,
  dotRed: `<circle cx="24" cy="24" r="14" fill="#d8464a"/><path d="M17 19a8 8 0 0 1 5-5" fill="none" stroke="#fff8" stroke-width="2.4"/>`,
  dotGreen: `<circle cx="24" cy="24" r="14" fill="#7fae52"/><path d="M17 19a8 8 0 0 1 5-5" fill="none" stroke="#fff8" stroke-width="2.4"/>`,
  dotBlue: `<circle cx="24" cy="24" r="14" fill="#5a7ad8"/><path d="M17 19a8 8 0 0 1 5-5" fill="none" stroke="#fff8" stroke-width="2.4"/>`,
  dotBrown: `<circle cx="24" cy="24" r="14" fill="#9a5a32"/><path d="M17 19a8 8 0 0 1 5-5" fill="none" stroke="#fff8" stroke-width="2.4"/>`,
  warning: `<path d="M24 5l21 37H3z" fill="#e8b04a"/><path d="M24 18v11" fill="none" stroke-width="4.5"/><circle cx="24" cy="35.5" r="2.6" fill="${INK}"/>`,
  no: `<circle cx="24" cy="24" r="18" fill="#fff3d6"/><circle cx="24" cy="24" r="16" fill="none" stroke="#d8464a" stroke-width="5"/><path d="M13 13l22 22" fill="none" stroke="#d8464a" stroke-width="5"/>`,
  gear: `<path fill-rule="evenodd" d="${gear()}M18 24a6 6 0 1 0 12 0a6 6 0 1 0-12 0z" fill="#b8c2d6"/>`,
  lock: `<path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke-width="4.5"/><rect x="9" y="21" width="30" height="22" rx="4" fill="#e8b04a"/><circle cx="24" cy="30" r="3" fill="${INK}"/><path d="M24 32v5" fill="none" stroke-width="3"/>`,
  unlock: `<path d="M15 22v-6a9 9 0 0 1 17-4" fill="none" stroke-width="4.5"/><rect x="9" y="21" width="30" height="22" rx="4" fill="#e8b04a"/><circle cx="24" cy="30" r="3" fill="${INK}"/><path d="M24 32v5" fill="none" stroke-width="3"/>`,
  key: `<circle cx="14" cy="24" r="9" fill="#e8b04a"/><circle cx="12" cy="24" r="3" fill="#22358a"/><path d="M22 21h22v6h-4v5h-5v-5H22z" fill="#e8b04a"/>`,
  signal: `<rect x="5" y="32" width="7" height="11" rx="1.5" fill="#e8b04a"/><rect x="15.5" y="24" width="7" height="19" rx="1.5" fill="#e8b04a"/><rect x="26" y="15" width="7" height="28" rx="1.5" fill="#e8b04a"/><rect x="36.5" y="6" width="7" height="37" rx="1.5" fill="#e8b04a"/>`,
  sparkle: `<path d="M20 4l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#e8b04a"/><path d="M37 28l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff3d6"/>`,
  fire: `<path d="M24 45c-10 0-16-7-15-16 1-7 6-10 7-17 5 3 7 8 7 12 2-3 3-7 2-12 8 5 14 13 14 21 0 7-6 12-15 12z" fill="#e0832a"/><path d="M24 45c-5 0-8-3-8-8 0-4 4-7 5-11 4 3 5 6 5 8 1-2 2-3 2-5 3 3 4 6 4 9 0 4-3 7-8 7z" fill="#f5c242"/>`,
  bolt: `<path d="M28 3L9 27h13l-4 18 21-26H26z" fill="#e8b04a"/>`,
  boom: `<path d="M24 3l5 11 11-5-4 11 10 4-10 5 6 11-12-4-2 12-6-10-9 7 1-12-11-2 9-8-6-10 12 3z" fill="#e0832a"/><path d="M24 15l3 6 6-1-3 6 5 3-6 2 1 6-6-3-3 5-2-6-6 1 4-5-5-4 6-1-1-6 5 3z" fill="#f5c242" stroke="none"/>`,
  skull: `<path d="M24 5C14 5 8 12 8 21c0 6 3 9 6 11v6h20v-6c3-2 6-5 6-11 0-9-6-16-16-16z" fill="#fff3d6"/><circle cx="17.5" cy="22" r="4.5" fill="${INK}"/><circle cx="30.5" cy="22" r="4.5" fill="${INK}"/><path d="M24 27l-2 5h4z" fill="${INK}"/><path d="M19 38v5M24 38v5M29 38v5" fill="none" stroke-width="2"/>`,
  crown: `<path d="M5 15l9 9 10-15 10 15 9-9-4 24H9z" fill="#e8b04a"/><rect x="9" y="36" width="30" height="6" rx="1.5" fill="#c98a28"/><circle cx="24" cy="29" r="3" fill="#c43a3a"/>`,
  heartBroken: `<path d="${HEART}" fill="#d8464a"/><path d="M24 13l-4 9 6 5-4 8 2 7" fill="none" stroke-width="3"/>`,
  heartEmpty: `<path d="${HEART}" fill="#ffffff22" stroke="#fff3d6"/>`,
  heartPurple: `<path d="${HEART}" fill="#b65ac8"/><path d="M11 15a5 5 0 0 1 6-4" fill="none" stroke="#fff" stroke-width="2.6"/>`,
  target: `<circle cx="24" cy="24" r="19" fill="#fff3d6"/><circle cx="24" cy="24" r="13" fill="#d8464a"/><circle cx="24" cy="24" r="7" fill="#fff3d6"/><circle cx="24" cy="24" r="2.5" fill="#d8464a"/>`,
  gun: `<path d="M4 13h35v9H23l-2 4h-4l-3 15H5l4-18H4z" fill="#3a3f58"/><rect x="39" y="14" width="5" height="4" fill="#3a3f58"/><path d="M8 17h28" fill="none" stroke="#8a93b0" stroke-width="2"/><path d="M17 26q1 5 6 4" fill="none" stroke-width="2.4"/>`,
  mic: `<rect x="17" y="4" width="14" height="22" rx="7" fill="#b8c2d6"/><path d="M11 20a13 13 0 0 0 26 0" fill="none" stroke-width="3"/><path d="M24 33v8M16 43h16" fill="none" stroke-width="3.5"/><path d="M21 10v9" fill="none" stroke="#fff" stroke-width="2"/>`,
  mute: `<path d="M5 18h8l11-9v30l-11-9H5z" fill="#fff3d6"/>${L('M31 18l11 12M42 18L31 30', '#d8464a', 4)}`,
  note: `<path d="M18 36V11l20-5v25" fill="none" stroke-width="3.5"/><path d="M18 15l20-5" fill="none" stroke-width="5"/><ellipse cx="13" cy="37" rx="6" ry="5" fill="#e8b04a"/><ellipse cx="33" cy="32" rx="6" ry="5" fill="#e8b04a"/>`,
  camera: `<path d="M16 13l3-6h10l3 6" fill="#3a3f58"/><rect x="4" y="13" width="40" height="27" rx="4" fill="#3a3f58"/><circle cx="24" cy="26" r="9" fill="#7dc0e8"/><circle cx="24" cy="26" r="4" fill="#22358a"/><rect x="35" y="17" width="5" height="3" rx="1" fill="#e8b04a" stroke="none"/>`,
  video: `<circle cx="12" cy="10" r="5" fill="#b8c2d6"/><circle cx="24" cy="10" r="5" fill="#b8c2d6"/><rect x="4" y="16" width="28" height="22" rx="4" fill="#3a3f58"/><path d="M32 23l12-7v22l-12-7z" fill="#3a3f58"/><circle cx="12" cy="27" r="3" fill="#d8464a" stroke="none"/>`,
  clapper: `<rect x="5" y="18" width="38" height="24" rx="2" fill="#3a3f58"/><path d="M5 18l2-10h36l-2 10z" fill="#fff3d6"/><path d="M14 8l-4 10M24 8l-4 10M34 8l-4 10" fill="none" stroke-width="3"/>`,
  phone: `<rect x="13" y="3" width="22" height="42" rx="4" fill="#3a3f58"/><rect x="16" y="8" width="16" height="29" rx="1.5" fill="#7dc0e8" stroke-width="1.6"/><circle cx="24" cy="41" r="1.6" fill="#fff3d6" stroke="none"/>`,
  tv: `<path d="M17 12L11 4M31 12l6-8" fill="none" stroke-width="2.4"/><rect x="4" y="12" width="40" height="28" rx="4" fill="#6b3a22"/><rect x="8" y="16" width="26" height="20" rx="3" fill="#7dc0e8"/><circle cx="39" cy="21" r="2" fill="#e8b04a"/><circle cx="39" cy="29" r="2" fill="#e8b04a"/>`,
  gamepad: `<path d="M14 13h20c6 0 10 5 11 13 1 9-2 13-6 13-3 0-5-3-8-6h-6c-3 3-5 6-8 6-4 0-7-4-6-13 1-8 5-13 11-13z" fill="#3a3f58"/><path d="M15 19v10M10 24h10" fill="none" stroke="#fff3d6" stroke-width="3"/><circle cx="32" cy="21" r="2.4" fill="#d8464a"/><circle cx="37" cy="27" r="2.4" fill="#7fae52"/>`,
  keyboard: `<rect x="3" y="13" width="42" height="24" rx="3" fill="#3a3f58"/><g stroke="none" fill="#fff3d6"><rect x="7" y="17" width="5" height="4" rx="1"/><rect x="14" y="17" width="5" height="4" rx="1"/><rect x="21" y="17" width="5" height="4" rx="1"/><rect x="28" y="17" width="5" height="4" rx="1"/><rect x="35" y="17" width="5" height="4" rx="1"/><rect x="7" y="24" width="5" height="4" rx="1"/><rect x="36" y="24" width="5" height="4" rx="1"/><rect x="13" y="31" width="22" height="3" rx="1"/></g>`,
  box: `<path d="M5 15l19-9 19 9v20l-19 9-19-9z" fill="#c8945a"/><path d="M5 15l19 9 19-9M24 24v20" fill="none"/><path d="M14 10.5l19 9v7" fill="none" stroke="#fff3d6" stroke-width="3"/>`,
  receipt: `<path d="M10 4h28v40l-4-3-4 3-4-3-4 3-4-3-4 3-4-3z" fill="#fff3d6"/><path d="M16 13h16M16 20h16M16 27h10" fill="none" stroke-width="2.4"/>`,
  chat: `<path d="M6 9h36a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H20l-9 8v-8H6a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z" fill="#fff3d6"/><path d="M12 18h24M12 25h16" fill="none" stroke-width="2.4"/>`,
  person: `<circle cx="24" cy="13" r="8" fill="#f3cdb4"/><path d="M9 44a15 17 0 0 1 30 0z" fill="#5a7ad8"/>`,
  runner: `<circle cx="29" cy="8" r="5" fill="#f3cdb4"/>${L('M24 16l-6 11 8 5-3 12M24 16l7 8 8-2M22 19l-10 3M18 27l-8 9', '#5a7ad8', 4.5)}`,
  hand: `<path d="M14 27V13a3 3 0 0 1 6 0v9V8a3 3 0 0 1 6 0v14V10a3 3 0 0 1 6 0v14-7a3 3 0 0 1 6 0v14c0 9-6 15-14 15-6 0-10-3-13-8l-6-9a3 3 0 0 1 5-4z" fill="#f3cdb4"/>`,
  point: `<path d="M20 27V7a3.5 3.5 0 0 1 7 0v15l9 2c4 1 5 4 4 8l-2 8c-1 3-3 4-6 4H23c-3 0-5-2-7-4l-6-8a3 3 0 0 1 5-4z" fill="#f3cdb4"/>`,
  fist: `<path d="M16 36v8h16v-8" fill="#5a7ad8"/><rect x="10" y="12" width="28" height="24" rx="7" fill="#f3cdb4"/><path d="M17 12v9M24 12v9M31 12v9" fill="none" stroke-width="2"/><path d="M10 25q5-3 10 1" fill="none" stroke-width="2"/>`,
  eyes: `<ellipse cx="15" cy="24" rx="9" ry="12" fill="#fff"/><ellipse cx="33" cy="24" rx="9" ry="12" fill="#fff"/><circle cx="18" cy="26" r="4.5" fill="${INK}"/><circle cx="36" cy="26" r="4.5" fill="${INK}"/>`,
  ghost: `<path d="M10 43V20a14 14 0 0 1 28 0v23l-5-4-4 4-5-4-5 4-4-4z" fill="#fff"/><ellipse cx="19" cy="20" rx="2.5" ry="3.5" fill="${INK}"/><ellipse cx="29" cy="20" rx="2.5" ry="3.5" fill="${INK}"/><ellipse cx="24" cy="29" rx="3" ry="4" fill="${INK}"/>`,
  dice: `<rect x="7" y="7" width="34" height="34" rx="7" fill="#fff3d6"/><g stroke="none" fill="#d8464a"><circle cx="16" cy="16" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="32" cy="32" r="3"/></g>`,
  door: `<rect x="11" y="4" width="26" height="40" rx="2" fill="#8a4a28"/><rect x="15" y="8" width="18" height="14" rx="1" fill="none" stroke-width="2"/><rect x="15" y="26" width="18" height="14" rx="1" fill="none" stroke-width="2"/><circle cx="31" cy="24" r="2" fill="#e8b04a"/>`,
  chair: `<path d="M13 4h22v19H13z" fill="#9a5a32"/><path d="M13 29v15M35 29v15" fill="none" stroke-width="3.5"/><rect x="9" y="22" width="30" height="7" rx="2" fill="#c8783a"/>`,
  loo: `<path d="M17 4h20c5 0 8 6 8 12s-3 12-8 12H17" fill="#fff"/><ellipse cx="17" cy="16" rx="8" ry="12" fill="#fff"/><ellipse cx="17" cy="16" rx="3" ry="4.5" fill="#b8c2d6"/><path d="M26 28v14h14V28" fill="#fff"/>`,
  moon: `<path d="M30 5a19 19 0 1 0 13 30A16 16 0 0 1 30 5z" fill="#f5d27a"/>`,
  sun: `<path d="${rays(24, 24, 14, 21, 8)}" fill="none" stroke="#e8b04a" stroke-width="4"/><circle cx="24" cy="24" r="10" fill="#f5c242"/>`,
  cloud: `<path d="M12 36a8 8 0 0 1 0-16 11 11 0 0 1 21-3 9 9 0 0 1 3 19z" fill="#e9ebee"/>`,
  rain: `<path d="M12 29a8 8 0 0 1 0-16 11 11 0 0 1 21-3 9 9 0 0 1 3 19z" fill="#cfd5de"/><path d="M15 35l-2 6M24 35l-2 6M33 35l-2 6" fill="none" stroke="#7dc0e8" stroke-width="3"/>`,
  wind: `${L('M5 17h22a5 5 0 1 0-5-5M5 25h30a5 5 0 1 1-5 5M5 33h14', '#e9ebee', 4)}`,
  leaf: `<path d="M8 40C8 20 20 8 42 6c-2 22-14 34-34 34z" fill="#7fae52"/><path d="M8 40L30 18" fill="none" stroke-width="2.4"/>`,
  tree: `<rect x="21" y="30" width="6" height="14" fill="#8a4a28"/><circle cx="15" cy="24" r="8" fill="#5f9a46"/><circle cx="33" cy="24" r="8" fill="#5f9a46"/><circle cx="24" cy="17" r="12" fill="#5f9a46"/>`,
  flower: `<path d="M24 30v15" fill="none" stroke="#4f8a3a" stroke-width="3"/><g fill="#d86a9a"><circle cx="24" cy="10" r="6"/><circle cx="33" cy="17" r="6"/><circle cx="30" cy="27" r="6"/><circle cx="18" cy="27" r="6"/><circle cx="15" cy="17" r="6"/></g><circle cx="24" cy="19" r="5" fill="#e8b04a"/>`,
  plane: `<path d="M44 5c-2-2-6-1-9 2l-8 8-18-5-4 4 15 8-8 9-6-1-3 3 8 4 4 8 3-3-1-6 9-8 8 15 4-4-5-18 8-8c3-3 4-7 2-9z" fill="#e9ebee"/>`,
  car: `<path d="M4 33v-6l5-9c1-2 3-3 5-3h18c2 0 4 1 5 3l5 9h2v6z" fill="#c43a3a"/><path d="M11 25l4-7h17l4 7z" fill="#7dc0e8"/><circle cx="13" cy="35" r="5" fill="#3a3a48"/><circle cx="35" cy="35" r="5" fill="#3a3a48"/>`,
  ball: `<circle cx="24" cy="24" r="19" fill="#fff"/><path d="M24 16l7 5-3 8h-8l-3-8z" fill="${INK}"/><path d="M24 16V6M31 21l9-3M28 29l5 8M20 29l-5 8M17 21l-9-3" fill="none" stroke-width="2"/>`,
  rugby: `<ellipse cx="24" cy="24" rx="20" ry="12" transform="rotate(-35 24 24)" fill="#a0602a"/><path d="M17 31l14-14M21 23l4 4M25 19l4 4M17 27l4 4" fill="none" stroke="#fff3d6" stroke-width="2"/>`,
  dog: `<path d="M10 9c-5 2-6 12-3 17l6-3z" fill="#8a4a28"/><path d="M38 9c5 2 6 12 3 17l-6-3z" fill="#8a4a28"/><path d="M12 22c0-9 5-14 12-14s12 5 12 14-5 18-12 18-12-9-12-18z" fill="#d9a05a"/><circle cx="19" cy="22" r="2.2" fill="${INK}"/><circle cx="29" cy="22" r="2.2" fill="${INK}"/><ellipse cx="24" cy="31" rx="4" ry="3" fill="${INK}"/>`,
  paw: `<ellipse cx="24" cy="32" rx="10" ry="9" fill="#8a4a28"/><g fill="#8a4a28"><ellipse cx="10" cy="20" rx="4.5" ry="5.5"/><ellipse cx="19" cy="11" rx="4.5" ry="5.5"/><ellipse cx="29" cy="11" rx="4.5" ry="5.5"/><ellipse cx="38" cy="20" rx="4.5" ry="5.5"/></g>`,
  map: `<path d="M4 10l12-4 16 5 12-4v31l-12 4-16-5-12 4z" fill="#efd9a8"/><path d="M16 6v31M32 11v31" fill="none" stroke-width="2"/><path d="M8 27q6-6 10 0t12-2 8-6" fill="none" stroke="#c43a3a" stroke-width="2.4" stroke-dasharray="3 3"/>`,
  compass: `<circle cx="24" cy="24" r="19" fill="#fff3d6"/><path d="M24 9l5 15h-10z" fill="#d8464a"/><path d="M24 39l-5-15h10z" fill="#b8c2d6"/><circle cx="24" cy="24" r="2" fill="${INK}"/>`,
  card: `<rect x="10" y="5" width="28" height="38" rx="4" fill="#fff"/><path d="M24 16c-3-5-10-2-8 4 1 3 8 9 8 9s7-6 8-9c2-6-5-9-8-4z" fill="#d8464a"/>`,
  slot: `<rect x="6" y="6" width="30" height="38" rx="4" fill="#c43a3a"/><rect x="10" y="14" width="22" height="12" rx="2" fill="#fff3d6"/><path d="M17 14v12M25 14v12" fill="none" stroke-width="1.8"/><path d="M36 22h5V10" fill="none" stroke-width="3"/><circle cx="41" cy="9" r="3" fill="#e8b04a"/><rect x="12" y="32" width="18" height="6" rx="2" fill="#6b3a22"/>`,
  medkit: `<path d="M18 12V8h12v4" fill="none" stroke-width="3"/><rect x="5" y="12" width="38" height="28" rx="4" fill="#fff3d6"/><path d="M24 19v14M17 26h14" fill="none" stroke="#d8464a" stroke-width="5"/>`,
  shield: `<path d="M24 4l17 6v12c0 11-7 18-17 22C14 40 7 33 7 22V10z" fill="#5a7ad8"/><path d="M24 9l12 4v9c0 8-5 13-12 16z" fill="#7a9ad8" stroke="none"/>`,
  bag: `<path d="M16 15v-4a8 8 0 0 1 16 0v4" fill="none" stroke-width="3"/><rect x="9" y="15" width="30" height="28" rx="6" fill="#7a5ac8"/><rect x="15" y="27" width="18" height="10" rx="2" fill="#5a3ab0"/>`,
  bricks: `<rect x="4" y="9" width="40" height="30" rx="2" fill="#b8562a"/><path d="M4 19h40M4 29h40M16 9v10M32 9v10M10 19v10M24 19v10M38 19v10M18 29v10M32 29v10" fill="none" stroke="#fff3d6aa" stroke-width="2"/>`,
  siren: `<path d="M12 36V24a12 12 0 0 1 24 0v12z" fill="#d8464a"/><rect x="7" y="36" width="34" height="7" rx="2" fill="#3a3f58"/><path d="M24 4v5M8 12l4 3M40 12l-4 3" fill="none" stroke-width="3"/><path d="M18 24a6 6 0 0 1 6-6" fill="none" stroke="#fff8" stroke-width="2.6"/>`,
  bulb: `<path d="M24 4a14 14 0 0 0-8 25c2 2 3 4 3 7h10c0-3 1-5 3-7A14 14 0 0 0 24 4z" fill="#f5d27a"/><rect x="18" y="36" width="12" height="7" rx="2" fill="#b8c2d6"/><path d="M19 15q2-5 7-6" fill="none" stroke="#fff" stroke-width="2.4"/>`,
  ice: `<rect x="9" y="9" width="30" height="30" rx="6" fill="#bfe0f4"/><path d="M15 17q0-3 4-3" fill="none" stroke="#fff" stroke-width="2.6"/>`,
  zzz: `${L('M20 8h12L20 21h12M8 24h10L8 36h10M30 30h10L30 42h10', '#9ec3ea', 3)}`,
  bubbles: `<circle cx="17" cy="28" r="11" fill="#bfe0f455"/><circle cx="33" cy="14" r="7" fill="#bfe0f455"/><circle cx="36" cy="34" r="5" fill="#bfe0f455"/><path d="M11 24a7 7 0 0 1 5-5" fill="none" stroke="#fff" stroke-width="2"/>`,
  drop: `<path d="M24 4c8 12 13 19 13 26a13 13 0 0 1-26 0c0-7 5-14 13-26z" fill="#7dc0e8"/><path d="M17 30a7 7 0 0 0 5 7" fill="none" stroke="#fff" stroke-width="2.4"/>`,
  // ---- faces (the squad's moods)
  faceHappy: face(`<circle cx="17" cy="20" r="2.4" fill="${INK}"/><circle cx="31" cy="20" r="2.4" fill="${INK}"/><path d="M15 29q9 8 18 0" fill="none" stroke-width="3"/>`),
  faceLaugh: face(`<path d="M13 20q4-4 8 0M27 20q4-4 8 0" fill="none" stroke-width="3"/><path d="M13 27h22q-2 12-11 12t-11-12z" fill="#8a2a3a"/><path d="M17 34q7-3 14 0" fill="none" stroke="#e5717f" stroke-width="2.4"/>`),
  faceAngry: face(`<path d="M12 15l9 4M36 15l-9 4" fill="none" stroke-width="3"/><circle cx="17" cy="23" r="2.4" fill="${INK}"/><circle cx="31" cy="23" r="2.4" fill="${INK}"/><path d="M15 35q9-7 18 0" fill="none" stroke-width="3"/>`, '#e5927a'),
  faceShock: face(`<circle cx="17" cy="19" r="4" fill="#fff"/><circle cx="31" cy="19" r="4" fill="#fff"/><circle cx="17" cy="19" r="1.6" fill="${INK}"/><circle cx="31" cy="19" r="1.6" fill="${INK}"/><ellipse cx="24" cy="32" rx="5" ry="6" fill="#8a2a3a"/>`),
  faceCool: face(`<path d="M8 18h32v3c0 4-3 6-7 6s-6-2-7-5h-4c-1 3-3 5-7 5s-7-2-7-6z" fill="${INK}"/><path d="M16 33q8 5 16-1" fill="none" stroke-width="3"/>`),
  faceSad: face(`<circle cx="17" cy="21" r="2.4" fill="${INK}"/><circle cx="31" cy="21" r="2.4" fill="${INK}"/><path d="M16 34q8-6 16 0" fill="none" stroke-width="3"/><path d="M33 25q2 4 0 6-2-2 0-6z" fill="#7dc0e8" stroke-width="1.4"/>`),
  bin: `<rect x="9" y="12" width="30" height="31" rx="3" fill="#4f8a3a"/><rect x="6" y="6" width="36" height="7" rx="2" fill="#3f7030"/><path d="M17 19v18M24 19v18M31 19v18" fill="none" stroke="#2a4a20" stroke-width="2.4"/>`,
  glove: `<path d="M12 22c0-10 6-16 15-16s13 6 13 14v9c0 6-5 10-11 10H20c-5 0-8-3-8-8z" fill="#c43a3a"/><path d="M12 24c-5-1-8 3-7 7s5 5 9 3" fill="#c43a3a"/><rect x="15" y="38" width="20" height="7" rx="2" fill="#fff3d6"/><path d="M19 12q5-3 10-1" fill="none" stroke="#fff8" stroke-width="2.4"/>`,
  swords: `<g transform="rotate(45 24 24)"><rect x="21.5" y="2" width="5" height="30" rx="1" fill="#dfe4ee"/><rect x="15" y="31" width="18" height="4" rx="2" fill="#c98a28"/><rect x="22" y="35" width="4" height="9" rx="1.5" fill="#6b3a22"/></g><g transform="rotate(-45 24 24)"><rect x="21.5" y="2" width="5" height="30" rx="1" fill="#dfe4ee"/><rect x="15" y="31" width="18" height="4" rx="2" fill="#c98a28"/><rect x="22" y="35" width="4" height="9" rx="1.5" fill="#6b3a22"/></g>`,
  basket: `<path d="M14 20l6-12M34 20l-6-12" fill="none" stroke-width="3"/><path d="M4 20h40l-5 22H9z" fill="#d9a05a"/><path d="M15 25v12M24 25v12M33 25v12" fill="none" stroke="#9a5a32" stroke-width="2.4"/>`,
  gem: `<path d="M13 8h22l9 11-20 24L4 19z" fill="#7dc0e8"/><path d="M4 19h40M13 8l5 11 6 24 6-24 5-11M18 19l6-11 6 11" fill="none" stroke-width="1.8"/>`,
  menu: L('M9 13h30M9 24h30M9 35h30', 'currentColor', 4.5),
  hole: `<ellipse cx="24" cy="30" rx="20" ry="10" fill="#3a2a20"/><ellipse cx="24" cy="31" rx="15" ry="6.5" fill="${INK}"/><path d="M16 14l4 8M24 10v10M32 14l-4 8" fill="none" stroke="#e8b04a" stroke-width="3"/>`,
  faceShush: face(`<path d="M13 20q4-3 8 0M27 20q4-3 8 0" fill="none" stroke-width="3"/><ellipse cx="24" cy="32" rx="5" ry="3" fill="#8a2a3a"/><rect x="21" y="22" width="6" height="20" rx="3" fill="#e5b08e"/>`),
  parasol: `<path d="M24 12v32" fill="none" stroke-width="3"/><path d="M4 22a20 16 0 0 1 40 0q-5-4-10 0-5-4-10 0-5-4-10 0-5-4-10 0z" fill="#d8464a"/><path d="M24 6v6M14 8q10-6 20 0" fill="none" stroke-width="2"/>`,
  window: `<rect x="7" y="5" width="34" height="38" rx="2" fill="#7dc0e8"/><path d="M24 5v38M7 24h34" fill="none" stroke-width="3.5"/><path d="M12 10l6 0M12 14l3 0" fill="none" stroke="#fff" stroke-width="2"/>`,
  // the in-game buttons' own (2.31.119): one colour (the button's cream), thick strokes, no ink edge, so they read on navy
  hudMic: `<rect x="17" y="4" width="14" height="23" rx="7" fill="currentColor" stroke="none"/><path d="M10.5 20.5a13.5 13.5 0 0 0 27 0M24 34.5v7.5M15.5 42.5h17" fill="none" stroke="currentColor" stroke-width="4.6"/>`,
  hudMicOff: `<rect x="17" y="4" width="14" height="23" rx="7" fill="currentColor" stroke="none"/><path d="M10.5 20.5a13.5 13.5 0 0 0 27 0M24 34.5v7.5M15.5 42.5h17" fill="none" stroke="currentColor" stroke-width="4.6"/><path d="M7 7l34 34" fill="none" stroke="#060a22" stroke-width="10"/><path d="M7 7l34 34" fill="none" stroke="#ff6b5e" stroke-width="5.5"/>`,
  hudChat: `<path d="M9 8h30a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H23l-10 8v-8H9a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="none" stroke="currentColor" stroke-width="4.4"/><circle cx="15" cy="21" r="3" fill="currentColor" stroke="none"/><circle cx="24" cy="21" r="3" fill="currentColor" stroke="none"/><circle cx="33" cy="21" r="3" fill="currentColor" stroke="none"/>`,
  hudSprint: `<circle cx="31" cy="7.5" r="5" fill="currentColor" stroke="none"/><path d="M28 15l-6 11 8 6-3 12M28 15l7 8 8-2M25 18l-9 3M22 26l-8 10" fill="none" stroke="currentColor" stroke-width="5"/><path d="M2 21h8M4 30h7" fill="none" stroke="currentColor" stroke-width="3.6" opacity=".75"/>`,
  hudEmote: `<circle cx="24" cy="8" r="5.5" fill="currentColor" stroke="none"/><path d="M24 17v13M24 30l-8 13M24 30l8 13M24 21l-10-9M24 21l10-9" fill="none" stroke="currentColor" stroke-width="5"/><path d="M6 25l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2zM42 23l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6z" fill="currentColor" stroke="none"/>`,
  bat: `<path d="M31 5c8 1 13 8 11 16-2 7-8 11-15 11l-4 3-7-7 3-4C18 15 23 5 31 5z" fill="#e23b2e"/><path d="M16 28l7 7-9 8c-3 2-7-2-5-5z" fill="#c08a4e"/><path d="M22 25l6 6" fill="none" stroke="#fff3d6" stroke-width="2.4"/><path d="M31 10c-4 1-7 5-7 9" fill="none" stroke="#ff9a8a" stroke-width="2.4"/>`,
  // a trolley with somebody in it, flag up (TROLLEY RACING)
  trolleyRace: `<path d="M36 21V4" fill="none" stroke-width="2.4"/><path d="M36 4h10v9H36z" fill="#fff3d6"/><path d="M36 4h5v4.5h-5zM41 8.5h5V13h-5z" fill="#0b1238" stroke="none"/><circle cx="22" cy="10" r="6" fill="#e5b08e"/><path d="M13 24q1-8 9-8t9 8z" fill="#d8464a"/><path d="M3 15h7l4 17h24l3-11H11" fill="#9ec3ea"/><path d="M14 26.500h25" fill="none" stroke-width="1.8"/><path d="M14 32l-1 4h25" fill="none"/><circle cx="17" cy="41" r="3.5" fill="#fff3d6"/><circle cx="34" cy="41" r="3.5" fill="#fff3d6"/>`,
};
// The icon characters: U+E000 + the place in this list. APPEND ONLY (saved strings and other people's code use them).
const NAMES = ('burger forks trophy sizes play back swap book speaker people crowd clock trolley guard grill salad flex eye strikes wine fries medal pass pint coin knife spanner bell mask magnifier horn feet dove infinity monster throw coop blaster bomb robot heart house candle bed vs star starOff headset screen grid term '
  + 'pizza hotdog chicken doughnut cake cookie icecream pastry bread veg chilli wrap can coffee cheese egg fruit choc crisps milk noodles bottle barrel '
  + 'tick cross close plus pause stop left arrow up down right dot dotRed dotGreen dotBlue dotBrown warning no gear lock unlock key signal sparkle fire bolt boom skull crown heartBroken heartEmpty heartPurple target gun mic mute note camera video clapper phone tv gamepad keyboard box receipt chat person runner hand point fist eyes ghost dice door chair loo moon sun cloud rain wind leaf tree flower plane car ball rugby dog paw map compass card slot medkit shield bag bricks siren bulb ice zzz bubbles drop '
  + 'faceHappy faceLaugh faceAngry faceShock faceCool faceSad '
  + 'bin glove swords basket gem menu hole faceShush parasol window '
  + 'hudMic hudMicOff hudChat hudSprint hudEmote '
  + 'bat trolleyRace').split(' ');
const CODE = {}, BYCODE = {};
NAMES.forEach((n, i) => { const ch = String.fromCharCode(0xE000 + i); CODE[n] = ch; BYCODE[ch] = n; });
const RE = /[-]/, REG = /[-]/g;
const c = (n) => CODE[n] || '';
const plain = (s) => String(s == null ? '' : s).replace(REG, '').replace(/ {2,}/g, ' ').trim();

// one icon, a whole <svg> (col: the colour of the line icons' currentColor parts)
const svg = (k, col = CREAM, cls = 'rsi-svg') => `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true"><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="#000">${(ICONS[k] || ICONS.star).replace(/currentColor/g, col)}</g></svg>`;

// ---- the canvas variant: each icon parsed once into draw steps (Path2D), drawn straight away (no images to load)
const ops = {};
function parse(k) {
  if (ops[k]) return ops[k];
  const list = [], doc = new DOMParser().parseFromString(svg(k, '#000'), 'image/svg+xml');
  const walk = (el, st, m) => { for (const ch of el.children) {
    const s = { ...st }; for (const a of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'fill-rule']) if (ch.hasAttribute(a)) s[a] = ch.getAttribute(a);
    let mm = m; const tf = ch.getAttribute('transform'); if (tf) { mm = new DOMMatrix(m); for (const [, fn, args] of tf.matchAll(/(\w+)\(([^)]*)\)/g)) { const v = args.split(/[\s,]+/).map(Number);
      if (fn === 'translate') mm.translateSelf(v[0], v[1] || 0); else if (fn === 'scale') mm.scaleSelf(v[0], v[1] == null ? v[0] : v[1]); else if (fn === 'rotate') { mm.translateSelf(v[1] || 0, v[2] || 0); mm.rotateSelf(v[0]); mm.translateSelf(-(v[1] || 0), -(v[2] || 0)); } } }
    const t = ch.tagName, g = (a) => +ch.getAttribute(a) || 0; let p = null;
    if (t === 'g' || t === 'svg') { walk(ch, s, mm); continue; }
    if (t === 'path') p = new Path2D(ch.getAttribute('d'));
    else if (t === 'circle') { p = new Path2D(); p.arc(g('cx'), g('cy'), g('r'), 0, Math.PI * 2); }
    else if (t === 'ellipse') { p = new Path2D(); p.ellipse(g('cx'), g('cy'), g('rx'), g('ry'), 0, 0, Math.PI * 2); }
    else if (t === 'rect') { p = new Path2D(); const x = g('x'), y = g('y'), w = g('width'), h = g('height'), r = Math.min(g('rx'), w / 2, h / 2);
      if (r) { p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); } else p.rect(x, y, w, h); }
    if (p) list.push({ p, s, m: mm });
  } };
  walk(doc.documentElement, {}, new DOMMatrix());
  return (ops[k] = list);
}
// paint icon k with its top-left at (x, y), size px square; col: the line icons' colour (default: the current fillStyle)
function draw(ctx, k, x, y, size, col) {
  if (!ICONS[k]) return; const list = parse(k), s = size / 48;
  const cur = col || (typeof ctx.fillStyle === 'string' ? ctx.fillStyle : CREAM);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'source-over';
  const base = ctx.getTransform();
  for (const { p, s: st, m } of list) {
    ctx.setTransform(base.multiply(m));
    const f = st.fill;      // (svg's default fill, black, is set on the root g)
    if (f && f !== 'none') { ctx.fillStyle = f === 'currentColor' ? cur : f; ctx.fill(p, st['fill-rule'] === 'evenodd' ? 'evenodd' : 'nonzero'); }
    if (st.stroke && st.stroke !== 'none') { ctx.strokeStyle = st.stroke === 'currentColor' ? cur : st.stroke; ctx.lineWidth = +st['stroke-width'] || 1;
      ctx.setLineDash(st['stroke-dasharray'] ? st['stroke-dasharray'].split(/[\s,]+/).map(Number) : []); ctx.stroke(p); }
  }
  ctx.restore();
}

// ---- words with icons on a canvas: fillText / strokeText / measureText learn the icon characters
const C2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, OC2 = window.OffscreenCanvasRenderingContext2D && OffscreenCanvasRenderingContext2D.prototype;
const ADV = 1.18;      // (an icon's width, in ems)
const pxOf = (ctx) => { const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font); return m ? +m[1] : 10; };
const runs = (s) => { const out = []; let cur = ''; for (const ch of s) { if (RE.test(ch)) { if (cur) out.push(cur); cur = ''; out.push({ k: BYCODE[ch] }); } else cur += ch; } if (cur) out.push(cur); return out; };
function patch(P) {
  if (!P || P.__rsIcons) return; P.__rsIcons = true;
  const fT = P.fillText, sT = P.strokeText, mT = P.measureText;
  const width = (ctx, rs) => { const em = pxOf(ctx); let w = 0; for (const r of rs) w += typeof r === 'string' ? mT.call(ctx, r).width : em * ADV; return w; };
  const run = (ctx, text, x, y, maxW, fill) => {
    const rs = runs(String(text)), em = pxOf(ctx); const w = width(ctx, rs);
    ctx.save(); const al = ctx.textAlign, dir = ctx.direction === 'rtl';
    const ww = maxW != null && maxW > 0 && w > maxW ? maxW : w;
    const x0 = al === 'center' ? x - ww / 2 : (al === 'right' || (al === 'end' && !dir) || (al === 'start' && dir)) ? x - ww : x;
    ctx.translate(x0, 0); if (ww < w) ctx.scale(ww / w, 1);
    ctx.textAlign = 'left';
    const bl = ctx.textBaseline, sz = em * 1.08, top = bl === 'middle' ? y - sz / 2 : bl === 'top' || bl === 'hanging' ? y - em * 0.02 : bl === 'bottom' || bl === 'ideographic' ? y - sz : y - em * 0.86;
    let cx = 0;
    for (const r of rs) { if (typeof r === 'string') { (fill ? fT : sT).call(ctx, r, cx, y); cx += mT.call(ctx, r).width; } else { if (fill) draw(ctx, r.k, cx + em * (ADV - 1.08) / 2, top, sz); cx += em * ADV; } }
    ctx.restore();
  };
  P.fillText = function (text, x, y, maxW) { if (typeof text !== 'string' || !RE.test(text)) return arguments.length > 3 ? fT.call(this, text, x, y, maxW) : fT.call(this, text, x, y); run(this, text, x, y, maxW, true); };
  P.strokeText = function (text, x, y, maxW) { if (typeof text !== 'string' || !RE.test(text)) return arguments.length > 3 ? sT.call(this, text, x, y, maxW) : sT.call(this, text, x, y); run(this, text, x, y, maxW, false); };
  P.measureText = function (text) { const m = mT.call(this, text); if (typeof text !== 'string' || !RE.test(text)) return m;
    const w = width(this, runs(text)), em = pxOf(this); const o = {}; for (const k in m) o[k] = m[k]; o.width = w; o.actualBoundingBoxLeft = 0; o.actualBoundingBoxRight = w;
    o.actualBoundingBoxAscent = Math.max(m.actualBoundingBoxAscent || 0, em * 0.86); o.actualBoundingBoxDescent = Math.max(m.actualBoundingBoxDescent || 0, em * 0.22); return o; };
}
patch(C2); patch(OC2);

// ---- the page: icon characters in text become <i class="rsi"> (the char kept, hidden, so textContent stays the same)
const css = document.createElement('style');
css.textContent = `i.rsi { display: inline-block; position: relative; width: 1.18em; height: 0.8em; vertical-align: -0.08em; font-style: normal; line-height: 1; text-shadow: none; -webkit-text-stroke: 0; flex: none; }
  i.rsi > b { font-size: 0 !important; line-height: 0; color: transparent; position: absolute; }
  i.rsi > svg { position: absolute; left: 0.04em; top: -0.2em; width: 1.1em; height: 1.1em; overflow: visible; filter: drop-shadow(0 1px 0 rgba(0,0,0,0.35)); }`;
// (a few as CSS pictures, for ::before / ::after: var(--rsi-lock) etc.)
css.textContent += ':root { ' + ['lock', 'down', 'tick', 'close', 'play', 'star'].map(k => `--rsi-${k}: url("data:image/svg+xml,${encodeURIComponent(svg(k, CREAM))}");`).join(' ') + ' }';
(document.head || document.documentElement).appendChild(css);
const tpl = {};
const node = (k, col) => { const key = k + '|' + col; if (!tpl[key]) { const t = document.createElement('template'); t.innerHTML = `<i class="rsi" data-rsi="${k}"><b>${CODE[k]}</b>${svg(k, col)}</i>`; tpl[key] = t.content.firstChild; } return tpl[key].cloneNode(true); };
const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|SELECT|TITLE|svg|text|tspan|CANVAS)$/;
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
function fixText(t) {
  const par = t.parentNode; if (!par || !RE.test(t.nodeValue)) return;
  if (par.nodeName === 'B' && par.parentNode && par.parentNode.classList && par.parentNode.classList.contains('rsi')) return;
  if (SKIP.test(par.nodeName) || par.closest && par.closest('svg')) { if (par.nodeName === 'OPTION' || par.nodeName === 'TITLE') t.nodeValue = plain(t.nodeValue); return; }
  const col = 'currentColor'; const frag = document.createDocumentFragment(); let cur = '';
  for (const ch of t.nodeValue) { if (RE.test(ch)) { if (cur) frag.appendChild(document.createTextNode(cur)); cur = ''; frag.appendChild(node(BYCODE[ch] || 'star', col)); } else cur += ch; }
  if (cur) frag.appendChild(document.createTextNode(cur));
  par.replaceChild(frag, t);
}
function fixTree(root) {
  if (!root) return;
  if (root.nodeType === 3) return fixText(root);
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  if (root.nodeType === 1) { if (root.classList && root.classList.contains('rsi')) return; for (const a of ATTRS) { const v = root.getAttribute(a); if (v && RE.test(v)) root.setAttribute(a, plain(v)); } }
  if (root.nodeType === 1 && SKIP.test(root.nodeName) && root.nodeName !== 'SELECT') return;
  const w = document.createTreeWalker(root, 5, null), list = []; let n = w.currentNode;
  while (n) { if (n.nodeType === 3) { if (RE.test(n.nodeValue)) list.push(n); } else if (n !== root) for (const a of ATTRS) { const v = n.getAttribute && n.getAttribute(a); if (v && RE.test(v)) n.setAttribute(a, plain(v)); } n = w.nextNode(); }
  list.forEach(fixText);
}
let mo = null;
function watch() {
  if (mo || !document.body) return;
  fixTree(document.body); if (RE.test(document.title)) document.title = plain(document.title);
  mo = new MutationObserver((recs) => { for (const r of recs) {
    if (r.type === 'characterData') fixText(r.target);
    else if (r.type === 'attributes') { const v = r.target.getAttribute(r.attributeName); if (v && RE.test(v)) r.target.setAttribute(r.attributeName, plain(v)); }
    else for (const a of r.addedNodes) fixTree(a);
  } });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);

window.Icons = { ICONS, NAMES, CODE, c, svg, draw, plain, has: (s) => RE.test(String(s)), fix: fixTree, INK };
})();
