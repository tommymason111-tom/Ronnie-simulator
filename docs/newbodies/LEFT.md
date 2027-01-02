# The new bodies: what's still wrong, worst first

## For claude/newbodies-2: TAKE THIS BEFORE GOING LIVE (2027-01-02; joined here to 71cd8c67, the 2.31.547 that was packed up without this, switch on and all, so it merges straight in)
- **Everybody's shoulders slope** (`girdle: 10`, `js/bodies.js`; Chloe as she was): the owner's yes, 2 January, off `shoulders.jpg` and `shoulders_everyone.jpg`. Arms hanging only: your today's shoulders with the arms up are untouched. `sessionStorage rs_slope` = degrees, to look at more or less.
- **Under the arms:** bright slivers with an arm held forward (Noah, Ethan, a small one on Alfie) were big triangles folding over backwards: `folds.py`. Behind Aidan's arm the jacket came apart by 3 cm: `seams.py`. Those four `*_body.glb` are changed, their portraits' stamp with them. **If `lift.py`, `raised.py` or `pits.py` goes on a body again: `view.mjs` with `BONES=` afresh, then `folds.py`.**
- Passing on this with the slope: `newbody` (all sixteen), `armpath` (the thirteen, Lewis before), `foodholds`, `tphold`, `sndgunhold`, `portraits`, `lint`. `joints.` passes for ten of the thirteen; not Noah and Dylan reloading brown sauce (7 and 3 degrees past, 9 and 6 without the slope), Tommy's burger (16 off level, 20 without), and now and then "an arm leaves 2.7 KB behind it" for anybody, gone on the next run. `grips`: celery as before.
- **`tommyanim` will stop the release:** new Tommy's sleeve goes up to 7.1 cm into his shirt walking and turning, 6.5 allowed (7.3 and 7.5 without the slope, so it isn't that). `fivesview`: hands under the grass in some tackles, today's bodies too. `readymade`'s shop failed once in five runs, with the machine busy.

**Joined again at 06:30, 2027-01-02:** `claude/newbodies-2` to d2d92c7d (everybody's clothes mended, holds and far-off bodies made again, the walk to cbe9f80b) is in here with Lewis's and Ian's sloping shoulders. `newbody` passes for all sixteen on it, and `foodholds`; `armpath` for Lewis. Noah's and Ethan's shirts folded inside out under the arm with it lifted in front (sharp bright patches: `pits.py` had given neighbouring corners different amounts of the arm); mended here with the new `folds.py` (`--mend`, Noah's `--back`), arms up still as good. **Keep these two `*_body.glb`, or run `folds.py` again after `pits.py`.** By its count Ronnie, Dylan, Connor, Alfie, Aidan W and Joe fold about twice as much as before `pits.py` too, but it's out of sight in the armpit: looked at, all clean. Still to do, and being done there: the longer checks on the mended bodies, and films 1 to 4 of them.

All sixteen are on `claude/newbodies-all`, behind the switch (off). Looked at 2027-01-01 in plain daylight, front, back and side, sat, arms forward and arms straight up, today's body beside the new one. Pictures: `all.jpg` (everybody), `portraits.jpg` (the head-and-shoulders, today's above, new below).

## Somebody would notice on a phone

1. **Noah:** the inside of his sleeve's end shows pale with an arm forward (it's white cloth; only close to).
2. **Ronnie:** sat, a pale chip or two at the far edge inside one leg of his shorts (the insides are dark now, as today's).

Mended since this list was first written: Joe's pale slivers behind the armhole and his jacket's points (holes in the seam, sewn up; a few smaller ones on Ethan, Aidan, Aidan W, Ronnie, Alfie and Ben too); Ronnie's finger on the bomb's keys in first person; everybody's ragged edges (sleeves, shorts, hems, trouser ends: `edges.py`); a white patch under Ethan's arm, Joe's pale ring and Lewis's gleams and points (the cloth under the arms was lit wrongly on all sixteen: `lit.py`); speckles on Chloe's sleeves and Connor's shorts (`grain.py`); Ethan's collar, open at the front again (`collar.py`); Joe's torn armholes; Dylan's shorts at the back.

## Only if you look for it

- **Aidan W:** sleeves go to a point with his arms up, close to today's.
- **Chloe:** small points under the arms with both up.
- **Ethan:** his thin bracelet's broken; a brownish patch on his left shin.
- **Dylan:** darker patches on his shorts.
- **Alfie:** chest slightly plainer and creased differently; his green sleeves go to a point from behind with his arms up.
- **Ian:** the red end of his cord shows at his waist. Emotes that paint bare skin read a browner colour off today's body than off his arms; he's been left with his arms' own.
- **Tommy:** his left hand measures 142 mm where 150's wanted: today's fails that too. Pale flecks on his shirt's sleeves. (He holds his arms further out than the others on purpose, to clear his open shirt: today's does the same.)
- **Connor:** plainer sleeves than today's. **Aidan:** T-shirt hem slightly ragged.
- **Oliver:** the orange tip of one cord's missing, and the edge of his left armhole is slightly toothed.
- **Noah:** his V-neck's a little lower and rounder than today's.
- **Ronnie, Harry, Ben:** nothing of their own.

## Everybody's

- **Shoulders that slope: everybody but Chloe has it** (10 degrees, the owner's yes, 2 January 2027; `girdle` in `js/bodies.js`). Level again with the arms up or forward. Its checks: below the list at the top.
- Sat down, you can see up inside the legs of loose shorts to a second layer of cloth. Cleaner now than it was, and the white holes today's bodies show there are gone.
- Close up, the folds in cloth are slightly blotchier than today's.
- A wavy pale line of light round dark clothes. Today's has it too.
- The skin moves about 0.1 mm more than today's as they walk, a check's fault, not one you can see.

## The checks

**Again on the mended bodies** (`ci-newbodies`, run 53211712620, before the finished arms went in and before the last armhole sewing): skin, hand measures, elbows and first-person arms, all sixteen.
- First-person arms (`fparms`, everybody but planting the bomb, which is Ronnie's alone): pass for thirteen. Chloe, Joe (beans, monstor, baguette, sausage) and Ronnie (beans, sausage): the left wrist bends 41 to 44 degrees where the test lets a rolled arm's bend 40. Left.
- `elbows`: new for Alfie and Dylan only, one triangle each. `anatomy`: Tommy's hand, as today's. `rig.` fails for everybody on both bodies; more faults than today's for Tommy (9 v 1), Alfie (5 v 1), Connor, Ben, Joe (2 more each), Ronnie, Noah, Dylan (1 more each).

**With the finished arms** (`claude/sip` to a73bbf78; `ci-newbodies2`, run 53212685393, all sixteen; before the last armhole sewing):
- `armpath` (arms through bodies, flailing, sips, guns): passes for all sixteen. `newbody` and `foodholds` too.
- `joints.`: one moment each, now and then two, for Ronnie, Oliver, Aidan W, Alfie, Harry, Dylan, Ethan, Ian, Noah and Tommy (today's fails for the last four too). Looked up for two: taking hold of a burger, the right forearm rolls 5 (Oliver) and 8 (Alfie) degrees past what one does, for 0.13 and 0.17 of a second. The arms' own, not the bodies'.
- `elbows`: new for Alfie (5.0 times) and Dylan (4.3), a triangle each. `grips`: new for Dylan only (celery, 5.2 mm off his palm).
- `handpose`: fewer faults than today's hands for everybody. `forearm`: fails on both for most; more than today's for Oliver (9 v 2, 13 to 14 degrees of bend in an upper arm's skin where 12's allowed), Noah, Connor, Ethan, Aidan W, Joe.
- `fpfits`: fails on both for everybody (a first game works out 3 or 4 holds itself): the file of holds wants making again since the last merge, and that's not the bodies'.
- On today's bodies the arms' own `tphold` and `sndgunhold` each fail (a hand 30.6 mm in a frame where 30's allowed, a forearm 80 where 60 is, a computer player's hand 66 mm off its gun once).

**The third checks** (`ci-newbodies3`, run 53222234856, all sixteen, arms to d17810a9, before the last arm commits and the new walk): `newbody`, `armpath` and `foodholds` pass for everybody. New-only, all of it the arms' or the holds', not the bodies':
- `joints.`, taking hold of a burger, the right forearm rolls past what one does: Tommy 11 degrees (0.57 s), Harry 9, Alfie 8, Ronnie 7, Ethan 7, Ian 6 (0.3 s), Aidan W 6, Noah 6, Oliver 5; the rest 0.13 to 0.2 s. Reloading brown sauce, the left: Aidan W 9 (0.1 s), Dylan 6 (0.43 s), Alfie 3; Noah's left shoulder 7 (0.27 s).
- `fparms`: one fault, the same in everybody's run (the test's own part is as Ronnie): on the beans and the sausage the left wrist's bent 41 degrees, 40 allowed. As Chloe and as Joe 42 to 44, on the baguette and the monstor too.
- `tphold`: down to plant and up to the gun, the left forearm's thrown 64 to 67 mm in a frame (60 allowed): Tommy, Noah, Dylan, Oliver. Up off the floor to the gun, the hand jumps 43 mm (30): Joe, Connor. The arms were mended again after this.
- `grips`: celery, the palm or a finger 3 to 5 mm off it: Ronnie, Dylan, Ben, Oliver. Tommy's burger's 20 degrees off level at his mouth (15 allowed).
- `sndgunhold`: a computer player's hand off its gun once, 50 to 98 mm (45): Ronnie's, Alfie's, Aidan's and Tommy's runs; Ronnie's and Alfie's do on today's bodies too.

**Arms as they walk, with the new walk in** (2027-01-02, `tools/rig/newbody/swing.mjs`, all sixteen, how far an upper arm is out from the side): 8 or 9 degrees stood, 16 to 18 at the most walking. Tommy's was 32 and went up to 60 (his own old pass, `js/tommyanim.js clearArms`); mended on `claude/walk`, today's body and the new. **For the walk to settle:** `tommyanim` (today's body) fails since that: an arm is 5.9 cm inside the edge of him it's measured against, 3 allowed; it's let in 8 on purpose, to rest against his shirt. Left: Joe's goes 24 out round his stomach and drops 6 degrees in one picture coming back (`js/armpath.js keepOut`, the arms' own). `film_1.mp4` is made again with the new walk.

**Memory and loading, all sixteen on** (2027-01-02, the new walk in, the pub's free roam, `quickmem`, today's and new side by side on one machine): no worse, mostly better.

| | today's | new |
|---|---|---|
| loading, the tab at its most | 837 MB | 775 MB |
| loading, everything counted at its most | 767 | 732 |
| settled, 15 people | 695 | 652 |
| 22 people | 843 | 835 |
| each one more | 7.2 | 6.1 |
| the tab, 22 people | 769 | 788 (25 either way is the browser's own sweeping) |
| their files | 60.7 | 51.4 |

**How the cloth moves as they walk** (`tools/rig/newbody/flap.mjs`, all sixteen, each point beside today's, the springs held still; `walk.jpg`, today's on the left of each pair):
- Noah was the only one: the bottom 6 cm of his T-shirt went with his legs (half to nine tenths; today's hardly at all), so it dipped to a point with each step and hung low when he sat. Mended (`hems.py`).
- Everybody else's hems, sleeve ends, shorts' ends and Tommy's open shirt go as today's do, half of all points within a millimetre. What's left is between the thighs, where today's has gaps and the new ones are closed.
- Orange-red skin in the garden, and Ronnie's dark side of the face: the same on today's bodies in the same light (Chloe, Tommy, Ronnie within 0.02 in colour; Lewis's forearm 0.68 v 0.67, his upper arms without today's pale patches). Left.

**The films** (`film_1.mp4` to `film_4.mp4`, `tools/rig/newbody/reel.mjs`): looked at ten pictures a second.

The first round:

A GitHub job a person, all sixteen (`ci-newbodies`, run 53198507822): all done. It was of the bodies before the last mends; the full run again comes once the arm fix is in.

- `newbody` (no heavier than today's): passes for all sixteen, run again after the last mends.
- `rig.` fails for Joe, Connor, Harry and Ethan, and on today's bodies too. Torn cloth in a fall is less than today's for Joe and Connor (1.7% and 2.0%, today's 3.0% and 2.4%). New: more of the insides of clothes shows in a fall, Connor most (4%, today's 0.1%). Looked at: it's the black lining up the open legs of his shorts as he lies with his knees up, not a hole.
- **Fails on the new body only:** once in all the moves an arm goes past what a real arm does (none allowed): Alfie, Harry, Ian, Ronnie, Chloe, Aidan W (and once more with a gun), Dylan (with a gun only). Alfie: one triangle at his right elbow pulled to 5 times its length; Dylan's the same, 4.3 times. Dylan's palm sits 5 mm off a stick of celery. (Ronnie's grips failed once because a model hadn't loaded; run again, it passes.)
- **First-person arms, new only (`fparms`; the test's own part is as Ronnie):** the left wrist's bent 41 degrees on two guns (beans, sausage), 40 allowed, and planting the bomb his finger's 1 to 2 cm off the key. Four more guns looked wrong only because the test judged hands that hold from underneath by the old hold's limits: put right in the test. Noah's own pass. Everybody else's haven't been run on the new bodies.
- Noah's `blackbody` passes. `idles` fails on both (most of Noah's own idles didn't start in time on one run with today's body as well).
- **Fails on both, worse on the new:** Tommy's skin (9 faults, today's 1: slivers of the insides of his open shirt, a third of 1%), the skin of Connor's thighs (bends 18 degrees, 12 allowed), Oliver's upper arm and Noah's limbs (7, today's 2). Joe's left shoulder comes 10 mm apart inside as he runs.
- **Fails on both, better on the new:** hands and fingers for nearly everybody (hands 8 to 27 faults, today's 28 to 36), elbows, Tommy's left hand.
- **Not the bodies, for the arm fix to look at:** `fivesview`, switch off: a hand goes 3 to 10 cm under the grass in some tackles (Chloe, Tommy, Ronnie). `claude/sip` alone does it, five times; the next version without it once, Chloe's.
- `portraits` fails on today's pictures of Ronnie, Chloe, Dylan and Alfie (older than their models: not this work). The new ones pass.
- From whoever made Ian, Oliver and Noah, just over their limits: Oliver's upper arm bends 14 degrees (12 allowed) and his shin 8.5 (6); Noah's thigh bends 15 (12), his upper arm stretches 12.4% (12), one elbow edge is pulled 4.1 times its length; Ian's and Oliver's skin shakes slightly as they walk. Noah's extra files for 5-a-side and the trolley are 10 to 13% bigger than today's.
