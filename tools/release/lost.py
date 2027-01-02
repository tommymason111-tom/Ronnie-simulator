#!/usr/bin/env python3
"""lost.py [merge] [--since REF] [-v]: what a merge dropped without a clash. Takes the merge commit (HEAD unless named) and lists, for each side:
   the files it ADDED since the sides parted (or since REF) that aren't there any more,
   and the lines it added to js/, css/, index.html and tests/ that aren't there any more, with the words of them that are gone from that file.
A line both sides wrote on is only listed if some of its new words are gone (-v lists it anyway). Ends with 1 if anything is gone: every line of it must be knowingly replaced, or put back.
On an unfinished merge (before the commit): lost.py --now (our side HEAD, their side MERGE_HEAD, the files as they stand)."""
import re, subprocess, sys
from collections import Counter
a = sys.argv[1:]; V = '-v' in a; NOW = '--now' in a; since = a[a.index('--since') + 1] if '--since' in a else None
rest = [x for i, x in enumerate(a) if not x.startswith('-') and (i == 0 or a[i - 1] != '--since')]
def git(*c, ok=False):
    r = subprocess.run(['git', *c], capture_output=True)
    if r.returncode and not ok: sys.exit(r.stderr.decode())
    return r.stdout.decode('utf8', 'replace')
M = 'HEAD' if NOW or not rest else rest[0]
A, B = ('HEAD', 'MERGE_HEAD') if NOW else (M + '^1', M + '^2')
if not NOW and len(git('rev-list', '--parents', '-n1', M).split()) != 3: sys.exit(M + ' is not a merge of two sides')
base = since or git('merge-base', A, B).strip()
if NOW: here = set(git('ls-files').split('\n')); text = lambda p: open(p, encoding='utf8', errors='replace').read()
else: here = set(git('ls-tree', '-r', '--name-only', M).split('\n')); text = lambda p: git('show', M + ':' + p, ok=True)
WORD = re.compile(r'[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|[^\s\w]')
stamp = lambda s: re.sub(r'\?v=[\w.]+', '?v=', s)      # the cache-buster changes with every stamp
code = lambda p: (p.startswith(('js/', 'css/', 'tests/')) or p == 'index.html') and p.endswith(('.js', '.mjs', '.css', '.html', '.json')) and p not in ('js/updates.js', 'js/readylist.js')
bad = 0
for name, side, other in (('OURS', A, B), ('THEIRS', B, A)):
    added = [p for p in git('diff', '--no-renames', '--diff-filter=A', '--name-only', base, side).split('\n') if p]
    gone = [p for p in added if p not in here]; bad += len(gone)
    print(f'{name} {git("rev-parse", "--short", side).strip()}: added {len(added)} files, {len(gone)} gone'); [print('   FILE GONE', p) for p in gone]
    n = k = joined = 0; cur = None; new = {}
    for l in git('diff', '--no-renames', '-U0', base, side, '--', 'js', 'css', 'tests', 'index.html').split('\n'):
        if l.startswith('+++ '): cur = l[6:] if l != '+++ /dev/null' else None
        elif l.startswith('+') and cur and code(cur): new.setdefault(cur, []).append(stamp(l[1:]))
    for p, lines in new.items():
        n += len(lines)
        if p not in here:
            if p not in gone: print('   FILE GONE (it was there before)', p); bad += 1
            continue
        t = stamp(text(p)); have = Counter(t.split('\n')); hw = Counter(WORD.findall(t)); sw = Counter(WORD.findall(stamp(git('show', side + ':' + p))))
        for l in lines:
            if have[l] > 0: have[l] -= 1; continue
            if not l.strip() or len(l.strip()) < 3: continue
            lw = [w for w in dict.fromkeys(WORD.findall(l)) if hw[w] < sw[w] and len(w) > 1]      # words this side has more of than the result has
            if not lw: joined += 1; V and print('   joined', p, '|', l.strip()[:140]); continue
            k += 1; bad += 1; print('   LINE', p, '|', l.strip()[:110], '| fewer:', ' '.join(lw[:14]) + (f' (+{len(lw) - 14})' if len(lw) > 14 else ''))
    print(f'   {n} lines added to the code, {k} changed or gone with words missing, {joined} joined with the other side\'s')
sys.exit(1 if bad else 0)
