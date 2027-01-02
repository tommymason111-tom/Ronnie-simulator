# Making or changing one of ROCKET LEAGUE's cars

Read this, then one recent car close to yours: `tools/salad/cars/aidanw5.mjs` (THE LIDL BAG: a thing that is the whole car, a real shop's logo drawn as shapes), `tommy7.mjs` (a bottle), `dylan7.mjs` (a square one), `tommy5.mjs` (a real car's body), `noah5.mjs` (a face, `ABC` and `wordy` for writing), `ronnie2.mjs` (the burger: the owner's favourite, how detailed they want everything). Kits of parts: `fancy.mjs` (lamps, plates, dash, tub, wheels), `coach.mjs` (bodies, windows, seams), `fitout.mjs`, `wheelkit.mjs` (paint, metals, rubber), `solid.mjs` (sums of shapes), `mould.mjs`. More: `docs/salad.md`, "Real parts on the cars".

## What the owner wants of every car
- Recognised in one second from 20 m, and full of things to find close up. Real paint, glass, rubber and metal. Funny, warm, nothing private: these are real friends.
- **The wheels are on the thing itself.** No platform or trolley under it. What comes out of the back (the big round booster in the middle, two small pipes) is modelled into it, with a rubber seal; the same for lamps.
- **Number plates are on the bodywork itself** (`X.tag` on a flat bit of it), never on a bracket hanging under it. Never a real number plate. Each has a joke of 8 characters or fewer, `plateFor` in `js/dingers/parts.js`.
- Real makes and badges are fine if we draw them, as shapes (`js/brands.js` has some to copy from). **The owner wants the real brand, its real name and its real colours, never a made-up one** (2027-01-01, of KFC, wagamama and Morrisons: "needs to be like this and same colours"). A logo the owner has sent as a picture: `tools/salad/trace.mjs` turns it into shapes, `logos.mjs` lays it on a car (`cars/joe2.mjs` has one on flat and on sloping bodywork, `chloe2.mjs` on round). Lettering too small in the photo to trace: drawn letter by letter and then traced, `tools/salad/whiskey.py` (`dylan7.mjs`, the JACK DANIEL'S). A club's badge as its picture, cut to the bodywork's own triangles so it bends with it, never sinks and is resprayed with it: `onhull` in `badgepic.mjs` (`noah5.mjs`, `joe5.mjs`, `connor2.mjs`); on a flag or a sign, `flat`. The Ford oval and the Liver bird are in there already (`fordword`, `liverbird`, any colour with `o.c`): `tools/salad/badges.py`. The football clubs' badges: `crest()` in `logos.mjs`, with `o.pic` and `o.base` on anything round or creased (one picture, cut to lie flat: the shapes, in layers, come through each other over a crease); `onflat()` for Spurs' on a flat panel (`aidanw2.mjs`). Nothing of the real Rocket League's.
- **The driver's put in by themself** (`js/salad/men.js`): keep `Q.driver`/`dummy`, the seat and the steering wheel where your copied car has them, in reach. Leave 17 cm round their head and room for their legs. Their feet find the floor. Nobody could see their legs, or they poke out: `"legs": 0` for that car in `tools/salad/seats.json`.
- A door that's open: cut out of the body and its own piece, made shut and swung (`ronnie7.mjs`, both of the DeLorean's always up). `C.info.low`: no shop aerial goes higher than that, so none lands on one.
- It hits the ball and drives the same as all the others: about 0.8 wide, 1.45 long, its wheels on the ground. Some can be longer, wider or taller to look at.

## How heavy it can be (phones)
- A match's: 9,000 triangles at most, without the driver (`drawn(false)`). Close up: 20,000 at most (`drawn(true)`). Two draws, as every car is. Nothing new to fetch: no pictures of its own (shapes and paint only; writing in `decals2.py` only if there's no other way).
- Inside walls nobody sees, backs of things: leave them out. `node tools/salad/count.mjs <id>` says which lines of yours cost the most.

## Doing it
1. Write `tools/salad/cars/<id>.mjs`. `LOOK=0 PEEK=/abs/x.png node tools/salad/cars.mjs <id>` looks at it with no browser.
2. Build it: `node tools/salad/cars.mjs <id>` (35 to 80 s; one at a time in a checkout; it sits the driver in too).
3. Look at it as the game draws it: `node tools/salad/view.mjs /abs/out.png front,side,back,pit,mug,l1 440x330 1 '' <id> 3`, then the same with `0` for a match's. Look for: holes, bits floating or poking through, flickering where two things lie on each other, arms through things, a wheel hidden in an arch, the plate readable front and back.
4. `node tools/salad/menupics.mjs <id>` takes its picture for the menus.

## Somebody who isn't driving

alfie3: Alfie's face down on the table, shirt off, his back half tattooed, no steering wheel (the owner: "laying on his front with his back out"). `FLAT=1 RAW=<folder> node tools/salad/men_raw.mjs alfie`, then `RAW=<folder> node tools/salad/men.mjs alfieflat` makes `assets/salad/alfieflat.man`; `tools/salad/seats.json` says `man`, `lie` 1.5708, `front` 1, where (`at`) and how big (`k`); the car's own file puts the same shape in to make it dark under him. His tattoo's drawn by `inked()` in men_raw.mjs; men.mjs smooths the shirt down to a back and paints it on. Another pose is another few lines in men_raw.mjs.

**A passenger** (Harry's little girl; the six on Connor's parade bus): made-up people out of MakeHuman's CC0 parts (`ara3d`, npm), made small exactly like a driver. Who they are: `tools/salad/folk/*.json`. `bash tools/salad/folk/make.sh girl` or `team` makes them again: `folk_raw.mjs` sits or stands one of them and takes three moments of what they're doing, `men.mjs` makes them small, `folk_join.mjs` sews several into one (one draw for the lot). The car that has one says so in `tools/salad/seats.json` `_with`: `man`, `at`, `k`, `shade`, `wave` [how fast, how far], `still` 1 if their heads don't follow the ball. `js/salad/men.js` draws them with the driver. They cost triangles on top of the car's own: leave room.

**Something on a driver's head** (ben6's cap and glasses): draw it where his own head ends up, through `unfit()`, and put `hat` and `hatIs` 1 in seats.json.
