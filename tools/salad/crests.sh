#!/bin/bash
# FOOTBALL CLUBS' BADGES, from the pictures the owner sent (2027-01-02: "Here are football badges to use a base cars around where needed"): tools/salad/crests.sh <folder with chelsea.png westham.png manutd.png spurs.png norwich.png real.png lfc.png>
# (lfc.png: the bird and the letters cut out of it, 400 x 740: convert <theirs> -crop 400x740+255+75 +repage; its little R in a ring is painted out.) each made bigger, down to its own few colours, what's outside it marked, and then shapes (trace.mjs crest or words) in logos.json. The pictures aren't kept here. logos.mjs lays them on a car
cd "$(dirname "$0")/../.." || exit 1; D=$1; T=$(mktemp -d)
one() { X=(); [ $1 = lfc ] && X=(-fill white -draw 'circle 276,466 292,466'); n=$1 w=$2 kind=$3 fine=$4 pal=$5; P=(); for c in ${pal//,/ }; do P+=("xc:#$c"); done; convert -size 1x1 "${P[@]}" +append "$T/p_$n.png"; convert "$D/$n.png" -alpha off "${X[@]}" -resize ${w}x -bordercolor white -border 6 +dither -remap "$T/p_$n.png" -statistic Mode 3x3 "$T/$n.png"
  if [ "$kind" = crest ]; then convert "$T/$n.png" -fill '#ff00ff' -draw 'color 0,0 floodfill' "$T/$n.png"; pal=ff00ff,$pal; fi; FINE=$fine PEEK="$D/$n.svg" node tools/salad/trace.mjs "$T/$n.png" $n $kind '' $pal; }
one chelsea 1400 crest 0.0009,0.0055,0.005,0.040 ffffff,051495,fbb701,ee2936
one westham 1400 crest 0.0010,0.0060,0.006,0.022 fefefe,7c2b3b,2cafe5,f8d742
one manutd 1400 crest 0.0012,0.0065,0.006,0.028 ffffff,d8050e,fde100,0c0a05
one norwich 1400 crest 0.0009,0.0055,0.005,0.030 ffffff,038c40,fff200
one real 1400 crest 0.0009,0.0055,0.005,0.040 ffffff,fcbf00,014a96,e62644
one spurs 1000 words 0.0012,0.0040,30 ffffff,132257
one lfc 1200 words 0.0012,0.0035,30 ffffff,c2001f
rm -r "$T"
