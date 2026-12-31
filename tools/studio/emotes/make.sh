#!/bin/bash
# TOMMY'S 8 EMOTES ON HIS NEW BODY, filmed: bash tools/studio/emotes/make.sh <body.glb> <out folder> [emote ...]
#   -> <out>/tommy_emotes.mp4 and <out>/poses.jpg. Name emotes (or `poses`) to film only those again; the rest are kept from last time in <out>/work/film.
# One page at a time, behind the browser lock ($LOCK, /tmp/rs-b2.lock). About 11 minutes for everything, if nobody else has the lock.
set -eo pipefail; cd "$(dirname "$0")"; BODY=$(realpath "$1"); mkdir -p "$2"; OUT=$(realpath "$2"); shift 2; W=$OUT/work; LOCK=${LOCK:-/tmp/rs-b2.lock}; ALL="finger griddy sixseven backflip ball older help broccoli"
if [ ! -f "$W/clothes.json" ] || [ "$BODY" -nt "$W/body.json" ] || [ body.py -nt "$W/body.json" ] || [ clothes.py -nt "$W/clothes.json" ] || [ "$(cat "$W/src" 2>/dev/null)" != "$BODY" ]; then rm -rf "$W/film"; python3 body.py "$BODY" "$W"; python3 clothes.py "$W"; echo "$BODY" > "$W/src"; fi
for e in ${@:-$ALL poses}; do ok=; for try in 1 2; do flock -w 1800 -E 9 "$LOCK" timeout -k 3 900 node film.mjs "$W" "$W/film" $e < /dev/null 2>&1 | tail -3 && ok=1 && break; done; [ -n "$ok" ] || { echo "$e did not film: nothing put together"; exit 1; }; done
for e in $ALL; do [ -f "$W/film/$e.mp4" ] && echo "file '$W/film/$e.mp4'"; done > "$W/film/list.txt"
[ "$(wc -l < "$W/film/list.txt")" = 8 ] && ffmpeg -y -loglevel error -f concat -safe 0 -i "$W/film/list.txt" -c:v libx264 -preset slow -crf ${CRF:-17} -pix_fmt yuv420p -r 30 -movflags +faststart "$OUT/tommy_emotes.mp4" && ls -la "$OUT/tommy_emotes.mp4"
[ -d "$W/film/poses" ] && montage "$W"/film/poses/*.jpg -tile 2x -resize 720x -geometry +6+6 -background '#e6e7ea' -quality 90 "$OUT/poses.jpg" && ls -la "$OUT/poses.jpg"
