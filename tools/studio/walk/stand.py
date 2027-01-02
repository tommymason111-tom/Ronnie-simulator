# Him standing beside the comparison man: python3 stand.py plan <out> -> jobs/stand.json, then stand.py cut <out> -> stand.jpg
import sys, json, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..'); do, out = sys.argv[1:3]; V = dict(front=0, q=40, side=90); W, H = 600, 1130
if do == 'plan':
    F = json.load(open(out + '/film.json')); h = F['hips'][0]; k, j, dx, dz, b = F['film'][0]; S = []; H_ = 1.68
    o = dict(hipC=[0, .53 * H_, 0], neck=[0, .845 * H_, -.005], head=[0, .94 * H_, .012]); a, e = math.radians(6), math.radians(16)      # (man.js's own stand)
    for s, q in (('L', 1), ('R', -1)): sh = [q * .112 * H_, .803 * H_, -.012]; el = [sh[0] + q * math.sin(a) * .186 * H_, sh[1] - math.cos(a) * .186 * H_, sh[2] - .012]; u = .146 * H_; w = [el[0] + q * .01, el[1] - math.cos(e) * u, el[2] + math.sin(e) * u]; t = .108 * H_; o.update({'hip' + s: [q * .052 * H_, .53 * H_, 0], 'knee' + s: [q * .058 * H_, .285 * H_, .008], 'ank' + s: [q * .06 * H_, .039 * H_ + .025, -.02], 'toe' + s: [q * .078 * H_, .025, .165], 'sh' + s: sh, 'el' + s: el, 'wr' + s: w, 'tip' + s: [w[0] - q * .005, w[1] - math.cos(e + .1) * t, w[2] + math.sin(e + .1) * t]})
    for v, d in V.items(): r = math.radians(d); c = lambda x, z: dict(cam=[x + 8 * math.sin(r), 1.0, z + 8 * math.cos(r)], at=[x, .86, z], lit=[x, 0, z], fov=14.2); S += [dict(name='st_' + v, body=[f'{out}/{k}.f32', j, dx, dz, b], **c(h[0] - .02, h[2] - .01)), dict(name='sm_' + v, man=o, **c(0, .01))]
    json.dump(dict(glb=out + '/body.glb', out=out + '/pics', w=W, h=H, names=F['names'], shots=S), open(out + '/jobs/stand.json', 'w'))
else:
    from PIL import Image, ImageDraw; from sheet import text, F as FT, BLUE
    o = Image.new('RGB', (3 * W, 2 * H + 440), 'white'); d = ImageDraw.Draw(o); text(d, 3 * W // 2, 36, 'HOW TOMMY STANDS NOW', FT(84))
    for y, (p, t, c) in enumerate((('st', 'TOMMY', (24, 26, 32)), ('sm', 'NORMAL PERSON, SAME HEIGHT', BLUE))):
        for x, v in enumerate(V): im = Image.open(f'{out}/pics/{p}_{v}.jpg').convert('RGB'); o.paste(im, (x * W, 205 + y * (H + 110))); text(d, 3 * W // 2, 170 + y * (H + 110), t, FT(60), c)
    for x, t in enumerate(('FRONT', 'THREE-QUARTER', 'SIDE')): text(d, x * W + W // 2, 2 * H + 356, t, FT(52, False))
    o.save(out + '/stand.jpg', quality=92); print(o.size)
