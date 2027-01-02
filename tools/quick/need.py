#!/usr/bin/env python3
"""need.py [ref] [-n 14]   which tests a change needs: the ones that name the files it touches (against the live game), most to the point first. Nothing else has to run."""
import glob, sys
from q import *
def need(ref='HEAD', n=14):
    F = [f for f in git('diff', '--name-only', OL + '...' + ref, '--', 'js', 'css', 'server', 'tests').split('\n') if f and not f.endswith(('updates.js', 'menu.js', 'readylist.js'))]; S = {}
    for t in glob.glob(ROOT + '/tests/*.test.mjs'):
        k = os.path.basename(t)[:-9]; s = open(t, encoding='utf8').read(); c = sum((4 if f in s[:1500] else 2 if f in s else 0) + (1 if '/' + os.path.basename(f) in s else 0) for f in F if f.startswith(('js', 'css', 'server'))) + (9 if f'tests/{k}.test.mjs' in F else 0)
        if c: S[k] = c
    return F, sorted(S, key=lambda k: -S[k])[:n]
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('-')]; n = int(sys.argv[sys.argv.index('-n') + 1]) if '-n' in sys.argv else 14; a = [x for x in a if x != str(n)]; fetch(); F, T = need(a[0] if a else 'HEAD', n); print(f"{len(F)} files changed. lint {' '.join(T)}")
