#!/usr/bin/env python3
"""Stamp the game's version on every script it loads, so a phone can never mix an old cached file with new ones.

Run after bumping GAME_VERSION in js/menu.js:  python3 tools/stamp.py
  - writes version.json (the page checks it on load and reloads itself once if it's out of date)
  - takes a place that was saved ready made off the list if its level has changed since (js/readylist.js)
  - rewrites the import map in index.html so every module under js/ is loaded as  js/x.js?v=<version>
"""
import glob, hashlib
import json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
menu = open(os.path.join(ROOT, 'js/menu.js')).read()
v = re.search(r"GAME_VERSION = '([^']+)'", menu).group(1)

# the places saved ready made (tools/ready.mjs, js/readymade.js): any whose level's code has changed since it was saved comes off the list, and is built on the phone as ever
try:
    print(subprocess.run(['node', os.path.join(ROOT, 'tools/ready.mjs'), '--drop'], capture_output=True, text=True, check=True, timeout=60).stdout.strip() or 'every ready-made place is up to date')
except Exception as e:
    print('NOT CHECKED: whether the ready-made places are up to date (node tools/ready.mjs --check):', e)

mods = sorted(os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/')
              for d, _, fs in os.walk(os.path.join(ROOT, 'js')) for f in fs if f.endswith('.js'))
imports = {
    'three': 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
    'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/',
    'cannon-es': 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js',
}
for m in mods:
    imports['./' + m] = './' + m + '?v=' + v

p = os.path.join(ROOT, 'index.html')
html = open(p).read()
block = '<script type="importmap">\n' + json.dumps({'imports': imports}, indent=2) + '\n  </script>'
html = re.sub(r'<script type="importmap">.*?</script>', lambda _: block, html, count=1, flags=re.S)
html = re.sub(r"window\.GAME_BUILD = '[^']*'", "window.GAME_BUILD = '" + v + "'", html)
# the face pictures (assets/portraits) keep their names when they're remade: a hash of them all goes on their addresses
faces = hashlib.sha256()
for f in sorted(glob.glob(os.path.join(ROOT, 'assets/portraits/**/*.webp'), recursive=True)):
    faces.update(open(f, 'rb').read())
html = re.sub(r"window\.FACE_V = '[^']*'", "window.FACE_V = '?f=" + faces.hexdigest()[:10] + "'", html)
html = re.sub(r'src="\./js/menu\.js(\?v=[^"]*)?"', 'src="./js/menu.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/(lobbydata|lobbyfit|lobbylife|lobbypages|lobbytown|lobbyui)\.js(\?v=[^"]*)?"', r'src="./js/\1.js?v=' + v + '"', html)
html = re.sub(r'href="\./css/(lobby|ingame)\.css(\?v=[^"]*)?"', r'href="./css/\1.css?v=' + v + '"', html)
html = re.sub(r'src="\./js/loadart\.js(\?v=[^"]*)?"', 'src="./js/loadart.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/(loadink|loadscene/dogs)\.js(\?v=[^"]*)?"', r'src="./js/\1.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/playposter\.js(\?v=[^"]*)?"', 'src="./js/playposter.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/inkfolk\.js(\?v=[^"]*)?"', 'src="./js/inkfolk.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/inkfolk_data\.js(\?v=[^"]*)?"', 'src="./js/inkfolk_data.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/howto\.js(\?v=[^"]*)?"', 'src="./js/howto.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/fasttap\.js(\?v=[^"]*)?"', 'src="./js/fasttap.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/crash\.js(\?v=[^"]*)?"', 'src="./js/crash.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/icons\.js(\?v=[^"]*)?"', 'src="./js/icons.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/lifetime\.js(\?v=[^"]*)?"', 'src="./js/lifetime.js?v=' + v + '"', html)
html = re.sub(r'src="\./js/uistate\.js(\?v=[^"]*)?"', 'src="./js/uistate.js?v=' + v + '"', html)
open(p, 'w').write(html)
open(os.path.join(ROOT, 'version.json'), 'w').write(json.dumps({'v': v}) + '\n')
print('stamped', v, len(mods), 'modules')
