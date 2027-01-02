# The new bodies: where they stand (2 January 2027)

1. **Done:** all sixteen, in their own clothes, on the newest walk (claude/walk merged). On for everybody from 2.31.547 (the owner, 2 January: "Yes"). Off again: `js/bodies.js:26`, `const ON = true` to `false`.
2. **Checked with them on (a simulated phone, not a real one):** `newbody`, `foodholds` (the file's holds, not fitted again) and `armpath` pass for all sixteen, `heldpose` passes. `newbody` ran just before the walk was merged, the rest after it; no body has changed since.
3. **Memory in the pub, today's then the new:** 2 players 706 and 718 MB, 16 players 809 and 791 MB, peak while loading 727 and 720 MB.
4. **Not done:** the four films with the new walk, the puffed-shoulders try on Lewis and Ian, portraits, crowd, trolley and car bodies since the mending (theirs are from before it: small differences far off), `fpfits`, the full test suite, iPhone's own browser.
5. **Small marks left:** a torn bit behind Noah's armpit, Ethan's thin bracelet, small gaps inside Alfie's and Dylan's shorts close up, the pale line of light round dark clothes. Hands and forearms: nothing changed, left to GUNS and YOUR ARMS.


## Shoulders and the can (the owner asked on 2 January, awake)

- **Arms up: today's shape** (the owner, of `arms_up.jpg`'s first go, a straight line from ribs to sleeve: "the today for arms up looks closer to what i want"). Every new body's shirt is now drawn onto the shape today's makes with the arms up, sleeve and arm together: `arms_up.jpg`, today above, new below. Arms reaching forward: the balls behind the shoulders about a third to a half smaller.
- Left: a small fold at Lewis's armpits; Ronnie's sleeves narrower than today's, as his shirt's are.
- **A can, pint or mug held still doesn't twitch**: the elbow hopped 2 to 3 cm, four times a second. That's in `js/joints.js`, so it's for today's models too once it goes live. `armpath` checks it.
- How: `tools/rig/newbody/lift.py`, then `raised.mjs` and `raised.py` (then `shoulders.py lewis,ian`, `stamp.py`, the `newbody` test). `tests/sippath.mjs` traces a sip.

- First person, the bean and sausage guns: the left wrist is 1 to 2 degrees past `fparms`' limit with the new hands. Too small to see; not touched.

## For the walk (`js/gait.js`), 2027-01-02
- One small guard added there, because it would have gone live broken: `sd` (how much of a step is sideways) came out a rounding hair over 1 stepping dead sideways, the square root below it had no answer, and that person's whole body vanished for good (garden boss fight, four seconds in; also the garden chaos run, seed 607). It's `Math.min(1, ...)` now. `tests/bossnan.test.mjs`. Keep it when you next join.
- Joined the same morning: everybody's sloping shoulders (the owner's yes, 08:01), the mended armpits, and thumbs up that stand up (`js/rig.js`, from the walk-ups).

## Under raised sleeves, 2027-01-02
- The stripes and blue or white scraps are gone (`even.py`). **First to mend next:** the edge of Chloe's short sleeve crumples with her arm right up; a small dark gap under Dylan's sleeve with his.
