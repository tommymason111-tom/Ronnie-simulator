#!/usr/bin/env python3
"""watch.py [minutes]   run it in the background: it says nothing until there's something worth a look (live moved, a computer's note changed, one caught up with live, a GitHub run finished), then prints the news itself, so being woken costs one step and not four."""
import sys, time
from q import *
import news
def sig(): n = news.look(); return [n['live'], n['note'], n['v'], {b: s for b, s in news.checks().items() if s.startswith('completed')}]
end = time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 115); a = sig()
while time.time() < end:
    time.sleep(120); b = sig()
    if b != a and b[0] != '?' and all(b[2].values()): break
else: print('nothing in all that time')
sys.argv = sys.argv[:1]; news.main()
