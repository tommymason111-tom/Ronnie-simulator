#!/usr/bin/env python3
"""usage.py [hours]   where this chat's usage goes, from its own record: how big it's grown, what each step costs, and which jobs take the most. (Weighted as the price is: reading again what's been said 0.1, new text 2, writing 5.)"""
import collections, datetime, glob, sys
from q import *
f = max(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')), key=os.path.getmtime, default=None) or sys.exit('no chat here'); since = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=float(sys.argv[1]) if len(sys.argv) > 1 else 24)).isoformat(); S = {}
J = [('quick', r'tools/quick/'), ('release', r'pushlive|bump\.py'), ('GitHub checks', r'gh (run|api)|ci\.sh|pushci|mkci'), ('tests', r'run\.mjs'), ('joining', r'git merge'), ('pictures', r'PIL|ffmpeg'), ('code', r'grep|sed -n|git (show|log|diff)|cat ')]
for l in open(f, errors='ignore'):
    try: o = json.loads(l)
    except ValueError: continue
    if o.get('type') != 'assistant' or (o.get('timestamp') or '') < since: continue
    m = o['message']; s = S.setdefault(m['id'], {'u': m.get('usage') or {}, 'k': set()})
    for b in m.get('content') or []:
        if b.get('type') == 'tool_use': s['k'].add(next((n for n, r in J if re.search(r, b['input'].get('command', ''))), 'other commands') if b['name'] == 'Bash' else b['name'].split('__')[-1])
g = lambda u, k: u.get(k) or 0; W = lambda u: [.1 * g(u, 'cache_read_input_tokens'), 2 * g(u, 'cache_creation_input_tokens') + g(u, 'input_tokens'), 5 * g(u, 'output_tokens')]; T = [sum(x) for x in zip(*[W(s['u']) for s in S.values()])]; A = sum(T) or 1; c, n = collections.Counter(), collections.Counter()
for s in S.values():
    for k in s['k'] or {'talking'}: c[k] += sum(W(s['u'])) / len(s['k'] or {1}); n[k] += 1
Z = [g(s['u'], 'cache_read_input_tokens') + g(s['u'], 'cache_creation_input_tokens') for s in S.values()]; z = Z[-1] if Z else 0
print(f"{len(S)} steps. Reading the chat again {100 * T[0] / A:.0f}%, new text {100 * T[1] / A:.0f}%, writing {100 * T[2] / A:.0f}%. The chat's {z // 1000}k words-and-bits long now (middle of the day: {sorted(Z)[len(Z) // 2] // 1000 if Z else 0}k)" + ('. OVER 150k: every step pays for that. handover.py, and a new chat for the next big job' if z > 150000 else '')); print(', '.join(f'{k} {100 * v / A:.0f}% ({n[k]})' for k, v in c.most_common(12)))
