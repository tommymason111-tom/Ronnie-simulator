# The still pictures: python3 sheet.py <out .jpg> <folder with the dressed .glb's and work/> <his picture in the game now (stand.mjs, W=1540 H=2000), or -> <main body> [others, comma between]
# One scale and one floor line in every picture: 1.54 m across and 1.94 m up fill the frame. With others: three rows (now and new; the others; new from round him). Without: now and new, then new from round him.
import sys, json, math, subprocess, os, numpy as np; from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); PX = 1000.; W, H = 700, 1300      # (dots a metre as taken; the frames as shown on the sheet)
def takes(dirs, name, shots, tall=1.96, wide=1.24, px=PX, out='pics'):
    """him standing, from each angle: [(picture name, clip, picture number, degrees round him, centre across, centre up)] with a camera far off (no near-and-far), px dots a metre"""
    f = json.load(open(f'{dirs}/work/{name}/walk/film.json')); n = f['names']; o = []; os.makedirs(f'{dirs}/work/{out}', exist_ok=True)
    for k, clip, i, deg, cx, cy in shots:
        M = np.fromfile(f'{dirs}/work/{name}/walk/{clip}.f32', '<f4').reshape(-1, len(n), 3, 4)[i]; h = M[0, :, 3]; a = math.radians(deg); d, r = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a)); at = [float(h[0] + r[0] * cx), cy, float(h[2] + r[1] * cx)]
        o.append(dict(name=k, cam=[at[0] + d[0] * 20, cy, at[2] + d[1] * 20], at=at, fov=math.degrees(2 * math.atan(tall / 2 / 20)), w=round(wide * px), h=round(tall * px), body=[f'{dirs}/work/{name}/walk/{clip}.f32', i, 0, 0, 0], lit=[float(h[0]), 0, float(h[2])], nofloor=1))
    j = f'{dirs}/work/sheet_{name}.json'; json.dump(dict(glb=f'{dirs}/{name}_dressed.glb', out=f'{dirs}/work/{out}', w=900, h=1200, names=n, shots=o), open(j, 'w')); r = subprocess.run(['flock', '-w', '200', '-E', '9', os.environ.get('LOCK', '/tmp/rs-browser.lock'), 'timeout', '-k', '3', '100', 'node', HERE + '/../walk/stage.mjs', j], capture_output=True, text=True, stdin=subprocess.DEVNULL); print(name, r.stdout[-300:].strip(), r.stderr[-300:]); return [Image.open(f'{dirs}/work/{out}/{k}.jpg').convert('RGB') for k, *_ in shots]
font = lambda s, b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s)
def fit(im, px, w, h, floor=60, cx=None):
    """a picture brought to w by h at PX_ dots a metre with the floor `floor` above the bottom. im: (picture, dots a metre, row of the floor)"""
    p, m, y0 = im; s = px / m; p = p.resize((round(p.width * s), round(p.height * s)), 1); o = Image.new('RGB', (w, h), 'white'); o.paste(p, (round(w / 2 - p.width / 2), round(h - floor - y0 * s))); return o
if __name__ == '__main__':
    out, D, now, main = sys.argv[1:5]; rest = sys.argv[5].split(',') if len(sys.argv) > 5 else []; CY = .90; new = lambda n, a: [(p, PX, PX * (CY + .98)) for p in takes(D, n, [(f'{n}_{d}', 'stand', 0, d, 0, CY) for d in a])]
    m = new(main, (0, 40, 90, 180)); g = Image.open(now).convert('RGB'); k = g.width / 1.54; g = (g, k, k * (1.86 - .021)); Y = 2100; rows = []      # (his soles are 2 cm up in that one)
    def row(ims, labels, h, sub=None, px=None):
        w = Y // len(ims); px = px or (h - 190) / 1.80; r = Image.new('RGB', (Y, h), 'white'); d = ImageDraw.Draw(r)
        for i, (im, l) in enumerate(zip(ims, labels)): r.paste(fit(im, px, w, h - 100, 62 if sub else 24), (i * w, 100)); d.text((i * w + w / 2, 58), l, fill=(20, 20, 20), font=font(58 if len(ims) < 3 else 50), anchor='mm')
        if sub: d.text((Y / 2, h - 26), sub, fill=(70, 70, 70), font=font(42, False), anchor='mm')
        rows.append(r)
    PX_ = 735
    row([g, m[0]], ['THE GAME NOW', 'NEW'], 1410, px=PX_)
    if rest: row([new(n, (0,))[0] for n in rest], ['1  same body', '2  a bit slimmer', '3  slimmer'][:len(rest)], 1450, 'all three: arms as in the game now', px=PX_)
    row(m[1:], ['three-quarter', 'side', 'back'], 1450, 'NEW: arms from the photo' if rest else None, px=PX_)
    S = Image.new('RGB', (Y, sum(r.height for r in rows) + 8 * (len(rows) - 1)), (205, 205, 210)); y = 0
    for r in rows: S.paste(r, (0, y)); y += r.height + 8
    S.save(out, quality=91, subsampling=0); print(out, S.size, '%.1f MB' % (os.path.getsize(out) / 1e6))
