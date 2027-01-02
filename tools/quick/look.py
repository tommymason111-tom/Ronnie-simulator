#!/usr/bin/env python3
"""look.py "<words or pattern>" [file ...] [-c 160] [-n 12] [-r ref]   finds it in the code and prints only the piece round each match (lines here run to 8,000 characters). No files: js, tools, tests. -r: in that commit or branch."""
import argparse, re
from q import *
a = argparse.ArgumentParser(); a.add_argument('pat'); a.add_argument('files', nargs='*'); a.add_argument('-c', type=int, default=160); a.add_argument('-n', type=int, default=12); a.add_argument('-r', default=''); a = a.parse_args()
o = run(['git', 'grep', '-n', '-I', '-E', a.pat] + ([a.r] if a.r else []) + ['--'] + (a.files or ['js', 'tools', 'tests', 'css', ':!js/updates.js', ':!js/howto.js', ':!tools/quick']))[1]
rx = re.compile(a.pat); N = 0
for l in o.split('\n'):
    if not l: continue
    f, n, t = (l[len(a.r) + 1:] if a.r else l).split(':', 2); end = -1
    for m in rx.finditer(t):
        if m.start() < end: continue
        N += 1; s, end = max(0, m.start() - a.c // 2), m.end() + a.c
        if N <= a.n: print(f"{f}:{n}{'@' + str(m.start()) if len(t) > 400 else ''}: {'…' if s else ''}{t[s:end].strip()}{'…' if end < len(t) else ''}")
print(f'({N - a.n} more: -n {N})' if N > a.n else '' if N else 'nothing', end='\n' if N > a.n or not N else '')
