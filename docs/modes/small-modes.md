# The other games

| Mode | Files | Quickest tests |
|---|---|---|
| FREE ROAM (`roam`), THE WHOLE SQUAD (`everyone`) | `js/modes.js`, `js/room.js`, attacks in `js/attackscene.js` / `js/attackfx.js`, their cards in `js/attackcards.js` / `js/attackcardmoves.js` (drawings: `tools/cards/`) | `places`, `attackscene`, `attackcards` |
| EAT-OFF (`bulkoff`, `bulkoff2`, `bulkoffr`; the picker's `eatoff`) | `js/modes.js`, `js/eatoffhud.js` | `modemenus`, `hudlayout` |
| DATE NIGHT (`date`, La Grande Portion) | `js/datenight.js`, `js/dngames.js` | `datenight` (`SIZES=`, `FILMS=`), `datenightcam` |
| RUN THE PUB (`runpub`…, three nights) | `js/runpub.js`, `js/pubjobs.js`, `js/tipjar.js` | `runpubstart`, `tipjar` |
| SUPERMARKET SWEEP (`sweep`, Lidl) | `js/modes.js` | `places` |
| IAN (`bbq`, Lewis's garden) | `js/bbqmode.js` | `places` |

**The owner's calls**
- The top-left panel is each mode's own (`js/tlhud.js`): "ring and stack" for THE WHOLE SQUAD; Sweep, Ian's Barbecue, Date Night and Run the Pub all in one look, navy boxes with a gold edge (2026-12-29: they looked like three different games).
- Words that open a game are one band (`js/band.js`) that opens from its middle and shuts back into it, never on a speech bubble. NEXT ATTACK is a round gold clock at the top in the middle (2026-12-29).
- Date Night: the whole top box goes green and says EAT NOW; the bar fills with strikes while she's watching.
- Run the Pub: make the time clear; its tab lists the last three drinks poured and who for.
- Attack scenes: the words up top under the buttons, one short line, two at most, never below half way. No tagline, no "A to B" chip. Every attack can go wrong for whoever's attacking.
- Attacks are slapstick, clothes on, nothing cruel.
- Attack cards: each has its own picture (picked 2026-12-29, `docs/wiki/requests-2026-12-29-menus.md` section 8) and its own animation, "interactive like Ben having the plane fly in from the side". Tommy's ball and strip are cream, the ball plain and round. Somebody else's stays the small one.

**Traps.** Date Night still waits for everybody on 4G. A long film test is killed on GitHub at 75 minutes: split it.
