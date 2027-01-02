#!/usr/bin/env python3
"""t.py [-w folder] name[:K=V;K=V] ...   runs tests (two browsers at once at most), each with the time it really needs (times.json, learnt as it goes), and prints only what matters."""
import sys
from concurrent.futures import ThreadPoolExecutor
from q import *
def say(r, pre='', n=8):
    print(f"{pre}{'ok  ' if r['ok'] else 'CUT ' if r['cut'] else 'FAIL'} {r['key']} ({r['secs']}s)" + (': ran out of MY time, not a failure' if r['cut'] else '' if r['ok'] or r['lines'] else ': ' + r.get('tail', '')))
    new, old = split(r['key'].split(' ')[0], r['lines'])
    for l in new[:n]: print('   - ' + cut(l, 230))
    if len(new) > n: print(f'   ({len(new) - n} more)')
    if old: print(f'   ({len(old)} known: the live game fails them too)')
if __name__ == '__main__':
    a = sys.argv[1:]; w = ROOT
    if a[:1] == ['-w']: w = os.path.abspath(a[1]); a = a[2:]
    if not a: sys.exit(__doc__)
    with ThreadPoolExecutor(3) as ex: R = list(ex.map(lambda s: test(s, w), a))
    for r in R: say(r)
    sys.exit(0 if all(r['ok'] for r in R) else 1)
