#!/usr/bin/env python3
"""js/joints.js LINES, measured again: each person's arm skin, which way the middle of the upper arm and the forearm runs (degrees ahead of
the T-pose's straight out), and how wide and how deep their middle is (metres), from everybody.mjs's geo_*.json.
  node tools/studio/everybody.mjs clips <dir> <who,who>      then      python3 tools/studio/armlines.py <dir>
Run it when somebody's body is made again, and put what it prints in js/joints.js."""
import sys, json, glob, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import numpy as np
from everybody import skinline
o = {}
for f in sorted(glob.glob(sys.argv[1] + '/geo_*.json')):
    G = json.load(open(f)); a, b, _ = skinline(np.array(G['line']['arm']), 0); o[G['who']] = [round(a, 1), round(b, 1), *(round(x, 2) for x in G['middle'])]
print('export const LINES = { ' + ', '.join(f"{k}: [{', '.join(f'{x:g}' for x in v)}]" for k, v in o.items()) + ' };')
