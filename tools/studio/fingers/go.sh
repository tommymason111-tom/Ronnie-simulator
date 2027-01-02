#!/bin/bash
# A body's fingers, each bent to where it stops, as a film: WORK=<scratch folder with studio/bodywork/<name>.pkl> OUT=<folder> go.sh <name> <TITLE> solve|thumb|pose|shoot|film (in that order; each a minute or so)
H="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$OUT/pics"; cd "$OUT"; n=$1; case $3 in
solve) python3 "$H/solve.py" $n;; thumb) python3 "$H/thumb.py" $n 0 & python3 "$H/thumb.py" $n 1 & wait;; pose) python3 "$H/film.py" $n "$2" ${FPS:-20};;
shoot) for v in 0 1; do flock -w 100 -E 9 /tmp/rs-b2.lock timeout -k 3 100 node "$H/../walk/stage.mjs" job$v.json </dev/null; done;; film) python3 "$H/make.py" "$2" ${FPS:-20} ${n}_fingers.mp4;; esac
