# The Oysterfleet: the owner's edits

Branch `claude/oysterfleet-map`, from 2.31.546. Pictures of it as it was: `now_1.jpg` to `now_8.jpg` (48, numbered), the same numbers from above: `plan.jpg`.
The same spots again: `spots.txt` (number | name | x:y:z:tx:ty:tz), taken with `W=1280 H=720 DPR=1 node tools/graphics/shots.mjs shots <folder> pub sunny <spot,spot>`.

**Map only. Nothing's live, no mode has been changed** (the owner, 2027-01-02: "don't need to update the live game yet or any game modes, just the map"). Their photos are references only: never in the repo.

| Asked (their words) | Done | They said yes? | Left |
|---|---|---|---|
| "The conservatory roof is not actually glass it's just a flat roof like the rest of the oysterfleet" | flat ceiling inside, flat felt roof with the eight-sided tower outside | not yet | |
| "the whole front of the oysterfleet needs changing, the carpark is currently very small ... keep working on this till it's perfect, show me the side by side comparisons" + 22 street photos, 5 from the air | the building, hotel, bridge, full-size car park, road, neighbours rebuilt to the photos; five side by sides sent; looked at by day, night and in rain; every pub mode loads and plays 20 s (before the last round of changes) | not yet | too heavy: up to 640 draws and 4.2M triangles from the air, 540 and 2.6M from the road (the limit's 200 and 1M) |
| "Looks like the building sticks out a bit more on the left of the entrance" (in the real picture) | the wing with the gold name comes right up beside the porch and 4 m further out than it | not yet | |
| "some photos of the back" (7) | the garden laid out and furnished as the photos (round and long tables, parasols, bar, decks, lake with its island, ducks and banks), the back wall with its brick posts and dark arched windows, the restaurant's tall white windows, the kitchen's back wall; merged. Three views sent | not yet | the tower stands further back from the garden than the real one (the rooms inside are deeper); too heavy to draw |
| 5 photos "inside main pub area", "I need anything in the oysterfleet like objects chairs etc to be detailed and have a purpose" | bar, doors, lights, signs, books, furniture and floor rebuilt; both rounds merged; each photo's own camera found and the tables, chairs, lights and signs put where it has them; four sheets sent | not yet | the bar's corner is 1.9 m and the west doors up to 1.8 m from where the photos have them (modes use those spots); brick, books and table tops' colours |
| 4 photos "inside restaurant area" | rebuilt and merged | not yet | slate redder, chairs paler, what's out of the windows greener |

| "the conservatory roof doesn't need to be flat still from outside, it needs to be flat inside but outside should look like it does in the picture" (and their drawing: the boarded bay's the conservatory, the grey slate one's the restaurant; "only the downstairs bit, the inside isn't that tall") | the bay, both gables and the tiled wing stand right over the back windows, the room's ceiling still flat at 3 m; side by side sent | not yet | from the car park the building's now longer at the back than the real one (the room's about 10 m deeper than theirs): asked whether to shorten the room |
| "Textures need to be updated to be more realistic and match the pictures ... each floor wall, needs to match exactly. Fix the floor and walls so it doesn't have bits coming underneath ... overlayed ... a method to test closeness until 95+%" | new brick, boards, tiles, concrete, tarmac and paving; the camera behind each street photo worked out (`cameras.txt`), so photo and game lie on top of each other and are scored | not yet | the score's below 95 (see the chat's latest numbers) |
| "on the left of the entrance the building is closer to the entrance and there's also an extended bit of the entrance on the left too" | both built | not yet | |
| "Lighting and colour looks off still" | every outside colour worked out from the photos under a grey sky (`js/levels/fleetlook.js`); the pub's sun turned down a little (`js/weather.js` sunK) so walls keep their colour | not yet | |
| "more detailed cars and scooter models etc, more detailed objects like bins lamp posts etc", "drains look not very detailed" | eleven kinds of car and two scooters modelled afresh (`parkedcars.js`), bins, lamp posts, drains, covers, fences, potholes, wear and stains (`yardprops.js`, `yardmarks.js`) | not yet | |
| "Looks wrong cars sticking out" (by the road) | the row lined up behind the bay line, a dark van last; two cars over the road taken out; next door's wall, rail, bushes and board moved back to where two photos cross | not yet | |
| "Looks wrong the building is too wide above" (drawn round in red) | the tall gable, the small tiled bay and the low flat roof, as drawn; the long upstairs only shows from the garden | not yet | |

Shared files changed for it, so other places need a look before it goes live: `js/levels/walls.js`, `surface.js`, `chairs.js`, `js/perf.js`, `js/weather.js`, `js/sunlight.js`, `js/levels/kit.js`, `glow.js`, `outdoor.js`, `foods.js`, `newitems.js`, and a line each in `js/prophunt.js` (the stool's shape) and `js/imposter.js` (the hall that's gone).

**Settled (the owner's drawing, 2027-01-02):** the conservatory's room stays the size it is (about 10 m longer than the real one). Upstairs is built twice: from the front and the car park the small boarded bay and a flat roof, as the photos; from the garden the long one, over the back wall (`sh.apart`, `js/levels/oysterShell.js`).

**Known differences left alone:** the real road is about 8 m nearer the pub there and lies at a slant; the office next door, its wall, sign, rail and swing gate are built to the photos.

## Before it can go live
- `node tools/ready.mjs` for pub, garden, shop, restaurant (the ready-made place files are out of date: they use carpark.js and outdoor.js), `node tools/walls.mjs pub <seed>` then `write`, `python3 tools/stamp.py`.
- The full test suite once.

## What each mode needs (not done: the map came first)
The old car park was about 16 x 14 m by the porch. It's now x -33..35, z -59..20, and the wing stands where x 5.6..10.8, z -12.2..-6.9 used to be open ground.
- BOSS FIGHT `js/boss.js:103`, SEARCH & DESTROY `js/sndkit.js:139` and `tests/snd.test.mjs:123`, IMPOSTER `js/imposter.js:27,78,1036,1075-1097`, RUN PUB `js/runpub.js:18`, PROP HUNT's TASKS: spots and zones in the car park to go over.
- `js/weather.js:46`, `js/ambience.js`, `js/minimap.js`: where "the car park" is. The loading picture `js/loadscene/pub.js` still shows the old front.

## Two sets of parked cars
`js/levels/motors.js` (KICK ABOUT, claude/kickabout-finish) was looked at, 2027-01-02: it only draws inside that mode's own sky and lighting (`cage.js`, its packed shapes), so it can't stand in this map's sun, rain and night. `js/levels/parkedcars.js` stays here: an ordinary level part any map can use.
