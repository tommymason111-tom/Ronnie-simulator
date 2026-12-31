# Pictures for the home screen and lobby

Used by `js/lobbyui.js` and `css/lobby.css`. Everything here was drawn or
rendered from the game's own code and models. If you remake one, keep its size the same.

| Files | What | Made from |
|---|---|---|
| `st_*`, `sk_*` | the four streets, upright, and their skies | `js/loadscene/*.js`, night colours |
| `wd_*` | the same streets, wide (1920 x 1200, sky cut out) | the same |
| `tn_*` | the four places, little (360 x 244), for the town map | `python3 tools/home/town.py` |
| `hi_*`, `hw_*` | the four places from higher up, for more than four in the lobby: upright (1170 x 2532) and wide (1920 x 1200), sky cut out, over the same `sk_*`. The camera, and where the ground is at every distance: `tools/home/high.json` | `tools/home/high.mjs` (`js/loadscene/high.js`) |
| `st_cage`, `wd_cage`, `hi_cage`, `hw_cage`, `sk_cage`, `tn_cage`, `m_fives` | the same for THE CAGE (5-A-SIDE), and the game's card | `node tools/home/cage.mjs` (drawn there, to the same camera; the squad from `tools/loadcast`) |
| `m_gungame` | GUN GAME's (SCORES) | `node tools/home/gungame.mjs` |
| `m_*` | a picture for each game, in the loading screen's style | `js/loadart.js` people in `js/loadscene` places |
| `p_*` | the squad, drawn, whole body. **Not used any more** (nobody's a drawing in the lobby since the 3D models): nothing loads them | `js/loadart.js` people |
| `r_*` | Ronnie, drawn: standing, his three chewing frames, a blink. **Not used any more** either | the same |
| `s_*` | the squad as their 3D models, standing (shown till the live model, `js/lobby3d.js`, is ready, and on the profile page) | `assets/*.glb`, in the lobby's light |
| `plates` | the lobby's plates (yours, a mate's, one waiting, a mate's from higher up; 640 x 216 each), up till the 3D ones (`js/lobbyplate.js`) are | `node tools/home/plates.mjs`, then packed again (its header says how) |
| `t_*` | each person's four emotes, one small picture each | their own emotes |
| `pubsign`, `chain2`, `rail`, `wall2`, `stage`, `podium`, `brush`, `chalk`, `cup1-3`, `set_bar` | the sign, chains, wallpaper, stand, brushed brass, blackboard, cups, the bar | drawn in code |

The people in the lobby and the locker are live 3D models. Their pictures here (`s_`, `t_`) are photographs of the models, so **when somebody's model or emotes change, remake theirs**:
`tools/home/film.mjs`, then `tools/home/pack.py` (how is at the top of each). The faces in the locker are `assets/portraits/wide`.

`fonts/`: Archivo Black, Barlow (300, 600, 700), Cabin Sketch (700) and Patrick Hand, latin letters only, all under the SIL Open
Font License 1.1 (free to use and pass on, not to be sold on their own; https://openfontlicense.org).
