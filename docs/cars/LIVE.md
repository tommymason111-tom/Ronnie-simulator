# The cars: live in 2.31.549

- **Release:** `853a1bae8343b9b707ee3ffa9b45c1c915564215`, pushed to `claude/ronnie-webxr-quest-x7q4x5` at 14:16 UTC on 2 January 2027, on the owner's word ("push these live into game"). GitHub says the page was put up at 14:16:43. The page itself hasn't been opened from here (this chat can't reach it), and nobody's tried it on a real phone.
- **To take only the cars off again:** `tools/release/undo.sh <new version> 48f34373` (2.31.548: new bodies and RACE A MATE stay).
- **Crash reports:** 186 kinds before and 186 a minute after, none from 2.31.548 or 2.31.549 yet: look again later in the day.

## Passed
- Here (Chromium): lint, notes, saladsim, saladui, saladcam, saladtrails, saladspin, saladpractice, saladmenu, saladlocker match, carfit (attachments, glow, seats), racenow `PART=now`, trolley (all), garage3d views, sight, lobby, open, mp (all), bodyshare, quickmem load and frame.
- GitHub, iPhone's engine: racenow and mp, saladmenu, saladroom, saladlocker match, store and pages, garage3d touch, eight and sight. Chromium: trolley, places (every one), quickmem.

## Failed, and why it didn't hold it
| Test | What it says | Before the cars (2.31.548) |
|---|---|---|
| dingersmenu, garage3d `lobby,cars` (iPhone's engine) | WebGL: "Mismatch between texture format and sampler type" | The same words in dingersmenu. It's the weather's shadow pictures (`js/sunlight.js` wxSun, wxDyn: the sampler's a shadow one, the picture on it is ordinary colour), not the cars. Worth a look by whoever has the weather |
| garage3d `views` (iPhone's engine) | back at home, his head's 85 dots from where it was | Crashes there at the same step. Passes here, slow pictures or not: thought to be that machine still moving the camera, not proved |
| saladarena | 73 shapes held, not 74 | One fewer, once, with three tests running; passed alone |
| fives, fivescorner, fivespad, fivessoak | 5-A-SIDE's own: one stop, a button over the chat, the pause menu, the last scene held | fivessoak and fivescorner known on older ones; fives and fivespad not compared. No car code in that mode |
| crashstress | ran out of my 15 minutes | Its bite, menu, rejoin and background parts ran with nothing wrong |

Finished after it went up (15:10 UTC):
- garage3d `open,late,early` on iPhone's engine hung for 75 minutes. Run again four times each: it hung once in four with the cars (853a1bae) and once in four without (48f34373), and the opening fails the same lines on both ("it was open with none of it seen", frames with nothing in the box). Not the cars, but not explained either: it passes on Chromium, and nobody's seen it on a real iPhone. Worth finding.
- newlobby on GitHub: bubbles (known), the friends list, a guest not getting in, the game not starting, the plane. Here the release passes `NL=game`, `friends` and `roads`; `props` (the plane) didn't finish in 400 s here, so it's not known whether it's new. No car code in the lobby's emotes.
- Crash reports at 14:45: still 186 kinds, none from 2.31.549.

## Weight
Ten of the heaviest on the winners' podium in the rain: 251,800 to 253,300 triangles by the moment (242,300 before). A match: 236,956 (237,847 before).
