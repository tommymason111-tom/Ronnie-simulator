#!/usr/bin/env python3
"""golive.py <the release's full hash> "<the owner's words that said so>" [--try]   puts a release live (tools/release/pushlive.sh: never by force, never over somebody else's), waits for the page, looks at the crashes again and brings the other checkouts up. Without the owner's words it does nothing. --try: checks only."""
import sys
from q import *
a = [x for x in sys.argv[1:] if x != '--try']
if len(a) < 2 or len(a[0]) != 40 or len(a[1].strip()) < 2: sys.exit(__doc__)
h, said = a; fetch(); was = git('rev-parse', OL); v = ver(h); W = [x.split('\n') for x in git('worktree', 'list', '--porcelain').split('\n\n')]; M = [x[0][9:] for x in W if any(y == 'branch refs/heads/' + LIVE for y in x)]
bad = [t for ok, t in ((M, 'no checkout on the live branch here'), (num(v) > num(ver(OL)), f'{v} is no newer than {ver(OL)}'), (not run(['git', 'merge-base', '--is-ancestor', was, h])[0], "what's live isn't inside it"), (git('branch', '-r', '--contains', h), "it isn't pushed")) if not ok]
if bad: sys.exit('STOPPED: ' + '; '.join(bad))
print(f'{ver(OL)} -> {v}, on "{said}"'); 
if '--try' in sys.argv: sys.exit(print('all in order, nothing pushed'))
print(must('git', 'pull', '-q', '--ff-only', cwd=M, t=60) + must('bash', os.path.join(ROOT, 'tools/release/pushlive.sh'), h, was, cwd=M, t=150)); k, g = crashes([v]); print(f'crashes from {v}: {len(g)}. Look again in a quarter of an hour: tools/quick/crash.py'); print(f'To undo: tools/release/undo.sh <new version> {was}')
