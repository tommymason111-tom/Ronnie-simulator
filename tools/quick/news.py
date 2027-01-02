#!/usr/bin/env python3
"""news.py [--all]   everything since the last look, in one go: what's live, what each computer's pushed, its note if that's changed, who's behind the live game, GitHub's checks, new crashes."""
import re, sys
from q import *
def look():
    fetch(); return {'live': ver(OL), 'at': {n: git('rev-parse', '-q', '--verify', 'origin/' + c['branch']) for n, c in computers().items()}, 'note': {n: git('rev-parse', '-q', '--verify', f"origin/{c['branch']}:{c['note']}") for n, c in computers().items()}, 'v': {n: ver('origin/' + c['branch']) for n, c in computers().items()}}
def checks(): 
    o = sh('gh', 'run', 'list', '-R', REPO, '-L', '40', '--json', 'headBranch,status,conclusion,databaseId', t=40); return {r['headBranch']: f"{r['status']} {r['conclusion'] or ''}".strip() for r in reversed(load_s(o)) if r['headBranch'].startswith('claude/ci-')}
def load_s(s):
    try: return json.loads(s)
    except Exception: return []
def main():
    was = load(mem('news'), {}); n = look(); n['ci'] = checks(); al = '--all' in sys.argv; same = []
    print(f"{now()} UTC. Live: {n['live']}" + (f" (was {was['live']})" if was.get('live') not in (None, n['live']) else '') + f", out {git('log', '-1', '--format=%cr', OL)}")
    for c, d in computers().items():
        a, b = was.get('at', {}).get(c), n['at'][c]; old = num(n['v'][c]) < num(n['live'])
        if not b: same.append(c + ' (no branch)'); continue
        if a == b and not al: same.append(c + (f" (behind: {n['v'][c]})" if old else '')); continue
        r = 'origin/' + d['branch']; L = [x for x in git('log', '--no-merges', '--format=%h %s', *( [f'{a}..{r}', '^' + OL] if a and a != b else ['-1', r])).split('\n') if x]
        print(f"{c}: {b[:8]}, {git('log', '-1', '--format=%cr', r)}" + (f", NOT ON THE LIVE VERSION ({n['v'][c]}: old models?)" if old else ''))
        for x in L[:3]: print('   ' + cut(x.replace('[skip ci]', ''), 130))
        if len(L) > 3: print(f'   and {len(L) - 3} more')
        if n['note'][c] and (al or n['note'][c] != was.get('note', {}).get(c)):
            t = [x for x in git('show', f"{r}:{d['note']}").split('\n') if x.strip() and not x.startswith('#')]; print(f"   {d['note']}: " + cut(' / '.join(t[:3]), 420))
    if same: print('No change: ' + ', '.join(same))
    ci = {b: s for b, s in n['ci'].items() if s != was.get('ci', {}).get(b) or not s.startswith('completed')}
    if ci: print('Checks: ' + ', '.join(f"{b[7:]} {s}" for b, s in list(ci.items())[-6:]) + '   (tools/quick/fails.py <name>)')
    v = num(n['live']); vs = [n['live'], '.'.join(map(str, v[:-1] + [v[-1] - 1]))]; k, g = crashes(vs); print(f"Crash reports: {k} kinds, {len(g)} from {' or '.join(vs)}" + ''.join(f'\n   {cut(m, 140)} {c}' for m, c in g[:5]))
    save(mem('news'), n)
if __name__ == '__main__': main()
