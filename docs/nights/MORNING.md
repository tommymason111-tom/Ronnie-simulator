# For the morning

Choices made overnight, each one line to change.

- **The intro** (`docs/nights/intro.mp4`, two minutes, plays after the warning, INTRO on the title plays it again, SKIP stops it). Mine to choose, yours to change, all in `js/nights/intro.js`: the words (`SAY`), the four hellos (each in a different room), the eleven customers and three children (made-up people: Trev, who pesters Aidan and gets dragged off for it, Linda, Kev, Yas, Sid, Dot, Mo, Priya, Glen, Jade and Hass; Mia, Theo and Ade, who play with Balloon Dylan), what each of them's doing (`DO`), and the clips of a busy night. No camera's used twice. The customers move like people and the staff like machines, both off recordings of real people moving (Carnegie Mellon's, free to use). The voices are ElevenLabs library ones, not copies of anyone: change the words in `tools/nights/intro_voice.py` and run it for new ones.
- **The story, to match it:** the paper and Dave's first call said the staff were brand new. Now they're the ones off the advert, switched back on. `js/nights/words.js`.
- **Where you sit.** Where the DJ booth is, as you said, in place of it: bar on your left, toilets on your right, the rest ahead. His decks and sign are shoved to one side. Only this mode: the pub itself isn't touched. `SEAT` in `js/nights/plan.js`.
- **Two cameras changed rooms** so the ones you named are all there: the garden door is THE RESTAURANT, the staff room is THE GAMBLING ROOM. The rest keep their numbers. `VIEWS` in `js/nights/plan.js`.
- **Every jump's a scream.** `FACE` in `js/nights/scare.js`; the eyes go straight up, `UPWARD`, the line under it.
- **The smirk** takes about five seconds to spread at a gap, three over the table. `smirk` in `js/nights/near.js`.
- **The gold one's eyes** are his real ones, not black: gold round a live eye was the worse of the two to look at, and black ones can't roll up.
- **Ben's kitchen** is the pub's own kitchen, his curtain across the doorway at the far end. `KITCHEN` in `js/nights/plan.js`.
- **Aidan's pint** is one Guinness with a face, on a plate on his open hand, drawn live in `js/nights/stout.js`. Its eyes follow you and it shuts them out of time with his. Last year's Aidan has a chipped plate, a flat pint and one dead eye. THE SPARE hasn't got one. You hear glass chinking when he moves. At your right gap he stops a step back, so it's never off the edge of the picture.
- **Ronnie's card machine**, not a microphone: in his right hand everywhere, fingers one side and thumb the other, screen lit (£5.60, ADD A TIP?), a receipt coming out of the top. He holds it out over your table, and shoves it at you in his jump. It's on the poster, and the prize on your table's a little one of it. Its shape and his grip: `tools/nights/card.py`.
- **Everybody's hands** are the game's new ones now, all five of them: real fingers that bend at each joint, nails, cuffs cut to their own wrists (`hands.jpg`, before and after). Their faces, hair and clothes weren't touched. `tools/nights/body.py`. While looking at hands I put three other things right: a sliver of the steel hand inside them poked out at the wrist in the middle distance, sleeves were crushed to an edge at a bent elbow (Aidan's pint arm, Ben's spatula arm), and most of the intro now has them in full instead of a lighter copy. Your night log and bar towel are the right way up from your seat.
- **The pause menu's CONTROLS** still talked about shutting doors, from before this was made like the second game. They're the mask, the torch and the cameras now, and the card in the lobby says SAVE THE TORCH.
- **Lewis's towel** lies on his jumper, over the shoulder and straight down front and back, and goes with the arm. `towel` in `tools/nights/cook.py`.
- **The drag** is off a phone, round a corner: they creep out, duck back in when the man kicks off, creep out again, Aidan looks round and they're gone in a tenth of a second. You can hear them breathing (made up in `js/nights/synth.js`, no voice). Nobody else is in it. The man's on the floor the whole way, one leg up in Aidan's hand. `else if (T < 82.2)` in `js/nights/intro.js`.
- **The one pestering Aidan** stops at his sleeve, then his cheek: the end of his finger's put on the spot (`touch`, `js/nights/guest.js`).
- **Ben's in chef's whites** cut to fit him: hat, neckerchief, double row of buttons, apron. A spatula for a right hand, no eye patch. Last year's Ben's are torn. All of it is `tools/nights/cook.py`.
- **The gold one** is worn and dull now, not polished. See `gold.mp4`.
- **Balloon Dylan** has HALF PINT's place, the same way in and the same rules (`half` in `js/nights/sim.js`). He laughs instead of talking; no new voices. `tools/nights/dylan.py` makes his clothes, balloon and sign.
- **The conservatory** has its flat ceiling in this mode's pictures. The pub everybody else plays in isn't touched on this branch: that ceiling comes with `claude/oysterfleet-map`.
- **Nearer at the gaps.** Whoever's at your left or right fills it now. `ATDOOR` in `js/nights/plan.js`.
- **The custom night** has ten set lists, as the second game has. Their names are mine (LAST YEAR'S LOT, NEW STARTERS, RONNIE TWICE ...). `SETS` in `js/nights/sim.js`. Win one and something turns up on your table: a cup, a duck, a battery, a gold pint for all twenty.

- **The static after a jump** is 1.9 seconds, down from 3.6. `this.st > 1.9` in `js/nights/index.js`.
- **The kitchen camera** is lighter than the other eleven, because it's the one you have to keep looking at. `low ?` in `js/nights/index.js`.

Look at, with the sound on: `near.mp4` (them coming up to you: left, right, straight ahead, through the mask), `gold.mp4`, `aidan.mp4`, `dylan.mp4`, then `scares_all.mp4` (all ten jumps). Pictures: `plan.jpg` (who comes which way), `cams.jpg` (the twelve cameras), `close_all.jpg` (the four, front and back), `withered.jpg` (the four withered). `hands.jpg` (everybody's hands, before and after). The rest are from earlier on, kept to look back at, with the old hands and clothes: `night4.mp4`, `faces.jpg`, `faces2.jpg`, `ronnie_close.jpg`, `others_close.jpg`, `kitchen.jpg`, `aidan.jpg`, `ben.jpg`, `dylan.jpg`, `gold.jpg`.

**Measured (2 January, with the new hands):** loading peak 364 MB (limit 500), 595 MB while the film's on, 567 once it's settled. At most 496k triangles and 23 draws in the busiest shot of the film. A careful player gets through nights 1 to 5 about 93 to 100 times in a hundred, night 6 58, all twenty just possible.

**Not done:** nobody has listened to it or tried it on a real phone, and the whole game's test suite hasn't been run on this branch (this mode's own tests, lint and the game picker pass). It isn't live.
