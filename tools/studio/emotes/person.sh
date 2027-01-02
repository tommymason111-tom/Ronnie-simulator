#!/bin/bash
# ALL FOUR OF SOMEBODY'S OWN EMOTES, filmed on their new body and joined: bash person.sh <who> <stand-in folder (body.py)> <out folder> [emote ...: only these again]
#   -> <out>/<emote>.mp4 and <out>/<who>_emotes.mp4. Two pages at once, one behind each browser lock.
set -o pipefail; cd "$(dirname "$0")"; WHO=$1; IN=$(realpath "$2"); mkdir -p "$3"; OUT=$(realpath "$3"); shift 3
ALL=$(grep -o "^  $WHO: \[.*" ../../../js/emotes.js | grep -o "id: '[a-z0-9]*'" | cut -d"'" -f2 | tr '\n' ' '); [ -n "$ALL" ] || { echo "nobody called $WHO"; exit 1; }
one() { local L=$1; shift; for e in "$@"; do for try in 1 2; do W=${W:-720} H=${H:-900} flock -w 1500 -E 9 "$L" timeout -k 3 170 node film.mjs "$IN" "$OUT" "$e" < /dev/null 2>&1 | grep -v '^{' | grep . | cut -c1-300 && [ -s "$OUT/$e.mp4" ] && break; done; done; }
A=(); B=(); i=0; for e in ${@:-$ALL}; do rm -f "$OUT/$e.mp4"; if [ $((i % 2)) = 0 ]; then A+=("$e"); else B+=("$e"); fi; i=$((i + 1)); done
one /tmp/rs-browser.lock "${A[@]}" & one /tmp/rs-b2.lock "${B[@]}" & wait
for e in $ALL; do [ -s "$OUT/$e.mp4" ] || { echo "$e did not film"; exit 1; }; echo "file '$OUT/$e.mp4'"; done > "$OUT/list.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$OUT/list.txt" -c copy -movflags +faststart "$OUT/${WHO}_emotes.mp4" && rm -f "$OUT/list.txt" && ls -la "$OUT/${WHO}_emotes.mp4" | cut -c20-
