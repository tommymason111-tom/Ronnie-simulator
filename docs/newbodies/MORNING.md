# The new bodies: where they stand (2 January 2027)

1. **Done:** all sixteen, in their own clothes, on the newest walk (claude/walk merged). Off until the owner says yes: `js/bodies.js:26`, `const ON = false` to `true`, that one line.
2. **Checked with them on (a simulated phone, not a real one):** `newbody`, `foodholds` (the file's holds, not fitted again) and `armpath` pass for all sixteen, `heldpose` passes. `newbody` ran just before the walk was merged, the rest after it; no body has changed since.
3. **Memory in the pub, today's then the new:** 2 players 706 and 718 MB, 16 players 809 and 791 MB, peak while loading 727 and 720 MB.
4. **Not done:** the four films with the new walk, the puffed-shoulders try on Lewis and Ian, portraits, crowd, trolley and car bodies since the mending (theirs are from before it: small differences far off), `fpfits`, the full test suite, iPhone's own browser.
5. **Small marks left:** a torn bit behind Noah's armpit, Ethan's thin bracelet, small gaps inside Alfie's and Dylan's shorts close up, the pale line of light round dark clothes. Hands and forearms: nothing changed, left to GUNS and YOUR ARMS.


## Shoulders and the can (the owner asked on 2 January, awake)

- **Shoulders don't swell when arms go up or forward**, all sixteen new bodies: `arms_up.jpg` (today on the left, new on the right). Arms up, they stood out 20 to 75 mm past a straight line from ribs to sleeve; now mostly under 15. Arms forward, about a third to a half less than it was: all of it left a step between sleeve and back. Today's models still swell: it's only in the new ones.
- Left: a 12 mm crease at Lewis's armpits with his arms straight up.
- **A can, pint or mug held still doesn't twitch**: the elbow hopped 2 to 3 cm, four times a second. That's in `js/joints.js`, so it's for today's models too once it goes live. `armpath` checks it.
- How: `tools/rig/newbody/lift.py all` (then `shoulders.py lewis,ian`, `stamp.py`, the `newbody` test). `tests/sippath.mjs` traces a sip.
