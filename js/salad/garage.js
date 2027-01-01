// ROCKET LEAGUE's LOCKER, the facts and what you've earned (docs/salad.md): everybody's 2nd, 3rd and 4th cars (the 1st: data.js CARS), 32 trails, ten balls, how each is unlocked, what's
// picked, and all of it kept on the phone. No three.js, no page: the pages are locker.js, the pictures pics.js, the cars' shapes tools/salad/cars/<id>.mjs, the balls balls.js, the trails trail.js
// A car's only how it looks and sounds: the match (sim.js) is never told
import { CARS, carOf as first } from './data.js';
import { MADE } from './made.js';

// as CARS is, `trail` and `horn` and `bang` out of the ones there are. <who>2: finish a match as them; 3: win two; 4: score five; 5: win five
export const MORE = {
  ronnie2: { name: 'THE BURGER', c: ['#d98a2b', '#6b2f14'], joke: 'Comes with a side. The side\'s another one.', horn: 'burp', trail: 'chilli', bang: 'kebab' },
  ronnie3: { name: 'THE BED', c: ['#3c4f9e', '#f2ead8'], joke: 'Nought to asleep in four seconds.', horn: 'squelch', trail: 'fizz', bang: 'kebab' },
  ronnie4: { name: 'THE ICE CREAM VAN', c: ['#fff1f6', '#ff8fb8'], joke: 'Plays the tune. Never stops. He\'s had all of it.', horn: 'jingle', trail: 'froth', bang: 'kebab' },
  ronnie5: { name: 'THE F40', c: ['#d40d12', '#0d0d0f'], joke: 'No radio, no carpets. Still found somewhere for a kebab.', horn: 'airhorn', trail: 'chilli', bang: 'kebab' },
  ronnie6: { name: 'THE INVISIBLE CAR', c: ['#dfe9ee', '#15161a'], joke: 'He hasn\'t got a car yet. This is it.', horn: 'kazoo', trail: 'smoke', bang: 'kebab' },
  ronnie7: { name: 'THE DELOREAN', c: ['#aeb4ba', '#2f9dff'], joke: 'Gone back to 1985 for a chippy tea at the old price.', horn: 'riff', trail: 'bolts', bang: 'kebab' },
  ronnie8: { name: 'THE RED BULL CAR', c: ['#c3c8cf', '#173a8f'], joke: 'The can\'s empty. He isn\'t.', horn: 'psst', trail: 'fizz', bang: 'fizz' },
  tommy2: { name: 'THE GREENGROCER', c: ['#2f7d3a', '#f2c230'], joke: 'Five a day. All of them aimed at Ronnie.', horn: 'parp', trail: 'slime', bang: 'broccoli' },
  tommy3: { name: 'THE BIRTHDAY CAKE', c: ['#f7b7cf', '#fff6e4'], joke: 'A whole day older than yours.', horn: 'jingle', trail: 'sparks', bang: 'broccoli' },
  tommy4: { name: 'THE SAFE', c: ['#5b6672', '#e0a63a'], joke: 'It\'s his. It\'s locked. You can look.', horn: 'bell', trail: 'gold', bang: 'broccoli' },
  tommy5: { name: 'THE COUNTRYMAN', c: ['#474644', '#0d0d10'], joke: 'Goes anywhere. Mostly Tesco.', horn: 'toot', trail: 'smoke', bang: 'broccoli' },
  tommy6: { name: 'THE BALL', c: ['#e8eaee', '#14151a'], joke: 'It\'s his ball. If he goes home, so does everyone.', horn: 'whistle', trail: 'dust', bang: 'broccoli' },
  tommy7: { name: 'THE KOPPARBERG MOBILE', c: ['#131316', '#d9a02a'], joke: 'Best served chilled. Like his driving.', horn: 'psst', trail: 'fizz', bang: 'fizz' },
  chloe2: { name: 'THE NOODLE BOWL', c: ['#d8322e', '#f6e3b0'], joke: 'Came out in the wrong order. Still finished it.', horn: 'ping', trail: 'petals', bang: 'lettuce' },
  chloe3: { name: 'THE GOOD BOY', c: ['#c98a4b', '#f6dcb8'], joke: 'Chester\'s driving. She\'s just holding on.', horn: 'squelch', trail: 'hair', bang: 'lettuce' },
  chloe4: { name: 'THE CARROT', c: ['#f47a16', '#3f9a2f'], joke: 'Good for your eyes. Look where you\'re going.', horn: 'toot', trail: 'clover', bang: 'lettuce' },
  lewis2: { name: 'THE PROTEIN TUB', c: ['#17181c', '#e53935'], joke: 'Two scoops. No legs.', horn: 'airhorn', trail: 'dust', bang: 'protein' },
  lewis3: { name: 'THE BUBBLE CAR', c: ['#e8443a', '#fff4e0'], joke: 'He\'s folded in. He\'s not getting out.', horn: 'toot', trail: 'bubbles', bang: 'protein' },
  lewis4: { name: 'THE TANK', c: ['#66703c', '#2f3420'], joke: 'Built like one. From the waist up.', horn: 'airhorn', trail: 'dust', bang: 'protein' },
  lewis5: { name: 'THE BATMOBILE', c: ['#1b1c1f', '#c8ccd2'], joke: 'He\'s Batman. At night. In a vest.', horn: 'boost', trail: 'flames', bang: 'protein' },
  lewis6: { name: 'THE INCREDIBILE', c: ['#0c0d10', '#4cc4ee'], joke: 'The roof\'s off. His shoulders wouldn\'t go in.', horn: 'boost', trail: 'sparks', bang: 'protein' },
  lewis7: { name: 'THE GT3', c: ['#f4f5f6', '#14151a'], joke: 'Two seats. One\'s for the protein.', horn: 'boost', trail: 'smoke', bang: 'protein' },
  lewis8: { name: 'THE 2 SERIES', c: ['#121317', '#3d8fd8'], joke: 'The indicators are still in the wrapper.', horn: 'airhorn', trail: 'smoke', bang: 'protein' },
  harry2: { name: 'THE CANDY VAN', c: ['#f3f3f1', '#ff4fa3'], joke: 'Pick \'n\' mix. He picked. He mixed. None left.', horn: 'jingle', trail: 'bubbles', bang: 'hearts' },
  harry3: { name: 'THE SWAN', c: ['#ffffff', '#ff9a1f'], joke: 'They mate for life. He\'s had it since Tuesday.', horn: 'smooch', trail: 'hearts', bang: 'hearts' },
  harry4: { name: 'THE TABLE FOR TWO', c: ['#c2182b', '#fff8f0'], joke: 'She\'s running late. Eleven days late.', horn: 'fiddle', trail: 'hearts', bang: 'hearts' },
  aidan2: { name: 'THE BAR', c: ['#5a2f16', '#1f5a3a'], joke: 'Last orders was in 2016.', horn: 'bell', trail: 'froth', bang: 'pints' },
  aidan3: { name: 'THE TROLLEY', c: ['#c8ccd2', '#1e63c8'], joke: 'He didn\'t find it. It found him.', horn: 'squelch', trail: 'sparks', bang: 'pints' },
  aidan4: { name: 'THE SOFA', c: ['#7a4a2a', '#e8622a'], joke: 'He said he\'d sleep on it.', horn: 'burp', trail: 'dust', bang: 'pints' },
  aidan5: { name: 'THE GUINNESS MOBILE', c: ['#0d0b0c', '#e0a63a'], joke: 'He let it settle. Then he floored it.', horn: 'burp', trail: 'froth', bang: 'pints' },
  noah2: { name: 'THE RUGBY BALL', c: ['#a5522a', '#fff4e0'], joke: 'Built for contact. Bounces wherever it likes.', horn: 'airhorn', trail: 'dust', bang: 'bricks' },
  noah3: { name: 'THE STEAMROLLER', c: ['#3b7a4a', '#c9a227'], joke: 'You\'ve got time to move. You won\'t.', horn: 'ship', trail: 'smoke', bang: 'bricks' },
  noah4: { name: 'THE BULL', c: ['#5a2a1c', '#f0e2c8'], joke: 'Saw red. It was a post box.', horn: 'reverse', trail: 'smoke', bang: 'bricks' },
  noah5: { name: 'THE RED DEVIL', c: ['#7c0209', '#e0a63a'], joke: 'Went to hell for a burger. Kept the car.', horn: 'airhorn', trail: 'flames', bang: 'bricks' },
  oliver2: { name: 'THE UNBOXING', c: ['#c79a63', '#8a6a3c'], joke: 'Sixteen minutes to open. Nothing in it.', horn: 'ping', trail: 'likes', bang: 'flash' },
  oliver3: { name: 'THE CAMERA', c: ['#1c1d22', '#c8ccd2'], joke: 'Always rolling. Never paid.', horn: 'ping', trail: 'sparks', bang: 'flash' },
  oliver4: { name: 'THE SECURITY BUGGY', c: ['#ffe21a', '#1a3f9e'], joke: 'Seen you on camera four. Posted it.', horn: 'reverse', trail: 'likes', bang: 'flash' },
  oliver5: { name: 'THE WIENERMOBILE', c: ['#f6b73c', '#d8401c'], joke: 'A sausage with its own number plate. He\'s filmed the lot.', horn: 'toot', trail: 'likes', bang: 'flash' },
  oliver6: { name: 'THE E-BIKE', c: ['#6f8f7c', '#16171a'], joke: 'He pedals. The battery does the work.', horn: 'bell', trail: 'likes', bang: 'flash' },
  oliver7: { name: 'WALKING', c: ['#d79a1e', '#16171a'], joke: 'No car. Ten thousand steps by half time.', horn: 'whistle', trail: 'dust', bang: 'flash' },
  dylan2: { name: 'THE AMP', c: ['#17171a', '#d9b25a'], joke: 'Goes up to eleven. So does he.', horn: 'riff', trail: 'notes', bang: 'rubbish' },
  dylan3: { name: 'THE GRAND PIANO', c: ['#0c0c10', '#f6f2e6'], joke: 'Don\'t look back. There\'s no mirror.', horn: 'fiddle', trail: 'notes', bang: 'rubbish' },
  dylan4: { name: 'THE BUBBLE BATH', c: ['#f4f7fa', '#58b8d8'], joke: 'Not getting out till the second album.', horn: 'squelch', trail: 'bubbles', bang: 'rubbish' },
  dylan5: { name: 'DOUBLE DECKER NIBLET', c: ['#c8141c', '#f3ead2'], joke: 'You wait ages for a niblet, then it\'s a double.', horn: 'lorry', trail: 'notes', bang: 'rubbish' },
  dylan6: { name: 'ROUND ABOUT NIGHTMARE', c: ['#121317', '#8d9399'], joke: 'Parked it himself. Against that.', horn: 'reverse', trail: 'smoke', bang: 'rubbish' },
  connor2: { name: 'THE PARADE BUS', c: ['#c8102e', '#ffd54a'], joke: 'One cup. Every street. Twice.', horn: 'airhorn', trail: 'petals', bang: 'stout' },
  connor3: { name: 'THE BANANA', c: ['#ffd92e', '#6b4a1a'], joke: 'He didn\'t slip. It was the car.', horn: 'squelch', trail: 'slime', bang: 'stout' },
  connor4: { name: 'THE TRACTOR', c: ['#1f6fc4', '#d8322e'], joke: 'Thirty cars behind it. Lovely day.', horn: 'ship', trail: 'dust', bang: 'stout' },
  connor5: { name: 'THE LIVERBIRD', c: ['#a00611', '#e8b040'], joke: 'Never walks alone. Never walks.', horn: 'whistle', trail: 'gold', bang: 'stout' },
  ethan2: { name: 'THE BARGAIN BUCKET', c: ['#d81f2a', '#ffffff'], joke: 'Fourteen pieces. One seat.', horn: 'burp', trail: 'flames', bang: 'fireworks' },
  ethan3: { name: 'THE CONTROLLER', c: ['#eef0f4', '#2b6be0'], joke: 'It\'s not him. It\'s the controller.', horn: 'boost', trail: 'sparks', bang: 'fireworks' },
  ethan4: { name: 'THE JET', c: ['#f6f8fb', '#5b3fa0'], joke: 'The nose comes down for landing.', horn: 'boost', trail: 'smoke', bang: 'fireworks' },
  ian2: { name: 'THE BARBECUE', c: ['#1b1c1f', '#ff6a1a'], joke: 'It\'s not burnt. It\'s healthy.', horn: 'bell', trail: 'smoke', bang: 'fish' },
  ian3: { name: 'THE BIG CATCH', c: ['#e8902a', '#fbe6b8'], joke: 'It was THIS big.', horn: 'squelch', trail: 'bubbles', bang: 'fish' },
  ian4: { name: 'THE CARAVAN', c: ['#f3efe2', '#7a5a3a'], joke: 'Doing forty. Forty behind it.', horn: 'ship', trail: 'dust', bang: 'fish' },
  ian5: { name: 'THE RICE COOKER', c: ['#eceae4', '#8d9096'], joke: 'Says twenty minutes. Been in there since Tuesday.', horn: 'ping', trail: 'froth', bang: 'fish' },
  alfie2: { name: 'THE FOOTBALL BOOT', c: ['#1450d0', '#ffffff'], joke: 'Sunday league. Saturday\'s still on it.', horn: 'parp', trail: 'dust', bang: 'fireworks' },
  alfie3: { name: 'THE BACK PIECE', c: ['#1d7a5a', '#e0482a'], joke: 'The front half was going to be extra.', horn: 'boost', trail: 'flames', bang: 'fireworks' },
  alfie4: { name: 'THE SINGLE SEATER', c: ['#0b2f9e', '#ffffff'], joke: 'Quickest thing in the retail park.', horn: 'boost', trail: 'flames', bang: 'fireworks' },
  alfie5: { name: 'THE BAG MOBILE', c: ['#dcecff', '#1b4ea6'], joke: 'It\'s sugar. There was more of it this morning.', horn: 'psst', trail: 'snow', bang: 'fireworks' },
  aidanw2: { name: 'THE TROPHY CABINET', c: ['#7a4a22', '#dff2ff'], joke: 'Plenty of room in it.', horn: 'bell', trail: 'dust', bang: 'crutches' },
  aidanw3: { name: 'THE AMBULANCE', c: ['#f6f7f2', '#2f9a4a'], joke: 'He\'s not ill. It\'s just quicker for the knee.', horn: 'reverse', trail: 'smoke', bang: 'crutches' },
  aidanw4: { name: 'THE COCKEREL', c: ['#fbfaf4', '#d8221e'], joke: 'Up first. Finishes fifth.', horn: 'riff', trail: 'petals', bang: 'crutches' },
  aidanw5: { name: 'THE LIDL BAG', c: ['#0a4fb0', '#ffe000'], joke: '5p for the bag. His knee wouldn\'t do a second trip.', horn: 'ping', trail: 'sparks', bang: 'crutches' },
  ben2: { name: 'THE TURKEY', c: ['#6a3a1e', '#e0862a'], joke: 'Booked Turkey. Got this.', horn: 'squelch', trail: 'hair', bang: 'wigs' },
  ben3: { name: 'THE COOKER', c: ['#d7dade', '#22252a'], joke: 'Full English at sixty.', horn: 'bell', trail: 'flames', bang: 'wigs' },
  ben4: { name: 'THE MAGIC CARPET', c: ['#a51d3a', '#e6b13a'], joke: 'Two weeks all in. Hairline extra.', horn: 'fiddle', trail: 'gold', bang: 'wigs' },
  ben5: { name: 'TURKISH AIRLINES', c: ['#f5f6f5', '#c8102e'], joke: 'One way with hair loss. Back with a head bandage.', horn: 'ping', trail: 'smoke', bang: 'wigs' },
  ben6: { name: 'THE OLD BOY', c: ['#b59a70', '#6a1c26'], joke: 'Flat out at eight. In bed by nine.', horn: 'reverse', trail: 'dust', bang: 'wigs' },
  joe2: { name: 'THE FLOOR SCRUBBER', c: ['#ffcf1a', '#3a4048'], joke: 'Clean up, aisle four.', horn: 'reverse', trail: 'bubbles', bang: 'worms' },
  joe3: { name: 'THE TENT', c: ['#4f7a35', '#e8dcb8'], joke: 'Be prepared. He\'s brought a spoon.', horn: 'toot', trail: 'clover', bang: 'worms' },
  joe4: { name: 'THE APPLE', c: ['#c81e2a', '#6fb02c'], joke: 'The worm\'s found somewhere to live.', horn: 'squelch', trail: 'slime', bang: 'worms' },
};
export const WHO = Object.keys(CARS), carOf = (id) => CARS[id] || MORE[id] || first('');
// whose it is, and which of theirs (four each, Oliver's got five, Lewis eight)
export const whose = (id) => (MORE[id] ? id.slice(0, -1) : id), which = (id) => (MORE[id] ? +id.slice(-1) : 1);
// their cars, in order: a car whose shapes haven't been made isn't one
const has = (id) => !!MADE[id];
export const garageOf = (who) => [who, ...[2, 3, 4, 5, 6, 7, 8].map(n => who + n).filter(id => MORE[id] && has(id))], carNo = (who, n) => { const id = who + n; return n > 1 && MORE[id] && has(id) ? id : who; };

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
export function clean(x) { x = obj(x); const t = {}, by = {}, p = obj(x.p), car = {}; for (const k of T) t[k] = whole(obj(x.t)[k]); for (const w of WHO) { const b = obj(obj(x.by)[w]); by[w] = {}; for (const k of B) by[w][k] = whole(b[k]); const n = obj(p.car)[w]; if (Number.isInteger(n) && n > 1 && n < 9 && MORE[w + n]) car[w] = n; } return { t, by, p: { car, trail: TRAILS.some(q => q.id === p.trail) ? p.trail : '', ball: BALLS.some(q => q.id === p.ball) ? p.ball : 'football' } }; }
let D = null; const data = () => { if (!D) { let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} D = clean(j); } return D; }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
export const again = () => { D = null; };      // (read it again: for the tests)
export const developing = () => { try { return sessionStorage.getItem('rs_dev') === '1'; } catch (e) { return false; } };

// how one's earned: { ok, line, have, of }. kind: 'car' 'trail' 'ball'
const NAME = { aidan: 'AIDAN O', aidanw: 'AIDAN W' }; export const nm = (w) => NAME[w] || w.toUpperCase();
// (the owner, 2027-01-01: "Don't need to do unlock details for these yet I'm just deciding what cars to add": they're everybody's who's him, till somebody says how they're won)
export const NO_CAR = new Set(['oliver6', 'oliver7', 'ronnie6']);      // (only somebody on a bike, on foot, or sat on nothing: nothing to spray or bolt anything to)
const FREE = new Set(['ronnie5', 'ronnie6', 'ronnie7', 'ronnie8', 'oliver6', 'oliver7', 'dylan5', 'alfie5', 'dylan6', 'noah5', 'connor5', 'ian5', 'tommy5', 'tommy6', 'tommy7', 'ben5', 'ben6', 'aidanw5', 'aidan5']);
function need(kind, id) {
  const d = data(), of = (have, n, line) => ({ have: Math.min(have, n), of: n, line, ok: have >= n }); if (kind === 'car') { if (FREE.has(id)) return of(0, 0, 'Yours'); const w = whose(id), b = d.by[w] || {}, n = which(id); return n === 2 ? of(b.m || 0, 1, `Finish a match as ${nm(w)}`) : n === 3 ? of(b.w || 0, 2, `Win 2 matches as ${nm(w)}`) : n === 4 ? of(b.g || 0, 5, `Score 5 goals as ${nm(w)}`) : n === 5 ? of(b.w || 0, 5, `Win 5 matches as ${nm(w)}`) : n === 6 ? of(b.m || 0, 10, `Finish 10 matches as ${nm(w)}`) : n === 7 ? of(b.g || 0, 15, `Score 15 goals as ${nm(w)}`) : n === 8 ? of(b.w || 0, 8, `Win 8 matches as ${nm(w)}`) : of(0, 0, 'Yours'); }
  const q = (kind === 'ball' ? BALLS : TRAILS).find(x => x.id === id); if (!q) return of(0, 1, ''); if (!q.by) return of(0, 0, 'Yours'); if (q.by === 'gof') return of((d.by[q.who] || {}).g || 0, 1, `Score a goal as ${nm(q.who)}`); return of(d.t[q.by], q.n, SAY[q.by][q.n > 1 ? 1 : 0].replace('#', q.n)); }
export const how = (kind, id) => { const n = need(kind, id); return developing() ? { ...n, ok: true } : n; }, got = (kind, id) => how(kind, id).ok;

// ---- what's picked. A car's each person's own; a trail and a ball are yours whoever you are ('' for a trail: whatever the car comes with). Anything that isn't yours isn't picked
export const myCar = (who) => { const id = carNo(who, data().p.car[who] || 1); return got('car', id) ? id : who; }, myTrail = () => { const t = data().p.trail; return t && got('trail', t) ? t : ''; }, myBall = () => { const b = data().p.ball; return got('ball', b) ? b : 'football'; };
export function put(kind, id) { const p = data().p; if (kind === 'trail' && !id) { p.trail = ''; keep(); return true; } if (!(kind === 'car' ? carOf(id) && (CARS[id] || MORE[id]) : (kind === 'ball' ? BALLS : TRAILS).some(x => x.id === id)) || !got(kind, id)) return false; if (kind === 'car') { if (which(id) > 1) p.car[whose(id)] = which(id); else delete p.car[id]; } else p[kind] = id; keep(); return true; }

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
