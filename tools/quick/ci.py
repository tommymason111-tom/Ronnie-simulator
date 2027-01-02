#!/usr/bin/env python3
"""ci.py <name> [-r ref] name[:K=V;K=V;B=webkit] ...   starts those tests on GitHub, a job each, on claude/ci-<name>. "auto": the ones the change needs (need.py). Then: watch.py in the background, or fails.py ci-<name>."""
import sys
from q import *
from need import need
a = sys.argv[1:]; r = 'HEAD'
if '-r' in a: i = a.index('-r'); r = a[i + 1]; del a[i:i + 2]
if len(a) < 2: sys.exit(__doc__)
n, *T = a; b = n if n.startswith('ci-') else 'ci-' + n; fetch(); T = [x for t in T for x in (need(r)[1] if t == 'auto' else [t])]; J = []
for t in T: k, _, e = t.partition(':'); nm = k.rstrip('.'); c = sum(1 for j in J if j.split(':')[0].rstrip('0123456789') == nm); J.append(f"{nm}{c or ''}:{k}:{e}".rstrip(':'))
y = os.path.join(TMP, b + '.yml'); print(must('python3', 'tools/release/mkci.py', y, *J), must('bash', 'tools/release/pushci.sh', must('git', 'rev-parse', r), b, y, n, t=120), ver(r))
