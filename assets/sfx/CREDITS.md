# Sound effects

Every recording in this folder was generated with ElevenLabs sound effects (text to sound, no samples of anyone
else's recordings) by `tools/sfx.py`.

- What each one is, and the words it was made from: `tools/sfx_lines.json` (id, group, prompt, seconds, variants).
- The files: `<id>_<n>.mp3` (mono; silence trimmed and levels evened out with ffmpeg), listed in `manifest.json`.
- Played by the sample player in `js/audio.js` (a sound with no recording here is synthesised, as before).

Musical stings and jingles are not recordings: they are synthesised in `js/audio.js`.
