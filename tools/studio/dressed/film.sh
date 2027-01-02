#!/bin/bash
# The film of him in his clothes: bash film.sh <work folder> <dressed .glb> <out .mp4> [first job] [last job]. It starts, walks and stops from the front, then the side, three quarters and behind. A minute at most to a step; no pictures are kept.
set -e; H="$(cd "$(dirname "$0")" && pwd)"; X="$1"; L="${LOCK:-/tmp/rs-browser.lock}"; [ -n "$4" ] || python3 "$H/film.py" plan "$X" "$2"
for j in "$X"/jobs/*.json; do n="$(basename "$j" .json)"; [ -n "$4" ] && [ "$n" -lt "$4" ] && continue; [ -n "$5" ] && [ "$n" -gt "$5" ] && exit 0; flock -w 200 -E 9 "$L" timeout -k 3 100 node "$H/../walk/stage.mjs" "$j" < /dev/null; python3 "$H/film.py" part "$X" "$j" "${j%.json}.mp4"; done
python3 "$H/film.py" join "$X" "$3"; rm -rf "$X/jobs" "$X/pics"
