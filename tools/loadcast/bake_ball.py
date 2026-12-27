#!/usr/bin/env python3
# The loading pictures of the places still shown the old way (js/loadink.js OLD: assets/home/ld_, lw_<place>, drawn by tools/home/): their stand-ins, as bake_load.mjs makes the
# other places'. Not needed once that list's empty. Run after they've been drawn again (tests/loadink.test.mjs says if it's been forgotten): python3 tools/loadcast/bake_ball.py
# Writes assets/ink/loading/small_u.json and small_w.json, and each one's print and colours in js/loadink.js (PICS).
import base64, hashlib, io, json, os, re
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); INK = os.path.join(R, 'js/loadink.js'); src = open(INK, encoding='utf8').read()
m = re.search(r'  const PICS = (\{.*?\});', src); P = {k: v for k, v in json.loads(m.group(1)).items() if not re.search(r'_[uw]$', k)}; OLD = re.findall(r"'(\w+)'", re.search(r'const OLD = \[([^\]]*)\]', src).group(1)); md5 = lambda b: hashlib.md5(b).hexdigest()[:8]
for shape, pre, w, h, X in (('u', 'ld_', 128, 277, 8), ('w', 'lw_', 160, 100, 12)):
    o = {}
    for place in OLD:
        n = f'{place}_night_{shape}'; raw = open(os.path.join(R, 'assets/home', pre + place + '.webp'), 'rb').read(); im = Image.open(io.BytesIO(raw)).convert('RGB').resize((w, h), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'WEBP', quality=45, method=6); o[n] = base64.b64encode(b.getvalue()).decode(); Y = round(X * h / w); px = im.load(); hx = ''
        for y in range(Y):
            for x in range(X):
                c = [px[u, v] for v in range(y * h // Y, (y + 1) * h // Y) for u in range(x * w // X, (x + 1) * w // X)]; hx += ''.join('%x' % round(sum(q[i] for q in c) / len(c) / 17) for i in range(3))
        P[n] = [md5(raw), hx]
    s = json.dumps(o, separators=(',', ':')); open(os.path.join(R, 'assets/ink/loading', f'small_{shape}.json'), 'w').write(s); P['small_' + shape] = [md5(s.encode())]; print(shape, {k: len(v) for k, v in o.items()})
open(INK, 'w', encoding='utf8').write(src[:m.start(1)] + json.dumps(P, separators=(',', ':')) + src[m.end(1):])
