# BEFORE AND AFTER, from the same spot (docs/graphics.md, "Proof"): asks two stages (stage.mjs) for the same views and puts them side by side.
#   python3 -I tools/graphics/pairs.py <map> <spot[=x,y,z,tx,ty,tz]> [sky,sky,...] [port before 7712] [port after 7711]     -> docs/graphics/<map>-<spot>.jpg: a row for each sky, before on the left, after on the right
import sys, os, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont
mp, spot = sys.argv[1:3]; skies = (sys.argv[3] if len(sys.argv) > 3 else 'golden,night,rain').split(','); ports = [(sys.argv[4:] + ['7712', '7711'][len(sys.argv) - 4:])[i] if len(sys.argv) > 4 else ['7712', '7711'][i] for i in (0, 1)]
name, _, at = spot.partition('='); at = at or name; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); d = tempfile.mkdtemp()
def shot(i, s): subprocess.run(['curl', '-s', f'localhost:{ports[i]}/shot?f={d}/{i}-{s}.jpg&sky={s}&at={at}&dsf=2&people=0&q=0.95'], check=True, capture_output=True); p = f'{d}/{i}-{s}.jpg'; return p if os.path.exists(p) else None
def side(i): return [shot(i, s) or (shot(i, 'sunny'), NO.add((i, s)))[0] for s in skies]      # (a sky that game hasn't got: its sunny one, and it says so)
NO = set()
with ThreadPoolExecutor(2) as x: B, A = x.map(side, (0, 1))
W, H = 585, 1266; o = Image.new('RGB', (W * 2 * len(skies) + 12 * (len(skies) - 1), H + 44), (18, 18, 20)); dr = ImageDraw.Draw(o); f = ImageFont.load_default(26)
for j, s in enumerate(skies):
    for i, p in enumerate((B[j], A[j])): x = j * (2 * W + 12) + i * W; o.paste(Image.open(p).resize((W, H), Image.LANCZOS), (x, 44)); dr.text((x + 14, 6), ('before' if i == 0 else 'after') + ', ' + s + (' (it had none)' if (i, s) in NO else ''), fill=(240, 240, 235), font=f)
q = os.path.normpath(f'{root}/docs/graphics/{mp}-{name}.jpg'); o.save(q, quality=86); print(q, o.size, os.path.getsize(q) // 1024, 'KB')
