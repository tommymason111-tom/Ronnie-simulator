# word-by-word three-way merge of one file. wmerge.py <base-ref> <ours-ref> <theirs-ref> <path> <out>. Prints how many real clashes are left (marked <<<<<<< in the out file)
import subprocess, sys, re, os, tempfile, shutil
b, o, t, p, out = sys.argv[1:6]
get = lambda r: subprocess.run(['git', 'show', f'{r}:{p}'], capture_output=True, check=True).stdout.decode()
enc = lambda s: re.sub(r'([ ;,(){}])', lambda m: m.group(1) + '\n', s.replace('\n', '\x01\n'))
d = tempfile.mkdtemp(dir=os.path.dirname(out)); fs = []
for n, r in (('ours', o), ('base', b), ('theirs', t)):
    f = os.path.join(d, n); open(f, 'w', newline='').write(enc(get(r))); fs.append(f)
r = subprocess.run(['git', 'merge-file', '-p', '--diff3', '-L', 'OURS', '-L', 'BASE', '-L', 'THEIRS', *fs], capture_output=True); m = r.stdout.decode(); shutil.rmtree(d)      # (its own three working copies)
parts = re.split(r'(?m)^(<<<<<<< OURS|\|\|\|\|\|\|\| BASE|=======|>>>>>>> THEIRS)\n', m); res = ''
for x in parts: res += ('\n' + x + '\n') if re.fullmatch(r'<<<<<<< OURS|\|{7} BASE|=======|>>>>>>> THEIRS', x) else x.replace('\n', '').replace('\x01', '\n')
open(out, 'w', newline='').write(res); print(p, 'clashes:', m.count('<<<<<<< OURS'))
