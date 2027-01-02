#!/usr/bin/env python3
"""fails.py <ci branch, without claude/> [-a]   a GitHub run in one go: what passed, what's running, and for each job that failed only what's NEW. What the live game fails too (known.json) is counted, not printed. -a: everything."""
import re, sys
from concurrent.futures import ThreadPoolExecutor
from q import *
def log(j): return [re.sub(r'^\S+ ', '', x) for x in sh('gh', 'api', f"repos/{REPO}/actions/jobs/{j['databaseId']}/logs", t=90).split('\n')]
def read(j):
    L = log(j); t = ''; out = {}; buf = []
    for x in L:
        m = re.match(r'^(FAIL|ok)\s+(\S+)\.test\.mjs', x)
        if m: t = m.group(2); out.setdefault(t, []) if m.group(1) == 'FAIL' else None; continue
        m = re.match(r'^ +- (.*)', x)
        if m and t in out: out[t].append(m.group(1))
    return j['name'], out or {'?': [cut(' '.join(L[-6:]), 200)]}
def main(b, al=False):
    r = sh('gh', 'run', 'list', '-R', REPO, '-b', 'claude/' + b, '-L', '1', '--json', 'databaseId', '-q', '.[0].databaseId', t=40)
    if not r: return print('no such run: ' + b)
    J = json.loads(sh('gh', 'run', 'view', r, '-R', REPO, '--json', 'jobs', t=40) or '{"jobs":[]}')['jobs']; by = lambda f: [j['name'] for j in J if f(j)]
    ok, bad, on = by(lambda j: j['conclusion'] == 'success'), [j for j in J if j['conclusion'] == 'failure'], by(lambda j: j['status'] != 'completed')
    print(f"{b}: {len(ok)} passed" + (f", {len(on)} still going ({' '.join(on)})" if on else ', all finished') + f", {len(bad)} failed")
    with ThreadPoolExecutor(6) as ex:
        for name, T in ex.map(read, bad):
            for t, L in T.items():
                new, old = (L, []) if al else split(t, L); why = next((x['why'] for x in known(t) if x.get('why')), '')
                print(f"{name}{'' if name == t else ' (' + t + ')'}: " + (f'{len(new)} new' if new else 'nothing new') + (f', {len(old)} known on the live game' + (f' ({why})' if why else '') if old else ''))
                seen = set()
                for l in new:
                    n = re.sub(r'\b(ronnie|tommy|chloe|lewis|harry|aidanw?|noah|oliver|dylan|connor|ethan|ian|alfie|ben|joe)\b', '*', norm(l))
                    if n in seen: continue
                    seen.add(n); print('   - ' + cut(l, 230)) if len(seen) <= 6 else None
                if len(new) > len(seen): print(f'   ({len(new) - len(seen)} more like those)')
                if len(seen) > 6: print(f'   ({len(seen) - 6} more kinds: -a)')
if __name__ == '__main__': a = [x for x in sys.argv[1:] if x != '-a']; [main(b, '-a' in sys.argv) for b in a] or print(__doc__)
