#!/usr/bin/env python3
"""Find things in the game without reading docs/WHERE.md (210 KB, some lines 8 KB long).

  python3 tools/where.py snd bomb       every map entry, script and test about it: one short line each, best first
  python3 tools/where.py -n 57 139      those entries in full (the number is the line in docs/WHERE.md)
  python3 tools/where.py -a snd         all that match, not the first few
"""
import glob, os, re, signal, sys
signal.signal(signal.SIGPIPE, signal.SIG_DFL)      # (| head is fine)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(os.path.join(ROOT, p), encoding='utf8').read()
a = sys.argv[1:]
if not a or a[0] in ('-h', '--help'): sys.exit(__doc__)
W = read('docs/WHERE.md').split('\n')
if a[0] == '-n':
    for n in a[1:]: print(f'[{n}] {W[int(n) - 1]}\n')
    sys.exit()
every = a[0] == '-a'; words = [w.lower() for w in a[every:]]
def score(name, text):
    name, text = name.lower(), text.lower()
    if not all(w in text or w in name for w in words): return 0
    return sum(50 * (w in name) + min(text.count(w), 20) for w in words)
def show(title, rows, most):
    rows = sorted((r for r in rows if r[0]), key=lambda r: -r[0]); k = len(rows) if every else most
    print(f'{title} ({len(rows)})')
    for _, line in rows[:k]: print('  ' + line)
    if len(rows) > k: print(f'  ... {len(rows) - k} more (-a shows them)')
short = lambda s, n: s if len(s) <= n else s[:n - 1].rstrip() + '…'
entries = []
for i, l in enumerate(W, 1):
    if not l.startswith('- '): continue
    m = re.match(r'- (?:\*\*(.+?)\*\*|(`[^`]+`))', l); t = (m and (m[1] or m[2]) or l[2:80]).strip(' :')
    files = list(dict.fromkeys(re.findall(r'`((?:js|server|tools|css|docs)/[\w./-]+)`', l)))
    entries.append((score(t, l), f'[{i}] {short(t, 90)}' + (': ' + ', '.join(f for f in files[:4] if f not in t) if [f for f in files[:4] if f not in t] else '')))
def heads(pat):
    for p in sorted(glob.glob(os.path.join(ROOT, pat), recursive=True)):
        s = open(p, encoding='utf8').read(); f = os.path.relpath(p, ROOT); h = next((x for x in s[:3000].split('\n') if x.startswith(('//', '/*'))), '')
        yield score(f, s), f'{f} ({len(s) // 1024 + 1} KB): {short(h.strip("/* "), 130)}'
show('MAP ENTRIES', entries, 12); show('SCRIPTS', heads('js/**/*.js'), 10); show('TESTS', heads('tests/*.test.mjs'), 8)
