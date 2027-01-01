# A WALK THROUGH A MAP, as a film (docs/graphics.md, "Proof"): asks a stage (stage.mjs) for one picture a frame along a path, and joins them.
#   python3 -I tools/graphics/film.py <out.mp4> <path.json> [port 7711] [dsf 1.5]
# path.json: [{ "sky": "golden", "s": 6, "at": [[x, y, z, tx, ty, tz], ...] }, ...]   each leg's points are walked through smoothly in that many seconds; a new leg is a cut
import sys, os, json, subprocess, tempfile
out, path = sys.argv[1:3]; port = sys.argv[3] if len(sys.argv) > 3 else '7711'; dsf = sys.argv[4] if len(sys.argv) > 4 else '1.5'; FPS = 24; d = tempfile.mkdtemp(); n = 0
def spline(P, t):      # through every point, no corners
    k = min(int(t * (len(P) - 1)), len(P) - 2); u = t * (len(P) - 1) - k; a, b, c, e = P[max(0, k - 1)], P[k], P[k + 1], P[min(len(P) - 1, k + 2)]
    return [0.5 * (2 * b[i] + (c[i] - a[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - e[i]) * u * u + (3 * b[i] - a[i] - 3 * c[i] + e[i]) * u ** 3) for i in range(6)]
for leg in json.load(open(path)):
    F = int(leg['s'] * FPS)
    for f in range(F):
        t = f / max(1, F - 1); at = ','.join(f'{v:.4f}' for v in spline(leg['at'], t * t * (3 - 2 * t) * 0.35 + t * 0.65))
        r = subprocess.run(['curl', '-s', f'localhost:{port}/shot?f={d}/{n:05d}.jpg&sky={leg["sky"]}&at={at}&dsf={dsf}&q=0.95'], capture_output=True, text=True).stdout
        if 'ERR' in r: sys.exit(r[:400])
        n += 1
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{d}/%05d.jpg', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], check=True); print(out, n, 'frames', os.path.getsize(out) // 1024, 'KB')
