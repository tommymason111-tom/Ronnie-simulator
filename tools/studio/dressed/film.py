# The film of him in his clothes, in parts (film.sh): python3 film.py plan <work folder> <dressed .glb> -> <work>/jobs/*.json; python3 film.py part <work folder> <job .json> <part .mp4> (its pictures are thrown away); python3 film.py join <work folder> <out .mp4>
import sys, json, os, glob, math, subprocess; from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..'); from sheet import text, F as FT
do, X = sys.argv[1:3]; WK = X + '/walk'; D = json.load(open(WK + '/film.json')); film, hips, st, N, W, H, TOP = D['film'], D['hips'], D['stride'], 62, 1080, 1440, 132
i0 = next(i for i, f in enumerate(film) if f[0] == 'walk'); mz = sum(z for (_, _, _, dz, _), (_, _, z) in zip(film[i0:i0 + N], hips[i0:i0 + N])) / N - film[i0][3]      # (the middle of his hips over a stride)
# what's in it: he starts, walks up to us and stops; then two strides from each side of him
VIEWS = [('front', 'from the front', range(40, len(film) - 14, 2)), ('side', 'from the side', range(0, 2 * N + 20, 2)), ('q', 'three quarters', range(0, 2 * N + 12, 2)), ('back', 'from behind', range(0, 2 * N + 20, 2))]; WHO = json.load(open(X + '/who.json')) if os.path.exists(X + '/who.json') else dict(title='TOMMY WALKING, HIS OWN CLOTHES', tall=1.68, fill=.77); TITLE = WHO['title']; BIG = WHO['tall'] / 1.68 * .77 / WHO['fill']      # (who it is, how tall, and how much of the picture's height is them: the cameras are set for Tommy, 1.68 m)
def shot(kind, i):
    o = view(kind, i); up = WHO['tall'] / 1.68; d = o['at'][1] - .84; mid = WHO['tall'] / 2 + d * up * .77 / WHO['fill']; return dict(o, cam=[o['cam'][0], o['cam'][1] * up, o['cam'][2]], at=[o['at'][0], mid, o['at'][2]], fov=math.degrees(2 * math.atan(math.tan(math.radians(o['fov'] / 2)) * BIG)))
def view(kind, i):
    o = dict(name=f'{kind}_{i:04d}', w=W, h=H - TOP)
    if kind == 'front': k, j, dx, dz, b = film[i]; x, _, z = hips[i]; ze = hips[-1][2]; return dict(o, cam=[.8, 1.2, .88 * z + .12 * ze + 5.3], at=[x * .5, .88, z], fov=21.2, body=[f'{WK}/{k}.f32', j, dx, dz, b], lit=[x, 0, z])
    j = i % N; g = i // N * st; z = mz + g + (j - (N - 1) / 2) / N * st; body = [f'{WK}/walk.f32', j, 0, g, 0]
    if kind == 'side': z0 = mz + (N + 10 - (N - 1) / 2) / N * st; c = z0 + (z - z0) * .90; return dict(o, cam=[5.2, 1.0, c], at=[0, .87, c], fov=21.6, body=body, lit=[0, 0, z])
    return dict(o, **dict(q=dict(cam=[3.1, 1.25, z + 3.5], at=[0, .87, z], fov=24.0), back=dict(cam=[-1.1, 1.3, z - 4.7], at=[0, .87, z], fov=23.2))[kind], body=body, lit=[0, 0, z])
if do == 'plan':
    os.makedirs(X + '/jobs', exist_ok=True); [os.remove(f) for f in glob.glob(X + '/jobs/*')]; n = 0; one = sys.argv[4].split(',') if len(sys.argv) > 4 else None
    for a, (kind, _, r) in enumerate(VIEWS):
        q = [shot(kind, i) for i in r]; q = q[::max(1, len(q) // 6)] if one else q; n += len(q); [json.dump(dict(glb=os.path.abspath(sys.argv[3]), out=os.path.abspath(X) + '/pics', w=W, h=H, names=D['names'], shots=q[i:i + 60]), open(f'{X}/jobs/{a}{i // 60:02d}.json', 'w')) for i in range(0, len(q), 60)]
    print(n, 'pictures, %.1f seconds of film,' % (n / 30), len(glob.glob(X + '/jobs/*.json')), 'jobs')
if do == 'part':
    J = json.load(open(sys.argv[3])); kind = J['shots'][0]['name'].split('_')[0]; page = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(page); text(d, W // 2, 28, TITLE, FT(46)); text(d, W // 2, 84, next(t for k, t, _ in VIEWS if k == kind), FT(36, False), (90, 94, 104))
    f = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-threads', '2', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', sys.argv[4]], stdin=subprocess.PIPE)
    for q in J['shots']: p = f"{J['out']}/{q['name']}.jpg"; page.paste(Image.open(p).convert('RGB'), (0, TOP)); f.stdin.write(page.tobytes()); os.remove(p)
    f.stdin.close(); assert f.wait() == 0
if do == 'join':
    P = sorted(glob.glob(X + '/jobs/*.mp4')); open(X + '/jobs/all.txt', 'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in P)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', X + '/jobs/all.txt', '-c', 'copy', '-movflags', '+faststart', sys.argv[3]], check=True); print(sys.argv[3], '%.1f MB' % (os.path.getsize(sys.argv[3]) / 1e6))
