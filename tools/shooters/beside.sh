#!/bin/bash
# beside.sh OUT.mp4 "before.mp4|now.mp4|start|secs|WHAT IT IS" ... : each thing as it was, then as it is, an upright film with words on
O=$1; shift; T=$(mktemp -d); n=0; F=${FONT:-/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf}
for a in "$@"; do IFS='|' read b w s l t <<< "$a"; for k in BEFORE NOW; do f=$b; c=0x8a2b2b; [ $k = NOW ] && { f=$w; c=0x1f6b3a; }
  ffmpeg -y -loglevel error -ss $s -t $l -i "$f" -vf "scale=592:1280:force_original_aspect_ratio=increase:flags=lanczos,crop=592:1280,fps=30,drawbox=y=ih-64:w=iw:h=64:color=$c@0.92:t=fill,drawtext=fontfile=$F:text='$k\: $t':fontcolor=white:fontsize=25:x=(w-tw)/2:y=h-44" -an -c:v libx264 -pix_fmt yuv420p -crf ${CRF:-24} -preset slow $T/$(printf %02d $n).mp4 < /dev/null; echo "file '$T/$(printf %02d $n).mp4'" >> $T/l; n=$((n+1)); done; done
ffmpeg -y -loglevel error -f concat -safe 0 -i $T/l -c copy -movflags +faststart "$O"; rm -r $T; ls -la "$O"; ffprobe -v error -show_entries format=duration "$O" | grep dur
