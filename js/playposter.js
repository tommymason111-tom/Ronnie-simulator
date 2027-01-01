// THE PLAY SCREEN: the panel over the level before you play (index.html #ui), as a fight poster (the owner's pick, P3 in
// docs/mockups/playscreens.html, without its animations): "LIVE AND HUNGRY / <place>", a STILL frame of the mode's
// picture (howto.js drawArt, drawn once) in a ring frame, the name in big condensed type, a red "RONNIE vs ..." strap,
// the tale of the tape (three things to know) and an ADMIT stamp on PLAY. No emojis anywhere on it: every icon is a
// hand-drawn inline SVG (each a whole <svg>, colours written in, so a picture of the page (vrdom.js) draws them too).
// A plain script (before menu.js): window.PlayPoster = { icon, info, fill, label }. menu.js fillCard calls fill().
(function () {
// the icons live in js/icons.js (the shared set: the HUD, menus, cards and VR panels use the same drawings)
const ICONS = window.Icons.ICONS;
const icon = (k, col = '#14204f', cls = 'pp-ic') => window.Icons.svg(k, col, cls);

// every game: its colour, the "vs" strap, the stamp and the tale of the tape (the mockup's data)
const PLACE_IC = { pub: 'pint', garden: 'house', shop: 'trolley', restaurant: 'candle', bedroom: 'bed', grid: 'grid', cage: 'ball', bowl: 'salad' };
const NIGHT = { runpub1: 'A QUIET NIGHT', runpub: 'FRIDAY NIGHT', runpub3: 'THE CUP FINAL' };
const INFO = {
  everyone: { ac: '#e8b04a', vs: 'RONNIE vs THE WHOLE SQUAD', stub: 'SOLO', f: [['burger', 'Eat it all'], ['forks', 'Squad attacks'], ['sizes', '10 sizes']] },
  runpub:   { ac: '#c9713a', vs: 'RONNIE vs FRIDAY NIGHT', stub: 'SOLO', f: [['clock', '6 min shift'], ['pint', 'Pour the drinks'], ['coin', 'Earn tips']] },
  sweep:    { ac: '#5aa0e0', vs: 'RONNIE vs OLIVER AND AIDAN W', stub: 'SOLO', f: [['clock', '90 seconds'], ['trolley', 'Fill the trolley'], ['guard', 'Dodge security']] },
  bbq:      { ac: '#e0773a', vs: 'RONNIE vs IAN (AND HIS TOFU)', stub: 'SOLO', f: [['grill', 'Off the grill'], ['salad', 'Fight off Ian'], ['flex', 'Get big']] },
  date:     { ac: '#c46ad8', vs: "RONNIE vs CHLOE'S EYES", stub: 'STORY', tag: 'STORY MODE', f: [['eye', 'When she looks away'], ['strikes', '3 strikes'], ['wine', 'Date night']] },
  bulkoff: { ac: '#e39a35', vs: 'RONNIE vs THE CLOCK', stub: '1P', f: [['clock', '60 seconds'], ['fries', 'Eat everything'], ['trophy', 'Beat your best']] },
  bulkoff2:{ ac: '#e39a35', vs: 'PLAYER 1 vs PLAYER 2', stub: '2P', f: [['clock', '60s each'], ['pass', 'Pass and play'], ['trophy', 'Most eaten wins']] },
  bulkoffr:{ ac: '#cd8a4a', vs: 'EVERYONE vs EVERYONE', stub: 'ROOM', f: [['clock', '60 seconds'], ['crowd', 'Everyone at once'], ['medal', 'Your rating']] },
  imposter: { ac: '#d8464a', vs: 'THE FAITHFUL vs THE IMPOSTER', stub: '3-20', f: [['knife', 'Find the imposter'], ['spanner', 'Do your jobs'], ['bell', 'Call a meeting']] },
  prophunt: { ac: '#9a7ae0', vs: 'HIDERS vs SEEKERS', stub: '2-20', f: [['mask', 'Become anything'], ['magnifier', 'Find the hiders'], ['horn', 'Taunt for points']] },
  boss:     { ac: '#c8323c', vs: 'THE SQUAD vs A GIANT MATE', stub: 'CO-OP', f: [['monster', 'Giant boss'], ['throw', 'Throw food'], ['coop', 'Solo or co-op']] },
  fives:    { ac: '#4fb35a', vs: 'YOUR LOT vs THEIR LOT', stub: '1-20', f: [['ball', 'Pick your five'], ['clock', '4 minutes'], ['trophy', 'The Ronnie Cup']] },
  salad:    { ac: '#e0503a', vs: 'ORANGE vs BLUE', stub: '1-10', f: [['car', 'Your own car'], ['fire', 'Boost and flip'], ['clock', '3 minutes']] },
  nights:   { ac: '#8f7be0', vs: 'YOU vs FOUR BARMEN', stub: 'SOLO', f: [['eye', 'Watch the cameras'], ['clock', '12 till 6'], ['infinity', 'Save the electric']] },
  trolley:  { ac: '#e8b21c', vs: 'YOU vs EVERYBODY ELSE', stub: '1-20', f: [['car', 'Three laps'], ['burger', 'Food to throw'], ['trophy', 'First one home']] },
  snd:      { ac: '#e0832a', vs: 'ATTACKERS vs DEFENDERS', stub: '1-20', f: [['blaster', 'Buy guns'], ['bomb', 'Plant or defuse'], ['robot', 'Bots fill teams']] },
  gungame:  { ac: '#f0b440', vs: 'EVERYBODY vs EVERYBODY', stub: '1-20', f: [['blaster', 'Every gun there is'], ['trophy', 'A kill: the next one'], ['bat', 'Finish with the bat']] },
  roam:     { ac: '#6cc0e0', vs: 'RONNIE vs NOBODY AT ALL', stub: 'SOLO', f: [['feet', 'Explore'], ['dove', 'No attacks'], ['infinity', 'No timer']] },
};
const info = (mode) => { mode = String(mode || '');
  if (NIGHT[mode]) return { ...INFO.runpub, vs: 'RONNIE vs ' + NIGHT[mode] };
  if (mode === 'bossme') return { ...INFO.boss, vs: 'YOU vs THE SQUAD', stub: 'SOLO', f: [['monster', 'You\'re huge'], ['throw', 'They throw food'], ['clock', 'Five minutes']] };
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
  ui.dataset.noart = '1';      // (every mode's ticket has no picture, like RUN THE PUB's: the owner, 2026-12-04)
}
// the play buttons' faces (main.js): PLAY, PLAY IN VR, PLAY ON SCREEN, EXIT VR
const label = (k) => k === 'vr' ? icon('headset') + '<span>PLAY IN VR</span>' : k === 'screen' ? icon('screen') + '<span>PLAY ON SCREEN</span>'
  : k === 'exit' ? icon('back', '#f5c242') + '<span>EXIT VR</span>' : icon('play', '#f5c242') + '<span>PLAY</span>';
window.PlayPoster = { icon, info, fill, label, ICONS, INFO };
// the tools' icons (HOW TO PLAY, SOUND, CHANGE: index.html's data-pp)
document.querySelectorAll('#ui [data-pp]').forEach(b => { b.innerHTML = icon(b.dataset.pp); });
})();
