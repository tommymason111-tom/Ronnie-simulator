# ROCKET LEAGUE grounds: the owner's edits (branch claude/rocket-maps)

**Asked for (2027-01-02, their words, shortened only where marked):**
- WATERSIDE first: "based on all the info and 3d world we have on this so far, still in rocket league map style but you can use the details to map things around it in the correct place, the goals should look like proper Astro goals and there should be a slight green Astro fence around the bottom half of the wall. Then the buildings etc around this." "for waterside I want football match goers to watch not salad." "a veo camera in the middle of the waterside pitch watching over, only at one side though not both and not in the centre of the pitch, inline with halfway" (picture: bright green flat camera, two lenses, on a tall dark pole on a tripod).
- OYSTERFLEET: "not so empty around it and more like the actual oysterfleet. I want the goals here to be like two cones for either post." "I want pub goers to watch rather than salad".
- SALAD BOWL: "renamed to the Food Bowl and there should be silver knife and forks as the posts and a spoon as the crossbar." "all kinds of food like kfc, McDonald's chips, Pepsi max. Food like this."
- Then: "Oysterfleet goals should be two orange cones but should still see an outline of a post and crossbar. Also make the boost normal and not foods so it should just be orange orbs and you can tell when the big ones are respawning" and "The advertisements should be much more detailed".
- Then: "The background signs etc need to be more detailed on all maps" and "The goals should have a darker inside like before but not quite as dark, almost".

**Done:** ALL THREE: boost is orange orbs; a big one that's been taken leaves a dull ember and a ring that fills like a clock till it's back. Sixteen new illustrated adverts on a sheet of their own. Oysterfleet: orange cones both ends, with a thin line in the end's colour for posts and crossbar. (None looked at by the owner yet.)

WATERSIDE, first draft (not looked at by the owner yet): the astro floor, white goals with a see-through net, green fence on the bottom half of the wall, football people watching, dugouts and trees on the left, skatepark / motorbike training / sports centre / cafe on the right and behind, car park behind one goal, ditch and fields behind the other, the green camera on its pole on the right at half way. Picture: waterside_before_now.jpg. What the ball and cars bounce off hasn't changed. Checks passed: lint, saladsim, saladarena, saladsky.

OYSTERFLEET, first draft (not looked at by the owner yet): a big cone each side of each goal (orange end, blue end) with a faint net behind, wire boards in front of the cones so they show, pub people with pints round the wall, at garden tables, on the balcony; lamp posts, hanging baskets, bunting, a tent, hedges, the lawn, bungalows over the wall. Picture: oyster_before_now.jpg.

WATERSIDE, second pass: the leisure centre, brick house and cafe are bigger and nearer so they show over the fence from a car; more people behind the goals, brighter clothes, different heights. Now about 366,000 triangles.

FOOD BOWL, first draft (sent to the owner, no answer yet): renamed everywhere; each goal has a silver fork one side, a silver knife the other and a silver spoon across the top; all round it KFC buckets, McDonald's chips and milkshakes, Pepsi Max, Fanta, burgers, pizzas, doughnuts, onion rings, hot dogs, nuggets for seats and little dinners with faces watching. Same walls for the ball and cars. Picture: salad_before_now.jpg. Its loading picture, menu card and lobby pictures are remade to match, and the other two grounds' loading pictures too (cones; fence, white goal and the green camera).

SIGNS, all three (sent to the owner, no answer yet): every background sign drawn again with pictures, borders, lights and small print, twice as sharp, and about a dozen new ones put up (menu boards, drive-thru, open late, meal deal; Sunday roast, live music, quiz, darts, specials board, the pub's hanging picture; site map, league table, cafe prices, keep off the grass). All of them: signs.jpg. Made by tools/salad/signs.mjs.

GOALS: dark inside again at the Oysterfleet and Waterside, the net still showing. And a fault put right that the LIVE game has too: both goals glowed from kick-off until the first goal went in (the flash for a goal was left on). saladarena checks it now.

UP TO DATE with the live game 2.31.549 (the new cars and bodies), merged 2027-01-02 with no clashes; the before and now sheets are taken again with them. Lint, saladarena and saladsim pass. saladsky fails on one line, "3% of the ground round a car's in its shadow" (it wants 5%), in the Food Bowl and at Waterside, and the live game fails it the same way without any of this: it came with the new cars, and isn't a grounds change.

**Know before it goes live:** The signs' sheet is bigger on the graphics chip (about 11 MB a ground against 2, only one ground at a time). The arena files are zipped now, so each ground is less to download than before the signs. Same time to get ready as before (timed four times each, old and new). Waterside gets ready about 0.2 to 0.3 s slower than before on the test machine (1.8 s against 1.5 to 1.6), which draws with no graphics chip; not tried on a phone. saladarena's limit went from 250,000 triangles to 400,000 and no longer says "no more than the salad bowl's", because the people are real ones now (Waterside: 349,000; the brief allows a million).

**Yes from the owner (ready to go live):** nothing yet. **Left:** the Oysterfleet's front to match the real one being rebuilt on claude/oysterfleet-map, once that's finished there; whatever the owner says about the three drafts; a look on a real phone.

Sheets of today: `node tools/salad/sheet.mjs <folder>`, then `python3 tools/salad/sheet.py <folder> <out folder>`.
