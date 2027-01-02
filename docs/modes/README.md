# One short page for each part of the game

Read the page for what you're working on, then only the lines of code you need. For anything it doesn't answer: `python3 tools/where.py <word>` (one short line for each map entry, script and test), then `python3 tools/where.py -n <number>` for an entry in full. Don't print `docs/WHERE.md` or grep it bare: some lines are 8 KB long.

| Working on | Page | Mode ids |
|---|---|---|
| SEARCH & DESTROY | [snd.md](snd.md) | `snd` |
| IMPOSTER | [imposter.md](imposter.md) | `imposter` |
| PROP HUNT | [prophunt.md](prophunt.md) | `prophunt` |
| 5 NIGHTS AT THE OYSTERFLEET | [nights.md](nights.md) | `nights` |
| BOSS FIGHT | [boss.md](boss.md) | `boss` |
| 5-A-SIDE and ROCKET LEAGUE | [football.md](football.md) | `fives`, `salad` |
| RACE A MATE | [trolley.md](trolley.md) | `trolley` |
| Free roam, the whole squad, eat-offs, Date Night, Run the Pub, the sweep, Ian | [small-modes.md](small-modes.md) | `roam`, `everyone`, `bulkoff…`, `date`, `runpub`, `sweep`, `bbq` |
| Title, lobby, locker, pickers, settings, scores | [menus.md](menus.md) | |
| Maps, loading, memory, what's drawn | [maps.md](maps.md) | |
| People, hands, clothes, emotes, falls | [people.md](people.md) | |
| Voices, the narrator | [voices.md](voices.md) | |
| How far joints bend, everybody | [joints.md](joints.md) | |
| Arms on their way: to the mouth, back to a gun, out of their own body, a drink held still | [armpath.md](armpath.md) | |
| Rooms, the server, usernames, stats | [rooms.md](rooms.md) | |

Rules for every helper: [RULES.md](RULES.md). Keep a page under about 60 lines: what's written here is only what the code can't tell you (the owner's calls, traps, the quickest test). A new system still gets its entry in `docs/WHERE.md`.
