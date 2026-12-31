# The menus page

Every menu and in-game screen as a picture, by mode, with new versions beside it: the owner ticks, picks and comments. `page.html` is the page (its list `G` is one line a screen: id, name, what looks cheap, the versions drafted); it's put up as `index.html` beside `img/<id>.webp`. The link and what's been asked: `docs/wiki/decisions.md` (28 December).

Pictures, 390x844 at double sharpness, into `OUT` (one at a time, about a minute each; from `tests/`, where the libraries are):

    export OUT=/tmp/menus; mkdir -p $OUT
    node ../tools/menus/shot_lobby.mjs;  node ../tools/menus/shot_lobby2.mjs l;  node ../tools/menus/shot_lobby2.mjs s
    node ../tools/menus/shot_room.mjs room;  node ../tools/menus/shot_room.mjs tr      # (tr: trolley racing's results)
    node ../tools/menus/shot_game.mjs a;  node ../tools/menus/shot_game.mjs b      # (a: paused, receipt  b: the gun shop)
    node ../tools/menus/shot_match.mjs fv      # (sb, tr)
    node ../tools/menus/shot_play.mjs pub/classic,shop/sweep 6000      # (any place/mode; Eat-Off, Prop Hunt and Imposter need a room of players, on your own they turn into The Whole Squad)
    node ../tools/menus/shot_clean.mjs classic;  node ../tools/menus/drafts.mjs      # (the new versions, drawn over a clean picture of the pub)
    python3 ../tools/menus/pack.py $OUT      # (img/*.webp, and says what's missing)

## The drafts (`drafts/`)

`node draw.mjs m1|m2|m3|m4 [ids]` draws each screen five ways, side by side at twice size (m1 lobby and locker, m2 in every game, m3 KICK ABOUT, ROCKET LEAGUE and trolleys, m4 pop-ups). `lib.mjs` has the pieces, taken from `css/lobby.css`; `pops.mjs` and `match.mjs` photograph how each looks in the game now. They were made in a scratch folder: set the paths at the top of each before running them again. Pictures aren't kept here, only on the page.

**Round two** (29 December: `m5.mjs`): the "someone attacks" card, five for each person from their own attack (`at_<person>`, `at_ian2` is his fishing rod), and S&D's score (`sndscore`). In order: `m5_now.mjs tommy:trip,noah:tackle` photographs today's card and the same view with nothing on it, `m5_film.mjs` films the emote that goes with each attack, `m5_cut.py` cuts them out as stickers, `draw.mjs m5` draws, `m5_out.py` writes the page's three pictures a row.

The page itself is `page.html` with `img/<id>.webp` (now), `img/s_<id>.webp` (the five drafts, big view) and `img/t_<id>.webp` (all six small, the list). `page_test.cjs` checks it at four sizes (`PAGE=folder node page_test.cjs ph|pc|sm|tb`), and that a phone never holds more than 90 MB of pictures.
