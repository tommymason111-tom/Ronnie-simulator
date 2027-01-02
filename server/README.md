# Multiplayer server (12 players a room)

`worker.js` is a Cloudflare Worker with one Durable Object per room (`Room`), using the WebSocket Hibernation API
(an idle room costs nothing). The game connects to `wss://<worker>/room/CODE?name=NAME&pid=DEVICE_ID`.

What the room does:
- up to **12 players**; the 13th is turned away ("room full")
- **saved player IDs**: each device keeps an ID (`rs_pid` in local storage). Leave and come back to the same room and
  you're the same player: same name, your progress (how big you got, what you ate) handed back. Kept until the host's
  game ends, or the room's been empty for 4 hours
- **host**: the first one in. If the host leaves, hosting passes to whoever joined next after them, and everyone's
  told. If the original host comes back they're a normal player; the current host can hand it back (a button in the
  room list)
- **grabs**: whoever grabs a thing owns it (their game runs its physics and tells everyone, 20 times a second); the
  next person to grab it takes over; if two grab at the same moment (within 150ms), the first to reach the room gets it
- answers pings (the FPS / PING display in the pause menu)
- passes everything else on (to everyone, or to one player for messages with `"to"`)

## Deploying (the 20-player server is a separate worker, so the live 6-player one keeps working)

Script name `ronnie-mp12` (the live one is `ronnie-mp`). In the Cloudflare dashboard: Workers & Pages → Create →
Worker → name it `ronnie-mp12` → Deploy → Edit code → paste `worker.js` → Deploy. Then Settings → Bindings → Add →
Durable Object: variable name `ROOMS`, class `Room` (the dashboard adds the SQLite migration for it).

Or with the API (metadata in `meta.json`):

    curl -X PUT "https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/workers/scripts/ronnie-mp12" \
      -H "Authorization: Bearer <TOKEN>" \
      -F "metadata=@meta.json;type=application/json" \
      -F "worker.js=@worker.js;type=application/javascript+module"

(After the first deploy, drop the `migrations` block from `meta.json` or bump its tag.)

## Testing it locally

`node dohost.mjs ./worker.js 8788` (a stand-in for Durable Objects on top of the `ws` package) runs this exact file;
open the game with `?relay=ws://localhost:8788`.

## Voices (`GET /tts?v=<character>&t=<text>`)

Reads a line out in a character's ElevenLabs voice (used for typed chat, and any line without a pre-made clip).
Needs a Worker secret `ELEVENLABS_KEY` (Cloudflare dashboard → Workers & Pages → the worker → Settings →
Variables and Secrets → Add → Secret) and the character's voice id in `VOICES` at the top of `worker.js`.
Each line is made once and then served from Cloudflare's cache; lines are cut at 160 characters and each person
can ask for 12 a minute.

## Friends and signing in (`POST /fr`)

Usernames, pictures, friend lists, requests, blocking, who's online, invites and notifications (`friendsApi()` in
`worker.js`, kept in one special Durable Object, `__friends__`; `js/friends.js` is the game's side).

**The username is all it takes** (the owner, 2026-12-24: it's a joke game; no PIN, no backup code). Typing a name that's there
already, on any device, signs it in as that person: friends, picture, stats, scores, trophies, camos. Whatever the case, spaces at
the ends ignored. Anybody who knows a name can play as it: that's the point, so nothing private is kept.
- Each device has a secret key (only its hash is kept: `k:<hash>` -> the account). Signing in by name (`name` with `nk`, a fresh
  key the game makes) points the NEW key at the account; a key in use is never pointed anywhere else, so old devices, old keys and
  `RSF-` backups open what they always did. `j:<hash>` is when a device signed in by name.
- A device that signed in by name less than a day ago can't change that name, and there's no way to delete an account, so nobody
  can be wiped by somebody typing their name.
- Two devices on one name at once: friends see the one that's most up to something, notifications and invites reach each of them,
  a game on each counts, and everything they do is added up (below).
- A game from before this (no `nk`, no `in`) still hears "that name is taken". The heartbeat says `in: 1`: until it does, the game
  keeps its scores by device, as before.
- 30 sign-ins an hour from one device, 60 from one address.

A new name: 3-16 letters/numbers/_, a basic rude-word list, changeable once a day. Pictures: a squad face, or an uploaded photo
(webp/jpeg checked by its first bytes, 20KB at most, 6 an hour) stored in the Durable Object. Presence is a heartbeat every 15s
while the game is open (online = heard from in the last 45s). Only friends see your status; invites only go to friends who are
online, once per 30s each; someone you blocked can't find, ask or invite you; every address and player is rate-limited and bodies
are capped (1.5KB, 4KB for the trophies, 30KB for a photo). Tests: `tests/friends.test.mjs`, `tests/username.test.mjs`.

**The 5-A-SIDE kit (deployed 2026-12-28, 10:55 UTC):** `{ a: 'kit', kit?, at? }` keeps your team's kit with your username: seven small values, checked, the newest change kept and
sent back, 60 an hour. The heartbeat says `kit: 1`; until it does the game keeps the kit on the phone only and never asks (`js/fives/teamkit.js` `sync`). Tests: `tests/friends.test.mjs`.

## Mode locks (`/locks`)

`GET /locks` returns `{"locked":[...]}`, the games locked for everyone (the game's `js/menu.js` `RSLocks` reads it, and falls
back to `modelocks.json` in the repo while this isn't deployed). `POST /locks` with `{"locked":[...],"key":"..."}` sets it
(developer mode's MODE LOCKS page). Needs a Worker secret `DEV_LOCK_KEY` (set as for `ELEVENLABS_KEY` above); with no secret
set nobody can change the list. Kept in one Durable Object (`__locks__`); no new bindings.

## Trophies and gun camos (`/fr` action `rec`)

One small record per USERNAME (`r:<friends id>`, under 3KB): the numbers the trophies and the gun camos are earned with, and the
camo on each gun (`js/progress.js`). A device sends what's been done since it last said, as a numbered batch
(`{a:'rec', k, d: this visit's word, q: 1, 2, 3..., n, g, w, wt}`, at most every 45 seconds), it's added on, and the lot comes
back: two phones on one name add up, and a batch that comes twice counts once. Unlocks are never sent: they're worked out from the
numbers. `recIn` takes a number only if it's a known one, whole, under its top, no faster than anybody could play (`REC`,
`GUN_HOUR`), and a gun's agree with each other; one that fails isn't added and is named in `no` (the game keeps it for next time).
30 saves in 15 minutes per device. The heartbeat says `rec: 1`: until then the game keeps to the copy on the device and never
asks. Tested locally: `tests/trophies.test.mjs` (`TR=server`), `tests/username.test.mjs`.

## The score boards by username (`/lb`, `/rank`)

With a username you're on the boards by your account (its id in small letters, as the `pid`), so it's one row on every device. The
rows a device had come over once (`/lb` `{ move: 1, pid: <account>, was: <device>, n }`): moved if that row has the account's own
name on it, copied if its name is nobody's, left alone if it's somebody else's (the boards' room asks the friends' room whose a
name is, on an inside path, `/who-is`, no request from outside reaches). Nothing changes for a device without a username.

## Player stats (`/fr` actions `board` and `stats`; written 2026-12-13)

Lifetime stats per USERNAME (the friends account, so a rename keeps them; usernames are unique), from real games in a room
only. The host's game sends `{"t":"stats", m, mode, rows}` over the room's own connection at a game's end (`js/stats.js`);
`Room.stats` takes it only from the host, only about players in the room right now (two at least), cuts every number to
what one game can hold (`STAT_CAP`), once a game (45 s) per room, and never passes it on. It hands it to the friends room on
an internal path (`/stats-in`, which no outside request reaches), where `statsIn` counts a player only if their own game,
signed in with their key, says it's in that room now (the friends heartbeat's room code, under 45 s old, and its device pid
is the one in the room) and they have a username; 45 s apart on each device and 60 games a day at most each. Kept as `s:<id>` in `__friends__`. `board` gives the top 20 of a board (`STAT_BOARDS`) and your place
(ties share it); `stats` gives anyone's page (by `id` or `u`, yours with neither); 40 a minute per player. No streaks, no
rewards (the owner). The game only sends when the room's welcome has `stats: 1`, so nothing is sent before this is live,
and the PLAYER STATS page says "not switched on yet". Tested locally: `tests/stats.test.mjs` (and the room-server tests).

## DEPLOYED 2026-12-28, 15:31 UTC: GUN GAME's numbers and boards (the owner: "yes update gun game", 2026-12-28)

What ran before was the repo's copy at d89471178 byte for byte, and what runs now is this folder's `worker.js` byte for byte. Same bindings and keys, no migration, nobody on in the forty minutes before. Checked after: `/`, `/locks`, `/crashes`, and `/fr`'s boards (`gg_w`, `gg_k`, `gg_bt` answer, a made-up one is refused). For a few seconds after it goes up the friends room still answers as the old one: ask again before worrying.
- `welcome` says `gungame: 1` and `/fr`'s heartbeat `rec: 4` (it was 3). The game sends nothing for GUN GAME to a server that doesn't say so (`js/progress.js` `SINCE`); live's 2.31.536 only looks for `rec` being there at all
- match results for `gungame`, capped a match; four numbers in each player's own record (`ggp ggw ggs ggb`); three boards, `gg_w`, `gg_k`, `gg_bt`
**Rollback:** the same upload with `git show d89471178:server/worker.js`.

## DEPLOYED 2026-12-28, 10:55 UTC: the 5-A-SIDE kit kept with the username (the owner said "Yes", 2026-12-28)

What ran before was the repo's copy at 6d0da0046 byte for byte, and what runs now is this folder's `worker.js` byte for byte. Same bindings and keys, no migration, nobody on in the half hour before. Checked after: `/`, `/fr` (`a: 'kit'` answers, rubbish is refused), two boards, `/locks`, `/crashes`.
One new request, `/fr` `{a: 'kit', kit?, at?}` (60 an hour a player; the newest change is kept, in the player's own record), and the heartbeat says `kit: 1`. Older games ask for neither.
**Rollback:** the same upload with `git show 6d0da0046:server/worker.js`.

## DEPLOYED 2026-12-28, 05:16 UTC: ROCKET LEAGUE's numbers and boards, and matches played on your own (the owner said "Yes", 2026-12-28)

What ran before was the repo's copy at b9eb221c1 byte for byte, and what runs now is this folder's `worker.js` byte for byte. Same bindings and keys, no migration, nobody on in the half hour before. Checked after: `/`, `/fr` (`rec: 3`), `/locks`, `/crashes`, and all five new boards and 5-a-side's answer.
**Rollback:** the same upload with `git show b9eb221c1:server/worker.js`.

What changes in `worker.js`, and nothing else does:
- a room's `welcome` says `salad: 1`; `/fr`'s heartbeat says `rec: 3` (it was 2). Older games read neither, or read 3 as "at least 2"
- `STAT_CAP` takes `salad` from a room's host, cut to a match's most, by the same checks as every other game
- `REC` takes nine more numbers in each player's own record (`sbp sbw sbg sba sbs sbd sbv sbb sbq`), at the same kind of speed limit
- five boards more: `sb_w`, `sb_gl`, `sb_sv`, `sb_dm`, `sb_b`
- **`OWN`: 5-A-SIDE's and ROCKET LEAGUE's matches played alone count.** No new request: the server follows the player's own record (`r:<id>`, signed in, each batch counted once), and what's shown
  is the higher of that and what rooms have said, so a match both of them saw is one match. 40 matches a day for each game, one every 90 s at the fastest, no more wins than matches, a most per match for the rest (`OWN_CAP`).
  5-a-side played alone before this comes over by itself, once, because those matches are in the record already. ALL GAMES' wins go up with it

**What's stored:** `s:<id>` gets one more part, `o` (under 900 bytes for the lot), beside `m`, which is never rewritten; `r:<id>` gets the nine numbers. Nothing's converted or deleted, no new bindings, no migration.
**Going back:** the same upload with the file as it is live now. Tried here, new to old to new over the same storage: the old one ignores `o`, keeps it and the nine numbers when it writes, and its boards are what they were.
**What it can't stop:** somebody who takes the game apart can claim 40 believable matches a day for their own name. Nobody else was there to say otherwise. They can't touch anybody else's.
Checked here only: `STATS_ONLY=server,own node run.mjs stats`, `TR=server node run.mjs trophies`, `node run.mjs server`.

## DEPLOYED 2026-12-24, 19:21 UTC: 5-a-side's numbers and boards (the owner said "Update whatever is needed", 2026-12-24)

`worker.js` as it is here (115433f6): eight lines more than the 11:25 one. `welcome` says `fives: 1`, `/fr`'s heartbeat `rec: 2`; match results for
`fives` are taken (capped a match) and six numbers of it in each player's own record; three boards, `fv_w`, `fv_gl`, `fv_mg`. Same bindings and keys, no
migration, nobody was in a room. Checked after: what runs is this file byte for byte, `/`, `/fr`, `/lb`, `/locks`, `/crashes` and the three boards answer.
**Rollback:** the same upload with `git show 90e66119:server/worker.js`.

## DEPLOYED 2026-12-24, 11:25 UTC: signing in by username, trophies and camos, player stats (the owner said yes, 2026-12-24)

Everything in this folder's `worker.js`, in one go: the three sections above were never live. **No new bindings, no new secrets,
no migration**: it's the same `Room` class and the same `ROOMS` binding. New kinds of key turn up in the Durable Objects' storage as
they're used (`r:<id>`, `s:<id>`, `j:<hash>` in `__friends__`; account-named rows in `__leaderboard__`'s boards); nothing that's there is
rewritten or needs converting. Rooms in play drop their connections for a second or two as the new code starts, and the games
reconnect on their own, so a quiet moment is best.

1. Check it: `cd tests && TR=server node run.mjs trophies && UN=server node run.mjs username && FR_ONLY=server node run.mjs friends && STATS_ONLY=server node run.mjs stats && node run.mjs server`
2. From `server/` (`<TOKEN>` needs Workers Scripts: Edit; `keep_bindings` keeps CRASH_KEY, ELEVENLABS_KEY and DEV_LOCK_KEY; no `migrations` block):

       printf '%s' '{"main_module":"worker.js","compatibility_date":"2025-09-01","bindings":[{"type":"durable_object_namespace","name":"ROOMS","class_name":"Room"}],"keep_bindings":["secret_text"]}' > /tmp/meta-deploy.json
       curl -X PUT "https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/workers/scripts/ronnie-mp12" \
         -H "Authorization: Bearer <TOKEN>" \
         -F "metadata=@/tmp/meta-deploy.json;type=application/json" \
         -F "worker.js=@worker.js;type=application/javascript+module"

3. See that it's up: `curl https://ronnie-mp12.ronnie-sim.workers.dev/` says "multiplayer: OK (up to 20 players a room)", and
   `curl -X POST https://ronnie-mp12.ronnie-sim.workers.dev/fr -d '{"a":"hb","k":"deploycheckdeploycheck01"}'` has `"rec":1,"in":1` in it (that makes
   one account with no name, which nobody sees). Then `/crashes` a few minutes later.
4. The order doesn't matter: the game that's live now works with this server (it says "taken", as it does), and the new game works
   with the server that's live now (it says "taken" too, and keeps everything on the phone till this is up). Both were tested.

**Rollback:** upload what's live now the same way: `git show 74a54e92:server/worker.js`, the crash page's header line (2026-12-22) and `'joe'` in
`FACES` (2026-12-23). Devices that signed in by name stay signed in (their keys are ordinary keys); records and stats stay in
storage, unused, and phones keep what they've done since till it's back.

## Deployed 2026-12-23 (owner's go): Joe's face is allowed as a profile picture

What ran before (below) plus `'joe'` in `FACES`, one word. PLAYER STATS is still NOT deployed. To deploy again without the stats:
`git show 74a54e92:server/worker.js`, the crash page's header line, and `'joe'`. Rollback: the same without `'joe'`.

## Deployed 2026-12-22 (owner's go): the crash page takes its key in a header

`GET /crashes` opens with `?k=<CRASH_KEY>` or the header `x-crash-key: <CRASH_KEY>`, so the key can be a network secret of
the cloud environment (added to requests on the way out, never seen in a session). `&json=1` / `?json=1` gives the data.
What runs is the 2026-12-07 code plus that ONE line, not this folder's `worker.js`: PLAYER STATS is still NOT deployed (needs
its own OK). Rollback: `git show 74a54e92:server/worker.js`. To deploy again without the stats, start from that and add the line.

## Deployed 2026-12-07 (owner's go)

The hardening (branch `claude/mpqa-server`) plus: **20 players a room**, silent connections dropped after **60 s** (not 30, so a slow phone's level build is never mistaken for a dead connection), rooms placed in Western Europe (`locationHint: 'weur'`, every player is in the UK), the ranked leaderboard takes up to 20 rows, and `GET/POST /locks` (Worker secret `DEV_LOCK_KEY`, set). Deployed with `meta.json` minus its `migrations` block plus `"keep_bindings":["secret_text"]`, so the CRASH_KEY and ELEVENLABS_KEY secrets stay. Rollback: the previous deployed code is in git at `git show 2f1dcb88:server/worker.js` (the live branch before this deploy) — upload it the same way.
