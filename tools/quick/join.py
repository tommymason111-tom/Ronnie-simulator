#!/usr/bin/env python3
"""join.py <branch> [--look] [--push]   puts a computer's branch into this checkout: version stamps settled by themselves, clashes inside one long line settled word by word, and only the real ones left for a person. Then stamp, lint and commit. --look: only say what would clash."""
import re, sys
from q import *
a = [x for x in sys.argv[1:] if x[0] != '-']; look = '--look' in sys.argv
if not a: sys.exit(__doc__)
fetch(); b = 'origin/claude/' + a[0].replace('origin/', '').replace('claude/', ''); head, base = must('git', 'rev-parse', 'HEAD'), must('git', 'merge-base', 'HEAD', b); cnt = git('rev-list', '--count', 'HEAD..' + b)
if cnt == '0': sys.exit(f'{b}: all in here already')
c, o, _ = run(['git', 'merge-tree', '--write-tree', '--name-only', '--no-messages', 'HEAD', b]); F = o.strip().split('\n')[1:] if c else []; bare = lambda s: re.sub(r'\?v=[\w.-]+|"v":\s*"[^"]*"|GAME_(BUILD|VERSION) = \'[^\']*\'|window\.\w+_V = [^;]*;', '', s)
def settle(f):
    """(how, text or None): what to put, or None if a person has to"""
    A, B, C = [run(['git', 'show', f'{r}:{f}'])[1] for r in (base, head, b)]
    if f == 'version.json' or bare(B) == bare(C) or bare(C) == bare(A): return 'ours (stamps only)', B
    if bare(B) == bare(A): return 'theirs (ours was stamps only)', C
    if f.startswith('tools/quick/'): return 'ours (the scripts are kept here)', B      # (a computer's own copy of them is an older one, and added on both sides there's nothing to merge them from)
    if not f.endswith(('.js', '.mjs', '.html', '.css', '.py', '.md', '.json')): return 'NEEDS A LOOK: not text', None
    w = os.path.join(TMP, 'join_' + os.path.basename(f))
    if f == 'index.html':      # (everybody's version made ours first: 437 lines differ by nothing else)
        v = ver(head); P = []; same = lambda t: re.sub(r'\?v=2\.\d+\.\d+', '?v=' + v, t)
        for n, t in (('o', B), ('b', A), ('t', C)): P.append(f'{w}.{n}'); open(P[-1], 'w', encoding='utf8').write(same(t))
        k, t, _ = run(['git', 'merge-file', '-p', *P]); open(w, 'w', encoding='utf8').write(t); return ('line by line', t) if not k else (f'NEEDS A LOOK: {k} real clashes ({w})', None)
    run(['python3', 'tools/release/wordmerge.py', base, head, b, f, w]); t = open(w, encoding='utf8').read(); n = t.count('<<<<<<<'); return ('word by word', t) if not n else (f'NEEDS A LOOK: {n} real clashes ({w})', None)
R = {f: settle(f) for f in F}; left = [f for f, (h, t) in R.items() if t is None]; print(f"{b} ({git('rev-parse', '--short', b)}): {cnt} commits, {len(F)} files clash" + ''.join(f'\n   {f}: {h}' for f, (h, _) in R.items()))
if look: sys.exit(1 if left else 0)
if git('status', '--porcelain', '--untracked-files=no'): sys.exit('STOPPED: this checkout has changes of its own')
run(['git', 'merge', '--no-commit', '--no-ff', '-q', b], t=120)
for f, (_, t) in R.items():
    if t is not None: open(os.path.join(ROOT, f), 'w', encoding='utf8', newline='').write(t); must('git', 'add', f)
if left: sys.exit('LEFT OPEN, half merged: ' + ', '.join(left) + '\nMend them, git add, python3 tools/stamp.py, then commit (or git merge --abort)')
print(must('python3', 'tools/stamp.py').split('\n')[-1]); must('git', 'add', '-A', '--', 'index.html', 'version.json', 'js', 'css', 'assets'); r = test('lint', ROOT)
if not r['ok']: sys.exit('LINT FAILS, half merged:\n' + '\n'.join(cut(l, 260) for l in r['lines'][:8]))
T = git('log', '-1', '--format=%(trailers)', OL); must('git', 'commit', '-qm', f"Merge {b.replace('origin/', '')} [skip ci]" + (f'\n\n{T}' if T else '')); print('joined: ' + git('log', '-1', '--format=%h %s'))
if '--push' in sys.argv: must('git', 'push', '-q', 'origin', 'HEAD:' + must('git', 'branch', '--show-current'), t=90); print('pushed')
