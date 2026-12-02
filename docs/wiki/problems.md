# Recurring problems (dated)

- 2026-12-01 to 12-03: too many agents at once (up to 11) ran the test machine out of memory: tests crashed/timed out and were rerun; the usage limit hit mid-work three times. Fix: max 3 agents (CLAUDE.md "Working cheaply").
- 2026-12-03: test timeouts under load look like failures (eatsounds page.goto 30s, impeject Quest film 20s): rerun alone before believing them.
- 2026-12-03: merging an agent's branch conflicts on index.html's ?v= stamps: keep the live side, then run tools/stamp.py.
- 2026-12-03: the sandbox's proxy blocks most websites (CC0 sound sites, openskills.app until allowed): ask for a host only when a task needs it.
