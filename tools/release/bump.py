#!/usr/bin/env python3
"""bump.py <folder of the game> <new version> "note" ["note" ...]: the version in js/menu.js, the notes and the time in js/updates.js. Then run tools/stamp.py."""
import datetime, json, re, sys
root, n, notes = sys.argv[1], sys.argv[2], sys.argv[3:]
assert re.fullmatch(r'\d+\.\d+\.\d+', n) and notes, __doc__
p = root + '/js/menu.js'; s = open(p, encoding='utf8').read(); o = re.search(r"GAME_VERSION = '([\d.]+)'", s).group(1)
open(p, 'w', encoding='utf8').write(s.replace(f"GAME_VERSION = '{o}'", f"GAME_VERSION = '{n}'"))
p = root + '/js/updates.js'; s = open(p, encoding='utf8').read()
t = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M'); assert s.count(f"'{o}': '") == 1 and f"'{n}': '" not in s
s = s.replace(f"'{o}': '", f"'{n}': '{t}', '{o}': '"); i = s.index(f"\n  ['{o}', [") + 1
open(p, 'w', encoding='utf8').write(s[:i] + f"  ['{n}', [" + ', '.join(json.dumps(x, ensure_ascii=False) for x in notes) + ']],\n' + s[i:]); print(o, '->', n)
