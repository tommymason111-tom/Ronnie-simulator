# KICK ABOUT: the people at the side (`js/fives/folk.js`)

Made-up people who've come to watch, in place of the flat ones. First two: `gaz` (forties, stocky, stubble, navy puffer, beanie, scarf) and `deb` (thirties, parka with a fur hood, bobble hat, gloves, tea). Film: `people-first.mp4`.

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

- `rail`: how far in front of them the rail is (the Astro's is 1.106 m high). Leave it out and they don't lean. `with`: who they've come with (they talk to each other). `dyes`: `{ coat: [[r, g, b], [r, g, b], roughness], scarf: ... }` in light, so the same person twice doesn't match. Up to 24 at once.
- **Cost:** one draw for everybody, one for the dark patch under them, about 0.1 ms a frame for eight (this machine). About 10,000, 2,900 and 850 triangles each by distance (6.5 m and 17 m for an ordinary lens). Two people: 1 MB to fetch, about 11 MB of picture on the chip and 8 MB kept beside it. **Use a 512 tile for the full dozen** (`folk.py ... 512`), or the picture alone would be over 60 MB.
- **How they move:** the sway of hips and back is real (CMU's recordings of people waiting for a bus, `stance.py`); feet are held still and only step or stamp; hands go to places on their own coat, measured all round, so they fit any body; eyes, then head, then shoulders follow the ball. Each has their own clock and likes.
- **Making one:** a dozen lines in `tools/fives/people/watchers.py`, then `watch.py <id> <dir>` (about a minute, needs numpy, scipy, Pillow and Blender's `bpy`, and MakeHuman's CC0 data: `MH`, `MHX`), `stance.py <bvh> <dir>/stance.json` once, and `folk.py <dir> assets/fives/folk <tile> <ids>`. To look: `tools/fives/people/look.mjs` (a sheet of what their hands do), `tools/fives/folk.mjs` (the film). Test: `fivesfolk`.

**Still to do:** the other ten or more (older, younger, children with a grown-up, the manager, the coach, subs, steward, pushchair), filming on a phone, the pie, hugging and lifting a child, going from one foot-place to another by walking.
