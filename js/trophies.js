// THE TROPHIES (the owner, 2026-12-24: "get trophies in this game ... Ronnie bangs out call of duty"): the list, and nothing else
// (no pictures: js/trophyart.js; no page: js/trophypage.js; what's been done: js/progress.js, which gives them out).
// [id, bronze | silver | gold | platinum, what for (GROUPS), name, how you get it, the joke, what's counted, how many]
// What's counted is a number in the record (js/progress.js KEYS), or one it works out from the guns: kills, heads, life (the most
// kills in one life), camos, golds (guns with GOLD on), dark. 'all': every other trophy.
// Ids are for good (they're not saved anywhere: what's been done is, so a trophy's never lost, but a new name for one is a new one)
export const GROUPS = [['eat', 'STUFFING HIS FACE'], ['runpub', 'RUN THE PUB'], ['date', 'DATE NIGHT'], ['shop', 'SWEEP, BARBECUE AND EAT-OFF'],
  ['imposter', 'IMPOSTER'], ['prophunt', 'PROP HUNT'], ['boss', 'BOSS FIGHT'], ['fives', 'KICK ABOUT'], ['salad', 'ROCKET LEAGUE'], ['snd', 'SEARCH AND DESTROY'], ['all', 'THE LOT']];
export const TROPHIES = [
  ['starter', 'b', 'eat', 'THAT WAS THE STARTER', 'Eat 50 bites', "He's asked what's for main.", 'bites', 50],
  ['bored', 's', 'eat', "HE'S NOT HUNGRY", 'Eat 1,000 bites', "He's bored.", 'bites', 1000],
  ['fridge', 'g', 'eat', 'THE FRIDGE IS EMPTY', 'Eat 10,000 bites', "So is next door's.", 'bites', 10000],
  ['breathe', 'b', 'eat', "BREATHING'S OPTIONAL", 'Get a x10 combo', 'Ten on the bounce. Chew, Ron.', 'combo', 10],
  ['floor', 's', 'eat', "THE FLOOR'S WORRIED", 'Reach the biggest size', "He's on both scales.", 'size', 10],
  ['veg', 'b', 'eat', 'BY ACCIDENT', 'Eat 25 bits of veg', "Tommy's told everyone.", 'veg', 25],
  ['again', 's', 'eat', 'SAME AGAIN', 'Have 200 drinks', 'Aidan calls that a quiet Tuesday.', 'drinks', 200],
  ['telly', 'b', 'eat', 'NOTHING ON ANYWAY', 'Smash 5 tellies', 'The licence people have rung.', 'tvs', 5],
  ['helping', 'b', 'eat', 'HE WAS ONLY HELPING', 'Hit Tommy with 25 things', 'Not one caught.', 'tommy', 25],
  ['walk', 's', 'eat', 'ACCIDENTAL EXERCISE', 'Walk 10 km', 'Mostly to the fridge.', 'walk', 10000],
  ['squad', 's', 'eat', 'STILL HERE, LADS', 'Finish 20 games of The Whole Squad', "He's still not had a salad.", 'squad', 20],
  ['shift', 'b', 'runpub', 'FIRST SHIFT', 'Finish a night behind the bar', 'Nobody died. Good start.', 'runpub', 1],
  ['settle', 's', 'runpub', 'LET IT SETTLE', 'Serve 250 punters', 'Aidan timed every one.', 'served', 250],
  ['tyler', 'b', 'runpub', 'NICE TRY, TYLER', 'Refuse 10 kids after booze', 'The moustache was a pen.', 'carded', 10],
  ['outside', 's', 'runpub', 'TAKE IT OUTSIDE', 'Break up 20 fights', 'They did. He followed them.', 'fights', 20],
  ['till', 'g', 'runpub', "THE TILL WON'T SHUT", 'Take £300 in one night', "Lewis has 'borrowed' some.", 'night', 300],
  ['saw', 'b', 'date', 'SHE NEVER SAW', 'Sneak 50 mouthfuls past Chloe', 'She saw.', 'sneak', 50],
  ['bandit', 's', 'date', 'TOILET BREAK BANDIT', "Raid 50 plates while she's in the loo", 'She was gone ninety seconds.', 'raid', 50],
  ['chester', 'b', 'date', 'CHESTER GETS THE BED', 'Get busted by Chloe 10 times', 'Enjoy the sofa, babe.', 'busted', 10],
  ['bigshop', 'b', 'shop', 'THE BIG SHOP', '10,000 calories in one trolley', "There's always a wonky wheel.", 'trolley', 10000],
  ['tofu', 's', 'shop', 'KEEP YOUR TOFU', 'Knock Ian over 10 times', "He's having a lie down.", 'ko', 10],
  ['gob', 'b', 'shop', 'GOB ON HIM', 'Score 200 in an Eat-Off', 'Sixty seconds. No napkin.', 'score', 200],
  ['champ', 'g', 'shop', 'UNDISPUTED', 'Win 10 Ranked Eat-Offs', 'Disputed by his mum.', 'eatw', 10],
  ['knew', 'b', 'imposter', 'I KNEW IT WAS YOU', 'Win as one of the faithful', 'He said that about everyone.', 'impw', 1],
  ['wasnt', 's', 'imposter', "IT WASN'T ME", 'Win 5 games as the imposter', 'It was him.', 'impi', 5],
  ['employee', 's', 'imposter', 'EMPLOYEE OF THE MONTH', 'Do 100 jobs', "It's his first one.", 'jobs', 100],
  ['bin', 'b', 'prophunt', "I'M A BIN", 'Last a whole round as a prop', 'Nobody looked twice.', 'hid', 1],
  ['seen', 's', 'prophunt', 'SEEN YOU', 'Find 50 props', "Kegs don't giggle.", 'finds', 50],
  ['furniture', 'g', 'prophunt', 'PART OF THE FURNITURE', 'Win 15 games of Prop Hunt', 'Somebody sat on him.', 'phw', 15],
  ['biglad', 'b', 'boss', 'BIG LAD DOWN', 'Beat a boss', 'Mind your feet.', 'bossw', 1],
  ['shirts', 'g', 'boss', 'GIANT PROBLEM', 'Beat 25 bosses', "They've run out of big shirts.", 'bossw', 25],
  ['jumper', 'b', 'fives', 'JUMPERS FOR GOALPOSTS', 'Score a goal in KICK ABOUT', 'His mum wants the jumper back.', 'fvg', 1],
  ['onplate', 's', 'fives', 'ON A PLATE', 'Set up 25 goals', "The first plate he's ever passed on.", 'fva', 25],
  ['megs', 's', 'fives', 'MEGS!', 'Get 50 nutmegs', "They've all started standing funny.", 'fvm', 50],
  ['safe', 's', 'fives', 'SAFE HANDS', 'Make 25 saves', 'Belly, mostly.', 'fvs', 25],
  ['boot', 'g', 'fives', 'GOLDEN BOOT', 'Score 100 goals', "He can't see it when he looks down.", 'fvg', 100],
  ['sunday', 'g', 'fives', 'SUNDAY LEAGUE LEGEND', 'Win 25 games of KICK ABOUT', 'Paid in pies.', 'fvw', 25],
  ['nobrakes', 'b', 'salad', 'NO BRAKES NEEDED', 'Score a goal in ROCKET LEAGUE', 'He was only trying to park.', 'sbg', 1],
  ['lift', 's', 'salad', 'GIVE US A LIFT', 'Set up 25 goals', 'Dropped it right at the door. No tip.', 'sba', 25],
  ['parked', 's', 'salad', 'PARKED THE BUS', 'Make 25 saves', "It's a van, but still.", 'sbs', 25],
  ['buff', 's', 'salad', "THAT'LL BUFF OUT", 'Write off 25 cars', 'It did not buff out.', 'sbd', 25],
  ['noclaims', 'g', 'salad', 'NO CLAIMS BONUS', 'Score 100 goals', 'The insurance people have stopped answering.', 'sbg', 100],
  ['instructor', 'g', 'salad', 'THE INSTRUCTOR CRIED', 'Get gold in all seven of the challenges in PRACTICE', "Happy tears, he says. He's changed jobs.", 'sbq', 7],
  ['licence', 'g', 'salad', "HOW'S HE GOT A LICENCE?", 'Win 25 games of ROCKET LEAGUE', 'He printed it.', 'sbw', 25],
  ['warning', 'b', 'snd', 'WARNING SHOT', 'Get a kill', 'It hit him in the face.', 'kills', 1],
  ['ticktick', 'b', 'snd', 'TICK TICK', 'Plant the bomb 5 times', 'Somebody left a bag here.', 'pl', 5],
  ['turnoff', 's', 'snd', 'TURNED IT OFF', 'Defuse 15 bombs', 'And on again. Then off again.', 'df', 15],
  ['eyebrows', 's', 'snd', 'BETWEEN THE EYEBROWS', 'Get 100 headshots', 'Right between them. Both of them.', 'heads', 100],
  ['paint', 'b', 'snd', 'FRESH PAINT', 'Unlock a gun camo', 'Still tacky. Mind your jumper.', 'camos', 1],
  ['sitdown', 'g', 'snd', 'SIT DOWN, ALL OF YOU', '5 kills in one life', 'Not one of them stood back up.', 'life', 5],
  ['heavy', 'g', 'snd', 'SOLID, THAT', 'Get GOLD on a gun', "Don't bite it, Ron.", 'golds', 1],
  ['outdoors', 'g', 'snd', "HE'S NOT BEEN OUTSIDE", 'Get DARK MATTER', 'His mum leaves his tea at the door.', 'dark', 1],
  ['bed', 'p', 'all', 'GO TO BED, RONNIE', 'Get every other trophy', "There's nothing left. He's looked.", 'all', 0],
].map(([id, tier, grp, name, how, joke, key, n]) => ({ id, tier, grp, name, how, joke, key, n }));
TROPHIES[TROPHIES.length - 1].n = TROPHIES.length - 1;
// Once the platinum's got it's got, whatever's added to the list afterwards (js/progress.js keeps it as a number of its own, `plat`). These are the others
// there were before that was written down: a record from then with every one of them had it. (Not to be added to)
export const FIRST = 'starter bored fridge breathe floor veg again telly helping walk squad shift settle tyler outside till saw bandit chester bigshop tofu gob champ knew wasnt employee bin seen furniture biglad shirts warning ticktick turnoff eyebrows paint sitdown heavy outdoors'.split(' ');
export const TIERS = { b: 'BRONZE', s: 'SILVER', g: 'GOLD', p: 'PLATINUM' };
