# CI diagnostics only (scratch branch): the exported symbol nearest below an offset in a shared library
import subprocess, sys
lib, off = sys.argv[1], int(sys.argv[2], 16)
best = None
for line in subprocess.run(['nm', '-D', '--defined-only', lib], capture_output=True, text=True).stdout.splitlines():
    p = line.split()
    if len(p) >= 3:
        try: a = int(p[0], 16)
        except ValueError: continue
        if a <= off and (best is None or a > best[0]): best = (a, p[2])
print('nearest exported symbol below', hex(off), ':', best and (hex(best[0]), best[1], '+' + hex(off - best[0])))
