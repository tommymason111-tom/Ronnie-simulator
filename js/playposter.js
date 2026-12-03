// THE PLAY SCREEN: the panel over the level before you play (index.html #ui), as a fight poster (the owner's pick, P3 in
// docs/mockups/playscreens.html, without its animations): "LIVE AND HUNGRY / <place>", a STILL frame of the mode's
// picture (howto.js drawArt, drawn once) in a ring frame, the name in big condensed type, a red "RONNIE vs ..." strap,
// the tale of the tape (three things to know) and an ADMIT stamp on PLAY. No emojis anywhere on it: every icon is a
// hand-drawn inline SVG (each a whole <svg>, colours written in, so a picture of the page (vrdom.js) draws them too).
// A plain script (before menu.js): window.PlayPoster = { icon, info, fill, label }. menu.js fillCard calls fill().
(function () {
const INK = '#1b1433';
const ICONS = {
  burger: `<path d="M8 22c0-9 7-14 16-14s16 5 16 14z" fill="#e8a64a"/><path d="M14 14l2 1M22 11l2 1M30 14l2 1" stroke="#fff3d6" stroke-width="2"/><path d="M6 25h36l-3 5-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#7fae52"/><rect x="8" y="29" width="32" height="6" rx="3" fill="#6b3a22"/><path d="M9 36h30v1a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z" fill="#e8a64a"/><path d="M13 17c2-4 6-6 10-6" stroke="#fff8" stroke-width="2" fill="none"/>`,
  forks: `<g transform="rotate(38 24 24)"><path d="M18 4v9a6 6 0 0 0 12 0V4h-3v8h-1.5V4h-3v8H21V4z" fill="#dfe4ee"/><rect x="22" y="19" width="4" height="25" rx="2" fill="#dfe4ee"/></g><g transform="rotate(-38 24 24)"><path d="M18 4v9a6 6 0 0 0 12 0V4h-3v8h-1.5V4h-3v8H21V4z" fill="#dfe4ee"/><rect x="22" y="19" width="4" height="25" rx="2" fill="#c43a3a"/></g>`,
  trophy: `<path d="M15 11H9a6 6 0 0 0 7 9M33 11h6a6 6 0 0 1-7 9" fill="none"/><path d="M14 6h20v10a10 10 0 0 1-20 0z" fill="#e8b04a"/><rect x="21" y="25" width="6" height="7" fill="#c98a28"/><rect x="14" y="32" width="20" height="9" rx="2" fill="#7a4a24"/><path d="M18 10v6a6 6 0 0 0 3 5" stroke="#fff8" stroke-width="2" fill="none"/>`,
  sizes: `<path d="M3 43h42" fill="none"/><ellipse cx="9" cy="37" rx="5" ry="6" fill="#f3cdb4"/><ellipse cx="21" cy="33" rx="7" ry="10" fill="#f3cdb4"/><ellipse cx="36" cy="27" rx="10" ry="16" fill="#f3cdb4"/><circle cx="7.5" cy="35" r=".8" fill="${INK}"/><circle cx="10.5" cy="35" r=".8" fill="${INK}"/><circle cx="19" cy="29" r="1" fill="${INK}"/><circle cx="23" cy="29" r="1" fill="${INK}"/><circle cx="33" cy="21" r="1.3" fill="${INK}"/><circle cx="39" cy="21" r="1.3" fill="${INK}"/><path d="M32 27q4 3 8 0" fill="none" stroke-width="2"/>`,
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
  monster: `<path d="M10 14L6 3l11 7M38 14l4-11-11 7" fill="#fff3d6"/><path d="M8 26c0-12 7-18 16-18s16 6 16 18v6c0 7-7 11-16 11S8 39 8 32z" fill="#c8323c"/><path d="M14 22l7 3M34 22l-7 3" fill="none" stroke-width="3"/><circle cx="18" cy="27" r="2.4" fill="#fff3d6" stroke-width="1.6"/><circle cx="30" cy="27" r="2.4" fill="#fff3d6" stroke-width="1.6"/><path d="M15 34h18l-2 5H17z" fill="#2a0a12"/><path d="M18 34l1.5 3 1.5-3M27 34l1.5 3 1.5-3" fill="#fff" stroke-width="1.4"/>`,
  throw: `<path d="M3 16h12M2 24h10M3 32h12" fill="none" stroke="#fff3d6" stroke-width="3"/><g transform="translate(14 8) scale(.68)"><path d="M8 22c0-9 7-14 16-14s16 5 16 14z" fill="#e8a64a"/><path d="M6 25h36l-3 5-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#7fae52"/><rect x="8" y="29" width="32" height="6" rx="3" fill="#6b3a22"/><path d="M9 36h30v1a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z" fill="#e8a64a"/></g>`,
  coop: `<circle cx="13" cy="17" r="6.5" fill="#f3cdb4"/><path d="M2 41a11 11 0 0 1 22 0z" fill="#7a9ad8"/><circle cx="35" cy="17" r="6.5" fill="#e5b08e"/><path d="M24 41a11 11 0 0 1 22 0z" fill="#c46a5a"/><path d="M24 6v10M19 11h10" fill="none" stroke="#e8b04a" stroke-width="3.5"/>`,
  blaster: `<path d="M4 15h30l4 3h6v7h-6l-3 2H17l-2 14H6l3-16H4z" fill="#e0832a"/><rect x="10" y="12" width="10" height="4" rx="1.5" fill="#3a3a48"/><path d="M20 26l2 5h5" fill="none" stroke-width="2.4"/><path d="M8 19h24" fill="none" stroke="#fff8" stroke-width="2"/>`,
  bomb: `<circle cx="22" cy="28" r="15" fill="#2a2a38"/><rect x="18" y="10" width="9" height="6" rx="1.5" fill="#5a5a6a" transform="rotate(20 22 13)"/><path d="M26 11q4-6 10-4" fill="none" stroke-width="2.4"/><path d="M38 3l1.5 3.5 3.5 1.5-3.5 1.5L38 13l-1.5-3.5L33 8l3.5-1.5z" fill="#e8b04a" stroke-width="1.6"/><path d="M14 22a9 9 0 0 1 6-5" fill="none" stroke="#fff8" stroke-width="2.6"/>`,
  robot: `<path d="M24 4v6" fill="none"/><circle cx="24" cy="4" r="2.5" fill="#d8464a"/><rect x="9" y="10" width="30" height="24" rx="6" fill="#b8c2d6"/><rect x="14" y="16" width="20" height="10" rx="4" fill="#22358a"/><circle cx="19.5" cy="21" r="2.2" fill="#7dc0e8" stroke="none"/><circle cx="28.5" cy="21" r="2.2" fill="#7dc0e8" stroke="none"/><path d="M17 30h14" fill="none" stroke-width="2"/><rect x="4" y="17" width="5" height="10" rx="2" fill="#8a94aa"/><rect x="39" y="17" width="5" height="10" rx="2" fill="#8a94aa"/><path d="M15 34v8h18v-8" fill="#8a94aa"/>`,
  heart: `<path d="M24 42S5 30 5 17a10 10 0 0 1 19-4 10 10 0 0 1 19 4c0 13-19 25-19 25z" fill="#b65ac8"/><path d="M11 15a5 5 0 0 1 6-4" fill="none" stroke="#fff" stroke-width="2.6"/>`,
  house: `<path d="M5 22L24 6l19 16" fill="#c8563a"/><path d="M9 20v22h30V20L24 8z" fill="#fff3d6"/><path d="M5 22L24 6l19 16" fill="none"/><rect x="20" y="29" width="8" height="13" fill="#6b3a22"/><rect x="12" y="25" width="6" height="6" fill="#7dc0e8" stroke-width="1.8"/><rect x="31" y="25" width="6" height="6" fill="#7dc0e8" stroke-width="1.8"/>`,
  candle: `<path d="M24 2c6 6 7 10 7 13a7 7 0 0 1-14 0c0-3 1-7 7-13z" fill="#e8b04a"/><path d="M24 9c3 4 3 5 3 6a3 3 0 0 1-6 0c0-1 0-2 3-6z" fill="#fff3d6" stroke="none"/><rect x="16" y="22" width="16" height="18" rx="3" fill="#fff3d6"/><path d="M20 22v6" fill="none" stroke="#e8dcc0" stroke-width="3"/><path d="M8 43h32" fill="none" stroke-width="4"/>`,
  bed: `<path d="M4 12v32M44 26v18" fill="none" stroke-width="3.5"/><rect x="4" y="26" width="40" height="11" rx="2" fill="#5a7ad8"/><rect x="7" y="19" width="12" height="7" rx="3" fill="#fff3d6"/><path d="M19 26c2-4 18-4 25 0" fill="#7a9ad8"/>`,
  vs: `<circle cx="24" cy="24" r="19" fill="#e39a35"/><path d="M10 17l5 15 5-15" fill="none" stroke="#fff3d6" stroke-width="4"/><path d="M36 18c-2-2-8-2-9 1-1 5 10 3 9 9-1 4-8 4-10 1" fill="none" stroke="#fff3d6" stroke-width="4"/>`,
  star: `<path d="M24 4l6 12.5 13.5 1.8-9.8 9.5 2.4 13.5L24 34.8l-12.1 6.5 2.4-13.5-9.8-9.5L18 16.5z" fill="#e8b04a"/>`,
  starOff: `<path d="M24 4l6 12.5 13.5 1.8-9.8 9.5 2.4 13.5L24 34.8l-12.1 6.5 2.4-13.5-9.8-9.5L18 16.5z" fill="#ffffff18" stroke="#fff3d655"/>`,
  // (the play screen's own: the headset, a screen, a grid, a terminal)
  headset: `<path d="M5 18c0-4 3-6 7-6h24c4 0 7 2 7 6v12c0 4-3 6-7 6h-7l-3-4h-4l-3 4h-7c-4 0-7-2-7-6z" fill="#3a3f58"/><rect x="9" y="17" width="12" height="10" rx="4" fill="#7dc0e8"/><rect x="27" y="17" width="12" height="10" rx="4" fill="#7dc0e8"/><path d="M11 19h4" fill="none" stroke="#fff" stroke-width="2"/>`,
  screen: `<rect x="4" y="7" width="40" height="27" rx="3" fill="#3a3f58"/><rect x="8" y="11" width="32" height="19" rx="1.5" fill="#7dc0e8" stroke-width="1.8"/><path d="M24 34v7M15 42h18" fill="none" stroke-width="3.5"/><path d="M12 15h6" fill="none" stroke="#fff" stroke-width="2"/>`,
  grid: `<rect x="5" y="5" width="38" height="38" rx="3" fill="#e9ebee"/><path d="M5 17.7h38M5 30.3h38M17.7 5v38M30.3 5v38" fill="none" stroke-width="1.8"/>`,
  term: `<rect x="3" y="7" width="42" height="34" rx="4" fill="#0b1a0e"/><path d="M10 18l7 6-7 6M21 31h12" fill="none" stroke="#7fc08a" stroke-width="3.5"/>`,
};
// one icon, a whole <svg> (col: the colour of the line icons (back, play, swap) and the speaker's waves)
const icon = (k, col = '#14204f', cls = 'pp-ic') => `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true"><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${(ICONS[k] || ICONS.burger).replace(/currentColor/g, col)}</g></svg>`;

// every game: its colour, the "vs" strap, the stamp and the tale of the tape (the mockup's data)
const PLACE_IC = { pub: 'pint', garden: 'house', shop: 'trolley', restaurant: 'candle', bedroom: 'bed', grid: 'grid' };
const NIGHT = { runpub1: 'A QUIET NIGHT', runpub: 'FRIDAY NIGHT', runpub3: 'THE CUP FINAL' };
const INFO = {
  everyone: { ac: '#e8b04a', vs: 'RONNIE vs THE WHOLE SQUAD', stub: 'SOLO', f: [['burger', 'Eat it all'], ['forks', 'Squad attacks'], ['sizes', '10 sizes']] },
  runpub:   { ac: '#c9713a', vs: 'RONNIE vs FRIDAY NIGHT', stub: 'SOLO', f: [['clock', '6 min shift'], ['pint', 'Pour the drinks'], ['coin', 'Earn tips']] },
  sweep:    { ac: '#5aa0e0', vs: 'RONNIE vs OLIVER AND AIDAN W', stub: 'SOLO', f: [['clock', '90 seconds'], ['trolley', 'Fill the trolley'], ['guard', 'Dodge security']] },
  bbq:      { ac: '#e0773a', vs: 'RONNIE vs IAN (AND HIS TOFU)', stub: 'SOLO', f: [['grill', 'Off the grill'], ['salad', 'Fight off Ian'], ['flex', 'Get big']] },
  date:     { ac: '#c46ad8', vs: "RONNIE vs CHLOE'S EYES", stub: 'STORY', tag: 'STORY MODE', f: [['eye', 'When she looks away'], ['strikes', '3 strikes'], ['wine', 'Date night']] },
  chonkoff: { ac: '#e39a35', vs: 'RONNIE vs THE CLOCK', stub: '1P', f: [['clock', '60 seconds'], ['fries', 'Eat everything'], ['trophy', 'Beat your best']] },
  chonkoff2:{ ac: '#e39a35', vs: 'PLAYER 1 vs PLAYER 2', stub: '2P', f: [['clock', '60s each'], ['pass', 'Pass and play'], ['trophy', 'Most eaten wins']] },
  chonkoffr:{ ac: '#cd8a4a', vs: 'EVERYONE vs EVERYONE', stub: 'ROOM', f: [['clock', '60 seconds'], ['crowd', 'Everyone at once'], ['medal', 'Your rating']] },
  imposter: { ac: '#d8464a', vs: 'THE FAITHFUL vs THE IMPOSTER', stub: '3-12', f: [['knife', 'Find the imposter'], ['spanner', 'Do your jobs'], ['bell', 'Call a meeting']] },
  prophunt: { ac: '#9a7ae0', vs: 'HIDERS vs SEEKERS', stub: '2-12', f: [['mask', 'Become anything'], ['magnifier', 'Find the hiders'], ['horn', 'Taunt for points']] },
  boss:     { ac: '#c8323c', vs: 'THE SQUAD vs A GIANT MATE', stub: 'CO-OP', f: [['monster', 'Giant boss'], ['throw', 'Throw food'], ['coop', 'Solo or co-op']] },
  snd:      { ac: '#e0832a', vs: 'ATTACKERS vs DEFENDERS', stub: '1-12', f: [['blaster', 'Buy guns'], ['bomb', 'Plant or defuse'], ['robot', 'Bots fill teams']] },
  roam:     { ac: '#6cc0e0', vs: 'RONNIE vs NOBODY AT ALL', stub: 'SOLO', f: [['feet', 'Explore'], ['dove', 'No attacks'], ['infinity', 'No timer']] },
};
const info = (mode) => { mode = String(mode || '');
  if (NIGHT[mode]) return { ...INFO.runpub, vs: 'RONNIE vs ' + NIGHT[mode] };
  if (mode === 'imposter2') return { ...INFO.imposter, vs: 'THE FAITHFUL vs TWO IMPOSTERS' };
  if (/^imposter/.test(mode)) return INFO.imposter;
  if (/^roam/.test(mode)) return INFO.roam;
  return INFO[mode] || INFO.everyone; };
// the stamp's words: a room's game says ROOM (unless the game has its own player count)
const stub = (I, room) => room && /^(SOLO|1P|2P|STORY)$/.test(I.stub) ? 'ROOM' : I.stub;
const sz = (n) => n.length > 20 ? 'xs' : n.length > 15 ? 's' : '';
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// fill the panel: p (a place: id, name), m (modeInfo: name), mode (the full id), art (the picture's id: menu.js cardOf),
// room (in a room)
function fill(ui, { p, m, mode, art, room }) {
  const I = info(mode), $ = (s) => ui.querySelector(s);
  ui.style.setProperty('--ac', I.ac);
  $('#ui-tagline').textContent = I.tag || 'LIVE AND HUNGRY';
  $('#ui-place').innerHTML = icon(PLACE_IC[p.id] || 'pint') + '<span>' + esc(p.name) + '</span>';
  const h = $('#ui-mode'); h.textContent = m.name; h.className = sz(m.name);
  $('#ui-vs').textContent = I.vs;
  $('#ui-chips').innerHTML = I.f.map(([k, t]) => `<span>${icon(k)}<i>${esc(t)}</i></span>`).join('');
  $('#ui-stamp').innerHTML = 'ADMIT<br>' + stub(I, room);
  $('#ui-who').innerHTML = room ? icon('crowd') : ''; $('#ui-who').title = room ? 'In a room' : '';
  ui.dataset.mode = mode;
  // the picture: one still frame of the mode's picture (drawn again a couple of times while faces load; never animated)
  const cv = $('#ui-art'), draw = () => { try { if (window.__howto && window.__howto.drawArt && cv.isConnected && ui.dataset.mode === mode) { window.__howto.drawArt(cv, 'mode', art, { t: 1, v: mode, still: true }); cv.dataset.v = (+cv.dataset.v || 0) + 1; } } catch (e) { console.warn('play poster art', e); } };
  draw(); setTimeout(draw, 1200); setTimeout(draw, 4000);
}
// the play buttons' faces (main.js): PLAY, PLAY IN VR, PLAY ON SCREEN, EXIT VR
const label = (k) => k === 'vr' ? icon('headset') + '<span>PLAY IN VR</span>' : k === 'screen' ? icon('screen') + '<span>PLAY ON SCREEN</span>'
  : k === 'exit' ? icon('back', '#f5c242') + '<span>EXIT VR</span>' : icon('play', '#f5c242') + '<span>PLAY</span>';
window.PlayPoster = { icon, info, fill, label, ICONS, INFO };
// the tools' icons (HOW TO PLAY, SOUND, CHANGE: index.html's data-pp)
document.querySelectorAll('#ui [data-pp]').forEach(b => { b.innerHTML = icon(b.dataset.pp); });
})();
