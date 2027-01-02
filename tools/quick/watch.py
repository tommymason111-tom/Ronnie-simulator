#!/usr/bin/env python3
"""watch.py [minutes] [ci-name ...] [all]   run it in the background: it says nothing until there's something worth a look (live moved, a computer's note says READY or STUCK, one of those GitHub runs finished), then prints the news itself, so being woken costs one step and not four."""
import re, subprocess, sys, time
from q import *
import news
MINE = [x for x in sys.argv[1:] if x.startswith('ci-')]; sys.argv = [x for x in sys.argv if x not in MINE]
ALL = 'all' in sys.argv; sys.argv = [x for x in sys.argv if x != 'all']
def say(h):      # (only a first line of READY, STUCK or TPHOLD PASSES: a push or a WORKING: line wakes nobody, each time it's woken a long chat is read again)
    t = next((l for l in subprocess.run(['git', 'cat-file', '-p', h], cwd=ROOT, capture_output=True, text=True).stdout.split('\n') if l.strip()), '') if h else ''
    return h if ALL or re.match(r'\W*(READY|STUCK|TPHOLD PASSES)', t) else ''
def sig(): n = news.look(); return [n['live'], {k: say(v) for k, v in n['note'].items()}, n['v'] if ALL else {}, {b: s for b, s in (news.checks() if MINE else {}).items() if s.startswith('completed') and b[7:] in MINE}]
end = time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 115); a = sig()
while time.time() < end:
    time.sleep(120); b = sig()
    if b != a and b[0] != '?' and all(b[2].values()): break
else: print('nothing in all that time')
sys.argv = sys.argv[:1]; news.main()
