# A GUN'S FILE PACKED TIGHTER without its maker's work folder: squeeze.py <gun file> [colour quality] [slope quality] [the rest's]. Its shape is the
# same to the last number (only zipped harder); its pictures are kept where packing them again wouldn't save anything
import sys, io, gzip, json, struct; import numpy as np; from PIL import Image; import zopfli.gzip
f, q = sys.argv[1], dict(zip(('col', 'slope', 'rest'), [int(x) for x in sys.argv[2:5]])); b = open(f, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + n]); D = b[8 + n:]; out = {}; say = []
for k, (o, l) in H['at'].items():
    d = D[o:o + l]
    if k == 'geo': e = zopfli.gzip.compress(gzip.decompress(d), numiterations=15)
    elif k in q: t = io.BytesIO(); im = Image.open(io.BytesIO(d)); im.load(); im.save(t, 'AVIF', quality=q[k], speed=2, max_threads=1); e = t.getvalue(); err = np.abs(np.asarray(im).astype(int) - np.asarray(Image.open(io.BytesIO(e))).astype(int)).mean(); say.append(f'{k} {im.size} off by {err:.2f} of 255')
    else: e = d
    out[k] = e if len(e) < len(d) else d; say.append(f'{k} {l // 1024}>{len(out[k]) // 1024}')
o = 0
for k, v in out.items(): H['at'][k] = [o, len(v)]; o += len(v)
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(f, 'wb').write(b'RSG1' + struct.pack('<I', len(h)) + h + b''.join(out.values())); print(f.split('/')[-1], len(b) // 1024, '>', (8 + len(h) + o) // 1024, 'KB;', ', '.join(say))
