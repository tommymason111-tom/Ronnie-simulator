#!/usr/bin/env python3
"""js/salad/made.js's marks (the ?v= of every car's file) put right for what's in assets/salad: after merging branches by hand.   python3 tools/salad/marks.py"""
import glob, hashlib, os, re
R = os.path.dirname(os.path.abspath(__file__)) + '/../../'; J = R + 'js/salad/made.js'; m = open(J).read(); D = R + 'assets/salad/'
for f in sorted(glob.glob(D + '*.car')) + [D + 'decals.webp', D + 'decals2.webp']:
    k = re.sub(r'\.(car|webp)$', '', os.path.basename(f)).replace('.hi', '_hi'); h = hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]; r = re.search(r"\b%s: '(\w+)'" % k, m)
    if not r: print(k, 'is not in made.js')
    elif r.group(1) != h: m = m.replace(r.group(0), "%s: '%s'" % (k, h)); print(k, r.group(1), 'now', h)
open(J, 'w').write(m)
