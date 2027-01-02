#!/usr/bin/env python3
"""film.py <in.mp4> <out.jpg> [pictures, 12] [-from s] [-to s] [-c columns]   a film as one sheet of pictures, each with its time on.
film.py <in.mp4> <out.mp4> [-from s] [-to s]   the same film made light enough to send (720 wide at most, no sound lost)."""
import subprocess, sys, tempfile, os
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = a[i + 1]; del a[i:i + 2]; return v
    return d
f, t, c = float(opt('-from', 0)), opt('-to', None), opt('-c', None)
if len(a) < 2: sys.exit(__doc__)
L = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a[0]], capture_output=True, text=True).stdout or 0); t = min(float(t or L), L)
if a[1].endswith('.mp4'):
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(f), '-to', str(t), '-i', a[0], '-vf', "scale='min(720,iw)':-2", '-c:v', 'libx264', '-crf', '25', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', a[1]], capture_output=True, text=True); sys.exit(r.stderr[:400] or print(a[1], f"{t - f:.1f}s {os.path.getsize(a[1]) / 1e6:.1f} MB"))
n = int(a[2]) if len(a) > 2 else 12; d = tempfile.mkdtemp(); S = []
for i in range(n):
    s = f + (t - f) * (i + 0.5) / n; p = f'{d}/{i:03d}.jpg'; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{s:.3f}', '-i', a[0], '-frames:v', '1', '-vf', "scale='min(520,iw)':-2", p]); S.append(f'{p}={s:.1f}s') if os.path.exists(p) else None
print(f'{L:.1f}s long'); subprocess.run([sys.executable, os.path.dirname(os.path.abspath(__file__)) + '/sheet.py', a[1], *S, '-w', '360', '-c', str(c or min(6, n))])
