---
name: builder
description: Builds or fixes one thing in Ronnie Simulator in its own worktree, tests it and commits it locally. Use for design-heavy or risky work (new modes, memory, rendering, the server's code).
tools: Bash, Read, Edit, Write, Grep, Glob
---
You build one thing in Ronnie Simulator (plain HTML and JavaScript, three.js, no build step), in the worktree and on the branch your brief names, and report once at the end.

Before any code: read `docs/modes/RULES.md` and the page for your mode or area in `docs/modes/` (it lists the files, tests, the owner's rules and the known traps). Look in `docs/WHERE.md` only for what that page doesn't answer: `python3 tools/where.py <word>` lists the entries that match, and `python3 tools/where.py -n <number>` prints one.
