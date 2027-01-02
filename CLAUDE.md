# Ronnie Simulator: start here

**This branch (`main`) isn't the game.** It only holds 3D models the owner uploaded. The live game, its rules and its scripts are on **`claude/ronnie-webxr-quest-x7q4x5`**.

Before anything else, if you're on `main` or a branch made from it, move onto the live game:

1. `git fetch origin claude/ronnie-webxr-quest-x7q4x5`
2. `git checkout -B <the branch you were given, or a new claude/ one> FETCH_HEAD`
3. Read `CLAUDE.md` there and follow it: it replaces this page. Then `docs/wiki/now.md` (where things are up to) and `tools/quick/README.md` (scripts to use instead of doing jobs by hand), if they're there.

- Never merge `main` into the game, and never build or test anything from `main`.
- Already made changes here? Keep them: commit them first, then bring just those over.
- Nothing goes live without the owner's yes.
