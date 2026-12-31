# The film: python3 film.py plan <out> <before's pictures (walk.mjs)> <person_walk.json> -> <out>/jobs/*.json (60 or fewer pictures each, for stage.mjs); python3 film.py cut <out> <before's pictures> -> tommy_walk.mp4
import sys, json, os, glob, math, subprocess; from functools import lru_cache; from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..'); from sheet import text, F as FT, BLUE, INK, mask; from PIL import ImageFilter, ImageChops
do, out, w1 = sys.argv[1:4]; F = json.load(open(out + '/film.json')); N, W, H = 62, 1080, 1440; film, hips = F['film'], F['hips']; L0 = F['walk0']; st = F['stride']; GREY = (90, 94, 104)
walk0 = next(i for i, f in enumerate(film) if f[0] == 'walk'); mz = sum(z for (k, j, x, dz, b), (_, _, z) in zip(film[walk0:walk0 + N], hips[walk0:walk0 + N])) / N - film[walk0][3]      # (the middle of the hips over the stride)
def person(path):
    D = json.load(open(path)); a = D['hs'][0]; n = D['hs'][1] - a
    def at(ph):
        i = ph % 1 * n; j = int(i); f = i - j; g = lambda q, k: [u - (D['f'][a + n][k][m] - D['f'][a][k][m]) * (q / n - .5) for m, u in enumerate(D['f'][a + q][k])]; o = {k: [u * (1 - f) + v * f for u, v in zip(g(j, k), g(j + 1, k))] for k in D['f'][a] if k != 'z'}; o['foot0'] = D['foot0']; return o
    return at
def loop_body(i): i %= N; j = (i - 3) % N; return ['walk', j]      # (loop frame i, 0 = the left heel furthest forward, as the recording's; the walk's file starts at 3)
# ---- what's in it: (kind, pictures)
S1 = [('front', i) for i in range(36, len(film) - 18, 2)]; S2 = [('across', i) for i in range(0, 120, 2)]; S3 = [('q', i) for i in range(0, 100, 2)]; S4 = [('pair_side', i) for i in range(0, 124, 2)]; S5 = [('over_side', i) for i in range(0, 124, 2)] + [('over_front', i) for i in range(0, 62, 2)]; S6 = [('was_side', i) for i in range(0, 124, 2)] + [('was_front', i) for i in range(0, 124, 2)]; ALL = S1 + S2 + S3 + (S4 + S5 + S6) * (not os.environ.get('ONLY'))      # (ONLY=1: him by himself, nobody to compare with)
def loopshot(name, i, cam, at, fov, w, h, dz=0.): k, j = loop_body(i); g = (i // N) * st + (0 if i % N >= 3 else -st); return dict(name=name, cam=cam, at=at, fov=fov, w=w, h=h, body=[f'{out}/{k}.f32', j, 0, g + dz, 0], lit=[at[0], 0, at[2]])
def shots():
    at = person(sys.argv[4]); o = {}; mid = lambda i: mz + (i - 3 - (N - 1) / 2) / N * st      # (where the middle of him is, frame i of the loop)
    zend = hips[-1][2]
    for kind, i in ALL:
        if kind == 'front': k, j, dx, dz, b = film[i]; o[f'front_{i:04d}'] = dict(name=f'front_{i:04d}', cam=[.9, 1.2, zend + 5.6], at=[hips[i][0] * .5, .93 - .03 * (hips[i][2] / zend), hips[i][2]], fov=24.5, w=1080, h=1268, body=[f'{out}/{k}.f32', j, dx, dz, b], lit=[hips[i][0], 0, hips[i][2]])
        elif kind == 'across': z0 = mid(64); z = z0 + (mid(i) - z0) * .45; q = loopshot(f'across_{i:04d}', i, [5.2, 1.0, z], [0, .87, z], 25, 1080, 1268); q['lit'] = [0, 0, mid(i)]; o[q['name']] = q
        elif kind == 'q': z = mid(i); q = loopshot(f'q_{i:04d}', i, [3.1, 1.25, z + 3.5], [0, .87, z], 27, 1080, 1268); o[q['name']] = q
        else:
            v = kind.split('_')[1]; i %= N; z = mid(i); c = dict(side=[4.3, .96, z], front=[0, 1.01, z + 4.3])[v]; q = loopshot(f'now_{v}_{i:04d}', i, c, [0, .86, z], 28, 900, 1200); o[q['name']] = q
            if kind.startswith(('pair', 'over')): p = at(i / N); hz = .0; o[f'man_{v}_{i:04d}'] = dict(name=f'man_{v}_{i:04d}', cam=dict(side=[4.3, .96, 0], front=[0, 1.01, 4.3])[v], at=[0, .86, 0], fov=28, w=900, h=1200, man=p)
    return list(o.values())
if do == 'plan':
    fresh = lambda n: os.path.exists(f'{out}/pics/{n}.jpg') and os.path.getmtime(f'{out}/pics/{n}.jpg') > os.path.getmtime(out + '/film.json'); q = [x for x in shots() if not fresh(x['name'])]; os.makedirs(out + '/jobs', exist_ok=True); [os.remove(f) for f in glob.glob(out + '/jobs/*')]; n = 60
    for i in range(0, len(q), n): json.dump(dict(glb=out + '/body.glb', out=out + '/pics', w=900, h=1200, names=F['names'], shots=q[i:i + n]), open(f'{out}/jobs/{i // n:02d}.json', 'w'))
    print(len(q), 'pictures in', math.ceil(len(q) / n), 'jobs;', len(ALL) / 30, 'seconds of film'); sys.exit()
OVER = dict(side=(-22, 0), front=(0, 0)); P = lambda n: Image.open(f'{out}/pics/{n}.jpg').convert('RGB')
@lru_cache(None)
def page(a, b, c=''):
    o = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(o); z = 64
    while d.textlength(a, FT(z)) > W - 70: z -= 2
    text(d, W // 2, 34, a, FT(z)); text(d, W // 2, 112, b, FT(42, False), GREY)
    if c: x, y = c.split('|'); text(d, W // 4, 216, x, FT(50)); text(d, 3 * W // 4, 216, y, FT(50), BLUE)
    return o
@lru_cache(None)
def lined(v, i):      # (laid over by the middle of the trunk)
    m = mask(P(f'man_{v}_{i:04d}')); m = ImageChops.offset(m, *OVER[v]); return m, ImageChops.subtract(m.filter(ImageFilter.MaxFilter(7)), m.filter(ImageFilter.MinFilter(3)))
def pic(kind, i):
    if kind in ('front', 'across', 'q'): t = dict(front=('TOMMY: STANDS, WALKS, STOPS', 'walking towards us'), across=('TOMMY WALKING', 'from the side'), q=('TOMMY WALKING', 'three-quarter'))[kind]; o = page(*t).copy(); o.paste(P(f'{kind}_{i:04d}'), (0, 172)); d = ImageDraw.Draw(o); return o
    a, v = kind.split('_'); j = i % N; vn = dict(side='from the side', front='from the front')[v]; box = (132, 60, 767, 1200); fit = lambda im: im.crop(box).resize((540, 969))
    if a == 'pair': o = page('IN STEP WITH A REAL PERSON', 'a real recorded walk, ' + vn, 'TOMMY|REAL PERSON').copy(); [o.paste(fit(im), (540 * q, 330)) for q, im in enumerate((P(f'now_{v}_{j:04d}'), P(f'man_{v}_{j:04d}')))]; return o
    if a == 'was': o = page('BEFORE AND NOW', vn, 'BEFORE|NOW').copy(); [o.paste(fit(im), (540 * q, 330)) for q, im in enumerate((Image.open(f'{w1}/{v}_{i // 2 + 10:04d}.jpg').convert('RGB'), P(f'now_{v}_{j:04d}')))]; return o
    m, e = lined(v, j); t = P(f'now_{v}_{j:04d}'); t.paste(Image.new('RGB', t.size, (92, 150, 235)), (0, 0), m.point(lambda x: int(x * .16))); t.paste(Image.new('RGB', t.size, BLUE), (0, 0), e); o = page('THE REAL PERSON LAID OVER HIM', 'blue outline: the real person, ' + vn).copy(); o.paste(t.crop((0, 70, 900, 1127)).resize((1080, 1268), Image.LANCZOS), (0, 172)); return o
if do == 'cut':
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '/tommy_walk.mp4'], stdin=subprocess.PIPE); [ff.stdin.write(pic(k, i).tobytes()) for k, i in ALL]; ff.stdin.close(); ff.wait(); print(len(ALL) / 30, 'seconds')
if do == 'look': o = [pic(*ALL[int(i)]).resize((360, 480)) for i in sys.argv[4].split(',')]; s = Image.new('RGB', (360 * min(6, len(o)), 480 * math.ceil(len(o) / 6)), 'white'); [s.paste(x, (360 * (i % 6), 480 * (i // 6))) for i, x in enumerate(o)]; s.save(out + '/look.jpg', quality=88); print([ALL[int(i)] for i in sys.argv[4].split(',')])
