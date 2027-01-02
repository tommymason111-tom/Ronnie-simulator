#!/bin/bash
# TOMMY IN HIS OWN CLOTHES, WALKING: bash tools/studio/dressed/make.sh <body .pkl (tools/rig/body/tommy.py)> <out folder> <recordings folder> <relaxed hands .json> [still|film] [his picture in the game now, for the sheet]
# -> <out>/tommy_dressed.glb (him dressed), dressed.jpg (still, side by side with the game now), tommy_walk_dressed.mp4 (film, the default). About 12 minutes for the film, 2 for a still. Again on another body: only the first word changes.
set -e; set -o pipefail; H="$(cd "$(dirname "$0")" && pwd)"; PKL="$1"; OUT="$2"; REC="$3"; HANDS="$4"; WHAT="${5:-film}"; NOW="$6"; N="$(basename "$PKL" .pkl)"; W="$OUT/work/$N"; G="$OUT/${N}_dressed.glb"; mkdir -p "$W/walk"; say() { echo "== $*"; }
[ "$W/body.glb" -nt "$PKL" ] || { say the body; python3 "$H/prepare.py" "$PKL" "$W/body.glb"; }
say his clothes on; python3 "$H/dress.py" "$W/body.glb" "$W" | tail -8
say his stand and walk, arms clear of the clothes; python3 "$H/../walk/make.py" "$REC" "$W/body.glb" "$W/walk" --hands="$HANDS" --limits="$H/../../rig/limits.json" --clothes="$W/clothes.npz" --most=3 | grep "moved out\|outside max\|biggest jump"
say let out where he comes through
if [ "$WHAT" = still ]; then python3 "$H/finish.py" "$W/body.glb" "$W" "$W/walk" "$G" --still; else bash "$H/let.sh" "$W/body.glb" "$W" "$W/walk" "$G"; fi
[ -z "$NOW" ] || python3 "$H/sheet.py" "$OUT/dressed.jpg" "$OUT" "$NOW" "$N"
[ "$WHAT" = still ] || bash "$H/film.sh" "$W" "$G" "$OUT/${N}_walk_dressed.mp4"
rm -f "$W/let.pkl" "$W/clothes.pkl"
