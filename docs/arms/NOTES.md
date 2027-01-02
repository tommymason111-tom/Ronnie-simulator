# Your own arms up close (branch `claude/yourarms`, 2027-01-02)

The brief: the arms and hands you see in first person look poor beside the rebuilt guns. What was found, what was chosen.

- **The orange-red glow** was one line in `js/sunlight.js` (`ROUND`, "light gets into skin"): a fixed red of 0.5 x the sun's strength
  (4 in the sun, so 2.0) added wherever skin turned from the sun. The whole sky's light there is about 1.0. Now each colour of the sun's
  own light goes a little past the edge of its shade (red 0.22, green 0.08, blue 0.045 of the turn), at most 0.11 x the sun's strength in
  red (0.44 in the sun where it was 2.0), and none where there's no sun. It's the same line for everybody in every
  sky, so bent elbows and necks are cured with it. Nobody's own skin colour is touched.
- **The torn thumb** (measured on the posed skin, `tools/arms/shot.mjs` with `EVAL='window.__dump=1'`): the thumb is a tube pushed into the palm,
  not joined to it, and the skin either side of the join follows different bones (neighbours 6 mm apart end up 41 mm apart). All the squad
  looked at so far have it, with holes at the fingers' roots too. In the live pistol hold many right thumbs' first bone also points back at the
  forearm, which no thumb does: `claude/guns` has already laid that thumb forward along the gun. The pose is theirs, the skin is ours.
  The cure chosen, NOT WRITTEN YET: `js/armskin.js`, one continuous skin a hand, made as the arms load from each person's own joints
  and finger widths, joined to their own forearm. Nothing more to download, and it works on the new bodies too.
- **The dashed lines** round the forearm: cause not settled yet (an edge in the person's picture, or a crack in the mesh).
- **The minigun** (the owner, with a picture, 2027-01-02): hairy, veined forearms, thick rolled cuffs, right hand round the back grip, left
  hand on top of a carry handle. Ours has no top handle, both grips are underneath, and the ammo box hides the left hand in first person.
  The gun and its hold are `claude/guns`' files: the owner's asked whether to change them.
- **Tools:** `tools/arms/shot.mjs` (a real picture of anybody's arms with anything under any sky), `tools/arms/lab.mjs` (saved arms drawn
  from four sides in seconds; without RAW=1 it needs `js/armskin.js`).
