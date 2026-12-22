# Pictures for the home screen and lobby

Used by `js/lobbyui.js` and `css/lobby.css`; their sizes are in `js/lobbydata.js` (`M`). Everything here was drawn or
rendered from the game's own code and models. If you remake one, keep its size the same or change its entry in `M`.

| Files | What | Made from |
|---|---|---|
| `st_*`, `sk_*` | the four streets, upright, and their skies | `js/loadscene/*.js`, night colours |
| `wd_*` | the same streets, wide (1920 x 1200, sky cut out) | the same |
| `m_*` | a picture for each game, in the loading screen's style | `js/loadart.js` people in `js/loadscene` places |
| `p_*` | the squad, drawn, whole body | `js/loadart.js` people |
| `r_*` | Ronnie, drawn: standing, his three chewing frames, a blink | the same |
| `s_*` | the squad as their 3D models, standing | `assets/*.glb`, in the lobby's light |
| `x_*` | the same, turned all the way round: 16 pictures on one sheet (8 to a row) | the same |
| `t_*` | each person's four emotes, one small picture each | their own emotes |
| `e_<id>_<0-3>` | each emote, filmed: 8 pictures to a row, the time for each in `M` | their own emotes |
| `pubsign`, `chain2`, `rail`, `wall2`, `stage`, `podium`, `brush`, `chalk`, `cup1-3`, `set_bar` | the sign, chains, wallpaper, stand, brushed brass, blackboard, cups, the bar | drawn in code |

The people (`s_`, `x_`, `t_`, `e_`) are photographs of the models, so **when somebody's model or emotes change, remake theirs**:
`tools/home/film.mjs`, then `tools/home/pack.py` (how is at the top of each). The faces in the locker are `assets/portraits`.

`fonts/`: Archivo Black, Barlow (600, 700), Cabin Sketch (700) and Patrick Hand, latin letters only, all under the SIL Open
Font License 1.1 (free to use and pass on, not to be sold on their own; https://openfontlicense.org).
