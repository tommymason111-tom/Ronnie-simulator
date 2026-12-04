#!/usr/bin/env python3
"""Make the game's recorded sound effects with ElevenLabs' sound-effects API (played by the sample player in js/audio.js).

  python3 tools/sfx.py --plan                 what's still to make: files and seconds (nothing is spent)
  python3 tools/sfx.py                        make every sound in tools/sfx_lines.json that isn't made yet
  python3 tools/sfx.py --only bite_           just the ids starting with this (or a group's name: --only guns)
  python3 tools/sfx.py --manifest             only rewrite assets/sfx/manifest.json from the files that are there

tools/sfx_lines.json: [{"id", "grp", "prompt", "seconds", "variants", "gain"?, "raw"?, "src"?}] ("src": a CC0 recording cut by hand, only listed). Each variant is its own
generation of the same prompt: assets/sfx/<id>_<n>.mp3 (mono, silence trimmed off both ends, levelled with ffmpeg).
A file that's there is never made again (delete it to redo it), so a rerun costs nothing.
The API key comes from ELEVENLABS_API_KEY (or, in a Claude cloud session, the environment adds it on the way out).
"""
import json, os, re, ssl, subprocess, sys, tempfile, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/sfx')
KEY = os.environ.get('ELEVENLABS_API_KEY', 'dummy')
CA = os.environ.get('SSL_CERT_FILE') or ('/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None)
SSL = ssl.create_default_context(cafile=CA) if CA else ssl.create_default_context()
TAIL = ', close-up, dry studio recording, no music, no voice, no echo'      # (added to every prompt unless the line says "raw")

def generate(prompt, seconds):
    body = {'text': prompt, 'duration_seconds': max(0.5, min(5, seconds)), 'prompt_influence': 0.6}
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation', data=json.dumps(body).encode(), method='POST',
                                 headers={'xi-api-key': KEY, 'content-type': 'application/json', 'accept': 'audio/mpeg'})
    with urllib.request.urlopen(req, context=SSL, timeout=180) as r:
        return r.read()

def tidy(src, dst):
    """mono, the silence off both ends, a short fade out, levelled: about -19 dB mean but never over -1.5 dB peak"""
    trim = 'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.01,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03,afade=t=in:d=0.04,areverse'
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: wav = f.name
    try:
        for af in (trim, 'anull'):      # (so quiet that the trim took all of it: keep it whole)
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-ac', '1', '-ar', '44100', '-af', af, wav], check=True)
            err = subprocess.run(['ffmpeg', '-hide_banner', '-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
            if re.search(r'mean_volume: (-?[\d.]+)', err): break
        mean = float(re.search(r'mean_volume: (-?[\d.]+)', err).group(1)); peak = float(re.search(r'max_volume: (-?[\d.]+)', err).group(1))
        gain = min(-1.5 - peak, -19 - mean)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-af', f'volume={gain:.2f}dB', '-c:a', 'libmp3lame', '-b:a', '96k', dst], check=True)
        return os.path.getsize(wav) / 88200      # (seconds kept)
    finally:
        os.unlink(wav)

def variants(l): return [f'{l["id"]}_{n}' for n in range(1, l.get('variants', 1) + 1)]

def manifest(lines):
    man = {}
    for l in lines:
        n = 0
        while os.path.exists(os.path.join(OUT, f'{l["id"]}_{n + 1}.mp3')): n += 1
        if n: man[l['id']] = {'n': n, 'grp': l['grp'], **({'g': l['gain']} if 'gain' in l else {})}
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
    return man

def main():
    a = sys.argv[1:]; os.makedirs(OUT, exist_ok=True)
    lines = json.load(open(os.path.join(ROOT, 'tools/sfx_lines.json')))
    ids = [l['id'] for l in lines]; assert len(ids) == len(set(ids)), 'two lines share an id'
    only = a[a.index('--only') + 1] if '--only' in a else ''
    todo = [(l, v) for l in lines if not l.get('src') and (l['id'].startswith(only) or l['grp'] == only) for v in variants(l) if not os.path.exists(os.path.join(OUT, v + '.mp3'))]      # (a line with a "src" is a recording from elsewhere (CC0, assets/sfx/CREDITS.md): never generated, only listed)
    print(f'{len(todo)} files to make, {sum(l["seconds"] for l, _ in todo):.0f} seconds of sound')
    if '--plan' in a or '--manifest' in a:
        if '--manifest' in a: print(len(manifest(lines)), 'sounds in the manifest')
        return
    for i, (l, v) in enumerate(todo):
        mp3 = None
        for go in range(3):      # (a dropped connection: try again; an answer from the API saying no: stop)
            try: mp3 = generate(l['prompt'] + ('' if l.get('raw') else TAIL), l['seconds']); break
            except urllib.error.HTTPError as e: print('  FAILED', v, e.code, e.read()[:200]); break
            except OSError as e: print('  retrying', v, e)
        if mp3 is None: break
        with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f: f.write(mp3); raw = f.name
        try:
            kept = tidy(raw, os.path.join(OUT, v + '.mp3'))
            if l.get('max'):      # (a line's "max": one short hit: keep only the first `max` seconds, fading out)
                dst = os.path.join(OUT, v + '.mp3'); tmp = dst + '.tmp.mp3'
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', dst, '-t', str(l['max']), '-af', f'afade=t=out:st={l["max"] - 0.06}:d=0.06', '-c:a', 'libmp3lame', '-b:a', '96k', tmp], check=True); os.replace(tmp, dst); kept = min(kept, l['max'])
        finally: os.unlink(raw)
        print(f'  {i + 1}/{len(todo)} {v}  {kept:.2f}s of {l["seconds"]}s asked for, {os.path.getsize(os.path.join(OUT, v + ".mp3")) // 1024} KB', flush=True)
    print(len(manifest(lines)), 'sounds in the manifest')

if __name__ == '__main__':
    main()
