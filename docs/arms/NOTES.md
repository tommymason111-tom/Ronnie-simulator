# Your own arms up close (branch `claude/yourarms`, 2027-01-02)

The brief: the arms and hands you see in first person look poor beside the rebuilt guns. What was found, what was chosen.

- **The orange-red glow** was one line in `js/sunlight.js` (`ROUND`, "light gets into skin"): a fixed red of 0.5 x the sun's strength
  (4 in the sun, so 2.0) added wherever skin turned from the sun. The whole sky's light there is about 1.0. Now each colour of the sun's
  own light goes a little past the edge of its shade (red 0.22, green 0.08, blue 0.045 of the turn), at most 0.11 x the sun's strength in
  red (0.44 in the sun where it was 2.0), and none where there's no sun. It's the same line for everybody in every
  sky, so bent elbows and necks are cured with it. Nobody's own skin colour is touched.
- **The torn thumb**: today's bodies' thumbs are tubes pushed into the palm, not joined to it, with the skin either side following different
  bones (neighbours 6 mm apart end up 41 mm apart). The new bodies' hands (`rs_newbody`) are one skin and have no such tear, so they are the
  cure; the old hands were left (their shape isn't to change, `claude/guns` fits fingers on it).
- **The dark wedges and dashed dark lines** (thumb's root, wrist, elbow): not cracks and not picture edges (copies of a point on a seam stay within
  0.05 mm). The skin folds over itself at a bend and the game lit the far side as the inside of the arm, so it went dark. Now skin is lit the same
  on both faces. `tests/armskin.test.mjs`: every folded dot was dark without it, none with it.
- **The skin** (`js/armskin.js`, first person only, on over each person's own picture): pores, creases, blotches, hairs, veins and sinews, knuckle and palm
  lines, nails, a soft shine. The new bodies have none of these, not even nails, in picture or shape. Two 512 pictures made as the game loads, nothing
  downloaded. Each person's hair, its colour, veins and lines: `OWN` there. Creases are also darker inside, or under cloud it was wax again.
  No point of a hand is moved. Off with `sessionStorage rs_armskin` = '0'.
- **Cloth**: told from skin by which piece of the model it is, then by colour (by colour alone Ian's coat and Ben's jacket grew pores). Sleeves' ends are
  turned over (2.6 mm), with stitches, a weave and soft folds; skin is shaded where it goes under one; bands are drawn 1.1 mm further out (Chloe's was half in her wrist).
- **Cost**: 3.6 to 3.7 MB held, 11 of a phone's 16 pictures in its program. On a cloud machine drawing in software a frame took 715 ms with these arms, 626 with plain ones; no real phone measured.
- **Tests, with and without this work** (against `origin/claude/walk` 93256249): `anatomy` (20 lines) and `handpose` for Tommy (28) fail the same way without it.
  `fparms` on the new bodies fails on the same 6 holds without it. `fphand` fails on Prop Hunt's gun without it too; its can also failed in 2 runs of 3
  here and not in the 1 run without (the can is a different size each run, which may be all it is: not proved).
- **Rounder outlines** (`rounder`): the forearms and sleeves were 10 to 25 mm triangles. Each edge over 6 mm is halved (twice if it's still over
  11), the new point set on the curve between its ends, 1.5 mm out at most. No point that was there is moved and the hands aren't touched, so
  nobody's size changed. A halved point follows the bones of BOTH its ends (up to seven; three.js has four): cut to four, the outline went
  jagged at every step.
- **Tommy's checks** are drawn by the shader (19 mm a check, 20 round the sleeve, his picture's two colours): his picture has about five dots a check.
- **Connor's scrap** was a few triangles pointing at the wrong bit of his picture: they take their neighbours'. **Ben's** brown patch at the
  right sleeve's edge was his arm's colour run onto the cloth in the new body's picture: covered in first person only, his body's picture still has it.
- **Noah's sleeve** is closed onto its lining, so `armSkin` finds its furthest points round the arm and turns that over.
- **What it costs** (phone-size page, new bodies): 2 draw calls (98 to 100), 23,000 triangles, 4.1 to 4.5 MB held. The body's
  getting-fatter shape (1.2 to 1.5 MB a person), held for these arms and never used, isn't now: 2.5 to 3.1 MB more than before.
- **With the guns** (`with_guns.jpg`): `claude/guns`' holds, merged 2027-01-02. Ronnie, Tommy, Chloe and Ben; standing, aiming, reloading.
- **Chloe's two dark lines** (right forearm) are off, the owner's word, given twice (2027-01-02, `chloe_forearm.jpg`; her other tattoos stay): out of her new body's own picture, so first person,
  the car, the trolley, 5-A-SIDE and her portrait all have it: `tools/rig/newbody/clear.py chloe`. Today's old body still has them.
  Made from `claude/newbodies-2`'s newest Chloe (1d194230). **Joining the two branches: for every `chloe_body` file git can't join, and her
  lines in both `made.js` and `portraits/body/sources.json`, take THIS branch's; her gun holds (`fpfits`) here are `claude/guns`'.**
  If anybody else's file changes, run `tools/trolley/made.mjs` and `tools/stamp.py` again after.
- **Still open**:
  Failing the same on `claude/guns` without this work: `fpfits` (the gun isn't in the old hands while it waits; 2 or 3 crushed-can
  holds worked out live) and `fphand` (Prop Hunt's gun; a can picked up jumps 28 mm, some runs).
- **The minigun** (the owner, with a picture, 2027-01-02): hairy, veined forearms, thick rolled cuffs, right hand round the back grip, left
  hand on top of a carry handle. Ours has no top handle, both grips are underneath, and the ammo box hides the left hand in first person.
  The gun and its hold are `claude/guns`' files: the owner's asked whether to change them.
- **Tools:** `tools/arms/shot.mjs` (a real picture of anybody's arms with anything under any sky), `tools/arms/lab.mjs` (saved arms drawn
  from four sides in seconds).
