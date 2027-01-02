#!/usr/bin/env python3
"""versus.py [-w folder] name[:K=V;K=V] ...   the same test on the live game and on this one, side by side: is it ours or was it there already? What live fails too is remembered (known.json), so nobody looks into it again."""
import sys
from concurrent.futures import ThreadPoolExecutor
from q import *
if __name__ == '__main__':
    a = sys.argv[1:]; w = ROOT
    if a[:1] == ['-w']: w = os.path.abspath(a[1]); a = a[2:]
    if not a: sys.exit(__doc__)
    L = livecopy(); v = ver(OL)
    for s in a:
        with ThreadPoolExecutor(2) as ex: x, y = ex.map(lambda d: test(s, d), (L, w))
        t = y['key'].split(' ')[0]; lx, ly = {norm(l): l for l in x['lines']}, {norm(l): l for l in y['lines']}; st = lambda r: 'passes' if r['ok'] else 'ran out of time' if r['cut'] else f"{len(r['lines'])} failures"
        new = [l for n, l in ly.items() if n not in lx]; both = [(lx[n], l) for n, l in ly.items() if n in lx]
        print(f"{y['key']}: live {st(x)} ({x['secs']}s), here {st(y)} ({y['secs']}s)" + ('' if new or x['cut'] or y['cut'] else ': NOTHING NEW HERE'))
        for l in new[:8]: print('   NEW  ' + cut(l, 230))
        if len(new) > 8: print(f'   ({len(new) - 8} more new)')
        for o, l in both:
            a1, b1 = [abs(float(k)) for k in re.findall(r'\d+(?:\.\d+)?', o)], [abs(float(k)) for k in re.findall(r'\d+(?:\.\d+)?', l)]
            if len(a1) == len(b1) and any(q > p * 1.3 + 1 for p, q in zip(a1, b1)): print('   WORSE? live: ' + cut(o, 150) + '\n           here: ' + cut(l, 150))
        gone = [l for n, l in lx.items() if n not in ly]
        if gone and not y['cut']: print(f'   {len(gone)} of live\'s are gone here')
        k = 0 if x['cut'] or y['cut'] else learn(t, [l for _, l in both], v)
        if both: print(f'   {len(both)} the same on live' + (f', {k} put in known.json' if k else ''))
