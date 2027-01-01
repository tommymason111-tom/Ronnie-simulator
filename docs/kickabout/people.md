# KICK ABOUT: the people at the side (`js/fives/folk.js`)

Fifteen made-up people who've come to watch, in place of the flat ones. Films: `people-first.mp4` (the first two), `people.mp4` (everybody). Side by side: `people-all.jpg`. How near a smile each is, how high their brows sit and how red the cold has made them: `MOOD` at the foot of `watchers.py` (its `warm` goes to the game: how much of a smile comes and goes).

| id | who | wearing |
|---|---|---|
| `gaz` | man, 45, stocky, stubble | navy puffer, beanie, scarf |
| `deb` | woman, 35 | green parka with a fur hood, bobble hat, gloves |
| `alf` | man, 74, thin, glasses | wax jacket, flat cap, cords |
| `mo` | woman, 64, round, grey bob, glasses | long plum padded coat, scarf |
| `baz` | man, 55, big, moustache: **the manager** | long black bench coat |
| `col` | man, 36, lean, ginger beard: **the coach** | tracksuit |
| `ty`, `jin` | 19 and 18: **the subs** | bibs over training tops |
| `pri` | woman, 45, hair in a bun: **the steward** | hi-vis coat |
| `dan` | man, 32, big dark beard: a dad | mustard parka, beanie |
| `kaz` | 17, big curls | lilac hoodie |
| `mick` | man, 52, big, grey beard | camel coat, scarf, beanie |
| `han` | woman, 26 | her side's shirt over a hoodie |
| `sonny` | boy, 8 | red puffer, bobble hat, gloves |
| `bea` | girl, 6 | yellow mac |

`f.J.people` has each one's `sex`, `years`, `kid` and `job` (`manager`, `sub`, `steward`), for `BODIES` in `js/levels/cast.js`. It's there once `f.load()` is done.

**For whoever makes the movements (KICK ABOUT 5 from here on; MOVES makes faces, bodies and clothes):**

- **Skeleton:** 31 bones, listed at the top of `js/fives/folk.js` (`NAMES`). Every bone's turn is in the person's own space, and no turn at all is the standing shape with the arms 65 degrees down. Joint places differ for each person (`J` in `folk.bin`), so nothing may count on one body's sizes.
- **There's no file for each movement, and nothing's baked:** it's worked out live. `H` is where a hand goes (on the coat, by the head, on the rail, or at the ball), which way the fingers and palm face, how curled, and the elbow. `ACTS` is a thing they do: a left-hand `H`, a right-hand `H`, how long, how often by itself, and extras (`lean`, `shout`, `grin`, `down`, `back`, `hop`). A new movement is usually one line in each. `reach` bends the arm and keeps it out of the coat; `mind` picks what's next; `pose` does hips, back, neck and head.
- **Playing one:** `f.say(i, 'point', 3)`, or `f.on('goal', side)` for everybody. Whole-body moves (walking, hugging, a child lifted) have no way in yet: they'd go in `pose`, before the legs and arms are bent to fit.
- **The only recordings** are the sway of people stood waiting: `tools/fives/people/stance.py <folder of .bvh> <dir>/stance.json`, then `folk.py` packs them into `folk.bin`.
- **To look and check:** `node tools/fives/people/look.mjs out.jpg point,rail,up gaz front`, and the test `fivesfolk`.
- **Already made:** everything in `ACTS`: film, look at a phone, the clipboard (and looking at it, and pointing with it), a pie and a bite of it, hang, pockets, arms folded, on the rail, rubbing hands, watch, chin, tea, sip, point, shout, yell, clap, hands on head, face in hand, arms up, arms wide, sulk.

**Using them** (KICK ABOUT 5):

```js
import { Folk } from './folk.js';
const f = new Folk(); await f.load(step, renderer);      // step(name, fn): each bit of it in a turn of its own, as crowd.js does
const a = f.add({ who: 'gaz', x: 30.82, z: -2.9, yaw: -Math.PI / 2, rail: 0.42, side: 0, with: 1 });      // x z: cage.spots.walkway.rail
f.add({ who: 'deb', x: 30.8, z: -2.1, yaw: -Math.PI / 2, rail: 0.41, side: 0, with: a, tea: true }); scene.add(f.group);
f.update(dt, { ball }, camera);      // every frame
f.on('goal', side); f.on('near', side); f.on('foul'); f.on('clap');      // side: who it's good for
f.say(i, 'point', 3);      // one of ACTS, for so many seconds
```

- **What they hold:** `holds: 'cup'`, `'pie'`, `'phone'` or `'board'` (the coach's clipboard). They do what goes with it by themselves (sip, bite, film, look down at it); `tea: true` is still the cup.
- **The pushchair:** `f.put('pushchair', x, z, yaw)`, and whoever's pushing it 0.81 m behind it, same `yaw`, with `rail: 0.36, railY: 1.02` (how high its handle is). Up to 4.
- `rail`: how far in front of them the rail is (the Astro's is 1.106 m high). Leave it out and they don't lean (children never do: it's as high as their chins). `with`: who they've come with (they talk to each other). `dyes`: `{ coat: [[r, g, b], [r, g, b], roughness], scarf: ... }` in light, so the same person twice doesn't match. Up to 24 at once.
- **Cost:** one draw for everybody and all they hold, one for the dark patch under them, about 0.2 ms a frame for sixteen (this machine; 0.4 with a match on). About 10,000, 2,900 and 800 triangles each by distance (6.5 m and 17 m for an ordinary lens), so **all fifteen close to would be 150,000**: keep an eye on the ground's 500,000. To fetch: 3.7 MB. Held: about 21 MB of picture on the chip, 16 MB kept beside it, about 5 MB of shape. The loading peak with them in hasn't been measured: nothing in the game loads them yet.
- **Pictures:** 512 dots a person on one 2048 sheet. The first two's film had 1024 each, which would be four times the memory.
- **How they move:** the sway of hips and back is real (CMU's recordings of people waiting for a bus, `stance.py`); feet are held still and only step or stamp; hands go to places on their own coat, measured all round, so they fit any body; eyes, then head, then shoulders follow the ball. Each has their own clock and likes.
- **After `folk.py`, run `node tools/fives/people/rehair.mjs`** (a few seconds; twice does no harm): the two smaller sizes lose their hair, bobbles and collars in the thinning otherwise, and somebody goes bald six metres off. `fivesfolk` fails without it.
- **Making one:** a dozen lines in `tools/fives/people/watchers.py`, then `watch.py <id> <dir>` (about a minute, needs numpy, scipy, Pillow and Blender's `bpy`, and MakeHuman's CC0 data: `MH`, `MHX`), `stance.py <bvh> <dir>/stance.json` once, and `folk.py <dir> assets/fives/folk <tile> <ids>`. To look: `line.mjs` (everybody side by side: full, face, back, nape), `hold.mjs` (what they hold), `look.mjs` (a sheet of what their hands do), `tools/fives/folk.mjs` (the film; `ALL=1` for everybody). Test: `fivesfolk`.

**Changed in the second look (for KICK ABOUT 5):** the boy's id is now `sonny` (it was a name too near a real friend's). Nothing else you call has changed. People carry `warm` (how much of a smile they have when nothing's happening: about half of them half smile; it goes when they're down, shouting or groaning). Hands on head (`crown`) rest on the hat. Hair's and shoes' second dyes are in use now: where hair starts (nearly the skin's colour), and soles and laces; give both if you dye them.

**Cloth of two colours** (bibs, the steward's stripes, the coach's yoke, the shirt, the wax jacket's cape) is cut along the line, not painted (`blocked()` in `watch.py`): a painted line goes crooked when the shape's thinned. Each piece needs its own patch of the picture.

**Known, small:** with their feet wide apart a thigh can notch a short coat's hem (the steward's most).

## Walking, sitting and the rest (`js/fives/doing.js`)

The movements in `js/levels/acts.js`, laid on top of what `folk.js` does by itself. Every place they come in, in `folk.js`, says `WHOLE BODY`.

| To do | Say |
|---|---|
| put somebody where something else says they are, every picture | `f.at(i, x, z, yaw)`: they walk or jog by how fast they're really going, feet planted |
| send them somewhere | `f.to(i, x, z, yaw, speed, then)` |
| sit, and get up | `f.sit(i, .45)`, `f.sit(i, 0)`; `add({ sat: .45 })` starts them sat |
| two hug | `f.hug(i, j)`: they step in, hold, step back |
| anything else | `f.say(i, name, seconds)`: `jump fist turnaway wave beckon take strap stamp hood film phone call brolly carry`, sat: `satgoal satnear satgutted lap lapR knees` |
| something in their hand | `add({ has: 'phone' })` or `'brolly'` (`brolly:` its colour), `f.give(i, 'phone')`, `tea` as before |
| out of the way, and back | `f.hide(i, true)`, `f.hide(i, false)` |

- **A coat's hem goes with the legs** (`hems`, as they load): the weights it's made with (`watch.py weights`) are for standing, and a walking thigh came through it. A new coat needs nothing done.
- **Costs:** two draws whoever's there. `MOST` is the most triangles all of them have between them: in a crowd only the nearest are in full.
- **Look at one:** `node tools/fives/people/moves.mjs out.jpg walk gaz 10 1.6 side`. **At the rail:** `node tools/fives/people/walkway.mjs <folder> 390 844 0 12` (`docs/kickabout/walkway.mp4` is the whole of it).
- **In their hands:** `f.give(i, what)`: `tea can pie` (right hand, sipped or eaten), `phone brolly bag boots` (left). A dog's lead is tied to the real hand (`drawn.hand`).
- **On a skateboard, a BMX, a motorbike, sat on the ground after coming off, up on somebody's shoulders:** `ride(w, numbers)`, off the same numbers the light body has (`outplay.js` `N`), so the board and bike fit.
- **Who can be who:** `BODIES` in `js/levels/cast.js`: `own` keeps the clothes they were made in (bibs, hi-vis), `any` is for a job whoever the list had down for it. A double within 1.5 m takes somebody else's body instead. In the crowd one in eleven at the rail is a child.
- **How many:** `MANY` 100, 84 of them crowd on a phone and 34 on a wide screen; `f.most` is their triangles. Nobody's flat within about 20 m (`fivesreal` says so).
- **Measured (2027-01-01):** the match on an upright phone 408,000 to 419,000 triangles and 50 draws at most; the opening up to 482,000 and 70. **A wide screen's match is over the 500,000:** 472,000 to 537,000 at most from one match to the next, and 511,000 in one with none of these people in it, so it's the rest of the match that needs the saving.
- **A child on somebody's shoulders** sits on the real ones' shoulders, and they've got hold of its ankles (`up` in `real.js`).
- **Not done:** a hood that really goes up (no coat has one as its own piece). Smoking is a hand to the mouth, with nothing in it.

## For KICK ABOUT 3: the outside's people (branch `claude/kickabout-opening2`, `cd95d622`)

- **Nobody flat is left where the opening goes:** the centre's doors, the cyclist, the cafe's queue and tables, the path and the skatepark are all these fifteen in other clothes (`js/fives/real.js`), each doing something.
- **New movements** (`js/levels/acts.js`, on the proper bodies in `doing.js`): `lock bike`, `boot kit` and `blow` (on a cup). A person outside can be given one for part of a scene with `does: [from, to, movement]` (`js/levels/cast.js`).
- **`assets/fives/folk.bin` is changed here** (the hair kept further off). Take this branch's file, or take yours and run `rehair.mjs` on it: it gives the same answer either way.
- **The ground:** take `tools/cage` and run `node tools/cage/build.mjs`; don't merge the built files.
