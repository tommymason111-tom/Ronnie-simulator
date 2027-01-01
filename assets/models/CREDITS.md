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

## KICK ABOUT's watchers (`assets/fives/folk.bin`, `folk.webp`)

Bodies, skins and the clothes they started from: MakeHuman (makehumancommunity.org), CC0. How they stand: the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), free for all uses. Mixed, dressed and painted by `tools/fives/people/`. All made up: nobody is, or is meant to look like, anyone real.
