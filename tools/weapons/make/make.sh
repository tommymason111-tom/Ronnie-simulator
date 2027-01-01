#!/bin/bash
# A gun made again from nothing, both files: tools/weapons/make/make.sh <gun> [work folder] [0 | 1: just that file]. Needs Blender's Python module (docs/weapons/README.md): BL=<its python>
set -e; HERE="$(cd "$(dirname "$0")" && pwd)"; G=$1; W=${2:-/tmp/guns}/$G; PY=${BL:-python3}; mkdir -p "$W"
for T in ${3:-0 1}; do
  if [ "$T" = 0 ]; then S=2048; SPP=${SPP:-8}; C=82; N=68; else S=512; SPP=12; C=80; N=74; fi
  [ -n "$PAINT" ] || "$PY" "$HERE/bake.py" "$G" "$W" "$T" "$S" "$SPP" 2>&1 | grep "^\[\|Error\|error\|failed" || true
  "$PY" "$HERE/paint.py" "$G" "$W" "$T" | tail -3; "$PY" "$HERE/pack.py" "$G" "$W" "$T" "$HERE/../../../assets/weapons/${G}_$T.gun" $C $N
done
