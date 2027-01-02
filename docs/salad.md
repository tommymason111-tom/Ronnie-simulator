# ROCKET LEAGUE: car football in THE FOOD BOWL (the owner, 2026-12-25)

The owner wanted car football of our own in the game, understood properly and written for this one, with everybody in their own car.

Cars, a giant football, two goals, and a glass bowl you can drive up the sides of. 1 to 5 a side, bots fill the seats, five minutes, next goal wins if it's level. Called ROCKET LEAGUE since 2.31.530 (the owner's choice, 2026-12-27; ROCKET SALAD before; the files and the mode's id are still `salad`). The art, lettering, cars, sounds and code are our own: never the real one's logo or anything of theirs. The sizes, the driving and the camera are the real thing's, 1:1 (the owner, 2026-12-25: "copy this exactly ... the size a 1:1 replica ... physics and gameplay exactly the same"), from what other people have measured and published: see THE NUMBERS.

## Why that game's good, and what of it we keep
1. **The car does the talking.** No kick button: how hard and where the ball goes is how fast, where and at what angle you hit it. Kept whole.
2. **Boost is the game's money.** 33 a second, 100 in the tank; big ones in the corners and half way (big orange orbs; its ring fills up while one's coming back), small ones on the way. Leaving a good place to fill up is the choice you keep making.
3. **Jump, jump again, flip.** A jump, a second in the air, or push a way and flip that way: a burst of speed and a harder hit.
4. **The walls are floor.** Everything's curved into everything else, so you drive up the side and across the top if you're quick.
5. **It never stops.** No throw-ins, no fouls. A goal, a replay, a countdown, off again.
6. **Hit somebody flat out and they're a write-off**, back in three seconds.
7. **Easy to drive, years to be good at.** So on a phone one thumb does it: push the stick and it goes that way, let go and it stops; held down, the pedal pulls it back over on to its wheels; the camera watches the ball for you.

## Ours
- **THE FOOD BOWL** (THE SALAD BOWL till 2027-01-02; still `salad` in the code): 81.92 by 102.4 m, 20.48 high (the real size: THE NUMBERS), a glass bowl by the estuary, chicken nuggets for seats. The ball is a white football with dark panels (it was a tomato till 2.31.515; the owner: "I need it to be a ball and not a tomato"). A goal goes off in the colour of whoever scored it: a flash, a ring running out over the net and the grass, the net shaking.
- **Everybody's own car** (`js/salad/data.js` CARS): all the same size and speed underneath, so it's fair; the look, the horn, the boost trail and what a goal does are theirs.

| Who | Car |
|---|---|
| Ronnie | THE KEBAB VAN: a doner turning on the roof, chilli sauce trail |
| Tommy | THE THREE-WHEELER: his, and you're not borrowing it |
| Chloe | THE SALAD CONVERTIBLE: pink, lettuce on the back seat |
| Lewis | THE BLACKED-OUT 4x4: OI OI on the plate, a barbell on the roof |
| Harry | THE LOVE WAGON: hearts, roses, a heart-shaped back window |
| Aidan | THE BARREL: a beer barrel on wheels, a pump for a gear stick |
| Noah | THE DEMOLITION TRUCK: a digger's bucket on the front |
| Oliver | THE INFLUENCER: white, too low, a ring light on the roof |
| Dylan | THE WHEELIE BIN: green, a lid that flaps, speakers in the back |
| Connor | THE ROUND: a green taxi, light always on, "just the one more" |
| Ethan | THE CAN: a Pepsi Max can on its side |
| Ian | THE BOAT: fishing boat on wheels, rods out the back |
| Alfie | THE BOY RACER: Chelsea blue, a spoiler bigger than the car, tattoos down the side |
| Aidan W | THE MOBILITY SCOOTER: the knee's fine |
| Ben | THE HAIR TRANSPLANT: a full head of hair on the roof, in the wind |
| Joe | THE WORM: a long bendy limo that wriggles |

## The locker (the owner, 2026-12-26: "4 cars per person", "different trails", "10 different balls")
The car that's up stands in a 3D garage (`js/garage3d.js`), here and on THE GARAGE's own page: turned with a finger, zoomed with two; a locked one can be looked at, with what gets it, and isn't put on. Three pages, opened from THE GARAGE's YOUR CAR, and from the game's own LOCKER (a person's page → CARS). What's yours and what's picked is on the device (`localStorage rs_salad_locker`; anything odd in it's thrown away). Developer mode has the lot.

**Since 2026-12-30 that page is DYLAN'S DINGERS, his mod shop** (`docs/wiki/requests-2026-12-30-dingers.md`). It opens on their four cars, with MOD SHOP, TRAIL and BALL under them. MOD SHOP: six tabs (BUILDS, COSMETICS, BODYWORK, PERFORMANCE, WHEELS, INTERIOR), a line for each kind of part, and a page behind each line. BOOST TRAIL (in COSMETICS) is the trails. Nothing else has any parts yet: the owner will say what they are, and until then a page is STANDARD, FITTED, and a word from Dylan. Parts go in `js/dingers/menu.js`; what the garage has to show is `w.kit`, `{ line: part }`, in `show(box, w, k)`. Nothing in the shop changes how a car drives, so the stats are the same for all and say so; the day a part has `stats`, that line goes by itself. **They'd only be the bars: `sim.js` knows nothing about parts, and everybody drives the same is the rule.**

| Who | Finish a match as them | Win 2 as them | Score 5 as them |
|---|---|---|---|
| Ronnie | THE BURGER | THE BED | THE ICE CREAM VAN |
| Tommy | THE GREENGROCER | THE BIRTHDAY CAKE | THE SAFE |
| Chloe | THE NOODLE BOWL | THE GOOD BOY | THE CARROT |
| Lewis | THE PROTEIN TUB | THE BUBBLE CAR | THE TANK |
| Harry | THE WHITE VAN | THE SWAN | THE TABLE FOR TWO |
| Aidan O | THE BAR | THE TROLLEY | THE SOFA |
| Noah | THE RUGBY BALL | THE STEAMROLLER | THE BULL |
| Oliver | THE UNBOXING | THE CAMERA | THE SECURITY BUGGY |
| Dylan | THE AMP | THE GRAND PIANO | THE BUBBLE BATH |
| Connor | THE PARADE BUS | THE BANANA | THE TRACTOR |
| Ethan | THE BARGAIN BUCKET | THE CONTROLLER | THE NOSE MOBILE |
| Ian | THE BARBECUE | THE BIG CATCH | THE CARAVAN |
| Alfie | THE FOOTBALL BOOT | THE BACK PIECE | THE SINGLE SEATER |
| Aidan W | THE TROPHY CABINET | THE AMBULANCE | THE COCKEREL |
| Ben | THE TURKEY | THE COOKER | THE MAGIC CARPET |
| Joe | THE FLOOR SCRUBBER | THE TENT | THE APPLE |

- **Trails:** everybody's own sixteen (score as them, and it's anybody's), sixteen more off your totals (CONFETTI to CROWNS), and six free from the start (ACTUAL BRICKS, BURGERS, PINTS, FRESH FISH, DUMBBELLS, BROCCOLI). No ribbons, no speed lines (the owner turned them down).
- **Real things come out of them** (the owner, 2027-01-01: "actual bricks... just for the animation, they don't stay there"): a trail that's a THING throws out little solid ones that bounce twice, lie down and shrink away in 1.5 s, with its own puffs round them; a trail that's STUFF (smoke, flames, slime) is layered puffs. Nothing touches the match. `bits.js` models them (112 triangles each at most), `trail.js` LOOKS, HOW and TRAIL say how each goes. Two draws and 4,608 triangles at most however many are boosting (the ten heaviest cars leave 4,620 of the 250,000), none when nobody is; 32 things at most, the ones near you first. A new trail goes at the END of KIND and TRAILS. Pictures: `node tools/salad/trailpics.mjs sheet`, `things`, `tyres`, `pics`; the sheet of them all is `docs/cars/trails.jpg`.
- **Tyre smoke** off the back wheels when a car's sliding (`view.js` skid, over 2.5 m/s sideways): `h.smoke` on the view's car is its colour (-1 a rainbow, unset pale). Not in a replay: the tape doesn't keep the slide.
- **Horns:** 26 (`sound.js` HORNS), named for the shop in `js/dingers/horns.js`.
- **Balls:** THE FOOTBALL, then BEACH BALL, BASKETBALL, TENNIS BALL, EIGHT BALL, DISCO BALL, THE MINT, ELASTIC BANDS, SCOTCH EGG, STORM IN A BALL. They look different and bounce the same. The pitch has the host's.
- **In a match:** you drive what you picked, bots get any of theirs. In a room everybody's picks go round with the players' names (`lk`) and the ball with the deal (`bl`): no server change, anything that isn't one of ours is their first car, and a car's look is never in the match itself, so it can't put two phones out of step.
- **At full time:** what that match unlocked, by its picture.
- **What a car costs:** 100 KB to get, about 1 MB on the chip (0.25 its shape, 0.8 its driver's picture), two draws, the same as the first sixteen. Only the cars in the match are got. The new ones' lettering is a sheet of its own (`decals2`, 2.8 MB, once), got when the first of them is. The menus' pictures are one file (`pics.bin`, 0.9 MB), each opened when it's on the screen, 0.5 MB a car and 0.15 a ball or a trail.
- **Pictures of all of them, numbered 1 to 78** (what the owner points at): `docs/cars/`, made by `node tools/salad/sheets.mjs`. Keep the numbers as they are.
- **To make another car:** its facts in `js/salad/garage.js` MORE, its shape in `tools/salad/cars/<id>.mjs` (the kit's in `bodies.mjs`), look at it with `PEEK=x.png node tools/salad/cars.mjs <id>`, then the same without PEEK. It's in the locker as soon as it's in `js/salad/made.js`. Lettering: `tools/salad/decals2.py`, then make every car again that's on that sheet.

### Real parts on the cars (the owner, 2027-01-01)

Every car made the new way, 52 of them (2027-01-02): `READY` in `js/dingers/parts.js` says which cars can be modded (one with no `x_` parts of its own can't); that file has every part, and `tidyPlate` (a plate typed in: 10 characters, no rude words).

- **What's picked** is in `rs_dingers`; `js/dingers/menu.js` `kitOf`, `tidyKit`. In a room it goes with the look, and it's tidied again at the other end.
- **Spoilers and aerials fit the car:** `tools/salad/mould.mjs` measures how high a car's bodywork is and where its back edge is (`info.fit`), and `kit.js sat()` lays their feet on that. A new car needs one line, `mould(C, lid, { spoiler: z, topper: [x, z] })`. Then `tools/salad/refit.mjs` (`cars.mjs` runs it) feels the car as it's really drawn and, if anything floats or sinks, moves the spoiler and the aerial to the nearest place where every one of them has its feet down (`info.fits`: a close map under each). Nowhere flat, a bucket of chicken or a boat: they stand on a chrome rack (`info.at.rack`, `RACK` in `fitout.mjs`), there only when a shop one is. Things of the car's own that stand where a wing would (THE AMP's guitar and parka) are its group `spoiler`, so they step aside. `tests/carfit.test.mjs` checks every foot's down and no aerial's near a spoiler. Aerial toppers: `tools/salad/toppers.mjs`. No exhausts in the shop (owner, 2027-01-01): each car has one plain one of its own, `tailpipe()` in `fitout.mjs`.
- **A car with a real one's body (Lewis's four, owner, 2027-01-01):** `tools/salad/coach.mjs`. `loft()` a body from cross-sections, `cabin()` the glasshouse, `through()` a window cut right through, `hollow()` a grille or a lamp let in; then `coach()` for seams, windows, lamps, strips, badges, mirrors, all sat on the bodywork as it really is (`sit`). Windows and badges are drawn from straight in front and `recast()` square to the glass. `cars/lewis7.mjs` is the one to copy; `LOOK=0` or `1` builds only the match's or only the close-up one. A garage of more than five is two rows of four (`garage3d` `PART=eight`). A car's own wing is group `spoiler`: a shop one takes its place.
- **No car at all (Oliver on his e-bike and WALKING, Ronnie in THE INVISIBLE CAR; owner, 2027-01-01):** `NO_CAR` in `js/salad/garage.js`. Just the person, off their own model, moving: `tools/salad/people.mjs`, `person.mjs` bake the frames (4 bones a corner) and `js/salad/people.js` plays them: pedals or legs go with the speed, a lean into a turn. Still two draws. The same hit box and driving as everybody. Nothing in the mod shop goes on them but neon and trails, no SIT IN IT, the garage's camera always has all of them (`roomviews.js` `viewFor`), and written off they only throw sparks (`wreck.js` `PEOPLE`).
- **One car, two bodies (owner, 2027-01-02: "The e bike and walk should be combined into one"):** the e-bike and WALKING share a card; which one's in the mod shop, BODYWORK, FULL BODY KIT. `BODIES` in `js/salad/garage.js` (`bodiesOf`, `madeOf` every shape, `garageOf` a card each, four for everybody); a match and a room still know them as `oliver6` and `oliver7`.
- **2027-01-01's other five:** THE F40, THE DELOREAN, THE RED BULL CAR (`ronnie5`, `7`, `8`), DOUBLE DECKER NIBLET (`dylan5`), THE BAG MOBILE (`alfie5`: the clear plastic's `part: 5` in `C.X`). None needs unlocking yet: `FREE` in `garage.js`. Take one out of it and give it a rule in `MORE` when the owner decides.
- **Far up the pitch:** a car of 10,000 triangles or more has a second, shorter list of its own triangles in its file (`tools/salad/far.mjs`, run by `cars.mjs`; about 12 KB), drawn when it's under 80 dots long (`cars.js` `near`): same corners and paint, whoever's driving left alone. `saladlocker` `PARTS=match` works out the ten heaviest cars there can be by itself: 226,492 triangles in a match, 247,320 on the podium (limit 250,000).
- **A new car made this way:** `tools/salad/fancy.mjs` has what they share (lamps, plates, dash, tub, them sat in it, wheels), `booster()` in `fitout.mjs` the big round nozzle (`C.info.boost`: where the trail comes out in the garage). `cars/oliver5.mjs` (THE WIENERMOBILE, Oliver's fifth car, win 5 as him) is the one to copy. **The back's modelled round what comes out of it** (owner, 2027-01-01: nothing just stuck through the bodywork): add a socket to the body's sum for the booster and each pipe, bore it out, sit the part inside with a rubber seal round it (`bread`, `bores` in `oliver5.mjs`; walls 2.2 cm or more, or they tear when thinned). Lamps, plates and bumpers the same: `dip()` hollows the body for a `pill` or `shape` of lamps and `X.unit` fills it (floor, lamps, seal, clear cover level with the body), `X.tag` puts a plate in a chrome frame on a flat face joined to the body, `X.bumper` is on stays. Their driver twice: `AS=_hi HEAD=2100 REST=5200` and `AS=_lo HEAD=1900 REST=950 node tools/salad/drivers.mjs <who>`; fewer than 1900 and Oliver's head loses its top (`carfit` checks). Then its id in `parts.js` `READY`.
- **The glow and the shadow under a car are its own shape** (owner, 2027-01-02): `tools/salad/glow.mjs` looks straight down on a car and keeps the line round it (`info.edge`), where its wheels stand (`info.tread`: dark there) and the neon tube's path (`info.tube`, close to only). `cars.js` `edgeOf` turns the line into a 32 by 40 picture of distances, once a car; SHINE's `ring` draws the glow off it. Somebody with no car has `info.spots`: a small glow under each wheel, or each foot, which follows the foot and goes out as it lifts. `cars.mjs` does it to what it makes; `carfit` checks it.
- **Spoilers and aerials:** `tools/salad/refit.mjs` finds where they go. `HAND` in it is the cars where its best had its feet down and still looked wrong (behind a seat, lost in hair): a rack or a spot picked by eye. Look with `view.mjs` views `sp` and `tall`.
- **How it's drawn:** `js/salad/kit.js` swaps a group of the car (`x_rims`, `x_tyres`, `x_seats`, `x_steering`, `x_topper`) for one out of `mods.car`, and it's still one mesh: a car is two draws whatever's on it. Paint, plate, stickers and neon are uniforms. `js/salad/surfaces.js`: bread, cheese, leather, paint's finishes, chrome, lamps, rubber.
- **Close to:** `<id>.hi.car` and `mods.hi.car` (nearly three times the shape) are the lobby garage's alone (28,700 triangles for the burger: its limit, `tests/garage3d.test.mjs`). A match and ROCKET LEAGUE's own garage never fetch them.
- **Made by:** `tools/salad/cars/<id>.mjs` (a car in groups), `tools/salad/mods.mjs` (the parts), `modpics.mjs` (their pictures), `stickers.mjs`. They all write `made.js`: one at a time.
- **The one driving:** everybody's match copy has torn arms. `RAW=<full models> AS=_hi|_lo HEAD= REST= node tools/salad/drivers.mjs <who>` makes them again from the full model (Ronnie: 2100/5200 and 1660/1020). Do each when their car's done.
- **The other 63 cars** go through none of this and look the same to the pixel.
- **What could be next:** `docs/cars/ideas.md`, ticked where the burger has it.
- **A train (`tommy8`, THE C2C):** eight steel wheels, so no rims or tyres in the shop (`TRAIN` in `js/dingers/parts.js`; `kit.js` leaves them off too). In its `C.info`: `rod` (the crank, for the coupling rods: wheel parts 5 and 6, which go round and stay level), `long` and `mid` (its shadow and neon's length and middle). They're shader defines, so no other car pays for them. Its middle is near where the garage's plate turns: 1.32 m out at the most, and Dylan is at 1.34, so don't make it longer.

## Controls
| | Phone | Keyboard | Pad |
|---|---|---|---|
| Steer | left stick, sideways | A D | left stick |
| Go / back | push the stick anywhere forwards or sideways, as hard as you like; pull it back to brake and reverse; let go and it stops | W S | R2 / L2 |
| Boost | hold BOOST | Shift | circle, R1 |
| Jump, and again, or flip | JUMP; again with the stick pushed | Space | X |
| Slide round; in the air, spin | hold SLIDE | Q, Ctrl | square |
| Use your power-up (only with them on) | the top button | E, R | L1 |
| Look at the ball, or ahead | tap BALL | C | triangle |
| Look round (looking ahead only) | drag the screen anywhere there's no button | drag | right stick |
| Quick chat | the button top right, then one of the four | 1 2 3 4 | |
On a phone a thumb slid from BOOST on to JUMP presses both. In the air the stick tips the car: pushed up its nose goes down, sideways it turns; on keys and a controller, with SLIDE held and the stick hard over it's your own roll, and it's up to you to land it.

**SLIDE in the air spins it** (the owner, 2026-12-27; `spin.js`, on its own so `tests/saladspin.test.mjs` can run it in Node): SLOWLY ("the slide mid air should be slowly to spin your car round", 2.31.528; it was 10.5 to 16 rad/s). Off a proper jump a tap is once round, about a second and a half of it (4.2 rad/s, 6.6 at most when the floor's coming); held on a big one it goes again if there's time; off a little hop it leans over and comes back. It's always back on its wheels to land. On a phone the stick over to a side picks which way it turns. It's all in what's sent (`spin` in `net.js` pack), so a room needs nothing for it.

**Quick chat** (`hud.js` QUICK, the owner's four words for word): the button and its card are top right under the pause button and stay out till they're shut (remembered on the phone); what's said is top left in ONE box, a thin line each, three at most, five seconds each. In a room it's `sbQ` with a number, never words. Three in four seconds; after that the box says `Chat cooldown: 3s`, counting down, and the four go dim (the owner: it used to just not say anything). The bots say one now and then.

**Flat out** (`view.js` rk): the picture opens up 13% and the car pulls 0.7 m away, over a second or so, there's a whoosh as it starts, and the trail's twice as thick. **No speed lines**: they were made and the owner turned them down (2026-12-27).

**No jolts** (the owner, 2026-12-27: "the camera seems to jolt quite a lot when you flip", "I don't want the screen to visibly shake so much when the game counts down"): a flip used to push the picture out 7 degrees in one frame, and each number and GO did the same. Now nothing does; the camera follows a spot on a spring behind your car (`view.js` soften), and looking ahead it turns no quicker than 4 rad/s and not at all while you're tumbling. **Nor when you hit the ball** (the same day: "The camera also jolts when you hit the ball too, stop this"; `tests/saladcam.test.mjs` 1c). Ball cam's height was found by three guesses a frame, which within about 2.5 m of the ball never settled, so it went up and down 2 to 4 m from one frame to the next: 166 jolting frames in 90 s of a real match, the worst 452 m/s. Now it's one exact sum; one nearer than `NEAR` counts as that far off along the grass (or it dives over the top of it); the ball it follows is on the same spring as your car; it's turned with a limited push (`turn`, `PUSH`, `SPIN_`); it's let down on to its lowest height and eased through the glass; and a hard hit or a bump doesn't shake it. 5 frames now, the worst 10. Goals, write-offs and power-ups still push it, over a tenth of a second (`punch`). `tests/saladcam.test.mjs` measures it. The countdown is small, thin and orange (`css/salad.css` k-n, k-go).

**GO is go**: a thumb that's already down when the buttons come back (after a replay, or from the wait) is on the stick from there (`hud.js` again). It used to be dead till it was lifted.

**What the narrator says** (`lines.js`): goals, own goals, write-offs that are yours or happen to you, next goal wins, who won. The owner: "only like saying goal! And about you being demod ... not a running commentary". Don't add more without asking.

**Ways to play** (`rules.js`, the owner, 2026-12-27; the menu's first page; a room: `sbmode`): NORMAL; HEAT SEEKER (touch the ball and it flies itself at their goal, quicker every touch, boost never runs out; it kicks off as the real one does: a row in front of each goal, the ball popping up at one side, picked by the dice: data.js `ROW`); POWER-UPS (`power.js`: nine of them, one every ten seconds or so, on their own button; it counts down, then says what you've got); SILLY RULES (22 things, each a button that goes round what it can be; five ready-made sets, ANYTHING, CLEAR). `play({ mode, rules })` turns that into the numbers `Match` uses (`m.R`); a normal game is exactly the numbers below. A new rule is a line in `RULES` and wherever `sim.js` reads it; `tests/saladsim.test.mjs` `SB=modes` plays every value of every one. In a room only the host's list counts (MY SILLY RULES: the ones saved in their garage), and ice, heat and power-ups are 48 more bytes of the match's 540. `aura.js` draws the rings round cars, the ones that go out as something's used, and the ball's ice: one draw, none when there's nothing.

**Full time and the podium** (`podium.js`, `hud.js` full; the owner, 2026-12-29: "It should show the podium above scores of top 3 with others in front. I want wording to make more sense so it just says win or lost"): one page. YOU WON, YOU LOST or A DRAW at the top, the podium in what's left of the picture, the scores on a sheet under it (beside it on a wide screen) with 1, 2 and 3 on the cars that are up there. Three slices of cucumber on the centre spot: the best three of the match, whichever side they were on, are dropped on to them third, second, first (by points), a golden salad bowl comes down, it rains bits, and everybody else is parked in front. `hud.hole()` says where there's room and the camera's fitted to that. Nothing shakes and no horns. Made with the view and hidden, so nothing's compiled at the whistle. It's each phone's own: nothing's sent.

**Where the ball will land**: a soft dark shadow with a faint white edge (`bowl.js` mark), smaller and darker as it gets close.

## PRACTICE
The owner, 2026-12-28: "have a go at flips, wall driving and hitting the ball in the air with nobody in the way". PRACTICE on the menu's first page (your own games only): you, the ball and whichever arena's picked. It's the same match with one car in it and `free` set (`sim.js`: no clock, no count, and a goal's only said, `in`), so it drives exactly as a match does. Your car, the ball and the arena are already up behind the garage, so it's straight in.
- **What's on the screen:** a strip at the top where the score goes (`.sb-pt`: what it's called, how it's going, one short line saying what to do; everything that's said goes there, `hud.mum`), and a card down the left that's quick chat's twin (`.sb-pr`). Nothing in the middle, ever, and no big words.
- **The card:** Ball here, Roll one, In the air, Off the wall, Start again, Boost (endless or normal, remembered), Challenges. Keys F G H V R B and TAB; on a controller the arrows, L1 and SHARE. A goal's a flash in the net and a cheer, then the ball's back in front of you. No push on the picture, no horn, no replay.
- **No jolts:** the camera's taken round to a ball that's been moved at an even pace (`view.js` `glide`, `taken`), never over the top of your car; where the car's moved too it's a clean cut, as a kick-off is.
- **The challenges** (`practice.js` DRILLS, in the order they teach it): THE BASICS (eight things, one at a time, against the clock: gold 35 s, silver 75), TAP IT IN, FLIP INTO IT, IN GOAL, FROM HALF WAY, UP THE WALL, IN THE AIR (five goes each: 2, 4, 5 for bronze, silver, gold). A go's clock only starts once something's been touched. What a button's called goes by what's in your hands (`words`). The best at each is on the device (`rs_salad_practice`). Nothing in practice counts towards the locker or anybody's numbers.
- **Another challenge:** a line in DRILLS (`set`: where the car and the ball go for each of the five, `on`: what counts), and somebody who can do it in `tests/saladpractice.test.mjs` DO: gold has to be possible.

## YOUR NUMBERS
Every match finished counts for your username, on your own or in a room (the owner, 2026-12-28): matches, wins, goals, assists, saves, write-offs, driver of the match and the most points in one. Practice doesn't, bar how many of its challenges are gold (`sbq`: all seven's a trophy).
- **On the phone:** `locker.js` `full` counts them once a match (`js/progress.js` `sb*`), and they go up with everything else that's yours, 45 s apart at most. Till the server takes them (its heartbeat's `rec: 3`) they wait there, and SCORES says so and shows yours. What was in the locker from before goes in once (`progress.js` `before`, marked `rs_sbin`).
- **In a room** the host's game says it as well (`index.js` `report`), as every game's does. The server takes the higher of the two, so it's one match (`server/worker.js` OWN).
- **Shown:** SCORES (ROCKET LEAGUE, and 5-A-SIDE), PLAYER STATS' boards and everybody's page (`js/leaderboard.js`), and trophies in `js/trophies.js` (`salad`): a new one's on the full time page, in the locker's strip.

## THE NUMBERS
A metre is 100 of the real thing's units. 120 ticks a second. Measured by other people: the [RLBot wiki's useful values](https://github.com/RLBot/RLBot/wiki/Useful-Game-Values), [RocketSim](https://github.com/ZealanL/RocketSim) (MIT), the arena's curves from [rl_ball_sym](https://github.com/VirxEC/rl_ball_sym) (measured with a script, none of its shapes are in here). Our own code. `tests/saladsim.test.mjs` SB=real holds the match to them.
- **Arena**: 81.92 x 102.4 x 20.48; the corner walls on |x| + |z| = 80.64. Curves: side walls to floor 2.56, end walls to floor 1.6 (0.96 by the posts), to the roof 5.12, round the corners 8.74.
- **Goals**: 17.92 wide, 6.4 high, 8.8 deep; the net's back a 2.4 arc, its roof coming down to it. In when all of the ball's past 51.2425.
- **Ball**: radius 0.9275 (0.9125 to a car), a sixth of a car's weight, 60 m/s at most, spin 6 rad/s, keeps 0.6 of a bounce, slows 3% a second.
- **Car**: 1.205 x 0.867 x 0.387, everybody's the same; on four sprung wheels. 14.1 m/s on the pedal, 23 on boost, flat out from 22 (kept down to 21 for a second). 16 m/s² away, brakes 35, **let go, it stops at 12** (the real one's 5.25; the owner, 2026-12-27: "your car should not keep going if you let go"). Boost 9.92 (10.58 in the air), 33.3 a second, gravity 6.5.
- **Turning** (one over the radius): 0.69 standing, 0.40 at 5 m/s, 0.235 at 10, 0.1375 at 15, 0.088 at 23. Flat out with the wheel hard over: 12.34 m/s.
- **Jumps**: 2.92 m/s at once and 14.58 m/s² while it's held, 0.2 s at most; another, or a flip, for 1.25 s after. **A flip (ours, not the real one's; the owner, 2026-12-27: "flip further ... currently they feel a bit slow and not very useful")**: 7.5 m/s that way (5 there; more sideways and backwards the quicker you're going), once round exactly in 0.8 s and level again (1.2 s there), lifted enough that the nose clears the grass, and what it does clip it skims. Off the pedal (14) that's 22 and all of it kept: it was 19, and 16.7 once the nose had caught. Pulling the stick the other way stops the tumble.
- **In the air**: turns 12.46, 9.11 and 38.3 rad/s² (nose, round, over), 5.5 rad/s at most. Nothing rights it but you.
- **A hit**: the two lumps meeting, and 0.65 to 0.3 of how fast on top, flatter than it was. **A shunt**: up to 15 m/s on the floor, 19 in the air. Back 3 s after a write-off.
- **Boost on the floor**: 6 big (100, back in 10 s), 28 small (12, 4 s). **Kick-offs**: the five usual spots.

## How it's built
| File | What |
|---|---|
| `js/salad/sim.js` | THE MATCH: the bowl's shape, the ball, the cars, boost, goals, the clock. Plain JavaScript, no three.js, no page, no clock of its own: runs in Node (`tests/saladsim.test.mjs`) |
| `js/salad/rules.js`, `power.js`, `aura.js` | The modes and silly rules; what each power-up does; what they look like |
| `js/salad/podium.js` | The podium at full time |
| `js/salad/bots.js` | Who goes, who stays, where they aim, when they jump. Four levels |
| `js/salad/data.js` | Everybody's car, the pads, the levels, the options |
| `js/salad/net.js` | The room: the host runs it, everybody else guesses ahead (as `js/fives/net.js`) |
| `js/salad/index.js` | The mode: `ready`, `start`, `update(dt)`, `dispose`, wired in as 5-a-side is (`grep -n fives js/*.js`) |
| `js/salad/wreck.js` | Somebody written off: the fire, and the car in bits |
| `js/salad/view.js` | The frame: every car, the ball, the names (one drawing), the camera, the goal again (6 s of it kept) |
| `js/salad/cars.js`, `trail.js`, `packed.js` | The cars' own shapes and drivers, their boost trails, how their files are opened. A match asks with `forMatch(ids)` and they stay till it's made and over; the 3D garage only ever lets go of what it looked at (`spare`, `leave`). `garage3d` `PART=race` |
| `js/salad/garage.js`, `locker.js`, `css/saladlocker.css` | THE LOCKER: who's got which cars, what's unlocked and how; its pages (DYLAN'S DINGERS), and what everybody's in in a match |
| `js/dingers/menu.js`, `icons.js`, `lines.js`, `talk.js` | DYLAN'S DINGERS: the mod shop's tree and stats (data), its drawings, what he says and when |
| `js/salad/balls.js`, `pics.js`, `made.js` | The ten balls; the menus' pictures, all in one file; every made file's mark |
| `js/salad/practice.js`, `practicepage.js` | PRACTICE: a ball for the asking and the challenges (no page: runs in Node); what's on the screen for it |
| `js/salad/hud.js`, `css/salad.css`, `sound.js` | Score, clock, boost, buttons; engines, horns |
| `js/levels/bowl.js`, `arenas.js`, `tools/salad/` | The three arenas (ARENAS, below) and the cars' shapes, made ahead with their light baked in |

### The mode
The game holds it in `director.fives`, as it does 5-a-side: the page, the pause screen and the frame treat both alike (`js/main.js` `saladOn`). No eat meter in any of the matches (`fivesFrame`).
**The menu's one page at a time** (`hud.js` menu, `index.js` act; the owner, 2026-12-29: "you go one at a time"): WHICH GAME? (four, and PRACTICE; SILLY RULES has a page of its own after it), WHERE? (three arenas, ANY OF THEM), OPTIONS (how many, how long, how good) with DRIVE. Picking something goes on to the next page and it's all remembered, so three taps start a game. Back is one page back, and only the first page's leaves. YOUR CAR (`garage()`: the 3D garage, whose car, trail, ball) is a strip on every page and comes back to where you were. What's picked is got ready behind the page, so DRIVE is instant. `this.tab` is the page: `game` `rules` `where` `opts` `cars` `trail` `ball`; the state's `garage` for all of them.
In a room it opens on the same menu, and it's the host's: everybody else sees the page the host's on and what's picked, with nothing to press but their own car (and PAUSE, which they need: they've no back button). It goes as `sbS` with `{ menu: { p, o } }` in its `info` and no seats (an older game ignores it; no server change), to everybody as it changes and to whoever says `sbHi`; `menued()` checks it. It starts on the room's options (`sbmode` `sbar` `sbn`, a side at least, `sbmin`, `sblev`: `js/roomopts.js`) and writes what's changed back to them. Everybody's in their own character's car. DRIVE deals the seats (as even as they'll go), the squad's bots have the rest, and it's off once everybody's said they're there (`sbR`; 7 s at most). If the host goes, the next one has the menu where it was. `saladmenu` PART=room.
Messages: `sbHi` (hello), `sbS` (the match, from the host only), `sbN` (what you're pressing), `sbI` (who's in what, the host only), `sbR`. The host's own `Match` is the real one; everybody else's runs on ahead and is eased back to it. If the host goes, the next one has the match from where it was.
The camera (`view.js` chase): a 90 degree picture along the long side of the screen, **4.2 m back and 2.1 m up** (`BACK`, `HI`), a little further back the quicker you go. The real one's own settings are 2.7 and 1, which is what it was at first. Never lower than 1.4 m (`LOW`) with the ball in the air. **Don't bring it back in**: the owner has asked for further out twice (2026-12-27: "still seems a bit low and too close"; 2026-12-25: "I think the camera is slightly too low"). On the ball, the camera, the spot `HI` over your car *up the screen* and the ball are in one line, so the ball's in the middle and your car's in the same place under it, on the floor, up a wall, along one and on the roof. It never rolls with the car (the real one doesn't either). If that line comes from behind the glass the camera goes straight out through it, quickly, and whatever's in its way isn't drawn; it never squeezes up against your car (it used to: the ball was off the screen 47% of the time on a wall upright, 81% on its side; now 0%). `tests/saladcam.test.mjs`.

**A write-off** (`wreck.js`, the owner: "more impressive, it currently jolts and you don't really see anything"): a flash, a ring along the grass, fire, smoke and sparks, and the car in 22 bits in its own two colours, bouncing till they stop, thrown on the way whoever hit it was going. Two draws while there's one about, none otherwise; all of it worked out on the graphics chip. If it's you, the camera stays put, eases back and watches, then comes round to the ball till you're back. The shake is a rumble (two sines dying away), not a new random jump every frame.

**The scoreboard**: a tap on the score (Tab; BACK or SHARE on a controller), another shuts it: `js/fives/board.js`, 5-A-SIDE's as well. In a room the host sends everybody's numbers whenever one that's on it changes.
The menu and map pictures: `node tools/home/bowl.mjs`, and `node tools/home/bowl.mjs cards`. The loading screen: `js/loadscene/bowl.js`, baked by `tools/loadcast/bake_load.mjs bowl` (docs/WHERE.md, Loading screen). The how-to pictures are drawn by `js/howto.js` `saladPic`.
Tests: `stats` (STATS_ONLY=own,rl: your numbers, the server's side and a real match), `saladsim` (the match, the net, no page), `saladpractice` (PART=sim: every challenge done to gold in Node; cam: no jolts), `saladui` (every screen at every size, the thumbs; ONLY=practice), `saladroom` (two phones in a room), `saladarena` (the three arenas put up one after another in a match: costs, looks, nothing left behind).

### The match's contract
Metres, seconds, y up. x across (-40.96 to 40.96), z along (-51.2 to 51.2). Side 0 attacks -z, side 1 +z (as 5-a-side; the view turns round for side 1). A car's own axes: +z its nose, +y its roof, -x its right.
```js
import { Match, BOWL, room, out } from './sim.js';
feel(x, y, z, n)         // both of these at once, worked out exactly
room(x, y, z)            // how far that spot is from the nearest bit of the bowl, m: positive inside. The bowl's drawn from the same sum, so what you see is what you hit
out(x, y, z, n)          // the way into the bowl from the nearest bit of it (n: [3] to fill)
const m = new Match({ seed, sides: [[ids], [ids]], opts: { mins: 5, level: 1 } });      // 1 to 5 ids each side; slots 0..4 side 0, 5..9 side 1 (an empty seat is null)
m.step(inputs)           // one 60th of a second. inputs: Map(slot -> { x, y, gas, boost, jump, slide }): x right, y up the stick (-1..1), gas -1..1, the rest held or not. No entry: a bot
m.phase                  // 'count' (3 s, nobody moves) 'play' 'goal' 'full'; m.pt seconds into it; m.gold: next goal wins
m.score, m.clock (seconds left), m.ball { x,y,z, vx,vy,vz, q:[4], wx,wy,wz }
m.cars[slot]             // null, or { id, side, slot, x,y,z, vx,vy,vz, q:[4], wx,wy,wz, boost 0..100, on (its wheels are on something), flip 0..1 or -1, sup (flat out), out (s till it's back), burn (boosting), slip, steer, st: { goals, assists, saves, shots, touches, demos, points } }
m.pads[i]                // { x, z, big, t: s till it's back, 0 there }
m.path                   // where the ball's going: Float32Array of x,y,z every 1/20 s for 4 s
m.events                 // since last step: { k, ... }: 'count' 'go' 'touch' {slot, v} 'bounce' {v} 'jump' 'flip' 'land' 'pad' {slot, big} 'shot' 'save' 'post' 'goal' {side, slot, mate, v} 'demo' {slot, by} 'back' 'gold' 'full'
m.snap() -> Uint8Array; m.load(bytes)      // all of it, under 540 bytes
```

## The big words
The count (3, 2, 1 in a thin ring, GO) and a goal go in the middle of the screen (`hud.js` big, `css/salad.css`): the owner, 2026-12-27. The count is small, thin and orange, over the ball and clear of your car. A goal is who scored it and how hard, the km/h big in gold in a box of its own; the joke's on the replay's top line. **DEMO'D!** (you wrecked somebody) is along the top under the score: dark red, smaller, gone to nothing at either end. **WRITTEN OFF** (you) is a red band across with the colour gone out behind it, who did it and how long till you're back (the owner's picks, 2026-12-29). They're under every button and gone in 1 to 2.6 s. **Upright, none of them is ever on quick chat's four** (`hud.js` bfit, measured as they come up): a goal and WRITTEN OFF go down under them, DEMO'D! moves to the left of them, and on a small phone in a room, where under them is on your thumbs, the four wait till the words have gone. Everything else that's said (a save, the post, next goal wins) stays up top (`msg`, `cap`). **None of them moves the picture**: no punch, no shake (`view.shake` is EARTHQUAKES' only). Only transforms and opacity are animated, and **no soft shadows** (blurred `text-shadow`, `box-shadow`, `drop-shadow`): an iPhone draws a blur in a fading layer as a solid grey box (the owner's picture, 2026-12-27; Chromium doesn't).

## ARENAS
Three places to play it (the owner, 2026-12-27: "I want oysterfleet car park as an arena, waterside field"). **What you drive on is the same in all three**: size, walls, curves, goals, pads (`sim.js` knows nothing about arenas). What changes is what it looks like.
- **THE FOOD BOWL** (`salad`): fast food, as big as houses (the owner, 2027-01-02: "all kinds of food like kfc, McDonald's chips, Pepsi max"): pizzas, doughnuts, burgers and onion rings in the front row, nuggets to sit on, and cartons of chips, chicken buckets, cans, burgers and milkshakes over them. Little dinners with faces watch. A goal is a silver fork and knife with a spoon across the top (`cutlery()` in `tools/salad/dress.mjs`), just outside the mouth, so the shape the ball feels hasn't changed.
- **THE OYSTERFLEET** (`oyster`): the hotel and pub on Canvey, its car park, in the evening. Tarmac with worn bays, arrows, KEEP CLEAR, a yellow box in each goalmouth, puddles, oil, drains; a kerb and a crash barrier; bulbs strung over it; the hotel lit up at one end, the lake with its ducks and the sun going down at the other; the crowd on car roofs, the wall and the balcony. The boards, tiles, porch, balcony and conservatory are as the walk-in one's (`js/levels/oysterExterior.js`, made from photos). Which way things face, the right-hand wing, the fountain and the swan pedalos are ours.
- **WATERSIDE** (`waterside`): Waterside Farm's sports field on a bright Sunday. Mown stripes, mud where everybody stands, whitewash that wobbles, daisies; a white rail and bunting; the leisure centre at one end, the sea wall, boats and the estuary at the other; dugouts, changing rooms, a burger van, a gazebo, camping chairs, another game going on next door. Sports hall, pool, squash, skate park, solar panels, sea wall and the castle on the ridge are really there; no picture of the building was found, so its colours and shape, the flume too, are ours.

No street names, house numbers, number plates, phone numbers or real people's homes, in any of them.

**Picking one**: the menu's second page (`o.arena`, remembered in `rs_salad`; `first()` opens the next game straight in it; `any` is wherever's up already), or the room option ROCKET LEAGUE: WHERE (`sbar`; ANY OF THEM: the host picks as it's dealt). It goes with the match (`opts.arena`), and `build()` swaps to it behind the garage or the waiting page. `saladarena` part 4, `saladroom`.

**Using them** (`js/levels/bowl.js`): `ARENAS` (`[{ id, name, pic }]`), `buildBowl(scene, id)`, `bowl.prefetch(id)`, `bowl.arena`, `await bowl.swap(id)` (behind a page that covers the lot; about a second on the test machine, a piece a turn; the old one's shapes and pictures are let go of first, the last asked for wins, true if it's up). The pads, nets, goals going off, scoreboards, ring and mark carry on through a swap.

| File | What |
|---|---|
| `assets/salad/shell.bin` | What you drive on, the goals: everybody's (the boost's made as it loads: `js/levels/bowlbits.js`) |
| `board_salad.webp`, `board_oyster.webp`, `board_waterside.webp` | Each place's scoreboard, its figures and letters, its outline (`tools/salad/boards.mjs`; where the names, score and time go: `BOARD` in `js/levels/bowlbits.js`) |
| `bowl.bin`, `oyster.bin`, `waterside.bin` | What's round it and the sky's cut-outs, the light baked in (zipped; `js/salad/packed.js` opens it) |
| `bowl.webp`, `oyster.webp`, `waterside.webp` | What's each ground's own, 2048 by 1024: signs (`tools/salad/signs.mjs`), and what the food's made of |
| `ads.webp` | The squad's 16 adverts, 768 by 192 each, the same in all three (`node tools/salad/ads.mjs`) |
| `grass.webp`, `tarmac.webp`, `turf.webp` | The floor, 512, repeating. The last two hold three things in one: how light, a cloudy pattern, cracks or clods |
| `pic_<id>.webp` | The picker's picture, 480x270 |
| `js/levels/arenas.js` | How the other two look: floor, boards, glass, outside, sky, and the light |
| `tools/salad/place.mjs` | What they're built with: walls, roofs, windows, trees, cars, people, lamps, and what's far off |
| `tools/salad/oyster.mjs`, `waterside.mjs`, `arenas.py` | What's in each, and their pictures |

Outside, a surface has a KIND (brick, boards, tiles, tin, window, leaves, ground, grass, water, mesh, solar: `place.mjs` `KIND`) and its pattern is drawn by the shader in metres, so it's sharp from anywhere and costs no picture. The glass is fainter than the bowl's: posts and a rail say where it is.

**Making them again**, in this order (`MESHOPT=`: `solid.mjs`): `python3 tools/salad/atlas.py; python3 tools/salad/arenas.py` (pictures), `node tools/salad/signs.mjs` (the signs, put on them: every webp is made here), `node tools/salad/bowl.mjs [shell salad oyster waterside]`, `node tools/salad/look.mjs pics`, then `bowl.mjs` again (it writes each arena's number, `MADE` in `bowl.js`, from its files, the picker's picture included). See one: `ARENA=oyster [WIDE=1] node tools/salad/look.mjs bowl kick near side mouth high`.

**Costs** (ten cars, the whole frame, an upright phone, `tests/saladarena.test.mjs`): about (it depends who is playing) 55 draws and 263,000 triangles in the Food Bowl, 59 and 360,000 at the Oysterfleet, 60 and 395,000 at Waterside (22,000 of them its blades of grass). Neither may go over the bowl's own. Files with the shell: 993, 986 and 832 KB. One arena's held at a time.

**Another one**: a `<name>.mjs` as `waterside.mjs` is, its pictures in `arenas.py`, its look in `arenas.js`, a line in `bowl.mjs` `MAKE` and in `bowl.js` `ARENAS`, `FILES`, `MADE` and `LOOKS`.

## Limits
Entry within 2.5 s once the files are on the device, nothing built in the game: every shape's made ahead. Under 60 draws and 250k triangles with ten cars. Nothing on the screen over anything else, the middle of an upright phone clear but for the big words. No other game's assets, sounds, names or text.

## How the bots, the goal again and the podium work since the first look (1 January 2027; `docs/rocket/first-look.md` has what was wrong)
- **Bots** (`bots.js`): a job each, kept for a while (on it, waiting for the pass, last one back, who sits deeper and lunges). `B.race` is how clear they are of the other side; `B.hold` stands somebody up instead of diving in (not in HEAT SEEKER). `via()` picks boost up on the way. `sky()/aim()/fly()` are going up for a high ball: levels with `sky` (the height in metres) in `data.js`. `lead` is how much of the ball's own roll they allow for; it fades out for a ball rolling across an open goal (`cl`), or they never get there. Measure a change: `tools/salad/playstats.mjs`; `tests/saladsim.test.mjs` PART=bots holds the numbers.
- **A save** (`sim.js touched()`) is a shot that was going in, stopped by somebody at their own end. Never a kick-off.
- **The goal again** (`view.js repCam`): in behind the ball with the goal in the picture, and it stays on the goal once the ball's gone.
- **Drivers look at the ball** (`view.js watch()`, `c.look`, the cars' `uEye`): a glance, held, then away. RACE A MATE swaps exact lines of the shaders in `cars.js` (`js/trolley/cars.js`) and stops if one's gone: change nothing there without trying a merge with it.
- **The crowd and the podium**: short hops, then really still. Nothing sways.
- **Filming it**: `tools/salad/film.mjs <out.mp4> <scene>` (scenes in `scenes.mjs`; `NOFILM=1 EVERY= STRIP=` for stills), `beforenow.sh` joins clips into a before-and-now, `room.mjs` is a real room on two phones.

## The light (`js/levels/bowlsky.js`, 2027-01-01)

- One table (`SKY`) of nine skies, one set of numbers (`LU`) every shader in the arena, every car and the ball read. A sky's only new numbers, so no shader's made for it. Where the sun is from each arena: `WAY`. After dark the "sun" is the floodlights in one corner.
- **Rolled in `js/salad/index.js`** (`info.sky`, by whoever's hosting, sent with everything else about the match), put on in `build()` with `sky(name)`, which tells `js/weather.js` too, so the rain and thunder you hear are the ones you see. A host on an older version sends none: golden.
- **Shadows:** what stands still is drawn once from the sun (2048), the cars and ball every picture (1024, 42 m across, in front of the camera). The nearest two cars are their real shape, the rest are two rounded blocks each, all in one draw.
- **Cars and ball** are put in this light as they're put in the arena (`outdoors()`): `js/salad/cars.js` knows nothing about it, because the garage and RACE A MATE swap the same piece for their own. Don't give `LU` a name a car's shader already has (it did once: everything went teal). It says so in the console.
- See it: `node tools/salad/skies.mjs <folder> oyster,salad,waterside golden,night,rain` (`SHEET=`). Film it: `SKY=rain node tools/salad/film.mjs`. Test: `ARENA=oyster node run.mjs saladsky`.

