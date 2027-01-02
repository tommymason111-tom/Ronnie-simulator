#!/usr/bin/env python3
"""brief.py "NAME" claude/<branch> "<the goal, in the owner's words>" ["page to read"]   a new computer's first message (docs/modes/COMPUTERS.md has the rules every one gets, so they're never typed again), and it's put on the list news.py and watch.py look at."""
import sys
from q import *
if len(sys.argv) < 4: sys.exit(__doc__)
n, b, goal = sys.argv[1:4]; slug = b.split('/')[-1]; note = f'docs/{slug}/READY.md'; C = computers(True); C[n] = {'branch': b, 'note': note}; save(os.path.join(HERE, 'computers.json'), C)
print(f"You're {n}, one of the owner's computers on Ronnie Simulator. Read docs/modes/COMPUTERS.md first: it's the rules, and how you report. Your branch: {b}, started from the live one ({LIVE}). Your notes: {note}." + (f' Read: {sys.argv[4]}.' if len(sys.argv) > 4 else '') + f"\n\nWhat they want, in their words: {goal}\n\nNothing goes live without their yes in words.")
