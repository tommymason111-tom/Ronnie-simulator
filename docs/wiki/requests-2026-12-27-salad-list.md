# ROCKET SALAD: the owner's big list (2026-12-27)
Their words, one line each, ticked when it's live. [car football] = the real game, never named in the repo.

- [x] (2.31.522) "A slight shadow showing where the ball would land is good"
- [x] (2.31.521) "The pop up for countdown etc had a grey box around it which is wrong remove this. Also it should remain similar colour all the time not multicoloured. Also a bit smaller." The box was a blurred `text-shadow` in a fading layer: an iPhone draws the blur as a solid box (its middle was exactly the shadow's offset below the number). No soft shadows in `.sb-big` (held by `ONLY=big`); one gold; a quarter smaller
- [x] (2.31.522) "a button in the top left for quick chat, this should open with four options in the top left and should stay out until closed": Great shot! / What a save! / Calculated. / Faking. "The chat should show up in the top left." Then, on seeing it (same day): "Quick chat buttons should be more refined and on the top right / Chat top left"
- [x] (2.31.522) "I want eleven Labs for voices but only like saying goal! And about you being demod for example, not a running commentary."
- [x] (2.31.523) "a few modes like copying [car football] so these being, normal mode, heat seaker and power up mode"
- [x] (2.31.522) "a stronger flat out look with speed boosts come". Then: "I don't want the speed lines when you boost or move" (none, off the wheels or past the camera)
- [x] (2.31.522) "When you're not on ball cam you should be able to move your camera also with your finger whilst driving in the direction your car is facing"
- [x] (2.31.522) "you should be able to spin mid air using the slide button if you jump"
- [x] (2.31.524) "I want the winners podium after the game"
- [x] (2.31.527) "different cars you can unlock for each people so add this into the locker, i want 4 cars per person"
- [x] (2.31.527) "different trails you can unlock also. As well as different balls to use, 10 different balls."
- [x] (2.31.523) "a custom game with silly match rules make there be lots of options to choose from"
- [x] (2.31.526, live with 2.31.527) "I want oysterfleet car park as an arena, waterside field." (two arenas; public places on Canvey: signs and buildings only, no street names or house numbers)

All of it is live (2.31.527, 2026-12-27). With it, from the same day: 5-A-SIDE's passes that lock on, tap and slide tackles, stumbles and falls (2.31.525).

## The notes after it was all live (27 Dec, word for word)

"The camera seems to jolt quite a lot when you flip, stop this. The slide mid air should be slowly to spin your car round. Remove the horn button. Chat should be one box rather than multiple boxes per message, messages thinner too. It should also come up with. Cooldown message rather than just not saying anything. I don't want the screen to visibly shake so much when the game counts down. This should still be smaller and go should let the player go straight away on go. Should be showing countdown in thin orange text."

- [x] No jolt on a flip (2.31.528): the picture used to jump 6 degrees in one frame; now nothing kicks it, and the camera follows a spot on a spring.
- [x] SLIDE in the air turns the car over slowly (`js/salad/spin.js`): a second to a second and a half a turn, it was half a second.
- [x] The horn button's gone (H and L1 too). With POWER-UPS on, its place is the power-up's button. A horn still goes when its car scores.
- [x] Quick chat's one box with a thin line each, and `Chat cooldown: 3s` when you've said three in four seconds.
- [x] The countdown: small, thin, orange, nothing shakes.
- [x] GO is go: a thumb already down when the replay ended was dead till it was lifted. Now it's on the stick.

Then, about 5-A-SIDE: "In 5 a side players shouldn't come and tackle the ball off you from kick off. Also there should be a bold circle around the person you're controlling and then a very feint one around the one you will switch to, but in the same colour. You should also play as the goalkeeper when you have the ball, not to save a shot"

- [x] (2.31.529) Nobody comes for the ball straight from a kick-off: they stand 4 m off for 4.5 s of play, then close in over 1.5 s. Sooner if it's well into their half, lost or shot. Both sides
- [x] (2.31.529) A bold ring on who you are, a very faint one on who you'd switch to, the same colour
- [x] (2.31.529) You're the keeper while they've got the ball: walk about the area, THROW, KICK, gone by itself after 5 s; never to save a shot. In a room only if the keeper's shirt is yours: nobody takes over a bot keeper there (a joiner's wrong guess at a catch would swap them there and back)
