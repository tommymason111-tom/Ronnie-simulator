"""What every script in tools/quick shares. Nothing here prints more than it must: every word printed is read again at every later step of a chat."""
import datetime, fcntl, json, os, re, signal, subprocess, sys, time
REPO = 'tommymason111-tom/Ronnie-simulator'; LIVE = 'claude/ronnie-webxr-quest-x7q4x5'; OL = 'origin/' + LIVE
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); TMP = os.environ.get('RSQ') or '/tmp/rsq'; os.makedirs(TMP, exist_ok=True)
CRASHES = 'https://ronnie-mp12.ronnie-sim.workers.dev/crashes?json=1'
def run(a, t=60, cwd=ROOT, env=None, inp=None):
    try: p = subprocess.run(a, cwd=cwd, timeout=t, capture_output=True, text=True, errors='replace', input=inp, env={**os.environ, **(env or {})}); return p.returncode, p.stdout, p.stderr
    except subprocess.TimeoutExpired: return 124, '', 'out of time'
def sh(*a, **k): return run(list(a), **k)[1].rstrip('\n')
def git(*a, **k): return sh('git', *a, **k)
def must(*a, **k):
    c, o, e = run(list(a), **k)
    if c: sys.exit(f"STOPPED: {' '.join(a)[:120]}\n{(e or o)[-600:]}")
    return o.rstrip('\n')
def fetch(): run(['git', 'fetch', '-q', 'origin', '+refs/heads/claude/*:refs/remotes/origin/claude/*'], t=90)
def ver(ref): m = re.search(r'2\.\d+\.\d+', git('show', ref + ':version.json')); return m.group(0) if m else '?'
def num(v): return [int(x) for x in re.findall(r'\d+', v)] or [0]
def load(p, d): 
    try: return json.load(open(p, encoding='utf8'))
    except Exception: return d
def save(p, v): json.dump(v, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1, sort_keys=True)
mem = lambda n: os.path.join(TMP, n + '.json')
def cut(s, n=150): s = re.sub(r'\s+', ' ', s).strip(); return s if len(s) <= n else s[:n - 1] + '…'
def now(): return datetime.datetime.now(datetime.timezone.utc).strftime('%H:%M')
def computers(every=False): return {n: c for n, c in load(os.path.join(HERE, 'computers.json'), {}).items() if every or not c.get('done')}      # (done: true in computers.json: it's finished, and nobody's woken for it)
# ---- crash reports: the groups naming these versions (looked at, never posted to)
def crashes(vs):
    g = json.loads(sh('curl', '-s', '-m', '20', CRASHES, t=30) or '{"groups":[]}')['groups']; return len(g), [(x.get('m') or x.get('k') or '?', {v: n for v, n in (x.get('v') or {}).items() if v in vs}) for x in g if any(v in vs for v in (x.get('v') or {}))]
# ---- tests: known faults (the same on the live game), how long each takes, and running one within its time
norm = lambda l: re.sub(r'-?\d+(\.\d+)?', '#', re.sub(r'\s+', ' ', l)).strip(' -')[:140]; KNOWN = os.path.join(HERE, 'known.json'); TIMES = os.path.join(HERE, 'times.json')
def known(test): return load(KNOWN, {}).get(test, [])
def split(test, lines):
    """(new ones, known ones) of a test's failure lines"""
    now_ = num(ver(OL))[-1]; K = {x['n']: x for x in known(test) if now_ - num(x['v'])[-1] <= 10}; n = lambda s: [abs(float(a)) for a in re.findall(r'\d+(?:\.\d+)?', s)]      # (ten versions old and it's new again; and so's one that's got half as bad again: a real fault hid in a list like this once)
    def same(l): x = K.get(norm(l)); a, b = (n(x['ex']), n(cut(l, 120))) if x else ([], []); return bool(x) and not (len(a) == len(b) and any(q > p * 1.5 + 1 for p, q in zip(a, b)))
    return [l for l in lines if not same(l)], [l for l in lines if same(l)]
def learn(test, lines, v, why=''):
    a = load(KNOWN, {}); t = a.setdefault(test, []); have = {x['n'] for x in t}; add = [l for l in lines if norm(l) not in have]
    for l in add: t.append({'n': norm(l), 'ex': cut(l, 120), 'v': v, **({'why': why} if why else {})}); have.add(norm(l))
    if add: save(KNOWN, a)
    return len(add)
def limit(key): s = {**load(TIMES, {}), **load(mem('times'), {})}; t = s.get(key) or max([v for k, v in s.items() if k.split(' ')[0] == key.split(' ')[0]] or [0]); return int(max(90, t * 2.5 + 30)) if t else 540
class lock:      # (two browsers at once on one machine, no more: the same two locks flock(1) takes)
    def __enter__(s):
        end = time.time() + 240
        while time.time() < end:
            for p in ('/tmp/rs-browser.lock', '/tmp/rs-b2.lock'):
                f = open(p, 'a')
                try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); s.f = f; return s
                except OSError: f.close()
            time.sleep(1)
        sys.exit('both browsers were busy for 4 minutes')
    def __exit__(s, *a): s.f.close()
def spawn(a, cwd, env, secs):
    p = subprocess.Popen(a, cwd=cwd, env={**os.environ, **env}, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace', start_new_session=True)
    try: return p.communicate(timeout=secs)[0], False
    except subprocess.TimeoutExpired: os.killpg(p.pid, signal.SIGKILL); return p.communicate()[0], True
def test(spec, folder):
    """spec: name or name:K=V;K=V -> {ok, lines, secs, cut}"""
    name, _, e = spec.partition(':'); env = dict(x.split('=', 1) for x in e.split(';') if '=' in x); 
    if 'B' in env: env['BROWSER'] = env.pop('B')
    key = ' '.join([name.rstrip('.')] + sorted(f'{k}={v}' for k, v in env.items())); secs = limit(key); files = [f for f in os.listdir(folder + '/tests') if f.endswith('.test.mjs') and f.startswith(name)]
    if not files: return dict(key=key, ok=False, lines=['no such test'], secs=0, cut=False)
    go = lambda: spawn(['node', 'run.mjs', name], folder + '/tests', env, secs); t0 = time.time()
    if name.startswith(('lint', 'server')): o, c = go()
    else:
        with lock(): t0 = time.time(); o, c = go()
    d = round(time.time() - t0); lines = [x.strip()[2:] for x in o.split('\n') if re.match(r'^ +- ', x)]
    if not c: m = load(mem('times'), {}); m[key] = d; save(mem('times'), m)
    return dict(key=key, ok=not c and not lines and 'ok ' in o, lines=lines, secs=d, cut=c, tail=cut(o[-300:], 200))
def livecopy():
    """a checkout that's the live game: one that's there already, or one made"""
    fetch(); same = lambda d: run(['git', 'diff', '--quiet', OL, 'HEAD', '--', 'js', 'css', 'assets', 'index.html', 'tests'], cwd=d)[0] == 0
    W = [l[9:] for l in git('worktree', 'list', '--porcelain').split('\n') if l.startswith('worktree ')]
    for d in W:
        if os.path.exists(d + '/tests/node_modules') and os.path.realpath(d) != os.path.realpath(ROOT) and same(d): return d
    d = TMP + '/live'
    if os.path.exists(d): must('git', 'checkout', '-q', '--detach', OL, cwd=d)
    else: must('git', 'worktree', 'add', '-q', '--detach', d, OL, t=240)
    if not os.path.exists(d + '/tests/node_modules'):
        have = [x for x in W if os.path.exists(x + '/tests/node_modules')]
        if not have: sys.exit('no tests/node_modules anywhere: cd tests && npm ci')
        os.symlink(os.path.realpath(have[0] + '/tests/node_modules'), d + '/tests/node_modules')
    return d
