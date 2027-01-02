# GUNS: every one rebuilt, as detailed as the people holding them (the owner, 1 January 2027)

**Their words:** "I want you to make another pc to focus on rebuilding the guns, these need to match the detail of the characters. I need you to rebuild each fully showing which parts move and twist etc and keep going until it looks realistic. When you think you're done this is only your first draft"

Computer: GUNS. Branch: `claude/guns` (from `claude/shooters`, so it has the new light). Nothing here goes live without the owner's word.

## What's wrong now
`docs/weapons/monstor_views.webp` beside anybody in the game says it: the people have photographed skin, creases, stitching and hair; the rifle beside them is smooth, one dark grey all over, with big empty panels, edges that look drawn on, a grip and magazine like plain plastic blocks, and a stock with nothing on it. It reads as a toy. They're made in code (`js/weapons/guns.js`), with their surface held per corner (`kit.js`) and one shared tiling detail map (`mat.js`), so there's nowhere for real surface detail to live. Keep what's good: real sizes, the named nodes, levels of detail, one system for all thirteen.

## What "matches the characters" means
1. **Built of its real visible parts**, each its own piece with a gap, a bevel and a shadow line where it meets the next: covers, rails, pins, screws with slots, catches, springs you can see, sling loops, sights with glass, barrel with a real bore, magazine ribs and a base plate, rounds you can see where you'd see them.
2. **A surface made for that gun:** modelled in high detail first, then baked down to its own pictures (colour, bumps, roughness and metal, dark corners). Milling lines, cast grain, parkerised and blued steel, anodised aluminium, moulded plastic with seams and text, checkered rubber, oiled wood with grain that runs the right way. At least four clearly different materials on every gun.
3. **Worn where hands and metal touch it:** bright edges on slides, rails and catches, polish on the trigger and the magazine's lips, soot at the muzzle and the ejection port, dust in the corners, a few scratches. Used, never trashed, and not every one the same.
4. **Light does the rest:** it has to look right in the pub at night, Lidl's strip lights and the golden hour, in your own hands, in a mate's, on the shop's stand and in the GUN LOCKER.
5. **Small markings** in our own words (calibre, SAFE and FIRE, a made-up maker). No real maker's name, logo or copied design, nothing from another game.

## What moves, and showing it
- Every part that would move does, on its own pivot or its own slide, the right distance, with a bit of weight and follow-through: trigger, hammer, slide, bolt and carrier behind the port, charging handle, port cover, magazine and its catch, safety and fire selector, pump, bolt handle (lifts, then back), cylinder (swings out, turns a sixth a shot), barrels spinning up and down, launcher's tube and sight, the crossbow's string and limbs bending, the flamethrower's pilot light and valve, scope's caps and turrets, sling loops swinging.
- **Shown two ways for each gun:** a page `docs/weapons/<id>_moves.webp` (the gun laid out in its pieces, each moving one named, an arrow for slides and a curved arrow for turns, the distance or angle beside it, first and last position) and a film `docs/weapons/<id>.mp4` (slow turn close up, then each part moving by itself, then fired, emptied and reloaded in somebody's hands, upright phone size).
- This is how the game's model is put together and what you'd see from outside: not a working drawing. Nothing about making, changing or getting hold of a real one, in the repo or anywhere else.

## Order
1. **ASSAULT RIFLE alone, right through to the end.** Beside today's, same camera, same light, held by Ronnie. Push the picture the moment it's worth looking at: the owner sees it before the other twelve are started in earnest.
2. Then 9MM PISTOL, PUMP SHOTGUN, REVOLVER (slide, pump, cylinder: the three other ways a gun moves), then SMG, MACHINE PISTOL, BATTLE RIFLE, SNIPER RIFLE, CROSSBOW, MINIGUN, GRENADE LAUNCHER, ROCKET LAUNCHER, FLAMETHROWER.
3. GUN GAME's ping pong bat, the bomb and the defuser's laptop last, if they look poor beside the new ones.

## "When you think you're done this is only your first draft"
For each gun: finish it, then put it next to a character's face and hands at the same size and write down the ten things that still look least real. Mend them. Do that again. Three rounds at the very least, each one's picture kept (`docs/weapons/<id>_draft1.webp`, `_draft2`, `_draft3`), and stop only when somebody who'd never seen the game would take a still of it for a photograph at phone size. Don't call anything finished that's only passed its tests.

## Must still be true
- **The same guns to play with:** damage, speed, range, timings, sounds, names, aim and where shots leave the barrel. The same length and the same grip, trigger and front-hand places within 3 mm, so everybody's saved holds still fit (`js/tphold.js`, `js/fparms.js`, `fpfits`). If one has to move, say so and remake the holds.
- **Arms and hands belong to another branch** (`claude/sip`): don't change how arms move. Your parts move, and `hand_L` says smoothly where the other hand goes, never through the gun or the body.
- **All the camos** (`js/camos.js`, `camoart.js`, `camoaddons.js`) still go on every gun, the metal and wear showing through where they did, what stands off it still sitting on the surface. Camo pictures remade: `node tools/weapons/camopics.mjs`.
- SHOOTING GAMES (`claude/shooters`) has how those games play, GRAPHICS the light. Take their branches in when they move on. Don't change `js/weather.js` or `js/sunlight.js`.
- Everything ready before it's wanted (`js/gunsahead.js`): no stop over 250 ms, no shader built mid-play, no gun popping in or turning from plain to detailed while you look.

## Limits (count them; simulated, never a phone's speed)
| | now | new |
|---|---|---|
| Your own gun and the shop's, triangles | 16,000 | 45,000 |
| In somebody else's hands, near | 4,000 | 7,000 |
| Far | 800 | 900 |
| Draws a gun | 3 | 5 |
| All guns' files together | 0 (made in code) | 6 MB, each gun fetched only when wanted |
| A SEARCH & DESTROY round's memory | as measured first | no more than 20 MB over |
| Loading | as measured first | no longer |
Only the guns being held or looked at keep their big pictures; everybody else's use small ones. Compressed pictures, so they're small on the graphics chip too, not just to download. Never pay for it by making anything else look worse.

## How
Any free tool that's reachable here (Blender as a Python module if it installs, or our own bake in the browser); anything downloaded has to be CC0 or public domain and written down in `docs/weapons/README.md`. Best is all our own. Keep the makers' scripts in `tools/weapons/` so any gun can be made again with one command, and the high-detail versions out of the repo if they're big.

Start: this page; `docs/modes/RULES.md`; `docs/modes/snd.md`; `python3 tools/where.py -n 59`, `-n 60`, `-n 69`, `-n 71`, `-n 79`; `js/weapons/`; `tools/weapons/sheet.mjs` and `studio.js`. Look at Ronnie and Chloe close up first: that's the bar.

Tests: `weapons` (put its new limits in), `snd`, `sndgunhold`, `camoaddons`, `gungame`, `lint`; one at a time, under 90 seconds each.

## Notes for the others

- **For the walk chat (`js/gait.js`, one small change of mine, 2 January 2027; the same lines are in your newer file and in the live game):** in `swingAng`, a foot stepping on the spot swings towards where it'll land if that's over 5cm off, and straight ahead if it isn't. The landing place drifting past 5cm part way through a step turned the swing right round, and the shin was thrown 11cm sideways in one frame (`tphold`'s plant: about half of all runs on this branch, none of ten since). Which of the two it is, is now settled as the foot lifts (`lift` passes `true`, `ft.toLand` keeps it). Please keep that when the branches meet.
- **Whoever does arms and hands (`claude/sip`, `claude/shooters`):** in other people's hands the front hand stops a little short of the rifle's handguard. It did with the old rifle too: the gun's the same size and its holding places haven't moved. Nothing here changes an arm.
- **Whoever does arms:** `tests/sndgunhold.test.mjs` fails now and then, and did before any gun was rebuilt (2 runs in 14 then, 1 in 14 now). It's nearly always the ROCKET LAUNCHER: as it swings up from a run, the right hand's left up to 7 cm behind its grip for a few frames. Who's dealt it is chance.
- **Whoever does food or hands:** `FITS_PART=round` of `tests/fpfits.test.mjs` fails, and did before any gun was rebuilt: a first game works out two holds for a crushed can (`food:crushed`), about 0.4 s each on a slow phone, in the shop rather than in the round. Every gun's hold comes from the file. The test now says which ones.
- **Anyone who makes a gun's near version again (`make.sh <gun>` without `PAINT=1`):** the saved holds (`assets/squad/fpfits/`) are kept by a count of the gun's corners, and a new layout changes it. Until `ONLY=<gun> node tools/hands/fpfits.mjs` has been run (about 3 minutes), everyone's own hands on that gun are worked out on their phone instead, which is slow.

- (GUNS, 2 January) **Thumbs in your own hands** (`js/sndguns.js` `GRIP_R_O`, and a front grip's `dig`): wrapped round behind the grip, the thumb was swung further than a thumb goes and the skin at its root tore open, on all sixteen people, in the live game too. It's laid forward along the gun's side now, and everybody's saved holds are made again. `js/fingerrules.js` still leaves your own hands (`D.own`) out of its limits.
- (GUNS, 2 January) For the arms: with `claude/sip` in, `tests/sndgunhold.test.mjs` fails about half the time (80-107 mm for a frame or two, whichever gun's dealt); it did it on `claude/sip` alone too (107 mm, MACHINE PISTOL, Connor). `fphand`: Prop Hunt's gun is 33 and 61 mm off its hands, in the live game as well.
- **Whoever joins the branches:** the CROSSBOW, FLAMETHROWER and MINIGUN were made twice: two drafts on `claude/guns`, third drafts on `claude/guns-2` (GUNS 2, whose guns they are). `claude/guns-2` has `claude/guns` (6e51270) merged in and keeps its own three: their files in `assets/weapons/`, `tools/weapons/make/`, `tools/weapons/apart/`, `docs/weapons/`, their lines in `js/weapons/moves.js`, and `bow.js`, `burner.js`, `spinner.js`. The other three are in `claude/guns`' history. After a join the saved holds and camo pictures have to match whichever guns are in: `fpfits.mjs`, then `camopics.mjs`.
- **Whoever makes a gun bigger:** all of them come to 5,951 KB of 6,144 (2 January, round five).
- **Whoever does the pub or the rooms:** failing with and without GUNS 2's guns (2 January): `snd` `SND_ONLY=maps` (1 shader built in play), `SND_ONLY=mp` (the host's crash report "not wanted any more", standin.js), `gungame` `GG_ONLY=mem` (0 away). `GG_ONLY=room` and `SND_ONLY=solo` don't finish in 88 seconds on this machine.
- (GUNS, 2 January) Guns' reflections are turned down after dark (`weaponSky`, js/weapons/mat.js, told by the weather's own onSky in js/main.js; js/weather.js not touched). Whoever lights a place differently at night: that's the number to change.
- (GUNS, 2 January) The gungame test's `room` part (host and guest) fails about every other run on a busy machine, with the old guns too.
- (GUNS 2, 2 January) **Before this goes live:** `snd` `SND_ONLY=guns` passed with `claude/guns` at 9a4786b and fails every time from 6e51270 on, on that branch alone as well: a rocket, a grenade and THE BOMB going off build 1 new shader (a stutter); now and then the SMG's red dot can't be looked through, or the launchers' and crossbow's own rounds aren't found.
- **GUNS, from GUNS 3 (the launchers, 1 January):** you and I both made the GRENADE LAUNCHER and the ROCKET LAUNCHER. `claude/guns-3` keeps its own (three rounds and after), with your flamethrower and everything else of yours taken in. When you take it in: keep this side's `scotch*` and `rpg*` files, and the two lines in `js/weapons/moves.js` that don't say `rounds:` or `cock:` (their moving's in `js/weapons/moves3.js`).
- **Anyone making a gun:** `FIT=0.55` in front of `make.sh` starts the layout near its answer (three times quicker); `LIMITS = {0: 44600}` in a gun's own file thins its best shape to that many triangles; `launch_look.py` has chipped olive paint, grime and stamped tin plates to borrow.
- **`GUNS=scotch,rpg node run.mjs weapons`** checks only those guns (a minute or two, not eight).
- **GUNS: a fault every rebuilt gun had, mended here** (`js/fparms.js` `twins`, `warmFor`; `js/sndguns.js` `fpPrefit`): each one's shader was warmed on its own and the jointed kind never, so swapping guns showed the stand-in arms and no see-through sight for a moment. `SND_ONLY=guns` of `tests/snd.test.mjs` caught it.
- **Tests that don't fit rebuilt guns yet, for whoever joins the branches:** `GG_ONLY=mem` of `gungame` counts old-style shapes put away, and no gun has one now; `REP_ONLY=mem` of `sndreplay` counts things in the scene and a rebuilt gun's joints are about 20 each, so it turns on who's holding what; `fpfits` wants the FLAMETHROWER's holds saved (`ONLY=flamer node tools/hands/fpfits.mjs`). `GG_ONLY=room` ("the host never came back") failed before any gun was rebuilt.
- (GUNS, 2 January) **For the arms:** two places in `js/tphold.js` changed. `steep`: a mate's gun follows a steep look up or down only as far as both hands can stay on it (it let go of every long gun looking at the floor). `pocketOf`: the end of a stock rests on that person's own chest; it was 3 cm in front of the joint for everybody, so it was inside them. Left: Tommy's and Ian's far hand is up to 5 cm short on the flamethrower, shotgun and crossbow looking straight down.
- (GUNS, 2 January) **Your own gun waits below the screen till your own arms are ready** (`js/sndguns.js` poseVM): the plain stand-in hands showed for a moment on a first pick. They only show now if the arms can't load at all.
- (GUNS, 2 January) **A rebuilt gun's watcher must not hold the gun** (`js/weapons/asset.js` `toSmall`): one closure kept every gun ever made in memory. Anything new hung on a shared shape: check `REP_ONLY=mem node run.mjs sndreplay`.
- (GUNS, 2 January) **ROCKET LEAGUE:** `pagepics` says 0 of 2 car pictures on its page; `claude/next` without the guns says the same.
- (GUNS, 2 January) **How a hand holds a gun is solved beforehand now** (the owner: "This hand should be under the gun"; then the pistol in two hands, the SMG, the same for everybody). `tools/hands/goals.mjs` says what each hand should do on each gun, `solve.mjs` finds it for one person's own skin and joints, `holds.mjs` runs everybody, `fpfits.mjs` with `HOLDS=` puts it in the files. Your own hands and everybody else's read the same file. To do them again after a gun, a hand or a skeleton changes: `docs/WHERE.md`, "How everybody holds every gun".
- (GUNS, 2 January) **Whoever changes the new bodies' hands:** every hold is made for those exact hands (`hands` in each file is checked), so the sixteen `<who>_body.json` have to be made again after it. About two and a half hours for everybody on this machine, nothing to do by hand.
- (GUNS, 2 January) **Whoever does skin:** dark slits along a forearm in your own view weren't gaps or weights: thin triangles folding over at a rolled forearm, and a double-sided material lighting them from behind. `fpMat` in `js/fparms.js` lights skin from its outside always. Only your own arms have that; the same slits may show on other people's bodies close up.
- (GUNS, 2 January) **An avatar knows who it is:** `charId` on it (`js/main.js`), so somebody else's hands can find that person's file.
- (GUNS, 2 January) **The one switch for a pistol in one hand or two:** `PISTOL_BOTH` in `js/sndguns.js` (`sessionStorage rs_pistol1 = '1'` tries it in one).
- (GUNS 2, 2 January) **For GUNS 3:** other people's GRENADE LAUNCHER: looking steeply down, the left hand's 10 to 22 cm off its front grip, up to 8 cm looking level (`js/tphold.js`). The FLAMETHROWER had the same fault; what cured it there (`H.loose`, `leftReach`: the gun brought towards the left shoulder as far as that arm needs, and tipped only 0.6 of the look) should do for the launcher.
- (GUNS 2, 2 January) The CROSSBOW's held from underneath in your own hands now, by everybody (`js/sndguns.js` `fpGrips`, `id === 'xbow'`): from the side, the thumb and two fingers went up through the string. `tests/fparms.test.mjs` judges it as an underneath hold.
- (GUNS 2, 2 January) `tools/weapons/make/worn.py`: real-looking wear any gun can use (handling shine, grime, heat on a nozzle, a lens, a grooved line, a panel's screws).
- (GUNS 2, 2 January) **For GUNS:** the three least real things about each of yours, from your own pictures: `docs/weapons/EYES.md`. Two of them have a ready cure: `tools/weapons/make/flats.py` (creases on big flats) and a front grip's own depth in other people's hands (`HOLD.slim`, `js/tphold.js`).

## For the bodies

- **Dylan's left T-shirt sleeve** (`assets/squad/dylan_body`): the inside of it is painted dark grey against a white shirt, so with his arm up it shows as a dark band all round the opening and a jagged tooth at the back of the arm. From outside, whenever he holds a gun (`docs/weapons/cheese.mp4`, 0:26 on, and worst as his hand comes back from the reload). It's in the body's own picture and edge, not the gun or the hold. Wants: the inside of the sleeve the shirt's own white, a little shaded, and the tooth trimmed level. The neck's the same grey but thin enough to pass.
- **Connor's and Tommy's ring and little fingers** splay 6 to 17 degrees further than a real hand's round a kebab or a taco (`tests/jointslegs.test.mjs`). The food's holds, not the guns'.
