#!/usr/bin/env python3
"""crash.py [version | words]   the players' crash reports, only looked at: the kinds seen on the last two versions, or on that one, or with those words in them; with the newest example of each."""
import signal, sys
from q import *
signal.signal(signal.SIGPIPE, signal.SIG_DFL)
g = json.loads(sh('curl', '-s', '-m', '20', CRASHES, t=30) or '{"groups":[]}')['groups']; a = ' '.join(sys.argv[1:]); run(['git', 'fetch', '-q', 'origin', LIVE]); v = num(ver('FETCH_HEAD')); vs = [a] if re.fullmatch(r'[\d.]+', a) else ['.'.join(map(str, v[:2] + [v[2] - i])) for i in (0, 1)]
hit = [x for x in g if a and not re.fullmatch(r'[\d.]+', a) and a.lower() in json.dumps(x).lower()] if a and not re.fullmatch(r'[\d.]+', a) else [x for x in g if any(y in vs for y in (x.get('v') or {}))]
print(f"{len(g)} kinds in all, {len(hit)} " + (f'about "{a}"' if a and a not in vs else 'from ' + ' or '.join(vs)))
for x in sorted(hit, key=lambda x: -(x.get('n') or 0))[:10]:
    V = sorted((x.get('v') or {}).items(), key=lambda q: num(q[0])); e = (x.get('ex') or [None])[-1]; print(f"  {x.get('n')} times, {V[0][0] if V else '?'} to {V[-1][0] if V else '?'}: {cut(str(x.get('m') or x.get('k')), 200)}" + (f"\n      {cut(json.dumps(e, ensure_ascii=False), 260)}" if e else ''))
