#!/usr/bin/env python3
"""checkall.py <out.yml> "<command, with {who} in it>" [who,who...] [folder to keep]: one GitHub job a person, all sixteen at once. Then tools/release/pushci.sh <commit> ci-newbodies <out.yml> "what"; checkall.py --read <branch> says how each is doing and prints their SUM lines
The checks: "tools/rig/newbody/check.sh {who}". The film, once the arms are right: "tools/rig/newbody/filmall.sh {who}" and docs/newbodies as the folder"""
import json, re, subprocess, sys
ALL = 'ronnie tommy chloe lewis harry aidan noah oliver dylan connor ethan ian alfie aidanw joe ben'.split(); R = 'repos/tommymason111-tom/ronnie-simulator'
api = lambda p: subprocess.run(['gh', 'api', f'{R}/{p}'], capture_output=True, text=True).stdout
if sys.argv[1] == '--read':
    run = json.loads(api(f'actions/runs?branch=claude/{sys.argv[2]}&per_page=1'))['workflow_runs'][0]; pat = sys.argv[3] if len(sys.argv) > 3 else r'^SUM '
    jobs = json.loads(api(f"actions/runs/{run['id']}/jobs?per_page=100"))['jobs']; print(run['id'], run['head_sha'][:8], ' '.join(f"{j['name']}={j['conclusion'] or j['status']}" for j in jobs))
    for j in jobs:
        if j['conclusion']: print('\n'.join(f"{j['name']}: {l[:420]}" for l in (re.sub(r'^\S+Z ', '', x) for x in api(f"actions/jobs/{j['id']}/logs").split('\n')) if re.search(pat, l)))
    sys.exit()
if sys.argv[1] == '--fetch':
    import io, os, zipfile
    run = json.loads(api(f'actions/runs?branch=claude/{sys.argv[2]}&per_page=1'))['workflow_runs'][0]
    for a in json.loads(api(f"actions/runs/{run['id']}/artifacts?per_page=100"))['artifacts']:
        z = zipfile.ZipFile(io.BytesIO(subprocess.run(['gh', 'api', f"{R}/actions/artifacts/{a['id']}/zip"], capture_output=True).stdout))
        for n in z.namelist():
            if os.path.basename(n).split('.')[0] == a['name']: open(os.path.join(sys.argv[3], os.path.basename(n)), 'wb').write(z.read(n)); print(n)
    sys.exit()
out, cmd, who, keep = (sys.argv[1:] + ['', ''])[:4]; who = who.split(',') if who else ALL
open(out, 'w').write(f"""name: newbodies
on:
  push:
jobs:
  one:
    name: ${{{{ matrix.who }}}}
    runs-on: ubuntu-latest
    timeout-minutes: 75
    strategy:
      fail-fast: false
      matrix:
        who: [{', '.join(who)}]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: cd tests && npm ci && npx playwright install --with-deps chromium
      - run: which ffmpeg || (sudo apt-get update -q && sudo apt-get install -yq ffmpeg)
      - run: xvfb-run -a {cmd.replace('{who}', '${{ matrix.who }}')}
""" + (f"""      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: ${{{{ matrix.who }}}}
          path: {keep}
""" if keep else '')); print(len(who), 'jobs')
