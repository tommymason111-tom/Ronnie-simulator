// the game's version (bump this with each release)
var GAME_VERSION = '2.31.549';
// (what's new and when each update came out: js/updates.js, fetched by gameNotes below)

// LOADING STEPS: main.js ticks these off as it gets there (the squad's models, the place, the food, then GO)
window.__ls = (k) => {
  window.__crashStep = 'loading: ' + k; window.__crashBeat && window.__crashBeat();      // (for a crash report: where it got to)
  const ls = document.getElementById('loadscreen'); if (!ls) return;
  const order = ['squad', 'place', 'food', 'go'], i = order.indexOf(k); if (i < 0) return;
  ls.dataset.step = k; const A = window.LoadArt; if (!A) return;
  // (the pint: THE PLACE is built in one go, as long as it took last time on this device; GO is the game ready, full)
  if (k === 'place') { let s = 6; try { s = +localStorage.getItem('rs_lsbuild') || 6; } catch (e) {} A.bar.step(0.4, 0.88, s * 1.15); window.__lsPlaceAt = performance.now(); }
  else if (k === 'go') { A.bar.done(); setTimeout(() => { if (!ls.classList.contains('on') || /^(go|food)$/.test(ls.dataset.step)) A.stop(); }, 700); }      // (food: main.js's first sweep, two seconds in, can say so just after go; on a page held up right then the picture was never stopped, and drew on behind the game)
  else if (k === 'squad') A.bar.step(0.04, 0.12, 5);
};

// RONNIE SIMULATOR — the start screen: a few animated screens you tap through.
//   TITLE   bouncing logo, tap Ronnie (he chomps and talks), catch the falling food
//   PLACE   swipe through the places, each with its own little animated scene
//   MODE    mode cards that flip over for the details (locked ones say why)
//   READY   your picks, then a 3-2-1 chomp countdown and LET'S EAT
//   SQUAD   meet everyone: their colour, their attack, tap for a line
//   HOW     how to play, headset or phone
// Hands the choice to the game as window.ronnieMenu (a Promise of { place, mode }),
// exactly like before; ?place=&mode=&go=1 still skips straight in.
// older phone browsers have no roundRect on a canvas (name tags, signs, how-to pictures all use it): add it
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
(function () {
  const PLACES = [
    { id: 'pub', ico: '\uE017', name: 'THE OYSTERFLEET', desc: "Ronnie's local and his work. The whole squad fits in.", bg: 'linear-gradient(160deg,#5a1a24,#2a1208)', props: ['\uE017', '\uE06A', '\uE073', '\uE014', '\uE095'] },
    { id: 'garden', ico: '\uE029', name: "LEWIS'S HOUSE", desc: 'A sunny back garden. Ian is on the barbecue. Lewy is fetching plates.', bg: 'linear-gradient(160deg,#4aa8f0,#5a9a36)', props: ['\uE000', '\uE034', '\uE035', '\uE08E', '\uE08B'] },
    { id: 'shop', ico: '\uE00C', name: 'LIDL', desc: 'Aisles, the middle aisle, the bakery and a wall of MONSTER.', bg: 'linear-gradient(160deg,#1e4ea8,#ffd400)', props: ['\uE00C', '\uE03A', '\uE03F', '\uE036', '\uE0A9'] },
    { id: 'restaurant', ico: '\uE02A', name: 'LA GRANDE PORTION', desc: 'Fancy dinner. Date night with Chloe (and the lads at the other tables).', bg: 'linear-gradient(160deg,#5a0f18,#1a0508)', props: ['\uE02A', '\uE013', '\uE091', '\uE037', '\uE06E'] },
    { id: 'cage', ico: '\uE08E', name: 'THE CAGE', desc: 'A fenced five-a-side pitch behind the leisure centre. Floodlights, a tea hut, and the sea.', bg: 'linear-gradient(160deg,#1f3f8a,#1d6d3b)', props: ['\uE08E', '\uE03A', '\uE03F', '\uE08E', '\uE002'] },
    { id: 'bowl', ico: '\uE022', name: 'THE SALAD BOWL', desc: 'The biggest salad bowl in England, with a roof on. The only salad Ronnie will go near.', bg: 'linear-gradient(160deg,#1d6d3b,#c8283c)', props: ['\uE08D', '\uE00E', '\uE062', '\uE08E', '\uE002'] },
    { id: 'bedroom', ico: '\uE02B', name: "RONNIE'S BEDROOM", desc: 'Where it all begins. Small, cosy, full of cans.', bg: 'linear-gradient(160deg,#3a2a6a,#1f4fbf)', props: ['\uE02B', '\uE03F', '\uE074', '\uE033', '\uE03F'] },
  ];
  // (developer mode's own map: never on the normal place picker)
  const ALLPLACES = PLACES.concat([{ id: 'grid', ico: '\uE055', name: 'THE TEST GRID', desc: 'Developer mode: an empty white and grey room.', bg: 'linear-gradient(160deg,#e9ebee,#a9aeb6)', props: [] }]);
  const MODES = [
    { id: 'everyone', ico: '\uE009', name: 'THE WHOLE SQUAD', line: 'Eat while the lads attack', desc: 'The main game. Everyone is here, taking turns to attack you while you eat. A countdown shows the next one.', stars: 3, who: 'Everyone' },
    { id: 'sweep', ico: '\uE00C', name: 'SUPERMARKET SWEEP', line: '90 seconds, one trolley', desc: '90 seconds and a trolley in Lidl. Grab the most calories you can. Oliver and Aidan W are on security (Aidan W is slow: knee).', stars: 2, who: 'Oliver, Aidan W', place: 'shop' },
    { id: 'bbq', ico: '\uE035', name: "IAN'S BARBECUE", line: "Dodge Ian's healthy burgers", desc: "Round Lewis's house. Ian WILL make you eat a healthy burger. Pinch his proper ones, get big, fight back.", stars: 2, who: 'Ian, Lewis + the lads', place: 'garden' },
    { id: 'date', ico: '\uE069', name: 'DATE NIGHT', tag: '\uE007 STORY MODE', line: "Eat when she's not looking", desc: "\uE007 STORY MODE. One night, one table, one girlfriend watching every bite. Ronnie's on a diet at La Grande Portion: get through the night film by film, eating only when Chloe looks away. Three catches and it's salad.", stars: 2, who: 'Chloe + the lads', place: 'restaurant' },
    { id: 'eatoff', ico: '\uE00B', name: 'EAT-OFF', line: '60 seconds. Eat everything', desc: '60 seconds. Eat everything. On your own, or pass-and-play: who eats more?', stars: 1, who: '1 or 2 players' },
    { id: 'runpub', ico: '\uE017', name: 'RUN THE PUB', line: 'Serve the punters, stop the fights', desc: 'Work behind the bar at the Oysterfleet with Aidan, Connor and Chloe (Lewis is on the restaurant, Ben\'s in the kitchen). Serve the punters the right drinks, break up fights, catch runaway kids. Six-minute shift.', stars: 3, who: 'The staff, the locals, whoever turns up', place: 'pub' },
    { id: 'imposter', ico: '\uE019', name: 'IMPOSTER', line: 'Do your jobs. Trust nobody', n: '3-20', desc: 'Multiplayer only. Among Us at the Oysterfleet: the faithful do jobs round the pub while the imposter picks them off one by one. Find a body? REPORT it. Ring the LAST ORDERS bell for a meeting, then vote them out of the pub.', stars: 3, who: '3+ players', mp: true },
    { id: 'boss', ico: '\uE022', name: 'BOSS FIGHT', line: 'Bring down a giant mate', desc: 'A GIANT one of the lads drops out of the sky. Eat to power up, throw food to bring them down. Three phases, a new boss every time. On your own or everyone together.', stars: 3, who: 'Noah, Lewis, Chloe, Tommy (in turn)' },      // (BOSS FIGHT: boss.js)
    { id: 'prophunt', ico: '\uE01C', name: 'PROP HUNT', line: 'Hide as a keg, a bin, a gnome', n: '2-20', desc: 'Multiplayer only. Hide and seek where the hiders turn into things: a keg, a bin, a gnome. Seekers check anything that looks off, but the wrong thing costs them health. Taunt for points. Teams swap every round.', stars: 3, who: '2-12 players', mp: true },      // (PROP HUNT)
    { id: 'snd', ico: '\uE026', name: 'SEARCH & DESTROY', line: 'Plant or defuse THE BOMB', n: '1-20', desc: 'Multiplayer only. Two teams, one bomb, no respawns. Pick any gun you like every round (two of each type, free), find ammo boxes and health kits round the map, and plant or defuse THE BOMB. Full teams every time: the squad fill any empty seats as bots.', stars: 3, who: '1-12 players, the squad fill empty seats as bots', mp: true, solo: 'gungame' },      // (SEARCH AND DESTROY: snd.js)
    { id: 'fives', ico: '\uE08E', name: '5-A-SIDE', line: 'Pick your five. Mind the pies', n: '1-20', desc: 'Five a side in the cage, under the lights. Pick your five from the squad, play four minutes, argue about it. Nutmegs, signature moves, lunges you will regret. On your own (or in the Ronnie Cup), or everyone in the room at once with the squad filling the empty shirts.', stars: 2, who: 'The whole squad, five a side', place: 'cage' },      // (5-A-SIDE: js/fives/index.js)
    { id: 'salad', ico: '\uE08D', name: 'ROCKET LEAGUE', line: 'Car football. Boost, jump, score', n: '1-10', desc: 'Car football in a giant salad bowl. Everybody has their own car. Drive up the walls, boost, jump, flip, and put a very big ball in their goal. On your own with the squad driving, or five a side with your mates.', stars: 2, who: 'The whole squad, sixteen cars', place: 'bowl' },      // (ROCKET LEAGUE: js/salad/index.js)
    { id: 'nights', ico: '\uE07E', name: '5 NIGHTS', line: 'Don\'t let the bar staff in', desc: '5 NIGHTS AT THE OYSTERFLEET. You\'re the new night watch, set up where the DJ booth was, with a torch, a mask, twelve cameras and no doors. Ronnie, Lewis, Aidan O and Ben run off the mains now, and at night they wander. So do last year\'s. Last from twelve till six. Jump scares and loud noises.', stars: 3, who: 'Ronnie, Lewis, Aidan O, Ben', place: 'pub', alone: 1 },
    { id: 'trolley', ico: '\uE0B6', name: 'RACE A MATE', line: 'Three times round town, in your own car', n: '1-20', desc: 'Your car from ROCKET LEAGUE, just as you\'ve set it up, and a road to race it on: down the lane, through the wood, along the front, past the allotments, then in through Lidl\'s window and out of the doors. Three times. Slide the bends to fill the boost, bump everybody, and throw whatever food you drive over. On your own against seven of the squad, or everybody in the room.', stars: 2, who: 'The whole squad, in their own cars', place: 'shop' },      // (RACE A MATE: js/trolley/index.js)
    { id: 'roam', ico: '\uE07A', name: 'FREE ROAM', line: 'Look round. Nobody attacks', desc: 'Have a look round and explore. Everyone is here, but nobody attacks you. No timer.', stars: 0, who: 'Everyone (no attacks)' },
  ];
  // each place has its own games: Lidl is Supermarket Sweep, Lewis's is Ian's barbecue,
  // La Grande Portion is date night; the pub and the bedroom have the squad and the eat-off
  const PLACE_MODES = { pub: ['everyone', 'nights', 'runpub', 'imposter', 'boss', 'prophunt', 'snd', 'eatoff', 'roam'], bedroom: ['everyone', 'eatoff', 'roam'], shop: ['sweep', 'trolley', 'prophunt', 'snd', 'roam'], garden: ['bbq', 'boss', 'prophunt', 'snd', 'roam'], restaurant: ['date', 'roam'], cage: ['fives'], bowl: ['salad'], grid: ['roam'] };
  // Run the Pub's three nights: how busy, how patient, how big the tips
  const RP_DIFF = { runpub1: ['\uE084', 'QUIET NIGHT'], runpub: ['\uE017', 'FRIDAY NIGHT'], runpub3: ['\uE062', 'CUP FINAL'] };
  const IMP_MIN = { 1: 3, 2: 7 };      // (Imposter: the fewest players for that many imposters, one for every three: imposter.js impsFor)
  const GAME_IDS = ['everyone', 'runpub', 'runpub1', 'runpub3', 'sweep', 'bbq', 'date', 'bulkoff', 'bulkoff2', 'bulkoffr', 'imposter', 'imposter2', 'boss', 'bossme', 'prophunt', 'snd', 'gungame', 'fives', 'salad', 'trolley', 'nights', 'roam', 'roam0'];
  const cardOf = (id) => id === 'bossme' ? 'boss' : id === 'runpub1' || id === 'runpub3' ? 'runpub' : id === 'bulkoff' || id === 'bulkoff2' || id === 'bulkoffr' ? 'eatoff' : id === 'imposter2' ? 'imposter' : id === 'roam0' ? 'roam' : id === 'gungame' ? 'snd' : id;      // the eat-off card covers 1P and 2P
  const modeInfo = (id) => { const m = MODES.find(x => x.id === cardOf(id)); return id === 'bossme' ? { ...m, name: 'BOSS FIGHT · YOU\'RE THE BOSS', desc: 'You\'re the giant. Three of the squad have come to bring you down, and they\'ve brought food.' } : cardOf(id) === 'runpub' ? { ...m, name: 'RUN THE PUB · ' + RP_DIFF[id][1] } : id === 'bulkoff' ? { ...m, ico: '\uE00B', name: 'EAT-OFF · 1 PLAYER' } : id === 'bulkoff2' ? { ...m, ico: '\uE02C', name: 'EAT-OFF · 2 PLAYERS' } : id === 'bulkoffr' ? { ...m, ico: '\uE015', name: 'RANKED EAT-OFF', desc: 'Everyone in the room at once: 60 seconds, most eaten wins, and your online rating goes up or down.' } : id === 'imposter' ? { ...m, name: 'IMPOSTER · 1 IMPOSTER' } : /^imposter[234]$/.test(id) ? { ...m, name: `IMPOSTER · ${id.slice(8)} IMPOSTERS`, nv: `${IMP_MIN[id.slice(8)]}-20` } : id === 'roam' ? { ...m, name: 'FREE ROAM · WITH THE SQUAD' } : id === 'roam0' ? { ...m, ico: '\uE079', name: 'FREE ROAM · JUST YOU', desc: 'The place to yourself: no NPCs at all. Have a proper look round.' } : id === 'gungame' ? { ...m, ...GG_CARD } : m; };
  // GUN GAME (js/gungame.js): Search & Destroy's second game. The one of the two you can play on your own, so with nobody else about it's what that card is
  const GG_CARD = { ico: '\uE0B5', name: 'GUN GAME', line: 'Every kill: the next gun', desc: 'Everybody for themselves, on your own against the squad or everyone in the room. Every kill gives you the next gun: thirteen of them, then a ping pong bat. First to get through them all wins. Down? You are back in a couple of seconds, somewhere nobody can see. Get batted and you drop a gun.', who: '1-20 players, the squad fill empty places as bots' };
  const mpOn = () => !!(window.ronnieMP && window.ronnieMP.role);
  const gameChoices = (p) => PLACE_MODES[p].flatMap(c => c === 'runpub' ? ['runpub1', 'runpub', 'runpub3'] : c === 'eatoff' ? (mpOn() ? ['bulkoff', 'bulkoffr'] : ['bulkoff', 'bulkoff2']) : c === 'imposter' ? (mpOn() ? ['imposter', 'imposter2'] : []) : c === 'prophunt' ? (mpOn() ? ['prophunt'] : []) : c === 'boss' && !mpOn() ? ['boss', 'bossme'] : c === 'nights' && mpOn() ? [] : c === 'roam' ? ['roam', 'roam0'] : c === 'snd' ? ['snd', 'gungame'] : [c]);      // (BE THE BOSS on your own; in a room it's a room option)
  const SQUAD = [
    { n: 'Tommy', c: '#f0c040', a: '\uE059', t: 'The final ball', l: "I've been alive a WHOLE day longer than you, Ronnie." },
    { n: 'Chloe', c: '#c2185b', a: '\uE00F', t: 'Puts you on a diet', l: 'I made you a salad. You looked at it like it owed you money.' },
    { n: 'Lewis', c: '#d32f2f', a: '\uE08E', t: 'SIUUU like Ronaldo', l: 'Leg day, Ron? Every day\'s leg day for you, bro.' },
    { n: 'Harry', c: '#7a1f3d', a: '\uE028', t: 'His dating history', l: 'My longest relationship was eleven days. Twelve if you count the day she was telling everyone.' },
    { n: 'Aidan O', id: 'aidan', img: 'aidano', c: '#2e7d32', a: '\uE017', t: 'One more beer', l: 'Just the one, Ronnie. That\'s what I said in 2016 and I\'m still out.' },
    { n: 'Noah', c: '#1565c0', a: '\uE08F', t: 'The tackle', l: "I've tackled props, I've tackled locks, I've never tackled a man with his own moon." },
    { n: 'Oliver', c: '#ff9800', a: '\uE06F', t: 'Camera flash', l: 'Like, comment and subscribe, and pray for the bakery section.' },
    { n: 'Dylan', c: '#6a1b9a', a: '\uE06C', t: 'Sings you Oasis', l: 'Second album\'s the best, Ronnie, don\'t even start. DON\'T. START.' },
    { n: 'Connor', c: '#c8102e', a: '\uE089', t: 'Irish jig attack', l: "You'll never walk alone, Ronnie. Mostly because you can't fit through doors on your own." },
    { n: 'Ethan', c: '#febe10', a: '\uE03F', t: 'Pepsi Max attack', l: 'My nose can smell a pasty from three postcodes away, Ron.' },
    { n: 'Ian', c: '#6b8e23', a: '\uE09F', t: 'Healthy BBQ / fishing rod', l: 'Canvey Lake, Ronnie. Disgrace. I pulled out a whole sofa once. Nice sofa, actually.' },
    { n: 'Alfie', c: '#034694', a: '\uE088', t: 'The nutmeg', l: 'I started a back piece once. It\'s just a dragon\'s tail now. On its own.' },
    { n: 'Aidan W', img: 'aidanw', c: '#132257', a: '\uE01F', t: 'Tells you about his knee', l: 'The knee and Spurs. Both rebuilding. Neither finished. Mostly the knee.' },
    { n: 'Ben', c: '#2f6fd6', a: '\uE08C', t: 'Takes you to Turkey', l: 'Got my hairline done in Turkey, Ron. Let me take you.' },
    { n: 'Joe', c: '#00897b', a: '\uE07A', t: 'Shows you his worm', l: 'I do the best worm in Ireland, Ronnie. Nobody\'s checked. I have.' },
  ];
  const RONNIE_LINES = ['Pass us that burger.', 'Mmm. MMMM.', 'Is there any more?', 'Go on then. One more.', 'Is that a burger?', 'One more. Just one.', "I'm not hungry. I'm BORED.", 'UNLEASH THE MONSTER!', 'Who ate my pie? ...oh. Me.', 'Five a day? FIVE A DAY.', 'Chelsea, pies and MONSTER.'];
  const ok = (m, p) => PLACE_MODES[p].includes(m.id) && (!m.mp || mpOn()) && !(m.alone && mpOn());
  const PLACE_NAME = { restaurant: 'La Grande Portion', shop: 'Lidl', garden: "Lewis's House", pub: 'the Oysterfleet', bedroom: "Ronnie's bedroom", cage: 'the Cage', bowl: 'the Salad Bowl' };

  const q = new URLSearchParams(location.search);
  // (developer mode lasts while you're in the game it started, through any reload of it (an update): it ends back here)
  if (!q.get('go')) { try { sessionStorage.removeItem('rs_dev'); } catch (e) {} }
  // (2.31.350, the owner: "if you go out of the tab on iPhone when going into dev mode and come back in, it puts you in the same
  // map but just in free roam". Safari had put the page away and loaded it again from its address, which said the place and
  // free roam but not developer mode (that was only in the tab's storage, which a page Safari brings back can lose). Now the
  // address carries it too (&dev=1, the game's address: gameUrl below), honoured on a phone where the code was put in)
  else if (q.get('dev') === '1') { try { if (localStorage.getItem('rs_devok') === '1') sessionStorage.setItem('rs_dev', '1'); } catch (e) {} }
  // THE GAME'S ADDRESS (2.31.350): while a game's on (on your own) the address says where and what it is, so a page Safari
  // loads again (put away in the background, short of memory, a reload) comes straight back into that same place and game
  // (and developer mode), not the title or another game. In a room the room's own mark does it (markRoom: rs_inroom)
  const gameUrl = (pl, md) => { const u = new URL(location.pathname, location.href); u.searchParams.set('go', '1'); u.searchParams.set('place', pl); u.searchParams.set('mode', md);
    try { if (sessionStorage.getItem('rs_dev') === '1') u.searchParams.set('dev', '1'); } catch (e) {}
    for (const k of ['relay', 'x']) if (q.get(k)) u.searchParams.set(k, q.get(k));      // (a test room's own server, kept)
    // (and whatever else the page was opened with: ?q= (the picture's tier), ?boss=, ?arena=, ?wx=, ?npcs=... This address
    // is put up as the game starts, before the game's own scripts have read theirs: from 2.31.350 to 2.31.404 it dropped
    // them, so ?q= picked nothing (quality.js read an address without it). Not the menu's one-go ones (a room to join, the
    // dev test room, a pick) nor a reload's own (u, v); developer mode only as above)
    for (const [k, v] of q) if (!['lobby', 'join', 'pick', 'devmp', 'u', 'v', 'dev'].includes(k) && !u.searchParams.has(k)) u.searchParams.set(k, v);
    return u; };
  // (a test's own room server: the leaderboards use it too. Kept for this tab, so the game's own reloads (back to the lobby,
  // an update, REJOIN) stay on it and never reach the real server)
  try { if (q.get('relay')) sessionStorage.setItem('rs_relay', q.get('relay')); else if (sessionStorage.getItem('rs_relay')) window.__relay = sessionStorage.getItem('rs_relay'); } catch (e) {}
  if (q.get('relay')) window.__relay = q.get('relay');
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('rs_menu') || '{}'); } catch (e) {}
  // always start at the Oysterfleet; only ?go=1 quick-starts use the address's place/mode
  const quick = !!q.get('go');
  let place = (quick && q.get('place')) || 'pub', mode = (quick && q.get('mode')) || 'everyone';
  if (!ALLPLACES.some(p => p.id === place)) place = 'pub';
  if (!GAME_IDS.includes(mode)) mode = 'everyone';      // old links to Classic / Squad Intervention / Catch
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // settings cog (top corner of the title screen): shows the version you're playing
  // (one formatter for all of them: toLocaleString makes a new one each time, a third of the page's first stop, 2026-12-24)
  const dayAt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/London' });
  const when = (v) => { const w = (window.GAME_WHEN || {})[v]; return w ? dayAt.format(new Date(w + ':00Z')).replace(/ (am|pm)$/, '$1') : ''; };
  $('#set-version').textContent = 'v' + GAME_VERSION; $('#set-date-row').hidden = true;
  // the update notes are a file of their own that nobody's waiting for: asked for once the menus' pictures are in (lobbyui.js fetchPages), or as the settings open. If it can't be had, the next go asks again
  let notesIn = null; const gameNotes = window.gameNotes = () => notesIn || (notesIn = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './js/updates.js?v=' + GAME_VERSION; s.onload = ok; s.onerror = no; document.head.append(s); }).then(() => {
    const G = window.GAME_UPDATES, at = when(GAME_VERSION); $('#set-date').textContent = at; $('#set-date-row').hidden = !at;      // (no date, no row)
    $('#set-updates').innerHTML = G.map(([v, list]) => `<div class="upd"><b>v${v}${when(v) ? ` <i>${when(v)}</i>` : ''}</b><ul>${list.map(t => `<li>${t}</li>`).join('')}</ul></div>`).join('');
  }).catch(() => { notesIn = null; if (!$('#set-updates').children.length) $('#set-updates').textContent = 'No signal for the list. Open this again to have another go.'; }));
  // one list (the owner's pick, 2026-12-29), and three things that open over it in the same card: SOUND AND FEEL, WHAT'S NEW and DEVELOPER MODE (a row's
  // data-tab). It always opens on the list, with every switch read again (the pause menu or a tap on the FPS readout may have changed them)
  const SETS = { game: 'SETTINGS', sound: 'SOUND AND FEEL', about: 'WHAT\u2019S NEW', dev: 'DEVELOPER MODE' }; let setAt = 'game', setY = 0;
  const setSync = [], setTab = (k) => { const bd = $('#settings .set-body'), list = k === 'game'; if (setAt === 'game' && !list) setY = bd.scrollTop; setAt = k; $('#set-title').textContent = SETS[k]; $('#set-back').hidden = list; if (list) for (const f of setSync) f();
    for (const p of $$('#settings .set-pane')) p.hidden = p.id !== 'set-p-' + k; bd.scrollTop = list ? setY : 0; };
  $('#set-p-game').addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) setTab(t.dataset.tab); }); $('#set-back').addEventListener('click', () => setTab('game')); $('#set-ver').textContent = 'v' + GAME_VERSION;
  // (back a step: from one of those to the list, and from the list out)
  const setOpen = () => { gameNotes(); setY = 0; setTab('game'); $('#settings').hidden = false; }, setShut = () => { $('#settings').hidden = true; }, setBack = window.__setBack = () => { if (setAt === 'game') setShut(); else setTab('game'); };
  $('#cog').addEventListener('click', setOpen);
  $('#lb-open').addEventListener('click', () => { window.getJs('leaderboard.js').then(m => m.openBoards()).catch(() => {}); });
  // (the leaderboards or a FRIENDS box up over the title: body.m-modal hides the title under it (index.html). Watched at the
  // page's top level only (they're its children), not with a page-wide :has() in the style, which was a whole restyle of
  // the title every frame in Search & Destroy; leaderboard.js calls it too as its box starts to fade, 2.31.401)
  window.__menuModal = () => { const on = !!document.querySelector('body > #lb-modal:not(.bye), body > .frm'); if (document.body.classList.contains('m-modal') !== on) document.body.classList.toggle('m-modal', on); };
  try { new MutationObserver(window.__menuModal).observe(document.body, { childList: true }); } catch (e) {}
  $('#set-close').addEventListener('click', setShut);
  $('#set-x').addEventListener('click', setShut);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#settings').hidden) setBack(); });
  $('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') $('#settings').hidden = true; });      // (a tap outside the box closes it too)
  // (developer mode's map picker starts its free roam on this page: set where the game's started, below)
  let devStart = null, devWas = null;
  // developer mode is behind a code. A wrong guess just says so: never locked out (devices locked by the old rule are freed)
  { try { localStorage.removeItem('rs_dev_locked'); } catch (e) {}
    // SOUND & FEEL: the mix and the buzz (mixui.js)
    // (a switch: role="switch", aria-checked says if it's on)
    const sw = (el, on) => el.setAttribute('aria-checked', on ? 'true' : 'false');
    // FPS & PING: the pause menu's readout, from here too (main.js reads rs_stats2 as each game starts; it only shows in a game)
    { const sb = $('#set-stats'), on = () => { try { return localStorage.getItem('rs_stats2') === '1'; } catch (e) { return false; } }, lab = () => sw(sb, on());
      if (sb) { lab(); setSync.push(lab); sb.addEventListener('click', () => { try { localStorage.setItem('rs_stats2', on() ? '0' : '1'); } catch (e) {} lab(); }); } }
    // SOUND and VOICES: the two sliders that matter most, as switches (mixui.js sndOn). CONTROLS: how to play
    { const A = () => window.getJs('mixui.js'); for (const [id, k] of [['#set-sound', 'master'], ['#set-voices', 'voices']]) { const b = $(id), lab = () => A().then(M => sw(b, M.sndOn(k))).catch(() => {}); setSync.push(lab); b.addEventListener('click', () => A().then(M => { M.setSnd(k, !M.sndOn(k)); sw(b, M.sndOn(k)); }).catch(() => {})); }
      try { const m = JSON.parse(localStorage.getItem('rs_mix') || '{}'); sw($('#set-sound'), m.master !== 0); sw($('#set-voices'), m.voices !== 0); } catch (e) {} }
    $('#set-how').addEventListener('click', () => { setShut(); show('how'); });
    // SOUND: the sliders and the buzz (mixui.js, the pause menu's too), built fresh each time SETTINGS opens, so the page is
    // ready when you get to it
    const mixUp = async () => { const m = await window.getJs('mixui.js'); if (!document.getElementById('mixcss')) { const st = document.createElement('style'); st.id = 'mixcss'; st.textContent = m.MIX_CSS; document.head.appendChild(st); } m.buildMix($('#set-mix')); };
    setSync.push(() => { mixUp().catch(() => {}); });
    $('#set-mixbtn').addEventListener('click', () => { if (!$('#set-mix .mixui')) mixUp().catch(() => {}); });
    // DEV: the code box opens with the page (not again once the maps are showing)
    $('#set-dev').addEventListener('click', () => { if (!$('#dev-maps').hidden) return; $('#dev-code').hidden = false; $('#dev-msg').textContent = ''; const i = $('#dev-pin'); i.value = ''; setTimeout(() => i.focus(), 50); });
    const tryCode = () => { const v = $('#dev-pin').value.trim(); if (!v) return;
      if (v.toUpperCase() === 'FATTY') { try { localStorage.setItem('rs_devok', '1'); } catch (e) {} $('#dev-code').hidden = true; $('#dev-maps').hidden = false; $('#dev-msg').textContent = ''; blip(880, 0.06); try { $('#dev-pin').blur(); setTimeout(() => $('#dev-maps').scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); } catch (e) {} return; }
      $('#dev-msg').textContent = 'WRONG CODE. TRY AGAIN.'; $('#dev-pin').value = ''; };
    // ...then which map to test on (the Oysterfleet, any of the others, or the empty test grid)
    $('#dev-maps').innerHTML = '<div class="dv-maps-h">&gt;_ CHOOSE A MAP</div>' + [['grid', '\uE055', 'TEST GRID'], ['pub', '\uE017', 'OYSTERFLEET'], ['garden', '\uE029', "LEWIS'S HOUSE"], ['shop', '\uE00C', 'LIDL'], ['restaurant', '\uE02A', 'LA GRANDE PORTION'], ['bedroom', '\uE02B', 'BEDROOM'], ['cage', '\uE08E', 'THE CAGE (5-A-SIDE)'], ['bowl', '\uE08D', 'THE SALAD BOWL (CARS)']]
      .map(([id, ic, nm]) => `<button data-map="${id}"><b>${ic}</b>${nm}</button>`).join('');
    // (2.31.341, the owner on his iPhone: "sometimes going into developer mode freezes for a second and refreshes the page".
    // It did: picking a map loaded the whole page again (?go=1&place=..&mode=roam). Now it starts here like any other game,
    // behind the loading screen, nothing reloaded: devStart in the start-the-game block below. The address is only the
    // fallback if that isn't there)
    $('#dev-maps').addEventListener('click', (e) => { const b = e.target.closest('[data-map]'); if (!b) return; try { sessionStorage.setItem('rs_dev', '1'); } catch (er) {}
      if (devStart && devStart(b.dataset.map)) return;
      window.__noNavCount = (window.__noNavCount || 0) + 1; location.href = location.pathname + '?go=1&place=' + b.dataset.map + '&mode=roam'; });
    $('#dev-go').addEventListener('click', tryCode); $('#dev-pin').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryCode(); }); }
  $('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') $('#settings').hidden = true; });
  const start = $('#start');

  // ---------------------------------------------------------------- little sounds + buzz
  let AUD = null; window.getJs('audio.js').then(m => { AUD = m; }).catch(() => {});
  // (menu clicks never sound the same twice running: the pitch moves a few percent either way and the waveform changes)
  const BLIPS = [['square', 1], ['triangle', 1.6], ['sine', 1.8], ['sawtooth', 0.7]]; let lastBlip = { w: '', k: 1 }; window.__blipLog = [];
  function blip(f = 660, d = 0.08, type = 'square', vol = 0.06) {
    if (type === 'square') { const w = BLIPS.filter(b => b[0] !== lastBlip.w), pick = w[Math.floor(Math.random() * w.length)]; let k; do { k = 0.92 + Math.random() * 0.16; } while (Math.abs(k - lastBlip.k) < 0.02);
      lastBlip = { w: pick[0], k }; type = pick[0]; f *= k; vol *= pick[0] === 'sawtooth' ? 0.7 : 1; window.__blipLog.push([type, Math.round(f * 100) / 100]); if (window.__blipLog.length > 50) window.__blipLog.shift(); }
    // ONE SOUND SYSTEM (2.31.258): the clicks go through the game's own sound (audio.js, on the effects slider). They used to
    // have a sound context of their own, made as the page loaded and kept alive into the game: an iPhone with two at once
    // could leave the game's silent. Nothing before the first tap (a browser won't play it)
    try {
      const untapped = navigator.userActivation && !navigator.userActivation.hasBeenActive;
      if (AUD && !untapped) { AUD.initAudio(); const main = AUD.fxOut(), c = main && main.ctx;
        if (c) { if (c.state !== 'running') c.resume().catch(() => {});
          const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, c.currentTime); o.frequency.exponentialRampToValueAtTime(f * 1.5, c.currentTime + d);
          g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d + 0.05);
          o.connect(g); g.connect(main.out); o.start(); o.stop(c.currentTime + d + 0.06);
          o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) {} }; } }
    } catch (e) {}
    try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(8); } catch (e) {}      // (only once they've touched the page: before that the browser refuses, and says so)
  }
  // the home screen's eating sounds are the game's own recordings (the recording set bite_home is 4 real bites, a different one each time with a
  // slight pitch change; 'bleurgh' for the bad snack (no gulp: the owner took the swallow sound out)), through the sound mix. The old beeps are only the fallback
  // for a browser that can't play them.
  const homeSfx = (name, rec, vol, fall) => (navigator.userActivation && !navigator.userActivation.hasBeenActive ? Promise.reject() : window.getJs('audio.js')).then(A => { A.initAudio(); const c = A.audioCtx(); if (!c || c.state !== 'running') { try { fall(); } catch (e) {} if (c) c.resume().catch(() => {}); return; } A.sfx(name, null, vol, rec); try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(8); } catch (e) {} }).catch(() => { try { fall(); } catch (e) {} });
  const chompSfx = () => { window.__homeSfx = (window.__homeSfx || []).concat('bite_home'); homeSfx('chomp', 'bite_home', 0.8, () => { blip(180, 0.07, 'sawtooth', 0.08); setTimeout(() => blip(140, 0.06, 'sawtooth', 0.07), 90); }); };
  // a drink (the can): a gulp each swallow as the can tips back, then an "ahh" (the game's own synthesised gulp and ahh in audio.js; food's swallow stays silent)
  const drinkSfx = (n) => { window.__homeSfx = (window.__homeSfx || []).concat(n); homeSfx(n, null, n === 'ahh' ? 0.6 : 0.85, () => blip(n === 'ahh' ? 300 : 120, 0.1, 'sine', 0.07)); };
  const bleurghSfx = () => { window.__homeSfx = (window.__homeSfx || []).concat('bleurgh'); homeSfx('bleurgh', null, 0.8, () => blip(110, 0.2, 'sawtooth', 0.06)); };

  // ---------------------------------------------------------------- scrolling on phones
  // Some phones don't scroll a menu page (the character list) when you drag it. If a drag doesn't move the page by
  // itself, move it ourselves.
  { let last = null, y0 = 0, sy0 = 0, scr = null, manual = false;
    start.addEventListener('touchstart', (e) => { if (e.touches.length !== 1) { last = null; return; } scr = e.target.closest('.screen'); if (scr && !/auto|scroll/.test(getComputedStyle(scr).overflowY)) scr = null;      // (a page that isn't meant to scroll, the title: never moved by hand)
      last = y0 = e.touches[0].clientY; sy0 = scr ? scr.scrollTop : 0; manual = false; }, { passive: true });
    start.addEventListener('touchmove', (e) => { if (last === null || !scr || e.touches.length !== 1) return; const y = e.touches[0].clientY, dy = last - y; last = y;
      if (!manual && Math.abs(y - y0) > 24 && scr.scrollTop === sy0 && scr.scrollHeight > scr.clientHeight + 4) manual = true;      // (it's not scrolling by itself)
      if (manual) scr.scrollTop += dy; }, { passive: true });
    start.addEventListener('touchend', () => { last = null; }, { passive: true }); }

  // ---------------------------------------------------------------- screens
  let current = 'title'; if (/^starting/.test(window.__crashStep || '')) window.__crashStep = 'menu: title';
  function heroAgain() { if (!window.ronnieHero && window.__heroStart && !start.classList.contains('gone')) { try { window.__heroStart(); } catch (e) { console.warn('hero', e); } } }
  // THE LOADING SCREEN'S PICTURE, READY BEFORE IT'S WANTED (js/loadink.js): the map picked on the pickers (a guest in a room: the one the
  // host's picking) fetched and decoded; every map's file fetched quietly on the title and in the lobby. In a room the host says what they've picked (mapis)
  const getPic = () => { try { const L = window.LoadInk, room = !!(mp.net && mp.net.connected), boss = room && mp.net.host; if (!L) return; if (current === 'title' || current === 'room' || current === 'mp') L.ahead(current === 'title' ? 1500 : 400);
    const p = room && !boss ? mp.hostPlace : current === 'title' || current === 'mp' ? null : place; if (p) L.warm(p, 150); if (boss && current !== 'title') tellPlace(); } catch (e) { console.warn('loading picture', e); } };
  const tellPlace = (to) => { const n = mp.net; if (!n || !n.host || !n.connected || (!to && mp.toldPlace === place)) return; if (!to) mp.toldPlace = place; n.send({ t: 'mapis', ...(to ? { to } : {}), place }); };
  function show(id, dir = 1) {
    window.__crashStep = 'menu: ' + id; window.__crashBeat && window.__crashBeat();
    if (id === 'mode' && PLACE_MODES[place].length === 1) { mode = gameChoices(place)[0]; id = dir > 0 ? 'ready' : 'place'; }   // only one game here
    const from = $(`.screen[data-s="${current}"]`), to = $(`.screen[data-s="${id}"]`);
    if (!to || id === current) return;
    from.classList.remove('on'); from.classList.add(dir > 0 ? 'out-left' : 'out-right');
    to.classList.remove('out-left', 'out-right'); to.classList.add(dir > 0 ? 'in-right' : 'in-left');
    void to.offsetWidth; to.classList.add('on'); to.classList.remove('in-right', 'in-left');
    setTimeout(() => from.classList.remove('out-left', 'out-right'), 450);
    current = id; start.scrollTop = 0;
    window.dispatchEvent(new Event('rs-screen'));      // (the notifications bell shows on the title page only: friends.js)
    if (window.ronnieHero) { if (id === 'title') window.ronnieHero.resume(); else window.ronnieHero.pause(); }   // only draw him when he's on screen
    if (id === 'title') heroAgain();      // (back on the title after a game: he's made again, index.html __heroStart)
    $$('.dots i').forEach((d, i) => d.classList.toggle('on', ['place', 'mode', 'ready'].indexOf(id) === i));
    $('.dots').classList.toggle('hide', id !== 'ready');   // (not on the pickers: the map picker has its own counter)
    if (id === 'mode') { drawModes(); window.RSLocks.refresh(); }
    getPic();
    if (id === 'ready') { drawReady(); goGate(); }
    if (id === 'place' || id === 'mode') artKick();      // (the picked card's picture moves again)
    blip(520, 0.06);
    start.classList.toggle('t-title', id === 'title'); titleTune();
  }
  // THE TITLE'S TUNE (audio.js titleMusic): from the first tap (a browser only lets sound start from one), through every
  // menu after the title (the pickers, the lobby, the loading screen and the poster) until the game itself starts, when it
  // fades into the game's own sound (main.js startOnce; the owner, 2026-12-06: it used to stop the moment you pressed
  // PLAY). Never in a headset. Back to the menu (a new page), it starts again with the first tap
  // (audio.js is fetched as the page opens, so the first tap itself starts the sound. Fetched after it, an iPhone no longer counted
  // that tap, and the menus were silent until the next one)
  let tuneOK = false, AU = null; const auP = window.getJs('audio.js').then(A => (AU = A), () => null);
  const titleTune = () => { if (!tuneOK) return; const on = !window.__gameOn && !document.body.classList.contains('hero-vr'), go = (A) => { if (!A) return; if (on) A.initAudio(); A.titleMusic(on); };
    if (AU) try { go(AU); } catch (e) {} else auP.then(A => A || window.getJs('audio.js')).then(go).catch(() => {}); };
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, (e) => { if (!e.isTrusted) return; const c = tuneOK && AU && AU.audioCtx(); if (!tuneOK || (AU && !c)) { tuneOK = true; titleTune(); } }, { capture: true, passive: true });      // (capture: a tap that something on the page keeps to itself still counts)
  window.__titleTune = titleTune;
  // PLAY: squashes under your thumb, with a crunch and a buzz (the game's own sound and haptics: audio.js sfx)
  { const pb = $('.playbtn'), up = () => setTimeout(() => pb.classList.remove('press'), 90);
    pb.addEventListener('pointerdown', () => { pb.classList.add('press');
      window.getJs('audio.js').then(A => { A.initAudio(); const c = A.audioCtx(); if (c && c.state !== 'running') c.resume().then(() => A.sfx('crunch', null, 0.9)).catch(() => {}); else A.sfx('crunch', null, 0.9); }).catch(() => {}); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) pb.addEventListener(ev, up); }
  start.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    show(b.dataset.go, b.dataset.back ? -1 : 1);
  });

  // ---------------------------------------------------------------- TITLE: bouncing letters, Ronnie, catch-the-food
  $$('.bounce').forEach(el => { el.innerHTML = [...el.textContent].map((ch, i) => ch === ' ' ? ' ' : `<span data-c="${ch}" style="--d:${i * 0.07}s">${ch}</span>`).join(''); });
  const say = $('#ronnie-says');      // (the old flat drawing of Ronnie is gone, the owner 2026-12-04: only the 3D one)
  let sayT = 0;
  // ---- RONNIE'S MOOD (the home screen). Tapping him gets him to talk, in his real voice (pre-made clips: ronnielines.js 'home.*',
  // voices.js voiceLine). He finishes a line before a tap can start another (a tap while he's talking only nudges him). Every tap,
  // talking or not, winds him up: stage 0 cheerful, 1 miffed, 2 annoyed, 3 furious (his face goes red and shakes, the bubble and the
  // lines get angrier), and he calms down again as the taps stop. Not fed for a while: hangry. Fed: happy; bad food: spat out.
  const HM = window.__homeRonnie = { score: 0, stage: 0, talkUntil: 0, lastTouch: performance.now(), lastFeed: performance.now(), lastHangry: 0, hangry: false, hint: null, log: [], fed: 0 };
  const FALLBACK = { 'home.tap0': ['Pass us that burger.', 'Mmm. MMMM.', 'Is there any more?'], 'home.tap1': ['Oi. Hands off the face, mate.'], 'home.tap2': ['Right, that\'s enough of that now.'], 'home.tap3': ['OI! WHAT DID I JUST SAY?!'], 'home.calm': ['Fine. I\'m calm.'], 'home.hangry': ['Oi. Is anyone going to feed me, or what?'], 'home.happy': ['Lovely. Now THAT\'S service.'], 'home.spit': ['BLEURGH! Is that broccoli?!'] };
  let LINES = null, VOICES = null;
  Promise.all([window.getJs('ronnielines.js'), window.getJs('voices.js')]).then(([L, V]) => { LINES = L.RONNIE_LINES; VOICES = V; }).catch(() => {});
  // (the title page is the one on show AND nothing's up over it: SETTINGS, the leaderboards, friends and its bell's list
  // are boxes over this page, not pages of their own, so "current" alone said yes under them (FEED RONNIE came up over the
  // settings, the owner 2026-12-08). js/uistate.js knows what's up)
  const titleOn = () => current === 'title' && !start.classList.contains('gone') && !document.hidden && (!window.RSUI || window.RSUI.is('title'));
  const talking = () => performance.now() < HM.talkUntil;
  const stageOf = (sc) => sc < 3 ? 0 : sc < 5 ? 1 : sc < 7 ? 2 : 3;
  const setStage = () => { const st = stageOf(HM.score); if (st !== HM.stage) { HM.stage = st; say.dataset.stage = st; } if (window.ronnieHero && window.ronnieHero.mood) window.ronnieHero.mood(HM.stage, HM.hangry ? 1 : 0); return HM.stage; };
  const lastOf = {};
  function speak(key) {
    const list = (LINES && LINES[key]) || FALLBACK[key]; if (!list || !list.length) return;
    let text; do { text = list[Math.floor(Math.random() * list.length)]; } while (list.length > 1 && text === lastOf[key]); lastOf[key] = text;
    HM.talkUntil = performance.now() + 6000;      // (provisional: until the clip says how long it is)
    const show = (secs) => { const ms = Math.max(1700, (secs ? secs * 1000 + 350 : 1100 + text.length * 55)); HM.talkUntil = performance.now() + ms;
      say.textContent = text; say.dataset.stage = HM.stage; say.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove('on'), ms);
      if (window.ronnieHero) window.ronnieHero.talk(ms / 1000); HM.log.push({ key, text, stage: HM.stage, t: Math.round(performance.now()) }); if (HM.log.length > 60) HM.log.shift(); };
    const tapped = !navigator.userActivation || navigator.userActivation.hasBeenActive;      // (before the first tap there's no sound to start: he's shown, silently)
    window.getJs('audio.js').then(A => { if (!tapped) return null; A.initAudio(); const c = A.audioCtx(); return c && c.state !== 'running' ? c.resume().catch(() => {}) : null; }).catch(() => {}).then(() => {
      let spoke = false; try { spoke = !!(VOICES && VOICES.voiceLine('ronnie', text, null, { key: 'ronnie-home', pri: 3, vol: 1, onStart: show, onCut: () => { HM.talkUntil = 0; say.classList.remove('on'); } })); } catch (e) {}
      if (!spoke) show(0); });
  }
  const nudge = () => { const hb = $('.herobox'); if (!hb) return; hb.classList.remove('nudge'); void hb.offsetWidth; hb.classList.add('nudge'); };
  const ronnieSay = () => {
    if (window.homeFun) window.homeFun.wake();      // (a tap wakes him up)
    HM.lastTouch = performance.now(); HM.score = Math.min(12, HM.score + 1); setStage();
    if (talking()) { nudge(); return say.textContent; }      // (he finishes his line first)
    speak('home.tap' + HM.stage);
    return say.textContent;
  };
  window.ronnieSay = ronnieSay;
  // the ticks: the temper cools, hangry after a while unfed, the calm-down line
  setInterval(() => {
    if (!titleOn()) return; const now = performance.now(), was = HM.stage;
    if (HM.score > 0) HM.score = Math.max(0, HM.score - 0.1); setStage();
    if (was >= 2 && HM.stage === 0 && !talking()) speak('home.calm');
    if (now - HM.lastFeed > 25000 && now - HM.lastHangry > 22000 && !talking() && !HM.asleep) { HM.lastHangry = now; HM.hangry = true; setStage(); speak('home.hangry'); }
    if (!HM.hint && !HM.asleep && now - HM.lastTouch > 8000) showHint();
  }, 250);
  // FEEDING: food comes in by being dragged or flicked onto his mouth (nothing flies in by itself)
  // (the 3D food round him is what he's fed with: ronnieHero.js turns a dragged or flicked piece into his bite and calls these)
  window.__homeFeed = (type, bad) => fed(type, bad);
  window.menuFed = (type) => fed(type, false); window.menuSpit = () => fed('broccoli', true); window.menuTouch = () => { HM.lastTouch = performance.now(); window.homeFun && window.homeFun.wake(); };
  function fed(type, bad) {
    const now = performance.now(); HM.lastTouch = now; HM.lastFeed = now; HM.hangry = false;
    if (bad) { HM.score = Math.min(12, HM.score + 1); setStage(); bleurghSfx(); window.homeFun && window.homeFun.spat(); const r = $('.herobox').getBoundingClientRect(); pop(r.left + r.width / 2, r.top + r.height * 0.7, 'BLEURGH!', '#7cff6a'); if (!talking()) speak('home.spit'); return 'spit'; }
    HM.fed++; HM.score = Math.max(0, HM.score - 2); setStage(); window.homeFun && window.homeFun.fed(type);
    if (!talking() && (HM.fed % 3 === 1 || Math.random() < 0.25)) setTimeout(() => { if (!talking()) speak('home.happy'); }, 900);
    return 'ate';
  }
  // the hint: nothing touched for ~8s: one falling food glows, with a small FEED RONNIE tag that goes after a few seconds
  const avoid = () => [$('.herobox') && (() => { const r = $('.herobox').getBoundingClientRect(); return { left: r.left + r.width * 0.3, right: r.left + r.width * 0.7, top: r.top, bottom: r.top + r.height * 0.9 }; })(), ...['#logo', '#cog', '#lb-open', '.playbtn', '#start .tagline', '#devrow', '.smallrow', '#ronnie-says.on'].map(q => { const e = document.querySelector(q); return e && e.offsetParent !== null ? e.getBoundingClientRect() : null; })].filter(Boolean);
  const hit = (a, b, pad = 3) => a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad;
  function showHint() {
    const H = window.ronnieHero; if (!titleOn() || HM.hint || !H || !H.hintFood || !H.hintFood(true)) return; HM.lastTouch = performance.now();
    const tag = document.createElement('div'); tag.id = 'feed-hint'; tag.textContent = 'FEED RONNIE'; tag.setAttribute('aria-hidden', 'true'); document.body.appendChild(tag);
    const end = () => { tag.remove(); if (HM.hint && HM.hint.tag === tag) HM.hint = null; H.hintFood(false); };
    HM.hint = { tag, t0: performance.now(), shown: 0, end }; HM.hintCount = (HM.hintCount || 0) + 1;
    const step = () => { const h = HM.hint; if (!h || h.tag !== tag) return tag.remove();
      if (performance.now() - h.t0 > 3600 || !titleOn() || H.busy) return end();
      const p = H.hintScreen(); if (!p) return end(); const tw = tag.offsetWidth, th = tag.offsetHeight, av = avoid();
      let ok = false; for (const [cx, cy] of [[p.x - tw / 2, p.y + p.r + 4], [p.x - tw / 2, p.y - p.r - th - 4]]) { const x = Math.max(4, Math.min(innerWidth - tw - 4, cx)), box = { left: x, right: x + tw, top: cy, bottom: cy + th };
        if (cy > 4 && cy + th < innerHeight - 4 && !av.some(a => hit(a, box))) { tag.style.left = x + 'px'; tag.style.top = cy + 'px'; ok = true; break; } }
      tag.classList.toggle('on', ok); if (ok) h.shown = performance.now(); HM.hintVisible = ok;
      requestAnimationFrame(step); };
    requestAnimationFrame(step); setTimeout(() => { if (HM.hint && HM.hint.tag === tag) end(); }, 4000);
  }
  // (anything coming up over the title, or another page: the hint goes that moment, not a frame later. Back on the title
  // with nothing over it, the idle wait starts again: no stale FEED RONNIE or hangry line straight away)
  if (window.RSUI) window.RSUI.on((now, was) => {
    if (now.state !== 'title') { if (HM.hint && HM.hint.end) HM.hint.end(); return; }
    if (was.state !== 'title') { const t = performance.now(); HM.lastTouch = t; HM.lastFeed = Math.max(HM.lastFeed, t - 15000); }
  });
  // the loading screen goes once 3D Ronnie is ready (or after 12s, or straight away when skipping the menu)
  const boot = $('#boot');
  window.bootDone = () => { if (boot && !boot.classList.contains('done')) { boot.classList.add('done'); setTimeout(() => boot.remove(), 400); logoIn(); window.dispatchEvent(new Event('rs-screen')); getPic(); } };      // (the bell may show now: not over the first load)
  // the logo drops in with a bounce, then a bite comes out of the O (crumbs and a chomp); then a wobble and a shine now and then (CSS)
  const logoIn = () => { const lg = $('#logo'); if (!lg || lg.classList.contains('in')) return; lg.classList.add('in');
    setTimeout(() => { lg.classList.add('bit'); if (current !== 'title' || start.classList.contains('gone')) return; chompSfx();
      if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) crumbs(lg.querySelector('.l1 span:nth-child(2)'), 0.8, 0.25); }, 1150); };
  setTimeout(window.bootDone, 12000);
  // the 3D Ronnie never turned up (no WebGL, three.js didn't load)? show the drawing instead
  setTimeout(() => { const hb = $('.herobox'); if (hb && !hb.classList.contains('three')) hb.classList.add('nothree'); }, 15000);
  window.menuSfx = (n, k) => { if (n === 'chomp') chompSfx(); else if (n === 'gulp' && k === 'can') drinkSfx('gulp');      // (a food's swallow stays silent; only the can's glugs sound)
  else if (n === 'ahh') drinkSfx('ahh'); else if (n === 'pop') blip(620, 0.06); };
  window.menuNom = () => { const r = $('.herobox').getBoundingClientRect(); pop(r.left + r.width / 2, r.top + r.height * 0.55, ['NOM!', 'MUNCH!', 'GULP!', 'YUM!'][Math.floor(Math.random() * 4)], '#ffd400'); };
  function crumbs(el, fx = 0.55, fy = 0.62) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const c = document.createElement('i'); c.className = 'crumb';
      c.style.left = (r.left + r.width * fx) + 'px'; c.style.top = (r.top + r.height * fy) + 'px';
      c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); c.style.setProperty('--dy', (Math.random() * -120 - 20) + 'px');
      c.style.background = ['#e0a04a', '#5a2e14', '#4caf3c', '#ffc21a'][i % 4];
      document.body.appendChild(c); setTimeout(() => c.remove(), 700);
    }
  }
  // raining food you can catch (tap it): a little score in the corner
  const rain = $('#rain'), FOOD = ['\uE000', '\uE033', '\uE036', '\uE034', '\uE014', '\uE03F', '\uE035', '\uE03E', '\uE037', '\uE03C'];
  let caught = 0, best = 0; try { best = +localStorage.getItem('rs_snackbest') || 0; } catch (e) {}
  const drawScore = () => {};
  // the words on the title (the tagline, the devices line) have no card behind them: the falling food fades out as it
  // passes over them, so it never sits on the text
  let maskKey = '';
  const maskRain = () => { const bands = [...document.querySelectorAll('#logo, #start .tagline, #devrow, #start .screen.on :is(h2, .sub)')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()).filter(r => r.height > 2).map(r => [Math.round(r.top - 10), Math.round(r.bottom + 10)]).sort((a, b) => a[0] - b[0]);
    const key = bands.join(';'); if (key === maskKey) return; maskKey = key;
    const st = ['#000 0px']; for (const [a, b] of bands) st.push(`#000 ${a - 14}px`, `transparent ${a}px`, `transparent ${b}px`, `#000 ${b + 14}px`);
    const m = bands.length ? `linear-gradient(to bottom, ${st.join(', ')})` : 'none'; rain.style.maskImage = m; rain.style.webkitMaskImage = m; };
  addEventListener('resize', () => { maskKey = ''; maskRain(); });
  // THE FALLING FOOD IS DECORATION (the owner): flat pictures that rain down behind everything. They take no touches at all
  // (pointer-events none in the CSS), so they never block a tap or a grab meant for something else. Only the 3D food round Ronnie is
  // grabbable (ronnieHero.js).
  function drop() {
    if (start.classList.contains('gone') || document.hidden || getComputedStyle(rain).display === 'none') return null;      // (nothing piles up while it can't fall)
    maskRain();
    const s = document.createElement('span'), f = FOOD[Math.floor(Math.random() * FOOD.length)];
    s.textContent = f; s.style.left = (4 + Math.random() * 88) + '%';
    const dur = 5 + Math.random() * 5;
    // (each piece falls by the Web Animations API, in pixels from above the top to below the bottom, and goes when it lands:
    // a CSS animation in vh could stall or be cut to nothing by a reduce-motion rule, leaving the food bunched along the top)
    rain.appendChild(s); const H = innerHeight + 140, spin = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 360);
    const an = s.animate([{ transform: 'translateY(0) rotate(0deg)' }, { transform: `translateY(${H}px) rotate(${spin}deg)` }], { duration: dur * 1000, easing: 'linear', fill: 'forwards' });
    an.onfinish = () => s.remove(); setTimeout(() => s.remove(), dur * 1000 + 500);
    return s;
  }
  window.__homeDrop = () => drop();      // (the tests)
  for (let i = 0; i < 6; i++) setTimeout(() => drop(), i * 400);
  setInterval(() => drop(), 900);
  setInterval(() => { if (performance.now() < (HM.rainUntil || 0) && rain.children.length < 90) { drop(); drop(); } }, 120);      // (shaken: it rains harder for a few seconds)
  window.__homeRain = (ms) => { HM.rainUntil = performance.now() + ms; };
  function pop(x, y, txt, color) { const p = document.createElement('b'); p.className = 'popword'; p.textContent = txt; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.color = color; document.body.appendChild(p); setTimeout(() => p.remove(), 900); }

  // ---------------------------------------------------------------- the pictures on the place and game cards (howto.js draws them)
  // A picked card's picture moves gently; a tapped one plays its burst. One loop for them all, only while they're on screen
  // (a picture that's finished its burst bumps data-v, so the headset's panel takes a fresh picture of the page)
  const ARTS = new Set(); let artRaf = 0, artLast = 0;
  const artDraw = (a, now) => { let p = 0; if (a.tap) { p = (now - a.tap) / 1100; if (p >= 1) { a.tap = 0; p = 0; a.cv.dataset.v = (+a.cv.dataset.v || 0) + 1; } }
    const sel = a.sel(); if (sel && !a.on) a.t0 = now; a.on = sel;      // (a game's picture is still until picked, then moves on from that same still)
    if (window.__howto && window.__howto.drawArt) window.__howto.drawArt(a.cv, a.kind, a.id, { t: a.kind === 'mode' ? (sel ? 1 + (now - a.t0) / 1000 : 1) : now / 1000 + a.seed, k: a.tap ? Math.sin(p * Math.PI) : 0, p, sel, v: a.v && a.v() }); };
  function artLoop(now) { artRaf = 0; if (now - artLast < 32) { artRaf = requestAnimationFrame(artLoop); return; } artLast = now; let live = false;
    for (const a of ARTS) { if (!a.cv.isConnected) { ARTS.delete(a); continue; } if (!(a.tap || a.sel()) || !a.cv.getClientRects().length || a.cv.closest('.screen:not(.on), #start.gone')) continue; live = true; artDraw(a, now); }
    if (live) artRaf = requestAnimationFrame(artLoop); }
  const artKick = () => { if (!artRaf) artRaf = requestAnimationFrame(artLoop); };
  const artAdd = (cv, kind, id, sel, v) => { const a = cv.__art = { cv, kind, id, sel, v, tap: 0, seed: (ARTS.size * 2.3) % 9 }; ARTS.add(a); artDraw(a, performance.now()); };
  const artTap = (cv) => { const a = cv && cv.__art; if (a) { a.tap = performance.now(); artKick(); } };
  // (while a match is on (inkfolk.js rest), only one you can see: drawing the hidden ones asked for everybody's sheet again, ~80MB. They're drawn after it)
  const artDue = (a) => a.cv.isConnected && !(window.InkFolk && window.InkFolk.resting && !a.cv.getClientRects().length);
  window.addEventListener('inkfolk', () => { const now = performance.now(); for (const a of ARTS) if (!a.cv.__ink && artDue(a)) artDraw(a, now); const r = document.querySelector('#ready-mode canvas'); if (r && !r.__ink && artDue({ cv: r })) window.__howto.drawArt(r, 'mode', cardOf(mode), { t: 1, v: mode }); });      // (a squad member's sprite sheet arrived: draw them in, wherever somebody was missing)
  window.addEventListener('placecard', (e) => { const now = performance.now(); for (const a of ARTS) if ((a.kind === 'place' ? a.id === e.detail : a.id === 'roam' && e.detail === 'pub') && artDue(a)) { artDraw(a, now); a.cv.dataset.v = (+a.cv.dataset.v || 0) + 1; } if (window.__mapThumbs) window.__mapThumbs(); const r = document.querySelector('#ready-place canvas'); if (r && place === e.detail) window.__howto.drawArt(r, 'place', place, {}); });      // (a place's picture arrived)
  const artRedraw = (cv) => { const a = cv && cv.__art; if (a) artDraw(a, performance.now()); };

  // ---------------------------------------------------------------- shared by the two pickers
  // swipe or mouse-drag sideways on el: onMove(dx) while the finger drags, onEnd(step) when it lets go (step -1, 0 or 1: a drag
  // past 50px or a quick flick); the click that ends a drag is swallowed, so it doesn't also tap what's under it
  function swiper(el, onMove, onEnd) {
    let st = null, swallow = 0;
    el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; });
    el.addEventListener('pointermove', (e) => { if (!st || st.id !== e.pointerId) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { st.moved = true; el.classList.add('drag'); try { el.setPointerCapture(e.pointerId); } catch (x) {} }
      if (st.moved) onMove(dx); });
    const end = (e) => { if (!st || st.id !== e.pointerId) return; const s = st; st = null; el.classList.remove('drag'); if (!s.moved) return;
      swallow = performance.now(); const dx = e.type === 'pointercancel' ? 0 : e.clientX - s.x, quick = performance.now() - s.t < 350 && Math.abs(dx) > 24;
      onEnd(Math.abs(dx) > 50 || quick ? (dx < 0 ? 1 : -1) : 0); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', (e) => { if (performance.now() - swallow < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  // the keyboard's left / right arrows while el is on screen (not while typing)
  const onArrows = (el, f) => addEventListener('keydown', (e) => { if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !el.getClientRects().length || el.closest('.screen:not(.on), #start.gone, #pause:not(.on)') || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    e.preventDefault(); f(e.key === 'ArrowLeft' ? -1 : 1); });
  // the pickers' words without the decorative emoji (the owner: fewer emojis)
  const plain = (s) => String(s || '').replace(/\p{Extended_Pictographic}|\p{Co}|\u{FE0F}|\u{200D}|\u{20E3}/gu, '').replace(/\s{2,}/g, ' ').trim();

  // ---------------------------------------------------------------- THE GAME PICKER (the owner's pick, 2.31.100: G1 V2): a 4:3
  // picture card a game (its variants grouped under it), two across (more on a wide screen), each with its one-liner; the
  // pictures are still until a card's tapped, and then only the picked game's moves. Under the cards, a panel: "<game> at
  // <place>", what it is, how many it's for, and that game's own choices (how busy, how many players, the bots...), just above
  // NEXT. The title menu and the pause menu's GAME MODE both use it, the headset's panel too (it's the same page). Picking only
  // changes classes and the panel's words in place: the cards are built once for a place and never rebuilt by a pick
  const VARIANTS = {
    runpub: () => ({ q: 'HOW BUSY IS IT?', o: [['runpub1', 'moon', 'QUIET NIGHT', 'Easy: a few regulars'], ['runpub', 'pint', 'FRIDAY NIGHT', 'The normal shift'], ['runpub3', 'flame', 'CUP FINAL', 'Hard: rammed, big tips']] }),
    eatoff: (room) => room ? { q: 'FOR FUN OR RANKED?', o: [['bulkoff', 'multi', 'EVERYONE', 'Just for fun'], ['bulkoffr', 'medal', 'RANKED', 'Your rating goes up or down']] }
      : { q: 'HOW MANY PLAYERS?', o: [['bulkoff', 'solo', '1 PLAYER', 'Beat your best'], ['bulkoff2', 'multi', '2 PLAYERS', 'Pass the phone']] },
    imposter: () => ({ q: 'HOW MANY IMPOSTERS?', o: [['imposter', 'knife', '1 IMPOSTER', '3+ players'], ['imposter2', 'knife', '2 IMPOSTERS', IMP_MIN[2] + '+ players']] }),      // (2.31.345: two at most, the owner's cap; imposter.js impsFor caps it by the room)
    boss: (room) => room ? null : { q: "WHO'S THE GIANT?", o: [['boss', 'monster', 'ONE OF THE SQUAD', 'You bring them down'], ['bossme', 'flex', 'YOU ARE', 'They bring you down']] },      // (js/beboss.js)
    roam: () => ({ q: "WHO'S ABOUT?", o: [['roam', 'multi', 'WITH THE SQUAD', 'Nobody attacks'], ['roam0', 'solo', 'JUST YOU', 'No NPCs at all']] }),
    snd: (room) => room ? { q: 'WHICH GAME?', o: [['snd', 'bomb', 'SEARCH & DESTROY', 'Two teams, one bomb'], ['gungame', 'gun', 'GUN GAME', 'Every kill: the next gun']] } : null,      // (on your own it's GUN GAME: cardsFor)
  };
  const BOT_MODES = ['prophunt', 'snd'], BOT_LV = [['easy', 'easy', 'EASY', 'They miss a lot'], ['normal', 'normal', 'NORMAL', 'A fair fight'], ['hard', 'hard', 'HARD', 'Proper sweaty']];
  const defVar = (cid) => ({ eatoff: 'bulkoff' })[cid] || (!mpOn() && (MODES.find(m => m.id === cid) || {}).solo) || cid;
  const cardsFor = (pl, room) => (PLACE_MODES[pl] || PLACE_MODES.pub).map(id => MODES.find(m => m.id === id)).filter(m => m && (!m.mp || room || m.solo) && !(room && m.alone)).map(m => (m.mp && !room ? { ...m, ...GG_CARD } : m));
  // how many it's for (real counts: the room holds 12; Imposter 3+, Prop Hunt 2+; the eat-off is 1 or 2 on a phone passed round)
  const pcount = (cid, room) => { const m = MODES.find(x => x.id === cid) || {}; return m.n ? m.n.replace('-', '–') : cid === 'eatoff' && !room ? '1–2' : '1–20'; };
  const playersOf = (cid, room) => pcount(cid, room) + ' players';
  // MODE LOCKS (2.31.284, the owner: some games locked for everyone, so the lads play the others): the list of locked game
  // cards comes from the room server's GET /locks (set from developer mode's MODE LOCKS page), else ./modelocks.json in the
  // repo, fetched fresh at load and each time the game picker opens. In a room the host's list travels with the room's
  // options (roomopts.js `locks`), so a guest on an older list sees the same. Locked games go to the end of the picker,
  // greyed, and can't be started. A place where every game is locked ignores the locks (never stuck); no list = no locks
  window.RSLocks = (() => {
    let glob = [], seq = 0;
    const clean = (a) => (Array.isArray(a) ? a : String(a || '').split(',')).filter(x => typeof x === 'string' && /^[a-z0-9]{1,16}$/.test(x)).slice(0, 40);
    const inRoom = () => { const m = window.ronnieMP; return !!(m && m.net && m.net.connected); };
    const active = () => [...new Set(glob.concat(inRoom() ? clean((window.__roomOpts || {}).locks) : []))];
    const get = (u) => { const ac = window.AbortController ? new AbortController() : null; const t = setTimeout(() => ac && ac.abort(), 5000);
      return fetch(u + (u.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store', ...(ac ? { signal: ac.signal } : {}) }).then(r => { if (!r.ok) throw new Error('locks ' + r.status); return r.json(); })
        .then(j => { clearTimeout(t); if (!j || !Array.isArray(j.locked)) throw new Error('no locks list'); return clean(j.locked); }, e => { clearTimeout(t); throw e; }); };
    const SERVER = 'https://ronnie-mp12.ronnie-sim.workers.dev/locks';
    function refresh() { const my = ++seq;
      return get(window.__locksURL || SERVER).catch(() => get('./modelocks.json')).catch(() => []).then(l => { if (my !== seq) return active();
        const was = glob.join(','); glob = l; if (was !== glob.join(',')) changed(); return active(); }); }
    // (a change: the pickers redraw, and a host tells the room)
    function changed() { window.dispatchEvent(new Event('rs-locks')); const m = window.ronnieMP;
      try { if (m && m.net && m.net.connected && m.net.host && window.__roomOpts) m.net.send({ t: 'ropts', o: { ...window.__roomOpts }, lock: m.locked ? 1 : 0 }); } catch (e) {} }
    // the cards locked among a place's cards (none if that would be all of them)
    const lockedOf = (ids) => { const A = active(), L = ids.filter(i => A.includes(i)); return L.length >= ids.length ? [] : L; };
    return { refresh, active, global: () => glob.slice(), lockedOf, changed, clean, SERVER, set: (l) => { const was = glob.join(','); glob = clean(l); if (was !== glob.join(',')) changed(); } };
  })();
  window.RSLocks.refresh();
  const lockedCard = (cid, pl, room) => window.RSLocks.lockedOf(cardsFor(pl, room).map(m => m.id)).includes(cid);
  window.RSLocks.cards = MODES.map(m => [m.id, plain(m.name)]);      // (developer mode's MODE LOCKS page)
  window.RSLocks.blocks = (mid, pl, room) => lockedCard(cardOf(mid), pl, room);      // (main.js: a host's new game)
  // cfg: room(), place(), playing() (the game on now, or null), getMode(), setMode(id), canBots(), bots(), setBots(v),
  // and for the pause menu go(id) and goLabel(id) (the panel's START button)
  // (what a ResizeObserver asks for, done in the next frame and once: a size changed from inside one sets it off again in the same frame, and Safari calls that an error)
  function nextFrame(f) { let q = 0; return () => { if (!q) q = requestAnimationFrame(() => { q = 0; f(); }); }; }
  function makePicker(root, cfg) {
    let key = '', open = null, woke = false; const last = {};
    root.classList.add('mpick'); root.innerHTML = '<div class="mp-cards"></div>';
    const deck = root.firstElementChild;
    const step = document.createElement('div'); step.className = 'mp-step'; step.hidden = true; root.append(step);
    const cards = () => [...deck.querySelectorAll('.flip')], card = (cid) => deck.querySelector(`.flip[data-id="${cid}"]`);
    const varOf = (cid) => cardOf(cfg.getMode()) === cid ? cfg.getMode() : (cfg.room() || cid !== 'snd') && last[cid] || defVar(cid);
    const optRow = (q, opts, cur, attr, dis) => `<div class="mp-row"><div class="mp-q">${q}</div><div class="mp-opts n${opts.length}">${opts.map(([v, , nm, hint]) => `<button type="button" ${attr}="${v}" class="${v === cur ? 'on' : ''}" title="${hint}"${dis ? ' disabled' : ''}><span>${nm}</span></button>`).join('')}</div></div>`;
    const more = () => deck.classList.toggle('more', deck.scrollTop + deck.clientHeight < deck.scrollHeight - 2);
    deck.addEventListener('scroll', more, { passive: true });
    // (each picture drawn at its card's own 4:3 size on this screen, so the whole scene's in it: nothing cropped)
    function fit() { const c = cards()[0], w = c ? c.firstElementChild.clientWidth : 0; if (!w) return;
      const pw = Math.round(Math.min(800, w * Math.min(window.devicePixelRatio || 1, 2))), ph = Math.round(pw * 0.75);
      for (const v of deck.querySelectorAll('canvas')) if (Math.abs(v.width - pw) > 4) { v.width = pw; v.height = ph; artRedraw(v); }
      more(); holdStep(); }
    if (window.ResizeObserver) new ResizeObserver(nextFrame(fit)).observe(deck); else addEventListener('resize', fit);
    function build() {
      const all = cardsFor(cfg.place(), cfg.room()), L = window.RSLocks.lockedOf(all.map(m => m.id)), ms = all.filter(m => !L.includes(m.id)).concat(all.filter(m => L.includes(m.id)));      // (locked games at the end, greyed)
      deck.innerHTML = ms.map(m => `<div class="flip${L.includes(m.id) ? ' locked' : ''}" role="button" tabindex="0" data-id="${m.id}"${L.includes(m.id) ? ' aria-disabled="true"' : ''}><canvas width="320" height="240" aria-hidden="true"></canvas><em class="now" data-ic="play">PLAYING</em>${L.includes(m.id) ? '<em class="lk" data-ic="lock">LOCKED</em>' : ''}<b>${plain(m.name)}</b><small>${plain(m.line)}</small></div>`).join('');
      for (const c of cards()) artAdd(c.firstElementChild, 'mode', c.dataset.id, () => c.classList.contains('sel'), () => varOf(c.dataset.id));
      open = null; step.hidden = true; woke = false; deck.scrollTop = 0;
    }
    const reveal = (c) => { if (!c || deck.scrollHeight <= deck.clientHeight + 2) return; const top = c.offsetTop - 6, bot = c.offsetTop + c.offsetHeight + 6;
      if (top < deck.scrollTop) deck.scrollTo({ top, behavior: 'smooth' }); else if (bot > deck.scrollTop + deck.clientHeight) deck.scrollTo({ top: bot - deck.clientHeight, behavior: 'smooth' }); };
    function sync() {
      { const c0 = card(cardOf(cfg.getMode())), u = cards().find(c => !c.classList.contains('locked')); if (c0 && c0.classList.contains('locked') && u) cfg.setMode(varOf(u.dataset.id)); }      // (a locked game picked: the first open one instead)
      const cur = cardOf(cfg.getMode()), now = cardOf(cfg.playing() || '');
      for (const c of cards()) { const id = c.dataset.id, on = id === cur, was = c.classList.contains('sel'); c.classList.toggle('sel', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); c.classList.toggle('now', id === now); if (was !== on) artRedraw(c.firstElementChild); }
      if (open !== cur && card(cur)) openStep(cur);
      if (open) { for (const b of step.querySelectorAll('[data-v]')) b.classList.toggle('on', b.dataset.v === cfg.getMode()); for (const b of step.querySelectorAll('[data-bot]')) b.classList.toggle('on', b.dataset.bot === cfg.bots());
        const g = step.querySelector('.mp-go'); if (g && cfg.goLabel) { g.textContent = cfg.goLabel(cfg.getMode()); g.dataset.ic = cfg.getMode() === cfg.playing() ? 'restart' : 'play'; }
        fillInfo(); }
      artKick();
    }
    // the panel's words: "<game> at <place>", what it is, and how many it's for
    const infoHTML = (mid) => { const m = modeInfo(mid), pl = ALLPLACES.find(x => x.id === cfg.place());
      return `<b>${plain(m.name)} <i>at</i> ${pl ? pl.name : ''}</b><p class="mp-desc">${plain(m.desc)}</p><span class="mp-who">${m.nv ? m.nv.replace('-', '–') + ' players' : playersOf(cardOf(mid), cfg.room())}</span>`; };
    function fillInfo() { const el = step.querySelector('.mp-info'); if (!el) return; const html = infoHTML(cfg.getMode()); if (el.innerHTML !== html) el.innerHTML = html; }
    // the panel is always as tall as the tallest game's panel here (measured off screen), so picking another game never moves the cards or NEXT
    function holdStep() {
      const col = getComputedStyle(root).flexDirection === 'column', w = step.hidden ? Math.min(640, root.clientWidth) : step.offsetWidth; if (!w) return;
      const room = cfg.room(), ghost = document.createElement('div'); ghost.className = 'mp-step'; ghost.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:${w}px`; root.append(ghost);
      let tall = 0, info = 0; for (const c of cards()) { const cid = c.dataset.id, V = VARIANTS[cid] && VARIANTS[cid](room);
        for (const mid of V ? V.o.map(o => o[0]) : [defVar(cid)]) { ghost.innerHTML = '<div class="mp-info">' + infoHTML(mid) + '</div>' + (V ? optRow(V.q, V.o, mid, 'data-v') : '')
          + (BOT_MODES.includes(cid) && room ? optRow('BOT DIFFICULTY', BOT_LV, cfg.bots(), 'data-bot', !cfg.canBots()) : '') + (cfg.goLabel ? `<button type="button" class="mp-go ink" data-ic="play">${cfg.goLabel(mid)}</button>` : '');
          tall = Math.max(tall, ghost.offsetHeight); info = Math.max(info, ghost.firstElementChild.offsetHeight); } }
      ghost.remove(); if (info) step.style.setProperty('--infoh', info + 'px'); step.style.minHeight = col && tall ? tall + 'px' : ''; }
    // the panel: the words, then the game's choices as buttons (only its words change when another card's picked)
    function openStep(cid) {
      open = cid; const room = cfg.room(), V = VARIANTS[cid] && VARIANTS[cid](room);
      step.innerHTML = '<div class="mp-info"></div>'
        + (V ? optRow(V.q, V.o, cfg.getMode(), 'data-v') : '')
        + (BOT_MODES.includes(cid) && room ? optRow('BOT DIFFICULTY', BOT_LV, cfg.bots(), 'data-bot', !cfg.canBots()) : '')
        + (cfg.goLabel ? `<button type="button" class="mp-go ink" data-ic="play">${cfg.goLabel(cfg.getMode())}</button>` : '');
      step.hidden = false; holdStep();
    }
    function pick(cid, c) {
      if (c.classList.contains('locked')) { blip(200, 0.1, 'square', 0.05); return; }      // (locked: developer mode's MODE LOCKS)
      const v = varOf(cid); last[cid] = v; woke = true; cfg.setMode(v); sync(); blip(780, 0.07);
      artTap(c.firstElementChild); reveal(c);
    }
    root.addEventListener('click', (e) => {
      if (step.contains(e.target)) {
        if (e.target.closest('.mp-go')) { if (lockedCard(cardOf(cfg.getMode()), cfg.place(), cfg.room())) { blip(200, 0.1, 'square', 0.05); return; } cfg.go && cfg.go(cfg.getMode()); return; }
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.v) { last[open] = b.dataset.v; cfg.setMode(b.dataset.v); blip(700 + 120 * [...b.parentNode.children].indexOf(b), 0.07); const c = card(open); if (c) { woke = true; artTap(c.firstElementChild); } }
        else if (b.dataset.bot) { cfg.setBots(b.dataset.bot); blip(640 + 110 * BOT_LV.findIndex(x => x[0] === b.dataset.bot), 0.07); }
        sync(); return;
      }
      const c = e.target.closest('.flip'); if (c && deck.contains(c)) pick(c.dataset.id, c);
    });
    root.addEventListener('keydown', (e) => { const c = e.target.closest('.flip'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(c.dataset.id, c); } });
    onArrows(deck, (d) => { const cs = cards(), i = cs.findIndex(c => c.classList.contains('sel')), c = cs[Math.max(0, Math.min(cs.length - 1, i + d))]; if (c && c !== cs[i]) pick(c.dataset.id, c); });
    return {
      render() { const k = [cfg.place(), cfg.room(), cfg.playing() || '', window.RSLocks.active().join(',')].join('|'); if (k !== key) { key = k; build(); } sync(); fit(); },
      close() {}, get open() { return open; }, root,
    };
  }
  window.__modePick = { make: makePicker, cardOf, cardsFor, VARIANTS };

  // ---------------------------------------------------------------- THE MAP PICKER (the owner's pick, 2.31.100: M1 V3 "pub sign"
  // with V4's games list): a big framed picture of the map, swiped, dragged, wheeled, the arrows or the keyboard's arrows; its
  // name on a hanging pub sign between the arrows; a filmstrip of every map (tap one); then what the map is and a two-column menu
  // of its games with how many each is for. In a room the maps that are just for one player aren't on it at all
  const track = $('#place-track'), mapick = $('#mapick'), mhero = mapick.querySelector('.mp-hero'), mframe = mapick.querySelector('.mp-frame'),
    mstrip = mapick.querySelector('.mp-strip'), msign = mapick.querySelector('.mp-sign'), mars = mapick.querySelectorAll('.mp-ar');
  track.innerHTML = PLACES.map(p => `<div class="scene" role="button" tabindex="0" data-id="${p.id}" aria-label="${p.name}"><canvas width="480" height="300" aria-hidden="true"></canvas></div>`).join('');
  mstrip.innerHTML = PLACES.map(p => `<button type="button" class="mp-th" data-id="${p.id}" aria-label="${p.name}"><canvas width="160" height="100" aria-hidden="true"></canvas><span>${p.name}</span></button>`).join('');
  const OFF = ['bedroom'];      // (maps taken off the picker for now, the owner 2026-12-04: still built, reachable by a ?go=1 link)
  let pi = Math.max(0, PLACES.findIndex(p => p.id === place)); const devGrid = place === 'grid' || (quick && OFF.includes(place));      // (developer mode's test grid: not on the list, so it's kept as it is)
  for (const el of track.children) artAdd(el.firstElementChild, 'place', el.dataset.id, () => el.classList.contains('cur'));
  const SOLO_ONLY = ['bedroom', 'restaurant'], isMulti = () => !!(window.ronnieMP && window.ronnieMP.role);
  const okPlace = (i) => i >= 0 && !OFF.includes(PLACES[i].id) && !(isMulti() && SOLO_ONLY.includes(PLACES[i].id));
  const shownPl = () => PLACES.map((p, i) => i).filter(okPlace);
  const SHORT = { everyone: 'THE SQUAD', sweep: 'SUPERMARKET SWEEP', bbq: 'BARBECUE', date: 'DATE NIGHT', eatoff: 'EAT-OFF', runpub: 'RUN THE PUB', imposter: 'IMPOSTER', boss: 'BOSS FIGHT', prophunt: 'PROP HUNT', snd: 'SEARCH & DESTROY', roam: 'FREE ROAM' };
  let mdrag = 0;
  function layMap() {
    const vis = shownPl(), k = Math.max(0, vis.indexOf(pi)), n = vis.length, edge = (k === 0 && mdrag > 0) || (k === n - 1 && mdrag < 0);
    track.style.transform = `translateX(calc(${-k * 100}% + ${Math.round(edge ? mdrag / 3 : mdrag)}px))`;
    mars[0].disabled = devGrid || k <= 0; mars[1].disabled = devGrid || k >= n - 1;
  }
  // (the filmstrip's little pictures: the places' own small ones; the bedroom's a copy of its big one)
  // (the next and the previous map peek in behind the frame, small and faded; hidden at the ends and for the maps a room hasn't got)
  const ghosts = [-1, 1].map(d => { const g = document.createElement('div'); g.className = 'mp-ghost ' + (d < 0 ? 'l' : 'r'); g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<canvas width="384" height="240"></canvas>'; mhero.prepend(g); g.step = d; return g; });
  const layGhosts = () => { const vis = shownPl(), k = vis.indexOf(pi);
    for (const g of ghosts) { const j = vis[k + g.step], src = j === undefined || devGrid ? null : track.children[j] && track.children[j].firstElementChild; g.hidden = !src; g.dataset.id = src ? PLACES[j].id : '';
      if (src && src.width) { const c = g.firstElementChild, x = c.getContext('2d'), ch = Math.round(c.width * src.height / src.width); if (Math.abs(c.height - ch) > 2) c.height = ch; x.clearRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); } } };
  const thumbs = () => { layGhosts(); for (const b of mstrip.children) { const src = track.querySelector(`.scene[data-id="${b.dataset.id}"] canvas`), dst = b.firstElementChild;
    if (window.__howto && window.__howto.hasCard(b.dataset.id)) window.__howto.drawArt(dst, 'place', b.dataset.id);
    else if (src && src.width) { const g = dst.getContext('2d'); g.clearRect(0, 0, dst.width, dst.height); g.drawImage(src, 0, 0, dst.width, dst.height); } } };
  window.__mapThumbs = thumbs;
  // (the games list: as tall as the longest of any map's, on your own or in a room, measured at this width: the page never
  // moves, and no chip is cut off; the CSS's --grows rows until it can be measured)
  const chipsOf = (pl, room) => cardsFor(pl, room).map(m => `<li data-id="${m.id}">${m.mp && !room ? plain(m.name) : SHORT[m.id] || plain(m.name)}<small>${pcount(m.id, room)}</small></li>`).join('');
  function fitGames() { const g = $('#place-info .mp-games'), ul = g && g.querySelector('ul'); if (!ul || !ul.clientWidth) return;
    const key = ul.clientWidth + '|' + PLACES.length;
    if (fitGames.key !== key) { const w = ul.clientWidth, L = PLACES.flatMap(q => [false, true].map(room => { const t = document.createElement('ul'); t.style.cssText = `position:absolute;visibility:hidden;height:auto;width:${w}px`; t.innerHTML = chipsOf(q.id, room); return t; }));
      g.append(...L); fitGames.h = Math.max(0, ...L.map(t => t.offsetHeight)); for (const t of L) t.remove(); fitGames.key = key; }      // (all of them put in, then all measured: the page laid out once, not once a list)
    if (fitGames.h) ul.style.height = fitGames.h + 'px'; }
  function drawPlace() {
    if (!okPlace(pi)) pi = PLACES.findIndex((p, i) => okPlace(i));
    place = devGrid ? place : PLACES[pi].id;
    [...track.children].forEach((el, i) => { const on = i === pi && !devGrid, was = el.classList.contains('cur'); el.hidden = !okPlace(i); el.classList.toggle('cur', on); el.setAttribute('aria-pressed', on ? 'true' : 'false'); if (was !== on) artRedraw(el.firstElementChild); });
    [...mstrip.children].forEach((b, i) => { b.hidden = !okPlace(i); b.classList.toggle('on', i === pi && !devGrid); });
    const p = ALLPLACES.find(x => x.id === place), vis = shownPl(), ms = cardsFor(place, isMulti());
    $('#place-info').style.setProperty('--grows', Math.ceil(Math.max(...PLACES.flatMap(q => [cardsFor(q.id, false).length, cardsFor(q.id, true).length])) / 4));      // (the games list is always as tall as the map with the most games: the page never moves)
    msign.innerHTML = `<b>${p.name}</b><small>${devGrid ? 'DEVELOPER MODE' : `MAP ${vis.indexOf(pi) + 1} OF ${vis.length}`}</small>`;
    $('#place-info').innerHTML = `<p class="mp-pdesc">${plain(p.desc)}</p><div class="mp-games"><span class="glab">${ms.length} GAME${ms.length === 1 ? '' : 'S'} AT ${p.name}</span>`
      + `<ul>${chipsOf(place, isMulti())}</ul></div>`; fitGames();
    if (!gameChoices(place).includes(mode)) mode = gameChoices(place)[0];
    mdrag = 0; layMap(); thumbs(); clearTimeout(drawPlace.t); drawPlace.t = setTimeout(thumbs, 700); artKick();
  }
  const setPlace = (i) => { if (devGrid || !okPlace(i)) return; if (i !== pi) { pi = i; drawPlace(); getPic(); blip(500 + i * 60, 0.06); } else { mdrag = 0; layMap(); } };
  // (wrap: the headset's old floating menu goes round and round)
  const stepPlace = (d, wrap) => { const vis = shownPl(), k = vis.indexOf(pi), n = vis.length; setPlace(vis[wrap ? (k + d + n) % n : Math.max(0, Math.min(n - 1, k + d))]); };
  mapick.addEventListener('click', (e) => { const a = e.target.closest('.mp-ar'), t = e.target.closest('.mp-th'), s = e.target.closest('.scene');
    if (a) { if (!a.disabled) stepPlace(+a.dataset.d); }
    else if (t) setPlace(PLACES.findIndex(p => p.id === t.dataset.id));
    else if (s) { const i = PLACES.findIndex(p => p.id === s.dataset.id); if (i === pi) { blip(700, 0.06); artTap(s.firstElementChild); } else setPlace(i); } });
  track.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.scene')) { e.preventDefault(); e.target.closest('.scene').click(); } });
  swiper(mframe, (dx) => { mdrag = dx; layMap(); }, (d) => { mdrag = 0; if (d) stepPlace(d); layMap(); });
  let mwt = 0; mframe.addEventListener('wheel', (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0; if (!d) return; e.preventDefault(); const t = performance.now(); if (t - mwt < 260) return; mwt = t; stepPlace(Math.sign(d)); }, { passive: false });
  onArrows(mapick, (d) => stepPlace(d));
  // the framed picture: as big as the room left allows at 16:10, drawn at its real size on this screen
  function fitMap() { const W = mhero.clientWidth, H = mhero.clientHeight; if (!W || !H) return;
    // (a phone held upright: the picture is the page, nearly full width and as tall as the room allows, up to a little taller than square; the
    // scene is cropped at its sides to fit, see drawArt's cover. Anything wider keeps 16:10)
    const up = innerHeight > innerWidth * 1.15;
    const w = Math.floor(up ? Math.min(W * 0.9, 760) : Math.min(W * 0.78, (H - 16) * 1.6, 760)); if (w < 40) return;
    const h = up ? Math.max(Math.min(Math.round(w / 1.6), H - 12), Math.min(H - 12, Math.round(w * 1.15))) : Math.round(w / 1.6);
    mhero.style.setProperty('--fw', w + 'px'); mhero.style.setProperty('--fh', h + 'px');
    mframe.style.width = w + 'px'; mframe.style.height = h + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2), pw = Math.round(Math.min(1280, w * dpr)), ph = Math.round(pw * h / w);
    for (const v of track.querySelectorAll('canvas')) if (Math.abs(v.width - pw) > 8 || Math.abs(v.height - ph) > 8) { v.__cover = true; v.width = pw; v.height = ph; artRedraw(v); }
    thumbs(); fitGames(); }
  if (window.ResizeObserver) new ResizeObserver(nextFrame(fitMap)).observe(mhero); else addEventListener('resize', fitMap);
  drawPlace();

  // ---------------------------------------------------------------- MODE: the title menu's game picker
  const menuPick = makePicker($('#mode-grid'), { room: mpOn, place: () => place, playing: () => null, getMode: () => mode, setMode: (id) => { mode = id; },
    canBots: () => !!(mp.net && mp.net.host), bots: () => (mp.RO ? mp.RO.roomOpts.botDiff : 'normal'),
    setBots: (v) => { if (!mp.RO || !mp.net || !mp.net.host) return; mp.RO.setOpts({ botDiff: v }); mp.net.send({ t: 'ropts', o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 }); } });
  function drawModes() {
    const ids = cardsFor(place, mpOn()).map(m => m.id), L = window.RSLocks.lockedOf(ids), open = ids.filter(i => !L.includes(i)); if (!open.includes(cardOf(mode))) mode = defVar(open[0]);
    menuPick.render();
  }
  window.addEventListener('rs-locks', () => { if (current === 'mode') drawModes(); });      // (the locks changed: a fresh list, or the host's came in)

  // ---------------------------------------------------------------- READY: summary and the countdown
  function drawReady() {
    const p = ALLPLACES.find(x => x.id === place), m = modeInfo(mode);
    $('#ready-place').innerHTML = `<canvas width="480" height="300" aria-hidden="true"></canvas><span class="lbl" data-ic="pin">PLACE</span><b>${p.name}</b>`;
    $('#ready-mode').innerHTML = `<canvas width="480" height="300" aria-hidden="true"></canvas><span class="lbl" data-ic="game">GAME MODE</span><b>${m.name}</b>`;
    if (window.__howto && window.__howto.drawArt) { window.__howto.drawArt($('#ready-place canvas'), 'place', place, { t: 1 }); window.__howto.drawArt($('#ready-mode canvas'), 'mode', cardOf(mode), { t: 1, v: mode }); }
    $('#ready-desc').textContent = m.desc;
  }

  // ---------------------------------------------------------------- SQUAD: meet everyone
  const roster = $('#roster');
  const MEET = [{ n: 'Ronnie', c: '#ffd400', a: '', t: 'The man himself', l: "I'm not fat, I'm just aerodynamically loaded. Pass the chips.", me: 'Plays: you, obviously' }].concat(SQUAD);   // (Ronnie first, at the top)
  roster.innerHTML = MEET.map((s, i) => `
    <div class="mate" data-i="${i}" style="--c:${s.c};animation-delay:${i * 0.04}s">
      <div class="face-badge"><img src="./assets/portraits/${window.FACE_D || ''}${s.img || s.n.toLowerCase()}.webp${window.FACE_V || ''}" alt="${s.n}" draggable="false"></div><b>${s.n}</b>
      <div class="atk">${s.a} ${s.t}</div>
    </div>`).join('');
  const quote = $('#mate-quote');
  roster.addEventListener('click', (e) => {
    const c = e.target.closest('.mate'); if (!c) return;
    const s = MEET[+c.dataset.i];
    $$('.mate', roster).forEach(m => { m.classList.add('settled'); m.classList.toggle('talk', m === c); m.classList.toggle('sel', m === c); }); roster.classList.add('has-sel');   // (settled: don't replay the pop-in when the highlight goes)
    quote.innerHTML = `<b style="color:${s.c}">${s.n}:</b> "${s.l}"<br><span>${s.a} ${s.me || 'Attack: ' + s.t}</span>`;
    quote.classList.remove('on'); void quote.offsetWidth; quote.classList.add('on');
    blip(300 + (+c.dataset.i) * 40, 0.07, 'triangle', 0.08);
  });

  // ---------------------------------------------------------------- SOLO OR MULTIPLAYER
  // Multiplayer: pick who you are, then host (you choose the place and game for everyone) or join with a code
  // (you wait for the host, and go wherever they've picked).
  const CHARS = [{ id: 'ronnie', n: 'Ronnie', c: '#ffd400', a: '\uE000', t: 'The man himself', img: 'ronnie' }].concat(SQUAD.map(s => ({ id: s.id || (s.img || s.n.toLowerCase()).replace(/ /g, ''), n: s.n, c: s.c, a: s.a, t: s.t, img: s.img || s.n.toLowerCase() })));
  // (the id squad.js knows: Aidan O was saved as 'aidano' from 2.31.105, which nobody else could draw)
  let mpChar = 'ronnie'; try { mpChar = localStorage.getItem('rs_mp_char') || 'ronnie'; } catch (e) {}
  if (mpChar === 'aidano') mpChar = 'aidan'; if (!CHARS.some(c => c.id === mpChar)) mpChar = 'ronnie';
  const mp = window.ronnieMP = { role: null, net: null, picked: false, char: () => CHARS.find(c => c.id === mpChar) || CHARS[0] };
  $('#pick-solo').addEventListener('click', () => { mp.role = null; if (mp.net) { mp.net.leave(); mp.net = null; } $('#mp-code-chip').textContent = ''; drawPlace(); show('place'); });
  $('#pick-multi').addEventListener('click', () => pickFirst());      // (no name prompt: your username is your name; friends.js asks for one first if it's missing)
  const cgrid = $('#char-grid');
  cgrid.classList.add('has-sel');
  cgrid.innerHTML = CHARS.map((s, i) => `<div class="mate${s.id === mpChar ? ' sel' : ''}" data-id="${s.id}" style="--c:${s.c};animation-delay:${i * 0.03}s">
      <div class="face-badge">${s.img ? `<img src="./assets/portraits/${window.FACE_D || ''}${s.img}.webp${window.FACE_V || ''}" alt="${s.n}" draggable="false">` : '<span style="font-size:44px">\uE000</span>'}</div><b>${s.n}</b><div class="atk">${s.a} ${s.t}</div></div>`).join('');
  // picking who you are: chosen the moment your finger lifts (not on the browser's later "click", which a phone holds
  // back, and drops altogether if the page was still gliding from a scroll), the highlight first, the sound and saving after
  const pickChar = (c) => { if (!c || c.dataset.id === mpChar && c.classList.contains('sel')) return; mpChar = c.dataset.id;
    for (const m of cgrid.children) { m.classList.add('settled'); m.classList.toggle('sel', m === c); } cgrid.classList.add('has-sel');
    requestAnimationFrame(() => { try { localStorage.setItem('rs_mp_char', mpChar); if (window.__fpShip) window.__fpShip(mpChar); } catch (er) {} blip(400, 0.07, 'triangle', 0.08); }); };      // (__fpShip: how their hands hold the guns, js/fparms.js)
  let cDown = null;
  const unpress = () => { for (const m of cgrid.querySelectorAll('.press')) m.classList.toggle('press', false); };
  cgrid.addEventListener('pointerdown', (e) => { const c = e.target.closest('.mate'); cDown = c ? { c, x: e.clientX, y: e.clientY, id: e.pointerId } : null; if (c) c.classList.add('press'); });
  const cEnd = (e) => { const d = cDown; cDown = null; unpress(); if (!d || e.pointerId !== d.id || e.type !== 'pointerup') return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14 && d.c.contains(document.elementFromPoint(e.clientX, e.clientY))) pickChar(d.c); };      // (a tap, not a scroll)
  cgrid.addEventListener('pointerup', cEnd); cgrid.addEventListener('pointercancel', cEnd);
  cgrid.addEventListener('click', (e) => pickChar(e.target.closest('.mate')));      // (keyboard, and anything without pointer events: a second go is ignored)
  $('#char-next').addEventListener('click', () => {
    mp.picked = true;      // (into a room only through here: who you are, picked every time)
    $('#mp-who').textContent = `You're playing as ${mp.char().n}`; show('mp');
    if (mp.pendingJoin) { mpStatus(`Joining room <b>${mp.pendingJoin}</b>…`); mp.pendingJoin = null; $('#mp-join2').click(); } });
  const mpStatus = (h) => { $('#mp-status2').innerHTML = h; window.dispatchEvent(new Event('rs-status')); };
  // your name in rooms is your USERNAME (picked once, js/friends.js; read fresh each time, so a change in settings carries into the next room).
  // Without one (friends off, no connection) it's your character's name; there's no name prompt here
  const nameOf = () => { let n = ''; try { n = (localStorage.getItem('rs_uname') || '').trim().slice(0, 16); } catch (e) {} return n || mp.char().n; };
  // into a room from outside the menus (a link, a friend's JOIN, an invite): WHO ARE YOU?
  const pickFirst = () => { $('#char-hello').textContent = `Hi ${nameOf().toUpperCase()}! Who are you playing as? (They won't be in the game as well)`; show('mpchar'); };
  const esc = (t) => String(t).replace(/[<>&"]/g, '');
  // who's the host is the room's word (net.host), nothing else: it moves when the host leaves or hands it over, and the
  // lobby's buttons, START and the game that loads follow it (a guest left holding it once couldn't start anything)
  const amHost = () => !!(mp.net && mp.net.host);
  // MULTIPLAYER: the host can't start until everyone's pressed READY. Returns true while it's locked
  function goGate() {
    const g = $('#go'), w = $('#go-wait'); if (!g) return false;
    const host = amHost();
    const waiting = host ? [...mp.net.players.values()].filter(p => !p.ready) : [];
    g.classList.toggle('wait', waiting.length > 0);
    g.textContent = !host ? "LET'S EAT \uE051" : waiting.length ? `WAITING FOR ${waiting.length} TO READY UP` : 'START FOR EVERYONE \uE051';
    if (w) w.textContent = waiting.length ? 'Not ready yet: ' + waiting.map(p => p.name || 'someone').join(', ') + '. They tap I\'M READY in the room.' : '';
    return waiting.length > 0;
  }
  // PLAY tapped with somebody not ready, as far as this page has heard. On a page that's slow to draw (a turn a second or two) their READY can be here already, behind the tap in the queue: the tap was
  // turned away, "Not ready yet", and a moment later nobody was being waited for and nothing had started. So what's been said by now is heard first, three turns of it (a few ms on any other page), and if
  // that was all it was, on it goes. Said any later than that, it's another tap, as it's always been. still(): the same page and the same game as was tapped
  const hearOut = (still, then, n = 3) => { const was = place + mode; setTimeout(() => { if (going || !amHost() || place + mode !== was || !still()) return; if ([...mp.net.players.values()].every(p => p.ready)) then(); else if (n > 1) hearOut(still, then, n - 1); }, 0); };
  // the room: everyone in it, their name and who they're playing as; a free slot for each space left
  const lobby = () => {
    if (!mp.net) return;
    const boss0 = amHost();
    const me = { name: nameOf(), char: mpChar, host: mp.net.host, me: true, ready: mp.ready };
    const ps = [me, ...mp.net.players.values()];
    $('#room-code').textContent = mp.net.code; $('#room-url').textContent = inviteURL();
    const seen = mp.seenCards || (mp.seenCards = new Set()), key = (p) => p.me ? 'me' : String(p.id);
    // (each player's own colour (js/pcolors.js), not their character's: a room can be twelve Aidans, 2.31.283)
    const PC = window.RSPcol, colOf = (p) => (PC && PC.pcolOf(mp.net, p.me ? 'me' : p.id)) || (CHARS.find(x => x.id === p.char) || CHARS[0]).c;
    const html = ps.map(p => { const c = CHARS.find(x => x.id === p.char) || CHARS[0], pc = colOf(p);
      return `<div class="rp${p.ready ? ' isready' : ''}${seen.has(key(p)) ? ' seen' : ''}" style="--c:${pc}" data-pcol="${pc}" data-pid="${p.me ? '' : esc(p.id || '')}">${p.ready ? '<span class="rdy">\uE04A</span>' : ''}${!p.me && boss0 ? `<button class="kick" data-kick="${esc(p.id || '')}" aria-label="Remove ${esc(p.name || 'player')}">\uE04C</button>` : ''}${c.img ? `<img src="./assets/portraits/${window.FACE_D || ''}${c.img}.webp${window.FACE_V || ''}" alt="">` : '<div class="em">\uE000</div>'}<b style="color:${pc}">${esc(p.name || '...')}</b><small>as ${c.n}</small>${p.host ? '<span class="tag">HOST</span>' : ''}${p.me ? '<span class="tag me">YOU</span>' : ''}</div>`; }).join('')
      + Array.from({ length: Math.max(0, Math.min(mp.net.max || 20, mp.RO ? mp.RO.optNum('max') : 20) - ps.length) }, () => '<div class="rp empty"><div class="em" data-ic="plus"></div><small>free space</small></div>').join('');      // (all twelve places shown, not six then more as people came in)
    // (only redrawn when something's changed, and only someone new pops in: redrawing restarted every card's pop-in, so they flickered out on each message)
    $('#room-players').classList.toggle('many', Math.max(ps.length, Math.min(mp.net.max || 20, mp.RO ? mp.RO.optNum('max') : 20)) > 12);      // (more than twelve places: smaller cards, four a row on a phone)
    const pe = $('#room-players'); if (pe._html !== html) { pe._html = html; pe.innerHTML = html; }
    ps.forEach(p => seen.add(key(p)));
    try { if (window.__fakes) drawFakes(); } catch (e) {}      // (the dev room's count of fake players, kept right)
    const RO = mp.RO, max = RO ? Math.min(mp.net.max || 20, RO.optNum('max')) : (mp.net.max || 20), nReady = ps.filter(p => p.ready || p.host).length;      // (the host starts the game, so they count as ready)
    $('#room-count').textContent = `${ps.length} / ${max} PLAYERS · ${nReady} READY${mp.locked ? ' · LOCKED' : ''}`;
    $('#room-count').classList.toggle('notall', nReady < ps.length);
    // who's ready and who isn't (the button at the top opens it): the ones holding everyone up first
    const isR = (p) => !!(p.ready || p.host), order = [...ps].sort((a, b) => (isR(a) ? 1 : 0) - (isR(b) ? 1 : 0));
    $('#room-who-list').innerHTML = order.map(p => { const c = CHARS.find(x => x.id === p.char) || CHARS[0]; return `<div class="rw ${isR(p) ? 'ok' : 'no'}"><img src="./assets/portraits/${window.FACE_D || ''}${c.img || 'ronnie'}.webp${window.FACE_V || ''}" alt="">${PC ? PC.pcolDot(mp.net, p.me ? 'me' : p.id) : ''}${esc(p.name || 'Someone')}${p.me ? ' (YOU)' : ''}${p.host ? ' \uE066' : ''}<span class="st">${p.host ? '\uE066 STARTS IT' : p.ready ? '\uE04A READY' : '\uE00B NOT READY'}</span></div>`; }).join('');
    goGate();
    drawRoomOpts(boss0);
    const rb = $('#room-ready'); rb.style.display = boss0 ? 'none' : ''; rb.classList.toggle('on', !!mp.ready); rb.textContent = mp.ready ? 'READY! (TAP TO UNDO)' : 'I\'M READY'; rb.dataset.ic = mp.ready ? 'ready' : 'hand';      // (the host doesn't ready up: they press START)
    const boss = boss0;
    $('#room-go').style.display = boss ? '' : 'none';
    $('#room-msg').textContent = boss ? (ps.length > 1 ? (nReady >= ps.length ? 'Everyone\'s ready! Choose the game, then START.' : `Waiting for ${ps.length - nReady} to ready up. You can choose the game now: START unlocks when everyone's ready.`) : 'Invite your mates (or tell them the code). Start when everyone\'s in.') : 'Waiting for the host to choose the game…';
    window.dispatchEvent(new Event('rs-lobby'));      // (the new lobby draws the same room, js/lobbyui.js)
  };
  // THIS TAB IS IN A ROOM (2.31.292, the owner's iPhone put out of a room as its game finished loading): kept up to date in
  // the tab's own storage (rs_inroom), so a page that's closed on us and loaded again (an iPhone out of memory: Safari loads
  // it again at its plain address, on the title) goes straight back into the room, and behind the loading screen into its
  // game (index.html, then the boot below). Gone when you leave the room on purpose
  const markRoom = (o) => { try { const n = mp.net; if (n && n.code && n.wanted) sessionStorage.setItem('rs_inroom', JSON.stringify({ code: n.code, host: !!n.host, n: n.players.size, l: document.querySelector('#loadscreen.on') ? 1 : 0, t: Date.now(), ...o })); } catch (e) {} };
  // (the game's own files as they come in, counted: a page that's getting on with it, however slowly. Not the friends list asking the server for news. stop() when it's done with)
  const filesIn = () => { const c = { n: 0, stop() {} }; try { const po = new PerformanceObserver((l) => { c.n += l.getEntries().filter(e => /\.(js|mjs|glb|gltf|bin|webp|png|jpg|ktx2|wasm)(\?|$)/.test(e.name)).length; }); po.observe({ type: 'resource' }); c.stop = () => po.disconnect(); } catch (e) {} return c; };
  const unmarkRoom = () => { try { sessionStorage.removeItem('rs_inroom'); } catch (e) {} };
  // (the loading screen as it is now: to put it straight back up as a new page opens)
  const lsLook = () => { const cs = document.getElementById('loadscreen').style; return { label: $('#ls-place').textContent, hint: $('#ls-hint').textContent, ac: cs.getPropertyValue('--ac'), ac2: cs.getPropertyValue('--ac2'), bg: cs.getPropertyValue('--lsbg'), ...(window.LoadInk ? window.LoadInk.now() : {}) }; };
  async function mpConnect(code) {
    const { Net, RELAY } = await window.getJs('net.js'); await window.getJs('rivals.js');      // (window.RSRivals, for the lobby's cards)
    if (mp.net) mp.net.leave();
    const net = mp.net = new Net(); net.char = mpChar;
    { const leave0 = net.leave.bind(net); net.leave = () => { unmarkRoom(); return leave0(); }; }      // (out of the room on purpose)
    const relay = window.__relay || RELAY;
    mp.RO = mp.RO || await window.getJs('roomopts.js');      // (fetched BEFORE connecting: while it loaded, the host's "we're playing X" could arrive with nobody listening, and a guest sat on "waiting for the host" for ever)
    // a guest hears which game to load (the host starting one, or one already going when you join or come back): one
    // handler from the moment the line's open, so it can't be missed
    net.on.setup = (m, p) => { if (net.host || !p || !(p.host || String(p.id) === String(net.hostId)) || window.__setupSeen || !m || typeof m.place !== 'string' || typeof m.mode !== 'string' || !ALLPLACES.some(x => x.id === m.place) || !modeInfo(m.mode)) return; window.__setupSeen = true; window.__setupWarm = m.warm === undefined ? null : !!m.warm; /* (from a game already going: whether it is still the warm-up) */ place = m.place; mode = m.mode; if (window.RSSky) window.RSSky.hear(m.sky); const rm = $('#room-msg'); if (rm) rm.textContent = 'Off we go!'; window.__menuIntro(() => window.__menuGo(true)); };
    const w = await net.connect(code, nameOf(), relay);
    // everyone says who they're playing as; a new arrival gets told by everyone already in
    const hi = (to) => net.send({ t: 'hi', to, name: nameOf(), char: mpChar, v: window.GAME_BUILD, ...(window.RSFriends ? window.RSFriends.hiInfo() : {}) });      // (fc/fu/fp: your friends id, username and picture, for the lobby's ADD FRIEND: js/friends.js)
    const vNum = (v) => String(v || '0').split('.').map(Number).reduce((a, n) => a * 1000 + (n || 0), 0);
    mp.sayHi = () => { net.char = mpChar; hi(); };
    net.on.hi = (m, p) => { if (p) { p.char = m.char; p.name = m.name; if (window.RSFriends) window.RSFriends.fromHi(p, m); } lobby();
      // a mate on a newer version: this copy updates too, so you both see the same things. Behind the loading screen when
      // the next game starts (menu.js updateNow), straight back into this room: never in the middle of the lobby (2.31.261)
      if (m.v && vNum(m.v) > vNum(window.GAME_BUILD) && !window.__updateReady) { window.__updateReady = String(m.v); mpStatus('Your mate has a newer version: yours updates when the game starts.'); } };
    mp.RO.resetOpts(); mp.ready = false; mp.locked = false; mp.seenCards = new Set(); roomChat.length = 0; drawChat(); roomUnread = 0; drawBadge();
    const isBoss = () => !!net.host;
    const sendOpts = (to) => net.send(to ? { t: 'ropts', to, o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 } : { t: 'ropts', o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 });      // (the room only reads "to" near the start)
    // WHAT'S ON, said to one of us who's just come in or who asks: this game, from the moment it's started here (being made still, or not), or that there's none, just what's picked. Behind the loading
    // screen on the way back in itself, it says that too (c: a game may be on its way yet), and about to start its page again (updateNow) it says nothing. While the place is being made net.js asks it (asked) without waiting for the rest of what the room's
    // said, for whoever's been in here with us: a new face waits for the door to be looked at (locked, full), as ever
    mp.tell = (to) => { if (!net.connected) return false; if (going) { if (begun) net.send({ t: 'setup', to, place, mode: mode === 'bossme' ? 'boss' : mode, sky: window.RSSky ? window.RSSky.word() : undefined }); return begun; } if (net.host) mp.sayPick(to, !!window.__seamless && !!document.querySelector('#loadscreen.on')); return true; };
    net.asked = (id) => { if (!begun || !(net.mates.has(id) || net.players.has(id)) || net.out.has(id)) return false; sendOpts(id); return mp.tell(id); };      // (the room's options first: the game's made by them)
    net.on.whatgame = (m, p) => { if (p && net.host && (going || m.b)) mp.tell(p.id); };
    net.on.join = (m) => { hi(m.id); if (isBoss()) { const n = net.players.size + 1, max = Math.min(net.max || 20, mp.RO.optNum('max'));
        const shut = mp.locked && !m.mate; if (shut || n > max) { net.send({ t: 'kick', to: m.id, why: shut ? 'locked' : 'full' }); } else { sendOpts(m.id); tellPlace(m.id); mp.tell(m.id); if (mp.ready) net.send({ t: 'ready', r: 1, to: m.id }); } }
      else if (mp.ready) net.send({ t: 'ready', r: 1, to: m.id });
      sysChat(`${(m.name || 'Someone')} joined`); sndUI('join'); lobby(); };
    // (back in after the line dropped, e.g. a phone away from the browser for a bit: to everyone else that's somebody new coming in,
    // so they're told who's playing again. Left out, a mate back as Chloe stood in everyone's lobby as the drawn Ronnie)
    net.on.welcome = () => { hi(); if (mp.ready) net.send({ t: 'ready', r: 1 }); };
    net.on.leave = (m) => { sysChat('Someone left'); sndUI('leave'); lobby(); }; net.on.host = (m, was) => { if (mp.role) mp.role = net.host ? 'host' : 'join';
      // (we were the host, starting a game, and the room gave hosting away while this page was held up: ask for it back, as the game itself does once it's running, main.js net.on.host)
      if (was && !net.host && m && m.why === 'back' && going) { let n = 0; const ask = () => { if (mp.net !== net || net.host || ++n > 20) return; net.send({ t: 'hostBack' }); setTimeout(ask, 3000); }; ask(); } if (net.host && m && m.from && m.why === 'left') mp.gotHostFrom = { id: m.from, at: Date.now() }; lobby(); if (isBoss()) sendOpts(); };
    // (the host back from a game: their page reloads into the lobby, and while it does the room hands hosting on. If whoever it
    // went to is in the lobby too, they hand it straight back, so the host is still the host)
    net.on.hostBack = (m, p) => { const g = mp.gotHostFrom; if (!net.host || !p || !g || String(g.id) !== String(p.id) || Date.now() - g.at > 120000) return; mp.gotHostFrom = null; net.send({ t: 'giveHost', to: p.id }); };
    // the lobby: ready ticks, the host's room options, chat, the host removing someone (only the host's word counts)
    net.on.pcol = () => lobby();      // (the host's colours for everyone)
    // (the new lobby, js/lobbyui.js: someone's emote there, and the game the host has picked so far. An older copy ignores both)
    mp.hostPick = null;
    net.on.jig = (m, p) => { if (p && Number.isInteger(m.k) && m.k >= -1 && m.k < 4) window.dispatchEvent(new CustomEvent('rs-jig', { detail: { id: String(p.id), k: m.k } })); };
    net.on.pick = (m, p) => { if (net.host || !p || !(p.host || String(p.id) === String(net.hostId))) return; if (m.to && !m.c && mp.noGame) mp.noGame(); if (!PLACES.some(x => x.id === m.place) || !GAME_IDS.includes(m.mode)) return; mp.hostPick = { place: m.place, mode: m.mode }; lobby(); };
    // MAIN MENU in the game, the host bringing everyone (lobbyui.js asks them): each mate's game ends and they're back in the lobby with them
    net.on.tolobby = (m, p) => { if (net.host || !p || !(p.host || String(p.id) === String(net.hostId)) || !(going || start.classList.contains('gone')) || !window.__gameExit) return; window.__gameExit('lobby'); setTimeout(() => { if (window.LobbyUI) window.LobbyUI.toast((p.name || 'The host') + ' brought everyone back'); }, 700); };
    mp.bringAll = () => { if (!net.host || !net.connected) return false; const say = () => net.connected && net.send({ t: 'tolobby' }); say(); const ok = window.__gameExit && window.__gameExit('lobby');
      for (const t of [1500, 4000, 8000]) setTimeout(() => { if (mp.net === net && net.host && !going && !start.classList.contains('gone')) say(); }, t); return ok; };      // (said again for anyone whose line was down for a moment; in the lobby already, it does nothing)
    mp.sayPick = (to, coming) => { if (net.host && net.connected) net.send({ t: 'pick', ...(to ? { to } : {}), place, mode, ...(coming ? { c: 1 } : {}) }); };
    net.on.ready = (m, p) => { if (p) { p.ready = !!m.r; if (m.r) sndUI('ready'); lobby(); } };
    mp.hostPlace = mp.toldPlace = null; net.on.mapis = (m, p) => { if (!p || !p.host || net.host || !ALLPLACES.some(x => x.id === m.place)) return; mp.hostPlace = m.place; getPic(); };      // (the map the host has picked: its loading picture's got ready here too)
    net.on.ropts = (m, p) => { if (!p || !p.host) return; mp.RO.setOpts(m.o); mp.locked = !!m.lock; lobby(); };
    net.on.kick = (m, p) => { if (!p || !p.host || (m.to && m.to !== net.id)) return; const why = m.why === 'locked' ? 'The host has locked the room.' : m.why === 'full' ? 'The room is full.' : 'The host removed you from the room.';
      try { localStorage.removeItem('rs_mp_last'); } catch (e) {} net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; show('mp', -1); mpStatus(why); sndUI('kick'); };
    // (the line's gone for good: this room's open on another tab or device, or getting back in failed for three minutes)
    net.on.gone = (why) => { if (mp.net !== net) return; unmarkRoom(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; show('mp', -1);
      mpStatus(why === 'replaced' ? "You're in this room on another tab or device, so you've left it here." : "Lost the connection to the room. Check your internet, then join again."); sndUI('leave'); };
    net.on.chat = (m, p) => { const st = document.getElementById('start'); if (!st || st.classList.contains('gone')) return; addChat(p ? p.name : 'Someone', String(m.s || '').slice(0, 90)); };      // (in the menus: on the room screen or choosing the game; in the game it's the game's own chat)
    clearInterval(mp.askT); mp.askT = setInterval(() => { if (mp.net !== net) { clearInterval(mp.askT); return; } markRoom(going ? { g: 1, ...(mp.gameInfo || {}) } : { g: 0 }); if (!net.connected) return; if (!isBoss() && !window.__setupSeen && document.querySelector('.screen.on[data-s="room"]')) mp.ask(); }, 3000); mp.ask = () => net.send({ t: 'whatgame', ...(mp.noGame ? { b: 1 } : {}) });      // (a guest waiting in the room keeps asking: a host already playing answers with the game, so nobody's left on "waiting" by a lost message)
    hi(); try { localStorage.setItem('rs_mp_last', JSON.stringify({ code, t: Date.now() })); } catch (e) {}      // (for the REJOIN button, if this page gets closed)
    markRoom({ g: 0 });
    return w;
  }
  $('#mp-host2').addEventListener('click', async () => {
    const { newCode } = await window.getJs('net.js'); let code = newCode();
    mpStatus('Setting up your room…');
    // (a new code that turns out to be someone else's room, with people in it: another code. It used to go in as its "host"
    // with the host's buttons, while the room's real host ran the game)
    try { let w = await mpConnect(code); for (let k = 0; k < 4 && !w.host; k++) { code = newCode(); w = await mpConnect(code); } if (!w.host) throw new Error('no free room');
      mp.role = 'host'; $('#mp-code-chip').textContent = `ROOM ${code}`; mpStatus(''); show('room'); lobby();
    } catch (e) { mpStatus("Couldn't connect. Check your internet and try again."); }
  });
  $('#room-go').addEventListener('click', () => { drawPlace(); show('place'); });
  // ---- the lobby extras
  const roomChat = [];
  const drawChat = () => { const el = $('#room-chat-log'); if (!el) return; el.innerHTML = roomChat.map(c => c.sys ? `<p class="sys">${esc(c.s)}</p>` : `<p><b>${esc(c.who)}:</b> ${esc(c.s)}</p>`).join('') || '<p class="sys">Chat to the room while you wait…</p>'; el.scrollTop = el.scrollHeight; window.dispatchEvent(new Event('rs-chat')); };
  const addChat = (who, s2, mine) => { if (!s2) return; roomChat.push({ who, s: s2 }); if (roomChat.length > 40) roomChat.shift(); drawChat(); if (!mine && !$('#room-chat').classList.contains('open')) { roomUnread++; drawBadge(); } blip(700, 0.04, 'triangle', 0.05); };
  const sysChat = (s2) => { roomChat.push({ sys: 1, s: s2 }); if (roomChat.length > 40) roomChat.shift(); drawChat(); };
  // (six in a row, quickly: no more for 8 s. The game's own chat asks too: mpsync.js. Gives the seconds left, 0: go on)
  const said = { at: [], till: 0 }; window.__chatRest = () => { const now = Date.now(); if (now < said.till) return Math.ceil((said.till - now) / 1000); said.at = said.at.filter(x => now - x < 9000); said.at.push(now); if (said.at.length >= 6) { said.at = []; said.till = now + 8000; window.dispatchEvent(new CustomEvent('rs-chatrest', { detail: 8 })); } return 0; };
  const sendChat = () => { const i = $('#room-chat-in'), t = (i.value || '').trim().slice(0, 90); if (!t || !mp.net) return; { const s = window.__chatRest(); if (s) { i.value = ''; window.dispatchEvent(new CustomEvent('rs-chatrest', { detail: s })); return; } } mp.net.send({ t: 'chat', s: t }); addChat(nameOf(), t, true); i.value = ''; };
  $('#room-chat-send').addEventListener('click', sendChat); $('#room-chat-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
  $('#room-ready').addEventListener('click', () => { if (!mp.net) return; mp.ready = !mp.ready; mp.net.send({ t: 'ready', r: mp.ready ? 1 : 0 }); if (mp.ready) sndUI('ready'); else blip(500, 0.08); lobby(); });
  // the lobby's own sounds (audio.js: joining, leaving, ready, being removed)
  const sndUI = (n) => { window.getJs('audio.js').then(A => { try { A.initAudio(); A.sfx(n, null, 0.7); } catch (e) {} }).catch(() => {}); };
  $('#room-players').addEventListener('click', (e) => { const k = e.target.closest('[data-kick]'); if (!k || !mp.net) return; const p = mp.net.players.get(k.dataset.kick) || [...mp.net.players.values()].find(x => String(x.id) === k.dataset.kick);
    if (!p || !confirm(`Remove ${p.name || 'this player'} from the room?`)) return; mp.net.send({ t: 'kick', to: p.id, why: 'kick' }); sysChat(`${p.name || 'A player'} was removed`); });
  // the host's room options (everyone else sees them, greyed)
  const drawRoomOpts = (boss) => { const el = $('#room-opts'), RO = mp.RO, ob = $('#room-opts-btn'); if (!el || !RO) return;
    ob.hidden = !boss; if (!boss) { if (el.classList.contains('open')) closeSheets(); el.innerHTML = ''; return; }      // (only the host sees the room's options)
    el.innerHTML = `<div class="sh-head"><b data-ic="gear">ROOM OPTIONS</b><button type="button" class="sh-close" data-close="opts" data-ic="close">CLOSE</button></div>` + RO.optList(cardOf(mode)).map(({ d, name, head }) => `${head ? `<h5>${d.ico} FOR ${head}</h5>` : ''}<div class="ro"><span>${d.ico} ${name}</span><div class="seg">${d.vals.map(v => `<button type="button" data-ok="${d.k}" data-ov="${v[0]}" class="${RO.roomOpts[d.k] === v[0] ? 'on' : ''}"${boss ? '' : ' disabled'}>${v[1]}</button>`).join('')}</div></div>`).join('')
      + (boss ? `<button type="button" class="lock${mp.locked ? ' on' : ''}" data-lock="1">${mp.locked ? 'ROOM LOCKED: NOBODY ELSE CAN JOIN' : 'ROOM OPEN: TAP TO LOCK IT'}</button>` : '') + `<p class="note">Options count in this room's games. Playing on your own is always the normal game.</p>`; };
  const sheets = () => [[$('#room-opts-btn'), $('#room-opts')], [$('#room-chat-btn'), $('#room-chat')], [$('#room-count'), $('#room-who')]];
  const toggle = (btn, el, on) => { on = on === undefined ? !el.classList.contains('open') : on;
    for (const [b2, e2] of sheets()) if (e2 !== el && e2.classList.contains('open')) { e2.classList.remove('open'); b2.setAttribute('aria-expanded', 'false'); }      // (one at a time)
    el.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); $('#room-sheet-bg').classList.toggle('on', sheets().some(([, e2]) => e2.classList.contains('open'))); return on; };
  const closeSheets = () => { for (const [b2, e2] of sheets()) { e2.classList.remove('open'); b2.setAttribute('aria-expanded', 'false'); } $('#room-sheet-bg').classList.remove('on'); };
  $('#room-sheet-bg').addEventListener('click', closeSheets);
  $('#room-chat').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheets(); });
  $('#room-who').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheets(); });
  $('#room-count').addEventListener('click', () => { toggle($('#room-count'), $('#room-who')); blip(600, 0.05); });
  $('#room-opts-btn').addEventListener('click', () => { toggle($('#room-opts-btn'), $('#room-opts')); blip(600, 0.05); });
  $('#room-chat-btn').addEventListener('click', () => { if (toggle($('#room-chat-btn'), $('#room-chat'))) { roomUnread = 0; drawBadge(); const l = $('#room-chat-log'); l.scrollTop = l.scrollHeight; } blip(600, 0.05); });
  let roomUnread = 0; const drawBadge = () => { const b = $('#room-chat-badge'); b.hidden = !roomUnread; b.textContent = roomUnread > 9 ? '9+' : String(roomUnread); };
  $('#room-opts').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { closeSheets(); return; } const b = e.target.closest('button'); if (!b || b.disabled || !mp.net || !mp.RO) return;
    if (b.dataset.lock) mp.locked = !mp.locked; else mp.RO.setOpts({ [b.dataset.ok]: b.dataset.ov });
    mp.net.send({ t: 'ropts', o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 }); blip(820, 0.05); lobby(); });
  // INVITE: a link straight into this room (the phone's share sheet, or copied)
  const inviteURL = () => `${location.origin}${location.pathname}?join=${encodeURIComponent(mp.net ? mp.net.code : '')}`;
  const linkMsg = (t) => { const m = $('#room-link-msg'); m.textContent = t; clearTimeout(m._t); m._t = setTimeout(() => { m.textContent = ''; }, 4000); };
  const copyLink = async () => { const u = inviteURL(); try { await navigator.clipboard.writeText(u); linkMsg('Link copied! Paste it to your mates.'); } catch (e) { const t = document.createElement('textarea'); t.value = u; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) {} t.remove(); linkMsg(ok ? 'Link copied! Paste it to your mates.' : u); } };
  $('#room-copy').addEventListener('click', copyLink);
  $('#room-share').addEventListener('click', async () => { if (!mp.net) return; const u = inviteURL();
    if (navigator.share) { try { await navigator.share({ title: 'Ronnie Simulator', text: `Come and eat with me! Room ${mp.net.code}`, url: u }); linkMsg('Invite sent!'); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copyLink(); });
  $('#room-leave').addEventListener('click', () => { closeSheets(); try { localStorage.removeItem('rs_mp_last'); sessionStorage.removeItem('rs_fakes'); } catch (e) {} if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); } if (mp.net) mp.net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; show('mp', -1); });
  $('#mp-code2').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  $('#mp-join2').addEventListener('click', async () => {
    const code = ($('#mp-code2').value || '').toUpperCase().trim();
    if (!/^[A-Z0-9]{4}$/.test(code)) { mpStatus('Type the 4-letter code your mate gave you.'); return; }
    if (!mp.picked) { mp.pendingJoin = code; pickFirst(); return; }      // (never into a room without picking who you are)
    mpStatus('Connecting…');
    try { const w = await mpConnect(code); mp.role = 'join';
      if (w.host) { mpStatus(`Nobody's in room <b>${code}</b> yet. Check the code with your mate.`); mp.net.leave(); mp.net = null; mp.role = null; lobby(); return; }
      mpStatus(''); show('room'); lobby();
    } catch (e) { mpStatus(e && e.why === 'full' ? `Room <b>${code}</b> is full: ${(mp.net && mp.net.max) || 20} players are already in it.` : e && /full/.test(e.message) ? `Couldn't get into room <b>${code}</b>: it's full (${(mp.net && mp.net.max) || 20} players), or it couldn't be reached.` : "Couldn't connect. Check your internet and try again."); }      // (the 13th: told the room's full, not to check their internet)
  });

  // THE GAME ENDED WHILE THE PHONE HAD IT CLOSED: out of the room, the loading screen down, and the menus' home saying so in
  // plain words (js/lobbyui.js ended; with no lobby screens, the room page's own line). The room's still offered (REJOIN)
  const giveUp = (code) => { const n = mp.net; try { sessionStorage.removeItem('rs_autogo'); sessionStorage.removeItem('rs_back'); sessionStorage.removeItem('rs_fakes'); } catch (e) {}
    if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); }
    unmarkRoom(); mp.net = null; mp.role = null; if (n) try { n.leave(); } catch (e) {} $('#mp-code-chip').textContent = '';
    const ls = document.getElementById('loadscreen'); if (ls) ls.classList.remove('on', 'fade'); window.__seamless = null; try { if (window.LoadArt && window.LoadArt.stop) window.LoadArt.stop(); } catch (e) {}
    offerRejoin(code); sayEnded(); };
  const ENDED = "Your phone closed the game and couldn't get back in, so the game ended.";
  const sayEnded = () => { const lob = window.LobbyUI && document.documentElement.classList.contains('lob'); show(lob ? 'players' : 'mp', -1); if (lob) window.LobbyUI.ended(ENDED); else mpStatus(ENDED); };
  const offerRejoin = (code) => { const b = $('#rejoin-btn'); b.hidden = false; b.querySelector('b').textContent = code;
    b.onclick = () => { b.hidden = true; mpStatus('Getting you back in…'); show('mp'); rejoin(code); }; };

  // back to the lobby after a game (?lobby=CODE): straight back into the same room, as the same name and character
  // straight back into a room: after an update (?lobby=CODE), or the REJOIN button (a phone that closed the page, or
  // dropped out of the game). The room knows this device: name, score and progress come back
  const rejoin = async (code) => {
    // (whoever was the host is still the host: the room hands "host" on to someone else while their page reloads)
    let was = false; try { was = sessionStorage.getItem('rs_was_host') === '1'; } catch (e) {}
    // (back in behind the loading screen (menu.js updateNow): it stays up until the game starts; if it never does, the room)
    // (off again with no game: the next one's a new one, not still the way back into this: index.html rs_back)
    const sm = window.__seamless, lsOff = () => { if (!going) { const ls = document.getElementById('loadscreen'); if (ls) ls.classList.remove('on'); window.__seamless = null; try { sessionStorage.removeItem('rs_back'); } catch (e) {} if (window.LobbyUI) window.LobbyUI.stage(); } };
    // THE PHONE CLOSED A GAME IN A ROOM (index.html __autoRejoin): back into it, or it's over: the menus, saying so. Never left
    // behind the loading screen, or sat in a room nobody's in
    const ar = window.__autoRejoin, back = ar && ar.g && !mp.backDone ? ar : null, ft0 = fakesSaved(), alone = !back || !back.n || !!(ft0 && ft0.code === code && ft0.n > 0); mp.backDone = true; let over = false, mine = false;      // (mine: the host's own page, about to start its game again for everybody)
    const end = () => { if (over || going || window.__setupSeen) return; over = true; giveUp(code); };
    // HOW LONG THE LOADING SCREEN'S KEPT UP WAITING TO HEAR WHAT'S ON: by what's heard, never by the clock (a quarter of a minute on it put a phone in the lobby with its game still being made at the
    // host's, and ten seconds put a slow one out of a game that was on, 2.31.541). Counted is QUIET, only while this page is free to hear (net.js spare: half a second at most for each look):
    //   on the way into the room   nothing new for 20 s: no file come in, the line no further
    //   in it, the host not heard  their page beats every 2.4 s, in the menus, making a game or playing one. 8 s of nothing in the middle of a game and they're gone, or as good as. Closed as the game
    //                              loaded it's a minute: theirs may be held up making it (15 s if there's nobody there at all). An update's going on is 45
    //   in it, the host heard      they say what's on when they're asked (every 3 s), being made or not, or that nothing is (noGame): straight away. One on an older version doesn't until it's made, but
    //                              its beats say it's making one (sigHold): waited for. Heard for 12 s, making nothing and saying nothing: no game to go back to, so the lobby
    if (sm || back) { let q = 0, there = 0, was = '', joined = false, at = performance.now(); const files = filesIn();
      const T = setInterval(() => { const now = performance.now(), n = mp.net, dt = Math.min(now - at, 500); at = now; if (over || going || window.__setupSeen || !document.querySelector('#loadscreen.on')) { done(); return; }
        if (joined && !n) { done(); lsOff(); return; }      // (put out of the room while it waited, and told why: menu.js net.on.kick, gone)
        const on = !!n && n.status === 'on', h = on && !n.host ? n.players.get(n.hostId) : null, sign = on ? 'in ' + (h ? h.heard : n.players.size) : (n ? n.status : '') + files.n; joined = joined || on; if (sign !== was) { was = sign; q = 0; } else q += dt;
        if (h && !(h.sigHold > now) && q < 3000) there += dt;
        const most = !on ? 20000 : !back ? 45000 : !back.l ? 8000 : h ? 60000 : 15000; if (q >= most || there >= 12000) { done(); if (back && there < 12000 && !(back.l && joined)) end(); else lsOff(); } }, 250), done = () => { clearInterval(T); files.stop(); mp.noGame = null; };
      mp.noGame = () => { if (over || going || mine || window.__setupSeen) return; done(); lsOff(); if (window.LobbyUI) setTimeout(() => window.LobbyUI.toast('That game ended'), 300); }; }
    try { const w = await mpConnect(code), net = mp.net; if (over) { if (net) net.leave(); mp.net = null; return; } mp.role = w.host ? 'host' : 'join'; $('#mp-code-chip').textContent = `ROOM ${code}`; show('room'); lobby(); if (!w.host) mp.ask();      // (what's on? Now, not at the next go round)
      // (hosting went to someone else while this page reloaded: ask for it back, for a little while, until whoever has it is
      // in the lobby to hand it over. Never just acting as the host: two hosts in one room each started their own game)
      if (was && !w.host) { let n = 0; const ask = () => { if (mp.net !== net || net.host || window.__setupSeen || ++n > 40) return; net.send({ t: 'hostBack' }); setTimeout(ask, 3000); }; ask(); }
      // (the host's page updated as it started a game (updateNow): once it's the host again, that game starts, for everyone)
      let ag = null; try { ag = JSON.parse(sessionStorage.getItem('rs_autogo') || 'null'); sessionStorage.removeItem('rs_autogo'); } catch (e) {}
      if (ag && was && Date.now() - ag.t < 120000 && typeof ag.place === 'string' && typeof ag.mode === 'string') { mine = true; let n = 0; const tryGo = () => { if (mp.net !== net || window.__setupSeen || window.__gameOn || ++n > 120) return;
        if (!net.host || !(alone || net.players.size)) {      /* (everybody's gone since: no game to go back to) */ setTimeout(tryGo, 500); return; } place = ag.place; mode = ag.mode; window.__menuGo && window.__menuGo(true); }; setTimeout(tryGo, 600); }
      const ft = fakesSaved(); if (ft && ft.code === code && ft.n > 0) startFakes(code, ft.n);      // (a developer's test room: its fake players come back too)
    } catch (e) { if (over) return; if (back) { end(); return; } unmarkRoom(); lsOff(); show('mp'); mpStatus("Couldn't get back into the room. Check your internet and try again."); }
  };
  // ---- DEVELOPER MODE'S TEST ROOM: fake players (fakeplayers.js) in a real room, so every mode can be tried with a
  // crowd on your own. Opened from the dev panel (?devmp=N); kept for this tab's session, so they come back after each game
  const fakesSaved = () => { try { return JSON.parse(sessionStorage.getItem('rs_fakes') || 'null'); } catch (e) { return null; } };
  const saveFakes = () => { try { const f = window.__fakes; if (f && f.code) sessionStorage.setItem('rs_fakes', JSON.stringify({ code: f.code, n: f.bots.length, pids: f.pids() })); else sessionStorage.removeItem('rs_fakes'); } catch (e) {} };
  async function startFakes(code, n) {
    const m = await window.getJs('fakeplayers.js'), ft = fakesSaved();
    if (window.__fakes) window.__fakes.stop();
    window.__fakes = m.startFakePlayers(code, n, window.__relay || undefined, ft && ft.code === code ? ft.pids || [] : []);
    saveFakes(); drawFakes();
  }
  const drawFakes = () => { const el = $('#room-fakes'); if (!el) return; const f = window.__fakes; el.hidden = !f;
    // (the phone closed the game last time? what it was doing then, for whoever's testing: it's in the crash report too)
    { const lk = $('#room-lastkill'); let k = null; try { k = JSON.parse(localStorage.getItem('rs_lastkill') || 'null'); } catch (e) {}
      if (lk) { const fresh = k && Date.now() - k.at < 6 * 3600 * 1000; lk.hidden = !f || !fresh;
        if (f && fresh) lk.innerHTML = `<b>\uE05A LAST TIME YOUR PHONE CLOSED THE GAME</b><br>while: ${String(k.st || 'unknown').replace(/</g, '')}${k.p ? ' · ' + k.p : ''}${k.md ? ' · ' + k.md : ''}${k.fk ? ' · ' + k.fk + ' fake players' : ''}${k.mem ? ' · ' + k.mem + 'MB' : ''} · v${String(k.v || '?').replace(/</g, '')}`; } }
    if (f) el.querySelector(':scope > b').textContent = f.bots.length; };
  $('#room-fakes').addEventListener('click', (e) => { const b = e.target.closest('button'); const f = window.__fakes; if (!b || !f) return;
    if (b.dataset.f === 'x') { f.stop(); window.__fakes = null; try { sessionStorage.removeItem('rs_fakes'); } catch (er) {} drawFakes(); return; }
    f.set(f.bots.length + (+b.dataset.f)); saveFakes(); drawFakes(); blip(700, 0.04); });
  // (the dev panel's MULTIPLAYER TEST: host a new room and fill it)
  { let req = null, ok = false; try { req = JSON.parse(sessionStorage.getItem('rs_devmp_req') || 'null'); ok = sessionStorage.getItem('rs_devmp_ok') === '1'; } catch (e) {}
    // (asked for in the address, or in this tab's storage in the last two minutes: the address can be lost on the way,
    // by an update reload or an old copy of the page, and you'd just have landed on the title screen)
    let n = Math.min(19, +(q.get('devmp') || 0) || (req && Date.now() - req.t < 120000 ? +req.n || 0 : 0));
    // (the request stays in the tab, and the address keeps ?devmp, until the room's really open: the update check can reload
    // the page into a newer version part-way through setting up, and that reload used to land on the title screen)
    const open = async () => {
      show('mp'); mpStatus(`\uE027 Setting up a test room with ${n} fake player${n === 1 ? '' : 's'}…`);
      try { const { newCode } = await window.getJs('net.js'); const code = newCode();
        await mpConnect(code); mp.role = 'host'; $('#mp-code-chip').textContent = `ROOM ${code}`; mpStatus(''); show('room'); lobby();
        try { sessionStorage.removeItem('rs_devmp_req'); history.replaceState(null, '', location.pathname); } catch (e) {}
        try { sessionStorage.removeItem('rs_fakes'); } catch (e) {} await startFakes(code, n);
      } catch (e) { console.warn('test room', e); try { window.__crash && window.__crash('caught', e, { where: 'dev test room' }); } catch (er) {}
        show('mp'); mpStatus(`Couldn't set up the test room (${String(e && e.message || e).slice(0, 80)}). <button type="button" id="devmp-retry" class="midbtn">\uE006 TRY AGAIN</button>`);
        const rb = document.getElementById('devmp-retry'); if (rb) rb.addEventListener('click', () => open()); } };
    if (n > 0 && ok) { window.__devmpOpening = true; setTimeout(open, 0); if (q.get('devmp')) window.bootDone(); }
    // (2.31.341: the dev panel's OPEN TEST ROOM in a game, on this page: the game's taken down (main.js exitGame) and the
    // room opens here, instead of loading the page again with ?devmp)
    window.__devmpOpen = (k) => { n = Math.max(1, Math.min(19, +k || 1)); try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} open(); }; }
  // ---- THE PHONE'S BACK (2.31.261: the game stays on its page, like an app). One spare step in the page's history (put
  // there with your first tap, and again after each use): in a game, the pause menu (main.js __gameBack); in the menus, an
  // open panel closes, or the screen's own BACK; on the title it's the browser's back, as normal (out of the game)
  {
    let armed = false;
    const arm = () => { if (armed) return; armed = true; try { history.pushState({ rs: 1 }, ''); } catch (e) {} };
    addEventListener('pointerdown', arm, { capture: true }); addEventListener('keydown', arm, { capture: true });
    addEventListener('popstate', (e) => {
      if (e.state && e.state.rs) { armed = true; return; }      // (forward onto it again)
      armed = false;
      if (going && !start.classList.contains('gone')) { arm(); return; }      // (loading: nothing)
      if (start.classList.contains('gone')) { try { if (window.__gameBack) window.__gameBack(); } catch (er) { console.warn('back', er); } arm(); return; }
      const fr = document.getElementById('fr-modal') || document.getElementById('fr-notes');
      if (fr && window.RSFriends) { try { window.RSFriends.close(); const n = document.getElementById('fr-notes'); if (n) n.remove(); } catch (er) {} arm(); return; }
      if (sheets().some(([, el]) => el && el.classList.contains('open'))) { closeSheets(); arm(); return; }
      if (window.LobbyUI && window.LobbyUI.back()) { arm(); return; }      // (the new lobby: a pop-up closes, a page goes back to the lobby)
      if (current === 'title') { try { history.back(); } catch (er) {} return; }
      if (current !== 'room') { const b = $(`.screen[data-s="${current}"] .backbtn[data-back]`); if (b) b.click(); }
      arm();
    });
  }
  // FRIENDS' JOIN (friends.js): into a mate's room on this page, out of any game or room you're in first (2.31.261: it
  // loaded the page again with ?join=)
  window.__menuJoin = (code) => {
    if (!/^[A-Z0-9]{4}$/.test(code || '')) return;
    if (start.classList.contains('gone') && window.__gameExit) window.__gameExit('title', { leaveRoom: true });
    else if (mp.net) { try { sessionStorage.removeItem('rs_fakes'); } catch (e) {} if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); } mp.net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; }
    closeSheets(); $('#mp-code2').value = code; mp.pendingJoin = code; pickFirst();
  };
  // an invite link (?join=CODE): straight into that room (after your name and who you're playing as, if it's your first time)
  const joinCode = (q.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (joinCode.length === 4 && !q.get('lobby') && !q.get('go')) setTimeout(() => { try { history.replaceState(null, '', location.pathname); } catch (e) {}
    $('#mp-code2').value = joinCode; mp.pendingJoin = joinCode;
    pickFirst(); }, 700);      // (a friend's JOIN, an invite, a link: who you're playing as first, every time)
  if (q.get('lobby')) setTimeout(() => { const code = q.get('lobby').toUpperCase().slice(0, 6); try { history.replaceState(null, '', location.pathname); } catch (e) {} rejoin(code); }, 600);
  // (this tab was in a room when its page closed on it (index.html __autoRejoin): straight back in, as the REJOIN button
  // would. The host's page asks for hosting back, and starts the game it was in again for everyone, as after an update)
  else if (window.__autoRejoin && window.__autoRejoin.code) setTimeout(() => { const r = window.__autoRejoin, code = String(r.code).toUpperCase().slice(0, 6);
      try { sessionStorage.setItem('rs_was_host', r.host ? '1' : ''); if (r.host && r.g && r.place && r.mode) sessionStorage.setItem('rs_autogo', JSON.stringify({ place: r.place, mode: r.mode, t: Date.now() })); } catch (e) {}
      if (!window.__seamless) { mpStatus('Getting you back in…'); show('mp'); } rejoin(code); }, 600);
  else { let last = null; try { last = JSON.parse(localStorage.getItem('rs_mp_last') || 'null'); } catch (e) {}
    if (last && last.code && Date.now() - last.t < 30 * 60000) offerRejoin(last.code);
    if (window.__gameEnded) setTimeout(sayEnded, 600); }      // (it closed on us again on the way back in: index.html)
  // ---- THE GAME CLOSED ON YOU: if the phone shut the game (or it hit an error) in the last 15 minutes, the title screen
  // says what it was doing, so it can be told to whoever's fixing it (crash.js keeps rs_lastkill and rs_lasterr)
  if (!quick && !q.get('lobby')) { const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    const fresh = (o) => o && o.at && Date.now() - o.at < 15 * 60000, kill = get('rs_lastkill'), err = get('rs_lasterr'), clean = (t) => String(t || '').replace(/[<>&]/g, '').slice(0, 160);
    if (fresh(kill) || fresh(err)) { const box = document.createElement('div'); box.id = 'last-close';
      // a small yellow circle (a red count in its corner) in the corner row, left of the last button there (cog, trophy,
      // FRIENDS: it sat right on FRIENDS once that came in); tap it for the details, or the circle again folds them away, CLEAR gets rid of it
      box.style.cssText = 'position:absolute;top:calc(max(12px, env(safe-area-inset-top)) + 5px);right:calc(max(12px, env(safe-area-inset-right)) + 160px);z-index:6;pointer-events:auto';
      const lines = [];
      if (fresh(kill)) lines.push(`<b>\uE05A YOUR PHONE CLOSED THE GAME</b><br>while: ${clean(kill.st) || 'unknown'}${kill.p ? ' · ' + clean(kill.p) : ''}${kill.md ? ' · ' + clean(kill.md) : ''}${kill.fk ? ' · ' + (+kill.fk) + ' fake players' : ''}${kill.mem ? ' · ' + (+kill.mem) + 'MB' : ''} · v${clean(kill.v)}`);
      if (fresh(err)) lines.push(`<b>\uE05A LAST ERROR</b> (${clean(err.k)}${err.md ? ' · ' + clean(err.md) : ''}): ${clean(err.m)}${err.s ? ' · ' + clean(err.s) : ''}`);
      box.innerHTML = `<button type="button" class="lc-dot" aria-label="${lines.length} problem${lines.length > 1 ? 's' : ''}: show details" style="position:relative;display:block;margin-left:auto;width:34px;height:34px;border:2px solid #111;border-radius:50%;background:#ffd400;font:16px/1 Arial;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.45)">\uE05A<span class="lc-n" style="position:absolute;right:-6px;top:-6px;min-width:17px;height:17px;box-sizing:border-box;padding:0 4px;border-radius:9px;border:1.5px solid #fff;background:#e11;color:#fff;font:900 10px/14px Arial;text-align:center">${lines.length}</span></button>`
        + `<div class="lc-more" hidden style="position:fixed;top:calc(max(12px, env(safe-area-inset-top)) + 52px);right:max(12px, env(safe-area-inset-right));width:min(260px, calc(100vw - 24px));max-height:max(110px, calc(30vh - 66px));overflow:auto;box-sizing:border-box;padding:6px 28px 6px 8px;border-radius:10px;background:#ffd400;color:#111;font:700 11px/1.3 Arial,sans-serif;text-align:left;overflow-wrap:anywhere;box-shadow:0 2px 8px rgba(0,0,0,.4)">${lines.join('<br>')}`
        + '<br><button type="button" class="lc-clear" style="margin-top:6px;border:0;border-radius:6px;background:#111;color:#fff;font:900 11px Arial;padding:5px 10px">CLEAR</button>'
        + '<button type="button" class="lc-x" aria-label="Minimise" style="position:absolute;right:3px;top:3px;width:24px;height:24px;border:0;border-radius:50%;background:#111;color:#fff;font:900 11px Arial">\uE04C</button></div>';
      const more = box.querySelector('.lc-more');
      box.querySelector('.lc-dot').addEventListener('click', () => { more.hidden = !more.hidden; });
      box.querySelector('.lc-x').addEventListener('click', () => { more.hidden = true; });
      box.querySelector('.lc-clear').addEventListener('click', () => { box.remove(); try { localStorage.removeItem('rs_lastkill'); localStorage.removeItem('rs_lasterr'); } catch (e) {} });
      const ts = $('#cog'); if (ts && ts.parentNode) ts.parentNode.insertBefore(box, ts.nextSibling);
      // (just left of whichever corner button is furthest left, re-checked as they come and go: never on top of one)
      const place = () => { if (!box.isConnected) return; const row = ['#cog', '#lb-open', '#fr-open'].map(x => $(x)).filter(e => e && (e.checkVisibility ? e.checkVisibility() : e.getClientRects().length) && e.getBoundingClientRect().top < 120);
        const par = box.offsetParent || document.documentElement, R = par.getBoundingClientRect().right;
        if (row.length) box.style.right = Math.round(R - Math.min(...row.map(e => e.getBoundingClientRect().left)) + 8) + 'px'; setTimeout(place, 1000); };
      place(); } }

  // ---------------------------------------------------------------- HOW: tabs (opens on your device's tab)
  const pickTab = (id) => {
    $$('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.p === id));
    $$('.howpane').forEach(p => p.classList.toggle('on', p.dataset.p === id));
  };
  $$('.tabs button').forEach(b => b.addEventListener('click', () => { pickTab(b.dataset.p); blip(560, 0.05); }));
  const touchy = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
  pickTab(touchy ? 'flat' : 'pc');
  // the title's devices row: the one you're on lights up (a headset's ENTER VR button is shown by index.html once Ronnie's loaded)
  const devOn = (d) => $$('#devrow .dev').forEach(x => x.classList.toggle('on', x.dataset.d === d));
  devOn(touchy ? 'touch' : 'pc');
  // (VR is paused, config.js VR_ENABLED: the QUEST icon, the HEADSET tab and ENTER VR stay hidden unless html.vr-on, and nothing asks for a headset)
  window.getJs('config.js').then(C => { if (!C.vrOn()) return; document.documentElement.classList.add('vr-on');
    try { if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(v => { if (v) { devOn('vr'); pickTab('vr'); } }).catch(() => {}); } catch (e) {}
  }).catch(() => {});

  // ---------------------------------------------------------------- start the game
  // (a Promise of the next game picked: made again each time a game ends and the menus come back, __menuBack below)
  let menuResolve = null, going = false, begun = false;      // (begun: a game's on its way here, and it isn't the page starting again first, updateNow)
  window.ronnieMenu = new Promise((r) => { menuResolve = r; });
  {
    const go = (instant) => {
      if (going) return; going = true; window.__playAt = performance.now(); window.__crashSel = { place, mode }; if (window.LobbyUI) window.LobbyUI.away();      // (the lobby's 3D people let go of before the game's are made)
           // (a crash report while it loads says where and what: crash.js)
      // (an update waiting (a newer version found, or the graphics lost while in the menus): put on now, behind this
      // loading screen, straight into this game or back into this room. Never in the middle of a game or a menu)
      // (and the safety net: the page's memory crept up over games, main.js __memNet: it starts afresh the same way)
      try { const mem = window.__memNet && window.__memNet(!!(mp.net && mp.net.connected), place); window.__memLast = mem; if (mem && mem.why && !window.__needReload) window.__needReload = 'memory: ' + mem.why; } catch (e) {}
      if ((window.__updateReady || window.__needReload) && updateNow(place, mode)) return; begun = true;
      if (window.ronnieHero && window.ronnieHero.inVR && window.ronnieHero.handOff) window.ronnieHero.handOff();   // (in the headset: the game carries on in the same VR session)
      try { if (place !== 'grid' && !devWas) localStorage.setItem('rs_menu', JSON.stringify({ place, mode })); } catch (e) {}      // (developer mode's map isn't your pick)
      if (window.ronnieMP && window.ronnieMP.role && window.ronnieMP.net && window.ronnieMP.net.host) window.ronnieMP.net.send({ t: 'setup', place, mode: mode === 'bossme' ? 'boss' : mode, sky: window.RSSky ? window.RSSky.coming() : undefined });   // everyone waiting in the lobby comes too
      let finished = false;
      const finish = () => { if (finished) return; finished = true;
        start.classList.add('gone');
        if (window.ronnieHero) window.ronnieHero.stop();
        document.body.classList.add('ready');
        const p = ALLPLACES.find(p => p.id === place), m = modeInfo(mode);
        const tag = document.getElementById('ready-tag'); if (tag) tag.textContent = `${p.name} · ${m.name}`;
        fillCard(p, m); window.__seamless = null;
        // (coming back after the phone closed it: a load that gets no further for a minute is given up on, never waited for for ever. No further: no new step, nothing being made (breath.js) and
        // no file of the game's come in (the friends list asks the server for news all the while). By the step alone a slow phone was put out of a game it was still making, 2.31.517. Half an hour on one step is the end of it whatever's going on: it was six minutes, and a place has taken a slow machine longer than that, getting on with it all the while (js/breath.js))
        if (window.__autoRejoin && window.__autoRejoin.g && !window.__backWatch) { let was = '', n = 0; let on = '', all = 0; const files = filesIn(), t = window.__backWatch = setInterval(() => { const s = window.__crashStep || '', k = (window.__turns || 0) + '/' + files.n; if (!document.querySelector('#loadscreen.on')) { clearInterval(t); files.stop(); return; } if (document.hidden) return; if (s !== was) { was = s; on = k; n = all = 0; return; } all++; if (k !== on && all < 1800) { on = k; n = 0; return; }
          if (++n >= (window.__backLimit || 60)) { clearInterval(t); unmarkRoom(); try { sessionStorage.removeItem('rs_back'); sessionStorage.removeItem('rs_fakes'); sessionStorage.setItem('rs_ended', '1'); } catch (e) {} window.__noNavCount = (window.__noNavCount || 0) + 1; location.replace(location.pathname); } }, 1000); }
        menuResolve({ place, mode });
      };
      try { if (instant !== true) chompSfx(); } catch (e) {}
      // straight away: the button squashes and a loading screen comes up (with its own animation), THEN the
      // heavy level-building starts, so the screen never just freezes on you. (Nothing on the way can stop it: a
      // loading-screen hiccup used to leave LET'S EAT doing nothing for ever, not even loading)
      // (RACE A MATE on your own: its own first page straight over it, and the loading goes on behind: js/trolley/index.js front, main.js runGame. Not if nobody's tapped since the page was loaded: PLAY has to be tapped for a phone to give any sound)
      window.__first = mode === 'trolley' && !(mp.net && mp.net.connected) && navigator.userActivation && navigator.userActivation.hasBeenActive && !document.body.classList.contains('vr-capable') ? window.getJs('trolley/index.js').then(m => m.front(mp.net)).catch(e => { console.warn('the first page', e); return null; }) : null;
      if (window.__first && window.__holdFor) window.__holdFor(window.__first.then(() => new Promise(r => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 120); })));      // (whatever's half made behind the lobby waits till it's on the screen: js/breath.js)
      const ls = document.getElementById('loadscreen');
      try { if (ls) showLoading(ls, place, mode); } catch (e) { console.warn('loading screen', e); try { ls.classList.add('on'); } catch (e2) {} }
      // (in a room: this tab's mark says it's in this game now, with the loading screen's look; the room's told it's loading)
      // (on your own: the address is this game's now, so a page loaded again comes back into it. History's own entry is kept)
      try { if (!(mp.net && mp.net.code)) history.replaceState(history.state, '', gameUrl(place, mode).toString()); } catch (e) {}
      try { const n = mp.net; if (n && n.code) { mp.gameInfo = { place, mode, ...lsLook() }; markRoom({ g: 1, ...mp.gameInfo }); n.loadingNow(); } } catch (e) {}
      try { $('#go').classList.add('pressed'); } catch (e) {}
      // (in the headset the page's own animation frames are paused, so don't wait for one: that's why PLAY did nothing in
      // VR. On a phone a frame can be held back too (Low Power Mode, a page that's just come back), so there's a backstop)
      if (window.ronnieHero && window.ronnieHero.inVR) setTimeout(finish, 60);
      // (and the loading screen's people ready to show first, js/loadart.js: once the level's being built nothing new gets drawn)
      else { const shown = () => { let r = null; try { r = window.LoadArt && window.LoadArt.ready && window.LoadArt.ready(); } catch (e) {} return Promise.race([r || Promise.resolve(), new Promise((ok) => setTimeout(ok, 600))]).then(() => { const o = window.LoadInk && window.LoadInk.on; return o && !o.at ? Promise.race([o.shown, new Promise((ok) => setTimeout(ok, 700))]) : null; }); };      // (its picture not here yet (a first visit on a slow line): a moment more for it, before the build holds the page up)
        requestAnimationFrame(() => requestAnimationFrame(() => shown().then(() => setTimeout(finish, 60)))); setTimeout(finish, window.LoadInk && window.LoadInk.on && !window.LoadInk.on.at ? 1500 : 850); }
    };
    // DEVELOPER MODE from the settings cog: its free roam on the map picked, started here like any game (it used to load
    // the page again: on an iPhone a second's freeze and a fresh page). Out of a room first (developer mode is on your own;
    // a room's host would take everyone with it). False: not now (a game's on or on its way), so the caller does it the old way
    devStart = (pl) => {
      if (going || start.classList.contains('gone') || window.__gameOn) return false;
      if (!devWas) devWas = { place, mode };
      if (mp.net) { try { sessionStorage.removeItem('rs_fakes'); } catch (e) {} if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); } mp.net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; }
      $('#settings').hidden = true; $('#dev-maps').hidden = true;      // (the code's asked for again next time, as on a new page)
      // (straight from the title: the 3D Ronnie there stops drawing now, as he does when you leave the title for the pickers,
      // so the loading screen comes up at once and the level isn't built while he's still being drawn every frame)
      if (window.ronnieHero) try { window.ronnieHero.pause(); } catch (e) {}
      place = ALLPLACES.some(p => p.id === pl) ? pl : 'grid'; mode = place === 'cage' ? 'fives' : place === 'bowl' ? 'salad' : 'roam';
      go(); return true;
    };
    // ---- LOADING: LOADING, the place and mode, a drawing of the place, the pint filling, one funny line
    // ROCKET LEAGUE's three arenas: in a room with one set, the picture's that one's. Its name's in the heading only when it's both where you're going and what's in the picture (on your own you pick again in the garage)
    const ARENA = { salad: ['THE SALAD BOWL', ['dusk', 'night']], oyster: ['THE OYSTERFLEET', ['oyster']], waterside: ['WATERSIDE', ['waterside']] }, inRoom = () => !!(mp.net && mp.net.connected);
    const arena = () => { if (inRoom()) return Object.keys(ARENA)[mp.RO ? mp.RO.optNum('sbar') : 3] || ''; try { const a = JSON.parse(localStorage.getItem('rs_salad') || '{}').o.arena; return ARENA[a] ? a : 'salad'; } catch (e) { return 'salad'; } };
    // (RACE A MATE's is Lidl with the squad's cars outside; nobody else's Lidl is)
    let shown = null; if (window.LoadInk) window.LoadInk.only = (place) => (place === 'shop' ? ((shown || mode) === 'trolley' ? ['race'] : window.LoadInk.looks('shop').filter(x => x !== 'race')) : place === 'bowl' && inRoom() && ARENA[arena()] ? ARENA[arena()][1] : null);
    const nameOf = (p, drawn) => { if (p.id !== 'bowl' || !drawn) return p.name; const A = ARENA[arena()]; return A && A[1].includes(window.LoadInk.coming(p.id)) ? A[0] : ''; };
    const showLoading = (ls, place, mode) => { shown = mode;
      const p = ALLPLACES.find(p => p.id === place) || ALLPLACES[0], m = modeInfo(mode), card = CARDS[mode] || CARDS[cardOf(mode)] || CARDS.everyone;
      ls.style.setProperty('--ac', card.ac); ls.style.setProperty('--ac2', card.ac2); if (p.bg) ls.style.setProperty('--lsbg', p.bg);
      const drawn = window.LoadInk && window.LoadInk.places.includes(p.id) && !(window.ronnieHero && window.ronnieHero.inVR);      // (the drawn places have their own icon beside the name, index.html)
      $('#ls-place').textContent = `${drawn ? '' : p.ico + ' '}${[nameOf(p, drawn), m.name].filter(Boolean).join(' · ')}`.split(' · ').map(x => x.replace(/ /g, '\u00a0')).join(' · ');      // (it only wraps between the parts, never mid-name: 'WITH / THE SQUAD')
      const sm = window.__seamless; $('#ls-hint').textContent = sm && sm.hint && sm.place === place ? sm.hint : pickSplash(); $('#ls-hint').classList.toggle('long', $('#ls-hint').textContent.length > 44);      // (one funny line, a new one each load; the same one straight after the page started again behind it)
      ls.classList.remove('no3d', 'fade'); ls.classList.add('on');
      if (window.LoadArt) { try { window.LoadArt.start($('#ls-art'), place, mode); window.LoadArt.bar.reset(); } catch (e) { console.warn('loading picture', e); } }      // (the place you're going to, drawn: loadart.js)
      window.__ls('squad');
    };
    const SPLASH = ['Ronnie is warming up his jaw...', 'Tommy has still never caught anything thrown at him.', 'Lewis is out the front checking his car. Again.',
      'Harry is on the apps. Swiping right. On everyone.', 'Aidan is three Guinness deep and growing a beard.', 'Dylan\'s knee is fine. Probably.',
      'Ben is checking his hairline in the window.', 'Ethan is mid FIFA rage. Give him a minute.', 'Lewis made a protein shake. It makes you grow FASTER.',
      'Ronnie has not eaten for at least four minutes.', 'Ian says the burgers are "nearly done".', 'Tommy is asking if anyone has a charger.',
      'Fruit bounces. Burgers go splat.', 'Chew first, apologise later.', 'Ronnie has seen a kebab. There is no stopping him.',
      'Harry says she is "just a friend".', 'Aidan has opinions about the chips.', 'Ben has gone for one pint. One.',
      'Dylan is stretching before the buffet.', 'Ethan blames the controller.', 'Lewis has a mate who knows a guy.',
      'Ronnie\'s belt has been let out another notch.', 'Someone told Tommy to be quiet. He heard "louder".', 'Quick bites build a COMBO.',
      'Ian is guarding the grill with his life.', 'Ronnie was told "just a starter".', 'Harry is sending a voice note. It is four minutes long.',
      'Aidan forgot his wallet. Again.', 'Ben swears he is not hungry. Ben is lying.', 'Dylan has a plan. It involves gravy.',
      'Ethan says it is lag. It is not lag.', 'Lewis is parked across two spaces.', 'The squad is sharing a bag of chips. Ronnie is not sharing.',
      'Tommy fell over. Nobody saw. Everybody saw.', 'Ronnie is just resting his eyes between courses.', 'Mind the gap between the burger and the bun.',
      'Ronnie has already picked his second dinner.', 'Someone hide the dessert menu from Ronnie.'];
    const pickSplash = () => { let last = -1; try { last = +localStorage.getItem('rs_splash'); } catch (e) {}
      let i = Math.floor(Math.random() * SPLASH.length); if (i === last) i = (i + 1 + Math.floor(Math.random() * (SPLASH.length - 1))) % SPLASH.length;      // (never the same twice running)
      try { localStorage.setItem('rs_splash', String(i)); } catch (e) {} return SPLASH[i]; };
    window.__splash = SPLASH;      // (tests)
    window.__lsShow = (place, mode) => showLoading(document.getElementById('loadscreen'), place, mode);      // (tests)
    window.__playPoster = (place, md, room = false) => { const p = ALLPLACES.find(x => x.id === place) || ALLPLACES[0]; if (window.PlayPoster) window.PlayPoster.fill(document.getElementById('ui'), { p, m: modeInfo(md), mode: md, art: cardOf(md), room }); };      // (tests: the PLAY poster for any game)
    window.__gameIds = GAME_IDS;
    // ---- each game's colours and key facts (the loading screen; the PLAY screen's poster is js/playposter.js)
    const CARDS = {
      everyone: { ac: '#ffd400', ac2: '#ff8a00', chips: [['\uE000', 'Eat it all'], ['\uE0A8', 'Squad attacks'], ['\uE002', '10 sizes']] },
      sweep:    { ac: '#4fb3ff', ac2: '#1e4ea8', chips: [['\uE00B', '90 seconds'], ['\uE00C', 'Fill the trolley'], ['\uE00D', 'Dodge security']] },
      bbq:      { ac: '#ff9a3c', ac2: '#c2410c', chips: [['\uE035', 'Off the grill'], ['\uE00F', 'Fight off Ian'], ['\uE010', 'Get big']] },
      date:     { ac: '#e879f9', ac2: '#86198f', chips: [['\uE07E', 'When she looks away'], ['\uE04B', '3 strikes'], ['\uE013', 'Date night']] },
      bulkoff: { ac: '#facc15', ac2: '#ca8a04', chips: [['\uE00B', '60 seconds'], ['\uE014', 'Eat everything'], ['\uE002', 'Beat your best']] },
      bulkoffr:{ ac: '#ffb020', ac2: '#b45309', chips: [['\uE00B', '60 seconds'], ['\uE009', 'Everyone at once'], ['\uE015', 'Your rating']] },
      bulkoff2:{ ac: '#facc15', ac2: '#ca8a04', chips: [['\uE00B', '60s each'], ['\uE072', 'Pass and play'], ['\uE002', 'Most eaten wins']] },
      runpub:   { ac: '#39ff14', ac2: '#15803d', chips: [['\uE00B', '6 min shift'], ['\uE017', 'Pour the drinks'], ['\uE018', 'Earn tips']] },
      imposter: { ac: '#ff3b3b', ac2: '#7f1d1d', ink: '#fff', chips: [['\uE019', 'Find the imposter'], ['\uE01A', 'Do your jobs'], ['\uE01B', 'Call a meeting']] },
      prophunt: { ac: '#b388ff', ac2: '#4a148c', ink: '#fff', chips: [['\uE01C', 'Become anything'], ['\uE01D', 'Find the hiders'], ['\uE01E', 'Taunt for points']] },
      roam:     { ac: '#7dd3fc', ac2: '#0369a1', chips: [['\uE07A', 'Explore'], ['\uE020', 'No attacks'], ['\uE021', 'No timer']] },
      boss:     { ac: '#ff4d4d', ac2: '#7a0010', ink: '#fff', chips: [['\uE022', 'Giant boss'], ['\uE000', 'Throw food'], ['\uE07B', 'Solo or co-op']] },      // (BOSS FIGHT)
      fives:    { ac: '#6be07a', ac2: '#14532d', chips: [['\uE08E', 'Pick your five'], ['\uE00B', '4 minutes'], ['\uE002', 'The Ronnie Cup']] },      // (5-A-SIDE)
      salad:    { ac: '#ff7a5c', ac2: '#1d6d3b', chips: [['\uE08D', 'Your own car'], ['\uE062', 'Boost and flip'], ['\uE00B', '5 minutes']] },      // (ROCKET LEAGUE)
      nights:   { ac: '#a48cff', ac2: '#2a1f5c', chips: [['\uE07E', 'Watch the cameras'], ['\uE00B', '12 till 6'], ['\uE04B', 'Jump scares']] },      // (5 NIGHTS)
      trolley:  { ac: '#ffc400', ac2: '#1e4ea8', chips: [['\uE0B6', 'Three long laps'], ['\uE000', 'Food to use'], ['\uE07B', '1 to 20 of you']] },      // (RACE A MATE)
      snd:      { ac: '#ff9f1c', ac2: '#7a2e00', ink: '#fff', chips: [['\uE00C', 'Buy guns'], ['\uE026', 'Plant or defuse'], ['\uE027', 'Bots fill teams']] },      // (SEARCH AND DESTROY)
      gungame:  { ac: '#f0b440', ac2: '#22358a', ink: '#1b1433', chips: [['\uE06B', 'Every gun there is'], ['\uE065', 'A kill: the next one'], ['\uE0B5', 'Finish with the bat']] },      // (GUN GAME)
    };
    // developer mode (the code was right): its own start card, a hacker's terminal, instead of the game's
    // (read each time: developer mode starts on this page now, and ends back on the title)
    const DEV = () => { try { return sessionStorage.getItem('rs_dev') === '1'; } catch (e) { return false; } };
    const devCard = () => { const ui = document.getElementById('ui'); if (!ui) return; document.body.classList.add('devmode');
      const PP = window.PlayPoster, pl = $('#ui-place span'); if (pl) pl.textContent = '>_ ' + pl.textContent.replace(/^>_ /, ''); const pi = $('#ui-place .pp-ic'); if (PP && pi) pi.outerHTML = PP.icon('term'); $('#ui-tagline').textContent = 'ACCESS GRANTED'; $('#ui-vs').textContent = 'NO RANDOM ATTACKS'; $('#ui-mode').innerHTML = '<span class="dv-glitch" data-t="DEVELOPER MODE">DEVELOPER MODE</span><span class="dv-cur">█</span>';
      $('#ui-chips').innerHTML = [['mask', 'EMOTES'], ['monster', 'ATTACKS'], ['knife', 'IMPOSTER JOBS']].map(([e, t]) => `<span>${window.PlayPoster ? window.PlayPoster.icon(e) : ''}<i>${t}</i></span>`).join('');
      if (!ui.querySelector('.dv-rain')) { const cv = document.createElement('canvas'); cv.className = 'dv-rain'; ui.prepend(cv); const g = cv.getContext('2d'); let cols = [];
        const tick = () => { if (!document.body.classList.contains('devmode') || !cv.isConnected || document.body.classList.contains('flat') || !ui.offsetParent) { if (document.body.classList.contains('flat')) cv.remove(); return; }      // (stops, and lets go of its canvas, once you're in the game) const r = ui.getBoundingClientRect(); if (cv.width !== Math.round(r.width) || cv.height !== Math.round(r.height)) { cv.width = Math.round(r.width); cv.height = Math.round(r.height); cols = Array.from({ length: Math.ceil(cv.width / 14) }, () => Math.random() * cv.height); }
          g.fillStyle = 'rgba(0,8,2,0.16)'; g.fillRect(0, 0, cv.width, cv.height); g.font = '13px monospace'; cols.forEach((y, i) => { g.fillStyle = Math.random() < 0.06 ? '#d8ffd8' : '#16c60c'; { const CH = '01アイウエオカキクケコサシスセソ<>/{}#$'; g.fillText(CH[Math.floor(Math.random() * CH.length)], i * 14, y); } cols[i] = y > cv.height + Math.random() * 400 ? 0 : y + 14; });
          setTimeout(() => requestAnimationFrame(tick), 55); };
        tick(); }
      const boot = $('#status'); if (boot && !boot.dataset.dv) { boot.dataset.dv = 1; const L = ['> ACCESS GRANTED', '> LOADING TEST BENCH...', '> RANDOM ATTACKS: DISABLED', '> READY.']; let i = 0; const nx = () => { if (i < L.length) { boot.textContent = L.slice(0, ++i).join('   '); setTimeout(nx, 450); } }; nx(); } };
    const fillCard = (p, m) => { const ui = document.getElementById('ui'); if (!ui) return;
      const mpr = !!(window.ronnieMP && window.ronnieMP.role);      // (the fight poster: playposter.js)
      if (window.PlayPoster) window.PlayPoster.fill(ui, { p, m, mode, art: cardOf(mode), room: mpr }); else $('#ui-mode').textContent = m.name;
      let seen = false; try { seen = !!localStorage.getItem('rs_seen_' + mode); } catch (e) {}
      $('#ui-howto-btn').classList.toggle('fresh', !seen);      // (a game you've never played: the HOW TO PLAY button stands out)
      if (DEV()) devCard(); else document.body.classList.remove('devmode');
    };
    // ---- HOW TO PLAY: a few pages on how THIS game works, on the panel over the level (reference only)
    const intro = (then, inUi = true) => {
      const P = '#uh-';
      const vr = !!(window.ronnieHero && window.ronnieHero.inVR) || (inUi && document.body.classList.contains('vr-capable')), pc = !vr && !touchy;
      const C = vr ? { move: '\uE074 Left stick to walk (click it in to sprint), right stick to turn', grab: '\uE07D Grip or trigger to grab, with either hand (you can hold two things)', eat: '\uE0A1 Bring food up to your mouth to take a bite', throw: '\uE06A Swing and let go to throw', slap: '\uE07B Swing your hand into someone to slap them', pause: '\uE0AB Menu button to pause' }
        : pc ? { move: '\uE075 W A S D to walk, click and drag to look round', grab: '\uE07C Click food to pick it up', eat: '\uE0A1 E to eat (or drink)', throw: '\uE06A Space or F to throw', slap: '\uE07B Click anyone nearby to slap them', pause: '\uE04E Esc to pause' }
        : { move: '\uE074 Joystick to walk, drag the screen to look round', grab: '\uE07C Tap food to pick it up', eat: '\uE0A1 EAT button to take a bite', throw: '\uE06A THROW button to chuck it', slap: '\uE07B Tap anyone nearby to slap them', pause: '\uE04E PAUSE (top right) any time' };
      const controls = { pic: 'controls', title: 'THE CONTROLS', lines: [C.move, C.grab, C.eat, C.throw] };
      const PAGES = {
        everyone: [
          { pic: 'meter', title: 'THE WHOLE SQUAD', lines: ['Eat as much as you can. Every bite fills your EAT METER', 'Grab the glowing POWER-UPS: HOOVER MODE, DOUBLE BITE, FOOD RAIN, SUPER SPEED', 'Fill it to grow: ten stages, from Little Ronnie to the biggest Ronnie ever', 'The squad are all here, and they WILL try to stop you'] },
          controls,
          { pic: 'squad', who: null, title: 'THE ATTACKS', lines: ['The red bar counts down to the next attack', 'A banner tells you who\'s coming, and an arrow shows where they are', 'Each of the lads has his own attack. Throw food at them or slap them to fight back'] },
          { pic: 'emoji:\uE03C', title: 'WATCH OUT', lines: [vr ? '\uE03C Broccoli gets thrown at you: swat it with a fast swing' : '\uE03C Broccoli gets thrown at you: ' + (pc ? 'click' : 'tap') + ' it to swat it away', '\uE03F MONSTER cans count too: chug one for MANGO LOCO MODE', C.pause] } ],
        sweep: [
          { pic: 'lidl', title: 'SUPERMARKET SWEEP', lines: ['90 seconds in Lidl with a trolley', 'Everything you pick up goes straight in your trolley', 'Bigger, better food is worth more calories. Most calories wins'] },
          controls,
          { pic: 'lidl', title: 'GREEN GLOW = TROLLEY', lines: ['Grab anything that glows green', '\uE03C Fruit and veg COST you: things come back out of the trolley', 'You\'re faster than normal: leg it round the shop'] },
          { pic: 'squad', who: ['Oliver', 'Aidan W'], title: 'SECURITY', lines: ['Oliver and Aidan W are on security', 'If they catch you, things come out of your trolley', 'Aidan W is slow (it\'s the knee). Oliver isn\'t'] } ],
        bbq: [
          { pic: 'bbq', title: 'IAN\'S BARBECUE', lines: ['Round Lewis\'s house. Ian\'s on the grill, cooking proper burgers "for the lads"', 'Pinch them off the barbecue and eat them', 'Every bite fills your EAT METER and makes you BIGGER'] },
          controls,
          { pic: 'bbq:chase', title: 'HEALTHY SECONDS?', lines: ['Every so often Ian comes round with a HEALTHY one for you. It\'s tofu', 'First he asks. Then he insists. Then he CHASES you', 'The red bar at the top counts down to his next go'] },
          { pic: 'bbq:feed', title: 'FIGHT HIM OFF', lines: ['If he catches you, he shoves it in your face', vr ? '\uE074 Pull the triggers as fast as you can to push him off' : pc ? '\uE075 Click (or hammer any key) as fast as you can to push him off' : '\uE07C Tap the screen as fast as you can to push him off', 'Lose and you\'re FORCE-FED: BLEURGH, and your EAT METER drops'] },
          { pic: 'bbq:big', title: 'GET BIG, FIGHT BACK', lines: ['The bigger you are, the easier he is to push off', (vr ? 'Slap' : (pc ? 'Click' : 'Tap')) + ' him, throw food at him: 10 to 15 hits and over he goes (pushing him off or barging him counts 3)', 'Knock him over 5 times and he gives up: you win. Force-fed 3 times: you lose', C.pause] } ],
        date: [
          { pic: 'date', title: 'DATE NIGHT · STORY MODE', lines: ['Dinner with Chloe at La Grande Portion. You\'re on a diet', 'You\'re sat at the table all night: no walking. Look round all you like', 'Eat what\'s on the table... but ONLY when Chloe isn\'t looking. Three catches and it\'s salad'] },
          controls,
          { pic: 'date:films', title: 'THE FILMS', lines: ['All night, little films: her phone, the waiter, the loo, the lads coming over, a power cut...', 'Each one has its own game, with rounds that get harder: ' + (vr ? 'trigger, grip and A are its buttons' : pc ? 'click its buttons, or press 1, 2, 3' : 'tap the big buttons at the bottom'), 'Win for stars and food on your Eat Meter. Lose and you\'re BUSTED'] },
          { pic: 'date:busted', title: 'WATCH CHLOE', lines: ['When she starts to turn back: a "!", a beep and a red edge. Stop eating!', 'ACT NATURAL just as she turns for a bonus. Cheeks too full and she\'ll notice', 'BUSTED? Pick the right excuse and she goes easier: a salad, your plate, a call to your mum...', C.pause] } ],
        bulkoff: [
          { pic: 'clock', title: 'EAT-OFF', lines: ['60 seconds on the clock', 'Eat everything you can find', 'Beat your best score'] }, controls ],
        bulkoff2: [
          { pic: 'clock:2', title: 'EAT-OFF · 2 PLAYERS', lines: ['Pass and play: 60 seconds each', 'Player 1 goes first, then hand it over to Player 2', 'Whoever eats more wins'] }, controls ],
        runpub: [
          { pic: 'pub', title: 'RUN THE PUB', lines: ['A six-minute shift behind the bar at the Oysterfleet', 'Punters come up to the bar and order a drink', 'Serve them the right drink, fast, for money and tips'] },
          { pic: 'pub:make', title: 'ORDERS', lines: ['The ORDERS list ' + (vr ? 'on your left wrist' : 'top right') + ' shows who wants what, oldest first', 'A yellow arrow points you to the next thing to do', 'Then hand it over: ' + (vr ? 'hold it out to them' : 'look at them across the bar while holding it')] },
          { pic: 'pub', title: 'THE BAR', lines: ['\uE017 GUINNESS: a pint glass, held under the tap', '\uE043 Lager, cider and \uE063 MONSTER: from the fridges at the back', '\uE040 Coffee: a mug under the machine. \uE013 Wine: off the back counter', '\uE03F Coke or Fanta: a cup, then the soda gun (' + (vr ? 'A/X' : 'the EAT button') + ' switches flavour)'] },
          { pic: 'emoji:\uE079', title: 'THE RULES', lines: ['Kids are only allowed soft drinks: serve them booze and it\'s -£10', 'Give a kid asking for booze a Coke instead for a bonus', 'Throwing a drink at someone works, but they only pay half', 'Break up fights and catch runaway kids. It\'s a shift: only drinks behind the bar'] },
          controls ],
        imposter: [
          { pic: 'emoji:\uE019', title: 'IMPOSTER', lines: ['Among Us at the Oysterfleet. No food, no eating', 'Most of you are THE FAITHFUL. One of you is the IMPOSTER (or two: the host picks, with 7 or more players)', 'Nobody knows who. The imposter knows their partner'] },
          { pic: 'emoji:\uE017', title: 'THE FAITHFUL', lines: ['You have five jobs round the pub: pour a Guinness, change the barrel, unblock the toilet...', 'A yellow ! marks each one. Walk up and press ' + (vr ? 'A' : pc ? 'E (USE)' : 'USE'), 'Every job anyone does fills the TASK BAR. Fill it and the faithful win'] },
          { pic: 'emoji:\uE042', title: 'THE IMPOSTER', lines: ['Get close to someone and press KILL' + (vr ? ' (X)' : pc ? ' (Q)' : '') + ': 30 seconds between kills', 'SABOTAGE' + (vr ? ' (Y)' : pc ? ' (X)' : '') + ': lights out, or the KEG PRESSURE: fix both valves in time or the imposters win', 'Sneak about through the TRAPDOORS. Fake your jobs to look busy'] },
          { pic: 'emoji:\uE01B', title: 'MEETINGS', lines: ['Find a body? REPORT it. Or ring the LAST ORDERS bell in the middle of the pub (once each)', 'Everyone comes to the middle: 90 seconds to talk and vote (or skip)', 'Most votes is thrown out of the pub. Did you get the imposter?'] },
          { pic: 'emoji:\uE07F', title: 'GHOSTS', lines: ['Killed or thrown out: you\'re a ghost. You\'re told who got you', 'Ghosts can still do their jobs and watch everyone, but only talk to ghosts', 'Living players can only chat in meetings'] }, controls ],
        roam: [
          { pic: 'emoji:\uE07A', title: 'FREE ROAM', lines: ['Have a look round and explore', 'Everyone is here, but nobody attacks you', 'No timer: eat, throw, slap and play the machines'] }, controls ],
      };
      // BOSS FIGHT (boss.js)
      PAGES.boss = [
        { pic: 'boss:intro', title: 'BOSS FIGHT', lines: ['A GIANT one of the lads drops out of the sky', 'Bring their health bar (top of the ' + (vr ? 'boss' : 'screen') + ') down to nothing', 'A different boss every fight: Noah, Lewis, Chloe, then Tommy. On your own or everyone together'] },
        { pic: 'boss:food', title: 'FIGHT BACK WITH FOOD', lines: [vr ? '\uE06A Grab food and throw it at them: a swing in their direction goes where you mean' : pc ? '\uE06A Click food to pick it up, then click the boss (or Space) to throw it' : '\uE06A Tap food to pick it up, then TAP THE BOSS to throw it there', '\uE06A HEADSHOTS do double. Out of puff? Hit the glowing WEAK SPOT for triple', '\uE0A1 Eat to power up: the bigger you get, the harder you throw'] },
        { pic: 'boss:floor', title: 'WATCH THE FLOOR', lines: ['\uE056 Red circle: a SLAM is coming. Get out of it', '\uE057 Green middle, red all round: get IN CLOSE', '\uE056 Red lane: a CHARGE. Side-step it. \uE06A Targets: giant food landing there'] },
        { pic: 'boss:hearts', title: 'HEARTS', lines: ['You have five hearts. Every hit knocks you down and takes one', 'Finish a bit of food: a heart back', 'Three phases, each one harder. Lose all your hearts and the boss wins', C.pause] },
        { pic: 'boss:intro', title: 'BE THE BOSS', lines: ['One of you can be the giant: ROOM OPTIONS, WHO\'S THE BOSS. On your own, pick YOU ARE', pc ? 'WASD or the arrows to stomp about, 1 to 5 for the moves' : 'The stick stomps about, the buttons are your moves', 'Whoever\'s in the gold ring is who you\'ll throw at. Three moves and you\'re out of puff', 'Everybody down at once and you win'] }, controls ];
      // 5-A-SIDE (js/fives/index.js)
      PAGES.fives = [
        { pic: 'fv:pitch', title: '5-A-SIDE', lines: ['Five of yours, five of theirs, a fenced cage and 4 minutes', 'Pick the sides, or let the game SORT IT OUT', 'You\'re whoever\'s nearest the ball. In a room you\'re yourself, all match, and the squad fill the empty shirts', 'Catching it\'s your keeper\'s problem. Then you\'re them: THROW it, or KICK it a mile'] },
        { pic: 'fv:pad', title: 'THE BUTTONS', lines: [pc ? 'WASD or the arrows to run, Shift to sprint. J passes, K shoots, L tackles' : 'Put your left thumb down anywhere on the left to run. Push it right out to sprint', 'PASS: tap it to feet, hold it to hit it further. Whoever it\'s going to lights up, and they\'ll run on to it', pc ? 'Hold O instead and it\'s a LOB. Tap J twice quickly to play them in behind' : 'Slide your thumb up on PASS and it\'s a LOB. Tap it twice quickly to play them in behind', 'The bold ring\'s you. Not your ball? PASS makes you whoever\'s got the faint one'] },
        { pic: 'fv:pad', title: 'TAP OR HOLD', lines: ['SHOOT: tap to place it, hold to leather it. OVER! means over the bar', 'TACKLE: tap to stick a leg in and nick it. Hold it a bit longer and it\'s a SLIDE: you\'ll close them down and go in by yourself. Miss, or go in from behind, and that\'s on you', 'TACKLE turns into SKILL when you\'ve got the ball: point the stick and beat them'] },
        { pic: 'fv:sig', title: 'MEGS AND MOVES', lines: ['Everybody has a move of their own. Passes, tackles and nutmegs fill it; the gold button lets it go', 'Skill it straight at somebody and it might go through their legs: MEGS', 'Steer after you shoot to bend it. Playing a controller? Bluetooth it to your phone and press anything'] },
        { pic: 'fv:pie', title: 'SCRAN AND BOTHER', lines: ['Turn SCRAN on in OPTIONS and pies and cans come over the fence. A pie: harder shots, slower legs. A can: quicker for a bit', 'Slide in late and you\'re in the book. Twice and you\'re in the sin bin with a pie', 'Level at the end? Next goal wins, then penalties: swipe to shoot, swipe to dive', 'THE RONNIE CUP: eight sides, three games, four pints'] } ];
      // ROCKET LEAGUE (js/salad/index.js)
      PAGES.salad = [
        { pic: 'sb:goal', title: 'ROCKET LEAGUE', lines: ['Car football in a giant salad bowl. Hit the BALL into their goal: it goes off with a bang', 'Everybody has a car of their own. They look nothing like each other and all go exactly as fast', 'Five minutes. Level at the end? Next goal wins', 'THE GAME: HEAT SEEKER, POWER-UPS or your own SILLY RULES'] },
        { pic: 'sb:pad', title: 'DRIVING', lines: [pc ? 'WASD or the arrows to drive. SPACE jumps, SHIFT boosts, Q or CTRL slides' : 'Left thumb down anywhere on the left: push to drive, let go to stop, pull back to reverse, lean to steer', 'BOOST is a tank. A can of MONSTER off the floor fills it, chips top it up', 'SLIDE to swing the back end round. In the air it rolls you right over, nice and slow', (pc ? 'C' : 'The BALL button') + ' looks at the ball, or straight ahead. Looking ahead, drag the screen to look round'] },
        { pic: 'sb:wall', title: 'WALLS ARE ROADS', lines: ['The bowl curves up at the sides. Keep your foot down and drive up it', 'Learn where the MONSTER is: one can in each corner, and one half way down each side', 'Upside down with your wheels in the air? JUMP rolls you back over'] },
        { pic: 'sb:flip', title: 'JUMP AND FLIP', lines: ['JUMP, then the stick tips the car in the air. JUMP again with the stick pushed: a FLIP, a big shove that way, and it hits hard', 'Hold BOOST in the air, nose up, and you\'re flying', pc ? 'Playing a controller? Plug it in and press anything' : 'Slide your thumb from BOOST on to JUMP to do both. A Bluetooth controller works too'] },
        { pic: 'sb:crunch', title: 'BOTHER', lines: ['Hit somebody flat out and they\'re a WRITE-OFF: gone for three seconds', 'Points for goals, saves, setting one up, and clearing it', 'POWER-UPS on? Yours is ' + (pc ? 'E' : 'the button in the top row') + '. It counts down till you\'ve got one', 'Quick chat is top right' + (pc ? ', or 1 to 4' : '') + '. Calculated.'] } ];
      // RACE A MATE (js/trolley/index.js)
      PAGES.trolley = [
        { pic: 'tr:race', title: 'RACE A MATE', lines: ['Three laps in your own car, the one you\'ve got in ROCKET LEAGUE: the lane, the wood, the front, the allotments, then in through Lidl\'s window and out of the doors', 'On your own it\'s you and seven of the squad. In a room it\'s everybody, up to twenty, and the computer fills up to eight', 'There\'s a quicker way through here and there. They\'re tight. It\'s a gamble'] },
        { pic: 'tr:pad', title: 'DRIVING', lines: [pc ? 'W or the up arrow to go, A and D to steer, S to brake and back up. Let go and you stop' : 'Left thumb down anywhere on the left: push to go, lean to steer, pull back to brake. Let go and you stop', 'Hold ' + (pc ? 'SHIFT' : 'BOOST') + ' for the boost. The ring round it is what\'s in the tank. Same buttons as ROCKET LEAGUE', (pc ? 'C' : 'VIEW') + ' looks over the bonnet, and back again', pc ? 'Playing a controller? Plug it in and press anything' : 'A Bluetooth controller works too'] },
        { pic: 'tr:slide', title: 'SLIDE', lines: ['Hold ' + (pc ? 'Q' : 'SLIDE') + ' going into a bend: the back steps out and you swing round tighter than you can steer', 'It fills the boost while you\'re at it. The longer the slide, the more you get', 'Bump people. Go through the boxes. Mind the shelves'] },
        { pic: 'tr:food', title: 'THE FOOD', lines: ['Drive over some and it\'s yours, with a bit of boost. One at a time. ' + (pc ? 'SPACE' : 'The button with it on') + ' uses it', 'A PEPPER\'s a burst. KETCHUP and SPROUTS go down behind you. An ORANGE is bowled ahead. SHAKEN FIZZ soaks whoever\'s behind', 'A BAGUETTE pokes whoever\'s in front. A DOUGHNUT saves you once. An ENERGY CAN and nothing stops you', 'The further back you are, the better it is'] } ];
      // 5 NIGHTS AT THE OYSTERFLEET (js/nights/index.js)
      PAGES.nights = [
        { pic: 'n5:card', title: '5 NIGHTS', lines: ['You\'re the night watch, from twelve till six, set up where the DJ booth was: the bar\'s on your left, the toilets on your right. Ronnie, Lewis, Aidan O and Ben are bar staff that run off the mains, and nobody can find the off switch', 'If they get in with you, they put you behind the bar. Last till 6 AM', 'It\'s meant to make you jump: loud noises and faces. Headphones on, lights off'] },
        { pic: 'n5:cams', title: 'THE CAMERAS', lines: [(pc ? 'SPACE, or CAMERAS at the bottom,' : 'CAMERAS, at the bottom,') + ' brings them up. ' + (pc ? 'Click' : 'Tap') + ' one on the map to look at it, and hold ' + (pc ? 'F or ' : '') + 'TORCH to light it', 'CAM 11\'s BEN\'S KITCHEN. Hold WIND to keep Ben\'s tune going. If it stops, he comes, and nothing stops him', 'A yellow sign means it\'s running down. Red means now'] },
        { pic: 'n5:door', title: 'THE GAPS', lines: [pc ? 'Move the mouse to the side to look round (or A and D). Hold the LIGHT button by each gap, or F' : 'Drag to look from side to side. There\'s a gap at each elbow with a LIGHT button by it: hold it', 'There are no doors. Somebody there? MASK on' + (pc ? ' (E)' : '') + ', and wait till they\'ve gone', 'If the lights go and there\'s one right in front of you, MASK, quick, and keep it on till they come back'] },
        { pic: 'n5:dark', title: 'THE TORCH', lines: ['Hold TORCH' + (pc ? ' (or F)' : '') + ' to look down the pub. It\'s one battery for the night, and it\'s the time it\'s on that counts', 'Old Ben isn\'t fooled by the mask. Flash him till he goes', 'Five nights, and then some. It remembers which one you\'re on. ' + C.pause] } ];
      // PROP HUNT
      PAGES.prophunt = [
        { pic: 'ph:intro', title: 'PROP HUNT', lines: ['Hide and seek, but the hiders turn into things', 'Each round: a few SEEKERS, everyone else HIDES. Teams swap every round', 'Most points after four rounds wins'] },
        { pic: 'ph:hide', title: 'HIDING', lines: ['40 seconds to hide while the seekers count with their eyes shut', '\uE095 A fruit machine deals you something to turn into: a keg, a bin, a gnome...', 'Don\'t fancy it? SWAP' + (vr ? ' (A)' : pc ? ' (Q)' : '') + ': two a round. Then blend in: there are loads of the real ones about'] },
        { pic: 'ph:lock', title: 'LOCK IN, TAUNT', lines: ['LOCK' + (vr ? ' (B)' : pc ? ' (L)' : '') + ' so you stay put and stop turning with the camera', 'TAUNT' + (vr ? ' (X)' : pc ? ' (T)' : '') + ' for points: a quack, a kazoo, an airhorn. More if a seeker\'s close', 'Go quiet for 45 seconds and it taunts for you, and costs you'] },
        { pic: 'ph:seek', title: 'SEEKING', lines: ['\uE06B You have a toy gun: ' + (vr ? 'point and pull the trigger' : pc ? 'click (or F)' : 'tap') + ' to shoot anything that looks off', 'Hiders have 100 health: 25 a hit, so four hits and they\'re FOUND. A hit one gets a burst of speed, and heals if you leave them 6 seconds', 'Shoot the real thing and it costs you 10 health. None left: knackered for 10 seconds. A find gets health back'] },
        { pic: 'ph:found', title: 'FOUND?', lines: ['Found hiders are ghosts: float about and WATCH the rest', 'The round ends when everyone\'s found, or the clock runs out', 'Seekers score for finds. Hiders score for every second hidden and for surviving'] }, controls ];
      // SEARCH AND DESTROY (snd.js)
      PAGES.snd = [
        { pic: 'sd:intro', title: 'SEARCH & DESTROY', lines: ['Two teams: \uE056 RED v \uE058 BLUE, filled up with the squad as \uE027 bots', 'A multiplayer game (host a room on your own and it fills with bots). ATTACKERS plant ' + 'THE BOMB (a round black bomb with a fuse and a timer)' + ' at bomb site A or B', 'DEFENDERS stop them, or defuse it' + ' (lying down at it with a laptop)' + '. No respawns: out is out till the next round'] },
        { pic: 'sd:guns', title: 'THE SHOP', lines: ['Every round starts in the SHOP' + (vr ? ' (Y)' : pc ? ' (B, or 1-9)' : '') + ': pick a PRIMARY and a SIDEARM. Every gun is free, two of each type', 'Pick a type, then a gun, then EQUIP. Live through a round and you keep your guns', 'Go down and your gun\'s dropped where you fell: anyone can TAKE it' + (vr ? ' (B)' : pc ? ' (E)' : '')] },
        { pic: 'sd:arsenal', title: 'THE GUNS', lines: ['\uE06B 9mm Pistol · Burst Pistol (three a pull) · Revolver', '\uE063 SMG · \uE064 Pump Shotgun · \uE06A Assault Rifle · Battle Rifle · \uE01D Sniper Rifle · \uE05C Minigun · \uE062 Flamethrower · \uE026 Grenade Launcher (lob it round corners) · Crossbow', '\uE06A Heads hurt most, legs least. Heavy guns slow you down. Walls stop everything, but windows smash \uE0AF. Food guns? Settings → FOOD WEAPONS'] },
        { pic: 'sd:shoot', title: 'SHOOTING', lines: [vr ? '\uE06B Point the gun in your right hand and pull the trigger. Hold the front with your left hand (grip) to aim with both' : pc ? '\uE06B Click (hold for the automatics) or F to fire. Right-click (held) to AIM down the sights' : '\uE06B Hold FIRE (drag your thumb on it to aim), or tap what you want to shoot. \uE06A AIM to zoom in and steady it', vr ? '\uE006 A (or flick the gun down) to reload · X swaps guns · Y changes the fire mode · bring the gun up to your eye to aim' : pc ? '\uE006 R reload · Q (or the wheel) swaps guns · X fire mode · T inspect' : '\uE006 RELOAD · \uE006 SWAP guns · tap the ammo box for the fire mode (hold it to inspect)', '\uE028 150 health. Recoil kicks your aim up: short bursts! The red arc shows where a hit came from. ' + (vr ? 'Duck for real to crouch' : pc ? 'C crouch · Shift sprint (no shooting)' : '\uE079 CROUCH steadies your aim · SPRINT can\'t shoot')] },
        { pic: 'sd:bomb', title: 'THE BOMB', lines: ['The carrier (\uE026 on the HUD) takes it to A or B and holds PLANT' + (vr ? ' (B)' : pc ? ' (E)' : '') + ' for 3 seconds', 'Then 40 seconds till it goes off: the beeping gets faster and faster', 'Defenders: stand on it and hold DEFUSE' + (vr ? ' (B)' : pc ? ' (E)' : '') + ' for 6 seconds. Carrier down? The bomb drops: any attacker can pick it up'] },
        { pic: 'sd:picks', title: 'PICK-UPS', lines: ['\uE076 Ammo boxes: full spare ammo for both guns', '\uE096 Health kits: +50 \uE028', 'Walk over one to grab it. It comes back 30 seconds later'] },
        { pic: 'sd:rounds', title: 'WINNING ROUNDS', lines: ['Win a round: wipe the other team out, blow the site up, defuse it, or (defenders) run the clock out', 'Sides swap at half time. First to 4 rounds wins the match (3 short, 6 long)', 'Out? A look at who got you, then you watch a team-mate over their shoulder' + (vr ? ' (A: next one)' : pc ? ' (V: next one, X: through their eyes)' : ' (WATCH: next one, VIEW: through their eyes)') + '. \uE077 Scoreboard: ' + (vr ? 'hold the left stick in' : pc ? 'hold TAB' : 'hold the score bar') + '. ' + C.pause] } ];
      // GUN GAME (gungame.js)
      PAGES.gungame = [
        { pic: 'gg:ladder', title: 'GUN GAME', lines: ['Everybody for themselves: on your own against the squad, or everyone in the room', '\uE065 EVERY KILL GIVES YOU THE NEXT GUN, easiest to hardest: ASSAULT RIFLE first, SNIPER RIFLE last but one, then the \uE0B5 PING PONG BAT', 'First to get through them all wins. The bar at the top says which gun you\'re on, how many are left and who\'s in front'] },
        { pic: 'gg:bat', title: 'THE BAT', lines: ['\uE0B5 It\'s always on you: ' + (vr ? 'B' : pc ? 'E' : 'tap BAT') + ' right up close and they\'re out in one', 'Get batted and you DROP A GUN', 'The last kill has to be with it. LAST GUN comes up for everybody when somebody gets that far: watch your back'] },
        { pic: 'sd:shoot', title: 'SHOOTING', lines: PAGES.snd[3].lines },
        { pic: 'sd:picks', title: 'DOWN? BACK UP', lines: ['You\'re back in a couple of seconds, somewhere nobody can see, with the same gun, full', '\uE076 Ammo boxes and \uE096 health kits (+50) are the only things on the floor: no shop, no money, no bomb', 'Go down on your own rocket and it costs you nothing but your dignity. ' + C.pause] } ];
      PAGES.imposter2 = PAGES.imposter; PAGES.bossme = [PAGES.boss[4], ...PAGES.boss.slice(0, 4), controls]; PAGES.roam0 = PAGES.roam; PAGES.bulkoffr = PAGES.bulkoffr || PAGES.bulkoff; PAGES.runpub1 = PAGES.runpub3 = PAGES.runpub;
      const pages = PAGES[mode] || PAGES.everyone; let i = 0;
      const draw = () => { const pg = pages[i];
        $(P + 'title').textContent = pg.title; $(P + 'step').textContent = `HOW TO PLAY · PAGE ${i + 1} OF ${pages.length}`;
        const pic = $(P + 'pic'); pic.style.animation = 'none'; void pic.offsetWidth; pic.style.animation = '';
        const squad = pg.who ? SQUAD.filter(q => pg.who.includes(q.n)) : SQUAD;
        const paint = () => window.__howto && window.__howto.drawHowPic(pic, pg.pic, { squad, device: vr ? 'vr' : pc ? 'pc' : 'phone' });
        if (window.__howto) paint();
        else {      // (not loaded yet: a simple picture now, the real one the moment it's ready)
          try { const g = pic.getContext('2d'); g.fillStyle = '#1c2c8c'; g.fillRect(0, 0, pic.width, pic.height); g.fillStyle = '#ffd400'; g.font = '900 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pg.title, pic.width / 2, pic.height / 2, pic.width - 40); } catch (e) {}
          window.addEventListener('howto-ready', () => { if (pages[i] === pg) paint(); }, { once: true });
          setTimeout(() => { if (pages[i] === pg) paint(); }, 300);
        }
        $(P + 'lines').innerHTML = pg.lines.map(l => `<p class="sub">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`).join('');
        $(P + 'dots').innerHTML = pages.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
        $(P + 'prev').hidden = i === 0; $(P + 'next').hidden = i === pages.length - 1; $(P + 'ready').classList.toggle('last', i === pages.length - 1); };
      $(P + 'prev').onclick = () => { if (i > 0) { i--; draw(); blip(520, 0.05); } };
      $(P + 'next').onclick = () => { if (i < pages.length - 1) { i++; draw(); blip(620, 0.05); } };
      $(P + 'ready').onclick = () => { $(P + 'ready').onclick = null; then(); };
      draw(); document.getElementById('ui').classList.add('howto');
    };
    // (the how-to-play pages aren't in the way any more: they're a button on the panel over the level)
    window.__menuIntro = (then) => then();
    $('#go').addEventListener('click', () => { if (lockedCard(cardOf(mode), place, mpOn())) { show('mode', -1); return; } if (goGate()) { blip(200, 0.1, 'square', 0.06); const w = $('#go-wait'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); hearOut(() => current === 'ready', () => $('#go').click()); return; } go(); });
    const uiEl = document.getElementById('ui'), closeHow = () => { uiEl.classList.remove('howto'); blip(520, 0.05); };
    $('#ui-howto-btn').addEventListener('click', () => { $('#ui-howto-btn').classList.remove('fresh'); try { localStorage.setItem('rs_seen_' + mode, '1'); } catch (e) {} blip(660, 0.06); intro(closeHow, true); });
    $('#uh-close').addEventListener('click', closeHow);
    window.__menuGo = go; window.__menuShow = (id) => show(id);      /* (tests: straight to a screen) */
    // the floating menu in VR (see ronnieHero.js) picks with these
    window.menuVR = {
      info: () => ({ place: ALLPLACES.find(p => p.id === place).name, mode: modeInfo(mode).name }),
      step(kind, d) {
        if (kind === 'place') { stepPlace(d, true); drawModes(); return; }
        const list = gameChoices(place); const i = list.indexOf(mode);
        mode = list[(i + d + list.length) % list.length]; blip(880, 0.08); drawModes();
      },
      play: () => { if (!lockedCard(cardOf(mode), place, mpOn())) go(); },   // (old floating panel; the VR menu now mirrors the real one)
    };
    // see him in VR before you play
    const tvr = $('#title-vr');
    if (tvr) {
      tvr.addEventListener('click', () => {
        const h = window.ronnieHero;
        if (!h || !h.enterVR) { tvr.textContent = 'LOADING RONNIE…'; return; }
        window.getJs('audio.js').then(A => A.titleMusic(false)).catch(() => {});      // (no title tune in the headset)
        h.enterVR().catch(err => { tvr.textContent = 'VR FAILED: ' + err.message; });
      });
    }
    if (q.get('go')) { window.bootDone(); go(true); }
    // CHANGE on the panel over the level: back to picking, with what you were playing already chosen
    else if (q.get('pick')) { try { history.replaceState(null, '', location.pathname); } catch (e) {}
      if (saved.place && PLACES.some(p => p.id === saved.place)) place = saved.place; if (saved.mode && GAME_IDS.includes(saved.mode)) mode = saved.mode;
      setTimeout(() => { drawPlace(); show('place'); }, 0); }
    // coming back from a level ("Change place or mode"): jump straight to picking
    // otherwise always open on the title screen, and tidy the address bar
    else if (location.search) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }

    // ---- BACK FROM A GAME (2.31.261, the owner: "it stays on the game the whole time, like an app"): the game's been
    // taken down (main.js exitGame) and the menus come back on this same page, nothing reloaded. to: 'title', 'pick'
    // (CHANGE: picking again, what you were playing still chosen) or 'lobby' (a room's game over: back in the room, still
    // connected). o.leaveRoom: out of the room as well (QUIT, or back to the title from the PLAY panel)
    window.__menuBack = (to = 'title', o = {}) => {
      going = begun = false; window.ronnieMenu = new Promise((r) => { menuResolve = r; });
      window.__setupSeen = false; window.__setupWarm = undefined; window.__pendingWarm = null; window.__gameOn = false; document.body.classList.remove('ready', 'flat');
      window.__crashStep = 'menu: back from the game'; window.__crashBeat && window.__crashBeat();
      try { sessionStorage.removeItem('rs_dev'); } catch (e) {}      // (developer mode ends back here, as it did when this was a new page)
      document.body.classList.remove('devmode'); if (devWas) { place = devWas.place; mode = devWas.mode; devWas = null; }      // (and what you'd picked before it is picked again)
      const ls = document.getElementById('loadscreen'); if (ls) ls.classList.remove('on', 'fade', 'no3d');
      try { if (window.LoadArt && window.LoadArt.stop) window.LoadArt.stop(); } catch (e) {}
      try { $('#go').classList.remove('pressed'); document.getElementById('ui').classList.remove('howto'); } catch (e) {}
      try { if (q.get('go') || location.search) history.replaceState(history.state, '', location.pathname); } catch (e) {}
      if (o.leaveRoom && mp.net) { try { localStorage.removeItem('rs_mp_last'); sessionStorage.removeItem('rs_fakes'); } catch (e) {} if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); } mp.net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; }
      if (mp.net) { mp.net.loading = 0; markRoom({ g: 0 }); }
      try { sessionStorage.removeItem('rs_back'); } catch (e) {}      // (out of the game it was on its way back into: index.html. Left behind, the next page loaded again went to the title, out of the room)
      // (the title's 3D Ronnie was stopped when the game started: let go of now, made again when the title shows, heroAgain)
      if (window.ronnieHero) { try { window.ronnieHero.stop(); } catch (e) {} window.ronnieHero = null; }
      document.querySelectorAll('.herobox canvas[data-hero]').forEach(c => c.remove()); window.__menuVRRelease = null;      // (his picture too, and the headset hand-over that kept hold of him: the lobby's where a game lets you out now, so he may not be made again for a while)
      start.classList.remove('gone');
      if (o.devRoom && window.__devmpOpen) { window.__devmpOpen(o.devRoom); window.dispatchEvent(new Event('rs-screen')); return; }      // (the dev panel's test room)
      if (to === 'lobby' && mp.net && mp.net.connected) { mp.ready = false; try { mp.net.send({ t: 'ready', r: 0 }); } catch (e) {} show('room', -1); lobby(); }
      else if (to === 'pick') { drawPlace(); show('place', -1); }
      else show(window.LobbyUI && document.documentElement.classList.contains('lob') ? (mp.net && mp.net.connected ? 'room' : 'players') : 'title', -1);      // (the new menus: back in the lobby, where you pressed PLAY; the opening screen's only for opening)
      if (current === 'title') heroAgain();      // (only made again for the title: his ~150MB isn't held through a lobby and the next load)
      titleTune(); window.__checkVersion && window.__checkVersion();
      window.dispatchEvent(new Event('rs-screen'));
    };

  }
  // ---- AN UPDATE, PUT ON BEHIND THE LOADING SCREEN (2.31.261): the page starts again into the newer version, straight
  // into the game just picked (on your own), or back into the room (where the host starts it again, and everyone
  // else comes in after: they ask what's on). Once per version: a copy of the page that's still old never loops
  function updateNow(pl, md) {
    const v = String(window.__updateReady || ''), net = mp.net;
    if (v && !window.__needReload && window.__mayReload) { if (!window.__mayReload(v)) { window.__updateReady = null; return false; } window.__noteReload(v); }      // (an update: not round and round, index.html)
    const ls = document.getElementById('loadscreen'); try { if (ls) showLoadingNow(ls, pl, md); } catch (e) {}
    // (the loading screen as it is now, put straight back up as the new page opens (index.html), so it never goes away)
    try { const cs = ls.style; sessionStorage.setItem('rs_seamless', JSON.stringify({ place: pl, mode: md, t: Date.now(), room: !!(net && net.code && (net.connected || net.wanted)), why: String(window.__needReload || 'update ' + v),
      label: $('#ls-place').textContent, hint: $('#ls-hint').textContent, ac: cs.getPropertyValue('--ac'), ac2: cs.getPropertyValue('--ac2'), bg: cs.getPropertyValue('--lsbg'), ...(window.LoadInk ? window.LoadInk.now() : {}) })); } catch (e) {}
    const u = new URL(location.pathname, location.href); if (v) { u.searchParams.set('v', v); u.searchParams.set('u', Date.now()); }
    if (net && net.code && (net.connected || net.wanted)) { u.searchParams.set('lobby', net.code); try { sessionStorage.setItem('rs_was_host', net.host ? '1' : ''); if (net.host) sessionStorage.setItem('rs_autogo', JSON.stringify({ place: pl, mode: md, t: Date.now() })); } catch (e) {} }
    else { u.searchParams.set('go', '1'); u.searchParams.set('place', pl); u.searchParams.set('mode', md); try { if (sessionStorage.getItem('rs_dev') === '1') u.searchParams.set('dev', '1'); } catch (e) {} }
    for (const k of ['relay', 'x']) if (q.get(k)) u.searchParams.set(k, q.get(k));      // (a test room's own server, kept)
    window.__noNavCount = (window.__noNavCount || 0) + 1;
    setTimeout(() => location.replace(u.toString()), 120); return true;
  }
  // (the page has to start again (the level broke while it was built, the graphics came back: main.js): behind the loading
  // screen, back into the room and its game if it's in one, or straight into this game on your own)
  // (the game that's on changed (PLAY AGAIN in another game, the host's next game, a dev test of a mode): main.js tells this,
  // so a page loaded again comes back into the one that's on now, not the one first picked)
  window.__gameNow = (pl, md) => { if (!pl || !md || !going) return;
    const n = mp.net; if (n && n.code) { mp.gameInfo = { ...(mp.gameInfo || {}), place: pl, mode: md }; markRoom({ g: 1, ...mp.gameInfo }); return; }
    if (GAME_IDS.includes(md) && ALLPLACES.some(p => p.id === pl)) try { history.replaceState(history.state, '', gameUrl(pl, md).toString()); } catch (e) {} };
  window.__gameUrl = (pl, md) => gameUrl(pl, md).toString();
  window.__startAgain = (pl, md, why) => { window.__needReload = String(why || 'start again'); return updateNow(pl, md); };
  const showLoadingNow = (ls, pl, md) => { if (ls.classList.contains('on')) return; if (window.__lsShow) window.__lsShow(pl, md); else ls.classList.add('on'); };
  // MAIN MENU on the PLAY panel (the level's built behind it): back to the title, out of any room, as the reload did
  const back = () => { if (window.__gameExit) window.__gameExit('title', { leaveRoom: true }); };
  document.getElementById('back-menu').addEventListener('click', back);
  // CHANGE on the PLAY panel: back to picking the place and game, what you had still chosen
  document.getElementById('ui-change').addEventListener('click', () => { if (window.__gameExit) window.__gameExit('pick', { leaveRoom: true }); });
  // keyboard: Enter to go on (the arrows step the pickers: onArrows())
  document.addEventListener('keydown', (e) => {
    if (start.classList.contains('gone')) return;
    if (window.LobbyUI && window.LobbyUI.on()) { if (e.key === 'Enter' && current === 'title' && !/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName || '')) $('.playbtn').click(); return; }      // (the new lobby has its own keys)
    if (e.key === 'Enter') { const nxt = { title: 'place', place: 'mode', mode: 'ready' }[current]; if (nxt) show(nxt); else if (current === 'ready') $('#go').click(); }
  });
  // ---------------------------------------------------------------- THE NEW LOBBY (js/lobbyui.js, on top of these screens)
  // reads and drives the menus through this and nothing else: the screens above stay the engine (rooms, picks, starting)
  window.MenuCore = {
    PLACES, MODES, CHARS, VARIANTS, BOT_MODES, BOT_LV, GAME_IDS, SQUAD: MEET, plain, modeInfo, cardOf, defVar, cardsFor, pcount, lockedCard, mp, show, esc, blip, nameOf, amHost, inviteURL, roomChat,
    places: () => shownPl().map(i => PLACES[i]), room: () => mpOn(), screen: () => current, going: () => going, gone: () => start.classList.contains('gone'),
    pick: () => ({ place, mode }),
    // (the game picked: only one that's played there, isn't locked, and is for this many. False: not that one)
    setPick(pl, md) { const i = PLACES.findIndex(p => p.id === pl); if (!okPlace(i) || !gameChoices(pl).includes(md) || lockedCard(cardOf(md), pl, mpOn())) return false; pi = i; place = pl; mode = md; try { localStorage.setItem('rs_menu', JSON.stringify({ place, mode })); } catch (e) {} if (mp.sayPick) mp.sayPick(); getPic(); return true; },
    // (what's picked still works after going into or out of a room, or a lock coming in: else the first that does)
    // (never once a game's loading: a mate joining the host's game, with it locked since for the next one, would be put in another one)
    fixPick() { if (going) return false; const i = PLACES.findIndex(p => p.id === place), was = place + mode; if (!okPlace(i) && !devGrid) { pi = PLACES.findIndex((p, k) => okPlace(k)); place = PLACES[pi].id; }
      if (!gameChoices(place).includes(mode) || lockedCard(cardOf(mode), place, mpOn())) { const ids = cardsFor(place, mpOn()).map(m => m.id), L = window.RSLocks.lockedOf(ids); mode = defVar(ids.filter(x => !L.includes(x))[0] || ids[0]); } return was !== place + mode; },
    char: () => mpChar, setChar(id) { const c = cgrid.querySelector(`.mate[data-id="${id}"]`); if (!c) return; pickChar(c); try { localStorage.setItem('rs_mp_char', mpChar); } catch (e) {} if (mp.net && mp.net.connected && mp.sayHi) { mp.sayHi(); lobby(); } },
    waiting: () => amHost() ? [...mp.net.players.values()].filter(p => !p.ready) : [], max: () => mp.net ? Math.min(mp.net.max || 20, mp.RO ? mp.RO.optNum('max') : 20) : 20,
    hearOut, setReady(on) { if (mp.net && !!mp.ready !== !!on) $('#room-ready').click(); }, setOpt(k, v) { if (!mp.net || !mp.net.host || !mp.RO) return; if (k === 'lock') mp.locked = !!v; else mp.RO.setOpts({ [k]: v }); mp.net.send({ t: 'ropts', o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 }); lobby(); },
    kick(id) { const p = mp.net && mp.net.host && [...mp.net.players.values()].find(x => String(x.id) === String(id)); if (!p) return; mp.net.send({ t: 'kick', to: p.id, why: 'kick' }); sysChat(`${p.name || 'A player'} was removed`); },
    chat(t) { $('#room-chat-in').value = t; sendChat(); }, status: () => $('#mp-status2').innerHTML,
    async share() { const u = inviteURL(); if (navigator.share) { try { await navigator.share({ title: 'Ronnie Simulator', text: `Come and eat with me! Room ${mp.net.code}`, url: u }); return 'sent'; } catch (e) { if (e && e.name === 'AbortError') return ''; } } await copyLink(); return $('#room-link-msg').textContent; },
    async copy() { await copyLink(); return $('#room-link-msg').textContent; },
    join(code) { mp.picked = true; $('#mp-code2').value = code; $('#mp-join2').click(); }, go: () => window.__menuGo(), titleRoom: () => $('#rejoin-btn'),
  };
})();
