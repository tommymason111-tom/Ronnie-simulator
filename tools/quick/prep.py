#!/usr/bin/env python3
"""prep.py <version> "note for players" ["note" ...] [--try]   everything before a release, in one go: live joined in? ready-made maps fresh? notes clean? crash look; the version, notes, time, stamps and status line; lint; committed and pushed to this branch. NOT live: golive.py does that. --try: does it, prints it, and puts the files back."""
import datetime, sys
from q import *
a = [x for x in sys.argv[1:] if x != '--try']; dry = '--try' in sys.argv
if len(a) < 2: sys.exit(__doc__)
v, *notes = a; fetch(); was = ver(OL); bad = []
if run(['git', 'merge-base', '--is-ancestor', OL, 'HEAD'])[0]: bad.append("what's live isn't joined in here: git merge " + OL)
if git('status', '--porcelain', '--untracked-files=no'): bad.append('this checkout has changes of its own')
if num(v) <= num(was): bad.append(f'{was} is live already')
for n in notes:
    if re.search(r'chonk|vindaloo', n, re.I) or re.search('[\U0001F300-\U0001FAFF\u2600-\u27BF]', n): bad.append('a banned word or an emoji in: ' + n)
    if len(n) > 200: bad.append('too long for a phone: ' + cut(n, 80))
c, o, e = run(['node', 'tools/ready.mjs', '--check'], t=100)
if c: bad.append('ready-made maps are old: node tools/ready.mjs (' + cut((o + e)[-160:], 160) + ')')
if bad: sys.exit('STOPPED:\n' + '\n'.join('  ' + b for b in bad))
k, g = crashes([was]); print(f'{was} is live, {k} kinds of crash, {len(g)} from it' + ''.join('\n   ' + cut(m, 120) for m, _ in g[:4])); print(must('python3', 'tools/release/bump.py', '.', v, *notes)); print(must('python3', 'tools/stamp.py').split('\n')[-1])
p = ROOT + '/DEVELOPMENT_STATUS.md'; s = open(p, encoding='utf8').read(); d = datetime.date.today(); day = f'{d.day} {d:%B %Y}'; m = re.search(r'\*\*Live:\*\* (.*?)(; before it .*)?$', s, re.M); short = cut('; '.join(n.rstrip('.') for n in notes), 220); s = s[:m.start()] + f"**Live:** {v} ({short}), {day}, on the owner's word; before it {cut(re.split(r'; before it ', m.group(1))[0], 260)}" + s[m.end():]; s = re.sub(r'(\*\*Last updated:\*\* )[\d-]+', rf'\g<1>{d}', s, count=1); open(p, 'w', encoding='utf8').write(s)
r = test('lint', ROOT); print('lint ' + ('ok' if r['ok'] else 'FAILS: ' + ' | '.join(r['lines'][:4])))
if dry or not r['ok']: print(git('diff', '--stat').split('\n')[-1]); must('git', 'checkout', '-q', '--', '.'); sys.exit(0 if r['ok'] else 1)
T = git('log', '-1', '--format=%(trailers)', OL); must('git', 'commit', '-qam', f'{v}: {cut(short, 90)} [skip ci]' + (f'\n\n{T}' if T else '')); must('git', 'push', '-q', 'origin', 'HEAD:' + must('git', 'branch', '--show-current'), t=90); h = git('rev-parse', 'HEAD'); print(f'THE RELEASE: {h}\nNext, once its tests are read: python3 tools/quick/golive.py {h} "the owner\'s words"')
