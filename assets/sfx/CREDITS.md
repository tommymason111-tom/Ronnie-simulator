# Sound effects

Every recording in this folder was generated with ElevenLabs sound effects (text to sound, no samples of anyone
else's recordings) by `tools/sfx.py`, except the Search & Destroy gunshots below (CC0 recordings).

- What each one is, and the words it was made from: `tools/sfx_lines.json` (id, group, prompt, seconds, variants).
- The files: `<id>_<n>.mp3` (mono; silence trimmed and levels evened out with ffmpeg), listed in `manifest.json`.
- Played by the sample player in `js/audio.js` (a sound with no recording here is synthesised, as before).

Musical stings and jingles are not recordings: they are synthesised in `js/audio.js`.

## Background ambience (`ambience/`)

`ambience/<area>_a.mp3` and `_b.mp3`: two background loops for each area (the Oysterfleet's bar, conservatory, beer
garden, car park and restaurant; Lidl and its car park; Lewis's front, back garden and garage; the bedroom), generated
with ElevenLabs sound effects for this game (text to sound, no samples of anyone else's recordings). The words each was
made from: `tools/ambience_lines.json`. Mixed down to mono, levels evened out with ffmpeg (about -28 LUFS, quiet rooms
lower), 64 kbps. Played by `js/ambience.js`.

The home-screen chomp `bite_home_1` is one crisp cartoon bite (ElevenLabs sound effects, made by tools/sfx.py; the words are in tools/sfx_lines.json), the owner's pick of five options. It plays with a light pitch wobble (js/menu.js `chompSfx`).

## Search & Destroy gunshots (CC0, 2.31.179 on)

`sd_<gun>_<n>.mp3` (your own shot) and `sd_<gun>_far_<n>.mp3` (someone else's) for the pistol, mpistol, magnum, smg,
shotgun, rifle, dmr, sniper and lmg are cut from **The Free Firearm Sound Library** (Still North Media, freefirearmsfx.com;
also at opengameart.org/content/the-free-firearm-sound-library), released under **CC0 1.0** (public domain dedication).
Real guns recorded outdoors: Walther PPQ 9mm (`X_39P`/`X_31P`, pistol), Bersa .380 (`F_47P`/`F_41P`, mpistol, pitched up
6%), S&W 642 .38 (`V_27P`/`V_22P`, magnum, down 14%), Carl Gustav M45 (`G_31P`/`G_20P`, smg), Benelli Nova (`O_21P`/`O_17P`,
shotgun), AR-15 (`D_32P`/`D_24P`, rifle), SKS (`U_14P`/`U_19P`, dmr, down 3%), Mosin Nagant (`M_21P`/`M_26P`, sniper, down
5%), AK-47 (`C_28P`/`C_31P`, lmg, down 8%) (near / mid-distance mic file). Each single shot was cut at its onset with a
short fade; your own shot is the near take with 45% of the mid take under it for body and tail, softly saturated; the far
shot is the mid take. Mono, 44.1 kHz, 112 kbps mp3, peak -1 dB. Listed in `tools/sfx_lines.json` with `"src": "cc0"`
(`tools/sfx.py` never generates those). The egg launcher, flamer and crossbow keep their ElevenLabs sounds.

## Dylan's song (`dylan_oasis.mp3`)

Dylan's own recording of a few lines of "Don't Look Back in Anger", supplied by the owner (2026-12-07), used on the owner's
say-so in Dylan's Oasis emote and his Oasis attack (`js/dylansong.js`). Not a generated sound, not in `manifest.json`: it is
played by `js/voices.js` `playSong` on the voice bus. Prepared with ffmpeg: mono, 44.1 kHz, 96 kbps, a 10 ms fade in and
100 ms fade out (no dead silence to trim), loudness-normalised to about -27.8 LUFS (the Tommy / Ronnie voice clips measure -27.6 / -33).
