#!/bin/bash
# TOMMY IN HIS OWN CLOTHES, WALKING: bash tools/studio/dressed/make.sh <body .pkl (tools/rig/body: hips.py, arms.py)> <out folder> <recordings folder> <relaxed hands .json> [still|film]
# <out>/<body>.glb is him dressed; film (the default) also makes <out>/<body>_walk.mp4. The clothes are the original's, at the original's size, whichever body is inside.
set -e; H="$(cd "$(dirname "$0")" && pwd)"; PKL="$1"; OUT="$2"; REC="$3"; HANDS="$4"; WHAT="${5:-film}"; N="$(basename "$PKL" .pkl)"; W="$OUT/work/$N"; mkdir -p "$W/walk"; say() { echo "== $*"; }
[ -f "$W/body.glb" ] || { say the body; python3 "$H/prepare.py" "$PKL" "$W/body.glb"; }
say his clothes on; python3 "$H/dress.py" "$W/body.glb" "$W" | tail -12
say his stand and walk, arms clear of the clothes; python3 "$H/../walk/make.py" "$REC" "$W/body.glb" "$W/walk" --hands="$HANDS" --limits="$H/../../rig/limits.json" --clothes="$W/clothes.npz" | grep "moved out\|outside max\|biggest jump"
say let out where he comes through; python3 "$H/finish.py" "$W/body.glb" "$W" "$W/walk" "$OUT/$N.glb" $([ "$WHAT" = still ] && echo --still)
[ "$WHAT" = still ] && exit 0
bash "$H/film.sh" "$W" "$OUT/$N.glb" "$OUT/${N}_walk.mp4"
