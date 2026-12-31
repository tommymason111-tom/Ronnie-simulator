# PROP HUNT (`prophunt`)

Hiders turn into things; seekers find them. The Oysterfleet, Lidl and Lewis's house.

**Files.** `js/prophunt.js` (the game, 160 KB: grep first), `js/phbots.js` (bots: a room under six is made up to six), `js/phscreens.js` (its end card and lists).

**The owner's calls.** Its top-left panel is option 5 of `docs/mockups/topleft.html`. Lists fit twenty.

**Traps**
- Seekers wait in the practice range (`buildRange`), out of the map: nothing in there may give a hider away.
- A guest whose line drops mid-round can come back with somebody who's been found still hiding (`mpcatchup`, on and off).
- A hider's thing is one of the map's own items: check its size and its feet on the floor on all three maps.

**Quickest tests.** `phbots`, `phrange`, `phclue`, `phextras`, `prophunt` (`MAPS=` where it takes it).
