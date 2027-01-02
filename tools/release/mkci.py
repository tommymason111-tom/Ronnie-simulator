#!/usr/bin/env python3
"""mkci.py <out.yml> name:test:K=V;K=V ...: the tests one release needs, a GitHub job each (Chromium unless B=webkit or B=firefox)."""
import os, sys, yaml
t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ci_template.yml')).read(); a = t.index('          - { n: noreload-flow'); b = t.index('    defaults:'); r = ''; keys = set()
for s in sys.argv[2:]:
    n, k, *e = s.split(':', 2); e = dict(x.split('=', 1) for x in e[0].split(';')) if e and e[0] else {}; br = e.pop('B', 'chromium'); keys |= set(e)
    r += '          - { n: ' + n + ', t: "' + k + '", b: ' + br + ''.join(f', {x}: "{y}"' for x, y in e.items()) + ' }\n'
t = t[:a] + r + t[b:]; t = t[:t.index('          NR:')] + ''.join(f'          {k}: ${{{{ matrix.{k} }}}}\n' for k in sorted(keys)); yaml.safe_load(t); open(sys.argv[1], 'w').write(t); print(r.count('\n'), 'jobs')
