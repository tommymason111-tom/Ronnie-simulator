#!/usr/bin/env python3
"""watch.py [minutes] [ci-name ...]   run it in the background: it says nothing until there's something worth a look (live moved, a computer's note changed, one caught up with live, one of those GitHub runs finished), then prints the news itself, so being woken costs one step and not four."""
import sys, time
from q import *
import news
MINE = [x for x in sys.argv[1:] if x.startswith('ci-')]; sys.argv = [x for x in sys.argv if x not in MINE]
def sig(): n = news.look(); return [n['live'], n['note'], n['v'], {b: s for b, s in (news.checks() if MINE else {}).items() if s.startswith('completed') and b[7:] in MINE}]
end = time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 115); a = sig()
while time.time() < end:
    time.sleep(120); b = sig()
    if b != a and b[0] != '?' and all(b[2].values()): break
else: print('nothing in all that time')
sys.argv = sys.argv[:1]; news.main()
