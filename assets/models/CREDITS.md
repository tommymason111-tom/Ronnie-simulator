# Characters' movement: where it comes from

The squad's bodies are scans of the owner's friends (their own, not downloads). Their skeletons and skin weights are
made here (`tools/rig/rig_character.py`). The motion they play is retargeted (`tools/rig/retarget.py`) from the
downloads below into `assets/anim/clips.json`; none of the downloaded files themselves are in the repo.

## Quaternius' Universal Animation Library (standard, free version)

- **Licence:** CC0 1.0 (public domain). No credit needed; given anyway.
- **Author:** Quaternius (https://quaternius.com, https://quaternius.itch.io/universal-animation-library).
- **Got from:** the glTF mirror https://github.com/J-Ponzo/gltf-universal-animation-library (the itch.io archive as of
  2025-06-10, with its CC0 LICENSE file), `glTF/AnimationLibrary_Godot_Standard.gltf`.
- **Used:** `Idle_Loop` (idle), `Walk_Loop` (walk), `Jog_Fwd_Loop` (jog), `Sprint_Loop` (run), and `A_TPose` as the
  reference pose.

## CMU Graphics Lab Motion Capture Database

- **Licence:** "This data is free for use in research and commercial projects worldwide" (mocap.cs.cmu.edu). We don't
  resell or redistribute the data itself: only a few seconds, retargeted into the game's clips.
- **Credit:** The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding
  from NSF EIA-0196217.
- **Got from:** the BVH conversion by Bruce Hahne (cgspeed, 2010 release), mirrored at
  https://github.com/una-dinosauria/cmu-mocap (`data/013/13_09.bvh`, `data/034/34_01.bvh`).
- **Used:** take 13_09 "drink soda", 1.0 to 4.2 s (eat: a hand to the mouth); take 34_01 "football - throw, catch",
  10.8 to 12.1 s (throw: a left-handed overhand throw, mirrored onto the right hand).

## MakeHuman, by way of ara3d (Harry's little girl and the team on the parade bus in ROCKET LEAGUE)

- **Licence:** the people's parts are CC0 1.0 (public domain); the tool that puts them together is MIT. No credit needed; given anyway.
- **Author:** the MakeHuman community (http://www.makehumancommunity.org); ara3d and ara3d-data on npm (https://ara3dgen.com).
- **What's used:** seven made-up people (`tools/salad/folk/*.json`), posed, made small and baked into `assets/salad/harrysgirl*.man` and `theteam*.man`. Nobody real.
