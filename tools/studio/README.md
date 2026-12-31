# The white room (the owner, 30 December 2026)

One person on plain white with nothing and nobody else, the game's own body and walking code, next to a normal person of the same height and laid over them. Tools only: nothing here is loaded by the game.

- `node walk.mjs <folder>`: Tommy walking, filmed from the side, front and back (`N=` pictures at 30 a second, about 3 minutes for 150), and his joints in `bones.json`.
- `node manwalk.mjs <folder> person_walk.json`: the normal person's walk through the same camera. A real person's recorded walk (CMU motion capture 07_01, free to use; `bvh.py` puts it on a body of standard proportions, 1.68 m), one stride, 65 pictures.
- `node stand.mjs <folder>`: standing, front, side and back; `LAYERS=1` for his body without the shirts.
- `pics.py`, `film.py`, `sheet.py`: the sheets and the video (paths in them are this chat's scratch folder: `s1`, `s2`, `w1`, `m1` next to the script).

## His stand and walk, from recorded people (`walk/`)

Nothing here is in the game: the owner decides from the film. Everything is turns and leg lengths, so it fits anybody.

- `walk/tracks.json`: the four movements (stand 8 s, first steps, walk one stride, last steps), in the form `assets/anim/clips.json` has, plus feet, toes, when and where each foot is down, and breathing. The first steps begin on the stand's first picture and end 3 pictures into the stride; the last steps begin half a stride later and end on the stand's first picture.
- The recordings (CMU, free to use, each a T-pose first): 07_01 the walk, 82_08 the stand and the first steps, 16_33 the last steps, from `https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/<016>/<16_33>.bvh`.
- `python3 walk/make.py <recordings> <body.glb, through knees.py first> <out> --hands=<relaxed.json> --limits=<limits.json>`: makes it all again and measures it. `tracks.py` is the movements, `fit.py` puts them on a person (feet that never slide, knees never locked), `clear.py` keeps the arms off the body, `wear.py` turns every bone, `knees.py` mends where the new body's knees bend.
- `python3 walk/everyone.py <recordings> --limits=...`: the same movements on all sixteen people's own lengths.
- `python3 walk/film.py plan ...`, `node walk/stage.mjs <job>` for each job, `film.py cut ...`; `stand.py` for the standing sheet; `measure.py` for before, now and the real person; `thigh.py <out>` for how near each hand comes to the body in every picture (3 minutes), `soles.py <out>` for the shoes on the floor.

## Him in his own clothes, walking (`dressed/`)

Pictures and film only: nothing here is in the game. `bash dressed/make.sh <body .pkl> <out> <recordings> <relaxed hands .json> [still|film] [his picture in the game now]` makes `<name>_dressed.glb`, a still sheet and the film (`<name>_walk_dressed.mp4`): about 9 minutes, no step over one. `LOCK=` names another browser lock.

- **His body is slim, his clothes are big** (the owner, 31 December, about the first walking film: "his cloths should be bigger ... and like picture"): never smaller than `assets/tommy.glb`'s, and cut like the owner's photo of him (private, never in the repo). To check: draw both at one scale from the front, three quarters and side and compare their widths.
- **The overshirt is sewn new** (`loose.py`): fronts, back, two wide sleeves and an open collar are shaped on him (`HANG`: how it hangs at each height, `OPEN` its front edges, `AIR` and `REACH` the cuffs, `STAND`/`FALL`/`POINT` the collar, `FOLDS` the soft folds), each is laid flat and the woven check (`CHECK`, `DARK`, `MIXED`, `PALE`) is drawn on the flat piece, so its squares stay one size and straight. Then the pieces settle on him with next to no stretch. The T-shirt (`TEE`) and shorts (`OLD`, `LEGS_WIDE`) are the original's own cloth, let out.
- `prepare.py` body `.pkl` -> `.glb`; `dress.py` puts the clothes on (`cloth.py` settles cloth); `../walk/make.py` makes the walk with his arms kept off the cloth (6 mm into it is allowed: cloth gives); `finish.py` lets the cloth out where he'd come through it on the walk, measures it and writes the model (`let.sh` in steps); `film.py` + `film.sh` film it.
- **Anybody whose original is one skin, clothes and all** (`whole.py`; Ronnie, and Chloe with `chloe.py`): `python3 dress.py <body.glb> <work> <who> <who_stands.json>`, the last from `tools/rig/body/original.mjs`. Their line in `WEARS` says which colours are which clothes. The clothes are cut off the original by colour and left where the game shows them, so the outline is the original's; edges are cut again clean, creases folded over themselves are opened out, and a T-shirt's sleeves and collar are made again on the new arms and neck, wearing the original's picture. Shoes and socks are the body's own. The old arms' bunched shoulders and puffed sleeves are not copied (the coordinator, 31 December): compare with the original with its arms down. For the film: `prepare.py ... flat` puts shoes that stand off the floor flat on it, `walk/make.py --shoe=<heel>,<tip>` is where this person's sole touches (Tommy's by default), and `<work>/who.json` (`title`, `tall`, `fill`) sets the title and the cameras for their height. `finish.py --still` also writes `<work>/posed.glb`, standing as dressed, to draw beside it.
  - **Chloe** (`chloe.py`): her original's T-shirt is crumpled and slit along the shoulders, so it's made anew: the skin of her own trunk moved out to the original's T-shirt below her arms, laid on her shoulders above, drawn tight over the hollow of her neck, cut along the original's neck and hem, and the original's picture laid on place by place (creases by the shoulders ironed out). Her two loose strands of hair are left out of what the shirt lies on. Her jeans are the original's own cloth, but the original has one web between the thighs, nearly to the knee: `parted()` cuts it out and gives each thigh an inside of its own. The band (right wrist) and the bracelet (left) are made anew round her new wrists, wearing the original's picture, and are stiff: `on_wrist()`. Her sports vest shows between top and jeans, where the original shows skin. The top is drawn a little off white (`WHITE`), so it stands out from the film's white. `walk/make.py --give=-.002,-.004` keeps her hands, band and bracelet off the jeans.
- **Which way for whom** (each person's own numbers are in `wears_<who>.py`; the shared files say what each number is):
  - `longs.py` (`how='longs'`): long sleeves or long trousers, or both. Ian, Aidan W, Harry, Oliver. `trousered.py`: a T-shirt tucked into trousers, with a watch. Lewis.
  - `own.py`: Tommy in the shirt, T-shirt and shorts of `assets/tommy.glb`, the file with his arms straight OUT (the owner, 31 December: "this model clothes seem the best"). With the arms down the game's bones crush the sleeves and tear the T-shirt's hem; arms out they're whole. The sleeves are made new and hang flat, in the shirt's own check: a clean strip of his right front, each line followed and laid straight, folded back on a line where it runs out. The sewn shirt (`loose.py`) is the fallback.
- **Fixes for a clothes' fault, all in `wears_<who>.py`:** a ledge behind the knee: the original stands with bent knees and the game's knee joint is at the back of them; give `knee` the middle of the original's knee. A ragged seam between two colours: `spots` + `spot` + `spots_even` for the body, `arm`'s `own` for the sleeve (its own colour from the seam on, never shaded to the body's). A torn bit in the picture: `patches`. A sock showing as a step through a close leg: `legs`' `ankle`. White on a dark hem: `trouser`. Shorts over leggings: `legs`' `step`.
- **Arms too far out in the walk** (3.5 degrees at most, `walk/make.py --most=3.5`): find what they touch before lifting them. Tommy's forearms met the front corners of his open shirt; pressing those in a centimetre took them from 7.4 to 3.5.
- **Last step for a finished model:** `python3 tools/rig/body/under.py <in.glb> <out.glb>` leaves out skin well under cloth. It knows the pieces by name (`own.py`'s `tee` is renamed `tshirt` first).
- The shorts end above his knee, so they follow his thighs only. A hem below the knee would need some of the shin.

## His emotes on his new body (`emotes/`)

`bash emotes/make.sh <body.glb> <out folder> [emote ...]`: the eight emotes filmed (`tommy_emotes.mp4`) and the sheet (`poses.jpg`), from any body with the same bones. The game's own page runs them (its emotes, props, holds and joint rules) on a stand-in made from that body, and the body itself is drawn on the stand-in's bones; nothing in the game changes, the files are swapped in that page only (`room.mjs`).

- `body.py`: the stand-in, and the copy that's filmed (knees through `walk/knees.py`, the trunk's weights evened by height, his shoulders' too, his trunks solid). `clothes.py`: a plain T-shirt and loose shorts off his own skin, for MY BALL. `page.js`: the skin, his back bent at its own joints, his feet kept where they land. `film.mjs`: the cameras and the moments.
- `node emotes/look.mjs <out>/work <sheet.jpg> <emote> <t,t,...> front,side`: moments to look at. `node emotes/measure.mjs <out>/work`: his feet (slides, sinks) and every joint into `<out>/work/m`, then `python3 all.py <out>/work/m`.
- Before a new body goes in the game, it needs its own line in `js/joints.js` `LINES` (`armlines.py`): on the old body's, his elbows went 9 degrees past straight.

## Do the joints bend as a body's do? (`joints.py`, for anybody and any movement)

`node capture.mjs out.json <who>` records it from the game (`SP=` walking speed, `EMOTE=` an emote), then `python3 joints.py out.json`: every joint's lowest and highest angle against `tools/rig/limits.json`, the worst first. It also reads `clips.json` and `tracks.json`. It ends with an error if anything passes `max`.

## Everybody at once (`everybody.mjs`)

All sixteen, out of the game, 30 pictures a second on our own clock, about a minute for five or six people. One browser at a time.

- `node everybody.mjs check <dir> <who,who...>`, then `python3 straight.py read <dir>`: known bends put on each person and read back, from the bones and from the skin alone. `PICS=1` photographs their hands laid straight. Run it again when somebody's model or hands change.
- `node everybody.mjs clips <dir> <who,who...>`: standing, walking, crouching, eating, throwing, every food in the hand, every emote, the lobby, the squad standing about, five-a-side (`everybody.clips.js`; `CLIPS=eat,emote` for some). `node everybody.mjs guns ...`: every Search & Destroy gun, aimed, fired and reloaded, as others see it.
  Each picture also has where the hips, head, ankles, heels, balls and toes are (`spots`), so sliding and sinking can be measured; a snapshot with `floor: true` draws the ground.
- `python3 all.py <dir> <out>` writes `all.json` (without `<out>` it prints a summary); `python3 causes.py <out>` groups it by cause into `table.md` (`-v` prints it).
- `node everybody.mjs shots <dir> <list.json>`: pictures of anybody at any moment of any clip, and how far the pose is from what was measured.

An angle is from a straight limb, never from how the model was made: the arm's straight line is the middle of its own skin (`everybody.py` `zero`), because some people's elbow joints are 3 or 4 cm off it. A bent elbow or knee says which way the limb above it must be turned; `off_its_hinge` is how far the elbow is drawn from that.
