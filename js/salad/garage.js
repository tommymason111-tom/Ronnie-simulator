// ROCKET LEAGUE's LOCKER, the facts and what you've earned (docs/salad.md): everybody's 2nd, 3rd and 4th cars (the 1st: data.js CARS), 32 trails, ten balls, how each is unlocked, what's
// picked, and all of it kept on the phone. No three.js, no page: the pages are locker.js, the pictures pics.js, the cars' shapes tools/salad/cars/<id>.mjs, the balls balls.js, the trails trail.js
// A car's only how it looks and sounds: the match (sim.js) is never told
import { CARS, carOf as first } from './data.js';
import { MADE } from './made.js';

// as CARS is, `trail` and `horn` and `bang` out of the ones there are. <who>2: finish a match as them; 3: win two; 4: score five; 5: win five
export const MORE = {
  ronnie5: { name: 'THE F40', c: ['#d40d12', '#0d0d0f'], joke: 'No radio, no carpets. Still found somewhere for a kebab.', horn: 'airhorn', trail: 'chilli', bang: 'kebab' },
  ronnie6: { name: 'THE INVISIBLE CAR', c: ['#dfe9ee', '#15161a'], joke: 'He hasn\'t got a car yet. This is it.', horn: 'kazoo', trail: 'smoke', bang: 'kebab' },
  ronnie7: { name: 'THE DELOREAN', c: ['#aeb4ba', '#2f9dff'], joke: 'Gone back to 1985 for a chippy tea at the old price.', horn: 'riff', trail: 'bolts', bang: 'kebab' },
  ronnie8: { name: 'THE RED BULL CAR', c: ['#c3c8cf', '#173a8f'], joke: 'The can\'s empty. He isn\'t.', horn: 'psst', trail: 'fizz', bang: 'fizz' },
  tommy5: { name: 'THE COUNTRYMAN', c: ['#474644', '#0d0d10'], joke: 'Goes anywhere. Mostly Tesco.', horn: 'toot', trail: 'smoke', bang: 'broccoli' },
  tommy6: { name: 'THE BALL', c: ['#cfb482', '#5d4a2c'], joke: 'It\'s his ball. If he goes home, so does everyone.', horn: 'whistle', trail: 'dust', bang: 'broccoli' },
  tommy7: { name: 'THE KOPPARBERG MOBILE', c: ['#131316', '#d9a02a'], joke: 'Best served chilled. Like his driving.', horn: 'psst', trail: 'fizz', bang: 'fizz' },
  tommy8: { name: 'THE C2C', c: ['#f3f4f6', '#bb0b7f'], joke: 'He always gets it to work. Rarely on time.', horn: 'toot', trail: 'sparks', bang: 'rubbish' },
  chloe2: { name: 'THE WAGAMAMA', c: ['#f8f6f2', '#d20a0a'], joke: 'Ordered no prawns. Got three.', horn: 'ping', trail: 'petals', bang: 'lettuce' },
  chloe3: { name: 'THE GOOD BOY', c: ['#c98a4b', '#f3dcb6'], joke: 'Chester\'s driving. She\'s just holding on.', horn: 'squelch', trail: 'hair', bang: 'lettuce' },
  chloe4: { name: 'OLD BIG EARS', c: ['#e6e9f2', '#0b1f6b'], joke: 'Won it. It heard what you said about it, too.', horn: 'airhorn', trail: 'confetti', bang: 'lettuce' },
  lewis5: { name: 'THE BATMOBILE', c: ['#1b1c1f', '#c8ccd2'], joke: 'He\'s Batman. At night. In a vest.', horn: 'boost', trail: 'flames', bang: 'protein' },
  lewis6: { name: 'THE INCREDIBILE', c: ['#0c0d10', '#4cc4ee'], joke: 'The roof\'s off. His shoulders wouldn\'t go in.', horn: 'boost', trail: 'sparks', bang: 'protein' },
  lewis7: { name: 'THE GT3', c: ['#f4f5f6', '#14151a'], joke: 'Two seats. One\'s for the protein.', horn: 'boost', trail: 'smoke', bang: 'protein' },
  lewis8: { name: 'THE BM', c: ['#121317', '#3d8fd8'], joke: 'The indicators are still in the wrapper.', horn: 'airhorn', trail: 'smoke', bang: 'protein' },
  harry2: { name: 'THE CANDY VAN', c: ['#f3f3f1', '#ff4fa3'], joke: 'Pick \'n\' mix. He picked. He mixed. None left.', horn: 'jingle', trail: 'bubbles', bang: 'hearts' },
  harry3: { name: 'MATCHES', c: ['#f20a62', '#ff5620'], joke: 'Plenty more fish in the sea. He\'s matched with one.', horn: 'ping', trail: 'hearts', bang: 'hearts' },
  harry4: { name: 'THE HALF AND HALF', c: ['#6b1029', '#ffe100'], joke: 'One all. Every week.', horn: 'whistle', trail: 'feathers', bang: 'hearts' },
  aidan2: { name: 'THE BAR', c: ['#7a2c12', '#5a0a18'], joke: 'Last orders was in 2016.', horn: 'bell', trail: 'froth', bang: 'pints' },
  aidan4: { name: 'THE BUBBLE MACHINE', c: ['#6b1029', '#7cc6ee'], joke: 'Fortune\'s always hiding. So\'s the handbrake.', horn: 'whistle', trail: 'bubbles', bang: 'pints' },
  aidan5: { name: 'THE GUINNESS MOBILE', c: ['#0d0b0c', '#e0a63a'], joke: 'He let it settle. Then he floored it.', horn: 'burp', trail: 'froth', bang: 'pints' },
  noah2: { name: 'THE RUGBY BALL', c: ['#a5522a', '#fff4e0'], joke: 'Built for contact. Bounces wherever it likes.', horn: 'airhorn', trail: 'dust', bang: 'bricks' },
  noah5: { name: 'THE RED DEVIL', c: ['#7c0209', '#e0a63a'], joke: 'Went to hell for a burger. Still sings about 1999.', horn: 'airhorn', trail: 'flames', bang: 'bricks' },
  noah6: { name: 'THE ONE BITE', c: ['#e8e2d2', '#c4781c'], joke: 'A whole burger, boxed. It\'s gone by the whistle.', horn: 'burp', trail: 'dust', bang: 'bricks' },
  oliver4: { name: 'THE SECURITY BUGGY', c: ['#ffe21a', '#1a3f9e'], joke: 'Seen you on camera four. Posted it.', horn: 'reverse', trail: 'likes', bang: 'flash' },
  oliver5: { name: 'THE WIENERMOBILE', c: ['#f6b73c', '#d8401c'], joke: 'A sausage with its own number plate. He\'s filmed the lot.', horn: 'toot', trail: 'likes', bang: 'flash' },
  oliver6: { name: 'THE E-BIKE', c: ['#6f8f7c', '#16171a'], joke: 'He pedals. The battery does the work.', horn: 'bell', trail: 'likes', bang: 'flash' },
  oliver7: { name: 'WALKING', c: ['#d79a1e', '#16171a'], joke: 'No car. Ten thousand steps by half time.', horn: 'whistle', trail: 'dust', bang: 'flash' },
  oliver8: { name: 'TURKISH ON WHEELS', c: ['#c9151b', '#0f6f9a'], joke: 'Salad, boss? All the sauces? It\'s two quid extra.', horn: 'jingle', trail: 'chips', bang: 'kebab' },
  dylan2: { name: 'CHAMPAGNE SUPERNIBLET', c: ['#17171a', '#d9b25a'], joke: 'Anyway, here\'s Dylan.', horn: 'riff', trail: 'notes', bang: 'rubbish' },
  dylan5: { name: 'DOUBLE DECKER NIBLET', c: ['#c8141c', '#f3ead2'], joke: 'You wait ages for a niblet, then it\'s a double.', horn: 'lorry', trail: 'notes', bang: 'rubbish' },
  dylan6: { name: 'ROUND ABOUT NIGHTMARE', c: ['#121317', '#8d9399'], joke: 'Parked it himself. Against that.', horn: 'reverse', trail: 'smoke', bang: 'rubbish' },
  dylan7: { name: 'THE JACK DANIEL\'S', c: ['#111113', '#d9781a'], joke: 'Served neat. The Coke just came for the ride.', horn: 'riff', trail: 'notes', bang: 'rubbish' },
  connor2: { name: 'THE PARADE BUS', c: ['#c8102e', '#ffd54a'], joke: 'One cup. Every street. Twice.', horn: 'airhorn', trail: 'petals', bang: 'stout' },
  connor3: { name: 'THE BANANA', c: ['#ffd92e', '#6b4a1a'], joke: 'He didn\'t slip. It was the car.', horn: 'squelch', trail: 'slime', bang: 'stout' },
  connor5: { name: 'THE LIVERBIRD', c: ['#a00611', '#e8b040'], joke: 'Never walks alone. Never walks.', horn: 'whistle', trail: 'gold', bang: 'stout' },
  ethan2: { name: 'THE BARGAIN BUCKET', c: ['#a3080c', '#ffffff'], joke: 'Fourteen pieces. One seat.', horn: 'burp', trail: 'flames', bang: 'fireworks' },
  ethan3: { name: 'THE CONTROLLER', c: ['#eef0f4', '#2b6be0'], joke: 'It\'s not drift. It\'s him.', horn: 'boost', trail: 'sparks', bang: 'fireworks' },
  ethan4: { name: 'THE NOSE MOBILE', c: ['#e8a98c', '#2f9fd8'], joke: 'It gets there ten minutes before he does.', horn: 'foghorn', trail: 'fizz', bang: 'fireworks' },
  ian2: { name: 'THE BARBECUE', c: ['#c8141c', '#3a3d42'], joke: 'It\'s not burnt. It\'s healthy.', horn: 'bell', trail: 'smoke', bang: 'fish' },
  ian3: { name: 'THE BIG CATCH', c: ['#a8691e', '#f4e2b4'], joke: 'It was THIS big. Not to scale.', horn: 'squelch', trail: 'bubbles', bang: 'fish' },
  ian5: { name: 'THE RICE COOKER', c: ['#eceae4', '#8d9096'], joke: 'Says twenty minutes. Been in there since Tuesday.', horn: 'ping', trail: 'froth', bang: 'fish' },
  alfie2: { name: 'THE FOOTBALL BOOT', c: ['#1450d0', '#ffffff'], joke: 'Just do it. He\'s just done his hamstring.', horn: 'parp', trail: 'dust', bang: 'fireworks' },
  alfie3: { name: 'THE BACK PIECE', c: ['#1d7a5a', '#e0482a'], joke: 'He only came in for a small one.', horn: 'boost', trail: 'smoke', bang: 'fireworks' },
  alfie5: { name: 'THE BAG MOBILE', c: ['#dcecff', '#1b4ea6'], joke: 'It\'s sugar. There was more of it this morning.', horn: 'psst', trail: 'snow', bang: 'fireworks' },
  aidanw2: { name: 'THE TROPHY CABINET', c: ['#22398f', '#5c2513'], joke: 'One Audi Cup. Room for another.', horn: 'bell', trail: 'dust', bang: 'crutches' },
  aidanw3: { name: 'THE AMBULANCE', c: ['#f6dc10', '#067a3a'], joke: 'Rapid response. Unless there\'s stairs.', horn: 'reverse', trail: 'smoke', bang: 'crutches' },
  aidanw5: { name: 'THE LIDL BAG', c: ['#0a4fb0', '#ffe000'], joke: '5p for the bag. His knee wouldn\'t do a second trip.', horn: 'ping', trail: 'sparks', bang: 'crutches' },
  ben3: { name: 'THE COOKER', c: ['#c6cbd1', '#dca63a'], joke: 'Table nine\'s been waiting since kick-off.', horn: 'bell', trail: 'flames', bang: 'wigs' },
  ben5: { name: 'TURKISH AIRLINES', c: ['#f5f6f5', '#c8102e'], joke: 'One way with hair loss. Back with a head bandage.', horn: 'ping', trail: 'smoke', bang: 'wigs' },
  ben6: { name: 'THE OLD BOY', c: ['#b59a70', '#6a1c26'], joke: 'Flat out at eight. In bed by nine.', horn: 'reverse', trail: 'dust', bang: 'wigs' },
  joe2: { name: 'THE MORRISONS SCRUBBER', c: ['#00563f', '#ffc20e'], joke: 'Clean up, aisle four.', horn: 'reverse', trail: 'bubbles', bang: 'worms' },
  joe3: { name: 'THE TENT', c: ['#4f7a35', '#e8dcb8'], joke: 'Be prepared. He\'s brought a spoon.', horn: 'toot', trail: 'clover', bang: 'worms' },
  joe5: { name: 'THE KOPITE', c: ['#c8102e', '#f2b632'], joke: 'Six stars, one beach ball. This does not slip.', horn: 'airhorn', trail: 'gold', bang: 'fireworks' },
};
export const WHO = Object.keys(CARS), carOf = (id) => CARS[id] || MORE[id] || first('');
// whose it is, and which of theirs (three to eight each)
export const whose = (id) => (MORE[id] ? id.slice(0, -1) : id), which = (id) => (MORE[id] ? +id.slice(-1) : 1);
// their cars, in order: a car whose shapes haven't been made isn't one
const has = (id) => !!MADE[id];
// (madeOf: every one of theirs there's shapes for; garageOf: what's in their garage, a card each)
export const madeOf = (who) => { const L = [who, ...[2, 3, 4, 5, 6, 7, 8].map(n => who + n).filter(id => MORE[id])].filter(has); return L.length ? L : [who]; };
// ONE CAR, TWO BODIES (the owner, 2027-01-02: "The e bike and walk should be combined into one, for this car you should be able to change the full body kit from e bike to walk in game so that everyone has 4 cars still"): one card in the garage, the one he was last in
// of them, and which is in the mod shop's BODYWORK, FULL BODY KIT. Everywhere else (a match, a room, the files) they're what they were: a car each
const BODIES = { oliver6: ['oliver6', 'oliver7'] }, cardOf = (id) => Object.keys(BODIES).find(k => BODIES[k].includes(id)) || id, worn = (id) => (BODIES[id] && BODIES[id].find(b => which(b) === data().p.body[id])) || id;
export const bodiesOf = (id) => (BODIES[cardOf(id)] || []).filter(has), garageOf = (who) => madeOf(who).filter(id => cardOf(id) === id).map(worn);
// (the one they start with: the first there is. Tommy, Lewis, Oliver and Dylan's very first ones went, with twenty others: the owner's marks, 2027-01-01. Anybody who'd one of those picked has this)
export const firstOf = (who) => madeOf(who)[0], carNo = (who, n) => { const id = n > 1 ? who + n : who; return (n > 1 ? MORE[id] : CARS[id]) && has(id) ? id : firstOf(who); };

// THE TRAILS, in trail.js KIND's order: sixteen that came with the first cars (score as whoever's it is and anybody can have it), sixteen more for what you've done, and six that are everybody's from the start (new ones go at the END: the order's saved, and sent)
export const TRAILS = [['smoke', 'SMOKE', 'tommy'], ['chilli', 'CHILLIES', 'ronnie'], ['petals', 'PETALS', 'chloe'], ['gold', 'GOLD', 'lewis'], ['hearts', 'HEARTS', 'harry'], ['froth', 'FROTH', 'aidan'], ['dust', 'BRICK DUST', 'noah'], ['likes', 'LIKES', 'oliver'], ['notes', 'NOTES', 'dylan'], ['clover', 'CLOVER', 'connor'], ['fizz', 'FIZZ', 'ethan'], ['bubbles', 'BUBBLES', 'ian'], ['flames', 'FLAMES', 'alfie'], ['sparks', 'SPARKS', 'aidanw'], ['hair', 'HAIR', 'ben'], ['slime', 'SLIME', 'joe'],
  ['confetti', 'CONFETTI', 'w', 1], ['chips', 'CHIPS', 'g', 3], ['popcorn', 'POPCORN', 'm', 5], ['feathers', 'FEATHERS', 'f', 50], ['snow', 'SNOW', 's', 5], ['stars', 'STARS', 'g', 10], ['leaves', 'LEAVES', 'm', 10], ['ghosts', 'GHOSTS', 'd', 5], ['ducks', 'RUBBER DUCKS', 'a', 3], ['bolts', 'LIGHTNING', 'hw', 1], ['cash', 'CASH', 'w', 10], ['lettuce', 'LETTUCE', 'pw', 1], ['doughnuts', 'DOUGHNUTS', 'cm', 1], ['skulls', 'SKULLS', 'd', 20], ['pizza', 'PIZZA', 'g', 25], ['crowns', 'CROWNS', 'v', 5],
  ['bricks', 'ACTUAL BRICKS'], ['burgers', 'BURGERS'], ['pints', 'PINTS'], ['fish', 'FRESH FISH'], ['dumbbells', 'DUMBBELLS'], ['broccoli', 'BROCCOLI']].map(([id, name, by, n]) => (!by ? { id, name } : n ? { id, name, by, n } : { id, name, by: 'gof', who: by, n: 1 }));
// THE BALLS (balls.js draws them)
export const BALLS = [['football', 'THE FOOTBALL'], ['beach', 'BEACH BALL', 'm', 3], ['basket', 'BASKETBALL', 'g', 5], ['tennis', 'TENNIS BALL', 's', 8], ['eight', 'EIGHT BALL', 'd', 8], ['disco', 'DISCO BALL', 'w', 8], ['mint', 'THE MINT', 'w', 3], ['bands', 'ELASTIC BANDS', 'f', 100], ['scotch', 'SCOTCH EGG', 'm', 8], ['plasma', 'STORM IN A BALL', 'g', 20]].map(([id, name, by, n]) => ({ id, name, by, n }));

// ---- what's been done. t: everything; by: as each of them. All of it whole numbers, and anything else in there's thrown away
const KEY = 'rs_salad_locker', T = ['m', 'w', 'g', 's', 'd', 'a', 'f', 'v', 'hw', 'pw', 'cm'], B = ['m', 'w', 'g'], whole = (v) => (typeof v === 'number' && v > 0 && isFinite(v) ? Math.min(1e6, Math.floor(v)) : 0), obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
// (m matches finished, w won, g goals, s saves, d write-offs, a goals set up, f flips and spins, v best on the pitch, hw a heat seeker won, pw a power-ups won, cm a silly rules finished)
const SAY = { m: ['Finish a match', 'Finish # matches'], w: ['Win a match', 'Win # matches'], g: ['Score a goal', 'Score # goals'], s: ['Make a save', 'Make # saves'], d: ['Write somebody off', 'Write off # cars'], a: ['Set up a goal', 'Set up # goals'], f: ['Do a flip', 'Do # flips or spins'], v: ['Be driver of the match', 'Be driver of the match # times'], hw: ['Win a HEAT SEEKER', 'Win # HEAT SEEKERS'], pw: ['Win a POWER-UPS match', 'Win # POWER-UPS matches'], cm: ['Finish a SILLY RULES match', 'Finish # SILLY RULES matches'] };
export function clean(x) { x = obj(x); const t = {}, by = {}, p = obj(x.p), car = {}, body = {}; for (const k in BODIES) if (BODIES[k].slice(1).some(b => which(b) === obj(p.body)[k])) body[k] = p.body[k]; for (const k of T) t[k] = whole(obj(x.t)[k]); for (const w of WHO) { const b = obj(obj(x.by)[w]); by[w] = {}; for (const k of B) by[w][k] = whole(b[k]); const n = obj(p.car)[w]; if (Number.isInteger(n) && n > 1 && n < 9 && MORE[w + n]) car[w] = n; } return { t, by, p: { car, body, trail: TRAILS.some(q => q.id === p.trail) ? p.trail : '', ball: BALLS.some(q => q.id === p.ball) ? p.ball : 'football' } }; }
let D = null; const data = () => { if (!D) { let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} D = clean(j); } return D; }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
export const again = () => { D = null; };      // (read it again: for the tests)
export const developing = () => { try { return sessionStorage.getItem('rs_dev') === '1'; } catch (e) { return false; } };

// how one's earned: { ok, line, have, of }. kind: 'car' 'trail' 'ball'
const NAME = { aidan: 'AIDAN O', aidanw: 'AIDAN W' }; export const nm = (w) => NAME[w] || w.toUpperCase();
// (the owner, 2027-01-01: "Don't need to do unlock details for these yet I'm just deciding what cars to add": they're everybody's who's him, till somebody says how they're won)
export const NO_CAR = new Set(['oliver6', 'oliver7', 'ronnie6']);      // (only somebody on a bike, on foot, or sat on nothing: nothing to spray or bolt anything to)
const FREE = new Set(['ronnie5', 'ronnie6', 'ronnie7', 'ronnie8', 'oliver6', 'oliver7', 'oliver8', 'dylan5', 'alfie5', 'dylan6', 'dylan7', 'noah5', 'noah6', 'connor5', 'ian5', 'tommy5', 'tommy6', 'tommy7', 'tommy8', 'ben5', 'ben6', 'aidanw5', 'aidan5', 'joe5']);
function need(kind, id) {
  const d = data(), of = (have, n, line) => ({ have: Math.min(have, n), of: n, line, ok: have >= n }); if (kind === 'car') { if (FREE.has(id) || id === firstOf(whose(id))) return of(0, 0, 'Yours'); const w = whose(id), b = d.by[w] || {}, n = which(id); return n === 2 ? of(b.m || 0, 1, `Finish a match as ${nm(w)}`) : n === 3 ? of(b.w || 0, 2, `Win 2 matches as ${nm(w)}`) : n === 4 ? of(b.g || 0, 5, `Score 5 goals as ${nm(w)}`) : n === 5 ? of(b.w || 0, 5, `Win 5 matches as ${nm(w)}`) : n === 6 ? of(b.m || 0, 10, `Finish 10 matches as ${nm(w)}`) : n === 7 ? of(b.g || 0, 15, `Score 15 goals as ${nm(w)}`) : n === 8 ? of(b.w || 0, 8, `Win 8 matches as ${nm(w)}`) : of(0, 0, 'Yours'); }
  const q = (kind === 'ball' ? BALLS : TRAILS).find(x => x.id === id); if (!q) return of(0, 1, ''); if (!q.by) return of(0, 0, 'Yours'); if (q.by === 'gof') return of((d.by[q.who] || {}).g || 0, 1, `Score a goal as ${nm(q.who)}`); return of(d.t[q.by], q.n, SAY[q.by][q.n > 1 ? 1 : 0].replace('#', q.n)); }
export const how = (kind, id) => { const n = need(kind, id); return developing() ? { ...n, ok: true } : n; }, got = (kind, id) => how(kind, id).ok;

// ---- what's picked. A car's each person's own; a trail and a ball are yours whoever you are ('' for a trail: whatever the car comes with). Anything that isn't yours isn't picked
export const myCar = (who) => { const id = carNo(who, data().p.car[who] || 1); return got('car', id) ? id : firstOf(who); }, myTrail = () => { const t = data().p.trail; return t && got('trail', t) ? t : ''; }, myBall = () => { const b = data().p.ball; return got('ball', b) ? b : 'football'; };
export function put(kind, id) { const p = data().p; if (kind === 'trail' && !id) { p.trail = ''; keep(); return true; } if (!(kind === 'car' ? carOf(id) && (CARS[id] || MORE[id]) : (kind === 'ball' ? BALLS : TRAILS).some(x => x.id === id)) || !got(kind, id)) return false; if (kind === 'car') { if (id !== firstOf(whose(id))) p.car[whose(id)] = which(id); else delete p.car[whose(id)]; const k = cardOf(id); if (BODIES[k]) { if (k === id) delete p.body[k]; else p.body[k] = which(id); } } else p[kind] = id; keep(); return true; }

// ---- a match is over. r: { who, won, goals, saves, demos, assists, flips, best, mode }. Back comes what that's unlocked: [{ kind, id, name }]
const every = () => [...WHO.flatMap(w => garageOf(w).slice(1).map(id => ['car', id])), ...BALLS.slice(1).map(b => ['ball', b.id]), ...TRAILS.map(t => ['trail', t.id])], nameOf_ = (k, id) => (k === 'car' ? carOf(id).name : (k === 'ball' ? BALLS : TRAILS).find(x => x.id === id).name);
export function finish(r) {
  if (developing() || !CARS[r.who]) return []; const d = data(), was = every().filter(([k, id]) => !need(k, id).ok), up = (o, k, n) => { o[k] = whole(o[k] + (whole(n))); }, b = d.by[r.who], w = r.won ? 1 : 0; for (const o of [d.t, b]) { up(o, 'm', 1); up(o, 'w', w); up(o, 'g', r.goals); }
  up(d.t, 's', r.saves); up(d.t, 'd', r.demos); up(d.t, 'a', r.assists); up(d.t, 'f', r.flips); up(d.t, 'v', r.best ? 1 : 0); if (r.mode === 'heat') up(d.t, 'hw', w); if (r.mode === 'power') up(d.t, 'pw', w); if (r.mode === 'custom') up(d.t, 'cm', 1); keep();
  return was.filter(([k, id]) => need(k, id).ok).map(([kind, id]) => ({ kind, id, name: nameOf_(kind, id) })); }

// ---- in a match: everybody's look is [which car, which trail (0 the car's own)], and the ball's a number. Whatever comes in is one of those or it's the first (or for a look, 0: hasn't said yet)
export const tidyLook = (x) => (Array.isArray(x) ? [[1, 2, 3, 4, 5, 6, 7, 8].includes(x[0]) ? x[0] : 1, Number.isInteger(x[1]) && x[1] > 0 && x[1] <= TRAILS.length ? x[1] : 0] : 0), tidyBall = (n) => (Number.isInteger(n) && BALLS[n] ? n : 0);
export const myLook = (who) => [which(myCar(who)), TRAILS.findIndex(t => t.id === myTrail()) + 1], anyLook = (who) => { const L = garageOf(who); return [which(L[Math.floor(Math.random() * L.length)]), 0]; };
export const trailOf = (who, look) => (look && look[1] ? TRAILS[look[1] - 1].id : carOf(carNo(who, look ? look[0] : 1)).trail);
