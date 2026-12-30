# stills to look at: python3 shots.py <out> <job.json> <glb> <pictures dir> <w> <h> name:frames:views ...   (frames are of the film, 60 a second; views: side,front,q,back,handL,handR,feet)
import sys, json, os; out, job, glb, pics, w, h = sys.argv[1:7]; F = json.load(open(out + '/film.json')); V = dict(side=((4.3, .95, 0), .86, 26), left=((-4.3, .95, 0), .86, 26), front=((0, .95, 4.3), .86, 26), q=((2.75, 1.15, 3.3), .86, 26), back=((0, .95, -4.3), .86, 26), feet=((2.6, .35, .5), .22, 20), handL=((1.5, .95, .9), .78, 18), handR=((-1.5, .95, .9), .78, 18), handF=((0, .95, 2.4), .78, 18), knee=((2.6, .55, -.5), .45, 20)); S = []
for a in sys.argv[7:]:
    n, fr, vs = a.split(':'); fr = [int(x) for x in fr.split(',')] if '-' not in fr else list(range(*[int(x) for x in fr.split('-')]))
    for v in vs.split(','):
        c, y, fov = V[v]
        for i in fr: k, j, dx, dz, b = F['film'][i]; hx, hy, hz = F['hips'][i]; S.append(dict(name=f'{n}_{v}_{i:04d}', cam=[hx + c[0], c[1], hz + c[2]], at=[hx, y, hz], lit=[hx, 0, hz], fov=fov, body=[f'{out}/{k}.f32', j, dx, dz, b]))
json.dump(dict(glb=glb, out=pics, w=int(w), h=int(h), names=F['names'], shots=S), open(job, 'w')); print(len(S), 'pictures,', len(F['film']), 'in the film')
