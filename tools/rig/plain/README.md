# Everybody's base body, and how to put an outfit on all sixteen

A base body is one of them with no clothes on but plain short dark trunks (Chloe: a plain high-necked vest and cycling shorts), built in: never less, in any model, picture or working file. Own head, hands, build and tattoos; bare feet; game skeleton and format.

**This repo is public. The bodies and pictures of them never go in it.** They're on `claude/bodies-plain-files`, encrypted: join the parts (`cat plain.tar.enc.* > plain.tar.enc`), then `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass file:<key file> -in plain.tar.enc | tar x`. The owner's coordinating chat has the key.

What's in it: `full/<who>.glb` (full quality), `game/<who>.glb` + `.json` (game-ready, and where the arms' joints are, for `js/bodies.js`), `game/w_<who>/stood.npz` (what the fitting needs), `worn/` (everybody in the grey test outfit), `sheets/`.

## Put a new outfit on everybody

1. **Something to model on:** `python3 tools/rig/plain/wear.py stand game ronnie ronnie_stand.glb` writes Ronnie's base as he stands. Model each garment over it, a mesh of its own with its own picture, 4 mm or more off the skin, nothing inside it (one layer of cloth; hems are turned in for you). Save it all as `outfit.glb`, y up, metres, nothing moved or scaled.
2. **Say what each hides,** in `outfit.json` beside it: `{"tshirt": ["chest", "back", "belly", "shoulder_l", "shoulder_r", "upperarm_l", "upperarm_r"]}`. Only skin that's really under the cloth and 4 cm inside its edges is left out, so name every part it touches, but never `hips`: the built-in trunks stay in under everything (without them you look up through empty shorts when somebody sits).
3. **Fit it:** `python3 tools/rig/plain/wear.py game outfit.glb all worn` (10 s each). Ronnie's first, look, then the rest.
4. **Look:** `node tools/rig/plain/view.mjs worn pics all front,back,walk,sit,over,fwd` (real game, its own walk; nothing in the game changes).
5. **Check nothing pokes through:** the same two with `CHECK=1` and `FLAT=1` in front, into other folders, then `python3 tools/rig/plain/poke.py <pictures>`.
6. To put them in the game: `worn/<who>.glb` in place of `assets/squad/<who>_body.glb`, the `bind` in its `.json` into `js/bodies.js`. Ask the owner first.

Parts of the body (`REGIONS` in `base.py`): head neck chest back belly hips, and `_l` / `_r` of shoulder upperarm forearm hand thigh shin foot. They're in every file, `extras.rig.regions = {part: [first index, how many]}`, the triangles sorted by them.

## Who's heavy, who's thin

`tools/rig/body/plain_builds.py` (the owner, 2027-01-02: Ian, Connor, Oliver, Aidan W, Aidan, Ethan bigger, Noah bigger still, Harry skinny). `fat` is how much they carry, laid on where it really sits; `gut` the belly's share. Change a number, run the two lines below for that person, then dress them again. These eight are meant to differ from their finished bodies in the game: `check.py` marks their forearms, necks and calves.

## Make the bodies again

MakeHuman's plain body (CC0) and the targets come from its GitHub (`tools/rig/body/README.md`). Python: numpy scipy pillow opencv-python-headless scikit-image bpy. `MESHOPT=` the meshoptimizer npm package. `cd tests && npm ci` for the viewer.

| | |
|---|---|
| `PLAIN=1 python3 tools/rig/body/person.py <who> <work> <MakeHuman> <work>/<who>.glb <work>/relaxed_<who>.json` | the full-quality base (75 s). `plainlegs.py`: whole bare legs and feet, calves brought to the finished body's |
| `python3 tools/rig/plain/base.py <who> <that .glb> game/w_<who> game/<who>.glb` | game-ready (15 s to 2 min): 52,000 triangles, one 2048 picture, marked by part |
| `python3 tools/rig/plain/check.py game` | joints, height, arms, hands, calves against the finished body in the game (1 cm at most); skin tone; holes |
| `python3 tools/rig/plain/garment.py game/w_ronnie/stood.npz test_outfit.npz` | the grey test outfit, made once on Ronnie |

## What went wrong, so it doesn't again

- **Nicks all along the shoulders with the arms up** (clothes used to hide them): points side by side went by different patches of skin. `base.py` `shares` works out each point's shares so it goes where a smooth shoulder would; `raised` then smooths the fold.
- **Shoulders with the arms up:** a version that pulled them in to a straight line from ribs to arm was made and taken out again the same day (the owner: "Undo the shoulder thing most of the originals were ok"; it's in git, `base.py` `slim`). Don't put it back unasked.
- **A flap under a big man's arm:** fat added inside the armpit. `layer` leaves the crease alone.
- **A heavy body like a bodybuilder's, or with a ball for a belly:** that's MakeHuman's own weight and belly shapes turned up. Muscle near none, and our own layer instead.
- **A body pinker than its own neck:** the game's hands are; the trunk takes a fifth of the neck's colour, and it runs in over 11 cm.
- **A spike between touching thighs:** tell whose leg a point is by its bones, not by which side of the middle it's on.
- **A garment with a second surface inside it** is pushed out through itself: keep one layer.
- `check.py` marks a neck or calf with `!` where the finished body wears something skin-coloured there (Ian's camouflage, Ben's shirt): look before you believe it.
- **Joe's neck** (the owner: "looks too long"): after `base.py` for him, `python3 tools/rig/plain/neck.py joe <bases> <his full .glb> <out>` puts his shoulders and arms 26 mm up and smooths the pouch at his throat, the same numbers as his body in the game (`tools/rig/newbody/neck.py`). Then `wear.py`.
- **Only for outfits** (football kits and so on), the owner's word: nobody's normal body in the game is changed from these, sizes included.
