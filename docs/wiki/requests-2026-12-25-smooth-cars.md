# 25 December, the big two (word for word)

- [ ] "Do all of the smoother ones, I want everything to happen instantly within 2.5 seconds at most and making sure everything spawns in before you even look at it like pictures in the main menu for example"
  ("The smoother ones" are 1 to 3 of the twenty ideas I sent: a faster first game on 4G; lower memory so iPhones don't close the game; lag-free menus and restarts, RESTART ROUND included.)
- [ ] "I also want a [car football] game to be recreated and re written in this gsme, again understand how it works and how it can be best written in this game. I want everyone to have their own car here too."
  The design: `docs/salad.md`. No other game's name, art, sounds or code: the way it plays is worked out from measured speeds and sizes, and written by us.
- [x] (live 2.31.513, pictures 2.31.514) "I need you to look at the position of the camera of [car football] and copy this exactly for the game including the size of the car and the goals and map. I want the size a 1:1 replica so analyse and research this online too. I want physics and gameplay exactly the same here"
  Done to other people's published measurements (docs/salad.md THE NUMBERS, held by `tests/saladsim.test.mjs` SB=real): arena, goals, ball, car, driving, jumps, flips, hits, pads, kick-offs, the default camera. Still our own look, name and sounds.

## Where it stands (25 December, 08:55 UTC)
- Live: 2.31.512 (4G first game, S&D memory), 2.31.513 (ROCKET SALAD 1:1), 2.31.514 (its pictures).
- Being made: the made place kept between games, then made ahead behind the lobby (claude/trophies); the ~80MB S&D still holds after free roam, and sealSolid in small turns (claude/snd-held).
- Seen, not done: 3 to 5 of GUN CAMOS's pictures (cheese on xbow, rpg, flamer, scotch; darkmatter on ketchup, brown) differ from what GitHub's machines draw, on 2.31.512 too: remake with tools/weapons/camopics.mjs, or find why it varies. tests/howto.test.mjs now and then looks before the place pictures are drawn.
