# Fresh eyes on GUNS's guns

GUNS 2, 2 January 2027. From the "now" side of `docs/weapons/<id>_new.webp` (claude/guns at 77ca2c6): the three least real things about each, worst first. Nothing's been changed: they're GUNS's. Judged by eye from the pictures only, not in play.

**The same on most of them**
- In other people's hands, the left hand's under the front grip with a gap, not on it (rifles, sniper, SMG, shotgun). It was so on the crossbow, and its own closer hold cured it: `HOLD.slim` in `js/tphold.js`. Each front grip may want its own depth there, where they all share 36 mm now.
- Big flat sides have soft creases running between holes. `tools/weapons/make/flats.py` (between the bake and the paint, a minute with `PAINT=1`) halved the lean behind them on GUNS 2's three and made the files a few KB smaller. Add the gun to its line in `make.sh`; do its saved holds again after.
- What fills an upright phone is the back and the top, and that's the plainest part of most of them.

| Gun | Worst | Next | Then |
|---|---|---|---|
| 9MM PISTOL (`ketchup`) | In your own hands the left hand hides behind the grip and its forearm fills a quarter of the picture | The slide's rear grooves are smeared with pale patches, like rubbed chalk, not worn on their edges | The frame's plain above the grip: one flat green side with two pins |
| MACHINE PISTOL (`brown`) | In your own hands the left thumb stands straight up past the slide and the fingers don't close on the front grip | Same smeared grooves as the pistol | The gold barrel's one bright even yellow: no darker edge, no heat colour |
| REVOLVER (`mustard`) | The hammer and trigger's rainbow colours read as a printing fault, patchy red and green | The wood's grain is blurred streaks, with the chequering only just there | The frame's an even satin silver all over, so cylinder, frame and barrel look like one casting |
| SMG (`cheese`) | In your own hands the left fingers are spread over the barrel's top, not round the grip | The body's grey is cloudy, light and dark in big soft patches | The pistol grip's pebbling is coarse and wet-looking beside the fine texture on the rifles' |
| PUMP SHOTGUN (`beans`) | The stock's grain is soft and stretched, and it's the nearest thing to you in play | The wood meets the metal in a bright orange line, like a glued edge | The black body's a plain slab: no edge wear round the opening, no screws of any size |
| ASSAULT RIFLE (`monstor`) | In your own hands the left fingertips stick up over the front, clear of it | The open cover looks like clear plastic: pale edges round a see-through grey | Three greens (grip, lower half, stock) that don't belong to one gun |
| BATTLE RIFLE (`baguette`) | It's the assault rifle in tan: same body, cover and fingers in the air. It wants one big thing of its own | The tan's got brown clouds all over it, where dirt would sit in corners | The words on the magazine housing can't be read |
| SNIPER RIFLE (`sausage`) | The bright bolt in the opening has hard diagonal streaks that look like a folded reflection | The bolt handle's knob has a dashed pale line round it, a seam showing | The scope's big and plain from behind: one smooth black tube in the middle of your view |
