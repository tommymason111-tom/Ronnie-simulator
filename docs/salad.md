# ROCKET SALAD: car football in THE SALAD BOWL (the owner, 2026-12-25)

The owner wanted car football of our own in the game, understood properly and written for this one, with everybody in their own car.

Cars, a giant TOMATO, two goals, and a glass bowl you can drive up the sides of. 1 to 5 a side, bots fill the seats, three minutes, next goal wins if it's level. Our own name, art, cars, sounds and code: only how that kind of game *drives* is copied, from sizes and speeds other people have measured.

## Why that game's good, and what of it we keep
1. **The car does the talking.** No kick button: how hard and where the ball goes is how fast, where and at what angle you hit it. Kept whole.
2. **Boost is the game's money.** 33 a second, 100 in the tank; big ones in the corners and half way (MONSTER cans), small ones on the way (chips). Leaving a good place to fill up is the choice you keep making.
3. **Jump, jump again, flip.** A jump, a second in the air, or push a way and flip that way: a burst of speed and a harder hit.
4. **The walls are floor.** Everything's curved into everything else, so you drive up the side and across the top if you're quick.
5. **It never stops.** No throw-ins, no fouls. A goal, a replay, a countdown, off again.
6. **Hit somebody flat out and they're a write-off**, back in three seconds.
7. **Easy to drive, years to be good at.** So on a phone: it drives itself forward, you steer; the car lands on its wheels by itself; the camera watches the ball for you.

## Ours
- **THE SALAD BOWL**: 64 by 82 m, 16 high (about three quarters of the usual size, and cars a little slower: made for a phone held upright), a glass bowl by the estuary, croutons for seats. The ball is a TOMATO: it splats all over whoever's net it's in.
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

## Controls
| | Phone | Keyboard | Pad |
|---|---|---|---|
| Steer | left stick, sideways | A D | left stick |
| Go / back | goes by itself; pull the stick back to brake and reverse | W S | R2 / L2 |
| Boost | hold BOOST | Shift | circle, R1 |
| Jump, and again, or flip | JUMP; again with the stick pushed | Space | X |
| Slide round | hold SLIDE | Q, Ctrl | square |
| Horn (does nothing) | HORN | H | L1 |
| Look at the tomato, or ahead | tap TOMATO | C | triangle |
On a phone a thumb slid from BOOST on to JUMP presses both. In the air the stick tips the car: pushed up its nose goes down, sideways it turns; with SLIDE held it rolls.

## How it's built
| File | What |
|---|---|
| `js/salad/sim.js` | THE MATCH: the bowl's shape, the ball, the cars, boost, goals, the clock. Plain JavaScript, no three.js, no page, no clock of its own: runs in Node (`tests/saladsim.test.mjs`) |
| `js/salad/bots.js` | Who goes, who stays, where they aim, when they jump. Four levels |
| `js/salad/data.js` | Everybody's car, the pads, the levels, the options |
| `js/salad/net.js` | The room: the host runs it, everybody else guesses ahead (as `js/fives/net.js`) |
| `js/salad/index.js` | The mode: `ready`, `start`, `update(dt)`, `dispose`, wired in as 5-a-side is (`grep -n fives js/*.js`) |
| `js/salad/view.js` | The frame: every car, the tomato, the names (one drawing), the camera, the goal again (6 s of it kept) |
| `js/salad/cars.js`, `trail.js`, `packed.js` | The cars' own shapes and drivers, their boost trails, how their files are opened |
| `js/salad/hud.js`, `css/salad.css`, `sound.js` | Score, clock, boost, buttons; engines, horns |
| `js/levels/bowl.js`, `tools/salad/` | The place and the cars' shapes, made ahead with their light baked in |

### The mode
The game holds it in `director.fives`, as it does 5-a-side: the page, the pause screen and the frame treat both alike (`js/main.js` `saladOn`). On your own it opens on THE GARAGE: your car, how many a side, how long, how good the others are; what's picked is got ready behind the page, so DRIVE is instant.
In a room there's no garage: everybody's in their own character's car. The host deals the seats (as even as they'll go), the squad's bots have the rest, and it's off once everybody's said they're there (`sbR`; 7 s at most). Room options: `sbn` (a side, at least), `sbmin`, `sblev` (`js/roomopts.js`).
Messages: `sbHi` (hello), `sbS` (the match, from the host only), `sbN` (what you're pressing), `sbI` (who's in what, the host only), `sbR`, `sbH` (horn). The host's own `Match` is the real one; everybody else's runs on ahead and is eased back to it. If the host goes, the next one has the match from where it was.
The camera (`view.js` chase) sits behind your car on the line from the tomato: against a wall it comes in and up instead of off to the side, and takes in more when the two are far apart up and down.
The menu, map and loading-screen pictures: `node tools/home/bowl.mjs`, and `node tools/home/bowl.mjs cards`. The how-to pictures are drawn by `js/howto.js` `saladPic`.
Tests: `saladsim` (the match, the net, no page), `saladui` (every screen at every size, the thumbs), `saladroom` (two phones in a room).

### The match's contract
Metres, seconds, y up. x across (-32 to 32), z along (-41 to 41). Side 0 attacks -z, side 1 +z (as 5-a-side; the view turns round for side 1). A car's own axes: +z its nose, +y its roof, -x its right.
```js
import { Match, BOWL, room, out } from './sim.js';
room(x, y, z)            // how far that spot is from the nearest bit of the bowl, m: positive inside. The bowl's drawn from the same sum, so what you see is what you hit
out(x, y, z, n)          // the way into the bowl from the nearest bit of it (n: [3] to fill)
const m = new Match({ seed, sides: [[ids], [ids]], opts: { mins: 3, level: 1 } });      // 1 to 5 ids each side; slots 0..4 side 0, 5..9 side 1 (an empty seat is null)
m.step(inputs)           // one 60th of a second. inputs: Map(slot -> { x, y, gas, boost, jump, slide }): x right, y up the stick (-1..1), gas -1..1, the rest held or not. No entry: a bot
m.phase                  // 'count' (3 s, nobody moves) 'play' 'goal' 'full'; m.pt seconds into it; m.gold: next goal wins
m.score, m.clock (seconds left), m.ball { x,y,z, vx,vy,vz, q:[4], wx,wy,wz }
m.cars[slot]             // null, or { id, side, slot, x,y,z, vx,vy,vz, q:[4], wx,wy,wz, boost 0..100, on (its wheels are on something), flip 0..1 or -1, sup (flat out), out (s till it's back), burn (boosting), slip, steer, st: { goals, assists, saves, shots, touches, demos, points } }
m.pads[i]                // { x, z, big, t: s till it's back, 0 there }
m.path                   // where the ball's going: Float32Array of x,y,z every 1/20 s for 4 s
m.events                 // since last step: { k, ... }: 'count' 'go' 'touch' {slot, v} 'bounce' {v} 'jump' 'flip' 'land' 'pad' {slot, big} 'shot' 'save' 'post' 'goal' {side, slot, mate, v} 'demo' {slot, by} 'back' 'gold' 'full'
m.snap() -> Uint8Array; m.load(bytes)      // all of it, under 520 bytes
```

## Limits
Entry within 2.5 s once the files are on the device, nothing built in the game: every shape's made ahead. Under 60 draws and 250k triangles with ten cars. Nothing on the screen over anything else, the middle of an upright phone clear. No other game's assets, sounds, names or text.
