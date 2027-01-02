# KICK ABOUT's warm-up before the match (js/fives/warmup.js): real people stretching, from the same recordings as its football (the CMU motion capture
# set, free to use) and read by the same code (tools/fives/moves.py). One small file, loaded with the opening and let go of after it.
#   python3 tools/fives/warmup.py <folder of .bvh> assets/fives/warmup.bin      (get=1 as a third word fetches the recordings first)
# Nothing here is loaded by the game.
import sys, os, json, struct, numpy as np
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moves.py'); S = open(P).read(); assert S.rstrip().endswith('\nmain()')
ns = dict(__name__='moves', __file__=P); exec(compile(S.rstrip()[:-len('main()')], P, 'exec'), ns); one, SC = ns['one'], ns['SC']
# what it's called here, the recording, from, to (seconds)
LIST = [('ham', '114_10', 48, 54), ('lunge', '114_10', 19, 27), ('swing', '83_22', 21, 28), ('foot', '49_18', 3.5, 9), ('bend', '14_06', 19, 26), ('twist', '14_06', 27, 33), ('jacks', '14_06', 0, 3.5), ('wave', '143_25', 2.8, 5), ('line', '64_22', 1.2, 3)]
clips, X, C, at = [], [], [], 0
for n, f, a, b in LIST:
    o = one(f, a, b, 'r'); x, c = o['X'][::2], o['C'][::2]
    for q in (0, 4, 8):
        for i in range(1, len(x)):
            if (x[i, q:q + 4] * x[i - 1, q:q + 4]).sum() < 0: x[i, q:q + 4] *= -1
    clips.append(dict(n=n, tag='r', at=at, len=len(x), fps=30)); X.append(x); C.append(c); at += len(x)
X = np.concatenate(X); C = np.concatenate(C).astype(np.uint8); I = np.clip(np.round(X / SC), -32767, 32767).astype('<i2')
head = json.dumps(dict(v=1, n=len(X), w=X.shape[1], sc=[float(a) for a in SC * 32767], clips=clips), separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 8) % 4)
with open(sys.argv[2], 'wb') as f: f.write(b'KAMV' + struct.pack('<I', len(head)) + head + I.tobytes() + C.tobytes())
print(len(X), 'frames', os.path.getsize(sys.argv[2]) // 1024, 'KB')
