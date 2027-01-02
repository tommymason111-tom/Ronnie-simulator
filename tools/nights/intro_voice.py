#!/usr/bin/env python3
"""5 NIGHTS: THE INTRO'S WORDS, SAID (assets/nights/intro/*.mp3; js/nights/intro.js plays them). ElevenLabs v3, made once, never live. Costs about 1,300 credits.
  python3 tools/nights/intro_voice.py [id ...]      (only those, or all that aren't there)
The advert: 'Jacob L. - Refined British RP Narrator'. Whoever tells the rest: 'Silas - Dark British Mystery Narrator'."""
import importlib.util, json, os, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sp = importlib.util.spec_from_file_location('v', R + '/tools/voices.py'); V = importlib.util.module_from_spec(sp); sp.loader.exec_module(V)
AD, TELL = 'tF1R1MgMSoEOSq7PYN8r', 'ynn8KJEA6ppmo0QnMgHg'
# (the four of them: library voices, nobody real that we know. Each with a machine in the throat: BOT)
RON, LEW, AID, BEN = '0tVK0eY5tzpj132PPkMX', '4T1MNKCpZepmaPkPQpUX', 'bTrXJpbeuC5KgriLhQeC', '0m71kiyu84bdUcKDzG0L'; BOTS = (RON, LEW, AID, BEN)
PUNTER, FILMING = 'DfE5EkknFF950NR6OMui', 'usSww7z4IC5Q4S27jHMg'; DYL = FILMING      # (Balloon Dylan: whoever's filming, pitched up till he's a toy)
LINES = [
 ('a1', AD, '[cheerful vintage TV advert announcer] The Oysterfleet, Canvey Island! And behind the bar... the FUTURE!'),
 ('a2', AD, '[cheerful vintage TV advert announcer] Say hello... to your new bar staff!'),
 ('r1', RON, '[friendly, very even and precise] Hello! I am Ronnie. I already know what you are having.'),
 ('r2', LEW, '[monotone, flat, mechanical, every word separate] Alright. Lewis. Glasses. Tables. Gossip. I do not need a break.'),
 ('r3', AID, '[bright, very even and precise] Aidan O, at your service! Nine hundred pints. None spilt.'),
 ('r4', BEN, '[flat, very even and precise] Ben. Kitchen. The pie is good. Do not ask about the pie.'),
 ('a5', AD, '[cheerful vintage TV advert announcer] And for the little ones... Balloon Dylan!'),
 ('r5', DYL, '[very cheerful, bright, very even and precise, like a talking toy] Hello! Hello! I am Balloon Dylan. Do you like balloons?'),
 ('a3', AD, '[cheerful vintage TV advert announcer] They pour! They carry! They sing!'),
 ('a4', AD, '[cheerful vintage TV advert announcer] Never late! Never poorly! And they never, EVER stop smiling!'),
 ('n1', TELL, '[flat, quiet] That was the advert.'),
 ('n2', TELL, '[warm, remembering] And they were brilliant. For one whole summer, people came from as far away as Basildon, just to be handed a pint by a machine.'),
 ('n3', TELL, '[dry, deadpan] Most of them were lovely.'),
 ('p1', PUNTER, '[loud, cheerful, a bit drunk] Oi. Robot. Robot! Oi! Robot! Do you know any jokes?'),
 ('q1', AID, '[pleasant, very even and precise] I am carrying pints, sir.'),
 ('p2', PUNTER, '[loud, nosy, delighted] Is that your real face? What is that, rubber? Is it rubber?'),
 ('q2', AID, '[polite, strained, very even and precise] Please do not touch the face, sir.'),
 ('p3', PUNTER, '[laughing at his own joke, doing a silly robot voice] Beep boop! Beep boop! Look at me, I am Aidan! Beep boop! [laughs]'),
 ('q3', AID, '[slow, through gritted teeth, very even] Ha. Ha. Very good, sir.'),
 ('v1', FILMING, '[whispering, trying not to laugh] Is he... is he meant to be doing that?'),
 ('v2', PUNTER, '[panicking, shouting] No no no no! I\'ve PAID! I have PAID! Ask Sharon! SHARON! SHA-'),
 ('v3', AID, '[pleasant, very even and precise] Last orders, sir.'),
 ('n4', TELL, '[low, slow] The pub shut. Everybody went home. Nobody switched them off.'),
 ('n5', TELL, '[low, ominous] They\'ve been in there ever since. In the dark. Still on shift.'),
 ('n6', TELL, '[matter of fact] Now it\'s opening again. And somebody has to sit where the DJ used to, and watch them. Midnight till six. Five nights.'),
 ('n7', TELL, '[dry, almost a whisper] It\'s easy money. [pause] Just don\'t let them serve you.'),
]
# mostly the person; under it the same voice held to one note, and a rattle as if it's stood in a tin
BOT = "asplit=3[a][b][c];[b]afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75,volume=0.85[m];[c]aecho=0.8:0.7:7|13:0.55|0.35,highpass=f=500,volume=0.5[t];[a]volume=0.8[h];[h][m][t]amix=inputs=3:normalize=0,acompressor=threshold=-18dB:ratio=4"
# Lewis (the owner, 2027-01-02: he doesn't sound very robotic): more machine than man. One note, a buzz on it, cut to steps, and only a third of the person left so you can still tell what he says
BOT2 = "asplit=4[a][b][c][d];[b]afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=1024:overlap=0.75,volume=1.25[m];[c]aecho=0.8:0.75:6|11|17:0.6|0.45|0.3,highpass=f=600,volume=0.45[t];[d]afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=2048:overlap=0.75,tremolo=f=86:d=0.85,volume=0.8[g];[a]volume=0.24[h];[h][m][t][g]amix=inputs=4:normalize=0,acrusher=bits=9:mix=0.35:samples=3,acompressor=threshold=-20dB:ratio=5,highpass=f=140,equalizer=f=2400:t=q:w=1:g=5"
if __name__ == '__main__':
    only, O = sys.argv[1:], R + '/assets/nights/intro/'
    for k, v, t in LINES:
        if (only and k not in only) or (not only and os.path.exists(O + k + '.mp3')): continue
        a = V.call(f'/v1/text-to-speech/{v}?output_format=mp3_44100_128', {'text': t, 'model_id': 'eleven_v3', 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.9}}, 'audio/mpeg')
        r = '/tmp/_n5.mp3'; open(r, 'wb').write(a); trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2'
        # (the advert comes out of an old telly)
        if v == AD: trim += ',highpass=f=320,lowpass=f=3600,acompressor=threshold=-20dB:ratio=5,loudnorm=I=-18:TP=-2'
        if v in BOTS: trim = (BOT2 if v == LEW else BOT) + ',' + trim
        if k == 'r2': trim = 'silenceremove=stop_periods=-1:stop_duration=0.20:stop_threshold=-36dB,atempo=1.10,' + trim      # (the gaps between his words all one length)
        if k == 'r5': trim = 'aresample=44100,asetrate=44100*1.26,aresample=44100,atempo=0.90,' + BOT + ',' + trim
        if k in ('p1', 'p2', 'p3'): trim += ',silenceremove=stop_periods=-1:stop_duration=0.14:stop_threshold=-34dB,atempo=1.07'      # (he doesn't stop for breath)
        if k == 'v2': trim = 'silenceremove=stop_periods=-1:stop_duration=0.22:stop_threshold=-38dB,' + trim      # (no breath between: he's being dragged)
        if k in ('v1', 'v2', 'v3'): trim += ',highpass=f=220,lowpass=f=5200'      # (off a phone)
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', r, '-af', trim, '-ac', '1', '-ar', '44100', '-b:a', '64k', O + k + '.mp3'], check=True)
        print(k, subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', O + k + '.mp3'], capture_output=True, text=True).stdout.strip(), flush=True)
