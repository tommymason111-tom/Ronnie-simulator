#!/bin/bash
# ROCKET LEAGUE: a before-and-now film out of short clips (docs/salad.md): beforenow.sh <out.mp4> <folder of old_X.mp4 and now_X.mp4> "X|WHAT IT IS|seconds" ...
out=$1; d=$2; shift 2; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); t=$(mktemp -d); n=0
for a in "$@"; do IFS='|' read -r x say secs <<<"$a"; for w in old now; do l=BEFORE; c=0x8a1f1f; [ $w = now ] && l=NOW && c=0x1c7a50
  ffmpeg -y -loglevel error -i "$d/${w}_$x.mp4" -t "$secs" -vf "scale=540:-2,fps=30,pad=540:ih+92:0:92:0x0b1238,drawbox=0:0:540:92:$c:fill,drawtext=fontfile=$F:text='$l':x=(w-tw)/2:y=12:fontsize=36:fontcolor=white,drawtext=fontfile=$F:text='$say':x=(w-tw)/2:y=56:fontsize=22:fontcolor=0xffe9b8" -an -c:v libx264 -crf 18 "$t/$(printf %02d $n).mp4"; echo "file '$t/$(printf %02d $n).mp4'" >> "$t/l"; n=$((n+1)); done; done
ffmpeg -y -loglevel error -f concat -safe 0 -i "$t/l" -c:v libx264 -preset slow -crf "${CRF:-25}" -pix_fmt yuv420p -movflags +faststart "$out"; rm -r "$t"; ls -la "$out" | cut -c20-; ffprobe -v error -show_entries format=duration -of csv=p=0 "$out"
