# DYLAN'S DINGERS (the owner, 2026-12-30)

> I need the garage where you view cars to open up to 'Dylan's Dingers' this is his workshop that opens up and is like a mod shop in gta where you can customise your car, don't add the customisations yet but I will do that later. Add the menu for this though like in gta 6.
>
> Dylan's 3d model character should be standing at the back behind the car on the right and have lots of different animations and phrases for this and people choosing diffferent things and different people coming in. The workshop should be styled and detailed. It should be following a Dylan theme with oasis posters and West Ham memorabilia etc. everything about Dylan but anything you put in should be detailed and for a reason, nothing just a random object.

> The cars should also each drive In like gta initially but the just change once you're in there if you pick a different car

Status: [ ] to do, [x] built, [live] in the game.

- [live] It opens up: the shutter with DYLAN'S DINGERS over it rolls up on his workshop. Every time you go in; a tap skips it; the menu works at once
- [live] "The cars should also each drive in like gta initially but then just change once you're in there if you pick a different car": one shot, 2.8 s: the front from the street, the shutter, their car in past you, stopped on the plate and swung round; Dylan waves it in. Another car's just swapped
- [live] The workshop, his theme, everything in it for a reason (the list below)
- [live] Dylan at the back, behind the car, on the right: lots of animations (`js/dingers/dylan.js`, 26 of them, and he talks with his voice)
- [live] Phrases: for whoever's come in, for whatever's picked, and for hanging about
- [live] The mod shop menu, like GTA 6's (`js/dingers/menu.js`). No customisations yet: the owner will say what they are
- [live] Both places the car's garage is: the locker's CARS, and ROCKET LEAGUE's own garage page

## What's decided
- **West Ham and Oasis by name are the owner's ask.** We draw all of it: the names, claret and blue, crossed hammers, posters of our own. No copied album sleeve or badge artwork, no photo or face of the band, no player's name, no sponsor, and no song words (titles are fine; his bubbles must never be the song's words). Nothing of GTA's: no logo, font, picture or sound; the way its menu's laid out, in our own style (navy, gold, Archivo Black, our icons).
- He speaks out loud, with his bubble (the owner, 2026-12-30: a random young British voice, "sort of chavvy", for now): ElevenLabs' library voice Bradley, a young Essex lad (`IodXj5ztV6BBsLM59iBW`), eleven_v3, stability 0.5, similarity 0.9. Not his real voice, and not a copy of it. The other two tried: Finley `4T1MNKCpZepmaPkPQpUX`, Harry `kOVqQImaJYcrUxZmjqgl`. Half a credit a letter; about 6,600 credits were left till 20 January, so all his lines with their tags are kept under 11,000 letters.
- "Dinger": an old banger of a car. Everybody's car is one.
- Sizes: in the garage's metres he's 1.0 tall (it's a small world: the cars are 1.2 long), so everything a person uses is made for somebody 1.0 tall: a bench is 0.55 high, a door 1.2.
- It may never look empty or half made. The shutter's what's seen while the rest gets ready behind it: it goes up when it's all there.

## GTA 6's mod shop menu (from guides, Dec 2026; the pages can't be opened from here)
Six tabs: PRO BUILDS (ready-made kits: the look and the go in one), COSMETICS (paint, liveries, lights), BODYWORK, PERFORMANCE, WHEELS, INTERIOR. A stats panel: speed, acceleration, handling on the road, off it, strength, and a rating; every part shows what it'd change before you have it. Parts are seen on the car as you move through them. Each part has its price.

## The six tabs, ours, and the corner of the workshop each one has
| Tab | In it | Its corner |
|---|---|---|
| BUILDS ("DYLAN'S BUILDS") | whole kits | a drawing board with a blueprint of a banger, pinned with a plectrum |
| COSMETICS | RESPRAY, STICKERS, NUMBER PLATE, NEON, WINDOW TINT, **BOOST TRAIL (works now)** | the spray booth: tins in claret, sky blue and OOMPA ORANGE (his Oompa Loompa: "tested on staff") |
| BODYWORK | FRONT BUMPER, BACK BUMPER, BONNET, SKIRTS, SPOILER, ROOF, EXHAUST | the panel rack: bumpers and exhausts hung up |
| PERFORMANCE | ENGINE, GEARBOX, BRAKES, SUSPENSION, TURBO, BOOST | an engine on a stand, wired to a guitar amp |
| WHEELS | RIMS, TYRES, TYRE SMOKE | the tyre rack |
| INTERIOR | SEATS, STEERING WHEEL, DASHBOARD, STEREO, HORN | a car seat and a steering wheel on the bench, and the stereo |

YOUR CARS (their four) and BALLS stay as they are and as easy to get to: cars are the way in.

## What's in the workshop, and why
| Thing | Why it's Dylan's |
|---|---|
| The sign in claret and sky-blue neon | his name, his colours |
| Two claw hammers crossed on the tool board, in pride of place, the rest of the tools round them | West Ham: the Hammers |
| A claret and blue scarf over the office door; a framed shirt, DYLAN 2 | West Ham; 2 because "second album's the best, don't start" |
| Two old tip-up stadium seats: CUSTOMERS WAIT HERE | West Ham |
| A bubble machine run off the compressor; it goes off when something's picked | his BLOWING BUBBLES |
| Three gig posters, OASIS, our own designs | "West Ham, Oasis and attacking Ronnie. The three loves of my life" |
| A gold disc, framed: THE SECOND ALBUM. DON'T START | his line |
| An electric guitar hung on the tool board where a tool goes, tagged TORQUE WRENCH | he can't leave it alone |
| A vocal mic on its stand, at Liam height; round shades hung off it | his DON'T LOOK BACK |
| Liam's olive parka on a hook; a tambourine next to it tagged SPARE HUBCAP | the same |
| A green wheelie bin, a cushion in it: STAFF ROOM | he hides in bins; his first car |
| Crutches holding a shelf up; DAYS SINCE LAST KNEE: 0 | his ACL EXPLOSION |
| The jobs board: today's cars and whose they are (js/salad/garage.js's own names) | it's a workshop: his mates are the customers |
| Two clocks at the same time, LONDON and MANCHESTER | the team and the band |
| A kettle and a claret and blue mug | he drinks from it |
| A sky-blue tool trolley behind him, its top kept clear | he leans on it, and what he picks up is off it (0.55 up, js/dingers/dylan.js) |
| A brass lamp over the hammers | they're in pride of place, so they're lit |
| His old knee brace, hung up under the crutch shelf | his ACL EXPLOSION |
Nothing else goes in unless there's a reason to write in this table.

## Who makes what, and how the three meet
- **The room** (`claude/dingers-room`): `js/garageroom.js`, `js/garage3d.js`, `tests/garage3d.test.mjs`. The workshop, the shutter, the camera, Dylan stood in it.
- **Dylan** (`claude/dingers-dylan`): new `js/dingers/dylan.js`, `js/dingers/acts.js`, their test. His body and everything it does.
- **The menu and his words** (`claude/dingers-menu`): `js/salad/locker.js`, `css/saladlocker.css`, new `js/dingers/menu.js` (the tree, all data), `js/dingers/lines.js`, their test.

What each gives the others (made to work when the other's isn't there yet):
- `garage3d.js`: `view(name)`: `whole` `front` `back` `side` `wheels` `bonnet` `roof` `inside` `under` `boost`: the camera and the turntable go there, smoothly, fingers still work after. `opening()`: true while the shutter's going up; `skip()`. `dylan(act)`: passed on to him. `corner(tab)`: that tab's corner lights up (`''`: none). `bubbles()`: the machine goes off. `headAt()`: [x, y] in the box's own pixels just over his head, or null when he can't be seen (behind the car, off the edge, or not in yet: `dylanHere()`).
- `dingers/dylan.js`: `make({ r, turn, gone })` -> `{ group, tick(dt, look), act(name), busy(), head(v), dispose() }`, or null. `group`: feet at 0, 0, 0, facing +z, 1.0 tall. `look`: what he looks at (a Vector3: the car, or you). A new act while one's going blends into it.
- `dingers/acts.js`: `ACTS`, just names, no three.js: hanging about `rag` `tea` `guitar` `liam` `clipboard` `knee` `bubble` `lean`; people `hello` `helloBig` `himself` `bye`; picks `builds` `spray` `body` `engine` `wheel` `inside`; answers `yes` `love` `tut` `locked` `think` `horn`.
- `dingers/lines.js`: `line(kind, key)` -> `{ t, act }`, never the same one twice running.

## Real parts (the owner, 2027-01-01; branch `claude/cars`, not live yet)

> Remove full kit tab [...] Remove performance tab for now [...] For body work only have exhaust and spoiler here [...] So only work on burger car first, You should also be able to view in first person too in mod shop

- Asked and made, on THE BURGER: respray (22), neon (12), rims (10), tyres (10), tyre smoke (10), stickers about all of them (any car, three places), their number plate or your own typed in, spoilers and exhausts (8 each), inside colours (10), seats (8), steering wheels (8), horns (26), SIT IN IT. Trails throw real things out (they never stay). Gone: FULL KITS, PERFORMANCE, window tint, the rest of the inside.
- Other cars wait for the owner to see the burger. Dylan's two lines for INTERIOR COLOUR have no clip yet (`tools/voice_lines/dylan.json`).
- Not settled: the owner's line "Add a few different horns and" stops there.

## 2027-01-01, later: the burger again

> The flag/antenna should be something else you can change with a couple for each person. Not limited to just them though. [...] neon lights should also be more realistic [...] not quite as bright and glow more under the car [...] Also is this something we can turn into a script [...] The antennas and spoilers should all fit the cars correctly [...] mold to the car for each one properly. You should also be able to choose if your paint is matte or shiny [...] Still only edit the burger for now [...] Actually remove exhaust edits from the game, just have one exhaust model different for each car but normal not over the top. Also make sure the antenna doesn't interfere with the spoilers

- Made, on THE BURGER only: AERIAL (33 things: two about each of them and a bare one, anybody can have any), spoilers and aerials moulded to the car, SHINY / MATTE over any paint, neon as four strips tucked under it, EXHAUST gone from the shop and one plain pair on the car.
- Not started: the script for the other 63. It waits till the owner's happy with the burger.

> Burger is good but needs a bigger central circle boost bit where the chili boost comes out off

> For Oliver I need you to make the Weinermobile from this picture for him as a car

- Made (2027-01-01): one big round booster in the middle of the burger's back. THE WIENERMOBILE, a fifth car for Oliver (none of his four taken away), the badge says Oliver Mayer, and the whole mod shop works on it.

> The back of the weiner mobile is not working with the boost bits, the small and big boosts are going through the back of it which is wrong, the car should be modeled around these so this doesn't happen and so they look integrated

- Done (2027-01-01): the bun swells into a socket round the booster and each pipe, with a seal. The rule for every car from now on. The burger's booster wasn't changed.

> Do the same with the number plates and headlights etc

- Done (2027-01-01) on the burger and the Wienermobile: headlamps, tail lights, number plates, bumpers, and the burger's booster and pipes. The 64 others haven't been done.

> Also show me the all cars photos again

- `docs/cars/` made again with everybody's cars; the Wienermobile is number 66.

> I want a few more cars, for Lewis. Bat mobile, Incredibles Car, Porsche Gt911, BMW 2 Series Coupe (F22). Some cars can be a bit longer/wider/taller if needed. In these colours and styles too for the standard look (2027-01-01, with a photo of each)

- Done (2027-01-01, `claude/cars`): THE BATMOBILE (`lewis5`, win 5 as Lewis), THE INCREDIBILE (`lewis6`, finish 10), THE GT3 (`lewis7`, score 15), THE 2 SERIES (`lewis8`, win 8). Numbers 67 to 70 in `docs/cars/`. All four take everything in the mod shop. They're drawn longer than the others; how they hit the ball and drive is the same.
- The BMW follows the photo, which is the newer shape (G42), not the F22 he named.
- Dylan has a line for each, with no voice clip yet.

> Don't need to do unlock details for these yet I'm just deciding what cars to add in the game so far. For Ronnie here are some others to add also they can be longer and flatter too: Ferrari f40, An invisible car (because Ronnie doesn't have one yet), DeLorean from back to the future, Red bull car (2027-01-01, a photo of each)

> For Oliver as well I want two more cars. One of him using his e-bike so he pedals when accelerating etc. And one where it's called 'walking' and there's no car it's just him walking (using his model)

> I also want Dylan's other car to be a double decker bus and it's called double decker niblet, this can be on the side too. And for Alfie I need a Bag mobile, which is a car that is based off of a bag of his special stuff

> The zip bag is best but I need it mainly empty with a little bit at the bottom. The bag should be slightly open and Alfie is sitting in it with the steering wheel inside (of six drawn ideas, `docs/cars/bag-mobile-ideas.jpg`)

- Done (2027-01-01, `claude/cars`, not live): `ronnie5` to `ronnie8`, `oliver6`, `oliver7`, `dylan5`, `alfie5`, numbers 71 to 78 in `docs/cars/`. All free for now: unlock rules are still to be decided. No voice clips for Dylan's lines about them.
- Alfie's special stuff is sugar, as in his emote.

> I want the bag to be thinner, seal to be going from front to back and Alfie's head poking out the top. Should be a bit more stuff in the bag and remove the it's sugar on the side (2027-01-01, of the first Bag Mobile)

- Done the same day: a flat zip bag on its long edge in a blue frame, the seal nose to tail and open round Alfie's neck, about a third full, SPECIAL STUFF alone on the side.

> Wheels attached to the bag and no frame for the bottom, number plate on the back and lights etc on the bag, bag can be slightly wider, only slightly / And slightly bigger maybe (2027-01-01, of the second)

- Done the same day: the bag is the whole car. Axles through it, lamps and pipes let into it through rubber rings, plates on patches, blue tape over the seal at the back for the shop's spoilers and stickers. 47 cm wide (was 42), 154 long (was 115, in a frame as long).

> Harry's van should be the candy van from his emote more detailed / Ben should have a Turkish airlines plane one. And the mobility scooter. / Make Alfie's bag taller. [then] Alfie's bag car about double the height / Ian should have one called the rice cooker / Tommy should have the mini countryman as pictured, and one call the ball. Noah should have the Red Devil / Tommy should have the kopparberg mobile. / Dylan should have the dinger, this should be a little black car with a lamppost crashed into the front of it. / Connor should have the liverbird / Aidan w should have the Lidl mobile (2027-01-01)

- Ids: `harry2` (made again), `ben5`, `ben6`, `ian5`, `tommy5`, `tommy6`, `tommy7`, `noah5`, `dylan6`, `connor5`, `aidanw5`. Free for now, as the eight before. Aidan W keeps his scooter and Ben has one too ("Aidan and Ben should have one", the owner, 2027-01-01).
- Alfie's bag, the same day, in three more messages: about double the height; "Less stuff in the bag"; "His chair can be suspended by a bar"; "And colour changes the colour of the powder too" (surface `powder`, 43, takes the respray).

- Done (2027-01-01, `claude/cars`, not live): the eleven above, built and checked in a match. They're numbers 79 on in `tools/salad/sheets.mjs`; `docs/cars/` is still to be made again.

> Add a Guinness mobile for Aidan, I want ones like this to have the wheels on the actual thing so wheels on the Guinness rather than having a bottom. Same with the kopparberg and Tommys ball one. Tommys ball needs to be ball with hair like the emote. (2027-01-01)

> Lidl mobile should be a Lidl bag like in Lidl but with wheels, and Aidan is out the top of the bag with the handles hanging down (2027-01-01, of the delivery van)

- So: a car that's a THING has its wheels straight on the thing, never a chassis under it (the bag, the bottle, the ball, the pint). Aidan's is `aidan5`. The Ball is a football with curly hair growing out of it: not the emote's skin, which is a body part.

> Turkish airlines should have proper wings so a bit longer, And his scooter should be revolved around the fact that he's old (2027-01-01, `ben5`, `ben6`)

> The dinger car should be called round about nightmare instead / Number plates should go on the plan rather than a random bit sticking out the bottoms, this should be a rule for all other cars too [later] Remove dinger from Dylan's lamppost car

> Aidans scooter should be more detailed to focus on that his knee hurts and he doesn't want to walk (`aidanw`, Aidan W's first car)

> Tommys ball car should be skin colour and like the ball in the emote (not done: a body part. It stays a hairy football; the owner was told)

> Show updated picture of all the cars, make a html page or artifact [...] shows all cars per person and i should be able to mark which ones to keep and comment under each one if it needs a change, i should be able to click on the picture to see car from different angles.

- **Rule, all cars: a number plate goes flat on the thing itself, front and back. Never on a block, bracket or bar sticking out at the bottom.** `X.tag(y, z, side, tilt)` in `fancy.mjs`; make the body flat there and blend it in (`ben5.mjs` `brow`, `connor5.mjs` `chin`).
- `dylan6` is ROUND ABOUT NIGHTMARE, its boot says NIGHTMARE, its own plate WRONG EXIT (`OWN`, `plateFor` in `js/dingers/parts.js`: a car with its own plate; Dylan's others keep his).
- `ben6` is THE OLD BOY, `aidanw5` THE LIDL BAG, `aidan5` THE GUINNESS MOBILE.
- The page to mark them on: made by `tools/salad/picker/` (see its README), a private artifact. What's marked is in its `cars` collection, a document each.
