#!/usr/bin/env python3
"""diffs.py <ref> [<ref2>] [-f path] [-n 30]   what a branch really changes: the files, then only the words that changed in each long line. Version stamps left out. One ref: what it's done since it left the live game."""
import argparse, difflib, re
from q import *
a = argparse.ArgumentParser(); a.add_argument('a'); a.add_argument('b', nargs='?'); a.add_argument('-f', nargs='*', default=[]); a.add_argument('-n', type=int, default=30); a.add_argument('-c', type=int, default=60); a = a.parse_args(); fetch()
fix = lambda r: r if not run(['git', 'rev-parse', '-q', '--verify', r + '^{commit}'])[0] else 'origin/claude/' + r.replace('origin/', '').replace('claude/', '')
A, B = (fix(a.a), fix(a.b)) if a.b else (git('merge-base', OL, fix(a.a)), fix(a.a)); SK = [':!index.html', ':!version.json', ':!js/updates.js']
st = [x.split('\t') for x in git('diff', '--numstat', A, B, '--', *(a.f or ['.']), *SK).split('\n') if x]; code = [x for x in st if re.search(r'\.(m?js|py|css|html|sh)$', x[2])]; rest = [x for x in st if x not in code]
print(f"{A[:9]}..{B}: {len(st)} files. Code: " + ', '.join(f"{x[2]} +{x[0]} -{x[1]}" for x in code[:14]) + (f' and {len(code) - 14} more' if len(code) > 14 else '')); d = {}
for x in rest: k = os.path.dirname(x[2]); d[k] = d.get(k, 0) + 1
if d: print('Other: ' + ', '.join(f'{k or "."} {v}' for k, v in list(d.items())[:10]))
n = 0; W = lambda s: re.findall(r'\w+|\s+|[^\w\s]', s)
for x in code:
    h = git('diff', '-U0', A, B, '--', x[2]).split('\n')[4:]; old, new = [], []
    def flush():
        global n
        for i in range(max(len(old), len(new))):
            o, w = (old[i:i + 1] or [''])[0], (new[i:i + 1] or [''])[0]; n += 1
            if n > a.n: continue
            if not o or not w or len(o) + len(w) > 40000: print(f"  {x[2]}: {'+' if w else '-'} {cut(w or o, a.c * 4)}"); continue
            p, q_ = W(o), W(w); out = []
            for t, i1, i2, j1, j2 in difflib.SequenceMatcher(None, p, q_, autojunk=False).get_opcodes():
                if t != 'equal': out.append(f"{''.join(q_[max(0, j1 - 8):j1])}[-{cut(''.join(p[i1:i2]), a.c)}-][+{cut(''.join(q_[j1:j2]), a.c * 2)}+]")
            print(f'  {x[2]}: ' + cut(' … '.join(out[:5]), a.c * 9))
        old.clear(); new.clear()
    for l in h:
        if l.startswith('@@'): flush()
        elif l.startswith('-'): old.append(l[1:])
        elif l.startswith('+'): new.append(l[1:])
    flush()
if n > a.n: print(f'({n - a.n} more changed lines: -n {n}, or -f <file>)')
