# The game's model pictures no bigger than the game can use (2026-12-13, the owner: "save memory and make it quicker on
# phone"): every picture in a rig model made at most MAX a side (default 2048). A phone and the Quest only ever use 1024
# (quality.js: skins and surface detail cut down on load), but each had to download and decode the whole 4096 picture
# first (64MB decoded, a pair per character); a computer gets 2048, twice the old models'. The source models keep their
# full-size pictures (tools/rig/detail.py copies them into each rig made: scripts/redetail.sh runs this after it).
# Nothing else in the model changes: every other byte is written back as it was. Then each picture's unused texels are
# padded from the pieces round them (texpad.py, 2026-12-15: dark lines along the seams further away, Tommy).
#   python3 tools/rig/texshrink.py <in.glb> [out.glb] [--max 2048]
import os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(__file__))
from palmtone import glb_parts, write_glb
from texpad import pad_glb


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; src = a[0]; dst = a[1] if len(a) > 1 else a[0]
    MAX = int(sys.argv[sys.argv.index('--max') + 1]) if '--max' in sys.argv else 2048
    js, b = glb_parts(src); rep = {}; normal = set()
    for m in js.get('materials', []):
        if 'normalTexture' in m: normal.add(js['textures'][m['normalTexture']['index']]['source'])
    for ii, im in enumerate(js.get('images', [])):
        bv = im['bufferView']; v = js['bufferViews'][bv]; raw = b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]
        px = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_UNCHANGED)
        if px is None or max(px.shape[:2]) <= MAX: continue
        k = MAX / max(px.shape[:2]); px = cv2.resize(px, (round(px.shape[1] * k), round(px.shape[0] * k)), interpolation=cv2.INTER_AREA)
        if im.get('mimeType') == 'image/png': ok, enc = cv2.imencode('.png', px)
        else: ok, enc = cv2.imencode('.jpg', px, [cv2.IMWRITE_JPEG_QUALITY, 92 if ii in normal else 90])
        rep[bv] = enc.tobytes()
    if rep or dst != src: write_glb(dst, js, b, rep)
    pad_glb(dst)
    print(os.path.basename(dst), '%.1fMB -> %.1fMB' % (os.path.getsize(src) / 1e6 if dst != src else -1, os.path.getsize(dst) / 1e6), len(rep), 'pictures made', MAX)


if __name__ == '__main__':
    main()
