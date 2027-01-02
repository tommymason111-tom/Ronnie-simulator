# The menus: what the owner picked (29 December 2026)

From the menus page (56 screens, "now" and drafts A to E each). **Build the picked draft, with the owner's changes, and nothing else.** Quotes are the owner's own words.

**Where the picks are.** The code of every draft: `tools/menus/drafts/` (`m1.mjs` lobby, locker, scores, settings; `m2.mjs` in every game; `m3.mjs` 5-A-SIDE, ROCKET LEAGUE, trolleys; `m4.mjs` pop-ups; `four.mjs` some of the A's; `lib.mjs` the pieces). Each `id:` holds five, A to E in order: take sizes, places and gradients from there. Pictures, on the machine that drew them: scratchpad `mb/picked/<id>_<letter>.png` and `<id>_now.png` (390x844), or on the page itself.
**A draft is a look, not a spec.** Names, numbers and people in it are made up: show the real ones, keep every button and setting the screen has now unless the owner says it goes, and keep to the HUD rules in `CLAUDE.md` (nothing overlaps, the middle's clear in play) at 390x844, 320x568, 430x932, 844x390, 820x1180 and 1280x720.

Status: [ ] to do, [x] built, [live] in the game. **All of it went live in 2.31.540, 30 December 2026, 00:02 UTC.**

## 1. Lobby and picking a game
- [live] `title` Opening screen: **stays as it is**.
- [live] `home` Lobby **A**. "But with space for 4 people, and I want a better looking base plate below each player." You and three places to invite, a proper plate under everybody.
- [live] `hosting` Lobby with a room open **A**. The same plates.
- [live] `games` Games **A**. "But pictures should fit the ratio correctly, currently a lot is cut off."
- [live] `mode_everyone` A game's own page **A**; `mode_snd` a game with choices **A**.
- [live] `options` Room options **C**.
- [live] `lobbymap` Lobby map **D** (who's in, and mates who are on).

## 2. Squad and locker
- [live] `squad` The locker **E**. "And then when you click on emotes it should replace the squad at the bottom with the emote choices, without moving the size of the person or other ui."
- [live] `emotes` Emotes: none of the drafts; it's the line above.
- [live] `character` Your character **E**.
- [live] `camos` Gun camos **C**. "Similar to the character selection but gun locker should be [gun] as the main thing with all of the stats below it, at the bottom should be a single line with no scrolling for the gun types and then camos can be a button in the bottom right that you click on to open camos."
- [live] `cars` Cars: none of the drafts. "Original garage style but take into consideration the tips for the gun locker and also needs to be quicker it's currently laggy loading in."

## 3. Mates, scores, settings
- [live] `mates` Mates **D**.
- [live] `scores` Scores **D**. "I like something like D where you see the pictures but then it opens the full list of best scores etc. for things like rocket league i want it to show the main one like goals but then if you click on each person it will show all stats like demos goals etc."
- [live] `trophies` Trophies **A**; `player` Profile **A**.
- [live] `settings` Settings **B**. "I want time of day removed from settings and pause menu though."

## 4. In every game
- [live] `words` Words at the start **A**. "I like A but I want an animation where it opens from the middle and then also goes back into itself. The text should have an animation going in and out too, however I like the next attack from option D" (the round clock in a ring).
- [live] `talk` Words over somebody talking: "Similar to words at start". `runpub` Run the Pub **A**, `sweep` Supermarket Sweep, `bbq` Ian's Barbecue, `date` Date Night: "Similar to the other opening words ones."
- [live] `pause` Paused **B**. "This should scroll through the maps areas like the start of the game in the background and then live feed in multiplayer but slightly greyed for both. Voice chat button should have a logo too for on and off in red or green."
- [live] `pauseset` Settings while paused **B** (no time of day here either).
- [live] `receipt` Receipt at the end **B**.

## 5. SEARCH & DESTROY
- [live] `shop` Gun shop: **stays as it is** (not touched).
- [live] `sndplay` In a round: likes **A**, "but I need better options for score at the top and it should have the circles underneath showing people alive still". So: A's look now, and options for the score to pick from on the page.
- [live] `pop_dead` You're out **D**. "This should be in the middle of the screen with the animation. I also want the picture of the player above the you're out line like in E."
- [live] `pop_kill` You got someone **C**.
- [live] `pop_bomb` The bomb's down **E**. "Bombs down should be in red though."
- [live] `pop_round` Round won **D**. "Same again in the middle."
- [live] End of a match: just says you won or you lost ("same with racing game and shooting games"). Done for Search & Destroy and GUN GAME; the racing game's is in section 7.

## 6. 5-A-SIDE
- [live] `fv_pick` Picking sides **B**. "I like b but you should be able to switch to c view to see the formation you are playing and should be able to move people to different positions too."
- [live] `fv_opts` Options **A**; `fv_kit` Your kit **A**; `fv_cup` The Ronnie Cup **D**.
- [live] `fv_line` Line-ups **D**. "Should also say your lot v their lot like in E."
- [live] `fv_play` In a match **A**; `fv_half` Half time **B**; `fv_full` Full time **A**.
- [live] `pop_goal` Goal **B**. "In the middle with an animation that removes text before celebration shows fully. Also remove text about the player under it like Ronnie and his belly here."
- [live] `pop_save` Saved **B**. "Smaller text at the top, nothing about Ian or other players underneath."

## 7. ROCKET LEAGUE and trolley racing
- [live] `sb_game` The game **A**. "I want it to be changed so that it's more like the rocket league menus so you go one at a time. So you choose the game mode first on one page, then choose where to play it and then the other options on the last page."
- [live] In a room, ROCKET LEAGUE waits on its menu until the host presses DRIVE; it doesn't start by itself (asked, the owner: "Wait for player to press drive").
- [live] HEAT SEEKER (asked for later the same day): "should start with everyone in their own half's in a row like the actual game." A row in front of each goal, the ball in one side's half (the dice's choice), popping up at them on GO.
- [live] `sb_play` In a match **A**.
- [live] `sb_full` Full time **E**. "It should show the podium above scores of top 3 with others in front. I want wording to make more sense so it just says win or lost, same with racing game and shooting games."
- [live] `pop_rlgoal` Goal **B**. "Km should be easier to see."
- [live] `pop_demo` You wrecked someone **D**. "Should say Demo'd instead, at the top too in dark red and slightly smaller with fading either side and more centre of the screen at the top."
- [live] `pop_off` Someone wrecked you **D**; `pop_count` Countdown **B**.
- [live] `tr_pick` Picking a driver **A**; `tr_play` In a race **B**; `tr_full` Results **B** (says you won, or lost).
- [live] `pop_hit` Hit by food **D**.

## 8. The attack cards and S&D's score (picked from round two, 29 Dec, later)
- [live] Every card moves: "For the attack cards I want each one to have an animation too it so it's interactive like Ben having the plane fly in from the side."
- [live] `sndscore` S&D's score at the top **D** (the pub scoreboard: US and THEM on flip cards, the time between them, a row of lit circles each for who's still alive).

The pick, the owner's words, and how it moves (in, what it does while it's up, out). The pictures: `tools/menus/drafts/m5.mjs`, `at_<who>`.

- [live] Tommy **E**. "The ball should be more cream colour though and the background of the pop up." The strip rips across like paper; the ball drops in, bounces twice with a squash and rolls to its place; the letters hop as it lands. Out: the ball bounces off the side and the strip's pulled after it.
- [live] Chloe **E**. The tape measure's pulled out across the screen and clicks; the apple rolls along it and hops up; a bite goes out of it. Out: the tape snaps back in.
- [live] Lewis **E**. The letters land one at a time, S, I, U, U, U, each bigger, the ! last with a stomp that shakes the card (the card only, never the camera). Out: off the way it points.
- [live] Harry **E**. His photo pops up, the message grows out of it, the three dots type away, the heart floats up and beats. Out: shrinks back into his photo.
- [live] Aidan O **E**. The bar towel unrolls; a pint slides in along the bar from each side, foam slopping, and they tip towards each other. Out: towel rolls up.
- [live] Noah **E**. The turf tears in, the rugby ball spirals across the screen and thumps into its place, the name's knocked sideways and stands back up, bits of grass fly.
- [live] Oliver **E**. The film runs through sideways and stops on the name, the flash goes off once (small and on the card, never the whole screen), his pictures develop. Out: the film runs on.
- [live] Dylan **D**, "With the E wavy thing behind it": the plectrum on E's wavy lines of music. The lines ripple in, the plectrum swings down and strums them, the notes bounce along. (The name's on the plectrum, so the notes behind are plain ones.)
- [live] Connor **C**. "Add clovers to this." The disc spins in, the three of them really jig (his own jig, frame by frame, one after another), clovers burst out and float down.
- [live] Ethan **E**. The can flies in shaking, cracks open and the wave pours out of it across the screen; bubbles rise all the time.
- [live] Ian's barbecue **B**. The barbecue drops on its legs, the lid lifts on smoke and flames, the broccoli hops. Out: the lid slams.
- [live] Ian's fishing rod **C**. He casts, the line swings out, the hook catches the name plate and pulls it up into place; the water rolls. Out: reeled in.
- [live] Alfie **E**. The tactics board slides in, the chalk draws the O, the Xs and then the arrow between them, a ball runs along it through the gap.
- [live] Aidan W **E**. The line's drawn across the monitor live, two small beats, then the knee goes: the big spike and a jolt of the card; it keeps beating. Out: flat line, switched off like an old telly.
- [live] Ben **B**. The plane flies in from the side, clouds going past it, dips, settles and hovers. Out: flies on off the other side.
- [live] Joe **A**. The mirror ball drops on its pole and turns, its lights going round the dance floor; the floor's squares light to a beat; the letters do the worm, a wave along the name.
