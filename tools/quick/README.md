# tools/quick: one command for what used to take several

Made 2 January 2027, when the owner asked for scripts to save on usage. Each prints only what matters, because whatever's printed is read again at every later step of a chat. Python scripts, run from anywhere: `python3 tools/quick/<name>`; no arguments prints how.

| Script | What it does in one go |
|---|---|
| `news.py` | What's live, what each computer has pushed and says, who's behind, GitHub's checks, new crashes: only what changed since last time |
| `watch.py` | Waits in the background and wakes you once, with that news, when something matters |
| `t.py` | Runs tests here, two browsers at most, each with the time it really needs; `-w <folder>` for another checkout |
| `versus.py` | The same test on the live game and on yours: is it ours, or was it there already? |
| `known.py` | The failures the live game has too, so nobody looks into them twice (new again after ten versions, or if they get half as bad again) |
| `need.py` | Which tests a change needs |
| `ci.py` | Starts tests on GitHub, a job each (`auto`: the ones it needs) |
| `fails.py` | A whole GitHub run: only the new failures |
| `look.py` | Finds something in the code and prints the piece round it, not the 8,000-character line |
| `diffs.py` | What a branch changes, word by word |
| `join.py` | Merges a computer's branch: stamps and easy clashes settled, real ones listed, stamped, linted, committed |
| `prep.py` | Everything before a release, as one commit. `--try` puts it all back |
| `golive.py` | Puts a release live, with the owner's words, then looks at the crashes |
| `crash.py` | Players' crash reports for a version, or about a word |
| `sheet.py` | Pictures side by side in one, with words |
| `film.py` | A film as one sheet of pictures, or made light enough to send |
| `guns.py` | Somebody's hands on each gun, as one sheet |
| `snap.mjs` | One picture of any place and mode on an upright phone |
| `weigh.py` | Models: size, triangles, bones, against the live ones |
| `newest.py` | Is anybody still using the old people? |
| `chat.py` | Another computer's chat, only who said what |
| `brief.py` | A new computer's first message, and it goes on the list `news.py` looks at |
| `asks.py` | What the owner's been asked, and what they've asked for that isn't live |
| `handover.py` | Writes `docs/wiki/now.md`, so a new chat carries on from one page |
| `usage.py` | Where this chat's usage goes |
| `hint.py` | The automatic reminder (owner's yes, 2 January): `.claude/settings.json` runs it before each command, and it says in one line which script does that job. Never stops a command; each line once an hour at most. A new script: add its line to `RULES` |

`q.py` is what they share; `computers.json`, `known.json` and `times.json` are theirs to keep. **The biggest saving is a shorter chat:** every step pays again for everything said before it. Over 150k (`usage.py` says), run `handover.py` and start the next big job in a new one.
