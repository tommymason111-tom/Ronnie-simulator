#!/usr/bin/env python3
"""Bring a character's voice clips to the same loudness, and take the silence off both ends.

  python3 tools/voice_level.py dylan              (after tools/voices.py; needs ffmpeg)
  python3 tools/voice_level.py dylan --look       only say how loud they are

ElevenLabs v3 with delivery tags gives clips up to 25 dB apart: a sigh that can't be heard next to a shout. Each clip is turned up or
down by one amount (its shape's left alone) to LOUD; a [whispers] line a bit under it; what would go over the top is held by a limiter.
A clip already within 1 dB is left as it is, so it can be run again.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOUD, WHISPER, TOP = -18.0, -21.0, -1.5
TRIM = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.08,areverse'

def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *a], capture_output=True, text=True).stderr
def loud(p, pre=''):
    r = ff('-i', p, '-af', pre + 'ebur128=peak=true', '-f', 'null', '-')
    return float(re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', r)[-1])

def main():
    who = sys.argv[1]; look = '--look' in sys.argv; d = os.path.join(ROOT, 'assets/voices', who)
    lines = {l['h']: l for l in json.load(open(os.path.join(ROOT, 'tools/voice_lines', who + '.json')))}
    names = sorted(f[:-4] for f in os.listdir(d) if f.endswith('.mp3'))
    def one(h):
        p = os.path.join(d, h + '.mp3'); want = WHISPER if 'whisper' in (lines.get(h, {}).get('tag') or '') else LOUD; was = loud(p)
        if look or abs(was - want) < 1: return h, was, was
        t = p + '.tmp.mp3'; g = want - loud(p, TRIM + ','); now = was
        for _ in range(3):      # (the limiter takes a little off a peaky one: once or twice more makes it up)
            ff('-i', p, '-af', f'{TRIM},volume={g:.2f}dB,alimiter=limit={10 ** (TOP / 20):.3f}:attack=2:release=60:level=false', '-ac', '1', '-ar', '44100', '-b:a', '80k', t)
            now = loud(t)
            if abs(now - want) < 0.7: break
            g += want - now
        os.replace(t, p); return h, was, now
    with ThreadPoolExecutor(3) as ex: r = list(ex.map(one, names))
    for n, k in (('was', 1), ('now', 2)):
        v = sorted(x[k] for x in r); print(f'{who}: {len(v)} clips, {n} {v[0]:.1f} to {v[-1]:.1f} LUFS, the middle one {v[len(v) // 2]:.1f}')
    for h, was, now in sorted(r, key=lambda x: x[2])[:3]: print(f'  the quietest: {now:.1f} (was {was:.1f}) {h} {lines.get(h, {}).get("t", "")[:50]}')

if __name__ == '__main__': main()
