#!/usr/bin/env python3
"""Make a character's voice lines with ElevenLabs (see js/voices.js).

  python3 tools/voices.py --list                         the voices on the account
  python3 tools/voices.py tommy "Tommy"                  make every line in tools/voice_lines/tommy.json that isn't made yet,
                                                          in the ElevenLabs voice called "Tommy"
  python3 tools/voices.py tommy "Tommy" --only 3          just the first 3 (to listen before doing them all)
  python3 tools/voices.py tommy "Tommy" --regen           make every line again (after changing the voice or its settings; --force is the same);
                                                          add --since-hours 6 to resume one that stopped part-way (keeps clips made in the last 6 hours)
  python3 tools/voices.py ronnie 6hLYX7R7lTtuJ7L9vGxw      ronnie and tommy always use CHARS below (multilingual v2, owner's settings, no audio tags;
  python3 tools/voices.py tommy aAMpOb3QMsx7SxE7WkuG        mostly-CAPS lines go to the API in sentence case, the game's text and the clip hash stay the same)
  ... --emphasis                                          use ElevenLabs v3 with a delivery tag per line (more acted: the
                                                          best model for these lines; a line's own "tag" in the lines file
                                                          wins, "" for none)
  python3 tools/voices.py narrator nPczCjzI2devNBz1zQrb --emphasis     the voice can be given by its id too

RONNIE'S RETCHES (assets/voices/ronnie/retch/retch_1..3.mp3, listed in the manifest's ronnie.retch; js/voices.js ronnieRetch plays one in place of the
'bleurgh' sound): his clone 6hLYX7R7lTtuJ7L9vGxw, eleven_v3, stability 0.5, similarity 1.0, style 0, speaker boost, mp3_44100_128, then
ffmpeg -ac 1 -b:a 80k. The texts: retch_1 "[gagging] Hhk!"; retch_2 "[retching] Hhk!" with its ending trimmed off (ffmpeg -t, to just the
retch); retch_3 "[gagging] Urgh.". Made by hand with call() above (not from a lines file); the owner picked these three of many samples.

The lines file is written by the game (lineHash/cleanLine in voices.js, so the ids always match): [{"h": id, "t": text, "tag": optional}].
Clips go to assets/voices/<char>/<id>.mp3 and are listed in assets/voices/manifest.json.
The API key comes from ELEVENLABS_API_KEY (or, in a Claude cloud session, the environment adds it on the way out).
"""
import json, os, re, ssl, sys, threading, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://api.elevenlabs.io'
KEY = os.environ.get('ELEVENLABS_API_KEY', 'set-by-the-environment')
CA = os.environ.get('SSL_CERT_FILE') or ('/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None)
SSL = ssl.create_default_context(cafile=CA) if CA else ssl.create_default_context()

def call(path, body=None, accept='application/json'):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None, method='POST' if body is not None else 'GET',
                                 headers={'xi-api-key': KEY, 'content-type': 'application/json', 'accept': accept})
    with urllib.request.urlopen(req, context=SSL, timeout=120) as r:
        return r.read()

def delivery(text):
    """How the line should be said (ElevenLabs v3 reads these tags; it also stresses words in CAPITALS and pauses at '...')."""
    words = [w.strip('.,!?\'"()') for w in text.split()]
    caps = [w for w in words if len(w) >= 2 and w.isupper()]
    if words and len(caps) / len(words) > 0.4: return '[shouting] '
    if '!' in text: return '[excited] '
    if '?' in text: return '[teasing] '
    return '[sarcastic] '

# a character with settings here is always made with them (no --emphasis, no audio tags): Ronnie's and Tommy's are the owner's pick (decisions.md 2026-12-04)
CHARS = {'tommy': {'voice_id': 'aAMpOb3QMsx7SxE7WkuG', 'model_id': 'eleven_multilingual_v2', 'voice_settings': {'stability': 0.6, 'similarity_boost': 1.0, 'style': 0.0, 'use_speaker_boost': True}},
         'ronnie': {'model_id': 'eleven_multilingual_v2', 'voice_settings': {'stability': 0.6, 'similarity_boost': 1.0, 'style': 0.0, 'use_speaker_boost': True}},
         # Dylan in his workshop: a library voice (used straight from the library), v3 with each line's own delivery tag (the owner, 2026-12-30)
         'dylan': {'voice_id': 'IodXj5ztV6BBsLM59iBW', 'tags': True, 'model_id': 'eleven_v3', 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.9}}}

NAMES = ['Ronnie', 'Ron', 'Tommy', 'Chloe', 'Lewis', 'Harry', 'Aidan', 'Noah', 'Oliver', 'Dylan', 'Connor', 'Ethan', 'Ian', 'Alfie', 'Ben', 'Lidl', 'Oysterfleet', 'Ronaldo', 'Oasis', 'Pepsi', 'Max', 'Irish', 'Turkey', 'Lewy', 'Liam', 'Gallagher', 'Chester', 'Guinness']

def api_text(text):
    """The text sent to ElevenLabs (the game's text and the clip hash stay as they are): a mostly ALL-CAPS line goes in sentence case
    (the voice would shout letter by letter), keeping names and 'I'."""
    words = [w.strip('.,!?\'"()') for w in text.split()]
    caps = [w for w in words if len(w) >= 2 and w.isupper()]
    if not words or len(caps) / len(words) <= 0.4: return text
    t = text.lower()
    for n in NAMES: t = re.sub(r'\b' + n.lower() + r'\b', n, t)
    t = re.sub(r"\bi\b", 'I', t)
    return re.sub(r'(^|[.!?]\s+|\.\.\.\s*)([a-z])', lambda m: m.group(1) + m.group(2).upper(), t)

def voices():
    return json.loads(call('/v2/voices?page_size=100')).get('voices', [])

def main():
    a = sys.argv[1:]
    if not a or a[0] == '--list':
        for v in voices(): print(v['voice_id'], '|', v['name'], '|', v.get('category'))
        return
    char, name = a[0], a[1]; only = int(a[a.index('--only') + 1]) if '--only' in a else None
    own = CHARS.get(char, {}).get('voice_id')
    match = [{'voice_id': own}] if own == name.strip() else [v for v in voices() if v['name'].strip().lower() == name.strip().lower() or v['voice_id'] == name.strip()]
    if not match: sys.exit(f'no voice called "{name}" on the account (try --list)')
    vid = match[0]['voice_id']
    lines = json.load(open(os.path.join(ROOT, 'tools/voice_lines', char + '.json')))
    out = os.path.join(ROOT, 'assets/voices', char); os.makedirs(out, exist_ok=True)
    manp = os.path.join(ROOT, 'assets/voices/manifest.json'); man = json.load(open(manp)) if os.path.exists(manp) else {}
    regen = '--force' in a or '--regen' in a
    have = set() if regen else set(man.get(char, {}).get('lines', []))      # (--regen: make them all again, e.g. after the voice or its settings changed)
    if regen and '--since-hours' in a:      # (resume a --regen that stopped part-way: keep the clips made in the last N hours)
        cut = time.time() - 3600 * float(a[a.index('--since-hours') + 1])
        have = {l['h'] for l in lines if os.path.exists(os.path.join(out, l['h'] + '.mp3')) and os.path.getmtime(os.path.join(out, l['h'] + '.mp3')) > cut}
    todo = [l for l in lines if l['h'] not in have or not os.path.exists(os.path.join(out, l['h'] + '.mp3'))]
    if only is not None: todo = todo[:only]
    if regen and '--since-hours' not in a: man.setdefault(char, {})['v'] = man.get(char, {}).get('v', 1) + 1      # (a new version: players' browsers fetch the new clips, not their saved old ones)
    cfg = CHARS.get(char)
    print(f'{char}: voice {name} ({vid}), {len(todo)} to make, {sum(len(l["t"]) for l in todo)} characters, {cfg["model_id"] if cfg else "eleven_v3 (--emphasis)" if "--emphasis" in a else "multilingual v2 (old)"}')
    lock = threading.Lock(); st = {'n': 0, 'failed': 0}
    def make(l):
        if cfg and cfg.get('tags'): body = {'text': (l['tag'] + ' ' if l.get('tag') else '') + l['t'], 'model_id': cfg['model_id'], 'voice_settings': cfg['voice_settings']}
        elif cfg: body = {'text': api_text(l['t']), **{k: v for k, v in cfg.items() if k != 'voice_id'}}      # (this character's own settings: no audio tags)
        elif '--emphasis' in a:      # (ElevenLabs v3 with a delivery tag per line: more acted, stresses CAPITALS)
            tag = (l['tag'] + ' ' if l['tag'] else '') if 'tag' in l else delivery(l['t'])
            body = {'text': tag + l['t'], 'model_id': 'eleven_v3', 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.8}}
        else:                      # (the original: multilingual v2)
            body = {'text': l['t'], 'model_id': 'eleven_multilingual_v2', 'voice_settings': {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.3, 'use_speaker_boost': True}}
        mp3 = None
        for tries in range(6):      # (retry on 429 / 5xx / network blips, waiting longer each time)
            try: mp3 = call(f'/v1/text-to-speech/{vid}?output_format=mp3_44100_64', body, accept='audio/mpeg'); break
            except urllib.error.HTTPError as e:
                msg = e.read()[:200]
                if e.code != 429 and e.code < 500 or b'quota' in msg.lower(): print('  FAILED', l['h'], e.code, msg); break
                time.sleep(2 * (tries + 1) ** 2)
            except Exception as e: print('  retry', l['h'], e); time.sleep(2 * (tries + 1))
        with lock:
            if not mp3 or len(mp3) < 1000: st['failed'] += 1; return
            open(os.path.join(out, l['h'] + '.mp3'), 'wb').write(mp3); have.add(l['h']); st['n'] += 1
            print(f'  {st["n"]}/{len(todo)} {l["h"]} {len(mp3) // 1024} KB {l["t"][:60]}', flush=True)
            man[char] = {'voice': name, 'v': man.get(char, {}).get('v', 1), 'lines': sorted(have)}; json.dump(man, open(manp, 'w'), indent=1)
    with ThreadPoolExecutor(3) as ex: list(ex.map(make, todo))      # (three at a time: gentle on the account)
    print(f'{char}: made {st["n"]}, failed {st["failed"]}')

if __name__ == '__main__':
    main()
