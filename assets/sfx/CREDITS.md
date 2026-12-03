# Sound effects

Every recording in this folder was generated with ElevenLabs sound effects (text to sound, no samples of anyone
else's recordings) by `tools/sfx.py`.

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
