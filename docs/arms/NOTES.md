# Your own arms up close (branch `claude/yourarms`, 2027-01-02)

The brief: the arms and hands you see in first person look poor beside the rebuilt guns. What was found, what was chosen.

- **The orange-red glow** was one line in `js/sunlight.js` (`ROUND`, "light gets into skin"): a fixed red of 0.5 x the sun's strength
  (4 in the sun, so 2.0) added wherever skin turned from the sun. The whole sky's light there is about 1.0. Now each colour of the sun's
  own light goes a little past the edge of its shade (red 0.22, green 0.08, blue 0.045 of the turn), at most 0.11 x the sun's strength in
  red: 18 times less at its peak in green-to-red, and none at all where there's no sun. It's the same line for everybody in every
  sky, so bent elbows and necks are cured with it. Nobody's own skin colour is touched.
